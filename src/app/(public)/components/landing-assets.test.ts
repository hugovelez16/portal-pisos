import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SECTIONS = readFileSync(new URL("./landing-sections.tsx", import.meta.url), "utf8");
const CAPTURAS = readFileSync(new URL("../../../../scripts/capturas.ts", import.meta.url), "utf8");
const SRCS = [...new Set([...SECTIONS.matchAll(/src="(\/landing\/[a-z-]+\.webp)"/g)].map((match) => match[1]!))];
const GENERATED = [...CAPTURAS.matchAll(/name: "([a-z-]+)"/g)].map((match) => `/landing/${match[1]}.webp`);

describe("capturas de la landing (#120, #180)", () => {
  it("la landing usa las 6 capturas de la propuesta A", () => {
    expect([...SRCS].sort()).toEqual(
      ["avisos", "cobro", "cobro-lineas", "panel", "pendientes", "resumen"].map((name) => `/landing/${name}.webp`).sort(),
    );
  });

  it("npm run capturas genera justo las capturas que usa la landing", () => {
    expect([...GENERATED].sort()).toEqual([...SRCS].sort());
  });

  it.each(SRCS)("%s existe, es WebP y pesa menos de 200 KB", (src) => {
    const path = new URL(`../../../../public${src}`, import.meta.url);
    expect(statSync(path).size).toBeLessThan(200 * 1024);
    const head = readFileSync(path).subarray(0, 12).toString("latin1");
    expect(head.startsWith("RIFF") && head.endsWith("WEBP")).toBe(true);
  });
});
