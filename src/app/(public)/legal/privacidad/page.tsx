import type { Metadata } from "next";
import { LegalPage, Section } from "@/features/legal/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidad - Portal Pisos" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" current="/legal/privacidad">
      <Section title="1. Responsable del tratamiento">
        <p>
          {LEGAL.razonSocial}, con NIF {LEGAL.nif} y domicilio en {LEGAL.domicilio}. Contacto y ejercicio de derechos:{" "}
          {LEGAL.email}. No hay delegado de protección de datos.
        </p>
      </Section>
      <Section title="2. Qué datos tratamos">
        <p>
          Datos de tu cuenta (nombre, correo electrónico y fecha de alta; nunca guardamos tu contraseña en claro) y los datos que
          registras: inmuebles, contratos de servicio, contactos, inquilinos, contratos de alquiler, gastos e ingresos. Algunos
          son datos de terceros, como tus inquilinos; tú decides qué introduces.
        </p>
        <p>
          Los documentos son enlaces que guardas tú: no subimos ni almacenamos ficheros, así que no guardamos copias de DNI,
          escrituras ni contratos firmados.
        </p>
      </Section>
      <Section title="3. Para qué y con qué base">
        <p>
          Para prestarte el servicio de gestión de tus inmuebles. La base es la ejecución del servicio que solicitas al crear la
          cuenta. No usamos tus datos para publicidad, perfiles ni analítica, y no los cedemos a terceros salvo obligación legal.
        </p>
      </Section>
      <Section title="4. Quién accede a tus datos">
        <p>
          Solo tú ves el contenido de tu cuenta. El administrador del servicio ve solo metadatos de la cuenta (correo, fecha de
          alta, si está verificada, último acceso y número de inmuebles y movimientos) y nunca el contenido: inmuebles,
          contactos, inquilinos, contratos ni importes. Tampoco puede suplantarte.
        </p>
      </Section>
      <Section title="5. Cuánto tiempo los guardamos">
        <p>
          Mientras mantengas la cuenta. Si la eliminas, tienes 30 días de gracia: si inicias sesión en ese plazo, la eliminación
          se cancela; si no, se borran la cuenta y todos sus datos. Es definitivo y no se puede deshacer desde la aplicación.
        </p>
        <p>
          Hacemos copias de seguridad diarias (se conservan 7 diarias y 4 semanales). Los datos borrados siguen en esas copias de
          seguridad hasta que rotan según esa retención; no se borran a mano de ellas.
        </p>
      </Section>
      <Section title="6. Tus derechos">
        <p>
          Puedes acceder a tus datos y descargarlos desde Ajustes (un ZIP con un CSV por entidad), rectificarlos editándolos en la
          aplicación y eliminar tu cuenta desde Ajustes. También puedes pedir la limitación u oposición al tratamiento y la
          portabilidad escribiendo a {LEGAL.email}.
        </p>
        <p>
          Si crees que no tratamos tus datos correctamente, puedes reclamar ante la Agencia Española de Protección de Datos
          (aepd.es).
        </p>
      </Section>
    </LegalPage>
  );
}
