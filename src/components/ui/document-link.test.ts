import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DocLink } from "@/domain/links";
import { DocumentLink } from "./document-link";

const render = (links: DocLink[] | null | undefined) => renderToStaticMarkup(createElement(DocumentLink, { links, label: "justificante" }));

// R-ENL-03, R-ENL-04, R-ENL-08: solo se enlazan URLs ya validadas.
describe("DocumentLink", () => {
  it("con un enlace lo abre en una pestana nueva y sin opener", () => {
    const html = render([{ name: "Factura", url: "https://example.com/doc.pdf" }]);
    expect(html).toContain('href="https://example.com/doc.pdf"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('aria-label="Abrir justificante"');
  });

  it("con varios pinta un boton de menu accesible con el numero de enlaces", () => {
    const html = render([
      { name: "Parte", url: "https://example.com/a" },
      { name: "Poliza", url: "https://example.com/b" },
    ]);
    expect(html).toContain("<button");
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-label="Abrir justificante (2 enlaces)"');
    expect(html).not.toContain("href=");
  });

  it("no pinta nada sin enlaces", () => {
    expect(render(null)).toBe("");
    expect(render(undefined)).toBe("");
    expect(render([])).toBe("");
  });
});
