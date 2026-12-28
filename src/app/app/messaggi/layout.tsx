import type { Metadata } from "next";
import { ConversationList } from "@/components/conversation-list";
import { requireTrainer } from "@/lib/auth";
import { conversations } from "@/lib/chat";

export const metadata: Metadata = { title: "Messaggi" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const t = await requireTrainer();
  const list = await conversations(t.id);
  return (
    <div className="card flex h-[calc(100dvh-14.5rem)] min-h-80 overflow-hidden p-0 sm:p-0 lg:h-[calc(100dvh-7rem)]">
      <ConversationList items={list.map((c) => ({ id: c.id, name: c.name, unread: c.unread, last: c.last && { body: c.last.body, mine: c.last.sender === "trainer", at: c.last.at.toISOString() } }))} />
      {children}
    </div>
  );
}
