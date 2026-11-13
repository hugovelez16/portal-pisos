import posthog from "posthog-js";
import { authClient } from "@/lib/auth-client";

/** Cierra la sesion y limpia la identidad de PostHog. El llamador navega despues. */
export async function signOutAndReset(): Promise<void> {
  await authClient.signOut();
  if (posthog.__loaded) posthog.reset();
}
