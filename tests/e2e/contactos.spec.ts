import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, chooseOption, createPropertyFor, createVerifiedUser, goToNav, optionTexts } from "./helpers";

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

async function createContact(page: Page, name: string, phone: string, role?: string) {
  await page.goto("/contactos/nuevo");
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Teléfono").fill(phone);
  if (role) await chooseOption(page.getByLabel("Rol u oficio"), role);
  await page.getByRole("button", { name: "Guardar contacto" }).click();
  await expect(page).toHaveURL(/\/contactos$/);
}

// R-CON-06, R-CON-09, R-CON-10, R-CON-21, R-CON-22, R-CON-24
test("alta, validacion, edicion y filtro por rol de contactos", async ({ page }) => {
  await newUser(page, "agenda");
  await goToNav(page, "Contactos");
  await expect(page).toHaveURL(/\/contactos$/);
  await expect(page.getByText("Aún no tienes contactos")).toBeVisible();

  await page.getByRole("link", { name: "Añadir" }).click();
  await page.getByRole("button", { name: "Guardar contacto" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Revisa los");
  await expect(page.getByText("Ponle un nombre para encontrarlo en la agenda")).toBeVisible();
  await expect(page.getByText("Añade un teléfono o un email")).toBeVisible();

  await page.getByLabel("Nombre", { exact: true }).fill("  Juan Fontanero  ");
  await page.getByLabel("Teléfono").fill("600-123-456");
  await page.getByRole("button", { name: "Guardar contacto" }).click();
  await expect(page.getByText("El teléfono solo lleva dígitos y espacios")).toBeVisible();
  // El formulario conserva lo escrito tras un error.
  await expect(page.getByLabel("Teléfono")).toHaveValue("600-123-456");

  await page.getByLabel("Teléfono").fill("+34 600 123 456");
  await page.getByLabel("Email").fill("juan@ejemplo");
  await page.getByRole("button", { name: "Guardar contacto" }).click();
  await expect(page.getByText("Escribe un email como nombre@dominio.es")).toBeVisible();

  await page.getByLabel("Email").fill("Juan@Ejemplo.ES");
  await chooseOption(page.getByLabel("Rol u oficio"), "Fontanero");
  await page.getByRole("button", { name: "Guardar contacto" }).click();
  await expect(page).toHaveURL(/\/contactos$/);
  await expect(page.getByText("Juan Fontanero")).toBeVisible();
  await expect(page.getByText("juan@ejemplo.es")).toBeVisible();
  await expect(page.getByText("Sin inmuebles", { exact: true })).toBeVisible();

  // R-CON-23: un contacto repetido se acepta.
  await createContact(page, "Juan Fontanero", "+34 600 123 456", "Electricista");
  await expect(page.getByRole("link", { name: /Juan Fontanero/ })).toHaveCount(2);

  // Filtro por rol.
  await chooseOption(page.locator("#rol"), "Electricista");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByRole("link", { name: /Juan Fontanero/ })).toHaveCount(1);
  await chooseOption(page.locator("#rol"), "Seguro");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByText("Ningún contacto tiene ese rol")).toBeVisible();

  await page.goto("/contactos");
  await page.getByRole("link", { name: /Juan Fontanero/ }).first().click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Juan Fontanero SL");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("link", { name: /Juan Fontanero SL/ })).toBeVisible();
});

