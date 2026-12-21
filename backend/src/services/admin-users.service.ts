import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { buildPaginationMeta, getPagination } from "../schemas/common.schema";
import type { AdminUsersQuery } from "../schemas/admin.schema";

const adminUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { animals: true, deletedAnimals: true } },
} as const;

function toAdminUser(user: {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "BLOCKED";
  createdAt: Date;
  updatedAt: Date;
  _count: { animals: number; deletedAnimals: number };
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    animalsCount: user._count.animals,
    deletedAnimalsCount: user._count.deletedAnimals ?? 0,
  };
}

export async function listUsers(query: AdminUsersQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.UserWhereInput = {};

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { email: { contains: query.q, mode: "insensitive" } },
    ];
  }
  if (query.role) where.role = query.role;
  if (query.status) where.status = query.status;

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      select: adminUserSelect,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take,
    }),
  ]);

  return {
    items: users.map(toAdminUser),
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...adminUserSelect,
      animals: {
        select: {
          id: true,
          name: true,
          species: true,
          status: true,
          moderationStatus: true,
          rejectionReason: true,
          deletedAt: true,
          createdAt: true,
          city: true,
          state: true,
          imageUrl: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!user) {
    throw new HttpError(404, "Usuário não encontrado.");
  }

  return {
    ...toAdminUser(user),
    animals: user.animals,
  };
}

async function ensureNotLastActiveAdmin(userId: string) {
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });

  if (!target) throw new HttpError(404, "Usuário não encontrado.");

  if (target.role === "ADMIN" && target.status === "ACTIVE") {
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", status: "ACTIVE" },
    });
    if (activeAdmins <= 1) {
      throw new HttpError(409, "Não é possível bloquear o último administrador ativo.");
    }
  }

  return target;
}

export async function blockUser(targetUserId: string, adminId: string) {
  if (targetUserId === adminId) {
    throw new HttpError(409, "Você não pode bloquear a própria conta.");
  }

  const target = await ensureNotLastActiveAdmin(targetUserId);

  if (target.status === "BLOCKED") {
    throw new HttpError(409, "Usuário já está bloqueado.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: { status: "BLOCKED" },
      select: adminUserSelect,
    });

    await tx.session.deleteMany({ where: { userId: targetUserId } });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "BLOCK_USER",
        entityType: "USER",
        entityId: targetUserId,
        description: `Usuário ${user.name} (${user.email}) foi bloqueado.`,
      },
    });

    return user;
  });

  return toAdminUser(updated);
}

export async function unblockUser(targetUserId: string, adminId: string) {
  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, status: true },
  });

  if (!target) {
    throw new HttpError(404, "Usuário não encontrado.");
  }

  if (target.status === "ACTIVE") {
    throw new HttpError(409, "Usuário já está ativo.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: targetUserId },
      data: { status: "ACTIVE" },
      select: adminUserSelect,
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "UNBLOCK_USER",
        entityType: "USER",
        entityId: targetUserId,
        description: `Usuário ${user.name} (${user.email}) foi desbloqueado.`,
      },
    });

    return user;
  });

  return toAdminUser(updated);
}
