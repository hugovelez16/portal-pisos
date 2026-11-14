import { describe, expect, it } from "vitest";
import { TOUR_STEPS } from "./steps";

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
});
