import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Field, FieldRow, fieldDescribedBy } from "./field";

const input = createElement("input", { id: "x", name: "x" });
const field = (props: Omit<ComponentProps<typeof Field>, "children">) => createElement(Field, props as ComponentProps<typeof Field>, input);
const row = (props: Omit<ComponentProps<typeof FieldRow>, "children">) => createElement(FieldRow, props as ComponentProps<typeof FieldRow>, input);

describe("fieldDescribedBy", () => {
  it("prioriza el error sobre la ayuda", () => {
    expect(fieldDescribedBy("x", { error: "mal", hint: "ayuda" })).toBe("x-error");
    expect(fieldDescribedBy("x", { hint: "ayuda" })).toBe("x-hint");
    expect(fieldDescribedBy("x", {})).toBeUndefined();
  });
});

describe("Field", () => {
  it("enlaza la etiqueta con el control y pone la ayuda debajo", () => {
    const html = renderToStaticMarkup(field({ id: "x", label: "Nombre", hint: "Una ayuda" }));
    expect(html).toContain('for="x"');
    expect(html).toContain('id="x-hint"');
    expect(html.indexOf("<input")).toBeLessThan(html.indexOf("Una ayuda"));
  });

  it("muestra el error en lugar de la ayuda", () => {
    const html = renderToStaticMarkup(field({ id: "x", label: "Nombre", hint: "Una ayuda", error: "Obligatorio" }));
    expect(html).toContain('id="x-error"');
    expect(html).toContain("Obligatorio");
    expect(html).not.toContain("Una ayuda");
  });

  it("marca los opcionales", () => {
    const html = renderToStaticMarkup(field({ id: "x", label: "Notas", optional: true }));
    expect(html).toContain("(opcional)");
  });

  it("alinea el contenido por arriba para que la ayuda no desplace la caja", () => {
    const html = renderToStaticMarkup(field({ id: "x", label: "N" }));
    expect(html).toContain("content-start");
  });
});

describe("FieldRow", () => {
  it("alinea por arriba, nunca por abajo", () => {
    const html = renderToStaticMarkup(row({}));
    expect(html).toContain("items-start");
    expect(html).not.toContain("items-end");
  });

  it("admite otras columnas", () => {
    const html = renderToStaticMarkup(row({ className: "sm:grid-cols-3" }));
    expect(html).toContain("sm:grid-cols-3");
    expect(html).toContain("items-start");
  });
});
