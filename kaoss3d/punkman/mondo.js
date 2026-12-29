/* =========================================================
   PUNKMAN — IL POSTO. Prende la pianta (labirinto.js) e ne fa un
   livello di quel cartone andato a male (ottanta.js): il labirinto sta
   dentro a una bocca. All'orizzonte i denti di sotto, in cielo quelli
   di sopra, in gola il sole, che e' un occhio e piange.
   · ogni livello ha la sua tavolozza (PAL) e il suo muro: mattoni che
     sono molari, piastrelle con dentro bocche e palpebre, macchine che
     masticano, carne incisa, nervi, schegge con le dita nelle crepe;
   · muri, cornici, neon e manifesti sono storti (STORTO) e respirano;
   · sui muri ci sono i manifesti, coi disegni veri del sito
     (kaoss3d/opere), stampati a due inchiostri;
   · fra un muro e l'altro i cavi, con le scarpe appese.
   Niente modelli e niente luci: le pelli le disegna il codice, l'ombra
   e' un colore. I materiali sono sempre gli stessi, da un livello
   all'altro cambiano solo i disegni: la scheda video compila una volta.
   Le versioni di prima: cestino/punkman-mondo-notte.js
   ========================================================= */
import * as T from 'three';
import { dado, DIR } from './labirinto.js?v=3';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, INK, raw, quadro, cel, neon, tempo } from './ottanta.js?v=2';

export const C = 2.5;   // una cella, in metri
const tela = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const muto = o => { o.raycast = () => { }; return o; };
const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const chiaro = (c, k = .4) => mix(c, '#ffffff', k), scuro = (c, k = .4) => mix(c, '#0e0508', k);

