import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin-nav";
import { requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false },
};
export default async function Layout({ children }: { children: ReactNode }) {
  // Para quien no es administrador, esta sección no existe. Los datos, además, los protege la base.
  if (!(await requireViewer("/admin")).status.is_admin) notFound();
  return (
    <div className="wrap grid items-start gap-6 pt-6 lg:grid-cols-[13rem_1fr] lg:gap-10">
      <AdminNav />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
