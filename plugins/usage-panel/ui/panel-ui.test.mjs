import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('./main.html', import.meta.url), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

function createMiniDom(rawHtml) {
  const byId = new Map();
  const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const parseAttrs = (str) => {
    const attrs = {};
    const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*"([^"]*)"|\s*=\s*'([^']*)'|\s*=\s*([^\s>]+))?/g;
    let m;
    while ((m = re.exec(str))) {
      attrs[m[1].toLowerCase()] = m[2] !== undefined ? decode(m[2]) : m[3] !== undefined ? decode(m[3]) : m[4] !== undefined ? decode(m[4]) : '';
    }
    return attrs;
  };
  const VOID = new Set(['hr', 'br', 'img', 'input', 'meta', 'link']);
  const toCamel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

  class FakeNode {
    constructor(tagName = '') {
      this.tagName = tagName.toUpperCase();
      this.children = [];
      this.childNodes = [];
      this.parentNode = null;
      this.attributes = {};
      this.listeners = new Map();
      this._text = '';
      this._innerHTML = '';
      this._hidden = false;
      this.title = '';
      this.style = {
        _props: {},
        setProperty(k, v) { this._props[k] = String(v); },
        getPropertyValue(k) { return this._props[k] || ''; },
      };
      this.dataset = new Proxy({}, {
        get: (_, prop) => {
          const attr = 'data-' + String(prop).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
          return this.attributes[attr];
        },
        set: (_, prop, val) => {
          const attr = 'data-' + String(prop).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
          this.attributes[attr] = String(val);
          return true;
        },
      });
      this.classList = {
        add: (...cls) => {
          const set = new Set(this.className.split(/\s+/).filter(Boolean));
          cls.forEach((c) => set.add(c));
          this.className = [...set].join(' ');
        },
        remove: (...cls) => {
          const set = new Set(this.className.split(/\s+/).filter(Boolean));
          cls.forEach((c) => set.delete(c));
          this.className = [...set].join(' ');
        },
        contains: (c) => this.className.split(/\s+/).includes(c),
      };
    }
    get ownerDocument() { return doc; }
    get id() { return this.attributes.id || ''; }
    set id(v) { this.setAttribute('id', v); }
    get className() { return this.attributes.class || ''; }
    set className(v) { this.attributes.class = String(v); }
    get hidden() { return this._hidden; }
    set hidden(v) {
      this._hidden = Boolean(v);
      if (this._hidden) this.attributes.hidden = '';
      else delete this.attributes.hidden;
    }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; }
    get textContent() {
      if (this.children.length === 0 && this.childNodes.length === 0) return this._text;
      return this.childNodes.map((n) => (typeof n === 'string' ? n : n.textContent)).join('');
    }
    set textContent(v) {
      this._unregisterSubtree();
      this.children = [];
      this.childNodes = [];
      this._text = String(v ?? '');
      this._innerHTML = this._text;
    }
    get innerHTML() { return this._innerHTML; }
    set innerHTML(markup) {
      this._unregisterSubtree();
      this.children = [];
      this.childNodes = [];
      this._text = '';
      this._innerHTML = String(markup ?? '');
      if (!this._innerHTML) return;
      parseInto(this, this._innerHTML);
    }
    setAttribute(k, v) {
      const key = String(k).toLowerCase();
      this.attributes[key] = String(v);
      if (key === 'id') byId.set(String(v), this);
      if (key === 'hidden') this._hidden = true;
      if (key === 'title') this.title = String(v);
    }
    getAttribute(k) {
      const key = String(k).toLowerCase();
      return Object.prototype.hasOwnProperty.call(this.attributes, key) ? this.attributes[key] : null;
    }
    removeAttribute(k) {
      const key = String(k).toLowerCase();
      if (key === 'id' && this.attributes.id) byId.delete(this.attributes.id);
      if (key === 'hidden') this._hidden = false;
      delete this.attributes[key];
    }
    appendChild(child) {
      if (typeof child === 'string') { this.childNodes.push(child); return child; }
      child.parentNode = this;
      this.children.push(child);
      this.childNodes.push(child);
      child._registerSubtree();
      return child;
    }
    remove() {
      this._unregisterSubtree();
      if (!this.parentNode) return;
      this.parentNode.children = this.parentNode.children.filter((c) => c !== this);
      this.parentNode.childNodes = this.parentNode.childNodes.filter((c) => c !== this);
      this.parentNode = null;
    }
    _registerSubtree() {
      if (this.attributes.id) byId.set(this.attributes.id, this);
      for (const c of this.children) c._registerSubtree();
    }
    _unregisterSubtree() {
      for (const c of this.children) {
        if (c.attributes.id && byId.get(c.attributes.id) === c) byId.delete(c.attributes.id);
        c._unregisterSubtree();
      }
    }
    addEventListener(type, fn) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(fn);
    }
    removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
    dispatchEvent(event) {
      event.target ??= this;
      let cur = this;
      while (cur) {
        const set = cur.listeners.get(event.type);
        if (set) for (const fn of set) fn(event);
        cur = cur.parentNode;
      }
    }
    click() { this.dispatchEvent({ type: 'click', target: this }); }
    focus() { doc.activeElement = this; }
    matches(sel) {
      const s = sel.trim();
      if (s.startsWith('#')) return this.id === s.slice(1);
      if (s.startsWith('.')) return this.classList.contains(s.slice(1));
      const attrMatch = s.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/);
      if (attrMatch) {
        const key = attrMatch[1].toLowerCase();
        if (!Object.prototype.hasOwnProperty.call(this.attributes, key)) return false;
        return attrMatch[2] === undefined ? true : this.attributes[key] === attrMatch[2];
      }
      return this.tagName === s.toUpperCase();
    }
    closest(sel) {
      let cur = this;
      while (cur) {
        if (cur.matches && cur.matches(sel)) return cur;
        cur = cur.parentNode;
      }
      return null;
    }
    querySelectorAll(sel) {
      const parts = sel.trim().split(/\s+/);
      const out = [];
      const walk = (node) => {
        for (const c of node.children) {
          if (c.matches(parts[parts.length - 1])) {
            if (parts.length === 1) out.push(c);
            else {
              let p = c.parentNode, idx = parts.length - 2;
              while (p && idx >= 0) { if (p.matches(parts[idx])) idx--; p = p.parentNode; }
              if (idx < 0) out.push(c);
            }
          }
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  function parseInto(root, markup) {
    const stack = [root];
    const tokenRe = /(<\/?[a-zA-Z0-9-]+(?:\s+[^<>]*)?\/?>)|([^<]+)/g;
    let m;
    while ((m = tokenRe.exec(markup))) {
      const tag = m[1], text = m[2];
      const top = stack[stack.length - 1];
      if (text !== undefined) {
        top.childNodes.push(decode(text));
        continue;
      }
      if (tag.startsWith('</')) {
        const name = tag.slice(2, -1).trim().toUpperCase();
        for (let i = stack.length - 1; i > 0; i--) {
          if (stack[i].tagName === name) { stack.length = i; break; }
        }
        continue;
      }
      const selfClosing = tag.endsWith('/>');
      const inner = tag.slice(1, selfClosing ? -2 : -1).trim();
      const space = inner.search(/\s/);
      const name = (space < 0 ? inner : inner.slice(0, space)).toLowerCase();
      const attrStr = space < 0 ? '' : inner.slice(space + 1);
      const el = new FakeNode(name);
      const attrs = parseAttrs(attrStr);
      for (const [k, v] of Object.entries(attrs)) {
        el.attributes[k] = v;
        if (k === 'id') byId.set(v, el);
        if (k === 'hidden') el._hidden = true;
        if (k === 'title') el.title = v;
      }
      el.parentNode = top;
      top.children.push(el);
      top.childNodes.push(el);
      if (!selfClosing && !VOID.has(name)) stack.push(el);
    }
    void toCamel;
  }

  const documentElement = new FakeNode('html');
  const body = new FakeNode('body');
  const bodyMatch = rawHtml.match(/<body>([\s\S]*?)<script>/);
  const doc = {
    hidden: false,
    activeElement: null,
    documentElement,
    body,
    listeners: new Map(),
    getElementById: (id) => byId.get(id) || null,
    createElement: (tag) => {
      const node = new FakeNode(tag);
      if (tag.toLowerCase() === 'canvas') {
        node.lastImage = null;
        node.getContext = () => ({
          createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
          putImageData: (img) => { node.lastImage = img; },
        });
      }
      return node;
    },
    addEventListener: (k, fn) => doc.listeners.set('document:' + k, fn),
    removeEventListener: (k) => doc.listeners.delete('document:' + k),
  };
  if (bodyMatch) parseInto(body, bodyMatch[1]);
  return { doc, byId };
}

function harness({ direct = true, result, unresolved = false, reducedMotion = false, prefersLight = false, hidden = false, autoInitialize = direct } = {}) {
  let now = Date.parse('2026-11-18T14:55:00Z'), calls = 0, nextTimer = 0;
  const timers = new Map(), listeners = new Map(), messages = [];
  const { doc } = createMiniDom(html);
  doc.hidden = hidden;
  const parent = { postMessage: (message, origin) => messages.push({ message, origin }) };
  const window = {
    parent,
    addEventListener: (k, fn) => listeners.set(k, fn),
    removeEventListener: (k) => listeners.delete(k),
  };
  if (direct) {
    window.openai = {
      theme: 'dark',
      callTool: () => {
        calls++;
        return unresolved ? new Promise(() => {}) : Promise.resolve(result ?? fixture());
      },
    };
  }
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const origAdd = doc.addEventListener;
  const origRem = doc.removeEventListener;
  doc.addEventListener = (k, fn) => { listeners.set('document:' + k, fn); origAdd(k, fn); };
  doc.removeEventListener = (k) => { listeners.delete('document:' + k); origRem(k); };
  const context = vm.createContext({
    window,
    document: doc,
    Date: FakeDate,
    Intl,
    Math,
    console,
    Uint8Array,
    Uint8ClampedArray,
    matchMedia: (query) => ({
      matches: (query.includes('reduced-motion') && reducedMotion) || (query.includes('prefers-color-scheme: light') && prefersLight),
      addEventListener() {},
      removeEventListener() {},
    }),
    setTimeout: (fn, ms) => { const id = ++nextTimer; timers.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => timers.delete(id),
  });
  vm.runInContext(
    script.replace(/\}\)\(\);\s*$/, 'globalThis.api={accept,render,renderCrew,renderAccount,renderContext,progressOf,noticeLevel,percentOf,syncHostContext,update,showError,dispose,hostSignals,compact,agentOpen};})();'),
    context
  );
  if (autoInitialize) {
    const init = messages.find((item) => item.message.method === 'ui/initialize')?.message;
    if (init) listeners.get('message')({ source: parent, origin: 'https://host.test', data: { jsonrpc: '2.0', id: init.id, result: {} } });
  }
  return {
    api: context.api,
    mascot: context.CodexPulseMascot,
    document: doc,
    window,
    listeners,
    timers,
    messages,
    parent,
    get calls() { return calls; },
    advance: (ms) => { now += ms; },
  };
}

function fixture(context = {}, agents = [], windows = [{ id: 'primary', label: 'Janela de 5 horas', usedPercent: 14, resetsAt: '2026-11-18T17:08:00Z', windowDurationMins: 300 }]) {
  return {
    structuredContent: {
      source: 'codex-app-server',
      plan: 'Plus',
      updatedAt: '2026-11-18T14:55:00Z',
      version: '0.5.1',
      windows,
      conversation: {
        threadId: 'thread-a',
        title: 'Ajuste do painel',
        model: 'gpt-5.4',
        effort: 'Alto',
        cwd: 'C:\\projetos\\codex-pulse',
        context,
        activity: { state: 'unavailable' },
        agents,
        available: false,
        reason: 'Eventos indisponíveis',
      },
      capabilities: { stopAgent: false },
      accountError: null,
    },
  };
}
const payload = (context = {}, agents = [], windows) => fixture(context, agents, windows).structuredContent;

test('produto contém só o painel aprovado, sem casca da prévia nem sprite antigo', async () => {
  const h = harness();
  await flush();
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '14%');
  assert.equal(h.document.getElementById('context-value').textContent, '—');
  assert.equal(h.document.getElementById('activity-title').textContent, 'Atividade indisponível');
  assert.equal(h.document.getElementById('crew-card').hidden, true);
  assert.equal(h.document.getElementById('context-warning').hidden, true);
  assert.equal(h.document.getElementById('context-progress').attributes['aria-valuenow'], undefined);
  assert.equal(h.calls, 1);
  assert.equal(JSON.parse(h.document.documentElement.dataset.usagePanel).version, '0.5.1');
  for (const unwanted of ['activity-select', 'crew-scenario', 'usage-range', 'DADOS FICTÍCIOS', 'Último turno', 'Ferramentas MCP', 'Outras sessões', '__CODEX_SPRITE__', 'codex.webp']) {
    assert.ok(!html.includes(unwanted), 'Não deve incluir: ' + unwanted);
  }
  assert.ok(html.includes(fs.readFileSync(new URL('./panel-runtime.js', import.meta.url), 'utf8')), 'panel-runtime.js inline atualizado');
  assert.ok(html.includes(fs.readFileSync(new URL('./mascot.js', import.meta.url), 'utf8').trimEnd()), 'mascot.js inline atualizado');
  h.api.dispose();
});

