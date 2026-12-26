# Área administrativa — camada de backend

Este documento descreve a implementação backend da área administrativa do AdoteJá
(branch `feature/admin-backend`, derivada de `feature/area-administrativa`),
incluindo o provisionamento do primeiro administrador, a exposição controlada da
justificativa de rejeição e a remoção lógica de anúncios denunciados.

A camada de banco de dados (modelos, enums e migrations anteriores) está
documentada em [`area-administrativa-banco.md`](./area-administrativa-banco.md).

## Arquitetura e convenções

- API REST em Express 4 + TypeScript, sob o prefixo `/api`.
- Persistência com Prisma 6 + PostgreSQL 16; validação de entrada com Zod.
- Autenticação por sessão opaca em cookie `HttpOnly`; o middleware de
  administração (`src/middlewares/admin.middleware.ts`) exige sessão válida,
  `role = ADMIN` e `status = ACTIVE`.
- Organização: `routes/` → `controllers/` → `services/`, com `schemas/` para
  validação e `config/swagger.ts` para o contrato OpenAPI.
- Operações relacionadas (moderação, bloqueio de usuário e remoção de anúncio)
  usam `prisma.$transaction` para manter o dado e a auditoria atômicos.

## 1. Provisionamento do primeiro administrador

Não existe endpoint público de promoção. O procedimento é manual, executado por
quem tiver acesso ao ambiente (deploy/CI ou terminal com o `.env` do monorepo).

### Como executar

```bash
cd backend
ADMIN_EMAIL=joao@email.com npm run admin:promote
```

- Variável necessária: `ADMIN_EMAIL` (e-mail da conta existente).
- O script `backend/prisma/promote-admin.ts` carrega o `.env` da raiz do
  monorepo, o mesmo usado pelo Prisma CLI (`prisma.config.ts`).
- O e-mail é normalizado (`trim` + `lowercase`) antes da consulta.

### Comportamento

A regra está em `backend/src/services/admin-provisioning.service.ts`
(`promoteAdminByEmail`):

1. Valida que `ADMIN_EMAIL` foi informado.
2. Consulta o usuário pelo e-mail (campo único); se não existir, encerra com
   erro e não cria nenhum registro.
3. Se a conta já é `ADMIN` e `ACTIVE`, não chama `update`: operação idempotente,
   sem efeitos colaterais.
4. Caso contrário, atualiza somente `role = ADMIN` e `status = ACTIVE` —
   portanto uma conta bloqueada é reativada no mesmo ato.
5. Não altera `passwordHash`, nome, e-mail nem qualquer outro dado pessoal.
   Não cria senha padrão e não insere credenciais no código.

### Como verificar

- Executar o comando novamente: a saída informa que a conta já é administradora
  e que nenhuma alteração foi necessária.
- Fazer login com a conta e consultar `GET /api/auth/me`: o campo `role` deve
  ser `ADMIN`.
- Opcionalmente, consultar `users.role` e `users.status` no banco.

### Seed de desenvolvimento

O script de seed (`npm run db:seed`, na raiz do monorepo) também provisiona uma
conta administradora ativa e idempotente, além dos dados de exemplo:

- E-mail padrão: `admin@adoteja.test`.
- Nome padrão: `Administrador AdoteJá`.
- Senha padrão de desenvolvimento: `euadmin2026j`.
- Variáveis opcionais para sobrescrever: `ADMIN_NAME`, `ADMIN_EMAIL` e
  `ADMIN_PASSWORD`. Em ambientes compartilhados/produção, sempre defina
  `ADMIN_PASSWORD` explicitamente e não reutilize a senha padrão.
- Execuções repetidas atualizam a conta admin para `role = ADMIN` e
  `status = ACTIVE`, mantendo o seed idempotente.

### Cuidados de segurança

- Nunca expor `ADMIN_EMAIL` em endpoints, logs públicos ou variáveis de
  frontend.
- Restringir a execução do script a operadores autorizados; o e-mail informado
  na linha de comando pode ficar no histórico do shell — em ambientes
  compartilhados, prefira injetar a variável pelo gerenciador de segredos.
- Se a conta promovida tiver uma senha fraca herdada do cadastro público,
  trocá-la pelo fluxo normal de autenticação; o provisionamento não mexe na
  senha.
- Sessões existentes não são revogadas nem forjadas: a autorização é lida do
  usuário a cada requisição.

## 2. Justificativa de rejeição de anúncios

### Decisão de persistência

A justificativa continua sendo registrada na íntegra em
`AdminActivity.description` (auditoria histórica, com administrador e data),
mas passou a ter também um campo próprio e consultável: `Animal.rejectionReason`
(`String?`, nullable).

Justificativa técnica:

