# Support_MS — Arquitectura de Backend e Modelo de Dados

**Versão:** 1.0  
**Estado:** proposta técnica para a próxima fase  
**Âmbito:** substituir gradualmente a persistência local da demonstração por serviços partilhados  
**Compatibilidade actual:** Next.js 16, React 19 e TypeScript  
**Importante:** este documento não significa que já exista backend ou base de dados ligados.

## 1. Situação actual e motivo da evolução

A demonstração actual é uma aplicação Next.js exportada como ficheiros estáticos e publicada no GitHub Pages. A autenticação, os utilizadores, os tickets, as políticas e parte das permissões são simulados no navegador, com localStorage.

Esta solução serve para demonstração visual e testes individuais, mas não assegura:
- partilha de tickets entre funcionários, técnicos e gestores;
- autenticação segura no servidor;
- autorização efectiva por perfil;
- histórico centralizado e imutável de intervenções;
- relógio SLA consistente entre dispositivos;
- cópias de segurança e recuperação centralizadas.

O GitHub Pages não executa Route Handlers, API ou processos de servidor. A fase de backend exige alojamento compatível com aplicações Next.js ou um serviço de API separado, além de uma base de dados acessível pelo servidor.

## 2. Arquitectura proposta

Recomenda-se começar com um **monólito modular**: uma aplicação Next.js com interface e API no mesmo projecto, ligada a PostgreSQL através de uma camada de acesso a dados.

    Navegador
       | HTTPS
       v
    Aplicação Support_MS (Next.js)
       |-- Interface por perfil
       |-- Autenticação e sessões
       |-- API / validação
       |-- Regras de tickets e SLA
       |-- Autorização RBAC
       |-- Auditoria
       v
    PostgreSQL
       |-- Utilizadores e sessões
       |-- Estrutura institucional
       |-- Tickets e intervenções
       |-- Políticas e calendários SLA
       |-- Histórico de auditoria

### Componentes

| Camada | Responsabilidade |
|---|---|
| Interface Next.js | Páginas, formulários e painéis responsivos |
| API/Route Handlers | Receber pedidos, validar dados e devolver respostas |
| Serviços de domínio | Regras de tickets, atribuições, SLA e relatórios |
| Autorização | Verificar perfil, propriedade e permissões no servidor |
| Prisma ORM | Acesso tipado à base de dados e migrações |
| PostgreSQL | Persistência relacional partilhada |
| Auditoria | Registar actor, operação, entidade, data e alterações relevantes |

A escolha de fornecedor de alojamento e fornecedor PostgreSQL fica pendente. Não se deve guardar credenciais de produção no repositório.

## 3. Módulos de domínio

1. **Identidade e acesso:** utilizadores, sessões, perfis, recuperação de conta.
2. **Estrutura institucional:** faculdades/unidades, departamentos e sectores.
3. **Gestão de tickets:** abertura, classificação, prioridade, atribuição, estado e encerramento.
4. **Equipa técnica:** especialidades, disponibilidade e capacidade.
5. **SLA:** políticas, calendário de expediente, feriados, pausas e métricas.
6. **Intervenções:** diagnóstico, acções técnicas e comentários.
7. **Relatórios:** volume, recorrência, tempos e cumprimento de SLA.
8. **Auditoria:** trilho de operações administrativas e alterações críticas.

## 4. Modelo de dados proposto

### 4.1 users
- id UUID, chave primária.
- name, email (único), password_hash.
- role: requester, operator, manager, admin.
- account_status: active, suspended, pending.
- department_id, sector_id (quando aplicável).
- phone, job_title.
- created_at, updated_at, last_login_at.

A palavra-passe nunca será guardada em texto simples. A autenticação deverá usar hash forte (Argon2id ou alternativa aprovada), sessões seguras e cookies HttpOnly, Secure e SameSite.

### 4.2 faculties / organizational_units
- id, name, acronym, active.
- A designação final da unidade institucional deve ser confirmada antes da migração.

### 4.3 departments
- id, name, faculty_id, active.

