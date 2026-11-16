# Prévia do Codex Usage HUD: o que olhar

Abra direto no navegador (duplo clique). Não precisa de servidor nem de internet. Todos os dados são fictícios.

- Painel: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\index.html`
- Galeria do mascote: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\gallery.html`
- Capturas prontas: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\shots\`
- Tokens: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\preview\tokens.css`
- Design system: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\docs\design-system-codex.md`
- Sprites PNG: `C:\Users\aliso\orca\workspaces\codex-pulse\codex-usage-hud-visual\sprites\`

## Checklist

### Painel (`index.html`)
- [ ] Em **319 px**, nada corta nem rola para o lado. O canto superior direito da barra mostra "sem overflow horizontal".
- [ ] Claro e escuro parecem do Codex: cinzas, bordas finas, sem azul forte.
- [ ] Dá para separar sem esforço: **Conta** (limites), **Contexto** (esta conversa), **Último turno** (entrada nova, cache, saída, raciocínio) e **Ferramentas MCP**.
- [ ] Ferramentas MCP: o tamanho do schema aparece com ≈ e "estimativa" (o host não informa a contagem exata).
- [ ] Rodapé: "atualiza a cada 5 s".
- [ ] Cenário 2 diz "Janela de 30 dias" e não mostra janela semanal.
- [ ] Cenário 3 mostra o aviso de contexto alto sem gritar.
- [ ] Cenários 4 e 5: falta de dado aparece como "—" ou aviso, nunca como zero.
- [ ] Disposição em cartões, como no AGY: cabeçalho da conversa, atividade, Conta, Contexto, Subagentes, Último turno, Ferramentas MCP, Outras sessões.
- [ ] **Ocultar:** Último turno e Ferramentas MCP começam fechados; o chevron abre e fecha. Subagentes e Outras sessões também fecham. Conta e Contexto ficam sempre visíveis.
- [ ] Não existe mais versão compacta nem botão de recolher na aba.
- [ ] **Decidir a ordem:** botão "Ordem" na barra. Recomendo "Conta primeiro": com subagentes primeiro, a Conta sai da primeira tela (`shots\painel-360-subagentes-primeiro.png`).
- [ ] "Controle de parada (indisponível)" só aparece quando marcado, desabilitado e com aviso de que o plugin não terá isso.
- [ ] Textos curtos e naturais. Algo soa estranho?

### Mascote (`gallery.html`)
- [ ] **É o mesmo bicho do Codex?** Veja "Original × pixel novo" no topo da galeria (`shots\galeria-original-vs-pixel.png`): nuvem azul, tela com >_, braços e pernas pequenos.
- [ ] As 19 poses se distinguem pela tela e pelo acessório, sobre o corpo original (em pé, mão no queixo, pulo, mãos na cabeça).
- [ ] Legível em 1× (64×56), que é o tamanho nas linhas de subagente.
- [ ] A coroa é discreta; a variante de subagente fica bem sem ela.
- [ ] Movimento: flutua, pisca, troca de quadro. "Movimento reduzido" congela tudo.
- [ ] **Decidir:** no tema escuro o contorno azul-escuro some no fundo e os acessórios finos (ampulheta, terminal) perdem a borda. Na galeria, use "Contorno no escuro: Original / Claro" ou veja o comparativo sobre #212121 (`shots\galeria-contorno-comparativo.png`). O padrão é o original.

### Contexto
O robô de cabeça quadrada da rodada anterior foi descartado. Esta versão parte das células do sprite original reduzidas 4× e limpas em pixel art; só rosto, coroa e acessórios foram desenhados à parte.

## Como refazer
- Silhueta a partir do original (opcional, já embutida em `mascot.js`): `node preview/tools/derive-from-original.mjs`
- Sprites: `node sprites/build-sprites.mjs`
- Conferência e capturas (usa Playwright já instalado fora do projeto): defina `PULSE_PLAYWRIGHT` com a URL `file://` do `index.mjs` do pacote e rode `node preview/tools/verify-preview.mjs`. O resultado fica em `preview/shots/verificacao.txt`.
