/* =========================================================
   PUNKMAN — IL POSTO. Prende la pianta (labirinto.js) e ne fa un
   livello da cartone degli anni ottanta (ottanta.js): muri dipinti,
   cornici, pali a strisce, neon accesi da dietro, il sole al tramonto
   che e' un occhio e ti guarda.
   · ogni livello ha la sua tavolozza (PAL) e il suo disegno dei muri;
   · sui muri ci sono i manifesti, coi disegni veri del sito
     (kaoss3d/opere);
   · fra un muro e l'altro i cavi, con le scarpe appese.
   Niente modelli e niente luci: le pelli le disegna il codice, l'ombra
   e' un colore. I materiali sono sempre gli stessi, da un livello
   all'altro cambiano solo i disegni: la scheda video compila una volta.
   La versione di prima, buia e bagnata: cestino/punkman-mondo-notte.js
   ========================================================= */
import * as T from 'three';
import { dado, DIR } from './labirinto.js?v=3';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, INK, raw, quadro, cel, neon } from './ottanta.js?v=1';

export const C = 2.5;   // una cella, in metri
const tela = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const muto = o => { o.raycast = () => { }; return o; };
const mix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const chiaro = (c, k = .4) => mix(c, '#ffffff', k), scuro = (c, k = .4) => mix(c, '#2a0a5c', k);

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
/* la pelle dei muri: una mattonella = una cella, due metri e mezzo per tre */
function pelleMuro(tipo, r, P, S, scritta) {
  const A = 1.28, c = tela(S), f = c.getContext('2d'), W = 512, H = W * A, w = 6; f.scale(S / 512, S / H); const giro = (x, q, fn) => { fn(x); if (x < q) fn(x + W); if (x > W - q) fn(x - W); };
  { const g = f.createLinearGradient(0, 0, 0, H); g.addColorStop(0, chiaro(P.m1, .12)); g.addColorStop(.55, P.m1); g.addColorStop(1, mix(P.m1, P.m2, .75)); f.fillStyle = g; f.fillRect(0, 0, W, H); }
  if (tipo === 'mattoni') { const R = 8, a = H / R, L = W / 3; for (let y = 0; y < R; y++) for (let x = -1; x < 3; x++) { const v = (x + 3) % 3 * 7 + y * 13, k = dado(v * 991 + 5), t = k(), col = t < .10 ? P.m3 : t < .34 ? chiaro(P.m1, .22) : t < .62 ? mix(P.m1, P.m2, .45) : P.m1, X = x * L + (y % 2) * L / 2 + 5, Y = y * a + 5; tondo(f, X, Y, L - 10, a - 10, 16); f.fillStyle = scuro(col, .45); f.fill(); tondo(f, X, Y, L - 10, a - 20, 14); f.fillStyle = col; f.fill(); segno(f, w); tondo(f, X, Y, L - 10, a - 10, 16); f.stroke(); segno(f, 6, 'rgba(255,255,255,.75)'); f.beginPath(); f.moveTo(X + 16, Y + 15); f.lineTo(X + 16 + 26 + k() * 36, Y + 15); f.stroke(); if (k() < .3) { segno(f, 4); f.beginPath(); f.moveTo(X + L * .6, Y + 2); f.lineTo(X + L * .54, Y + 22); f.lineTo(X + L * .64, Y + 36); f.stroke(); } } }
  else if (tipo === 'piastrelle') { const n = 4, L = W / n, R = 5, a = H / R; for (let y = 0; y < R; y++) for (let x = 0; x < n; x++) { const p = (x + y) % 2, col = p ? P.m2 : P.m1; tondo(f, x * L + 4, y * a + 4, L - 8, a - 8, 12); f.fillStyle = col; f.fill(); f.save(); f.clip(); f.fillStyle = 'rgba(255,255,255,.28)'; f.beginPath(); f.moveTo(x * L + L * .12, y * a); f.lineTo(x * L + L * .42, y * a); f.lineTo(x * L, y * a + a * .55); f.lineTo(x * L, y * a + a * .18); f.fill(); f.restore(); segno(f, w); tondo(f, x * L + 4, y * a + 4, L - 8, a - 8, 12); f.stroke(); if (r() < .30) confetto(f, r, (x + .5) * L, (y + .5) * a, L * .24, [P.m3, '#ffffff', P.n1], 5); } }
  else if (tipo === 'lamiera') { for (const [y, h, col] of [[26, 250, P.m1], [292, 200, P.m2], [508, 130, P.m1]]) { tondo(f, 14, y, W - 28, h, 26); f.fillStyle = scuro(col, .35); f.fill(); tondo(f, 14, y, W - 28, h - 14, 24); f.fillStyle = col; f.fill(); segno(f, 8); tondo(f, 14, y, W - 28, h, 26); f.stroke(); segno(f, 7, 'rgba(255,255,255,.6)'); f.beginPath(); f.moveTo(44, y + 20); f.lineTo(190, y + 20); f.moveTo(212, y + 20); f.lineTo(232, y + 20); f.stroke(); for (const [X, Y] of [[42, y + h - 34], [W - 42, y + h - 34], [W - 42, y + 32]]) { f.beginPath(); f.arc(X, Y, 11, 0, 7); f.fillStyle = P.m3; f.fill(); segno(f, 5); f.stroke(); } }
    f.save(); tondo(f, 60, 84, 392, 58, 10); f.clip(); f.fillStyle = P.m3; f.fillRect(60, 84, 392, 58); f.fillStyle = INK; for (let i = -1; i < 9; i++) { f.beginPath(); f.moveTo(60 + i * 56, 142); f.lineTo(88 + i * 56, 142); f.lineTo(124 + i * 56, 84); f.lineTo(96 + i * 56, 84); f.fill(); } f.restore(); segno(f, w); tondo(f, 60, 84, 392, 58, 10); f.stroke(); for (let i = 0; i < 4; i++) { segno(f, 12); f.beginPath(); f.moveTo(84, 176 + i * 20); f.lineTo(300, 176 + i * 20); f.stroke(); } for (let i = 0; i < 3; i++) { f.beginPath(); f.arc(350 + i * 44, 206, 16, 0, 7); f.fillStyle = [P.n1, P.n2, '#ff4a5a'][i]; f.fill(); segno(f, 6); f.stroke(); f.beginPath(); f.arc(345 + i * 44, 200, 4, 0, 7); f.fillStyle = '#fff'; f.fill(); }
    tondo(f, 96, 336, 210, 104, 14); f.fillStyle = scuro(P.c1, .2); f.fill(); segno(f, w); f.stroke(); segno(f, 6, P.n1); f.beginPath(); for (let i = 0; i <= 12; i++) f.lineTo(112 + i * 15, 388 + (i % 3 === 1 ? -30 : i % 3 === 2 ? 26 : 0) * (i > 2 && i < 10 ? 1 : .2)); f.stroke(); f.beginPath(); f.arc(386, 388, 42, 0, 7); f.fillStyle = '#fff6d8'; f.fill(); segno(f, 7); f.stroke(); f.beginPath(); f.moveTo(386, 388); f.lineTo(410, 364); f.stroke(); }
  else if (tipo === 'carne') { for (let i = 0; i < 9; i++) { const y = 40 + i * 74; segno(f, 30, i % 2 ? chiaro(P.m1, .22) : mix(P.m1, P.m2, .5)); f.beginPath(); for (let x = -8; x <= W + 8; x += 16) f.lineTo(x, y + Math.sin(x / W * 6.2832 * 2 + i * 1.4) * 15); f.stroke(); } for (let i = 0; i < 16; i++) { const x = r() * W, y = 140 + r() * 460, q = 9 + r() * 24; giro(x, q, X => { f.beginPath(); f.arc(X, y, q, 0, 7); f.fillStyle = r() < .4 ? P.m3 : chiaro(P.m1, .4); f.fill(); segno(f, 5); f.stroke(); f.beginPath(); f.arc(X - q * .3, y - q * .35, q * .22, 0, 7); f.fillStyle = '#fff'; f.fill(); }); }
    f.beginPath(); f.moveTo(-10, -10); const G = 7; for (let i = 0; i <= G; i++) { const x = i * W / G, l = [90, 190, 120, 260, 100, 170, 230, 90][i % 8]; f.lineTo(x - 26, 54); f.bezierCurveTo(x - 24, l, x + 24, l, x + 26, 54); } f.lineTo(W + 10, -10); f.closePath(); f.fillStyle = P.m3; f.fill(); segno(f, 8); f.stroke(); for (let i = 0; i < G; i++) { const x = i * W / G, l = [90, 190, 120, 260, 100, 170, 230][i]; segno(f, 7, 'rgba(255,255,255,.85)'); f.beginPath(); f.moveTo(x - 10, 40); f.lineTo(x - 10, l * .55); f.stroke(); } }
  else if (tipo === 'circuiti') { f.fillStyle = P.m2; f.fillRect(0, 0, W, H); f.fillStyle = mix(P.m2, P.m1, .35); for (let x = 0; x < 16; x++) for (let y = 0; y < 20; y++) { f.beginPath(); f.arc(x * 32 + 16, y * 32 + 16, 3, 0, 7); f.fill(); } const p = 64; for (let i = 0; i < 15; i++) { let x = (r() * 8 | 0) * p + 32, y = (r() * 10 | 0) * p + 32; const L = [[x, y]]; for (let j = 0; j < 4; j++) { const d = DIR[r() * 4 | 0], n = 1 + r() * 2 | 0; x += d[0] * p * n; y += d[1] * p * n; L.push([x, y]); } const col = [P.n1, P.n2, P.m1, '#ffffff'][i % 4]; for (const o of [-W, 0, W]) { for (const [l, k] of [[20, INK], [9, col]]) { segno(f, l, k); f.beginPath(); L.forEach(q => f.lineTo(q[0] + o, q[1])); f.stroke(); } for (const q of [L[0], L[4]]) { f.beginPath(); f.arc(q[0] + o, q[1], 15, 0, 7); f.fillStyle = P.m3; f.fill(); segno(f, 6); f.stroke(); f.beginPath(); f.arc(q[0] + o, q[1], 5, 0, 7); f.fillStyle = INK; f.fill(); } } }
    const x = 130, y = 230, b = 250, h = 160; for (let i = 0; i < 6; i++) for (const s of [0, 1]) { tondo(f, x + 16 + i * 38, s ? y + h - 6 : y - 24, 20, 30, 5); f.fillStyle = '#ffe9a8'; f.fill(); segno(f, 5); f.stroke(); } tondo(f, x, y, b, h, 18); f.fillStyle = P.m1; f.fill(); segno(f, 8); f.stroke(); f.font = '900 74px Impact,"Arial Narrow",sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; segno(f, 14); f.strokeText('ED-86', x + b / 2, y + h / 2 + 4); f.fillStyle = '#fff'; f.fillText('ED-86', x + b / 2, y + h / 2 + 4); }
  else { const col = [P.m2, P.m3, '#ffffff', P.n1, chiaro(P.m2, .4)]; for (let i = 0; i < 17; i++) { const x = (i * 197 % 512) + r() * 40, y = 30 + (i * 131 % 560) + r() * 30, q = 24 + r() * 28, s = r() * 1e6 | 0; giro(((x % W) + W) % W, 90, X => confetto(f, dado(s), X, y, q, col, 6)); } f.fillStyle = INK; for (let i = 0; i < 40; i++) { f.beginPath(); f.arc(r() * W, r() * H, 3.5, 0, 7); f.fill(); } }
  if (scritta) { const t = SCRITTE[r() * SCRITTE.length | 0], n1 = r() < .5 ? P.n2 : '#ffffff', n2 = r() < .5 ? P.n1 : P.m3; f.save(); f.translate(W / 2, H * .44); f.rotate((r() - .5) * .34); f.transform(1, 0, -.18, 1, 0, 0); f.textAlign = 'center'; f.textBaseline = 'middle'; let s = 200; do f.font = `900 ${s *= .94}px "Arial Black",Impact,sans-serif`; while (f.measureText(t).width > W * .86); for (let i = 12; i >= 0; i -= 3) { segno(f, 34); f.strokeText(t, i, i); } segno(f, 16, n2); f.strokeText(t, 0, 0); const g = f.createLinearGradient(0, -s * .5, 0, s * .5); g.addColorStop(0, n1); g.addColorStop(.5, n1); g.addColorStop(.52, P.c2); g.addColorStop(1, P.c3); f.fillStyle = g; f.fillText(t, 0, 0); segno(f, 4); f.strokeText(t, 0, 0); f.restore(); stella4(f, W * .84, H * .28, 38, '#fff'); stella4(f, W * .16, H * .60, 24, '#fff'); }
  /* lo zoccolo, la fascia in alto, e l'aerografo: in basso il viola sale, in alto entra il cielo */
  { const g = f.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, 'rgba(58,14,120,0)'); g.addColorStop(1, 'rgba(58,14,120,.55)'); f.fillStyle = g; f.fillRect(0, H * .5, W, H * .5); } f.fillStyle = P.b; f.fillRect(0, H - 62, W, 62); f.fillStyle = chiaro(P.b, .28); f.fillRect(0, H - 56, W, 12); f.fillStyle = scuro(P.b, .4); f.fillRect(0, H - 18, W, 18); segno(f, 7); f.beginPath(); f.moveTo(0, H - 62); f.lineTo(W, H - 62); f.stroke(); f.fillStyle = P.b; f.fillRect(0, 0, W, 30); f.beginPath(); f.moveTo(0, 30); f.lineTo(W, 30); f.stroke();
  return c;
}
const SCRITTE = ['PUNK', 'NON MORTO', 'MORDI', 'NO!', 'CIAO ED', 'CREPA', '1986', 'KAOSS', 'SVEGLIA', 'OCCHIO'];
export function stella4(f, x, y, q, c) { f.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? q * .22 : q; f.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } f.closePath(); f.fillStyle = c; f.fill(); }
function pelleTerra(tipo, r, P, S) {
  const c = tela(S), f = c.getContext('2d'); f.scale(S / 512, S / 512); f.fillStyle = P.t2; f.fillRect(0, 0, 512, 512);
  if (tipo === 'scacchi') for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { f.fillStyle = (x + y) % 2 ? P.t1 : P.t2; f.fillRect(x * 256, y * 256, 256, 256); segno(f, 5, scuro(P.t2, .5)); f.strokeRect(x * 256, y * 256, 256, 256); }
  else if (tipo === 'grata') { for (let i = 0; i <= 4; i++) for (const [l, k] of [[16, scuro(P.t2, .5)], [6, P.n2]]) { segno(f, l, k); f.beginPath(); f.moveTo(i * 128, 0); f.lineTo(i * 128, 512); f.moveTo(0, i * 128); f.lineTo(512, i * 128); f.stroke(); } }
  else if (tipo === 'denti') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { tondo(f, x * 128 + 8, y * 128 + 8, 112, 112, 30); f.fillStyle = scuro(P.t1, .3); f.fill(); tondo(f, x * 128 + 8, y * 128 + 8, 112, 100, 28); f.fillStyle = (x * 3 + y * 5) % 7 ? P.t1 : chiaro(P.t2, .3); f.fill(); segno(f, 6, scuro(P.t2, .55)); tondo(f, x * 128 + 8, y * 128 + 8, 112, 112, 30); f.stroke(); segno(f, 6, 'rgba(255,255,255,.7)'); f.beginPath(); f.moveTo(x * 128 + 34, y * 128 + 26); f.lineTo(x * 128 + 66, y * 128 + 26); f.stroke(); }
  else for (let i = 0; i < 16; i++) { const x = 40 + (i % 4) * 128 + r() * 50, y = 40 + (i >> 2) * 128 + r() * 50; confetto(f, r, Math.min(470, x), Math.min(470, y), 15 + r() * 13, [P.t1, P.n1, P.n2, P.m1], 5); }
  return c;
}