/* ================= LA MANO: tutto quello che e' dipinto passa di qui ================= */
const segno = (f, w, c = INK) => { f.strokeStyle = c; f.lineWidth = w; f.lineJoin = f.lineCap = 'round'; };
const tondo = (f, x, y, w, h, q) => { f.beginPath(); f.roundRect(x, y, w, h, q); };
/* i segni di quegli anni: triangoli, cerchi, molle, saette, croci. Ombra dura dietro, contorno davanti */
function confetto(f, r, x, y, q, colori, w) {
  const c = colori[r() * colori.length | 0], t = r() * 7 | 0, forma = () => { f.beginPath(); if (t === 0) for (let i = 0; i < 3; i++) f.lineTo(Math.cos(i * 2.094) * q, Math.sin(i * 2.094) * q); else if (t === 1) f.arc(0, 0, q * .8, 0, 7); else if (t === 2) f.arc(0, 0, q, 0, Math.PI); else if (t === 3) f.rect(-q, -q * .28, q * 2, q * .56); else if (t === 4) { for (let i = 0; i < 12; i++) { const a = [[-.3, -1], [.3, -1], [.3, -.3], [1, -.3], [1, .3], [.3, .3], [.3, 1], [-.3, 1], [-.3, .3], [-1, .3], [-1, -.3], [-.3, -.3]][i]; f.lineTo(a[0] * q, a[1] * q); } } else if (t === 5) for (const [a, b] of [[-.2, -1.1], [.6, -1.1], [.2, -.25], [.75, -.25], [-.35, 1.15], [-.05, .15], [-.6, .15]]) f.lineTo(a * q, b * q); f.closePath(); };
  f.save(); f.translate(x, y); f.rotate(r() * 6.28);
  if (t === 6) { for (const [l, k, o] of [[w * 3.4, INK, 0], [w * 1.8, c, 0]]) { segno(f, l, k); f.beginPath(); for (let i = 0; i <= 24; i++) f.lineTo((i / 24 - .5) * q * 3.2, Math.sin(i / 24 * 18.85) * q * .34 + o); f.stroke(); } }
  else { f.save(); f.translate(w * 1.2, w * 1.2); forma(); f.fillStyle = 'rgba(26,8,51,.45)'; f.fill(); f.restore(); forma(); f.fillStyle = c; f.fill(); segno(f, w); f.stroke(); }
  f.restore();
}
/* un tratto che trema: la stessa linea non e' mai dritta */
const trema = (f, r, p, k = 5, chiudi = true) => { f.beginPath(); const n = p.length; for (let i = 0; i <= (chiudi ? n : n - 1); i++) { const a = p[i % n]; i ? f.lineTo(a[0] + (r() - .5) * k * .3, a[1] + (r() - .5) * k * .3) : f.moveTo(a[0], a[1]); } if (chiudi) f.closePath(); };
/* le linee dell'incisione, dentro a quello che e' gia' ritagliato */
const incidi = (f, x, y, w, h, passo, sp, inc = .5, col = INK) => { segno(f, sp, col); for (let i = -h; i < w + h; i += passo) { f.beginPath(); f.moveTo(x + i, y + h); f.lineTo(x + i + h * inc, y); f.stroke(); } };
/* un dente vero, da libro del dentista: radice in su (v = -1) o in giu' */
function molare(f, r, x, y, w, h, v, osso, w0 = 6) {
  const p = (a, b) => [x + a * w * .5, y + b * h * v]; f.beginPath(); f.moveTo(...p(-.92, 0)); f.bezierCurveTo(...p(-1.12, .55), ...p(-.86, .98), ...p(-.42, .94)); f.quadraticCurveTo(...p(-.05, .80), ...p(.38, .97)); f.bezierCurveTo(...p(.90, 1.0), ...p(1.10, .5), ...p(.90, 0)); f.closePath(); f.fillStyle = osso; f.fill(); f.save(); f.clip();
  f.fillStyle = 'rgba(120,70,20,.28)'; f.fillRect(x - w * .6, y - (v < 0 ? h * .34 : 0), w * 1.2, h * .34); segno(f, w0 * .5, 'rgba(14,5,8,.75)'); for (let i = 0; i < 4; i++) { const k = -.62 + i * .16; f.beginPath(); f.moveTo(...p(k, .05)); f.quadraticCurveTo(...p(k - .06, .3), ...p(k + .03, .34 + r() * .34)); f.stroke(); }
  if (r() < .16) { f.fillStyle = INK; f.beginPath(); f.ellipse(...p(.2 + r() * .3, .62), w * .11, w * .09, 0, 0, 7); f.fill(); } segno(f, w0 * .7, 'rgba(255,255,255,.75)'); f.beginPath(); f.moveTo(...p(.62, .18)); f.lineTo(...p(.70, .52)); f.stroke(); f.restore(); segno(f, w0); f.stroke === f.stroke && (f.beginPath(), f.moveTo(...p(-.92, 0)), f.bezierCurveTo(...p(-1.12, .55), ...p(-.86, .98), ...p(-.42, .94)), f.quadraticCurveTo(...p(-.05, .80), ...p(.38, .97)), f.bezierCurveTo(...p(.90, 1.0), ...p(1.10, .5), ...p(.90, 0)), f.stroke());
}
/* una bocca umana, troppo larga, con troppi denti */
function bocca(f, r, x, y, w, h, labbra, { giro = 0, lingua = true, osso = '#f3e8cc' } = {}) {
  f.save(); f.translate(x, y); f.rotate(giro); const L = w / 2, A = h / 2, fuori = () => { f.beginPath(); f.moveTo(-L, 0); f.bezierCurveTo(-L * .62, -A * 1.05, -L * .26, -A * 1.28, 0, -A * .82); f.bezierCurveTo(L * .26, -A * 1.28, L * .62, -A * 1.05, L, 0); f.bezierCurveTo(L * .60, A * 1.45, -L * .60, A * 1.45, -L, 0); f.closePath(); }, dentro = () => { f.beginPath(); f.moveTo(-L * .84, 0); f.bezierCurveTo(-L * .5, -A * .72, L * .5, -A * .72, L * .84, 0); f.bezierCurveTo(L * .5, A * .98, -L * .5, A * .98, -L * .84, 0); f.closePath(); };
  fuori(); f.fillStyle = labbra; f.fill(); f.save(); f.clip(); incidi(f, -L, A * .35, w, A * 1.2, 11, 3.4, .25); segno(f, 5, 'rgba(255,255,255,.65)'); f.beginPath(); f.moveTo(-L * .34, -A * .92); f.quadraticCurveTo(-L * .2, -A * 1.02, -L * .1, -A * .86); f.stroke(); f.restore(); segno(f, 7); fuori(); f.stroke();
  dentro(); f.fillStyle = '#1a0509'; f.fill(); f.save(); f.clip(); if (lingua) { f.beginPath(); f.ellipse(L * .08, A * .82, L * .52, A * .52, 0, 0, 7); f.fillStyle = '#c4283c'; f.fill(); segno(f, 4); f.stroke(); f.beginPath(); f.moveTo(L * .08, A * .40); f.lineTo(L * .10, A * .9); f.stroke(); }
  const n = Math.max(7, w / 26 | 0); for (let i = 0; i < n; i++) { const X = -L * .86 + (i + .5) * w * .86 / n, q = 1 - Math.pow(X / L, 2); molare(f, r, X, -A * .74 * q - 2, w * .92 / n, A * .62 * (.8 + r() * .3), 1, r() < .12 ? '#c9b27a' : osso, 3.6); molare(f, r, X + 3, A * .98 * q, w * .90 / n, A * .44 * (.8 + r() * .3), -1, osso, 3.6); } f.restore(); segno(f, 5); dentro(); f.stroke(); f.restore();
}
/* un occhio in un muro: la palpebra pesa. apre: 0 chiuso, 1 spalancato. Guarda fisso, sempre dallo stesso lato */
function palpebra(f, r, x, y, q, col, apre, pelle) {
  const su = q * .62 * apre, gi = q * .40 * Math.max(.12, apre), forma = () => { f.beginPath(); f.moveTo(x - q, y); f.quadraticCurveTo(x, y - su * 2, x + q, y); f.quadraticCurveTo(x, y + gi * 2, x - q, y); f.closePath(); };
  f.beginPath(); f.ellipse(x, y - q * .05, q * 1.22, q * .86, 0, 0, 7); f.fillStyle = pelle; f.fill(); f.save(); f.clip(); incidi(f, x - q * 1.3, y - q, q * 2.6, q * 2, 10, 3, .8); f.restore(); segno(f, 4); for (let i = 1; i < 4; i++) { f.beginPath(); f.moveTo(x - q * (1 - i * .06), y - su * .4 - i * q * .13); f.quadraticCurveTo(x, y - su * 2 - i * q * .22, x + q * (1 - i * .06), y - su * .4 - i * q * .13); f.stroke(); f.beginPath(); f.moveTo(x - q * (.8 - i * .1), y + gi * .8 + i * q * .12); f.quadraticCurveTo(x, y + gi * 1.8 + i * q * .16, x + q * (.8 - i * .1), y + gi * .8 + i * q * .12); f.stroke(); }
  forma(); f.fillStyle = '#f6eedb'; f.fill(); f.save(); f.clip(); segno(f, 2.6, '#c4182c'); for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = q * .98; f.beginPath(); f.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7); f.quadraticCurveTo(x + Math.cos(a + .3) * d * .7, y + Math.sin(a + .3) * d * .5, x + Math.cos(a + .1) * d * .5, y + Math.sin(a + .1) * d * .36); f.stroke(); }
  const X = x + q * .22, Y = y - su * .12; f.beginPath(); f.arc(X, Y, q * .37, 0, 7); f.fillStyle = col; f.fill(); segno(f, 5); f.stroke(); segno(f, 2); for (let i = 0; i < 18; i++) { const a = i * .349; f.beginPath(); f.moveTo(X + Math.cos(a) * q * .19, Y + Math.sin(a) * q * .19); f.lineTo(X + Math.cos(a) * q * .34, Y + Math.sin(a) * q * .34); f.stroke(); } f.beginPath(); f.arc(X, Y, q * .16, 0, 7); f.fillStyle = INK; f.fill(); f.beginPath(); f.arc(X - q * .12, Y - q * .12, q * .06, 0, 7); f.fillStyle = '#fff'; f.fill(); f.restore(); segno(f, 7); forma(); f.stroke();
  segno(f, 4.5); for (let i = 0; i < 8; i++) { const u = (i + .5) / 8, X0 = x - q + u * q * 2, Y0 = y - su * 4 * u * (1 - u); f.beginPath(); f.moveTo(X0, Y0); f.quadraticCurveTo(X0 + (u - .5) * q * .3, Y0 - q * .2, X0 + (u - .5) * q * .7, Y0 - q * (.24 + r() * .14)); f.stroke(); }
}
/* le dita che escono da una crepa: x, y la crepa; cinque, lunghe, con le unghie */
function dita(f, r, x, y, q, pelle, verso = 1, quante = 4) {
  for (let i = 0; i < quante; i++) { const X = x + (i - (quante - 1) / 2) * q * .52, l = q * [1.5, 2.0, 2.15, 1.8, 1.2][i % 5] * (.85 + r() * .3), w = q * .22, a = (i - 1.5) * .10; f.save(); f.translate(X, y); f.rotate(a); f.scale(1, verso); f.beginPath(); f.moveTo(-w, 0); f.quadraticCurveTo(-w * 1.25, l * .30, -w * .95, l * .45); f.quadraticCurveTo(-w * 1.2, l * .62, -w * .8, l * .85); f.quadraticCurveTo(0, l * 1.14, w * .8, l * .85); f.quadraticCurveTo(w * 1.2, l * .62, w * .95, l * .45); f.quadraticCurveTo(w * 1.25, l * .30, w, 0); f.closePath(); f.fillStyle = pelle; f.fill(); f.save(); f.clip(); incidi(f, -w * 1.4, 0, w * 1.5, l * 1.1, 8, 2.6, .2); f.restore(); segno(f, 5); f.stroke(); segno(f, 3); for (const k of [.42, .47, .72, .76]) { f.beginPath(); f.moveTo(-w * .7, l * k); f.quadraticCurveTo(0, l * (k + .03), w * .7, l * k); f.stroke(); } f.beginPath(); f.ellipse(0, l * .95, w * .52, l * .085, 0, 0, 7); f.fillStyle = '#e8dcc0'; f.fill(); segno(f, 3.4); f.stroke(); f.restore(); }
}
/* la pelle dei muri: una mattonella = una cella, due metri e mezzo per tre */
function pelleMuro(tipo, r, P, S, scritta) {
  const A = 1.28, c = tela(S), f = c.getContext('2d'), W = 512, H = W * A, osso = '#f1e6c9', rosso = P.nome === 'negativo' || P.nome === 'osso' ? P.m3 : mix(P.m2, '#c01428', .45), pelle = P.m1; f.scale(S / 512, S / H); const giro = (x, q, fn) => { fn(x); if (x < q) fn(x + W); if (x > W - q) fn(x - W); };
  f.fillStyle = P.m1; f.fillRect(0, 0, W, H);
  if (tipo === 'mattoni') {   // i mattoni sono molari, la malta e' gengiva
    f.fillStyle = rosso; f.fillRect(0, 0, W, H); incidi(f, 0, 0, W, H, 13, 3.4, .35, 'rgba(14,5,8,.55)'); const R = 6, a = H / R, n = 4, L = W / n; for (let y = 0; y < R; y++) { segno(f, 5); f.beginPath(); for (let x = 0; x <= n * 2; x++) { const X = x * L / 2 + (y % 2) * L / 2; f.moveTo(X - L / 2, y * a + 8); f.quadraticCurveTo(X - L / 4, y * a + 26, X, y * a + 8); } f.stroke(); for (let x = -1; x <= n; x++) { const k = dado(((x + n) % n) * 91 + y * 17 + 3), X = (x + .5) * L + (y % 2) * L / 2; molare(f, k, X, y * a + 12, L * .90, a * .86, 1, k() < .14 ? '#a98d4e' : k() < .22 ? P.m1 : osso, 7); } } }
  else if (tipo === 'piastrelle') {   // bianco e nero storti; dentro alcune, qualcosa
    const n = 4, L = W / n, R = 5, a = H / R, nod = (x, y) => { const k = dado(((x % n) + n) % n * 31 + y * 71 + 9); return [x * L + (y && y < R ? (k() - .5) * 26 : 0), y * a + (y && y < R ? (k() - .5) * 26 : 0)]; }; for (let y = 0; y < R; y++) for (let x = 0; x < n; x++) { const q = [nod(x, y), nod(x + 1, y), nod(x + 1, y + 1), nod(x, y + 1)], p = (x + y) % 2, cx = (x + .5) * L, cy = (y + .5) * a, k = r(); f.beginPath(); q.forEach(v => f.lineTo(v[0], v[1])); f.closePath(); f.fillStyle = p ? P.m2 : k < .30 ? P.m1 : osso; f.fill(); f.save(); f.clip(); if (p) incidi(f, x * L - 20, y * a - 20, L + 40, a + 40, 14, 3, 1, 'rgba(255,255,255,.16)'); if (!p && k > .62) palpebra(f, r, cx, cy, L * .36, P.n1, .25 + r() * .75, P.m1); else if (p && k < .24) bocca(f, r, cx, cy, L * .88, a * .44, rosso, { giro: (r() - .5) * .7 }); else if (!p && k < .12) { segno(f, 4); let X = cx - L * .4, Y = cy - a * .3; f.beginPath(); f.moveTo(X, Y); for (let i = 0; i < 6; i++) f.lineTo(X += L * .15, Y += (r() - .25) * a * .3); f.stroke(); } f.restore(); segno(f, 8); f.beginPath(); q.forEach(v => f.lineTo(v[0], v[1])); f.closePath(); f.stroke(); } }
  else if (tipo === 'lamiera') {   // la macchina che mastica: un manifesto di propaganda
    f.fillStyle = osso; f.fillRect(0, 0, W, H); f.save(); f.beginPath(); f.moveTo(0, H * .60); f.lineTo(W, H * .30); f.lineTo(W, H); f.lineTo(0, H); f.fillStyle = P.m2; f.fill(); f.clip(); incidi(f, 0, H * .3, W, H * .7, 16, 3, .6, 'rgba(255,255,255,.14)'); f.restore(); f.beginPath(); f.moveTo(0, 60); f.lineTo(W * .72, H * .42); f.lineTo(0, H * .46); f.closePath(); f.fillStyle = P.m3 === osso ? rosso : P.m3; f.fill(); segno(f, 8); f.stroke(); f.fillStyle = rosso; f.beginPath(); f.moveTo(W, 34); f.lineTo(W * .30, 90); f.lineTo(W, 170); f.fill(); f.stroke();
    f.beginPath(); f.arc(W * .64, H * .60, 112, 0, 7); f.fillStyle = INK; f.fill(); for (let i = 0; i < 16; i++) { const g = i * .3927; f.save(); f.translate(W * .64 + Math.cos(g) * 112, H * .60 + Math.sin(g) * 112); f.rotate(g); f.fillStyle = P.m1; f.fillRect(-14, -13, 30, 26); segno(f, 5); f.strokeRect(-14, -13, 30, 26); f.restore(); } f.beginPath(); f.arc(W * .64, H * .60, 96, 0, 7); f.fillStyle = P.m1; f.fill(); segno(f, 8); f.stroke(); bocca(f, r, W * .64, H * .60, 168, 104, rosso); palpebra(f, r, W * .22, H * .29, 46, P.n1, .8, P.m1); for (let i = 0; i < 5; i++) { segno(f, 11); f.beginPath(); f.moveTo(26, H * .70 + i * 26); f.lineTo(150 - i * 14, H * .66 + i * 26); f.stroke(); } f.save(); f.translate(W * .52, H * .19); f.rotate(-.30); f.font = '900 64px Impact,"Arial Narrow",sans-serif'; f.textAlign = 'center'; f.fillStyle = INK; f.fillText('N° 86', 0, 0); f.restore(); }
  else if (tipo === 'carne') {   // la carne incisa: le linee girano intorno alle cose come l'acqua
    f.fillStyle = mix(P.m1, '#d8504a', .25); f.fillRect(0, 0, W, H); const C0 = [[W * .30, H * .36, 92], [W * .78, H * .66, 80], [W * .70, H * .20, 40]], campo = (x, y) => { let v = y * .070 + Math.sin(x / W * 6.283 * 2) * .55; for (const [a, b, q] of C0) for (const o of [-W, 0, W]) { const d = Math.hypot(x - a - o, (y - b) * 1.25); v += 5.2 * Math.exp(-d * d / (q * q * 2.4)); } return v; }, im = f.getImageData(0, 0, S, S), k = W / S, Z = 6, gr = Math.ceil(S / Z) + 2, G0 = new Float32Array(gr * gr), campoV = (x, y) => { const a = x / Z, b = y / Z, i = a | 0, j = b | 0, u = a - i, w = b - j, q = j * gr + i; return (G0[q] * (1 - u) + G0[q + 1] * u) * (1 - w) + (G0[q + gr] * (1 - u) + G0[q + gr + 1] * u) * w; }; /* il campo e' liscio: si calcola un punto ogni sei, e in mezzo si tira dritto (era mezzo secondo fermo) */ for (let j = 0; j < gr; j++) for (let i = 0; i < gr; i++) G0[j * gr + i] = campo(i * Z * k, j * Z * H / S); const scuri = p => { const n = parseInt(p.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, a0 = scuri(mix(P.m1, '#d8504a', .25)), a1 = scuri(rosso), a2 = scuri(INK); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = campoV(x, y), fr = v - Math.floor(v), b = Math.floor(v) % 3 === 0 ? a1 : a0, l = .16 + .20 * (y / S) + .08 * Math.sin(v * 2.1), q = fr < l ? a2 : b, i = (y * S + x) * 4; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; } f.putImageData(im, 0, 0);
    bocca(f, r, C0[0][0], C0[0][1], 190, 120, rosso, { giro: 1.35 }); palpebra(f, r, C0[1][0], C0[1][1], 62, P.n1, .6, mix(P.m1, '#d8504a', .25)); segno(f, 9); const X = W * .14; f.beginPath(); f.moveTo(X, H * .60); f.lineTo(X + 16, H * .94); f.stroke(); segno(f, 6); for (let i = 0; i < 7; i++) { f.beginPath(); f.moveTo(X - 20 + i * 2, H * (.62 + i * .048)); f.lineTo(X + 24 + i * 2, H * (.632 + i * .048)); f.stroke(); } }
  else if (tipo === 'circuiti') {   // i nervi: una mano che cresce, e in ogni nodo un dente
    f.fillStyle = P.m2; f.fillRect(0, 0, W, H); incidi(f, 0, 0, W, H, 18, 2.4, -.7, 'rgba(255,255,255,.10)'); const ramo = (x, y, a, l, w, n) => { if (n < 0 || l < 14) return; const b = a + (r() - .5) * .9, X = x + Math.cos(b) * l, Y = y + Math.sin(b) * l; for (const o of [-W, 0, W]) for (const [k, c0] of [[w + 9, INK], [w, n % 2 ? P.m1 : rosso]]) { segno(f, k, c0); f.beginPath(); f.moveTo(x + o, y); f.quadraticCurveTo(x + o + Math.cos(a) * l * .6, y + Math.sin(a) * l * .6, X + o, Y); f.stroke(); } if (n === 0) giro(X, 30, q => { f.beginPath(); f.arc(q, Y, 15, 0, 7); f.fillStyle = osso; f.fill(); segno(f, 5); f.stroke(); f.beginPath(); f.arc(q + 3, Y - 2, 6, 0, 7); f.fillStyle = INK; f.fill(); }); ramo(X, Y, b - .5 - r() * .3, l * .76, w * .72, n - 1); ramo(X, Y, b + .5 + r() * .3, l * .76, w * .72, n - 1); };
    ramo(W * .28, H + 10, -1.4, 150, 40, 4); ramo(W * .82, -10, 1.7, 120, 30, 4); f.save(); f.translate(W * .60, H * .52); f.rotate(-.08); f.beginPath(); f.roundRect(-104, -66, 208, 132, 10); f.fillStyle = P.m1; f.fill(); f.save(); f.clip(); incidi(f, -104, 0, 208, 70, 12, 3, .4); f.restore(); segno(f, 9); f.stroke(); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) molare(f, r, -84 + i * 34, q * 66, 26, 34, q, osso, 4); f.font = '900 62px Impact,"Arial Narrow",sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; segno(f, 13); f.strokeText('ED-86', 0, 4); f.fillStyle = osso; f.fillText('ED-86', 0, 4); f.restore(); }
  else {   // il cemento: luce e ombra dipinte a schegge, e nelle crepe le dita
    const v = []; for (let y = 0; y <= 4; y++) for (let x = 0; x <= 3; x++) { const k = dado((x % 3) * 37 + y * 53 + 1 + (P.nome.length * 7)); v.push([x * W / 3 + (x % 3 ? (k() - .5) * 110 : 0), y * H / 4 + (y % 4 ? (k() - .5) * 90 : 0)]); } const tinte = [P.m1, osso, P.m2, INK, mix(P.m1, P.m2, .5), rosso]; for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { const q = [v[y * 4 + x], v[y * 4 + x + 1], v[(y + 1) * 4 + x + 1], v[(y + 1) * 4 + x]], d = r() < .5; for (const t of d ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const col = tinte[r() * tinte.length | 0]; f.beginPath(); t.forEach(i => f.lineTo(q[i][0], q[i][1])); f.closePath(); f.fillStyle = col; f.fill(); if (r() < .55) { f.save(); f.clip(); incidi(f, 0, q[0][1] - 60, W, H / 2, 12 + r() * 8, 3, (r() - .5) * 2, col === INK || col === P.m2 ? 'rgba(255,255,255,.30)' : INK); f.restore(); } segno(f, 6); f.stroke(); } }
    const cr = (x, y, l, n, v0) => { f.beginPath(); const su = [], gi = []; for (let i = 0; i <= 8; i++) { const u = i / 8, X = x - l / 2 + u * l, q = Math.sin(u * 3.14) * 24; su.push([X, y - q * (.5 + r() * .5)]); gi.unshift([X, y + q * (.5 + r() * .5)]); } trema(f, r, [...su, ...gi], 2); f.fillStyle = INK; f.fill(); dita(f, r, x, y + (v0 > 0 ? 4 : -4), l / 5.6, pelle, v0, n); }; cr(W * .34, H * .30, 210, 5, 1); cr(W * .72, H * .74, 170, 4, -1); }
  if (scritta) { const t = SCRITTE[r() * SCRITTE.length | 0], L = [...t]; f.save(); f.translate(W / 2, H * .45); f.rotate((r() - .5) * .30); f.textAlign = 'center'; f.textBaseline = 'middle'; let q = 210; const lar = () => { f.font = `900 ${q}px Impact,"Arial Narrow",sans-serif`; return f.measureText(t).width; }; while (lar() > W * .84 && q > 60) q *= .94; let x = -f.measureText(t).width / 2; L.forEach((l, i) => { const w = f.measureText(l).width; f.save(); f.translate(x + w / 2, (r() - .5) * q * .16); f.rotate((r() - .5) * .26); f.scale(1, .9 + r() * .5); segno(f, 34); f.strokeText(l, 0, 0); f.fillStyle = i % 3 === 1 ? rosso : osso; f.fillText(l, 0, 0); f.restore(); x += w; }); f.restore(); for (let i = 0; i < 7; i++) { const X = W * (.14 + r() * .72), y0 = H * (.50 + r() * .06), l = 40 + r() * 150; segno(f, 7 + r() * 6); f.beginPath(); f.moveTo(X, y0); f.lineTo(X + (r() - .5) * 4, y0 + l); f.stroke(); } }
  /* lo zoccolo e la fascia: neri, con l'orlo a denti */
  f.fillStyle = INK; f.fillRect(0, H - 40, W, 40); f.beginPath(); f.moveTo(0, H - 38); for (let i = 0; i < 16; i++) { f.lineTo((i + .5) * 32, H - 38 - (12 + dado(i * 7 + 2)() * 34)); f.lineTo((i + 1) * 32, H - 38); } f.fill(); f.fillRect(0, 0, W, 18);
  return c;
}
const SCRITTE = ['MASTICA', 'NON MORTO', 'MORDI', 'NO!', 'CIAO ED', 'INGOIA', '1986', 'KAOSS', 'NON DORMIRE', 'È TARDI', 'RIDI', 'APRI'];
export function stella4(f, x, y, q, c) { f.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? q * .22 : q; f.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } f.closePath(); f.fillStyle = c; f.fill(); }
function pelleTerra(tipo, r, P, S) {
  const c = tela(S), f = c.getContext('2d'); f.scale(S / 512, S / 512); f.fillStyle = P.t2; f.fillRect(0, 0, 512, 512);
  if (tipo === 'scacchi') for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { f.fillStyle = (x + y) % 2 ? P.t1 : P.t2; f.fillRect(x * 256, y * 256, 256, 256); f.save(); f.beginPath(); f.rect(x * 256, y * 256, 256, 256); f.clip(); incidi(f, x * 256, y * 256, 256, 256, 26, 3, (x + y) % 2 ? .4 : -.4, (x + y) % 2 ? 'rgba(14,5,8,.30)' : 'rgba(255,255,255,.10)'); f.restore(); segno(f, 6); f.strokeRect(x * 256, y * 256, 256, 256); }
  else if (tipo === 'grata') { for (let i = 0; i <= 4; i++) for (const [l, k] of [[30, INK], [12, P.m1], [4, P.t1]]) { segno(f, l, k); f.beginPath(); f.moveTo(i * 128, 0); f.lineTo(i * 128, 512); f.moveTo(0, i * 128); f.lineTo(512, i * 128); f.stroke(); } for (let i = 0; i < 3; i++) dita(f, r, 64 + (r() * 3 | 0) * 128, 64 + (i * 128 + 20) % 380, 19, P.m1, r() < .5 ? 1 : -1, 4); }
  else if (tipo === 'denti') { f.fillStyle = mix(P.m2, '#c01428', .5); f.fillRect(0, 0, 512, 512); incidi(f, 0, 0, 512, 512, 15, 3, .5, 'rgba(14,5,8,.5)'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 128 + 64, Y = y * 128 + 64, k = dado(x * 7 + y * 31); tondo(f, X - 52, Y - 50, 104, 100, 34); f.fillStyle = k() < .16 ? '#a98d4e' : P.t1; f.fill(); segno(f, 7); f.stroke(); segno(f, 5, 'rgba(14,5,8,.8)'); f.beginPath(); f.moveTo(X - 26, Y - 20); f.quadraticCurveTo(X, Y + 6, X + 26, Y - 22); f.moveTo(X, Y); f.lineTo(X + 4, Y + 28); f.moveTo(X - 28, Y + 20); f.quadraticCurveTo(X, Y - 2, X + 28, Y + 22); f.stroke(); } }
  else { incidi(f, 0, 0, 512, 512, 32, 5, 1, 'rgba(255,255,255,.07)'); for (let i = 0; i < 9; i++) { const x = 60 + (i % 3) * 170 + r() * 50, y = 60 + (i / 3 | 0) * 170 + r() * 50, k = r(); if (k < .4) { segno(f, 5, P.t1); let X = x - 40, Y = y; f.beginPath(); f.moveTo(X, Y); for (let j = 0; j < 5; j++) f.lineTo(X += 18, Y += (r() - .5) * 44); f.stroke(); } else if (k < .7) molare(f, r, x, y, 34, 40, 1, P.t1, 4); else { f.beginPath(); f.ellipse(x, y, 40 + r() * 30, 18 + r() * 16, r() * 3, 0, 7); f.fillStyle = INK; f.fill(); } } }
  return c;
}

