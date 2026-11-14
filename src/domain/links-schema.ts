import { z } from "zod";
import { linksErrorMessage, parseLinksJson } from "./links";

/** Campo `links` de los formularios: texto JSON del campo oculto -> lista validada (R-ENL-01 a R-ENL-06). */
export const linksInput = z
  .string()
  .nullish()
  .transform((raw, ctx) => {
    const result = parseLinksJson(raw);
    if (result.ok) return result.links;
    ctx.addIssue({ code: "custom", message: linksErrorMessage(result) });
    return z.NEVER;
  });
