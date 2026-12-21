import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import type { CreateReportInput } from "../schemas/report.schema";

export async function createReport(reporterId: string, data: CreateReportInput) {
  const animal = await prisma.animal.findFirst({
    where: { id: data.animalId, deletedAt: null },
    select: { id: true },
  });

  if (!animal) {
    throw new HttpError(404, "Animal não encontrado.");
  }

  const report = await prisma.report.create({
    data: {
      reporterId,
      animalId: data.animalId,
      reason: data.reason,
      description: data.description,
      status: "PENDING",
    },
    select: {
      id: true,
      reporterId: true,
      animalId: true,
      reason: true,
      description: true,
      status: true,
      createdAt: true,
    },
  });

  return report;
}
