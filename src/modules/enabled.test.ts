import { describe, expect, it } from "vitest";
import { isModuleEnabled } from "./enabled";

describe("isModuleEnabled", () => {
  // R-MOD-19
  it("dice si el codigo esta entre los modulos activos del usuario", () => {
    expect(isModuleEnabled(["recibos"], "recibos")).toBe(true);
    expect(isModuleEnabled(["recibos"], "otro")).toBe(false);
    expect(isModuleEnabled([], "recibos")).toBe(false);
  });
});
