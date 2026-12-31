# Continuidade do projeto — Paz que Ilumina

> **Protocolo obrigatório de leitura (28/11/2026):** em novos chats, obtenha o documento completo no GitHub, fixando o HEAD consultado. Divida o conteúdo em blocos sequenciais de até 15.000 caracteres (reduza se necessário), com intervalos numerados, sem lacunas. Leia todos os blocos, confira o comprimento total e não declare leitura integral se houver truncamento ou partes não consultadas. Decisões recentes prevalecem sobre registros históricos conflitantes; confira o código atual. O chat do site é separado do chat de cursos; não alterar o repositório privado pazqueilumina/cursos nem sua infraestrutura. Não é necessário ler documentação exclusiva de cursos para tarefas do site. Preserve todas as demais regras e confirme o deploy separadamente do commit.

> **Atualizado em:** 23/11/2026 — passagem de contexto após o deploy da segunda revisão de impressão do Relatório Administrativo  
> **Último commit de código verificado antes desta atualização documental:** `973e0bab6dcc855b4c93a51eb9bf59e2c34b8e5c` (**Cloudflare Pages: sucesso**). O commit de atualização deste próprio documento será posterior.  
> **Repositório:** https://github.com/pazqueilumina/site  
> **Branch de trabalho autorizada:** `main`  
> **Site:** https://pazqueilumina.com.br  
> **Referência técnica recente:** `973e0bab` (impressão administrativa). Os números e registros das seções históricas são fotografias de commits anteriores; revalidar antes de usar.  
> **Natureza deste arquivo:** registro de contexto e decisões para retomada em outro chat; não é autorização para alterar código, dados, versões ou publicar.

## 1. Regras obrigatórias combinadas com o responsável

1. **Não criar, editar, compilar, publicar, fazer commit, deploy nem rollback sem autorização explícita.** Uma pergunta, discussão ou pedido de sugestão não autoriza implementação. Uma ordem como “pode fazer o deploy” autoriza a implementação e publicação da alteração em discussão.
2. **Trabalhar diretamente na `main`**, sem criar ou utilizar a antiga branch `teste-admin`. Não reabrir a discussão sobre testes nessa branch por iniciativa própria.
3. **Antes de cada deploy**, identificar o commit atual da `main` como ponto de retorno. Fazer alteração delimitada, validar, criar commit identificado e confirmar o novo HEAD. **Rollback também exige autorização.**
4. **Não confundir GitHub com Cloudflare:** commit confirmado na `main` não prova, por si só, que o deploy automático foi concluído ou que a produção está funcionando. Informar o que foi efetivamente verificado.
5. Preservar dados existentes, IDs, cadastros e comportamentos aprovados. Não reestruturar Agenda/Palestras/Locais por conta própria.
6. Respostas objetivas, em português, com análise de causas e riscos. Investigar a origem de falhas repetidas em vez de fazer correções cosméticas.
7. **Programa Windows:** não gerar executável, versão, pacote ou instalador sem autorização específica.
8. **Regra expressa de preservação:** **NUNCA retirar, ocultar, substituir, apagar ou reduzir informações, indicadores, menus, dados ou funcionalidades sem confirmar previamente com o responsável.** Mesmo uma correção visual deve preservar o conteúdo integral. Não reintroduzir componentes retirados a pedido do usuário (ex.: seletor “Outros períodos…”).

## 2. Arquitetura atual verificada no repositório

O site público é predominantemente estático (HTML, CSS e JavaScript). O painel administrativo usa **Cloudflare Pages Functions** para ler e publicar cadastros no **GitHub**. Acesso administrativo é protegido por **Cloudflare Access**, com validação adicional de JWT no código. O Dashboard administrativo consulta **Cloudflare Web Analytics**. Áudios novos podem ser enviados ao **Cloudflare R2**; PDFs de palestras são enviados ao **GitHub**.

| Área | Arquivos relevantes |
| --- | --- |
| Site público | `index.html`, `agenda.html`, `apresentacoes.html`, `videos.html`, `audios.html`, `slides.html`, `sobre.html`, `contato.html`, `livro.html`, `js/app.js`, `js/dados.js` |
| Agenda administrativa | `admin/agenda.html`, `admin/admin.js`, `functions/api/admin/agenda.js`, `server_lib/agenda.js` |
| Cadastro de palestras | `admin/palestras.html`, `admin/palestras.js`, `functions/api/admin/palestras.js`, `server_lib/palestras.js` |
| Cadastro de centros/locais | `admin/locais.html`, `admin/locais.js`, `functions/api/admin/locais.js`, `server_lib/locais.js` |
| Dashboard administrativo | `admin/dashboard.html`, `admin/dashboard.js`, `admin/dashboard.css`, `functions/api/admin/audiencia.js`, `functions/api/admin/evolucao-visitas.js`, `functions/api/admin/atividade.js` |
| Dashboard do palestrante | `admin/palestrante.html`, `admin/palestrante.js`, `admin/palestrante.css`, `functions/api/admin/rotas.js`, `functions/api/admin/mapa-centros.js` |
| Relatórios e impressão | `admin/relatorios.html`, `admin/report-view.js`, `admin/report-print.css`, `admin/dashboard.html`, `admin/palestrante.html` |
| Inscrições e monitor de e-mails | `admin/inscritos.html`, `functions/api/admin/inscritos.js`, `admin/dashboard.js`, `admin/dashboard.html`; Worker de e-mails **separado** do deploy do site |
| Mapa | Leaflet 1.9.4 em `vendor/leaflet/`; mosaicos Esri World Street Map; geocodificação/rotas em `server_lib/geocode.js` |
| Arquivos de mídia | `pdf/` no GitHub; `audio/` legado no site; novos áudios via `functions/api/admin/audio-r2.js` |
| Segurança/ambiente | `functions/admin/_middleware.js`, `functions/api/admin/_middleware.js`, `server_lib/access.js`, `server_lib/branch.js` |

**Configurações por ambiente (nomes, não valores):** `GITHUB_TOKEN`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `CF_ADMIN_EMAILS`, `CF_ANALYTICS_TOKEN`, `CF_ACCOUNT_ID` (opcional), `ORIGEM_DESLOCAMENTOS` e binding R2 `PALESTRAS_AUDIOS`. **Nunca gravar segredos nem o endereço residencial usado como origem de deslocamentos neste repositório.**

### Cadastros: fotografia do commit auditado

- **Agenda:** `js/dados.js`, 25 eventos com IDs `evt-0001` a `evt-0025`. O painel suporta importação CSV, identificação de duplicados/rejeitados e relatório.
- **Palestras:** `data/palestras.json`, 79 registros com IDs `PAL-....`. O cadastro contém campos como `centroId`, `youtubeId`, `duracao`, `audio`, `pdf` e status de mídia. A duração é normalizada para **`HH:MM:SS`**.
- **Centros/Locais:** `data/locais.json`, 9 locais. **Nenhum dos 9 tem latitude/longitude gravadas no arquivo auditado.** Campos suportados incluem `id`, `nome`, `endereco`, `bairro`, `cidade`, `uf`, `maps`, `latitude`, `longitude`, `kmIdaVolta`.
- **Relacionamento Agenda × Palestras:** o código contempla referências como `localId` (Agenda) e `centroId` (Palestras), mas **nenhum dos 79 registros auditados tinha `eventoId`**. Não presumir que o relacionamento um-para-muitos esteja resolvido só porque foi discutido em conversas anteriores.

Esses números são um **retrato histórico**, não totais permanentes: consultar os arquivos atuais antes de cada nova tarefa.

## 3. Funcionalidades e decisões recentes

### Dashboard do palestrante — mapa de centros

- Exibe **somente centros visitados no período selecionado**, com marcadores numerados e lista lateral. Não exibir residência como marcador.
- Mapa Leaflet com mosaicos Esri. Correção de carregamento nativo do Leaflet e arquivos locais: commit `7b32b760`.
- Ampliação em sobreposição de tela cheia pelo botão no canto superior direito; fecha pelo botão ou tecla **Esc**; mantém a instância do mapa e a lista original: commit `ad7a7892`.
- Cache de coordenadas elegíveis no navegador/servidor, preservação de mosaicos e botão **“Preparar coordenadas verificadas”** no Cadastro de Locais: commit `246e75ae`.
- **Resultado observado pelo usuário:** a otimização de carregamento **não produziu melhora significativa**. Não apresentar esse problema como resolvido.

### Dashboard do palestrante — ranking presencial e online (última entrega)

- **Commit `45ed4378`:** corrigiu a inconsistência entre o quadro “Por onde Alexandre passou” e o mapa, passando a consultar eventos **já realizados** da Agenda em vez de depender de `centroId` preenchido em Palestras.
- **Commit `1c661223` (último código na `main` conferido em 22/11/2026):** separou o quadro em **Visitas presenciais** e **Participações online**, agrupando cada modalidade por instituição, e não mais todas as transmissões sob o rótulo genérico “You Tube”. A plataforma (YouTube, Instagram etc.) aparece como informação complementar. Não há mais destaque arbitrário de um centro empatado em visitas.
- **Teste com os dados reais de outubro de 2026:** presenciais: **Grupo Espírita Fabiano — 1 visita**, **Lar de Frei Luiz — 1 visita**; online: **Cristo Consolador — 2 participações no YouTube**, **Consolador – Comunidade Espírita Cristã — 1 participação no Instagram**. O KPI de Centros Espíritas/Instituições passa a mostrar **4 instituições distintas** nesse período.
- A contagem de visitas presenciais segue a mesma deduplicação do mapa (evento por data e centro). Participações online são contadas por evento e agrupadas por instituição. A duração só é atribuída quando existe **`eventoId` explícito, único e com duração válida**; não inferir tempo a partir de título, centro ou proximidade de datas.
- **Validação realizada:** sintaxe JS e testes funcionais de agrupamento, períodos vazios, vínculo de duração inequívoco e casos ambíguos; arquivos CSS/HTML atualizados com cache-busting. **O GitHub confirmou o commit na `main`; a conclusão do deploy automático no Cloudflare e a visualização final no navegador do usuário não foram confirmadas.**
- Arquivos modificados: `admin/palestrante.js`, `admin/palestrante.css`, `admin/palestrante.html` e este documento. **Mapa, cálculo de quilometragem e dados da Agenda/Palestras/Locais não foram modificados.**

### Dashboard administrativo — origem das visitas

- Cloudflare Web Analytics informa visitas por país.
- **Bug das bandeiras:** Windows pode renderizar emoji de bandeira como texto “US”. Solução: **Brasil e EUA usam SVG local** (`admin/flag-br.svg` e `admin/flag-us.svg`); outros códigos de país usam imagem com fallback. Commit `24a2fcf2`.
- A alteração foi enviada à `main`; o estado do deploy de produção não foi confirmado no momento do registro.

### Agenda, palestras e centros

- Centro/Local é cadastro separado e fonte preferencial de nome/endereço; o filtro por Centro/Local foi solicitado **na Agenda**, não na página inicial.
- Eventos da Agenda têm IDs estáveis. Não criar botão **Duplicar** sem nova solicitação: o usuário considerou desnecessário porque data/local de eventos variam.
- O usuário está alimentando um **backlog grande de eventos e PDFs**. Evitar uma refatoração estrutural durante esse trabalho sem nova autorização.
- Upload de PDF ao GitHub e de MP3 ao R2 já aparece no código do painel; conferir status real antes de afirmar que qualquer envio foi concluído.
- “You Tube” pode ser um local cadastrado; não inventar regras especiais sem solicitação.

## 4. Pendências e ideias **não autorizadas para implementação**

### P1 — Otimização estrutural do mapa **ADIADA**

O usuário pediu expressamente para **guardar a ideia e não implementar agora**. O diagnóstico discutido foi que as consultas de geolocalização e rotas continuam pesadas, pois as coordenadas não estão persistidas nos 9 locais cadastrados.

**Plano futuro, somente com nova autorização:**
1. Conferir coordenadas exatas de cada centro e gravá-las no Cadastro de Locais.
2. Carregar marcadores diretamente dessas coordenadas, sem repetir geocodificação.
3. Reutilizar distâncias de rotas quando apropriado, invalidando ao mudar endereço/origem.
4. Exibir o mapa independentemente da conclusão dos cálculos de rotas.
5. Preservar visual, lista, filtros, tela cheia e tratamento de erros.

**Não fazer agora.** A solução anterior de cache já está no código; evitar repeti-la como se fosse uma nova solução.

### P2 — Modelo de dados Agenda/Palestras

Após terminar o backlog, avaliar IDs e a modelagem de palestras reutilizáveis versus múltiplas apresentações/eventos, com datas, centros e mídias próprias. **Somente discussão por enquanto.** Não migrar os 25 eventos/79 palestras sem plano de compatibilidade, validação e autorização.

### P3 — Programa Windows v3.1 (separado deste repositório)

Versão **planejada como sucessora da v3.0**: dois modos de PPTX→PDF, seleção múltipla, arrastar e soltar, fila, progresso, remoção de itens, tratamento de erros sem interromper lote, não sobrescrever PDFs e retirar avisos informativos. Conversas antigas mencionam um artefato/código de v3.1 preparado, mas **não foi possível verificar seu arquivo, testes reais, instalação nem lançamento**. Portanto, **status de entrega da v3.1: a confirmar**, e não afirmar que está pronta/publicada. O programa é separado do site; **não há fonte do executável neste repositório auditado**. Não gerar versão/instalador sem autorização.

### P4 — Lembretes por e-mail e Leitura Semanal — estados diferentes

**Lembretes de Agenda (24h e 1h):** implementados em Worker independente do site e testados com entrega real de dois modelos HTML; **envio automático regular ainda não confirmado como ativado**. Ver a seção 10, que prevalece sobre o planejamento histórico da seção 8.8. **Leitura Semanal de PDFs:** continua apenas em planejamento, sem autorização para implementação. Não incluir dados pessoais de destinatários neste arquivo público.

## 5. Inconsistências e riscos que merecem atenção

1. **Arquivo antigo `INSTRUCOES-TESTE-ADMIN.md` está desatualizado:** ele manda usar `teste-admin`, o que **contraria a decisão atual de trabalhar só na `main`**. Não seguir essas instruções como procedimento vigente.
2. **Código `server_lib/branch.js` ainda contém regras para a antiga prévia `teste-admin` em hosts `.pages.dev`**. Isso não autoriza voltar a usar a branch. Se algum dia for necessário revisar essa lógica, discutir impacto e pedir autorização antes.
3. **Ausência de coordenadas persistidas** é o principal gargalo conhecido do mapa. Consultas externas são limitadas e podem demorar.
4. **Não presumir relação `eventoId` ativa**: conferir o esquema e os dados atuais antes de alterar palestras ou agenda.
5. A confirmação de commit no GitHub **não equivale a verificação do deploy Cloudflare**. Não afirmar “publicado em produção” sem evidência.

## 6. Protocolo de trabalho para qualquer novo chat

1. Ler **este documento** e a solicitação atual do usuário.
2. Consultar o HEAD real de `main` e os arquivos específicos da funcionalidade envolvida; este documento pode estar desatualizado.
3. Confirmar se a solicitação é **análise** ou **autorização explícita de implementação/deploy**.
4. Se autorizado: anotar commit anterior; alterar apenas o necessário; validar sintaxe e comportamento; preservar dados; criar commit em `main`; verificar novo HEAD; verificar produção quando possível.
5. Informar exatamente o que mudou, commit, resultados de testes e estado **confirmado ou não** do Cloudflare.
6. **Atualizar este documento junto das mudanças significativas autorizadas**, especialmente novas decisões, pendências, arquitetura e bugs resolvidos. A atualização **não é automática** e nunca autoriza trabalho não solicitado.

### Texto para iniciar outro chat

> Estamos continuando o projeto **Paz que Ilumina**. Repositório GitHub: `pazqueilumina/site`, branch **`main`**, site **https://pazqueilumina.com.br**. **Antes de qualquer proposta ou alteração, leia integralmente o arquivo `CONTINUIDADE-PROJETO.md` no GitHub e confira o HEAD atual da `main` e os arquivos relacionados à minha próxima solicitação.**
>
> **Regras obrigatórias:** nunca retirar, ocultar, substituir ou eliminar informações, indicadores, dados, menus ou funções sem minha confirmação prévia; não reintroduzir recursos que pedi para retirar; não modificar código, gerar versões, fazer commit, deploy ou rollback sem minha autorização explícita. Quando eu autorizar, trabalhar diretamente na `main` (não usar `teste-admin`), validar a alteração, verificar o deploy Cloudflare Pages e registrar a decisão no documento de continuidade. Não alterar o Worker de e-mails sem ordem específica.
>
> **Último trabalho concluído:** segunda revisão da impressão do Relatório Administrativo, commit `973e0ba`, deploy Cloudflare Pages confirmado como **sucesso**. O relatório imprime em A4 retrato com cópia exclusiva para impressão, KPIs compactos, gráficos e quadros em duas colunas. **A prévia com dados reais dessa última revisão ainda precisa ser conferida**; não afirmar que ficou definitivamente em 2 páginas sem essa confirmação. O Relatório do Palestrante manteve a revisão anterior.
>
> **Estado importante:** Dashboard Administrativo e do Palestrante, menus Gestão/Acervo, Relatórios, filtros Mensal/Ano inteiro, Inscrições da agenda, Monitor de e-mails e Atividades recentes já foram implementados; o seletor “Outros períodos…” foi retirado por solicitação expressa e não deve voltar. A área **Estatísticas** como análise detalhada está somente planejada. O envio semanal de agendas continua **desativado** (`weeklyEnabled=false`) até minha autorização. A otimização estrutural do mapa foi adiada. O programa Windows v3.1 é projeto separado e não deve ser gerado sem ordem específica.
>
> **Não implemente nada apenas por ler este prompt.** Primeiro confirme o estado do repositório e aguarde minha próxima tarefa.

## 7. Histórico de referência

| Commit | Mudança |
| --- | --- |
| `1c661223` | Separação entre centros presenciais e participações online por instituição no Dashboard do Palestrante |
| `45ed4378` | Quadro “Por onde Alexandre passou” passou a usar a Agenda como fonte |
| `8b03876e` | Segunda revisão histórica do documento de continuidade |
| `24a2fcf2` | Bandeiras por imagem no Dashboard administrativo, com SVG local para BR/US |
| `246e75ae` | Cache de mapa, mosaicos reaproveitados e preparação de coordenadas verificadas |
| `ad7a7892` | Ampliação do mapa em tela cheia |
| `7b32b760` | Leaflet local e correção do carregamento dos mosaicos |

**Manutenção deste registro:** atualizar a data, os dados auditados e o histórico quando houver mudança relevante e autorizada. Em caso de conflito entre este texto e os arquivos atuais, **inspecionar o código e esclarecer a divergência antes de agir**.


## 8. Segunda revisão: decisões históricas recuperadas (22/11/2026)

Esta seção complementa o inventário anterior com decisões recuperadas de conversas de novembro de 2026, do histórico de commits do GitHub e do código atual. **Não equivale a novas tarefas autorizadas.** Sempre distinguir:

- **[CÓDIGO]** comportamento localizado no código da `main` na revisão, sem garantir que esteja funcionando em produção.
- **[HISTÓRICO]** decisão ou relato de implementação em conversa/commit; verificar antes de alterar.
- **[PLANEJADO]** ideia aprovada para análise futura ou especificação ainda sem entrega comprovada.
- **[PENDENTE]** problema, incompatibilidade ou decisão em aberto.

### 8.1 Site público, navegação e busca

- **[CÓDIGO]** O site tem páginas para Início, Agenda, Apresentações, Vídeos, Áudios, Slides/PDF, Livro, Sobre e Contato. O conteúdo público é montado principalmente por `js/dados.js` e `js/app.js`.
- **[CÓDIGO]** A **busca global** normaliza maiúsculas/minúsculas e acentos; pesquisa título, série, autor, descrição e outros campos. Retorna resultados de **Vídeo, Áudio, PDF, Short, Agenda, Livro e Sobre**, nessa ordem de categorias, com links próprios. Resultados de vídeos/Shorts podem exibir miniaturas. Não reimplementar busca local isolada sem conferir esse fluxo.
- **[HISTÓRICO]** A Agenda pública recebeu filtros de **período, pesquisa e Centro/Local**. O filtro por Centro/Local foi pedido **somente na página Agenda**, não na página inicial.
- **[HISTÓRICO]** Áudios novos usam o Cloudflare R2 e podem ser servidos por `audio.pazqueilumina.com.br`; PDFs novos ficam em `/pdf/` do GitHub/Pages. Parte do acervo legado pode apontar para **Internet Archive** ou URLs externas. **Não migrar nem apagar links antigos automaticamente.**
- **[PLANEJADO]** O responsável aprovou a ideia de tornar o projeto **clonável/reutilizável** para criar outro site independente, separando código, identidade visual, dados, credenciais e configurações. Isso **não significa** que já exista pacote genérico pronto. Nunca clonar com credenciais ou dados privados do projeto original.

### 8.2 Agenda administrativa e CSV: regras de preservação

- **[CÓDIGO]** Formulário de novo evento: **Data, Horário, Título e Centro/Local cadastrado são obrigatórios**; link do evento é opcional. O endereço vem do Cadastro de Centros/Locais, **não deve ser editado separadamente na Agenda**.
- **[CÓDIGO]** CSV de Agenda: **acrescentar**, nunca substituir a Agenda inteira por engano. Importação gera **prévia**, identifica **novos, duplicados e inválidos/rejeitados**, permite consultar/baixar relatório de problemas e requer confirmação para adicionar à lista. **Publicar alterações** é etapa separada; a importação não publica sozinha.
- **[CÓDIGO]** CSV usa local cadastrado; instituição não reconhecida é inválida. Colunas legadas como endereço/bairro não devem sobrepor os dados do Cadastro de Locais. A convenção histórica previa Bairro após Endereço, mas a **fonte atual de endereço é o cadastro centralizado**.
- **[HISTÓRICO]** Duplicidade deve considerar eventos já existentes e repetições dentro do próprio CSV; registros rejeitados devem ter motivo legível. Manter dados e IDs dos eventos anteriores.
- **[HISTÓRICO]** A interface foi ajustada para posicionar Centro/Local no final do formulário de novo evento. O usuário rejeitou a criação de botão **Duplicar** para eventos; não incluí-lo sem pedido novo.
- **[CÓDIGO]** IDs estáveis da Agenda `evt-0001` a `evt-0025` foram atribuídos aos 25 eventos do retrato de 22/11/2026. Novos eventos devem receber novos IDs; nunca recalcular IDs existentes por ordem/posição.
- **[PENDENTE]** Antes de alterar vínculos, auditar registros antigos: alguns campos redundantes e relacionamentos foram migrados ao longo de vários commits. Não assumir que todos os eventos históricos estão normalizados.

### 8.3 Palestras, mídia e importação em lote

- **[CÓDIGO]** Cadastro de Palestras usa IDs permanentes `PAL-0001`, `PAL-0002` etc. Esses IDs são para controle administrativo; preservar ao atualizar, importar ou associar mídias. O acervo de referência tinha **79 palestras**.
- **[CÓDIGO]** Formulário permite **vínculo opcional a um evento específico da Agenda** via `eventoId`; se vinculado, data/local vêm do evento. Para registros antigos sem vínculo, existe **data de referência** e marcador de **data aproximada**. O horário foi retirado do cadastro de Palestras, permanecendo na Agenda.
- **[CÓDIGO]** Duração é tratada no padrão **`HH:MM:SS`**. O cadastro inclui URL do YouTube, link ou upload de MP3, link ou upload de PDF, nome de PPT/PPTX/PDF para processamento posterior e status ativo/inativo. No HTML auditado, os limites indicados são **300 MB para MP3** e **20 MiB para PDF**.
- **[CÓDIGO]** Há importação de **URLs do YouTube** e **CSV** com correspondência por ID ou YouTube, rejeição de URLs inválidas, conflito de IDs, vídeos duplicados e nome de arquivo com caminho. Nome de arquivo para processamento deve ser **somente o nome**, sem diretórios.
- **[HISTÓRICO]** A intenção era ter **um CSV único** para associação de YouTube, MP3 e PDF, com atualização parcial sem apagar campos antigos quando vierem vazios; oferecer inclusão por URLs, CSV e associação a palestras existentes. **[PENDENTE]** O parser CSV atual localizado em `admin/palestras.js` reconhece principalmente ID, Título, Data, YouTube e Apresentação; **não afirmar que todo o fluxo de MP3/PDF via CSV único já esteja implementado** sem ampliar/testar o parser.
- **[CÓDIGO]** Publicação de cadastro é feita ao GitHub com confirmação e controle de SHA. Uploads de mídia têm fluxos próprios, com verificações de status. A ação de ativar/desativar uma palestra pode exigir publicação; não confundir mudança local de formulário com mudança no site.
- **[HISTÓRICO]** Não excluir registros ou mídias automaticamente por ausência de campos no CSV. Conflitos de identidade devem ser mostrados e resolvidos explicitamente.
- **[PENDENTE]** A modelagem de **uma palestra reutilizada em múltiplos eventos**, cada um com data/local/mídia próprios, permanece para avaliação após o backlog. O vínculo opcional `eventoId` **não é, por si só, solução completa para muitos-para-muitos**.

### 8.4 Dashboard administrativo: indicadores e visual aprovados

- **[CÓDIGO]** O Dashboard mostra **Visitas**, **Visualizações**, **Vídeos (Shorts)**, **Apresentações**, **Áudios** e **Slides (PDF)**, além de evolução do acervo, distribuição por tipo, origem das visitas, evolução das visitas, conteúdos recentes, atividades, pendências, próximos eventos, resumo e ações rápidas.
- **[CÓDIGO]** Períodos: navegação **mês anterior/próximo**, alternância **Mensal / Ano inteiro**, e opções **Últimos 7, 30, 90 e 365 dias** e **Personalizado**. Comparações e gráficos devem respeitar o mesmo período selecionado.
- **[HISTÓRICO]** Integração com **Cloudflare Web Analytics** via função autenticada; `CF_ANALYTICS_TOKEN` é segredo do ambiente. **Visitas não são necessariamente visitantes únicos**; manter nomenclatura fiel à métrica retornada.
- **[HISTÓRICO/CÓDIGO]** Evolução das visitas foi refinada para **barras verticais roxas com valores**; períodos longos podem ser agrupados por semana/mês. O gráfico de distribuição do acervo usa **rosca**, com números/legendas legíveis. Evitar alterar a paleta ou voltar a layouts já rejeitados sem pedido.
- **[CÓDIGO]** A origem por país usa **imagens de bandeira**, não emoji: BR e US em SVG local, outros países com imagens/fallback. Isso evita a exibição de “US” no Windows.
- **[HISTÓRICO]** O usuário prefere indicadores sóbrios, alinhados, números e cores consistentes com a Agenda; evitar banners e avisos de “carregou com sucesso” desnecessários. Avisos de erro relevantes devem continuar visíveis e fecháveis.
- **[PENDENTE]** Não usar números de capturas de tela de protótipos como estatísticas reais de audiência. Dados de audiência dependem do serviço e do período.

### 8.5 Dashboard do Palestrante: conteúdo, calendário e deslocamentos

- **[CÓDIGO]** Dashboard separado, no mesmo padrão visual do Administrativo, com acesso por menu **Dashboard → Administrativo / Palestrante**. O palestrante exibido é **Alexandre Alves**.
- **[CÓDIGO]** Indicadores: **Palestras, Tempo total, Duração média, Centros Espíritas, Temas e Mês mais ativo**. Inclui evolução das palestras, tempo de palestras, comparações de períodos, centros visitados, assuntos, consolidado anual, destaques, calendário e histórico.
- **[HISTÓRICO]** Comparativos e filtros devem acompanhar mês, ano ou período selecionado; calendário e datas distinguem eventos futuros, passados e aproximados; preservar rótulos e legendas já refinados.
- **[CÓDIGO]** Seção de deslocamentos mostra **quatro indicadores na mesma linha**: **Total percorrido, Viagens, Média e Maior viagem**. O cálculo é de **ida e volta**; a origem deve aparecer na interface apenas como **“Residência – Copacabana”**, sem endereço completo.
- **[HISTÓRICO/CÓDIGO]** Eventos online não entram no cálculo de viagens presenciais. O local “You Tube” foi cadastrado como Centro/Local; não criar tratamento especial no cadastro sem solicitação. Distâncias podem usar coordenadas manuais, geocodificação e rotas externas, com sinalização de aproximações.
- **[CÓDIGO]** Mapa “Centros visitados no período” mostra apenas centros do filtro atual, marcadores e lista; pode ampliar em tela cheia. **[PENDENTE/ADIADO]** Desempenho ainda insatisfatório segundo o usuário; não alterar a arquitetura até nova autorização.
- **[CORRIGIDO EM 22/11/2026]** O quadro “Por onde Alexandre passou” usa os **eventos concluídos da Agenda** e agora separa **Visitas presenciais** de **Participações online**. Os centros presenciais seguem a deduplicação do mapa; os online são agrupados pela **instituição cadastrada na Agenda**, com identificação da plataforma (YouTube, Instagram etc.), sem substituir o nome da instituição por “You Tube”. Por exemplo, em outubro de 2026, Cristo Consolador aparece com 2 participações no YouTube e Consolador com 1 no Instagram, separados dos 2 centros presenciais. O indicador de Centros Espíritas conta instituições distintas, evitando duplicação se uma instituição atuar nas duas modalidades. **Duração só aparece com vínculo explícito `eventoId` inequívoco e duração conhecida**. Isso não altera os cadastros nem a otimização do mapa, que permanece adiada.
- **[HISTÓRICO]** O usuário pediu integração entre o histórico de palestras e a Agenda, com atenção a eventos futuros e dados antigos sem data exata. Não descartar palestras históricas ao filtrar.

### 8.6 Cadastro de Centros/Locais e verificação de endereços

- **[CÓDIGO]** O cadastro centraliza nome, endereço, bairro, cidade, UF, link de mapa, coordenadas opcionais e quilometragem de ida e volta. Agenda e Palestras devem referenciar o local por ID quando possível.
- **[HISTÓRICO/CÓDIGO]** Verificação de endereço passou a ser **sob demanda**: **não verificar automaticamente toda vez que abrir a página**. Resultados recentes são reaproveitados quando o cadastro não mudou.
- **[CÓDIGO]** A verificação distingue localizações exatas/aproximadas, falhas e coordenadas manuais; pode pesquisar por nome da instituição, endereço e links fornecidos do Google Maps. Os serviços de geocodificação/rotas incluem OpenStreetMap e ArcGIS, sujeitos a limitações e políticas de uso. Contagens de status são exibidas de forma discreta, com cores e indicação de atualização.
- **[CÓDIGO]** Botão **“Preparar coordenadas verificadas”** prepara coordenadas elegíveis para revisão e publicação explícita; não é publicação automática nem garantia de que todos os centros já tenham coordenadas.
- **[PENDENTE]** Mesmo após o cache implementado, os 9 centros do retrato auditado ainda não tinham latitude/longitude persistidas. O usuário **adiou** a migração estrutural; não iniciar geocodificação em massa por conta própria.
- **[HISTÓRICO]** A correção de endereço no cadastro deve ser a fonte de verdade para usos futuros; conferir se eventos legados ainda contêm valores redundantes antes de prometer atualização automática retroativa.

### 8.7 Programa Windows: requisitos históricos e limites de verificação

- **[HISTÓRICO]** A versão **v3.0** foi relatada como programa Windows com interface gráfica, fluxo de **YouTube → MP3** (yt-dlp/FFmpeg), **PPT/PPTX → PDF** (com PowerPoint instalado), configurações, indicação **“Configurado”** e exportação/importação **criptografada e protegida por senha**.
- **[HISTÓRICO]** Padrão de saída em **Downloads**, preservando arquivos existentes; ferramentas em subpasta própria de Downloads. Não exigir escolha repetida de diretórios nem sobrescrever saídas existentes.
- **[PLANEJADO/STATUS A CONFIRMAR]** v3.1: dois modos de PPTX→PDF (**simples** e **vinculado a ID PAL**); seleção múltipla por diálogo do Windows; **arrastar e soltar vários arquivos**, fila, remover item, converter todos, progresso/status por arquivo, continuar após falhas, proteção contra sobrescrita. Houve menção histórica a lote de até 100 itens e artefato de teste, **mas não há validação do executável nesta revisão**.
- **[HISTÓRICO]** O usuário rejeitou controles redundantes (caminho manual e “Adicionar à fila” quando a seleção/arraste já bastam), pediu alinhamento/limpeza visual e retirada de avisos informativos. Não reintroduzir seleção de ambiente `teste-admin`: programa deve operar apenas com produção quando autorizado/configurado.
- **[PLANEJADO]** Fluxo de integração desejado: painel cadastra e valida dados; programa Windows processa arquivos; publicação autorizada em GitHub/R2; painel informa progresso/resultado/erro. **Não presumir integração automática de ponta a ponta pronta** apenas por existir especificação.
- **[PENDENTE]** Antes de continuar a v3.1, localizar **o arquivo-fonte e a última compilação realmente aprovada**. O GitHub `pazqueilumina/site` não contém o projeto do executável; não inventar número de build nem gerar ZIP/EXE sem autorização.

### 8.8 Automação de e-mails, inscritos e Leitura Semanal

Existe um planejamento separado, com nome **`paz_que_ilumina_planejamento_emails_leitura_semanal.md`** (arquivo pessoal fora deste repositório). **Não copiar endereços de e-mail pessoais ou lista de destinatários para este repositório público.**

**Registro histórico de uma revisão anterior sobre e-mails (22/11/2026):** as pendências listadas a seguir descrevem um estágio já ultrapassado. **Para o estado atual, prevalece a seção 10**, que registra testes reais posteriores.
- **[RELATADO PELO USUÁRIO / HISTÓRICO DE CONVERSA]** O domínio `pazqueilumina.com.br` **já foi verificado no Resend**. Esse progresso foi mencionado na conversa, mas **não foi revalidado diretamente no painel Resend** nesta revisão. Não voltar à etapa de verificar domínio sem primeiro perguntar/consultar o estado atual.
- **[AINDA NÃO CONFIRMADO]** Criação da chave de API do Resend; cadastro do segredo `RESEND_API_KEY` no Cloudflare; configuração do Worker e dos gatilhos agendados. **Não registrar nem solicitar que chaves secretas sejam publicadas no GitHub.**
- **[CÓDIGO NÃO LOCALIZADO]** A árvore completa da `main` foi consultada em 22/11/2026 e não foram identificados arquivos de implementação com nomes relacionados a `email`, `resend`, `lembrete`, `cron`, `newsletter` ou `inscritos`. **Isso não substitui uma auditoria de todas as funções**, mas não há comprovação de envio automático funcionando.
- **[PRÓXIMA ETAPA, SOMENTE QUANDO AUTORIZADO]** Confirmar domínio/chave/segredo, implementar agendamento 24h e 1h antes (fuso `America/Sao_Paulo`), destinatários autorizados, proteção contra envio duplicado, tratamento de alterações/cancelamentos, logs e testes controlados antes de qualquer disparo real. O envio de mensagens para pessoas reais requer autorização específica.


- **[PLANEJADO — PRIORIDADE 1]** Lembretes de Agenda por e-mail **24 horas e 1 hora antes** de cada apresentação, usando tema, data, horário e local; registrar envios, falhas e duplicações; considerar alteração ou cancelamento de eventos.
- **[PLANEJADO]** Infraestrutura preferida: **Cloudflare Workers + Resend**, com domínio autenticado. GitHub Actions/Gmail e Brevo foram alternativas consideradas; não tratar qualquer serviço como já contratado/ativado.
- **[PLANEJADO — POSTERIOR]** Cadastro de inscritos com consentimento, cancelamento de inscrição e envio de comunicados/campanhas, dimensionado para algumas centenas de pessoas.
- **[PLANEJADO — POSTERIOR]** **Biblioteca → Leitura Semanal**: administrador cadastra PDF de livro; extração de texto uma vez; divisão por capítulos/parágrafos sem cortes arbitrários; revisão; envio **semanal e sequencial** do começo ao fim, sem repetição; histórico e percentual de progresso; encerrar ao terminar o livro, **sem iniciar outro automaticamente**.
- **[PENDENTE]** Definir duração de leitura de cada trecho, dia/horário, regras de OCR e revisão, modelo de e-mail e início de novo livro. Respeitar direitos autorais/licenças e LGPD. **Nada disso está autorizado para implementação apenas por constar deste documento.**

### 8.9 Decisões transversais de interface, dados e segurança

- **[HISTÓRICO]** Preferir aparência limpa e sóbria, cores consistentes entre Agenda e Dashboards, elementos alinhados, e mensagens com botão de fechar quando pertinente. Evitar duplicação de botões, banners decorativos e alertas de sucesso rotineiros.
- **[HISTÓRICO]** Não perder registros em importações/edições; distinguir **salvar no formulário**, **adicionar à lista** e **publicar no site**. A publicação de dados pode ter fluxo próprio dentro do painel; não confundir isso com autorização do assistente para fazer commits.
- **[HISTÓRICO]** Usar a `main`, registrar SHA anterior, criar commits descritivos e verificar status. Nunca relatar deploy de Cloudflare como concluído apenas porque o GitHub aceitou o commit.
- **[PENDENTE]** O repositório contém strings legadas de marca “Estudos e Reflexões Espíritas” em arquivos antigos; não alterar identidade visual/textos em massa sem revisão e autorização.
- **[REGRA DE PRIVACIDADE]** Não registrar em documentação pública endereço residencial completo, e-mails pessoais, tokens, segredos, credenciais ou dados familiares. Guardar apenas nomes de variáveis de ambiente e descrições técnicas necessárias.

### 8.10 Commits adicionais úteis para reconstruir decisões

| Commit | Contexto recuperado |
| --- | --- |
| `094557d3` | Associação opcional do acervo à Agenda; remoção de avisos de carregamento |
| `ebf84ff5` | Centralização de endereços da Agenda no Cadastro de Locais |
| `7dca559d` | Verificação de locais sob demanda; localização por nome da instituição |
| `61ef2159` | Indicadores de Agenda sóbrios e ajustes na geocodificação |
| `8b6d45aa` | Cálculo de deslocamentos rodoviários com origem privada e cache |
| `0c22235f` | Quatro indicadores de deslocamentos no Dashboard do Palestrante |
| `b99581f0` | Navegação mensal/anual e menus de Dashboard |
| `c00779a8` | Evolução das visitas em barras roxas e bandeira BR em SVG |
| `0e08c3f4` | Integração Cloudflare Web Analytics |
| `dc753be9` | Comparativos, rosca, calendário e opção YouTube no Dashboard do Palestrante |
| `cee4a9af` | Criação inicial do Dashboard do Palestrante |

**Princípio de continuidade:** as seções acima descrevem o que foi encontrado ou combinado, **não** substituem uma leitura do código atual. Quando memória, documento e código divergirem, registrar a divergência, preservar o estado atual e pedir decisão antes de qualquer migração.


## 9. Ponto de retomada para o próximo chat (22/11/2026)

**Último código confirmado na `main` antes desta atualização do documento:** `1c66122381924bac1b1b3005586dccf5f52fa531`. A atualização deste próprio Markdown produzirá um **novo commit apenas documental**; portanto, no novo chat, conferir o HEAD novamente. Não confundir SHA do documento com nova versão de código.

