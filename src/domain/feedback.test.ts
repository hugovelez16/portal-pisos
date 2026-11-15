import { describe, expect, it } from "vitest";
import {
  FEEDBACK_KINDS,
  FEEDBACK_RATE_LIMIT,
  FEEDBACK_SECTIONS,
  feedbackRateWindowStart,
  isFeedbackRateLimited,
  normalizeFeedbackPath,
  parseFeedbackKind,
  parseFeedbackSection,
  replyMailto,
  sectionFromPath,
  validateFeedbackMessage,
} from "./feedback";

describe("parseFeedbackKind", () => {
  // R-COM-01
  it("acepta bug, improvement y question", () => {
    expect(FEEDBACK_KINDS).toEqual(["bug", "improvement", "question"]);
    expect(parseFeedbackKind("bug")).toBe("bug");
    expect(parseFeedbackKind("improvement")).toBe("improvement");
    expect(parseFeedbackKind("question")).toBe("question");
  });

  // R-COM-01
  it("rechaza cualquier otro valor", () => {
    expect(parseFeedbackKind("duda")).toBeNull();
    expect(parseFeedbackKind("")).toBeNull();
    expect(parseFeedbackKind(null)).toBeNull();
  });
});

describe("parseFeedbackSection", () => {
  // R-COM-02
  it("acepta las diez secciones", () => {
    expect([...FEEDBACK_SECTIONS]).toEqual([
      "panel",
      "properties",
      "transactions",
      "summary",
      "tenants",
      "service_contracts",
      "contacts",
      "settings",
      "access",
      "general",
    ]);
    for (const section of FEEDBACK_SECTIONS) expect(parseFeedbackSection(section)).toBe(section);
  });

  // R-COM-02
  it("rechaza una sección que no existe", () => {
    expect(parseFeedbackSection("cocina")).toBeNull();
    expect(parseFeedbackSection("")).toBeNull();
    expect(parseFeedbackSection(null)).toBeNull();
  });
});

describe("validateFeedbackMessage", () => {
  // R-COM-03
  it("recorta los espacios de los extremos", () => {
    expect(validateFeedbackMessage("   no carga el panel   ")).toBe("no carga el panel");
  });

  // R-COM-03
  it("rechaza menos de 10 caracteres, también con espacios de relleno", () => {
    expect(validateFeedbackMessage("123456789")).toBeNull();
    expect(validateFeedbackMessage("   123456789   ")).toBeNull();
    expect(validateFeedbackMessage("")).toBeNull();
    expect(validateFeedbackMessage(null)).toBeNull();
  });

  // R-COM-03
  it("acepta exactamente 10 y 2000 caracteres", () => {
    expect(validateFeedbackMessage("1234567890")).toBe("1234567890");
    expect(validateFeedbackMessage(` ${"a".repeat(2000)} `)).toBe("a".repeat(2000));
  });

  // R-COM-03
  it("rechaza más de 2000 caracteres", () => {
    expect(validateFeedbackMessage("a".repeat(2001))).toBeNull();
  });
});

describe("sectionFromPath", () => {
  // R-COM-05
  it.each([
    ["/panel", "panel"],
    ["/inmuebles", "properties"],
    ["/inmuebles/abc", "properties"],
    ["/movimientos/nuevo", "transactions"],
    ["/resumen", "summary"],
    ["/inquilinos", "tenants"],
    ["/contactos/roles", "contacts"],
    ["/ajustes", "settings"],
    ["/ajustes/categorias", "settings"],
    ["/login", "access"],
    ["/registro", "access"],
    ["/verificar", "access"],
    ["/admin", "general"],
    ["/", "general"],
    ["/inmueblesx", "general"],
  ])("%s es %s", (path, section) => {
    expect(sectionFromPath(path)).toBe(section);
  });

  // R-COM-05
  it("ignora la query y el fragmento", () => {
    expect(sectionFromPath("/inmuebles/abc?pestana=servicios")).toBe("properties");
  });
});

describe("normalizeFeedbackPath", () => {
  // R-COM-11
  it("conserva una ruta interna", () => {
    expect(normalizeFeedbackPath("/inmuebles/abc")).toBe("/inmuebles/abc");
  });

  // R-COM-11
  it("guarda / si no empieza por una barra simple", () => {
    expect(normalizeFeedbackPath("//evil.com")).toBe("/");
    expect(normalizeFeedbackPath("http://x")).toBe("/");
    expect(normalizeFeedbackPath("")).toBe("/");
    expect(normalizeFeedbackPath(null)).toBe("/");
  });

  // R-COM-11
  it("recorta a 200 caracteres", () => {
    expect(normalizeFeedbackPath(`/${"a".repeat(300)}`)).toHaveLength(200);
  });
});

describe("límite por hora", () => {
  const now = new Date("2026-11-12T10:00:00.000Z");

  // R-COM-06
  it("el límite es 10 por hora: el décimo pasa y el undécimo no", () => {
    expect(FEEDBACK_RATE_LIMIT).toBe(10);
    expect(isFeedbackRateLimited(9)).toBe(false);
    expect(isFeedbackRateLimited(10)).toBe(true);
    expect(isFeedbackRateLimited(11)).toBe(true);
  });

  // R-COM-06
  it("la ventana empieza 60 minutos antes", () => {
    expect(feedbackRateWindowStart(now).toISOString()).toBe("2026-11-12T09:00:00.000Z");
  });
});

describe("replyMailto", () => {
  // R-COM-13
  it("apunta al email de la cuenta con el asunto prellenado y codificado", () => {
    const url = replyMailto("marta@ejemplo.es", "¿Cómo repercuto\nel agua?");
    expect(url.startsWith("mailto:marta@ejemplo.es?subject=")).toBe(true);
    const subject = decodeURIComponent(url.split("subject=")[1]!);
    expect(subject).toBe("Re: tu pregunta en portal-pisos (¿Cómo repercuto el agua?)");
  });

  // R-COM-13
  it("recorta el extracto del asunto a 60 caracteres", () => {
    const subject = decodeURIComponent(replyMailto("a@b.es", "x".repeat(300)).split("subject=")[1]!);
    expect(subject).toBe(`Re: tu pregunta en portal-pisos (${"x".repeat(60)})`);
  });
});
