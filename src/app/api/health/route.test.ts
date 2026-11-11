import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("expone la version desplegada (APP_VERSION) para verificar el deploy (#109)", async () => {
    vi.stubEnv("APP_VERSION", "1.2.3-dev.45");
    const res = GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", version: "1.2.3-dev.45" });
  });

  it("usa dev si APP_VERSION no esta definida", async () => {
    vi.stubEnv("APP_VERSION", "");
    delete process.env.APP_VERSION;
    expect(await GET().json()).toEqual({ status: "ok", version: "dev" });
  });
});