**O que foi entregue recentemente:**
1. Dashboard do Palestrante: quadro “Por onde Alexandre passou” corrigido e separado entre **Visitas presenciais** e **Participações online**; instituição identificada e plataforma indicada separadamente. Conferir em produção se outubro de 2026 mostra as 4 instituições e contagens acima. **Não há relato posterior do usuário confirmando a aparência final desse último layout.**
2. Dashboard Administrativo: bandeiras BR/US renderizadas por SVG, evitando texto “US” no Windows. Conferir a aparência se houver novo relato de erro.
3. Mapa do Palestrante: carregamento corrigido, ampliação em tela cheia e cache incremental já implementados. **Melhoria estrutural de desempenho adiada expressamente pelo usuário**; não refazer nem iniciar persistência de coordenadas sem nova autorização.
4. E-mail: **atualização posterior na seção 10** — Worker independente, Resend, D1 e cron configurados; dois testes HTML recebidos pelo usuário. **Envios regulares 24h/1h ainda não foram ativados/confirmados.**

**Prioridades e cuidados:**
- O usuário está cadastrando um backlog grande de eventos e PDFs; preservar IDs, dados e vínculos existentes.
- Não retomar migração de Agenda/Palestras nem refatoração de coordenadas por iniciativa própria.
- Não criar versão do programa Windows v3.1 sem pedido explícito.
- Não implementar e-mails/inscritos/leitura semanal só porque aparecem como próximos passos neste documento.
- Para qualquer nova solicitação, **ler o arquivo real na `main`**, identificar o HEAD, inspecionar código e dados relevantes, pedir autorização quando ainda não houver e relatar separadamente commit, testes e deploy Cloudflare.
- **Este item registrava a última ação de um chat anterior.** A atualização de e-mails posterior está documentada na seção 10. A solicitação atual autoriza **apenas atualizar este Markdown na `main`**, sem alterar o Worker, o site ou ativar envios.

**Mensagem curta sugerida para o novo chat:**

> Vamos continuar o projeto Paz que Ilumina. Leia o `CONTINUIDADE-PROJETO.md` na `main` do GitHub `pazqueilumina/site`, especialmente as seções 1, 8.8 e **10 (estado mais recente dos e-mails)**. Confirme o HEAD atual antes de agir. Os templates de lembrete já foram testados e recebidos; falta encerrar o modo de teste e, mediante minha autorização, ativar os lembretes regulares. Não altere código, configurações nem faça deploy sem minha autorização.

## 10. Continuidade mais recente — e-mails de lembrete (22/11/2026)

> **Esta seção prevalece sobre os estados antigos de planejamento nas seções 4, 8.8 e 9.** Registro baseado nas configurações realizadas e nos resultados observados pelo usuário na conversa de 22/11/2026. **HEAD da `main` antes desta atualização documental:** `80dc40dd26c8924c7005e18403c8f6236b2d82fd`. A atualização deste Markdown gera um novo commit, mas **não** publica código do site nem altera o Worker.

### 10.1 O que já foi configurado e confirmado

- **Resend:** domínio remetente `pazqueilumina.com.br` verificado; remetente `lembretes@pazqueilumina.com.br`. Um primeiro e-mail simples de teste, enviado manualmente pelo editor de templates do Resend, **foi recebido**.
- **Cloudflare Worker separado do site:** `pazqueilumina-lembretes`, no endereço `https://pazqueilumina-lembretes.pazqueilumina.workers.dev/`. O código foi colado e publicado **manualmente no editor Cloudflare**, não pelo repositório GitHub. Uma visita HTTP comum ao endereço responde `404 Not found` **por projeto**, pois a execução útil ocorre no gatilho agendado.
- **Agendamento:** cron `*/5 * * * *` (a cada cinco minutos). O painel **Observability** exibiu execuções reais do cron, portanto o gatilho foi confirmado.
- **Banco:** Cloudflare D1 `pazqueilumina-lembretes`, binding `DB`, tabela `reminder_deliveries` criada. O Worker usa registros de estado, tentativas, IDs do Resend e chaves de idempotência para evitar repetição.
- **Variáveis/segredos usados:** `RESEND_API_KEY` (Secret), `REMINDER_RECIPIENTS` (Secret), `FROM_EMAIL`, `REPLY_TO_EMAIL`, `AGENDA_URL`, `LOCAIS_URL`, `EMAIL_ENABLED` e `TEST_TEMPLATES_NOW`. **Não publicar valores secretos ou destinatários pessoais neste repositório.**
- **Fonte dos eventos:** `https://pazqueilumina.com.br/js/dados.js`; **fonte dos centros:** `https://pazqueilumina.com.br/data/locais.json`. O Worker consulta os dados publicados, não os cadastros ainda não publicados. Horários de evento em `America/Sao_Paulo`; lembretes previstos para **24h** e **1h** antes, com janela de tolerância de dez minutos.
- **Destinatários:** na última configuração informada pelo usuário, `REMINDER_RECIPIENTS` foi reduzido a **um único endereço para testes**. Não incluir esse endereço na documentação pública; consultar o Secret no Cloudflare se necessário.

### 10.2 Templates HTML e regra de localização

- Dois modelos visuais de e-mail **aprovados e recebidos**: um para **24 horas antes** e outro para **1 hora antes**. Identidade visual sóbria do Paz que Ilumina (verde-escuro, creme e dourado), adaptada para celular, com título, data, horário, instituição, local e chamada para a Agenda.
- **Presencial:** nome do Centro Espírita clicável, abrindo uma pesquisa no **Google Maps** a partir do nome e endereço cadastrados; endereço escrito também aparece no e-mail. Quando um evento antigo não tem `localId`, o Worker tenta identificar o centro pelo nome. **O link é de pesquisa por endereço, não uma coordenada geográfica previamente verificada**; os nove locais examinados não tinham latitude/longitude persistidas.
- **On-line:** não gerar link de Maps para a instituição; apresentar botão/link da transmissão **quando o evento possuir URL válida**. Não inventar URL para eventos sem link cadastrado.
- **Importante:** os HTMLs estão **incorporados ao código do Worker**. Um template publicado separadamente no painel do Resend foi usado apenas para o primeiro teste manual e **não é carregado automaticamente pelo Worker**.

### 10.3 Falha identificada e corrigida

- Os primeiros testes automáticos não chegaram após mais de vinte minutos. Os logs em **Observability** mostraram: `Invalid redirect value, must be one of "follow" or "manual"`.
- **Causa:** duas chamadas `fetch` usavam `redirect:'error'`, opção não aceita no Cloudflare Workers.
- **Correção aplicada pelo usuário no editor do Worker e publicada via Deploy:** substituir as duas ocorrências por `redirect:'manual'`.
- **Resultado confirmado:** após o novo Deploy, o usuário **recebeu os dois e-mails HTML de teste** (presencial/24h com Google Maps e on-line/1h) e aprovou a aparência: “recebi, ficaram muito bons”. Isso comprova a integração Worker → Resend → caixa de entrada no modo de teste; **não comprova ainda o disparo regular por antecedência de evento**.
- O mecanismo de teste `TEST_TEMPLATES_NOW=true` utiliza D1 para enviar uma única vez cada modelo ao único destinatário configurado, sem exigir `EMAIL_ENABLED=true`.

### 10.4 Estado exato ao encerrar esta conversa e próximos passos

1. **Último estado informado, não revalidado no painel após os testes:** `TEST_TEMPLATES_NOW=true`; `EMAIL_ENABLED=false`. O assistente orientou o usuário a alterar `TEST_TEMPLATES_NOW` para `false`, mas **o usuário ainda não confirmou essa alteração**. Não presumir que o teste foi desligado.
2. **Primeira ação no próximo chat:** confirmar em **Worker → Settings → Variables and Secrets** que `TEST_TEMPLATES_NOW=false`, mantendo `EMAIL_ENABLED=false` até autorização de ativação. O código de teste usa D1 para não repetir os dois e-mails já enviados, mas o modo de teste deve ser encerrado.
3. **Somente com autorização explícita:** alterar `EMAIL_ENABLED=true` para iniciar os lembretes reais de 24h e 1h. Antes disso, confirmar a lista de destinatários autorizados, o cron e a implantação da versão corrigida.
4. **Após ativação:** acompanhar **Observability → Logs**, **Resend → Emails** e **D1 → reminder_deliveries**, verificando um evento futuro real, sucesso/falha e ausência de duplicação. Não declarar a automação de lembretes reais validada antes dessa verificação.
5. **Limites:** a atualização documental não altera código nem variáveis; a otimização do mapa do site continua adiada; a Leitura Semanal e o cadastro de inscritos continuam planejados, não implementados.

**Artefato de referência da conversa:** arquivo local disponibilizado ao usuário como `worker-pazqueilumina-templates-maps-corrigido.txt`. Ele **não foi adicionado ao GitHub**. Para futuras alterações, consultar primeiro o código **efetivamente publicado no editor Cloudflare**; não reconstruir o Worker a partir do código antigo de 259 linhas nem reintroduzir `redirect:'error'`.

**Retomada curta sugerida:** “Continue o projeto Paz que Ilumina lendo a seção 10 de `CONTINUIDADE-PROJETO.md` na `main`. Os dois modelos HTML foram recebidos. Verifique se `TEST_TEMPLATES_NOW` já está `false`; depois vamos decidir a ativação de `EMAIL_ENABLED`, sem alterar o site nem o Worker sem minha autorização.”

## 2026-11-22 — Cadastro administrativo de Shorts (autorizado)

- O responsável aprovou a implementação e publicação na branch `main` da nova tela **Admin → Shorts**, com IDs internos permanentes.
- Migração preserva os **19 Shorts existentes**, na ordem original, de `js/dados.js` para `data/shorts.json`.
- Novo esquema: `versao`, `proximoId` monotônico e `shorts` com `sid` (`SHO-0001` etc.), `youtubeId`, `titulo`, `ativo` e `ordem`.
- `sid` é gerado automaticamente, nunca exibido no site público; o YouTube ID continua usado para link e miniatura. Exclusões não reutilizam IDs.
- Tela `/admin/shorts.html`: adicionar, editar, excluir, ativar/desativar, prévia da miniatura, pesquisa, filtro, ordenação com setas e publicação manual no GitHub.
- API protegida por Cloudflare Access: `GET/PUT /api/admin/shorts`, usando `GITHUB_TOKEN` existente e controle de concorrência por SHA. Sem banco D1 adicional.
- A página pública `/videos.html` e a busca da página inicial carregam os Shorts ativos de `/data/shorts.json`; o Dashboard consulta o mesmo cadastro para seus indicadores.
- Links de navegação do Admin e ação rápida de adicionar Short incluídos.
- Preservar o fluxo de publicação pelo GitHub/Cloudflare e confirmar deploy de produção após o commit.

## 2026-11-22 — Ajustes de cadastro de Shorts (autorizados)

- Corrigido box vazio de mensagens com CSS `[hidden]`.
- ID interno agora aparece como texto fixo, sem campo de digitação.
- Botão **Ativar/Desativar** incluído em cada linha; exige **Publicar alterações** para efetivar no site.
- Corrigida a numeração inicial: acervo exibido em ordem de mais novo para mais antigo, com **SHO-0001** no Short mais antigo (ordem 19) e **SHO-0019** no mais recente (ordem 1). **SHO-0020** será o próximo ID gerado. Esta foi uma renumeração única do acervo inicial; IDs não devem mudar ao reordenar a lista.
- Novo Short é incluído no topo da lista (mais recente primeiro).

## 2026-11-22 — Formatação de títulos e miniaturas circulares no Admin Shorts

- Alteração aprovada pelo responsável e publicada em `main`.
- Na ação **Salvar na lista**, títulos digitados inteiramente em caixa alta são convertidos para capitalização normal, com início de frase em maiúscula e preservação de nomes especiais (Jesus, Deus, Chico Xavier, Allan Kardec, Brasil, YouTube e siglas conhecidas). Títulos já em caixa mista são preservados.
- Miniaturas da lista administrativa de Shorts passam a ser circulares, seguindo a página pública de vídeos, com enquadramento central e ampliação da imagem.
- Não há renumeração de IDs existentes nem alteração de títulos do acervo anterior: a conversão ocorre ao salvar o formulário de cada Short.

## 2026-11-22 — Prévia circular no formulário de Shorts

- Alteração autorizada e publicada na branch `main`.
- A miniatura exibida na seção **Prévia da miniatura** do formulário de cadastro/edição também passa a ser circular, com o mesmo enquadramento central da lista de Shorts cadastrados.
- Mantidos o link **Assistir no YouTube**, os botões e os demais comportamentos do cadastro.
- Atualização restrita aos arquivos `admin/shorts.html` e `admin/shorts.css`; os dados dos Shorts já publicados não foram modificados.

## 2026-11-22 — Monitor de e-mails anual e alertas em Pendências

- Alteração aprovada para publicação na branch `main`.
- O **Monitor de e-mails** do Dashboard passa a mostrar envios e falhas de envio por **ano-calendário de São Paulo**, desde 2026, com seletor de ano independente do filtro geral do Dashboard.
- A API protegida `/api/admin/email-status?year=AAAA` consulta as tabelas D1 `reminder_deliveries` e `monthly_deliveries` no intervalo anual, mantendo `monitor.lastRunAt` como a última execução global, sem filtro de ano.
- **Erros de execução ativos** permanecem um indicador do estado atual do Worker, não um total histórico anual, pois a tabela `email_worker_runs` registra o último estado por tarefa, não cada erro histórico.
- O cartão **Pendências** exibe falhas de envio **recentes (30 dias)**, erros de execução ativos, execução atrasada (>15 minutos), primeira execução pendente e falha de consulta/conexão. Quando tudo estiver normal, não cria aviso de e-mail.
- Os totais anuais e alertas recentes são separados na resposta da API (`deliveries` e `alerts`), evitando confundir problemas antigos com pendências atuais.
- Não foi alterado o Worker, seus agendamentos, o envio da Agenda Mensal nem o conteúdo das mensagens.


## 2026-11-22 — Conteúdos recentes unificados no Dashboard

- Implementação autorizada pelo responsável diretamente na branch main.
- O quadro **Conteúdos recentes** combina até **5 itens**: Shorts, vídeos completos, áudios/MP3, slides/PDF e referência a arquivo original PPT/PPTX quando houver.
- Cada formato aparece com etiqueta, título, ID, data e link. Shorts e vídeos abrem no YouTube; áudios e PDFs usam seus links cadastrados; o nome de PPT/PPTX é **apenas referência de arquivo original**, portanto abre o cadastro administrativo, sem inventar link de download.
- As datas de publicação são registradas no servidor nos campos publicadoEm (Shorts) e publicacoes por tipo (palestras), quando o cadastro é publicado no GitHub. Alterar somente título, ordem ou status inativo não gera nova publicação; adicionar ou trocar uma mídia ativa registra nova data.
- Para acervo anterior sem carimbo de publicação, a data da palestra é exibida como **data da palestra**, não como publicação. Shorts antigos sem data ficam abaixo dos itens datados.
- Backfill pontual do Short SHO-0020 com a data real do commit de publicação de data/shorts.json em 22/11/2026 às 21:47:48 UTC. Os demais Shorts históricos não recebem datas inventadas.
- Atualização do Dashboard e dos endpoints protegidos de Shorts e palestras, sem alterar e-mails, Workers ou IDs.

 
## 2026-11-22 — Ajustes visuais e contagem de novos em Conteúdos recentes

- Solicitado e autorizado pelo responsável: miniatura **circular** para Shorts (como no cadastro), ícone de fones em círculo roxo para MP3, ícone de documento em círculo laranja para PDF, miniatura padronizada para vídeos e ícone verde para PPT/PPTX.
- Etiqueta discreta **NOVO** para conteúdo cuja data real de publicação esteja nos **últimos 7 dias**; não atribuir NOVO com base na data da palestra ou a itens históricos sem data de publicação.
- O Short SHO-0020, publicado em 22/11/2026, aparece com NOVO.
- No quadro **Resumo do acervo**, coluna **Novos***, Shorts, MP3 e PDF agora são contados por data de publicação registrada dentro do **período selecionado**; apresentações continuam com a contagem histórica pela data cadastrada. Itens legados sem data de publicação não são considerados novos; a nota do quadro explica a diferença.
- Mantido limite de 5 conteúdos recentes, IDs, links e histórico; nenhum Worker ou e-mail alterado. Cache-busting dos arquivos JS/CSS do dashboard atualizado.

 
## 2026-11-22 — Miniaturas de Shorts sem barras pretas (site e dashboard)

- Ajuste aprovado para os **dois ambientes**: site público (Vídeos) e Dashboard administrativo (Conteúdos recentes).
- O Dashboard passou a usar thumbnail HD `hq720.jpg` dos Shorts com fallback para `hqdefault.jpg`, e recorte circular com zoom 1,72× **dentro de um contêiner com overflow hidden**. O zoom evita as faixas laterais escuras do thumbnail horizontal de Shorts.
- A página pública de Vídeos mantém seu recorte circular e zoom 1,72×; a escala agora usa variável CSS `--short-thumb-zoom` para manter a configuração alinhada com o Dashboard.
- Alteração limitada à apresentação das miniaturas, sem modificar títulos, IDs, ordenação, conteúdo ou cadastros. Cache-busting de CSS/JS atualizado.


## 22/11/2026 — melhorias públicas (lote 1)

- Analytics: removida a segunda injeção do GoatCounter em `js/app.js`; o script permanece no HTML. Dashboard usa Cloudflare Web Analytics, independente do GoatCounter; dados reais ainda exigem validação autenticada.
- Busca global: Shorts carregados em todas as páginas.
- Agenda: link Google Calendar por evento, fuso America/Sao_Paulo, duração estimada de 1 hora.
- Inscrição pública mensal: ainda não ativada; requer fluxo seguro de confirmação, cancelamento e integração ao Worker de e-mails e D1. Não criar inscrições sem essa integração.
- Não criadas páginas individuais de palestras.


## 22/11/2026 — inscrição pública da agenda mensal (preparação de integração)

- Página pública `agenda.html`: formulário de inscrição com consentimento, campo anti-spam e confirmação por e-mail. O formulário **só aparece** se o endpoint `/api/subscriptions/status` do Worker `pazqueilumina-lembretes` responder `available: true`; não mostrar um cadastro que não funcione.
- Worker é **independente do GitHub Pages** e continua publicado manualmente no painel Cloudflare. A versão atual ainda precisa ser substituída manualmente pelo código com endpoints `/api/subscriptions`, `/api/subscriptions/confirm` e `/api/subscriptions/unsubscribe`.
- O código de integração foi entregue como arquivo `pazqueilumina-lembretes-com-inscricoes.js` na conversa. Não há publicação automática do Worker pelo commit da `main`.
- Fluxo proposto e testado localmente: double opt-in (link por 48h), limite de requisições, inscrição ativa no D1, envio mensal somente a confirmados, cancelamento por link e preservação de destinatários fixos. O código normalizado passou na verificação de sintaxe e em testes locais simulando D1/Resend. **Não houve teste real de envio nem atualização do Worker na Cloudflare.**
- Nenhuma página individual de palestra foi criada. Não adicionar e-mails públicos aos lembretes 24h/1h.


## 22/11/2026 — consentimento para agendas mensal e semanal

- Atualizado formulário público em `js/app.js` para informar expressamente agenda mensal e agenda semanal aos domingos. A caixa de consentimento é obrigatória e desmarcada por padrão; o pedido envia `cadence: 'monthly_weekly'` ao Worker atualizado, necessário para registrar `weekly_opt_in=1` no D1 apenas após confirmação por e-mail.
- O formulário só é exibido se `/api/subscriptions/status` retornar `available: true`. Enquanto `weeklyEnabled` for falso, o texto esclarece que o envio semanal começará após ativação; isso não impede que a pessoa consinta antecipadamente.
- Alterado o cache-busting de `js/app.js` em `agenda.html`.
- **Worker não publicado pelo GitHub**: é necessário fazer deploy manual da versão semanal corrigida na Cloudflare, depois testar inscrição e confirmação e, somente após validação, definir `WEEKLY_EMAIL_ENABLED=true`. Não alterar o envio mensal nem os lembretes 24h/1h.
- Analytics: validação dos números reais permanece pendente de acesso aos dados da Cloudflare.


## 22/11/2026 — correção de visibilidade do formulário de inscrição

- **Causa real identificada:** `ativarInscricaoAgenda()` declarava `const dados` dentro de `try` e tentava ler `dados.weeklyEnabled` fora desse bloco, provocando `ReferenceError` antes de remover `hidden` do formulário. Corrigido para `let dados` no escopo da função, com atribuição no `try`.
- O formulário foi movido do fim da página (após eventos passados) para **logo abaixo do subtítulo e antes dos filtros** da agenda pública.
- Ajustada a margem do formulário e alterados os parâmetros de versão dos arquivos JS e CSS em `agenda.html` para invalidar cache.
- O formulário continua protegido por verificação de disponibilidade real do Worker `/api/subscriptions/status`. O Worker já retornou `{"available":true,"weeklyEnabled":false}` ao usuário; a exibição depende da chamada no navegador.
- Nenhuma configuração do Worker nem de envio automático foi modificada neste deploy.


## 22/11/2026 — gestão de inscritos, horário e cancelamento
- Criada a página administrativa protegida `/admin/inscritos.html` com resumo acumulado, pesquisa, filtros por situação, paginação, exportação CSV e cancelamento administrativo confirmado. Dados vêm da API `/api/admin/inscritos`, usando o binding Pages `EMAIL_DB` já utilizado pelo Monitor de e-mails. Não expõe tokens de inscrição, hashes ou segredos. Acesso restrito pelo middleware Cloudflare Access.
- No Dashboard Administrativo, novo quadro **Inscrições da agenda** abaixo do Monitor de e-mails, com ativos, pendentes, semanais e cancelados, independente do filtro temporal; link para gerenciar inscritos. Navegação atualizada nas páginas administrativas.
- Horário do Monitor de e-mails agora segue o padrão `22/11 às 20h40`, sem vírgula.
- A agenda pública passa a oferecer solicitação de cancelamento por e-mail, **exibida apenas quando o Worker informar `unsubscribeRequestEnabled:true`**. A confirmação final continua sendo feita pelo destinatário, após abrir o link enviado por e-mail e confirmar na página do Worker.
- **Worker independente do GitHub:** preparado o arquivo `worker-pazqueilumina-inscritos-cancelamento-20261122.js`, baseado na versão semanal corrigida. Adiciona POST `/api/subscriptions/unsubscribe/request`, `unsubscribeRequestEnabled` no status e resposta HTTP 409 para e-mails já inscritos ou pendentes (sem bloquear atualização legítima mensal→semanal). O arquivo deve ser publicado manualmente no editor do Worker; o deploy Pages não o atualiza. Mantém agendamentos, destinatários e parâmetros de envio existentes.
- **Atenção à privacidade:** o aviso explícito de e-mail duplicado revela que o endereço está cadastrado. Foi solicitado pelo responsável; a rota mantém limitação de solicitações por IP e e-mail. Cancelamento por e-mail não revela existência do cadastro.
- Validar em produção: leitura do D1 pela API protegida, confirmação por e-mail, duplicidade 409 e solicitação de cancelamento após deploy manual do Worker.

- Revisão pós-commit: formulário de cancelamento foi colocado **fora** do formulário de inscrição (HTML não permite formulários aninhados).

- O Monitor de e-mails também passa a contabilizar entregas da agenda semanal quando existir a tabela D1 `weekly_deliveries`, mantendo compatibilidade com a tabela ainda não criada; falhas e histórico de execução semanal são incluídos. Corrigida a persistência da mensagem de sucesso após cancelamento administrativo.

- Cancelamento administrativo suporta também uma tabela antiga sem as colunas semanais, detectando as colunas presentes antes do UPDATE.


## 23/11/2026 — notificações flutuantes e menu de inscritos

- Agenda pública: mensagens de cadastro e solicitação de cancelamento migradas do rodapé do formulário para **notificações flutuantes (toast)** no canto superior direito. Uma notificação por vez; sucesso verde, duplicidade HTTP 409 em âmbar com título "E-mail já cadastrado", erros em vermelho; desaparecem após 6 segundos ou pelo botão X. Sem pop-up modal; `role=status/alert`, animação desativada com `prefers-reduced-motion`. Durante a requisição, o botão exibe "Enviando…" e fica desabilitado.
- Menu lateral dos Dashboards Administrativo e Palestrante: "Inscritos por e-mail" reduzido para **"Inscritos"**, em uma linha. Título da tela administrativa atualizado para **"Inscrições da agenda"**.
- Atualizados os parâmetros de versão de CSS e JS em `agenda.html` para evitar cache. Não há mudança no Worker, D1 ou rotinas de envio.


## 23/11/2026 — inscrições por mês e e-mails no Resumo do acervo
- Dashboard Administrativo: quadro **Inscrições da agenda** com seletores independentes de **Mês** e **Ano** (mês corrente em `America/Sao_Paulo`). Indicadores mensais: **Novos inscritos** (cadastros, inclusive pendentes), **Confirmados** (confirmações no mês), **Agenda semanal** (consentimento semanal atualmente registrado entre confirmados no mês), **Cancelamentos** (cancelamentos no mês). Rodapé com **acumulado de inscritos ativos até o mês selecionado**: no mês atual, contagem real; em meses encerrados, reconstrução estimada pelos timestamps.
- **Resumo do acervo** ganhou a linha **E-mails**: **Total** de inscritos ativos hoje e **Novos*** cadastros no período geral do Dashboard, incluindo pendentes. A linha acompanha as mudanças de período geral, independentemente do mês selecionado na seção de inscrições.
- API administrativa `/api/admin/inscritos?stats=1&month=YYYY-MM&from=YYYY-MM-DD&to=YYYY-MM-DD` consulta o D1 `EMAIL_DB` e usa limites de período em `America/Sao_Paulo`. Compatível com lista, CSV, cancelamento e `summary=1`.
- **Limitação histórica:** a tabela `monthly_subscribers` não armazena data de ativação semanal nem histórico de reinscrições. Portanto o indicador semanal reflete o consentimento **atual** de quem confirmou naquele mês, sem reconstruir upgrades/cancelamentos anteriores; saldos de meses encerrados são **estimados** porque reinscrições podem sobrescrever datas. O quadro sinaliza as limitações. Nenhuma migração D1 nem alteração no Worker.
- Parâmetros de versão dos arquivos JS/CSS do Dashboard atualizados para evitar cache. Publicado diretamente na branch `main`.


## 23/11/2026 — ajuste aprovado: agenda pública e quadro de inscrições no Dashboard
- **Regra obrigatória do projeto (orientação expressa do responsável): NUNCA retirar, ocultar, substituir ou eliminar informação, funcionalidade, indicador ou dado existente sem confirmação explícita.** Conferir os indicadores e funções existentes antes de cada mudança. Não gerar nova versão nem publicar sem autorização expressa.
- **Agenda pública:** texto do formulário deixa claro que são **agenda mensal e agenda semanal**, com a programação aos domingos, sem a expressão condicional “quando o envio semanal for ativado”. Isso **não altera** a variável de ativação do envio semanal no Worker. O link de cancelamento permanece com a ação e formulário existentes, mas passa a se chamar somente **“Cancelar inscrição”** (retirado “Já recebe as agendas?”).
- **Dashboard administrativo:** o quadro “Inscrições da agenda” conserva os quatro indicadores **mensais** (Novos inscritos, Confirmados, Agenda semanal e Cancelamentos), sem os seletores Mês/Ano duplicados no próprio quadro. Exibe o mês de referência como texto. Quando o período geral do Dashboard estiver em modo **mês**, usa o mês escolhido ali; em outros modos, mostra o mês corrente. Não foi eliminada a consulta a meses anteriores, que continua possível pelo seletor geral do Dashboard.
- **Informações restauradas e preservadas:** indicadores **Inscritos ativos** e **Aguardando confirmação** voltam em dois cartões próprios, na seção visualmente separada **Acumulado geral**, mostrando a situação atual de todo o banco, não a contagem histórica estimada. O link **Gerenciar inscritos** e os avisos sobre limites do histórico semanal permanecem.
- Os indicadores e a linha **E-mails** no Resumo do acervo, com a coluna Novos do período geral, permanecem sem alterações. Não há mudanças no Worker, nos envios ou no D1. Atualizados os parâmetros de versão dos scripts para evitar cache.


## Planejamento futuro — separação entre Dashboard e Estatísticas
**Status: proposta registrada, NÃO IMPLEMENTADA.** Esta seção documenta a orientação para uma futura evolução do painel administrativo. Não autoriza implementação, remoção de informações nem deploy funcional.

- **Dashboard:** manter como **resumo executivo** do site, com visão geral, principais indicadores, gráficos sintéticos, monitoramento e ações rápidas já existentes.
- **Estatísticas:** transformar em **área de análise detalhada**, destinada a investigar tendências, comparar períodos e identificar oportunidades de melhoria. Não deve ser apenas um atalho para os gráficos do Dashboard nem duplicar sem necessidade a mesma informação.
- **Possíveis análises para uma primeira etapa (a validar antes de implementar):**
  - **Audiência:** visitas, visualizações, evolução por dia/mês, países e páginas mais acessadas (somente onde houver dados confiáveis).
  - **Conteúdos:** evolução do acervo, publicações por período e distribuição entre apresentações, Shorts, áudios e PDFs.
  - **Inscrições:** evolução mensal de novos inscritos, confirmações, cancelamentos e crescimento acumulado, com ressalvas sobre limitações históricas dos dados.
- **Possíveis ampliações posteriores:** estatísticas da agenda (eventos por mês, centros mais ativos) e engajamento (pesquisas/conteúdos procurados), **somente após validar disponibilidade e qualidade dos dados**.
- **Princípios de implementação:** filtros de período e comparações úteis; métricas verificáveis; sinalizar dados ausentes, estimativas e limitações; aproveitar fontes existentes antes de criar nova coleta. Preservar integralmente o Dashboard e suas funcionalidades atuais, salvo aprovação explícita para mudanças.
- **Próxima ação:** apresentar proposta visual/funcional e confirmar escopo com o responsável **antes** de programar ou publicar. A mudança de navegação para a área Estatísticas também exige confirmação específica.


## 23/11/2026 — Menus, relatórios, inscrições anuais, atividades e avisos (implementação autorizada)
- **Menus dos Dashboards Administrativo e Palestrante:** Dashboard e Gestão abertos por padrão e recolhíveis. **Gestão acima de Acervo**, com Agenda, Inscritos, Locais, Palestras e Shorts. Acervo e demais opções preservados.
- **Relatórios:** `/admin/relatorios.html` permite escolher Dashboard Administrativo ou Palestrante, período **mensal (mês/ano)** ou **anual (somente ano)**, prévia e impressão/salvamento em PDF. Abre o dashboard com o período pré-aplicado, data de emissão, nota sobre métricas de situação atual e CSS de impressão **A4 paisagem**. Não altera a visualização normal dos dashboards.
- **Estatísticas:** segue como implementação futura de análises detalhadas, conforme seção de planejamento. Não substituir nem remover os gráficos atuais do Dashboard.
- **Inscrições da agenda:** seleção anual passa a consultar os números do ano inteiro via `/api/admin/inscritos?stats=1&year=YYYY`; seleção mensal continua disponível. Mantidos os quatro indicadores do período e os dois cartões de **Acumulado geral** com a situação atual. A limitação histórica do consentimento semanal permanece explicitada.
- **Atividades recentes:** API GitHub busca até 20 commits reais; o quadro calcula a quantidade que cabe no espaço disponível, em ordem cronológica, sem inventar registros.
- **Avisos de inscrição:** toast mais abaixo; alerta de e-mail duplicado em âmbar mais visível. **Worker, D1, envios e `weeklyEnabled=false` não alterados.**
- **Regra obrigatória:** nunca retirar, ocultar, substituir ou eliminar informação/indicador/função existente sem confirmação explícita. Não publicar mudanças futuras sem autorização expressa.


## 23/11/2026 — Correção da impressão e retirada do seletor antigo (autorizada)
- **Relatórios Administrativo e Palestrante:** revisão da folha `admin/report-print.css` para impressão **A4 retrato**, em vez do A4 paisagem da implementação inicial. Layout de impressão independente do dashboard de tela, com cabeçalho limpo, KPIs compactos, quadros em colunas adequadas, gráficos ajustados à largura, barras de rolagem removidas, tabela com cabeçalho repetido e quebras de página apropriadas. O calendário e o mapa do palestrante receberam ajustes específicos. Conteúdo informativo preservado; controles de ação interativos não são impressos.
- **Validação pré-deploy:** simulação local de impressão em Chromium com quadros e conteúdo representativos, obtendo **2 páginas no Administrativo e 4 no Palestrante** no cenário simulado; quantidade real depende do número de atividades, eventos e linhas de histórico. Não confundir com teste de produção autenticada.
- **Dashboard Administrativo:** retirada do seletor visível **“Outros períodos…”** a pedido do responsável. Permanecem as setas, seletor de mês/ano, modos **Mensal** e **Ano inteiro**. Removidas as referências JavaScript ao seletor eliminado para evitar erro em tempo de execução. Dashboard do Palestrante já não possuía esse seletor.
- Atualizados parâmetros de versão dos arquivos CSS/JS afetados para invalidar cache. Mantidas as demais métricas, menus, filtros mensais/anuais, integrações e a configuração **`weeklyEnabled=false`**.
- **Regra permanente:** não retirar informações ou funções sem autorização explícita; publicar somente após autorização do responsável.


## 23/11/2026 — Segunda revisão da impressão Administrativa (deploy autorizado)
- **Problema reportado:** prévia real do relatório Administrativo ainda ocupava **6 páginas**, com blocos estreitos e espaços em branco grandes, apesar da primeira correção CSS.
- **Solução:** `admin/report-view.js` passa a montar uma **cópia exclusiva para impressão** do relatório Administrativo no evento `beforeprint`. Os dados e gráficos são clonados do dashboard carregado, **sem remover ou modificar os originais na tela**. O cabeçalho, período, data de emissão, ressalvas e texto de proveniência do rodapé são preservados.
- **Composição de impressão:** A4 retrato com largura útil explícita de 190 mm, 6 KPIs em 3 colunas, gráficos principais priorizados (Evolução do acervo e Evolução das visitas em largura total; rosca e países lado a lado), demais indicadores em duas colunas verticais com paginação contínua, sem grandes espaços gerados por linhas inteiras de CSS Grid. Mantidos os dados de Conteúdos recentes, Atividades recentes, Pendências, Monitor de e-mails, Inscrições, Próximos eventos e Resumo do acervo. Apenas botões de navegação/ações rápidas, que não são dados de relatório, deixam de aparecer no papel.
- A cópia é removida no `afterprint`. Se a preparação falhar, o layout anterior continua disponível (não imprimir página em branco). O relatório do Palestrante mantém a implementação anterior, sem alterações funcionais.
- **Teste local de paginação:** uma simulação representativa em Chromium produziu **2 páginas**, com largura útil aproveitada; o total na produção dependerá da quantidade real de registros e do navegador. Não afirmar validação visual do dashboard autenticado sem conferir sua prévia real.
- Cache-busting atualizado nos dois dashboards. Nenhuma alteração em Worker, D1, métricas, filtros ou envio semanal.


## 11. Passagem de contexto para novo chat — 23/11/2026 (documento atualizado)

### 11.1 Estado de publicação verificado
- **Repositório:** `pazqueilumina/site`; branch `main`; publicação automática do site via **Cloudflare Pages**.
- **Último commit de código:** `973e0bab6dcc855b4c93a51eb9bf59e2c34b8e5c` — *Compact administrative PDF report into print-only two-column layout*; check **Cloudflare Pages concluído com sucesso** em 23/11/2026 às 01:11:21 UTC. Uma atualização **somente deste documento** pode criar um HEAD posterior; conferir o HEAD real na retomada.
- **Arquivos alterados nesse commit de código:** `admin/report-view.js`, `admin/report-print.css`, `admin/dashboard.html`, `admin/palestrante.html` (cache-busting), `CONTINUIDADE-PROJETO.md`. Não houve modificação de Worker, D1 ou dados de palestras/eventos.
- **Implementação de impressão:** ao imprimir o relatório Administrativo, `beforeprint` monta um clone de elementos e dados em `#reportPrintRoot`; o dashboard original permanece intacto; `afterprint` remove o clone. A4 retrato, 190 mm de largura útil, KPIs em três colunas, gráficos de acervo/visitas em largura total, rosca/países lado a lado e quadros restantes em duas colunas verticais. **Meta:** reduzir a impressão real, que antes tinha 10 páginas e, após primeira correção, 6 páginas. O registro anterior menciona simulação local de 2 páginas, mas **não houve confirmação pelo usuário de que a versão publicada imprime em 2 páginas com seus dados reais**.
- **Relatório do Palestrante:** não alterado funcionalmente pela segunda revisão; a primeira revisão o colocou em A4 retrato. Não presumir que está perfeito; verificar somente se o usuário solicitar.

### 11.2 Funcionalidades aprovadas que devem permanecer
- Menu lateral dos dois Dashboards: **Dashboard** e **Gestão** abertos por padrão e recolhíveis; Gestão fica **acima de Acervo** e contém Agenda, Inscritos, Locais, Palestras e Shorts. **Acervo**, Estatísticas, Relatórios e Voltar ao site permanecem disponíveis.
- Dashboard Administrativo: seletor de período com setas, escolha de mês/ano, botões **Mensal** e **Ano inteiro**; **não** reintroduzir **“Outros períodos…”**. Indicadores, gráficos, acervo, origem e evolução de visitas, conteúdos e atividades recentes, pendências, monitor de e-mails, inscrições, próximos eventos e resumo do acervo devem ser preservados.
- **Atividades recentes:** até 20 commits reais consultados pela API GitHub, com quantidade exibida adaptada à altura disponível; não inventar atividades.
- **Inscrições da agenda:** quatro indicadores do período (**Novos inscritos**, **Confirmados**, **Agenda semanal**, **Cancelamentos**) e dois indicadores independentes do **Acumulado geral** (**Inscritos ativos**, **Aguardando confirmação**). Filtros mensais e anuais; limites históricos do consentimento semanal documentados. O **Resumo do acervo** conserva a linha **E-mails**.
- **Relatórios:** página `/admin/relatorios.html` com seleção Administrativo/Palestrante, mês/ano ou ano inteiro, prévia e impressão/PDF. **Estatísticas** ainda é proposta de área analítica, não funcionalidade completa; não implementar sem nova autorização.
- Agenda pública: formulário de inscrição para agendas mensal e semanal, confirmação por e-mail, cancelamento e avisos flutuantes; toast de e-mail duplicado mais abaixo e com âmbar reforçado. **Envio semanal desativado** no Worker; não ativar automaticamente. O Worker de e-mails é independente do GitHub e requer publicação específica.

### 11.3 Pendências e riscos abertos
1. **Prioridade imediata, se o usuário trouxer uma nova captura:** conferir a **prévia real de impressão** da segunda revisão. Avaliar número de páginas, tamanho da fonte, cortes, ordem de quadros e espaços em branco; não assumir que a meta de 2–3 páginas foi atingida só pela simulação. Pedir autorização antes de qualquer nova correção/deploy.
2. **Relatório do Palestrante:** aguardar feedback, sem alterar por iniciativa própria.
3. **Área Estatísticas:** planejamento registrado na seção anterior; não implementada.
4. **Mapa do palestrante:** melhoria estrutural adiada pelo usuário; não iniciar sem autorização.
5. **E-mails:** não ativar envio semanal; não confundir deploy do site com deploy do Worker; preservar destinatários e rotinas já existentes.
6. **Programa Windows v3.1:** separado do site e ainda não autorizado para nova geração/instalação.
7. **Histórico deste arquivo:** as seções antigas registram estados e números válidos em datas anteriores, inclusive ideias que depois foram implementadas. Em caso de conflito, prevalece o estado **verificado no HEAD atual**, seguido das decisões mais recentes, sem apagar o histórico.

