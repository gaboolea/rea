import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { site } from "@/lib/site";
export const metadata: Metadata = { title: "Política de privacidad" };
export default function Page() {
  return (
    <article className="wrap prose-legal max-w-3xl pt-9">
      <PageHead title="Política de privacidad">
        Qué datos usamos, para qué y cómo los controlas.
        {site.legalName && ` Responsable: ${site.legalName}.`}
      </PageHead>
      <h2>Qué datos guardamos</h2>
      <ul>
        <li>
          <b>Cuenta:</b> correo electrónico y contraseña cifrada, que nadie del
          equipo puede leer.
        </li>
        <li>
          <b>Perfil público:</b> nombre, comuna, fotografía, descripción,
          servicios, trabajos completados y opiniones.
        </li>
        <li>
          <b>Tareas:</b> lo que publicas, sus fotografías y su ubicación.
        </li>
        <li>
          <b>Actividad:</b> propuestas, mensajes, denuncias y registro de los
          trabajos.
        </li>
        <li>
          <b>Verificación (opcional):</b> imágenes de tu cédula y de tu rostro.
        </li>
      </ul>
      <h2>Quién ve tu dirección</h2>
      <p>
        La dirección exacta la ven solo quien publica la tarea y la persona
        contratada, mientras el trabajo está en curso. El público ve un punto
        desplazado al azar entre 200 y 450 metros. Las fotografías se procesan
        en tu dispositivo antes de subirlas para eliminar los datos de ubicación
        que pudieran contener.
      </p>
      <h2>Para qué los usamos</h2>
      <p>
        Para operar tu cuenta, conectar clientes y trabajadores, prevenir
        abusos, atender denuncias y cumplir obligaciones legales. No vendemos
        tus datos ni mostramos publicidad de terceros.
      </p>
      <h2>Documentos de verificación</h2>
      <p>
        Se guardan en un espacio privado, los revisa una persona autorizada y se
        eliminan al terminar la revisión. Conservamos solo el resultado.
      </p>
      <h2>Proveedores</h2>
      <p>
        Usamos Supabase para almacenar la información y OpenStreetMap, u otro
        proveedor de mapas, para mostrar ubicaciones. Al ver un mapa, ese
        proveedor recibe tu dirección IP y la zona consultada. Estos servicios
        pueden operar fuera de Chile.
      </p>
      <h2>Cookies y ubicación</h2>
      <p>
        Usamos solo las cookies necesarias para mantener tu sesión. La ubicación
        de tu dispositivo se usa únicamente si presionas el botón para
        compartirla.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes acceder a tus datos, corregirlos, eliminarlos, oponerte a su uso
        o pedir una copia, conforme a la ley chilena de protección de datos
        personales. Edita tu información en{" "}
        <Link href="/perfil" className="link">
          Mi perfil
        </Link>
        , donde también puedes eliminar tu cuenta.{" "}
        {site.contactEmail && (
          <>
            Para otras solicitudes escribe a{" "}
            <a className="link" href={`mailto:${site.contactEmail}`}>
              {site.contactEmail}
            </a>
            .
          </>
        )}
      </p>
      <p>
        Al eliminar la cuenta borramos tu correo, fotografía, descripción y
        documentos. Los trabajos, mensajes y opiniones que involucran a otras
        personas se conservan sin tu nombre.
      </p>
    </article>
  );
}