### 4.4 sectors
- id, name, department_id, active.

Um funcionário pertence a uma unidade organizacional e pode indicar o sector no registo do ticket. A estrutura deverá permitir vários departamentos e sectores.

### 4.5 tickets
- id UUID.
- ticket_number único e legível.
- title, description, category.
- status: aberto, pendente, em_progresso, resolvido, fechado.
- priority: baixa, media, alta, urgente.
- requester_id, assigned_operator_id.
- department_id, sector_id.
- equipment_type, equipment_brand, equipment_model, equipment_identifier, location.
- created_at, updated_at, first_response_at, resolved_at, closed_at.

A identificação do equipamento continua manual, fornecida pelo funcionário; não é requisito criar inventário de activos nesta fase.

### 4.6 ticket_interventions
- id, ticket_id, author_id.
- type: diagnóstico, intervenção, comentário, pedido de informação ou resolução.
- content, created_at.
- Registos de intervenção devem ser acrescentados ao histórico; não substituir silenciosamente entradas anteriores.

### 4.7 operator_profiles
- user_id, availability, max_active_tickets.
- Especialidades em tabela associativa operator_specialties.

### 4.8 sla_policies
- id, priority, response_target_minutes, resolution_target_minutes.
- calendar_id, active, valid_from, valid_until.
- As metas iniciais da demonstração não são compromissos institucionais aprovados. Devem ser revistas antes de produção.

### 4.9 business_calendars
- id, name, timezone.
- business_hours: intervalos por dia da semana.
- holidays: datas sem expediente.
- calendar_exceptions: alterações extraordinárias de horário.

O fuso horário institucional deverá ser confirmado. A aplicação deve guardar instantes em UTC e calcular prazos segundo o calendário e fuso configurados.

### 4.10 ticket_sla
- ticket_id, policy_id.
- response_due_at, resolution_due_at.
- response_met_at, resolution_met_at.
- paused_at, accumulated_pause_minutes.
- response_result, resolution_result.

O prazo é calculado com base na política aplicável e no calendário de expediente, não apenas somando horas corridas à criação.

### 4.11 audit_logs
- id, actor_user_id.
- action, entity_type, entity_id.
- before_data, after_data (JSON limitado aos campos necessários).
- ip_address e user_agent apenas quando justificados pela política de segurança.
- created_at.

O utilizador comum não pode editar ou apagar registos de auditoria. O acesso deve ser restrito e os dados pessoais minimizados.

## 5. Regras de SLA

1. O relógio começa na criação do ticket, de acordo com a política e calendário aplicáveis.
2. A primeira resposta é registada quando um técnico efectua uma acção qualificável de resposta; abrir ou editar o ticket não deve contar automaticamente.
3. A resolução é registada quando o ticket passa para resolvido, com validação no servidor.
4. O estado pendente poderá suspender o relógio apenas quando o motivo for uma espera externa elegível (por exemplo, informação do solicitante). A regra exacta deve ser configurável e auditada.
5. Reabrir um ticket não apaga a resolução anterior; deve gerar evento e recalcular/continuar o SLA segundo uma política definida.
6. O fecho deve preservar o histórico e não apagar intervenções.
7. O servidor é a fonte oficial do tempo; o relógio do navegador não determina cumprimento.

## 6. API proposta

