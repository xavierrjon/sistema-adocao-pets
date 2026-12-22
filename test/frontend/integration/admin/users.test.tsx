import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import {
  ADMIN_ID,
  ANIMAL_ID,
  USER_ID,
  makeAdminUser,
  makeAdminUserDetails,
  makePaginated,
} from "@test/fixtures/admin";
import type { AuthUser } from "@/types/auth";
import AdminUsersPage from "@/app/admin/users/page";
import AdminUserDetailsPage from "@/app/admin/users/[id]/page";
import {
  blockAdminUser,
  getAdminUser,
  listAdminUsers,
  unblockAdminUser,
} from "@/services/admin/users";

const navigationMocks = vi.hoisted(() => ({
  id: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/users",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ id: navigationMocks.id }),
}));

const authMocks = vi.hoisted(() => ({
  user: null as AuthUser | null,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: authMocks.user,
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/services/admin/users", () => ({
  listAdminUsers: vi.fn(),
  getAdminUser: vi.fn(),
  blockAdminUser: vi.fn(),
  unblockAdminUser: vi.fn(),
}));

const mockedListUsers = vi.mocked(listAdminUsers);
const mockedGetUser = vi.mocked(getAdminUser);
const mockedBlockUser = vi.mocked(blockAdminUser);
const mockedUnblockUser = vi.mocked(unblockAdminUser);

const currentAdmin = makeAdminUser({
  id: ADMIN_ID,
  name: "Admin Joana",
  email: "admin@adoteja.test",
  role: "ADMIN",
});
const regularUser = makeAdminUser();
const users = [currentAdmin, regularUser];

beforeEach(() => {
  navigationMocks.id = USER_ID;
  authMocks.user = {
    id: ADMIN_ID,
    name: "Admin Joana",
    email: "admin@adoteja.test",
    role: "ADMIN",
    status: "ACTIVE",
  };
  mockedListUsers.mockReset();
  mockedListUsers.mockResolvedValue(
    makePaginated(users, { total: 12, page: 1, limit: 10, totalPages: 2, hasNextPage: true }),
  );
  mockedGetUser.mockReset();
  mockedGetUser.mockResolvedValue(
    makeAdminUserDetails({
      animalsCount: 2,
      deletedAnimalsCount: 1,
      animals: [
        {
          id: ANIMAL_ID,
          name: "Amber",
          species: "Gato",
          status: "DISPONIVEL",
          moderationStatus: "REJECTED",
          rejectionReason: "Fotos insuficientes para avaliação.",
          deletedAt: null,
          createdAt: "2026-12-01T12:00:00.000Z",
          city: "São Paulo",
          state: "SP",
          imageUrl: null,
        },
      ],
    }),
  );
  mockedBlockUser.mockReset();
  mockedBlockUser.mockResolvedValue(
    makeAdminUser({ status: "BLOCKED", updatedAt: "2026-12-21T12:00:00.000Z" }),
  );
  mockedUnblockUser.mockReset();
  mockedUnblockUser.mockResolvedValue(makeAdminUser({ status: "ACTIVE" }));
});

