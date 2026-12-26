"use client";
import { LocateFixed, SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { MoneyInput } from "./form";

type Opt = { id: number; name: string };
export type Q = Record<string, string | undefined>;

export function Filters({
  q,
  cities,
  categories,
  base,
  today,
}: {
  q: Q;
  cities: Opt[];
  categories: Opt[] | null;
  base: string;
  today: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [pos, setPos] = useState(
    q.lat && q.lng ? { lat: q.lat, lng: q.lng } : null,
  );
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const extra = [
    "ciudad",
    "categoria",
    "km",
    "min",
    "max",
    "desde",
    "hasta",
    "modalidad",
  ].filter((k) => q[k]).length;

  function go(over: Record<string, string> = {}) {
    const p = new URLSearchParams();
    const f = new FormData(ref.current!);
    for (const [k, v] of f) {
      const s = String(v).trim();
      if (s) p.set(k, k === "min" || k === "max" ? s.replace(/\D/g, "") : s);
    }
    for (const [k, v] of Object.entries(over)) p.set(k, v);
    if (!p.get("km")) {
      p.delete("lat");
      p.delete("lng");
    }
    if (p.get("orden") === "recent") p.delete("orden");
    start(() => router.push(`${base}?${p}`, { scroll: false }));
  }
  function locate() {
    if (!navigator.geolocation)
      return setMsg("Tu navegador no permite obtener la ubicación.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p = {
          lat: coords.latitude.toFixed(4),
          lng: coords.longitude.toFixed(4),
        };
        setPos(p);
        setMsg("");
        go({ ...p, km: String(new FormData(ref.current!).get("km") || "10") });
      },
      () =>
        setMsg(
          "No pudimos obtener tu ubicación. Medimos la distancia desde el centro de la comuna.",
        ),
    );
  }
  const lab = "mb-1.5 block text-sm font-semibold";
  return (
    <form
      ref={ref}
      action={base}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      className="panel mb-6 p-4 sm:p-5"
    >
      <input type="hidden" name="vista" value={q.vista ?? ""} />
      {pos && (
        <>
          <input type="hidden" name="lat" value={pos.lat} />
          <input type="hidden" name="lng" value={pos.lng} />
        </>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="q"
          type="search"
          defaultValue={q.q}
          aria-label="Buscar tareas"
          placeholder="Buscar: perro, mudanza, clases…"
          className="field flex-1"
        />
        <button className="btn btn-primary">
          {pending ? "Buscando…" : "Buscar"}
        </button>
      </div>
      <details className="group mt-3" open={extra > 0 || undefined}>
        <summary className="inline-flex items-center gap-2 rounded-lg py-2 font-semibold text-green">
          <SlidersHorizontal size={18} aria-hidden /> Filtros{" "}
          {extra > 0 && (
            <span className="num rounded-md bg-green px-1.5 text-xs leading-5 text-white">
              {extra}
            </span>
          )}
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4">
          <label>
            <span className={lab}>Ciudad</span>
            <select
              name="ciudad"
              defaultValue={q.ciudad ?? ""}
              className="field"
            >
              <option value="">Todas</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          {categories && (
            <label>
              <span className={lab}>Categoría</span>
              <select
                name="categoria"
                defaultValue={q.categoria ?? ""}
                className="field"
              >
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            <span className={lab}>Modalidad</span>
            <select
              name="modalidad"
              defaultValue={q.modalidad ?? ""}
              className="field"
            >
              <option value="">Cualquiera</option>
              <option value="onsite">Presencial</option>
              <option value="remote">A distancia</option>
            </select>
          </label>
          <label>
            <span className={lab}>Distancia</span>
            <select name="km" defaultValue={q.km ?? ""} className="field">
              <option value="">Sin límite</option>
              {[2, 5, 10, 25, 50].map((k) => (
                <option key={k} value={k}>
                  Hasta {k} km
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={lab}>Precio mínimo</span>
            <MoneyInput name="min" defaultValue={Number(q.min) || null} />
          </label>
          <label>
            <span className={lab}>Precio máximo</span>
            <MoneyInput name="max" defaultValue={Number(q.max) || null} />
          </label>
          <label>
            <span className={lab}>Desde el</span>
            <input
              type="date"
              name="desde"
              min={today}
              defaultValue={q.desde}
              className="field"
            />
          </label>
          <label>
            <span className={lab}>Hasta el</span>
            <input
              type="date"
              name="hasta"
              min={today}
              defaultValue={q.hasta}
              className="field"
            />
          </label>
          <label>
            <span className={lab}>Ordenar por</span>
            <select
              name="orden"
              defaultValue={q.orden ?? "recent"}
              className="field"
            >
              <option value="recent">Más recientes</option>
              <option value="date">Fecha más próxima</option>
              <option value="price_desc">Mayor precio</option>
              <option value="price_asc">Menor precio</option>
              <option value="near">Más cercanas</option>
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn btn-primary btn-sm">Aplicar filtros</button>
          <button
            type="button"
            onClick={locate}
            className="btn btn-outline btn-sm"
          >
            <LocateFixed size={16} aria-hidden />{" "}
            {pos ? "Actualizar mi ubicación" : "Cerca de mí"}
          </button>
          <a href={base} className="btn btn-ghost btn-sm">
            Limpiar
          </a>
        </div>
        <p className="mt-2 text-sm text-muted" aria-live="polite">
          {msg ||
            (pos
              ? "Distancia medida desde tu ubicación."
              : "Distancia medida desde el centro de la comuna.")}
        </p>
      </details>
    </form>
  );
}
