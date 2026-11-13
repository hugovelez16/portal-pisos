"use client";

import posthog from "posthog-js";
import { trackWith, type EventArgs, type EventName } from "./posthog";

/** Unico punto de envio de eventos de negocio (issue #176). Sin clave, PostHog no esta cargado y no sale nada. */
export function track<E extends EventName>(event: E, ...args: EventArgs<E>): void {
  trackWith(
    {
      isLoaded: () => posthog.__loaded === true,
      capture: (name, props) => posthog.capture(name, props),
      pathname: () => window.location.pathname,
    },
    event,
    ...args,
  );
}
