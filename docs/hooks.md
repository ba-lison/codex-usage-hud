# Hooks reais do Codex → estados do mascote

**Status:** referência dos eventos do Codex. O plugin lê esses eventos nos registros locais da conversa; a classificação está em `plugins/usage-panel/server/conversation-data.mjs` e é coberta por `conversation-data.test.mjs`.

## Fonte

A auditoria das sessões do Codex Desktop encontrou dois tipos de sinal no rollout da conversa:

- **rollout:** chamada de ferramenta (`response_item` do tipo `function_call`, campo `name`). Ferramentas vistas: o wrapper `exec` (code mode) com `exec_command`, `apply_patch`, `web__run`, `write_stdin`, `spawn_agent`, `wait_agent` e `sleep`.
- **evento:** `event_msg` com `type` igual a `task_complete`, `turn_aborted`, `error`, `context_compacted` ou `turn_plan`.

O mapa do plugin 0.4.3 tratava todo `exec_command` como terminal. Por isso leitura e busca apareciam como terminal. Agora o comando é examinado.

## Tabela

| Estado (pose) | Hook real | Fonte |
|---|---|---|
| `idle` · À disposição | sem hook; nenhum turno em andamento | derivado |
| `thinking` · Pensando | `turn_plan` | evento |
| `web` · Pesquisa na web | `web__run` | rollout |
| `browser` · Usando o navegador | **sem hook auditado** | — |
| `page` · Lendo uma página | **sem hook auditado** | — |
| `file` · Lendo um arquivo | `exec_command` cujo programa é `Get-Content`, `gc`, `cat`, `type`, `head`, `tail`, `more` | rollout |
| `search` · Buscando no projeto | `exec_command` cujo programa é `Get-ChildItem`, `gci`, `ls`, `dir`, `rg`, `grep`, `Select-String`, `findstr`, `find`, `tree` | rollout |
| `editing` · Editando arquivo | `apply_patch` | rollout |
| `terminal` · Comando no terminal | `exec_command` com qualquer outro programa; `write_stdin` | rollout |
| `agents` · Coordenando subagentes | `spawn_agent`, `wait_agent` | rollout |
| `question` · Pergunta para você | `request_user_input` (se aparecer) | rollout |
| `image` · Gerando imagem | **sem hook auditado** | — |
| `tool` · Usando ferramenta | qualquer ferramenta fora do mapa, incluindo ferramentas MCP | rollout |
| `timer` · Timer em segundo plano | `sleep` | rollout |
| `waiting` · Aguardando próxima ação | **sem hook auditado** | — |
| `turnEnded` · Turno encerrado | **sem hook auditado** (`task_complete` vira Concluído) | — |
| `done` · Concluído | `task_complete` | evento |
| `compacting` · Compactando contexto | `context_compacted` | evento |
| `interrupted` · Interrompido | `turn_aborted` | evento |
| `error` · Erro | `error` | evento |

## Regras

- **Comando de shell:** o classificador tira invólucros (`powershell -Command`, `pwsh -c`, `bash -lc`, `cmd /c`) e aspas e fica com o primeiro programa da primeira etapa do pipeline. Depois compara o nome sem caminho nem `.exe`, em minúsculas. Exemplos: `Get-Content x | Select-Object -First 5` → leitura; `rg foo src` → busca; `npm test` → terminal.
- **Argumentos:** aceita `cmd`/`command` como texto, como array (argv) ou como JSON em texto. O wrapper `exec` e o nome `shell` seguem a mesma regra de `exec_command`.
- **Desconhecido:** ferramenta fora do mapa vira `tool`. O classificador não inventa estado.
- **Evento sem mapa** (ex.: `token_count`): retorna `null`, e o estado atual continua.
- **`request_user_input`:** vai para `question` (Pergunta para você). No plugin 0.4.3 esse papel era o estado `waiting` ("Esperando você").
- **Poses sem hook:** `browser`, `page`, `image`, `waiting` e `turnEnded` existem na galeria, mas o painel não as dispara enquanto não houver fonte real. A galeria mostra "sem hook real" ao lado do nome.

## Pendente

- `turn_plan` foi informado pela auditoria e não foi conferido aqui contra um rollout real.
- `request_user_input` não apareceu nas sessões auditadas; fica mapeado só se aparecer.
- A leitura do rollout no servidor do plugin ainda não existe nesta branch.
