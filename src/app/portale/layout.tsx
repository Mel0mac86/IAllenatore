import { Shell } from "@/components/ui";
import { requireClient } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { user, client } = await requireClient();
  return (
    <Shell home="/portale" label="Menu" name={user.name} items={[["/portale", "Allenamento"], ["/portale/progressi", "Progressi"], ["/portale/storico", "Storico"]]}>
      {client ? children : <section className="card grid gap-2"><h1>Percorso non attivo</h1><p className="text-muted">Il tuo trainer non ha un percorso attivo per te in questo momento. Contattalo per riprendere.</p></section>}
    </Shell>
  );
}
