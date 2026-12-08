# Support_MS — Arquitectura do Backend e Modelo de Dados

**Versão:** 2.0  
**Estado:** arquitectura aprovada para implementação  
**Data:** 08-12-2026  
**Decisão de alojamento:** frontend estático no GitHub Pages; backend/API independente; PostgreSQL centralizado.

> Este documento descreve a arquitectura alvo. A API e a base de dados ainda não estão ligadas à demonstração. Não introduzir dados reais até a autenticação e autorização server-side estarem implementadas.

## 1. Decisões confirmadas

- O frontend permanece no GitHub Pages, como exportação estática Next.js.
- O backend será uma aplicação independente, publicada num serviço compatível com Node.js.
- PostgreSQL será a fonte central dos dados.
- O frontend comunica com o backend através de HTTPS e API REST.
- A gestão é feita por uma equipa de TI.
- Funcionários podem abrir e acompanhar as próprias ocorrências.
- A organização contém múltiplos departamentos e sectores.
- A identificação de equipamentos é manual no registo do ticket; não existe inventário patrimonial obrigatório.
- O técnico regista diagnóstico e intervenção; o funcionário confirma a resolução para encerrar.
- Relatórios globais são acessíveis ao administrador e ao gestor de TI.

## 2. Arquitectura lógica

```text
Navegador / PWA
      |
      | HTTPS + API REST
      v
Frontend Next.js (export estático)
GitHub Pages
      |
      v
Backend independente (Node.js)
  |-- Autenticação e sessões
  |-- Autorização RBAC e propriedade
  |-- Utilizadores e estrutura
  |-- Tickets e ciclo de vida
  |-- Intervenções e comentários
  |-- Atribuições e capacidade
  |-- SLA e calendário institucional
  |-- Relatórios e exportações
  |-- Auditoria e notificações
      |
      +---- PostgreSQL
      |
      +---- Armazenamento privado de anexos
      |
      +---- Serviço de e-mail/notificações
```

O GitHub Pages não executa código servidor, Route Handlers, jobs ou acesso privado à base de dados. Segredos, credenciais e ligação PostgreSQL existem exclusivamente no backend.

## 3. Tecnologias alvo

| Camada | Tecnologia |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Hosting frontend | GitHub Pages |
| Backend | Node.js 22 + NestJS (monólito modular) |
| API | REST, JSON, versionada em /api/v1 |
| Base de dados | PostgreSQL |
| ORM/migrações | Prisma |
| Validação | DTOs + class-validator / class-transformer |
| Autenticação | Sessões seguras ou tokens de curta duração com rotação |
| Hash de palavras-passe | Argon2id |
| Anexos | Object storage privado, com URLs temporárias |
| Testes | Jest, Supertest e testes E2E |
| CI | GitHub Actions |

A escolha do fornecedor de backend, PostgreSQL e object storage permanece independente do código. Não estão aprovados nem configurados fornecedores específicos.

## 4. Módulos de domínio

1. **Identity:** autenticação, sessões, recuperação, estado da conta.
2. **Users:** utilizadores, perfis, equipas, especialidades e disponibilidade.
3. **Organization:** unidades/faculdades, departamentos e sectores.
4. **Tickets:** abertura, classificação, prioridade, estado, atribuição e encerramento.
5. **Ticket Activity:** comentários, diagnóstico, intervenção, pedidos de informação e eventos de estado.
6. **Assignments:** capacidade máxima, disponibilidade, especialidade e distribuição.
7. **SLA:** políticas, calendário, feriados, pausas, alertas e escalonamento.
8. **Knowledge Base:** artigos, categorias, publicação e arquivo.
9. **Reports:** indicadores por período, departamento, sector, equipamento, categoria, técnico e prioridade.
10. **Attachments:** upload validado, controlo de acesso e retenção.
11. **Notifications:** e-mail e notificações internas.
12. **Audit:** registo append-only das operações relevantes.

## 5. Modelo de dados

### users
- id UUID, name, email único, password_hash.
- role: requester, operator, manager, admin.
- account_status: active, suspended, pending.
- department_id, sector_id, phone, job_title.
- created_at, updated_at, last_login_at.

### organizational_units
- id, name, acronym, active.

### departments
- id, name, organizational_unit_id, active.

### sectors
- id, name, department_id, active.

### tickets
- id UUID e ticket_number único/legível.
- title, description, category_id.
- status: aberto, pendente, em_progresso, resolvido, fechado.
- priority: baixa, media, alta, urgente.
- requester_id, assigned_operator_id.
- department_id, sector_id e location.
- equipment_type, equipment_brand, equipment_model, equipment_identifier.
- created_at, updated_at, first_response_at, resolved_at, closed_at, reopened_at.

### ticket_activities
- id, ticket_id, author_id.
- type: created, comment, diagnosis, intervention, status, assignment, priority, resolution_confirmed, reopened.
- content, created_at.
- Registos históricos são acrescentados; não substituem intervenções anteriores.

