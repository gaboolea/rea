import type { Metadata } from "next";
import Link from "next/link";
import { requestReset } from "@/actions/auth";
import { AuthShell } from "@/components/auth-shell";
import { ActionForm, Field, Submit } from "@/components/form";

export const metadata: Metadata = { title: "Recuperar contraseña" };
export default function Page() {
  return (
    <AuthShell
      title="Recupera tu contraseña"
      lead="Te enviaremos un enlace para crear una nueva."
      foot={
        <Link className="link" href="/ingresar">
          Volver a ingresar
        </Link>
      }
    >
      <ActionForm action={requestReset} className="space-y-4" replaceOnOk>
        <Field label="Correo electrónico">
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className="field"
          />
        </Field>
        <Submit className="btn btn-primary w-full">Enviar enlace</Submit>
      </ActionForm>
    </AuthShell>
  );
}
