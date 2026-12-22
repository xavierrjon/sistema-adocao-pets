import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("../../../backend/src/lib/prisma", () => ({ default: prismaMock }));

import { promoteAdminByEmail } from "../../../backend/src/services/admin-provisioning.service";

const USER_ID = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  vi.resetAllMocks();
});

describe("promoteAdminByEmail", () => {
  it("promove conta existente sem alterar senha ou dados pessoais", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: USER_ID,
      name: "João",
      email: "joao@email.com",
      role: "USER",
      status: "ACTIVE",
    });
    prismaMock.user.update.mockResolvedValue({
      id: USER_ID,
      name: "João",
      email: "joao@email.com",
      role: "ADMIN",
      status: "ACTIVE",
    });

    const result = await promoteAdminByEmail("  JOAO@EMAIL.COM  ");

    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { email: "joao@email.com" },
      select: expect.any(Object),
    });
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: USER_ID },
      data: { role: "ADMIN", status: "ACTIVE" },
      select: expect.any(Object),
    });
    expect(result).toMatchObject({ role: "ADMIN", status: "ACTIVE", changed: true });
  });

  it("é idempotente quando a conta já é administradora ativa", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: USER_ID,
      name: "João",
      email: "joao@email.com",
      role: "ADMIN",
      status: "ACTIVE",
    });

    const result = await promoteAdminByEmail("joao@email.com");

    expect(result.changed).toBe(false);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("falha quando a conta não existe", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    await expect(promoteAdminByEmail("ninguem@email.com")).rejects.toThrow(
      "Nenhum usuário encontrado",
    );
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("reativa e promove conta bloqueada", async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: USER_ID,
      name: "João",
      email: "joao@email.com",
      role: "USER",
      status: "BLOCKED",
    });
    prismaMock.user.update.mockResolvedValue({
      id: USER_ID,
      name: "João",
      email: "joao@email.com",
      role: "ADMIN",
      status: "ACTIVE",
    });

    const result = await promoteAdminByEmail("joao@email.com");

    expect(result.changed).toBe(true);
    expect(prismaMock.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { role: "ADMIN", status: "ACTIVE" } }),
    );
  });
});
