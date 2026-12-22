"use client";

import { useEffect, useState } from "react";
import {
  AdminDateField,
  AdminFilterBar,
  AdminSearchField,
  AdminSelectField,
} from "@/components/admin/AdminFilters";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPagination } from "@/components/admin/AdminPagination";
import { AdminTable, type AdminTableColumn } from "@/components/admin/AdminTable";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminTableSkeleton,
} from "@/components/admin/AdminStates";
import { Button } from "@/components/ui/Button";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import {
  formatDateTime,
  getActivityActionLabel,
  getEntityTypeLabel,
} from "@/lib/admin-labels";
import { listAdminActivities } from "@/services/admin/activities";
import { listAdminUsers } from "@/services/admin/users";
import type { AdminActivity, AdminUser } from "@/types/admin";

const PAGE_SIZE = 10;

export default function AdminActivityPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [adminId, setAdminId] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actionSearch, setActionSearch] = useState("");
  const [debouncedAction, setDebouncedAction] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    listAdminUsers({ role: "ADMIN", limit: 100 })
      .then((result) => {
        if (active) setAdmins(result.items);
      })
      .catch(() => {
        // O filtro por administrador continua exibindo a opção padrão se a lista falhar.
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const trimmed = actionSearch.trim();
    if (trimmed === debouncedAction) return;

    const timeout = setTimeout(() => {
      setDebouncedAction(trimmed);
      setPage(1);
    }, 300);

    return () => clearTimeout(timeout);
  }, [actionSearch, debouncedAction]);

  const { data, isLoading, error, reload } = useAdminQuery(
    () =>
      listAdminActivities({
        page,
        limit: PAGE_SIZE,
        adminId: adminId || undefined,
        entityType: entityType || undefined,
        action: debouncedAction || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    [page, adminId, entityType, debouncedAction, dateFrom, dateTo],
  );

  const hasActiveFilters =
    adminId !== "" ||
    entityType !== "" ||
    actionSearch.trim() !== "" ||
    dateFrom !== "" ||
    dateTo !== "";

  function clearFilters() {
    setAdminId("");
    setEntityType("");
    setActionSearch("");
    setDebouncedAction("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  const columns: AdminTableColumn<AdminActivity>[] = [
    {
      key: "createdAt",
      header: "Data e hora",
      render: (item) => <span className="whitespace-nowrap">{formatDateTime(item.createdAt)}</span>,
    },
    {
      key: "admin",
      header: "Administrador",
      render: (item) => (
        <div className="min-w-0">
          <p className="font-bold text-brand-950">{item.admin.name}</p>
          <p className="break-all text-xs text-slate-500">{item.admin.email}</p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Ação",
      render: (item) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-700">{getActivityActionLabel(item.action)}</p>
          <p className="break-all font-mono text-[11px] text-slate-400">{item.action}</p>
        </div>
      ),
    },
    {
      key: "entity",
      header: "Entidade",
      render: (item) => (
        <div className="min-w-0">
          <p className="font-semibold text-slate-700">{getEntityTypeLabel(item.entityType)}</p>
          <p className="break-all font-mono text-[11px] text-slate-400">{item.entityId}</p>
        </div>
      ),
    },
    {
      key: "description",
      header: "Descrição",
      render: (item) => (
        <p className="max-w-xs whitespace-pre-line break-words text-slate-600">
          {item.description || "—"}
        </p>
      ),
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Histórico de atividades"
        description="Registro somente leitura das ações administrativas realizadas na plataforma."
        breadcrumbs={[
          { label: "Administração", href: "/admin" },
          { label: "Histórico de atividades" },
        ]}
      />

      <AdminFilterBar hasActiveFilters={hasActiveFilters} onClearFilters={clearFilters}>
        <AdminSelectField
          id="admin-activity-admin"
          label="Administrador"
          value={adminId}
          onChange={(value) => {
            setAdminId(value);
            setPage(1);
          }}
        >
          <option value="">Todos os administradores</option>
          {admins.map((admin) => (
            <option key={admin.id} value={admin.id}>
              {admin.name}
            </option>
          ))}
        </AdminSelectField>
        <AdminSelectField
          id="admin-activity-entity"
          label="Entidade"
          value={entityType}
          onChange={(value) => {
            setEntityType(value);
            setPage(1);
          }}
        >
          <option value="">Todas as entidades</option>
          <option value="USER">Usuário</option>
          <option value="ANIMAL">Anúncio</option>
          <option value="REPORT">Denúncia</option>
        </AdminSelectField>
        <AdminSearchField
          id="admin-activity-action"
          label="Ação"
          value={actionSearch}
          onChange={setActionSearch}
          placeholder="Ex.: REJECT_ANIMAL"
        />
        <AdminDateField
          id="admin-activity-date-from"
          label="A partir de"
          value={dateFrom}
          onChange={(value) => {
            setDateFrom(value);
            setPage(1);
          }}
        />
        <AdminDateField
          id="admin-activity-date-to"
          label="Até"
          value={dateTo}
          onChange={(value) => {
            setDateTo(value);
            setPage(1);
          }}
        />
      </AdminFilterBar>

      {isLoading ? (
        <AdminTableSkeleton label="Carregando histórico de atividades..." />
      ) : error ? (
        <AdminErrorState
          error={error}
          onRetry={reload}
          title="Não foi possível carregar o histórico de atividades."
        />
      ) : data && data.items.length === 0 ? (
        hasActiveFilters ? (
          <AdminEmptyState
            title="Nenhuma atividade encontrada"
            message="Nenhuma atividade administrativa corresponde aos filtros aplicados."
            action={
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <AdminEmptyState
            title="Nenhuma atividade registrada"
            message="As ações administrativas realizadas aparecerão aqui em ordem cronológica."
          />
        )
      ) : data ? (
        <>
          <AdminTable
            items={data.items}
            columns={columns}
            getRowKey={(item) => item.id}
            caption="Histórico de atividades administrativas"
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
