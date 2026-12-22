# ZILENCE Roadmap

## Ajuste — Recusar contas pendentes
- [x] Adicionar Recusar com confirmação de exclusão, proteção de integrantes aprovados e registro de auditoria

## Expansão — VALORANT
- [x] Registrar escolha do projeto externo cwqvvdlmibzzotucvjqt como banco oficial desejado para Preview e Vercel
- [x] Auditar conexão local, estrutura acessível do Lovable Cloud e configuração incorporada ao código público da Vercel, somente por leitura
- [x] Banco externo dispensado: usuário escolheu manter o banco oficial no Lovable Cloud
- [x] Preparar telas isoladas de VALORANT, com formulários e estados vazios, sem persistência ou mudanças no banco/login (autorizado em 02/12/2026)
- [x] Auditoria externa dispensada pela escolha do Lovable Cloud
- [ ] Separar equipes e permissões por modalidade, com administrador global explicitamente autorizado
- [x] Implementar seleção de modalidade sem substituir o ambiente de LoL
- [x] Implementar elenco, IGL, agentes, avaliações, históricos, observações, treinamentos e calendário de VALORANT
- [x] Preservar dados de LoL, identidade visual e idiomas existentes

## Correção — Login Google no preview e na Vercel
- [x] Usar o endereço hospedado de autenticação, mantendo o retorno no site de origem
- [ ] Liberar `https://zilence-team-psi.vercel.app/**` em Users → Auth settings → Advanced → Redirect URLs (bloqueado: essa lista só pode ser editada pelo usuário na interface)
- [x] Aguardar confirmação da sessão antes de abrir a área interna

## Etapa 1 — Foundation (concluída)
- [x] Design system preto/laranja + logo + favicon
- [x] Login (e-mail/senha, Google, Lovable), definir senha via convite, reset de senha
- [x] Papéis Coach/Player + RLS
- [x] Convite de jogadores por e-mail (coach envia, jogador define senha)
- [x] Navegação Coach (7 áreas) e Player (4 áreas)
- [x] Coach Overview e Player Dashboard com dados reais
- [x] i18n pt-BR (padrão) + es, preferência salva por usuário

## Etapa 2 — Player Management (concluída)
- [x] Cadastro/edição/exclusão de jogadores, busca e filtros
- [x] Perfil do jogador (Overview, Performance, Champions, History)
- [x] Avaliações (5 categorias, estrelas, Overall Rating)
- [x] Champion Pool com Data Dragon

## Etapa 3 — Team Operations (concluída)
- [x] Competitive Calendar, Scrim Management, Team Tasks

## Ajuste solicitado (concluído)
- [x] Todos os campeões de LoL disponíveis em cada posição: TOP, JUNGLE, MID, ADC e SUPPORT

## Etapa 4 — Analysis & Privacy (concluída)
- [x] Coach Notes permanentemente privadas, com busca, filtros e fixação
- [x] VOD Review com player e timestamps navegáveis
- [x] Draft Analysis com composições, estratégia, matchups e Win Conditions
- [x] Visibility Control (avaliações, Champion Pool, VODs, drafts, tarefas, eventos, scrims)

## Ajuste solicitado — Drafts de scrims (concluído)
- [x] Picks por função e bans de ambas as equipes em cada Game
- [x] Histórico por função e campeão, com W/L, Win Rate e partidas recentes

## Ajuste solicitado — Visibilidade automática (concluído)
- [x] Avaliações começam visíveis ao jogador avaliado
- [x] Champion Pool começa visível ao jogador correspondente
- [x] Eventos do calendário começam visíveis para toda a equipe
- [x] Registros antigos PRIVATE atualizados: avaliações/pools PLAYER e eventos TEAM

## Ajuste solicitado — Links de e-mail
- [x] Direcionar novos convites de VALORANT para `https://zilence-team-psi.vercel.app/reset-password`, independentemente de onde o coach envia
- [x] Direcionar também convites de LoL, recuperação de senha e confirmação de conta para a Vercel; iniciar Google no mesmo host do retorno
- [ ] Autorizar o destino Vercel em Users → Settings → Advanced → Redirect URLs e disponibilizar esta versão na Vercel (aguarda configuração/publicação pelo usuário)
- [ ] Publicar site público para os e-mails abrirem sem acesso de espectador (bloqueado: publicação não autorizada)

## Etapa 5 — Finalization (concluída)
- [x] Histórico individual e coletivo, gráficos e comparação entre períodos
- [x] Notificações internas com leitura, permissões e alertas de prazo
- [x] Team Management: identidade, logo, integrantes, coaches e permissões
- [x] Contas aguardando liberação: permitir tornar jogador ou coach no Team Management
- [x] Internacionalização, responsividade, otimização e revisão estática de segurança
- [x] Compilação automática sem erros; testes e preview não executados por preferência do usuário

