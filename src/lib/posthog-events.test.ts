import { describe, expect, it, vi } from "vitest";
import { EVENT_PARAM, decodeEvent, trackWith, withEvent, type EventName } from "./posthog";

// Issue #176: eventos de negocio sin datos personales.

describe("trackWith", () => {
  it("sin PostHog cargado (sin clave) no envia nada", () => {
    const capture = vi.fn();
    trackWith({ isLoaded: () => false, capture }, "property_created");
    expect(capture).not.toHaveBeenCalled();
  });

  it("con PostHog cargado envia el evento con las propiedades exactas", () => {
    const capture = vi.fn();
    trackWith({ isLoaded: () => true, capture }, "transaction_created", { kind: "income", source: "recurring" });
    expect(capture).toHaveBeenCalledExactlyOnceWith("transaction_created", { kind: "income", source: "recurring" });
  });

  it("los eventos sin propiedades se envian sin ellas", () => {
    const capture = vi.fn();
    trackWith({ isLoaded: () => true, capture }, "lease_created");
    expect(capture).toHaveBeenCalledExactlyOnceWith("lease_created", undefined);
  });

  it("no envia en /admin", () => {
    const capture = vi.fn();
    trackWith({ isLoaded: () => true, capture, pathname: () => "/admin/cuentas" }, "property_created");
    expect(capture).not.toHaveBeenCalled();
  });

  it("el tipo rechaza eventos y propiedades fuera de la tabla", () => {
    const deps = { isLoaded: () => false, capture: vi.fn() };
    // @ts-expect-error evento desconocido
    trackWith(deps, "page_loaded");
    // @ts-expect-error propiedad no permitida
    trackWith(deps, "property_created", { name: "Calle Mayor" });
    // @ts-expect-error valor fuera de la tabla
    trackWith(deps, "account_created", { method: "github" });
    // @ts-expect-error falta una propiedad obligatoria
    trackWith(deps, "transaction_created", { kind: "income" });
    // @ts-expect-error propiedad extra con importe
    trackWith(deps, "transaction_created", { kind: "income", source: "manual", amount: 10 });
    expect(deps.capture).not.toHaveBeenCalled();
  });
});

describe("withEvent y decodeEvent", () => {
  it("ida y vuelta, y conserva los parametros de la ruta", () => {
    const url = withEvent("/inmuebles/abc?pestana=alquiler", "lease_created");
    expect(url.startsWith("/inmuebles/abc?pestana=alquiler&")).toBe(true);
    const raw = new URL(url, "http://x").searchParams.get(EVENT_PARAM);
    expect(decodeEvent(raw)).toEqual({ event: "lease_created", props: undefined });
  });

  it("lleva solo el evento y sus propiedades", () => {
    const url = withEvent("/movimientos", "transaction_created", { kind: "expense", source: "duplicate" });
    const raw = new URL(url, "http://x").searchParams.get(EVENT_PARAM);
    expect(JSON.parse(raw!)).toEqual({ event: "transaction_created", props: { kind: "expense", source: "duplicate" } });
  });

  it.each<[string | null]>([
    [null],
    [""],
    ["no es json"],
    [JSON.stringify({ event: "page_loaded" })],
    [JSON.stringify({ event: "property_created", props: { name: "Calle Mayor" } })],
    [JSON.stringify({ event: "account_created", props: { method: "github" } })],
    [JSON.stringify({ event: "transaction_created", props: { kind: "income", source: "manual", amount: 5 } })],
    [JSON.stringify({ event: "transaction_created", props: { kind: "income" } })],
  ])("descarta un valor no valido: %s", (raw) => {
    expect(decodeEvent(raw)).toBeNull();
  });

  it("acepta los 7 eventos de la tabla", () => {
    const casos: Array<[EventName, Record<string, string> | undefined]> = [
      ["account_created", { method: "google" }],
      ["property_created", undefined],
      ["transaction_created", { kind: "income", source: "manual" }],
      ["rent_collection_created", undefined],
      ["recurring_template_created", { origin: "service_contract" }],
      ["lease_created", undefined],
      ["account_export_downloaded", undefined],
    ];
    for (const [event, props] of casos) {
      expect(decodeEvent(JSON.stringify({ event, props }))).toEqual({ event, props });
    }
  });
});
