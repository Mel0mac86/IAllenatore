"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-6">
      <h1>Qualcosa non ha funzionato</h1>
      <p>I dati già salvati sono al sicuro. Riprova: se il problema continua, ricarica la pagina.</p>
      <button className="btn justify-self-start" onClick={reset}>Riprova</button>
    </main>
  );
}
