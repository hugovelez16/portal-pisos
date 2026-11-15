import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, PASSWORD, chooseOption, createVerifiedUser, goToNav, goToUserMenu } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

function uniqueEmail(tag: string) {
  return `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

// R-COM-02, R-COM-04, R-COM-05, R-COM-08, R-COM-09
test("un usuario envía un fallo y una mejora y el admin los ve y los marca como revisados", async ({ page, browser }) => {
  const author = uniqueEmail("autora");
  const tag = `${Date.now()}`;
  const bugText = `La lista de movimientos no se actualiza al guardar ${tag}`;
  const ideaText = `Me gustaría exportar el resumen a PDF ${tag}`;
  const questionText = `¿Cómo se archiva un inmueble vendido? ${tag}`;
  await createVerifiedUser(author, "Autora");
  await login(page, author);

  // R-COM-05: abierto desde Movimientos, la sección viene marcada.
  await goToNav(page, "Movimientos");
  await expect(page).toHaveURL(/\/movimientos$/);
  await goToUserMenu(page, "Enviar comentario");
  await expect(page).toHaveURL(/\/comentarios\?desde=%2Fmovimientos$/);
  await expect(page.getByLabel("Sección donde ocurrió")).toContainText("Movimientos");

  // R-COM-03: un texto corto se rechaza.
  await page.getByLabel("Qué ha pasado").fill("corto");
  await page.getByRole("button", { name: "Enviar comentario" }).click();
  await expect(page.getByText("Escribe de 10 a 2000 caracteres")).toBeVisible();

  await page.getByLabel("Qué ha pasado").fill(bugText);
  await page.getByRole("button", { name: "Enviar comentario" }).click();
  await expect(page.getByRole("status")).toContainText("hemos recibido tu comentario");

  // R-COM-02: con una mejora no se pide sección.
  await page.getByLabel("Una mejora").check();
  await expect(page.getByLabel("Sección donde ocurrió")).toHaveCount(0);
  await page.getByLabel("Qué propones").fill(ideaText);
  await page.getByRole("button", { name: "Enviar comentario" }).click();
  await expect(page.getByRole("status")).toContainText("hemos recibido tu comentario");

  // R-COM-12: desde /comentarios también se puede enviar una pregunta, sin sección y con aviso del email.
  await page.getByLabel("Una pregunta").check();
  await expect(page.getByLabel("Sección donde ocurrió")).toHaveCount(0);
  await expect(page.getByText(`Te responderemos a ${author}`, { exact: true })).toBeVisible();
  await page.getByLabel("Qué quieres preguntar").fill(questionText);
  await page.getByRole("button", { name: "Enviar pregunta" }).click();
  await expect(page.getByRole("status")).toContainText("hemos recibido tu pregunta");

  // R-COM-07, R-COM-08: el autor no accede a la lista.
  expect((await page.goto("/admin?pestana=comentarios"))?.status()).toBe(404);

  const adminPage = await browser.newPage();
  await createVerifiedUser(ADMIN_EMAIL, "Admin").catch(() => undefined);
  await login(adminPage, ADMIN_EMAIL);
  await adminPage.goto("/admin");
  await adminPage.getByRole("link", { name: "Comentarios" }).click();
  await expect(adminPage).toHaveURL(/pestana=comentarios/);

  const bug = adminPage.locator("li[data-feedback]").filter({ hasText: bugText });
  await expect(bug).toContainText(author);
  await expect(bug).toContainText("Fallo");
  await expect(bug).toContainText("Sección: Movimientos");
  await expect(bug).toContainText("/movimientos");
  await expect(bug).toContainText("versión");
  const idea = adminPage.locator("li[data-feedback]").filter({ hasText: ideaText });
  await expect(idea).toContainText("Mejora");
  await expect(idea).not.toContainText("Sección:");

  const question = adminPage.locator("li[data-feedback]").filter({ hasText: questionText });
  await expect(question).toContainText("Pregunta");
  await expect(question.getByRole("link", { name: "Responder por correo" })).toHaveAttribute("href", new RegExp(`^mailto:${author}`));

  // R-COM-08: filtro por tipo y sección.
  await chooseOption(adminPage.getByLabel("Tipo"), "Mejora");
  await adminPage.getByRole("button", { name: "Filtrar" }).click();
  await expect(adminPage.getByText(ideaText)).toBeVisible();
  await expect(adminPage.getByText(bugText)).toHaveCount(0);
  await chooseOption(adminPage.getByLabel("Tipo"), "Fallo");
  await chooseOption(adminPage.getByLabel("Sección", { exact: true }), "Movimientos");
  await adminPage.getByRole("button", { name: "Filtrar" }).click();
  await expect(adminPage.getByText(bugText)).toBeVisible();
  await expect(adminPage.getByText(ideaText)).toHaveCount(0);

  // R-COM-09: marcar como revisado.
  const target = adminPage.locator("li[data-feedback]").filter({ hasText: bugText });
  await target.getByRole("button", { name: "Marcar como revisado" }).click();
  await expect(target).toContainText("Revisado");
  await adminPage.close();
});
