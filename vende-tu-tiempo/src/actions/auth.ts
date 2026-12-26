"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/format";
import { site } from "@/lib/site";
import { type State, str } from "@/lib/action";

const email = z.email("Escribe un correo válido.").max(200);
const password = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(72, "La contraseña puede tener hasta 72 caracteres.")
  .regex(/[a-zA-ZñÑ]/, "Incluye al menos una letra.")
  .regex(/\d/, "Incluye al menos un número.");
const fail = (error: string): State => ({ error, at: Date.now() });

export async function signIn(_: State, f: FormData): Promise<State> {
  const mail = email.safeParse(str(f, "email"));
  if (!mail.success) return fail(mail.error.issues[0].message);
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({
    email: mail.data,
    password: String(f.get("password") ?? ""),
  });
  if (error?.code === "email_not_confirmed")
    return fail(
      "Falta confirmar tu correo. Revisa tu bandeja de entrada y la carpeta de spam.",
    );
  if (error?.status === 429)
    return fail("Demasiados intentos. Espera unos minutos.");
  if (error) return fail("El correo o la contraseña no coinciden.");
  redirect(safeNext(f.get("next")));
}

export async function signUp(_: State, f: FormData): Promise<State> {
  // Campo trampa: las personas no lo ven, los robots lo completan.
  if (str(f, "website")) return { ok: "Revisa tu correo.", at: Date.now() };
  const p = z
    .object({
      email,
      password,
      name: z.string().min(2, "Escribe tu nombre.").max(80),
    })
    .safeParse({
      email: str(f, "email"),
      password: String(f.get("password") ?? ""),
      name: str(f, "name"),
    });
  if (!p.success) return fail(p.error.issues[0].message);
  if (f.get("terms") !== "on")
    return fail(
      "Para crear tu cuenta debes ser mayor de 18 años y aceptar los términos.",
    );
  const db = await createClient();
  const { data, error } = await db.auth.signUp({
    email: p.data.email,
    password: p.data.password,
    options: {
      emailRedirectTo: `${site.url}/auth/callback`,
      data: {
        full_name: p.data.name,
        city_id: str(f, "city_id"),
        terms_accepted_at: new Date().toISOString(),
      },
    },
  });
  if (error?.status === 429)
    return fail(
      "Enviamos demasiados correos. Espera unos minutos e inténtalo otra vez.",
    );
  if (error?.code === "weak_password")
    return fail("Esa contraseña es demasiado fácil de adivinar. Prueba otra.");
  if (error) {
    console.error("signUp:", error.code, error.message);
    return fail("No pudimos crear la cuenta. Si ya tienes una, inicia sesión.");
  }
  if (data.session) redirect(safeNext(f.get("next")));
  return {
    ok: `Te enviamos un correo a ${p.data.email}. Ábrelo y confirma tu cuenta para entrar. Si ya tenías una cuenta con este correo, inicia sesión.`,
    at: Date.now(),
  };
}

export async function requestReset(_: State, f: FormData): Promise<State> {
  const mail = email.safeParse(str(f, "email"));
  if (!mail.success) return fail(mail.error.issues[0].message);
  const db = await createClient();
  const { error } = await db.auth.resetPasswordForEmail(mail.data, {
    redirectTo: `${site.url}/auth/callback?next=/nueva-clave`,
  });
  if (error?.status === 429)
    return fail(
      "Acabamos de enviarte un correo. Espera unos minutos antes de pedir otro.",
    );
  // Misma respuesta exista o no la cuenta, para no revelar quién está registrado.
  return {
    ok: "Si hay una cuenta con ese correo, te enviamos un enlace para crear una contraseña nueva.",
    at: Date.now(),
  };
}

export async function setPassword(_: State, f: FormData): Promise<State> {
  const p = password.safeParse(String(f.get("password") ?? ""));
  if (!p.success) return fail(p.error.issues[0].message);
  if (p.data !== f.get("confirm")) return fail("Las contraseñas no coinciden.");
  const db = await createClient();
  const { error } = await db.auth.updateUser({ password: p.data });
  if (error?.code === "same_password")
    return fail("Elige una contraseña distinta a la anterior.");
  if (error)
    return fail(
      "El enlace venció. Pide uno nuevo desde “Recuperar contraseña”.",
    );
  await db.auth.signOut({ scope: "others" });
  redirect("/panel");
}

export async function signOut() {
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/");
}
