"use client";

import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        await authClient.signOut();
        if (posthog.__loaded) posthog.reset();
        router.push("/");
        router.refresh();
      }}
    >
      Salir
    </Button>
  );
}
