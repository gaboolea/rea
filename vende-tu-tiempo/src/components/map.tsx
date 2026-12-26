"use client";
import type { Map as LMap, Marker } from "leaflet";
import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const TILES =
  process.env.NEXT_PUBLIC_MAP_TILES_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTR =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const load = async () => (await import("leaflet")).default;

export type Pin = {
  id: string;
  lat: number;
  lng: number;
  price: string;
  title: string;
  featured: boolean;
};

/** Mapa de resultados. Usa solo coordenadas aproximadas; agrupa tareas en un mismo punto. */
export function TasksMap({
  pins,
  center,
}: {
  pins: Pin[];
  center: [number, number];
}) {
  const el = useRef<HTMLDivElement>(null);
  const [lat, lng] = center;
  useEffect(() => {
    let map: LMap | undefined,
      dead = false;
    void load().then((L) => {
      if (dead || !el.current) return;
      map = L.map(el.current, { scrollWheelZoom: false }).setView(
        [lat, lng],
        13,
      );
      L.tileLayer(TILES, { attribution: ATTR, maxZoom: 18 }).addTo(map);
      const groups = new Map<string, Pin[]>();
      for (const p of pins) {
        const k = `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
        groups.set(k, [...(groups.get(k) ?? []), p]);
      }
      for (const g of groups.values()) {
        const span = document.createElement("span");
        span.textContent = g.length > 1 ? `${g.length} tareas` : g[0].price;
        const box = document.createElement("div");
        for (const p of g) {
          const a = document.createElement("a");
          a.href = `/tareas/${p.id}`;
          a.textContent = `${p.title} · ${p.price}`;
          a.style.cssText =
            "display:block;font-weight:600;font-size:14px;padding:4px 0";
          box.append(a);
        }
        L.marker([g[0].lat, g[0].lng], {
          icon: L.divIcon({
            className: `price-pin${g.some((p) => p.featured) ? " hot" : ""}`,
            html: span,
            iconSize: [0, 0],
          }),
          title: g[0].title,
          alt: g[0].title,
        })
          .addTo(map)
          .bindPopup(box);
      }
      if (pins.length > 1)
        map.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), {
          padding: [50, 50],
          maxZoom: 15,
        });
      else if (pins[0]) map.setView([pins[0].lat, pins[0].lng], 14);
    });
    return () => {
      dead = true;
      map?.remove();
    };
  }, [pins, lat, lng]);
  return (
    <div
      ref={el}
      role="region"
      aria-label="Mapa de tareas"
      className="h-[65vh] min-h-96 w-full rounded-[var(--radius-card)] border border-line"
    />
  );
}

export function AreaMap({
  lat,
  lng,
  exact,
}: {
  lat: number;
  lng: number;
  exact?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: LMap | undefined,
      dead = false;
    void load().then((L) => {
      if (dead || !el.current) return;
      map = L.map(el.current, {
        scrollWheelZoom: false,
        dragging: !L.Browser.mobile,
      }).setView([lat, lng], exact ? 16 : 14);
      L.tileLayer(TILES, { attribution: ATTR, maxZoom: 18 }).addTo(map);
      L.circle([lat, lng], {
        radius: exact ? 25 : 500,
        color: "#08754a",
        weight: 2,
        fillColor: "#08754a",
        fillOpacity: exact ? 0.7 : 0.16,
      }).addTo(map);
    });
    return () => {
      dead = true;
      map?.remove();
    };
  }, [lat, lng, exact]);
  return (
    <div
      ref={el}
      role="region"
      aria-label={
        exact ? "Ubicación de la tarea" : "Zona aproximada de la tarea"
      }
      className="h-60 w-full rounded-xl"
    />
  );
}

export function LocationPicker({
  center,
  initial,
}: {
  center: [number, number];
  initial: [number, number] | null;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const place = useRef<((p: [number, number]) => void) | null>(null);
  const [pos, setPos] = useState(initial);
  const [msg, setMsg] = useState("");
  const [lat, lng] = center;
  const start = useRef(initial);
  useEffect(() => {
    let dead = false,
      m: LMap | undefined;
    void load().then((L) => {
      if (dead || !el.current) return;
      m = L.map(el.current, { scrollWheelZoom: false }).setView(
        start.current ?? [lat, lng],
        start.current ? 16 : 14,
      );
      map.current = m;
      L.tileLayer(TILES, { attribution: ATTR, maxZoom: 18 }).addTo(m);
      let mk: Marker | undefined;
      const icon = L.divIcon({
        className: "price-pin",
        html: "<span>Aquí</span>",
        iconSize: [0, 0],
      });
      place.current = (p) => {
        setPos(p);
        if (mk) mk.setLatLng(p);
        else
          mk = L.marker(p, {
            icon,
            draggable: true,
            keyboard: true,
            title: "Lugar de la tarea",
          })
            .addTo(m!)
            .on("dragend", (e) => {
              const q = (e.target as Marker).getLatLng();
              setPos([q.lat, q.lng]);
            });
      };
      if (start.current) place.current(start.current);
      m.on("click", (e) => place.current!([e.latlng.lat, e.latlng.lng]));
    });
    return () => {
      dead = true;
      m?.remove();
    };
  }, [lat, lng]);
  return (
    <div>
      <input type="hidden" name="lat" value={pos?.[0] ?? ""} />
      <input type="hidden" name="lng" value={pos?.[1] ?? ""} />
      <div
        ref={el}
        role="region"
        aria-label="Elige el lugar en el mapa"
        className="h-72 w-full rounded-xl border border-line"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted" aria-live="polite">
          {msg ||
            (pos
              ? "Punto marcado. Toca otro lugar para moverlo."
              : "Toca el mapa para marcar el lugar (opcional).")}
        </p>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            if (!navigator.geolocation)
              return setMsg("Tu navegador no permite obtener la ubicación.");
            navigator.geolocation.getCurrentPosition(
              ({ coords }) => {
                const p: [number, number] = [coords.latitude, coords.longitude];
                setMsg("");
                place.current?.(p);
                map.current?.setView(p, 16);
              },
              () =>
                setMsg("No pudimos obtener tu ubicación. Márcala en el mapa."),
            );
          }}
        >
          <LocateFixed size={16} aria-hidden /> Usar mi ubicación
        </button>
      </div>
    </div>
  );
}
