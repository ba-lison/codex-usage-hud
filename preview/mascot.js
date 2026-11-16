/* Codex Usage HUD — mascote em pixel art.
   Silhueta derivada do sprite original do Codex (plugins/usage-panel/ui/codex.webp):
   quatro células reduzidas por média de área (fator 4) e quantizadas na paleta abaixo
   por preview/tools/derive-from-original.mjs. Rosto e acessórios são desenhados por cima.
   Fonte única: a prévia, a galeria e sprites/build-sprites.mjs desenham a partir daqui.
   Script clássico (funciona por file://) e também carregável no Node via vm. */
(function (root) {
  'use strict';

  const W = 64, H = 56; // tela lógica; o personagem ocupa ~36×43 à esquerda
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

  // Células do original (linha, coluna) e o corpo derivado de cada uma.
  const SOURCE = { stand: [0, 0], think: [6, 0], cheer: [4, 2], hands: [5, 1] };
  const BODIES = {
    stand: [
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
    ],
    think: [
      '.............kkkkk...................',
      '...........kndddddk..nnnnnk..........',
      '.........kdbsssssssnnsssssbdk........',
      '........kdsssssssssbssssssssdk.......',
      '........dsssbbbbbbbbbssssssssdk......',
      '.......nbssbbbbbbbbbbbbsssssssn......',
      '.......nbbbbbbbbbbbbbbbbssssssnk.....',
      '.....kndbbbbbbbbbbbbbbbbsssssssbdn...',
      '....ndsssbbbbbbbbbbbbbbssssssssbsbn..',
      '...nbbbbbbbbbbbbbbbbbbssssssssbbbbbk.',
      '..kbbbbbbbbbbbbbbbssssssssbbsbbbbbbd.',
      '..nbbbbbbbbbbdddnnnnnnnnnndddsbbbbbbk',
      '.kbbbbbbbbbdnnnnnnnnnnnnnnnnnnbbbbbbn',
      'kdbbbbbbbbdnnnnnnnnnnnnnnnnnnndbbbbbn',
      'kdbbbbbbbbnnnnnnnnnnnnnnnnnnnnkbbbbbn',
      'kdbbbbbbbbnnnndsnnnnnnnnnnnnnnkbbbbbn',
      'kddbbbbbbbnnnnnccnnnnnnnnnnnnnkbbbbbn',
      'kdddbbbbbbnnnnnnccnnnnnnnnnnnnkdbbbdn',
      '.kdddbbbbbnnnnnnbcdnnnnnnnnnnnkdbbbn.',
      '..ndddbbbbnnnnnscdnnnnnnnnnnnnkdbbbn.',
      '...kdbbbbbnnnnbcdnnnnnnsbbsnnnkdbbbn.',
      '...kdbbbbbnnnnnnnnnnnnnnnnnnnnkdbbbn.',
      '...ndbbbbbdnnnnnnnnnnnnnnnnnnnnbbbdk.',
      '...kddbbbbbnnnnnnnnnnnnnnnnnnnbbbbdk.',
      '....nddbbbbbdndddnnnnnnnnnnndbbbbdk..',
      '.....ndddbbbnbbbbdndddddddbbbbbddn...',
      '......kdddddnbbbbbnbbbbbbbbbbddnk....',
      '.......kkndndbbbbbnbbbbbbbdddnk......',
      '........knndbbbbbnndddddnnnnk........',
      '........kddbbbbdnnnnnnnnndndn........',
      '........ndbbbbdndbbbbbbbbbdndk.......',
      '........nddbddnbbssbbbbbbbbkbdk......',
      '........kndddndbbbcsbsssbbbkbbn......',
      '..........kkndbbbscbbsssbbbkbbdn.....',
      '...........nddbbbsbbbbbbbbbkdbbn.....',
      '...........ndddbbbbbbbbbbbdndbbn.....',
      '............ndddddbbbbbdddkkdddk.....',
      '............kddddddddddnnnk.knk......',
      '............kdddddkkknddddk..........',
      '............kdbbbbk.kddbbdk..........',
      '............kdbbbdk.kdbbbn...........',
      '............knddddk.kndddnk..........',
      '.............knkkk...knkkk...........',
    ],
    cheer: [
      '.............nnnnn................',
      '...........ndsssssdk.kkkk.........',
      '..........nssssssssbnssssdk.......',
      '.........nssssssssssssssssbk......',
      '........kbsssssssssssssssssdk.....',
      '.......kbsssssssssssssssssssn.....',
      '......kkbbssssssssssssssssssbk....',
      '.....ndssssssssssssssssssssssbk...',
      '....nsssssssssssssssssssssssssbk..',
      '...kssssssssssssssssssssssssssssk.',
      '...dssssssssssssssssssssssssssssn.',
      '..nbssssssssdnnnnkkkkkkknnnnbssssk',
      '..dbbssssssnnnnnnnnnnnnnnnnnkdsssn',
      '.kbbbbssssdnnnnnnnnnnnnnnnnnnnsssd',
      '.kdbbbbbbsdnnnnnnnnnnnnnnnnnnkbssd',
      '.kdbbbbbbbdnnnscnnnnnnnnnnnnnkdsbn',
      '.kddbbbbbbdnnnnccnnnnnnnnnnnnkdbbn',
      '.kddbbbbbbdnnnnnccnnnnnnnnnnnkdbbn',
      '..ndddbbbbdnnnnnccnnnnnnnndnnkdbbn',
      '..knnbbbbbdnnndcsnnnnncccccnnkdbbk',
      '...kdbbbbbdnnnbbnnnnnnnnnnnnnkdbbk',
      '.nnkndbbbbdnnnnnnnnnnnnnnnnnnkbbbk',
      'kdbbdndbbbbnnnnnnnnnnnnnnnnnnnbbdk',
      'kbbbbddbbbbdnnnnnnnnnnnnnnnnnbbbk.',
      'kdbbbbnddbbbbnnnnnnnnnnnndddbbbnk.',
      '.nddbbdndddbbbbbssssssssbbbbbdndbn',
      '..knddddnndddbbbbbbbbbbbbbbddndbbn',
      '....knddddnkknnnddddddddnnnnddbbdn',
      '......nndddkdnnnnnnnnnndnkdddddnn.',
      '.......kknknbbbbbbbbbbbbbkdddnk...',
      '.........kndbbbbsssbbbbbbnkkk.....',
      '.........kddbbbbbscbcccbbn........',
      '.........kddbbbbbcsbsssbbk........',
      '.........kddbbbbssbbbbbbbk........',
      '.........kdddbbbbbbbbbbbnk........',
      '..........kddbbbbbbbbbbnk.........',
      '..........kndbbddbbbddnn..........',
      '.........kdddbbdkkknndbd..........',
      '.........ndddbbdkkdddbbk..........',
      '.........ndddbdk.nddbbdk..........',
      '.........nddddk..ndbbdk...........',
      '..........ndnk...knddn............',
      '...........kk.....kkk.............',
    ],
    hands: [
      '.............kkkkk....................',
      '...........knbbbbbdn.knnndnk..........',
      '..........ndssssssssndsssssbnk........',
      '.........nbsssssssssbssssssssdk.......',
      '........kbsssbbbbbbbbssbbbssssdk......',
      '.......kdbsbbbbbbbbbbbbssssssssn......',
      '.......kdbbbbbbbbbbbbbbssssssbsd......',
      '......nnbbbbbbbbbbsssbbbsssssbsbnk....',
      '....kdsssbbbbbbbbssssbbssssssssssbnk..',
      '...kdssbbbbbbbbbbsssssssssssssssssbn..',
      '..kdbbbbbbbbbbbbbbsssssssssssssssbbbk.',
      '..nbbbbbbbbbbbddddddddddddbbbbsbbbbbk.',
      '.kdbbbbbbbbbnnnnnnnnnnnnnnnnnnbbbbbbdk',
      '.ndbbbbbbbbnnnnnnnnnnnnnnnnnnnnbbbbbbk',
      'kddbbbbbbbnnnnnnnnnnnnnnnnnnnnnnbbbbbk',
      'kddbbbbbbbnnnnnnnnnnnnnnnnnnnnnnbbbbbk',
      'kddbbbbbbbnnnnncnnnnnnnnnndsnnnnbbbbdk',
      'kdddbbbbbbnnnnndcsnnnnnndccdnnnnbbbbdk',
      '.ndddbbndbnnnnnnnscnnnndcdnnnnnndndbn.',
      '..ndddnnndnnnnnndcsnnnndccdnnnnknbdnk.',
      '...nnnbbbdknnnncsnnnnnnnndcsnnnnbbbdk.',
      '...knbbbbbnnnnndnnnnnnnnnnnnnnndbbbbk.',
      '...knbbbbbnnnnnnnnnnnnnnnnnnnnnndbbbn.',
      '...kdbbbbnbnnnnnnnnnnnnnnnnnnnnndbbbn.',
      '...kdbbbddbbnnnnnnnnnnnnnnnnnnbndbbdk.',
      '...kdbbbdnbbbbdnnnnnnnnnnndbbbdddbdk..',
      '....ndbbbndbbbbbbbbbbbbbbbbbbnnddnk...',
      '.....ndbbdndddbbbbbbbbbbbbddnnddnk....',
      '......nddddnnnnnnnnnnnnnnnnndddnk.....',
      '.......kddddddnnnnnnnnnndddndnk.......',
      '........kndddbbbbbbbbbbbbbbdnk........',
      '..........ndbbbbbscbbbbbbbbdk.........',
      '..........ndbbbbbbscbbsssbbdk.........',
      '..........ndbbbbbbssbbsssbbdk.........',
      '..........nddbbbbssbbbbbbbbdk.........',
      '..........ndddbbbbbbbbbbbbbn..........',
      '...........nddddbbbbbbbbddn...........',
      '...........kddddnnddddnndnn...........',
      '...........kddbddnkkkndddbn...........',
      '...........kdbbbbnk.kddbbbn...........',
      '...........kdbbbbn...ndbbbnk..........',
      '...........kndbbdk...ndddddk..........',
      '............kkkkkk...kkkkkk...........',
    ],
  };
  const CROWN = ['g...g...g', 'gg.ggg.gg', 'ggggggggg', 'ggwgggwgg', 'ggggggggg'];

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
  const toRows = (g) => Array.from({ length: g.h }, (_, y) => Array.from({ length: g.w }, (_, x) => at(g, x, y) || '.').join(''));
  function blit(dst, src, x0, y0) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = at(src, x, y); if (c) put(dst, x0 + x, y0 + y, c); } }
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

  // ── Preparação dos corpos ────────────────────────────────────
  // 1) contorno uniforme; 2) tela limpa (rosto redesenhado depois); 3) posição na tela lógica.
  function prepare(rows) {
    const g = grid(rows[0].length, rows.length);
    stamp(g, rows, 0, 0);
    const edge = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (at(g, x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !at(g, x + dx, y + dy))) edge.push([x, y]);
    edge.forEach(([x, y]) => put(g, x, y, 'k'));
    // Tela: maior região 4-conexa de 'n' na metade de cima.
    const seen = new Set(); let best = [];
    for (let y = 0; y < Math.floor(g.h * 0.7); y++) for (let x = 0; x < g.w; x++) {
      if (at(g, x, y) !== 'n' || seen.has(y * g.w + x)) continue;
      const comp = [], stack = [[x, y]]; seen.add(y * g.w + x);
      while (stack.length) {
        const [cx, cy] = stack.pop(); comp.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy, k = ny * g.w + nx;
          if (at(g, nx, ny) === 'n' && !seen.has(k)) { seen.add(k); stack.push([nx, ny]); }
        }
      }
      if (comp.length > best.length) best = comp;
    }
    const xs = best.map((p) => p[0]), ys = best.map((p) => p[1]);
    const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    for (let y = box.y0; y <= box.y1; y++) {
      const row = best.filter((p) => p[1] === y).map((p) => p[0]);
      if (!row.length) continue;
      for (let x = Math.min(...row); x <= Math.max(...row); x++) put(g, x, y, 'n');
    }
    return { g, box };
  }
  const PREP = Object.fromEntries(Object.entries(BODIES).map(([k, rows]) => [k, prepare(rows)]));
  // Ancoragem: base no fundo da tela lógica, centro do personagem em x = 20.
  function placement(name) {
    const { g, box } = PREP[name];
    const x = Math.round(20 - g.w / 2), y = H - g.h;
    return { x, y, face: { x: x + Math.round((box.x0 + box.x1) / 2) - 6, y: y + Math.round((box.y0 + box.y1) / 2) - 3 } };
  }
  // Mini (subagentes no acessório): o corpo em pé reduzido 3×, por maioria.
  const MINI = (() => {
    const { g } = PREP.stand, w = Math.ceil(g.w / 3), h = Math.ceil(g.h / 3), m = grid(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const votes = {};
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const c = at(g, x * 3 + i, y * 3 + j) || '.'; votes[c] = (votes[c] || 0) + 1; }
      const [c] = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
      if (c !== '.' && (votes['.'] || 0) < 5) put(m, x, y, c);
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(m, x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !at(m, x + dx, y + dy))) put(m, x, y, 'k');
    put(m, 4, 5, 'c'); put(m, 6, 6, 'c'); put(m, 7, 6, 'c');
    return m;
  })();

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
  };

  function face(g, key, f, F) {
    const glyph = (def, dx = 0, dy = 0) => stamp(g, def[2], F.x + def[0] + dx, F.y + def[1] + dy);
    const E = EYES, M = MOUTHS;
    switch (key) {
      case 'idle': glyph(f === 5 ? E.blink : E.chev); if ([0, 1, 3, 5].includes(f)) glyph(M.cursor); break;
      case 'thinking': glyph(E.chev); for (let i = 0; i <= f % 3; i++) { put(g, F.x + 7 + i * 2, F.y + 6, 'c'); } break;
      case 'web': glyph(E.o); put(g, F.x + 2, F.y + 3, 'w'); glyph(M.cursor); break;
      case 'browser': glyph(E.eq); glyph(M.cursor); break;
      case 'page': glyph(E.down); glyph(M.cursor); break;
      case 'file': glyph(E.down); glyph(M.lines); break;
      case 'search': { glyph(E.o); glyph(M.o2); const p = [1, 2, 2, 1][f]; put(g, F.x + p, F.y + 3, 'w'); put(g, F.x + 8 + p, F.y + 3, 'w'); break; }
      case 'editing': glyph(E.chev); if (f % 2 === 0) glyph(M.ibeam); break;
      case 'terminal': glyph(E.dollar); if (f % 2 === 0) glyph(M.cursor); break;
      case 'agents': glyph(E.dchev); glyph(M.cursorR); break;
      case 'question': glyph(E.chev); glyph(M.q); break;
      case 'image': glyph(E.star); glyph(M.cursor); break;
      case 'tool': glyph(E.dot); glyph(M.flat); break;
      case 'timer': glyph(E.dot); glyph(M.cursor); break;
      case 'waiting': glyph(E.lid); if (f < 2) glyph(M.cursor); break;
      case 'turnEnded': glyph(E.up); glyph(M.cursor); break;
      case 'done': glyph(E.up); glyph(M.smile); break;
      case 'interrupted': stamp(g, Array(7).fill('cc...cc'), F.x + 3, F.y); break;
      case 'error':
        if (f === 3) { glyph(E.x, 1); glyph(M.tilde, -1); for (let x = 0; x < 14; x += 2) put(g, F.x + x, F.y + 8, 'b'); }
        else { glyph(E.x); glyph(M.tilde); }
        break;
      case 'unavailable': glyph(E.blink); break;
      default: glyph(E.chev); glyph(M.cursor);
    }
  }

  // ── Acessórios: desenhados numa grade 32×32, recortados e ampliados com EPX ──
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


  const PROP_CROP = { x: 19, y: 0, w: 13, h: 28 }; // região da grade 32 → 26×56 na tela lógica

  function legacyGrid(fn) { const g = grid(32, 32); fn(g); return g; }
  function propLayer(key, f) {
    const g32 = legacyGrid((g) => prop(g, key, f));
    const crop = grid(PROP_CROP.w, PROP_CROP.h);
    for (let y = 0; y < crop.h; y++) for (let x = 0; x < crop.w; x++) put(crop, x, y, at(g32, PROP_CROP.x + x, PROP_CROP.y + y));
    return epx(crop);
  }
  const SPARK_S = epx((() => { const g = grid(3, 3); stamp(g, P.sparkS, 0, 0); return g; })());
  const SPARK_L = epx((() => { const g = grid(5, 5); stamp(g, P.sparkL, 0, 0); return g; })());
  const PLUG = epx((() => { const g = grid(5, 7); stamp(g, P.plug, 0, 0); return g; })());

  function nativeProp(g, key, f) {
    switch (key) {
      case 'done': {
        const sets = [[['L', 44, 2], ['S', 0, 10], ['S', 50, 30]], [['S', 46, 4], ['L', 0, 6], ['S', 48, 26]], [['L', 44, 2], ['S', 1, 10], ['L', 48, 24]], [['S', 46, 4], ['S', 0, 8], ['S', 50, 30]]][f];
        for (const [t, x, y] of sets) blit(g, t === 'L' ? SPARK_L : SPARK_S, x, y);
        return true;
      }
      case 'interrupted': {
        for (const [x, y] of [[36, 46], [37, 46], [38, 47], [39, 47], [40, 48], [41, 48], [42, 48], [43, 49], [44, 49]]) { put(g, x, y, 'k'); put(g, x, y + 1, 'k'); }
        blit(g, PLUG, 45 + (f === 0 ? 0 : 2), 42);
        stamp(g, ['kkk', 'knn', 'kkk', 'knn', 'kkk', 'kkk', 'knn', 'kkk', 'knn', 'kkk'], 59, 44);
        return true;
      }
      case 'agents':
        blit(g, MINI, 44, 8 + (f === 0 ? 0 : 1));
        blit(g, MINI, 50, 30 + (f === 0 ? 1 : 0));
        for (const [x, y] of [[40, 24], [42, 24], [44, 25]]) put(g, x, y, 's');
        return true;
      default: return false;
    }
  }

  // Estados: chave estável → rótulo PT-BR, corpo, quadros, velocidade, flutuação.
  const STATES = [
    { key: 'idle', label: 'À disposição', body: 'stand', note: 'Cursor piscando; pisca os olhos de vez em quando', frames: 6, speed: 480, float: true },
    { key: 'thinking', label: 'Pensando', body: 'think', note: 'Mão no queixo, reticências e nuvem de pensamento', frames: 3, speed: 320, float: true },
    { key: 'web', label: 'Pesquisa na web', body: 'stand', note: 'Olho redondo e globo girando', frames: 4, speed: 240, float: true },
    { key: 'browser', label: 'Usando o navegador', body: 'stand', note: 'Olhar focado; ponteiro navegando na janela', frames: 3, speed: 420, float: true },
    { key: 'page', label: 'Lendo uma página', body: 'stand', note: 'Olhos para baixo; linha lida desce', frames: 3, speed: 420, float: true },
    { key: 'file', label: 'Lendo um arquivo', body: 'stand', note: 'Linhas de texto na tela; arquivo de código', frames: 4, speed: 360, float: true },
    { key: 'search', label: 'Buscando no projeto', body: 'stand', note: 'Dois olhos varrendo; lupa em movimento', frames: 4, speed: 260, float: true },
    { key: 'editing', label: 'Editando arquivo', body: 'stand', note: 'Cursor de texto; lápis escrevendo', frames: 4, speed: 220, float: true },
    { key: 'terminal', label: 'Comando no terminal', body: 'stand', note: 'Prompt $ na tela; saída sendo impressa', frames: 5, speed: 280, float: true },
    { key: 'agents', label: 'Coordenando subagentes', body: 'stand', note: 'Duplo >> ; dois minis sem coroa', frames: 2, speed: 380, float: true },
    { key: 'question', label: 'Pergunta para você', body: 'stand', note: 'Interrogação na tela e no balão', frames: 2, speed: 460, float: true },
    { key: 'image', label: 'Gerando imagem', body: 'stand', note: 'Olho de faísca; quadro sendo revelado', frames: 5, speed: 260, float: true },
    { key: 'tool', label: 'Usando ferramenta', body: 'stand', note: 'Olhar concentrado; engrenagem girando', frames: 2, speed: 240, float: true },
    { key: 'timer', label: 'Timer em segundo plano', body: 'stand', note: 'Cronômetro com ponteiro', frames: 4, speed: 520, float: true },
    { key: 'waiting', label: 'Aguardando próxima ação', body: 'stand', note: 'Pálpebra baixa; ampulheta', frames: 4, speed: 480, float: true },
    { key: 'turnEnded', label: 'Turno encerrado', body: 'stand', note: 'Olhar tranquilo; tecla Enter', frames: 2, speed: 800, float: true },
    { key: 'done', label: 'Concluído', body: 'cheer', note: 'Pulo de comemoração, sorriso e faíscas', frames: 4, speed: 220, float: true },
    { key: 'interrupted', label: 'Interrompido', body: 'stand', note: 'Pausa na tela; cabo desconectado', frames: 2, speed: 700, float: false },
    { key: 'error', label: 'Erro', body: 'hands', note: 'Mãos na cabeça, olhos em X; alerta', frames: 4, speed: 260, float: false },
  ];
  const EXTRA = { unavailable: { key: 'unavailable', label: 'Atividade indisponível', body: 'stand', frames: 1, speed: 1000, float: false } };
  const byKey = Object.fromEntries(STATES.map((s) => [s.key, s]).concat(Object.entries(EXTRA)));

  /** Grade W×H com letras da paleta (ou null). opts: crown, base (sem rosto/acessório), noProp, body. */
  function render(key, frame = 0, opts = {}) {
    const st = byKey[key] || byKey.idle;
    const f = ((frame % st.frames) + st.frames) % st.frames;
    const body = opts.body || st.body;
    const g = grid(W, H), pl = placement(body);
    blit(g, PREP[body].g, pl.x, pl.y);
    if (opts.crown !== false) stamp(g, CROWN, pl.x + 13, pl.y - 4);
    if (opts.base) return g.a;
    face(g, st.key, f, pl.face);
    if (opts.noProp) return g.a;
    if (!nativeProp(g, st.key, f)) blit(g, propLayer(st.key, f), 38, 0);
    return g.a;
  }
  function crownGrid() { const g = grid(W, H), pl = placement('stand'); stamp(g, CROWN, pl.x + 13, pl.y - 4); return g.a; }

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
      const changed = key !== self.state;
      self.state = byKey[key] ? key : 'idle';
      el.dataset.state = self.state;
      el.dataset.float = String(!!byKey[self.state].float);
      if (changed) { self.frame = 0; el.classList.remove('px-enter'); void el.offsetWidth; el.classList.add('px-enter'); }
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

  const api = { W, H, PALETTE, SOURCE, STATES, byKey, render, crownGrid, toRGBA, mount, setReducedMotion, isReduced, instances };
  root.CodexPulseMascot = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
