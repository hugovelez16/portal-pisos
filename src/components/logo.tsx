/**
 * Simbolo de la marca (#167, opcion B): una llave cuyo ojo es una casa.
 * Solo simbolo, sin texto; el nombre se escribe al lado. Toma el color de
 * `currentColor`. Mismo trazado que public/icon.svg.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" data-logo="" className={className}>
      <g fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 15.75 11 8.75l7 7v7.5H4z" />
        <path d="M18 19.25h10M24.5 19.25v3.5M28 19.25v2.5" />
      </g>
      <circle cx="11" cy="17.75" r="1.75" fill="currentColor" />
    </svg>
  );
}
