import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const startScheduledAccountPurge = vi.fn();
vi.mock("@/server/account-purge", () => ({ startScheduledAccountPurge: () => startScheduledAccountPurge() }));

const reportRequestError = vi.fn();
vi.mock("@/server/error-reporting", () => ({ reportRequestError: (...args: unknown[]) => reportRequestError(...args) }));

import { onRequestError, register } from "./instrumentation";

describe("register", () => {
  beforeEach(() => {
    startScheduledAccountPurge.mockClear();
    reportRequestError.mockClear();
  });
  afterEach(() => vi.unstubAllEnvs());

  // R-USR-42: la purga arranca con el servidor Node
  it("arranca la purga en el runtime de Node", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PHASE", "");
    await register();
    expect(startScheduledAccountPurge).toHaveBeenCalledTimes(1);
  });

  // R-USR-42: no corre en el runtime edge ni durante `next build`
  it("no arranca en edge ni durante el build", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await register();
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    await register();
    expect(startScheduledAccountPurge).not.toHaveBeenCalled();
  });
});

describe("onRequestError", () => {
  afterEach(() => vi.unstubAllEnvs());

  // #211: delega en el reporte solo en Node y nunca rompe la peticion
  it("delega en reportRequestError en el runtime de Node", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const err = new Error("boom");
    const req = { path: "/panel", method: "GET", headers: {} };
    const ctx = { routerKind: "App Router", routePath: "/panel", routeType: "render", renderSource: "react-server-components" };
    await onRequestError(err, req, ctx);
    expect(reportRequestError).toHaveBeenCalledWith(err, req, ctx);
  });

  it("no hace nada fuera de Node y no propaga fallos", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await onRequestError(new Error("x"), { path: "/", method: "GET", headers: {} }, { routerKind: "App Router", routePath: "/", routeType: "render", renderSource: "react-server-components" });
    expect(reportRequestError).not.toHaveBeenCalled();
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    reportRequestError.mockRejectedValueOnce(new Error("fallo"));
    await expect(onRequestError(new Error("x"), { path: "/", method: "GET", headers: {} }, { routerKind: "App Router", routePath: "/", routeType: "render", renderSource: "react-server-components" })).resolves.toBeUndefined();
  });
});
