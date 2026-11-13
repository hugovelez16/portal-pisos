import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, createVerifiedUser } from "./helpers";

test("el pie del menu abre las novedades de usuario sin pestana tecnica", async ({ page }) => {
  const email = `novedades-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Usuaria Novedades");

  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  const enlace = page.getByRole("link", { name: /^Versión / });
  await expect(enlace).toBeVisible();
  await enlace.click();

  await expect(page).toHaveURL(/\/novedades$/);
  await expect(page.getByRole("heading", { level: 1, name: "Novedades" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /^Versión 0\.2\.0/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /^Versión 0\.1\.0/ })).toBeVisible();
  await expect(page.getByText("La app tiene logo propio.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /^En desarrollo/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Changelog técnico" })).toHaveCount(0);

  // R-USR-16: forzar la URL no muestra el changelog técnico.
  await page.goto("/novedades?vista=tecnico");
  await expect(page.getByRole("heading", { level: 2, name: /^Versión 0\.2\.0/ })).toBeVisible();
  await expect(page.getByText("Base del proyecto: docs, ADRs")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 2, name: /^En desarrollo/ })).toHaveCount(0);
});

// R-USR-16
test("el admin ve la pestana Changelog tecnico", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(ADMIN_EMAIL);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto("/novedades");
  await page.getByRole("link", { name: "Changelog técnico" }).click();
  await expect(page).toHaveURL(/vista=tecnico/);
  await expect(page.getByRole("heading", { level: 2, name: /^En desarrollo/ })).toBeVisible();
  await expect(page.getByText("Base del proyecto: docs, ADRs").first()).toBeVisible();
});

test("novedades es privada", async ({ page }) => {
  await page.goto("/novedades");
  await expect(page).toHaveURL(/\/login/);
});