test('cabeçalho exibe título quando houver, modelo · effort · projeto e omite campos nulos', async () => {
  const h = harness();
  await flush();
  assert.equal(h.document.getElementById('conv-title').textContent, 'Ajuste do painel');
  assert.equal(h.document.getElementById('conv-meta').textContent, 'gpt-5.4 · Alto · codex-pulse');

  const p = payload();
  p.conversation.title = null;
  p.conversation.effort = null;
  p.conversation.cwd = '/home/user/meu-repo/';
  h.api.accept(p);
  assert.equal(h.document.getElementById('conv-title'), null);
  assert.equal(h.document.getElementById('conv-meta').textContent, 'gpt-5.4 · meu-repo');

  p.conversation.model = null;
  p.conversation.cwd = null;
  h.api.accept(p);
  assert.equal(h.document.getElementById('conv-slot').hidden, true);
  h.api.dispose();
});

test('Conta e Contexto abrem por padrão, comprimem de forma independente e preservam escolha após refresh', async () => {
  const twoWindows = [
    { id: 'primary', label: 'Janela de 5 horas', usedPercent: 38, resetsAt: '2026-11-18T17:08:00Z', windowDurationMins: 300 },
    { id: 'secondary', label: 'Janela semanal', usedPercent: 62, resetsAt: '2026-11-23T12:00:00Z', windowDurationMins: 10080 },
  ];
  const h = harness({ result: fixture({ usedTokens: 86000, limitTokens: 475000 }, [], twoWindows) });
  await flush();

  const accCard = h.document.getElementById('acc-card');
  const ctxCard = h.document.getElementById('ctx-card');
  assert.equal(accCard.dataset.compact, 'false');
  assert.equal(ctxCard.dataset.compact, 'false');
  assert.equal(accCard.querySelector('[data-compact="acc"]').attributes['aria-expanded'], 'true');
  assert.equal(ctxCard.querySelector('[data-compact="ctx"]').attributes['aria-expanded'], 'true');

  // Comprime apenas Conta
  accCard.querySelector('[data-compact="acc"]').click();
  assert.equal(accCard.dataset.compact, 'true');
  assert.equal(ctxCard.dataset.compact, 'false');
  assert.equal(accCard.querySelectorAll('.mini-row').length, 2);
  const accRows = accCard.querySelectorAll('.mini-row');
  assert.equal(accRows[0].querySelector('.lbl').textContent, '5 h');
  assert.equal(accRows[0].querySelector('.val').textContent, '38%');
  assert.equal(accRows[0].querySelector('.at').textContent, '14:08');
  assert.equal(accRows[1].querySelector('.lbl').textContent, 'Semanal');
  assert.equal(accRows[1].querySelector('.at').textContent, '09:00 - 23/11');

  // Refresh de 5s preserva Conta compacta e Contexto aberto
  h.api.accept(payload({ usedTokens: 199500, limitTokens: 475000 }, [], [{ id: 'primary', label: 'Janela de 30 dias', usedPercent: 5, resetsAt: '2026-12-03T03:00:00Z', windowDurationMins: 43200 }]));
  assert.equal(h.document.getElementById('acc-card').dataset.compact, 'true');
  assert.equal(h.document.getElementById('ctx-card').dataset.compact, 'false');
  assert.equal(accCard.querySelectorAll('.mini-row').length, 1);
  assert.equal(accCard.querySelector('.mini-row .lbl').textContent, '30 dias');
  assert.equal(accCard.querySelector('.mini-row .at').textContent, '00:00 - 03/12');

  // Comprime Contexto também: uma linha com Ocupado, %, barra curta e usado / limite
  ctxCard.querySelector('[data-compact="ctx"]').click();
  assert.equal(ctxCard.dataset.compact, 'true');
  assert.equal(ctxCard.querySelector('.mini-row .lbl').textContent, 'Ocupado');
  assert.equal(ctxCard.querySelector('#context-value').textContent, '42%');
  assert.equal(ctxCard.querySelector('#tokens-summary').textContent, '200k / 475k');
  assert.equal(ctxCard.querySelector('.ctx-foot'), null);

  // Refresh mantém os dois compactos
  h.api.accept(payload({ usedTokens: 210000, limitTokens: 475000 }, [], twoWindows));
  assert.equal(h.document.getElementById('acc-card').dataset.compact, 'true');
  assert.equal(h.document.getElementById('ctx-card').dataset.compact, 'true');
  h.api.dispose();
});

