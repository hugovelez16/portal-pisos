"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

const PANEL_ID = "filtros-movimientos";

/** Panel plegable de filtros: plegado salvo que haya filtros activos; el botón indica cuántos hay. */
export function FilterPanel({ activeCount, children }: { activeCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(activeCount > 0);

  return (
    <div className="grid gap-3">
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-controls={PANEL_ID}
          onClick={() => setOpen((v) => !v)}
        >
          <SlidersHorizontal />
          {activeCount > 0 ? `Filtros (${activeCount})` : "Filtros"}
          <ChevronDown className={open ? "rotate-180 transition-transform" : "transition-transform"} />
        </Button>
      </div>
      <div id={PANEL_ID} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
