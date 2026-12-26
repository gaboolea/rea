import {
  CalendarDays,
  Check,
  Clock,
  KeyRound,
  MapPin,
  MessageCircle,
  MonitorSmartphone,
  ShieldAlert,
  Star,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  acceptProposal,
  jobAction,
  openConversation,
  rejectProposal,
  setTaskState,
  submitProposal,
  withdrawProposal,
} from "@/actions/marketplace";
import {
  ActionForm,
  ConfirmAction,
  Field,
  MoneyInput,
  Notice,
  Submit,
} from "@/components/form";
import { AreaMap } from "@/components/map";
import { PayButton } from "@/components/pay-button";
import { BlockButton, ReportButton, ReviewForm } from "@/components/safety";
import {
  Avatar,
  CategoryIcon,
  PremiumBadge,
  Rating,
  StatusTag,
  VerifiedBadge,
} from "@/components/ui";
import {
  clp,
  dateOnly,
  day,
  percent,
  proposalStatus,
  publicUrl,
  today,
  uuidRe,
} from "@/lib/format";
import { paymentsEnabled } from "@/lib/payments";
import {
  createClient,
  getSettings,
  getViewer,
  isPremium,
} from "@/lib/supabase/server";

type P = PageProps<"/tareas/[id]">;
const PERSON =
  "id, full_name, avatar_path, rating_avg, rating_count, completed_jobs, is_verified, premium_until, deleted_at";
const getTask = cache(async (id: string) => {
  if (!uuidRe.test(id)) return null;
  const db = await createClient();
  return (
    await db
      .from("tasks")
      .select(
        `*, client:profiles!tasks_client_id_fkey(${PERSON}, created_at), worker:profiles!tasks_assigned_worker_id_fkey(${PERSON}), categories(name, slug, icon), cities(name), task_photos(path, position)`,
      )
      .eq("id", id)
      .maybeSingle()
  ).data;
});
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const t = await getTask((await params).id);
  return t
    ? {
        title: t.title,
        description: t.description.slice(0, 155),
        robots: t.status === "open" ? undefined : { index: false },
      }
    : {};
}

