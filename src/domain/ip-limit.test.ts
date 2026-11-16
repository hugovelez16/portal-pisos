import { describe, expect, it } from "vitest";
import { clientIpFromForwardedFor, createIpLimiter } from "./ip-limit";

const HOUR_MS = 60 * 60_000;

describe("createIpLimiter", () => {
  // R-USR-68
  it("permite hasta el maximo por hora y rechaza el siguiente", () => {
    const limiter = createIpLimiter({ max: 3 });
    expect(limiter.attempt("1.1.1.1", 0).allowed).toBe(true);
    expect(limiter.attempt("1.1.1.1", 1_000).allowed).toBe(true);
    expect(limiter.attempt("1.1.1.1", 2_000).allowed).toBe(true);
    expect(limiter.attempt("1.1.1.1", 3_000).allowed).toBe(false);
  });

  // R-USR-68
  it("cuenta cada IP por separado", () => {
    const limiter = createIpLimiter({ max: 1 });
    expect(limiter.attempt("1.1.1.1", 0).allowed).toBe(true);
    expect(limiter.attempt("2.2.2.2", 0).allowed).toBe(true);
    expect(limiter.attempt("1.1.1.1", 1).allowed).toBe(false);
  });

  // R-USR-68
  it("vuelve a permitir al pasar la hora", () => {
    const limiter = createIpLimiter({ max: 1 });
    limiter.attempt("1.1.1.1", 0);
    expect(limiter.attempt("1.1.1.1", HOUR_MS - 1).allowed).toBe(false);
    expect(limiter.attempt("1.1.1.1", HOUR_MS).allowed).toBe(true);
  });

  // R-USR-68: un intento rechazado no alarga el bloqueo
  it("no cuenta los intentos rechazados", () => {
    const limiter = createIpLimiter({ max: 1 });
    limiter.attempt("1.1.1.1", 0);
    limiter.attempt("1.1.1.1", HOUR_MS / 2);
    expect(limiter.attempt("1.1.1.1", HOUR_MS).allowed).toBe(true);
  });
});

describe("clientIpFromForwardedFor", () => {
  // R-USR-68: el gateway envia una sola IP (la real, ya validada)
  it("devuelve la IP de la cabecera", () => {
    expect(clientIpFromForwardedFor("203.0.113.7")).toBe("203.0.113.7");
  });

  // R-USR-68: con varias, manda la ultima (la anade el proxy mas cercano)
  it("toma la ultima IP de una lista", () => {
    expect(clientIpFromForwardedFor("6.6.6.6, 203.0.113.7")).toBe("203.0.113.7");
  });

  // R-USR-68
  it("devuelve null sin cabecera o vacia", () => {
    expect(clientIpFromForwardedFor(null)).toBeNull();
    expect(clientIpFromForwardedFor("  ")).toBeNull();
  });
});
