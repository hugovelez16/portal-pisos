import { describe, expect, it } from "vitest";
import { shouldAutoStartTour, stepAfter, stepBefore } from "./tour";

describe("shouldAutoStartTour", () => {
  // R-USR-65
  it("abre el tutorial solo con tourSeenAt vacio", () => {
    expect(shouldAutoStartTour(null)).toBe(true);
  });

  // R-USR-66
  it("no lo abre si ya se vio o se salto", () => {
    expect(shouldAutoStartTour(new Date("2026-11-14T10:00:00Z"))).toBe(false);
  });
});

describe("stepAfter", () => {
  // R-USR-67
  it("avanza al paso siguiente", () => {
    expect(stepAfter(0, 3)).toBe(1);
    expect(stepAfter(1, 3)).toBe(2);
  });

  it("en el ultimo paso termina", () => {
    expect(stepAfter(2, 3)).toBe("done");
  });
});

describe("stepBefore", () => {
  // R-USR-67
  it("retrocede al paso anterior", () => {
    expect(stepBefore(2)).toBe(1);
  });

  it("no baja del primer paso", () => {
    expect(stepBefore(0)).toBe(0);
  });
});
