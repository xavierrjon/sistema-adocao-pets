# Correção e reenvio de anúncios rejeitados

Este documento descreve o fluxo backend para que o proprietário de um anúncio
rejeitado corrija os dados e solicite explicitamente uma nova análise.

## Estados

- Moderação (`moderationStatus`): `PENDING`, `APPROVED`, `REJECTED`.
- Adoção (`status`): `DISPONIVEL`, `EM_PROCESSO`, `ADOTADO`.

Os estados são independentes. O reenvio não altera o status de adoção.

## Regras de negócio

- Apenas o **próprio responsável autenticado** (sessão ativa, conta não bloqueada)
  pode reenviar o anúncio.
- O anúncio deve existir, pertencer ao usuário autenticado, **não** estar removido
  logicamente (`deletedAt = null`) e estar em `moderationStatus = REJECTED`.
- Não é permitido reenviar anúncios `PENDING`, `APPROVED`, removidos,
  inexistentes ou de outro usuário.
- O usuário **não** pode alterar `moderationStatus` nem `rejectionReason`
  pelos endpoints comuns de criação/edição.
- **Editar não é reenviar.** O `PUT /api/animals/:id` atualiza apenas os dados
  permitidos do anúncio e mantém `moderationStatus` e `rejectionReason`
  inalterados, sem tornar o anúncio público.

## Fluxo

1. O proprietário consulta a justificativa em `GET /api/animals/me` ou
   `GET /api/animals/:id` (campo `rejectionReason`, visível apenas ao próprio
   responsável ou a administradores).
2. O proprietário corrige os dados pelo `PUT /api/animals/:id` (quantas vezes
   forem necessárias). O anúncio permanece `REJECTED`.
3. O proprietário solicita nova análise explicitamente por
   `POST /api/animals/:id/resubmit`.
4. O backend valida autenticação, propriedade, estado e dados atuais do anúncio.
5. Em caso de sucesso, o anúncio passa para `PENDING` e `rejectionReason` atual
   é limpa (`null`). O anúncio deixa de ser considerado rejeitado e volta à fila
   de moderação administrativa.

## Endpoint de reenvio

- **Método/rota:** `POST /api/animals/:id/resubmit`
- **Autenticação:** obrigatória (cookie de sessão `adoteja_session`).
- **Parâmetros:** `id` (UUID do anúncio) no path.
- **Body:** nenhum.

### Respostas

- `200`: reenvio realizado. Retorna o anúncio no formato do proprietário
  (`OwnerAnimal`), incluindo `moderationStatus: "PENDING"` e
  `rejectionReason: null`.
- `400`: ID inválido.
- `401`: usuário não autenticado (ou sessão inválida/expirada; contas bloqueadas
  perdem a sessão pelo mecanismo existente).
- `403`: usuário autenticado sem permissão sobre o anúncio.
- `404`: anúncio inexistente ou não acessível (inclui removido logicamente,
  respeitando a política de ocultação).
- `409`: anúncio não está em estado que permita reenvio (não rejeitado / estado
  alterado por concorrência).
- `422`: dados atuais do anúncio não passam nas validações necessárias para
  reenviar (o proprietário deve corrigir antes).

### Exemplo de sucesso (200)

```json
{
  "id": "...",
  "name": "Rex",
  "status": "DISPONIVEL",
  "moderationStatus": "PENDING",
  "rejectionReason": null,
  "userId": "..."
}
```

## Efeitos colaterais e visibilidade

- O status de adoção (`status`) não é alterado.
- O anúncio reenviado (`PENDING`) **não** aparece na vitrine pública nem em buscas
  públicas (`GET /api/animals` lista apenas `APPROVED` + `DISPONIVEL` + não removidos).
- O anúncio não aprovado continua inacessível publicamente por detalhe/contato;
  o proprietário e administradores conseguem consultá-lo.
- O anúncio volta a aparecer na fila administrativa (`GET /api/admin/moderation`).

## Histórico de rejeições

- A justificativa anterior permanece registrada em `AdminActivity` (ação
  `REJECT_ANIMAL`, `description` com o motivo). O reenvio apenas limpa o campo
  atual `rejectionReason` do anúncio; não apaga registros administrativos.
- A próxima rejeição administrativa registra uma nova `AdminActivity` e define
  um novo `rejectionReason`.
- A aprovação continua limpando `rejectionReason` atual, como antes.

`AdminActivity` é exclusivo de ações administrativas; o reenvio do proprietário
não cria registro nesse modelo.

## Concorrência

A transição para `PENDING` é feita de forma condicional/atômica (atualização
somente quando o anúncio ainda está `REJECTED`, pertence ao usuário e não foi
removido). Solicitações simultâneas não sobrescrevem um estado já alterado: uma
delas conclui e a outra recebe conflito (`409`).
