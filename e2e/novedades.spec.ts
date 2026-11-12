import { expect, test } from "@playwright/test";
import { PASSWORD, createVerifiedUser } from "./helpers";

test("el pie del menu muestra la version y abre las novedades con el changelog", async ({ page }) => {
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
  await expect(page.getByRole("heading", { level: 2, name: /^En desarrollo/ })).toBeVisible();
  await expect(page.getByText("Base del proyecto: docs, ADRs").first()).toBeVisible();
});

test("novedades es privada", async ({ page }) => {
  await page.goto("/novedades");
  await expect(page).toHaveURL(/\/login/);
});