test('avisos de contexto usam percentuais não arredondados, recuam após compactação e não inventam limite', async () => {
  const h = harness();
  await flush();
  for (const [used, level] of [[24999, 'none'], [25000, 'early'], [49999, 'early'], [50000, 'suggest'], [51000, 'suggest'], [51001, 'constant'], [20000, 'none']]) {
    h.api.accept(payload({ usedTokens: used, limitTokens: 100000 }));
    assert.equal(h.document.getElementById('context-warning').dataset.level, level);
  }
  h.api.accept(payload({ usedTokens: 100000, limitTokens: null, usedPercent: 90 }));
  assert.equal(h.document.getElementById('tokens-used').textContent, '100k');
  assert.equal(h.document.getElementById('tokens-limit').textContent, '—');
  assert.equal(h.document.getElementById('context-value').textContent, '—');
  assert.equal(h.document.getElementById('context-warning').hidden, true);
  h.api.dispose();
});

test('subagentes compactos por padrão, avatar inteiro sem coroa, detalhes com Tarefa, sem botão de parar e sobrevive ao refresh', async () => {
  const h = harness();
  await flush();
  const agent = {
    id: 'agent-a',
    name: 'Revisar <arquivo>',
    nickname: 'revisor-ui',
    role: 'Revisor',
    model: 'gpt-5.4 · médio',
    state: 'file',
    target: 'Conferir contraste do tema claro',
    tasks: [{ status: 'completed' }, { status: 'inProgress' }, { status: 'pending' }],
    context: { usedTokens: 20000, limitTokens: 100000 },
    consumedTokens: 90000,
    startedAt: '2026-11-18T14:54:00Z',
    endedAt: null,
    canStop: true,
  };
  const enabled = payload({ usedTokens: 10000, limitTokens: 100000 }, [agent]);
  enabled.capabilities = { stopAgent: false };
  h.api.accept(enabled);

  const crewCard = h.document.getElementById('crew-card');
  assert.equal(crewCard.hidden, false);
  assert.equal(h.document.getElementById('crew-count').textContent, '1/1');
  assert.match(crewCard.querySelector('.card-h .meta').textContent, /90k tokens/);

  // Compacto por padrão: detalhe oculto
  const detail = h.document.getElementById('ad-agent-a');
  assert.equal(detail.hidden, true);
  const toggle = crewCard.querySelector('[data-agent-toggle="agent-a"]');
  assert.equal(toggle.attributes['aria-expanded'], 'false');

  // Avatar de corpo inteiro 64x56 sem coroa (ao contrário do coordenador, que tem coroa dourada)
  const mainCanvas = h.document.getElementById('mascot-stage').querySelector('canvas');
  const subCanvas = crewCard.querySelector('.agent-av canvas');
  assert.equal(subCanvas.attributes.width || 64, 64);
  assert.equal(crewCard.querySelector('.agent-av').dataset.crown, 'false');
  const hasGoldPixel = (img) => {
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i] === 0xf0 && img.data[i + 1] === 0xbe && img.data[i + 2] === 0x4a && img.data[i + 3] === 255) return true;
    }
    return false;
  };
  assert.equal(hasGoldPixel(mainCanvas.lastImage), true, 'Coordenador deve desenhar coroa dourada');
  assert.equal(hasGoldPixel(subCanvas.lastImage), false, 'Subagente não deve desenhar coroa');

  // Ícones e títulos de contexto e tempo
  const ctxEl = crewCard.querySelector('.agent-ctx');
  const timeEl = crewCard.querySelector('.agent-time');
  assert.equal(ctxEl.title, 'Contexto do subagente');
  assert.match(ctxEl.textContent, /20%/);
  assert.equal(timeEl.title, 'Tempo desde o início');
  assert.match(timeEl.textContent, /1:00/);

  // Abrir detalhes pelo chevron: tarefa, tokens/contexto, modelo, barra Tarefa e sem botão de parar
  toggle.click();
  assert.equal(detail.hidden, false);
  assert.equal(toggle.attributes['aria-expanded'], 'true');
  assert.equal(detail.querySelector('.agent-task').textContent, 'Conferir contraste do tema claro');
  assert.equal(detail.querySelector('.agent-nums').textContent, '90k tokens · contexto 20k / 100k');
  assert.equal(detail.querySelector('.agent-model').textContent, 'gpt-5.4 · médio');
  assert.equal(detail.querySelector('.agent-bar-lbl').textContent, 'Tarefa');
  assert.equal(detail.querySelector('.agent-bar .track').attributes['aria-valuenow'], '50');
  assert.equal(crewCard.querySelector('[data-stop-agent]'), null);
  assert.doesNotMatch(crewCard.innerHTML, /Parar/);

  // Refresh de 5s preserva subagente expandido
  h.api.accept(payload({ usedTokens: 15000, limitTokens: 100000 }, [{ ...agent, consumedTokens: 95000 }]));
  assert.equal(h.document.getElementById('ad-agent-a').hidden, false);
  assert.equal(h.document.getElementById('crew-card').querySelector('[data-agent-toggle="agent-a"]').attributes['aria-expanded'], 'true');

  // Cabeçalho recolhe a lista
  const crewToggle = h.document.getElementById('crew-card').querySelector('[data-toggle="crew"]');
  crewToggle.click();
  assert.equal(crewToggle.attributes['aria-expanded'], 'false');
  assert.equal(h.document.getElementById('b-crew').hidden, true);
  h.api.dispose();
});

