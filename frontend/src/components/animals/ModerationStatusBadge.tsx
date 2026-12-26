import type { ComponentType, SVGProps } from "react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { AlertTriangleIcon, CheckIcon, ClockIcon } from "@/components/ui/icons";
import { getModerationStatusLabel } from "@/lib/moderation-status";
import type { ModerationStatus } from "@/types/animal";

const STYLES: Record<
  ModerationStatus,
  { tone: BadgeTone; Icon: ComponentType<SVGProps<SVGSVGElement>> }
> = {
  PENDING: { tone: "warning", Icon: ClockIcon },
  APPROVED: { tone: "success", Icon: CheckIcon },
  REJECTED: { tone: "danger", Icon: AlertTriangleIcon },
};

type ModerationStatusBadgeProps = {
  status: ModerationStatus;
  className?: string;
};

/** Selo único de moderação: ícone, texto do estado e cor semântica. */
export function ModerationStatusBadge({ status, className }: ModerationStatusBadgeProps) {
  const { tone, Icon } = STYLES[status];

  return (
    <Badge tone={tone} className={className}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {getModerationStatusLabel(status)}
    </Badge>
  );
}
