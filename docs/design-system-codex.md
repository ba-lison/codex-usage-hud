# Design system do Codex para o Codex Usage HUD

**Fonte:** CSS do renderer do Codex Desktop **26.1111.2228.0** (Windows, `app.asar`), extraído em **2026-11-16** com `preview/tools/extract-codex-css.mjs`. O CSS bruto fica em `preview/.codex-css/` (ignorado pelo Git) e não é redistribuído. Só os valores estão em `preview/tokens.css`.

**Status:** prévia. Nada daqui está no plugin instalado.

## Como o painel resolve um token

```
--cp-text: var(--color-text-primary, var(--codex-text));
            └ variável enviada pelo host   └ valor extraído do Codex
```

- `--codex-*`: valores extraídos. Prefixo próprio para não colidir com o que o host injeta.
- `--cp-*`: tokens que o painel usa. Cada um tenta primeiro o nome do padrão MCP Apps (`--color-background-primary`, `--color-text-secondary`, `--font-sans`, `--border-radius-md`, `--shadow-sm`…) e cai para `--codex-*`.
- Tema: `light-dark()` + `color-scheme` (`data-theme="light|dark"` no `<html>`). O plugin já decide o tema por `hostContext.theme` e, sem ele, por `prefers-color-scheme`.

**Inferido, não verificado:** quais variáveis o Codex de fato envia em `hostContext.styles.variables`. Os nomes usados são os do padrão MCP Apps. O `applyTheme()` do plugin 0.4.3 só aceita chaves `--color-*`, `--font-*` e `--border-radius-*`; `--shadow-*` seria descartado. Confirmar no host real antes da implementação.

## Cores (extraídas)

O app tem duas famílias de superfície. A prévia usa a família `--color-surface` (valores do brief, confirmados no CSS). A casca principal do app usa `--app-color-background-surface`, um pouco mais escura no tema escuro.

| Token | Claro | Escuro | Origem |
|---|---|---|---|
| `--codex-surface` | `#fff` | `#212121` | `--color-surface` |
| `--codex-surface-secondary` | `#e8e8e8` | `#303030` | `--color-surface-secondary` |
| `--codex-surface-tertiary` | `#f3f3f3` | `#414141` | `--color-surface-tertiary` |
| `--codex-text` | `#0d0d0d` | `#fff` | `--color-text` |
| `--codex-text-secondary` | `#5d5d5d` | `#cdcdcd` | `--color-text-secondary` |
| `--codex-text-tertiary` | `#8f8f8f` | `#afafaf` | `--color-text-tertiary` |
| `--codex-text-info` | `#3a83f7` | `#63a8f8` | `--color-text-info` |
| `--codex-border` | `#0000001a` | `#ffffff26` | `--color-border` |
| `--codex-border-heavy` | `#00000026` | `#fff3` | `--color-border-heavy` |
| `--codex-border-light` | `#0000000d` | `#ffffff0d` | `--color-border-light` |
| `--codex-ring` | `#00000026` | `#fff3` | brief (`--color-ring`) |
| `--codex-ghost-hover` | `#0000000d` | `#ffffff1a` | `--color-background-primary-ghost-hover` |
| `--codex-text-success` | `#00a240` | `#40c977` | `--app-color-text-success` (green-500 / green-300) |
| `--codex-text-warning` | `#e25507` | `#ff8549` | `--app-color-text-warning` (orange-500 / orange-300) |
| `--codex-text-error` | `#e02e2a` | `#ff6764` | `--app-color-text-error` (red-500 / red-300) |
| `--codex-accent` | `#0285ff` | `#339cff` | blue-400 / blue-300 (paleta padrão) |
| `--codex-caution` | `#ffc300` | `#ffd240` | `--app-color-accent-yellow` |

Casca do app, para referência (não usada como fallback):

