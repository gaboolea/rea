import { savePlan, saveSettings } from "@/actions/admin";
import { ActionForm, Field, MoneyInput, Submit } from "@/components/form";
import { PageHead } from "@/components/ui";
import type { Database } from "@/lib/database.types";
import { paymentsEnabled } from "@/lib/payments";
import { createClient, getSettings } from "@/lib/supabase/server";
type Plan = Database["public"]["Tables"]["premium_plans"]["Row"];
function PlanForm({ p }: { p?: Plan }) {
  return (
    <ActionForm
      action={savePlan}
      resetOnOk={!p}
      className="grid items-end gap-4 border-t border-line p-5 sm:grid-cols-[1.5fr_1fr_1fr_auto]"
    >
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <Field label="Nombre">
        <input
          name="name"
          required
          minLength={3}
          maxLength={60}
          defaultValue={p?.name}
          className="field"
        />
      </Field>
      <Field label="Precio">
        <MoneyInput name="price" required defaultValue={p?.price} />
      </Field>
      <Field label="Días">
        <input
          name="days"
          type="number"
          min={1}
          max={400}
          required
          defaultValue={p?.duration_days ?? 30}
          className="field"
        />
      </Field>
      <label className="flex h-11 items-center gap-2">
        <input
          type="checkbox"
          name="active"
          defaultChecked={p?.is_active ?? true}
          className="size-5"
        />{" "}
        A la venta
      </label>
      <Submit className="btn btn-outline sm:col-start-1 sm:justify-self-start">
        {p ? "Guardar plan" : "Crear plan"}
      </Submit>
    </ActionForm>
  );
}
export default async function Page() {
  const s = await getSettings();
  const { data: plans } = await (
    await createClient()
  )
    .from("premium_plans")
    .select("*")
    .order("id");
  return (
    <>
      <PageHead title="Comisión y planes" />
      <p
        className={`mb-5 rounded-xl px-4 py-3 ${paymentsEnabled ? "bg-mint-soft text-green-dark" : "bg-sun-soft text-sun-ink"}`}
      >
        {paymentsEnabled
          ? "Mercado Pago está configurado para destacados y Premium. La comisión por trabajo se registra, pero aún no se descuenta automáticamente."
          : "Mercado Pago no está configurado: nadie puede pagar todavía y las comisiones solo se registran."}
      </p>
      <section className="panel p-5">
        <h2 className="mb-4 text-xl">Comisión y destacados</h2>
        <ActionForm action={saveSettings} className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Comisión por trabajo (%)"
            hint="Rige para contrataciones nuevas."
          >
            <input
              name="commission"
              required
              inputMode="decimal"
              defaultValue={String(s.commission_bps / 100).replace(".", ",")}
              className="field num"
            />
          </Field>
          <Field label="Precio del destacado">
            <MoneyInput
              name="featured_price"
              required
              defaultValue={s.featured_price}
            />
          </Field>
          <Field label="Duración del destacado (días)">
            <input
              name="featured_days"
              type="number"
              min={1}
              max={90}
              required
              defaultValue={s.featured_days}
              className="field"
            />
          </Field>
          <Submit className="btn btn-primary sm:justify-self-start">
            Guardar ajustes
          </Submit>
        </ActionForm>
      </section>
      <section className="panel mt-6">
        <h2 className="p-5 text-xl">Planes Premium</h2>
        {plans?.map((p) => (
          <PlanForm key={p.id} p={p} />
        ))}
        <h3 className="border-t border-line px-5 pt-5 text-lg">Plan nuevo</h3>
        <div className="[&>form]:border-0">
          <PlanForm />
        </div>
      </section>
    </>
  );
}
