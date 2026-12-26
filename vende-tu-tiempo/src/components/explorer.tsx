import { LayoutGrid, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { clp, today } from "@/lib/format";
import { createClient, getCategories, getCities } from "@/lib/supabase/server";
import { Filters, type Q } from "./filters";
import { TasksMap } from "./map";
import { asCards, Empty, TaskCard } from "./ui";

const PAGE = 24;
const n = (v?: string) =>
  v && Number.isFinite(Number(v)) ? Number(v) : undefined;
const id = (v?: string) => (v && /^\d{1,9}$/.test(v) ? Number(v) : undefined);
const date = (v?: string) =>
  v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
    ? v
    : undefined;

export async function Explorer({
  raw,
  base,
  categoryId,
}: {
  raw: Record<string, string | string[] | undefined>;
  base: string;
  categoryId?: number;
}) {
  const q: Q = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
  );
  const [cities, categories, db] = await Promise.all([
    getCities(),
    getCategories(),
    createClient(),
  ]);
  const map = q.vista === "mapa";
  const page = Math.min(Math.max(id(q.pagina) ?? 1, 1), 1000);
  const city = cities.find((c) => c.id === id(q.ciudad)) ?? cities[0];
  const own = n(q.lat) !== undefined && n(q.lng) !== undefined;
  const near = own || !!q.km || q.orden === "near";
  const { data: rows, error } = await db.rpc("search_tasks", {
    p_q: q.q?.slice(0, 100),
    p_city_id: id(q.ciudad),
    p_category_id: categoryId ?? id(q.categoria),
    p_radius_km: n(q.km),
    p_lat: near ? (own ? n(q.lat) : city?.lat) : undefined,
    p_lng: near ? (own ? n(q.lng) : city?.lng) : undefined,
    p_min: id(q.min),
    p_max: id(q.max),
    p_from: date(q.desde),
    p_to: date(q.hasta),
    p_modality:
      q.modalidad === "remote" || q.modalidad === "onsite"
        ? q.modalidad
        : undefined,
    p_sort: q.orden,
    p_limit: map ? 200 : PAGE,
    p_offset: map ? 0 : (page - 1) * PAGE,
  });
  if (error) throw new Error(error.message);
  const data = asCards(rows);
  const total = Number(data[0]?.total ?? 0);
  const link = (over: Q) =>
    `${base}?${new URLSearchParams(Object.entries({ ...q, ...over }).filter((e): e is [string, string] => !!e[1]))}`;
  const pins = data.flatMap((t) =>
    t.approx_lat === null || t.approx_lng === null
      ? []
      : [
          {
            id: t.id,
            lat: t.approx_lat,
            lng: t.approx_lng,
            price: clp(t.budget),
            title: t.title,
            featured: t.featured,
          },
        ],
  );
  const view =
    "flex min-h-10 items-center gap-2 rounded-lg px-3.5 font-semibold text-muted aria-[current=true]:bg-ink aria-[current=true]:text-white";
  return (
    <>
      <Filters
        key={JSON.stringify(q)}
        q={q}
        cities={cities}
        categories={categoryId ? null : categories}
        base={base}
        today={today()}
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="num font-semibold" role="status">
          {total === 1
            ? "1 tarea disponible"
            : `${total.toLocaleString("es-CL")} tareas disponibles`}
        </p>
        <div className="flex rounded-xl border border-line bg-white p-1">
          <Link
            href={link({ vista: undefined, pagina: undefined })}
            aria-current={!map}
            className={view}
          >
            <LayoutGrid size={17} aria-hidden /> Lista
          </Link>
          <Link
            href={link({ vista: "mapa", pagina: undefined })}
            aria-current={map}
            className={view}
          >
            <MapIcon size={17} aria-hidden /> Mapa
          </Link>
        </div>
      </div>
      {map ? (
        <>
          <TasksMap
            pins={pins}
            center={[city?.lat ?? -39.2857, city?.lng ?? -72.2279]}
          />
          <p className="mt-3 text-sm text-muted">
            Las ubicaciones son aproximadas para proteger los domicilios.{" "}
            {data.length - pins.length > 0 &&
              `${data.length - pins.length} tareas a distancia no aparecen en el mapa.`}
          </p>
        </>
      ) : data.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((t) => (
            <TaskCard key={t.id} t={t} />
          ))}
        </div>
      ) : (
        <Empty
          title={
            Object.keys(q).length || categoryId
              ? "No hay tareas con estos filtros"
              : "Aún no hay tareas publicadas"
          }
        >
          <p>
            {Object.keys(q).length
              ? "Prueba con otra palabra o amplía la búsqueda."
              : "Publica la primera de tu comuna."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {!!(Object.keys(q).length || categoryId) && (
              <Link href="/explorar" className="btn btn-outline">
                Ver todas las tareas
              </Link>
            )}
            <Link href="/publicar" className="btn btn-primary">
              Publicar una tarea
            </Link>
          </div>
        </Empty>
      )}
      {!map && total > PAGE && (
        <nav
          aria-label="Páginas"
          className="num mt-8 flex items-center justify-center gap-3"
        >
          {page > 1 && (
            <Link
              className="btn btn-outline"
              href={link({ pagina: String(page - 1) })}
            >
              Anterior
            </Link>
          )}
          <span>
            Página {page} de {Math.ceil(total / PAGE)}
          </span>
          {page * PAGE < total && (
            <Link
              className="btn btn-outline"
              href={link({ pagina: String(page + 1) })}
            >
              Siguiente
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
