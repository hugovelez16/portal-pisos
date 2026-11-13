"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { EVENT_PARAM, decodeEvent } from "@/lib/posthog";
import { track } from "@/lib/track";
import { ensureInit } from "./posthog-provider";

/**
 * Envia el evento de negocio que la action dejo en la URL de destino tras guardar con exito
 * (issue #176) y lo quita de la barra de direcciones. El valor se valida contra la tabla de
 * eventos: lo que no encaje se descarta. Sin `posthogKey` solo limpia la URL.
 */
export function PostHogEvents({ posthogKey }: { posthogKey?: string }) {
  const params = useSearchParams();
  const raw = params.get(EVENT_PARAM);

  useEffect(() => {
    if (raw === null) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(EVENT_PARAM);
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (!posthogKey) return;
    const decoded = decodeEvent(raw);
    if (!decoded) return;
    ensureInit(posthogKey);
    // El valor ya esta validado contra la tabla; el tipo generico no puede comprobarlo aqui.
    (track as (event: string, props?: Record<string, string>) => void)(decoded.event, decoded.props);
  }, [raw, posthogKey]);

  return null;
}
