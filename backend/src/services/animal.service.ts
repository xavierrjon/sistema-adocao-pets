import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";
import {
  createAnimalSchema,
  type CreateAnimalInput,
  type ListAnimalsQuery,
  type UpdateAnimalInput,
} from "../schemas/animal.schema";
import { deleteAnimalImage, type UploadedImage } from "./storage.service";

type AnimalRecord = {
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
  createdAt: Date;
  updatedAt: Date;
  /** Presente nas consultas com include; ausente no retorno direto de create/update. */
  user?: { id: string; name: string; whatsapp?: string | null } | null;
};

const publicUserSelect = {
  id: true,
  name: true,
} as const;

type Viewer = { id: string; role?: string } | undefined;

function canViewNonApprovedAnimal(animal: Pick<AnimalRecord, "userId">, viewer: Viewer) {
  if (!viewer) return false;
  return viewer.id === animal.userId || viewer.role === "ADMIN";
}

/** Remove o contato privado e os detalhes internos antes de expor o animal. */
function toPublicAnimal(animal: AnimalRecord, includeModerationDetails = false) {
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
    ...(includeModerationDetails ? { rejectionReason: animal.rejectionReason ?? null } : {}),
    state: animal.state ?? null,
    city: animal.city ?? null,
    imageUrl: animal.imageUrl ?? null,
    userId: animal.userId,
    createdAt: animal.createdAt,
    updatedAt: animal.updatedAt,
    user: animal.user ? { id: animal.user.id, name: animal.user.name } : null,
  };
}

/** Busca o registro completo (inclusive dados internos de imagem). */
async function getAnimalRecord(id: string): Promise<AnimalRecord> {
  const animal = await prisma.animal.findFirst({
    where: { id, deletedAt: null },
    include: { user: { select: publicUserSelect } },
  });

  if (!animal) {
    throw new HttpError(404, "Animal não encontrado.");
  }

  return animal;
}

/**
 * Monta o `where` da vitrine pública combinando pesquisa textual e filtros.
 * A busca ignora maiúsculas/minúsculas e percorre os campos textuais exibidos
 * no anúncio. "Outro" agrupa todas as espécies que não são cães nem gatos.
 */
function buildPublicAnimalsWhere(filters: ListAnimalsQuery): Prisma.AnimalWhereInput {
  // A vitrine pública mostra apenas animais disponíveis, aprovados e não removidos.
  const where: Prisma.AnimalWhereInput = {
    status: "DISPONIVEL",
    moderationStatus: "APPROVED",
    deletedAt: null,
  };

  if (filters.species) {
    where.species =
      filters.species === "Outro" ? { notIn: ["Cachorro", "Gato", "Ave"] } : filters.species;
  }

  if (filters.sex) {
    where.sex = filters.sex;
  }

  if (filters.size) {
    where.size = filters.size;
  }

  if (filters.q) {
    const contains = { contains: filters.q, mode: "insensitive" as const };
    where.OR = [
      { name: contains },
      { breed: contains },
      { description: contains },
      { species: contains },
    ];
  }

  return where;
}

export async function listAnimals(filters: ListAnimalsQuery = {}) {
  const animals = await prisma.animal.findMany({
    where: buildPublicAnimalsWhere(filters),
    include: { user: { select: publicUserSelect } },
    orderBy: { createdAt: "desc" },
  });

  return animals.map((animal) => toPublicAnimal(animal));
}

export async function listUserAnimals(userId: string) {
  const animals = await prisma.animal.findMany({
    where: { userId, deletedAt: null },
    include: { user: { select: publicUserSelect } },
    orderBy: { createdAt: "desc" },
  });

  // O próprio responsável vê a justificativa de rejeição dos seus anúncios.
  return animals.map((animal) => toPublicAnimal(animal, true));
}

export async function getAnimalById(id: string, viewer?: Viewer) {
  const animal = await getAnimalRecord(id);

  if (animal.moderationStatus !== "APPROVED" && !canViewNonApprovedAnimal(animal, viewer)) {
    throw new HttpError(404, "Animal não encontrado.");
  }

  return toPublicAnimal(animal, canViewNonApprovedAnimal(animal, viewer));
}

