// Reduces the original Codex pet frames (plugins/usage-panel/ui/codex.webp) to the approved 128 px pixel art
// (one shared palette of up to 14 colors, 1 px dark outline) and writes them into mascot.js as run-length rows.
// Run from the repo: node sprites/build-codey.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const SHEET = fs.readFileSync(new URL('plugins/usage-panel/ui/codex.webp', root));
const TARGET = new URL('plugins/usage-panel/ui/mascot.js', root);
const N = 128, CELL_W = 192, CELL_H = 208, COLORS = 14, OUTLINE = [18, 26, 84];
// Animations of the original sheet the HUD uses: [row, frames].
const ANIMS = { idle: [0, 6], wave: [3, 4], jump: [4, 5], react: [5, 8], think: [6, 6], notebook: [7, 6], party: [8, 6] };
// The approved 128 px size was measured on rows 0, 1, 4 and 8; keep that exact scale.
const SCALE_ROWS = [0, 1, 4, 8];

const raw = async (buf) => { const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { w: info.width, h: info.height, d: data }; };
const cell = (row, col) => sharp(SHEET).extract({ left: col * CELL_W, top: row * CELL_H, width: CELL_W, height: CELL_H }).png().toBuffer();
const box = () => ({ x0: CELL_W, y0: CELL_H, x1: -1, y1: -1 });
function grow(b, img) {
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (img.d[(y * img.w + x) * 4 + 3] > 20) {
    b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x); b.y1 = Math.max(b.y1, y);
  }
}

const scaleBox = box(), crop = box(), frames = [];
for (const row of SCALE_ROWS) for (let c = 0; c < 8; c++) grow(scaleBox, await raw(await cell(row, c)));
for (const [name, [row, count]] of Object.entries(ANIMS)) for (let c = 0; c < count; c++) {
  const buf = await cell(row, c);
  grow(crop, await raw(buf));
  frames.push({ name, buf });
}
const s = (Math.round(N * 0.82) - 2) / (scaleBox.y1 - scaleBox.y0 + 1);
const cw = crop.x1 - crop.x0 + 1, ch = crop.y1 - crop.y0 + 1, w = Math.round(cw * s), h = Math.round(ch * s);

// Reduce every frame, then quantize them side by side so they share one palette.
const montage = Buffer.alloc(w * frames.length * h * 4);
for (const [n, f] of frames.entries()) {
  const small = await raw(await sharp(f.buf).extract({ left: crop.x0, top: crop.y0, width: cw, height: ch }).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer());
  for (let y = 0; y < h; y++) small.d.copy(montage, ((y * frames.length + n) * w) * 4, y * w * 4, (y + 1) * w * 4);
}
const solid = (d) => { for (let i = 3; i < d.length; i += 4) { if (d[i] < 128) d.fill(0, i - 3, i + 1); else d[i] = 255; } return d; };
solid(montage);
const q = await raw(await sharp(montage, { raw: { width: w * frames.length, height: h, channels: 4 } }).png({ palette: true, colours: COLORS, dither: 0 }).toBuffer());
solid(q.d);

// Letters for colors; g and w stay free for the crown.
const LETTERS = 'abcdefhijklmnopqrstuvxyz';
const palette = new Map(), hex = (r, g, b) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
const letter = (rgb) => { const k = hex(...rgb); if (!palette.has(k)) palette.set(k, LETTERS[palette.size]); return palette.get(k); };
const OUT_LETTER = letter(OUTLINE);
const fw = w + 2, fh = h + 2, encoded = {};
for (const [n, f] of frames.entries()) {
  const cells = new Array(fw * fh).fill('.');
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && q.d[((y * q.w) + n * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) { const i = ((y * q.w) + n * w + x) * 4; cells[(y + 1) * fw + x + 1] = letter([q.d[i], q.d[i + 1], q.d[i + 2]]); }
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++)
    if (cells[y * fw + x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => on(x - 1 + dx, y - 1 + dy))) cells[y * fw + x] = OUT_LETTER;
  let rle = '';
  for (let i = 0; i < cells.length;) { let j = i; while (j < cells.length && cells[j] === cells[i]) j++; rle += (j - i > 1 ? j - i : '') + cells[i]; i = j; }
  (encoded[f.name] ||= []).push(rle);
}
if (palette.size > LETTERS.length) throw new Error('Paleta maior que as letras disponíveis.');

const data = `const FRAME_W = ${fw}, FRAME_H = ${fh};\n  const COLORS = ${JSON.stringify(Object.fromEntries([...palette].map(([k, v]) => [v, k])))};\n  const FRAMES = ${JSON.stringify(encoded)};`;
const js = fs.readFileSync(TARGET, 'utf8');
const A = '/* __CODEY_FRAMES_START__ */', B = '/* __CODEY_FRAMES_END__ */';
if (!js.includes(A) || !js.includes(B)) throw new Error('Marcadores dos quadros não encontrados em mascot.js.');
fs.writeFileSync(TARGET, js.slice(0, js.indexOf(A) + A.length) + '\n  ' + data + '\n  ' + js.slice(js.indexOf(B)));
console.log(`ok: ${frames.length} quadros de ${fw}x${fh}, ${palette.size} cores, ${(data.length / 1024).toFixed(0)} KB`);
