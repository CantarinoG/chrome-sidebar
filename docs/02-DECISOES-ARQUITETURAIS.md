# 02 — Decisões arquiteturais

## ADR-001 — Extensão nativa MV3 com Split View do Chrome

**Status:** Aprovada  
**Data:** 2026-12-12  
**Problema:** Mostrar páginas salvas ao lado da página atual sem incorporar sites
em iframes ou gerenciar janelas separadas.  
**Alternativas consideradas:**

- Iframe em uma side panel: várias páginas proíbem incorporação via
  `X-Frame-Options` ou CSP.
- Duas janelas redimensionadas: comportamento frágil e não integrado ao Chrome.
- Split View nativa: o navegador mantém abas reais lado a lado e preserva o
  documento quando a divisão é removida.

**Decisão escolhida:** Usar Manifest V3 e a Tabs Split View API nativa do Chrome
155+, com JavaScript, HTML e CSS sem framework ou build step.  
**Responsável pela decisão:** Usuário (aprovou os padrões propostos).  
**Justificativa:** É o caminho mais direto para manter os sites como abas reais,
interativas e reutilizáveis. A implementação sem dependências mantém o MVP fácil
de carregar e estudar.  
**Consequências positivas:** UX integrada, sem iframe, baixo custo de
dependências, extensão inspecionável diretamente no Chrome.  
**Consequências negativas:** Requer Chrome 155+; não há fallback para versões
anteriores.  
**Impacto no projeto:** Manifesto, service worker, faixa, fluxo de abas e
documentação de instalação.  
**Referências:**

- https://developer.chrome.com/blog/split-view-api-extensions
- https://developer.chrome.com/docs/extensions/reference/api/tabs

## ADR-002 — Permissão de sites opcional e solicitada pelo usuário

**Status:** Aprovada  
**Data:** 2026-12-12  
**Problema:** A faixa automática em qualquer página HTTP/HTTPS exige permissão
de host ampla.  
**Alternativas consideradas:**

- Permissão obrigatória para todos os sites na instalação: fácil de ativar, mas
  pede acesso amplo antes de o usuário optar por usar o recurso.
- Permissão opcional solicitada pela ação da extensão: concede a mesma
  funcionalidade somente após uma escolha explícita.
- `activeTab`: menor escopo, porém não permite manter uma faixa automática em
  todas as páginas sem interação repetida.

**Decisão escolhida:** Declarar hosts HTTP/HTTPS como permissões opcionais e
solicitar acesso por uma ação explícita do usuário.  
**Responsável pela decisão:** Usuário (aprovou os padrões propostos).  
**Justificativa:** Mantém o recurso automático disponível sem conceder acesso a
todos os sites durante a instalação.  
**Consequências positivas:** Consentimento informado e nenhuma permissão ampla
obrigatória no primeiro carregamento.  
**Consequências negativas:** A faixa só pode aparecer depois da concessão; não
aparece em páginas restritas pelo Chrome.  
**Impacto no projeto:** `manifest.json`, página de ação, registro do content
script e documentação.  
**Referências:**

- https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- https://developer.chrome.com/docs/extensions/reference/api/permissions

## ADR-003 — Restaurar a fixação nativa após desfazer Split View

**Status:** Aprovada  
**Data:** 2026-12-12  
**Problema:** O requisito pede que as abas auxiliares continuem fixadas no Chrome
fora da divisão, mas o Split View exige o mesmo estado de fixação nas duas abas.
**Alternativas consideradas:**

- Manter a aba auxiliar não fixada: simples, mas não atende ao requisito de aba
  fixada nativamente.
- Desafixar antes do Split View e refixar depois: atende ao requisito fora da
  divisão, com estado temporário diferente durante o Split View.
- Usar “fixada” apenas no modelo da extensão: mais previsível, mas não é a
  fixação nativa do Chrome.

