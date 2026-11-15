import { expect, test } from "@playwright/test";
import { PASSWORD, createVerifiedUser, goToUserMenu } from "./helpers";

test("anonimo ve la landing y llega al login y al registro", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Entrar", exact: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/");
  await page.getByRole("link", { name: "Ya tengo cuenta", exact: true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
});

test("el CTA principal Crear cuenta gratis esta en cabecera, hero y banda y lleva a /registro (#180)", async ({ page }) => {
  await page.goto("/");
  const ctas = page.getByRole("link", { name: "Crear cuenta gratis" });
  await expect(ctas).toHaveCount(3);
  await expect(page.getByRole("banner").getByRole("link", { name: "Crear cuenta gratis" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Crear cuenta gratis" }).first().click();
  await expect(page).toHaveURL(/\/registro$/);
});

test("la landing cabe a 375 px sin scroll horizontal y la cabecera queda fija (#180)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  await page.mouse.wheel(0, 2000);
  await expect(page.getByRole("banner").getByRole("link", { name: "Crear cuenta gratis" })).toBeInViewport();
});

test("la landing muestra las 6 capturas reales con su texto alternativo", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const shots = page.locator('img[src*="landing"]');
  await expect(shots).toHaveCount(6);
  for (const shot of await shots.all()) {
    await shot.scrollIntoViewIfNeeded();
    await expect(shot).toHaveAttribute("alt", /.{20,}/);
    await expect.poll(() => shot.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  }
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

  await goToUserMenu(page, "Salir");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Entrar", exact: true }).first()).toBeVisible();
});

test("la landing enlaza favicon, apple-touch-icon e imagen Open Graph y pinta el simbolo (#167)", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="icon"][href^="/icon.svg"]')).toHaveCount(1);
  await expect(page.locator('link[rel="apple-touch-icon"][href^="/apple-touch-icon.png"]')).toHaveCount(1);
  const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(ogImage).toMatch(/^http:\/\/localhost:\d+\/opengraph-image[-\w]*\.png/);
  expect((await request.get(new URL(ogImage!).pathname + new URL(ogImage!).search)).headers()["content-type"]).toBe("image/png");
  await expect(page.locator("header svg[data-logo]")).toBeVisible();
  for (const src of ["/icon.svg", "/icon-maskable.svg", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"]) {
    expect((await request.get(src)).ok()).toBe(true);
  }
});
