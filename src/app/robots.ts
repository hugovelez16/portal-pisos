import type { MetadataRoute } from "next";

// La landing se indexa; las rutas privadas y la API no.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/panel", "/admin", "/inmuebles", "/inquilinos", "/movimientos", "/resumen", "/ajustes", "/api"],
    },
  };
}
