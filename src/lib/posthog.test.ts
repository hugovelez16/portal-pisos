import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  POSTHOG_APP,
  POSTHOG_HOST,
  buildPosthogConfig,
  getPosthogKey,
  isRecordingExcluded,
  sanitizeEvent,
  stripUrl,
} from "./posthog";

describe("getPosthogKey", () => {
  it("sin clave o vacia no carga PostHog", () => {
    expect(getPosthogKey({})).toBeUndefined();
    expect(getPosthogKey({ NEXT_PUBLIC_POSTHOG_KEY: "  " })).toBeUndefined();
  });
  it("devuelve la clave si existe", () => {
    expect(getPosthogKey({ NEXT_PUBLIC_POSTHOG_KEY: "phc_abc" })).toBe("phc_abc");
  });
});

describe("buildPosthogConfig", () => {
  const config = buildPosthogConfig("/panel");
  it("usa el host UE y no guarda nada en el navegador", () => {
    expect(config.api_host).toBe(POSTHOG_HOST);
    expect(config.api_host).toBe("https://eu.i.posthog.com");
    expect(config.persistence).toBe("memory");
  });
  it("enmascara todos los campos y solo el texto marcado como sensible", () => {
    expect(config.session_recording.maskAllInputs).toBe(true);
    expect(config.session_recording.maskTextSelector).toBe("[data-sensitive]");
  });
  it("solo crea perfil de quien se identifica y las paginas vistas se mandan a mano", () => {
    expect(config.person_profiles).toBe("identified_only");
    expect(config.capture_pageview).toBe(false);
  });
  it("graba landing y app", () => {
    expect(buildPosthogConfig("/").disable_session_recording).toBe(false);
    expect(buildPosthogConfig("/inmuebles/1").disable_session_recording).toBe(false);
  });
  it("no graba en admin, recuperacion de contrasena ni verificacion de email", () => {
    for (const p of ["/admin", "/recuperar", "/recuperar/nueva", "/verificar"]) {
      expect(buildPosthogConfig(p).disable_session_recording).toBe(true);
    }
  });
});

describe("isRecordingExcluded", () => {
  it("no confunde rutas con prefijo parecido", () => {
    expect(isRecordingExcluded("/administracion")).toBe(false);
    expect(isRecordingExcluded("/admin/cuentas")).toBe(true);
  });
});

describe("sanitizeEvent", () => {
  it("quita query y hash de las URL (tokens de recuperacion y verificacion)", () => {
    expect(stripUrl("https://x.com/recuperar/nueva?token=abc#h")).toBe("https://x.com/recuperar/nueva");
    const out = sanitizeEvent({ uuid: "1", event: "$pageview", properties: { $current_url: "https://x.com/verificar?token=t" } });
    expect(out?.properties.$current_url).toBe("https://x.com/verificar");
  });
  it("deja pasar null", () => {
    expect(sanitizeEvent(null)).toBeNull();
  });
});

describe("identificacion", () => {
  const src = readFileSync(new URL("../components/posthog-provider.tsx", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => !l.trim().startsWith("/**") && !l.trim().startsWith("*"))
    .join("\n");
  it("identifica solo con el id interno, sin email ni nombre", () => {
    expect(src).toMatch(/posthog\.identify\(userId\)/);
    expect(src).not.toMatch(/identify\([^)]*,/);
    expect(src).not.toMatch(/email|\.name/);
  });
});

// Los componentes que pintan importes, direcciones y datos de personas llevan la marca data-sensitive.
describe("marca data-sensitive en los componentes de datos", () => {
  const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  const casos: Array<[string, RegExp]> = [
    ["features/summary/components/net-text.tsx", /<span data-sensitive/],
    ["features/summary/components/totals-cards.tsx", /data-sensitive[^>]*>\{formatCents\(totals\.incomeCents\)/],
    ["features/summary/components/property-table.tsx", /data-sensitive[^>]*>\{formatCents\(row\.incomeCents\)/],
    ["features/transactions/components/transaction-list.tsx", /data-sensitive[^>]*>\s*\{row\.kind === "income" \? "\+" : "-"\}\s*\{formatCents\(row\.amountCents\)/],
    ["features/leases/components/lease-list.tsx", /data-sensitive[^>]*>\{formatCents\(row\.baseRentCents\)/],
    ["features/service-contracts/components/service-contract-list.tsx", /data-sensitive[^>]*>\s*\{row\.referenceAmountCents/],
    ["app/(app)/inmuebles/page.tsx", /data-sensitive[^>]*>\{formatAddress\(p\)/],
    ["app/(app)/inmuebles/[id]/page.tsx", /<dd data-sensitive/],
    ["app/(app)/inquilinos/page.tsx", /data-sensitive[^>]*>\{t\.name\}/],
    ["app/(app)/contactos/page.tsx", /data-sensitive>\{c\.name\}/],
    ["components/user-menu.tsx", /data-sensitive[^>]*>\{userName\}/],
    ["features/notices/components/notice-list.tsx", /data-sensitive>\{notice\.propertyAlias\}/],
    ["app/(app)/inmuebles/[id]/page.tsx", /<p data-sensitive[^>]*>\s*\{p\.streetType\}/],
    ["features/leases/components/lease-list.tsx", /<p data-sensitive[^>]*>\s*\{formatDate\(row\.startDate\)/],
    ["app/(app)/panel/page.tsx", /data-sensitive>\{current\.name\}/],
    ["app/(app)/resumen/page.tsx", /data-sensitive>\{title\}/],
    ["app/(app)/inmuebles/[id]/alquiler/[leaseId]/cobro/nuevo/page.tsx", /data-sensitive>\{lease\.tenantName\}/],
    ["components/ui/select.tsx", /data-sensitive[^>]*>\{option\.label\}/],
  ];
  it.each(casos)("%s", (file, re) => {
    expect(read(file)).toMatch(re);
  });
});

describe("captura de excepciones del navegador (#211)", () => {
  it("activa capture_exceptions", () => {
    expect(buildPosthogConfig("/panel").capture_exceptions).toBe(true);
  });

  it("descarta $exception en /admin y conserva las demas", () => {
    const ev = (event: string, url: string) => ({ uuid: "u", event, properties: { $current_url: url } });
    expect(sanitizeEvent(ev("$exception", "https://x.test/admin/usuarios?a=1"))).toBeNull();
    expect(sanitizeEvent(ev("$exception", "https://x.test/panel?a=1"))?.properties.$current_url).toBe("https://x.test/panel");
  });
});

// #218: el proyecto de PostHog es compartido; la alerta filtra por app = portal-pisos.
describe("propiedad app en los eventos del navegador (#218)", () => {
  it("la constante vale portal-pisos", () => {
    expect(POSTHOG_APP).toBe("portal-pisos");
  });
  it.each(["$pageview", "$exception", "property_created"])("%s lleva app", (event) => {
    const out = sanitizeEvent({ uuid: "1", event, properties: { $current_url: "https://x.test/panel" } });
    expect(out?.properties.app).toBe("portal-pisos");
  });
  it("sigue sin enviar las excepciones de /admin", () => {
    expect(sanitizeEvent({ uuid: "1", event: "$exception", properties: { $current_url: "https://x.test/admin" } })).toBeNull();
  });
});
