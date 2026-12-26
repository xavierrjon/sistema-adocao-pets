import type { ModerationStatus } from "@/types/animal";

export type ModerationStatusConfig = {
  label: string;
  cardMessage: string;
  detailsMessage: string;
};

export const REJECTED_VISIBILITY_WARNING = "Este anúncio não está visível para adotantes.";

export const MODERATION_STATUS_CONFIG: Record<ModerationStatus, ModerationStatusConfig> = {
  PENDING: {
    label: "Em análise",
    cardMessage:
      "Seu anúncio está em análise pela equipe do AdoteJá. Assim que a avaliação for concluída, o resultado aparecerá aqui.",
    detailsMessage:
      "Seu anúncio está em análise. Nossa equipe está verificando as informações antes de disponibilizá-lo publicamente.",
  },
  APPROVED: {
    label: "Aprovado",
    cardMessage: "Seu anúncio foi aprovado e está publicado na plataforma.",
    detailsMessage: "Seu anúncio foi aprovado e está disponível para os demais usuários.",
  },
  REJECTED: {
    label: "Rejeitado",
    cardMessage:
      "Seu anúncio não foi aprovado e não está visível na plataforma. Consulte o motivo abaixo para entender o que precisa ser corrigido.",
    detailsMessage: "Seu anúncio não foi aprovado pela equipe de moderação.",
  },
};

export function isModerationStatus(value: unknown): value is ModerationStatus {
  return value === "PENDING" || value === "APPROVED" || value === "REJECTED";
}

export function getModerationStatusConfig(status: ModerationStatus): ModerationStatusConfig {
  return MODERATION_STATUS_CONFIG[status];
}

export function getModerationStatusLabel(status: ModerationStatus): string {
  return MODERATION_STATUS_CONFIG[status].label;
}
