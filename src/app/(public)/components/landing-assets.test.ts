import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SECTIONS = readFileSync(new URL("./landing-sections.tsx", import.meta.url), "utf8");
const SRCS = [...SECTIONS.matchAll(/src="(\/landing\/[a-z-]+\.webp)"/g)].map((match) => match[1]!);

describe("capturas de la landing (#120)", () => {
  it("la landing usa las 5 capturas", () => {
    expect([...SRCS].sort()).toEqual(
      ["cobro", "inmueble", "movimientos", "panel", "resumen"].map((name) => `/landing/${name}.webp`),
    );
  });

  it.each(SRCS)("%s existe, es WebP y pesa menos de 200 KB", (src) => {
    const path = new URL(`../../../../public${src}`, import.meta.url);
    expect(statSync(path).size).toBeLessThan(200 * 1024);
    const head = readFileSync(path).subarray(0, 12).toString("latin1");
    expect(head.startsWith("RIFF") && head.endsWith("WEBP")).toBe(true);
  });
});
