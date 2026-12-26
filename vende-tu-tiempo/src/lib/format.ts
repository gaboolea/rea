import type { Database } from "./database.types";

export type TaskStatus = Database["public"]["Enums"]["task_status"];
export type ProposalStatus = Database["public"]["Enums"]["proposal_status"];
export type TransactionStatus =
  Database["public"]["Enums"]["transaction_status"];

const TZ = "America/Santiago";
const money = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});
export const clp = (n: number | null | undefined) => money.format(n ?? 0);
export const percent = (bps: number) =>
  `${(bps / 100).toLocaleString("es-CL")}%`;

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

/** `date` de Postgres (sin hora): se formatea en UTC para no correrse un día. */
export const day = (d: string, long = false) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: "UTC",
    weekday: long ? "long" : "short",
    day: "numeric",
    month: long ? "long" : "short",
  }).format(new Date(`${d}T00:00:00Z`));
export const dateTime = (d: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(d));
export const dateOnly = (d: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(d));
export const time = (d: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(d));
export const monthYear = (d: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: TZ,
    month: "long",
    year: "numeric",
  }).format(new Date(d));

export const taskStatus: Record<TaskStatus, { label: string; tone: string }> = {
  in_review: { label: "En revisión", tone: "bg-sun-soft text-sun-ink" },
  open: { label: "Disponible", tone: "bg-mint-soft text-green-dark" },
  paused: { label: "En pausa", tone: "bg-[#e8eef0] text-muted" },
  assigned: { label: "Asignada", tone: "bg-ink text-white" },
  delivered: { label: "Por confirmar", tone: "bg-sun-soft text-sun-ink" },
  completed: { label: "Completada", tone: "bg-green text-white" },
  deleted: { label: "Eliminada", tone: "bg-[#e8eef0] text-muted" },
  removed: { label: "Retirada", tone: "bg-danger-soft text-danger" },
};
export const proposalStatus: Record<
  ProposalStatus,
  { label: string; tone: string }
> = {
  pending: { label: "Esperando respuesta", tone: "bg-sun-soft text-sun-ink" },
  accepted: { label: "Aceptada", tone: "bg-green text-white" },
  rejected: { label: "No seleccionada", tone: "bg-[#e8eef0] text-muted" },
  withdrawn: { label: "Retirada", tone: "bg-[#e8eef0] text-muted" },
};
export const transactionStatus: Record<
  TransactionStatus,
  { label: string; tone: string }
> = {
  recorded: { label: "Registrada, sin cobro", tone: "bg-[#e8eef0] text-muted" },
  pending: { label: "Pendiente", tone: "bg-sun-soft text-sun-ink" },
  paid: { label: "Pagada", tone: "bg-green text-white" },
  failed: { label: "Rechazada", tone: "bg-danger-soft text-danger" },
  refunded: { label: "Reembolsada", tone: "bg-danger-soft text-danger" },
};
export const transactionKind = {
  job: "Trabajo",
  featured: "Publicación destacada",
  premium: "Plan Premium",
} as const;
export const reportReasons: Record<string, string> = {
  illegal: "Es una actividad ilegal",
  dangerous: "Es peligrosa o requiere autorización",
  scam: "Parece una estafa",
  harassment: "Acoso o trato ofensivo",
  spam: "Es spam o está repetida",
  false_identity: "Usa una identidad falsa",
  other: "Otro motivo",
};

export const publicUrl = (bucket: "avatars" | "task-photos", path: string) =>
  `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
/** Solo rutas internas: evita redirecciones abiertas tras iniciar sesión. */
export const safeNext = (n: unknown, fallback = "/panel") =>
  typeof n === "string" && /^\/(?![/\\])/.test(n) && !/[\r\n\t]/.test(n)
    ? n
    : fallback;
export const uuidRe =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
