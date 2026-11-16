# Tarefa visual: prévia do Codex Usage HUD

## Papel desta tarefa

Você é o worker visual. O coordenador está na worktree `codex/codex-usage-hud` do repositório `codex-pulse`. Esta tarefa produz **apenas a prévia visual e o design system**. A implementação no plugin vem depois, somente após o Bali aprovar a prévia.

O Bali é visual. A prévia precisa ser abrível diretamente, parecer nativa dentro do Codex Desktop e mostrar o painel em 319, 360 e 420 px, nos temas claro e escuro, com dados fictícios.

## Contexto do produto

O Codex Usage HUD é um plugin MCP local para o Codex Desktop. Ele abre na aba lateral da conversa (não existe faixa acima do prompt). O painel mostra:

- atividade da conversa com um mascote em pixel art;
- janelas de limite da conta (5 horas, semanal ou 30 dias, conforme o que a conta devolver), com horário de renovação e contagem regressiva;
- contexto da conversa (usado/limite, livre, aviso por faixa);
- detalhamento do último turno (entrada nova, cache, saída, raciocínio) e ferramentas MCP;
- subagentes da conversa (nome/papel, modelo, atividade, tarefa, contexto, consumo, tempo);
- outras sessões com atividade recente (somente leitura);
- estados de erro, ausência de telemetria, concluído e interrompido.

O painel é **somente leitura**. Não existe botão de parar funcional: o app-server do desktop não expõe um canal de controle ao plugin. A prévia pode mostrar um controle desabilitado apenas no seletor de cenários, claramente marcado como "indisponível no plugin".

## Referências de hierarquia e de mascote

Leia apenas para entender a hierarquia, o ritmo e o tipo de animação. **Não copie CSS, layout, sprites nem nomes.**

- `E:\Users\aliso\Documents\.Bali_Brain\alison_cruz.os\projetos\Mods-Plugins\Claude\clawd-usage-hud`
  - `README.md`, `docs/prototipo/prototipo.html`, `docs/prototipo/DECISOES.md`.
  - O Clawd é uma faixa horizontal; aqui o formato é vertical. A hierarquia é a referência, não o formato.
- `E:\Users\aliso\Documents\.Bali_Brain\alison_cruz.os\projetos\Mods-Plugins\Antigravity\agy-usage-hud`
  - `README.pt-BR.md`, `preview/index.html`, `sparky/sparky.html`.
  - O Sparky é a referência de sprite 32×32 com `image-rendering: pixelated`, acessórios SVG e galeria de estados.

O plugin atual, para ler a estrutura e os nomes dos campos (não editar):
`plugins/usage-panel/ui/main.html` e `plugins/usage-panel/ui/panel-runtime.js`.

## Design system do Codex

Extraia os tokens do aplicativo instalado. O script `preview/tools/extract-codex-css.mjs` já está no repositório e funciona:

```powershell
# Descobre o app.asar pelo processo do Codex em execução
$p = (Get-Process codex | Select-Object -First 1).Path
$env:CODEX_APP_ASAR = Join-Path (Split-Path $p) 'app.asar'
node preview/tools/extract-codex-css.mjs
```

Ele grava os CSS em `preview/.codex-css/` (ignorado pelo Git). Procure definições de `--color-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--spacing` e `light-dark()`.

Valores já observados no Codex 26.1111.2228.0 (confirme e complete):

- `--color-surface: light-dark(#fff, #212121)`
- `--color-surface-secondary: light-dark(#e8e8e8, #303030)`
- `--color-surface-tertiary: light-dark(#f3f3f3, #414141)`
- `--color-text: light-dark(#0d0d0d, #fff)`
- `--color-text-secondary: light-dark(#5d5d5d, #cdcdcd)`
- `--color-text-tertiary: light-dark(#8f8f8f, #afafaf)`
- `--color-border: light-dark(#0000001a, #ffffff26)`
- `--color-ring: light-dark(#00000026, #fff3)`
- fonte do sistema; confirme a família e os tamanhos `--font-text-*`
- cantos e sombras: confirme `--radius-*`, `--shadow`, `--shadow-hairline`