/* I MANIFESTI: otto, su una tela sola. I disegni sono quelli del sito, le carte sono quelle dei poster in camera; finche' non arrivano c'e' solo la carta */
const OPERE = ['3', '9', '13', '10', '5', '11', '14', '12'], PAROLE = ['MORDI', 'KAOSS', 'NON DORMIRE', 'CHI TI GUARDA?', 'DENTI DA LATTE', 'NO FUTURO', 'SVEGLIA ED', 'ANCHE I CONIGLI'];
function manifesti(poi) {
  const w = 256, h = 352, c = tela(w * 4, h * 2), f = c.getContext('2d');
  function uno(i, im) {
    const r = dado(77 + i * 131), x0 = i % 4 * w, y0 = (i >> 2) * h, carta = ['#ffe94a', '#ff3d8b', '#27d8ff', '#ff8a2a', '#9dff4a', '#a05cff', '#ff4a4a', '#fff4d0'][i], ink = INK; f.save(); f.beginPath(); f.rect(x0, y0, w, h); f.clip(); f.clearRect(x0, y0, w, h); f.translate(x0, y0); f.fillStyle = carta; f.fillRect(6, 6, w - 12, h - 12); f.fillStyle = '#060404'; f.fillRect(16, 16, w - 32, 236);
    if (im) { const A = (w - 32) / 236, a = im.width / im.height; let sw = im.width, sh = im.height; if (a > A) sw = sh * A; else sh = sw / A; f.drawImage(im, (im.width - sw) * .5, (im.height - sh) * .28, sw, sh, 16, 16, w - 32, 236); }
    f.fillStyle = ink; f.textAlign = 'center'; f.textBaseline = 'alphabetic'; let d = 74; do f.font = `900 ${d -= 2}px Impact,"Arial Narrow",sans-serif`; while (f.measureText(PAROLE[i]).width > w - 30 && d > 16); f.fillText(PAROLE[i], w / 2, 300 + d * .12); f.fillRect(16, 322, w - 32, 4);
    f.strokeStyle = INK; f.lineWidth = 9; f.strokeRect(7, 7, w - 14, h - 14); f.lineWidth = 6; f.strokeRect(16, 16, w - 32, 236); f.fillStyle = 'rgba(255,255,255,.22)'; f.beginPath(); f.moveTo(16, 150); f.lineTo(150, 16); f.lineTo(196, 16); f.lineTo(16, 196); f.fill(); f.restore(); return;
  }
  OPERE.forEach((_, i) => uno(i)); Promise.all(OPERE.map(async (o, i) => { try { const im = new Image(); im.src = new URL(`../opere/telefono/${o}.webp`, import.meta.url).href; await im.decode(); uno(i, im); } catch (e) { } })).then(poi); return c;
}

