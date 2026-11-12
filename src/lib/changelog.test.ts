import { describe, expect, it } from "vitest";
import { formatVersion, hidesUnreleased, parseChangelog, splitInlineCode, visibleSections } from "./changelog";

const SAMPLE = `# Changelog

Texto de cabecera.

## [Unreleased]

### Añadido

- Primera cosa con \`codigo\` (#12)
- Segunda cosa que sigue
  en otra linea (#13)

### Corregido

- Arreglo (#14)

## [1.2.0] - 2026-11-20

### Añadido

- Algo de la 1.2.0 (#10)

## [1.1.0] - 2026-10-01

- Item sin subtitulo (#9)
`;

describe("parseChangelog", () => {
  it("separa versiones en el orden del fichero, con su fecha", () => {
    const sections = parseChangelog(SAMPLE);
    expect(sections.map((s) => s.version)).toEqual(["Unreleased", "1.2.0", "1.1.0"]);
    expect(sections.map((s) => s.date)).toEqual([null, "2026-11-20", "2026-10-01"]);
    expect(sections.map((s) => s.unreleased)).toEqual([true, false, false]);
  });

  it("agrupa los cambios por subtitulo y une las lineas de continuacion", () => {
    const [unreleased] = parseChangelog(SAMPLE);
    expect(unreleased!.groups.map((g) => g.title)).toEqual(["Añadido", "Corregido"]);
    expect(unreleased!.groups[0]!.items).toEqual([
      "Primera cosa con `codigo` (#12)",
      "Segunda cosa que sigue en otra linea (#13)",
    ]);
    expect(unreleased!.groups[1]!.items).toEqual(["Arreglo (#14)"]);
  });

  it("acepta items sin subtitulo y deja los #n como texto", () => {
    const last = parseChangelog(SAMPLE)[2]!;
    expect(last.groups).toEqual([{ title: null, items: ["Item sin subtitulo (#9)"] }]);
  });

  it("ignora la cabecera anterior a la primera version y las versiones sin cambios", () => {
    expect(parseChangelog("# Changelog\n\nhola\n")).toEqual([]);
    expect(parseChangelog("## [0.1.0] - 2026-01-01\n")[0]!.groups).toEqual([]);
  });
});

describe("visibleSections", () => {
  const sections = parseChangelog(SAMPLE);

  it("oculta Unreleased cuando se pide", () => {
    expect(visibleSections(sections, true).map((s) => s.version)).toEqual(["1.2.0", "1.1.0"]);
  });

  it("lo muestra fuera de prod", () => {
    expect(visibleSections(sections, false)).toHaveLength(3);
  });
});

describe("hidesUnreleased", () => {
  // #144, #158: prod pasa APP_VERSION sin v (0.1.0); dev lleva sufijo -dev.N
  it("oculta con NODE_ENV=production y una version de release, con o sin v", () => {
    expect(hidesUnreleased({ NODE_ENV: "production", APP_VERSION: "0.1.0" })).toBe(true);
    expect(hidesUnreleased({ NODE_ENV: "production", APP_VERSION: "v0.1.0" })).toBe(true);
  });

  it("no oculta con prerelease, dev o sin version", () => {
    expect(hidesUnreleased({ NODE_ENV: "production", APP_VERSION: "0.1.1-dev.3" })).toBe(false);
    expect(hidesUnreleased({ NODE_ENV: "production", APP_VERSION: "dev" })).toBe(false);
    expect(hidesUnreleased({ NODE_ENV: "production" })).toBe(false);
  });

  it("no oculta fuera de produccion", () => {
    expect(hidesUnreleased({ NODE_ENV: "development", APP_VERSION: "0.1.0" })).toBe(false);
    expect(hidesUnreleased({ NODE_ENV: "development", APP_VERSION: "v0.1.0" })).toBe(false);
  });
});

describe("formatVersion", () => {
  it("antepone v a las versiones de release y deja el resto igual", () => {
    expect(formatVersion("0.1.0")).toBe("v0.1.0");
    expect(formatVersion("v0.1.0")).toBe("v0.1.0");
    expect(formatVersion("0.1.1-dev.3")).toBe("0.1.1-dev.3");
    expect(formatVersion("dev")).toBe("dev");
    expect(formatVersion(undefined)).toBe("dev");
    expect(formatVersion("")).toBe("dev");
  });
});

describe("splitInlineCode", () => {
  it("separa los tramos entre comillas invertidas", () => {
    expect(splitInlineCode("usa `npm test` ya (#1)")).toEqual([
      { code: false, text: "usa " },
      { code: true, text: "npm test" },
      { code: false, text: " ya (#1)" },
    ]);
  });

  it("devuelve un solo tramo si no hay codigo", () => {
    expect(splitInlineCode("sin codigo")).toEqual([{ code: false, text: "sin codigo" }]);
  });
});
