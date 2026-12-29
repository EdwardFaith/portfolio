/* =========================================================
   Fa l'elenco del PACCHETTO del sito 3D (kaoss3d/pacco.json e pacco-v.txt): quello che
   il fattorino fa scaricare in piazza (kaoss3d/pacco.js, memoria.js).
     node tools/pacco.mjs              rifa' l'elenco: DA LANCIARE PRIMA DI PUBBLICARE, se e' cambiato qualcosa nel 3D
     node tools/pacco.mjs --controlla  dice solo se e' vecchio (esce con 1)
   Dentro ci vanno:
     · il codice: si parte da main.js e si seguono gli import (solo quelli con ?v= e le librerie)
     · le texture cotte (kaoss3d/tex/desktop e telefono), solo delle stanze come sono adesso
     · le altre cose (modelli, immagini, le canzoni dei ripetitori, lo spot): tools/pacco-cose.json, l'elenco di quello che le stanze chiedono davvero
   Ogni file: [indirizzo, byte, impronta]. Cambia l'impronta: chi ha gia' il pacchetto riprende solo quel file.
   ========================================================= */
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), leggi = p => readFileSync(join(R, p), 'utf8'), nudo = u => decodeURIComponent(u.split('?')[0]), avvisi = [];
/* il codice */
const html = leggi('radio-kaoss.html'), mappa = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]).imports, norma = u => posix.normalize(u).replace(/^\.\//, '');
const dirotta = {}; for (const k in mappa) if (k.startsWith('./')) dirotta[norma(k)] = norma(mappa[k]);
const JS = new Set(), coda = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => norma(m[1])).filter(u => !/^https?:/.test(u));
const visti = new Set(), spoglia = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
while (coda.length) {
  const u = coda.pop(); if (visti.has(u)) continue; visti.add(u); const f = nudo(u); if (!existsSync(join(R, f))) { avvisi.push('non esiste: ' + u); continue; }
  if (/\?v=/.test(u) || f.startsWith('vendor/')) JS.add(u); if (!/\.m?js$/.test(f)) continue; const s = spoglia(leggi(f));
  for (const m of s.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]|\bfile:\s*['"](\.\/[^'"]+\.js[^'"]*)['"]/g)) { let t = m[1] || m[2]; if (/^https?:|^node:/.test(t)) continue; if (t === 'three') t = norma(mappa.three); else if (t.startsWith('three/addons/')) t = norma(mappa['three/addons/'] + t.slice(13)); else if (t.startsWith('.')) t = posix.join(posix.dirname(f), t); else continue; t = dirotta[nudo(t)] && !/\?/.test(t) ? dirotta[nudo(t)] : t; if (existsSync(join(R, nudo(t)))) coda.push(t); }
}
/* le texture: il manifest tiene anche le stanze cotte vecchie, che nessuno usa piu' */
const VT = Function('return ' + /VERSIONE_TEX = (\{[^}]*\})/.exec(leggi('kaoss3d/main.js'))[1])(), tex = t => { const M = JSON.parse(leggi(`kaoss3d/tex/${t}/manifest.json`)).stanze, O = []; for (const z in M) { const base = z.replace(/v\d+$/, ''), viva = VT[base] ? base + 'v' + VT[base] : base; if (z !== viva) continue; for (const q of M[z]) if (q && q.f) O.push(`kaoss3d/tex/${t}/${q.f}`); } return O; };
const cose = JSON.parse(leggi('tools/pacco-cose.json'));
const voce = u => { const p = join(R, nudo(u)); if (!existsSync(p)) { avvisi.push('non esiste: ' + u); return null; } const b = readFileSync(p); return [u, statSync(p).size, createHash('sha1').update(b).digest('base64url').slice(0, 8)]; }, voci = L => [...new Set(L)].sort().map(voce).filter(Boolean);
/* le canzoni e i video (dodici mega) non servono per giocare: si scaricano dopo, con calma, mentre giri (pacco.js, dopo) */
const PIANO = u => /\.(mp3|mpeg|mp4|webm|ogg|m4a)$/i.test(nudo(u));
const fuori = { comune: voci([...JS, ...cose.comune].filter(u => !PIANO(u))), dopo: voci(cose.comune.filter(PIANO)), desktop: voci([...tex('desktop'), ...cose.desktop]), telefono: voci([...tex('telefono'), ...cose.telefono]) }; const v = createHash('sha1').update(JSON.stringify(fuori)).digest('hex').slice(0, 10), mb = L => (L.reduce((s, f) => s + f[1], 0) / 1048576).toFixed(1);
avvisi.forEach(a => console.warn('! ' + a)); console.log(`codice e comune: ${fuori.comune.length} file, ${mb(fuori.comune)} MB · computer +${fuori.desktop.length}, ${mb(fuori.desktop)} MB · telefono +${fuori.telefono.length}, ${mb(fuori.telefono)} MB · dopo, con calma: ${fuori.dopo.length}, ${mb(fuori.dopo)} MB · ${v}`);
const vecchio = existsSync(join(R, 'kaoss3d/pacco-v.txt')) ? leggi('kaoss3d/pacco-v.txt').trim() : '';
if (process.argv.includes('--controlla')) { console.log(vecchio === v ? 'il pacchetto e\' aggiornato' : 'IL PACCHETTO E\' VECCHIO: node tools/pacco.mjs'); process.exit(vecchio === v ? 0 : 1); }
writeFileSync(join(R, 'kaoss3d/pacco.json'), JSON.stringify({ v, ...fuori })); writeFileSync(join(R, 'kaoss3d/pacco-v.txt'), v + '\n');
