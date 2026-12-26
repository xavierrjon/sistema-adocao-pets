/** Documentação OpenAPI da API AdoteJá. */

import { SESSION_COOKIE_NAME } from "../lib/auth";
import { ANIMAL_SPECIES, ANIMAL_SPECIES_FILTER } from "../schemas/animal.schema";

const idParam = {
  name: "id",
  in: "path" as const,
  required: true,
  description: "UUID do registro.",
  schema: { type: "string", format: "uuid" },
  example: "5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01",
};

const errorResponse = (description: string, example: Record<string, unknown>) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Error" },
      example,
    },
  },
});

/** Resposta de sucesso com um schema reutilizável de components.schemas. */
const schemaResponse = (description: string, schemaName: string) => ({
  description,
  content: {
    "application/json": {
      schema: { $ref: `#/components/schemas/${schemaName}` },
    },
  },
});

/** Descrição compartilhada dos endpoints que exigem papel ADMIN. */
const adminAuthDescription =
  "Requer sessão válida e papel `ADMIN`. Usuários autenticados sem o papel recebem `403`.";

const invalidIdResponse = errorResponse("ID inválido.", {
  error: "Dados inválidos.",
  details: [{ field: "id", message: "ID deve ser um UUID válido." }],
});

const notFoundResponse = (resource: string) =>
  errorResponse(`${resource} não encontrado.`, { error: `${resource} não encontrado.` });

const internalErrorResponse = errorResponse("Erro interno do servidor.", {
  error: "Erro interno do servidor.",
});

const unauthorizedResponse = errorResponse(
  "Sessão ausente, inválida ou expirada.",
  { error: "Sessão inválida ou expirada." },
);

const unauthorizedNoCookieResponse = errorResponse(
  "Requisição sem cookie de sessão.",
  { error: "Autenticação necessária." },
);

const forbiddenResponse = errorResponse(
  "O usuário não tem permissão sobre o recurso.",
  { error: "Você não tem permissão para editar este animal." },
);

const forbiddenOriginResponse = errorResponse(
  "Origem da requisição não autorizada (proteção CSRF).",
  { error: "Origem não autorizada." },
);

const forbiddenAdminResponse = errorResponse(
  "Usuário autenticado sem permissão administrativa.",
  { error: "Acesso restrito a administradores." },
);

const conflictEmailResponse = errorResponse("E-mail já cadastrado.", {
  error: "E-mail já cadastrado.",
});

const userExample = {
  id: "8c4b1d20-3e7a-4f52-9b6d-1a2c3d4e5f60",
  name: "Maria Silva",
  email: "maria@example.com",
  role: "USER",
  status: "ACTIVE",
};

const animalExample = {
  id: "5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01",
  name: "Amber",
  species: "Gato",
  breed: "SRD",
  sex: "Femea",
  size: "Medio",
  description: "Gatinha dócil e carinhosa que procura um novo lar.",
  status: "DISPONIVEL",
  moderationStatus: "APPROVED",
  state: "SP",
  city: "São Paulo",
  imageUrl: null,
  userId: "8c4b1d20-3e7a-4f52-9b6d-1a2c3d4e5f60",
  createdAt: "2026-11-17T12:00:00.000Z",
  updatedAt: "2026-11-17T12:00:00.000Z",
  user: {
    id: "8c4b1d20-3e7a-4f52-9b6d-1a2c3d4e5f60",
    name: "Maria Silva",
  },
};

const createAnimalExample = {
  name: "Amber",
  species: "Gato",
  breed: "SRD",
  sex: "Femea",
  size: "Medio",
  description: "Gatinha dócil e carinhosa que procura um novo lar.",
  whatsapp: "31999999999",
  state: "SP",
  city: "São Paulo",
};

