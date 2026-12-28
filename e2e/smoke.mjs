// Percorso completo su una build di produzione: `npm run build && npm run test:e2e`.
// Usa DATABASE_URL se presente (già migrato), altrimenti un database temporaneo.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

const port = Number(process.env.PORT || 3210), base = `http://localhost:${port}`;
const dir = mkdtempSync(join(tmpdir(), "iallenatore-"));
const aiRequests = [];
const ai = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c)).on("end", () => {
    aiRequests.push(JSON.parse(body));
    const ex = (name) => ({ name, sets: 4, reps: "8-10", restSec: 90, notes: "" });
    const text = JSON.stringify({ title: "Bozza ipertrofia", notes: "Progressione doppia", days: [{ name: "Giorno A", exercises: [ex("Panca piana con bilanciere"), ex("Plank")] }] });
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: "m", content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
  });
});
await new Promise((r) => ai.listen(port + 1, r));
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  stdio: ["ignore", "ignore", "inherit"],
  env: { ...process.env, APP_URL: base, PGLITE_DIR: dir, ANTHROPIC_API_KEY: "test", ANTHROPIC_BASE_URL: `http://localhost:${port + 1}`, RESEND_API_KEY: "", STRIPE_SECRET_KEY: "" },
});
let browser;
const step = (s) => console.log("ok ", s);
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${base}/api/salute`).then((r) => r.ok, () => false)) break;
    assert(i < 60, "server non partito");
    await new Promise((r) => setTimeout(r, 500));
  }
  browser = await chromium.launch();
  const run = Date.now();
  const open = async (viewport) => {
    const ctx = await browser.newContext({ viewport });
    ctx.setDefaultTimeout(10_000);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => { console.error("errore nella pagina:", e); process.exitCode = 1; });
    page.on("dialog", (d) => d.accept());
    return page;
  };
  const signup = async (page, email, name = "Marta Riva", listed = false) => {
    await page.goto(`${base}/registrati`);
    await page.getByRole("link", { name: "Sono un personal trainer" }).click();
    await page.getByLabel("Nome e cognome").fill(name);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("password-lunga");
    if (listed) await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Inizia la prova" }).click();
    await page.waitForURL(`${base}/app`);
  };

  const gestione = async () => {
  const t = await open({ width: 1280, height: 900 });
  await t.goto(`${base}/app`);
  assert.equal(t.url(), `${base}/login`);
  await signup(t, `trainer-${run}@example.com`);
  step("registrazione trainer");

  await t.goto(`${base}/app/clienti/nuovo`);
  await t.getByLabel("Nome e cognome").fill("Luca Ferri");
  await t.getByLabel("Email").fill(`cliente-${run}@example.com`);
  await t.getByLabel("Obiettivo").fill("Massa muscolare");
  await t.getByLabel("Infortuni e limitazioni").fill("Spalla destra");
  await t.getByRole("button", { name: "Crea cliente" }).click();
  await t.waitForURL(/clienti\/[0-9a-f-]{36}$/);
  const clientUrl = t.url();
  step("creazione cliente");

  await t.getByRole("link", { name: "Nuova scheda" }).click();
  await t.getByRole("button", { name: "Genera bozza" }).click();
  await t.getByText("Questa è una bozza dell'IA.").waitFor();
  const sent = JSON.stringify(aiRequests[0]);
  assert(sent.includes("Spalla destra") && !sent.includes("Luca") && !sent.includes("example.com"), "dati inviati all'IA");
  await t.getByLabel("Kg").first().fill("60");
  await t.getByText("Per lato: 20 kg").waitFor();
  await t.getByRole("button", { name: "Salva scheda" }).click();
  await t.waitForURL(`${clientUrl}?vista=schede`);
  const programUrl = await t.getByRole("link", { name: "Bozza ipertrofia" }).evaluate((a) => a.href);
  step("bozza IA, revisione e salvataggio");

  await t.getByRole("button", { name: "Invita al portale" }).click();
  const invite = await t.getByLabel("Link di invito").inputValue();
  const c = await open({ width: 390, height: 844 });
  await c.goto(invite);
  await c.getByLabel("Password").fill("password-cliente");
  await c.getByRole("checkbox").check();
  await c.getByRole("button", { name: "Attiva il mio spazio" }).click();
  await c.waitForURL(/portale\/profilo/);
  await c.getByRole("link", { name: "Allenamento" }).click();
  await c.getByRole("link", { name: "Inizia" }).click();
  await c.getByRole("button", { name: "Termina allenamento" }).click();
  await c.getByText("Segna almeno una serie").waitFor();
  await c.getByLabel("Panca piana con bilanciere, serie 1, ripetizioni o secondi").fill("9");
  await c.getByLabel("Panca piana con bilanciere, serie 1, kg").fill("62,5");
  await c.getByRole("button", { name: "Panca piana con bilanciere, serie 1 fatta" }).click();
  await c.getByRole("button", { name: "Termina allenamento" }).click();
  await c.getByText("Allenamento salvato").waitFor();
  await c.goto(`${base}/portale/progressi`);
  await c.getByLabel("Peso, kg").fill("81,5");
  await c.getByRole("button", { name: "Registra misura" }).click();
  await c.getByText("Misura registrata").waitFor();
  assert(await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "scroll orizzontale su telefono");
  await c.goto(clientUrl);
  assert.equal(c.url(), `${base}/portale`, "un cliente non entra nell'area trainer");
  step("invito, portale e allenamento");

  await t.goto(clientUrl);
  await t.locator("summary", { hasText: "Bozza ipertrofia, Giorno A" }).click();
  await t.getByText("9×62,5 kg").waitFor();
  await t.goto(invite);
  await t.getByText("Invito non valido").waitFor();
  step("il trainer vede l'allenamento");

  await t.goto(`${base}/app/agenda`);
  await t.locator("select[name=clientId]").selectOption({ label: "Luca Ferri" });
  await t.getByLabel("Ripeti per settimane").fill("4");
  await t.getByRole("button", { name: "Aggiungi seduta" }).click();
  await t.getByText("4 sedute aggiunte").waitFor();
  await t.goto(`${base}/app/pagamenti`);
  await t.locator("select[name=clientId]").selectOption({ label: "Luca Ferri" });
  await t.getByLabel("Descrizione").fill("Pacchetto");
  await t.getByLabel("Importo").fill("abc");
  await t.getByRole("button", { name: "Registra pagamento" }).click();
  await t.getByText("Inserisci un importo valido").waitFor();
  assert.equal(await t.getByLabel("Descrizione").inputValue(), "Pacchetto", "i campi restano dopo un errore");
  await t.getByLabel("Importo").fill("350,50");
  await t.getByRole("button", { name: "Registra pagamento" }).click();
  await t.getByRole("button", { name: "Segna pagato" }).click();
  await t.getByRole("button", { name: "Segna non pagato" }).waitFor();
  await t.goto(`${base}/app`);
  await t.getByText(/350,50/).first().waitFor();
  step("agenda e pagamenti");

  const other = await open({ width: 1280, height: 900 });
  await signup(other, `altro-${run}@example.com`);
  for (const u of [clientUrl, `${clientUrl}/esporta`, programUrl, `${base}/app/clienti/xyz`]) {
    const res = await other.goto(u);
    const body = await other.content();
    assert(!body.includes("Luca") && !body.includes("Bozza ipertrofia"), `dati di un altro trainer visibili in ${u}`);
    assert(res.status() === 404 || body.includes("Pagina non trovata"), `atteso 404 per ${u}`);
  }
  step("isolamento tra trainer");

  const exported = await t.evaluate((u) => fetch(u).then((r) => r.json()), `${clientUrl}/esporta`);
  assert.equal(exported.allenamenti.length, 1);
  assert.equal(exported.cliente.inviteTokenHash, undefined);
  await t.goto(`${clientUrl}?vista=profilo`);
  await t.getByText("Archivia, esporta, elimina").click();
  await t.getByLabel(/Per eliminare tutti i dati/).fill("Luca Ferri");
  await t.getByRole("button", { name: "Elimina per sempre" }).click();
  await t.waitForURL(`${base}/app/clienti`);
  await c.goto(`${base}/portale`);
  assert.equal(c.url(), `${base}/login`, "l'account del cliente eliminato non esiste più");
  step("esportazione e cancellazione");

  await t.getByRole("button", { name: "Esci" }).click();
  await t.waitForURL(`${base}/login`);
  await t.getByLabel("Email").fill(`trainer-${run}@example.com`);
  await t.getByLabel("Password").fill("password-errata");
  await t.getByRole("button", { name: "Accedi" }).click();
  await t.getByText("Email o password non corrette").waitFor();
  assert.equal((await fetch(`${base}/api/stripe/webhook`, { method: "POST", body: "{}" })).status, 503);
  step("uscita e accesso errato");
  };

  // Cliente che si registra da solo, statistiche in diretta e chat. Nessuna pagina viene ricaricata a mano.
  const diretta = async () => {
    const tName = `Ada Prova${run}`;
    const t = await open({ width: 1280, height: 900 });
    await signup(t, `ada-${run}@example.com`, tName, true);
    const hidden = await open({ width: 1280, height: 900 });
    await signup(hidden, `nascosto-${run}@example.com`, `Nascosto Prova${run}`);
    await hidden.goto(`${base}/app/impostazioni`);
    const link = await hidden.getByLabel("Link per i clienti").inputValue();

    const c = await open({ width: 390, height: 844 });
    await c.goto(link);
    await c.getByText(`Nascosto Prova${run}`).waitFor();
    await c.goto(`${base}/registrati/cliente`);
    const search = c.getByPlaceholder("Nome, studio, città o codice");
    await search.fill(`Nascosto Prova${run}`);
    await c.getByText("Nessun trainer trovato").waitFor();
    await search.fill(`prova${run}`);
    await c.getByRole("button", { name: tName }).click();
    await c.getByLabel("Nome e cognome").fill("Pia Verdi");
    await c.getByLabel("Email").fill(`pia-${run}@example.com`);
    await c.getByLabel("Password").fill("password-cliente");
    await c.getByLabel("Messaggio per il trainer").fill("Sono Pia del martedì");
    await c.getByRole("checkbox").check();
    await c.getByRole("button", { name: "Crea profilo e invia richiesta" }).click();
    await c.getByText("Account creato.").waitFor();
    await c.getByLabel("Obiettivo").fill("Più forza");
    await c.getByLabel("Altezza").fill("168");
    await c.getByLabel("Giorni di allenamento").fill("2");
    await c.getByLabel("Infortuni").fill("Segreto medico");
    await c.getByRole("button", { name: "Salva profilo" }).click();
    await c.getByText("Profilo salvato.").waitFor();
    step("registrazione autonoma e profilo del cliente");

    // La dashboard del trainer era già aperta.
    await t.getByText("Sono Pia del martedì").waitFor();
    await t.getByText("Obiettivo: Più forza").waitFor();
    assert(!(await t.content()).includes("Segreto medico"), "dati sanitari visibili prima di accettare");
    await c.goto(`${base}/portale`);
    await c.getByRole("heading", { name: "Richiesta inviata" }).waitFor();
    await t.getByRole("button", { name: "Accetta" }).click();
    await t.waitForURL(/clienti\/[0-9a-f-]{36}$/);
    const id = t.url().split("/").at(-1);
    await t.getByText("Segreto medico").waitFor();
    await c.getByRole("heading", { name: "Il tuo allenamento" }).waitFor();
    step("richiesta accettata, il telefono si aggiorna da solo");

    await t.getByRole("link", { name: "Nuova scheda" }).click();
    await t.getByLabel("Titolo della scheda").fill("Base");
    await t.getByLabel("Esercizio", { exact: true }).fill("Squat con bilanciere");
    await t.getByLabel("Kg").fill("60");
    await t.getByRole("button", { name: "Salva scheda" }).click();
    await t.waitForURL(/vista=schede/);
    await t.getByRole("link", { name: "Statistiche" }).click();
    await t.getByText("Ancora nessun allenamento").waitFor();
    await c.getByRole("link", { name: "Inizia" }).click();
    await c.getByRole("button", { name: "Squat con bilanciere, serie 1 fatta" }).click();
    await t.getByText("In allenamento ora").waitFor();
    await t.getByText("1 serie su 3").waitFor();
    await c.reload();
    await c.getByText("1 serie su 3").waitFor();
    await c.getByRole("button", { name: "Squat con bilanciere, serie 2 fatta" }).click();
    await t.getByText("2 serie su 3").waitFor();
    await c.getByRole("button", { name: "Termina allenamento" }).click();
    await c.getByText("Allenamento salvato").waitFor();
    await t.getByText("1 su 2").waitFor();
    await t.getByText(/1\.200\s+kg/).first().waitFor();
    await t.getByText("In allenamento ora").waitFor({ state: "detached" });
    step("allenamento e statistiche in diretta");

    await c.getByRole("link", { name: "Messaggi" }).click();
    await c.getByLabel(`Scrivi a ${tName}`).fill("Ciao, tutto bene!");
    await c.getByRole("button", { name: "Invia" }).click();
    await c.getByLabel("Inviato").waitFor();
    await t.getByRole("link", { name: /Messaggi\s*1 da leggere/ }).click();
    await t.getByRole("link", { name: /Pia Verdi/ }).click();
    await t.getByRole("log").getByText("Ciao, tutto bene!").waitFor();
    await c.getByLabel("Letto").waitFor();
    await t.getByLabel("Scrivi a Pia Verdi").pressSequentially("Bravissima");
    await c.getByText("sta scrivendo…").waitFor();
    await t.keyboard.press("Enter");
    await c.getByRole("log").getByText("Bravissima").waitFor();
    await t.getByLabel("Letto").waitFor();
    assert(await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "scroll orizzontale in chat");
    await c.context().setOffline(true);
    await c.getByLabel(`Scrivi a ${tName}`).fill("Senza rete");
    await c.getByRole("button", { name: "Invia" }).click();
    await c.getByText("Non inviato.").waitFor();
    await c.context().setOffline(false);
    await c.getByRole("button", { name: "Riprova" }).click();
    await t.getByRole("log").getByText("Senza rete").waitFor();
    assert.equal(await t.getByRole("log").getByText("Senza rete").count(), 1);
    step("chat: invio, non letti, lettura, scrittura, ripresa");

    const api = `/api/chat/${id}`;
    const status = (page, body) => page.evaluate(([u, b]) => fetch(u, b && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }).then((r) => r.status), [api, body]);
    assert.equal(await status(hidden, null), 404);
    assert.equal(await status(hidden, { type: "message", id: crypto.randomUUID(), body: "intruso" }), 404);
    assert.equal((await fetch(`${base}/api/eventi`)).status, 401);
    await hidden.goto(`${base}/app/messaggi/${id}`);
    assert(!(await hidden.content()).includes("Bravissima"), "chat di un altro trainer visibile");
    step("chat isolata tra trainer");

    // Richiesta rifiutata: il cliente ne sceglie un altro.
    const u = await open({ width: 390, height: 844 });
    await u.goto(link);
    await u.getByLabel("Nome e cognome").fill("Ugo Blu");
    await u.getByLabel("Email").fill(`ugo-${run}@example.com`);
    await u.getByLabel("Password").fill("password-cliente");
    await u.getByRole("checkbox").check();
    await u.getByRole("button", { name: "Crea profilo e invia richiesta" }).click();
    await u.getByText("Account creato.").waitFor();
    await u.goto(`${base}/portale`);
    await hidden.goto(`${base}/app`);
    await hidden.getByRole("button", { name: "Rifiuta" }).click();
    await u.getByRole("heading", { name: "Scegli il tuo trainer" }).waitFor();
    await u.getByPlaceholder("Nome, studio, città o codice").fill(tName);
    await u.getByRole("button", { name: tName }).click();
    await u.getByRole("checkbox").check();
    await u.getByRole("button", { name: "Invia richiesta" }).click();
    await u.getByRole("heading", { name: "Richiesta inviata" }).waitFor();
    await t.goto(`${base}/app`);
    await t.getByText("Ugo Blu").waitFor();
    step("richiesta rifiutata e nuova scelta");
  };
  await Promise.all([gestione(), diretta()]);
} finally {
  await browser?.close();
  server.kill();
  ai.close();
  rmSync(dir, { recursive: true, force: true });
}
