# Área administrativa — frontend

Documentação da interface administrativa do AdoteJá, implementada na branch
`feature/admin-frontend` a partir de `feature/area-administrativa`. A camada de
backend está descrita em [`area-administrativa-backend.md`](./area-administrativa-backend.md)
e a de persistência em [`area-administrativa-banco.md`](./area-administrativa-banco.md).

## 1. Visão geral

- Aplicação Next.js (App Router) em `frontend/`, com componentes de cliente para
  as telas administrativas.
- Todas as chamadas usam o cliente HTTP existente (`frontend/src/services/api.ts`),
  que envia `credentials: "include"` para manter o cookie de sessão
  `adoteja_session` e normaliza `NEXT_PUBLIC_API_URL` com o prefixo `/api`.
- Nenhum endpoint, campo, indicador ou transição de estado foi inventado: os
  contratos seguem o backend (`backend/src/services/admin-*.service.ts`,
  `backend/src/schemas/admin.schema.ts`, Swagger em `/api/docs`).
- A identidade visual do AdoteJá foi preservada: paleta `brand`/`slate`,
  tipografia Nunito, cartões arredondados, botões em pílula, foco visível e
  componentes de UI existentes (`Button`, `Badge`, `Input`, `ConfirmDialog`).
- `ModerationStatus` (`PENDING`/`APPROVED`/`REJECTED`) e `AnimalStatus`
  (`DISPONIVEL`/`EM_PROCESSO`/`ADOTADO`) são exibidos e manipulados como estados
  distintos. Nenhuma ação administrativa altera o status de adoção.
- Imagens de animais são exibidas somente quando a API retorna `imageUrl`; sem
  imagem, a interface mostra um marcador com ícone de pata e texto, nunca uma
  foto genérica falsa.

## 2. Rotas

| Rota | Tela | Conteúdo |
| --- | --- | --- |
| `/admin` | Dashboard | Indicadores de usuários, anúncios e denúncias + atividades recentes |
| `/admin/users` | Usuários | Busca, filtros de papel/status, paginação, bloquear/desbloquear e acesso a detalhes |
| `/admin/users/[id]` | Detalhes do usuário | Dados da conta, contadores e anúncios do usuário (com moderação, remoção e justificativa) |
| `/admin/animals` | Anúncios | Busca, filtros de espécie/status de adoção/moderação, incluir removidos, remoção lógica |
| `/admin/animals/[id]` | Detalhes do anúncio | Dados completos, moderação, responsável, denúncias vinculadas e remoção lógica |
| `/admin/moderation` | Fila de moderação | Anúncios pendentes com busca e paginação |
| `/admin/moderation/[id]` | Análise de moderação | Dados do anúncio + aprovar (confirmação) ou rejeitar (justificativa obrigatória) |
| `/admin/reports` | Denúncias | Filtros de status, motivo (busca com debounce) e período, paginação |
| `/admin/reports/[id]` | Detalhes da denúncia | Dados, anúncio denunciado, responsável, ações `review`/`resolve`/`reject` |
| `/admin/activity` | Histórico de atividades | Registro somente leitura com filtros por administrador, entidade, ação e período |

As rotas públicas continuam com `Navbar` e rodapé. O componente cliente
`frontend/src/components/layout/SiteChrome.tsx`, usado em
`frontend/src/app/layout.tsx`, oculta essa estrutura pública apenas em `/admin`
e subrotas; o layout administrativo (`frontend/src/app/admin/layout.tsx`) aplica
`AdminRoute` + `AdminShell`. Para usuários autenticados com `role = ADMIN`, a
`Navbar` exibe o link "Administração" (`/admin`) na navegação principal e no menu
mobile.

## 3. Estrutura de arquivos

