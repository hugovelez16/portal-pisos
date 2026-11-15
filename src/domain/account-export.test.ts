import { describe, expect, it } from "vitest";
import { accountExportFileName, buildAccountExport, type AccountExportData } from "./account-export";
import { testPassword } from "@/test/passwords";
import { BOM } from "./csv";

const created = new Date("2026-01-02T03:04:05.000Z");

function sample(): AccountExportData {
  return {
    account: { name: "Marta", email: "marta@ejemplo.es", createdAt: created },
    properties: [
      {
        id: "p1",
        alias: "Piso Centro",
        streetType: "Calle",
        streetName: "Mayor",
        streetNumber: "1",
        block: null,
        staircase: null,
        floor: "2",
        door: "B",
        postalCode: "28013",
        municipality: "Madrid",
        province: "Madrid",
        addressExtra: null,
        landRegistry: null,
        links: [],
        cadastralReference: null,
        notes: "=HIPERVINCULO()",
        archivedAt: null,
        createdAt: created,
      },
    ],
    serviceContracts: [
      {
        id: "s1",
        propertyId: "p1",
        serviceType: "water",
        provider: "Canal",
        contractNumber: null,
        holder: "owner",
        tenantId: null,
        holderName: null,
        contactId: null,
        referenceAmountCents: 2550,
        periodicity: "monthly",
        startDate: "2026-01-01",
        endDate: null,
        renewalDate: null,
        links: [],
        notes: null,
        createdAt: created,
      },
    ],
    tenants: [
      {
        id: "t1",
        name: "Luis",
        idType: "dni",
        idNumber: "12345678Z",
        phone: "+34 600 000 000",
        email: null,
        links: [],
        notes: null,
        archivedAt: null,
        createdAt: created,
      },
    ],
    leases: [
      {
        id: "l1",
        propertyId: "p1",
        tenantIds: ["t1", "t2"],
        startDate: "2026-01-01",
        endDate: "2027-01-01",
        terminationDate: null,
        baseRentCents: 80000,
        depositCents: 160000,
        passThroughServiceTypes: ["water", "gas"],
        links: [],
        notes: null,
        createdAt: created,
      },
    ],
    transactions: [
      {
        id: "m1",
        propertyId: "p1",
        kind: "income",
        date: "2026-02-01",
        amountCents: 123450,
        categoryId: "c0",
        categoryName: "Alquiler",
        leaseId: "l1",
        serviceContractId: null,
        links: [],
        notes: "enero; febrero",
        createdAt: created,
      },
    ],
    rentCollectionLines: [
      { id: "r1", transactionId: "m1", lineType: "baseRent", amountCents: 80000, serviceType: null, sourceExpenseId: null, position: 0 },
    ],
    recurringTemplates: [
      {
        id: "t1",
        propertyId: "p1",
        kind: "expense",
        categoryId: "c1",
        amountCents: 6050,
        periodicity: "monthly",
        dayOfMonth: 31,
        startDate: "2028-01-31",
        endDate: null,
        serviceContractId: null,
        leaseId: null,
        notes: "=comunidad",
        nextDate: "2028-02-29",
        paused: false,
        createdAt: created,
      },
    ],
    categories: [{ id: "c1", name: "Derramas", kind: "expense", archivedAt: null, createdAt: created }],
    contacts: [
      { id: "k1", name: "Fontanero", roleId: "cr1", roleName: "Fontanería", phone: "600", email: null, notes: null, createdAt: created },
    ],
    contactRoles: [{ id: "cr1", name: "Fontanería", archivedAt: null, createdAt: created }],
    propertyContacts: [{ contactId: "k1", propertyId: "p1", createdAt: created }],
  };
}

function file(name: string, data = sample()): string {
  const found = buildAccountExport(data).find((f) => f.name === name);
  if (!found) throw new Error(`[ERROR] falta ${name}`);
  return found.content;
}

