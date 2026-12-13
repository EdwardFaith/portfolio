/* tools/build-sito.mjs — prepara il sito classico una volta sola.
   Prima sito.html conteneva il codice React in JSX e lo traduceva il browser a ogni
   visita con Babel (3 MB da scaricare, poi un paio di secondi di lavoro sul telefono).
   Adesso il codice vive in sito/app.jsx; questo script lo traduce in sito/app.js
   (JavaScript normale, compresso) e sito.html carica quello. Niente Babel.

   Quando si cambia il sito: si modifica sito/app.jsx, poi
       node tools/build-sito.mjs
   (serve esbuild: npm i -g esbuild, oppure NODE_PATH che lo contenga). */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let esbuild;
for (const p of [process.env.ESBUILD, 'esbuild', '/opt/npm-tools/node_modules/esbuild']) {
  if (!p) continue;
  try { esbuild = require(p); break; } catch (e) { /* prova il prossimo */ }
}
if (!esbuild) { console.error('manca esbuild: npm i -g esbuild'); process.exit(1); }
const radice = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = fs.readFileSync(path.join(radice, 'sito/app.jsx'), 'utf8');
const out = await esbuild.transform(src, { loader: 'jsx', jsx: 'transform', minify: true, target: 'es2017', legalComments: 'none' });
fs.writeFileSync(path.join(radice, 'sito/app.js'), '/* generato da tools/build-sito.mjs: non modificare qui, modifica sito/app.jsx */\n' + out.code);
console.log('sito/app.js', (out.code.length / 1024).toFixed(1) + ' KB');
