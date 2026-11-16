import { describe, expect, it } from "vitest";
import { legacyAdminPath } from "./legacy-paths";

// R-USR-16: las URL antiguas de las pestanas de Administracion redirigen a su subpagina.
describe("legacyAdminPath", () => {
  it("sin pestana va a cuentas", () => {
    expect(legacyAdminPath({})).toBe("/admin/cuentas");
    expect(legacyAdminPath({ pestana: "cuentas" })).toBe("/admin/cuentas");
    expect(legacyAdminPath({ pestana: "otra" })).toBe("/admin/cuentas");
  });

  it("modulos va a su subpagina", () => {
    expect(legacyAdminPath({ pestana: "modulos" })).toBe("/admin/modulos");
  });

  it("comentarios conserva los filtros", () => {
    expect(legacyAdminPath({ pestana: "comentarios" })).toBe("/admin/comentarios");
    expect(legacyAdminPath({ pestana: "comentarios", tipo: "question" })).toBe("/admin/comentarios?tipo=question");
    expect(legacyAdminPath({ pestana: "comentarios", tipo: "bug", seccion: "properties" })).toBe(
      "/admin/comentarios?tipo=bug&seccion=properties",
    );
  });
});
