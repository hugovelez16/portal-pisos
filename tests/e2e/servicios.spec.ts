import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { PASSWORD, chooseOption, createPropertyFor, createVerifiedUser, optionTexts } from "./helpers";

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

async function createContact(page: Page, name: string) {
  await page.goto("/contactos/nuevo");
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Teléfono").fill("600 123 456");
  await page.getByRole("button", { name: "Guardar contacto" }).click();
  await expect(page).toHaveURL(/\/contactos$/);
}

async function contractIdFor(email: string): Promise<string> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`select s.id from service_contract s join "user" u on u.id = s.owner_id where u.email = ${email} limit 1`;
    return String(row!.id);
  } finally {
    await sql.end();
  }
}

// R-SRV-04, R-SRV-07, R-SRV-17, R-SRV-23, R-SRV-24, R-SRV-32, R-MOV-09, R-MOV-10, R-MOV-11, R-CON-18, R-INM-14
test("alta, enlace de un gasto, baja y borrado rechazado de un contrato de servicio", async ({ page }) => {
  const email = await newUser(page, "serv");
  await createContact(page, "Administradora Lola");
  const propertyId = await createPropertyFor(email, "Piso Servicios");
  await createPropertyFor(email, "Otro piso");

  await page.goto(`/inmuebles/${propertyId}?pestana=servicios`, { waitUntil: "networkidle" });
  await expect(page.getByText("Este inmueble aún no tiene contratos de servicio.")).toBeVisible();
  await page.getByRole("link", { name: "Añadir contrato de servicio" }).click();

  // R-SRV-07, R-SRV-23: tipo y proveedor obligatorios.
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Revisa los");
  await expect(page.getByText("Indica el proveedor")).toBeVisible();

  await chooseOption(page.getByLabel("Tipo de servicio"), "Luz");
  await page.getByLabel("Proveedor").fill("  Iberdrola  ");
  await chooseOption(page.getByLabel("Contacto de la agenda (opcional)"), "Administradora Lola");
  await chooseOption(page.getByLabel("Titular"), "Otra persona");
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  // R-SRV-26: otra persona exige nombre.
  await expect(page.getByText("Indica el nombre del titular")).toBeVisible();
  await page.getByLabel("Nombre del titular").fill("Pepe");
  await page.getByRole("button", { name: "Guardar contrato" }).click();

  await expect(page).toHaveURL(/pestana=servicios/);
  await expect(page.getByText("Luz · Iberdrola")).toBeVisible();
  await expect(page.getByText("Otra persona: Pepe")).toBeVisible();
  await expect(page.getByText("Administradora Lola")).toBeVisible();
  await expect(page.getByText("Vigente")).toBeVisible();

  // R-MOV-09, R-MOV-10: el gasto enlaza un contrato del mismo inmueble.
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Importe (€)").fill("45,10");
  await page.getByLabel("Fecha").fill("2026-11-01");
  await chooseOption(page.getByLabel("Inmueble"), "Otro piso");
  expect((await optionTexts(page.getByLabel("Contrato de servicio (opcional)"))).filter((t) => t.includes("Iberdrola"))).toHaveLength(0);
  await chooseOption(page.getByLabel("Inmueble"), "Piso Servicios");
  await chooseOption(page.getByLabel("Categoría"), /Luz/);
  await chooseOption(page.getByLabel("Contrato de servicio (opcional)"), "Luz - Iberdrola");
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);

  // R-SRV-32: con movimientos enlazados no se borra.
  await page.goto(`/inmuebles/${propertyId}?pestana=servicios`, { waitUntil: "networkidle" });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: /Borrar Luz de Iberdrola/ }).click();
  await expect(page.getByText("tiene movimientos enlazados y no se puede borrar")).toBeVisible();

  // R-SRV-17: la baja no borra nada; R-MOV-11: el enlace se conserva y se puede seguir eligiendo.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: /Dar de baja Luz de Iberdrola/ }).click();
  // R-SRV-16: con endDate hoy sigue vigente hasta el final del dia; la baja queda anotada.
  await expect(page.getByText(/baja \d{2}\/\d{2}\/\d{4}/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Dar de baja Luz de Iberdrola/ })).toHaveCount(0);
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Ver Luz/ }).first().click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(page.locator("input[name=serviceContractId]")).toHaveValue(await contractIdFor(email));

  // R-INM-14: el inmueble con un contrato de servicio no se borra.
  await page.goto(`/inmuebles/${propertyId}`, { waitUntil: "networkidle" });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page.getByText("tiene datos asociados")).toBeVisible();

  // R-CON-18: borrar el contacto deja el contrato sin contacto.
  await page.goto("/contactos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Administradora Lola" }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar contacto" }).click();
  await expect(page).toHaveURL(/\/contactos$/);
  await page.goto(`/inmuebles/${propertyId}?pestana=servicios`, { waitUntil: "networkidle" });
  await expect(page.getByText("Luz · Iberdrola")).toBeVisible();
  await expect(page.getByText("Administradora Lola")).toHaveCount(0);
});

// R-SRV-04, R-SRV-05, R-SRV-06: un usuario no ve ni toca los contratos de otro.
test("un usuario no accede a los contratos de servicio de otro", async ({ page, browser, baseURL }) => {
  const email = await newUser(page, "dueno");
  const propertyId = await createPropertyFor(email, "Piso Ajeno");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  let contractId: string;
  try {
    const [row] = await sql`insert into service_contract (owner_id, property_id, service_type, provider, holder)
      select id, ${propertyId}, 'gas', 'Naturgy', 'owner' from "user" where email = ${email} returning id`;
    contractId = String(row!.id);
  } finally {
    await sql.end();
  }

  const intruder = `intruso-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(intruder, "intruso");
  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await login(other, intruder);
  expect((await other.goto(`/inmuebles/${propertyId}/servicios/${contractId}/editar`))?.status()).toBe(404);
  expect((await other.goto(`/inmuebles/${propertyId}/servicios/nuevo`))?.status()).toBe(404);
  await context.close();
});
