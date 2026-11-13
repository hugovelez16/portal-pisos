import { readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

// Logo de la #167 (simbolo B, llave con ojo de casa): iconos limpios y del tamano justo.
const root = new URL("../../", import.meta.url);
const file = (path: string) => new URL(path, root);

/** Ancho y alto de un PNG, leidos de la cabecera IHDR. */
function pngSize(path: string): [number, number] {
  const buf = readFileSync(file(path));
  expect(buf.subarray(1, 4).toString("latin1")).toBe("PNG");
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe("SVG del logo", () => {
  it.each(["public/icon.svg", "public/icon-maskable.svg"])(
    "%s es limpio: viewBox cuadrado, sin texto ni metadatos de editor, menos de 4 KB",
    (path) => {
      const svg = readFileSync(file(path), "utf8");
      expect(statSync(file(path)).size).toBeLessThan(4 * 1024);
      const viewBox = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
      expect(viewBox?.[1]).toBe(viewBox?.[2]);
      expect(svg).not.toMatch(/<text|<metadata|inkscape|sodipodi|figma|sketch|illustrator/i);
      // El ojo de la llave es una casa: mismo trazado que src/components/logo.tsx.
      expect(svg).toContain("M4 15.75 11 8.75l7 7v7.5H4z");
    },
  );

  it("el favicon sigue al tema del sistema", () => {
    const svg = readFileSync(file("public/icon.svg"), "utf8");
    expect(svg).toContain("#b0431b");
    expect(svg).toMatch(/prefers-color-scheme:\s*dark[^}]*#f08a5d/);
  });

  it("el maskable tiene fondo opaco a sangre", () => {
    const svg = readFileSync(file("public/icon-maskable.svg"), "utf8");
    expect(svg).toMatch(/<rect width="32" height="32" fill="#faf7f2"\/>/);
  });
});

describe("manifest de la PWA", () => {
  const icons = manifest().icons ?? [];

  it("tiene iconos any y maskable, en SVG y en PNG de 192 y 512", () => {
    expect(icons.filter((icon) => icon.purpose === "any").map((icon) => icon.src)).toEqual([
      "/icon.svg",
      "/icon-192.png",
      "/icon-512.png",
    ]);
    expect(icons.filter((icon) => icon.purpose === "maskable").map((icon) => icon.src)).toEqual([
      "/icon-maskable.svg",
      "/icon-maskable-512.png",
    ]);
  });

  it.each(icons.filter((icon) => icon.type === "image/png"))("$src mide lo que declara", (icon) => {
    const [w, h] = pngSize(`public${icon.src}`);
    expect(`${w}x${h}`).toBe(icon.sizes);
  });

  it("usa el papel crema de la marca", () => {
    expect(manifest().background_color).toBe("#faf7f2");
    expect(manifest().theme_color).toBe("#faf7f2");
  });
});

describe("apple-touch-icon e imagen Open Graph", () => {
  it("apple-touch-icon es un PNG de 180 px", () => {
    expect(pngSize("public/apple-touch-icon.png")).toEqual([180, 180]);
  });

  it("la imagen Open Graph es un PNG de 1200x630 de menos de 200 KB", () => {
    expect(pngSize("src/app/(public)/opengraph-image.png")).toEqual([1200, 630]);
    expect(statSync(file("src/app/(public)/opengraph-image.png")).size).toBeLessThan(200 * 1024);
  });
});

describe("simbolo junto al nombre", () => {
  it.each(["src/components/app-shell.tsx", "src/app/(public)/components/landing-sections.tsx"])(
    "%s pinta el Logo",
    (path) => {
      const source = readFileSync(file(path), "utf8");
      expect(source).toMatch(/import \{ Logo \} from "@\/components\/logo"/);
      expect(source).toMatch(/<Logo /);
    },
  );
});
