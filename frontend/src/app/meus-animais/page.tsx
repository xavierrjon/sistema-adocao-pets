"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DeleteAnimalDialog } from "@/components/animals/DeleteAnimalDialog";
import { MyAnimalCard } from "@/components/animals/MyAnimalCard";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { PawIcon } from "@/components/ui/icons";
import { Button, buttonClasses } from "@/components/ui/Button";
import { getAnimalStatusLabel } from "@/lib/animal-status";
import { isApiErrorWithStatus } from "@/lib/form-errors";
import { deleteAnimal, listMyAnimals, updateAnimal } from "@/services/animals";
import type { Animal, AnimalStatus } from "@/types/animal";

const FEEDBACK_MESSAGES = {
  cadastrado: "Animal cadastrado com sucesso.",
  atualizado: "Anúncio atualizado com sucesso.",
  excluido: "Anúncio excluído com sucesso.",
} as const;

type FeedbackKey = keyof typeof FEEDBACK_MESSAGES;

type ListingFilter = "all" | "attention" | "published";

const FILTER_OPTIONS: { value: ListingFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "attention", label: "Precisam de atenção" },
  { value: "published", label: "Publicados" },
];

function needsAttention(animal: Animal): boolean {
  return animal.moderationStatus === "PENDING" || animal.moderationStatus === "REJECTED";
}

function readFeedback(value: string | null): FeedbackKey | null {
  return value === "cadastrado" || value === "atualizado" || value === "excluido" ? value : null;
}

