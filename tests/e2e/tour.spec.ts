import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { PASSWORD, createPropertyFor, createVerifiedUser, goToUserMenu } from "./helpers";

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

type Expected = { title: string; url?: RegExp };

// Pasos de una cuenta sin inmuebles ni modulos, en orden (R-USR-67).
const EMPTY_STEPS: Expected[] = [
  { title: "Bienvenido a portal-pisos" },
  { title: "Menú lateral" },
  { title: "Panel", url: /\/panel$/ },
  { title: "Añadir un inmueble", url: /\/inmuebles$/ },
  { title: "Activos y archivados", url: /\/inmuebles$/ },
  { title: "Añadir un inquilino", url: /\/inquilinos$/ },
  { title: "Activos y archivados", url: /\/inquilinos$/ },
  { title: "Añadir contactos y roles", url: /\/contactos$/ },
  { title: "Filtrar por rol", url: /\/contactos$/ },
  { title: "Añadir, exportar y recurrentes", url: /\/movimientos$/ },
  { title: "Filtros", url: /\/movimientos$/ },
  { title: "Lista de movimientos", url: /\/movimientos$/ },
  { title: "Plantillas recurrentes", url: /\/movimientos\/recurrentes$/ },
  { title: "Pendientes: confirmar u omitir", url: /\/movimientos\/recurrentes$/ },
  { title: "Resumen", url: /\/resumen$/ },
  { title: "Ajustes", url: /\/ajustes$/ },
  { title: "Exportar tus datos", url: /\/ajustes$/ },
  { title: "Menú de tu nombre", url: /\/ajustes$/ },
  { title: "Botón de ayuda", url: /\/ajustes$/ },
];

async function walk(page: Page, steps: Expected[]) {
  for (const [i, step] of steps.entries()) {
    await expect(page.getByRole("dialog", { name: step.title, exact: true })).toBeVisible();
    await expect(page.getByText(`Paso ${i + 1} de ${steps.length}`)).toBeVisible();
    if (step.url) await expect(page).toHaveURL(step.url);
    const last = i === steps.length - 1;
    await page.getByRole("button", { name: last ? "Terminar" : "Siguiente" }).click();
  }
}

// R-USR-65, R-USR-67: cuenta vacia; el tutorial recorre todas las paginas sin romperse.
test("el primer acceso abre el tutorial, que recorre cada pagina con la cuenta vacia", async ({ page }) => {
  const email = `tour-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Primera Vez", { tourSeen: false });
  await login(page, email);

  await walk(page, EMPTY_STEPS);

  // R-USR-66: terminar el recorrido lo marca como visto.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect.poll(() => tourSeenAt(email)).not.toBeNull();

  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

// R-USR-67: con un inmueble el tutorial entra en su ficha y en cada pestana; Anterior vuelve entre paginas.
test("con un inmueble el tutorial visita la ficha y Anterior funciona entre paginas", async ({ page }) => {
  const email = `tour-datos-${Date.now()}@example.com`;
  await createVerifiedUser(email, "Con Datos", { tourSeen: false });
  const id = await createPropertyFor(email, "Piso Tutorial");
  await login(page, email);

  const ficha = new RegExp(`/inmuebles/${id}$`);
  const pestana = (name: string) => new RegExp(`/inmuebles/${id}\\?pestana=${name}$`);
  const steps: Expected[] = [
    ...EMPTY_STEPS.slice(0, 5),
    { title: "Ficha del inmueble", url: ficha },
    { title: "Archivar y borrar", url: ficha },
    { title: "Contratos de servicio", url: pestana("servicios") },
    { title: "Contratos de alquiler", url: pestana("alquiler") },
    { title: "Contactos del inmueble", url: pestana("contactos") },
    { title: "Movimientos del inmueble", url: pestana("movimientos") },
    ...EMPTY_STEPS.slice(5),
  ];

  for (let i = 0; i < 8; i++) await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("dialog", { name: "Contratos de alquiler", exact: true })).toBeVisible();
  await expect(page).toHaveURL(pestana("alquiler"));
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByRole("dialog", { name: "Contratos de servicio", exact: true })).toBeVisible();
  await expect(page).toHaveURL(pestana("servicios"));
  await page.getByRole("button", { name: "Anterior" }).click();
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByRole("dialog", { name: "Ficha del inmueble", exact: true })).toBeVisible();
  // El paso resalta su elemento: con la ficha cargada existe el recuadro de resalte.
  await expect(page.locator('div[aria-hidden="true"].ring-primary')).toBeVisible();
  await page.getByRole("button", { name: "Anterior" }).click();
  await expect(page.getByRole("dialog", { name: "Activos y archivados", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/inmuebles$/);

  // Se retoma el recorrido completo desde el principio: Saltar y "Ver tutorial" lo relanzan.
  await page.getByRole("button", { name: "Saltar" }).click();
  await goToUserMenu(page, "Ver tutorial");
  await walk(page, steps);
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
