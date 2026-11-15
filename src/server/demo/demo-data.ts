/**
 * Datos ficticios de la cuenta de demo (issue #120). Funcion pura: sin I/O ni azar, para que la
 * misma fecha de referencia produzca siempre los mismos datos. Las claves (`key`) enlazan unas
 * filas con otras; el seed las traduce a ids. Nombres, DNI, telefonos y emails son inventados.
 */
import type { ServiceType } from "@/domain/lease";

export const DEMO_EMAIL = "demo@portalpisos.example";
export const DEMO_NAME = "Marta Demo";

const CONTROL_LETTERS = "TRWAGMYFPDXBNJZSQVHLCKE";

/** R-ALQ-25: letra de control de un DNI de 8 digitos. */
export function dniWithLetter(digits: string): string {
  return digits + CONTROL_LETTERS[Number(digits) % 23];
}

/** R-ALQ-25: letra de control de un NIE (X, Y o Z seguido de 7 digitos). */
export function nieWithLetter(prefix: "X" | "Y" | "Z", digits: string): string {
  const value = { X: "0", Y: "1", Z: "2" }[prefix] + digits;
  return prefix + digits + CONTROL_LETTERS[Number(value) % 23];
}

export type DemoProperty = {
  key: string;
  alias: string;
  streetType: string;
  streetName: string;
  streetNumber: string;
  staircase: string | null;
  floor: string | null;
  door: string | null;
  postalCode: string;
  municipality: string;
  province: string;
  landRegistry: string | null;
  cadastralReference: string;
  notes: string | null;
};

export type DemoTenant = {
  key: string;
  name: string;
  idType: "dni" | "nie" | "passport";
  idNumber: string;
  phone: string;
  email: string;
};

export type DemoContact = {
  key: string;
  name: string;
  roleCode: string;
  phone: string | null;
  email: string | null;
  propertyKeys: string[];
};

export type DemoServiceContract = {
  key: string;
  propertyKey: string;
  serviceType: ServiceType;
  provider: string;
  contractNumber: string | null;
  holder: "owner" | "tenant" | "other";
  tenantKey: string | null;
  holderName: string | null;
  contactKey: string | null;
  referenceAmountCents: number | null;
  periodicity: "monthly" | "bimonthly" | "quarterly" | "semiannual" | "annual" | null;
  startDate: string | null;
  endDate: string | null;
  renewalDate: string | null;
};

export type DemoLease = {
  key: string;
  propertyKey: string;
  tenantKeys: string[];
  startDate: string;
  endDate: string;
  terminationDate: string | null;
  baseRentCents: number;
  depositCents: number | null;
  passThroughServiceTypes: ServiceType[];
};

export type DemoLine = {
  lineType: "baseRent" | "passThrough";
  amountCents: number;
  serviceType: ServiceType | null;
  /** Clave del gasto de origen (otro movimiento del mismo inmueble). */
  sourceKey: string | null;
};

export type DemoTransaction = {
  key: string;
  propertyKey: string;
  kind: "income" | "expense";
  date: string;
  amountCents: number;
  categoryCode: string;
  leaseKey: string | null;
  serviceContractKey: string | null;
  notes: string | null;
  lines: DemoLine[];
};

/** Plantilla recurrente de la demo (#21, R-REC-01 a R-REC-32), con pendientes hoy para las capturas (#180). */
export type DemoRecurringTemplate = {
  key: string;
  propertyKey: string;
  kind: "income" | "expense";
  categoryCode: string;
  amountCents: number | null;
  periodicity: "monthly";
  dayOfMonth: number;
  startDate: string;
  nextDate: string;
  serviceContractKey: string | null;
  leaseKey: string | null;
  notes: string | null;
};

export type DemoData = {
  user: { email: string; name: string };
  properties: DemoProperty[];
  tenants: DemoTenant[];
  contacts: DemoContact[];
  serviceContracts: DemoServiceContract[];
  leases: DemoLease[];
  transactions: DemoTransaction[];
  recurringTemplates: DemoRecurringTemplate[];
};

