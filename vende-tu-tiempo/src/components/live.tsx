"use client";
import { Bell, MessageCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { subscribe } from "@/lib/supabase/client";

type Counts = { messages: number; notifications: number };
const Ctx = createContext<Counts>({ messages: 0, notifications: 0 });
export const useCounts = () => useContext(Ctx);

/** Mantiene al día los contadores y avisa de novedades en toda la app. */
export function LiveProvider({
  userId,
  initial,
  children,
}: {
  userId: string | null;
  initial: Counts;
  children: ReactNode;
}) {
  const [counts, setCounts] = useState(initial);
  const [toast, setToast] = useState<{
    title: string;
    body: string;
    link: string;
  } | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  useEffect(() => {
    path.current = pathname;
  }, [pathname]);
  useEffect(() => {
    setCounts({
      messages: initial.messages,
      notifications: initial.notifications,
    });
  }, [initial.messages, initial.notifications]);

  useEffect(() => {
    if (!userId) return;
    return subscribe((db) => {
      const sync = async () => {
        const { data } = await db.rpc("my_status");
        const s = data as {
          unread_messages: number;
          unread_notifications: number;
        } | null;
        if (s)
          setCounts({
            messages: s.unread_messages,
            notifications: s.unread_notifications,
          });
      };
      return db
        .channel(`live-${userId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages" },
          () => {
            if (!path.current.startsWith("/mensajes/")) void sync();
          },
        )
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          (e) => {
            const n = e.new as { title: string; body: string; link: string };
            if (path.current === n.link && n.link.startsWith("/mensajes/"))
              return;
            void sync();
            setToast(n);
            // No se refresca mientras se llena un formulario largo.
            if (
              !path.current.startsWith("/publicar") &&
              !path.current.endsWith("/editar")
            )
              router.refresh();
          },
        )
        .subscribe();
    });
  }, [userId, router]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <Ctx value={counts}>
      {children}
      <div
        aria-live="polite"
        className="fixed inset-x-4 bottom-24 z-50 sm:right-6 sm:bottom-6 sm:left-auto sm:w-88"
      >
        {toast && (
          <Link
            href={toast.link}
            onClick={() => setToast(null)}
            className="rise block rounded-2xl bg-ink p-4 text-white shadow-lift"
          >
            <b>{toast.title}</b>
            <span className="mt-0.5 line-clamp-2 block text-sm text-haze">
              {toast.body}
            </span>
          </Link>
        )}
      </div>
    </Ctx>
  );
}

export function Badge({
  kind,
  className = "",
}: {
  kind: keyof Counts;
  className?: string;
}) {
  const n = useCounts()[kind];
  return n > 0 ? (
    <span
      className={`num flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[0.7rem] leading-none font-bold text-white ${className}`}
    >
      <span className="sr-only">Sin leer: </span>
      {n > 99 ? "99+" : n}
    </span>
  ) : null;
}
export const BellLink = () => (
  <Link
    href="/notificaciones"
    aria-label="Notificaciones"
    className="relative flex size-11 items-center justify-center rounded-xl hover:bg-[#e6eeee]"
  >
    <Bell size={21} aria-hidden />
    <Badge kind="notifications" className="absolute top-1 right-0.5" />
  </Link>
);
export const MessagesLink = ({ className }: { className: string }) => (
  <Link href="/mensajes" className={className}>
    <MessageCircle size={18} aria-hidden /> Mensajes <Badge kind="messages" />
  </Link>
);
