import { describe, expect, it } from "vitest";
import { NOVEDADES } from "./novedades";

describe("NOVEDADES", () => {
  it("tiene versiones de la mas nueva a la mas antigua", () => {
    const dates = NOVEDADES.map((n) => n.date);
    expect([...dates].sort().reverse()).toEqual(dates);
    const versions = NOVEDADES.map((n) => n.version);
    for (const v of versions) expect(v).toMatch(/^\d+\.\d+\.\d+$/);
    const key = (v: string) => v.split(".").map(Number);
    const sorted = [...versions].sort((a, b) => {
      const [x, y] = [key(a), key(b)];
      return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
    });
    expect(versions).toEqual(sorted);
    expect(new Set(versions).size).toBe(versions.length);
    expect(versions).toContain("0.1.0");
  });

  it("cada entrada tiene fecha ISO y de 3 a 11 puntos en grupos validos", () => {
    for (const entry of NOVEDADES) {
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const total = entry.groups.reduce((n, g) => n + g.items.length, 0);
      expect(total).toBeGreaterThanOrEqual(3);
      expect(total).toBeLessThanOrEqual(11);
      for (const group of entry.groups) {
        expect(["Nuevo", "Mejorado", "Corregido"]).toContain(group.title);
        expect(group.items.length).toBeGreaterThan(0);
      }
    }
  });

  it("no expone detalles internos", () => {
    const text = JSON.stringify(NOVEDADES);
    expect(text).not.toMatch(/R-[A-Z]{3}-\d+|CSP|Docker|contenedor|src\//);
  });
});
