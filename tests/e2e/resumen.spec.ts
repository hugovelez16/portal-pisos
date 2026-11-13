import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, chooseOption, createVerifiedUser } from "./helpers";

async function newUser(page: Page, tag: string) {
  const email = `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, tag);
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function newProperty(page: Page, alias: string) {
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
  return new URL(page.url()).pathname;
}

async function newTransaction(
  page: Page,
  v: { kind: "Gasto" | "Ingreso"; amount: string; date: string; property: string; category: string },
) {
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await page.getByText(v.kind, { exact: true }).first().click();
  await page.getByLabel("Importe (€)").fill(v.amount);
  await page.getByLabel("Fecha").fill(v.date);
  await chooseOption(page.getByLabel("Inmueble"), v.property);
  await chooseOption(page.getByLabel("Categoría"), v.category);
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
}

const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
const year = Number(today.slice(0, 4));

// R-MOV-29, R-MOV-30, R-MOV-31, R-INM-25
test("panel y resumen: totales del mes y del año, comparativa y archivados", async ({ page }) => {
  await newUser(page, "resumen");

  // Cuenta nueva: el panel invita a crear el primer inmueble.
  await expect(page.getByText("Empieza por tu primer piso")).toBeVisible();

  await newProperty(page, "Piso Centro");
  const playaPath = await newProperty(page, "Piso Playa");
  await newTransaction(page, { kind: "Ingreso", amount: "700", date: today, property: "Piso Centro", category: "Alquiler" });
  await newTransaction(page, { kind: "Gasto", amount: "52,5", date: today, property: "Piso Centro", category: "Luz" });
  await newTransaction(page, { kind: "Gasto", amount: "30", date: `${year - 1}-06-15`, property: "Piso Playa", category: "Agua" });

  // Panel: totales del mes y del año en curso (el gasto del año pasado no cuenta).
  await page.goto("/panel", { waitUntil: "networkidle" });
  for (const section of [page.getByRole("region", { name: /^Totales de / }).first(), page.getByRole("region", { name: /^Totales de / }).nth(1)]) {
    await expect(section).toContainText("700,00 €");
    await expect(section).toContainText("52,50 €");
    await expect(section).toContainText("+647,50 €");
  }

  // Resumen: comparativa del año en curso.
  await page.getByRole("link", { name: "Ver resumen" }).click();
  await expect(page).toHaveURL(/\/resumen\?periodo=anio/);
  const table = page.getByRole("table");
  await expect(table.getByRole("row", { name: /Piso Centro/ })).toContainText("+647,50 €");
  await expect(table.getByRole("row", { name: /Piso Playa/ })).toContainText("0,00 €");

  // Año anterior: el gasto de Piso Playa.
  await page.getByRole("link", { name: "Año anterior" }).click();
  await expect(table.getByRole("row", { name: /Piso Playa/ })).toContainText("-30,00 €");
  await expect(table.getByRole("row", { name: /Total/ })).toContainText("-30,00 €");

  // R-MOV-31, R-INM-25: archivado, sigue contando.
  await page.goto(playaPath, { waitUntil: "networkidle" });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("Archivado", { exact: true })).toBeVisible();
  await page.goto(`/resumen?periodo=anio&fecha=${year - 1}`, { waitUntil: "networkidle" });
  await expect(table.getByRole("row", { name: /Piso Playa/ })).toContainText("Archivado");
  await expect(table.getByRole("row", { name: /Piso Playa/ })).toContainText("-30,00 €");

  // Un inmueble, año en curso: desglose mensual y gastos por categoría.
  await page.goto("/resumen", { waitUntil: "networkidle" });
  await chooseOption(page.locator("#resumen-inmueble"), "Piso Centro");
  await page.getByRole("button", { name: "Ver" }).click();
  await expect(page.getByRole("region", { name: "Gastos por categoría" })).toContainText("Luz");
  await expect(page.getByRole("table").getByRole("row")).toHaveCount(13);

  // Mes en curso: lista de movimientos del piso.
  await page.getByRole("link", { name: "Mes", exact: true }).click();
  await expect(page.getByText("+700,00 €")).toBeVisible();
  await expect(page.getByText("-52,50 €")).toBeVisible();
});

// R-MOV-02, R-MOV-03
test("el resumen de un usuario no incluye los datos de otro", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await newUser(owner, "dueno-res");
  await newProperty(owner, "Privado Resumen");
  await newTransaction(owner, { kind: "Ingreso", amount: "999", date: today, property: "Privado Resumen", category: "Alquiler" });
  await owner.goto("/resumen", { waitUntil: "networkidle" });
  await expect(owner.getByRole("table")).toContainText("999,00 €");
  await chooseOption(owner.locator("#resumen-inmueble"), "Privado Resumen");
  const propertyId = await owner.locator("input[name=inmueble]").inputValue();

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await newUser(other, "intruso-res");
  await other.goto(`/resumen?inmueble=${propertyId}`, { waitUntil: "networkidle" });
  await expect(other.getByText("Privado Resumen")).toHaveCount(0);
  await expect(other.getByText("999,00 €")).toHaveCount(0);
  await other.goto("/panel", { waitUntil: "networkidle" });
  await expect(other.getByText("999,00 €")).toHaveCount(0);

  await ownerContext.close();
  await otherContext.close();
});

test("el resumen redirige al login sin sesión", async ({ page }) => {
  await page.goto("/resumen");
  await expect(page).toHaveURL(/\/login$/);
});