- `AdminActivity` é um log de auditoria e não deve ser a fonte de leitura do
  estado atual do anúncio; consultar o "motivo atual" exigiria um `findFirst`
  ordenado por data em cada listagem do proprietário.
- `Animal.rejectionReason` representa claramente o domínio ("justificativa da
  última rejeição"), é de consulta trivial e não expõe metadados internos da
  auditoria.
- O histórico completo permanece em `AdminActivity`, inclusive rejeições
  anteriores, aprovações e remoções.
- A migration é aditiva (`ADD COLUMN` nullable), sem conversão ou perda de
  dados. Anúncios já rejeitados passam a ter `rejectionReason = null` até uma
  nova rejeição; o motivo antigo continua acessível na auditoria administrativa.

### Escrita e ciclo de vida

- `rejectAnimal` (em `admin-animals.service.ts`) grava, na mesma transação,
  `moderationStatus = REJECTED`, `rejectionReason = reason` e um
  `AdminActivity` com `action = REJECT_ANIMAL` e `description = reason`.
- `approveAnimal` grava `moderationStatus = APPROVED` e limpa
  `rejectionReason = null`, mantendo o registro de aprovação na auditoria.
- O reenvio pelo proprietário (`POST /api/animals/:id/resubmit`) grava
  `moderationStatus = PENDING` e limpa `rejectionReason = null`, sem apagar o
  histórico em `AdminActivity`. Ver `docs/reenvio-anuncios-rejeitados.md`.
- `status` (adoção: `DISPONIVEL`, `EM_PROCESSO`, `ADOTADO`) não é alterado por
  nenhuma dessas operações.
- O proprietário não pode alterar a justificativa: os schemas Zod de criação e
  atualização de animal não aceitam `rejectionReason`, e os serviços nunca a
  gravam a partir de entrada do usuário.

### Leitura pela API

- `GET /api/animals/me`: lista os anúncios do usuário autenticado e inclui
  `rejectionReason` em cada item (`null` quando nunca houve rejeição).
- `GET /api/animals/:id`: inclui `rejectionReason` somente quando o leitor é o
  proprietário ou um administrador. Terceiros e usuários não autenticados
  recebem o animal sem o campo (e não conseguem ver anúncios não aprovados).
- `GET /api/admin/animals/:id`: retorna `rejectionReason` e também
  `latestRejection` (último registro `REJECT_ANIMAL` da auditoria, com
  administrador e data).
- `GET /api/admin/users/:id`: cada anúncio do usuário traz `rejectionReason`.
- A documentação OpenAPI usa o schema `OwnerAnimal` para deixar explícito que
  o campo é privado ao proprietário/admin.

## 3. Remoção lógica de anúncios denunciados

### Decisão

A remoção lógica foi **implementada**. A integridade referencial existente foi
mantida: não foi adicionado `onDelete: Cascade` a `Report`, nenhuma denúncia é
apagada e a restrição `ON DELETE RESTRICT` de `Report -> Animal` permanece.

### Schema e migration

Campos aditivos em `Animal` (tabela `animals`):

- `deletedAt DateTime?` — data da remoção; `null` enquanto o anúncio está ativo.
- `deletedById String?` — administrador responsável pela remoção.
- `deletedBy User?` — relação `"AnimalDeletedBy"` com
  `onDelete: Restrict`.
- `@@index([deletedAt])` — índice para as consultas de exclusão/participação.
- `User.deletedAnimals` — relação inversa, usada nos contadores administrativos.

Migration: `20261221070001_add_animal_soft_delete` (`ADD COLUMN`, `CREATE INDEX`
e `ADD CONSTRAINT ... ON DELETE RESTRICT`). Nenhuma migration anterior foi
alterada.

### Comportamento

- `DELETE /api/admin/animals/:id` agora marca `deletedAt` e `deletedById` e
  registra um `AdminActivity` (`REMOVE_ANIMAL`) com a quantidade de denúncias
  preservadas — tudo em uma transação. Não há mais conflito `409` por denúncias
  vinculadas; o `409` agora ocorre apenas se o anúncio já foi removido.
- A imagem não é apagada do armazenamento: o registro e o histórico são
  preservados. Uma política de limpeza de arquivos, se desejada, deve ser
  definida à parte.
- Anúncios removidos deixam de aparecer em:
  - vitrine pública (`GET /api/animals`);
  - detalhe público (`GET /api/animals/:id`) e contato
    (`GET /api/animals/:id/contact`);
  - listagem do próprio usuário (`GET /api/animals/me`);
  - criação de denúncia (`POST /api/reports` retorna `404`);
  - fila de moderação (`GET /api/admin/moderation`);
  - listagem administrativa padrão (`GET /api/admin/animals`).
- Aprovação e rejeição de um anúncio removido retornam `404`.
- Consulta administrativa do histórico:
  `GET /api/admin/animals?includeRemoved=true` inclui os removidos, com
  `deletedAt`, `deletedBy` e `reportsCount`.
- Denúncias de anúncios removidos continuam listáveis/consultáveis
  (`GET /api/admin/reports`, `GET /api/admin/reports/:id`) e seus registros
  exibem `animal.deletedAt`.
- `GET /api/admin/users/:id` expõe `deletedAnimalsCount` e o `deletedAt` de
  cada anúncio do usuário.

## Endpoints afetados

| Método | Endpoint | Alteração |
| --- | --- | --- |
| `GET` | `/animals` | Vitrine exclui anúncios removidos. |
| `GET` | `/animals/me` | Inclui `rejectionReason`; exclui removidos. |
| `GET` | `/animals/:id` | Inclui `rejectionReason` para proprietário/admin; removidos retornam `404`. |
| `GET` | `/animals/:id/contact` | Removidos retornam `404`. |
| `POST` | `/reports` | Não permite denunciar anúncio removido. |
| `GET` | `/admin/dashboard` | Contrato documentado com indicadores e atividades recentes. |
| `GET` | `/admin/users`, `/admin/users/:id` | Contadores de removidos, `rejectionReason` e `deletedAt` por anúncio. |
| `PATCH` | `/admin/users/:id/block`, `.../unblock` | Contratos documentados (inclui conflitos). |
| `GET` | `/admin/animals` | Novo filtro `includeRemoved`; resposta documentada. |
| `GET` | `/admin/moderation` | Exclui removidos; resposta documentada. |
| `GET` | `/admin/animals/:id` | Inclui `rejectionReason`, `latestRejection`, denúncias e dados de remoção. |
| `DELETE` | `/admin/animals/:id` | Remoção lógica, preservando denúncias e auditoria. |
| `PATCH` | `/admin/animals/:id/approve` | Limpa `rejectionReason`; não altera status de adoção. |
| `PATCH` | `/admin/animals/:id/reject` | Persiste a justificativa no anúncio e na auditoria. |
| `GET`/`PATCH` | `/admin/reports...` | Contratos documentados; anúncio removido continua visível ao admin. |
| `GET` | `/admin/activities` | Histórico documentado, incluindo justificativas de rejeição. |

## Documentação Swagger

`backend/src/config/swagger.ts` passou a usar schemas reutilizáveis e a
documentar os contratos reais:

- `PaginationMeta`, `PaginatedAdminUsers`, `PaginatedAdminAnimals`,
  `PaginatedAdminReports`, `PaginatedAdminActivities`;
- `AdminDashboard`, `AdminUser`, `AdminUserDetails`, `AdminUserAnimal`,
  `AdminAnimal`, `AdminAnimalDetails`, `AdminReport`, `ReportAnimal`,
  `AdminActivity`, `LatestRejection`;
- `OwnerAnimal` (justificativa visível somente ao proprietário/admin),
  `RejectAnimalInput`, `ReportCreated`, `AdminActor`, `AdminResponsible`;
- parâmetros de rota/query/paginação, códigos HTTP, estrutura de erro
  (`Error` com `error`/`details`), autenticação por cookie e exigência de papel
  `ADMIN` descritas em cada operação administrativa.

Os documentos continuam disponíveis em:

- `GET /api/docs/openapi.json`;
- `GET /api/openapi.json` (alias histórico);
- `GET /api/docs` (Swagger UI).

## Validações executadas

Comandos executados a partir de `backend/`:

- `npm run typecheck` — sem erros.
- `npm run test` — 160 testes aprovados (7 arquivos).
- `npm run prisma:generate` e `npm run prisma:validate` — schema válido.
- `npm run db:validate` — conexão PostgreSQL estabelecida.
- `prisma migrate deploy` — duas novas migrations aplicadas com sucesso.
- `prisma migrate status` — "Database schema is up to date!".
- `prisma migrate diff --from-url <db> --to-schema-datamodel ... --script` —
  "-- This is an empty migration." (sem divergência).
- Validação do OpenAPI: JSON serializável, 42 `$ref` resolvidos, 31 operações
  com `operationId` único, todas as operações administrativas com `security`,
  `401` e `403` documentados; endpoints de documentação responderam `200`.

## Pontos que dependem de decisão de produto

- Não existe endpoint de "restaurar" um anúncio removido logicamente. Se o
  produto precisar desfazer uma remoção, é necessário definir regras (prazo,
  autorização, efeito sobre denúncias) antes de implementá-lo.
- A limpeza física das imagens de anúncios removidos não foi implementada para
  não comprometer o histórico; requer política de retenção.
- Anúncios rejeitados antes desta mudança não têm `rejectionReason` preenchido;
  o motivo permanece disponível apenas na auditoria administrativa.
