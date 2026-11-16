import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, countRowsFor, createPropertyFor, createVerifiedUser, goToNav } from "./helpers";

async function tryLogin(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function loginAsAdmin(page: Page) {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await tryLogin(page, ADMIN_EMAIL);
  await expect(page).toHaveURL(/\/panel$/);
}

function uniqueEmail(tag: string) {
  return `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

// R-USR-16
test("un usuario normal no ve Administracion en el menu y /admin responde 404", async ({ page }) => {
  const email = uniqueEmail("normal");
  await createVerifiedUser(email, "Normal");
  await tryLogin(page, email);
  await expect(page).toHaveURL(/\/panel$/);
  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Inmuebles" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Administración" })).toHaveCount(0);
  expect((await page.goto("/admin"))?.status()).toBe(404);
  // R-USR-16: tampoco las subpaginas ni las URL antiguas con ?pestana=.
  for (const path of ["/admin/cuentas", "/admin/comentarios", "/admin/modulos", "/admin?pestana=modulos"]) {
    expect((await page.goto(path))?.status(), path).toBe(404);
  }
});

// R-USR-16: /admin y las URL antiguas redirigen a su subpagina, con filtros, y el submenu marca la activa.
test("el admin: /admin y ?pestana= redirigen a las subpaginas y el submenu marca la activa", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/cuentas$/);
  await page.goto("/admin?pestana=modulos");
  await expect(page).toHaveURL(/\/admin\/modulos$/);
  await page.goto("/admin?pestana=comentarios&tipo=question&seccion=properties");
  await expect(page).toHaveURL(/\/admin\/comentarios\?tipo=question&seccion=properties$/);

  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  const sub = page.getByRole("navigation", { name: "Principal" }).getByRole("list", { name: "Secciones de administración" });
  await expect(sub.getByRole("link")).toHaveText(["Cuentas", "Comentarios", "Módulos"]);
  await expect(sub.getByRole("link", { name: "Comentarios" })).toHaveAttribute("aria-current", "page");
  await expect(sub.getByRole("link", { name: "Cuentas" })).not.toHaveAttribute("aria-current", "page");
  await sub.getByRole("link", { name: "Módulos" }).click();
  await expect(page).toHaveURL(/\/admin\/modulos$/);
});

// R-USR-15, R-USR-17, R-USR-18
test("el admin ve metadatos y metricas, pero no el contenido de otro usuario", async ({ page }) => {
  const victim = uniqueEmail("duena");
  await createVerifiedUser(victim, "Duena");
  const propertyId = await createPropertyFor(victim, "Piso Secreto 114");
  await loginAsAdmin(page);

  await goToNav(page, "Administración");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Administración" })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: "Usuarios totales" })).toBeVisible();
  await expect(page.getByRole("term").filter({ hasText: "Activos en 30 días" })).toBeVisible();

  const row = page.locator(`[data-account="${victim}"]`);
  await expect(row).toContainText("Verificado");
  await expect(row).toContainText("Inmuebles: 1");
  await expect(row).toContainText("Movimientos: 0");
  await expect(page.getByText("Piso Secreto 114")).toHaveCount(0);

  // R-USR-14, R-USR-15: el inmueble ajeno es inexistente para el admin.
  expect((await page.goto(`/inmuebles/${propertyId}`))?.status()).toBe(404);
});

// R-USR-19 a R-USR-23, R-USR-39. R-USR-21 (contrasena y Google): el bloqueo lo aplica el hook
// `session.create` del plugin admin de Better Auth, comun a todos los metodos de acceso.
test("bloquear con motivo impide entrar y desbloquear lo permite", async ({ page, browser }) => {
  const victim = uniqueEmail("bloqueada");
  await createVerifiedUser(victim, "Bloqueada");
  await createPropertyFor(victim, "Piso bloqueado");
  // R-USR-20: la victima tiene una sesion abierta antes del bloqueo.
  const open = await browser.newPage();
  await tryLogin(open, victim);
  await expect(open).toHaveURL(/\/panel$/);
  await loginAsAdmin(page);
  await page.goto("/admin");

  const row = page.locator(`[data-account="${victim}"]`);
  await row.getByRole("button", { name: "Bloquear" }).click();
  await row.getByLabel("Motivo del bloqueo").fill("Uso abusivo");
  await row.getByRole("button", { name: "Confirmar bloqueo" }).click();
  await expect(row).toContainText("Bloqueado");
  await expect(row).toContainText("Motivo: Uso abusivo");

  // R-USR-20: la sesion abierta se cierra. R-USR-22: los datos siguen ahi.
  await open.goto("/panel");
  await expect(open).toHaveURL(/\/login$/);
  await open.close();
  expect(await countRowsFor("property", victim)).toBe(1);

  const other = await browser.newPage();
  await tryLogin(other, victim);
  await expect(other.locator("p[role=alert]")).toContainText("Tu cuenta está bloqueada");
  await expect(other).toHaveURL(/\/login$/);

  await row.getByRole("button", { name: "Desbloquear" }).click();
  await expect(row).not.toContainText("Bloqueado");
  await tryLogin(other, victim);
  await expect(other).toHaveURL(/\/panel$/);
  await other.close();
});

// R-USR-25, R-USR-28, R-USR-43
test("eliminar una cuenta pide confirmacion y borra la cuenta y sus datos", async ({ page }) => {
  const victim = uniqueEmail("eliminada");
  await createVerifiedUser(victim, "Eliminada");
  await createPropertyFor(victim, "Piso a borrar");
  await loginAsAdmin(page);
  await page.goto("/admin");

  const row = page.locator(`[data-account="${victim}"]`);
  page.once("dialog", (dialog) => dialog.dismiss());
  await row.getByRole("button", { name: "Eliminar" }).click();
  await expect(row).toBeVisible();
  expect(await countRowsFor("user", victim)).toBe(1);

  page.once("dialog", (dialog) => dialog.accept());
  await row.getByRole("button", { name: "Eliminar" }).click();
  await expect(row).toHaveCount(0);
  expect(await countRowsFor("user", victim)).toBe(0);
  expect(await countRowsFor("property", victim)).toBe(0);
});

// R-USR-36
test("el admin no tiene acciones sobre otro admin ni sobre si mismo", async ({ page }) => {
  await loginAsAdmin(page);
  await page.goto("/admin");
  const own = page.locator(`[data-account="${ADMIN_EMAIL}"]`);
  await expect(own).toContainText("(tú)");
  await expect(own).toContainText("Sin acciones");
  await expect(own.getByRole("button")).toHaveCount(0);
});
