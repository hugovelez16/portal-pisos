import { expect, test, type Page } from "@playwright/test";
import { PASSWORD, chooseOption, createVerifiedUser, goToNav } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function newUser(page: Page, tag: string) {
  const email = `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, tag);
  await login(page, email);
}

async function fillRequired(page: Page, alias: string) {
  await page.getByLabel("Alias").fill(alias);
  await chooseOption(page.getByLabel("Tipo de vía"), "Calle");
  await page.getByLabel("Nombre de la vía").fill("Mayor");
  await page.getByLabel("Número", { exact: true }).fill("12 bis");
  await page.getByLabel("Código postal").fill("28013");
  await page.getByLabel("Municipio").fill("Madrid");
  await page.getByLabel("Provincia").fill("Madrid");
}

// R-INM-02, R-INM-06 a R-INM-12, R-INM-19, R-INM-22, R-INM-23
test("alta, edicion, archivado y desarchivado de un inmueble", async ({ page }) => {
  await newUser(page, "propietaria");
  await goToNav(page, "Inmuebles");
  await expect(page).toHaveURL(/\/inmuebles$/);

  await page.getByRole("link", { name: "Añadir" }).click();
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Revisa los");
  await expect(page.getByText("Ponle un alias para reconocerlo en las listas")).toBeVisible();

  await fillRequired(page, "  Piso Centro  ");
  await page.getByLabel("Código postal").fill("2801");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByText("El código postal tiene 5 cifras")).toBeVisible();
  // El formulario conserva lo escrito tras un error.
  await expect(page.getByLabel("Municipio")).toHaveValue("Madrid");

  await page.getByLabel("Código postal").fill("28013");
  await page.getByLabel("Referencia catastral").fill("9872023 vh5797s 0001 wx");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByRole("heading", { name: "Piso Centro" })).toBeVisible();
  await expect(page.getByText("9872023VH5797S0001WX")).toBeVisible();
  await expect(page.getByText("Calle Mayor, 12 bis")).toBeVisible();

  await page.getByRole("link", { name: "Editar" }).click();
  await page.getByLabel("Alias").fill("Piso Centro Reformado");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("heading", { name: "Piso Centro Reformado" })).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archivar" }).click();
  await expect(page.getByText("Archivado", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Editar" })).toHaveCount(0);

  await goToNav(page, "Inmuebles");
  await expect(page.getByText("Aún no tienes inmuebles")).toBeVisible();
  await page.getByRole("link", { name: /Archivados \(1\)/ }).click();
  await page.getByRole("link", { name: /Piso Centro Reformado/ }).click();

  await page.getByRole("button", { name: "Desarchivar" }).click();
  await expect(page.getByRole("link", { name: "Editar" })).toBeVisible();

  // R-INM-15: sin nada asociado se puede borrar.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Borrar" }).click();
  await expect(page).toHaveURL(/\/inmuebles$/);
  await expect(page.getByText("Aún no tienes inmuebles")).toBeVisible();
});

// R-INM-20, R-INM-21
test("la referencia catastral es unica por usuario pero la direccion no", async ({ page }) => {
  await newUser(page, "catastro");
  for (const alias of ["Uno", "Dos"]) {
    await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
    await fillRequired(page, alias);
    await page.getByRole("button", { name: "Guardar inmueble" }).click();
    await expect(page.getByRole("heading", { name: alias })).toBeVisible();
  }

  await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await fillRequired(page, "Tres");
  await page.getByLabel("Referencia catastral").fill("9872023VH5797S0001WX");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByRole("heading", { name: "Tres" })).toBeVisible();

  await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await fillRequired(page, "Cuatro");
  await page.getByLabel("Referencia catastral").fill("9872023vh5797s0001wx");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByText("Ya tienes otro inmueble con esta referencia catastral")).toBeVisible();
});

// R-INM-02: tipo de via "Otro" con texto libre
test("el tipo de via Otro exige texto y se muestra en el detalle", async ({ page }) => {
  await newUser(page, "tipo-via");
  await page.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await fillRequired(page, "Piso Corrala");
  await chooseOption(page.getByLabel("Tipo de vía"), "Otro");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByText("Escribe el tipo de vía")).toBeVisible();

  await page.getByLabel("Otro tipo de vía").fill("Corrala");
  await page.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(page.getByRole("heading", { name: "Piso Corrala" })).toBeVisible();
  await expect(page.getByText("Corrala Mayor, 12 bis")).toBeVisible();
});

// R-INM-04, R-INM-05, R-INM-03
test("un usuario no puede ver, editar ni modificar el inmueble de otro", async ({ browser }) => {
  const ownerContext = await browser.newContext();
  const owner = await ownerContext.newPage();
  await newUser(owner, "duena");
  await owner.goto("/inmuebles/nuevo", { waitUntil: "networkidle" });
  await fillRequired(owner, "Privado");
  await owner.getByRole("button", { name: "Guardar inmueble" }).click();
  await expect(owner.getByRole("heading", { name: "Privado" })).toBeVisible();
  const url = new URL(owner.url());

  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await newUser(other, "intrusa");
  for (const path of [url.pathname, `${url.pathname}/editar`]) {
    const response = await other.goto(path);
    expect(response?.status()).toBe(404);
  }
  await other.goto("/inmuebles");
  await expect(other.getByText("Privado")).toHaveCount(0);

  // El dueño sigue viendolo intacto.
  await owner.reload();
  await expect(owner.getByRole("heading", { name: "Privado" })).toBeVisible();
  await ownerContext.close();
  await otherContext.close();
});

test("la zona de inmuebles redirige al login sin sesion", async ({ page }) => {
  await page.goto("/inmuebles");
  await expect(page).toHaveURL(/\/login$/);
});

// Sin regla de dominio: no cambia ninguna validacion, solo lleva al usuario al primer error.
test("al fallar el envio, el primer campo con error queda visible y enfocado", async ({ page }) => {
  await newUser(page, "foco");
  await goToNav(page, "Inmuebles");
  await page.getByRole("link", { name: "Añadir" }).click();

  // Todo relleno menos el alias, que esta arriba: al llegar al boton queda fuera de la pantalla.
  await chooseOption(page.getByLabel("Tipo de vía"), "Calle");
  await page.getByLabel("Nombre de la vía").fill("Mayor");
  await page.getByLabel("Número", { exact: true }).fill("12 bis");
  await page.getByLabel("Código postal").fill("28013");
  await page.getByLabel("Municipio").fill("Madrid");
  await page.getByLabel("Provincia").fill("Madrid");
  const guardar = page.getByRole("button", { name: "Guardar inmueble" });
  await guardar.scrollIntoViewIfNeeded();
  await expect(page.getByLabel("Alias")).not.toBeInViewport();

  await guardar.click();
  await expect(page.getByLabel("Alias")).toBeFocused();
  await expect(page.getByLabel("Alias")).toBeInViewport();
  await expect(page.getByRole("status").filter({ hasText: "Revisa los campos marcados" })).toBeVisible();
});
