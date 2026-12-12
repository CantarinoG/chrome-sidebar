# 04 — Diário de desenvolvimento

## 2026-12-12 — Planejamento e aprovação do MVP

- **Objetivo:** traduzir a ideia do usuário em um primeiro escopo implementável.
- **Arquivos criados/modificados:** planejamento, ADRs, fluxo, aprendizados e
  README serão registrados nesta etapa.
- **Funcionalidades implementadas:** nenhuma; etapa de planejamento.
- **Decisões aprovadas:** Manifest V3, JavaScript sem framework, Split View
  nativa Chrome 155+, hosts opcionais HTTP/HTTPS, desafixar durante divisão e
  restaurar fixação após fechar, garantia de persistência limitada à sessão viva.
- **Problemas encontrados:** a API Split View requer o mesmo estado de fixação
  das duas abas; a permissões globais para hosts precisam de consentimento.
- **Soluções planejadas:** alternar temporariamente a fixação e usar hosts
  opcionais solicitados por uma ação do usuário.
- **Testes:** ainda não aplicável.
- **Pendências:** implementar e verificar o ciclo completo em Chrome 155+.
- **Próximos passos:** estrutura de extensão e fluxo de concessão de permissão.

## 2026-12-12 — Extensão MV3 e consentimento de acesso

- **Objetivo:** criar a extensão carregável e permitir que o usuário habilite ou
  remova o acesso opcional aos sites.
- **Arquivos criados:** `manifest.json`, `src/background.js`, `src/popup.html`,
  `src/popup.css`, `src/popup.js`.
- **Funcionalidades implementadas:** manifesto MV3, versão mínima Chrome 155,
  popup de consentimento, registro dinâmico do content script após consentir e
  injeção em páginas HTTP/HTTPS já abertas.
- **Problemas encontrados:** ainda não verificado em uma instância do Chrome.
- **Soluções aplicadas:** erros de injeção em páginas restritas são ignorados;
  o popup informa que páginas internas não são suportadas.
- **Testes realizados:** `node --check` em `src/background.js` e `src/popup.js`,
  validação do `manifest.json` com `python3 -m json.tool`; todos passaram.
  Chromium 156.0.8078.114 está instalado, portanto supera o mínimo planejado.
- **Pendências:** implementar conteúdo da faixa, pins e operações de abas.
- **Próximos passos:** validar scaffold e adicionar faixa com armazenamento.

## 2026-12-12 — Modelo local de sites salvos

- **Objetivo:** criar e validar o formato de dados para sites salvos e conectar
  as operações de salvar, listar e remover ao armazenamento da extensão.
- **Arquivos criados:** `src/model.js`, `tests/model.test.js`.
- **Arquivos modificados:** `src/background.js`.
- **Funcionalidades implementadas:** normalização/rejeição de URLs, rótulo com
  fallback de hostname, deduplicação e remoção por ID; handlers de mensagens
  persistem as entradas em `chrome.storage.local`.
- **Problemas encontrados:** nenhum nos testes executados.
- **Soluções aplicadas:** validação restrita a HTTP/HTTPS antes de persistir.
- **Testes realizados:** `node --test tests/model.test.js` (5 passaram);
  `node --check` nos scripts e validação JSON passaram.
- **Pendências:** a interface da faixa e o ciclo Split View ainda não estão
  ligados ao modelo.
- **Próximos passos:** construir a faixa injetada com Shadow DOM.

## 2026-12-12 — Faixa injetada e ciclo de Split View

- **Objetivo:** entregar a interação principal: salvar sites, abrir uma aba
  auxiliar reutilizável ao lado da atual e preservar abas/grupos ao fechar a
  divisão.
- **Arquivos criados:** `src/content.js`.
- **Arquivos modificados:** `src/background.js`, planejamento, fluxo, README e
  aprendizados.
- **Funcionalidades implementadas:** faixa isolada por Shadow DOM; salvar página
  atual; listar/remover sites; abrir ou reutilizar uma aba auxiliar; criar e
  fechar Split View; mover a faixa para a página auxiliar; manter a aba viva e
  restaurar seu estado de fixação; tratar fechamento manual de aba; armazenar
  referências de abas na sessão da extensão.
- **Problemas encontrados e soluções:**
  - `chrome.tabGroups` não está exposto sem a permissão própria. A implementação
    usa o sentinel documentado `groupId = -1` e operações de agrupamento na API
    `chrome.tabs`, sem pedir uma permissão adicional.
  - Desagrupar uma aba singleton remove o grupo. Para preservar um grupo, a
    implementação coloca temporariamente a outra aba nele e a retira ao fechar
    a divisão. Se ambas estiverem em grupos distintos, a operação é recusada
    sem alteração.
- **Testes realizados:**
  - `node --test tests/model.test.js`: 5 testes passaram.
  - `node --check` nos scripts e validação do manifesto passaram.
  - Chromium 156 em perfil de teste: Split View real criou duas abas com o mesmo
    ID de divisão e ambas temporariamente não fixadas; `tabs.unsplit` manual
    restaurou a fixação; reabrir reutilizou o mesmo ID de aba.
  - Chromium 156: grupo singleton do host foi restaurado, companion voltou sem
    grupo e fixado; fechar a aba companion durante a divisão restaurou o host.
  - A concessão de permissão e a renderização visual da faixa ainda precisam de
    validação manual em uma janela Chrome; o prompt interativo não é validável
    no modo headless.
