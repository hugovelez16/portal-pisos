import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { PASSWORD, chooseOption, createPropertyFor, createVerifiedUser } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function newUser(page: Page, tag: string): Promise<string> {
  const email = `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, tag);
  await login(page, email);
  return email;
}

function today(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
}

/** Dia 1 del mes desplazado `offset` meses respecto al actual (AAAA-MM-01). */
function firstOfMonth(offset: number): string {
  const [year, month] = today().split("-").map(Number);
  const date = new Date(Date.UTC(year!, month! - 1 + offset, 1));
  return date.toISOString().slice(0, 10);
}

function display(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

/** Crea un inquilino y un contrato de alquiler vigente directamente en la base. */
async function createLeaseFor(email: string, propertyId: string, tenantName: string, baseRentCents: number): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [tenant] = await sql`insert into "tenant" (owner_id, name)
      select id, ${tenantName} from "user" where email = ${email} returning id`;
    const [lease] = await sql`insert into "lease" (owner_id, property_id, start_date, end_date, base_rent_cents)
      select id, ${propertyId}, ${firstOfMonth(-1)}, ${firstOfMonth(12)}, ${baseRentCents}
      from "user" where email = ${email} returning id`;
    await sql`insert into "lease_tenant" (lease_id, tenant_id, owner_id)
      select ${lease!.id}, ${tenant!.id}, id from "user" where email = ${email}`;
  } finally {
    await sql.end();
  }
}

async function transactionCount(email: string): Promise<number> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`select count(*)::int as total from "transaction" t join "user" u on u.id = t.owner_id where u.email = ${email}`;
    return Number(row!.total);
  } finally {
    await sql.end();
  }
}

// R-REC-01, R-REC-15, R-REC-17, R-REC-18, R-REC-19, R-REC-21, R-REC-22, R-REC-23, R-REC-25
test("plantilla de gasto: pendientes atrasados, confirmar editando, omitir y pausar", async ({ page }) => {
  const email = await newUser(page, "recurrente");
  const propertyId = await createPropertyFor(email, "Piso Recurrente");
  const start = firstOfMonth(-2);

  await page.goto(`/movimientos/recurrentes/nueva?inmueble=${propertyId}`, { waitUntil: "networkidle" });
  await chooseOption(page.getByLabel("Categoría"), "Comunidad");
  await page.getByLabel("Importe (€)").fill("60");
  await page.getByLabel("Día del mes").fill("1");
  await page.getByLabel("Primera fecha").fill(start);
  await page.getByRole("button", { name: "Guardar plantilla" }).click();
  await expect(page).toHaveURL(/\/movimientos\/recurrentes$/);
  await expect(page.getByRole("button", { name: "Pausar Comunidad" })).toBeVisible();

  // R-REC-19: crear la plantilla no apunta nada.
  expect(await transactionCount(email)).toBe(0);

  // R-REC-20: las pendientes no suman en los resumenes.
  await page.goto("/resumen?periodo=anio", { waitUntil: "networkidle" });
  await expect(page.getByText("60,00 €")).toHaveCount(0);

  // R-REC-18: tres meses vencidos, uno por periodo; solo el mas antiguo se confirma u omite.
  await page.goto("/panel", { waitUntil: "networkidle" });
  const pending = page.getByRole("region", { name: "Pendientes" });
  await expect(pending.getByRole("listitem")).toHaveCount(3);
  await expect(pending.getByRole("link", { name: /^Confirmar/ })).toHaveCount(1);

  // R-REC-21: formulario prellenado y editable; R-REC-22: guardar crea y avanza.
  await pending.getByRole("link", { name: `Confirmar Comunidad del ${display(start)}` }).click();
  await expect(page.getByRole("heading", { name: "Confirmar apunte recurrente" })).toBeVisible();
  const confirmUrl = page.url();
  await expect(page.getByLabel("Importe (€)")).toHaveValue("60,00");
  await expect(page.getByLabel("Fecha")).toHaveValue(start);
  await page.getByLabel("Importe (€)").fill("61");
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByText("-61,00 €")).toBeVisible();
  expect(await transactionCount(email)).toBe(1);

  // R-REC-22: la misma ocurrencia no se confirma dos veces.
  await page.goto(confirmUrl, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Esa ocurrencia ya no está pendiente" })).toBeVisible();
  expect(await transactionCount(email)).toBe(1);

  // R-REC-23: omitir avanza sin crear.
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  const list = page.getByRole("region", { name: "Pendientes" });
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await list.getByRole("button", { name: `Omitir Comunidad del ${display(firstOfMonth(-1))}` }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  expect(await transactionCount(email)).toBe(1);

  // R-REC-25: pausada no propone; al reanudar vuelve la pendiente.
  await page.goto("/movimientos/recurrentes", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Pausar Comunidad" }).click();
  await expect(page.getByText("Pausada")).toBeVisible();
  await expect(page.getByRole("region", { name: "Pendientes" })).toHaveCount(0);
  await page.getByRole("button", { name: "Reanudar Comunidad" }).click();
  await expect(page.getByRole("region", { name: "Pendientes" }).getByRole("listitem")).toHaveCount(1);

  // R-REC-29: borrar la plantilla no toca el movimiento ya confirmado.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar Comunidad" }).click();
  await expect(page.getByText("Aún no tienes plantillas")).toBeVisible();
  expect(await transactionCount(email)).toBe(1);
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(page.getByText("-61,00 €")).toBeVisible();
});

// R-REC-27, R-SRV-14
test("hacer recurrente un contrato de servicio prellena la plantilla", async ({ page }) => {
  const email = await newUser(page, "recurrente-servicio");
  const propertyId = await createPropertyFor(email, "Piso Servicio");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  await sql`insert into "service_contract" (owner_id, property_id, service_type, provider, holder, reference_amount_cents, periodicity)
    select id, ${propertyId}, 'community', 'Fincas Sol', 'owner', 6000, 'quarterly' from "user" where email = ${email}`;
  await sql`insert into "service_contract" (owner_id, property_id, service_type, provider, holder)
    select id, ${propertyId}, 'water', 'Canal', 'owner' from "user" where email = ${email}`;
  await sql.end();

  await page.goto(`/inmuebles/${propertyId}?pestana=servicios`, { waitUntil: "networkidle" });
  // Sin importe de referencia ni periodicidad no se ofrece.
  await expect(page.getByRole("link", { name: "Hacer recurrente Agua de Canal" })).toHaveCount(0);
  await page.getByRole("link", { name: "Hacer recurrente Comunidad de Fincas Sol" }).click();
  await expect(page.getByLabel("Importe (€)")).toHaveValue("60,00");
  await expect(page.getByLabel("Periodicidad")).toHaveText(/Trimestral/);
  await expect(page.getByLabel("Categoría")).toHaveText(/Comunidad/);
  await expect(page.getByLabel("Contrato de servicio")).toHaveText(/Comunidad - Fincas Sol/);
  await page.getByRole("button", { name: "Guardar plantilla" }).click();
  await expect(page).toHaveURL(/\/movimientos\/recurrentes$/);
  await expect(page.getByText("Comunidad · Comunidad - Fincas Sol").first()).toBeVisible();
  await expect(page.getByText("Trimestral, día")).toBeVisible();
});

// R-REC-12, R-REC-24, R-REC-28, R-REC-02, R-REC-04
test("plantilla de alquiler desde el contrato: confirma un cobro con la renta base", async ({ page, browser }) => {
  const email = await newUser(page, "recurrente-alquiler");
  const propertyId = await createPropertyFor(email, "Piso Renta");
  await createLeaseFor(email, propertyId, "Lucía Martín", 70000);

  await page.goto(`/inmuebles/${propertyId}?pestana=alquiler`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Hacer recurrente el cobro de Lucía Martín" }).click();
  await expect(page.getByRole("heading", { name: "Cobro recurrente del alquiler" })).toBeVisible();
  await expect(page.getByText("700,00 € al mes")).toBeVisible();
  await page.getByRole("button", { name: "Guardar plantilla" }).click();
  await expect(page).toHaveURL(/\/movimientos\/recurrentes$/);

  // Primera fecha = hoy: pendiente ya.
  await page.goto("/panel", { waitUntil: "networkidle" });
  const pending = page.getByRole("region", { name: "Pendientes" });
  await expect(pending.getByText("Alquiler · Lucía Martín")).toBeVisible();
  await pending.getByRole("link", { name: /^Confirmar Alquiler/ }).click();
  await expect(page.getByRole("heading", { name: "Confirmar cobro recurrente" })).toBeVisible();
  await expect(page.getByLabel("Importe de la renta base (€)")).toHaveValue("700,00");
  await expect(page.getByTestId("collection-total")).toHaveText("700,00 €");
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page).toHaveURL(/pestana=movimientos$/);
  await expect(page.getByText("+700,00 €")).toBeVisible();
  await page.goto("/panel", { waitUntil: "networkidle" });
  await expect(page.getByRole("region", { name: "Pendientes" })).toHaveCount(0);

  // R-REC-02, R-REC-04: otro usuario no ve la plantilla ni puede editarla.
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  const [template] = await sql`select t.id from recurring_template t join "user" u on u.id = t.owner_id where u.email = ${email}`;
  await sql.end();
  const other = await browser.newPage();
  await newUser(other, "recurrente-otro");
  await other.goto("/movimientos/recurrentes", { waitUntil: "networkidle" });
  await expect(other.getByText("Aún no tienes plantillas")).toBeVisible();
  const response = await other.goto(`/movimientos/recurrentes/${template!.id}/editar`);
  expect(response?.status()).toBe(404);
  await other.close();
});
