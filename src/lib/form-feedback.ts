/** Aviso cuando un envio falla por errores de campo. */
export const FIELDS_NOTICE = "Revisa los campos marcados";

export type FormFailure = {
  /** Hay campos con error: hay que llevar el foco al primero. */
  focus: boolean;
  /** Texto del aviso. */
  message: string;
};

function text(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

/**
 * Lee el estado devuelto por una accion de formulario y dice si el envio fallo.
 * Reconoce `fieldErrors`, `message`, `formError` y `{ status: "invalid" }`; un estado con `ok` o sin errores no es un fallo.
 */
export function describeFailure(state: unknown): FormFailure | null {
  if (typeof state !== "object" || state === null) return null;
  const s = state as Record<string, unknown>;
  if (s.ok === true) return null;
  const fields = s.fieldErrors;
  if (typeof fields === "object" && fields !== null && Object.values(fields).some(Boolean)) {
    return { focus: true, message: FIELDS_NOTICE };
  }
  const general = text(s.formError) ?? (s.status === undefined || s.status === "invalid" ? text(s.message) : undefined);
  return general ? { focus: false, message: general } : null;
}

type Focusable = { focus: (options?: { preventScroll?: boolean }) => void; scrollIntoView: (options?: ScrollIntoViewOptions) => void };

/**
 * Da el foco al primer elemento con `aria-invalid="true"` (orden del documento) y lo
 * desplaza al centro de la pantalla; sin animacion si el usuario pide menos movimiento.
 */
export function focusFirstInvalid(root: ParentNode, reducedMotion: boolean): boolean {
  const target = root.querySelector<HTMLElement>('[aria-invalid="true"]') as Focusable | null;
  if (!target) return false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
  return true;
}
