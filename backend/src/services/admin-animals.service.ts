import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import { buildPaginationMeta, getPagination } from "../schemas/common.schema";
import type { AdminAnimalsQuery, AdminModerationQuery } from "../schemas/admin.schema";

const adminAnimalSelect = {
  id: true,
  name: true,
  species: true,
  breed: true,
  sex: true,
  size: true,
  description: true,
  status: true,
  moderationStatus: true,
  rejectionReason: true,
  state: true,
  city: true,
  whatsapp: true,
  imageUrl: true,
  imagePublicId: true,
  userId: true,
  deletedAt: true,
  deletedBy: { select: { id: true, name: true, email: true } },
  createdAt: true,
  updatedAt: true,
  user: { select: { id: true, name: true, email: true, status: true } },
  _count: { select: { reports: true } },
} as const;

type AdminAnimalRecord = {
  id: string;
  name: string;
  species: string;
  breed: string;
  sex: string;
  size: string;
  description: string;
  status: string;
  moderationStatus: string;
  rejectionReason: string | null;
  state: string | null;
  city: string | null;
  whatsapp: string;
  imageUrl: string | null;
  imagePublicId: string | null;
  userId: string;
  deletedAt: Date | null;
  deletedBy: { id: string; name: string; email: string } | null;
  createdAt: Date;
  updatedAt: Date;
  user: { id: string; name: string; email: string; status: string } | null;
  _count?: { reports: number };
};

function toAdminAnimal(animal: AdminAnimalRecord) {
  return {
    id: animal.id,
    name: animal.name,
    species: animal.species,
    breed: animal.breed,
    sex: animal.sex,
    size: animal.size,
    description: animal.description,
    status: animal.status,
    moderationStatus: animal.moderationStatus,
    rejectionReason: animal.rejectionReason ?? null,
    state: animal.state ?? null,
    city: animal.city ?? null,
    whatsapp: animal.whatsapp,
    imageUrl: animal.imageUrl ?? null,
    userId: animal.userId,
    deletedAt: animal.deletedAt ?? null,
    deletedBy: animal.deletedBy
      ? { id: animal.deletedBy.id, name: animal.deletedBy.name, email: animal.deletedBy.email }
      : null,
    createdAt: animal.createdAt,
    updatedAt: animal.updatedAt,
    responsible: animal.user
      ? { id: animal.user.id, name: animal.user.name, email: animal.user.email, status: animal.user.status }
      : null,
    reportsCount: animal._count?.reports ?? 0,
  };
}

function buildAnimalsWhere(query: AdminAnimalsQuery): Prisma.AnimalWhereInput {
  const where: Prisma.AnimalWhereInput = query.includeRemoved ? {} : { deletedAt: null };

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { breed: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { species: { contains: query.q, mode: "insensitive" } },
    ];
  }

  if (query.species) {
    where.species = query.species === "Outro" ? { notIn: ["Cachorro", "Gato", "Ave"] } : query.species;
  }

  if (query.city) where.city = { contains: query.city, mode: "insensitive" };
  if (query.state) where.state = query.state.toUpperCase();
  if (query.status) where.status = query.status;
  if (query.moderationStatus) where.moderationStatus = query.moderationStatus;

  if (query.responsible) {
    where.user = {
      is: {
        OR: [
          { name: { contains: query.responsible, mode: "insensitive" } },
          { email: { contains: query.responsible, mode: "insensitive" } },
        ],
      },
    };
  }

  return where;
}