function MyAnimalsContent() {
  const searchParams = useSearchParams();
  const feedbackParam = readFeedback(searchParams.get("feedback"));

  const [animals, setAnimals] = useState<Animal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [filter, setFilter] = useState<ListingFilter>("all");

  const [animalToDelete, setAnimalToDelete] = useState<Animal | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  type StatusTarget = { animal: Animal; nextStatus: AnimalStatus };
  const [statusTarget, setStatusTarget] = useState<StatusTarget | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadAnimals = useCallback(() => {
    setIsLoading(true);
    setHasError(false);

    listMyAnimals()
      .then(setAnimals)
      .catch(() => setHasError(true))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(loadAnimals, [loadAnimals]);

  function openDeleteDialog(animal: Animal) {
    setAnimalToDelete(animal);
    setDeleteError(null);
  }

  function closeDeleteDialog() {
    // Evita fechar o diálogo no meio de uma exclusão em andamento.
    if (deletingId) return;

    setAnimalToDelete(null);
    setDeleteError(null);
  }

  async function handleDeleteConfirm() {
    if (!animalToDelete || deletingId) return;

    setDeleteError(null);
    setDeletingId(animalToDelete.id);

    try {
      await deleteAnimal(animalToDelete.id);
      setAnimals((current) => current.filter((animal) => animal.id !== animalToDelete.id));
      setAnimalToDelete(null);
      setDeleteError(null);
      setSuccessMessage(FEEDBACK_MESSAGES.excluido);
    } catch (error) {
      if (isApiErrorWithStatus(error, 401)) {
        setDeleteError("Sua sessão expirou. Faça login novamente para excluir o anúncio.");
      } else {
        setDeleteError(
          error instanceof Error && error.message
            ? error.message
            : "Não foi possível excluir o anúncio. Tente novamente.",
        );
      }
    } finally {
      setDeletingId(null);
    }
  }

  function openStatusDialog(animal: Animal, nextStatus: AnimalStatus) {
    if (nextStatus === animal.status) return;

    setStatusTarget({ animal, nextStatus });
    setStatusError(null);
  }

  function closeStatusDialog() {
    // Não fecha enquanto a atualização está em andamento.
    if (updatingStatusId) return;

    setStatusTarget(null);
    setStatusError(null);
  }

  async function handleStatusConfirm() {
    if (!statusTarget || updatingStatusId) return;

    const { animal, nextStatus } = statusTarget;

    setStatusError(null);
    setUpdatingStatusId(animal.id);

    try {
      const updated = await updateAnimal(animal.id, { status: nextStatus });
      setAnimals((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setStatusTarget(null);
      setSuccessMessage(
        `Status de ${animal.name} alterado para ${getAnimalStatusLabel(nextStatus, true)}.`,
      );
    } catch (error) {
      if (isApiErrorWithStatus(error, 401)) {
        setStatusError("Sua sessão expirou. Faça login novamente para alterar o status.");
      } else {
        setStatusError(
          error instanceof Error && error.message
            ? error.message
            : "Não foi possível alterar o status. Tente novamente.",
        );
      }
    } finally {
      setUpdatingStatusId(null);
    }
  }

  const feedbackMessage = successMessage ?? (feedbackParam ? FEEDBACK_MESSAGES[feedbackParam] : null);

  const filterCounts: Record<ListingFilter, number> = {
    all: animals.length,
    attention: animals.filter(needsAttention).length,
    published: animals.filter((animal) => animal.moderationStatus === "APPROVED").length,
  };

  const visibleAnimals = animals.filter((animal) => {
    if (filter === "attention") return needsAttention(animal);
    if (filter === "published") return animal.moderationStatus === "APPROVED";
    return true;
  });

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-brand-950">Meus animais</h1>
          <p className="mt-2 text-slate-600">Anúncios cadastrados com a sua conta.</p>
        </div>

        <Link href="/meus-animais/novo" className={buttonClasses({ size: "md" })}>
          <PawIcon className="h-4 w-4" />
          Cadastrar animal
        </Link>
      </div>

      {feedbackMessage ? (
        <p
          role="status"
          className="mt-6 rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-800"
        >
          {feedbackMessage}
        </p>
      ) : null}

      <div className="mt-8">
        {isLoading ? (
          <MyAnimalsSkeleton />
        ) : hasError ? (
          <div className="space-y-3 rounded-2xl bg-red-50 px-4 py-3">
            <p role="alert" className="text-sm font-semibold text-red-700">
              Não foi possível carregar seus animais.
            </p>
            <p className="text-sm text-red-600">Verifique sua conexão e tente novamente em instantes.</p>
            <Button variant="outline" size="sm" onClick={loadAnimals}>
              Tentar novamente
            </Button>
          </div>
        ) : animals.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-100">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <PawIcon className="h-8 w-8" />
            </span>
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-900">
                Você ainda não cadastrou nenhum animal
              </h3>
              <p className="text-sm text-slate-500">
                Cadastre um animal para encontrar um novo lar para ele.
              </p>
            </div>
            <Link href="/meus-animais/novo" className={buttonClasses({ size: "sm" })}>
              Cadastrar animal
            </Link>
          </div>
        ) : (
          <>
            <div
              role="group"
              aria-label="Filtrar anúncios"
              className="mb-4 flex flex-wrap items-center gap-2"
            >
              {FILTER_OPTIONS.map(({ value, label }) => {
                const selected = filter === value;

                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFilter(value)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${
                      selected
                        ? "bg-brand-600 text-white shadow-sm"
                        : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-brand-50 hover:text-brand-700"
                    }`}
                  >
                    <span className="whitespace-nowrap">{label}</span>
                    <span
                      className={`text-xs font-bold ${selected ? "text-white/80" : "text-slate-400"}`}
                    >
                      {filterCounts[value]}
                    </span>
                  </button>
                );
              })}
            </div>

            {visibleAnimals.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-3xl bg-white px-6 py-12 text-center shadow-sm ring-1 ring-slate-100">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <PawIcon className="h-6 w-6" />
                </span>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {filter === "attention"
                      ? "Nenhum anúncio precisa de atenção"
                      : "Nenhum anúncio publicado ainda"}
                  </h3>
                  <p className="text-sm text-slate-500">
                    {filter === "attention"
                      ? "Seus anúncios em análise ou rejeitados aparecerão aqui."
                      : "Quando um anúncio for aprovado, ele aparecerá aqui."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Ver todos os anúncios
                </button>
              </div>
            ) : (
              <ul className="space-y-3">
                {visibleAnimals.map((animal) => (
                  <MyAnimalCard
                    key={animal.id}
                    animal={animal}
                    isUpdatingStatus={updatingStatusId === animal.id}
                    statusError={statusTarget?.animal.id === animal.id ? statusError : null}
                    onOpenDelete={openDeleteDialog}
                    onStatusChange={openStatusDialog}
                  />
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {animalToDelete ? (
        <DeleteAnimalDialog
          animal={animalToDelete}
          isDeleting={Boolean(deletingId)}
          error={deleteError}
          onConfirm={handleDeleteConfirm}
          onCancel={closeDeleteDialog}
        />
      ) : null}

      {statusTarget ? (
        <ConfirmDialog
          title="Alterar status do anúncio"
          description={
            <div className="space-y-2">
              <p>
                Tem certeza que deseja alterar o status de{" "}
                <span className="font-bold">{statusTarget.animal.name}</span> de{" "}
                <span className="font-bold">
                  {getAnimalStatusLabel(statusTarget.animal.status)}
                </span>{" "}
                para <span className="font-bold">{getAnimalStatusLabel(statusTarget.nextStatus)}</span>?
              </p>
              <p className="text-xs text-slate-500">
                {statusTarget.nextStatus === "ADOTADO"
                  ? "Ao marcar como adotado, o anúncio deixa de ser exibido como disponível para adoção."
                  : "O novo status será salvo neste anúncio, sem recriá-lo."}
              </p>
            </div>
          }
          confirmLabel={statusTarget.nextStatus === "ADOTADO" ? "Marcar como adotado" : "Alterar status"}
          pendingLabel="Salvando..."
          isPending={Boolean(updatingStatusId)}
          error={statusError}
          onConfirm={handleStatusConfirm}
          onCancel={closeStatusDialog}
        />
      ) : null}
    </div>
  );
}

function MyAnimalsSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-3">
      {[0, 1, 2].map((index) => (
        <div key={index} className="rounded-2xl bg-white px-5 py-4 shadow-sm ring-1 ring-slate-100">
          <div className="h-5 w-1/3 animate-pulse rounded-full bg-slate-100" />
          <div className="mt-2 h-4 w-1/2 animate-pulse rounded-full bg-slate-100" />
        </div>
      ))}
      <p role="status" className="sr-only">
        Carregando seus animais...
      </p>
    </div>
  );
}

function MyAnimalsFallback() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p role="status" className="text-sm text-slate-500">
        Carregando seus animais...
      </p>
    </div>
  );
}

export default function MyAnimalsPage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<MyAnimalsFallback />}>
        <MyAnimalsContent />
      </Suspense>
    </ProtectedRoute>
  );
}
