"use client";
import {
  CircleUserRound,
  House,
  MessageCircle,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Badge } from "./live";

const active = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

export function NavLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const p = usePathname();
  return (
    <Link
      href={href}
      aria-current={active(p, href) ? "page" : undefined}
      className="flex h-11 items-center gap-2 rounded-xl px-3 font-semibold text-muted hover:text-ink aria-[current=page]:text-green"
    >
      {children}
    </Link>
  );
}

export function BottomNav() {
  const p = usePathname();
  // Dentro de una conversación el espacio inferior es para escribir.
  if (/^\/mensajes\/.+/.test(p)) return null;
  const item =
    "flex flex-1 flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold text-muted aria-[current=page]:text-green";
  const cur = (h: string) => (active(p, h) ? "page" : undefined);
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(4.25rem+env(safe-area-inset-bottom))] border-t border-line bg-white px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Link href="/" className={item} aria-current={cur("/")}>
        <House size={22} aria-hidden /> Inicio
      </Link>
      <Link href="/explorar" className={item} aria-current={cur("/explorar")}>
        <Search size={22} aria-hidden /> Explorar
      </Link>
      <Link href="/publicar" className={item} aria-current={cur("/publicar")}>
        <span className="flex size-8 items-center justify-center rounded-[0.7rem] bg-green text-white">
          <Plus size={22} aria-hidden />
        </span>{" "}
        Publicar
      </Link>
      <Link
        href="/mensajes"
        className={`${item} relative`}
        aria-current={cur("/mensajes")}
      >
        <MessageCircle size={22} aria-hidden /> Mensajes{" "}
        <Badge
          kind="messages"
          className="absolute top-1.5 left-[calc(50%+0.4rem)]"
        />
      </Link>
      <Link href="/perfil" className={item} aria-current={cur("/perfil")}>
        <CircleUserRound size={22} aria-hidden /> Mi perfil
      </Link>
    </nav>
  );
}

/** Menú de cuenta: se cierra al navegar, con Escape o al tocar fuera. */
export function Menu({
  trigger,
  label,
  children,
}: {
  trigger: ReactNode;
  label: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const p = usePathname();
  useEffect(() => {
    ref.current?.removeAttribute("open");
  }, [p]);
  useEffect(() => {
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !ref.current?.contains(e.target as Node)
      )
        ref.current?.removeAttribute("open");
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={ref} className="relative">
      <summary
        aria-label={label}
        className="flex size-11 items-center justify-center rounded-full"
      >
        {trigger}
      </summary>
      <div className="rise absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-line bg-white p-2 shadow-lift">
        {children}
      </div>
    </details>
  );
}