/* I MANIFESTI: otto, su una tela sola. I disegni sono quelli del sito, le carte sono quelle dei poster in camera; finche' non arrivano c'e' solo la carta */
const OPERE = ['3', '9', '13', '10', '5', '11', '14', '12'], PAROLE = ['MORDI', 'KAOSS', 'NON DORMIRE', 'CHI TI GUARDA?', 'DENTI DA LATTE', 'NO FUTURO', 'SVEGLIA ED', 'ANCHE I CONIGLI'];
function manifesti(poi) {
  const w = 256, h = 352, c = tela(w * 4, h * 2), f = c.getContext('2d');
  function uno(i, im) {
    const r = dado(77 + i * 131), x0 = i % 4 * w, y0 = (i >> 2) * h, carta = ['#efe4c8', '#c4182c', '#d8cfb4', '#d8b32a', '#efe4c8', '#8f9a86', '#c4182c', '#e6dabc'][i], ink = INK; f.save(); f.beginPath(); f.rect(x0, y0, w, h); f.clip(); f.clearRect(x0, y0, w, h); f.translate(x0, y0); f.fillStyle = carta; f.fillRect(6, 6, w - 12, h - 12); f.fillStyle = '#060404'; f.fillRect(16, 16, w - 32, 236);
    if (im) { const A = (w - 32) / 236, a = im.width / im.height; let sw = im.width, sh = im.height; if (a > A) sw = sh * A; else sh = sw / A; f.drawImage(im, (im.width - sw) * .5, (im.height - sh) * .28, sw, sh, 16, 16, w - 32, 236); }
    f.fillStyle = ink; f.textAlign = 'center'; f.textBaseline = 'alphabetic'; let d = 74; do f.font = `900 ${d -= 2}px Impact,"Arial Narrow",sans-serif`; while (f.measureText(PAROLE[i]).width > w - 30 && d > 16); f.fillText(PAROLE[i], w / 2, 300 + d * .12); f.fillRect(16, 322, w - 32, 4);
    f.strokeStyle = INK; f.lineWidth = 9; f.strokeRect(7, 7, w - 14, h - 14); f.lineWidth = 6; f.strokeRect(16, 16, w - 32, 236); f.fillStyle = 'rgba(255,255,255,.22)'; f.beginPath(); f.moveTo(16, 150); f.lineTo(150, 16); f.lineTo(196, 16); f.lineTo(16, 196); f.fill(); f.restore(); return;
  }
  OPERE.forEach((_, i) => uno(i)); Promise.all(OPERE.map(async (o, i) => { try { const im = new Image(); im.src = new URL(`../opere/telefono/${o}.webp`, import.meta.url).href; await im.decode(); uno(i, im); } catch (e) { } })).then(poi); return c;
}

