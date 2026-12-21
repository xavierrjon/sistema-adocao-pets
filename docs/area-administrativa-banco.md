# Área administrativa — camada de banco de dados

Documentação das alterações de persistência que preparam o AdoteJá para a área
administrativa. Esta etapa não inclui endpoints, serviços, middlewares ou
interfaces.

## Modelos e enums

### Enums adicionados

| Enum | Valores | Uso |
| --- | --- | --- |
| `UserRole` | `USER`, `ADMIN` | Papel do usuário |
| `UserStatus` | `ACTIVE`, `BLOCKED` | Situação da conta |
| `ModerationStatus` | `PENDING`, `APPROVED`, `REJECTED` | Moderação do anúncio |
| `ReportStatus` | `PENDING`, `IN_REVIEW`, `RESOLVED`, `REJECTED` | Situação da denúncia |

O enum existente `AnimalStatus` (`DISPONIVEL`, `EM_PROCESSO`, `ADOTADO`)
permanece exclusivamente como estado de adoção e não se confunde com
`ModerationStatus`.

### `User` (tabela `users`)

Campos adicionados:

- `role UserRole @default(USER)`
- `status UserStatus @default(ACTIVE)`

Relacionamentos adicionados (todos virtuais no Prisma, com chaves estrangeiras
nas tabelas de origem):

- `adminActivities AdminActivity[]` — ações registradas pelo usuário como administrador.
- `reports Report[]` — denúncias realizadas pelo usuário.
- `reviewedReports Report[]` — denúncias analisadas pelo usuário como administrador.

Os campos e relacionamentos existentes (`animals`, `sessions`, `passwordHash`
etc.) foram preservados.

### `Animal` (tabela `animals`)

Campos adicionados:

- `moderationStatus ModerationStatus @default(PENDING)`

Relacionamento adicionado:

- `reports Report[]` — denúncias recebidas pelo anúncio.

Os demais campos e o relacionamento com `User` foram preservados.

### `AdminActivity` (tabela `admin_activities`)

Novo modelo para auditoria de ações administrativas:

- `id String @id @default(uuid())`
- `adminId String` — administrador responsável pela ação.
- `action String` — identificador da ação (ex.: `APPROVE_ANIMAL`, `REJECT_ANIMAL`, `BLOCK_USER`, `UNBLOCK_USER`, `REMOVE_ANIMAL`).
- `entityType String` — tipo da entidade afetada (ex.: `ANIMAL`, `USER`, `REPORT`).
- `entityId String` — identificador da entidade afetada.
- `description String?` — justificativa ou detalhe opcional.
- `createdAt DateTime @default(now())`

Índices:

- `@@index([adminId, createdAt])` — consultas por administrador e período.
- `@@index([entityType, entityId])` — histórico de uma entidade específica.

O vínculo `admin` usa `ON DELETE RESTRICT`. Assim, o histórico nunca é apagado
automaticamente e um administrador com ações registradas não pode ser excluído
enquanto elas existirem. Contas administrativas devem ser bloqueadas via
`User.status`, não excluídas. Não devem ser gravados cookies, tokens, senhas ou
outros dados sensíveis nesse modelo.

### `Report` (tabela `reports`)

Novo modelo preparado para o futuro fluxo de denúncias:

- `id String @id @default(uuid())`
- `reporterId String` — usuário que denunciou.
- `animalId String` — anúncio denunciado.
- `reason String` — motivo da denúncia (texto livre; não foi criado enum de motivos porque as categorias de negócio ainda não foram definidas).
- `description String?` — detalhes adicionais opcionais.
- `status ReportStatus @default(PENDING)`
- `reviewedById String?` — administrador responsável pela análise, quando atribuído.
- `createdAt DateTime @default(now())`
- `resolvedAt DateTime?` — preenchido quando a denúncia chega a `RESOLVED` ou `REJECTED`.

Relacionamentos:

- `reporter User` via `reporterId` (`ON DELETE RESTRICT`).
- `animal Animal` via `animalId` (`ON DELETE RESTRICT`).
- `reviewedBy User?` via `reviewedById` (`ON DELETE RESTRICT`).

Índices: `reporterId`, `animalId`, `[status, createdAt]` e `reviewedById`.

Decisões e pontos pendentes:

- `ON DELETE RESTRICT` foi escolhido para preservar o histórico de moderação.
  Consequência: excluir um anúncio ou usuário que possua denúncias exige
  tratar/arquivar as denúncias antes. O backend deve preferir moderação
  (`REJECTED`/remoção administrativa registrada em `AdminActivity`) em vez de
  exclusão física quando houver denúncias.
- Não foi criada restrição de unicidade para impedir denúncias duplicadas do
  mesmo usuário contra o mesmo anúncio: essa regra de negócio ainda não foi
  definida.
- `resolvedAt` não possui vínculo automático com `status`; o backend deve
  preenchê-lo ao finalizar e limpá-lo se uma denúncia for reaberta, se isso
  fizer parte do fluxo.

## Migrations

Foram criadas três migrations incrementais, aplicadas com `prisma migrate deploy`
em banco local de desenvolvimento:

1. `20261221051834_add_user_role_and_status`
   - Cria `UserRole` e `UserStatus`.
   - Adiciona `users.role` com default `USER` e `users.status` com default `ACTIVE`.
   - Usuários existentes recebem `USER` e `ACTIVE`.

2. `20261221051835_add_animal_moderation_status`
   - Cria `ModerationStatus`.
   - Adiciona `animals.moderationStatus` como `NOT NULL DEFAULT 'APPROVED'`,
     fazendo com que todos os anúncios já existentes sejam preenchidos como
     `APPROVED` sem perder dados.
   - Em seguida altera o default para `PENDING`, de modo que novos anúncios
     aguardem moderação.

