/* tools/build-sandpay.mjs — prepara Sandpay una volta sola: sandpay/app.jsx -> app.js, e le classi Tailwind in stile.css.
   Serve esbuild e, per lo stile, Tailwind 3 (TAILWIND=percorso/del/cli). */
import fs from 'fs';
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
const require = createRequire(import.meta.url);
let esbuild;
for (const p of [process.env.ESBUILD, 'esbuild', '/opt/npm-tools/node_modules/esbuild']) { if (p) try { esbuild = require(p); break; } catch (e) { /* prova il prossimo */ } }
process.chdir(new URL('../sandpay/', import.meta.url).pathname);
const out = await esbuild.transform(fs.readFileSync('app.jsx', 'utf8'), { loader: 'jsx', jsx: 'transform', minify: true, target: 'es2019' });
fs.writeFileSync('app.js', '/* generato da tools/build-sandpay.mjs: modifica app.jsx */\n' + out.code);
if (process.env.TAILWIND) execFileSync(process.env.TAILWIND, ['--content', './index.html,./app.jsx', '-i', '-', '-o', 'stile.css', '--minify'], { input: '@tailwind base;@tailwind components;@tailwind utilities;' });
