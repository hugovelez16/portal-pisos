import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, chooseOption, createVerifiedUser, disableModuleFor, enableModuleFor, goToNav } from "./helpers";

// El modulo `recibos` nace `hidden` (R-MOD-04): solo el admin lo usa (R-MOD-18), asi que estos tests van con el admin e2e.
test.describe.configure({ mode: "serial" });
test.afterAll(() => disableModuleFor(ADMIN_EMAIL, "recibos"));

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

function iso(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("sv-SE");
}

// R-RCB-01, R-MOD-17
test("recibos responde 404 con el modulo inactivo y sin entrada de menu", async ({ page }) => {
  const email = `recibos-off-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, "Sin Modulo");
  await login(page, email);
  expect((await page.goto("/recibos"))?.status()).toBe(404);
  expect((await page.goto("/recibos/informal?fecha=2026-11-03&importe=10&asunto=a&paga=b&cobra=c"))?.status()).toBe(404);
  await page.goto("/panel");
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Recibos", exact: true })).toHaveCount(0);
});

// R-RCB-05, R-RCB-06, R-RCB-07, R-RCB-08, R-RCB-09, R-RCB-10, R-RCB-11, R-MOV-16
test("generar un recibo informal A7 desde un cobro, retocarlo y tambien en blanco", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await disableModuleFor(ADMIN_EMAIL, "recibos");
  await login(page, ADMIN_EMAIL);

  const alias = `Piso Recibo ${Date.now()}`;
  const tenant = `Lucía Recibo ${Date.now()}`;
  await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Alias").fill(alias);
  await chooseOption(page.getByLabel("Tipo de vía"), "Calle");
  await page.getByLabel("Nombre de la vía").fill("Mayor");
  await page.getByLabel("Número", { exact: true }).fill("12");
  await page.getByLabel("Código postal").fill("28013");
  await page.getByLabel("Municipio").fill("Madrid");
  await page.getByLabel("Provincia").fill("Madrid");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByRole("heading", { name: alias })).toBeVisible();
  const path = new URL(page.url()).pathname;
  await page.goto("/inquilinos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre y apellidos").fill(tenant);
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  await page.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await page.getByLabel(tenant, { exact: true }).check();
  await page.getByLabel("Fecha de inicio").fill(iso(-60));
  await page.getByLabel("Fecha de fin").fill(iso(300));
  await page.getByLabel("Renta mensual (€)").fill("700");
  await page.getByLabel("Agua", { exact: true }).check();
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  await page.getByRole("link", { name: `Registrar cobro de ${tenant}` }).click();
  await page.getByRole("button", { name: "Añadir suministro" }).click();
  await chooseOption(page.getByLabel("Suministro 1", { exact: true }), "Agua");
  await page.getByLabel("Importe del suministro 1 (€)").fill("45");
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page).toHaveURL(/pestana=movimientos$/);

  // R-RCB-08: sin el modulo activo no hay boton.
  // La cuenta admin es compartida: se abre el cobro desde la pestana del inmueble propio.
  await page.getByRole("link", { name: /^Ver Alquiler/ }).click();
  await expect(page).toHaveURL(/\/movimientos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("link", { name: "Generar recibo" })).toHaveCount(0);

  // Con el modulo activo aparece el boton.
  await enableModuleFor(ADMIN_EMAIL, "recibos");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Generar recibo" }).click();
  await expect(page).toHaveURL(/\/recibos\?cobro=/);

  // R-RCB-05, R-RCB-06: formulario prellenado desde el cobro.
  await expect(page.getByLabel("Importe (€)")).toHaveValue("745,00");
  await expect(page.getByLabel("Asunto")).toHaveValue(/^Renta [a-z]+ \d{4} \+ agua repercutida$/);
  await expect(page.getByLabel("Quién paga")).toHaveValue(tenant);
  await expect(page.getByLabel("Quién cobra")).toHaveValue("Admin");

  // R-RCB-07: todo es editable.
  await page.getByLabel("Asunto").fill("Renta y agua");
  await page.getByRole("button", { name: "Generar recibo" }).click();

  // R-RCB-09, R-RCB-10: hoja A7 con los datos y el recuadro de firma; no se guarda nada.
  await expect(page).toHaveURL(/\/recibos\/informal\?/);
  const sheet = page.getByRole("article", { name: "Recibo" });
  await expect(sheet).toContainText("745,00 €");
  await expect(sheet).toContainText("Renta y agua");
  await expect(sheet).toContainText(tenant);
  await expect(sheet).toContainText("Admin");
  await expect(sheet).toContainText("Firma");
  expect(await page.locator("style").evaluateAll((els) => els.some((el) => (el.textContent ?? "").includes("size: A7")))).toBe(true);

  // R-RCB-07: en blanco desde el menu.
  await goToNav(page, "Recibos");
  await expect(page).toHaveURL(/\/recibos$/);
  await expect(page.getByLabel("Importe (€)")).toHaveValue("");
  await expect(page.getByLabel("Asunto")).toHaveValue("");

  // R-RCB-11: importe invalido vuelve al formulario con el error y lo escrito.
  await page.getByLabel("Importe (€)").fill("10,555");
  await page.getByLabel("Asunto").fill("Fianza");
  await page.getByLabel("Quién paga").fill("Ana");
  await page.getByRole("button", { name: "Generar recibo" }).click();
  await expect(page.getByText("El importe debe ser mayor que 0")).toBeVisible();
  await expect(page.getByLabel("Asunto")).toHaveValue("Fianza");
});

// R-RCB-03, R-RCB-04: un cobro ajeno, inexistente o mal formado se trata como inexistente (404).
test("el formulario desde un cobro ajeno o inexistente responde 404", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await enableModuleFor(ADMIN_EMAIL, "recibos");
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  let foreignId = "00000000-0000-4000-8000-000000000000";
  try {
    const [row] = await sql`select t.id from "transaction" t join "user" u on u.id = t.owner_id
      where u.email <> ${ADMIN_EMAIL} and t.lease_id is not null limit 1`;
    if (row) foreignId = String(row.id);
  } finally {
    await sql.end();
  }
  await login(page, ADMIN_EMAIL);
  for (const id of [foreignId, "00000000-0000-4000-8000-000000000001", "no-es-un-uuid"]) {
    expect((await page.goto(`/recibos?cobro=${id}`))?.status()).toBe(404);
  }
});
