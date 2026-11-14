/**
 * Exportacion de los datos de la cuenta (R-USR-29, R-USR-30, R-USR-45, docs/dominio/usuario.md).
 * Un CSV por entidad con el formato de R-MOV-32. Funciones puras: el ZIP y la lectura van fuera.
 */
import { centsToCsvAmount, toCsv, type CsvCell } from "./csv";
import { linksToCsvText, type DocLink } from "./links";

type Text = string | null;
type Stamp = Date | null;

export type AccountExportData = {
  // R-USR-30: solo name, email y createdAt; nunca la contraseña.
  account: { name: string; email: string; createdAt: Date };
  properties: {
    id: string;
    alias: string;
    streetType: string;
    streetName: string;
    streetNumber: string;
    block: Text;
    staircase: Text;
    floor: Text;
    door: Text;
    postalCode: string;
    municipality: string;
    province: string;
    addressExtra: Text;
    landRegistry: Text;
    links: DocLink[];
    cadastralReference: Text;
    notes: Text;
    archivedAt: Stamp;
    createdAt: Date;
  }[];
  serviceContracts: {
    id: string;
    propertyId: string;
    serviceType: string;
    provider: string;
    contractNumber: Text;
    holder: string;
    tenantId: Text;
    holderName: Text;
    contactId: Text;
    referenceAmountCents: number | null;
    periodicity: Text;
    startDate: Text;
    endDate: Text;
    renewalDate: Text;
    links: DocLink[];
    notes: Text;
    createdAt: Date;
  }[];
  tenants: {
    id: string;
    name: string;
    idType: Text;
    idNumber: Text;
    phone: Text;
    email: Text;
    links: DocLink[];
    notes: Text;
    archivedAt: Stamp;
    createdAt: Date;
  }[];
  leases: {
    id: string;
    propertyId: string;
    /** R-ALQ-17: todos los inquilinos cotitulares del contrato. */
    tenantIds: string[];
    startDate: string;
    endDate: string;
    terminationDate: Text;
    baseRentCents: number;
    depositCents: number | null;
    passThroughServiceTypes: string[];
    links: DocLink[];
    notes: Text;
    createdAt: Date;
  }[];
  transactions: {
    id: string;
    propertyId: string;
    kind: string;
    date: string;
    amountCents: number;
    categoryId: string;
    categoryName: string;
    leaseId: Text;
    serviceContractId: Text;
    links: DocLink[];
    notes: Text;
    createdAt: Date;
  }[];
  rentCollectionLines: {
    id: string;
    transactionId: string;
    lineType: string;
    amountCents: number;
    serviceType: Text;
    sourceExpenseId: Text;
    position: number;
  }[];
  recurringTemplates: {
    id: string;
    propertyId: string;
    kind: string;
    categoryId: string;
    amountCents: number | null;
    periodicity: string;
    dayOfMonth: number;
    startDate: string;
    endDate: Text;
    serviceContractId: Text;
    leaseId: Text;
    notes: Text;
    nextDate: string;
    paused: boolean;
    createdAt: Date;
  }[];
  categories: { id: string; name: string; kind: string; archivedAt: Stamp; createdAt: Date }[];
  contacts: {
    id: string;
    name: string;
    roleId: Text;
    roleName: Text;
    phone: Text;
    email: Text;
    notes: Text;
    createdAt: Date;
  }[];
  contactRoles: { id: string; name: string; archivedAt: Stamp; createdAt: Date }[];
  propertyContacts: { contactId: string; propertyId: string; createdAt: Date }[];
};

export type ExportFile = { name: string; content: string };

/** Codigos e identificadores: nunca empiezan por un caracter de formula, se escriben tal cual. */
const raw = (value: string | null): CsvCell => (value === null ? null : { raw: value });
const stamp = (value: Stamp): CsvCell => (value === null ? null : { raw: value.toISOString() });
const cents = (value: number | null): CsvCell => (value === null ? null : { raw: centsToCsvAmount(value) });

type Columns<T> = readonly (readonly [header: string, cell: (row: T) => CsvCell])[];

function csvFile<T>(name: string, columns: Columns<T>, rows: readonly T[]): ExportFile {
  return {
    name,
    content: toCsv(
      columns.map(([header]) => header),
      rows.map((row) => columns.map(([, cell]) => cell(row))),
    ),
  };
}

type Row<K extends keyof AccountExportData> = AccountExportData[K] extends readonly (infer T)[] ? T : never;