### operator_profiles / operator_specialties
- user_id, availability, max_active_tickets.
- Especialidades em tabela associativa.

### sla_policies / business_calendars / ticket_sla
- Metas por prioridade, calendário, timezone, expediente, feriados, excepções, pausas e resultados.
- O relógio é calculado no servidor e não depende do relógio do navegador.

### knowledge_articles
- id, title, summary, body, category, audience, status, author_id, published_at, updated_at.

### attachments
- id, ticket_id, activity_id, uploader_id, object_key, original_name, mime_type, size, checksum, created_at.
- Os object keys não são públicos. Downloads usam autorização e URLs temporárias.

### audit_logs
- id, actor_user_id, action, entity_type, entity_id, before_data, after_data, created_at.
- Sem palavras-passe, tokens ou dados secretos. Acesso restrito; sem edição pela interface comum.

## 6. Regras obrigatórias do ciclo de vida

1. Um solicitante abre tickets e consulta apenas os seus próprios tickets.
2. Um técnico consulta tickets atribuídos à sua conta e regista diagnóstico/intervenção.
3. O gestor classifica, define prioridade, atribui, transfere e acompanha a equipa.
4. O técnico pode marcar como resolvido apenas após registar a solução.
5. O funcionário solicitante confirma a resolução para encerrar.
6. O solicitante pode reabrir um ticket encerrado quando o problema persiste ou regressa. A reabertura cria um evento e preserva a resolução anterior.
7. Cada alteração importante gera um evento de histórico e um registo de auditoria apropriado.
8. A capacidade do técnico é validada atomicamente no servidor para impedir sobre-atribuição concorrente.
9. A disponibilidade e especialidade ajudam a recomendar técnicos, mas o gestor mantém controlo da atribuição.
10. Os relatórios globais são acessíveis ao administrador e ao gestor; o funcionário consulta apenas os seus registos.

## 7. API REST proposta

Prefixo: `/api/v1`.

| Método | Endpoint | Descrição |
|---|---|---|
| POST | /auth/login | Autenticar |
| POST | /auth/logout | Terminar sessão |
| GET | /me | Sessão e perfil actual |
| GET/POST | /tickets | Listar / abrir |
| GET/PATCH | /tickets/:id | Consultar / actualizar |
| POST | /tickets/:id/assign | Atribuir técnico |
| POST | /tickets/:id/reopen | Reabrir pelo solicitante |
| POST | /tickets/:id/confirm-resolution | Confirmar encerramento |
| GET/POST | /tickets/:id/activities | Histórico / comentário |
| POST | /tickets/:id/attachments | Upload de anexo |
| GET | /operators | Consultar equipa |
| GET/POST/PATCH | /organization/* | Gerir estrutura |
| GET/POST/PATCH | /sla/* | Políticas e calendário |
| GET/POST/PATCH | /knowledge/* | Base de conhecimento |
| GET | /reports/* | Relatórios |
| GET | /admin/audit | Auditoria restrita |

Todas as rotas validam sessão, papel, propriedade do recurso, estado actual e esquema de entrada no servidor. O frontend não é uma fronteira de segurança.

## 8. Segurança

- HTTPS obrigatório e CORS limitado ao domínio publicado.
- Argon2id para palavras-passe; nunca guardar passwords em texto simples.
- Cookies HttpOnly, Secure, SameSite e protecção CSRF quando aplicável.
- Expiração, revogação e rotação de sessões.
- Rate limiting, bloqueio progressivo e logs de autenticação.
- DTO validation, limites de payload e sanitização de conteúdo.
- Verificação de tipo real, tamanho e conteúdo de anexos; antivírus quando disponível.
- RBAC e autorização por propriedade em cada endpoint.
- Segredos apenas em variáveis de ambiente do alojamento.
- Backups automáticos, retenção definida e testes de restauro.
- Logs sem segredos e dados pessoais desnecessários.
- Ambientes separados para desenvolvimento, teste e produção.
- Não migrar contas de demonstração nem passwords de teste para produção.

## 9. Integração frontend

O frontend deverá usar um cliente API único configurado por `NEXT_PUBLIC_API_BASE_URL`. O valor deve ser definido no workflow de publicação. A camada de dados deverá permitir trocar a persistência local de demonstração pela API sem espalhar chamadas fetch por componentes.

Durante a transição, a interface deve identificar claramente o modo demonstração e nunca misturar dados locais com dados de produção.

## 10. Decisões operacionais ainda necessárias

- Fornecedor e URL do backend.
- Fornecedor e credenciais PostgreSQL (configuradas fora do repositório).
- Domínio final e origens CORS.
- Fuso horário institucional.
- Dias e horas de expediente.
- Feriados e regras de pausa de SLA.
- Canal de e-mail e política de notificações.
- Política de retenção de tickets, anexos e auditoria.

Até estas decisões estarem definidas e a segurança testada, o sistema publicado continua a ser uma demonstração.
