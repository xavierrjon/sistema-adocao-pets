import { ApiError } from "@/services/api";

const DEFAULT_FALLBACK = "Não foi possível concluir a operação. Tente novamente.";

/**
 * Traduz erros da API em mensagens compreensíveis para o painel administrativo.
 * Mensagens de negócio devolvidas pelo backend (409/400) são preservadas.
 */
export function getAdminErrorMessage(error: unknown, fallback = DEFAULT_FALLBACK): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "Não foi possível se comunicar com a API. Verifique sua conexão e tente novamente.";
    }

    if (error.status === 401) {
      return "Sua sessão expirou. Entre novamente para continuar.";
    }

    if (error.status === 403) {
      return error.message || "Você não tem permissão para realizar esta ação.";
    }

    if (error.status === 404) {
      return error.message || "Recurso não encontrado.";
    }

    if (error.status === 500) {
      return "Ocorreu um erro interno no servidor. Tente novamente em instantes.";
    }

    if (error.status === 400 || error.status === 422) {
      return error.message || "Dados inválidos. Revise as informações e tente novamente.";
    }

    if (error.status === 409) {
      return error.message || "A operação não pôde ser concluída devido a um conflito.";
    }

    return error.message || fallback;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export function isAdminUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export function isAdminForbidden(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

export function isAdminNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
