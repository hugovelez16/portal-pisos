import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, chooseOption, createVerifiedUser, disableModuleFor, enableModuleFor, goToNav } from "./helpers";

// El modulo `recibos` nace `hidden` (R-MOD-04): solo el admin lo usa (R-MOD-18), asi que estos tests van con el admin e2e.
test.describe.configure({ mode: "serial" });
test.afterAll(() => disableModuleFor(ADMIN_EMAIL, "recibos"));

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

function iso(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toLocaleDateString("sv-SE");
}

// R-RCB-01, R-MOD-17
test("recibos responde 404 con el modulo inactivo y sin entrada de menu", async ({ page }) => {
  const email = `recibos-off-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, "Sin Modulo");
  await login(page, email);
  expect((await page.goto("/recibos"))?.status()).toBe(404);
  expect((await page.goto("/recibos/informal?fecha=2026-11-03&importe=10&asunto=a&paga=b&cobra=c"))?.status()).toBe(404);
  await page.goto("/panel");
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Recibos", exact: true })).toHaveCount(0);
});

// R-RCB-05, R-RCB-06, R-RCB-07, R-RCB-08, R-RCB-09, R-RCB-10, R-RCB-11, R-MOV-16
test("generar un recibo informal A7 desde un cobro, retocarlo y tambien en blanco", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await disableModuleFor(ADMIN_EMAIL, "recibos");
  await login(page, ADMIN_EMAIL);

  const alias = `Piso Recibo ${Date.now()}`;
  const tenant = `Lucía Recibo ${Date.now()}`;
  await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Alias").fill(alias);
  await chooseOption(page.getByLabel("Tipo de vía"), "Calle");
  await page.getByLabel("Nombre de la vía").fill("Mayor");
  await page.getByLabel("Número", { exact: true }).fill("12");
  await page.getByLabel("Código postal").fill("28013");
  await page.getByLabel("Municipio").fill("Madrid");
  await page.getByLabel("Provincia").fill("Madrid");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByRole("heading", { name: alias })).toBeVisible();
  const path = new URL(page.url()).pathname;
  await page.goto("/inquilinos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre y apellidos").fill(tenant);
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  await page.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await page.getByLabel(tenant, { exact: true }).check();
  await page.getByLabel("Fecha de inicio").fill(iso(-60));
  await page.getByLabel("Fecha de fin").fill(iso(300));
  await page.getByLabel("Renta mensual (€)").fill("700");
  await page.getByLabel("Agua", { exact: true }).check();
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  await page.getByRole("link", { name: `Registrar cobro de ${tenant}` }).click();
  await page.getByRole("button", { name: "Añadir suministro" }).click();
  await chooseOption(page.getByLabel("Suministro 1", { exact: true }), "Agua");
  await page.getByLabel("Importe del suministro 1 (€)").fill("45");
  await page.getByRole("button", { name: "Guardar cobro" }).click();
  await expect(page).toHaveURL(/pestana=movimientos$/);

  // R-RCB-08: sin el modulo activo no hay boton.
  // La cuenta admin es compartida: se abre el cobro desde la pestana del inmueble propio.
  await page.getByRole("link", { name: /^Ver Alquiler/ }).click();
  await expect(page).toHaveURL(/\/movimientos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("link", { name: /^Generar recibo/ })).toHaveCount(0);

  // Con el modulo activo aparece el boton.
  await enableModuleFor(ADMIN_EMAIL, "recibos");
  await page.reload({ waitUntil: "networkidle" });
  const cobroUrl = page.url();
  await page.getByRole("link", { name: "Generar recibo informal" }).click();
  await expect(page).toHaveURL(/\/recibos\/informal\/nuevo\?cobro=/);

  // R-RCB-05, R-RCB-06: formulario prellenado desde el cobro.
  await expect(page.getByLabel("Importe (€)")).toHaveValue("745,00");
  await expect(page.getByLabel("Asunto")).toHaveValue(/^Renta [a-z]+ \d{4} \+ agua repercutida$/);
  await expect(page.getByLabel("Quién paga")).toHaveValue(tenant);
  await expect(page.getByLabel("Quién cobra")).toHaveValue("Admin");

  // R-RCB-07: todo es editable.
  await page.getByLabel("Asunto").fill("Renta y agua");
  await page.getByRole("button", { name: "Generar recibo" }).click();

  // R-RCB-09, R-RCB-10: hoja A7 con los datos y el recuadro de firma; no se guarda nada.
  await expect(page).toHaveURL(/\/recibos\/informal\?/);
  const sheet = page.getByRole("article", { name: "Recibo" });
  await expect(sheet).toContainText("745,00 €");
  await expect(sheet).toContainText("Renta y agua");
  await expect(sheet).toContainText(tenant);
  await expect(sheet).toContainText("Admin");
  await expect(sheet).toContainText("Firma");
  expect(await page.locator("style").evaluateAll((els) => els.some((el) => (el.textContent ?? "").includes("size: A7")))).toBe(true);

  // R-RCB-07: en blanco desde el menu.
  await goToNav(page, "Recibos");
  await expect(page).toHaveURL(/\/recibos$/);
  await page.getByRole("link", { name: "Recibo informal" }).click();
  await expect(page).toHaveURL(/\/recibos\/informal\/nuevo$/);
  await expect(page.getByLabel("Importe (€)")).toHaveValue("");
  await expect(page.getByLabel("Asunto")).toHaveValue("");

  // R-RCB-11: importe invalido vuelve al formulario con el error y lo escrito.
  await page.getByLabel("Importe (€)").fill("10,555");
  await page.getByLabel("Asunto").fill("Fianza");
  await page.getByLabel("Quién paga").fill("Ana");
  await page.getByRole("button", { name: "Generar recibo" }).click();
  await expect(page.getByText("El importe debe ser mayor que 0")).toBeVisible();
  await expect(page.getByLabel("Asunto")).toHaveValue("Fianza");

  // R-RCB-05, R-RCB-16, R-RCB-26, R-RCB-20: recibo formal desde el cobro, con enlace en el detalle y conservado al borrar el cobro.
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`insert into receipt_issuer (owner_id, issuer_name, issuer_id, issuer_address)
      select id, 'Admin SL', 'B12345678', 'Calle Luna 3' from "user" where email = ${ADMIN_EMAIL}
      on conflict (owner_id) do update set issuer_name = excluded.issuer_name, issuer_id = excluded.issuer_id, issuer_address = excluded.issuer_address`;
    await page.goto(cobroUrl, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Generar recibo formal" }).click();
    await expect(page).toHaveURL(/\/recibos\/nuevo\?cobro=/);
    await expect(page.getByLabel("Importe (€)")).toHaveValue("745,00");
    await expect(page.getByLabel("Concepto")).toHaveValue(/^Renta [a-z]+ \d{4} \+ agua repercutida$/);
    await expect(page.getByLabel("Quién paga")).toHaveValue(tenant);
    await expect(page.getByLabel("Dirección del inmueble")).toHaveValue(/Mayor 12/);
    await page.getByRole("button", { name: "Emitir recibo" }).click();
    await expect(page).toHaveURL(/\/recibos\/[0-9a-f-]{36}$/);
    const receiptId = page.url().split("/").pop()!;
    await expect(page.getByRole("article", { name: "Recibo formal" })).toContainText("setecientos cuarenta y cinco euros");
    await page.goto(cobroUrl, { waitUntil: "networkidle" });
    await expect(page.getByRole("link", { name: /^R-\d{4}$/ })).toBeVisible();
    await sql`delete from "transaction" where id = ${cobroUrl.split("/").pop()!}`;
    const [kept] = await sql`select transaction_id from receipt where id = ${receiptId}`;
    expect(kept).toBeDefined();
    expect(kept?.transaction_id).toBeNull();
  } finally {
    await sql.end();
  }
});

// R-RCB-03, R-RCB-04: un cobro ajeno, inexistente o mal formado se trata como inexistente (404).
test("el formulario desde un cobro ajeno o inexistente responde 404", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await enableModuleFor(ADMIN_EMAIL, "recibos");
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  let foreignId = "00000000-0000-4000-8000-000000000000";
  try {
    const [row] = await sql`select t.id from "transaction" t join "user" u on u.id = t.owner_id
      where u.email <> ${ADMIN_EMAIL} and t.lease_id is not null limit 1`;
    if (row) foreignId = String(row.id);
  } finally {
    await sql.end();
  }
  await login(page, ADMIN_EMAIL);
  for (const id of [foreignId, "00000000-0000-4000-8000-000000000001", "no-es-un-uuid"]) {
    expect((await page.goto(`/recibos/informal/nuevo?cobro=${id}`))?.status()).toBe(404);
    expect((await page.goto(`/recibos/nuevo?cobro=${id}`))?.status()).toBe(404);
  }
});

// R-RCB-12 a R-RCB-26, R-MOV-07
test("emitir un recibo formal numerado desde un cobro y en blanco, y anularlo", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await enableModuleFor(ADMIN_EMAIL, "recibos");
  await login(page, ADMIN_EMAIL);

  // R-RCB-12: sin datos para recibos no se emite y se avisa con enlace a Ajustes.
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`delete from receipt_issuer where owner_id = (select id from "user" where email = ${ADMIN_EMAIL})`;
  } finally {
    await sql.end();
  }
  await page.goto("/recibos/nuevo", { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Completarlos en Ajustes" })).toBeVisible();
  await page.getByLabel("Periodo").fill("Diciembre 2026");
  await page.getByLabel("Importe (€)").fill("800");
  await page.getByLabel("Concepto").fill("Renta");
  await page.getByLabel("Quién paga").fill("Marta Gil");
  await page.getByLabel("Dirección del inmueble").fill("Calle Sol 1 · 28001 Madrid");
  await page.getByRole("button", { name: "Emitir recibo" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Faltan tus datos para recibos" })).toBeVisible();
  await expect(page).toHaveURL(/\/recibos\/nuevo$/);

  // Datos para recibos en Ajustes (visible solo con el modulo activo).
  await page.goto("/ajustes", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre o razón social").fill("Ana Ruiz");
  await page.getByLabel("NIF", { exact: true }).fill("12345678Z");
  await page.getByLabel("Domicilio").fill("Calle Luna 3, Madrid");
  await page.getByRole("button", { name: "Guardar" }).last().click();
  await expect(page.getByRole("status").filter({ hasText: "Guardado" })).toBeVisible();

  // Emitir en blanco: toma el siguiente numero del usuario.
  await page.goto("/recibos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Periodo").fill("Diciembre 2026");
  await page.getByLabel("Importe (€)").fill("800");
  await page.getByLabel("Concepto").fill("Renta");
  await page.getByLabel("Quién paga").fill("Marta Gil");
  await page.getByLabel("Dirección del inmueble").fill("Calle Sol 1 · 28001 Madrid");
  await page.getByRole("button", { name: "Emitir recibo" }).click();
  await expect(page).toHaveURL(/\/recibos\/[0-9a-f-]{36}$/);
  const first = await page.getByTestId("receipt-number").innerText();
  const sheet = page.getByRole("article", { name: "Recibo formal" });
  await expect(sheet).toContainText("800,00 EUR (ochocientos euros)");
  await expect(sheet).toContainText("Marta Gil");
  await expect(sheet).toContainText("Ana Ruiz");
  await expect(sheet).toContainText("Firma");
  expect(await page.locator("style").evaluateAll((els) => els.some((el) => (el.textContent ?? "").includes("size: A4")))).toBe(true);

  // R-RCB-14: el siguiente recibo toma el numero consecutivo.
  await page.goto("/recibos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Periodo").fill("Enero 2027");
  await page.getByLabel("Importe (€)").fill("12,50");
  await page.getByLabel("Concepto").fill("Fianza");
  await page.getByLabel("Quién paga").fill("Marta Gil");
  await page.getByLabel("Dirección del inmueble").fill("Calle Sol 1 · 28001 Madrid");
  await page.getByRole("button", { name: "Emitir recibo" }).click();
  await expect(page.getByRole("article", { name: "Recibo formal" })).toContainText("doce euros con cincuenta céntimos");
  const second = await page.getByTestId("receipt-number").innerText();
  expect(Number(second.replace("R-", ""))).toBe(Number(first.replace("R-", "")) + 1);

  // R-RCB-25, R-RCB-18, R-RCB-19: anular pide confirmacion, conserva el numero y desaparece el boton.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Anular" }).click();
  await expect(page.getByLabel("Anulado")).toBeVisible();
  await expect(page.getByRole("button", { name: "Anular" })).toHaveCount(0);
  await expect(page.getByTestId("receipt-number")).toHaveText(second);

  // R-RCB-24: la lista con filtro por inmueble.
  await page.goto("/recibos", { waitUntil: "networkidle" });
  const list = page.getByRole("list", { name: "Recibos" });
  await expect(list).toContainText(first);
  await expect(list).toContainText("Anulado");
  await page.getByLabel("Inmueble").selectOption("Calle Sol 1 · 28001 Madrid");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(list).toContainText(second);
});

// R-RCB-03: el recibo de otro usuario responde 404.
test("el recibo formal de otro usuario responde 404", async ({ page }) => {
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await enableModuleFor(ADMIN_EMAIL, "recibos");
  const email = `recibos-ajeno-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, "Otra Persona");
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  let id: string;
  try {
    const [row] = await sql`insert into receipt (owner_id, number, issue_date, period, amount_cents, concept, payer_names,
      issuer_name, issuer_id, issuer_address, property_address)
      select id, 1, '2026-11-01', 'Noviembre 2026', 10000, 'Renta', 'X', 'Y', 'Z', 'W', 'V' from "user" where email = ${email}
      returning id`;
    id = String(row?.id);
  } finally {
    await sql.end();
  }
  await login(page, ADMIN_EMAIL);
  expect((await page.goto(`/recibos/${id}`))?.status()).toBe(404);
});