export async function listAnimals(query: AdminAnimalsQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where = buildAnimalsWhere(query);

  const [total, animals] = await Promise.all([
    prisma.animal.count({ where }),
    prisma.animal.findMany({
      where,
      select: adminAnimalSelect,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take,
    }),
  ]);

  return {
    items: animals.map(toAdminAnimal),
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function getAnimalById(id: string) {
  const animal = await prisma.animal.findUnique({
    where: { id },
    select: {
      ...adminAnimalSelect,
      reports: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          reason: true,
          status: true,
          createdAt: true,
          resolvedAt: true,
          reporter: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  if (!animal) throw new HttpError(404, "Animal não encontrado.");

  const latestRejection = await prisma.adminActivity.findFirst({
    where: { entityType: "ANIMAL", entityId: id, action: "REJECT_ANIMAL" },
    orderBy: { createdAt: "desc" },
    select: { description: true, createdAt: true, admin: { select: { id: true, name: true } } },
  });

  return {
    ...toAdminAnimal(animal),
    reports: animal.reports,
    latestRejection,
  };
}

export async function listPendingModeration(query: AdminModerationQuery) {
  const { page, limit, skip, take } = getPagination(query);
  const where: Prisma.AnimalWhereInput = { moderationStatus: "PENDING", deletedAt: null };

  if (query.q) {
    where.OR = [
      { name: { contains: query.q, mode: "insensitive" } },
      { breed: { contains: query.q, mode: "insensitive" } },
      { description: { contains: query.q, mode: "insensitive" } },
      { user: { is: { name: { contains: query.q, mode: "insensitive" } } } },
    ];
  }

  const [total, animals] = await Promise.all([
    prisma.animal.count({ where }),
    prisma.animal.findMany({
      where,
      select: adminAnimalSelect,
      orderBy: { createdAt: query.sortOrder },
      skip,
      take,
    }),
  ]);

  return {
    items: animals.map(toAdminAnimal),
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function approveAnimal(animalId: string, adminId: string) {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    select: { id: true, name: true, moderationStatus: true, deletedAt: true },
  });

  if (!animal || animal.deletedAt) throw new HttpError(404, "Animal não encontrado.");

  if (animal.moderationStatus === "APPROVED") {
    throw new HttpError(409, "Anúncio já está aprovado.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.animal.update({
      where: { id: animalId },
      data: { moderationStatus: "APPROVED", rejectionReason: null },
      select: adminAnimalSelect,
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "APPROVE_ANIMAL",
        entityType: "ANIMAL",
        entityId: animalId,
        description: `Anúncio "${animal.name}" aprovado.`,
      },
    });

    return saved;
  });

  return toAdminAnimal(updated);
}

export async function rejectAnimal(animalId: string, adminId: string, reason: string) {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    select: { id: true, name: true, moderationStatus: true, deletedAt: true },
  });

  if (!animal || animal.deletedAt) throw new HttpError(404, "Animal não encontrado.");

  if (animal.moderationStatus === "REJECTED") {
    throw new HttpError(409, "Anúncio já está rejeitado.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.animal.update({
      where: { id: animalId },
      data: { moderationStatus: "REJECTED", rejectionReason: reason },
      select: adminAnimalSelect,
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "REJECT_ANIMAL",
        entityType: "ANIMAL",
        entityId: animalId,
        description: reason,
      },
    });

    return saved;
  });

  return toAdminAnimal(updated);
}

export async function deleteAnimalAsAdmin(animalId: string, adminId: string) {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    select: { id: true, name: true, deletedAt: true, _count: { select: { reports: true } } },
  });

  if (!animal) throw new HttpError(404, "Animal não encontrado.");

  if (animal.deletedAt) {
    throw new HttpError(409, "Anúncio já foi removido.");
  }

  // Remoção lógica: preserva denúncias, histórico de moderação e auditoria.
  await prisma.$transaction(async (tx) => {
    await tx.animal.update({
      where: { id: animalId },
      data: { deletedAt: new Date(), deletedById: adminId },
      select: { id: true },
    });

    await tx.adminActivity.create({
      data: {
        adminId,
        action: "REMOVE_ANIMAL",
        entityType: "ANIMAL",
        entityId: animalId,
        description: `Anúncio "${animal.name}" removido pela administração. Denúncias preservadas: ${animal._count.reports}.`,
      },
    });
  });
}