type Person = {
  id: string;
  full_name: string;
  avatar_path: string | null;
  rating_avg: number | null;
  rating_count: number;
  completed_jobs: number;
  is_verified: boolean;
  premium_until: string | null;
  deleted_at: string | null;
};
function PersonRow({ p, note }: { p: Person; note?: string }) {
  return (
    <div className="flex items-start gap-3">
      <Avatar name={p.full_name} path={p.avatar_path} size={48} />
      <div className="min-w-0">
        {p.deleted_at ? (
          <b>{p.full_name}</b>
        ) : (
          <Link
            href={`/u/${p.id}`}
            className="font-semibold underline-offset-3 hover:underline"
          >
            {p.full_name}
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Rating avg={p.rating_avg} count={p.rating_count} />
          {p.completed_jobs > 0 && (
            <span className="num text-sm text-muted">
              {p.completed_jobs}{" "}
              {p.completed_jobs === 1 ? "trabajo hecho" : "trabajos hechos"}
            </span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {p.is_verified && <VerifiedBadge />}
          {isPremium(p.premium_until) && <PremiumBadge />}
        </div>
        {note && <p className="text-sm text-muted">{note}</p>}
      </div>
    </div>
  );
}

export default async function Page({ params, searchParams }: P) {
  const [{ id }, { publicada, pago }] = await Promise.all([
    params,
    searchParams,
  ]);
  const [t, v, settings, db] = await Promise.all([
    getTask(id),
    getViewer(),
    getSettings(),
    createClient(),
  ]);
  if (!t) notFound();
  const isClient = v?.id === t.client_id,
    isWorker = !!v && v.id === t.assigned_worker_id;
  const party = isClient || isWorker,
    hired = ["assigned", "delivered", "completed"].includes(t.status);
  const [
    { data: proposals },
    { data: priv },
    { data: conv },
    { data: reviews },
    { data: block },
  ] = await Promise.all([
    v
      ? db
          .from("proposals")
          .select(`*, worker:profiles!proposals_worker_id_fkey(${PERSON})`)
          .eq("task_id", id)
          .neq("status", "withdrawn")
          .order("created_at")
      : Promise.resolve({ data: null }),
    party
      ? db.from("task_private").select("*").eq("task_id", id).maybeSingle()
      : Promise.resolve({ data: null }),
    party && t.assigned_worker_id
      ? db
          .from("conversations")
          .select("id")
          .eq("task_id", id)
          .eq("worker_id", t.assigned_worker_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    v && party
      ? db.from("reviews").select("author_id").eq("task_id", id)
      : Promise.resolve({ data: null }),
    v && !isClient
      ? db
          .from("blocks")
          .select("blocked_id")
          .eq("blocked_id", t.client_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const mine = isClient ? null : proposals?.find((p) => p.worker_id === v?.id);
  // Premium primero (es su beneficio) y luego las mejor calificadas.
  const list = isClient
    ? (proposals ?? []).toSorted(
        (a, b) =>
          Number(b.status === "accepted") - Number(a.status === "accepted") ||
          Number(a.status === "rejected") - Number(b.status === "rejected") ||
          Number(isPremium(b.worker.premium_until)) -
            Number(isPremium(a.worker.premium_until)) ||
          (b.worker.rating_avg ?? 0) - (a.worker.rating_avg ?? 0),
      )
    : [];
  const expired = t.needed_on < today(),
    editable = ["open", "paused", "in_review"].includes(t.status);
  const featured =
    !!t.featured_until && new Date(t.featured_until) > new Date();
  const other = isClient ? t.worker : t.client;
  const reviewed = reviews?.some((r) => r.author_id === v?.id);
  const autoClose = t.delivered_at
    ? new Date(new Date(t.delivered_at).getTime() + 7 * 864e5)
    : null;
  const photos = t.task_photos.toSorted((a, b) => a.position - b.position);
  const warn = [
    t.involves_home_access &&
      "Implica entrar a un domicilio. Conozcan a la otra persona por el chat y acuerden que haya alguien presente.",
    t.involves_people_transport &&
      "Implica trasladar personas. Solo puede hacerlo quien tenga licencia, vehículo y seguros habilitados para ese servicio.",
    t.involves_money &&
      "Implica manejar dinero. No compartas claves ni tarjetas y guarda las boletas.",
  ].filter(Boolean);
  const box = "panel p-5 sm:p-6";

  return (
    <div className="wrap pt-8">
      <div className="space-y-3">
        {publicada && isClient && (
          <Notice kind="ok">
            {t.status === "in_review"
              ? "Recibimos tu tarea. Una persona del equipo la revisará antes de publicarla."
              : "Tu tarea ya está publicada. Te avisaremos cuando lleguen propuestas."}
          </Notice>
        )}
        {pago && isClient && (
          <Notice kind="ok">
            {featured
              ? "Tu publicación está destacada."
              : "Estamos esperando la confirmación del pago. Te avisaremos cuando la publicación quede destacada."}
          </Notice>
        )}
        {t.status === "in_review" && (isClient || v?.status.is_admin) && (
          <p className="rounded-xl bg-sun-soft px-4 py-3 text-sun-ink">
            <b>En revisión.</b> {t.moderation_note} Todavía no es visible para
            otras personas.
          </p>
        )}
        {t.status === "removed" && (
          <p className="rounded-xl bg-danger-soft px-4 py-3 text-danger">
            <b>Publicación retirada.</b> {t.moderation_note}
          </p>
        )}
      </div>
      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[1fr_24rem] lg:gap-10">
        <div className="min-w-0 space-y-8">
          <header>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusTag status={t.status} />
              {featured && (
                <span className="tag bg-sun-soft text-sun-ink">
                  <Star size={13} className="fill-current" aria-hidden />{" "}
                  Destacada
                </span>
              )}
              <Link
                href={`/categoria/${t.categories.slug}`}
                className="ml-1 flex items-center gap-1.5 text-sm font-semibold text-green hover:underline"
              >
                <CategoryIcon name={t.categories.icon} size={17} />{" "}
                {t.categories.name}
              </Link>
            </div>
            <h1 className="text-[clamp(1.8rem,4.4vw,2.7rem)] break-words">
              {t.title}
            </h1>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-muted">
              <li className="flex items-center gap-2">
                {t.modality === "remote" ? (
                  <>
                    <MonitorSmartphone size={18} aria-hidden /> A distancia
                  </>
                ) : (
                  <>
                    <MapPin size={18} aria-hidden />{" "}
                    {t.sector && `${t.sector}, `}
                    {t.cities.name}
                  </>
                )}
              </li>
              <li className="flex items-center gap-2">
                <CalendarDays size={18} aria-hidden />{" "}
                <span className="first-letter:uppercase">
                  {day(t.needed_on, true)}
                </span>
                {expired && !hired && " (fecha vencida)"}
              </li>
              <li className="flex items-center gap-2">
                <Clock size={18} aria-hidden /> Publicada el{" "}
                {dateOnly(t.created_at)}
              </li>
            </ul>
          </header>
          {photos.length > 0 && (
            <div className="flex snap-x gap-3 overflow-x-auto pb-2">
              {photos.map((p, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={p.path}
                  src={publicUrl("task-photos", p.path)}
                  alt={`Fotografía ${i + 1} de la tarea`}
                  className={`max-h-96 snap-start rounded-2xl object-cover ${photos.length === 1 ? "w-full" : "w-[78%] sm:w-[60%]"}`}
                />
              ))}
            </div>
          )}
          <section>
            <h2 className="text-xl">Descripción</h2>
            <p className="mt-2 max-w-[70ch] break-words whitespace-pre-line">
              {t.description}
            </p>
          </section>
          {warn.length > 0 && (
            <section className="rounded-2xl bg-sun-soft p-5 text-sun-ink">
              <h2 className="flex items-center gap-2 text-lg">
                <ShieldAlert size={20} aria-hidden /> Antes de aceptar
              </h2>
              <ul className="mt-2 space-y-1.5">
                {warn.map((w) => (
                  <li key={String(w)}>{w}</li>
                ))}
              </ul>
            </section>
          )}
          {t.modality === "onsite" &&
            t.approx_lat !== null &&
            t.approx_lng !== null && (
              <section>
                <h2 className="text-xl">
                  {priv ? "Dirección" : "Zona aproximada"}
                </h2>
                {priv ? (
                  <p className="mt-1 mb-3 flex items-start gap-2">
                    <KeyRound
                      size={18}
                      className="mt-1 shrink-0 text-green"
                      aria-hidden
                    />
                    <span>
                      <b>{priv.address}</b>, {t.cities.name}
                      <span className="block text-sm text-muted">
                        {isClient
                          ? "Solo tú y la persona que contrates ven este dato."
                          : "Úsala solo para este trabajo. Dejarás de verla cuando se complete."}
                      </span>
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 mb-3 text-muted">
                    La dirección exacta se comparte solo con la persona
                    contratada.
                  </p>
                )}
                <AreaMap
                  lat={priv?.lat ?? t.approx_lat}
                  lng={priv?.lng ?? t.approx_lng}
                  exact={priv?.lat != null}
                />
              </section>
            )}

          {isClient && !hired && t.status !== "deleted" && (
            <section id="propuestas">
              <h2 className="text-2xl">
                Propuestas recibidas{" "}
                <span className="num text-muted">({list.length})</span>
              </h2>
              {list.length === 0 ? (
                <p className="mt-2 text-muted">
                  Aún no llegan. Te avisaremos apenas alguien postule.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {list.map((p) => (
                    <li
                      key={p.id}
                      className={`${box} ${p.status === "rejected" ? "opacity-70" : ""}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <PersonRow p={p.worker} />
                        <p className="num text-right">
                          <b className="font-display text-2xl">
                            {clp(p.price)}
                          </b>
                          {p.status !== "pending" && (
                            <span
                              className={`tag mt-1 block ${proposalStatus[p.status].tone}`}
                            >
                              {p.status === "rejected"
                                ? "Descartada"
                                : proposalStatus[p.status].label}
                            </span>
                          )}
                        </p>
                      </div>
                      <p className="mt-4 max-w-[70ch] break-words whitespace-pre-line">
                        {p.message}
                      </p>
                      <p className="mt-2 text-sm text-muted">
                        <b>Disponibilidad:</b> {p.availability}
                      </p>
                      {["open", "paused"].includes(t.status) &&
                        p.status === "pending" && (
                          <div className="mt-5 flex flex-wrap items-start gap-2">
                            <ConfirmAction
                              action={acceptProposal}
                              fields={{ id: p.id }}
                              triggerClass="btn btn-primary btn-sm"
                              trigger="Contratar"
                              title={`¿Contratar a ${p.worker.full_name}?`}
                              body={`Acuerdan ${clp(p.price)}. Le mostraremos tu dirección, abriremos el chat y avisaremos a las demás personas que la tarea ya fue asignada.${paymentsEnabled ? "" : " El pago lo coordinan directamente entre ustedes."}`}
                              confirm="Sí, contratar"
                            />
                            <ActionForm action={openConversation}>
                              <input type="hidden" name="id" value={p.id} />
                              <Submit className="btn btn-outline btn-sm">
                                <MessageCircle size={16} aria-hidden />{" "}
                                Conversar
                              </Submit>
                            </ActionForm>
                            <ConfirmAction
                              action={rejectProposal}
                              fields={{ id: p.id }}
                              triggerClass="btn btn-ghost btn-sm"
                              trigger="Descartar"
                              title="¿Descartar esta propuesta?"
                              body="Le avisaremos a la persona que no fue seleccionada."
                              confirm="Descartar"
                            />
                          </div>
                        )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className={box}>
            <p className="num">
              <b className="font-display text-4xl leading-none">
                {clp(party && t.agreed_price ? t.agreed_price : t.budget)}
              </b>
              <span className="mt-1 block text-muted">
                {party && t.agreed_price
                  ? "Precio acordado"
                  : t.pricing === "fixed"
                    ? "Precio fijo"
                    : "Presupuesto estimado, recibe propuestas"}
              </span>
            </p>

            {party && hired && (
              <div className="mt-5 space-y-4 border-t border-line pt-5">
                <ol className="space-y-2">
                  {(
                    [
                      ["Contratación", true],
                      ["Trabajo terminado", t.status !== "assigned"],
                      ["Confirmado por el cliente", t.status === "completed"],
                    ] as const
                  ).map(([l, ok]) => (
                    <li
                      key={l}
                      className={`flex items-center gap-2.5 ${ok ? "font-semibold" : "text-muted"}`}
                    >
                      <span
                        className={`flex size-6 items-center justify-center rounded-full ${ok ? "bg-green text-white" : "border-2 border-[#a9bcc0]"}`}
                      >
                        {ok && <Check size={15} aria-hidden />}
                      </span>
                      {l}
                      <span className="sr-only">
                        {ok ? "(listo)" : "(pendiente)"}
                      </span>
                    </li>
                  ))}
                </ol>
                {conv && (
                  <Link
                    href={`/mensajes/${conv.id}`}
                    className="btn btn-outline w-full"
                  >
                    <MessageCircle size={18} aria-hidden /> Abrir chat
                  </Link>
                )}
                {isWorker && t.status === "assigned" && (
                  <ConfirmAction
                    action={jobAction}
                    fields={{ id, action: "deliver" }}
                    triggerClass="btn btn-primary w-full"
                    trigger="Marcar como terminado"
                    title="¿Terminaste el trabajo?"
                    body="Le pediremos al cliente que lo confirme."
                    confirm="Sí, terminé"
                  />
                )}
                {isWorker &&
                  t.status === "delivered" &&
                  (autoClose && autoClose < new Date() ? (
                    <ConfirmAction
                      action={jobAction}
                      fields={{ id, action: "confirm" }}
                      triggerClass="btn btn-primary w-full"
                      trigger="Cerrar trabajo"
                      title="¿Cerrar este trabajo?"
                      body="El cliente no respondió en 7 días, así que puedes darlo por completado."
                      confirm="Cerrar trabajo"
                    />
                  ) : (
                    <p className="text-sm text-muted">
                      Esperando que el cliente confirme. Si no responde, podrás
                      cerrar el trabajo el{" "}
                      {autoClose && dateOnly(autoClose.toISOString())}.
                    </p>
                  ))}
                {isClient && t.status === "delivered" && (
                  <div className="space-y-2">
                    <ConfirmAction
                      action={jobAction}
                      fields={{ id, action: "confirm" }}
                      triggerClass="btn btn-primary w-full"
                      trigger="Confirmar trabajo terminado"
                      title="¿Todo quedó listo?"
                      body="Al confirmar, el trabajo se cierra y podrán calificarse. No se puede deshacer."
                      confirm="Confirmar"
                    />
                    <ConfirmAction
                      action={jobAction}
                      fields={{ id, action: "reject" }}
                      triggerClass="btn btn-ghost w-full"
                      trigger="Falta algo"
                      title="¿Qué falta por hacer?"
                      confirm="Enviar"
                    >
                      <Field label="Detalle">
                        <textarea
                          name="reason"
                          required
                          minLength={5}
                          maxLength={250}
                          rows={3}
                          className="field"
                        />
                      </Field>
                    </ConfirmAction>
                  </div>
                )}
                {isClient && t.status === "assigned" && (
                  <p className="text-sm text-muted">
                    Cuando la persona marque el trabajo como terminado, podrás
                    confirmarlo aquí.
                  </p>
                )}
                {t.status === "assigned" && (
                  <ConfirmAction
                    action={jobAction}
                    fields={{ id, action: "release" }}
                    triggerClass="btn btn-ghost btn-sm w-full"
                    trigger="Cancelar contratación"
                    title="¿Cancelar esta contratación?"
                    body={
                      isClient
                        ? "La tarea quedará en pausa y podrás elegir otra propuesta."
                        : "Le avisaremos al cliente para que busque a otra persona."
                    }
                    confirm="Cancelar contratación"
                    danger
                  >
                    <Field label="Motivo">
                      <textarea
                        name="reason"
                        required
                        minLength={5}
                        maxLength={250}
                        rows={3}
                        className="field"
                      />
                    </Field>
                  </ConfirmAction>
                )}
                {t.status === "completed" &&
                  (reviewed ? (
                    <Notice kind="ok">Ya dejaste tu opinión. Gracias.</Notice>
                  ) : (
                    other &&
                    !other.deleted_at && (
                      <ReviewForm taskId={id} name={other.full_name} />
                    )
                  ))}
                {isWorker && t.commission_bps !== null && (
                  <p className="text-sm text-muted">
                    {paymentsEnabled
                      ? `Comisión de la plataforma: ${percent(t.commission_bps)}.`
                      : `Por ahora no cobramos comisión: queda registrada (${percent(t.commission_bps)}) solo como referencia y el cliente te paga directamente.`}
                  </p>
                )}
              </div>
            )}

            {isClient && editable && (
              <div className="mt-5 space-y-2 border-t border-line pt-5">
                <Link
                  href={`/tareas/${id}/editar`}
                  className="btn btn-outline w-full"
                >
                  Editar
                </Link>
                {t.status !== "in_review" && (
                  <ActionForm action={setTaskState} className="space-y-2">
                    <input type="hidden" name="id" value={id} />
                    <input
                      type="hidden"
                      name="action"
                      value={t.status === "open" ? "pause" : "resume"}
                    />
                    <Submit className="btn btn-outline w-full">
                      {t.status === "open"
                        ? "Pausar publicación"
                        : "Reactivar publicación"}
                    </Submit>
                  </ActionForm>
                )}
                <ConfirmAction
                  action={setTaskState}
                  fields={{ id, action: "delete" }}
                  triggerClass="btn btn-ghost w-full text-danger"
                  trigger="Eliminar"
                  title="¿Eliminar esta tarea?"
                  body="Dejará de mostrarse y avisaremos a quienes postularon. No se puede deshacer."
                  confirm="Eliminar"
                  danger
                />
              </div>
            )}

            {!party && t.status === "open" && (
              <div className="mt-5 border-t border-line pt-5">
                {!v ? (
                  <>
                    <p className="mb-3">
                      Entra a tu cuenta para enviar una propuesta.
                    </p>
                    <Link
                      href={`/ingresar?next=/tareas/${id}`}
                      className="btn btn-primary w-full"
                    >
                      Ingresar y postular
                    </Link>
                  </>
                ) : mine ? null : expired ? (
                  <p className="text-muted">
                    La fecha de esta tarea ya pasó, así que no recibe más
                    propuestas.
                  </p>
                ) : (
                  <ActionForm
                    action={submitProposal}
                    className="space-y-4"
                    replaceOnOk
                  >
                    <h2 className="text-xl">Envía tu propuesta</h2>
                    <input type="hidden" name="task_id" value={id} />
                    <Field
                      label="Tu precio"
                      hint={
                        t.pricing === "fixed"
                          ? "El cliente definió un precio fijo."
                          : undefined
                      }
                    >
                      <MoneyInput
                        name="price"
                        required
                        defaultValue={t.pricing === "fixed" ? t.budget : null}
                        readOnly={t.pricing === "fixed"}
                        placeholder={t.budget.toLocaleString("es-CL")}
                      />
                    </Field>
                    <Field label="Mensaje para el cliente">
                      <textarea
                        name="message"
                        required
                        minLength={10}
                        maxLength={1500}
                        rows={4}
                        placeholder="Cuéntale tu experiencia y cómo lo harías."
                        className="field"
                      />
                    </Field>
                    <Field label="Tu disponibilidad">
                      <input
                        name="availability"
                        required
                        minLength={3}
                        maxLength={200}
                        placeholder="Ej.: sábado desde las 10:00"
                        className="field"
                      />
                    </Field>
                    <Submit className="btn btn-primary w-full">
                      Enviar propuesta
                    </Submit>
                  </ActionForm>
                )}
              </div>
            )}
            {mine && !isWorker && (
              <div className="mt-5 space-y-3 border-t border-line pt-5">
                <h2 className="text-xl">Tu propuesta</h2>
                <p className="num">
                  <b>{clp(mine.price)}</b>{" "}
                  <span
                    className={`tag ml-1 ${proposalStatus[mine.status].tone}`}
                  >
                    {proposalStatus[mine.status].label}
                  </span>
                </p>
                <p className="text-sm break-words whitespace-pre-line text-muted">
                  {mine.message}
                </p>
                {mine.status === "pending" && (
                  <ConfirmAction
                    action={withdrawProposal}
                    fields={{ id: mine.id }}
                    triggerClass="btn btn-ghost btn-sm"
                    trigger="Retirar propuesta"
                    title="¿Retirar tu propuesta?"
                    body="Podrás volver a postular mientras la tarea siga disponible."
                    confirm="Retirar"
                  />
                )}
              </div>
            )}
          </div>

          {isClient && t.status === "open" && !featured && (
            <div className={box}>
              <h2 className="flex items-center gap-2 text-lg">
                <Star size={19} className="text-sun-ink" aria-hidden /> Destaca
                tu publicación
              </h2>
              <p className="mt-1.5 text-muted">
                Aparece primero en los listados durante {settings.featured_days}{" "}
                días por {clp(settings.featured_price)}.
              </p>
              <div className="mt-3">
                {paymentsEnabled ? (
                  <PayButton
                    payload={{ kind: "featured", taskId: id }}
                    className="btn btn-outline w-full"
                  >
                    Destacar
                  </PayButton>
                ) : (
                  <p className="text-sm font-semibold text-sun-ink">
                    Disponible cuando habilitemos los pagos en línea.
                  </p>
                )}
              </div>
            </div>
          )}

          {!isClient && (
            <div className={box}>
              <h2 className="mb-3 text-lg">Publicado por</h2>
              <PersonRow
                p={t.client}
                note={`En la plataforma desde ${dateOnly(t.client.created_at)}`}
              />
              {v && (
                <div className="mt-3 flex flex-wrap border-t border-line pt-3">
                  <ReportButton taskId={id} what="esta tarea" />
                  {!isWorker && (
                    <BlockButton
                      userId={t.client_id}
                      name={t.client.full_name}
                      blocked={!!block}
                    />
                  )}
                </div>
              )}
            </div>
          )}
          {isClient && hired && t.worker && (
            <div className={box}>
              <h2 className="mb-3 text-lg">Persona contratada</h2>
              <PersonRow p={t.worker} />
              {!t.worker.deleted_at && (
                <div className="mt-3 border-t border-line pt-3">
                  <ReportButton
                    userId={t.worker.id}
                    what={`a ${t.worker.full_name}`}
                  />
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
