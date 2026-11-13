import type { Metadata } from "next";
import { LegalPage, Section } from "@/features/legal/components/legal-page";

export const metadata: Metadata = { title: "Política de cookies - Portal Pisos" };

const COOKIES = [
  { nombre: "better-auth.session_token", para: "Mantener tu sesión abierta", tipo: "Técnica, propia (cookie)", duracion: "7 días" },
  { nombre: "theme", para: "Recordar el tema claro u oscuro", tipo: "Técnica, propia (almacenamiento local)", duracion: "Hasta que la borres" },
];

export default function CookiesPage() {
  return (
    <LegalPage title="Política de cookies" current="/legal/cookies">
      <p className="text-muted-foreground">
        Solo guardamos en tu navegador lo imprescindible para que la aplicación funcione. No hay publicidad. Medimos el uso con
        PostHog, que no guarda cookies ni datos en tu navegador, por eso no te pedimos consentimiento ni mostramos un banner de
        cookies.
      </p>
      <Section title="Qué guardamos en tu navegador">
        <ul className="divide-y rounded-xl border bg-card text-card-foreground">
          {COOKIES.map((c) => (
            <li key={c.nombre} className="p-4">
              <p className="font-mono text-xs">{c.nombre}</p>
              <p className="mt-1 font-medium">{c.para}</p>
              <p className="text-xs text-muted-foreground">
                {c.tipo} · {c.duracion}
              </p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Analítica y grabaciones de sesión (PostHog)">
        <p>
          Usamos PostHog (servidores en la Unión Europea) para saber qué páginas se visitan y qué partes de la aplicación se usan (por ejemplo, que se ha
          guardado un inmueble o un movimiento, sin importes ni datos), y para grabar las sesiones de navegación. Todo se guarda
          solo en la memoria de la pestaña: no se escribe ninguna cookie ni se usa el almacenamiento local, y al cerrar la pestaña se pierde el identificador. Las grabaciones enmascaran los datos
          que has registrado (importes, direcciones, nombres, contactos y notas) y todo lo que escribes en los formularios. No se
          graban el panel de administración ni las pantallas de recuperación de contraseña y verificación del correo. Más detalle
          en la política de privacidad.
        </p>
      </Section>
      <Section title="Cómo borrarlas">
        <p>
          Puedes eliminar la cookie y el dato local desde los ajustes de privacidad de tu navegador. Si borras la cookie de sesión,
          tendrás que iniciar sesión de nuevo; si borras la preferencia de tema, se usará el tema de tu sistema.
        </p>
      </Section>
    </LegalPage>
  );
}
