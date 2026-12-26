import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { makeAnimal } from "@test/fixtures/animals";
import { MyAnimalCard } from "@/components/animals/MyAnimalCard";

vi.mock("next/image", () => ({
  default: (props: { src: string; alt: string }) => <img src={props.src} alt={props.alt} />,
}));

const noop = vi.fn();

function renderCard(overrides: Parameters<typeof makeAnimal>[0] = {}) {
  const animal = makeAnimal(overrides);
  const utils = render(
    <ul>
      <MyAnimalCard
        animal={animal}
        isUpdatingStatus={false}
        onOpenDelete={noop}
        onStatusChange={noop}
      />
    </ul>,
  );
  return { animal, ...utils };
}

describe("MyAnimalCard", () => {
  it("organiza o cabeçalho com foto 80x80, dados agrupados e um único selo de moderação", () => {
    renderCard({ moderationStatus: "APPROVED" });

    const card = screen.getByRole("heading", { name: "Amber" }).closest("li")!;
    const header = card.firstElementChild as HTMLElement;
    const image = screen.getByAltText("Ilustração de Amber").parentElement!;

    expect(image).toHaveClass("h-20", "w-20");
    expect(header).toHaveTextContent("Gato · SRD · Femea · Medio");
    expect(header).toHaveTextContent("São Paulo - SP");
    expect(header).toHaveTextContent("Cadastrado em 17/11/2026");

    const badge = within(header).getByText("Aprovado");
    expect(badge.closest("span") as HTMLElement).toHaveClass("bg-available/10", "text-available");
    expect(header.querySelectorAll("svg")).toHaveLength(2); // ícone de localização + ícone do selo
    expect(within(header).queryByText("Status de adoção")).not.toBeInTheDocument();
  });

  it("exibe selo e painel específicos para PENDING, sem controle de adoção", () => {
    renderCard({ moderationStatus: "PENDING", status: "DISPONIVEL" });

    const badge = screen.getByText("Em análise");
    expect(badge.closest("span") as HTMLElement).toHaveClass("bg-process/10", "text-process");
    expect(
      screen.getByText(
        "Seu anúncio está em análise pela equipe do AdoteJá. Assim que a avaliação for concluída, o resultado aparecerá aqui.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Status de moderação: Em análise")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByText("Status de adoção")).not.toBeInTheDocument();
    expect(screen.queryByText("Disponível para adoção")).not.toBeInTheDocument();
    expect(screen.queryByText(/publicado na plataforma/i)).not.toBeInTheDocument();
  });

  it("exibe confirmação e faixa horizontal de adoção somente em APPROVED", () => {
    renderCard({ moderationStatus: "APPROVED", status: "EM_PROCESSO" });

    expect(screen.getByText("Aprovado").closest("span") as HTMLElement).toHaveClass(
      "bg-available/10",
      "text-available",
    );
    expect(
      screen.getByText("Seu anúncio foi aprovado e está publicado na plataforma."),
    ).toBeInTheDocument();
    expect(screen.getByText("Status de adoção")).toBeInTheDocument();
    expect(
      screen.getByText("Gerencie a disponibilidade deste animal para adoção."),
    ).toBeInTheDocument();

    const select = screen.getByRole("combobox", { name: "Status de adoção" });
    expect(select).toHaveValue("EM_PROCESSO");
    expect(within(select).getAllByRole("option")).toHaveLength(3);
    expect(select.closest("div.flex")).toHaveClass("sm:flex-row", "sm:items-center");
  });

  it("exibe aviso de visibilidade e justificativa em REJECTED, ocultando adoção", () => {
    renderCard({
      moderationStatus: "REJECTED",
      status: "DISPONIVEL",
      rejectionReason: "Foto ilegível e descrição incompleta.",
    });

    expect(screen.getByText("Rejeitado").closest("span") as HTMLElement).toHaveClass(
      "bg-red-50",
      "text-red-700",
    );
    expect(
      screen.getByText(
        "Seu anúncio não foi aprovado e não está visível na plataforma. Consulte o motivo abaixo para entender o que precisa ser corrigido.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Este anúncio não está visível para adotantes.")).toBeInTheDocument();
    expect(screen.getByText("Motivo da rejeição")).toBeInTheDocument();
    expect(screen.getByText("Foto ilegível e descrição incompleta.")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByText("Status de adoção")).not.toBeInTheDocument();
    expect(screen.queryByText("Disponível para adoção")).not.toBeInTheDocument();
    expect(screen.queryByText(/publicado na plataforma/i)).not.toBeInTheDocument();
  });

  it("preserva integralmente a justificativa com quebras de linha", () => {
    renderCard({
      moderationStatus: "REJECTED",
      rejectionReason: "Primeira linha do motivo.\nSegunda linha do motivo.",
    });

    const reason = screen.getByText(/Primeira linha do motivo/);
    expect(reason).toHaveTextContent("Primeira linha do motivo.\nSegunda linha do motivo.", {
      normalizeWhitespace: false,
    });
    expect(reason).toHaveClass("whitespace-pre-line");
  });

  it("usa texto neutro quando não há justificativa de rejeição", () => {
    renderCard({ moderationStatus: "REJECTED", rejectionReason: null });

    expect(screen.getByText("Não há uma justificativa disponível para este anúncio.")).toBeInTheDocument();
  });

  it("coloca Editar como ação principal em REJECTED, sem prometer reenvio", () => {
    renderCard({ moderationStatus: "REJECTED" });

    const edit = screen.getByRole("link", { name: "Editar anúncio de Amber" });
    const view = screen.getByRole("link", { name: "Ver anúncio de Amber" });

    expect(edit).toHaveAttribute("href", "/meus-animais/5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01/editar");
    expect(view).toHaveAttribute("href", "/animais/5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01");
    expect(edit).toHaveClass("bg-brand-600", "text-white");
    expect(view).toHaveClass("bg-brand-100", "text-brand-800");
    expect(screen.queryByText(/reenviar/i)).not.toBeInTheDocument();
    expect(edit.compareDocumentPosition(view) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("mantém hierarquia de ações: Ver anúncio secundário, Editar principal e Excluir discreta", () => {
    renderCard({ moderationStatus: "APPROVED" });

    const view = screen.getByRole("link", { name: "Ver anúncio de Amber" });
    const edit = screen.getByRole("link", { name: "Editar anúncio de Amber" });
    const exclude = screen.getByRole("button", { name: "Excluir anúncio de Amber" });

    expect(view).toHaveAttribute("href", "/animais/5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01");
    expect(edit).toHaveAttribute("href", "/meus-animais/5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01/editar");

    expect(view).toHaveClass("bg-brand-100", "text-brand-800");
    expect(edit).toHaveClass("bg-brand-600", "text-white");
    expect(exclude).toHaveClass("text-red-600", "ml-auto");
    expect(exclude.className).not.toMatch(/\bborder\b/);
    expect(view.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("mantém ações compatíveis em PENDING, sem prometer publicação", () => {
    renderCard({ moderationStatus: "PENDING" });

    expect(screen.getByRole("link", { name: "Ver anúncio de Amber" })).toHaveAttribute(
      "href",
      "/animais/5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01",
    );
    expect(screen.getByRole("link", { name: "Editar anúncio de Amber" })).toHaveAttribute(
      "href",
      "/meus-animais/5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01/editar",
    );
    expect(screen.queryByText(/reenviar|publicar imediatamente/i)).not.toBeInTheDocument();
  });

  it("adapta cabeçalho, faixa e ações para telas pequenas sem transbordar", () => {
    renderCard({ moderationStatus: "APPROVED" });

    const card = screen.getByRole("heading", { name: "Amber" }).closest("li")!;
    const header = card.firstElementChild!;
    const actions = screen.getByRole("button", { name: "Excluir anúncio de Amber" }).parentElement!;

    expect(header).toHaveClass("flex-col", "sm:flex-row");
    expect(actions).toHaveClass("flex", "flex-wrap");
    expect(screen.getByRole("button", { name: "Excluir anúncio de Amber" })).toHaveClass("ml-auto");
    for (const action of within(actions).getAllByRole("link")) {
      expect(action).not.toHaveClass("w-full");
    }
  });

  it("não mostra selo de moderação quando a resposta é legada, preservando a gestão de adoção", () => {
    renderCard({ moderationStatus: undefined });

    expect(screen.queryByText(/^Em análise$|^Aprovado$|^Rejeitado$/)).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Status de adoção" })).toBeInTheDocument();
    expect(screen.getByText("Status de adoção")).toBeInTheDocument();
  });
});
