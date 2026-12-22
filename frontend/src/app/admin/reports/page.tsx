"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AdminDateField,
  AdminFilterBar,
  AdminSearchField,
  AdminSelectField,
} from "@/components/admin/AdminFilters";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { AdminTable, type AdminTableColumn } from "@/components/admin/AdminTable";
import { AnimalRemovalBadge, ReportStatusBadge } from "@/components/admin/AdminBadges";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStates";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PawIcon } from "@/components/ui/icons";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { formatDateTime } from "@/lib/admin-labels";
import { listAdminReports } from "@/services/admin/reports";
import type { AdminReport, ReportStatus } from "@/types/admin";

const PAGE_SIZE = 10;

export default function AdminReportsPage() {
  const [reasonSearch, setReasonSearch] = useState("");
  const [debouncedReason, setDebouncedReason] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const trimmed = reasonSearch.trim();
    if (trimmed === debouncedReason) return;

    const timeout = setTimeout(() => {
      setDebouncedReason(trimmed);
      setPage(1);
    }, 300);

    return () => clearTimeout(timeout);
  }, [reasonSearch, debouncedReason]);

  const { data, isLoading, error, reload } = useAdminQuery(
    () =>
      listAdminReports({
        page,
        limit: PAGE_SIZE,
        reason: debouncedReason || undefined,
        status: status ? (status as ReportStatus) : undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [page, debouncedReason, status, dateFrom, dateTo],
  );

  const hasActiveFilters =
    reasonSearch.trim() !== "" || status !== "" || dateFrom !== "" || dateTo !== "";

  function clearFilters() {
    setReasonSearch("");
    setDebouncedReason("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  const columns: AdminTableColumn<AdminReport>[] = [
    {
      key: "report",
      header: "Denúncia",
      render: (item) => (
        <div className="min-w-0 max-w-xs">
          <p className="font-bold text-brand-950">{item.reason}</p>
          {item.description ? (
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500" title={item.description}>
              {item.description}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400">Sem descrição</p>
          )}
        </div>
      ),
    },
    {
      key: "animal",
      header: "Anúncio",
      render: (item) => (
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-brand-50">
            {item.animal.imageUrl ? (
              <img
                src={item.animal.imageUrl}
                alt={`Foto de ${item.animal.name}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-brand-500">
                <PawIcon className="h-5 w-5" />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-brand-950">{item.animal.name}</p>
            <p className="text-xs text-slate-500">
              {item.animal.species} · {item.animal.user.name}
            </p>
            {item.animal.deletedAt ? (
              <div className="mt-1">
                <AnimalRemovalBadge deletedAt={item.animal.deletedAt} />
              </div>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      key: "reporter",
      header: "Denunciante",
      render: (item) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-700">{item.reporter.name}</p>
          <p className="break-all text-xs text-slate-500">{item.reporter.email}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => <ReportStatusBadge status={item.status} />,
    },
    {
      key: "createdAt",
      header: "Registrada em",
      render: (item) => <span className="whitespace-nowrap">{formatDateTime(item.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Ações",
      render: (item) => (
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <Link
            href={`/admin/reports/${item.id}`}
            aria-label={`Ver detalhes da denúncia de ${item.animal.name}`}
            className={buttonClasses({
              variant: "outline",
              size: "sm",
              className: "px-3 py-1.5 text-xs",
            })}
          >
            Detalhes
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Denúncias"
        description="Acompanhe denúncias recebidas e registre a análise e a decisão administrativa."
        breadcrumbs={[{ label: "Administração", href: "/admin" }, { label: "Denúncias" }]}
      />

      <AdminFilterBar hasActiveFilters={hasActiveFilters} onClearFilters={clearFilters}>
        <AdminSearchField
          id="admin-reports-reason"
          label="Motivo da denúncia"
          value={reasonSearch}
          onChange={setReasonSearch}
          placeholder="Ex.: maus-tratos..."
        />
        <AdminSelectField
          id="admin-reports-status"
          label="Status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <option value="">Todos os status</option>
          <option value="PENDING">Pendente</option>
          <option value="IN_REVIEW">Em análise</option>
          <option value="RESOLVED">Resolvida</option>
          <option value="REJECTED">Rejeitada</option>
        </AdminSelectField>
        <AdminDateField
          id="admin-reports-date-from"
          label="Registrada a partir de"
          value={dateFrom}
          onChange={(value) => {
            setDateFrom(value);
            setPage(1);
          }}
        />
        <AdminDateField
          id="admin-reports-date-to"
          label="Registrada até"
          value={dateTo}
          onChange={(value) => {
            setDateTo(value);
            setPage(1);
          }}
        />
      </AdminFilterBar>

      {isLoading ? (
        <AdminTableSkeleton label="Carregando denúncias..." />
      ) : error ? (
        <AdminErrorState
          error={error}
          onRetry={reload}
          title="Não foi possível carregar as denúncias."
        />
      ) : data && data.items.length === 0 ? (
        hasActiveFilters ? (
          <AdminEmptyState
            title="Nenhuma denúncia encontrada"
            message="Nenhuma denúncia corresponde aos filtros aplicados."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <AdminEmptyState
            title="Nenhuma denúncia registrada"
            message="Quando usuários denunciarem anúncios, as denúncias aparecerão aqui."
          />
        )
      ) : data ? (
        <>
          <AdminTable
            items={data.items}
            columns={columns}
            getRowKey={(item) => item.id}
            caption="Lista de denúncias registradas"
          />
          <AdminPagination
            pagination={data.pagination}
            onPageChange={setPage}
            isDisabled={isLoading}
          />
        </>
      ) : null}
    </div>
  );
}
