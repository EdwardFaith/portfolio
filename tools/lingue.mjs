/* =========================================================
   LINGUE — tira fuori dal codice le frasi italiane che si vedono e
   dice quali non sono ancora in lingue/en-*.js (chi traduce: lingua.js).
     node tools/lingue.mjs                 quante ne mancano, gruppo per gruppo
     node tools/lingue.mjs 3d              le frasi che mancano in un gruppo
     node tools/lingue.mjs 3d frasi.txt    le scrive numerate: «12|la frase»
     node tools/lingue.mjs 3d --metti tradotte.txt frasi.txt
                                           aggiunge al dizionario le righe «12|the sentence»
                                           («12|-», o «-|3,7-9»: non si vede, non chiederlo piu')
   Serve acorn: npm i --no-save acorn acorn-walk
   ========================================================= */
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const QUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const req = createRequire(process.env.ACORN || import.meta.url); const acorn = req('acorn');
const GRUPPI = {
  comune: /^(lingua|menu-rosso|preferenze|comandi-touch|orizzontale|intro-codice|coniglio-cornice|schermo-intero|audio-spento|passaggio|peso|storia)\.js$|^index\.html$|^liminal\/(avvio|corridoio|viaggio|bocca|inferno)\.js$|^museo\.html$/,
  '3d': /^radio-kaoss\.html$|^kaoss3d\/(?!tex|opere)/,
  siti: /^sito\.html$|^sito\/[^/]*\.js$|^desktop\/|^lucidus\/|^luce\/|^RadioKaoSs\/|^spiaggia\/(?!_)|^cosmo\/index\.html$|^privacy\.html$|^gioco\.html$|^simbolo\/|^eyes-in-the-sky\//,
  pianeta: /^pianeta\/(?!_)/,
  godkiller: /^godkiller(?!\/tools)/,
  altre: /^audio\/(?!lib\/|visual\/|prova-)|^sandpay\/(app\.js|[^/]*\.html)$|^subconscio\/(?!testi|rabbit)/
};
const files = execSync('git ls-files -z --cached --others --exclude-standard', { cwd: QUI, maxBuffer: 1e8 }).toString().split('\0').filter(f => /\.(m?js|html)$/.test(f) && !/^(cestino|vendor|tools|lingue)\/|vendor\/|\.min\.js|\.bak\.|_old/.test(f));
const leggi = g => { const p = path.join(QUI, 'lingue', `en-${g}.js`); if (!fs.existsSync(p)) return {}; const s = fs.readFileSync(p, 'utf8'); return JSON.parse(s.slice(s.indexOf('({') + 1, s.lastIndexOf('})') + 1)); };
const NO = path.join(QUI, 'tools', 'lingue-no.json'), no = new Set(fs.existsSync(NO) ? JSON.parse(fs.readFileSync(NO, 'utf8')) : []);
const VEDI = /^(nome|label|testo|titolo|title|text|txt|t|sub|dove|dice|frase|nota|hint|descr?|descrizione|scritta|voce|msg|messaggio|cosa|avviso|sotto|sopra|riga|tasto|menuNome|detto|risposta|domanda|come|premio|piede|etichetta|didascalia|scopo|aiuto|innerHTML|textContent|innerText|html|cartello|capo|corpo|sottotitolo|d|n|s|q|a)$/;
const PARLA = /^(fillText|strokeText|avviso|toast|dico|dici|di|grida|segna|say|tr|t|scrivi|cartello|sottotitolo|messaggio|frase|parla|detta|nota|annuncia|racconta|scritta|targa|insegna|testo|dic|appendi|tasti|r|premio)$/;
const IT = /\b(il|lo|la|le|gli|i|un|uno|una|di|del|dello|della|dei|degli|delle|dell|che|non|per|con|sei|è|e|ma|se|si|ti|mi|ci|nel|nella|sul|sulla|al|alla|dal|dalla|da|in|a|qui|dove|come|più|piu|tutto|tutti|ancora|quando|sono|puoi|ogni|poi|già|gia|c'è|solo|senza)\b/i;
const ROBA = /=>|function\b|gl_|\bvec[234]\b|px;|rgba?\(|url\(|^[.#@][\w-]+|^\/|https?:|^[\w-]+\/[\w./-]+$|\.(js|png|webp|jpg|glb|mp3|json|bin|html)\b|^[MLHVCSQTAZ][\d\s.,-]+|^[a-z]+[A-Z]\w*$|^[\w-]+:[\w-]+$|\b(solid|sans-serif|monospace|serif)\b|^\d+px|data-\w+=|^(use strict|module|anonymous|low-power|high-performance|pointer|mousedown|keydown)$|uniform |varying |void main|[{};]\s*$/;
export function frasi(gruppo) {
  const F = new Map(), metti = (s, f, sicura) => { s = s.replace(/\s+/g, ' ').trim(); let n = 0; const M = {}; s = s.replace(/\u0001(\d+)\u0001/g, (_, k) => M[k] ??= `{${n++}}`); const nudo = s.replace(/\{\d\}/g, ' ').trim(); if (n > 9 || !/[a-zà-ù]{2}/i.test(nudo) || /^[\d\s\W]*$/.test(nudo) || nudo.length > 1600) return; if (ROBA.test(nudo) && !(sicura && / /.test(nudo) && !/[{};]|=>|gl_/.test(nudo))) return; if (!sicura && !(/\s/.test(nudo) && IT.test(nudo)) && !/[àèéìòù]/i.test(nudo)) return; if (!sicura && /^[a-z0-9 _-]+$/.test(nudo) && nudo.split(' ').every(w => /-/.test(w))) return; if (!F.has(s)) F.set(s, f); };
  const pezzi = (s, f, sicura) => { if (/<[a-z!/][^>]*>/i.test(s) || /<[a-z]+ [^>]*$/i.test(s)) { for (const m of s.matchAll(/\b(?:title|aria-label|placeholder|alt|data-dice)="([^"]*)"/g)) metti(m[1], f, true); s.replace(/<(style|script)[\s\S]*?<\/\1>/g, '').replace(/&nbsp;/g, ' ').split(/<[^>]*>/).forEach(x => metti(x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&egrave;/g, 'è'), f, true)); } else metti(s, f, sicura); };
  for (const f of files.filter(f => GRUPPI[gruppo].test(f))) {
    const src = fs.readFileSync(path.join(QUI, f), 'utf8'), codici = /js$/.test(f) ? [src] : [...src.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
    if (/html$/.test(f)) pezzi(src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ''), f, true);
    for (const c of codici) { let A = null; for (const sourceType of ['module', 'script']) try { A = acorn.parse(c, { ecmaVersion: 'latest', sourceType, allowReturnOutsideFunction: true }); break; } catch (e) { } if (!A) { if (c.trim() && !/^\s*[{[]/.test(c)) console.error('non si legge', f); continue; } giro(A, null, null, false, f, pezzi); }
  }
  return F;
}
const testo = n => n && (n.type === 'Literal' && typeof n.value === 'string' || n.type === 'TemplateLiteral' || n.type === 'BinaryExpression' && n.operator === '+' && (testo(n.left) || testo(n.right)));
function giro(n, padre, chiave, sicura, f, pezzi) {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'ImportDeclaration' || n.type === 'ImportExpression' || n.type === 'ExportAllDeclaration' || n.type === 'TaggedTemplateExpression') return;
  if (testo(n)) {
    let k = 0, s = ''; const buchi = [], u = x => { if (x.type === 'Literal' && typeof x.value === 'string') s += x.value; else if (x.type === 'TemplateLiteral') x.quasis.forEach((q, i) => { s += q.value.cooked ?? ''; if (i < x.expressions.length) u(x.expressions[i]); }); else if (x.type === 'BinaryExpression' && x.operator === '+' && testo(x)) { u(x.left); u(x.right); } else { s += `\u0001${k++}\u0001`; buchi.push(x); } }; u(n); pezzi(s, f, sicura); buchi.forEach(b => giro(b, n, null, sicura || / /.test(s), f, pezzi)); return;
  }
  for (const c in n) { if (c === 'type' || c === 'start' || c === 'end') continue; const v = n[c]; let si = sicura;
    if (n.type === 'Property') { if (c === 'key') { if (n.computed) giro(v, n, c, false, f, pezzi); continue; } const nk = n.key.name || n.key.value; si = VEDI.test(String(nk)); }
    else if (n.type === 'CallExpression') { if (c === 'arguments') { const nk = n.callee.name || n.callee.property?.name || ''; si = PARLA.test(nk); if (nk === 'createElement' && v.length > 1) { v.slice(1).forEach(x => giro(x, n, c, testo(x) || x.type === 'ConditionalExpression', f, pezzi)); continue; } if (/^(querySelector(All)?|getElementById|addEventListener|removeEventListener|createElement(NS)?|getAttribute|setItem|getItem|removeItem|matchMedia|test|includes|startsWith|endsWith|indexOf|replace|split|join|getContext|getUniformLocation|log|warn|error|dispatchEvent|closest|matches|contains|toggle|setProperty|defineProperty|fetch|require|import|has|hasAttribute)$/.test(nk)) { for (const a of v) if (!testo(a)) giro(a, n, c, false, f, pezzi); continue; } if (nk === 'setAttribute') { if (/^(title|aria-label|placeholder|alt)$/.test(v[0]?.value)) giro(v[1], n, c, true, f, pezzi); continue; } } else si = false; }
    else if (n.type === 'AssignmentExpression') { if (c === 'right') { const nk = n.left.property?.name || n.left.name || ''; si = /^(innerHTML|textContent|innerText|title|placeholder|alt|text|testo|nome|frase|dice)$/.test(nk); if (/^(src|href|className|cssText|font|fillStyle|strokeStyle|type|id|crossOrigin|preload|key|cursor|background|transform|filter|globalCompositeOperation|textAlign|textBaseline)$/.test(nk)) continue; } else continue; }
    else if (n.type === 'VariableDeclarator') { if (c === 'id') continue; si = VEDI.test(n.id.name || '') && (n.id.name || '').length > 1 || /^[A-Z_]{4,}$/.test(n.id.name || ''); }
    else if (n.type === 'BinaryExpression' || n.type === 'SwitchCase') { if (/^[=!]==?$/.test(n.operator || '') || c === 'test') { continue; } }
    else if (n.type === 'MemberExpression') { if (c === 'property' && !n.computed) continue; if (c === 'property') si = false; }
    else if (n.type === 'ConditionalExpression' && c === 'test') si = false;
    else if (/Function/.test(n.type)) si = false;
    if (Array.isArray(v)) v.forEach(x => x && typeof x === 'object' && giro(x, n, c, si, f, pezzi)); else if (v && typeof v === 'object') giro(v, n, c, si, f, pezzi); }
}
const [g, dove, tradotte, elenco] = process.argv.slice(2);
if (dove === '--metti') {
  const N = Object.fromEntries(fs.readFileSync(elenco, 'utf8').split('\n').filter(Boolean).map(r => [r.slice(0, r.indexOf('|')), r.slice(r.indexOf('|') + 1)])), D = leggi(g); let ok = 0, via = 0;
  for (const r of fs.readFileSync(tradotte, 'utf8').split('\n')) { const i = r.indexOf('|'); if (i < 1) continue; if (r[0] === '-') { r.slice(2).split(',').forEach(x => { const [a, b = a] = x.trim().split('-').map(Number); for (let q = a; q <= b; q++) if (N[q]) { no.add(N[q]); via++; } }); continue; } const k = N[r.slice(0, i).trim()], v = r.slice(i + 1).trim(); if (!k) { console.log('numero che non c\'e\'', r.slice(0, 60)); continue; } if (v === '-') { no.add(k); via++; continue; } const a = (k.match(/\{\d\}/g) || []).sort().join(), b = (v.match(/\{\d\}/g) || []).sort().join(); if (a !== b) console.log('pezzi diversi:', k, '→', v); D[k] = v; ok++; }
  fs.mkdirSync(path.join(QUI, 'lingue'), { recursive: true }); fs.writeFileSync(path.join(QUI, 'lingue', `en-${g}.js`), `/* italiano → inglese (${g}). Lo legge lingua.js; si controlla con tools/lingue.mjs */\nProfilo.dizionario(${JSON.stringify(D, null, 0).replace(/(?<!\\)","/g, '",\n"')});\n`); fs.writeFileSync(NO, JSON.stringify([...no].sort(), null, 0).replace(/(?<!\\)","/g, '",\n"') + '\n'); console.log(ok, 'messe,', via, 'scartate, in tutto', Object.keys(D).length);
} else {
  const comune = leggi('comune'); for (const k of g ? [g] : Object.keys(GRUPPI)) { const F = frasi(k), D = leggi(k), m = [...F].filter(([s]) => !(s in D) && !(s in comune) && !no.has(s)); if (!g) { console.log(k.padEnd(10), 'frasi', F.size, ' mancano', m.length, ' parole', m.map(x => x[0]).join(' ').split(' ').length); continue; } let prima = ''; if (dove) fs.writeFileSync(dove, m.map(([s], i) => `${i + 1}|${s}`).join('\n') + '\n'); m.forEach(([s, f], i) => { if (f !== prima) console.log('## ' + (prima = f)); console.log(`${i + 1}|${s}`); }); }
}
