import type {
  AdminActivity,
  AdminAnimal,
  AdminAnimalDetails,
  AdminDashboard,
  AdminReport,
  AdminUser,
  AdminUserDetails,
  Paginated,
  PaginationMeta,
} from "@/types/admin";

export const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
export const USER_ID = "22222222-2222-4222-8222-222222222222";
export const ANIMAL_ID = "33333333-3333-4333-8333-333333333333";
export const REPORT_ID = "44444444-4444-4444-8444-444444444444";
export const ACTIVITY_ID = "55555555-5555-4555-8555-555555555555";

export function makePagination(overrides: Partial<PaginationMeta> = {}): PaginationMeta {
  return {
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
    ...overrides,
  };
}

export function makePaginated<T>(
  items: T[],
  pagination: Partial<PaginationMeta> = {},
): Paginated<T> {
  return {
    items,
    pagination: makePagination({
      total: items.length,
      ...pagination,
    }),
  };
}

export function makeAdminUser(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: USER_ID,
    name: "Maria Silva",
    email: "maria@adoteja.test",
    role: "USER",
    status: "ACTIVE",
    createdAt: "2026-11-10T12:00:00.000Z",
    updatedAt: "2026-11-10T12:00:00.000Z",
    animalsCount: 2,
    deletedAnimalsCount: 0,
    ...overrides,
  };
}

export function makeAdminUserDetails(
  overrides: Partial<AdminUserDetails> = {},
): AdminUserDetails {
  return {
    ...makeAdminUser(),
    animals: [],
    ...overrides,
  };
}

export function makeAdminAnimal(overrides: Partial<AdminAnimal> = {}): AdminAnimal {
  return {
    id: ANIMAL_ID,
    name: "Amber",
    species: "Gato",
    breed: "SRD",
    sex: "Femea",
    size: "Medio",
    description: "Gatinha dócil e carinhosa que procura um novo lar.",
    status: "DISPONIVEL",
    moderationStatus: "PENDING",
    rejectionReason: null,
    state: "SP",
    city: "São Paulo",
    whatsapp: "11999999999",
    imageUrl: null,
    userId: USER_ID,
    deletedAt: null,
    deletedBy: null,
    createdAt: "2026-12-01T12:00:00.000Z",
    updatedAt: "2026-12-01T12:00:00.000Z",
    responsible: {
      id: USER_ID,
      name: "Maria Silva",
      email: "maria@adoteja.test",
      status: "ACTIVE",
    },
    reportsCount: 0,
    ...overrides,
  };
}

export function makeAdminAnimalDetails(
  overrides: Partial<AdminAnimalDetails> = {},
): AdminAnimalDetails {
  return {
    ...makeAdminAnimal(),
    reports: [],
    latestRejection: null,
    ...overrides,
  };
}

export function makeAdminReport(overrides: Partial<AdminReport> = {}): AdminReport {
  return {
    id: REPORT_ID,
    reason: "Maus-tratos",
    description: "O anúncio parece suspeito.",
    status: "PENDING",
    createdAt: "2026-12-10T12:00:00.000Z",
    resolvedAt: null,
    reporter: {
      id: "66666666-6666-4666-8666-666666666666",
      name: "João Denunciante",
      email: "joao@adoteja.test",
    },
    reviewedBy: null,
    animal: {
      id: ANIMAL_ID,
      name: "Amber",
      species: "Gato",
      status: "DISPONIVEL",
      moderationStatus: "APPROVED",
      deletedAt: null,
      imageUrl: null,
      city: "São Paulo",
      state: "SP",
      user: {
        id: USER_ID,
        name: "Maria Silva",
        email: "maria@adoteja.test",
      },
    },
    ...overrides,
  };
}

export function makeAdminActivity(overrides: Partial<AdminActivity> = {}): AdminActivity {
  return {
    id: ACTIVITY_ID,
    action: "REJECT_ANIMAL",
    entityType: "ANIMAL",
    entityId: ANIMAL_ID,
    description: "Anúncio \"Amber\" rejeitado: Fotos insuficientes para avaliação.",
    createdAt: "2026-12-20T14:30:00.000Z",
    admin: {
      id: ADMIN_ID,
      name: "Admin Joana",
      email: "admin@adoteja.test",
    },
    ...overrides,
  };
}

export function makeAdminDashboard(overrides: Partial<AdminDashboard> = {}): AdminDashboard {
  return {
    users: {
      total: 12,
      active: 10,
      blocked: 2,
    },
    animals: {
      total: 8,
      available: 4,
      inProcess: 2,
      adopted: 2,
      pendingModeration: 3,
      approved: 4,
      rejected: 1,
    },
    reports: {
      total: 5,
      pending: 2,
      inReview: 1,
      resolved: 1,
      rejected: 1,
    },
    recentActivities: [makeAdminActivity()],
    ...overrides,
  };
}
