import Link from "next/link";
import { grantPremium, setSuspension } from "@/actions/admin";
import { ConfirmAction, Field } from "@/components/form";
import { PageHead } from "@/components/ui";
import { dateOnly } from "@/lib/format";
import { createClient, isPremium } from "@/lib/supabase/server";
const PAGE = 30;
export default async function Page({
  searchParams,
}: PageProps<"/admin/usuarios">) {
  const sp = await searchParams,
    q = String(sp.q ?? ""),
    page = Math.max(1, Number.parseInt(String(sp.pagina ?? 1), 10) || 1);
  const { data, error } = await (
    await createClient()
  ).rpc("admin_list_users", {
    p_q: q,
    p_limit: PAGE,
    p_offset: (page - 1) * PAGE,
  });
  if (error) throw new Error(error.message);
  const total = Number(data[0]?.total ?? 0);
  return (
    <>
      <PageHead title="Usuarios" />
      <form className="mb-4 flex gap-2">
        <input
          name="q"
          type="search"
          defaultValue={q}
          aria-label="Buscar por nombre o correo"
          placeholder="Nombre o correo"
          className="field"
        />
        <button className="btn btn-primary">Buscar</button>
      </form>
      <p className="num mb-3 text-muted">
        {total} {total === 1 ? "persona" : "personas"}
      </p>
      <div className="panel overflow-x-auto">
        <table className="data">
          <thead>
            <tr>
              <th>Persona</th>
              <th>Actividad</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link
                    href={`/u/${u.id}`}
                    className="font-semibold hover:underline"
                  >
                    {u.full_name}
                  </Link>
                  <span className="block text-muted">{u.email}</span>
                  <span className="num text-xs text-muted">
                    Desde {dateOnly(u.created_at)}
                  </span>
                </td>
                <td className="num whitespace-nowrap">
                  {u.completed_jobs}{" "}
                  {u.completed_jobs === 1 ? "trabajo" : "trabajos"}
                  <br />
                  {u.rating_avg ? `${u.rating_avg} de 5` : "Sin calificar"}
                  <br />
                  {u.reports > 0 ? (
                    <b className="text-danger">
                      {u.reports} {u.reports === 1 ? "denuncia" : "denuncias"}
                    </b>
                  ) : (
                    "Sin denuncias"
                  )}
                </td>
                <td>
                  <div className="flex max-w-48 flex-wrap gap-1">
                    {u.is_admin && (
                      <span className="tag bg-ink text-white">
                        Administrador
                      </span>
                    )}
                    {u.suspended_reason && (
                      <span className="tag bg-danger-soft whitespace-normal text-danger">
                        Suspendida: {u.suspended_reason}
                      </span>
                    )}
                    {u.is_verified && (
                      <span className="tag bg-mint-soft text-green-dark">
                        Verificada
                      </span>
                    )}
                    {isPremium(u.premium_until) && (
                      <span className="tag bg-sun-soft text-sun-ink">
                        Premium hasta {dateOnly(u.premium_until)}
                      </span>
                    )}
                    {!u.email_confirmed && (
                      <span className="tag bg-[#e8eef0] text-muted">
                        Correo sin confirmar
                      </span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    {!u.is_admin &&
                      (u.suspended_reason ? (
                        <ConfirmAction
                          action={setSuspension}
                          fields={{ user_id: u.id, lift: "1" }}
                          triggerClass="btn btn-outline btn-sm"
                          trigger="Reactivar"
                          title={`¿Reactivar a ${u.full_name}?`}
                          confirm="Reactivar"
                        />
                      ) : (
                        <ConfirmAction
                          action={setSuspension}
                          fields={{ user_id: u.id }}
                          triggerClass="btn btn-outline btn-sm"
                          trigger="Suspender"
                          title={`¿Suspender a ${u.full_name}?`}
                          body="No podrá publicar, postular ni escribir, y sus tareas dejarán de mostrarse."
                          confirm="Suspender"
                          danger
                        >
                          <Field label="Motivo (lo verá la persona)">
                            <textarea
                              name="reason"
                              required
                              minLength={5}
                              maxLength={300}
                              rows={3}
                              className="field"
                            />
                          </Field>
                        </ConfirmAction>
                      ))}
                    <ConfirmAction
                      action={grantPremium}
                      fields={{ user_id: u.id }}
                      triggerClass="btn btn-ghost btn-sm"
                      trigger="Premium"
                      title={`Premium para ${u.full_name}`}
                      body="Es una cortesía: no genera cobro ni transacción. Con 0 días se quita el plan."
                      confirm="Guardar"
                    >
                      <Field label="Días desde hoy">
                        <input
                          name="days"
                          type="number"
                          min={0}
                          max={400}
                          defaultValue={30}
                          required
                          className="field"
                        />
                      </Field>
                    </ConfirmAction>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total > PAGE && (
        <div className="num mt-5 flex items-center gap-3">
          {page > 1 && (
            <Link
              className="btn btn-outline btn-sm"
              href={`?q=${encodeURIComponent(q)}&pagina=${page - 1}`}
            >
              Anterior
            </Link>
          )}
          Página {page} de {Math.ceil(total / PAGE)}
          {page * PAGE < total && (
            <Link
              className="btn btn-outline btn-sm"
              href={`?q=${encodeURIComponent(q)}&pagina=${page + 1}`}
            >
              Siguiente
            </Link>
          )}
        </div>
      )}
    </>
  );
}
