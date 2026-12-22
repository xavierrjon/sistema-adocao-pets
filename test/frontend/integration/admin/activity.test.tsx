import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/services/api";
import {
  ADMIN_ID,
  ANIMAL_ID,
  makeAdminActivity,
  makeAdminUser,
  makePaginated,
} from "@test/fixtures/admin";
import AdminActivityPage from "@/app/admin/activity/page";
import { listAdminActivities } from "@/services/admin/activities";
import { listAdminUsers } from "@/services/admin/users";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/activity",
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

vi.mock("@/services/admin/activities", () => ({
  listAdminActivities: vi.fn(),
}));

vi.mock("@/services/admin/users", () => ({
  listAdminUsers: vi.fn(),
}));

const mockedListActivities = vi.mocked(listAdminActivities);
const mockedListUsers = vi.mocked(listAdminUsers);

const activity = makeAdminActivity();
const adminOption = makeAdminUser({
  id: ADMIN_ID,
  name: "Admin Joana",
  email: "admin@adoteja.test",
  role: "ADMIN",
});

beforeEach(() => {
  mockedListUsers.mockReset();
  mockedListUsers.mockResolvedValue(makePaginated([adminOption]));
  mockedListActivities.mockReset();
  mockedListActivities.mockResolvedValue(
    makePaginated([activity], {
      total: 12,
      page: 1,
      limit: 10,
      totalPages: 2,
      hasNextPage: true,
    }),
  );
});

describe("Página administrativa — histórico de atividades", () => {
  it("exibe carregamento e depois a tabela somente leitura formatada", async () => {
    mockedListActivities.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = render(<AdminActivityPage />);
    expect(screen.getByText("Carregando histórico de atividades...")).toBeInTheDocument();
    unmount();

    render(<AdminActivityPage />);

    expect(await screen.findByText("Anúncio rejeitado")).toBeInTheDocument();
    expect(screen.getByText("REJECT_ANIMAL")).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Admin Joana")).toBeInTheDocument();
    expect(screen.getByText("admin@adoteja.test")).toBeInTheDocument();
    expect(within(table).getByText("Anúncio")).toBeInTheDocument();
    expect(screen.getByText(ANIMAL_ID)).toBeInTheDocument();
    expect(
      screen.getByText(/Fotos insuficientes para avaliação/),
    ).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Admin Joana" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima página" })).toBeEnabled();
    expect(screen.getByRole("heading", { name: "Histórico de atividades" })).toBeInTheDocument();
  });

  it("aplica filtros, datas, busca por ação com debounce e paginação", async () => {
    const user = userEvent.setup();
    render(<AdminActivityPage />);
    await screen.findByText("Anúncio rejeitado");
    await screen.findByRole("option", { name: "Admin Joana" });

    await user.selectOptions(screen.getByLabelText("Administrador"), ADMIN_ID);
    await waitFor(() => {
      expect(mockedListActivities).toHaveBeenLastCalledWith(
        expect.objectContaining({ adminId: ADMIN_ID, page: 1 }),
      );
    });

    await user.selectOptions(screen.getByLabelText("Entidade"), "ANIMAL");
    await waitFor(() => {
      expect(mockedListActivities).toHaveBeenLastCalledWith(
        expect.objectContaining({ entityType: "ANIMAL", page: 1 }),
      );
    });

    await user.type(screen.getByLabelText("Ação"), "REJECT");
    await waitFor(
      () => {
        expect(mockedListActivities).toHaveBeenLastCalledWith(
          expect.objectContaining({ action: "REJECT", page: 1 }),
        );
      },
      { timeout: 1500 },
    );

    fireEvent.change(screen.getByLabelText("A partir de"), {
      target: { value: "2026-12-01" },
    });
    await waitFor(() => {
      expect(mockedListActivities).toHaveBeenLastCalledWith(
        expect.objectContaining({ dateFrom: "2026-12-01", page: 1 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Até"), {
      target: { value: "2026-12-31" },
    });
    await waitFor(() => {
      expect(mockedListActivities).toHaveBeenLastCalledWith(
        expect.objectContaining({ dateTo: "2026-12-31", page: 1 }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Próxima página" }));
    await waitFor(() => {
      expect(mockedListActivities).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    });

    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    await waitFor(() => {
      expect(mockedListActivities).toHaveBeenLastCalledWith(
        expect.objectContaining({
          page: 1,
          adminId: undefined,
          entityType: undefined,
          action: undefined,
          dateFrom: undefined,
          dateTo: undefined,
        }),
      );
    });
  });

  it("continua funcionando quando a lista de administradores falha", async () => {
    mockedListUsers.mockRejectedValueOnce(new Error("offline"));

    render(<AdminActivityPage />);

    expect(await screen.findByText("Anúncio rejeitado")).toBeInTheDocument();
    const adminSelect = screen.getByLabelText("Administrador");
    const options = within(adminSelect).getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("Todos os administradores");
  });

  it("exibe estado vazio e erro com nova tentativa", async () => {
    mockedListActivities.mockResolvedValueOnce(makePaginated([]));
    const emptyRender = render(<AdminActivityPage />);
    expect(await screen.findByText("Nenhuma atividade registrada")).toBeInTheDocument();
    emptyRender.unmount();

    mockedListActivities.mockRejectedValueOnce(new ApiError("erro", 500));
    const user = userEvent.setup();
    render(<AdminActivityPage />);

    expect(
      await screen.findByText("Não foi possível carregar o histórico de atividades."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Anúncio rejeitado")).toBeInTheDocument();
  });
});
