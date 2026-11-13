import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { unzipSync } from "fflate";
import postgres from "postgres";
import { ADMIN_EMAIL, PASSWORD, createPropertyFor, createVerifiedUser } from "./helpers";

function uniqueEmail(tag: string) {
  return `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function tryLogin(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function login(page: Page, email: string) {
  await tryLogin(page, email);
  await expect(page).toHaveURL(/\/panel$/);
}

async function query<T>(run: (sql: postgres.Sql) => Promise<T>): Promise<T> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    return await run(sql);
  } finally {
    await sql.end();
  }
}

const userId = (email: string) => query(async (sql) => String((await sql`select id from "user" where email = ${email}`)[0]!.id));

/** Un inquilino y un gasto del inmueble `alias`, insertados en la base. */
async function addData(email: string, alias: string, tenantName: string) {
  await query(async (sql) => {
    await sql`insert into tenant (owner_id, name) select id, ${tenantName} from "user" where email = ${email}`;
    await sql`insert into "transaction" (owner_id, property_id, kind, date, amount_cents, category_id, notes)
      select u.id, p.id, 'expense', '2026-03-05', 123450, (select id from category where code is not null and kind = 'expense' limit 1), 'gasto; uno'
      from "user" u join property p on p.owner_id = u.id where u.email = ${email} and p.alias = ${alias}`;
  });
}

/** Descomprime el ZIP y decodifica cada CSV conservando el BOM (TextDecoder lo quita por defecto). */
function unzip(bytes: Uint8Array): Record<string, string> {
  const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
  return Object.fromEntries(Object.entries(unzipSync(bytes)).map(([name, data]) => [name, decoder.decode(data)]));
}

const FILES = [
  "categorias.csv",
  "contactos.csv",
  "contratos-alquiler.csv",
  "contratos-servicio.csv",
  "cuenta.csv",
  "inmuebles.csv",
  "inquilinos.csv",
  "lineas-cobro.csv",
  "movimientos.csv",
  // R-REC-32
  "plantillas-recurrentes.csv",
  "roles-contacto.csv",
  "vinculos.csv",
];

// R-USR-29, R-USR-30, R-USR-45
test("exportar mis datos descarga un ZIP con un CSV por entidad y solo los datos de la sesión", async ({ page }) => {
  const mine = uniqueEmail("exporta");
  const other = uniqueEmail("ajena");
  await createVerifiedUser(mine, "Marta");
  await createVerifiedUser(other, "Ajena");
  await createPropertyFor(mine, "Piso Exportado");
  await createPropertyFor(other, "Piso Ajeno");
  await addData(mine, "Piso Exportado", "Inquilino Propio");
  await addData(other, "Piso Ajeno", "Inquilino Ajeno");

  await login(page, mine);
  await page.goto("/ajustes", { waitUntil: "networkidle" });
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar ZIP" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^mis-datos-\d{4}-\d{2}-\d{2}\.zip$/);
  const files = unzip(await readFile((await download.path())!));

  expect(Object.keys(files).sort()).toEqual(FILES);
  for (const content of Object.values(files)) expect(content.startsWith("﻿")).toBe(true);
  expect(files["cuenta.csv"]).toMatch(new RegExp(`^﻿nombre;email;fecha de alta\\r\\nMarta;${mine.replace(".", "\\.")};\\d{4}-`));
  expect(files["inmuebles.csv"]).toContain("Piso Exportado");
  expect(files["inquilinos.csv"]).toContain("Inquilino Propio");
  expect(files["movimientos.csv"]).toContain(';1234,50;');
  expect(files["movimientos.csv"]).toContain('"gasto; uno"');
  const all = Object.values(files).join("\n");
  expect(all).not.toContain("Piso Ajeno");
  expect(all).not.toContain("Inquilino Ajeno");
  expect(all).not.toContain(other);
  // R-USR-30: nunca la contraseña (ni su hash).
  const hash = await query(
    async (sql) => String((await sql`select a.password from account a join "user" u on u.id = a.user_id where u.email = ${mine}`)[0]!.password),
  );
  expect(all).not.toContain(hash);
  expect(all.toLowerCase()).not.toContain("contraseña");

  // R-USR-30: otro owner_id en la petición no cambia nada.
  const otherId = await userId(other);
  const response = await page.request.get(`/ajustes/exportar?ownerId=${otherId}&userId=${otherId}&id=${otherId}`);
  expect(response.status()).toBe(200);
  const forged = unzip(await response.body());
  expect(forged["cuenta.csv"]).toContain(mine);
  expect(Object.values(forged).join("\n")).not.toContain("Piso Ajeno");
});

// R-USR-31
test("el admin solo exporta su propia cuenta, aunque pida otra", async ({ page }) => {
  const victim = uniqueEmail("victima");
  await createVerifiedUser(victim, "Victima");
  await createPropertyFor(victim, "Piso Victima");
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await login(page, ADMIN_EMAIL);

  const victimId = await userId(victim);
  const response = await page.request.get(`/ajustes/exportar?ownerId=${victimId}&userId=${victimId}`);
  expect(response.status()).toBe(200);
  const files = unzip(await response.body());
  expect(files["cuenta.csv"]).toContain(ADMIN_EMAIL);
  const all = Object.values(files).join("\n");
  expect(all).not.toContain(victim);
  expect(all).not.toContain("Piso Victima");
});

// R-USR-40, R-USR-41
test("programar el borrado cierra las sesiones y entrar antes de la fecha lo cancela", async ({ page }) => {
  const email = uniqueEmail("borra");
  await createVerifiedUser(email, "Borra");
  await createPropertyFor(email, "Piso Borrable");
  await login(page, email);
  await page.goto("/ajustes", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Borrar cuenta" }).click();

  // R-USR-40: otro email se rechaza.
  await page.getByLabel("Escribe tu email para confirmar").fill("otra@example.com");
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  await expect(page.getByText("No es el email de tu cuenta")).toBeVisible();

  // R-USR-40, R-USR-41: el email en mayúsculas vale; se programa a 30 días y se cierran las sesiones.
  const before = Date.now();
  await page.getByLabel("Escribe tu email para confirmar").fill(email.toUpperCase());
  await page.getByRole("button", { name: "Borrar mi cuenta" }).click();
  await expect(page).toHaveURL(/\/borrado-programado/);
  await expect(page.getByText(/Tu cuenta se borrará el \d+ de \w+ de \d{4}/)).toBeVisible();

  const row = await query(
    async (sql) =>
      // La columna es `timestamp` sin zona en UTC: se lee como epoch para no depender de la zona local.
      (await sql`select extract(epoch from u.deletion_scheduled_at)::float8 as at,
        (select count(*)::int from session s where s.user_id = u.id) as sessions
        from "user" u where u.email = ${email}`)[0]!,
  );
  const days = (Number(row.at) * 1000 - before) / 86_400_000;
  expect(days).toBeGreaterThan(29.99);
  expect(days).toBeLessThan(30.01);
  expect(row.sessions).toBe(0);
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/login/);

  // R-USR-41: entrar antes de la fecha cancela y lo indica; los datos siguen.
  await login(page, email);
  await expect(page.getByRole("status").filter({ hasText: "Has cancelado el borrado de tu cuenta" })).toBeVisible();
  const after = await query(async (sql) => (await sql`select deletion_scheduled_at as at from "user" where email = ${email}`)[0]!);
  expect(after.at).toBeNull();
  await expect(page.getByText("1 inmueble activo")).toBeVisible();

  // El aviso es de un solo uso.
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByText("Has cancelado el borrado de tu cuenta")).toHaveCount(0);
});

// R-USR-42: llegada la fecha, iniciar sesión ya no cancela el borrado
test("con la fecha de borrado ya pasada no se puede entrar ni cancelar", async ({ page }) => {
  const email = uniqueEmail("vencida");
  await createVerifiedUser(email, "Vencida");
  await query((sql) => sql`update "user" set deletion_scheduled_at = (now() at time zone 'utc') - interval '1 minute' where email = ${email}`);
  await tryLogin(page, email);
  await expect(page.getByText("Correo o contraseña incorrectos")).toBeVisible();
  const row = await query(async (sql) => (await sql`select deletion_scheduled_at as at from "user" where email = ${email}`)[0]);
  // O sigue programada, o la purga ya la borró; nunca se cancela.
  if (row) expect(row.at).not.toBeNull();
});
