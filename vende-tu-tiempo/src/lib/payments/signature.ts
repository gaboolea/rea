import { createHmac, timingSafeEqual } from "node:crypto";

/** Firma de Mercado Pago: HMAC-SHA256 de `id:…;request-id:…;ts:…;` con la clave secreta del webhook. */
export function verifySignature(
  header: string | null,
  requestId: string | null,
  dataId: string | null,
  secret: string,
) {
  const parts = Object.fromEntries(
    (header ?? "").split(",").map((p) => p.trim().split("=", 2)),
  );
  if (!parts.ts || !/^[0-9a-f]{64}$/.test(parts.v1 ?? "")) return false;
  const manifest = `${dataId ? `id:${dataId.toLowerCase()};` : ""}${requestId ? `request-id:${requestId};` : ""}ts:${parts.ts};`;
  return timingSafeEqual(
    createHmac("sha256", secret).update(manifest).digest(),
    Buffer.from(parts.v1, "hex"),
  );
}
