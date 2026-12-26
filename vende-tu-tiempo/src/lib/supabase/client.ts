"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { RealtimeChannel } from "@supabase/supabase-js";
import type { Database } from "../database.types";

export const createClient = () =>
  createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );

type Client = ReturnType<typeof createClient>;

/**
 * Abre un canal en vivo con la sesión ya cargada. Si se uniera antes, entraría
 * como anónimo y RLS descartaría todos los eventos. Devuelve la limpieza.
 */
export function subscribe(open: (db: Client) => RealtimeChannel) {
  const db = createClient();
  let channel: RealtimeChannel | undefined;
  let closed = false;
  void (async () => {
    const { data } = await db.auth.getSession();
    if (!data.session || closed) return;
    await db.realtime.setAuth();
    if (!closed) channel = open(db);
  })();
  return () => {
    closed = true;
    if (channel) void db.removeChannel(channel);
  };
}
