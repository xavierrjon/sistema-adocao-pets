"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimalStatusBadge } from "@/components/animals/AnimalStatusBadge";
import {
  AnimalRemovalBadge,
  ModerationStatusBadge,
  ReportStatusBadge,
} from "@/components/admin/AdminBadges";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  AdminDetailSkeleton,
  AdminEmptyState,
  AdminErrorState,
  AdminFeedback,
} from "@/components/admin/AdminStates";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PawIcon } from "@/components/ui/icons";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { getAdminErrorMessage } from "@/lib/admin-errors";
import { formatDateTime, formatLocation } from "@/lib/admin-labels";
import {
  getAdminReport,
  rejectAdminReport,
  resolveAdminReport,
  reviewAdminReport,
} from "@/services/admin/reports";
import type { AdminReport } from "@/types/admin";

type ReportAction = "review" | "resolve" | "reject";

const REPORT_ACTIONS: Record<
  ReportAction,
  {
    buttonLabel: string;
    dialogTitle: string;
    confirmLabel: string;
    pendingLabel: string;
    successMessage: string;
    description: string;
    tone: "primary" | "danger";
    run: (id: string) => Promise<AdminReport>;
  }
> = {
  review: {
    buttonLabel: "Marcar em análise",
    dialogTitle: "Marcar denúncia em análise",
    confirmLabel: "Marcar em análise",
    pendingLabel: "Atualizando...",
    successMessage: "Denúncia marcada como em análise.",
    description:
      "A denúncia passará para o status Em análise e ficará registrada como revisada por você no histórico administrativo.",
    tone: "primary",
    run: reviewAdminReport,
  },
  resolve: {
    buttonLabel: "Resolver denúncia",
    dialogTitle: "Resolver denúncia",
    confirmLabel: "Resolver denúncia",
    pendingLabel: "Resolvendo...",
    successMessage: "Denúncia resolvida com sucesso.",
    description:
      "A denúncia será marcada como Resolvida e a data de finalização será registrada. Essa decisão não remove o anúncio automaticamente.",
    tone: "primary",
    run: resolveAdminReport,
  },
  reject: {
    buttonLabel: "Rejeitar denúncia",
    dialogTitle: "Rejeitar denúncia",
    confirmLabel: "Rejeitar denúncia",
    pendingLabel: "Rejeitando...",
    successMessage: "Denúncia rejeitada.",
    description:
      "A denúncia será marcada como Rejeitada e a data de finalização será registrada. Essa decisão não altera o anúncio.",
    tone: "danger",
    run: rejectAdminReport,
  },
};

function availableActions(status: AdminReport["status"]): ReportAction[] {
  if (status === "PENDING") return ["review", "resolve", "reject"];
  if (status === "IN_REVIEW") return ["resolve", "reject"];
  return [];
}

