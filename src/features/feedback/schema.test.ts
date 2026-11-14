import { describe, expect, it } from "vitest";
import { feedbackSchema } from "./schema";

const valid = { kind: "bug", section: "panel", message: "El panel no carga los avisos", path: "/panel" };

describe("feedbackSchema", () => {
  // R-COM-01
  it("rechaza un tipo que no existe", () => {
    const parsed = feedbackSchema.safeParse({ ...valid, kind: "duda" });
    expect(parsed.success).toBe(false);
  });

  // R-COM-02
  it("un fallo exige una sección válida", () => {
    expect(feedbackSchema.safeParse({ ...valid, section: "" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...valid, section: undefined }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...valid, section: "cocina" }).success).toBe(false);
    expect(feedbackSchema.safeParse(valid).success).toBe(true);
  });

  // R-COM-02
  it("una mejora no pide sección y descarta la que llegue", () => {
    const parsed = feedbackSchema.safeParse({ ...valid, kind: "improvement", section: "panel" });
    expect(parsed.success && parsed.data.section).toBeNull();
    const without = feedbackSchema.safeParse({ ...valid, kind: "improvement", section: undefined });
    expect(without.success && without.data.section).toBeNull();
  });

  // R-COM-01, R-COM-02
  it("una pregunta es válida, no pide sección y descarta la que llegue", () => {
    const parsed = feedbackSchema.safeParse({ ...valid, kind: "question", section: "panel", message: "¿Cómo repercuto el agua?" });
    expect(parsed.success && parsed.data.kind).toBe("question");
    expect(parsed.success && parsed.data.section).toBeNull();
    expect(feedbackSchema.safeParse({ ...valid, kind: "question", section: undefined }).success).toBe(true);
  });

  // R-COM-03
  it("una pregunta exige de 10 a 2000 caracteres", () => {
    expect(feedbackSchema.safeParse({ ...valid, kind: "question", message: "¿Cómo?" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...valid, kind: "question", message: "a".repeat(2001) }).success).toBe(false);
  });

  // R-COM-03
  it("recorta el texto y exige de 10 a 2000 caracteres", () => {
    const trimmed = feedbackSchema.safeParse({ ...valid, message: "   no carga el panel   " });
    expect(trimmed.success && trimmed.data.message).toBe("no carga el panel");
    expect(feedbackSchema.safeParse({ ...valid, message: "         corto" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...valid, message: "a".repeat(2001) }).success).toBe(false);
    expect(feedbackSchema.safeParse({ ...valid, message: undefined }).success).toBe(false);
  });

  // R-COM-11
  it("normaliza la ruta", () => {
    const parsed = feedbackSchema.safeParse({ ...valid, path: "//evil.com" });
    expect(parsed.success && parsed.data.path).toBe("/");
  });
});
