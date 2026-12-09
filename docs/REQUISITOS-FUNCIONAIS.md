# Support_MS — Requisitos Funcionais

**Documento:** Especificação funcional inicial  
**Versão:** 1.0  
**Estado:** Decisões funcionais acordadas  
**Produto:** Support_MS — Sistema de Gestão de Incidentes Informáticos

## 1. Objectivo

O Support_MS destina-se a registar, organizar, acompanhar e analisar incidentes e pedidos de assistência relacionados com Tecnologias de Informação (TI). Para além de gerir tickets individuais, o sistema deve produzir informação que permita identificar categorias, departamentos, sectores e equipamentos com maior incidência de problemas, apoiando decisões de manutenção e melhoria dos serviços informáticos.

## 2. Modelo organizacional

A solução será utilizada por uma organização com vários departamentos e sectores. A estrutura deve ser configurável pelo administrador, sem nomes de departamentos ou sectores fixos no código.

Hierarquia lógica:
- Organização
  - Departamento
    - Sector
      - Funcionários

Cada funcionário deve estar associado ao departamento e, quando aplicável, ao sector correspondente. O departamento/sector associado ao funcionário deve ser sugerido automaticamente no formulário, podendo ser corrigido por utilizadores autorizados.

## 3. Perfis e responsabilidades

| Perfil | Responsabilidades principais |
|---|---|
| Funcionário / Solicitante | Registar ocorrências e acompanhar os próprios tickets |
| Técnico de TI | Consultar tickets atribuídos, diagnosticar, registar intervenções e resolver |
| Coordenador de TI | Triar, classificar, definir prioridade, atribuir e acompanhar tickets |
| Administrador | Gerir utilizadores, perfis, departamentos, sectores e configurações |

A gestão operacional será feita por uma equipa de TI, não apenas por um técnico individual.

## 4. Categorias de ocorrências

As categorias iniciais serão configuráveis e incluem:
1. Computadores e hardware
2. Redes e Internet
3. Software e aplicações
4. Impressoras e periféricos
5. Segurança informática
6. Servidores e sistemas
7. Contas e acessos
8. Outros problemas informáticos

Cada categoria poderá ter subcategorias. A opção “Outros” deverá exigir uma descrição clara.

## 5. Registo de ocorrência (ticket)

Todos os funcionários autorizados poderão abrir tickets. O formulário deverá incluir:

| Campo | Regra |
|---|---|
| Assunto | Obrigatório; resumo curto do problema |
| Categoria | Obrigatória |
| Subcategoria | Opcional ou dependente da categoria |
| Descrição | Obrigatória; detalhes do que aconteceu |
| Departamento | Obrigatório; sugerido a partir do perfil |
| Sector | Quando aplicável; sugerido a partir do perfil |
| Tipo de equipamento | Opcional; escolha ou texto livre |
| Marca e modelo | Opcionais; preenchimento manual |
| Identificação/nome do equipamento | Opcional; preenchimento manual |
| Localização | Obrigatória ou solicitada quando relevante |
| Prioridade indicada | Opcional; sujeita a validação pela equipa de TI |
| Anexos | Opcionais; imagens ou documentos relevantes |

O sistema deve gerar automaticamente um identificador único do ticket, a data/hora de criação e associar o registo ao funcionário autenticado.

### 5.1 Identificação manual do equipamento

Não será exigido um inventário de activos para abrir uma ocorrência. O funcionário poderá descrever manualmente o equipamento afectado, seleccionando um tipo (por exemplo: computador, portátil, impressora, router, servidor ou outro) e preenchendo, se souber, marca, modelo e identificação. Os campos técnicos desconhecidos não devem impedir a submissão do ticket.

Os dados de equipamento introduzidos manualmente devem ser guardados como informação declarada no ticket; não devem ser tratados automaticamente como um inventário oficial de activos.

## 6. Prioridades

A prioridade poderá ser sugerida pelo funcionário, mas será confirmada ou ajustada pela equipa de TI durante a triagem.

- **Baixa:** problema sem impacto significativo no trabalho.
- **Média:** dificulta uma actividade, mas existe alternativa.
- **Alta:** impede uma actividade importante ou afecta vários utilizadores.
- **Crítica:** indisponibilidade grave de serviço essencial ou impacto alargado.

## 7. Ciclo de vida do ticket

Estados previstos:
1. Novo
2. Em triagem / análise
3. Atribuído
4. Em resolução
5. Pendente de informação ou de terceiro
6. Resolvido
7. Encerrado
8. Reaberto

Cada alteração relevante deve registar o utilizador responsável, data/hora e observação. A resolução deve conter uma descrição da solução aplicada. O funcionário deverá poder acompanhar o estado e, conforme as regras da organização, confirmar a resolução ou solicitar reabertura.

## 8. Relatórios e indicadores

Os relatórios devem permitir filtros por intervalo de datas, categoria, subcategoria, departamento, sector, tipo de equipamento, prioridade, estado e técnico responsável. Devem poder ser consultados por gestores e administradores e exportados, no mínimo, em PDF e CSV.

Indicadores essenciais:
- Total de ocorrências abertas, resolvidas, pendentes e encerradas.
- Ocorrências por categoria e subcategoria.
- Ocorrências por departamento e sector.
- Ocorrências por tipo de equipamento e descrição/modelo informado.
- Problemas recorrentes por categoria, sector ou equipamento identificado.
- Tempo médio de primeira resposta e tempo médio de resolução.
- Tickets dentro e fora dos prazos de serviço, caso sejam definidos SLA.
- Volume de tickets por técnico e distribuição de trabalho.

Os relatórios devem distinguir contagens de tickets de contagens de equipamentos únicos. Como a identificação do equipamento é manual, os resultados por equipamento podem conter variações de escrita e devem ser apresentados com essa limitação; normalização e consolidação poderão ser feitas posteriormente.

## 9. Requisitos de segurança e auditoria

- Aplicar permissões conforme o perfil do utilizador.
- Funcionários consultam apenas os seus próprios tickets.
- Técnicos consultam os tickets autorizados para a equipa e os que lhes forem atribuídos.
- Coordenadores acompanham e distribuem o trabalho da equipa.
- Administradores gerem configurações e utilizadores.
- Registar histórico de alterações, atribuições, comentários e resoluções.
- Validar anexos e limitar tipos e tamanhos permitidos.
- Não guardar palavras-passe em texto simples.
- Não utilizar dados reais de funcionários ou incidentes na demonstração pública.

## 10. Limites da demonstração pública

A versão publicada no GitHub Pages é uma demonstração visual/interactiva com dados fictícios e armazenamento local de demonstração. Não deve ser apresentada como serviço operacional multiutilizador nem como sistema de produção. Autenticação real, persistência centralizada, controlo de acesso no servidor, anexos e relatórios institucionais exigem backend e base de dados próprios.

## 11. Decisões confirmadas

- O produto gere problemas e pedidos relacionados com informática, não tickets genéricos de atendimento ao cliente.
- A operação é realizada por uma equipa de TI.
- Funcionários podem registar ocorrências.
- A organização possui vários departamentos e sectores configuráveis.
- A identificação do equipamento é feita manualmente pelo funcionário no momento do registo; não é obrigatório existir inventário de activos.
- A finalidade analítica é identificar onde e em que tipo de equipamento ocorrem mais problemas, para apoiar decisões de manutenção e melhoria.
