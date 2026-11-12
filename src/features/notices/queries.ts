import { and, eq } from "drizzle-orm";
import { collectNotices, type Notice, type NoticeSource } from "@/domain/expiry-notice";
import { getExpiryNoticeDays } from "@/features/account/queries";
import { requireUser } from "@/server/auth/authorization";
import { getDb } from "@/server/db/client";
import { lease, property, serviceContract } from "@/server/db/schema";

/** Hoy como `AAAA-MM-DD` (hora de Espana). */
export function todayInSpain(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
}

/**
 * R-USR-32: los avisos se calculan al mostrar la pagina (sin email ni cron, ADR-0004).
 * R-USR-33: solo contratos del usuario de la sesion. R-USR-47: ventana segun su antelacion.
 */
export async function listNotices(): Promise<{ notices: Notice[]; days: number }> {
  const actor = await requireUser();
  const db = getDb();
  const days = await getExpiryNoticeDays();
  const today = todayInSpain();
  const [leases, services] = await Promise.all([
    db
      .select({
        id: lease.id,
        propertyId: lease.propertyId,
        propertyAlias: property.alias,
        archivedAt: property.archivedAt,
        startDate: lease.startDate,
        endDate: lease.endDate,
        terminationDate: lease.terminationDate,
      })
      .from(lease)
      .innerJoin(property, and(eq(property.id, lease.propertyId), eq(property.ownerId, actor.id)))
      .where(eq(lease.ownerId, actor.id)),
    db
      .select({
        id: serviceContract.id,
        propertyId: serviceContract.propertyId,
        propertyAlias: property.alias,
        archivedAt: property.archivedAt,
        provider: serviceContract.provider,
        renewalDate: serviceContract.renewalDate,
        endDate: serviceContract.endDate,
      })
      .from(serviceContract)
      .innerJoin(property, and(eq(property.id, serviceContract.propertyId), eq(property.ownerId, actor.id)))
      .where(eq(serviceContract.ownerId, actor.id)),
  ]);
  const sources: NoticeSource[] = [
    ...leases.map((row) => ({ kind: "lease" as const, label: "Contrato de alquiler", ...row })),
    ...services.map(({ provider, ...row }) => ({ kind: "service" as const, label: provider, ...row })),
  ];
  return { notices: collectNotices(sources, today, days), days };
}
