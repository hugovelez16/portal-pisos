import { canAccessAdminPanel } from "@/domain/policies";
import { Suspense } from "react";
import { PostHogEvents } from "@/components/posthog-events";
import { PostHogIdentify } from "@/components/posthog-provider";
import { AppShell } from "@/components/app-shell";
import { getAutoStartTour } from "@/features/tour/queries";
import { formatVersion } from "@/lib/changelog";
import { ROLE_LABELS } from "@/lib/labels";
import { getPosthogKey } from "@/lib/posthog";
import { requireUser } from "@/server/auth/authorization";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const current = await requireUser();
  const autoStartTour = await getAutoStartTour();

  return (
    <AppShell
      userName={current.name}
      roleLabel={ROLE_LABELS[current.role]}
      isAdmin={canAccessAdminPanel(current)}
      version={formatVersion(process.env.APP_VERSION)}
      autoStartTour={autoStartTour}
    >
      <PostHogIdentify posthogKey={getPosthogKey()} userId={current.id} />
      <Suspense fallback={null}>
        <PostHogEvents posthogKey={getPosthogKey()} />
      </Suspense>
      {children}
    </AppShell>
  );
}