Entregue `preview/tokens.css` com os tokens em variáveis CSS e `docs/design-system-codex.md` com a tabela claro/escuro, tipografia, espaçamento, raios, sombras e os padrões de componente (cartão, pílula, botão, divisor, trilha de progresso, cabeçalho de seção). Diga o que foi extraído e o que foi inferido. Não redistribua o CSS bruto do aplicativo nem arquivos de fonte.

O painel deve usar os tokens do host quando o Codex os enviar e cair para `preview/tokens.css` quando não enviar. Não use o azul `#90b7f5` atual como cor principal.

## Mascote

Redesenhe o mascote em pixel art original. Mantenha a identidade do projeto: cabeça de terminal azul, carinha `>_`, corpo pequeno. O coordenador usa uma coroa discreta; subagentes usam a mesma base sem coroa.

- Base lógica de 32×32 pixels, ampliada em múltiplos inteiros com `image-rendering: pixelated`.
- Paleta limitada: azul escuro, azul médio, azul claro, ciano da tela, quase-preto da tela, branco de brilho, dourado da coroa.
- 19 estados, cada um com expressão e acessório próprios (não apenas troca de cor):
  1. À disposição
  2. Pensando
  3. Pesquisa na web
  4. Usando o navegador
  5. Lendo uma página
  6. Lendo um arquivo
  7. Buscando no projeto
  8. Editando arquivo
  9. Comando no terminal
  10. Coordenando subagentes
  11. Pergunta para você
  12. Gerando imagem
  13. Usando ferramenta
  14. Timer em segundo plano
  15. Aguardando próxima ação
  16. Turno encerrado
  17. Concluído
  18. Interrompido
  19. Erro
- Movimento: flutuação e piscada em repouso; transições curtas ao trocar de estado; `prefers-reduced-motion` congela tudo.
- Acessórios em SVG ou pixels, desde que o conjunto continue legível em 32 px e em 2×/3×.
- Nada de copiar o Clawd ou o Sparky. Nada de sprite raster gerado com contorno suave; aqui é pixel art de verdade.

Entregue os sprites em `sprites/` (PNG com nearest-neighbor ou SVG) e uma galeria navegável em `preview/gallery.html` ou uma seção equivalente dentro de `preview/index.html`.

## Entregáveis

1. `preview/index.html`
   - Abre direto por `file://`, sem servidor, sem rede, sem build.
   - Simula a lateral do Codex com largura selecionável: 319, 360 e 420 px.
   - Tema claro/escuro com os tokens extraídos.
   - Seletor de cenários (abaixo) e botão para recolher/expandir o painel.
   - Marca "Dados fictícios" visível.
   - Sem overflow horizontal em 319 px.
2. `preview/tokens.css`
   - Tokens do Codex, claro/escuro, com comentário curto da fonte e da data.
3. `docs/design-system-codex.md`
   - Tabela de tokens, tipografia, espaçamento, raios, sombras, padrões de componente e o que foi inferido.
4. `sprites/`
   - Sprite base e as 19 variações; coroa do coordenador; versão sem coroa para subagente.
5. `preview/gallery.html` (ou seção equivalente)
   - As 19 poses animadas, com seletor de tema e botão de movimento reduzido.
6. `preview/APPROVAL.md`
   - Checklist curto do que o Bali deve olhar, com os caminhos absolutos dos arquivos.

## Cenários da prévia

Cada cenário precisa mostrar o painel completo com dados fictícios coerentes. Não use dados reais da conta.

1. **5h + semanal (padrão)**
   - Conta: janela de 5 horas em 38% usado, renova 14:08; janela semanal em 62% usado, renova segunda 09:00.
   - Contexto: 18% (86k / 475k), sem aviso.
   - Atividade: editando arquivos.
   - 2 subagentes ativos; 2 outras sessões.
