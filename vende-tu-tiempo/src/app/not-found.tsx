import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap max-w-xl py-24 text-center">
      <h1 className="text-4xl">No encontramos esta página</h1>
      <p className="mt-3 text-muted">
        Puede que la tarea se haya cerrado o que el enlace esté incompleto.
      </p>
      <Link href="/explorar" className="btn btn-primary mt-6">
        Ver tareas disponibles
      </Link>
    </div>
  );
}
