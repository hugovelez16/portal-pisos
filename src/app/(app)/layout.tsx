import { canAccessAdminPanel } from "@/domain/policies";
import { AppShell } from "@/components/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { formatVersion } from "@/lib/changelog";
import { ROLE_LABELS } from "@/lib/labels";
import { requireUser } from "@/server/auth/authorization";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const current = await requireUser();

  return (
    <AppShell
      userName={current.name}
      roleLabel={ROLE_LABELS[current.role]}
      isAdmin={canAccessAdminPanel(current)}
      version={formatVersion(process.env.APP_VERSION)}
      actions={
        <>
          <ThemeToggle />
          <SignOutButton />
        </>
      }
    >
      {children}
    </AppShell>
  );
}
