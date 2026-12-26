import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chat } from "@/components/chat";
import { ConversationList } from "@/components/conversation-list";
import { BlockButton, ReportButton } from "@/components/safety";
import { Avatar, StatusTag } from "@/components/ui";
import { uuidRe } from "@/lib/format";
import { createClient, requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Conversación" };
export default async function Page({ params }: PageProps<"/mensajes/[id]">) {
  const { id } = await params;
  if (!uuidRe.test(id)) notFound();
  const v = await requireViewer(`/mensajes/${id}`);
  const db = await createClient();
  await db.rpc("mark_conversation_read", { p_id: id });
  const P = "id, full_name, avatar_path, deleted_at";
  const { data: c } = await db
    .from("conversations")
    .select(
      `*, client:profiles!conversations_client_id_fkey(${P}), worker:profiles!conversations_worker_id_fkey(${P}), tasks(id, title, status)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!c) notFound();
  const o = c.client_id === v.id ? c.worker : c.client;
  const [{ data: msgs }, { data: block }] = await Promise.all([
    db
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", id)
      .order("id", { ascending: false })
      .limit(50),
    db.from("blocks").select("blocked_id").eq("blocked_id", o.id).maybeSingle(),
  ]);
  const locked = o.deleted_at
    ? "Esta persona eliminó su cuenta."
    : block
      ? "Bloqueaste a esta persona."
      : v.status.suspended_reason
        ? "Tu cuenta está suspendida."
        : null;
  return (
    <div className="wrap grid items-start gap-6 pt-3 md:pt-6 lg:grid-cols-[21rem_1fr]">
      <div className="hidden lg:block">
        <h1 className="mb-4 text-2xl">Mensajes</h1>
        <ConversationList current={id} />
      </div>
      <section className="panel flex h-[calc(100dvh-6rem)] flex-col overflow-hidden md:h-[calc(100dvh-8rem)]">
        <header className="flex flex-wrap items-center gap-3 border-b border-line p-3 sm:px-4">
          <Link
            href="/mensajes"
            aria-label="Volver a mensajes"
            className="flex size-10 items-center justify-center rounded-xl hover:bg-ground lg:hidden"
          >
            <ArrowLeft size={21} aria-hidden />
          </Link>
          <Avatar name={o.full_name} path={o.avatar_path} />
          <div className="min-w-0 flex-1">
            {o.deleted_at ? (
              <b>{o.full_name}</b>
            ) : (
              <Link
                href={`/u/${o.id}`}
                className="block truncate font-semibold hover:underline"
              >
                {o.full_name}
              </Link>
            )}
            {c.tasks ? (
              <Link
                href={`/tareas/${c.tasks.id}`}
                className="block truncate text-sm text-green hover:underline"
              >
                {c.tasks.title}
              </Link>
            ) : (
              <span className="text-sm text-muted">Tarea no disponible</span>
            )}
          </div>
          {c.tasks && (
            <span className="hidden sm:block">
              <StatusTag status={c.tasks.status} />
            </span>
          )}
          {!o.deleted_at && (
            <div className="flex max-sm:w-full">
              <ReportButton userId={o.id} what={`a ${o.full_name}`} />
              <BlockButton userId={o.id} name={o.full_name} blocked={!!block} />
            </div>
          )}
        </header>
        <Chat
          key={id}
          id={id}
          me={v.id}
          initial={(msgs ?? []).toReversed()}
          hasMore={msgs?.length === 50}
          locked={locked}
        />
      </section>
    </div>
  );
}
