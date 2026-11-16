#!/usr/bin/env node
// Extracts the Codex Desktop renderer CSS from app.asar so the design tokens
// can be inspected without redistributing the application bundle.
//
// Usage:
//   node preview/tools/extract-codex-css.mjs
//   node preview/tools/extract-codex-css.mjs --asar="C:\path\to\app.asar"
//   CODEX_APP_ASAR="C:\path\to\app.asar" node preview/tools/extract-codex-css.mjs
//
// Windows tip: the running Codex process points at the executable beside app.asar.
//   $p = (Get-Process codex | Select-Object -First 1).Path
//   $env:CODEX_APP_ASAR = Join-Path (Split-Path $p) 'app.asar'
//
// Output: preview/.codex-css/*.css (ignored by git).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const outDir = path.join(repoRoot, 'preview', '.codex-css');

function findAsar() {
  const arg = process.argv.find((value) => value.startsWith('--asar='));
  if (arg) return arg.slice(7);
  if (process.env.CODEX_APP_ASAR) return process.env.CODEX_APP_ASAR;
  const roots = [
    'C:\\Program Files\\WindowsApps',
    'C:\\Program Files\\OpenAI',
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'OpenAI', 'Codex'),
  ];
  for (const root of roots) {
    if (!root || !fs.existsSync(root)) continue;
    try {
      const candidates = [];
      for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
        if (!entry.isDirectory() || !/^OpenAI\.Codex/i.test(entry.name)) continue;
        candidates.push(path.join(root, entry.name, 'app', 'resources', 'app.asar'));
      }
      const found = candidates.find((candidate) => fs.existsSync(candidate));
      if (found) return found;
    } catch {
      // WindowsApps can deny directory listing while still allowing a known child path.
    }
  }
  throw new Error('app.asar not found. Pass --asar="C:\\path\\to\\app.asar" or set CODEX_APP_ASAR.');
}

function readHeader(fd) {
  const prefix = Buffer.alloc(16);
  fs.readSync(fd, prefix, 0, 16, 0);
  const size = prefix.readUInt32LE(4);
  const buffer = Buffer.alloc(size);
  fs.readSync(fd, buffer, 0, size, 16);
  const text = buffer.toString('utf8');
  return { header: JSON.parse(text.slice(0, text.lastIndexOf('}') + 1)), dataStart: 16 + size };
}

const asar = findAsar();
console.log(`app.asar: ${asar}`);
fs.mkdirSync(outDir, { recursive: true });

const fd = fs.openSync(asar, 'r');
const { header, dataStart } = readHeader(fd);
const files = [];
function walk(node, prefix) {
  for (const [name, value] of Object.entries(node.files ?? {})) {
    const full = `${prefix}/${name}`;
    if (value.files) walk(value, full);
    else files.push({ path: full, size: value.size, offset: value.offset });
  }
}
walk(header, '');

const css = files.filter((file) => /^\/webview\/assets\/async\/[^/]+\.css$/.test(file.path));
let bytes = 0;
for (const file of css) {
  const buffer = Buffer.alloc(file.size);
  fs.readSync(fd, buffer, 0, file.size, dataStart + Number(file.offset));
  fs.writeFileSync(path.join(outDir, path.basename(file.path)), buffer);
  bytes += file.size;
}
fs.closeSync(fd);

console.log(`extracted ${css.length} CSS files (${(bytes / 1024 / 1024).toFixed(1)} MB) to ${outDir}`);
console.log('Next: grep for :root, --color-, --font-, --radius-, --shadow- and light-dark().');
