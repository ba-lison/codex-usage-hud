/* Codex Usage HUD — mapa de hooks reais do Codex para os estados do mascote.
   Referência para a implementação no plugin (ainda não aplicada lá). Auditoria das sessões
   do Codex Desktop: chamadas de ferramenta no rollout (response_item › function_call) e
   eventos (event_msg). Detalhes e fontes: docs/hooks.md.
   Script clássico (file://) e carregável no Node. */
(function (root) {
  'use strict';

  // Comandos de shell que só leem arquivo ou procuram no projeto.
  const READ = new Set(['get-content', 'gc', 'cat', 'type', 'head', 'tail', 'more']);
  const SEARCH = new Set(['get-childitem', 'gci', 'ls', 'dir', 'rg', 'grep', 'select-string', 'sls', 'findstr', 'find', 'tree']);
  // Invólucros de shell que só repassam o comando.
  const WRAP = /^(?:(?:pwsh|powershell)(?:\.exe)?\s+(?:-\w+\s+)*?-c(?:ommand)?\s+|(?:bash|sh|zsh)\s+-l?c\s+|cmd(?:\.exe)?\s+\/c\s+)/i;

  // Estado → hook real. `null` = sem hook auditado: a pose existe, mas o painel não a dispara.
  const TABLE = [
    { state: 'idle', hook: null, source: 'derivado', note: 'Nenhum turno em andamento' },
    { state: 'thinking', hook: 'turn_plan', source: 'evento' },
    { state: 'web', hook: 'web__run', source: 'rollout' },
    { state: 'browser', hook: null, source: '—', note: 'Sem ferramenta própria na auditoria' },
    { state: 'page', hook: null, source: '—', note: 'Sem ferramenta própria na auditoria' },
    { state: 'file', hook: 'exec_command: Get-Content, cat, type…', source: 'rollout' },
    { state: 'search', hook: 'exec_command: Get-ChildItem, rg, ls, dir, grep…', source: 'rollout' },
    { state: 'editing', hook: 'apply_patch', source: 'rollout' },
    { state: 'terminal', hook: 'exec_command (outros), write_stdin', source: 'rollout' },
    { state: 'agents', hook: 'spawn_agent, wait_agent', source: 'rollout' },
    { state: 'question', hook: 'request_user_input', source: 'rollout', note: 'Se aparecer; é o "Esperando você" do plugin 0.4.3' },
    { state: 'image', hook: null, source: '—', note: 'Sem ferramenta própria na auditoria' },
    { state: 'tool', hook: 'ferramenta desconhecida', source: 'rollout', note: 'Qualquer nome fora do mapa, incluindo ferramentas MCP' },
    { state: 'timer', hook: 'sleep', source: 'rollout' },
    { state: 'waiting', hook: null, source: '—', note: 'Sem hook auditado' },
    { state: 'turnEnded', hook: null, source: '—', note: 'Sem hook auditado; task_complete vira "Concluído"' },
    { state: 'done', hook: 'task_complete', source: 'evento' },
    { state: 'compacting', hook: 'context_compacted', source: 'evento' },
    { state: 'interrupted', hook: 'turn_aborted', source: 'evento' },
    { state: 'error', hook: 'error', source: 'evento' },
  ];
  const EVENTS = { task_complete: 'done', turn_aborted: 'interrupted', error: 'error', context_compacted: 'compacting', turn_plan: 'thinking' };
  const TOOLS = { apply_patch: 'editing', web__run: 'web', spawn_agent: 'agents', wait_agent: 'agents', sleep: 'timer', write_stdin: 'terminal', request_user_input: 'question' };

  /** Texto do comando, aceitando string, array (argv) ou objeto de argumentos. */
  function commandText(args) {
    if (args == null) return '';
    if (typeof args === 'string') { try { return commandText(JSON.parse(args)); } catch { return args; } }
    if (Array.isArray(args)) return args.join(' ');
    for (const k of ['cmd', 'command', 'script', 'code', 'input']) if (args[k] != null) return commandText(args[k]);
    return '';
  }
  /** Primeiro programa do comando, sem invólucro de shell e sem aspas. */
  function firstProgram(cmd) {
    let s = String(cmd).trim();
    for (let i = 0; i < 3 && WRAP.test(s); i++) s = s.replace(WRAP, '').replace(/^["']|["']$/g, '').trim();
    s = s.split(/\s*(?:\||&&|;|\n)\s*/)[0].trim();
    const tok = (s.match(/^[^\s"'()]+/) || [''])[0];
    return tok.replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
  }
  function classifyCommand(cmd) {
    const p = firstProgram(cmd);
    if (READ.has(p)) return 'file';
    if (SEARCH.has(p)) return 'search';
    return 'terminal';
  }
  /**
   * Converte um item do rollout ou um evento num estado.
   * - { type: 'event', name: 'task_complete' }
   * - { type: 'tool', name: 'exec_command', args: { cmd: 'rg foo' } }
   * O wrapper exec (code mode) é tratado como exec_command.
   */
  function classify(item) {
    if (!item || typeof item.name !== 'string') return null;
    if (item.type === 'event') return EVENTS[item.name] || null;
    const name = item.name;
    if (name === 'exec_command' || name === 'exec' || name === 'shell') return classifyCommand(commandText(item.args));
    return TOOLS[name] || 'tool';
  }

  const api = { TABLE, EVENTS, TOOLS, classify, classifyCommand, firstProgram, commandText, byState: Object.fromEntries(TABLE.map((r) => [r.state, r])) };
  root.CodexPulseHooks = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