| Token do app | Claro | Escuro |
|---|---|---|
| `--app-color-background-surface` | `#fff` (gray-fixed-0) | `#181818` (gray-fixed-900) |
| `--app-color-background-elevated-primary-opaque` | `#fff` | `#282828` |
| `--app-color-text-foreground` | `#1a1c1f` | `#dfdfdf` |
| texto secundário / terciário | foreground 70% / 50% | branco 70% / 50% |
| `--app-color-border` | foreground 8% | branco 8% |

**Observação:** o CSS traz vários temas de cor (paletas alternativas com `--color-accent` diferente). Os valores acima são os do tema padrão. Os demais foram ignorados.

**Azul `#90b7f5`:** não é usado. Barras de uso ficam neutras (`--cp-text-2`); aviso e perigo usam `--cp-warning` e `--cp-danger`; o azul de destaque só aparece em foco e na barra de entrada nova.

### Derivados (inferidos)

| Token | Regra | Por quê |
|---|---|---|
| `--cp-card` | texto 3,5% sobre a superfície | `surface-secondary` escuro (`#303030`) pesa demais num painel estreito |
| `--cp-track` | texto 10% | trilha visível nos dois temas sem nova cor |
| `--cp-warning-bg` / `--cp-danger-bg` | status 10% | o app usa `*-a50` com a mesma ideia; o valor exato é inferido |

## Tipografia

| Token | Valor | Origem |
|---|---|---|
| família | `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | `--font-sans-default` (no Windows resolve para Segoe UI) |
| mono | `ui-monospace, "SFMono-Regular", "SF Mono", Menlo, Consolas, …` | `--font-mono-default` |
| `text-2xs` | 10 / 14 px | `--font-text-2xs-*` |
| `text-xs` | 12 / 16 px | `--font-text-xs-*` |
| `text-sm` | 14 / 20 px | `--font-text-sm-*` |
| `text-md` | 16 / 24 px | `--font-text-md-*` |
| `heading-xs` | 16 / 24 px, 600 | `--font-heading-xs-*` |
| small caps md | 11 / 15 px, 600, tracking .65px | `--font-small-caps-md-*` |
| pesos | 400 / 500 / 600 / 700 | `--font-weight-*` |

**Inferido:** o painel usa 13 px como corpo (entre `xs` e `sm`) para caber em 319 px. Número de destaque em 22 px/600 com `tabular-nums`. Títulos de seção em small caps md.

## Espaçamento, raios, sombras

- Unidade: `--spacing: 4px`. O painel usa múltiplos: 6, 8, 10, 12, 14, 18.
- Raios (`--radius-*`, × `--corner-radius-scale` = 1): `xs 4` · `sm 6` · `md 8` · `lg 10` · `xl 12` · `2xl 16` · `full 9999`.
- Sombras: `sm 0 1px 2px -1px #00000014` · `md 0 2px 4px -1px #00000014` · `lg 0 4px 8px -2px #0000001a` · `hairline 0 0 0 1px var(--color-border-subtle)`.
- O app define `--shadow: none` no tema padrão. O painel não usa sombra em cartões; só no botão ativo do seletor segmentado.

## Padrões de componente

