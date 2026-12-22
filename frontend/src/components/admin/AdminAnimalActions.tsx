"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { getAdminErrorMessage } from "@/lib/admin-errors";
import { detailsToFieldErrors } from "@/lib/form-errors";
import { approveAdminAnimal, rejectAdminAnimal } from "@/services/admin/animals";
import type { AdminAnimal } from "@/types/admin";
import { RejectAnimalDialog } from "./RejectAnimalDialog";
import { AdminAnimalRemoveButton } from "./AdminAnimalRemoveButton";

type AdminAnimalActionsProps = {
  animal: AdminAnimal;
  mode: "moderation" | "management";
  onUpdated: (animal: AdminAnimal) => void;
  onRemoved?: () => void;
  onFeedback?: (message: string) => void;
};

type DialogKind = "approve" | "reject" | null;

export function AdminAnimalActions({
  animal,
  mode,
  onUpdated,
  onRemoved,
  onFeedback,
}: AdminAnimalActionsProps) {
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [isPending, setIsPending] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const isRemoved = Boolean(animal.deletedAt);
  const canApprove = !isRemoved && animal.moderationStatus !== "APPROVED";
  const canReject = !isRemoved && animal.moderationStatus !== "REJECTED";

  function openDialog(kind: Exclude<DialogKind, null>) {
    setDialogError(null);
    setDialog(kind);
  }

  function closeDialog() {
    if (isPending) return;
    setDialog(null);
    setDialogError(null);
  }

  async function handleApprove() {
    if (isPending) return;

    setDialogError(null);
    setIsPending(true);

    try {
      const updated = await approveAdminAnimal(animal.id);
      setDialog(null);
      onUpdated(updated);
      onFeedback?.(`Anúncio "${animal.name}" aprovado com sucesso.`);
    } catch (caught) {
      setDialogError(getAdminErrorMessage(caught, "Não foi possível aprovar o anúncio. Tente novamente."));
    } finally {
      setIsPending(false);
    }
  }

  async function handleReject(reason: string) {
    if (isPending) return;

    setDialogError(null);
    setIsPending(true);

    try {
      const updated = await rejectAdminAnimal(animal.id, reason);
      setDialog(null);
      onUpdated(updated);
      onFeedback?.(
        `Anúncio "${animal.name}" rejeitado. A justificativa foi salva e está disponível ao proprietário.`,
      );
    } catch (caught) {
      const fieldErrors = detailsToFieldErrors(caught);
      setDialogError(
        fieldErrors.reason ?? getAdminErrorMessage(caught, "Não foi possível rejeitar o anúncio. Tente novamente."),
      );
    } finally {
      setIsPending(false);
    }
  }

  if (mode === "management") {
    if (isRemoved) return null;

    return (
      <AdminAnimalRemoveButton
        animal={animal}
        onRemoved={() => onRemoved?.()}
        onFeedback={onFeedback}
      />
    );
  }

  if (isRemoved) return null;

  return (
    <>
      {canApprove ? (
        <Button size="sm" onClick={() => openDialog("approve")}>
          Aprovar anúncio
        </Button>
      ) : null}

      {canReject ? (
        <button
          type="button"
          onClick={() => openDialog("reject")}
          className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-red-600 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 active:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          Rejeitar anúncio
        </button>
      ) : null}

      {dialog === "approve" ? (
        <ConfirmDialog
          title="Aprovar anúncio"
          description={
            <div className="space-y-2">
              <p>
                Confirmar a aprovação do anúncio de{" "}
                <span className="font-bold text-slate-800">{animal.name}</span>?
              </p>
              <p className="text-xs text-slate-500">
                O anúncio passará a ficar visível publicamente quando estiver disponível para adoção.
                O status de adoção não é alterado.
              </p>
            </div>
          }
          confirmLabel="Aprovar anúncio"
          pendingLabel="Aprovando..."
          isPending={isPending}
          error={dialogError}
          onConfirm={handleApprove}
          onCancel={closeDialog}
        />
      ) : null}

      {dialog === "reject" ? (
        <RejectAnimalDialog
          animalName={animal.name}
          isPending={isPending}
          error={dialogError}
          onConfirm={handleReject}
          onCancel={closeDialog}
        />
      ) : null}
    </>
  );
}
