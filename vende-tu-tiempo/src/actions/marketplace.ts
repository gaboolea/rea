"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { call, done, int, num, type State, str } from "@/lib/action";
import { createClient } from "@/lib/supabase/server";

const refresh = <T extends State>(s: T) => {
  if (!s.error) revalidatePath("/", "layout");
  return s;
};
const fail = (error: string): State => ({ error, at: Date.now() });

export async function saveTask(_: State, f: FormData): Promise<State> {
  if (!str(f, "city_id")) return fail("Elige la comuna.");
  if (!str(f, "category_id")) return fail("Elige una categoría.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str(f, "needed_on")))
    return fail("Elige la fecha en que necesitas ayuda.");
  const remote = f.get("modality") === "remote";
  if (f.get("rules") !== "on")
    return fail("Confirma que la tarea cumple las reglas de la comunidad.");
  const id = str(f, "id") || null;
  const r = await call("save_task", {
    p_id: id,
    p_title: str(f, "title"),
    p_description: str(f, "description"),
    p_category_id: int(f, "category_id"),
    p_city_id: int(f, "city_id"),
    p_sector: str(f, "sector"),
    p_address: str(f, "address"),
    p_lat: remote ? null : num(f, "lat"),
    p_lng: remote ? null : num(f, "lng"),
    p_needed_on: str(f, "needed_on"),
    p_budget: int(f, "budget"),
    p_pricing: f.get("pricing") === "fixed" ? "fixed" : "open",
    p_modality: remote ? "remote" : "onsite",
    p_home_access: f.get("home_access") === "on",
    p_people_transport: f.get("people_transport") === "on",
    p_money: f.get("money") === "on",
    p_photos: f.getAll("photos").map(String).filter(Boolean),
  });
  if (r.error) return fail(r.error);
  revalidatePath("/", "layout");
  redirect(`/tareas/${r.data}${id ? "" : "?publicada=1"}`);
}

export async function setTaskState(_: State, f: FormData): Promise<State> {
  const action = str(f, "action");
  const s = refresh(
    done(
      await call("set_task_state", { p_id: str(f, "id"), p_action: action }),
      action === "pause" ? "Publicación en pausa." : "Publicación activa.",
    ),
  );
  if (!s.error && action === "delete") redirect("/panel?tab=publicadas");
  return s;
}
export async function submitProposal(_: State, f: FormData): Promise<State> {
  return refresh(
    done(
      await call("submit_proposal", {
        p_task_id: str(f, "task_id"),
        p_price: int(f, "price"),
        p_message: str(f, "message"),
        p_availability: str(f, "availability"),
      }),
      "Enviamos tu propuesta. Te avisaremos cuando el cliente responda.",
    ),
  );
}
export async function withdrawProposal(_: State, f: FormData): Promise<State> {
  return refresh(
    done(
      await call("withdraw_proposal", { p_id: str(f, "id") }),
      "Retiraste tu propuesta.",
    ),
  );
}
export async function rejectProposal(_: State, f: FormData): Promise<State> {
  return refresh(
    done(
      await call("reject_proposal", { p_id: str(f, "id") }),
      "Descartaste la propuesta.",
    ),
  );
}
export async function acceptProposal(_: State, f: FormData): Promise<State> {
  return refresh(
    done(
      await call("accept_proposal", { p_id: str(f, "id") }),
      "¡Listo! Ya pueden coordinar por el chat.",
    ),
  );
}
export async function openConversation(_: State, f: FormData): Promise<State> {
  const r = await call("open_conversation", { p_proposal_id: str(f, "id") });
  if (r.error) return fail(r.error);
  redirect(`/mensajes/${r.data}`);
}
export async function jobAction(_: State, f: FormData): Promise<State> {
  const p_task_id = str(f, "id"),
    p_reason = str(f, "reason");
  switch (str(f, "action")) {
    case "deliver":
      return refresh(
        done(
          await call("mark_delivered", { p_task_id }),
          "Avisamos al cliente para que confirme.",
        ),
      );
    case "confirm":
      return refresh(
        done(
          await call("confirm_completion", { p_task_id }),
          "Trabajo completado. Ya puedes dejar tu opinión.",
        ),
      );
    case "reject":
      return refresh(
        done(
          await call("reject_delivery", { p_task_id, p_reason }),
          "Avisamos que falta algo por terminar.",
        ),
      );
    case "release":
      return refresh(
        done(
          await call("release_assignment", { p_task_id, p_reason }),
          "Cancelaste el trabajo.",
        ),
      );
    default:
      return fail("Acción no válida.");
  }
}
export async function submitReview(_: State, f: FormData): Promise<State> {
  return refresh(
    done(
      await call("submit_review", {
        p_task_id: str(f, "task_id"),
        p_rating: int(f, "rating"),
        p_comment: str(f, "comment"),
      }),
      "Gracias por tu opinión.",
    ),
  );
}
export async function submitReport(_: State, f: FormData): Promise<State> {
  return done(
    await call("submit_report", {
      p_task_id: str(f, "task_id") || null,
      p_user_id: str(f, "user_id") || null,
      p_reason: str(f, "reason"),
      p_details: str(f, "details"),
    }),
    "Recibimos tu denuncia. La revisará una persona del equipo.",
  );
}
export async function setBlock(_: State, f: FormData): Promise<State> {
  const blocked = str(f, "blocked") === "1";
  return refresh(
    done(
      await call("set_block", {
        p_user_id: str(f, "user_id"),
        p_blocked: blocked,
      }),
      blocked ? "Bloqueaste a esta persona." : "Desbloqueaste a esta persona.",
    ),
  );
}
export async function markNotificationsRead() {
  await call("mark_notifications_read", {} as never);
  revalidatePath("/", "layout");
}

export async function updateProfile(_: State, f: FormData): Promise<State> {
  const db = await createClient();
  const path = f.getAll("avatar").map(String).filter(Boolean)[0] ?? null;
  const { data } = await db.auth.getClaims();
  const old = data
    ? (
        await db
          .from("profiles")
          .select("avatar_path")
          .eq("id", data.claims.sub)
          .maybeSingle()
      ).data?.avatar_path
    : null;
  const s = done(
    await call("update_profile", {
      p_full_name: str(f, "full_name"),
      p_city_id: int(f, "city_id"),
      p_bio: str(f, "bio"),
      p_services: f.getAll("services").map(Number).filter(Number.isInteger),
      p_avatar_path: path,
    }),
    "Guardamos tu perfil.",
  );
  if (!s.error && old && old !== path)
    await db.storage.from("avatars").remove([old]);
  return refresh(s);
}
export async function submitVerification(
  _: State,
  f: FormData,
): Promise<State> {
  const front = str(f, "front"),
    selfie = str(f, "selfie");
  if (!front || !selfie) return fail("Sube ambas fotografías antes de enviar.");
  if (f.get("consent") !== "on")
    return fail("Necesitamos tu autorización para revisar los documentos.");
  return refresh(
    done(
      await call("submit_verification", { p_front: front, p_selfie: selfie }),
      "Recibimos tu solicitud. Una persona del equipo la revisará.",
    ),
  );
}
export async function deleteAccount(_: State, f: FormData): Promise<State> {
  if (str(f, "confirm").toUpperCase() !== "ELIMINAR")
    return fail("Escribe ELIMINAR para confirmar.");
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const uid = data?.claims.sub;
  if (!uid) return fail("Inicia sesión otra vez.");
  // Rutas primero; los archivos se borran solo si la cuenta se pudo cerrar.
  const files = await Promise.all(
    (["avatars", "verification", "task-photos"] as const).map(
      async (b) =>
        [
          b,
          (
            (await db.storage.from(b).list(uid, { limit: 1000 })).data ?? []
          ).map((x) => `${uid}/${x.name}`),
        ] as const,
    ),
  );
  const r = await call("delete_my_account", {} as never);
  if (r.error) return fail(r.error);
  await Promise.all(
    files
      .filter(([, p]) => p.length)
      .map(async ([b, p]) => {
        const { error } = await db.storage.from(b).remove(p);
        if (error) console.error("deleteAccount storage:", b, error.message);
      }),
  );
  await db.auth.signOut({ scope: "local" });
  redirect("/?cuenta=eliminada");
}
