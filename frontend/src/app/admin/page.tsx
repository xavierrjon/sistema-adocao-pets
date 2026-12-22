"use client";

import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AdminCardsSkeleton, AdminErrorState } from "@/components/admin/AdminStates";
import { buttonClasses } from "@/components/ui/Button";
import {
  FlagIcon,
  HistoryIcon,
  PawIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { getAdminDashboard } from "@/services/admin/dashboard";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import {
  formatDateTime,
  getActivityActionLabel,
  getEntityTypeLabel,
} from "@/lib/admin-labels";
import type { AdminDashboard } from "@/types/admin";

export default function AdminDashboardPage() {
  const { data, isLoading, error, reload } = useAdminQuery(() => getAdminDashboard(), []);

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="Visão geral da plataforma AdoteJá com indicadores e atividades recentes."
        breadcrumbs={[{ label: "Administração", href: "/admin" }, { label: "Dashboard" }]}
        actions={
          <Link href="/admin/moderation" className={buttonClasses({ size: "sm" })}>
            <ShieldIcon className="h-4 w-4" />
            Ver fila de moderação
          </Link>
        }
      />

      {isLoading ? (
        <div className="space-y-5">
          <AdminCardsSkeleton count={6} label="Carregando indicadores..." />
          <AdminCardsSkeleton count={3} label="Carregando indicadores..." />
        </div>
      ) : error ? (
        <AdminErrorState error={error} onRetry={reload} title="Não foi possível carregar o dashboard." />
      ) : data ? (
        <DashboardContent data={data} />
      ) : null}
    </div>
  );
}

function DashboardContent({ data }: { data: AdminDashboard }) {
  return (
    <div className="space-y-8">
      <section aria-labelledby="dashboard-users-heading">
        <SectionTitle id="dashboard-users-heading" title="Usuários" href="/admin/users" linkLabel="Gerenciar usuários" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AdminStatCard
            label="Total de usuários"
            value={data.users.total}
            icon={<UsersIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Usuários ativos"
            value={data.users.active}
            tone="success"
            icon={<UsersIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Usuários bloqueados"
            value={data.users.blocked}
            tone="danger"
            icon={<UsersIcon className="h-5 w-5" />}
          />
        </div>
      </section>

      <section aria-labelledby="dashboard-animals-heading">
        <SectionTitle
          id="dashboard-animals-heading"
          title="Anúncios"
          href="/admin/animals"
          linkLabel="Gerenciar anúncios"
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Total de anúncios"
            value={data.animals.total}
            icon={<PawIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Pendentes de moderação"
            value={data.animals.pendingModeration}
            tone="warning"
            icon={<ShieldIcon className="h-5 w-5" />}
            href="/admin/moderation"
          />
          <AdminStatCard
            label="Anúncios aprovados"
            value={data.animals.approved}
            tone="success"
            icon={<ShieldIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Anúncios rejeitados"
            value={data.animals.rejected}
            tone="danger"
            icon={<ShieldIcon className="h-5 w-5" />}
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <AdminStatCard label="Disponíveis para adoção" value={data.animals.available} tone="success" />
          <AdminStatCard label="Em processo de adoção" value={data.animals.inProcess} tone="warning" />
          <AdminStatCard label="Adotados" value={data.animals.adopted} tone="neutral" />
        </div>
      </section>

      <section aria-labelledby="dashboard-reports-heading">
        <SectionTitle
          id="dashboard-reports-heading"
          title="Denúncias"
          href="/admin/reports"
          linkLabel="Gerenciar denúncias"
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <AdminStatCard
            label="Total de denúncias"
            value={data.reports.total}
            icon={<FlagIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Denúncias pendentes"
            value={data.reports.pending}
            tone="warning"
            icon={<FlagIcon className="h-5 w-5" />}
            href="/admin/reports"
          />
          <AdminStatCard
            label="Denúncias em análise"
            value={data.reports.inReview}
            tone="brand"
            icon={<FlagIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Denúncias resolvidas"
            value={data.reports.resolved}
            tone="success"
            icon={<FlagIcon className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Denúncias rejeitadas"
            value={data.reports.rejected}
            tone="neutral"
            icon={<FlagIcon className="h-5 w-5" />}
          />
        </div>
      </section>

      <section aria-labelledby="dashboard-activities-heading" className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="dashboard-activities-heading" className="text-lg font-extrabold text-brand-950">
              Atividades recentes
            </h2>
            <p className="text-xs text-slate-500">Últimas ações administrativas registradas na plataforma.</p>
          </div>
          <Link
            href="/admin/activity"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <HistoryIcon className="h-4 w-4" />
            Ver histórico completo
          </Link>
        </div>

        {data.recentActivities.length === 0 ? (
          <p className="mt-5 rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            Nenhuma atividade administrativa registrada ainda.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.recentActivities.map((activity) => (
              <li key={activity.id} className="py-3 first:pt-1 last:pb-0">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800">{getActivityActionLabel(activity.action)}</p>
                    <p className="text-xs text-slate-500">
                      {activity.admin.name} ({activity.admin.email}) ·{" "}
                      {getEntityTypeLabel(activity.entityType)} ·{" "}
                      <span className="break-all font-mono">{activity.entityId}</span>
                    </p>
                    {activity.description ? (
                      <p className="mt-1 text-sm text-slate-600">{activity.description}</p>
                    ) : null}
                  </div>
                  <p className="shrink-0 text-xs font-semibold text-slate-400">
                    {formatDateTime(activity.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SectionTitle({
  id,
  title,
  href,
  linkLabel,
}: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id={id} className="text-lg font-extrabold text-brand-950">
        {title}
      </h2>
      <Link
        href={href}
        className="text-sm font-bold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        {linkLabel}
      </Link>
    </div>
  );
}