```text
frontend/src/
├── app/admin/
│   ├── layout.tsx                  # AdminRoute + AdminShell + metadata
│   ├── page.tsx                    # Dashboard
│   ├── users/page.tsx              # Lista de usuários
│   ├── users/[id]/page.tsx         # Detalhes do usuário
│   ├── animals/page.tsx            # Lista de anúncios
│   ├── animals/[id]/page.tsx       # Detalhes do anúncio
│   ├── moderation/page.tsx         # Fila de moderação
│   ├── moderation/[id]/page.tsx    # Análise de moderação
│   ├── reports/page.tsx            # Lista de denúncias
│   ├── reports/[id]/page.tsx       # Detalhes da denúncia
│   └── activity/page.tsx           # Histórico de atividades
├── components/admin/
│   ├── AdminRoute.tsx              # Guarda de UX (sessão/papel/status)
│   ├── AdminShell.tsx              # Sidebar desktop + drawer mobile + logout
│   ├── AdminPageHeader.tsx         # Título, descrição, breadcrumbs e ações
│   ├── AdminFilters.tsx            # Busca, select, data e limpar filtros
│   ├── AdminTable.tsx              # Tabela com adaptação para cards no mobile
│   ├── AdminPagination.tsx         # Paginação acessível
│   ├── AdminStates.tsx             # Skeletons, erro, vazio e feedback
│   ├── AdminBadges.tsx             # Badges de papel, status, moderação e remoção
│   ├── AdminStatCard.tsx           # Cartão de indicador
│   ├── AdminUserStatusButton.tsx   # Bloquear/desbloquear com confirmação
│   ├── AdminAnimalActions.tsx      # Aprovar/rejeitar (moderação) ou remover
│   ├── AdminAnimalRemoveButton.tsx # Remoção lógica com confirmação
│   ├── AdminAnimalDetailsView.tsx  # Visualização compartilhada do anúncio
│   └── RejectAnimalDialog.tsx      # Modal de rejeição (3–500 caracteres)
├── components/ui/                  # Select.tsx, Textarea.tsx, Badge danger, ícones
├── hooks/admin/useAdminQuery.ts    # Loading/erro/cancelamento lógico/reload
├── lib/admin-errors.ts             # Tradução de erros da API
├── lib/admin-labels.ts             # Rótulos, datas e localização
├── services/admin/                 # Clientes tipados por módulo
└── types/admin.ts                  # Contratos da API administrativa
```

## 4. Autenticação e autorização

- `AuthUser` (`frontend/src/types/auth.ts`) foi estendido com `role`
  (`USER`/`ADMIN`) e `status` (`ACTIVE`/`BLOCKED`), já retornados por
  `/auth/me` e login no backend.
- `AdminRoute` é uma proteção de experiência:
  - aguarda o carregamento da sessão (`AuthLoading`);
  - sem sessão, redireciona para `/login?next=<rota atual>`;
  - conta `BLOCKED` ou papel diferente de `ADMIN` recebe a tela "Acesso negado"
    com links para o site e perfil.
- A autorização real é sempre do backend: todas as requisições administrativas
  passam pelos middlewares de sessão e administração. Respostas `401` mostram
  ação "Entrar novamente"; `403` exibem a mensagem de permissão do backend e
  ação "Voltar ao site"; `409` preservam a mensagem de conflito do backend.
- O logout no `AdminShell` só limpa o estado local após confirmação do backend e
  exibe erro se a chamada falhar.

## 5. Integração com a API por módulo

Todos os serviços ficam em `frontend/src/services/admin/` e usam `request()` de
`frontend/src/services/api.ts` (JSON, `credentials: "include"`, `cache: "no-store"`).
`buildAdminQuery` ignora valores vazios e monta a query string.

### Dashboard
- `GET /admin/dashboard` (`services/admin/dashboard.ts`)
- Exibe exatamente os indicadores retornados: usuários (total, ativos,
  bloqueados), anúncios (total, disponíveis, em processo, adotados, pendentes de
  moderação, aprovados, rejeitados), denúncias (total, pendentes, em análise,
  resolvidas, rejeitadas) e `recentActivities`.

### Usuários
- `GET /admin/users` (`page`, `limit=10`, `q`, `role`, `status`)
- `GET /admin/users/:id`
- `PATCH /admin/users/:id/block`
- `PATCH /admin/users/:id/unblock`
- Busca com debounce de 300 ms; filtros de papel/status; atualização otimista do
  item retornado pela API na lista/detalhe; botão de auto-bloqueio desabilitado
  quando o alvo é o próprio administrador (o backend ainda valida e responde
  `409`).

### Anúncios e moderação
- `GET /admin/animals` (`page`, `limit=10`, `q`, `species`, `status`,
  `moderationStatus`, `includeRemoved`)
