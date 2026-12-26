import "server-only";
import type { Database } from "./database.types";
import { createClient } from "./supabase/server";

export type State = { error?: string; ok?: string; at?: number };
type Fns = Database["public"]["Functions"];

const GENERIC =
  "No pudimos completar la acción. Revisa tu conexión e inténtalo otra vez.";

/**
 * Llama a una función de la base. El código P0001 marca mensajes escritos para
 * la persona usuaria; cualquier otro error se registra y se muestra genérico.
 */
export async function call<N extends keyof Fns>(
  name: N,
  args: { [K in keyof Fns[N]["Args"]]: Fns[N]["Args"][K] | null },
): Promise<{ data: Fns[N]["Returns"] | null; error?: string }> {
  const db = await createClient();
  const { data, error } = await db.rpc(name, args as never);
  if (!error) return { data: data as Fns[N]["Returns"] };
  if (error.code === "P0001") return { data: null, error: error.message };
  console.error(`rpc ${name}:`, error.code, error.message);
  return {
    data: null,
    error:
      error.code === "42501" ? "No tienes permiso para hacer esto." : GENERIC,
  };
}

export const done = (r: { error?: string }, ok: string): State =>
  r.error ? { error: r.error, at: Date.now() } : { ok, at: Date.now() };
export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const int = (f: FormData, k: string) => {
  const digits = str(f, k).replace(/[^\d-]/g, "");
  return digits ? Number.parseInt(digits, 10) : null;
};
export const num = (f: FormData, k: string) => {
  const v = str(f, k);
  return v && Number.isFinite(Number(v)) ? Number(v) : null;
};