test('resultado congela duração, some em seis segundos e não reaparece na consulta seguinte', async () => {
  const h = harness();
  await flush();
  const agent = { id: 'done-a', name: 'Concluído', state: 'done', startedAt: '2026-11-18T14:54:00Z', endedAt: null };
  h.api.accept(payload({}, [agent]));
  assert.equal(h.document.getElementById('crew-card').hidden, false);
  assert.equal(h.document.getElementById('crew-card').querySelector('.agent-time span').textContent, '—');
  h.advance(5999);
  h.api.renderCrew();
  assert.equal(h.document.getElementById('crew-card').hidden, false);
  h.advance(1);
  h.api.renderCrew();
  assert.equal(h.document.getElementById('crew-card').hidden, true);
  h.api.accept(payload({}, [agent]));
  assert.equal(h.document.getElementById('crew-card').hidden, true);
  h.api.dispose();
});

test('erro da conta mantém telemetria válida e desaparece após recuperação', async () => {
  const h = harness();
  await flush();
  const next = payload({ usedTokens: 30000, limitTokens: 100000 }, [], []);
  next.accountError = 'Falha real no app-server.';
  next.conversation.activity = { state: 'file', detail: 'docs/architecture.md' };
  assert.equal(h.api.accept(next), true);
  assert.match(h.document.getElementById('account-error').textContent, /Falha real no app-server/);
  assert.equal(h.document.getElementById('context-value').textContent, '30%');
  assert.equal(h.document.getElementById('activity-title').textContent, 'Lendo um arquivo');
  assert.equal(h.document.getElementById('activity-detail').textContent, 'docs/architecture.md');

  h.api.accept(payload({ usedTokens: 31000, limitTokens: 100000 }));
  assert.equal(h.document.getElementById('account-error'), null);
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '14%');
  h.api.dispose();
});

