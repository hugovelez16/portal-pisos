"use client";

import { Check, ChevronsUpDown, CircleHelp, LogOut, MessageSquarePlus, Monitor, Moon, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { DropdownMenu } from "radix-ui";
import { useRef } from "react";
import { signOutAndReset } from "@/features/auth/sign-out";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor },
] as const;

const ITEM =
  "flex w-full cursor-default items-center gap-2 rounded-sm px-2 py-2 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground";

/**
 * Menu del usuario (pie del menu lateral): Ajustes, Enviar comentario, tema y Salir.
 * Radix aporta el patron WAI-ARIA `menu`: teclado con flechas, Escape cierra y el foco vuelve al boton.
 */
export function UserMenu({ userName, roleLabel, onStartTour }: { userName: string; roleLabel: string; onStartTour: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  // R-USR-67: al lanzar el tutorial el foco pasa a su dialogo, no vuelve al boton del menu.
  const startingTour = useRef(false);
  const feedbackHref = pathname === "/comentarios" ? "/comentarios" : `/comentarios?desde=${encodeURIComponent(pathname)}`;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent"
        data-tour="user-menu"
        aria-label={`Menú de usuario, ${userName}`}
      >
        <span className="min-w-0 flex-1">
          <span data-sensitive className="block truncate text-sm font-medium">{userName}</span>
          <span className="block text-xs text-muted-foreground">{roleLabel}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={6}
          collisionPadding={8}
          onCloseAutoFocus={(event) => {
            if (startingTour.current) {
              event.preventDefault();
              startingTour.current = false;
            }
          }}
          className="z-50 w-[var(--radix-dropdown-menu-trigger-width)] min-w-52 rounded-md border border-border bg-card p-1 text-card-foreground shadow-md"
        >
          <DropdownMenu.Item asChild className={ITEM}>
            <Link href="/ajustes">
              <Settings className="size-4" aria-hidden="true" /> Ajustes
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={ITEM}>
            <Link href={feedbackHref}>
              <MessageSquarePlus className="size-4" aria-hidden="true" /> Enviar comentario
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={ITEM}
            onSelect={() => {
              startingTour.current = true;
              onStartTour();
            }}
          >
            <CircleHelp className="size-4" aria-hidden="true" /> Ver tutorial
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Label className="px-2 py-1 text-xs text-muted-foreground">Tema</DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme ?? "system"} onValueChange={setTheme}>
            {THEMES.map(({ value, label, icon: Icon }) => (
              <DropdownMenu.RadioItem key={value} value={value} className={cn(ITEM, "justify-between")}>
                <span className="flex items-center gap-2">
                  <Icon className="size-4" aria-hidden="true" /> {label}
                </span>
                <DropdownMenu.ItemIndicator>
                  <Check className="size-4" aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            className={ITEM}
            onSelect={async () => {
              await signOutAndReset();
              router.push("/");
              router.refresh();
            }}
          >
            <LogOut className="size-4" aria-hidden="true" /> Salir
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
