import type { Metadata } from "next";
import { createClient } from "@/actions/clients";
import { ClientFields } from "@/components/client-fields";
import { ActionForm } from "@/components/form";
import { PageHead } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";

export const metadata: Metadata = { title: "Nuovo cliente" };
export default async function Page() {
  await requireTrainer();
  return <><PageHead title="Nuovo cliente" /><section className="card"><ActionForm action={createClient} submit="Crea cliente"><ClientFields /></ActionForm></section></>;
}