- `GET /admin/moderation` (`page`, `limit=10`, `q`)
- `GET /admin/animals/:id`
- `DELETE /admin/animals/:id` (remoção lógica; lista e detalhe recarregam e
  exibem aviso de preservação de denúncias/auditoria)
- `PATCH /admin/animals/:id/approve` (confirmação; ação oculta se já aprovado ou
  removido)
- `PATCH /admin/animals/:id/reject` (corpo `{ reason }`; validação local de 3 a
  500 caracteres, erros de campo do backend mapeados via `detailsToFieldErrors`;
  ação oculta se já rejeitado ou removido)
- A tela de gerenciamento (`/admin/animals/[id]`) oferece remoção lógica; a tela
  de moderação (`/admin/moderation/[id]`) oferece aprovar/rejeitar. Ambas usam
  `AdminAnimalDetailsView`, exibindo `ModerationStatus`, `AnimalStatus`,
  `rejectionReason`, `latestRejection`, `deletedAt`/`deletedBy`, responsável e
  denúncias vinculadas.

### Denúncias
- `GET /admin/reports` (`page`, `limit=10`, `reason`, `status`, `dateFrom`,
  `dateTo`)
- `GET /admin/reports/:id`
- `PATCH /admin/reports/:id/review` (somente `PENDING`)
- `PATCH /admin/reports/:id/resolve` (`PENDING` ou `IN_REVIEW`)
- `PATCH /admin/reports/:id/reject` (`PENDING` ou `IN_REVIEW`)
- Transições exigem confirmação em `ConfirmDialog`, mostram loading/erro no
  diálogo e atualizam o estado com a resposta da API. Denúncias finalizadas não
  exibem ações e mostram aviso explícito.

### Histórico de atividades
- `GET /admin/activities` (`page`, `limit=10`, `adminId`, `entityType`,
  `action`, `dateFrom`, `dateTo`)
- Tela somente leitura. As opções do filtro de administrador são carregadas com
  `GET /admin/users?role=ADMIN&limit=100`; se essa chamada falhar, o filtro
  mantém a opção padrão e o restante da tela continua funcional.

## 6. Estados de carregamento, vazio, erro e sucesso

- **Carregamento**: skeletons (`AdminTableSkeleton`, `AdminCardsSkeleton`,
  `AdminDetailSkeleton`) com texto `role="status"` para leitores de tela.
- **Vazio**: mensagens distintas para lista sem registros e busca/filtros sem
  resultados; quando há filtros ativos, oferece "Limpar filtros". Detalhes com
  `404` mostram estado "não encontrado" com link de volta.
- **Erro**: `AdminErrorState` traduz o erro e oferece "Tentar novamente" (exceto
  para `401`/`403`); `401` oferece "Entrar novamente" e `403` "Voltar ao site".
- **Sucesso**: ações exibem `AdminFeedback` (`role="status"`) e refletem o
  objeto retornado pelo backend.
- `useAdminQuery` ignora respostas antigas após desmontagem/mudança de
  dependências, evitando corridas em buscas/filtros rápidos.

### Mapeamento de erros (`lib/admin-errors.ts`)

| Situação | Mensagem/comportamento |
| --- | --- |
| Rede/status `0` | Falha de comunicação com a API, tentar novamente |
| `401` | Sessão expirada; link para login |
| `403` | Mensagem do backend ou falta de permissão; link para o site |
| `404` | Mensagem do backend ou recurso não encontrado |
| `409` | Mensagem de conflito do backend (ex.: auto-bloqueio, último admin, estado já finalizado) |
| `400`/`422` | Mensagem do backend ou dados inválidos; `details` de campo usados na rejeição |
| `500` | Erro interno amigável |
| Outros | Mensagem do erro ou fallback padrão |

## 7. Responsividade e acessibilidade

- `AdminShell`: sidebar fixa em `lg+` e drawer acessível em telas menores
  (`aria-expanded`, `aria-controls`, `role="dialog"`, `aria-modal`, fechamento
  por `Escape`, overlay e link).
- `AdminTable` usa um único DOM: tabela no desktop e cartões empilhados no
  mobile (`max-md:*`), sem duplicar conteúdo e sem rolagem horizontal da página.
