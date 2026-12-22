import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import {
  ANIMAL_ID,
  REPORT_ID,
  USER_ID,
  makeAdminAnimal,
  makeAdminAnimalDetails,
  makePaginated,
} from "@test/fixtures/admin";
import AdminAnimalsPage from "@/app/admin/animals/page";
import AdminAnimalDetailsPage from "@/app/admin/animals/[id]/page";
import {
  getAdminAnimal,
  listAdminAnimals,
  removeAdminAnimal,
} from "@/services/admin/animals";

const navigationMocks = vi.hoisted(() => ({
  id: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/animals",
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

const mockedListAnimals = vi.mocked(listAdminAnimals);
const mockedGetAnimal = vi.mocked(getAdminAnimal);
const mockedRemoveAnimal = vi.mocked(removeAdminAnimal);

const animal = makeAdminAnimal();

beforeEach(() => {
  navigationMocks.id = ANIMAL_ID;
  mockedListAnimals.mockReset();
  mockedListAnimals.mockResolvedValue(
    makePaginated([animal], {
      total: 12,
      page: 1,
      limit: 10,
      totalPages: 2,
      hasNextPage: true,
    }),
  );
  mockedGetAnimal.mockReset();
  mockedGetAnimal.mockResolvedValue(
    makeAdminAnimalDetails({
      moderationStatus: "REJECTED",
      rejectionReason: "Fotos insuficientes para avaliação.",
      reportsCount: 1,
      latestRejection: {
        description: "Fotos insuficientes para avaliação.",
        createdAt: "2026-12-20T14:30:00.000Z",
        admin: { id: "11111111-1111-4111-8111-111111111111", name: "Admin Joana" },
      },
      reports: [
        {
          id: REPORT_ID,
          reason: "Maus-tratos",
          status: "PENDING",
          createdAt: "2026-12-10T12:00:00.000Z",
          resolvedAt: null,
          reporter: {
            id: "66666666-6666-4666-8666-666666666666",
            name: "João Denunciante",
            email: "joao@adoteja.test",
          },
        },
      ],
    }),
  );
  mockedRemoveAnimal.mockReset();
  mockedRemoveAnimal.mockResolvedValue(undefined);
});

describe("Página administrativa — lista de anúncios", () => {
  it("lista anúncios com responsável, status e link de detalhes", async () => {
    render(<AdminAnimalsPage />);

    expect(await screen.findByText("Amber")).toBeInTheDocument();
    expect(screen.getByText("Gato · SRD")).toBeInTheDocument();
    expect(screen.getByText("São Paulo - SP")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Maria Silva" })).toHaveAttribute(
      "href",
      `/admin/users/${USER_ID}`,
    );
    expect(screen.getByRole("link", { name: "Ver detalhes de Amber" })).toHaveAttribute(
      "href",
      `/admin/animals/${ANIMAL_ID}`,
    );
    expect(screen.getByRole("button", { name: "Remover" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima página" })).toBeEnabled();
  });

  it("exibe carregamento e estado vazio", async () => {
    mockedListAnimals.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = render(<AdminAnimalsPage />);
    expect(screen.getByText("Carregando anúncios...")).toBeInTheDocument();
    unmount();

    mockedListAnimals.mockResolvedValue(makePaginated([]));
    render(<AdminAnimalsPage />);
    expect(await screen.findByText("Nenhum anúncio cadastrado ainda")).toBeInTheDocument();
  });

  it("aplica busca, filtros e paginação", async () => {
    const user = userEvent.setup();
    render(<AdminAnimalsPage />);
    await screen.findByText("Amber");

    await user.selectOptions(screen.getByLabelText("Espécie"), "Gato");
    await waitFor(() => {
      expect(mockedListAnimals).toHaveBeenLastCalledWith(
        expect.objectContaining({ species: "Gato", page: 1 }),
      );
    });

    await user.selectOptions(screen.getByLabelText("Status de adoção"), "ADOTADO");
    await waitFor(() => {
      expect(mockedListAnimals).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "ADOTADO", page: 1 }),
      );
    });

    await user.selectOptions(screen.getByLabelText("Status de moderação"), "PENDING");
    await waitFor(() => {
      expect(mockedListAnimals).toHaveBeenLastCalledWith(
        expect.objectContaining({ moderationStatus: "PENDING", page: 1 }),
      );
    });

    await user.click(screen.getByLabelText("Incluir removidos"));
    await waitFor(() => {
      expect(mockedListAnimals).toHaveBeenLastCalledWith(
        expect.objectContaining({ includeRemoved: true, page: 1 }),
      );
    });

    await user.type(screen.getByLabelText("Pesquisar anúncios"), "amber");
    await waitFor(
      () => {
        expect(mockedListAnimals).toHaveBeenLastCalledWith(
          expect.objectContaining({ q: "amber", page: 1 }),
        );
      },
      { timeout: 1500 },
    );

    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    await waitFor(() => {
      expect(mockedListAnimals).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });
  });

  it("remove anúncio logicamente após confirmação e recarrega a lista", async () => {
    const user = userEvent.setup();
    render(<AdminAnimalsPage />);
    await screen.findByText("Amber");

    await user.click(screen.getByRole("button", { name: "Remover" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Remover anúncio" })).toBeInTheDocument();
    expect(within(dialog).getByText(/remoção\s+é lógica/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Remover anúncio" }));

    await waitFor(() => {
      expect(mockedRemoveAnimal).toHaveBeenCalledWith(ANIMAL_ID);
    });
    await waitFor(() => {
      expect(mockedListAnimals).toHaveBeenCalledTimes(2);
    });
    expect(
      screen.getByText(
        'Anúncio "Amber" removido. O anúncio deixou de aparecer publicamente; o histórico e as denúncias foram preservados.',
      ),
    ).toBeInTheDocument();
  });

  it("exibe erro de conflito no diálogo de remoção", async () => {
    mockedRemoveAnimal.mockRejectedValueOnce(
      new ApiError("Anúncio já foi removido.", 409),
    );
    const user = userEvent.setup();
    render(<AdminAnimalsPage />);
    await screen.findByText("Amber");

    await user.click(screen.getByRole("button", { name: "Remover" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Remover anúncio" }));

    expect(await within(dialog).findByText("Anúncio já foi removido.")).toBeInTheDocument();
    expect(mockedListAnimals).toHaveBeenCalledTimes(1);
  });

  it("exibe erro de carregamento e permite tentar novamente", async () => {
    mockedListAnimals.mockRejectedValueOnce(new ApiError("offline", 0));
    const user = userEvent.setup();
    render(<AdminAnimalsPage />);

    expect(
      await screen.findByText(
        "Não foi possível se comunicar com a API. Verifique sua conexão e tente novamente.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Amber")).toBeInTheDocument();
  });
});

describe("Página administrativa — detalhes do anúncio", () => {
  it("exibe dados completos, moderação, denúncias e justificativa", async () => {
    render(<AdminAnimalDetailsPage />);

    expect(await screen.findByRole("heading", { level: 1, name: "Amber" })).toBeInTheDocument();
    expect(screen.getByText("Gatinha dócil e carinhosa que procura um novo lar.")).toBeInTheDocument();
    expect(screen.getByText("Maria Silva")).toBeInTheDocument();
    expect(screen.getByText("Fotos insuficientes para avaliação.")).toBeInTheDocument();
    expect(screen.getByText(/Última rejeição na auditoria/)).toBeInTheDocument();
    expect(screen.getByText("Maus-tratos")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver denúncia" })).toHaveAttribute(
      "href",
      `/admin/reports/${REPORT_ID}`,
    );
    expect(screen.getByRole("link", { name: "Voltar para anúncios" })).toHaveAttribute(
      "href",
      "/admin/animals",
    );
    expect(screen.getByRole("button", { name: "Remover anúncio" })).toBeInTheDocument();
  });

  it("remove o anúncio na página de detalhes e recarrega", async () => {
    mockedGetAnimal
      .mockResolvedValueOnce(makeAdminAnimalDetails())
      .mockResolvedValueOnce(
        makeAdminAnimalDetails({
          deletedAt: "2026-12-21T12:00:00.000Z",
          deletedBy: {
            id: "11111111-1111-4111-8111-111111111111",
            name: "Admin Joana",
            email: "admin@adoteja.test",
          },
        }),
      );
    const user = userEvent.setup();
    render(<AdminAnimalDetailsPage />);
    await screen.findByRole("heading", { level: 1, name: "Amber" });

    await user.click(screen.getByRole("button", { name: "Remover anúncio" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Remover anúncio" }));

    await waitFor(() => {
      expect(mockedRemoveAnimal).toHaveBeenCalledWith(ANIMAL_ID);
    });
    await waitFor(() => {
      expect(mockedGetAnimal).toHaveBeenCalledTimes(2);
    });
    expect(
      await screen.findByText(/Anúncio removido logicamente em/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover anúncio" })).not.toBeInTheDocument();
  });

  it("oculta ações para anúncio já removido e mostra auditoria da remoção", async () => {
    mockedGetAnimal.mockResolvedValue(
      makeAdminAnimalDetails({
        deletedAt: "2026-12-21T12:00:00.000Z",
        deletedBy: {
          id: "11111111-1111-4111-8111-111111111111",
          name: "Admin Joana",
          email: "admin@adoteja.test",
        },
      }),
    );

    render(<AdminAnimalDetailsPage />);

    expect(await screen.findByText(/por Admin Joana/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover anúncio" })).not.toBeInTheDocument();
  });

  it("exibe estado de anúncio não encontrado (404)", async () => {
    mockedGetAnimal.mockRejectedValue(new ApiError("Animal não encontrado.", 404));

    render(<AdminAnimalDetailsPage />);

    expect(
      await screen.findByRole("heading", { name: "Anúncio não encontrado" }),
    ).toBeInTheDocument();
    const backLinks = screen.getAllByRole("link", { name: "Voltar para anúncios" });
    expect(backLinks.length).toBeGreaterThan(0);
    for (const link of backLinks) {
      expect(link).toHaveAttribute("href", "/admin/animals");
    }
  });
});
