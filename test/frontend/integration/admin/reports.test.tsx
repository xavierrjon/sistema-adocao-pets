import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import {
  ADMIN_ID,
  ANIMAL_ID,
  REPORT_ID,
  USER_ID,
  makeAdminReport,
  makePaginated,
} from "@test/fixtures/admin";
import AdminReportsPage from "@/app/admin/reports/page";
import AdminReportDetailsPage from "@/app/admin/reports/[id]/page";
import {
  getAdminReport,
  listAdminReports,
  rejectAdminReport,
  resolveAdminReport,
  reviewAdminReport,
} from "@/services/admin/reports";

const navigationMocks = vi.hoisted(() => ({
  id: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/reports",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: navigationMocks.id }),
}));

vi.mock("@/services/admin/reports", () => ({
  listAdminReports: vi.fn(),
  getAdminReport: vi.fn(),
  reviewAdminReport: vi.fn(),
  resolveAdminReport: vi.fn(),
  rejectAdminReport: vi.fn(),
}));

const mockedListReports = vi.mocked(listAdminReports);
const mockedGetReport = vi.mocked(getAdminReport);
const mockedReviewReport = vi.mocked(reviewAdminReport);
const mockedResolveReport = vi.mocked(resolveAdminReport);
const mockedRejectReport = vi.mocked(rejectAdminReport);

const pendingReport = makeAdminReport();
const reviewer = {
  id: ADMIN_ID,
  name: "Admin Joana",
  email: "admin@adoteja.test",
};

beforeEach(() => {
  navigationMocks.id = REPORT_ID;
  mockedListReports.mockReset();
  mockedListReports.mockResolvedValue(
    makePaginated(
      [
        pendingReport,
        makeAdminReport({
          id: "77777777-7777-4777-8777-777777777777",
          reason: "Anúncio falso",
          description: null,
          status: "RESOLVED",
          resolvedAt: "2026-12-18T12:00:00.000Z",
          animal: {
            ...pendingReport.animal,
            id: "88888888-8888-4888-8888-888888888888",
            name: "Toby",
            deletedAt: "2026-12-15T12:00:00.000Z",
          },
        }),
      ],
      { total: 12, page: 1, limit: 10, totalPages: 2, hasNextPage: true },
    ),
  );
  mockedGetReport.mockReset();
  mockedGetReport.mockResolvedValue(pendingReport);
  mockedReviewReport.mockReset();
  mockedReviewReport.mockResolvedValue(
    makeAdminReport({ status: "IN_REVIEW", reviewedBy: reviewer }),
  );
  mockedResolveReport.mockReset();
  mockedResolveReport.mockResolvedValue(
    makeAdminReport({
      status: "RESOLVED",
      resolvedAt: "2026-12-21T12:00:00.000Z",
      reviewedBy: reviewer,
    }),
  );
  mockedRejectReport.mockReset();
  mockedRejectReport.mockResolvedValue(
    makeAdminReport({
      status: "REJECTED",
      resolvedAt: "2026-12-21T12:00:00.000Z",
      reviewedBy: reviewer,
    }),
  );
});

