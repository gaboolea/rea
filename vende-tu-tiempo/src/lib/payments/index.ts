import "server-only";
import { mercadoPago } from "./mercadopago";

export type Checkout = {
  transactionId: string;
  amount: number;
  description: string;
  email: string;
  returnPath: string;
};
export type PaymentUpdate = {
  transactionId: string;
  paymentId: string;
  status: "paid" | "failed" | "refunded" | "pending";
  amount: number;
};
/** Contrato para cualquier pasarela. Para cambiar de proveedor basta con otra implementación. */
export interface PaymentProvider {
  id: string;
  createCheckout(c: Checkout): Promise<string>;
  /** Devuelve null si el aviso no corresponde a un pago; lanza `InvalidSignature` si no es auténtico. */
  readWebhook(req: Request): Promise<PaymentUpdate | null>;
}
export const provider: PaymentProvider = mercadoPago;
/** Sin las tres credenciales no se ofrece ningún cobro en la interfaz ni en la API. */
export const paymentsEnabled = !!(
  process.env.MERCADOPAGO_ACCESS_TOKEN &&
  process.env.MERCADOPAGO_WEBHOOK_SECRET &&
  process.env.SUPABASE_SECRET_KEY
);
