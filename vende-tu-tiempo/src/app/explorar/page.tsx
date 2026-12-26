import type { Metadata } from "next";
import { Explorer } from "@/components/explorer";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Encontrar tareas" };
export default async function Page({ searchParams }: PageProps<"/explorar">) {
  return (
    <div className="wrap pt-9">
      <PageHead title="Encontrar tareas">
        Elige las que te acomoden y envía tu propuesta.
      </PageHead>
      <Explorer raw={await searchParams} base="/explorar" />
    </div>
  );
}
