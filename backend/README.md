# Support_MS API

Backend independente do frontend estático do Support_MS. A API está sob o prefixo `/api/v1`; os health checks ficam fora desse prefixo.

## Estado

**Implementação funcional inicial, ainda não aprovada para produção.** Inclui autenticação com Argon2id, access tokens assinados, sessões renováveis com tokens opacos armazenados apenas como hash, RBAC, autorização por propriedade dos tickets, gestão inicial de utilizadores, estrutura organizacional, fluxo de tickets, auditoria de operações críticas e rate limiting. As migrações Prisma estão versionadas e são aplicadas numa instância PostgreSQL efémera pelo CI; ainda falta uma base PostgreSQL persistente alojada e a integração do frontend. A API já inclui recuperação de palavra-passe e notificações transaccionais por e-mail (entrega dependente de Resend configurado), mas ainda faltam anexos privados, fila persistente/reenvio de e-mails, testes de integração/E2E e revisão de segurança independente. A primeira versão da configuração SLA, calendários úteis, feriados e relatórios agregados já está implementada.

## Requisitos e configuração local

- Node.js 22
- npm
- PostgreSQL 15+

```bash
cp .env.example .env
# Configure DATABASE_URL, SESSION_SECRET e BOOTSTRAP_ADMIN_SECRET
npm install
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

A API escuta por omissão em `http://localhost:4000`.

## Variáveis de ambiente

- `DATABASE_URL`: ligação PostgreSQL.
- `PORT`: porta HTTP.
- `CORS_ORIGINS`: lista separada por vírgulas com origens exactas autorizadas.
- `SESSION_SECRET`: segredo aleatório com pelo menos 32 caracteres; usado para assinar access tokens.
- `BOOTSTRAP_ADMIN_SECRET`: segredo temporário, com pelo menos 24 caracteres, para criar o primeiro administrador. Remover do ambiente após o provisionamento inicial.\n- `RESEND_API_KEY` e `MAIL_FROM`: credenciais e remetente verificado para recuperação de palavra-passe e notificações.\n- `FRONTEND_URL`: URL pública do frontend para construir links de recuperação.

Gerar segredos localmente com `openssl rand -base64 48`. Nunca colocar valores reais no Git, frontend ou documentação pública.

## Endpoints

### Saúde
- `GET /health/live`: processo activo.
- `GET /health/ready`: verifica PostgreSQL.

### Autenticação
- `POST /api/v1/auth/bootstrap-admin`: provisionamento inicial único do administrador.
- `POST /api/v1/auth/login`: autenticação por e-mail e palavra-passe.
- `POST /api/v1/auth/refresh`: rotação do refresh token.
- `POST /api/v1/auth/logout`: revoga a sessão autenticada.
- `GET /api/v1/auth/me`: perfil da sessão actual.

As respostas de login e refresh incluem o perfil organizacional básico, access token (10 minutos) e refresh token rotativo (7 dias). Enviar o access token em `Authorization: Bearer <token>`. O backend guarda apenas o hash SHA-256 do refresh token. Não persistir tokens em localStorage. A integração do browser deve manter tokens em memória até ser definida uma origem de frontend/API sob domínio próprio que permita cookies Secure, HttpOnly e SameSite adequados. O GitHub Pages e um backend noutro domínio são origens/sites distintos; não presumir que cookies cross-site funcionam em todos os browsers.

### Utilizadores e organização
- `GET /api/v1/users`: administrador/gestor.
- `POST /api/v1/users`: administrador cria utilizadores.
- `PATCH /api/v1/users/:id`: administrador actualiza utilizadores; gestor pode gerir apenas contas de técnico.
- `PATCH /api/v1/users/:id/operator-profile`: gestor/admin actualiza disponibilidade, capacidade e especialidades do técnico.
- `GET /api/v1/organization/structure`: estrutura activa.
- `POST`, `PATCH` e `DELETE /api/v1/organization/units`, `/departments`, `/sectors`: administrador gere e desactiva logicamente a estrutura.

### Tickets
- `POST /api/v1/tickets`: criar ticket.
- `GET /api/v1/tickets`: listar tickets dentro do âmbito do perfil.
- `GET /api/v1/tickets/:id`: detalhe com autorização por propriedade/atribuição.
- `POST /api/v1/tickets/:id/activities`: comentário.\n- `POST /api/v1/tickets/:id/diagnosis`: diagnóstico técnico.
- `PATCH /api/v1/tickets/:id/status`: técnico/gestor actualiza estado; intervenção obrigatória ao resolver.
- `PATCH /api/v1/tickets/:id/priority`: gestor/admin altera prioridade.
- `PATCH /api/v1/tickets/:id/assignment`: gestor/admin atribui técnico, com verificação de disponibilidade e capacidade no servidor.
- `DELETE /api/v1/tickets/:id/assignment`: gestor/admin remove uma atribuição activa.
- `POST /api/v1/tickets/:id/intervention`: técnico/gestor regista a intervenção.
- `POST /api/v1/tickets/:id/confirm-resolution`: solicitante confirma encerramento.
- `POST /api/v1/tickets/:id/reopen`: solicitante reabre ticket encerrado.

