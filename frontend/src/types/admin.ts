/** Contratos da API administrativa do AdoteJá (ver docs/area-administrativa-backend.md). */

export type UserRole = "USER" | "ADMIN";
export type UserStatus = "ACTIVE" | "BLOCKED";
export type ModerationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ReportStatus = "PENDING" | "IN_REVIEW" | "RESOLVED" | "REJECTED";
export type AdminEntityType = "USER" | "ANIMAL" | "REPORT";
export type AdminAnimalStatus = "DISPONIVEL" | "EM_PROCESSO" | "ADOTADO";

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type Paginated<T> = {
  items: T[];
  pagination: PaginationMeta;
};

export type AdminActor = {
  id: string;
  name: string;
  email: string;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  animalsCount: number;
  deletedAnimalsCount: number;
};

export type AdminUserAnimal = {
  id: string;
  name: string;
  species: string;
  status: AdminAnimalStatus;
  moderationStatus: ModerationStatus;
  rejectionReason: string | null;
  deletedAt: string | null;
  createdAt: string;
  city: string | null;
  state: string | null;
  imageUrl: string | null;
};

export type AdminUserDetails = AdminUser & {
  animals: AdminUserAnimal[];
};

export type AdminResponsible = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
};

export type AdminAnimal = {
  id: string;
  name: string;
  species: string;
  breed: string;
  sex: string;
  size: string;
  description: string;
  status: AdminAnimalStatus;
  moderationStatus: ModerationStatus;
  rejectionReason: string | null;
  state: string | null;
  city: string | null;
  whatsapp: string;
  imageUrl: string | null;
  userId: string;
  deletedAt: string | null;
  deletedBy: AdminActor | null;
  createdAt: string;
  updatedAt: string;
  responsible: AdminResponsible | null;
  reportsCount: number;
};

export type AdminAnimalReport = {
  id: string;
  reason: string;
  status: ReportStatus;
  createdAt: string;
  resolvedAt: string | null;
  reporter: AdminActor;
};

export type LatestRejection = {
  description: string;
  createdAt: string;
  admin: {
    id: string;
    name: string;
  };
};

export type AdminAnimalDetails = AdminAnimal & {
  reports: AdminAnimalReport[];
  latestRejection: LatestRejection | null;
};

export type ReportUser = {
  id: string;
  name: string;
  email: string;
};

export type ReportAnimal = {
  id: string;
  name: string;
  species: string;
  status: AdminAnimalStatus;
  moderationStatus: ModerationStatus;
  deletedAt: string | null;
  imageUrl: string | null;
  city: string | null;
  state: string | null;
  user: ReportUser;
};

export type AdminReport = {
  id: string;
  reason: string;
  description: string | null;
  status: ReportStatus;
  createdAt: string;
  resolvedAt: string | null;
  reporter: ReportUser;
  reviewedBy: ReportUser | null;
  animal: ReportAnimal;
};

export type AdminActivity = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string | null;
  createdAt: string;
  admin: AdminActor;
};

export type AdminDashboard = {
  users: {
    total: number;
    active: number;
    blocked: number;
  };
  animals: {
    total: number;
    available: number;
    inProcess: number;
    adopted: number;
    pendingModeration: number;
    approved: number;
    rejected: number;
  };
  reports: {
    total: number;
    pending: number;
    inReview: number;
    resolved: number;
    rejected: number;
  };
  recentActivities: AdminActivity[];
};

export type AdminPaginationParams = {
  page?: number;
  limit?: number;
};

export type AdminUsersQuery = AdminPaginationParams & {
  q?: string;
  role?: UserRole;
  status?: UserStatus;
  sortBy?: "createdAt";
  sortOrder?: "asc" | "desc";
};

export type AdminAnimalsQuery = AdminPaginationParams & {
  q?: string;
  species?: string;
  city?: string;
  state?: string;
  responsible?: string;
  status?: AdminAnimalStatus;
  moderationStatus?: ModerationStatus;
  includeRemoved?: boolean;
  sortBy?: "createdAt" | "name";
  sortOrder?: "asc" | "desc";
};

export type AdminModerationQuery = AdminPaginationParams & {
  q?: string;
  sortOrder?: "asc" | "desc";
};

export type AdminReportsQuery = AdminPaginationParams & {
  status?: ReportStatus;
  reason?: string;
  animalId?: string;
  reporterId?: string;
  responsibleId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortOrder?: "asc" | "desc";
};

export type AdminActivitiesQuery = AdminPaginationParams & {
  action?: string;
  entityType?: string;
  entityId?: string;
  adminId?: string;
  dateFrom?: string;
  dateTo?: string;
  sortOrder?: "asc" | "desc";
};
