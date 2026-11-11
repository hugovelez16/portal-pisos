import { ThemeToggle } from "@/components/theme-toggle";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { ROLE_LABELS } from "@/lib/labels";
import { requireUser } from "@/server/auth/authorization";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const current = await requireUser();

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <div>
          <p className="text-sm font-medium">{current.name}</p>
          <p className="text-xs text-muted-foreground">{ROLE_LABELS[current.role]}</p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>
      <div className="flex-1 px-4 py-6">{children}</div>
    </div>
  );
}