- Grades de indicadores e detalhes adaptam de 1 a 4 colunas; filtros usam grade
  responsiva.
- Foco visível (`focus-visible`) em links, botões e campos; `aria-current` na
  navegação ativa; `aria-label` em ações de linha; `caption`/`scope="col"` nas
  tabelas; `aria-invalid`/`aria-describedby`/`role="alert"` nos diálogos;
  `ConfirmDialog` e `RejectAnimalDialog` gerenciam foco e fechamento por
  `Escape`.
- Textos em português (`pt-BR`) e datas formatadas com `Intl.DateTimeFormat`.

## 8. Testes

Fixtures: `test/frontend/fixtures/admin.ts`.

- Unitários:
  - `test/frontend/unit/services/admin.test.ts` — URLs, query strings, métodos e
    corpos de todos os serviços administrativos.
  - `test/frontend/unit/lib/admin-errors.test.ts` — mapeamento de erros e helpers.
- Integração:
  - `test/frontend/integration/admin/layout.test.tsx` — `AdminRoute`,
    `AdminShell` (navegação/drawer/logout) e `SiteChrome`.
  - `dashboard.test.tsx` — indicadores, atividades recentes, loading/erro/retry.
  - `users.test.tsx` — filtros, paginação, bloqueio/desbloqueio, auto-bloqueio,
    detalhes, estados vazio/erro/404.
  - `animals.test.tsx` — filtros, incluir removidos, remoção lógica, detalhes.
  - `moderation.test.tsx` — fila, aprovação, rejeição com validação/erro de
    campo, estados e regras de visibilidade das ações.
  - `reports.test.tsx` — filtros, paginação, detalhes, transições
    review/resolve/reject, conflitos e denúncia finalizada.
  - `activity.test.tsx` — filtros (incluindo falha graciosa da lista de admins),
    paginação e tabela somente leitura.

### Comandos

Na raiz do monorepo:

```bash
npm run typecheck --workspace frontend
npm run test --workspace frontend -- --run
npm run build --workspace frontend
```

## 9. Ambiente e execução

- Variável relevante do frontend: `NEXT_PUBLIC_API_URL`
  (ex.: `http://localhost:3001/api`). O cliente normaliza o sufixo `/api`.
- Para rodar localmente, o backend deve estar disponível na URL configurada e o
  banco PostgreSQL ativo (ver documentação de backend/banco).
- É necessário um usuário com `role = ADMIN` e `status = ACTIVE` para acessar o
  painel. O provisionamento pode ser feito pelo seed de desenvolvimento
  (`npm run db:seed`), que cria/atualiza `admin@adoteja.test` com senha padrão
  `euadmin2026j` (sobrescreva com `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`),
  ou pelo script `npm run admin:promote --workspace backend` com `ADMIN_EMAIL`
  (ver `docs/area-administrativa-backend.md`); nenhum endpoint público de
  promoção foi criado.

## 10. Validação e limitações conhecidas

- Verificações executadas nesta entrega: typecheck, suíte de testes do frontend
  (31 arquivos, 220 testes) e build de produção Next.js.
- Smoke test com backend real local:
  - `GET /api/admin/dashboard` sem sessão retornou `401` com
    `{"error":"Autenticação necessária."}`.
  - `POST /api/auth/login` com o admin do seed retornou `200`; `GET /api/auth/me`
    e `GET /api/admin/dashboard` autenticados retornaram `200`.
  - `GET /api/animals` retornou `200` com os anúncios públicos existentes.
- O banco local de desenvolvimento possui o usuário administrador do seed, mas
  ainda não possui denúncias nem atividades administrativas; a cobertura
  funcional das telas foi feita por testes de integração com respostas reais
  mockadas conforme os contratos do backend, além do typecheck e build.
- A remoção de anúncio é lógica e não apaga a imagem do armazenamento (comportamento
  do backend). Não há tela administrativa para excluir fisicamente usuários ou
  denúncias, pois o backend não expõe essas operações.
- Não foram feitas alterações em schema Prisma, migrations, autenticação
  existente ou endpoints do backend; além do frontend, foi atualizado apenas o
  seed de desenvolvimento e os dados locais do banco.
