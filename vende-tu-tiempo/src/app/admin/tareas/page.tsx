import Link from "next/link";
import { featureTask, moderateTask } from "@/actions/admin";
import { ActionForm, ConfirmAction, Field, Submit } from "@/components/form";
import { Empty, PageHead, StatusTag } from "@/components/ui";
import { clp, dateOnly, taskStatus, type TaskStatus } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
const PAGE = 30;
export default async function Page({
  searchParams,
}: PageProps<"/admin/tareas">) {
  const sp = await searchParams,
    st = String(sp.estado ?? ""),
    q = String(sp.q ?? "").trim(),
    page = Math.max(1, Number.parseInt(String(sp.pagina ?? 1), 10) || 1);
  const db = await createClient();
  let query = db
    .from("tasks")
    .select(
      "id, title, description, status, budget, created_at, moderation_note, featured_until, client_id, client:profiles!tasks_client_id_fkey(full_name), cities(name)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (st in taskStatus) query = query.eq("status", st as TaskStatus);
  if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, "\\$&")}%`);
  const { data, count, error } = await query;
  if (error) throw new Error(error.message);
  const link = (n: number) =>
    `?${new URLSearchParams({ q, estado: st, pagina: String(n) })}`;
  return (
    <>
      <PageHead title="Publicaciones" />
      <form className="mb-5 flex flex-wrap gap-2">
        <input
          name="q"
          type="search"
          defaultValue={q}
          aria-label="Buscar por título"
          placeholder="Título"
          className="field flex-1 basis-52"
        />
        <select
          name="estado"
          aria-label="Estado"
          defaultValue={st}
          className="field !w-auto"
        >
          <option value="">Todos los estados</option>
          {Object.entries(taskStatus).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn btn-primary">Filtrar</button>
      </form>
      {data.length ? (
        <ul className="panel divide-y divide-line">
          {data.map((t) => {
            const feat =
              !!t.featured_until && new Date(t.featured_until) > new Date();
            return (
              <li key={t.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 basis-72">
                    <Link
                      href={`/tareas/${t.id}`}
                      className="font-semibold break-words hover:underline"
                    >
                      {t.title}
                    </Link>
                    <p className="num text-sm text-muted">
                      <Link href={`/u/${t.client_id}`} className="underline">
                        {t.client.full_name}
                      </Link>{" "}
                      · {t.cities.name} · {clp(t.budget)} ·{" "}
                      {dateOnly(t.created_at)}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {feat && (
                      <span className="tag bg-sun-soft text-sun-ink">
                        Destacada
                      </span>
                    )}
                    <StatusTag status={t.status} />
                  </div>
                </div>
                {t.status === "in_review" && (
                  <p className="mt-2 max-w-[75ch] break-words whitespace-pre-line">
                    {t.description}
                  </p>
                )}
                {t.moderation_note && (
                  <p className="mt-2 text-sm text-sun-ink">
                    Motivo: {t.moderation_note}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-start gap-2">
                  {t.status === "in_review" && (
                    <ActionForm action={moderateTask}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="action" value="approve" />
                      <Submit className="btn btn-primary btn-sm">
                        Aprobar
                      </Submit>
                    </ActionForm>
                  )}
                  {[
                    "open",
                    "paused",
                    "in_review",
                    "assigned",
                    "delivered",
                  ].includes(t.status) && (
                    <ConfirmAction
                      action={moderateTask}
                      fields={{ id: t.id, action: "remove" }}
                      triggerClass="btn btn-outline btn-sm"
                      trigger="Retirar"
                      title="¿Retirar esta publicación?"
                      body="Dejará de mostrarse y avisaremos a las personas involucradas."
                      confirm="Retirar"
                      danger
                    >
                      <Field label="Motivo (lo verá el autor)">
                        <textarea
                          name="note"
                          required
                          minLength={5}
                          maxLength={300}
                          rows={3}
                          className="field"
                        />
                      </Field>
                    </ConfirmAction>
                  )}
                  {t.status === "removed" && (
                    <ConfirmAction
                      action={moderateTask}
                      fields={{ id: t.id, action: "restore" }}
                      triggerClass="btn btn-outline btn-sm"
                      trigger="Restaurar"
                      title="¿Restaurar esta publicación?"
                      body="Quedará en pausa para que su autor la reactive."
                      confirm="Restaurar"
                    />
                  )}
                  {t.status === "open" && (
                    <ConfirmAction
                      action={featureTask}
                      fields={{ id: t.id }}
                      triggerClass="btn btn-ghost btn-sm"
                      trigger="Destacar"
                      title="Destacar sin cobro"
                      body="Con 0 días se quita el destacado."
                      confirm="Guardar"
                    >
                      <Field label="Días desde hoy">
                        <input
                          name="days"
                          type="number"
                          min={0}
                          max={90}
                          defaultValue={feat ? 0 : 7}
                          required
                          className="field"
                        />
                      </Field>
                    </ConfirmAction>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title="No hay publicaciones con ese filtro" />
      )}
      {(count ?? 0) > PAGE && (
        <div className="num mt-5 flex items-center gap-3">
          {page > 1 && (
            <Link className="btn btn-outline btn-sm" href={link(page - 1)}>
              Anterior
            </Link>
          )}
          Página {page} de {Math.ceil((count ?? 0) / PAGE)}
          {page * PAGE < (count ?? 0) && (
            <Link className="btn btn-outline btn-sm" href={link(page + 1)}>
              Siguiente
            </Link>
          )}
        </div>
      )}
    </>
  );
}
