import type { Metadata } from "next";
import { ConversationList } from "@/components/conversation-list";
import { PageHead } from "@/components/ui";
import { requireViewer } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Mensajes" };
export default async function Page() {
  await requireViewer("/mensajes");
  return (
    <div className="wrap max-w-3xl pt-9">
      <PageHead title="Mensajes" />
      <ConversationList />
    </div>
  );
}
