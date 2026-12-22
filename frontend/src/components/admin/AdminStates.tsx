import Link from "next/link";
import type { ReactNode } from "react";
import { Button, buttonClasses } from "@/components/ui/Button";
import { AlertTriangleIcon, PawIcon } from "@/components/ui/icons";
import { getAdminErrorMessage, isAdminForbidden, isAdminUnauthorized } from "@/lib/admin-errors";
import { ApiError } from "@/services/api";

export function AdminTableSkeleton({ rows = 5, label = "Carregando dados..." }: { rows?: number; label?: string }) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div aria-hidden="true" className="space-y-4">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center gap-4">
            <div className="h-10 w-10 shrink-0 animate-pulse rounded-2xl bg-slate-100" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="h-4 w-2/5 animate-pulse rounded-full bg-slate-100" />
              <div className="h-3 w-3/5 animate-pulse rounded-full bg-slate-100" />
            </div>
            <div className="hidden h-7 w-24 animate-pulse rounded-full bg-slate-100 sm:block" />
          </div>
        ))}
      </div>
      <p role="status" className="sr-only">
        {label}
      </p>
    </div>
  );
}

export function AdminCardsSkeleton({ count = 4, label = "Carregando dados..." }: { count?: number; label?: string }) {
  return (
    <div>
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <div className="h-4 w-1/3 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-3 h-8 w-1/2 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-4 h-3 w-2/3 animate-pulse rounded-full bg-slate-100" />
          </div>
        ))}
      </div>
      <p role="status" className="sr-only">
        {label}
      </p>
    </div>
  );
}

export function AdminDetailSkeleton({ label = "Carregando detalhes..." }: { label?: string }) {
  return (
    <div className="space-y-5">
      <div aria-hidden="true" className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
        <div className="h-6 w-1/3 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-3 h-4 w-2/3 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-slate-50" />
          ))}
        </div>
      </div>
      <p role="status" className="sr-only">
        {label}
      </p>
    </div>
  );
}

type AdminErrorStateProps = {
  error: unknown;
  onRetry?: () => void;
  title?: string;
};

export function AdminErrorState({
  error,
  onRetry,
  title = "Não foi possível carregar os dados.",
}: AdminErrorStateProps) {
  const message = getAdminErrorMessage(error);
  const unauthorized = isAdminUnauthorized(error);
  const forbidden = isAdminForbidden(error);

  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-100">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangleIcon className="h-7 w-7" />
      </span>
      <div className="max-w-md space-y-1">
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
        <p role="alert" className="text-sm text-slate-600">
          {message}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {unauthorized ? (
          <Link href="/login?next=%2Fadmin" className={buttonClasses({ size: "sm" })}>
            Entrar novamente
          </Link>
        ) : null}
        {forbidden ? (
          <Link href="/" className={buttonClasses({ variant: "outline", size: "sm" })}>
            Voltar ao site
          </Link>
        ) : null}
        {onRetry && !unauthorized && !forbidden ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Tentar novamente
          </Button>
        ) : null}
      </div>
    </div>
  );
}

type AdminEmptyStateProps = {
  title: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
};

export function AdminEmptyState({ title, message, icon, action }: AdminEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-white px-6 py-14 text-center shadow-sm ring-1 ring-slate-100">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        {icon ?? <PawIcon className="h-7 w-7" />}
      </span>
      <div className="max-w-md space-y-1">
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">{message}</p>
      </div>
      {action ? <div className="flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function AdminFeedback({
  message,
  tone = "success",
}: {
  message: string | null;
  tone?: "success" | "error";
}) {
  if (!message) return null;

  const classes =
    tone === "success"
      ? "bg-green-50 text-green-800 ring-green-100"
      : "bg-red-50 text-red-700 ring-red-100";

  return (
    <p
      role={tone === "success" ? "status" : "alert"}
      className={`rounded-2xl px-4 py-3 text-sm font-semibold ring-1 ${classes}`}
    >
      {message}
    </p>
  );
}

export function getErrorStatus(error: unknown): number | null {
  return error instanceof ApiError ? error.status : null;
}
