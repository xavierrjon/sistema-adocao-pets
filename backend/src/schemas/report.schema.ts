import { z } from "zod";

export const createReportSchema = z.object({
  animalId: z.string().uuid("ID do animal deve ser um UUID válido."),
  reason: z
    .string()
    .trim()
    .min(3, "Motivo deve ter pelo menos 3 caracteres.")
    .max(120, "Motivo deve ter no máximo 120 caracteres."),
  description: z
    .string()
    .trim()
    .max(1000, "Descrição deve ter no máximo 1000 caracteres.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;

export const reportParamsSchema = z.object({
  id: z.string().uuid("ID deve ser um UUID válido."),
});
