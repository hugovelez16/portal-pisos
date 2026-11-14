import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const page = readFileSync(new URL("./page.tsx", import.meta.url), "utf8").replace(/\s+/g, " ");

describe("política de privacidad", () => {
  // R-USR-41, R-USR-44: explica el plazo de 30 días y la retención de los backups (ADR-0009)
  it("menciona los 30 días de gracia y la rotación de las copias de seguridad", () => {
    expect(page).toContain("30 días de gracia");
    expect(page).toContain("7 diarias y 4 semanales");
    expect(page).toContain("hasta que rotan");
  });

  // #211: informa del envio de errores tecnicos a PostHog
  it("explica que se envían errores técnicos a PostHog", () => {
    expect(page).toContain("errores técnicos");
    expect(page).toContain("sin el contenido de tus formularios");
  });
});
