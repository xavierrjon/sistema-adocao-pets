import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { buildPaginationMeta, getPagination } from "../schemas/common.schema";
import type { AdminActivitiesQuery } from "../schemas/admin.schema";

export async function listActivities(query: AdminActivitiesQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.AdminActivityWhereInput = {};

  if (query.action) where.action = { contains: query.action, mode: "insensitive" };
  if (query.entityType) where.entityType = { equals: query.entityType, mode: "insensitive" };
  if (query.entityId) where.entityId = query.entityId;
  if (query.adminId) where.adminId = query.adminId;

  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) where.createdAt.gte = query.dateFrom;
    if (query.dateTo) {
      const end = new Date(query.dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [total, activities] = await Promise.all([
    prisma.adminActivity.count({ where }),
    prisma.adminActivity.findMany({
      where,
      orderBy: { createdAt: query.sortOrder },
      skip,
      take,
      include: {
        admin: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return {
    items: activities.map((activity) => ({
      id: activity.id,
      action: activity.action,
      entityType: activity.entityType,
      entityId: activity.entityId,
      description: activity.description,
      createdAt: activity.createdAt,
      admin: activity.admin,
    })),
    pagination: buildPaginationMeta(total, page, limit),
  };
}