/* un occhio malato: serve ai nemici, alle palle grandi e ai bocconi */
export function occhioTela(col, S = 256, { spento = false } = {}) {
  const c = tela(S * 2, S), f = c.getContext('2d'), r = dado(7 + S), X = S * .5, Y = S * .455, R = S * (spento ? .11 : .165); f.fillStyle = spento ? '#b4cdf4' : '#f3ead4'; f.fillRect(0, 0, S * 2, S);   // l'iride guarda +z (u = 0,25 sulla sfera)
  { const g = f.createLinearGradient(0, 0, 0, S); g.addColorStop(0, spento ? 'rgba(20,30,110,.45)' : 'rgba(150,20,40,.42)'); g.addColorStop(.30, 'rgba(150,20,40,0)'); g.addColorStop(.62, 'rgba(150,20,40,0)'); g.addColorStop(1, spento ? 'rgba(20,30,110,.55)' : 'rgba(120,10,30,.62)'); f.fillStyle = g; f.fillRect(0, 0, S * 2, S); }
  const vena = (x, y, a, l, w) => { if (l < S * .02) return; const b = a + (r() - .5) * .9, x1 = x + Math.cos(b) * l, y1 = y + Math.sin(b) * l * .8; segno(f, w, spento ? '#33489e' : '#b81428'); f.beginPath(); f.moveTo(x, y); f.quadraticCurveTo(x + Math.cos(a) * l * .6, y + Math.sin(a) * l * .5, x1, y1); f.stroke(); vena(x1, y1, b + .4, l * .62, w * .7); vena(x1, y1, b - .5, l * .62, w * .7); };
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + r() * .2, d = S * (.60 + r() * .25); vena(X + Math.cos(a) * d, Y + Math.sin(a) * d * .8, a + Math.PI, S * .13, S * .014); }
  f.beginPath(); f.arc(X, Y, R, 0, 7); f.fillStyle = col; f.fill(); segno(f, S * .007); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, q = R * (.50 + r() * .16); f.beginPath(); f.moveTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); f.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); f.stroke(); } segno(f, S * .032); f.beginPath(); f.arc(X, Y, R, 0, 7); f.stroke();
  f.fillStyle = INK; f.beginPath(); f.arc(X, Y, R * (spento ? .30 : .46), 0, 7); f.fill(); f.fillStyle = '#fff'; f.beginPath(); f.arc(X - R * .36, Y - R * .40, R * .20, 0, 7); f.fill();
  return c;
}

