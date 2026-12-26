import {
  BadgeCheck,
  CalendarDays,
  Crown,
  FileCheck,
  GraduationCap,
  Hammer,
  HandHelping,
  Laptop,
  MapPin,
  MonitorSmartphone,
  PartyPopper,
  PawPrint,
  Shapes,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Star,
  Truck,
  Baby,
  Bike,
  Camera,
  Car,
  ChefHat,
  Dumbbell,
  HeartHandshake,
  Music,
  Package,
  Palette,
  Scissors,
  Shirt,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Database } from "@/lib/database.types";
import { clp, day, publicUrl, taskStatus, type TaskStatus } from "@/lib/format";

type RawCard =
  Database["public"]["Functions"]["search_tasks"]["Returns"][number];
type Optional = "photo" | "approx_lat" | "approx_lng" | "distance_km";
export type TaskCardData = {
  [K in Exclude<keyof RawCard, Optional>]: NonNullable<RawCard[K]>;
} & Pick<RawCard, Optional>;
/** Los tipos compuestos de Postgres no declaran NOT NULL; search_tasks sí lo garantiza en estos campos. */
export const asCards = (rows: RawCard[] | null) =>
  (rows ?? []) as TaskCardData[];

const icons: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  "shopping-basket": ShoppingBasket,
  "paw-print": PawPrint,
  truck: Truck,
  hammer: Hammer,
  sprout: Sprout,
  laptop: Laptop,
  "hand-helping": HandHelping,
  "party-popper": PartyPopper,
  "graduation-cap": GraduationCap,
  "file-check": FileCheck,
  shapes: Shapes,
  baby: Baby,
  bike: Bike,
  camera: Camera,
  car: Car,
  "chef-hat": ChefHat,
  dumbbell: Dumbbell,
  "heart-handshake": HeartHandshake,
  music: Music,
  package: Package,
  palette: Palette,
  scissors: Scissors,
  shirt: Shirt,
  wrench: Wrench,
};
export const iconNames = Object.keys(icons);
export function CategoryIcon({
  name,
  size = 22,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const I = icons[name] ?? Shapes;
  return <I size={size} strokeWidth={1.75} className={className} aria-hidden />;
}

/** Marca: un reloj cuyo cuarto “vendido” se pinta y cuyas agujas forman la V. */
export function Logo({ dark }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <circle
          cx="17"
          cy="17"
          r="17"
          fill={dark ? "var(--color-mint)" : "var(--color-green)"}
        />
        <path
          d="M17 19.5V3a14 14 0 0 1 12.1 7Z"
          fill={dark ? "var(--color-deep)" : "var(--color-mint)"}
          opacity={dark ? 0.18 : 0.5}
        />
        <path
          d="m10 10.5 7 13 7.6-15"
          fill="none"
          stroke={dark ? "var(--color-deep)" : "#fff"}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-[1.2rem] leading-none font-bold tracking-tight whitespace-nowrap">
        Vende Tu Tiempo
      </span>
    </span>
  );
}

export function StatusTag({ status }: { status: TaskStatus }) {
  const s = taskStatus[status];
  return <span className={`tag ${s.tone}`}>{s.label}</span>;
}

