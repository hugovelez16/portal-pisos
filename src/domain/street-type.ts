/** R-INM-28: tipos de via habituales en España (INE y Catastro), mas "Otro" con texto propio. */
export const STREET_TYPES = [
  "Calle",
  "Avenida",
  "Plaza",
  "Paseo",
  "Camino",
  "Ronda",
  "Travesía",
  "Glorieta",
  "Carretera",
  "Urbanización",
  "Polígono",
  "Callejón",
  "Cuesta",
  "Pasaje",
  "Bulevar",
  "Rambla",
  "Vía",
  "Barrio",
  "Sendero",
  "Travesera",
  "Autovía",
  "Parque",
] as const;

export const OTHER_STREET_TYPE = "Otro";

export function isListedStreetType(value: string): boolean {
  return (STREET_TYPES as readonly string[]).includes(value);
}

/**
 * R-INM-28: valor del selector y texto de "Otro" a partir de lo guardado. Un tipo que no esta
 * en la lista (datos previos a la lista cerrada) se muestra como "Otro" con su texto.
 */
export function splitStreetType(stored: string): { type: string; other: string } {
  if (stored === "") return { type: "", other: "" };
  if (isListedStreetType(stored)) return { type: stored, other: "" };
  return { type: OTHER_STREET_TYPE, other: stored };
}