### 11.4 Prompt recomendado
O texto atualizado para copiar no início do próximo chat está na seção **6 — “Texto para iniciar outro chat”**. Ele instrui a ler este arquivo e **não autoriza alterações** por si só.

## 23/11/2026 — Terceira revisão da impressão Administrativa (autorizada)

- **Motivo:** a prévia real apresentada pelo usuário tinha 2 páginas, porém com **cortes à direita, indicadores truncados, texto pequeno e grandes áreas em branco**. A segunda revisão reduziu páginas, mas não resolveu a legibilidade.
- **Correção:** `admin/report-view.js` monta duas seções próprias para impressão: (1) visão geral com cabeçalho, seis KPIs, evolução do acervo, rosca, origem e evolução das visitas; (2) acompanhamento administrativo com conteúdos recentes, atividades, pendências, monitor de e-mails, inscrições, próximos eventos e resumo do acervo. Os quadros são clonados do Dashboard carregado, sem alterar o original.
- **Paginação e largura:** `admin/report-print.css` usa **largura fluida de 100% da área imprimível**, em vez dos 190 mm rígidos; elimina o fluxo `columns:2` da nova seção de detalhes e cria duas colunas explícitas com quebra de página entre as seções. Gráficos e fontes foram ajustados para leitura em A4 retrato. O CSS específico do Relatório do Palestrante não foi modificado.
- **Preservação:** nenhum indicador, dado, gráfico ou cadastro foi removido. Ações rápidas continuam no Dashboard, mas não são dados de impressão. Menus, filtros Mensal/Ano inteiro, Estatísticas planejada, Worker, D1, envios e programa Windows não foram alterados. Atualizado apenas o cache-busting dos recursos de impressão nos dois dashboards.
- **Validação antes de publicar:** simulação local em Chromium com conteúdo **representativo, não autenticado**: **2 páginas** com sete atividades e **3 páginas** com vinte atividades, sem cortes horizontais na composição simulada. **Ainda falta conferir a prévia de impressão com os dados reais e as configurações do navegador do usuário**.
- **Controle:** HEAD de partida `90d3882b43a3b3cc0b36747e0ac8a26b87d85fc1`; alteração na `main` autorizada. Confirmar separadamente o deploy Cloudflare Pages.

- **Publicação verificada:** commit de código `5a272494e5282067ef74050744fe2c0433bbef64` — check **Cloudflare Pages: completed / success** em **23/11/2026 às 01:28:32 UTC**. URL de preview fornecida pelo check: `https://275e1d75.pazqueilumina.pages.dev`. Isto confirma o deploy do código, **não** substitui a conferência da prévia autenticada com os dados reais.

## 23/11/2026 — Quarta revisão: impressão Administrativa colorida (aprovada para deploy)

- **Aprovação:** o responsável conferiu e aprovou a prévia colorida de duas páginas A4 (`PREVIA-Relatorio-Administrativo-v4.pdf`) e autorizou explicitamente a publicação na `main`.
- **Implementação:** a função `buildAdminPrint` em `admin/report-view.js` foi substituída pela versão v4 aprovada. Ela cria um relatório independente da grade visual do Dashboard: seis indicadores, evolução do acervo, evolução das visitas, gráfico de rosca, origem das visitas, conteúdos recentes, atividades recentes, pendências, monitor de e-mails, inscrições da agenda, próximos eventos e resumo do acervo. Valores são lidos dos widgets atuais no momento da impressão; o Dashboard original permanece intacto.
- **Layout:** o CSS da v4 foi acrescentado ao final de `admin/report-print.css` com regras `#reportPrintRoot` restritas a `body.report-view.report-admin`. A4 retrato, textos e gráficos coloridos, cartões compactos, duas seções, sem colunas automáticas herdadas. `admin/dashboard.html` teve apenas o identificador de cache dos dois recursos atualizado.
- **Preservação:** não foram removidos dados, indicadores, filtros Mensal/Ano inteiro, menus ou funcionalidades do Dashboard. Nenhuma alteração no Worker de e-mails, D1, envio semanal, mapa, programa Windows ou código específico do Relatório do Palestrante.
- **Testes pré-publicação:** `node --check` da função v4 passou. Prévia local em Chromium com dados representativos foi validada: **2 páginas A4 coloridas**, 12 seções presentes, sem transbordamento horizontal; cenário com 20 atividades passou sem cortes horizontais, usando 4 páginas. Os testes não representam autenticação nem garantem sempre 2 páginas com volumes maiores.
- **Acompanhamento:** confirmar a conclusão do deploy Cloudflare Pages deste commit e a impressão com os dados reais no navegador do usuário.

- **Deploy confirmado:** commit de código `1495f41ac4e4f60f271b5f0cf66ae9b092322d7c` — check `Cloudflare Pages` **completed/success** em `2026-11-23T01:40:56Z`. Preview Cloudflare: `https://87abbbca.pazqueilumina.pages.dev`. Publicação automática confirmada; prévia autenticada com dados reais continua sujeita à conferência do usuário.

## 23/11/2026 — Impressão administrativa v5 isolada (deploy autorizado)

- **Autorização:** após conferir a prévia `VALIDACAO-Relatorio-Administrativo-v5.pdf`, o responsável autorizou explicitamente o deploy da v5 na `main`.
- **Causa identificada:** o arquivo legado `admin/report-print.css` acumulava cinco blocos `@media print` e quatro regras `@page`, gerando conflitos com a impressão v4 embutida no DOM do Dashboard (PDF real chegou a sete páginas).
- **Solução:** adicionados `admin/report-admin-standalone.js` e `admin/report-admin-isolated.css`. O botão Imprimir do Relatório Administrativo gera documento HTML separado, sem carregar o CSS antigo, com visualização A4 colorida, gráficos, indicadores, listas e tabelas. Para a opção de impressão automática, a nova rotina também é utilizada. A extração dos dados continua sendo feita por `buildAdminPrint()` existente, sem mudanças nos widgets do Dashboard.
- **Integração mínima:** `admin/dashboard.html` carrega o novo script entre `report-view.js` e `dashboard.js`; `admin/report-view.js` redireciona apenas a impressão administrativa para `PazAdminStandalonePrint.open()`. O relatório do palestrante continua utilizando a rotina anterior. Nenhuma mudança no CSS legado, Worker, envio semanal, D1, filtros Mensal/Ano inteiro, menus, mapa ou aplicativo Windows.
- **Validação local:** Chromium confirmou 2 páginas A4, 6 KPIs, 11 quadros, textos e gráficos coloridos, sem sobreposição, cortes ou páginas vazias. Com 20 atividades, 3 páginas sem perda de linhas. A abertura em nova aba preservou o Dashboard original. `node --check` do novo JS passou. Os dados dos testes foram reconstruídos do PDF do usuário e **não** são dados autenticados ao vivo.
- **Operação:** no diálogo de impressão, usar A4, Cor e Gráficos de segundo plano; a opção Preto e branco da impressora pode suprimir cores. **A confirmar após o deploy:** check Cloudflare Pages e impressão autenticada com dados reais.

- **Deploy Cloudflare Pages confirmado:** commit de código `bb0479dc079ef0ff2338d8434662f7508cf2657d` — check `Cloudflare Pages` **completed/success** em `2026-11-23T01:59:46Z`; preview: `https://084792d5.pazqueilumina.pages.dev`. A publicação automática está confirmada; impressão autenticada com dados reais ainda depende de conferência no navegador do usuário.

## 23/11/2026 — Melhorias aprovadas em Locais, Palestras e Shorts

- **Autorização:** usuário autorizou explicitamente executar todas as alterações pendentes e publicar na branch `main`.
- **Commit de código:** `129b1c345fab6f48ed7d397ea39cc936a59a2d41`. **Cloudflare Pages:** check `completed/success` em `2026-11-23T02:53:24Z`; preview: https://ceebc564.pazqueilumina.pages.dev.
- **Cadastro de Locais (`admin/locais.html`, `admin/locais.js`, `admin/admin.css`):** campo **Estado (UF)** antes de **Cidade**, lista das 27 unidades federativas, consulta sob demanda à API de municípios do IBGE ao selecionar o estado, ordenação alfabética e cache em memória por UF. Nenhuma UF/cidade fica pré-selecionada em novos locais. Na edição, UF e cidade já existentes são recuperadas; nomes antigos que não coincidam com a lista e falhas da API são atendidos por campo manual, sem descartar dados. O Google Maps utiliza a cidade manual quando aplicável. Estilo restrito à página Locais. Exemplo do campo Nome do Centro / Local: **“Ex.: Consolador – Comunidade Espírita Cristã”**, apenas placeholder, sem preencher dados automaticamente.
- **Acervo de Palestras (`admin/palestras.html`, `admin/palestras.js`):** campo **Centro Espírita ou You Tube (opcional)** inicia com opção vazia **“Selecione um centro ou You Tube (opcional)”**; carregamento mantém essa opção no topo, não escolhe automaticamente o primeiro centro da ordenação, e a edição preserva o centro já cadastrado. Limpeza do formulário repõe seleção vazia. Sem mudança nos vínculos com a Agenda ou na publicação de palestras.
- **Shorts (`admin/shorts.html`, `admin/shorts.js`, `admin/shorts.css`):** botão retangular Ativar/Desativar substituído visualmente por indicador clicável **“● Ativo”** verde ou **“● Inativo”** vermelho, seguindo o padrão de Palestras. Mantidos os controles de ordenação, filtros, edição e o fluxo atual **Salvar na lista → Publicar alterações**; o clique no status dos Shorts continua preparando a alteração, sem publicação imediata.
- **Validação pré-publicação:** sintaxe dos três scripts JavaScript passou; HTML contém 27 UFs distintas; testes simulados de municípios cobriram edição de cidade existente, cache da API, cidade legada, falha de rede e reinicialização do formulário. Conferidas integração dos selects, estados dos Shorts e preservação dos arquivos/dados do repositório. **Teste de uso autenticado com dados reais:** a conferir pelo usuário; a API do IBGE não foi exercitada em sessão autenticada.
- **Escopo preservado:** sem alterações em dados de locais/palestras/Shorts, Worker de e-mails, envio semanal (continua desativado), D1, Dashboard, relatórios de impressão aprovados, mapa estrutural ou programa Windows v3.1.

## 23/11/2026 — Correção autorizada: origem e conferência de coordenadas em Locais

- **Solicitação e autorização:** após publicar coordenadas, o responsável observou que a mensagem “Coordenadas manuais (endereço não verificado)” continuava visível. Confirmou pessoalmente no mapa que as coordenadas do **Centro Espírita Cristófilos** estão corretas e autorizou implementar a correção e fazer deploy na `main`.
- **Causa:** `server_lib/geocode.js` prioriza latitude/longitude cadastradas para rotas; a API `functions/api/admin/verificar-enderecos.js` reutilizava essa rotina sem separar o processo de validação, classificando todo local com coordenadas salvas como `manual`, mesmo após o botão “Preparar coordenadas verificadas”. A verificação anterior era mantida apenas no `localStorage` e perdida após a mudança da assinatura do local.
- **Correção:** novo campo opcional `verificacaoCoordenadas` no cadastro, com valores `osm` (obtidas de correspondência exata no OpenStreetMap e preparadas para publicação) e `conferido` (ponto conferido no mapa pelo responsável). A API e o painel reconhecem a origem publicada e não voltam a exibir “não verificado” para esses casos. Uma conferência humana **não** é apresentada como validação automática do OpenStreetMap.
- **Dados preservados:** o único cadastro atual marcado como `conferido` é **Centro Espírita Cristófilos**, com confirmação explícita do responsável. Mantidos **exatamente** endereço `Rua Martins Ferreira, 57`, bairro `Botafogo`, cidade `Rio de Janeiro`, UF `RJ`, latitude `-22.9535572` e longitude `-43.1949614`. Outros locais, inclusive os que já possuem coordenadas, não são marcados como conferidos sem evidência.
- **Verificação de locais com coordenadas ainda sem origem registrada:** a API tenta consultar o endereço ignorando as coordenadas armazenadas; correspondência exata até 75 m é considerada verificada, diferença maior sinaliza `divergente` sem alterar o ponto, e resultado aproximado ou inconclusivo não é tratado como confirmação. O botão existente “Preparar coordenadas verificadas” pode preparar também a origem de coordenadas previamente cadastradas, se a correspondência exata tiver sido confirmada pelo serviço; publicação continua exigindo ação explícita.
- **Edição:** a origem é preservada apenas se nome/endereço/bairro/cidade/UF/link/coordenadas não mudaram; alteração de qualquer um desses dados invalida a conferência. O botão de sugestão individual continua funcionando e registra origem conforme o tipo de conferência. Mantidos filtros, contador de erros (inclui divergências), indicadores, mapa, cálculos de rotas e ações de cadastro/publicação.
- **Arquivos previstos no commit:** `admin/locais.js`, `admin/locais.html`, `admin/admin.css`, `server_lib/locais.js`, `functions/api/admin/verificar-enderecos.js`, `data/locais.json` e este documento. Não houve alteração em `server_lib/geocode.js`, Worker de e-mails, envio semanal, D1, Dashboard, relatórios, Agenda, Palestras, Shorts ou programa Windows.
- **Testes pré-deploy:** sintaxe do JS administrativo aprovada; 9 cadastros preservados; validação de campo novo e valores inválidos; 9 cenários simulados de API (origem humana/OSM, correspondência exata, divergência, resultado aproximado, sem coordenadas, endereço não encontrado e falha de rede); 5 cenários de painel (histórico antigo, preparação de coordenadas novas/existentes, edição sem mudanças e invalidação após alteração de endereço). Testes simulados, **não** geocodificação real nem sessão autenticada.
- **Publicação:** verificar commit `main`, check Cloudflare Pages e, depois, exibição no painel autenticado. O registro de publicação deve ser atualizado somente após confirmação.
- **Deploy confirmado:** commit de código `cf7c7ec655f24976a2d1fab8a273c6950a74f1b7`; check **Cloudflare Pages completed/success** em `2026-11-23T03:08:27Z`; preview `https://26478ca6.pazqueilumina.pages.dev`. Publicação do código confirmada; conferência visual no painel autenticado continua pendente.

## 23/11/2026 — Separação visual de endereço e coordenadas (publicada)

- **Pedido:** separar o quadro de verificação de endereços do quadro de coordenadas, e retirar o texto positivo permanente “Coordenadas conferidas pelo responsável” da lista de centros, mantendo a informação acessível.
- **Layout preparado:** quatro indicadores (Locais cadastrados, Endereços com erro, Coordenadas cadastradas e Situação). O botão “Verificar endereços” permanece no box de endereços; “Preparar coordenadas verificadas” passa ao box de coordenadas. Contagens de coordenadas confirmadas/sem confirmação ficam no novo box. Layout responsivo (4 colunas em telas largas, 2 em médias, 1 em pequenas).
- **Critério:** conferência humana de coordenadas não é tratada como verificação do endereço. O quadro de endereços mostra quantos endereços foram efetivamente avaliados; o quadro de coordenadas mostra o registro permanente de conferência. O status detalhado do local selecionado aparece dentro de “Coordenadas geográficas” no editor. Mensagens positivas de confirmação saem apenas da lista (sem apagar dados, verificação, histórico, indicadores ou alertas); erros, divergências e pendências continuam visíveis na lista.
- **Lar de Frei Luiz:** continua com coordenadas cadastradas sem campo `verificacaoCoordenadas`; não é marcado como conferido automaticamente só porque houve salvamento. **Cristófilos:** mantém `verificacaoCoordenadas: "conferido"`, latitude/longitude e endereço existentes.
- **Arquivos previstos:** `admin/locais.html`, `admin/locais.js`, `admin/admin.css` e este documento. Sem alteração em `data/locais.json`, API de verificação, mapas, rotas, demais módulos ou programa Windows.
- **Publicação autorizada e confirmada:** commit de código `10f5c07841f3605bda1ebf8827842c837c5619a2` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:16:38Z`; preview: https://a68438ef.pazqueilumina.pages.dev. Verificação visual no painel autenticado ainda depende de conferência pelo usuário.
- **Testes pré-publicação:** sintaxe JS aprovada; 4 indicadores e IDs únicos no HTML; cenários simulados de Cristófilos com confirmação permanente, Lar de Frei Luiz sem confirmação permanente, contagem de endereço separada da conferência humana, botão de preparação com resultado exato OSM, CSS responsivo e manutenção dos alertas de erro. Não foram alterados dados dos locais.

## 23/11/2026 — Confirmação do endereço do Cristófilos e respiro no gráfico de rosca (autorizado)

- **Pedido:** registrar que o responsável conferiu a correspondência entre o endereço e as coordenadas do **Centro Espírita Cristófilos**, remover a pendência de endereço sem fingir verificação automática, identificar nominalmente futuras pendências e corrigir a proximidade excessiva entre o gráfico de rosca e o texto-resumo no Dashboard do Palestrante.
- **HEAD de partida:** `3071c0ec81e0f1b3ef51a980d0c2fb476c2c16d9`, posterior à publicação de coordenadas OSM do Lar de Frei Luiz. Preservar os 9 locais e os campos `verificacaoCoordenadas` existentes: Cristófilos `conferido` e Lar de Frei Luiz `osm`.
- **Confirmação independente:** novo campo opcional `verificacaoEndereco: "responsavel"` somente no cadastro do Cristófilos, já conferido pessoalmente pelo responsável. A validação do servidor aceita exclusivamente esse valor e exige latitude e longitude. O painel e a API exibem o estado `endereco-conferido` como **conferência humana da correspondência**, distinto da verificação automática e da origem das coordenadas. O painel passa a contar o endereço como avaliado e explicita quantos foram conferidos pelo responsável; nenhum outro local é marcado por inferência.
- **Preservação na edição:** salvar sem alterar nome/endereço/bairro/cidade/UF/link/coordenadas mantém a confirmação. Alterar algum desses campos invalida tanto a conferência de endereço quanto a de coordenadas e sinaliza nova verificação. O histórico local antigo não sobrepõe a confirmação publicada.
- **Pendências identificadas:** se houver endereços pendentes, o box “Endereços com erro” mostra o nome de cada centro e o motivo (ainda não verificado, falha na consulta ou coordenadas conferidas sem confirmação do endereço). O contador de erros e seu filtro permanecem independentes das pendências. Se não houver pendências, a lista auxiliar fica oculta, preservando o espaço.
- **Dashboard do Palestrante:** `admin/palestrante.css` aplica altura mínima específica ao widget da rosca e separação de 18 px entre o gráfico/legenda e o resumo inferior, sem mexer em cores, dados, séries, porcentagens ou demais widgets. Atualizado somente o identificador de cache do CSS em `admin/palestrante.html`.
- **Arquivos:** `data/locais.json`, `server_lib/locais.js`, `functions/api/admin/verificar-enderecos.js`, `admin/locais.js`, `admin/locais.html`, `admin/admin.css`, `admin/palestrante.css`, `admin/palestrante.html` e este documento. Não tocar em Worker de e-mails, envio semanal, mapas/rotas, Agenda, Palestras, Shorts, Relatórios ou programa Windows.
- **Testes prévios:** 9 locais preservados, com apenas o novo campo no Cristófilos; validação do campo e compatibilidade com cadastro antigo; 9/9 endereços avaliados no cenário com histórico disponível, sendo 1 confirmado pelo responsável; nomes e motivos quando há pendência; 2 coordenadas confirmadas; estado do editor; simulações da API (manual, legado, OSM, divergência); edição sem alteração preserva as confirmações e alteração de endereço as invalida. Renderização sintética em Chromium (larguras 1400, 1200, 900, 600 e 420 px) mostrou separação mínima de 37 px no gráfico/legenda até o resumo, sem sobreposição ou corte no cartão. Não substitui inspeção visual no painel autenticado.
- **Deploy confirmado:** commit de código `9bdb40be989a3c5b86ff6a2717ee05cc2f15e88c` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:25:03Z`; preview: https://9d68bed9.pazqueilumina.pages.dev. A publicação está confirmada; a conferência visual no painel autenticado com os dados reais depende do responsável.

## 23/11/2026 — Confirmação manual do endereço do Lar de Frei Luiz

- **Autorização:** o responsável confirmou pessoalmente a correspondência entre endereço e coordenadas dos **dois locais** (Centro Espírita Cristófilos e Lar de Frei Luiz) e autorizou corrigir o cadastro do Lar e publicar na `main`.
- **Mudança delimitada:** adicionado exclusivamente `"verificacaoEndereco": "responsavel"` ao registro `lar-de-frei-luiz` em `data/locais.json`. O Cristófilos já tinha essa confirmação e permanece inalterado. Todos os nove locais, seus IDs, endereços, latitudes, longitudes, origens das coordenadas, demais campos e funcionalidades foram preservados. O campo `verificacaoCoordenadas` do Lar permanece `osm`, distinguindo verificação OSM das coordenadas e conferência humana do endereço.
- **Comportamento esperado:** o painel indicará **2 endereços conferidos pelo responsável**, sem pendência para esses dois locais. A contagem de 9/9 endereços avaliados depende dos resultados dos demais endereços disponíveis no histórico local do navegador, como antes. O total de 2 coordenadas confirmadas permanece. A confirmação humana não é apresentada como validação automática.
- **Escopo:** somente `data/locais.json` e este documento. Não modificar código, CSS, dashboards, mapa, Worker, envio semanal, aplicativo Windows ou outros cadastros.
- **Testes prévios:** validação do esquema do servidor; nove locais preservados; comparação integral dos registros antes/depois confirma adição de um único campo no Lar; os dois registros têm `verificacaoEndereco="responsavel"`; conferência de que a API e o painel atuais reconhecem esse campo. Conferência autenticada no navegador ainda depende do responsável.
- **Deploy confirmado:** commit de código `a314f825efcf0fb9ba3fc946a2fbf89cbc8df416` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:29:06Z`; preview: https://4426461d.pazqueilumina.pages.dev. Publicação confirmada; conferir o painel autenticado com os dados reais no navegador.

## 23/11/2026 — Esclarecimento dos indicadores de endereços e coordenadas (autorizado)

- **Motivo:** o responsável conferiu os 9 endereços, mas o painel mostrava “2 conferidos pelo responsável” junto a “9 de 9 endereços avaliados”, sugerindo equivocadamente que os outros 7 não foram verificados. O quadro de coordenadas mostrava “0 sem confirmação registrada” sem contabilizar os 7 locais que ainda não têm latitude/longitude.
- **Distinção correta:** o quadro **Endereços com erro** continua informando erros, endereços avaliados, eventuais pendências, data da última verificação e botão “Verificar endereços”. A contagem de **2 conferidos pelo responsável** permanece disponível, porém passa para o quadro **Coordenadas cadastradas**, explicitada como **2 locais com endereço e coordenadas conferidos pelo responsável** (correspondência manual entre endereço e ponto; não é o total de endereços avaliados).
- **Coordenadas:** mostrar separadamente (1) total com latitude/longitude; (2) quantas coordenadas cadastradas estão confirmadas e quantas têm confirmação pendente; (3) **quantos locais não possuem coordenadas cadastradas**; (4) quantos têm correspondência entre endereço e coordenadas conferida pelo responsável. No estado atual: **9 locais, 2 com coordenadas, 2 coordenadas confirmadas, 0 coordenadas cadastradas sem confirmação, 7 sem coordenadas, 2 correspondências conferidas manualmente**.
- **Persistência e precisão:** os 9/9 endereços avaliados exibidos na captura dependem de histórico de verificação do navegador para os 7 locais sem coordenadas; não criar confirmação permanente fictícia para eles. A conferência humana de 2 locais está registrada no cadastro. Nenhuma geocodificação, origem, endereço, latitude/longitude, registro de confirmação, dados, menus, filtros, funcionalidades ou validações foi alterado.
- **Escopo autorizado:** somente `admin/locais.js`, `admin/locais.html` (novas linhas e cache-busting) e este documento. Worker de e-mails, envio semanal, mapas/rotas, demais dashboards e aplicativo Windows não foram alterados.
- **Validação:** sintaxe JS, contagem com dados reais (9, 2, 7, 2, 0, 2), casos simulados sem coordenadas e com coordenadas não confirmadas, preservação dos indicadores e status de verificação de endereços. Inspeção visual no painel autenticado continua a cargo do responsável.
- **Deploy confirmado:** commit de código `c07a7c8b96342d7707aca55799d222afdef3885d` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:33:27Z`; preview: https://ae19392c.pazqueilumina.pages.dev. Conferência visual final no painel autenticado depende do responsável.

## 23/11/2026 — Resumo de coordenadas simplificado e seletor CSV padronizado

- **Pedido autorizado:** no cartão “Coordenadas cadastradas”, substituir a mensagem longa com “0 coordenadas pendentes” pela síntese **“2 confirmadas · 7 locais sem coordenadas cadastradas”** e retirar as duas linhas auxiliares de resumo. A informação de conferência manual continua acessível dentro do editor do local selecionado; os campos `verificacaoEndereco` e `verificacaoCoordenadas` não são alterados.
- **Regra de alerta preservada:** se existirem coordenadas cadastradas aguardando confirmação, o resumo único acrescenta o número de pendências (e, quando aplicável, coordenadas prontas para preparar). O zero não aparece quando não há pendências. O número grande continua representando quantos locais têm latitude e longitude cadastradas; o número de locais sem coordenadas é calculado por diferença.
- **Importação CSV de Palestras:** o campo nativo `#csvP` em “Importar em lote” recebe borda, raio, largura, altura mínima, padding e tamanho de fonte equivalentes aos do seletor de MP3 do formulário. Mantidos o controle nativo do navegador, a associação do rótulo, o formato CSV, o código de importação, as ações de lote, o upload MP3/PDF e a publicação manual.
- **Arquivos modificados:** `admin/locais.js`, `admin/locais.html`, `admin/palestras.css`, `admin/palestras.html` e este documento. **Nenhum dado ou funcionalidade de cadastro foi modificado**, nem Worker de e-mails, envio semanal, mapa, Dashboard, relatórios ou programa Windows.
- **Validação:** sintaxe do JS, IDs de elementos no HTML, contagens com 9 locais/2 com coordenadas/7 sem coordenadas, comportamento com zero e com coordenadas pendentes, seletor CSV nativo mantido, CSS isolado à aba Importar. Conferência visual final no painel autenticado ainda depende do responsável.
- **Deploy confirmado:** commit de código `41578d76a8c72736f1e4af95b4f1771e3b2ca2ae` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:39:54Z`; preview: https://fbb2b427.pazqueilumina.pages.dev. Conferência visual final no painel autenticado ainda depende do responsável.

## 23/11/2026 — Indicador de centros e novas pendências no Dashboard Administrativo (autorizado)

- **Pedido:** exibir a quantidade total de centros/locais cadastrados junto ao gráfico **Evolução das visitas**, e acrescentar à área **Pendências** os locais sem coordenadas e, quando existirem, os endereços com erro. Implementação e deploy na `main` expressamente autorizados.
- **Indicador:** cartão clicável “Centros cadastrados” no **cabeçalho à direita do gráfico**, com o total do cadastro `/api/admin/locais`, link para `/admin/locais.html`. A contagem **não depende** dos filtros mensal/anual, que continuam controlando o gráfico e demais dados de período. O gráfico preserva sua largura interna, séries, eixo, altura de 234px e rolagem horizontal quando necessária; o cabeçalho ocupa espaço próprio, sem sobrepor barras.
- **Pendências:** o Dashboard já busca `/api/admin/locais`; sem chamadas extras, calcula **locais sem latitude ou longitude** e exibe um alerta clicável quando o total for maior que zero (estado atual: **7 de 9**). **Endereços com erro** são derivados apenas do histórico de verificação `localStorage` do mesmo navegador (`pazqueilumina-locais-verificacao-v1`), com **assinatura atual do cadastro** igual à utilizada por `admin/locais.js`; considera apenas os estados `erro` e `divergente`, não classifica endereços não verificados como erro, e ignora históricos obsoletos quando endereço/coordenadas mudaram. A confirmação publicada no cadastro tem prioridade sobre histórico local. A mensagem explicita “verificação neste navegador”, pois **não existe registro compartilhado desses erros no servidor**. Ausência de histórico não é interpretada como endereço comprovadamente correto.
- **Preservação:** todas as pendências anteriores (PDF, MP3, vídeo, Agenda, e-mails) permanecem; retirada apenas a antiga limitação artificial de exibição aos cinco primeiros avisos, para que os novos não escondam os existentes. Links levam ao Cadastro de Locais, sem publicação automática. Nenhum dado, endereço, coordenada, verificação, mídia, indicador anterior, menu ou funcionalidade foi removido.
- **Arquivos:** `admin/dashboard.html`, `admin/dashboard.css`, `admin/dashboard.js` e este documento. Sem alterar Worker de e-mails, envio semanal, funções do servidor, mapa, impressão, programa Windows ou cadastros.
- **Validação:** sintaxe JavaScript, IDs HTML, CSS de cabeçalho e gráfico preservado, totais com dados reais (9 cadastrados, 7 sem coordenadas), histórico local válido/obsoleto, erro/divergência, confirmação permanente, indisponibilidade de dados e lista com mais de 5 pendências. Conferência visual autenticada ainda depende do responsável.
- **Deploy confirmado:** commit de código `979ec461c4d0201b989c6e5fe56a9ea5641b6e75` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:49:02Z`; preview: https://d1c5715b.pazqueilumina.pages.dev. O Dashboard autenticado ainda precisa de conferência visual do responsável. **Atenção à impressão:** o relatório administrativo independente reaproveita a lista de Pendências exibida no Dashboard; com mais avisos, conferir a prévia de impressão e a paginação com dados reais. Não alterar o relatório sem nova autorização.

## 23/11/2026 — Separação visual dos boxes de visitas e centros (autorizado)

- **Motivo:** o indicador “Centros cadastrados” aparecia dentro do mesmo box de “Evolução das visitas”, o que prejudicava a leitura visual. O responsável solicitou dois boxes separados, aprovou o exemplo com aproximadamente 80% para o gráfico e 20% para os centros, e autorizou implementar e fazer deploy na `main`.
- **Alteração:** em `admin/dashboard.html`, a seção `.visits-evolution-grid` contém agora dois irmãos independentes: `article.widget-visits-evolution` (gráfico) e `a.widget-centers-registered` (box clicável de centros). Cada um tem sua própria borda, fundo e espaçamento. O novo box exibe “Centros cadastrados”, número real, legenda “Total de locais cadastrados” e “Ver locais”, com link para `/admin/locais.html`.
- **CSS:** `admin/dashboard.css` organiza os dois boxes em grade aproximada de **80/20**, com `gap` visível e empilhamento em larguras até 980px. Preservadas a altura de 234px do gráfico, sua rolagem horizontal, séries, rótulos, filtros e escala. Removidos somente os estilos do antigo cartão interno, substituídos pelos do box independente.
- **Sem mudanças funcionais:** `admin/dashboard.js`, `admin/report-view.js`, `admin/report-print.css`, dados e API permanecem intocados. O ID `kCentrosCadastrados` continua único e usa a mesma contagem real; não foram alterados menus, pendências, cadastro, Worker de e-mails, envio semanal, mapa ou programa Windows.
- **Validação:** conferir estrutura dos dois widgets irmãos, unicidade dos IDs, manutenção do SVG do gráfico, regras responsivas e preservação do código de contagem. Conferência visual autenticada com dados reais pelo responsável após deploy.
- **Deploy confirmado:** commit de código `0883d0dc72f8cbad2b6d9df31b28ab18d6d156cc` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T03:55:52Z`; preview: https://b0a721c2.pazqueilumina.pages.dev. Conferência visual final no painel autenticado ainda depende do responsável.

## 23/11/2026 — Favicon unificado e alinhamento do indicador de centros (autorizado)

- **Autorização:** após escolher o conceito de pomba dourada sobre fundo azul-marinho, com o desenho da pomba já usado no Dashboard, o responsável autorizou a implementação e o deploy na `main`. Também estava pendente o pedido explícito de alinhar o box “Centros cadastrados” ao box “Origem das visitas” da linha acima.
- **Favicon oficial:** criado `/favicon.svg` com os **mesmos dois caminhos vetoriais** da pomba já presente no cabeçalho do Dashboard Administrativo, adaptados em cor dourada (`#F4C563`), traço legível em tamanho pequeno e fundo azul-marinho (`#142D53`). Criado `/favicon.ico` com tamanhos 16x16 e 32x32 para compatibilidade. Não foi usada a pomba conceitual gerada anteriormente por IA; a origem é o desenho vetorial já existente no projeto.
- **Páginas:** todas as **18 páginas HTML** (9 públicas e 9 administrativas) passam a referenciar os mesmos arquivos absolutos `/favicon.ico?v=20261123a` e `/favicon.svg?v=20261123a`. Nos 9 HTML públicos, somente o favicon anterior baseado em emoji foi substituído; nos 9 administrativos, foram acrescentadas as referências. Títulos, textos, menus, scripts, estilos e funcionalidades existentes foram mantidos. A alteração é exclusiva do ícone exibido na aba, não substitui o logotipo visível no site.
- **Alinhamento:** `admin/dashboard.css` passa a usar no bloco de Evolução das visitas/Centros cadastrados a **mesma grade de três colunas e o mesmo espaçamento** da `.top-grid` acima (2.18fr / 1.43fr / .97fr, 7px), com o gráfico ocupando as duas primeiras colunas e o box de centros a terceira. Isso alinha **as duas bordas laterais** do box com “Origem das visitas” em telas desktop acima de 1200px. Entre 981 e 1200px mantém dois boxes lado a lado; até 980px empilha os boxes. Não foram alterados dados, contagens, gráficos, filtros ou links.
- **Arquivos:** `favicon.svg`, `favicon.ico`, os 18 HTML, `admin/dashboard.css` e este documento. **Não** alterar `admin/dashboard.js`, dados, APIs, Worker de e-mails, envio semanal, mapas, relatórios, programa Windows ou outros arquivos.
- **Validação:** conferidos os 18 cabeçalhos HTML, duas referências de ícone por página e ausência do emoji antigo, preservação integral do restante de cada HTML, SVG vetorial, ICO binário, regras de alinhamento responsivo e preservação das regras do gráfico. A verificação visual em navegador autenticado e o cache do favicon dependem da conferência do responsável.
- **Deploy confirmado:** commit de código `095ab120c8e420213ac2a24444a0d16f4f6a6904` na `main`; check **Cloudflare Pages completed/success** em `2026-11-23T04:09:37Z`; preview: https://bb747d40.pazqueilumina.pages.dev. Código, favicons e alinhamento validados no GitHub. Conferência visual em sessão autenticada e atualização do favicon no cache do navegador ainda dependem do responsável.

## 23/11/2026 — Novas melhorias futuras registradas (NÃO implementar agora)

**Decisão do responsável:** o favicon recém-publicado **não ficou bom**. A avaliação visual e qualquer correção ficam adiadas. Registrar também SEO e o e-mail de resposta ao cadastro no site para trabalho futuro. **Este pedido autoriza somente atualizar este documento de continuidade no GitHub**, sem alterar código, arquivos visuais, dados, configuração de e-mail, Worker ou versões.

1. **Melhorar o favicon:** rever o resultado atual (pomba dourada sobre fundo azul-marinho) porque o responsável não aprovou sua aparência. Na retomada, apresentar alternativas visuais concretas e prévias nos tamanhos reais das abas (16×16, 32×32), conferir legibilidade, fidelidade ao símbolo da pomba do projeto, contraste e comportamento nos navegadores. Não substituir o favicon existente nem alterar o logotipo antes de nova escolha e autorização explícita.
2. **SEO do site público:** realizar auditoria e propor plano de melhoria de indexação e apresentação em buscadores, incluindo títulos e descrições por página, canonical, sitemap.xml, robots.txt, metadados de compartilhamento, dados estruturados quando pertinentes, links internos, semântica e desempenho. Primeiro verificar o que já existe; evitar duplicar configurações ou alterar conteúdo, menus, URLs e funcionalidades sem aprovação. **Somente planejamento, nenhuma alteração agora.**
3. **E-mail de resposta ao cadastro de inscritos no site:** revisar a mensagem que a pessoa recebe após solicitar inscrição na Agenda pelo site (atualmente há fluxo de confirmação por e-mail / double opt-in, segundo o histórico). Avaliar clareza, texto, identidade visual, instruções de confirmação, prazo/validade do link, eventual mensagem após confirmação, acessibilidade e experiência de quem se cadastra. Antes de implementar, identificar no Worker qual mensagem é realmente enviada e definir com o responsável se o objetivo é melhorar o e-mail de confirmação existente, acrescentar uma mensagem de boas-vindas ou ambos. **Não confundir com os lembretes 24h/1h nem com o envio mensal/semanal de agendas.** Preservar consentimento, segurança, cancelamento e comportamento atual até nova autorização.

**Restrições preservadas:** o Worker de e-mails é independente do site; **não modificá-lo nem publicá-lo sem autorização específica**. O envio semanal continua desativado (`weeklyEnabled=false`), e este registro **não autoriza ativação**. Nenhuma das três melhorias foi implementada nesta atualização documental.


## 23/11/2026 — Eventos de mídia no GoatCounter (coleta implementada)

- **Autorização:** responsável pediu implementar, não apenas discutir. Publicação na `main` autorizada.
- **Objetivo:** acompanhar cliques em vídeos de palestras, Shorts, áudios/MP3 e PDFs a partir do site público, sem criar um segundo sistema de contagem.
- **Coleta:** `js/app.js` registra um único evento por clique de link de mídia no GoatCounter (`pazqueilumina.goatcounter.com`), com caminhos estáveis `midia/video/PAL-xxxx`, `midia/audio/PAL-xxxx`, `midia/pdf/PAL-xxxx` e `midia/short/SHO-xxxx`. O nome da palestra é enviado como título legível.
- **Cobertura:** cartões de apresentações (imagem, título e botão), destaque da página inicial, página de vídeos/Shorts, página de áudios, página de PDFs e resultados da busca global. Links de agenda/transmissões e do canal não entram no ranking de palestras.
- **IDs:** `prepararApresentacoes()` mantém `pid` e os Shorts mantêm `sid`; registros sem ID válido não geram evento. Atualizado `js/dados.js` para o endereço correto do GoatCounter e parâmetros de versão dos scripts em todas as páginas públicas.
- **Métrica:** cliques de saída, não tempo de visualização, execução de áudio ou download efetivamente concluído. Não inferir consumo real a partir desses eventos.
- **Histórico:** eventos antigos `assistir: título` permanecem no GoatCounter, mas o novo padrão `midia/...` começa após a publicação; não misturar os dois sem conciliação. Filtrar por `midia/` no GoatCounter para consultar os rankings por período.
- **Próxima etapa, não implementada:** integrar rankings diretamente ao menu Estatísticas do painel administrativo, após definir acesso seguro à API do GoatCounter. Não criar indicadores fictícios.
- **Escopo preservado:** nenhuma mudança no Worker de e-mails, D1, R2, cadastros ou funcionalidades dos Dashboards.

## 23/11/2026 — Estatísticas do acervo integradas ao painel

