# AdoteJá

Plataforma web para divulgação e adoção responsável de animais.

O AdoteJá conecta pessoas interessadas em adotar animais a responsáveis que desejam encontrar um novo lar para seus pets.

- **Documentação técnica:** [documentação-adoteja.pdf](docs/documentacao-adoteja.pdf)
- **Documentação da API:** [https://adoteja-api.onrender.com/api/docs](https://adoteja-api.onrender.com/api/docs)

## Funcionalidades

- Cadastro e autenticação de usuários
- Listagem, pesquisa e filtros de animais
- Visualização dos detalhes dos animais
- Cadastro, edição e exclusão de anúncios
- Alteração do status de adoção
- Contato com o responsável pelo WhatsApp
- Upload de imagens
- Interface responsiva

## Tecnologias

- **Frontend:** Next.js, React, TypeScript e Tailwind CSS
- **Backend:** Node.js, Express e TypeScript
- **Banco:** PostgreSQL e Prisma
- **Testes:** Vitest, Testing Library e Supertest
- **Imagem:** Cloudinary
- **Localização:** API do IBGE
- **CI/CD:** GitHub Actions
- **Frontend em produção:** Vercel
- **API em produção:** Render

## Estrutura

```text
sistema-adocao-pets/
├── backend/
├── frontend/
├── test/
├── docs/
│   └── wireframes/
├── docker-compose.yml
├── package.json
├── .env.example
└── README.md
```

## Pré-requisitos

- Node.js 22+
- npm
- Docker e Docker Compose
- Git

## Instalação

```bash
git clone git@github.com:xavierrjon/sistema-adocao-pets.git
cd sistema-adocao-pets
npm install
cp .env.example .env
```

Configure as variáveis do `.env`:

```env
POSTGRES_USER=adoteja
POSTGRES_PASSWORD=sua-senha
POSTGRES_DB=adoteja
POSTGRES_PORT=5432
DATABASE_URL=postgresql://adoteja:sua-senha@localhost:5432/adoteja?schema=public

PORT=3001
FRONTEND_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3001/api

CLOUDINARY_CLOUD_NAME=seu-cloud-name
CLOUDINARY_API_KEY=sua-api-key
CLOUDINARY_API_SECRET=sua-api-secret
```

## Banco de dados

Inicie o PostgreSQL:

```bash
docker compose up -d
```

Execute as migrations:

```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

Para visualizar o banco:

```bash
npx prisma studio
```

- `users`
- `animals`
- `sessions`

## Execução

### Backend

```bash
cd backend
npm install
npm run dev
```

API:

```text
http://localhost:3001
```

### Frontend

Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Aplicação:

```text
http://localhost:3000
```

### API

Health check:

```text
GET http://localhost:3001/api/health
```

Swagger:

```text
http://localhost:3001/api/docs
```

## Dependências

As dependências e scripts estão definidos nos arquivos:

```text
package.json
frontend/package.json
backend/package.json
```

Principais dependências:

- Next.js / React
- Express
- TypeScript
- Prisma
- Zod
- bcryptjs
- Tailwind CSS
- Vitest
- Testing Library
- Supertest

## Testes

Na raiz:

```bash
npm test
```

Backend:

```bash
npm run test:backend
```

Frontend:

```bash
npm run test:frontend
```

Verificação de tipos:

```bash
npm run typecheck
```

Build:

```bash
npm run build
```

## Deploy

### Frontend — Vercel

O frontend está publicado na Vercel:

```text
https://adoteja-am.vercel.app
```

Em produção, o frontend utiliza:

```env
NEXT_PUBLIC_API_URL=/api
```

As requisições `/api/*` são encaminhadas para a API através do rewrite configurado no Next.js.

### Backend — Render

A API está publicada no Render:

```text
https://adoteja-api.onrender.com/api
```

O backend utiliza as variáveis de ambiente de produção, incluindo `DATABASE_URL`, `FRONTEND_URL` e as credenciais do Cloudinary.

## CI/CD

O projeto utiliza GitHub Actions para executar automaticamente:

- Typecheck
- Testes
- Build

O workflow está em:

```text
.github/workflows/ci.yml
```

## Fluxo de branches

```text
main
└── develop
    ├── feature/*
    ├── fix/*
    └── docs/*
```

As alterações são integradas por Pull Requests.