export default function AdminReportDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<ReportAction | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const { data, isLoading, error, reload, setData } = useAdminQuery(
    () => getAdminReport(id),
    [id],
  );

  const actions = data ? availableActions(data.status) : [];

  function openDialog(action: ReportAction) {
    setDialogError(null);
    setActiveAction(action);
  }

  function closeDialog() {
    if (isPending) return;
    setActiveAction(null);
    setDialogError(null);
  }

  async function handleConfirm() {
    if (!activeAction || !data || isPending) return;

    const action = REPORT_ACTIONS[activeAction];
    setDialogError(null);
    setIsPending(true);

    try {
      const updated = await action.run(data.id);
      setData(updated);
      setActiveAction(null);
      setFeedback(action.successMessage);
    } catch (caught) {
      setDialogError(
        getAdminErrorMessage(caught, "Não foi possível atualizar a denúncia. Tente novamente."),
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title={data?.reason ?? "Detalhes da denúncia"}
        description={
          data
            ? `Registrada em ${formatDateTime(data.createdAt)}`
            : "Dados da denúncia, do anúncio e do denunciante."
        }
        breadcrumbs={[
          { label: "Administração", href: "/admin" },
          { label: "Denúncias", href: "/admin/reports" },
          { label: "Detalhes" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/reports"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              Voltar para denúncias
            </Link>
            {actions.map((action) =>
              action === "reject" ? (
                <button
                  key={action}
                  type="button"
                  onClick={() => openDialog(action)}
                  className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-red-600 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 active:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                >
                  {REPORT_ACTIONS[action].buttonLabel}
                </button>
              ) : (
                <Button
                  key={action}
                  size="sm"
                  variant={action === "review" ? "secondary" : "primary"}
                  onClick={() => openDialog(action)}
                >
                  {REPORT_ACTIONS[action].buttonLabel}
                </Button>
              ),
            )}
          </div>
        }
      />

      {feedback ? (
        <div className="mb-4">
          <AdminFeedback message={feedback} />
        </div>
      ) : null}

      {isLoading ? (
        <AdminDetailSkeleton label="Carregando detalhes da denúncia..." />
      ) : error ? (
        error.status === 404 ? (
          <AdminEmptyState
            title="Denúncia não encontrada"
            message="A denúncia informada não existe ou foi removida."
            action={
              <Link
                href="/admin/reports"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Voltar para denúncias
              </Link>
            }
          />
        ) : (
          <AdminErrorState
            error={error}
            onRetry={reload}
            title="Não foi possível carregar a denúncia."
          />
        )
      ) : data ? (
        <div className="space-y-5">
          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-brand-950">Dados da denúncia</h2>
              <ReportStatusBadge status={data.status} />
            </div>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoItem label="Motivo" value={data.reason} />
              <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Descrição
                </dt>
                <dd className="mt-1 whitespace-pre-line break-words font-semibold text-slate-700">
                  {data.description || "Nenhuma descrição informada."}
                </dd>
              </div>
              <InfoItem label="Registrada em" value={formatDateTime(data.createdAt)} />
              <InfoItem
                label="Finalizada em"
                value={data.resolvedAt ? formatDateTime(data.resolvedAt) : "Ainda não finalizada"}
              />
              <div className="min-w-0">
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Denunciante
                </dt>
                <dd className="mt-1 font-semibold text-slate-700">
                  <span className="block break-words">{data.reporter.name}</span>
                  <span className="block break-all text-xs font-medium text-slate-500">
                    {data.reporter.email}
                  </span>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">
                  Revisada por
                </dt>
                <dd className="mt-1 font-semibold text-slate-700">
                  {data.reviewedBy ? (
                    <>
                      <span className="block break-words">{data.reviewedBy.name}</span>
                      <span className="block break-all text-xs font-medium text-slate-500">
                        {data.reviewedBy.email}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">Ainda não revisada por um administrador.</span>
                  )}
                </dd>
              </div>
            </dl>

            {data.status === "RESOLVED" || data.status === "REJECTED" ? (
              <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Esta denúncia já foi finalizada e não permite novas ações administrativas.
              </p>
            ) : null}
          </section>

          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-brand-950">Anúncio denunciado</h2>
              <Link
                href={`/admin/animals/${data.animal.id}`}
                className={buttonClasses({
                  variant: "outline",
                  size: "sm",
                  className: "px-3 py-1.5 text-xs",
                })}
              >
                Ver anúncio no painel
              </Link>
            </div>

            <div className="mt-4 grid gap-5 sm:grid-cols-[minmax(0,160px)_minmax(0,1fr)]">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-50 sm:aspect-square">
                {data.animal.imageUrl ? (
                  <img
                    src={data.animal.imageUrl}
                    alt={`Foto de ${data.animal.name}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-500">
                    <PawIcon className="h-8 w-8" />
                    <span className="text-xs font-semibold">Sem foto cadastrada</span>
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-extrabold text-brand-950">{data.animal.name}</h3>
                    <AnimalStatusBadge status={data.animal.status} />
                    <ModerationStatusBadge status={data.animal.moderationStatus} />
                    <AnimalRemovalBadge deletedAt={data.animal.deletedAt} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {data.animal.species} ·{" "}
                    {formatLocation(data.animal.city, data.animal.state)}
                  </p>
                </div>

                {data.animal.deletedAt ? (
                  <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-100">
                    Este anúncio foi removido logicamente em {formatDateTime(data.animal.deletedAt)}.
                    A denúncia e o histórico foram preservados.
                  </p>
                ) : null}

                <div className="rounded-2xl bg-slate-50 p-4 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Responsável pelo anúncio
                  </p>
                  <p className="mt-1 font-bold text-slate-800">{data.animal.user.name}</p>
                  <p className="break-all text-xs text-slate-500">{data.animal.user.email}</p>
                  <Link
                    href={`/admin/users/${data.animal.user.id}`}
                    className="mt-2 inline-block text-xs font-bold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    Ver usuário
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {activeAction ? (
        <ConfirmDialog
          title={REPORT_ACTIONS[activeAction].dialogTitle}
          description={REPORT_ACTIONS[activeAction].description}
          confirmLabel={REPORT_ACTIONS[activeAction].confirmLabel}
          pendingLabel={REPORT_ACTIONS[activeAction].pendingLabel}
          tone={REPORT_ACTIONS[activeAction].tone}
          isPending={isPending}
          error={dialogError}
          onConfirm={handleConfirm}
          onCancel={closeDialog}
        />
      ) : null}
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 break-words font-semibold text-slate-700">{value}</dd>
    </div>
  );
}
