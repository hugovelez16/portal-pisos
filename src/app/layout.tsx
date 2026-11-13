import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Fraunces, Inter } from "next/font/google";
import { PostHogProvider } from "@/components/posthog-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { getPosthogKey } from "@/lib/posthog";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Cursiva para las notas al margen de la landing (#180) y el logotipo.
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-fraunces", display: "swap" });

export const metadata: Metadata = {
  title: "Portal Pisos",
  description: "Gestión de inmuebles, contratos, inquilinos, gastos e ingresos",
  appleWebApp: { capable: true, title: "Portal Pisos" },
  // Logo de la #167. La imagen Open Graph sale de src/app/(public)/opengraph-image.png y
  // necesita la URL publica para ser absoluta.
  metadataBase: process.env.BETTER_AUTH_URL ? new URL(process.env.BETTER_AUTH_URL) : undefined,
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#171310" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Leer la cabecera fuerza render dinamico: el nonce cambia en cada peticion.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="es" className={`${inter.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <PostHogProvider posthogKey={getPosthogKey()}>
          <ThemeProvider nonce={nonce}>{children}</ThemeProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
