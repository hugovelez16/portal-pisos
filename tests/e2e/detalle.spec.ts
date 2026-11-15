import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import { PASSWORD, createPropertyFor, createVerifiedUser } from "./helpers";

async function login(page: Page, email: string) {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/panel$/);
}

async function newUser(page: Page, tag: string): Promise<string> {
  const email = `${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(email, tag);
  await login(page, email);
  return email;
}

type Seed = {
  propertyId: string;
  tenantId: string;
  contactId: string;
  contractId: string;
  leaseId: string;
  transactionId: string;
  templateId: string;
  categoryName: string;
  collectionId: string;
};

/** Crea un inmueble con un elemento de cada tipo directamente en la base. */
async function seed(email: string): Promise<Seed> {
  const propertyId = await createPropertyFor(email, "Piso Detalle");
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [owner] = await sql`select id from "user" where email = ${email}`;
    const ownerId = String(owner!.id);
    const [tenant] = await sql`insert into "tenant" (owner_id, name, phone) values (${ownerId}, 'Inquilina Detalle', '600111222') returning id`;
    const [contact] = await sql`insert into "contact" (owner_id, name, phone) values (${ownerId}, 'Fontanero Detalle', '600333444') returning id`;
    const [contract] = await sql`insert into service_contract (owner_id, property_id, service_type, provider, holder)
      values (${ownerId}, ${propertyId}, 'gas', 'Naturgy Detalle', 'owner') returning id`;
    const [second] = await sql`insert into "tenant" (owner_id, name, phone) values (${ownerId}, 'Cotitular Detalle', '600555666') returning id`;
    const [lease] = await sql`insert into lease (owner_id, property_id, start_date, end_date, base_rent_cents)
      values (${ownerId}, ${propertyId}, '2025-01-01', '2035-01-01', 80000) returning id`;
    // R-ALQ-17: dos inquilinos cotitulares.
    await sql`insert into lease_tenant (lease_id, tenant_id, owner_id) values (${lease!.id}, ${tenant!.id}, ${ownerId}), (${lease!.id}, ${second!.id}, ${ownerId})`;
    const [cat] = await sql`select id from category where owner_id is null and kind = 'expense' order by name limit 1`;
    const [tx] = await sql`insert into "transaction" (owner_id, property_id, kind, date, amount_cents, category_id, notes)
      values (${ownerId}, ${propertyId}, 'expense', '2026-03-05', 12345, ${cat!.id}, 'Nota del movimiento') returning id`;
    const [tpl] = await sql`insert into recurring_template (owner_id, property_id, kind, category_id, amount_cents, periodicity, day_of_month, start_date, next_date, notes)
      values (${ownerId}, ${propertyId}, 'expense', ${cat!.id}, 5000, 'monthly', 5, '2026-03-05', '2026-12-05', 'Nota de plantilla') returning id`;
    const [col] = await sql`insert into "transaction" (owner_id, property_id, kind, date, amount_cents, category_id, lease_id)
      select ${ownerId}, ${propertyId}, 'income', '2026-03-01', 90000, id, ${lease!.id} from category where owner_id is null and kind = 'income' order by name limit 1 returning id`;
    await sql`insert into rent_collection_line (transaction_id, line_type, amount_cents, position) values (${col!.id}, 'baseRent', 80000, 0)`;
    await sql`insert into rent_collection_line (transaction_id, line_type, amount_cents, service_type, source_expense_id, position)
      values (${col!.id}, 'passThrough', 10000, 'gas', ${tx!.id}, 1)`;
    const [catRow] = await sql`select name from category where id = ${cat!.id}`;
    return {
      categoryName: String(catRow!.name),
      collectionId: String(col!.id),
      propertyId,
      tenantId: String(tenant!.id),
      contactId: String(contact!.id),
      contractId: String(contract!.id),
      leaseId: String(lease!.id),
      transactionId: String(tx!.id),
      templateId: String(tpl!.id),
    };
  } finally {
    await sql.end();
  }
}

function detailPaths(s: Seed): { path: string; heading: RegExp }[] {
  return [
    { path: `/movimientos/${s.transactionId}`, heading: /Movimiento/ },
    { path: `/inquilinos/${s.tenantId}`, heading: /Inquilina Detalle/ },
    { path: `/contactos/${s.contactId}`, heading: /Fontanero Detalle/ },
    { path: `/inmuebles/${s.propertyId}/servicios/${s.contractId}`, heading: /Naturgy Detalle/ },
    { path: `/inmuebles/${s.propertyId}/alquiler/${s.leaseId}`, heading: /Cotitular Detalle, Inquilina Detalle|Inquilina Detalle, Cotitular Detalle/ },
    { path: `/movimientos/recurrentes/${s.templateId}`, heading: new RegExp(s.categoryName) },
  ];
}

// R-MOV-04, R-ALQ-04, R-SRV-05, R-REC-04, R-CON-04, R-ALQ-05: el detalle es de solo lectura y lleva a editar.
test("cada detalle muestra los datos y su botón Editar lleva a la ruta de edición", async ({ page }) => {
  const email = await newUser(page, "detalle");
  const s = await seed(email);
  for (const { path, heading } of detailPaths(s)) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toContainText(heading);
    await expect(page.locator("form"), path).toHaveCount(0);
    const edit = page.getByRole("link", { name: "Editar", exact: true });
    await expect(edit, path).toHaveAttribute("href", `${path}/editar`);
  }
  // Los relacionados van enlazados.
  await page.goto(`/inmuebles/${s.propertyId}/alquiler/${s.leaseId}`, { waitUntil: "networkidle" });
  await expect(page.getByRole("link", { name: "Inquilina Detalle" })).toHaveAttribute("href", `/inquilinos/${s.tenantId}`);
  await expect(page.getByRole("link", { name: "Cotitular Detalle" })).toBeVisible();
  await expect(page.locator(`a[href="/inmuebles/${s.propertyId}"]`)).toHaveText("Piso Detalle");
});

// R-MOV-15 a R-MOV-21: el detalle de un cobro muestra sus líneas y enlaza al gasto de origen.
test("el detalle de un cobro muestra sus líneas", async ({ page }) => {
  const email = await newUser(page, "cobro");
  const s = await seed(email);
  await page.goto(`/movimientos/${s.collectionId}`, { waitUntil: "networkidle" });
  await expect(page.getByText("Renta base")).toBeVisible();
  await expect(page.getByText("Suministro: Gas")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver gasto de origen" })).toHaveAttribute("href", `/movimientos/${s.transactionId}`);
  await expect(page.getByRole("link", { name: "Editar", exact: true })).toHaveAttribute("href", `/inmuebles/${s.propertyId}/alquiler/${s.leaseId}/cobro/${s.collectionId}/editar`);
});

// R-MOV-04: las listas enlazan al detalle, no a editar.
test("las listas enlazan al detalle", async ({ page }) => {
  const email = await newUser(page, "listas");
  const s = await seed(email);
  const lists: { url: string; href: string }[] = [
    { url: "/movimientos", href: `/movimientos/${s.transactionId}` },
    { url: "/inquilinos", href: `/inquilinos/${s.tenantId}` },
    { url: "/contactos", href: `/contactos/${s.contactId}` },
    { url: `/inmuebles/${s.propertyId}?pestana=servicios`, href: `/inmuebles/${s.propertyId}/servicios/${s.contractId}` },
    { url: `/inmuebles/${s.propertyId}?pestana=alquiler`, href: `/inmuebles/${s.propertyId}/alquiler/${s.leaseId}` },
    { url: "/movimientos/recurrentes", href: `/movimientos/recurrentes/${s.templateId}` },
  ];
  for (const { url, href } of lists) {
    await page.goto(url, { waitUntil: "networkidle" });
    await expect(page.locator(`a[href="${href}"]`).first(), url).toBeVisible();
    await expect(page.locator(`a[href$="/editar"]`), url).toHaveCount(url.includes("pestana") ? 1 : 0);
  }
});

// R-MOV-14, R-ALQ-16, R-REC-26, R-SRV-31: con el inmueble archivado el detalle se ve sin Editar.
test("con el inmueble archivado el detalle no ofrece Editar", async ({ page }) => {
  const email = await newUser(page, "archivado");
  const s = await seed(email);
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    await sql`update property set archived_at = now() where id = ${s.propertyId}`;
  } finally {
    await sql.end();
  }
  for (const { path } of detailPaths(s).filter((d) => !d.path.startsWith("/inquilinos") && !d.path.startsWith("/contactos"))) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("link", { name: "Editar", exact: true }), path).toHaveCount(0);
  }
});

// R-MOV-04, R-ALQ-04, R-ALQ-05, R-SRV-05, R-REC-04, R-CON-04: lo de otro usuario responde 404 también en el detalle.
test("un usuario no ve el detalle de elementos de otro", async ({ page, browser, baseURL }) => {
  const email = await newUser(page, "dueno");
  const s = await seed(email);
  const intruder = `intruso-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
  await createVerifiedUser(intruder, "intruso");
  const context = await browser.newContext({ baseURL });
  const other = await context.newPage();
  await login(other, intruder);
  for (const { path } of detailPaths(s)) {
    expect((await other.goto(path))?.status(), path).toBe(404);
  }
  await context.close();
});
