import { describe, expect, it } from "vitest";
import { HELP_ROUTES, getHelpContent } from "./content";

// Rutas que la issue #190 exige cubrir (paginas privadas de la app, sin administracion).
const LISTED_PATHS = [
  "/panel",
  "/inmuebles",
  "/inmuebles/0b1d6f1e-0000-4000-8000-000000000001",
  "/inquilinos",
  "/contactos",
  "/movimientos",
  "/movimientos/recurrentes",
  "/resumen",
  "/ajustes",
  "/recibos",
];

describe("contenido de ayuda por ruta", () => {
  it.each(LISTED_PATHS)("%s tiene contenido con secciones", (path) => {
    const help = getHelpContent(path);
    expect(help).not.toBeNull();
    expect(help!.sections.length).toBeGreaterThan(0);
    for (const s of help!.sections) {
      expect(s.heading.trim()).not.toBe("");
      expect(s.body.trim()).not.toBe("");
    }
  });

  it.each(["/admin", "/inmuebles/nuevo", "/movimientos/nuevo", "/novedades", "/login"])(
    "%s no tiene ayuda (fuera de alcance o formulario)",
    (path) => {
      expect(getHelpContent(path)).toBeNull();
    },
  );

  it("cada entrada tiene un id unico", () => {
    const ids = HELP_ROUTES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // R-REC-18
  it("la ayuda de recurrentes explica las pendientes por periodo atrasado", () => {
    const help = getHelpContent("/movimientos/recurrentes");
    expect(JSON.stringify(help)).toContain("pendiente");
  });
});
