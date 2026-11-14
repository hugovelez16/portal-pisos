import { Link2 } from "lucide-react";
import type { DocLink } from "@/domain/links";
import { cn } from "@/lib/utils";
import { DocumentLinkMenu } from "./document-link-menu";

/**
 * Botón con icono de enlace para los enlaces con nombre de un elemento (ADR-0005, R-ENL-08): con uno
 * abre en pestaña nueva su URL; con varios despliega la lista de nombres; sin enlaces no pinta nada. Es
 * un hermano, nunca hijo, del enlace de navegación de la fila o tarjeta que lo contiene.
 */
export function DocumentLink({ links, label, className }: { links: DocLink[] | null | undefined; label: string; className?: string }) {
  if (!links || links.length === 0) return null;
  if (links.length > 1) return <DocumentLinkMenu links={links} label={label} className={className} />;
  const [only] = links;
  return (
    <a
      href={only!.url}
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
