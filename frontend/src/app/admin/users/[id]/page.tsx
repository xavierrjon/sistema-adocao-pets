"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimalStatusBadge } from "@/components/animals/AnimalStatusBadge";
import { ModerationStatusBadge, UserRoleBadge, UserStatusBadge } from "@/components/admin/AdminBadges";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  AdminDetailSkeleton,
  AdminEmptyState,
  AdminErrorState,
  AdminFeedback,
} from "@/components/admin/AdminStates";
import { AdminUserStatusButton } from "@/components/admin/AdminUserStatusButton";
import { buttonClasses } from "@/components/ui/Button";
import { PawIcon } from "@/components/ui/icons";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { formatDate, formatDateTime, formatLocation } from "@/lib/admin-labels";
import { getAdminUser } from "@/services/admin/users";
import type { AdminUser, AdminUserAnimal } from "@/types/admin";

export default function AdminUserDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user: currentUser } = useAuth();
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, error, reload, setData } = useAdminQuery(
    () => getAdminUser(id),
    [id],
  );

  function handleUpdated(updated: AdminUser) {
    setData((current) => (current ? { ...current, ...updated } : current));
  }

  return (
    <div>
      <AdminPageHeader
        title={data?.name ?? "Detalhes do usuário"}
        description={data?.email ?? "Informações da conta e anúncios cadastrados."}
        breadcrumbs={[
          { label: "Administração", href: "/admin" },
          { label: "Usuários", href: "/admin/users" },
          { label: data?.name ?? "Detalhes" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/users"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              Voltar para usuários
            </Link>
            {data ? (
              <AdminUserStatusButton
                user={data}
                currentUserId={currentUser?.id}
                onUpdated={handleUpdated}
                onFeedback={setFeedback}
              />
            ) : null}
          </div>
        }
      />

      {feedback ? (
        <div className="mb-4">
          <AdminFeedback message={feedback} />
        </div>
      ) : null}

      {isLoading ? (
        <AdminDetailSkeleton label="Carregando detalhes do usuário..." />
      ) : error ? (
        error.status === 404 ? (
          <AdminEmptyState
            title="Usuário não encontrado"
            message="O usuário informado não existe ou foi removido."
            action={
              <Link href="/admin/users" className={buttonClasses({ variant: "outline", size: "sm" })}>
                Voltar para usuários
              </Link>
            }
          />
        ) : (
          <AdminErrorState
            error={error}
            onRetry={reload}
            title="Não foi possível carregar o usuário."
          />
        )
      ) : data ? (
        <div className="space-y-5">
          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
            <h2 className="text-lg font-extrabold text-brand-950">Dados da conta</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoItem label="Nome" value={data.name} />
              <InfoItem label="E-mail" value={data.email} />
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Papel</dt>
                <dd className="mt-1">
                  <UserRoleBadge role={data.role} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-400">Status</dt>
                <dd className="mt-1">
                  <UserStatusBadge status={data.status} />
                </dd>
              </div>
              <InfoItem label="Cadastro" value={formatDateTime(data.createdAt)} />
              <InfoItem label="Última atualização" value={formatDateTime(data.updatedAt)} />
              <InfoItem label="Total de anúncios" value={String(data.animalsCount)} />
              <InfoItem
                label="Anúncios removidos por este usuário"
                value={String(data.deletedAnimalsCount)}
              />
            </dl>
          </section>

          <section className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-brand-950">Anúncios do usuário</h2>
              <span className="text-xs font-semibold text-slate-500">
                {data.animals.length} {data.animals.length === 1 ? "anúncio" : "anúncios"}
              </span>
            </div>

            {data.animals.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                Este usuário ainda não possui anúncios cadastrados.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.animals.map((animal) => (
                  <UserAnimalItem key={animal.id} animal={animal} />
                ))}
              </ul>
            )}
          </section>
        </div>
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

function UserAnimalItem({ animal }: { animal: AdminUserAnimal }) {
  return (
    <li className="rounded-2xl border border-slate-100 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-brand-50">
            {animal.imageUrl ? (
              <img
                src={animal.imageUrl}
                alt={`Foto de ${animal.name}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-brand-500">
                <PawIcon className="h-7 w-7" />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-brand-950">{animal.name}</p>
            <p className="text-xs text-slate-500">
              {animal.species} · {formatLocation(animal.city, animal.state)}
            </p>
            <p className="mt-1 text-xs text-slate-400">Criado em {formatDate(animal.createdAt)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <AnimalStatusBadge status={animal.status} />
              <ModerationStatusBadge status={animal.moderationStatus} />
              {animal.deletedAt ? (
                <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                  Removido em {formatDate(animal.deletedAt)}
                </span>
              ) : null}
            </div>
            {animal.rejectionReason ? (
              <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800">
                <span className="font-bold">Justificativa de rejeição:</span> {animal.rejectionReason}
              </p>
            ) : null}
          </div>
        </div>

        <Link
          href={`/admin/animals/${animal.id}`}
          aria-label={`Ver anúncio de ${animal.name}`}
          className={buttonClasses({
            variant: "outline",
            size: "sm",
            className: "shrink-0 px-3 py-1.5 text-xs",
          })}
        >
          Ver anúncio
        </Link>
      </div>
    </li>
  );
}
