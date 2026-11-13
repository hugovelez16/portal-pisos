"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import posthog from "posthog-js";
import { buildPosthogConfig, isRecordingExcluded } from "@/lib/posthog";

/** Inicializa una sola vez; los efectos de los hijos corren antes que los del padre, por eso es comun. */
export function ensureInit(posthogKey: string) {
  if (!posthog.__loaded) posthog.init(posthogKey, buildPosthogConfig(window.location.pathname));
}

/**
 * Analitica y grabaciones con PostHog (issue #148). Sin `posthogKey` no carga
 * nada. Las paginas vistas se mandan en cada cambio de ruta del App Router y la
 * grabacion se para en las rutas excluidas.
 */
export function PostHogProvider({ posthogKey, children }: { posthogKey?: string; children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!posthogKey) return;
    ensureInit(posthogKey);
    if (isRecordingExcluded(pathname)) posthog.stopSessionRecording();
    else posthog.startSessionRecording();
    posthog.capture("$pageview", { $current_url: window.location.origin + pathname });
  }, [posthogKey, pathname]);

  return <>{children}</>;
}

/** Identifica al usuario con su id interno; nunca con el email ni el nombre. */
export function PostHogIdentify({ posthogKey, userId }: { posthogKey?: string; userId: string }) {
  useEffect(() => {
    if (!posthogKey) return;
    ensureInit(posthogKey);
    posthog.identify(userId);
  }, [posthogKey, userId]);
  return null;
}
