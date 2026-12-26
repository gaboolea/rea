import type { Metadata } from "next";
import { submitVerification } from "@/actions/marketplace";
import { ActionForm, Notice, Submit } from "@/components/form";
import { PhotoUploader } from "@/components/photo-uploader";
import { PageHead } from "@/components/ui";
import { createClient, requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Verificar identidad" };
export default async function Page() {
  const v = await requireViewer("/verificacion");
  const { data: r } = await (
    await createClient()
  )
    .from("verification_requests")
    .select("status, review_note")
    .eq("user_id", v.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (
    <div className="wrap max-w-2xl pt-9">
      <PageHead title="Verifica tu identidad">
        Una persona del equipo compara tu cédula con tu fotografía y con el
        nombre de tu perfil: <b>{v.profile.full_name}</b>.
      </PageHead>
      {v.profile.is_verified ? (
        <Notice kind="ok">
          Tu identidad está verificada. La insignia ya aparece en tu perfil.
        </Notice>
      ) : r?.status === "pending" ? (
        <Notice kind="ok">
          Tu solicitud está en revisión. Te avisaremos cuando haya una
          respuesta.
        </Notice>
      ) : (
        <>
          {r?.status === "rejected" && (
            <div className="mb-5">
              <Notice kind="error">
                No pudimos aprobar tu solicitud anterior: {r.review_note}
              </Notice>
            </div>
          )}
          <ActionForm
            action={submitVerification}
            className="panel space-y-6 p-5 sm:p-7"
          >
            <div>
              <h2 className="text-lg">Frente de tu cédula</h2>
              <p className="mb-3 text-sm text-muted">
                Que se lea completa, sin reflejos.
              </p>
              <PhotoUploader
                bucket="verification"
                name="front"
                userId={v.id}
                label="Subir cédula"
                size={2000}
              />
            </div>
            <div>
              <h2 className="text-lg">Una foto tuya sosteniendo la cédula</h2>
              <p className="mb-3 text-sm text-muted">
                Con tu rostro descubierto y buena luz.
              </p>
              <PhotoUploader
                bucket="verification"
                name="selfie"
                userId={v.id}
                label="Subir foto"
                size={2000}
              />
            </div>
            <label className="flex gap-3 border-t border-line pt-5">
              <input
                type="checkbox"
                name="consent"
                required
                className="mt-1 size-5 shrink-0"
              />
              <span>
                Autorizo que el equipo revise estas imágenes solo para verificar
                mi identidad. Son privadas y se eliminan al terminar la
                revisión.
              </span>
            </label>
            <Submit>Enviar a revisión</Submit>
          </ActionForm>
        </>
      )}
    </div>
  );
}
