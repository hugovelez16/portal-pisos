import type { Metadata } from "next";
import { LegalPage, Section } from "@/features/legal/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Aviso legal - Portal Pisos" };

export default function AvisoLegalPage() {
  return (
    <LegalPage title="Aviso legal" current="/legal/aviso-legal">
      <Section title="1. Titular del sitio">
        <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-4">
          <dt className="font-medium text-foreground">Titular</dt>
          <dd className="sm:col-span-3">{LEGAL.razonSocial}</dd>
          <dt className="font-medium text-foreground">NIF</dt>
          <dd className="sm:col-span-3">{LEGAL.nif}</dd>
          <dt className="font-medium text-foreground">Domicilio</dt>
          <dd className="sm:col-span-3">{LEGAL.domicilio}</dd>
          <dt className="font-medium text-foreground">Registro</dt>
          <dd className="sm:col-span-3">
            {LEGAL.registro}; EUID {LEGAL.euid}
          </dd>
          <dt className="font-medium text-foreground">Contacto</dt>
          <dd className="sm:col-span-3">{LEGAL.email}</dd>
        </dl>
      </Section>
      <Section title="2. Condiciones de uso">
        <p>
          Portal Pisos es una aplicación para gestionar inmuebles, contratos de servicio, contactos, inquilinos, contratos de
          alquiler, gastos e ingresos. Al crear una cuenta te comprometes a usarla de forma lícita y a no intentar acceder a datos
          de otras cuentas.
        </p>
        <p>Eres responsable de la veracidad de los datos que registras y de custodiar tus credenciales.</p>
      </Section>
      <Section title="3. Responsabilidad">
        <p>
          Los documentos que asocias a tus inmuebles son enlaces que guardas tú (por ejemplo, a tu Drive). La aplicación no los
          aloja ni controla su contenido, y si el enlace deja de funcionar en el servicio de origen no lo detecta.
        </p>
        <p>
          {LEGAL.razonSocial} no responde de interrupciones del servicio ni de la pérdida de datos por causas ajenas a su control.
          Haz exportaciones de tus datos cuando lo necesites.
        </p>
      </Section>
      <Section title="4. Legislación aplicable">
        <p>Este aviso se rige por la legislación española. Para cualquier controversia serán competentes los tribunales que correspondan conforme a la ley.</p>
      </Section>
    </LegalPage>
  );
}
