import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Field, Notice, Submit } from "@/components/form";
import { safeNext } from "@/lib/format";
import { getViewer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ingresar" };
export default async function Page({ searchParams }: PageProps<"/ingresar">) {
  const q = await searchParams;
  const next = safeNext(q.next);
  if (await getViewer()) redirect(next);
  return (
    <AuthShell
      title="Ingresa a tu cuenta"
      lead={
        next.startsWith("/publicar")
          ? "Entra para publicar tu tarea. Guardamos lo que escribiste."
          : undefined
      }
      foot={
        <>
          ¿No tienes cuenta?{" "}
          <Link
            className="link"
            href={`/registro?next=${encodeURIComponent(next)}`}
          >
            Créala gratis
          </Link>
        </>
      }
    >
      {q.error === "enlace" && (
        <div className="mb-4">
          <Notice kind="error">
            El enlace venció o ya fue usado. Ingresa o pide uno nuevo.
          </Notice>
        </div>
      )}
      <ActionForm action={signIn} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Correo electrónico">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="field"
          />
        </Field>
        <Field label="Contraseña">
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="field"
          />
        </Field>
        <Submit className="btn btn-primary w-full">Ingresar</Submit>
      </ActionForm>
      <p className="mt-4 text-center">
        <Link className="link" href="/recuperar">
          Olvidé mi contraseña
        </Link>
      </p>
    </AuthShell>
  );
}
