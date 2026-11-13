import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { PASSWORD, createPropertyFor, createVerifiedUser } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function insertTransaction(email: string, alias: string, v: { date: string; cents: number; notes: string }) {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`insert into "transaction" (owner_id, property_id, kind, date, amount_cents, category_id, notes)
      select u.id, p.id, 'expense', ${v.date}, ${v.cents}, (select id from category where code is not null and kind = 'expense' limit 1), ${v.notes}
      from "user" u join property p on p.owner_id = u.id where u.email = ${email} and p.alias = ${alias}`;
  } finally {
    await sql.end();
  }
}

// R-MOV-32, R-MOV-02
test("exportar CSV descarga solo los movimientos del filtro y del usuario", async ({ page }) => {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const mine = `csv-${tag}@example.com`;
  const other = `csv-otro-${tag}@example.com`;
  await createVerifiedUser(mine, "csv");
  await createVerifiedUser(other, "otro");
  await createPropertyFor(mine, "Piso CSV");
  await createPropertyFor(other, "Piso Ajeno");
  await insertTransaction(mine, "Piso CSV", { date: "2026-03-05", cents: 123450, notes: "enero; febrero" });
  await insertTransaction(mine, "Piso CSV", { date: "2026-03-20", cents: 5000, notes: "=SUMA(A1)" });
  await insertTransaction(mine, "Piso CSV", { date: "2025-12-01", cents: 999, notes: "fuera del filtro" });
  await insertTransaction(other, "Piso Ajeno", { date: "2026-03-10", cents: 777, notes: "ajeno" });

  await login(page, mine);
  await page.goto("/movimientos?desde=2026-01-01&hasta=2026-12-31", { waitUntil: "networkidle" });
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Exportar CSV" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^movimientos-\d{4}-\d{2}-\d{2}\.csv$/);
  const text = await readFile((await download.path())!, "utf8");

  expect(text.startsWith("﻿")).toBe(true);
  const lines = text.slice(1).split("\r\n");
  expect(lines[0]).toBe("fecha;inmueble;tipo;categoría;importe;contrato enlazado;justificante;notas");
  expect(lines.filter(Boolean)).toHaveLength(3);
  expect(text).toContain('2026-03-05;Piso CSV;Gasto;');
  expect(text).toContain(";1234,50;;;\"enero; febrero\"");
  expect(text).toContain(";'=SUMA(A1)");
  expect(text).not.toContain("fuera del filtro");
  expect(text).not.toContain("ajeno");
  expect(text).not.toContain("Piso Ajeno");
});
