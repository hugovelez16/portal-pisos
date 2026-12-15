import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, chooseOption, createVerifiedUser, optionTexts } from "./helpers";

async function newUser(page: Page, tag: string) {
  const email = `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, tag);
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function newProperty(page: Page, alias: string) {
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
  return new URL(page.url()).pathname;
}

async function fillTransaction(page: Page, v: { kind: "Gasto" | "Ingreso"; amount: string; date: string; property: string; category: string }) {
  await page.getByText(v.kind, { exact: true }).first().click();
  await page.getByLabel("Importe (€)").fill(v.amount);
  await page.getByLabel("Fecha").fill(v.date);
  await chooseOption(page.getByLabel("Inmueble"), v.property);
  await chooseOption(page.getByLabel("Categoría"), v.category);
}

// R-MOV-05, R-MOV-07, R-MOV-26, R-MOV-37, R-MOV-14, R-MOV-41, R-MOV-32 (filtros plegados; la exportación del filtro la cubre movimientos-csv)
test("alta, filtros, edicion, duplicado y borrado de movimientos", async ({ page }) => {
  await newUser(page, "movs");
  const path = await newProperty(page, "Piso Centro");
  await newProperty(page, "Piso Playa");

  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Revisa los");

  // R-MOV-07: importe invalido.
  await fillTransaction(page, { kind: "Gasto", amount: "10,555", date: "2026-11-10", property: "Piso Centro", category: "Luz" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByText("El importe debe ser mayor que 0")).toBeVisible();

  // R-MOV-37: con tipo Gasto no se ofrece una categoria de ingreso.
  expect((await optionTexts(page.getByLabel("Categoría"))).filter((t) => t.includes("Alquiler"))).toHaveLength(0);

  // El formulario conserva lo escrito tras el error. React reinicia el formulario al terminar la action
  // (con el mismo valor, asi que toHaveValue no lo detecta): se espera a que el boton vuelva a estar
  // activo y el campo marcado como invalido antes de escribir, o el reinicio pisa el valor nuevo.
  await expect(page.getByLabel("Importe (€)")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Guardar movimiento" })).toBeEnabled();
  await expect(page.getByLabel("Importe (€)")).toHaveValue("10,555");
  await page.getByLabel("Importe (€)").fill("52,5");
  await expect(page.getByLabel("Importe (€)")).toHaveValue("52,5");
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByText("-52,50 €")).toBeVisible();

  // R-MOV-05: fecha futura admitida; ingreso en otro inmueble.
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Ingreso", amount: "700", date: "2099-01-05", property: "Piso Playa", category: "Alquiler" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByText("+700,00 €")).toBeVisible();

  // Filtros plegados por defecto: solo se ve el boton Filtros.
  const filtersButton = page.getByRole("button", { name: "Filtros", exact: true });
  await expect(filtersButton).toHaveAttribute("aria-expanded", "false");
  await expect(filtersButton).toHaveAttribute("aria-controls", "filtros-movimientos");
  await expect(page.getByLabel("Tipo", { exact: true })).toBeHidden();
  await filtersButton.click();
  await expect(page.getByRole("button", { name: "Filtros", exact: true })).toHaveAttribute("aria-expanded", "true");

  // Filtros por tipo e inmueble.
  await chooseOption(page.getByLabel("Tipo", { exact: true }), "Ingreso");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByText("+700,00 €")).toBeVisible();
  await expect(page.getByText("-52,50 €")).toHaveCount(0);
  // Con un filtro activo el panel sigue desplegado y el boton cuenta los filtros.
  await expect(page).toHaveURL(/tipo=income/);
  await expect(page.getByRole("button", { name: "Filtros (1)" })).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: "Quitar filtros" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByRole("button", { name: "Filtros", exact: true })).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  await page.getByLabel("Hasta").fill("2026-12-31");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByText("+700,00 €")).toHaveCount(0);
  await expect(page.getByText("-52,50 €")).toBeVisible();

  // Edicion.
  await page.getByRole("link", { name: /Ver Luz/ }).click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await page.getByLabel("Importe (€)").fill("60");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("-60,00 €")).toBeVisible();

  // R-MOV-26: duplicar copia los campos.
  await page.getByRole("link", { name: /Duplicar Luz/ }).click();
  await expect(page.getByLabel("Importe (€)")).toHaveValue("60,00");
  await page.getByLabel("Fecha").fill("2026-12-10");
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByText("-60,00 €")).toHaveCount(2);

  // Pestana Movimientos de la ficha del inmueble.
  await page.goto(path, { waitUntil: "networkidle" });
  await page.getByRole("tab", { name: "Movimientos" }).click();
  await expect(page.getByText("-60,00 €")).toHaveCount(2);

  // Borrado.
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Ver Luz/ }).first().click();
  await page.getByRole("link", { name: "Editar", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByText("-60,00 €")).toHaveCount(1);
});

// R-MOV-14, R-INM-23
test("un inmueble archivado no admite movimientos nuevos y los suyos son de solo lectura", async ({ page }) => {
  await newUser(page, "archivo");
  const path = await newProperty(page, "Piso Archivado");
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "30", date: "2026-11-01", property: "Piso Archivado", category: "Agua" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByText("-30,00 €")).toBeVisible();

  // R-INM-15: con movimientos no se puede borrar el inmueble.
  await page.goto(path, { waitUntil: "networkidle" });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page.getByText("tiene datos asociados")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("Archivado", { exact: true })).toBeVisible();

  await page.goto("/movimientos", { waitUntil: "networkidle" });
  // El estado es una columna secundaria: en movil se oculta, pero sigue en la fila.
  await expect(page.getByRole("row").filter({ hasText: "Agua" })).toContainText("Solo lectura");
  await expect(page.getByRole("link", { name: /Ver Agua/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Duplicar Agua/ })).toHaveCount(0);
});

// R-MOV-22, R-MOV-39, R-MOV-40, R-MOV-41
test("categorias propias: nombre unico, renombrar, borrar y archivar", async ({ page }) => {
  await newUser(page, "cats");
  await newProperty(page, "Piso Uno");
  await page.goto("/ajustes/categorias", { waitUntil: "networkidle" });

  await page.getByLabel("Nombre", { exact: true }).first().fill("Luz");
  await page.getByRole("button", { name: "Añadir categoría" }).click();
  await expect(page.getByText("Ese nombre ya lo usa una categoría base")).toBeVisible();

  await page.getByLabel("Nombre", { exact: true }).first().fill("Jardín");
  await page.getByRole("button", { name: "Añadir categoría" }).click();
  await expect(page.getByLabel("Nombre de Jardín")).toBeVisible();

  await page.getByLabel("Nombre", { exact: true }).first().fill("jardín");
  await page.getByRole("button", { name: "Añadir categoría" }).click();
  await expect(page.getByText("Ya tienes una categoría con ese nombre")).toBeVisible();

  await page.getByLabel("Nombre de Jardín").fill("Jardinería");
  await page.getByRole("button", { name: "Renombrar" }).click();
  await expect(page.getByLabel("Nombre de Jardinería")).toBeVisible();

  // Se usa en un movimiento: ya no se borra, se archiva.
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "20", date: "2026-11-02", property: "Piso Uno", category: "Jardinería" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByRole("row").filter({ hasText: "Jardinería" })).toBeVisible();

  await page.goto("/ajustes/categorias", { waitUntil: "networkidle" });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar Jardinería" }).click();
  await expect(page.getByText("(archivada)")).toBeVisible();

  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  expect((await optionTexts(page.getByLabel("Categoría"))).filter((t) => t.includes("Jardinería"))).toHaveLength(0);
});

// R-MOV-02, R-MOV-03, R-MOV-04, R-MOV-23
test("un usuario no ve ni modifica los movimientos, inmuebles ni categorias de otro", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await newUser(owner, "duena");
  await newProperty(owner, "Privado");
  await owner.goto("/ajustes/categorias", { waitUntil: "networkidle" });
  await owner.getByLabel("Nombre", { exact: true }).first().fill("Secreta");
  await owner.getByRole("button", { name: "Añadir categoría" }).click();
  await expect(owner.getByLabel("Nombre de Secreta")).toBeVisible();
  await owner.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(owner, { kind: "Gasto", amount: "99", date: "2026-11-03", property: "Privado", category: "Secreta" });
  await owner.getByRole("button", { name: "Guardar movimiento" }).click();
  await owner.getByRole("link", { name: /Ver Secreta/ }).click();
  await owner.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(owner).toHaveURL(/\/editar$/);
  const editPath = new URL(owner.url()).pathname;

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await newUser(other, "intrusa");
  const response = await other.goto(editPath);
  expect(response?.status()).toBe(404);
  await other.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(other.getByText("-99,00 €")).toHaveCount(0);
  await other.goto("/ajustes/categorias", { waitUntil: "networkidle" });
  await expect(other.getByLabel("Nombre de Secreta")).toHaveCount(0);

  await owner.reload();
  await expect(owner.getByLabel("Importe (€)")).toHaveValue("99,00");
  await ownerContext.close();
  await otherContext.close();
});

test("la zona de movimientos redirige al login sin sesion", async ({ page }) => {
  await page.goto("/movimientos");
  await expect(page).toHaveURL(/\/login$/);
});

// R-MOV-12, ADR-0005: el justificante se abre con un clic desde la lista, sin entrar en la edicion.
test("el justificante de un movimiento se abre desde la lista", async ({ page }) => {
  await newUser(page, "movs-doc");
  await newProperty(page, "Piso Documentos");

  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "30", date: "2026-11-10", property: "Piso Documentos", category: "Luz" });
  await page.getByRole("button", { name: "Añadir enlace" }).click();
  await page.getByLabel("Nombre del enlace 1").fill("Justificante");
  await page.getByLabel("Dirección del enlace 1").fill("https://example.com/justificante.pdf");
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);

  const link = page.getByRole("link", { name: "Abrir justificante" });
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute("href", "https://example.com/justificante.pdf");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");

  const popup = page.waitForEvent("popup");
  await link.click();
  await popup;
  await expect(page).toHaveURL(/\/movimientos$/);

  // Sin justificante no hay boton.
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "12", date: "2026-11-11", property: "Piso Documentos", category: "Agua" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByText("-12,00 €")).toBeVisible();
  // Siguen siendo 2 movimientos y solo uno (el de 30 €) tiene boton.
  await expect(page.getByRole("link", { name: "Abrir justificante" })).toHaveCount(1);
});

// R-ENL-01, R-ENL-06, R-ENL-08: con varios enlaces el boton despliega una lista de nombres y abre el elegido.
test("un movimiento con dos enlaces los lista por nombre y abre uno", async ({ page }) => {
  await newUser(page, "movs-enlaces");
  await newProperty(page, "Piso Enlaces");

  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "45", date: "2026-11-12", property: "Piso Enlaces", category: "Luz" });
  const add = page.getByRole("button", { name: "Añadir enlace" });
  await add.click();
  await page.getByLabel("Nombre del enlace 1").fill("Parte 12/03/2026");
  await page.getByLabel("Dirección del enlace 1").fill("https://example.com/parte.pdf");
  await add.click();
  await page.getByLabel("Nombre del enlace 2").fill("Póliza 2026");
  await page.getByLabel("Dirección del enlace 2").fill("https://example.com/poliza.pdf");
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);

  const button = page.getByRole("button", { name: "Abrir justificante (2 enlaces)" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Parte 12/03/2026" })).toHaveAttribute("href", "https://example.com/parte.pdf");
  const popup = page.waitForEvent("popup");
  await page.getByRole("menuitem", { name: "Póliza 2026" }).click();
  expect((await popup).url()).toBe("https://example.com/poliza.pdf");

  // R-ENL-10: duplicar copia los enlaces.
  await page.getByRole("link", { name: /Duplicar Luz/ }).click();
  await expect(page.getByLabel("Nombre del enlace 1")).toHaveValue("Parte 12/03/2026");
  await expect(page.getByLabel("Nombre del enlace 2")).toHaveValue("Póliza 2026");
  await page.goBack();

  // Quitar un enlace deja el boton directo con el otro.
  await page.getByRole("link", { name: "Ver Luz" }).first().click();
  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByRole("button", { name: "Quitar el enlace 1" }).click();
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByRole("link", { name: "Abrir justificante" })).toHaveAttribute("href", "https://example.com/poliza.pdf");
});

// Lista en tabla (#254): la fila entera abre el detalle, con teclado, sin que Duplicar la dispare ni haya desbordamiento horizontal.
test("la fila de la lista de movimientos abre el detalle con clic y con teclado", async ({ page }) => {
  await newUser(page, "tabla");
  await newProperty(page, "Piso Tabla");
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "41", date: "2026-11-05", property: "Piso Tabla", category: "Luz" });
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page.getByText("-41,00 €")).toBeVisible();

  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(page.getByRole("columnheader", { name: "Importe" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Fecha" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // Clic en la celda del importe (no en el enlace) abre el detalle.
  // El enlace estirado cubre la celda, asi que se pulsa por coordenadas como lo haria una persona.
  const box = await page.getByRole("cell", { name: "-41,00 €" }).boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page).toHaveURL(/\/movimientos\/[0-9a-f-]{36}$/);

  // Teclado: Tab hasta el enlace de la fila y Enter.
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Ver Luz/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/movimientos\/[0-9a-f-]{36}$/);

  // Duplicar no dispara la navegacion de la fila.
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Duplicar Luz/ }).click();
  await expect(page).toHaveURL(/\/movimientos\/nuevo\?duplicar=/);
});

// R-MOV-42, R-MOV-43, R-MOV-44, R-MOV-09, R-MOV-15
test("el alta vincula el movimiento a un contrato del inmueble y abre el cobro con uno de alquiler", async ({ page }) => {
  await newUser(page, "vincular");
  const path = await newProperty(page, "Piso Vinculo");
  await newProperty(page, "Piso Sin Contratos");
  const day = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return date.toLocaleDateString("sv-SE");
  };

  await page.goto("/inquilinos/nuevo", { waitUntil: "networkidle" });
  await page.getByLabel("Nombre y apellidos").fill("Ana Vinculo");
  await page.getByRole("button", { name: "Guardar inquilino" }).click();
  await expect(page).toHaveURL(/\/inquilinos$/);
  // Contrato ya finalizado: tambien se ofrece (R-MOV-11).
  await page.goto(`${path}/alquiler/nuevo`, { waitUntil: "networkidle" });
  await page.getByLabel("Ana Vinculo", { exact: true }).check();
  await page.getByLabel("Fecha de inicio").fill(day(-400));
  await page.getByLabel("Fecha de fin").fill(day(-30));
  await page.getByLabel("Renta mensual (€)").fill("700");
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=alquiler$/);
  await page.goto(`${path}?pestana=servicios`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Añadir contrato de servicio" }).first().click();
  await chooseOption(page.getByLabel("Tipo de servicio"), "Luz");
  await page.getByLabel("Proveedor").fill("Endesa");
  await page.getByRole("button", { name: "Guardar contrato" }).click();
  await expect(page).toHaveURL(/pestana=servicios/);

  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  const link = page.getByLabel("Vincular a (opcional)");
  await fillTransaction(page, { kind: "Ingreso", amount: "700", date: "2026-11-05", property: "Piso Vinculo", category: "Alquiler" });
  await page.getByLabel("Notas").fill("Pago de noviembre");
  const withIncome = await optionTexts(link);
  expect(withIncome.some((t) => t.startsWith("Servicio: Luz - Endesa"))).toBe(true);
  expect(withIncome.some((t) => t.startsWith("Alquiler: Ana Vinculo"))).toBe(true);

  // R-MOV-42: al cambiar de inmueble el selector se vacia y solo ofrece los de ese inmueble.
  await chooseOption(link, /^Alquiler: Ana Vinculo/);
  await chooseOption(page.getByLabel("Inmueble"), "Piso Sin Contratos");
  await expect(link).toHaveText(/Sin vincular/);
  expect(await optionTexts(link)).toHaveLength(0);
  await chooseOption(page.getByLabel("Inmueble"), "Piso Vinculo");

  // R-MOV-44: con un gasto no se ofrecen contratos de alquiler.
  await page.getByText("Gasto", { exact: true }).first().click();
  const withExpense = await optionTexts(link);
  expect(withExpense.some((t) => t.startsWith("Alquiler:"))).toBe(false);
  expect(withExpense.some((t) => t.startsWith("Servicio: Luz - Endesa"))).toBe(true);

  // R-MOV-44, R-MOV-15: el contrato de alquiler abre el cobro con fecha y notas, sin crear el ingreso.
  await page.getByText("Ingreso", { exact: true }).first().click();
  await chooseOption(page.getByLabel("Categoría"), "Alquiler");
  await chooseOption(link, /^Alquiler: Ana Vinculo/);
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/alquiler\/[0-9a-f-]{36}\/cobro\/nuevo\?fecha=2026-11-05/);
  await expect(page.getByLabel("Fecha")).toHaveValue("2026-11-05");
  await expect(page.getByLabel("Notas")).toHaveValue("Pago de noviembre");
  await page.goto("/movimientos", { waitUntil: "networkidle" });
  await expect(page.getByText("700,00 €")).toHaveCount(0);

  // R-MOV-43: con un contrato de servicio el gasto se crea enlazado.
  await page.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await fillTransaction(page, { kind: "Gasto", amount: "33", date: "2026-11-06", property: "Piso Vinculo", category: "Luz" });
  await chooseOption(page.getByLabel("Vincular a (opcional)"), /^Servicio: Luz - Endesa/);
  await page.getByRole("button", { name: "Guardar movimiento" }).click();
  await expect(page).toHaveURL(/\/movimientos$/);
  await expect(page.getByText("-33,00 €")).toBeVisible();

  // R-MOV-03, ADR-0002: los contratos de otro usuario no se ofrecen.
  const intruderContext = await page.context().browser()!.newContext();
  const intruder = await intruderContext.newPage();
  await newUser(intruder, "intruso-vinculo");
  await newProperty(intruder, "Piso Intruso");
  await intruder.goto("/movimientos/nuevo", { waitUntil: "networkidle" });
  await chooseOption(intruder.getByLabel("Inmueble"), "Piso Intruso");
  await intruder.getByText("Ingreso", { exact: true }).first().click();
  expect(await optionTexts(intruder.getByLabel("Vincular a (opcional)"))).toHaveLength(0);
  await intruderContext.close();
});
