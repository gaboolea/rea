import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/format";

/** Destino de los enlaces de correo: acepta token_hash (plantillas propias) y code (plantillas por defecto). */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const db = await createClient();
  const type = q.get("type"),
    hash = q.get("token_hash"),
    code = q.get("code");
  let ok = false;
  if (hash && (type === "email" || type === "recovery"))
    ok = !(await db.auth.verifyOtp({ type, token_hash: hash })).error;
  else if (code) ok = !(await db.auth.exchangeCodeForSession(code)).error;
  redirect(ok ? safeNext(q.get("next")) : "/ingresar?error=enlace");
}
