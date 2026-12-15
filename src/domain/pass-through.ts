export type PassThroughLine = { expenseId: string; collectionId: string; amountCents: number };
export type PassThroughSummary = { amountCents: number; collectionIds: string[] };

/**
 * R-MOV-45, R-MOV-46, R-MOV-33: por cada gasto citado, la suma repercutida y los cobros que lo citan
 * (sin repetir, en el orden en que llegan). Un gasto que ninguna linea cita no aparece.
 */
export function summarizePassThrough(lines: PassThroughLine[]): Map<string, PassThroughSummary> {
  const byExpense = new Map<string, PassThroughSummary>();
  for (const line of lines) {
    const current = byExpense.get(line.expenseId) ?? { amountCents: 0, collectionIds: [] };
    current.amountCents += line.amountCents;
    if (!current.collectionIds.includes(line.collectionId)) current.collectionIds.push(line.collectionId);
    byExpense.set(line.expenseId, current);
  }
  return byExpense;
}
