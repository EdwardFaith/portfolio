#!/usr/bin/env node
/* =========================================================
   DIALOGHI E SCRITTI — tutti i testi del sito in un blocco note.

   node tools/scritti.js estrai
     Legge i file del sito (il sito classico, liminal.exe, il museo 2D,
     il sito 3D, il desktop, Radio KaOsS live, i giochi) e mette ogni
     testo (dialoghi, battute dei personaggi, titoli, descrizioni,
     scritte sui muri, bottoni) in
       dialoghi e scritti/TUTTI I TESTI DEL SITO.txt
     ognuno sotto una riga ◆ che dice da dove viene. Accanto salva la
     mappa (_mappa, non toccare.json): dove sta ogni testo nel codice.

   node tools/scritti.js applica
     Confronta il blocco note con la mappa: ogni testo cambiato viene
     riscritto nel suo file, al suo posto (con le virgolette giuste).
     Poi rifà il blocco note, cosi' resta allineato al sito.

   node tools/scritti.js prova
     Come applica, ma non scrive niente: dice solo cosa cambierebbe.
   ========================================================= */
'use strict';
const fs = require('fs'), path = require('path');
const RADICE = path.resolve(__dirname, '..');
const CARTELLA = path.join(RADICE, 'dialoghi e scritti');
const BLOCCO = path.join(CARTELLA, 'TUTTI I TESTI DEL SITO.txt');
const MAPPA = path.join(CARTELLA, '_mappa, non toccare.json');
const SEGNO = '◆';

