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
