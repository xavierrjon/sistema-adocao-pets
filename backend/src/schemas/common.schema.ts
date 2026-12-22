import { z } from "zod";

const normalizeQueryValue = (value: unknown) =>
  typeof value === "string" ? value.trim() || undefined : value;

export const paginationQuerySchema = z.object({
  page: z.preprocess(normalizeQueryValue, z.coerce.number().int().min(1).default(1)),
  limit: z.preprocess(normalizeQueryValue, z.coerce.number().int().min(1).max(100).default(20)),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function getPagination({ page, limit }: PaginationQuery) {
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function buildPaginationMeta(total: number, page: number, limit: number) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
