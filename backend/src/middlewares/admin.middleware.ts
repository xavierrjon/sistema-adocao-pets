import type { NextFunction, Request, Response } from "express";
import prisma from "../lib/prisma";
import { HttpError } from "../lib/http-error";

/**
 * Exige que a autenticação já tenha sido resolvida (authMiddleware) e confirma
 * no banco o papel/situação atuais do usuário antes de autorizar acesso admin.
 */
export async function adminMiddleware(request: Request, _response: Response, next: NextFunction) {
  if (!request.user) {
    next(new HttpError(401, "Autenticação necessária."));
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: request.user.id },
    select: { id: true, role: true, status: true },
  });

  if (!user) {
    next(new HttpError(401, "Sessão inválida ou expirada."));
    return;
  }

  if (user.status === "BLOCKED") {
    next(new HttpError(403, "Sua conta está bloqueada."));
    return;
  }

  if (user.role !== "ADMIN") {
    next(new HttpError(403, "Acesso restrito a administradores."));
    return;
  }

  // Atualiza o contexto com o estado atual consultado no banco.
  request.user = {
    ...request.user,
    role: user.role,
    status: user.status,
  };

  next();
}
