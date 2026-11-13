import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import {
  CallToAction,
  Faq,
  Features,
  Hero,
  HowItWorks,
  LandingFooter,
  LandingHeader,
  Privacy,
} from "./components/landing-sections";

export const dynamic = "force-dynamic";

const TITLE = "Portal Pisos: el cuaderno de tus pisos";
const DESCRIPTION =
  "Gestiona tus inmuebles, contratos de servicio, inquilinos, alquileres, gastos e ingresos en un solo sitio. Tus datos solo los ves tú.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", locale: "es_ES", siteName: "Portal Pisos" },
};

export default async function HomePage() {
  if (await getSessionUser()) redirect("/panel");

  return (
    <>
      <LandingHeader />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Privacy />
        <Faq />
        <CallToAction />
      </main>
      <LandingFooter />
    </>
  );
}
