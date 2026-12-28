import { notFound } from "next/navigation";
import { Chat } from "@/components/chat";
import { requireTrainer } from "@/lib/auth";
import { readMessages, thread } from "@/lib/chat";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireTrainer();
  const t = await thread((await params).id);
  if (!t) notFound();
  const { messages, more } = await readMessages(t.client.id);
  return <Chat key={t.client.id} clientId={t.client.id} me="trainer" name={t.client.name} sub={t.client.goal || "Cliente"} back="/app/messaggi" profile={`/app/clienti/${t.client.id}`} initial={messages} more={more} canWrite={t.canWrite}
    blocked={t.client.archived ? "Il cliente è archiviato: riattivalo per scrivergli." : !t.client.userId ? "Il cliente non ha ancora accesso al portale." : "La prova è terminata: scegli un piano per rispondere."} />;
}
