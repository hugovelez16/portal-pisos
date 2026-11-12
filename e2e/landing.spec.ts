import { expect, test } from "@playwright/test";
import { PASSWORD, createVerifiedUser } from "./helpers";

test("anonimo ve la landing y llega al login y al registro", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Entrar", exact: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/");
  await page.getByRole("link", { name: "Crear cuenta", exact: true }).first().click();
  await expect(page).toHaveURL(/\/registro$/);
});

test("los huecos de captura muestran su texto alternativo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("img").first()).toBeVisible();
});

test("robots permite la landing y no las rutas privadas", async ({ request }) => {
  const body = await (await request.get("/robots.txt")).text();
  expect(body).toMatch(/Allow: \//);
  expect(body).toMatch(/Disallow: \/panel/);
  expect(body).toMatch(/Disallow: \/admin/);
});

test("con sesion / lleva a /panel y al salir se ve la landing", async ({ page }) => {
  const email = `landing-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Lucia");
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto("/");
  await expect(page).toHaveURL(/\/panel$/);

  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Entrar", exact: true }).first()).toBeVisible();
});
