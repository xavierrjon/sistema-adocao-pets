import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeAnimal } from "@test/fixtures/animals";
import MyAnimalsPage from "@/app/meus-animais/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/meus-animais",
  useSearchParams: () => new URLSearchParams(),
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

import { deleteAnimal, listMyAnimals, updateAnimal } from "@/services/animals";

const mockedListMyAnimals = vi.mocked(listMyAnimals);
const mockedDeleteAnimal = vi.mocked(deleteAnimal);
const mockedUpdateAnimal = vi.mocked(updateAnimal);

const animals = [
  makeAnimal({ id: "pending-1", name: "Luna", moderationStatus: "PENDING" }),
  makeAnimal({ id: "approved-1", name: "Milo", moderationStatus: "APPROVED" }),
  makeAnimal({
    id: "rejected-1",
    name: "Nina",
    moderationStatus: "REJECTED",
    rejectionReason: "Fotos pouco nítidas.",
  }),
];

function namesInList(): string[] {
  return within(screen.getByRole("list")).getAllByRole("heading").map((heading) => heading.textContent ?? "");
}

beforeEach(() => {
  mockedListMyAnimals.mockReset();
  mockedListMyAnimals.mockResolvedValue(animals);
  mockedDeleteAnimal.mockReset();
  mockedDeleteAnimal.mockResolvedValue(undefined);
  mockedUpdateAnimal.mockReset();
});

describe("Meus animais - filtros frontend", () => {
  it("exibe Todos por padrão com contadores coerentes e indicação visual", async () => {
    render(<MyAnimalsPage />);

    await screen.findByText("Luna");

    const all = screen.getByRole("button", { name: /Todos/ });
    const attention = screen.getByRole("button", { name: /Precisam de atenção/ });
    const published = screen.getByRole("button", { name: /Publicados/ });

    expect(all).toHaveAttribute("aria-pressed", "true");
    expect(attention).toHaveAttribute("aria-pressed", "false");
    expect(published).toHaveAttribute("aria-pressed", "false");
    expect(all).toHaveTextContent("3");
    expect(attention).toHaveTextContent("2");
    expect(published).toHaveTextContent("1");
    expect(namesInList()).toEqual(["Luna", "Milo", "Nina"]);
    expect(screen.getByRole("group", { name: "Filtrar anúncios" })).toHaveClass("flex-wrap");
    expect(mockedListMyAnimals).toHaveBeenCalledTimes(1);
  });

  it("filtra Precisam de atenção para PENDING e REJECTED sem novas requisições", async () => {
    const user = userEvent.setup();
    render(<MyAnimalsPage />);

    await screen.findByText("Luna");
    await user.click(screen.getByRole("button", { name: /Precisam de atenção/ }));

    expect(namesInList()).toEqual(["Luna", "Nina"]);
    expect(screen.queryByRole("heading", { name: "Milo" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Precisam de atenção/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: /Todos/ })).toHaveAttribute("aria-pressed", "false");
    expect(mockedListMyAnimals).toHaveBeenCalledTimes(1);
  });

  it("filtra Publicados para APPROVED e mantém o controle de adoção", async () => {
    const user = userEvent.setup();
    render(<MyAnimalsPage />);

    await screen.findByText("Luna");
    await user.click(screen.getByRole("button", { name: /Publicados/ }));

    expect(namesInList()).toEqual(["Milo"]);
    const card = screen.getByRole("heading", { name: "Milo" }).closest("li")!;
    expect(within(card).getByRole("combobox", { name: "Status de adoção" })).toBeInTheDocument();
    expect(mockedListMyAnimals).toHaveBeenCalledTimes(1);
  });

  it("mostra estado vazio apropriado em Publicados quando não há aprovados", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({ id: "p", name: "Luna", moderationStatus: "PENDING" }),
      makeAnimal({ id: "r", name: "Nina", moderationStatus: "REJECTED" }),
    ]);
    const user = userEvent.setup();
    render(<MyAnimalsPage />);

    await screen.findByText("Luna");
    await user.click(screen.getByRole("button", { name: /Publicados/ }));

    expect(screen.getByText("Nenhum anúncio publicado ainda")).toBeInTheDocument();
    expect(screen.getByText("Quando um anúncio for aprovado, ele aparecerá aqui.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver todos os anúncios" }));
    expect(namesInList()).toEqual(["Luna", "Nina"]);
    expect(mockedListMyAnimals).toHaveBeenCalledTimes(1);
  });

  it("mostra estado vazio apropriado em Precisam de atenção quando todos estão aprovados", async () => {
    mockedListMyAnimals.mockResolvedValue([
      makeAnimal({ id: "a", name: "Milo", moderationStatus: "APPROVED" }),
    ]);
    const user = userEvent.setup();
    render(<MyAnimalsPage />);

    await screen.findByText("Milo");
    await user.click(screen.getByRole("button", { name: /Precisam de atenção/ }));

    expect(screen.getByText("Nenhum anúncio precisa de atenção")).toBeInTheDocument();
    expect(
      screen.getByText("Seus anúncios em análise ou rejeitados aparecerão aqui."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ver todos os anúncios" }));
    expect(namesInList()).toEqual(["Milo"]);
  });

  it("atualiza contagens e itens visíveis após excluir um anúncio", async () => {
    const user = userEvent.setup();
    render(<MyAnimalsPage />);

    await screen.findByText("Luna");
    await user.click(screen.getByRole("button", { name: /Precisam de atenção/ }));
    expect(namesInList()).toEqual(["Luna", "Nina"]);

    await user.click(screen.getByRole("button", { name: "Excluir anúncio de Nina" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Excluir" }));

    await screen.findByText("Anúncio excluído com sucesso.");
    expect(namesInList()).toEqual(["Luna"]);
    expect(screen.getByRole("button", { name: /Todos/ })).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: /Precisam de atenção/ })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: /Publicados/ })).toHaveTextContent("1");
    expect(mockedDeleteAnimal).toHaveBeenCalledWith("rejected-1");
  });

  it("mantém a confirmação de exclusão antes de remover o anúncio", async () => {
    const user = userEvent.setup();
    render(<MyAnimalsPage />);

    await screen.findByText("Luna");
    await user.click(screen.getByRole("button", { name: "Excluir anúncio de Luna" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/removerá o anúncio da sua conta/i)).toBeInTheDocument();
    expect(mockedDeleteAnimal).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole("button", { name: "Excluir" }));
    expect(mockedDeleteAnimal).toHaveBeenCalledWith("pending-1");
  });
});
