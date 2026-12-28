import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-6">
      <h1>Pagina non trovata</h1>
      <p>Il contenuto non esiste più o non hai accesso.</p>
      <Link href="/" className="btn justify-self-start">Torna all&apos;inizio</Link>
    </main>
  );
}
