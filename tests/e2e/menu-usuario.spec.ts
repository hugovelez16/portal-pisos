import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, createVerifiedUser, goToUserMenu, openUserMenu } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

test("el pie del menú abre el menú del usuario y lleva a Ajustes", async ({ page }) => {
  const email = `menu-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Menú Usuaria");
  await login(page, email);

  // Ajustes, Enviar comentario y Categorías ya no están en la lista principal.
  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  const nav = page.getByRole("navigation", { name: "Principal" });
  for (const name of ["Ajustes", "Enviar comentario", "Categorías"]) {
    await expect(nav.getByRole("link", { name, exact: true })).toHaveCount(0);
  }
  if (await abrir.isVisible()) await page.getByRole("button", { name: "Cerrar menú" }).click();

  await goToUserMenu(page, "Ajustes");
  await expect(page).toHaveURL(/\/ajustes$/);
  await expect(page.getByRole("heading", { name: "Categorías", level: 2 })).toBeVisible();
  await expect(page.getByLabel("Nombre", { exact: true }).first()).toBeVisible();
});

test("el menú del usuario se maneja con teclado: Escape cierra y el foco vuelve al botón", async ({ page }) => {
  const email = `menu-teclado-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Teclado");
  await login(page, email);

  await openUserMenu(page);
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  for (const name of ["Ajustes", "Enviar comentario", "Salir"]) {
    await expect(menu.getByRole("menuitem", { name })).toBeVisible();
  }
  for (const name of ["Claro", "Oscuro", "Sistema"]) {
    await expect(menu.getByRole("menuitemradio", { name })).toBeVisible();
  }

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.getByRole("button", { name: /^Menú de usuario/ })).toBeFocused();
});

test("el tema se cambia desde el menú del usuario", async ({ page }) => {
  const email = `menu-tema-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Tema");
  await login(page, email);

  await openUserMenu(page);
  await page.getByRole("menuitemradio", { name: "Oscuro" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await openUserMenu(page);
  await page.getByRole("menuitemradio", { name: "Claro" }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
});

test.describe("escritorio", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("en Ajustes las cajas de una misma fila quedan a la misma altura aunque una lleve ayuda", async ({ page }) => {
    const email = `alinea-${Date.now()}@example.com`;
    await createVerifiedUser(email, "Alinea");
    await login(page, email);
    await page.goto("/ajustes", { waitUntil: "networkidle" });

    const top = async (selector: string) => (await page.locator(selector).boundingBox())!.y;
    expect(await top("#p-nombre")).toBe(await top("#p-email"));
    expect(await top("#a-nueva")).toBe(await top("#a-repite"));
  });
});
