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
  const signup = async (page, email) => {
    await page.goto(`${base}/registrati`);
    await page.getByLabel("Nome e cognome").fill("Marta Riva");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("password-lunga");
    await page.getByRole("button", { name: "Inizia la prova" }).click();
    await page.waitForURL(`${base}/app`);
  };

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
  await t.waitForURL(clientUrl);
  const programUrl = await t.getByRole("link", { name: "Bozza ipertrofia" }).evaluate((a) => a.href);
  step("bozza IA, revisione e salvataggio");

  await t.getByRole("button", { name: "Invita al portale" }).click();
  const invite = await t.getByLabel("Link di invito").inputValue();
  const c = await open({ width: 390, height: 844 });
  await c.goto(invite);
  await c.getByLabel("Password").fill("password-cliente");
  await c.getByRole("checkbox").check();
  await c.getByRole("button", { name: "Attiva il mio spazio" }).click();
  await c.waitForURL(`${base}/portale`);
  await c.getByRole("link", { name: "Inizia" }).click();
  await c.getByRole("button", { name: "Termina allenamento" }).click();
  await c.getByText("Segna almeno una serie").waitFor();
  await c.getByLabel("Panca piana con bilanciere, serie 1, ripetizioni o secondi").fill("9");
  await c.getByLabel("Panca piana con bilanciere, serie 1, kg").fill("62,5");
  await c.getByRole("button", { name: "Panca piana con bilanciere, serie 1 fatta" }).click();
  await c.getByRole("button", { name: "Termina allenamento" }).click();
  await c.getByText("Allenamento salvato").waitFor();
  await c.goto(`${base}/portale/progressi`);
  await c.getByLabel("Peso di oggi").fill("81,5");
  await c.getByRole("button", { name: "Registra peso" }).click();
  await c.getByText("Peso registrato").waitFor();
  assert(await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "scroll orizzontale su telefono");
  await c.goto(clientUrl);
  assert.equal(c.url(), `${base}/portale`, "un cliente non entra nell'area trainer");
  step("invito, portale e allenamento");

  await t.goto(clientUrl);
  await t.getByText("Bozza ipertrofia, Giorno A").click();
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
  await t.goto(clientUrl);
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
} finally {
  await browser?.close();
  server.kill();
  ai.close();
  rmSync(dir, { recursive: true, force: true });
}
