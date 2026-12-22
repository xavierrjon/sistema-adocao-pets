import type {
  AdminAnimalStatus,
  ModerationStatus,
  ReportStatus,
  UserRole,
  UserStatus,
} from "@/types/admin";

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Administrador",
  USER: "Usuário",
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
};

export const MODERATION_STATUS_LABELS: Record<ModerationStatus, string> = {
  PENDING: "Pendente",
  APPROVED: "Aprovado",
  REJECTED: "Rejeitado",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  PENDING: "Pendente",
  IN_REVIEW: "Em análise",
  RESOLVED: "Resolvida",
  REJECTED: "Rejeitada",
};

export const ANIMAL_ADOPTION_STATUS_LABELS: Record<AdminAnimalStatus, string> = {
  DISPONIVEL: "Disponível",
  EM_PROCESSO: "Em processo",
  ADOTADO: "Adotado",
};

export const ACTIVITY_ACTION_LABELS: Record<string, string> = {
  BLOCK_USER: "Usuário bloqueado",
  UNBLOCK_USER: "Usuário desbloqueado",
  APPROVE_ANIMAL: "Anúncio aprovado",
  REJECT_ANIMAL: "Anúncio rejeitado",
  REMOVE_ANIMAL: "Anúncio removido",
  REVIEW_REPORT: "Denúncia em análise",
  RESOLVE_REPORT: "Denúncia resolvida",
  REJECT_REPORT: "Denúncia rejeitada",
};

export const ENTITY_TYPE_LABELS: Record<string, string> = {
  USER: "Usuário",
  ANIMAL: "Anúncio",
  REPORT: "Denúncia",
};

export function getActivityActionLabel(action: string): string {
  return ACTIVITY_ACTION_LABELS[action] ?? action;
}

export function getEntityTypeLabel(entityType: string): string {
  return ENTITY_TYPE_LABELS[entityType] ?? entityType;
}

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value: string | null | undefined): string {
  const date = parseDate(value);
  return date ? dateTimeFormatter.format(date) : "—";
}

export function formatDate(value: string | null | undefined): string {
  const date = parseDate(value);
  return date ? dateFormatter.format(date) : "—";
}

export function formatLocation(city?: string | null, state?: string | null): string {
  const parts = [city?.trim(), state?.trim()].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" - ") : "Não informada";
}

export function getUserInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}
