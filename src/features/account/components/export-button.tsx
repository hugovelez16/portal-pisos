"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/track";

export function ExportButton() {
  return (
    <Button asChild variant="outline" className="shrink-0">
      {/* R-USR-29, R-USR-45: siempre la cuenta de la sesion. */}
      <a href="/ajustes/exportar" download onClick={() => track("account_export_downloaded")}>
        <Download /> Descargar ZIP
      </a>
    </Button>
  );
}
