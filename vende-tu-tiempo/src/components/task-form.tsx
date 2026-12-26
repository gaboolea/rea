"use client";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { saveTask } from "@/actions/marketplace";
import { ActionForm, Field, MoneyInput, Submit } from "./form";
import { LocationPicker } from "./map";
import { PhotoUploader } from "./photo-uploader";

export type TaskInitial = {
  id?: string;
  title?: string;
  description?: string;
  category_id?: number;
  city_id?: number;
  sector?: string;
  address?: string;
  pos?: [number, number] | null;
  needed_on?: string;
  budget?: number;
  pricing?: "fixed" | "open";
  modality?: "onsite" | "remote";
  home?: boolean;
  transport?: boolean;
  money?: boolean;
  photos?: { path: string; preview: string }[];
};
const risks = [
  [
    "home_access",
    "home",
    "La persona entrará a mi casa",
    "Procura estar presente, guarda objetos de valor y revisa el perfil y la verificación antes de contratar.",
  ],
  [
    "people_transport",
    "transport",
    "Hay que trasladar personas",
    "El transporte pagado de personas exige licencia profesional, vehículo autorizado y seguros vigentes. Pide los documentos antes de aceptar.",
  ],
  [
    "money",
    "money",
    "Hay que manejar dinero o pagar algo",
    "Nunca entregues claves ni tarjetas. Acuerden montos por el chat y pide siempre la boleta.",
  ],
] as const;

function Choice({
  name,
  value,
  checked,
  onChange,
  title,
  text,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  text: string;
}) {
  return (
    <label className="flex flex-1 gap-3 rounded-xl border border-[#a9bcc0] bg-white p-4 has-checked:border-green has-checked:bg-mint-soft has-focus-visible:outline-3 has-focus-visible:outline-green">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4.5 shrink-0"
      />
      <span>
        <b>{title}</b>
        <span className="block text-sm text-muted">{text}</span>
      </span>
    </label>
  );
}

