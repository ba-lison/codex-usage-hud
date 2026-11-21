// Rollout telemetry is a local, read-only fallback, not an app-server subscription.
// Never select a conversation using recency, cwd, the MCP process environment or a UI guess.
export const validThreadId = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const finite = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

export function hostThreadId(meta) {
  let turn = meta?.['x-codex-turn-metadata'];
  if (typeof turn === 'string') { try { turn=JSON.parse(turn); } catch { turn=null; } }
  const values = ['openai/threadId','openai/thread_id','codexThreadId','codex_thread_id','threadId','thread_id']
    .map(key => meta?.[key]).concat(turn?.thread_id,meta?.thread?.id).filter(validThreadId);
  const unique = [...new Set(values)];
  return unique.length === 1 ? unique[0] : null;
}

export function contextData(used, limit) {
  const usedTokens = finite(used), limitTokens = finite(limit) > 0 ? limit : null;
  const usedPercent = usedTokens === null || limitTokens === null ? null : Math.min(100, usedTokens / limitTokens * 100);
  // Compare the unrounded reading, not the displayed percentage.
  const warningLevel = usedPercent === null || usedPercent < 25 ? null : usedPercent > 51 ? 'constant' : usedPercent >= 50 ? 'suggest' : 'early';
  return { usedTokens, limitTokens, usedPercent, warningLevel };
}

export function unavailableConversation(reason = 'O host não forneceu o ID desta conversa.') {
  return { available:false, threadId:null, model:null, effort:null, cwd:null, title:null,
    context:contextData(null,null), activity:{state:'unavailable',detail:reason}, agents:[], reason, source:null };
}

export function newRolloutState(id) {
  return { id, verified:false, meta:null, turns:new Map(), currentTurn:null, sample:null,
    consumedTokens:null, activity:'unavailable', activityAt:null, startedAt:null, endedAt:null,
    calls:new Map(), tasks:null, resultReturned:false, effort:null, cwd:null };
}

// ---- Real Codex hooks -------------------------------------------------------
// The rollout exposes the code-mode wrapper `exec` (exec_command, apply_patch,
// web__run, write_stdin) plus spawn_agent, wait_agent and sleep. Commands are
// classified by their first program so reading and searching are not reported
// as a terminal command. Unknown tools become `tool`, never an invented pose.
const READ_COMMANDS = new Set(['get-content','gc','cat','type','head','tail','more']);
const SEARCH_COMMANDS = new Set(['get-childitem','gci','ls','dir','rg','grep','select-string','sls','findstr','find','tree']);
const SHELL_WRAP = /^(?:(?:pwsh|powershell)(?:\.exe)?\s+(?:-\w+\s+)*?-c(?:ommand)?\s+|(?:bash|sh|zsh)\s+-l?c\s+|cmd(?:\.exe)?\s+\/c\s+)/i;

export function commandText(args) {
  if (args == null) return '';
  if (typeof args === 'string') { try { return commandText(JSON.parse(args)); } catch { return args; } }
  if (Array.isArray(args)) return args.join(' ');
  for (const key of ['cmd','command','script','code','input']) if (args[key] != null) return commandText(args[key]);
  return '';
}

