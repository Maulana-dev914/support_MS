# Support_MS — Plano de execução e estado do projecto

**Data:** 09-12-2026  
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
| Frontend e navegação dos quatro perfis | Desenvolvido para demonstração; identidade visual e painéis por perfil actualizados |
| Formulário de abertura | Desenvolvido; sem anexos |
| Triagem e gestão de tickets | Desenvolvido em modo local |
| Equipa técnica e especialidades | Desenvolvido em modo local |
| Fila separada de atribuições | Implementação inicial com limite de capacidade no frontend |
| Detalhes de ticket e comentários | Implementação inicial em localStorage |
| Histórico de actividades | Implementação inicial em localStorage |
| Confirmação e reabertura | Implementação inicial em localStorage |
| Relatórios CSV e PDF | Exportação CSV e PDF (via impressão do navegador) na demonstração; API agrega indicadores, tabela detalhada limitada aos tickets carregados no frontend |
| Base de conhecimento | Conteúdo inicial; gestão editorial pendente |
| SLA | Regras indicativas locais; calendário real pendente |
| Utilizadores e estrutura institucional | Gestão demonstrativa local |
| Backend/API | Módulos NestJS iniciais para autenticação, utilizadores, estrutura, tickets, actividades, SLA, relatórios, conhecimento e health; CI valida com PostgreSQL efémero |
| PostgreSQL e migrações | Migrações Prisma versionadas e aplicadas pelo CI numa base efémera; falta provisionar PostgreSQL persistente para produção |
| Autenticação Argon2id, sessões rotativas, RBAC e autorização por propriedade | Implementação inicial no backend; fluxo de recuperação por token integrado no frontend; falta revisão independente e arquitectura final de sessão do browser |
| Notificações e e-mail | Eventos de tickets e recuperação implementados no backend; entrega depende de Resend/domínio verificado; sem fila persistente/reenvio |
| Auditoria centralizada | Por implementar |
| Anexos privados | Por implementar |
| Testes automatizados | CI valida schema/migrações PostgreSQL, TypeScript, testes unitários, build e smoke test Docker; E2E e segurança aprofundada pendentes |

## Fase 1 — Consolidar o frontend

- [x] Criar página de detalhe de ticket.
- [x] Acrescentar comentários e linha temporal local.
- [x] Registar eventos de criação, diagnóstico, intervenção, estado, prioridade e atribuição.
- [x] Permitir confirmação de resolução pelo solicitante.
- [x] Permitir reabertura pelo solicitante.
- [x] Separar a fila de atribuições da triagem geral.
- [x] Aplicar limite de capacidade na interface de atribuição.
- [x] Corrigir rótulo «Equipamentos declarados».
- [x] Renovar identidade visual, hierarquia dos painéis e navegação responsiva.
- [x] Melhorar lista de chamados, acesso ao detalhe e estados de carregamento/erro/vazio.
- [x] Melhorar formulário de abertura e confirmação de sucesso com acesso directo ao acompanhamento.
- [x] Criar resumos operacionais mais claros para solicitante, gestor e técnico.
- [x] Criar página inicial institucional e encaminhamento por perfil.
- [x] Adicionar gráficos de evolução, estado, prioridade e departamento aos dashboards; incluir filtro temporal e distinção entre dados de demonstração e API.
- [x] Adicionar exportação PDF e CSV aos relatórios e disponibilizar as páginas de relatórios a gestores e administradores.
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
- [x] Criar projecto NestJS e pipeline CI próprio.
- [x] Criar schema Prisma e migrações versionadas; [x] aplicar migrações no PostgreSQL efémero do CI; [ ] aplicar e validar em PostgreSQL persistente.
- [x] Implementar autenticação Argon2id, sessões rotativas e recuperação de palavra-passe; [ ] concluir revisão de segurança e estratégia final de sessão do browser.
- [x] Implementar RBAC e autorização por propriedade no backend; [ ] ampliar testes de autorização.
- [x] Implementar API inicial de utilizadores, estrutura e tickets.
- [x] Implementar intervenções, comentários e histórico append-only na aplicação.
- [ ] Implementar anexos privados.
- [ ] Integrar frontend com API por variável de ambiente e estratégia segura de sessão.
- [ ] Remover credenciais e autenticação simulada da experiência de produção.

## Fase 3 — Operações e SLA

- [ ] Distribuição recomendada por especialidade, disponibilidade e carga.
- [ ] Bloqueio atómico de sobre-atribuição no servidor.
- [ ] Transferência e escalonamento.
- [ ] Calendário institucional, timezone e feriados.
- [ ] Pausa de SLA e motivos auditados.
- [x] Notificações iniciais de tickets e recuperação por e-mail; [ ] alertas SLA, fila persistente e reenvio.

## Fase 4 — Conhecimento e relatórios

- [x] API CRUD/publicação de artigos; [ ] concluir gestão editorial no frontend.
- [ ] Relatórios por sector, equipamento e técnico.
- [ ] Comparação de períodos e tendências.
- [x] Exportação PDF na demonstração (impressão/Guardar como PDF); [ ] exportação Excel e PDF gerado no servidor.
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
