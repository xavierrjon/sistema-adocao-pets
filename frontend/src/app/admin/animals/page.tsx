"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimalStatusBadge } from "@/components/animals/AnimalStatusBadge";
import {
  AdminSelectField,
  AdminSearchField,
  AdminFilterBar,
} from "@/components/admin/AdminFilters";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { AdminTable, type AdminTableColumn } from "@/components/admin/AdminTable";
import { AnimalRemovalBadge, ModerationStatusBadge } from "@/components/admin/AdminBadges";
import { AdminAnimalRemoveButton } from "@/components/admin/AdminAnimalRemoveButton";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminFeedback,
  AdminTableSkeleton,
} from "@/components/admin/AdminStates";
import { Button, buttonClasses } from "@/components/ui/Button";
import { PawIcon } from "@/components/ui/icons";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { formatDate, formatLocation } from "@/lib/admin-labels";
import { listAdminAnimals } from "@/services/admin/animals";
import type { AdminAnimal, AdminAnimalStatus, ModerationStatus } from "@/types/admin";

const PAGE_SIZE = 10;

export default function AdminAnimalsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [species, setSpecies] = useState("");
  const [status, setStatus] = useState("");
  const [moderationStatus, setModerationStatus] = useState("");
  const [includeRemoved, setIncludeRemoved] = useState(false);
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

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
      listAdminAnimals({
        page,
        limit: PAGE_SIZE,
        q: debouncedSearch || undefined,
        species: species || undefined,
        status: status ? (status as AdminAnimalStatus) : undefined,
        moderationStatus: moderationStatus
          ? (moderationStatus as ModerationStatus)
          : undefined,
        includeRemoved: includeRemoved ? true : undefined,
      }),
    [page, debouncedSearch, species, status, moderationStatus, includeRemoved],
  );

  const hasActiveFilters =
    search.trim() !== "" ||
    species !== "" ||
    status !== "" ||
    moderationStatus !== "" ||
    includeRemoved;

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setSpecies("");
    setStatus("");
    setModerationStatus("");
    setIncludeRemoved(false);
    setPage(1);
  }

  function handleRemoved() {
    if (data && data.items.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      reload();
    }
  }

  const columns: AdminTableColumn<AdminAnimal>[] = [
    {
      key: "animal",
      header: "Animal",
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
      key: "location",
      header: "Localização",
      render: (item) => <span>{formatLocation(item.city, item.state)}</span>,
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
      key: "moderation",
      header: "Moderação",
      render: (item) => (
        <div className="space-y-1">
          <ModerationStatusBadge status={item.moderationStatus} />
          {item.rejectionReason ? (
            <p className="max-w-48 text-xs text-red-700" title={item.rejectionReason}>
              Justificativa registrada
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "removal",
      header: "Situação",
      render: (item) => (
        <div className="space-y-1">
          <AnimalRemovalBadge deletedAt={item.deletedAt} />
          {item.deletedAt ? (
            <p className="whitespace-nowrap text-xs text-slate-500">
              em {formatDate(item.deletedAt)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Criado em",
      render: (item) => <span className="whitespace-nowrap">{formatDate(item.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Ações",
      render: (item) => (
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <Link
            href={`/admin/animals/${item.id}`}
            aria-label={`Ver detalhes de ${item.name}`}
            className={buttonClasses({ variant: "outline", size: "sm", className: "px-3 py-1.5 text-xs" })}
          >
            Detalhes
          </Link>
          <AdminAnimalRemoveButton
            animal={item}
            label="Remover"
            className="px-3 py-1.5 text-xs"
            onRemoved={handleRemoved}
            onFeedback={setFeedback}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Anúncios"
        description="Consulte anúncios, acompanhe moderação e remova anúncios logicamente."
        breadcrumbs={[{ label: "Administração", href: "/admin" }, { label: "Anúncios" }]}
      />

      {feedback ? (
        <div className="mb-4">
          <AdminFeedback message={feedback} />
        </div>
      ) : null}

      <AdminFilterBar hasActiveFilters={hasActiveFilters} onClearFilters={clearFilters}>
        <AdminSearchField
          id="admin-animals-search"
          label="Pesquisar anúncios"
          value={search}
          onChange={setSearch}
          placeholder="Nome, raça, espécie ou descrição..."
        />
        <AdminSelectField
          id="admin-animals-species"
          label="Espécie"
          value={species}
          onChange={(value) => {
            setSpecies(value);
            setPage(1);
          }}
        >
          <option value="">Todas as espécies</option>
          <option value="Cachorro">Cachorro</option>
          <option value="Gato">Gato</option>
          <option value="Ave">Ave</option>
          <option value="Outro">Outro</option>
        </AdminSelectField>
        <AdminSelectField
          id="admin-animals-status"
          label="Status de adoção"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <option value="">Todos os status</option>
          <option value="DISPONIVEL">Disponível</option>
          <option value="EM_PROCESSO">Em processo</option>
          <option value="ADOTADO">Adotado</option>
        </AdminSelectField>
        <AdminSelectField
          id="admin-animals-moderation"
          label="Status de moderação"
          value={moderationStatus}
          onChange={(value) => {
            setModerationStatus(value);
            setPage(1);
          }}
        >
          <option value="">Todas as situações</option>
          <option value="PENDING">Pendente</option>
          <option value="APPROVED">Aprovado</option>
          <option value="REJECTED">Rejeitado</option>
        </AdminSelectField>
        <label className="flex items-center gap-2 self-end rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 sm:col-span-2 lg:col-span-1">
          <input
            type="checkbox"
            checked={includeRemoved}
            onChange={(event) => {
              setIncludeRemoved(event.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 accent-brand-600"
          />
          Incluir removidos
        </label>
      </AdminFilterBar>

      {isLoading ? (
        <AdminTableSkeleton label="Carregando anúncios..." />
      ) : error ? (
        <AdminErrorState error={error} onRetry={reload} title="Não foi possível carregar os anúncios." />
      ) : data && data.items.length === 0 ? (
        hasActiveFilters ? (
          <AdminEmptyState
            title="Nenhum anúncio encontrado"
            message="Nenhum anúncio corresponde à busca e aos filtros aplicados."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <AdminEmptyState
            title="Nenhum anúncio cadastrado ainda"
            message="Quando anúncios forem cadastrados pelos usuários, eles aparecerão aqui."
          />
        )
      ) : data ? (
        <>
          <AdminTable
            items={data.items}
            columns={columns}
            getRowKey={(item) => item.id}
            caption="Lista de anúncios cadastrados"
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
