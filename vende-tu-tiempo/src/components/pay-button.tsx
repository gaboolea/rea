"use client";
import { LoaderCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Notice } from "./form";

/** Inicia un pago en la pasarela. Nunca activa el beneficio: eso lo hace el webhook verificado. */
export function PayButton({
  payload,
  children,
  className = "btn btn-primary",
}: {
  payload:
    | { kind: "featured"; taskId: string }
    | { kind: "premium"; planId: number };
  children: ReactNode;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={busy}
        className={className}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const r = await fetch("/api/payments/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            const d = (await r.json()) as { url?: string; error?: string };
            if (d.url) {
              window.location.assign(d.url);
              return;
            }
            setError(d.error ?? "No pudimos iniciar el pago.");
          } catch {
            setError("No pudimos iniciar el pago. Revisa tu conexión.");
          }
          setBusy(false);
        }}
      >
        {busy && (
          <LoaderCircle size={18} className="animate-spin" aria-hidden />
        )}
        {children}
      </button>
      {error && <Notice kind="error">{error}</Notice>}
    </div>
  );
}
