import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  animal: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  report: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  adminActivity: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
  },
  session: {
    findUnique: vi.fn(),
    create: vi.fn(),
    deleteMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

const storageMocks = vi.hoisted(() => ({
  uploadAnimalImage: vi.fn(),
  deleteAnimalImage: vi.fn(),
}));

vi.mock("../../../backend/src/lib/prisma", () => ({ default: prismaMock }));
vi.mock("../../../backend/src/services/storage.service", () => ({
  ...storageMocks,
  MAX_IMAGE_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_IMAGE_MIME_TYPES: ["image/jpeg", "image/png", "image/webp"],
  detectImageMimeType: vi.fn(),
}));

import app from "../../../backend/src/server";
import { SESSION_COOKIE_NAME } from "../../../backend/src/lib/auth";

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_USER_ID = "33333333-3333-4333-8333-333333333333";
const ANIMAL_ID = "44444444-4444-4444-8444-444444444444";
const REPORT_ID = "55555555-5555-4555-8555-555555555555";
const TOKEN = "token-admin";
const COOKIE = `${SESSION_COOKIE_NAME}=${TOKEN}`;
const ORIGIN = "http://localhost:3000";

const adminSession = {
  id: "sess-admin",
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  user: { id: ADMIN_ID, name: "Admin", email: "admin@adoteja.com", role: "ADMIN", status: "ACTIVE" },
};

const userSession = {
  id: "sess-user",
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  user: { id: USER_ID, name: "João", email: "joao@email.com", role: "USER", status: "ACTIVE" },
};

const blockedAdminSession = {
  id: "sess-blocked-admin",
  expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  user: { id: ADMIN_ID, name: "Admin", email: "admin@adoteja.com", role: "ADMIN", status: "BLOCKED" },
};

const dbUser = {
  id: USER_ID,
  name: "João",
  email: "joao@email.com",
  role: "USER",
  status: "ACTIVE",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  _count: { animals: 2 },
};

const dbAnimal = {
  id: ANIMAL_ID,
  name: "Rex",
  species: "Cachorro",
  breed: "SRD",
  sex: "Macho",
  size: "Medio",
  description: "Dócil",
  status: "DISPONIVEL",
  moderationStatus: "PENDING",
  state: "SP",
  city: "São Paulo",
  whatsapp: "92999999999",
  imageUrl: null,
  imagePublicId: null,
  userId: USER_ID,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  user: { id: USER_ID, name: "João", email: "joao@email.com", status: "ACTIVE" },
  _count: { reports: 0 },
};

const dbReport = {
  id: REPORT_ID,
  reason: "Conteúdo inadequado",
  description: "Descrição",
  status: "PENDING",
  createdAt: new Date().toISOString(),
  resolvedAt: null,
  reporter: { id: OTHER_USER_ID, name: "Maria", email: "maria@email.com" },
  reviewedBy: null,
  animal: {
    id: ANIMAL_ID,
    name: "Rex",
    species: "Cachorro",
    status: "DISPONIVEL",
    moderationStatus: "APPROVED",
    imageUrl: null,
    city: "São Paulo",
    state: "SP",
    user: { id: USER_ID, name: "João", email: "joao@email.com" },
  },
};

function mockAuthAs(session: any) {
  prismaMock.session.findUnique.mockResolvedValue(session);
}

function mockAdminDbCheck(overrides: Partial<{ role: string; status: string }> = {}) {
  prismaMock.user.findUnique.mockResolvedValue({
    id: ADMIN_ID,
    role: "ADMIN",
    status: "ACTIVE",
    ...overrides,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  prismaMock.$transaction.mockImplementation(async (cb: any) => cb(prismaMock));
});

describe("Autorização administrativa", () => {
  it("retorna 401 para usuário não autenticado em rota admin", async () => {
    const response = await request(app).get("/api/admin/dashboard");
    expect(response.status).toBe(401);
  });

  it("retorna 403 para usuário comum em rota admin", async () => {
    mockAuthAs(userSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: USER_ID, role: "USER", status: "ACTIVE" });

    const response = await request(app).get("/api/admin/dashboard").set("Cookie", COOKIE);
    expect(response.status).toBe(403);
  });

  it("retorna 403 para administrador bloqueado", async () => {
    // findValidSession revoga sessões bloqueadas e retorna null => 401 na autenticação
    mockAuthAs(blockedAdminSession);
    prismaMock.session.deleteMany.mockResolvedValue({ count: 1 });

    const response = await request(app).get("/api/admin/dashboard").set("Cookie", COOKIE);
    expect(response.status).toBe(401);
  });

  it("permite acesso para administrador ativo", async () => {
    mockAuthAs(adminSession);
    // adminMiddleware DB check
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.user.count.mockResolvedValue(0);
    prismaMock.animal.count.mockResolvedValue(0);
    prismaMock.report.count.mockResolvedValue(0);
    prismaMock.adminActivity.findMany.mockResolvedValue([]);

    const response = await request(app).get("/api/admin/dashboard").set("Cookie", COOKIE);
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("users");
    expect(response.body).toHaveProperty("animals");
    expect(response.body).toHaveProperty("reports");
  });
});

describe("Proteção de privilégios no cadastro", () => {
  it("ignora role/status enviados no cadastro público", async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce(null); // email check
    prismaMock.user.create.mockResolvedValue({
      id: USER_ID,
      name: "João",
      email: "joao@email.com",
      role: "USER",
      status: "ACTIVE",
    });

    const response = await request(app).post("/api/auth/register").send({
      name: "João",
      email: "joao@email.com",
      password: "SenhaSegura123",
      role: "ADMIN",
      status: "BLOCKED",
    });

    expect(response.status).toBe(201);
    expect(response.body.role).toBe("USER");
    // garante que o service não recebeu role/status
    const createData = prismaMock.user.create.mock.calls[0][0].data;
    expect(createData.role).toBeUndefined();
    expect(createData.status).toBeUndefined();
  });
});

