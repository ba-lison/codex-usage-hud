#!/usr/bin/env node
// Deriva as bases do mascote em pixel art a partir do sprite original
// (plugins/usage-panel/ui/codex.webp, 8 × 11 células de 192 × 208), só para leitura.
// Reduz cada célula escolhida por média de área (fator 4), recorta, quantiza para a
// paleta do mascote e imprime as linhas em letras para colar em preview/mascot.js.
// Decodifica o WebP no Chrome headless (Playwright externo, PULSE_PLAYWRIGHT).
// Uso: node preview/tools/derive-from-original.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const webp = fs.readFileSync(path.join(root, 'plugins', 'usage-panel', 'ui', 'codex.webp'));
const { chromium } = await import(process.env.PULSE_PLAYWRIGHT ?? 'playwright');
const browser = await chromium.launch({ headless: true, executablePath: process.env.PULSE_BROWSER ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage();

// Células usadas: [nome, linha, coluna] (índices a partir de 0).
const CELLS = [['stand', 0, 0], ['think', 6, 0], ['cheer', 4, 2], ['hands', 5, 1]];
const FACTOR = 4;

const out = await page.evaluate(async ({ src, cells, factor }) => {
  const img = new Image(); img.src = src; await img.decode();
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0);
  const res = {};
  for (const [name, row, col] of cells) {
    const d = ctx.getImageData(col * 192, row * 208, 192, 208).data;
    const W = 192 / factor, H = 208 / factor, px = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < factor; j++) for (let i = 0; i < factor; i++) {
        const k = ((y * factor + j) * 192 + x * factor + i) * 4, al = d[k + 3] / 255;
        r += d[k] * al; g += d[k + 1] * al; b += d[k + 2] * al; a += al;
      }
      const n = factor * factor;
      px.push(a / n < 0.5 ? null : [r / a, g / a, b / a]);
    }
    res[name] = { W, H, px };
  }
  return res;
}, { src: 'data:image/webp;base64,' + webp.toString('base64'), cells: CELLS, factor: FACTOR });
await browser.close();

if (process.argv.includes('--json')) { console.log(JSON.stringify(out)); process.exit(0); }

// Paleta do mascote (letras iguais às de mascot.js).
const PAL = {
  k: [16, 28, 58], n: [32, 48, 96], d: [62, 94, 206], b: [82, 124, 240], s: [114, 160, 255], c: [110, 230, 245],
};
const near = (rgb) => {
  let best = null, bd = Infinity;
  for (const [ch, p] of Object.entries(PAL)) { const dd = (rgb[0] - p[0]) ** 2 + (rgb[1] - p[1]) ** 2 * 1.2 + (rgb[2] - p[2]) ** 2; if (dd < bd) { bd = dd; best = ch; } }
  return best;
};
for (const [name, { W, H, px }] of Object.entries(out)) {
  const rows = [];
  for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) { const p = px[y * W + x]; s += p ? near(p) : '.'; } rows.push(s); }
  // Recorte vertical/horizontal ao conteúdo.
  const used = rows.map((r) => /[^.]/.test(r));
  const top = used.indexOf(true), bottom = used.lastIndexOf(true);
  let left = W, right = 0;
  rows.forEach((r) => { const a = r.search(/[^.]/); if (a >= 0) { left = Math.min(left, a); right = Math.max(right, r.length - 1 - [...r].reverse().join('').search(/[^.]/)); } });
  console.log(`// ${name}: ${right - left + 1}×${bottom - top + 1}`);
  console.log(`${name}: [\n` + rows.slice(top, bottom + 1).map((r) => `    '${r.slice(left, right + 1)}',`).join('\n') + '\n  ],');
}
