"use client";

import { GoogleLogo } from "@/components/icons/google";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function GoogleButton() {
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="w-full"
      onClick={() => authClient.signIn.social({ provider: "google", callbackURL: "/panel" })}
    >
      <GoogleLogo />
      Continuar con Google
    </Button>
  );
}