export function Avatar({
  name,
  path,
  size = 44,
}: {
  name: string;
  path: string | null;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return path ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={publicUrl("avatars", path)}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-navy font-semibold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

export function Rating({ avg, count }: { avg: number | null; count: number }) {
  if (!count || avg === null)
    return <span className="text-sm text-muted">Sin calificaciones aún</span>;
  return (
    <span
      className="num inline-flex items-center gap-1 text-sm"
      aria-label={`${Number(avg).toFixed(1)} de 5 estrellas, ${count} opiniones`}
    >
      <Star size={16} className="fill-sun text-sun" aria-hidden />{" "}
      <b>
        {Number(avg).toLocaleString("es-CL", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })}
      </b>{" "}
      <span className="text-muted">({count})</span>
    </span>
  );
}
export function Stars({ value }: { value: number }) {
  return (
    <span
      className="inline-flex gap-0.5"
      role="img"
      aria-label={`${value} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={16}
          className={n <= value ? "fill-sun text-sun" : "text-[#b7c6c9]"}
          aria-hidden
        />
      ))}
    </span>
  );
}
export const VerifiedBadge = () => (
  <span className="tag bg-mint-soft text-green-dark">
    <BadgeCheck size={15} aria-hidden /> Identidad verificada
  </span>
);
export const PremiumBadge = () => (
  <span className="tag bg-sun-soft text-sun-ink">
    <Crown size={14} aria-hidden /> Premium
  </span>
);

export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-[#a9bcc0] px-6 py-12 text-center">
      <h2 className="text-xl">{title}</h2>
      {children && (
        <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>
      )}
    </div>
  );
}

export function TaskCard({ t }: { t: TaskCardData }) {
  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border bg-white transition-shadow duration-300 hover:shadow-lift ${t.featured ? "border-sun" : "border-line"}`}
    >
      <div className="flex flex-1 flex-col p-5">
        <div className="flex gap-4">
          <div className="min-w-0 flex-1">
            <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-green">
              <CategoryIcon name={t.category_icon} size={19} />{" "}
              {t.category_name}
            </p>
            <h3 className="text-[1.2rem] break-words">
              <Link
                href={`/tareas/${t.id}`}
                className="after:absolute after:inset-0 group-hover:text-green"
              >
                {t.title}
              </Link>
            </h3>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {t.photo && (
            <img
              src={publicUrl("task-photos", t.photo)}
              alt=""
              loading="lazy"
              className="size-22 shrink-0 rounded-xl object-cover"
            />
          )}
        </div>
        <ul className="mt-3 space-y-1 text-[0.93rem] text-muted">
          <li className="flex items-center gap-2">
            {t.modality === "remote" ? (
              <>
                <MonitorSmartphone size={16} aria-hidden /> A distancia
              </>
            ) : (
              <>
                <MapPin size={16} className="shrink-0" aria-hidden />{" "}
                {t.sector ? `${t.sector}, ` : ""}
                {t.city_name}
                {t.distance_km !== null &&
                  ` · a ${t.distance_km < 1 ? "menos de 1" : Math.round(t.distance_km)} km`}
              </>
            )}
          </li>
          <li className="flex items-center gap-2">
            <CalendarDays size={16} aria-hidden /> {day(t.needed_on)}
          </li>
        </ul>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p className="num leading-tight">
            <b className="font-display text-2xl">{clp(t.budget)}</b>
            <span className="block text-sm text-muted">
              {t.pricing === "fixed" ? "Precio fijo" : "Recibe propuestas"}
            </span>
          </p>
          {t.featured ? (
            <span className="tag bg-sun-soft text-sun-ink">
              <Star size={13} className="fill-current" aria-hidden /> Destacada
            </span>
          ) : (
            <StatusTag status={t.status} />
          )}
        </div>
      </div>
    </article>
  );
}

export function PageHead({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="mb-7">
      <h1 className="text-[clamp(1.8rem,4vw,2.5rem)]">{title}</h1>
      {children && <div className="mt-2 max-w-2xl text-muted">{children}</div>}
    </header>
  );
}
export function Tabs({
  items,
  current,
  label,
}: {
  items: { key: string; label: string; href: string; count?: number }[];
  current: string;
  label: string;
}) {
  return (
    <nav
      aria-label={label}
      className="-mx-1 mb-7 flex gap-1 overflow-x-auto border-b border-line px-1"
    >
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          aria-current={i.key === current ? "page" : undefined}
          className="-mb-px flex items-center gap-2 border-b-[3px] border-transparent px-3 py-3 font-semibold whitespace-nowrap text-muted hover:text-ink aria-[current=page]:border-green aria-[current=page]:text-ink"
        >
          {i.label}{" "}
          {!!i.count && (
            <span className="num rounded-md bg-green px-1.5 text-xs leading-5 text-white">
              {i.count}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
