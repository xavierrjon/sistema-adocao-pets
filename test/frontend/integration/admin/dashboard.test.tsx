import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import { makeAdminDashboard } from "@test/fixtures/admin";
import AdminDashboardPage from "@/app/admin/page";
import { getAdminDashboard } from "@/services/admin/dashboard";

vi.mock("@/services/admin/dashboard", () => ({
  getAdminDashboard: vi.fn(),
}));

const mockedGetDashboard = vi.mocked(getAdminDashboard);

beforeEach(() => {
  mockedGetDashboard.mockReset();
  mockedGetDashboard.mockResolvedValue(makeAdminDashboard());
});

describe("Página administrativa — Dashboard", () => {
  it("exibe o carregamento enquanto busca os indicadores", () => {
    mockedGetDashboard.mockReturnValue(new Promise(() => {}));

    render(<AdminDashboardPage />);

    expect(screen.getAllByText("Carregando indicadores...").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });

  it("renderiza indicadores de usuários, anúncios, denúncias e atividades recentes", async () => {
    render(<AdminDashboardPage />);

    const usersSection = (await screen.findByRole("heading", { name: "Usuários" })).closest(
      "section",
    )!;
    expect(within(usersSection).getByText("Total de usuários")).toBeInTheDocument();
    expect(within(usersSection).getByText("12")).toBeInTheDocument();
    expect(within(usersSection).getByText("10")).toBeInTheDocument();
    expect(within(usersSection).getByText("2")).toBeInTheDocument();

    const animalsSection = screen.getByRole("heading", { name: "Anúncios" }).closest("section")!;
    expect(within(animalsSection).getByText("Pendentes de moderação")).toBeInTheDocument();
    expect(within(animalsSection).getByText("3")).toBeInTheDocument();
    expect(within(animalsSection).getByText("Disponíveis para adoção")).toBeInTheDocument();
    expect(within(animalsSection).getByText("Em processo de adoção")).toBeInTheDocument();
    expect(within(animalsSection).getByText("Adotados")).toBeInTheDocument();

    const reportsSection = screen.getByRole("heading", { name: "Denúncias" }).closest("section")!;
    expect(within(reportsSection).getByText("Total de denúncias")).toBeInTheDocument();
    expect(within(reportsSection).getByText("Denúncias em análise")).toBeInTheDocument();
    expect(within(reportsSection).getByText("Denúncias resolvidas")).toBeInTheDocument();
    expect(within(reportsSection).getByText("Denúncias rejeitadas")).toBeInTheDocument();

    const activitiesSection = screen
      .getByRole("heading", { name: "Atividades recentes" })
      .closest("section")!;
    expect(within(activitiesSection).getByText("Anúncio rejeitado")).toBeInTheDocument();
    expect(
      screen.getByText(/Fotos insuficientes para avaliação/),
    ).toBeInTheDocument();
    expect(activitiesSection.textContent).toContain("Admin Joana");
    expect(activitiesSection.textContent).toContain("Anúncio");

    expect(screen.getByRole("link", { name: "Ver fila de moderação" })).toHaveAttribute(
      "href",
      "/admin/moderation",
    );
    expect(screen.getByRole("link", { name: "Ver histórico completo" })).toHaveAttribute(
      "href",
      "/admin/activity",
    );
  });

  it("exibe estado vazio de atividades recentes", async () => {
    mockedGetDashboard.mockResolvedValue(
      makeAdminDashboard({ recentActivities: [] }),
    );

    render(<AdminDashboardPage />);

    expect(
      await screen.findByText("Nenhuma atividade administrativa registrada ainda."),
    ).toBeInTheDocument();
  });

  it("exibe erro amigável e permite tentar novamente", async () => {
    mockedGetDashboard.mockRejectedValueOnce(new ApiError("erro interno", 500));
    const user = userEvent.setup();

    render(<AdminDashboardPage />);

    expect(
      await screen.findByText("Não foi possível carregar o dashboard."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ocorreu um erro interno no servidor. Tente novamente em instantes."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByText("Total de usuários")).toBeInTheDocument();
    expect(mockedGetDashboard).toHaveBeenCalledTimes(2);
  });

  it("orienta novo login quando a sessão expira (401)", async () => {
    mockedGetDashboard.mockRejectedValueOnce(new ApiError("Sessão expirada.", 401));

    render(<AdminDashboardPage />);

    expect(
      await screen.findByText("Sua sessão expirou. Entre novamente para continuar."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar novamente" })).toHaveAttribute(
      "href",
      "/login?next=%2Fadmin",
    );
  });
});
