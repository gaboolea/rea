import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import {
  clp,
  dateTime,
  transactionKind,
  transactionStatus,
  type TransactionStatus,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
const PAGE = 50;
export default async function Page({
  searchParams,
}: PageProps<"/admin/transacciones">) {
  const sp = await searchParams,
    st = String(sp.estado ?? ""),
    page = Math.max(1, Number.parseInt(String(sp.pagina ?? 1), 10) || 1);
  let q = (await createClient())
    .from("transactions")
    .select("*, profiles(full_name), tasks(title)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (st in transactionStatus) q = q.eq("status", st as TransactionStatus);
  const { data, count, error } = await q;
  if (error) throw new Error(error.message);
  return (
    <>
      <PageHead title="Transacciones">
        “Registrada, sin cobro” es un trabajo que las personas pagaron
        directamente entre ellas. Solo “Pagada” es dinero recibido por la
        plataforma.
      </PageHead>
      <form className="mb-4 flex gap-2">
        <select
          name="estado"
          aria-label="Estado"
          defaultValue={st}
          className="field !w-auto"
        >
          <option value="">Todos los estados</option>
          {Object.entries(transactionStatus).map(([k, s]) => (
            <option key={k} value={k}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn btn-primary">Filtrar</button>
      </form>
      {data.length ? (
        <div className="panel overflow-x-auto">
          <table className="data">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Persona</th>
                <th>Monto</th>
                <th>Plataforma</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id}>
                  <td className="num whitespace-nowrap">
                    {dateTime(t.created_at)}
                  </td>
                  <td>
                    {transactionKind[t.kind]}
                    {t.task_id && (
                      <Link
                        href={`/tareas/${t.task_id}`}
                        className="block max-w-56 truncate text-sm text-green"
                      >
                        {t.tasks?.title}
                      </Link>
                    )}
                    {t.provider_payment_id && (
                      <span className="num block text-xs text-muted">
                        {t.provider} {t.provider_payment_id}
                      </span>
                    )}
                  </td>
                  <td>
                    <Link href={`/u/${t.user_id}`} className="hover:underline">
                      {t.profiles.full_name}
                    </Link>
                  </td>
                  <td className="num">{clp(t.amount)}</td>
                  <td className="num">{clp(t.platform_amount)}</td>
                  <td>
                    <span className={`tag ${transactionStatus[t.status].tone}`}>
                      {transactionStatus[t.status].label}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No hay transacciones" />
      )}
      {(count ?? 0) > PAGE && (
        <div className="num mt-5 flex items-center gap-3">
          {page > 1 && (
            <Link
              className="btn btn-outline btn-sm"
              href={`?estado=${st}&pagina=${page - 1}`}
            >
              Anterior
            </Link>
          )}
          Página {page}
          {page * PAGE < (count ?? 0) && (
            <Link
              className="btn btn-outline btn-sm"
              href={`?estado=${st}&pagina=${page + 1}`}
            >
              Siguiente
            </Link>
          )}
        </div>
      )}
    </>
  );
}
