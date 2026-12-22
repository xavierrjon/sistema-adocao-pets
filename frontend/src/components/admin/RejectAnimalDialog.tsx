"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";

const MIN_REASON_LENGTH = 3;
const MAX_REASON_LENGTH = 500;

type RejectAnimalDialogProps = {
  animalName: string;
  isPending: boolean;
  error?: string | null;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

/** Modal de rejeição com justificativa obrigatória (3 a 500 caracteres). */
export function RejectAnimalDialog({
  animalName,
  isPending,
  error,
  onConfirm,
  onCancel,
}: RejectAnimalDialogProps) {
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    textareaRef.current?.focus();
    return () => previouslyFocused?.focus();
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (!isPending) onCancel();
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button, textarea, input, select, [href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const trimmed = reason.trim();
    if (trimmed.length < MIN_REASON_LENGTH) {
      setLocalError(`Informe uma justificativa com pelo menos ${MIN_REASON_LENGTH} caracteres.`);
      textareaRef.current?.focus();
      return;
    }
    if (trimmed.length > MAX_REASON_LENGTH) {
      setLocalError(`A justificativa deve ter no máximo ${MAX_REASON_LENGTH} caracteres.`);
      textareaRef.current?.focus();
      return;
    }

    setLocalError(null);
    onConfirm(trimmed);
  }

  const shownError = localError ?? error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={shownError ? `${descriptionId} ${errorId}` : descriptionId}
        onKeyDown={handleKeyDown}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-lg font-extrabold text-brand-950">
          Rejeitar anúncio
        </h2>
        <div id={descriptionId} className="mt-2 space-y-2 text-sm text-slate-600">
          <p>
            Informe o motivo da rejeição do anúncio de{" "}
            <span className="font-bold text-slate-800">{animalName}</span>.
          </p>
          <p className="text-xs text-slate-500">
            A justificativa ficará visível ao proprietário do anúncio e será registrada no histórico
            administrativo. O status de adoção não é alterado.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
          <div>
            <label htmlFor={`${titleId}-reason`} className="mb-1.5 block text-sm font-bold text-slate-700">
              Justificativa da rejeição <span className="text-red-600">*</span>
            </label>
            <Textarea
              ref={textareaRef}
              id={`${titleId}-reason`}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                if (localError) setLocalError(null);
              }}
              rows={4}
              maxLength={MAX_REASON_LENGTH}
              required
              placeholder="Ex.: Fotos insuficientes para avaliação."
              aria-invalid={Boolean(shownError)}
              aria-describedby={shownError ? errorId : undefined}
            />
            <p className="mt-1 text-right text-xs text-slate-400">
              {reason.trim().length}/{MAX_REASON_LENGTH} caracteres
            </p>
          </div>

          {shownError ? (
            <p id={errorId} role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {shownError}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={onCancel} disabled={isPending}>
              Cancelar
            </Button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-red-600/25 transition hover:bg-red-700 active:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:pointer-events-none disabled:opacity-50"
            >
              {isPending ? "Rejeitando..." : "Rejeitar anúncio"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