export function creaMondo(hi) {
  const g = new T.Group(), S = hi ? 768 : 384, uT = { value: 0 }, uFame = { value: 0 }, v3 = () => ({ value: new T.Vector3() }), bianca = () => quadro(tela(4));
  const strisce = (() => { const c = tela(64, 128), f = c.getContext('2d'); f.fillStyle = '#fff'; f.fillRect(0, 0, 64, 128); f.fillStyle = '#7a7a7a'; for (let i = -2; i < 4; i++) { f.beginPath(); f.moveTo(0, i * 64 + 32); f.lineTo(64, i * 64); f.lineTo(64, i * 64 + 32); f.lineTo(0, i * 64 + 64); f.fill(); } const t = quadro(c); t.repeat.set(2, 6); return t; })();
  const M = {
    muro: cel({ numero: .20, mappa: bianca(), ombra: '#8a6a86', def: { MURO: '', STORTO: '' } }), scritto: cel({ numero: .20, mappa: bianca(), ombra: '#8a6a86', def: { MURO: '', STORTO: '' } }),
    terra: cel({ numero: .30, mappa: bianca(), ombra: '#4a3a5a', def: { TERRA: '' }, altri: { uL: { value: bianca() }, uN: { value: 40 }, uShin: v3() } }),
    neon: neon(.03), neon2: neon(.045), palo: cel({ numero: .50, mappa: strisce, luce: 1, def: { STORTO: '' }, ombra: '#7a5a72' }), punta: cel({ numero: .53, def: { STORTO: '' }, ombra: '#9a5a62' }), cimasa: cel({ numero: .56, def: { STORTO: '' }, ombra: '#4a3a4a' }), buio: cel({ colore: '#1c0c14', numero: .59, def: { STORTO: '' } }), carta: null, lampada: cel({ colore: '#fff0c0', numero: .06, def: { PIATTO: '', STORTO: '' } }), portale: null
  };
  { const t = quadro(manifesti(() => { t.needsUpdate = true; }), false); M.carta = cel({ numero: .40, mappa: t, def: { MURO: '', STORTO: '' }, ombra: '#a08a94' }); }
  /* i denti: una corona con quattro punte e due radici; girano piano, tutti insieme, nel vertex shader */
  const dG = (() => { const p = new T.SphereGeometry(1, hi ? 14 : 11, hi ? 10 : 8), a = p.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const q = Math.pow(Math.max(Math.abs(x), Math.abs(z), .001) / Math.max(Math.hypot(x, z), .001), .8); x /= q; z /= q; if (y > .2) y = .55 + .16 * Math.cos(x * 4.2) * -1 * Math.cos(z * 4.2) * -1 - .12 * (x * x + z * z) + (Math.abs(x) + Math.abs(z)) * .10; if (y < -.1) { const lato = x >= 0 ? 1 : -1, k = Math.min(1, (-y - .1) / .9); y = -.1 - k * 1.25; x = x * (1 - k * .55) + lato * k * .34; z *= 1 - k * .62; } a.setXYZ(i, x * .105, y * .115, z * .095); } p.computeVertexNormals(); return p; })();
  const mostri = Array.from({ length: 7 }, () => new T.Vector2(999, 999));   // dove sono i mostri: lo scrive gioco3.js
  const dM = cel({ colore: '#fffdf2', ombra: '#c98a76', numero: .36, def: { DENTI: '' }, altri: { uT, uMo: { value: mostri } } });
  /* il cielo: tre colori sfumati con l'aerografo, i raggi che girano, le nuvole a due toni, i monti a griglia, la citta' */
  const cU = { uT, uFame, uA: v3(), uB: v3(), uCc: v3(), uN: v3(), uV: v3() }, cielo = muto(new T.Mesh(new T.SphereGeometry(170, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...cU, uS: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float uT,uFame,uS;uniform vec3 uA,uB,uCc,uN,uV;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float riga(float x,float k){float w=fwidth(x)*1.1;w=min(w,.5);return 1.-smoothstep(k-w,k+w,abs(fract(x)-.5)*2.);}
    /* una fila di denti: x lungo la gengiva, torna quanto e' lungo il dente li' (0 fra uno e l'altro) */
    float dente(float x,float s){float i=floor(x),f=fract(x)-.5;float l=.62+.38*h(vec2(i,s));return l*(1.-pow(abs(f)*2.02,3.2))*step(abs(f),.495);}
    void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z*uS);vec3 ink=vec3(.055,.02,.03),osso=vec3(.95,.90,.78);
      /* la gola: bande che girano intorno al sole, come nel quadro dell'urlo, incise */
      vec2 s=vec2(a,(y-.38)*1.25);float l=length(s),an=atan(s.y,s.x);float o=l*7.2+.55*sin(an*3.+uT*.10+l*4.)+.35*sin(an*7.-uT*.07)+.5*n(s*3.+uT*.03);float b=floor(o),fr=fract(o);float tn=clamp(l*.95-.08+.16*(h(vec2(b,4.))-.5),0.,1.);
      vec3 c=mix(uCc,uB,smoothstep(.10,.42,tn));c=mix(c,uA,smoothstep(.42,.86,tn));c=mix(c,mix(vec3(1.,.12,.10),vec3(1.,.62,.16),smoothstep(.5,.0,l)),uFame*.55);c*=mix(1.,.80,step(.5,fract(b*.5)));
      c=mix(c,ink,riga(o,.06+.20*tn));c=mix(c,ink,riga(an*24.+b*.37+l*2.,clamp(tn*1.15-.16,0.,.80))*.92);
      /* i denti di sopra: pendono dalla gengiva, lassu' */
      {float x=a*4.2+.3,g=.80+.02*sin(a*9.),k=y-(g-.27*dente(x,1.));vec3 os=mix(osso,uCc,.10)*mix(1.,.62,smoothstep(.10,.24,y-g+.24));os=mix(os,ink,riga(fract(x)*7.,.12+.5*smoothstep(g-.12,g,y))*.8);if(y>g){c=mix(uV,vec3(.62,.08,.14),.55);c=mix(c,ink,riga(y*26.+.7*sin(a*12.),.34));}else if(k>0.)c=os;c=mix(c,ink,step(abs(k),.010)*step(y,g+.01));c=mix(c,ink,step(abs(y-g),.012));}
      /* le case dell'orizzonte: storte, con le finestre storte, qualcuna accesa */
      {float x=a*7.,i=floor(x),f=fract(x),p0=.10+.16*h(vec2(i,2.)),pe=(h(vec2(i,5.))-.5)*.16,al=p0+pe*(f-.5)+.05*(1.-abs(f-.5)*2.)*step(.4,h(vec2(i,8.)));if(y<al){vec2 w=vec2((f+(y-.05)*(h(vec2(i,6.))-.5)*2.)*4.,y*42.);float ac=step(.66,h(floor(w)+i*7.))*step(.28,fract(w.x))*step(fract(w.x),.80)*step(.30,fract(w.y+fract(w.x)*.3));c=mix(ink*1.6+uV*.10,mix(uN,vec3(1.,.86,.5),.4),ac);c=mix(c,uV*1.2,riga(a*60.+y*30.,.10)*.35*(1.-ac));}}
      /* i denti di sotto: davanti alle case, enormi */
      {float x=a*5.1,k=.015+.135*dente(x,3.);if(y<k){vec3 os=osso*mix(.55,1.,smoothstep(.0,.10,y));os=mix(os,ink,riga(fract(x)*8.,.55-.5*smoothstep(.0,.11,y))*.85);c=mix(os,ink,step(k-y,.007));}}
      c=mix(c,ink,step(y,-.004));gl_FragColor=vec4(c,0.);}` }))); cielo.renderOrder = -5; cielo.frustumCulled = false; g.add(cielo);
  /* IL SOLE CHE TI GUARDA: a fasce, come in tutte le sigle; al centro l'occhio, con le ciglia. Quando mordi tu si spalanca e diventa rosso */
  const oU = { uT, uP: { value: new T.Vector2() }, uC: v3(), uS1: v3(), uS2: v3(), uFame, uApre: { value: 1 } }, occhio = muto(new T.Mesh(new T.PlaneGeometry(78, 78), new T.ShaderMaterial({
    depthWrite: false, fog: false, uniforms: oU, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float uT,uFame,uApre;uniform vec2 uP;uniform vec3 uC,uS1,uS2;
    float hh(float x){return fract(sin(x*91.7)*4375.5);}float riga(float x,float k){float w=fwidth(x)*1.1;return 1.-smoothstep(k-w,k+w,abs(fract(x)-.5)*2.);}
    void main(){vec3 ink=vec3(.055,.02,.03);float an=atan(u.y,u.x),l=length(u),R=.80+.045*sin(an*5.+uT*.3)+.10*step(.5,fract(an*3.501+.2))*pow(abs(sin(an*11.)),3.);vec3 c=mix(uS2,uS1,smoothstep(-.5,.75,u.y));c=mix(c,vec3(1.,.16,.10),uFame*.6);c=mix(c,ink,riga(l*13.+.5*sin(an*4.),smoothstep(.40,.92,l-u.y*.24)*.62));
      /* l'occhio */
      vec2 e=(u-vec2(0.,.13))*vec2(1.,1.);float w=1.-pow(min(1.,abs(e.x)/.68),2.),ap=uApre*(.40+.12*uFame),su=w*ap,gi=-w*ap*.72,den=step(e.y,su)*step(gi,e.y)*step(abs(e.x),.68);
      float bo=max(step(abs(e.y-su),.034)*step(gi-.03,e.y),step(abs(e.y-gi),.026))*step(abs(e.x),.70);float pl=0.;for(int i=1;i<4;i++){float k=float(i);pl=max(pl,step(abs(e.y-(w*(ap+k*.085)+.02*k)),.010)*step(abs(e.x),.62-.04*k));pl=max(pl,step(abs(e.y+w*(ap*.72+k*.075)+.02*k),.009)*step(abs(e.x),.55-.05*k));}
      vec2 q=e-uP*vec2(.30,.12);float r=length(q),aq=atan(q.y,q.x);vec3 o=mix(vec3(.97,.93,.84),vec3(.62,.50,.52),step(su-.10,e.y));{float ve=riga(atan(e.y,e.x)*5.5+.6*sin(length(e)*19.),.09)*smoothstep(.24,.62,length(e));o=mix(o,vec3(.78,.08,.14),ve);}
      o=mix(o,mix(uC,ink,riga(aq*9.,.30)*.9),step(r,.245));o=mix(o,ink,step(abs(r-.245),.020));o=mix(o,ink,step(r,mix(.130,.055,uFame)));o=mix(o,vec3(1.),step(length(q-vec2(-.09,.09)),.045));
      float ci=0.;for(int i=0;i<9;i++){float x=(float(i)-4.)*.145,y0=(1.-pow(abs(x)/.68,2.))*ap;vec2 p=e-vec2(x,y0),dd=normalize(vec2(x*1.5,.55));float t=clamp(dot(p,dd)/.24,0.,1.);ci=max(ci,step(length(p-dd*t*.24),.022*(1.-t)+.004));}
      /* piange: l'inchiostro cola giu' dalla palpebra */
      float la=0.;{float x=e.x*11.,i=floor(x),f=abs(fract(x)-.5),fine=-(.42+.62*hh(i+3.))-.05*sin(uT*.6+i),gx=-(1.-pow(min(1.,abs((i+.5)/11.)/.68),2.))*ap*.72;la=step(.45,hh(i))*step(abs(i+.5),6.5)*step(e.y,gx+.01)*step(fine,e.y)*step(f,.16+.13*smoothstep(fine+.10,fine,e.y));}
      if(den<.5&&bo<.5&&ci<.5&&la<.5){if(l>R)discard;}c=mix(c,ink,max(step(R-.030,l)*step(l,R),pl*step(l,R)));c=mix(c,o,den);c=mix(c,ink,max(bo,max(ci,la*(1.-den))));gl_FragColor=vec4(c,0.);}` }))); occhio.renderOrder = -4; g.add(occhio);
  /* i portali ai due capi del tunnel: la spirale */
  const pM = M.portale = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT, uA: v3(), uB: v3() }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT;uniform vec3 uA,uB;void main(){float r=length(u),a=atan(u.y,u.x),s=fract(a*.4775+.9*log(r+.05)-uT*.9);vec3 c=mix(vec3(.055,.02,.03),uA,step(.5,s));c=mix(c,vec3(.95,.90,.78),step(r,.12)-step(r,.05));c=mix(c,vec3(.10,.03,.20),step(abs(s-.5),.05)+step(s,.05));gl_FragColor=vec4(c,.44);}' });
  const portali = [0, 1].map(() => { const p = muto(new T.Mesh(new T.PlaneGeometry(1, 1), pM)); p.rotation.y = Math.PI / 2; g.add(p); return p; });
  /* le luci non servono piu': chi le muove (gioco3.js) trova queste, finte */
  const altre = [0, 1].map(() => ({ position: new T.Vector3(), color: new T.Color(), intensity: 0 }));
  let liv = null; const D = new T.Object3D();
  const cambia = (m, k, c) => { const u = m.uniforms[k], v = u.value; u.value = c.isTexture ? c : quadro(c); if (v) v.dispose(); };
  /* LE PELLI DEL LIVELLO DOPO si dipingono prima, una alla volta, mentre sullo schermo c'e' ancora il titolo (gioco3.js le chiede e le manda alla scheda grafica): quando si cambia posto sono gia' li' */
  let dopo = null; const firma = a => [a.seme, a.pal, a.muro, a.terra].join(), PELLI = a => { const P8 = PAL[a.pal % PAL.length]; return [['muro', () => pelleMuro(a.muro, dado(a.seme ^ 0x1a2b3c), P8, S, false)], ['scritto', () => pelleMuro(a.muro, dado(a.seme ^ 0x2b3c4d), P8, S, true)], ['terra', () => pelleTerra(a.terra, dado(a.seme ^ 0x3c4d5e), P8, S)]]; };
  function anticipa(a) { if (!dopo || dopo.f !== firma(a)) { if (dopo) for (const [k] of PELLI(a)) dopo[k] && dopo[k].dispose(); dopo = { f: firma(a) }; } for (const [k, fa] of PELLI(a)) if (!dopo[k]) return dopo[k] = quadro(fa()); return null; }
  function pelli(a) { const q = dopo && dopo.f === firma(a) ? dopo : {}; dopo = null; for (const [k, fa] of PELLI(a)) if (!q[k]) q[k] = quadro(fa()); return q; }

  function costruisci(L, a) {
    if (liv) { liv.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== dG) o.geometry.dispose(); }); g.remove(liv); }
    liv = new T.Group(); g.add(liv); const P8 = PAL[a.pal % PAL.length];
    const r = dado(a.seme ^ 0x5bd1e995), { N, g: P } = L, m = N >> 1, H = a.alto, X = x => (x - m) * C, muro = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? !(y === L.tunnel) : !!P[y][x];
    // le pelli e i colori
    const PE = pelli(a); cambia(M.muro, 'map', PE.muro); cambia(M.scritto, 'map', PE.scritto); M.neon.color.set(P8.n1); M.neon2.color.set(P8.n2); M.neon.sincro(); M.neon2.sincro();
    M.palo.tinge(P8.m1); M.punta.tinge('#f1e6c9'); M.cimasa.tinge(P8.b); raw(P8.c1, cU.uA.value); raw(P8.c2, cU.uB.value); raw(P8.c3, cU.uCc.value); raw(P8.n1, cU.uN.value); raw(P8.b, cU.uV.value); raw(P8.m2, oU.uC.value); raw(P8.s1, oU.uS1.value); raw(P8.s2, oU.uS2.value); raw(P8.n1, pM.uniforms.uA.value); raw(P8.m2, pM.uniforms.uB.value); raw(P8.n2, M.terra.uniforms.uShin.value);
    // le facce dei muri che si vedono, una lista per i lisci e una per gli scritti; dove passa il neon e dove stanno gli spigoli
    const F = [[], []], lati = [], G = [[], []], U = [[], []], facce = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!P[y][x]) for (const [dx, dy] of DIR) {
      if (!muro(x + dx, y + dy)) continue; const cx = X(x) + dx * C / 2, cz = X(y) + dy * C / 2, tx = -dy, tz = dx, h = C / 2;   // la faccia guarda verso la cella
      const k = r() < .10 ? 1 : 0, A = [cx - tx * h, cz - tz * h], B = [cx + tx * h, cz + tz * h];
      F[k].push(A[0], 0, A[1], B[0], 0, B[1], B[0], H, B[1], A[0], 0, A[1], B[0], H, B[1], A[0], H, A[1]); for (let i = 0; i < 6; i++) G[k].push(-dx, 0, -dy); U[k].push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); lati.push([cx - dx * .03, cz - dy * .03, dx ? 1 : 0, dx, dy]); if (!k) facce.push([cx, cz, tx, tz, -dx, -dy]);
    }
    F.forEach((p, k) => { if (!p.length) return; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(G[k], 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U[k], 2)); const o = new T.Mesh(q, k ? M.scritto : M.muro); o.name = 'muri'; liv.add(o); });
    const tanti = (geo, mat, n, fn) => { const o = muto(new T.InstancedMesh(geo, mat, n)); for (let i = 0; i < n; i++) { D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); D.scale.setScalar(1); fn(i); D.updateMatrix(); o.setMatrixAt(i, D.matrix); } o.frustumCulled = false; liv.add(o); return o; };
    // i tubi al neon: uno in cima e uno per terra, come il bordo dei muri del Pac-Man vero
    const alti = tanti(new T.CylinderGeometry(.034, .034, C, 6, 1, true).rotateZ(Math.PI / 2), M.neon, lati.length, i => { const l = lati[i]; D.position.set(l[0] - l[3] * .05, H - .20, l[1] - l[4] * .05); D.rotation.y = l[2] ? Math.PI / 2 : 0; });
    tanti(new T.CylinderGeometry(.022, .022, C, 5, 1, true).rotateZ(Math.PI / 2), M.neon2, lati.length, i => { const l = lati[i]; D.position.set(l[0], .05, l[1]); D.rotation.y = l[2] ? Math.PI / 2 : 0; }); alti.name = 'neon'; { const k = new T.Color(); lati.forEach((_, i) => { const v = r(); k.setScalar(v < .05 ? .35 : 1); alti.setColorAt(i, k); }); }
    // la cimasa: il muro ha uno spessore, e in cima e' nero
    tanti(new T.BoxGeometry(C + .02, .16, .20), M.cimasa, lati.length, i => { const l = lati[i]; D.position.set(l[0] + l[3] * .02, H - .03, l[1] + l[4] * .02); D.rotation.y = l[2] ? Math.PI / 2 : 0; });
    // i manifesti: uno ogni sette facce, a volte due uno sull'altro
    { const p = [], n = [], u = [], ix = []; facce.forEach(q => { if (r() > .24) return; for (let v = 0, k = r() < .3 ? 2 : 1; v < k; v++) { const [cx, cz, tx, tz, nx, nz] = q, w = 1.02 + r() * .36, h = w * 1.375, st = (r() - .5) * .16, cs = Math.cos(st), sn = Math.sin(st), ox = (r() - .5) * .7, oy = 1.42 + (r() - .5) * .34, e = .014 + v * .008, i = r() * 8 | 0, b = p.length / 3; for (const [a, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = a * w / 2, Y = z * h / 2, A = X * cs - Y * sn + ox, B = X * sn + Y * cs + oy; p.push(cx + tx * A + nx * e, B, cz + tz * A + nz * e); n.push(nx, 0, nz); u.push((i % 4 + (a + 1) / 2 * .996 + .002) / 4, 1 - ((i >> 2) + (1 - z) / 2 * .996 + .002) / 2); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } }); if (p.length) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); q.setIndex(ix); const o = muto(new T.Mesh(q, M.carta)); o.name = 'manifesti'; liv.add(o); } }
    // i cavi fra un muro e l'altro: scarpe appese, lampadine
    { const L2 = [], bul = []; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { if (P[y][x] || r() > .17) continue; const oriz = muro(x - 1, y) && muro(x + 1, y), vert = muro(x, y - 1) && muro(x, y + 1); if (!oriz && !vert) continue; const X0 = X(x), Z0 = X(y), h = H - .25 - r() * .5, cala = .16 + r() * .22, of = (r() - .5) * 1.4, pt = []; for (let i = 0; i <= 8; i++) { const k = i / 8 - .5, yy = h - cala * (1 - 4 * k * k); pt.push(oriz ? new T.Vector3(X0 + k * C, yy, Z0 + of) : new T.Vector3(X0 + of, yy, Z0 + k * C)); } L2.push(new T.TubeGeometry(new T.CatmullRomCurve3(pt), 10, .018, 5)); const m0 = pt[4]; if (r() < .45) { for (const s of [-1, 1]) { const gi = r() * 6, l = .28 + r() * .16, fx = oriz ? s * .07 : 0, fz = oriz ? 0 : s * .07; L2.push(new T.CylinderGeometry(.005, .005, l, 3).translate(m0.x + fx, m0.y - l / 2, m0.z + fz)); const sc = mergeGeometries([new T.SphereGeometry(1, 8, 6).scale(.052, .045, .125).translate(0, -.03, .035), new T.CylinderGeometry(.045, .05, .10, 8).translate(0, .03, -.045)]); L2.push(sc.rotateX(.9).rotateY(gi).translate(m0.x + fx, m0.y - l - .03, m0.z + fz)); } } else if (r() < .6) { L2.push(new T.CylinderGeometry(.006, .006, .30, 3).translate(m0.x, m0.y - .15, m0.z)); L2.push(new T.CylinderGeometry(.03, .035, .07, 6).translate(m0.x, m0.y - .32, m0.z)); bul.push([m0.x, m0.y - .39, m0.z]); } }
      if (L2.length) { const o = muto(new T.Mesh(mergeGeometries(L2.map(q => { q.deleteAttribute('uv'); return q.index ? q.toNonIndexed() : q; })), M.buio)); liv.add(o); } if (bul.length) { tanti(new T.SphereGeometry(.075, 10, 8), M.lampada, bul.length, i => D.position.set(...bul[i])); } }
    // gli spigoli tondi, con le borchie
    const sp = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { const n = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(q => q[0] < 0 || q[1] < 0 || q[0] >= N || q[1] >= N || P[q[1]][q[0]]).length; if (n === 1) sp.push([(x - m - .5) * C, (y - m - .5) * C]); }
    if (sp.length) { tanti(new T.CylinderGeometry(.11, .11, H + .06, 12, 1, true).translate(0, (H + .06) / 2, 0), M.palo, sp.length, i => D.position.set(sp[i][0], 0, sp[i][1])); tanti(new T.ConeGeometry(.17, .62, 9).translate(0, H + .30, 0), M.punta, sp.length, i => D.position.set(sp[i][0], 0, sp[i][1])); tanti(new T.CylinderGeometry(.15, .15, .10, 12), M.cimasa, sp.length * 2, i => D.position.set(sp[i >> 1][0], i % 2 ? H - .45 : .06, sp[i >> 1][1])); }
    if (a.spine) { const Q = 3; tanti(new T.ConeGeometry(.13, .52, 7, 1, true), M.punta, lati.length * Q, i => { const l = lati[i / Q | 0], e = (i % Q + .5) / Q - .5; D.position.set(l[0] + l[3] * .12 + (l[2] ? 0 : e * C), H + .2, l[1] + l[4] * .12 + (l[2] ? e * C : 0)); D.rotation.set(-l[4] * .3, 0, l[3] * .3); }); }
    // l'ombra dei muri per terra, col bordo netto, e il neon che ci si specchia: si disegna una volta (rosso = ombra, verde = neon)
    const px = hi ? 40 : 24, lu = tela(N * px), f = lu.getContext('2d'); f.fillStyle = '#000'; f.fillRect(0, 0, N * px, N * px); f.globalCompositeOperation = 'lighter';
    for (const [c, w, sf, sp] of [['#ff0000', .22, .10, .02], ['#00ff00', .055, .03, .20]]) { f.strokeStyle = f.shadowColor = c; f.shadowBlur = px * sf; f.lineWidth = px * w; f.beginPath(); /* un tratto solo per tutti i muri: con la sfumatura uno per uno, ai livelli grandi, il gioco si fermava due o tre secondi */ for (const l of lati) { const x = (l[0] / C + m + .5 - l[3] * sp) * px, y = (l[1] / C + m + .5 - l[4] * sp) * px, h = px / 2; f.moveTo(l[2] ? x : x - h, l[2] ? y - h : y); f.lineTo(l[2] ? x : x + h, l[2] ? y + h : y); } f.stroke(); }
    const [tx, ty] = L.tana; cambia(M.terra, 'map', PE.terra); cambia(M.terra, 'uL', lu); M.terra.uniforms.uN.value = N * C;
    { const q = new T.PlaneGeometry(N * C, N * C).rotateX(-Math.PI / 2), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * N, u.getY(i) * N); const terra = new T.Mesh(q, M.terra); terra.name = 'terra'; liv.add(terra); }
    portali.forEach((p, i) => { p.position.set((i ? 1 : -1) * (m + .5) * C, H / 2, X(L.tunnel)); p.scale.set(C, H, 1); });
    // la tana: un tombino acceso
    const ta = muto(new T.Mesh(new T.RingGeometry(.7, 1.05, 32).rotateX(-Math.PI / 2), M.neon)); ta.position.set(X(tx), .03, X(ty)); liv.add(ta);
    // i denti
    const denti = tanti(dG, dM, L.denti.length, i => { D.position.set(X(L.denti[i][0]), .95, X(L.denti[i][1])); }); D.scale.setScalar(0); D.updateMatrix(); const zero = D.matrix.clone();
    M_.denti = { togli(i) { denti.setMatrixAt(i, zero); denti.instanceMatrix.needsUpdate = true; } };
    const dietro = L.partenza[1] < m; cielo.material.uniforms.uS.value = dietro ? -1 : 1; sole = dietro ? 112 : -112; occhio.rotation.set(.397, dietro ? Math.PI : 0, 0, 'YXZ'); M_.H = H; M_.X = X; M_.a = a; M_.P = P8;
  }
  let batte = 0, sole = -112;
  const M_ = {
    g, costruisci, anticipa, mostri, altre,
    /* un campione di ogni materia, da sola e in tanti: per preparare gli shader prima di cominciare */
    campioni() { const q = new T.PlaneGeometry(1, 1), t = m => { const o = new T.InstancedMesh(q, m, 1); o.setMatrixAt(0, D.matrix); if (m === M.neon) o.setColorAt(0, new T.Color(1, 1, 1)); return o; }; return [...Object.values(M).map(m => new T.Mesh(q, m)), ...[M.neon, M.neon2, M.palo, M.punta, M.cimasa, M.lampada, dM].map(t)]; },
    uFame, M, X: null, H: 3, denti: null, a: null, P: PAL[0],
    anima(t, dt, p, fame, festa) {
      uT.value = t; tempo.value = t; uFame.value += (fame - uFame.value) * Math.min(1, dt * 4); cielo.position.set(p.x, 0, p.z); occhio.position.set(p.x, 47, p.z + sole);
      if (festa > 0) { M.neon.color.setHSL(t * 2 % 1, 1, .56); M.neon2.color.setHSL((t * 2 + .5) % 1, 1, .54); M.neon.sincro(); M.neon2.sincro(); }
      oU.uP.value.set(Math.sin(t * .4) * .3 - Math.max(-1, Math.min(1, p.x / 26)) * -.7, -.45 + .15 * Math.sin(t * .7)); if ((batte -= dt) < 0) batte = 3 + Math.random() * 5; oU.uApre.value = batte < .22 ? Math.max(.06, Math.abs(batte / .11 - 1)) : 1;
    }
  };
  return M_;
}