### SLA e relatórios
- `GET /api/v1/sla/policies`: políticas activas.
- `POST /api/v1/sla/policies` e `PATCH /api/v1/sla/policies/:id`: administrador configura metas por prioridade.
- `GET /api/v1/sla/calendars`: gestor/admin consulta calendários.
- `POST /api/v1/sla/calendars`: administrador cria calendário com fuso horário IANA.
- `POST /api/v1/sla/calendars/:id/hours`: administrador define horário semanal.
- `POST /api/v1/sla/calendars/:id/holidays`: administrador regista feriado.
- `GET /api/v1/sla/tickets/:id`: consulta cumprimento e incumprimento dos prazos, respeitando acesso ao ticket.
- `GET /api/v1/reports/summary?from=...&to=...`: resumo por estado, prioridade, departamento e técnico (gestor/admin).

### Base de conhecimento
- `GET /api/v1/knowledge`: artigos publicados; autores consultam também os seus rascunhos; gestor/admin consultam todos.
- `GET /api/v1/knowledge/:id`: detalhe com controlo de publicação.
- `POST /api/v1/knowledge`: técnico, gestor ou administrador cria rascunho.
- `PATCH /api/v1/knowledge/:id`: autor edita o próprio rascunho; gestor/admin podem publicar ou arquivar.

## Segurança implementada

- Palavras-passe com Argon2id; nunca devolvidas pela API.
- Access tokens HS256 de curta duração; assinatura, expiração, função e sessão são validadas.
- Refresh tokens aleatórios, guardados apenas como hash, rotação de utilização única e revogação de sessão.
- Estado da conta e sessão consultados no servidor em cada pedido autenticado.
- RBAC nos controladores e validação por propriedade/atribuição nos tickets.
- DTO validation global, rejeição de propriedades não declaradas e transformação controlada.
- Helmet, CORS por allowlist sem credenciais/cookies, limite global de pedidos e limites mais restritos em autenticação.
- Registos de auditoria para criação, comentários, alterações de estado, prioridade, atribuição, confirmação e reabertura.
- Capacidade de técnico verificada dentro de transacção Serializable.

## Auditoria de dependências

A auditoria integral do backend ainda reporta vulnerabilidades em dependências de desenvolvimento (incluindo a cadeia Prisma/Jest/Nest CLI). Não foi aplicada uma actualização major forçada do Prisma: requer migração técnica e testes próprios. A auditoria de dependências de produção é executada separadamente no CI e bloqueia advisories altos/críticos.

## Limitações e bloqueios para produção

1. Não existe migração Prisma aplicada nem instância PostgreSQL ligada.
2. O frontend ainda usa localStorage; não está integrado com esta API.
3. A estratégia final de sessão no browser depende da decisão de domínio próprio para frontend e API. Não colocar refresh tokens em localStorage.
4. O rate limit actual é por processo; em produção deve ser complementado por limites no proxy/gateway ou armazenamento partilhado.
5. O provisionamento inicial deve ser executado uma vez e o segredo removido imediatamente.
6. Recuperação de palavra-passe e notificações de tickets estão implementadas no backend, mas a entrega real depende de configurar e validar Resend e domínio remetente. Ainda faltam MFA, anexos privados e fila persistente com reenvio. Os relatórios e SLA precisam de validação operacional com PostgreSQL persistente.
7. Os registos de auditoria são append-only na aplicação, mas a imutabilidade forte exige permissões/regras também na base de dados e política de retenção.
8. A verificação de capacidade usa transacção Serializable; o tratamento de conflitos concorrentes e testes de carga devem ser validados contra PostgreSQL real.
9. O SLA calcula minutos úteis com fuso horário, horários semanais e feriados. A pausa automática quando o ticket fica pendente ainda não está implementada; os campos de pausa existem no modelo, mas não são activados pelo fluxo.
10. Os incumprimentos SLA são calculados na consulta; ainda não há alertas ou notificações automáticas.
11. A API não deve receber dados institucionais reais até completar migrações, integração, testes de autorização, testes de segurança, backups e aceitação.

## Desenvolvimento

```bash
npm run typecheck
npm run build
npx prisma validate
```
