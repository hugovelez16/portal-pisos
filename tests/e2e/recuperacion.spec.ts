import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { PASSWORD, createVerifiedUser } from "./helpers";
import { testPassword } from "../../src/test/passwords";

const NEW_PASSWORD = testPassword();

/** Crea una cuenta solo de Google (sin cuenta de credenciales), con email verificado. */
async function createGoogleOnlyUser(email: string): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const id = randomUUID();
    await sql`insert into "user" (id, name, email, email_verified, tour_seen_at) values (${id}, 'Solo Google', ${email}, true, now())`;
    await sql`insert into "account" (id, account_id, provider_id, user_id)
      values (${randomUUID()}, ${`google-${id}`}, 'google', ${id})`;
  } finally {
    await sql.end();
  }
}

/** No hay proveedor de email en e2e: el token se lee de la tabla verification, como lo guarda Better Auth. */
async function resetToken(email: string): Promise<string> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`select v.identifier from "verification" v join "user" u on u.id = v.value
      where u.email = ${email} and v.identifier like 'reset-password:%' order by v.created_at desc limit 1`;
    return String(row!.identifier).replace("reset-password:", "");
  } finally {
    await sql.end();
  }
}

async function expireToken(token: string): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`update "verification" set expires_at = now() - interval '1 minute' where identifier = ${`reset-password:${token}`}`;
  } finally {
    await sql.end();
  }
}

async function requestReset(page: Page, email: string): Promise<void> {
  await page.goto("/recuperar", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByRole("button", { name: "Enviar el enlace" }).click();
  await expect(page.getByRole("status")).toContainText("Si hay una cuenta con");
}

async function setPassword(page: Page, token: string, password: string): Promise<void> {
  await page.goto(`/recuperar/nueva?token=${token}`, { waitUntil: "networkidle" });
  await page.getByLabel("Contraseña nueva").fill(password);
  await page.getByLabel("Repite la contraseña").fill(password);
  await page.getByRole("button", { name: "Guardar contraseña" }).click();
}

// R-USR-07: enlace desde el login
test("el login enlaza a la recuperacion", async ({ page }) => {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "He olvidado mi contraseña" }).click();
  await expect(page).toHaveURL(/\/recuperar$/);
});

// R-USR-54, R-USR-55
test("pedir la recuperacion responde igual sin cuenta y limita la segunda peticion", async ({ page }) => {
  const email = `sin-cuenta-${Date.now()}@example.com`;
  await requestReset(page, email);
  await page.goto("/recuperar", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByRole("button", { name: "Enviar el enlace" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "demasiados enlaces" })).toBeVisible();
});

// R-USR-59, R-USR-58, R-USR-38, R-USR-57
test("una cuenta solo de Google fija contraseña por la recuperacion y despues entra con email", async ({ page }) => {
  const email = `google-${Date.now()}@example.com`;
  await createGoogleOnlyUser(email);
  await requestReset(page, email);
  const token = await resetToken(email);

  // R-USR-38: contraseña corta, el enlace sigue vigente
  await setPassword(page, token, "corta");
  await expect(page.getByText("al menos 10 caracteres", { exact: false }).last()).toBeVisible();
  await expect(page).toHaveURL(/\/recuperar\/nueva/);

  await setPassword(page, token, NEW_PASSWORD);
  await expect(page).toHaveURL(/\/login\?recuperada=1/);
  await expect(page.getByRole("status")).toContainText("Contraseña guardada");

  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel/);

  // R-USR-57: el mismo enlace ya no sirve
  await page.context().clearCookies();
  await page.goto(`/recuperar/nueva?token=${token}`);
  await expect(page.getByText("El enlace ya no sirve")).toBeVisible();
  await expect(page.getByRole("link", { name: "Pedir otro enlace" })).toBeVisible();
});

// R-USR-56, R-USR-57
test("un enlace caducado muestra el motivo y la opcion de pedir otro", async ({ page }) => {
  const email = `caducado-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Caducado");
  await requestReset(page, email);
  const token = await resetToken(email);
  await expireToken(token);

  await page.goto(`/recuperar/nueva?token=${token}`);
  await expect(page.getByText("El enlace ha caducado")).toBeVisible();
  await page.getByRole("link", { name: "Pedir otro enlace" }).click();
  await expect(page).toHaveURL(/\/recuperar$/);
});

// R-USR-57
test("un enlace inventado muestra el motivo", async ({ page }) => {
  await page.goto("/recuperar/nueva?token=inventado");
  await expect(page.getByText("El enlace ya no sirve")).toBeVisible();
});

// R-USR-58: al guardar se cierran las demas sesiones
test("guardar la contraseña nueva cierra las sesiones abiertas", async ({ page, browser }) => {
  const email = `sesiones-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Sesiones");
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel/);

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await requestReset(otherPage, email);
  await setPassword(otherPage, await resetToken(email), NEW_PASSWORD);
  await expect(otherPage).toHaveURL(/\/login\?recuperada=1/);
  await other.close();

  await page.goto("/panel");
  await expect(page).toHaveURL(/\/login/);
});
