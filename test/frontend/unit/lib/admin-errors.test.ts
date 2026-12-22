import { describe, expect, it } from "vitest";
import { ApiError } from "@/services/api";
import {
  getAdminErrorMessage,
  isAdminForbidden,
  isAdminNotFound,
  isAdminUnauthorized,
} from "@/lib/admin-errors";

describe("getAdminErrorMessage", () => {
  it("traduz falha de rede (status 0)", () => {
    expect(getAdminErrorMessage(new ApiError("fetch failed", 0))).toBe(
      "Não foi possível se comunicar com a API. Verifique sua conexão e tente novamente.",
    );
  });

  it("traduz sessão expirada (401)", () => {
    expect(getAdminErrorMessage(new ApiError("Autenticação necessária.", 401))).toBe(
      "Sua sessão expirou. Entre novamente para continuar.",
    );
  });

  it("preserva a mensagem de permissão do backend (403)", () => {
    expect(getAdminErrorMessage(new ApiError("Acesso restrito a administradores.", 403))).toBe(
      "Acesso restrito a administradores.",
    );
    expect(getAdminErrorMessage(new ApiError("", 403))).toBe(
      "Você não tem permissão para realizar esta ação.",
    );
  });

  it("preserva a mensagem de não encontrado (404)", () => {
    expect(getAdminErrorMessage(new ApiError("Animal não encontrado.", 404))).toBe(
      "Animal não encontrado.",
    );
  });

  it("preserva a mensagem de conflito de negócio (409)", () => {
    expect(getAdminErrorMessage(new ApiError("Você não pode bloquear a própria conta.", 409))).toBe(
      "Você não pode bloquear a própria conta.",
    );
  });

  it("traduz erro interno (500) sem expor detalhes técnicos", () => {
    expect(getAdminErrorMessage(new ApiError("stack trace", 500))).toBe(
      "Ocorreu um erro interno no servidor. Tente novamente em instantes.",
    );
  });

  it("preserva mensagens de validação (400/422)", () => {
    expect(getAdminErrorMessage(new ApiError("Dados inválidos.", 400))).toBe("Dados inválidos.");
    expect(getAdminErrorMessage(new ApiError("", 422))).toBe(
      "Dados inválidos. Revise as informações e tente novamente.",
    );
  });

  it("usa mensagem de Error comum, fallback e fallback customizado", () => {
    expect(getAdminErrorMessage(new Error("Falha inesperada"))).toBe("Falha inesperada");
    expect(getAdminErrorMessage(null)).toBe(
      "Não foi possível concluir a operação. Tente novamente.",
    );
    expect(getAdminErrorMessage("desconhecido", "Fallback customizado")).toBe(
      "Fallback customizado",
    );
  });
});

describe("helpers de status administrativo", () => {
  it("identifica 401, 403 e 404", () => {
    expect(isAdminUnauthorized(new ApiError("x", 401))).toBe(true);
    expect(isAdminForbidden(new ApiError("x", 403))).toBe(true);
    expect(isAdminNotFound(new ApiError("x", 404))).toBe(true);
    expect(isAdminForbidden(new ApiError("x", 401))).toBe(false);
    expect(isAdminNotFound(new Error("x"))).toBe(false);
  });
});
