import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { recibos } from "@/modules/recibos";
import { buildTourSteps, screenLabel, TOUR_STEPS, type TourStep } from "./steps";

const ROOT = process.cwd();
const read = (path: string) => readFileSync(`${ROOT}/${path}`, "utf8");

// Elementos que viven en el layout y no en una pagina concreta.
const SHELL_FILES = ["src/components/app-shell.tsx", "src/components/user-menu.tsx", "src/features/help/components/help-panel.tsx"];

function pageFile(path: string): string {
  const pathname = path.split("?")[0]!.replace("{inmueble}", "[id]");
  return `src/app/(app)${pathname}/page.tsx`;
}

describe("TOUR_STEPS", () => {
  // R-USR-67
  it("tiene identificadores unicos y textos no vacios", () => {
    const ids = TOUR_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of TOUR_STEPS) {
      expect(s.title.trim()).not.toBe("");
      expect(s.body.trim()).not.toBe("");
    }
  });

  it("no usa emojis en los textos", () => {
    for (const s of TOUR_STEPS) {
      expect(`${s.title} ${s.body}`).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  // R-USR-67: cada paso explica en una o dos frases.
  it("cada texto tiene una o dos frases", () => {
    for (const s of TOUR_STEPS) {
      const sentences = s.body.split(/(?<=[.!?])\s+/).filter(Boolean);
      expect(sentences.length, s.id).toBeGreaterThanOrEqual(1);
      expect(sentences.length, s.id).toBeLessThanOrEqual(2);
    }
  });

  // R-USR-67: cada target existe en su pagina (o en el layout).
  it("cada target con pagina existe como data-tour en el fichero de esa pagina o en el layout", () => {
    for (const s of TOUR_STEPS) {
      if (!s.target || s.target === "nav" || s.target.startsWith("nav-")) continue;
      const files = s.path ? [pageFile(s.path), ...SHELL_FILES] : SHELL_FILES;
      const found = files.some((file) => read(file).includes(`data-tour="${s.target}"`));
      expect(found, `${s.id}: data-tour="${s.target}"`).toBe(true);
    }
  });

  it("recorre las pantallas principales en orden y acaba en el boton de ayuda", () => {
    const paths = TOUR_STEPS.map((s) => s.path?.split("?")[0]);
    for (const p of ["/panel", "/inmuebles", "/inquilinos", "/contactos", "/movimientos", "/movimientos/recurrentes", "/resumen", "/ajustes"]) {
      expect(paths, p).toContain(p);
    }
    const last = TOUR_STEPS.at(-1)!;
    expect(last.target).toBe("ayuda");
    expect(last.body).toMatch(/ayuda/i);
  });

  it("la ficha del inmueble pasa por sus cinco pestanas", () => {
    const tabs = TOUR_STEPS.filter((s) => s.path?.startsWith("/inmuebles/{inmueble}")).map((s) => s.path);
    expect(tabs.every((p) => p?.includes("{inmueble}"))).toBe(true);
    for (const t of ["servicios", "contactos", "alquiler", "movimientos"]) {
      expect(tabs.some((p) => p?.includes(`pestana=${t}`)), t).toBe(true);
    }
  });
});

describe("buildTourSteps", () => {
  const moduleStep: TourStep = { id: "mod", path: null, target: "nav-recibos", needsMenu: true, title: "Modulo", body: "Un modulo." };

  // R-USR-67: la cuenta vacia no tiene ficha que visitar.
  it("sin inmuebles quita los pasos de la ficha", () => {
    const steps = buildTourSteps({ moduleSteps: [], propertyId: null });
    expect(steps.some((s) => s.requiresProperty)).toBe(false);
    expect(steps.some((s) => s.path?.includes("{inmueble}"))).toBe(false);
    expect(steps.length).toBeLessThan(buildTourSteps({ moduleSteps: [], propertyId: "p1" }).length);
  });

  it("con un inmueble sustituye su id en las rutas", () => {
    const steps = buildTourSteps({ moduleSteps: [], propertyId: "11111111-1111-4111-8111-111111111111" });
    expect(steps.some((s) => s.path === "/inmuebles/11111111-1111-4111-8111-111111111111?pestana=servicios")).toBe(true);
    expect(steps.some((s) => s.path?.includes("{inmueble}"))).toBe(false);
  });

  it("inserta los pasos de modulos antes de Ajustes y deja la ayuda al final", () => {
    const steps = buildTourSteps({ moduleSteps: [moduleStep], propertyId: null });
    const ids = steps.map((s) => s.id);
    expect(ids.indexOf("mod")).toBeGreaterThan(-1);
    expect(ids.indexOf("mod")).toBeLessThan(ids.indexOf("ajustes"));
    expect(steps.at(-1)!.target).toBe("ayuda");
  });
});

describe("aviso de que el recorrido crece", () => {
  // R-USR-67: sin inmuebles el recorrido avisa de que la ficha se anadira luego.
  it("sin inmuebles avisa en el paso de Inmuebles de que saldra la ficha y de Ver tutorial", () => {
    const steps = buildTourSteps({ moduleSteps: [], propertyId: null });
    const aviso = steps.find((s) => s.id === "inmuebles-filtro")!;
    expect(aviso.body).toMatch(/primer inmueble/);
    expect(aviso.body).toMatch(/Ver tutorial/);
  });

  it("con inmuebles no muestra ese aviso", () => {
    const steps = buildTourSteps({ moduleSteps: [], propertyId: "p1" });
    expect(steps.find((s) => s.id === "inmuebles-filtro")!.body).not.toMatch(/primer inmueble/);
  });

  it("el paso final recuerda que se repite desde el menu del nombre", () => {
    const last = buildTourSteps({ moduleSteps: [], propertyId: null }).at(-1)!;
    expect(last.body).toMatch(/Ver tutorial/);
    expect(last.body).toMatch(/menú de tu nombre/);
  });
});

describe("screenLabel", () => {
  // R-USR-67: el globo indica la pantalla en la que se esta.
  it("da la etiqueta de la pantalla de cada ruta", () => {
    expect(screenLabel("/panel")).toBe("Panel");
    expect(screenLabel("/inmuebles")).toBe("Inmuebles");
    expect(screenLabel("/inmuebles/abc?pestana=alquiler")).toBe("Ficha del inmueble");
    expect(screenLabel("/movimientos/recurrentes")).toBe("Recurrentes");
    expect(screenLabel(null)).toBeNull();
  });

  it("todos los pasos con ruta tienen etiqueta", () => {
    for (const s of TOUR_STEPS) if (s.path) expect(screenLabel(s.path), s.id).not.toBeNull();
  });
});

describe("modulo recibos", () => {
  // R-MOD-20: lo que aporta el modulo al tutorial
  it("aporta un paso que senala su entrada del menu", () => {
    expect(recibos.tourSteps).toHaveLength(1);
    expect(recibos.tourSteps[0]!.target).toBe("nav-recibos");
    expect(recibos.tourSteps[0]!.body).toMatch(/Generar recibo/);
  });
});
