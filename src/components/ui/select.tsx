"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { filterOptions, firstEnabled, moveActive, typeahead, type SelectOption } from "./select-logic";

export type { SelectOption } from "./select-logic";

type SelectProps = {
  /** Se usa como `id` del boton: el `<Label htmlFor>` lo enlaza. */
  id?: string;
  /** Si se da, el valor viaja en un input oculto (formularios con Server Actions o GET). */
  name?: string;
  options: SelectOption[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  /** Texto cuando no hay ninguna opcion elegida. */
  placeholder?: string;
  /** Muestra un campo de busqueda en el desplegable. Por defecto, a partir de 8 opciones. */
  searchable?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-label"?: string;
};

const SEARCH_THRESHOLD = 8;

/**
 * Desplegable propio (R-INM-28 y formularios): sustituye al `<select>` nativo, cuyas opciones
 * se pintan en gris en tema oscuro. Patron combobox/listbox de WAI-ARIA con el foco en el boton
 * (o en la busqueda) y `aria-activedescendant` en la opcion activa.
 */
export function Select({
  id,
  name,
  options,
  defaultValue = "",
  value: controlled,
  onValueChange,
  placeholder = "Elige una opción",
  searchable,
  disabled,
  required,
  className,
  ...aria
}: SelectProps) {
  const reactId = React.useId();
  const baseId = id ?? reactId;
  const listId = `${baseId}-list`;
  const [inner, setInner] = React.useState(defaultValue);
  const value = controlled ?? inner;
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const typed = React.useRef({ text: "", at: 0 });

  const hasSearch = searchable ?? options.length >= SEARCH_THRESHOLD;
  const visible = React.useMemo(() => filterOptions(options, query), [options, query]);
  const selected = options.find((o) => o.value === value);

  const close = React.useCallback((refocus: boolean) => {
    setOpen(false);
    setQuery("");
    if (refocus) buttonRef.current?.focus();
  }, []);

  const choose = (option: SelectOption | undefined) => {
    if (!option || option.disabled) return;
    if (controlled === undefined) setInner(option.value);
    onValueChange?.(option.value);
    close(true);
  };

  const openList = (to?: "first" | "last") => {
    if (disabled) return;
    const current = options.findIndex((o) => o.value === value);
    setQuery("");
    setActive(to === "first" ? firstEnabled(options) : to === "last" ? firstEnabled(options, -1) : current >= 0 ? current : firstEnabled(options));
    setOpen(true);
  };

  React.useEffect(() => {
    if (!open) return;
    if (hasSearch) searchRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, hasSearch, close]);

  React.useEffect(() => {
    if (open && active >= 0) document.getElementById(`${baseId}-opt-${active}`)?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, baseId]);

  /** Teclas comunes a la lista abierta, con el foco en el boton o en la busqueda. */
  const onListKey = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((i) => moveActive(visible, i, 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((i) => moveActive(visible, i, -1));
        break;
      case "Home":
        if (!hasSearch) {
          event.preventDefault();
          setActive(firstEnabled(visible));
        }
        break;
      case "End":
        if (!hasSearch) {
          event.preventDefault();
          setActive(firstEnabled(visible, -1));
        }
        break;
      case "Enter":
        event.preventDefault();
        choose(visible[active]);
        break;
      case " ":
        if (!hasSearch) {
          event.preventDefault();
          choose(visible[active]);
        }
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (!hasSearch && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const now = Date.now();
          typed.current = { text: now - typed.current.at > 700 ? event.key : typed.current.text + event.key, at: now };
          const found = typeahead(visible, typed.current.text, active);
          if (found >= 0) setActive(found);
        }
    }
  };

  const onButtonKey = (event: React.KeyboardEvent) => {
    if (open) return onListKey(event);
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openList(event.key === "ArrowUp" ? "last" : undefined);
    }
  };

  return (
    <div ref={rootRef} className="relative" data-slot="select">
      {name ? <input type="hidden" name={name} value={value} disabled={disabled} /> : null}
      <button
        ref={buttonRef}
        type="button"
        id={baseId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && !hasSearch && active >= 0 ? `${baseId}-opt-${active}` : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onButtonKey}
        className={cn(
          "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-transparent pl-3 pr-3 text-left text-base shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
          className,
        )}
        {...aria}
      >
        <span data-sensitive className={cn("truncate", !selected && "text-muted-foreground")}>{selected ? selected.label : placeholder}</span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
      {open ? (
        <div className="absolute left-0 z-50 mt-1 w-full min-w-40 overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-md">
          {hasSearch ? (
            <input
              ref={searchRef}
              type="text"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={active >= 0 ? `${baseId}-opt-${active}` : undefined}
              aria-label="Buscar"
              autoComplete="off"
              placeholder="Buscar..."
              value={query}
              onChange={(event) => {
                const next = event.target.value;
                setQuery(next);
                setActive(firstEnabled(filterOptions(options, next)));
              }}
              onKeyDown={onListKey}
              className="h-10 w-full border-b border-border bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground md:text-sm"
            />
          ) : null}
          <ul id={listId} role="listbox" aria-label={aria["aria-label"]} className="max-h-60 overflow-y-auto py-1">
            {visible.length === 0 ? (
              <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground">
                Sin resultados
              </li>
            ) : null}
            {visible.map((option, index) => (
              <li
                key={option.value}
                id={`${baseId}-opt-${index}`}
                role="option"
                aria-selected={option.value === value}
                aria-disabled={option.disabled || undefined}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                onPointerMove={() => !option.disabled && setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-base md:text-sm",
                  index === active && "bg-accent text-accent-foreground",
                  option.disabled && "cursor-not-allowed opacity-50",
                )}
              >
                <span data-sensitive className="truncate">{option.label}</span>
                {option.value === value ? <Check aria-hidden className="size-4 shrink-0" /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
