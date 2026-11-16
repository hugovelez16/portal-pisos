import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, createVerifiedUser, goToNav, removeTestModule, seedTestModule, userModuleOf } from "./helpers";

// Todos los tests comparten la fila `prueba` de `module`: van en serie y la limpian al acabar.
test.describe.configure({ mode: "serial" });
test.afterAll(removeTestModule);

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

// Pulsa Guardar y espera a que la accion termine y la pagina se vuelva a pintar (respuesta POST y boton libre).
async function save(page: Page) {
  const button = page.locator('[data-module-admin="prueba"]').getByRole("button", { name: /^Guardar/ });
  await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), button.click()]);
  await expect(button).toBeEnabled();
}

function uniqueEmail(tag: string) {
  return `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

async function menuLink(page: Page, name: string) {
  const abrir = page.getByRole("button", { name: "Abrir menú" });
  if (await abrir.isVisible()) await abrir.click();
  return page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name, exact: true });
}

// R-MOD-06, R-MOD-09, R-MOD-10, R-MOD-17, R-MOD-19, R-MOD-20
test("activar y desactivar un modulo cambia el menu y el acceso, y desactivar avisa de que se conservan los datos", async ({ page }) => {
  await seedTestModule("available");
  const email = uniqueEmail("activa");
  await createVerifiedUser(email, "Activa");
  await login(page, email);

  await goToNav(page, "Módulos");
  await expect(page).toHaveURL(/\/modulos$/);
  const card = page.locator('[data-module="prueba"]');
  await expect(card).toContainText("Módulo de prueba");
  await expect(card).not.toContainText("Beta");
  await expect(await menuLink(page, "Módulo de prueba")).toHaveCount(0);
  expect((await page.goto("/prueba"))?.status()).toBe(404);

  await page.goto("/modulos");
  await page.locator('[data-module="prueba"]').getByRole("button", { name: /^Activar/ }).click();
  await expect(page.locator('[data-module="prueba"]').getByRole("button", { name: /^Desactivar/ })).toBeVisible();
  await expect(await menuLink(page, "Módulo de prueba")).toBeVisible();
  expect(await userModuleOf(email, "prueba")).toEqual({ enabled: true, betaGranted: false });
  expect((await page.goto("/prueba"))?.status()).toBe(200);

  await page.goto("/modulos");
  let aviso = "";
  page.once("dialog", async (dialog) => {
    aviso = dialog.message();
    await dialog.accept();
  });
  await page.locator('[data-module="prueba"]').getByRole("button", { name: /^Desactivar/ }).click();
  await expect(page.locator('[data-module="prueba"]').getByRole("button", { name: /^Activar/ })).toBeVisible();
  expect(aviso).toContain("se conservan");
  await expect(await menuLink(page, "Módulo de prueba")).toHaveCount(0);
  expect(await userModuleOf(email, "prueba")).toEqual({ enabled: false, betaGranted: false });
  expect((await page.goto("/prueba"))?.status()).toBe(404);
});

// R-MOD-05, R-MOD-06, R-MOD-08
test("un modulo hidden o beta sin invitacion no sale en el catalogo", async ({ page }) => {
  const email = uniqueEmail("vis");
  await createVerifiedUser(email, "Vis");
  await login(page, email);
  for (const status of ["hidden", "beta", "disabled"] as const) {
    await seedTestModule(status);
    await page.goto("/modulos");
    await expect(page.getByRole("heading", { name: "Módulos" })).toBeVisible();
    await expect(page.locator('[data-module="prueba"]')).toHaveCount(0);
  }
  await seedTestModule("available");
  await page.goto("/modulos");
  await expect(page.locator('[data-module="prueba"]')).toHaveCount(1);
});

// R-MOD-07
test("una fila sin codigo en el registro no se muestra", async ({ page }) => {
  const email = uniqueEmail("sincodigo");
  await createVerifiedUser(email, "Sin codigo");
  await login(page, email);
  // La fila `prueba` tiene codigo; una fila con otro codigo no.
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`insert into "module" (code, name, description, status) values ('sin-codigo', 'Fantasma', 'Sin codigo', 'available')
      on conflict (code) do nothing`;
    await page.goto("/modulos");
    await expect(page.getByText("Fantasma")).toHaveCount(0);
  } finally {
    await sql`delete from "module" where code = 'sin-codigo'`;
    await sql.end();
  }
});

// R-MOD-22, R-USR-14: lo que activa una cuenta no existe para otra
test("aislamiento: el modulo activado por una cuenta no se activa en otra", async ({ page, browser }) => {
  await seedTestModule("available");
  const ana = uniqueEmail("ana");
  const luis = uniqueEmail("luis");
  await createVerifiedUser(ana, "Ana");
  await createVerifiedUser(luis, "Luis");
  await login(page, ana);
  await page.goto("/modulos");
  await page.locator('[data-module="prueba"]').getByRole("button", { name: /^Activar/ }).click();
  await expect(page.locator('[data-module="prueba"]').getByRole("button", { name: /^Desactivar/ })).toBeVisible();
  expect((await page.goto("/prueba"))?.status()).toBe(200);

  const otro = await (await browser.newContext({ ...test.info().project.use })).newPage();
  await login(otro, luis);
  expect((await otro.goto("/prueba"))?.status()).toBe(404);
  await otro.goto("/modulos");
  await expect(otro.locator('[data-module="prueba"]').getByRole("button", { name: /^Activar/ })).toBeVisible();
  expect(await userModuleOf(luis, "prueba")).toBeNull();
  await otro.context().close();
});

// R-MOD-14, R-MOD-15, R-MOD-23, R-MOD-24
test.describe("administracion de modulos", () => {
  test("un usuario normal recibe 404 en la pestana y el admin ve el recuento", async ({ page }) => {
    await seedTestModule("available");
    const normal = uniqueEmail("normal");
    await createVerifiedUser(normal, "Normal");
    await login(page, normal);
    expect((await page.goto("/admin?pestana=modulos"))?.status()).toBe(404);
    await page.context().clearCookies();

    await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
    await login(page, ADMIN_EMAIL);
    await page.goto("/admin?pestana=modulos");
    const row = page.locator('[data-module-admin="prueba"]');
    await expect(row).toContainText("Cuentas con el módulo activo: ");
  });

  test("el admin edita el modulo, invita a una beta y quita la invitacion", async ({ page }) => {
    await seedTestModule("available");
    const invitada = uniqueEmail("invitada");
    await createVerifiedUser(invitada, "Invitada");
    await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
    await login(page, ADMIN_EMAIL);
    await page.goto("/admin?pestana=modulos");

    const row = page.locator('[data-module-admin="prueba"]');
    await row.getByLabel("Nombre").fill("Prueba renombrada");
    await row.getByLabel("Estado").selectOption("beta");
    await row.getByRole("button", { name: /^Guardar/ }).click();
    await expect(page.locator('[data-module-admin="prueba"]').getByRole("heading", { name: /Prueba renombrada/ })).toBeVisible();

    await row.getByLabel("Invitar por correo").fill(invitada);
    await row.getByRole("button", { name: /^Invitar/ }).click();
    await expect(row).toContainText(invitada);
    expect(await userModuleOf(invitada, "prueba")).toEqual({ enabled: false, betaGranted: true });

    await row.getByRole("button", { name: `Quitar a ${invitada}` }).click();
    await expect(row).not.toContainText(invitada);
    expect(await userModuleOf(invitada, "prueba")).toEqual({ enabled: false, betaGranted: false });
  });

  // R-MOD-23: tras Guardar el formulario muestra lo guardado, sin recargar
  test("tras guardar, el desplegable de estado y los campos muestran lo guardado; con error conservan lo escrito", async ({ page }) => {
    await seedTestModule("available");
    await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
    await login(page, ADMIN_EMAIL);
    await page.goto("/admin?pestana=modulos");

    const row = page.locator('[data-module-admin="prueba"]');
    await row.getByLabel("Estado").selectOption("hidden");
    await row.getByLabel("Orden").fill("7");
    await save(page);
    await expect(row.getByLabel("Estado")).toHaveValue("hidden");
    await expect(row.getByLabel("Orden")).toHaveValue("7");
    await row.getByLabel("Estado").selectOption("disabled");
    await save(page);
    await expect(row.getByLabel("Estado")).toHaveValue("disabled");

    // Error de validacion: nombre solo con espacios; se ve el error y no se pierde lo escrito.
    await row.getByLabel("Estado").selectOption("beta");
    await row.getByLabel("Nombre").fill("   ");
    await save(page);
    await expect(row.getByRole("alert")).toBeVisible();
    await expect(row.getByLabel("Estado")).toHaveValue("beta");
    await expect(row.getByLabel("Nombre")).toHaveValue("   ");
  });

  test("la cuenta invitada a una beta la ve con etiqueta Beta y la puede activar", async ({ page }) => {
    await seedTestModule("beta");
    const invitada = uniqueEmail("beta");
    await createVerifiedUser(invitada, "Beta");
    // Invitacion hecha con la misma ruta de datos que la accion del admin (R-MOD-15).
    const { default: postgres } = await import("postgres");
    const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
    try {
      await sql`insert into "user_module" (owner_id, module_code, enabled, beta_granted)
        select id, 'prueba', false, true from "user" where email = ${invitada}`;
    } finally {
      await sql.end();
    }
    await login(page, invitada);
    await page.goto("/modulos");
    const card = page.locator('[data-module="prueba"]');
    await expect(card).toContainText("Beta");
    await card.getByRole("button", { name: /^Activar/ }).click();
    await expect(card.getByRole("button", { name: /^Desactivar/ })).toBeVisible();
    expect((await page.goto("/prueba"))?.status()).toBe(200);
  });
});
