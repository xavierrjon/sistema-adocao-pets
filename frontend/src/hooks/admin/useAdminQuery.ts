"use client";

import { useCallback, useEffect, useState, type DependencyList, type Dispatch, type SetStateAction } from "react";
import { ApiError } from "@/services/api";

export type AdminQueryResult<T> = {
  data: T | null;
  isLoading: boolean;
  error: ApiError | null;
  reload: () => void;
  setData: Dispatch<SetStateAction<T | null>>;
};

function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  const message =
    error instanceof Error && error.message.trim()
      ? error.message
      : "Não foi possível carregar os dados.";

  return new ApiError(message, 0);
}

/**
 * Executa uma consulta administrativa controlando loading, erro, cancelamento
 * lógico (ignora respostas antigas) e recarga sob demanda.
 */
export function useAdminQuery<T>(load: () => Promise<T>, deps: DependencyList): AdminQueryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    setIsLoading(true);
    setError(null);

    load()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((caught: unknown) => {
        if (active) setError(normalizeError(caught));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
    // `load` é recriada a cada render; a atualização é controlada por `deps`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { data, isLoading, error, reload, setData };
}
