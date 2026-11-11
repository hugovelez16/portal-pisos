// Unica fuente de los datos de Vesotel, responsable del tratamiento (D12).
export const LEGAL = {
  razonSocial: "Vesotel Soporte y Telecomunicaciones, S.L.",
  nif: "B21887302",
  domicilio: "Calle López de Hoyos 38, 28006 Madrid",
  registro: "Registro Mercantil de Madrid, hoja 868814",
  euid: "ES28065.082421200",
  email: "hola@vesotel.com",
  web: "https://vesotel.com",
  actualizado: "11 de noviembre de 2026",
} as const;

export const LEGAL_PAGES = [
  { href: "/legal/aviso-legal", label: "Aviso legal" },
  { href: "/legal/privacidad", label: "Privacidad" },
  { href: "/legal/cookies", label: "Cookies" },
] as const;