**Decisão escolhida:** Temporariamente desafixar a aba auxiliar antes de
pareá-la; ao detectar o fim da divisão, fixá-la novamente.  
**Responsável pela decisão:** Usuário (respondeu “Yes, implement that” após a
limitação e o comportamento terem sido explicados).  
**Justificativa:** Preserva a intenção do usuário e respeita a restrição da API.  
**Consequências positivas:** A aba volta a aparecer como fixada no navegador
após fechar a divisão.  
**Consequências negativas:** Enquanto dividida, a aba auxiliar fica
temporariamente não fixada; operações manuais de abas durante a transição podem
exigir recuperação de estado. Se as duas abas estiverem em grupos diferentes, o
MVP recusa a divisão para não alterar silenciosamente a organização existente.
Se apenas uma estiver agrupada, a outra entra temporariamente nesse grupo e é
removida ao fechar o Split View.
**Impacto no projeto:** Orquestração no service worker e testes de ciclo de vida
de abas.  
**Referências:** https://developer.chrome.com/blog/split-view-api-extensions

## ADR-004 — Persistência da sessão viva, sem promessa de recuperação após reinício

**Status:** Aprovada  
**Data:** 2026-12-12  
**Problema:** IDs de abas representam abas da sessão ativa; não é seguro tratar
um ID salvo como identidade permanente após reiniciar o navegador.  
**Alternativas consideradas:**

- Garantir apenas o ciclo fechar/abrir split na sessão atual, preservando a aba
  viva.
- Reconstruir ou identificar sessões restauradas após reinício: exige
  reconciliação adicional e depende das configurações de restauração do Chrome.

**Decisão escolhida:** O MVP garante a reutilização da aba viva após
desfazer/refazer Split View; recuperação exata entre reinícios fica fora do
escopo.  
**Responsável pela decisão:** Usuário (aprovou o padrão proposto).  
**Justificativa:** Corresponde ao fluxo solicitado sem prometer uma capacidade
que o Chrome não garante ao ID de aba.  
**Consequências positivas:** Implementação previsível e menor complexidade.  
**Consequências negativas:** Após reinício sem restauração adequada do Chrome,
poderá ser necessário abrir uma nova aba a partir da URL salva.  
**Impacto no projeto:** Formato de armazenamento, recuperação de abas e
documentação de limites.

## ADR-005 — Sidebar vertical persistente e fonte local

**Status:** Aprovada
**Data:** 2026-12-12

**Problema:** A primeira versão mostrava um botão flutuante com uma lista em
flyout, que não parecia uma sidebar nem mantinha os sites visíveis. A fonte
dependia apenas de fallbacks do sistema.

**Alternativas consideradas:**

- Manter o botão flutuante e ajustar apenas cores/tamanhos: não atende ao pedido
  de uma faixa vertical com os sites sempre visíveis.
- Sidebar de altura total com ícones e rótulos, além de tipografia local: mantém
  o acesso direto e a apresentação consistente em diferentes sistemas.
- Fonte hospedada remotamente: pode falhar offline e cria requisições externas.

**Decisão escolhida:** Mostrar uma sidebar vertical fixa, de altura total, no
lado direito, com itens salvos em lista e ações no rodapé. Permitir recolhê-la
para uma única seta de reabertura no centro, sem fundo de faixa; reservar 26 px
no layout para não encobrir o conteúdo. Distribuir Inter localmente em WOFF2 sob
a SIL Open Font License.

**Responsável pela decisão:** Usuário solicitou uma sidebar/strip real e uma
fonte mais moderna; detalhes visuais são uma implementação operacional.

**Justificativa:** Os pins ficam visíveis sem abrir um menu e a tipografia fica
consistente sem depender de uma rede ou fonte já instalada.

**Consequências positivas:** Apresentação consistente e acesso direto aos sites;
sem requests de fontes externas.

**Consequências negativas:** A sidebar cobre uma faixa de 82 px da página; o
arquivo de fonte e sua licença passam a fazer parte do pacote.

