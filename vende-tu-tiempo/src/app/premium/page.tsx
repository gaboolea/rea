import { BellRing, ChartNoAxesCombined, Crown, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/form";
import { PayButton } from "@/components/pay-button";
import { clp, dateOnly } from "@/lib/format";
import { paymentsEnabled } from "@/lib/payments";
import { createClient, getViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Premium" };
const perks = [
  [
    TrendingUp,
    "Más visibilidad",
    "Apareces primero en “Encontrar personas” y en la lista de propuestas que revisa el cliente.",
  ],
  [
    Crown,
    "Insignia Premium",
    "Tu perfil y tus propuestas se distinguen de las demás.",
  ],
  [
    BellRing,
    "Alertas de tareas",
    "Te avisamos cuando se publica algo de tus categorías en tu comuna.",
  ],
  [
    ChartNoAxesCombined,
    "Estadísticas",
    "Tasa de aceptación, precios promedio e ingresos por mes y categoría.",
  ],
] as const;
export default async function Page({ searchParams }: PageProps<"/premium">) {
  const [{ pago }, v, db] = await Promise.all([
    searchParams,
    getViewer(),
    createClient(),
  ]);
  const { data: plans } = await db
    .from("premium_plans")
    .select("*")
    .eq("is_active", true)
    .order("price");
  return (
    <div className="wrap max-w-5xl pt-9">
      {pago && !v?.premium && (
        <div className="mb-6">
          <Notice kind="ok">
            Estamos esperando la confirmación del pago. Te avisaremos cuando tu
            plan esté activo.
          </Notice>
        </div>
      )}
      <div className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:gap-14">
        <div>
          <h1 className="text-[clamp(2rem,5vw,3.2rem)]">
            Premium, para quienes viven de su tiempo
          </h1>
          <p className="mt-3 text-lg text-muted">
            Es opcional. Postular, trabajar y recibir calificaciones siempre es
            gratis.
          </p>
          <ul className="mt-8 space-y-6">
            {perks.map(([I, t, d]) => (
              <li key={t} className="flex gap-4">
                <I
                  size={26}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-green"
                  aria-hidden
                />
                <div>
                  <h2 className="text-xl">{t}</h2>
                  <p className="mt-0.5 text-muted">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="on-dark self-start rounded-[1.6rem] bg-deep p-6 text-white sm:p-8">
          {v?.premium && (
            <p className="mb-5 rounded-xl bg-navy px-4 py-3">
              <b className="text-mint">Tu plan está activo</b>
              <br />
              Hasta el {dateOnly(v.profile.premium_until!)}.{" "}
              <Link href="/panel/estadisticas" className="underline">
                Ver estadísticas
              </Link>
            </p>
          )}
          <ul className="space-y-7">
            {plans?.map((p) => (
              <li key={p.id}>
                <h2 className="text-lg text-haze">{p.name}</h2>
                <p className="num">
                  <b className="font-display text-4xl">{clp(p.price)}</b>{" "}
                  <span className="text-haze">por {p.duration_days} días</span>
                </p>
                {paymentsEnabled && (
                  <div className="mt-3">
                    {v ? (
                      <PayButton
                        payload={{ kind: "premium", planId: p.id }}
                        className="btn btn-mint w-full"
                      >
                        {v.premium ? "Extender" : "Contratar"}{" "}
                        {p.name.toLowerCase()}
                      </PayButton>
                    ) : (
                      <Link
                        href="/ingresar?next=/premium"
                        className="btn btn-mint w-full"
                      >
                        Ingresar para contratar
                      </Link>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-navy pt-5 text-sm text-haze">
            {paymentsEnabled
              ? "Pago único con Mercado Pago. No se renueva automáticamente."
              : "Todavía no está a la venta. Se podrá contratar cuando habilitemos los pagos en línea; hasta entonces nadie te cobrará nada."}
          </p>
        </div>
      </div>
    </div>
  );
}
