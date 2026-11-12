import { describe, expect, it } from "vitest";
import {
  VERIFICATION_LINK_TTL_SECONDS,
  classifyVerificationLink,
  createLinkRegistry,
  createResendLimiter,
  normalizeEmail,
} from "./email-verification";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe("R-USR-48 caducidad del enlace", () => {
  it("el enlace dura 24 horas", () => {
    expect(VERIFICATION_LINK_TTL_SECONDS).toBe(24 * 60 * 60);
  });
});

describe("R-USR-50 limite de reenvios", () => {
  it("permite el primer reenvio", () => {
    const limiter = createResendLimiter();
    expect(limiter.attempt("ana@mail.com", 0)).toEqual({ allowed: true });
  });

  it("rechaza un segundo reenvio a los 30 s", () => {
    const limiter = createResendLimiter();
    limiter.attempt("ana@mail.com", 0);
    expect(limiter.attempt("ana@mail.com", 30_000)).toEqual({ allowed: false });
  });

  it("permite otro reenvio pasado un minuto", () => {
    const limiter = createResendLimiter();
    limiter.attempt("ana@mail.com", 0);
    expect(limiter.attempt("ana@mail.com", MINUTE)).toEqual({ allowed: true });
  });

  it("rechaza un sexto reenvio dentro de la misma hora", () => {
    const limiter = createResendLimiter();
    for (let i = 0; i < 5; i++) {
      expect(limiter.attempt("ana@mail.com", i * MINUTE).allowed).toBe(true);
    }
    expect(limiter.attempt("ana@mail.com", 6 * MINUTE).allowed).toBe(false);
  });

  it("vuelve a permitir pasada la hora del primer reenvio", () => {
    const limiter = createResendLimiter();
    for (let i = 0; i < 5; i++) limiter.attempt("ana@mail.com", i * MINUTE);
    expect(limiter.attempt("ana@mail.com", HOUR).allowed).toBe(true);
  });

  it("un intento rechazado no cuenta para el limite", () => {
    const limiter = createResendLimiter();
    limiter.attempt("ana@mail.com", 0);
    limiter.attempt("ana@mail.com", 10_000);
    expect(limiter.attempt("ana@mail.com", MINUTE).allowed).toBe(true);
  });

  it("el limite es por email, sin distinguir mayusculas ni espacios (R-USR-03)", () => {
    const limiter = createResendLimiter();
    limiter.attempt("ana@mail.com", 0);
    expect(limiter.attempt("  Ana@Mail.com ", 1000).allowed).toBe(false);
    expect(limiter.attempt("otra@mail.com", 1000).allowed).toBe(true);
  });
});

describe("R-USR-52 solo el ultimo enlace verifica", () => {
  it("el ultimo enlace emitido es el vigente", () => {
    const registry = createLinkRegistry();
    registry.issue("ana@mail.com", "token-1");
    registry.issue("Ana@mail.com", "token-2");
    expect(registry.isCurrent("ana@mail.com", "token-1")).toBe(false);
    expect(registry.isCurrent("ana@mail.com", "token-2")).toBe(true);
  });

  it("sin registro previo (p. ej. tras reiniciar) el enlace firmado se acepta", () => {
    const registry = createLinkRegistry();
    expect(registry.isCurrent("ana@mail.com", "token-1")).toBe(true);
  });

  it("los enlaces de otro email no se afectan", () => {
    const registry = createLinkRegistry();
    registry.issue("ana@mail.com", "token-a");
    registry.issue("luis@mail.com", "token-l");
    expect(registry.isCurrent("ana@mail.com", "token-a")).toBe(true);
  });
});

describe("R-USR-53 estado de un enlace", () => {
  it("la cuenta ya verificada es enlace usado", () => {
    expect(classifyVerificationLink({ accountExists: true, accountVerified: true, isCurrent: true })).toBe("usado");
  });

  it("el enlace anterior tras un reenvio es sustituido", () => {
    expect(classifyVerificationLink({ accountExists: true, accountVerified: false, isCurrent: false })).toBe(
      "sustituido",
    );
  });

  it("una cuenta que ya no existe es enlace no valido", () => {
    expect(classifyVerificationLink({ accountExists: false, accountVerified: false, isCurrent: true })).toBe(
      "no-valido",
    );
  });

  it("el ultimo enlace de una cuenta sin verificar se puede usar", () => {
    expect(classifyVerificationLink({ accountExists: true, accountVerified: false, isCurrent: true })).toBe("valido");
  });
});

describe("R-USR-03 normalizar email", () => {
  it("recorta y pasa a minusculas", () => {
    expect(normalizeEmail("  Ana@Mail.COM ")).toBe("ana@mail.com");
  });
});