3. `20261221051836_add_admin_activity_and_reports`
   - Cria `ReportStatus`, `admin_activities` e `reports`.
   - Cria índices e chaves estrangeiras com `ON DELETE RESTRICT`.

Nenhuma migration anterior foi alterada, nenhum dado foi removido e o banco não
foi reiniciado. O schema final foi conferido com `prisma migrate diff` sem
diferenças em relação ao banco.

## Compatibilidade e integridade

- Todos os usuários existentes permanecem com papel `USER` e conta `ACTIVE`.
- Todos os anúncios existentes permanecem com seu `status` de adoção original e
  recebem `moderationStatus = APPROVED`, continuando visíveis.
- `Session` e o fluxo de autenticação não foram alterados.
- Bloquear um usuário (`status = BLOCKED`) não exclui a conta, os anúncios, as
  sessões ou qualquer outro dado associado.
- Os relacionamentos `User -> Animal` e `User -> Session` continuam com
  `ON DELETE CASCADE` como antes.
- `AdminActivity` e `Report` preservam o histórico por meio de `ON DELETE RESTRICT`.
- Os campos novos têm defaults no banco; chamadas de criação existentes no
  backend continuam funcionando sem alteração obrigatória.

## Orientações para o backend

Cadastro e autenticação:

- O cadastro público não deve aceitar `role` nem `status` do corpo da requisição;
  os defaults `USER` e `ACTIVE` são aplicados pelo banco. O schema Zod de cadastro
  já ignora campos desconhecidos, mas os serviços devem continuar sem repassá-los.
- `publicUserSelect` e as respostas públicas devem incluir apenas o necessário.
  Para a área administrativa, selecionar `role` e `status` explicitamente e não
  expor `passwordHash`.
- O login/sessão deverá rejeitar usuários com `status = BLOCKED`. Ao bloquear uma
  conta, o backend pode revogar suas sessões (`Session`).
- A promoção a `ADMIN` deve ocorrer somente por fluxo administrativo controlado
  (idealmente via script/seed ou endpoint protegido), nunca pelo cadastro público.

Anúncios e moderação:

- Novos anúncios passam a nascer com `moderationStatus = PENDING` pelo default do
  banco. O backend não deve permitir que o criador ou editor comum altere
  `moderationStatus`; remova esse campo dos schemas de entrada.
- A vitrine pública e as consultas públicas devem filtrar
  `moderationStatus = APPROVED` (além do `status = DISPONIVEL` já existente).
  Sem esse ajuste futuro, anúncios `PENDING` continuariam aparecendo.
- Aprovação, rejeição e remoção administrativa devem atualizar
  `moderationStatus` e registrar a ação correspondente em `AdminActivity`,
  preferencialmente na mesma transação.
- `moderationStatus` e `status` (adoção) são independentes.

Registro de atividades:

- Criar `AdminActivity` com `adminId` do usuário autenticado (validar que ele
  possui `role = ADMIN`), `action`, `entityType`, `entityId` e `description`
  opcional. Gravar apenas identificadores e detalhes mínimos, sem senhas, tokens
  ou cookies.
- Consultas por administrador e período podem usar o índice
  `[adminId, createdAt]`; consultas por entidade usam `[entityType, entityId]`.

Denúncias:

- Ao criar uma denúncia, gravar `reporterId` a partir da sessão, `animalId`,
  `reason` e `description` opcional; `status` inicia como `PENDING`.
- Ao iniciar análise, definir `status = IN_REVIEW` e `reviewedById` com o
  administrador responsável.
- Ao concluir, definir `status` como `RESOLVED` ou `REJECTED` e preencher
  `resolvedAt`. Ações decorrentes devem ser registradas em `AdminActivity`.
- As regras sobre denúncias duplicadas e motivos padronizados permanecem como
  decisões futuras de negócio. A exclusão de anúncios com denúncias foi
  resolvida por remoção lógica (ver abaixo), preservando a integridade
  referencial.

## Atualizações da etapa de backend

Duas migrations aditivas foram acrescentadas nesta etapa:

4. `20261221070000_add_animal_rejection_reason`
   - Adiciona `animals.rejectionReason TEXT` (nullable).
   - Armazena a justificativa da última rejeição para consulta do responsável
     e da administração. O histórico integral permanece em
     `AdminActivity.description`.
   - A aprovação limpa o campo; nenhum dado anterior é alterado.

5. `20261221070001_add_animal_soft_delete`
   - Adiciona `animals.deletedAt TIMESTAMP(3)` (nullable) e
     `animals.deletedById TEXT` (nullable), com índice em `deletedAt`.
   - Cria a chave estrangeira `animals.deletedById -> users.id` com
     `ON DELETE RESTRICT`.
   - Não altera a relation `Report -> Animal` (`ON DELETE RESTRICT`) e não
     adiciona `Cascade`: denúncias e auditoria são preservadas.

Campos correspondentes no schema Prisma:

- `Animal.rejectionReason String?`
- `Animal.deletedAt DateTime?`
- `Animal.deletedById String?` e `Animal.deletedBy User?` (relação
  `"AnimalDeletedBy"`, `onDelete: Restrict`)
- `User.deletedAnimals Animal[]` (relação inversa)
- `@@index([deletedAt])` em `Animal`

As duas migrations foram aplicadas com `prisma migrate deploy` e conferidas com
`prisma migrate status` e `prisma migrate diff` (sem divergências). O detalhamento
do comportamento das APIs está em
[`area-administrativa-backend.md`](./area-administrativa-backend.md).
