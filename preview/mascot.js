/* Codex Usage HUD — mascote em pixel art 32×32.
   Fonte única: a prévia, a galeria e sprites/build-sprites.mjs desenham a partir daqui.
   Script clássico (funciona por file://) e também carregável no Node via vm. */
(function (root) {
  'use strict';

  const SIZE = 32;
  // Paleta fixa de 7 cores. Letras usadas nos desenhos abaixo.
  const PALETTE = {
    k: '#1b2470', // azul escuro (contorno)
    b: '#3d5ce0', // azul médio
    s: '#86a6ff', // azul claro
    c: '#62f0e6', // ciano da tela
    n: '#0c1022', // quase-preto da tela
    w: '#ffffff', // branco de brilho
    g: '#f0be4a', // dourado da coroa
  };

  // Corpo: 20×24, carimbado em (2,7). Cabeça de terminal 20×16, tela 14×10.
  const BODY = [
    '..kkkkkkkkkkkkkkkk..',
    '.kssssssssssssssssk.',
    'ksbbbbbbbbbbbbbbbbbk',
    'ksbbnnnnnnnnnnnnbbbk',
    'ksbnnnnnnnnnnnnnnbbk',
    'ksbnnnnnnnnnnnnnnbbk',
    'ksbnnnnnnnnnnnnnnbbk',
    'ksbnnnnnnnnnnnnnnbbk',
    'ksbnnnnnnnnnnnnnnbbk',
    'kbbnnnnnnnnnnnnnnbbk',
    'kbbnnnnnnnnnnnnnnbbk',
    'kbbnnnnnnnnnnnnnnbbk',
    'kbbbnnnnnnnnnnnnbbbk',
    'kbbbbbbbbbbbbbbbbbbk',
    '.kbbbbbbbbbbbbbbbbk.',
    '..kkkkkkkkkkkkkkkk..',
    '.....kbbbbbbbbk.....',
    '...kbksbbbbbbbkbk...',
    '...kbksbbccbbbkbk...',
    '...kkksbbbbbbbkkk...',
    '.....kbbbbbbbbk.....',
    '......kkkkkkkk......',
    '......kbk..kbk......',
    '......kkk..kkk......',
  ];
  const BODY_AT = [2, 7];
  const SCREEN_AT = [5, 10]; // origem da tela (14×10)
  const CROWN = ['g..gg..g', 'gg.gg.gg', 'gggwwggg', 'gggggggg'];
  const CROWN_AT = [8, 3];

  // Olhos e boca, em coordenadas da tela.
  const EYES = {
    chev: [2, 2, ['cc..', '.cc.', '..cc', '.cc.', 'cc..']],
    blink: [2, 4, ['cccc']],
    lid: [2, 4, ['cccc', '.cc.']],
    o: [2, 3, ['.cc.', 'c..c', 'c..c', '.cc.']],
    eq: [2, 3, ['cccc', '....', 'cccc']],
    down: [2, 4, ['c..c', '.cc.']],
    dot: [3, 4, ['cc', 'cc']],
    up: [2, 3, ['.cc.', 'c..c']],
    x: [2, 3, ['c..c', '.cc.', '.cc.', 'c..c']],
    star: [2, 2, ['.c..', 'cwc.', '.c..', '....', '....']],
    dollar: [2, 2, ['.ccc', 'c...', '.cc.', '...c', 'ccc.']],
    dchev: [1, 2, ['c..c..', '.c..c.', '..c..c', '.c..c.', 'c..c..']],
  };
  const MOUTHS = {
    cursor: [7, 6, ['ccccc']],
    cursorR: [8, 6, ['ccccc']],
    ibeam: [8, 2, ['ccc', '.c.', '.c.', '.c.', 'ccc']],
    q: [8, 2, ['.cc.', 'c..c', '..c.', '....', '..c.']],
    smile: [7, 5, ['c...c', '.ccc.']],
    lines: [7, 3, ['ccccc', '.....', 'cccc.', '.....', 'ccc..']],
    flat: [7, 5, ['cccc']],
    tilde: [7, 4, ['.c...', 'c.c.c', '...c.']],
    o2: [8, 3, ['.cc.', 'c..c', 'c..c', '.cc.']],
  };

  // ── Acessórios (pixels, zona livre à direita x23–31 e topo) ──
  const P = {
    cloud: ['.kkk.kkk.', 'kwwwkwwwk', 'kwwwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'],
    globe: ['..kkkk..', '.kbbbbk.', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', '.kbbbbk.', '..kkkk..'],
    browser: ['kkkkkkkkk', 'kwswssssk', 'kkkkkkkkk', 'kwwwwwwwk', 'kwssswwwk', 'kwwwwwwwk', 'kwsswwwwk', 'kkkkkkkkk'],
    page: ['kkkkkkkk', 'kbbbbbbk', 'kwwwwwwk', 'kwsssswk', 'kwwwwwwk', 'kwssswwk', 'kwwwwwwk', 'kwsssswk', 'kwwwwwwk', 'kkkkkkkk'],
    file: ['kkkkk...', 'kwwwkk..', 'kwwwksk.', 'kwwwkkkk', 'kwwwwwwk', 'kwbbcwwk', 'kwwwwwwk', 'kwcbbbwk', 'kwwwwwwk', 'kwbcwwwk', 'kkkkkkkk'],
    lens: ['.kkkk....', 'kssssk...', 'kswwsk...', 'kswssk...', 'kssssk...', '.kkkkbk..', '.....kbk.', '......kbk', '.......k.'],
    pencil: ['.....kk.', '....ksk.', '...kggk.', '..kggk..', '.kggk...', 'kwwk....', 'knk.....'],
    term: ['kkkkkkkkk', 'ksssssssk', 'knnnnnnnk', 'knnnnnnnk', 'knnnnnnnk', 'knnnnnnnk', 'knnnnnnnk', 'kkkkkkkkk'],
    mini: ['.kkkk.', 'kbbbbk', 'kbncbk', 'kbbbbk', '.kkkk.', '.k..k.'],
    bubbleQ: ['.kkkkkkk.', 'kwwwwwwwk', 'kwwbbbwwk', 'kwwwwbwwk', 'kwwwbbwwk', 'kwwwbwwwk', 'kwwwwwwwk', 'kwwwbwwwk', '.kkkkkkk.', '.kk......', 'k........'],
    picture: ['kkkkkkkkk', 'knnnnnggk', 'knnnnnggk', 'knnnnnnnk', 'knnnsnnnk', 'knnsssnnk', 'knsssssbk', 'kkkkkkkkk'],
    watch: ['...kkk...', '....k....', '..kkkkk..', '.kwwwwwk.', 'kwwwwwwwk', 'kwwwwwwwk', 'kwwwnwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'],
    hourglass: ['kkkkkkk', '.k...k.', '.k...k.', '..k.k..', '..k.k..', '.k...k.', '.k...k.', 'kkkkkkk'],
    key: ['.kkkkkkk.', 'kwwwwwwwk', 'kwwwwwbwk', 'kwbwwwbwk', 'kbbbbbbwk', 'kwbwwwwwk', 'ksssssssk', '.kkkkkkk.'],
    warn: ['....k....', '...kgk...', '...kgk...', '..kgkgk..', '..kgkgk..', '.kgggggk.', '.kggkggk.', 'kkkkkkkkk'],
    plug: ['kkkk.', 'kbbkk', 'kbbks', 'kbbk.', 'kbbks', 'kbbkk', 'kkkk.'],
    sparkS: ['.g.', 'gwg', '.g.'],
    sparkL: ['..g..', '..g..', 'ggwgg', '..g..', '..g..'],
  };

  // Estados: chave estável → rótulo PT-BR, quadros, velocidade, flutuação.
  const STATES = [
    { key: 'idle', label: 'À disposição', note: 'Cursor piscando; pisca os olhos de vez em quando', frames: 6, speed: 480, float: true },
    { key: 'thinking', label: 'Pensando', note: 'Reticências na tela e nuvem de pensamento', frames: 3, speed: 320, float: true },
    { key: 'web', label: 'Pesquisa na web', note: 'Olho redondo e globo girando', frames: 4, speed: 240, float: true },
    { key: 'browser', label: 'Usando o navegador', note: 'Olhar focado; ponteiro navegando na janela', frames: 3, speed: 420, float: true },
    { key: 'page', label: 'Lendo uma página', note: 'Olhos para baixo; linha lida desce', frames: 3, speed: 420, float: true },
    { key: 'file', label: 'Lendo um arquivo', note: 'Linhas de texto na tela; arquivo de código', frames: 4, speed: 360, float: true },
    { key: 'search', label: 'Buscando no projeto', note: 'Dois olhos varrendo; lupa em movimento', frames: 4, speed: 260, float: true },
    { key: 'editing', label: 'Editando arquivo', note: 'Cursor de texto; lápis escrevendo', frames: 4, speed: 220, float: true },
    { key: 'terminal', label: 'Comando no terminal', note: 'Prompt $ na tela; saída sendo impressa', frames: 5, speed: 280, float: true },
    { key: 'agents', label: 'Coordenando subagentes', note: 'Duplo >> ; dois minis sem coroa', frames: 2, speed: 380, float: true },
    { key: 'question', label: 'Pergunta para você', note: 'Interrogação na tela e no balão', frames: 2, speed: 460, float: true },
    { key: 'image', label: 'Gerando imagem', note: 'Olho de faísca; quadro sendo revelado', frames: 5, speed: 260, float: true },
    { key: 'tool', label: 'Usando ferramenta', note: 'Olhar concentrado; engrenagem girando', frames: 2, speed: 240, float: true },
    { key: 'timer', label: 'Timer em segundo plano', note: 'Cronômetro com ponteiro', frames: 4, speed: 520, float: true },
    { key: 'waiting', label: 'Aguardando próxima ação', note: 'Pálpebra baixa; ampulheta', frames: 4, speed: 480, float: true },
    { key: 'turnEnded', label: 'Turno encerrado', note: 'Olhar tranquilo; tecla Enter', frames: 2, speed: 800, float: true },
    { key: 'done', label: 'Concluído', note: 'Sorriso e faíscas', frames: 4, speed: 220, float: true },
    { key: 'interrupted', label: 'Interrompido', note: 'Pausa na tela; cabo desconectado', frames: 2, speed: 700, float: false },
    { key: 'error', label: 'Erro', note: 'Olhos em X, falha na tela; alerta', frames: 4, speed: 260, float: false },
  ];
  const EXTRA = { unavailable: { key: 'unavailable', label: 'Atividade indisponível', frames: 1, speed: 1000, float: false } };
  const byKey = Object.fromEntries(STATES.map((s) => [s.key, s]).concat(Object.entries(EXTRA)));

  function makeGrid() { return new Array(SIZE * SIZE).fill(null); }
  function put(g, x, y, c) { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE && c) g[y * SIZE + x] = c; }
  function stamp(g, rows, x0, y0, map) {
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch !== '.') put(g, x0 + x, y0 + y, map ? map(ch, x, y) : ch);
    }
  }
  const glyph = (g, def, dx = 0, dy = 0) => stamp(g, def[2], SCREEN_AT[0] + def[0] + dx, SCREEN_AT[1] + def[1] + dy);
  const sx = (x) => SCREEN_AT[0] + x, sy = (y) => SCREEN_AT[1] + y;

  function face(g, key, f) {
    const E = EYES, M = MOUTHS;
    switch (key) {
      case 'idle': glyph(g, f === 5 ? E.blink : E.chev); if ([0, 1, 3, 5].includes(f)) glyph(g, M.cursor); break;
      case 'thinking': glyph(g, E.chev); for (let i = 0; i <= f % 3; i++) put(g, sx(7 + i * 2), sy(6), 'c'); break;
      case 'web': glyph(g, E.o); put(g, sx(4), sy(4), 'w'); glyph(g, M.cursor); break;
      case 'browser': glyph(g, E.eq); glyph(g, M.cursor); break;
      case 'page': glyph(g, E.down); glyph(g, M.cursor); break;
      case 'file': glyph(g, E.down); glyph(g, M.lines); break;
      case 'search': { glyph(g, E.o); glyph(g, M.o2); const p = [1, 2, 2, 1][f]; put(g, sx(2 + p), sy(4), 'w'); put(g, sx(8 + p), sy(4), 'w'); break; }
      case 'editing': glyph(g, E.chev); if (f % 2 === 0) glyph(g, M.ibeam); break;
      case 'terminal': glyph(g, E.dollar); if (f % 2 === 0) glyph(g, M.cursor); break;
      case 'agents': glyph(g, E.dchev); glyph(g, M.cursorR); break;
      case 'question': glyph(g, E.chev); glyph(g, M.q); break;
      case 'image': glyph(g, E.star); glyph(g, M.cursor); break;
      case 'tool': glyph(g, E.dot); glyph(g, M.flat); break;
      case 'timer': glyph(g, E.dot); glyph(g, M.cursor); break;
      case 'waiting': glyph(g, E.lid); if (f < 2) glyph(g, M.cursor); break;
      case 'turnEnded': glyph(g, E.up); glyph(g, M.cursor); break;
      case 'done': glyph(g, E.up); glyph(g, M.smile); break;
      case 'interrupted': stamp(g, ['cc..cc', 'cc..cc', 'cc..cc', 'cc..cc', 'cc..cc'], sx(4), sy(2)); break;
      case 'error':
        if (f === 3) { glyph(g, E.x, 1); glyph(g, M.tilde, -1); for (let x = 1; x < 13; x += 2) put(g, sx(x), sy(8), 'b'); }
        else { glyph(g, E.x); glyph(g, M.tilde); }
        break;
      case 'unavailable': glyph(g, E.blink); break;
      default: glyph(g, E.chev); glyph(g, M.cursor);
    }
  }

  function prop(g, key, f) {
    switch (key) {
      case 'thinking':
        stamp(g, P.cloud, 23, 0);
        for (let i = 0; i < 3; i++) put(g, 25 + i * 2, 3, i <= f % 3 ? 'b' : 's');
        put(g, 22, 6, 's'); put(g, 21, 5 + (f % 2), null);
        break;
      case 'web': {
        stamp(g, P.globe, 23, 12);
        for (let x = 1; x < 7; x++) put(g, 23 + x, 16, 'c');
        const m = [2, 3, 4, 5][f];
        for (let y = 1; y < 7; y++) if (!(y === 1 || y === 6) || (m > 1 && m < 6)) put(g, 23 + m, 12 + y, 'c');
        put(g, 25, 14, 'w');
        break;
      }
      case 'browser': {
        stamp(g, P.browser, 23, 11);
        const [ax, ay] = [[27, 14], [29, 15], [25, 16]][f];
        stamp(g, ['k..', 'kk.', 'kwk', 'kk.'], ax, ay);
        break;
      }
      case 'page': {
        stamp(g, P.page, 23, 10);
        const row = [3, 5, 7][f];
        for (let x = 2; x < 6; x++) if (g[(10 + row) * SIZE + 23 + x] === 's') put(g, 23 + x, 10 + row, 'c');
        put(g, 22, 10 + row, 'c');
        break;
      }
      case 'file':
        stamp(g, P.file, 23, 10 + (f < 2 ? 0 : 1));
        break;
      case 'search': {
        const [x, y] = [[22, 13], [23, 12], [23, 14], [22, 14]][f];
        stamp(g, P.lens, x, y);
        break;
      }
      case 'editing': {
        const o = f % 2;
        stamp(g, P.pencil, 24, 12 + o);
        for (let i = 0; i <= f; i++) put(g, 24 + i, 20, 'c');
        break;
      }
      case 'terminal': {
        stamp(g, P.term, 23, 12);
        const lines = ['c.ccc', 'ccccc', 'c.cc', 'cccc'];
        for (let i = 0; i < Math.min(f, 4); i++) stamp(g, [lines[i]], 24, 14 + i);
        if (f < 4) put(g, 24 + (f === 0 ? 0 : 0), 14 + f, 'w');
        break;
      }
      case 'agents':
        stamp(g, P.mini, 24, 11 + (f === 0 ? 0 : 1));
        stamp(g, P.mini, 25, 20 + (f === 0 ? 1 : 0));
        put(g, 22, 18, 's'); put(g, 23, 18, 's');
        break;
      case 'question':
        stamp(g, P.bubbleQ, 23, f === 0 ? 0 : 1);
        break;
      case 'image': {
        stamp(g, P.picture, 23, 12);
        const shown = f + 2; // linhas reveladas
        for (let y = shown; y < 7; y++) for (let x = 1; x < 8; x++) put(g, 23 + x, 12 + y, 'n');
        if (shown < 7) for (let x = 1; x < 8; x++) put(g, 23 + x, 12 + shown, 'c');
        if (f % 2 === 0) stamp(g, P.sparkS, 29, 8); else put(g, 30, 9, 'w');
        break;
      }
      case 'tool': gear(g, 23, 12, f % 2); break;
      case 'timer': {
        stamp(g, P.watch, 23, 11);
        const hand = [[[4, 4], [4, 5]], [[5, 6], [6, 6]], [[4, 7], [4, 8]], [[2, 6], [3, 6]]][f];
        for (const [x, y] of hand) put(g, 23 + x, 11 + y, 'b');
        break;
      }
      case 'waiting': {
        stamp(g, P.hourglass, 24, 11);
        const row = (r, full) => { if (full) for (let x = 2; x < 5; x++) put(g, 24 + x, 11 + r, 'g'); else put(g, 27, 11 + r, 'g'); };
        const top = [[1, 2, 3], [2, 3], [3], []][f];
        for (const r of top) row(r, r !== 3);
        if (f < 3) row(4, false);
        const bottom = [[[6, false]], [[6, true]], [[6, true], [5, false]], [[6, true], [5, true]]][f];
        for (const [r, full] of bottom) row(r, full);
        break;
      }
      case 'turnEnded':
        stamp(g, P.key, 23, 13 + (f === 1 ? 1 : 0));
        break;
      case 'done': {
        const sets = [[['L', 25, 1], ['S', 1, 4], ['S', 28, 16]], [['S', 26, 2], ['L', 0, 2], ['S', 27, 14]], [['L', 25, 1], ['S', 1, 4], ['L', 27, 13]], [['S', 26, 2], ['S', 0, 3], ['S', 28, 16]]][f];
        for (const [t, x, y] of sets) stamp(g, t === 'L' ? P.sparkL : P.sparkS, x, y);
        break;
      }
      case 'interrupted': {
        for (const [x, y] of [[19, 26], [20, 27], [21, 27], [22, 28], [23, 28]]) put(g, x, y, 'k');
        const o = f === 0 ? 0 : 1;
        stamp(g, P.plug, 24 + o, 25);
        stamp(g, ['kk', 'kn', 'kk', 'kn', 'kk'], 30, 26);
        break;
      }
      case 'error':
        stamp(g, P.warn, 23, 10, (ch) => (ch === 'g' && f % 2 === 1 ? 'w' : ch));
        break;
      default: break;
    }
  }

  function gear(g, x0, y0, rot) {
    const cx = 4, cy = 4;
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= 1.1) put(g, x0 + x, y0 + y, 'n');
      else if (d <= 2.6) put(g, x0 + x, y0 + y, 's');
      else if (d <= 3.4) put(g, x0 + x, y0 + y, 'k');
    }
    const teeth = rot === 0 ? [[4, 0], [4, 8], [0, 4], [8, 4]] : [[1, 1], [7, 1], [1, 7], [7, 7]];
    for (const [x, y] of teeth) put(g, x0 + x, y0 + y, 'k');
    put(g, x0 + 3, y0 + 2, 'w');
  }

  /** Grade 32×32 com letras da paleta (ou null). */
  function render(key, frame = 0, opts = {}) {
    const st = byKey[key] || byKey.idle;
    const f = ((frame % st.frames) + st.frames) % st.frames;
    const g = makeGrid();
    stamp(g, BODY, BODY_AT[0], BODY_AT[1]);
    if (opts.crown !== false) stamp(g, CROWN, CROWN_AT[0], CROWN_AT[1]);
    if (opts.base) return g;
    face(g, st.key, f);
    prop(g, st.key, f);
    return g;
  }

  function crownGrid() { const g = makeGrid(); stamp(g, CROWN, CROWN_AT[0], CROWN_AT[1]); return g; }

  function hexToRgba(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]; }
  /** RGBA 32×32 (para exportar PNG). */
  function toRGBA(grid) {
    const out = new Uint8Array(SIZE * SIZE * 4);
    grid.forEach((c, i) => { if (c) out.set(hexToRgba(PALETTE[c]), i * 4); });
    return out;
  }

  // ── Navegador ────────────────────────────────────────────────
  const instances = new Set();
  let reduced = false;
  const media = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const isReduced = () => reduced || (media ? media.matches : false);

  function paint(canvas, grid) {
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(SIZE, SIZE);
    img.data.set(toRGBA(grid));
    ctx.putImageData(img, 0, 0);
  }

  /** Monta um mascote animado num elemento. Retorna controlador. */
  function mount(el, opts = {}) {
    const canvas = el.ownerDocument.createElement('canvas');
    canvas.width = SIZE; canvas.height = SIZE;
    canvas.className = 'px-mascot';
    el.appendChild(canvas);
    const self = { el, canvas, state: null, crown: opts.crown !== false, frame: 0, timer: null };
    self.draw = () => paint(canvas, render(self.state, self.frame, { crown: self.crown }));
    self.tick = () => {
      clearTimeout(self.timer);
      const st = byKey[self.state] || byKey.idle;
      if (isReduced() || st.frames < 2) { self.frame = 0; self.draw(); return; }
      self.draw();
      self.timer = setTimeout(() => { self.frame = (self.frame + 1) % st.frames; self.tick(); }, st.speed);
    };
    self.set = (key, crown) => {
      if (crown !== undefined) self.crown = crown;
      const changed = key !== self.state;
      self.state = byKey[key] ? key : 'idle';
      el.dataset.state = self.state;
      el.dataset.float = String(!!byKey[self.state].float);
      if (changed) {
        self.frame = 0;
        el.classList.remove('px-enter'); void el.offsetWidth; el.classList.add('px-enter');
      }
      self.tick();
      return self;
    };
    self.destroy = () => { clearTimeout(self.timer); instances.delete(self); canvas.remove(); };
    instances.add(self);
    return self.set(opts.state || 'idle');
  }

  function setReducedMotion(on) {
    reduced = !!on;
    if (root.document) root.document.documentElement.dataset.motion = isReduced() ? 'reduced' : 'full';
    instances.forEach((i) => i.tick());
  }
  if (media && media.addEventListener) media.addEventListener('change', () => setReducedMotion(reduced));

  const api = { SIZE, PALETTE, STATES, byKey, render, crownGrid, toRGBA, mount, setReducedMotion, isReduced, instances };
  root.CodexPulseMascot = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
