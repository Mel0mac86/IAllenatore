import { Shell } from "@/components/ui";
import { requireClient } from "@/lib/auth";
import { unreadFor } from "@/lib/chat";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { user } = await requireClient();
  return (
    <Shell home="/portale" label="Menu" name={user.name} sub="Cliente" items={[
      { href: "/portale", text: "Allenamento", icon: "esercizi" }, { href: "/portale/progressi", text: "Progressi", icon: "progressi" },
      { href: "/portale/messaggi", text: "Messaggi", icon: "messaggi", badge: await unreadFor(user) },
      { href: "/portale/storico", text: "Storico", icon: "storico" }, { href: "/portale/profilo", text: "Profilo", icon: "profilo" },
    ]}>{children}</Shell>
  );
}
