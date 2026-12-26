import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setPassword } from "@/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Field, Submit } from "@/components/form";
import { getViewer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Nueva contraseña" };
export default async function Page() {
  if (!(await getViewer())) redirect("/recuperar");
  return (
    <AuthShell
      title="Elige una contraseña nueva"
      lead="Cerraremos tu sesión en los demás dispositivos."
    >
      <ActionForm action={setPassword} className="space-y-4">
        <Field
          label="Contraseña nueva"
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
        <Field label="Repite la contraseña">
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            className="field"
          />
        </Field>
        <Submit className="btn btn-primary w-full">Guardar contraseña</Submit>
      </ActionForm>
    </AuthShell>
  );
}
