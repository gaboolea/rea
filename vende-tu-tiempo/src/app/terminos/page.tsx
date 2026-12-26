import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { percent } from "@/lib/format";
import { paymentsEnabled } from "@/lib/payments";
import { site } from "@/lib/site";
import { getSettings } from "@/lib/supabase/server";
export const metadata: Metadata = { title: "Términos y condiciones" };
export default async function Page() {
  const s = await getSettings();
  return (
    <article className="wrap prose-legal max-w-3xl pt-9">
      <PageHead title="Términos y condiciones">
        {site.legalName ? `Servicio operado por ${site.legalName}.` : ""} Al
        crear una cuenta aceptas estas condiciones.
      </PageHead>
      <h2>1. Qué hacemos</h2>
      <p>
        {site.name} es una plataforma que pone en contacto a personas que
        necesitan ayuda (“clientes”) con personas que ofrecen su tiempo
        (“trabajadores”). No somos parte del acuerdo entre ellas, no prestamos
        los servicios publicados y no somos empleadores de quienes trabajan a
        través de la plataforma.
      </p>
      <h2>2. Quién puede usarla</h2>
      <p>
        Debes ser mayor de 18 años, usar tu nombre real y mantener una sola
        cuenta. Eres responsable de cuidar tu contraseña y de lo que se haga con
        tu cuenta.
      </p>
      <h2>3. Publicaciones y propuestas</h2>
      <p>
        El cliente debe describir la tarea con honestidad y tener derecho a
        encargarla. El trabajador debe contar con la capacidad, herramientas y
        autorizaciones necesarias. Al aceptar una propuesta, ambos se
        comprometen al precio y las condiciones acordadas.
      </p>
      <h2>4. Actividades prohibidas</h2>
      <p>
        No se permiten tareas ilegales, peligrosas o que exijan autorizaciones
        que el trabajador no tenga. El detalle está en{" "}
        <Link className="link" href="/seguridad">
          Seguridad y reglas
        </Link>
        , que forma parte de estos términos.
      </p>
      <h2>5. Precio, pago y comisión</h2>
      <p>
        {paymentsEnabled
          ? `La plataforma aplica una comisión de ${percent(s.commission_bps)} sobre el precio de los trabajos completados, con la tasa vigente al momento de contratar.`
          : `Mientras no habilitemos los pagos en línea, el cliente paga directamente al trabajador y la plataforma no cobra ni retiene dinero por los trabajos. Cuando se habiliten, aplicaremos una comisión sobre los trabajos completados, hoy prevista en ${percent(s.commission_bps)}, e informaremos el cambio con anticipación.`}
      </p>
      <p>
        Las publicaciones destacadas y el plan Premium son opcionales, se pagan
        por un período fijo y no se renuevan automáticamente.
      </p>
      <h2>6. Cancelaciones</h2>
      <p>
        Cualquiera de las partes puede cancelar antes de que el trabajo se
        marque como terminado, indicando el motivo. Si el cliente no responde
        dentro de 7 días desde que el trabajo se marcó como terminado, el
        trabajador puede cerrarlo.
      </p>
      <h2>7. Calificaciones</h2>
      <p>
        Solo pueden calificarse quienes completaron una tarea juntos. Las
        opiniones deben ser honestas y respetuosas. Podemos retirar contenido
        que infrinja estos términos.
      </p>
      <h2>8. Moderación y suspensión</h2>
      <p>
        Podemos retirar publicaciones y suspender cuentas que infrinjan estas
        reglas, informando el motivo.{" "}
        {site.contactEmail && (
          <>
            Puedes pedir una revisión escribiendo a{" "}
            <a className="link" href={`mailto:${site.contactEmail}`}>
              {site.contactEmail}
            </a>
            .
          </>
        )}
      </p>
      <h2>9. Responsabilidad</h2>
      <p>
        Hacemos esfuerzos razonables por mantener una comunidad segura, pero no
        garantizamos la conducta de las personas ni el resultado de los
        trabajos. Nada en estos términos limita los derechos que la ley chilena
        reconoce a los consumidores.
      </p>
      <h2>10. Cambios y ley aplicable</h2>
      <p>
        Si modificamos estas condiciones, lo avisaremos en la plataforma antes
        de que entren en vigencia. Se rigen por las leyes de Chile.
      </p>
    </article>
  );
}