describe("Página administrativa — lista de usuários", () => {
  it("exibe carregamento, lista usuários e desabilita auto-bloqueio", async () => {
    mockedListUsers.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = render(<AdminUsersPage />);

    expect(screen.getByText("Carregando usuários...")).toBeInTheDocument();
    unmount();

    render(<AdminUsersPage />);

    expect(await screen.findByText("Maria Silva")).toBeInTheDocument();
    expect(screen.getByText("Admin Joana")).toBeInTheDocument();
    expect(screen.getAllByText("Ativo").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: "Ver detalhes de Maria Silva" })).toHaveAttribute(
      "href",
      `/admin/users/${USER_ID}`,
    );
    expect(screen.getByRole("button", { name: "Bloquear Admin Joana" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Bloquear Maria Silva" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Próxima página" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
  });

  it("aplica filtros, busca com debounce e paginação", async () => {
    const user = userEvent.setup();
    render(<AdminUsersPage />);
    await screen.findByText("Maria Silva");

    await user.selectOptions(screen.getByLabelText("Papel"), "ADMIN");
    await waitFor(() => {
      expect(mockedListUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ role: "ADMIN", page: 1 }),
      );
    });

    await user.selectOptions(screen.getByLabelText("Status"), "BLOCKED");
    await waitFor(() => {
      expect(mockedListUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: "BLOCKED", page: 1 }),
      );
    });

    await user.type(screen.getByLabelText("Pesquisar usuários"), "maria");
    await waitFor(
      () => {
        expect(mockedListUsers).toHaveBeenLastCalledWith(
          expect.objectContaining({ q: "maria", page: 1 }),
        );
      },
      { timeout: 1500 },
    );

    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    await waitFor(() => {
      expect(mockedListUsers).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });

    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    await waitFor(() => {
      expect(mockedListUsers).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, q: undefined, role: undefined, status: undefined }),
      );
    });
  });

  it("bloqueia usuário após confirmação e atualiza a linha", async () => {
    const user = userEvent.setup();
    render(<AdminUsersPage />);
    await screen.findByText("Maria Silva");

    await user.click(screen.getByRole("button", { name: "Bloquear Maria Silva" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Bloquear usuário")).toBeInTheDocument();
    expect(within(dialog).getByText(/todas as sessões ativas serão encerradas/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Bloquear" }));

    await waitFor(() => {
      expect(mockedBlockUser).toHaveBeenCalledWith(USER_ID);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByText(
        'Usuário "Maria Silva" bloqueado com sucesso. As sessões ativas foram encerradas.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Desbloquear Maria Silva" })).toBeInTheDocument();
  });

  it("exibe conflito do backend dentro do diálogo e mantém o usuário", async () => {
    mockedBlockUser.mockRejectedValueOnce(
      new ApiError("Você não pode bloquear a própria conta.", 409),
    );
    const user = userEvent.setup();
    render(<AdminUsersPage />);
    await screen.findByText("Maria Silva");

    await user.click(screen.getByRole("button", { name: "Bloquear Maria Silva" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Bloquear" }));

    expect(
      await within(dialog).findByText("Você não pode bloquear a própria conta."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bloquear Maria Silva" })).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("exibe estado vazio quando não há usuários", async () => {
    mockedListUsers.mockResolvedValue(makePaginated([]));

    render(<AdminUsersPage />);

    expect(await screen.findByText("Nenhum usuário cadastrado ainda")).toBeInTheDocument();
  });

  it("exibe erro amigável e permite tentar novamente", async () => {
    mockedListUsers.mockRejectedValueOnce(new ApiError("stack trace", 500));
    const user = userEvent.setup();
    render(<AdminUsersPage />);

    expect(
      await screen.findByText("Não foi possível carregar os usuários."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ocorreu um erro interno no servidor. Tente novamente em instantes."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Maria Silva")).toBeInTheDocument();
  });
});

describe("Página administrativa — detalhes do usuário", () => {
  it("exibe dados da conta, anúncios, justificativa e link do anúncio", async () => {
    render(<AdminUserDetailsPage />);

    expect(await screen.findByRole("heading", { name: "Maria Silva" })).toBeInTheDocument();
    expect(screen.getByText("Anúncios removidos por este usuário")).toBeInTheDocument();
    expect(screen.getByText(/Justificativa de rejeição:/)).toBeInTheDocument();
    expect(screen.getByText(/Fotos insuficientes para avaliação\./)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver anúncio de Amber" })).toHaveAttribute(
      "href",
      `/admin/animals/${ANIMAL_ID}`,
    );
    expect(screen.getByRole("link", { name: "Voltar para usuários" })).toHaveAttribute(
      "href",
      "/admin/users",
    );
  });

  it("bloqueia o usuário na página de detalhes e atualiza o status", async () => {
    const user = userEvent.setup();
    render(<AdminUserDetailsPage />);
    await screen.findByRole("heading", { name: "Maria Silva" });

    await user.click(screen.getByRole("button", { name: "Bloquear Maria Silva" }));
    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Bloquear" }));

    await waitFor(() => {
      expect(mockedBlockUser).toHaveBeenCalledWith(USER_ID);
    });
    expect(
      await screen.findByRole("button", { name: "Desbloquear Maria Silva" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Bloqueado")).toBeInTheDocument();
    expect(
      screen.getByText(
        'Usuário "Maria Silva" bloqueado com sucesso. As sessões ativas foram encerradas.',
      ),
    ).toBeInTheDocument();
  });

  it("exibe estado de usuário não encontrado (404)", async () => {
    mockedGetUser.mockRejectedValue(new ApiError("Usuário não encontrado.", 404));

    render(<AdminUserDetailsPage />);

    expect(
      await screen.findByRole("heading", { name: "Usuário não encontrado" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("O usuário informado não existe ou foi removido."),
    ).toBeInTheDocument();
    const backLinks = screen.getAllByRole("link", { name: "Voltar para usuários" });
    expect(backLinks.length).toBeGreaterThan(0);
    for (const link of backLinks) {
      expect(link).toHaveAttribute("href", "/admin/users");
    }
  });
});
