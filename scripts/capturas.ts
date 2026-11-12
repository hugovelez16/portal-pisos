/**
 * Genera las capturas de la landing en `public/landing/*.webp` (issue #120). Fuera del CI.
 * Requiere la app en marcha (CAPTURAS_URL, por defecto http://localhost:3000) sobre una base con la
 * cuenta de demo (`npm run db:seed-demo`) y `npx playwright install chromium`.
 * Uso: `DEMO_PASSWORD=<clave> npm run capturas` (la misma clave del seed).
 */
import { chromium, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import postgres from "postgres";
import sharp from "sharp";
import { DEMO_EMAIL } from "@/server/demo/demo-data";
import { assertDemoSeedAllowed } from "@/server/demo/demo-guard";

const DEMO_PASSWORD = process.env.DEMO_PASSWORD;
const BASE_URL = process.env.CAPTURAS_URL ?? "http://localhost:3000";
const OUT_DIR = "public/landing";
const MAX_BYTES = 200 * 1024;
const VIEWPORT = { width: 1280, height: 800 };

async function login(page: Page): Promise<void> {
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.getByLabel("Correo electrónico").fill(DEMO_EMAIL);
  await page.getByLabel("Contraseña").fill(DEMO_PASSWORD!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/panel$/);
}

/** Ids de la demo que hacen falta para llegar a la ficha y al cobro. */
async function demoIds(): Promise<{ propertyId: string; leaseId: string; collectionId: string }> {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  try {
    const [row] = await sql`
      select p.id as property_id, l.id as lease_id, t.id as collection_id
      from "user" u
      join property p on p.owner_id = u.id and p.alias = 'Piso Alcalá'
      join lease l on l.property_id = p.id
      join transaction t on t.lease_id = l.id
      where u.email = ${DEMO_EMAIL}
      order by t.date desc limit 1`;
    if (!row) throw new Error("No hay datos de demo: ejecuta `npm run db:seed-demo`.");
    return { propertyId: String(row.property_id), leaseId: String(row.lease_id), collectionId: String(row.collection_id) };
  } finally {
    await sql.end();
  }
}

/** PNG a WebP, bajando la calidad hasta que pese menos de 200 KB. */
async function toWebp(png: Buffer): Promise<Buffer> {
  for (let quality = 82; quality >= 40; quality -= 6) {
    const webp = await sharp(png).webp({ quality }).toBuffer();
    if (webp.length < MAX_BYTES) return webp;
  }
  throw new Error("No se consigue una captura de menos de 200 KB.");
}

async function main(): Promise<void> {
  assertDemoSeedAllowed(process.env);
  if (!DEMO_PASSWORD) throw new Error("Define DEMO_PASSWORD con la clave con la que sembraste la demo.");
  const { propertyId, leaseId, collectionId } = await demoIds();
  const shots: { name: string; path: string }[] = [
    { name: "panel", path: "/panel" },
    { name: "inmueble", path: `/inmuebles/${propertyId}?pestana=servicios` },
    { name: "movimientos", path: "/movimientos" },
    { name: "cobro", path: `/inmuebles/${propertyId}/alquiler/${leaseId}/cobro/${collectionId}/editar` },
    { name: "resumen", path: "/resumen" },
  ];

  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
  try {
    const context = await browser.newContext({ baseURL: BASE_URL, viewport: VIEWPORT, colorScheme: "light", locale: "es-ES" });
    const page = await context.newPage();
    await login(page);
    for (const shot of shots) {
      await page.goto(shot.path, { waitUntil: "networkidle" });
      const webp = await toWebp(await page.screenshot({ type: "png" }));
      await writeFile(`${OUT_DIR}/${shot.name}.webp`, webp);
      console.log(`[INFO] ${OUT_DIR}/${shot.name}.webp (${Math.round(webp.length / 1024)} KB)`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(`[ERROR] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
