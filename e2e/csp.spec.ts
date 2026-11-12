import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, chooseOption, createVerifiedUser } from "./helpers";

/** Recoge los errores de CSP que el navegador escribe en consola y los eventos securitypolicyviolation. */
function watchCsp(page: Page): string[] {
  const violations: string[] = [];
  page.on("console", (msg) => {
    if (/content security policy/i.test(msg.text())) violations.push(msg.text());
  });
  page.on("pageerror", (err) => {
    if (/content security policy/i.test(err.message)) violations.push(err.message);
  });
  return violations;
}

test("la cabecera CSP lleva nonce y las directivas estrictas, distinta en cada peticion", async ({ request }) => {
  const a = (await request.get("/login")).headers()["content-security-policy"];
  const b = (await request.get("/login")).headers()["content-security-policy"];
  expect(a).toBeTruthy();
  for (const d of [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]) {
    expect(a).toContain(d);
  }
  expect(a).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
  expect(a).not.toContain("unsafe-eval");
  expect(a).not.toMatch(/script-src[^;]*unsafe-inline/);
  expect(a).not.toBe(b);
});

test("los scripts en linea de la pagina llevan el nonce de la cabecera", async ({ request }) => {
  const res = await request.get("/login");
  const nonce = /'nonce-([^']+)'/.exec(res.headers()["content-security-policy"]!)![1];
  const html = await res.text();
  expect(html).toContain(`nonce="${nonce}"`);
});

test("login, alta de inmueble, registro y cambio de tema no producen errores de CSP", async ({ page }) => {
  const violations = watchCsp(page);

  await page.goto("/registro", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre").fill("Csp");
  await page.getByLabel("Correo electrónico").fill(`csp-reg-${Date.now()}@example.com`);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await page.waitForLoadState("networkidle");

  await page.goto("/");
  const html = page.locator("html");
  const before = (await html.getAttribute("class"))?.includes("dark") ?? false;
  await page.getByRole("button", { name: "Cambiar entre tema claro y oscuro" }).click();
  await expect(html).toHaveClass(before ? /light/ : /dark/);

  const email = `csp-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Csp");
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);

  await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Alias").fill("Piso CSP");
  await chooseOption(page.getByLabel("Tipo de vía"), "Calle");
  await page.getByLabel("Nombre de la vía").fill("Mayor");
  await page.getByLabel("Número", { exact: true }).fill("1");
  await page.getByLabel("Código postal").fill("28013");
  await page.getByLabel("Municipio").fill("Madrid");
  await page.getByLabel("Provincia").fill("Madrid");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByRole("heading", { name: "Piso CSP" })).toBeVisible();

  expect(violations).toEqual([]);
});