| Método | Rota | Finalidade |
|---|---|---|
| POST | /api/auth/login | Iniciar sessão |
| POST | /api/auth/logout | Terminar sessão |
| GET | /api/me | Obter utilizador autenticado |
| GET/POST | /api/tickets | Listar e abrir tickets |
| GET/PATCH | /api/tickets/:id | Consultar e actualizar ticket |
| POST | /api/tickets/:id/assign | Atribuir técnico |
| POST | /api/tickets/:id/interventions | Registar intervenção/resposta |
| GET | /api/sla/policies | Consultar políticas |
| POST/PATCH | /api/sla/policies | Gerir políticas (perfil autorizado) |
| GET/PATCH | /api/sla/calendar | Consultar e configurar calendário |
| GET | /api/reports/* | Consultar indicadores |
| GET | /api/admin/audit | Consultar auditoria (acesso restrito) |

Todas as rotas devem validar sessão, autorização, esquema de entrada e propriedade do recurso no servidor. Não confiar em role, IDs ou permissões enviados pelo navegador.

## 7. Matriz de acesso inicial

| Operação | Solicitante | Técnico | Gestor | Administrador |
|---|---:|---:|---:|---:|
| Abrir ticket | Sim | Sim | Sim | Sim |
| Ver tickets próprios | Sim | — | — | — |
| Ver tickets atribuídos | — | Sim | — | — |
| Gerir todos os tickets | — | Conforme atribuição | Sim | Sim |
| Registar intervenção | — | Sim | Sim | Sim |
| Atribuir técnicos | — | — | Sim | Sim |
| Gerir equipa técnica | — | — | Sim | Sim |
| Gerir utilizadores e estrutura | — | — | Conforme política | Sim |
| Configurar SLA e calendário | — | — | Sim | Sim |
| Consultar auditoria | — | Próprias acções, se autorizado | Sim | Sim |

A matriz é uma proposta inicial. A autorização efectiva será implementada e testada no servidor, não apenas escondendo botões.

## 8. Segurança e operação

- HTTPS obrigatório.
- Segredos e URLs de base de dados em variáveis de ambiente do alojamento.
- Hash de palavras-passe; nunca persistir palavras-passe no browser.
- Cookies de sessão seguros, expiração e revogação.
- Protecção CSRF quando aplicável, rate limiting e mensagens de autenticação que não revelem se um e-mail existe.
- Validação de entrada no servidor e consultas parametrizadas via ORM.
- Princípio do menor privilégio para perfis e credenciais da base de dados.
- Registo de operações críticas sem armazenar palavras-passe, tokens ou dados sensíveis.
- Backups automáticos, política de retenção e teste de restauração.
- Migrações versionadas e ambiente de teste separado da produção.
- Não migrar utilizadores e palavras-passe de demonstração para produção.

## 9. Plano de implementação por fases

### Fase 1 — Preparação
- Confirmar fornecedor de alojamento e PostgreSQL.
- Confirmar fuso horário, expediente, feriados e regras de pausa SLA.
- Definir política de retenção e responsáveis pelos dados.

### Fase 2 — Fundação do backend
- Configurar Prisma e PostgreSQL.
- Criar migrações e dados de referência.
- Criar autenticação real, sessões e autorização server-side.
- Criar testes de integração para acesso por perfil.

### Fase 3 — Tickets e intervenções
- Substituir localStorage por API.
- Implementar abertura, consulta, atribuição, actualização e histórico.
- Aplicar regras de acesso por solicitante, técnico e gestor.

### Fase 4 — SLA e auditoria
- Implementar calendários, feriados, pausas e cálculo de prazos no servidor.
- Criar eventos de resposta e resolução.
- Criar auditoria e testes de fronteira de horário.

### Fase 5 — Relatórios e migração
- Criar relatórios a partir dos dados centralizados.
- Importar apenas dados de demonstração seleccionados e revistos, se necessário.
- Fazer testes de segurança, cópia de segurança e recuperação.
- Só então disponibilizar o sistema para utilização institucional.

## 10. Decisões ainda necessárias

Antes de activar o backend real, confirmar:
1. **Alojamento:** manter demonstração no GitHub Pages e publicar o backend noutro serviço, ou migrar a aplicação completa para alojamento compatível com Next.js.
2. **Base de dados:** PostgreSQL gerido ou PostgreSQL num servidor próprio.
3. **Expediente:** dias e horas de funcionamento, fuso horário e feriados.
4. **Pausa SLA:** se tickets pendentes por informação do solicitante suspendem o relógio e em que condições.

Até estas decisões e credenciais estarem definidas, a aplicação publicada continua a ser uma demonstração local, não um serviço institucional multiutilizador.
