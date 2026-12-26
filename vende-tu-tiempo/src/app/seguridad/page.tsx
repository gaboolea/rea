import type { Metadata } from "next";
import { PageHead } from "@/components/ui";
export const metadata: Metadata = { title: "Seguridad y reglas" };
export default function Page() {
  return (
    <article className="wrap prose-legal max-w-3xl pt-9">
      <PageHead title="Seguridad y reglas">
        Lo que está permitido y cómo cuidarte antes, durante y después de cada
        tarea.
      </PageHead>
      <h2>Tareas prohibidas</h2>
      <ul>
        <li>
          Cualquier actividad ilegal, incluidas drogas, armas, documentos falsos
          y suplantación de identidad.
        </li>
        <li>Servicios sexuales o contenido para adultos.</li>
        <li>
          Instalaciones de gas o electricidad, trabajos en altura o con
          sustancias peligrosas sin la autorización y el equipo que exige la
          ley.
        </li>
        <li>
          Transporte pagado de personas sin licencia profesional, vehículo
          autorizado y seguros vigentes.
        </li>
        <li>
          Procedimientos de salud realizados por personas sin título
          habilitante.
        </li>
        <li>
          Recibir o reenviar dinero de terceros, prestar cuentas bancarias o
          cobrar “adelantos” para postular.
        </li>
        <li>Trabajos para menores de 18 años.</li>
      </ul>
      <p>
        Revisamos automáticamente el texto de cada publicación. Algunas se
        bloquean y otras quedan en espera hasta que una persona las aprueba.
      </p>
      <h2>Si alguien entrará a tu casa</h2>
      <ul>
        <li>
          Conversen por el chat y revisa su perfil, sus opiniones y si tiene la
          identidad verificada.
        </li>
        <li>
          Procura que haya otra persona contigo y avisa a alguien de confianza.
        </li>
        <li>
          Guarda dinero, documentos y objetos de valor. No entregues copias de
          llaves.
        </li>
      </ul>
      <h2>Si vas al domicilio de alguien</h2>
      <ul>
        <li>Comparte la dirección y la hora con alguien cercano.</li>
        <li>
          Si algo no coincide con lo publicado, puedes irte y cancelar el
          trabajo desde la tarea.
        </li>
      </ul>
      <h2>Si hay dinero de por medio</h2>
      <ul>
        <li>
          Hoy el pago lo acuerdan directamente entre ustedes. Definan el monto y
          la forma de pago por el chat antes de empezar.
        </li>
        <li>
          Nunca compartas claves, códigos de transferencia ni fotos de tus
          tarjetas.
        </li>
        <li>
          En compras y encargos, pide la boleta y acuerda un monto máximo.
        </li>
      </ul>
      <h2>Qué significa “Identidad verificada”</h2>
      <p>
        Que una persona del equipo comparó su cédula con su fotografía y con el
        nombre del perfil. No es una revisión de antecedentes ni garantiza la
        calidad del trabajo.
      </p>
      <h2>Si algo sale mal</h2>
      <p>
        Usa “Denunciar” en la tarea, el perfil o el chat. También puedes
        bloquear a la persona. En una emergencia llama primero a Carabineros
        (133), ambulancia (131) o bomberos (132).
      </p>
    </article>
  );
}
