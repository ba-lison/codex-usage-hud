#!/usr/bin/env node
// Confere a prévia em Chrome headless e salva capturas em preview/shots/.
// Playwright não é dependência do projeto: aponte PULSE_PLAYWRIGHT para um módulo já instalado
// (URL file:// do index do pacote) e, se quiser, PULSE_BROWSER para o executável.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const preview = path.resolve(here, '..');
const shots = path.join(preview, 'shots');
fs.mkdirSync(shots, { recursive: true });
const { chromium } = await import(process.env.PULSE_PLAYWRIGHT ?? 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.PULSE_BROWSER ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const url = (file, q = '') => pathToFileURL(path.join(preview, file)).href + q;
const errors = [], remote = [], results = [];
const ok = (cond, msg) => { results.push((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) process.exitCode = 1; };

async function page(viewport) {
  const p = await browser.newPage({ viewport, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  p.on('request', (r) => { if (/^https?:/.test(r.url())) remote.push(r.url()); });
  return p;
}

try {
  const p = await page({ width: 1280, height: 900 });
  // Larguras, temas, cenários, subagentes aberto/fechado.
  for (const t of ['dark', 'light']) for (const w of [319, 360, 420]) for (let s = 1; s <= 9; s++) for (const [open, comp, ag] of [['crew', '', ''], ['', '', ''], ['crew', 'acc,ctx', ''], ['crew', '', 'a1,a2,a3,a4']]) {
    await p.goto(url('index.html', `?s=${s}&w=${w}&t=${t}&open=${open}&motion=reduced` + (comp ? `&compact=${comp}` : '') + (ag ? `&agents=${ag}` : '')));
    await p.waitForFunction(() => document.documentElement.dataset.overflow !== undefined);
    const o = await p.evaluate(() => ({ over: document.documentElement.dataset.overflow, side: document.getElementById('side').getBoundingClientRect().width, doc: document.documentElement.scrollWidth > innerWidth }));
    ok(o.over === 'false' && Math.round(o.side) === w && !o.doc, `cenário ${s} · ${w}px · ${t} · subagentes ${open ? 'abertos' : 'fechados'}${comp ? ' · conta e contexto comprimidos' : ''}${ag ? ' · subagentes com detalhes' : ''}: sem overflow`);
    if (comp) {
      const r = await p.evaluate(() => [...document.querySelectorAll('.mini-row.acc')].map((row) => { const kids = [...row.children], rect = (c) => c.getBoundingClientRect(), mids = kids.map((c) => rect(c).top + rect(c).height / 2), top = Math.min(...kids.map((c) => rect(c).top)), bot = Math.max(...kids.map((c) => rect(c).bottom)); const card = row.closest('.card').getBoundingClientRect(), at = row.querySelector('.at'); return { cut: kids.some((c) => c.scrollWidth > c.clientWidth + 0.5), h: Math.round(bot - top), oneLine: mids.every((y) => Math.abs(y - mids[0]) <= 2), edge: at ? Math.abs(at.getBoundingClientRect().left - (card.right - 13 - 60)) <= 1 : true }; }));
      const tk = await p.evaluate(() => { const t = document.querySelector('[data-card="ctx"] .tok'), at = document.querySelector('[data-card="acc"] .at'); return t ? { cut: t.scrollWidth > t.clientWidth + 0.5, start: at ? Math.abs(t.getBoundingClientRect().left - at.getBoundingClientRect().left) : 0, text: t.textContent } : null; });
      if (tk) ok(!tk.cut && tk.start <= 1, `cenário ${s} · ${w}px · ${t}: tokens "${tk.text}" sem corte, no início da coluna do horário`);
      ok(r.every((x) => !x.cut && x.oneLine && x.h <= 18 && x.edge), `cenário ${s} · ${w}px · ${t}: Conta compacta em uma linha, sem corte, horário no início fixo da coluna`);
    }
  }
  for (const t of ['dark', 'light']) {
    await p.goto(url('index.html', `?s=8&w=319&t=${t}&order=agy&motion=reduced`));
    await p.waitForFunction(() => document.documentElement.dataset.overflow !== undefined);
    ok((await p.evaluate(() => document.documentElement.dataset.overflow)) === 'false', `ordem "subagentes primeiro" · 319px · ${t}: sem overflow`);
  }

  // Estrutura do painel: só cabeçalho, atividade, Conta, Contexto, Subagentes.
  await p.goto(url('index.html', '?s=1&w=319&t=dark'));
  const order = () => p.evaluate(() => [...document.querySelectorAll('[data-card]')].map((c) => c.dataset.card).join(','));
  ok((await order()) === 'acc,ctx,crew', 'cartões: Conta, Contexto, Subagentes');
  const html = await p.content();
  ok(!/Último turno|Ferramentas MCP|Outras sessões|data-card="(turn|mcp|sess)"/.test(html), 'sem Último turno, Ferramentas MCP e Outras sessões');
  const src = fs.readFileSync(path.join(preview, 'index.html'), 'utf8');
  ok(!/turnHTML|mcpHTML|sessionsHTML|const MCP|const sessions|Sessões paralelas/.test(src), 'código e dados das seções removidas não estão no index.html');
  ok((await p.locator('#collapse, .compact').count()) === 0, 'sem versão compacta');
  const names = await p.locator('#scenario option').allTextContents();
  ok(names.length === 9 && names.some((n) => n.includes('Subagentes')) && names.some((n) => n.includes('Só janela semanal')) && !names.some((n) => /paralelas|Recolhido/.test(n)), 'nove cenários, com "Subagentes" e "Só janela semanal"');
  ok((await p.locator('.conv-h .conv-title').innerText()).length > 0 && (await p.locator('.conv-h .conv-meta').innerText()).includes('·'), 'cabeçalho com título, modelo/effort/projeto');
  ok((await p.locator('.activity .m-stage[data-state]').count()) === 1, 'atividade com mascote');

  // Colapsável: só Subagentes. Conta e Contexto sempre visíveis.
  const crew = () => p.evaluate(() => { const b = document.querySelector('[data-toggle="crew"]'); return { exp: b.getAttribute('aria-expanded'), vis: document.getElementById('b-crew').getBoundingClientRect().height > 0 }; });
  let c = await crew(); ok(c.exp === 'true' && c.vis, 'Subagentes aberto por padrão');
  await p.click('[data-toggle="crew"]'); c = await crew(); ok(c.exp === 'false' && !c.vis, 'chevron fecha Subagentes');
  await p.click('[data-toggle="crew"]'); c = await crew(); ok(c.exp === 'true' && c.vis, 'chevron reabre Subagentes');
  for (const id of ['acc', 'ctx']) ok((await p.locator(`[data-card="${id}"] button.card-h`).count()) === 0 && (await p.locator(`[data-card="${id}"] .card-b`).isVisible()), `${id}: sempre visível, sem chevron`);
  // Comprimir/expandir Conta e Contexto: botões independentes, padrão aberto.
  const cs = () => p.evaluate(() => Object.fromEntries(['acc', 'ctx'].map((id) => { const card = document.querySelector(`[data-card="${id}"]`), b = card.querySelector('.cbtn'); return [id, { compact: card.dataset.compact, exp: b.getAttribute('aria-expanded'), ctl: b.getAttribute('aria-controls'), title: b.title, h: Math.round(card.getBoundingClientRect().height), text: card.innerText, rows: card.querySelectorAll('.mini-row').length, mini: [...card.querySelectorAll('.track.mini')].map((t) => Math.round(t.getBoundingClientRect().height)) }]; })));
  let k = await cs();
  const openH = { acc: k.acc.h, ctx: k.ctx.h };
  ok(k.acc.compact === 'false' && k.ctx.compact === 'false' && k.acc.exp === 'true' && k.ctx.exp === 'true', 'Conta e Contexto abertos por padrão');
  ok(k.acc.title === 'Comprimir conta' && k.ctx.title === 'Comprimir contexto' && k.acc.ctl === 'b-acc' && k.ctx.ctl === 'b-ctx', 'botões com title, aria-expanded e aria-controls');
  await p.click('[data-card="acc"] .cbtn'); k = await cs();
  ok(k.acc.compact === 'true' && k.acc.exp === 'false' && k.acc.title === 'Expandir conta', 'Conta comprimida pelo botão');
  ok(k.ctx.compact === 'false', 'estado independente: Contexto continua aberto');
  ok(k.acc.rows === 2 && /5 h/.test(k.acc.text) && /38%/.test(k.acc.text) && /Semanal/.test(k.acc.text) && /62%/.test(k.acc.text) && !/Renova/.test(k.acc.text), 'Conta compacta: 5 h e Semanal com percentual, sem "Renova"');
  const rowsTxt = await p.evaluate(() => [...document.querySelectorAll('.mini-row.acc')].map((r) => [...r.children].map((c) => c.textContent.trim()).filter(Boolean).join(' ')));
  ok(/^5 h 38% .*em 2 h 1\d min ?· ?14:08$/.test(rowsTxt[0]) && /^Semanal 62% .*em 4 d 21 h ?· ?09:00 - 23\/11$/.test(rowsTxt[1]), `Conta compacta com tempo restante e horário: ${rowsTxt.join(' | ')}`);
  ok(k.acc.mini.length === 2 && k.acc.mini.every((h) => h === 3), 'Conta compacta: mini-barras de 3 px');
  ok(k.acc.h < openH.acc * 0.55 && k.acc.h <= 89, `Conta compacta mais baixa, sem crescer (${openH.acc} → ${k.acc.h} px; antes 89 px)`);
  await p.click('[data-card="ctx"] .cbtn'); k = await cs();
  // Alinhamento: mesmas colunas nas duas linhas e no Contexto.
  const geo = await p.evaluate(() => {
    const rows = [...document.querySelectorAll('[data-card="acc"] .mini-row')], R = (row, sel) => row.querySelector(sel).getBoundingClientRect();
    const cols = { label: (r) => R(r, '.lbl').left, pct: (r) => R(r, '.val').right, bar: (r) => R(r, '.track').left, barFim: (r) => R(r, '.track').right, divider: (r) => R(r, '.vdiv').left, contagem: (r) => R(r, '.cd').left, ponto: (r) => R(r, '.sep').left, horario: (r) => R(r, '.at').left };
    const delta = Object.fromEntries(Object.entries(cols).map(([k, f]) => [k, Math.abs(f(rows[0]) - f(rows[1]))]));
    const ctx = document.querySelector('[data-card="ctx"] .mini-row'), a = rows[0];
    const ctxDelta = { label: Math.abs(R(ctx, '.lbl').left - R(a, '.lbl').left), pct: Math.abs(R(ctx, '.val').right - R(a, '.val').right), barra: Math.abs(R(ctx, '.track').left - R(a, '.track').left), barraFim: Math.abs(R(ctx, '.track').right - R(a, '.track').right), tokensVsHorario: Math.abs(R(ctx, '.tok').left - R(a, '.at').left) };
    const card = document.querySelector('[data-card="acc"]').getBoundingClientRect(), inner = card.right - 1 - 12, grid = document.querySelector('[data-card="acc"] .mini-grid').getBoundingClientRect();
    const longest = rows.reduce((x, r) => (R(r, '.at').width > R(x, '.at').width ? r : x));
    const edge = { horarioNaBorda: Math.max(0, Math.abs(R(longest, '.at').right - inner) - 1.5), gradeLargura: Math.abs(grid.width - (card.width - 2 - 24)) };
    const t = R(a, '.track'), v = R(a, '.vdiv'), c = R(a, '.cd');
    const tab = ['.val', '.at', '.cd'].every((sel) => getComputedStyle(a.querySelector(sel)).fontVariantNumeric.includes('tabular-nums')) && getComputedStyle(ctx.querySelector('.val')).fontVariantNumeric.includes('tabular-nums');
    return { delta, ctxDelta, edge, bar: Math.round(t.width), barH: Math.round(t.height), div: Math.round(v.width), padL: Math.round(v.left - t.right), padBar: Math.round(t.left - R(a, '.val').right) >= 4 ? 4 : 0, padR: Math.round(c.left >= v.right ? 8 : -1), labelW: Math.round(R(a, '.lbl').width), dot: a.querySelector('.sep').textContent, fs: parseFloat(getComputedStyle(a.querySelector('.cd')).fontSize), tab };
  });
  ok(Object.values(geo.delta).every((d) => d <= 1), 'Conta compacta: colunas alinhadas nas duas linhas (Δ ≤ 1 px) — ' + Object.entries(geo.delta).map(([k, d]) => `${k} ${d.toFixed(1)}`).join(', '));
  ok(Object.values(geo.ctxDelta).every((d) => d <= 1), 'Contexto compacto alinhado com a Conta (rótulo, %, barra início/fim, tokens começando no x do horário) — ' + Object.entries(geo.ctxDelta).map(([k, d]) => `${k} ${d.toFixed(1)}`).join(', '));
  ok(Object.values(geo.edge).every((d) => d <= 1), `grade ocupa a largura do cartão e o maior horário termina na borda (Δ ${geo.edge.horarioNaBorda.toFixed(1)} px além de 1,5, largura Δ ${geo.edge.gradeLargura.toFixed(1)} px)`);
  ok(geo.tab, 'tabular-nums no percentual, na contagem e no horário');
  // Horários numa coluna só, colados no ponto: o maior começa logo depois do ponto, os dois terminam no mesmo x.
  const stack = await p.evaluate(() => { const rows = [...document.querySelectorAll('[data-card="acc"] .mini-row')], R = (r, s) => r.querySelector(s).getBoundingClientRect(); const longest = rows.reduce((a, r) => (R(r, '.at').width > R(a, '.at').width ? r : a)); const col = getComputedStyle(document.querySelector('[data-card="acc"] .mini-grid')).gridTemplateColumns.split(' ').pop(); return { gap: R(longest, '.at').left - R(longest, '.sep').right, ends: Math.abs(R(rows[0], '.at').left - R(rows[1], '.at').left), col, ctxCol: getComputedStyle(document.querySelector('[data-card="ctx"] .mini-grid')).gridTemplateColumns.split(' ').pop(), texts: rows.map((r) => r.querySelector('.at').textContent) }; });
  ok(parseFloat(stack.col) === 60 && stack.ctxCol === stack.col && stack.gap >= 0 && stack.gap <= 5 && stack.ends <= 1, `horários na mesma coluna de ${stack.col} (Contexto ${stack.ctxCol}): "${stack.texts.join('" e "')}" começam no mesmo x (Δ ${stack.ends.toFixed(1)}), logo depois do ponto (${stack.gap.toFixed(1)} px)`);
  ok(geo.bar + geo.padBar >= 36 && geo.barH === 3 && geo.div === 1 && geo.padL === 4 && geo.dot === '·' && geo.fs >= 10 && geo.fs <= 11 && geo.labelW === 52, `barra flexível ${geo.bar} px em 319 (coluna ≥ 36 px com 4 px de folga), divisor de ${geo.div} px com ${geo.padL} px antes, rótulo ${geo.labelW} px, ponto separador, texto ${geo.fs} px`);
  ok(k.ctx.compact === 'true' && k.ctx.title === 'Expandir contexto' && k.ctx.rows === 1 && /18%/.test(k.ctx.text) && /86k \/ 475k/.test(k.ctx.text) && !/livres/.test(k.ctx.text), 'Contexto compacto: uma linha com 18%, mini-barra e 86k / 475k, sem "livres"');
  ok(k.ctx.mini.length === 1 && k.ctx.mini[0] === 3 && k.ctx.h < openH.ctx * 0.7, `Contexto compacto mais baixo (${openH.ctx} → ${k.ctx.h} px)`);
  const look = await p.evaluate(() => { const a = getComputedStyle(document.querySelector('[data-card="acc"]')), b = getComputedStyle(document.querySelector('[data-card="crew"]')); return a.backgroundColor === b.backgroundColor && a.borderTopWidth === b.borderTopWidth && a.borderRadius === b.borderRadius; });
  ok(look, 'compacto mantém fundo, borda e raio do cartão');
  await p.evaluate(() => window.__previewRefresh()); k = await cs();
  ok(k.acc.compact === 'true' && k.ctx.compact === 'true', 'estado mantido após atualização');
  await p.waitForFunction(() => Number(document.documentElement.dataset.updates || 0) >= 2, null, { timeout: 7000 }); k = await cs();
  ok(k.acc.compact === 'true' && k.ctx.compact === 'true', 'estado mantido após o ciclo real de 5 s');
  await p.selectOption('#scenario', '2'); k = await cs();
  ok(k.acc.compact === 'true' && k.ctx.compact === 'true' && k.acc.rows === 1 && /30 dias/.test(k.acc.text), 'estado mantido após troca de cenário (30 dias em uma linha)');
  const r30 = await p.evaluate(() => [...document.querySelector('.mini-row.acc').children].map((c) => c.textContent.trim()).filter(Boolean).join(' '));
  ok(/^30 dias 5% .*em 14 d 12 h ?· ?00:00 - 03\/12$/.test(r30), `30 dias no mesmo padrão: ${r30}`);
  // Formato hora - data: hoje só a hora; outro dia "hh:mm - dd/mm"; nunca dia da semana nem "amanhã".
  const fmt = await p.evaluate(() => { const T = (d, h, m) => new Date(2026, 10, d, h, m).getTime(); return [resetShort({ minutes: 300, resetsAt: T(18, 14, 8) }), resetShort({ minutes: 300, resetsAt: T(20, 14, 8) }), resetShort({ minutes: 300, resetsAt: T(19, 0, 30) }), resetShort({ minutes: 10080, resetsAt: T(19, 9, 0) }), resetShort({ minutes: 43200, resetsAt: new Date(2026, 11, 3, 0, 0).getTime() })]; });
  ok(fmt.join('|') === '14:08|14:08 - 20/11|00:30 - 19/11|09:00 - 19/11|00:00 - 03/12', `formato hora - data: ${fmt.join(' | ')}`);
  // Pior caso de largura em 319 px: "14:08 - 20/11" e "09:00 - 19/11" não cortam.
  const worst = await p.evaluate(() => ['14:08 - 20/11', '09:00 - 23/11', '09:00 - 19/11', '00:00 - 03/12'].map((t) => { const el = document.querySelector('.mini-row.acc .at'), old = el.textContent; el.textContent = t; const okW = el.scrollWidth <= el.clientWidth + 0.5 && el.getBoundingClientRect().right <= el.closest('.card').getBoundingClientRect().right - 8; el.textContent = old; return okW; }));
  ok(worst.every(Boolean) && (await p.evaluate(() => document.getElementById('side').getBoundingClientRect().width)) === 319, 'em 319 px cabem "14:08 - 20/11", "09:00 - 23/11" e "00:00 - 03/12" na coluna de 60 px');
  // Sem janela de 5 h: uma linha só, alinhada, card menor.
  const twoRowsH = await p.evaluate(() => { const s = document.getElementById('scenario'); s.value = '1'; s.dispatchEvent(new Event('change')); return Math.round(document.querySelector('[data-card="acc"]').getBoundingClientRect().height); });
  const ref = await p.evaluate(() => { const r = document.querySelector('[data-card="acc"] .mini-row'), R = (sel) => r.querySelector(sel).getBoundingClientRect(); return { lbl: R('.lbl').left, val: R('.val').right, bar: R('.track').left, div: R('.vdiv').left, cd: R('.cd').left, at: R('.at').left }; });
  for (const sc of ['9', '2']) {
    await p.selectOption('#scenario', sc);
    const one = await p.evaluate(() => { const card = document.querySelector('[data-card="acc"]'), rows = card.querySelectorAll('.mini-row'), r = rows[0], R = (sel) => r.querySelector(sel).getBoundingClientRect(), ctx = document.querySelector('[data-card="ctx"] .mini-row .track').getBoundingClientRect(); return { n: rows.length, h: Math.round(card.getBoundingClientRect().height), text: [...r.children].map((c) => c.textContent.trim()).filter(Boolean).join(' '), pos: { lbl: R('.lbl').left, val: R('.val').right, bar: R('.track').left, div: R('.vdiv').left, cd: R('.cd').left, at: R('.at').left }, ctxBar: ctx.left, cut: [...r.children].some((c) => c.scrollWidth > c.clientWidth + 0.5) }; });
    const d = Math.max(...Object.keys(ref).map((k) => Math.abs(one.pos[k] - ref[k])), Math.abs(one.ctxBar - one.pos.bar));
    ok(one.n === 1 && one.h < twoRowsH - 10 && d <= 1 && !one.cut, `sem 5 h (cenário ${sc}): uma linha "${one.text}", card ${twoRowsH} → ${one.h} px, colunas Δ ${d.toFixed(1)} px`);
  }
  await p.selectOption('#scenario', '2');
  ok((await p.evaluate(() => document.documentElement.dataset.overflow)) === 'false', 'compacto sem overflow');
  await p.selectOption('#scenario', '1');
  await p.click('[data-card="acc"] .cbtn'); await p.click('[data-card="ctx"] .cbtn'); k = await cs();
  ok(k.acc.compact === 'false' && k.ctx.compact === 'false' && /Renova/.test(k.acc.text) && /livres/.test(k.ctx.text) && Math.abs(k.acc.h - openH.acc) <= 1, 'expandir volta ao detalhe completo');
  // Subagentes compactos: uma linha por subagente, detalhes sob demanda.
  await p.selectOption('#scenario', '8');
  const ag = () => p.evaluate(() => {
    const R = (el) => el.getBoundingClientRect();
    const layersD = document.querySelector('[data-card="ctx"] .card-h .ic')?.innerHTML;
    const clockD = document.querySelector('[data-card="acc"] .card-h .ic')?.innerHTML;
    return [...document.querySelectorAll('.agent')].map((a) => {
      const b = a.querySelector('[data-agent-toggle]'), d = document.getElementById(b.getAttribute('aria-controls'));
      const av = a.querySelector('.agent-av'), cv = av.querySelector('canvas');
      const avR = R(av), cvR = R(cv);
      const ctxEl = a.querySelector('.agent-ctx'), timeEl = a.querySelector('.agent-time');
      const ctxIc = ctxEl.querySelector('svg'), timeIc = timeEl.querySelector('svg');
      const avStyle = getComputedStyle(av), cvStyle = getComputedStyle(cv);
      return {
        id: a.dataset.agent, exp: b.getAttribute('aria-expanded'), title: b.title, vis: !d.hidden && R(d).height > 0, detail: d.innerText,
        barLbl: d.querySelector('.agent-bar-lbl')?.textContent?.trim() || '',
        row: Math.round(R(a.querySelector('.agent-row')).height), idH: Math.round(R(a.querySelector('.agent-id')).height),
        av: avR.left, name: R(a.querySelector('.agent-name')).left, ctx: R(ctxEl).right, time: R(timeEl).right, tog: R(b).left,
        ctxT: ctxEl.textContent, timeT: timeEl.textContent, canvases: a.querySelectorAll('canvas').length,
        fullBody: avStyle.overflow !== 'hidden' && Math.abs(cvR.width - avR.width) <= 0.5 && Math.abs(cvR.height - avR.height) <= 0.5 && Math.abs(cvR.width / cvR.height - 64 / 56) <= 0.02 && cvR.left >= avR.left - 0.5 && cvR.top >= avR.top - 0.5 && cvStyle.imageRendering === 'pixelated' && cv.width === 64 && cv.height === 56,
        ctxMeta: !!ctxIc && ctxIc.innerHTML === layersD && ctxEl.title === 'Contexto do subagente' && /^Contexto do subagente/.test(ctxEl.getAttribute('aria-label') || '') && getComputedStyle(ctxEl).fontVariantNumeric.includes('tabular-nums') && ctxEl.scrollWidth <= ctxEl.clientWidth + 0.5 && R(ctxIc).width >= 10,
        timeMeta: !!timeIc && timeIc.innerHTML === clockD && timeEl.title === 'Tempo desde o início' && /^Tempo desde o início/.test(timeEl.getAttribute('aria-label') || '') && getComputedStyle(timeEl).fontVariantNumeric.includes('tabular-nums') && timeEl.scrollWidth <= timeEl.clientWidth + 0.5 && R(timeIc).width >= 10,
      };
    });
  });
  let A = await ag();
  ok(A.length === 4 && A.every((x) => x.exp === 'false' && !x.vis && /^Mostrar detalhes de /.test(x.title)), 'subagentes começam compactos, detalhes fechados');
  ok(A.every((x) => x.row <= 56 && x.idH <= 36), `linha compacta baixa (até ${Math.max(...A.map((x) => x.row))} px, ≤ 56 px, no máximo duas linhas de texto)`);
  ok(A.every((x) => x.fullBody), 'avatar do subagente exibe o sprite completo 64×56 proporcional e pixelated, sem recorte');
  ok(A.every((x) => x.ctxMeta && x.timeMeta), 'métricas com ícones de camadas/relógio, title, aria-label e tabular-nums, sem corte');
  const alignAg = Object.fromEntries(['av', 'name', 'ctx', 'time', 'tog'].map((k) => [k, Math.max(...A.map((x) => x[k])) - Math.min(...A.map((x) => x[k]))]));
  ok(Object.values(alignAg).every((d) => d <= 1), 'subagentes alinhados entre as linhas (Δ ≤ 1 px) — ' + Object.entries(alignAg).map(([k, d]) => `${k} ${d.toFixed(1)}`).join(', '));
  ok(A.every((x) => /^\d+%$/.test(x.ctxT) && /^\d+:\d\d$/.test(x.timeT) && x.canvases === 1), 'linha mostra contexto %, tempo e o sprite');
  await p.click('[data-agent-toggle="a2"]'); A = await ag();
  const a2 = A.find((x) => x.id === 'a2');
  ok(a2.exp === 'true' && a2.vis && /Rodar a suíte do painel/.test(a2.detail) && /tokens · contexto /.test(a2.detail) && /gpt-5\.5-codex-mini/.test(a2.detail) && a2.title.startsWith('Ocultar'), 'chevron abre os detalhes do subagente (tarefa, tokens, contexto, modelo)');
  ok(A.filter((x) => x.id !== 'a2').every((x) => x.exp === 'false' && !x.vis), 'os outros continuam compactos');
  ok((await p.locator('#ad-a2 .track').count()) === 1 && a2.barLbl === 'Tarefa', 'detalhes com a barra rotulada como Tarefa');
  await p.evaluate(() => window.__previewRefresh()); A = await ag();
  ok(A.find((x) => x.id === 'a2').vis && A.filter((x) => x.vis).length === 1 && (await p.locator('.agent canvas').count()) === 4, 'detalhes abertos sobrevivem à atualização (e os sprites são remontados sem duplicar)');
  const u0 = await p.evaluate(() => Number(document.documentElement.dataset.updates || 0));
  await p.waitForFunction((n) => Number(document.documentElement.dataset.updates || 0) > n, u0, { timeout: 7000 }); A = await ag();
  ok(A.find((x) => x.id === 'a2').vis, 'detalhes abertos sobrevivem ao ciclo real de 5 s');
  await p.click('[data-toggle="crew"]');
  ok(!(await p.locator('#b-crew').isVisible()), 'cabeçalho Subagentes ainda recolhe a lista inteira');
  await p.click('[data-toggle="crew"]'); A = await ag();
  ok(A.find((x) => x.id === 'a2').vis, 'ao reabrir a lista, o subagente continua expandido');
  await p.click('[data-agent-toggle="a2"]'); A = await ag();
  ok(A.every((x) => !x.vis), 'chevron fecha os detalhes');
  await p.selectOption('#scenario', '1');
  await p.click('#orders [data-o=agy]'); ok((await order()) === 'crew,acc,ctx', 'ordem alternativa: subagentes primeiro'); await p.click('#orders [data-o=conta]');

  // Dados e cenários.
  const nav = await p.evaluate(() => performance.getEntriesByType('navigation').length);
  await p.selectOption('#scenario', '2');
  ok((await p.locator('.win-label').first().innerText()) === 'Janela de 30 dias' && (await p.locator('.win').count()) === 1, 'cenário 2: "Janela de 30 dias", sem semanal');
  ok((await p.evaluate(() => performance.getEntriesByType('navigation').length)) === nav, 'troca de cenário sem recarregar');
  // Transição do mascote principal ao trocar de estado (120–200 ms).
  const tr = await p.evaluate(() => { const st = document.querySelector('.activity .m-stage'); const cv = st.querySelector('canvas'); return { cls: st.classList.contains('px-enter'), dur: getComputedStyle(cv).animationDuration, name: getComputedStyle(cv).animationName }; });
  ok(tr.cls && tr.name === 'px-enter' && parseFloat(tr.dur) >= 0.12 && parseFloat(tr.dur) <= 0.2, `transição de estado ${tr.dur} com achatamento/deslize`);
  await p.selectOption('#scenario', '3');
  ok((await p.locator('.alert.warning').innerText()).includes('Contexto alto') && (await p.locator('.agent').count()) === 3, 'cenário 3: contexto alto e 3 subagentes');
  await p.selectOption('#scenario', '4');
  ok((await p.locator('.ctx-tokens').innerText()).replace(/\s+/g, ' ').startsWith('— / —'), 'cenário 4: contexto — / —');
  await p.selectOption('#scenario', '5');
  ok((await p.locator('.alert.danger').innerText()).includes('Conta indisponível'), 'cenário 5: erro de conta');
  await p.selectOption('#scenario', '8');
  ok((await p.locator('.agent').count()) === 4 && (await p.locator('.activity .m-stage').getAttribute('data-state')) === 'agents', 'cenário 8: 4 subagentes, coordenando');
  ok((await p.locator('.agent .m-stage canvas').count()) === 4, 'subagentes com mascote');
  await p.selectOption('#scenario', '1');
  ok((await p.locator('.stop-preview').count()) === 0, 'parada escondida por padrão');
  await p.check('#stop');
  ok((await p.locator('.stop-preview button[disabled]').count()) === 2 && (await p.locator('.stop-preview button:not([disabled])').count()) === 0, 'parada só desabilitada, na opção de prévia');
  await p.uncheck('#stop');
  ok(!(await p.content()).includes('#90b7f5') && !(await p.content()).includes('Codex Pulse'), 'sem #90b7f5 e sem "Codex Pulse"');
  ok((await p.locator('.panel-foot').innerText()).includes('atualiza a cada 5 s'), 'rodapé: atualiza a cada 5 s');

  // Tela estreita.
  const n = await page({ width: 360, height: 800 });
  for (const t of ['dark', 'light']) {
    await n.goto(url('index.html', `?s=1&w=319&t=${t}&motion=reduced`));
    await n.waitForFunction(() => document.documentElement.dataset.overflow !== undefined);
    const o = await n.evaluate(() => ({ over: document.documentElement.dataset.overflow, doc: document.documentElement.scrollWidth > innerWidth }));
    ok(o.over === 'false' && !o.doc, `viewport 360 · painel 319 · ${t}: sem overflow`);
  }
  await n.close();

  // Capturas do painel
  for (const f of fs.readdirSync(shots)) if (f.endsWith('.png')) fs.unlinkSync(path.join(shots, f));
  const shoot = async (q, name) => { await p.goto(url('index.html', q)); await p.addStyleTag({ content: '.bar{position:static}' }); await p.waitForTimeout(250); await p.locator('#side').screenshot({ path: path.join(shots, name) }); };
  await shoot('?s=1&w=319&t=dark&motion=reduced', 'painel-319-escuro.png');
  await shoot('?s=1&w=319&t=light&motion=reduced', 'painel-319-claro.png');
  await shoot('?s=1&w=319&t=dark&compact=acc,ctx&motion=reduced', 'painel-319-escuro-compacto.png');
  await shoot('?s=1&w=319&t=light&compact=acc,ctx&motion=reduced', 'painel-319-claro-compacto.png');
  await shoot('?s=9&w=319&t=dark&compact=acc,ctx&motion=reduced', 'painel-319-escuro-compacto-so-semanal.png');
  await shoot('?s=1&w=420&t=dark&compact=acc,ctx&motion=reduced', 'painel-420-escuro-compacto.png');
  await shoot('?s=1&w=360&t=light&compact=acc,ctx&motion=reduced', 'painel-360-claro-compacto.png');
  await shoot('?s=9&w=319&t=light&compact=acc,ctx&motion=reduced', 'painel-319-claro-compacto-so-semanal.png');
  await shoot('?s=2&w=319&t=dark&compact=acc,ctx&motion=reduced', 'painel-319-escuro-compacto-30-dias.png');
  await shoot('?s=1&w=360&t=dark&motion=reduced', 'painel-360-escuro.png');
  await shoot('?s=1&w=420&t=dark&motion=reduced', 'painel-420-escuro.png');
  await shoot('?s=8&w=319&t=dark&motion=reduced', 'painel-319-subagentes.png');
  await shoot('?s=8&w=319&t=dark&open=&motion=reduced', 'painel-319-subagentes-fechado.png');
  await shoot('?s=8&w=319&t=dark&agents=a2&motion=reduced', 'painel-319-subagentes-expandido.png');
  await shoot('?s=8&w=319&t=light&motion=reduced', 'painel-319-subagentes-claro.png');
  await shoot('?s=8&w=420&t=dark&agents=a1&motion=reduced', 'painel-420-subagentes-expandido.png');
  await shoot('?s=3&w=360&t=light&motion=reduced', 'painel-360-contexto-alto-claro.png');
  await shoot('?s=5&w=319&t=light&motion=reduced', 'painel-319-erro-conta.png');
  await shoot('?s=6&w=319&t=dark&motion=reduced', 'painel-319-concluido.png');
  await shoot('?s=1&w=319&t=dark&stop=1&motion=reduced', 'painel-319-parada-indisponivel.png');

  // Galeria
  const g = await page({ width: 1240, height: 900 });
  await g.goto(url('gallery.html', '?t=dark'));
  ok((await g.locator('#grid .card').count()) === 20, 'galeria com 20 poses');
  // Hooks reais.
  const hooks = await g.evaluate(() => {
    const H = window.CodexPulseHooks, C = (type, name, args) => H.classify({ type, name, args });
    const cases = [['tool', 'apply_patch', null, 'editing'], ['tool', 'web__run', null, 'web'], ['tool', 'spawn_agent', null, 'agents'], ['tool', 'wait_agent', null, 'agents'], ['tool', 'sleep', null, 'timer'], ['tool', 'write_stdin', null, 'terminal'],
      ['tool', 'exec_command', { cmd: 'Get-Content docs/a.md' }, 'file'], ['tool', 'exec_command', { cmd: 'cat a.txt | head' }, 'file'], ['tool', 'exec_command', { cmd: 'type a.txt' }, 'file'],
      ['tool', 'exec_command', { cmd: 'Get-ChildItem -Recurse' }, 'search'], ['tool', 'exec_command', { cmd: 'rg "x" src' }, 'search'], ['tool', 'exec_command', { cmd: 'ls -la' }, 'search'], ['tool', 'exec_command', { cmd: 'dir' }, 'search'], ['tool', 'exec_command', { cmd: 'grep -n a b' }, 'search'],
      ['tool', 'exec_command', { cmd: 'npm test' }, 'terminal'], ['tool', 'exec_command', { command: ['powershell', '-NoProfile', '-Command', 'Get-Content x'] }, 'file'], ['tool', 'exec_command', { cmd: 'pwsh -NoProfile -Command "rg foo"' }, 'search'], ['tool', 'exec', '{"cmd":"git status"}', 'terminal'],
      ['tool', 'mcp__github__search', null, 'tool'], ['tool', 'request_user_input', null, 'question'],
      ['event', 'task_complete', null, 'done'], ['event', 'turn_aborted', null, 'interrupted'], ['event', 'error', null, 'error'], ['event', 'context_compacted', null, 'compacting'], ['event', 'turn_plan', null, 'thinking'], ['event', 'token_count', null, null]];
    const bad = cases.filter(([t, nm, a, e]) => C(t, nm, a) !== e).map((x) => x[1] + ' ' + JSON.stringify(x[2]));
    const states = new Set(window.CodexPulseMascot.STATES.map((s) => s.key));
    const mapped = [...Object.values(H.EVENTS), ...Object.values(H.TOOLS), 'file', 'search', 'terminal', 'tool'];
    return { n: cases.length, bad, allExist: mapped.every((s) => states.has(s)), table: H.TABLE.length };
  });
  ok(hooks.bad.length === 0, `mapa de hooks: ${hooks.n} casos` + (hooks.bad.length ? ' — falhou: ' + hooks.bad.join(', ') : ''));
  ok(hooks.allExist && hooks.table === 20, 'todo estado mapeado existe no mascote; tabela cobre os 20');
  ok((await g.locator('#grid .card .hook').count()) === 20, 'cada pose mostra o hook real (ou "sem hook real")');
  // Coroa centrada e corpo animado em todos os quadros.
  const rig = await g.evaluate(() => {
    const M = window.CodexPulseMascot, out = { off: [], still: [], frames: 0 };
    for (const s of M.STATES) {
      const bodies = new Set();
      for (let f = 0; f < s.frames; f++) {
        out.frames++;
        const i = M.renderInfo(s.key, f, { crown: true });
        if (Math.abs(i.crownCx - i.headCx) > 0.5) out.off.push(`${s.key}:${f}`);
        bodies.add(M.render(s.key, f, { crown: false, base: true }).join(''));
      }
      if (bodies.size < 2) out.still.push(s.key);
    }
    const sub = M.render('idle', 0, { crown: false }), coord = M.render('idle', 0, { crown: true });
    out.crownPixels = coord.filter((c, k) => c === 'g' && sub[k] !== 'g').length;
    out.subGold = sub.filter((c) => c === 'g').length;
    return out;
  });
  ok(rig.off.length === 0, `coroa centrada na cabeça em ${rig.frames} quadros` + (rig.off.length ? ' — fora: ' + rig.off.join(', ') : ''));
  ok(rig.still.length === 0, 'todo estado tem pelo menos 2 quadros de corpo diferentes' + (rig.still.length ? ' — parados: ' + rig.still.join(', ') : ''));
  ok(rig.crownPixels > 20 && rig.subGold === 0, 'subagente sem coroa; coordenador com coroa');
  ok((await g.locator('#crowns .cframe small[data-ok=false]').count()) === 0 && (await g.locator('#crowns .cframe').count()) > 15, 'verificação visual da coroa: todos os quadros com Δ ≤ 0,5 px');
  // Escalas 1×, 2×, 3×.
  const scales = await g.evaluate(() => [...document.querySelectorAll('#grid .card')].every((c) => [...c.querySelectorAll('.sizes canvas')].map((v) => Math.round(v.getBoundingClientRect().width)).join(',') === '64,128,192'));
  ok(scales, 'cada pose em 1×, 2× e 3× (64, 128, 192 px)');
  const spill = () => g.evaluate(() => [...document.querySelectorAll('#grid .card')].filter((card) => { const r = card.getBoundingClientRect(); return [...card.querySelectorAll('canvas')].some((v) => v.getBoundingClientRect().right > r.right - 4); }).length);
  ok((await spill()) === 0, 'galeria: sprites dentro dos cartões (1240 px)');
  // Original × pixel.
  ok((await g.locator('#vs .orig').count()) === 8 && (await g.locator('#vs canvas').count()) === 8, 'comparação original × pixel: 4 poses, 2 tamanhos');
  const webpOk = await g.evaluate(() => new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth === 1536 && i.naturalHeight === 2288); i.onerror = () => r(false); i.src = '../plugins/usage-panel/ui/codex.webp'; }));
  ok(webpOk, 'sprite original carregado por file:// (1536×2288)');
  const sizes = await g.evaluate(() => [...document.querySelectorAll('#vs .vs-row')].map((row) => { const o = row.querySelector('.orig').getBoundingClientRect(), v = row.querySelector('canvas').getBoundingClientRect(); return [row.dataset.k, Math.round(o.height), Math.round(v.height)]; }));
  ok(sizes.every(([k, oh, ch]) => (k === '1' ? oh === 208 && ch === 224 : oh === 104 && ch === 112)), 'mesma escala do personagem na comparação');
  // Movimento.
  const sig = () => g.evaluate(() => [...document.querySelectorAll('#grid canvas')].map((v) => v.toDataURL().slice(-60)).join('|'));
  const a = await sig(); await g.waitForTimeout(900); const b = await sig();
  ok(a !== b, 'poses animam com movimento normal');
  const demoAnim = await g.evaluate(() => new Promise((r) => setTimeout(() => { const d = document.getElementById('demo'); r({ cls: d.classList.contains('px-enter'), dur: getComputedStyle(d.querySelector('canvas')).animationDuration }); }, 1650)));
  ok(demoAnim.cls && parseFloat(demoAnim.dur) >= 0.12 && parseFloat(demoAnim.dur) <= 0.2, `demo de troca de estado com transição de ${demoAnim.dur}`);
  await g.check('#motion'); const c1 = await sig(); await g.waitForTimeout(900); const c2 = await sig();
  ok(c1 === c2, 'movimento reduzido congela as poses');
  ok((await g.evaluate(() => getComputedStyle(document.querySelector('#demo canvas')).animationName)) === 'none', 'movimento reduzido remove a transição CSS');
  await g.uncheck('#motion');
  // Contorno no escuro.
  const filt = () => g.evaluate(() => getComputedStyle(document.querySelector('#grid .px-mascot')).filter);
  ok((await filt()) === 'none', 'contorno no escuro: padrão original');
  await g.click('#outline [data-o=light]'); ok((await filt()) !== 'none', 'contorno claro aplicado no escuro');
  await g.click('#themes [data-t=light]'); ok((await filt()) === 'none', 'contorno claro não afeta o tema claro');
  // Capturas da galeria
  await g.goto(url('gallery.html', '?t=dark&motion=reduced')); await g.addStyleTag({ content: '.bar{position:static}' }); await g.waitForTimeout(200);
  await g.screenshot({ path: path.join(shots, 'galeria-escuro.png'), fullPage: true });
  await g.locator('#vs').screenshot({ path: path.join(shots, 'galeria-original-vs-pixel.png') });
  await g.locator('#crowns').screenshot({ path: path.join(shots, 'galeria-coroa-centrada.png') });
  await g.locator('#cmp').screenshot({ path: path.join(shots, 'galeria-contorno-comparativo.png') });
  await g.goto(url('gallery.html', '?t=light&motion=reduced')); await g.addStyleTag({ content: '.bar{position:static}' }); await g.waitForTimeout(200);
  await g.screenshot({ path: path.join(shots, 'galeria-claro.png'), fullPage: true });
  await g.setViewportSize({ width: 360, height: 800 });
  await g.goto(url('gallery.html', '?t=dark&motion=reduced'));
  ok(!(await g.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'galeria sem overflow em 360 px');
  ok((await spill()) === 0, 'galeria: sprites dentro dos cartões (360 px)');
} finally {
  await browser.close();
}
ok(errors.length === 0, 'console sem erros/avisos' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
ok(remote.length === 0, 'nenhuma requisição de rede' + (remote.length ? ': ' + remote.slice(0, 3).join(', ') : ''));
const fails = results.filter((r) => r.startsWith('FAIL'));
console.log(fails.length ? fails.join('\n') : `todas as ${results.length} conferências passaram`);
fs.writeFileSync(path.join(shots, 'verificacao.txt'), results.join('\n') + '\n');
