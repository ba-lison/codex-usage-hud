#!/usr/bin/env node
// Gera os PNGs do mascote a partir de preview/mascot.js (fonte única).
// Sem dependências: PNG RGBA escrito com node:zlib. Ampliações por vizinho mais próximo.
// Uso: node sprites/build-sprites.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ctx = { module: { exports: {} } };
ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(path.join(here, '..', 'preview', 'mascot.js'), 'utf8'), ctx);
const M = ctx.module.exports;
const SW = M.W, SH = M.H;

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// Monta uma folha (células W×H) e amplia por inteiro.
function sheet(cells, cols, scale = 1) {
  const rows = Math.ceil(cells.length / cols);
  const w = cols * SW * scale, h = rows * SH * scale;
  const out = new Uint8Array(w * h * 4);
  cells.forEach((rgba, i) => {
    if (!rgba) return;
    const cx = (i % cols) * SW * scale, cy = Math.floor(i / cols) * SH * scale;
    for (let y = 0; y < SH * scale; y++) for (let x = 0; x < SW * scale; x++) {
      const si = (Math.floor(y / scale) * SW + Math.floor(x / scale)) * 4;
      out.set(rgba.subarray(si, si + 4), ((cy + y) * w + cx + x) * 4);
    }
  });
  return png(w, h, out);
}
const write = (rel, buf) => { const p = path.join(here, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); };
const one = (grid, scale = 1) => sheet([M.toRGBA(grid)], 1, scale);

write('base.png', one(M.render('idle', 0, { crown: false, base: true })));
write('base-coordenador.png', one(M.render('idle', 0, { crown: true, base: true })));
write('coroa.png', one(M.crownGrid()));
write('base@4x.png', one(M.render('idle', 0, { crown: false }), 4));

const maxFrames = Math.max(...M.STATES.map((s) => s.frames));
const manifest = { width: SW, height: SH, source: 'plugins/usage-panel/ui/codex.webp', sourceCells: M.SOURCE, palette: M.PALETTE, sheetColumns: maxFrames, states: [] };
for (const crown of [true, false]) {
  const dir = crown ? 'coordenador' : 'subagente';
  const cells = [];
  M.STATES.forEach((st, row) => {
    const num = String(row + 1).padStart(2, '0');
    write(`${dir}/${num}-${st.key}.png`, one(M.render(st.key, 0, { crown })));
    write(`${dir}/${num}-${st.key}@3x.png`, one(M.render(st.key, 0, { crown }), 3));
    for (let f = 0; f < maxFrames; f++) cells.push(f < st.frames ? M.toRGBA(M.render(st.key, f, { crown })) : null);
    if (crown) manifest.states.push({ row, key: st.key, label: st.label, body: st.body, frames: st.frames, frameMs: st.speed, float: st.float });
  });
  write(`folha-${dir}.png`, sheet(cells, maxFrames));
  write(`folha-${dir}@4x.png`, sheet(cells, maxFrames, 4));
}
write('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n'));
console.log(`ok: ${M.STATES.length} estados × 2 variantes, folha ${maxFrames} colunas`);
