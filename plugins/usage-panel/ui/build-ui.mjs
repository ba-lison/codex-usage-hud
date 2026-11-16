// Keep the shipped resource self-contained; no relative script URL is required.
import { readFileSync, writeFileSync } from 'node:fs';

const target = new URL('./main.html', import.meta.url);
const mascotStartMarker = '/* __MASCOT_START__ */';
const mascotEndMarker = '/* __MASCOT_END__ */';
const runtimeMarker = '// Inlined into main.html';

const html = readFileSync(target, 'utf8');
const mascotStart = html.indexOf(mascotStartMarker);
const mascotEnd = html.indexOf(mascotEndMarker);
if (mascotStart < 0 || mascotEnd < 0 || mascotEnd < mascotStart) {
  throw new Error('Marcadores do mascote não encontrados no recurso MCP.');
}
const mascotJs = readFileSync(new URL('./mascot.js', import.meta.url), 'utf8').trimEnd();
const withMascot =
  html.slice(0, mascotStart + mascotStartMarker.length) +
  '\n' + mascotJs + '\n' +
  html.slice(mascotEnd);

const runtimeIndex = withMascot.indexOf(runtimeMarker);
if (runtimeIndex < 0) {
  throw new Error('Marcador do runtime não encontrado no recurso MCP.');
}
const runtimeJs = readFileSync(new URL('./panel-runtime.js', import.meta.url), 'utf8');
writeFileSync(
  target,
  withMascot.slice(0, runtimeIndex) + runtimeJs + '\n})();\n</script></body></html>\n'
);