export function TaskForm({
  initial,
  cities,
  categories,
  userId,
  today,
}: {
  initial: TaskInitial;
  cities: { id: number; name: string; lat: number; lng: number }[];
  categories: { id: number; name: string }[];
  userId: string;
  today: string;
}) {
  const [modality, setModality] = useState(initial.modality ?? "onsite");
  const [pricing, setPricing] = useState(initial.pricing ?? "open");
  const [cityId, setCity] = useState(initial.city_id ?? cities[0]?.id);
  const [flags, setFlags] = useState<Record<string, boolean>>({
    home_access: !!initial.home,
    people_transport: !!initial.transport,
    money: !!initial.money,
  });
  const city = cities.find((c) => c.id === cityId) ?? cities[0];
  const section = "panel space-y-5 p-5 sm:p-7";
  return (
    <ActionForm action={saveTask} className="space-y-5">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <section className={section}>
        <h2 className="text-xl">La tarea</h2>
        <Field label="Título">
          <input
            name="title"
            required
            minLength={8}
            maxLength={90}
            defaultValue={initial.title}
            placeholder="Ej.: Pasear a mi perro el sábado en la mañana"
            className="field"
          />
        </Field>
        <Field
          label="Descripción"
          hint="Explica qué hay que hacer, cuánto demora y qué materiales hay. No escribas tu dirección ni teléfono aquí: este texto es público."
        >
          <textarea
            name="description"
            required
            minLength={20}
            maxLength={3000}
            defaultValue={initial.description}
            rows={5}
            className="field"
          />
        </Field>
        <Field label="Categoría">
          <select
            name="category_id"
            required
            defaultValue={initial.category_id ?? ""}
            className="field"
          >
            <option value="" disabled>
              Elige una
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <p className="mb-1.5 font-semibold">Fotografías (opcional)</p>
          <PhotoUploader
            bucket="task-photos"
            name="photos"
            userId={userId}
            max={5}
            initial={initial.photos}
            label="Agregar"
          />
          <p className="mt-2 text-sm text-muted">
            Hasta 5. Evita que se vean personas, patentes o el número de tu
            casa.
          </p>
        </div>
      </section>

      <section className={section}>
        <h2 className="text-xl">Dónde y cuándo</h2>
        <fieldset>
          <legend className="mb-1.5 font-semibold">Modalidad</legend>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Choice
              name="modality"
              value="onsite"
              checked={modality === "onsite"}
              onChange={() => setModality("onsite")}
              title="Presencial"
              text="En un lugar de tu comuna"
            />
            <Choice
              name="modality"
              value="remote"
              checked={modality === "remote"}
              onChange={() => setModality("remote")}
              title="A distancia"
              text="Por internet o teléfono"
            />
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Comuna">
            <select
              name="city_id"
              value={cityId}
              onChange={(e) => setCity(Number(e.target.value))}
              className="field"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Fecha en que lo necesitas">
            <input
              type="date"
              name="needed_on"
              required
              min={today}
              defaultValue={initial.needed_on}
              className="field"
            />
          </Field>
        </div>
        {modality === "onsite" && (
          <>
            <Field
              label="Sector o barrio"
              hint="Público. Ej.: Centro, Costanera, camino a Pucón."
            >
              <input
                name="sector"
                maxLength={80}
                defaultValue={initial.sector}
                className="field"
              />
            </Field>
            <Field
              label="Dirección exacta"
              hint="Privada. Solo la verá la persona que contrates."
            >
              <input
                name="address"
                required
                minLength={5}
                maxLength={200}
                defaultValue={initial.address}
                autoComplete="street-address"
                className="field"
              />
            </Field>
            <div>
              <p className="mb-1.5 font-semibold">Punto en el mapa</p>
              {city && (
                <LocationPicker
                  key={city.id}
                  center={[city.lat, city.lng]}
                  initial={
                    city.id === initial.city_id ? (initial.pos ?? null) : null
                  }
                />
              )}
              <p className="mt-2 text-sm text-muted">
                En público mostramos una zona desplazada, nunca este punto.
              </p>
            </div>
          </>
        )}
      </section>

      <section className={section}>
        <h2 className="text-xl">Presupuesto</h2>
        <fieldset>
          <legend className="sr-only">Tipo de precio</legend>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Choice
              name="pricing"
              value="open"
              checked={pricing === "open"}
              onChange={() => setPricing("open")}
              title="Recibir propuestas"
              text="Cada persona ofrece su precio"
            />
            <Choice
              name="pricing"
              value="fixed"
              checked={pricing === "fixed"}
              onChange={() => setPricing("fixed")}
              title="Precio fijo"
              text="Pagas exactamente este monto"
            />
          </div>
        </fieldset>
        <Field
          label={pricing === "fixed" ? "Precio fijo" : "Presupuesto estimado"}
          hint="Pesos chilenos. Mínimo $1.000."
        >
          <MoneyInput
            name="budget"
            required
            defaultValue={initial.budget}
            placeholder="15.000"
          />
        </Field>
      </section>

      <section className={section}>
        <h2 className="text-xl">Seguridad</h2>
        <div className="space-y-3">
          {risks.map(([k, , label, warn]) => (
            <div key={k}>
              <label className="flex gap-3 py-1">
                <input
                  type="checkbox"
                  name={k}
                  checked={flags[k]}
                  onChange={(e) =>
                    setFlags({ ...flags, [k]: e.target.checked })
                  }
                  className="mt-0.5 size-5 shrink-0"
                />
                <span className="font-medium">{label}</span>
              </label>
              {flags[k] && (
                <p className="rise mt-1 ml-8 flex gap-2 rounded-xl bg-sun-soft px-4 py-3 text-sm text-sun-ink">
                  <ShieldAlert size={18} className="shrink-0" aria-hidden />{" "}
                  {warn}
                </p>
              )}
            </div>
          ))}
        </div>
        <label className="flex gap-3 border-t border-line pt-5">
          <input
            type="checkbox"
            name="rules"
            required
            defaultChecked={!!initial.id}
            className="mt-1 size-5 shrink-0"
          />
          <span>
            Confirmo que la tarea es legal, no es peligrosa y no requiere una
            autorización que la persona no tenga.{" "}
            <Link href="/seguridad" target="_blank" className="link">
              Ver las reglas
            </Link>
          </span>
        </label>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <Submit className="btn btn-primary px-8">
          {initial.id ? "Guardar cambios" : "Publicar tarea"}
        </Submit>
        {initial.id && (
          <Link href={`/tareas/${initial.id}`} className="btn btn-ghost">
            Descartar cambios
          </Link>
        )}
      </div>
    </ActionForm>
  );
}
