import type { ComponentType, ReactNode, SVGProps } from "react";
import { AlertTriangleIcon, CheckIcon, ClockIcon } from "@/components/ui/icons";
import {
  getModerationStatusConfig,
  REJECTED_VISIBILITY_WARNING,
} from "@/lib/moderation-status";
import type { ModerationStatus } from "@/types/animal";
import { ModerationStatusBadge } from "./ModerationStatusBadge";

type ModerationStatusPanelProps = {
  status?: ModerationStatus | null;
  rejectionReason?: string | null;
  /** "card" mostra a área central do card; "details" mostra a seção na página do anúncio. */
  variant: "card" | "details";
  /** Controle de adoção: exibido somente em anúncios aprovados (ou respostas legadas). */
  adoptionControl?: ReactNode;
  className?: string;
};

type StatusStyle = {
  container: string;
  iconWrap: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

const STATUS_STYLES: Record<ModerationStatus, StatusStyle> = {
  PENDING: {
    container: "bg-amber-50 ring-1 ring-amber-200/70",
    iconWrap: "bg-amber-100/80 text-amber-700",
    Icon: ClockIcon,
  },
  APPROVED: {
    container: "bg-green-50 ring-1 ring-green-200/70",
    iconWrap: "bg-green-100/80 text-green-700",
    Icon: CheckIcon,
  },
  REJECTED: {
    container: "bg-red-50 ring-1 ring-red-200/70",
    iconWrap: "bg-red-100/80 text-red-700",
    Icon: AlertTriangleIcon,
  },
};

const NO_REASON_MESSAGE = "Não há uma justificativa disponível para este anúncio.";

function hasRejectionReason(reason?: string | null): reason is string {
  return typeof reason === "string" && reason.trim().length > 0;
}

export function ModerationStatusPanel({
  status,
  rejectionReason,
  variant,
  adoptionControl,
  className = "",
}: ModerationStatusPanelProps) {
  if (variant === "details" && status) {
    const config = getModerationStatusConfig(status);
    const { container, iconWrap, Icon } = STATUS_STYLES[status];
    const reasonText = hasRejectionReason(rejectionReason) ? rejectionReason.trim() : null;

    return (
      <section
        aria-labelledby="moderation-status-title"
        className={`rounded-2xl p-5 sm:p-6 ${container} ${className}`.trim()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${iconWrap}`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                Moderação do anúncio
              </p>
              <h2
                id="moderation-status-title"
                className="text-xl font-extrabold tracking-tight text-brand-950"
              >
                Status da publicação
              </h2>
            </div>
          </div>
          <ModerationStatusBadge status={status} />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700">{config.detailsMessage}</p>

        {status === "REJECTED" ? (
          <div className="mt-4 rounded-xl bg-white/85 p-4 ring-1 ring-red-100">
            <h3 className="text-sm font-extrabold text-red-800">Motivo da rejeição</h3>
            {reasonText ? (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {reasonText}
              </p>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{NO_REASON_MESSAGE}</p>
            )}
          </div>
        ) : null}
      </section>
    );
  }

  if (status === "PENDING" || status === "REJECTED") {
    const config = getModerationStatusConfig(status);
    const { container, iconWrap, Icon } = STATUS_STYLES[status];
    const reasonText = hasRejectionReason(rejectionReason) ? rejectionReason.trim() : null;

    return (
      <div
        className={`rounded-xl px-4 py-3 ${container} ${className}`.trim()}
        aria-label={`Status de moderação: ${config.label}`}
      >
        <div className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${iconWrap}`}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 flex-1 space-y-1 text-sm leading-relaxed text-slate-700">
            <p>{config.cardMessage}</p>
            {status === "REJECTED" ? (
              <>
                <p className="font-extrabold text-red-800">{REJECTED_VISIBILITY_WARNING}</p>
                <div className="mt-2 rounded-lg bg-white/85 px-3 py-2 ring-1 ring-red-100">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-red-700">
                    Motivo da rejeição
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {reasonText ?? NO_REASON_MESSAGE}
                  </p>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  // APPROVED ou resposta legada sem moderationStatus: faixa de gestão de adoção.
  return (
    <div
      className={`rounded-xl bg-slate-50/80 px-4 py-3 ring-1 ring-slate-100 ${className}`.trim()}
    >
      {status === "APPROVED" ? (
        <p className="flex items-start gap-2 text-sm font-semibold text-green-700">
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{getModerationStatusConfig(status).cardMessage}</span>
        </p>
      ) : null}

      {adoptionControl ? (
        <div
          className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6 ${
            status === "APPROVED" ? "mt-3 border-t border-slate-200/80 pt-3" : ""
          }`}
        >
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-brand-950">Status de adoção</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Gerencie a disponibilidade deste animal para adoção.
            </p>
          </div>
          <div className="w-full sm:w-56">{adoptionControl}</div>
        </div>
      ) : null}
    </div>
  );
}
