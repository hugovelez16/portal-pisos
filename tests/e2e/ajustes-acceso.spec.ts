import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { PASSWORD, createVerifiedUser } from "./helpers";
import { testPassword } from "../../src/test/passwords";

const NEW_PASSWORD = testPassword();

/** Deja la cuenta solo con Google: sustituye la cuenta de credenciales por una de Google (no hay Google en e2e). */
async function makeGoogleOnly(email: string): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`select id from "user" where email = ${email}`;
    const id = String(row!.id);
    await sql`delete from "account" where user_id = ${id} and provider_id = 'credential'`;
    await sql`insert into "account" (id, account_id, provider_id, user_id)
      values (${randomUUID()}, ${`google-${id}`}, 'google', ${id})`;
  } finally {
    await sql.end();
  }
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

// R-USR-60, R-USR-61, R-USR-62, R-USR-38
test("cambiar la contraseña pide la actual, cierra las demás sesiones y deja entrar con la nueva", async ({ page, browser }) => {
  const email = `acceso-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Marta");
  await login(page, email, PASSWORD);
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await login(otherPage, email, PASSWORD);

  await page.goto("/ajustes", { waitUntil: "networkidle" });
  // R-USR-60: la cuenta tiene contraseña, no Google
  const methods = page.getByRole("list", { name: "Formas de entrada" });
  await expect(methods).toContainText("Email y contraseña");
  await expect(methods).not.toContainText("Google");

  // R-USR-61: la actual equivocada no cambia nada
  await page.getByLabel("Contraseña actual").fill("no-es-la-actual-1");
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Repite la contraseña nueva").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("La contraseña actual no es correcta.")).toBeVisible();
  await expect(page.getByLabel("Contraseña actual")).toHaveValue(""); // el formulario se vacía tras cada envío

  // R-USR-38: nueva corta
  await page.getByLabel("Contraseña actual").fill(PASSWORD);
  await page.getByLabel("Contraseña nueva", { exact: true }).fill("corta");
  await page.getByLabel("Repite la contraseña nueva").fill("corta");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByText("al menos 10 caracteres", { exact: false }).last()).toBeVisible();
  await expect(page.getByLabel("Contraseña actual")).toHaveValue("");

  // R-USR-61: con la actual correcta se cambia
  await page.getByLabel("Contraseña actual").fill(PASSWORD);
  await page.getByLabel("Contraseña nueva", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Repite la contraseña nueva").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Contraseña cambiada" })).toBeVisible();

  // R-USR-62: la sesion actual sigue; la otra se cerro
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/panel$/);
  await otherPage.goto("/panel");
  await expect(otherPage).toHaveURL(/\/login/);
  await other.close();

  // La contraseña antigua ya no sirve y la nueva si
  await page.context().clearCookies();
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/login/);
  await login(page, email, NEW_PASSWORD);
});

// R-USR-60, R-USR-63, R-USR-38
test("una cuenta solo de Google añade una contraseña y después entra con email", async ({ page }) => {
  const email = `acceso-google-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Solo Google");
  // La sesion se abre con contraseña y despues la cuenta pasa a ser solo de Google; la sesion sigue valida.
  await login(page, email, PASSWORD);
  await makeGoogleOnly(email);

  await page.goto("/ajustes", { waitUntil: "networkidle" });
  const methods = page.getByRole("list", { name: "Formas de entrada" });
  await expect(methods).toContainText("Google");
  await expect(methods).not.toContainText("Email y contraseña");
  // R-USR-64: no se ofrece desvincular Google
  await expect(page.getByRole("button", { name: /desvincular/i })).toHaveCount(0);

  // R-USR-38: corta o distinta se rechaza
  await page.getByLabel("Contraseña", { exact: true }).fill("corta");
  await page.getByLabel("Repite la contraseña").fill("corta");
  await page.getByRole("button", { name: "Añadir contraseña" }).click();
  await expect(page.getByText("al menos 10 caracteres", { exact: false }).last()).toBeVisible();
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveValue("");

  // R-USR-63: se añade sin pedir la actual
  await page.getByLabel("Contraseña", { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel("Repite la contraseña").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Añadir contraseña" }).click();
  await expect(page.getByRole("list", { name: "Formas de entrada" })).toContainText("Email y contraseña");

  // Entra con email y contraseña
  await page.context().clearCookies();
  await login(page, email, NEW_PASSWORD);
});
