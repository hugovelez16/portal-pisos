import { hashPassword } from "better-auth/crypto";
import type { Locator, Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { testPassword } from "../../src/test/passwords";

export const ADMIN_EMAIL = "admin-e2e@example.com";
export const PASSWORD = process.env.E2E_PASSWORD ?? testPassword();

/** Crea una cuenta con email verificado directamente en la base (no hay proveedor de email en e2e). */
export async function createVerifiedUser(email: string, name: string, options: { tourSeen?: boolean } = {}): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const id = randomUUID();
    // R-USR-65: por defecto el tutorial ya esta visto para que no tape las demas pruebas.
    const tourSeenAt = options.tourSeen === false ? null : new Date();
    await sql`insert into "user" (id, name, email, email_verified, tour_seen_at) values (${id}, ${name}, ${email}, true, ${tourSeenAt})`;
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

/** Abre el menu del usuario (pie del menu lateral); en movil abre antes el menu plegable. */
export async function openUserMenu(page: Page): Promise<void> {
  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  await page.getByRole("button", { name: /^Menú de usuario/ }).click();
}

/** Elige una entrada del menu del usuario (Ajustes, Enviar comentario, Salir). */
export async function goToUserMenu(page: Page, name: string): Promise<void> {
  await openUserMenu(page);
  await page.getByRole("menuitem", { name }).click();
}

/** Crea un inmueble de un usuario directamente en la base y devuelve su id. */
export async function createPropertyFor(email: string, alias: string): Promise<string> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`insert into "property"
      (owner_id, alias, street_type, street_name, street_number, postal_code, municipality, province)
      select id, ${alias}, 'Calle', 'Mayor', '1', '28013', 'Madrid', 'Madrid' from "user" where email = ${email}
      returning id`;
    return String(row!.id);
  } finally {
    await sql.end();
  }
}

/** Cuenta las filas de una tabla de datos de un usuario (por email), para comprobar borrados. */
export async function countRowsFor(table: "property" | "user", email: string): Promise<number> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] =
      table === "user"
        ? await sql`select count(*)::int as n from "user" where email = ${email}`
        : await sql`select count(*)::int as n from "property" p join "user" u on u.id = p.owner_id where u.email = ${email}`;
    return Number(row!.n);
  } finally {
    await sql.end();
  }
}

/** Elige una opcion de un desplegable propio (`Select`): abre el boton y pulsa la opcion por su texto. */
export async function chooseOption(trigger: Locator, option: string | RegExp, exact = true): Promise<void> {
  await trigger.click();
  await trigger.page().getByRole("option", { name: option, exact }).click();
}

/** Abre un desplegable propio, devuelve el texto de todas sus opciones y lo cierra. */
export async function optionTexts(trigger: Locator): Promise<string[]> {
  await trigger.click();
  const page = trigger.page();
  const texts = await page.getByRole("option").allInnerTexts();
  await page.keyboard.press("Escape");
  return texts.map((t) => t.trim());
}

/** Siembra (o actualiza) la fila del modulo de prueba en `module`; solo existe en los tests (R-MOD-04). */
export async function seedTestModule(status: "available" | "beta" | "hidden" | "disabled", name = "Módulo de prueba"): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`insert into "module" (code, name, description, status, sort_order)
      values ('prueba', ${name}, 'Módulo solo para las pruebas.', ${status}, 999)
      on conflict (code) do update set name = ${name}, status = ${status}`;
  } finally {
    await sql.end();
  }
}

/** Borra la fila del modulo de prueba; sus `user_module` caen en cascada. */
export async function removeTestModule(): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`delete from "module" where code = 'prueba'`;
  } finally {
    await sql.end();
  }
}

/** Fila de `user_module` de una cuenta para un modulo, o null si no existe. */
export async function userModuleOf(email: string, code: string): Promise<{ enabled: boolean; betaGranted: boolean } | null> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`select um.enabled, um.beta_granted from "user_module" um
      join "user" u on u.id = um.owner_id where u.email = ${email} and um.module_code = ${code}`;
    return row ? { enabled: Boolean(row.enabled), betaGranted: Boolean(row.beta_granted) } : null;
  } finally {
    await sql.end();
  }
}

/** Activa un modulo para una cuenta (fila de `user_module` con `enabled`); no toca el estado del modulo. */
export async function enableModuleFor(email: string, code: string): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`insert into "user_module" (owner_id, module_code, enabled)
      select id, ${code}, true from "user" where email = ${email}
      on conflict (owner_id, module_code) do update set enabled = true`;
  } finally {
    await sql.end();
  }
}

/** Quita la fila de `user_module` de una cuenta para un modulo. */
export async function disableModuleFor(email: string, code: string): Promise<void> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`delete from "user_module" where module_code = ${code}
      and owner_id in (select id from "user" where email = ${email})`;
  } finally {
    await sql.end();
  }
}
