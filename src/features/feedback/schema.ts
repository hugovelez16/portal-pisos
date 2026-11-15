import { z } from "zod";
import {
  FEEDBACK_MAX_LENGTH,
  FEEDBACK_MIN_LENGTH,
  normalizeFeedbackPath,
  parseFeedbackKind,
  parseFeedbackSection,
  validateFeedbackMessage,
} from "@/domain/feedback";

const MESSAGE_RANGE = `Escribe de ${FEEDBACK_MIN_LENGTH} a ${FEEDBACK_MAX_LENGTH} caracteres`;

/**
 * R-COM-01 a R-COM-03, R-COM-11: tipo valido, seccion obligatoria solo en un fallo (en una mejora o una
 * pregunta se descarta), texto recortado de 10 a 2000 caracteres y ruta interna.
 */
export const feedbackSchema = z
  .object({
    kind: z.unknown().transform((value, ctx) => {
      const kind = parseFeedbackKind(value);
      if (!kind) ctx.addIssue({ code: "custom", message: "Elige si es un fallo, una mejora o una pregunta" });
      return kind ?? "bug";
    }),
    section: z.unknown(),
    message: z.unknown().transform((value, ctx) => {
      const message = validateFeedbackMessage(value);
      if (message === null) ctx.addIssue({ code: "custom", message: MESSAGE_RANGE });
      return message ?? "";
    }),
    path: z.unknown().transform(normalizeFeedbackPath),
  })
  .transform((value, ctx) => {
    if (value.kind !== "bug") return { ...value, section: null };
    const section = parseFeedbackSection(value.section);
    if (!section) ctx.addIssue({ code: "custom", path: ["section"], message: "Elige la sección donde ocurrió" });
    return { ...value, section: section ?? "general" };
  });

export type FeedbackInput = z.output<typeof feedbackSchema>;
