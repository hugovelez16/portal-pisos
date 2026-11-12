import { describe, expect, it } from "vitest";
import {
  DELETION_GRACE_DAYS,
  PURGE_INTERVAL_MS,
  cancelsDeletionOnLogin,
  deletionDateFrom,
  deletionEmailMatches,
  formatDeletionDate,
  isDeletionDue,
} from "./account-deletion";

const now = new Date("2026-11-12T10:00:00.000Z");

describe("deletionEmailMatches", () => {
  // R-USR-40
  it("acepta el email de la cuenta sin distinguir mayúsculas", () => {
    expect(deletionEmailMatches("Marta@Ejemplo.ES", "marta@ejemplo.es")).toBe(true);
    expect(deletionEmailMatches("  marta@ejemplo.es ", "marta@ejemplo.es")).toBe(true);
  });

  // R-USR-40
  it("rechaza otro email o uno vacío", () => {
    expect(deletionEmailMatches("marta@ejemplo.com", "marta@ejemplo.es")).toBe(false);
    expect(deletionEmailMatches("", "marta@ejemplo.es")).toBe(false);
  });
});

describe("deletionDateFrom", () => {
  // R-USR-41
  it("programa el borrado 30 días después de confirmar", () => {
    expect(DELETION_GRACE_DAYS).toBe(30);
    expect(deletionDateFrom(now).toISOString()).toBe("2026-12-12T10:00:00.000Z");
  });
});

describe("isDeletionDue", () => {
  const scheduled = new Date("2026-12-12T10:00:00.000Z");

  // R-USR-42
  it("sin fecha programada no se borra", () => {
    expect(isDeletionDue(null, now)).toBe(false);
  });

  // R-USR-42: borde de la fecha de purga
  it("se borra justo al llegar la fecha y después, no un milisegundo antes", () => {
    expect(isDeletionDue(scheduled, new Date(scheduled.getTime() - 1))).toBe(false);
    expect(isDeletionDue(scheduled, scheduled)).toBe(true);
    expect(isDeletionDue(scheduled, new Date(scheduled.getTime() + 1))).toBe(true);
  });
});

describe("cancelsDeletionOnLogin", () => {
  const scheduled = new Date("2026-12-12T10:00:00.000Z");

  // R-USR-41: entrar 10 días después de pedirlo cancela
  it("iniciar sesión antes de la fecha cancela el borrado", () => {
    expect(cancelsDeletionOnLogin(scheduled, new Date("2026-11-22T10:00:00.000Z"))).toBe(true);
    expect(cancelsDeletionOnLogin(scheduled, new Date(scheduled.getTime() - 1))).toBe(true);
  });

  // R-USR-41, R-USR-42
  it("llegada la fecha, iniciar sesión ya no cancela", () => {
    expect(cancelsDeletionOnLogin(scheduled, scheduled)).toBe(false);
  });

  // R-USR-41
  it("sin borrado programado no hay nada que cancelar", () => {
    expect(cancelsDeletionOnLogin(null, now)).toBe(false);
  });
});

describe("formatDeletionDate", () => {
  it("muestra la fecha en español y en hora de Madrid", () => {
    expect(formatDeletionDate(new Date("2026-12-11T23:30:00.000Z"))).toBe("12 de diciembre de 2026");
  });
});

describe("PURGE_INTERVAL_MS", () => {
  // R-USR-42: la tarea de purga se repite cada hora.
  it("vale una hora", () => {
    expect(PURGE_INTERVAL_MS).toBe(60 * 60 * 1000);
  });
});