| Componente | Regra |
|---|---|
| Estrutura do painel | cabeçalho da conversa (ponto de status, título 15/600, linha "modelo · effort · projeto") e cartões verticais com 10 px entre eles, como no AGY Usage HUD, mas com tokens do Codex |
| Cartão | `--cp-card`, borda 1px `--cp-border-light`, raio `xl` (12); corpo com padding 12 |
| Cabeçalho de cartão | 42 px de altura: ícone de traço 16 px (`--cp-text-2`), título 13/600, meta 11,5 px à direita com reticências; pílula opcional (ex.: subagentes `2/2`) |
| Cartão colapsável | o cabeçalho inteiro é um botão com `aria-expanded`/`aria-controls` e chevron 16 px (aberto ▾, fechado ›); o meta resume o conteúdo quando fechado. Só Subagentes é colapsável e começa aberto. Conta e Contexto não têm chevron |
| Número grande | contexto 24/600, janelas da conta 20/600, com `tabular-nums` |
| Linha de subagente | compacta por padrão, grade fixa `40 · 1fr · 34 · 34 · 24` (gap 6): recorte 40×34 da cabeça do sprite 1×, nome · papel sobre ponto + atividade, contexto % e tempo à direita (`tabular-nums`), chevron. O chevron (`aria-expanded`, `aria-controls`, title "Mostrar/Ocultar detalhes de …") abre tarefa, tokens, modelo, trilha de 4 px e a parada da prévia; estado por id, mantido na atualização de 5 s |
| Divisor | 1px `--cp-border-light`; entre itens do mesmo cartão |
| Trilha de progresso | 6px (4px nos subagentes), raio `full`, fundo `--cp-track`; preenchimento neutro, `warning` ≥ 75%, `danger` ≥ 90%; sem dado = trilha tracejada, nunca zero |
| Marcas de faixa | traço de 1px em 50% e 75% na trilha de contexto |
| Pílula | 20px de altura, raio `full`, fundo `--cp-track`, 11px/600; ponto de status 7px |
| Botão (ícone) | 28×28, raio `md`, fundo transparente, hover `--cp-hover` |
| Seletor segmentado | fundo `--cp-track`, item ativo `--cp-bg` + `shadow-sm` + hairline |
| Aviso | linha com ícone 14px; `warning`/`danger` com fundo 10%; nota discreta sem fundo em `--cp-text-3` |
| Comprimir Conta/Contexto | botão de 26 px com chevron no cabeçalho (`aria-expanded`, `aria-controls`, title "Comprimir/Expandir conta|contexto"); estado por cartão, padrão aberto, guardado em variável e mantido na atualização de 5 s. Compacto: cabeçalho 36 px e grade única por cartão (linhas com `display: contents`), grade com width 100% e colunas 52 · 30 · minmax(36px, 1fr) (barra com 4 px de folga antes) · 4+1+4 · 64 · 8 · 60: `rótulo · % (à direita) · barra flexível │ em … (à esquerda) · hora (coluna de 60 px = maior horário, alinhada à esquerda logo depois do ponto)`; tokens do Contexto na mesma coluna, à esquerda, em milhares inteiros (147k / 475k) em 11/10 px, `tabular-nums`; hora antes da data: hoje só `14:08`; outro dia `09:00 - 23/11`, `00:00 - 03/12` (sem dia da semana nem "amanhã"); sem janela de 5 h, uma linha só. Contexto usa as mesmas três primeiras colunas, tokens à direita ou `rótulo · % · barra · usado/limite` (Contexto); mesmo fundo e borda |
| Sem versão compacta | o painel é sempre completo. Um resumo só faria sentido acima da barra de contexto, o que o Codex não permite |
| Controle indisponível | botão tracejado, `disabled`, cursor `not-allowed`, com texto "indisponível no plugin"; só existe na prévia |

## Mascote

É o personagem do Codex, de frente e simétrico: cabeça de nuvem azul, tela grande com `>_`, braços e pernas pequenos, `>-` no peito. A silhueta vem da célula (0,0) do sprite original `plugins/usage-panel/ui/codex.webp` (8 × 11 células de 192 × 208), reduzida 4× por média de área e quantizada por `preview/tools/derive-from-original.mjs`. Em `preview/mascot.js` a metade direita é espelhada, para tirar a leve rotação da célula. O tronco, os braços e as pernas vêm dessa base.

**Cabeça de nuvem:** a redução 4× apagava os lóbulos do original e deixava a cabeça com cara de retângulo arredondado. Por isso a cabeça é desenhada por círculos: lóbulos distribuídos sobre uma elipse (topo, dois de cada lado e base mais achatada), com entalhes de cerca de 2 px, simétrica e mais larga que alta (40×31, contra 36 px de corpo). O miolo é liso (claro em cima, médio embaixo) e só a borda de baixo de cada lóbulo escurece. A tela é grande e arredondada (22×14, cantos de raio 3). A âncora da coroa é recalculada a partir do topo da nova cabeça; a grade continua 64×56.