const PROPERTY: Columns<Row<"properties">> = [
  ["id", (r) => raw(r.id)],
  ["alias", (r) => r.alias],
  ["tipo de vía", (r) => r.streetType],
  ["vía", (r) => r.streetName],
  ["número", (r) => r.streetNumber],
  ["bloque", (r) => r.block],
  ["escalera", (r) => r.staircase],
  ["planta", (r) => r.floor],
  ["puerta", (r) => r.door],
  ["código postal", (r) => r.postalCode],
  ["municipio", (r) => r.municipality],
  ["provincia", (r) => r.province],
  ["dirección adicional", (r) => r.addressExtra],
  ["registro de la propiedad", (r) => r.landRegistry],
  ["enlaces", (r) => linksToCsvText(r.links)],
  ["referencia catastral", (r) => r.cadastralReference],
  ["notas", (r) => r.notes],
  ["archivado el", (r) => stamp(r.archivedAt)],
  ["creado el", (r) => stamp(r.createdAt)],
];

const SERVICE_CONTRACT: Columns<Row<"serviceContracts">> = [
  ["id", (r) => raw(r.id)],
  ["inmueble", (r) => raw(r.propertyId)],
  ["tipo de servicio", (r) => raw(r.serviceType)],
  ["proveedor", (r) => r.provider],
  ["número de contrato", (r) => r.contractNumber],
  ["titular", (r) => raw(r.holder)],
  ["inquilino titular", (r) => raw(r.tenantId)],
  ["nombre del titular", (r) => r.holderName],
  ["contacto", (r) => raw(r.contactId)],
  ["importe de referencia", (r) => cents(r.referenceAmountCents)],
  ["periodicidad", (r) => raw(r.periodicity)],
  ["fecha de inicio", (r) => raw(r.startDate)],
  ["fecha de fin", (r) => raw(r.endDate)],
  ["fecha de renovación", (r) => raw(r.renewalDate)],
  ["enlaces", (r) => linksToCsvText(r.links)],
  ["notas", (r) => r.notes],
  ["creado el", (r) => stamp(r.createdAt)],
];

const TENANT: Columns<Row<"tenants">> = [
  ["id", (r) => raw(r.id)],
  ["nombre", (r) => r.name],
  ["tipo de documento", (r) => raw(r.idType)],
  ["número de documento", (r) => r.idNumber],
  ["teléfono", (r) => r.phone],
  ["email", (r) => r.email],
  ["enlaces", (r) => linksToCsvText(r.links)],
  ["notas", (r) => r.notes],
  ["archivado el", (r) => stamp(r.archivedAt)],
  ["creado el", (r) => stamp(r.createdAt)],
];

const LEASE: Columns<Row<"leases">> = [
  ["id", (r) => raw(r.id)],
  ["inmueble", (r) => raw(r.propertyId)],
  ["inquilinos", (r) => raw(r.tenantIds.join(", ") || null)],
  ["fecha de inicio", (r) => raw(r.startDate)],
  ["fecha de fin", (r) => raw(r.endDate)],
  ["fecha de resolución", (r) => raw(r.terminationDate)],
  ["renta base", (r) => cents(r.baseRentCents)],
  ["fianza", (r) => cents(r.depositCents)],
  ["servicios repercutidos", (r) => raw(r.passThroughServiceTypes.join(", ") || null)],
  ["enlaces", (r) => linksToCsvText(r.links)],
  ["notas", (r) => r.notes],
  ["creado el", (r) => stamp(r.createdAt)],
];

const TRANSACTION: Columns<Row<"transactions">> = [
  ["id", (r) => raw(r.id)],
  ["inmueble", (r) => raw(r.propertyId)],
  ["tipo", (r) => raw(r.kind)],
  ["fecha", (r) => raw(r.date)],
  ["importe", (r) => cents(r.amountCents)],
  ["id de categoría", (r) => raw(r.categoryId)],
  ["categoría", (r) => r.categoryName],
  ["contrato de alquiler", (r) => raw(r.leaseId)],
  ["contrato de servicio", (r) => raw(r.serviceContractId)],
  ["enlaces", (r) => linksToCsvText(r.links)],
  ["notas", (r) => r.notes],
  ["creado el", (r) => stamp(r.createdAt)],
];

