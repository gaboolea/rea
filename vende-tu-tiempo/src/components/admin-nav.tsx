"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const items = [
  ["", "Resumen"],
  ["/usuarios", "Usuarios"],
  ["/tareas", "Publicaciones"],
  ["/denuncias", "Denuncias"],
  ["/verificaciones", "Verificaciones"],
  ["/moderacion", "Filtro de palabras"],
  ["/categorias", "Categorías"],
  ["/comunas", "Comunas"],
  ["/transacciones", "Transacciones"],
  ["/ajustes", "Comisión y planes"],
  ["/registro", "Registro de acciones"],
];
export function AdminNav() {
  const p = usePathname();
  return (
    <nav
      aria-label="Administración"
      className="flex gap-1 overflow-x-auto lg:sticky lg:top-24 lg:flex-col"
    >
      {items.map(([h, l]) => (
        <Link
          key={h}
          href={`/admin${h}`}
          aria-current={p === `/admin${h}` ? "page" : undefined}
          className="rounded-xl px-3.5 py-2.5 font-semibold whitespace-nowrap text-muted hover:bg-[#e6eeee] aria-[current=page]:bg-ink aria-[current=page]:text-white"
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
