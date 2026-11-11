import { describe, expect, it } from "vitest";
import { PASSWORD_MIN_LENGTH, isValidPassword } from "./password";

describe("isValidPassword", () => {
  // R-USR-38
  it("exige 10 caracteres como minimo", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(10);
    expect(isValidPassword("a".repeat(9))).toBe(false);
    expect(isValidPassword("a".repeat(10))).toBe(true);
  });

  // R-USR-38
  it("no impone reglas de composicion", () => {
    expect(isValidPassword("aaaaaaaaaa")).toBe(true);
    expect(isValidPassword("1234567890")).toBe(true);
  });
});
