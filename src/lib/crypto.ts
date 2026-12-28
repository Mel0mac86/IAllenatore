import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 2 ** 16, r = 8, p = 1;
const derive = (pw: string, salt: Buffer, n: number) =>
  new Promise<Buffer>((ok, ko) =>
    scrypt(pw.normalize("NFKC"), salt, 32, { N: n, r, p, maxmem: 256 * n * r }, (e, k) => (e ? ko(e) : ok(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `${N}:${salt.toString("base64")}:${(await derive(pw, salt, N)).toString("base64")}`;
}
export async function verifyPassword(pw: string, stored: string) {
  const [n, salt, key] = stored.split(":");
  const expected = Buffer.from(key, "base64");
  return timingSafeEqual(await derive(pw, Buffer.from(salt, "base64"), Number(n)), expected);
}
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

const CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Codice trainer di 8 caratteri, senza lettere e cifre che si confondono. */
export const newCode = () => Array.from(randomBytes(8), (b) => CODE[b % 32]).join("");
