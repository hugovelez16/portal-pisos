/**
 * Siembra la cuenta de demo (issue #120). Solo local o dev; idempotente: borra la cuenta de demo
 * (y todo lo suyo, por cascada) y la vuelve a crear con fechas relativas a hoy.
 * Uso: `DEMO_PASSWORD=<clave> npm run db:seed-demo` (o `./bin/seed-demo` con Docker).
 */
import { hashPassword } from "better-auth/crypto";
import { randomBytes, randomUUID } from "node:crypto";
import { eq, isNull } from "drizzle-orm";
import { createDatabase } from "@/server/db/client";
import * as s from "@/server/db/schema";
import { buildDemoData, DEMO_EMAIL } from "@/server/demo/demo-data";
import { assertDemoSeedAllowed } from "@/server/demo/demo-guard";

async function main(): Promise<void> {
  assertDemoSeedAllowed(process.env);
  const { db, client } = createDatabase(process.env.DATABASE_URL!);
  try {
    const today = new Date().toISOString().slice(0, 10);
    const data = buildDemoData(today);
    // Sin contrasena en el repo: la de DEMO_PASSWORD o una aleatoria por ejecucion, que se imprime.
    const demoPassword = process.env.DEMO_PASSWORD || randomBytes(12).toString("base64url");
    const password = await hashPassword(demoPassword);

    await db.transaction(async (tx) => {
      // Idempotencia: la cuenta anterior se borra y las filas dependientes caen en cascada (R-INM-27).
      await tx.delete(s.user).where(eq(s.user.email, DEMO_EMAIL));

      const userId = randomUUID();
      await tx.insert(s.user).values({ id: userId, name: data.user.name, email: DEMO_EMAIL, emailVerified: true, tourSeenAt: new Date() });
      await tx.insert(s.account).values({ id: randomUUID(), accountId: userId, providerId: "credential", userId, password });

      const categories = new Map(
        (await tx.select().from(s.category).where(isNull(s.category.ownerId))).map((c) => [c.code!, c.id]),
      );
      const roles = new Map(
        (await tx.select().from(s.contactRole).where(isNull(s.contactRole.ownerId))).map((r) => [r.code!, r.id]),
      );

      const propertyIds = new Map<string, string>();
      for (const p of data.properties) {
        const [row] = await tx
          .insert(s.property)
          .values({ ownerId: userId, ...p, block: null, addressExtra: null, deedUrl: null })
          .returning({ id: s.property.id });
        propertyIds.set(p.key, row!.id);
      }

      const tenantIds = new Map<string, string>();
      for (const t of data.tenants) {
        const [row] = await tx
          .insert(s.tenant)
          .values({ ownerId: userId, name: t.name, idType: t.idType, idNumber: t.idNumber, phone: t.phone, email: t.email })
          .returning({ id: s.tenant.id });
        tenantIds.set(t.key, row!.id);
      }

      const contactIds = new Map<string, string>();
      for (const c of data.contacts) {
        const [row] = await tx
          .insert(s.contact)
          .values({ ownerId: userId, name: c.name, roleId: roles.get(c.roleCode)!, phone: c.phone, email: c.email })
          .returning({ id: s.contact.id });
        contactIds.set(c.key, row!.id);
        await tx
          .insert(s.propertyContact)
          .values(c.propertyKeys.map((key) => ({ contactId: row!.id, propertyId: propertyIds.get(key)!, ownerId: userId })));
      }

      const contractIds = new Map<string, string>();
      for (const c of data.serviceContracts) {
        const [row] = await tx
          .insert(s.serviceContract)
          .values({
            ownerId: userId,
            propertyId: propertyIds.get(c.propertyKey)!,
            serviceType: c.serviceType,
            provider: c.provider,
            contractNumber: c.contractNumber,
            holder: c.holder,
            tenantId: c.tenantKey ? tenantIds.get(c.tenantKey)! : null,
            holderName: c.holderName,
            contactId: c.contactKey ? contactIds.get(c.contactKey)! : null,
            referenceAmountCents: c.referenceAmountCents,
            periodicity: c.periodicity,
            startDate: c.startDate,
            endDate: c.endDate,
            renewalDate: c.renewalDate,
          })
          .returning({ id: s.serviceContract.id });
        contractIds.set(c.key, row!.id);
      }

      const leaseIds = new Map<string, string>();
      for (const l of data.leases) {
        const [row] = await tx
          .insert(s.lease)
          .values({
            ownerId: userId,
            propertyId: propertyIds.get(l.propertyKey)!,
            startDate: l.startDate,
            endDate: l.endDate,
            terminationDate: l.terminationDate,
            baseRentCents: l.baseRentCents,
            depositCents: l.depositCents,
            passThroughServiceTypes: l.passThroughServiceTypes,
          })
          .returning({ id: s.lease.id });
        leaseIds.set(l.key, row!.id);
        await tx
          .insert(s.leaseTenant)
          .values(l.tenantKeys.map((key) => ({ leaseId: row!.id, tenantId: tenantIds.get(key)!, ownerId: userId })));
      }

      // Primero los movimientos (los gastos de origen deben existir antes de las lineas).
      const txIds = new Map<string, string>();
      for (const t of data.transactions) {
        const [row] = await tx
          .insert(s.transaction)
          .values({
            ownerId: userId,
            propertyId: propertyIds.get(t.propertyKey)!,
            kind: t.kind,
            date: t.date,
            amountCents: t.amountCents,
            categoryId: categories.get(t.categoryCode)!,
            leaseId: t.leaseKey ? leaseIds.get(t.leaseKey)! : null,
            serviceContractId: t.serviceContractKey ? contractIds.get(t.serviceContractKey)! : null,
            notes: t.notes,
          })
          .returning({ id: s.transaction.id });
        txIds.set(t.key, row!.id);
      }
      for (const t of data.transactions) {
        if (t.lines.length === 0) continue;
        await tx.insert(s.rentCollectionLine).values(
          t.lines.map((line, position) => ({
            transactionId: txIds.get(t.key)!,
            lineType: line.lineType,
            amountCents: line.amountCents,
            serviceType: line.serviceType,
            sourceExpenseId: line.sourceKey ? txIds.get(line.sourceKey)! : null,
            position,
          })),
        );
      }

      // Plantillas recurrentes (#21): dejan pendientes en el panel y en movimientos (R-REC-17).
      for (const r of data.recurringTemplates) {
        await tx.insert(s.recurringTemplate).values({
          ownerId: userId,
          propertyId: propertyIds.get(r.propertyKey)!,
          kind: r.kind,
          categoryId: categories.get(r.categoryCode)!,
          amountCents: r.amountCents,
          periodicity: r.periodicity,
          dayOfMonth: r.dayOfMonth,
          startDate: r.startDate,
          serviceContractId: r.serviceContractKey ? contractIds.get(r.serviceContractKey)! : null,
          leaseId: r.leaseKey ? leaseIds.get(r.leaseKey)! : null,
          notes: r.notes,
          nextDate: r.nextDate,
        });
      }
    });

    // Comprobacion: mismos datos, una sola cuenta de demo.
    const [{ n }] = (await client`select count(*)::int as n from "user" where email = ${DEMO_EMAIL}`) as [{ n: number }];
    console.log(`[INFO] Cuenta de demo lista (${n}): ${DEMO_EMAIL} / ${demoPassword}`);
    console.log(
      `[INFO] ${data.properties.length} inmuebles, ${data.tenants.length} inquilinos, ${data.contacts.length} contactos, ` +
        `${data.serviceContracts.length} contratos de servicio, ${data.leases.length} contratos de alquiler, ` +
        `${data.transactions.length} movimientos, ${data.recurringTemplates.length} plantillas recurrentes.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  console.error(`[ERROR] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
