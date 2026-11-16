import { headers } from "next/headers";
import { clientIpFromForwardedFor } from "@/domain/ip-limit";

/** R-USR-68: IP real del cliente (`X-Forwarded-For` del gateway) o null si no hay gateway delante. */
export async function getClientIp(): Promise<string | null> {
  return clientIpFromForwardedFor((await headers()).get("x-forwarded-for"));
}
