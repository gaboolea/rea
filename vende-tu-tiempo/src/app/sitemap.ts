import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { createClient, getCategories } from "@/lib/supabase/server";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await createClient();
  const [cats, tasks] = await Promise.all([
    getCategories(),
    db.rpc("search_tasks", { p_limit: 200 }),
  ]);
  return [
    ...[
      "",
      "/explorar",
      "/trabajadores",
      "/premium",
      "/seguridad",
      "/terminos",
      "/privacidad",
    ].map((p) => ({ url: site.url + p })),
    ...cats.map((c) => ({ url: `${site.url}/categoria/${c.slug}` })),
    ...(tasks.data ?? []).map((t) => ({ url: `${site.url}/tareas/${t.id}` })),
  ];
}
