/* =========================================================
   PUNKMAN — IL POSTO. Prende la pianta (labirinto.js) e ne fa un
   livello: muri, neon, spuntoni, terra bagnata, cielo con l'occhio.
   · la terra e' bagnata davvero: sotto c'e' lo stesso posto capovolto
     (specchio), e dove ci sono le pozzanghere si vede;
   · sui muri ci sono i manifesti strappati, coi disegni veri del sito
     (kaoss3d/opere);
   · fra un muro e l'altro i cavi, con le scarpe appese.
   Niente modelli: le pelli e i manifesti li disegna il codice.
   I materiali sono sempre gli stessi, da un livello all'altro
   cambiano solo pelle e colori: la scheda video compila una volta.
   ========================================================= */
import * as T from 'three';
import { dado, DIR } from './labirinto.js?v=2';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = 2.5;   // una cella, in metri
const tela = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const col = (h, s, l) => new T.Color().setHSL(h, s, l), css = (h, s, l, a = 1) => `hsla(${h * 360 | 0},${s * 100}%,${l * 100}%,${a})`;
function tex(c, colore = true) { const t = new T.CanvasTexture(c); if (colore) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
const muto = o => { o.raycast = () => { }; return o; };

/* sporco: macchie, colature, graffi */
function vecchio(f, r, S, quanto = 1) {
  for (let i = 0; i < 60 * quanto; i++) { const x = r() * S, y = r() * S, q = 8 + r() * 70, g = f.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(0,0,0,${.05 + r() * .16})`); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 26 * quanto; i++) { const x = r() * S, y = r() * S * .5, h = 40 + r() * 260, g = f.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(0,0,0,${.12 + r() * .2})`); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.fillRect(x, y, 1 + r() * 7, h); }
}
/* la pelle dei muri: una mattonella = una cella. c: i colori, b: il rilievo */
function pelleMuro(tipo, r, h, S) {
  const c = tela(S), f = c.getContext('2d'), b = tela(S), q = b.getContext('2d'), k = S / 512; q.fillStyle = '#808080'; q.fillRect(0, 0, S, S);
  const pezzo = (x, y, w, a, colore, alto, bordo = 3) => { f.fillStyle = colore; f.fillRect(x, y, w, a); f.fillStyle = 'rgba(255,255,255,.10)'; f.fillRect(x, y, w, bordo * k); f.fillStyle = 'rgba(0,0,0,.32)'; f.fillRect(x, y + a - bordo * k, w, bordo * k); q.fillStyle = `rgb(${alto},${alto},${alto})`; q.fillRect(x, y, w, a); };
  if (tipo === 'mattoni') { f.fillStyle = css(h, .1, .07); f.fillRect(0, 0, S, S); q.fillStyle = '#303030'; q.fillRect(0, 0, S, S); const R = 14, A = S / R, W = S / 5; for (let y = 0; y < R; y++) for (let x = -1; x < 5; x++) { const l = .15 + r() * .12, v = 150 + r() * 90 | 0; for (const X of [x * W + (y % 2) * W / 2]) pezzo(X + 3 * k, y * A + 3 * k, W - 6 * k, A - 6 * k, css(h + r() * .03, .34, l), v); } }
  else if (tipo === 'piastrelle') { f.fillStyle = '#0c0d0e'; f.fillRect(0, 0, S, S); q.fillStyle = '#202020'; q.fillRect(0, 0, S, S); const R = 8, A = S / R; for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { if (r() < .04) continue; const scuro = (x + y) % 2; pezzo(x * A + 2 * k, y * A + 2 * k, A - 4 * k, A - 4 * k, css(h, scuro ? .5 : .10, scuro ? .14 + r() * .04 : .46 + r() * .08), 190 + r() * 40 | 0); } }
  else if (tipo === 'lamiera') { for (let x = 0; x < S; x++) { const v = .5 + .5 * Math.sin(x / S * Math.PI * 2 * 16); f.fillStyle = css(h, .22, .12 + v * .17); f.fillRect(x, 0, 1, S); const g = 60 + v * 160 | 0; q.fillStyle = `rgb(${g},${g},${g})`; q.fillRect(x, 0, 1, S); } for (let i = 0; i < 26; i++) { f.fillStyle = `rgba(120,54,20,${.15 + r() * .3})`; f.beginPath(); f.ellipse(r() * S, r() * S, 8 + r() * 46, 6 + r() * 30, r() * 3, 0, 7); f.fill(); } for (const y of [.08, .5, .92]) for (let x = 0; x < 8; x++) { f.fillStyle = '#b8b8b0'; f.beginPath(); f.arc((x + .5) / 8 * S, y * S, 5 * k, 0, 7); f.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc((x + .5) / 8 * S, y * S, 6 * k, 0, 7); q.fill(); } }
  else if (tipo === 'carne') { f.fillStyle = css(.985, .48, .17); f.fillRect(0, 0, S, S); for (let i = 0; i < 46; i++) { const y = i / 46 * S, a = 6 + r() * 14, p = Math.floor(1 + r() * 3), fa = r() * 6; for (const [g, st, w] of [[f, css(.98 + r() * .04, .5, .16 + r() * .22, .75), 13], [q, `rgb(${150 + r() * 100 | 0},0,0)`.replace(/rgb\((\d+),0,0\)/, 'rgb($1,$1,$1)'), 9]]) { g.strokeStyle = st; g.lineWidth = w * k; g.beginPath(); for (let x = 0; x <= S; x += 8) g.lineTo(x, y + Math.sin(x / S * 6.2832 * p + fa) * a * k); g.stroke(); } } for (let i = 0; i < 9; i++) { let x = r() * S, y = 0; f.strokeStyle = css(h, .6, .32, .6); f.lineWidth = (2 + r() * 4) * k; f.beginPath(); f.moveTo(x, y); while (y < S) { x += (r() - .5) * 60 * k; y += 26 * k; f.lineTo(x, y); } f.stroke(); } }
  else if (tipo === 'circuiti') { f.fillStyle = css(h, .5, .07); f.fillRect(0, 0, S, S); const P = 32 * k; for (let i = 0; i < 80; i++) { let x = (r() * 16 | 0) * P + P / 2, y = (r() * 16 | 0) * P + P / 2; const st = css(h, .55, .20 + r() * .16); f.strokeStyle = st; f.lineWidth = 5 * k; q.strokeStyle = '#d0d0d0'; q.lineWidth = 5 * k; f.beginPath(); q.beginPath(); f.moveTo(x, y); q.moveTo(x, y); for (let j = 0; j < 4; j++) { const d = DIR[r() * 4 | 0], n = 1 + r() * 3 | 0; x += d[0] * P * n; y += d[1] * P * n; f.lineTo(x, y); q.lineTo(x, y); } f.stroke(); q.stroke(); f.fillStyle = '#c8a860'; f.beginPath(); f.arc(x, y, 7 * k, 0, 7); f.fill(); } for (let i = 0; i < 7; i++) { const w = (60 + r() * 90) * k, a = (40 + r() * 70) * k; pezzo(r() * (S - w), r() * (S - a), w, a, '#0b0c0e', 240, 4); } }
  else { f.fillStyle = css(h, .05, .26); f.fillRect(0, 0, S, S); for (let i = 0; i < 9000; i++) { const v = r() * 90 | 0; f.fillStyle = `rgba(${v},${v},${v},.22)`; f.fillRect(r() * S, r() * S, 2 * k, 2 * k); } for (const [x, y] of [[0, 0], [S / 2, 0], [0, S / 2], [S / 2, S / 2]]) { f.strokeStyle = 'rgba(0,0,0,.6)'; f.lineWidth = 5 * k; f.strokeRect(x, y, S / 2, S / 2); q.strokeStyle = '#202020'; q.lineWidth = 7 * k; q.strokeRect(x, y, S / 2, S / 2); for (const [a, e] of [[.2, .2], [.8, .2], [.2, .8], [.8, .8]]) { f.fillStyle = '#0a0a0a'; f.beginPath(); f.arc(x + a * S / 2, y + e * S / 2, 8 * k, 0, 7); f.fill(); q.fillStyle = '#000'; q.beginPath(); q.arc(x + a * S / 2, y + e * S / 2, 9 * k, 0, 7); q.fill(); } } }
  vecchio(f, r, S, tipo === 'piastrelle' ? .7 : 1);
  { const g = f.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.12, 'rgba(0,0,0,.10)'); g.addColorStop(.62, 'rgba(0,0,0,0)'); g.addColorStop(.86, 'rgba(4,2,4,.55)'); g.addColorStop(1, 'rgba(4,2,4,.92)'); f.fillStyle = g; f.fillRect(0, 0, S, S); }
  for (let i = 0; i < 26; i++) { const x = r() * S, l = (.08 + r() * .34) * S, g = f.createLinearGradient(0, S - l, 0, S); g.addColorStop(0, 'rgba(6,3,5,0)'); g.addColorStop(1, 'rgba(6,3,5,.7)'); f.fillStyle = g; f.fillRect(x, S - l, (2 + r() * 16) * k, l); }
  return [c, b];
}
/* la luce del neon che cade sul muro, e le scritte a bomboletta che brillano */
const SCRITTE = ['PUNK', 'NON MORTO', 'MORDI', 'NO!', 'CIAO ED', 'CREPA', '1977', 'KAOSS', 'SVEGLIA', 'OCCHIO'];
function luceMuro(a, r, S, scritta) {
  const c = tela(S), f = c.getContext('2d'), g = f.createLinearGradient(0, 0, 0, S), n1 = l => css(a.tinta, 1, .5, l), n2 = l => css(a.tinta2, 1, .5, l); f.fillStyle = '#000'; f.fillRect(0, 0, S, S);
  g.addColorStop(0, n1(.10)); g.addColorStop(.045, n1(.66)); g.addColorStop(.12, n1(.26)); g.addColorStop(.30, n1(.07)); g.addColorStop(.52, n1(0)); g.addColorStop(.80, n2(0)); g.addColorStop(.94, n2(.13)); g.addColorStop(1, n2(.42)); f.fillStyle = g; f.fillRect(0, 0, S, S);
  if (a.striscia) { const y = S * (a.striscia === 1 ? .60 : .70), z = a.striscia === 2; f.shadowColor = n2(1); f.shadowBlur = S * .06; f.strokeStyle = n2(1); f.lineWidth = S * .006; for (let i = 0; i < 2; i++) { f.beginPath(); for (let x = 0; x <= 8; x++) f.lineTo(x / 8 * S, y + (z ? (x % 2 ? -1 : 1) * S * .035 : 0)); f.stroke(); } f.shadowBlur = 0; }
  if (scritta) { f.save(); f.translate(S / 2, S * .40); f.rotate((r() - .5) * .3); const t = SCRITTE[r() * SCRITTE.length | 0]; f.textAlign = 'center'; f.textBaseline = 'middle'; let s = S * .34; do f.font = `900 ${s *= .94}px Impact,"Arial Narrow",sans-serif`; while (f.measureText(t).width > S * .86); f.shadowColor = n1(1); f.shadowBlur = S * .05; f.fillStyle = css(a.tinta, .9, .62, .9); f.fillText(t, 0, 0); f.shadowBlur = 0; f.fillStyle = css(a.tinta, .9, .6, .75); for (let i = 0; i < 9; i++) f.fillRect((r() - .5) * S * .7, s * .2, S * .008, r() * S * .22); f.restore(); }
  return c;
}
function pelleTerra(tipo, r, h, S) {
  const c = tela(S), f = c.getContext('2d'), k = S / 512; f.fillStyle = '#101012'; f.fillRect(0, 0, S, S);
  if (tipo === 'scacchi') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = (x + y) % 2; f.fillStyle = v ? css(h, .06, .34 + r() * .05) : css(h, .2, .05 + r() * .02); f.fillRect(x * S / 4 + k, y * S / 4 + k, S / 4 - 2 * k, S / 4 - 2 * k); }
  else if (tipo === 'grata') { f.fillStyle = '#060607'; f.fillRect(0, 0, S, S); f.strokeStyle = '#3e4046'; f.lineWidth = 9 * k; for (let i = 0; i <= 16; i++) { f.beginPath(); f.moveTo(i * S / 16, 0); f.lineTo(i * S / 16, S); f.stroke(); } f.lineWidth = 14 * k; for (let i = 0; i <= 4; i++) { f.beginPath(); f.moveTo(0, i * S / 4); f.lineTo(S, i * S / 4); f.stroke(); } }
  else if (tipo === 'denti') { f.fillStyle = '#1a0b0c'; f.fillRect(0, 0, S, S); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { f.fillStyle = css(.11, .22, .30 + r() * .16); f.beginPath(); f.roundRect(x * S / 8 + 5 * k, y * S / 8 + 5 * k, S / 8 - 10 * k, S / 8 - 10 * k, 18 * k); f.fill(); f.fillStyle = 'rgba(30,8,6,.5)'; f.fillRect(x * S / 8 + S / 16 - 2 * k, y * S / 8 + 18 * k, 4 * k, S / 8 - 36 * k); } }
  else { for (let i = 0; i < 14000; i++) { const v = 20 + r() * 70 | 0; f.fillStyle = `rgba(${v},${v},${v + 4},.4)`; f.fillRect(r() * S, r() * S, 2.4 * k, 2.4 * k); } f.strokeStyle = 'rgba(0,0,0,.8)'; for (let i = 0; i < 5; i++) { f.lineWidth = (1 + r() * 3) * k; let x = r() * S, y = r() * S; f.beginPath(); f.moveTo(x, y); for (let j = 0; j < 9; j++) f.lineTo(x += (r() - .5) * 90 * k, y += (r() - .5) * 90 * k); f.stroke(); } }
  vecchio(f, r, S, .8); return c;
}