2. **Janela de 30 dias**
   - Conta: janela única de 30 dias em 5% usado; sem janela semanal. O rótulo deve dizer "Janela de 30 dias", não "5 horas".
   - Contexto: 42%.
   - Atividade: terminal.
   - Sem subagentes; 1 outra sessão.
3. **Contexto alto**
   - Contexto: 78% (370k / 475k), aviso de contexto alto.
   - Atividade: lendo arquivos.
   - 3 subagentes.
4. **Sem telemetria da conversa**
   - Conta funciona; contexto "— / —"; atividade indisponível; aviso discreto.
   - 1 outra sessão.
5. **Erro de conta**
   - Conta indisponível com mensagem; contexto válido em 31%; atividade lendo arquivo.
6. **Concluído**
   - Atividade "Concluído" com faíscas; contexto 31%; sem subagentes.
7. **Interrompido**
   - Atividade "Interrompido"; contexto 44%; um subagente interrompido.
8. **Sessões paralelas**
   - 4 outras sessões, uma com atividade recente; 1 subagente.
9. **Recolhido**
   - Uma linha compacta com o essencial: janela principal, contexto e um indicador de atividade. O resto escondido.

Inclua no seletor de cenários uma opção **"controle de parada (indisponível)"** que mostra como o botão ficaria. Deixe claro, em texto, que é só uma prévia e que o plugin não terá controle de parada. O padrão é escondido.

## Regras de conteúdo

- PT-BR natural, curto, sem exagero e sem "AI slop". Nada de "incrível", "poderoso", "revolucionário".
- Não invente uma divisão de contexto "conversa / ferramentas / arquivos". O Codex não fornece isso. Mostre "entrada nova", "cache", "saída" e "raciocínio" do último turno; ferramentas MCP separadas, com quantidade e tamanho de schema.
- Não mostre contador de cache com TTL. O Codex não expõe esse dado.
- Não chame outras sessões de "abertas por esta sessão". Use "Outras sessões" ou "Atividade recente".
- O rótulo da janela segue a duração devolvida pela conta: 5 horas, semanal, 30 dias. Nada fixo.
- Valores ausentes aparecem como "—" ou "Não informado". Nunca zero inventado.
- O painel não promete parar agentes.

## Arquivos e limites

Você pode criar e editar:

- `preview/**` (exceto `.codex-css/`, que é ignorado)
- `sprites/**`
- `docs/design-system-codex.md`

Não edite:

- `plugins/**`
- `server/**`
- `README.md`
- `docs/architecture.md`
- `docs/validation.md`
- `package.json`
- qualquer arquivo de configuração de instalação

Se precisar de uma mudança fora desses caminhos, peça ao coordenador. Não faça merge na `main`. Commit na sua branch e entregue.

## Critérios de aceite

- `preview/index.html` abre por `file://` e não tem erro no console.
- 319, 360 e 420 px sem overflow horizontal; 319 px é o caso crítico.
- Claro e escuro legíveis, com contraste adequado.
- As 19 poses aparecem, animam e param com movimento reduzido.
- Os cenários trocam sem recarregar a página.
- A prévia deixa claro o que é conta, contexto, consumo do turno e ferramentas MCP.
- O botão de parada não aparece como controle ativo no painel normal.
- Nenhum dado real de conta, token ou sessão.
- `docs/design-system-codex.md` registra a fonte, a data e o que foi inferido.
- Se houver ferramenta de navegador/screenshot disponível, salve capturas em `preview/shots/` (319 escuro, 319 claro, 420 escuro e a galeria). Não instale dependências novas para isso.

## Entrega

Faça commit na sua branch. No `worker_done`, informe:

- commit;
- caminhos absolutos de `preview/index.html`, `preview/gallery.html`, `preview/tokens.css`, `docs/design-system-codex.md` e `sprites/`;
- o que foi verificado de fato (larguras, temas, estados, console);
- o que ficou pendente ou não foi possível verificar.

O Bali aprova a prévia antes de qualquer alteração no plugin instalado.
