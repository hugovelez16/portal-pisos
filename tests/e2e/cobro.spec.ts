import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, chooseOption, createVerifiedUser, optionTexts } from "./helpers";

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

function iso(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("sv-SE");
}

/** Crea inquilino y contrato vigente que repercute los suministros indicados; devuelve el id del contrato. */
async function newLease(page: Page, path: string, tenant: string, rent: string, services: string[]) {
  await page.goto("/inquilinos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre y apellidos").fill(tenant);
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  await page.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await page.getByLabel(tenant, { exact: true }).check();
  await page.getByLabel("Fecha de inicio").fill(iso(-60));
  await page.getByLabel("Fecha de fin").fill(iso(300));
  await page.getByLabel("Renta mensual (€)").fill(rent);
  for (const service of services) await page.getByLabel(service, { exact: true }).check();
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  const href = await page.getByRole("link", { name: `Registrar cobro de ${tenant}` }).getAttribute("href");
  return href!.split("/")[4]!;
}

/** Crea un contrato de servicio del tipo y proveedor indicados en el inmueble. */
async function newServiceContract(page: Page, path: string, type: string, provider: string) {
  await page.goto(`${path}?pestana=servicios`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Añadir contrato de servicio" }).first().click();
  await chooseOption(page.getByLabel("Tipo de servicio"), type);
  await page.getByLabel("Proveedor").fill(provider);
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=servicios/);
}

async function newExpense(page: Page, v: { amount: string; date: string; property: string; category: string; contract?: string }) {
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await page.getByText("Gasto", { exact: true }).first().click();
  await page.getByLabel("Importe (€)").fill(v.amount);
  await page.getByLabel("Fecha").fill(v.date);
  await chooseOption(page.getByLabel("Inmueble"), v.property);
  await chooseOption(page.getByLabel("Categoría"), v.category);
  if (v.contract) await chooseOption(page.getByLabel("Vincular a (opcional)"), `Servicio: ${v.contract}`);
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
}

// R-MOV-15, R-MOV-16, R-MOV-18, R-MOV-19, R-MOV-20, R-MOV-28, R-MOV-33, R-MOV-34, R-MOV-38, R-ALQ-12
test("cobro con lineas: alta, total, duplicado sin factura y borrado del gasto de origen", async ({ page }) => {
  await newUser(page, "cobro");
  const path = await newProperty(page, "Piso Cobro");
  await newLease(page, path, "Lucía Martín", "700", ["Luz", "Agua"]);
  await newExpense(page, { amount: "52", date: iso(-5), property: "Piso Cobro", category: "Luz" });

  await page.goto(`${path}?pestana=alquiler`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Registrar cobro de Lucía Martín" }).click();

  // R-ALQ-12: la renta base se propone con la del contrato.
  await expect(page.getByLabel("Importe de la renta base (€)")).toHaveValue("700,00");
  await expect(page.getByTestId("collection-total")).toHaveText("700,00 €");

  // R-MOV-17: la linea repercutida lleva importe valido.
  await page.getByRole("button", { name: "Añadir suministro" }).click();
  await chooseOption(page.getByLabel("Suministro 1", { exact: true }), "Luz");
  await page.getByLabel("Importe del suministro 1 (€)").fill("10,555");
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page.getByText("El importe debe ser mayor que 0")).toBeVisible();

  // R-MOV-19, R-MOV-20: factura de origen y diferencia informativa; R-MOV-18: total = suma.
  await chooseOption(page.getByLabel("Factura de origen 1"), /52,00/, false);
  await page.getByLabel("Importe del suministro 1 (€)").fill("45");
  await expect(page.getByText("asumes 7,00 €")).toBeVisible();
  await expect(page.getByTestId("collection-total")).toHaveText("745,00 €");
  await page.getByRole("button", { name: "Guardar cobro" }).click();

  // Aparece en el inmueble y en Movimientos, como ingreso de 745.
  await expect(page).toHaveURL(/pestana=movimientos$/);
  await expect(page.getByText("+745,00 €")).toBeVisible();
  await expect(page.getByText("Cobro de alquiler")).toBeVisible();
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(page.getByText("+745,00 €")).toBeVisible();
  await expect(page.getByText("-52,00 €")).toBeVisible();

  // R-MOV-29, R-MOV-30: el resumen cuenta el cobro completo (745 - 52 = 693).
  await page.goto("/resumen?periodo=anio", { waitUntil: "networkidle" });
  await expect(page.getByText("745,00 €").first()).toBeVisible();

  // Editar: renta base distinta; el total se recalcula (R-MOV-18).
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /^Ver Alquiler/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(page.getByLabel("Factura de origen 1")).not.toHaveText("Sin factura");
  await page.getByLabel("Importe de la renta base (€)").fill("650");
  await page.getByRole("button", { name: "Añadir enlace" }).click();
  await page.getByLabel("Nombre del enlace 1").fill("Recibo");
  await page.getByLabel("Dirección del enlace 1").fill("https://example.com/recibo.pdf");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/pestana=movimientos$/);
  await expect(page.getByText("+695,00 €")).toBeVisible();

  // R-MOV-28: duplicar copia las lineas sin factura de origen.
  await page.getByRole("link", { name: /^Duplicar Alquiler/ }).click();
  await expect(page.getByLabel("Importe del suministro 1 (€)")).toHaveValue("45,00");
  // R-ENL-10: duplicar copia los enlaces.
  await expect(page.getByLabel("Nombre del enlace 1")).toHaveValue("Recibo");
  await expect(page.getByLabel("Factura de origen 1")).toHaveText("Sin factura");
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page.getByText("+695,00 €")).toHaveCount(2);

  // R-MOV-34: borrar el gasto de origen avisa y deja la linea sin enlace.
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /^Ver Luz/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  let message = "";
  page.once("dialog", (dialog) => {
    message = dialog.message();
    void dialog.accept();
  });
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  expect(message).toContain("1 línea de cobro enlazada");
  expect(message).toContain("sin enlace");
  await expect(page.getByText("-52,00 €")).toHaveCount(0);
  await page.getByRole("link", { name: /^Ver Alquiler/ }).first().click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(page.getByLabel("Factura de origen 1")).toHaveText("Sin factura");
});