**Impacto no projeto:** `src/content.js`, `src/popup.css`, `manifest.json` e
`src/assets`.

**Referências:**

- https://fonts.google.com/specimen/Inter
- https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt

## ADR-006 — Ícone visual, favicons reais e largura reservada no layout

**Status:** Parcialmente substituída por ADR-007 (método de favicon); ícones e
reserva de layout permanecem ativos.
**Data:** 2026-12-12

**Problema:** Iniciais genéricas tornam os pins difíceis de reconhecer, e a
sidebar fixa por cima da página pode encobrir conteúdo.

**Alternativas consideradas:**

- Manter iniciais e o overlay atual: simples, mas não satisfaz a identificação
  nem evita a sobreposição visual.
- Usar `favIconUrl` da aba remetente e reservar largura no layout raiz: simples,
  mas a imagem direta pode ser bloqueada pela CSP da página.
- Buscar um favicon por serviço externo: adicionaria dependência e compartilharia
  navegação com terceiros.

**Decisão escolhida (original):** Distribuir ícones PNG da extensão nos tamanhos
padrão, usar `favIconUrl` fornecido pelo Chrome e exibir a inicial se a imagem
falhar. Enquanto a sidebar estiver visível, reservar 82 px no lado direito da
área de layout da página e remover a regra ao ocultá-la.

**Responsável pela decisão:** Usuário solicitou ícones reais e que o conteúdo da
página não ficasse coberto.

**Justificativa:** O browser já conhece o favicon; reduzir a largura disponível
faz o layout normal fluir ao lado da sidebar.

**Consequências positivas:** Pins reconhecíveis e menos conteúdo sob a sidebar.

**Consequências negativas:** Elementos `position: fixed` que usam diretamente a
viewport podem não responder ao padding do documento; esses elementos continuam
sob controle do site. Favicon pode ser bloqueado pela CSP, caso em que a inicial
é usada.

**Impacto no projeto:** Manifesto/ícones, modelo de pins, content script,
armazenamento local e documentação de limites.

## ADR-007 — Chrome Favicon API para imagens dos pins

**Status:** Aprovada
**Data:** 2026-12-12

**Problema:** A URL direta de favicon pode estar ausente na aba ou ser bloqueada
pela política CSP da página, fazendo o pin exibir somente a inicial.

**Alternativas consideradas:**

- Manter `favIconUrl` como imagem remota: não é consistente em páginas com CSP
  restritiva.
- Buscar ícones por um serviço externo: compartilha os sites salvos com terceiros.
- Usar o recurso `_favicon/` do Chrome e torná-lo acessível ao content script:
  entrega a imagem através da origem da extensão.

**Decisão escolhida:** O service worker consulta a Chrome Favicon API `_favicon/`
e envia os bytes PNG ao content script, que os desenha em canvas. Solicitar a
permissão opcional `favicon` explicitamente no popup e manter iniciais se o
usuário negar ou se Chrome não retornar um ícone.

**Responsável pela decisão:** Usuário solicitou que os pins mostrassem seus
ícones reais após o primeiro método continuar mostrando iniciais.

**Justificativa:** É o mecanismo oficial do Chrome para buscar favicons em
extensões e para exibi-los em content scripts; não requer serviço de terceiros.

**Consequências positivas:** A imagem não é requisitada pelo DOM do site, então
não depende da CSP `img-src` visitada; a permissão pode ser concedida
separadamente.

**Consequências negativas:** O Chrome mostra a permissão “Read the icons of the
websites you visit”; sem ela, os pins usam iniciais.

**Impacto no projeto:** `manifest.json`, popup de permissões, service worker,
content script e documentação de privacidade.

**Referências:**

- https://developer.chrome.com/docs/extensions/how-to/ui/favicons
- https://developer.chrome.com/docs/extensions/reference/permissions-list
