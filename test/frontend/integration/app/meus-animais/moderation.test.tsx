import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeAnimal } from "@test/fixtures/animals";
import MyAnimalsPage from "@/app/meus-animais/page";

const navigationMocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/meus-animais",
  useSearchParams: () => navigationMocks.searchParams,
  useParams: () => ({}),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: { id: "user-1", name: "Maria Silva", email: "maria@adoteja.test" },
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/services/animals", () => ({
  listMyAnimals: vi.fn(),
  deleteAnimal: vi.fn(),
  updateAnimal: vi.fn(),
}));

import { listMyAnimals } from "@/services/animals";

const mockedListMyAnimals = vi.mocked(listMyAnimals);

beforeEach(() => {
  navigationMocks.searchParams = new URLSearchParams();
  mockedListMyAnimals.mockReset();
});

describe("Meus animais - moderação", () => {
  it("exibe selo e painel específicos para anúncio em análise, sem controle de adoção", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({ id: "a-pending", name: "Luna", moderationStatus: "PENDING" }),
    ]);

    render(<MyAnimalsPage />);

    const card = (await screen.findByRole("heading", { name: "Luna" })).closest("li")!;
    expect(within(card).getByText("Em análise").closest("span")).toHaveClass(
      "bg-process/10",
      "text-process",
    );
    expect(
      within(card).getByText(
        "Seu anúncio está em análise pela equipe do AdoteJá. Assim que a avaliação for concluída, o resultado aparecerá aqui.",
      ),
    ).toBeInTheDocument();
    expect(within(card).queryByRole("combobox")).not.toBeInTheDocument();
    expect(within(card).queryByText("Status de adoção")).not.toBeInTheDocument();
    expect(within(card).queryByText("Disponível para adoção")).not.toBeInTheDocument();
  });

  it("exibe selo verde, confirmação e faixa de adoção somente em APPROVED", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({ id: "a-approved", name: "Milo", moderationStatus: "APPROVED", status: "DISPONIVEL" }),
    ]);

    render(<MyAnimalsPage />);

    const card = (await screen.findByRole("heading", { name: "Milo" })).closest("li")!;
    expect(within(card).getByText("Aprovado").closest("span")).toHaveClass(
      "bg-available/10",
      "text-available",
    );
    expect(
      within(card).getByText("Seu anúncio foi aprovado e está publicado na plataforma."),
    ).toBeInTheDocument();
    expect(within(card).getByText("Status de adoção")).toBeInTheDocument();
    expect(within(card).getByRole("combobox", { name: "Status de adoção" })).toHaveValue(
      "DISPONIVEL",
    );
    expect(within(card).queryByText("Motivo da rejeição")).not.toBeInTheDocument();
  });

  it("exibe aviso de visibilidade e justificativa em REJECTED, ocultando adoção", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({
        id: "a-rejected",
        name: "Nina",
        moderationStatus: "REJECTED",
        rejectionReason: "A descrição não contém informações suficientes sobre o animal.",
      }),
    ]);

    render(<MyAnimalsPage />);

    const card = (await screen.findByRole("heading", { name: "Nina" })).closest("li")!;
    expect(within(card).getByText("Rejeitado").closest("span")).toHaveClass("bg-red-50", "text-red-700");
    expect(within(card).getByText("Motivo da rejeição")).toBeInTheDocument();
    expect(
      within(card).getByText("Este anúncio não está visível para adotantes."),
    ).toBeInTheDocument();
    expect(
      within(card).getByText("A descrição não contém informações suficientes sobre o animal."),
    ).toBeInTheDocument();
    expect(within(card).queryByRole("combobox")).not.toBeInTheDocument();
    expect(within(card).queryByText("Status de adoção")).not.toBeInTheDocument();
    expect(within(card).queryByText("Disponível para adoção")).not.toBeInTheDocument();
  });

  it("exibe mensagem neutra quando anúncio rejeitado não tem justificativa", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({
        id: "a-rejected-old",
        name: "Toto",
        moderationStatus: "REJECTED",
        rejectionReason: null,
      }),
    ]);

    render(<MyAnimalsPage />);

    const card = (await screen.findByRole("heading", { name: "Toto" })).closest("li")!;
    expect(within(card).getByText("Rejeitado")).toBeInTheDocument();
    expect(
      within(card).getByText("Não há uma justificativa disponível para este anúncio."),
    ).toBeInTheDocument();
  });

  it("não exibe o status de adoção quando o anúncio está pendente", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({
        id: "a-mixed",
        name: "Bidu",
        moderationStatus: "PENDING",
        status: "EM_PROCESSO",
      }),
    ]);

    render(<MyAnimalsPage />);

    const card = (await screen.findByRole("heading", { name: "Bidu" })).closest("li")!;
    expect(within(card).getByText("Em análise")).toBeInTheDocument();
    expect(within(card).queryByText("Em processo de adoção")).not.toBeInTheDocument();
    expect(within(card).queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("não exibe selo de moderação quando o status está ausente (legado), preservando adoção", async () => {
    mockedListMyAnimals.mockResolvedValue([makeAnimal({ id: "legacy", name: "SemStatus" })]);

    render(<MyAnimalsPage />);

    const card = (await screen.findByRole("heading", { name: "SemStatus" })).closest("li")!;
    expect(within(card).queryByText(/^Em análise$|^Aprovado$|^Rejeitado$/)).not.toBeInTheDocument();
    expect(within(card).getByRole("combobox", { name: "Status de adoção" })).toBeInTheDocument();
  });
});

describe("Meus animais - atualização da moderação", () => {
  it("exibe status atualizado após nova consulta", async () => {
    mockedListMyAnimals.mockResolvedValueOnce([
      makeAnimal({ id: "a-refresh", name: "Luna", moderationStatus: "PENDING" }),
    ]);

    const { unmount } = render(<MyAnimalsPage />);
    const card = (await screen.findByRole("heading", { name: "Luna" })).closest("li")!;
    expect(within(card).getByText("Em análise")).toBeInTheDocument();

    unmount();

    mockedListMyAnimals.mockResolvedValueOnce([
      makeAnimal({
        id: "a-refresh",
        name: "Luna",
        moderationStatus: "REJECTED",
        rejectionReason: "Faltam informações de contato válidas.",
      }),
    ]);

    render(<MyAnimalsPage />);
    const updatedCard = (await screen.findByRole("heading", { name: "Luna" })).closest("li")!;
    expect(within(updatedCard).getByText("Rejeitado")).toBeInTheDocument();
    expect(
      within(updatedCard).getByText("Faltam informações de contato válidas."),
    ).toBeInTheDocument();
  });
});
