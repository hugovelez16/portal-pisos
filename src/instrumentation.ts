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

/**
 * #211: errores no controlados del servidor (render, server actions, rutas) a PostHog Error
 * Tracking. Solo en Node; un fallo del reporte nunca rompe la peticion.
 */
export async function onRequestError(
  error: unknown,
  request: { path: string; method: string; headers: unknown },
  context: { routerKind: string; routePath: string; routeType: string; renderSource: string },
): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { reportRequestError } = await import("@/server/error-reporting");
    await reportRequestError(error, request, context);
  } catch {
    // El reporte es best effort.
  }
}