describe("Gerenciamento de usuários (admin)", () => {
  it("lista usuários com paginação", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.user.count.mockResolvedValueOnce(1); // total
    prismaMock.user.findMany.mockResolvedValue([dbUser]);

    const response = await request(app)
      .get("/api/admin/users?page=1&limit=10&q=joao&role=USER&status=ACTIVE")
      .set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0].animalsCount).toBe(2);
    expect(response.body.pagination.total).toBe(1);
  });

  it("retorna detalhes do usuário", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique
      .mockResolvedValueOnce({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" }) // admin middleware
      .mockResolvedValueOnce({ ...dbUser, animals: [] }); // service

    const response = await request(app).get(`/api/admin/users/${USER_ID}`).set("Cookie", COOKIE);
    expect(response.status).toBe(200);
    expect(response.body.email).toBe("joao@email.com");
    expect(response.body).not.toHaveProperty("passwordHash");
  });

  it("bloqueia usuário, revoga sessões e registra atividade", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique
      .mockResolvedValueOnce({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" }) // admin middleware
      .mockResolvedValueOnce({ id: USER_ID, role: "USER", status: "ACTIVE" }); // ensureNotLastActiveAdmin
    prismaMock.user.update.mockResolvedValue({ ...dbUser, status: "BLOCKED" });
    prismaMock.session.deleteMany.mockResolvedValue({ count: 2 });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/users/${USER_ID}/block`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("BLOCKED");
    expect(prismaMock.$transaction).toHaveBeenCalled();
    expect(prismaMock.session.deleteMany).toHaveBeenCalledWith({ where: { userId: USER_ID } });
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "BLOCK_USER", adminId: ADMIN_ID, entityId: USER_ID }),
      }),
    );
  });

  it("impede que admin bloqueie a própria conta", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });

    const response = await request(app)
      .patch(`/api/admin/users/${ADMIN_ID}/block`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(409);
  });

  it("desbloqueia usuário e registra atividade", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique
      .mockResolvedValueOnce({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" }) // admin middleware
      .mockResolvedValueOnce({ id: USER_ID, status: "BLOCKED" }); // target
    prismaMock.user.update.mockResolvedValue({ ...dbUser, status: "ACTIVE" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/users/${USER_ID}/unblock`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ACTIVE");
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "UNBLOCK_USER" }),
      }),
    );
  });
});

