import { z } from "zod";
import { paymentsEnabled, provider } from "@/lib/payments";
import { createAdminClient, getViewer } from "@/lib/supabase/server";

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("featured"), taskId: z.uuid() }),
  z.object({ kind: z.literal("premium"), planId: z.int().positive() }),
]);

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    origin &&
    new URL(origin).host !==
      (req.headers.get("x-forwarded-host") ?? req.headers.get("host"))
  )
    return Response.json({ error: "Origen no permitido." }, { status: 403 });
  const v = await getViewer();
  if (!v)
    return Response.json(
      { error: "Inicia sesión para continuar." },
      { status: 401 },
    );
  if (!paymentsEnabled)
    return Response.json(
      { error: "Los pagos en línea aún no están disponibles." },
      { status: 503 },
    );
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success)
    return Response.json({ error: "Solicitud no válida." }, { status: 400 });
  const b = body.data;
  const { data, error } = await createAdminClient().rpc(
    "create_payment_intent",
    {
      p_user_id: v.id,
      p_kind: b.kind,
      p_task_id: (b.kind === "featured" ? b.taskId : null) as string,
      p_plan_id: (b.kind === "premium" ? b.planId : null) as number,
    },
  );
  if (error)
    return Response.json(
      {
        error:
          error.code === "P0001"
            ? error.message
            : "No pudimos iniciar el pago.",
      },
      { status: 400 },
    );
  try {
    const url = await provider.createCheckout({
      transactionId: data[0].transaction_id,
      amount: data[0].amount,
      description: data[0].description,
      email: v.email,
      returnPath: b.kind === "featured" ? `/tareas/${b.taskId}` : "/premium",
    });
    return Response.json({ url });
  } catch (e) {
    console.error("checkout:", e);
    return Response.json(
      { error: "La pasarela de pago no respondió. Inténtalo más tarde." },
      { status: 502 },
    );
  }
}