- Autorização: usuário pediu implementar e publicar diretamente na main.
- Página: /admin/estatisticas.html, protegida pelo middleware Cloudflare Access. Inclui KPIs, Top 10, comparação por formato, evolução por dia/mês, ranking completo e busca; filtros mensal, anual, vídeo, áudio, PDF e Shorts.
- Menu Estatísticas dos Dashboards Administrativo e Palestrante aponta para a nova página, preservando todos os indicadores existentes.
- API: functions/api/admin/estatisticas.js consulta o endpoint oficial GoatCounter /api/v0/stats/hits, pagina com exclude_paths, valida período, agrega caminhos midia/{tipo}/{PAL|SHO-ID}, respeita limite de taxa e retorna erros sem expor a chave.
- Dependência externa obrigatória: gerar chave de API com permissão de leitura de estatísticas no GoatCounter (menu de usuário > API) e cadastrar como secret GOATCOUNTER_API_TOKEN nas variáveis de produção do projeto Cloudflare Pages. Não gravar o segredo no GitHub. Sem o segredo, a página mostra configuração pendente, nunca zeros fictícios.
- Eventos medidos: contagens de interação no GoatCounter, não reprodução concluída nem download efetivo. Histórico do novo padrão começou em 23/11/2026; eventos antigos 'assistir: título' não são somados automaticamente.
- O catálogo data/palestras.json e data/shorts.json é consultado no navegador para títulos e links. Não altera cadastros, Worker de e-mails, D1, R2, ou dashboards já existentes.
- Estado no commit: código publicado; ativação de dados reais depende da configuração do segredo e teste com o GoatCounter.


## 23/11/2026 — Relatórios de Estatísticas e ajuste visual dos indicadores

- **Solicitação:** retirar os textos redundantes "Cliques para assistir/ouvir/baixar" dos cartões Vídeos, Áudios, PDFs e Shorts; no cartão Total manter apenas "No período selecionado" abaixo do valor.
- **Menu Relatórios:** adicionar terceira opção **Estatísticas do acervo**, preservando Administrativo e Palestrante. Permitir escolher mês/ano ou ano inteiro, pré-visualizar e imprimir/salvar em PDF.
- **Conteúdo do relatório:** dados reais da mesma API GoatCounter que abastece Estatísticas; cartões de totais, Top 10, comparação por formato, evolução e ranking completo com identificação das palestras. A métrica continua sendo cliques de saída, não reproduções nem downloads concluídos.
- **Impressão:** modo de relatório sem sidebar e controles, com cabeçalho de período e emissão; folha A4 paisagem, tipografia e gráficos compactos, tabela completa com cabeçalho repetido em páginas adicionais quando necessário. Impressão automática só após carregamento bem-sucedido dos dados; erro de API não gera impressão com valores falsos.
- **Arquivos:** admin/estatisticas.html, admin/estatisticas.js, admin/estatisticas.css, admin/estatisticas-print.css (novo), admin/relatorios.html, admin/relatorios.js. Demais dashboards, Worker e cadastros não alterados.

## 23/11/2026 — Estatísticas e Relatórios dentro do menu Dashboard

- Menu lateral dos três painéis com sidebar (Administrativo, Palestrante e Estatísticas) unificado: **Dashboard** agora contém, nesta ordem, **Administrativo, Palestrante, Estatísticas e Relatórios**. Removidos os dois atalhos soltos no nível principal.
- O item da página ativa continua destacado, e o Dashboard abre expandido por padrão. O botão de recolher/expandir mantém o comportamento, aproveitando a regra CSS de `[hidden]` já existente para ocultar os quatro itens quando fechado.
- **Gestão** (Agenda, Inscritos, Locais, Palestras, Shorts) e **Acervo** mantidos; itens do Acervo harmonizados entre os três painéis. A página de seleção de Relatórios conserva sua navegação de retorno e não teve layout alterado.
- Arquivos: admin/dashboard.html, admin/palestrante.html, admin/estatisticas.html, admin/dashboard.css. Sem alteração de API, Worker ou dados.


## 23/11/2026 — Formulário de inscrição transferido para Contato e convite discreto na Agenda

- **Autorização:** o responsável aprovou mover o formulário completo de inscrição por e-mail para o menu público **Contato**, deixando na Agenda somente uma faixa compacta de convite após os três primeiros eventos futuros, com link **Inscrever-se** para `/contato.html#inscricaoMensal`. Publicação diretamente na `main`.
- **Agenda:** título, filtros e eventos agora aparecem antes da chamada de inscrição. O convite é inserido depois do terceiro evento futuro visível (ou depois dos disponíveis, se forem menos de três), respeita os filtros de Centro, período e busca e não aparece se não houver próximos eventos. Só é exibido após confirmação de disponibilidade do Worker de inscrições, evitando direcionar a formulário desativado.
- **Contato:** preservados e-mail, YouTube e Instagram. Abaixo, inserido o formulário completo existente com e-mail, consentimento expresso, inscrição nas agendas mensal e semanal e solicitação de cancelamento. Os mesmos endpoints e payloads do Worker foram preservados; não houve alteração em envio, opt-in, cadência, banco de inscritos ou Worker. O link com âncora rola para a seção após a renderização dinâmica e a checagem de disponibilidade.
- **Estilo:** faixa discreta e responsiva na Agenda; formulário completo com estilo atual em Contato. Cache atualizado apenas em `agenda.html` e `contato.html`.
- **Arquivos:** `js/app.js`, `css/estilo.css`, `agenda.html`, `contato.html`, `CONTINUIDADE-PROJETO.md`. Não alterar outras páginas, dados, Cloudflare Worker, dashboards ou programa Windows.
- **Validação:** sintaxe JS, presença dos IDs e endpoints originais, exibição condicionada à disponibilidade do Worker, posicionamento do convite após três eventos, filtro e âncora dinâmica. Testes de envio/cancelamento reais exigem conferência do responsável no navegador; não disparar e-mails de teste sem autorização.

## 23/11/2026 — Convite da Agenda reposicionado, foco no e-mail e nova paleta (deploy autorizado)

- **Autorização:** responsável aprovou conjuntamente as três mudanças e o deploy direto na branch `main`, incluindo aplicar a mesma paleta ao formulário completo de inscrição na página Contato.
- **Agenda pública:** o convite compacto **“Receba a agenda por e-mail”** foi deslocado para **logo após os filtros e a contagem de eventos, antes do primeiro evento futuro**. Deixou de interromper a sequência após o terceiro evento. Respeita os filtros e continua condicionado à disponibilidade do Worker; quando não existem eventos futuros correspondentes, não aparece. O botão **Inscrever-se** mantém o destino `/contato.html#inscricaoMensal`.
- **Foco de teclado:** ao acessar a âncora vinda da Agenda, depois de carregar e revelar o formulário no Contato, o JavaScript rola até a seção e coloca o foco diretamente no input `#emailInscricaoMensal` (com `preventScroll`). O foco deixa de ir para o título; não foi retirado o título nem modificado o formulário.
- **Paleta aprovada aplicada aos dois boxes:** fundo creme claro `#F8F5EF`, borda bege `#E5DDD0`, títulos e botões azul-marinho `#243B5A`, detalhes dourados no ícone do convite da Agenda. Na página Contato, também foram harmonizados os textos, borda do input, checkbox de consentimento e link de cancelamento, **sem alterar suas ações**. As regras específicas do formulário foram escopadas a `body[data-page="contato"]`.
- **Arquivos de código:** `js/app.js`, `css/estilo.css`, `agenda.html` e `contato.html`; cache-busting atualizado nos dois HTML. Sem mudanças em dados, eventos, filtros, inscrições, consentimento, cancelamento, APIs, Worker de e-mails, D1, envios mensais/semanais, dashboards, relatórios ou programa Windows.
- **Validação antes do commit:** análise de sintaxe do `js/app.js` aprovada; conferidos foco no input, ordem do convite, manutenção do controle de disponibilidade e filtros, escopo dos estilos e referências de CSS/JS atualizadas. **Não foram enviados e-mails de teste** nem realizada inspeção autenticada no navegador do responsável.
- **Publicação de código:** commit `71c1bf3ae6083da9731eacac032fe1fc67930b02` na `main`. Check **Cloudflare Pages completed/success** em **2026-11-23T18:46:16Z**. Confirma a implantação do código; a aparência final, o foco no navegador e o fluxo real de inscrição ainda devem ser conferidos pelo responsável.
- **Observação histórica:** a seção imediatamente anterior documenta a posição antiga após três eventos. **A posição atual é antes do primeiro evento**, conforme esta atualização.

## 23/11/2026 — Diferenciação visual entre filtros e inscrição; envelope e fundo revistos

- **Motivação:** após a publicação anterior, o responsável observou que o fundo do quadro dos filtros da Agenda e o do convite de inscrição estavam praticamente iguais. A sugestão inicial de convite azul-claro com envelope dourado não agradou; o responsável autorizou publicar uma alternativa mais neutra.
- **Filtros da Agenda:** preservados com o fundo bege existente; sem alterações nos filtros ou no funcionamento.
- **Convite da Agenda:** fundo **branco** `#FFFFFF`, borda cinza-azulada `#CBD6E4` com acento lateral azul-marinho `#243B5A`; envelope **azul-marinho** `#243B5A` sobre base cinza muito claro `#EDF1F5`. Retirados o fundo creme e o dourado do ícone introduzidos na revisão anterior. Título e botão continuam azul-marinho.
- **Contato:** o quadro completo de inscrição segue a mesma identidade: fundo branco, borda cinza-azulada com acento lateral azul-marinho, mantendo todas as opções e funcionalidades. O restante da página e as informações de contato não foram modificados.
- **Preservado:** posição do convite antes dos eventos, link `/contato.html#inscricaoMensal`, foco direto em `#emailInscricaoMensal`, inscrição e cancelamento, filtros, verificação de disponibilidade do Worker, e envio semanal desativado. Nenhum ajuste no Worker de e-mails ou em dados de agenda.
- **Arquivos:** somente `css/estilo.css`, `agenda.html` e `contato.html` (atualização das referências de cache). `js/app.js` não foi alterado nesta revisão.
- **Validação:** conferidos seletores de cores e acentos, manutenção dos controles e cache atualizado nas duas páginas. Publicado na `main` pelo commit `379ffd50b199f682e29095384195f41e610ff212`. Check **Cloudflare Pages completed/success** em **2026-11-23T18:50:38Z**. A aparência final no navegador do responsável ainda requer confirmação visual; nenhum e-mail de teste foi disparado.

## 23/11/2026 — Ajustes visuais aprovados: Agenda, contatos compactos e retorno à primeira revisão do formulário

- **Autorização explícita:** o responsável escolheu **“primeira revisão”** para o formulário de inscrição de Contato e autorizou **“pode fazer o deploy”** do conjunto de ajustes visuais descrito na conversa. Esta seção prevalece sobre descrições históricas de estilos anteriores.
- **Agenda — convite por e-mail:** restaurada a proposta com fundo azul muito claro `#EDF3FA`, borda azul suave `#C8D5E5`, **envelope azul-marinho** `#243B5A` e **fundo apenas do ícone** azul-acinzentado `#E0E8F2`. O botão permanece azul-marinho. Não alterar a posição da faixa: depois da contagem e antes do primeiro evento futuro. **Filtros permanecem bege**, sem alteração.
- **Contato — quadro de informações:** somente nesta página, a caixa com **E-mail, YouTube e Instagram** passa a ter largura máxima de `540px`, preenchimento `18px 24px`, fundo creme `#F7F4EE`, borda bege `#E5DDD0` e `margin-top:0` na lista para remover excesso de espaço acima dos contatos. Preservados textos, links e ícones. A regra global `.pagina-texto` e a página **Sobre** não foram modificadas.
- **Contato — formulário de inscrição:** restaurada exatamente a aparência da **primeira revisão** de 23/11 (commit `71c1bf3`) no que havia sido alterado posteriormente: fundo creme `#F8F5EF`, borda bege `#E5DDD0`, sem borda lateral azul; botão e demais acentos azul-marinho permanecem. Separador de cancelamento retorna a `#E5DDD0`. Não usar a variante branca com borda lateral azul introduzida depois.
- **Escopo estrito:** alterados somente `css/estilo.css`, `agenda.html` e `contato.html` (referências de cache). Não alterar `js/app.js`, Worker, dados, envio semanal, consentimento, cancelamento, filtros, links, cadastros, dashboards ou demais páginas.
- **Validação:** conferidas substituições de seletores específicos, manutenção das regras globais, equilíbrio das chaves CSS e cache das duas páginas. O JavaScript e o Worker não foram modificados. A inspeção visual no navegador do responsável ainda depende de sua conferência.
- **Deploy do código:** commit `f1d3b05240d5797a623e62ddf0ca439f06518045` na `main`. **Cloudflare Pages completed/success** em **2026-11-23T19:00:01Z**. Nenhum e-mail de teste foi disparado.

## 23/11/2026 — Link do livro na página Sobre e fundos bege em Sobre, Livro e inscrição de Contato

- **Autorização explícita:** após proposta de tornar clicável somente o título do livro no texto da página Sobre e usar no formulário de inscrição de Contato o bege dos filtros da Agenda, o responsável acrescentou aplicar o mesmo fundo aos quadros das páginas Livro e Sobre e autorizou o deploy.
- **Sobre:** na frase **“Autor do Livro A Bênção da Dor, Editora Viseu.”**, somente **“A Bênção da Dor”** tornou-se link interno para `livro.html`. A frase, os demais parágrafos, os links externos e a fotografia foram preservados. Implementado na função `renderizarSobre` de `js/app.js`, com substituição estritamente condicionada ao texto exato, sem mudar `js/dados.js`.
- **Paleta dos quadros:** o mesmo bege `#F7F0E7` já usado no quadro dos filtros da Agenda agora é usado **somente** no quadro principal `.pagina-texto` da página **Sobre**, no quadro principal `.pagina-texto` da página **Livro**, e no formulário de inscrição `.inscricao-mensal` da página **Contato**. Os seletores foram restritos a `body[data-page="sobre"]`, `body[data-page="livro"]` e `body[data-page="contato"]` para não modificar outros componentes.
- **Preservados:** a aparência e as funções dos filtros da Agenda; o convite de inscrição azul-claro da Agenda; o quadro compacto de informações (E-mail, YouTube e Instagram) em Contato, que mantém seu fundo `#F7F4EE`; a primeira revisão do formulário de Contato (bordas, botão azul-marinho, textos, campos, consentimento, cancelamento, foco no e-mail e Worker); conteúdo, fotos, capa, link de compra e demais páginas.
- **Arquivos de código alterados:** `css/estilo.css`, `js/app.js`, `sobre.html`, `livro.html` e `contato.html`. Os HTML receberam somente atualização das referências de cache pertinentes (CSS nas três páginas, JS apenas em Sobre). Nenhuma alteração em dados, Worker de e-mails, APIs, envio semanal ou programa Windows.
- **Validação:** sintaxe JavaScript aprovada; confirmadas substituições exclusivas, seletores específicos, integridade das chaves CSS, manutenção dos controles e referências de cache. Não houve teste de inscrição real nem envio de e-mail.
- **Publicação:** commit de código `351efb59a5cdc35432ad4ca0505fbd93ec8ef21c` na `main`, com check **Cloudflare Pages completed/success** em **2026-11-23T19:06:41Z**. A inspeção visual no navegador do responsável permanece pendente.

## 23/11/2026 — Canais de contato e rodapé público padronizado em todas as páginas

- **Solicitação e autorização:** responsável aprovou o rótulo **“CANAIS DE CONTATO”** e solicitou **padronização em todas as páginas**, anexando imagem do rodapé da página inicial. A aprovação também respondeu à pergunta anterior de implementação e deploy. Escopo: quadro de informações em Contato e rodapés das **nove páginas públicas**, sem modificar os rodapés funcionais do administrativo.
- **Contato — quadro E-mail, YouTube e Instagram:** fundo do quadro `.pagina-texto` restrito à página Contato passou de `#F7F4EE` para **`#F7F0E7`**, idêntico ao formulário “Receba as agendas” e aos filtros da Agenda. Inserida, antes da lista de contatos, a etiqueta **“CANAIS DE CONTATO”** reutilizando literalmente a classe CSS `.inscricao-mensal-etiqueta` do rótulo **“AGENDA POR E-MAIL”** (mesma fonte, tamanho 10px, cor `#9C7440`, peso 750, espaçamento entre letras 1.7px e margem inferior 8px). Preservados largura compacta 540px, espaçamentos, links, ícones e conteúdo dos três contatos. Formulário de inscrição não foi modificado.
- **Rodapé público:** o padrão já presente em `index.html` — **“© 2026 Paz Que Ilumina — Divulgação da Doutrina Espírita”** — foi reproduzido de forma idêntica em `agenda.html`, `apresentacoes.html`, `audios.html`, `contato.html`, `livro.html`, `slides.html`, `sobre.html` e `videos.html`. Para reproduzir o padrão visual exato da página inicial mostrado na imagem, os rodapés públicos antigos com citação “Nascer, morrer, renascer...” e a marca de 2025 foram substituídos. **Nenhuma outra informação das páginas foi removida.** A home já estava no padrão e não precisou ser alterada.
- **Área administrativa:** rodapés de dashboards e relatórios são informativos e funcionais; **não foram alterados**, pois não fazem parte do rodapé institucional público.
- **Arquivos de código:** `js/app.js` (etiqueta), `css/estilo.css` (cor), oito HTML públicos listados acima (rodapés; `contato.html` também com referências de cache atualizadas). `index.html` permaneceu intacto.
- **Validação:** sintaxe de `js/app.js` aprovada, CSS com chaves equilibradas, etiqueta usando estilo existente, nove rodapés públicos conferidos como idênticos, comparação de diffs restrita aos elementos solicitados. Sem alterações em APIs, Worker, envios de e-mails, filtros, dashboards ou conteúdo de acervo.
- **Publicação:** commit de código `45bac626d8a0cad6b1807d9d081daaa9f846f7f4` na `main`; check **Cloudflare Pages completed/success** em **2026-11-23T19:14:42Z**. A conferência visual no navegador do responsável continua recomendada.

## 23/11/2026 — Correção do menu administrativo no celular

- **Problema:** na visualização móvel (largura até 760px), o Dashboard mostrava somente o botão principal; o CSS ocultava os submenus e os botões Gestão/Acervo, impedindo acesso às outras páginas.
- **Autorização:** o responsável autorizou explicitamente o deploy da correção mobile.
- **Solução:** em `admin/dashboard.css`, o menu móvel passa a organizar os grupos verticalmente, exibe os botões Dashboard, Gestão, Acervo e Voltar ao site, e mostra os links internos somente quando o respectivo grupo está expandido. As regras `[hidden]` continuam respeitadas. Desktop e lógica JavaScript dos botões não foram alterados.
- **Arquivos:** `admin/dashboard.css` e `admin/dashboard.html` (atualização da versão de cache CSS). Nenhum outro arquivo funcional, Worker, serviço de e-mail, filtros ou dashboards alterado.
- **Validação:** conferidos IDs dos três grupos, regras de ocultação, chaves CSS equilibradas e alteração limitada ao breakpoint móvel. Conferência visual real em celular permanece pendente.
- **Código publicado na main:** `fab26fcff3ae9011e8b7ec78716ea7c6493e1edf`. O status da implantação Cloudflare Pages deve ser consultado no check deste commit (iniciado após o push).

## 23/11/2026 — Corrigida data de publicação do áudio PAL-0001

- **Problema observado:** após publicação pelo programa Windows v3.1, o site exibiu 39 áudios, mas o indicador **Novos*** do **Resumo do acervo** no Dashboard continuou em 0. O Dashboard considera o campo `publicacoes.audio` para identificar novos MP3 no período; a atualização do programa Windows incluiu o endereço R2, mas não o carimbo de publicação.
- **Correção autorizada:** somente no cadastro `data/palestras.json`, palestra `PAL-0001` — **As Curas de Jesus** — acrescentado `publicacoes.audio: "2026-11-23T20:27:00.000Z"`, correspondente à data/hora do commit de publicação original `763af516c5b670d802da89854e1c9fa0c012c534`. O áudio existente em `https://audio.pazqueilumina.com.br/PAL-0001.mp3` foi preservado.
- **Resultado esperado:** no filtro **Novembro de 2026**, o Dashboard deve exibir **Áudios: 39** e **Novos: +1**. Outros períodos continuam seguindo o filtro selecionado.
- **Validação:** JSON parseado; comparação dos objetos confirma alteração de **um único campo** em PAL-0001, sem mudar os demais cadastros. Commit `bfeb2434b07f63d6b23854bce9c78f83ebb629b4` na `main`. Check **Cloudflare Pages**: **completed/success**, em **2026-11-23T20:32:38Z**. Conferência visual do indicador com os dados reais ainda recomendada.
- **Pendência separada:** a versão Windows v3.1 não registra automaticamente `publicacoes.audio` em publicações futuras. Corrigir em versão futura somente após autorização explícita; **não gerar nova versão agora**. Não houve alteração no Worker, envios de e-mail, dashboard ou outros registros.

## 23/11/2026 — Padronização visual de títulos e inicial maiúscula após hífen separador

- **Autorização:** responsável aprovou deploy da regra: após hífen separador de trechos do título, a primeira letra deve ser maiúscula. Exemplo: **“O quinto dos últimos dias de Jesus - A agonia de Jesus no jardim do Getsêmani”**. Hífens internos de palavras compostas, como **“lava-pés”**, não são separadores e não devem ser alterados.
- **Padronização existente preservada:** formatação em estilo de frase, nomes próprios e siglas da função anteriormente usada em Apresentações; função centralizada em `js/titulos.js` (`formatarTituloSite`). O padrão passa a ser usado na exibição pública de palestras (Apresentações, home, Áudios, Slides e buscas) e nos títulos de palestras em Estatísticas, Dashboard administrativo, Dashboard do Palestrante e gestão de palestras. **Shorts e Agenda não têm seus títulos convertidos**, para não modificar grafias específicas ou eventos.
- **Separadores:** ` - `, ` – ` e ` — ` (com espaços) capitalizam o primeiro caractere da palavra seguinte; palavras compostas sem espaços não mudam. O conteúdo original do acervo `data/palestras.json`, IDs, URLs, mídias, filtros, contadores e dados do GoatCounter permanecem intactos.
- **Implementação:** novo `js/titulos.js`, adaptação de `js/app.js`, `admin/estatisticas.js`, `admin/dashboard.js`, `admin/palestrante.js` e `admin/palestras.js`, com referências de script e cache atualizadas nas nove páginas públicas e nas quatro páginas administrativas envolvidas. Sem mudanças no Worker de e-mails, no envio semanal, em dados ou no programa Windows.
- **Validação:** seis scripts compilados sem erro de sintaxe, seis casos de teste de formatação aprovados (incluindo hífen separador, meia-risca, travessão e palavras compostas), referências do script conferidas e Shorts preservados. Conferência visual no navegador após o deploy recomendada.
- **Publicação confirmada:** commit `7dd2d2652b6ff4174ad09cfd7ed95cf62679b067` na `main`, com check **Cloudflare Pages completed/success** em **2026-11-23T21:39:58Z**. A conferência visual no navegador continua recomendada.

## 23/11/2026 — Vínculo do MP3 PAL-0004 após upload R2

- **Autorização:** responsável autorizou o commit da correção específica da PAL-0004 na branch `main`. Não alterar PAL-0013 nem outros registros.
- **Diagnóstico:** o usuário confirmou `PAL-0004.mp3` no bucket Cloudflare R2, baixou e reproduziu o arquivo, e testou com sucesso o endereço público em janela anônima. O painel havia recebido erro de conflito de SHA ao publicar o vínculo no GitHub; o cadastro permanecia pendente.
- **Alteração exclusiva em `data/palestras.json`:** PAL-0004 recebeu `audio: "https://audio.pazqueilumina.com.br/PAL-0004.mp3"`, `audioPlataforma: "Cloudflare R2"`, `statusAudio: "existente"` e `publicacoes.audio: "2026-11-23T22:18:10.750Z"`.
- **Critério da data:** o carimbo de `publicacoes.audio` registra a publicação do **vínculo no catálogo do site** durante este commit; não representa nem afirma o horário exato de upload ao R2, que não foi obtido.
- **Preservação:** 79 palestras; 78 com vínculo de áudio após o commit; PAL-0013 continua pendente. Nenhum outro dado, título, link, mídia, código, Worker de e-mails, envio semanal, Dashboard ou programa Windows foi modificado.
- **Validação pré-commit:** JSON válido, contagem dos registros e comparação dos 78 outros objetos sem mudanças. O commit na `main` aciona o fluxo automático do Cloudflare Pages; verificar o check e o site após a publicação.

## 23/11/2026 — Vínculo do MP3 PAL-0013 após upload R2

- **Autorização:** responsável solicitou repetir para PAL-0013 a correção aprovada e realizada em PAL-0004, com commit na `main`.
- **Diagnóstico:** PAL-0013 — **Nas Terras de Chico - Parte 1 - Pedro Leopoldo** — permanecia com `audio` vazio e `statusAudio: "pendente"`, embora o responsável tenha confirmado que o MP3 correspondente já estava enviado e reproduzível no domínio público do R2.
- **Alteração exclusiva em `data/palestras.json`:** PAL-0013 recebeu `audio: "https://audio.pazqueilumina.com.br/PAL-0013.mp3"`, `audioPlataforma: "Cloudflare R2"`, `statusAudio: "existente"` e `publicacoes.audio: "2026-11-23T22:20:53.784Z"`.
- **Data:** `publicacoes.audio` indica o momento do registro do vínculo no catálogo, não o horário original de upload ao R2.
- **Preservação:** 79 palestras, agora 79 com vínculo de áudio; PAL-0004 e todos os outros registros mantidos integralmente. Nenhuma mudança em código, Worker de e-mails, envio semanal, R2, Dashboard ou aplicativo Windows.
- **Validação pré-commit:** JSON válido, contagens conferidas, comparação dos outros 78 objetos sem alterações. O commit na `main` aciona o deploy automático do Cloudflare Pages; verificar o check e o site após a publicação.

## 23/11/2026 — Exportação CSV filtrada e envio automático de MP3/PDF pelo Salvar na lista

- **Autorização:** responsável pediu remover o texto auxiliar do cabeçalho do Acervo, colocar um botão pequeno para baixar CSV conforme a seleção e retirar os botões separados de envio de MP3 ao R2 e PDF ao GitHub; autorizou explicitamente commit e deploy na `main`.
- **Acervo:** o cabeçalho exibe somente **Acervo**, botão **↓ CSV** e **+ Nova**. O CSV do novo botão respeita **filtro, texto de busca e ordenação atuais** e mantém colunas `ID,Titulo,Data,YouTube,Apresentacao` compatíveis com a importação. O botão de exportação da aba Importar em lote continua exportando o catálogo completo, como antes.
- **Envio unificado:** para palestras **novas e existentes**, selecionar MP3/PDF e clicar **Salvar na lista** executa o upload, preenche os links e publica automaticamente no GitHub. Sem arquivo selecionado, mantém-se o comportamento anterior: preparar e depois clicar em **Publicar alterações**. O botão superior de publicação também encaminha arquivos selecionados ao fluxo unificado, para não descartá-los inadvertidamente.
- **Segurança:** palestras novas são inicialmente reservadas como inativas até o fim do upload; palestras existentes **não são desativadas temporariamente**. A proteção contra sobrescrever MP3s no R2 ou PDFs existentes no GitHub permanece intacta. Falhas parciais são sinalizadas e os arquivos concluídos são vinculados sem repetir o upload. O progresso do MP3 e mensagens de envio permanecem disponíveis.
- **Conflitos:** quando uma publicação automática encontra conflito de SHA do cadastro, o painel relê o JSON e tenta uma única conciliação **por campo alterado**, preservando alterações remotas independentes e recusando sobreposição no mesmo campo ou IDs conflitantes. Se o vínculo não puder ser publicado, o usuário é avisado para não reenviar o arquivo já armazenado.
- **Arquivos:** `admin/palestras.js`, `admin/palestras.html`, `admin/palestras.css` e este documento. Não modificar dados de palestras, arquivos MP3/PDF, endpoints, Worker de e-mails, envio semanal, dashboards ou aplicativo Windows.
- **Validação:** sintaxe JS, seletores/IDs do HTML, integridade do CSS, testes de filtros e conciliação de alterações independentes/conflitantes. Testes reais autenticados de upload R2 e GitHub dependem de conferência no navegador após o deploy.

## 23/11/2026 — Correção imediata do Acervo após deploy CSV

- **Autorização:** usuário reportou erro `numerosOrdem is not defined`, botão CSV com aparência diferente de **+ Nova** e remoção indevida de texto; autorizou corrigir e publicar na `main`.
- **Falha e correção:** ao refatorar o filtro de palestras para a exportação CSV, a declaração de `numerosOrdem` foi excluída do `render()`. Restaurada a numeração cronológica **do catálogo completo**, mantendo o número original mesmo ao buscar, filtrar ou inverter a lista.
- **Interface:** botão **↓ CSV** passa a usar exatamente as classes `botao secundario` do **+ Nova**; estilos específicos removidos. Mantido **“Ordem cronológica.”** abaixo de Acervo; removido apenas **“Selecione uma palestra para editar.”**. A anotação anterior que indicava remoção do texto inteiro foi substituída por esta correção.
- **Escopo:** somente `admin/palestras.js`, `admin/palestras.html`, `admin/palestras.css` e `CONTINUIDADE-PROJETO.md`. Nenhuma alteração de dados, links, arquivos, upload R2/GitHub, dashboards, Worker ou aplicativo Windows.
- **Validação:** execução real da função `render()` em DOM simulado com busca, filtros, inversão e numeração cronológica; validação de sintaxe, classes dos botões e atualização de cache-busting. Verificar publicação Cloudflare Pages após commit.

## 23/11/2026 — Dashboard: taxa de confirmação; Acervo: botão Nova redundante e texto

- **Autorização:** usuário pediu aplicar todos os deploys pendentes diretamente na `main`.
- **Dashboard Administrativo:** cartão **Agenda semanal** substituído por **Taxa de confirmação**. Cálculo: `monthly.confirmedFromNew / monthly.new × 100`, com até uma casa decimal, `—` quando não há novos inscritos. A coorte considera inscritos criados no mês/ano selecionado que já possuem `confirmed_at`; inclui confirmações posteriores ao período, quando existirem. O indicador **Confirmados** permanece como confirmações ocorridas no período e não é o numerador da taxa. Nota explicativa atualizada; filtros mensais/anuais, demais indicadores e Acumulado geral preservados.
- **API de inscritos:** campo aditivo `monthly.confirmedFromNew` computado por SQL sobre `created_at` do período e `confirmed_at IS NOT NULL`, inclusive zero no caso sem tabela. Não alterar D1, Worker de e-mails, agendamentos ou automações.
- **Acervo:** removidos o botão redundante **+ Nova** ao lado de **↓ CSV** e seu listener; mantida a aba **+ Nova palestra** no painel direito. CSV permanece à direita e com estilo `botao secundario`. Texto abaixo de Acervo alterado para **“Selecione uma palestra para editar.”**; removido **“Ordem cronológica.”**. Filtros, ordenação, exportação, upload e cadastro preservados.
- **Arquivos:** `admin/dashboard.js`, `admin/dashboard.html`, `functions/api/admin/inscritos.js`, `admin/palestras.js`, `admin/palestras.html`, `CONTINUIDADE-PROJETO.md`.
- **Validação:** sintaxe JS, teste da renderização do percentual, correspondência de IDs, placeholders SQL e argumentos, checagem da aba Nova preservada e do botão CSV; upload real não testado nesta alteração.

## 23/11/2026 — Corrigir contagem de novos PDFs no Dashboard (12 PDFs seguros)

- **Autorização:** usuário aprovou corrigir a coluna **Novos** dos Slides (PDF) após publicação dos 12 PDFs seguros.
- **Diagnóstico:** os arquivos e os vínculos já estavam publicados no commit `4436adc16bfe8810d5f104114c877443a1162177`, mas os 12 cadastros não tinham `publicacoes.pdf`. O Dashboard usa esse campo para contar PDFs novos no período.
- **Correção pontual:** definir `publicacoes.pdf = "2026-11-24T02:42:38Z"` nos IDs `PAL-0033`, `PAL-0029`, `PAL-0020`, `PAL-0062`, `PAL-0019`, `PAL-0013`, `PAL-0011`, `PAL-0026`, `PAL-0010`, `PAL-0038`, `PAL-0045`, `PAL-0069`, com base no horário do commit de publicação original (23/11/2026, 23h42, horário de Brasília).
- **Resultado esperado no filtro novembro/2026:** **Slides (PDF) Total = 19; Novos = +12**. O indicador **Apresentações Novos** permanece **+5**, pois segue a data da palestra.
- **Preservação:** sem alterações de PDF binário, links, títulos, datas das palestras, outros 67 registros, PDFs históricos, Dashboard, Worker, API, aplicativo Windows ou outras funcionalidades.
- **Validação:** comparação estrutural dos 79 registros, confirmando alteração exclusivamente no campo `publicacoes.pdf` dos 12 IDs, e cálculo do total de 19 PDFs e 12 novos em novembro.

## 23/11/2026 — Correção do formato das datas dos 12 PDFs (erro de validação PAL-0069)

- **Origem do problema:** o commit `815dac7609b3250147d27f360323ae5731ad8a0c` inseriu `publicacoes.pdf = "2026-11-24T02:42:38Z"` nos 12 PDFs seguros. O validador `server_lib/palestras.js` exige ISO UTC com exatamente três dígitos de milissegundos, como `2026-11-24T02:42:38.000Z`. O erro aparece na primeira palestra inválida em ordem de leitura, PAL-0069, mesmo que o usuário esteja editando PAL-0036.
- **Correção:** somente os 12 campos `publicacoes.pdf` introduzidos anteriormente passaram a `2026-11-24T02:42:38.000Z`, preservando o instante original. Nenhum outro dado, PDF, link, frontend, backend, Worker ou aplicativo foi alterado.
- **Validação:** todos os `53` timestamps de publicação do cadastro seguem o padrão exigido, sem datas inválidas; 79 registros comparados, somente os 12 campos alterados; Dashboard esperado: PDFs Total 19, Novos novembro 12.
- **Observação operacional:** a publicação manual de uma página aberta antes do commit ainda pode resultar em conflito 409. Se houver edições locais não publicadas, copiá-las antes de recarregar e aplicar novamente depois.

## 24/11/2026 — Reversão autorizada do deploy de material de apresentação

- **Solicitação:** restaurar imediatamente o comportamento e a aparência anteriores do gerenciamento de palestras, sem manter as alterações do commit `b48841f9ba3a73e9793da32aab0961701a3c1cf5`.
- **Rollback:** os arquivos `admin/palestras.html`, `admin/palestras.js`, `server_lib/palestras.js` e `data/palestras.json` foram restaurados **exatamente** ao conteúdo do commit anterior `de4e61f6022dc6f6e363ed1463f729c125a983d3`.
- **Efeito:** removidos o novo seletor “Material de apresentação”, a compactação das ajudas e os ajustes do formulário introduzidos no último deploy. As classificações adicionadas a PAL-0036 e PAL-0047 foram revertidas. Retornam os textos e os campos anteriores, inclusive as instruções de envio de MP3 e PDF.
- **Preservado:** 79 palestras, 19 PDFs, uploads, dashboard, alterações anteriores de dados e todas as funcionalidades fora desse commit.
- **Motivo:** o usuário considerou o resultado visual inadequado e solicitou restauração imediata; não realizar mudanças adicionais sem aprovação específica.

## 24/11/2026 — Compactação pontual do Gerenciamento de Palestras (autorizada)

- **Escopo autorizado:** resumir a uma linha cada os textos explicativos sob os títulos de upload MP3/R2 e PDF/GitHub, o texto abaixo dos botões Salvar/Descartar e a descrição do topo da página. Títulos dos uploads, limites de tamanho, seletores, botões, status e funcionalidade de envio automático permanecem intocados.
- **Campo removido apenas da interface:** `Nome do arquivo PPTX/PDF para processamento posterior`. O valor `apresentacaoOriginal` é preservado no salvamento de registros existentes, e a importação/exportação CSV (coluna `Apresentacao`) continua funcionando normalmente; não remover o campo do modelo de dados ou do servidor.
- **Rodapé:** substituído o texto técnico longo pelo rodapé do site público: `© 2026 Paz Que Ilumina — Divulgação da Doutrina Espírita`, com estilo discreto, linha superior e centralização. Nenhum outro elemento do site público foi modificado.
- **Fora do escopo e preservado:** as três orientações de Agenda, Locais e Data aproximada, estrutura dos blocos de upload, seção de PDFs, demais campos, filtros, CSV, dashboard, dados das palestras e backend. Não reintroduzir `Material de apresentação` neste deploy.
- **Arquivos:** `admin/palestras.html`, `admin/palestras.js`, `admin/palestras.css`, `CONTINUIDADE-PROJETO.md`.

## 24/11/2026 — Grafia do nome próprio Zé (preparado, sem deploy)

- Pedido: em todos os títulos do site e painel administrativo, exibir `A história do Zé`, com `Z` maiúsculo e acento.
- Causa: `js/titulos.js` converte os títulos em minúsculas e restaura nomes próprios por lista; `Zé` faltava na lista. O dado original de `data/palestras.json` já contém `A história do Zé`, portanto não é necessário alterar o cadastro.
- Correção preparada: adicionar `["zé", "Zé"]` ao normalizador global e renovar o parâmetro de versão do script em todas as 13 páginas HTML que o carregam (públicas e administrativas). Nenhuma alteração de layout ou de conteúdo das palestras.
- **Não publicado**: a alteração só deve entrar na branch `main` quando o usuário autorizar explicitamente o deploy. Até lá, não mover o ref `main` nem disparar o Cloudflare Pages.

## 24/11/2026 — Passagem para novo chat: estado confirmado e trabalho pendente

**IMPORTANTE:** Esta seção foi salva em um commit GitHub **não associado à branch main**. Não houve deploy, conforme pedido expresso do usuário. A documentação na `main` só será atualizada junto da próxima publicação autorizada.

### Estado publicado e confirmado
- Repositório: `pazqueilumina/site`; site `https://pazqueilumina.com.br`; Cloudflare Pages com deploy automático quando `main` muda.
- HEAD publicado da `main`: `859e9d097af35c2513c9ef3059440af66796e158` — Cloudflare Pages check `success`.
- Alterações desse último deploy: textos de ajuda MP3/R2 e PDF/GitHub resumidos sem mexer nos cabeçalhos; descrição superior do Gerenciamento de Palestras e ajuda sob Salvar/Descartar compactadas; campo visual “Nome do arquivo PPTX/PDF para processamento posterior” removido mantendo `apresentacaoOriginal` e coluna CSV `Apresentacao`; rodapé técnico trocado por `© 2026 Paz Que Ilumina — Divulgação da Doutrina Espírita`. Preservados cadastros e funcionalidades.
- Referência de acervo: 79 palestras, 79 vídeos, 79 áudios e 19 PDFs (confirmar contagens ao retomar). Os dados de `data/palestras.json` não foram alterados no último deploy.
- **Não reintroduzir** o seletor “Material de apresentação”: foi incluído indevidamente em deploy anterior e revertido a pedido do usuário. Não mexer em outras seções sem autorização.

### Única alteração de código pendente, ainda não publicada
- O usuário apontou que o nome próprio `Zé` aparecia como `zé` na lista do Acervo e pediu corrigir em todo o site, mas **aguardar autorização de deploy**.
- Diagnóstico: `data/palestras.json` já contém `A história do Zé`. O problema é `js/titulos.js`, que transforma títulos em minúsculas e recupera nomes próprios de uma lista; faltava `["zé", "Zé"]`.
- Correção preparada e testada: acrescentar `["zé", "Zé"]` em `js/titulos.js` e alterar o parâmetro de cache do script `titulos.js` nas **13 páginas HTML** que o carregam (públicas e administrativas).
- Commit de código preparado: `cfdc43324dbe6d78627c36a09d115afe082c884a` — contém a correção e documentação; **não está na main e não acionou Cloudflare**. O commit desta seção de passagem é descendente dele. Ao receber autorização futura, conferir que `main` ainda está no commit esperado, então publicar o commit preparado por fast-forward, conferir Cloudflare Pages `success` e conferir visualmente `A história do Zé`.
- **Não alterar diretamente** `data/palestras.json` para este problema: o título já está correto na origem.

