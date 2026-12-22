"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AdminSelectField,
  AdminSearchField,
  AdminFilterBar,
} from "@/components/admin/AdminFilters";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { AdminTable, type AdminTableColumn } from "@/components/admin/AdminTable";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminFeedback,
  AdminTableSkeleton,
} from "@/components/admin/AdminStates";
import { UserRoleBadge, UserStatusBadge } from "@/components/admin/AdminBadges";
import { AdminUserStatusButton } from "@/components/admin/AdminUserStatusButton";
import { Button, buttonClasses } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { formatDate } from "@/lib/admin-labels";
import { listAdminUsers } from "@/services/admin/users";
import type { AdminUser, UserRole, UserStatus } from "@/types/admin";

const PAGE_SIZE = 10;

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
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

  const { data, isLoading, error, reload, setData } = useAdminQuery(
    () =>
      listAdminUsers({
        page,
        limit: PAGE_SIZE,
        q: debouncedSearch || undefined,
        role: role ? (role as UserRole) : undefined,
        status: status ? (status as UserStatus) : undefined,
      }),
    [page, debouncedSearch, role, status],
  );

  const hasActiveFilters = search.trim() !== "" || role !== "" || status !== "";

  function clearFilters() {
    setSearch("");
    setDebouncedSearch("");
    setRole("");
    setStatus("");
    setPage(1);
  }

  function handleUpdated(updated: AdminUser) {
    setData((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item) => (item.id === updated.id ? updated : item)),
          }
        : current,
    );
  }

  const columns: AdminTableColumn<AdminUser>[] = [
    {
      key: "user",
      header: "Usuário",
      render: (item) => (
        <div className="min-w-0">
          <p className="font-bold text-brand-950">{item.name}</p>
          <p className="break-all text-xs text-slate-500">{item.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Papel",
      render: (item) => <UserRoleBadge role={item.role} />,
    },
    {
      key: "status",
      header: "Status",
      render: (item) => <UserStatusBadge status={item.status} />,
    },
    {
      key: "animals",
      header: "Anúncios",
      render: (item) => <span className="font-semibold text-slate-700">{item.animalsCount}</span>,
    },
    {
      key: "createdAt",
      header: "Cadastro",
      render: (item) => <span className="whitespace-nowrap">{formatDate(item.createdAt)}</span>,
    },
    {
      key: "actions",
      header: "Ações",
      render: (item) => (
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <Link
            href={`/admin/users/${item.id}`}
            aria-label={`Ver detalhes de ${item.name}`}
            className={buttonClasses({ variant: "outline", size: "sm", className: "px-3 py-1.5 text-xs" })}
          >
            Detalhes
          </Link>
          <AdminUserStatusButton
            user={item}
            currentUserId={currentUser?.id}
            onUpdated={handleUpdated}
            onFeedback={setFeedback}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Usuários"
        description="Gerencie contas cadastradas, papéis e bloqueios de acesso."
        breadcrumbs={[{ label: "Administração", href: "/admin" }, { label: "Usuários" }]}
      />

      {feedback ? (
        <div className="mb-4">
          <AdminFeedback message={feedback} />
        </div>
      ) : null}

      <AdminFilterBar hasActiveFilters={hasActiveFilters} onClearFilters={clearFilters}>
        <AdminSearchField
          id="admin-users-search"
          label="Pesquisar usuários"
          value={search}
          onChange={setSearch}
          placeholder="Nome ou e-mail..."
        />
        <AdminSelectField
          id="admin-users-role"
          label="Papel"
          value={role}
          onChange={(value) => {
            setRole(value);
            setPage(1);
          }}
        >
          <option value="">Todos os papéis</option>
          <option value="USER">Usuário</option>
          <option value="ADMIN">Administrador</option>
        </AdminSelectField>
        <AdminSelectField
          id="admin-users-status"
          label="Status"
          value={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        >
          <option value="">Todos os status</option>
          <option value="ACTIVE">Ativo</option>
          <option value="BLOCKED">Bloqueado</option>
        </AdminSelectField>
      </AdminFilterBar>

      {isLoading ? (
        <AdminTableSkeleton label="Carregando usuários..." />
      ) : error ? (
        <AdminErrorState error={error} onRetry={reload} title="Não foi possível carregar os usuários." />
      ) : data && data.items.length === 0 ? (
        hasActiveFilters ? (
          <AdminEmptyState
            title="Nenhum usuário encontrado"
            message="Nenhum usuário corresponde à busca e aos filtros aplicados."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <AdminEmptyState
            title="Nenhum usuário cadastrado ainda"
            message="Quando novos usuários se cadastrarem, eles aparecerão aqui."
          />
        )
      ) : data ? (
        <>
          <AdminTable
            items={data.items}
            columns={columns}
            getRowKey={(item) => item.id}
            caption="Lista de usuários cadastrados"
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
