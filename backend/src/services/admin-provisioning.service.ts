import type { PrismaClient } from "@prisma/client";
import prisma from "../lib/prisma";

export type PromoteAdminResult = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "BLOCKED";
  changed: boolean;
};

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Promove uma conta existente a ADMIN. Operação administrativa fora da API,
 * usada para provisionar o primeiro administrador.
 */
export async function promoteAdminByEmail(
  rawEmail: string,
  client: PrismaClient = prisma,
): Promise<PromoteAdminResult> {
  if (!rawEmail || !rawEmail.trim()) {
    throw new Error("Informe o e-mail da conta que será promovida.");
  }

  const email = normalizeEmail(rawEmail);

  const user = await client.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  if (!user) {
    throw new Error(`Nenhum usuário encontrado com o e-mail ${email}. Cadastre a conta antes da promoção.`);
  }

  if (user.role === "ADMIN" && user.status === "ACTIVE") {
    return { ...user, changed: false };
  }

  const updated = await client.user.update({
    where: { id: user.id },
    data: { role: "ADMIN", status: "ACTIVE" },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  return { ...updated, changed: true };
}