type Ymd = { y: number; m: number };

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function addMonths(base: Ymd, delta: number): Ymd {
  const index = base.y * 12 + (base.m - 1) + delta;
  return { y: Math.floor(index / 12), m: (index % 12) + 1 };
}

/** Fecha `AAAA-MM-DD` del dia `day` (1 a 28) del mes `base` desplazado `delta` meses. */
function dateAt(base: Ymd, delta: number, day: number): string {
  const { y, m } = addMonths(base, delta);
  return `${y}-${pad(m)}-${pad(day)}`;
}

/** Variacion estacional determinista: cifra entera entre 0 y 4 segun el mes. */
function wave(month: number, offset = 0): number {
  return (month * 3 + offset) % 5;
}

export function buildDemoData(today: string): DemoData {
  const now: Ymd = { y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) };
  // Los 12 ultimos meses, el actual incluido: -11 a 0.
  const months = Array.from({ length: 12 }, (_, i) => i - 11);

  const properties: DemoProperty[] = [
    {
      key: "alcala",
      alias: "Piso Alcalá",
      streetType: "Calle",
      streetName: "de Alcalá",
      streetNumber: "120",
      staircase: "2",
      floor: "3",
      door: "B",
      postalCode: "28009",
      municipality: "Madrid",
      province: "Madrid",
      landRegistry: "Registro de la Propiedad nº 27 de Madrid, finca 41.202",
      cadastralReference: "9872023VK4797S0001WX",
      notes: "Reforma de la cocina en 2022. Llaves de repuesto en la gestoría.",
    },
    {
      key: "malasana",
      alias: "Estudio Malasaña",
      streetType: "Calle",
      streetName: "de Fuencarral",
      streetNumber: "45",
      staircase: null,
      floor: "1",
      door: "Izq",
      postalCode: "28004",
      municipality: "Madrid",
      province: "Madrid",
      landRegistry: null,
      cadastralReference: "7651204VK4775S0003QE",
      notes: null,
    },
    {
      key: "ruzafa",
      alias: "Ático Ruzafa",
      streetType: "Calle",
      streetName: "de Cuba",
      streetNumber: "18",
      staircase: null,
      floor: "5",
      door: "10",
      postalCode: "46006",
      municipality: "València",
      province: "Valencia",
      landRegistry: "Registro de la Propiedad nº 4 de Valencia, finca 8.117",
      cadastralReference: "5316902YJ2751E0027RI",
      notes: "Terraza de 20 m2. La comunidad cobra la cuota el día 1.",
    },
    {
      key: "sitges",
      alias: "Casa de Sitges",
      streetType: "Calle",
      streetName: "del Pou",
      streetNumber: "7",
      staircase: null,
      floor: null,
      door: null,
      postalCode: "08870",
      municipality: "Sitges",
      province: "Barcelona",
      landRegistry: null,
      cadastralReference: "0455117DF1805N0001MK",
      notes: "Segunda residencia, sin inquilino. Uso propio en verano.",
    },
  ];

  const tenants: DemoTenant[] = [
    {
      key: "lucia",
      name: "Lucía Marín Ortega",
      idType: "dni",
      idNumber: dniWithLetter("12345678"),
      phone: "+34 600 111 201",
      email: "lucia.marin@ejemplo.es",
    },
    {
      key: "karim",
      name: "Karim El Idrissi",
      idType: "nie",
      idNumber: nieWithLetter("X", "1234567"),
      phone: "600 111 202",
      email: "karim.elidrissi@ejemplo.es",
    },
    {
      key: "sophie",
      name: "Sophie Laurent",
      idType: "passport",
      idNumber: "20AB12345",
      phone: "+33 611 111 203",
      email: "sophie.laurent@ejemplo.es",
    },
  ];

  const contacts: DemoContact[] = [
    {
      key: "fontanero",
      name: "Fontanería Ramos",
      roleCode: "plumber",
      phone: "910 000 101",
      email: null,
      propertyKeys: ["alcala", "malasana"],
    },
    {
      key: "electricista",
      name: "Electricidad Beltrán",
      roleCode: "electrician",
      phone: "960 000 102",
      email: "info@electricidadbeltran.example",
      propertyKeys: ["ruzafa"],
    },
    {
      key: "administrador",
      name: "Administración de Fincas Centro",
      roleCode: "propertyManager",
      phone: "910 000 103",
      email: "fincas@fincascentro.example",
      propertyKeys: ["alcala", "malasana"],
    },
    {
      key: "seguro",
      name: "Mediadora de Seguros Costa",
      roleCode: "insurance",
      phone: "930 000 104",
      email: "agente@segurosdelacosta.example",
      propertyKeys: ["ruzafa", "sitges"],
    },
  ];

  const serviceContracts: DemoServiceContract[] = [
    // Piso Alcalá: la luz cambio de comercializadora hace un ano y medio (historico).
    {
      key: "alcala-luz-antigua",
      propertyKey: "alcala",
      serviceType: "electricity",
      provider: "Energía del Norte",
      contractNumber: "EN-4410923",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 6500,
      periodicity: "monthly",
      startDate: dateAt(now, -48, 1),
      endDate: dateAt(now, -18, 28),
      renewalDate: null,
    },
    {
      key: "alcala-luz",
      propertyKey: "alcala",
      serviceType: "electricity",
      provider: "Luz Ibérica",
      contractNumber: "LI-8802145",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 5800,
      periodicity: "monthly",
      startDate: dateAt(now, -17, 1),
      endDate: null,
      renewalDate: dateAt(now, 7, 1),
    },
    {
      key: "alcala-agua",
      propertyKey: "alcala",
      serviceType: "water",
      provider: "Aguas de Madrid Sur",
      contractNumber: "AG-7733012",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 4200,
      periodicity: "bimonthly",
      startDate: dateAt(now, -60, 1),
      endDate: null,
      renewalDate: null,
    },
    {
      key: "alcala-internet",
      propertyKey: "alcala",
      serviceType: "internet",
      provider: "FibraCasa",
      contractNumber: null,
      holder: "tenant",
      tenantKey: "lucia",
      holderName: null,
      contactKey: null,
      referenceAmountCents: 3990,
      periodicity: "monthly",
      startDate: dateAt(now, -13, 1),
      endDate: null,
      renewalDate: null,
    },
    {
      key: "alcala-comunidad",
      propertyKey: "alcala",
      serviceType: "community",
      provider: "Comunidad de propietarios Alcalá 120",
      contractNumber: null,
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: "administrador",
      referenceAmountCents: 9500,
      periodicity: "monthly",
      startDate: null,
      endDate: null,
      renewalDate: null,
    },
    {
      key: "alcala-seguro",
      propertyKey: "alcala",
      serviceType: "insurance",
      provider: "Seguros Hogar Plus",
      contractNumber: "HP-2290871",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: "seguro",
      referenceAmountCents: 31000,
      periodicity: "annual",
      startDate: dateAt(now, -30, 1),
      endDate: null,
      renewalDate: dateAt(now, 2, 1),
    },
    // Estudio Malasaña
    {
      key: "malasana-luz",
      propertyKey: "malasana",
      serviceType: "electricity",
      provider: "Luz Ibérica",
      contractNumber: "LI-8810377",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 4100,
      periodicity: "monthly",
      startDate: dateAt(now, -24, 1),
      endDate: null,
      renewalDate: null,
    },
    {
      key: "malasana-agua",
      propertyKey: "malasana",
      serviceType: "water",
      provider: "Aguas de Madrid Sur",
      contractNumber: "AG-7741560",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 2600,
      periodicity: "bimonthly",
      startDate: dateAt(now, -24, 1),
      endDate: null,
      renewalDate: null,
    },
    {
      key: "malasana-gas",
      propertyKey: "malasana",
      serviceType: "gas",
      provider: "Gas Villa",
      contractNumber: "GV-300481",
      holder: "other",
      tenantKey: null,
      holderName: "Familia Marín (propietaria anterior)",
      contactKey: null,
      referenceAmountCents: 2100,
      periodicity: "bimonthly",
      startDate: dateAt(now, -36, 1),
      endDate: dateAt(now, -6, 28),
      renewalDate: null,
    },
    {
      key: "malasana-comunidad",
      propertyKey: "malasana",
      serviceType: "community",
      provider: "Comunidad de propietarios Fuencarral 45",
      contractNumber: null,
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: "administrador",
      referenceAmountCents: 4800,
      periodicity: "monthly",
      startDate: null,
      endDate: null,
      renewalDate: null,
    },
    // Atico Ruzafa
    {
      key: "ruzafa-luz",
      propertyKey: "ruzafa",
      serviceType: "electricity",
      provider: "Luz Ibérica",
      contractNumber: "LI-8834420",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: "electricista",
      referenceAmountCents: 7200,
      periodicity: "monthly",
      startDate: dateAt(now, -20, 1),
      endDate: null,
      renewalDate: null,
    },
    {
      key: "ruzafa-agua",
      propertyKey: "ruzafa",
      serviceType: "water",
      provider: "Aigües de València",
      contractNumber: "AV-5521908",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 3900,
      periodicity: "quarterly",
      startDate: dateAt(now, -20, 1),
      endDate: null,
      renewalDate: null,
    },
    {
      key: "ruzafa-comunidad",
      propertyKey: "ruzafa",
      serviceType: "community",
      provider: "Comunidad de propietarios Cuba 18",
      contractNumber: null,
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: null,
      referenceAmountCents: 11000,
      periodicity: "monthly",
      startDate: null,
      endDate: null,
      renewalDate: null,
    },
    // Casa de Sitges
    {
      key: "sitges-seguro",
      propertyKey: "sitges",
      serviceType: "insurance",
      provider: "Seguros Hogar Plus",
      contractNumber: "HP-2290990",
      holder: "owner",
      tenantKey: null,
      holderName: null,
      contactKey: "seguro",
      referenceAmountCents: 42000,
      periodicity: "annual",
      startDate: dateAt(now, -40, 1),
      endDate: null,
      renewalDate: dateAt(now, 1, 15),
    },
  ];

  // Contratos de alquiler: empiezan antes del primer mes y acaban despues del actual.
  const leases: DemoLease[] = [
    {
      key: "alcala-lucia",
      propertyKey: "alcala",
      tenantKeys: ["lucia"],
      startDate: dateAt(now, -14, 1),
      endDate: dateAt(now, 10, 1),
      terminationDate: null,
      baseRentCents: 98000,
      depositCents: 98000,
      passThroughServiceTypes: ["electricity", "water"],
    },
    {
      key: "malasana-karim",
      propertyKey: "malasana",
      tenantKeys: ["karim"],
      startDate: dateAt(now, -20, 1),
      endDate: dateAt(now, 4, 1),
      terminationDate: null,
      baseRentCents: 72000,
      depositCents: 72000,
      passThroughServiceTypes: ["electricity"],
    },
    {
      key: "ruzafa-sophie",
      propertyKey: "ruzafa",
      tenantKeys: ["sophie"],
      startDate: dateAt(now, -11, 1),
      endDate: dateAt(now, 13, 1),
      terminationDate: null,
      baseRentCents: 115000,
      depositCents: 230000,
      passThroughServiceTypes: ["electricity", "water", "community"],
    },
  ];

  const transactions: DemoTransaction[] = [];
  const expense = (
    key: string,
    propertyKey: string,
    date: string,
    amountCents: number,
    categoryCode: string,
    serviceContractKey: string | null,
    notes: string | null = null,
  ): DemoTransaction => {
    const tx: DemoTransaction = {
      key,
      propertyKey,
      kind: "expense",
      date,
      amountCents,
      categoryCode,
      leaseKey: null,
      serviceContractKey,
      notes,
      lines: [],
    };
    transactions.push(tx);
    return tx;
  };

  for (const delta of months) {
    const { y, m } = addMonths(now, delta);
    const tag = `${y}-${pad(m)}`;
    const winter = [12, 1, 2].includes(m);
    const summer = [6, 7, 8, 9].includes(m);

    // Piso Alcala
    const alcalaLuz = expense(`alcala-luz-${tag}`, "alcala", dateAt(now, delta, 8), 5200 + wave(m) * 600 + (winter ? 2400 : 0), "electricity", "alcala-luz");
    expense(`alcala-comunidad-${tag}`, "alcala", dateAt(now, delta, 2), 9500, "community", "alcala-comunidad");
    expense(`alcala-hipoteca-${tag}`, "alcala", dateAt(now, delta, 1), 41500, "mortgage", null, "Cuota de la hipoteca");
    let alcalaAgua: DemoTransaction | null = null;
    if (m % 2 === 0) alcalaAgua = expense(`alcala-agua-${tag}`, "alcala", dateAt(now, delta, 14), 7800 + wave(m, 2) * 500, "water", "alcala-agua");

    // Estudio Malasana
    const malasanaLuz = expense(`malasana-luz-${tag}`, "malasana", dateAt(now, delta, 9), 3600 + wave(m, 1) * 400 + (winter ? 1500 : 0), "electricity", "malasana-luz");
    expense(`malasana-comunidad-${tag}`, "malasana", dateAt(now, delta, 2), 4800, "community", "malasana-comunidad");
    if (m % 2 === 1) expense(`malasana-agua-${tag}`, "malasana", dateAt(now, delta, 15), 4900 + wave(m) * 300, "water", "malasana-agua");

    // Atico Ruzafa
    const ruzafaLuz = expense(`ruzafa-luz-${tag}`, "ruzafa", dateAt(now, delta, 10), 6400 + wave(m, 3) * 700 + (summer ? 3200 : 0), "electricity", "ruzafa-luz");
    const ruzafaCom = expense(`ruzafa-comunidad-${tag}`, "ruzafa", dateAt(now, delta, 1), 11000, "community", "ruzafa-comunidad");
    let ruzafaAgua: DemoTransaction | null = null;
    if (m % 3 === 0) ruzafaAgua = expense(`ruzafa-agua-${tag}`, "ruzafa", dateAt(now, delta, 16), 11200 + wave(m) * 400, "water", "ruzafa-agua");

    // Gastos puntuales y anuales
    if (m === 3) expense(`alcala-seguro-${tag}`, "alcala", dateAt(now, delta, 4), 31000, "insurance", "alcala-seguro");
    if (m === 2) expense(`sitges-seguro-${tag}`, "sitges", dateAt(now, delta, 20), 42000, "insurance", "sitges-seguro");
    if (m === 10) {
      expense(`alcala-ibi-${tag}`, "alcala", dateAt(now, delta, 5), 38600, "propertyTax", null, "IBI");
      expense(`malasana-ibi-${tag}`, "malasana", dateAt(now, delta, 5), 24100, "propertyTax", null, "IBI");
      expense(`ruzafa-ibi-${tag}`, "ruzafa", dateAt(now, delta, 5), 45200, "propertyTax", null, "IBI");
      expense(`sitges-ibi-${tag}`, "sitges", dateAt(now, delta, 5), 52800, "propertyTax", null, "IBI");
    }
    if (m === 5) expense(`malasana-reparacion-${tag}`, "malasana", dateAt(now, delta, 22), 18500, "repairs", null, "Cambio de grifería y revisión del termo");
    if (m === 11) expense(`ruzafa-reparacion-${tag}`, "ruzafa", dateAt(now, delta, 12), 34000, "repairs", null, "Reparación del aire acondicionado");
    if (m === 4) expense(`sitges-limpieza-${tag}`, "sitges", dateAt(now, delta, 18), 9000, "cleaning", null, "Limpieza de primavera");

    // Cobros del alquiler: una linea de renta base y una por suministro repercutido.
    for (const lease of leases) {
      const base = lease.baseRentCents;
      const lines: DemoLine[] = [{ lineType: "baseRent", amountCents: base, serviceType: null, sourceKey: null }];
      const sources: Record<string, DemoTransaction | null> = {
        alcala: alcalaLuz,
        malasana: malasanaLuz,
        ruzafa: ruzafaLuz,
      };
      const luz = sources[lease.propertyKey];
      if (lease.passThroughServiceTypes.includes("electricity") && luz) {
        lines.push({ lineType: "passThrough", amountCents: luz.amountCents, serviceType: "electricity", sourceKey: luz.key });
      }
      const agua = lease.propertyKey === "alcala" ? alcalaAgua : lease.propertyKey === "ruzafa" ? ruzafaAgua : null;
      if (lease.passThroughServiceTypes.includes("water") && agua) {
        lines.push({ lineType: "passThrough", amountCents: agua.amountCents, serviceType: "water", sourceKey: agua.key });
      }
      if (lease.passThroughServiceTypes.includes("community") && lease.propertyKey === "ruzafa") {
        lines.push({ lineType: "passThrough", amountCents: ruzafaCom.amountCents, serviceType: "community", sourceKey: ruzafaCom.key });
      }
      transactions.push({
        key: `cobro-${lease.key}-${tag}`,
        propertyKey: lease.propertyKey,
        kind: "income",
        date: dateAt(now, delta, 5),
        amountCents: lines.reduce((sum, line) => sum + line.amountCents, 0),
        categoryCode: "rent",
        leaseKey: lease.key,
        serviceContractKey: null,
        notes: null,
        lines,
      });
    }
  }

  // Fianzas: un ingreso por contrato, en su fecha de inicio si cae en el ultimo ano.
  for (const lease of leases) {
    if (lease.startDate >= dateAt(now, -11, 1) && lease.depositCents !== null) {
      transactions.push({
        key: `fianza-${lease.key}`,
        propertyKey: lease.propertyKey,
        kind: "income",
        date: lease.startDate,
        amountCents: lease.depositCents,
        categoryCode: "deposit",
        leaseKey: null,
        serviceContractKey: null,
        notes: "Fianza del contrato de alquiler",
        lines: [],
      });
    }
  }

  // Plantillas recurrentes (R-REC-12): series ya avanzadas, no recien creadas, asi que `nextDate` no es
  // `startDate` (R-REC-15 rige el alta). La hipoteca va al dia; el alquiler de Malasana y la comunidad de
  // Ruzafa tienen pendiente el periodo de este mes, que por eso no se siembra (R-REC-17, R-REC-19).
  const current = `${now.y}-${pad(now.m)}`;
  const recurringTemplates: DemoRecurringTemplate[] = [
    {
      key: "alcala-hipoteca",
      propertyKey: "alcala",
      kind: "expense",
      categoryCode: "mortgage",
      amountCents: 41500,
      periodicity: "monthly",
      dayOfMonth: 1,
      startDate: dateAt(now, -11, 1),
      nextDate: dateAt(now, 1, 1),
      serviceContractKey: null,
      leaseKey: null,
      notes: "Cuota de la hipoteca",
    },
    {
      key: "malasana-alquiler",
      propertyKey: "malasana",
      kind: "income",
      categoryCode: "rent",
      amountCents: null,
      periodicity: "monthly",
      dayOfMonth: 5,
      startDate: dateAt(now, -11, 5),
      nextDate: dateAt(now, 0, 5),
      serviceContractKey: null,
      leaseKey: "malasana-karim",
      notes: null,
    },
    {
      key: "ruzafa-comunidad",
      propertyKey: "ruzafa",
      kind: "expense",
      categoryCode: "community",
      amountCents: 11000,
      periodicity: "monthly",
      dayOfMonth: 1,
      startDate: dateAt(now, -11, 1),
      nextDate: dateAt(now, 0, 1),
      serviceContractKey: "ruzafa-comunidad",
      leaseKey: null,
      notes: null,
    },
  ];
  const pendingKeys = new Set([`cobro-malasana-karim-${current}`, `ruzafa-comunidad-${current}`]);

  // Nunca se siembran apuntes posteriores a hoy.
  const upToToday = transactions.filter((tx) => tx.date <= today && !pendingKeys.has(tx.key));
  const keys = new Set(upToToday.map((tx) => tx.key));
  for (const tx of upToToday) {
    for (const line of tx.lines) if (line.sourceKey !== null && !keys.has(line.sourceKey)) line.sourceKey = null;
  }
  upToToday.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));

  return {
    user: { email: DEMO_EMAIL, name: DEMO_NAME },
    properties,
    tenants,
    contacts,
    serviceContracts,
    leases,
    transactions: upToToday,
    recurringTemplates,
  };
}
