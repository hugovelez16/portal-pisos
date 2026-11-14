import { describe, expect, it } from "vitest";
import { MAX_LINKS, MAX_LINK_NAME, parseLinks, parseLinksJson } from "./links";

const ok = { name: "Póliza 2026", url: "https://drive.google.com/x" };

describe("enlaces con nombre", () => {
  // R-ENL-01
  it("acepta de 0 a 10 enlaces y rechaza 11", () => {
    expect(parseLinks([])).toEqual({ ok: true, links: [] });
    const ten = Array.from({ length: MAX_LINKS }, () => ok);
    expect(parseLinks(ten).ok).toBe(true);
    const res = parseLinks([...ten, ok]);
    expect(res.ok).toBe(false);
  });

  // R-ENL-02
  it("recorta el nombre y lo exige de 1 a 60 caracteres", () => {
    expect(parseLinks([{ name: "  Parte  ", url: ok.url }])).toEqual({ ok: true, links: [{ name: "Parte", url: ok.url }] });
    expect(parseLinks([{ name: "   ", url: ok.url }]).ok).toBe(false);
    expect(parseLinks([{ name: "a".repeat(MAX_LINK_NAME), url: ok.url }]).ok).toBe(true);
    expect(parseLinks([{ name: "a".repeat(MAX_LINK_NAME + 1), url: ok.url }]).ok).toBe(false);
  });

  // R-ENL-03
  it("exige URL absoluta http o https de hasta 2048 caracteres", () => {
    for (const url of ["javascript:alert(1)", "drive.google.com/x", "file:///C:/a.pdf", "data:text/html,x", "", "  "]) {
      expect(parseLinks([{ name: "n", url }]).ok, url).toBe(false);
    }
    expect(parseLinks([{ name: "n", url: "http://a.es/x" }]).ok).toBe(true);
    expect(parseLinks([{ name: "n", url: `https://a.es/${"x".repeat(2048)}` }]).ok).toBe(false);
  });

  // R-ENL-04, R-ENL-06
  it("acepta nombres o URL repetidos y conserva el orden", () => {
    const res = parseLinks([ok, { name: "B", url: ok.url }, ok]);
    expect(res.ok && res.links.map((l) => l.name)).toEqual(["Póliza 2026", "B", "Póliza 2026"]);
  });

  it("indica el índice y el campo del primer error", () => {
    const res = parseLinks([ok, { name: "", url: ok.url }]);
    expect(res).toMatchObject({ ok: false, index: 1, field: "name" });
    expect(parseLinks([{ name: "n", url: "x" }])).toMatchObject({ ok: false, index: 0, field: "url" });
  });

  it("parsea el JSON del formulario y rechaza basura", () => {
    expect(parseLinksJson("")).toEqual({ ok: true, links: [] });
    expect(parseLinksJson(JSON.stringify([ok]))).toEqual({ ok: true, links: [ok] });
    expect(parseLinksJson("{no json").ok).toBe(false);
    expect(parseLinksJson('{"a":1}').ok).toBe(false);
    expect(parseLinksJson('[1,"x"]').ok).toBe(false);
  });
});