export function firstProgram(cmd) {
  let text = String(cmd ?? '').trim();
  for (let i=0; i<3 && SHELL_WRAP.test(text); i++) text=text.replace(SHELL_WRAP,'').replace(/^["']|["']$/g,'').trim();
  text = text.split(/\s*(?:\||&&|;|\n)\s*/)[0].trim();
  const token = (text.match(/^[^\s"'()]+/) || [''])[0];
  return token.replace(/^.*[\\/]/,'').replace(/\.exe$/i,'').toLowerCase();
}

export function classifyCommand(cmd) {
  const program = firstProgram(cmd);
  if (READ_COMMANDS.has(program)) return 'file';
  if (SEARCH_COMMANDS.has(program)) return 'search';
  return 'terminal';
}

function execCommandFromCode(input) {
  const match = String(input).match(/exec_command\s*\(\s*\{[\s\S]{0,600}?\bcmd\s*:\s*(["'`])([\s\S]*?)\1/);
  return match ? match[2] : '';
}

const TOOL_STATES = {
  apply_patch:'editing',
  web__run:'web',
  spawn_agent:'agents',
  wait_agent:'agents',
  sleep:'timer',
  write_stdin:'terminal',
  request_user_input:'question',
  view_image:'image',
  generate_image:'image',
  update_plan:'thinking',
};
const ITEM_ACTIVITY = new Set(['commandexecution','filechange','subagentactivity','collabagenttoolcall','extension','mcptoolcall','websearch']);
const COMPACTION_EVENTS = new Set(['compacted','context_compacted']);
const TERMINAL_EVENTS = new Set(['task_complete','turn_aborted']);

export function activityFor(item) {
  if (!item || typeof item !== 'object') return 'unavailable';
  const name = String(item.name || item.type || '').toLowerCase();
  if (name === 'exec' && typeof item.input === 'string') {
    const methods = [...item.input.matchAll(/\btools\.([a-zA-Z0-9_]+)\s*\(/g)].map(match => match[1].toLowerCase());
    const kinds = new Set(methods.map(method => {
      if (method === 'exec_command' || method === 'shell') return classifyCommand(execCommandFromCode(item.input));
      if (method === 'apply_patch') return 'editing';
      if (method === 'web__run') return 'web';
      if (method === 'write_stdin') return 'terminal';
      if (method === 'spawn_agent' || method === 'wait_agent') return 'agents';
      if (method === 'sleep') return 'timer';
      if (method === 'request_user_input') return 'question';
      if (method === 'view_image' || method === 'generate_image') return 'image';
      if (method === 'update_plan') return 'thinking';
      return 'tool';
    }));
    return kinds.size === 1 ? [...kinds][0] : 'tool';
  }
  if (name === 'exec_command' || name === 'shell' || name === 'exec') {
    return classifyCommand(commandText(item.arguments ?? item.args ?? item.input ?? item.command));
  }
  if (name === 'commandexecution' || name === 'command_execution') {
    return classifyCommand(item.command ?? item.input ?? item.arguments ?? '');
  }
  if (name === 'filechange' || name === 'file_change') return 'editing';
  if (name === 'subagentactivity' || name === 'sub_agent_activity' || name === 'collabagenttoolcall') return 'agents';
  if (name === 'extension' && /web/.test(String(item.kind || ''))) return 'web';
  if (name === 'extension' || name === 'mcptoolcall' || name === 'mcp_tool_call') return 'tool';
  if (name === 'websearch' || name === 'web_search' || item.namespace === 'web') return 'web';
  if (name in TOOL_STATES) return TOOL_STATES[name];
  if (/compact/.test(name)) return 'compacting';
  if (/filechange|apply_patch/.test(name)) return 'editing';
  if (/subagent|collabagent/.test(name)) return 'agents';
  if (/requestuserinput|request_user_input/.test(name)) return 'question';
  if (/view_image|viewimage|generate_image|generateimage/.test(name)) return 'image';
  if (/sleep|timer/.test(name)) return 'timer';
  if (name === 'reasoning') return 'thinking';
  return 'tool';
}

export function applyRolloutEvent(state, entry) {
  const p = entry?.payload;
  if (!p || typeof p !== 'object') return;
  const time = Date.parse(entry.timestamp);
  const at = Number.isFinite(time) ? time : null;
  if (entry.type === 'session_meta') {
    // Forks can contain inherited session_meta records; those must not replace identity.
    if(state.meta===null && p.id!==state.id) {state.identityRejected=true;return;}
    if(state.identityRejected)return;
    if (state.meta === null && p.id === state.id) {
      const spawn = p.source?.subagent?.thread_spawn;
      state.meta = { id:p.id, timestamp:p.timestamp, parentId:p.parent_thread_id??spawn?.parent_thread_id??null,
        sessionId:p.session_id??null, name:p.agent_path??spawn?.agent_path??null,
        nickname:p.agent_nickname??spawn?.agent_nickname??null, role:p.agent_role??spawn?.agent_role??null,
        cwd:p.cwd??null };
      state.cwd = p.cwd ?? null;
      state.verified = true;
    }
    return;
  }
  if (!state.verified) return;
  if (entry.type === 'turn_context') {
    if (typeof p.turn_id === 'string') {
      const previous = state.turns.get(p.turn_id) || {};
      const model = typeof p.model === 'string' ? p.model : null;
      state.turns.set(p.turn_id, { ...previous, model, limit:previous.model && previous.model!==model ? null : previous.limit??null });
      if (typeof p.effort === 'string') state.effort = p.effort;
      if (typeof p.cwd === 'string') state.cwd = p.cwd;
      if (state.currentTurn && (p.turn_id !== state.currentTurn || model !== state.sample?.model)) {
        state.sample=null; state.currentTurn=null; state.activity='unavailable'; state.calls.clear();
      }
    }
    return;
  }
  if (entry.type === 'token_usage_record') {
    // Explicit attribution is essential: forked rollouts include the parent's usage.
    if (p.thread_id !== state.id || typeof p.turn_id !== 'string') return;
    const turn = state.turns.get(p.turn_id);
    if (!turn) return;
    state.currentTurn = p.turn_id;
    if(state.sample?.turnId!==p.turn_id)state.tasks=null;
    state.startedAt ??= turn.startedAt??at;
    // A turn already closed (completed or interrupted) keeps its result; late usage records do not reopen it.
    if (state.closedTurn !== p.turn_id) {
      state.endedAt=null; state.resultReturned=false;
      if (state.activity === 'unavailable' || state.activity === 'compacting') { state.activity='thinking'; state.activityAt=at; }
    }
    state.sample = { used:finite(p.usage?.total_tokens), limit:turn.limit, model:turn.model, turnId:p.turn_id, at };
    state.consumedTokens = finite(p.thread_token_usage?.total_tokens);
    return;
  }
  if (entry.type === 'event_msg' && p.type === 'token_count') {
    // Only pair this with a preceding explicitly attributed response in the same turn.
    // Old legacy-only logs intentionally remain unavailable.
    if (state.sample && state.sample.turnId === state.currentTurn && p.info) {
      const last = finite(p.info.last_token_usage?.total_tokens);
      if (last !== null && last === state.sample.used) {
        state.sample.limit = finite(p.info.model_context_window);
      }
    }
    return;
  }
  if (COMPACTION_EVENTS.has(entry.type) || (entry.type==='event_msg' && COMPACTION_EVENTS.has(p.type))) {
    state.sample = null;
    state.activity = 'compacting';
    state.activityAt = at;
    return;
  }
  if(entry.type==='event_msg' && p.type==='model_reroute' && state.currentTurn && (!p.thread_id || p.thread_id===state.id)) {
    const turn=state.turns.get(state.currentTurn);
    if(turn){turn.model=typeof p.to_model==='string'?p.to_model:null;turn.limit=null;}
    state.sample=null;return;
  }
  if (entry.type === 'event_msg' && p.type === 'task_started') {
    // Keep limits indexed by turn; ownership is established later by token_usage_record.
    const turn = state.turns.get(p.turn_id) || { model:null, limit:null };
    turn.limit = finite(p.model_context_window);
    turn.startedAt=at;
    state.turns.set(p.turn_id, turn);
    state.calls.clear(); state.lastTool=null; state.closedTurn=null;
    return;
  }
  // Events with an explicit thread field can be assigned without reading message content.
  if (p.thread_id && p.thread_id !== state.id) return;
  const ownTurn = p.turn_id === state.currentTurn;
  // After an interruption Codex still writes the end of the cancelled command; it is not new activity.
  const closed = state.closedTurn != null && state.closedTurn === state.currentTurn;
  if (entry.type === 'event_msg' && ownTurn && !(closed && !TERMINAL_EVENTS.has(p.type))) {
    if (p.type === 'task_complete') { state.activity='done'; state.endedAt=at; state.resultReturned=true; }
    if (p.type === 'turn_aborted') { state.activity='interrupted'; state.endedAt=at; }
    if (p.type === 'turn_plan' && Array.isArray(p.plan)) {
      state.tasks = p.plan.map(step => ({ step: typeof step?.step === 'string' ? step.step : null, status: step?.status === 'inProgress' ? 'in_progress' : step?.status }));
      state.activity='thinking'; state.activityAt=at;
    }
    // A recoverable error may be followed by a retry; only a terminal event freezes time.
    if (p.type === 'error') { state.activity='error'; state.activityAt=at; }
    if (TERMINAL_EVENTS.has(p.type)) { state.calls.clear(); state.lastTool=null; state.activityAt=at; state.closedTurn=p.turn_id; }
    if (p.type === 'item_completed' && p.item && ITEM_ACTIVITY.has(String(p.item.type||'').toLowerCase())) {
      state.activity = activityFor(p.item);
      state.activityAt = at;
      state.endedAt = null;
    }
  }
  if (entry.type !== 'response_item' || state.currentTurn === null || closed) return;
  if (['function_call','custom_tool_call'].includes(p.type)) {
    const activity = activityFor(p);
    state.calls.set(p.call_id, activity); state.lastTool=activity; state.activity=activity; state.activityAt=at; state.endedAt=null;
  } else if (['function_call_output','custom_tool_call_output'].includes(p.type)) {
    state.calls.delete(p.call_id);
    // Like the chat, the last action stays on screen while the model reasons about its result.
    state.activity=[...state.calls.values()].at(-1)||state.lastTool||'thinking'; state.activityAt=at;
  } else if (p.type === 'reasoning') { state.activity=[...state.calls.values()].at(-1)||state.lastTool||'thinking'; state.activityAt=at; }
}

export function rolloutView(state, now = Date.now()) {
  if (!state.verified) return unavailableConversation('O registro não confirmou o ID da conversa.');
  const sample = state.sample;
  const stateName = state.activityAt !== null && now-state.activityAt > 60000 && state.endedAt === null ? 'unavailable' : state.activity;
  return {
    available: true, threadId:state.id, model:sample?.model??null, effort:state.effort??null,
    cwd:state.cwd??state.meta?.cwd??null, title:null, source:'local-rollout',
    context:contextData(sample?.used,sample?.limit),
    activity:{state:stateName,detail:stateName==='unavailable'?'Atividade atual não confirmada nos registros locais.':'Atividade observada nos registros locais.'},
    consumedTokens:state.consumedTokens, tasks:state.tasks,
    startedAt:state.startedAt, endedAt:state.endedAt, resultReturned:state.resultReturned,
    agents:[], reason:null,
  };
}
