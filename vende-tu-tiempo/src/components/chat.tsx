"use client";
import { SendHorizontal } from "lucide-react";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { createClient, subscribe } from "@/lib/supabase/client";
import { time } from "@/lib/format";

type Msg = { id: number; sender_id: string; body: string; created_at: string };
const label = (d: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(d));

export function Chat({
  id,
  me,
  initial,
  locked,
  hasMore,
}: {
  id: string;
  me: string;
  initial: Msg[];
  locked: string | null;
  hasMore: boolean;
}) {
  const [msgs, setMsgs] = useState(initial);
  const [more, setMore] = useState(hasMore);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const last = msgs.at(-1)?.id ?? 0;
  const merge = useCallback(
    (n: Msg[]) =>
      setMsgs((old) =>
        [...new Map([...old, ...n].map((m) => [m.id, m])).values()].sort(
          (a, b) => a.id - b.id,
        ),
      ),
    [],
  );

  useEffect(() => {
    const db = createClient();
    const read = () => {
      if (document.visibilityState === "visible")
        void db.rpc("mark_conversation_read", { p_id: id }).then();
    };
    // Al (re)conectar se recupera lo que pudo llegar mientras no había conexión.
    const catchUp = async () => {
      const { data } = await db
        .from("messages")
        .select("id, sender_id, body, created_at")
        .eq("conversation_id", id)
        .order("id", { ascending: false })
        .limit(50);
      if (data) merge(data);
      read();
    };
    const stop = subscribe((live) =>
      live
        .channel(`chat-${id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${id}`,
          },
          (e) => {
            merge([e.new as Msg]);
            read();
          },
        )
        .subscribe((s) => {
          setOffline(s === "CHANNEL_ERROR" || s === "TIMED_OUT");
          if (s === "SUBSCRIBED") void catchUp();
        }),
    );
    const vis = () => {
      if (document.visibilityState === "visible") void catchUp();
    };
    document.addEventListener("visibilitychange", vis);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      stop();
    };
  }, [id, merge]);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [last]);

  async function older() {
    const { data } = await createClient()
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", id)
      .lt("id", msgs[0].id)
      .order("id", { ascending: false })
      .limit(50);
    if (data) {
      merge(data);
      setMore(data.length === 50);
    }
  }
  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    const { data, error: e } = await createClient().rpc("send_message", {
      p_conversation_id: id,
      p_body: body,
    });
    setSending(false);
    if (e) {
      setError(
        e.code === "P0001"
          ? e.message
          : "No se envió. Revisa tu conexión e inténtalo otra vez.",
      );
      return;
    }
    merge([
      { id: data, sender_id: me, body, created_at: new Date().toISOString() },
    ]);
    setText("");
  }

  return (
    <>
      <div
        ref={box}
        role="log"
        aria-label="Mensajes"
        tabIndex={0}
        className="flex-1 space-y-2 overflow-y-auto px-4 py-5 focus-visible:-outline-offset-3"
      >
        {more && (
          <div className="text-center">
            <button
              onClick={() => void older()}
              className="btn btn-ghost btn-sm"
            >
              Ver mensajes anteriores
            </button>
          </div>
        )}
        {msgs.length === 0 && (
          <p className="mx-auto max-w-sm py-10 text-center text-muted">
            Escribe el primer mensaje. Acuerden aquí la hora, los detalles y el
            pago para que quede registro.
          </p>
        )}
        {msgs.map((m, i) => (
          <Fragment key={m.id}>
            {(i === 0 ||
              label(msgs[i - 1].created_at) !== label(m.created_at)) && (
              <p className="py-3 text-center text-sm font-semibold text-muted first-letter:uppercase">
                {label(m.created_at)}
              </p>
            )}
            <div
              className={`flex ${m.sender_id === me ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 sm:max-w-[70%] ${m.sender_id === me ? "rounded-br-md bg-green text-white" : "rounded-bl-md bg-[#e4eceb]"}`}
              >
                <span className="sr-only">
                  {m.sender_id === me ? "Tú: " : ""}
                </span>
                <p className="break-words whitespace-pre-line">{m.body}</p>
                <time
                  dateTime={m.created_at}
                  className={`num mt-0.5 block text-right text-xs ${m.sender_id === me ? "text-[#d5f3e4]" : "text-muted"}`}
                >
                  {time(m.created_at)}
                </time>
              </div>
            </div>
          </Fragment>
        ))}
      </div>
      <div className="border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {offline && (
          <p role="status" className="mb-2 text-sm text-sun-ink">
            Sin conexión en tiempo real. Estamos reintentando.
          </p>
        )}
        {error && (
          <p role="alert" className="mb-2 text-sm text-danger">
            {error}
          </p>
        )}
        {locked ? (
          <p className="py-2 text-center text-muted">{locked}</p>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <textarea
              aria-label="Escribe un mensaje"
              rows={1}
              value={text}
              maxLength={2000}
              placeholder="Escribe un mensaje"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
              }}
              className="field field-sizing-content max-h-36 !min-h-11 flex-1 resize-none"
            />
            <button
              className="btn btn-primary !px-4"
              disabled={sending || !text.trim()}
              aria-label="Enviar"
            >
              <SendHorizontal size={20} aria-hidden />
            </button>
          </form>
        )}
      </div>
    </>
  );
}