/** Contato do responsável: disponível somente para usuários autenticados. */
export async function getAnimalContact(id: string, viewer?: Viewer) {
  const animal = await prisma.animal.findFirst({
    where: { id, deletedAt: null },
    include: { user: { select: { id: true, name: true } } },
  });

  if (!animal) {
    throw new HttpError(404, "Animal não encontrado.");
  }

  if (animal.moderationStatus !== "APPROVED" && !canViewNonApprovedAnimal(animal, viewer)) {
    throw new HttpError(404, "Animal não encontrado.");
  }

  return {
    animalId: animal.id,
    animalName: animal.name,
    responsibleName: animal.user.name,
    whatsapp: animal.whatsapp,
  };
}

export async function createAnimal(userId: string, data: CreateAnimalInput, image?: UploadedImage) {
  const created = await prisma.animal.create({
    data: {
      ...data,
      userId,
      imageUrl: image?.url ?? null,
      imagePublicId: image?.publicId ?? null,
    },
  });

  return toPublicAnimal(created);
}

type ImageChange = {
  /** Imagem nova enviada na edição (substitui a existente). */
  newImage?: UploadedImage;
  /** Quando o usuário remove a imagem sem enviar outra. */
  removeImage?: boolean;
};

/**
 * Verifica a propriedade do anúncio antes de ações com efeito externo
 * (por exemplo, upload de imagem no armazenamento).
 */
export async function assertAnimalOwnership(id: string, userId: string, action: "editar" | "excluir") {
  const animal = await getAnimalRecord(id);

  if (animal.userId !== userId) {
    throw new HttpError(403, `Você não tem permissão para ${action} este animal.`);
  }

  return animal;
}

/**
 * Atualiza o anúncio após verificar a propriedade. O arquivo antigo no
 * armazenamento é removido somente depois que a atualização no banco é
 * concluída, evitando perder a imagem em caso de falha.
 */
export async function updateAnimal(
  id: string,
  userId: string,
  data: UpdateAnimalInput,
  imageChange: ImageChange = {},
) {
  const animal = await assertAnimalOwnership(id, userId, "editar");
  const imageFields: { imageUrl?: string | null; imagePublicId?: string | null } = {};

  if (imageChange.newImage) {
    imageFields.imageUrl = imageChange.newImage.url;
    imageFields.imagePublicId = imageChange.newImage.publicId;
  } else if (imageChange.removeImage) {
    imageFields.imageUrl = null;
    imageFields.imagePublicId = null;
  }

  const updated = await prisma.animal.update({ where: { id }, data: { ...data, ...imageFields } });

  // Substituição ou remoção concluída no banco: descarta o arquivo antigo.
  if (animal.imagePublicId && (imageChange.newImage || imageChange.removeImage)) {
    await deleteAnimalImage(animal.imagePublicId);
  }

  return toPublicAnimal(updated);
}

/**
 * Exclui o anúncio após verificar a propriedade e remove o arquivo associado
 * do armazenamento (falha de remoção é apenas registrada, sem desfazer a
 * exclusão do registro).
 */
export async function resubmitAnimal(id: string, userId: string) {
  const animal = await getAnimalRecord(id);

  if (animal.userId !== userId) {
    throw new HttpError(403, "Você não tem permissão para reenviar este animal.");
  }

  if (animal.moderationStatus !== "REJECTED") {
    throw new HttpError(409, "Somente anúncios rejeitados podem ser reenviados para análise.");
  }

  const validation = createAnimalSchema.safeParse({
    name: animal.name,
    species: animal.species,
    breed: animal.breed,
    sex: animal.sex,
    size: animal.size,
    description: animal.description,
    whatsapp: animal.whatsapp,
    state: animal.state ?? undefined,
    city: animal.city ?? undefined,
  });

  if (!validation.success) {
    throw new HttpError(
      422,
      "O anúncio possui dados inválidos. Corrija as informações antes de solicitar nova análise.",
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.animal.updateMany({
      where: { id, userId, moderationStatus: "REJECTED", deletedAt: null },
      data: { moderationStatus: "PENDING", rejectionReason: null },
    });

    if (result.count !== 1) {
      throw new HttpError(409, "O anúncio não está mais em estado que permita reenvio.");
    }

    return tx.animal.findUnique({
      where: { id },
      include: { user: { select: publicUserSelect } },
    });
  });

  if (!updated) {
    throw new HttpError(404, "Animal não encontrado.");
  }

  return toPublicAnimal(updated as AnimalRecord, true);
}

export async function deleteAnimal(id: string, userId: string) {
  const animal = await assertAnimalOwnership(id, userId, "excluir");

  await prisma.animal.delete({ where: { id } });

  if (animal.imagePublicId) {
    await deleteAnimalImage(animal.imagePublicId);
  }
}
