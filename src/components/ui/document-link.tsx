import { Link2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Botón con icono de enlace que abre en pestaña nueva la URL de un documento
 * (ADR-0005). No pinta nada si no hay URL. Es un `<a>` hermano, nunca hijo, del
 * enlace de navegación de la fila o tarjeta que lo contiene.
 */
export function DocumentLink({ href, label, className }: { href: string | null | undefined; label: string; className?: string }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Abrir ${label}`}
      title={`Abrir ${label}`}
      className={cn("inline-flex items-center justify-center rounded-md p-2 text-primary hover:bg-accent", className)}
    >
      <Link2 className="size-4" />
    </a>
  );
}