### Regras críticas reafirmadas
1. Nenhuma alteração adicional, commit na `main`, deploy, rollback, atualização do programa Windows ou Worker de e-mails sem autorização explícita.
2. A branch de produção é `main`; não usar `teste-admin`. Não criar branch de testes por iniciativa própria.
3. Trabalhar estritamente no escopo aprovado; não remover textos, campos, indicadores, menus, registros, funções ou reordenar componentes por iniciativa própria.
4. Antes de publicar: verificar HEAD, validar mudanças e compatibilidade, depois confirmar check do Cloudflare. Distinguir **commit preparado** de **deploy concluído**.
5. Manter `CONTINUIDADE-PROJETO.md` atualizado a cada publicação autorizada e evitar alegar alterações não verificadas.
6. Usuário prefere respostas curtas, objetivas e em português, sem alterações surpresas. Problemas recentes ocorreram por mudanças visuais indevidas; privilegiar escopo mínimo e preservação.

### Prompt recomendado para iniciar o próximo chat

> Estou continuando o projeto Paz que Ilumina. Repositório GitHub: `pazqueilumina/site`, branch de produção `main`, site `https://pazqueilumina.com.br`. Leia o arquivo `CONTINUIDADE-PROJETO.md` do GitHub e confira o HEAD e o status do Cloudflare antes de qualquer ação. O último commit publicado com sucesso é `859e9d097af35c2513c9ef3059440af66796e158`. Há uma correção **preparada, mas não publicada**, para mostrar o nome próprio **Zé** com Z maiúsculo em todos os títulos; ela está no commit GitHub preparado, descendente de `cfdc43324dbe6d78627c36a09d115afe082c884a`, sem alteração na `main`. **Não faça deploy nem commit na main sem minha autorização expressa.** Preserve todos os dados, menus, funcionalidades e layouts existentes. Faça somente o que eu pedir, sem mudanças extras. Primeiro confirme o que está publicado e o que está pendente; depois aguarde minhas instruções.


---

# PROMPT CONSOLIDADO PARA INICIAR UM NOVO CHAT — 24/11/2026

**Este é o texto completo solicitado pelo usuário para reutilizar em chats futuros.** Ao retomar, ler a versão integral deste arquivo no commit indicado pelo usuário, além da versão publicada na `main`. Não tratar este registro como autorização de deploy.

## Continuidade do projeto Paz que Ilumina

Estamos continuando o desenvolvimento do projeto **Paz que Ilumina**, que envolve um site público, um painel administrativo e, separadamente, um programa Windows.

### 1. Informações do projeto

- **Repositório GitHub:** `pazqueilumina/site`
- **Branch de produção:** `main`
- **Site:** https://pazqueilumina.com.br
- **Painel de palestras:** https://pazqueilumina.com.br/admin/palestras.html
- **Hospedagem e deploy:** Cloudflare Pages
- **Documento principal:** `CONTINUIDADE-PROJETO.md`

### 2. Primeira tarefa obrigatória

Antes de propor ou executar qualquer alteração:

1. Acesse o GitHub e leia **integralmente** o arquivo `CONTINUIDADE-PROJETO.md` na branch `main`.
2. Leia também a atualização mais recente desse documento, disponível no commit `79619f255de1ee5e503a6814852650db47d1ae76`, que ainda não foi incorporado à `main`.
3. Confira o HEAD atual da branch `main`.
4. Consulte os arquivos relevantes para compreender o funcionamento do site e das funcionalidades envolvidas.
5. Identifique quais alterações estão publicadas e quais permanecem pendentes.
6. Confirme o estado do projeto antes de iniciar qualquer trabalho.

**Não execute alterações neste primeiro momento. Aguarde minhas instruções.**

### 3. Regras obrigatórias

- **Nunca retire, oculte, substitua ou elimine informações, indicadores, dados, menus, campos ou funcionalidades sem minha confirmação prévia.**
- Não reintroduza recursos que solicitei retirar.
- Não faça alterações adicionais por iniciativa própria, mesmo que pareçam melhorias.
- Não modifique código, faça commits, deploys, rollbacks ou gere versões sem minha autorização explícita.
- Trabalhe diretamente na branch `main`, nunca na antiga branch `teste-admin`.
- Antes de cada alteração autorizada, confira o estado atual do código e preserve um ponto de retorno.
- Após uma alteração autorizada, valide o código, confira o resultado do deploy no Cloudflare Pages e atualize o documento de continuidade.
- Não confunda commit no GitHub com deploy concluído: confirme efetivamente o resultado da publicação.
- Não altere o Worker de e-mails nem ative o envio semanal sem autorização específica.
- Preserve integralmente os cadastros, identificadores permanentes, arquivos e vínculos existentes.
- Não altere o programa Windows sem autorização específica. Ele é um projeto separado.
- Evite modificações extensas quando uma correção pontual resolver o problema.
- Responda em português, de maneira objetiva, identificando riscos e problemas reais.

**Regra fundamental: faça somente o que eu solicitar. Não aproveite uma alteração para modificar outras partes do sistema.**

### 4. Estado mais recente do projeto

#### Último deploy publicado

Na última verificação, o HEAD publicado na `main` era:

`859e9d097af35c2513c9ef3059440af66796e158`

O deploy correspondente no Cloudflare Pages foi confirmado como bem-sucedido.

Esse commit é posterior ao `973e0ba`, que implementou a segunda revisão da impressão do Relatório Administrativo.

**É obrigatório verificar novamente o HEAD antes de qualquer trabalho.**

#### Últimas alterações publicadas no Gerenciamento de Palestras

- Os textos explicativos de envio de MP3 ao Cloudflare R2 e PDF ao GitHub foram resumidos para ocupar uma linha.
- Os cabeçalhos das seções de envio permaneceram inalterados.
- O texto abaixo dos botões **Salvar na lista** e **Descartar alterações** foi resumido.
- A descrição abaixo de **Gerenciar palestras** foi reduzida.
- O campo **Nome do arquivo PPTX/PDF para processamento posterior** foi retirado da interface.
- A informação interna `apresentacaoOriginal` foi preservada, inclusive sua compatibilidade com a importação e exportação CSV.
- O rodapé técnico foi substituído pelo rodapé do site público.
- As demais funcionalidades, campos, dados e orientações foram preservados.

#### Correção preparada, mas ainda não publicada

Existe uma correção pendente para que o nome próprio **Zé** apareça sempre com Z maiúsculo, inclusive no título **A história do Zé**.

A causa foi identificada no arquivo `js/titulos.js`, responsável pela formatação dos títulos.

O cadastro original já possui a grafia correta. Portanto, não é necessário modificar `data/palestras.json`.

A correção foi preparada e testada:

- Inclusão de `["zé", "Zé"]` na lista de nomes próprios.
- Atualização da referência do script em 13 páginas HTML públicas e administrativas.
- Nenhuma alteração de layout ou dos dados das palestras.

**Commit preparado:** `79619f255de1ee5e503a6814852650db47d1ae76`

Esse commit contém também a documentação de continuidade atualizada. Ele **não foi incorporado à branch `main`** e não acionou o deploy.

**Aguarde minha autorização expressa antes de publicar essa correção.**

### 5. Acervo de palestras

Na última conferência, o sistema apresentava:

- 79 palestras cadastradas.
- 79 vídeos vinculados.
- 79 áudios MP3 vinculados.
- 19 PDFs vinculados.

Esses números são referências históricas e devem ser revalidados antes de qualquer intervenção.

O sistema permite:

- Gerenciar palestras e seus identificadores permanentes.
- Associar vídeos do YouTube.
- Enviar arquivos MP3 ao Cloudflare R2.
- Enviar PDFs ao GitHub.
- Vincular palestras aos eventos da Agenda e aos locais.
- Importar e exportar cadastros por CSV.
- Filtrar, pesquisar e ordenar o acervo.

O envio de MP3 e PDF é integrado ao botão **Salvar na lista**, com publicação automática quando há arquivos selecionados.

Não reintroduza botões separados de upload sem minha autorização.

O seletor **Material de apresentação**, introduzido anteriormente, foi revertido a meu pedido. Não deve retornar automaticamente.

### 6. Dashboard administrativo e relatórios

- Os menus **Dashboard** e **Gestão** são recolhíveis.
- **Gestão** fica acima de **Acervo**.
- Os filtros **Mensal** e **Ano inteiro** devem permanecer.
- O seletor **Outros períodos…** foi retirado a meu pedido e não deve voltar.
- O Dashboard possui indicadores de inscrições, palestras, vídeos, áudios, PDFs e monitoramento de e-mails.
- A área **Estatísticas** possui funcionalidades analíticas planejadas para evolução, incluindo análise de tendências e comparações.
- A integração com GoatCounter faz parte do acompanhamento de acessos e interações.
- O relatório administrativo teve sua impressão reformulada para **A4 retrato**, com layout mais compacto e reorganização de gráficos e indicadores.
- Ainda é necessário conferir a prévia de impressão com dados reais para verificar a quantidade de páginas e a qualidade final.
- Não altere indicadores, filtros ou cálculos sem investigar e confirmar sua finalidade.

### 7. Agenda, inscrições e e-mails

- Preserve o funcionamento da Agenda e das inscrições.
- O envio semanal de agendas permanece desativado.
- Não altere o Worker de e-mails, suas configurações, agendamentos ou automações sem autorização específica.
- Preserve o monitor de e-mails e seus indicadores.
- Não altere o banco de dados ou os critérios de confirmação sem solicitação.

### 8. Mapa e locais

A otimização estrutural do mapa foi adiada.

Não implemente mudanças no mapa por iniciativa própria. Preserve os locais cadastrados, os endereços, as bandeiras dos países e as funcionalidades existentes.

### 9. Programa Windows

O programa Windows **Paz que Ilumina v3.1** é um projeto separado do site.

Possui funcionalidades relacionadas a processamento de vídeos, conversão de áudio, MP3, PDFs e integração com os serviços utilizados pelo site.

Não gere executáveis, instaladores, pacotes ou novas versões sem minha autorização específica.

### 10. Documento de continuidade

O documento `CONTINUIDADE-PROJETO.md` é a referência principal para retomada do trabalho.

Consulte a versão publicada na `main` e a atualização complementar do commit:

`79619f255de1ee5e503a6814852650db47d1ae76`

**Link da atualização complementar:**

https://github.com/pazqueilumina/site/blob/79619f255de1ee5e503a6814852650db47d1ae76/CONTINUIDADE-PROJETO.md

Quando houver uma nova publicação autorizada, mantenha esse documento atualizado com as decisões, alterações, testes, commits e pendências.

### 11. Como devemos trabalhar

Quero um assistente que atue como colaborador técnico e conselheiro estratégico, não apenas como executor automático.

Antes de implementar, identifique riscos, inconsistências e consequências das mudanças. Não altere outras funcionalidades para resolver um problema localizado.

Quando eu pedir uma sugestão, apresente-a sem modificar o sistema.

Quando eu autorizar uma implementação, execute somente o escopo aprovado, valide cuidadosamente e informe o resultado real.

**Agora, leia os documentos e confira o estado do GitHub. Não execute nenhuma alteração. Confirme o que está publicado, o que está pendente e aguarde minha próxima solicitação.**


## 24/11/2026 — Classificação de material, compactação e rodapés (deploy autorizado)

- Autorização explícita para publicar as pendências, inclusive Zé, e as alterações abaixo. Ponto de retorno: `859e9d097af35c2513c9ef3059440af66796e158`.
- Material de apresentação e Série dividem a mesma linha; classificação independente de modalidade, valores `possui`, `nao-utiliza`, `nao-informado` (padrão para registros sem campo). O campo é opcional no backend. Nenhuma migração do catálogo.
- URL manual de PDF retirada da interface; valor interno preservado, CSV inalterado. Não utiliza apresentação oculta controles PDF sem apagar vínculos; upload bem-sucedido define possui. MP3 e fluxo automático Salvar na lista preservados.
- Retirado texto sob Nova palestra; três orientações resumidas mantendo links Agenda e Locais. Rodapés administrativos Agenda, Locais e Shorts substituídos pelo padrão público.
- A autorização atual substitui a proibição histórica de reintroduzir o seletor, somente no formato acima. Não alterar Worker, programa Windows ou outros dados. Conferência visual e teste autenticado de upload ainda necessários.


## 24/11/2026 — Compactação adicional e CSV atualizado (autorizado)
- Reduzidos espaços do título Nova palestra, orientação Agenda e blocos MP3/PDF; removidas somente as duas explicações de upload solicitadas. Espaço entre orientação de Locais e Data de referência ampliado.
- CSV integral e filtrado compartilham colunas ID,Titulo,Data,YouTube,Apresentacao,MaterialApresentacao,Serie,LinkPDF. Importação aceita colunas antigas e novas, valida classificação, série e URL; vazios preservam valores existentes. Mantidos os dois botões e aba de importação, sem autorização de remoção.
- Catálogo e uploads não modificados. Ponto de retorno: `009654f4eb58a4e1c9b17e18d352ae56057ba6eb`. Conferência visual e teste de importação autenticado pendentes.


## 24/11/2026 — Indicadores PDF, rodapés e acompanhamento de deploy
- Rodapé padrão acrescentado aos dashboards administrativo e palestrante e Inscritos, preservando controles Atualizar e informações existentes.
- Acervo: PDF ✓ disponível, ! pendente, — não utiliza, ? não informado; link existente tem precedência; descrição ao passar o mouse.
- API de palestras retorna SHA do commit e consulta autenticada do check Cloudflare Pages; painel acompanha a cada 5 segundos por até 5 minutos, atualiza dados sem recarregar a página nem perder seleção/filtros ou alterações não salvas. Falha e timeout informados sem reenviar arquivos. Fluxo de upload preservado.
- Ponto de retorno: `a938ac0847e3f7fc316733b66c6188b380aeed4b`. Catálogo preservado (79 palestras, 20 PDFs). Teste autenticado do monitor pendente.

- Correção autorizada: indicador PDF inline, sem margem própria, na mesma linha de Vídeo e MP3; cores preservadas. Causa: regra global `.evento-corpo span` aplicava display block. Nenhum outro ajuste visual ou de dados.

- Correção autorizada: retirar exclusivamente o negrito do indicador PDF, herdando o peso de Vídeo e MP3. Manter linha, cores e símbolos.

- 24/11/2026: autorizado mostrar PDF vinculado no bloco de envio, nome derivado da URL, link Visualizar e rótulo Substituir PDF; sem PDF, mensagem correspondente. Mantida ocultação quando não utiliza apresentação, sem apagar vínculos. Indicador PDF do Acervo herda exatamente a cor e tipografia dos demais indicadores; símbolos preservados. Placeholder alterado para “Selecione um Centro ou You Tube”, título intacto. Nenhuma alteração no catálogo, CSV ou upload. Conferência visual autenticada pendente.

- 24/11/2026: autorizado quinto cartão PDFs pendentes (somente possui apresentação sem PDF) e filtros PDF pendente, Não utiliza apresentação e Material não informado. Mantido Sem PDF abrangente. Os novos filtros correspondem aos símbolos !, — e ? do Acervo, com precedência do PDF existente; exportação filtrada usa a mesma função. Catálogo atual: 79 palestras, 20 PDFs, 0 pendentes, 1 não utiliza sem PDF e 58 não informadas sem PDF. Sem alterações de dados ou demais layouts. Ponto de retorno `193b3b077bb0879f27c1acd0aaf8826fd7ad84c6`. Conferência visual pendente.

- 24/11/2026: autorizado acrescentar dois cartões superiores “Não utiliza apresentação” e “Material não informado”, mantendo os cinco existentes e sete na mesma linha no desktop. Contagens seguem os filtros e símbolos do Acervo, com precedência de PDF existente. Validação no catálogo: 20 + 0 + 1 + 58 = 79. Nenhuma alteração em dados, filtros ou outras seções. Ponto de retorno `d4f09b2320fb4981982ab583826da7a66764a2bc`. Conferência visual pendente.

- 24/11/2026: autorizado quadro independente Situação do acervo de palestras abaixo de Inscrições da agenda, largura integral, sete métricas do catálogo completo (inclusive inativas, como Gerenciamento de Palestras). Resumo do acervo e demais quadros preservados. Pendências substitui alerta genérico sem PDF por material não informado e PDF pendente, somente se positivos, com links para filtros específicos; demais alertas intactos. Incluído quadro no relatório administrativo. Ponto de retorno `12257ceb68360701568fcc9ea755f62393462650`. Conferência visual e impressão autenticadas pendentes.

- 24/11/2026: autorizado botão ↓ PDF ao lado de ↓ CSV no Acervo, mesma classe visual e mesma função de seleção e valores CSV, relatório A4 paisagem com cabeçalho, filtros, pesquisa, ordenação, total e paginação CSS (dependente do navegador). Estatísticas passa a usar navegação agrupada e seletor de período no padrão administrativo, mantendo modo mensal/anual, limites e relatório. Sem alteração de dados. Sintaxe JS validada; teste visual e impressão autenticados pendentes. Retorno `a028a4d9f4c4f6ca855d1e1a67c2203885fdc68a`.

- 24/11/2026: autorizado normalizar títulos na origem data/palestras.json (70 alterados; demais propriedades e IDs preservados), usar função central na gravação manual e importação, corrigir nomes Chico/Jericó e limite Unicode de numerais (viúva). PDF e CSV sem coluna legada Apresentacao, importação antiga preservada; PDF com ID estreito, título mais largo, cabeçalho azul/dourado, linhas alternadas e botão manual de impressão, sem impressão automática. Sintaxe e invariância dos demais dados validadas. Ponto de retorno `4b665cd17500d2fbc600a14a6abe4f1457dc34bc`. Conferência visual pendente.

- 24/11/2026: autorizado relatório PDF do Acervo em A4 retrato, prévia mais estreita e redistribuição das sete colunas sem retirar informações. Título da janela define nome sugerido Paz que Ilumina - Acervo de Palestras - [filtro, quando diferente de Todas] - DD-MM-AAAA; mesma data da emissão. Impressão continua exclusivamente manual. Nome efetivo depende do navegador/driver PDF; conferência visual e salvamento no Windows pendentes. Sintaxe validada. Ponto de retorno `202618caa373b37ef392eb9787c6270271547c12`.

- 24/11/2026: autorizado padronizar cartões principais, rosca e Resumo do acervo do Dashboard Administrativo: Palestras (verde), Vídeos (Shorts) (roxo), Áudios (laranja), PDFs (dourado), E-mails (mantido). Palestras antes de Shorts; demais posições e contagens preservadas. Relatório administrativo herda os elementos. Sintaxe JS validada; conferência visual pendente. Retorno `4707442b4c66d8e828475d9f1ba81b8a36011c2b`.

- 24/11/2026: autorizado PDF em coral #E05260 nos cartões, rosca e resumo do Dashboard Administrativo; demais cores, ordem e contagens preservadas. Relatório do Acervo em retrato: coluna Série de 8% para 11%, sem quebra de palavras, compensada na coluna Título (30% para 27%); demais colunas e conteúdo intactos. Sintaxe JS validada; conferência visual pendente. Retorno `4d3b957ad5b90d1fd4f75ecdc355c86c95cf6ac7`.

- 24/11/2026: autorizado aplicar paleta do acervo aos Conteúdos recentes: Shorts roxo, áudio laranja, PDF coral e referência de apresentação verde; vídeos comuns mantêm azul, distintos de Shorts. Rótulo Slides (PDF) passa a PDF. Miniaturas, NOVO, datas, títulos, links e ordenação preservados. Sintaxe validada; conferência visual pendente. Retorno `0e60de5eb7e9f763bdb9d887d88ba1c04c63cd23`.

- 24/11/2026: autorizado exclusivamente separar automaticamente latitude e longitude ao colar o par do Google Maps em qualquer um dos dois campos de Locais. Precisão ajustada a até sete casas decimais, conforme validação existente; colagem individual preservada. Sem alteração de layout, dados ou outras funções. Sintaxe e casos de parsing validados; teste visual autenticado pendente. Retorno `1a58b6fe7acc2822b50efdec901135886ff1666e`.

- 24/11/2026: autorizadas duas correções em Locais: título de pendências compacto, contagem separada dos erros e zero em verde; distância manual com vírgula exclusivamente na interface, exemplo 12,4, conversão para ponto no armazenamento e exibição de valores antigos com vírgula. Preservados motivos por local e validação de 0,1 a 2000 km. Sintaxe e normalização testadas; validação visual autenticada pendente. Ponto de retorno `11c788866872973c85000584eb2357229e06cb02`.

- 24/11/2026: autorizado considerar coordenadas manuais salvas como confirmação do endereço pelo responsável, sem checkbox. Preservada origem OSM quando aplicável; mudanças de assinatura invalidam histórico e a nova gravação manual confirma o novo ponto. Cadastro existente do Consolador recebeu exclusivamente os dois marcadores de confirmação, sem alterar coordenadas ou endereço. Pendências exibidas sem caixa amarela, com separador discreto e motivos preservados. Ponto de retorno `66fbd0a8a948c939685564f25738aa4e228521d4`. Testes de sintaxe e regra de confirmação aprovados; validação visual pendente.

- 24/11/2026: autorizado reler cadastro via GET sem cache após PUT bem-sucedido, recalcular indicadores e preservar seleção; distinguir falha de releitura de falha de publicação. Normalizar confirmações manuais no envio. Aliança do Divino Pastor recebeu marcadores de confirmação (coordenadas e endereço preservados), pois fora publicada em aba antiga. Placeholders do formulário Locais em cinza mais claro e peso normal, sem alterar texto preenchido. Ponto de retorno `da447d8a76fb7f59cc0e0bdbd3367a65b3ff01e5`. Sintaxe validada; teste autenticado pendente.

- 24/11/2026: autorizado padrão global de placeholders de inputs e textareas, cinza #8995a0, peso normal, via css/placeholders.css nas 19 páginas públicas e administrativas, inclusive campos dinâmicos. Valores preenchidos preservados. Ponto de retorno `69c96bb5db8cbb9a634866de1ba5661ed4d9277d`. Validação visual pendente.

- 24/11/2026: autorizado iniciar grupos expansíveis da navegação Dashboard, Gestão e Acervo fechados nos três dashboards (Administrativo, Palestrante, Estatísticas), somente na largura móvel existente de até 760px. Indicadores e conteúdo permanecem visíveis; desktop mantém estado inicial anterior. Sintaxe validada; teste visual móvel pendente. Retorno `642fe600a254060ac1750da79cc1d919b9a6b5a6`.

- 24/11/2026: autorizado retirar as duas mensagens verdes redundantes de confirmação no formulário Locais, preservando confirmações internas, indicadores e avisos de pendência. Status de coordenadas oculto também quando nenhum local está selecionado. Retorno `068a50a077ee32519c5acb40524d2d268bf8fb2e`. Sintaxe validada; teste visual pendente.

- 26/11/2026: autorizado normalizar títulos em caixa alta na Agenda (salvar e CSV), Shorts e Acervo, preservando títulos mistos e siglas conhecidas. Função compartilhada em js/titulos.js; títulos existentes em caixa alta revisados na origem. Ponto de retorno `1d137793dd467f557cbaef1ffd822dc6783f0302`. Sintaxe e exemplo testados; teste visual pendente.

- 26/11/2026: autorizado cadastrar e publicar 24 eventos presenciais de 2027 no Consolador - Comunidade Espírita Cristã, às 20:00, título Tema a definir, vinculados ao local existente. Datas: 2027-01-04, 2027-01-26, 2027-02-10, 2027-02-27, 2027-03-10, 2027-03-29, 2027-04-14, 2027-04-26, 2027-05-08, 2027-05-25, 2027-06-07, 2027-06-23, 2027-07-05, 2027-07-20, 2027-08-16, 2027-08-25, 2027-09-08, 2027-09-25, 2027-10-04, 2027-10-19, 2027-11-16, 2027-11-27, 2027-12-06, 2027-12-18. Preservados todos os eventos anteriores; IDs únicos. Retorno `17fb5f5bfd07a1bdfc9970f2bd26147626a53118`.


## 26/11/2026 — Estudo semanal de O Livro dos Espíritos (planejamento aprovado; implementação e publicação ainda não autorizadas)

### Escopo e navegação
- Nome definitivo: **Estudo semanal**, no menu público entre Livro e Sobre, e título da página. Endereço previsto: /estudo-semanal.html, no domínio principal, sem subdomínio. Mesma identidade visual, cabeçalho e rodapé do site.
- Administração: Gestão → Estudos semanais. Gerenciar conteúdo, agrupamentos, calendário, rascunhos, agendados e publicados.
- Primeira versão funcional planejada, ainda não criada. Esta atualização autoriza somente documentação; não implementar, publicar a funcionalidade, alterar Worker ou configurar Cloudflare sem autorização específica.
- Durante testes, acesso exclusivo do responsável, inclusive opção de menu somente para ele após autenticação. Cloudflare Access com política específica; proteger página, dados, APIs e eventuais URLs alternativas (inclusive pages.dev). Ocultar menu não é segurança. Excluir da busca pública, sitemap/indexação e notificações enquanto privado. Verificar acesso anônimo e autenticado antes de disponibilizar; liberação pública somente após aprovação. Manter main, sem branch de teste. Controle administrativo de visibilidade é proposta, depende de integração segura com Access; não basta um botão cliente.

### Fonte e preparação do conteúdo
- Fonte escolhida: PDF o-livro-dos-espiritos-feb.pdf, Allan Kardec, tradução Guillon Ribeiro, edição FEB; começar na página 73 (questão 1), conforme referência discutida. Não usar a edição Sandra Keppler. Original e tradução histórica em domínio público no Brasil; verificar e distinguir contribuições editoriais modernas, sem presumir que todo o PDF esteja em domínio público.
- Preservar texto integral das perguntas, respostas, subquestões e comentários de Kardec, ordem, parágrafos, formatação relevante e referência de página; atribuir autor, tradutor e edição. Sem resumos substituindo o texto.
- Pipeline proposto: PDF de referência → Markdown revisável → JSON gerado automaticamente. Markdown como fonte de manutenção, JSON como derivado, sem edição paralela divergente. Separar Markdown por quatro partes; validar sequência 1–1019, duplicidades, lacunas, subquestões, comentários, hifenização, cabeçalhos/rodapés e fidelidade ao PDF. Conversão ainda não realizada. PDF2MD (MinerU ou Docling), OmniDoc e Dpdf foram sugeridos, sem teste nesta edição; começar pelo capítulo De Deus; preferir texto selecionável sem OCR quando possível. Não publicar automaticamente PDF integral ou notas editoriais.
- Estrutura ilustrativa: estudos/livro-dos-espiritos/markdown/{01-causas-primarias,02-mundo-dos-espiritos,03-leis-morais,04-esperancas-consolacoes}.md; questoes.json, estrutura.json, estudos-semanais.json. PDF fonte em armazenamento apropriado, não necessariamente público. Identificador estável por obra, parte, capítulo, questão e estudo (ex.: OLE-0001); questão contém número, parte, capítulo, tema, pergunta, resposta, subquestões, comentários e página. Agrupamentos referenciam IDs, sem duplicar texto. Estrutura extensível a outras obras.

### Organização e calendário
- Parte primeira — Das causas primárias (1–75, 4 capítulos); segunda — Do mundo espírita ou mundo dos Espíritos (76–613, 11 capítulos); terceira — Das leis morais (614–919, 12 capítulos); quarta — Das esperanças e consolações (920–1019, 2 capítulos).
- Estudos numerados, consecutivos, sem quantidade fixa de questões; respeitar divisões temáticas originais, manter pergunta/subperguntas/comentários juntos, dividir temas longos em partes quando necessário; leitura sugerida de 5–15 minutos. Conferir todos os agrupamentos antes de publicação.
- Primeiros agrupamentos: 001 Deus e o infinito (1–3); 002 Provas da existência de Deus (4–9); 003 Atributos da Divindade (10–13); 004 Panteísmo (14–16).
- Segunda-feira sugerida para publicação automática; início 04/01/2027 foi apenas exemplo, não data aprovada. Exemplos seguintes 11, 18 e 25/01/2027. Definir data oficial após testes, fuso horário e regra de virada. Sem deploy semanal.
- Página dinâmica única, estudo atual em destaque, endereços permanentes para estudos, navegação anterior/próximo (futuros indisponíveis ao público), histórico permanente, árvore expansível por parte/capítulo, pesquisa por número, palavra, assunto e capítulo, compartilhamento WhatsApp. Busca universal e estatísticas após liberação pública. Evitar expor dados de estudos futuros se a indisponibilidade precisar ser efetiva no servidor.

### Minha jornada de luz (aprovada)
- Leitura livre sem login obrigatório. localStorage inicialmente: marcar questão individual como lida/desmarcar, marcar estudo inteiro concluído, continuar de onde parou, progresso geral das 1.019 questões, por parte, capítulo e estudo. Calcular por IDs únicos efetivamente lidos, não pela maior questão alcançada.
- Imagem única de Jesus ganhando cor e luminosidade conforme percentual real de leitura, via CSS (preto e branco no início, totalmente colorida ao concluir); escolher imagem definitiva e direitos de uso durante testes. Indicadores pessoais e marcos simbólicos: Primeiros passos (primeiro estudo concluído), Centelha do conhecimento (100), Perseverança (250), Caminho de luz (500), Luz do conhecimento (750), Jornada concluída (1019). Nomes/limiares são proposta de detalhamento a validar.
- Sem ranking, competição, penalidade por ausência ou velocidade; progresso mede leitura, não evolução espiritual. Informar que armazenamento local não sincroniza dispositivos e pode ser perdido ao limpar dados. Futuro login opcional (Google/e-mail), armazenamento D1 ou equivalente e migração do progresso local para conta, com consentimento e sem duplicar registros.
- Certificado simbólico personalizado e notificações por e-mail sugeridos para versão posterior (1.1), não aprovados para implementação agora. Não alterar Worker.

### Reutilização em cursos futuros
- Base única de questões, organização dos estudos semanais independente da organização de cursos. Ambos devem seguir rigorosamente a ordem numérica original de 1 a 1019; não criar aulas temáticas fora de sequência. Agrupamentos podem ter tamanhos e limites diferentes (ex.: estudos 1–3 e 4–9, aula 1–9; estudos 10–13 e 14–16, aula 10–16).
- Futuro administrador define questão inicial/final de cada aula; validar lacunas, sobreposições e ordem. Permitir versões de curso com durações distintas. Correção na fonte reflete em todos os usos.
- Futuro curso poderá incluir login obrigatório, turmas, inscrições, videoaulas, explicações, materiais, exercícios, avaliações, acompanhamento e certificados conforme critérios acadêmicos. Não implementar infraestrutura de cursos agora.
- Separar progresso da obra (questões únicas lidas), dos estudos publicados e do curso (aulas/atividades/avaliações); leitura integral não equivale a conclusão acadêmica. Gamificação reutilizável.

### Primeira versão e validação
- Escopo planejado: extração e conferência da obra, agrupamentos, página responsiva, histórico/pesquisa/navegação, jornada de luz, admin, calendário automático, segurança privada e testes. Definições suficientes para iniciar após autorização; não confundir planejamento com release produzido.
- Antes de implementar, ler integralmente este documento, conferir HEAD e arquivos relevantes, preservar funcionalidades existentes. Testar integridade das 1019 questões, agrupamentos, datas, persistência/progresso, acessibilidade, desktop/mobile, permissões e regressões. Aguardar autorização separada para implementação e deploy privado; lançamento público somente após aprovação.
- Estado desta atualização: apenas registro documental. Nenhum arquivo funcional, configuração de infraestrutura ou conteúdo da obra criado/modificado.


### 26/11/2026 — Acesso privado e autorização de desenvolvimento

- E-mail exclusivo padrão para testes privados do projeto: `pazqueilumina@gmail.com`.
- Estudo semanal: desenvolvimento completo, commits na main e deploy privado autorizados. Liberação pública exige autorização expressa.
- Usar somente as 16 questões piloto; conversão integral e validação textual ficam para depois da implementação do site.
- Proteger página, dados, APIs e domínios alternativos antes de publicar; ocultar menu não constitui proteção.


### 26/11/2026 — Estudo semanal: decisão definitiva sobre avaliação e certificação

- O Estudo semanal e Minha jornada de luz não terão testes, provas, questionários avaliativos, notas ou certificação, inclusive certificados simbólicos de conclusão.
- Esta decisão substitui todas as sugestões anteriores de certificação para esta funcionalidade. Não implementar nem apresentar essas opções como melhorias futuras.
- A conclusão representa exclusivamente o progresso de leitura autodeclarado, com marcações individuais e por estudo, indicadores e marcos simbólicos, sem avaliação de conhecimento ou evolução espiritual.
- REGRA GERAL DEFINITIVA: a proibição de testes, provas, questionários avaliativos, notas, avaliações de conhecimento e certificação (inclusive simbólica) aplica-se a todo o projeto Paz que Ilumina, incluindo Estudo semanal, Minha jornada de luz e quaisquer cursos atuais ou futuros. Esta regra prevalece sobre todas as definições anteriores em contrário, inclusive as relativas à arquitetura de cursos. Indicadores de leitura e marcos simbólicos permanecem permitidos, sem caráter avaliativo ou certificador.


## Pendência — Minha jornada de luz: transformação visual de Jesus (27/11/2026)

Status: proposta em discussão, não implementar nem publicar sem aprovação. Nenhuma imagem definitiva escolhida.

- Na página de estudo, resumo lateral com recorte da mesma imagem de Jesus, progresso circular e acesso clicável ao dashboard pessoal Minha jornada de luz. No dashboard, imagem maior e possibilidade de apresentar também a árvore do conhecimento, sem sobrecarregar a leitura. Progresso local, sem login nesta fase.
- Usar uma única imagem, preservando rosto, expressão e composição; aplicar máscaras por região, luminosidade e saturação graduais dentro de cada etapa, em vez de saturação uniforme pouco perceptível. Não gerar centenas de imagens.

| Questões únicas lidas | Progresso aproximado | Transformação proposta |
|---:|---:|---|
| 0 | 0% | Inteiramente preto e branco |
| 1 | 0,1% | Primeiro ponto de luz |
| 16 | 1,6% | Rosto começa a ganhar luminosidade |
| 50 | 4,9% | Rosto começa a recuperar cores |
| 100 | 9,8% | Rosto completamente colorido |
| 250 | 24,5% | Vestes ganham cores |
| 500 | 49,1% | Paisagem começa a ganhar vida |
| 750 | 73,6% | Céu e vegetação coloridos |
| 1.000 | 98,1% | Imagem quase totalmente iluminada |
| 1.019 | 100% | Imagem completa, colorida e iluminada |

- Ao atingir um marco, transição suave de 2–3 segundos revelando a região correspondente. Dashboard com opção “Comparar com o início”. Considerar simulação interativa de 0 a 1.019 questões para validar visualmente as etapas antes da implementação. Mensagens propostas: O início da jornada; Os primeiros raios de luz; A luz começa a se revelar; Novas cores surgem; A imagem ganha vida; A paisagem se transforma; A plenitude das cores; Jornada concluída.
- A transformação representa exclusivamente avanço na leitura, jamais evolução espiritual. Sem pontos, ranking, competição, provas ou certificação. Etapas e imagem sujeitas à aprovação.
- Proposta relacionada em discussão: calendário semanal como orientação, sem bloquear leitura antecipada; distinguir estudo da semana de continuar de onde parei. Ambos alimentariam o mesmo progresso de questões únicas. Não tratar como alteração já aprovada.


## 27/11/2026 — Estudo semanal: estado vigente após rollback (prevalece sobre registros anteriores)

- Desenvolvimento e deploy privado autorizados; lançamento público não autorizado. Rota efetiva /estudo-semanal, implementada em functions/estudo-semanal/index.js, protegida por functions/estudo-semanal/_middleware.js e Cloudflare Access. Política de acesso com pazqueilumina@gmail.com e alexmalves352005@gmail.com; usuário confirmou desafio Access em janela anônima. Testes de domínio alternativo e e-mail não autorizado pendentes. Não alterar Worker.
- Piloto funcional com questões 1–16 da edição FEB, quatro estudos conforme agrupamentos acima. Texto provisório, com quebras de linha e revisão editorial pendentes; não converter o restante agora. Respostas dos Espíritos e comentários de Kardec recolhíveis separadamente, expandir/recolher todos, checkbox individual junto à questão e fonte abaixo. Lista redundante de checkboxes removida. Histórico preservado, sem mensagem vazia no primeiro estudo. Biblioteca com ícones de disponibilidade ilustrativos no piloto; quatro estudos acessíveis. Progresso local por questões únicas, retomar leitura, conclusão por estudo, marcos e barras. Planejamento privado é simulação local, não administração real nem publicação automática.
- Pomar do Conhecimento aprovado como recompensa visual imediata, sem pontos ou avaliação: quatro árvores, maçãs vermelhas (75), laranjas (538), ameixas roxas (306), peras amarelas (100), um fruto por questão única lida, total 1.019. Citação “Pelos seus frutos os conhecereis.” — Mateus 7:16. Contadores, percentuais e barras por parte e geral.
- Arte anterior img/pomar-do-conhecimento.png preservada. Arte limpa img/pomar-base.png enviada e publicada pelo usuário. Não voltar a recortar árvores, remover frutos por algoritmo de cores ou usar canvas para deformar a paisagem. Versão 8d9c57901134f83dac8078668a078b9fb3618fbd utiliza a arte limpa contínua, frutos SVG independentes e placas douradas. Usuário considerou uma base trabalhável, não versão estética final; apontou transição desconectada entre leitura e Pomar.
- Proposta de integração discutida: duas abas dentro do Estudo semanal (Estudos e Minha Jornada de Luz), não na Home; cabeçalho e rodapé permanentes, leitura e biblioteca com resumo lateral; dashboard com indicadores, imagem de Jesus, Pomar, progresso por parte, marcos e retorno à leitura. Protótipo visual interativo apresentado no chat. A implementação b403f020fffcc0bbf56d8ee1fc6054f5cc023894 não reproduziu fielmente o layout apresentado e foi rejeitada pelo usuário.
- **Rollback solicitado e executado:** commit 8525a49354b05392c37c9e572a66fd3571797094 restaura exclusivamente functions/estudo-semanal/index.js ao conteúdo exato de 8d9c57901134f83dac8078668a078b9fb3618fbd. Igualdade do blob confirmada: 8a2e9802b0b11ac76ce2b4fcf716e53d850f51c4. Deploy automático não confirmado independentemente. Não houve alteração no armazenamento local, imagens, middleware ou outros arquivos funcionais. Estado vigente: layout anterior, botão Ver meu Pomar do Conhecimento, Pomar separado; integração por abas revertida, não ativa. Não reintroduzir a implementação rejeitada.
- Regra de trabalho reforçada: protótipo visual aprovado é especificação visual, não mera referência conceitual. Reproduzir composição, proporções, hierarquia, cores e espaçamentos; não substituir componentes nem improvisar mudanças sem concordância. Validar visualmente o resultado renderizado antes do deploy, além da sintaxe e funcionamento. Se não houver capacidade de validação visual, informar antes de publicar. Não transferir ao usuário a responsabilidade de testar sucessivas tentativas. Registrar ponto de retorno exato antes de cada alteração; rollback restrito aos arquivos afetados, preservando alterações independentes e dados. Não retomar a integração rejeitada sem nova autorização.
- Pendências: imagem definitiva de Jesus e transformação regional, refinamento visual e integração do Pomar, calendário (leitura antecipada livre ainda proposta), administração real, integração segura do menu, URLs permanentes, revisão do piloto e conversão integral posterior. Proibição absoluta de avaliações, provas, notas e certificados em todo o projeto permanece vigente.

### Prompt para continuidade em novo chat

