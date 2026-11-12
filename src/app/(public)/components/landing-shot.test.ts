import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LandingShot } from "./landing-shot";

describe("LandingShot", () => {
  it("sin src muestra el marco vacio con el texto alternativo", () => {
    const html = renderToStaticMarkup(createElement(LandingShot, { alt: "Ficha de un inmueble" }));
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Ficha de un inmueble"');
    expect(html).toContain("Ficha de un inmueble");
    expect(html).not.toContain("<img");
  });

  it("con src muestra la imagen con su texto alternativo", () => {
    const html = renderToStaticMarkup(
      createElement(LandingShot, { src: "/landing/inmueble.webp", alt: "Ficha de un inmueble" }),
    );
    expect(html).toContain("<img");
    expect(html).toContain('alt="Ficha de un inmueble"');
    expect(html).not.toContain('role="img"');
  });
});
