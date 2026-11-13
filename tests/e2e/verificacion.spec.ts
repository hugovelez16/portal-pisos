import { expect, test } from "@playwright/test";
import { PASSWORD } from "./helpers";

async function registerAndTryLogin(page: import("@playwright/test").Page, email: string) {
  await page.goto("/registro", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre").fill("Nuevo");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByRole("status")).toContainText("Cuenta creada");
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Verifica tu correo antes de entrar")).toBeVisible();
}

// R-USR-49, R-USR-50, R-USR-51
test("el login sin verificar permite reenviar y el segundo reenvio inmediato se limita", async ({ page }) => {
  await registerAndTryLogin(page, `reenvio-${Date.now()}@example.com`);

  await page.getByRole("button", { name: "Reenviar email" }).click();
  await expect(page.getByRole("status")).toContainText("Si hay una cuenta pendiente de verificar");

  await page.getByRole("button", { name: "Reenviar email" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "demasiados reenvíos" })).toBeVisible();
});

// R-USR-49, R-USR-53
test("la pantalla Enviado del registro tiene el boton de reenviar", async ({ page }) => {
  await page.goto("/registro", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre").fill("Nuevo");
  await page.getByLabel("Correo electrónico").fill(`enviado-${Date.now()}@example.com`);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByRole("button", { name: "Reenviar email" })).toBeVisible();
});

// R-USR-53, R-USR-51
test("un enlace no valido muestra el motivo, el reenvio y la misma respuesta sin cuenta", async ({ page }) => {
  await page.goto("/verificar?token=inventado");
  await expect(page.getByText("El enlace no es válido", { exact: true })).toBeVisible();
  await page.getByLabel("Correo electrónico").fill(`no-existe-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Reenviar email" }).click();
  await expect(page.getByRole("status")).toContainText("Si hay una cuenta pendiente de verificar");
});