Estamos continuando o projeto Paz que Ilumina, repositório pazqueilumina/site, branch main. Leia CONTINUIDADE-PROJETO.md integralmente, especialmente o registro de 27/11/2026 após rollback, confira HEAD e arquivos relevantes. O layout vigente do Estudo semanal é o restaurado no commit 8525a49 (conteúdo de 8d9c579). Não reintroduza a integração por abas rejeitada. Não retire informações, não altere Worker, não faça deploy ou nova implementação sem autorização específica. Antes de qualquer mudança visual, preserve ponto de retorno, reproduza fielmente o exemplo aprovado e valide o resultado renderizado; se não puder validar visualmente, informe antes de publicar. Aguarde minha próxima instrução.


## 27/11/2026 — Gamificação de incentivo: mensagens aprovadas

Diretriz aprovada: incentivar sem classificar o leitor. Não atribuir níveis, títulos, rótulos de evolução, rankings ou penalidades por ausência. Preservar o Pomar do Conhecimento e o progresso individual.

Mensagens contextuais aprovadas (variar a redação em situações semelhantes):

| Situação | Mensagem |
|---|---|
| Primeira leitura | 🌱 Que bom ter você aqui! |
| Primeira questão lida | 🍎 Nasceu o seu primeiro fruto! |
| Estudo concluído | 🎉 Muito bem! Mais um estudo concluído! |
| Avanço durante a semana | 😊 Você está avançando. Continue assim! |
| Retorno após alguns dias | ☀️ Que bom ter você de volta! |
| Próximo de 100 questões | ✨ Você está quase lá! |
| 100 questões lidas | 🎉 Parabéns! Você já leu 100 questões! |
| Metade do livro | 🌳 Olha só quanto você já caminhou! |
| Livro concluído | 💛 Que jornada maravilhosa! |

Mensagens devem refletir eventos e progresso reais, sem inferir evolução espiritual. Para mensagens semanais e de retorno, será necessário registrar datas de leitura; inicialmente no navegador, enquanto não houver login. Evitar repetição excessiva. A substituição do quadro Marcos da jornada por Meu progresso e animações discretas permanecem propostas para implementação posterior. Este registro não autoriza alteração do código funcional ou deploy específico da gamificação.


## 27/11/2026 — Novo projeto: Plataforma de Cursos

- Ler obrigatoriamente [CONTINUIDADE-CURSOS.md](CONTINUIDADE-CURSOS.md) integralmente junto deste documento em todo novo chat. Subdomínio cursos.pazqueilumina.com.br aprovado conceitualmente; infraestrutura independente proposta, ainda não criada. Cadastro e login únicos, multicursos, múltiplas turmas, Minha jornada espírita e programa didático integral. As decisões recentes do arquivo de cursos prevalecem sobre propostas antigas conflitantes de cursos. O DOCX original continua fonte obrigatória; solicitar se indisponível. Nenhuma implementação autorizada.
- Atualizações recentes do site: seletor customizado de versões da Bíblia, commit 2e53582169a7fdd1af74c0d49461d82231d7bfc0; link Amazon do Livro atualizado para https://www.amazon.com.br/dp/6528000077/ no commit f47eb6ce20049fd3017cd38a3780c0e41549601f. Validação de sintaxe realizada; deploy e visual não confirmados independentemente.

### Prompt atualizado para novo chat

Estamos continuando o projeto Paz que Ilumina, repositório pazqueilumina/site, branch main. Leia integralmente CONTINUIDADE-PROJETO.md e CONTINUIDADE-CURSOS.md antes de responder ou propor alterações. Confira HEAD e arquivos relevantes. Para o programa didático, consulte também o DOCX original. Preserve as regras, dados e funcionalidades aprovadas. Não implemente, publique, altere Worker ou faça rollback sem autorização explícita. Aguarde minha próxima instrução.


## 28/11/2026 — Área Comunicação (deploy autorizado)

- Ponto de retorno: `4a89cb1202e30a374d6e40178135539acf444b5f`. Nova página administrativa protegida `/admin/comunicacao.html` e API `/api/admin/comunicacao`, navegação adicionada em Gestão nos dois dashboards e no cadastro de inscritos. Cadastro e indicadores existentes preservados.
- Seis tipos: agenda mensal, semanal, lembrete 24h, lembrete 1h, confirmação de inscrição e confirmação de cancelamento. Modelos e controles dependem do Worker atualizado; interface bloqueia alterações quando heartbeat ausente ou expirado. Boas-vindas preservadas e registradas como transacional auxiliar. Sem alteração de dados de cursos, acervo, agenda ou inscritos neste commit.
- Monitor com consumo Resend oficial via GET /usage (chave de acesso completo no Worker) e estimativa local explicitamente incompleta quando indisponível, histórico legado D1, alertas 70/90/100%, limites locais 100/dia e 3.000/mês, reserva 15/dia e 300/mês, simulador 0–1000, projeções de agendas e métricas Cloudflare Analytics opcionais (CF_ACCOUNT_ID e CF_ANALYTICS_TOKEN com leitura de conta). Cotas gratuitas de Cloudflare são diárias; totais mensais informativos.
- Worker independente deve ser atualizado manualmente com o arquivo `worker-pazqueilumina-comunicacao.mjs` entregue na conversa, preservando todos os bindings e variáveis existentes. Código inicializa tabelas `pqi_comm_*` não destrutivas e herda estados reais das variáveis atuais na primeira execução. Não colocar segredos no repositório. Não presumir publicação do Worker pelo deploy Pages. API Resend de uso requer acesso completo; opcionalmente vincular `RESEND_USAGE_API_KEY` separada. Confirmar heartbeat, consumo, modelos, fila de teste e status antes de alterar qualquer tipo de envio. Histórico local anterior não cobre confirmações e cancelamentos.
- Estado da publicação: commit Pages preparado para deploy automático; verificar separadamente status do provedor. Worker e operação autenticada não validados em produção nesta etapa.


## Pendência futura — gestão de capacidade e filas de e-mail (28/11/2026)

**ADIADA EXPRESSAMENTE PELO RESPONSÁVEL — não implementar agora.** Manter o plano gratuito do Resend e as proteções atuais. Reavaliar antes de atingir aproximadamente 75 inscritos ativos, ou antes se a projeção de consumo ou a plataforma de cursos indicar risco de esgotamento da cota diária. Referência atual: 100 destinatários/dia e 3.000/mês; reserva operacional existente de 15/dia e 300/mês para transacionais.

- Fila persistente de disparos com distribuição entre dias, respeitando cotas diárias e mensais, sem duplicidade e sem envio de agendas já vencidas.
- Prioridade para confirmações de inscrição e cancelamento e demais mensagens transacionais, acima de agendas em massa.
- Reprogramação automática de envios bloqueados por cota, quando ainda úteis; não descartar silenciosamente. Registrar situação, motivo e próxima tentativa.
- Alertas preventivos de capacidade com base em inscritos, próximos disparos, coincidência de agendas e reserva transacional; distinguir consumo real de estimativas.
- Limites e reservas configuráveis no painel, com validação e autorização, para eventual mudança de plano ou fornecedor; avaliar consumo compartilhado com cursos antes de integrar.
- Não contratar plano pago, modificar Worker, lógica de envios, banco ou telas por causa desta pendência sem nova autorização explícita. Esta atualização é exclusivamente documental.


## Pendência futura — integração do Brevo como segundo provedor de e-mails (28/11/2026)

**Planejada para implementação futura a pedido do responsável. Não implementar nem publicar agora.**

