export type SelectOption = { value: string; label: string; disabled?: boolean };

/** Minusculas y sin tildes, para que "travesia" encuentre "Travesía". */
export function normalizeSearch(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** Opciones cuyo texto contiene la busqueda (sin tildes ni mayusculas). Busqueda vacia: todas. */
export function filterOptions(options: SelectOption[], query: string): SelectOption[] {
  const needle = normalizeSearch(query);
  if (needle === "") return options;
  return options.filter((option) => normalizeSearch(option.label).includes(needle));
}

/** Siguiente indice activo saltando las opciones deshabilitadas, sin dar la vuelta. -1 si no hay ninguno. */
export function moveActive(options: SelectOption[], from: number, step: 1 | -1): number {
  let index = from + step;
  while (index >= 0 && index < options.length) {
    if (!options[index]!.disabled) return index;
    index += step;
  }
  return from >= 0 && from < options.length && !options[from]!.disabled ? from : firstEnabled(options, step === 1 ? 1 : -1);
}

/** Primer indice habilitado empezando por el principio (1) o por el final (-1). -1 si no hay ninguno. */
export function firstEnabled(options: SelectOption[], from: 1 | -1 = 1): number {
  const range = options.map((_, i) => i);
  const ordered = from === 1 ? range : range.reverse();
  return ordered.find((i) => !options[i]!.disabled) ?? -1;
}

/** Siguiente opcion cuyo texto empieza por lo tecleado (escritura rapida en un desplegable sin busqueda). */
export function typeahead(options: SelectOption[], typed: string, from: number): number {
  const needle = normalizeSearch(typed);
  if (needle === "") return -1;
  const start = typed.length === 1 ? from + 1 : from;
  for (let step = 0; step < options.length; step += 1) {
    const index = (start + step + options.length) % options.length;
    const option = options[index]!;
    if (!option.disabled && normalizeSearch(option.label).startsWith(needle)) return index;
  }
  return -1;
}
