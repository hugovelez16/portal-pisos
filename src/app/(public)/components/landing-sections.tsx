import { ArrowRight, ChevronDown, Download, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { LegalLinks } from "@/features/legal/components/legal-links";
import { cn } from "@/lib/utils";
import { LandingDetail, LandingShot } from "./landing-shot";

/*
 * Landing publica, propuesta A "Editorial" de la #180
 * (docs/diseno/prototipos/propuestas/landing.html): el cuaderno llevado a revista, con papel
 * pautado, notas al margen en cursiva y capturas como hojas sueltas. Precio: solo "gratis" (#30).
 */

const CTA = "Crear cuenta gratis";
const FOCUS = "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";
const H2 = "font-display text-3xl font-semibold sm:text-4xl";

const STEPS = [
  { title: "Registra el piso", text: "Dirección, referencia catastral y los contratos de luz, agua, seguro o comunidad." },
  { title: "Apunta gastos y cobros", text: "Cada factura y cada cobro del alquiler, con los suministros que repercutes." },
  { title: "Mira cuánto te deja", text: "Ingresos, gastos y neto de cada piso, por mes o por año, y la comparativa entre todos." },
];

const FEATURES: { title: string; text: string; media: ReactNode }[] = [
  {
    title: "Apuntes recurrentes",
    text: "La comunidad, la hipoteca o la renta se repiten. Te proponemos el apunte cuando toca y tú lo confirmas.",
    media: (
      <LandingDetail
        src="/landing/pendientes.webp"
        alt="Apuntes pendientes del mes: el alquiler de un estudio y la comunidad de un ático, cada uno con Confirmar y Omitir"
        width={1792}
        height={442}
      />
    ),
  },
  {
    title: "Avisos de vencimiento",
    text: "El seguro que renueva o el contrato que termina: te avisamos con antelación, dentro de la app.",
    media: (
      <LandingDetail
        src="/landing/avisos.webp"
        alt="Avisos del panel: dos pólizas de seguro que vencen en las próximas semanas, con los días que faltan"
        width={1792}
        height={458}
      />
    ),
  },
  {
    title: "Cobro del alquiler con suministros",
    text: "La renta base y una línea por cada suministro que repercutes, con la factura de origen al lado.",
    media: (
      <LandingShot
        src="/landing/cobro.webp"
        alt="Cobro del alquiler con la renta base y una línea por cada suministro repercutido al inquilino"
      />
    ),
  },
  {
    title: "Resumen y comparativa",
    text: "Qué cuesta y qué ingresa cada piso, mes a mes, y cuál te deja más.",
    media: (
      <LandingShot
        src="/landing/resumen.webp"
        alt="Resumen del año con ingresos, gastos y neto, y la comparativa entre los cuatro pisos de la cuenta de demo"
      />
    ),
  },
];

const PRIVACY = [
  {
    icon: ShieldCheck,
    title: "Solo los ves tú",
    text: "Nadie más ve tus pisos ni tus movimientos. El administrador solo ve datos de las cuentas.",
  },
  { icon: Download, title: "Exporta todo en un ZIP", text: "Descarga todos tus datos desde Ajustes cuando quieras." },
  { icon: Trash2, title: "Borra la cuenta cuando quieras", text: "Desde Ajustes, con 30 días para arrepentirte." },
];

const FAQ = [
  { question: "¿Es gratis?", answer: "Sí. Creas la cuenta y empiezas a usarla gratis." },
  {
    question: "¿Quién ve mis datos?",
    answer:
      "Solo tú. El administrador de la plataforma solo ve datos de las cuentas, como el email y la fecha de alta, nunca tus pisos ni tus movimientos.",
  },
  {
    question: "¿Puedo exportar mis datos?",
    answer: "Sí. Los movimientos, en CSV desde su lista, y todos tus datos, en un ZIP desde Ajustes.",
  },
  { question: "¿Tengo que instalar algo?", answer: "No. Funciona en el navegador del ordenador y del móvil." },
];

function SignUpButton({ size = "lg" }: { size?: "sm" | "lg" }) {
  return (
    <Link
      href="/registro"
      className={cn(buttonVariants({ size }), size === "lg" && "h-12 px-6 text-base", size === "sm" && "px-3 sm:px-4")}
    >
      {CTA}
      {size === "lg" ? <ArrowRight aria-hidden="true" /> : null}
    </Link>
  );
}

function SignUpActions({ className }: { className?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <SignUpButton />
      <Link
        href="/login"
        className={cn(
          "text-sm font-medium underline decoration-input underline-offset-4 hover:decoration-current",
          FOCUS,
          className,
        )}
      >
        Ya tengo cuenta
      </Link>
    </div>
  );
}

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
        <span className="flex items-center gap-2">
          <Logo className="size-7 shrink-0 text-primary" />
          <span className="sr-only font-display text-xl font-semibold sm:not-sr-only">Portal Pisos</span>
        </span>
        <nav aria-label="Acceso" className="flex items-center gap-3">
          <Link href="/login" className={cn("px-1 text-sm font-medium text-muted-foreground hover:text-foreground", FOCUS)}>
            Entrar
          </Link>
          <SignUpButton size="sm" />
        </nav>
      </div>
    </header>
  );
}

