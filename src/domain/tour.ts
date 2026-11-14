/** R-USR-65: el tutorial se abre solo con `tourSeenAt` vacio; R-USR-66: verlo o saltarlo lo rellena. */
export function shouldAutoStartTour(tourSeenAt: Date | null): boolean {
  return tourSeenAt === null;
}

/** R-USR-67: paso siguiente; tras el ultimo, el tutorial termina. */
export function stepAfter(index: number, total: number): number | "done" {
  return index + 1 >= total ? "done" : index + 1;
}

/** R-USR-67: paso anterior; no baja del primero. */
export function stepBefore(index: number): number {
  return Math.max(0, index - 1);
}
