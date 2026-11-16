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
  for (const t of ['dark', 'light']) for (const w of [319, 360, 420]) for (let s = 1; s <= 9; s++) {
    await p.goto(url('index.html', `?s=${s}&w=${w}&t=${t}&motion=reduced`));
    await p.waitForFunction(() => document.documentElement.dataset.overflow !== undefined);
    const o = await p.evaluate(() => ({ over: document.documentElement.dataset.overflow, side: document.getElementById('side').getBoundingClientRect().width, doc: document.documentElement.scrollWidth > innerWidth }));
    ok(o.over === 'false' && Math.round(o.side) === w && !o.doc, `cenário ${s} · ${w}px · ${t}: sem overflow`);
  }
  // Troca de cenário sem recarregar.
  await p.goto(url('index.html', '?s=1&w=319&t=dark'));
  const nav = await p.evaluate(() => performance.getEntriesByType('navigation').length);
  await p.selectOption('#scenario', '2');
  ok((await p.locator('.win-label').first().innerText()) === 'Janela de 30 dias', 'cenário 2 mostra "Janela de 30 dias"');
  ok((await p.locator('.win').count()) === 1, 'cenário 2 sem janela semanal');
  ok((await p.evaluate(() => performance.getEntriesByType('navigation').length)) === nav, 'troca de cenário sem recarregar');
  await p.selectOption('#scenario', '3');
  ok((await p.locator('.alert.warning').innerText()).includes('Contexto alto'), 'cenário 3 com aviso de contexto alto');
  ok((await p.locator('.agent').count()) === 3, 'cenário 3 com 3 subagentes');
  await p.selectOption('#scenario', '4');
  ok((await p.locator('.ctx-tokens').innerText()).replace(/\s+/g, ' ').startsWith('— / —'), 'cenário 4 contexto — / —');
  await p.selectOption('#scenario', '1');
  ok((await p.locator('.stop-preview').count()) === 0, 'controle de parada escondido por padrão');
  await p.check('#stop');
  ok((await p.locator('.stop-preview button[disabled]').count()) === 2, 'controle de parada só desabilitado, na opção de prévia');
  await p.uncheck('#stop');
  await p.click('#collapse');
  ok((await p.locator('.compact').count()) === 1 && (await p.locator('.panel').count()) === 0, 'recolher pelo botão');
  await p.click('#collapse');
  ok((await p.locator('.panel').count()) === 1, 'expandir pelo botão');
  ok(!(await p.content()).includes('#90b7f5'), 'sem o azul #90b7f5');
  ok((await p.title()).startsWith('Codex Usage HUD') && (await p.locator('.bar h1').innerText()).startsWith('Codex Usage HUD') && (await p.locator('.tab[aria-selected=true]').innerText()) === 'Codex Usage HUD', 'nome Codex Usage HUD no título, cabeçalho e aba');
  ok(!(await p.content()).includes('Codex Pulse'), 'nenhum "Codex Pulse" na prévia');
  ok((await p.locator('.panel-foot').innerText()).includes('atualiza a cada 5 s'), 'rodapé: atualiza a cada 5 s');
  const mcpNote = await p.locator('#h-mcp').locator('xpath=../..').locator('.foot-note').innerText();
  ok(mcpNote.includes('≈21,6k') && mcpNote.includes('estimativa'), 'schema MCP marcado como estimativa');
  ok((await p.locator('.mcp-row:not(.head) .sz').allInnerTexts()).every((t) => t.startsWith('≈')), 'valores por servidor com ≈');
  // Cabeçalho da aba e página inteira em tela estreita (319 px de painel).
  const n = await page({ width: 360, height: 800 });
  for (const t of ['dark', 'light']) {
    await n.goto(url('index.html', `?s=1&w=319&t=${t}&motion=reduced`));
    await n.waitForFunction(() => document.documentElement.dataset.overflow !== undefined);
    const o = await n.evaluate(() => { const side = document.getElementById('side').getBoundingClientRect(); return { over: document.documentElement.dataset.overflow, doc: document.documentElement.scrollWidth > innerWidth, tabs: [...document.querySelectorAll('.tabs > *')].every((el) => el.getBoundingClientRect().right <= side.right) }; });
    ok(o.over === 'false' && !o.doc && o.tabs, `viewport 360 · painel 319 · ${t}: cabeçalho e página sem overflow`);
  }
  await n.close();

  // Capturas
  const shoot = async (q, name) => { await p.goto(url('index.html', q)); await p.addStyleTag({ content: '.bar{position:static}' }); await p.waitForTimeout(250); await p.locator('#side').screenshot({ path: path.join(shots, name) }); };
  await shoot('?s=1&w=319&t=dark&motion=reduced', 'painel-319-escuro.png');
  await shoot('?s=1&w=319&t=light&motion=reduced', 'painel-319-claro.png');
  await shoot('?s=1&w=420&t=dark&motion=reduced', 'painel-420-escuro.png');
  await shoot('?s=3&w=360&t=dark&motion=reduced', 'painel-360-contexto-alto.png');
  await shoot('?s=5&w=319&t=light&motion=reduced', 'painel-319-erro-conta.png');
  await shoot('?s=9&w=319&t=dark&motion=reduced', 'painel-319-recolhido.png');
  await shoot('?s=1&w=319&t=dark&stop=1&motion=reduced', 'painel-319-parada-indisponivel.png');
  await p.goto(url('index.html', '?s=1&w=360&t=dark&motion=reduced')); await p.screenshot({ path: path.join(shots, 'pagina-360-escuro.png') });

  // Galeria
  const g = await page({ width: 1180, height: 900 });
  await g.goto(url('gallery.html', '?t=dark'));
  const spill = () => g.evaluate(() => [...document.querySelectorAll('#grid .card')].filter((card) => { const c = card.getBoundingClientRect(); return [...card.querySelectorAll('canvas')].some((v) => v.getBoundingClientRect().right > c.right - 4); }).length);
  ok((await spill()) === 0, 'galeria: sprites 3× dentro dos cartões (1180 px)');
  ok((await g.locator('.card').count()) === 19, 'galeria com 19 poses');
  const sig = () => g.evaluate(() => [...document.querySelectorAll('#grid canvas')].map((c) => c.toDataURL().length + ':' + c.toDataURL().slice(-40)).join('|'));
  const a = await sig(); await g.waitForTimeout(900); const b = await sig();
  ok(a !== b, 'poses animam com movimento normal');
  await g.check('#motion'); const c1 = await sig(); await g.waitForTimeout(900); const c2 = await sig();
  ok(c1 === c2, 'movimento reduzido congela as poses');
  const anim = await g.evaluate(() => getComputedStyle(document.querySelector('#grid .px-mascot')).animationName);
  ok(anim === 'none', 'movimento reduzido remove a flutuação CSS');
  await g.uncheck('#motion');
  const filt = () => g.evaluate(() => getComputedStyle(document.querySelector('#grid .px-mascot')).filter);
  ok((await filt()) === 'none', 'contorno no escuro: padrão original');
  ok((await g.locator('#cmp canvas').count()) === 8, 'comparativo lado a lado com 4 poses × 2 contornos');
  ok((await g.evaluate(() => getComputedStyle(document.querySelector('#cmp .ol-light .px-mascot')).filter)) !== 'none', 'comparativo: coluna clara com halo');
  await g.click('#outline [data-o=light]');
  ok((await filt()) !== 'none', 'contorno claro aplicado no escuro');
  await g.click('#themes [data-t=light]');
  ok((await filt()) === 'none', 'contorno claro não afeta o tema claro');
  await g.goto(url('gallery.html', '?t=dark&motion=reduced')); await g.waitForTimeout(200);
  await g.screenshot({ path: path.join(shots, 'galeria-escuro.png'), fullPage: true });
  await g.locator('#cmp').screenshot({ path: path.join(shots, 'galeria-contorno-comparativo.png') });
  await g.goto(url('gallery.html', '?t=dark&ol=light&motion=reduced')); await g.waitForTimeout(200);
  await g.screenshot({ path: path.join(shots, 'galeria-escuro-contorno-claro.png'), fullPage: true });
  await g.goto(url('gallery.html', '?t=light&motion=reduced')); await g.waitForTimeout(200);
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