// R-MOV-45, R-MOV-46, R-MOV-47, R-MOV-33, R-MOV-34
test("la lista marca los gastos repercutidos y el filtro Sin repercutir", async ({ page }) => {
  test.slow();
  await newUser(page, "repercutido");
  const path = await newProperty(page, "Piso Repercutido");
  await newLease(page, path, "Marta Gil", "600", ["Luz"]);
  await newServiceContract(page, path, "Luz", "Iberdrola");
  await newServiceContract(page, path, "Comunidad", "Administración");
  await newExpense(page, { amount: "52", date: iso(-5), property: "Piso Repercutido", category: "Luz", contract: "Luz - Iberdrola" });
  await newExpense(page, { amount: "30", date: iso(-4), property: "Piso Repercutido", category: "Luz", contract: "Luz - Iberdrola" });
  await newExpense(page, { amount: "60", date: iso(-3), property: "Piso Repercutido", category: "Comunidad", contract: "Comunidad - Administración" });

  // R-MOV-47: solo los gastos de un tipo que el piso repercute; la comunidad nunca sale.
  await page.goto("/movimientos?repercusion=sin", { waitUntil: "networkidle" });
  await expect(page.getByText("-52,00 €")).toBeVisible();
  await expect(page.getByText("-30,00 €")).toBeVisible();
  await expect(page.getByText("-60,00 €")).toHaveCount(0);

  // R-MOV-45, R-MOV-46: una linea de 40 que cita el gasto de 52.
  await page.goto(`${path}?pestana=alquiler`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Registrar cobro de Marta Gil" }).click();
  await page.getByRole("button", { name: "Añadir suministro" }).click();
  await page.getByLabel("Importe del suministro 1 (€)").fill("40");
  await chooseOption(page.getByLabel("Factura de origen 1"), /52,00/, false);
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page).toHaveURL(/pestana=movimientos$/);

  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(page.getByText("Repercutido 40,00 € de 52,00 €")).toBeVisible();
  await expect(page.getByText(/^Repercutido [0-9]/)).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Ver cobro" })).toHaveCount(1);

  // R-MOV-47: el gasto ya citado deja de salir; queda el de 30.
  await page.goto("/movimientos?repercusion=sin", { waitUntil: "networkidle" });
  await expect(page.getByText("-30,00 €")).toBeVisible();
  await expect(page.getByText("-52,00 €")).toHaveCount(0);

  // R-MOV-34: borrar el cobro quita la marca sin migracion y el gasto vuelve al filtro.
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /^Ver Alquiler/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByText(/^Repercutido [0-9]/)).toHaveCount(0);
  await page.goto("/movimientos?repercusion=sin", { waitUntil: "networkidle" });
  await expect(page.getByText("-52,00 €")).toBeVisible();
});

