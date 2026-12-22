import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { buildPaginationMeta, getPagination } from "../schemas/common.schema";
import type { AdminReportsQuery } from "../schemas/admin.schema";

const reportSelect = {
  id: true,
  reason: true,
  description: true,
  status: true,
  createdAt: true,
  resolvedAt: true,
  reporter: { select: { id: true, name: true, email: true } },
  reviewedBy: { select: { id: true, name: true, email: true } },
  animal: {
    select: {
      id: true,
      name: true,
      species: true,
      status: true,
      moderationStatus: true,
      deletedAt: true,
      imageUrl: true,
      city: true,
      state: true,
      user: { select: { id: true, name: true, email: true } },
    },
  },
} as const;

export async function listReports(query: AdminReportsQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.ReportWhereInput = {};

  if (query.status) where.status = query.status;
  if (query.reason) where.reason = { contains: query.reason, mode: "insensitive" };
  if (query.animalId) where.animalId = query.animalId;
  if (query.reporterId) where.reporterId = query.reporterId;
  if (query.responsibleId) where.animal = { is: { userId: query.responsibleId } };

  if (query.dateFrom || query.dateTo) {
    where.createdAt = {};
    if (query.dateFrom) where.createdAt.gte = query.dateFrom;
    if (query.dateTo) {
      const end = new Date(query.dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [total, reports] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      select: reportSelect,
      orderBy: { createdAt: query.sortOrder },
      skip,
      take,
    }),
  ]);

  return {
    items: reports,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getReportById(id: string) {
  const report = await prisma.report.findUnique({
    where: { id },
    select: reportSelect,
  });

  if (!report) throw new HttpError(404, "Denúncia não encontrada.");
  return report;
}

async function getReportOrThrow(id: string) {
  const report = await prisma.report.findUnique({
    where: { id },
    select: { id: true, status: true },
  });
  if (!report) throw new HttpError(404, "Denúncia não encontrada.");
  return report;
}

export async function markReportInReview(reportId: string, adminId: string) {
  const report = await getReportOrThrow(reportId);

  if (report.status !== "PENDING") {
    throw new HttpError(409, "Somente denúncias pendentes podem ser marcadas como em análise.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.report.update({
      where: { id: reportId },
      data: { status: "IN_REVIEW", reviewedById: adminId },
      select: reportSelect,
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "REVIEW_REPORT",
        entityType: "REPORT",
        entityId: reportId,
        description: "Denúncia marcada como em análise.",
      },
    });

    return updated;
  });
}

export async function resolveReport(reportId: string, adminId: string) {
  const report = await getReportOrThrow(reportId);

  if (report.status === "RESOLVED") {
    throw new HttpError(409, "Denúncia já está resolvida.");
  }
  if (report.status === "REJECTED") {
    throw new HttpError(409, "Denúncia rejeitada não pode ser resolvida.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.report.update({
      where: { id: reportId },
      data: { status: "RESOLVED", reviewedById: adminId, resolvedAt: new Date() },
      select: reportSelect,
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "RESOLVE_REPORT",
        entityType: "REPORT",
        entityId: reportId,
        description: "Denúncia resolvida.",
      },
    });

    return updated;
  });
}

export async function rejectReport(reportId: string, adminId: string) {
  const report = await getReportOrThrow(reportId);

  if (report.status === "REJECTED") {
    throw new HttpError(409, "Denúncia já está rejeitada.");
  }
  if (report.status === "RESOLVED") {
    throw new HttpError(409, "Denúncia resolvida não pode ser rejeitada.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.report.update({
      where: { id: reportId },
      data: { status: "REJECTED", reviewedById: adminId, resolvedAt: new Date() },
      select: reportSelect,
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "REJECT_REPORT",
        entityType: "REPORT",
        entityId: reportId,
        description: "Denúncia rejeitada.",
      },
    });

    return updated;
  });
}