test('chegada de agente rearma relógio de 15 para 1 segundo e expira resultado no prazo', async () => {
  const h = harness();
  await flush();
  assert.ok([...h.timers.values()].some((timer) => timer.ms === 15000));
  assert.ok(![...h.timers.values()].some((timer) => timer.ms === 1000));
  h.api.accept(payload({}, [{ id: 'new-agent', name: 'Resultado', state: 'done', startedAt: '2026-11-18T14:54:00Z', endedAt: '2026-11-18T14:55:00Z' }]));
  const [clockId, clockTimer] = [...h.timers].find(([, timer]) => timer.ms === 1000);
  assert.equal(h.document.getElementById('crew-card').hidden, false);
  h.advance(6000);
  h.timers.delete(clockId);
  clockTimer.fn();
  assert.equal(h.document.getElementById('crew-card').hidden, true);
  assert.ok(![...h.timers.values()].some((timer) => timer.ms === 1000));
  h.api.dispose();
});

test('troca da conversa apaga leituras e rejeita resposta com vínculo incompatível', async () => {
  const h = harness();
  await flush();
  h.api.syncHostContext({ threadId: 'thread-b', theme: 'light' });
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '—');
  assert.equal(h.document.getElementById('crew-card').hidden, true);
  assert.equal(h.api.accept(payload({ usedTokens: 50000, limitTokens: 100000 })), false);
  assert.equal(h.api.hostSignals().threadId, 'thread-b');
  assert.equal(h.document.documentElement.dataset.theme, 'light');
  h.api.dispose();
});

