import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PURGE_INTERVAL_MS } from "@/domain/account-deletion";
import { startAccountPurge } from "./account-purge";

describe("startAccountPurge", () => {
  let stop: (() => void) | undefined;
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    stop?.();
    vi.useRealTimers();
  });

  // R-USR-42: al arrancar y después cada hora
  it("purga al arrancar y después cada hora", async () => {
    const purge = vi.fn(async () => 0);
    stop = startAccountPurge({ purge, log: vi.fn(), error: vi.fn() });
    await vi.advanceTimersByTimeAsync(0);
    expect(purge).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(PURGE_INTERVAL_MS - 1);
    expect(purge).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(purge).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(PURGE_INTERVAL_MS);
    expect(purge).toHaveBeenCalledTimes(3);
  });

  // R-USR-42: log [INFO] con el número de cuentas borradas, sin emails
  it("escribe un log [INFO] con el número de cuentas borradas", async () => {
    const log = vi.fn();
    stop = startAccountPurge({ purge: async () => 3, log, error: vi.fn() });
    await vi.advanceTimersByTimeAsync(0);
    expect(log).toHaveBeenCalledWith("[INFO] purga de cuentas: 3 cuentas borradas");
  });

  // R-USR-42: un fallo se registra y la tarea sigue
  it("un fallo escribe [ERROR] y no corta la tarea", async () => {
    const error = vi.fn();
    const purge = vi.fn().mockRejectedValueOnce(new Error("sin base")).mockResolvedValue(0);
    stop = startAccountPurge({ purge, log: vi.fn(), error });
    await vi.advanceTimersByTimeAsync(0);
    expect(error).toHaveBeenCalledWith("[ERROR] purga de cuentas fallida: sin base");
    await vi.advanceTimersByTimeAsync(PURGE_INTERVAL_MS);
    expect(purge).toHaveBeenCalledTimes(2);
  });

  it("stop cancela las siguientes ejecuciones", async () => {
    const purge = vi.fn(async () => 0);
    const stopNow = startAccountPurge({ purge, log: vi.fn(), error: vi.fn() });
    await vi.advanceTimersByTimeAsync(0);
    stopNow();
    await vi.advanceTimersByTimeAsync(PURGE_INTERVAL_MS * 3);
    expect(purge).toHaveBeenCalledTimes(1);
  });
});
