import Link from "next/link";
import { PageHead } from "@/components/ui";
import { clp, day } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
type S = Record<
  | "users"
  | "users_30d"
  | "suspended"
  | "premium"
  | "tasks_open"
  | "tasks_active"
  | "tasks_completed"
  | "in_review"
  | "reports_open"
  | "verifications_pending"
  | "job_volume"
  | "commission_recorded"
  | "revenue_paid",
  number
> & { weeks: { week: string; tasks: number; users: number }[] };
export default async function Page() {
  const { data, error } = await (await createClient()).rpc("admin_stats");
  if (error) throw new Error(error.message);
  const s = data as unknown as S;
  const queue = [
    [
      "Publicaciones por aprobar",
      s.in_review,
      "/admin/tareas?estado=in_review",
    ],
    ["Denuncias abiertas", s.reports_open, "/admin/denuncias"],
    [
      "Verificaciones pendientes",
      s.verifications_pending,
      "/admin/verificaciones",
    ],
  ] as const;
  const group = (t: string, rows: [string, string | number][]) => (
    <section className="panel p-5">
      <h2 className="text-xl">{t}</h2>
      <dl className="mt-2 divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5">
            <dt className="text-muted">{k}</dt>
            <dd className="num font-semibold">
              {typeof v === "number" ? v.toLocaleString("es-CL") : v}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
  return (
    <>
      <PageHead title="Resumen" />
      <ul className="mb-6 grid gap-3 sm:grid-cols-3">
        {queue.map(([l, n, h]) => (
          <li key={h}>
            <Link
              href={h}
              className={`flex h-full items-center justify-between gap-3 rounded-[var(--radius-card)] px-5 py-4 font-semibold ${n ? "bg-sun-soft text-sun-ink" : "bg-[#e6eeee] text-muted"}`}
            >
              {l}
              <b className="num font-display text-3xl leading-none">{n}</b>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-5 md:grid-cols-2">
        {group("Ingresos de la plataforma", [
          ["Cobrado realmente", clp(s.revenue_paid)],
          ["Comisiones registradas, sin cobrar", clp(s.commission_recorded)],
          ["Valor de trabajos completados", clp(s.job_volume)],
        ])}
        {group("Personas", [
          ["Usuarios registrados", s.users],
          ["Nuevos en 30 días", s.users_30d],
          ["Con Premium", s.premium],
          ["Suspendidos", s.suspended],
        ])}
        {group("Tareas", [
          ["Disponibles", s.tasks_open],
          ["En curso", s.tasks_active],
          ["Completadas", s.tasks_completed],
        ])}
        <section className="panel overflow-x-auto">
          <h2 className="px-4 pt-5 text-xl">Últimas 8 semanas</h2>
          <table className="data mt-1">
            <thead>
              <tr>
                <th>Semana del</th>
                <th className="!text-right">Tareas</th>
                <th className="!text-right">Usuarios</th>
              </tr>
            </thead>
            <tbody>
              {s.weeks.toReversed().map((w) => (
                <tr key={w.week}>
                  <td>{day(w.week)}</td>
                  <td className="num text-right">{w.tasks}</td>
                  <td className="num text-right">{w.users}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
