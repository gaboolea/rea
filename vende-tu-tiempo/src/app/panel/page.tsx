import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Empty, StatusTag, Tabs } from "@/components/ui";
import {
  clp,
  dateOnly,
  day,
  percent,
  proposalStatus,
  transactionKind,
  transactionStatus,
} from "@/lib/format";
import { createClient, requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Mi panel" };
type Dash = {
  published: number;
  proposals_received: number;
  hired_active: number;
  jobs_active: number;
  jobs_done: number;
  earned_total: number;
  earned_month: number;
};

function Row({
  href,
  title,
  meta,
  price,
  tag,
}: {
  href: string;
  title: string;
  meta: ReactNode;
  price: number;
  tag: ReactNode;
}) {
  return (
    <li className="relative flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 hover:bg-ground">
      <div className="min-w-0 flex-1 basis-56">
        <Link
          href={href}
          className="font-semibold break-words after:absolute after:inset-0"
        >
          {title}
        </Link>
        <p className="num text-sm text-muted">{meta}</p>
      </div>
      <b className="num">{clp(price)}</b>
      {tag}
    </li>
  );
}
const List = ({ children }: { children: ReactNode }) => (
  <ul className="panel divide-y divide-line overflow-hidden">{children}</ul>
);

export default async function Page({ searchParams }: PageProps<"/panel">) {
  const v = await requireViewer("/panel");
  const tab = String((await searchParams).tab ?? "resumen");
  const db = await createClient();
  const d = (await db.rpc("my_dashboard")).data as unknown as Dash;
  const tabs = [
    { key: "resumen", label: "Resumen", href: "/panel" },
    {
      key: "publicadas",
      label: "Mis publicaciones",
      href: "/panel?tab=publicadas",
    },
    {
      key: "recibidas",
      label: "Propuestas recibidas",
      href: "/panel?tab=recibidas",
      count: d.proposals_received,
    },
    {
      key: "contratados",
      label: "Trabajos contratados",
      href: "/panel?tab=contratados",
    },
    {
      key: "postulaciones",
      label: "Mis postulaciones",
      href: "/panel?tab=postulaciones",
    },
    { key: "trabajos", label: "Mis trabajos", href: "/panel?tab=trabajos" },
    { key: "ingresos", label: "Ingresos", href: "/panel?tab=ingresos" },
  ];
  const current = tabs.some((t) => t.key === tab) ? tab : "resumen";
  let body: ReactNode;

  if (current === "resumen") {
    const { data: active } = await db
      .from("tasks")
      .select("id, title, status, needed_on, agreed_price, client_id")
      .in("status", ["assigned", "delivered"])
      .or(`client_id.eq.${v.id},assigned_worker_id.eq.${v.id}`)
      .order("needed_on")
      .limit(6);
    const stat = (n: number | string, label: string, href: string) => (
      <Link
        href={href}
        className="group flex items-baseline justify-between gap-3 py-3"
      >
        <span className="group-hover:underline">{label}</span>
        <b className="num font-display text-2xl leading-none">{n}</b>
      </Link>
    );
    const todo = !v.profile.bio || !v.profile.profile_services.length;
    body = (
      <>
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="panel p-5 sm:p-6">
            <h2 className="text-xl">Como cliente</h2>
            <div className="mt-2 divide-y divide-line">
              {stat(d.published, "Tareas publicadas", "/panel?tab=publicadas")}
              {stat(
                d.proposals_received,
                "Propuestas por revisar",
                "/panel?tab=recibidas",
              )}
              {stat(
                d.hired_active,
                "Trabajos en curso",
                "/panel?tab=contratados",
              )}
            </div>
            <Link href="/publicar" className="btn btn-primary mt-4 w-full">
              Publicar una tarea
            </Link>
          </section>
          <section className="panel p-5 sm:p-6">
            <h2 className="text-xl">Ofreciendo mi tiempo</h2>
            <div className="mt-2 divide-y divide-line">
              {stat(d.jobs_active, "Trabajos por hacer", "/panel?tab=trabajos")}
              {stat(d.jobs_done, "Trabajos completados", "/panel?tab=trabajos")}
              {stat(
                clp(d.earned_month),
                "Acordado este mes",
                "/panel?tab=ingresos",
              )}
            </div>
            <Link href="/explorar" className="btn btn-outline mt-4 w-full">
              Encontrar trabajos
            </Link>
          </section>
        </div>
        <Link
          href="/mensajes"
          className="mt-5 flex items-center justify-between rounded-[var(--radius-card)] bg-ink px-6 py-4 text-white transition-colors hover:bg-navy"
        >
          <span className="font-semibold">Mensajes pendientes</span>
          <b className="num font-display text-2xl leading-none">
            {v.status.unread_messages}
          </b>
        </Link>
        {todo && (
          <p className="mt-5 rounded-xl bg-sun-soft px-5 py-4 text-sun-ink">
            Tu perfil está incompleto.{" "}
            <Link href="/perfil" className="font-semibold underline">
              Agrega una descripción y tus servicios
            </Link>{" "}
            para generar más confianza.
          </p>
        )}
        {!!active?.length && (
          <section className="mt-9">
            <h2 className="mb-3 text-xl">En curso</h2>
            <List>
              {active.map((t) => (
                <Row
                  key={t.id}
                  href={`/tareas/${t.id}`}
                  title={t.title}
                  meta={`${t.client_id === v.id ? "Contrataste" : "Te contrataron"} · ${day(t.needed_on)}`}
                  price={t.agreed_price!}
                  tag={<StatusTag status={t.status} />}
                />
              ))}
            </List>
          </section>
        )}
      </>
    );
  } else if (current === "publicadas" || current === "contratados") {
    const hired = current === "contratados";
    const { data } = await db
      .from("tasks")
      .select(
        "id, title, status, needed_on, budget, agreed_price, proposal_count, worker:profiles!tasks_assigned_worker_id_fkey(full_name)",
      )
      .eq("client_id", v.id)
      .in(
        "status",
        hired
          ? ["assigned", "delivered", "completed"]
          : ["open", "paused", "in_review", "removed"],
      )
      .order("created_at", { ascending: false })
      .limit(100);
    body = data?.length ? (
      <List>
        {data.map((t) => (
          <Row
            key={t.id}
            href={`/tareas/${t.id}`}
            title={t.title}
            meta={
              hired
                ? `${t.worker?.full_name} · ${day(t.needed_on)}`
                : `${t.proposal_count} ${t.proposal_count === 1 ? "propuesta" : "propuestas"} · ${day(t.needed_on)}`
            }
            price={t.agreed_price ?? t.budget}
            tag={<StatusTag status={t.status} />}
          />
        ))}
      </List>
    ) : (
      <Empty
        title={
          hired
            ? "Todavía no has contratado a nadie"
            : "No tienes publicaciones activas"
        }
      >
        <Link href="/publicar" className="btn btn-primary mt-3">
          Publicar una tarea
        </Link>
      </Empty>
    );
  } else if (current === "recibidas") {
    const { data } = await db
      .from("proposals")
      .select(
        "id, price, created_at, task_id, tasks!proposals_task_id_fkey!inner(title, client_id, status), worker:profiles!proposals_worker_id_fkey(full_name)",
      )
      .eq("tasks.client_id", v.id)
      .in("tasks.status", ["open", "paused"])
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(100);
    body = data?.length ? (
      <List>
        {data.map((p) => (
          <Row
            key={p.id}
            href={`/tareas/${p.task_id}#propuestas`}
            title={p.worker.full_name}
            meta={`${p.tasks.title} · ${dateOnly(p.created_at)}`}
            price={p.price}
            tag={
              <span className="tag bg-sun-soft text-sun-ink">Por revisar</span>
            }
          />
        ))}
      </List>
    ) : (
      <Empty title="No tienes propuestas por revisar">
        <p>Te avisaremos cuando alguien postule a tus tareas.</p>
      </Empty>
    );
  } else if (current === "postulaciones") {
    const { data } = await db
      .from("proposals")
      .select(
        "id, price, status, created_at, task_id, tasks!proposals_task_id_fkey(title)",
      )
      .eq("worker_id", v.id)
      .order("created_at", { ascending: false })
      .limit(100);
    body = data?.length ? (
      <List>
        {data.map((p) => (
          <Row
            key={p.id}
            href={`/tareas/${p.task_id}`}
            title={p.tasks.title}
            meta={`Enviada el ${dateOnly(p.created_at)}`}
            price={p.price}
            tag={
              <span className={`tag ${proposalStatus[p.status].tone}`}>
                {proposalStatus[p.status].label}
              </span>
            }
          />
        ))}
      </List>
    ) : (
      <Empty title="Aún no has postulado">
        <Link href="/explorar" className="btn btn-primary mt-3">
          Encontrar tareas
        </Link>
      </Empty>
    );
  } else if (current === "trabajos") {
    const { data } = await db
      .from("tasks")
      .select(
        "id, title, status, needed_on, agreed_price, client:profiles!tasks_client_id_fkey(full_name)",
      )
      .eq("assigned_worker_id", v.id)
      .order("assigned_at", { ascending: false })
      .limit(100);
    body = data?.length ? (
      <List>
        {data.map((t) => (
          <Row
            key={t.id}
            href={`/tareas/${t.id}`}
            title={t.title}
            meta={`${t.client.full_name} · ${day(t.needed_on)}`}
            price={t.agreed_price!}
            tag={<StatusTag status={t.status} />}
          />
        ))}
      </List>
    ) : (
      <Empty title="Todavía no tienes trabajos">
        <p>Cuando un cliente acepte tu propuesta, el trabajo aparecerá aquí.</p>
        <Link href="/explorar" className="btn btn-primary mt-5">
          Encontrar tareas
        </Link>
      </Empty>
    );
  } else {
    const { data } = await db
      .from("transactions")
      .select("*, tasks(title)")
      .eq("user_id", v.id)
      .order("created_at", { ascending: false })
      .limit(100);
    body = (
      <>
        <div className="panel flex flex-wrap items-end gap-x-12 gap-y-4 p-6">
          <p>
            <span className="text-muted">Acordado en trabajos completados</span>
            <b className="num block font-display text-4xl">
              {clp(d.earned_total)}
            </b>
          </p>
          <p>
            <span className="text-muted">Este mes</span>
            <b className="num block font-display text-2xl">
              {clp(d.earned_month)}
            </b>
          </p>
          <Link href="/panel/estadisticas" className="link ml-auto py-1">
            Ver estadísticas
          </Link>
        </div>
        <p className="my-4 text-sm text-muted">
          Son los montos que acordaste con tus clientes, quienes te pagan
          directamente. “Registrada, sin cobro” significa que la plataforma no
          recibió ni descontó dinero.
        </p>
        {data?.length ? (
          <div className="panel overflow-x-auto">
            <table className="data">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Detalle</th>
                  <th>Monto</th>
                  <th>Comisión</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {data.map((x) => (
                  <tr key={x.id}>
                    <td className="num whitespace-nowrap">
                      {dateOnly(x.created_at)}
                    </td>
                    <td className="min-w-48">
                      {x.kind === "job"
                        ? x.tasks?.title
                        : transactionKind[x.kind]}
                    </td>
                    <td className="num">{clp(x.amount)}</td>
                    <td className="num whitespace-nowrap">
                      {x.kind === "job"
                        ? `${clp(x.platform_amount)} (${percent(x.commission_bps)})`
                        : "No aplica"}
                    </td>
                    <td>
                      <span
                        className={`tag ${transactionStatus[x.status].tone}`}
                      >
                        {transactionStatus[x.status].label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="Sin movimientos todavía" />
        )}
      </>
    );
  }
  return (
    <div className="wrap pt-9">
      <h1 className="mb-5 text-[clamp(1.8rem,4vw,2.5rem)]">
        Hola, {v.profile.full_name.split(" ")[0]}
      </h1>
      <Tabs label="Secciones del panel" items={tabs} current={current} />
      {body}
    </div>
  );
}
