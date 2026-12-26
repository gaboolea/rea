import { saveCity } from "@/actions/admin";
import { ActionForm, Field, Submit } from "@/components/form";
import { PageHead } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const db = await createClient();
  const [{ data: regions }, { data: cities }] = await Promise.all([
    db.from("regions").select("*").order("name"),
    db.from("cities").select("*").order("name"),
  ]);
  return (
    <>
      <PageHead title="Comunas">
        Activa una comuna para que se pueda publicar y buscar en ella.
      </PageHead>
      <div className="space-y-5">
        {regions?.map((r) => {
          const list = cities?.filter((c) => c.region_id === r.id) ?? [];
          return (
            list.length > 0 && (
              <section key={r.id} className="panel">
                <h2 className="px-5 pt-4 pb-2 text-lg">{r.name}</h2>
                <ul className="divide-y divide-line">
                  {list.map((c) => (
                    <li key={c.id} className="px-5 py-2.5">
                      <ActionForm
                        action={saveCity}
                        className="flex flex-wrap items-center gap-3"
                      >
                        <input type="hidden" name="id" value={c.id} />
                        <input type="hidden" name="name" value={c.name} />
                        <input
                          type="hidden"
                          name="active"
                          value={c.is_active ? "0" : "1"}
                        />
                        <span className="flex-1">{c.name}</span>
                        {c.is_active && (
                          <span className="tag bg-mint-soft text-green-dark">
                            Activa
                          </span>
                        )}
                        <Submit
                          className="btn btn-outline btn-sm"
                          aria-label={`${c.is_active ? "Desactivar" : "Activar"} ${c.name}`}
                        >
                          {c.is_active ? "Desactivar" : "Activar"}
                        </Submit>
                      </ActionForm>
                    </li>
                  ))}
                </ul>
              </section>
            )
          );
        })}
      </div>
      <section className="panel mt-6 p-5">
        <h2 className="mb-4 text-xl">Agregar comuna</h2>
        <ActionForm
          action={saveCity}
          className="grid gap-4 sm:grid-cols-2"
          resetOnOk
        >
          <input type="hidden" name="active" value="1" />
          <Field label="Nombre">
            <input
              name="name"
              required
              minLength={3}
              maxLength={60}
              className="field"
            />
          </Field>
          <Field label="Región">
            <select name="region_id" required className="field">
              {regions?.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Latitud" hint="Ej.: -39.2857">
            <input
              name="lat"
              required
              inputMode="text"
              pattern="-?\d+(\.\d+)?"
              className="field"
            />
          </Field>
          <Field label="Longitud" hint="Ej.: -72.2279">
            <input
              name="lng"
              required
              pattern="-?\d+(\.\d+)?"
              className="field"
            />
          </Field>
          <Submit>Agregar y activar</Submit>
        </ActionForm>
      </section>
    </>
  );
}
