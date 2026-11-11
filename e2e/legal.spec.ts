import { expect, test } from "@playwright/test";

// R-USR-15, R-USR-17, R-USR-29, R-USR-41, R-USR-44, R-USR-45
test("las paginas legales son publicas y los textos recogen las reglas", async ({ page }) => {
  await page.goto("/legal/aviso-legal");
  await expect(page.getByRole("heading", { level: 1, name: "Aviso legal" })).toBeVisible();
  await expect(page.getByText("B21887302")).toBeVisible();
  await expect(page.getByText("hola@vesotel.com").first()).toBeVisible();

  await page.goto("/legal/privacidad");
  await expect(page.getByRole("heading", { level: 1, name: "Política de privacidad" })).toBeVisible();
  await expect(page.getByText("solo metadatos")).toBeVisible();
  await expect(page.getByText("enlaces").first()).toBeVisible();
  await expect(page.getByText("30 días").first()).toBeVisible();
  await expect(page.getByText("copias de seguridad").first()).toBeVisible();
  await expect(page.getByText("ZIP").first()).toBeVisible();

  await page.goto("/legal/cookies");
  await expect(page.getByRole("heading", { level: 1, name: "Política de cookies" })).toBeVisible();
  await expect(page.getByText("no te pedimos consentimiento")).toBeVisible();
});

test("el pie enlaza las paginas legales desde la portada y el registro", async ({ page }) => {
  for (const ruta of ["/", "/registro"]) {
    await page.goto(ruta);
    const pie = page.getByRole("navigation", { name: "Páginas legales" });
    await expect(pie.getByRole("link", { name: "Aviso legal" })).toHaveAttribute("href", "/legal/aviso-legal");
    await expect(pie.getByRole("link", { name: "Privacidad" })).toHaveAttribute("href", "/legal/privacidad");
    await expect(pie.getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/legal/cookies");
  }
});