**Rig em camadas** (substitui a pose estática com acessório flutuando):

| Camada | Comportamento |
|---|---|
| Pernas | fixas no chão; esticam quando o corpo sobe |
| Tronco | sobe e desce 0–3 px (bob) |
| Cabeça | acompanha o tronco e inclina ±1–2 px |
| Braços | poses `down`, `hold` (segurando à frente), `out` (abertos), `head` (mãos na cabeça), `chin` (mão no queixo), com deslocamento por quadro |
| Acessório | preso na mão direita (canto inferior esquerdo na mão, mão desenhada por cima); balões presos à cabeça; a folha do "Editando" fica à frente do corpo e o lápis está na mão |
| Coroa | base ancorada no centro medido do topo da cabeça em cada quadro (Δ = 0 em todos os quadros, conferido); o topo balança ±1 px |

Cada estado tem 3–6 quadros com o corpo visivelmente diferente (conferido pelo verify). Troca de estado: 160 ms, `steps(4)`, achatamento vertical para 0,88 e deslize de 3 px. Movimento reduzido mostra só o quadro 0 e desliga a transição. Não há flutuação por CSS: o bob está nos quadros.

20 estados: os 19 anteriores e `compacting` (Compactando contexto), necessário para o evento `context_compacted`. Hooks: `docs/hooks.md`.

Paleta fixa de 8 cores, independente do tema: `#101c3a` contorno, `#203060` tela, `#3e5ece` sombra, `#527cf0` azul médio, `#72a0ff` nuvem, `#6ee6f5` ciano do rosto, `#ffffff` brilho, `#f0be4a` coroa. Grade lógica 64×56, ampliação inteira com `image-rendering: pixelated` (1× nos subagentes, 2× na atividade, 1×/2×/3× na galeria). PNGs em `sprites/` (gerados por `node sprites/build-sprites.mjs`).

Não usamos gerador de sprites 3D (tipo SpriteCast): ele produz ciclos de jogo (andar, parado), depende de serviços externos e de uma pipeline Python/Playwright. A consistência entre quadros vem do rig: uma única base e camadas posicionadas por quadro.

**Limite conhecido:** no tema escuro, o contorno `#101c3a` some contra o fundo `#212121`. A galeria tem o controle **Contorno no escuro: Original / Claro** e um comparativo sobre `#212121`. "Claro" acrescenta um halo de 1 pixel lógico em `#9a9a9a` via `drop-shadow`. O padrão continua o original; a decisão fica com o Bali.

## O que foi extraído e o que foi inferido

- **Extraído do CSS:** todas as cores `--codex-*` de superfície, texto, borda e status; famílias de fonte; tamanhos `--font-text-*` e small caps; pesos; `--spacing`; raios; sombras; `--shadow: none` no tema padrão.
- **Do brief, confirmado no CSS:** a família `--color-surface` (`#fff/#212121` etc.).
- **Inferido:** `--cp-card`, `--cp-track`, fundos de aviso a 10%; corpo de 13 px; uso de 13/22 px; mapeamento para nomes MCP Apps; qual superfície o host usa na aba lateral (a casca do app é `#181818` no escuro, a família `surface` é `#212121`; a prévia segue o brief).
- **Não verificado:** a aparência real dentro da webview do Codex e quais variáveis o host envia.

## Ordem dos cartões

Painel curto: cabeçalho → atividade → Conta → Contexto → Subagentes. Último turno, Ferramentas MCP e Outras sessões saíram. A prévia ainda mostra a ordem do AGY (Subagentes antes de Conta). **Recomendação:** manter Conta e Contexto antes. São os blocos aprovados e sempre visíveis; com três ou quatro subagentes, a ordem do AGY empurra a Conta para baixo da primeira tela em 319–360 px.