## Conexão das telas — VALORANT
- [x] Salvar e consultar jogadores, avaliações, Agent Pool, agenda e observações nas tabelas valorant_*
- [x] Atualizar estados vazios e Visibility Control sem alterar dados de LoL
- [x] Preservar a mesma conexão do Lovable Cloud para Preview e Vercel
- [x] Mapas reais no quadro tático (LoL e VALORANT) + elementos por mapa
- [x] Quadros táticos mais detalhados (estilo Valoplant)
- [x] Área de composições (LoL e VALORANT)
- [x] Simulador de draft estilo LoL Draft (bans/picks em ordem, tempo por turno)
- [x] Excluir/recusar contas na área VALORANT

## Conclusão solicitada — VALORANT
- [x] Salvar, reabrir, editar e excluir quadros táticos privados; ampliar zoom e movimentação
- [x] Excluir jogadores, avaliações, Agent Pool, eventos e observações com confirmação
- [x] Concluir identidade própria da equipe sem alterar LoL
- [x] Convidar jogadores de VALORANT por e-mail no mesmo fluxo do LoL
- [x] Criar área de player VALORANT com 4 seções e somente conteúdo autorizado
- [x] Manter pt/es, permissões existentes e não executar testes ou preview por pedido do usuário

## Pedido — Banco externo vwprjoaugozbynstyapc
- [x] Usuário decidiu manter o banco atual; não usar o banco externo

## Pedido — Expansão com MongoDB Atlas (só diagnóstico)
- [x] Diagnóstico técnico e plano de implementação apresentados; nada implementado
- [x] Criar API Node/Express independente em `api/`, com conexão opcional ao Atlas e `/health`, sem alterar o frontend, autenticação ou dados
- [ ] Conectar ao Atlas e hospedar no Render (aguarda MONGODB_URI e configuração no serviço externo; não conectar o frontend nesta etapa)

## Pedido — Segundo banco adicional
- [x] Segundo banco dispensado pelo usuário; manter conexões, autenticação e dados atuais

## Pedido — Fluidez e acabamento visual
- [x] Melhorar entrada pública e tela de login, preservando autenticação e identidade preto/laranja
- [x] Refinar navegação, contexto da modalidade e apresentação compartilhada de LoL e VALORANT
- [x] Melhorar cartões, títulos, abas e estados vazios sem alterar funcionalidades ou dados

## Pedido — Revisão desktop e celular
- [x] Revisar entrada, controles de login, troca PT/ES e retorno de recuperação inválida em 1280px, 390px e 320px; sem envio real de e-mail
- [x] Revisar as quatro áreas de jogador de LoL e VALORANT com a conta autorizada, troca de modalidade e fechamento do menu móvel
- [x] Confirmar botão de fechar menu, nomes traduzidos, identificação da conta, menu completo após redimensionamento e navegação/rolagem do calendário; compilação automática sem erros
- [ ] Revisar formulários e gravações de coach nos dois jogos e dados de jogador vinculado (bloqueado: conta autorizada é player sem vínculo; não alterar papéis nem registros existentes para a revisão)

## Pedido — IA dispensada
- [x] Cancelar resumos e sugestões com AI Gateway a pedido do usuário, removendo a integração em andamento
- [x] Manter avaliações e anotações existentes intactas; nenhuma geração real de IA executada

## Pedido — Revisão prática sem IA
- [x] Melhorar resultados de buscas e limpar filtros nas listas de jogadores VALORANT e anotações dos dois jogos
- [x] Exibir detalhes de notas e comentários das avaliações VALORANT sem precisar abrir edição
- [x] Refinar tamanho e indicação de salvamento nos formulários VALORANT, preservando lógica e dados

- [x] Incluir clareza na área dos jogadores e acesso rápido ao conteúdo na navegação dos dois jogos

- [x] Compilação automática sem erros; sem testes ou abertura de preview, conforme preferência do usuário

## Pedido — Testar e abrir o preview
- [x] Executar testes existentes: 19 testes passaram em 4 arquivos
- [x] Abrir e testar entrada, login, recuperação sem envio de e-mail e idiomas em 1280px, 390px e 320px
- [x] Testar oito áreas de player nos dois jogos, troca de modalidade, fechamento de menu móvel e atalho de teclado; sem overflow horizontal
- [ ] Conferir filtros, detalhes de avaliações e gravações como coach e jogador vinculado (bloqueado: conta autorizada é player sem vínculo; não alterar papéis ou registros reais)

## Pedido — Resumos de avaliações cancelados
- [x] Cancelar a nova adição de AI Gateway após o usuário informar que não precisa de IA
- [x] Remover a dependência e os tipos preparados; manter avaliações e telas intactas, sem geração de IA

## Pedido — Resumos sem IA
- [x] Adicionar resumos consultáveis por jogador com notas e comentários da avaliação mais recente, nos dois jogos
- [ ] Conferir compilação e regras de classificação sem modificar registros existentes