/* un occhio da cartone: serve ai nemici, alle palle grandi e ai bocconi. bocca: il ghigno coi denti, sotto */
export function occhioTela(col, S = 256, { spento = false, bocca = false } = {}) {
  const c = tela(S * 2, S), f = c.getContext('2d'), r = dado(7 + S), X = S * .5, Y = S * .46, R = S * (spento ? .13 : .20); f.fillStyle = spento ? '#bcd8ff' : '#fffaf0'; f.fillRect(0, 0, S * 2, S); f.fillStyle = spento ? '#7f9cf0' : '#e6c8ff'; f.fillRect(0, S * .80, S * 2, S * .2);   // l'iride guarda +z (u = 0,25 sulla sfera)
  segno(f, S * .012, spento ? '#4a5ce0' : '#ff3a50'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + r() * .3; let d = S * (.46 + r() * .1); f.beginPath(); for (let j = 0; j < 4; j++) { f.lineTo(X + Math.cos(a + (j % 2 ? .09 : -.05)) * d * 1.05, Y + Math.sin(a + (j % 2 ? .09 : -.05)) * d * .8); d -= S * .055; } f.stroke(); }
  f.beginPath(); f.arc(X, Y, R, 0, 7); f.fillStyle = col; f.fill(); f.save(); f.clip(); f.fillStyle = mix(col, '#2a0a5c', .42); f.beginPath(); f.arc(X, Y - R * .55, R * 1.2, Math.PI, 0); f.fill(); f.restore(); segno(f, S * .030); f.beginPath(); f.arc(X, Y, R, 0, 7); f.stroke(); f.beginPath(); f.arc(X, Y, R * .46, 0, 7); f.fillStyle = INK; f.fill(); f.fillStyle = '#fff'; f.beginPath(); f.arc(X - R * .38, Y - R * .40, R * .24, 0, 7); f.fill(); f.beginPath(); f.arc(X + R * .34, Y + R * .36, R * .10, 0, 7); f.fill();
  if (bocca) { const y = S * .735, L = S * .21, A = S * .085; f.beginPath(); f.moveTo(X - L, y - A * .5); f.quadraticCurveTo(X, y + A * .5, X + L, y - A * .5); f.quadraticCurveTo(X + L * .7, y + A * 1.6, X, y + A * 1.7); f.quadraticCurveTo(X - L * .7, y + A * 1.6, X - L, y - A * .5); f.closePath(); f.fillStyle = spento ? '#2a3aa8' : '#5a0a3a'; f.fill(); f.save(); f.clip(); f.fillStyle = '#fff'; for (let i = -4; i <= 4; i++) { const x = X + i * L * .24; f.beginPath(); f.moveTo(x - L * .13, y - A); f.lineTo(x + L * .13, y - A); f.lineTo(x, y + A * (spento ? .3 : .85)); f.fill(); } f.restore(); segno(f, S * .022); f.stroke(); f.beginPath(); f.moveTo(X - L, y - A * .5); f.quadraticCurveTo(X, y + A * .5, X + L, y - A * .5); f.quadraticCurveTo(X + L * .7, y + A * 1.6, X, y + A * 1.7); f.quadraticCurveTo(X - L * .7, y + A * 1.6, X - L, y - A * .5); f.stroke(); }
  return c;
}

