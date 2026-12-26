import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signUp } from "@/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Field, Submit } from "@/components/form";
import { safeNext } from "@/lib/format";
import { getCities, getViewer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Crear cuenta" };
export default async function Page({ searchParams }: PageProps<"/registro">) {
  const next = safeNext((await searchParams).next);
  if (await getViewer()) redirect(next);
  const cities = await getCities();
  return (
    <AuthShell
      title="Crea tu cuenta"
      lead="La misma cuenta sirve para pedir ayuda y para ganar dinero."
      foot={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link
            className="link"
            href={`/ingresar?next=${encodeURIComponent(next)}`}
          >
            Ingresa
          </Link>
        </>
      }
    >
      <ActionForm action={signUp} className="space-y-4" replaceOnOk>
        <input type="hidden" name="next" value={next} />
        <div aria-hidden className="absolute -left-[9999px]">
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <Field label="Nombre y apellido" hint="Será visible en tu perfil.">
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={80}
            className="field"
          />
        </Field>
        <Field label="Comuna">
          <select name="city_id" className="field" defaultValue={cities[0]?.id}>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Correo electrónico">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="field"
          />
        </Field>
        <Field
          label="Contraseña"
          hint="Mínimo 8 caracteres, con letras y números."
        >
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={72}
            className="field"
          />
        </Field>
        <label className="flex gap-3">
          <input
            type="checkbox"
            name="terms"
            required
            className="mt-1 size-5 shrink-0"
          />
          <span>
            Soy mayor de 18 años y acepto los{" "}
            <Link className="link" href="/terminos" target="_blank">
              términos
            </Link>{" "}
            y la{" "}
            <Link className="link" href="/privacidad" target="_blank">
              política de privacidad
            </Link>
            .
          </span>
        </label>
        <Submit className="btn btn-primary w-full">Crear cuenta</Submit>
      </ActionForm>
    </AuthShell>
  );
}