// R-CON-24 a R-CON-27
test("roles propios: alta, validacion, renombrado, archivado y borrado", async ({ page }) => {
  await newUser(page, "roles");
  await page.goto("/contactos/roles");
  await expect(page.getByText("Aún no tienes roles propios")).toBeVisible();

  await page.getByLabel("Nombre del rol").fill("fontanero");
  await page.getByRole("button", { name: "Añadir rol" }).click();
  await expect(page.getByText("Ese nombre ya está en la lista base")).toBeVisible();

  await page.getByLabel("Nombre del rol").fill("Butanero");
  await page.getByRole("button", { name: "Añadir rol" }).click();
  await expect(page.getByLabel("Nombre de Butanero")).toBeVisible();

  await page.getByLabel("Nombre del rol").fill("butanero");
  await page.getByRole("button", { name: "Añadir rol" }).click();
  await expect(page.getByText("Ya tienes un rol con ese nombre")).toBeVisible();

  await page.getByLabel("Nombre del rol").fill("Jardinero");
  await page.getByRole("button", { name: "Añadir rol" }).click();
  await expect(page.getByLabel("Nombre de Jardinero")).toBeVisible();

  await createContact(page, "Gas Ruiz", "913 334 455", "Butanero");
  await expect(page.getByRole("link", { name: /Gas Ruiz.*Butanero/ })).toBeVisible();

  // R-CON-27: con contactos se archiva y el contacto lo conserva.
  await page.goto("/contactos/roles");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar Butanero" }).click();
  await expect(page.getByText("(archivado)")).toBeVisible();
  await page.goto("/contactos");
  await expect(page.getByRole("link", { name: /Gas Ruiz.*Butanero/ })).toBeVisible();
  await page.goto("/contactos/nuevo");
  expect((await optionTexts(page.getByLabel("Rol u oficio"))).filter((t) => t.includes("Butanero"))).toHaveLength(0);

  // R-CON-27: sin contactos se borra.
  await page.goto("/contactos/roles");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar Jardinero" }).click();
  await expect(page.getByLabel("Nombre de Jardinero")).toHaveCount(0);

  // R-CON-26: renombrar con la misma validacion.
  await page.getByLabel("Nombre del rol").fill("Limpieza");
  await page.getByRole("button", { name: "Añadir rol" }).click();
  await page.getByLabel("Nombre de Limpieza").fill("Fontanero");
  await page.getByRole("button", { name: "Renombrar" }).click();
  await expect(page.getByText("Ese nombre ya está en la lista base")).toBeVisible();
});

