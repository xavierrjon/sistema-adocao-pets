import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModerationStatusPanel } from "@/components/animals/ModerationStatusPanel";

describe("ModerationStatusPanel", () => {
  it("exibe estado pendente na listagem com ícone e sem controle de adoção", () => {
    render(
      <ModerationStatusPanel
        status="PENDING"
        variant="card"
        adoptionControl={<select aria-label="Status de adoção" />}
      />,
    );

    expect(
      screen.getByText(
        "Seu anúncio está em análise pela equipe do AdoteJá. Assim que a avaliação for concluída, o resultado aparecerá aqui.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Status de moderação: Em análise")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByText("Motivo da rejeição")).not.toBeInTheDocument();
  });

  it("exibe confirmação e a faixa de adoção somente em APPROVED", () => {
    render(
      <ModerationStatusPanel
        status="APPROVED"
        variant="card"
        adoptionControl={<select aria-label="Status de adoção" />}
      />,
    );

    expect(
      screen.getByText("Seu anúncio foi aprovado e está publicado na plataforma."),
    ).toBeInTheDocument();
    expect(screen.getByText("Status de adoção")).toBeInTheDocument();
    expect(
      screen.getByText("Gerencie a disponibilidade deste animal para adoção."),
    ).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Status de adoção" })).toBeInTheDocument();
    expect(screen.queryByText("Motivo da rejeição")).not.toBeInTheDocument();
  });

  it("exibe aviso de visibilidade e justificativa em REJECTED, sem controle de adoção", () => {
    render(
      <ModerationStatusPanel
        status="REJECTED"
        rejectionReason="Fotos pouco nítidas. Envie imagens com melhor iluminação."
        variant="card"
        adoptionControl={<select aria-label="Status de adoção" />}
      />,
    );

    expect(screen.getByText(/Seu anúncio não foi aprovado/i)).toBeInTheDocument();
    expect(screen.getByText("Este anúncio não está visível para adotantes.")).toBeInTheDocument();
    expect(screen.getByText("Motivo da rejeição")).toBeInTheDocument();
    expect(
      screen.getByText("Fotos pouco nítidas. Envie imagens com melhor iluminação."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("exibe mensagem neutra quando rejeitado sem justificativa", () => {
    render(<ModerationStatusPanel status="REJECTED" rejectionReason={null} variant="card" />);

    expect(
      screen.getByText("Não há uma justificativa disponível para este anúncio."),
    ).toBeInTheDocument();
  });

  it("preserva a faixa de adoção para respostas legadas sem moderação", () => {
    render(
      <ModerationStatusPanel
        variant="card"
        adoptionControl={<select aria-label="Status de adoção" />}
      />,
    );

    expect(screen.getByRole("combobox", { name: "Status de adoção" })).toBeInTheDocument();
    expect(screen.queryByText(/aprovado e está publicado/i)).not.toBeInTheDocument();
  });

  it("exibe a seção completa na página de detalhes", () => {
    render(
      <ModerationStatusPanel
        status="REJECTED"
        rejectionReason="Descrição incompleta."
        variant="details"
      />,
    );

    expect(screen.getByRole("heading", { name: "Status da publicação" })).toBeInTheDocument();
    expect(
      screen.getByText("Seu anúncio não foi aprovado pela equipe de moderação."),
    ).toBeInTheDocument();
    expect(screen.getByText("Motivo da rejeição")).toBeInTheDocument();
    expect(screen.getByText("Descrição incompleta.")).toBeInTheDocument();
  });

  it("não exibe justificativa quando não está rejeitado", () => {
    render(<ModerationStatusPanel status="APPROVED" rejectionReason="texto antigo" variant="details" />);

    expect(screen.queryByText("Motivo da rejeição")).not.toBeInTheDocument();
    expect(screen.queryByText("texto antigo")).not.toBeInTheDocument();
  });
});