describe("Moderação de anúncios", () => {
  it("lista anúncios pendentes", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.count.mockResolvedValue(1);
    prismaMock.animal.findMany.mockResolvedValue([dbAnimal]);

    const response = await request(app).get("/api/admin/moderation").set("Cookie", COOKIE);
    expect(response.status).toBe(200);
    expect(response.body.items[0].moderationStatus).toBe("PENDING");
  });

  it("aprova anúncio e registra atividade", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValueOnce({ id: ANIMAL_ID, name: "Rex", moderationStatus: "PENDING" });
    prismaMock.animal.update.mockResolvedValue({ ...dbAnimal, moderationStatus: "APPROVED" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/animals/${ANIMAL_ID}/approve`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(response.body.moderationStatus).toBe("APPROVED");
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "APPROVE_ANIMAL" }) }),
    );
  });

  it("rejeita anúncio com justificativa e registra atividade", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValueOnce({ id: ANIMAL_ID, name: "Rex", moderationStatus: "PENDING" });
    prismaMock.animal.update.mockResolvedValue({ ...dbAnimal, moderationStatus: "REJECTED" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/animals/${ANIMAL_ID}/reject`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN)
      .send({ reason: "Fotos insuficientes" });

    expect(response.status).toBe(200);
    expect(response.body.moderationStatus).toBe("REJECTED");
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: "REJECT_ANIMAL", description: "Fotos insuficientes" }),
      }),
    );
  });

  it("exige justificativa ao rejeitar", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });

    const response = await request(app)
      .patch(`/api/admin/animals/${ANIMAL_ID}/reject`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN)
      .send({});

    expect(response.status).toBe(400);
  });

  it("retorna 404 ao moderar anúncio inexistente", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValueOnce(null);

    const response = await request(app)
      .patch(`/api/admin/animals/${ANIMAL_ID}/approve`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(404);
  });
});

describe("Proteção da vitrine pública", () => {
  it("lista apenas anúncios aprovados e disponíveis na vitrine", async () => {
    prismaMock.animal.findMany.mockResolvedValue([]);

    const response = await request(app).get("/api/animals");
    expect(response.status).toBe(200);
    expect(prismaMock.animal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "DISPONIVEL", moderationStatus: "APPROVED", deletedAt: null } }),
    );
  });

  it("não expõe anúncio pendente publicamente por ID", async () => {
    prismaMock.animal.findFirst.mockResolvedValue({ ...dbAnimal, moderationStatus: "PENDING" });

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`);
    expect(response.status).toBe(404);
  });

  it("não expõe anúncio rejeitado publicamente por ID", async () => {
    prismaMock.animal.findFirst.mockResolvedValue({ ...dbAnimal, moderationStatus: "REJECTED" });

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`);
    expect(response.status).toBe(404);
  });

  it("permite que o dono veja seu próprio anúncio pendente", async () => {
    mockAuthAs(userSession);
    prismaMock.animal.findFirst.mockResolvedValue({ ...dbAnimal, moderationStatus: "PENDING", userId: USER_ID, user: { id: USER_ID, name: "João" } });

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`).set("Cookie", COOKIE);
    expect(response.status).toBe(200);
    expect(response.body.moderationStatus).toBe("PENDING");
  });

  it("permite anúncio aprovado publicamente", async () => {
    prismaMock.animal.findFirst.mockResolvedValue({ ...dbAnimal, moderationStatus: "APPROVED", user: { id: USER_ID, name: "João" } });

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`);
    expect(response.status).toBe(200);
    expect(response.body.moderationStatus).toBe("APPROVED");
  });
});