// R-CON-12 a R-CON-19
test("vincular, desvincular y borrar contactos e inmuebles", async ({ page }) => {
  const email = await newUser(page, "vinculos");
  const piso = await createPropertyFor(email, "Piso Centro");
  await createContact(page, "Ana Electricidad", "+34 611 222 333", "Electricista");

  // R-CON-12, R-CON-13, R-CON-14
  await page.goto(`/inmuebles/${piso}?pestana=contactos`);
  await expect(page.getByText("Este inmueble aún no tiene contactos vinculados")).toBeVisible();
  await chooseOption(page.getByLabel("Vincular un contacto de tu agenda"), "Ana Electricidad (Electricista)");
  await page.getByRole("button", { name: "Vincular" }).click();
  await expect(page.getByRole("link", { name: "Ana Electricidad" })).toBeVisible();
  // R-CON-13: el contacto ya vinculado deja de ofrecerse.
  await expect(page.getByText("No quedan contactos por vincular")).toBeVisible();

  // R-CON-16: desvincular conserva el contacto (R-CON-15).
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Desvincular Ana Electricidad" }).click();
  await expect(page.getByText("Este inmueble aún no tiene contactos vinculados")).toBeVisible();
  await page.goto("/contactos");
  await expect(page.getByText("Ana Electricidad")).toBeVisible();
  await expect(page.getByText("Sin inmuebles", { exact: true })).toBeVisible();

  // R-CON-18: borrar el contacto borra sus vinculos y el inmueble no cambia.
  await page.goto(`/inmuebles/${piso}?pestana=contactos`);
  await chooseOption(page.getByLabel("Vincular un contacto de tu agenda"), "Ana Electricidad (Electricista)");
  await page.getByRole("button", { name: "Vincular" }).click();
  await expect(page.getByRole("link", { name: "Ana Electricidad" })).toBeVisible();
  await page.goto("/contactos");
  await page.getByRole("link", { name: /Ana Electricidad/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(page.getByRole("link", { name: /Piso Centro/ })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar contacto" }).click();
  await expect(page).toHaveURL(/\/contactos$/);
  await expect(page.getByText("Aún no tienes contactos")).toBeVisible();
  await page.goto(`/inmuebles/${piso}?pestana=contactos`);
  await expect(page.getByRole("heading", { name: "Piso Centro" })).toBeVisible();
  await expect(page.getByText("Este inmueble aún no tiene contactos vinculados")).toBeVisible();

  // R-CON-19: borrar el inmueble borra sus vinculos y el contacto sigue en la agenda.
  await createContact(page, "Fincas Arganzuela", "913 000 111");
  await page.goto(`/inmuebles/${piso}?pestana=contactos`);
  await chooseOption(page.getByLabel("Vincular un contacto de tu agenda"), "Fincas Arganzuela");
  await page.getByRole("button", { name: "Vincular" }).click();
  await expect(page.getByRole("link", { name: "Fincas Arganzuela" })).toBeVisible();
  await page.goto(`/inmuebles/${piso}`);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page).toHaveURL(/\/inmuebles$/);
  await page.goto("/contactos");
  await expect(page.getByText("Fincas Arganzuela")).toBeVisible();
  await expect(page.getByText("Sin inmuebles", { exact: true })).toBeVisible();
});

// R-CON-17: con el inmueble archivado no se crean ni se quitan vinculos.
test("un inmueble archivado no admite vincular ni desvincular", async ({ page }) => {
  const email = await newUser(page, "archivado");
  const piso = await createPropertyFor(email, "Piso Archivado");
  await createContact(page, "Gas Ruiz", "913 334 455");

  await page.goto(`/inmuebles/${piso}?pestana=contactos`);
  await chooseOption(page.getByLabel("Vincular un contacto de tu agenda"), "Gas Ruiz");
  await page.getByRole("button", { name: "Vincular" }).click();
  await expect(page.getByRole("link", { name: "Gas Ruiz" })).toBeVisible();

  await page.goto(`/inmuebles/${piso}`);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("Archivado", { exact: true })).toBeVisible();

  await page.goto(`/inmuebles/${piso}?pestana=contactos`);
  await expect(page.getByRole("link", { name: "Gas Ruiz" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Desvincular/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Vincular" })).toHaveCount(0);
  await expect(page.getByText("sus contactos son de solo lectura")).toBeVisible();
});

// R-CON-04, R-CON-05, R-CON-12, R-CON-24: el contenido de otro usuario no existe.
test("un usuario no ve ni edita los contactos, roles e inmuebles de otro", async ({ browser, page }) => {
  const emailA = await newUser(page, "duena");
  const pisoA = await createPropertyFor(emailA, "Piso de A");
  await createContact(page, "Contacto Privado", "+34 622 333 444", "Fontanero");
  await page.goto("/contactos");
  await page.getByRole("link", { name: /Contacto Privado/ }).click();
  await page.waitForURL(/\/contactos\/[^/]+$/);
  const contactUrl = page.url();
  await page.goto("/contactos/roles");
  await page.getByLabel("Nombre del rol").fill("Rol Privado");
  await page.getByRole("button", { name: "Añadir rol" }).click();
  await expect(page.getByLabel("Nombre de Rol Privado")).toBeVisible();

  const other = await browser.newContext({ ...test.info().project.use });
  const pageB = await other.newPage();
  await newUser(pageB, "intrusa");
  await pageB.goto("/contactos");
  await expect(pageB.getByText("Aún no tienes contactos")).toBeVisible();
  await expect(pageB.getByText("Contacto Privado")).toHaveCount(0);

  const response = await pageB.goto(contactUrl);
  expect(response?.status()).toBe(404);

  // El inmueble de A tampoco existe para B, ni su pestaña de contactos.
  const propertyResponse = await pageB.goto(`/inmuebles/${pisoA}?pestana=contactos`);
  expect(propertyResponse?.status()).toBe(404);

  // El rol propio de A no se ofrece a B; los base si.
  await pageB.goto("/contactos/nuevo");
  const roles = await optionTexts(pageB.getByLabel("Rol u oficio"));
  expect(roles.filter((t) => t.includes("Rol Privado"))).toHaveLength(0);
  expect(roles.filter((t) => t.includes("Fontanero"))).toHaveLength(1);
  await other.close();
});
