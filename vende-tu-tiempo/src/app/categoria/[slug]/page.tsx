import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Explorer } from "@/components/explorer";
import { CategoryIcon, PageHead } from "@/components/ui";
import { getCategories } from "@/lib/supabase/server";
type P = PageProps<"/categoria/[slug]">;
const find = async (p: P) => {
  const { slug } = await p.params;
  return (await getCategories()).find((c) => c.slug === slug);
};
export async function generateMetadata(p: P): Promise<Metadata> {
  const c = await find(p);
  return { title: c?.name, description: c?.description };
}
export default async function Page(p: P) {
  const c = (await find(p)) ?? notFound();
  return (
    <div className="wrap pt-9">
      <CategoryIcon name={c.icon} size={36} className="mb-3 text-green" />
      <PageHead title={c.name}>{c.description}</PageHead>
      <Explorer
        raw={await p.searchParams}
        base={`/categoria/${c.slug}`}
        categoryId={c.id}
      />
    </div>
  );
}
