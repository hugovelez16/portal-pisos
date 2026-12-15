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

async function newTenant(page: Page, name: string) {
  await page.goto("/inquilinos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre y apellidos").fill(name);
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  await expect(page.getByText(name)).toBeVisible();
}

async function fillLease(page: Page, v: { tenant: string | string[]; start: string; end: string; rent: string }) {
  for (const name of Array.isArray(v.tenant) ? v.tenant : [v.tenant]) await page.getByLabel(name, { exact: true }).check();
  await page.getByLabel("Fecha de inicio").fill(v.start);
  await page.getByLabel("Fecha de fin").fill(v.end);
  await page.getByLabel("Renta mensual (€)").fill(v.rent);
}

function iso(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("sv-SE");
}

// R-ALQ-09, R-ALQ-24, R-ALQ-25, R-ALQ-28, R-ALQ-29
test("alta, edicion y archivado de inquilinos con validacion de DNI", async ({ page }) => {
  await newUser(page, "inq");
  await page.goto("/inquilinos/nuevo", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Revisa los");

  await page.getByLabel("Nombre y apellidos").fill("Ana López");
  await chooseOption(page.getByLabel("Tipo de documento"), "DNI");
  await page.getByLabel("Número de documento").fill("12345678A");
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page.getByText("El DNI no es válido")).toBeVisible();

  await expect(page.getByLabel("Número de documento")).toHaveValue("12345678A");
  await page.getByLabel("Número de documento").fill("12345678-z");
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  await expect(page.getByText("DNI 12345678Z")).toBeVisible();

  await page.getByRole("link", { name: /Ana López/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Teléfono").fill("+34 600 123 456");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("+34 600 123 456")).toBeVisible();

  await page.getByRole("link", { name: /Ana López/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("Aún no tienes inquilinos")).toBeVisible();
  await page.getByRole("link", { name: /Archivados/ }).click();
  await expect(page.getByText("Ana López")).toBeVisible();
});

// R-ALQ-11, R-ALQ-12, R-ALQ-29, R-ALQ-31, R-ALQ-32, R-INM-24, R-INM-23
test("contratos: alta, solape, rescision, inquilino archivado y archivado del inmueble", async ({ page }) => {
  await newUser(page, "alq");
  const path = await newProperty(page, "Piso Alquilado");
  await newTenant(page, "Carlos Ruiz");
  await newTenant(page, "Marta Gil");

  await page.goto(path, { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Alquiler" }).click();
  await expect(page.getByText("aún no tiene contratos de alquiler")).toBeVisible();
  await page.getByRole("link", { name: "Añadir contrato" }).click();

  // R-ALQ-11: endDate igual a startDate.
  await fillLease(page, { tenant: "Carlos Ruiz", start: iso(-30), end: iso(-30), rent: "700" });
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page.getByText("La fecha de fin debe ser posterior")).toBeVisible();

  // R-ALQ-12: renta 0.
  await expect(page.getByLabel("Renta mensual (€)")).toHaveValue("700");
  await page.getByLabel("Fecha de fin").fill(iso(335));
  await page.getByLabel("Renta mensual (€)").fill("0");
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page.getByText("La renta debe ser mayor que 0")).toBeVisible();

  await page.getByLabel("Renta mensual (€)").fill("700,50");
  await page.getByLabel("Fianza (€, opcional)").fill("1400");
  await page.getByLabel("Agua").check();
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  await expect(page.getByText("700,50 €")).toBeVisible();
  await expect(page.getByText("Vigente")).toBeVisible();

  // R-ALQ-32: solape permitido (otra habitacion).
  await page.getByRole("link", { name: "Añadir contrato" }).click();
  await fillLease(page, { tenant: "Marta Gil", start: iso(-10), end: iso(355), rent: "400" });
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page.getByText("Vigente")).toHaveCount(2);

  // R-INM-24: con contratos vigentes no se archiva el inmueble.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("contrato de alquiler vigente o futuro")).toBeVisible();

  // R-ALQ-31: rescision fuera de rango y luego correcta (ayer).
  await page.getByRole("link", { name: "Ver contrato de Carlos Ruiz" }).click();
  await expect(page).toHaveURL(/\/alquiler\/[^/]+$/);
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Fecha de rescisión (opcional)").fill(iso(400));
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("La rescisión debe estar entre")).toBeVisible();
  await page.getByLabel("Fecha de rescisión (opcional)").fill(iso(-1));
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Finalizado")).toBeVisible();
  await expect(page.getByText("Vigente")).toHaveCount(1);

  // R-EST-12: "Con contrato vigente" lista a Marta con el inmueble y no a Carlos (contrato finalizado).
  await page.goto("/inquilinos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Con contrato vigente \(1\)/ }).click();
  await expect(page).toHaveURL(/estado=vigentes$/);
  await expect(page.getByText("Marta Gil")).toBeVisible();
  await expect(page.getByText(/Piso Alquilado · /)).toBeVisible();
  await expect(page.getByText("Carlos Ruiz")).toHaveCount(0);

  // Archivar al inquilino de un contrato: no se ofrece en altas nuevas (R-ALQ-29).
  await page.goto("/inquilinos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Carlos Ruiz/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  await page.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await expect(page.getByLabel("Carlos Ruiz")).toHaveCount(0);
  await expect(page.getByLabel("Marta Gil", { exact: true })).toBeVisible();

  // Termina tambien el segundo contrato y archiva el inmueble: ya se puede.
  await page.goto(`${path}?pestana=alquiler`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Ver contrato de Marta Gil" }).click();
  await expect(page).toHaveURL(/\/alquiler\/[^/]+$/);
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Fecha de rescisión (opcional)").fill(iso(-1));
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Vigente")).toHaveCount(0);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("Archivado", { exact: true })).toBeVisible();

  // R-ALQ-15, R-ALQ-16: archivado = solo lectura.
  await page.goto(`${path}?pestana=alquiler`, { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Añadir contrato" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Ver contrato de/ })).toHaveCount(2);
  await expect(page.getByRole("link", { name: /Registrar cobro de/ })).toHaveCount(0);
});

// R-ALQ-03, R-ALQ-04, R-ALQ-05
test("un usuario no ve ni modifica los inquilinos ni contratos de otro", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await newUser(owner, "duena");
  const path = await newProperty(owner, "Privado");
  await newTenant(owner, "Inquilino Secreto");
  await owner.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await fillLease(owner, { tenant: "Inquilino Secreto", start: iso(-5), end: iso(360), rent: "900" });
  await owner.getByRole("button", { name: "Guardar contrato" }).click();
  await owner.getByRole("link", { name: /Ver contrato de Inquilino Secreto/ }).click();
  await expect(owner).toHaveURL(/\/alquiler\/[^/]+$/);
  await owner.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(owner).toHaveURL(/\/alquiler\/[^/]+\/editar$/);
  const leaseEditPath = new URL(owner.url()).pathname;
  await owner.goto("/inquilinos", { waitUntil: "networkidle" });
  await owner.getByRole("link", { name: /Inquilino Secreto/ }).click();
  await expect(owner).toHaveURL(/\/inquilinos\/[^/]+$/);
  await owner.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(owner).toHaveURL(/\/inquilinos\/[^/]+\/editar$/);
  const tenantEditPath = new URL(owner.url()).pathname;

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await newUser(other, "intrusa");
  expect((await other.goto(leaseEditPath))?.status()).toBe(404);
  expect((await other.goto(tenantEditPath))?.status()).toBe(404);
  expect((await other.goto(`${path}?pestana=alquiler`))?.status()).toBe(404);
  await other.goto("/inquilinos", { waitUntil: "networkidle" });
  await expect(other.getByText("Inquilino Secreto")).toHaveCount(0);
  // R-EST-12, R-ALQ-03: el filtro "Con contrato vigente" tampoco muestra inquilinos de otro usuario.
  await other.goto("/inquilinos?estado=vigentes", { waitUntil: "networkidle" });
  await expect(other.getByText("Ningún inquilino tiene un contrato vigente hoy.")).toBeVisible();
  await expect(other.getByText("Inquilino Secreto")).toHaveCount(0);
  await owner.goto("/inquilinos?estado=vigentes", { waitUntil: "networkidle" });
  await expect(owner.getByText("Inquilino Secreto")).toBeVisible();

  // R-ALQ-05: un contrato propio con el tenantId de otro usuario falla como "no existe".
  expect((await other.goto(`${path}/alquiler/nuevo`))?.status()).toBe(404);
  const ownerTenantId = tenantEditPath.split("/")[2]!;
  const otherPath = await newProperty(other, "Piso Intruso");
  await other.goto(`${otherPath}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await other.getByLabel("Fecha de inicio").fill(iso(-5));
  await other.getByLabel("Fecha de fin").fill(iso(360));
  await other.getByLabel("Renta mensual (€)").fill("100");
  await other.locator("form").evaluate((form, id) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "tenantIds";
    input.value = id;
    form.appendChild(input);
  }, ownerTenantId);
  await other.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(other.getByText("Ese inquilino no existe")).toBeVisible();
  await other.goto(`${otherPath}?pestana=alquiler`, { waitUntil: "networkidle" });
  await expect(other.getByText("aún no tiene contratos de alquiler")).toBeVisible();

  // Los datos del dueño no cambian.
  await owner.goto(`${path}?pestana=alquiler`, { waitUntil: "networkidle" });
  await expect(owner.getByText("900,00 €")).toBeVisible();
  await expect(owner.getByText("Inquilino Secreto")).toHaveCount(1);

  await ownerContext.close();
  await otherContext.close();
});

// R-ALQ-17: un contrato con dos inquilinos cotitulares; al menos uno es obligatorio.
test("alta de un contrato con dos inquilinos y edicion para quitar uno", async ({ page }) => {
  await newUser(page, "cotit");
  const path = await newProperty(page, "Piso Pareja");
  await newTenant(page, "Elena Mora");
  await newTenant(page, "Pablo Sanz");

  await page.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await fillLease(page, { tenant: [], start: iso(-5), end: iso(360), rent: "850" });
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page.getByText("Elige al menos un inquilino")).toBeVisible();

  await fillLease(page, { tenant: ["Elena Mora", "Pablo Sanz"], start: iso(-5), end: iso(360), rent: "850" });
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  await expect(page.getByText("Elena Mora, Pablo Sanz")).toBeVisible();
  await expect(page.getByText("850,00 €")).toBeVisible();

  // La ficha de cada inquilino muestra el contrato.
  await page.goto("/inquilinos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Pablo Sanz/ }).click();
  await expect(page.getByRole("link", { name: "Piso Pareja" })).toBeVisible();

  await page.goto(`${path}?pestana=alquiler`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Ver contrato de Elena Mora, Pablo Sanz/ }).click();
  await expect(page).toHaveURL(/\/alquiler\/[^/]+$/);
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Pablo Sanz", { exact: true }).uncheck();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  await expect(page.getByText("Elena Mora, Pablo Sanz")).toHaveCount(0);
  await expect(page.getByText("Elena Mora")).toBeVisible();
});

test("la zona de inquilinos redirige al login sin sesion", async ({ page }) => {
  await page.goto("/inquilinos");
  await expect(page).toHaveURL(/\/login$/);
});
