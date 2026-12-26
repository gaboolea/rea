import Link from "next/link";
import { reviewVerification } from "@/actions/admin";
import { ConfirmAction, Field } from "@/components/form";
import { Empty, PageHead } from "@/components/ui";
import { dateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const db = await createClient();
  const { data, error } = await db
    .from("verification_requests")
    .select("*, profiles!verification_requests_user_id_fkey(full_name)")
    .eq("status", "pending")
    .order("created_at")
    .limit(20);
  if (error) throw new Error(error.message);
  const sign = async (p: string | null) =>
    p
      ? ((await db.storage.from("verification").createSignedUrl(p, 300)).data
          ?.signedUrl ?? null)
      : null;
  const rows = await Promise.all(
    data.map(async (r) => ({
      ...r,
      imgs: [
        ["Cédula", await sign(r.id_front_path)],
        ["Persona con su cédula", await sign(r.selfie_path)],
      ] as const,
    })),
  );
  return (
    <>
      <PageHead title="Verificaciones">
        Aprueba solo si la cédula se lee, está vigente, el rostro coincide y el
        nombre es el mismo del perfil. Al responder, las imágenes se eliminan.
      </PageHead>
      {rows.length ? (
        <ul className="space-y-5">
          {rows.map((r) => (
            <li key={r.id} className="panel p-5">
              <p className="text-lg font-semibold">
                <Link href={`/u/${r.user_id}`} className="hover:underline">
                  {r.profiles.full_name}
                </Link>
              </p>
              <p className="num text-sm text-muted">
                Enviada el {dateTime(r.created_at)}
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {r.imgs.map(([l, u]) => (
                  <figure key={l}>
                    {u ? (
                      <a href={u} target="_blank" rel="noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={u}
                          alt={l}
                          className="max-h-80 w-full rounded-xl bg-ground object-contain"
                        />
                      </a>
                    ) : (
                      <p className="rounded-xl bg-ground p-8 text-center text-muted">
                        Imagen no disponible
                      </p>
                    )}
                    <figcaption className="mt-1 text-sm text-muted">
                      {l}
                    </figcaption>
                  </figure>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <ConfirmAction
                  action={reviewVerification}
                  fields={{ id: r.id, approve: "1", note: "" }}
                  triggerClass="btn btn-primary btn-sm"
                  trigger="Aprobar"
                  title={`¿Verificar a ${r.profiles.full_name}?`}
                  body="Mostraremos la insignia de identidad verificada en su perfil."
                  confirm="Aprobar"
                />
                <ConfirmAction
                  action={reviewVerification}
                  fields={{ id: r.id, approve: "0" }}
                  triggerClass="btn btn-outline btn-sm"
                  trigger="Rechazar"
                  title="¿Por qué se rechaza?"
                  confirm="Rechazar"
                  danger
                >
                  <Field label="Motivo (lo verá la persona)">
                    <textarea
                      name="note"
                      required
                      minLength={5}
                      maxLength={300}
                      rows={3}
                      className="field"
                    />
                  </Field>
                </ConfirmAction>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="No hay verificaciones pendientes" />
      )}
    </>
  );
}
