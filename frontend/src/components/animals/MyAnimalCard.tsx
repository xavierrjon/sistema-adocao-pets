import Image from "next/image";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { MapPinIcon } from "@/components/ui/icons";
import { formatAnimalLocation } from "@/lib/animal-location";
import { isModerationStatus } from "@/lib/moderation-status";
import type { Animal, AnimalStatus } from "@/types/animal";
import { AnimalStatusControl } from "./AnimalStatusControl";
import { ModerationStatusBadge } from "./ModerationStatusBadge";
import { ModerationStatusPanel } from "./ModerationStatusPanel";

/** Formata a data de cadastro sem depender do fuso/local do navegador. */
function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-");

  if (!year || !month || !day) return "";

  return `${day}/${month}/${year}`;
}

type MyAnimalCardProps = {
  animal: Animal;
  isUpdatingStatus: boolean;
  statusError?: string | null;
  onOpenDelete: (animal: Animal) => void;
  onStatusChange: (animal: Animal, status: AnimalStatus) => void;
};

export function MyAnimalCard({
  animal,
  isUpdatingStatus,
  statusError,
  onOpenDelete,
  onStatusChange,
}: MyAnimalCardProps) {
  const location = formatAnimalLocation(animal.city, animal.state);
  const createdAt = formatDate(animal.createdAt);
  const moderationStatus = isModerationStatus(animal.moderationStatus) ? animal.moderationStatus : null;
  const canManageAdoption = moderationStatus === null || moderationStatus === "APPROVED";

  const adoptionControl = canManageAdoption ? (
    <AnimalStatusControl
      status={animal.status}
      isUpdating={isUpdatingStatus}
      error={statusError}
      hideLabel
      onRequestChange={(status) => onStatusChange(animal, status)}
    />
  ) : null;

  return (
    <li className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 sm:p-5">
      {/* Cabeçalho: identificação do animal + selo único de moderação */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-brand-50 ring-1 ring-slate-100">
            {animal.imageUrl ? (
              <Image
                src={animal.imageUrl}
                alt={`Foto de ${animal.name}`}
                fill
                sizes="(min-width: 640px) 80px, 80px"
                className="object-cover"
              />
            ) : (
              <img
                src="/images/animals/fallback.svg"
                alt={`Ilustração de ${animal.name}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="min-w-0 space-y-1 pt-0.5">
            <h3 className="text-lg font-extrabold leading-tight text-brand-950">{animal.name}</h3>
            <p className="text-sm text-slate-500">
              {animal.species}
              {animal.breed ? ` · ${animal.breed}` : ""}
              {` · ${animal.sex} · ${animal.size}`}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              {location ? (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-500">
                  <MapPinIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {location}
                </span>
              ) : null}
              {createdAt ? <span className="text-slate-400">Cadastrado em {createdAt}</span> : null}
            </div>
          </div>
        </div>

        {moderationStatus ? (
          <ModerationStatusBadge status={moderationStatus} className="self-start" />
        ) : null}
      </div>

      {/* Área central: conteúdo contextual por estado de moderação */}
      <div className="mt-4">
        <ModerationStatusPanel
          status={moderationStatus}
          rejectionReason={animal.rejectionReason}
          adoptionControl={adoptionControl}
          variant="card"
        />
      </div>

      {/* Rodapé: ações do proprietário + exclusão separada à direita */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {moderationStatus === "REJECTED" ? (
            <>
              <Link
                href={`/meus-animais/${animal.id}/editar`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
                aria-label={`Editar anúncio de ${animal.name}`}
              >
                Editar
              </Link>
              <Link
                href={`/animais/${animal.id}`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
                aria-label={`Ver anúncio de ${animal.name}`}
              >
                Ver anúncio
              </Link>
            </>
          ) : (
            <>
              <Link
                href={`/animais/${animal.id}`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
                aria-label={`Ver anúncio de ${animal.name}`}
              >
                Ver anúncio
              </Link>
              <Link
                href={`/meus-animais/${animal.id}/editar`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
                aria-label={`Editar anúncio de ${animal.name}`}
              >
                Editar
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpenDelete(animal)}
          className="ml-auto rounded-full px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          aria-label={`Excluir anúncio de ${animal.name}`}
        >
          Excluir
        </button>
      </div>
    </li>
  );
}
