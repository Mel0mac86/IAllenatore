import type { Metadata } from "next";
import { ProgramBuilder } from "@/components/program-builder";
import { PageHead } from "@/components/ui";
import { requireTrainer } from "@/lib/auth";
import { builderData } from "@/lib/builder-data";

export const metadata: Metadata = { title: "Nuova scheda" };
export const maxDuration = 300;
export default async function Page({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const data = await builderData(await requireTrainer());
  const wanted = (await searchParams).cliente;
  return <><PageHead title="Nuova scheda" /><ProgramBuilder id={null} content={null} clientId={data.clients.find((c) => c.id === wanted)?.id ?? null} {...data} /></>;
}
