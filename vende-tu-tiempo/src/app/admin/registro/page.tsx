import { Empty, PageHead } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const db = await createClient();
  const { data, error } = await db
    .from("admin_log")
    .select("*")
    .order("id", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  const { data: who } = await db
    .from("profiles")
    .select("id, full_name")
    .in("id", [...new Set(data.map((x) => x.admin_id))]);
  const name = new Map(who?.map((w) => [w.id, w.full_name]));
  return (
    <>
      <PageHead title="Registro de acciones">
        Las últimas 200 acciones administrativas.
      </PageHead>
      {data.length ? (
        <div className="panel overflow-x-auto">
          <table className="data">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Quién</th>
                <th>Acción</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {data.map((l) => (
                <tr key={l.id}>
                  <td className="num whitespace-nowrap">
                    {dateTime(l.created_at)}
                  </td>
                  <td>{name.get(l.admin_id) ?? l.admin_id}</td>
                  <td>{l.action}</td>
                  <td className="break-all text-muted">
                    {l.target}
                    {l.detail && ` · ${l.detail}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="Sin acciones registradas" />
      )}
    </>
  );
}