describe("buildAccountExport", () => {
  // R-REC-32: una fila por plantilla recurrente, importe con coma decimal y texto libre protegido.
  it("incluye las plantillas recurrentes", () => {
    const lines = file("plantillas-recurrentes.csv").split("\r\n");
    expect(lines[0]).toContain("periodicidad;día del mes;primera fecha");
    expect(lines[1]).toContain("t1;p1;expense;c1;60,50;monthly;31;2028-01-31");
    expect(lines[1]).toContain("2028-02-29;no");
    expect(lines[1]).not.toContain(";=comunidad");
  });

  // R-USR-29, R-USR-45: un CSV por entidad, más la cuenta
  it("genera un CSV por entidad y otro con la cuenta", () => {
    expect(buildAccountExport(sample()).map((f) => f.name)).toEqual([
      "cuenta.csv",
      "inmuebles.csv",
      "contratos-servicio.csv",
      "inquilinos.csv",
      "contratos-alquiler.csv",
      "movimientos.csv",
      "lineas-cobro.csv",
      "plantillas-recurrentes.csv",
      "categorias.csv",
      "contactos.csv",
      "roles-contacto.csv",
      "vinculos.csv",
    ]);
  });

  // R-USR-30: datos de cuenta name, email y createdAt, nunca la contraseña
  it("la cuenta lleva nombre, email y fecha de alta, y nada más", () => {
    const data = sample();
    const secret = testPassword();
    const withSecret = { ...data, account: { ...data.account, password: secret } } as AccountExportData;
    const content = file("cuenta.csv", withSecret);
    expect(content).toBe(`${BOM}nombre;email;fecha de alta\r\nMarta;marta@ejemplo.es;2026-01-02T03:04:05.000Z\r\n`);
    expect(content).not.toContain(secret);
    for (const f of buildAccountExport(withSecret)) expect(f.content.toLowerCase()).not.toContain("contraseña");
  });

  // R-USR-45: formato de R-MOV-32 (BOM, separador ;, CRLF)
  it("todos los ficheros usan BOM, separador ; y CRLF", () => {
    for (const f of buildAccountExport(sample())) {
      expect(f.content.startsWith(BOM)).toBe(true);
      expect(f.content.endsWith("\r\n")).toBe(true);
      expect(f.content.split("\r\n")[0]).toContain(";");
    }
  });

  // R-USR-45: coma decimal en los importes
  it("los importes van con coma decimal", () => {
    expect(file("movimientos.csv")).toContain(";1234,50;");
    expect(file("contratos-alquiler.csv")).toContain(";800,00;1600,00;");
    expect(file("contratos-servicio.csv")).toContain(";25,50;");
  });

  // R-USR-45, R-MOV-32: texto con ; entrecomillado y fórmulas neutralizadas
  it("escapa el texto igual que la exportación de movimientos", () => {
    expect(file("movimientos.csv")).toContain('"enero; febrero"');
    expect(file("inmuebles.csv")).toContain("'=HIPERVINCULO()");
  });

  // R-USR-29: cada fila conserva sus referencias para relacionar ficheros
  it("las filas llevan sus identificadores y referencias", () => {
    const lines = file("movimientos.csv").slice(1).split("\r\n");
    expect(lines[0]).toBe(
      "id;inmueble;tipo;fecha;importe;id de categoría;categoría;contrato de alquiler;contrato de servicio;enlaces;notas;creado el",
    );
    expect(lines[1]).toBe("m1;p1;income;2026-02-01;1234,50;c0;Alquiler;l1;;;\"enero; febrero\";2026-01-02T03:04:05.000Z");
    expect(file("contratos-alquiler.csv")).toContain(";water, gas;");
    // R-ALQ-17: todos los inquilinos cotitulares salen en el contrato.
    expect(file("contratos-alquiler.csv")).toContain("l1;p1;t1, t2;");
    expect(file("vinculos.csv").slice(1)).toBe("contacto;inmueble;creado el\r\nk1;p1;2026-01-02T03:04:05.000Z\r\n");
  });

  // R-ENL-09: la exportacion incluye todos los enlaces, con nombre, en orden.
  it("incluye todos los enlaces de cada elemento", () => {
    const data = sample();
    const links = [
      { name: "Parte 12/03/2026", url: "https://example.com/a" },
      { name: "Póliza 2026", url: "https://example.com/b" },
    ];
    data.transactions[0]!.links = links;
    data.properties[0]!.links = links;
    expect(file("movimientos.csv", data)).toContain("Parte 12/03/2026: https://example.com/a | Póliza 2026: https://example.com/b");
    expect(file("inmuebles.csv", data)).toContain("Parte 12/03/2026: https://example.com/a | Póliza 2026: https://example.com/b");
  });

  // R-USR-29: una entidad sin filas sale con su cabecera
  it("una entidad vacía genera el CSV solo con la cabecera", () => {
    const content = file("categorias.csv", { ...sample(), categories: [] });
    expect(content).toBe(`${BOM}id;nombre;tipo;archivada el;creada el\r\n`);
  });
});

describe("accountExportFileName", () => {
  it("nombra el ZIP con la fecha", () => {
    expect(accountExportFileName("2026-11-12")).toBe("mis-datos-2026-11-12.zip");
  });
});
