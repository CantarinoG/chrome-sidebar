# 01 — Planejamento

## Objetivo

Criar uma extensão do Chrome que permita salvar sites em uma faixa lateral
injetada nas páginas e abrir um site salvo em Split View, ao lado da página
atual. Ao fechar o Split View, a aba do site salvo continua aberta para que a
próxima abertura reutilize a mesma sessão de navegação.

## Problema

Alternar repetidamente entre uma página de trabalho e um site de referência
interrompe o fluxo. Fechar uma divisão não deveria descartar a página auxiliar
nem seu estado de navegação.

## Requisitos funcionais

### Originais (fornecidos pelo usuário)

- Exibir uma faixa à direita de páginas abertas do Chrome para salvar e acessar
  sites.
- Ao escolher um site salvo, abrir sua aba ao lado da aba atual.
- Mover a faixa para a área da página auxiliar enquanto a divisão está aberta.
- Ao fechar a divisão, manter a aba auxiliar aberta, marcada como aba fixada do
  Chrome, e reutilizá-la na próxima abertura.
- Permitir adicionar sites à faixa.

### Decisões de escopo para o MVP (aprovadas pelo usuário)

- Usar Manifest V3, JavaScript sem framework e sem etapa de compilação.
- Usar a Split View nativa do Chrome 155+; sem fallback de janela/iframe.
- Solicitar acesso opcional a HTTP/HTTPS de todos os sites para habilitar a
  faixa automática.
- Solicitar a permissão opcional `favicon` para mostrar os ícones de site do
  Chrome; se negada, manter iniciais como fallback.
- Ao dividir, desafixar temporariamente a aba auxiliar porque o Chrome exige
  que ambas as abas de um Split View tenham o mesmo estado de fixação. Ao
  desfazer a divisão, fixá-la novamente.
- “Persistente” no MVP significa preservar a aba e sua sessão ao fechar apenas
  a divisão, na mesma sessão do navegador. A restauração após reiniciar o
  navegador depende da restauração de sessão do Chrome e não é garantida pelo
  MVP.

## Requisitos não funcionais

- Funcionar como extensão Manifest V3 no Chrome 155 ou posterior.
- Armazenar a lista de sites salvos localmente, sem servidor ou conta.
- Pedir somente as permissões necessárias e explicar o acesso amplo a sites.
- Não carregar os sites salvos em iframes.
- Manter o conteúdo normal da página fora da faixa de 82 px ocupada pela sidebar.
- Permitir recolher a sidebar para uma alça estreita e restaurá-la sem perder
  acesso aos sites salvos.
- Não injetar a faixa em páginas internas/restritas do Chrome.
- Manter a implementação pequena, compreensível e sem dependências de runtime.

## Regras de negócio

1. Um site salvo é uma entrada persistente da extensão (URL inicial, rótulo e
   identidade), não uma cópia do conteúdo do site.
2. Uma entrada pode ter no máximo uma aba auxiliar viva por janela do Chrome.
3. Ao abrir uma entrada, reutilizar sua aba auxiliar existente se ainda estiver
   aberta; caso contrário, criar uma nova.
4. A aba auxiliar fica fixada no Chrome quando não está em Split View.
5. Antes de criar o Split View, a extensão desafixa e posiciona abas adjacentes;
   ambas ficam temporariamente não fixadas enquanto divididas.
6. Ao detectar que o par foi desfeito, restaurar a fixação da aba auxiliar.
7. A faixa aparece em páginas HTTP/HTTPS após concessão do acesso opcional.
   Páginas internas e páginas para as quais o Chrome bloqueia extensões ficam
   fora do escopo.
8. Se as duas abas estiverem em grupos diferentes, não alterar os grupos
   silenciosamente: explicar que o usuário precisa colocá-las no mesmo grupo ou
   remover uma delas do grupo antes de dividir.

## Tecnologias e arquitetura planejadas

- Chrome Extension Manifest V3.
- JavaScript nativo, HTML e CSS.
- Tipografia Inter distribuída localmente sob SIL Open Font License; sem
  requisições de fontes externas.
- Favicon do Chrome obtido pelo endpoint `_favicon/` com permissão opcional;
  fallback para inicial quando não autorizado ou indisponível.
- Content script: desenha e controla a faixa nas páginas permitidas.
- Service worker: permissões, armazenamento, procura/criação/movimentação de
  abas e operações Split View.
- `chrome.storage.local`: lista de entradas salvas e metadados necessários.
- Chrome Tabs Split View API (Chrome 155+): parear e desparear abas.
- Testes com `node:test` para lógica pura e verificações estáticas do manifesto.

## Fluxo de interface proposto

- Um clique no ícone da extensão oferece habilitar a faixa, solicitando acesso
  opcional a sites se ainda não concedido.
- A faixa oferece “salvar página atual”, lista de sites e remoção de entradas.
- Em páginas comuns, a faixa aparece no lado direito.
- Ao abrir um site salvo, a faixa some da página principal e aparece na página
  auxiliar dividida; fechar a divisão a devolve à página principal.

## Etapas

1. Registrar requisitos, arquitetura aprovada e restrições.
2. Criar a base Manifest V3, ação para conceder acesso e persistência dos sites.
3. Implementar a faixa injetada e operações de salvar/remover.
4. Implementar abertura/reutilização de abas, Split View e restauração da
   fixação ao fechar a divisão.
5. Testar lógica, manifesto e fluxo em Chrome compatível; documentar limitações.

## Critérios de conclusão do MVP

- O usuário consegue habilitar o acesso e ver a faixa em páginas permitidas.
- O usuário consegue salvar e remover páginas.
- Selecionar um site abre ou reutiliza a aba auxiliar em Split View.
- A faixa fica na página auxiliar durante a divisão.
- Fechar a divisão mantém a aba auxiliar aberta e a fixa novamente.
- Reabrir o mesmo site reutiliza a aba viva, preservando seu estado de navegação.
- Testes automatizados e instalação manual estão documentados; falhas ou
  limitações de validação real no Chrome são explicitadas.

## Riscos e limites conhecidos

- O Split View programático requer Chrome 155+.
- Alguns componentes `position: fixed` de sites podem continuar ancorados à
  viewport, embora o layout normal tenha sua largura reduzida pela sidebar.
- A concessão de acesso a todos os sites é ampla e deliberadamente opcional.
- Sites restritos pelo navegador não permitem a faixa.
- O Chrome exige estados de fixação iguais dentro de uma divisão. A fixação
  nativa será temporária e restaurada ao sair da divisão.
- Abas em grupos diferentes não podem ser pareadas sem alterar a organização
  existente; o MVP recusa esse caso sem modificar as abas.
- Fechar a aba auxiliar intencionalmente encerra sua sessão viva; o próximo
  clique criará uma nova aba na URL salva.
- Persistir o mesmo documento ativo através do reinício do navegador não é
  garantido nesta primeira versão.
