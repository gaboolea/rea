import {
  ArrowRight,
  BadgeCheck,
  EyeOff,
  Flag,
  MessageSquareQuote,
} from "lucide-react";
import Link from "next/link";
import { NeedForm, TimeDial } from "@/components/home";
import { asCards, CategoryIcon, Empty, TaskCard } from "@/components/ui";
import {
  createClient,
  getCategories,
  getCities,
  getSettings,
} from "@/lib/supabase/server";

const steps = [
  [
    "Publica lo que necesitas",
    "Cuenta qué hay que hacer, cuándo y cuánto pagarías.",
  ],
  [
    "Recibe propuestas",
    "Personas con tiempo disponible te envían su precio y su mensaje.",
  ],
  [
    "Elige a alguien",
    "Compara perfiles y opiniones. Al contratar, coordinan por el chat.",
  ],
  [
    "Completa el trabajo",
    "Confirma que quedó listo y califíquense mutuamente.",
  ],
];
const trust = [
  [
    EyeOff,
    "Tu dirección no es pública",
    "Mostramos una zona aproximada. La dirección exacta la ve solo la persona que contrates.",
  ],
  [
    MessageSquareQuote,
    "Opiniones de trabajos reales",
    "Solo pueden calificarse quienes completaron una tarea juntos.",
  ],
  [
    BadgeCheck,
    "Identidad revisada por personas",
    "La insignia aparece después de revisar cédula y fotografía. Nunca antes.",
  ],
  [
    Flag,
    "Denuncias que alguien lee",
    "Puedes denunciar o bloquear desde cualquier tarea o perfil.",
  ],
] as const;

export default async function Home({ searchParams }: PageProps<"/">) {
  const db = await createClient();
  const [{ cuenta }, categories, cities, settings, { data: rows }] =
    await Promise.all([
      searchParams,
      getCategories(),
      getCities(),
      getSettings(),
      db.rpc("search_tasks", { p_limit: 6 }),
    ]);
  const tasks = asCards(rows);
  const place =
    cities.length === 1
      ? cities[0].name
      : `${cities[0]?.name ?? "Chile"} y más comunas`;
  return (
    <>
      {cuenta === "eliminada" && (
        <p
          role="status"
          className="bg-mint-soft py-3 text-center text-green-dark"
        >
          Tu cuenta fue eliminada.
        </p>
      )}
      <section className="on-dark bg-deep text-white">
        <div className="wrap grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1.12fr_1fr] lg:gap-14 lg:py-20">
          <div className="min-w-0">
            <h1 className="text-[clamp(2.5rem,6.2vw,4.4rem)] leading-[1.02] tracking-[-0.03em]">
              A ti te falta tiempo. A alguien cerca le sobra.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-haze">
              Publica una tarea y contrata a una persona de {place}. O convierte
              tu tiempo libre en dinero ayudando a otros.
            </p>
            <NeedForm />
          </div>
          <TimeDial commissionBps={settings.commission_bps} />
        </div>
      </section>

      <section className="wrap pt-16">
        <h2 className="text-[clamp(1.7rem,3.5vw,2.4rem)]">Cómo funciona</h2>
        <ol className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="relative">
              <div className="mb-4 flex items-center gap-3">
                <span className="num flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg font-bold text-white">
                  {i + 1}
                </span>
                <span
                  aria-hidden
                  className={`h-0.5 flex-1 bg-line ${i === 3 ? "lg:hidden" : ""}`}
                />
              </div>
              <h3 className="text-xl">{t}</h3>
              <p className="mt-1.5 text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap pt-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[clamp(1.7rem,3.5vw,2.4rem)]">
            Tareas disponibles ahora
          </h2>
          {tasks.length > 0 && (
            <Link
              href="/explorar"
              className="link flex items-center gap-1.5 py-2"
            >
              Ver todas <ArrowRight size={17} aria-hidden />
            </Link>
          )}
        </div>
        {tasks.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tasks.map((t) => (
              <TaskCard key={t.id} t={t} />
            ))}
          </div>
        ) : (
          <Empty title="Aún no hay tareas publicadas">
            <p>
              Recién estamos partiendo en {place}. Publica la primera: es
              gratis.
            </p>
            <Link href="/publicar" className="btn btn-primary mt-5">
              Publicar una tarea
            </Link>
          </Empty>
        )}
      </section>

      <section className="wrap pt-20">
        <h2 className="text-[clamp(1.7rem,3.5vw,2.4rem)]">
          ¿Con qué te ayudamos?
        </h2>
        <ul className="panel mt-6 grid overflow-hidden sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li
              key={c.id}
              className="-mt-px -ml-px border-t border-l border-line"
            >
              <Link
                href={`/categoria/${c.slug}`}
                className="group flex h-full items-center gap-4 px-5 py-4 transition-colors hover:bg-mint-soft focus-visible:-outline-offset-3"
              >
                <CategoryIcon
                  name={c.icon}
                  size={28}
                  className="shrink-0 text-green"
                />
                <span>
                  <b className="font-display text-lg leading-tight">{c.name}</b>
                  <span className="block text-sm text-muted">
                    {c.description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap pt-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr]">
          <div>
            <h2 className="text-[clamp(1.7rem,3.5vw,2.4rem)]">
              Contratar a alguien que no conoces da nervios. Lo sabemos.
            </h2>
            <p className="mt-4 text-muted">
              Por eso estas protecciones vienen incluidas en cada tarea.
            </p>
            <Link href="/seguridad" className="link mt-3 inline-block py-1">
              Lee los consejos de seguridad
            </Link>
          </div>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {trust.map(([I, t, d]) => (
              <div key={t}>
                <dt className="flex items-start gap-2.5 font-display text-lg leading-snug font-bold">
                  <I
                    size={22}
                    className="mt-0.5 shrink-0 text-green"
                    aria-hidden
                  />{" "}
                  {t}
                </dt>
                <dd className="mt-1.5 text-muted">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
