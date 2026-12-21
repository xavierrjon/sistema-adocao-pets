import { z } from "zod";
import { ANIMAL_SEXES, ANIMAL_SIZES, ANIMAL_SPECIES_FILTER, ANIMAL_STATUSES } from "./animal.schema";
import { paginationQuerySchema } from "./common.schema";

export const uuidParamSchema = z.object({
  id: z.string().uuid("ID deve ser um UUID válido."),
});

export const adminUsersQuerySchema = paginationQuerySchema.extend({
  q: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120, "Busca deve ter no máximo 120 caracteres.").optional(),
  ),
  role: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["USER", "ADMIN"], { message: "Papel deve ser USER ou ADMIN." }).optional(),
  ),
  status: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["ACTIVE", "BLOCKED"], { message: "Status deve ser ACTIVE ou BLOCKED." }).optional(),
  ),
  sortBy: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["createdAt"], { message: "Ordenação inválida." }).default("createdAt"),
  ),
  sortOrder: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["asc", "desc"], { message: "Ordem deve ser asc ou desc." }).default("desc"),
  ),
});

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;

export const adminAnimalsQuerySchema = paginationQuerySchema.extend({
  q: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120, "Busca deve ter no máximo 120 caracteres.").optional(),
  ),
  species: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(ANIMAL_SPECIES_FILTER, { message: `Espécie deve ser: ${ANIMAL_SPECIES_FILTER.join(", ")}.` }).optional(),
  ),
  city: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120, "Cidade deve ter no máximo 120 caracteres.").optional(),
  ),
  state: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().toUpperCase().max(2).optional(),
  ),
  responsible: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120, "Responsável deve ter no máximo 120 caracteres.").optional(),
  ),
  status: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(ANIMAL_STATUSES, { message: `Status deve ser: ${ANIMAL_STATUSES.join(", ")}.` }).optional(),
  ),
  moderationStatus: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["PENDING", "APPROVED", "REJECTED"], { message: "Status de moderação inválido." }).optional(),
  ),
  includeRemoved: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() === "true" : value),
    z.boolean().default(false),
  ),
  sortBy: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["createdAt", "name"], { message: "Ordenação inválida." }).default("createdAt"),
  ),
  sortOrder: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["asc", "desc"], { message: "Ordem deve ser asc ou desc." }).default("desc"),
  ),
});

export type AdminAnimalsQuery = z.infer<typeof adminAnimalsQuerySchema>;

export const adminModerationQuerySchema = paginationQuerySchema.extend({
  q: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120).optional(),
  ),
  sortOrder: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["asc", "desc"], { message: "Ordem deve ser asc ou desc." }).default("desc"),
  ),
});

export type AdminModerationQuery = z.infer<typeof adminModerationQuerySchema>;

export const rejectAnimalSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Justificativa deve ter pelo menos 3 caracteres.")
    .max(500, "Justificativa deve ter no máximo 500 caracteres."),
});

export type RejectAnimalInput = z.infer<typeof rejectAnimalSchema>;

export const adminReportsQuerySchema = paginationQuerySchema.extend({
  status: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["PENDING", "IN_REVIEW", "RESOLVED", "REJECTED"], { message: "Status da denúncia inválido." }).optional(),
  ),
  reason: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120).optional(),
  ),
  animalId: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().uuid("animalId deve ser um UUID válido.").optional(),
  ),
  reporterId: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().uuid("reporterId deve ser um UUID válido.").optional(),
  ),
  responsibleId: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().uuid("responsibleId deve ser um UUID válido.").optional(),
  ),
  dateFrom: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.coerce.date().optional(),
  ),
  dateTo: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.coerce.date().optional(),
  ),
  sortOrder: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["asc", "desc"], { message: "Ordem deve ser asc ou desc." }).default("desc"),
  ),
});

export type AdminReportsQuery = z.infer<typeof adminReportsQuerySchema>;

export const adminActivitiesQuerySchema = paginationQuerySchema.extend({
  action: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(80).optional(),
  ),
  entityType: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(80).optional(),
  ),
  entityId: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().trim().max(120).optional(),
  ),
  adminId: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.string().uuid("adminId deve ser um UUID válido.").optional(),
  ),
  dateFrom: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.coerce.date().optional(),
  ),
  dateTo: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.coerce.date().optional(),
  ),
  sortOrder: z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || undefined : value),
    z.enum(["asc", "desc"], { message: "Ordem deve ser asc ou desc." }).default("desc"),
  ),
});

export type AdminActivitiesQuery = z.infer<typeof adminActivitiesQuerySchema>;
