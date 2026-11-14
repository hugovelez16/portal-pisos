"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_LINKS, MAX_LINK_NAME, type DocLink } from "@/domain/links";

type Row = DocLink & { key: number };

function initialRows(defaultValue: string | undefined): Row[] {
  try {
    const data: unknown = JSON.parse(defaultValue || "[]");
    if (!Array.isArray(data)) return [];
    return data.map((item, key) => ({
      key,
      name: typeof item?.name === "string" ? item.name : "",
      url: typeof item?.url === "string" ? item.url : "",
    }));
  } catch {
    return [];
  }
}

/**
 * Editor de enlaces con nombre (R-ENL-01 a R-ENL-06): añadir, renombrar y quitar. Envía la lista en
 * el campo oculto `links` (JSON); el servidor la valida. Los campos visibles no llevan `name`.
 */
export function LinksField({
  defaultValue,
  error,
  label = "Enlaces",
  hint = "Enlaces a tu nube (Drive u otro) con el nombre que quieras. No los abrimos ni comprobamos.",
}: {
  defaultValue?: string;
  error?: string;
  label?: string;
  hint?: string;
}) {
  const [rows, setRows] = useState<Row[]>(() => initialRows(defaultValue));
  const [nextKey, setNextKey] = useState(rows.length);
  const update = (key: number, patch: Partial<DocLink>) => setRows((all) => all.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const errorId = "links-error";
  const hintId = "links-hint";

  return (
    <fieldset className="grid gap-2" aria-describedby={error ? errorId : hintId}>
      <legend className="text-sm font-medium">
        {label} <span className="font-normal text-muted-foreground">(opcional)</span>
      </legend>
      <input type="hidden" name="links" value={JSON.stringify(rows.map(({ name, url }) => ({ name, url })))} />
      {rows.map((row, index) => (
        <div key={row.key} className="grid items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
          <Input
            aria-label={`Nombre del enlace ${index + 1}`}
            value={row.name}
            maxLength={MAX_LINK_NAME}
            placeholder="Nombre, p. ej. Póliza 2026"
            onChange={(event) => update(row.key, { name: event.target.value })}
          />
          <Input
            aria-label={`Dirección del enlace ${index + 1}`}
            type="url"
            value={row.url}
            placeholder="https://drive.google.com/..."
            onChange={(event) => update(row.key, { url: event.target.value })}
          />
          <Button type="button" variant="outline" size="icon" aria-label={`Quitar el enlace ${index + 1}`} onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
      <div>
        <Button
          type="button"
          variant="outline"
          disabled={rows.length >= MAX_LINKS}
          onClick={() => {
            setRows((all) => [...all, { key: nextKey, name: "", url: "" }]);
            setNextKey(nextKey + 1);
          }}
        >
          <Plus className="size-4" /> Añadir enlace
        </Button>
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </fieldset>
  );
}
