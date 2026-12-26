"use client";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";
import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useId,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import type { State } from "@/lib/action";

export type Action = (s: State, f: FormData) => Promise<State>;
const Pending = createContext(false);

export function Notice({
  kind,
  children,
}: {
  kind: "error" | "ok";
  children: ReactNode;
}) {
  const Icon = kind === "error" ? CircleAlert : CircleCheck;
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rise flex gap-2.5 rounded-xl px-4 py-3 text-[0.95rem] ${kind === "error" ? "bg-danger-soft text-danger" : "bg-mint-soft text-green-dark"}`}
    >
      <Icon size={20} className="mt-0.5 shrink-0" aria-hidden />{" "}
      <span>{children}</span>
    </p>
  );
}

/** Envía sin que React vacíe los campos cuando el servidor responde con un error. */
export function ActionForm({
  action,
  children,
  className,
  resetOnOk,
  onOk,
  replaceOnOk,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnOk?: boolean;
  onOk?: () => void;
  replaceOnOk?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, {} as State);
  const ref = useRef<HTMLFormElement>(null);
  const cb = useRef(onOk);
  useEffect(() => {
    cb.current = onOk;
  });
  useEffect(() => {
    if (!state.ok) return;
    if (resetOnOk) ref.current?.reset();
    cb.current?.();
  }, [state, resetOnOk]);
  if (replaceOnOk && state.ok) return <Notice kind="ok">{state.ok}</Notice>;
  return (
    <form
      ref={ref}
      action={dispatch}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const data = new FormData(
          e.currentTarget,
          (e.nativeEvent as SubmitEvent).submitter,
        );
        startTransition(() => dispatch(data));
      }}
    >
      <Pending value={pending}>{children}</Pending>
      {state.error && <Notice kind="error">{state.error}</Notice>}
      {state.ok && <Notice kind="ok">{state.ok}</Notice>}
    </form>
  );
}

export function Submit({
  children,
  className = "btn btn-primary",
  ...rest
}: ComponentProps<"button">) {
  const pending = useContext(Pending);
  return (
    <button
      type="submit"
      {...rest}
      className={className}
      disabled={pending || rest.disabled}
      aria-busy={pending}
    >
      {pending && (
        <LoaderCircle size={18} className="animate-spin" aria-hidden />
      )}{" "}
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

/** Botón que pide confirmación (y opcionalmente un motivo) antes de ejecutar. */
export function ConfirmAction({
  action,
  fields,
  trigger,
  triggerClass = "btn btn-outline",
  title,
  body,
  confirm,
  danger,
  children,
}: {
  action: Action;
  fields: Record<string, string>;
  trigger: ReactNode;
  triggerClass?: string;
  title: string;
  body?: string;
  confirm: string;
  danger?: boolean;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className={triggerClass}
        onClick={() => ref.current?.showModal()}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={id}
        className="w-[min(28rem,calc(100vw-2rem))] rounded-[var(--radius-card)] bg-white p-6 text-left text-ink shadow-lift"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <h2 id={id} className="text-xl whitespace-normal">
          {title}
        </h2>
        {body && (
          <p className="mt-2 text-base font-normal whitespace-normal text-muted">
            {body}
          </p>
        )}
        <ActionForm
          action={action}
          className="mt-5 space-y-4"
          onOk={() => ref.current?.close()}
        >
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          {children}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => ref.current?.close()}
            >
              Volver
            </button>
            <Submit className={`btn ${danger ? "btn-danger" : "btn-primary"}`}>
              {confirm}
            </Submit>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}

export function MoneyInput({
  name,
  defaultValue,
  placeholder,
  required,
  readOnly,
  id,
}: {
  name: string;
  defaultValue?: number | null;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  id?: string;
}) {
  const fmt = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 9);
    return d ? Number(d).toLocaleString("es-CL") : "";
  };
  return (
    <span className="relative block">
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
      >
        $
      </span>
      <input
        id={id}
        name={name}
        inputMode="numeric"
        autoComplete="off"
        required={required}
        readOnly={readOnly}
        placeholder={placeholder}
        defaultValue={defaultValue ? fmt(String(defaultValue)) : ""}
        onChange={(e) => {
          e.target.value = fmt(e.target.value);
        }}
        className="field num pl-7 read-only:bg-ground"
      />
    </span>
  );
}
