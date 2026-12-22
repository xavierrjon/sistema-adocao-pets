"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminAnimalActions } from "@/components/admin/AdminAnimalActions";
import { AdminAnimalDetailsView } from "@/components/admin/AdminAnimalDetailsView";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import {
  AdminDetailSkeleton,
  AdminEmptyState,
  AdminErrorState,
  AdminFeedback,
} from "@/components/admin/AdminStates";
import { buttonClasses } from "@/components/ui/Button";
import { useAdminQuery } from "@/hooks/admin/useAdminQuery";
import { getAdminAnimal } from "@/services/admin/animals";
import type { AdminAnimal } from "@/types/admin";

export default function AdminModerationDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading, error, reload, setData } = useAdminQuery(
    () => getAdminAnimal(id),
    [id],
  );

  function handleUpdated(updated: AdminAnimal) {
    setData((current) => (current ? { ...current, ...updated } : current));
  }

  return (
    <div>
      <AdminPageHeader
        title={data?.name ?? "Análise de anúncio"}
        description="Analise os dados do anúncio e registre a decisão de moderação."
        breadcrumbs={[
          { label: "Administração", href: "/admin" },
          { label: "Moderação", href: "/admin/moderation" },
          { label: data?.name ?? "Análise" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/moderation"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              Voltar para moderação
            </Link>
            {data ? (
              <AdminAnimalActions
                animal={data}
                mode="moderation"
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
        <AdminDetailSkeleton label="Carregando anúncio para análise..." />
      ) : error ? (
        error.status === 404 ? (
          <AdminEmptyState
            title="Anúncio não encontrado"
            message="O anúncio informado não existe ou foi removido."
            action={
              <Link
                href="/admin/moderation"
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Voltar para moderação
              </Link>
            }
          />
        ) : (
          <AdminErrorState
            error={error}
            onRetry={reload}
            title="Não foi possível carregar o anúncio."
          />
        )
      ) : data ? (
        <AdminAnimalDetailsView animal={data} />
      ) : null}
    </div>
  );
}