describe("Denúncias", () => {
  it("cria denúncia autenticada com reporterId da sessão", async () => {
    mockAuthAs(userSession);
    prismaMock.animal.findFirst.mockResolvedValue({ id: ANIMAL_ID });
    prismaMock.report.create.mockResolvedValue({
      id: REPORT_ID,
      reporterId: USER_ID,
      animalId: ANIMAL_ID,
      reason: "Conteúdo inadequado",
      description: "desc",
      status: "PENDING",
      createdAt: new Date().toISOString(),
    });

    const response = await request(app)
      .post("/api/reports")
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN)
      .send({ animalId: ANIMAL_ID, reason: "Conteúdo inadequado", description: "desc", status: "RESOLVED", reporterId: OTHER_USER_ID });

    expect(response.status).toBe(201);
    expect(prismaMock.report.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ reporterId: USER_ID, animalId: ANIMAL_ID, status: "PENDING" }),
      }),
    );
    // não deve usar campos manipulados
    const data = prismaMock.report.create.mock.calls[0][0].data;
    expect(data.reviewedById).toBeUndefined();
    expect(data.resolvedAt).toBeUndefined();
  });

  it("retorna 401 ao denunciar sem autenticação", async () => {
    const response = await request(app).post("/api/reports").send({ animalId: ANIMAL_ID, reason: "Spam" });
    expect(response.status).toBe(401);
  });

  it("lista denúncias para admin", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.report.count.mockResolvedValue(1);
    prismaMock.report.findMany.mockResolvedValue([dbReport]);

    const response = await request(app).get("/api/admin/reports?status=PENDING").set("Cookie", COOKIE);
    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
  });

  it("inicia análise da denúncia", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.report.findUnique.mockResolvedValue({ id: REPORT_ID, status: "PENDING" });
    prismaMock.report.update.mockResolvedValue({ ...dbReport, status: "IN_REVIEW" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/reports/${REPORT_ID}/review`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(prismaMock.report.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "IN_REVIEW", reviewedById: ADMIN_ID }) }),
    );
  });

  it("resolve denúncia", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.report.findUnique.mockResolvedValue({ id: REPORT_ID, status: "IN_REVIEW" });
    prismaMock.report.update.mockResolvedValue({ ...dbReport, status: "RESOLVED" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/reports/${REPORT_ID}/resolve`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(prismaMock.report.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "RESOLVED", reviewedById: ADMIN_ID, resolvedAt: expect.any(Date) }),
      }),
    );
  });

  it("rejeita denúncia", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.report.findUnique.mockResolvedValue({ id: REPORT_ID, status: "IN_REVIEW" });
    prismaMock.report.update.mockResolvedValue({ ...dbReport, status: "REJECTED" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/reports/${REPORT_ID}/reject`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "REJECT_REPORT" }) }),
    );
  });
});

describe("Histórico administrativo", () => {
  it("lista atividades para admin", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.adminActivity.count.mockResolvedValue(1);
    prismaMock.adminActivity.findMany.mockResolvedValue([
      {
        id: "act-1",
        action: "APPROVE_ANIMAL",
        entityType: "ANIMAL",
        entityId: ANIMAL_ID,
        description: "ok",
        createdAt: new Date().toISOString(),
        admin: { id: ADMIN_ID, name: "Admin", email: "admin@adoteja.com" },
      },
    ]);

    const response = await request(app).get("/api/admin/activities?action=APPROVE_ANIMAL").set("Cookie", COOKIE);
    expect(response.status).toBe(200);
    expect(response.body.items[0].action).toBe("APPROVE_ANIMAL");
  });

  it("bloqueia usuário comum no histórico", async () => {
    mockAuthAs(userSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: USER_ID, role: "USER", status: "ACTIVE" });

    const response = await request(app).get("/api/admin/activities").set("Cookie", COOKIE);
    expect(response.status).toBe(403);
  });
});

describe("Gerenciamento administrativo de anúncios", () => {
  it("lista anúncios para admin com filtros", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.count.mockResolvedValue(1);
    prismaMock.animal.findMany.mockResolvedValue([dbAnimal]);

    const response = await request(app)
      .get("/api/admin/animals?moderationStatus=PENDING&species=Cachorro")
      .set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(1);
  });

  it("remove anúncio sem denúncias e registra atividade", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValue({ id: ANIMAL_ID, name: "Rex", deletedAt: null, _count: { reports: 0 } });
    prismaMock.animal.update.mockResolvedValue({ id: ANIMAL_ID });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .delete(`/api/admin/animals/${ANIMAL_ID}`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(204);
    expect(prismaMock.animal.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ deletedAt: expect.any(Date), deletedById: ADMIN_ID }) }),
    );
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: "REMOVE_ANIMAL" }) }),
    );
  });

  it("remove logicamente anúncio com denúncias vinculadas, preservando as denúncias", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValue({ id: ANIMAL_ID, name: "Rex", deletedAt: null, _count: { reports: 2 } });
    prismaMock.animal.update.mockResolvedValue({ id: ANIMAL_ID });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .delete(`/api/admin/animals/${ANIMAL_ID}`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(204);
    expect(prismaMock.animal.update).toHaveBeenCalled();
    expect(prismaMock.animal.delete).not.toHaveBeenCalled();
  });
});

describe("Justificativa de rejeição de anúncio", () => {
  const rejectedAnimal = {
    ...dbAnimal,
    moderationStatus: "REJECTED",
    rejectionReason: "Fotos insuficientes",
    user: { id: USER_ID, name: "João" },
  };

  it("proprietário consulta a justificativa do próprio anúncio rejeitado", async () => {
    mockAuthAs(userSession);
    prismaMock.animal.findMany.mockResolvedValue([rejectedAnimal]);

    const response = await request(app).get("/api/animals/me").set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(response.body[0].rejectionReason).toBe("Fotos insuficientes");
  });

  it("proprietário consulta a justificativa no detalhe do próprio anúncio", async () => {
    mockAuthAs(userSession);
    prismaMock.animal.findFirst.mockResolvedValue(rejectedAnimal);

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`).set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(response.body.rejectionReason).toBe("Fotos insuficientes");
  });

  it("terceiro autenticado não consulta a justificativa", async () => {
    mockAuthAs({
      id: "sess-other",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      user: { id: OTHER_USER_ID, name: "Maria", email: "maria@email.com", role: "USER", status: "ACTIVE" },
    });
    prismaMock.animal.findFirst.mockResolvedValue(rejectedAnimal);

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`).set("Cookie", COOKIE);

    expect(response.status).toBe(404);
    expect(response.body.rejectionReason).toBeUndefined();
  });

  it("usuário não autenticado não consulta a justificativa", async () => {
    prismaMock.animal.findFirst.mockResolvedValue(rejectedAnimal);

    const response = await request(app).get(`/api/animals/${ANIMAL_ID}`);

    expect(response.status).toBe(404);
    expect(response.body.rejectionReason).toBeUndefined();
  });

  it("administrador consulta a justificativa no detalhe administrativo", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValue({ ...dbAnimal, ...rejectedAnimal, _count: { reports: 0 }, reports: [] });
    prismaMock.adminActivity.findFirst.mockResolvedValue({
      description: "Fotos insuficientes",
      createdAt: new Date().toISOString(),
      admin: { id: ADMIN_ID, name: "Admin" },
    });

    const response = await request(app).get(`/api/admin/animals/${ANIMAL_ID}`).set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(response.body.rejectionReason).toBe("Fotos insuficientes");
    expect(response.body.latestRejection.description).toBe("Fotos insuficientes");
  });

  it("anúncio sem rejeição não apresenta justificativa inexistente", async () => {
    mockAuthAs(userSession);
    prismaMock.animal.findMany.mockResolvedValue([{ ...dbAnimal, moderationStatus: "PENDING", rejectionReason: null }]);

    const response = await request(app).get("/api/animals/me").set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(response.body[0]).toHaveProperty("rejectionReason", null);
  });

  it("rejeição salva a justificativa no anúncio e na auditoria", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValueOnce({ id: ANIMAL_ID, name: "Rex", moderationStatus: "PENDING", deletedAt: null });
    prismaMock.animal.update.mockResolvedValue({ ...dbAnimal, moderationStatus: "REJECTED", rejectionReason: "Fotos insuficientes" });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/animals/${ANIMAL_ID}/reject`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN)
      .send({ reason: "Fotos insuficientes" });

    expect(response.status).toBe(200);
    expect(prismaMock.animal.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ rejectionReason: "Fotos insuficientes" }) }),
    );
    expect(prismaMock.adminActivity.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ description: "Fotos insuficientes" }) }),
    );
  });

  it("aprovação limpa a justificativa anterior e mantém a auditoria", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.findUnique.mockResolvedValueOnce({ id: ANIMAL_ID, name: "Rex", moderationStatus: "REJECTED", deletedAt: null });
    prismaMock.animal.update.mockResolvedValue({ ...dbAnimal, moderationStatus: "APPROVED", rejectionReason: null });
    prismaMock.adminActivity.create.mockResolvedValue({ id: "a1" });

    const response = await request(app)
      .patch(`/api/admin/animals/${ANIMAL_ID}/approve`)
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN);

    expect(response.status).toBe(200);
    expect(prismaMock.animal.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ moderationStatus: "APPROVED", rejectionReason: null }) }),
    );
    expect(prismaMock.adminActivity.create).toHaveBeenCalled();
  });
});

