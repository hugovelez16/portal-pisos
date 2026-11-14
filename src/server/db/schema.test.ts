import { getTableConfig } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { leaseTenant, recurringTemplate, serviceContract, transaction } from "./schema";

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

describe("claves foraneas de plantilla recurrente", () => {
  // R-REC-30: borrar el inmueble, el contrato enlazado o la cuenta borra sus plantillas.
  it("caen con el inmueble, los contratos y la cuenta", () => {
    expect(onDelete(recurringTemplate, "property_id")).toBe("cascade");
    expect(onDelete(recurringTemplate, "service_contract_id")).toBe("cascade");
    expect(onDelete(recurringTemplate, "lease_id")).toBe("cascade");
    expect(onDelete(recurringTemplate, "owner_id")).toBe("cascade");
  });
  // R-REC-31: la categoria usada no se borra (la action la archiva).
  it("category_id no borra en cascada", () => {
    expect(onDelete(recurringTemplate, "category_id")).toBe("no action");
  });
});

describe("claves foraneas de inquilinos del contrato", () => {
  // R-ALQ-17: borrar el contrato o la cuenta borra sus filas.
  it("caen con el contrato y la cuenta", () => {
    expect(onDelete(leaseTenant, "lease_id")).toBe("cascade");
    expect(onDelete(leaseTenant, "owner_id")).toBe("cascade");
  });
  // R-ALQ-28: el inquilino con contratos no se borra.
  it("tenant_id no borra en cascada", () => {
    expect(onDelete(leaseTenant, "tenant_id")).toBe("no action");
  });
});
