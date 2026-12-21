import prisma from "../lib/prisma";

export async function getDashboard() {
  const [
    totalUsers,
    activeUsers,
    blockedUsers,
    totalAnimals,
    availableAnimals,
    inProcessAnimals,
    adoptedAnimals,
    pendingModerationAnimals,
    approvedAnimals,
    rejectedAnimals,
    totalReports,
    pendingReports,
    inReviewReports,
    resolvedReports,
    rejectedReports,
    recentActivities,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "BLOCKED" } }),
    prisma.animal.count(),
    prisma.animal.count({ where: { status: "DISPONIVEL" } }),
    prisma.animal.count({ where: { status: "EM_PROCESSO" } }),
    prisma.animal.count({ where: { status: "ADOTADO" } }),
    prisma.animal.count({ where: { moderationStatus: "PENDING" } }),
    prisma.animal.count({ where: { moderationStatus: "APPROVED" } }),
    prisma.animal.count({ where: { moderationStatus: "REJECTED" } }),
    prisma.report.count(),
    prisma.report.count({ where: { status: "PENDING" } }),
    prisma.report.count({ where: { status: "IN_REVIEW" } }),
    prisma.report.count({ where: { status: "RESOLVED" } }),
    prisma.report.count({ where: { status: "REJECTED" } }),
    prisma.adminActivity.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        admin: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      blocked: blockedUsers,
    },
    animals: {
      total: totalAnimals,
      available: availableAnimals,
      inProcess: inProcessAnimals,
      adopted: adoptedAnimals,
      pendingModeration: pendingModerationAnimals,
      approved: approvedAnimals,
      rejected: rejectedAnimals,
    },
    reports: {
      total: totalReports,
      pending: pendingReports,
      inReview: inReviewReports,
      resolved: resolvedReports,
      rejected: rejectedReports,
    },
    recentActivities: recentActivities.map((activity) => ({
      id: activity.id,
      action: activity.action,
      entityType: activity.entityType,
      entityId: activity.entityId,
      description: activity.description,
      createdAt: activity.createdAt,
      admin: activity.admin,
    })),
  };
}
