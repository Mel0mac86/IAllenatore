import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IAllenatore, il gestionale per personal trainer", template: "%s | IAllenatore" },
  description: "Clienti, schede, sedute e pagamenti in un solo posto. L'IA prepara la bozza della scheda, tu la rifinisci e il cliente la segue dal telefono.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="it"><body>{children}</body></html>;
}
