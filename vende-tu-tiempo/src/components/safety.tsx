"use client";
import { Ban, Flag, Star } from "lucide-react";
import { useState } from "react";
import { setBlock, submitReport, submitReview } from "@/actions/marketplace";
import { reportReasons } from "@/lib/format";
import { ActionForm, ConfirmAction, Field, Submit } from "./form";

export function ReportButton({
  taskId,
  userId,
  what,
}: {
  taskId?: string;
  userId?: string;
  what: string;
}) {
  return (
    <ConfirmAction
      action={submitReport}
      fields={{ task_id: taskId ?? "", user_id: userId ?? "" }}
      triggerClass="btn btn-ghost btn-sm"
      trigger={
        <>
          <Flag size={16} aria-hidden /> Denunciar
        </>
      }
      title={`Denunciar ${what}`}
      body="Tu denuncia es confidencial. Si hay peligro inmediato, llama a Carabineros al 133."
      confirm="Enviar denuncia"
    >
      <Field label="Motivo">
        <select name="reason" required defaultValue="" className="field">
          <option value="" disabled>
            Elige uno
          </option>
          {Object.entries(reportReasons).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Cuéntanos qué pasó (opcional)">
        <textarea name="details" maxLength={1500} rows={4} className="field" />
      </Field>
    </ConfirmAction>
  );
}
export function BlockButton({
  userId,
  name,
  blocked,
}: {
  userId: string;
  name: string;
  blocked: boolean;
}) {
  return (
    <ConfirmAction
      action={setBlock}
      fields={{ user_id: userId, blocked: blocked ? "0" : "1" }}
      triggerClass="btn btn-ghost btn-sm"
      trigger={
        <>
          <Ban size={16} aria-hidden /> {blocked ? "Desbloquear" : "Bloquear"}
        </>
      }
      title={blocked ? `¿Desbloquear a ${name}?` : `¿Bloquear a ${name}?`}
      body={
        blocked
          ? "Podrán volver a escribirse y a postular a sus tareas."
          : "No podrán escribirse, ver las tareas del otro ni postular. No le avisaremos."
      }
      confirm={blocked ? "Desbloquear" : "Bloquear"}
      danger={!blocked}
    />
  );
}

export function ReviewForm({ taskId, name }: { taskId: string; name: string }) {
  const [v, setV] = useState(0);
  const words = ["", "Mala", "Regular", "Bien", "Muy bien", "Excelente"];
  return (
    <ActionForm action={submitReview} className="space-y-4">
      <input type="hidden" name="task_id" value={taskId} />
      <fieldset>
        <legend className="font-semibold">
          ¿Cómo fue tu experiencia con {name}?
        </legend>
        <div className="mt-2 flex items-center">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="p-1 has-focus-visible:rounded-lg has-focus-visible:outline-3 has-focus-visible:outline-green"
            >
              <input
                type="radio"
                name="rating"
                value={n}
                required
                checked={v === n}
                onChange={() => setV(n)}
                className="sr-only"
              />
              <span className="sr-only">
                {n} {n === 1 ? "estrella" : "estrellas"}
              </span>
              <Star
                size={32}
                aria-hidden
                className={n <= v ? "fill-sun text-sun" : "text-[#8fa3a9]"}
              />
            </label>
          ))}
          <span className="ml-2 text-muted">{words[v]}</span>
        </div>
      </fieldset>
      <Field label="Tu opinión (opcional)" hint="Será pública en su perfil.">
        <textarea name="comment" maxLength={1000} rows={3} className="field" />
      </Field>
      <Submit>Publicar opinión</Submit>
    </ActionForm>
  );
}
