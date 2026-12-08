# Support_MS — Plano de execução e estado do projecto

**Data:** 08-12-2026  
**Estado:** execução incremental; demonstração publicada continua separada do backend de produção.

## Decisões funcionais confirmadas

- Equipa de TI gere os tickets e os técnicos.
- Todos os funcionários podem registar ocorrências e acompanhar as próprias.
- Organização com múltiplas unidades/faculdades, departamentos e sectores.
- Equipamentos são identificados manualmente no formulário; «Equipamentos declarados» não é inventário patrimonial.
- O técnico regista diagnóstico e intervenção e marca como resolvido.
- O solicitante confirma a resolução para encerrar e pode reabrir quando necessário.
- Administrador e gestor têm acesso aos relatórios globais.
- Frontend estático no GitHub Pages; backend separado; PostgreSQL central.

## Estado por área

| Área | Situação |
|---|---|
| Frontend e navegação dos quatro perfis | Desenvolvido para demonstração |
| Formulário de abertura | Desenvolvido; sem anexos |
| Triagem e gestão de tickets | Desenvolvido em modo local |
| Equipa técnica e especialidades | Desenvolvido em modo local |
| Fila separada de atribuições | Implementação inicial com limite de capacidade no frontend |
| Detalhes de ticket e comentários | Implementação inicial em localStorage |
| Histórico de actividades | Implementação inicial em localStorage |
| Confirmação e reabertura | Implementação inicial em localStorage |
| Relatórios CSV | Implementados sobre dados locais |
| Base de conhecimento | Conteúdo inicial; gestão editorial pendente |
| SLA | Regras indicativas locais; calendário real pendente |
| Utilizadores e estrutura institucional | Gestão demonstrativa local |
| Backend/API | NestJS com autenticação inicial, RBAC, gestão de utilizadores, estrutura, tickets, actividades e health endpoints; ainda sem DB ligada |
| PostgreSQL e migrações | Schema Prisma criado e em validação; sem base ligada ou migrações aplicadas |
| Autenticação Argon2id, sessões rotativas, RBAC e autorização por propriedade | Implementação inicial; falta teste de segurança e decisão final de sessão do browser |
| Notificações e e-mail | Por implementar |
| Auditoria centralizada | Por implementar |
| Anexos privados | Por implementar |
| Testes automatizados | CI valida Prisma, TypeScript e build; testes de integração/E2E ainda pendentes |

## Fase 1 — Consolidar o frontend

- [x] Criar página de detalhe de ticket.
- [x] Acrescentar comentários e linha temporal local.
- [x] Registar eventos de criação, diagnóstico, intervenção, estado, prioridade e atribuição.
- [x] Permitir confirmação de resolução pelo solicitante.
- [x] Permitir reabertura pelo solicitante.
- [x] Separar a fila de atribuições da triagem geral.
- [x] Aplicar limite de capacidade na interface de atribuição.
- [x] Corrigir rótulo «Equipamentos declarados».
- [ ] Completar sincronização da estrutura institucional.
- [ ] Implementar anexos e validação visual.
- [ ] Completar gestão de artigos da base de conhecimento.
- [ ] Melhorar configurações por perfil.
- [ ] Validar todos os fluxos através de testes E2E.

## Fase 2 — Backend independente

- [ ] Confirmar fornecedor/URL de alojamento do backend.
- [x] Criar scaffold independente NestJS, health checks, CORS allowlist e Helmet.
- [x] Definir primeiro schema Prisma para PostgreSQL (validação CI em curso).
- [ ] Configurar PostgreSQL e gestão de segredos.
- [ ] Criar projecto NestJS e pipeline CI próprio.
- [x] Criar schema Prisma; [ ] gerar/rever e aplicar migrações com PostgreSQL real.
- [ ] Implementar autenticação Argon2id e sessões seguras.
- [ ] Implementar RBAC e autorização por propriedade.
- [ ] Implementar API de utilizadores, estrutura e tickets.
- [ ] Implementar intervenções, comentários e histórico append-only.
- [ ] Implementar anexos privados.
- [ ] Integrar frontend com API por variável de ambiente e estratégia segura de sessão.
- [ ] Remover credenciais e autenticação simulada da experiência de produção.

## Fase 3 — Operações e SLA

- [ ] Distribuição recomendada por especialidade, disponibilidade e carga.
- [ ] Bloqueio atómico de sobre-atribuição no servidor.
- [ ] Transferência e escalonamento.
- [ ] Calendário institucional, timezone e feriados.
- [ ] Pausa de SLA e motivos auditados.
- [ ] Alertas e notificações.

## Fase 4 — Conhecimento e relatórios

- [ ] CRUD e publicação de artigos.
- [ ] Relatórios por sector, equipamento e técnico.
- [ ] Comparação de períodos e tendências.
- [ ] Exportação PDF e Excel.
- [ ] Indicadores calculados a partir do PostgreSQL.

## Fase 5 — Produção

- [ ] Auditoria centralizada.
- [ ] Testes de segurança e autorização.
- [ ] Testes de carga e acessibilidade.
- [ ] Backups e teste de restauro.
- [ ] Monitorização e alertas de serviço.
- [ ] Documentação de operação e formação.
- [ ] Aceitação institucional antes de dados reais.

## Critérios para produção

O sistema só pode ser considerado operacional quando:
1. Os dados são partilhados entre dispositivos através do backend.
2. As permissões são verificadas no servidor em todas as operações.
3. O ciclo de vida dos tickets é persistente e auditável.
4. O SLA é calculado no servidor com calendário aprovado.
5. Os backups são restauráveis e testados.
6. Os testes de segurança e aceitação estão concluídos.

## Limitação actual

As alterações de frontend nesta fase continuam a usar localStorage e são apenas demonstração. O limite de capacidade e as verificações de perfil no cliente não substituem transacções e autorização no backend. Não utilizar esta versão para informação institucional real.
