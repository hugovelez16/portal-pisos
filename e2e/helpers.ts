import { hashPassword } from "better-auth/crypto";
import type { Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

export const ADMIN_EMAIL = "admin-e2e@example.com";
export const PASSWORD = "clave-de-prueba-1";

/** Crea una cuenta con email verificado directamente en la base (no hay proveedor de email en e2e). */
export async function createVerifiedUser(email: string, name: string): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const id = randomUUID();
    await sql`insert into "user" (id, name, email, email_verified) values (${id}, ${name}, ${email}, true)`;
    await sql`insert into "account" (id, account_id, provider_id, user_id, password)
      values (${randomUUID()}, ${id}, 'credential', ${id}, ${await hashPassword(PASSWORD)})`;
  } finally {
    await sql.end();
  }
}

/** Va a una entrada del menu principal; en movil abre antes el menu plegable. */
export async function goToNav(page: Page, name: string): Promise<void> {
  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name, exact: true }).click();
}
