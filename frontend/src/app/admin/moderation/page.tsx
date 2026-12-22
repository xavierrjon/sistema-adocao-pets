"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimalStatusBadge } from "@/components/animals/AnimalStatusBadge";
import { AdminFilterBar, AdminSearchField } from "@/components/admin/AdminFilters";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { AdminTable, type AdminTableColumn } from "@/components/admin/AdminTable";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStates";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PawIcon } from "@/components/ui/icons";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { formatDate } from "@/lib/admin-labels";
import { listPendingModeration } from "@/services/admin/animals";
import type { AdminAnimal } from "@/types/admin";

const PAGE_SIZE = 10;

export default function AdminModerationPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const trimmed = search.trim();
    if (trimmed === debouncedSearch) return;

    const timeout = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);

    return () => clearTimeout(timeout);
  }, [search, debouncedSearch]);

  const { data, isLoading, error, reload } = useAdminQuery(
    () =>
      listPendingModeration({
        page,
        limit: PAGE_SIZE,
        q: debouncedSearch || undefined,
      }),
    [page, debouncedSearch],
  );

  const hasActiveFilters = search.trim() !== "";

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
  }

  const columns: AdminTableColumn<AdminAnimal>[] = [
    {
      key: "animal",
      header: "Anúncio",
      render: (item) => (
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl bg-brand-50">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={`Foto de ${item.name}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-brand-500">
                <PawIcon className="h-5 w-5" />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-brand-950">{item.name}</p>
            <p className="text-xs text-slate-500">
              {item.species}
              {item.breed ? ` · ${item.breed}` : ""}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "responsible",
      header: "Responsável",
      render: (item) =>
        item.responsible ? (
          <div className="min-w-0">
            <Link
              href={`/admin/users/${item.userId}`}
              className="font-semibold text-brand-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {item.responsible.name}
            </Link>
            <p className="break-all text-xs text-slate-500">{item.responsible.email}</p>
          </div>
        ) : (
          <span className="text-slate-500">Conta indisponível</span>
        ),
    },
    {
      key: "status",
      header: "Adoção",
      render: (item) => <AnimalStatusBadge status={item.status} />,
    },
    {
      key: "reports",
      header: "Denúncias",
      render: (item) => <span className="font-semibold text-slate-700">{item.reportsCount}</span>,
    },
    {
      key: "createdAt",
      header: "Enviado em",
      render: (item) => <span className="whitespace-nowrap">{formatDate(item.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Ações",
      render: (item) => (
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <Link
            href={`/admin/moderation/${item.id}`}
            aria-label={`Analisar anúncio de ${item.name}`}
            className={buttonClasses({
              size: "sm",
              className: "px-3 py-1.5 text-xs",
            })}
          >
            Analisar
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Moderação"
        description="Anúncios aguardando análise. Aprove ou rejeite com justificativa."
        breadcrumbs={[{ label: "Administração", href: "/admin" }, { label: "Moderação" }]}
      />

      <AdminFilterBar hasActiveFilters={hasActiveFilters} onClearFilters={clearFilters}>
        <AdminSearchField
          id="admin-moderation-search"
          label="Pesquisar na fila"
          value={search}
          onChange={setSearch}
          placeholder="Nome, raça, descrição ou responsável..."
        />
      </AdminFilterBar>

      {isLoading ? (
        <AdminTableSkeleton label="Carregando fila de moderação..." />
      ) : error ? (
        <AdminErrorState
          error={error}
          onRetry={reload}
          title="Não foi possível carregar a fila de moderação."
        />
      ) : data && data.items.length === 0 ? (
        hasActiveFilters ? (
          <AdminEmptyState
            title="Nenhum anúncio encontrado"
            message="Nenhum anúncio pendente corresponde à busca aplicada."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <AdminEmptyState
            title="Fila de moderação vazia"
            message="Não há anúncios pendentes de análise no momento."
          />
        )
      ) : data ? (
        <>
          <AdminTable
            items={data.items}
            columns={columns}
            getRowKey={(item) => item.id}
            caption="Anúncios pendentes de moderação"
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