/* ---------------- quali file, e sotto che titolo ---------------- */
const SEZIONI = [
  ['IL SITO CLASSICO', f => f === 'sito.html'],
  ['LIMINAL.EXE · la prima pagina, il computer', f => f === 'index.html' || f.startsWith('liminal/')],
  ['IL SITO 2D · il museo: le sale, i personaggi, i dialoghi', f => f === 'museo.html' || f === 'gioco.html' || f.startsWith('museo/')],
  ['IL SITO 3D', f => f === 'radio-kaoss.html' || f.startsWith('kaoss3d/') || f.startsWith('stanza/')],
  ['IL SITO DESKTOP · Zona Larga', f => f.startsWith('desktop/')],
  ['RADIO KAOSS LIVE', f => f.startsWith('RadioKaoSs/')],
  ['MEMORIE DEL COSMO', f => f.startsWith('cosmo/')],
  ['IL SUBCONSCIO', f => f.startsWith('subconscio/')],
  ['LE TERRE', f => f.startsWith('terre/')],
  ['LA SPIAGGIA', f => f.startsWith('spiaggia/')],
  ['LA TERZA PORTA', f => f.startsWith('terza-porta/')],
  ['LUCIDUS · il negozio', f => f.startsWith('lucidus/')],
  ['LUCE', f => f.startsWith('luce/')],
  ['GODKILLER', f => f.startsWith('godkiller/')],
  ['GODKILLER · DEICIDA', f => f.startsWith('godkiller-deicida/')],
  ['SANDPAY', f => f.startsWith('sandpay/')],
  ['SIMBOLO', f => f.startsWith('simbolo/')],
  ['EYES IN THE SKY', f => f.startsWith('eyes-in-the-sky/')],
  ['IL PUNTO INTERROGATIVO', f => f.startsWith('punto-interrogativo/')],
  ['LA GALLERIA', f => f.startsWith('galleria/')],
  ['ALTRO', f => true]
];
const SALTA = [/^cestino\//, /^tools\//, /^html5-slug-master\//, /^canvas-platformer-master\//, /^scrittura creativa\//, /^libri\//, /^dialoghi e scritti\//,
  /\.bak\./, /(^|\/)_[^/]*\.(js|html)$/, /^serve\.js$/, /\.min\.js$/, /(^|\/)lib\//];

function fileDelSito() {
  const tutti = [];
  const giro = dir => { for (const e of fs.readdirSync(path.join(RADICE, dir), { withFileTypes: true })) {
    const rel = dir ? dir + '/' + e.name : e.name;
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    if (e.isDirectory()) giro(rel); else if (/\.(js|html)$/.test(e.name) && !SALTA.some(r => r.test(rel))) tutti.push(rel);
  } };
  giro('');
  return tutti;
}

/* ---------------- le stringhe di un sorgente JavaScript ---------------- */
const PAROLE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await']);
function stringheJS(src, da = 0, a = src.length) {
  const out = []; let i = da, prima = '(', parola = '';
  while (i < a) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { const k = src.indexOf('\n', i); i = k < 0 ? a : k; continue; }
    if (c === '/' && d === '*') { const k = src.indexOf('*/', i + 2); i = k < 0 ? a : k + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, espr = false;
      while (j < a) {
        const e = src[j];
        if (e === '\\') { j += 2; continue; }
        if (c === '`' && e === '$' && src[j + 1] === '{') {
          espr = true; let p = 1; j += 2;
          while (j < a && p) { const f = src[j]; if (f === '\\') { j += 2; continue; } if (f === '{') p++; else if (f === '}') p--; else if (f === '"' || f === "'" || f === '`') { const q = f; j++; while (j < a && src[j] !== q) { if (src[j] === '\\') j++; j++; } } j++; }
          continue;
        }
        if (e === c || (e === '\n' && c !== '`')) break;
        j++;
      }
      out.push({ inizio: i, fine: j + 1, q: c, raw: src.slice(i + 1, j), espr });
      i = j + 1; prima = 'x'; parola = ''; continue;
    }
    if (c === '/') {
      if (/[(,=:[!&|?{};+\-*%<>~^]/.test(prima) || PAROLE_REGEX.has(parola)) {   // una regex: si salta
        let j = i + 1, cl = false;
        while (j < a) { const e = src[j]; if (e === '\\') { j += 2; continue; } if (e === '[') cl = true; else if (e === ']') cl = false; else if ((e === '/' && !cl) || e === '\n') break; j++; }
        i = j + 1; while (i < a && /[a-z]/i.test(src[i])) i++; prima = 'x'; parola = ''; continue;
      }
    }
    if (/[A-Za-z_$]/.test(c)) { let j = i; while (j < a && /[\w$]/.test(src[j])) j++; parola = src.slice(i, j); prima = PAROLE_REGEX.has(parola) ? '(' : 'x'; i = j; continue; }
    if (!/\s/.test(c)) { prima = c; parola = ''; }
    i++;
  }
  return out;
}
function decodifica(raw) {
  return raw.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (m, e) => {
    if (e[0] === 'u' && e.length > 1) return String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16));
    if (e[0] === 'x' && e.length === 3) return String.fromCharCode(parseInt(e.slice(1), 16));
    return { n: '\n', t: '\t', r: '', b: '\b', f: '\f', v: '\v', 0: '\0', '\n': '' }[e] ?? e;
  });
}
function codifica(testo, q) {
  let s = testo.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n');
  if (q === '`') return s.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  return s.split(q).join('\\' + q);
}

