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
Chrome. Isso permitiu executar cinco testes rápidos com `node:test` antes de
validar a extensão inteira no navegador.

## 7. O que deu errado?

Nenhum problema nos testes do modelo até agora. O fluxo completo de extensão
ainda precisa ser validado no Chrome.

## 8. O que estudar para implementar isso?

- Manifestos e ciclo de vida de extensões MV3.
- Mensagens entre content scripts e service workers.
- Permissões de host e consentimento.
- Eventos e estados de `chrome.tabs`.
- APIs assíncronas e recuperação de estado.

## 9. Uso em projetos reais

Extensões reais frequentemente separam interface injetada de lógica com acesso
ao navegador. A separação reduz o que uma página visitada pode controlar e
centraliza operações sensíveis no service worker.

## 10. Exercícios

1. Acrescentar uma entrada de exemplo ao formato de armazenamento.
2. Explicar por que o content script não deve chamar diretamente APIs Tabs.
3. Desenhar os estados da aba auxiliar antes, durante e depois do Split View.
