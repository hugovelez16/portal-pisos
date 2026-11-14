import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { PASSWORD, createVerifiedUser, goToUserMenu } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function tourSeenAt(email: string): Promise<Date | null> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`select tour_seen_at from "user" where email = ${email}`;
    return (row!.tour_seen_at as Date | null) ?? null;
  } finally {
    await sql.end();
  }
}

// R-USR-65, R-USR-67
test("el primer acceso abre el tutorial, que recorre los pasos con Siguiente y Anterior", async ({ page }) => {
  const email = `tour-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Primera Vez", { tourSeen: false });
  await login(page, email);

  const dialog = page.getByRole("dialog", { name: "Bienvenido a portal-pisos" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Paso 1 de 9")).toBeVisible();

  await dialog.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("dialog", { name: "Menú lateral" })).toBeVisible();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("dialog", { name: "Panel" })).toBeVisible();
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByRole("dialog", { name: "Menú lateral" })).toBeVisible();

  // R-USR-66: terminar el recorrido lo marca como visto.
  for (let i = 0; i < 7; i++) await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("dialog", { name: "Ajustes y tutorial" })).toBeVisible();
  await page.getByRole("button", { name: "Terminar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => tourSeenAt(email)).not.toBeNull();

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// R-USR-66
test("Esc salta el tutorial y no vuelve a salir solo", async ({ page }) => {
  const email = `tour-esc-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Salta Esc", { tourSeen: false });
  await login(page, email);

  await expect(page.getByRole("dialog", { name: "Bienvenido a portal-pisos" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => tourSeenAt(email)).not.toBeNull();

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// R-USR-66: Saltar; el foco queda atrapado en el dialogo mientras esta abierto.
test("Saltar cierra el tutorial y el foco se queda dentro del dialogo", async ({ page }) => {
  const email = `tour-saltar-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Salta Boton", { tourSeen: false });
  await login(page, email);

  const dialog = page.getByRole("dialog", { name: "Bienvenido a portal-pisos" });
  await expect(dialog).toBeVisible();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  }
  await dialog.getByRole("button", { name: "Saltar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => tourSeenAt(email)).not.toBeNull();
});

// R-USR-67
test("Ver tutorial en el menu del nombre lo relanza sin cambiar tourSeenAt", async ({ page }) => {
  const email = `tour-repetir-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Repite");
  await login(page, email);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const antes = await tourSeenAt(email);

  await goToUserMenu(page, "Ver tutorial");
  const dialog = page.getByRole("dialog", { name: "Bienvenido a portal-pisos" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Saltar" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await tourSeenAt(email)).toEqual(antes);
});