test('timeout informa falha sem iniciar consulta sobreposta; fechar limpa timers e listeners', async () => {
  const h = harness({ unresolved: true });
  await flush();
  const watchdog = [...h.timers.values()].find((timer) => timer.ms === 20000);
  watchdog.fn();
  await h.api.update();
  assert.equal(h.calls, 1);
  assert.equal(h.document.getElementById('read-error').hidden, false);
  h.api.dispose();
  assert.equal(h.timers.size, 0);
  assert.equal(h.listeners.size, 0);
});

test('aba oculta pausa timers inclusive do mascote; falha conserva conta antiga com aviso e limpa telemetria', async () => {
  const h = harness();
  await flush();
  const active = payload({ usedTokens: 50000, limitTokens: 100000 });
  active.conversation.activity = { state: 'editing', detail: 'panel.css' };
  h.api.accept(active);
  assert.ok(h.timers.size > 0);
  h.api.showError('Conexão indisponível.');
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '14%');
  assert.equal(h.document.getElementById('context-value').textContent, '—');
  assert.match(h.document.getElementById('read-error').textContent, /última leitura/);

  h.document.hidden = true;
  h.listeners.get('document:visibilitychange')();
  assert.equal(h.timers.size, 0);
  await h.api.update();
  assert.equal(h.calls, 1);

  h.document.hidden = false;
  h.listeners.get('document:visibilitychange')();
  await flush();
  assert.equal(h.calls, 2);
  assert.ok(h.timers.size > 0);
  h.api.dispose();
});