// R-MOV-35, R-ALQ-19
test("una linea de un suministro que el contrato no repercute se rechaza", async ({ page }) => {
  await newUser(page, "cobro-tipo");
  const path = await newProperty(page, "Piso Solo Agua");
  const leaseId = await newLease(page, path, "Pablo Ruiz", "500", ["Agua"]);
  await page.goto(`${path}/alquiler/${leaseId}/cobro/nuevo`, { waitUntil: "networkidle" });

  await page.getByRole("button", { name: "Añadir suministro" }).click();
  expect((await optionTexts(page.getByLabel("Suministro 1", { exact: true }))).filter((t) => t === "Gas")).toHaveLength(0);
  // Un cliente manipulado envia "gas" aunque no se ofrezca.
  await page.getByLabel("Importe del suministro 1 (€)").fill("20");
  await page.locator("input[name=lineServiceType]").evaluate((input: HTMLInputElement) => {
    input.value = "gas";
  });
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page.getByText("El contrato no repercute este suministro")).toBeVisible();

  await page.goto(`${path}?pestana=movimientos`, { waitUntil: "networkidle" });
  await expect(page.getByText("aún no tiene movimientos")).toBeVisible();
});

// R-MOV-02, R-MOV-03, R-MOV-04, R-MOV-10, R-MOV-19
test("un usuario no lee ni modifica los cobros de otro ni usa sus facturas o contratos", async ({ browser }) => {
  // Dos usuarios, varios inmuebles, contratos y cobros: en el runner autoalojado agota los 30 s por defecto (#230).
  test.slow();
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await newUser(owner, "cobro-duena");
  const path = await newProperty(owner, "Piso Privado");
  const leaseId = await newLease(owner, path, "Inquilina Privada", "900", ["Luz"]);
  await newExpense(owner, { amount: "80", date: iso(-3), property: "Piso Privado", category: "Luz" });
  await owner.goto(`${path}/alquiler/${leaseId}/cobro/nuevo`, { waitUntil: "networkidle" });
  await owner.getByRole("button", { name: "Añadir suministro" }).click();
  await owner.getByLabel("Importe del suministro 1 (€)").fill("30");
  await chooseOption(owner.getByLabel("Factura de origen 1"), /80,00/, false);
  const expenseId = await owner.locator("input[name=lineSourceExpenseId]").inputValue();
  await owner.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(owner.getByText("+930,00 €")).toBeVisible();
  await owner.getByRole("link", { name: /^Ver Alquiler/ }).click();
  await owner.getByRole("link", { name: "Editar", exact: true }).click();
  const editPath = new URL(owner.url()).pathname;

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await newUser(other, "cobro-intrusa");
  expect((await other.goto(editPath))?.status()).toBe(404);
  expect((await other.goto(`${path}/alquiler/${leaseId}/cobro/nuevo`))?.status()).toBe(404);
  await other.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(other.getByText("930,00 €")).toHaveCount(0);

  // R-MOV-10: un contrato ajeno en un inmueble propio es "no existe".
  const otherPath = await newProperty(other, "Piso Intruso");
  expect((await other.goto(`${otherPath}/alquiler/${leaseId}/cobro/nuevo`))?.status()).toBe(404);

  // R-MOV-03: una factura ajena en un cobro propio falla como "no existe".
  await newLease(other, otherPath, "Inquilino Propio", "400", ["Luz"]);
  await other.goto(`${otherPath}?pestana=alquiler`, { waitUntil: "networkidle" });
  await other.getByRole("link", { name: "Registrar cobro de Inquilino Propio" }).click();
  await other.getByRole("button", { name: "Añadir suministro" }).click();
  await other.getByLabel("Importe del suministro 1 (€)").fill("10");
  await other.locator("input[name=lineSourceExpenseId]").evaluate((input: HTMLInputElement, id) => {
    input.value = id;
  }, expenseId);
  await other.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(other.getByText("Esa factura no existe")).toBeVisible();

  // Los datos de la dueña no cambian.
  await owner.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(owner.getByText("+930,00 €")).toBeVisible();

  await ownerContext.close();
  await otherContext.close();
});
