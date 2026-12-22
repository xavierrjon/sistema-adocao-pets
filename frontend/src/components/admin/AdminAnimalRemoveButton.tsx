"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { getAdminErrorMessage } from "@/lib/admin-errors";
import { removeAdminAnimal } from "@/services/admin/animals";
import type { AdminAnimal } from "@/types/admin";

type AdminAnimalRemoveButtonProps = {
  animal: Pick<AdminAnimal, "id" | "name" | "deletedAt">;
  onRemoved: () => void;
  onFeedback?: (message: string) => void;
  label?: string;
  className?: string;
};

/** Ação de remoção lógica de anúncio, com confirmação e explicação do efeito. */
export function AdminAnimalRemoveButton({
  animal,
  onRemoved,
  onFeedback,
  label = "Remover anúncio",
  className,
}: AdminAnimalRemoveButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (animal.deletedAt) return null;

  function openDialog() {
    setError(null);
    setIsDialogOpen(true);
  }

  function closeDialog() {
    if (isPending) return;
    setIsDialogOpen(false);
    setError(null);
  }

  async function handleConfirm() {
    if (isPending) return;

    setError(null);
    setIsPending(true);

    try {
      await removeAdminAnimal(animal.id);
      setIsDialogOpen(false);
      onRemoved();
      onFeedback?.(
        `Anúncio "${animal.name}" removido. O anúncio deixou de aparecer publicamente; o histórico e as denúncias foram preservados.`,
      );
    } catch (caught) {
      setError(getAdminErrorMessage(caught, "Não foi possível remover o anúncio. Tente novamente."));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className={`inline-flex items-center justify-center gap-2 rounded-full border-2 border-red-600 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 active:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:pointer-events-none disabled:opacity-50 ${className ?? ""}`}
      >
        {label}
      </button>

      {isDialogOpen ? (
        <ConfirmDialog
          title="Remover anúncio"
          description={
            <div className="space-y-2">
              <p>
                Tem certeza que deseja remover o anúncio de{" "}
                <span className="font-bold text-slate-800">{animal.name}</span>?
              </p>
              <p className="text-xs text-slate-500">
                O anúncio deixará de aparecer publicamente e não aceitará novas interações. A remoção
                é lógica: o histórico administrativo, as denúncias e a auditoria são preservados.
              </p>
            </div>
          }
          confirmLabel="Remover anúncio"
          pendingLabel="Removendo..."
          isPending={isPending}
          error={error}
          tone="danger"
          onConfirm={handleConfirm}
          onCancel={closeDialog}
        />
      ) : null}
    </>
  );
}