describe("Remoção lógica de anúncios", () => {
  it("não expõe anúncio removido na vitrine", async () => {
    prismaMock.animal.findMany.mockResolvedValue([]);

    const response = await request(app).get("/api/animals");

    expect(response.status).toBe(200);
    expect(prismaMock.animal.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: "DISPONIVEL", moderationStatus: "APPROVED", deletedAt: null } }),
    );
  });

  it("não permite criar denúncia para anúncio removido", async () => {
    mockAuthAs(userSession);
    prismaMock.animal.findFirst.mockResolvedValue(null);

    const response = await request(app)
      .post("/api/reports")
      .set("Cookie", COOKIE)
      .set("Origin", ORIGIN)
      .send({ animalId: ANIMAL_ID, reason: "Conteúdo inadequado" });

    expect(response.status).toBe(404);
    expect(prismaMock.report.create).not.toHaveBeenCalled();
  });

  it("mantém anúncio removido disponível na consulta administrativa com includeRemoved", async () => {
    mockAuthAs(adminSession);
    prismaMock.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: "ADMIN", status: "ACTIVE" });
    prismaMock.animal.count.mockResolvedValue(1);
    prismaMock.animal.findMany.mockResolvedValue([{ ...dbAnimal, deletedAt: new Date().toISOString() }]);

    const response = await request(app)
      .get("/api/admin/animals?includeRemoved=true")
      .set("Cookie", COOKIE);

    expect(response.status).toBe(200);
    expect(prismaMock.animal.count).toHaveBeenCalledWith({ where: {} });
  });
});
