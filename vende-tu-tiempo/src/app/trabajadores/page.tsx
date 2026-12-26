import type { Metadata } from "next";
import Link from "next/link";
import {
  Avatar,
  Empty,
  PageHead,
  PremiumBadge,
  Rating,
  VerifiedBadge,
} from "@/components/ui";
import { createClient, getCategories, getCities } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Encontrar personas" };
const PAGE = 24;
export default async function Page({
  searchParams,
}: PageProps<"/trabajadores">) {
  const raw = await searchParams;
  const s = (k: string) =>
    typeof raw[k] === "string" ? (raw[k] as string) : "";
  const id = (k: string) => (/^\d{1,9}$/.test(s(k)) ? Number(s(k)) : undefined);
  const page = Math.max(1, Math.min(id("pagina") ?? 1, 1000));
  const [cities, cats, db] = await Promise.all([
    getCities(),
    getCategories(),
    createClient(),
  ]);
  const { data } = await db.rpc("list_workers", {
    p_category_id: id("categoria"),
    p_city_id: id("ciudad"),
    p_q: s("q").slice(0, 80),
    p_limit: PAGE,
    p_offset: (page - 1) * PAGE,
  });
  const total = Number(data?.[0]?.total ?? 0);
  const link = (n: number) =>
    `/trabajadores?${new URLSearchParams({ q: s("q"), categoria: s("categoria"), ciudad: s("ciudad"), pagina: String(n) })}`;
  return (
    <div className="wrap pt-9">
      <PageHead title="Encontrar personas">
        Personas que ofrecen su tiempo. Para contratar a alguien, publica tu
        tarea y espera su propuesta.
      </PageHead>
      <form className="panel mb-6 grid gap-3 p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
        <input
          type="search"
          name="q"
          defaultValue={s("q")}
          aria-label="Buscar por nombre o descripción"
          placeholder="Nombre o experiencia"
          className="field"
        />
        <select
          name="categoria"
          aria-label="Servicio"
          defaultValue={s("categoria")}
          className="field"
        >
          <option value="">Todos los servicios</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="ciudad"
          aria-label="Comuna"
          defaultValue={s("ciudad")}
          className="field"
        >
          <option value="">Todas las comunas</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button className="btn btn-primary">Buscar</button>
      </form>
      {data?.length ? (
        <ul className="panel divide-y divide-line overflow-hidden">
          {data.map((p) => (
            <li key={p.id} className="relative flex gap-4 p-5 hover:bg-ground">
              <Avatar name={p.full_name} path={p.avatar_path} size={60} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-lg">
                    <Link
                      href={`/u/${p.id}`}
                      className="after:absolute after:inset-0"
                    >
                      {p.full_name}
                    </Link>
                  </h2>
                  {p.is_verified && <VerifiedBadge />}
                  {p.is_premium && <PremiumBadge />}
                </div>
                <div className="num flex flex-wrap gap-x-4 text-sm text-muted">
                  <Rating avg={p.rating_avg} count={p.rating_count} />
                  <span>
                    {p.completed_jobs}{" "}
                    {p.completed_jobs === 1 ? "trabajo" : "trabajos"}
                  </span>
                  {p.city_name && <span>{p.city_name}</span>}
                </div>
                {p.bio && (
                  <p className="mt-1.5 line-clamp-2 max-w-[70ch]">{p.bio}</p>
                )}
                <p className="mt-1.5 text-sm text-green">
                  {p.services.join(" · ")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No encontramos personas con esos filtros">
          <p>
            ¿Ofreces tu tiempo? Marca tus servicios en tu perfil para aparecer
            aquí.
          </p>
          <Link href="/perfil" className="btn btn-primary mt-5">
            Completar mi perfil
          </Link>
        </Empty>
      )}
      {total > PAGE && (
        <nav
          aria-label="Páginas"
          className="num mt-8 flex items-center justify-center gap-3"
        >
          {page > 1 && (
            <Link href={link(page - 1)} className="btn btn-outline">
              Anterior
            </Link>
          )}
          <span>
            Página {page} de {Math.ceil(total / PAGE)}
          </span>
          {page * PAGE < total && (
            <Link href={link(page + 1)} className="btn btn-outline">
              Siguiente
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
