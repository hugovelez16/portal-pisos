import { describe, expect, it } from "vitest";
import { CARD_HEIGHT, CARD_WIDTH, placeCard } from "./placement";

const MARGIN = 16;

function inside(p: { left: number; top: number }, vw: number, vh: number) {
  return p.left >= MARGIN && p.top >= MARGIN && p.left + CARD_WIDTH <= vw - MARGIN && p.top + CARD_HEIGHT <= vh - MARGIN;
}

describe("placeCard", () => {
  // R-USR-67: el globo nunca se sale de la pantalla.
  it("coloca el globo a la izquierda si el objetivo esta en la esquina inferior derecha", () => {
    const rect = { top: 820, left: 1340, width: 56, height: 56 };
    const p = placeCard(rect, 1440, 900);
    expect(inside(p, 1440, 900)).toBe(true);
    expect(p.left + CARD_WIDTH).toBeLessThanOrEqual(rect.left);
  });

  it("coloca el globo a la derecha si cabe", () => {
    const rect = { top: 100, left: 20, width: 200, height: 300 };
    const p = placeCard(rect, 1440, 900);
    expect(p.left).toBe(rect.left + rect.width + 16);
    expect(inside(p, 1440, 900)).toBe(true);
  });

  it("coloca el globo debajo o encima si el objetivo ocupa todo el ancho", () => {
    const rect = { top: 100, left: 10, width: 1420, height: 60 };
    const p = placeCard(rect, 1440, 900);
    expect(inside(p, 1440, 900)).toBe(true);
  });

  it("queda dentro con viewports estrechos y sin objetivo", () => {
    expect(inside(placeCard({ top: 500, left: 300, width: 56, height: 56 }, 800, 600), 800, 600)).toBe(true);
    expect(inside(placeCard(null, 1024, 768), 1024, 768)).toBe(true);
  });
});
