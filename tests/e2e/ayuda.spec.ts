import { expect, test } from "@playwright/test";
import { PASSWORD, createVerifiedUser } from "./helpers";

// Issue #190: boton de ayuda por pagina con panel lateral.
test("la ayuda de Movimientos se abre, explica sus apartados y devuelve el foco al cerrar", async ({ page }) => {
  const email = `ayuda-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, "ayuda");
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto("/movimientos", { waitUntil: "networkidle" });
  const boton = page.getByRole("button", { name: "Ayuda de esta página" });
  await boton.click();

  const panel = page.getByRole("dialog", { name: "Ayuda: Movimientos" });
  await expect(panel).toBeVisible();
  await expect(panel.getByText("Filtros", { exact: true })).toBeVisible();
  await expect(panel.getByText("Nuevo movimiento", { exact: true })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(boton).toBeFocused();
});
