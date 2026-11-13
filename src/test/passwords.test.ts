import { describe, expect, it } from "vitest";
import { isValidPassword } from "@/domain/password";
import { testPassword } from "./passwords";

describe("testPassword", () => {
  // R-USR-38
  it("genera contrasenas que cumplen el minimo", () => {
    expect(isValidPassword(testPassword())).toBe(true);
  });

  it("devuelve un valor distinto en cada llamada", () => {
    const values = new Set(Array.from({ length: 20 }, () => testPassword()));
    expect(values.size).toBe(20);
  });
});