export function Hero() {
  return (
    <section aria-labelledby="titular" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pautado pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-12 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-20 lg:pb-24">
        <div className="flex flex-col gap-6">
          <p className="font-display text-lg text-primary italic">El cuaderno de tus pisos</p>
          <h1 id="titular" className="font-display text-4xl leading-[1.08] font-semibold text-balance sm:text-6xl">
            Tus pisos, sus contratos y sus cuentas, en un solo sitio
          </h1>
          <p className="max-w-lg text-lg text-muted-foreground">
            Deja el cuaderno: apunta lo que cuesta y lo que ingresa cada piso y mira cuánto te deja.
          </p>
          <SignUpActions />
          <p className="text-sm text-muted-foreground">Gratis. Tus datos solo los ves tú.</p>
        </div>
        <div className="relative pb-16 sm:pb-20">
          <div className="-rotate-1">
            <LandingShot
              src="/landing/panel.webp"
              alt="Panel con los apuntes pendientes, los avisos de vencimiento y los totales del mes y del año de la cuenta de demo"
              preload
            />
          </div>
          <figure className="absolute right-0 bottom-0 w-[64%] rotate-2 rounded-lg border border-border bg-card p-1.5 shadow-2xl shadow-foreground/20 sm:w-[56%]">
            <LandingDetail
              src="/landing/cobro-lineas.webp"
              alt="Líneas de un cobro del alquiler: la renta base, la luz repercutida con su factura de origen y el total"
              width={1536}
              height={710}
            />
            <figcaption className="px-2 pt-1.5 pb-1 font-display text-sm text-primary italic">
              El cobro del mes, con la luz repercutida
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section aria-labelledby="como-funciona" className="border-y border-border bg-card">
      <div className="mx-auto w-full max-w-6xl px-4 py-16">
        <h2 id="como-funciona" className={H2}>
          Cómo funciona
        </h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
          {STEPS.map((step, index) => (
            <li key={step.title} data-paso="" className="flex gap-4 md:flex-col md:px-8 md:first:pl-0 md:last:pr-0">
              <span aria-hidden="true" className="font-display text-5xl leading-none font-semibold text-primary">
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-muted-foreground">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section aria-labelledby="funciones" className="mx-auto w-full max-w-6xl px-4 py-20">
      <h2 id="funciones" className={cn(H2, "max-w-2xl")}>
        Todo lo de cada piso, sin hojas de cálculo
      </h2>
      <div className="mt-14 flex flex-col gap-20">
        {FEATURES.map((feature, index) => (
          <article key={feature.title} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div className={index % 2 ? "md:order-last" : undefined}>
              <p aria-hidden="true" className="font-display text-sm text-primary italic">
                Nº {index + 1}
              </p>
              <h3 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">{feature.title}</h3>
              <p className="mt-3 max-w-md text-lg text-muted-foreground">{feature.text}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2 shadow-lg shadow-foreground/5">{feature.media}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Privacy() {
  return (
    <section aria-labelledby="privacidad" className="mx-auto w-full max-w-6xl px-4 pb-20">
      <div className="pautado rounded-2xl border border-border bg-card p-6 sm:p-10">
        <h2 id="privacidad" className={H2}>
          Tus datos son tuyos
        </h2>
        <ul className="mt-8 grid gap-8 md:grid-cols-3">
          {PRIVACY.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-3">
              <Icon aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-6 shrink-0 text-primary" />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section aria-labelledby="preguntas" className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 md:grid-cols-[1fr_2fr]">
      <h2 id="preguntas" className={H2}>
        Preguntas frecuentes
      </h2>
      <div className="border-t border-border">
        {FAQ.map((item) => (
          <details key={item.question} className="group border-b border-border">
            <summary
              className={cn(
                "flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden",
                FOCUS,
              )}
            >
              {item.question}
              <ChevronDown
                aria-hidden="true"
                className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              />
            </summary>
            <p className="pb-4 text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CallToAction() {
  return (
    <section aria-labelledby="empieza" className="pautado border-y border-border bg-accent">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-5 px-4 py-16 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="empieza" className={cn(H2, "text-accent-foreground")}>
            Empieza a ordenar tus pisos
          </h2>
          <p className="mt-2 text-accent-foreground">Crea tu cuenta y registra el primer piso en unos minutos.</p>
        </div>
        <SignUpActions className="text-accent-foreground" />
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 px-4 py-8 sm:flex-row sm:justify-between">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        <Logo className="size-5 text-primary" />
        Portal Pisos
      </span>
      <LegalLinks />
      <ThemeToggle />
    </footer>
  );
}
