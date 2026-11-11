import { z } from "zod";
import { normalizeCategoryName } from "@/domain/category";

/** R-MOV-24, R-MOV-36: nombre obligatorio y tipo; sin `owner_id`, `id` ni `code` (R-MOV-23). */
export const categorySchema = z.object({
  name: z
    .string("Escribe un nombre")
    .transform(normalizeCategoryName)
    .refine((value) => value !== "", "Escribe un nombre"),
  kind: z.enum(["income", "expense"], "Elige si es de ingreso o de gasto"),
});

export const renameSchema = categorySchema.pick({ name: true });
export const categoryIdSchema = z.uuid();
