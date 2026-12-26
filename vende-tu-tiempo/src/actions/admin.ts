"use server";
import { revalidatePath } from "next/cache";
import { call, done, int, num, type State, str } from "@/lib/action";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/format";

// Cada función admin_* valida el rol dentro de la base de datos: estas acciones no
// otorgan acceso por sí mismas.
const refresh = (s: State) => {
  if (!s.error) revalidatePath("/", "layout");
  return s;
};

export async function setSuspension(_: State, f: FormData) {
  const lift = str(f, "lift") === "1";
  return refresh(
    done(
      await call("admin_set_suspension", {
        p_user_id: str(f, "user_id"),
        p_reason: lift ? null : str(f, "reason"),
      }),
      lift ? "Cuenta reactivada." : "Cuenta suspendida.",
    ),
  );
}
export async function moderateTask(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_moderate_task", {
        p_task_id: str(f, "id"),
        p_action: str(f, "action"),
        p_note: str(f, "note") || null,
      }),
      "Publicación actualizada.",
    ),
  );
}
export async function resolveReport(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_resolve_report", {
        p_id: str(f, "id"),
        p_status: str(f, "status") === "dismissed" ? "dismissed" : "resolved",
        p_note: str(f, "note"),
      }),
      "Denuncia cerrada.",
    ),
  );
}
export async function reviewVerification(_: State, f: FormData) {
  const db = await createClient();
  const { data: v } = await db
    .from("verification_requests")
    .select("id_front_path, selfie_path")
    .eq("id", str(f, "id"))
    .maybeSingle();
  const r = await call("admin_review_verification", {
    p_id: str(f, "id"),
    p_approve: str(f, "approve") === "1",
    p_note: str(f, "note"),
  });
  const files = [v?.id_front_path, v?.selfie_path].filter(
    (x): x is string => !!x,
  );
  if (!r.error && files.length) {
    const { error } = await db.storage.from("verification").remove(files);
    if (error)
      return refresh({
        error: `Solicitud revisada, pero no se pudieron borrar los documentos: ${error.message}`,
        at: Date.now(),
      });
  }
  return refresh(done(r, "Solicitud revisada. Los documentos se eliminaron."));
}
export async function saveCategory(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_save_category", {
        p_id: int(f, "id"),
        p_name: str(f, "name"),
        p_slug: str(f, "slug") || slugify(str(f, "name")),
        p_description: str(f, "description"),
        p_icon: str(f, "icon"),
        p_sort: int(f, "sort") ?? 100,
        p_active: f.get("active") === "on",
      }),
      "Categoría guardada.",
    ),
  );
}
export async function saveCity(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_save_city", {
        p_id: int(f, "id"),
        p_region_id: int(f, "region_id"),
        p_name: str(f, "name"),
        p_slug: slugify(str(f, "name")),
        p_lat: num(f, "lat"),
        p_lng: num(f, "lng"),
        p_active: str(f, "active") === "1",
      }),
      "Comuna guardada.",
    ),
  );
}
export async function saveSettings(_: State, f: FormData): Promise<State> {
  const pct = Number(str(f, "commission").replace(",", "."));
  if (!Number.isFinite(pct))
    return {
      error: "Escribe la comisión como número, por ejemplo 10 o 7,5.",
      at: Date.now(),
    };
  return refresh(
    done(
      await call("admin_update_settings", {
        p_commission_bps: Math.round(pct * 100),
        p_featured_price: int(f, "featured_price"),
        p_featured_days: int(f, "featured_days"),
      }),
      "Ajustes guardados.",
    ),
  );
}
export async function savePlan(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_save_plan", {
        p_id: int(f, "id"),
        p_name: str(f, "name"),
        p_price: int(f, "price"),
        p_days: int(f, "days"),
        p_active: f.get("active") === "on",
      }),
      "Plan guardado.",
    ),
  );
}
export async function grantPremium(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_grant_premium", {
        p_user_id: str(f, "user_id"),
        p_days: int(f, "days") ?? 0,
      }),
      "Plan actualizado.",
    ),
  );
}
export async function featureTask(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_feature_task", {
        p_task_id: str(f, "id"),
        p_days: int(f, "days") ?? 0,
      }),
      "Destacado actualizado.",
    ),
  );
}
export async function saveTerm(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_save_term", {
        p_term: str(f, "term"),
        p_action: str(f, "action"),
        p_reason: str(f, "reason"),
      }),
      "Término guardado.",
    ),
  );
}
export async function deleteTerm(_: State, f: FormData) {
  return refresh(
    done(
      await call("admin_delete_term", { p_id: int(f, "id") }),
      "Término eliminado.",
    ),
  );
}