- Integrar o Brevo (https://www.brevo.com/pt/) via API REST ao Worker de comunicação, mantendo o Resend. Referência discutida: plano gratuito Brevo de 300 destinatários/dia (aproximadamente 9.000 em 30 dias, sem acumular créditos diários), contra 100/dia e 3.000/mês no Resend. Revalidar condições comerciais, limites, regras antispam e disponibilidade da API antes da implementação.
- Distribuição proposta: Brevo para agendas mensal e semanal; Resend para confirmações de inscrição/cancelamento, boas-vindas, lembretes e testes administrativos. Capacidade combinada teórica de 400/dia e aproximadamente 12.000 em 30 dias; não tratar cotas como intercambiáveis nem garantir esse volume sem verificar as restrições de cada conta.
- Criar abstração de provedores com roteamento configurável por tipo de e-mail, reutilizando modelos HTML, banco D1, consentimentos, descadastro e painel Comunicação. Preservar estados de ativação, remetente e identidade visual. Verificar autenticação do domínio e DNS (SPF, DKIM e DMARC) sem prejudicar o Resend.
- Exibir consumo diário/mensal, saldo, limites, alertas, histórico e situação por provedor, distinguindo métricas oficiais de estimativas; integrar com a pendência de filas, prioridades e reservas transacionais. Evitar disparos duplicados, inclusive em falhas de resposta ou troca de provedor. Preservar supressões, descadastros e tratamento de rejeições.
- Testar inicialmente com destinatários autorizados e sem ativar disparos em massa; avaliar eventual compartilhamento de capacidade com cursos. Guardar chaves exclusivamente como segredos no Cloudflare. Qualquer troca automática de provedor deve respeitar consentimentos, cotas, idempotência e políticas de ambos os serviços.
- Nenhuma contratação, criação de conta, alteração no Worker, DNS, banco, código ou configuração está autorizada por este registro. Manter o Resend atual até autorização específica.


## 28/11/2026 — Correção dos períodos reais de prévia e teste de Comunicação

- Usuário recebeu teste administrativo semanal com datas fixas de janeiro de 2027 e autorizou corrigir. Causa comprovada no Worker publicado: `commDemo` usava evento ilustrativo fixo e `commRefresh` só preenchia os modelos na inicialização.
- Arquivo integral corrigido entregue na conversa: `worker-pazqueilumina-comunicacao-agendas-corrigidas.txt` (2.443 linhas). Substitui somente o código do Worker independente; manter bindings, segredos, D1 e estados existentes em `pqi_comm_settings`. Guardar o código anterior para rollback. Não há deploy automático do Worker pelo GitHub.
- Prévia e testes administrativos consultam agenda e locais publicados e usam os mesmos seletores, renderizadores e fuso America/Sao_Paulo dos envios regulares. Período é o do próximo horário programado: domingo 9h para segunda a domingo subsequentes; dia 1 às 9h para o respectivo mês. Sem retroceder ou saltar para um período com eventos. No exemplo de 28/11/2026: semana 30/11–06/12, mês dezembro/2026. Lembretes usam o próximo evento elegível, sem exemplo fixo de janeiro.
- Prévia é recalculada a cada cron; atualização D1 somente se HTML/assunto mudar. Sem eventos: prévia/teste explícito com zero eventos; envio regular continua sendo ignorado. Falha de consulta: prévia indisponível e teste falha sem enviar conteúdo desatualizado. Tokens reais não aparecem em prévias/testes. Mantida versão do protocolo 1, com `previewRevision:2` no estado D1.
- Corrigida precedência: quando agenda mensal/semanal estiver ativa, a rotina regular tem preferência sobre os antigos sinalizadores `TEST_MONTHLY_NOW` e `TEST_WEEKLY_NOW`. Os testes legados, quando inativos os envios regulares, também usam o próximo período real. Recomenda-se manter os três sinalizadores de testes antigos em false e usar exclusivamente o painel para testes administrativos. Não mudar estados de ativação automaticamente.
- Validação: `node --check` e testes simulados com SQLite, Resend e fontes Agenda/Locais simulados passaram: virada de mês/semana, 9h BRT, filtro de eventos, renovação do modelo antigo, correspondência entre prévia e teste, período vazio, falha de consulta sem envio. Não houve disparo real durante testes locais. Worker corrigido ainda requer deploy manual pelo usuário e verificação de um teste em produção. Não confundir validação de código com entrega real.


## 28/11/2026 — Alinhamento dos indicadores de e-mail (autorizado)

- Ajuste visual aprovado: indicadores Encontros, Presenciais e On-line alinhados à esquerda em cada coluna nos modelos mensal e semanal, com recuo de 16 px após as divisórias. Alteração restrita a seis linhas dos templates do Worker. Datas dinâmicas, configurações, agendamentos, lógica de envio e demais elementos preservados.
- Código integral entregue na conversa: `worker-pazqueilumina-comunicacao-indicadores-esquerda.txt` (2.443 linhas), derivado da versão de agendas corrigidas já publicada pelo responsável. Deploy do Worker independente deve ser efetuado manualmente no Cloudflare; não alterar variáveis/bindings. Após o cron, os modelos serão atualizados no painel Comunicação.
- Validação local: sintaxe aprovada, testes simulados anteriores de períodos, filtros, prévias e envios mantidos, e alinhamento dos três indicadores verificado no HTML gerado de ambos os modelos. Nenhum e-mail real enviado. Publicação do ajuste visual ainda não confirmada.


## 29/11/2026 — Agenda: duplicidade, troca de centro e YouTube (autorizado)

- Ponto de retorno `b7ff0cf7bff36108f1053583e909906fb413085c`. Alterações na interface administrativa e API da agenda. Duplicidade por data, horário e identidade do local, independentemente do título, bloqueada em cadastro/edição, CSV e publicação no servidor. Registros em conflito são sinalizados, nunca excluídos automaticamente. Edição do próprio evento não conta como duplicidade. Local identificado por ID ou nome normalizado, incluindo registros antigos com sufixo (YouTube).
- Campo Centro ou local passa a ser seletor explícito para permitir troca na edição. Opção fixa YouTube no fim, sem cadastrar em Locais, sem localId ou endereço físico. Link específico existente preservado; aviso para revisão quando trocar de centro. Eventos antigos mantidos; endereço próprio e metadados preservados ao editar sem trocar centro. Links não inventados. CSV aceita YouTube.
- 61 eventos existentes validados e preservados; nenhum dado de agenda ou locais alterado neste commit. Site público e Worker já reconhecem YouTube pelo nome como on-line; não alterar Worker. Testes de sintaxe e validação simulada de conflito, horários diferentes e opção virtual aprovados; teste visual/autenticado e deploy ainda a confirmar.


## 29/11/2026 — Correção visual do seletor da Agenda (autorizada)

- Ponto de retorno `06b1321031a60487aa3abec12fbc334fe6e470dd`. Aplicado ao seletor `#local` da Agenda o mesmo padrão dos inputs (largura integral, altura de 43px, margem superior de 8px, bordas arredondadas, foco acessível e seta nativa). CSS restrito ao formulário da Agenda, inclusive em telas estreitas; cache-busting atualizado.
- Sem alterações no JavaScript, API, dados, opção YouTube, validação de conflitos ou Worker. Validação visual em produção ainda pendente.


## 29/11/2026 — Busca ampliada e separação de anos na Agenda (autorizada)

- Ponto de retorno `f1388527f51eace3880f4b7ca1d2ef76c9912233`. Mantido um único campo de busca, sem novos filtros de mês/ano. Busca por título, local, endereço, data DD/MM ou DD/MM/AAAA, mês por nome/abreviação, MM/AAAA, mês e ano, ano e data ISO; insensível a acentos e caixa. Filtro Todos/Próximos/Realizados e ordenação existentes preservados.
- Separador visual discreto com o ano no início de cada grupo, inclusive em ordem inversa e resultados filtrados. CSS restrito à Agenda, cache-busting atualizado. Nenhuma mudança em dados, Worker, importação ou regras de validação.
- Sintaxe e 17 casos de busca testados; conferência visual e deploy Cloudflare ainda não confirmados independentemente.


## Regra permanente — revisão do português brasileiro (29/11/2026)

- Exigência expressa do responsável: todo o site Paz que Ilumina, inclusive área administrativa, e-mails, assuntos, prévias, avisos, formulários, relatórios e textos gerados dinamicamente, deve utilizar português brasileiro correto, com revisão de ortografia, acentuação, concordância, pontuação e capitalização antes de cada publicação. Aplicar também a novos textos e modelos. Preservar grafia de nomes próprios, citações e identidade editorial; não alterar conteúdos históricos em massa sem autorização.
- Meses e dias da semana são escritos com inicial minúscula em frases e títulos corridos, exceto no início de frase ou quando a composição gráfica exige caixa alta integral. Exemplos corretos: “Programação de dezembro de 2026 | Paz que Ilumina” e “Nossa agenda de dezembro”. O cabeçalho gráfico “DEZEMBRO” pode permanecer em caixa alta. Verificar especialmente a capitalização dinâmica nos modelos de e-mail mensal e semanal.
- Pendência de correção autorizável em lote: ajustar as duas ocorrências de “Dezembro” identificadas pelo responsável na prévia mensal (assunto e título interno), revisar os demais modelos para a mesma regra. Não publicar código nem alterar o Worker por causa deste registro sem autorização específica. Este commit é exclusivamente documental.


## 29/11/2026 — Instagram, proteção de Locais e revisão editorial de e-mails (autorizado)

- Instagram incluído após YouTube como opção virtual fixa, sem cadastro físico; validação de conflitos distingue as duas plataformas. CSV também aceita Instagram.
- Exclusão de Local vinculado à Agenda bloqueada no painel e na API, incluindo eventos passados e vínculos antigos por nome. Consulta indisponível impede exclusão. Não foram excluídos registros.
- Convenção editorial permanente: Centro Espírita, Centros Espíritas, Centro e Centros com inicial maiúscula quando se referirem às instituições espíritas. Trata-se de identidade editorial, não regra geral de gramática.
- Worker independente revisado no arquivo `worker-pazqueilumina-comunicacao-revisao.txt`: horários 20h, 19h30min, 9h, 8h15min; meses em minúsculas em frases e assuntos, cabeçalho em caixa alta preservado; nome da instituição on-line clicável quando existe link HTTPS do evento; não inventar links. Aplicado aos modelos mensal/semanal e lembretes. Deploy manual necessário, sem mudar variáveis ou bindings. Sintaxe verificada; entrega real e visual ainda pendentes.
- Ponto de retorno site `63a3d1299a6fef04c5329e8155672fd9d1aed37d`; sem alterações nos dados de Agenda, Locais, cursos ou configurações de envio. Confirmação Cloudflare Pages pendente.


## 29/11/2026 — Padronização de títulos, horários e links dos e-mails (autorizado)

- Agenda administrativa passa a exibir títulos pela função existente `formatarTituloSite`, em estilo de frase, preservando nomes próprios e sem regravar títulos históricos. Exemplos: “Programa pelos caminhos de Jesus”, “O caminho da vida”. Horários exibidos como 20h e 19h30min. Busca, edição, CSV, dados e separadores de ano preservados.
- Worker atualizado entregue em `worker-pazqueilumina-comunicacao-titulos-links.txt` (2.466 linhas). Modelos mensal e semanal deixam de repetir Transmissão, (online) e Assistir on-line quando o nome da plataforma já está presente; mantêm nome clicável com link válido e etiqueta ON-LINE. Instituições distintas da plataforma continuam identificadas. Lembretes eliminam link redundante para evento on-line e linha de plataforma duplicada; versão texto acompanha. Títulos nos e-mails seguem estilo de frase e nomes próprios. Sem alteração de agendamento, destinatários, configurações ou cotas.
- Ponto de retorno site `2b672cdd3a24a98c351a3a7fbb185b7f43425e3a`. Sintaxe do JS e quatro exemplos de títulos verificados; Worker passou na verificação de sintaxe. Deploy manual do Worker e conferência autenticada pendentes. Não confundir commit do site com deploy Cloudflare.


## 29/11/2026 — Padrão editorial definitivo dos títulos (autorizado)

- Prevalece sobre a regra anterior de estilo de frase: Title Case adaptado ao português para títulos de palestras e eventos, com palavras principais em maiúscula inicial, artigos/preposições/conjunções em minúscula salvo início de título ou trecho, nomes próprios, siglas, numerais romanos, hífens internos e grafias YouTube/Instagram preservados. Meses e dias da semana em minúsculas, salvo início. Exemplos aprovados: “Programa pelos Caminhos de Jesus”, “O Cristo que Precisamos Descobrir”, “O Caminho da Vida”, “Live de Natal”, “A Noite em que o Céu Tocou a Terra: O Nascimento de Jesus”. Não confundir com texto corrido.
- Função central `formatarTituloSite` atualizada no site, agenda, acervo e dashboards que a utilizam; corrigidas exibições diretas de títulos na agenda do dashboard, seletor de evento do acervo e busca global. Dados originais não regravados. Shorts preservados como títulos de vídeos independentes. Cache-busting nas páginas alcançadas.
- Worker independente `worker-pazqueilumina-title-case.txt` (2.472 linhas), mesma função, revisão de prévia 4. Mantidos links clicáveis, remoção de textos redundantes, horários e agendamentos. Testes locais de geração de mensal, semanal e lembretes, atualização D1 simulada e ausência de textos redundantes aprovados; não houve envio real. Deploy manual do Worker necessário. Ponto de retorno site `56d3d6ae600a3f2a91d84e01ea9c4f28dcb9a29c`. Confirmação de Cloudflare Pages e verificação autenticada ainda pendentes.


## 29/11/2026 — Complemento definitivo do Title Case: meses (autorizado)

- A decisão mais recente do responsável prevalece sobre a regra anterior: nomes de meses com inicial maiúscula em títulos, cabeçalhos e assuntos (Title Case), e minúscula em texto corrido e datas narrativas. Exemplos: “Nossa Agenda de Dezembro”, “Programação de Dezembro de 2026”, “Encontro em Novembro”; texto corrido: “30 de novembro a 6 de dezembro de 2026”. Cabeçalho gráfico em caixa alta preservado.
- Função central do site ajustada e quatro exemplos verificados. Worker integral `worker-pazqueilumina-title-case-final.txt` (2.472 linhas), revisão de prévia 5, substitui a versão Title Case anterior que o responsável informou ainda não ter publicado. Sintaxe, geração simulada dos quatro modelos, datas, links, indicadores, atualização D1 e bloqueio em falha de consulta aprovados. Nenhum envio real ou alteração de configuração. Deploy manual do Worker ainda necessário. Ponto de retorno do site `7103223b2f2d41706d5c8ebe29510c24b2de4880`.


## 29/11/2026 — Comunicação: menu, cabeçalho e rastreabilidade de prévias

- Cabeçalho Comunicação padronizado pela página Inscritos; menu horizontal completo nas seis páginas de gestão e menu lateral de ambos dashboards e Estatísticas: Agenda, Inscritos, Locais, Palestras, Shorts, Comunicação. Relatórios mantém fluxo de impressão próprio. Mesma largura e margens; sem remoção de funcionalidades.
- API retorna revisão e metadados por modelo, painel exibe geração e disponibilidade. Atualizar consulta imediatamente e acompanha a regeneração automática pelo próximo cron (5 minutos), sem solicitar envio ou teste; limite de espera 6min30s, consulta a cada 15s. Não há execução imediata do Worker por requisição administrativa. Worker revisão 6 grava os seis modelos e metadados em uma transação D1, registra revisão e horário nos logs; preserva calendário, cotas e fluxos. Simulação SQLite e testes dos quatro modelos aprovados. Worker integral `worker-pazqueilumina-revisao-6.txt`, deploy manual necessário. A causa em produção da prévia anterior permanece não confirmada. Ponto de retorno site `4f9133f175fe70ba97fbbbdfb7ef317b86bb0548`.


## 29/11/2026 — Testes administrativos em lote (autorizado)

- Comunicação permite seleção dos seis modelos e envio em lote para um endereço confirmado, preservando testes individuais. Limite existente de seis testes por hora e máximo de seis pendentes, aplicado atomicamente em uma instrução SQL. Histórico individual preservado; sem alterações nos disparos reais. Worker `worker-pazqueilumina-testes-lote.txt` processa até seis itens sequencialmente por cron, mantendo reivindicação condicional, reserva transacional e proteção de cotas por envio; bloqueios de cota registrados como bloqueados. Deploy manual do Worker necessário. Ponto de retorno `2a4333abaa6e54f4c9a650d69d6c4c6c86e31293`. Sintaxe JS verificada; validação em produção pendente.


## 29/11/2026 — Refinamento visual dos testes em lote (autorizado)

- Modal Comunicação segue identidade administrativa: largura máxima 640px, cantos arredondados, fundo escurecido, título Georgia, botões existentes e campo de e-mail estilizado; opções em duas colunas no desktop e uma no celular. Selecionar/desmarcar todos, contador dinâmico, botão principal desativado sem seleção e fechamento por X ou Cancelar. Cache-busting CSS/JS. Nenhuma alteração na API, fila, Worker, cotas ou agendamentos. Sintaxe JS e vínculos dos controles verificados; inspeção visual em produção pendente. Ponto de retorno `076845894a5f326576450bcf8d365ac96ee7b725`.


## 29/11/2026 — Comunicação: refinamento dos cartões (autorizado)

- Horários do painel formatados centralmente em Brasília: 0h50min, 9h, 8h15min, 19h30min e 20h; datas preservadas. Aplica-se também ao histórico e indicadores que utilizam `when`.
- Metadados dos modelos em fonte 10px, cinza discreto, sem negrito. Botão “Ver modelo” sem “/ teste”, preservando o envio de teste dentro da prévia. Ações em duas colunas alinhadas, com altura de cartões uniforme na mesma linha. Descrição da agenda semanal passa a “inscritos ativos”, sem modificar o filtro interno `weekly_opt_in`, consentimento ou destinatários.
- Cache-busting JS/CSS; sete testes do formatador e sintaxe aprovados. Conferência visual em produção pendente. Nenhuma alteração no Worker, D1, API, cotas ou agendamentos. Ponto de retorno `fcd5304a701e2758a54665ae43d62454784f82a7`.


## 29/11/2026 — Resend: credencial exclusiva de consulta e diagnóstico

- Logs de produção mostraram HTTP 401 `restricted_api_key` em GET /usage usando a chave Sending access. Worker anterior fazia fallback para RESEND_API_KEY se RESEND_USAGE_API_KEY ausente. Novo arquivo integral `worker-pazqueilumina-resend-cotas.txt` (2.490 linhas) elimina fallback, rejeita chave igual à de envio e grava diagnóstico sem credenciais; mantém última cota válida e proteções locais. API e painel exibem motivo e horário da última falha. Seis testes simulados (sucesso, ausência, igualdade, 401, resposta inválida, falha de rede) e sintaxe aprovados. Deploy manual do Worker e verificação real pendentes. Não altera modelos, envios, cotas ou agendamentos. Ponto de retorno site `3af4241bd586f9d2f873eb282978b465a3632ac6`.


## 29/11/2026 — Dashboard Palestrante: Agenda e Acervo (autorizado)

- Agenda passada (realização presumida) é fonte da contagem nos meses cobertos; meses sem Agenda preservam histórico do Acervo. Não soma registros avulsos do Acervo aos meses cobertos. Indicador distingue palestras, programas e lives pelo início do título. Tempo, média e temas do Acervo ativo, sem imputar duração a eventos sem vínculo. Vínculo explícito eventoId prioritário; inferência somente título normalizado, dia e Centro id idênticos e correspondência única bilateral. Histórico, gráficos, comparativos e destaques ajustados; mapa e calendário preservados. Novembro verificado no GitHub: 11 atividades (8 palestras, 2 programas, 1 live), 5 registros de Acervo. Divergências sem vínculo automático. Testes de sintaxe, dados reais e cenário sintético aprovados. Nenhum cadastro regravado, nenhum Worker alterado. Ponto de retorno `087a2f5af8b3504f35b44dab4d152e14e5f84f2e`. Validação visual em produção pendente.


## 29/11/2026 — Integridade Agenda ↔ Acervo (autorizado)

- Lista Palestras oculta PAL técnico, mantém indicadores Vídeo/MP3/PDF, acrescenta data aproximada e status de vínculo (verde/laranja/vermelho), filtros e links no quadro Pendências existente. IDs preservados internamente. Agenda passada sem acervo ativo recebe filtro próprio. Fluxo novo prioriza evento publicado, preenche título em novo registro, sincroniza data e Centro no salvamento, bloqueia duplicação de vínculo ativo; permite legado sem vínculo. Botão de criação retroativa abre Agenda com título e data somente se não aproximada; exige confirmação/publicação manual, não inventa horário. Não grava registros automaticamente, não altera mapa, Worker ou cálculo de Palestrante nesta etapa. Pendências de data histórica permanecem para regularização. Sintaxe e seis verificações de status/vínculo aprovadas. Ponto de retorno `b98b4b8c4ccd62366181671bff13c142a4aebc23`. Validação visual pendente.


## 29/11/2026 — Atalhos de pendências, monitor de e-mails e próximos eventos (autorizado)

- Pendências abrem filtros específicos de MP3, vídeo, material, PDF, vínculo, data, eventos sem acervo e locais sem coordenadas/erros. Filtros de palestras ativas correspondem aos indicadores; alteração manual do filtro remove essa restrição. Locais usa o histórico de verificação do navegador. Corrigido singular/plural de MP3/vídeo.
- Monitor anual separa envios reais e testes, consulta pqi_comm_attempts e histórico legado anterior a installedAt, incluindo boas-vindas, com mesma classificação do painel Comunicação. Mantém monitor de cron, falhas e link Comunicação. Contagem de tentativas aceitas pelo Resend, não entregas confirmadas; histórico antigo pode ser incompleto. Sem alteração de Worker/D1.
- Próximos eventos: três, horário brasileiro 20h/19h30min, exclui compromissos já iniciados, link filtra mês/ano do primeiro evento na Agenda. Sintaxe JS verificada; conferência de consultas D1 e renderização em produção pendente. Ponto de retorno `284c2cd19ec365edc6140c77e9b7bf0042eab69b`.


## 29/11/2026 — Pendências a partir do dia seguinte e presença administrativa (autorizado)

- Materiais (vídeo, MP3, PDF pendente, material não informado) só geram pendência a partir do dia posterior à data efetiva do evento, em Brasília. Data da Agenda prevalece; registros históricos sem vínculo usam data cadastrada, inclusive aproximada. Vínculo inválido ou Agenda indisponível não gera pendência de material até conferência; pendências cadastrais preservadas. Filtros abertos pelo Dashboard aplicam o mesmo critério; filtros manuais e indicadores gerais do Acervo preservados. Eventos sem acervo também usam dia de Brasília.
- Presença no cabeçalho das seis páginas de gestão, não nos Dashboards. API protegida por Access, identidade validada pelo middleware, D1 EMAIL_DB, uma linha por e-mail, último local ativo, pulso a cada 30s em aba visível, expiração em 2min. E-mails visíveis somente aos administradores autorizados. Sem alterações no Worker; tabela própria criada na primeira consulta. Não é monitor de visitantes públicos ou de edição concorrente. Cinco testes de datas/fuso e sintaxe aprovados; D1 e presença real pendentes de validação em produção. Ponto de retorno `864532e62a51a73fc4e7331b4247e938e54535c4`.


## 29/11/2026 — Ocultar ID permanente no formulário de Palestras (autorizado)

- Campo técnico PAL mantido como input hidden, com mesmo id DOM `pid`, preservando geração, edição, importação, publicação e referências existentes. Removida apenas a exposição visual no cadastro e edição. Nenhum dado ou Worker alterado. Ponto de retorno `917949d12f1214aa3552243b037bc0adce79d4c4`.


## 29/11/2026 — Sugestões de vínculo Agenda ↔ Acervo (autorizado)

- Compara título normalizado (exato ou prefixo significativo), data e Centro; ordena por confiança, sinaliza diferenças, exclui eventos já vinculados a outra palestra ativa. Mesmo dia isoladamente nunca autoriza sugestão. Título/dia/Centro coincidentes com data não aproximada indicam alta confiança, ainda exigem confirmação. Nenhuma associação automática. Lista Palestras e Pendências distinguem possível correspondência (azul) de sem correspondência (laranja), preservam filtros e vínculos confirmados/inválidos. Editor apresenta sugestões com data, local e justificativas; seleção explícita usa fluxo existente de salvar/publicar. Dados reais verificados: {"semAgenda":74,"possivelAgenda":5,"comAgenda":1}. Pendência inversa continua exigindo vínculo confirmado. Sem regravar Acervo/Agenda nem alterar Worker. Sintaxe e quatro cenários sintéticos aprovados; interface em produção pendente. Ponto de retorno `a0e130ac2f078a5149303b634eed86dd0959edf8`.


## 29/11/2026 — Modalidade das apresentações e regularização de vínculos (autorizado)

- Situação na Agenda: Vinculada à Agenda, Produção exclusiva on-line (YouTube, Instagram, Outra ou não informada), Sem vínculo identificado. Exclusivas não geram pendência de vínculo, nem sugestões; data da apresentação obrigatória em novos cadastros/edições/importações novas, admitindo data aproximada. Registros antigos sem data preservados até edição. PAL-0079 O Cristo Consolador identificado pelo usuário como produção exclusiva YouTube, data existente mantida. Nenhuma outra classificação gravada automaticamente.
- Todos os sete indicadores do Acervo são clicáveis e aplicam filtros. Dashboard Palestrante: Modalidade das Apresentações acima de Um ano de palestras, azul presencial/lilás on-line, percentuais, barra e não classificados; clique filtra histórico. Produções exclusivas entram na contagem inclusive em mês coberto pela Agenda, excluídas de correspondência automática. Modalidade inferida de local registrado, nunca da existência de vídeo. Mantida consolidação histórica anterior para demais registros sem vínculo. Worker inalterado. Validação de sintaxe, cadastro, classificação e consolidação executadas. Interface e deploy Cloudflare ainda não confirmados. Rollback `287d6d675c201ce3dd72a7a772737f96da3aa3f2`.


## 29/11/2026 — Refinamento visual do Acervo e Shorts (autorizado)

- Acervo: sete indicadores clicáveis preservados; rótulos com altura mínima uniforme e números alinhados pela base, inclusive quando os títulos quebram linha.
- Vídeos/Shorts: cinco cartões por linha em desktop, responsividade 4/3/2 preservada, cartões compactos, círculos de 76–106px (44% da largura), títulos serifados centralizados de 13px/peso 500 (12,5px no celular), rodapé centralizado apenas Assistir com divisor discreto. Etiqueta Short mantida nas buscas fora da página de Vídeos. Títulos e miniaturas originais preservados; sem alteração de dados, navegação, rastreamento ou Worker. Títulos não convertidos automaticamente para evitar alterar grafias existentes. Sintaxe JS validada; conferência visual em produção pendente. Rollback `6164f01c22a8187435c090f9799dabeef7066614`.


## 29/11/2026 — Shorts sem borda nas miniaturas (autorizado)

- Retirados exclusivamente o aro branco e o contorno externo azul-claro das miniaturas circulares na página Vídeos. Sombras, diâmetro, recorte, tipografia e grade mantidos. Sem alterações no Worker ou nos dados. Ponto de retorno `26da06fa40f8869b0fe019ea6982d8c6ccf2dfca`.


## 29/11/2026 — Página Sobre com duas biografias (autorizado)

- Alexandre (Palestrante e Escritor) à esquerda: texto original de DADOS.sobre e links preservados integralmente; retrato original mantido. André Lico (Idealizador do Projeto) à direita: texto final aprovado, sem editor; retrato aprovado enviado pelo usuário em img/andre-lico.jpg e verificado no GitHub. Último parágrafo destacado em Playfair Display itálico azul-marinho. Cartões equivalentes em desktop e empilhados em telas menores; fotos com proporção 4:5. Nenhuma alteração em outros conteúdos ou Worker. Sintaxe JS verificada, produção pendente. Rollback `49f0cc85e854ab378d87233690529ae8dc824538`.


## 29/11/2026 — Refinamentos na página Sobre (autorizado)

- Nome Alexandre Alves completo; link do Consolador reutilizado da biografia original também na biografia de André Lico; parágrafos justificados nos dois cartões, preservando frase final centralizada em itálico. Fotos, textos restantes e layout preservados. Worker inalterado. Ponto de retorno `bdb2c7320767f52af0b37ff1f3c9bbb198a51f86`.


## 29/11/2026 — Renovação de sessão no Acervo (implementação autorizada; publicação pendente)

- Erro simultâneo Failed to fetch em MP3/R2 e PDF/GitHub identificado pelo usuário como sessão expirada do Cloudflare Access. Aviso dedicado no Acervo, renovação em nova aba protegida e verificação explícita por API protegida pelo middleware existente. Preserva formulário e seleções na aba original; verifica sessão antes do envio e diferencia falha de comunicação de redirecionamento/autorização. Sem reenvio automático, sem alterações no Access global, Worker, cadastros ou cursos. Conferência no navegador e deploy pendentes. Base de retorno `604fd6655fe132c0589a41b47b495045403bd6ca`.


## 30/11/2026 — Links de Instagram na Agenda (implementação autorizada; publicação pendente)

- Live de Natal (evt-0024): link explícito já consta no cadastro atual; renderização pública usa link explícito prioritário e fallback já conhecido para Instagram do Consolador, tanto em Home quanto Agenda. Sem inventar perfil para outros eventos. Cache-busting de app.js e dados.js nas duas páginas; hipótese de versão antiga em cache/produção não confirmada. Dados da Agenda intactos. Renovação de sessão preparada anteriormente integrada sobre o HEAD mais recente, sem sobrescrever cadastros. Validação real em navegador pendente. Ponto de retorno `23e517a66f07d1cf4758639bacc54cd4fdd4f4c9`.

- Publicação autorizada em 30/11/2026. Novo ponto de retorno imediatamente anterior ao deploy: `156ffbb4f207ae2317fd96403f51ea51e3ebdbd8`; atualização concorrente do cadastro de palestras preservada. Confirmação Cloudflare a consultar após avanço da main.


## 30/11/2026 — Salvar e publicar em uma etapa no Acervo (deploy autorizado)

- Removido botão global Publicar alterações; Salvar publica cadastro individual com ou sem anexos, preservando validações, sessão e monitor de deploy. Em falhas, alterações ficam na lista/formulário para nova tentativa em Salvar; anexos já confirmados não são reenviados. CSV/URLs continuam com prévia e revisão explícita; botão Confirmar importação na aba de importação, revisões ficam locais até confirmação; uploads aguardam conclusão do lote. Sem alterações no acervo de dados, APIs, Worker, site público ou cursos. Ponto de retorno `29ff2953ffee9f4111cfdeda5999dd62865613cf`. Validação real de navegador/Cloudflare pendente.


## 30/11/2026 — Melhorias futuras solicitadas (NÃO implementar sem autorização)

- **Cabeçalho administrativo:** posicionar o indicador de usuários ativos no extremo direito, preservando posição do menu, lista de usuários ao clicar e responsividade em desktop/celular.
- **Identificação do PDF vinculado no Acervo:** corrigir a exibição de “view” quando o endereço termina em /view (por exemplo, Google Drive). Proposta: mostrar o ID da palestra como referência visual padronizada (ex.: PAL-0081.pdf), sem sugerir que esse seja necessariamente o nome físico do arquivo, sem alterar o endereço original, vínculo ou arquivo, mantendo a ação Visualizar. Conferir os diferentes tipos de links antes de implementar.
- **Internacionalização das palestras:** estudar inglês como primeiro idioma adicional, com projeto-piloto de uma palestra. Avaliar legendas e dublagem automática do YouTube (elegibilidade e acesso ao canal a confirmar), tradução de slides/PDFs e posteriormente MP3 em inglês. Revisar terminologia espírita e qualidade das traduções; preservar material original. Proposta de arquitetura multilíngue por palestra, com títulos e mídias por idioma, mantendo o ID PAL existente, sem duplicar registros; prever expansão futura para espanhol e francês. Definir experiência no site e no cadastro administrativo, permissões e fluxo de revisão antes de implementar. Não confundir com a plataforma de cursos.

Registro de planejamento solicitado pelo responsável; nenhuma dessas melhorias está autorizada para implementação ou deploy neste momento.


## 30/11/2026 — Presença à direita e identificação excepcional de PDF (deploy autorizado)

- Indicador de usuários ativos alinhado à direita nas seis páginas administrativas que já possuem presença; menu, contador, lista e pulso preservados. Em telas largas, aproveita espaço fora da largura central; em telas menores mantém fluxo flexível e lista alinhada à direita. Validação visual real pendente.
- PDF vinculado: somente links do Google Drive no formato /file/d/.../view recebem o ID da palestra como referência visual (PAL-0031.pdf no único registro com esse formato encontrado). Outros arquivos mantêm o nome real derivado do endereço, como PAL-0019.pdf. URL, link Visualizar e dados intactos. Sintaxe JS e cinco cenários simulados de nome aprovados. Internacionalização continua apenas planejada. Ponto de retorno `32a46e7725712dc8c3e1efe39a1d67eb6e823bc6`; confirmação Cloudflare pendente.

- Ponto de retorno atualizado antes da publicação: `953c3606de0857bf034556a7a8ab2451558e9712`. Alterações concorrentes do cadastro preservadas.


## 30/11/2026 — Canonicalização do acesso administrativo (deploy autorizado)

- Confirmado pelo responsável: /admin sem barra devolvia JSON de acesso restrito, enquanto /admin/ apresentava autenticação normalmente. Middleware administrativo redireciona exclusivamente GET/HEAD de /admin para /admin/ com HTTP 307, preservando parâmetros e sem cache. Destino e demais rotas continuam sujeitos à validação original de JWT; nenhuma alteração no Access global, APIs, Worker ou cursos. Sintaxe e cinco cenários simulados aprovados; validação em produção pendente. Ponto de retorno `90d388fcacc71d5a1c1ddf18588ea1a52944e38e`.


## 30/11/2026 — Modal para evento retroativo no Acervo (implementação autorizada)

- Elimina dependência circular entre salvar palestra e criar evento. Dialog nativo responsivo sobre o formulário, com título/data/centro atuais, horário obrigatório, aviso de data aproximada, cancelar e criar. Usa GET recente e PUT da API existente da Agenda, com SHA e validações de servidor (inclusive duplicidade); ID estável durante tentativas na janela. Sem limpar formulário ou arquivos. Após sucesso, seleciona evento e fecha modal; Salvar confirma vínculo no Acervo. Não há transação atômica entre Agenda e Acervo, evento já publicado permanece se usuário descartar palestra. Nenhuma alteração no Access ou cursos. Sintaxe JS validada; teste real de navegador pendente. Ponto de retorno `1a99a252f6dc813181a47c0785f87a326984f8fb`.


## 30/11/2026 — Salvar diretamente nas demais abas (implementação solicitada)

- Agenda, Locais e Shorts: botão global Publicar alterações removido. Salvar individual, exclusões confirmadas, ativação e ordem dos Shorts passam a gravar diretamente nas APIs existentes. CSV da Agenda exige prévia e confirmação; coordenadas verificadas em Locais exigem confirmação explícita. Ação Tentar novamente aparece na situação quando há alterações pendentes; dados mantidos em falha, bloqueio de edição durante envio e validação de SHA continuam. Demais abas não possuíam botão global; Acervo permanece como está. Sem alteração de dados, segurança, APIs ou cursos. Sintaxe JS e presença/ausência de elementos verificadas; testes de navegador e Cloudflare pendentes. Ponto de retorno `d089e90b6bcd256a32b5a62ce88d0ddbd22dc464`.


## 30/11/2026 — Aparência do botão de evento retroativo (deploy autorizado)

- Botão Criar evento retroativo na Agenda no Acervo passa de discreto para principal (azul-escuro com texto branco), com ícone de calendário e adição. Preserva posição, dimensões do padrão de botão, ID, evento de clique, modal e validações. Alteração exclusivamente visual; nenhum cadastro alterado. Ponto de retorno `ce89612985f30ad2c70b8b43e139a9833c01afe9`. Conferência visual em produção pendente.


## 30/11/2026 — Migração de arquivos externos (deploy autorizado)

- Nova ferramenta permanente em Acervo > Migrar arquivos, seleção individual/lote, simulação, resultados por arquivo e retry. Origem inicial Internet Archive: exclusivamente um original MP3/PDF por item, metadados de tamanho e SHA-1 obrigatórios. Transferência servidor a servidor, R2 multipart 16 MiB até 300 MiB; PDF até 20 MiB no GitHub com SHA Git confirmado. Nomes incluem ID PAL e hash de origem para evitar colisões com envios manuais. Não substitui destinos divergentes, mantém originais, relê cadastro e usa SHA para impedir perda concorrente; preserva datas de publicação. PDFs dependem do deploy Pages. Middleware de autenticação existente, origem restrita, sem URLs arbitrárias. Google Drive não implementado nesta etapa. Teste real de um MP3 e um PDF ainda pendente; nenhuma migração executada. Ponto de retorno `cdde4c4d0a7e97208df2d265014bbfb9c8870799`.


## 30/11/2026 — Migração em partes, progresso, histórico e menu (deploy autorizado)

- Após HTTP 524, transferência substituída por Range de 8 MiB, com partes temporárias R2 e retomada pelo manifesto de origem. Download com timeout por requisição; percentual/bytes/velocidade por parte confirmada, pausa cooperativa. Reutiliza áudio final já verificado da versão anterior. Finalização SHA-1 integral e gravação do vínculo com CAS; histórico permanente no campo migracoes do cadastro, preserva publicação; fila separada de falhas e histórico recolhido com CSV. Menu Gestão imediatamente após Comunicação, atalho do Acervo mantido. Originais preservados. Finalização R2/GitHub ainda pode sofrer timeout, testes reais pendentes. Sem alteração dos cadastros nesta implantação. Base de retorno `91d97b174b2ef93367a7eecb1b0686fa52f6a0a6`.

- Verificação complementar: edição de palestra preserva campos anteriores (`...old`). Percentual de bytes chega a 100% durante a conferência, mas conclusão só entra no histórico após gravação. SHA divergente descarta somente partes temporárias; limpeza em lote após sucesso. Não foi possível consultar diretamente o R2 para confirmar se a tentativa 524 criou arquivo: a etapa inicial confere e reutiliza destino com metadados correspondentes.


## 30/11/2026 — Ajustes de interface da migração (deploy autorizado)

- Centralização de seleção e ordem nas filas e de ordem no histórico; alinhamento da ajuda de falhas; Exportar CSV à direita do título do histórico aberto, com adaptação móvel. Coluna Tamanho após Palestra nas filas, consulta automática sequencial de metadados reais do Internet Archive (ação tamanho somente leitura), cache local de 24h por origem/tipo; falhas exibem Indisponível. Barra superior completa na própria migração e link após Comunicação nas seis páginas de gestão; menus laterais de Estatísticas e Palestrante também sincronizados. Dashboard lateral já atualizado. Mantidos histórico, arquivos, vínculos e mecanismo de transferência. Base de retorno `b7ac17b35a7c9aaf2543e3c62a180c8caaa38e2c`. Testes de sintaxe e referências de IDs; validação visual/produção pendente.


## 30/11/2026 — Diagnóstico de falha na publicação das Functions

- Etapa 1 autorizada: preservar ajustes visuais e menus; restaurar exclusivamente a Function migracao.js do commit c8d3635 (deploy confirmado bem-sucedido). Consulta automática de tamanho temporariamente suspensa; tamanho permanece disponível na simulação/migração e no cache. Nenhum cadastro ou histórico alterado. Etapa 2 somente após confirmação de sucesso no Cloudflare. Base de retorno `127bc29a271f838aab904813bae1179ca8011587`.


## 30/11/2026 — Segunda etapa do diagnóstico de deploy

- Confirmado sucesso do Cloudflare no commit b3cfcdc. Reativada isoladamente a consulta automática dos tamanhos com ação tamanho somente leitura e cache local; cache-busting do JavaScript atualizado. Sem alterações de cadastro, histórico ou transferência. Base de retorno `b3cfcdcef43c9882c10af685696b47acfed50b3a`. Resultado da nova implantação a verificar.


## 30/11/2026 — Encerramento da migração do Internet Archive

- Auditoria do cadastro oficial (81 palestras): nenhum vínculo ativo de áudio/PDF com archive.org; 36 migrações automáticas registradas e 2 regularizações manuais (PAL-0064 MP3 no R2, PAL-0077 PDF no GitHub). Fila de migração fica vazia ao atualizar a lista. Histórico de origem preservado.
- Sincronizadas 38 URLs legadas de js/dados.js (35 áudios e 3 PDFs) e 35 rótulos de plataforma com o cadastro oficial, cruzando o ID do YouTube; nenhum outro campo alterado. Sem referências ao domínio archive.org em js/dados.js após a alteração. Sintaxe e escopo validados. Commit preparado para autorização de deploy; ponto de retorno `99926b8f32eb4aaed6d6b6427f4f3513ed527e17`.


## 01/12/2026 — Autoria redundante nos cartões públicos (deploy autorizado)

- Retirada exclusivamente a exibição do nome do autor e do ícone de pessoa na apresentação em destaque da Home e nos itens da página Áudios, em desktop e celular. Autoria interna, busca, cabeçalho, imagens, livro e biografias preservados. Cache de app.js atualizado nas duas páginas afetadas. Sintaxe JS e escopo verificados; conferência visual em produção pendente. Ponto de retorno `0b23b2c17c290cf0eae16733d34edbfa52f77c48`.


## 03/12/2026 — Normalização de títulos parcialmente em caixa alta nos Shorts (deploy autorizado)

- O cadastro de Shorts mantinha em maiúsculas trechos de títulos em caixa mista, pois a função compartilhada normalizava apenas textos integralmente em caixa alta. Correção restrita ao cadastro de Shorts: normalizar trechos em caixa alta, mantendo grafia mista revisada, nomes próprios, siglas/UFs reconhecidas e capitalização no início de frase. Preservado o comportamento existente para títulos totalmente em caixa alta.
- Corrigido exclusivamente o título de SHO-0022 para “Ei, você que está aí do outro lado. Já abraçou alguém hoje?”. Os 22 registros, IDs, vídeos, datas de publicação, ordem e estados foram preservados; nenhuma outra informação alterada. Cache-busting de admin/shorts.js atualizado. Sem alterações em Agenda, Acervo, Worker, programa Windows ou cursos neste deploy.
- Sete casos de normalização e comparação integral do cadastro aprovados; conferência visual em produção pendente. Ponto de retorno `554ff5a5cb3ceced21ca2ad19c98567d1673ed98`.


## 06/12/2026 — Ordenação cronológica do acervo público (deploy autorizado)

- Apresentações, Áudios e Slides (PDF) devem listar pela data efetiva da palestra, da mais recente para a mais antiga, independentemente da ordem de cadastro ou inclusão dos arquivos. Apresentações já utilizava ordenarPorDataDesc; Áudios e Slides passaram a utilizar a mesma função antes dos filtros. Busca global e Home já utilizavam a ordenação por data e foram preservadas. Shorts permanecem com ordenação manual.
- Cache-busting de app.js atualizado exclusivamente nos três HTML envolvidos. Nenhum registro, layout, filtro, link, Worker, configuração do Cloudflare, programa Windows ou plataforma de cursos alterado.
- Validação: sintaxe JavaScript aprovada; ordenação simulada com o cadastro real (81 apresentações, 81 áudios, 22 PDFs, todas as datas válidas), incluindo PAL-0080 (02/12) e PAL-0081 (28/11) no topo das três listas, preservando a quantidade de itens. Conferência em produção pendente.
- Ponto de retorno: `aadfbba77b16d424b9064d10bf186763910f8a71`.


## 08/12/2026 — Consolidação para o chat Site e Programa XII

Este registro atualiza o estado vigente e prevalece sobre informações históricas conflitantes. Não autoriza novas implementações, publicações, compilações ou rollbacks.

### Site institucional

- Correção dos Shorts: commit `39f28d88e3492538c97c767a8f18ff578635f4a4`; o primeiro deploy falhou na inicialização do build do Cloudflare Pages. A atualização posterior do cadastro (SHO-0023), commit `aadfbba77b16d424b9064d10bf186763910f8a71`, foi publicada com sucesso no deployment `2131397a-3eaf-4bfb-b5db-f02383fba102`. Conferida a página pública /videos com SHO-0022 corretamente em caixa de frase (“Ei, você que está aí do outro lado. Já abraçou alguém hoje?”) e o novo Short. Não reintroduzir caixa alta indevida nem modificar a ordenação manual dos Shorts.
- Ordenação do acervo: commit `34aba4b6825219d81e7687670b7d487fdfec4af7`. Em 07/12, o painel Cloudflare Pages mostrou a implantação correspondente (prefixo f7e8a3e2) com URL e a produção posterior no commit `d72448273839533987f9ef7de977a67cff94f566`. A correção está incorporada às versões posteriores. Apresentações, Áudios e Slides: data efetiva da palestra em ordem decrescente, não a data de cadastro ou upload. Manter filtros, busca, vínculos e autoria interna. A conferência visual específica das três listas em produção não foi registrada como concluída.
- ID PAL identifica o registro da palestra no acervo; PDF/apresentação podem compartilhar o mesmo identificador-base, distinguindo-se pela extensão e tipo do material. O vínculo com a Agenda é feito pelo evento; não confundir os identificadores nem renumerar registros existentes.
- HEAD antes desta consolidação: `b46ed1bdf4ae6e7be1cd550264d26c6cab202be2`. Desde a correção cronológica, houve quatro commits de cadastro pelo painel (agenda, locais, agenda, palestras), com mudanças somente em data/locais.json, data/palestras.json e js/dados.js. Preservar essas atualizações, não restaurar cadastros antigos. Confirmar HEAD novamente ao iniciar outro chat; status do deploy desse HEAD não verificado aqui.

### Programa Windows — v3.2 gerada em 03/12/2026

- Geração autorizada explicitamente pelo responsável; v3.2 substitui a referência histórica v3.1 como última versão gerada, sem presumir instalação efetiva. Base e ponto de retorno: PazQueIlumina_v3.1_codigo_fonte_acervo_atualizado_20261123.zip. Programa separado do repositório do site.
- Após conversão PowerPoint para PDF, arquivos maiores que 20.000.000 bytes passam por até dez perfis progressivos Ghostscript, sempre a partir do PDF temporário original, visando 19.000.000 bytes. Preservar os arquivos de até 20.000.000 bytes; aceitar até esse limite se a margem de segurança não for atingida. Se ainda exceder o limite, informar erro por item e continuar o lote, sem sobrescrever o original. Exibir tamanho antes/depois e progresso das tentativas.
- Mantidos seleção múltipla, arrastar/soltar, dois modos de PDF, fila/cancelamento, proteção contra sobrescrita, MP3, publicação e atualização do acervo, configuração e DPAPI. Ghostscript detectado no Windows, com instalação pela aba Ferramentas (WinGet); PowerPoint continua necessário para conversão PPT/PPTX.
- Testes Go em Linux aprovados, inclusive PDF real de 80 páginas (27.028.582 para 18.770.742 bytes em quatro tentativas, mesmas dimensões e páginas), amostragem visual aprovada e compilação cruzada Windows amd64 concluída. Execução nativa com PowerPoint, WinGet e interface Windows ainda a confirmar. Não presumir que houve teste/instalação Windows nem nova publicação do site.
- Pacotes gerados: PazQueIlumina_Windows_v3.2.zip (SHA-256 1bbd3f977b010063ec804ceb6b990c3b113613fb8a0caf4e602aa2bdc665686b) e PazQueIlumina_v3.2_codigo_fonte.zip (SHA-256 37590a9e28bbf2a68a0230e9bef813bb979cd31e0e5203788cbf7e07b9aa2dbf). O código-fonte contém CONTINUIDADE-PROGRAMA.md. Localizar os pacotes entregues nesta conversa antes de qualquer trabalho futuro. Não compilar, gerar ou publicar nova versão sem autorização expressa.

### Comunicação — Mailtrap e separação das infraestruturas (verificação 07/12/2026)

- Worker institucional independente `pazqueilumina-lembretes`, gerenciado diretamente pelo painel Cloudflare e não atualizado automaticamente pelo GitHub/Pages. Em produção, versão ativa 2c403c38, adicionada pelo responsável no painel.
- Confirmado diretamente em Settings > Runtime variables and secrets: `WEEKLY_MAILTRAP_FROM` cadastrada como Variable; `WEEKLY_MAILTRAP_API_KEY` cadastrada exclusivamente como Secret. Os valores não são registrados aqui. Nenhum código, variável, secret, binding, cron, estado de envio, D1, Cloudflare Access ou configuração foi modificado durante a verificação. Nenhum deploy foi realizado pelo assistente.
- O repositório institucional auditado não contém wrangler.toml/wrangler.jsonc nem código-fonte desse Worker. O editor Cloudflare exibia somente worker.js. Não inventar configuração Wrangler nem adicionar arquivo à raiz do site. Se no futuro houver adoção autorizada do Wrangler para o Worker, preservar o conjunto atual de variáveis usando keep_vars=true e nunca inserir o valor da chave API em arquivo, GitHub ou chat. Conferir todos os bindings e configurações reais antes de qualquer migração.
- Cadastro das variáveis não comprova que o Worker institucional já envia via Mailtrap. Integração e testes reais institucionais não foram realizados nesta etapa e dependem de autorização. Manter o funcionamento vigente (Resend) e não alterar tipos de envio, agendamentos ou cotas por pressuposição.
- Foi entregue mensagem para o chat de cursos esclarecendo a situação dessas duas variáveis. A plataforma de cursos/Bíblia tem repositório, infraestrutura, documentação e chats próprios; não modificar nenhum desses projetos a partir deste chat. Não interpretar pedidos relacionados a cursos como autorização de mudança institucional; avisar o responsável quando uma demanda estiver fora do escopo.

### Continuidade

- Escopo exclusivo: site público Paz que Ilumina, administração/palestrante, Agenda/Locais, Acervo, Shorts, dashboards, relatórios, inscritos, Comunicação e Worker institucional, programa Windows, manutenção da funcionalidade Estudo Semanal existente (sem desenvolvimento da plataforma de cursos ou módulo Bíblia).
- Trabalhar diretamente na main, com autorização expressa para alterações/commits/publicação; preservar funcionalidades e pontos de retorno, validar aparência em desktop/celular e funcionamento, verificar Cloudflare separadamente do GitHub, atualizar documentação. Não alterar configurações globais de Cloudflare Access. Avisar antes de qualquer trabalho fora do escopo.
- Esta consolidação é exclusivamente documental; usar o prefixo de commit [CF-Pages-Skip] para omitir o build do Pages. Não realizar deploy do Worker ou nova compilação Windows.

## 08/12/2026 — Contingência Mailtrap para Agenda Semanal (deploy do site autorizado)

- Resend permanece principal; Mailtrap é contingência exclusivamente para Agenda Semanal, incluindo seu teste administrativo. A contingência ocorre quando a reserva/cota local bloqueia antes do envio ou quando Resend confirma HTTP 429 por cota diária/mensal. Não alternar provedor após timeout ou resposta incerta. Demais tipos continuam no Resend.
- Código candidato do Worker independente preparado a partir da cópia de 29/11, compatível em tamanho e referências com versão ativa 2c403c38 observada anteriormente. Preservar essa versão como referência de retorno e verificar a versão ativa antes de publicar. Duas tabelas aditivas pqi_weekly_transport e pqi_mailtrap_attempts, criadas pelo candidato quando necessário; nenhuma migração executada manualmente. Limite Mailtrap local conservador de 40 tentativas/dia UTC, não cota oficial ou compartilhada. Não revelar chaves.
- Painel Comunicação e APIs de histórico/monitor adaptados para distinguir provedor e consumo Mailtrap; toleram ausência das tabelas novas e Worker antigo. Ponto de retorno GitHub: 5dbf876db48b0d187f56ed52bbc4f6ced244702e. Doze testes simulados SQLite/fetch e sintaxe aprovados. Pacote candidato entregue: PazQueIlumina-Mailtrap-preparado.zip.
- Responsável autorizou deploy, mas proibiu disparos reais de teste agora. Não alterar estados de envio, cron ou infraestrutura de cursos. Deploy do site e publicação do Worker são independentes. **Este commit somente publica suporte do painel; publicação efetiva do Worker depende de acesso ao Cloudflare e conferência da fila/versão, e não está comprovada por este commit.** Conferir sucesso do Pages e UI autenticada separadamente.

### Resultado da publicação — 08/12/2026

- Painel: commit `b341b881b2fa73db94e6e5f525cc876fedc925bd`, branch main.
- Worker institucional: versão `e3032aa4`, confirmada como Active/Latest no Cloudflare; rollback `2c403c38`.
- Código inserido conferido integralmente contra o arquivo homologado (127627 caracteres, checksum 580be2d8).
- Nenhum disparo real de teste acionado; validação da entrega Mailtrap em produção permanece pendente de autorização específica.

## 08/12/2026 — Ajuste de campos em celulares estreitos

- Autorizada a implementação exclusivamente para telas de até 360 px. Nos formulários de Agenda, Locais, Palestras (inclusive novo evento retroativo) e Shorts, os grupos de dois campos passam a uma coluna. Acima de 360 px, layout original preservado. Atualização da versão CSS nas quatro páginas, sem mudanças de lógica, dados, outros estilos ou projetos.
- Ponto de retorno: `a87510168297caceaa7a30fd63dbcb154fa37931`. Validação estática do escopo e dos seletores; validação visual em celular pendente. Publicação somente mediante autorização expressa.

## 08/12/2026 — Favicon institucional

- Proposta autorizada para substituição exclusiva dos ícones institucionais pelo Lucide sun, fundo #14243B, traço #DFC38A e raio de 22% da largura, sem texto, sombra ou degradê. SVG, ICO multirresolução, PNG iOS 180 e Android 192/512 e manifesto com display browser. Atualizadas referências nas 22 páginas institucionais (públicas e administrativas), com versão de cache. Nenhuma alteração em Bíblia, cursos, Estudo Semanal, lógica, Worker ou dados. Base de retorno: `d9d2c87d2a2c2c9a0d76dcf3133b74c1283595e2`. Preparado localmente; publicação depende de autorização expressa.

## 08/12/2026 — Segurança, backup institucional e política OAuth

- Favicon institucional Lucide sun publicado no commit `2082d2cd0f4cf907ccfe05bd97e5a26ab1c559cc`; deploy `acea50d8-a128-460e-9a2b-303da6dfe074` confirmado com sucesso, SVG verificado em produção. Ajustes móveis anteriores homologados pelo responsável, calendário do palestrante mantido.
- Auditoria somente leitura: D1 pazqueilumina-lembretes (13 tabelas, ~537 KB), Time Travel de 7 dias confirmado; R2 pazqueilumina-audios (78 objetos, ~3,2 GB), sem bucket locks; URL pública de desenvolvimento desativada, domínio institucional ativo, TLS mínimo 1.2. Nenhuma alteração na infraestrutura.
- Estrutura privada criada no Google Drive institucional: Paz que Ilumina — Backups / Site / 01 — Banco de dados D1; 02 — Acervo de áudios R2; 03 — Repositório GitHub; 04 — Worker institucional; 05 — Programa Windows; 06 — Configurações e recuperação; 07 — Logs de backup. Cursos e Bíblia fora do escopo. Nenhum backup real executado.
- Candidato Worker independente `pazqueilumina-backup-site` preparado e testado localmente: snapshot lógico SQL via binding D1, criptografia AES-256-GCM/RSA-OAEP, conferência de upload; retenção automática e cron pendentes. Projeto Google Cloud e cliente OAuth desktop criados pelo responsável, Drive API habilitada. OAuth ainda não homologado. Não registrar credenciais, não alterar Worker de lembretes nem outros projetos.
- Autorizada criação/publicação de `privacidade-backup.html` para completar Branding OAuth. Página estática responsiva, específica da automação, explicita estado de configuração, finalidade, dados, proteção, retenção prevista, revogação e contato. Não modifica lógica ou páginas existentes. Ponto de retorno `2082d2cd0f4cf907ccfe05bd97e5a26ab1c559cc`. Verificar deploy e URL pública antes de informar conclusão.


### 08/12/2026 — Backup institucional D1: implantação e homologação pendente

- Worker independente `pazqueilumina-backup-site` implantado (versão inicial `09f174e2-f51a-4a1d-a0f3-205640917536`); referência anterior à alteração de observabilidade: `90567e23`. Não restaurar versão anterior sem verificar preservação dos Secrets.
- Binding D1 restrito ao banco institucional `pazqueilumina-lembretes`; destino Google Drive privado `01 — Banco de dados D1`, dentro de Site. OAuth e quatro Secrets configurados; chave privada RSA permanece exclusivamente sob custódia do responsável. Nenhuma credencial registrada no GitHub.
- Logs habilitados (amostragem 100%, invocações e persistência); nenhuma rota pública. Testes prévios sem invocação confirmada; gatilhos temporários anteriores removidos. Novo teste agendado para 08/12 às 22h20 Brasília (09/12 01h20 UTC), expressão temporária `20 1 9 12 *`, com antecedência para propagação. Verificação posterior programada para 22h23 e remoção exclusiva desse gatilho. Ainda não há arquivo ou recuperação comprovada.
- Próximos passos: confirmar metadados e logs, remover gatilho temporário, validar recuperação local com chave privada e só então habilitar rotina diária mediante homologação. Nenhuma alteração em cursos, Bíblia, Worker de lembretes ou Access global.


### 08/12/2026 — Backup inicial integral do GitHub institucional

- Repositório público `pazqueilumina/site` clonado em espelho, sem alterações no código. HEAD `d54652da11cd4c9512be27daf70c03a7e1ad96b8`, 725 commits, branches `main` e `teste-admin`, referência `pull/1/head`.
- Git bundle integral: 277437597 bytes, SHA-256 `0c2d080ec7140ce41aeb1f35e73dc52c46a258e84dcc531f9e26e52a03108274`. `git fsck --full`, `git bundle verify` e restauração em espelho com comparação de referências e contagem de commits aprovados localmente.
- Cópia inicial depositada na pasta privada Google Drive Site/03 — Repositório GitHub/2026-12-08 — d54652d: https://drive.google.com/drive/folders/1NAWj2ZNJRqVVvpOQuvfUJpDqglIMBht3 . Três partes (limite de transferência de 100 MiB), SHA256SUMS.txt e instruções LEIA-ME.txt; listagem e tamanhos confirmados após upload. Sem criptografia adicional por se tratar do repositório público; dados e credenciais externas não incluídos. Não houve teste de download do Drive.
- Backup pontual concluído; automação recorrente independente do desktop ainda pendente. Nenhuma alteração no site em produção, cursos, Bíblia ou Worker institucional.


### 08/12/2026 — Agendamento do backup GitHub
- Tarefa recorrente em nuvem `Backup semanal do GitHub` ativa, domingos pela manhã (Brasília), primeira execução prevista em 13/12/2026. Identificador `Automation_d77fcb9fe4848191ad3b421750c9d85a`.
- Clone espelho, validação Git, teste de restauração local, divisão em partes de 90 MiB, hashes, upload e conferência no Drive institucional. Preservação dos backups existentes; evita duplicatas de refs idênticas. Primeira execução automática ainda não homologada; sem dependência de desktop, sem alterações no código ou deploy.


### 08/12/2026 — Backup Worker institucional
- Versão ativa `e3032aa4` (100% Ready), anterior `2c403c38`; código local de publicação coincide em comprimento e trechos inicial/final com editor ativo, sem comparação de hash remoto. Configuração reconstruída do painel, cron a cada 5 minutos, D1 institucional, logs e variáveis não secretas; valores dos Secrets não coletados.
- ZIP validado e armazenado no Drive privado: https://drive.google.com/file/d/11vbPfl2pmUFkDDgK05Jjo3fZRKHp8wB0/view . Preferir arquivo com sufixo `-validado`; inclui manifesto SHA-256, código anterior e instruções. Sintaxe, integridade ZIP e 12 cenários locais com mocks passaram, sem disparos de e-mail ou deploy. Recuperação em ambiente Cloudflare isolado ainda não executada. Autorização expressa para prosseguir com backups e testes institucionais sem confirmação a cada etapa.


### 08/12/2026 — Exclusão do acervo de áudios R2 da política de backup
- Decisão expressa do responsável: não copiar os áudios R2 para o Google Drive, devido ao espaço ocupado e à possibilidade de regeneração a partir dos vídeos do YouTube. Preservar integralmente os objetos R2 existentes e suas referências; não excluir arquivos nem alterar o acervo. Dependência de disponibilidade dos vídeos originais reconhecida. Próximo item: Programa Windows.


### 08/12/2026 — Backup Programa Windows v3.2
- Recuperados os dois ZIPs originais de 03/12/2026: executável (2.894.999 bytes) e código-fonte/documentação (54.485 bytes). SHA-256 coincide integralmente com os registros anteriores; teste de integridade dos ZIPs aprovado. Sem recompilação ou execução do EXE.
- Upload confirmado no Drive privado Site/05 — Programa Windows: https://drive.google.com/drive/folders/1FG5v47pizq3eCCuP_bdCxQDHFrM3x4h3 . Manter cópias de novas versões a cada lançamento, sem necessidade de backup diário estático. Nenhuma alteração no programa.


### 08/12/2026 — Configurações, recuperação e diagnóstico D1
- Teste agendado D1 executou 22h20min17 Brasília; log `OAuth Drive falhou: 401` durante troca de refresh token, antes da consulta ao banco/upload. Pasta vazia; cron temporário removido, salvo e ausência confirmada. Versão ativa 90567e23; quatro Secrets preservados, sem rota pública. Renovar/verificar credenciais OAuth pelo titular; não ativar cron diário antes de restauração real.
- Inventário Pages produção e Workers consolidado em ZIP privado com plano de recuperação, política proposta, código Worker backup D1 e configuração reconstruída. Manifesto SHA-256 validado. Link https://drive.google.com/file/d/1BwsQd-aJxJ2VgUAVNwI9oz-iW2AhtFbL/view . DNS detalhado e Access por aplicação ainda pendentes de exportação. Identificada chave RESEND_USAGE_API_KEY como Text no Pages; recomendar migração controlada a Secret e rotação conforme necessário, sem divulgar valor. Nenhuma alteração de produção além da remoção do cron temporário de backup.


### 10/12/2026 — Programa Windows v3.3: identificação automática de IDs PAL em lote
- Autorizada nova versão por André; base v3.2 mantida como rollback, configurações DPAPI preservadas. Modo PDF vinculado consulta `data/palestras.json` da main automaticamente ao escolher o modo/adicionar arquivos. Normalização de título; correspondência única exata ou ID explícito válido preenchido automaticamente. Sugestões para títulos aproximados, escolha manual pelo acervo, bloqueio de IDs inexistentes/repetidos e falha de consulta. Modo simples, compressão progressiva (meta 19 MB, máximo 20 MB), demais módulos preservados. Nenhuma publicação de PDF.
- Validação: 10 verificações JS, seis nomes do lote comparados com catálogo real, testes Go de nomes, compactação, catálogo e publicação simulada aprovados; compilação Windows amd64 e integridade dos ZIPs aprovadas. Homologação nativa com Windows/PowerPoint pendente.
- Backup v3.3 no Drive privado Site/05 — Programa Windows: executável https://drive.google.com/file/d/157KuzS63CawsjR25oCL-LPO_dQ9DkXPt/view (SHA-256 `8384deeadbb3497403a8e7525026ba8561a87699a334bb6c0eb5f4174ea2a7e3`); fonte https://drive.google.com/file/d/1kN-Wt6rvyJHKt5ALS3wW0FkzwLszRB2/view (SHA-256 `096e86b17982d6e5623db179b796dc3d37f984859599e69af42e8a11aacbb47d`). Sem alterações no código do site, Worker ou demais projetos; publicação Pages não solicitada. Pendência anterior de backup D1 permanece suspensa.


### 11/12/2026 — Programa Windows v3.4: seleção pesquisável e visualização
- Autorizado por André. Base v3.3 preservada. Removidas sugestões aproximadas; identificação exata automática mantida. Seletor modal por ID/título, ordem numérica crescente PAL, título completo e bloqueio de IDs já usados. Ações compactas olho/lixeira; visualização abre arquivo da fila no aplicativo associado pelo Windows (cópia temporária para arrastar pelo navegador), sem alterar a fila ou IDs. Endpoint autenticado recebe apenas ID da fila, valida existência/extensão e usa ShellExecuteW sem comandos shell. Conversão simples, compactação e demais módulos preservados.
- 15 verificações JS e testes Go independentes aprovados; compilação Windows amd64 e da suíte Windows, incluindo teste do endpoint com mock, aprovada; execução nativa Windows/PowerPoint pendente. ZIPs íntegros.
- Backup privado Drive Site/05 — Programa Windows: executável https://drive.google.com/file/d/1wJ_vk7ByJKHzFkFeVvvSNC6Pg7JquA4f/view (SHA-256 `1f6618052a09fbd6fd70865365c444c829fc3aea1fdf37707ec2054f6f5343b4`); fonte https://drive.google.com/file/d/1CGNAMNzXT03UhnAYb6fwpFpzYEEoz5Dx/view (SHA-256 `3743db69f606bdc4742436f8f882cbb32977ebcb9e579228a0c91c2cc44fc3ec`). Sem alteração de código do site ou deploy. Pendência D1 permanece suspensa.


### 11/12/2026 — Atalho YouTube no editor de palestras
- Autorizada publicação por André. Ponto de rollback anterior à publicação: `88740ed831c1a52fd919c168122d27e257fbc5fe` (restaurar somente admin/palestras.html e admin/palestras.js se necessário; não reverter alterações do acervo).
- Adicionar link compacto ao lado do rótulo URL do YouTube, atualizado na seleção, digitação e reinicialização do formulário; abre vídeo em nova aba, sem perder edição. Somente URL HTTP(S) YouTube reconhecida, destino canônico seguro. Sem alterar dados, demais módulos ou Worker.
- Sintaxe JS e seis cenários de URL aprovados localmente. Publicação a verificar.

- Deploy de produção confirmado no Cloudflare Pages: commit `3d32341de8264130d1fbfae86874057a19e12361`, deployment `a225a02c-2afe-4da1-9c6c-b3135bd0a2bb`, status success às 00h18 de 11/12 (Brasília). Painel protegido pelo Access; conferência visual autenticada pendente do responsável. Nenhuma alteração de Access.


### 11/12/2026 — Correção de duração do acervo
- Autorizada correção e publicação por André. Ponto de retorno anterior: `923015bc7a65c7903cad940abb51384da90e42f0` (restaurar apenas os quatro campos de duração se necessário).
- Durações verificadas diretamente nos players dos vídeos cadastrados, após anúncios, sem API: PAL-0080 00:58:12; PAL-0081 00:58:47; PAL-0082 00:41:12; PAL-0083 00:51:25. Inserir somente os quatro campos ausentes em data/palestras.json; preservar todos os demais dados e publicações. Automação de futuras entradas não incluída nesta correção pontual. Validar deploy separadamente.


### 11/12/2026 — Regularização de eventos passados e padronização de Centro
- Deploy autorizado por André. Ponto de rollback: `0c9d997b183631f18455945fee967c1f23aeeedf`. A pendência do dashboard abre /admin/palestras.html?filtro=semAcervo, lista de eventos passados sem vínculo ativo. Ações: Nova palestra vinculada, Vincular existente (seleção de palestra ativa sem vínculo), Realizada sem gravação, e Reabrir pendência no filtro Eventos sem gravação. Classificação persistida opcionalmente em eventosSemGravacao no catálogo, sem criar palestra fictícia ou alterar Agenda. Contagem e filtro legado da Agenda respeitam a classificação. Validação de IDs e duplicidades, compatibilidade com catálogo anterior e proteção de conflitos. Padronização de Centro/Centros nos textos institucionais de interface, preservando identificadores. Nenhum dado de produção alterado nesta publicação. Sintaxe JS, três cenários de contagem e seis de validação aprovados; verificar deploy e UI autenticada.


### 11/12/2026 — Acabamento das pendências e identificação dos Centros no mapa
- Autorizado deploy por André. Rollback: `73d0d6e6f8a67289d837f0a556563b2988cf9bfd`. Lista de eventos pendentes com espaçamento interno, divisórias, grupo de ações compacto e quebra responsiva; sem alterações às três ações, dados e lista normal do acervo. Mapa do palestrante identifica Centros por letras coincidentes entre mapa e lista (A–Z, AA em diante), sem mudar ordenação, visitas ou distâncias. Cache CSS/JS atualizado. Sintaxe e nove casos de geração de letras aprovados. Verificar publicação.


### 11/12/2026 — Seleção de eventos pendentes no Acervo
- Correção e deploy autorizados por André. Rollback: `40515e352e7ae13256e653f27e4a7547006734c6`. Título e metadados dos eventos pendentes tornam-se botão selecionável, com destaque e aria-pressed; seleção abre formulário novo com evento correto, preservando confirmação de descarte e proteção durante envios. A ação Nova palestra usa o mesmo fluxo; as outras ações permanecem inalteradas. Cache atualizado. Sintaxe e teste de seleção consecutiva/recusa de descarte aprovados. Verificar deploy.


### 11/12/2026 — Fluxo contínuo de regularização de eventos
- Correção e deploy autorizados por André. Rollback: `f1aaad5ddbc030e0fd71dc5d2eb905debca12855` (restaurar somente admin/palestras.js, admin/palestras.html e functions/api/admin/palestras.js, sem reverter o acervo). Após confirmação da gravação no GitHub, liberar formulário e abrir o primeiro evento restante no filtro de pendências, inclusive ao marcar sem gravação; não avançar em erro, envio parcial ou fora do filtro. Monitor do Cloudflare independente, sem recarregar estado ou sobrescrever mensagens de edição; indicador separado. Resposta PUT inclui catálogo efetivamente gravado, preservando metadados gerados no servidor. Cache atualizado. Teste local de duas gravações consecutivas antes do deploy, isolamento do retorno tardio, falha e última pendência aprovado; sintaxe JS validada. Sem alteração de dados, outros módulos ou Access. Verificar publicação.


### 11/12/2026 — Programa Windows v3.6: seleção MP3
- Autorizada nova versão por André; base/rollback v3.5 preservada. Catálogo consultado: 103 palestras, 20 sem áudio e sem vídeo, zero aptas a gerar MP3. Contadores separados, status Sem vídeo de origem, seleção individual/coletiva somente de itens aptos, estado parcial da caixa geral e exclusão de itens já na fila. PDFs, publicação, credenciais e configurações preservados.
- Testes JS de MP3 e 15 verificações PDF aprovados; testes Go portáveis, compilação Windows amd64 do executável e suíte aprovados; ZIPs íntegros; homologação nativa pendente. Executável ZIP SHA-256 1cc229f97fe7ce45681a7c8d7f0146471b661a237d0f593b7ca582d7c407fa30; fonte ZIP e74f61fd7c31108891f2506feaef14655f435dca3b762432efb0ec033f0c2534. Nenhuma mudança funcional no site ou Worker; rollback da documentação: `13c1bb16b68bc4943deeb0eaff9e9589baacc38c`.


### 11/12/2026 — Recuperação de três URLs de palestras
- Atualização autorizada por André. Rollback: `c792cfbf48d8c631ca918aa937a92ed451a94b01` (restaurar somente youtubeId e statusAudio dos três registros). Links recuperados dos respectivos eventos em js/dados.js: PAL-0090 3NcYFOePZrg, PAL-0093 9LMLXRNPbeg, PAL-0094 vgrA8fcP80I. IDs não duplicados no catálogo; statusAudio pendente. Nenhum áudio gerado ou enviado. Demais registros preservados. Publicação automática Pages a verificar.


### 24/12/2026 — Separação de identificadores PAL e ARQ
- Autorizado por André; ponto de retorno c329be10f26c085626224dca9fd9a6451063a16f. Cadastro: 110 palestras, 60 vínculos MP3 PAL. Migração de PDFs em Git por cópia de 32 blobs idênticos (42 vínculos), mantendo originais; nomes ARQ com sufixo de versão somente em colisão. Novos PDFs do painel usam ARQ, com versão por hash em substituições. Upload MP3 passa a usar ARQ; localização considera vínculo real, ARQ e legado; troca suporta inversões recíprocas dos dois padrões. Limpeza normal preserva todos os PAL legados. Campo administrativo oculta apenas o parâmetro v das URLs R2, mantendo valor completo para reprodução e gravação.
- Migração MP3 em lote no painel autenticado, um objeto por requisição, cópia condicional e conferência SHA-256 por blocos antes de gravar o catálogo; originais preservados. Não executada no R2 por falta de acesso autenticado direto nesta sessão. 0097 e 0098 têm URLs próprias porém v idêntico; bloqueadas na migração até verificar procedência; não repetir troca. Implementação e testes de sintaxe JS locais; teste integral no Cloudflare e confirmação de deploy pendentes. Nenhum Worker ou credencial novo.

- Deploy do commit b483928b28e50c24b160e512955ac19eb49f2c13 confirmado pela checagem Cloudflare Pages (success). 32 cópias PDF verificadas pelo SHA do blob, 35 originais intactos, 42 vínculos alterados e nenhuma outra mudança no cadastro. Cinco verificações adicionais locais de prefixo, ambiente, vínculo real e comparação de bytes foram aprovadas. Revisão seguinte estende migração aos 34 MP3 PAL com sufixo archive (total 94 vínculos PAL; IDs físicos distintos) e protege/lista arquivos legados sem vínculo; fluxos de importação externa passam a gerar prefixo ARQ preservando nomes imutáveis por hash. Diagnóstico do par 0097/0098 informa ETags reais quando solicitado no painel; não modifica os objetos. O código Windows foi gravado na main em f37f88c0c6e3a00ed0391e363853fb16556b7034; EXE pendente por ausência do SDK.


### 25/12/2026 — Rollback da migração MP3 ARQ
- André pediu desfazer a migração de MP3 após observar que ela criava uma cópia R2 por arquivo. Revertidos no catálogo os 91 vínculos `audio` para suas chaves `PAL` preservadas; removido o marcador transitório `audioLegado`. O envio e a localização de MP3 voltam a usar chave `PAL-XXXX.mp3`; removido o botão/endpoint de migração PAL→ARQ. PDFs continuam em ARQ (escopo aplicado ao MP3/R2).
- As cópias ARQ geradas pela migração estão sem vínculo e marcadas em metadados `origemLegada`/`palestra`. O limpador de órfãos pode removê-las mediante confirmação, mantendo a verificação de que não há vínculo atual. Exclusão efetiva dos objetos R2 não foi possível nesta sessão: a revisão automática negou acesso ao painel/site via navegador. Nenhum objeto R2 foi apagado por esta alteração; a limpeza segue pendente.
- PAL-0001 permaneceu sem migração, e PAL-0097/0098 permaneceram bloqueadas; nenhum arquivo desses IDs foi alterado. A navegação administrativa foi negada pela revisão automática; nenhuma rota alternativa foi tentada.


### 25/12/2026 — Limpeza dedicada das cópias ARQ da migração
- Diagnóstico no painel: a limpeza geral não reconheceu os objetos migrados porque o destino usa ARQ-XXXX.mp3, enquanto o filtro tentava derivar o destino substituindo o prefixo no nome legado, incluindo o sufixo -archive.
- Incluído fluxo dedicado no painel para listar e remover somente objetos com metadados de migração válidos, destino ARQ correspondente, ausência de vínculo ativo e ETag inalterado. O botão só prossegue quando encontra exatamente as 91 cópias esperadas; a API revalida os vínculos imediatamente antes de cada exclusão. A limpeza geral de MP3 órfãos permanece disponível em botão separado.
- Ainda é necessário confirmar no painel que a lista retorna 91 e concluir a exclusão autorizada. Arquivos PAL preservados.


### 25/12/2026 — Reversão das cópias MP3 ARQ
- Rollback aplicado: catálogo novamente aponta para os MP3 PAL originais; os originais foram preservados. Os commits de interface/API mantêm upload PAL e removem a ação de migração.
- A limpeza autorizada das cópias ARQ foi interrompida pelo bloqueio de segurança: a primeira identificação retornou 0 de 91, sem apagar objetos. Causa ainda não confirmada. A ação agora apresenta diagnóstico administrativo limitado (contagem e amostras de chaves/metadados) para localizar o formato real dos objetos antes de qualquer exclusão. A exclusão continua restrita às 91 cópias sem vínculo; nenhum outro arquivo será removido.
- PAL-0097 e PAL-0098 seguem vinculadas aos arquivos legados e não foram trocadas nesta reversão. O estado físico deve ser verificado após finalizar a limpeza autorizada.


### 25/12/2026 — Continuação da remoção das cópias ARQ
- A primeira chamada autorizada confirmou 91 cópias ARQ sem vínculo. A exclusão excedeu o tempo da função e retornou HTTP 502; a consulta seguinte encontrou 43 cópias restantes, todas com metadados de migração válidos e sem vínculo, indicando que 48 foram removidas. Os arquivos PAL continuam no catálogo e no R2.
- A limpeza foi ajustada para lotes de até 10 objetos, com leitura do catálogo por lote e validação de metadados/ETag por objeto. O botão só prossegue se todos os objetos restantes forem cópias reconhecidas e sem vínculo. Deploy e conclusão da remoção pendentes.


### 25/12/2026 — Conclusão do rollback dos MP3
- O painel administrativo removeu as 43 cópias ARQ restantes em lotes. Resultado exibido: 43 excluídas e 0 preservadas após nova verificação; uma consulta final não identificou cópias elegíveis restantes. Somadas às 48 removidas antes do timeout, as 91 cópias da migração foram removidas.
- Os MP3 originais PAL não foram excluídos; o catálogo segue vinculado aos nomes PAL. O acervo exibiu 110 palestras e 96 áudios, inclusive PAL-0097 e PAL-0098 vinculadas. Nenhuma troca física foi executada durante a limpeza.
- O código de limpeza em lotes está no commit `b112a26b5107346f02dd03944ceb86735ab295f7`, com deploy do Cloudflare Pages confirmado. Este commit documenta a conclusão e o resultado observado no R2.


### 25/12/2026 — Remoção da ação temporária de limpeza ARQ
- Após a remoção confirmada das 91 cópias da migração, o botão “Desfazer cópias ARQ” e sua rota dedicada de listagem/exclusão em lotes foram retirados. Permanecem as ferramentas gerais de MP3 órfãos, localização e correção de troca.
- O programa Windows atualizado para 4.1 volta a gerar e publicar MP3 sob o próprio ID PAL. Os PDFs mantêm o padrão ARQ aprovado anteriormente.
- O deploy do site será verificado separadamente no check run do commit.


### 25/12/2026 — Compartilhamento individual das apresentações pelo WhatsApp
- Adicionado um ícone pequeno do WhatsApp somente nos cartões da página Apresentações, ao lado de “Assistir”. O compartilhamento abre o WhatsApp com o título e o link direto do vídeo correspondente; os cartões das demais páginas não exibem o ícone.
- Arquivos alterados: `js/app.js`, `css/estilo.css` e `apresentacoes.html`. O carregamento do JavaScript recebeu novo identificador de cache.
- Commit: este registro e a implementação foram publicados juntos na `main`. O estado do deploy automático do Cloudflare Pages deve ser confirmado separadamente.


### 25/12/2026 — Destino do compartilhamento ajustado para o site
- O ícone do WhatsApp passa a compartilhar um endereço do próprio site, `/apresentacoes.html?q=...`, com a busca preenchida pelo título escolhido. Ao abrir, a página mostra a apresentação filtrada; o visitante usa “Assistir” para seguir ao YouTube.
- O texto compartilhado inclui o título e o link do Paz que Ilumina, divulgando o site. O botão permanece restrito à página Apresentações.
- Arquivo de código alterado: `js/app.js`. Cache já controlado pelo identificador atualizado em `apresentacoes.html`.


### 25/12/2026 — Prévia WhatsApp com imagem da apresentação
- O compartilhamento agora usa a rota pública `/compartilhar?t=...&v=...` em uma Cloudflare Pages Function já integrada à arquitetura do site. A resposta inclui metadados Open Graph com título da palestra e miniatura do vídeo do YouTube, para compor o cartão do WhatsApp.
- Ao abrir o link, o visitante é encaminhado à página Apresentações já filtrada pelo título; o cartão exibe “Assistir” para seguir ao YouTube. O ícone continua restrito à página Apresentações.
- Sem Workers separados, credenciais ou serviços novos. Arquivos: `functions/compartilhar.js`, `js/app.js` e `apresentacoes.html`.


### 25/12/2026 — Endereço compacto para compartilhar
- O botão do WhatsApp agora envia apenas um link curto no formato `https://pazqueilumina.com.br/p/PAL-XXXX`; o título fica no cartão da prévia com a imagem da apresentação. Isso remove da mensagem o título duplicado e os parâmetros longos codificados.
- A rota `functions/p/[pid].js` lê o cadastro público atual, monta metadados Open Graph e encaminha a pessoa ao cartão filtrado em Apresentações. O link continua sendo exibido pelo WhatsApp para permanecer clicável, mas fica compacto.


### 25/12/2026 — Compartilhamento da apresentação em destaque
- O ícone compacto do WhatsApp também aparece na seção “Apresentação em destaque” da página inicial, junto das ações da apresentação. Reutiliza o link curto `/p/PAL-XXXX` e a prévia Open Graph com a imagem correspondente.


### 25/12/2026 — Verificação do MP3 antes do envio ao R2
- O painel agora confirma no catálogo a palestra selecionada e consulta o objeto físico no R2 antes de iniciar o upload. Se não encontrar o arquivo, informa que será criado um novo. Se já houver MP3 vinculado exclusivamente à própria palestra, informa nome e tamanho e pede confirmação explícita para substituir.
- Se o objeto existente não estiver vinculado exclusivamente ao registro selecionado, o envio é bloqueado para preservar o arquivo. O backend revalida vínculo e ETag no início e na conclusão do envio, impedindo sobrescrita por estado desatualizado ou mudança durante a transferência.
- A verificação não altera nem exclui arquivos. Arquivos: `admin/palestras.js`, `admin/palestras.html` e `functions/api/admin/audio-r2.js`.


### 26/12/2026 — Unificação das atividades on-line no painel do palestrante
- Produções exclusivamente on-line agora entram diretamente na lista existente de “Participações online”, agrupadas pelo canal (por exemplo, YouTube), sem rótulo nem seção adicional.
- Contagem, data mais recente e duração vinculada das plataformas incluem essas produções. O total de atividades continua contando cada registro uma vez; o resumo deixou de separar produções on-line.
- Arquivos: `admin/palestrante.js` e `admin/palestrante.html`.


### 26/12/2026 — Capa da apresentação Instagram “Live de Natal”
- O cartão de destaque passou a aceitar uma capa própria no catálogo público e continua usando miniaturas automáticas do YouTube quando a apresentação não tem capa cadastrada.
- PAL-0112 recebeu a capa WebP `img/live-natal-instagram.webp`, baseada no convite da Live Especial de Natal publicado no Instagram. O botão “Assistir” mantém o link direto do Reel; duração e áudio continuam os dados do catálogo.
- Arquivos: `js/app.js`, `index.html`, `data/palestras.json` e `img/live-natal-instagram.webp`.


### 26/12/2026 — Compartilhamento de apresentações do Instagram no WhatsApp
- O ícone de WhatsApp aparece nos cartões de apresentações com link válido de YouTube, Instagram ou Facebook, inclusive na apresentação em destaque da página inicial. O destino compartilhado permanece no site, em `/p/PAL-XXXX`.
- A rota curta de compartilhamento agora aceita URLs válidas de Instagram e Facebook além de YouTube; usa a capa cadastrada quando existe e a imagem institucional como alternativa para publicações sem capa. A página abre a apresentação correspondente no acervo.
- Arquivos: `js/app.js`, `index.html` e `functions/p/[pid].js`.


### 26/12/2026 — Posição final do compartilhamento WhatsApp
- Nos cartões do acervo, o ícone do WhatsApp agora vem depois de “Assistir”. Na apresentação em destaque, vem depois de todas as ações, inclusive “Apresentação não disponível”, mantendo o mesmo alinhamento visual ao final.
- Atualizado o identificador de cache do JavaScript nas páginas inicial e de apresentações.
- Validação: conferida a ordem de renderização nos dois componentes e a atualização dos identificadores de cache.
- Arquivos: `js/app.js`, `index.html`, `apresentacoes.html` e este documento.
- Commit de código: `580c256436d61bdfb1e723f280a56c3cf48ade23`. Deploy do Cloudflare Pages confirmado com sucesso para esse commit em 26/12/2026 (check run `160454085531`).


### 26/12/2026 — Capa da live “Jesus no Lar — Capítulo 2”
- A capa criada a partir de um quadro do Reel foi retirada após a correção do usuário: ele pediu imagem original do Instagram, sem arte inventada. PAL-0096 volta temporariamente à miniatura padrão.
- Consulta pública ao Reel `https://www.instagram.com/reel/DdKoloBDRHS/` mostrou apenas os participantes no vídeo. O perfil público bloqueou o carregamento de publicações antigas atrás do login; a busca pública não localizou um cartaz separado para essa live.
- Pendência: localizar e aplicar o cartaz promocional original, se houver. Não gerar uma imagem substituta.

### 26/12/2026 — Cartaz original do Instagram para PAL-0096
- Após confirmação expressa de André, foi usada a arte original do Reel `https://www.instagram.com/reel/DeRM3bexGxE/`, do Consolador CEC. O cartaz é do capítulo 6, de 09/10/2026; a divergência em relação ao cadastro do capítulo 2 foi apresentada e o uso da imagem foi aprovado. O vídeo vinculado à palestra permanece `DdKoloBDRHS`.
- Captura recortada exclusivamente ao cartaz, sem comentários ou controles, com margens neutras para manter todo o conteúdo visível no cartão horizontal. Não foi criada ou recriada nenhuma arte. Arquivo `img/pal-0096-cartaz-instagram.webp`; cadastro em `data/palestras.json`. O WhatsApp e demais funcionalidades permanecem intactos.


### 26/12/2026 — Dashboard do palestrante: ano inteiro e retrospectiva
- Refinado o modo anual conforme a homologação visual: o calendário, histórico e a lista de visitas presenciais deixam de ocupar o painel do ano; o gráfico de temas permanece disponível e as participações on-line ganham barras horizontais por plataforma.
- O destaque anual passou a enfatizar recorde de horas, mês mais ativo e mês menos ativo. A comparação de períodos foi movida para o fechamento da página, evitando competir com os indicadores do ano; o bloco redundante de “Resultado do período” foi ocultado nos modos anuais.
- Removido o texto “exclusivamente online, sem Agenda” do resumo de atividades. O modo mensal permanece inalterado; a retrospectiva continua com os doze meses e seus destaques.
- Arquivos alterados: `admin/palestrante.js` e `admin/palestrante.css`. Commits de código: `4a751b0e8e3b0961c8ecf5da6dfcc1b0226a5bbf` e `dcb7e7f71b910eb05ef90a9f5cd547b60769a882`. Deploy aguardando confirmação do check run do último commit.


### 26/12/2026 — Correção de escopo do modo mensal
- A remoção do texto “exclusivamente online, sem Agenda” havia sido aplicada globalmente por engano. O resumo do modo mensal foi restaurado; o texto permanece oculto somente no modo anual/retrospectiva.
- Correção no arquivo `admin/palestrante.js`; commit de código: `b10a374ad5238fbac403a6b10b46eaf269b6cd0e`.


### 26/12/2026 — Restauração temporária do build anterior à retrospectiva
- A pedido de André, os arquivos `admin/palestrante.html`, `admin/palestrante.js` e `admin/palestrante.css` foram restaurados para o estado do commit `a4e05bad198ee8d637f9a088c1b5f37afe315664`, imediatamente anterior à criação dos painéis “Recordes e participações do ano” e “Retrospectiva do ano”.
- Esse build preserva a estrutura original: evolução das atividades, tempo de palestras, comparação de períodos, centros/temas, modalidades, destaques, calendário e histórico. A restauração é reversível pelos commits posteriores.


### 26/12/2026 — Reativação do ano inteiro e retrospectiva
- Após a conferência do build anterior, foram restaurados os painéis e comportamentos do modo **Ano inteiro** e da **Retrospectiva**, sem alterar dados ou funcionalidades do modo mensal.
- Arquivos restaurados a partir do build homologado anterior: `admin/palestrante.html`, `admin/palestrante.js` e `admin/palestrante.css`.


### 26/12/2026 — Refinamento visual anual sem alteração do mensal
- No modo Ano inteiro/Retrospectiva, o detalhamento de participações on-line foi colocado dentro de “Modalidade das Apresentações”, preenchendo a área livre com barras por plataforma.
- O gráfico de temas (“Reflexões” e demais temas) passou para a coluna direita dos recordes anuais. O texto de origem “Agenda e produções do Acervo sem Agenda” foi substituído apenas nesse modo por uma descrição neutra.
- O modo mensal não recebe as regras de composição anual.


## 26/12/2026 — Estado consolidado para o próximo chat

### Projeto correto
- Projeto: site institucional **Paz que Ilumina**
- Repositório: `pazqueilumina/site`
- Branch de produção: `main`
- Site: https://pazqueilumina.com.br
- Hospedagem: Cloudflare Pages
- Esta documentação se refere exclusivamente ao site. Não confundir com Cursos, Bíblia, Licosidae ou programa Windows.

### Estado publicado
- HEAD atual da `main`: `6cb969f6d90e68f5ab2b48a185fe73de6ff91f38`
- Mensagem: `Aplica layout final do destaque de temas`
- Deploy Cloudflare Pages: confirmado com sucesso
- Preview do último deploy: https://40511772.pazqueilumina.pages.dev
- Último ajuste visual: no modo anual, o box externo do destaque de temas foi removido; permanecem apenas os boxes azuis de Presenciais e On-line, com quebra natural do texto.

### Decisões e preservação
- O modo **Mensal** não deve ser alterado pelas regras da retrospectiva ou do Ano inteiro.
- O modo **Ano inteiro/Retrospectiva** possui recordes, retrospectiva, participações on-line por plataforma e comparação no final.
- “Sobre o que Alexandre mais fala?” é um box independente, abaixo dos recordes.
- No destaque de temas, o gráfico fica à esquerda e o texto à direita; somente Presenciais e On-line usam boxes azuis internos.
- Não alterar dados, cadastros, vínculos, identificadores, R2 ou funcionalidades sem pedido específico.

### Pendências
- Nenhuma alteração adicional foi autorizada neste momento.
- Qualquer novo refinamento visual deve ser feito somente no escopo explicitamente solicitado e sem tocar no modo Mensal.

## Prompt completo para iniciar outro chat

Copiar o texto abaixo em um novo chat:

> Estamos continuando o desenvolvimento do site institucional Paz que Ilumina.
>
> Repositório GitHub: `pazqueilumina/site`  
> Conta: `pazqueilumina`  
> Branch de produção: `main`  
> Site: https://pazqueilumina.com.br  
> Hospedagem: Cloudflare Pages  
> Documento de continuidade: `CONTINUIDADE-PROJETO.md`
>
> Antes de responder ou executar qualquer ação:
>
> 1. Leia integralmente `CONTINUIDADE-PROJETO.md` na branch `main`.
> 2. Confira o HEAD atual da `main`.
> 3. Verifique o que está publicado e o estado do deploy no Cloudflare Pages.
> 4. Consulte os arquivos relevantes antes de propor ou executar alterações.
> 5. Não confunda este projeto com Cursos, Bíblia, Licosidae ou programa Windows.
>
> Nesta primeira resposta, não faça alterações, commits, deploys ou rollbacks. Apenas confirme o estado encontrado e aguarde minha próxima instrução.
>
> Regras permanentes:
>
> - Faça somente o que eu solicitar.
> - Não faça mudanças extras por iniciativa própria.
> - Preserve dados, cadastros, vínculos, identificadores, menus e funcionalidades existentes.
> - O modo Mensal do dashboard do palestrante deve permanecer intacto quando o trabalho for no Ano inteiro/Retrospectiva.
> - Não altere R2, Worker, programa Windows ou outros projetos sem autorização específica.
> - Trabalhe diretamente na `main` quando eu autorizar.
> - Antes de qualquer alteração visual, compare com o estado publicado e preserve um ponto de retorno.
> - Após autorização, valide o código, confirme o deploy real no Cloudflare Pages e atualize esta documentação.
> - Diferencie claramente commit confirmado de deploy confirmado.
> - Responda em português e seja objetivo.


## 27/12/2026 — SEO das páginas públicas

- Implementado nas nove páginas públicas: títulos e descrições revisados, URL canônica, autor, cor do tema, Open Graph e Twitter Cards com imagem institucional.
- A página inicial recebeu dados estruturados JSON-LD do site e da organização Paz que Ilumina, em português do Brasil.
- URLs, conteúdo, menus, funcionalidades, dados e páginas administrativas não foram alterados.
- Commit de código: `de5e24b76069a46f54a571aaae29d0cfdbbaa958`.
- Deploy Cloudflare Pages confirmado com sucesso; preview: https://d3294717.pazqueilumina.pages.dev
- Validação estrutural concluída: as nove páginas têm uma canonical, OG title, Twitter Card e fechamento correto do `head`; a Home tem JSON-LD.
- Próxima etapa possível: auditoria técnica complementar de desempenho, acessibilidade e dados estruturados específicos, somente mediante solicitação.


## 27/12/2026 — SEO individual das palestras

- As páginas públicas `/p/PAL-XXXX` deixaram de redirecionar imediatamente para a lista geral e passaram a funcionar como páginas indexáveis de cada apresentação, preservando o compartilhamento e oferecendo acesso direto ao vídeo, áudio e PDF quando disponíveis.
- Cada página individual agora possui título e descrição próprios, canonical, `robots=index,follow`, Open Graph, Twitter Card e JSON-LD com `WebPage` e `VideoObject` quando há YouTube.
- O `sitemap.xml` passou a listar as nove páginas institucionais e 95 páginas individuais válidas de palestras, totalizando 104 URLs. URLs sem vídeo/Instagram/Facebook válido não foram incluídas.
- Arquivo alterado: `functions/p/[pid].js` e `sitemap.xml`.
- Commits de código: `5362759a98b68a14d4f4da010a4a2685d8f97e75` e `96c3975b91292ee97e0f6a3a8cb372b64941255`.
- Validação estrutural concluída: canonical, robots, JSON-LD e ausência de redirecionamento JavaScript nas páginas individuais; sitemap com 95 URLs `/p/PAL-` válidas.
- Deploy Cloudflare Pages confirmado com sucesso no commit `96c3975b`; preview: https://a2d1ce07.pazqueilumina.pages.dev
- Próxima ação no Google Search Console: reenviar/atualizar o sitemap já existente para que o Google descubra as novas URLs individuais. Não solicitar indexação das cópias antigas de PDFs `PAL-...`.


## 27/12/2026 — Instalação do PostHog

- PostHog instalado no site público com o Project Token fornecido pelo responsável.
- Coleta ativada: pageviews, pageleave, desempenho Web Vitals e eventos personalizados de cliques em vídeo, áudio, PDF e compartilhamento de apresentações.
- Autocapture geral, heatmaps e Session Replay permanecem desativados para reduzir coleta desnecessária e preservar privacidade.
- O PostHog foi carregado nas nove páginas públicas e nas páginas individuais `/p/PAL-XXXX`. O GoatCounter existente foi preservado.
- Arquivos alterados: `js/posthog.js`, `js/app.js`, as nove páginas públicas HTML e `functions/p/[pid].js`.
- Commit final: `8545fd69f19712f73d16469e68dceffa044c3f1a`.
- Validação estrutural concluída: token, host, eventos, desligamento de Session Replay/heatmaps e carregamento na rota individual conferidos.
- Deploy Cloudflare Pages confirmado com sucesso; preview: https://5e4290ee.pazqueilumina.pages.dev
- Não foram incluídas credenciais secretas; somente o Project Token público foi usado no navegador.


## 27/12/2026 — Diagnóstico de entrega do PostHog

- Após o responsável testar o site e o PostHog continuar sem eventos, `js/posthog.js` recebeu carregamento resiliente: mantém o SDK oficial e envia `$pageview` por fallback somente se o SDK não confirmar carregamento em quatro segundos.
- O fallback usa o mesmo Project Token público e o endpoint de captura do projeto; não coleta conteúdo de formulários, Session Replay ou heatmaps.
- Evento `site_loaded` é enviado quando o SDK confirma carregamento, permitindo distinguir instalação funcional de bloqueio/caching.
- Commit: `fa174545c384120593f279f63b3c0cf508a7d5ee`.
- Deploy Cloudflare Pages confirmado com sucesso; preview: https://640ce601.pazqueilumina.pages.dev


## 30/12/2026 — Duração das duas primeiras apresentações

- **Autorização:** André solicitou registrar 50 minutos para as duas primeiras apresentações da Agenda, mesmo sem gravação.
- **Alteração:** `PAL-0084` (20/01/2026, Consolador — Comunidade Espírita Cristã) e `PAL-0085` (23/01/2026, Grupo Espírita Fonte Viva) receberam `duracao: "00:50:00"`.
- Nenhum áudio, vídeo, PDF, vínculo, título, data ou outro registro foi alterado.
- **Commit de dados:** `711b0e8eb6520672d096199722369bdb3670b4ab`.
- Deploy automático do Cloudflare Pages deve ser confirmado separadamente.


## 30/12/2026 — Dashboard: duração registrada sem gravação

- **Problema:** o Dashboard do Palestrante descartava a duração sempre que situacaoGravacao era nao-gravada, mesmo quando havia uma duração manualmente registrada no acervo.
- **Correção:** admin/palestrante.js passa a considerar duracao válida para o tempo total, duração média e gráfico “Tempo de palestras”, independentemente da situação de gravação. A situação “Não foi gravada” continua preservada como informação do acervo quando não há duração.
- **Resultado esperado:** as apresentações PAL-0084 e PAL-0085, com 50 minutos cada, passam a totalizar 1h40min e média de 50min no período correspondente.
- Nenhum dado, vínculo ou situação de gravação foi alterado.
- **Commits de código:** 3df089ae9ef32c770d31e861db5096b0cc323341 (regra de cálculo) e 1dfbc4b521fca4d9cff4f0e9e96cb02de277e5e3 (atualização do cache do JavaScript).
- Deploy automático do Cloudflare Pages deve ser confirmado separadamente.


## 30/12/2026 — Pendência de duração no Dashboard Administrativo

- O quadro **Pendências** do Dashboard Administrativo passou a identificar apresentações ativas, realizadas e sem duração válida no padrão `HH:MM:SS`.
- A pendência abre o Cadastro de Palestras já filtrado em **Sem duração**, preservando a distinção entre apresentações sem duração e eventos sem apresentação vinculada.
- Arquivos alterados: `admin/dashboard.js`, `admin/palestras.html` e `admin/palestras.js`.
- A alteração não preencheu nem alterou nenhuma duração; apenas tornou o problema visível para investigação.


## 30/12/2026 — Correção do período da pendência de duração

- Corrigida a contagem do Dashboard Administrativo: a pendência de duração agora respeita o período selecionado no dashboard, em vez de contar todo o histórico do acervo.
- No ano de 2026, o quadro passa a mostrar os 12 registros sem duração identificados no período, mantendo separados os 2 eventos sem apresentação vinculada.
- O link da pendência também transmite as datas do período ao Cadastro de Palestras, evitando que registros históricos fora do período sejam exibidos.
- O commit anterior cb83313e55de46f10fe50dfc008d757081d84c58 foi corrigido nesta alteração.


## 30/12/2026 — Correção do carregamento do Dashboard Administrativo

- Removida uma declaração duplicada de `dateKey` que impedia a execução do JavaScript do Dashboard Administrativo.
- O erro deixava todos os indicadores presos em “Carregando”; nenhum dado foi alterado.


## 30/12/2026 — Pendência de duração independente do vínculo de Agenda

- A contagem de apresentações sem duração passou a usar diretamente as apresentações ativas do acervo dentro do período selecionado.
- Essa pendência não depende da validação do vínculo com a Agenda; problemas de vínculo continuam sendo exibidos separadamente.
- O filtro Sem duração também não exige vínculo válido com a Agenda, permitindo localizar todos os registros do período.


## 30/12/2026 — Atualização do cache do Dashboard Administrativo

- Atualizado o identificador de cache de `admin/dashboard.js` para garantir que o navegador carregue a correção que conta as 12 apresentações sem duração, em vez da versão antiga que mostrava 3.


## 30/12/2026 — Filtro dos registros sem duração

- Corrigida a navegação do quadro Pendências: ao clicar em “apresentações sem duração”, o Cadastro de Palestras agora inicializa o filtro “Sem duração” e aplica o período selecionado.
- Antes, o parâmetro era enviado na URL, mas não estava incluído na lista de filtros aceitos pela página; por isso o cadastro abria em “Todas”.


## 30/12/2026 — Duração das apresentações sem gravação

- Preenchida a duração de 50 minutos nas 10 apresentações de 2026 que estavam sem duração e tinham `situacaoGravacao: nao-gravada`.
- IDs alterados: PAL-0086, PAL-0087, PAL-0088, PAL-0089, PAL-0091, PAL-0092, PAL-0095, PAL-0101, PAL-0108, PAL-0109.
- Nenhum vídeo, áudio, PDF, vínculo, título, data ou situação de gravação foi alterado.


## 31/12/2026 — Permite duração manual em apresentação não gravada

- Corrigida a validação do cadastro de palestras: apresentações com situação “não gravada” podem ter duração manual, como os 50 minutos definidos para os registros sem gravação.
- Vídeo e MP3 continuam bloqueados quando a situação é “não gravada”.
- A correção evita que o cadastro inteiro seja rejeitado ao salvar qualquer palestra por causa de PAL-0084, PAL-0085 ou dos demais registros com duração manual e sem gravação.


## 31/12/2026 — Completar duração das três atividades restantes de 2026

- André solicitou 50 minutos para cada uma das três atividades sem duração no Dashboard do Palestrante (114 atividades, 111 registros com duração).
- PAL-0103 (O Fenômeno da Morte, 04/11) e PAL-0114 (O Verdadeiro Sentido do Natal, 19/12) receberam `duracao: "00:50:00"`.
- A atividade O Cristo que precisamos descobrir (16/12, Lar Paulo de Tarso) estava apenas na Agenda, evento `evt-6e9557ee-e448-48f4-b63d-d70f1924d25a`. Criado PAL-0115 com vínculo confirmado e duração de 50 minutos. Adotado o tema padrão Reflexões; gravação e material permanecem não informados, sem inventar vínculos de mídia.
- Simulação da consolidação real: 114 atividades, 114 durações, 95h45min; nenhuma duplicação. Apenas os dois campos de duração, o novo registro e o contador de ID foram modificados no acervo. Validação isolada dos três registros aprovada; na execução local do validador completo houve a mesma rejeição de vídeo PAL-0096 antes e depois, não relacionada a esta alteração. Não foi alterado nenhum vídeo ou PDF existente. Deploy deve ser confirmado separadamente.


## 31/12/2026 — Vínculo do Lar Paulo de Tarso

- PAL-0103 (O Fenômeno da Morte, 04/11/2026, 17h) já estava vinculada à Agenda evt-0007, cujo nome e endereço estavam corretos. Faltava o identificador do local tanto no evento quanto na palestra. Confirmado o cadastro existente `lar-paulo-de-tarso` em data/locais.json.
- Preenchidos somente `localId` no evento e `centroId` no acervo. Nenhum novo local, evento ou palestra criado. Mantidos título, data, horário, duração de 50 minutos, gravação e PDF.
- Simulação do Dashboard do Palestrante de 2026: 114 atividades, 37 com centro presencial identificado, zero atividades sem centro informado pela regra do destaque. Deploy deve ser confirmado separadamente.


## 31/12/2026 — Regularização das pendências PAL-0114 e PAL-0115

- André confirmou que PAL-0114 (O Verdadeiro Sentido do Natal) e PAL-0115 (O Cristo que precisamos descobrir) não foram gravadas; PAL-0115 não utilizou material de apresentação.
- Definida `situacaoGravacao: nao-gravada` nos dois registros e `materialApresentacao: nao-utiliza` exclusivamente em PAL-0115. Mantidos PDF de PAL-0114, 50 minutos em ambas, vínculos e demais campos.
- Conferência dos registros ativos: zero sem MP3/vídeo que não estejam marcados como não gravados, zero material não informado. Nenhum arquivo alterado ou excluído. Deploy deve ser confirmado separadamente.


## 31/12/2026 — Estado consolidado para continuidade (site e programa Windows)

### Ambiente e regras definitivas
- Site institucional: https://pazqueilumina.com.br; GitHub pazqueilumina/site, branch main; Cloudflare Pages. Windows: pazqueilumina/programa-windows, main; consultar CONTINUIDADE-PROGRAMA.md nesse repositório. Não confundir com Cursos Espíritas, Bíblia ou Licosidae.
- Palestras PAL-XXXX; áudios PAL-XXXX.mp3 no bucket pazqueilumina-audios, domínio https://audio.pazqueilumina.com.br; PDFs ARQ-XXXX.pdf conforme regras existentes. Migração de MP3 PAL para ARQ cancelada; não recriar botão, cópias ou migração. Preservar originais e vínculos.
- Usar integração GitHub diretamente na conta pazqueilumina, sem Codex, sem navegação em sites/painéis sem autorização expressa, e sem GitHub Actions para compilar Windows. Executar apenas o autorizado, agrupando mudanças e validando sem operações redundantes.

### Estado verificado do site
- HEAD funcional antes desta consolidação documental: a7290c3dd03c8dba5d5f471c3c1184a5ffdbe05c (Atualizar cadastro de Shorts pelo painel; somente data/shorts.json). Cloudflare Pages produção: deploy 97a79ab6-68f7-4bc9-ade8-625d0d4a087d, success. Alteração posterior documental [CF-Pages-Skip] não requer republicar o site.
- Deploys confirmados: duração 2961d984fc1cef9653aa383ff965f743250053d2 (27c1f509-f674-4269-8459-012545f3defb); vínculo do Lar Paulo de Tarso 39eadf6fc184c5e38c1f02ca5f82fd5342a18517 (fb02c8b3-9e06-46df-ae42-f4abad5843ba); regularização PAL-0114/0115 c34e97c42f761ad84d9c0cb076a4191a1a118ab3 (d6fdb012-4c5f-411e-b494-298171481360), todos produção/success.
- 114 registros ativos de 2026; simulação do Dashboard do Palestrante: 114 atividades, 114 durações, 95h45min, média arredondada 50min; 37 centros presenciais identificados (37 apresentações com centro presencial, não 37 locais distintos), nenhuma atividade sem centro segundo o critério do destaque. Conferência do HEAD funcional: zero registros ativos sem duração, zero MP3/vídeo pendentes para as gravações e zero material não informado. Não repetir preenchimentos, criar registros duplicados ou desfazer as correções.
- PAL-0103, PAL-0114 e PAL-0115: 50 minutos; PAL-0115 foi criado a partir de evento existente sem acervo e vinculado, sem duplicar atividade. PAL-0114 e PAL-0115 confirmados não gravados; PAL-0115 não utiliza material; PDF da PAL-0114 preservado. PAL-0103 com centro Lar Paulo de Tarso vinculado na Agenda e no Acervo.
- Search Console já verificado pelo responsável; sitemap já enviado e processado. Não solicitar novo envio sem necessidade verificada. SEO público e rotas individuais já implementados; PostHog Activity mostrou eventos do domínio oficial. Preservar preferências de privacidade. Não usar URL de preview como endereço oficial. Não presumir que SEO ou analytics tenham sido homologados em todos os cenários.
- Não alterar acesso administrativo/Cloudflare Access nem credenciais sem demanda específica e conferência do estado atual; conversas anteriores não comprovam conclusão de toda a mudança de autenticação.

### Programa Windows e pendências reais
- Versão 4.2 recompilada diretamente, com Go oficial verificado, opções -s -w restauradas para tamanho; EXE reduzido 8.371.712 bytes, SHA-256 0faac886e10eacb93fb7854383cda39be6b4e8080a1fea6617ea9366161a3136. Código funcional em a0fe0b716473b7ff5b263c54d1bc440e63715174; revisão de build 6ec6f25ec312c9af5abd010019a1c23860eee33e. Consultar documento Windows para testes e limitações.
- Microsoft Defender detectou ameaça grave (categoria Cavalo de Troia) na versão 4.1. Não presumir falso positivo. A 4.2 não foi escaneada pelo Defender neste ambiente nem homologada nativamente; pendente obter nome específico da ameaça, análise do arquivo e homologação Windows. Não desativar proteções nem gerar variante para contornar detecção. Redução de tamanho não equivale a correção de segurança.
- Em validação local do catálogo, a mesma rejeição de vídeo PAL-0096 ocorreu antes/depois do preenchimento de durações; investigar somente se solicitado ou se comprovadamente bloquear uma operação. Não remover ou substituir vídeo automaticamente. Conferir o contexto real do validador antes de concluir que há erro de produção.
- Demais ideias e tarefas históricas: revisar a seção de pendências gerais à luz do HEAD e das decisões posteriores; não reintroduzir tarefas canceladas/concluídas. Pendências antigas de design, mapa, impressão, e-mails e estatísticas não autorizaram novas ações. Rotinas existentes de auditoria/backup preservadas.
- Este fechamento não autoriza alteração funcional, nova compilação, deploy, remoção de dados nem mudança de credenciais. Próximo chat: ler ambos os documentos integralmente por blocos, conferir os HEADs e deploy e aguardar próximo pedido de André.


## 31/12/2026 — Retrospectiva própria no Dashboard do Palestrante

- Refatorado exclusivamente o modo Retrospectiva em `admin/palestrante.js` e `admin/palestrante.css`; `admin/palestrante.html` recebeu atualização de cache. Mensal e Ano inteiro preservados.
- Resumo em três colunas: atividades + Centros Espíritas distintos, duração total + média, quilometragem presencial + viagens. Inclui gráfico mensal com rótulos, modalidades presenciais/on-line, três temas principais e uma faixa compacta com contagem de Shorts ativos em 2026.
- Quilometragem usa o cálculo já existente do Dashboard, com rotas de ida e volta. Shorts vêm de `data/shorts.json`; não é exibida duração de Shorts.
- Commit: `42dab6b4ff8edfe87fa0643b847f8bb5cb2b431d`. Deploy Cloudflare Pages produção confirmado como success (deploy `3a00cf24-719a-48dd-b767-2d9015be7551`). Nenhum teste automatizado executado nesta alteração.


## 31/12/2026 — Ajuste pós-verificação da Retrospectiva

- Conferência visual revelou que os blocos do dashboard anual antigo continuavam visíveis no modo Retrospectiva; passaram a ser ocultados somente nesse modo. Mensal e Ano inteiro permanecem intactos.
- O total de quilometragem da Retrospectiva agora acompanha a atualização assíncrona das rotas já usadas pelo indicador existente. Cache de JS/CSS incrementado para garantir recarga.
- Correção publicada no commit `23bcb48ab9f913358983f5001554eee896940ccd`; atualização de cache no commit `73b420eeec1b0fc6187f6311e27d17dffb88d459`. Deploy do segundo commit confirmado em produção como sucesso.