/* I MANIFESTI: otto, su una tela sola. I disegni sono quelli del sito; finche' non arrivano c'e' solo la carta */
const OPERE = ['3', '9', '13', '10', '5', '11', '14', '12'], PAROLE = ['MORDI', 'KAOSS', 'NON DORMIRE', 'CHI TI GUARDA?', 'DENTI DA LATTE', 'NO FUTURO', 'SVEGLIA ED', 'ANCHE I CONIGLI'];
function manifesti(poi) {
  const w = 256, h = 352, c = tela(w * 4, h * 2), f = c.getContext('2d');
  function uno(i, im) {
    const r = dado(77 + i * 131), x0 = i % 4 * w, y0 = (i >> 2) * h, carta = ['#d9cdb0', '#a5130e', '#0e0b0b', '#d8b32a', '#d9cdb0', '#0e0b0b', '#a5130e', '#cfc4aa'][i], ink = carta === '#0e0b0b' || carta === '#a5130e' ? '#efe4c8' : '#0d0a0a'; f.save(); f.beginPath(); f.rect(x0, y0, w, h); f.clip(); f.clearRect(x0, y0, w, h); f.translate(x0, y0); f.fillStyle = carta; f.fillRect(6, 6, w - 12, h - 12); f.fillStyle = '#060404'; f.fillRect(16, 16, w - 32, 236);
    if (im) { const A = (w - 32) / 236, a = im.width / im.height; let sw = im.width, sh = im.height; if (a > A) sw = sh * A; else sh = sw / A; f.drawImage(im, (im.width - sw) * .5, (im.height - sh) * .28, sw, sh, 16, 16, w - 32, 236); }
    f.fillStyle = ink; f.textAlign = 'center'; f.textBaseline = 'alphabetic'; let d = 74; do f.font = `900 ${d -= 2}px Impact,"Arial Narrow",sans-serif`; while (f.measureText(PAROLE[i]).width > w - 30 && d > 16); f.fillText(PAROLE[i], w / 2, 300 + d * .12); f.fillRect(16, 322, w - 32, 4);
    for (let k = 0; k < 260; k++) { f.fillStyle = r() < .5 ? `rgba(10,6,6,${r() * .3})` : `rgba(240,230,210,${r() * .12})`; f.fillRect(r() * w, r() * h, r() * 22, 1 + r() * 2); } for (let k = 0; k < 4; k++) { const x = r() * w, g = f.createLinearGradient(x, 0, x + 14, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.34)'); g.addColorStop(.55, 'rgba(255,250,235,.20)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.fillRect(x, 0, 14, h); }
    // gli strappi: gli angoli e i bordi se ne sono andati
    f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000'; for (const [x, y, q] of [[0, 0, 26], [w, 0, 40 * r()], [0, h, 60 * r()], [w, h, 34 + r() * 60]]) { f.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, e = q * (.6 + r() * .8); f.lineTo(x + Math.cos(a) * e, y + Math.sin(a) * e); } f.fill(); } for (let k = 0; k < 40; k++) { const s = r() * 4 | 0, t = r(); f.beginPath(); f.ellipse(s < 2 ? t * w : s === 2 ? 4 : w - 4, s < 2 ? (s ? h - 4 : 4) : t * h, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7); f.fill(); } if (r() < .7) { f.beginPath(); f.moveTo(w * (.5 + r() * .4), h); f.lineTo(w * (.55 + r() * .2), h * (.55 + r() * .3)); f.lineTo(w, h * (.6 + r() * .2)); f.lineTo(w, h); f.fill(); } f.restore();
  }
  OPERE.forEach((_, i) => uno(i)); Promise.all(OPERE.map(async (o, i) => { try { const im = new Image(); im.src = new URL(`../opere/telefono/${o}.webp`, import.meta.url).href; await im.decode(); uno(i, im); } catch (e) { } })).then(poi); return c;
}
/* le pozzanghere: nero = si vede sotto, bianco = asfalto asciutto */
function pozze(S) { const c = tela(S), f = c.getContext('2d'), r = dado(4242); f.fillStyle = '#e2e2e2'; f.fillRect(0, 0, S, S); for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, q = S * (.05 + r() * .13); for (const [a, b] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { f.save(); f.translate(x + a, y + b); f.rotate(i); f.scale(1, .45 + (i % 5) * .11); const g = f.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgba(70,70,70,.95)'); g.addColorStop(.62, 'rgba(78,78,78,.85)'); g.addColorStop(.86, 'rgba(120,120,120,.35)'); g.addColorStop(1, 'rgba(140,140,140,0)'); f.fillStyle = g; f.fillRect(-q, -q, q * 2, q * 2); f.restore(); } } return c; }

/* un occhio disegnato: serve ai nemici, alle palle grandi e al cielo */
export function occhioTela(h, S = 256, rosso = .5, spento = false) {
  const c = tela(S * 2, S), f = c.getContext('2d'), r = dado(h * 9999 + 7 | 0); f.fillStyle = spento ? '#2a3bd0' : '#efe6d8'; f.fillRect(0, 0, S * 2, S);
  const X = S * .5, Y = S * .5;   // l'iride guarda +z (u = 0,25 sulla sfera)
  f.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = r() * 6.283; let d = S * (.95 - r() * .3), n = a; f.strokeStyle = `rgba(${spento ? '190,210,255' : '176,20,16'},${.12 + r() * rosso * .6})`; f.lineWidth = S * (.002 + r() * .007); f.beginPath(); f.moveTo(X + Math.cos(n) * d, Y + Math.sin(n) * d); for (let j = 0; j < 7; j++) { d -= S * .07 * r() * 1.6; n += (r() - .5) * .3; f.lineTo(X + Math.cos(n) * d, Y + Math.sin(n) * d); } f.stroke(); }
  { const g = f.createRadialGradient(X, Y, S * .16, X, Y, S * .62); g.addColorStop(0, 'rgba(60,10,8,0)'); g.addColorStop(.55, spento ? 'rgba(10,16,70,.30)' : 'rgba(90,14,10,.26)'); g.addColorStop(1, spento ? 'rgba(4,6,40,.85)' : 'rgba(30,4,6,.86)'); f.fillStyle = g; f.fillRect(0, 0, S * 2, S); }
  const R = S * (spento ? .10 : .235), g = f.createRadialGradient(X, Y, R * .3, X, Y, R); g.addColorStop(0, css(h, 1, .62)); g.addColorStop(.7, css(h, .95, .38)); g.addColorStop(1, css(h, .9, .10)); f.fillStyle = g; f.beginPath(); f.arc(X, Y, R, 0, 7); f.fill();
  for (let i = 0; i < 90; i++) { const a = r() * 6.283; f.strokeStyle = css(h + (r() - .5) * .08, 1, .3 + r() * .5, .5); f.lineWidth = S * .004; f.beginPath(); f.moveTo(X + Math.cos(a) * R * .42, Y + Math.sin(a) * R * .42); f.lineTo(X + Math.cos(a) * R * .95, Y + Math.sin(a) * R * .95); f.stroke(); }
  f.strokeStyle = 'rgba(8,3,4,.92)'; f.lineWidth = R * .13; f.beginPath(); f.arc(X, Y, R * .97, 0, 7); f.stroke(); f.fillStyle = '#050304'; f.beginPath(); f.arc(X, Y, R * (spento ? .3 : .44), 0, 7); f.fill(); f.fillStyle = 'rgba(255,255,255,.9)'; f.beginPath(); f.arc(X - R * .3, Y - R * .34, R * .15, 0, 7); f.fill();
  return c;
}

export function creaMondo(hi) {
  const g = new T.Group(), S = hi ? 1024 : 512, uT = { value: 0 }, uFesta = { value: 0 }, uFame = { value: 0 };
  const M = {
    muro: new T.MeshStandardMaterial({ map: tex(tela(4)), bumpMap: tex(tela(4), false), bumpScale: 2.2, emissive: 0xffffff, emissiveMap: tex(tela(4)), roughness: .62, metalness: .12 }),
    scritto: null,
    terra: new T.MeshStandardMaterial({ map: tex(tela(4)), emissive: 0xffffff, emissiveMap: tex(tela(4)), roughness: .26, metalness: .25, transparent: true, alphaMap: tex(pozze(512), false) }),
    tetto: new T.MeshStandardMaterial({ map: tex(tela(4)), emissive: 0xffffff, emissiveMap: tex(tela(4)), roughness: .9 }),
    neon: new T.MeshBasicMaterial({ color: 0xffffff }), neon2: new T.MeshBasicMaterial({ color: 0xffffff }),
    ferro: new T.MeshStandardMaterial({ color: 0x24242a, roughness: .38, metalness: .7, emissive: 0x050507 }), buio: new T.MeshBasicMaterial({ color: 0x030204 }), carta: null, lampada: new T.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false })
  };
  M.scritto = M.muro.clone(); M.scritto.map = M.muro.map; M.scritto.bumpMap = M.muro.bumpMap; M.scritto.emissiveMap = tex(tela(4));
  { const t = tex(manifesti(() => { t.needsUpdate = true; })); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; M.carta = new T.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .92, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .16 }); }
  const bagliore = (() => { const c = tela(64), f = c.getContext('2d'), q = f.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.25, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = q; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  /* i denti: una corona con quattro punte e due radici; girano piano, tutti insieme, nel vertex shader */
  const dG = (() => { const p = new T.SphereGeometry(1, hi ? 14 : 11, hi ? 10 : 8), a = p.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const q = Math.pow(Math.max(Math.abs(x), Math.abs(z), .001) / Math.max(Math.hypot(x, z), .001), .8); x /= q; z /= q; if (y > .2) y = .55 + .16 * Math.cos(x * 4.2) * -1 * Math.cos(z * 4.2) * -1 - .12 * (x * x + z * z) + (Math.abs(x) + Math.abs(z)) * .10; if (y < -.1) { const lato = x >= 0 ? 1 : -1, k = Math.min(1, (-y - .1) / .9); y = -.1 - k * 1.25; x = x * (1 - k * .55) + lato * k * .34; z *= 1 - k * .62; } a.setXYZ(i, x * .105, y * .115, z * .095); } p.computeVertexNormals(); return p; })();
  const dM = new T.MeshStandardMaterial({ color: 0xfff4dc, roughness: .22, metalness: .02, emissive: 0xffe2a8, emissiveIntensity: .42 });
  dM.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;mat2 gira(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat fa=instanceMatrix[3].x*1.7+instanceMatrix[3].z;objectNormal.xz=gira(uT*1.6+fa)*objectNormal.xz;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz=gira(uT*1.6+fa)*transformed.xz;transformed.y+=.05*sin(uT*2.4+fa);'); };
  /* il cielo: sfumatura, stelle, la citta' lontana con le finestre accese */
  const cU = { uT, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uFame }, cielo = muto(new T.Mesh(new T.SphereGeometry(170, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: cU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform float uT,uFame;uniform vec3 uA,uB;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.z,v.x)/6.28318+.5;vec3 A=mix(uA,vec3(.9,.03,.02),uFame),c=mix(A*.26,vec3(.004,.003,.009),smoothstep(-.02,.46,abs(y)));
    vec2 q=v.xz/max(.12,y+.12);float f=n(q*1.6+uT*.03)*.6+n(q*4.1-uT*.05)*.4;c+=mix(uB,A,f)*smoothstep(.48,.86,f)*.12*smoothstep(0.,.25,abs(y));
    vec2 s=vec2(a*420.,y*150.);float e=h(floor(s));c+=step(.988,e)*smoothstep(.45,.0,length(fract(s)-.5))*(.5+.5*sin(uT*3.+e*900.))*smoothstep(.05,.3,y);
    float k=floor(a*110.),alt=.085+.20*h(vec2(k,3.))*h(vec2(floor(a*22.),8.))+.03*h(vec2(k,5.));if(abs(y)<alt){vec2 w=vec2(fract(a*110.)*5.,y*170.);float ac=step(.70,h(floor(w)+k*7.))*step(.25,fract(w.x))*step(.35,fract(w.y));c=A*.05+ac*mix(uB,vec3(1.,.75,.4),h(vec2(k,1.)))*.5;}
    gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }))); cielo.renderOrder = -5; g.add(cielo);
  /* L'OCCHIO nel cielo: ti segue; quando sei tu il predatore si spalanca e diventa rosso */
  const oU = { uT, uP: { value: new T.Vector2() }, uC: { value: new T.Color() }, uFame, uApre: { value: 1 } }, occhio = muto(new T.Mesh(new T.PlaneGeometry(74, 44), new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: oU, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float uT,uFame,uApre;uniform vec2 uP;uniform vec3 uC;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 p=u*vec2(1.68,1.);float w=1.-pow(abs(u.x),2.2),ap=uApre*(.62+.2*uFame),su=w*ap,giu=-w*ap*.72,den=smoothstep(0.,.03,su-p.y)*smoothstep(0.,.03,p.y-giu)*step(abs(u.x),1.);
    vec2 q=p-uP*vec2(.55,.22);float r=length(q),a=atan(q.y,q.x);vec3 C=mix(uC,vec3(1.,.08,.03),uFame);vec3 c=vec3(.78,.72,.66)*(1.-.45*r);c=mix(c,vec3(.6,.05,.04),smoothstep(.62,.8,n(vec2(a*7.,r*3.)))*smoothstep(.35,1.1,r));
    float R=.42;float fi=n(vec2(a*16.,r*5.-uT*.2));c=mix(c,C*(.5+fi*.9)*(1.15-r/R*.6),smoothstep(R,R-.03,r));c*=1.-.8*smoothstep(.05,.0,abs(r-R));float P=mix(.16,.07,uFame);c=mix(c,vec3(.0),smoothstep(P+.02,P,r));c+=smoothstep(.06,.02,length(q-vec2(-.13,.14)))*.9;c*=.35+.65*smoothstep(.0,.25,su-p.y);
    float al=exp(-9.*max(0.,max(p.y-su,giu-p.y)))*w;vec3 o=mix(C*.7,c*.85,den);gl_FragColor=vec4(o,max(den*.95,al*.42));\n#include <colorspace_fragment>\n}` }))); occhio.renderOrder = -4; g.add(occhio); const occhioS = muto(new T.Mesh(occhio.geometry, occhio.material)); occhioS.renderOrder = -4; g.add(occhioS);
  /* i portali ai due capi del tunnel */
  const pM = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uT, uA: cU.uA, uB: cU.uB }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT;uniform vec3 uA,uB;void main(){float r=length(u),a=atan(u.y,u.x);float s=.5+.5*sin(a*3.+9./(r+.18)-uT*5.);gl_FragColor=vec4(mix(uA,uB,s)*(.15+1.1*s*r),1.);\n#include <colorspace_fragment>\n}' });
  const portali = [0, 1].map(() => { const p = muto(new T.Mesh(new T.PlaneGeometry(1, 1), pM)); p.rotation.y = Math.PI / 2; g.add(p); return p; });
  /* le luci: sempre lo stesso numero, cosi' niente si ricompila */
  const cielL = new T.HemisphereLight(0xffffff, 0x101018, .8), mia = new T.PointLight(0xffe8d0, 9, 12, 1.4), altre = [0, 1].map(() => new T.PointLight(0xffffff, 0, 9, 1.4)); g.add(cielL, mia, ...altre);
  let liv = null; const D = new T.Object3D(), via = [];
  const metti = (mat, F) => { for (const [k, c] of Object.entries(F)) { const v = mat[k]; const t = tex(c, k !== 'bumpMap'); mat[k] = t; if (k === 'map' || k === 'emissiveMap') t.repeat.copy(v.repeat); via.push(t); v.dispose(); } };

  function costruisci(L, a) {
    if (liv) { liv.traverse(o => { if (o.userData.specchio) return; if (o.isInstancedMesh) o.dispose(); if (o.isPoints) o.material.dispose(); if (o.geometry && o.geometry !== dG) o.geometry.dispose(); }); g.remove(liv); }
    liv = new T.Group(); g.add(liv);
    const r = dado(a.seme ^ 0x5bd1e995), { N, g: P } = L, m = N >> 1, H = a.alto, X = x => (x - m) * C, muro = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? !(y === L.tunnel) : !!P[y][x];
    // le pelli
    const [c, b] = pelleMuro(a.muro, r, a.muro === 'carne' ? .98 : a.tinta2, S), t1 = tex(c), t2 = tex(b, false), vecchie = [M.muro.map, M.muro.bumpMap];
    M.muro.map = M.scritto.map = t1; M.muro.bumpMap = M.scritto.bumpMap = t2; vecchie.forEach(t => t.dispose());
    metti(M.muro, { emissiveMap: luceMuro(a, r, S / 2, false) }); metti(M.scritto, { emissiveMap: luceMuro(a, r, S, true) });
    M.neon.color.copy(col(a.tinta, 1, .56)); M.neon2.color.copy(col(a.tinta2, 1, .54)); cU.uA.value.copy(col(a.tinta, 1, .5)); cU.uB.value.copy(col(a.tinta2, 1, .5)); oU.uC.value.copy(col(a.tinta2, 1, .5)); cielL.color.copy(col(a.tinta, .5, .72)); cielL.groundColor.copy(col(a.tinta2, .6, .16));
    // le facce dei muri che si vedono, una lista per i lisci e una per gli scritti; dove passa il neon e dove stanno gli spigoli
    const F = [[], []], lati = [], G = [[], []], U = [[], []], facce = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!P[y][x]) for (const [dx, dy] of DIR) {
      if (!muro(x + dx, y + dy)) continue; const cx = X(x) + dx * C / 2, cz = X(y) + dy * C / 2, tx = -dy, tz = dx, h = C / 2;   // la faccia guarda verso la cella
      const k = r() < .06 ? 1 : 0, A = [cx - tx * h, cz - tz * h], B = [cx + tx * h, cz + tz * h];
      F[k].push(A[0], 0, A[1], B[0], 0, B[1], B[0], H, B[1], A[0], 0, A[1], B[0], H, B[1], A[0], H, A[1]); for (let i = 0; i < 6; i++) G[k].push(-dx, 0, -dy); U[k].push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); lati.push([cx - dx * .03, cz - dy * .03, dx ? 1 : 0, dx, dy]); if (!k) facce.push([cx, cz, tx, tz, -dx, -dy]);
    }
    F.forEach((p, k) => { if (!p.length) return; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(G[k], 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U[k], 2)); const o = new T.Mesh(q, k ? M.scritto : M.muro); o.name = 'muri'; liv.add(o); });
    const tanti = (geo, mat, n, fn) => { const o = muto(new T.InstancedMesh(geo, mat, n)); for (let i = 0; i < n; i++) { D.position.set(0, 0, 0); D.rotation.set(0, 0, 0); D.scale.setScalar(1); fn(i); D.updateMatrix(); o.setMatrixAt(i, D.matrix); } o.frustumCulled = false; liv.add(o); return o; };
    // i tubi al neon: uno in cima e uno per terra, come il bordo dei muri del Pac-Man vero
    const alti = tanti(new T.CylinderGeometry(.020, .020, C, 6, 1, true).rotateZ(Math.PI / 2), M.neon, lati.length, i => { const l = lati[i]; D.position.set(l[0], H - .13, l[1]); D.rotation.y = l[2] ? Math.PI / 2 : 0; });
    tanti(new T.CylinderGeometry(.014, .014, C, 5, 1, true).rotateZ(Math.PI / 2), M.neon2, lati.length, i => { const l = lati[i]; D.position.set(l[0], .05, l[1]); D.rotation.y = l[2] ? Math.PI / 2 : 0; }); alti.name = 'neon'; { const k = new T.Color(); lati.forEach((_, i) => { const v = r(); k.setScalar(v < .07 ? .03 : v < .16 ? .35 : 1.25); alti.setColorAt(i, k); }); }
    // la cimasa: il muro ha uno spessore, e in cima e' nero
    tanti(new T.BoxGeometry(C, .10, .14), M.ferro, lati.length, i => { const l = lati[i]; D.position.set(l[0] + l[3] * .02, H - .03, l[1] + l[4] * .02); D.rotation.y = l[2] ? Math.PI / 2 : 0; });
    // i manifesti: uno ogni sette facce, a volte due uno sull'altro
    { const p = [], n = [], u = [], ix = []; facce.forEach(q => { if (r() > .24) return; for (let v = 0, k = r() < .3 ? 2 : 1; v < k; v++) { const [cx, cz, tx, tz, nx, nz] = q, w = 1.02 + r() * .36, h = w * 1.375, st = (r() - .5) * .16, cs = Math.cos(st), sn = Math.sin(st), ox = (r() - .5) * .7, oy = 1.42 + (r() - .5) * .34, e = .014 + v * .008, i = r() * 8 | 0, b = p.length / 3; for (const [a, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = a * w / 2, Y = z * h / 2, A = X * cs - Y * sn + ox, B = X * sn + Y * cs + oy; p.push(cx + tx * A + nx * e, B, cz + tz * A + nz * e); n.push(nx, 0, nz); u.push((i % 4 + (a + 1) / 2 * .996 + .002) / 4, 1 - ((i >> 2) + (1 - z) / 2 * .996 + .002) / 2); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } }); if (p.length) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); q.setIndex(ix); const o = muto(new T.Mesh(q, M.carta)); o.name = 'manifesti'; liv.add(o); } }
    // i cavi fra un muro e l'altro: scarpe appese, lampadine
    if (!a.soffitto) { const L2 = [], bul = []; for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { if (P[y][x] || r() > .17) continue; const oriz = muro(x - 1, y) && muro(x + 1, y), vert = muro(x, y - 1) && muro(x, y + 1); if (!oriz && !vert) continue; const X0 = X(x), Z0 = X(y), h = H - .25 - r() * .5, cala = .16 + r() * .22, of = (r() - .5) * 1.4, pt = []; for (let i = 0; i <= 8; i++) { const k = i / 8 - .5, yy = h - cala * (1 - 4 * k * k); pt.push(oriz ? new T.Vector3(X0 + k * C, yy, Z0 + of) : new T.Vector3(X0 + of, yy, Z0 + k * C)); } L2.push(new T.TubeGeometry(new T.CatmullRomCurve3(pt), 10, .011, 4)); const m0 = pt[4]; if (r() < .45) { for (const s of [-1, 1]) { const gi = r() * 6, l = .28 + r() * .16, fx = oriz ? s * .07 : 0, fz = oriz ? 0 : s * .07; L2.push(new T.CylinderGeometry(.005, .005, l, 3).translate(m0.x + fx, m0.y - l / 2, m0.z + fz)); const sc = mergeGeometries([new T.SphereGeometry(1, 8, 6).scale(.052, .045, .125).translate(0, -.03, .035), new T.CylinderGeometry(.045, .05, .10, 8).translate(0, .03, -.045)]); L2.push(sc.rotateX(.9).rotateY(gi).translate(m0.x + fx, m0.y - l - .03, m0.z + fz)); } } else if (r() < .6) { L2.push(new T.CylinderGeometry(.006, .006, .30, 3).translate(m0.x, m0.y - .15, m0.z)); L2.push(new T.CylinderGeometry(.03, .035, .07, 6).translate(m0.x, m0.y - .32, m0.z)); bul.push([m0.x, m0.y - .39, m0.z]); } }
      if (L2.length) { const o = muto(new T.Mesh(mergeGeometries(L2.map(q => { q.deleteAttribute('uv'); return q.index ? q.toNonIndexed() : q; })), M.buio)); liv.add(o); } if (bul.length) { tanti(new T.SphereGeometry(.045, 8, 6), M.lampada, bul.length, i => D.position.set(...bul[i])); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(bul.flat(), 3)); const o = muto(new T.Points(q, new T.PointsMaterial({ map: bagliore, color: 0xffb060, size: 1.5, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }))); o.renderOrder = 3; liv.add(o); } }
    // gli spigoli tondi, con le borchie
    const sp = []; for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { const n = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].filter(q => q[0] < 0 || q[1] < 0 || q[0] >= N || q[1] >= N || P[q[1]][q[0]]).length; if (n === 1) sp.push([(x - m - .5) * C, (y - m - .5) * C]); }
    if (sp.length) { tanti(new T.CylinderGeometry(.065, .075, H + .06, 8, 1, true).translate(0, (H + .06) / 2, 0), M.ferro, sp.length, i => D.position.set(sp[i][0], 0, sp[i][1])); tanti(new T.ConeGeometry(.10, .50, 7, 1, true).translate(0, H + .28, 0), M.ferro, sp.length, i => D.position.set(sp[i][0], 0, sp[i][1])); tanti(new T.TorusGeometry(.085, .012, 4, 9).rotateX(Math.PI / 2), M.neon2, sp.length, i => D.position.set(sp[i][0], H - .5, sp[i][1])); }
    if (a.spine && !a.soffitto) { const Q = 4; tanti(new T.ConeGeometry(.085, .46, 5, 1, true), M.ferro, lati.length * Q, i => { const l = lati[i / Q | 0], e = (i % Q + .5) / Q - .5; D.position.set(l[0] + l[3] * .12 + (l[2] ? 0 : e * C), H + .2, l[1] + l[4] * .12 + (l[2] ? e * C : 0)); D.rotation.set(-l[4] * .3, 0, l[3] * .3); }); }
    // la luce che i neon buttano per terra (e sul soffitto): si disegna una volta, sfocata
    const px = hi ? 40 : 24, lu = tela(N * px), f = lu.getContext('2d'); f.fillStyle = '#000'; f.fillRect(0, 0, N * px, N * px);
    for (const [tinta, w, sf, al] of [[a.tinta2, .10, .55, .85], [a.tinta, .05, 1.1, .5]]) { f.strokeStyle = f.shadowColor = css(tinta, 1, .5, al); f.shadowBlur = px * sf; f.lineWidth = px * w; for (const l of lati) { const x = (l[0] / C + m + .5) * px, y = (l[1] / C + m + .5) * px, h = px / 2; f.beginPath(); f.moveTo(l[2] ? x : x - h, l[2] ? y - h : y); f.lineTo(l[2] ? x : x + h, l[2] ? y + h : y); f.stroke(); } }
    const [tx, ty] = L.tana, gr = f.createRadialGradient((tx + .5) * px, (ty + .5) * px, 0, (tx + .5) * px, (ty + .5) * px, px * 1.7); f.shadowBlur = 0; gr.addColorStop(0, css(a.tinta, 1, .6, .8)); gr.addColorStop(1, css(a.tinta, 1, .5, 0)); f.fillStyle = gr; f.fillRect(0, 0, N * px, N * px);
    metti(M.terra, { map: pelleTerra(a.terra, r, a.tinta2, S), emissiveMap: lu }); M.terra.map.repeat.set(N, N); M.terra.emissiveMap.repeat.set(1, 1); M.terra.alphaMap.repeat.set(N / 5, N / 5);
    const terra = new T.Mesh(new T.PlaneGeometry(N * C, N * C).rotateX(-Math.PI / 2), M.terra); terra.name = 'terra'; terra.renderOrder = 1; liv.add(terra);
    if (a.soffitto) { metti(M.tetto, { map: pelleTerra(a.muro === 'carne' ? 'denti' : 'grata', r, a.tinta, S / 2), emissiveMap: lu }); M.tetto.map.repeat.set(N, N); M.tetto.emissiveMap.repeat.set(1, 1); const te = muto(new T.Mesh(new T.PlaneGeometry(N * C, N * C).rotateX(Math.PI / 2), M.tetto)); te.position.y = H; te.scale.z = -1; te.material.side = T.DoubleSide; liv.add(te); }
    cielo.visible = occhio.visible = !a.soffitto;
    portali.forEach((p, i) => { p.position.set((i ? 1 : -1) * (m + .5) * C, H / 2, X(L.tunnel)); p.scale.set(C, H, 1); });
    // la tana: un tombino acceso
    const ta = muto(new T.Mesh(new T.RingGeometry(.7, 1.05, 32).rotateX(-Math.PI / 2), M.neon)); ta.position.set(X(tx), .02, X(ty)); liv.add(ta);
    // i denti
    const denti = tanti(dG, dM, L.denti.length, i => { D.position.set(X(L.denti[i][0]), .95, X(L.denti[i][1])); }); D.scale.setScalar(0); D.updateMatrix(); const zero = D.matrix.clone();
    M_.denti = { togli(i) { denti.setMatrixAt(i, zero); denti.instanceMatrix.needsUpdate = true; } };
    // lo specchio: tutto quello che c'e' in questo livello, capovolto sotto la terra bagnata. Le forme e le materie sono le stesse, costa pochi disegni
    { const sp2 = new T.Group(); sp2.scale.y = -1; for (const o of [...liv.children]) { if (o === terra || o === ta || !o.isMesh || o.geometry.type === 'RingGeometry') continue; let k; if (o.isInstancedMesh) { k = new T.InstancedMesh(o.geometry, o.material, o.count); k.instanceMatrix = o.instanceMatrix; k.instanceColor = o.instanceColor; k.frustumCulled = false; } else k = new T.Mesh(o.geometry, o.material); k.position.copy(o.position); k.scale.copy(o.scale); k.userData.specchio = true; sp2.add(muto(k)); } liv.add(sp2); }
    occhio.position.set(0, 46, -112); if (L.partenza[1] < m) occhio.position.z *= -1; occhio.lookAt(0, 0, 0); occhioS.position.copy(occhio.position).setY(-46); occhioS.quaternion.copy(occhio.quaternion); occhioS.rotation.x *= -1; occhioS.scale.y = -1; occhioS.visible = occhio.visible; M_.H = H; M_.X = X; M_.a = a;
  }
  let batte = 0;
  const M_ = {
    g, costruisci, mia, altre, uFame, M, X: null, H: 3, denti: null, a: null,
    anima(t, dt, p, fame, festa) {
      uT.value = t; uFame.value += (fame - uFame.value) * Math.min(1, dt * 4); mia.position.set(p.x, 2, p.z); cielo.position.set(p.x, 0, p.z);
      const k = festa > 0 ? (Math.sin(t * 26) > 0 ? 2.6 : .25) : 1 + .10 * Math.sin(t * 3) - (Math.random() < .012 ? .4 : 0); M.muro.emissiveIntensity = M.scritto.emissiveIntensity = k * (1 + uFame.value * .4); M.terra.emissiveIntensity = .42 * k; M.tetto.emissiveIntensity = .5 * k;
      if (festa > 0) { M.neon.color.setHSL(t * 2 % 1, 1, .56); M.neon2.color.setHSL((t * 2 + .5) % 1, 1, .54); }
      oU.uP.value.set(Math.sin(t * .4) * .3 - Math.max(-1, Math.min(1, p.x / 26)) * -.7, -.45 + .15 * Math.sin(t * .7)); if ((batte -= dt) < 0) batte = 3 + Math.random() * 5; oU.uApre.value = batte < .22 ? Math.abs(batte / .11 - 1) : 1;
    }
  };
  return M_;
}
