import { describe, expect, it } from "vitest";
import { amountInWords } from "./amount-words";

describe("importe en letra", () => {
  // R-RCB-23
  it.each([
    [80000, "ochocientos euros"],
    [1250, "doce euros con cincuenta céntimos"],
    [100, "un euro"],
    [101, "un euro con un céntimo"],
    [50, "cero euros con cincuenta céntimos"],
    [2100, "veintiún euros"],
    [3100, "treinta y un euros"],
    [10000, "cien euros"],
    [10100, "ciento un euros"],
    [100000, "mil euros"],
    [100100, "mil un euros"],
    [2100000, "veintiún mil euros"],
    [74500, "setecientos cuarenta y cinco euros"],
    [123456, "mil doscientos treinta y cuatro euros con cincuenta y seis céntimos"],
    [10000000, "cien mil euros"],
    [100000000, "un millón de euros"],
    [250000000, "dos millones quinientos mil euros"],
    [2100001, "veintiún mil euros con un céntimo"],
  ])("%i céntimos -> %s", (cents, words) => {
    expect(amountInWords(cents)).toBe(words);
  });
});
