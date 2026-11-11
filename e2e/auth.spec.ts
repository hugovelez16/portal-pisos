import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, createVerifiedUser } from "./helpers";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("la zona publica carga sin sesion", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Portal Pisos" })).toBeVisible();
});

test("la zona privada redirige al login sin sesion", async ({ page }) => {
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/login$/);
});

test("el tema alterna entre claro y oscuro", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  const before = (await html.getAttribute("class"))?.includes("dark") ?? false;
  await page.getByRole("button", { name: "Cambiar entre tema claro y oscuro" }).click();
  await expect(html).toHaveClass(before ? /light/ : /dark/);
});

// R-USR-38
test("el registro rechaza una contraseña de 9 caracteres", async ({ page }) => {
  await page.goto("/registro", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByLabel("Correo electrónico").fill(`ana-${Date.now()}@example.com`);
  await page.getByLabel("Contraseña").fill("a".repeat(9));
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("al menos 10 caracteres");
});

// R-USR-01, R-USR-04, R-USR-05
test("el registro es abierto y la cuenta no entra hasta verificar el correo", async ({ page }) => {
  const email = `nuevo-${Date.now()}@example.com`;
  await page.goto("/registro", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre").fill("Nuevo");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByRole("status")).toContainText("Cuenta creada");

  await login(page, email, PASSWORD);
  await expect(page.getByText("Verifica tu correo antes de entrar")).toBeVisible();
});

// R-USR-08
test("credenciales incorrectas muestran el mismo error", async ({ page }) => {
  await login(page, "no-existe@example.com", "incorrecta-123456");
  await expect(page.getByText("Correo o contraseña incorrectos")).toBeVisible();
});

test("un usuario inicia sesion, ve su panel y no accede a /admin", async ({ page }) => {
  const email = `user-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Usuaria");
  await login(page, email, PASSWORD);
  await expect(page).toHaveURL(/\/panel$/);
  await expect(page.getByRole("heading", { name: "Hola, Usuaria" })).toBeVisible();

  // R-USR-16
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
});

// R-USR-35, R-USR-16
test("el email de ADMIN_EMAILS accede a /admin", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await login(page, ADMIN_EMAIL, PASSWORD);
  await expect(page).toHaveURL(/\/panel$/);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Administración" })).toBeVisible();
});
