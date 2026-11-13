import { describe, expect, it } from "vitest";
import { signInMethodsFrom } from "./sign-in-methods";

describe("signInMethodsFrom", () => {
  // R-USR-60: las formas de entrada salen de las cuentas vinculadas
  it("cuenta con contraseña: solo email y contraseña", () => {
    expect(signInMethodsFrom(["credential"])).toEqual({ password: true, google: false });
  });
  it("cuenta solo de Google: sin contraseña", () => {
    expect(signInMethodsFrom(["google"])).toEqual({ password: false, google: true });
  });
  it("cuenta con las dos formas", () => {
    expect(signInMethodsFrom(["google", "credential"])).toEqual({ password: true, google: true });
  });
  it("ignora proveedores desconocidos y sin cuentas", () => {
    expect(signInMethodsFrom(["github"])).toEqual({ password: false, google: false });
    expect(signInMethodsFrom([])).toEqual({ password: false, google: false });
  });
});
