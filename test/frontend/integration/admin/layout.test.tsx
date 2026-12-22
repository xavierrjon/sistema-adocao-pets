import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminRoute } from "@/components/admin/AdminRoute";
import { AdminShell } from "@/components/admin/AdminShell";
import { SiteChrome } from "@/components/layout/SiteChrome";
import type { AuthUser } from "@/types/auth";

const navigationMocks = vi.hoisted(() => ({
  pathname: "/admin/users",
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: navigationMocks.replace,
    push: navigationMocks.push,
    back: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => navigationMocks.pathname,
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

const authMocks = vi.hoisted(() => ({
  user: null as AuthUser | null,
  isAuthenticated: false,
  isLoading: false,
  logout: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({
    user: authMocks.user,
    isAuthenticated: authMocks.isAuthenticated,
    isLoading: authMocks.isLoading,
    login: vi.fn(),
    register: vi.fn(),
    logout: authMocks.logout,
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/layout/Navbar", () => ({
  Navbar: () => <div data-testid="public-navbar" />,
}));

vi.mock("@/components/layout/AppFooter", () => ({
  AppFooter: ({ children }: { children: React.ReactNode }) => (
    <footer data-testid="public-footer">{children}</footer>
  ),
}));

vi.mock("@/components/layout/Footer", () => ({
  Footer: () => <div data-testid="public-footer-content" />,
}));

const adminUser: AuthUser = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Admin Joana",
  email: "admin@adoteja.test",
  role: "ADMIN",
  status: "ACTIVE",
};

beforeEach(() => {
  navigationMocks.pathname = "/admin/users";
  navigationMocks.replace.mockReset();
  navigationMocks.push.mockReset();
  authMocks.user = null;
  authMocks.isAuthenticated = false;
  authMocks.isLoading = false;
  authMocks.logout.mockReset();
  authMocks.logout.mockResolvedValue(undefined);
});

describe("AdminRoute", () => {
  it("mostra carregamento enquanto verifica a sessão", () => {
    authMocks.isLoading = true;

    render(
      <AdminRoute>
        <p>Conteúdo administrativo</p>
      </AdminRoute>,
    );

    expect(screen.getByText("Verificando sua sessão administrativa...")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo administrativo")).not.toBeInTheDocument();
  });

  it("redireciona visitante não autenticado para o login com next", () => {
    render(
      <AdminRoute>
        <p>Conteúdo administrativo</p>
      </AdminRoute>,
    );

    expect(navigationMocks.replace).toHaveBeenCalledWith("/login?next=%2Fadmin%2Fusers");
    expect(screen.queryByText("Conteúdo administrativo")).not.toBeInTheDocument();
  });

  it("nega acesso a usuário sem papel de administrador", () => {
    authMocks.user = { ...adminUser, role: "USER" };
    authMocks.isAuthenticated = true;

    render(
      <AdminRoute>
        <p>Conteúdo administrativo</p>
      </AdminRoute>,
    );

    expect(screen.getByText("Acesso negado")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo administrativo")).not.toBeInTheDocument();
  });

  it("nega acesso a administrador bloqueado", () => {
    authMocks.user = { ...adminUser, status: "BLOCKED" };
    authMocks.isAuthenticated = true;

    render(
      <AdminRoute>
        <p>Conteúdo administrativo</p>
      </AdminRoute>,
    );

    expect(screen.getByText("Acesso negado")).toBeInTheDocument();
    expect(
      screen.getByText("Sua conta está bloqueada e não pode acessar a área administrativa."),
    ).toBeInTheDocument();
  });

  it("renderiza o conteúdo para administrador ativo", () => {
    authMocks.user = adminUser;
    authMocks.isAuthenticated = true;

    render(
      <AdminRoute>
        <p>Conteúdo administrativo</p>
      </AdminRoute>,
    );

    expect(screen.getByText("Conteúdo administrativo")).toBeInTheDocument();
    expect(navigationMocks.replace).not.toHaveBeenCalled();
  });
});

describe("AdminShell", () => {
  beforeEach(() => {
    authMocks.user = adminUser;
    authMocks.isAuthenticated = true;
    navigationMocks.pathname = "/admin/users";
  });

  it("exibe navegação administrativa com item ativo e dados do administrador", () => {
    render(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Navegação administrativa" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Dashboard",
      "Usuários",
      "Anúncios",
      "Moderação",
      "Denúncias",
      "Histórico de atividades",
    ]);
    expect(within(nav).getByRole("link", { name: "Usuários" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(screen.getByText("Admin Joana")).toBeInTheDocument();
    expect(screen.getByText("admin@adoteja.test")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo")).toBeInTheDocument();
  });

  it("abre e fecha o menu mobile acessível", async () => {
    const user = userEvent.setup();
    render(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
    );

    const openButton = screen.getByRole("button", { name: "Abrir menu administrativo" });
    expect(openButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog", { name: "Menu administrativo" })).not.toBeInTheDocument();

    await user.click(openButton);

    const dialog = screen.getByRole("dialog", { name: "Menu administrativo" });
    expect(openButton).toHaveAttribute("aria-expanded", "true");
    expect(dialog).toHaveAttribute("id", "admin-mobile-menu");
    expect(within(dialog).getByRole("navigation", { name: "Navegação administrativa (mobile)" })).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Fechar menu" }));
    expect(screen.queryByRole("dialog", { name: "Menu administrativo" })).not.toBeInTheDocument();
  });

  it("encerra a sessão e redireciona para o site público", async () => {
    const user = userEvent.setup();
    render(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
    );

    await user.click(screen.getByRole("button", { name: "Sair" }));

    await waitFor(() => {
      expect(authMocks.logout).toHaveBeenCalledTimes(1);
    });
    expect(navigationMocks.push).toHaveBeenCalledWith("/");
  });

  it("exibe erro quando o logout falha", async () => {
    authMocks.logout.mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup();
    render(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
    );

    await user.click(screen.getByRole("button", { name: "Sair" }));

    expect(
      await screen.findByText("Não foi possível encerrar a sessão. Tente novamente."),
    ).toBeInTheDocument();
    expect(navigationMocks.push).not.toHaveBeenCalled();
  });
});

describe("SiteChrome", () => {
  it("oculta a navegação pública nas rotas administrativas", () => {
    navigationMocks.pathname = "/admin/users";

    render(
      <SiteChrome>
        <p>Conteúdo administrativo</p>
      </SiteChrome>,
    );

    expect(screen.getByText("Conteúdo administrativo")).toBeInTheDocument();
    expect(screen.queryByTestId("public-navbar")).not.toBeInTheDocument();
    expect(screen.queryByTestId("public-footer")).not.toBeInTheDocument();
  });

  it("mantém a navegação pública nas demais rotas", () => {
    navigationMocks.pathname = "/";

    render(
      <SiteChrome>
        <p>Conteúdo público</p>
      </SiteChrome>,
    );

    expect(screen.getByTestId("public-navbar")).toBeInTheDocument();
    expect(screen.getByTestId("public-footer")).toBeInTheDocument();
    expect(screen.getByText("Conteúdo público")).toBeInTheDocument();
  });
});
