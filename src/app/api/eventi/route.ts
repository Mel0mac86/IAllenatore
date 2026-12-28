import { currentUser } from "@/lib/auth";
import { subscribe } from "@/lib/live";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Flusso di eventi per l'utente collegato. Si chiude da solo prima di 5 minuti: il browser si ricollega e la sessione viene ricontrollata. */
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401 });
  const text = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      const send = (s: string) => { try { ctrl.enqueue(text.encode(s)); } catch { stop(); } };
      let off = () => {};
      let closed = false;
      const beat = setInterval(() => send(": ok\n\n"), 25_000);
      const end = setTimeout(() => stop(), 280_000);
      stop = () => {
        if (closed) return;
        closed = true;
        clearInterval(beat); clearTimeout(end); off();
        try { ctrl.close(); } catch { /* già chiuso dal browser */ }
      };
      req.signal.addEventListener("abort", () => stop());
      try {
        off = await subscribe(user.id, (e) => send(`data: ${JSON.stringify(e)}\n\n`));
        if (closed) off(); else send("retry: 2000\n: collegato\n\n");
      } catch (e) {
        console.error("Ascolto eventi fallito", e);
        stop();
      }
    },
    cancel: () => stop(),
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" },
  });
}
