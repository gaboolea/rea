import Link from "next/link";
import { resolveReport } from "@/actions/admin";
import { ConfirmAction, Field } from "@/components/form";
import { Empty, PageHead, Tabs } from "@/components/ui";
import { dateTime, reportReasons } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
export default async function Page({
  searchParams,
}: PageProps<"/admin/denuncias">) {
  const closed = (await searchParams).ver === "cerradas";
  const base = (await createClient())
    .from("reports")
    .select(
      "*, reporter:profiles!reports_reporter_id_fkey(full_name), target:profiles!reports_user_id_fkey(full_name), tasks(title)",
    )
    .order("created_at", { ascending: !closed })
    .limit(100);
  const { data, error } = await (closed
    ? base.neq("status", "open")
    : base.eq("status", "open"));
  if (error) throw new Error(error.message);
  return (
    <>
      <PageHead title="Denuncias" />
      <Tabs
        label="Estado"
        current={closed ? "c" : "a"}
        items={[
          { key: "a", label: "Abiertas", href: "/admin/denuncias" },
          {
            key: "c",
            label: "Cerradas",
            href: "/admin/denuncias?ver=cerradas",
          },
        ]}
      />
      {data.length ? (
        <ul className="panel divide-y divide-line">
          {data.map((r) => (
            <li key={r.id} className="p-5">
              <p className="font-semibold">{reportReasons[r.reason]}</p>
              <p className="mt-0.5">
                {r.task_id ? (
                  <>
                    Tarea:{" "}
                    <Link className="link" href={`/tareas/${r.task_id}`}>
                      {r.tasks?.title}
                    </Link>
                  </>
                ) : (
                  <>
                    Persona:{" "}
                    <Link className="link" href={`/u/${r.user_id}`}>
                      {r.target?.full_name}
                    </Link>
                  </>
                )}
              </p>
              {r.details && (
                <p className="mt-2 max-w-[75ch] break-words whitespace-pre-line">
                  {r.details}
                </p>
              )}
              <p className="num mt-2 text-sm text-muted">
                Denunció {r.reporter.full_name} · {dateTime(r.created_at)}
              </p>
              {r.status === "open" ? (
                <div className="mt-3 flex gap-2">
                  {(
                    [
                      [
                        "resolved",
                        "Resolver",
                        "Escribe la medida que tomaste. Para retirar la tarea o suspender la cuenta, usa sus secciones.",
                      ],
                      [
                        "dismissed",
                        "Descartar",
                        "Úsalo si no hay una infracción.",
                      ],
                    ] as const
                  ).map(([s, l, b]) => (
                    <ConfirmAction
                      key={s}
                      action={resolveReport}
                      fields={{ id: r.id, status: s }}
                      triggerClass={`btn btn-sm ${s === "resolved" ? "btn-primary" : "btn-outline"}`}
                      trigger={l}
                      title={`${l} denuncia`}
                      body={b}
                      confirm={l}
                    >
                      <Field label="Nota interna">
                        <textarea
                          name="note"
                          required
                          minLength={3}
                          maxLength={500}
                          rows={3}
                          className="field"
                        />
                      </Field>
                    </ConfirmAction>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm">
                  <b>{r.status === "resolved" ? "Resuelta" : "Descartada"}:</b>{" "}
                  {r.resolution}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          title={
            closed ? "No hay denuncias cerradas" : "No hay denuncias abiertas"
          }
        />
      )}
    </>
  );
}
