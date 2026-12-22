import { Badge, type BadgeTone } from "@/components/ui/Badge";
import {
  MODERATION_STATUS_LABELS,
  REPORT_STATUS_LABELS,
  USER_ROLE_LABELS,
  USER_STATUS_LABELS,
} from "@/lib/admin-labels";
import type { ModerationStatus, ReportStatus, UserRole, UserStatus } from "@/types/admin";

export function UserRoleBadge({ role }: { role: UserRole }) {
  return <Badge tone={role === "ADMIN" ? "brand" : "neutral"}>{USER_ROLE_LABELS[role]}</Badge>;
}

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const tone: BadgeTone = status === "ACTIVE" ? "success" : "danger";
  return (
    <Badge tone={tone} withDot>
      {USER_STATUS_LABELS[status]}
    </Badge>
  );
}

const MODERATION_TONES: Record<ModerationStatus, BadgeTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

export function ModerationStatusBadge({ status }: { status: ModerationStatus }) {
  return (
    <Badge tone={MODERATION_TONES[status]} withDot>
      {MODERATION_STATUS_LABELS[status]}
    </Badge>
  );
}

const REPORT_TONES: Record<ReportStatus, BadgeTone> = {
  PENDING: "warning",
  IN_REVIEW: "brand",
  RESOLVED: "success",
  REJECTED: "neutral",
};

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return (
    <Badge tone={REPORT_TONES[status]} withDot>
      {REPORT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AnimalRemovalBadge({ deletedAt }: { deletedAt: string | null }) {
  return deletedAt ? (
    <Badge tone="danger">Removido</Badge>
  ) : (
    <Badge tone="success" withDot>
      Ativo
    </Badge>
  );
}
