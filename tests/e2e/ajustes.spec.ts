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

function inDays(days: number): string {
  const date = new Date(new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }) + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Un alquiler que termina en `leaseDays` y un seguro que se renueva en `serviceDays`, insertados en la base. */
async function addContracts(email: string, propertyId: string, leaseDays: number, serviceDays: number) {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [owner] = await sql`select id from "user" where email = ${email}`;
    const [tenant] = await sql`insert into tenant (owner_id, name) values (${owner!.id}, 'Inquilino Aviso') returning id`;
    const [lease] = await sql`insert into lease (owner_id, property_id, start_date, end_date, base_rent_cents)
      values (${owner!.id}, ${propertyId}, ${inDays(-100)}, ${inDays(leaseDays)}, 80000) returning id`;
    await sql`insert into lease_tenant (lease_id, tenant_id, owner_id) values (${lease!.id}, ${tenant!.id}, ${owner!.id})`;
    await sql`insert into service_contract (owner_id, property_id, service_type, provider, holder, renewal_date)
      values (${owner!.id}, ${propertyId}, 'insurance', 'Seguro Aviso', 'owner', ${inDays(serviceDays)})`;
  } finally {
    await sql.end();
  }
}

// R-USR-46, R-USR-47, R-USR-33, R-USR-34, R-ALQ-36, R-SRV-34
test("cambiar la antelación hace aparecer y desaparecer avisos, y cada usuario solo ve los suyos", async ({ page, browser }) => {
  const tag = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const email = `avisos-${tag}@example.com`;
  await createVerifiedUser(email, "Marta");
  const propertyId = await createPropertyFor(email, "Piso Avisos");
  await addContracts(email, propertyId, 30, 120);
  await login(page, email);

  // Con 60 días (por defecto): el alquiler (30) avisa, el seguro (120) no.
  await expect(page.getByRole("region", { name: "Avisos" })).toContainText("Contrato de alquiler");
  await expect(page.getByRole("region", { name: "Avisos" })).not.toContainText("Seguro Aviso");

  // Fuera de rango se rechaza y no cambia nada.
  await page.goto("/ajustes", { waitUntil: "networkidle" });
  await page.getByLabel("Avisarme con").fill("200");
  await page.getByRole("button", { name: "Guardar" }).nth(1).click();
  await expect(page.getByText("Indica un número entero de 7 a 180")).toBeVisible();

  // Con 150 días aparece también el seguro.
  await page.getByLabel("Avisarme con").fill("150");
  await page.getByRole("button", { name: "Guardar" }).nth(1).click();
  await expect(page.getByRole("status")).toHaveText("Guardado");
  await page.goto("/panel");
  await expect(page.getByRole("region", { name: "Avisos" })).toContainText("Seguro Aviso");
  await expect(page.getByRole("region", { name: "Avisos" })).toContainText("150 días de antelación");

  // La pestaña del contrato lo indica.
  await page.goto(`/inmuebles/${propertyId}`);
  await expect(page.getByRole("tab", { name: /Alquiler/ })).toContainText("1 aviso de vencimiento");
  await expect(page.getByRole("tab", { name: /Servicios/ })).toContainText("1 aviso de vencimiento");

  // Con 7 días no avisa ninguno.
  await page.goto("/ajustes", { waitUntil: "networkidle" });
  await page.getByLabel("Avisarme con").fill("7");
  await page.getByRole("button", { name: "Guardar" }).nth(1).click();
  await expect(page.getByRole("status")).toHaveText("Guardado");
  await page.goto("/panel");
  await expect(page.getByRole("region", { name: "Avisos" })).toContainText("No hay contratos por vencer");

  // R-USR-46: el nombre es obligatorio y se recorta.
  await page.goto("/ajustes", { waitUntil: "networkidle" });
  await page.getByRole("region", { name: "Perfil" }).getByLabel("Nombre", { exact: true }).fill("   ");
  await page.getByRole("button", { name: "Guardar" }).first().click();
  await expect(page.getByText("Escribe tu nombre")).toBeVisible();
  await page.getByRole("region", { name: "Perfil" }).getByLabel("Nombre", { exact: true }).fill("  Marta Nueva ");
  await page.getByRole("button", { name: "Guardar" }).first().click();
  await expect(page.getByRole("status")).toHaveText("Guardado");
  await page.goto("/panel");
  await expect(page.getByRole("heading", { name: "Hola, Marta Nueva" })).toBeVisible();

  // R-USR-33: otro usuario no ve avisos de estos contratos.
  const other = `avisos-otro-${tag}@example.com`;
  await createVerifiedUser(other, "Otro");
  await createPropertyFor(other, "Piso Otro");
  const context = await browser.newContext();
  const otherPage = await context.newPage();
  await login(otherPage, other);
  await expect(otherPage.getByRole("region", { name: "Avisos" })).toContainText("No hay contratos por vencer");
  await expect(otherPage.getByText("Seguro Aviso")).toHaveCount(0);
  await expect(otherPage.getByText("Contrato de alquiler")).toHaveCount(0);
  await context.close();
});