const RENT_COLLECTION_LINE: Columns<Row<"rentCollectionLines">> = [
  ["id", (r) => raw(r.id)],
  ["movimiento", (r) => raw(r.transactionId)],
  ["tipo de línea", (r) => raw(r.lineType)],
  ["importe", (r) => cents(r.amountCents)],
  ["tipo de servicio", (r) => raw(r.serviceType)],
  ["gasto de origen", (r) => raw(r.sourceExpenseId)],
  ["posición", (r) => raw(String(r.position))],
];

// R-REC-32: una fila por plantilla recurrente.
const RECURRING_TEMPLATE: Columns<Row<"recurringTemplates">> = [
  ["id", (r) => raw(r.id)],
  ["inmueble", (r) => raw(r.propertyId)],
  ["tipo", (r) => raw(r.kind)],
  ["id de categoría", (r) => raw(r.categoryId)],
  ["importe", (r) => cents(r.amountCents)],
  ["periodicidad", (r) => raw(r.periodicity)],
  ["día del mes", (r) => raw(String(r.dayOfMonth))],
  ["primera fecha", (r) => raw(r.startDate)],
  ["fecha de fin", (r) => raw(r.endDate)],
  ["contrato de servicio", (r) => raw(r.serviceContractId)],
  ["contrato de alquiler", (r) => raw(r.leaseId)],
  ["notas", (r) => r.notes],
  ["próxima fecha", (r) => raw(r.nextDate)],
  ["pausada", (r) => raw(r.paused ? "sí" : "no")],
  ["creada el", (r) => stamp(r.createdAt)],
];

const CATEGORY: Columns<Row<"categories">> = [
  ["id", (r) => raw(r.id)],
  ["nombre", (r) => r.name],
  ["tipo", (r) => raw(r.kind)],
  ["archivada el", (r) => stamp(r.archivedAt)],
  ["creada el", (r) => stamp(r.createdAt)],
];

const CONTACT: Columns<Row<"contacts">> = [
  ["id", (r) => raw(r.id)],
  ["nombre", (r) => r.name],
  ["id de rol", (r) => raw(r.roleId)],
  ["rol", (r) => r.roleName],
  ["teléfono", (r) => r.phone],
  ["email", (r) => r.email],
  ["notas", (r) => r.notes],
  ["creado el", (r) => stamp(r.createdAt)],
];

const CONTACT_ROLE: Columns<Row<"contactRoles">> = [
  ["id", (r) => raw(r.id)],
  ["nombre", (r) => r.name],
  ["archivado el", (r) => stamp(r.archivedAt)],
  ["creado el", (r) => stamp(r.createdAt)],
];

const PROPERTY_CONTACT: Columns<Row<"propertyContacts">> = [
  ["contacto", (r) => raw(r.contactId)],
  ["inmueble", (r) => raw(r.propertyId)],
  ["creado el", (r) => stamp(r.createdAt)],
];

type Account = AccountExportData["account"];

// R-USR-30: estas tres columnas y ninguna mas.
const ACCOUNT: Columns<Account> = [
  ["nombre", (r) => r.name],
  ["email", (r) => r.email],
  ["fecha de alta", (r) => stamp(r.createdAt)],
];

/** R-USR-29, R-USR-45: un CSV por entidad, mas la cuenta, en este orden. */
export function buildAccountExport(data: AccountExportData): ExportFile[] {
  return [
    csvFile("cuenta.csv", ACCOUNT, [data.account]),
    csvFile("inmuebles.csv", PROPERTY, data.properties),
    csvFile("contratos-servicio.csv", SERVICE_CONTRACT, data.serviceContracts),
    csvFile("inquilinos.csv", TENANT, data.tenants),
    csvFile("contratos-alquiler.csv", LEASE, data.leases),
    csvFile("movimientos.csv", TRANSACTION, data.transactions),
    csvFile("lineas-cobro.csv", RENT_COLLECTION_LINE, data.rentCollectionLines),
    csvFile("plantillas-recurrentes.csv", RECURRING_TEMPLATE, data.recurringTemplates),
    csvFile("categorias.csv", CATEGORY, data.categories),
    csvFile("contactos.csv", CONTACT, data.contacts),
    csvFile("roles-contacto.csv", CONTACT_ROLE, data.contactRoles),
    csvFile("vinculos.csv", PROPERTY_CONTACT, data.propertyContacts),
  ];
}

/** Nombre del ZIP descargado; `today` es `AAAA-MM-DD`. */
export function accountExportFileName(today: string): string {
  return `mis-datos-${today}.zip`;
}
