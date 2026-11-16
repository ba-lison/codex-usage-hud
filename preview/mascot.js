/* Codex Usage HUD — mascote em pixel art, montado em camadas.
   Silhueta: célula (0,0) do sprite original do Codex (plugins/usage-panel/ui/codex.webp),
   reduzida 4× por média de área (preview/tools/derive-from-original.mjs) e espelhada pela
   metade direita para ficar frontal e simétrica. O corpo é separado em camadas (cabeça,
   tronco, braço esquerdo, braço direito, pernas) e cada quadro posiciona as camadas:
   balanço do corpo, inclinação da cabeça, braços e acessório na mão. A coroa é ancorada
   no centro medido do topo da cabeça em todo quadro.
   Fonte única: prévia, galeria e sprites/build-sprites.mjs desenham a partir daqui.
   Script clássico (funciona por file://) e também carregável no Node via vm. */
(function (root) {
  'use strict';

  const W = 64, H = 56;
  const PALETTE = {
    k: '#101c3a', // contorno
    n: '#203060', // tela e sombras profundas
    d: '#3e5ece', // azul sombra
    b: '#527cf0', // azul médio
    s: '#72a0ff', // azul claro (nuvem)
    c: '#6ee6f5', // ciano do rosto
    w: '#ffffff', // brilho
    g: '#f0be4a', // dourado da coroa
  };
  const SOURCE = { stand: [0, 0] };

  // Célula (0,0) reduzida e quantizada (36×43), como sai de derive-from-original.mjs.
  const STAND = [
    '.............kkkk...................',
    '...........kndddddnk..kkk...........',
    '..........nbsssssssdkddddnk.........',
    '.........nssssssssssbssssssn........',
    '........nsssssssssssssssssssn.......',
    '........dssssssssssssssssssssk......',
    '.......ksssssssssssssssssssssdk.....',
    '.....kknbsssssssssssssssssssssn.....',
    '....ndssssssssssssssssssssssssnk....',
    '...dsssssssssssssssssssssssssssbn...',
    '..nsssssssssssssssssssssssssssssbn..',
    '.kdsssssssssdddddddddddddbbssssssbk.',
    '.nbbssssssdnnnnnnnnnnnnnkkkndsssssn.',
    'kdbbbbsssdnnnnnnnnnnnnnnnnnnkdssssbk',
    'nbbbbbbssnnnnnnnnnnnnnnnnnnnnnbssssk',
    'ndbbbbbbsknnnbnnnnnnnnnnnnnnnkdssssk',
    'ndbbbbbbbknnnccnnnnnnnnnnnnnnkdbbbbk',
    'kdbbbbbbbknnndccnnnnnnnnnnnnnkdbbbbk',
    'kddbbbbbbknnnnnccnnnnnnnnnnnnkdbbbbk',
    'knddbbbbbknnnnncsnnnnnnnnnnnnkdbbbdk',
    '.kndbbbbbknnndcsnnnnndccccsnnkdbbbn.',
    '..nbbbbbbknnncbnnnnnnnddddnnnkdbbbn.',
    '..kdbbbbbnnnnnnnnnnnnnnnnnnnnkdbbbn.',
    '..kdbbbbbdnnnnnnnnnnnnnnnnnnnnbbbbk.',
    '..kddbbbbbnnnnnnnnnnnnnnnnnnnbbbbnk.',
    '...kdddbbbbdnnkkkkkkkkkkknndbbbbdk..',
    '....nddddbbbbbbbbbbbbbbbbbbbbbbdk...',
    '....knddddbbbbbbbbbbbbbbbbbbbdnk....',
    '......knnnddddbbbbbbbbbbbddnnk......',
    '........knnkknkkkkkkkkknnknk........',
    '.......kdddndddddddddddddnndk.......',
    '......kdbbdndbbbssbbbbbbbdkddk......',
    '.....knbbbnnbbbbscsbssssbbndbdk.....',
    '.....kdbbbndbbbbbcsbsccsbbndbbn.....',
    '.....ndbbbnddbbbssbbbbbbbbndbbbk....',
    '....kddbbdkdddbbbbbbbbbbbdkdbbbk....',
    '....kndbbdknddddddddbbbbdkkddbbk....',
    '.....kdddk.kdddddddddddnnk.kddn.....',
    '......kkk..kdddnnknnnnnddk..kkk.....',
    '...........kdbbbdk.kddbbdk..........',
    '...........kdbbbdk.kdbbbn...........',
    '...........kndbbn..kddddk...........',
    '............kkkkk..kkkkkk...........',
  ];
  const CROWN = ['g...gg...g', 'gg.gggg.gg', 'gggggggggg', 'ggwggggwgg', 'gggggggggg'];

  // ── Grade genérica ───────────────────────────────────────────
  const grid = (w, h) => ({ w, h, a: new Array(w * h).fill(null) });
  const at = (g, x, y) => (x >= 0 && y >= 0 && x < g.w && y < g.h ? g.a[y * g.w + x] : null);
  function put(g, x, y, c) { if (x >= 0 && y >= 0 && x < g.w && y < g.h) g.a[y * g.w + x] = c; }
  function stamp(g, rows, x0, y0, map) {
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch !== '.') put(g, x0 + x, y0 + y, map ? map(ch, x, y) : ch);
    }
  }
  function blit(dst, src, x0, y0) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = at(src, x, y); if (c) put(dst, x0 + x, y0 + y, c); } }
  const fromRows = (rows) => { const g = grid(rows[0].length, rows.length); stamp(g, rows, 0, 0); return g; };
  function crop(src, x0, y0, w, h) { const g = grid(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(g, x, y, at(src, x0 + x, y0 + y)); return g; }
  // Gira 90°: ccw leva a parte de baixo (mão) para a direita; cw, para a esquerda.
  function rot(src, ccw) { const g = grid(src.h, src.w); for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { if (ccw) put(g, y, src.w - 1 - x, at(src, x, y)); else put(g, src.h - 1 - y, x, at(src, x, y)); } return g; }
  function flipV(src) { const g = grid(src.w, src.h); for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) put(g, x, src.h - 1 - y, at(src, x, y)); return g; }
  function outline(g) {
    const edge = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (at(g, x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !at(g, x + dx, y + dy))) edge.push([x, y]);
    edge.forEach(([x, y]) => put(g, x, y, 'k'));
    return g;
  }
  function bbox(g) {
    let x0 = g.w, y0 = g.h, x1 = -1, y1 = -1;
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (at(g, x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }
  const bboxCrop = (g) => { const b = bbox(g); return crop(g, b.x0, b.y0, b.w, b.h); };
  // EPX/Scale2x: amplia 2× suavizando diagonais, sem misturar cores.
  function epx(src) {
    const out = grid(src.w * 2, src.h * 2);
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const P = at(src, x, y), A = at(src, x, y - 1), B = at(src, x + 1, y), C = at(src, x - 1, y), D = at(src, x, y + 1);
      put(out, 2 * x, 2 * y, C === A && C !== D && A !== B ? A : P);
      put(out, 2 * x + 1, 2 * y, A === B && A !== C && B !== D ? B : P);
      put(out, 2 * x, 2 * y + 1, D === C && D !== B && C !== A ? C : P);
      put(out, 2 * x + 1, 2 * y + 1, B === D && B !== A && D !== C ? D : P);
    }
    return out;
  }

  // ── Rig: base frontal e simétrica, separada em camadas ───────
  // Cabeça de nuvem: a redução 4× apaga os lóbulos do original, então a silhueta é
  // desenhada por círculos, simétrica: 3 lóbulos de cada lado, 3 no topo, base arredondada,
  // mais larga que alta (40×31). Sombra por lóbulo (topo claro, baixo escuro) e tela grande.
  const HEAD_W = 40, HEAD_H = 31, HEAD_DX = -2; // cabeça 4 px mais larga que o corpo (36)
  function cloudHead() {
    // Lóbulos distribuídos sobre uma elipse (contorno arredondado, não retangular):
    // topo, dois de cada lado e base mais achatada. Ângulos em graus (0 = direita, 90 = topo).
    const CX = HEAD_W / 2, CY = 15.4, A = 14.6, B = 10.2;
    const ring = [[90, 5.6], [52, 5.6], [16, 5.0], [-20, 5.0], [-56, 4.8], [-90, 4.6]];
    const lobes = ring.flatMap(([deg, r]) => { const t = deg * Math.PI / 180, x = A * Math.cos(t), y = CY - B * Math.sin(t); return x === 0 || Math.abs(x) < 1e-9 ? [[CX, y, r]] : [[CX + x, y, r], [CX - x, y, r]]; });
    const inEllipse = (px, py) => ((px - CX) / (A - 0.6)) ** 2 + ((py - CY) / (B - 0.4)) ** 2 <= 1;
    const g = grid(HEAD_W, HEAD_H);
    for (let y = 0; y < HEAD_H; y++) for (let x = 0; x < HEAD_W; x++) {
      const px = x + 0.5, py = y + 0.5;
      // lóbulo em que o pixel está mais fundo (ou o miolo)
      let best = null, depth = -Infinity;
      for (const [cx, cy, r] of lobes) { const d = r - Math.hypot(px - cx, py - cy); if (d >= 0 && d > depth) { depth = d; best = [cx, cy, r]; } }
      const inCore = inEllipse(px, py);
      if (!best && !inCore) continue;
      // miolo liso (claro em cima, médio embaixo); só a borda de baixo de cada lóbulo escurece
      let c = py < HEAD_H * 0.58 ? 's' : 'b';
      if (best && !inCore && depth < 1.6 && (py - best[1]) / best[2] > 0.45) c = c === 's' ? 'b' : 'd';
      if (py > HEAD_H - 3.5) c = 'd';
      put(g, x, y, c);
    }
    outline(g);
    // Tela grande e arredondada (22×14, cantos de raio 3), contorno escuro.
    const S = { x0: 9, x1: 30, y0: 10, y1: 23 }, cut = [3, 1, 1];
    for (let y = S.y0; y <= S.y1; y++) {
      const k = Math.min(y - S.y0, S.y1 - y), inset = k < cut.length ? cut[k] : 0;
      for (let x = S.x0 + inset; x <= S.x1 - inset; x++) {
        const edge = y === S.y0 || y === S.y1 || x === S.x0 + inset || x === S.x1 - inset;
        put(g, x, y, edge ? 'k' : 'n');
      }
    }
    for (let x = S.x0 + 3; x <= S.x1 - 3; x++) put(g, x, S.y1 + 1, 'd'); // sombra sob a tela
    return { g, screen: { x0: S.x0 + 1, x1: S.x1 - 1, y0: S.y0 + 1, y1: S.y1 - 1 } };
  }
  const BASE_ROWS = STAND.map((r) => { const R = r.slice(r.length / 2); return [...R].reverse().join('') + R; });
  const BW = BASE_ROWS[0].length, BH = BASE_ROWS.length; // 36×43
  const ROW = { torso: 29, legs: 39 }, COL = { armL: 10, armR: 26 };
  const RIG = (() => {
    const base = outline(fromRows(BASE_ROWS));
    // Tela: maior região de 'n' na cabeça; limpa o rosto original (redesenhado depois).
    const seen = new Set(); let best = [];
    for (let y = 0; y < ROW.torso; y++) for (let x = 0; x < BW; x++) {
      if (at(base, x, y) !== 'n' || seen.has(y * BW + x)) continue;
      const comp = [], stack = [[x, y]]; seen.add(y * BW + x);
      while (stack.length) {
        const [cx, cy] = stack.pop(); comp.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, k = ny * BW + nx; if (at(base, nx, ny) === 'n' && !seen.has(k)) { seen.add(k); stack.push([nx, ny]); } }
      }
      if (comp.length > best.length) best = comp;
    }
    const sy = best.map((p) => p[1]), sx = best.map((p) => p[0]);
    const screen = { x0: Math.min(...sx), x1: Math.max(...sx), y0: Math.min(...sy), y1: Math.max(...sy) };
    for (let y = screen.y0; y <= screen.y1; y++) { const row = best.filter((p) => p[1] === y).map((p) => p[0]); if (row.length) for (let x = Math.min(...row); x <= Math.max(...row); x++) put(base, x, y, 'n'); }
    // Peito: limpa e redesenha o ">-" do original, centrado.
    for (let y = 31; y <= 35; y++) for (let x = COL.armL + 1; x < COL.armR - 1; x++) if ('cs'.includes(at(base, x, y))) put(base, x, y, 'b');
    stamp(base, ['c.....', '.c.ccc', 'c.....'], 15, 32);
    const cloud = cloudHead(), head = cloud.g;
    const torso = outline(crop(base, COL.armL, ROW.torso, COL.armR - COL.armL, ROW.legs - ROW.torso));
    const armL = outline(crop(base, 0, ROW.torso, COL.armL, ROW.legs - ROW.torso));
    const armR = outline(crop(base, COL.armR, ROW.torso, BW - COL.armR, ROW.legs - ROW.torso));
    const legs = crop(base, 0, ROW.legs, BW, BH - ROW.legs);
    const top = bbox(crop(head, 0, 0, HEAD_W, 3));
    return { head, torso, armL, armR, armLUp: flipV(armL), armRUp: flipV(armR), armLOut: outline(rot(bboxCrop(armL), false)), armROut: outline(rot(bboxCrop(armR), true)), legs, screen: cloud.screen, headTopCx: HEAD_DX + (top.x0 + top.x1) / 2 };
  })();
  // Mão: ponto mais baixo do braço (ou mais alto, se erguido), em coordenadas do braço.
  const hand = (arm, up) => { const b = bbox(arm), y = up ? b.y0 : b.y1, xs = []; for (let x = 0; x < arm.w; x++) if (at(arm, x, y)) xs.push(x); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y }; };
  const HAND = { L: hand(RIG.armL, false), R: hand(RIG.armR, false), LUp: hand(RIG.armLUp, true), RUp: hand(RIG.armRUp, true), ROut: (() => { const b = bbox(RIG.armROut); return { x: b.x1, y: (b.y0 + b.y1) / 2 }; })() };

  const OX = 5, OY = H - BH; // origem do personagem na tela lógica

  // ── Rosto (caixa 13×7 centrada na tela) ──────────────────────
  const EYES = {
    chev: [0, 0, ['c...', 'cc..', '.cc.', '..cc', '.cc.', 'cc..', 'c...']],
    blink: [0, 3, ['cccc']],
    lid: [0, 3, ['cccc', '.cc.']],
    o: [0, 1, ['.cc.', 'c..c', 'c..c', 'c..c', '.cc.']],
    eq: [0, 2, ['cccc', '....', 'cccc']],
    down: [0, 3, ['c..c', '.cc.']],
    dot: [1, 2, ['cc', 'cc', 'cc']],
    up: [0, 2, ['.cc.', 'c..c']],
    x: [0, 1, ['c..c', '.cc.', '.cc.', 'c..c']],
    star: [0, 1, ['..c..', '..c..', 'ccwcc', '..c..', '..c..']],
    dollar: [0, 0, ['.ccc', 'c...', 'c...', '.cc.', '...c', '...c', 'ccc.']],
    dchev: [-1, 1, ['c...c..', '.c...c.', '..c...c', '.c...c.', 'c...c..']],
  };
  const MOUTHS = {
    cursor: [7, 6, ['cccccc']],
    cursorR: [8, 6, ['ccccc']],
    ibeam: [8, 0, ['ccc', '.c.', '.c.', '.c.', '.c.', '.c.', 'ccc']],
    q: [8, 0, ['.cc.', 'c..c', '...c', '..c.', '.c..', '....', '.c..']],
    smile: [7, 4, ['c....c', '.cccc.']],
    lines: [7, 1, ['cccccc', '......', 'ccccc.', '......', 'cccc..']],
    flat: [7, 4, ['ccccc']],
    tilde: [7, 3, ['.cc..c', 'c..cc.']],
    o2: [8, 1, ['.cc.', 'c..c', 'c..c', 'c..c', '.cc.']],
    squeeze: [7, 3, ['cc..cc', '.cccc.']],
  };
  function face(g, key, f, F, blink) {
    const glyph = (def, dx = 0, dy = 0) => stamp(g, def[2], F.x + def[0] + dx, F.y + def[1] + dy);
    const E = EYES, M = MOUTHS, eye = (e) => glyph(blink ? E.blink : e);
    switch (key) {
      case 'idle': eye(E.chev); if (f % 2 === 0) glyph(M.cursor); break;
      case 'thinking': eye(E.chev); for (let i = 0; i <= f % 3; i++) put(g, F.x + 7 + i * 2, F.y + 6, 'c'); break;
      case 'web': eye(E.o); if (!blink) put(g, F.x + 2, F.y + 3, 'w'); glyph(M.cursor); break;
      case 'browser': eye(E.eq); glyph(M.cursor); break;
      case 'page': eye(E.down); glyph(M.cursor); break;
      case 'file': eye(E.down); glyph(M.lines); break;
      case 'search': { glyph(E.o); glyph(M.o2); const p = [1, 2, 2, 1][f % 4]; put(g, F.x + p, F.y + 3, 'w'); put(g, F.x + 8 + p, F.y + 3, 'w'); break; }
      case 'editing': eye(E.chev); if (f % 2 === 0) glyph(M.ibeam); break;
      case 'terminal': eye(E.dollar); if (f % 2 === 0) glyph(M.cursor); break;
      case 'agents': eye(E.dchev); glyph(M.cursorR); break;
      case 'question': eye(E.chev); glyph(M.q); break;
      case 'image': eye(E.star); glyph(M.cursor); break;
      case 'tool': eye(E.dot); glyph(M.flat); break;
      case 'timer': eye(E.dot); if (f % 2 === 0) glyph(M.cursor); break;
      case 'waiting': glyph(E.lid); if (f < 2) glyph(M.cursor); break;
      case 'turnEnded': eye(E.up); glyph(M.cursor); break;
      case 'done': glyph(E.up); glyph(M.smile); break;
      case 'compacting': glyph(E.eq); glyph(M.squeeze); break;
      case 'interrupted': stamp(g, Array(7).fill('cc...cc'), F.x + 3, F.y); break;
      case 'error':
        if (f === 3) { glyph(E.x, 1); glyph(M.tilde, -1); for (let x = 0; x < 14; x += 2) put(g, F.x + x, F.y + 8, 'b'); }
        else { glyph(E.x); glyph(M.tilde); }
        break;
      case 'unavailable': glyph(E.blink); break;
      default: eye(E.chev); glyph(M.cursor);
    }
  }

  // ── Acessórios (desenho em grade 32×32, recortados e ampliados com EPX) ──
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
        for (let x = 2; x < 6; x++) if (g.a[(10 + row) * g.w + 23 + x] === 's') put(g, 23 + x, 10 + row, 'c');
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


  const LEGACY_FRAMES = { thinking: 3, web: 4, browser: 3, page: 3, file: 4, search: 4, terminal: 5, question: 2, image: 5, tool: 2, timer: 4, waiting: 4, turnEnded: 2, error: 4 };
  const SPRITES = {};
  // Recorte pela caixa que une todos os quadros, para o movimento interno continuar visível.
  function propSprite(key, f) {
    const n = LEGACY_FRAMES[key] || 1, id = key + ':' + (f % n);
    if (SPRITES[id]) return SPRITES[id];
    const frames = Array.from({ length: n }, (_, i) => { const g = grid(32, 32); prop(g, key, i); return g; });
    const u = frames.map(bbox).reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
    for (let i = 0; i < n; i++) SPRITES[key + ':' + i] = epx(crop(frames[i], u.x0, u.y0, u.x1 - u.x0 + 1, u.y1 - u.y0 + 1));
    return SPRITES[id];
  }
  const SPARK_S = epx(fromRows(['.g.', 'gwg', '.g.']));
  const SPARK_L = epx(fromRows(['..g..', '..g..', 'ggwgg', '..g..', '..g..']));
  const PLUG = epx(fromRows(['kkkk.', 'kbbkk', 'kbbks', 'kbbk.', 'kbbks', 'kbbkk', 'kkkk.']));
  let MINI_CACHE = null;
  function mini() { // o personagem montado (sem coroa) reduzido 3×, por maioria
    if (MINI_CACHE) return MINI_CACHE;
    const full = grid(W, H); full.a = compose('idle', 0, { crown: false, base: true }).g.a;
    const b = bbox(full), src = crop(full, b.x0, b.y0, b.w, b.h), w = Math.ceil(b.w / 3), h = Math.ceil(b.h / 3), m = grid(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const votes = {};
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const c = at(src, x * 3 + i, y * 3 + j) || '.'; votes[c] = (votes[c] || 0) + 1; }
      const [c] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
      if (c !== '.' && (votes['.'] || 0) < 5) put(m, x, y, c);
    }
    outline(m);
    const mx = Math.floor(w / 2); put(m, mx - 2, 5, 'c'); put(m, mx + 1, 6, 'c'); put(m, mx + 2, 6, 'c');
    return (MINI_CACHE = m);
  }
  const PAGE = fromRows(['kkkkkkkkkkkkkk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kkkkkkkkkkkkkk']);

  // ── Estados ──────────────────────────────────────────────────
  // Cada quadro: bob (sobe o corpo, px), tilt (cabeça, px), sway (topo da coroa), poses dos
  // braços L/R ({p: 'down'|'hold'|'up'|'head'|'chin', dy}), blink, f (subquadro do acessório).
  const fr = (o) => Object.assign({ bob: 0, tilt: 0, sway: 0, L: 'down', R: 'down', Ldy: 0, Rdy: 0, blink: false }, o);
  const LOOPS = {
    idle: [fr({}), fr({ bob: 1, sway: 1 }), fr({ bob: 2, Ldy: 1, Rdy: 1, sway: 1 }), fr({ bob: 2, tilt: 1, Ldy: 1, Rdy: 1 }), fr({ bob: 1, tilt: 1, sway: -1 }), fr({ bob: 0, blink: true, sway: -1 })],
    hold: [fr({ R: 'hold' }), fr({ bob: 1, R: 'hold', Rdy: -1, Ldy: 1, sway: 1 }), fr({ bob: 2, tilt: 1, R: 'hold', Ldy: 1, sway: 1 }), fr({ bob: 1, R: 'hold', Rdy: 1, sway: -1 })],
    calm: [fr({ R: 'hold' }), fr({ bob: 1, R: 'hold', sway: 1 }), fr({ bob: 1, tilt: -1, R: 'hold', Ldy: 1 }), fr({ R: 'hold', blink: true, sway: -1 })],
    think: [fr({ R: 'chin', tilt: -1 }), fr({ bob: 1, R: 'chin', tilt: -1, sway: -1 }), fr({ bob: 1, R: 'chin', Rdy: -1, tilt: -2, Ldy: 1, sway: -1 }), fr({ R: 'chin', tilt: -1, sway: 1 })],
    point: [fr({ R: 'hold', tilt: 1 }), fr({ bob: 1, R: 'hold', Rdy: -2, tilt: 1, sway: 1 }), fr({ bob: 2, R: 'hold', Rdy: -1, Ldy: 1 }), fr({ bob: 1, R: 'hold', tilt: 1, sway: -1 })],
    wave: [fr({ R: 'out', Rdy: -3 }), fr({ bob: 1, R: 'out', Rdy: -5, tilt: 1, sway: 1 }), fr({ bob: 2, R: 'out', Rdy: -3, Ldy: 1, sway: 1 }), fr({ bob: 1, R: 'out', Rdy: -5, tilt: 1, sway: -1 })],
    cheer: [fr({ L: 'out', R: 'out' }), fr({ bob: 2, L: 'out', R: 'out', Ldy: -2, Rdy: -2, sway: 1 }), fr({ bob: 3, L: 'out', R: 'out', Ldy: -4, Rdy: -4, sway: -1 }), fr({ bob: 1, L: 'out', R: 'out', Ldy: -1, Rdy: -1, sway: 1 })],
    edit: [fr({ R: 'none' }), fr({ bob: 1, R: 'none', sway: 1, Ldy: 1 }), fr({ bob: 2, R: 'none', tilt: 1, sway: 1, Ldy: 1 }), fr({ bob: 1, R: 'none', sway: -1 })],
    press: [fr({ L: 'hold', R: 'hold' }), fr({ bob: 1, L: 'hold', R: 'hold', Ldy: 1, Rdy: 1, sway: 1 }), fr({ bob: 2, L: 'hold', R: 'hold', Ldy: 2, Rdy: 2, tilt: 1 }), fr({ bob: 1, L: 'hold', R: 'hold', Ldy: 1, Rdy: 1, sway: -1 })],
    slump: [fr({ tilt: 1, Ldy: 1, Rdy: 1, sway: 1 }), fr({ tilt: 2, Ldy: 2, Rdy: 1, sway: 1 }), fr({ tilt: 2, Ldy: 2, Rdy: 2, blink: true })],
    distress: [fr({ L: 'head', R: 'head', tilt: -1, sway: -1 }), fr({ bob: 1, L: 'head', R: 'head', tilt: 1, sway: 1 }), fr({ L: 'head', R: 'head', tilt: -1, Ldy: 1, sway: -1 }), fr({ bob: 1, L: 'head', R: 'head', tilt: 1, Rdy: 1, sway: 1 })],
  };

  const STATES = [
    { key: 'idle', label: 'À disposição', note: 'Respira: sobe e desce, inclina a cabeça, pisca; braços acompanham', loop: 'idle', speed: 300 },
    { key: 'thinking', label: 'Pensando', note: 'Mão no queixo, cabeça inclinada, reticências e nuvem', loop: 'think', speed: 320, bubble: true },
    { key: 'web', label: 'Pesquisa na web', note: 'Segura o globo girando; olho redondo', loop: 'hold', speed: 240 },
    { key: 'browser', label: 'Usando o navegador', note: 'Segura a janela; ponteiro navegando', loop: 'hold', speed: 360 },
    { key: 'page', label: 'Lendo uma página', note: 'Segura a página; linha lida desce', loop: 'calm', speed: 380 },
    { key: 'file', label: 'Lendo um arquivo', note: 'Segura o arquivo de código; linhas na tela', loop: 'calm', speed: 340 },
    { key: 'search', label: 'Buscando no projeto', note: 'Lupa na mão varrendo; dois olhos', loop: 'hold', speed: 260 },
    { key: 'editing', label: 'Editando arquivo', note: 'Escreve com o lápis numa folha à frente; a linha cresce', loop: 'edit', speed: 220 },
    { key: 'terminal', label: 'Comando no terminal', note: 'Segura o terminal; saída sendo impressa', loop: 'hold', speed: 280 },
    { key: 'agents', label: 'Coordenando subagentes', note: 'Aponta para dois minis sem coroa', loop: 'point', speed: 340 },
    { key: 'question', label: 'Pergunta para você', note: 'Acena com a mão erguida; balão com interrogação', loop: 'wave', speed: 320, bubble: true },
    { key: 'image', label: 'Gerando imagem', note: 'Segura o quadro sendo revelado', loop: 'hold', speed: 260 },
    { key: 'tool', label: 'Usando ferramenta', note: 'Engrenagem girando na mão', loop: 'hold', speed: 240 },
    { key: 'timer', label: 'Timer em segundo plano', note: 'Segura o cronômetro; ponteiro gira', loop: 'calm', speed: 420 },
    { key: 'waiting', label: 'Aguardando próxima ação', note: 'Pálpebra baixa; ampulheta na mão', loop: 'calm', speed: 420 },
    { key: 'turnEnded', label: 'Turno encerrado', note: 'Olhar tranquilo; tecla Enter na mão', loop: 'calm', speed: 480 },
    { key: 'done', label: 'Concluído', note: 'Pula com os braços para cima; faíscas', loop: 'cheer', speed: 200 },
    { key: 'compacting', label: 'Compactando contexto', note: 'Aperta as folhas com as duas mãos', loop: 'press', speed: 260 },
    { key: 'interrupted', label: 'Interrompido', note: 'Cai o corpo e a cabeça; cabo desconectado', loop: 'slump', speed: 520 },
    { key: 'error', label: 'Erro', note: 'Mãos na cabeça, balança; olhos em X e alerta', loop: 'distress', speed: 220, bubble: true },
  ];
  STATES.forEach((s) => { s.frames = LOOPS[s.loop].length; s.float = false; });
  const EXTRA = { unavailable: { key: 'unavailable', label: 'Atividade indisponível', loop: 'idle', frames: 1, speed: 1000, float: false } };
  const byKey = Object.fromEntries(STATES.map((s) => [s.key, s]).concat(Object.entries(EXTRA)));

  // Posição do braço (canto superior esquerdo) para cada pose, em coordenadas do personagem.
  function armPlace(side, pose, dy) {
    const L = side === 'L', bx = L ? 0 : COL.armR, by = ROW.torso;
    switch (pose) {
      case 'none': return null;
      case 'hold': return { g: L ? RIG.armL : RIG.armR, x: bx + (L ? -1 : 1), y: by - 4 + dy, up: false };
      case 'up': return { g: L ? RIG.armLUp : RIG.armRUp, x: bx + (L ? -5 : 5), y: by - 10 + dy, up: true };
      case 'head': return { g: L ? RIG.armLUp : RIG.armRUp, x: bx + (L ? -3 : 3), y: by - 15 + dy, up: true };
      case 'out': { const a = L ? RIG.armLOut : RIG.armROut; return { g: a, x: L ? COL.armL - a.w + 1 : COL.armR - 1, y: by + 1 + dy, up: false, out: true }; }
      case 'chin': return { g: RIG.armRUp, x: bx - 6, y: by - 7 + dy, up: true };
      default: return { g: L ? RIG.armL : RIG.armR, x: bx, y: by + dy, up: false };
    }
  }

  /** Desenha um quadro. Devolve { g, info } com a geometria usada (para conferência). */
  function compose(key, frame, opts = {}) {
    const st = byKey[key] || byKey.idle;
    const loop = LOOPS[st.loop];
    const i = ((frame % st.frames) + st.frames) % st.frames;
    const Q = st.key === 'unavailable' ? fr({}) : loop[i];
    const f = i, g = grid(W, H);
    const bob = Q.bob, ox = OX, oy = OY - bob, hx = ox + Q.tilt;
    // Pernas fixas no chão; quando o corpo sobe, a perna estica.
    blit(g, RIG.legs, ox, OY + ROW.legs);
    for (let k = 1; k <= bob; k++) blit(g, crop(RIG.legs, 0, 0, BW, 1), ox, OY + ROW.legs - k);
    blit(g, RIG.torso, ox + COL.armL, oy + ROW.torso);
    const aL = armPlace('L', Q.L, Q.Ldy), aR = armPlace('R', Q.R, Q.Rdy);
    const handOf = (a, side) => { const h = HAND[side + (a.out ? 'Out' : a.up ? 'Up' : '')]; return { x: ox + a.x + h.x, y: oy + a.y + h.y }; };
    const hR = aR ? handOf(aR, 'R') : null;
    const behind = (a) => a && a.up === false && (a === aL ? Q.L : Q.R) === 'down';
    if (behind(aL)) blit(g, aL.g, ox + aL.x, oy + aL.y);
    if (behind(aR)) blit(g, aR.g, ox + aR.x, oy + aR.y);
    blit(g, RIG.head, hx + HEAD_DX, oy);
    const F = { x: hx + HEAD_DX + Math.round((RIG.screen.x0 + RIG.screen.x1 + 1) / 2) - 7, y: oy + Math.round((RIG.screen.y0 + RIG.screen.y1) / 2) - 3 };
    if (!opts.base) face(g, st.key, f, F, Q.blink);
    const headCx = hx + RIG.headTopCx;
    const prop = !opts.base && !opts.noProp;
    // Acessório segurado: canto inferior esquerdo na mão; a mão é desenhada por cima.
    if (prop && hR) heldProp(g, st.key, f, hR);
    if (aL && !behind(aL)) blit(g, aL.g, ox + aL.x, oy + aL.y);
    if (aR && !behind(aR)) blit(g, aR.g, ox + aR.x, oy + aR.y);
    if (prop) frontProp(g, st.key, f, { ox, oy, headCx });
    else if (st.key === 'editing') frontProp(g, 'editing-hand', f, { ox, oy, headCx });
    // Coroa: base centrada no topo da cabeça; o topo balança com sway.
    let crownCx = null;
    if (opts.crown !== false) {
      const cx = Math.round(headCx - (CROWN[0].length - 1) / 2), cy = oy + 2 - CROWN.length;
      CROWN.forEach((row, r) => stamp(g, [row], cx + (r < 2 ? Q.sway : 0), cy + r));
      crownCx = cx + (CROWN[0].length - 1) / 2;
    }
    if (prop && st.bubble) bubbleProp(g, st.key, f, { headCx, oy });
    return { g, info: { headCx, crownCx, bob, tilt: Q.tilt, sway: Q.sway, hand: hR } };
  }

  function heldProp(g, key, f, h) {
    switch (key) {
      case 'web': case 'browser': case 'page': case 'file': case 'search': case 'terminal':
      case 'image': case 'tool': case 'timer': case 'waiting': case 'turnEnded': {
        const s = propSprite(key, f);
        blit(g, s, Math.round(h.x) - 2, h.y - s.h + 3);
        break;
      }
      default: break;
    }
  }
  function frontProp(g, key, f, o) {
    switch (key) {
      case 'editing': {
        // Folha à frente do corpo; o lápis na mão direita escreve uma linha de código.
        const px = o.ox + 17, py = OY + 33;
        blit(g, PAGE, px, py);
        for (const [x, y, len, c] of [[3, 2, 7, 'b'], [3, 4, 5, 'c'], [5, 6, 6, 'b']]) for (let k = 0; k < len; k++) put(g, px + x + k, py + y, c);
        const tipX = px + 3 + [1, 3, 5, 7][f], tipY = py + 8;
        for (let k = px + 3; k < tipX; k++) put(g, k, tipY, 'c');
        for (let k = 0; k < 8; k++) { put(g, tipX + 1 + k, tipY - 1 - k, 'g'); put(g, tipX + 2 + k, tipY - 1 - k, 'g'); put(g, tipX + 3 + k, tipY - 1 - k, 'k'); put(g, tipX + k, tipY - 1 - k, 'k'); }
        put(g, tipX, tipY, 'k'); put(g, tipX + 1, tipY - 1, 'w');
        put(g, tipX + 9, tipY - 9, 's'); put(g, tipX + 10, tipY - 9, 's');
        blit(g, RIG.armR, Math.round(tipX + 6 - HAND.R.x), tipY - 6 - HAND.R.y); // a mão segura o lápis
        break;
      }
      case 'editing-hand': blit(g, RIG.armR, o.ox + COL.armR, o.oy + ROW.torso); break;
      case 'compacting': {
        const gap = [6, 4, 2, 4][f], cx = o.ox + 18, cy = OY + 34;
        for (const [dy, c] of [[-gap, 'w'], [0, 'w'], [gap, 'w']]) { stamp(g, ['kkkkkkkkkkkk'], cx - 6, cy + dy - 1); stamp(g, ['k' + c.repeat(10) + 'k'], cx - 6, cy + dy); stamp(g, ['kkkkkkkkkkkk'], cx - 6, cy + dy + 1); for (let k = 0; k < 6; k++) put(g, cx - 4 + k, cy + dy, 'b'); }
        break;
      }
      case 'agents': {
        const M1 = mini();
        blit(g, M1, 41, H - M1.h - (f % 2 === 0 ? 0 : 1));
        blit(g, M1, 52, H - M1.h - (f % 2 === 0 ? 1 : 0));
        break;
      }
      case 'interrupted': {
        const sx = o.ox + COL.armR - 1, sy = o.oy + 36;
        for (let k = 0; k < 10; k++) { const y = sy + Math.min(k, 6); put(g, sx + k, y, 'k'); put(g, sx + k, y + 1, 'k'); }
        blit(g, PLUG, o.ox + COL.armR + 9 + (f === 1 ? 1 : 0), H - PLUG.h);
        stamp(g, ['kkk', 'knn', 'kkk', 'knn', 'kkk'], 61, H - 10);
        break;
      }
      case 'done': {
        const S = [[['L', -22, -8], ['S', 16, -12], ['S', 20, 6]], [['S', -20, -10], ['L', 14, -14], ['S', 22, 2]], [['L', -21, -12], ['S', 18, -10], ['L', 18, 4]], [['S', -22, -6], ['S', 15, -14], ['S', 21, 6]]][f];
        for (const [t, dx, dy] of S) { const s = t === 'L' ? SPARK_L : SPARK_S; blit(g, s, Math.round(o.headCx + dx), o.oy + 10 + dy); }
        break;
      }
      default: break;
    }
  }
  // Balões presos à cabeça (acompanham bob e inclinação).
  function bubbleProp(g, key, f, o) {
    const s = propSprite(key, f);
    blit(g, s, Math.round(o.headCx) + 12, Math.max(0, o.oy + 8 - s.h));
  }

  /** Grade W×H (letras da paleta ou null). opts: crown, base, noProp. */
  function render(key, frame = 0, opts = {}) { return compose(key, frame, opts).g.a; }
  /** Geometria de um quadro: centro da cabeça, centro da coroa, bob, inclinação. */
  function renderInfo(key, frame = 0, opts = {}) { return compose(key, frame, opts).info; }
  function crownGrid() { const g = grid(W, H), cx = Math.round(OX + RIG.headTopCx - (CROWN[0].length - 1) / 2); stamp(g, CROWN, cx, OY + 2 - CROWN.length); return g.a; }

  function hexToRgba(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255]; }
  function toRGBA(cells) {
    const out = new Uint8Array(W * H * 4);
    cells.forEach((c, i) => { if (c) out.set(hexToRgba(PALETTE[c]), i * 4); });
    return out;
  }

  // ── Navegador ────────────────────────────────────────────────
  const instances = new Set();
  let reduced = false;
  const media = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const isReduced = () => reduced || (media ? media.matches : false);
  function paint(canvas, cells) {
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(W, H);
    img.data.set(toRGBA(cells));
    ctx.putImageData(img, 0, 0);
  }
  /** Monta um mascote animado num elemento. Retorna controlador. */
  function mount(el, opts = {}) {
    const canvas = el.ownerDocument.createElement('canvas');
    canvas.width = W; canvas.height = H;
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
      const changed = key !== self.state, first = self.state === null;
      self.state = byKey[key] ? key : 'idle';
      el.dataset.state = self.state;
      if (changed) {
        self.frame = 0;
        if (!first && !isReduced()) { el.classList.remove('px-enter'); void el.offsetWidth; el.classList.add('px-enter'); }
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

  const api = { W, H, PALETTE, SOURCE, STATES, byKey, render, renderInfo, crownGrid, toRGBA, mount, setReducedMotion, isReduced, instances };
  root.CodexPulseMascot = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
