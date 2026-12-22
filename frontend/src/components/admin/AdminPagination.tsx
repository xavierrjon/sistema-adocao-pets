"use client";

import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import type { PaginationMeta } from "@/types/admin";

type AdminPaginationProps = {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  isDisabled?: boolean;
};

export function AdminPagination({ pagination, onPageChange, isDisabled = false }: AdminPaginationProps) {
  if (pagination.total === 0) return null;

  const from = (pagination.page - 1) * pagination.limit + 1;
  const to = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <nav
      aria-label="Paginação"
      className="mt-4 flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 shadow-sm ring-1 ring-slate-100 sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        Mostrando <span className="font-bold text-slate-800">{from}</span>–
        <span className="font-bold text-slate-800">{to}</span> de{" "}
        <span className="font-bold text-slate-800">{pagination.total}</span> · Página{" "}
        <span className="font-bold text-slate-800">{pagination.page}</span> de{" "}
        <span className="font-bold text-slate-800">{pagination.totalPages}</span>
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={isDisabled || !pagination.hasPreviousPage}
          aria-label="Página anterior"
        >
          <ChevronLeftIcon className="h-4 w-4" />
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={isDisabled || !pagination.hasNextPage}
          aria-label="Próxima página"
        >
          Próxima
          <ChevronRightIcon className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
