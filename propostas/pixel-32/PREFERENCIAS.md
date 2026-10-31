# Codex Pulse: estudo de pixel art

Pedido de Bali em 2026-10-30: mudar o título da aba de “Uso restante” para “Codex Pulse”, redesenhar o bonequinho com estética de 32 bits e preparar HTML para os próximos ajustes de interface.

A primeira proposta interpreta a estética retrô com um desenho de 32 × 32 pixels, sem confundir esse tamanho com profundidade de cor. Preserva azul, visor de terminal, coroa no coordenador e minis sem coroa. O desenho é feito em SVG com coordenadas inteiras, sem imagens remotas.

## Revisão visual

Abrir `index.html` diretamente. É autocontido e funciona offline. Tem 13 estados selecionáveis, 12 expressões na galeria, temas claro/escuro, controles de uso/contexto, 0 a 6 subagentes simulados, recolhimento da lista, três larguras e pausa do movimento.

O painel dentro do HTML deriva da interface real em `plugins/usage-panel/ui/main.html`, com substituição visual do mascote e pequenos ajustes de dimensão e superfície. A ponte MCP é simulada pela página; não lê a conta nem executa ferramentas reais. Os controles do estudo não entram no produto.

## Fontes e verificação

- `mascot.mjs`: desenho do personagem e expressões.
- `build-preview.mjs`: incorpora a interface atual e gera `index.html`. Executar `node propostas/pixel-32/build-preview.mjs` na raiz do projeto.
- `verify.mjs`: conferência de estados, temas, larguras, subagentes, movimento reduzido, pausa, ausência de erros e de rede. Usa Playwright externo ao projeto, via `PULSE_PLAYWRIGHT` (URL do módulo); `PULSE_BROWSER` permite informar o executável do navegador.
- `verification.json`: resultado da conferência; capturas `desktop-dark.png`, `desktop-light.png`, `panel-dark.png`, `panel-light.png`, `mobile-dark.png` e `expressions.png`.

Os 36 testes existentes do projeto passaram. O navegador foi conferido em modo headless, em dois temas, três larguras de painel (280, 360 e 440 px) e quatro viewports menores (320, 390, 640 e 800 px), sem rolagem horizontal. Não houve teste em celular físico nem na webview real do Codex.

## Estado da integração

O nome foi corrigido no manifesto, no título da ferramenta/recurso MCP, no HTML, na orientação de abertura e na documentação. Os identificadores técnicos `usage-panel`, `get_usage` e `ui://usage-panel/main.html` foram preservados. As alterações locais preexistentes da 0.4.2 também foram preservadas.

O mascote em pixels está somente nesta proposta. A instalação ativa, a publicação e o cache do aplicativo não foram alterados. Próximo passo: Bali revisar o HTML e indicar os demais ajustes de interface; depois integrar a versão visual escolhida e conferir no host real.
