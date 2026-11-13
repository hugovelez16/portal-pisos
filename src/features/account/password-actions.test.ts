import { beforeEach, describe, expect, it, vi } from "vitest";

const changePassword = vi.fn();
const setPassword = vi.fn();
const revokeOtherSessions = vi.fn();
const listUserAccounts = vi.fn();

vi.mock("@/server/auth/authorization", () => ({
  requireUser: async () => ({ id: "actor", role: "user", email: "marta@ejemplo.es", name: "Marta" }),
}));
vi.mock("@/server/auth", () => ({
  getAuth: () => ({ api: { changePassword, setPassword, listUserAccounts, revokeOtherSessions } }),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie: "sesion" }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { addPasswordAction, changePasswordAction } from "./password-actions";
import { testPassword } from "@/test/passwords";

const TOO_SHORT = "corta"; // 5 caracteres, menos que el minimo de R-USR-38

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeEach(() => {
  changePassword.mockReset().mockResolvedValue({});
  revokeOtherSessions.mockReset().mockResolvedValue({ status: true });
  setPassword.mockReset().mockResolvedValue({ status: true });
  listUserAccounts.mockReset().mockResolvedValue([{ providerId: "google" }]);
});

const actual = testPassword();
const nueva = testPassword();

describe("changePasswordAction", () => {
  const valid = { current: actual, password: nueva, confirm: nueva };

  // R-USR-61, R-USR-62: pide la actual y cierra las demás sesiones
  it("cambia la contraseña con la actual y cierra las demás sesiones", async () => {
    expect(await changePasswordAction(null, form(valid))).toEqual({ ok: true });
    expect(changePassword).toHaveBeenCalledWith(
      expect.objectContaining({ body: { currentPassword: actual, newPassword: nueva } }),
    );
    expect(revokeOtherSessions).toHaveBeenCalledTimes(1);
  });
  // R-USR-61: actual equivocada
  it("con la actual equivocada no cambia nada y lo dice en el campo", async () => {
    changePassword.mockRejectedValue(new Error("INVALID_PASSWORD"));
    const state = await changePasswordAction(null, form(valid));
    expect(state?.ok).toBeUndefined();
    expect(state?.fieldErrors?.current).toContain("no es correcta");
    expect(revokeOtherSessions).not.toHaveBeenCalled();
  });
  // R-USR-38, R-USR-61: la entrada se valida antes de llamar a Better Auth
  it("rechaza una nueva corta o distinta sin llamar a Better Auth", async () => {
    const short = await changePasswordAction(null, form({ ...valid, password: TOO_SHORT, confirm: TOO_SHORT }));
    expect(short?.fieldErrors?.password).toBeDefined();
    const diff = await changePasswordAction(null, form({ ...valid, confirm: testPassword() }));
    expect(diff?.fieldErrors?.confirm).toBeDefined();
    expect(changePassword).not.toHaveBeenCalled();
  });
});

describe("addPasswordAction", () => {
  const valid = { password: nueva, confirm: nueva };

  // R-USR-63: cuenta sin contraseña, sin pedir la actual
  it("añade la contraseña a una cuenta solo de Google", async () => {
    expect(await addPasswordAction(null, form(valid))).toEqual({ ok: true });
    expect(setPassword).toHaveBeenCalledWith(expect.objectContaining({ body: { newPassword: nueva } }));
  });
  // R-USR-63: no sustituye una contraseña existente sin pedir la actual
  it("se niega si la cuenta ya tiene contraseña", async () => {
    listUserAccounts.mockResolvedValue([{ providerId: "credential" }]);
    const state = await addPasswordAction(null, form(valid));
    expect(state?.formError).toBeDefined();
    expect(setPassword).not.toHaveBeenCalled();
  });
  // R-USR-38, R-USR-63
  it("rechaza corta o distinta sin llamar a Better Auth", async () => {
    expect((await addPasswordAction(null, form({ password: TOO_SHORT, confirm: TOO_SHORT })))?.fieldErrors?.password).toBeDefined();
    expect((await addPasswordAction(null, form({ password: nueva, confirm: "x" })))?.fieldErrors?.confirm).toBeDefined();
    expect(setPassword).not.toHaveBeenCalled();
  });
});
