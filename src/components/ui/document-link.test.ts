import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentLink } from "./document-link";

const render = (href: string | null | undefined) => renderToStaticMarkup(createElement(DocumentLink, { href, label: "justificante" }));

// R-MOV-12, R-SRV-13, R-ALQ-07, R-INM-09, R-INM-10: solo se enlazan URLs ya validadas.
describe("DocumentLink", () => {
  it("abre el enlace en una pestana nueva y sin opener", () => {
    const html = render("https://example.com/doc.pdf");
    expect(html).toContain('href="https://example.com/doc.pdf"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("nombra el documento en el aria-label", () => {
    expect(render("https://example.com/a")).toContain('aria-label="Abrir justificante"');
  });

  it("no pinta nada si no hay enlace", () => {
    expect(render(null)).toBe("");
    expect(render(undefined)).toBe("");
    expect(render("")).toBe("");
  });
});
