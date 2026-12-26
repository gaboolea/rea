import "server-only";
import { site } from "../site";
import type { PaymentProvider } from "./index";
import { verifySignature } from "./signature";

const API = "https://api.mercadopago.com";
const headers = () => ({
  Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
  "Content-Type": "application/json",
});
export class InvalidSignature extends Error {}

/** Checkout Pro: https://www.mercadopago.cl/developers/es/docs/checkout-pro */
export const mercadoPago: PaymentProvider = {
  id: "mercadopago",
  async createCheckout(c) {
    const back = `${site.url}${c.returnPath}?pago=1`;
    const r = await fetch(`${API}/checkout/preferences`, {
      method: "POST",
      headers: { ...headers(), "X-Idempotency-Key": c.transactionId },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        items: [
          {
            id: c.transactionId,
            title: c.description,
            quantity: 1,
            unit_price: c.amount,
            currency_id: "CLP",
          },
        ],
        payer: { email: c.email },
        external_reference: c.transactionId,
        back_urls: {
          success: back,
          pending: back,
          failure: `${site.url}${c.returnPath}`,
        },
        auto_return: "approved",
        notification_url: `${site.url}/api/payments/webhook`,
        statement_descriptor: "VENDETUTIEMPO",
      }),
    });
    if (!r.ok) throw new Error(`Mercado Pago respondió ${r.status}`);
    return ((await r.json()) as { init_point: string }).init_point;
  },
  async readWebhook(req) {
    const url = new URL(req.url);
    const id = url.searchParams.get("data.id");
    if (
      !verifySignature(
        req.headers.get("x-signature"),
        req.headers.get("x-request-id"),
        id,
        process.env.MERCADOPAGO_WEBHOOK_SECRET!,
      )
    )
      throw new InvalidSignature();
    if (url.searchParams.get("type") !== "payment" || !id || !/^\d+$/.test(id))
      return null;
    // El aviso solo trae un id. El estado y el monto se consultan siempre a la API.
    const r = await fetch(`${API}/v1/payments/${id}`, {
      headers: headers(),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) throw new Error(`Mercado Pago respondió ${r.status}`);
    const p = (await r.json()) as {
      status: string;
      external_reference: string | null;
      transaction_amount: number;
      currency_id: string;
    };
    if (!p.external_reference || p.currency_id !== "CLP") return null;
    const status =
      p.status === "approved"
        ? "paid"
        : p.status === "refunded" || p.status === "charged_back"
          ? "refunded"
          : p.status === "rejected" || p.status === "cancelled"
            ? "failed"
            : "pending";
    return {
      transactionId: p.external_reference,
      paymentId: id,
      status,
      amount: Math.round(p.transaction_amount),
    };
  },
};
