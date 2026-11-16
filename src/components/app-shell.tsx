"use client";

import { BookUser, ChartColumn, FileText, House, LayoutDashboard, Menu, Puzzle, Receipt, Shield, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { UserMenu } from "@/components/user-menu";
import { HelpPanel } from "@/features/help/components/help-panel";
import { markTourSeenAction } from "@/features/tour/actions";
import { Tour } from "@/features/tour/components/tour";
import { buildTourSteps, type TourStep } from "@/features/tour/steps";
import { cn } from "@/lib/utils";
import { isModuleEnabled } from "@/modules/enabled";
import { MODULE_REGISTRY, type ModuleIconName } from "@/modules/registry";

// Solo rutas que existen. Las entradas futuras (servicios...) se anaden con su ruta.
const NAV_ITEMS = [
  { href: "/panel", label: "Panel", icon: LayoutDashboard },
  { href: "/inmuebles", label: "Inmuebles", icon: House },
  { href: "/inquilinos", label: "Inquilinos", icon: Users },
  { href: "/contactos", label: "Contactos", icon: BookUser },
  { href: "/movimientos", label: "Movimientos", icon: Receipt },
  { href: "/resumen", label: "Resumen", icon: ChartColumn },
  { href: "/modulos", label: "Módulos", icon: Puzzle },
] as const;

const MODULE_ICONS: Record<ModuleIconName, typeof Puzzle> = { Puzzle, FileText };

// R-USR-16: la entrada solo se muestra al rol `admin`; la ruta se protege igualmente en el servidor.
const ADMIN_ITEM = { href: "/admin", label: "Administración", icon: Shield } as const;
const ADMIN_SUBITEMS = [
  { href: "/admin/cuentas", label: "Cuentas" },
  { href: "/admin/comentarios", label: "Comentarios" },
  { href: "/admin/modulos", label: "Módulos" },
] as const;

function NavLinks({ pathname, isAdmin, enabledModules }: { pathname: string; isAdmin: boolean; enabledModules: string[] }) {
  // R-MOD-19, R-MOD-20: las entradas de un modulo solo salen si esta activo; la barrera real es requireModule.
  const moduleItems = Object.entries(MODULE_REGISTRY)
    .filter(([code]) => isModuleEnabled(enabledModules, code))
    .flatMap(([, definition]) => definition.menu.map((item) => ({ ...item, icon: MODULE_ICONS[item.icon] })));
  const items = [...NAV_ITEMS, ...moduleItems, ...(isAdmin ? [ADMIN_ITEM] : [])];
  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        const isAdminItem = href === ADMIN_ITEM.href;
        return (
          <li key={href}>
            <Link
              href={href}
              data-tour={`nav-${href.slice(1)}`}
              aria-current={active && !isAdminItem ? "page" : undefined}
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
            {isAdminItem ? (
              <ul aria-label="Secciones de administración" className="mt-1 flex flex-col gap-1 pl-4">
                {ADMIN_SUBITEMS.map((sub) => {
                  const subActive = pathname === sub.href || pathname.startsWith(`${sub.href}/`);
                  return (
                    <li key={sub.href}>
                      <Link
                        href={sub.href}
                        aria-current={subActive ? "page" : undefined}
                        className={cn(
                          "block rounded-md px-2 py-1.5 text-sm",
                          subActive
                            ? "bg-accent font-medium text-accent-foreground"
                            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                        )}
                      >
                        {sub.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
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
  userEmail,
  roleLabel,
  isAdmin,
  enabledModules,
  version,
  autoStartTour,
  firstPropertyId,
  children,
}: {
  userName: string;
  userEmail: string;
  roleLabel: string;
  isAdmin: boolean;
  /** R-MOD-19: codigos de los modulos que el usuario puede usar; solo decide que se muestra. */
  enabledModules: string[];
  version: string;
  /** R-USR-65: el tutorial se abre solo en el primer acceso. */
  autoStartTour: boolean;
  /** R-USR-67: primer inmueble activo, para que el tutorial visite su ficha; `null` sin inmuebles. */
  firstPropertyId: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // El menu movil se cierra solo al cambiar de ruta: guarda la ruta donde se abrio.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  // R-USR-67: el tutorial abre el menu movil mientras el paso resalta algo de ese menu.
  const [tourOpen, setTourOpen] = useState(autoStartTour);
  const [tourNeedsMenu, setTourNeedsMenu] = useState(false);
  const open = openedAt === pathname || tourNeedsMenu;
  // R-MOD-20: cada modulo activo aporta sus pasos.
  const tourSteps = useMemo(
    () =>
      buildTourSteps({
        moduleSteps: Object.entries(MODULE_REGISTRY).flatMap(([code, definition]) => (isModuleEnabled(enabledModules, code) ? definition.tourSteps : [])),
        propertyId: firstPropertyId,
      }),
    [enabledModules, firstPropertyId],
  );
  const onTourStep = useCallback((step: TourStep | null) => setTourNeedsMenu(step?.needsMenu ?? false), []);
  // R-USR-66: terminar o saltar lo marca como visto.
  const closeTour = useCallback(() => {
    setTourOpen(false);
    void markTourSeenAction();
  }, []);

  const user = <UserMenu userName={userName} roleLabel={roleLabel} onStartTour={() => setTourOpen(true)} />;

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
        <nav aria-label="Principal" data-tour="nav" className="flex-1">
          <NavLinks pathname={pathname} isAdmin={isAdmin} enabledModules={enabledModules} />
        </nav>
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          {user}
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
            <nav aria-label="Principal" data-tour="nav">
              <NavLinks pathname={pathname} isAdmin={isAdmin} enabledModules={enabledModules} />
            </nav>
            <div className="border-t border-border pt-3">{user}</div>
            {versionLink}
          </div>
        ) : null}
      </div>

      <main className="min-w-0 flex-1 px-4 py-6 pb-20 sm:px-6 md:px-8 md:py-8 md:pb-8">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>

      <HelpPanel pathname={pathname} email={userEmail} />
      <Tour open={tourOpen} steps={tourSteps} onClose={closeTour} onStepChange={onTourStep} />
    </div>
  );
}