export function creaMondo(hi) {
  const g = new T.Group(), S = hi ? 768 : 384, uT = { value: 0 }, uFame = { value: 0 }, v3 = () => ({ value: new T.Vector3() }), bianca = () => quadro(tela(4));
  const strisce = (() => { const c = tela(64, 128), f = c.getContext('2d'); f.fillStyle = '#fff'; f.fillRect(0, 0, 64, 128); f.fillStyle = '#7a7a7a'; for (let i = -2; i < 4; i++) { f.beginPath(); f.moveTo(0, i * 64 + 32); f.lineTo(64, i * 64); f.lineTo(64, i * 64 + 32); f.lineTo(0, i * 64 + 64); f.fill(); } const t = quadro(c); t.repeat.set(2, 6); return t; })();
  const M = {
    muro: cel({ numero: .20, mappa: bianca(), ombra: '#a884e8', def: { MURO: '' } }), scritto: cel({ numero: .20, mappa: bianca(), ombra: '#a884e8', def: { MURO: '' } }),
    terra: cel({ numero: .30, mappa: bianca(), ombra: '#7a4ad0', def: { TERRA: '' }, altri: { uL: { value: bianca() }, uN: { value: 40 }, uShin: v3() } }),
    neon: neon(.03), neon2: neon(.045), palo: cel({ numero: .50, mappa: strisce, luce: 1 }), punta: cel({ numero: .53 }), cimasa: cel({ numero: .56 }), buio: cel({ colore: '#43207e', numero: .59 }), carta: null, lampada: cel({ colore: '#fff2a0', numero: .06, def: { PIATTO: '' } }), portale: null
  };
  { const t = quadro(manifesti(() => { t.needsUpdate = true; }), false); M.carta = cel({ numero: .40, mappa: t, def: { MURO: '' }, ombra: '#c4a6f0' }); }
  /* i denti: una corona con quattro punte e due radici; girano piano, tutti insieme, nel vertex shader */
  const dG = (() => { const p = new T.SphereGeometry(1, hi ? 14 : 11, hi ? 10 : 8), a = p.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const q = Math.pow(Math.max(Math.abs(x), Math.abs(z), .001) / Math.max(Math.hypot(x, z), .001), .8); x /= q; z /= q; if (y > .2) y = .55 + .16 * Math.cos(x * 4.2) * -1 * Math.cos(z * 4.2) * -1 - .12 * (x * x + z * z) + (Math.abs(x) + Math.abs(z)) * .10; if (y < -.1) { const lato = x >= 0 ? 1 : -1, k = Math.min(1, (-y - .1) / .9); y = -.1 - k * 1.25; x = x * (1 - k * .55) + lato * k * .34; z *= 1 - k * .62; } a.setXYZ(i, x * .105, y * .115, z * .095); } p.computeVertexNormals(); return p; })();
  const dM = cel({ colore: '#fffdf2', ombra: '#d8b4ff', numero: .36, def: { DENTI: '' }, altri: { uT } });
  /* il cielo: tre colori sfumati con l'aerografo, i raggi che girano, le nuvole a due toni, i monti a griglia, la citta' */
  const cU = { uT, uFame, uA: v3(), uB: v3(), uCc: v3(), uN: v3(), uV: v3() }, cielo = muto(new T.Mesh(new T.SphereGeometry(170, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...cU, uS: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float uT,uFame,uS;uniform vec3 uA,uB,uCc,uN,uV;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,-v.z*uS);vec3 c=mix(uCc,uB,smoothstep(.0,.30,y));c=mix(c,uA,smoothstep(.22,.78,y));c=mix(c,mix(vec3(1.,.25,.2),vec3(1.,.75,.2),smoothstep(.5,.0,y)),uFame*.55);
      vec2 s=vec2(a,y-.38);float ra=atan(s.y,s.x),l=length(s);c=mix(c,mix(c,uCc,.55),step(.5,fract(ra*2.546+uT*.035))*smoothstep(1.5,.2,l));
      /* le stelle a quattro punte */
      for(int k=0;k<2;k++){vec2 q=vec2(a,y)*(k==0?9.:16.),i=floor(q);float e=h(i+float(k)*7.);if(e>.80&&y>.30){vec2 f=fract(q)-.5-(vec2(h(i+3.),h(i+5.))-.5)*.5;f=abs(f);float st=.045*(.6+.4*sin(uT*3.+e*90.));c=mix(c,vec3(1.),step(f.x*f.y*22.+(f.x+f.y)*.35,st)*smoothstep(.30,.42,y));}}
      /* le nuvole: chiare sopra, viola sotto, contorno */
      {vec2 q=vec2(a*2.6+uT*.012,y*8.);float m=n(q)*.55+n(q*2.3)*.30+n(q*5.1)*.15,su=n(q+vec2(0.,.35))*.55+n(q*2.3+vec2(0.,.8))*.30+n(q*5.1+vec2(0.,1.6))*.15,b=smoothstep(.06,.16,y)*smoothstep(.50,.30,y);float k=.60,w=.012;float dentro=smoothstep(k,k+w,m*(.75+.25*b)+(b-1.)*.4);c=mix(c,mix(mix(uB,uV,.55),vec3(1.,.97,.95),smoothstep(-.02,.0,m-su)),dentro);c=mix(c,uV*.45,dentro*(1.-smoothstep(k+w,k+w*3.4,m*(.75+.25*b)+(b-1.)*.4)));}
      /* i monti a griglia */
      {float x=a*9.,i=floor(x),f=fract(x),p0=.05+.17*h(vec2(i,2.)),p1=.05+.17*h(vec2(i+1.,2.)),al=mix(p0,p1,f);if(y<al){float gx=abs(fract(x*3.+(al-y)*20.)-.5),gy=abs(fract((al-y)*38.)-.5);c=mix(uV*.62,uN,max(step(.44,gx),step(.43,gy))*.75);c=mix(c,uV*.3,step(al-y,.006));}}
      /* la citta': sagome e finestre */
      {float k=floor(a*16.),al=.015+.10*h(vec2(k,3.))*step(.25,h(vec2(k,9.)));if(y<al){vec2 w=vec2(fract(a*16.)*6.,y*120.);float ac=step(.55,h(floor(w)+k*7.))*step(.3,fract(w.x))*step(.4,fract(w.y));c=mix(uV*.28,vec3(1.,.9,.4),ac);}}
      c=mix(c,uV*.28,step(y,-.004));gl_FragColor=vec4(c,0.);}` }))); cielo.renderOrder = -5; cielo.frustumCulled = false; g.add(cielo);
  /* IL SOLE CHE TI GUARDA: a fasce, come in tutte le sigle; al centro l'occhio, con le ciglia. Quando mordi tu si spalanca e diventa rosso */
  const oU = { uT, uP: { value: new T.Vector2() }, uC: v3(), uS1: v3(), uS2: v3(), uFame, uApre: { value: 1 } }, occhio = muto(new T.Mesh(new T.PlaneGeometry(78, 78), new T.ShaderMaterial({
    depthWrite: false, fog: false, uniforms: oU, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float uT,uFame,uApre;uniform vec2 uP;uniform vec3 uC,uS1,uS2;
    void main(){float R=.90,l=length(u);vec3 ink=vec3(.10,.03,.20);float k=u.y*.5+.5,fa=u.y<-.22?step(.5+.42*clamp((-u.y-.22)/.68,0.,1.)*1.,1.-fract((u.y+.22)*7.5)):1.;vec3 c=mix(uS2,uS1,smoothstep(.12,.86,k));c=mix(c,vec3(1.,.30,.16),uFame*.6);
      /* l'occhio */
      vec2 e=(u-vec2(0.,.13))*vec2(1.,1.);float w=1.-pow(min(1.,abs(e.x)/.68),2.),ap=uApre*(.40+.10*uFame),su=w*ap,gi=-w*ap*.72,den=step(e.y,su)*step(gi,e.y)*step(abs(e.x),.68);
      float bo=max(step(abs(e.y-su),.030)*step(gi-.03,e.y),step(abs(e.y-gi),.022))*step(abs(e.x),.70);
      vec2 q=e-uP*vec2(.30,.12);float r=length(q);vec3 o=mix(vec3(1.,.98,.94),vec3(.86,.76,1.),step(su-.09,e.y));o=mix(o,mix(uC,uC*.55,step(.06,q.y)),step(r,.235));o=mix(o,ink,step(abs(r-.235),.018));o=mix(o,ink,step(r,mix(.115,.06,uFame)));o=mix(o,vec3(1.),step(length(q-vec2(-.09,.09)),.05));o=mix(o,vec3(1.),step(length(q-vec2(.08,-.08)),.022));
      float ci=0.;for(int i=0;i<7;i++){float x=(float(i)-3.)*.17,y0=(1.-pow(abs(x)/.68,2.))*ap;vec2 p=e-vec2(x,y0),dd=normalize(vec2(x*1.1,.62));float t=clamp(dot(p,dd)/.17,0.,1.);ci=max(ci,step(length(p-dd*t*.17),.020*(1.-t)+.004));}
      if(den<.5&&bo<.5&&ci<.5){if(l>R||fa<.5)discard;}c=mix(c,ink,step(R-.022,l)*step(l,R)*0.);c=mix(c,o,den);c=mix(c,ink,max(bo,ci));gl_FragColor=vec4(c,0.);}` }))); occhio.renderOrder = -4; g.add(occhio);
  /* i portali ai due capi del tunnel: la spirale */
  const pM = M.portale = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT, uA: v3(), uB: v3() }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT;uniform vec3 uA,uB;void main(){float r=length(u),a=atan(u.y,u.x),s=fract(a*.4775+.9*log(r+.05)-uT*.9);vec3 c=mix(uA,uB,step(.5,s));c=mix(c,vec3(1.),step(r,.10));c=mix(c,vec3(.10,.03,.20),step(abs(s-.5),.05)+step(s,.05));gl_FragColor=vec4(c,.44);}' });
  const portali = [0, 1].map(() => { const p = muto(new T.Mesh(new T.PlaneGeometry(1, 1), pM)); p.rotation.y = Math.PI / 2; g.add(p); return p; });
  /* le luci non servono piu': chi le muove (gioco3.js) trova queste, finte */
  const altre = [0, 1].map(() => ({ position: new T.Vector3(), color: new T.Color(), intensity: 0 }));
  let liv = null; const D = new T.Object3D();
  const cambia = (m, k, c) => { const u = m.uniforms[k], v = u.value; u.value = quadro(c); if (v) v.dispose(); };

  function costruisci(L, a) {
    if (liv) { liv.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== dG) o.geometry.dispose(); }); g.remove(liv); }
    liv = new T.Group(); g.add(liv); const P8 = PAL[a.pal % PAL.length];
    const r = dado(a.seme ^ 0x5bd1e995), { N, g: P } = L, m = N >> 1, H = a.alto, X = x => (x - m) * C, muro = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? !(y === L.tunnel) : !!P[y][x];
    // le pelli e i colori
    cambia(M.muro, 'map', pelleMuro(a.muro, r, P8, S, false)); cambia(M.scritto, 'map', pelleMuro(a.muro, r, P8, S, true)); M.neon.color.set(P8.n1); M.neon2.color.set(P8.n2); M.neon.sincro(); M.neon2.sincro();
    M.palo.tinge(P8.m3); M.punta.tinge(P8.n1); M.cimasa.tinge(P8.b); raw(P8.c1, cU.uA.value); raw(P8.c2, cU.uB.value); raw(P8.c3, cU.uCc.value); raw(P8.n1, cU.uN.value); raw(P8.b, cU.uV.value); raw(P8.m2, oU.uC.value); raw(P8.s1, oU.uS1.value); raw(P8.s2, oU.uS2.value); raw(P8.n1, pM.uniforms.uA.value); raw(P8.m2, pM.uniforms.uB.value); raw(P8.n2, M.terra.uniforms.uShin.value);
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
    if (sp.length) { tanti(new T.CylinderGeometry(.11, .11, H + .06, 12, 1, true).translate(0, (H + .06) / 2, 0), M.palo, sp.length, i => D.position.set(sp[i][0], 0, sp[i][1])); tanti(new T.SphereGeometry(.19, 14, 10).translate(0, H + .18, 0), M.punta, sp.length, i => D.position.set(sp[i][0], 0, sp[i][1])); tanti(new T.CylinderGeometry(.15, .15, .10, 12), M.cimasa, sp.length * 2, i => D.position.set(sp[i >> 1][0], i % 2 ? H - .45 : .06, sp[i >> 1][1])); }
    if (a.spine) { const Q = 3; tanti(new T.ConeGeometry(.13, .52, 7, 1, true), M.punta, lati.length * Q, i => { const l = lati[i / Q | 0], e = (i % Q + .5) / Q - .5; D.position.set(l[0] + l[3] * .12 + (l[2] ? 0 : e * C), H + .2, l[1] + l[4] * .12 + (l[2] ? e * C : 0)); D.rotation.set(-l[4] * .3, 0, l[3] * .3); }); }
    // l'ombra dei muri per terra, col bordo netto, e il neon che ci si specchia: si disegna una volta (rosso = ombra, verde = neon)
    const px = hi ? 40 : 24, lu = tela(N * px), f = lu.getContext('2d'); f.fillStyle = '#000'; f.fillRect(0, 0, N * px, N * px); f.globalCompositeOperation = 'lighter';
    for (const [c, w, sf, sp] of [['#ff0000', .22, .10, .02], ['#00ff00', .055, .03, .20]]) { f.strokeStyle = f.shadowColor = c; f.shadowBlur = px * sf; f.lineWidth = px * w; for (const l of lati) { const x = (l[0] / C + m + .5 - l[3] * sp) * px, y = (l[1] / C + m + .5 - l[4] * sp) * px, h = px / 2; f.beginPath(); f.moveTo(l[2] ? x : x - h, l[2] ? y - h : y); f.lineTo(l[2] ? x : x + h, l[2] ? y + h : y); f.stroke(); } }
    const [tx, ty] = L.tana; cambia(M.terra, 'map', pelleTerra(a.terra, r, P8, S)); cambia(M.terra, 'uL', lu); M.terra.uniforms.uN.value = N * C;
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
    g, costruisci, altre, uFame, M, X: null, H: 3, denti: null, a: null, P: PAL[0],
    anima(t, dt, p, fame, festa) {
      uT.value = t; uFame.value += (fame - uFame.value) * Math.min(1, dt * 4); cielo.position.set(p.x, 0, p.z); occhio.position.set(p.x, 47, p.z + sole);
      if (festa > 0) { M.neon.color.setHSL(t * 2 % 1, 1, .56); M.neon2.color.setHSL((t * 2 + .5) % 1, 1, .54); M.neon.sincro(); M.neon2.sincro(); }
      oU.uP.value.set(Math.sin(t * .4) * .3 - Math.max(-1, Math.min(1, p.x / 26)) * -.7, -.45 + .15 * Math.sin(t * .7)); if ((batte -= dt) < 0) batte = 3 + Math.random() * 5; oU.uApre.value = batte < .22 ? Math.max(.06, Math.abs(batte / .11 - 1)) : 1;
    }
  };
  return M_;
}
