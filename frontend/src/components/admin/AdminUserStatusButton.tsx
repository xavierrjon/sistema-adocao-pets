"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { getAdminErrorMessage } from "@/lib/admin-errors";
import { blockAdminUser, unblockAdminUser } from "@/services/admin/users";
import type { AdminUser } from "@/types/admin";

type AdminUserStatusButtonProps = {
  user: Pick<AdminUser, "id" | "name" | "email" | "status">;
  currentUserId?: string;
  onUpdated: (user: AdminUser) => void;
  onFeedback?: (message: string) => void;
};

/** Botão de bloquear/desbloquear usuário com confirmação e regras de auto-bloqueio. */
export function AdminUserStatusButton({
  user,
  currentUserId,
  onUpdated,
  onFeedback,
}: AdminUserStatusButtonProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBlocking = user.status === "ACTIVE";
  const isSelf = currentUserId === user.id && isBlocking;

  function openDialog() {
    if (isSelf) return;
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
      const updated = isBlocking
        ? await blockAdminUser(user.id)
        : await unblockAdminUser(user.id);

      setIsDialogOpen(false);
      onUpdated(updated);
      onFeedback?.(
        isBlocking
          ? `Usuário "${updated.name}" bloqueado com sucesso. As sessões ativas foram encerradas.`
          : `Usuário "${updated.name}" desbloqueado com sucesso.`,
      );
    } catch (caught) {
      setError(getAdminErrorMessage(caught, "Não foi possível concluir a operação. Tente novamente."));
    } finally {
      setIsPending(false);
    }
  }

  const buttonClasses = isBlocking
    ? "rounded-full border-2 border-red-600 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-40"
    : "rounded-full border-2 border-brand-600 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        disabled={isSelf}
        title={isSelf ? "Você não pode bloquear a própria conta." : undefined}
        aria-label={`${isBlocking ? "Bloquear" : "Desbloquear"} ${user.name}`}
        className={buttonClasses}
      >
        {isBlocking ? "Bloquear" : "Desbloquear"}
      </button>

      {isDialogOpen ? (
        <ConfirmDialog
          title={isBlocking ? "Bloquear usuário" : "Desbloquear usuário"}
          description={
            <div className="space-y-2">
              <p>
                Tem certeza que deseja {isBlocking ? "bloquear" : "desbloquear"}{" "}
                <span className="font-bold text-slate-800">{user.name}</span> ({user.email})?
              </p>
              <p className="text-xs text-slate-500">
                {isBlocking
                  ? "O usuário perderá o acesso imediatamente, todas as sessões ativas serão encerradas e a conta não poderá fazer login. Os dados e anúncios existentes são preservados."
                  : "A conta será reativada e o usuário poderá fazer login novamente. Os anúncios existentes não são alterados."}
              </p>
            </div>
          }
          confirmLabel={isBlocking ? "Bloquear" : "Desbloquear"}
          pendingLabel={isBlocking ? "Bloqueando..." : "Desbloqueando..."}
          isPending={isPending}
          error={error}
          tone={isBlocking ? "danger" : "primary"}
          onConfirm={handleConfirm}
          onCancel={closeDialog}
        />
      ) : null}
    </>
  );
}
