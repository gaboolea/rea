import type { ReactNode } from "react";
export function AuthShell({
  title,
  lead,
  children,
  foot,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <div className="wrap max-w-lg pt-10 md:pt-16">
      <h1 className="text-[clamp(1.9rem,5vw,2.5rem)]">{title}</h1>
      {lead && <p className="mt-2 text-muted">{lead}</p>}
      <div className="panel mt-6 p-5 sm:p-7">{children}</div>
      {foot && <div className="mt-5 text-muted">{foot}</div>}
    </div>
  );
}
