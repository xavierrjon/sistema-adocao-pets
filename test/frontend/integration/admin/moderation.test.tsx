import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import {
  ANIMAL_ID,
  makeAdminAnimal,
  makeAdminAnimalDetails,
  makePaginated,
} from "@test/fixtures/admin";
import AdminModerationPage from "@/app/admin/moderation/page";
import AdminModerationDetailsPage from "@/app/admin/moderation/[id]/page";
import {
  approveAdminAnimal,
  getAdminAnimal,
  listPendingModeration,
  rejectAdminAnimal,
} from "@/services/admin/animals";

const navigationMocks = vi.hoisted(() => ({
  id: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/moderation",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: navigationMocks.id }),
}));

vi.mock("@/services/admin/animals", () => ({
  listAdminAnimals: vi.fn(),
  listPendingModeration: vi.fn(),
  getAdminAnimal: vi.fn(),
  approveAdminAnimal: vi.fn(),
  rejectAdminAnimal: vi.fn(),
  removeAdminAnimal: vi.fn(),
}));

const mockedListPending = vi.mocked(listPendingModeration);
const mockedGetAnimal = vi.mocked(getAdminAnimal);
const mockedApproveAnimal = vi.mocked(approveAdminAnimal);
const mockedRejectAnimal = vi.mocked(rejectAdminAnimal);

const pendingAnimal = makeAdminAnimal({
  moderationStatus: "PENDING",
  reportsCount: 1,
});

beforeEach(() => {
  navigationMocks.id = ANIMAL_ID;
  mockedListPending.mockReset();
  mockedListPending.mockResolvedValue(
    makePaginated([pendingAnimal], {
      total: 12,
      page: 1,
      limit: 10,
      totalPages: 2,
      hasNextPage: true,
    }),
  );
  mockedGetAnimal.mockReset();
  mockedGetAnimal.mockResolvedValue(
    makeAdminAnimalDetails({ moderationStatus: "PENDING" }),
  );
  mockedApproveAnimal.mockReset();
  mockedApproveAnimal.mockResolvedValue(
    makeAdminAnimal({ moderationStatus: "APPROVED", rejectionReason: null }),
  );
  mockedRejectAnimal.mockReset();
  mockedRejectAnimal.mockResolvedValue(
    makeAdminAnimal({
      moderationStatus: "REJECTED",
      rejectionReason: "Fotos ruins",
    }),
  );
});

