import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, createVerifiedUser } from "./helpers";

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

// Issue #215, R-COM-01, R-COM-11, R-COM-12, R-COM-13: definiciones en la ayuda y pregunta al admin.
test("la ayuda define los términos, envía una pregunta y el admin la ve y puede responder por correo", async ({ page, browser }) => {
  const email = `pregunta-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  const text = `¿Cómo repercuto el agua al inquilino? ${Date.now()}`;
  await createVerifiedUser(email, "Pregunta");
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto("/movimientos/recurrentes", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Ayuda de esta página" }).click();
  const panel = page.getByRole("dialog", { name: "Ayuda: Apuntes recurrentes" });
  await expect(panel.getByRole("heading", { name: "Definiciones" })).toBeVisible();
  await expect(panel.getByText("Plantilla recurrente", { exact: true }).first()).toBeVisible();

  await panel.getByRole("button", { name: "¿Tienes dudas? Pregúntanos" }).click();
  await expect(panel.getByText(`Te responderemos a ${email}`)).toBeVisible();
  await panel.getByLabel("Qué quieres preguntar").fill(text);
  await panel.getByRole("button", { name: "Enviar pregunta" }).click();
  await expect(panel.getByRole("status")).toContainText("hemos recibido tu pregunta");

  const adminPage = await browser.newPage();
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await adminPage.goto("/login", { waitUntil: "networkidle" });
  await adminPage.getByLabel("Correo electrónico").fill(ADMIN_EMAIL);
  await adminPage.getByLabel("Contraseña").fill(PASSWORD);
  await adminPage.getByRole("button", { name: "Entrar" }).click();
  await expect(adminPage).toHaveURL(/\/panel$/);
  await adminPage.goto("/admin?pestana=comentarios&tipo=question");
  const row = adminPage.locator("li[data-feedback]").filter({ hasText: text });
  await expect(row).toContainText("Pregunta");
  await expect(row).toContainText(email);
  await expect(row).toContainText("/movimientos/recurrentes");
  await expect(row).not.toContainText("Sección:");
  const href = await row.getByRole("link", { name: "Responder por correo" }).getAttribute("href");
  expect(href).toContain(`mailto:${email}?subject=`);
  await expect(row.getByRole("button", { name: "Marcar como revisado" })).toBeVisible();
  await adminPage.close();
});
