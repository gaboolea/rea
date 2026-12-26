import type { Metadata } from "next";
import Link from "next/link";
import { markNotificationsRead } from "@/actions/marketplace";
import { Empty, PageHead } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { createClient, requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Notificaciones" };
export default async function Page() {
  const v = await requireViewer("/notificaciones");
  const { data } = await (
    await createClient()
  )
    .from("notifications")
    .select("*")
    .order("id", { ascending: false })
    .limit(60);
  return (
    <div className="wrap max-w-3xl pt-9">
      <PageHead title="Notificaciones" />
      {v.status.unread_notifications > 0 && (
        <form action={markNotificationsRead} className="mb-4">
          <button className="btn btn-outline btn-sm">
            Marcar todas como leídas
          </button>
        </form>
      )}
      {data?.length ? (
        <ul className="panel divide-y divide-line overflow-hidden">
          {data.map((n) => (
            <li key={n.id}>
              <Link
                href={n.link}
                className={`flex gap-4 px-5 py-4 hover:bg-ground focus-visible:-outline-offset-3 ${n.read_at ? "" : "bg-mint-soft"}`}
              >
                <span className="min-w-0 flex-1">
                  <span className={n.read_at ? "" : "font-semibold"}>
                    {!n.read_at && <span className="sr-only">Nueva: </span>}
                    {n.title}
                  </span>
                  <span className="block truncate text-sm text-muted">
                    {n.body}
                  </span>
                </span>
                <time className="num shrink-0 text-sm text-muted">
                  {dateTime(n.created_at)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No tienes notificaciones">
          <p>Aquí verás propuestas, contrataciones y mensajes nuevos.</p>
        </Empty>
      )}
    </div>
  );
}
