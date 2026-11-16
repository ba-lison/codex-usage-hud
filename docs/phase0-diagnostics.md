# Diagnóstico da base 0.4.3

Data: 2026-11-16. Ambiente: Windows, Node 22.21.1, Codex CLI 0.169.0, Codex Desktop 26.1111.2228.0.

## Base reconciliada

O repositório estava em 0.4.2 com alterações não commitadas; a instalação pessoal estava em 0.4.3. A 0.4.3 continha duas mudanças que não estavam no repositório: o tool `open_usage_panel` com `visibility:['app']` e o título "Uso restante". A worktree `codex/codex-usage-hud` parte da 0.4.3 reconciliada, com os testes do repositório preservados.

## Por que o painel podia abrir sem nenhuma leitura

O runtime 0.4.1 usava o bridge direto quando `window.openai.callTool` existia e não pedia `ui/initialize`. A alteração 0.4.2 passou a exigir `ui/initialize` em todos os caminhos. No host que expõe `window.openai.callTool` sem responder ao handshake MCP Apps, a inicialização fica pendente, o painel mostra erro e `get_usage` nunca é chamado. Os diagnósticos de 15/11 mostram três aberturas do servidor e nenhuma leitura, o que é compatível com esse bloqueio.

Correção aplicada: o bridge direto volta a usar `callTool` sem `ui/initialize`; o caminho MCP Apps continua com o handshake e o `initialized`. O teste de ponte direta agora verifica que nenhum `ui/initialize` é enviado. O teste de fallback MCP Apps continua cobrindo o handshake.

## Janela da conta

`toPanelData` rotulava toda janela primária como "Janela de 5 horas" e descartava a secundária. Na leitura real desta máquina, a conta devolveu `primary.windowDurationMins = 43200` (30 dias), `secondary = null` e `planType = free`. O rótulo fixo estava errado.

Correção aplicada: as janelas são montadas a partir do que a conta devolve, com rótulo derivado da duração (5 horas, semanal, 30 dias, N dias ou N horas). A secundária entra na lista quando existe. A UI do plugin ainda desenha só a primária; a prévia e a implementação seguinte passam a desenhar as duas.

## Contrato de dados confirmado

- `account/rateLimits/read`: `rateLimitsByLimitId.codex.primary` e `.secondary`, com `usedPercent`, `windowDurationMins` e `resetsAt`. `planType` pode ser `free`.
- `thread/list`: título, modelo, status, `updatedAt`, `source`, `parentThreadId`, `agentRole`, `agentNickname`. Um app-server novo vê as conversas como `notLoaded`; não serve para afirmar que outra sessão está rodando.
- `thread/read` com `includeTurns`: turnos, status, itens e tipos (`subAgentActivity`, `collabAgentToolCall`, `commandExecution`, `fileChange`).
- Rollout local: `turn_context` com `model`, `effort` e `cwd`; `token_count.info` com `last_token_usage` e `model_context_window`. Exemplo observado: 35.135 tokens de 258.400 (13,6%).
- Subagente: `session_meta.parent_thread_id`, `session_id`, `source.subagent.thread_spawn.agent_path` e `agent_nickname`. O parser atual encontra o filho pelo parentesco e pela sessão; o nome exibido pode passar a preferir o nickname.
- `account/usage/read` com `threadId` pode devolver `threadUsage: null`; não é fonte garantida de contexto.

## Controle de parada

O processo do desktop roda `codex.exe app-server` com stdio próprio; não há socket de controle acessível. O `codex app-server proxy` falha ao conectar no socket local, e um app-server separado vê zero conversas carregadas. O plugin não tem canal para `turn/interrupt`. A versão continua somente leitura; o componente de parada fica desligado até o host expor um canal.

## Design system

Os tokens do Codex Desktop estão no `app.asar`, em `webview/assets/async/*.css`. O extrator `preview/tools/extract-codex-css.mjs` lê o arquivo e grava os CSS em `preview/.codex-css/`. Tokens observados: `--color-surface`, `--color-surface-secondary`, `--color-surface-tertiary`, `--color-text`, `--color-text-secondary`, `--color-text-tertiary`, `--color-border`, `--color-ring`, `--radius-*`, `--font-text-*`, `--shadow`, `--shadow-hairline`, com `light-dark()`.
