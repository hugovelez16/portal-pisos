import * as React from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** `aria-describedby` de un control: el error si lo hay y, si no, la ayuda. */
export function fieldDescribedBy(id: string, { error, hint }: { error?: string; hint?: string }): string | undefined {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

type FieldProps = {
  /** `id` del control: la etiqueta lo enlaza y de el salen `${id}-hint` y `${id}-error`. */
  id: string;
  label: React.ReactNode;
  optional?: boolean;
  hint?: React.ReactNode;
  error?: string;
  className?: string;
  /** El control. Su `aria-describedby` sale de `fieldDescribedBy`. */
  children: React.ReactNode;
};

/**
 * Campo de formulario: etiqueta, control y, debajo, el error o la ayuda. El texto de debajo
 * nunca desplaza la caja, porque la etiqueta y el control quedan arriba (`content-start`).
 */
export function Field({ id, label, optional, hint, error, className, children }: FieldProps) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground"> (opcional)</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Fila de campos alineada por arriba: si un campo lleva ayuda o error debajo, las cajas de
 * la misma fila siguen a la misma altura. Por defecto, dos columnas desde `sm`.
 */
export function FieldRow({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("grid items-start gap-4 sm:grid-cols-2", className)}>{children}</div>;
}
