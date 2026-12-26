import { saveCategory } from "@/actions/admin";
import { ActionForm, Field, Submit } from "@/components/form";
import { CategoryIcon, iconNames, PageHead } from "@/components/ui";
import type { Database } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
type C = Database["public"]["Tables"]["categories"]["Row"];
function Form({ c }: { c?: C }) {
  return (
    <ActionForm
      action={saveCategory}
      className="grid gap-4 p-5 sm:grid-cols-2"
      resetOnOk={!c}
    >
      <input type="hidden" name="id" value={c?.id ?? ""} />
      <Field label="Nombre">
        <input
          name="name"
          required
          minLength={3}
          maxLength={60}
          defaultValue={c?.name}
          className="field"
        />
      </Field>
      <Field
        label="Dirección web"
        hint={
          c
            ? "Cambiarla rompe los enlaces ya compartidos."
            : "Déjala vacía para generarla."
        }
      >
        <input
          name="slug"
          pattern="[a-z0-9\-]+"
          defaultValue={c?.slug}
          className="field"
        />
      </Field>
      <Field label="Descripción">
        <input
          name="description"
          maxLength={200}
          defaultValue={c?.description}
          className="field"
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Icono">
          <select
            name="icon"
            defaultValue={c?.icon ?? "shapes"}
            className="field"
          >
            {iconNames.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </Field>
        <Field label="Orden">
          <input
            name="sort"
            type="number"
            min={0}
            max={9999}
            defaultValue={c?.sort ?? 200}
            className="field"
          />
        </Field>
      </div>
      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          name="active"
          defaultChecked={c?.is_active ?? true}
          className="size-5"
        />{" "}
        Activa
      </label>
      <div className="sm:text-right">
        <Submit>{c ? "Guardar" : "Crear categoría"}</Submit>
      </div>
    </ActionForm>
  );
}
export default async function Page() {
  const { data } = await (
    await createClient()
  )
    .from("categories")
    .select("*")
    .order("sort");
  return (
    <>
      <PageHead title="Categorías">
        Al desactivar una categoría no se borran sus tareas: solo deja de
        ofrecerse para publicar y filtrar.
      </PageHead>
      <div className="panel divide-y divide-line">
        {data?.map((c) => (
          <details key={c.id}>
            <summary className="flex items-center gap-3 px-5 py-3.5 hover:bg-ground">
              <CategoryIcon name={c.icon} className="text-green" />
              <b className="flex-1">{c.name}</b>
              {!c.is_active && (
                <span className="tag bg-[#e8eef0] text-muted">Inactiva</span>
              )}
              <span className="text-sm text-green">Editar</span>
            </summary>
            <Form c={c} />
          </details>
        ))}
      </div>
      <section className="panel mt-6">
        <h2 className="px-5 pt-5 text-xl">Nueva categoría</h2>
        <Form />
      </section>
    </>
  );
}
