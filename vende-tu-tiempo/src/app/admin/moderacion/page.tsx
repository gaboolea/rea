import { deleteTerm, saveTerm } from "@/actions/admin";
import { ActionForm, Field, Submit } from "@/components/form";
import { PageHead } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
export default async function Page() {
  const { data, error } = await (await createClient()).rpc("admin_list_terms");
  if (error) throw new Error(error.message);
  return (
    <>
      <PageHead title="Filtro de palabras">
        Se revisa el título y la descripción de cada publicación, sin distinguir
        tildes ni mayúsculas.
      </PageHead>
      <section className="panel p-5">
        <h2 className="mb-4 text-xl">Agregar término</h2>
        <ActionForm
          action={saveTerm}
          className="grid items-end gap-4 sm:grid-cols-2"
          resetOnOk
        >
          <Field label="Palabra o frase">
            <input
              name="term"
              required
              minLength={3}
              maxLength={60}
              className="field"
            />
          </Field>
          <Field label="Acción">
            <select name="action" className="field">
              <option value="review">Enviar a revisión</option>
              <option value="block">Bloquear</option>
            </select>
          </Field>
          <Field label="Motivo que verá la persona">
            <input
              name="reason"
              required
              minLength={5}
              maxLength={200}
              className="field"
            />
          </Field>
          <Submit>Agregar</Submit>
        </ActionForm>
      </section>
      <ul className="panel mt-6 divide-y divide-line">
        {data.map((t) => (
          <li
            key={t.id}
            className="flex flex-wrap items-center gap-3 px-5 py-3.5"
          >
            <span
              className={`tag ${t.action === "block" ? "bg-danger-soft text-danger" : "bg-sun-soft text-sun-ink"}`}
            >
              {t.action === "block" ? "Bloquea" : "Revisa"}
            </span>
            <div className="min-w-0 flex-1 basis-60">
              <b className="break-words">{t.term}</b>
              <p className="text-sm text-muted">{t.reason}</p>
            </div>
            <ActionForm action={deleteTerm}>
              <input type="hidden" name="id" value={t.id} />
              <Submit
                className="btn btn-ghost btn-sm"
                aria-label={`Eliminar ${t.term}`}
              >
                Eliminar
              </Submit>
            </ActionForm>
          </li>
        ))}
      </ul>
    </>
  );
}
