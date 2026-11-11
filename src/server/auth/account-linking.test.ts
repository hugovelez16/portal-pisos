import { describe, expect, it } from "vitest";
import { accountLinking } from "./account-linking";

describe("accountLinking", () => {
  // R-USR-37
  it("vincula cuentas pero no confia en ningun proveedor sin email verificado", () => {
    expect(accountLinking.enabled).toBe(true);
    expect(accountLinking).not.toHaveProperty("trustedProviders");
  });
});
