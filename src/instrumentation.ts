/**
 * Hook de arranque de Next.js. R-USR-42: arranca la purga de cuentas con borrado vencido
 * (al arrancar y cada hora). Solo en el runtime de Node y nunca durante `next build`.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { startScheduledAccountPurge } = await import("@/server/account-purge");
  startScheduledAccountPurge();
}
