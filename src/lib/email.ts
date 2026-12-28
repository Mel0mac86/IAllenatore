import "server-only";

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const emailConfigured = () => !!process.env.RESEND_API_KEY;

/** Restituisce falso se l'email non è partita: chi chiama decide come dirlo all'utente. */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  if (!emailConfigured()) {
    // Il testo contiene link con token: mai nei log di produzione.
    if (process.env.NODE_ENV !== "production") console.log(`\n[email non inviata] A: ${to}\n${subject}\n${text}\n`);
    else console.warn("Email non inviata: RESEND_API_KEY mancante");
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("Invio email fallito", res.status);
    return res.ok;
  } catch (e) {
    console.error("Invio email fallito", e);
    return false;
  }
}