- **Pendências:** validação visual e do consentimento de host em Chrome com UI;
  testar páginas restritas e abas em grupos diferentes.
- **Próximos passos:** revisão geral, teste final, criar PR e mesclar a branch.

## 2026-12-12 — Redesign da sidebar

- **Objetivo:** trocar o botão flutuante/flyout por uma sidebar vertical real e
  adotar uma fonte moderna e consistente.
- **Arquivos modificados:** `src/content.js`, `src/popup.css`, `manifest.json`,
  `README.md` e documentação arquitetural.
- **Arquivos adicionados:** `src/assets/Inter-Latin.woff2` e `src/assets/OFL.txt`.
- **Funcionalidades/visual implementados:** faixa fixa de altura total na borda
  direita; lista vertical de pins sempre visível; ícones com cores derivadas do
  URL; remover no hover/foco; ações Save/Close no rodapé; mensagens de estado
  fora da faixa; Inter local para sidebar e popup.
- **Problemas encontrados:** Inter não estava instalada no ambiente, então a
  declaração CSS anterior caía para uma fonte genérica.
- **Soluções aplicadas:** incluída a fonte WOFF2 latina e sua licença; o
  manifesto expõe somente esse arquivo para páginas HTTP/HTTPS, sem fontes
  externas. A revisão também identificou que `all: initial` inline no host
  impedia a fonte declarada em `:host` de ser herdada; a família foi aplicada
  diretamente à sidebar.
- **Testes realizados:** validação sintática de JS/manifesto; screenshot local de
  pré-visualização com pins de exemplo confirmou a faixa de altura total à
  direita sem abrir um flyout.
- **Pendências:** validar interação visual na janela Chrome real após conceder
  acesso aos sites.
- **Próximos passos:** revisão final, testes e PR com merge preservando commits.

## 2026-12-12 — Manter a aba original ativa ao fechar

- **Objetivo:** ao fechar o Split View, retornar o foco à página que o usuário
  estava lendo antes de abrir o site salvo.
- **Arquivos modificados:** `src/background.js` e documentação do fluxo.
- **Comportamento implementado:** depois de desfazer a divisão e restaurar os
  estados das abas, ativar a aba host original; a aba salva continua aberta e
  fixada. O mesmo vale ao fechar pelo controle nativo do Chrome ou ao fechar a
  aba companion.
- **Testes realizados:** Chromium 156 confirmou que tanto o botão Close da
  extensão quanto `tabs.unsplit()` ativam a aba host e deixam a companion aberta
  e fixada. Os 5 testes Node, `node --check`, validação JSON e `git diff --check`
  passaram.
- **Pendências:** nenhuma para esta alteração.
- **Próximos passos:** abrir PR, aguardar checks e mesclar preservando o commit.

## 2026-12-12 — Ícone da extensão, favicons e layout sem sobreposição

- **Objetivo:** adicionar identidade visual à extensão, identificar pins pelos
  favicons reais e não cobrir o fluxo de conteúdo normal das páginas.
- **Arquivos modificados:** `manifest.json`, `src/model.js`, `src/background.js`,
  `src/content.js`, testes e documentação.
- **Arquivos adicionados:** ícones PNG 16/32/48/128 px.
- **Comportamento implementado:** ícones Chrome padrão foram adicionados; cada
  pin consulta o recurso `_favicon/` e mantém a inicial como fallback. A
  permissão `favicon` é opcional e solicitada no popup. Um estilo temporário
  reserva 82 px à direita do layout e é removido quando a sidebar está
  oculta/desativada. O chevron recolhe a barra para uma alça de 26 px e ajusta
  a largura reservada; o controle de fechar Split View e a remoção dos pins
  usam SVGs explícitos em vez de glifos de fonte.
- **Testes realizados:** 7 testes Node passaram; JS, manifesto e
  `git diff --check` validados; Chromium 156 carregou o manifesto e uma página
  com CSP `img-src 'self'` confirmou que o canvas recebe o favicon 32×32 pela
  API e o layout reserva 82 px antes da sidebar. O preview também confirmou
  toggle 82 px ↔ 26 px, com a alça encostada à borda e o conteúdo refluindo.
- **Limites:** elementos `position: fixed` de alguns sites não consultam o
  tamanho do fluxo do documento e ainda podem se posicionar sob a sidebar.
- **Próximos passos:** executar testes finais, PR e merge.

## 2026-12-12 — Alça de recolhimento sem faixa

- **Objetivo:** deixar somente a seta de reabertura visível quando a sidebar
  estiver recolhida.
- **Arquivos modificados:** `src/content.js` e documentação visual.
- **Comportamento implementado:** a faixa, fundo, borda e sombra desaparecem no
  estado recolhido; permanece apenas a seta no centro. O gutter de 26 px continua
  reservado para a página não ficar sob o controle.
- **Testes realizados:** pré-visualização local confirmou que o gutter vai de
  82 px a 26 px e a seta fica alinhada à borda direita.
