import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { serviceContract, transaction } from "./schema";

function onDelete(table: Parameters<typeof getTableConfig>[0], column: string): string | undefined {
  return getTableConfig(table).foreignKeys.find((fk) => fk.reference().columns.some((c) => c.name === column))?.onDelete;
}

describe("claves foraneas de contrato de servicio", () => {
  // R-CON-18: borrar el contacto deja el contrato sin contactId.
  it("contact_id pasa a null al borrar el contacto", () => {
    expect(onDelete(serviceContract, "contact_id")).toBe("set null");
  });
  // R-SRV-32: el contrato con movimientos no se borra.
  it("service_contract_id no borra en cascada", () => {
    expect(onDelete(transaction, "service_contract_id")).toBe("no action");
  });
  // R-INM-14: borrar el inmueble borra sus contratos solo si la action lo permite (cascade en BD).
  it("property_id cae con el inmueble (la action lo rechaza antes con contratos)", () => {
    expect(onDelete(serviceContract, "property_id")).toBe("cascade");
  });
});
