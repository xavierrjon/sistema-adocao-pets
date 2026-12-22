import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import { getAdminDashboard } from "@/services/admin/dashboard";
import {
  approveAdminAnimal,
  getAdminAnimal,
  listAdminAnimals,
  listPendingModeration,
  rejectAdminAnimal,
  removeAdminAnimal,
} from "@/services/admin/animals";
import {
  getAdminReport,
  listAdminReports,
  rejectAdminReport,
  resolveAdminReport,
  reviewAdminReport,
} from "@/services/admin/reports";
import {
  blockAdminUser,
  getAdminUser,
  listAdminUsers,
  unblockAdminUser,
} from "@/services/admin/users";
import { listAdminActivities } from "@/services/admin/activities";
import { makeAdminDashboard, makeAdminReport } from "@test/fixtures/admin";

const fetchMock = vi.fn();

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(jsonResponse({}));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("serviços administrativos", () => {
  it("busca o dashboard em GET /admin/dashboard com credenciais", async () => {
    const dashboard = makeAdminDashboard();
    fetchMock.mockResolvedValue(jsonResponse(dashboard));

    await expect(getAdminDashboard()).resolves.toEqual(dashboard);

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/dashboard",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("monta a consulta de usuários ignorando filtros vazios", async () => {
    await listAdminUsers({
      page: 2,
      limit: 10,
      q: "maria",
      role: "ADMIN",
      status: "ACTIVE",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/users?page=2&limit=10&q=maria&role=ADMIN&status=ACTIVE",
      expect.objectContaining({ credentials: "include" }),
    );

    fetchMock.mockClear();
    await listAdminUsers({ q: "   ", role: undefined, status: undefined });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/users",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("codifica o id em detalhes e ações de usuário", async () => {
    await getAdminUser("abc/def");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/users/abc%2Fdef",
      expect.objectContaining({ credentials: "include" }),
    );

    await blockAdminUser("user-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/users/user-1/block",
      expect.objectContaining({ method: "PATCH", credentials: "include" }),
    );

    await unblockAdminUser("user-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/users/user-1/unblock",
      expect.objectContaining({ method: "PATCH", credentials: "include" }),
    );
  });

  it("consulta anúncios com filtros, moderação e remoção lógica", async () => {
    await listAdminAnimals({
      page: 1,
      limit: 10,
      q: "amber",
      species: "Gato",
      status: "DISPONIVEL",
      moderationStatus: "PENDING",
      includeRemoved: true,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/animals?page=1&limit=10&q=amber&species=Gato&status=DISPONIVEL&moderationStatus=PENDING&includeRemoved=true",
      expect.objectContaining({ credentials: "include" }),
    );

    fetchMock.mockClear();
    await listPendingModeration({ page: 2, limit: 10, q: "gato" });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/moderation?page=2&limit=10&q=gato",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("busca detalhes, aprova, rejeita com justificativa e remove anúncio", async () => {
    await getAdminAnimal("animal-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/animals/animal-1",
      expect.objectContaining({ credentials: "include" }),
    );

    await approveAdminAnimal("animal-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/animals/animal-1/approve",
      expect.objectContaining({ method: "PATCH", credentials: "include" }),
    );

    await rejectAdminAnimal("animal-1", "Fotos insuficientes");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/animals/animal-1/reject",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ reason: "Fotos insuficientes" }),
        credentials: "include",
      }),
    );

    fetchMock.mockResolvedValueOnce(jsonResponse(undefined, 204));
    await expect(removeAdminAnimal("animal-1")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/animals/animal-1",
      expect.objectContaining({ method: "DELETE", credentials: "include" }),
    );
  });

  it("consulta denúncias com filtros e executa transições de status", async () => {
    await listAdminReports({
      page: 1,
      limit: 10,
      status: "IN_REVIEW",
      reason: "maus",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/reports?page=1&limit=10&status=IN_REVIEW&reason=maus&dateFrom=2026-12-01&dateTo=2026-12-31",
      expect.objectContaining({ credentials: "include" }),
    );

    await getAdminReport("report-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/reports/report-1",
      expect.objectContaining({ credentials: "include" }),
    );

    await reviewAdminReport("report-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/reports/report-1/review",
      expect.objectContaining({ method: "PATCH", credentials: "include" }),
    );

    await resolveAdminReport("report-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/reports/report-1/resolve",
      expect.objectContaining({ method: "PATCH", credentials: "include" }),
    );

    await rejectAdminReport("report-1");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "http://localhost:3001/api/admin/reports/report-1/reject",
      expect.objectContaining({ method: "PATCH", credentials: "include" }),
    );
  });

  it("consulta o histórico de atividades com filtros", async () => {
    await listAdminActivities({
      page: 1,
      limit: 10,
      adminId: "admin-1",
      entityType: "ANIMAL",
      action: "REJECT",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-31",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3001/api/admin/activities?page=1&limit=10&adminId=admin-1&entityType=ANIMAL&action=REJECT&dateFrom=2026-12-01&dateTo=2026-12-31",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("propaga a mensagem de conflito da API", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "Anúncio já está aprovado." }, 409),
    );

    await expect(approveAdminAnimal("animal-1")).rejects.toMatchObject({
      status: 409,
      message: "Anúncio já está aprovado.",
    });

    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: "Denúncia já está resolvida." }, 409),
    );
    await expect(resolveAdminReport(makeAdminReport().id)).rejects.toBeInstanceOf(ApiError);
  });
});
