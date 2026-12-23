import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import { makeAnimal } from "@test/fixtures/animals";
import AnimalDetailsPage from "@/app/animais/[id]/page";

const navigationMocks = vi.hoisted(() => ({
  params: { id: "animal-1" } as { id: string },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/animais/animal-1",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => navigationMocks.params,
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    const { fill, priority, ...rest } = props;
    return <img {...rest} />;
  },
}));

const authMocks = vi.hoisted(() => ({
  user: { id: "owner-1", name: "Maria Silva", email: "maria@adoteja.test" } as
    | { id: string; name: string; email: string }
    | null,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: authMocks.user,
    isAuthenticated: authMocks.user !== null,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/animals/AdoptionContact", () => ({
  AdoptionContact: () => <div data-testid="adoption-contact" />,
}));

vi.mock("@/components/animals/ShareAnimal", () => ({
  ShareAnimal: () => <button type="button">Compartilhar</button>,
}));

vi.mock("@/services/animals", () => ({
  getAnimalById: vi.fn(),
}));

import { getAnimalById } from "@/services/animals";

const mockedGetAnimalById = vi.mocked(getAnimalById);

beforeEach(() => {
  navigationMocks.params = { id: "animal-1" };
  authMocks.user = { id: "owner-1", name: "Maria Silva", email: "maria@adoteja.test" };
  mockedGetAnimalById.mockReset();
});

describe("Detalhes do animal - moderação para o proprietário", () => {
  it("mostra seção de moderação quando o dono visualiza anúncio pendente", async () => {
    mockedGetAnimalById.mockResolvedValue(
      makeAnimal({ id: "animal-1", name: "Luna", userId: "owner-1", moderationStatus: "PENDING" }),
    );

    render(<AnimalDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Status da publicação" })).toBeInTheDocument();
    expect(screen.getByText("Em análise")).toBeInTheDocument();
    expect(
      screen.getByText(/Nossa equipe está verificando as informações antes de disponibilizá-lo publicamente/i),
    ).toBeInTheDocument();
  });

  it("mostra seção de moderação quando o anúncio foi aprovado", async () => {
    mockedGetAnimalById.mockResolvedValue(
      makeAnimal({ id: "animal-1", name: "Luna", userId: "owner-1", moderationStatus: "APPROVED" }),
    );

    render(<AnimalDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Status da publicação" })).toBeInTheDocument();
    expect(screen.getByText("Aprovado")).toBeInTheDocument();
    expect(
      screen.getByText("Seu anúncio foi aprovado e está disponível para os demais usuários."),
    ).toBeInTheDocument();
  });

  it("mostra justificativa quando o anúncio foi rejeitado", async () => {
    mockedGetAnimalById.mockResolvedValue(
      makeAnimal({
        id: "animal-1",
        name: "Luna",
        userId: "owner-1",
        moderationStatus: "REJECTED",
        rejectionReason: "As fotos não permitem identificar o animal com clareza.",
      }),
    );

    render(<AnimalDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Status da publicação" })).toBeInTheDocument();
    expect(screen.getByText("Rejeitado")).toBeInTheDocument();
    expect(screen.getByText("Motivo da rejeição")).toBeInTheDocument();
    expect(
      screen.getByText("As fotos não permitem identificar o animal com clareza."),
    ).toBeInTheDocument();
  });

  it("mostra mensagem neutra quando rejeitado sem justificativa", async () => {
    mockedGetAnimalById.mockResolvedValue(
      makeAnimal({
        id: "animal-1",
        name: "Luna",
        userId: "owner-1",
        moderationStatus: "REJECTED",
        rejectionReason: null,
      }),
    );

    render(<AnimalDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Status da publicação" })).toBeInTheDocument();
    expect(
      screen.getByText("Não há uma justificativa disponível para este anúncio."),
    ).toBeInTheDocument();
  });

  it("não mostra seção de moderação para usuário que não é dono", async () => {
    authMocks.user = { id: "other-user", name: "Outra Pessoa", email: "outra@adoteja.test" };
    mockedGetAnimalById.mockResolvedValue(
      makeAnimal({
        id: "animal-1",
        name: "Luna",
        userId: "owner-1",
        moderationStatus: "APPROVED",
        rejectionReason: null,
      }),
    );

    render(<AnimalDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Luna" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Status da publicação" })).not.toBeInTheDocument();
    expect(screen.queryByText("Motivo da rejeição")).not.toBeInTheDocument();
  });

  it("não mostra seção de moderação quando status de moderação está ausente", async () => {
    mockedGetAnimalById.mockResolvedValue(makeAnimal({ id: "animal-1", name: "Luna", userId: "owner-1" }));

    render(<AnimalDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Luna" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Status da publicação" })).not.toBeInTheDocument();
  });

  it("mantém tratamento de erro quando a API falha", async () => {
    mockedGetAnimalById.mockRejectedValue(new ApiError("Erro interno", 500));

    render(<AnimalDetailsPage />);

    expect(
      await screen.findByText("Não foi possível carregar os detalhes do animal."),
    ).toBeInTheDocument();
  });
});