/** Parâmetros de pesquisa e filtro da listagem pública de animais. */
const animalListQueryParams = [
  {
    name: "q",
    in: "query" as const,
    required: false,
    description:
      "Pesquisa textual por nome, raça, descrição ou espécie. Não diferencia maiúsculas de " +
      "minúsculas e ignora espaços no início e no fim. Máximo de 120 caracteres.",
    schema: { type: "string", maxLength: 120 },
    example: "gatinha",
  },
  {
    name: "species",
    in: "query" as const,
    required: false,
    description:
      "Filtra por espécie. `Ave` corresponde à categoria Aves e `Outro` agrupa " +
      "todas as espécies que não são cães, gatos nem aves (por exemplo, coelhos). " +
      "Pode ser combinado com os demais parâmetros.",
    schema: { $ref: "#/components/schemas/AnimalSpeciesFilter" },
  },
  {
    name: "sex",
    in: "query" as const,
    required: false,
    description: "Filtra por sexo. Pode ser combinado com os demais parâmetros.",
    schema: { $ref: "#/components/schemas/AnimalSex" },
  },
  {
    name: "size",
    in: "query" as const,
    required: false,
    description: "Filtra por porte. Pode ser combinado com os demais parâmetros.",
    schema: { $ref: "#/components/schemas/AnimalSize" },
  },
];

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "AdoteJá API",
    version: "1.0.0",
    description:
      "API REST do AdoteJá para consulta e gerenciamento de animais e usuários. " +
      "Todos os endpoints estão sob o prefixo `/api`.\n\n" +
      "**Autenticação:** feita por sessões persistidas no PostgreSQL e transportadas " +
      `em um cookie \`${SESSION_COOKIE_NAME}\` \`HttpOnly\`. O token original trafega apenas no cookie; ` +
      "o banco armazena somente seu hash SHA-256. Endpoints protegidos exigem o cookie de sessão " +
      "e retornam `401` quando a sessão está ausente, inválida ou expirada.",
  },
  servers: [
    { url: "http://localhost:3001/api", description: "Desenvolvimento local" },
  ],
  tags: [
    { name: "Saúde", description: "Verificação de disponibilidade da API." },
    {
      name: "Autenticação",
      description:
        "Cadastro, login, sessão e logout. A sessão é estabelecida pelo login " +
        "(que envia o cookie de sessão) e encerrada pelo logout (que revoga a sessão e limpa o cookie).",
    },
    { name: "Animais", description: "Consulta e gerenciamento de animais." },
    { name: "Usuários", description: "Consulta de usuários responsáveis." },
    { name: "Denúncias", description: "Criação de denúncias por usuários autenticados." },
    { name: "Admin", description: "Operações administrativas (requer sessão de administrador ativo)." },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Saúde"],
        summary: "Verifica o estado da API",
        description: "Retorna `ok` quando o servidor está ativo. Não consulta o banco de dados.",
        operationId: "getHealth",
        security: [],
        responses: {
          200: {
            description: "API disponível.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Health" },
                example: { status: "ok" },
              },
            },
          },
          500: internalErrorResponse,
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Autenticação"],
        summary: "Cadastra um novo usuário",
        description:
          "Valida os dados, armazena a senha como hash bcrypt e retorna apenas os dados públicos " +
          "do usuário. Não cria sessão: após o cadastro, o cliente deve encaminhar o usuário para o login.\n\n" +
          "Limitado a 5 cadastros por hora por IP.",
        operationId: "registerUser",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterRequest" },
              example: {
                name: "Maria Silva",
                email: "maria@example.com",
                password: "SenhaSegura123",
              },
            },
          },
        },
        responses: {
          201: {
            description: "Usuário cadastrado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthUser" },
                example: userExample,
              },
            },
          },
          400: errorResponse("Dados inválidos.", {
            error: "Dados inválidos.",
            details: [{ field: "email", message: "Informe um e-mail válido." }],
          }),
          409: conflictEmailResponse,
          429: errorResponse("Muitos cadastros em pouco tempo.", {
            error: "Muitos cadastros. Tente novamente mais tarde.",
          }),
          500: internalErrorResponse,
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Autenticação"],
        summary: "Autentica um usuário e cria uma sessão",
        description:
          "Compara a senha com o hash armazenado, cria a sessão no PostgreSQL e devolve o token " +
          `original no cookie \`${SESSION_COOKIE_NAME}\` (\`HttpOnly\`, \`Path=/\`, \`SameSite\` configurável, ` +
          "`Secure` em produção). Mensagens de erro genéricas não revelam se o e-mail existe.\n\n" +
          "Sem `rememberMe`, a sessão expira em 12 horas e o cookie não tem `Max-Age` " +
          "(é removido ao fechar o navegador). Com `rememberMe: true`, sessão e cookie duram 30 dias.\n\n" +
          "Limitado a 10 tentativas por 15 minutos por IP.",
        operationId: "loginUser",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
              example: {
                email: "maria@example.com",
                password: "SenhaSegura123",
                rememberMe: true,
              },
            },
          },
        },
        responses: {
          200: {
            description:
              "Login realizado. O cookie de sessão é enviado no cabeçalho `Set-Cookie` " +
              "e deve ser reenviado pelo cliente nas chamadas subsequentes.",
            headers: {
              "Set-Cookie": {
                description: `${SESSION_COOKIE_NAME}=<token>; HttpOnly; Path=/; SameSite=Lax`,
                schema: { type: "string" },
              },
            },
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthUser" },
                example: userExample,
              },
            },
          },
          400: errorResponse("Dados inválidos.", {
            error: "Dados inválidos.",
            details: [{ field: "password", message: "Informe sua senha." }],
          }),
          401: errorResponse("Credenciais inválidas.", {
            error: "E-mail ou senha inválidos.",
          }),
          403: forbiddenOriginResponse,
          429: errorResponse("Muitas tentativas de login.", {
            error: "Muitas tentativas de login. Tente novamente em alguns minutos.",
          }),
          500: internalErrorResponse,
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Autenticação"],
        summary: "Retorna o usuário da sessão atual",
        description:
          "Localiza a sessão pelo hash do token presente no cookie, verifica a expiração e retorna " +
          "os dados públicos do usuário autenticado.",
        operationId: "getCurrentUser",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Usuário autenticado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthUser" },
                example: userExample,
              },
            },
          },
          401: unauthorizedResponse,
          500: internalErrorResponse,
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Autenticação"],
        summary: "Encerra a sessão atual",
        description:
          "Revoga a sessão no PostgreSQL e limpa o cookie com as mesmas opções usadas na criação. " +
          "Sem cookie de sessão, apenas limpa o cookie e retorna `200`.",
        operationId: "logoutUser",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Sessão encerrada e cookie removido.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/MessageResponse" },
                example: { message: "Sessão encerrada." },
              },
            },
          },
          403: forbiddenOriginResponse,
          500: internalErrorResponse,
        },
      },
    },
    "/animals": {
      get: {
        tags: ["Animais"],
        summary: "Lista animais com pesquisa e filtros",
        description:
          "Retorna apenas animais `DISPONIVEL`, ordenados do mais recente para o mais antigo, com " +
          "os dados públicos do responsável. Animais `EM_PROCESSO` ou `ADOTADO` não aparecem na " +
          "vitrine.\n\n" +
          "Todos os parâmetros são opcionais e combináveis. A pesquisa textual (`q`) e os filtros " +
          "de espécie, sexo e porte são aplicados na mesma consulta. Parâmetros com valores " +
          "fora dos enums documentados retornam `400`.\n\n" +
          "O WhatsApp do responsável nunca é incluído nesta resposta: use " +
          "`GET /animals/{id}/contact` com sessão válida.",
        operationId: "listAnimals",
        security: [],
        parameters: animalListQueryParams,
        responses: {
          200: {
            description: "Lista de animais que correspondem aos critérios (pode ser vazia).",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Animal" },
                },
                example: [animalExample],
              },
            },
          },
          400: errorResponse("Parâmetros de pesquisa ou filtro inválidos.", {
            error: "Dados inválidos.",
            details: [{ field: "size", message: "Porte deve ser: Pequeno, Medio, Grande." }],
          }),
          500: internalErrorResponse,
        },
      },
      post: {
        tags: ["Animais"],
        summary: "Cadastra um novo animal",
        description:
          "Cria um animal para o usuário autenticado: o responsável é sempre o dono da sessão " +
          "(qualquer `userId` enviado pelo cliente é ignorado). O campo `status` é opcional e, " +
          "por padrão, o backend utiliza `DISPONIVEL`.\n\n" +
          "`state` (UF) e `city` são obrigatórios no cadastro. A cidade é validada contra a API " +
          "pública do IBGE e precisa pertencer ao estado informado.\n\n" +
          "Aceita `application/json` ou `multipart/form-data`. No multipart, os campos são " +
          "enviados como texto e a foto vai no campo `image` (opcional; JPEG, PNG ou WebP, até 5 MB).",
        operationId: "createAnimal",
        security: [{ sessionCookie: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateAnimalInput" },
              example: createAnimalExample,
            },
            "multipart/form-data": {
              schema: { $ref: "#/components/schemas/CreateAnimalInput" },
              example: createAnimalExample,
            },
          },
        },
        responses: {
          201: {
            description: "Animal criado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Animal" },
                example: animalExample,
              },
            },
          },
          400: errorResponse("Dados inválidos, status inválido ou localização incompatível.", {
            error: "Dados inválidos.",
            details: [{ field: "city", message: 'A cidade "Santos" não pertence ao estado RJ.' }],
          }),
          413: errorResponse("Imagem muito grande.", {
            error: "A imagem deve ter no máximo 5 MB.",
          }),
          502: errorResponse("Falha no armazenamento de imagens.", {
            error: "Não foi possível salvar a imagem no serviço de armazenamento.",
          }),
          503: errorResponse("Serviço externo indisponível (armazenamento de imagens ou IBGE).", {
            error: "Não foi possível validar a localização com a API do IBGE. Tente novamente em instantes.",
          }),
          401: unauthorizedNoCookieResponse,
          403: forbiddenOriginResponse,
          429: errorResponse("Muitos anúncios criados.", {
            error: "Muitos anúncios criados em pouco tempo. Tente novamente mais tarde.",
          }),
          500: internalErrorResponse,
        },
      },
    },
    "/animals/me": {
      get: {
        tags: ["Animais"],
        summary: "Lista os animais do usuário autenticado",
        description:
          "Retorna apenas os animais cadastrados pelo usuário da sessão atual, ordenados do mais recente " +
          "para o mais antigo, excluindo os removidos logicamente. Sem contato privado. " +
          "Cada anúncio traz `rejectionReason` com a justificativa da última rejeição (`null` quando " +
          "nunca foi rejeitado). Esse campo aparece apenas nas respostas ao próprio responsável ou a " +
          "administradores.",
        operationId: "listMyAnimals",
        security: [{ sessionCookie: [] }],
        responses: {
          200: {
            description: "Animais do usuário autenticado (pode ser vazia).",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/OwnerAnimal" },
                },
                example: [{ ...animalExample, rejectionReason: "Fotos insuficientes para avaliação." }],
              },
            },
          },
          401: unauthorizedResponse,
          500: internalErrorResponse,
        },
      },
    },
    "/animals/{id}": {
      get: {
        tags: ["Animais"],
        summary: "Busca um animal pelo ID",
        description:
          "Retorna um animal e os dados públicos do seu responsável. Anúncios pendentes ou rejeitados " +
          "só são visíveis ao próprio responsável ou a administradores; anúncios removidos logicamente " +
          "retornam `404` para todos. Quando o leitor é o responsável ou um administrador, a resposta " +
          "inclui `rejectionReason` com a justificativa da última rejeição.",
        operationId: "getAnimal",
        security: [],
        parameters: [idParam],
        responses: {
          200: {
            description: "Animal encontrado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OwnerAnimal" },
                example: animalExample,
              },
            },
          },
          400: invalidIdResponse,
          404: notFoundResponse("Animal"),
          500: internalErrorResponse,
        },
      },
      put: {
        tags: ["Animais"],
        summary: "Atualiza um animal",
        description:
          "Atualiza parcialmente um animal. É obrigatório informar ao menos um campo. " +
          "Somente o responsável pelo animal pode atualizar seus dados, o status de adoção e a " +
          "localização; demais usuários recebem `403`.\n\n" +
          "O status aceita `DISPONIVEL`, `EM_PROCESSO` e `ADOTADO`. Novos anúncios começam como " +
          "`DISPONIVEL`, e animais em processo ou adotados devem ser exibidos como tal pelas interfaces.\n\n" +
          "Ao informar a localização, `state` e `city` devem vir juntos e a cidade é validada " +
          "contra a API do IBGE. Edições que não alteram a localização (por exemplo, só `status`) " +
          "não exigem esses campos, preservando anúncios antigos.\n\n" +
          "Editar um anúncio rejeitado não o reenvia automaticamente: `moderationStatus` e `rejectionReason` " +
          "permanecem inalterados. Para solicitar nova análise, use `POST /animals/{id}/resubmit`.\n\n" +
          "Aceita `application/json` ou `multipart/form-data`. No multipart, uma nova foto vai " +
          "no campo `image` (JPEG, PNG ou WebP, até 5 MB) e substitui a atual; para remover a " +
          "foto sem substituir, envie `removeImage=true`.",
        operationId: "updateAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateAnimalInput" },
              example: { status: "ADOTADO" },
            },
            "multipart/form-data": {
              schema: { $ref: "#/components/schemas/UpdateAnimalInput" },
              example: { status: "ADOTADO" },
            },
          },
        },
        responses: {
          200: {
            description: "Animal atualizado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Animal" },
                example: animalExample,
              },
            },
          },
          400: errorResponse("Dados inválidos, nenhum campo informado ou localização incompatível.", {
            error: "Dados inválidos.",
            details: [{ field: "", message: "Informe ao menos um campo para atualização." }],
          }),
          413: errorResponse("Imagem muito grande.", {
            error: "A imagem deve ter no máximo 5 MB.",
          }),
          502: errorResponse("Falha no armazenamento de imagens.", {
            error: "Não foi possível salvar a imagem no serviço de armazenamento.",
          }),
          503: errorResponse("Serviço externo indisponível (armazenamento de imagens ou IBGE).", {
            error: "Não foi possível validar a localização com a API do IBGE. Tente novamente em instantes.",
          }),
          401: unauthorizedResponse,
          403: forbiddenResponse,
          404: notFoundResponse("Animal"),
          500: internalErrorResponse,
        },
      },
      delete: {
        tags: ["Animais"],
        summary: "Remove um animal",
        description: "Remove permanentemente um animal cadastrado. Somente o responsável pode removê-lo.",
        operationId: "deleteAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Animal removido. Sem conteúdo de resposta." },
          400: invalidIdResponse,
          401: unauthorizedResponse,
          403: forbiddenResponse,
          404: notFoundResponse("Animal"),
          500: internalErrorResponse,
        },
      },
    },
    "/animals/{id}/resubmit": {
      post: {
        tags: ["Animais"],
        summary: "Solicita nova análise de um anúncio rejeitado",
        description:
          "Solicita explicitamente uma nova moderação para um anúncio rejeitado do próprio usuário. " +
          "Esta ação é a única que altera o estado de moderação para `PENDING`; editar o anúncio " +
          "(PUT) não reenvia automaticamente, não limpa a justificativa e não altera a moderação.\n\n" +
          "Regras:\n" +
          "- Apenas o responsável autenticado pode solicitar.\n" +
          "- O anúncio deve estar em `REJECTED` e não pode estar removido logicamente.\n" +
          "- Os dados atuais do anúncio devem passar pelas validações.\n" +
          "- Em caso de sucesso: `moderationStatus` passa para `PENDING`, `rejectionReason` atual é limpa " +
          "(o histórico administrativo permanece em `AdminActivity`) e o status de adoção não muda.\n" +
          "- Após o reenvio, o anúncio deixa de aparecer na vitrine pública e volta para a fila de moderação.",
        operationId: "resubmitAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: {
            description: "Anúncio reenviado para moderação.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OwnerAnimal" },
                example: { ...animalExample, moderationStatus: "PENDING", rejectionReason: null },
              },
            },
          },
          400: invalidIdResponse,
          401: unauthorizedResponse,
          403: forbiddenResponse,
          404: notFoundResponse("Animal"),
          409: errorResponse("Anúncio não está em estado que permita reenvio.", {
            error: "Somente anúncios rejeitados podem ser reenviados para análise.",
          }),
          422: errorResponse("Dados atuais do anúncio são inválidos para reenvio.", {
            error: "O anúncio possui dados inválidos. Corrija as informações antes de solicitar nova análise.",
          }),
          500: internalErrorResponse,
        },
      },
    },
    "/animals/{id}/contact": {
      get: {
        tags: ["Animais"],
        summary: "Consulta o contato do responsável",
        description:
          "Retorna o WhatsApp do responsável pelo animal. Exige sessão válida: as rotas públicas " +
          "de animais nunca incluem esse dado.",
        operationId: "getAnimalContact",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: {
            description: "Contato do responsável pelo animal.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AnimalContact" },
                example: {
                  animalId: "5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01",
                  animalName: "Amber",
                  responsibleName: "Maria Silva",
                  whatsapp: "31999999999",
                },
              },
            },
          },
          400: invalidIdResponse,
          401: unauthorizedResponse,
          404: notFoundResponse("Animal"),
          500: internalErrorResponse,
        },
      },
    },
    "/users/{id}": {
      get: {
        tags: ["Usuários"],
        summary: "Busca um usuário pelo ID",
        description: "Retorna os dados públicos de um usuário. A senha nunca é retornada.",
        operationId: "getUser",
        security: [],
        parameters: [idParam],
        responses: {
          200: {
            description: "Usuário encontrado.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/User" },
                example: {
                  ...userExample,
                  createdAt: "2026-11-17T12:00:00.000Z",
                  updatedAt: "2026-11-17T12:00:00.000Z",
                },
              },
            },
          },
          400: invalidIdResponse,
          404: notFoundResponse("Usuário"),
          500: internalErrorResponse,
        },
      },
    },
    "/reports": {
      post: {
        tags: ["Denúncias"],
        summary: "Cria uma denúncia de anúncio",
        description:
          "Cria uma denúncia para um anúncio. O denunciante é identificado pela sessão autenticada. " +
          "Não é possível denunciar anúncios removidos logicamente.",
        operationId: "createReport",
        security: [{ sessionCookie: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["animalId", "reason"],
                properties: {
                  animalId: { type: "string", format: "uuid" },
                  reason: { type: "string", minLength: 3, maxLength: 120 },
                  description: { type: "string", maxLength: 1000 },
                },
              },
              example: { animalId: "5f1c2e78-9b0a-4c31-8a1f-2d6e7b8c9a01", reason: "Conteúdo inadequado", description: "Informações suspeitas no anúncio." },
            },
          },
        },
        responses: {
          201: schemaResponse("Denúncia criada.", "ReportCreated"),
          400: errorResponse("Dados inválidos.", { error: "Dados inválidos.", details: [{ field: "reason", message: "Motivo deve ter entre 3 e 120 caracteres." }] }),
          401: unauthorizedNoCookieResponse,
          404: notFoundResponse("Animal"),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/dashboard": {
      get: {
        tags: ["Admin"],
        summary: "Retorna indicadores do dashboard administrativo",
        description:
          adminAuthDescription +
          " Agrega contagens de usuários, animais por status de adoção e moderação, denúncias " +
          "por situação e as 10 atividades administrativas mais recentes.",
        operationId: "getAdminDashboard",
        security: [{ sessionCookie: [] }],
        responses: {
          200: schemaResponse("Indicadores administrativos.", "AdminDashboard"),
          401: unauthorizedNoCookieResponse,
          403: forbiddenAdminResponse,
          500: internalErrorResponse,
        },
      },
    },
    "/admin/users": {
      get: {
        tags: ["Admin"],
        summary: "Lista usuários (admin)",
        description:
          adminAuthDescription +
          " Lista paginada de usuários com contadores de anúncios. Use `q` para busca por nome " +
          "ou e-mail (sem diferenciar maiúsculas/minúsculas) e combine com `role` e `status`. " +
          "Nunca retorna senha ou hash.",
        operationId: "listAdminUsers",
        security: [{ sessionCookie: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 }, description: "Página desejada (base 1)." },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }, description: "Itens por página." },
          { name: "q", in: "query", schema: { type: "string" }, description: "Busca por nome ou e-mail." },
          { name: "role", in: "query", schema: { type: "string", enum: ["USER", "ADMIN"] }, description: "Filtra pelo papel do usuário." },
          { name: "status", in: "query", schema: { type: "string", enum: ["ACTIVE", "BLOCKED"] }, description: "Filtra pelo status da conta." },
          { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "desc" }, description: "Ordem da listagem." },
        ],
        responses: {
          200: schemaResponse("Lista paginada de usuários.", "PaginatedAdminUsers"),
          400: errorResponse("Parâmetros de paginação ou filtro inválidos.", { error: "Dados inválidos.", details: [{ field: "limit", message: "Limit deve ser no máximo 100." }] }),
          401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse, 500: internalErrorResponse,
        },
      },
    },
    "/admin/users/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Detalha usuário (admin)",
        description: adminAuthDescription + " Inclui o resumo de todos os anúncios do usuário, com justificativa de rejeição e data de remoção lógica.",
        operationId: "getAdminUser",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: schemaResponse("Detalhes do usuário e seus anúncios.", "AdminUserDetails"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Usuário"), 500: internalErrorResponse,
        },
      },
    },
    "/admin/users/{id}/block": {
      patch: {
        tags: ["Admin"],
        summary: "Bloqueia usuário",
        description:
          adminAuthDescription +
          " Invalida todas as sessões do usuário, registra atividade e impede auto-bloqueio " +
          "e bloqueio do último administrador ativo.",
        operationId: "blockUser",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: schemaResponse("Usuário bloqueado.", "AdminUser"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Usuário"),
          409: errorResponse("Conflito.", { error: "Você não pode bloquear a própria conta." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/users/{id}/unblock": {
      patch: {
        tags: ["Admin"],
        summary: "Desbloqueia usuário",
        description: adminAuthDescription + " Reativa a conta e registra a atividade. Novas sessões poderão ser criadas via login.",
        operationId: "unblockUser",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: schemaResponse("Usuário desbloqueado.", "AdminUser"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Usuário"),
          409: errorResponse("Conflito.", { error: "Usuário já está ativo." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/animals": {
      get: {
        tags: ["Admin"],
        summary: "Lista anúncios (admin)",
        description:
          adminAuthDescription +
          " Por padrão, anúncios removidos logicamente são omitidos. Use `includeRemoved=true` " +
          "para inspecionar o histórico, incluindo quem removeu e quando. Filtros são combináveis.",
        operationId: "listAdminAnimals",
        security: [{ sessionCookie: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 }, description: "Página desejada (base 1)." },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }, description: "Itens por página." },
          { name: "q", in: "query", schema: { type: "string" }, description: "Busca por nome, raça, descrição ou espécie." },
          { name: "species", in: "query", schema: { $ref: "#/components/schemas/AnimalSpeciesFilter" } },
          { name: "city", in: "query", schema: { type: "string" }, description: "Busca parcial por município." },
          { name: "state", in: "query", schema: { type: "string" }, description: "UF em maiúsculas (por exemplo, SP)." },
          { name: "responsible", in: "query", schema: { type: "string" }, description: "Busca por nome/e-mail do responsável." },
          { name: "status", in: "query", schema: { $ref: "#/components/schemas/AnimalStatus" } },
          { name: "moderationStatus", in: "query", schema: { $ref: "#/components/schemas/ModerationStatus" } },
          { name: "includeRemoved", in: "query", schema: { type: "boolean", default: false }, description: "Quando `true`, inclui anúncios removidos logicamente." },
          { name: "sortBy", in: "query", schema: { type: "string", enum: ["createdAt", "name"], default: "createdAt" } },
          { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"], default: "desc" } },
        ],
        responses: {
          200: schemaResponse("Lista paginada de anúncios.", "PaginatedAdminAnimals"),
          400: errorResponse("Parâmetros de paginação ou filtro inválidos.", { error: "Dados inválidos.", details: [{ field: "moderationStatus", message: "Status de moderação inválido." }] }),
          401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse, 500: internalErrorResponse,
        },
      },
    },
    "/admin/moderation": {
      get: {
        tags: ["Admin"],
        summary: "Lista anúncios pendentes de moderação",
        description: adminAuthDescription + " Fila de anúncios com `moderationStatus=PENDING`, excluindo os removidos logicamente.",
        operationId: "listPendingModeration",
        security: [{ sessionCookie: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 }, description: "Página desejada (base 1)." },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }, description: "Itens por página." },
          { name: "q", in: "query", schema: { type: "string" }, description: "Busca por nome, raça, descrição ou responsável." },
        ],
        responses: {
          200: schemaResponse("Lista paginada de anúncios pendentes.", "PaginatedAdminAnimals"),
          400: errorResponse("Parâmetros de paginação inválidos.", { error: "Dados inválidos." }),
          401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse, 500: internalErrorResponse,
        },
      },
    },
    "/admin/animals/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Detalha anúncio (admin)",
        description:
          adminAuthDescription +
          " Inclui WhatsApp, justificativa de rejeição, último registro de rejeição da auditoria, " +
          "dados de remoção lógica e as 20 denúncias mais recentes.",
        operationId: "getAdminAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: schemaResponse("Detalhes do anúncio.", "AdminAnimalDetails"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Animal"), 500: internalErrorResponse,
        },
      },
      delete: {
        tags: ["Admin"],
        summary: "Remove anúncio logicamente (admin)",
        description:
          adminAuthDescription +
          " Marca `deletedAt` e `deletedById` e registra atividade, sem apagar o anúncio. " +
          "Denúncias, histórico de moderação e auditoria são preservados. O anúncio deixa de " +
          "aparecer nas listagens públicas e não aceita novas interações. " +
          "Não há mais conflito por denúncias vinculadas.",
        operationId: "deleteAdminAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Anúncio removido logicamente. Sem corpo de resposta." },
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Animal"),
          409: errorResponse("Conflito.", { error: "Anúncio já foi removido." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/animals/{id}/approve": {
      patch: {
        tags: ["Admin"],
        summary: "Aprova anúncio",
        description:
          adminAuthDescription +
          " Altera `moderationStatus` para `APPROVED`, limpa a justificativa de rejeição e " +
          "registra atividade. O status de adoção não é alterado.",
        operationId: "approveAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: schemaResponse("Anúncio aprovado.", "AdminAnimal"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Animal"),
          409: errorResponse("Conflito.", { error: "Anúncio já está aprovado." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/animals/{id}/reject": {
      patch: {
        tags: ["Admin"],
        summary: "Rejeita anúncio",
        description:
          adminAuthDescription +
          " Altera `moderationStatus` para `REJECTED`, salva a justificativa em `rejectionReason` " +
          "e a registra na auditoria. O responsável passa a consultar o motivo em " +
          "`GET /animals/me` ou `GET /animals/{id}`.",
        operationId: "rejectAnimal",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/RejectAnimalInput" },
              example: { reason: "Fotos insuficientes para avaliação." },
            },
          },
        },
        responses: {
          200: schemaResponse("Anúncio rejeitado.", "AdminAnimal"),
          400: errorResponse("Dados inválidos.", { error: "Dados inválidos.", details: [{ field: "reason", message: "Justificativa deve ter entre 3 e 500 caracteres." }] }),
          401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Animal"),
          409: errorResponse("Conflito.", { error: "Anúncio já está rejeitado." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/reports": {
      get: {
        tags: ["Admin"],
        summary: "Lista denúncias",
        description:
          adminAuthDescription +
          " Lista paginada de denúncias. `dateFrom` e `dateTo` filtram por data de criação; " +
          "`responsibleId` filtra pelo responsável do anúncio denunciado. " +
          "Anúncios removidos logicamente mantêm suas denúncias consultáveis.",
        operationId: "listAdminReports",
        security: [{ sessionCookie: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 }, description: "Página desejada (base 1)." },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }, description: "Itens por página." },
          { name: "status", in: "query", schema: { $ref: "#/components/schemas/ReportStatus" } },
          { name: "reason", in: "query", schema: { type: "string" }, description: "Busca parcial pelo motivo da denúncia." },
          { name: "animalId", in: "query", schema: { type: "string", format: "uuid" } },
          { name: "reporterId", in: "query", schema: { type: "string", format: "uuid" } },
          { name: "responsibleId", in: "query", schema: { type: "string", format: "uuid" }, description: "UUID do responsável pelo anúncio denunciado." },
          { name: "dateFrom", in: "query", schema: { type: "string", format: "date-time" }, description: "Data inicial do filtro (inclusive)." },
          { name: "dateTo", in: "query", schema: { type: "string", format: "date-time" }, description: "Data final do filtro (inclusive; ajustada ao fim do dia)." },
        ],
        responses: {
          200: schemaResponse("Lista paginada de denúncias.", "PaginatedAdminReports"),
          400: errorResponse("Parâmetros de paginação ou filtro inválidos.", { error: "Dados inválidos." }),
          401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse, 500: internalErrorResponse,
        },
      },
    },
    "/admin/reports/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Detalha denúncia",
        description: adminAuthDescription + " Retorna a denúncia com anúncio, denunciante e revisor.",
        operationId: "getAdminReport",
        security: [{ sessionCookie: [] }],
        parameters: [idParam],
        responses: {
          200: schemaResponse("Detalhes da denúncia.", "AdminReport"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Denúncia"), 500: internalErrorResponse,
        },
      },
    },
    "/admin/reports/{id}/review": {
      patch: {
        tags: ["Admin"],
        summary: "Marca denúncia como em análise",
        description: adminAuthDescription + " Define `status=IN_REVIEW` e registra o administrador revisor. Somente denúncias `PENDING` podem ser analisadas.",
        operationId: "reviewReport",
        security: [{ sessionCookie: [] }], parameters: [idParam],
        responses: {
          200: schemaResponse("Denúncia em análise.", "AdminReport"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Denúncia"),
          409: errorResponse("Conflito.", { error: "Somente denúncias pendentes podem ser marcadas como em análise." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/reports/{id}/resolve": {
      patch: {
        tags: ["Admin"],
        summary: "Resolve denúncia",
        description: adminAuthDescription + " Define `status=RESOLVED`, preenche `resolvedAt` e registra atividade. Não é permitido resolver denúncias já resolvidas ou rejeitadas.",
        operationId: "resolveReport",
        security: [{ sessionCookie: [] }], parameters: [idParam],
        responses: {
          200: schemaResponse("Denúncia resolvida.", "AdminReport"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Denúncia"),
          409: errorResponse("Conflito.", { error: "Denúncia já está resolvida." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/reports/{id}/reject": {
      patch: {
        tags: ["Admin"],
        summary: "Rejeita denúncia",
        description: adminAuthDescription + " Define `status=REJECTED`, preenche `resolvedAt` e registra atividade. Não é permitido rejeitar denúncias já rejeitadas ou resolvidas.",
        operationId: "rejectReport",
        security: [{ sessionCookie: [] }], parameters: [idParam],
        responses: {
          200: schemaResponse("Denúncia rejeitada.", "AdminReport"),
          400: invalidIdResponse, 401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse,
          404: notFoundResponse("Denúncia"),
          409: errorResponse("Conflito.", { error: "Denúncia já está rejeitada." }),
          500: internalErrorResponse,
        },
      },
    },
    "/admin/activities": {
      get: {
        tags: ["Admin"],
        summary: "Lista atividades administrativas",
        description:
          adminAuthDescription +
          " Histórico de auditoria com filtros por ação, tipo/ID da entidade, administrador e " +
          "intervalo de datas. Em rejeições de anúncio, `description` contém a justificativa.",
        operationId: "listAdminActivities",
        security: [{ sessionCookie: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 }, description: "Página desejada (base 1)." },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }, description: "Itens por página." },
          { name: "action", in: "query", schema: { type: "string" }, description: "Busca parcial pela ação." },
          { name: "entityType", in: "query", schema: { type: "string" }, description: "Filtra por tipo de entidade (USER, ANIMAL, REPORT)." },
          { name: "entityId", in: "query", schema: { type: "string" } },
          { name: "adminId", in: "query", schema: { type: "string", format: "uuid" } },
          { name: "dateFrom", in: "query", schema: { type: "string", format: "date-time" }, description: "Data inicial do filtro (inclusive)." },
          { name: "dateTo", in: "query", schema: { type: "string", format: "date-time" }, description: "Data final do filtro (inclusive; ajustada ao fim do dia)." },
        ],
        responses: {
          200: schemaResponse("Lista paginada de atividades.", "PaginatedAdminActivities"),
          400: errorResponse("Parâmetros de paginação ou filtro inválidos.", { error: "Dados inválidos." }),
          401: unauthorizedNoCookieResponse, 403: forbiddenAdminResponse, 500: internalErrorResponse,
        },
      },
    },

  },
  components: {
    securitySchemes: {
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: SESSION_COOKIE_NAME,
        description:
          "Sessão opaca persistida no PostgreSQL. O token original trafega apenas em um cookie " +
          "`HttpOnly`; o banco armazena somente seu hash SHA-256. O cookie é estabelecido por " +
          "`POST /auth/login` e removido por `POST /auth/logout`.",
      },
    },
    schemas: {
      Health: {
        type: "object",
        properties: {
          status: { type: "string", example: "ok" },
        },
        required: ["status"],
      },
      RegisterRequest: {
        type: "object",
        required: ["name", "email", "password"],
        properties: {
          name: { type: "string", minLength: 2, maxLength: 120, example: "Maria Silva" },
          email: { type: "string", format: "email", example: "maria@example.com" },
          password: {
            type: "string",
            format: "password",
            minLength: 8,
            maxLength: 72,
            description: "Mínimo de 8 caracteres. Armazenado como hash bcrypt.",
            example: "SenhaSegura123",
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "maria@example.com" },
          password: { type: "string", format: "password", example: "SenhaSegura123" },
          rememberMe: {
            type: "boolean",
            default: false,
            description: "Quando `true`, cria sessão persistente e cookie com validade de 30 dias.",
          },
        },
      },
      AuthUser: {
        type: "object",
        description: "Dados públicos do usuário retornados pela autenticação. Nunca inclui senha ou hash.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          role: { type: "string", enum: ["USER", "ADMIN"] },
          status: { type: "string", enum: ["ACTIVE", "BLOCKED"] },
        },
        required: ["id", "name", "email", "role", "status"],
        example: userExample,
      },
      User: {
        type: "object",
        description: "Dados públicos de um usuário. Nunca inclui senha ou hash.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: ["id", "name", "email", "createdAt", "updatedAt"],
      },
      AnimalStatus: {
        type: "string",
        enum: ["DISPONIVEL", "EM_PROCESSO", "ADOTADO"],
        description:
          "Situação do animal no processo de adoção. `DISPONIVEL` é o padrão de novos anúncios; " +
          "`EM_PROCESSO` e `ADOTADO` indicam que o animal não está mais disponível.",
        example: "DISPONIVEL",
      },
      ModerationStatus: {
        type: "string",
        enum: ["PENDING", "APPROVED", "REJECTED"],
        description: "Situação de moderação do anúncio. Novos anúncios começam como PENDING.",
        example: "APPROVED",
      },
      AnimalState: {
        type: "string",
        pattern: "^[A-Z]{2}$",
        description: "Sigla da UF (estado) conforme as localidades do IBGE.",
        example: "SP",
      },
      AnimalSpecies: {
        type: "string",
        enum: [...ANIMAL_SPECIES],
        example: "Gato",
      },
      AnimalSpeciesFilter: {
        type: "string",
        enum: [...ANIMAL_SPECIES_FILTER],
        description:
          "Espécie usada na filtragem. `Ave` corresponde à categoria Aves e " +
          "`Outro` agrupa todas as espécies que não são cães, gatos nem aves.",
        example: "Gato",
      },
      AnimalSex: {
        type: "string",
        enum: ["Macho", "Femea"],
        example: "Femea",
      },
      AnimalSize: {
        type: "string",
        enum: ["Pequeno", "Medio", "Grande"],
        example: "Medio",
      },
      AnimalOwner: {
        type: "object",
        description: "Dados públicos do usuário responsável pelo animal, sem contato privado.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
        },
        required: ["id", "name"],
        example: {
          id: "8c4b1d20-3e7a-4f52-9b6d-1a2c3d4e5f60",
          name: "Maria Silva",
        },
      },
      Animal: {
        type: "object",
        description:
          "Animal com dados públicos do responsável. O WhatsApp do responsável nunca é incluído: " +
          "use `GET /animals/{id}/contact` com sessão válida.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          species: { $ref: "#/components/schemas/AnimalSpecies" },
          breed: { type: "string" },
          sex: { $ref: "#/components/schemas/AnimalSex" },
          size: { $ref: "#/components/schemas/AnimalSize" },
          description: { type: "string" },
          status: { $ref: "#/components/schemas/AnimalStatus" },
          moderationStatus: { $ref: "#/components/schemas/ModerationStatus" },
          state: {
            allOf: [{ $ref: "#/components/schemas/AnimalState" }],
            nullable: true,
            description: "UF onde o animal se encontra. `null` em anúncios anteriores à localização.",
          },
          city: {
            type: "string",
            nullable: true,
            description: "Município onde o animal se encontra. `null` em anúncios anteriores à localização.",
            example: "São Paulo",
          },
          imageUrl: {
            type: "string",
            format: "uri",
            nullable: true,
            description: "URL pública da foto do animal. `null` quando o anúncio não tem imagem.",
            example: "https://res.cloudinary.com/exemplo/image/upload/v1730000000/adoteja/animals/uuid.jpg",
          },
          userId: { type: "string", format: "uuid" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          user: {
            allOf: [{ $ref: "#/components/schemas/AnimalOwner" }],
            nullable: true,
          },
        },
        required: [
          "id",
          "name",
          "species",
          "breed",
          "sex",
          "size",
          "description",
          "status",
          "moderationStatus",
          "state",
          "city",
          "userId",
          "createdAt",
          "updatedAt",
          "user",
        ],
        example: animalExample,
      },
      AnimalContact: {
        type: "object",
        description: "Contato privado do responsável, disponível apenas com sessão válida.",
        properties: {
          animalId: { type: "string", format: "uuid" },
          animalName: { type: "string" },
          responsibleName: { type: "string" },
          whatsapp: { type: "string", example: "31999999999" },
        },
        required: ["animalId", "animalName", "responsibleName", "whatsapp"],
      },
      CreateAnimalInput: {
        type: "object",
        description:
          "O responsável é sempre o usuário autenticado; não é possível informar `userId`. " +
          "`moderationStatus` e `rejectionReason` são controlados pela administração e ignorados se enviados.",
        properties: {
          name: { type: "string", minLength: 1, example: "Amber" },
          species: { $ref: "#/components/schemas/AnimalSpecies" },
          breed: { type: "string", minLength: 1, example: "SRD" },
          sex: { $ref: "#/components/schemas/AnimalSex" },
          size: { $ref: "#/components/schemas/AnimalSize" },
          description: { type: "string", minLength: 1, example: "Gatinha dócil e carinhosa." },
          whatsapp: {
            type: "string",
            pattern: "^\\d{10,11}$",
            description: "Somente dígitos, com DDD. Retornado apenas via contato autenticado.",
            example: "31999999999",
          },
          status: { $ref: "#/components/schemas/AnimalStatus" },
          state: { $ref: "#/components/schemas/AnimalState" },
          city: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Município do IBGE pertencente à UF informada.",
            example: "São Paulo",
          },
        },
        required: [
          "name",
          "species",
          "breed",
          "sex",
          "size",
          "description",
          "whatsapp",
          "state",
          "city",
        ],
      },
      UpdateAnimalInput: {
        type: "object",
        minProperties: 1,
        description:
          "Todos os campos são opcionais, mas ao menos um deve ser informado. " +
          "`state` e `city` devem ser enviados juntos e validados pelo IBGE. " +
          "Para alterar apenas o status, envie somente `status`. " +
          "`moderationStatus` e `rejectionReason` são controlados pela administração e ignorados se enviados.",
        properties: {
          name: { type: "string", minLength: 1, example: "Amber" },
          species: { $ref: "#/components/schemas/AnimalSpecies" },
          breed: { type: "string", minLength: 1, example: "SRD" },
          sex: { $ref: "#/components/schemas/AnimalSex" },
          size: { $ref: "#/components/schemas/AnimalSize" },
          description: { type: "string", minLength: 1, example: "Gatinha dócil e carinhosa." },
          whatsapp: { type: "string", pattern: "^\\d{10,11}$", example: "31999999999" },
          status: { $ref: "#/components/schemas/AnimalStatus" },
          state: { $ref: "#/components/schemas/AnimalState" },
          city: { type: "string", minLength: 1, maxLength: 120, example: "São Paulo" },
        },
        example: { status: "ADOTADO" },
      },
      PaginationMeta: {
        type: "object",
        description: "Metadados de paginação presentes em todas as listagens paginadas.",
        properties: {
          total: { type: "integer", minimum: 0, description: "Total de registros que correspondem aos filtros." },
          page: { type: "integer", minimum: 1 },
          limit: { type: "integer", minimum: 1, maximum: 100 },
          totalPages: { type: "integer", minimum: 1 },
          hasNextPage: { type: "boolean" },
          hasPreviousPage: { type: "boolean" },
        },
        required: ["total", "page", "limit", "totalPages", "hasNextPage", "hasPreviousPage"],
      },
      OwnerAnimal: {
        allOf: [
          { $ref: "#/components/schemas/Animal" },
          {
            type: "object",
            description:
              "Animal retornado ao próprio responsável ou a administradores. " +
              "O campo `rejectionReason` não é enviado a terceiros nem a usuários não autenticados.",
            properties: {
              rejectionReason: {
                type: "string",
                nullable: true,
                description: "Justificativa da última rejeição de moderação. `null` quando o anúncio não foi rejeitado.",
                example: "Fotos insuficientes para avaliação.",
              },
            },
          },
        ],
      },
      AdminActor: {
        type: "object",
        description: "Identificação pública do administrador responsável por uma ação.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
        },
        required: ["id", "name", "email"],
      },
      AdminUser: {
        type: "object",
        description: "Usuário na área administrativa. Nunca inclui senha ou hash.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          role: { type: "string", enum: ["USER", "ADMIN"] },
          status: { type: "string", enum: ["ACTIVE", "BLOCKED"] },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          animalsCount: {
            type: "integer",
            minimum: 0,
            description: "Quantidade de anúncios do usuário, incluindo os removidos logicamente.",
          },
          deletedAnimalsCount: {
            type: "integer",
            minimum: 0,
            description: "Quantidade de anúncios removidos logicamente pelo usuário.",
          },
        },
        required: [
          "id", "name", "email", "role", "status", "createdAt", "updatedAt",
          "animalsCount", "deletedAnimalsCount",
        ],
      },
      AdminUserAnimal: {
        type: "object",
        description: "Resumo de um anúncio do usuário no detalhe administrativo.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          species: { $ref: "#/components/schemas/AnimalSpecies" },
          status: { $ref: "#/components/schemas/AnimalStatus" },
          moderationStatus: { $ref: "#/components/schemas/ModerationStatus" },
          rejectionReason: {
            type: "string", nullable: true,
            description: "Justificativa da última rejeição. `null` quando não foi rejeitado.",
          },
          deletedAt: {
            type: "string", format: "date-time", nullable: true,
            description: "Data da remoção lógica. `null` quando o anúncio está ativo.",
          },
          createdAt: { type: "string", format: "date-time" },
          city: { type: "string", nullable: true },
          state: { $ref: "#/components/schemas/AnimalState" },
          imageUrl: { type: "string", format: "uri", nullable: true },
        },
        required: [
          "id", "name", "species", "status", "moderationStatus", "rejectionReason",
          "deletedAt", "createdAt", "city", "state", "imageUrl",
        ],
      },
      AdminUserDetails: {
        allOf: [
          { $ref: "#/components/schemas/AdminUser" },
          {
            type: "object",
            properties: {
              animals: { type: "array", items: { $ref: "#/components/schemas/AdminUserAnimal" } },
            },
            required: ["animals"],
          },
        ],
      },
      PaginatedAdminUsers: {
        type: "object",
        properties: {
          items: { type: "array", items: { $ref: "#/components/schemas/AdminUser" } },
          pagination: { $ref: "#/components/schemas/PaginationMeta" },
        },
        required: ["items", "pagination"],
      },
      AdminResponsible: {
        type: "object",
        nullable: true,
        description: "Responsável pelo anúncio. `null` se a conta tiver sido removida.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          status: { type: "string", enum: ["ACTIVE", "BLOCKED"] },
        },
        required: ["id", "name", "email", "status"],
      },
      AdminAnimal: {
        type: "object",
        description:
          "Anúncio na área administrativa. Inclui WhatsApp, justificativa de rejeição, " +
          "dados de remoção lógica e quantidade de denúncias.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          species: { $ref: "#/components/schemas/AnimalSpecies" },
          breed: { type: "string" },
          sex: { $ref: "#/components/schemas/AnimalSex" },
          size: { $ref: "#/components/schemas/AnimalSize" },
          description: { type: "string" },
          status: { $ref: "#/components/schemas/AnimalStatus" },
          moderationStatus: { $ref: "#/components/schemas/ModerationStatus" },
          rejectionReason: {
            type: "string", nullable: true,
            description: "Justificativa da última rejeição. `null` quando o anúncio não foi rejeitado.",
          },
          state: { type: "string", nullable: true },
          city: { type: "string", nullable: true },
          whatsapp: { type: "string", description: "Contato privado do responsável, visível apenas para administradores." },
          imageUrl: { type: "string", format: "uri", nullable: true },
          userId: { type: "string", format: "uuid" },
          deletedAt: {
            type: "string", format: "date-time", nullable: true,
            description: "Data da remoção lógica. `null` quando o anúncio está ativo.",
          },
          deletedBy: {
            allOf: [{ $ref: "#/components/schemas/AdminActor" }],
            nullable: true,
            description: "Administrador que removeu o anúncio. `null` se não foi removido.",
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          responsible: { $ref: "#/components/schemas/AdminResponsible" },
          reportsCount: { type: "integer", minimum: 0, description: "Quantidade de denúncias vinculadas, preservadas mesmo após remoção lógica." },
        },
        required: [
          "id", "name", "species", "breed", "sex", "size", "description", "status",
          "moderationStatus", "rejectionReason", "state", "city", "whatsapp", "imageUrl",
          "userId", "deletedAt", "deletedBy", "createdAt", "updatedAt", "responsible", "reportsCount",
        ],
      },
      AdminAnimalReport: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          reason: { type: "string" },
          status: { $ref: "#/components/schemas/ReportStatus" },
          createdAt: { type: "string", format: "date-time" },
          resolvedAt: { type: "string", format: "date-time", nullable: true },
          reporter: { $ref: "#/components/schemas/AdminActor" },
        },
        required: ["id", "reason", "status", "createdAt", "resolvedAt", "reporter"],
      },
      LatestRejection: {
        type: "object",
        nullable: true,
        description: "Última rejeição registrada na auditoria. `null` quando o anúncio nunca foi rejeitado.",
        properties: {
          description: { type: "string", description: "Justificativa registrada pelo administrador." },
          createdAt: { type: "string", format: "date-time" },
          admin: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              name: { type: "string" },
            },
            required: ["id", "name"],
          },
        },
        required: ["description", "createdAt", "admin"],
      },
      AdminAnimalDetails: {
        allOf: [
          { $ref: "#/components/schemas/AdminAnimal" },
          {
            type: "object",
            properties: {
              reports: { type: "array", items: { $ref: "#/components/schemas/AdminAnimalReport" }, description: "Últimas 20 denúncias do anúncio, ordenadas da mais recente para a mais antiga." },
              latestRejection: { $ref: "#/components/schemas/LatestRejection" },
            },
            required: ["reports", "latestRejection"],
          },
        ],
      },
      PaginatedAdminAnimals: {
        type: "object",
        properties: {
          items: { type: "array", items: { $ref: "#/components/schemas/AdminAnimal" } },
          pagination: { $ref: "#/components/schemas/PaginationMeta" },
        },
        required: ["items", "pagination"],
      },
      RejectAnimalInput: {
        type: "object",
        required: ["reason"],
        properties: {
          reason: {
            type: "string", minLength: 3, maxLength: 500,
            description: "Justificativa da rejeição, exibida ao responsável e registrada na auditoria.",
            example: "Fotos insuficientes para avaliação.",
          },
        },
      },
      ReportStatus: {
        type: "string",
        enum: ["PENDING", "IN_REVIEW", "RESOLVED", "REJECTED"],
        description: "Situação da denúncia.",
      },
      ReportUser: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
        },
        required: ["id", "name", "email"],
      },
      ReportAnimal: {
        type: "object",
        description: "Anúncio denunciado. `deletedAt` indica remoção lógica; a denúncia é preservada.",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          species: { $ref: "#/components/schemas/AnimalSpecies" },
          status: { $ref: "#/components/schemas/AnimalStatus" },
          moderationStatus: { $ref: "#/components/schemas/ModerationStatus" },
          deletedAt: { type: "string", format: "date-time", nullable: true },
          imageUrl: { type: "string", format: "uri", nullable: true },
          city: { type: "string", nullable: true },
          state: { type: "string", nullable: true },
          user: { $ref: "#/components/schemas/ReportUser" },
        },
        required: [
          "id", "name", "species", "status", "moderationStatus", "deletedAt",
          "imageUrl", "city", "state", "user",
        ],
      },
      AdminReport: {
        type: "object",
        description: "Denúncia na área administrativa, com anúncio e usuários envolvidos.",
        properties: {
          id: { type: "string", format: "uuid" },
          reason: { type: "string" },
          description: { type: "string", nullable: true },
          status: { $ref: "#/components/schemas/ReportStatus" },
          createdAt: { type: "string", format: "date-time" },
          resolvedAt: { type: "string", format: "date-time", nullable: true },
          reporter: { $ref: "#/components/schemas/ReportUser" },
          reviewedBy: {
            allOf: [{ $ref: "#/components/schemas/ReportUser" }],
            nullable: true,
            description: "Administrador que revisou a denúncia. `null` enquanto não foi analisada.",
          },
          animal: { $ref: "#/components/schemas/ReportAnimal" },
        },
        required: [
          "id", "reason", "description", "status", "createdAt", "resolvedAt",
          "reporter", "reviewedBy", "animal",
        ],
      },
      PaginatedAdminReports: {
        type: "object",
        properties: {
          items: { type: "array", items: { $ref: "#/components/schemas/AdminReport" } },
          pagination: { $ref: "#/components/schemas/PaginationMeta" },
        },
        required: ["items", "pagination"],
      },
      ReportCreated: {
        type: "object",
        description: "Denúncia recém-criada, com situação `PENDING`.",
        properties: {
          id: { type: "string", format: "uuid" },
          reporterId: { type: "string", format: "uuid" },
          animalId: { type: "string", format: "uuid" },
          reason: { type: "string" },
          description: { type: "string", nullable: true },
          status: { $ref: "#/components/schemas/ReportStatus" },
          createdAt: { type: "string", format: "date-time" },
        },
        required: ["id", "reporterId", "animalId", "reason", "description", "status", "createdAt"],
      },
      AdminActivity: {
        type: "object",
        description: "Registro de auditoria de uma ação administrativa.",
        properties: {
          id: { type: "string", format: "uuid" },
          action: {
            type: "string",
            enum: ["BLOCK_USER", "UNBLOCK_USER", "APPROVE_ANIMAL", "REJECT_ANIMAL", "REMOVE_ANIMAL", "REVIEW_REPORT", "RESOLVE_REPORT", "REJECT_REPORT"],
            description: "Ação executada.",
          },
          entityType: { type: "string", enum: ["USER", "ANIMAL", "REPORT"], description: "Tipo do registro afetado." },
          entityId: { type: "string", format: "uuid" },
          description: { type: "string", description: "Descrição legível da ação; em rejeições contém a justificativa." },
          createdAt: { type: "string", format: "date-time" },
          admin: { $ref: "#/components/schemas/AdminActor" },
        },
        required: ["id", "action", "entityType", "entityId", "description", "createdAt", "admin"],
      },
      PaginatedAdminActivities: {
        type: "object",
        properties: {
          items: { type: "array", items: { $ref: "#/components/schemas/AdminActivity" } },
          pagination: { $ref: "#/components/schemas/PaginationMeta" },
        },
        required: ["items", "pagination"],
      },
      AdminDashboard: {
        type: "object",
        description: "Indicadores agregados exibidos no painel administrativo.",
        properties: {
          users: {
            type: "object",
            properties: {
              total: { type: "integer", minimum: 0 },
              active: { type: "integer", minimum: 0 },
              blocked: { type: "integer", minimum: 0 },
            },
            required: ["total", "active", "blocked"],
          },
          animals: {
            type: "object",
            properties: {
              total: { type: "integer", minimum: 0 },
              available: { type: "integer", minimum: 0 },
              inProcess: { type: "integer", minimum: 0 },
              adopted: { type: "integer", minimum: 0 },
              pendingModeration: { type: "integer", minimum: 0 },
              approved: { type: "integer", minimum: 0 },
              rejected: { type: "integer", minimum: 0 },
            },
            required: ["total", "available", "inProcess", "adopted", "pendingModeration", "approved", "rejected"],
          },
          reports: {
            type: "object",
            properties: {
              total: { type: "integer", minimum: 0 },
              pending: { type: "integer", minimum: 0 },
              inReview: { type: "integer", minimum: 0 },
              resolved: { type: "integer", minimum: 0 },
              rejected: { type: "integer", minimum: 0 },
            },
            required: ["total", "pending", "inReview", "resolved", "rejected"],
          },
          recentActivities: {
            type: "array",
            description: "Últimas 10 atividades administrativas, da mais recente para a mais antiga.",
            items: { $ref: "#/components/schemas/AdminActivity" },
          },
        },
        required: ["users", "animals", "reports", "recentActivities"],
      },
      MessageResponse: {
        type: "object",
        properties: { message: { type: "string", example: "Sessão encerrada." } },
        required: ["message"],
      },
      Error: {
        type: "object",
        properties: {
          error: { type: "string", example: "Não foi possível concluir a solicitação." },
          details: {
            type: "array",
            description: "Presente em erros de validação.",
            items: {
              type: "object",
              properties: {
                field: { type: "string", example: "name" },
                message: { type: "string", example: "Nome é obrigatório." },
              },
            },
          },
        },
        required: ["error"],
      },
    },
  },
};
