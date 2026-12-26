import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TaskForm } from "@/components/task-form";
import { PageHead } from "@/components/ui";
import { publicUrl, today, uuidRe } from "@/lib/format";
import {
  createClient,
  getCategories,
  getCities,
  requireViewer,
} from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Editar tarea" };
export default async function Page({
  params,
}: PageProps<"/tareas/[id]/editar">) {
  const { id } = await params;
  if (!uuidRe.test(id)) notFound();
  const v = await requireViewer(`/tareas/${id}/editar`);
  const db = await createClient();
  const [{ data: t }, { data: p }, { data: photos }, cities, categories] =
    await Promise.all([
      db
        .from("tasks")
        .select("*")
        .eq("id", id)
        .eq("client_id", v.id)
        .maybeSingle(),
      db.from("task_private").select("*").eq("task_id", id).maybeSingle(),
      db.from("task_photos").select("path").eq("task_id", id).order("position"),
      getCities(),
      getCategories(),
    ]);
  if (!t) notFound();
  if (!["open", "paused", "in_review"].includes(t.status))
    redirect(`/tareas/${id}`);
  return (
    <div className="wrap max-w-3xl pt-9">
      <PageHead title="Editar tarea" />
      <TaskForm
        cities={cities}
        categories={categories}
        userId={v.id}
        today={today()}
        initial={{
          ...t,
          address: p?.address,
          pos: p?.lat != null && p.lng != null ? [p.lat, p.lng] : null,
          home: t.involves_home_access,
          transport: t.involves_people_transport,
          money: t.involves_money,
          photos: (photos ?? []).map((x) => ({
            path: x.path,
            preview: publicUrl("task-photos", x.path),
          })),
        }}
      />
    </div>
  );
}
