"use client";

import { GoogleLogo } from "@/components/icons/google";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { withEvent } from "@/lib/posthog";

export function GoogleButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      onClick={() => authClient.signIn.social({
          provider: "google",
          callbackURL: "/panel",
          // Solo las altas nuevas pasan por aqui: es el evento `account_created` (issue #176).
          newUserCallbackURL: withEvent("/panel", "account_created", { method: "google" }),
        })}
    >
      <GoogleLogo />
      Continuar con Google
    </Button>
  );
}
