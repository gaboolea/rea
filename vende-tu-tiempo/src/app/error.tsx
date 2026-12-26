"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="wrap max-w-xl py-24 text-center">
      <h1 className="text-4xl">Algo salió mal</h1>
      <p className="mt-3 text-muted">
        No pudimos cargar esta página. Inténtalo de nuevo en unos segundos.
      </p>
      <button onClick={reset} className="btn btn-primary mt-6">
        Intentar otra vez
      </button>
    </div>
  );
}
