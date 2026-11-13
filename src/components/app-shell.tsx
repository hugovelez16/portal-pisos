"use client";

import { BookUser, ChartColumn, House, LayoutDashboard, Menu, MessageSquarePlus, Receipt, Settings, Shield, Tags, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Solo rutas que existen. Las entradas futuras (servicios...) se anaden con su ruta.
const NAV_ITEMS = [
  { href: "/panel", label: "Panel", icon: LayoutDashboard },
  { href: "/inmuebles", label: "Inmuebles", icon: House },
  { href: "/inquilinos", label: "Inquilinos", icon: Users },
  { href: "/contactos", label: "Contactos", icon: BookUser },
  { href: "/movimientos", label: "Movimientos", icon: Receipt },
  { href: "/resumen", label: "Resumen", icon: ChartColumn },
  { href: "/ajustes", label: "Ajustes", icon: Settings },
  { href: "/ajustes/categorias", label: "Categorías", icon: Tags },
  { href: "/comentarios", label: "Enviar comentario", icon: MessageSquarePlus },
] as const;

// R-USR-16: la entrada solo se muestra al rol `admin`; la ruta se protege igualmente en el servidor.
const ADMIN_ITEM = { href: "/admin", label: "Administración", icon: Shield } as const;

function NavLinks({ pathname, isAdmin }: { pathname: string; isAdmin: boolean }) {
  const items = isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== "/ajustes" && pathname.startsWith(`${href}/`));
        return (
          <li key={href}>
            <Link
              href={href === "/comentarios" && pathname !== href ? `${href}?desde=${encodeURIComponent(pathname)}` : href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-2 text-sm",
                active
                  ? "bg-accent font-medium text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Brand() {
  return (
    <span className="flex items-center gap-2 text-primary">
      <Logo className="size-6 shrink-0" />
      <span className="font-display text-xl italic">portal-pisos</span>
    </span>
  );
}

export function AppShell({
  userName,
  roleLabel,
  isAdmin,
  version,
  actions,
  children,
}: {
  userName: string;
  roleLabel: string;
  isAdmin: boolean;
  version: string;
  actions: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // El menu movil se cierra solo al cambiar de ruta: guarda la ruta donde se abrio.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;

  const user = (
    <div className="min-w-0">
      <p data-sensitive className="truncate text-sm font-medium">{userName}</p>
      <p className="text-xs text-muted-foreground">{roleLabel}</p>
    </div>
  );

  const versionLink = (
    <Link href="/novedades" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
      Versión {version}
    </Link>
  );

  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden w-56 shrink-0 flex-col gap-1 border-r border-border bg-card p-4 md:sticky md:top-0 md:flex md:h-dvh">
        <Link href="/panel" className="px-2 pb-4">
          <Brand />
        </Link>
        <nav aria-label="Principal" className="flex-1">
          <NavLinks pathname={pathname} isAdmin={isAdmin} />
        </nav>
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          {user}
          <div className="flex items-center gap-2">{actions}</div>
          {versionLink}
        </div>
      </aside>

      <div className="md:hidden">
        <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3">
          <Link href="/panel">
            <Brand />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            aria-controls="menu-movil"
            onClick={() => setOpenedAt(open ? null : pathname)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        {open ? (
          <div id="menu-movil" className="flex flex-col gap-4 border-b border-border bg-card px-4 py-3">
            <nav aria-label="Principal">
              <NavLinks pathname={pathname} isAdmin={isAdmin} />
            </nav>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
              {user}
              <div className="flex items-center gap-2">{actions}</div>
            </div>
            {versionLink}
          </div>
        ) : null}
      </div>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
