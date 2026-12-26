import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";

export const createClient = cache(async () => {
  const store = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (items) => {
          try {
            for (const { name, value, options } of items)
              store.set(name, value, options);
          } catch {
            // Los Server Components no pueden escribir cookies; de eso se encarga proxy.ts.
          }
        },
      },
    },
  );
});

/** Cliente con privilegios totales: solo para registrar pagos desde rutas de servidor. */
export const createAdminClient = () =>
  createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } },
  );

type Status = {
  is_admin: boolean;
  suspended_reason: string | null;
  unread_notifications: number;
  unread_messages: number;
};

export const getViewer = cache(async () => {
  const db = await createClient();
  const { data } = await db.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const [{ data: profile }, { data: status }] = await Promise.all([
    db
      .from("profiles")
      .select("*, profile_services(category_id)")
      .eq("id", id)
      .maybeSingle(),
    db.rpc("my_status"),
  ]);
  if (!profile || profile.deleted_at) return null;
  return {
    id,
    email: String(data.claims.email ?? ""),
    profile,
    status: status as unknown as Status,
    premium: isPremium(profile.premium_until),
  };
});

export async function requireViewer(next: string) {
  return (
    (await getViewer()) ??
    redirect(`/ingresar?next=${encodeURIComponent(next)}`)
  );
}

export const isPremium = (until: string | null) =>
  !!until && new Date(until) > new Date();

export const getCategories = cache(
  async () =>
    (
      await (
        await createClient()
      )
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("sort")
    ).data ?? [],
);
export const getCities = cache(
  async () =>
    (
      await (
        await createClient()
      )
        .from("cities")
        .select("*")
        .eq("is_active", true)
        .order("id")
    ).data ?? [],
);
export const getSettings = cache(
  async () =>
    (
      await (
        await createClient()
      )
        .from("platform_settings")
        .select("*")
        .single()
    ).data ?? { commission_bps: 1000, featured_price: 2990, featured_days: 7 },
);
