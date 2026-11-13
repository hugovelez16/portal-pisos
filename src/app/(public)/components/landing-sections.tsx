import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { LegalLinks } from "@/features/legal/components/legal-links";
import { LandingShot } from "./landing-shot";

const FEATURES = [
  { title: "Inmuebles", text: "La ficha de cada piso: dirección, datos registrales, referencia catastral y notas." },
  { title: "Contratos de servicio", text: "Agua, luz, gas, internet, seguro, comunidad y más, con su histórico de altas y bajas." },
  { title: "Inquilinos y alquiler", text: "Fechas, renta, fianza y qué suministros repercutes, con el enlace al contrato firmado." },
  { title: "Gastos e ingresos", text: "Apunta cada movimiento con su categoría y registra el cobro del alquiler con una línea por suministro." },
  { title: "Resúmenes por piso", text: "Qué cuesta y qué ingresa cada piso, mes a mes, y una comparativa entre todos." },
  { title: "Avisos y exportación", text: "Avisos de vencimiento dentro de la app y exportación de tus movimientos a CSV." },
];

const PRIVACY = [
  "Tus datos solo los ves tú.",
  "El administrador de la plataforma solo ve metadatos de las cuentas, nunca tus pisos ni tus movimientos.",
  "Los documentos son enlaces a donde ya los guardas: no subimos tus ficheros.",
];

function AccessButtons({ size = "lg" }: { size?: "default" | "lg" }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/login" className={buttonVariants({ size })}>
        Entrar
      </Link>
      <Link href="/registro" className={buttonVariants({ size, variant: "outline" })}>
        Crear cuenta
      </Link>
    </div>
  );
}

export function LandingHeader() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4">
      <span className="flex items-center gap-2">
        <Logo className="size-7 shrink-0 text-primary" />
        <span className="font-display text-xl font-semibold">Portal Pisos</span>
      </span>
      <nav aria-label="Acceso" className="flex items-center gap-2">
        <ThemeToggle />
        <Link href="/login" className={buttonVariants({ size: "sm", variant: "outline" })}>
          Entrar
        </Link>
        <Link href="/registro" className={buttonVariants({ size: "sm" })}>
          Crear cuenta
        </Link>
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-2 lg:py-16">
      <div className="flex flex-col gap-5">
        <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
          El cuaderno de tus pisos, en un solo sitio
        </h1>
        <p className="text-lg text-muted-foreground">
          Portal Pisos sustituye al cuaderno donde apuntas todo de cada piso: la ficha, los contratos de servicio, los
          contactos útiles, los inquilinos, lo que el piso cuesta y lo que ingresa. Pensado para particulares con uno o
          varios inmuebles, normalmente en alquiler.
        </p>
        <AccessButtons />
      </div>
      <LandingShot
        src="/landing/panel.webp"
        alt="Panel con los avisos de vencimiento, los totales del mes y del año y la comparativa entre los pisos de la cuenta de demo"
      />
    </section>
  );
}

export function Features() {
  return (
    <section aria-labelledby="funciones" className="border-y border-border bg-card">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-12">
        <h2 id="funciones" className="font-display text-3xl font-semibold">
          Todo lo que necesitas para llevar tus pisos
        </h2>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.text}</p>
            </li>
          ))}
        </ul>
        <div className="grid gap-6 md:grid-cols-2">
          <LandingShot
            src="/landing/inmueble.webp"
            alt="Ficha de un inmueble con la pestaña de contratos de servicio, su titular, importe de referencia y estado"
          />
          <LandingShot
            src="/landing/resumen.webp"
            alt="Resumen de los pisos con el desglose mensual de gastos e ingresos y la comparativa entre inmuebles"
          />
          <LandingShot
            src="/landing/movimientos.webp"
            alt="Listado de movimientos con filtros, categorías y exportación a CSV"
          />
          <LandingShot
            src="/landing/cobro.webp"
            alt="Cobro del alquiler con la renta base y una línea por cada suministro repercutido al inquilino"
          />
        </div>
      </div>
    </section>
  );
}

export function Privacy() {
  return (
    <section aria-labelledby="privacidad" className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-12">
      <h2 id="privacidad" className="font-display text-3xl font-semibold">
        Tus datos son tuyos
      </h2>
      <ul className="flex max-w-2xl flex-col gap-2 text-muted-foreground">
        {PRIVACY.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

export function CallToAction() {
  return (
    <section aria-labelledby="empieza" className="border-t border-border bg-accent">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-4 py-12">
        <h2 id="empieza" className="font-display text-3xl font-semibold text-accent-foreground">
          Empieza a ordenar tus pisos
        </h2>
        <p className="text-accent-foreground">Crea tu cuenta y registra el primer inmueble en unos minutos.</p>
        <AccessButtons />
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 py-8">
      <LegalLinks />
    </footer>
  );
}
