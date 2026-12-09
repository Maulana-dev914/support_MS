# Support_MS

Sistema de gestão de ocorrências e suporte informático para organizações com vários departamentos e sectores.

**Demonstração:** https://maulana-dev914.github.io/support_MS/  
**Repositório:** https://github.com/Maulana-dev914/support_MS

## Objectivo

Centralizar o registo, classificação, atribuição, acompanhamento e análise de incidentes de TI. A equipa de TI coordena os técnicos; os funcionários registam ocorrências e acompanham os seus pedidos.

## Perfis

- **Solicitante:** regista e acompanha as próprias ocorrências, comenta, confirma a resolução e pode reabrir um ticket.
- **Operador técnico:** trabalha tickets atribuídos, regista diagnóstico e intervenção.
- **Gestor de TI:** faz triagem, define prioridade, distribui tickets, gere técnicos e acompanha SLA e relatórios.
- **Administrador:** gere utilizadores, perfis, estrutura institucional e analytics.

## Funcionalidades demonstrativas

- Registo de tickets com categoria, departamento, sector, localização e identificação manual do equipamento.
- Gestão e atribuição de tickets.
- Gestão da equipa técnica, especialidades e capacidade.
- Detalhes, comentários e histórico local de actividades.
- Confirmação de resolução pelo solicitante e reabertura.
- Políticas SLA indicativas.
- Relatórios com exportação CSV e PDF (PDF gerado através da função de impressão do navegador, com opção Guardar como PDF).
- Equipamentos declarados a partir dos tickets; não constitui inventário patrimonial.

## Estado técnico e limitações

A demonstração publicada é uma exportação estática Next.js no GitHub Pages. Os dados de demonstração são guardados no navegador através de localStorage. Por isso:
- Os dados não são partilhados entre dispositivos ou utilizadores.
- A autenticação e as permissões não são adequadas a produção.
- O histórico, atribuições e capacidade não têm validação central no servidor.
- Pedidos de suporte e configurações locais não são enviados para um backend.

**Não introduzir dados reais ou confidenciais nesta demonstração.**

## Arquitectura alvo

Frontend estático no GitHub Pages → API independente Node.js/NestJS → PostgreSQL. A API será responsável por autenticação, autorização RBAC, regras de negócio, SLA, auditoria, anexos e notificações.

Ver:
- [Requisitos funcionais](docs/REQUISITOS-FUNCIONAIS.md)
- [Arquitectura do backend e modelo de dados](docs/ARQUITECTURA-BACKEND-MODELO-DADOS.md)
- [Plano de execução e estado](docs/PLANO-EXECUCAO-ESTADO.md)

## Integração contínua

O GitHub Actions executa verificação TypeScript (`npx tsc --noEmit`) e build estático (`npm run build`) em pull requests e actualizações da branch principal.

## Desenvolvimento local

Requisitos: Node.js 22 e npm.

```bash
npm ci
npm run dev
```

Verificação:

```bash
npx tsc --noEmit
npm run build
```

Para simular a exportação GitHub Pages:

```bash
GITHUB_PAGES=true NEXT_PUBLIC_BASE_PATH=/support_MS npm run build
```

## Contribuição e segurança

Não colocar credenciais, passwords, tokens ou dados reais no repositório. Reportar vulnerabilidades de forma privada ao responsável pelo projecto. A versão de produção só deverá ser disponibilizada após implementação e validação do backend e dos controlos de segurança.


## Ligação ao backend real

O frontend suporta dois modos separados:

- **Demonstração:** deixe `NEXT_PUBLIC_SUPPORT_MS_API_URL` vazio. Os dados ficam no navegador e não são partilhados.
- **API real:** defina `NEXT_PUBLIC_SUPPORT_MS_API_URL` com a URL base do backend, sem acrescentar `/api/v1`. O frontend passa a autenticar e a consultar os dados no servidor; não mistura tickets reais com a demonstração.

Para GitHub Pages, configure a variável de repositório `SUPPORT_MS_API_URL` em Settings → Secrets and variables → Actions → Variables. É uma URL pública, não um segredo. O workflow de publicação injeta-a durante a compilação. Não a configure enquanto a API ainda não estiver alojada e acessível por HTTPS.

Os access e refresh tokens são mantidos apenas em memória no browser, nunca em localStorage. Por isso, ao actualizar a página, o utilizador terá de iniciar sessão novamente. O fluxo de recuperação por e-mail está integrado no frontend e usa endpoints de pedido e confirmação com token de uso único; a entrega depende da configuração de um fornecedor de envio e de um remetente verificado. MFA ainda não está implementada.


## Instalação em Android

A demonstração é uma aplicação web instalável (PWA), não um APK Android. Abra https://maulana-dev914.github.io/support_MS/ no Chrome actualizado, escolha **Instalar aplicação** ou **Adicionar ao ecrã inicial** e abra o ícone criado. Se já tiver instalado uma versão anterior, remova o atalho antigo, limpe os dados/cache do site no Chrome e instale novamente. Em Android 8.1, mantenha o Chrome e o Android System WebView actualizados; navegadores muito antigos podem não suportar todas as funcionalidades visuais da versão actual. Não instale APKs de origem desconhecida.
