import type { Metadata } from "next";
import Link from "next/link";
import { deleteAccount, updateProfile } from "@/actions/marketplace";
import { ActionForm, ConfirmAction, Field, Submit } from "@/components/form";
import { PhotoUploader } from "@/components/photo-uploader";
import { CategoryIcon, PageHead, VerifiedBadge } from "@/components/ui";
import { publicUrl } from "@/lib/format";
import { getCategories, getCities, requireViewer } from "@/lib/supabase/server";
import { signOut } from "@/actions/auth";
export const metadata: Metadata = { title: "Mi perfil" };
export default async function Page() {
  const v = await requireViewer("/perfil");
  const [cities, cats] = await Promise.all([getCities(), getCategories()]);
  const p = v.profile,
    mine = new Set(p.profile_services.map((s) => s.category_id));
  return (
    <div className="wrap max-w-3xl pt-9">
      <PageHead title="Mi perfil">
        Es lo primero que miran antes de contratarte o de postular a tus tareas.
      </PageHead>
      <nav aria-label="Tu cuenta" className="mb-6 flex flex-wrap gap-2">
        <Link href="/panel" className="btn btn-outline btn-sm">
          Mi panel
        </Link>
        <Link href={`/u/${v.id}`} className="btn btn-outline btn-sm">
          Ver perfil público
        </Link>
        <Link href="/premium" className="btn btn-outline btn-sm">
          Premium
        </Link>
      </nav>
      <ActionForm action={updateProfile} className="panel space-y-5 p-5 sm:p-7">
        <PhotoUploader
          bucket="avatars"
          name="avatar"
          userId={v.id}
          size={480}
          round
          label="Subir foto"
          initial={
            p.avatar_path
              ? [
                  {
                    path: p.avatar_path,
                    preview: publicUrl("avatars", p.avatar_path),
                  },
                ]
              : []
          }
        />
        <Field
          label="Nombre y apellido"
          hint={
            p.is_verified
              ? "Si cambias tu nombre tendrás que verificar tu identidad otra vez."
              : undefined
          }
        >
          <input
            name="full_name"
            required
            minLength={2}
            maxLength={80}
            defaultValue={p.full_name}
            autoComplete="name"
            className="field"
          />
        </Field>
        <Field label="Comuna">
          <select
            name="city_id"
            defaultValue={p.city_id ?? ""}
            className="field"
          >
            <option value="">Sin indicar</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Sobre ti"
          hint="Tu experiencia, horarios y qué te gusta hacer. Es público."
        >
          <textarea
            name="bio"
            maxLength={800}
            rows={5}
            defaultValue={p.bio}
            className="field"
          />
        </Field>
        <fieldset>
          <legend className="font-semibold">Servicios que ofreces</legend>
          <p className="mb-3 text-sm text-muted">
            Marca al menos uno para aparecer en “Encontrar personas”.
          </p>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <label
                key={c.id}
                className="flex items-center gap-2 rounded-xl border border-[#a9bcc0] px-3 py-2 has-checked:border-green has-checked:bg-mint-soft has-focus-visible:outline-3 has-focus-visible:outline-green"
              >
                <input
                  type="checkbox"
                  name="services"
                  value={c.id}
                  defaultChecked={mine.has(c.id)}
                  className="sr-only"
                />
                <CategoryIcon name={c.icon} size={18} /> {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <Submit>Guardar perfil</Submit>
      </ActionForm>
      <section className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <div>
          <h2 className="text-xl">Verificación de identidad</h2>
          <div className="mt-1 text-muted">
            {p.is_verified ? (
              <VerifiedBadge />
            ) : (
              "Genera más confianza con la insignia de identidad verificada."
            )}
          </div>
        </div>
        {!p.is_verified && (
          <Link href="/verificacion" className="btn btn-outline">
            Verificar mi identidad
          </Link>
        )}
      </section>
      <section className="mt-6 border-t border-line pt-6">
        <h2 className="text-xl">Cuenta</h2>
        <p className="mt-1 text-muted">{v.email}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/nueva-clave" className="btn btn-outline">
            Cambiar contraseña
          </Link>
          <form action={signOut}>
            <button className="btn btn-outline">Cerrar sesión</button>
          </form>
          <ConfirmAction
            action={deleteAccount}
            fields={{}}
            triggerClass="btn btn-ghost text-danger"
            trigger="Eliminar cuenta"
            title="¿Eliminar tu cuenta?"
            body="Borraremos tu correo, fotografía, descripción y documentos. Las opiniones y mensajes de trabajos anteriores quedarán a nombre de “Cuenta eliminada”. No se puede deshacer."
            confirm="Eliminar mi cuenta"
            danger
          >
            <Field label="Escribe ELIMINAR para confirmar">
              <input
                name="confirm"
                required
                autoComplete="off"
                className="field"
              />
            </Field>
          </ConfirmAction>
        </div>
      </section>
    </div>
  );
}
