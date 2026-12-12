# 03 — Fluxo do sistema

## Arquitetura planejada

```mermaid
flowchart LR
    U[Usuário] -->|clica na ação| A[Popup / ação da extensão]
    A -->|pede permissão| P[Chrome Permissions API]
    P -->|acesso concedido| SW[Service worker MV3]
    SW -->|registra script| CS[Content script]
    CS -->|renderiza e envia ações| SW
    SW -->|salva pins| ST[(chrome.storage.local)]
    SW -->|cria/reutiliza/desafixa/move| T[Chrome Tabs API]
    T -->|cria/desfaz Split View| SV[Chrome Split View]
    T -->|eventos de estado| SW
    SW -->|estado da faixa| CS
```

## Componentes

- **Ação/popup da extensão:** dá ao usuário uma ação explícita para habilitar o
  acesso aos sites e explica o estado da permissão.
- **Content script:** injeta uma sidebar vertical fixa e de altura total na
  página HTTP/HTTPS, reserva sua largura no layout, permite recolher/mostrar a
  sidebar, lista entradas, solicita
  salvar/remover/abrir e mostra o controle para fechar a divisão. O Shadow DOM
  isola a aparência da página.
- **Service worker:** único componente que orquestra permissões, armazenamento,
  abas e ciclo de vida do Split View. Não depende de permanecer ativo; eventos
  da extensão reativam-no.
- **`chrome.storage.local`:** mantém a lista de sites e metadados próprios da
  extensão.
- **Fonte Inter local:** arquivo WOFF2 empacotado com a extensão; evita pedidos
  de fontes a terceiros e usa fallback do sistema para glifos não incluídos.
- **API Favicon do Chrome:** fornece PNGs via recurso da própria extensão
  (`_favicon/`) após permissão opcional `favicon`; o service worker envia os
  bytes ao content script, que os desenha em canvas para não depender de
  `img-src` da página.
- **Modelo puro (`src/model.js`):** valida/normaliza URLs e aplica as operações
  de lista; não depende de APIs do Chrome, por isso pode ser testado no Node.
- **Chrome Tabs API:** cria, localiza, move, fixa/desafixa e observa abas.
- **Chrome Split View API:** pareia duas abas reais e remove o pareamento sem
  fechar nenhuma delas.

## Fluxo: habilitar faixa

1. Usuário clica no ícone da extensão.
2. Se necessário, a ação solicita acesso opcional a páginas HTTP/HTTPS e
   permissão opcional para ícones de sites.
3. Após consentimento, o service worker registra o content script para páginas
   correspondentes.
4. O content script injeta uma faixa isolada do JavaScript da página.

## Fluxo: salvar página

1. Usuário escolhe “salvar página atual” na faixa.
2. O service worker usa URL e título da aba remetente (não valores enviados pela
   página); o ícone não é obtido da página visitada.
3. O service worker valida e grava uma entrada em `chrome.storage.local`.
4. A lista atualizada é enviada à faixa.

## Fluxo: abrir e fechar uma divisão

1. O usuário escolhe uma entrada salva.
2. O service worker encontra a aba auxiliar viva ou cria uma com a URL salva.
3. Se a aba auxiliar estava fixada, remove temporariamente a fixação.
4. Garante que ambas tenham o mesmo grupo: se apenas uma estiver em um grupo,
   coloca a outra temporariamente nesse grupo; se estiverem em grupos distintos,
   recusa a operação sem alterar abas.
5. Move as abas para posições adjacentes e cria o Split View.
6. A faixa é exibida na página auxiliar; a instância na página principal é
   ocultada.
7. Quando o usuário fecha a divisão (pela faixa ou pela interface do Chrome), o
   service worker detecta que o par deixou de estar dividido.
8. A aba auxiliar continua aberta e é fixada novamente; a faixa reaparece na
   página principal, e a página principal volta a ser a aba ativa.
9. Na próxima abertura, o service worker reutiliza a mesma aba enquanto ela
   existir.

## Persistência e erros

- Lista de sites: armazenamento local da extensão, sobrevive a reinícios.
- Sessão viva da aba: o próprio Chrome mantém estado enquanto a aba não é
  fechada.
- ID da aba: identidade temporária da sessão do navegador; não é garantia de
  identidade após reiniciar.
- Falha ao criar Split View: comunicar erro à faixa e evitar fechar a aba.
- Permissão negada ou retirada: não injetar; mostrar como habilitar acesso pela
  ação da extensão.
- Página restrita pelo Chrome: faixa ausente, sem tentar contornar a restrição.
- Layout: quando visível, uma regra temporária reserva 82 px à direita no layout
  da página; ela é removida quando a faixa fica oculta ou desativada. Elementos
  posicionados diretamente em relação à viewport podem não acompanhar a redução.
- Sidebar recolhida: mostra somente uma seta transparente centralizada para
  reabrir e reserva 26 px no layout para que o conteúdo não fique sob a seta.
- Ícones: com a permissão `favicon`, o service worker consulta `_favicon/` com
  a URL salva; o content script desenha o PNG em canvas. Sem permissão ou sem
  resultado, a inicial fica visível.
