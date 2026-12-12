# 05 — Aprendizados

Este documento acompanha a implementação e usará exemplos do próprio projeto.

## 1. O que estamos construindo?

Uma extensão MV3 que acrescenta uma faixa de sites salvos às páginas permitidas
e abre esses sites como abas reais no Split View nativo do Chrome.

## 2. Como funciona (visão inicial)

O content script desenha a interface dentro da página. Ele envia ações ao
service worker da extensão; o service worker usa APIs privilegiadas do Chrome
para salvar entradas e administrar abas. O site salvo não é colocado em um
iframe.

## 3. Conceitos envolvidos

- **Manifest V3:** formato atual de extensões Chrome, que declara capacidades,
  permissões e arquivos.
- **Content script:** JavaScript executado em uma página permitida, em um
  contexto isolado do JavaScript do site.
- **Service worker:** processo sob demanda que recebe eventos e chama APIs do
  navegador; não se deve depender de memória global entre ativações.
- **Permissão de host opcional:** o usuário concede acesso a sites após uma ação
  explícita em vez de aceitar acesso amplo na instalação.
- **Split View:** disposição nativa de duas abas lado a lado; desfazer a
  disposição não fecha as abas.
- **Estado de aba fixada:** atributo do navegador sujeito a restrições da API de
  Split View; precisa ser restaurado ao terminar a divisão.

## 4. Decisões tomadas até agora

O usuário aprovou Manifest V3 e JavaScript sem framework, acesso opcional amplo,
Chrome 155+ e o comportamento de desafixar/refixar a aba auxiliar. O MVP
preserva a sessão enquanto a aba continua aberta, sem prometer recuperação
exata após reinício do navegador.

## 5. Alternativas consideradas

Iframes são bloqueados por políticas de muitos sites; janelas redimensionadas
são frágeis; a Split View nativa mantém abas interativas e é gerida pelo
navegador. O custo é exigir uma versão recente do Chrome.

## 6. O que deu certo?

`src/model.js` concentra validação de URL e operações da lista sem depender do
Chrome. Isso permitiu executar cinco testes rápidos com `node:test`.

O ciclo de abas também foi exercitado no Chromium 156 real: o Chrome criou o
Split View, manteve as duas páginas como abas, deixou ambas temporariamente não
fixadas e, ao desfazer o split, a extensão restaurou a fixação original. A
mesma aba auxiliar foi reutilizada na abertura seguinte.

Após feedback visual, o flyout foi substituído por uma sidebar fixa de altura
total com os sites diretamente visíveis. Inter é empacotada localmente com sua
licença, garantindo que a tipografia não dependa da instalação do usuário nem de
requisições externas.

O host usa `all: initial` inline para não herdar estilos do site visitado. Como
estilos inline vencem a regra `:host` do Shadow DOM, a fonte precisa ser definida
diretamente no elemento `.sidebar`, que está dentro do Shadow DOM.

Uma página pode bloquear imagens externas por CSP mesmo quando o content script
conhece seu favicon. A Chrome Favicon API (`_favicon/`) fornece os bytes pela
origem da extensão; o service worker envia os bytes ao content script, que os
desenha em um canvas. O uso requer a permissão opcional `favicon`. Se o usuário
negar ou o Chrome não encontrar uma imagem, a inicial continua como fallback.

Para a sidebar não cobrir o conteúdo normal, o content script injeta uma regra
temporária de layout no elemento `html`. Ela reduz o espaço disponível e é
removida ao ocultar a sidebar. Elementos fixos que usam a viewport podem ignorar
essa redução; este é um limite do modelo de sidebar injetada em páginas.

Uma alça de recolhimento precisa continuar reservando a largura que ainda ocupa.
O estado recolhido reduz o gutter para 26 px e deixa o controle de reabrir sempre
visível. Ícones SVG evitam variação de glifos entre fontes/sistemas.

Ao desfazer um Split View, chamar `chrome.tabs.unsplit()` apenas separa as abas;
não garante qual delas ficará selecionada. Por isso o service worker ativa
explicitamente a aba original depois de restaurar a pinagem, sem fechar a aba
auxiliar.

## 7. O que deu errado?

Durante o primeiro teste de agrupamento, o código tentou ler
`chrome.tabGroups.TAB_GROUP_ID_NONE`, mas `chrome.tabGroups` não estava exposto
sem pedir a permissão adicional. A API Tabs já retorna `groupId` como `-1` para
abas sem grupo; usar esse sentinel evitou uma permissão desnecessária.

Também descobrimos que desagrupar um grupo com apenas uma aba o elimina. Em vez
de perder o grupo do usuário, a extensão temporariamente inclui a outra aba no
mesmo grupo e desfaz essa alteração ao fechar a divisão. Duas abas em grupos
diferentes são recusadas sem alterações.

## 8. O que estudar para implementar isso?

- Manifestos e ciclo de vida de extensões MV3.
- Mensagens entre content scripts e service workers.
- Permissões de host e consentimento.
- Eventos e estados de `chrome.tabs`.
- APIs assíncronas e recuperação de estado.
- Testes de extensões com Chrome real e contexto de service worker.

## 9. Uso em projetos reais

Extensões reais frequentemente separam interface injetada de lógica com acesso
ao navegador. A separação reduz o que uma página visitada pode controlar e
centraliza operações sensíveis no service worker.

## 10. Exercícios

1. Acrescentar uma entrada de exemplo ao formato de armazenamento.
2. Explicar por que o content script não deve chamar diretamente APIs Tabs.
3. Desenhar os estados da aba auxiliar antes, durante e depois do Split View.
