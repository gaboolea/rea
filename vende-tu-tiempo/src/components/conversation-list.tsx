import Link from "next/link";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { Avatar, Empty } from "./ui";

export async function ConversationList({ current }: { current?: string }) {
  const { data } = await (await createClient()).rpc("my_conversations");
  if (!data?.length)
    return (
      <Empty title="Aún no tienes conversaciones">
        <p>
          Se abren cuando un cliente te escribe o cuando se acepta una
          propuesta.
        </p>
        <Link href="/explorar" className="btn btn-primary mt-5">
          Encontrar tareas
        </Link>
      </Empty>
    );
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {data.map((c) => (
        <li key={c.id}>
          <Link
            href={`/mensajes/${c.id}`}
            aria-current={c.id === current ? "true" : undefined}
            className="flex gap-3 p-4 hover:bg-ground focus-visible:-outline-offset-3 aria-[current=true]:bg-mint-soft"
          >
            <Avatar name={c.other_name} path={c.other_avatar} />
            <span className="min-w-0 flex-1">
              <span className="flex justify-between gap-2">
                <b className="truncate">{c.other_name}</b>
                <time className="num shrink-0 text-xs leading-6 text-muted">
                  {dateTime(c.last_message_at)}
                </time>
              </span>
              <span className="block truncate text-sm text-green">
                {c.task_title}
              </span>
              <span className="flex items-center gap-2">
                <span
                  className={`flex-1 truncate text-sm ${c.unread > 0 ? "font-semibold" : "text-muted"}`}
                >
                  {c.last_message ?? "Sin mensajes todavía"}
                </span>
                {c.unread > 0 && c.id !== current && (
                  <span className="num rounded-full bg-danger px-1.5 text-xs leading-5 font-bold text-white">
                    <span className="sr-only">Sin leer: </span>
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
