import { describe, expect, it, vi } from "vitest";
import { FIELDS_NOTICE, describeFailure, focusFirstInvalid } from "./form-feedback";

describe("describeFailure", () => {
  it("no hay fallo sin estado, con exito o sin errores", () => {
    expect(describeFailure(null)).toBeNull();
    expect(describeFailure(undefined)).toBeNull();
    expect(describeFailure({ ok: true })).toBeNull();
    expect(describeFailure({ fieldErrors: {} })).toBeNull();
    expect(describeFailure({ fieldErrors: { name: undefined } })).toBeNull();
    expect(describeFailure({ status: "done" })).toBeNull();
  });

  it("con errores de campo, avisa de revisar los campos y pide foco", () => {
    expect(describeFailure({ fieldErrors: { name: "Obligatorio" } })).toEqual({ focus: true, message: FIELDS_NOTICE });
    expect(describeFailure({ fieldErrors: { name: "Obligatorio" }, message: "Otro" })).toEqual({ focus: true, message: FIELDS_NOTICE });
  });

  it("un error general solo lleva el mensaje, sin foco", () => {
    expect(describeFailure({ message: "No se pudo guardar" })).toEqual({ focus: false, message: "No se pudo guardar" });
    expect(describeFailure({ formError: "Clave incorrecta" })).toEqual({ focus: false, message: "Clave incorrecta" });
    expect(describeFailure({ status: "invalid", message: "Enlace caducado" })).toEqual({ focus: false, message: "Enlace caducado" });
  });

  it("un mensaje con ok no es un fallo", () => {
    expect(describeFailure({ ok: true, message: "Hecho" })).toBeNull();
  });
});

function fakeRoot(target: unknown) {
  return { querySelector: vi.fn(() => target) } as unknown as ParentNode;
}

describe("focusFirstInvalid", () => {
  it("busca el primer aria-invalid, le da el foco y hace scroll suave", () => {
    const el = { focus: vi.fn(), scrollIntoView: vi.fn() };
    const root = fakeRoot(el);
    expect(focusFirstInvalid(root, false)).toBe(true);
    expect(root.querySelector).toHaveBeenCalledWith('[aria-invalid="true"]');
    expect(el.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
  });

  it("respeta prefers-reduced-motion", () => {
    const el = { focus: vi.fn(), scrollIntoView: vi.fn() };
    focusFirstInvalid(fakeRoot(el), true);
    expect(el.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "center" });
  });

  it("sin campo invalido no hace nada", () => {
    expect(focusFirstInvalid(fakeRoot(null), false)).toBe(false);
  });
});
