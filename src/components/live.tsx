"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { LiveEvent } from "@/lib/live";

/** Tiene aperto il canale con il server e aggiorna la pagina quando cambia qualcosa. */
export function Live() {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => { clearTimeout(timer); timer = setTimeout(() => { if (!document.hidden) router.refresh(); }, 250); };
    const source = new EventSource("/api/eventi");
    let opened = false;
    source.onopen = () => { if (opened) { refresh(); window.dispatchEvent(new CustomEvent("live", { detail: { type: "resync" } })); } opened = true; };
    source.onmessage = (m) => {
      const e = JSON.parse(m.data) as LiveEvent;
      window.dispatchEvent(new CustomEvent("live", { detail: e }));
      if (e.type !== "typing") refresh();
    };
    // Rete di sicurezza: riallinea se il canale si è perso e quando si torna sulla pagina.
    const poll = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { source.close(); clearInterval(poll); clearTimeout(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [router]);
  return null;
}