describe("Página administrativa — lista de denúncias", () => {
  it("lista denúncias com animal, denunciante, status e remoção lógica", async () => {
    render(<AdminReportsPage />);

    expect(await screen.findByText("Maus-tratos")).toBeInTheDocument();
    expect(screen.getByText("O anúncio parece suspeito.")).toBeInTheDocument();
    expect(screen.getByText("Amber")).toBeInTheDocument();
    expect(screen.getAllByText("João Denunciante").length).toBe(2);
    expect(screen.getByText("Anúncio falso")).toBeInTheDocument();
    expect(screen.getByText("Sem descrição")).toBeInTheDocument();
    expect(screen.getByText("Removido")).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Pendente")).toBeInTheDocument();
    expect(within(table).getByText("Resolvida")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Ver detalhes da denúncia de Amber" }),
    ).toHaveAttribute("href", `/admin/reports/${REPORT_ID}`);
    expect(screen.getByRole("button", { name: "Próxima página" })).toBeEnabled();
  });

  it("exibe carregamento, estado vazio e erro com nova tentativa", async () => {
    mockedListReports.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = render(<AdminReportsPage />);
    expect(screen.getByText("Carregando denúncias...")).toBeInTheDocument();
    unmount();

    mockedListReports.mockResolvedValueOnce(makePaginated([]));
    const emptyRender = render(<AdminReportsPage />);
    expect(await screen.findByText("Nenhuma denúncia registrada")).toBeInTheDocument();
    emptyRender.unmount();

    mockedListReports.mockRejectedValueOnce(new ApiError("erro", 500));
    const user = userEvent.setup();
    render(<AdminReportsPage />);
    expect(
      await screen.findByText("Não foi possível carregar as denúncias."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Maus-tratos")).toBeInTheDocument();
  });

  it("aplica filtros de status, motivo, datas e paginação", async () => {
    const user = userEvent.setup();
    render(<AdminReportsPage />);
    await screen.findByText("Maus-tratos");

    await user.selectOptions(screen.getByLabelText("Status"), "IN_REVIEW");
    await waitFor(() => {
      expect(mockedListReports).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "IN_REVIEW", page: 1 }),
      );
    });

    await user.type(screen.getByLabelText("Motivo da denúncia"), "maus");
    await waitFor(
      () => {
        expect(mockedListReports).toHaveBeenLastCalledWith(
          expect.objectContaining({ reason: "maus", page: 1 }),
        );
      },
      { timeout: 1500 },
    );

    fireEvent.change(screen.getByLabelText("Registrada a partir de"), {
      target: { value: "2026-12-01" },
    });
    await waitFor(() => {
      expect(mockedListReports).toHaveBeenLastCalledWith(
        expect.objectContaining({ dateFrom: "2026-12-01", page: 1 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Registrada até"), {
      target: { value: "2026-12-31" },
    });
    await waitFor(() => {
      expect(mockedListReports).toHaveBeenLastCalledWith(
        expect.objectContaining({ dateTo: "2026-12-31", page: 1 }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    await waitFor(() => {
      expect(mockedListReports).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });

    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    await waitFor(() => {
      expect(mockedListReports).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 1,
          status: undefined,
          reason: undefined,
          dateFrom: undefined,
          dateTo: undefined,
        }),
      );
    });
  });
});

describe("Página administrativa — detalhes da denúncia", () => {
  it("exibe dados completos, vínculos e ações disponíveis para denúncia pendente", async () => {
    render(<AdminReportDetailsPage />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Maus-tratos" }),
    ).toBeInTheDocument();
    expect(screen.getByText("O anúncio parece suspeito.")).toBeInTheDocument();
    expect(screen.getByText("João Denunciante")).toBeInTheDocument();
    expect(screen.getByText("joao@adoteja.test")).toBeInTheDocument();
    expect(screen.getByText("Ainda não revisada por um administrador.")).toBeInTheDocument();
    expect(screen.getByText("Ainda não finalizada")).toBeInTheDocument();
    expect(screen.getByText("Sem foto cadastrada")).toBeInTheDocument();
    expect(screen.getByText("Maria Silva")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver anúncio no painel" })).toHaveAttribute(
      "href",
      `/admin/animals/${ANIMAL_ID}`,
    );
    expect(screen.getByRole("link", { name: "Ver usuário" })).toHaveAttribute(
      "href",
      `/admin/users/${USER_ID}`,
    );
    expect(screen.getByRole("button", { name: "Marcar em análise" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resolver denúncia" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rejeitar denúncia" })).toBeInTheDocument();
  });

  it("renderiza imagem real do anúncio quando cadastrada", async () => {
    mockedGetReport.mockResolvedValue(
      makeAdminReport({
        animal: {
          ...pendingReport.animal,
          imageUrl: "https://res.cloudinary.com/exemplo/amber.jpg",
        },
      }),
    );

    render(<AdminReportDetailsPage />);

    const image = await screen.findByAltText("Foto de Amber");
    expect(image).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/exemplo/amber.jpg",
    );
    expect(screen.queryByText("Sem foto cadastrada")).not.toBeInTheDocument();
  });

  it("marca denúncia pendente como em análise e atualiza as ações", async () => {
    const user = userEvent.setup();
    render(<AdminReportDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Maus-tratos" });

    await user.click(screen.getByRole("button", { name: "Marcar em análise" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Marcar denúncia em análise")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Marcar em análise" }));

    await waitFor(() => {
      expect(mockedReviewReport).toHaveBeenCalledWith(REPORT_ID);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Denúncia marcada como em análise.")).toBeInTheDocument();
    expect(await screen.findByText("Em análise")).toBeInTheDocument();
    expect(screen.getByText("Admin Joana")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar em análise" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resolver denúncia" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rejeitar denúncia" })).toBeInTheDocument();
  });

  it("resolve denúncia após confirmação e bloqueia novas ações", async () => {
    const user = userEvent.setup();
    render(<AdminReportDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Maus-tratos" });

    await user.click(screen.getByRole("button", { name: "Resolver denúncia" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Resolver denúncia" })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Resolver denúncia" }));

    await waitFor(() => {
      expect(mockedResolveReport).toHaveBeenCalledWith(REPORT_ID);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Denúncia resolvida com sucesso.")).toBeInTheDocument();
    expect(await screen.findByText("Resolvida")).toBeInTheDocument();
    expect(
      screen.getByText("Esta denúncia já foi finalizada e não permite novas ações administrativas."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resolver denúncia" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rejeitar denúncia" })).not.toBeInTheDocument();
  });

  it("rejeita denúncia após confirmação e bloqueia novas ações", async () => {
    const user = userEvent.setup();
    render(<AdminReportDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Maus-tratos" });

    await user.click(screen.getByRole("button", { name: "Rejeitar denúncia" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Rejeitar denúncia" })).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Rejeitar denúncia" }));

    await waitFor(() => {
      expect(mockedRejectReport).toHaveBeenCalledWith(REPORT_ID);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Denúncia rejeitada.")).toBeInTheDocument();
    expect(await screen.findByText("Rejeitada")).toBeInTheDocument();
    expect(
      screen.getByText("Esta denúncia já foi finalizada e não permite novas ações administrativas."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resolver denúncia" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Rejeitar denúncia" })).not.toBeInTheDocument();
  });

  it("exibe conflito do backend no diálogo e mantém a denúncia pendente", async () => {
    mockedResolveReport.mockRejectedValueOnce(
      new ApiError("Denúncia já está resolvida.", 409),
    );
    const user = userEvent.setup();
    render(<AdminReportDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Maus-tratos" });

    await user.click(screen.getByRole("button", { name: "Resolver denúncia" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Resolver denúncia" }));

    expect(
      await within(dialog).findByText("Denúncia já está resolvida."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Pendente")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resolver denúncia" })).toBeInTheDocument();
  });

  it("exibe apenas resolver/rejeitar quando a denúncia já está em análise", async () => {
    mockedGetReport.mockResolvedValue(
      makeAdminReport({ status: "IN_REVIEW", reviewedBy: reviewer }),
    );

    render(<AdminReportDetailsPage />);

    expect(await screen.findByText("Em análise")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar em análise" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resolver denúncia" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rejeitar denúncia" })).toBeInTheDocument();
  });

  it("exibe estado de denúncia não encontrada (404)", async () => {
    mockedGetReport.mockRejectedValue(new ApiError("Denúncia não encontrada.", 404));

    render(<AdminReportDetailsPage />);

    expect(
      await screen.findByRole("heading", { name: "Denúncia não encontrada" }),
    ).toBeInTheDocument();
    const backLinks = screen.getAllByRole("link", { name: "Voltar para denúncias" });
    expect(backLinks.length).toBeGreaterThan(0);
    for (const link of backLinks) {
      expect(link).toHaveAttribute("href", "/admin/reports");
    }
  });
});
