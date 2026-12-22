import Link from "next/link";
import type { ReactNode } from "react";
import { AnimalStatusBadge } from "@/components/animals/AnimalStatusBadge";
import { PawIcon } from "@/components/ui/icons";
import { formatDateTime, formatLocation } from "@/lib/admin-labels";
import type { AdminAnimalDetails } from "@/types/admin";
import { AnimalRemovalBadge, ModerationStatusBadge, ReportStatusBadge, UserStatusBadge } from "./AdminBadges";

type AdminAnimalDetailsViewProps = {
  animal: AdminAnimalDetails;
  actions?: ReactNode;
};

export function AdminAnimalDetailsView({ animal, actions }: AdminAnimalDetailsViewProps) {
  return (
    <div className="space-y-5">
      {animal.deletedAt ? (
        <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-100">
          Anúncio removido logicamente em {formatDateTime(animal.deletedAt)}
          {animal.deletedBy ? ` por ${animal.deletedBy.name}` : ""}. Ele não aparece mais publicamente,
          mas o histórico administrativo e as denúncias foram preservados.
        </div>
      ) : null}

      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-brand-950">{animal.name}</h2>
              <AnimalStatusBadge status={animal.status} />
              <ModerationStatusBadge status={animal.moderationStatus} />
              <AnimalRemovalBadge deletedAt={animal.deletedAt} />
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {animal.species}
              {animal.breed ? ` · ${animal.breed}` : ""} · {animal.sex} · {animal.size}
            </p>
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <div className="space-y-4">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-50">
              {animal.imageUrl ? (
                <img
                  src={animal.imageUrl}
                  alt={`Foto de ${animal.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-brand-500">
                  <PawIcon className="h-10 w-10" />
                  <span className="text-sm font-semibold">Sem foto cadastrada</span>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <h3 className="text-sm font-bold text-slate-700">Descrição</h3>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{animal.description}</p>
            </div>
          </div>

          <div className="space-y-4">
            <dl className="grid gap-x-4 gap-y-3 rounded-2xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
              <InfoItem label="Espécie" value={animal.species} />
              <InfoItem label="Raça" value={animal.breed || "Não informada"} />
              <InfoItem label="Sexo" value={animal.sex} />
              <InfoItem label="Porte" value={animal.size} />
              <InfoItem label="Localização" value={formatLocation(animal.city, animal.state)} />
              <InfoItem label="WhatsApp" value={animal.whatsapp || "Não informado"} />
              <InfoItem label="Criado em" value={formatDateTime(animal.createdAt)} />
              <InfoItem label="Atualizado em" value={formatDateTime(animal.updatedAt)} />
            </dl>

            <div className="rounded-2xl bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-700">Responsável pelo anúncio</h3>
                <Link
                  href={`/admin/users/${animal.userId}`}
                  className="text-xs font-bold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  Ver usuário
                </Link>
              </div>
              {animal.responsible ? (
                <div className="mt-2 space-y-1.5 text-sm">
                  <p className="font-bold text-slate-800">{animal.responsible.name}</p>
                  <p className="break-all text-slate-500">{animal.responsible.email}</p>
                  <UserStatusBadge status={animal.responsible.status} />
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">Conta do responsável indisponível.</p>
              )}
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <h3 className="text-sm font-bold text-slate-700">Moderação</h3>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <ModerationStatusBadge status={animal.moderationStatus} />
                <span className="text-xs text-slate-500">
                  {animal.reportsCount} {animal.reportsCount === 1 ? "denúncia vinculada" : "denúncias vinculadas"}
                </span>
              </div>

              {animal.rejectionReason ? (
                <div className="mt-3 rounded-2xl bg-red-50 px-4 py-3 ring-1 ring-red-100">
                  <p className="text-xs font-bold uppercase tracking-wide text-red-700">
                    Justificativa de rejeição
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-red-800">{animal.rejectionReason}</p>
                </div>
              ) : animal.moderationStatus === "REJECTED" ? (
                <p className="mt-3 text-xs text-slate-500">
                  Nenhuma justificativa registrada para este anúncio.
                </p>
              ) : null}

              {animal.latestRejection ? (
                <p className="mt-3 text-xs text-slate-500">
                  Última rejeição na auditoria: {animal.latestRejection.admin.name} em{" "}
                  {formatDateTime(animal.latestRejection.createdAt)} — “{animal.latestRejection.description}”
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-brand-950">Denúncias vinculadas</h2>
          <span className="text-xs font-semibold text-slate-500">
            {animal.reports.length} {animal.reports.length === 1 ? "registro" : "registros"} recentes
          </span>
        </div>

        {animal.reports.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Nenhuma denúncia registrada para este anúncio.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {animal.reports.map((report) => (
              <li key={report.id} className="rounded-2xl border border-slate-100 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">{report.reason}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Denunciante: {report.reporter.name} ({report.reporter.email}) ·{" "}
                      {formatDateTime(report.createdAt)}
                    </p>
                    {report.resolvedAt ? (
                      <p className="mt-1 text-xs text-slate-400">
                        Finalizada em {formatDateTime(report.resolvedAt)}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <ReportStatusBadge status={report.status} />
                    <Link
                      href={`/admin/reports/${report.id}`}
                      className="text-xs font-bold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                    >
                      Ver denúncia
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-0.5 break-words font-semibold text-slate-700">{value}</dd>
    </div>
  );
}
