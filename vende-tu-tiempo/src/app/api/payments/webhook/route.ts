import { paymentsEnabled, provider } from "@/lib/payments";
import { InvalidSignature } from "@/lib/payments/mercadopago";
import { uuidRe } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/server";

/** Único punto que puede activar un beneficio pagado. Responde 5xx ante fallos para que la pasarela reintente. */
export async function POST(req: Request) {
  if (!paymentsEnabled) return new Response(null, { status: 503 });
  try {
    const u = await provider.readWebhook(req);
    if (!u || u.status === "pending" || !uuidRe.test(u.transactionId))
      return new Response(null, { status: 200 });
    const { data, error } = await createAdminClient().rpc("apply_payment", {
      p_transaction_id: u.transactionId,
      p_provider: provider.id,
      p_payment_id: u.paymentId,
      p_status: u.status,
      p_amount: u.amount,
    });
    if (error) throw error;
    if (data === "amount_mismatch" || data === "unknown")
      console.error("webhook:", data, u.paymentId);
    return new Response(null, { status: 200 });
  } catch (e) {
    if (e instanceof InvalidSignature)
      return new Response(null, { status: 401 });
    console.error("webhook:", e);
    return new Response(null, { status: 500 });
  }
}
