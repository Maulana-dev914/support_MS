# Publicação do Support_MS API

O frontend permanece estático no GitHub Pages. Este backend pode ser publicado em qualquer plataforma que aceite Docker e PostgreSQL.

## Recursos necessários
- Serviço web Docker com Node.js 22.
- PostgreSQL 15 ou superior, com backups automáticos.
- HTTPS obrigatório.
- Domínio HTTPS para a API, preferencialmente sob domínio controlado pelo projecto.
- Segredos gerados fora do Git.

## Variáveis
- `DATABASE_URL`: URL PostgreSQL fornecida pelo alojamento.
- `SESSION_SECRET`: segredo aleatório de pelo menos 32 caracteres.
- `BOOTSTRAP_ADMIN_SECRET`: segredo aleatório de pelo menos 24 caracteres; remover depois de criar o primeiro administrador.
- `CORS_ORIGINS`: origem exacta do frontend, por exemplo `https://maulana-dev914.github.io`.
- `PORT`: a plataforma normalmente define esta variável; o backend usa 4000 como fallback.
- `NODE_ENV=production`.\n- `RESEND_API_KEY`: chave privada do fornecedor Resend, guardada apenas como secret do alojamento.\n- `MAIL_FROM`: endereço remetente verificado no Resend.\n- `FRONTEND_URL`: URL pública completa do frontend, incluindo `/support_MS` no GitHub Pages; usada para construir links de recuperação.

Gerar segredos com `openssl rand -base64 48`. Não reutilizar os exemplos nem guardar valores em ficheiros versionados.

## Processo seguro de publicação
1. Criar PostgreSQL e guardar a URL como secret.
2. Gerar e rever a migração inicial usando `scripts/generate-initial-migration.sh`; versionar a pasta resultante depois de validar o SQL.
3. Executar `npx prisma migrate deploy` contra a base de dados de produção antes de iniciar a nova versão.
4. Construir a imagem a partir desta pasta e publicar o serviço.
5. Configurar as variáveis de ambiente e a origem CORS exacta.
6. Confirmar `/health/live` e `/health/ready`.
7. Chamar `POST /api/v1/auth/bootstrap-admin` uma única vez, por canal HTTPS, com o segredo inicial.
8. Remover imediatamente `BOOTSTRAP_ADMIN_SECRET` do ambiente e confirmar que o endpoint já não pode provisionar outro administrador.
9. Configurar o frontend para usar a URL HTTPS da API apenas depois de concluir a integração do cliente.

## Notificações por e-mail\n\nCom `RESEND_API_KEY` e `MAIL_FROM` configurados, o sistema envia avisos sobre criação, atribuição, alteração de estado, resolução, encerramento, reabertura e comentários de tickets. Os envios são best-effort: uma falha do fornecedor não reverte a operação do ticket; ainda não existe fila persistente nem reenvio automático.\n\n## Recuperação de palavra-passe\n\nA recuperação usa tokens aleatórios de uso único, guardados apenas como SHA-256, com validade de 30 minutos. A redefinição revoga todas as sessões activas. Configure `RESEND_API_KEY`, `MAIL_FROM` e `FRONTEND_URL`; sem o fornecedor de e-mail configurado, o endpoint mantém uma resposta genérica e não revela se a conta existe, mas não consegue entregar o link.\n\n## Sessões no browser
A API devolve access e refresh tokens no corpo JSON. Até existir uma arquitectura de domínio que permita cookies `Secure; HttpOnly; SameSite` e protecção CSRF adequada, não guardar refresh tokens em `localStorage` ou `sessionStorage`. A integração inicial deve manter tokens apenas em memória, aceitando que uma actualização completa da página exige novo login.

## Antes de receber dados reais
- Aplicar migrações numa base de dados de teste e produção.
- Testar autorização por perfil e propriedade dos tickets.
- Testar rotação/revogação de sessões, limites de pedidos e capacidade concorrente.
- Configurar backups e testar recuperação.
- Activar monitorização, alertas e política de retenção de logs.
- Rever dependências e resolver vulnerabilidades altas/críticas.
- Executar testes E2E com PostgreSQL real.
- Não activar uploads até configurar armazenamento privado, antivírus e limites de ficheiros.

A existência do Dockerfile não significa que o serviço esteja publicado. A publicação requer uma conta de alojamento, base de dados, domínio e configuração de segredos.
