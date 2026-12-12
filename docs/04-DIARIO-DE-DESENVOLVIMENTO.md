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
