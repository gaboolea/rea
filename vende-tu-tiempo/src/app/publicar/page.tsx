import type { Metadata } from "next";
import { TaskForm } from "@/components/task-form";
import { PageHead } from "@/components/ui";
import { today } from "@/lib/format";
import { getCategories, getCities, requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Publicar una tarea" };
export default async function Page({ searchParams }: PageProps<"/publicar">) {
  const { titulo } = await searchParams;
  const v = await requireViewer("/publicar");
  const [cities, categories] = await Promise.all([
    getCities(),
    getCategories(),
  ]);
  const home = cities.find((c) => c.id === v.profile.city_id);
  return (
    <div className="wrap max-w-3xl pt-9">
      <PageHead title="Publica tu tarea">
        Es gratis. Mientras más clara sea, mejores propuestas recibirás.
      </PageHead>
      <TaskForm
        initial={{
          title: typeof titulo === "string" ? titulo.slice(0, 90) : "",
          city_id: home?.id,
        }}
        cities={cities}
        categories={categories}
        userId={v.id}
        today={today()}
      />
    </div>
  );
}
