# Support_MS API

Backend independente do frontend estático do Support_MS.

## Estado

**Fundação inicial em desenvolvimento. Não é uma API de produção.** Neste momento existem o bootstrap NestJS, CORS por allowlist, Helmet, validação global, Prisma, schema PostgreSQL e endpoints de saúde. Autenticação, autorização, módulos de negócio, migrações aplicadas e testes ainda precisam de ser implementados.

## Requisitos

- Node.js 22
- npm
- PostgreSQL 15 ou superior

## Configuração local

\`\`\`bash
cp .env.example .env
# Edite DATABASE_URL e SESSION_SECRET
npm install
npx prisma generate
npx prisma validate
npx prisma migrate dev --name init
npm run start:dev
\`\`\`

A API escuta por omissão em http://localhost:4000.

- GET /health/live: verifica se o processo está activo.
- GET /health/ready: verifica a ligação à base de dados.
- Prefixo reservado da API: /api/v1.

## Configuração de produção

Configure DATABASE_URL, PORT, CORS_ORIGINS e SESSION_SECRET no gestor de segredos do fornecedor de alojamento. Não versionar .env, credenciais ou dumps de produção.

CORS deve conter apenas a origem exacta do frontend publicado e as origens de desenvolvimento necessárias. HTTPS é obrigatório fora do desenvolvimento local.

## Segurança e limitações

- O schema prevê hash de palavra-passe e tokens de sessão; os endpoints de autenticação ainda não foram implementados.
- O backend não deve receber dados reais até existir autenticação, RBAC, autorização por propriedade, auditoria e testes.
- health/ready deve falhar de forma segura quando PostgreSQL não está disponível.
- A capacidade de atribuição deve ser verificada no servidor numa transacção para evitar condições de corrida.
- Anexos devem usar armazenamento privado, validação do conteúdo e URLs temporárias.
