import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { clp } from "@/lib/format";
import { createClient, requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Estadísticas" };
type Stats = {
  proposals: number;
  accepted: number;
  avg_price: number | null;
  avg_accepted: number | null;
  months: { month: string; amount: number }[];
  categories: { name: string; jobs: number; amount: number }[];
};
export default async function Page() {
  const v = await requireViewer("/panel/estadisticas");
  if (!v.premium)
    return (
      <div className="wrap max-w-3xl pt-9">
        <PageHead title="Estadísticas" />
        <Empty title="Las estadísticas son parte de Premium">
          <p>
            Mira tu tasa de aceptación, tus precios y tus ingresos por mes y
            categoría.
          </p>
          <Link href="/premium" className="btn btn-primary mt-5">
            Conocer Premium
          </Link>
        </Empty>
      </div>
    );
  const s = (await (await createClient()).rpc("my_worker_stats"))
    .data as unknown as Stats;
  const month = (m: string) =>
    new Intl.DateTimeFormat("es-CL", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${m}-01T00:00:00Z`));
  const facts = [
    ["Propuestas enviadas", s.proposals],
    [
      "Aceptadas",
      s.proposals
        ? `${s.accepted} (${Math.round((s.accepted / s.proposals) * 100)}%)`
        : "0",
    ],
    ["Precio promedio ofrecido", s.avg_price ? clp(s.avg_price) : "Sin datos"],
    [
      "Precio promedio aceptado",
      s.avg_accepted ? clp(s.avg_accepted) : "Sin datos",
    ],
  ];
  return (
    <div className="wrap max-w-4xl pt-9">
      <PageHead title="Estadísticas">
        Tu rendimiento desde que te uniste.
      </PageHead>
      <dl className="panel grid gap-px overflow-hidden bg-line sm:grid-cols-2">
        {facts.map(([k, x]) => (
          <div key={k} className="bg-white p-5">
            <dt className="text-muted">{k}</dt>
            <dd className="num font-display text-2xl font-bold">{x}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-2">
        <section className="panel overflow-x-auto">
          <h2 className="px-4 pt-5 text-xl">Acordado por mes</h2>
          <table className="data mt-2">
            <tbody>
              {s.months.map((m) => (
                <tr key={m.month}>
                  <td className="first-letter:uppercase">{month(m.month)}</td>
                  <td className="num text-right font-semibold">
                    {clp(m.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="panel overflow-x-auto">
          <h2 className="px-4 pt-5 text-xl">Por categoría</h2>
          {s.categories.length ? (
            <table className="data mt-2">
              <tbody>
                {s.categories.map((c) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <td className="num">
                      {c.jobs} {c.jobs === 1 ? "trabajo" : "trabajos"}
                    </td>
                    <td className="num text-right font-semibold">
                      {clp(c.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-4 text-muted">
              Aparecerá cuando completes un trabajo.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
