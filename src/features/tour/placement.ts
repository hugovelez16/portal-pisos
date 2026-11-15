// R-USR-67: coloca el globo del tutorial junto al elemento resaltado sin que se salga de la pantalla.

export type Rect = { top: number; left: number; width: number; height: number };

export const CARD_WIDTH = 320;
/** Altura maxima estimada del globo (titulo, etiqueta, texto de dos frases y botones). */
export const CARD_HEIGHT = 280;
const GAP = 16;
const MARGIN = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

/** Prueba derecha, izquierda, debajo y encima del objetivo; el primer hueco libre gana y el resultado se acota al viewport. */
export function placeCard(rect: Rect | null, vw: number, vh: number): { left: number; top: number } {
  const maxLeft = Math.max(MARGIN, vw - CARD_WIDTH - MARGIN);
  const maxTop = Math.max(MARGIN, vh - CARD_HEIGHT - MARGIN);
  if (!rect) return { left: clamp((vw - CARD_WIDTH) / 2, MARGIN, maxLeft), top: clamp(vh * 0.3, MARGIN, maxTop) };

  const right = rect.left + rect.width + GAP;
  const left = rect.left - GAP - CARD_WIDTH;
  const below = rect.top + rect.height + GAP;
  const above = rect.top - GAP - CARD_HEIGHT;

  let pos: { left: number; top: number };
  if (right + CARD_WIDTH <= vw - MARGIN) pos = { left: right, top: rect.top };
  else if (left >= MARGIN) pos = { left, top: rect.top };
  else if (below + CARD_HEIGHT <= vh - MARGIN) pos = { left: rect.left, top: below };
  else if (above >= MARGIN) pos = { left: rect.left, top: above };
  else pos = { left: right, top: rect.top };
  return { left: clamp(pos.left, MARGIN, maxLeft), top: clamp(pos.top, MARGIN, maxTop) };
}
