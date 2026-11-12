import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const startScheduledAccountPurge = vi.fn();
vi.mock("@/server/account-purge", () => ({ startScheduledAccountPurge: () => startScheduledAccountPurge() }));

import { register } from "./instrumentation";

describe("register", () => {
  beforeEach(() => startScheduledAccountPurge.mockClear());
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
