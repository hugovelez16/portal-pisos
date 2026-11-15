"use client";

import { Link2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import type { DocLink } from "@/domain/links";
import { cn } from "@/lib/utils";

/**
 * Botón de enlace de varios documentos (R-ENL-08): despliega una lista con sus nombres. Radix da el
 * foco, las flechas, Esc y `aria-haspopup`, así que se maneja entero con teclado.
 */
export function DocumentLinkMenu({ links, label, className }: { links: DocLink[]; label: string; className?: string }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        aria-label={`Abrir ${label} (${links.length} enlaces)`}
        title={`Abrir ${label} (${links.length} enlaces)`}
        className={cn("inline-flex items-center justify-center gap-0.5 rounded-md p-2 text-primary hover:bg-accent", className)}
      >
        <Link2 className="size-4" />
        <span className="text-xs font-medium tabular-nums">{links.length}</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-50 min-w-48 max-w-72 rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {links.map((link, index) => (
            <DropdownMenu.Item key={`${index}-${link.url}`} asChild>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block cursor-pointer truncate rounded-sm px-3 py-2 text-sm outline-none focus:bg-accent data-[highlighted]:bg-accent"
              >
                {link.name}
              </a>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