/* ---------------- e' un testo da leggere, o codice? ---------------- */
const CHIAVI_TESTO = new Set(['it', 'en', 'title', 'titolo', 'name', 'nome', 'line', 'desc', 'sub', 'text', 'testo', 'hello', 'close', 'label', 'role', 'kicker', 'small', 'msg', 'frase', 'battuta', 'say', 'voce', 'annuncia', 'guadagno', 'toast', 'alert', 'prompt', 'placeholder', 'q', 'a', 'domanda', 'risposta', 'nota', 'note', 'caption', 'didascalia', 'benvenuto', 'parla', 'scrivi', 'dici', 'textEn', 'motto', 'concept', 'tagline', 'fai', 'dove', 'cosa']);
const CHIAVI_CODICE = new Set(['allow', 'font', 'cssText', 'style', 'querySelector', 'querySelectorAll', 'getElementById', 'addEventListener', 'removeEventListener', 'setAttribute', 'getAttribute', 'removeAttribute', 'hasAttribute', 'createElement', 'createElementNS', 'test', 'match', 'split', 'indexOf', 'includes', 'startsWith', 'endsWith', 'getContext', 'toggle', 'contains', 'postMessage', 'matchMedia', 'setItem', 'getItem', 'removeItem', 'Function', 'eval', 'require', 'import', 'fetch', 'src', 'href', 'id', 'type', 'kind', 'icon', 'img', 'yt', 'url', 'rel', 'mode', 'fillStyle', 'strokeStyle', 'shadowColor', 'filter', 'transform', 'transition', 'background', 'color', 'cursor', 'display', 'position', 'animation', 'className', 'class', 'key', 'code', 'event', 'func', 'lang', 'tipo', 'stato', 'parte', 'materiale', 'colore', 'textAlign', 'textBaseline', 'globalCompositeOperation', 'lineCap', 'lineJoin', 'responseType', 'method', 'mime', 'contentType', 'charset', 'target', 'role_', 'crossOrigin', 'preload', 'loading', 'decoding', 'sandbox', 'referrerPolicy', 'video', 'audio', 'file', 'cartella', 'apri', 'via', 'open']);
const CODICE = /=>|[{}]|<\/?[a-z][a-z0-9-]*[\s>/]|\bpx\b|rgba?\(|hsla?\(|#[0-9a-fA-F]{3,8}\b|^https?:|^mailto:|^data:|^\.{0,2}\/|\.(js|html|css|png|jpe?g|gif|mp3|mpeg|mp4|webp|svg|txt|json|odt|wav|ogg|ico|glb)(\?|$)|^[\w-]+:[\w-]+;|\bvar\(--|\bcalc\(|\b(translate|rotate|scale|matrix3d|cubic-bezier)\(|^\s*[\w-]+\s*:\s*[^:]+;\s*[\w-]+\s*:/;
function eTesto(t, chiave) {
  const s = t.trim();
  if (s.length < 3 || !/[A-Za-zÀ-ÿ]{2}/.test(s)) return false;
  if (chiave && CHIAVI_CODICE.has(chiave)) return false;
  if (CODICE.test(s)) return false;
  if (/^[\w.$-]+$/.test(s) && !(chiave && CHIAVI_TESTO.has(chiave))) return false;   // una parola sola: e' testo solo sotto una chiave da testo
  if (/^[a-z]+([A-Z][a-z]+)+$/.test(s)) return false;   // un nome di variabile
  if (/^[\w-]+( [\w-]+)*$/.test(s) && /\b(px|em|vh|vw|ms|deg)\b/.test(s)) return false;
  if (/^(bold|italic|normal|\d{3})\b/.test(s) && /\b(serif|sans|mono|Consolas|Inconsolata|Arial)/.test(s)) return false;
  if (/^use strict$|^@|^&\w+;$|\w=[\w-]/.test(s)) return false;
  if (/^[#.][A-Za-z][\w-]*(\s*,\s*[#.][A-Za-z][\w-]*)*$/.test(s) || /^#version\b/.test(s)) return false;   // selettori css, direttive glsl
  if ((!/\s/.test(s) && /\//.test(s)) || /#include|\bgl_\w|\bvec[234]\b|\buniform\b/.test(s)) return false;   // chiavi con la barra, pezzi di shader                                   // direttive, json-ld, entita', attributi
  if (/\b(cursive|monospace|sans-serif|serif)\b/.test(s) && /,/.test(s)) return false;              // le liste di font
  if (/^(sine|square|sawtooth|triangle|lowpass|highpass|bandpass|notch|peaking|lowshelf|highshelf|linear|exponential|source-over|destination-out|lighter|multiply|screen)$/.test(s)) return false;
  { const p = s.split(/\s+/); if (p.length > 1 && p.every(w => /^[a-z0-9:[\]/.%!#_-]+$/.test(w)) && p.filter(w => /[-:[]/.test(w)).length >= p.length / 2) return false; }   // le classi di stile (tailwind)
  return true;
}
function chiaveDi(src, inizio) {
  const prima = src.slice(Math.max(0, inizio - 60), inizio);
  let m = /([A-Za-z_$][\w$-]*)\s*:\s*$/.exec(prima); if (m) return m[1];
  m = /([A-Za-z_$][\w$]*)\s*\(\s*(?:[^()]*,\s*)?$/.exec(prima); if (m) return m[1];
  m = /\.([A-Za-z_$][\w$]*)\s*=\s*$/.exec(prima); if (m) return m[1];
  return '';
}

/* ---------------- un file: le sue voci ---------------- */
function vociDi(rel) {
  const src = fs.readFileSync(path.join(RADICE, rel), 'utf8'), voci = [];
  const rigaDi = i => src.slice(0, i).split('\n').length;
  const daJS = (da, a) => {
    for (const s of stringheJS(src, da, a)) {
      if (s.espr) continue;   // con dentro ${...}: non si tocca da qui
      const t = decodifica(s.raw), k = chiaveDi(src, s.inizio);
      if (!eTesto(t, k)) continue;
      voci.push({ file: rel, inizio: s.inizio, fine: s.fine, q: s.q, orig: src.slice(s.inizio, s.fine), testo: t, chiave: k, riga: rigaDi(s.inizio) });
    }
  };
  const daHTML = (da, a, jsx) => {   // i testi fra un tag e l'altro
    const re = />([^<>]+)</g; re.lastIndex = da; let m;
    while ((m = re.exec(src)) && m.index < a) {
      const raw = m[1], t = raw.replace(/\s+/g, ' ').trim();
      if (!t || !/[A-Za-zÀ-ÿ]{2}/.test(t) || /[{}]/.test(raw) || t.length < 3) continue;
      if (jsx && (/[=&|;()[\]]/.test(raw) || t.split(' ').length < 2)) continue;
      const i0 = m.index + 1 + raw.indexOf(t.split(' ')[0]);
      // il testo cosi' com'e' nel file (con gli a capo e gli spazi suoi)
      const fineT = m.index + 1 + raw.replace(/\s+$/, '').length;
      voci.push({ file: rel, inizio: i0, fine: fineT, q: 'html', orig: src.slice(i0, fineT), testo: src.slice(i0, fineT).replace(/\s+/g, ' '), chiave: 'html', riga: rigaDi(i0) });
    }
    // gli attributi che si leggono: alt, title, placeholder, aria-label, content delle descrizioni
    const ra = /\s(alt|title|placeholder|aria-label|content)="([^"]{3,})"/g; ra.lastIndex = da;
    while ((m = ra.exec(src)) && m.index < a) {
      const t = m[2]; if (!/[A-Za-zÀ-ÿ]{2}/.test(t) || !/ /.test(t) || CODICE.test(t)) continue;
      const i0 = m.index + m[0].indexOf('"') + 1;
      voci.push({ file: rel, inizio: i0, fine: i0 + t.length, q: 'attr', orig: t, testo: t, chiave: m[1], riga: rigaDi(i0) });
    }
  };
  if (rel.endsWith('.js')) daJS(0, src.length);
  else {
    // fuori dagli script: testo html; dentro gli script: le stringhe JS (e, nel JSX, i testi fra i tag)
    const reS = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi; let m, ultimo = 0; const pezzi = [];
    while ((m = reS.exec(src))) { const ini = m.index + m[0].indexOf('>') + 1, fin = ini + m[2].length; pezzi.push([ultimo, m.index, 'html']); pezzi.push([ini, fin, /babel|jsx/.test(m[1]) ? 'jsx' : 'js']); ultimo = m.index + m[0].length; }
    pezzi.push([ultimo, src.length, 'html']);
    for (const [da, a, cosa] of pezzi) {
      if (cosa === 'html') { const st = src.slice(da, a).replace(/<style\b[\s\S]*?<\/style>/gi, x => ' '.repeat(x.length)); const salva = src; daHTMLin(st, da); }
      else { daJS(da, a); if (cosa === 'jsx') daHTML(da, a, true); }
    }
    function daHTMLin(pezzo, base) {   // il pezzo senza <style>: si cercano i testi li', con le posizioni del file vero
      const re = />([^<>]+)</g; let m2;
      while ((m2 = re.exec(pezzo))) {
        const raw = m2[1], t = raw.replace(/\s+/g, ' ').trim();
        if (!t || t.length < 3 || !/[A-Za-zÀ-ÿ]{2}/.test(t) || /^[\s\S]*[{};][\s\S]*$/.test(raw) && /[:;]/.test(raw)) continue;
        const off = raw.search(/\S/), i0 = base + m2.index + 1 + off, fineT = base + m2.index + 1 + raw.replace(/\s+$/, '').length;
        voci.push({ file: rel, inizio: i0, fine: fineT, q: 'html', orig: src.slice(i0, fineT), testo: src.slice(i0, fineT).replace(/\s+/g, ' '), chiave: 'html', riga: rigaDi(i0) });
      }
      const ra = /\s(alt|title|placeholder|aria-label|content)="([^"]{3,})"/g;
      while ((m2 = ra.exec(pezzo))) {
        const t = m2[2]; if (!/[A-Za-zÀ-ÿ]{2}/.test(t) || !/ /.test(t) || CODICE.test(t)) continue;
        const i0 = base + m2.index + m2[0].indexOf('"') + 1;
        voci.push({ file: rel, inizio: i0, fine: i0 + t.length, q: 'attr', orig: t, testo: t, chiave: m2[1], riga: rigaDi(i0) });
      }
    }
  }
  voci.sort((x, y) => x.inizio - y.inizio);
  return voci.filter((v, k) => !k || v.inizio !== voci[k - 1].inizio);
}

/* ---------------- il blocco note ---------------- */
function estrai() {
  const file = fileDelSito(), perSezione = SEZIONI.map(() => []);
  for (const f of file) perSezione[SEZIONI.findIndex(([, ok]) => ok(f))].push(f);
  const mappa = {}, righe = [];
  righe.push('TUTTI I TESTI DEL SITO');
  righe.push('dialoghi, battute, titoli, descrizioni, scritte, bottoni: tutto quello che si legge nel sito.');
  righe.push('');
  righe.push('COME SI USA');
  righe.push('· cambia il testo sotto una riga ' + SEGNO + ' (anche su piu\' righe).');
  righe.push('· NON toccare le righe che cominciano con ' + SEGNO + ': dicono da dove viene il testo.');
  righe.push('· non serve cancellare niente: quello che non cambi resta com\'e\'.');
  righe.push('· quando hai finito, scrivi a Claude: «correggi le scritte del sito».');
  righe.push('  (lui lancia: node tools/scritti.js applica)');
  righe.push('· [it] e [en] sono le due lingue del museo 2D; [html] e\' testo della pagina.');
  righe.push('');
  let n = 0;
  SEZIONI.forEach(([titolo], si) => {
    const fs_ = perSezione[si].sort(); if (!fs_.length) return;
    const voci = fs_.flatMap(vociDi); if (!voci.length) return;
    righe.push('', '', '########################################################################', '#  ' + titolo, '########################################################################');
    let fileOra = '';
    for (const v of voci) {
      if (v.file !== fileOra) { fileOra = v.file; righe.push('', '', '======== ' + v.file + ' ========'); }
      n++; const id = String(n).padStart(5, '0');
      mappa[id] = { file: v.file, inizio: v.inizio, fine: v.fine, q: v.q, orig: v.orig, testo: v.testo };
      righe.push('', `${SEGNO} ${id} · ${v.file} · riga ${v.riga}${v.chiave ? ' · [' + v.chiave + ']' : ''}`);
      righe.push(v.testo);
    }
  });
  fs.mkdirSync(CARTELLA, { recursive: true });
  fs.writeFileSync(BLOCCO, righe.join('\r\n') + '\r\n', 'utf8');
  fs.writeFileSync(MAPPA, JSON.stringify(mappa), 'utf8');
  console.log(`${n} testi da ${file.length} file → ${path.relative(RADICE, BLOCCO)}`);
}

/* ---------------- riportare le correzioni nel sito ---------------- */
function leggiBlocco() {
  const testo = fs.readFileSync(BLOCCO, 'utf8').replace(/\r\n/g, '\n').split('\n'), voci = {};
  let id = null, buf = [];
  // in fondo a una voce possono finire i titoli della sezione o del file dopo: quelli non sono testo
  const titolo = r => /^={8} .* ={8}$/.test(r) || /^#{20,}$/.test(r) || /^#  \S/.test(r);
  const chiudi = () => { if (id) { while (buf.length && (buf[buf.length - 1].trim() === '' || titolo(buf[buf.length - 1]))) buf.pop(); voci[id] = buf.join('\n'); } };
  for (const r of testo) {
    const m = new RegExp('^' + SEGNO + ' (\\d{5}) ·').exec(r);
    if (m) { chiudi(); id = m[1]; buf = []; continue; }
    if (id) buf.push(r);
  }
  chiudi();
  return voci;
}
function applica(scrivi) {
  if (!fs.existsSync(MAPPA) || !fs.existsSync(BLOCCO)) { console.log('manca il blocco note: prima node tools/scritti.js estrai'); return; }
  const mappa = JSON.parse(fs.readFileSync(MAPPA, 'utf8')), nuovi = leggiBlocco(), perFile = {};
  let cambiati = 0, saltati = [];
  for (const id in mappa) {
    const v = mappa[id]; if (!(id in nuovi)) continue;
    const nuovo = nuovi[id];
    if (nuovo === v.testo || nuovo.trim() === v.testo.trim()) continue;
    (perFile[v.file] = perFile[v.file] || []).push({ id, v, nuovo });
  }
  for (const f in perFile) {
    let src = fs.readFileSync(path.join(RADICE, f), 'utf8');
    const lista = perFile[f].sort((a, b) => b.v.inizio - a.v.inizio);   // dal fondo: le posizioni prima restano giuste
    for (const { id, v, nuovo } of lista) {
      let ini = v.inizio;
      if (src.slice(ini, v.fine) !== v.orig) { const k = src.indexOf(v.orig); if (k < 0 || src.indexOf(v.orig, k + 1) >= 0) { saltati.push(`${id} (${f}): il codice e' cambiato da quando e' stato fatto il blocco note`); continue; } ini = k; }
      const fin = ini + v.orig.length;
      let pezzo;
      if (v.q === 'html') pezzo = nuovo.replace(/</g, '&lt;').replace(/\n/g, ' ');
      else if (v.q === 'attr') pezzo = nuovo.replace(/"/g, '&quot;').replace(/\n/g, ' ');
      else pezzo = v.q + codifica(nuovo, v.q) + v.q;
      src = src.slice(0, ini) + pezzo + src.slice(fin);
      cambiati++; console.log(`${scrivi ? 'cambiato' : 'cambierebbe'} ${id} · ${f}\n   prima: ${v.testo.slice(0, 120)}\n   dopo:  ${nuovo.slice(0, 120)}`);
    }
    if (scrivi) fs.writeFileSync(path.join(RADICE, f), src, 'utf8');
  }
  saltati.forEach(s => console.log('SALTATO ' + s));
  console.log(`${cambiati} testi ${scrivi ? 'riscritti nel sito' : 'da riscrivere'}${saltati.length ? `, ${saltati.length} saltati` : ''}.`);
  if (scrivi && cambiati) estrai();
}

const cmd = process.argv[2];
if (cmd === 'estrai') estrai();
else if (cmd === 'applica') applica(true);
else if (cmd === 'prova') applica(false);
else console.log('uso: node tools/scritti.js estrai | applica | prova');
