import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BlockButton, ReportButton } from "@/components/safety";
import {
  Avatar,
  CategoryIcon,
  PremiumBadge,
  Rating,
  Stars,
  VerifiedBadge,
} from "@/components/ui";
import { dateOnly, monthYear, uuidRe } from "@/lib/format";
import { createClient, getViewer, isPremium } from "@/lib/supabase/server";
type P = PageProps<"/u/[id]">;
const get = cache(async (id: string) =>
  uuidRe.test(id)
    ? (
        await (
          await createClient()
        )
          .from("profiles")
          .select(
            "*, cities(name), profile_services(categories(id, name, icon, slug))",
          )
          .eq("id", id)
          .is("deleted_at", null)
          .maybeSingle()
      ).data
    : null,
);
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await get((await params).id);
  return { title: p?.full_name, robots: { index: false } };
}
export default async function Page({ params }: P) {
  const { id } = await params;
  const [p, v, db] = await Promise.all([get(id), getViewer(), createClient()]);
  if (!p) notFound();
  const [{ data: reviews }, { data: block }] = await Promise.all([
    db
      .from("reviews")
      .select(
        "*, author:profiles!reviews_author_id_fkey(id, full_name, avatar_path)",
      )
      .eq("subject_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    v
      ? db
          .from("blocks")
          .select("blocked_id")
          .eq("blocked_id", id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  return (
    <div className="wrap max-w-4xl pt-9">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar name={p.full_name} path={p.avatar_path} size={112} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[clamp(1.9rem,5vw,2.7rem)] break-words">
            {p.full_name}
          </h1>
          <p className="mt-1 text-muted">
            {p.cities?.name && `${p.cities.name} · `}Desde{" "}
            {monthYear(p.created_at)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {p.is_verified && <VerifiedBadge />}
            {isPremium(p.premium_until) && <PremiumBadge />}
          </div>
        </div>
        {v?.id === id ? (
          <Link href="/perfil" className="btn btn-outline">
            Editar perfil
          </Link>
        ) : (
          v && (
            <div className="flex">
              <ReportButton userId={id} what={`a ${p.full_name}`} />
              <BlockButton userId={id} name={p.full_name} blocked={!!block} />
            </div>
          )
        )}
      </header>
      <dl className="num mt-7 flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-4">
        <div>
          <dt className="text-sm text-muted">Trabajos completados</dt>
          <dd className="font-display text-2xl font-bold">
            {p.completed_jobs}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Calificación</dt>
          <dd className="flex h-8 items-center">
            <Rating avg={p.rating_avg} count={p.rating_count} />
          </dd>
        </div>
      </dl>
      <div className="mt-8 grid gap-10 md:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-9">
          <section>
            <h2 className="text-xl">Sobre mí</h2>
            <p className="mt-2 max-w-[68ch] break-words whitespace-pre-line text-muted">
              {p.bio || "Todavía no ha escrito una descripción."}
            </p>
          </section>
          <section>
            <h2 className="text-xl">Opiniones</h2>
            {reviews?.length ? (
              <ul className="mt-3 divide-y divide-line">
                {reviews.map((r) => (
                  <li key={r.id} className="py-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        name={r.author.full_name}
                        path={r.author.avatar_path}
                        size={36}
                      />
                      <div>
                        <b>{r.author.full_name}</b>
                        <div className="flex items-center gap-2">
                          <Stars value={r.rating} />
                          <time className="text-sm text-muted">
                            {dateOnly(r.created_at)}
                          </time>
                        </div>
                      </div>
                    </div>
                    {r.comment && (
                      <p className="mt-2 max-w-[68ch] break-words whitespace-pre-line">
                        {r.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted">
                Las opiniones aparecerán cuando complete su primera tarea.
              </p>
            )}
          </section>
        </div>
        <section>
          <h2 className="text-xl">Servicios que ofrece</h2>
          {p.profile_services.length ? (
            <ul className="mt-3 space-y-2.5">
              {p.profile_services.map(({ categories: c }) => (
                <li key={c.id} className="flex items-center gap-2.5">
                  <CategoryIcon
                    name={c.icon}
                    size={20}
                    className="text-green"
                  />{" "}
                  {c.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">No ha indicado servicios.</p>
          )}
        </section>
      </div>
    </div>
  );
}
