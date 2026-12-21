# Biblioteca Pessoal

Aplicação full stack para catalogar livros lidos e publicar avaliações pessoais.

## Arquitetura

- `frontend/`: React, TypeScript, Vite e React Router.
- `backend/`: Node.js, TypeScript e Express, com API REST e validação Zod.
- PostgreSQL com Prisma 7; o modelo e a migration inicial estão em `backend/prisma/`.

Frontend e backend são workspaces independentes, instalados a partir da raiz.

## Interface pública (Etapas 2 e 5)

A página inicial carrega livros e estatísticas da API ligada ao PostgreSQL, com busca por título/autor, filtros por gênero e avaliação, ordenação e páginas individuais. O banco começa sem livros; nenhum título ou avaliação fictícia é exibido. Configure `VITE_API_URL` conforme `frontend/.env.example` ao apontar o frontend para outra API.

## API disponível

- `GET /health`: estado do servidor.
- `GET /api/books`: lista livros; aceita `search`, `genre`, `minRating` e `sort` (`recent`, `title` ou `rating`).
- `GET /api/books/:id`: consulta um livro.
- `GET /api/books/stats`: totais, média das avaliações, gêneros, favoritos e livros cadastrados por ano.
- `POST`, `PUT` e `DELETE /api/books`: operações administrativas, com token JWT de administrador.

As respostas da API usam `{ "data": ... }`. O acesso administrativo é feito por `POST /api/auth/login`; as rotas de escrita e `GET /api/auth/session` exigem um JWT de curta duração com o papel `admin`. Não há cadastro público.

## Administração e capas (Etapa 6)

1. Configure as variáveis privadas do backend em `backend/.env`. Gere o hash da senha de administrador com `npm run admin:hash-password --workspace backend` em um terminal interativo (a senha não é exibida) e copie o hash resultante para `ADMIN_PASSWORD_HASH`. Configure `JWT_SECRET` com pelo menos 32 caracteres aleatórios.
2. O bucket `book-covers` no Neon Object Storage é público para leitura; o backend usa as credenciais S3 de `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3` e `AWS_REGION`. Em ambientes ligados ao Neon, carregue-as com `neon env pull --env AWS_ACCESS_KEY_ID,AWS_SECRET_ACCESS_KEY,AWS_ENDPOINT_URL_S3,AWS_REGION --file backend/.env` e defina `BOOK_COVERS_BUCKET=book-covers`.
3. Execute `npm run dev`, abra `/admin/login` e entre com a senha configurada. O painel permite cadastrar, editar, favoritar e excluir livros; capas JPEG, PNG e WebP são limitadas a 5 MB e armazenadas como objetos, enquanto o banco guarda sua chave.

As capas usam URLs públicas imutáveis do bucket. O login limita tentativas por IP; a sessão fica em `sessionStorage` e expira após oito horas. Em produção, use HTTPS, configure a origem exata em `FRONTEND_ORIGIN` e prefira colocar um CDN diante do bucket para servir imagens.

## PostgreSQL e Prisma (Etapa 4)

O projeto está vinculado ao PostgreSQL gerenciado no Neon. A migration inicial (`20261221150000_init`) já foi aplicada ao banco. A URL de conexão fica somente em `backend/.env`; esse arquivo e o contexto local `.neon` são ignorados pelo Git.

Neste ambiente, atualize a URL com `neon env pull --env DATABASE_URL --file backend/.env`. Para aplicar migrations pendentes em desenvolvimento, execute `npm run prisma:migrate --workspace backend`. Em outro ambiente, configure `DATABASE_URL` a partir de `backend/.env.example` antes de executar a migration.

## Requisitos

- Node.js 20.19+ ou 22.12+
- npm 10+

## Comandos

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

O frontend inicia no endereço exibido pelo Vite. A API Express inicia em `http://localhost:3000` e disponibiliza `GET /health`.

## Configuração local

Para usar outra instância ou executar o projeto em uma nova máquina, configure as variáveis de `backend/.env.example` em `backend/.env` e `VITE_API_URL` de `frontend/.env.example` em `frontend/.env.local`. Não versione arquivos `.env`, o contexto `.neon` nem credenciais.