test('painel oculto confirma inicialização MCP mesmo com ponte direta', async () => {
  const h = harness({ hidden: true, autoInitialize: false });
  const init = h.messages[0].message;
  assert.equal(init.method, 'ui/initialize');
  assert.equal(h.calls, 0);
  h.listeners.get('message')({
    source: h.parent, origin: 'https://host.test',
    data: { jsonrpc: '2.0', id: init.id, result: { hostContext: { threadId: 'thread-a' } } },
  });
  await flush();
  assert.equal(h.messages[1].message.method, 'ui/notifications/initialized');
  assert.equal(h.calls, 0);

  h.document.hidden = false;
  h.listeners.get('document:visibilitychange')();
  await flush();
  assert.equal(h.calls, 1);
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '14%');
  h.api.dispose();
});

test('ponte direta funciona em host antigo sem resposta de inicialização', async () => {
  const h = harness({ autoInitialize: false });
  assert.equal(h.calls, 0);
  const timeout = [...h.timers.values()].find(({ ms }) => ms === 2000);
  assert.ok(timeout);
  timeout.fn();
  await flush();
  assert.equal(h.calls, 1);
  h.api.dispose();
});

test('fallback faz handshake MCP Apps e só aceita resposta do parent e origem vinculada', async () => {
  const h = harness({ direct: false });
  await flush();
  const init = h.messages[0].message;
  assert.equal(init.method, 'ui/initialize');
  assert.equal(init.params.protocolVersion, '2026-01-26');
  const receive = h.listeners.get('message');
  receive({ source: {}, origin: 'https://host.test', data: { jsonrpc: '2.0', id: init.id, result: { hostContext: { theme: 'light' } } } });
  await flush();
  assert.equal(h.messages.length, 1);
  receive({ source: h.parent, origin: 'https://host.test', data: { jsonrpc: '2.0', id: init.id, result: { hostContext: { theme: 'light' } } } });
  await flush();
  assert.ok(h.messages.some((item) => item.message.method === 'ui/notifications/initialized'));
  const request = h.messages.find((item) => item.message.method === 'tools/call').message;
  receive({ source: h.parent, origin: 'https://wrong.test', data: { jsonrpc: '2.0', id: request.id, result: fixture() } });
  await flush();
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '—');
  receive({ source: h.parent, origin: 'https://host.test', data: { jsonrpc: '2.0', id: request.id, result: fixture() } });
  await flush();
  assert.equal(h.document.getElementById('acc-card').querySelector('.win-val b').textContent, '14%');
  h.api.dispose();
});

test('tema e variáveis CSS do host são aplicados e movimento reduzido congela animações', async () => {
  const h = harness({ reducedMotion: true, prefersLight: true });
  await flush();
  assert.equal(h.document.documentElement.dataset.theme, 'dark');
  h.api.syncHostContext({
    theme: 'light',
    styles: {
      variables: {
        '--color-background-primary': '#fefefe',
        '--font-sans': 'Inter, sans-serif',
        '--unsafe-prop': 'ignored',
      },
    },
  });
  assert.equal(h.document.documentElement.dataset.theme, 'light');
  assert.equal(h.document.documentElement.style.getPropertyValue('--color-background-primary'), '#fefefe');
  assert.equal(h.document.documentElement.style.getPropertyValue('--font-sans'), 'Inter, sans-serif');
  assert.equal(h.document.documentElement.style.getPropertyValue('--unsafe-prop'), '');
  assert.equal(h.document.documentElement.dataset.motion, 'reduced');

  // Em movimento reduzido, estado animado (done) não agenda timers de animação do mascote
  const p = payload();
  p.conversation.activity = { state: 'done' };
  h.api.accept(p);
  assert.equal([...h.mascot.instances].every((inst) => inst.timer === null), true);
  h.api.dispose();
});