describe("Página administrativa — fila de moderação", () => {
  it("lista anúncios pendentes com link para análise", async () => {
    render(<AdminModerationPage />);

    expect(await screen.findByText("Amber")).toBeInTheDocument();
    expect(screen.getByText("Gato · SRD")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Maria Silva" })).toHaveAttribute(
      "href",
      `/admin/users/${pendingAnimal.userId}`,
    );
    expect(screen.getByRole("link", { name: "Analisar anúncio de Amber" })).toHaveAttribute(
      "href",
      `/admin/moderation/${ANIMAL_ID}`,
    );
    expect(screen.getByRole("button", { name: "Próxima página" })).toBeEnabled();
  });

  it("exibe carregamento, vazio e erro com nova tentativa", async () => {
    mockedListPending.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = render(<AdminModerationPage />);
    expect(screen.getByText("Carregando fila de moderação...")).toBeInTheDocument();
    unmount();

    mockedListPending.mockResolvedValueOnce(makePaginated([]));
    const emptyRender = render(<AdminModerationPage />);
    expect(await screen.findByText("Fila de moderação vazia")).toBeInTheDocument();
    emptyRender.unmount();

    mockedListPending.mockRejectedValueOnce(new ApiError("erro", 500));
    const user = userEvent.setup();
    render(<AdminModerationPage />);
    expect(
      await screen.findByText("Não foi possível carregar a fila de moderação."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Amber")).toBeInTheDocument();
  });

  it("busca com debounce e pagina a fila", async () => {
    const user = userEvent.setup();
    render(<AdminModerationPage />);
    await screen.findByText("Amber");

    await user.type(screen.getByLabelText("Pesquisar na fila"), "amber");
    await waitFor(
      () => {
        expect(mockedListPending).toHaveBeenLastCalledWith(
          expect.objectContaining({ q: "amber", page: 1 }),
        );
      },
      { timeout: 1500 },
    );

    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    await waitFor(() => {
      expect(mockedListPending).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });
  });
});

describe("Página administrativa — análise de moderação", () => {
  it("exibe detalhes pendentes com ações de aprovar e rejeitar", async () => {
    render(<AdminModerationDetailsPage />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Amber" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aprovar anúncio" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Rejeitar anúncio" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar para moderação" })).toHaveAttribute(
      "href",
      "/admin/moderation",
    );
  });

  it("aprova o anúncio após confirmação e atualiza o status", async () => {
    const user = userEvent.setup();
    render(<AdminModerationDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Amber" });

    await user.click(screen.getByRole("button", { name: "Aprovar anúncio" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Aprovar anúncio" })).toBeInTheDocument();
    expect(within(dialog).getByText(/O status de adoção não é alterado/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Aprovar anúncio" }));

    await waitFor(() => {
      expect(mockedApproveAnimal).toHaveBeenCalledWith(ANIMAL_ID);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText('Anúncio "Amber" aprovado com sucesso.')).toBeInTheDocument();
    expect(await screen.findAllByText("Aprovado")).not.toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Aprovar anúncio" })).not.toBeInTheDocument();
  });

  it("exibe conflito ao aprovar dentro do diálogo", async () => {
    mockedApproveAnimal.mockRejectedValueOnce(
      new ApiError("Anúncio já está aprovado.", 409),
    );
    const user = userEvent.setup();
    render(<AdminModerationDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Amber" });

    await user.click(screen.getByRole("button", { name: "Aprovar anúncio" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Aprovar anúncio" }));

    expect(
      await within(dialog).findByText("Anúncio já está aprovado."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("valida a justificativa, rejeita com o motivo informado e exibe a justificativa", async () => {
    const user = userEvent.setup();
    render(<AdminModerationDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Amber" });

    await user.click(screen.getByRole("button", { name: "Rejeitar anúncio" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Rejeitar anúncio" })).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Rejeitar anúncio" }));
    expect(
      within(dialog).getByText("Informe uma justificativa com pelo menos 3 caracteres."),
    ).toBeInTheDocument();
    expect(mockedRejectAnimal).not.toHaveBeenCalled();

    await user.type(
      within(dialog).getByLabelText(/Justificativa da rejeição/),
      "  Fotos ruins  ",
    );
    await user.click(within(dialog).getByRole("button", { name: "Rejeitar anúncio" }));

    await waitFor(() => {
      expect(mockedRejectAnimal).toHaveBeenCalledWith(ANIMAL_ID, "Fotos ruins");
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByText(
        'Anúncio "Amber" rejeitado. A justificativa foi salva e está disponível ao proprietário.',
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText("Fotos ruins")).toBeInTheDocument();
    expect(screen.getAllByText("Rejeitado").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Rejeitar anúncio" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aprovar anúncio" })).toBeInTheDocument();
  });

  it("exibe erro de validação da API no campo de justificativa", async () => {
    mockedRejectAnimal.mockRejectedValueOnce(
      new ApiError("Dados inválidos.", 400, [
        { field: "reason", message: "Justificativa inválida pelo servidor." },
      ]),
    );
    const user = userEvent.setup();
    render(<AdminModerationDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Amber" });

    await user.click(screen.getByRole("button", { name: "Rejeitar anúncio" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText(/Justificativa da rejeição/), "Fotos");
    await user.click(within(dialog).getByRole("button", { name: "Rejeitar anúncio" }));

    expect(
      await within(dialog).findByText("Justificativa inválida pelo servidor."),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("exibe estado de anúncio não encontrado (404)", async () => {
    mockedGetAnimal.mockRejectedValue(new ApiError("Animal não encontrado.", 404));

    render(<AdminModerationDetailsPage />);

    expect(
      await screen.findByRole("heading", { name: "Anúncio não encontrado" }),
    ).toBeInTheDocument();
    const backLinks = screen.getAllByRole("link", { name: "Voltar para moderação" });
    expect(backLinks.length).toBeGreaterThan(0);
    for (const link of backLinks) {
      expect(link).toHaveAttribute("href", "/admin/moderation");
    }
  });
});
