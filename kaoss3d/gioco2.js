/* =========================================================
   GIOCO 2 — LUCIDUS (bottone 2 dell'ascensore).
   Le porte si aprono sull'atrio della Lucidus Company: il bancone
   dello spaccio, il commesso (un uomo lampadina verde, col grembiule),
   gli scaffali pieni di lampade. Fuori dall'atrio comincia il
   labirinto: stanze da 8 metri che non finiscono mai (studi
   televisivi morti, cliniche, uffici, magazzini, rovine), costruite
   mentre cammini e smontate quando te ne vai.

   I muri sono fatti di blocchi: si spaccano uno per uno, coi colpi,
   con la mazza, con le granate; quello che resta senza appoggio crolla.
   Si sopravvive a ONDATE di uomini lampadina, di sei razze (il
   camminatore, lo strisciante, il corridore, il kamikaze con la pancia
   che brucia, il lanciatore di lampadine, il bruto che sfonda i muri).
   Le braccia e le gambe si staccano a pezzi; la lampadina prima si
   incrina, poi si spacca.

   IL SUPERMERCATO E LA DIFESA (aggiunti dopo): l'atrio e' un supermercato
   pieno di roba, e chi vende e' L'UOMO LANTERNA (la testa e' una lanterna
   con la fiamma verde). Vende armi, e le difese: sacchi di sabbia (B per
   sceglierli, V per metterli), mattoni che rifanno i muri rotti e chiudono
   le porte, torrette che sparano da sole (si riprendono e si spostano),
   trappole a punte, buche, robot che ti seguono. Le ondate arrivano ogni
   2 minuti, che tu abbia finito o no, sempre di piu'. Alcuni si arrampicano
   (camminano sul soffitto, scavalcano i sacchi). Piu' ti allontani dal
   supermercato, piu' il labirinto e' corrotto: sangue, organi sui pilastri,
   budella che pendono, e infine le stanze di carne. Piu' le ondate vanno
   avanti, piu' gli uomini lampadina sono orribili: carne viva, tumori, denti.

   ALLA LUNGA (lucidus-ondate.js): dalla sesta ondata la ditta da' ordini
   (senza corrente, lo sciame, le tute corazzate…), dalla dodicesima due per
   volta, poi tre. Imparano da come giochi. I tuoi robot (automi.js) salgono
   di grado, cadono e si rialzano, prendono ordini (H: seguimi / resta qui).

   Ogni morto lascia lampade: sono la moneta. Allo spaccio il commesso
   le cambia in armi, colpi, vita, la torcia grande e la mappa (che si
   disegna da sola dove sei passato). Più ne spegni, più roba si sblocca.
   ========================================================= */
import { luceLucidus, REPARTI, frigoTela, insegnaTela } from './lucidus-luce.js?v=3';
import { fossa, colma, fossaM, bordo, RMAX, sarta } from './lucidus-suolo.js?v=2';   // il pavimento si rompe: il buco vero
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { armeria, effetti, COLORI } from './guerra.js';
import { nastri, partitura } from './segnale.js?v=2';
import { falcata } from './passi.js?v=1';
import { creaGiocatore } from './notte04/giocatore.js?v=5';   // si corre, si salta e si scatta come nel mondo fuori: lo stesso motore
import { riflessiArma } from './notte04/riflessi.js?v=2';
import { curva as difficolta, ORDINI, ordini, studia, carezza, GRADI } from './lucidus-ondate.js?v=1';   // quanto diventa difficile
import { leggiConto, scriviConto } from './missioni.js';   // il conto Lucidus: le lampade che restano fra una partita e l'altra (e lo sportello in citta')
/* I MODELLI BELLI: chi ha scaricato il pacchetto dal fattorino (pacco.js) vede i robot e i nemici rifatti
   (automi.js, lucidus-nemici.js) e le superfici vere: ruggine, graffi, sporco (lucidus-vesti.js). Chi non
   l'ha scaricato gioca con quelli base, a tinta unita, che stanno in questo file */
const scaricato = (() => { try { return localStorage.getItem('kaoss/pacco') === 'si'; } catch (e) { return false; } })();
const [AU, NE, VE] = scaricato ? await Promise.all([import('./automi.js?v=1'), import('./lucidus-nemici.js?v=1'), import('./lucidus-vesti.js?v=1')]).catch(() => []) : [];

export const Y = -520;
const RECORD = 'kaoss/lucidus-record';
const STENCIL = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
const H = 3.6, HC = 3.2, T = 0.3;   // l'altezza dei muri, il controsoffitto, lo spessore
const INCHIOSTRO = [[0.012, 0.011, 0.01], [0.03, 0.026, 0.02], [0.06, 0.05, 0.03]];
const VETRO = [[1, 0.95, 0.8], [0.9, 0.9, 0.85], [1, 0.75, 0.35]];
const LEGNO = [[0.35, 0.24, 0.14], [0.5, 0.36, 0.22], [0.25, 0.17, 0.1]];
const INTONACO = [[0.62, 0.6, 0.55], [0.5, 0.48, 0.44], [0.72, 0.7, 0.64]];
const MATTONE = [[0.45, 0.22, 0.15], [0.55, 0.3, 0.2], [0.6, 0.58, 0.52]];

/* ---------------- gli attrezzi ---------------- */
// le tele passano dal forno (stanza/tex.js): fatte sempre nello stesso ordine, sul telefono arrivano gia' cotte
const tela = (w, h) => canvas(w, h);
const texDi = (c, rep, colore = true) => toTex(c, colore, rep);
// le coordinate della texture prese dal mondo: i muri, i pavimenti, i pezzi rotti combaciano
function uvMondo(geo, su, sv, vAlt) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    if (ny > nx && ny > nz) { uv[i * 2] = x * su; uv[i * 2 + 1] = z * su; }
    else { uv[i * 2] = (nx > nz ? z : x) * su; uv[i * 2 + 1] = vAlt ? y / vAlt : y * sv; }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
// lo stampino: lettere piene, consumate, mangiate dai graffi
function stampino(f, testo, x, y, size, col, r, opt = {}) {
  f.save(); f.font = `${opt.peso || 900} ${size}px ${STENCIL}`; f.textAlign = opt.align || 'center'; f.textBaseline = 'middle'; f.fillStyle = col;
  if (opt.spazio) { try { f.letterSpacing = opt.spazio + 'px'; } catch (e) { } }
  f.globalAlpha = opt.alfa || 0.9; f.fillText(testo, x, y);
  f.restore();
}
function consuma(f, w, h, r, k = 1) {
  f.save(); f.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900 * k; i++) { f.fillStyle = `rgba(0,0,0,${0.2 + r() * 0.7})`; f.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 14 * k; i++) { f.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`; torn(f, r, r() * w, r() * h, 6 + r() * 30, 4 + r() * 16, 0.6, 14); f.fill(); }
  f.strokeStyle = 'rgba(0,0,0,.9)'; for (let i = 0; i < 6 * k; i++) { f.lineWidth = 1 + r() * 3; f.beginPath(); const x = r() * w, y = r() * h; f.moveTo(x, y); for (let j = 0; j < 4; j++) f.lineTo(x + (r() - 0.3) * 60 * (j + 1), y + (r() - 0.5) * 14 * (j + 1)); f.stroke(); }
  f.restore();
}
// il marchio: tre L una dentro l'altra
function marchio(f, x, y, s, col) {
  f.save(); f.fillStyle = col;
  for (let i = 0; i < 3; i++) { const o = i * s * 0.16; f.fillRect(x + o, y - s + o * 0.2, s * 0.12, s - o * 1.1); f.fillRect(x + o, y - s * 0.12 - o * 0.9, s * (0.75 - i * 0.12), s * 0.12); }
  f.restore();
}

/* ---------------- le texture ---------------- */
function intonaco(seed, piastrelle) {
  const r = rng(seed), W = 768, Hh = 1024, c = tela(W, Hh), f = c.getContext('2d');
  // la tela copre 2.5 m di larghezza e tutta l'altezza del muro (3.6 m): lo sporco sta in basso
  f.fillStyle = piastrelle ? '#c9c6ba' : '#a8a396'; f.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 260; i++) { const g = 120 + r() * 70 | 0; f.fillStyle = `rgba(${g},${g - 4},${g - 12},${0.05 + r() * 0.08})`; torn(f, r, r() * W, r() * Hh, 20 + r() * 90, 10 + r() * 70, 0.5, 18); f.fill(); }
  const yT = Hh * (1 - 2.0 / 3.6);   // dove finiscono le piastrelle (2 m)
  if (piastrelle) {
    const L = W / 2.5 * 0.15;   // piastrelle da 15 cm
    for (let y = Hh; y > yT; y -= L) for (let x = 0; x < W; x += L) { const v = 205 + r() * 30 | 0; f.fillStyle = `rgb(${v},${v},${v - 8})`; f.fillRect(x + 1.5, y - L + 1.5, L - 3, L - 3); if (r() < 0.06) { f.fillStyle = 'rgba(40,36,30,.6)'; f.fillRect(x + 1.5, y - L + 1.5, L - 3, L - 3); } if (r() < 0.05) { f.strokeStyle = 'rgba(30,28,24,.7)'; f.lineWidth = 1; f.beginPath(); f.moveTo(x + r() * L, y - L); f.lineTo(x + r() * L, y); f.stroke(); } }
    f.fillStyle = 'rgba(90,86,74,.9)'; f.fillRect(0, yT - 6, W, 8);
  }
  // l'intonaco che si stacca: sotto, i mattoni
  for (let i = 0; i < 0; i++) {   // (le chiazze di mattoni a vista sembravano bolle: ora i mattoni si vedono solo dove il muro si rompe davvero)
    const cx = r() * W, cy = Hh * (0.15 + r() * (piastrelle ? 0.25 : 0.6)), rx = 25 + r() * 60, ry = 18 + r() * 40;
    f.save(); torn(f, r, cx, cy, rx, ry, 0.6, 26); f.clip();
    f.fillStyle = '#4a3e36'; f.fillRect(cx - rx - 10, cy - ry - 10, rx * 2 + 20, ry * 2 + 20);
    for (let yy = cy - ry - 10, row = 0; yy < cy + ry + 10; yy += 18, row++) for (let xx = cx - rx - 10 - (row % 2) * 20; xx < cx + rx + 10; xx += 40) { const v = 90 + r() * 40 | 0; f.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.6 | 0})`; f.fillRect(xx + 2, yy + 2, 36, 14); }
    f.restore(); f.strokeStyle = 'rgba(40,34,28,.5)'; f.lineWidth = 2; torn(f, r, cx, cy, rx, ry, 0.6, 26); f.stroke();
  }
  // le crepe
  f.strokeStyle = 'rgba(30,26,22,.55)'; for (let i = 0; i < 22; i++) { f.lineWidth = 0.8 + r() * 1.4; f.beginPath(); let x = r() * W, y = r() * Hh; f.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 40; f.lineTo(x, y); } f.stroke(); }
  // i graffi di artigli, a tre a tre
  f.strokeStyle = 'rgba(25,20,16,.65)'; for (let i = 0; i < 2; i++) { const x = r() * W, y = Hh * (0.3 + r() * 0.5), a = (r() - 0.5) * 0.8; for (let k = 0; k < 4; k++) { f.lineWidth = 2 + r() * 2; f.beginPath(); f.moveTo(x + k * 12, y); f.lineTo(x + k * 12 + Math.sin(a) * 120, y + Math.cos(a) * 120); f.stroke(); } }
  // lo sporco che sale dal pavimento, le colature
  const gr = f.createLinearGradient(0, Hh, 0, Hh * 0.55); gr.addColorStop(0, 'rgba(30,26,20,.75)'); gr.addColorStop(1, 'rgba(30,26,20,0)'); f.fillStyle = gr; f.fillRect(0, Hh * 0.55, W, Hh * 0.45);
  for (let i = 0; i < 12; i++) { const x = r() * W, y0 = r() * Hh * 0.3, l = 60 + r() * 300; const g2 = f.createLinearGradient(0, y0, 0, y0 + l); g2.addColorStop(0, 'rgba(50,40,28,.22)'); g2.addColorStop(1, 'rgba(50,40,28,0)'); f.fillStyle = g2; f.fillRect(x, y0, 2 + r() * 6, l); }
  const sopra = f.createLinearGradient(0, 0, 0, Hh * 0.2); sopra.addColorStop(0, 'rgba(20,18,16,.7)'); sopra.addColorStop(1, 'rgba(20,18,16,0)'); f.fillStyle = sopra; f.fillRect(0, 0, W, Hh * 0.2);
  return c;
}
function pavimento(seed, piastrelle) {
  const r = rng(seed), S = 1024, c = tela(S, S), f = c.getContext('2d');   // 4 m
  if (piastrelle) {
    const L = S / 4 * 0.3;
    for (let y = 0; y < S; y += L) for (let x = 0; x < S; x += L) { const nero = ((x / L + y / L) | 0) % 2; const v = nero ? 40 + r() * 20 : 150 + r() * 40; f.fillStyle = `rgb(${v | 0},${v * 0.98 | 0},${v * 0.92 | 0})`; f.fillRect(x, y, L, L); f.strokeStyle = 'rgba(20,18,14,.8)'; f.lineWidth = 2; f.strokeRect(x, y, L, L); if (r() < 0.1) { f.strokeStyle = 'rgba(10,8,6,.8)'; f.lineWidth = 1; f.beginPath(); f.moveTo(x + r() * L, y); f.lineTo(x + r() * L, y + L); f.stroke(); } }
  } else {
    f.fillStyle = '#5a564e'; f.fillRect(0, 0, S, S);
    for (let i = 0; i < 2200; i++) { const v = 60 + r() * 60 | 0; f.fillStyle = `rgba(${v},${v - 3},${v - 8},${0.15 + r() * 0.3})`; f.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 4); }
    f.strokeStyle = 'rgba(30,28,24,.7)'; f.lineWidth = 3; for (let k = 0; k <= 4; k++) { f.beginPath(); f.moveTo(k * S / 4, 0); f.lineTo(k * S / 4, S); f.stroke(); f.beginPath(); f.moveTo(0, k * S / 4); f.lineTo(S, k * S / 4); f.stroke(); }
  }
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(${18 + r() * 20 | 0},${15 + r() * 15 | 0},${10},${0.15 + r() * 0.35})`; torn(f, r, r() * S, r() * S, 20 + r() * 120, 15 + r() * 90, 0.55, 22); f.fill(); }
  f.strokeStyle = 'rgba(20,18,14,.6)'; for (let i = 0; i < 18; i++) { f.lineWidth = 1 + r() * 2; f.beginPath(); let x = r() * S, y = r() * S; f.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; f.lineTo(x, y); } f.stroke(); }
  return c;
}
function mattoni(seed) {
  const r = rng(seed), S = 512, c = tela(S, S), f = c.getContext('2d');   // 1 m
  f.fillStyle = '#4a3a30'; f.fillRect(0, 0, S, S);
  for (let y = 0, row = 0; y < S; y += 32, row++) for (let x = -(row % 2) * 64; x < S; x += 128) { const v = 100 + r() * 60 | 0; f.fillStyle = `rgb(${v},${v * 0.5 | 0},${v * 0.38 | 0})`; f.fillRect(x + 3, y + 3, 122, 26); }
  for (let i = 0; i < 400; i++) { f.fillStyle = `rgba(0,0,0,${r() * 0.3})`; f.fillRect(r() * S, r() * S, 2, 2); }
  return c;
}
function assiTex(seed, scritta) {
  const r = rng(seed), c = tela(512, 64), f = c.getContext('2d');
  const base = [[120, 86, 52], [104, 74, 44], [140, 104, 66]][seed % 3];
  f.fillStyle = `rgb(${base})`; f.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 30; i++) { f.strokeStyle = `rgba(${base[0] - 40},${base[1] - 30},${base[2] - 20},.5)`; f.lineWidth = 1 + r() * 2; f.beginPath(); const y = r() * 64; f.moveTo(0, y); f.bezierCurveTo(170, y + (r() - 0.5) * 8, 340, y + (r() - 0.5) * 8, 512, y); f.stroke(); }
  if (scritta) { stampino(f, scritta, 256, 34, 30, '#1a1612', r, { spazio: 2, alfa: 0.85 }); }
  for (const x of [16, 496]) { f.fillStyle = '#2a2622'; f.beginPath(); f.arc(x, 20, 4, 0, 7); f.arc(x, 44, 4, 0, 7); f.fill(); }
  const gr = f.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.15, 'rgba(0,0,0,0)'); gr.addColorStop(0.85, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); f.fillStyle = gr; f.fillRect(0, 0, 512, 64);
  return c;
}
function bucoTex() {
  const c = tela(128, 128), f = c.getContext('2d'), r = rng(77);
  const g = f.createRadialGradient(64, 64, 2, 64, 64, 60); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.18, 'rgba(10,8,6,.95)'); g.addColorStop(0.3, 'rgba(40,36,30,.6)'); g.addColorStop(0.55, 'rgba(60,56,50,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.fillRect(0, 0, 128, 128);
  f.strokeStyle = 'rgba(15,12,10,.75)'; for (let i = 0; i < 7; i++) { f.lineWidth = 1 + r(); f.beginPath(); f.moveTo(64, 64); let a = r() * 6.28, x = 64, y = 64; for (let j = 0; j < 4; j++) { x += Math.cos(a) * (8 + r() * 8); y += Math.sin(a) * (8 + r() * 8); a += (r() - 0.5) * 0.8; f.lineTo(x, y); } f.stroke(); }
  return c;
}
function aloneTex() { const c = tela(128, 128), f = c.getContext('2d'); const g = f.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(0.2, 'rgba(255,200,120,.55)'); g.addColorStop(0.5, 'rgba(255,160,70,.12)'); g.addColorStop(1, 'rgba(255,120,40,0)'); f.fillStyle = g; f.fillRect(0, 0, 128, 128); return c; }
function fascioTex() { const c = tela(64, 256), f = c.getContext('2d'); const g = f.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,230,180,.9)'); g.addColorStop(0.35, 'rgba(255,210,150,.3)'); g.addColorStop(1, 'rgba(255,200,140,0)'); f.fillStyle = g; f.fillRect(0, 0, 64, 256); return c; }
function rottoTex(seed) {
  const r = rng(seed), c = tela(256, 192), f = c.getContext('2d');
  f.fillStyle = '#060707'; f.fillRect(0, 0, 256, 192);
  const cx = 60 + r() * 140, cy = 50 + r() * 90;
  f.strokeStyle = 'rgba(200,210,215,.55)'; for (let i = 0; i < 16; i++) { f.lineWidth = 0.6 + r() * 1.4; f.beginPath(); f.moveTo(cx, cy); let x = cx, y = cy, a = r() * 6.28; for (let j = 0; j < 6; j++) { x += Math.cos(a) * (10 + r() * 30); y += Math.sin(a) * (10 + r() * 30); a += (r() - 0.5) * 0.7; f.lineTo(x, y); } f.stroke(); }
  for (let k = 1; k < 4; k++) { f.beginPath(); f.arc(cx, cy, k * 18 + r() * 10, 0, 7); f.lineWidth = 0.6; f.stroke(); }
  f.fillStyle = '#000'; torn(f, r, cx, cy, 16, 13, 0.7, 14); f.fill();
  return c;
}
// il bordo del muro sfondato: l'intonaco strappato, i mattoni a vista, il buco frastagliato
function bordoRotto(seed, wM, hM, bw, bh, piastrelle) {
  const r = rng(seed), ppm = 200, W = Math.round(wM * ppm), Hh = Math.round(hM * ppm), c = tela(W, Hh), f = c.getContext('2d');
  const cx = W / 2, cy = Hh - bh * ppm / 2;
  f.save(); torn(f, r, cx, cy, (bw / 2 + 0.38) * ppm, (bh / 2 + 0.3) * ppm, 0.5, 40); f.clip();
  f.fillStyle = '#3a2e28'; f.fillRect(0, 0, W, Hh);
  for (let y = 0, row = 0; y < Hh; y += 18, row++) for (let x = -(row % 2) * 20; x < W; x += 40) { const v = 70 + r() * 45 | 0; f.fillStyle = `rgb(${v},${v * 0.62 | 0},${v * 0.5 | 0})`; f.fillRect(x + 2, y + 2, 36, 14); }
  const gr = f.createRadialGradient(cx, cy, bh * ppm * 0.3, cx, cy, (bw / 2 + 0.4) * ppm); gr.addColorStop(0, 'rgba(10,8,6,.1)'); gr.addColorStop(1, 'rgba(10,8,6,.6)'); f.fillStyle = gr; f.fillRect(0, 0, W, Hh);
  f.restore();
  // l'intonaco che resta appeso al bordo, a scaglie; la polvere bianca
  f.strokeStyle = piastrelle ? 'rgba(200,198,186,.9)' : 'rgba(150,145,132,.9)'; f.lineWidth = 5; torn(f, r, cx, cy, (bw / 2 + 0.38) * ppm, (bh / 2 + 0.3) * ppm, 0.5, 40); f.stroke();
  f.fillStyle = 'rgba(180,175,160,.35)'; for (let i = 0; i < 300; i++) { const a = r() * 6.28, d = (bw / 2 + 0.3 + r() * 0.25) * ppm; f.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9, 2 + r() * 4, 2 + r() * 4); }
  // il buco: frastagliato, un po' piu' stretto dell'apertura (i denti coprono gli spigoli dritti)
  f.globalCompositeOperation = 'destination-out'; f.fillStyle = '#000'; torn(f, r, cx, cy + 6, (bw / 2 - 0.02) * ppm, (bh / 2 + 0.02) * ppm, 0.35, 36); f.fill(); f.fillRect(cx - (bw / 2 - 0.1) * ppm, cy, (bw - 0.2) * ppm, Hh);
  f.globalCompositeOperation = 'source-over';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({ map: texDi(c), transparent: true, alphaTest: 0.05, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3 }));
  m.raycast = () => { }; return m;
}
function scrittaMesh(righe, wM, hM, seed, col = '#24211e') {
  const r = rng(seed), ppm = 200, W = Math.round(wM * ppm), Hh = Math.round(hM * ppm), c = tela(W, Hh), f = c.getContext('2d');
  const n = righe.length;
  righe.forEach((rg, i) => {
    const [testo, k, logo] = Array.isArray(rg) ? rg : [rg, 1];
    const size = Hh / n * 0.62 * k, y = Hh * (i + 0.55) / n;
    f.font = `900 ${size}px ${STENCIL}`; const mw = f.measureText(testo).width; const sc = Math.min(1, W * 0.94 / mw);
    stampino(f, testo, W / 2, y, size * sc, col, r, { alfa: 0.88 });
    if (logo) marchio(f, W / 2 - mw * sc / 2 - size * 1.1, y + size * 0.45, size * 0.9, col);
  });
  consuma(f, W, Hh, r, 0.8);
  // la vernice che cola
  for (let i = 0; i < 10; i++) { const x = r() * W, y = Hh * (0.3 + r() * 0.5), l = 10 + r() * 50; f.fillStyle = col; f.globalAlpha = 0.6; f.fillRect(x, y, 2 + r() * 2, l); } f.globalAlpha = 1;
  const t = texDi(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.raycast = () => { }; m.renderOrder = 1;
  return m;
}

// la carta da parati marcia degli uffici: righe, il motivo a gigli, le strisce che si staccano
function cartaParati(seed) {
  const r = rng(seed), W = 768, Hh = 1024, c = tela(W, Hh), f = c.getContext('2d');
  f.fillStyle = '#5e5240'; f.fillRect(0, 0, W, Hh);
  for (let x = 0; x < W; x += 64) { f.fillStyle = 'rgba(40,32,22,.35)'; f.fillRect(x, 0, 4, Hh); f.fillStyle = 'rgba(150,130,96,.12)'; f.fillRect(x + 22, 0, 18, Hh); }
  f.fillStyle = 'rgba(120,104,76,.35)'; for (let y = 30; y < Hh; y += 80) for (let x = 32; x < W; x += 64) { f.beginPath(); f.ellipse(x, y + ((x / 64) % 2) * 40, 7, 12, 0, 0, 7); f.fill(); f.fillRect(x - 1, y + ((x / 64) % 2) * 40 + 10, 2, 10); }
  // le strisce staccate: sotto l'intonaco grigio
  for (let i = 0; i < 7; i++) { const x = r() * W, w = 30 + r() * 70, y0 = Hh * (0.1 + r() * 0.5), l = 80 + r() * 300; f.fillStyle = '#8e8a80'; f.beginPath(); f.moveTo(x, y0); for (let k = 0; k <= 8; k++) f.lineTo(x + (r() - 0.5) * 8 + w * (k % 2 ? 0.1 : 0), y0 + l * k / 8); f.lineTo(x + w, y0 + l); for (let k = 8; k >= 0; k--) f.lineTo(x + w + (r() - 0.5) * 10, y0 + l * k / 8); f.fill(); }
  for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(${r() < 0.5 ? '22,16,10' : '40,46,20'},${0.08 + r() * 0.25})`; torn(f, r, r() * W, Hh * (0.4 + r() * 0.6), 30 + r() * 90, 20 + r() * 80, 0.7, 18); f.fill(); }
  const gr = f.createLinearGradient(0, Hh, 0, Hh * 0.6); gr.addColorStop(0, 'rgba(20,16,10,.8)'); gr.addColorStop(1, 'rgba(20,16,10,0)'); f.fillStyle = gr; f.fillRect(0, Hh * 0.6, W, Hh * 0.4);
  f.fillStyle = '#2a2018'; f.fillRect(0, Hh - 40, W, 40); f.fillStyle = 'rgba(0,0,0,.4)'; f.fillRect(0, Hh - 42, W, 3);   // il battiscopa
  const sopra = f.createLinearGradient(0, 0, 0, Hh * 0.2); sopra.addColorStop(0, 'rgba(15,12,10,.75)'); sopra.addColorStop(1, 'rgba(15,12,10,0)'); f.fillStyle = sopra; f.fillRect(0, 0, W, Hh * 0.2);
  return c;
}
// i blocchi di cemento del magazzino (40 x 20 cm), il numero del reparto
function blocchi(seed) {
  const r = rng(seed), W = 768, Hh = 1024, c = tela(W, Hh), f = c.getContext('2d');
  const bw = W / 2.5 * 0.4, bh = Hh / 3.6 * 0.2;
  f.fillStyle = '#4a4844'; f.fillRect(0, 0, W, Hh);
  for (let y = Hh, row = 0; y > -bh; y -= bh, row++) for (let x = -(row % 2) * bw / 2; x < W; x += bw) { const v = 100 + r() * 30 | 0; f.fillStyle = `rgb(${v},${v - 2},${v - 6})`; f.fillRect(x + 2, y - bh + 2, bw - 4, bh - 4); for (let k = 0; k < 12; k++) { f.fillStyle = `rgba(40,38,34,${r() * 0.35})`; f.fillRect(x + r() * bw, y - bh + r() * bh, 2, 2); } }
  // la vernice gialla a meta' muro, scrostata
  f.fillStyle = 'rgba(160,130,40,.55)'; f.fillRect(0, Hh * 0.62, W, Hh * 0.05);
  for (let i = 0; i < 30; i++) { f.fillStyle = `rgba(20,18,14,${0.08 + r() * 0.22})`; torn(f, r, r() * W, Hh * (0.3 + r() * 0.7), 30 + r() * 80, 20 + r() * 70, 0.7, 18); f.fill(); }
  for (let i = 0; i < 16; i++) { const x = r() * W, y0 = r() * Hh * 0.4, l = 80 + r() * 400; const g2 = f.createLinearGradient(0, y0, 0, y0 + l); g2.addColorStop(0, 'rgba(60,40,20,.3)'); g2.addColorStop(1, 'rgba(60,40,20,0)'); f.fillStyle = g2; f.fillRect(x, y0, 2 + r() * 5, l); }
  const gr = f.createLinearGradient(0, Hh, 0, Hh * 0.6); gr.addColorStop(0, 'rgba(20,18,14,.75)'); gr.addColorStop(1, 'rgba(20,18,14,0)'); f.fillStyle = gr; f.fillRect(0, Hh * 0.6, W, Hh * 0.4);
  return c;
}
// la moquette degli uffici, consumata, a macchie
function moquette(seed) {
  const r = rng(seed), S = 1024, c = tela(S, S), f = c.getContext('2d');
  f.fillStyle = '#2a2e34'; f.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const v = 30 + r() * 40 | 0; f.fillStyle = `rgba(${v},${v + 4},${v + 10},.5)`; f.fillRect(r() * S, r() * S, 2, 2); }
  f.strokeStyle = 'rgba(10,10,12,.5)'; f.lineWidth = 2; for (let k = 0; k <= 4; k++) { f.beginPath(); f.moveTo(k * S / 4, 0); f.lineTo(k * S / 4, S); f.stroke(); f.beginPath(); f.moveTo(0, k * S / 4); f.lineTo(S, k * S / 4); f.stroke(); }
  for (let i = 0; i < 50; i++) { f.fillStyle = `rgba(${10 + r() * 15 | 0},${8 + r() * 10 | 0},6,${0.15 + r() * 0.4})`; torn(f, r, r() * S, r() * S, 20 + r() * 110, 15 + r() * 80, 0.55, 20); f.fill(); }
  return c;
}
// il cartone delle lampade: LUCIDUS · 60 W · FRAGILE
function cartoneTex() {
  const r = rng(5230), c = tela(256, 256), f = c.getContext('2d');
  f.fillStyle = '#8a6a42'; f.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { f.fillStyle = `rgba(60,40,20,${r() * 0.15})`; f.fillRect(r() * 256, r() * 256, 3, 1); }
  f.fillStyle = 'rgba(40,28,14,.5)'; f.fillRect(0, 120, 256, 16);
  marchio(f, 30, 92, 50, '#2a1a0e'); stampino(f, 'LUCIDUS', 150, 70, 40, '#2a1a0e', r); stampino(f, '60 W · 220 V', 150, 104, 18, '#2a1a0e', r, { peso: 700 });
  stampino(f, 'FRAGILE', 128, 180, 34, '#8a1a10', r); stampino(f, 'LAMPADE GRATIS', 128, 222, 20, '#2a1a0e', r, { peso: 700 });
  consuma(f, 256, 256, r, 0.3);
  return c;
}
// la cassa di legno: CASSA LUCIDUS, le assi, i chiodi
function cassaTex() {
  const r = rng(5231), c = tela(256, 256), f = c.getContext('2d');
  for (let y = 0; y < 256; y += 64) { const v = 90 + r() * 30 | 0; f.fillStyle = `rgb(${v + 20},${v},${v - 30})`; f.fillRect(0, y, 256, 62); f.fillStyle = 'rgba(0,0,0,.5)'; f.fillRect(0, y + 62, 256, 2); for (let k = 0; k < 12; k++) { f.strokeStyle = 'rgba(40,24,10,.25)'; f.beginPath(); const yy = y + r() * 62; f.moveTo(0, yy); f.bezierCurveTo(80, yy + (r() - 0.5) * 6, 170, yy + (r() - 0.5) * 6, 256, yy); f.stroke(); } }
  f.fillStyle = 'rgba(30,20,10,.85)'; f.fillRect(0, 0, 256, 14); f.fillRect(0, 242, 256, 14); f.fillRect(0, 0, 14, 256); f.fillRect(242, 0, 14, 256);
  stampino(f, 'LUCIDUS', 128, 110, 44, '#7a1410', r); stampino(f, 'NON APRIRE', 128, 160, 22, '#1a120a', r, { peso: 700 });
  consuma(f, 256, 256, r, 0.4);
  return c;
}
// il grembiule del commesso: verde, il marchio, SPACCIO
function grembiuleTex() {
  const r = rng(5232), c = tela(256, 384), f = c.getContext('2d');
  f.fillStyle = '#1e4a26'; f.fillRect(0, 0, 256, 384); for (let i = 0; i < 1200; i++) { f.fillStyle = `rgba(${r() < 0.5 ? '10,30,14' : '60,110,64'},${r() * 0.25})`; f.fillRect(r() * 256, r() * 384, 2, 2); }
  marchio(f, 88, 150, 80, '#e8f0d8'); stampino(f, 'LUCIDUS', 128, 200, 40, '#e8f0d8', r); stampino(f, 'SPACCIO', 128, 238, 22, '#a8d8a0', r, { peso: 700 });
  f.fillStyle = 'rgba(10,20,10,.4)'; f.fillRect(30, 280, 196, 70);   // la tasca
  for (let i = 0; i < 8; i++) { f.fillStyle = `rgba(20,14,8,${0.2 + r() * 0.3})`; torn(f, r, r() * 256, 200 + r() * 184, 10 + r() * 30, 8 + r() * 24, 0.6, 14); f.fill(); }
  return c;
}
// la freccia per terra, a vernice: verso lo spaccio
function frecciaTex() {
  const r = rng(5233), c = tela(512, 256), f = c.getContext('2d');
  f.fillStyle = 'rgba(230,224,200,.82)'; f.beginPath(); f.moveTo(40, 100); f.lineTo(330, 100); f.lineTo(330, 50); f.lineTo(470, 128); f.lineTo(330, 206); f.lineTo(330, 156); f.lineTo(40, 156); f.fill();
  stampino(f, 'SPACCIO', 200, 128, 42, '#141210', r, { alfa: 0.85 });
  consuma(f, 512, 256, r, 1.2);
  return c;
}
// le crepe arancio della pancia del kamikaze: brucia da dentro
function crepeTex() {
  const r = rng(5234), c = tela(256, 256), f = c.getContext('2d');
  f.fillStyle = '#050302'; f.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { f.strokeStyle = `rgba(255,${120 + r() * 100 | 0},30,${0.6 + r() * 0.4})`; f.lineWidth = 1 + r() * 3; f.beginPath(); let x = r() * 256, y = r() * 256; f.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; f.lineTo(x, y); } f.stroke(); }
  return c;
}
// la mappa: il foglio di carta su cui si disegna da sola
const PAROLE = [
  [[['LUCIDUS', 1.15, true], ['COMPANY', 0.75]], 3.2, 1.5, '#24211e'],
  [[['LAMPADE', 1], ['GRATIS', 1]], 2.4, 1.4, '#24211e'],
  [[['LUCIDUS ILLUMINA', 1], ['ANCHE L\'INFERNO', 1]], 3.2, 1.1, '#24211e'],
  [[['NON SPEGNERE', 1], ['MAI LA LUCE', 1]], 2.2, 1.0, '#5a1410'],
  [[['LUCIDUS TI VEDE', 1]], 2.8, 0.6, '#24211e'],
  [[['IL BUIO', 1], ['NON È GRATIS', 1]], 2.2, 1.0, '#24211e'],
  [[['REPARTO 7', 1]], 2.0, 0.55, '#1e1c1a'],
  [[['TORNA', 1], ['ALLA LUCE', 1]], 1.8, 1.0, '#5a1410'],
  [[['UNA LUCE', 1], ['CHE TI È AMICA', 1]], 2.6, 1.0, '#24211e'],
  [[['CONTA LE LAMPADE', 1]], 3.0, 0.55, '#5a1410']
];

/* ================================================================== */
export async function buildGioco2(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [], ostacoli = [], coperture = [];
  const at = (x, y, z) => [x, Y + y, z];
  const A = armeria(ctx), E = effetti(g, hi);
  const r = rng(5201);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const tmp = V3(), tmp2 = V3(), tmp3 = V3();
  const Mx = new THREE.Matrix4(), Qx = new THREE.Quaternion(), Sx = V3(1, 1, 1), Ex = new THREE.Euler(), colT = new THREE.Color();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const togli = (arr, x) => { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); };
  // le tele nuove stanno fuori dalla cottura: cosi' non spostano i numeri di quelle gia' cotte
  const telaLibera = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const texLibera = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };

  /* ---------------- le misure del labirinto ----------------
     una griglia infinita di stanze da 8 m. ogni muro fra due stanze e' fatto
     di 16 x 8 blocchi (50 x 45 cm): si spaccano uno per uno. la stanza (0,0)
     e' l'atrio: l'ascensore, lo spaccio, il commesso verde. */
  const C = 8, MZ = C / 2, NC = 16, NR = 8, CW = C / NC, RH = H / NR, QS = 0.6, QN = 13;
  let SEME = 1;
  const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((c | 0) + 7, 1442695041) ^ Math.imul(SEME, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const KC = (i, j) => (i + 30000) * 60000 + (j + 30000);
  const KL = (s, i, j) => KC(i, j) * 2 + s;   // s: 0 = il muro a est della stanza, 1 = quello a sud
  // la corruzione: 0 vicino al supermercato, 1 dalla sedicesima stanza in la'
  const corruzione = (i, j) => Math.max(0, Math.min(1, (Math.abs(i) + Math.abs(j) - 4) / 12));
  /* su cosa si cammina, reparto per reparto (passi.js) */
  const SUOLO = { studio: 'moquette', uffici: 'moquette', magazzino: 'pietra', carne: 'carne', crollo: 'terra' }, suoloDi = (x, z) => SUOLO[temaDi(Math.round(x / C), Math.round(z / C))] || 'piastrelle';
  const temaDi = (i, j) => {
    if (!i && !j) return 'atrio';
    if ((i === 0 || i === 1) && (j === 0 || j === -1)) return 'mercato';   // il resto del supermercato
    { const k = corruzione(i, j); if (k > 0 && hash(i, j, 3) < k * 0.8) return 'carne'; }   // le stanze di carne
    if (Math.abs(i) + Math.abs(j) > 1 && hash(i, j, 1) < 0.11) return 'crollo';
    const z = hash(Math.floor(i / 3), Math.floor(j / 3), 2);   // i reparti: a gruppi di stanze
    return z < 0.27 ? 'studio' : z < 0.5 ? 'clinica' : z < 0.75 ? 'uffici' : 'magazzino';
  };

  /* ---------------- i materiali ---------------- */
  const LU = luceLucidus({ Y, hi, NL: hi ? 6 : 3, soffitto: HC }); g.add(LU.gruppo);   // riflessi, vernice, fasci: lucidus-luce.js
  const tex = (c, rep) => { const t = texDi(c, rep); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // le coordinate della texture prese dal mondo, anche per i blocchi istanziati: i pezzi rotti combaciano
  function mondo(par, su = 0.4, vH = H) {
    const m = new THREE.MeshStandardMaterial(par), S = su.toFixed(4), VV = vH.toFixed(4);
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec4 wq = vec4( transformed, 1.0 ); vec3 wn = objectNormal;
          #ifdef USE_INSTANCING
            wq = instanceMatrix * wq; wn = mat3( instanceMatrix ) * wn;
          #endif
          vec2 uw = abs( wn.y ) > 0.5 ? wq.xz * ${S} : vec2( ( abs( wn.x ) > abs( wn.z ) ? wq.z : wq.x ) * ${S}, wq.y / ${VV} );
          #ifdef USE_MAP
            vMapUv = uw;
          #endif
          #ifdef USE_BUMPMAP
            vBumpMapUv = uw;
          #endif
        }`);
    };
    m.customProgramCacheKey = () => 'mondo' + S + VV;
    return m;
  }
  const tIntS = tex(intonaco(5202, false)), tIntC = tex(intonaco(5203, true)), tMat = tex(mattoni(5204)), tCarta = tex(cartaParati(5240)), tBlocchi = tex(blocchi(5241)), tIntR = tex(intonaco(5242, false));
  const MURO = {
    atrio: mondo({ map: tIntS, bumpMap: tIntS, bumpScale: 0.6, roughness: 0.9, color: 0xc8d2c0 }),
    studio: mondo({ map: tIntS, bumpMap: tIntS, bumpScale: 0.6, roughness: 0.92 }),
    clinica: mondo({ map: tIntC, bumpMap: tIntC, bumpScale: 0.4, roughness: 0.6 }),
    uffici: mondo({ map: tCarta, bumpMap: tCarta, bumpScale: 0.5, roughness: 0.9 }),
    magazzino: mondo({ map: tBlocchi, bumpMap: tBlocchi, bumpScale: 0.8, roughness: 0.95 }),
    crollo: mondo({ map: tIntR, bumpMap: tIntR, bumpScale: 0.7, roughness: 0.95, color: 0x948e84 })
  };
  for (const k of ['atrio', 'studio', 'clinica', 'uffici', 'magazzino', 'crollo']) LU.vernicia(MURO[k], k);
  const mattM = mondo({ map: tMat, bumpMap: tMat, bumpScale: 1.2, roughness: 0.95 }, 1, 1);
  const mattD = new THREE.MeshStandardMaterial({ map: tMat, roughness: 0.95 });
  const pilM = mondo({ map: tIntS, bumpMap: tIntS, bumpScale: 0.5, roughness: 0.95, color: 0x8e8a82 });
  const tPavS = tex(pavimento(5205, false)), tPavC = tex(pavimento(5206, true)), tMoq = tex(moquette(5243));
  const pavC = new THREE.MeshStandardMaterial({ map: tPavC, roughness: 0.45, metalness: 0.05 });
  const PAV = {
    atrio: pavC, clinica: pavC,
    studio: new THREE.MeshStandardMaterial({ map: tPavS, bumpMap: tPavS, bumpScale: 0.3, roughness: 0.82 }),
    uffici: new THREE.MeshStandardMaterial({ map: tMoq, roughness: 1 }),
    magazzino: new THREE.MeshStandardMaterial({ map: tPavS, bumpMap: tPavS, bumpScale: 0.3, roughness: 0.88, color: 0x8a8a84 }),
    crollo: new THREE.MeshStandardMaterial({ map: tPavS, bumpMap: tPavS, bumpScale: 0.4, roughness: 0.95, color: 0x746e66 })
  };
  /* la carne: muri e pavimenti delle stanze corrotte, gli organi, le budella, le costole */
  function carneTela(seed, pav) {
    const c = telaLibera(256, 256), f = c.getContext('2d'), rr = rng(seed);
    f.fillStyle = pav ? '#3a0a0c' : '#6a1a1e'; f.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++) { f.fillStyle = `rgba(${120 + rr() * 80 | 0},${20 + rr() * 40 | 0},${30 + rr() * 30 | 0},${0.15 + rr() * 0.3})`; f.beginPath(); f.ellipse(rr() * 256, rr() * 256, 6 + rr() * 30, 5 + rr() * 22, rr() * 3, 0, 7); f.fill(); }
    for (let i = 0; i < 22; i++) { f.strokeStyle = `rgba(${40 + rr() * 30 | 0},5,${40 + rr() * 40 | 0},.7)`; f.lineWidth = 1 + rr() * 3; f.beginPath(); let x = rr() * 256, y = rr() * 256; f.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (rr() - 0.5) * 50; y += (rr() - 0.5) * 50; f.lineTo(x, y); } f.stroke(); }
    if (!pav) for (let i = 0; i < 8; i++) { const cx = rr() * 256, cy = rr() * 256, R = 8 + rr() * 16; f.strokeStyle = `rgba(${170 + rr() * 50 | 0},${60 + rr() * 30 | 0},${70 + rr() * 20 | 0},.8)`; f.lineWidth = R * 0.5; f.beginPath(); for (let a = 0; a < 11; a += 0.35) { const q = R * (1 + a * 0.12); f.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } f.stroke(); }
    for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(255,200,200,${rr() * 0.12})`; f.beginPath(); f.arc(rr() * 256, rr() * 256, 1 + rr() * 4, 0, 7); f.fill(); }
    return c;
  }
  const tCarneM = texLibera(carneTela(5290, false)), tCarneP = texLibera(carneTela(5291, true));
  MURO.carne = mondo({ map: tCarneM, bumpMap: tCarneM, bumpScale: 1.2, roughness: 0.28, metalness: 0.05, emissive: 0x1a0002 });
  PAV.carne = new THREE.MeshStandardMaterial({ map: tCarneP, bumpMap: tCarneP, bumpScale: 0.8, roughness: 0.2, metalness: 0.1 });
  const sangueM = new THREE.MeshStandardMaterial({ color: 0x2e0204, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const organoM = new THREE.MeshStandardMaterial({ color: 0x9a2a36, roughness: 0.2, metalness: 0.1, emissive: 0x2a0006 });
  const budellaM = new THREE.MeshStandardMaterial({ color: 0xc06a6a, roughness: 0.25, emissive: 0x1a0202 });
  const ossoM = new THREE.MeshStandardMaterial({ color: 0xd8c8b0, roughness: 0.6 });
  MURO.mercato = MURO.atrio; PAV.mercato = pavC;
  LU.bagna(pavC, 0.62); LU.bagna(PAV.studio, 0.55); LU.bagna(PAV.uffici, 0.12); LU.bagna(PAV.magazzino, 0.7); LU.bagna(PAV.crollo, 0.85); LU.bagna(PAV.carne, 0.9);
  const buioM = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1 });
  const ferroM = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.8, roughness: 0.45 });
  const plasticaM = new THREE.MeshStandardMaterial({ color: 0x3a3631, roughness: 0.6 });
  const plasticaB = new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: 0.55 });
  const pelleM = new THREE.MeshStandardMaterial({ color: 0x6a3a22, roughness: 0.55, metalness: 0.05 });
  const legnoM = new THREE.MeshStandardMaterial({ map: texDi(assiTex(1, '')), roughness: 0.8 });
  const cromoM = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.95, roughness: 0.25 });
  const grigioM = new THREE.MeshStandardMaterial({ color: 0x6a6c68, metalness: 0.5, roughness: 0.6 });
  const verdeM = new THREE.MeshStandardMaterial({ color: 0x3e4a3a, metalness: 0.3, roughness: 0.6 });
  const macerieM = new THREE.MeshStandardMaterial({ color: 0x8a847a, roughness: 1 });
  const cartoneM = new THREE.MeshStandardMaterial({ map: texDi(cartoneTex()), roughness: 0.9 });
  const cassaM = new THREE.MeshStandardMaterial({ map: texDi(cassaTex()), roughness: 0.85 });
  const fogliM = new THREE.MeshStandardMaterial({ color: 0xcfc8b4, roughness: 0.9, side: THREE.DoubleSide });
  const frecciaM = new THREE.MeshStandardMaterial({ map: texDi(frecciaTex()), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  const vhsM = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
  const vetroLM = new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffc070, emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.85 });
  const tCiel = (() => { const c = tela(128, 128), f = c.getContext('2d'), rr = rng(5210); f.fillStyle = '#8e887a'; f.fillRect(0, 0, 128, 128); for (let i = 0; i < 300; i++) { f.fillStyle = `rgba(60,56,48,${rr() * 0.4})`; f.fillRect(rr() * 128, rr() * 128, 1.5, 1.5); } f.fillStyle = 'rgba(110,80,40,.25)'; torn(f, rr, 50 + rr() * 30, 60, 30, 24, 0.5, 20); f.fill(); f.strokeStyle = '#3a3630'; f.lineWidth = 6; f.strokeRect(0, 0, 128, 128); return texDi(c); })();
  const cielM = new THREE.MeshStandardMaterial({ map: tCiel, roughness: 0.95 });
  const astaM = new THREE.MeshStandardMaterial({ color: 0x8a8880, metalness: 0.6, roughness: 0.5 });

  /* ---------------- le geometrie condivise ---------------- */
  const cond = ge => { ge.userData.condivisa = true; return ge; };
  // il blocco del muro: tre gruppi di facce (il lato A, il lato B, i bordi di mattone)
  const geoE = cond(new THREE.BoxGeometry(T, RH, CW)), geoS = cond(new THREE.BoxGeometry(CW, RH, T));
  geoE.clearGroups(); geoE.addGroup(0, 6, 1); geoE.addGroup(6, 6, 0); geoE.addGroup(12, 24, 2);
  geoS.clearGroups(); geoS.addGroup(0, 24, 2); geoS.addGroup(24, 6, 1); geoS.addGroup(30, 6, 0);
  const pezzoE = new THREE.BoxGeometry(T * 0.92, RH * 0.92, CW * 0.92), pezzoS = new THREE.BoxGeometry(CW * 0.92, RH * 0.92, T * 0.92);
  const tileGeo = cond(new THREE.BoxGeometry(QS - 0.01, 0.025, QS - 0.01));
  const cassaGeo = cond(new THREE.BoxGeometry(0.7, 0.7, 0.7)), assaGeo = new THREE.BoxGeometry(0.7, 0.05, 0.16);

  /* ---------------- I MURI: persistenti, si ricordano dei buchi ---------------- */
  const lati = new Map();
  function lato(asse, i, j) {
    const s = asse === 'E' ? 0 : 1, k = KL(s, i, j); let L = lati.get(k); if (L) return L;
    const i2 = s ? i : i + 1, j2 = s ? j + 1 : j;
    let tipo = 'muro', fisso = false;
    // l'albero: ogni stanza apre verso nord o verso est; poi un terzo dei muri rimasti si apre lo stesso
    if (!s && hash(i, j, 7) >= 0.5) tipo = 'aperto';
    if (s && hash(i2, j2, 7) < 0.5) tipo = 'aperto';
    if (tipo === 'muro' && hash(i, j, 11 + s) < 0.33) tipo = 'aperto';
    if (tipo === 'aperto') tipo = hash(i, j, 13 + s) < 0.42 ? 'arco' : 'porta';
    // l'atrio: aperto a nord e a est; a ovest lo spaccio, a sud l'ascensore (quei due non si rompono)
    if (!s && i === 0 && j === 0) tipo = 'arco';
    if (s && i === 0 && j === -1) tipo = 'arco';
    if ((!s && i === -1 && j === 0) || (s && i === 0 && j === 0)) { tipo = 'muro'; fisso = true; }
    const vuoto = new Uint8Array(NC * NR), hp = new Float32Array(NC * NR);
    for (let q = 0; q < hp.length; q++) hp[q] = 2.1 + hash(i * 31 + q, j, 19 + s) * 0.9;
    const buca = (c0, c1, r1) => { for (let c = Math.max(0, c0); c <= Math.min(NC - 1, c1); c++) for (let q = 0; q <= Math.min(NR - 1, r1); q++) vuoto[q * NC + c] = 1; };
    if (tipo === 'porta') buca(6, 9, 4);
    if (tipo === 'arco') buca(4, 11, 5);
    { const merc = (a, b) => (a === 0 || a === 1) && (b === 0 || b === -1); if (merc(i, j) && merc(i2, j2)) { tipo = 'aperto'; fisso = false; buca(0, NC - 1, NR - 1); } }   // dentro il supermercato i muri non ci sono
    const tA = temaDi(i, j), tB = temaDi(i2, j2);
    // le rovine: i muri delle stanze crollate hanno gia' i buchi
    if (!fisso && tipo === 'muro' && (tA === 'crollo' || tB === 'crollo') && hash(i, j, 15 + s) < 0.75) {
      const c0 = 1 + (hash(i, j, 16 + s) * 10 | 0), w = 2 + (hash(i, j, 18 + s) * 4 | 0), h = 2 + (hash(i, j, 20 + s) * 4 | 0);
      buca(c0, c0 + w, h);
      for (let q = 0; q < 8; q++) { const c = c0 - 1 + (hash(i + q, j, 22 + s) * (w + 3) | 0), rr = h + 1 + (hash(i, j + q, 24 + s) * 2 | 0); if (c >= 0 && c < NC && rr < NR) vuoto[rr * NC + c] = 1; }
    }
    L = { k, s, asse, i, j, i2, j2, tipo, fisso, vuoto, hp, mesh: null, ref: 0, tA, tB, scritte: [] };
    // le porte di legno: chiuse, inchiodate. si sfondano (a spallate, a colpi, coi bruti)
    if (tipo === 'porta' && !fisso && tA !== 'atrio' && tB !== 'atrio' && tA !== 'mercato' && tB !== 'mercato' && hash(i, j, 31 + s) < 0.5) L.porta = { hp: 6, hp0: 6, via: false, a0: -MZ + 6 * CW, a1: -MZ + 10 * CW, m: null, scossa: 0 };
    lati.set(k, L); return L;
  }
  const centro = (L, id, out) => { const c = id % NC, q = (id / NC) | 0, a = -MZ + (c + 0.5) * CW, y = (q + 0.5) * RH; return L.s ? out.set(L.i * C + a, y, L.j * C + MZ) : out.set(L.i * C + MZ, y, L.j * C + a); };
  function costruisciLato(L) {
    const m = new THREE.InstancedMesh(L.s ? geoS : geoE, [MURO[L.tA], MURO[L.tB], mattM], NC * NR);
    for (let id = 0; id < NC * NR; id++) { centro(L, id, tmp2); if (L.vuoto[id]) Mx.copy(ZERO).setPosition(tmp2); else Mx.makeTranslation(tmp2.x, tmp2.y, tmp2.z); m.setMatrixAt(id, Mx); }
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.castShadow = hi; m.receiveShadow = true;
    m.userData.lato = L; g.add(m); ostacoli.push(m); coperture.push(m); L.mesh = m;
    if (L.porta && !L.porta.via) creaPorta(L);
  }
  function smontaLato(L) { if (L.porta && L.porta.m) { g.remove(L.porta.m); togli(ostacoli, L.porta.pannello); togli(coperture, L.porta.pannello); L.porta.m = null; } if (!L.mesh) return; g.remove(L.mesh); togli(ostacoli, L.mesh); togli(coperture, L.mesh); L.mesh.dispose(); L.mesh = null; }
  // la porta: un pannello di legno, due assi inchiodate di traverso, la maniglia
  const portaGeo = cond(new THREE.BoxGeometry(T * 0.35, 5 * RH - 0.04, 4 * CW - 0.06)), asseGeo = cond(new THREE.BoxGeometry(0.05, 0.16, 4 * CW + 0.3)), maniglGeo = cond(new THREE.BoxGeometry(0.14, 0.04, 0.12));
  const portaM = new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.85 });
  function creaPorta(L) {
    const P = L.porta, gr = new THREE.Group();
    if (L.s) { gr.position.set(L.i * C, 0, L.j * C + MZ); gr.rotation.y = Math.PI / 2; } else gr.position.set(L.i * C + MZ, 0, L.j * C);
    const pan = new THREE.Mesh(portaGeo, portaM); pan.position.y = (5 * RH) / 2; pan.castShadow = hi; pan.receiveShadow = true; gr.add(pan);
    for (const sx of [-1, 1]) { for (const [y, rz] of [[1.25, 0.42], [0.7, -0.38]]) { const a = new THREE.Mesh(asseGeo, legnoM); a.position.set(sx * 0.1, y, 0); a.rotation.x = rz; a.raycast = () => { }; gr.add(a); } const mn = new THREE.Mesh(maniglGeo, cromoM); mn.position.set(sx * 0.09, 1.0, 0.6); mn.raycast = () => { }; gr.add(mn); }
    pan.userData.porta = L; g.add(gr); ostacoli.push(pan); coperture.push(pan); P.m = gr; P.pannello = pan;
  }
  function colpoPorta(L, forza, dir) {
    const P = L.porta; if (!P || P.via) return;
    P.hp -= forza; P.scossa = 0.25;
    const cx = L.s ? L.i * C : L.i * C + MZ, cz = L.s ? L.j * C + MZ : L.j * C;
    E.emetti(V3(cx, 1.0 + r(), cz), dir || V3(0, 0.3, 0), 10, 1.8, LEGNO, 1.3); suono('legno', 0.6); suono('colpoMuro', 0.4);
    if (P.hp <= 0) rompiPorta(L, dir);
  }
  function rompiPorta(L, dir) {
    const P = L.porta; if (!P || P.via) return; P.via = true;
    const cx = L.s ? L.i * C : L.i * C + MZ, cz = L.s ? L.j * C + MZ : L.j * C;
    if (P.m) { g.remove(P.m); togli(ostacoli, P.pannello); togli(coperture, P.pannello); P.m = null; }
    const d = dir || V3(0, 0, 0);
    for (let k = 0; k < (hi ? 9 : 5); k++) { const a = new THREE.Mesh(k < 3 ? asseGeo : assaGeo, k < 3 ? legnoM : portaM); if (k < 3) a.scale.set(1, 1, 0.5); a.position.set(cx + (r() - 0.5) * 0.6, 0.3 + r() * 1.6, cz + (r() - 0.5) * 0.6); a.rotation.set(r() * 3, r() * 3, r() * 3); a.raycast = () => { }; g.add(a); E.lancia(a, V3(d.x * 4 + (r() - 0.5) * 3, 1 + r() * 2.5, d.z * 4 + (r() - 0.5) * 3), V3((r() - 0.5) * 12, (r() - 0.5) * 12, (r() - 0.5) * 12), true); detrito(a, 22); }
    E.emetti(V3(cx, 1.0, cz), V3(d.x, 0.5, d.z), 40, 2.6, LEGNO, 1.5); E.emetti(V3(cx, 0.6, cz), V3(0, 0.4, 0), 18, 1, COLORI.POLVERE, 1.8);
    suono('legno', 1); suono('muro', 0.5);
    sporco(cx - 1.4, cz - 1.4, cx + 1.4, cz + 1.4);
  }
  // la porta chiusa che c'e' davanti a chi cammina (per la spallata)
  function portaDavanti(x, z, dx, dz) {
    const qx = x + dx * 0.7, qz = z + dz * 0.7, i = Math.round(qx / C), j = Math.round(qz / C), lx = qx - i * C, lz = qz - j * C, W = T / 2 + 0.35;
    let L = null, a = 0;
    if (lx > MZ - W) { L = lato('E', i, j); a = lz; } else if (lx < -MZ + W) { L = lato('E', i - 1, j); a = lz; }
    else if (lz > MZ - W) { L = lato('S', i, j); a = lx; } else if (lz < -MZ + W) { L = lato('S', i, j - 1); a = lx; }
    return L && L.porta && !L.porta.via && a > L.porta.a0 - 0.1 && a < L.porta.a1 + 0.1 ? L : null;
  }
  // un muro blocca il passo in quel punto se resta anche un solo blocco sotto 1.8 m
  function bloccaLato(L, a, m) {
    const c0 = Math.max(0, Math.floor((a - m + MZ) / CW)), c1 = Math.min(NC - 1, Math.floor((a + m + MZ) / CW));
    for (let c = c0; c <= c1; c++) for (let q = 0; q < 4; q++) if (!L.vuoto[q * NC + c]) return true;
    const P = L.porta; if (P && !P.via && a + m > P.a0 && a - m < P.a1) return true;   // la porta chiusa
    return false;
  }
  const celle = new Map();
  let env = null; const rifletti = (o, e) => o.traverse(q => { if (q.isMesh && q.material.isMeshStandardMaterial && q.material.envMap !== e) { q.material.envMap = e; q.material.needsUpdate = true; } });   // lo smalto dei robot riflette come le armi
  const difese = [];   // sacchi, torrette, trappole, buche, robot: vedi LE DIFESE
  let passoMio = false;   // mentre si muove chi gioca: sacchi e vedetta hanno un'altezza, ci si sale
  function solido(x, z, m, senzaSacchi) {
    const i = Math.round(x / C), j = Math.round(z / C), lx = x - i * C, lz = z - j * C, W = T / 2 + m;
    if (Math.abs(lx) > MZ - 0.25 - m && Math.abs(lz) > MZ - 0.25 - m) return true;   // i pilastri negli angoli
    if (lx > MZ - W && bloccaLato(lato('E', i, j), lz, m)) return true;
    if (lx < -MZ + W && bloccaLato(lato('E', i - 1, j), lz, m)) return true;
    if (lz > MZ - W && bloccaLato(lato('S', i, j), lx, m)) return true;
    if (lz < -MZ + W && bloccaLato(lato('S', i, j - 1), lx, m)) return true;
    const ce = celle.get(KC(i, j)); if (ce) for (const c of ce.col) if (Math.abs(x - c.x) < c.w / 2 + m && Math.abs(z - c.z) < c.d / 2 + m) return true;
    for (const d of difese) if (d.blocca && !(passoMio && salibile(d)) && !(senzaSacchi && d.tipo === 'sacchi') && Math.abs(x - d.x) < d.w / 2 + m && Math.abs(z - d.z) < d.d / 2 + m) return true;
    return false;
  }
  // il muro che c'e' davanti a chi cammina (per sfondarlo)
  function muroDavanti(x, z, dx, dz) {
    const qx = x + dx * 0.55, qz = z + dz * 0.55, i = Math.round(qx / C), j = Math.round(qz / C), lx = qx - i * C, lz = qz - j * C, W = T / 2 + 0.3;
    let L = null, a = 0;
    if (lx > MZ - W) { L = lato('E', i, j); a = lz; } else if (lx < -MZ + W) { L = lato('E', i - 1, j); a = lz; }
    else if (lz > MZ - W) { L = lato('S', i, j); a = lx; } else if (lz < -MZ + W) { L = lato('S', i, j - 1); a = lx; }
    if (!L || L.fisso || Math.abs(a) > MZ - 0.4 || !bloccaLato(L, a, 0.25)) return null;
    return { L, a };
  }

  /* ---------------- i buchi dei colpi ---------------- */
  const NBUCHI = hi ? 260 : 120;
  const buchi = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: texDi(bucoTex()), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }), NBUCHI);
  const bPos = Array.from({ length: NBUCHI }, () => V3(0, -99, 0));
  for (let i = 0; i < NBUCHI; i++) buchi.setMatrixAt(i, ZERO);
  buchi.raycast = () => { }; buchi.frustumCulled = false; buchi.renderOrder = 2; g.add(buchi);
  let bN = 0; const Z1 = V3(0, 0, 1);
  const buco = (p, n, s) => { Qx.setFromUnitVectors(Z1, n); Qx.multiply(new THREE.Quaternion().setFromAxisAngle(Z1, r() * 6.28)); Mx.compose(tmp3.copy(p).addScaledVector(n, 0.004), Qx, Sx.set(s, s, s)); buchi.setMatrixAt(bN, Mx); bPos[bN].copy(p); bN = (bN + 1) % NBUCHI; buchi.instanceMatrix.needsUpdate = true; Sx.set(1, 1, 1); };
  function togliBuchi(p, R) { let cambia = false; for (let i = 0; i < NBUCHI; i++) if (bPos[i].distanceToSquared(p) < R * R) { buchi.setMatrixAt(i, ZERO); bPos[i].set(0, -99, 0); cambia = true; } if (cambia) buchi.instanceMatrix.needsUpdate = true; }

  /* ---------------- i pezzi che volano, le macchie ---------------- */
  const volanti = [], sparsi = [];
  function detrito(m, t) { volanti.push({ m, t }); if (volanti.length > (hi ? 70 : 40)) { const o = volanti.shift(); o.m.parent && o.m.parent.remove(o.m); } }
  function macchia(x, z, s) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(s * (0.7 + r() * 0.6), 14), new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.008 + r() * 0.002, z); m.scale.set(1, 0.6 + r() * 0.6, 1); m.raycast = () => { }; g.add(m); sparsi.push({ o: m, t: 90 });
  }

  /* ---------------- spaccare un blocco del muro ---------------- */
  let rumoreMuroT = 0;
  // un blocco sta su se ha qualcosa sotto, o se e' incastrato fra due vicini
  function regge(L, id) {
    const c = id % NC, q = (id / NC) | 0; if (q === 0) return true;
    if (!L.vuoto[id - NC]) return true;
    return (c === 0 || !L.vuoto[id - 1]) && (c === NC - 1 || !L.vuoto[id + 1]);
  }
  function rompiPezzo(L, id, dir, cade) {
    if (L.vuoto[id] || L.fisso) return;
    if (L.forte && L.forte[id] > 0) {   // la lamiera: si ammacca, fa scintille, tiene
      L.forte[id]--; L.hp[id] = 2.5; const pp = centro(L, id, V3());
      E.emetti(pp, dir || V3(0, 0.3, 0), 6, 2.2, COLORI.SCINTILLA, 1.2); if (rumoreMuroT <= 0) { suono('tink', 0.6); rumoreMuroT = 0.05; }
      if (L.forte[id] === 0 && L.lamiere) L.lamiere.forEach(lm => { const k = lm.ids.indexOf(id); if (k >= 0) { lm.m.setMatrixAt(k, ZERO); lm.m.instanceMatrix.needsUpdate = true; } });
      return;
    }
    L.vuoto[id] = 1; L.cambiato = true;
    const p = centro(L, id, V3());
    if (L.mesh) {
      Mx.copy(ZERO).setPosition(p); L.mesh.setMatrixAt(id, Mx); L.mesh.instanceMatrix.needsUpdate = true;
      const m = new THREE.Mesh(L.s ? pezzoS : pezzoE, mattD); m.position.copy(p); m.castShadow = hi; m.raycast = () => { }; g.add(m);
      const d = dir || V3();
      const k = cade ? 0.3 : 1;
      E.lancia(m, V3(d.x * (1.5 + r() * 2.5) * k + (r() - 0.5) * 0.8, (cade ? -0.5 : 0.4 + r() * 1.8), d.z * (1.5 + r() * 2.5) * k + (r() - 0.5) * 0.8), V3((r() - 0.5) * 10, (r() - 0.5) * 10, (r() - 0.5) * 10), true);
      detrito(m, 16 + r() * 10);
      if (!cade || r() < 0.4) { E.emetti(p, dir || V3(0, 0.3, 0), cade ? 4 : 10, 1.8, MATTONE, 1.3); E.emetti(p, V3(0, 0.4, 0), cade ? 3 : 8, 0.8, COLORI.POLVERE, 1.6); }
      if (rumoreMuroT <= 0) { suono(cade ? 'colpoMuro' : 'muroP', 0.7); rumoreMuroT = 0.07; }
    }
    L.scritte.forEach(s => { if (s.m.visible && s.ids.includes(id)) s.m.visible = false; });
    togliBuchi(p, 0.42);
    sporco(p.x - 1, p.z - 1, p.x + 1, p.z + 1);
    // crolla quello che non sta piu' su
    const c = id % NC, q = (id / NC) | 0;
    if (q + 1 < NR) for (const dc of [0, -1, 1]) { const cc = c + dc; if (cc < 0 || cc >= NC) continue; const su = (q + 1) * NC + cc; if (!L.vuoto[su] && !regge(L, su)) rompiPezzo(L, su, V3(0, -0.5, 0), true); }
    if (q > 0) for (const dc of [-1, 1]) { const cc = c + dc; if (cc < 0 || cc >= NC) continue; const la = q * NC + cc; if (!L.vuoto[la] && !regge(L, la)) rompiPezzo(L, la, V3(0, -0.5, 0), true); }
  }

  /* ---------------- le scritte sui muri: cadono con i blocchi ---------------- */
  const paroleMesh = [];
  const parola = idx => { if (!paroleMesh[idx]) { const [righe, w, h, col] = PAROLE[idx]; paroleMesh[idx] = scrittaMesh(righe, w, h, 5300 + idx, col); } return paroleMesh[idx].clone(); };
  // verso: +1 la faccia dalla parte di B (+x o +z), -1 quella di A
  function scriviSu(L, verso, ac, yc, idx, ce) {
    const [, w, h] = PAROLE[idx], a0 = ac - w / 2, a1 = ac + w / 2, y0 = yc - h / 2, y1 = yc + h / 2;
    const ids = [];
    for (let c = Math.max(0, Math.floor((a0 + MZ) / CW)); c <= Math.min(NC - 1, Math.floor((a1 + MZ) / CW - 1e-6)); c++)
      for (let q = Math.max(0, Math.floor(y0 / RH)); q <= Math.min(NR - 1, Math.floor(y1 / RH - 1e-6)); q++) { const id = q * NC + c; if (L.vuoto[id]) return null; ids.push(id); }
    const m = parola(idx), off = verso * (T / 2 + 0.012);
    if (L.s) { m.position.set(L.i * C + ac, yc, L.j * C + MZ + off); m.rotation.y = verso > 0 ? 0 : Math.PI; }
    else { m.position.set(L.i * C + MZ + off, yc, L.j * C + ac); m.rotation.y = verso > 0 ? Math.PI / 2 : -Math.PI / 2; }
    g.add(m);
    const s = { m, ids, L }; if (!L.fisso) L.scritte.push(s); if (ce) ce.scritte.push(s);
    return s;
  }

  /* ---------------- IL SUONO ---------------- */
  const AC = ctx.listener.context;
  const rumoreB = (() => { const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const uscita = AC.createGain(); uscita.gain.value = 0.55; uscita.connect(AC.destination);
  function rumore(t0, d, tipo, f, q, v, f1) { const n = AC.createBufferSource(); n.buffer = rumoreB; const fl = AC.createBiquadFilter(); fl.type = tipo; fl.frequency.setValueAtTime(f, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + d); fl.Q.value = q; const gn = AC.createGain(); gn.gain.setValueAtTime(v, t0); gn.gain.exponentialRampToValueAtTime(0.001, t0 + d); n.connect(fl).connect(gn).connect(uscita); n.start(t0, Math.random()); n.stop(t0 + d + 0.05); }
  function tono(t0, f, d, v, tipo = 'sine', f1) { const o = AC.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + d); const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(v, t0 + 0.01); gn.gain.exponentialRampToValueAtTime(0.001, t0 + d); o.connect(gn).connect(uscita); o.start(t0); o.stop(t0 + d + 0.05); }
  function suono(tipo, v = 1) {
    try {
      if (AC.state !== 'running') AC.resume(); const t0 = AC.currentTime;
      if (tipo === 'vetro') { rumore(t0, 0.25, 'highpass', 3500, 0.7, 0.6 * v); for (let k = 0; k < 6; k++) tono(t0 + Math.random() * 0.25, 3000 + Math.random() * 4000, 0.12, 0.05 * v); }
      else if (tipo === 'zap') { tono(t0, 120, 0.3, 0.15 * v, 'sawtooth', 60); rumore(t0, 0.2, 'bandpass', 2400, 4, 0.3 * v); }
      else if (tipo === 'legno') { rumore(t0, 0.18, 'bandpass', 900, 2, 0.8 * v, 300); rumore(t0 + 0.03, 0.3, 'lowpass', 400, 1, 0.5 * v); tono(t0, 140, 0.2, 0.2 * v, 'triangle', 70); }
      else if (tipo === 'muro') { rumore(t0, 0.9, 'lowpass', 900, 0.8, 1.0 * v, 120); tono(t0, 60, 0.5, 0.4 * v, 'sine', 30); }
      else if (tipo === 'muroP') { rumore(t0, 0.35, 'lowpass', 1200, 0.8, 0.8 * v, 200); tono(t0, 90, 0.2, 0.25 * v, 'sine', 45); rumore(t0 + 0.05, 0.4, 'bandpass', 3000, 1, 0.12 * v); }
      else if (tipo === 'colpoMuro') { rumore(t0, 0.25, 'lowpass', 600, 1, 0.7 * v, 150); tono(t0, 80, 0.15, 0.3 * v, 'sine', 40); }
      else if (tipo === 'urlo') { const n = AC.createBufferSource(); n.buffer = rumoreB; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; const f0 = 900 + Math.random() * 1200; bp.frequency.setValueAtTime(f0, t0); bp.frequency.linearRampToValueAtTime(f0 * 0.5, t0 + 0.9); bp.Q.value = 9; const gn = AC.createGain(); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(0.35 * v, t0 + 0.06); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 1.0); const tr = AC.createOscillator(); tr.frequency.value = 30 + Math.random() * 20; const tg = AC.createGain(); tg.gain.value = 0.3 * v; tr.connect(tg).connect(gn.gain); tr.start(t0); tr.stop(t0 + 1.0); n.connect(bp).connect(gn).connect(uscita); n.start(t0); n.stop(t0 + 1.05); tono(t0, 60 + Math.random() * 30, 0.8, 0.08 * v, 'sawtooth', 40); }
      else if (tipo === 'ruggito') { rumore(t0, 1.2, 'lowpass', 500, 2, 0.6 * v, 90); tono(t0, 55, 1.1, 0.3 * v, 'sawtooth', 32); tono(t0, 82, 1.0, 0.15 * v, 'square', 40); }
      else if(tipo==='onda'){
        rumore(t0,.86,'bandpass',400,.8,.33*v,75);
        for(const d of [0,.34]){tono(t0+d,125,.53,.21*v,'sine',39);tono(t0+d,294,.6,.057*v,'sine',285);}
      }
      else if(tipo==='fine'){for(const [d,f] of [[0,196],[.24,147],[.72,98]])tono(t0+d,f,1.3,.105*v,'sine');}
      else if (tipo === 'salto') { rumore(t0, 0.14, 'lowpass', 700, 1, 0.3 * v, 260); }
      else if (tipo === 'salto2') { rumore(t0, 0.2, 'bandpass', 700, 1.2, 0.3 * v, 1900); }
      else if (tipo === 'scatto') { rumore(t0, 0.24, 'bandpass', 500, 1.2, 0.45 * v, 3200); tono(t0, 210, 0.2, 0.1 * v, 'sine', 70); }
      else if (tipo === 'atterra') { rumore(t0, 0.18, 'lowpass', 420, 1, 0.6 * v, 90); }
      else if (tipo === 'presa') { rumore(t0, 0.12, 'bandpass', 600, 2, 0.35 * v); }
      else if (tipo === 'ricuce') { rumore(t0, 2.6, 'bandpass', 180, 1.4, 0.34 * v, 1500); [196, 247, 294, 392, 494, 588].forEach((f, k) => { tono(t0 + 0.25 + k * 0.38, f, 1.5, 0.045 * v, 'sine', f * 1.004); tono(t0 + 0.25 + k * 0.38, f * 2.01, 0.8, 0.016 * v, 'triangle'); }); }
      else if (tipo === 'posa') { rumore(t0, 0.05, 'bandpass', 1500 + Math.random() * 1700, 3, 0.26 * v); tono(t0, 620 + Math.random() * 380, 0.09, 0.03 * v, 'sine', 420); }
      else if (tipo === 'richiusa') { rumore(t0, 0.22, 'lowpass', 420, 1, 0.55 * v, 90); tono(t0, 88, 0.3, 0.26 * v, 'sine', 48); for (const [d, f] of [[0.02, 784], [0.10, 988], [0.20, 1176]]) tono(t0 + d, f, 1.1, 0.04 * v, 'sine'); }
      else if (tipo === 'tonfo') { rumore(t0, 0.3, 'lowpass', 300, 1, 0.7 * v, 80); tono(t0, 70, 0.25, 0.3 * v, 'sine', 35); }
      else if (tipo === 'tink') { const f = 1800 + Math.random() * 600; tono(t0, f, 0.25, 0.09 * v, 'sine'); tono(t0 + 0.05, f * 1.5, 0.3, 0.06 * v, 'sine'); }
      else if (tipo === 'cassa') { tono(t0, 1568, 0.5, 0.12 * v, 'triangle'); tono(t0 + 0.09, 2093, 0.7, 0.1 * v, 'triangle'); rumore(t0, 0.12, 'bandpass', 3000, 2, 0.2 * v); }
      else if (tipo === 'no') { tono(t0, 110, 0.35, 0.12 * v, 'square', 90); }
      else if (tipo === 'bzz') { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 118; const tr = AC.createOscillator(); tr.frequency.value = 9; const tg = AC.createGain(); tg.gain.value = 0.05 * v; const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(0.06 * v, t0 + 0.05); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.7); tr.connect(tg).connect(gn.gain); o.connect(gn).connect(uscita); o.start(t0); tr.start(t0); o.stop(t0 + 0.75); tr.stop(t0 + 0.75); }
      else if (tipo === 'innesco') { for (let k = 0; k < 4; k++) tono(t0 + k * 0.2, 1400 + k * 200, 0.08, 0.12 * v, 'square'); }
      else if (tipo === 'lancio') { rumore(t0, 0.35, 'bandpass', 900, 1.5, 0.35 * v, 2500); }
      // i materiali dei mobili
      else if (tipo === 'metallo') { const f = 300 + Math.random() * 260; tono(t0, f, 0.5 * (0.6 + v * 0.6), 0.1 * v, 'triangle', f * 0.97); tono(t0, f * 2.76, 0.3, 0.05 * v, 'sine'); tono(t0, f * 4.1, 0.18, 0.03 * v, 'sine'); rumore(t0, 0.08, 'highpass', 2500, 1, 0.35 * v); }
      else if (tipo === 'plastica') { rumore(t0, 0.12, 'bandpass', 1300, 2.5, 0.6 * v, 600); tono(t0, 210, 0.1, 0.12 * v, 'square', 120); }
      else if (tipo === 'carne') { rumore(t0, 0.35, 'lowpass', 700, 6, 0.8 * v, 120); tono(t0, 90, 0.3, 0.15 * v, 'sine', 50); rumore(t0 + 0.08, 0.25, 'bandpass', 400, 8, 0.4 * v, 1200); }
      else if (tipo === 'carta') { rumore(t0, 0.16, 'bandpass', 2400, 1.2, 0.45 * v, 900); rumore(t0 + 0.05, 0.12, 'lowpass', 500, 1, 0.3 * v); }
      else if (tipo === 'strascico') { rumore(t0, 0.24, 'bandpass', 260 + Math.random() * 120, 3, 0.35 * v, 180); rumore(t0, 0.2, 'highpass', 1800, 1, 0.08 * v); }
    } catch (e) { }
  }
  const musica = partitura(AC,uscita,rumoreB);
  (ctx.alMenu = ctx.alMenu || new Set()).add(si=>{ if(attiva_) musica.pausa(si); });
  // Mantieni gli indici delle successive texture precalcolate.
  tela(320,240); tela(160,120);
  const nastriTV=nastri(), identM=nastriTV.a, neveM=nastriTV.b;
  function riparaTV(o){
    o.rotto=false; o.fumo=0; o.hp=2;
    o.sc.material=o.mat=o.nastro;
  }
  const rottiM = [0, 1, 2].map(i => new THREE.MeshBasicMaterial({ map: texDi(rottoTex(5400 + i)), color: 0x9a9a9a }));
  const casseM = [new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.5 })];
  const tvs = [];
  const tvGeo = {};
  const tvG = sz => tvGeo[sz] || (tvGeo[sz] = { cassa: cond(new RoundedBoxGeometry(sz * 1.32, sz, sz * 0.95, 3, sz * 0.06)), cornice: cond(new THREE.BoxGeometry(sz * 1.2, sz * 0.88, 0.02)), sc: cond(new THREE.PlaneGeometry(sz, sz * 0.75)) });
  const tv = (sz, x, y, z, guardaX, guardaZ, opt = {}) => {
    sz = Math.round(sz * 20) / 20; const G = tvG(sz);
    const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = Math.atan2(guardaX - x, guardaZ - z); g.add(gr);
    const corpo = new THREE.Group(); gr.add(corpo);
    const cassa = new THREE.Mesh(G.cassa, casseM[opt.cassa != null ? opt.cassa : (r() * 3) | 0]); cassa.castShadow = hi; corpo.add(cassa);
    const cornice = new THREE.Mesh(G.cornice, plasticaM); cornice.position.z = sz * 0.475 - 0.004; corpo.add(cornice);
    const sc = new THREE.Mesh(G.sc, opt.mat || identM); sc.position.set(-sz * 0.08, 0, sz * 0.475 + 0.012); corpo.add(sc);
    const o = { gr, corpo, cassa, sc, cornice, w: sz, h: sz * 0.75, hp: 2, rotto: false, appeso: !!opt.appeso, fase: r() * 6, atrio: false, nastro: sc.material, mat: sc.material, y0: y };
    if (opt.appeso) { for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, HC - y - sz / 2, 4), ferroM); c.position.set(s * sz * 0.45, sz / 2 + (HC - y - sz / 2) / 2, 0); c.raycast = () => { }; corpo.add(c); } }
    [cassa, sc, cornice].forEach(m => { m.userData.tv = o; ostacoli.push(m); });
    tvs.push(o); return o;
  };
  function togliTV(o) { g.remove(o.gr); [o.cassa, o.sc, o.cornice].forEach(m => togli(ostacoli, m)); togli(tvs, o); o.gr.traverse(m => { if (m.isMesh && !m.geometry.userData.condivisa) m.geometry.dispose(); }); }
  function rompiTV(o, dir) {
    if (o.rotto) return; o.rotto = true;
    const mat = rottiM[(r() * 3) | 0];
    o.sc.material = mat;
    o.mat = mat; o.fumo = 4;
    o.sc.getWorldPosition(tmp); g.worldToLocal(tmp);
    E.emetti(tmp, dir || V3(0, 0.4, 0), 24, 2.4, VETRO, 1.2); E.emetti(tmp, V3(0, 0.8, 0), 14, 3.2, COLORI.SCINTILLA, 1.6);
    suono('vetro', 0.8); suono('zap', 0.6);
    if (o.appeso && r() < 0.5) o.cade = 0.001;
  }

  /* ---------------- le luci: i neon delle stanze, poche luci vere date ai piu' vicini ---------------- */
  const PUNTI = [{ x: -3.7, y: 3.1, z: 0.8, col: 0x3aff6a, r: 0.5, k: 1.2 }, { x: -3.7, y: 3.1, z: -0.8, col: 0x3aff6a, r: 0.5, k: 1.2 }, { x: 0.35, y: 2.75, z: -1.2, col: 0x6aff5a, r: 0.6, k: 0.8 }, { x: -2.9, y: 1.7, z: 0, col: 0x5aff70, r: 0.35, k: 1.6 }];   // l'atrio
  const luci = [];   // le plafoniere delle stanze caricate
  const NL = hi ? 6 : 3;
  const poolL = Array.from({ length: NL }, () => { const l = new THREE.PointLight(0xdfe6ff, 0, 9, 1.4); g.add(l); return l; });
  const neonGeo = cond(new THREE.BoxGeometry(1.25, 0.05, 0.2));

  /* ---------------- i mobili: ognuno riceve (add, col) della sua stanza ---------------- */
  const scatola = (w, h, d, x, y, z, ry = 0) => { const ge = new THREE.BoxGeometry(w, h, d); if (ry) ge.rotateY(ry); ge.translate(x, y, z); return ge; };
  const ruota = (ry, lx, lz) => [lx * Math.cos(ry) + lz * Math.sin(ry), -lx * Math.sin(ry) + lz * Math.cos(ry)];
  function tavolo(K, x, z, w, d, ry = 0, mat = legnoM) {
    K.add(scatola(w, 0.05, d, x, 0.78, z, ry), mat);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [ox, oz] = ruota(ry, sx * (w / 2 - 0.05), sz * (d / 2 - 0.05)); K.add(scatola(0.05, 0.76, 0.05, x + ox, 0.38, z + oz), ferroM); }
    K.col(x, z, Math.abs(Math.cos(ry)) > 0.5 ? w : d, Math.abs(Math.cos(ry)) > 0.5 ? d : w);
  }
  function sedia(K, x, z, ry) {
    K.add(scatola(0.44, 0.05, 0.42, x, 0.46, z, ry), plasticaM);
    const [bx, bz] = ruota(ry, 0, 0.2); K.add(scatola(0.44, 0.5, 0.05, x + bx, 0.72, z + bz, ry), plasticaM);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [ox, oz] = ruota(ry, sx * 0.19, sz * 0.18); K.add(scatola(0.035, 0.45, 0.035, x + ox, 0.22, z + oz), ferroM); }
  }
  function monitor(K, x, y, z, ry) {   // il monitor a tubo, spento
    const [ox, oz] = ruota(ry, 0, -0.05); K.add(scatola(0.42, 0.36, 0.4, x + ox, y + 0.2, z + oz, ry), plasticaB);
    const [sx, sz] = ruota(ry, 0, 0.152); K.add(scatola(0.34, 0.27, 0.01, x + sx, y + 0.21, z + sz, ry), vhsM);
  }
  function treppiede(K, x, z, ry) {
    for (let k = 0; k < 3; k++) { const a = ry + k * 2.094; const ge = new THREE.CylinderGeometry(0.015, 0.02, 1.45, 6); ge.translate(0, 0.72, 0); ge.rotateX(0.32); ge.rotateY(a); ge.translate(x, 0, z); K.add(ge, ferroM); }
    K.add(scatola(0.22, 0.26, 0.5, x, 1.52, z, ry), plasticaM); { const ge = new THREE.CylinderGeometry(0.09, 0.1, 0.22, 14); ge.rotateX(Math.PI / 2); ge.rotateY(ry); ge.translate(x + Math.sin(ry) * 0.3, 1.52, z + Math.cos(ry) * 0.3); K.add(ge, ferroM); }
    K.col(x, z, 0.6, 0.6);
  }
  function poltrona(K, x, z, ry) {
    const R = (lx, lz) => { const [a, b] = ruota(ry, lx, lz); return [x + a, z + b]; };
    { const [px, pz] = R(0, 0); const ge = new THREE.CylinderGeometry(0.22, 0.3, 0.45, 16); ge.translate(px, 0.22, pz); K.add(ge, plasticaB); }
    { const ge = new RoundedBoxGeometry(0.62, 0.14, 0.75, 2, 0.05); ge.translate(0, 0.55, 0.05); ge.rotateY(ry); ge.translate(x, 0, z); K.add(ge, pelleM); }
    { const ge = new RoundedBoxGeometry(0.58, 0.12, 0.8, 2, 0.05); ge.rotateX(-1.05); ge.translate(0, 0.95, -0.4); ge.rotateY(ry); ge.translate(x, 0, z); K.add(ge, pelleM); }
    { const ge = new RoundedBoxGeometry(0.5, 0.12, 0.6, 2, 0.05); ge.rotateX(0.35); ge.translate(0, 0.5, 0.62); ge.rotateY(ry); ge.translate(x, 0, z); K.add(ge, pelleM); }
    { const [px, pz] = R(0.55, -0.1); K.add(scatola(0.06, 1.7, 0.06, px, 0.85, pz), cromoM); const ge = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8); ge.rotateZ(Math.PI / 2); ge.translate(0.1, 0, 0); ge.rotateY(ry + 0.5); ge.translate(px, 1.72, pz); K.add(ge, cromoM); const [lx, lz] = R(-0.05, 0.25); const lg = new THREE.CylinderGeometry(0.06, 0.14, 0.12, 16); lg.translate(lx, 1.62, lz); K.add(lg, plasticaB); }
    { const [px, pz] = R(-0.6, 0.3); K.add(scatola(0.4, 0.04, 0.3, px, 0.95, pz, ry), plasticaB); K.add(scatola(0.05, 0.95, 0.05, px, 0.47, pz), cromoM); }
    const [cx2, cz2] = R(0, 0.1); K.col(cx2, cz2, 0.85, 0.85);
  }
  // lo scaffale di ferro con i cartoni delle lampade (lungo l'asse x o z)
  function scaffale(K, x, z, lungo, lungoX, rr) {
    const w = lungoX ? lungo : 0.5, d = lungoX ? 0.5 : lungo;
    for (const y of [0.1, 0.75, 1.4, 2.05]) K.add(scatola(w, 0.03, d, x, y, z), grigioM);
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) K.add(scatola(0.04, 2.2, 0.04, x + (lungoX ? sa * (lungo / 2 - 0.03) : sb * 0.22), 1.1, z + (lungoX ? sb * 0.22 : sa * (lungo / 2 - 0.03))), verdeM);
    for (const y of [0.13, 0.78, 1.43, 2.08]) { let a = -lungo / 2 + 0.2; while (a < lungo / 2 - 0.2) { const lw = 0.32, lh = 0.22 + rr() * 0.12; if (rr() < 0.8) { const ox = lungoX ? a + lw / 2 : (rr() - 0.5) * 0.08, oz = lungoX ? (rr() - 0.5) * 0.08 : a + lw / 2; K.add(scatola(lungoX ? lw : 0.3, lh, lungoX ? 0.3 : lw, x + ox, y + lh / 2, z + oz, (rr() - 0.5) * 0.1), cartoneM); } a += lw + 0.04; } }
    K.col(x, z, w + 0.05, d + 0.05);
  }
  function schedario(K, x, z, ry) { K.add(scatola(0.5, 1.3, 0.6, x, 0.65, z, ry), grigioM); for (let k = 0; k < 4; k++) { const [ox, oz] = ruota(ry, 0, 0.305); K.add(scatola(0.12, 0.03, 0.02, x + ox, 0.25 + k * 0.3, z + oz, ry), cromoM); } K.col(x, z, 0.6, 0.6); }
  function macerie(K, x, z, n, s, rr) { for (let k = 0; k < n; k++) { const q = 0.05 + rr() * 0.14, ge = new THREE.DodecahedronGeometry(1, 0); ge.scale(q * (1 + rr()), q * 0.6, q * (1 + rr())); ge.rotateY(rr() * 6); ge.translate(x + (rr() - 0.5) * s, q * 0.3, z + (rr() - 0.5) * s); K.add(ge, k % 3 ? macerieM : mattD, false); } }
  function fogli(K, n, rr, cx, cz) { for (let k = 0; k < n; k++) { const ge = new THREE.PlaneGeometry(0.21, 0.29); ge.rotateX(-Math.PI / 2); ge.rotateY(rr() * 6.28); ge.translate(cx + (rr() - 0.5) * 7, 0.006 + k * 0.0003, cz + (rr() - 0.5) * 7); K.add(ge, fogliM, false); } }
  // le budella che pendono dal controsoffitto, il sangue per terra, gli organi
  function budella(K, rr, cx, cz, n) { for (let k = 0; k < n; k++) { const x0 = cx + (rr() - 0.5) * 6, z0 = cz + (rr() - 0.5) * 6, x1 = x0 + (rr() - 0.5) * 2.5, z1 = z0 + (rr() - 0.5) * 2.5, giu = 0.6 + rr() * 1.4; const cu = new THREE.CatmullRomCurve3([V3(x0, HC + 0.05, z0), V3((x0 + x1) / 2, HC - giu, (z0 + z1) / 2), V3(x1, HC + 0.05, z1)]); K.add(new THREE.TubeGeometry(cu, 14, 0.05 + rr() * 0.05, 6), budellaM, false); } }
  function sangue(K, rr, cx, cz, n, s) { for (let k = 0; k < n; k++) { const ge = new THREE.CircleGeometry(s * (0.4 + rr() * 0.8), 12); ge.scale(1, 0.5 + rr() * 0.8, 1); ge.rotateX(-Math.PI / 2); ge.rotateY(rr() * 6); ge.translate(cx + (rr() - 0.5) * 6.5, 0.007 + k * 0.0004, cz + (rr() - 0.5) * 6.5); K.add(ge, sangueM, false); } }
  function organo(K, rr, x, y, z, s, solido = false) { const ge = new THREE.SphereGeometry(1, 12, 9); ge.scale(s * (0.7 + rr() * 0.6), s * (0.6 + rr() * 0.6), s * (0.7 + rr() * 0.6)); ge.translate(x, y, z); K.add(ge, organoM, solido); }

  /* IL SUPERMERCATO (le tre stanze oltre l'atrio): scaffali a isola pieni di roba, i frigoriferi, le casse,
     i cartelli appesi che dondolano, un carrello che si muove da solo, la roba che ogni tanto cade dagli scaffali */
  const PAL = [0xd8342a, 0xf0c030, 0x2a6ad8, 0x3aa84a, 0xe8e0d0, 0xd86a1a, 0x8a3ab8, 0x1a1a1a, 0x3dff62, 0xff6a9a];
  /* GLI ALIMENTI: ognuno col suo pacco e la sua etichetta (marca Lucidus): cereali, pasta, biscotti, latte,
     pelati, zuppa, acqua, vino, olio, mele, arance, pane, pizze surgelate, gelato, succo, caffe'. Ogni tipo e' un
     disegno solo (istanze), e sullo scaffale stanno in fila, come in un supermercato vero. */
  const CIBI = (() => {
    const F = '900 {s}px Inconsolata, Consolas, monospace';
    const tela = (fondo, fn) => { const c = telaLibera(256, 256), f = c.getContext('2d'); f.fillStyle = fondo; f.fillRect(0, 0, 256, 256); fn(f); return texLibera(c); };
    const scritta = (f, t, col, y, sz = 44) => { f.fillStyle = col; f.font = F.replace('{s}', sz); f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText(t, 128, y); };
    const marca = (f, col) => { f.fillStyle = col; f.font = F.replace('{s}', 18); f.textAlign = 'center'; f.fillText('· LUCIDUS ·', 128, 236); };
    const tonda = (f, x, y, rr, col) => { f.fillStyle = col; f.beginPath(); f.arc(x, y, rr, 0, 7); f.fill(); };
    const scatola = cond(new THREE.BoxGeometry(1, 1, 1)), lattina = cond(new THREE.CylinderGeometry(0.5, 0.5, 1, 16)), palla = cond(new THREE.SphereGeometry(0.5, 12, 9)), filone = cond(new THREE.CapsuleGeometry(0.5, 1, 4, 10));
    const bottiglia = cond(new THREE.LatheGeometry([[0, 0], [0.48, 0], [0.5, 0.04], [0.5, 0.56], [0.42, 0.68], [0.18, 0.8], [0.16, 0.96], [0.18, 1], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 16).translate(0, -0.5, 0));   // centrata come le scatole: poggia sul ripiano, non galleggia
    const vasetto = cond(new THREE.CylinderGeometry(0.5, 0.45, 1, 16));
    const M = (map, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.55 }, o));
    return [
      { n: 'cereali', geo: scatola, w: 0.2, h: 0.3, d: 0.08, mat: M(tela('#e8b020', f => { scritta(f, 'FLAKES', '#8a1a10', 60, 52); tonda(f, 128, 150, 56, '#f4f0e8'); for (let k = 0; k < 40; k++) tonda(f, 90 + Math.random() * 76, 128 + Math.random() * 40, 6, '#d8902a'); marca(f, '#3a1a0a'); })) },
      { n: 'pasta', geo: scatola, w: 0.12, h: 0.24, d: 0.07, mat: M(tela('#1a4aa8', f => { scritta(f, 'PASTA', '#f0ead8', 50, 50); f.fillStyle = '#f4e8a0'; f.fillRect(50, 90, 156, 110); f.strokeStyle = '#d8b040'; f.lineWidth = 5; for (let k = 0; k < 14; k++) { f.beginPath(); f.moveTo(58 + k * 10, 96); f.lineTo(52 + k * 10, 194); f.stroke(); } marca(f, '#f0ead8'); })) },
      { n: 'biscotti', geo: scatola, w: 0.18, h: 0.1, d: 0.1, mat: M(tela('#6a3a1a', f => { scritta(f, 'BISCOTTI', '#f8e8c0', 56, 38); for (let k = 0; k < 6; k++) { tonda(f, 50 + k * 32, 150, 20, '#c88a3a'); tonda(f, 50 + k * 32, 150, 6, '#5a2a10'); } marca(f, '#f8e8c0'); })) },
      { n: 'latte', geo: scatola, w: 0.1, h: 0.22, d: 0.1, mat: M(tela('#f4f4f0', f => { f.fillStyle = '#2a6ad8'; f.fillRect(0, 150, 256, 106); scritta(f, 'LATTE', '#2a6ad8', 60, 52); scritta(f, 'intero', '#f4f4f0', 190, 30); marca(f, '#f4f4f0'); })) },
      { n: 'pelati', geo: lattina, w: 0.09, h: 0.12, d: 0.09, mat: M(tela('#c4211c', f => { for (let k = 0; k < 4; k++) tonda(f, 32 + k * 64, 150, 26, '#e84a2a'); scritta(f, 'PELATI', '#f0ead8', 60, 44); marca(f, '#f0ead8'); }), { metalness: 0.4, roughness: 0.35 }) },
      { n: 'zuppa', geo: lattina, w: 0.1, h: 0.11, d: 0.1, mat: M(tela('#f0c030', f => { f.fillStyle = '#c4211c'; f.fillRect(0, 0, 256, 90); scritta(f, 'ZUPPA', '#f0ead8', 46, 44); for (let k = 0; k < 4; k++) tonda(f, 32 + k * 64, 160, 24, '#d86a1a'); marca(f, '#3a1a0a'); }), { metalness: 0.4, roughness: 0.35 }) },
      { n: 'acqua', geo: bottiglia, w: 0.09, h: 0.32, d: 0.09, mat: M(tela('#9ad8f0', f => { f.fillStyle = '#2a6ad8'; f.fillRect(0, 80, 256, 70); scritta(f, 'ACQUA', '#f4f4f0', 116, 40); }), { transparent: true, opacity: 0.85, roughness: 0.1 }) },
      { n: 'vino', geo: bottiglia, w: 0.08, h: 0.34, d: 0.08, mat: M(tela('#1a3a1a', f => { f.fillStyle = '#e8dcc0'; f.fillRect(0, 60, 256, 90); scritta(f, 'ROSSO', '#6a0a1a', 104, 40); }), { roughness: 0.15, metalness: 0.2 }) },
      { n: 'olio', geo: bottiglia, w: 0.08, h: 0.3, d: 0.08, mat: M(tela('#8a9a2a', f => { f.fillStyle = '#f4ecd0'; f.fillRect(0, 60, 256, 90); scritta(f, 'OLIO', '#3a4a0a', 104, 44); }), { roughness: 0.15, transparent: true, opacity: 0.9 }) },
      { n: 'mela', geo: palla, w: 0.08, h: 0.075, d: 0.08, mat: new THREE.MeshStandardMaterial({ color: 0xb8201a, roughness: 0.35 }) },
      { n: 'arancia', geo: palla, w: 0.085, h: 0.085, d: 0.085, mat: new THREE.MeshStandardMaterial({ color: 0xe8801a, roughness: 0.7 }) },
      { n: 'pane', geo: filone, w: 0.1, h: 0.16, d: 0.1, mat: new THREE.MeshStandardMaterial({ color: 0xb8803a, roughness: 0.9 }), sdraiato: true },
      { n: 'pizza', geo: scatola, w: 0.28, h: 0.04, d: 0.28, mat: M(tela('#f4f0e8', f => { tonda(f, 128, 128, 100, '#d8a050'); tonda(f, 128, 128, 86, '#c4311c'); for (let k = 0; k < 9; k++) tonda(f, 80 + Math.random() * 96, 80 + Math.random() * 96, 12, '#f4e8b0'); scritta(f, 'PIZZA', '#1a1a1a', 24, 30); })) },
      { n: 'gelato', geo: vasetto, w: 0.12, h: 0.09, d: 0.12, mat: M(tela('#f4d8e8', f => { scritta(f, 'GELATO', '#8a2a5a', 70, 40); tonda(f, 80, 160, 30, '#f8f0d8'); tonda(f, 128, 150, 30, '#e88aa8'); tonda(f, 176, 160, 30, '#6a3a1a'); })) },
      { n: 'succo', geo: scatola, w: 0.09, h: 0.2, d: 0.06, mat: M(tela('#3aa84a', f => { tonda(f, 128, 150, 50, '#e8801a'); scritta(f, 'SUCCO', '#f4f4f0', 56, 44); marca(f, '#f4f4f0'); })) },
      { n: 'caffe', geo: vasetto, w: 0.1, h: 0.14, d: 0.1, mat: M(tela('#2a1a10', f => { scritta(f, 'CAFFÈ', '#d8b070', 80, 44); tonda(f, 128, 160, 36, '#5a3a20'); marca(f, '#d8b070'); }), { roughness: 0.4 }) }
    ];
  })();
  const CIBO = {}; CIBI.forEach((c, k) => { CIBO[c.n] = k; });
  const SCAFFALE = ['cereali', 'pasta', 'biscotti', 'pelati', 'zuppa', 'acqua', 'vino', 'olio', 'caffe', 'succo', 'latte'].map(n => CIBO[n]);
  // una fila dello stesso prodotto, come sugli scaffali veri
  function fila(lista, x0, y, z0, dx, dz, lungo, tipo, rnd) { const C = CIBI[tipo], passo = Math.max(C.w, C.d) + 0.03; for (let a = 0; a < lungo - passo * 0.5; a += passo) { if (rnd() < 0.07) continue; lista.push([x0 + dx * a, y, z0 + dz * a, tipo, rnd()]); } }
  // le istanze: un disegno per tipo di alimento
  function mettiProdotti(lista, ce) {
    const per = new Map();
    for (const q of lista) { if (!per.has(q[3])) per.set(q[3], []); per.get(q[3]).push(q); }
    const Mq = new THREE.Matrix4(), qq = new THREE.Quaternion(), qx = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), Math.PI / 2), su = V3(0, 1, 0);
    per.forEach((arr, t) => {
      const C = CIBI[t], m = new THREE.InstancedMesh(C.geo, C.mat, arr.length);
      arr.forEach((q, k) => { const [x, y, z, , j] = q; const sc = 0.94 + j * 0.12; qq.setFromAxisAngle(su, (j - 0.5) * 0.35); if (C.sdraiato) qq.multiply(qx); Mq.compose(V3(x, y + (C.sdraiato ? C.w * sc / 2 : C.h * sc / 2), z), qq, V3(C.w * sc, C.h * sc, C.d * sc)); m.setMatrixAt(k, Mq); q.m = m; q.k = k; q.mx = Mq.clone(); });
      m.castShadow = hi; m.raycast = () => { }; g.add(m); ce.mesh.push(m);
    });
  }

  const scatolaG = cond(new THREE.BoxGeometry(1, 1, 1)), lattinaG = cond(new THREE.CylinderGeometry(0.5, 0.5, 1, 10)), bottigliaG = cond(new THREE.CylinderGeometry(0.22, 0.5, 1, 8));
  const prodM = new THREE.MeshStandardMaterial({ roughness: 0.55 }), lattM = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.6 }), bottM = new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.8 });
  const freddoM = new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: 0x2a6a98, emissiveIntensity: 0.5, transparent: true, opacity: 0.4, roughness: 0.05 });
  const frigoM = (() => { const t = texLibera(frigoTela(telaLibera)); return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.12 }); })();
  const nastroM = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.35 });
  const carrelloM = new THREE.MeshStandardMaterial({ color: 0xa8aab0, metalness: 0.9, roughness: 0.3, wireframe: true });
  const ledM = new THREE.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xffe0a8, emissiveIntensity: 1.7 });   // la striscia accesa sotto ogni ripiano
  const prezziM = (() => { const c = telaLibera(256, 16), f = c.getContext('2d'); f.fillStyle = '#e8c43a'; f.fillRect(0, 0, 256, 16); for (let x = 4; x < 256; x += 32) { f.fillStyle = '#fbf7ea'; f.fillRect(x, 2, 24, 12); f.fillStyle = '#a81a14'; f.fillRect(x + 3, 4, 12, 8); f.fillStyle = '#222'; f.fillRect(x + 17, 5, 5, 2); f.fillRect(x + 17, 9, 5, 2); } return new THREE.MeshStandardMaterial({ map: texLibera(c), roughness: 0.5, emissive: 0x2a2410 }); })();
  const ripiano = (K, x, y, z, lungo, prof, lungoX) => { for (const e of [-1, 1]) {
    const s = (h, sp, yy, off, m) => { const ge = scatola(lungoX ? lungo : sp, h, lungoX ? sp : lungo, x + (lungoX ? 0 : e * (prof / 2 + off)), yy, z + (lungoX ? e * (prof / 2 + off) : 0)); if (m === prezziM) { const u = ge.attributes.uv; for (let q = 0; q < u.count; q++) u.setX(q, u.getX(q) * lungo); } K.add(ge, m, false); };
    s(0.045, 0.012, y, 0.004, prezziM); s(0.012, 0.03, y - 0.024, -0.03, ledM); } };
  const cartelloT = {};
  function cartello(testo, colore = '#c4211c', fondo = '#f0ead8') {
    const k = testo + colore; if (cartelloT[k]) return cartelloT[k];
    const c = telaLibera(256, 96), f = c.getContext('2d'); f.fillStyle = fondo; f.fillRect(0, 0, 256, 96); f.strokeStyle = colore; f.lineWidth = 6; f.strokeRect(5, 5, 246, 86); f.fillStyle = colore; f.font = '900 44px Inconsolata, Consolas, monospace'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText(testo, 128, 50);
    return (cartelloT[k] = (t => new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.6, side: THREE.DoubleSide }))(texLibera(c)));
  }
  function arredaMercato(ce, K) {
    const { cx, cz, i, j } = ce, rp = rng(5400 + i * 7 + j * 13 + 100), prodotti = [];
    const gondola = (x, z, lungo, lungoX) => {
      K.mob('metallo', 12, () => {
      const w = lungoX ? lungo : 0.72, d = lungoX ? 0.72 : lungo;
      K.add(scatola(lungoX ? lungo : 0.08, 1.75, lungoX ? 0.08 : lungo, x, 0.875, z), grigioM);
      for (const y of [0.1, 0.5, 0.9, 1.3]) { K.add(scatola(w, 0.03, d, x, y, z), grigioM); if (y > 0.2) ripiano(K, x, y, z, lungo - 0.08, 0.72, lungoX); }
      ripiano(K, x, 1.74, z, lungo - 0.08, 0.72, lungoX);
      K.add(scatola(w + 0.04, 0.14, d + 0.04, x, 1.82, z), verdeM);
      for (const e of [-1, 1]) K.add(scatola(lungoX ? 0.06 : w + 0.06, 1.9, lungoX ? d + 0.06 : 0.06, lungoX ? x + e * lungo / 2 : x, 0.95, lungoX ? z : z + e * lungo / 2), verdeM);   // le testate
      K.col(x, z, w + 0.08, d + 0.08);
      });
      for (const y of [0.115, 0.515, 0.915, 1.315]) for (const lato of [-1, 1]) {
        // ogni ripiano: due o tre prodotti, in file
        const parti = 2 + (rp() < 0.5 ? 1 : 0), tratto = (lungo - 0.24) / parti;
        for (let q = 0; q < parti; q++) { const tipo = SCAFFALE[(rp() * SCAFFALE.length) | 0], a0 = -lungo / 2 + 0.12 + q * tratto; fila(prodotti, lungoX ? x + a0 : x + lato * 0.2, y, lungoX ? z + lato * 0.2 : z + a0, lungoX ? 1 : 0, lungoX ? 0 : 1, tratto, tipo, rp); }
      }
    };
    const frigo = (x, z, ry) => {   // il frigorifero verticale, la porta a vetri che fa luce fredda
      K.mob('vetro', 6, () => { K.add(scatola(1.0, 2.1, 0.8, x, 1.05, z, ry), plasticaB); K.col(x, z, 1.0, 1.0);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.8), frigoM); const [ox, oz] = ruota(ry, 0, 0.41); v.position.set(x + ox, 1.1, z + oz); v.rotation.y = ry; v.raycast = () => { }; g.add(v); ce.mesh.push(v); K.extra(v); });
      for (let k = 0; k < 4; k++) { const tipo = CIBO[['latte', 'succo', 'latte', 'acqua'][k]]; for (let q = 0; q < 5; q++) { const [px, pz] = ruota(ry, -0.3 + q * 0.15, 0.2); prodotti.push([x + px, 0.3 + k * 0.42, z + pz, tipo, rp()]); } }
      ce.anim.push(t => { frigoM.emissiveIntensity = 0.5 + Math.sin(t * 1.3) * 0.05; }); { const [ox, oz] = ruota(ry, 0, 0.45); ce.punti.push({ x: x + ox, y: 1.2, z: z + oz, col: 0x8ad8ff, r: 0.6, k: 0.9 }); }
    };
    const pozzo = (x, z, lungoX) => { K.mob('plastica', 8, () => { K.add(scatola(lungoX ? 2.2 : 0.95, 0.85, lungoX ? 0.95 : 2.2, x, 0.425, z), plasticaB); K.col(x, z, lungoX ? 2.3 : 1.0, lungoX ? 1.0 : 2.3); const v = new THREE.Mesh(new THREE.PlaneGeometry(lungoX ? 2.0 : 0.8, lungoX ? 0.8 : 2.0), freddoM); v.rotation.x = -Math.PI / 2; v.position.set(x, 0.86, z); v.raycast = () => { }; g.add(v); ce.mesh.push(v); K.extra(v); }); ce.fumo = ce.fumo || []; ce.fumo.push([x, z]); };
    const appeso = (testo, x, z, ry, col) => {   // il cartello appeso al soffitto: dondola
      const gr = new THREE.Group(); gr.position.set(x, HC - 0.02, z); gr.rotation.y = ry; g.add(gr); ce.mesh.push(gr);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.48), cartello(testo, col)); m.position.y = -0.62; m.raycast = () => { }; gr.add(m);
      for (const e of [-0.5, 0.5]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 4), ferroM); f.position.set(e, -0.2, 0); f.raycast = () => { }; gr.add(f); }
      const ph = rp() * 6; ce.anim.push(t => { gr.rotation.z = Math.sin(t * 0.9 + ph) * 0.05; gr.rotation.x = Math.sin(t * 0.6 + ph * 2) * 0.04; });
    };
    if (i === 1 && j === 0) {   // gli scaffali lunghi
      gondola(cx - 1.7, cz - 0.2, 4.4, false); gondola(cx + 0.9, cz - 0.2, 4.4, false);
      K.mob('carta', 4, () => { K.add(scatola(1.2, 0.14, 1.0, cx + 2.9, 0.07, cz + 2.9), legnoM); for (let k = 0; k < 6; k++) K.add(scatola(0.38, 0.3, 0.32, cx + 2.6 + (k % 3) * 0.3, 0.29 + Math.floor(k / 3) * 0.3, cz + 2.9, (rp() - 0.5) * 0.2), cartoneM); K.col(cx + 2.9, cz + 2.9, 1.2, 1.0); });
      appeso('OFFERTE', cx - 0.4, cz - 1.5, 0, '#c4211c'); appeso('-50%', cx - 0.4, cz + 1.8, 0, '#1a6a2a');
      // la frutta e il pane: le cassette di legno
      [['mela', 2.8, 0.6], ['arancia', 2.8, -0.5], ['pane', 2.8, -1.6]].forEach(([n, ox, oz]) => {
        const bx = cx + ox, bz = cz + oz; K.mob('legno', 3, () => { K.add(scatola(0.9, 0.06, 0.7, bx, 0.7, bz), legnoM); for (const e of [-1, 1]) { K.add(scatola(0.9, 0.22, 0.03, bx, 0.82, bz + e * 0.34), legnoM); K.add(scatola(0.03, 0.22, 0.7, bx + e * 0.44, 0.82, bz), legnoM); } K.add(scatola(0.06, 0.7, 0.06, bx - 0.4, 0.35, bz - 0.3), legnoM); K.add(scatola(0.06, 0.7, 0.06, bx + 0.4, 0.35, bz + 0.3), legnoM); K.col(bx, bz, 0.95, 0.75); });
        const C = CIBI[CIBO[n]]; for (let a = -0.36; a < 0.36; a += C.w + 0.01) for (let b = -0.28; b < 0.28; b += C.d + 0.01) for (let h = 0; h < (n === 'pane' ? 1 : 2); h++) prodotti.push([bx + a + (h ? C.w / 2 : 0), 0.73 + h * C.h * 0.8, bz + b + (n === 'pane' ? 0 : h ? C.d / 2 : 0), CIBO[n], rp()]);
      });
      appeso('FRUTTA E PANE', cx + 2.8, cz - 0.5, Math.PI / 2, '#3a8a2a');
      // il carrello che va da solo, avanti e indietro nella corsia
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.48, 0.82, 2, 2, 3), carrelloM); car.position.set(cx - 0.4, 0.55, cz); car.raycast = () => { }; g.add(car); ce.mesh.push(car);
      let cz2 = cz, verso = 1, fermo = 0;
      ce.anim.push((t, dt) => { if (fermo > 0) { fermo -= dt; return; } cz2 += verso * dt * 0.35; car.rotation.y = Math.sin(t * 3) * 0.03; if (Math.abs(cz2 - cz) > 2.6) { verso *= -1; fermo = 2 + Math.random() * 4; suono('tink', 0.25); } car.position.z = cz2; });
    } else if (i === 0 && j === -1) {   // i frigoriferi e i surgelati
      frigo(cx - 3.2, cz - 3.2, Math.PI / 4); frigo(cx + 3.0, cz - 3.2, -Math.PI / 4);
      pozzo(cx - 1.5, cz - 0.4, true); pozzo(cx + 1.5, cz - 0.4, true);
      for (const px of [-1.5, 1.5]) for (let q = 0; q < 6; q++) for (let h = 0; h < 2; h++) prodotti.push([cx + px - 0.85 + q * 0.32, 0.4 + h * 0.05, cz - 0.4 + (px < 0 ? 0 : (q % 2 ? 0.15 : -0.15)), px < 0 ? CIBO.pizza : CIBO.gelato, rp()]);   // dentro: pizze e gelati
      appeso('SURGELATI', cx, cz - 2.2, 0, '#2a6ad8');
      gondola(cx, cz + 2.0, 3.2, true);
    } else if (i === 1 && j === -1) {   // le casse
      for (let k = 0; k < 3; k++) {
        const x = cx - 2.4 + k * 2.2;
        K.mob('plastica', 10, () => { K.add(scatola(0.62, 0.95, 2.0, x, 0.475, cz + 0.4), plasticaB); K.add(scatola(0.5, 0.02, 1.7, x, 0.96, cz + 0.45), nastroM); K.col(x, cz + 0.4, 0.7, 2.1);
        K.add(scatola(0.3, 0.22, 0.3, x, 1.07, cz - 0.4), ferroM); K.add(scatola(0.26, 0.14, 0.04, x + 0.02, 1.25, cz - 0.42, 0.2), plasticaM);
        K.add(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6).translate(x + 0.25, 1.65, cz - 0.6), cromoM); });
        const n = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.06), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: k === 1 ? 0x3dff62 : 0xff2a1a, emissiveIntensity: 1.6 })); n.position.set(x + 0.25, 2.45, cz - 0.6); n.raycast = () => { }; g.add(n); ce.mesh.push(n);
        const ph = k * 2; ce.anim.push(t => { n.material.emissiveIntensity = (Math.sin(t * 2 + ph) > 0.8 && k !== 1) ? 0.2 : 1.6; });
        for (let q = 0; q < 6; q++) prodotti.push([x + (rp() - 0.5) * 0.3, 0.98, cz + 0.2 + q * 0.22, (rp() * CIBI.length) | 0, rp()]);   // la spesa lasciata sul nastro
      }
      appeso('CASSE', cx, cz - 1.8, 0, '#1a1a1a'); appeso('TUTTO DEVE ANDARE', cx + 2.2, cz + 2.4, Math.PI / 2, '#c4211c');
      gondola(cx + 3.0, cz - 3.0, 1.6, true);
    }
    mettiProdotti(prodotti, ce);
    ce.prodotti = prodotti; ce.cadeT = 6 + rp() * 8;
  }
  // il supermercato vive: i cartelli dondolano, il carrello va, la roba cade, il freddo fuma
  function animaMercato(t, dt, cam) {
    celle.forEach(ce => {
      if (!ce.anim) return;
      if (Math.abs(ce.cx - cam.x) > 14 || Math.abs(ce.cz - cam.z) > 14) return;
      ce.anim.forEach(f => f(t, dt));
      if (ce.fumo && Math.random() < dt * 6) { const [x, z] = ce.fumo[(Math.random() * ce.fumo.length) | 0]; E.emetti(V3(x + (Math.random() - 0.5) * 1.6, 0.9, z + (Math.random() - 0.5) * 0.6), V3(0, 0.15, 0), 1, 0.25, [[0.8, 0.9, 1]], 0.4); }
      if (ce.prodotti && ce.prodotti.length) { ce.cadeT -= dt; if (ce.cadeT <= 0) { ce.cadeT = 8 + Math.random() * 12; const [x, y, z, tp] = ce.prodotti[(Math.random() * ce.prodotti.length) | 0]; if (y > 0.4) { const C = CIBI[tp], m = new THREE.Mesh(C.geo, C.mat); m.scale.set(C.w, C.h, C.d); m.position.set(x, y + 0.12, z); m.raycast = () => { }; g.add(m); E.lancia(m, V3((Math.random() - 0.5) * 1.2, 0.6, (Math.random() - 0.5) * 1.2), V3(Math.random() * 6, Math.random() * 6, Math.random() * 6), true); detrito(m, 25); setTimeout(() => suono('tonfo', 0.35), 450); } } }
    });
  }
  function vhs(K, n, rr, cx, cz) { for (let k = 0; k < n; k++) K.add(scatola(0.19, 0.025, 0.1, cx + (rr() - 0.5) * 6, 0.013, cz + (rr() - 0.5) * 6, rr() * 6), vhsM, false); }

  /* ---------------- le casse di legno: si spaccano, dentro c'e' roba ---------------- */
  /* LE COSE SCIOLTE: casse, armadietti, carrelli. Si spingono (cammina contro), si spaccano.
     Con le cose sciolte ti barrichi: i nemici bloccati le prendono a colpi, il bruto le sfonda. */
  const casseRotte = new Set(), posSciolti = new Map();
  const armadioGeo = cond((() => { const P = [new THREE.BoxGeometry(0.9, 1.9, 0.5).translate(0, 0, 0)]; for (const sx of [-1, 1]) { P.push(new THREE.BoxGeometry(0.42, 1.8, 0.02).translate(sx * 0.22, 0, 0.26)); P.push(new THREE.BoxGeometry(0.03, 0.14, 0.03).translate(sx * 0.04, 0.05, 0.28)); for (let k = 0; k < 4; k++) P.push(new THREE.BoxGeometry(0.26, 0.015, 0.01).translate(sx * 0.22, 0.7 + k * 0.04, 0.275)); } return mergeGeometries(P.map(q => q.toNonIndexed()), false); })());
  const carrelloGeo = cond(new THREE.BoxGeometry(0.55, 0.5, 0.85, 2, 2, 3));
  const armadioM = new THREE.MeshStandardMaterial({ color: 0x5a6a62, metalness: 0.55, roughness: 0.55 });
  const SCIOLTI = {
    cassa: { geo: cassaGeo, mat: 'legno', M: () => cassaM, w: 0.75, d: 0.75, y: 0.35, hp: 3, vel: 1.5 },
    armadio: { geo: armadioGeo, mat: 'metallo', M: () => armadioM, w: 0.95, d: 0.55, y: 0.95, hp: 9, vel: 0.95 },
    carrello: { geo: carrelloGeo, mat: 'metallo', M: () => carrelloM, w: 0.7, d: 0.7, y: 0.55, hp: 4, vel: 2.3 }
  };
  function sciolto(ce, tipo, x, z, idx, ry) {
    const chiave = ce.key * 8 + idx; if (casseRotte.has(chiave)) return null;
    const S = SCIOLTI[tipo], pos = posSciolti.get(chiave); if (pos) { x = pos[0]; z = pos[1]; }
    const ruot = tipo === 'cassa' ? (hash(ce.i, ce.j, 60 + idx) - 0.5) * 0.5 : (ry || 0), girato = Math.abs(Math.sin(ruot)) > 0.7;
    const m = new THREE.Mesh(S.geo, S.M()); m.position.set(x, S.y, z); m.rotation.y = ruot; m.castShadow = hi; m.receiveShadow = true; g.add(m);
    const w = girato ? S.d : S.w, d = girato ? S.w : S.d, cr = { x, z, w, d }; ce.col.push(cr);
    const o = { m, x, z, w, d, hp: S.hp, ce, cr, chiave, via: false, tipo, S, scossa: 0, dentro: hash(ce.i, ce.j, 70 + idx), x0: x, z0: z };
    m.userData.cassa = o; ostacoli.push(m); coperture.push(m); ce.casse.push(o);
    if (tipo !== 'carrello') regCassa(o);
    return o;
  }
  /* APRIRE LE CASSE SENZA ROMPERLE A COLPI: E da vicino (computer), o col dito toccandola (telefono).
     Dentro c'e' lo stesso bottino di quando la rompi. */
  function regCassa(o) {
    if (o.it) return;
    o.it = { mesh: o.m, label: o.tipo === 'armadio' ? 'l\'armadietto · aprilo' : 'la cassa · aprila', view: null, action: () => apriCassa(o) };
    (ctx.interact || interact).push(o.it);
  }
  function sregCassa(o) { if (!o.it) return; for (const L of [ctx.interact, interact]) if (L) { const i = L.indexOf(o.it); if (i >= 0) L.splice(i, 1); } o.it = null; }
  function apriCassa(o) {
    if (o.via) return false;
    const dx = o.x - camL.x, dz = o.z - camL.z, d = Math.hypot(dx, dz);
    if (d > 2.4) { say('avvicinati per aprirla'); return false; }
    rompiCassa(o, V3(dx / (d || 1), 0, dz / (d || 1)));
    say(o.tipo === 'armadio' ? 'l\'armadietto si apre' : 'la cassa si apre: dentro, quello che c\'era');
    return true;
  }
  function cassaDavanti() {   // la cassa piu' vicina, davanti agli occhi, a portata di mano
    const y = ctx.viaggio.st.yaw, fx = -Math.sin(y), fz = -Math.cos(y); let best = null, bd = 2.2;
    for (const ce of celle.values()) for (const o of ce.casse) {
      if (o.via || !o.it) continue; const dx = o.x - camL.x, dz = o.z - camL.z, d = Math.hypot(dx, dz);
      if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.45) { best = o; bd = d; }
    }
    return best;
  }
  const cassa = (ce, x, z, idx) => sciolto(ce, 'cassa', x, z, idx);
  function rompiCassa(o, dir) {
    if (o.via) return; o.via = true; if (o.chiave >= 0) casseRotte.add(o.chiave); sregCassa(o);
    g.remove(o.m); togli(ostacoli, o.m); togli(coperture, o.m); togli(o.ce.col, o.cr);
    const MM = MAT_MOB[o.S.mat];
    for (let k = 0; k < (o.tipo === 'cassa' ? 6 : hi ? 8 : 5); k++) { const a = new THREE.Mesh(o.tipo === 'cassa' ? assaGeo : PEZZI[k % PEZZI.length], o.tipo === 'cassa' ? legnoM : o.tipo === 'carrello' ? cromoM : armadioM); a.position.set(o.x + (r() - 0.5) * 0.4, 0.2 + r() * (o.tipo === 'armadio' ? 1.6 : 0.5), o.z + (r() - 0.5) * 0.4); a.rotation.set(r() * 3, r() * 3, r() * 3); a.raycast = () => { }; g.add(a); E.lancia(a, V3((dir ? dir.x * 2 : 0) + (r() - 0.5) * 3, 1.5 + r() * 2, (dir ? dir.z * 2 : 0) + (r() - 0.5) * 3), V3((r() - 0.5) * 12, (r() - 0.5) * 12, (r() - 0.5) * 12), true); detrito(a, 20); }
    E.emetti(V3(o.x, 0.4, o.z), V3(0, 0.6, 0), 24, 2.2, MM.part, 1.4); E.emetti(V3(o.x, 0.5, o.z), V3(0, 0.3, 0), 12, 1, COLORI.POLVERE, 1.6); suono(MM.suono, 1); if (o.tipo !== 'cassa') suono('tonfo', 0.8);
    sporco(o.x - 0.8, o.z - 0.8, o.x + 0.8, o.z + 0.8);
    // dentro: lampade, colpi, a volte la lampadina verde (vita). l'armadietto a volte ha i colpi; il carrello niente
    const q = o.dentro;
    if (o.tipo === 'armadio') { if (q < 0.45) lasciaColpi(o.x, o.z); else if (q < 0.7) lasciaLampade(o.x, 0.8, o.z, 2); return; }
    if (o.tipo !== 'cassa') return;
    if (q < 0.62) lasciaLampade(o.x, 0.4, o.z, 2 + ((q * 100) | 0) % 4);
    else if (q < 0.86) lasciaColpi(o.x, o.z);
    else lasciaVita(o.x, o.z);
  }
  // spingere una cosa sciolta: scivola sull'asse da cui la spingi, resta nella sua stanza, i nemici ricalcolano la strada
  let strascicoT = 0;
  function spingi(o, cam, dt) {
    const dx = o.x - cam.x, dz = o.z - cam.z, suX = Math.abs(dx) / (o.w / 2) > Math.abs(dz) / (o.d / 2);
    const v = o.S.vel * dt, nx = o.x + (suX ? Math.sign(dx) * v : 0), nz = o.z + (suX ? 0 : Math.sign(dz) * v);
    if (Math.round(nx / C) !== o.ce.i || Math.round(nz / C) !== o.ce.j) return false;
    togli(o.ce.col, o.cr);
    const R = Math.max(o.w, o.d) / 2 - 0.04;
    let ok = !solido(nx, nz, R);
    if (ok) for (const n of nemici) if (!n.morto && Math.abs(n.g.position.x - nx) < o.w / 2 + 0.2 && Math.abs(n.g.position.z - nz) < o.d / 2 + 0.2) { ok = false; break; }
    o.ce.col.push(o.cr);
    if (!ok) return false;
    o.x = o.cr.x = nx; o.z = o.cr.z = nz; o.m.position.x = nx; o.m.position.z = nz; o.m.rotation.z = Math.sin(performance.now() / 70) * 0.012;
    if (o.chiave >= 0) posSciolti.set(o.chiave, [nx, nz]);
    strascicoT -= dt; if (strascicoT <= 0) { strascicoT = 0.22; suono('strascico', o.tipo === 'armadio' ? 1 : 0.7); sporco(nx - 1, nz - 1, nx + 1, nz + 1); if (r() < 0.5) E.emetti(V3(nx, 0.05, nz), V3(0, 0.2, 0), 3, 0.5, COLORI.POLVERE, 1); }
    return true;
  }

  /* I MOBILI: ogni mobile ha vita e materiale. I pezzi stanno uniti per materiale (pochi disegni per stanza):
     quando un mobile si rompe, i suoi pezzi escono dall'unione e la stanza rifa' solo i secchi toccati. */
  const mobRotti = new Set();
  const PEZZI = [cond(new THREE.BoxGeometry(0.2, 0.05, 0.12)), cond(new THREE.BoxGeometry(0.34, 0.04, 0.09)), cond(new THREE.BoxGeometry(0.11, 0.11, 0.1)), cond(new THREE.TetrahedronGeometry(0.09))];
  const MAT_MOB = {
    legno: { part: LEGNO, suono: 'legno' }, metallo: { part: COLORI.SCINTILLA, suono: 'metallo' }, plastica: { part: COLORI.POLVERE, suono: 'plastica' },
    vetro: { part: VETRO, suono: 'vetro' }, carne: { part: INCHIOSTRO, suono: 'carne' }, carta: { part: [[0.6, 0.5, 0.35], [0.75, 0.65, 0.45]], suono: 'carta' }
  };
  function nuovoK(ce) {
    ce.bk = ce.bk || []; ce.mobili = ce.mobili || [];
    const secchi = new Map(); let cur = null;
    const K = {
      secchi,
      add: (geo, mat, solido = true) => {
        const ng = geo.index ? geo.toNonIndexed() : geo; if (ng !== geo) geo.dispose(); ['uv1', 'uv2', 'color'].forEach(a => ng.deleteAttribute(a));
        if (cur) { if (cur.via) { ng.dispose(); return; } ng.computeBoundingBox(); cur.box.union(ng.boundingBox); ng.userData.mob = cur; cur.mats.add(mat); }
        const k = mat.uuid + (solido ? 's' : 'n'); if (!secchi.has(k)) { const b = { mat, solido, geos: [], mesh: null }; secchi.set(k, b); ce.bk.push(b); } secchi.get(k).geos.push(ng);
      },
      col: (x, z, w, d) => { if (cur && cur.via) return; const c = { x, z, w, d }; ce.col.push(c); if (cur) cur.cols.push(c); },
      extra: m => { if (!cur) return; cur.extra.push(m); if (cur.via) { m.visible = false; } },
      mob: (mat, hp, fn) => { const o = { ce, id: ce.mobili.length, mat, hp, hp0: hp, cols: [], extra: [], box: new THREE.Box3(), mats: new Set(), via: false, ferito: false, scossa: 0 }; o.via = mobRotti.has(ce.key * 64 + o.id); ce.mobili.push(o); const pr = cur; cur = o; try { fn(); } finally { cur = pr; } return o; }
    };
    return K;
  }
  function faiSecchio(ce, b, pav) {
    if (b.mesh) { g.remove(b.mesh); togli(ce.mesh, b.mesh); togli(ostacoli, b.mesh); togli(coperture, b.mesh); b.mesh.geometry.dispose(); b.mesh = null; }
    if (!b.geos) return;
    const geos = b.geos.filter(q => !(q.userData.mob && q.userData.mob.via));
    if (!geos.length) return;
    const m = new THREE.Mesh(mergeGeometries(geos, false), b.mat); m.receiveShadow = true; m.castShadow = hi && b.solido && b.mat !== pav; m.userData.cella = ce;
    g.add(m); ce.mesh.push(m); if (b.solido) { ostacoli.push(m); coperture.push(m); } else m.raycast = () => { };
    b.mesh = m;
    if (!b.geos.some(q => q.userData.mob)) { b.geos.forEach(q => q.dispose()); b.geos = null; }   // un secchio senza mobili non si rifa' piu': via i pezzi
  }
  const costruisciSecchi = (ce, K, pav) => K.secchi.forEach(b => faiSecchio(ce, b, pav));
  // quale mobile e' stato colpito: quello col riquadro che contiene il punto (il piu' piccolo)
  function mobileA(ce, p) { let best = null, bv = 1e9; for (const o of ce.mobili) { if (o.via || o.box.isEmpty()) continue; if (p.x < o.box.min.x - 0.07 || p.x > o.box.max.x + 0.07 || p.y < o.box.min.y - 0.07 || p.y > o.box.max.y + 0.07 || p.z < o.box.min.z - 0.07 || p.z > o.box.max.z + 0.07) continue; o.box.getSize(tmp3); const v = tmp3.x * tmp3.y * tmp3.z; if (v < bv) { bv = v; best = o; } } return best; }
  function colpoMobile(o, forza, p, nrm) {
    if (o.via) return; const MM = MAT_MOB[o.mat];
    o.hp -= forza; o.scossa = 0.18;
    E.emetti(p, nrm, 8, 1.6, MM.part, 1.1); suono(MM.suono, 0.35);
    if (o.hp <= 0) { rompiMobile(o, V3(-nrm.x, 0.3, -nrm.z)); return; }
    if (o.mat === 'legno' || o.mat === 'plastica' || o.mat === 'carta') buco(p, nrm, 0.04 + r() * 0.03);
    if (!o.ferito && o.hp < o.hp0 * 0.5) { o.ferito = true; schegge(o, 3, V3(-nrm.x, 0.4, -nrm.z)); suono(MM.suono, 0.8); E.emetti(p, V3(0, 0.3, 0), 10, 0.8, COLORI.POLVERE, 1.5); }   // primo stadio: si ammacca, perde pezzi
  }
  function schegge(o, n, dir) {
    const mats = [...o.mats]; o.box.getCenter(tmp3); o.box.getSize(tmp2);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(PEZZI[(r() * PEZZI.length) | 0], mats[(r() * mats.length) | 0]); const s = 0.7 + r() * 1.1; m.scale.set(s, s, s);
      m.position.set(tmp3.x + (r() - 0.5) * tmp2.x * 0.8, Math.max(0.1, tmp3.y + (r() - 0.5) * tmp2.y * 0.8), tmp3.z + (r() - 0.5) * tmp2.z * 0.8); m.rotation.set(r() * 3, r() * 3, r() * 3); m.raycast = () => { }; m.castShadow = false; g.add(m);
      E.lancia(m, V3(dir.x * 2.5 + (r() - 0.5) * 3, 1 + r() * 2.5, dir.z * 2.5 + (r() - 0.5) * 3), V3((r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14), true); detrito(m, 14 + r() * 10);
    }
  }
  function rompiMobile(o, dir) {
    if (o.via) return; o.via = true; mobRotti.add(o.ce.key * 64 + o.id);
    const ce = o.ce, MM = MAT_MOB[o.mat];
    o.cols.forEach(c => togli(ce.col, c));
    o.extra.forEach(m => { m.visible = false; togli(ostacoli, m); });
    ce.bk.forEach(b => { if (b.geos && b.geos.some(q => q.userData.mob === o)) faiSecchio(ce, b, PAV[ce.tema]); });
    o.box.getSize(tmp2); const vol = tmp2.x * tmp2.y * tmp2.z;
    schegge(o, Math.max(4, Math.min(hi ? 12 : 6, Math.round(vol * 8))), dir || V3(0, 0.3, 0));
    o.box.getCenter(tmp3); const cen = tmp3.clone();
    E.emetti(cen, V3(0, 0.6, 0), hi ? 34 : 18, 2.4, MM.part, 1.4); E.emetti(cen, V3(0, 0.3, 0), 14, 1, COLORI.POLVERE, 1.8);
    if (o.mat === 'carne') { macchia(cen.x, cen.z, 0.6); E.emetti(cen, V3(0, 0.8, 0), 20, 2, COLORI.ROSSO, 1.2); }
    if (o.extra.length && o.mat === 'vetro') { E.emetti(cen, V3(0, 0.5, 0), 30, 2.6, VETRO, 1.5); suono('vetro', 1); }
    suono(MM.suono, 1); suono('tonfo', 0.6);
    // la merce che stava sopra cade
    if (ce.prodotti && ce.prodotti.length) {
      let quanti = 0; const bb = o.box;
      for (const q of ce.prodotti) {
        if (q.via || q[0] < bb.min.x - 0.1 || q[0] > bb.max.x + 0.1 || q[2] < bb.min.z - 0.1 || q[2] > bb.max.z + 0.1 || q[1] > bb.max.y + 0.2) continue;
        q.via = true; if (q.m) { q.m.setMatrixAt(q.k, ZERO); q.m.instanceMatrix.needsUpdate = true; }
        if (quanti++ < (hi ? 12 : 5)) { const Cb = CIBI[q[3]], m = new THREE.Mesh(Cb.geo, Cb.mat); m.scale.set(Cb.w, Cb.h, Cb.d); m.position.set(q[0], q[1] + 0.1, q[2]); m.raycast = () => { }; g.add(m); E.lancia(m, V3((r() - 0.5) * 2.4, 0.5 + r() * 1.5, (r() - 0.5) * 2.4), V3(r() * 8, r() * 8, r() * 8), true); detrito(m, 20); }
      }
    }
    if (r() < 0.12) lasciaLampade(cen.x, 0.5, cen.z, 1);
    sporco(o.box.min.x - 0.5, o.box.min.z - 0.5, o.box.max.x + 0.5, o.box.max.z + 0.5);
  }
  // il mobile (o la cosa sciolta) che blocca il punto
  function ostacoloIn(x, z, m) {
    const ce = celle.get(KC(Math.round(x / C), Math.round(z / C))); if (!ce) return null;
    for (const o of ce.casse) if (!o.via && Math.abs(x - o.cr.x) < o.cr.w / 2 + m && Math.abs(z - o.cr.z) < o.cr.d / 2 + m) return o;
    if (ce.mobili) for (const o of ce.mobili) if (!o.via && o.cols.some(c => Math.abs(x - c.x) < c.w / 2 + m && Math.abs(z - c.z) < c.d / 2 + m)) return o;
    return null;
  }
  const colpisciOstacolo = (o, forza, dir) => { if (o.max) { o.hp -= forza * 14; E.emetti(V3(o.x, 0.6, o.z), dir, 8, 1.6, COLORI.SCINTILLA, 1.2); suono('metallo', 0.5); if (o.hp <= 0) { if (o.tipo === 'generatore') rompiGeneratore(o); else rompiDifesa(o); } return; } if (o.cr) { o.hp -= forza; o.scossa = 0.2; E.emetti(V3(o.x, 0.6, o.z), dir, 8, 1.4, MAT_MOB[o.S.mat].part, 1.2); suono(MAT_MOB[o.S.mat].suono, 0.5); if (o.hp <= 0) rompiCassa(o, dir); } else { o.box.getCenter(tmp3); colpoMobile(o, forza, tmp3.clone(), V3(-dir.x, 0, -dir.z)); } };
  const ostacoloVia = o => o.via;
  // la plafoniera: si spara, si spegne, piove vetro
  function rompiNeon(ce) {
    const L = ce.luce; if (!L || L.rotta) return; L.rotta = true;
    L.m.visible = false; togli(ostacoli, L.m); togli(luci, L);
    const p = V3(L.x, HC - 0.05, L.z); E.emetti(p, V3(0, -0.5, 0), hi ? 40 : 20, 2, VETRO, 1.4); E.emetti(p, V3(0, -0.2, 0), 14, 2.4, COLORI.SCINTILLA, 1.6); suono('vetro', 0.9); suono('zap', 0.7);
    neonRotti.add(ce.key);
  }
  const neonRotti = new Set();

  /* ---------------- LE STANZE: si costruiscono quando ti avvicini, si smontano quando te ne vai ---------------- */
  const cadute = new Map();   // le piastrelle cadute: restano cadute
  const visti = new Set();    // le stanze dove sei passato (la mappa)
  /* l'insegna del reparto: una scatola luminosa appesa al soffitto, si legge da tutte e due le parti */
  const INSEGNE = { studio: ['STUDIO 4', 'silenzio, si registra', '#e8d8ff', '#3a1450'], clinica: ['CLINICA', 'attendere il proprio numero', '#eafff6', '#0c6a5a'], uffici: ['UFFICI', 'il capo ti aspetta', '#2a1606', '#f0b040'], magazzino: ['DEPOSITO', 'non aprire le casse', '#ffe0a0', '#1c1a18'] };
  const insegnaG = cond(new THREE.BoxGeometry(1.5, 0.46, 0.09)), insegneM = {};
  function insegna(ce, [testo, sotto, col, fondo]) {
    const h = hash(ce.i, ce.j, 77); if (h > 0.62) return;
    let m = insegneM[testo]; if (!m) { const t = texLibera(insegnaTela(telaLibera, testo, sotto, col, fondo)); m = insegneM[testo] = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.5 }); }
    const giro = h < 0.31, o = (hash(ce.i, ce.j, 78) < 0.5 ? -1 : 1) * 2.7, x = ce.cx + (giro ? o : 0), z = ce.cz + (giro ? 0 : o);
    const q = new THREE.Mesh(insegnaG, m); q.position.set(x, HC - 0.5, z); if (giro) q.rotation.y = Math.PI / 2; q.raycast = () => { }; g.add(q); ce.mesh.push(q);
    for (const e of [-0.6, 0.6]) { const f = new THREE.Mesh(insegnaF, ferroM); f.position.set(e, 0.36, 0); f.raycast = () => { }; q.add(f); }
    const ph = h * 20; ce.anim.push(t => { q.rotation.z = Math.sin(t * 0.8 + ph) * 0.03; });
    ce.punti.push({ x, y: HC - 0.5, z, col: new THREE.Color(testo === 'DEPOSITO' ? '#ffb040' : fondo), r: 0.55, k: testo === 'UFFICI' || testo === 'DEPOSITO' ? 0.7 : 2.2 });
  }
  const insegnaF = cond(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 4));
  function caricaCella(i, j) {
    const key = KC(i, j); if (celle.has(key)) return celle.get(key);
    const tema = temaDi(i, j), cx = i * C, cz = j * C, rr = rng(1 + ((hash(i, j, 40) * 2147483000) | 0));
    const ce = { i, j, key, tema, cx, cz, mesh: [], col: [], tvs: [], casse: [], scritte: [], luce: null, cielo: null, hub: !i && !j, mercato: tema === 'mercato', anim: [] };
    celle.set(key, ce);
    ce.lati = [lato('E', i, j), lato('E', i - 1, j), lato('S', i, j), lato('S', i, j - 1)];
    ce.lati.forEach(L => { L.ref++; if (!L.mesh) costruisciLato(L); });
    const K = nuovoK(ce);
    ce.K = K;
    // il pavimento, il solaio buio sopra il controsoffitto, i pilastri negli angoli
    { const ge = new THREE.PlaneGeometry(C, C); ge.rotateX(-Math.PI / 2); ge.translate(cx, 0, cz); K.add(uvMondo(ge, 0.25), PAV[tema]); }
    { const ge = new THREE.PlaneGeometry(C, C); ge.rotateX(Math.PI / 2); ge.translate(cx, H - 0.01, cz); K.add(ge, buioM, false); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add(scatola(0.5, H, 0.5, cx + sx * MZ, H / 2, cz + sz * MZ), pilM);
    // il controsoffitto: piastrelle che cadono
    const fatte = cadute.get(key) || new Set(); cadute.set(key, fatte);
    const manca = tema === 'crollo' ? 0.42 : tema === 'carne' ? 0.3 : tema === 'atrio' || tema === 'mercato' ? 0.02 : 0.07;
    const cie = new THREE.InstancedMesh(tileGeo, cielM, QN * QN);
    for (let a = 0; a < QN; a++) for (let b = 0; b < QN; b++) {
      const id = a * QN + b, x = cx - QN * QS / 2 + (a + 0.5) * QS, z = cz - QN * QS / 2 + (b + 0.5) * QS;
      if (fatte.has(id) || rr() < manca) { Mx.copy(ZERO).setPosition(x, HC, z); fatte.add(id); }
      else { const st = rr() < 0.06; Ex.set(st ? (rr() - 0.5) * 0.5 : 0, 0, st ? (rr() - 0.5) * 0.5 : 0); Qx.setFromEuler(Ex); Mx.compose(tmp.set(x, HC - (st ? 0.15 : 0), z), Qx, Sx); }
      cie.setMatrixAt(id, Mx); const v = 0.5 + rr() * 0.35; cie.setColorAt(id, colT.setRGB(v, v * (0.95 + rr() * 0.05), v * 0.9));
    }
    cie.receiveShadow = true; cie.userData.cielo = ce; cie.computeBoundingSphere(); g.add(cie); ostacoli.push(cie); ce.mesh.push(cie); ce.cielo = cie; ce.fatte = fatte;
    // la griglia di alluminio
    for (let a = 0; a <= QN; a++) { K.add(scatola(0.025, 0.03, QN * QS, cx - QN * QS / 2 + a * QS, HC + 0.01, cz), astaM, false); K.add(scatola(QN * QS, 0.03, 0.025, cx, HC + 0.01, cz - QN * QS / 2 + a * QS), astaM, false); }
    // la plafoniera al neon (alcune stanze restano al buio)
    const col0 = REPARTI[tema][0], buia = !ce.hub && !ce.mercato && hash(i, j, 41) < (tema === 'crollo' ? 0.6 : 0.26);
    if (!buia) {
      const m = new THREE.Mesh(neonGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col0, emissiveIntensity: 2.6 }));
      const ox = (rr() - 0.5) * 2, oz = (rr() - 0.5) * 2; m.position.set(cx + ox, HC - 0.03, cz + oz); if (rr() < 0.5) m.rotation.y = Math.PI / 2; g.add(m); ce.mesh.push(m);
      ce.luce = { m, x: cx + ox, z: cz + oz, stato: 'on', t: rr() * 5, lv: 1, base: ce.hub || ce.mercato ? 9.5 : 9, girato: m.rotation.y !== 0, colore: col0, sempre: ce.hub || ce.mercato };
      if (neonRotti.has(key)) { m.visible = false; m.raycast = () => { }; ce.luce.rotta = true; }
      else { luci.push(ce.luce); m.userData.neon = ce; ostacoli.push(m); }   // le plafoniere si sparano
    }
    ce.punti = [];
    if (!ce.hub) arreda(ce, K, rr);
    if (INSEGNE[tema]) insegna(ce, INSEGNE[tema]);
    // i pezzi uniti per materiale: pochi disegni per stanza (i mobili restano separabili: vedi I MOBILI)
    costruisciSecchi(ce, K, PAV[tema]);
    sporco(cx - MZ, cz - MZ, cx + MZ, cz + MZ);
    return ce;
  }
  // l'arredamento: i mobili negli angoli (le porte stanno a meta' dei muri), le cose per terra
  function arreda(ce, K, rr) {
    const { cx, cz, tema, i, j } = ce;
    if (tema === 'mercato') { arredaMercato(ce, K); return; }
    const angoli = [[-1, -1], [1, -1], [-1, 1], [1, 1]].sort(() => rr() - 0.5);
    const A2 = (k, d = 2.75) => [cx + angoli[k][0] * d, cz + angoli[k][1] * d];
    if (tema === 'studio') {
      { const [x, z] = A2(0, 2.4); K.mob("metallo", 4, () => treppiede(K, x, z, Math.atan2(cx - x, cz - z))); }
      { const [x, z] = A2(1, 3.0); const gx = cx, gz = cz; ce.tvs.push(tv(0.62, x, 0.31, z, gx, gz, { mat: neveM })); ce.tvs.push(tv(0.58, x + 0.05, 0.91, z + 0.03, gx, gz, { mat: identM })); ce.tvs.push(tv(0.5, x - 0.04, 1.47, z, gx, gz, { mat: rr() < 0.5 ? neveM : identM })); K.col(x, z, 0.9, 0.9); }
      if (rr() < 0.7) { const [x, z] = A2(2, 2.6); K.mob("plastica", 6, () => { tavolo(K, x, z, 1.4, 0.7, rr() < 0.5 ? 0 : Math.PI / 2, plasticaB); monitor(K, x, 0.8, z, Math.atan2(cx - x, cz - z)); vhs(K, 4, rr, x, z); }); }
      if (rr() < 0.6) ce.tvs.push(tv(0.55, cx + (rr() - 0.5) * 2, 2.45, cz + (rr() - 0.5) * 2, cx + (rr() - 0.5) * 8, cz + (rr() - 0.5) * 8, { appeso: true, mat: rr() < 0.5 ? identM : neveM }));
      vhs(K, 10, rr, cx, cz);
    } else if (tema === 'clinica') {
      { const px = cx + (rr() - 0.5) * 2, pz = cz + (rr() - 0.5) * 2, pr = rr() * 6.28; K.mob("plastica", 7, () => poltrona(K, px, pz, pr)); }
      { const [x, z] = A2(0, 3.0); const lungoX = rr() < 0.5; K.mob("plastica", 8, () => { for (let k = 0; k < 4; k++) sedia(K, lungoX ? x - angoli[0][0] * k * 0.55 : x, lungoX ? z : z - angoli[0][1] * k * 0.55, lungoX ? (angoli[0][1] > 0 ? 0 : Math.PI) : (angoli[0][0] > 0 ? -Math.PI / 2 : Math.PI / 2)); K.col(lungoX ? x - angoli[0][0] * 0.8 : x, lungoX ? z : z - angoli[0][1] * 0.8, lungoX ? 2.3 : 0.6, lungoX ? 0.6 : 2.3); }); }
      { const [x, z] = A2(1, 3.2); K.mob("metallo", 8, () => { K.add(scatola(0.6, 1.9, 0.6, x, 0.95, z), plasticaB); K.col(x, z, 0.65, 0.65); }); }
      if (rr() < 0.5) { const [x, z] = A2(2, 2.5), pr = rr() * 6.28; K.mob("plastica", 7, () => poltrona(K, x, z, pr)); }
    } else if (tema === 'uffici') {
      const n = 2 + (rr() * 3 | 0);
      for (let k = 0; k < n; k++) { const [x, z] = A2(k % 4, 2.45); const ry = rr() < 0.5 ? 0 : Math.PI / 2; const v = Math.atan2(cx - x, cz - z); K.mob("plastica", 6, () => { tavolo(K, x, z, 1.4, 0.75, ry, plasticaB); monitor(K, x, 0.8, z, v + Math.PI); }); const sr = v + Math.PI + (rr() - 0.5); K.mob("plastica", 2, () => sedia(K, x + (cx - x) * 0.18, z + (cz - z) * 0.18, sr)); }
      if (n < 4) { const [x, z] = A2(3, 3.3); K.mob("metallo", 8, () => schedario(K, x, z, Math.atan2(cx - x, cz - z))); }
      fogli(K, 30, rr, cx, cz);
    } else if (tema === 'magazzino') {
      const lungoX = rr() < 0.5, s = rr() < 0.5 ? 1 : -1;
      if (lungoX) { K.mob("metallo", 10, () => scaffale(K, cx - 2.6, cz + s * 3.45, 2.2, true, rr)); K.mob("metallo", 10, () => scaffale(K, cx + 2.6, cz + s * 3.45, 2.2, true, rr)); }
      else { K.mob("metallo", 10, () => scaffale(K, cx + s * 3.45, cz - 2.6, 2.2, false, rr)); K.mob("metallo", 10, () => scaffale(K, cx + s * 3.45, cz + 2.6, 2.2, false, rr)); }
      if (rr() < 0.6) { const [x, z] = A2(0, 2.6); K.mob("carta", 4, () => { K.add(scatola(1.2, 0.14, 1.0, x, 0.07, z), legnoM); for (let k = 0; k < 4; k++) K.add(scatola(0.35, 0.28, 0.3, x + (k % 2 - 0.5) * 0.4, 0.28, z + ((k >> 1) - 0.5) * 0.4, (rr() - 0.5) * 0.3), cartoneM); K.col(x, z, 1.2, 1.0); }); }
      cassa(ce, cx + (rr() - 0.5) * 3, cz + (rr() - 0.5) * 3, 0);
      if (rr() < 0.6) { const [x, z] = A2(1, 2.7); cassa(ce, x, z, 1); if (rr() < 0.5) cassa(ce, x + 0.8 * -angoli[1][0], z, 2); }
    } else if (tema === 'carne') {
      // la stanza di carne: le costole sotto il soffitto, gli organi ammucchiati negli angoli, le budella
      const R = MZ - 0.3;
      const giro = rr() < 0.5;
      for (let k = -1; k <= 1; k++) { const ge = new THREE.TorusGeometry(R, 0.1, 6, 22, Math.PI); ge.translate(0, HC - 0.1 - R, 0); if (giro) ge.rotateY(Math.PI / 2); ge.translate(cx + (giro ? k * 2.3 : 0), 0, cz + (giro ? 0 : k * 2.3)); K.add(ge, ossoM, false); }
      for (let k = 0; k < 4; k++) { const [x, z] = A2(k, 3.1); K.mob("carne", 3, () => { for (let q = 0; q < 5 + rr() * 6; q++) organo(K, rr, x + (rr() - 0.5) * 1.1, rr() * 0.45, z + (rr() - 0.5) * 1.1, 0.14 + rr() * 0.3, true); }); }
      budella(K, rr, cx, cz, 6 + (rr() * 4 | 0));
      sangue(K, rr, cx, cz, 7, 1.5);
    } else {   // crollo
      for (let k = 0; k < 4; k++) macerie(K, cx + (rr() - 0.5) * 5, cz + (rr() - 0.5) * 5, 10, 1.6, rr);
      if (rr() < 0.5) { const [x, z] = A2(0, 2.6); K.mob("plastica", 4, () => { K.add(scatola(1.4, 0.05, 0.7, x, 0.4, z, 0.4), plasticaB); K.col(x, z, 1.2, 1.2); }); }
      fogli(K, 12, rr, cx, cz);
      // i cavi che pendono dal soffitto sfondato
      const pts = []; for (let k = 0; k < 8; k++) { let px = cx + (rr() - 0.5) * 6, pz = cz + (rr() - 0.5) * 6, py = HC + 0.2; const l = 0.5 + rr() * 1.5; for (let s = 0; s < 6; s++) { const ny = py - l / 6, nx2 = px + (rr() - 0.5) * 0.12, nz2 = pz + (rr() - 0.5) * 0.12; pts.push(px, py, pz, nx2, ny, nz2); px = nx2; py = ny; pz = nz2; } }
      const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(ge, new THREE.LineBasicMaterial({ color: 0x050505 })); l.raycast = () => { }; g.add(l); ce.mesh.push(l);
    }
    if (tema !== 'magazzino' && rr() < 0.25) { const [x, z] = A2(3, 2.8); cassa(ce, x, z, 3); }
    // l'armadietto di ferro, contro un muro accanto alla porta: si spinge davanti alle porte per barricarsi
    if ((tema !== 'carne' && tema !== 'crollo') || rr() < 0.3) { const k = (rr() * 4) | 0, off = 2.6 * (rr() < 0.5 ? -1 : 1); let x, z, ry; if (k === 0) { x = cx + MZ - 0.55; z = cz + off; ry = -Math.PI / 2; } else if (k === 1) { x = cx - MZ + 0.55; z = cz + off; ry = Math.PI / 2; } else if (k === 2) { x = cx + off; z = cz + MZ - 0.55; ry = Math.PI; } else { x = cx + off; z = cz - MZ + 0.55; ry = 0; } if (rr() < 0.6 && !ce.col.some(c => Math.abs(x - c.x) < c.w / 2 + 0.55 && Math.abs(z - c.z) < c.d / 2 + 0.55)) sciolto(ce, 'armadio', x, z, 4, ry); }
    fogli(K, 8, rr, cx, cz);
    // la corruzione: piu' sei lontano dal supermercato, piu' sangue, organi sui pilastri, budella
    const kc = corruzione(i, j);
    if (kc > 0 && tema !== 'carne') {
      sangue(K, rr, cx, cz, Math.round(1 + kc * 6), 0.8 + kc);
      if (kc > 0.3) for (let k = 0; k < 4; k++) { if (rr() > kc) continue; const [x, z] = A2(k, 3.45); for (let q = 0; q < 3 + rr() * 4; q++) organo(K, rr, x + (rr() - 0.5) * 0.6, 0.3 + rr() * 2.6, z + (rr() - 0.5) * 0.6, 0.1 + rr() * 0.2); }
      if (kc > 0.5) budella(K, rr, cx, cz, Math.round((kc - 0.4) * 8));
    }
    // la freccia per terra: SPACCIO, verso l'atrio
    if (rr() < 0.4) { const dx = Math.abs(i) >= Math.abs(j) ? -Math.sign(i) : 0, dz = dx ? 0 : -Math.sign(j); const ge = new THREE.PlaneGeometry(1.6, 0.8); ge.rotateX(-Math.PI / 2); ge.rotateY(Math.atan2(-dz, dx)); ge.translate(cx + (rr() - 0.5) * 2, 0.012, cz + (rr() - 0.5) * 2); K.add(ge, frecciaM, false); }
    // le scritte: su un muro della stanza, dove il muro c'e'
    if (rr() < 0.55) {
      const k = (rr() * 4) | 0, L = ce.lati[k], verso = k === 0 || k === 2 ? -1 : 1, idx = (rr() * PAROLE.length) | 0, w = PAROLE[idx][1];
      const zone = L.tipo === 'muro' ? [[-MZ + 0.4 + w / 2, MZ - 0.4 - w / 2]] : L.tipo === 'porta' ? [[-MZ + 0.4 + w / 2, -1.15 - w / 2], [1.15 + w / 2, MZ - 0.4 - w / 2]] : [];
      const ok = zone.filter(([a, b]) => b >= a);
      if (ok.length) { const [a, b] = ok[(rr() * ok.length) | 0]; scriviSu(L, verso, a + (b - a) * rr(), 1.5 + rr() * 0.9, idx, ce); }
    }
  }
  function scaricaCella(ce) {
    ce.mesh.forEach(m => { g.remove(m); togli(ostacoli, m); togli(coperture, m); if (m.isInstancedMesh) m.dispose(); else if (m.geometry && !m.geometry.userData.condivisa) m.geometry.dispose(); if (m.material && m.material.isMaterial && m !== ce.cielo && m.material !== fogliM && m.geometry && !(m.material.map)) { /* i materiali sono condivisi */ } });
    if (ce.luce) { ce.luce.m.material.dispose(); togli(luci, ce.luce); }
    ce.tvs.forEach(o => togliTV(o));
    ce.casse.forEach(o => { if (!o.via) { g.remove(o.m); togli(ostacoli, o.m); togli(coperture, o.m); sregCassa(o); } });
    ce.scritte.forEach(s => { g.remove(s.m); togli(s.L.scritte, s); });
    ce.lati.forEach(L => { L.ref--; if (L.ref <= 0) { L.ref = 0; smontaLato(L); } });
    celle.delete(ce.key);
  }
  function cadePiastrella(ce, id, spinta) {
    if (id == null || ce.fatte.has(id)) return; ce.fatte.add(id);
    const cie = ce.cielo; cie.getMatrixAt(id, Mx); const p = V3().setFromMatrixPosition(Mx);
    Mx.copy(ZERO).setPosition(p); cie.setMatrixAt(id, Mx); cie.instanceMatrix.needsUpdate = true;
    const m = new THREE.Mesh(tileGeo, cielM); m.position.copy(p); m.castShadow = hi; m.raycast = () => { }; g.add(m);
    E.lancia(m, V3((r() - 0.5) * 1.2 + (spinta ? spinta.x : 0), -0.5, (r() - 0.5) * 1.2 + (spinta ? spinta.z : 0)), V3((r() - 0.5) * 6, (r() - 0.5) * 2, (r() - 0.5) * 6), true);
    E.emetti(p, V3(0, -0.5, 0), 16, 1.2, COLORI.POLVERE, 1.4);
    detrito(m, 30);
  }
  const pianoTile = (ce, id, out) => out.set(ce.cx - QN * QS / 2 + (((id / QN) | 0) + 0.5) * QS, HC, ce.cz - QN * QS / 2 + ((id % QN) + 0.5) * QS);

  /* ---------------- la mappa delle distanze: i nemici ti trovano nel labirinto ---------------- */
  const GS = 0.5, GN = 84, passa = new Uint8Array(GN * GN), dist = new Int16Array(GN * GN), coda = new Int32Array(GN * GN);
  let GX0 = -21, GZ0 = -21, ultimaG = -1, sporcoA = null, pcI = 0, pcJ = 0;
  const gcella = (x, z) => { const i = Math.floor((x - GX0) / GS), j = Math.floor((z - GZ0) / GS); return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i; };
  const OFF = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]];
  function riempiPassa(i0, j0, i1, j1) {
    for (let j = Math.max(0, j0); j <= Math.min(GN - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GN - 1, i1); i++) {
      const x = GX0 + (i + 0.5) * GS, z = GZ0 + (j + 0.5) * GS; let ok = 1;
      for (const [ox, oz] of OFF) if (solido(x + ox, z + oz, 0.22)) { ok = 0; break; }
      passa[j * GN + i] = ok;
    }
  }
  function centraCampo() { GX0 = pcI * C - GN * GS / 2; GZ0 = pcJ * C - GN * GS / 2; riempiPassa(0, 0, GN - 1, GN - 1); sporcoA = null; ultimaG = -1; }
  function sporco(x0, z0, x1, z1) {
    const a = [Math.floor((x0 - GX0) / GS) - 1, Math.floor((z0 - GZ0) / GS) - 1, Math.floor((x1 - GX0) / GS) + 1, Math.floor((z1 - GZ0) / GS) + 1];
    if (!sporcoA) sporcoA = a; else { sporcoA[0] = Math.min(sporcoA[0], a[0]); sporcoA[1] = Math.min(sporcoA[1], a[1]); sporcoA[2] = Math.max(sporcoA[2], a[2]); sporcoA[3] = Math.max(sporcoA[3], a[3]); }
  }
  // il secondo campo: la strada verso il generatore preso di mira
  const distG = new Int16Array(GN * GN); let distGT = 0, distGgen = null;
  function calcolaCampoG(px, pz) {
    const c0 = gcella(px, pz); distG.fill(-1); if (c0 < 0) return; let a = 0, z2 = 0; distG[c0] = 0; coda[z2++] = c0;
    for (const [ox, oz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6]]) { const c = gcella(px + ox, pz + oz); if (c >= 0 && passa[c] && distG[c] < 0) { distG[c] = 1; coda[z2++] = c; } }   // il generatore stesso e' solido: si parte dai bordi
    while (a < z2) { const c = coda[a++], i = c % GN, j = (c / GN) | 0, d = distG[c]; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GN || jj >= GN) continue; const cc = jj * GN + ii; if (!passa[cc] || distG[cc] >= 0) continue; if (di && dj && (!passa[j * GN + ii] || !passa[jj * GN + i])) continue; distG[cc] = d + 1; coda[z2++] = cc; } }
  }
  function calcolaDistanze(px, pz, forza) {
    const c0 = gcella(px, pz); if (c0 < 0 || (c0 === ultimaG && !forza)) return; ultimaG = c0;
    dist.fill(-1); let a = 0, z2 = 0; dist[c0] = 0; coda[z2++] = c0;
    while (a < z2) {
      const c = coda[a++], i = c % GN, j = (c / GN) | 0, d = dist[c];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GN || jj >= GN) continue;
        const cc = jj * GN + ii; if (!passa[cc] || dist[cc] >= 0) continue;
        if (di && dj && (!passa[j * GN + ii] || !passa[jj * GN + i])) continue;
        dist[cc] = d + 1; coda[z2++] = cc;
      }
    }
  }
  // si vede? (i muri e i mobili fermano lo sguardo)
  function vede(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.4); for (let k = 1; k < n; k++) { const t = k / n; if (solido(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0)) return false; } return true; }

  /* ---------------- LA PARTITA: lo stato ---------------- */
  let stato = 'attesa', onda = 0, daFare = 0, fatti = 0, uccisi = 0, uccisiTot = 0, lampadeN = 0, pausaT = 0, avvioT = 60, spawnT = 0, record = { onda: 0, uccisi: 0 }, prossimaT = 0;
  let serieLuce = 0, caricaSerie = 0, miglioreSerie = 0;
  function catena() {
    if (stato !== 'ondata' || A.morto) return;
    serieLuce = caricaSerie>0 ? serieLuce+1 : 1;
    caricaSerie = 6;
    miglioreSerie = Math.max(miglioreSerie, serieLuce);
    if (serieLuce%3===0) {
      const premio = Math.min(5, 1+serieLuce/3);
      lampadeN += premio; batteria = Math.min(100,batteria+12);
      guadagno('SERIE ×'+serieLuce+'  /  +'+premio+' lampade  /  +12% torcia');
      suono('tink',0.85);
    }
  }
  let DF = difficolta(0), OGNI = DF.ogni;   // i numeri di quest'ondata (lucidus-ondate.js). Un'ondata ogni due minuti; dopo la quinta, sempre prima
  let ord = [], razze = {}, capiT = 0; const ha = k => stato === 'ondata' && ord.includes(k), risorgono = [], S6 = { vedetta: 0, fermo: 0, fx: 0, fz: 0 };
  let mappaSi = false, torciaGrande = false, negAperto = false;
  let obiettivoB = null, cedeDetto = false, basiT = 0;   // la base che l'ondata vuole prendere
  try { record = Object.assign(record, JSON.parse(localStorage.getItem(RECORD)) || {}); } catch (e) { }

  /* ---------------- LE LAMPADE: la moneta. le lasciano i morti, si raccolgono passando ---------------- */
  const lampGeo = cond(new THREE.SphereGeometry(0.065, 12, 10)), lampAttGeo = cond(new THREE.CylinderGeometry(0.028, 0.025, 0.05, 10));
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffc060, emissiveIntensity: 1.4, roughness: 0.15 });
  const attaccoM = new THREE.MeshStandardMaterial({ color: 0x9a907a, metalness: 0.9, roughness: 0.35 });
  const aloneT = texDi(aloneTex()), fascioT = texDi(fascioTex());
  const lampAloneM = new THREE.SpriteMaterial({ map: aloneT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 });
  const lampade = [];
  function lasciaLampade(x, y, z, n) {
    for (let k = 0; k < n; k++) {
      const gr = new THREE.Group(); const b = new THREE.Mesh(lampGeo, lampM); b.scale.y = 1.2; gr.add(b); const a = new THREE.Mesh(lampAttGeo, attaccoM); a.position.y = -0.085; gr.add(a);
      const s = new THREE.Sprite(lampAloneM); s.scale.set(0.42, 0.42, 1); gr.add(s); gr.traverse(m => { m.raycast = () => { }; });
      gr.position.set(x, y, z); g.add(gr);
      lampade.push({ gr, v: V3((r() - 0.5) * 2.6, 2 + r() * 2.2, (r() - 0.5) * 2.6), t: 0, fermo: false });
    }
    while (lampade.length > 90) { const o = lampade.shift(); g.remove(o.gr); }
  }
  // i colpi e la vita che si trovano per terra
  const scatolaColpiGeo = cond(new THREE.BoxGeometry(0.16, 0.08, 0.1)), colpiM = new THREE.MeshStandardMaterial({ color: 0x8a1a10, roughness: 0.6 });
  const vitaM = new THREE.MeshStandardMaterial({ color: 0xd8ffd8, emissive: 0x40ff60, emissiveIntensity: 1.5, roughness: 0.15 });
  const lasciate = [];
  function lasciaColpi(x, z) { const gr = new THREE.Group(); const m = new THREE.Mesh(scatolaColpiGeo, colpiM); m.position.y = 0.05; gr.add(m); gr.position.set(x, 0, z); g.add(gr); lasciate.push({ gr, t: 40, cosa: 'colpi' }); }
  function lasciaVita(x, z) { const gr = new THREE.Group(); const m = new THREE.Mesh(lampGeo, vitaM); m.scale.set(1.4, 1.7, 1.4); m.position.y = 0.2; gr.add(m); const a = new THREE.Mesh(lampAttGeo, attaccoM); a.position.y = 0.06; a.scale.setScalar(1.4); gr.add(a); gr.position.set(x, 0, z); g.add(gr); lasciate.push({ gr, t: 60, cosa: 'vita' }); }

  // i colpi: in ogni arma che hai (quelle per terra nell'atrio li aspettano)
  const nelGioco = { fucile: { colpi: 2, scorta: 16 }, revolver: { colpi: 6, scorta: 12 }, piccone: {} };
  const SCORTA = { fucile: [6, 48], revolver: [6, 36], mitra: [30, 180], carabina: [5, 30], lanciagranate: [1, 12] };
  function munizioni(k = 1, msg) {
    Object.entries(SCORTA).forEach(([nome, [n, mx]]) => { const s = A.armi[nome]; if (!s) return; if (s.presa) s.scorta = Math.min(mx, (s.scorta || 0) + Math.round(n * k)); else if (nelGioco[nome]) nelGioco[nome].scorta = Math.min(mx, nelGioco[nome].scorta + Math.round(n * k)); });
    A.suono('cartuccia'); A.hud(); if (msg) say(msg);
  }

  /* ---------------- I NEMICI: gli uomini lampadina, di sei razze ---------------- */
  const TIPI = {
    camminatore: { nome: 'il camminatore', vita: 3.2, vel: 1.3, lamp: 1, bulbo: 'pera', luce: 0xffc06a, corpo: 0x1c1d20, pelle: 0x16120e, dal: 1, danno: 14, testa: 0.9 },
    strisciante: { nome: 'lo strisciante', vita: 2.4, vel: 2.5, lamp: 1, bulbo: 'pera', luce: 0xff3a22, corpo: 0x140a0a, pelle: 0x140a0a, dal: 2, danno: 9, testa: 0.7, quattro: true },
    corridore: { nome: 'il corridore', vita: 2.2, vel: 3.4, lamp: 2, bulbo: 'candela', luce: 0xcfe2ff, corpo: 0x23232a, pelle: 0x2a2622, dal: 3, danno: 12, testa: 0.7, magro: true },
    kamikaze: { nome: 'il kamikaze', vita: 2.6, vel: 2.2, lamp: 2, bulbo: 'pera', luce: 0xff7a20, corpo: 0x0e0a08, pelle: 0x0e0a08, dal: 4, danno: 0, testa: 0.7, pancia: true },
    lanciatore: { nome: 'il lanciatore', vita: 3.0, vel: 1.6, lamp: 3, bulbo: 'spirale', luce: 0xc8ffd8, corpo: 0x161b1c, pelle: 0x1a1a16, dal: 5, danno: 10, testa: 1.4, gobbo: true },
    bruto: { nome: 'il bruto', vita: 16, vel: 1.05, lamp: 6, bulbo: 'globo', luce: 0xffd8f0, corpo: 0x1e1616, pelle: 0x1e1616, dal: 6, danno: 28, testa: 4.5, scala: 1.42 },
    scheggia: { nome: 'la scheggia', vita: 1.0, vel: 3.9, lamp: 1, bulbo: 'candela', luce: 0xff6a2a, corpo: 0x120707, pelle: 0x1e0a08, dal: 2, danno: 6, testa: 0.4, quattro: true, scala: 0.62, branco: 3 },   // piccole, velocissime, arrivano in tre
    urlatore: { nome: "l'urlatore", vita: 4.2, vel: 1.4, lamp: 3, bulbo: 'globo', luce: 0xff2a2a, corpo: 0x2a0a0a, pelle: 0x2a0a0a, dal: 4, danno: 12, testa: 1.8, magro: true, scala: 1.12, urla: true },   // urla: gli altri vicino corrono il doppio
    idra: { nome: "l'idra", vita: 9, vel: 1.25, lamp: 5, bulbo: 'spirale', luce: 0xc04aff, corpo: 0x1a0a1e, pelle: 0x2a0a2e, dal: 7, danno: 18, testa: 3, scala: 1.25, gobbo: true, divide: true },   // morta, si apre in due striscianti
    rampicante: { nome: 'il rampicante', vita: 2.4, vel: 2.6, lamp: 2, bulbo: 'pera', luce: 0x9aff4a, corpo: 0x2a0c0c, pelle: 0x3a1410, dal: 3, danno: 11, testa: 0.7, quattro: true, soffitto: true },   // cammina sul soffitto, scavalca le barricate, ti cade addosso
    sabotatore: { nome: 'il sabotatore', vita: 2.8, vel: 2.5, lamp: 4, bulbo: 'spirale', luce: 0xffe14a, corpo: 0x2e2a0a, pelle: 0x1a1808, dal: 8, danno: 8, testa: 0.9, magro: true, sabota: true },   // non cerca te: cerca le tue macchine, e le spegne
    direttore: { nome: 'il direttore', vita: 46, vel: 1.1, lamp: 18, bulbo: 'globo', luce: 0x8aff5a, corpo: 0x0e1a10, pelle: 0x16201a, dal: 999, danno: 30, testa: 26, scala: 1.5 }   // il boss: arriva da solo ogni cinque ondate (vestiDirettore)
  };
  const PESI = { camminatore: 5, strisciante: 2, corridore: 2.2, kamikaze: 1.3, lanciatore: 1.3, bruto: 0.55, rampicante: 1.8, scheggia: 1.4, urlatore: 0.8, idra: 0.6, sabotatore: 0.9 };
  // la crepa sulla lampadina: prima si incrina, poi si spacca
  const crepaVetroT = texDi((() => { const c = tela(256, 128), f = c.getContext('2d'), rr = rng(5250); f.strokeStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 9; i++) { f.lineWidth = 1 + rr() * 1.6; f.beginPath(); let x = 128 + (rr() - 0.5) * 40, y = 64 + (rr() - 0.5) * 30; f.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rr() - 0.5) * 50; y += (rr() - 0.5) * 30; f.lineTo(x, y); } f.stroke(); } return c; })());
  const crepaM = new THREE.MeshBasicMaterial({ map: crepaVetroT, transparent: true, depthWrite: false, opacity: 0.9 });
  const panciaT = texDi(crepeTex());
  const manoM = {}, corpoM = {}, cinturaM = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.7 });
  const tumoreM = new THREE.MeshStandardMaterial({ color: 0x8a2a2a, roughness: 0.25, emissive: 0x200000 }), dentiM = new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.4 });
  const hitM = new THREE.MeshBasicMaterial({ visible: false });
  const RTOR = 0.158, curva = (w, h, y, a, sp = 0.012) => { const ge = new THREE.CylinderGeometry(RTOR + sp, RTOR + sp, h, 6, 1, true, a - w / 2 / RTOR, w / RTOR); ge.translate(0, y, 0); return ge.toNonIndexed(); };
  const DIVISA = cond(mergeGeometries([curva(0.014, 0.44, 0.3, 0), curva(0.075, 0.08, 0.4, -0.75), curva(0.075, 0.1, 0.2, 0.8), curva(0.03, 0.46, 0.3, -1.5), curva(0.03, 0.46, 0.3, 1.5)], false)), CARTELLINO = cond(curva(0.055, 0.03, 0.42, 0.7, 0.015)), SPALLA = cond(new THREE.SphereGeometry(0.075, 12, 8)), cartellinoM = new THREE.MeshStandardMaterial({ color: 0xe8e0c0, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x2a2818 });
  cinturaM.side = THREE.DoubleSide;
  const GE = {
    torso: new THREE.CapsuleGeometry(0.15, 0.32, 4, 12), bacino: new THREE.CapsuleGeometry(0.12, 0.08, 4, 10), collo: new THREE.CylinderGeometry(0.035, 0.045, 0.14, 8),
    pera: new THREE.SphereGeometry(0.12, 20, 14), globo: new THREE.SphereGeometry(0.19, 22, 16), crepa: new THREE.SphereGeometry(0.126, 16, 12),
    candela: (() => { const p = [[0, -0.01], [0.04, 0], [0.07, 0.05], [0.075, 0.11], [0.06, 0.18], [0.035, 0.25], [0.012, 0.3], [0, 0.31]].map(([a, b]) => new THREE.Vector2(a, b)); return new THREE.LatheGeometry(p, 18); })(),
    spirale: (() => { const pts = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * Math.PI * 2 * 3.2; pts.push(V3(Math.cos(a) * 0.062, 0.03 + t * 0.22, Math.sin(a) * 0.062)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.019, 8, false); })(),
    attacco: new THREE.CylinderGeometry(0.052, 0.045, 0.1, 14), anello: new THREE.TorusGeometry(0.05, 0.006, 4, 14), filo: new THREE.TorusGeometry(0.03, 0.004, 4, 16),
    gabbia: new THREE.TorusGeometry(0.215, 0.009, 4, 26), pancia: new THREE.SphereGeometry(0.16, 16, 12), colletto: new THREE.TorusGeometry(0.1, 0.025, 6, 16), cintura: new THREE.CylinderGeometry(0.155, 0.155, 0.05, 14, 1, true),
    omero: new THREE.CapsuleGeometry(0.048, 0.26, 4, 8), avamb: new THREE.CapsuleGeometry(0.04, 0.32, 4, 8), mano: new THREE.SphereGeometry(0.05, 8, 6),
    coscia: new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), stinco: new THREE.CapsuleGeometry(0.055, 0.34, 4, 8), piede: new THREE.BoxGeometry(0.09, 0.06, 0.22),
    fascio: (() => { const ge = new THREE.ConeGeometry(0.85, 3.2, 20, 1, true); ge.translate(0, -1.6, 0); return ge; })(),
    proiettile: new THREE.SphereGeometry(0.07, 10, 8), dente: new THREE.ConeGeometry(0.012, 0.06, 5)
  };
  const nemici = [];
  const luciB = Array.from({ length: hi ? 4 : 2 }, () => { const l = new THREE.PointLight(0xffc27a, 0, 5.5, 1.7); g.add(l); return l; });
  // i materiali degli uomini lampadina esistono gia' (nascosti) prima che arrivi il primo: la pancia che
  // brucia del kamikaze, il vetro, il fascio. Cosi' la prima ondata non ferma il gioco a compilare gli shader
  [new THREE.MeshStandardMaterial({ color: 0x100804, emissive: 0xff6a10, emissiveMap: panciaT, emissiveIntensity: 1.6, roughness: 0.6 }),
   new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffffff, emissiveIntensity: 1.9, roughness: 0.12, transparent: true, opacity: 0.93 }),
   new THREE.MeshBasicMaterial({ map: fascioT, transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  ].forEach(m => { const me = new THREE.Mesh(GE.proiettile, m); me.visible = false; me.raycast = () => { }; g.add(me); });
  const pozzaGeo = new THREE.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2);
  // i nemici belli usano qualcosa di qui: le luci finte, la pancia, la crepa
  const FERRI = NE && { hi, aloneT, fascioT, panciaT, lampM, crepaM, crepaG: GE.crepa, pozzaG: pozzaGeo, fascioG: GE.fascio, hitG: GE.pera, hitM, panciaG: GE.pancia, proG: GE.proiettile, morbido: LU.morbido, scritte: AU.scritte() };
  const cuciti = NE ? NE.lavori(TIPI, hi ? 1 : 0.7) : []; while (cuciti.length && cuciti.length > Object.keys(TIPI).length * 13 - 30) cuciti.shift()();   // i primi subito, gli altri uno per fotogramma mentre aspetti
  /* il corpo base: gli stessi snodi di quello bello */
  function corpoBase(tipo, T_, lv, g2, mesh) {
    const cm = corpoM[tipo + lv] || (corpoM[tipo + lv] = LU.orlo(new THREE.MeshStandardMaterial({ color: new THREE.Color(T_.corpo).lerp(new THREE.Color(0x6a0a0c), lv * 0.22), roughness: 0.86 - lv * 0.14, metalness: 0.03, emissive: new THREE.Color(0x1a0000).multiplyScalar(lv / 4) }), T_.luce));
    const mm = manoM[tipo] || (manoM[tipo] = LU.orlo(new THREE.MeshStandardMaterial({ color: T_.pelle, roughness: 0.7 }), T_.luce));
    const anca = new THREE.Group(); anca.position.y = 0.95; g2.add(anca);
    mesh(GE.bacino, cm, anca, 'busto').rotation.z = Math.PI / 2;
    const busto = new THREE.Group(); anca.add(busto);
    const grosso = tipo === 'bruto' || tipo === 'direttore';
    const tor = mesh(GE.torso, cm, busto, 'busto'); tor.position.y = 0.3; tor.scale.set(grosso ? 1.55 : 1.25, 1, grosso ? 0.95 : 0.72);
    // la divisa della Lucidus: il colletto, la cintura
    mesh(GE.colletto, mm, busto).position.y = 0.6; busto.children[busto.children.length - 1].rotation.x = Math.PI / 2;
    const cin = mesh(GE.cintura, cinturaM, busto); cin.position.y = 0.06; cin.scale.set(grosso ? 1.35 : 1.12, 1, grosso ? 0.95 : 0.78);
    // la tuta: la cerniera, le tasche col cartellino, le bretelle; le spalle e le giunture coprono gli snodi
    { const dv = mesh(DIVISA, cinturaM, busto); dv.scale.set(grosso ? 1.55 : 1.25, 1, grosso ? 0.95 : 0.72); const ct = mesh(CARTELLINO, cartellinoM, busto); ct.scale.copy(dv.scale); }
    for (const e of [-1, 1]) { const sp = mesh(SPALLA, cm, busto); sp.position.set(e * (grosso ? 0.25 : 0.2), 0.5, 0); sp.scale.set(1.15, 0.95, 1.1); }
    let pancia = null, panciaM = null;
    if (T_.pancia) { panciaM = new THREE.MeshStandardMaterial({ color: 0x100804, emissive: 0xff6a10, emissiveMap: panciaT, emissiveIntensity: 1.6, roughness: 0.6 }); pancia = mesh(GE.pancia, panciaM, busto, 'pancia'); pancia.position.set(0, 0.2, 0.07); pancia.scale.set(1.15, 1.05, 1); }
    const collo = new THREE.Group(); collo.position.y = 0.6; busto.add(collo);
    mesh(GE.collo, mm, collo, 'busto').position.y = 0.06;
    const testa = new THREE.Group(); testa.position.y = 0.12; collo.add(testa);
    const vm = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: T_.luce, emissiveIntensity: 1.9, roughness: 0.12, transparent: true, opacity: 0.93 });
    const B = T_.bulbo, hb = B === 'globo' ? 0.26 : B === 'candela' ? 0.2 : B === 'spirale' ? 0.17 : 0.19;
    let bulbo;
    if (B === 'pera') { bulbo = mesh(GE.pera, vm, testa, 'testa'); bulbo.position.y = hb; bulbo.scale.set(1, 1.18, 1); }
    else if (B === 'globo') { bulbo = mesh(GE.globo, vm, testa, 'testa'); bulbo.position.y = hb; }
    else { bulbo = mesh(B === 'candela' ? GE.candela : GE.spirale, vm, testa); bulbo.position.y = 0.06; const hit = mesh(GE.pera, hitM, testa, 'testa'); hit.position.y = hb; hit.scale.set(0.75, 1.25, 0.75); }
    bulbo.castShadow = false;
    const crepa = new THREE.Mesh(GE.crepa, crepaM); crepa.position.y = hb; crepa.raycast = () => { }; crepa.visible = false; testa.add(crepa);
    if (B === 'pera') crepa.scale.set(1.02, 1.2, 1.02); else if (B === 'globo') crepa.scale.setScalar(1.55); else if (B === 'candela') crepa.scale.set(0.66, 1.3, 0.66); else crepa.scale.set(0.7, 1.05, 0.7);
    mesh(GE.attacco, attaccoM, testa, 'testa').position.y = 0.04;
    for (let k = 0; k < 3; k++) { const an = mesh(GE.anello, attaccoM, testa); an.rotation.x = Math.PI / 2; an.position.y = 0.01 + k * 0.025; }
    const filo = new THREE.Mesh(GE.filo, filoM); filo.position.y = hb; filo.raycast = () => { }; testa.add(filo); if (B !== 'pera' && B !== 'globo') filo.visible = false;
    if (B === 'globo') { for (let k = 0; k < 3; k++) { const gb = mesh(GE.gabbia, ferroM, testa); gb.position.y = hb; gb.rotation.y = k * Math.PI / 3; } const gb = mesh(GE.gabbia, ferroM, testa); gb.position.y = hb; gb.rotation.x = Math.PI / 2; }
    const aM = new THREE.SpriteMaterial({ map: aloneT, color: T_.luce, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    const alone = new THREE.Sprite(aM); alone.scale.setScalar(B === 'globo' ? 1.0 : 0.7); alone.position.y = hb; alone.raycast = () => { }; testa.add(alone);
    // la luce finta della lampadina sul pavimento: un disco additivo, niente luci vere
    const pozza = new THREE.Mesh(pozzaGeo, new THREE.MeshBasicMaterial({ map: aloneT, color: T_.luce, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false })); pozza.position.y = 0.03; pozza.raycast = () => { }; g2.add(pozza);
    const fM = LU.morbido(new THREE.MeshBasicMaterial({ map: fascioT, color: T_.luce, transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    const fascio = new THREE.Mesh(GE.fascio, fM); fascio.position.y = hb; fascio.rotation.x = -Math.PI / 2 + 0.38; fascio.raycast = () => { }; testa.add(fascio);
    const braccio = s => { const sp = new THREE.Group(); sp.position.set(s * (grosso ? 0.27 : 0.22), 0.5, 0); busto.add(sp); mesh(GE.omero, cm, sp, 'omero', s).position.y = -0.17; const gom = new THREE.Group(); gom.position.y = -0.34; sp.add(gom); mesh(GE.avamb, cm, gom, 'avamb', s).position.y = -0.2; const mano = mesh(GE.mano, mm, gom, 'avamb', s); mano.position.y = -0.43; mano.scale.set(0.8, 1.7, 0.5); return { sp, gom, mano, via: false, viaG: false, dS: 0, dG: 0 }; };
    const gamba = s => { const an = new THREE.Group(); an.position.set(s * 0.1, -0.03, 0); anca.add(an); mesh(GE.coscia, cm, an, 'coscia', s).position.y = -0.22; const gin = new THREE.Group(); gin.position.y = -0.46; an.add(gin); mesh(GE.stinco, cm, gin, 'stinco', s).position.y = -0.23; const pie = mesh(GE.piede, cinturaM, gin, 'stinco', s); pie.position.set(0, -0.46, 0.05); return { an, gin, via: false, viaG: false, dS: 0, dG: 0 }; };
    const br = [braccio(-1), braccio(1)], gm = [gamba(-1), gamba(1)];
    // il lanciatore tiene in mano la prossima lampadina
    let scorta = null; if (tipo === 'lanciatore') { scorta = new THREE.Mesh(GE.proiettile, lampM); scorta.position.y = -0.47; scorta.raycast = () => { }; br[1].gom.add(scorta); }
    return { anca, busto, collo, testa, bulbo, vm, alone, aM, fascio, fM, filo, crepa, br, gm, pancia, panciaM, scorta, hb, pozza };
  }
  function nuovoNemico(tipo, x, z) {
    const T_ = TIPI[tipo];
    const g2 = new THREE.Group(); g2.rotation.order = 'YXZ'; g2.position.set(x, 0, z); g.add(g2);
    // piu' le ondate vanno avanti, piu' sono orribili: la divisa diventa carne viva
    const orr = Math.min(1, Math.max(0, (onda - 2) / 9)), lv = Math.round(orr * 4);
    const parti = [];
    const mesh = (geo, mat, par, parte, lato) => { const m = new THREE.Mesh(geo, mat); m.castShadow = hi; par.add(m); if (parte) { m.userData = { parte, lato }; parti.push(m); } else m.raycast = () => { }; return m; };
    const K = NE ? NE.corpo(tipo, T_, lv, g2, { ...FERRI, mesh }) : corpoBase(tipo, T_, lv, g2, mesh), { anca, busto, collo, testa, bulbo, vm, alone, aM, fascio, fM, filo, crepa, br, gm, pancia, panciaM, scorta, hb, pozza, bello } = K;
    if (bello && env) bello.corpi.forEach(m => { if (m.material.envMap !== env) { m.material.envMap = env; m.material.needsUpdate = true; } });
    const n = { tipo, T: T_, g: g2, anca, busto, collo, testa, bulbo, vm, alone, aM, fascio, fM, filo, crepa, br, gm, parti, pancia, panciaM, scorta, hb, pozza, bello,
      stato: 'caccia', t: 0, ph: r() * 6, vita: T_.vita * DF.vita, vita0: T_.vita * DF.vita, testaHp: T_.testa * DF.testa, morto: false, cade: 0, fl: 1, flT: 0,
      vel: T_.vel * 1.35 * DF.passo * (ha('fretta') ? ORDINI.fretta.passo : 1) * (0.9 + r() * 0.2), quattro: !!T_.quattro, testaRotta: false, attT: 0, urloT: 2 + r() * 6, lancioT: 2 + r() * 2,
      bloccoT: 0, moncherini: [], forzaBr: 1, scala: (T_.scala || 1) * (0.93 + r() * 0.14), passoT: 0, vedeT: 0, vedi: false };
    n.g.scale.setScalar(n.scala); if (T_.magro) n.g.scale.set(n.scala * 0.84, n.scala * 1.1, n.scala * 0.84);
    // i tumori sul petto, i denti intorno all'attacco della lampadina, la luce che vira al rosso
    if (lv > 0 && bello) vm.emissive.lerp(colT.setHex(0xff2010), orr * 0.45);
    else if (lv > 0) {
      for (let k = 0; k < lv * 2; k++) { const tq = new THREE.Mesh(GE.pancia, tumoreM); tq.scale.setScalar(0.22 + r() * 0.35); tq.position.set((r() - 0.5) * 0.3, 0.08 + r() * 0.5, (r() - 0.5) * 0.22); tq.raycast = () => { }; busto.add(tq); }
      if (lv >= 2) for (let k = 0; k < 12; k++) { const d = new THREE.Mesh(GE.dente, dentiM); const a = k / 12 * Math.PI * 2; d.position.set(Math.cos(a) * 0.065, 0.0, Math.sin(a) * 0.065); d.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); d.raycast = () => { }; testa.add(d); }
      vm.emissive.lerp(colT.setHex(0xff2010), orr * 0.6); aM.color.lerp(colT.setHex(0xff3020), orr * 0.6);
    }
    parti.forEach(m => { m.userData.nem = n; });
    if (tipo === 'direttore') vestiDirettore(n);
    nemici.push(n); return n;
  }
  const filoM = new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false });

  // la posa: cammina, corre, striscia, sfonda, colpisce, lancia, trema prima di scoppiare
  function posa(n, dt, mov) {
    if (n.bello) n.bello.anima(n, dt);
    const s = Math.sin(n.ph), c2 = Math.cos(n.ph), t = n.t;
    const tw = Math.sin(t * 23 + n.ph) > 0.93 ? (r() - 0.5) * 0.5 : 0;
    n.collo.rotation.z += ((Math.sin(t * 1.3 + n.ph) * 0.18 + tw) - n.collo.rotation.z) * Math.min(1, dt * 14);
    const B = (b2, f) => { if (!b2.via) f(b2); };
    if (n.quattro) {
      n.anca.position.y = (n.gm.every(l => l.via) ? 0.3 : 0.52) + Math.abs(s) * 0.05 * mov;
      n.busto.rotation.x = 1.3; n.collo.rotation.x = -1.15 + Math.sin(t * 6) * 0.06;
      n.br.forEach((b2, i) => B(b2, b2 => { const k = i ? s : -s; b2.sp.rotation.x = -1.75 + k * 0.5 * mov; b2.sp.rotation.z = (i ? 1 : -1) * 0.25; if (!b2.viaG) b2.gom.rotation.x = 0.35 + Math.max(0, k) * 0.5 * mov; }));
      n.gm.forEach((l, i) => B(l, l => { const k = i ? -s : s; l.an.rotation.x = -1.05 + k * 0.45 * mov; l.an.rotation.z = (i ? 1 : -1) * 0.2; if (!l.viaG) l.gin.rotation.x = 1.75 - Math.max(0, k) * 0.4 * mov; }));
      return;
    }
    const st = n.stato, corre = n.tipo === 'corridore' ? 1 : 0, gobbo = n.T.gobbo ? 1 : 0;
    n.anca.position.y = 0.95 + Math.abs(c2) * 0.035 * mov - (st === 'sfonda' || st === 'rompe' ? 0.06 : 0) - gobbo * 0.05;
    n.busto.rotation.x = 0.12 + corre * 0.32 * mov + (st === 'attacca' ? 0.25 : 0) + gobbo * 0.42 - (n.ferT > 0 ? n.ferT * 1.5 : 0);   // colpito: il busto va indietro
    n.collo.rotation.x = -0.05 - corre * 0.25 - gobbo * 0.4;
    if (st === 'innesco') { n.anca.position.x = (r() - 0.5) * 0.05; n.busto.rotation.z = (r() - 0.5) * 0.12; }
    else n.anca.position.x = 0;
    const amp = 0.5 + corre * 0.35;
    n.gm.forEach((l, i) => B(l, l => { const k = i ? -s : s; l.an.rotation.x = k * amp * mov; l.an.rotation.z = 0; if (!l.viaG) l.gin.rotation.x = Math.max(0, (i ? c2 : -c2)) * (0.9 + corre * 0.6) * mov + 0.05; }));
    if (st === 'sfonda' || st === 'rompe') {
      const v = n.tipo === 'bruto' ? 5 : 8;
      n.br.forEach((b2, i) => B(b2, b2 => { const k = Math.sin(t * v + i * Math.PI); b2.sp.rotation.x = -1.55 + k * 0.6; b2.sp.rotation.z = (i ? 1 : -1) * 0.15; if (!b2.viaG) b2.gom.rotation.x = -0.5 + Math.max(0, -k) * 0.6; }));
    } else if (st === 'attacca') {
      const k = Math.min(1, n.attT / 0.55), a = k < 0.4 ? -2.6 * (k / 0.4) : -2.6 + 3.1 * ((k - 0.4) / 0.6);
      const dx = n.br[1].via ? 0 : 1; B(n.br[dx], b2 => { b2.sp.rotation.x = a; if (!b2.viaG) b2.gom.rotation.x = -0.4; }); B(n.br[1 - dx], b2 => { b2.sp.rotation.x = -0.6; if (!b2.viaG) b2.gom.rotation.x = -0.5; });
    } else if (st === 'lancia') {
      const k = Math.min(1, n.attT / 0.75), a = k < 0.7 ? -2.9 * (k / 0.7) : -2.9 + 3.4 * ((k - 0.7) / 0.3);
      B(n.br[1], b2 => { b2.sp.rotation.x = a; b2.sp.rotation.z = 0.2; if (!b2.viaG) b2.gom.rotation.x = -0.6; }); B(n.br[0], b2 => { b2.sp.rotation.x = -0.9; });
    } else if (st === 'innesco') {
      n.br.forEach((b2, i) => B(b2, b2 => { b2.sp.rotation.x = -0.4 + (r() - 0.5) * 0.3; b2.sp.rotation.z = (i ? 1 : -1) * 0.9; }));
    } else {
      n.br.forEach((b2, i) => B(b2, b2 => { const k = i ? s : -s; b2.sp.rotation.x = k * (0.4 + corre * 0.5) * mov - corre * 0.4; b2.sp.rotation.z = (i ? 1 : -1) * (n.tipo === 'bruto' ? 0.25 : 0.1); if (!b2.viaG) b2.gom.rotation.x = -0.25 - corre * 0.7; }));
    }
  }

  /* ---------------- colpire: i nemici ---------------- */
  function stacca(n, arto, tutto, dir) {
    if (arto.via || (!tutto && arto.viaG)) return;
    const gamba = !!arto.an, radice = tutto ? (arto.sp || arto.an) : (arto.gom || arto.gin);
    radice.traverse(m => { if (m.isMesh) m.userData.via = true; });
    radice.getWorldPosition(tmp); g.worldToLocal(tmp);
    E.emetti(tmp, dir, 26, 2.6, INCHIOSTRO, 1.0); macchia(tmp.x, tmp.z, 0.3);
    n.moncherini.push({ o: radice.parent, pos: radice.position.clone(), t: 3.5 });
    E.getta(radice, dir); sparsi.push({ o: radice, t: 14 });
    if (tutto) arto.via = true; arto.viaG = true;
    if (gamba) { if (!n.quattro) { n.quattro = true; n.vel *= n.tipo === 'strisciante' ? 0.85 : 0.5; suono('urlo', 0.8); } else n.vel *= 0.75; }
    else n.forzaBr = n.br.filter(b => !b.viaG).length / 2;
  }
  function rompiTesta(n, dir) {
    n.testaRotta = true; n.bulbo.visible = false; if (n.bello) n.bello.spegni(); if (n.pozza) n.pozza.visible = false; n.crepa.visible = false; n.filo.visible = false; n.alone.visible = false; n.fascio.visible = false;
    n.testa.children.forEach(m => { if (m.geometry === GE.gabbia) m.visible = false; });
    n.testa.getWorldPosition(tmp); g.worldToLocal(tmp); tmp.y += n.hb * n.scala;
    E.emetti(tmp, dir, n.tipo === 'bruto' ? 50 : 30, 2.8, VETRO, 1.5); E.emetti(tmp, V3(0, 1, 0), 12, 2.6, COLORI.SCINTILLA, 1.8); suono('vetro', 1); suono('zap', 0.5);
  }
  /* ---------------- gli élite: un modificatore che si vede, un anello sopra la lampadina ---------------- */
  const ELITE = {
    corazzato: { nome: 'il corazzato', desc: 'regge il doppio', col: 0x9ab0c8 },
    rapido: { nome: 'il rapido', desc: 'corre', col: 0x6affe0 },
    esplosivo: { nome: "l'esplosivo", desc: 'quando si spegne, scoppia', col: 0xff5a1a },
    gemello: { nome: 'il gemello', desc: 'spento, si divide in due', col: 0xd08aff },
    vampiro: { nome: 'il vampiro', desc: 'si ricarica, e ti succhia la vita', col: 0xff1a4a },
  };
  const eliteGeo = cond(new THREE.TorusGeometry(0.3, 0.025, 6, 28)), eliteM = {};
  const elitiViste = new Set();
  function forseElite(n, vuole) {
    if (!n || n.boss || n.elite) return n; if (!vuole && r() > (ha('corazze') ? 0.85 : DF.elite)) return n;
    const ks = Object.keys(ELITE), k = vuole || (ha('corazze') && r() < 0.8 ? 'corazzato' : null) || ks[(r() * ks.length) | 0], E_ = ELITE[k];
    n.elite = k;
    const m = eliteM[k] || (eliteM[k] = new THREE.MeshBasicMaterial({ color: E_.col, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    const an = new THREE.Mesh(eliteGeo, m); an.rotation.x = Math.PI / 2; an.position.y = n.hb + 0.42; an.raycast = () => { }; n.testa.add(an);
    const an2 = new THREE.Mesh(eliteGeo, m); an2.scale.setScalar(0.6); an2.position.y = n.hb + 0.42; an2.raycast = () => { }; n.testa.add(an2);
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: E_.col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 }));
    aura.scale.set(1.6, 2.4, 1); aura.position.y = 0.95; aura.raycast = () => { }; n.g.add(aura);
    n.eliteA = [an, an2]; n.eliteS = aura;
    n.aM.color.setHex(E_.col); n.fM.color.setHex(E_.col);
    if (k === 'corazzato') { n.vita *= 2.4; n.testaHp *= 2; }
    if (k === 'rapido') n.vel *= 1.6;
    if (!vuole && r() < DF.doppia) { n.vita *= 1.8; n.testaHp *= 1.5; n.vel *= 1.12; an.scale.setScalar(1.35); an2.scale.setScalar(0.95); aura.scale.set(2.2, 3.1, 1); }   // dopo la dodicesima: élite due volte
    n.vita0 = n.vita;
    if (!elitiViste.has(k)) { elitiViste.add(k); setTimeout(() => { if (attiva_) { annuncia('ÉLITE', E_.nome + ' · ' + E_.desc, 3); say('un élite: ' + E_.nome + '. ' + E_.desc); } }, 600); }
    return n;
  }
  function animaElite(n, dt, t) {
    if (!n.eliteA) return;
    n.eliteA[0].rotation.z += dt * 2.4; n.eliteA[1].rotation.y += dt * 3.1; n.eliteA[1].rotation.x = Math.sin(t * 2 + n.ph) * 0.8;
    n.eliteS.material.opacity = 0.3 + 0.2 * Math.sin(t * 5 + n.ph);
    if (n.elite === 'vampiro' && !n.morto) n.vita = Math.min(n.vita0, n.vita + dt * 0.6 * DF.vita);
  }
  function fineElite(n) {
    if (n.eliteS) { n.eliteS.visible = false; n.eliteA.forEach(a => { a.visible = false; }); }
    if (n.elite === 'esplosivo') n.boomE = 0.55;
    if (n.elite === 'gemello') for (let b = 0; b < 2; b++) { const bx = n.g.position.x + (b ? 0.6 : -0.6), bz = n.g.position.z + (r() - 0.5) * 0.6; if (!solido(bx, bz, 0.22)) { const fi = nuovoNemico(n.tipo === 'direttore' ? 'camminatore' : n.tipo, bx, bz); fi.scala *= 0.72; fi.g.scale.multiplyScalar(0.72); fi.vita *= 0.45; fi.testaHp = Math.max(1, fi.testaHp * 0.5); fi.vel *= 1.15; fi.stordito = 0.5; } }
  }
  function muore(n, dir, testa) {
    if (n.morto) return; n.morto = true; n.cade = 0.001; n.velCade = 0;
    if (n.boss) direttoreSpento(n);
    n.dirCade = dir ? (Math.sign(dir.x * Math.sin(n.g.rotation.y) + dir.z * Math.cos(n.g.rotation.y)) || -1) : -1;
    uccisi++; uccisiTot++; catena();
    if (n.T.divide) for (let b = 0; b < 2; b++) { const bx = n.g.position.x + (b ? 0.5 : -0.5), bz = n.g.position.z + (r() - 0.5) * 0.6; if (!solido(bx, bz, 0.22)) { const fi = nuovoNemico('strisciante', bx, bz); fi.stordito = 0.6; } }   // l'idra si apre
    const p = n.g.position;
    lasciaLampade(p.x, 1.0, p.z, n.T.lamp + (testa ? 1 : 0) + (pot.raccolto || 0) + (n.elite ? 3 : 0));
    if (pot.vampiro && ++vampN % 8 === 0 && !A.morto) { A.vita = Math.min(100, A.vita + 10 * pot.vampiro); A.hud(); guadagno('+' + 10 * pot.vampiro + ' vita · sete'); }
    if (n.elite) fineElite(n);
    if (r() < 0.1) lasciaColpi(p.x + (r() - 0.5) * 0.6, p.z + (r() - 0.5) * 0.6);
    if (n.tipo === 'kamikaze' && !testa) n.boom = 0.35;
    if (!testa) n.spegni = 1.4; else { n.fM.opacity = 0; n.aM.opacity = 0; }
    if (n.scorta) n.scorta.visible = false;
    if (ha('gemelli') && !testa && !n.boss && !n.rialzato && !n.inBuca && !n.boom && r() < 0.5) risorgono.push({ t: 1.9, n });
    suono('tonfo');
    MERCE.forEach(it => { if (it.sblocco === uccisiTot) { say('al supermercato: ' + it.nome.toLowerCase() + ". l'uomo lanterna te lo vende"); annuncia('SUPERMERCATO', 'nuovo: ' + it.nome.toLowerCase(), 2.5); } });
    aggiornaHud();
  }
  function colpisci(m, p, dir, forza) {
    const n = m.userData.nem; if (!n || n.morto) return;
    const pl = g.worldToLocal(p.clone()), parte = m.userData.parte;
    E.emetti(pl, dir, 8 + forza * 6 | 0, 1.6 + forza * 0.4, INCHIOSTRO, 0.9);
    if (parte === 'testa') {
      n.testaHp -= forza;
      if (n.testaHp > 0) { n.crepa.visible = true; n.fl = 0.15; n.flT = 0.2; E.emetti(pl, dir, 12, 2, VETRO, 1.2); suono('vetro', 0.4); n.stordito = n.boss ? 0 : 0.3; return; }
      rompiTesta(n, dir); muore(n, dir, true); return;
    }
    if (parte === 'pancia') { n.vita = 0; muore(n, dir, false); n.boom = 0.05; return; }
    n.vita -= forza * (parte === 'busto' ? 1 : 0.65);
    n.ferT = Math.min(0.35, 0.16 + forza * 0.05);
    n.stordito = n.tipo === 'bruto' ? 0.04 : 0.18;
    const sp = (n.tipo === 'bruto' ? 0.02 : 0.08) * forza, nx = n.g.position.x + dir.x * sp, nz = n.g.position.z + dir.z * sp;
    if (!solido(nx, nz, 0.2)) { n.g.position.x = nx; n.g.position.z = nz; }
    if (parte !== 'busto') {
      const lista = parte === 'omero' || parte === 'avamb' ? n.br : n.gm, arto = lista[m.userData.lato > 0 ? 1 : 0];
      if (parte === 'avamb' || parte === 'stinco') { arto.dG += forza; if (arto.dG > (n.tipo === 'bruto' ? (n.boss ? 14 : 4) : 1.5)) stacca(n, arto, false, dir); }
      else { arto.dS += forza; if (arto.dS > (n.tipo === 'bruto' ? (n.boss ? 20 : 6) : 2.3)) stacca(n, arto, true, dir); }
    }
    if (n.vita <= 0) muore(n, dir, false);
    else if (r() < 0.2) suono('urlo', 0.5);
  }
  // lo scoppio (le granate, i kamikaze): spacca i corpi, i muri, il soffitto, le casse, i televisori
  function esplosione(pl, R, forza) {
    { const dc = Math.hypot(camL.x - pl.x, camL.z - pl.z); if (dc < R * 4) scuoti(Math.min(1, 0.95 * (1 - dc / (R * 4)))); }
    nemici.slice().forEach(n => {
      if (n.morto) return;
      tmp.copy(n.g.position); tmp.y += 0.9; const d = tmp.distanceTo(pl); if (d > R + 0.4) return;
      const k = 1 - d / (R + 0.4), dir = tmp.clone().sub(pl).normalize();
      [...n.br, ...n.gm].forEach(a => { if (!a.via && !n.boss && r() < k * 0.85) stacca(n, a, r() < 0.6, dir); });   // il direttore no: le braccia gliele stacchi a colpi
      n.vita -= forza * k * (n.tipo === 'bruto' ? 0.6 : 1); if (n.vita <= 0) muore(n, dir, false); else n.stordito = n.boss ? 0.15 : 0.7;
    });
    lati.forEach(L => {
      if (L.porta && !L.porta.via) { const px = L.s ? L.i * C : L.i * C + MZ, pz = L.s ? L.j * C + MZ : L.j * C; if (Math.hypot(px - pl.x, pz - pl.z) < R + 0.8) rompiPorta(L, V3(px - pl.x, 0.3, pz - pl.z).normalize()); }
      if (!L.mesh || L.fisso) return;
      const ex = L.s ? L.i * C : L.i * C + MZ, ez = L.s ? L.j * C + MZ : L.j * C;
      if (Math.abs(pl.x - ex) > MZ + R || Math.abs(pl.z - ez) > MZ + R) return;
      for (let id = 0; id < NC * NR; id++) { if (L.vuoto[id]) continue; centro(L, id, tmp2); const d = tmp2.distanceTo(pl); if (d < R * 0.75 && (d < R * 0.45 || r() < 0.65)) rompiPezzo(L, id, tmp2.clone().sub(pl).setY(0.3).normalize()); }
    });
    celle.forEach(ce => {
      if (Math.abs(ce.cx - pl.x) > MZ + R || Math.abs(ce.cz - pl.z) > MZ + R) return;
      for (let id = 0; id < QN * QN; id++) if (!ce.fatte.has(id) && pianoTile(ce, id, tmp2).distanceTo(pl) < R) cadePiastrella(ce, id, tmp2.clone().sub(pl).multiplyScalar(0.5));
      ce.casse.forEach(o => { if (!o.via && Math.hypot(o.x - pl.x, o.z - pl.z) < R) rompiCassa(o, V3(o.x - pl.x, 0, o.z - pl.z).normalize()); });
      if (ce.mobili) ce.mobili.forEach(o => { if (o.via || o.box.isEmpty()) return; o.box.getCenter(tmp3); const d = Math.hypot(tmp3.x - pl.x, tmp3.z - pl.z); if (d > R + 0.6) return; const dir = V3(tmp3.x - pl.x, 0.3, tmp3.z - pl.z).normalize(); if (d < R * 0.7) rompiMobile(o, dir); else { o.hp -= forza * 0.6; if (o.hp <= 0) rompiMobile(o, dir); } });
      if (ce.luce && !ce.luce.rotta && Math.hypot(ce.luce.x - pl.x, ce.luce.z - pl.z) < R && pl.y > 1.2) rompiNeon(ce);
    });
    tvs.slice().forEach(o => { o.sc.getWorldPosition(tmp); g.worldToLocal(tmp); if (tmp.distanceTo(pl) < R) rompiTV(o, tmp.clone().sub(pl).normalize()); });
    if (pl.y < 1.2 && R > 2.5 && r() < 0.75) voragine(pl.x, pl.z);   // a terra: il pavimento cede
    sporco(pl.x - R, pl.z - R, pl.x + R, pl.z + R);
  }
  function scoppiaKamikaze(n) {
    if (!n.panciaM) return; n.panciaM.emissiveIntensity = 0; if (n.pancia) n.pancia.visible = false;
    tmp.copy(n.g.position); tmp.y += 1.0; const pw = g.localToWorld(tmp.clone());
    A.esplodi(pw, stanza, 3.4, 9); n.panciaM = null;
  }
  // i colpi sulle cose: i muri a blocchi, il soffitto, le casse, i televisori
  function impatto(p, hO, forza = 1) {
    const o = hO.object, ud = o.userData || {};
    const nrm = hO.face ? hO.face.normal.clone().transformDirection(o.matrixWorld) : V3(0, 1, 0);
    if (ud.tv) { const tvO = ud.tv; tvO.hp -= forza; E.emetti(p, nrm, 6, 1.6, tvO.rotto ? COLORI.POLVERE : VETRO, 1); if (tvO.hp <= 0) rompiTV(tvO, nrm); else suono('zap', 0.3); return; }
    if (ud.lato && hO.instanceId != null) {
      const L = ud.lato, id = hO.instanceId;
      if (L.fisso) { E.emetti(p, nrm, 10, 1.6, INTONACO, 1); buco(p, nrm, 0.05 + r() * 0.04); return; }
      L.hp[id] -= forza; E.emetti(p, nrm, 10, 1.8, MATTONE, 1.2); E.emetti(p, nrm, 6, 1.2, INTONACO, 1.0);
      const dirIn = V3(-nrm.x, 0.2, -nrm.z);
      if (L.hp[id] <= 0) rompiPezzo(L, id, dirIn);
      else { buco(p, nrm, (forza > 1.5 ? 0.1 : 0.05) + r() * 0.04); if (rumoreMuroT <= 0) { suono('colpoMuro', 0.35); rumoreMuroT = 0.05; } }
      if (forza >= 4.5) {   // la mazza, il piccone pesante: un buco grande
        const c = id % NC, q = (id / NC) | 0;
        for (let dc = -1; dc <= 1; dc++) for (let dq = -1; dq <= 1; dq++) { const cc = c + dc, qq = q + dq; if (cc < 0 || qq < 0 || cc >= NC || qq >= NR) continue; if (!dc && !dq || r() < 0.7) rompiPezzo(L, qq * NC + cc, dirIn); }
        suono('muro', 0.6);
      }
      return;
    }
    if (ud.cielo) { if (hO.instanceId != null) cadePiastrella(ud.cielo, hO.instanceId); return; }
    if (ud.cassa) { const c = ud.cassa, MM = MAT_MOB[c.S.mat]; c.hp -= forza; c.scossa = 0.2; E.emetti(p, nrm, 10, 1.6, MM.part, 1.2); suono(MM.suono, 0.4); if (c.hp <= 0) rompiCassa(c, V3(-nrm.x, 0.3, -nrm.z)); else if (c.S.mat === 'legno') buco(p, nrm, 0.05); return; }
    if (ud.porta) { colpoPorta(ud.porta, forza, V3(-nrm.x, 0.2, -nrm.z)); buco(p, nrm, 0.05 + r() * 0.03); return; }
    if (ud.neon) { rompiNeon(ud.neon); return; }
    if (ud.cella) { const mo = mobileA(ud.cella, p); if (mo) { colpoMobile(mo, forza, p, nrm); return; } }
    const mat = Array.isArray(o.material) ? o.material[0] : o.material, metallo = mat && mat.metalness > 0.5;
    E.emetti(p, nrm, metallo ? 6 : 12, metallo ? 2.6 : 1.6, metallo ? COLORI.SCINTILLA : INTONACO, 1.0);
    if (!metallo) buco(p, nrm, (forza > 1.5 ? 0.11 : 0.05) + r() * 0.04);
  }

  /* ---------------- le lampadine lanciate ---------------- */
  const proiettili = [];
  function lancia(n, cam) {
    n.br[1].gom.getWorldPosition(tmp); g.worldToLocal(tmp); tmp.y -= 0.3;
    const tx = cam.x + (r() - 0.5) * 0.6, ty = cam.y - 0.2, tz = cam.z + (r() - 0.5) * 0.6, d = Math.hypot(tx - tmp.x, tz - tmp.z), tf = Math.max(0.35, d / 11);
    const m = new THREE.Mesh(GE.proiettile, lampM); m.position.copy(tmp); m.raycast = () => { }; g.add(m);
    const s = new THREE.Sprite(lampAloneM); s.scale.set(0.5, 0.5, 1); m.add(s);
    proiettili.push({ m, v: V3((tx - tmp.x) / tf, (ty - tmp.y) / tf + 0.5 * 9.8 * tf, (tz - tmp.z) / tf), t: 0 });
    suono('lancio', 0.6);
  }
  function aggiornaProiettili(dt, cam) {
    for (let i = proiettili.length - 1; i >= 0; i--) {
      const o = proiettili[i], p = o.m.position; o.t += dt; o.v.y -= 9.8 * dt; p.addScaledVector(o.v, dt); o.m.rotation.x += dt * 9;
      const colpito = p.distanceTo(cam) < 0.55;
      if (colpito || p.y < 0.06 || o.t > 4 || (p.y < H && solido(p.x, p.z, 0))) {
        E.emetti(p, V3(0, 0.6, 0), 22, 2.2, VETRO, 1.4); E.emetti(p, V3(0, 0.8, 0), 8, 2, COLORI.SCINTILLA, 1.5); suono('vetro', 0.6);
        if (colpito && !A.morto) { ferisci((12 + Math.min(10, onda)) * DF.danno); }
        g.remove(o.m); proiettili.splice(i, 1);
      }
    }
  }

  /* ---------------- nascere: dal buio delle stanze vicine, o dietro un muro ---------------- */
  function scegliTipo() {
    const vivi = t => nemici.filter(n => !n.morto && n.tipo === t).length;
    const ok = Object.keys(TIPI).filter(k => TIPI[k].dal <= onda && !(k === 'bruto' && vivi('bruto') >= (onda >= 14 ? 4 : onda >= 9 ? 2 : 1) + (ha('demolitori') ? 1 : 0)));
    const peso = k => PESI[k] * (razze[k] || 1) * (ha('sciame') ? (/scheggia|strisciante|corridore|rampicante/.test(k) ? 6 : 0.15) : 1) * (ha('demolitori') && k === 'bruto' ? 5 : 1) * (k === 'camminatore' ? Math.max(0.25, 1 - onda * 0.05) : 1) * (k === 'sabotatore' && !macchine().length ? 0 : 1);
    let tot = 0; ok.forEach(k => { tot += peso(k); }); let q = r() * tot;
    for (const k of ok) { q -= peso(k); if (q <= 0) return k; }
    return 'camminatore';
  }
  function spawna(vuole) {
    const tipo = vuole || scegliTipo();
    // dietro un muro della stanza dove sei: si sente grattare, poi il muro si apre
    if (r() < (tipo === 'bruto' ? 0.7 : tipo === 'direttore' ? 0.85 : ha('demolitori') ? 0.7 : 0.28)) {   // il direttore entra sfondando il muro della stanza dove sei
      const ce = celle.get(KC(pcI, pcJ));
      if (ce && !ce.hub && !ce.mercato) {
        const cand = [];
        ce.lati.forEach((L, k) => { if (L.fisso) return; for (let q = 0; q < 3; q++) { const a = -2.8 + r() * 5.6; if (bloccaLato(L, a, 0.35)) cand.push({ L, k, a }); } });
        if (cand.length) {
          const { L, k, a } = cand[(r() * cand.length) | 0], sgn = (k === 0 || k === 2) ? 1 : -1;
          const x = L.s ? L.i * C + a : L.i * C + MZ + sgn * 0.7, z = L.s ? L.j * C + MZ + sgn * 0.7 : L.j * C + a;
          if (!solido(x, z, 0.25) && !illuminato(x, z)) { const n = nuovoNemico(tipo, x, z); n.stato = 'sfonda'; n.muro = { L, a }; n.g.rotation.y = Math.atan2(L.s ? 0 : -sgn, L.s ? -sgn : 0); return n; }
        }
      }
    }
    for (let k = 0; k < 16; k++) {
      const di = ((r() * 7) | 0) - 3, dj = ((r() * 7) | 0) - 3, d = Math.abs(di) + Math.abs(dj); if (d < 2 || d > 3) continue;
      const i = pcI + di, j = pcJ + dj; if (!celle.has(KC(i, j)) || (!i && !j) || temaDi(i, j) === 'mercato') continue;
      const x = i * C + (r() - 0.5) * 6, z = j * C + (r() - 0.5) * 6;
      if (illuminato(x, z)) continue;   // nella luce dei fari non nasce nessuno
      if (solido(x, z, 0.3)) continue;
      const gc = gcella(x, z); if (gc < 0 || dist[gc] < 0) continue;
      const nn = nuovoNemico(tipo, x, z);
      if (TIPI[tipo].branco) for (let b = 1; b < TIPI[tipo].branco; b++) { const bx = x + (r() - 0.5) * 1.4, bz = z + (r() - 0.5) * 1.4; if (!solido(bx, bz, 0.25)) nuovoNemico(tipo, bx, bz); }   // il branco
      return nn;
    }
    return null;
  }

  /* ================= L'ATRIO: la stanza (0,0). l'ascensore, lo spaccio, il commesso ================= */
  // le scritte dell'atrio, fatte subito e sempre nello stesso ordine (cosi' si cuociono)
  PAROLE.forEach((p, i) => parola(i));
  const insegnaM = scrittaMesh([['SPACCIO', 1.1, true], ['LUCIDUS', 0.6]], 3.0, 1.2, 5320, '#1a4a22');
  const bancoScrittaM = scrittaMesh([['LAMPADE', 1], ['IN CAMBIO DI LAMPADE', 0.45]], 2.6, 0.7, 5321, '#e8f0d8');
  const grembiuleM = new THREE.MeshStandardMaterial({ map: texDi(grembiuleTex()), roughness: 0.85, side: THREE.DoubleSide });
  const hub = caricaCella(0, 0);
  {
    const K = nuovoK(hub);   // il bancone e lo scaffale dell'uomo lanterna non si rompono; il resto si rompe
    // il bancone, gli scaffali con le lampade, l'insegna
    K.add(scatola(0.7, 0.05, 3.4, -2.6, 1.05, 0), legnoM); K.add(scatola(0.06, 1.0, 3.4, -2.28, 0.5, 0), plasticaB); K.add(scatola(0.6, 1.0, 0.06, -2.6, 0.5, -1.68), plasticaB); K.add(scatola(0.6, 1.0, 0.06, -2.6, 0.5, 1.68), plasticaB);
    K.add(scatola(0.3, 0.22, 0.3, -2.6, 1.19, 1.2), ferroM); K.add(scatola(0.22, 0.12, 0.05, -2.52, 1.33, 1.2, 0.2), plasticaM);   // la cassa
    K.col(-3.1, 0, 1.7, 4.8);
    for (const y of [0.85, 1.45]) K.add(scatola(0.42, 0.03, 4.4, -3.62, y, 0), grigioM);
    for (const z of [-2.2, 0, 2.2]) K.add(scatola(0.04, 1.75, 0.04, -3.45, 0.87, z), verdeM);
    const rr = rng(5330);
    for (const y of [0.87, 1.47]) for (let z = -2.0; z < 2.0; z += 0.36 + rr() * 0.1) { if (rr() < 0.7) K.add(scatola(0.3, 0.24, 0.3, -3.62, y + 0.12, z, (rr() - 0.5) * 0.2), cartoneM); else { const ge = new THREE.SphereGeometry(0.06, 10, 8); ge.scale(1, 1.25, 1); ge.translate(-3.6 + (rr() - 0.5) * 0.15, y + 0.09, z); K.add(ge, vetroLM, false); } }
    // IL SUPERMERCATO: due scaffali a isola pieni di roba, il frigorifero a pozzo, i carrelli
    for (const gx of [-0.9, 1.6]) {
      K.mob('metallo', 14, () => {
      K.add(scatola(0.12, 1.6, 2.4, gx, 0.8, 0), grigioM);   // la schiena dello scaffale
      for (const y of [0.12, 0.5, 0.88, 1.26]) { K.add(scatola(0.7, 0.03, 2.4, gx, y, 0), grigioM); if (y > 0.2) ripiano(K, gx, y, 0, 2.4, 0.7, false); }
      ripiano(K, gx, 1.56, 0, 2.4, 0.7, false);
      K.add(scatola(0.72, 0.1, 2.42, gx, 1.62, 0), verdeM);
      K.col(gx, 0, 0.75, 2.5);
      });
    }
    const pozzoH = K.mob('plastica', 8, () => { K.add(scatola(1.6, 0.8, 0.75, -3.0, 0.4, -3.3), plasticaB); K.col(-3.0, -3.3, 1.6, 0.75); });
    costruisciSecchi(hub, K, null);
    { // i prodotti: scatole e barattoli colorati, istanze (pochi disegni)
      const rp = rng(5390), lista = [];
      for (const gx of [-0.9, 1.6]) for (const y of [0.135, 0.515, 0.895, 1.275]) for (const lato of [-1, 1]) { const t1 = SCAFFALE[(rp() * SCAFFALE.length) | 0], t2 = SCAFFALE[(rp() * SCAFFALE.length) | 0]; fila(lista, gx + lato * 0.2, y, -1.15, 0, 1, 1.1, t1, rp); fila(lista, gx + lato * 0.2, y, 0.0, 0, 1, 1.1, t2, rp); }
      mettiProdotti(lista, hub); hub.prodotti = lista;
      // il vetro del frigorifero, che fa luce fredda
      const fv = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.65), new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: 0x4a9ad8, emissiveIntensity: 0.8, transparent: true, opacity: 0.6 })); fv.rotation.x = -Math.PI / 2; fv.position.set(-3.0, 0.81, -3.3); fv.raycast = () => { }; g.add(fv); pozzoH.extra.push(fv);
      // i carrelli abbandonati
      sciolto(hub, 'carrello', 3.1, 1.3, 6, 0.5); sciolto(hub, 'carrello', -1.9, 2.6, 7, 2.2);   // si spingono
      // l'insegna appesa: SUPERMERCATO
      const ic = telaLibera(512, 128), f = ic.getContext('2d'); f.fillStyle = '#0a120a'; f.fillRect(0, 0, 512, 128); f.fillStyle = '#8aff6a'; f.shadowColor = '#3dff62'; f.shadowBlur = 18; f.font = 'bold 58px "Arial Black", Arial, sans-serif'; f.textAlign = 'center'; f.fillText('SUPERMERCATO', 256, 72); f.shadowBlur = 0; f.font = '22px Inconsolata, Consolas, monospace'; f.fillStyle = '#e8f0d8'; f.fillText('lucidus · tutto quello che serve per non morire', 256, 110);
      const im = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: texLibera(ic), toneMapped: false, side: THREE.DoubleSide })); im.position.set(0.35, 2.75, -1.2); im.raycast = () => { }; g.add(im);
    }
    // l'insegna sul muro della cassa (quella vecchia, SPACCIO, resta fatta ma non appesa: le texture cotte non si spostano)
    { const c = telaLibera(768, 300), f = c.getContext('2d'); f.fillStyle = '#1a4a22'; f.font = '900 120px "Arial Black", Arial, sans-serif'; f.textAlign = 'center'; f.fillText('CASSA', 384, 140); f.font = '900 52px "Arial Black", Arial, sans-serif'; f.fillText("L'UOMO LANTERNA", 384, 230);
      const ins = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.17), new THREE.MeshStandardMaterial({ map: texLibera(c), transparent: true, alphaTest: 0.05, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -3 })); ins.position.set(-MZ + T / 2 + 0.014, 2.48, 0); ins.rotation.y = Math.PI / 2; g.add(ins); }
    const bs = bancoScrittaM; bs.position.set(-2.24, 0.6, 0); bs.rotation.y = Math.PI / 2; g.add(bs);
    // il neon verde sopra l'insegna
    const nv = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 3.2), new THREE.MeshStandardMaterial({ color: 0xd8ffe0, emissive: 0x3aff6a, emissiveIntensity: 2.2 })); nv.position.set(-MZ + T / 2 + 0.05, 3.13, 0); nv.raycast = () => { }; g.add(nv);
    // la scritta sopra l'ascensore
    scriviSu(lato('S', 0, 0), -1, 0, 2.95, 4, null);
  }
  // l'ascensore, sul muro sud: da li' si torna
  const acciaioM = new THREE.MeshStandardMaterial({ color: 0x8a8c90, metalness: 0.85, roughness: 0.35 });
  const anteA = [-1, 1].map(k => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.28, 0.05), acciaioM); a.position.set(k * 0.39, 1.14, MZ - T / 2 - 0.03); g.add(a); return a; });
  { const P = [scatola(0.12, 2.42, 0.1, -0.86, 1.21, MZ - T / 2 - 0.04), scatola(0.12, 2.42, 0.1, 0.86, 1.21, MZ - T / 2 - 0.04), scatola(1.84, 0.14, 0.1, 0, 2.35, MZ - T / 2 - 0.04)]; const m = new THREE.Mesh(mergeGeometries(P.map(q => q.toNonIndexed()), false), acciaioM); g.add(m); ostacoli.push(m); }
  const dispC = tela(128, 48), dispF = dispC.getContext('2d'); dispF.fillStyle = '#100404'; dispF.fillRect(0, 0, 128, 48); dispF.fillStyle = '#ff2a1a'; dispF.font = 'bold 34px monospace'; dispF.textAlign = 'center'; dispF.fillText('∞', 64, 36);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshBasicMaterial({ map: texDi(dispC), toneMapped: false })); disp.position.set(0, 2.55, MZ - T / 2 - 0.1); disp.rotation.y = Math.PI; g.add(disp);
  const emergenza = new THREE.PointLight(0xff2210, 2.2, 6, 1.5); emergenza.position.set(0, 2.7, MZ - 0.6); g.add(emergenza);
  const nAsc = { id: 'ascensore', label: 'l\'ascensore', porta: true, view: view(at(0, 1.6, MZ - 1.6), at(0, 1.3, MZ)) }; nodes.push(nAsc);
  const torna = () => { say('l\'ascensore. si torna indietro'); if (ctx.esciDalGioco) ctx.esciDalGioco('lift'); else ctx.entra && ctx.entra('lift'); };
  anteA.forEach(a => { ostacoli.push(a); interact.push({ mesh: a, label: 'l\'ascensore · torna indietro (finisce la partita)', porta: true, view: null, action: torna }); });
  hub.col.push({ x: 0, z: MZ - 0.2, w: 2, d: 0.3 });

  // L'UOMO LANTERNA: il commesso del supermercato, col grembiule della Lucidus; al posto della testa una lanterna con la fiamma verde
  const commesso = (() => {
    const cg = new THREE.Group(); cg.position.set(-3.2, 0, 0); cg.rotation.y = Math.PI / 2; g.add(cg);
    const camM = new THREE.MeshStandardMaterial({ color: 0xcfcabc, roughness: 0.8 }), panM = new THREE.MeshStandardMaterial({ color: 0x1a2a1e, roughness: 0.8 }), maniC = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.7 });
    const add = (geo, mat, par, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = hi; par.add(m); return m; };
    const anca = new THREE.Group(); anca.position.y = 0.95; cg.add(anca);
    add(GE.bacino, panM, anca).rotation.z = Math.PI / 2;
    const busto = new THREE.Group(); anca.add(busto);
    add(GE.torso, camM, busto, 0.3).scale.set(1.25, 1, 0.72);
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.6), grembiuleM); gr.position.set(0, 0.2, 0.112); busto.add(gr);
    const papM = new THREE.MeshStandardMaterial({ color: 0x1e6a2a, roughness: 0.6 }); const pap = add(new THREE.BoxGeometry(0.12, 0.05, 0.03), papM, busto, 0.56); pap.position.z = 0.09;   // il papillon
    const collo = new THREE.Group(); collo.position.y = 0.6; busto.add(collo); add(GE.collo, maniC, collo, 0.06);
    const testa = new THREE.Group(); testa.position.y = 0.12; collo.add(testa);
    const ottoneM = new THREE.MeshStandardMaterial({ color: 0xb8902a, metalness: 0.9, roughness: 0.35 });
    const vm = new THREE.MeshStandardMaterial({ color: 0xd8ffd8, emissive: 0x3dff62, emissiveIntensity: 1.8, roughness: 0.2 });
    add(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 16), ottoneM, testa, 0.03);
    add(new THREE.ConeGeometry(0.17, 0.13, 16), ottoneM, testa, 0.38);
    add(new THREE.TorusGeometry(0.045, 0.01, 6, 14), ottoneM, testa, 0.49);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, sb = add(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 6), ottoneM, testa, 0.19); sb.position.x = Math.cos(a) * 0.13; sb.position.z = Math.sin(a) * 0.13; }
    { const v = add(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xaaffaa, transparent: true, opacity: 0.22, roughness: 0.05, side: THREE.DoubleSide }), testa, 0.19); v.castShadow = false; }
    const b = add(new THREE.SphereGeometry(0.055, 12, 10), vm, testa, 0.17); b.scale.set(1, 1.7, 1); b.castShadow = false;
    const aM = new THREE.SpriteMaterial({ map: aloneT, color: 0x5aff70, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
    const alone = new THREE.Sprite(aM); alone.scale.setScalar(0.8); alone.position.y = 0.19; testa.add(alone);
    const braccio = s => { const sp = new THREE.Group(); sp.position.set(s * 0.22, 0.5, 0); busto.add(sp); add(GE.omero, camM, sp, -0.17); const gom = new THREE.Group(); gom.position.y = -0.34; sp.add(gom); add(GE.avamb, camM, gom, -0.2); const mano = add(GE.mano, maniC, gom, -0.43); mano.scale.set(0.8, 1.7, 0.5); return { sp, gom }; };
    const br = [braccio(-1), braccio(1)];
    for (const s of [-1, 1]) { const an = new THREE.Group(); an.position.set(s * 0.1, -0.03, 0); anca.add(an); add(GE.coscia, panM, an, -0.22); const gin = new THREE.Group(); gin.position.y = -0.46; an.add(gin); add(GE.stinco, panM, gin, -0.23); add(GE.piede, cinturaM, gin, -0.46).position.z = 0.05; }
    const luce = new THREE.PointLight(0x5aff70, 3.2, 6.5, 1.6); luce.position.set(-2.9, 2.2, 0); g.add(luce);
    const o = { cg, busto, collo, testa, vm, aM, br, luce, fiamma: b, t: 0, saluta: 0, visto: false };
    cg.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'l\'uomo lanterna · il negozio', view: null, action: () => apriNegozio() }); });
    return o;
  })();
  function animaCommesso(dt, d) {
    const c = commesso; c.t += dt;
    c.collo.rotation.z = Math.sin(c.t * 1.1) * 0.15 + (Math.sin(c.t * 17) > 0.96 ? 0.2 : 0);
    c.collo.rotation.x = -0.1 + Math.sin(c.t * 0.7) * 0.05;
    c.busto.rotation.x = 0.18 + Math.sin(c.t * 1.6) * 0.02;
    const fl = Math.random() < 0.02 ? 0.3 : 1; c.vm.emissiveIntensity = 1.8 * fl; c.aM.opacity = 0.8 * fl; c.luce.intensity = 3.2 * fl;
    c.fiamma.scale.set(1 + Math.sin(c.t * 9) * 0.12, 1.7 + Math.sin(c.t * 13) * 0.25, 1);   // la fiamma trema
    if (d < 4.5 && !c.visto) { c.visto = true; c.saluta = 1.6; suono('bzz', 0.8); say('l\'uomo lanterna: «il supermercato è aperto. armi, sacchi, mattoni, torrette» · ' + (matchMedia('(hover: none)').matches ? 'toccalo per comprare' : 'F per comprare')); }
    if (d > 7) c.visto = false;
    c.saluta = Math.max(0, c.saluta - dt);
    // le braccia appoggiate al bancone; ogni tanto saluta con la destra
    c.br[0].sp.rotation.x = -0.72; c.br[0].gom.rotation.x = -0.55; c.br[0].sp.rotation.z = -0.1;
    if (c.saluta > 0) { c.br[1].sp.rotation.x = -2.6; c.br[1].sp.rotation.z = 0.35 + Math.sin(c.t * 12) * 0.3; c.br[1].gom.rotation.x = -0.5; }
    else { c.br[1].sp.rotation.x = -0.72; c.br[1].sp.rotation.z = 0.1; c.br[1].gom.rotation.x = -0.55; }
  }

  // i televisori dell'atrio
  const spotTV = [
    tv(0.62, 1.4, 2.45, -1.8, 0, 3, { appeso: true, cassa: 0 }),
    tv(0.62, -1.0, 2.45, 1.7, 2, 0, { appeso: true, cassa: 2 }),
    tv(0.8, 3.3, 1.25, -2.9, 0, -2.9, { cassa: 1 }),
    hi ? tv(0.5, -2.6, 1.43, -1.25, 2, -1.25, { cassa: 2 }) : null
  ].filter(Boolean);
  { const P = [scatola(0.9, 0.06, 0.8, 3.3, 0.82, -2.9), scatola(0.9, 0.06, 0.8, 3.3, 0.2, -2.9)]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(scatola(0.04, 0.8, 0.04, 3.3 + sx * 0.4, 0.45, -2.9 + sz * 0.35)); const m = new THREE.Mesh(mergeGeometries(P.map(q => q.toNonIndexed()), false), ferroM); g.add(m); ostacoli.push(m); hub.col.push({ x: 3.3, z: -2.9, w: 0.9, d: 0.85 }); }
  spotTV.forEach((o,i)=>{
    o.atrio=true; o.sc.material=o.mat=o.nastro=i%2?neveM:identM;
  });
  // le armi per terra: il fucile sul tavolo, il revolver sul bancone, il piccone; la sacca
  const raccolte = [];
  function raccogli(o) { if (o.via) return; o.via = true; o.gr.visible = false; o.prendi(); }
  const oggetto = (mesh, x, y, z, ry, nome, prendi) => {
    const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; gr.add(mesh); g.add(gr);
    const o = { gr, x, z, nome, prendi, via: false };
    gr.traverse(m => { if (m.isMesh) { m.castShadow = hi; interact.push({ mesh: m, label: nome + ' · prendi', view: null, action: () => raccogli(o) }); } });
    raccolte.push(o); return o;
  };
  const modello = (fn, s = 1) => { const m = fn(); m.traverse(o => { if (o.isMesh) { o.renderOrder = 0; o.frustumCulled = true; delete o.raycast; } }); m.scale.setScalar(s); return m; };
  const prendiArma = nome => () => { const s = A.armi[nome]; Object.assign(s, nelGioco[nome]); A.prendi(nome); A.hud(); if (stato === 'attesa' && nome === 'fucile') avvioT = Math.min(avvioT, 25); };
  {
    const P = [scatola(1.3, 0.05, 0.6, 2.6, 0.78, 2.9)]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(scatola(0.05, 0.76, 0.05, 2.6 + sx * 0.6, 0.38, 2.9 + sz * 0.25));
    const m = new THREE.Mesh(mergeGeometries(P.map(q => q.toNonIndexed()), false), legnoM); m.castShadow = hi; g.add(m); ostacoli.push(m); hub.col.push({ x: 2.6, z: 2.9, w: 1.3, d: 0.6 });
  }
  // niente armi per terra: si comincia con la pistola, il resto lo vende l'uomo lanterna (i modelli si fanno lo stesso: le texture cotte restano al loro posto)
  modello(A.fucile); modello(A.revolver, 1.2); modello(A.piccone); void prendiArma;
  const saccaM = () => { const gr = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 10), new THREE.MeshStandardMaterial({ color: 0x3e4228, roughness: 0.9 })); b.rotation.z = Math.PI / 2; b.position.y = 0.13; b.scale.z = 0.8; gr.add(b); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), k % 2 ? colpiM : cromoM); c.position.set(-0.1 + k * 0.04, 0.27, 0); gr.add(c); } return gr; };
  const sacca = oggetto(saccaM(), 1.4, 0, -3.0, 0.4, 'una sacca di colpi', () => munizioni(2, 'la sacca: colpi per le armi che hai'));

  /* ---------------- IL HUD ---------------- */
  const telefono0 = ctx.touch != null ? ctx.touch : matchMedia('(hover: none)').matches;
  const mmss = x => Math.floor(Math.max(0, x) / 60) + ':' + String(Math.floor(Math.max(0, x) % 60)).padStart(2, '0');
  const hud = document.createElement('div'); hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:13;display:none;font-family:Inconsolata,Consolas,monospace;color:#e8e0cc';
  hud.innerHTML = `
    <style>@media (max-width:620px){.g2-conti{top:calc(env(safe-area-inset-top) + 52px)!important}.g2-titolo{top:calc(env(safe-area-inset-top) + 172px)!important}.g2-titolo [data-k="ondaN"]{font-size:17px!important}.g2-titolo [data-k="ondaW"]{font-size:9px!important;letter-spacing:.25em!important}.g2-conti{font-size:11px!important;max-width:40vw!important}.g2-conti [data-k="rec"]{display:none}.g2-titolo{max-width:70vw!important}.g2-conti [data-k="lamp"]{font-size:17px!important;line-height:1.3!important}.g2-boss{top:calc(env(safe-area-inset-top) + 236px)!important;width:84vw!important}[data-k="annuncio"]{top:46%!important}}</style>
    <div class="g2-titolo" style="position:absolute;top:max(30px,calc(env(safe-area-inset-top) + 30px));left:50%;transform:translateX(-50%);text-align:center;max-width:46vw;text-shadow:0 0 6px #000,0 0 2px #000"><div data-k="ondaN" style="font:600 22px/1.1 Inconsolata,Consolas,monospace;letter-spacing:.2em">LUCIDUS</div><div data-k="ondaW" style="font-size:11px;letter-spacing:.35em;opacity:.65"></div><div data-k="restano" style="font-size:11px;letter-spacing:.15em;opacity:.55;margin-top:4px"></div></div>
    <div class="g2-conti" style="position:absolute;top:max(50px,calc(env(safe-area-inset-top) + 50px));right:max(22px,env(safe-area-inset-right));text-align:right;max-width:24vw;text-shadow:0 0 5px #000;font-size:13px;letter-spacing:.08em"><div data-k="lamp" style="font:700 20px/1.3 Inconsolata,Consolas,monospace;color:#ffd890;white-space:nowrap;margin-bottom:3px"></div><div data-k="batt" style="display:inline-flex;align-items:center;gap:6px;margin:0 0 5px;pointer-events:auto;cursor:pointer;padding:3px 0"><span style="font-size:10px;letter-spacing:.14em;opacity:.7">TORCIA</span><span style="position:relative;width:54px;height:10px;border:1px solid rgba(255,240,210,.6);border-radius:2px;display:inline-block"><span data-k="battB" style="position:absolute;left:1px;top:1px;bottom:1px;width:50px;background:#fff0c8;box-shadow:0 0 6px #ffd890"></span><span style="position:absolute;right:-4px;top:2px;width:3px;height:4px;background:rgba(255,240,210,.6)"></span></span></div><div data-k="ucc" style="opacity:.8"></div><div data-k="rec" style="opacity:.55;font-size:11px"></div><div data-k="tasti" style="display:none"></div></div>
    <div data-k="aiuto" style="position:absolute;left:50%;bottom:max(96px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(-50%);display:none;font-size:13px;letter-spacing:.06em;text-shadow:0 0 4px #000;color:#b8ffc4"></div>
    <div data-k="annuncio" style="position:absolute;top:34%;left:50%;transform:translate(-50%,-50%);text-align:center;opacity:0;transition:opacity .6s;text-shadow:0 0 18px #000"><div data-k="annT" style="font:900 clamp(40px,8vw,92px)/1 'Arial Black',Impact,Inconsolata,sans-serif;letter-spacing:.1em;color:#c4211c"></div><div data-k="annS" style="font-size:14px;letter-spacing:.4em;margin-top:8px;opacity:.85"></div></div>
    <div data-k="costr" style="position:absolute;left:max(14px,env(safe-area-inset-left));bottom:${telefono0 ? 'max(300px,calc(env(safe-area-inset-bottom) + 300px))' : 'max(150px,calc(env(safe-area-inset-bottom) + 150px))'};max-width:30vw;font-size:12px;letter-spacing:.05em;text-shadow:0 0 4px #000;line-height:1.5;color:#e8f0d8"></div>
    <div data-k="punto" style="position:absolute;left:50%;top:58%;transform:translateX(-50%);font-size:14px;color:#ffd890;opacity:0;transition:opacity .4s, top .6s"></div>`;
  hud.id='rk-lucidus';
  hud.insertAdjacentHTML('beforeend',`<style>
    /* come fuori: niente riquadri pieni davanti agli occhi, solo le scritte con l'ombra */
    #rk-lucidus .g2-titolo,#rk-lucidus .g2-conti{box-sizing:border-box;color:#f5efd7;text-shadow:0 0 6px #000,0 1px 2px #000}
    #rk-lucidus .g2-titolo{width:min(320px,40vw);top:calc(30px + env(safe-area-inset-top))!important}
    #rk-lucidus .g2-conti{top:calc(58px + env(safe-area-inset-top))!important}
    #rk-lucidus [data-k=rec]{display:none}
    #rk-lucidus [data-k=ondaN]{font:900 clamp(15px,2vw,21px)/1 Arial,sans-serif!important;letter-spacing:.13em!important}
    #rk-lucidus [data-k=ondaW]{font-size:10px!important;opacity:1!important;letter-spacing:1.5px!important;color:#ffce85;margin-top:5px}
    #rk-lucidus [data-k=restano]{opacity:.94!important;letter-spacing:.04em!important;line-height:1.3}
    #rk-lucidus [data-k=annT]{color:#ffdc94}
    #rk-lucidus [data-k=via]{cursor:pointer;pointer-events:auto;font:700 11px monospace;letter-spacing:1px;padding:8px 14px;margin-top:7px;color:#1b1307;background:#ffcd7a;border:0;touch-action:manipulation}
    #rk-lucidus [data-k=via]:hover{background:#ffefb9}
    #rk-lucidus [data-k=progresso]{display:block;background:#ffcd7a;height:3px;transform-origin:left;margin-top:6px;transition:transform .25s}
    #rk-lucidus [data-k=serie]{display:block;color:#a6f1af;font:bold 12px monospace}
    @media(max-height:500px),(max-width:760px){
      #rk-lucidus [data-k=lamp]{font-size:14px!important}
      #rk-lucidus [data-k=rec],#rk-lucidus [data-k=ondaW]{display:none}
      #rk-lucidus .g2-conti{font-size:10px!important;right:max(8px,env(safe-area-inset-right))!important;max-width:25vw!important}
      #rk-lucidus [data-k=via]{margin-top:4px;padding:8px 10px}
      #rk-lucidus [data-k=costr]{max-width:32vw!important;font-size:10px!important}
    }
    @media(max-width:550px){
      #rk-lucidus .g2-titolo{top:calc(48px + env(safe-area-inset-top))!important;left:45%!important;width:42vw}
      #rk-lucidus .g2-conti{max-width:30vw!important}
      #rk-lucidus [data-k=batt]{flex-wrap:wrap}
      #rk-lucidus [data-k=lamp]{font-size:12px!important}
    }
    </style>`);
  hud.querySelector('.g2-titolo').insertAdjacentHTML('beforeend','<i data-k="progresso"></i><output data-k="serie"></output><button type="button" data-k="via">INIZIA ORA</button>');
  document.body.appendChild(hud);
  const $ = k => hud.querySelector(`[data-k="${k}"]`);
  ['pointerdown', 'touchstart', 'mousedown'].forEach(tp => $('batt').addEventListener(tp, e => e.stopPropagation()));
  $('batt').addEventListener('click', e => { e.stopPropagation(); cambiaTorcia(); });
  const telefono = ctx.touch != null ? ctx.touch : matchMedia('(hover: none)').matches;
  const anticipaOnda = () => {
    if (!attiva_ || ctx.pausa || negAperto || potAperto || A.morto || mappaGrande || stato!=='attesa') return;
    avvioT=Math.min(avvioT,3); aggiornaHud();
  };
  $('via').textContent=telefono?'INIZIA ORA':'[N] INIZIA ORA';
  for(const tp of ['pointerdown','mousedown','touchstart']) $('via').addEventListener(tp,e=>e.stopPropagation());
  $('via').onclick=e=>{e.stopPropagation();anticipaOnda();};
  // la mappa: piccola in alto a sinistra; M (o un tocco) la apre grande
  const mini = document.createElement('canvas'); mini.width = mini.height = telefono ? 220 : 300;
  mini.style.cssText = `position:fixed;left:max(14px,env(safe-area-inset-left));top:max(48px,calc(env(safe-area-inset-top) + 40px));width:${telefono ? 110 : 150}px;height:${telefono ? 110 : 150}px;z-index:14;display:none;border:1px solid rgba(160,255,170,.35);background:rgba(4,10,5,.6);pointer-events:auto;touch-action:manipulation`;
  document.body.appendChild(mini);
  const grande = document.createElement('canvas'); grande.width = grande.height = 900;
  grande.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vmin,720px);height:min(86vmin,720px);z-index:29;display:none;border:1px solid rgba(160,255,170,.4);background:rgba(4,10,5,.88);pointer-events:auto';
  document.body.appendChild(grande);
  let mappaGrande = false;
  const apriMappa = si => { mappaGrande = si && mappaSi; grande.style.display = mappaGrande ? 'block' : 'none'; };
  ['pointerdown', 'mousedown', 'touchstart'].forEach(t => { mini.addEventListener(t, e => { e.stopPropagation(); if (t === 'pointerdown') apriMappa(!mappaGrande); }); grande.addEventListener(t, e => { e.stopPropagation(); if (t === 'pointerdown') apriMappa(false); }); });
  // le stanze viste, i muri come li hai lasciati
  const COLMAPPA = { mercato: 'rgba(80,255,110,.25)', carne: 'rgba(170,30,30,.38)', studio: 'rgba(120,120,110,.28)', clinica: 'rgba(150,190,190,.25)', uffici: 'rgba(160,130,90,.25)', magazzino: 'rgba(110,100,80,.3)', crollo: 'rgba(90,60,50,.32)' };
  function disegnaMappa(cv, R, cam, yaw) {
    const f = cv.getContext('2d'), W = cv.width, s = W / ((2 * R + 1) * C), ox = W / 2 - cam.x * s, oz = W / 2 - cam.z * s;
    f.clearRect(0, 0, W, W);
    const ci = Math.round(cam.x / C), cj = Math.round(cam.z / C);
    for (let a = -R - 1; a <= R + 1; a++) for (let b = -R - 1; b <= R + 1; b++) { const i = ci + a, j = cj + b; if (!visti.has(KC(i, j))) continue; f.fillStyle = i || j ? COLMAPPA[temaDi(i, j)] : 'rgba(80,255,110,.35)'; f.fillRect(ox + (i * C - MZ) * s, oz + (j * C - MZ) * s, C * s + 0.5, C * s + 0.5); }
    basi.forEach(b => { if (b.principale) return; f.fillStyle = b.attiva ? 'rgba(255,150,50,.28)' : 'rgba(255,40,30,.22)'; b.celle.forEach(k => { const i = Math.floor(k / 60000) - 30000, j = k % 60000 - 30000; f.fillRect(ox + (i * C - MZ) * s, oz + (j * C - MZ) * s, C * s + 0.5, C * s + 0.5); }); b.gens.forEach(q => { f.fillStyle = q.rotto ? '#ff3a2a' : (obiettivoB === b && stato === 'ondata' && Math.sin(performance.now() / 120) > 0 ? '#ffffff' : '#ffa040'); f.beginPath(); f.arc(ox + q.x * s, oz + q.z * s, Math.max(3, s * 0.5), 0, 7); f.fill(); }); });
    f.strokeStyle = '#e8e0c8'; f.lineWidth = Math.max(1.5, s * 0.32); f.lineCap = 'butt'; f.beginPath();
    const muro = L => {
      let c0 = -1;
      for (let c = 0; c <= NC; c++) {
        const pieno = c < NC && bloccaLato(L, -MZ + (c + 0.5) * CW, 0);
        if (pieno && c0 < 0) c0 = c;
        if (!pieno && c0 >= 0) { const a0 = -MZ + c0 * CW, a1 = -MZ + c * CW; if (L.s) { f.moveTo(ox + (L.i * C + a0) * s, oz + (L.j * C + MZ) * s); f.lineTo(ox + (L.i * C + a1) * s, oz + (L.j * C + MZ) * s); } else { f.moveTo(ox + (L.i * C + MZ) * s, oz + (L.j * C + a0) * s); f.lineTo(ox + (L.i * C + MZ) * s, oz + (L.j * C + a1) * s); } c0 = -1; }
      }
    };
    for (let a = -R - 1; a <= R + 1; a++) for (let b = -R - 1; b <= R + 1; b++) { const i = ci + a, j = cj + b; if (!visti.has(KC(i, j))) continue; muro(lato('E', i, j)); muro(lato('E', i - 1, j)); muro(lato('S', i, j)); muro(lato('S', i, j - 1)); }
    f.stroke();
    // lo spaccio: la S verde (o una freccia sul bordo, se e' lontano)
    const hx = ox, hz = oz, dentro = hx > 8 && hz > 8 && hx < W - 8 && hz < W - 8;
    f.fillStyle = '#6dff86'; f.font = `900 ${Math.max(12, W * 0.06) | 0}px Inconsolata, Consolas, monospace`; f.textAlign = 'center'; f.textBaseline = 'middle';
    if (dentro) f.fillText('S', hx, hz);
    else { const ang = Math.atan2(hz - W / 2, hx - W / 2), rr = W / 2 - 12; f.save(); f.translate(W / 2 + Math.cos(ang) * rr, W / 2 + Math.sin(ang) * rr); f.rotate(ang); f.beginPath(); f.moveTo(9, 0); f.lineTo(-7, -7); f.lineTo(-7, 7); f.fill(); f.restore(); }
    // il filamento d'oro, nel profondo: un rombo che pulsa (o una freccia d'oro sul bordo)
    if (RQ.attivo) {
      const gx = ox + RQ.i * C * s, gz = oz + RQ.j * C * s, den = gx > 10 && gz > 10 && gx < W - 10 && gz < W - 10, q = Math.max(5, W * 0.022) * (1 + Math.sin(performance.now() / 200) * 0.2);
      f.save(); f.fillStyle = '#ffc850'; f.strokeStyle = 'rgba(0,0,0,.7)'; f.lineWidth = 2; f.shadowColor = '#ffb030'; f.shadowBlur = q * 1.6;
      if (den) { f.translate(gx, gz); f.rotate(Math.PI / 4); f.fillRect(-q, -q, 2 * q, 2 * q); f.strokeRect(-q, -q, 2 * q, 2 * q); }
      else {   // fuori dalla mappa: una freccia d'oro grande sul bordo, che pulsa verso dove sta
        const ang = Math.atan2(gz - W / 2, gx - W / 2), k = Math.max(1, W / 190) * (1 + Math.sin(performance.now() / 160) * 0.15), rr = W / 2 - 16 * k;
        f.translate(W / 2 + Math.cos(ang) * rr, W / 2 + Math.sin(ang) * rr); f.rotate(ang); f.scale(k, k);
        f.beginPath(); f.moveTo(13, 0); f.lineTo(-7, -10); f.lineTo(-2, 0); f.lineTo(-7, 10); f.closePath(); f.fill(); f.stroke();
      }
      f.restore();
    }
    // tu
    f.save(); f.translate(W / 2, W / 2); f.rotate(-yaw); f.fillStyle = '#ffd890'; f.beginPath(); f.moveTo(0, -W * 0.035); f.lineTo(W * 0.022, W * 0.025); f.lineTo(-W * 0.022, W * 0.025); f.fill(); f.restore();
  }

  /* ---------------- LO SPACCIO: si compra con le lampade ---------------- */
  const MERCE = [
    { id: 'colpi', nome: 'Colpi', desc: 'una sacca: colpi per tutte le armi che hai', prezzo: 5, sblocco: 0, ripete: true },
    { id: 'vita', nome: 'Lampadina verde', desc: '+60 vita. non chiedere come', prezzo: 6, sblocco: 0, ripete: true },
    { id: 'piccone', nome: 'Piccone', desc: 'spacca i muri e le lampadine', prezzo: 7, sblocco: 0, arma: true },
    { id: 'revolver', nome: 'Revolver', desc: 'sei colpi pesanti', prezzo: 10, sblocco: 0, arma: true },
    { id: 'mappa', nome: 'La mappa', desc: 'si disegna da sola dove passi. M per aprirla', prezzo: 15, sblocco: 0 },
    { id: 'mazza', nome: 'Mazza', desc: 'sfonda i muri in un colpo', prezzo: 22, sblocco: 0, arma: true },
    { id: 'torcia', nome: 'Torcia grande', desc: 'il fascio lungo e largo', prezzo: 18, sblocco: 0 },
    { id: 'katana', nome: 'Katana', desc: 'taglia gli arti di netto', prezzo: 35, sblocco: 5, arma: true },
    { id: 'carabina', nome: 'Carabina', desc: 'col cannocchiale: trapassa più corpi', prezzo: 45, sblocco: 10, arma: true },
    { id: 'lanciagranate', nome: 'Lanciagranate', desc: 'apre i muri. non tirarle ai piedi', prezzo: 80, sblocco: 20, arma: true },
    { id: 'granate', nome: 'Granate ×4', desc: 'per il lanciagranate', prezzo: 12, sblocco: 20, ripete: true, serve: 'lanciagranate' },
    // LE DIFESE: B sceglie cosa costruire, V lo mette (sul telefono: COSTRUISCI e METTI)
    { id: 'sacchi', nome: 'Sacchi di sabbia ×3', desc: 'barricate basse. chi si arrampica ci passa sopra', prezzo: 6, sblocco: 0, ripete: true, dif: 3 },
    { id: 'mattoni', nome: 'Mattoni ×16', desc: 'rifanno i muri rotti, chiudono le porte: guarda il buco, V', prezzo: 5, sblocco: 0, ripete: true, dif: 16 },
    { id: 'lamiere', nome: 'Lamiere ×12', desc: 'fortificano i muri: guardali e V. ogni blocco regge 4 colpi in più', prezzo: 8, sblocco: 0, ripete: true, dif: 12 },
    { id: 'trappola', nome: 'Trappola a punte', desc: 'chi ci cammina sopra sanguina', prezzo: 9, sblocco: 0, ripete: true, dif: 1 },
    { id: 'torretta', nome: 'Torretta', desc: 'spara da sola, davanti a sé, e sale di grado. V la punta dove guardi, doppio V la riprende', prezzo: 25, sblocco: 0, ripete: true, dif: 1 },
    { id: 'robot', nome: 'Robot', desc: 'ti segue e spara. sale di grado, e se cade lo rialzi. H: seguimi / resta qui', prezzo: 40, sblocco: 6, ripete: true, dif: 1 },
    { id: 'sorvegliante', nome: 'Robot sorvegliante', desc: 'fa la guardia a una base (dove c\'è un generatore, o l\'atrio): spara a chi entra, raccoglie le lampade e te le porta. se la base perde il generatore si spegne', prezzo: 30, sblocco: 3, ripete: true, dif: 1 },
    // I TUOI AIUTANTI (partono subito, ti seguono) e LA CORRENTE (B per sceglierli, V per metterli)
    { id: 'raccoglitore', nome: 'Raccoglitore', desc: 'un robottino coi cingoli: raccoglie le lampade per terra e te le porta. massimo 3', prezzo: 26, sblocco: 2, ripete: true, aiuto: true },
    { id: 'drone', nome: 'Drone', desc: 'ti vola sopra la spalla e spara a chi ti viene addosso. massimo 3', prezzo: 34, sblocco: 4, ripete: true, aiuto: true },
    { id: 'vedetta', nome: 'Vedetta', desc: 'una pedana alta: ci sali (spingici contro, o spazio) e spari dall\'alto. ci arrivano i rampicanti', prezzo: 16, sblocco: 0, ripete: true, dif: 1 },
    { id: 'generatore', nome: 'Generatore', desc: 'fa una base nuova: la stanza dove lo metti (e quelle aperte accanto) prende la corrente, la luce calda, il cavo fino all\'atrio. i nemici lo cercano: difendilo', prezzo: 24, sblocco: 0, ripete: true, dif: 1 },
    { id: 'faro', nome: 'Faro', desc: 'con la corrente illumina la zona: li\' non nasce piu\' nessuno, e chi entra ci vede male', prezzo: 10, sblocco: 0, ripete: true, dif: 1 },
    { id: 'bobina', nome: 'Bobina di Tesla', desc: 'con la corrente fulmina chi le passa vicino, anche due alla volta', prezzo: 28, sblocco: 3, ripete: true, dif: 1 },
    { id: 'lampione', nome: 'Lampioni ×4', desc: 'luci piccole: con la corrente segnano la strada e tengono lontano il buio (il marcio)', prezzo: 8, sblocco: 0, ripete: true, dif: 4 }
  ];
  const comprati = {}, costo = it => carezza(it, comprati[it.id] || 0);   // ogni volta che ricompri una cosa costa di piu'
  const DOTE = { balestra: { colpi: 1 }, lanciafiamme: { colpi: 100 }, occhio: { colpi: 60 },  fucile: { colpi: 2, scorta: 16 }, revolver: { colpi: 6, scorta: 12 }, piccone: {}, pistola: { colpi: 8 }, mitra: { colpi: 30, scorta: 90 }, carabina: { colpi: 5, scorta: 10 }, lanciagranate: { colpi: 6, scorta: 4 }, katana: {}, mazza: {} };
  const VOCI = ['benvenuto al supermercato Lucidus. qui si vende tutto quello che serve per non morire', 'qui le lampade si pagano in lampade', 'ogni due minuti. puntuali come le consegne', 'la luce che porto in testa non è mia. me l\'hanno prestata', 'più scendi, più i muri si ricordano di essere stati vivi', 'compra i sacchi. compra i mattoni. chiudi le porte'];
  const neg = document.createElement('div');
  neg.style.cssText = 'position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:rgba(2,8,3,.74);font-family:Inconsolata,Consolas,monospace;color:#e8f0d8;pointer-events:auto';
  neg.innerHTML = `<div style="width:min(780px,94vw);max-height:88vh;overflow:auto;padding:20px 22px;background:linear-gradient(#0c1a0e,#050b06);border:1px solid rgba(120,255,140,.35);box-shadow:0 0 60px rgba(60,255,100,.15)">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap"><div style="font:900 clamp(22px,5vw,32px) 'Arial Black',Inconsolata,sans-serif;letter-spacing:.12em;color:#8dff9c">SUPERMERCATO LUCIDUS</div><div data-n="lamp" style="font-size:17px;color:#ffd890"></div></div>
    <div data-n="voce" style="margin:6px 0 14px;font-size:13px;opacity:.8;font-style:italic"></div>
    <div data-n="conto" style="margin:0 0 16px"></div>
    <div data-n="lista" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:9px"></div>
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12px;opacity:.85;flex-wrap:wrap"><span>spenti: <b data-n="ucc"></b> · più ne spegni, più roba si sblocca</span><button data-n="esci" style="font:600 13px Inconsolata,Consolas,monospace;color:#e8f0d8;background:rgba(80,255,110,.1);border:1px solid rgba(120,255,140,.5);padding:10px 22px;cursor:pointer;touch-action:manipulation">ESCI (F)</button></div></div>`;
  document.body.appendChild(neg);
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel', 'contextmenu'].forEach(t => neg.addEventListener(t, e => e.stopPropagation()));
  const N$ = k => neg.querySelector(`[data-n="${k}"]`);
  N$('esci').addEventListener('click', () => chiudiNegozio());
  const voce = t => { N$('voce').textContent = 'l\'uomo lanterna: «' + t + '»'; };
  function disegnaNegozio() {
    N$('lamp').textContent = lampadeN + ' lampade'; N$('ucc').textContent = uccisiTot;
    disegnaConto(N$('conto'));
    const L = N$('lista'); L.innerHTML = '';
    MERCE.forEach(it => {
      const chiuso = uccisiTot < it.sblocco, preso = (it.arma && A.armi[it.id] && A.armi[it.id].presa) || (it.id === 'mappa' && mappaSi) || (it.id === 'torcia' && torciaGrande), manca = it.serve && !A.armi[it.serve].presa;
      const b = document.createElement('button'), caro = lampadeN < costo(it);
      b.style.cssText = `text-align:left;font:13px Inconsolata,Consolas,monospace;color:${chiuso ? '#5a6a5c' : '#e8f0d8'};background:${preso ? 'rgba(80,255,110,.12)' : 'rgba(255,255,255,.035)'};border:1px solid ${chiuso ? 'rgba(120,140,120,.2)' : preso ? 'rgba(120,255,140,.55)' : 'rgba(200,230,200,.3)'};padding:10px 12px;cursor:${chiuso || preso ? 'default' : 'pointer'};touch-action:manipulation;display:flex;flex-direction:column;gap:3px`;
      b.innerHTML = `<span style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:14px">${chiuso ? '🔒 ' : ''}${it.nome}${it.dif && inv[it.id] ? ` <span style="color:#8aff6a">(hai ${inv[it.id]})</span>` : ''}</b><span style="color:${chiuso ? '#5a6a5c' : caro && !preso ? '#c46a5a' : '#ffd890'}">${preso ? 'preso' : costo(it) + ' lamp.'}</span></span><span style="opacity:.7;font-size:11.5px">${chiuso ? 'spegnine ancora ' + (it.sblocco - uccisiTot) : manca ? 'serve il lanciagranate' : it.desc}</span>`;
      b.addEventListener('click', () => compra(it));
      L.appendChild(b);
    });
  }
  function compra(it) {
    const preso = (it.arma && A.armi[it.id].presa) || (it.id === 'mappa' && mappaSi) || (it.id === 'torcia' && torciaGrande);
    if (preso) { voce('ce l\'hai già. bzz'); return; }
    if (uccisiTot < it.sblocco) { suono('no'); voce('quello? quando ne avrai spenti ' + it.sblocco); return; }
    if (it.serve && !A.armi[it.serve].presa) { suono('no'); voce('prima il lanciagranate'); return; }
    const quanto = costo(it); if (lampadeN < quanto) { suono('no'); voce('ti mancano ' + (quanto - lampadeN) + ' lampade. vai a spegnerne'); return; }
    lampadeN -= quanto; comprati[it.id] = (comprati[it.id] || 0) + 1; suono('cassa');
    if (it.arma) { const s = A.armi[it.id]; Object.assign(s, DOTE[it.id] || {}); s.presa = false; A.prendi(it.id); voce('ottima scelta. bzz'); }
    else if (it.id === 'colpi') { munizioni(1.5); voce('colpi freschi'); }
    else if (it.id === 'vita') { A.vita = Math.min(100, A.vita + 60); A.hud(); voce('mangiala piano'); }
    else if (it.id === 'mappa') { mappaSi = true; mini.style.display = 'block'; voce('la mappa. si ricorda dove sei passato'); }
    else if (it.id === 'torcia') { torciaGrande = true; torcia.angle = 0.72; torcia.distance = 22; voce('adesso li vedi arrivare'); }
    else if (it.id === 'granate') { const s = A.armi.lanciagranate; s.scorta = Math.min(12, (s.scorta || 0) + 4); A.hud(); voce('quattro. contale'); }
    else if (it.aiuto) { const n = difese.filter(o => o.tipo === it.id).length; if (n >= 3) { lampadeN += quanto; comprati[it.id]--; suono('no'); voce('ne hai già tre. bzz'); disegnaNegozio(); aggiornaHud(); return; } schiera(it.id); voce(it.id === 'drone' ? 'il drone è tuo: ti segue e spara' : 'il raccoglitore: va a prendere le lampade che lasci per terra'); }
    else if (it.dif) { inv[it.id] += it.dif; scelta = it.id; voce(it.id === 'torretta' ? 'la torretta. nel labirinto: ' + (telefono ? 'METTI' : 'V') + ' per piazzarla' : it.id === 'generatore' ? 'il generatore: mettilo vicino a fari, bobine e torrette' :it.id === 'mattoni' ? 'guarda un buco nel muro e premi ' + (telefono ? 'METTI' : 'V') : 'nel labirinto: ' + (telefono ? 'COSTRUISCI e METTI' : 'B per sceglierlo, V per metterlo')); }
    disegnaNegozio(); aggiornaHud();
  }
  function apriNegozio() {
    if (negAperto || !attiva_) return; negAperto = true;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    A.grilletto = false; A.stanza = null; ctx.viaggio.enable(false); apriMappa(false);
    neg.style.display = 'flex'; voce(VOCI[(Math.random() * VOCI.length) | 0]); disegnaNegozio();
    if (window.Tutorial3D) window.Tutorial3D.cosa('negozio-lucidus', telefono, ctx);   // la prima volta: come funziona il negozio
    suono('bzz', 0.9); commesso.saluta = 1.2;
  }
  function chiudiNegozio() {
    if (!negAperto) return; negAperto = false; neg.style.display = 'none';
    ctx.viaggio.enable(true); A.stanza = stanza; A.hud(); aggiornaHud();
  }

  /* ---------------- i potenziamenti: fra un'ondata e l'altra, uno su tre, a caso ---------------- */
  const POT = [
    { id: 'mano', nome: 'Mano pesante', desc: 'i colpi fanno un quinto di danno in più', col: '#ff8a5a' },
    { id: 'testa', nome: 'Occhio fino', desc: 'sulla lampadina i colpi valgono il 40% in più', col: '#fff09a' },
    { id: 'pelle', nome: 'Pelle di cartone', desc: 'prendi il 15% di danno in meno', col: '#c8a070' },
    { id: 'cuore', nome: 'Cuore nuovo', desc: 'la vita torna piena; le lampadine verdi curano di più', col: '#8aff6a' },
    { id: 'magnete', nome: 'Calamita', desc: 'le lampade ti vengono incontro da più lontano', col: '#9ad8ff' },
    { id: 'raccolto', nome: 'Raccolto', desc: 'ogni spento lascia una lampada in più', col: '#ffd04a' },
    { id: 'batteria', nome: 'Pila lunga', desc: 'la torcia consuma la metà', col: '#fff6d8' },
    { id: 'muratore', nome: 'Muratore', desc: '+12 mattoni, +3 sacchi di sabbia', col: '#d0866a' },
    { id: 'officina', nome: 'Officina', desc: 'le difese nuove reggono il 30% in più, ripararle costa meno', col: '#a0b0c0' },
    { id: 'scintilla', nome: 'Scintilla', desc: 'le torrette sparano un quinto più spesso', col: '#6affd0' },
    { id: 'vampiro', nome: 'Sete', desc: 'ogni otto spenti ti tornano 10 di vita', col: '#ff4a6a' },
  ];
  const pot = {}; let potAperto = false, potScelte = [], vampN = 0;
  const potEl = document.createElement('div');
  potEl.style.cssText = 'position:fixed;inset:0;z-index:31;display:none;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:radial-gradient(ellipse at center,rgba(30,18,2,.72),rgba(0,0,0,.88));font-family:Inconsolata,Consolas,monospace;color:#f2ead8;pointer-events:auto;padding:16px;box-sizing:border-box';
  document.body.appendChild(potEl);
  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'wheel', 'contextmenu'].forEach(t => potEl.addEventListener(t, e => e.stopPropagation()));
  function apriPotenziamenti() {
    if (!attiva_ || potAperto) return;
    if (negAperto) chiudiNegozio();
    const pool = POT.filter(p => !(p.id === 'cuore' && A.vita > 92 && pot.cuore)); potScelte = [];
    while (potScelte.length < 3 && pool.length) potScelte.push(pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    potAperto = true; negAperto = true;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    A.grilletto = false; A.stanza = null; ctx.viaggio.enable(false); apriMappa(false);
    potEl.innerHTML = `<div style="font:900 clamp(20px,5vw,30px) 'Arial Black',Inconsolata,sans-serif;letter-spacing:.16em;color:#ffd890;text-shadow:0 0 18px rgba(255,170,60,.5)">SCEGLI UNO</div><div style="font-size:12px;opacity:.7;letter-spacing:.12em">ondata ${onda} superata · uno solo, gli altri si spengono</div><div data-p="carte" style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;max-width:820px"></div>`;
    const carte = potEl.querySelector('[data-p="carte"]');
    potScelte.forEach((p, k) => {
      const b = document.createElement('button'); const liv = pot[p.id] || 0;
      b.style.cssText = `width:min(240px,86vw);min-height:${telefono ? 92 : 150}px;padding:14px 14px;text-align:left;background:linear-gradient(#1c1408,#0a0703);border:1px solid ${p.col}66;box-shadow:0 0 26px ${p.col}22, inset 0 0 22px ${p.col}14;color:#f2ead8;font:13px/1.4 Inconsolata,Consolas,monospace;cursor:pointer;transition:transform .12s,box-shadow .12s`;
      b.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:17px;color:${p.col};letter-spacing:.06em">${p.nome}</b>${telefono ? '' : `<span style="opacity:.45">${k + 1}</span>`}</div><div style="margin-top:8px;opacity:.85">${p.desc}</div>${liv ? `<div style="margin-top:8px;font-size:11px;opacity:.55">ce l'hai già ×${liv}: si somma</div>` : ''}`;
      b.onmouseenter = () => { b.style.transform = 'translateY(-4px)'; b.style.boxShadow = `0 0 40px ${p.col}55, inset 0 0 22px ${p.col}22`; };
      b.onmouseleave = () => { b.style.transform = ''; b.style.boxShadow = `0 0 26px ${p.col}22, inset 0 0 22px ${p.col}14`; };
      b.addEventListener('click', () => prendiPotenziamento(p));
      carte.appendChild(b);
    });
    potEl.style.display = 'flex'; suono('bzz', 0.6);
  }
  function prendiPotenziamento(p) {
    if (!potAperto) return;
    pot[p.id] = (pot[p.id] || 0) + 1;
    if (p.id === 'cuore') { A.vita = 100; A.hud(); }
    if (p.id === 'muratore') { inv.mattoni += 12; inv.sacchi += 3; }
    potAperto = false; negAperto = false; potEl.style.display = 'none';
    ctx.viaggio.enable(true); A.stanza = stanza; A.hud(); aggiornaHud();
    suono('tink', 1); annuncia(p.nome.toUpperCase(), p.desc, 2.6);
  }
  const scuoti = k => { ctx.corpo && ctx.corpo.scuoti && ctx.corpo.scuoti(k); };   // rispetta «il passo muove la visuale» (corpo.js la smorza)
  const ferisci = d => { if (P.invuln > 0) return; A.danneggia(dannoPreso(Math.min(62, d))); };   // un colpo solo non ti spegne mai, nemmeno alla ventesima ondata.   // nello scatto non ti prendono
  const dannoPreso = d => { scuoti(0.22 + Math.min(0.3, d * 0.012)); return Math.max(1, Math.round(d * Math.pow(0.85, pot.pelle || 0))); };
  /* ---------------- il segno sul mirino, i numeri del danno ---------------- */
  const segnoEl = document.createElement('div');
  segnoEl.style.cssText = 'position:fixed;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;z-index:12;pointer-events:none;opacity:0;transition:opacity .18s';
  segnoEl.innerHTML = '<svg viewBox="0 0 26 26" width="26" height="26"><path d="M3 3l6 6M23 3l-6 6M3 23l6-6M23 23l-6-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  document.body.appendChild(segnoEl);
  const numeri = Array.from({ length: telefono ? 6 : 12 }, () => { const s = document.createElement('div'); s.style.cssText = 'position:fixed;left:0;top:0;z-index:12;pointer-events:none;font:700 15px/1 Inconsolata,Consolas,monospace;text-shadow:0 0 4px #000,0 0 2px #000;display:none;white-space:nowrap'; document.body.appendChild(s); return { el: s, t: 0, p: new THREE.Vector3() }; });
  let numK = 0;
  function segnaColpo(morto, testa, pW, danno) {
    segnoEl.style.transition = 'none'; segnoEl.style.color = morto ? '#ff3a2a' : testa ? '#ffe08a' : '#ffffff'; segnoEl.style.opacity = '1'; segnoEl.style.transform = `scale() rotate(deg)`;
    void segnoEl.offsetWidth; segnoEl.style.transition = 'opacity .32s, transform .32s'; segnoEl.style.opacity = '0';
    const q = numeri[numK++ % numeri.length]; q.p.copy(pW); q.p.y += 0.15; q.t = 0.8; q.el.textContent = morto ? '✕ ' + danno : String(danno); q.el.style.color = morto ? '#ff5a3a' : testa ? '#ffe08a' : '#f4ecd8'; q.el.style.fontSize = (testa || morto ? 18 : 14) + 'px'; q.el.style.display = 'block'; q.dx = (Math.random() - 0.5) * 30;
  }
  const PN = new THREE.Vector3();
  function aggiornaNumeri(dt) {
    numeri.forEach(q => { if (q.t <= 0) return; q.t -= dt; if (q.t <= 0 || !attiva_) { q.el.style.display = 'none'; q.t = 0; return; } PN.copy(q.p); PN.y += (0.8 - q.t) * 0.6; PN.project(ctx.camera); if (PN.z > 1) { q.el.style.display = 'none'; return; } q.el.style.display = 'block'; q.el.style.transform = `translate(${((PN.x + 1) / 2 * innerWidth + q.dx) | 0}px,${((1 - PN.y) / 2 * innerHeight) | 0}px) translate(-50%,-50%)`; q.el.style.opacity = Math.min(1, q.t * 3); });
  }
  // il direttore arriva: tre passi che fanno tremare il soffitto, la torcia che manca, poi il muro
  let presagio = 0;
  function passoDirettore(k) { suono('tonfo', 0.6 + k * 0.15); suono('muro', 0.2 + k * 0.1); scuoti(0.25 + k * 0.22); presagio = 0.45; for (let q = 0; q < (telefono ? 2 : 4); q++) E.emetti(V3(camL.x + (r() - 0.5) * 5, H - 0.15, camL.z + (r() - 0.5) * 5), V3(0, -1, 0), telefono ? 6 : 12, 0.8, COLORI.POLVERE, 1.2); if (k === 1) say('il pavimento trema. qualcosa di grosso, dietro i muri'); }

  /* ---------------- i tasti ---------------- */
  let attiva_ = false, torciaOn = true, vicinoCommesso = false, batteria = 100, battVuota = false;
  function cambiaTorcia() { if (!torciaOn && batteria < 3) { suono('no'); say('la pila è scarica: spegnila e aspetta, o raccogli lampade'); return; } torciaOn = !torciaOn; say(torciaOn ? 'la torcia' : 'al buio · la pila si ricarica'); }
  addEventListener('keyup', e => { if (attiva_ && e.code === 'KeyV') premiFine(); });
  addEventListener('keydown', e => {
    if (!attiva_) return;
    if (potAperto) { const k = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (k != null && potScelte[k]) prendiPotenziamento(potScelte[k]); return; }
    if (negAperto) { if (e.code === 'KeyF' || e.code === 'Escape' || e.code === 'KeyE') chiudiNegozio(); return; }
    if (e.code === 'KeyN' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) anticipaOnda();
    if (e.code === 'KeyT') cambiaTorcia();
    if (e.code === 'KeyF' && vicinoCommesso) apriNegozio();
    if (e.code === "KeyE" && !e.repeat) { const c = cassaDavanti(); if (c) apriCassa(c); }
    if (e.code === 'KeyB') cicla();
    if (e.code === 'KeyH' && !e.repeat) comanda();
    if (e.code === 'KeyV' && !e.repeat) premiInizio();
    if (e.code === 'Space') { if (!e.repeat) P.salta(); e.preventDefault(); }
    if (e.code === 'KeyQ' && !e.repeat) P.scatta();
    if (e.code === 'KeyM') { if (mappaSi) apriMappa(!mappaGrande); else say("la mappa si compra dall'uomo lanterna"); }
  });

  /* ---------------- la luce in mano ---------------- */
  const torcia = new THREE.SpotLight(0xfff0d8, 0, 14, 0.5, 0.85, 1.6); torcia.position.set(0.22, -0.18, 0.1); torcia.target.position.set(0.05, -0.1, -4);
  if (hi) { torcia.castShadow = true; torcia.shadow.mapSize.set(1024, 1024); torcia.shadow.bias = -0.0008; torcia.shadow.camera.near = 0.2; torcia.shadow.camera.far = 20; }
  const emi = new THREE.HemisphereLight(0x435f68, 0x33200f, hi ? 1.9 : 2.2); g.add(emi);
  // la polvere nell'aria, intorno a te
  const NPOL = hi ? 420 : 160, polP = new Float32Array(NPOL * 3);
  for (let i = 0; i < NPOL; i++) { polP[i * 3] = (r() - 0.5) * 14; polP[i * 3 + 1] = r() * HC; polP[i * 3 + 2] = (r() - 0.5) * 14; }
  const polG = new THREE.BufferGeometry(); polG.setAttribute('position', new THREE.BufferAttribute(polP, 3));
  const polvere = new THREE.Points(polG, new THREE.PointsMaterial({ size: 0.03, map: aloneT, color: 0xd8c8a8, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); polvere.raycast = () => { }; polvere.frustumCulled = false; g.add(polvere);


  /* ================= LE DIFESE: si comprano dall'uomo lanterna, si mettono nel labirinto =================
     B sceglie cosa costruire (sacchi, mattoni, torretta, trappola, robot, generatore, sorvegliante), V lo mette davanti a te.
     I mattoni non si mettono per terra: rifanno i blocchi rotti del muro che guardi (e chiudono le porte).
     V guardando una torretta (o dei sacchi, una trappola, un robot) senza niente scelto: la riprendi. */
  const inv = { sacchi: 0, mattoni: 0, lamiere: 0, torretta: 0, trappola: 0, robot: 0, sorvegliante: 0, vedetta: 0, generatore: 0, faro: 0, bobina: 0, lampione: 0 };
  const NOMI_D = { sacchi: 'sacchi di sabbia', mattoni: 'mattoni', lamiere: 'lamiere', torretta: 'torretta', trappola: 'trappola a punte', robot: 'robot', sorvegliante: 'robot sorvegliante', vedetta: 'vedetta', generatore: 'generatore', faro: 'faro', bobina: 'bobina di Tesla', lampione: 'lampione', raccoglitore: 'raccoglitore', drone: 'drone' };
  const ORDINE_D = ['sacchi', 'mattoni', 'lamiere', 'torretta', 'trappola', 'robot', 'sorvegliante', 'vedetta', 'generatore', 'faro', 'bobina', 'lampione'];
  const CORRENTE = { faro: 1, bobina: 1, torretta: 1, lampione: 1 }, RAGGIO_G = 10;   // chi vuole la corrente, fin dove arriva un generatore
  const ALTO = { vedetta: 1.0 };   // dove si sale: la vedetta; i sacchi, alti quanto le file
  const CONO = 1.15;   // la torretta spara solo davanti a se': 130 gradi
  const lamiere = [];
  const lamieraM = (() => { const c = telaLibera(128, 128), f = c.getContext('2d'), rl = rng(5411); f.fillStyle = '#5a5e62'; f.fillRect(0, 0, 128, 128); for (let k = 0; k < 400; k++) { f.fillStyle = `rgba(${rl() < 0.5 ? '20,20,22' : '200,200,205'},${rl() * 0.12})`; f.fillRect(rl() * 128, rl() * 128, 1 + rl() * 3, 1); } for (let k = 0; k < 8; k++) { f.fillStyle = `rgba(120,60,20,${0.1 + rl() * 0.2})`; torn(f, rl, rl() * 128, rl() * 128, 6 + rl() * 18, 5 + rl() * 12, 0.6, 12); f.fill(); } f.fillStyle = '#2a2c2e'; for (const [x, y] of [[10, 10], [118, 10], [10, 118], [118, 118], [64, 10], [64, 118]]) { f.beginPath(); f.arc(x, y, 5, 0, 7); f.fill(); f.fillStyle = '#9a9ea2'; f.beginPath(); f.arc(x - 1, y - 1, 2, 0, 7); f.fill(); f.fillStyle = '#2a2c2e'; } return new THREE.MeshStandardMaterial({ map: texLibera(c), metalness: 0.7, roughness: 0.45 }); })();
  const DIMD = { sacchi: [2.0, 0.55, 260], torretta: [0.6, 0.6, 220], trappola: [1.1, 1.1, 0], buca: [1.2, 1.2, 0], robot: [0.6, 0.6, 180], sorvegliante: [0.6, 0.6, 200], vedetta: [1.4, 1.4, 340], generatore: [0.9, 0.6, 260], faro: [0.45, 0.45, 120], bobina: [0.6, 0.6, 200], lampione: [0.25, 0.25, 60], raccoglitore: [0.5, 0.5, 120], drone: [0.4, 0.4, 0] };
  let scelta = null;
  const camL = V3();
  const sacchiDM = new THREE.MeshStandardMaterial({ color: 0x8a7a52, roughness: 0.95 }), puntaM = new THREE.MeshStandardMaterial({ color: 0xb8b8c0, metalness: 0.9, roughness: 0.25 });
  const laserM = new THREE.LineBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const bossoloG = new THREE.CylinderGeometry(0.012, 0.012, 0.05, 6), bossoloM = new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.9, roughness: 0.3 });
  const occhioVM = new THREE.MeshBasicMaterial({ color: 0x8aff6a, toneMapped: false }), bucaM = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const AUTOMI = { robot: () => AU.creaAutoma('compagno'), sorvegliante: () => AU.creaAutoma('guardia'), raccoglitore: () => AU.creaRaccoglitore(), drone: () => AU.creaDrone(), torretta: () => AU.creaTorretta() };
  // i modelli base rispondono agli stessi comandi di quelli belli (automi.js): anima, spara, bocca, porta, prendi
  function autoBase(tipo, m) {
    const u = m.userData, visM = u.visM && u.visM !== occhioVM ? u.visM : null, col0 = visM && visM.color.getHex(); let f = 0, giu = 0;
    return { g: m, testa: u.testa || null, muso: null, spara() { }, prendi() { }, porta(n) { u.carico && u.carico.forEach((q, i) => { q.visible = i < n; }); },
      bocca(out) { return tipo === 'torretta' ? u.bocca.getWorldPosition(out) : m.localToWorld(out.set(tipo === 'drone' ? 0 : 0.3, tipo === 'drone' ? -0.06 : 1.05, tipo === 'drone' ? 0.16 : 0.42)); },
      anima(t, dt, o = {}) {
        if (u.gambe) { const v = o.v || 0; f += dt * v * 4.4; u.gambe.forEach((q, k) => { q.rotation.x = Math.sin(f + k * Math.PI) * 0.5 * Math.min(1, v); }); giu += ((o.spento ? 0.34 : 0) - giu) * Math.min(1, dt * 5); m.rotation.x = giu; if (visM) visM.color.setHex(o.spento ? 0x6a1a10 : col0); if (u.punta) u.punta.visible = !o.spento && Math.sin(t * 6) > 0; }
        if (u.eliche) { u.eliche.forEach((e, i) => { e.rotation.y += dt * (40 + i * 3); }); m.rotation.x = o.mira ? 0.15 : 0; m.rotation.z = Math.sin(t * 1.7) * 0.06; }
      } };
  }
  function modelloD(tipo) {
    const m = new THREE.Group();
    if (AU && AUTOMI[tipo]) {   // i robot e la torretta belli: automi.js
      const a = AUTOMI[tipo](); m.add(a.g); m.userData.auto = a; if (env) rifletti(a.g, env);
      if (tipo === 'torretta') { const cono = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24, -Math.PI / 2 - CONO, CONO * 2), new THREE.MeshBasicMaterial({ color: 0x5aff4a, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); cono.rotation.x = -Math.PI / 2; cono.position.y = 0.02; cono.raycast = () => { }; m.add(cono); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.02, 0.2, 0, 0.02, 6], 3)); const laser = new THREE.Line(lg, laserM.clone()); laser.raycast = () => { }; laser.frustumCulled = false; a.testa.add(laser); m.userData.laser = laser; m.userData.testa = a.testa; }
      if (CORRENTE[tipo]) { const spia = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); spia.position.set(0.08, 0.355, 0.08); m.add(spia); m.userData.spia = spia; }
      m.traverse(o => { if (o.isMesh) o.castShadow = hi && !o.material.transparent; }); return m;
    }
    if (tipo === 'sacchi') { [[5, 0.14, 0], [4, 0.42, 0.2], [3, 0.7, 0.4]].forEach(([n, y, o]) => { for (let k = 0; k < n; k++) { const s2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.24, 3, 8), sacchiDM); s2.rotation.z = Math.PI / 2; s2.scale.set(1, 1, 0.8); s2.position.set(-0.8 + o + k * 0.4, y, 0); m.add(s2); } }); }
    else if (tipo === 'torretta') {
      // il treppiede coi piedi, la cassetta dei colpi, la testa che gira: lo scudo, la canna con la camicia forata, il mirino verde
      for (let k = 0; k < 3; k++) { const ak = k / 3 * Math.PI * 2 + Math.PI / 6, z = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.95, 8), ferroM); z.position.set(Math.cos(ak) * 0.2, 0.44, Math.sin(ak) * 0.2); z.rotation.set(Math.sin(ak) * 0.42, 0, -Math.cos(ak) * 0.42); m.add(z); const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 10), ferroM); pie.position.set(Math.cos(ak) * 0.4, 0.015, Math.sin(ak) * 0.4); m.add(pie); }
      const perno = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 12), ferroM); perno.position.y = 0.9; m.add(perno);
      const scatolaC = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.3), new THREE.MeshStandardMaterial({ color: 0x3e4a2e, roughness: 0.7 })); scatolaC.position.set(0, 0.25, -0.1); m.add(scatolaC);
      const testa = new THREE.Group(); testa.position.y = 1.02; m.add(testa);
      testa.add(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.42), ferroM));
      const scudo = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.03), new THREE.MeshStandardMaterial({ color: 0x4a4e3a, metalness: 0.6, roughness: 0.5 })); scudo.position.set(0, 0.06, 0.24); testa.add(scudo);
      const camicia = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12), ferroM); camicia.rotation.x = Math.PI / 2; camicia.position.set(0, 0.02, 0.48); testa.add(camicia);
      for (let k = 0; k < 5; k++) { const fo = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.006, 4, 12), new THREE.MeshBasicMaterial({ color: 0x050505 })); fo.position.set(0, 0.02, 0.32 + k * 0.07); testa.add(fo); }
      const bocca = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.06, 10), ferroM); bocca.rotation.x = Math.PI / 2; bocca.position.set(0, 0.02, 0.71); testa.add(bocca);
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.12), ferroM); mir.position.set(0.1, 0.14, 0.05); testa.add(mir);
      const oc = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), occhioVM); oc.position.set(0.1, 0.17, 0.12); testa.add(oc);
      const nastro = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 5, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0xb8902a, metalness: 0.9, roughness: 0.35 })); nastro.rotation.set(0, Math.PI / 2, 0); nastro.position.set(-0.13, -0.08, -0.05); testa.add(nastro);
      // il cono che copre, disegnato per terra
      const cono = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24, -Math.PI / 2 - CONO, CONO * 2), new THREE.MeshBasicMaterial({ color: 0x5aff4a, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); cono.rotation.x = -Math.PI / 2; cono.position.y = 0.02; cono.raycast = () => { }; m.add(cono);
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.02, 0.74, 0, 0.02, 6], 3)); const laser = new THREE.Line(lg, laserM); laser.raycast = () => { }; laser.frustumCulled = false; testa.add(laser);   // il laser di mira, sottile
      m.userData.laser = laser;
      m.userData.testa = testa; m.userData.bocca = bocca;
    }
    else if (tipo === 'trappola') { const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 1.1), ferroM); b.position.y = 0.02; m.add(b); for (let k = 0; k < 16; k++) { const pt = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 5), puntaM); pt.position.set(-0.42 + (k % 4) * 0.28, 0.15, -0.42 + Math.floor(k / 4) * 0.28); m.add(pt); } }
    else if (tipo === 'bucaVecchia') { const b = new THREE.Mesh(new THREE.CircleGeometry(0.6, 22), bucaM); b.rotation.x = -Math.PI / 2; b.position.y = 0.012; m.add(b); const bo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 22), macerieM); bo.rotation.x = Math.PI / 2; bo.position.y = 0.02; m.add(bo); }
    else if (tipo === "robot" || tipo === "sorvegliante") {
      const sv = tipo === "sorvegliante", visM = sv ? new THREE.MeshBasicMaterial({ color: 0xffa040, toneMapped: false }) : occhioVM;
      // il robot: il busto arrotondato, la visiera verde, l'antenna, il braccio-cannone, le gambe a pistone
      const rM = new THREE.MeshStandardMaterial({ color: sv ? 0x9a6a2a : 0x8a8e84, metalness: 0.7, roughness: 0.4 }), scuroM = new THREE.MeshStandardMaterial({ color: 0x1e2022, metalness: 0.6, roughness: 0.5 });
      const busto = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.32, 4, 12), rM); busto.scale.z = 0.75; busto.position.y = 1.02; m.add(busto);
      const petto = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.02), occhioVM); petto.position.set(0, 1.08, 0.17); m.add(petto);
      const t2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), rM); t2.scale.set(1, 0.85, 0.95); t2.position.y = 1.5; m.add(t2);
      const vis = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.06), visM); vis.position.set(0, 1.51, 0.12); m.add(vis);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), scuroM); ant.position.set(0.07, 1.7, 0); m.add(ant);
      const punta = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); punta.position.set(0.07, 1.82, 0); m.add(punta);
      m.userData.gambe = [-1, 1].map(k => { const pv = new THREE.Group(); pv.position.set(k * 0.12, 0.72, 0); m.add(pv); const co = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.36, 10), rM); co.position.y = -0.18; pv.add(co); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), scuroM); st.position.y = -0.5; pv.add(st); const pd = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.2), scuroM); pd.position.set(0, -0.69, 0.03); pv.add(pd); return pv; });
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 10), scuroM); ar.rotation.x = Math.PI / 2; ar.position.set(0.3, 1.05, 0.18); m.add(ar);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), rM); sp.position.set(0.27, 1.12, 0); m.add(sp);
      m.userData.punta = punta; m.userData.visM = visM;
      if (sv) { const cesto = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.18, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide })); cesto.position.set(0, 1.2, -0.27); m.add(cesto); m.userData.carico = []; for (let k = 0; k < 6; k++) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), lampM); lp.position.set(Math.cos(k * 1.05) * 0.08, 1.2 + (k > 2 ? 0.06 : 0), -0.27 + Math.sin(k * 1.05) * 0.08); lp.visible = false; m.add(lp); m.userData.carico.push(lp); } const fiamma = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xffa040, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); fiamma.scale.setScalar(0.5); fiamma.position.set(0, 1.51, 0.16); m.add(fiamma); }
    }
    else if (tipo === 'vedetta') {
      // la vedetta: quattro tubi, la pedana di tavole a un metro, la ringhiera su tre lati, la scaletta davanti (sotto il controsoffitto: ci stai in piedi)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), ferroM); tb.position.set(sx * 0.64, 0.75, sz * 0.64); m.add(tb); }
      for (let k = 0; k < 5; k++) { const tv = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.27), legnoM); tv.position.set(0, 0.98, -0.56 + k * 0.28); tv.rotation.y = (k % 2 ? 0.01 : -0.01); m.add(tv); }
      for (const [x, z, w, d] of [[0, -0.66, 1.4, 0.04], [-0.66, 0, 0.04, 1.4], [0.66, 0, 0.04, 1.4]]) { const rg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), ferroM); rg.position.set(x, 1.48, z); m.add(rg); const rb = rg.clone(); rb.position.y = 1.24; m.add(rb); }
      for (const sx of [-1, 1]) { const cr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1.5), ferroM); cr.position.set(sx * 0.64, 0.48, 0); cr.rotation.x = 0.62; m.add(cr); }   // le croci che la tengono ferma
      for (const sx of [-0.22, 0.22]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.1, 0.04), legnoM); st.position.set(sx, 0.53, 0.8); st.rotation.x = -0.2; m.add(st); }
      for (let k = 0; k < 4; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.05), legnoM); pl.position.set(0, 0.2 + k * 0.24, 0.9 - k * 0.05); m.add(pl); }
    }
    else if (tipo === 'generatore') {
      // il generatore: il motore giallo sporco, le alette, lo scarico, il volano che gira, la spia
      const gM = new THREE.MeshStandardMaterial({ color: 0x8a7424, metalness: 0.5, roughness: 0.55 });
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.5), gM); corpo.position.y = 0.36; m.add(corpo);
      for (let k = 0; k < 7; k++) { const al = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.36, 0.52), ferroM); al.position.set(-0.3 + k * 0.05, 0.4, 0); m.add(al); }
      const ser = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0x6a1a14, metalness: 0.4, roughness: 0.5 })); ser.rotation.z = Math.PI / 2; ser.position.set(0.05, 0.75, 0); m.add(ser);
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), ferroM); sc.position.set(0.32, 0.8, -0.18); m.add(sc);
      const volano = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 16), ferroM); volano.position.set(0, 0.38, 0.27); m.add(volano);
      const raggio = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.02), ferroM); volano.add(raggio);
      for (const x of [-0.32, 0.32]) for (const z of [-0.2, 0.2]) { const pd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 0.1), ferroM); pd.position.set(x, 0.055, z); m.add(pd); }
      const spia = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0x5aff4a, toneMapped: false })); spia.position.set(-0.3, 0.64, 0.26); m.add(spia);
      m.userData.volano = volano; m.userData.scarico = new THREE.Vector3(0.32, 1.06, -0.18);
      const calda = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xffa040, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); calda.scale.setScalar(2.2); calda.position.y = 0.9; m.add(calda); m.userData.calda = calda;   // la luce calda della base (finta)
    }
    else if (tipo === 'faro') {
      // il faro da cantiere: il treppiede, l'asta, la testa con la lente; acceso, il fascio
      for (let k = 0; k < 3; k++) { const ak = k / 3 * Math.PI * 2, z = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.7, 6), ferroM); z.position.set(Math.cos(ak) * 0.16, 0.32, Math.sin(ak) * 0.16); z.rotation.set(Math.sin(ak) * 0.5, 0, -Math.cos(ak) * 0.5); m.add(z); }
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 8), ferroM); asta.position.y = 1.2; m.add(asta);
      const testa = new THREE.Group(); testa.position.y = 2.28; testa.rotation.x = 0.32; m.add(testa);
      testa.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.16), new THREE.MeshStandardMaterial({ color: 0xc8b020, metalness: 0.4, roughness: 0.5 })));
      const lenteM = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff0c8, emissiveIntensity: 0, roughness: 0.2 });
      const lente = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), lenteM); lente.position.z = 0.082; testa.add(lente);
      const fascio = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xfff2c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); fascio.scale.setScalar(1.6); fascio.position.z = 0.12; testa.add(fascio);   // il bagliore della lente
      const pozza = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: aloneT, color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pozza.rotation.x = -Math.PI / 2; pozza.position.set(0, 0.025, 3.4); pozza.raycast = () => { }; m.add(pozza);
      m.userData.lenteM = lenteM; m.userData.fascio = fascio; m.userData.pozza = pozza;
    }
    else if (tipo === 'bobina') {
      // la bobina di Tesla: la base, il cilindro avvolto di rame, il toro lucido in cima
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.16, 16), ferroM); base.position.y = 0.08; m.add(base);
      const rame = new THREE.MeshStandardMaterial({ color: 0xb8662a, metalness: 0.9, roughness: 0.3 });
      const nucleo = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.1, 12), rame); nucleo.position.y = 0.72; m.add(nucleo);
      for (let k = 0; k < 14; k++) { const sp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 5, 14), rame); sp.rotation.x = Math.PI / 2; sp.position.y = 0.24 + k * 0.07; m.add(sp); }
      const toro = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 10, 22), new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 1, roughness: 0.15, emissive: 0x2a6aff, emissiveIntensity: 0 })); toro.rotation.x = Math.PI / 2; toro.position.y = 1.36; m.add(toro);
      m.userData.toro = toro;
    }
    else if (tipo === 'lampione') {
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.6, 6), ferroM); asta.position.y = 0.8; m.add(asta);
      const pi = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 10), ferroM); pi.position.y = 0.025; m.add(pi);
      const lenteM = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffd890, emissiveIntensity: 0, roughness: 0.15, transparent: true, opacity: 0.9 });
      const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), lenteM); bulbo.scale.y = 1.2; bulbo.position.y = 1.68; m.add(bulbo);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.08, 12, 1, true), ferroM); cap.position.y = 1.78; m.add(cap);
      const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xffd890, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); alone.scale.setScalar(1.1); alone.position.y = 1.68; m.add(alone);
      m.userData.lenteM = lenteM; m.userData.alone = alone;
    }
    else if (tipo === 'raccoglitore') {
      // il raccoglitore: basso, coi cingoli, la pala davanti, il cesto dietro dove si vedono le lampade che porta
      const rM = new THREE.MeshStandardMaterial({ color: 0xc87a1a, metalness: 0.5, roughness: 0.5 });
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.42), rM); corpo.position.y = 0.2; m.add(corpo);
      for (const sx of [-1, 1]) { const cg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.36, 3, 10), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 })); cg.rotation.x = Math.PI / 2; cg.position.set(sx * 0.22, 0.08, 0); m.add(cg); }
      const pala = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.04), ferroM); pala.position.set(0, 0.08, 0.27); pala.rotation.x = -0.5; m.add(pala);
      const cesto = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.14, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0x3a3a3a, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide })); cesto.position.set(0, 0.37, -0.08); m.add(cesto);
      const carico = []; for (let k = 0; k < 6; k++) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), lampM); lp.position.set(Math.cos(k * 1.05) * 0.07, 0.36 + (k > 2 ? 0.05 : 0), -0.08 + Math.sin(k * 1.05) * 0.07); lp.visible = false; m.add(lp); carico.push(lp); }
      const occhio = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), occhioVM); occhio.position.set(0, 0.25, 0.215); m.add(occhio);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 4), ferroM); ant.position.set(0.14, 0.45, -0.15); m.add(ant);
      m.userData.carico = carico;
    }
    else if (tipo === 'drone') {
      // il drone: il guscio, quattro bracci con le eliche, la canna sotto, la luce
      const dM = new THREE.MeshStandardMaterial({ color: 0x2a2e32, metalness: 0.7, roughness: 0.35 });
      const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), dM); corpo.scale.set(1.2, 0.55, 1.2); m.add(corpo);
      const eliche = [];
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4, br = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.03), dM); br.position.set(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15); br.rotation.y = -a; m.add(br); const el = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.025), new THREE.MeshBasicMaterial({ color: 0x9aa0a4, transparent: true, opacity: 0.55 })); el.position.set(Math.cos(a) * 0.27, 0.03, Math.sin(a) * 0.27); m.add(el); eliche.push(el); }
      const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), ferroM); canna.rotation.x = Math.PI / 2; canna.position.set(0, -0.06, 0.08); m.add(canna);
      const luce = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), occhioVM); luce.position.set(0, -0.02, 0.13); m.add(luce);
      m.userData.eliche = eliche;
    }
    // la spia della corrente: verde accesa, rossa spenta
    if (CORRENTE[tipo]) { const spia = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); spia.position.set(0.12, tipo === 'faro' ? 2.05 : tipo === 'bobina' ? 0.2 : tipo === 'lampione' ? 0.9 : 0.95, 0.12); m.add(spia); m.userData.spia = spia; }
    m.traverse(o => { if (o.isMesh) o.castShadow = hi; }); if (AUTOMI[tipo]) m.userData.auto = autoBase(tipo, m);
    return m;
  }
  const davanti = d => { const y = ctx.viaggio.st.yaw; return { x: camL.x - Math.sin(y) * d, z: camL.z - Math.cos(y) * d, yaw: y }; };
  const posD = tipo => { const p = davanti(tipo === 'sacchi' || tipo === 'vedetta' ? 1.8 : tipo === 'lampione' ? 1.1 : 1.4); p.x = Math.round(p.x * 4) / 4; p.z = Math.round(p.z * 4) / 4; return p; };
  const dimD = (tipo, p) => { const [w0, d0] = DIMD[tipo], giro = Math.abs(Math.sin(p.yaw)) > 0.707; return tipo === 'sacchi' && giro ? [d0, w0] : [w0, d0]; };
  const ciSta = (tipo, p) => { const [w, d] = dimD(tipo, p); if (solido(p.x, p.z, 0.3) || difese.some(o => !o.segue && Math.abs(o.x - p.x) < (o.w + w) / 2 && Math.abs(o.z - p.z) < (o.d + d) / 2)) return false; if (tipo === 'sorvegliante' && !baseDi(p.x, p.z)) return false; return true; };
  function difesaVicina(x, z, R) { let best = null, bd = 1e9; for (const o of difese) { if (!o.blocca) continue; const dx = Math.abs(x - o.x) - o.w / 2, dz = Math.abs(z - o.z) - o.d / 2; if (dx < R && dz < R) { const d = Math.max(dx, dz); if (d < bd) { bd = d; best = o; } } } return best; }
  const prossimaScelta = () => ORDINE_D.find(k => inv[k] > 0) || null;
  function cicla() {
    const disp = ORDINE_D.filter(k => inv[k] > 0);
    if (!disp.length) { scelta = null; say('non hai niente da costruire: compra dall\'uomo lanterna, al supermercato'); suono('no'); aggiornaHud(); return; }
    const i = scelta ? disp.indexOf(scelta) : -1; scelta = i + 1 < disp.length ? disp[i + 1] : null;
    say(scelta ? 'costruisci: ' + NOMI_D[scelta] + ' (' + inv[scelta] + ')' : 'niente in mano da costruire'); aggiornaHud();
  }
  function guardata() { const p = davanti(1.3); let best = null, bd = 1.6; for (const o of difese) { if (o.tipo === 'buca' || (o.segue && !(o.ko > 0))) continue; const d = Math.hypot(o.x - p.x, o.z - p.z) - (o.ko > 0 ? 0.6 : 0); if (d < bd) { bd = d; best = o; } } return best; }
  let ultimoV = 0, ultimoO = null;
  function usa() {
    if (scelta) { metti(); return; }
    const o = guardata(); if (!o) { say('B per scegliere cosa costruire · guarda una torretta per puntarla'); return; }
    const ora = performance.now();
    if (o.tipo === 'torretta' && !(ultimoO === o && ora - ultimoV < 500)) { o.dir = ctx.viaggio.st.yaw + Math.PI; o.gr.rotation.y = o.dir; ultimoO = o; ultimoV = ora; suono('tonfo', 0.3); say('la torretta guarda dove guardi tu · ' + (telefono ? 'METTI' : 'V') + ' due volte di fila: la riprendi'); return; }
    ultimoO = null; riprendi();
  }
  function metti() {
    if (scelta === 'mattoni') return ripara();
    if (scelta === 'lamiere') return fortifica();
    if (!inv[scelta]) { say('finiti: ne vende l\'uomo lanterna'); suono('no'); scelta = prossimaScelta(); aggiornaHud(); return false; }
    const tipo = scelta, p = posD(tipo), giro = Math.abs(Math.sin(p.yaw)) > 0.707;
    // i sacchi sopra altri sacchi: si impilano, fino a tre file (un muro: non lo scavalca nessuno)
    if (tipo === 'sacchi') { const pd = davanti(1.8), base = difese.find(o => o.tipo === 'sacchi' && Math.hypot(o.x - pd.x, o.z - pd.z) < 1.0); if (base) { if (base.livelli >= 3) { say('tre file: è già un muro'); suono('no'); return false; } impila(base); return true; } }
    const [w0, d0, hp] = DIMD[tipo], w = tipo === 'sacchi' && giro ? d0 : w0, d = tipo === 'sacchi' && giro ? w0 : d0;
    if (!ciSta(tipo, p) && !(tipo === 'sorvegliante' && !baseDi(p.x, p.z))) { suono('no'); say('qui non ci sta (il fantasma è rosso)'); return false; }
    const bS = tipo === "sorvegliante" ? (ricalcolaBasi(), baseDi(p.x, p.z)) : null;
    if (tipo === "sorvegliante") { if (!bS) { suono("no"); say("il sorvegliante fa la guardia a una base: mettilo nell'atrio o dove c'è un generatore"); return false; } if (difese.filter(q => q.tipo === "sorvegliante" && q.baseKey === bS.key).length >= 2) { suono("no"); say("due sorveglianti per base bastano"); return false; } }
    inv[tipo]--;
    const gr = modelloD(tipo); gr.position.set(p.x, 0, p.z); if (tipo === 'sacchi' && giro) gr.rotation.y = Math.PI / 2; g.add(gr);
    const o = { tipo, gr, x: p.x, z: p.z, w, d, hp, max: hp, cd: 0, usi: 0, t: 0, mT: 0, bers: null, blocca: tipo === 'sacchi' || tipo === 'torretta' || tipo === 'vedetta' || tipo === 'generatore' || tipo === 'bobina', livelli: 1, dir: p.yaw + Math.PI };
    if (pot.officina) { o.hp = o.max = Math.round(hp * (1 + 0.3 * pot.officina)); }
    if (bS) { o.baseKey = bS.key; o.carico = 0; }
    o.monta = 0.001; gr.scale.setScalar(0.01);   // il montaggio: viene su con un rimbalzo
    if (tipo === 'torretta' || tipo === 'faro') gr.rotation.y = o.dir;   // guarda dove guardavi tu
    if (tipo === 'vedetta') gr.rotation.y = Math.round((p.yaw + Math.PI) / (Math.PI / 2)) * Math.PI / 2;   // la scaletta verso di te
    gr.traverse(q => { if (q.isMesh) { q.userData.difesa = o; if (o.blocca) { ostacoli.push(q); coperture.push(q); } } });
    difese.push(o); sporco(p.x - 1.5, p.z - 1.5, p.x + 1.5, p.z + 1.5); versD++;
    suono('tonfo', 0.7);
    if (tipo === 'robot' && window.Tutorial3D) window.Tutorial3D.cosa('robot-lucidus', telefono, ctx);   // la prima volta: gli ordini, come si rialza, i gradi
    say({ robot: 'il robot si accende: ti segue e spara', vedetta: 'la vedetta: spingici contro (o spazio) e ci sali. da lassù non ti prendono, tranne i rampicanti', generatore: 'il generatore parte. fari, bobine e torrette entro dieci metri prendono la corrente', faro: alimentato(o) ? 'il faro è acceso: lì non nasce più nessuno' : 'il faro è spento: serve un generatore vicino', bobina: 'la bobina: con la corrente fulmina chi le passa vicino', lampione: 'un lampione: con la corrente fa luce' }[tipo] || '');
    if (!inv[tipo]) scelta = prossimaScelta();
    aggiornaHud(); return true;
  }
  function impila(base) {
    inv.sacchi--; base.livelli++;
    const su = modelloD('sacchi'); su.position.y = 0.92 * (base.livelli - 1); su.rotation.y = 0; base.gr.add(su);
    su.traverse(q => { if (q.isMesh) { q.userData.difesa = base; ostacoli.push(q); coperture.push(q); } });
    base.hp += 260; base.max += 260;
    suono('tonfo', 0.7); say(base.livelli >= 3 ? 'tre file di sacchi: è un muro. lo sfonda solo il bruto' : 'due file: scavalcarli è più lento');
    if (!inv.sacchi) scelta = prossimaScelta(); aggiornaHud();
  }
  // il muro che guardi: quale lato, a che punto, a che altezza
  function muroGuardato() {
    const yaw = ctx.viaggio.st.yaw, pitch = ctx.viaggio.st.pitch, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    for (let st = 0.4; st <= 2.8; st += 0.2) {
      const qx = camL.x + fx * st, qz = camL.z + fz * st, i = Math.round(qx / C), j = Math.round(qz / C), lx = qx - i * C, lz = qz - j * C, W2 = T / 2 + 0.2;
      let c2 = null, a = 0;
      if (lx > MZ - W2) { c2 = lato('E', i, j); a = lz; } else if (lx < -MZ + W2) { c2 = lato('E', i - 1, j); a = lz; }
      else if (lz > MZ - W2) { c2 = lato('S', i, j); a = lx; } else if (lz < -MZ + W2) { c2 = lato('S', i, j - 1); a = lx; }
      if (c2 && !c2.fisso && c2.mesh && Math.abs(a) < MZ - 0.25) return { L: c2, a, yy: Math.max(0.2, Math.min(H - 0.2, camL.y + Math.tan(pitch) * st)) };
    }
    return null;
  }
  // le lamiere: inchiodate sui blocchi del muro che guardi. Ogni blocco regge quattro colpi in piu'
  function fortifica() {
    if (inv.lamiere <= 0) { say('niente lamiere: le vende l\'uomo lanterna'); suono('no'); return false; }
    const mg = muroGuardato(); if (!mg) { say('guarda un muro, da vicino'); return false; }
    const { L, a, yy } = mg; L.forte = L.forte || new Uint8Array(NC * NR); L.lamiere = L.lamiere || [];
    const cand = [];
    for (let id = 0; id < NC * NR; id++) { if (L.vuoto[id] || L.forte[id]) continue; const c = id % NC, q = (id / NC) | 0, dd = Math.hypot(-MZ + (c + 0.5) * CW - a, ((q + 0.5) * RH - yy) * 0.8); if (dd < 1.2) cand.push({ id, dd }); }
    if (!cand.length) { say('qui è già tutto fortificato (o non c\'è muro)'); return false; }
    cand.sort((u, v) => u.dd - v.dd);
    const ids = cand.slice(0, Math.min(6, inv.lamiere)).map(c => c.id);
    const n0 = L.s ? V3(0, 0, 1) : V3(1, 0, 0), piano = L.s ? L.j * C + MZ : L.i * C + MZ, verso = Math.sign((L.s ? camL.z : camL.x) - piano) || 1;
    const geo = L.s ? new THREE.BoxGeometry(CW * 0.97, RH * 0.97, 0.03) : new THREE.BoxGeometry(0.03, RH * 0.97, CW * 0.97);
    const m = new THREE.InstancedMesh(geo, lamieraM, ids.length);
    ids.forEach((id, k) => { L.forte[id] = 4; centro(L, id, tmp2).addScaledVector(n0, verso * (T / 2 + 0.017)); Mx.makeTranslation(tmp2.x, tmp2.y, tmp2.z); m.setMatrixAt(k, Mx); });
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.castShadow = hi; m.raycast = () => { }; g.add(m);
    L.lamiere.push({ m, ids }); lamiere.push(m);
    inv.lamiere -= ids.length;
    E.emetti(tmp2, V3(0, 0.3, 0), 10, 1.5, COLORI.SCINTILLA, 1.2); suono('tink', 0.9); setTimeout(() => suono('tink', 0.7), 120); setTimeout(() => suono('tink', 0.6), 260);
    say(ids.length + ' lamiere inchiodate: quei blocchi reggono quattro colpi in più' + (inv.lamiere ? ' · ne restano ' + inv.lamiere : ''));
    if (!inv.lamiere) scelta = prossimaScelta(); aggiornaHud(); return true;
  }
  function togliD(o, rotta) {
    togli(difese, o); g.remove(o.gr); o.gr.traverse(q => { togli(ostacoli, q); togli(coperture, q); }); versD++;
    if (sopra === o) { scendi(); if (rotta) say('giù! te l\'hanno buttata giù'); }
    sporco(o.x - 1.5, o.z - 1.5, o.x + 1.5, o.z + 1.5);
    if (rotta) { E.emetti(V3(o.x, 0.6, o.z), V3(0, 1, 0), 30, 3, o.tipo === 'sacchi' ? COLORI.POLVERE : COLORI.SCINTILLA, 1.3); suono('muro', 0.6); say({ sacchi: 'hanno sfondato i sacchi', torretta: 'una torretta è andata', robot: 'un robot è andato' }[o.tipo] || ''); }
  }
  /* LA RIPARAZIONE: guardando una difesa ferita (o un generatore rotto), tieni premuto V (METTI).
     Il colpo secco fa quello di sempre (punta la torretta, riprende). Costa una lampada ogni terzo di vita. */
  let premi = null;
  function premiInizio() {
    if (!scelta) { const o = guardata(); if (o && o.max > 0 && (o.hp < o.max - 0.5 || o.rotto)) { premi = { o, t: performance.now(), rip: false, spesa: 0, suonoT: 0 }; return; } }
    usa();
  }
  function premiFine() { if (!premi) return; if (!premi.rip) usa(); else if (premi.o.hp < premi.o.max) say('riparazione interrotta'); premi = null; }
  function aggiornaRiparazione(dt) {
    if (!premi) return;
    const o = premi.o;
    if (!difese.includes(o)) { premi = null; return; }
    if (performance.now() - premi.t < 280) return;
    if (!premi.rip) { premi.rip = true; say('ripari: ' + NOMI_D[o.tipo]); }
    if (o.hp >= o.max) return;
    const passo2 = o.max * 0.42 * dt; premi.spesa += passo2 / o.max;
    const soglia = 0.33 * (1 + 0.5 * (pot.officina || 0)); if (premi.spesa > soglia) { if (lampadeN <= 0) { say('servono lampade per riparare'); suono('no'); premi = null; return; } premi.spesa -= soglia; lampadeN--; guadagno('-1 lampada · riparazione'); aggiornaHud(); }
    o.hp = Math.min(o.max, o.hp + passo2);
    premi.suonoT -= dt; if (premi.suonoT <= 0) { premi.suonoT = 0.16; suono('tink', 0.5); E.emetti(V3(o.x + (r() - 0.5) * 0.4, 0.5 + r() * 0.7, o.z + (r() - 0.5) * 0.4), V3(0, 0.8, 0), 6, 1.6, COLORI.SCINTILLA, 1.4); }
    if (o.hp >= o.max) { o.hp = o.max; if (o.ko > 0) rialza(o); else if (o.rotto) riparaGeneratore(o); else say(NOMI_D[o.tipo] + ': come nuovo'); suono('cassa', 0.4); }
  }
  // la vita della difesa che guardi
  const vitaD = document.createElement('div');
  vitaD.style.cssText = 'position:fixed;left:50%;top:calc(50% + 46px);transform:translateX(-50%);z-index:12;display:none;font:600 12px Inconsolata,Consolas,monospace;color:#e8ffe0;text-align:center;pointer-events:none;text-shadow:0 1px 3px #000';
  vitaD.innerHTML = '<div data-v="n"></div><div style="width:120px;height:5px;margin:4px auto 2px;background:rgba(0,0,0,.55);border:1px solid rgba(160,255,140,.4)"><div data-v="b" style="height:100%;width:50%;background:#8aff6a"></div></div><div data-v="h" style="opacity:.7;font-size:11px"></div>';
  document.body.appendChild(vitaD);
  let vitaT = 0;
  function aggiornaVitaD(dt) {
    vitaT -= dt; if (vitaT > 0) return; vitaT = 0.1;
    const o = !scelta && !negAperto ? guardata() : null;
    if (!o || !(o.max > 0)) { vitaD.style.display = 'none'; return; }
    const k = Math.max(0, o.hp / o.max);
    vitaD.style.display = 'block';
    vitaD.querySelector('[data-v="n"]').textContent = NOMI_D[o.tipo] + (o.ko > 0 ? ' · A TERRA, ' + Math.ceil(o.ko) + ' s' : o.rotto ? ' · ROTTO' : o.spentoT > 0 ? ' · SPENTO' : o.grado ? ' · GRADO ' + (o.grado + 1) : '') + (o.tipo === 'sorvegliante' && o.carico ? ' · ' + o.carico + ' lampade' : '');
    const b = vitaD.querySelector('[data-v="b"]'); b.style.width = (k * 100).toFixed(0) + '%'; b.style.background = o.rotto ? '#ff3a2a' : k > 0.6 ? '#8aff6a' : k > 0.3 ? '#ffd040' : '#ff5a3a';
    vitaD.querySelector('[data-v="h"]').textContent = k < 0.999 ? (premi && premi.rip ? 'riparo…' : 'tieni premuto ' + (telefono ? 'METTI' : 'V') + (o.ko > 0 ? ' per rialzarlo' : ' per riparare')) : '';
  }
  /* I ROBOT, LA CARRIERA. Quando la vita finisce un robot cade a terra: hai quarantacinque secondi per
     rialzarlo (tieni premuto V, costa come una riparazione). Ogni nemico che spegne conta: a quindici e a
     quarantacinque sale di grado (un cerchio azzurro, poi due d'oro, sulle braccia): spara piu' forte e piu' spesso. */
  let ordine = 'segui', sabotDetto = false, cadutoDetto = false;
  /* la riga delle cose che contano (say tace in tutto il sito): sotto il mirino, qualche secondo. Un robot a terra ci resta finche' non lo rialzi */
  const notaEl = document.createElement('div'); notaEl.setAttribute('role', 'status'); notaEl.style.cssText = 'position:fixed;left:50%;bottom:max(20vh,96px);transform:translateX(-50%);z-index:12;max-width:min(560px,56vw);box-sizing:border-box;padding:7px 14px;font:600 14px/1.35 Inconsolata,Consolas,monospace;color:#f2ffe6;text-align:center;background:rgba(6,14,9,.78);border-left:3px solid #ffb347;pointer-events:none;opacity:0;transition:opacity .25s'; document.body.appendChild(notaEl);
  let notaT = 0, notaS = ''; const nota = (s, q = 4.5) => { say(s); notaS = s; notaT = q; };
  function aggiornaNota(dt) {
    notaT = Math.max(0, notaT - dt); let s = notaT > 0 ? notaS : ''; if (!s) { let giu = null; for (const o of difese) if (o.ko > 0 && (!giu || o.ko < giu.ko)) giu = o; if (giu) { const d = Math.hypot(giu.x - camL.x, giu.z - camL.z); s = NOMI_R[giu.tipo] + ' è a terra · ' + Math.ceil(giu.ko) + ' s · ' + (d < 2.6 ? 'guardalo e tieni premuto ' + (telefono ? 'METTI' : 'V') : 'è a ' + Math.round(d) + ' metri'); } }
    const su = s && !negAperto && !potAperto && !A.morto; if (su && notaEl.textContent !== s) notaEl.textContent = s; const o = su ? '1' : '0'; if (notaEl.style.opacity !== o) notaEl.style.opacity = o;
  }
  const macchine = () => difese.filter(o => !o.rotto && (o.tipo === 'torretta' || o.tipo === 'robot' || o.tipo === 'sorvegliante' || o.tipo === 'bobina'));
  const NOMI_R = { robot: 'il robot', sorvegliante: 'il sorvegliante', raccoglitore: 'il raccoglitore' };
  function atterra(o) {
    o.ko = 45; o.rotto = true; o.hp = 0; o.bers = null; if (o.mira) { o.mira.presa = null; o.mira = null; } o.blocca = false;
    if (!o.allarme) { const S = o.allarme = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xff3a2a, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })); S.scale.setScalar(0.7); S.position.y = 1.25; S.raycast = () => { }; o.gr.add(S); }
    o.allarme.visible = true; E.emetti(V3(o.x, 0.9, o.z), V3(0, 1, 0), 30, 2.6, COLORI.SCINTILLA, 1.3); suono('tonfo', 1); suono('zap', 0.7);
    if (!cadutoDetto) nota(NOMI_R[o.tipo] + ' è a terra: guardalo da vicino e tieni premuto ' + (telefono ? 'METTI' : 'V') + ' per rialzarlo. hai 45 secondi', 5); cadutoDetto = true;
  }
  function rialza(o) { o.ko = 0; o.rotto = false; o.hp = Math.max(o.hp, o.max * 0.5); o.spentoT = 0; if (o.allarme) o.allarme.visible = false; suono('bzz', 1); nota(NOMI_R[o.tipo] + ' si rialza', 2.5); E.emetti(V3(o.x, 1, o.z), V3(0, 0.6, 0), 16, 1.8, COLORI.SCINTILLA, 1.2); }
  const gradoG = new THREE.TorusGeometry(0.086, 0.011, 8, 26).rotateX(Math.PI / 2), gradoM = GRADI.map(G => new THREE.MeshBasicMaterial({ color: G.col, toneMapped: false }));
  function promuovi(o) {
    const n = GRADI.reduce((a, G, i) => ((o.spenti || 0) >= G.da ? i : a), 0); if (n === (o.grado || 0)) return;
    const k = GRADI[n].vita / GRADI[o.grado || 0].vita; o.grado = n; o.max *= k; o.hp = o.max;
    const a = o.gr.userData.auto; (o.galloni || []).forEach(m => m.parent.remove(m)); o.galloni = [];
    const posti = a.braccia ? a.braccia.map(b => [b.sp, 1]) : [[a.testa || (a.muso ? a.muso.parent : a.g), a.testa ? 1.15 : 1.5]];
    for (const [su, q] of posti) for (let i = 0; i < n; i++) { const m = new THREE.Mesh(gradoG, gradoM[n]); m.scale.setScalar(q); m.position.y = a.braccia ? -0.12 - i * 0.045 : a.testa ? -0.135 - i * 0.03 : !AU && a.g.userData.gambe ? 1.36 + i * 0.04 : 0.02 + i * 0.03; m.raycast = () => { }; su.add(m); o.galloni.push(m); }
    if (a.muso) a.muso.u.colore.value.setHex(GRADI[n].col);
    suono('cassa', 0.7); setTimeout(() => suono('tink', 0.8), 160); E.emetti(V3(o.x, 1.5, o.z), V3(0, 1, 0), 26, 2, COLORI.SCINTILLA, 1.4); guadagno(NOMI_D[o.tipo].toUpperCase() + ' · GRADO ' + (n + 1));
    say((NOMI_R[o.tipo] || (o.tipo === 'drone' ? 'il drone' : 'la torretta')) + ' sale di grado: ' + (n > 1 ? 'il massimo' : 'spara più forte e più spesso'));
  }
  const grado = o => GRADI[o.grado || 0], fermaD = o => o.ko > 0 || o.spentoT > 0 || o.disturbato;
  function comanda() {
    const R = difese.filter(o => o.tipo === 'robot' && !o.rotto); if (!R.length) { nota('nessun robot da comandare: li vende l\'uomo lanterna', 3); suono('no'); return; }
    ordine = ordine === 'segui' ? 'resta' : 'segui'; R.forEach((o, i) => { o.posto = ordine === 'resta' ? [camL.x + Math.cos(i * 2.4) * (R.length > 1 ? 0.9 : 0), camL.z + Math.sin(i * 2.4) * (R.length > 1 ? 0.9 : 0)] : null; o.salutaT = 0.9; });
    suono('bzz', 0.6); nota(ordine === 'resta' ? 'i robot restano qui a fare la guardia · ' + (telefono ? 'ORDINE' : 'H') + ' per richiamarli' : 'i robot vengono con te', 3);
  }
  // una difesa distrutta: si smonta in pezzi che volano (non sparisce e basta)
  function rompiDifesa(o, davvero) {
    if (AUTOMI[o.tipo] && o.tipo !== 'torretta' && !davvero) { atterra(o); return; }   // i robot non spariscono: cadono, e li puoi rialzare
    const mats = []; o.gr.traverse(q => { if (q.isMesh && q.material && !q.material.transparent && !q.material.isShaderMaterial && !mats.includes(q.material)) mats.push(q.material); });
    const n = o.tipo === 'sacchi' ? 4 + o.livelli * 2 : hi ? 9 : 5;
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(o.tipo === 'sacchi' ? PEZZI[2] : PEZZI[k % PEZZI.length], mats[k % Math.max(1, mats.length)] || ferroM); const s = o.tipo === 'sacchi' ? 1.8 : 0.8 + r() * 0.9; m.scale.set(s, s, s);
      m.position.set(o.x + (r() - 0.5) * o.w, 0.3 + r() * 1.0, o.z + (r() - 0.5) * o.d); m.rotation.set(r() * 3, r() * 3, r() * 3); m.raycast = () => { }; g.add(m);
      E.lancia(m, V3((r() - 0.5) * 4, 2 + r() * 2.5, (r() - 0.5) * 4), V3((r() - 0.5) * 14, (r() - 0.5) * 14, (r() - 0.5) * 14), true); detrito(m, 16 + r() * 8);
    }
    togliD(o, true);
  }
  function riprendi() {
    const p = davanti(1.3); let best = null, bd = 1.6;
    for (const o of difese) { if (o.tipo === 'buca' || o.segue) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; best = o; } }
    if (!best) return false;
    if (best.rotto) { say('è rotto: tienilo premuto (' + (telefono ? 'METTI' : 'V') + ') per ripararlo'); suono('no'); return false; }
    if (best.carico) { lampadeN += best.carico; volaNumero('+' + best.carico); best.carico = 0; }
    togliD(best, false); inv[best.tipo]++; scelta = best.tipo; say('ripreso: ' + NOMI_D[best.tipo] + ' · rimettilo dove vuoi (V)'); suono('tonfo', 0.4); aggiornaHud(); return true;
  }
  // i mattoni: rifanno i blocchi mancanti del muro che guardi, dal basso in su (anche le porte e gli archi)
  function ripara() {
    if (inv.mattoni <= 0) { say('niente mattoni: li vende l\'uomo lanterna'); suono('no'); return false; }
    const mg = muroGuardato(); if (!mg) { say('avvicinati a un muro rotto (o a una porta) e guardalo'); return false; }
    const { L, a, yy } = mg;
    const cand = [];
    for (let id = 0; id < NC * NR; id++) { if (!L.vuoto[id]) continue; const c = id % NC, q = (id / NC) | 0, ac = -MZ + (c + 0.5) * CW, ay = (q + 0.5) * RH; const dd = Math.hypot(ac - a, (ay - yy) * 0.7); if (dd < 1.4) cand.push({ id, q, dd }); }
    if (!cand.length) { say('qui il muro è intero'); return false; }
    cand.sort((u, v) => u.q - v.q || u.dd - v.dd);
    let n = 0;
    for (const c of cand) { if (n >= Math.min(8, inv.mattoni)) break; L.vuoto[c.id] = 0; L.hp[c.id] = 3; centro(L, c.id, tmp2); Mx.makeTranslation(tmp2.x, tmp2.y, tmp2.z); L.mesh.setMatrixAt(c.id, Mx); n++; }
    L.mesh.instanceMatrix.needsUpdate = true; L.mesh.computeBoundingSphere(); inv.mattoni -= n;
    centro(L, cand[0].id, tmp2); sporco(tmp2.x - 1.2, tmp2.z - 1.2, tmp2.x + 1.2, tmp2.z + 1.2);
    E.emetti(tmp2, V3(0, 0.5, 0), 14, 1.2, COLORI.POLVERE, 1.2); suono('colpoMuro', 0.8);
    say(n + ' mattoni: il muro è di nuovo su' + (inv.mattoni ? ' · ne restano ' + inv.mattoni : ''));
    if (!inv.mattoni) scelta = prossimaScelta();
    aggiornaHud(); return true;
  }
  // il fantasma: dove andra' quello che stai per mettere (verde: ci sta; rosso: no)
  const fantM = new THREE.MeshBasicMaterial({ color: 0x5aff4a, transparent: true, opacity: 0.3, depthWrite: false });
  let fant = null, fantT = null;
  function aggiornaFantasma() {
    const tipo = scelta && scelta !== 'mattoni' && inv[scelta] > 0 ? scelta : null;
    if (fantT !== tipo) { if (fant) g.remove(fant); fant = null; fantT = tipo; if (tipo) { fant = modelloD(tipo); fant.traverse(q => { if (q.isMesh) { q.material = fantM; q.raycast = () => { }; q.castShadow = false; } if (q.isSprite || q.isLine) q.visible = false; }); g.add(fant); } }
    if (!fant) return;
    const p = posD(tipo), pd = davanti(1.8);
    const base = tipo === 'sacchi' ? difese.find(o => o.tipo === 'sacchi' && Math.hypot(o.x - pd.x, o.z - pd.z) < 1.0) : null;
    if (base) { fant.position.set(base.x, 0.92 * base.livelli, base.z); fant.rotation.y = base.gr.rotation.y; fantM.color.setHex(base.livelli >= 3 ? 0xff3a2a : 0x5aff4a); return; }
    fant.position.set(p.x, 0, p.z); fant.rotation.y = tipo === 'sacchi' ? (Math.abs(Math.sin(p.yaw)) > 0.707 ? Math.PI / 2 : 0) : tipo === 'torretta' || tipo === 'faro' ? p.yaw + Math.PI : tipo === 'vedetta' ? Math.round((p.yaw + Math.PI) / (Math.PI / 2)) * Math.PI / 2 : 0;
    const ok = ciSta(tipo, p); fantM.color.setHex(ok ? 0x5aff4a : 0xff3a2a); fantM.opacity = 0.22 + Math.sin(performance.now() / 180) * 0.08;
  }
  // le scie dei colpi delle torrette e dei robot
  const tracM = new THREE.LineBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9 }), traccianti = [];
  for (let i = 0; i < 12; i++) { const ge = new THREE.BufferGeometry().setFromPoints([V3(), V3()]); const l = new THREE.Line(ge, tracM); l.visible = false; l.frustumCulled = false; l.raycast = () => { }; g.add(l); traccianti.push({ l, t: 0 }); }
  let trI = 0;
  function traccia(a, b) { const tr = traccianti[trI]; trI = (trI + 1) % traccianti.length; const pa = tr.l.geometry.attributes.position; pa.setXYZ(0, a.x, a.y, a.z); pa.setXYZ(1, b.x, b.y, b.z); pa.needsUpdate = true; tr.l.visible = true; tr.t = 0.06; }
  function sparaD(o, n) {
    const part = n.parti.find(m => m.userData.parte === 'busto' && !m.userData.via) || n.parti.find(m => !m.userData.via); if (!part) return;
    part.getWorldPosition(tmp3); const pw = tmp3.clone(), pl = g.worldToLocal(tmp3.clone());
    const au = o.gr.userData.auto, da = g.worldToLocal(au.bocca(new THREE.Vector3())); au.spara(); traccia(da, pl);
    colpisci(part, pw, pl.clone().sub(da).normalize(), (o.tipo === 'robot' ? 0.7 : 0.55) * grado(o).forza * (1 + Math.max(0, onda - 5) * 0.04));
    if (n.morto && !n.contato) { n.contato = true; o.spenti = (o.spenti || 0) + 1; promuovi(o); }
    if (Math.hypot(camL.x - o.x, camL.z - o.z) < 16) A.suono('pistola', 0.12);
  }
  /* ================= LA CORRENTE: i generatori, i cavi per terra, chi e' acceso =================
     Fari, bobine, torrette e lampioni prendono la corrente dal generatore piu' vicino (entro 10 m):
     il cavo si stende da solo, per terra. La spia verde: acceso; rossa: serve un generatore. */
  let versD = 0, versC = -1, cavi = null;
  const caviM = new THREE.LineBasicMaterial({ color: 0x14110e });
  const alimentato = o => difese.some(q => q.tipo === "generatore" && !q.rotto && q !== o && Math.hypot(q.x - o.x, q.z - o.z) < RAGGIO_G);
  function ricalcolaCorrente() {
    versC = versD; ricalcolaBasi();
    if (cavi) { g.remove(cavi); cavi.geometry.dispose(); cavi = null; }
    const pts = [];
    for (const o of difese) {
      if (!CORRENTE[o.tipo]) continue;
      let best = null, bd = RAGGIO_G;
      for (const q of difese) if (q.tipo === "generatore" && !q.rotto) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < bd) { bd = d; best = q; } }
      const bb = baseDi(o.x, o.z); o.acceso = !!best || !!(bb && bb.attiva && !bb.principale);
      if (o.gr.userData.spia) o.gr.userData.spia.material.color.setHex(best ? 0x5aff4a : 0xff2a1a);
      if (!best) continue;
      // il cavo: una curva morbida per terra, dal generatore ai piedi della cosa
      const n = Math.max(4, Math.ceil(bd / 0.5)), dx = o.x - best.x, dz = o.z - best.z, px = -dz / (bd || 1), pz = dx / (bd || 1), curva = (o.x * 7.3 + o.z * 3.1) % 1 > 0.5 ? 0.35 : -0.35;
      for (let k = 0; k < n; k++) for (const a of [k / n, (k + 1) / n]) { const b = Math.sin(a * Math.PI) * curva; pts.push(best.x + dx * a + px * b, 0.018, best.z + dz * a + pz * b); }
    }
    if (pts.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); cavi = new THREE.LineSegments(ge, caviM); cavi.raycast = () => { }; cavi.frustumCulled = false; g.add(cavi); }
  }
  // dove c'e' luce (un faro acceso, un lampione acceso) non nasce nessuno, e chi ci entra rallenta
  function illuminato(x, z) {
    for (const o of difese) {
      if (!o.acceso) continue;
      if (o.tipo === 'faro' && Math.hypot(o.x + Math.sin(o.dir) * 3.4 - x, o.z + Math.cos(o.dir) * 3.4 - z) < 4.2) return true;
      if (o.tipo === 'lampione' && Math.hypot(o.x - x, o.z - z) < 3.2) return true;
    }
    return false;
  }
  // le luci vere dei fari: poche, vanno ai fari accesi piu' vicini a te
  const luciF = []; for (let i = 0; i < (hi ? 3 : 1); i++) { const l = new THREE.PointLight(0xfff0c8, 0, 9, 1.4); g.add(l); luciF.push(l); }
  // i fulmini delle bobine: linee spezzate azzurre, per un attimo
  const fulmM = new THREE.LineBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fulmini = []; for (let i = 0; i < 6; i++) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(10 * 3), 3)); const l = new THREE.Line(ge, fulmM); l.visible = false; l.frustumCulled = false; l.raycast = () => { }; g.add(l); fulmini.push({ l, t: 0 }); }
  let fuI = 0;
  function fulmine(a, b) {
    const f = fulmini[fuI]; fuI = (fuI + 1) % fulmini.length; const pa = f.l.geometry.attributes.position;
    for (let k = 0; k < 10; k++) { const u = k / 9, j = k && k < 9 ? 0.22 : 0; pa.setXYZ(k, a.x + (b.x - a.x) * u + (r() - 0.5) * j, a.y + (b.y - a.y) * u + (r() - 0.5) * j, a.z + (b.z - a.z) * u + (r() - 0.5) * j); }
    pa.needsUpdate = true; f.l.visible = true; f.t = 0.09;
  }

  /* ================= LE BASI: l'atrio, e ogni stanza dove metti un generatore =================
     La stanza del generatore (e quelle aperte accanto) diventa base: luce calda, ronzio, un cavo luminoso
     per terra fino all'atrio, il confine disegnato sul pavimento, il segno sulla mappa. Nelle basi le
     torrette hanno la corrente e i nemici bruciano piano. I sorveglianti fanno la guardia a una base.
     Le ondate scelgono una base da colpire: il generatore si rompe (resta li', fuma), si ripara tenendo premuto V. */
  const basi = [];
  const NOMI_TEMA = { studio: 'dello studio', clinica: 'della clinica', uffici: 'degli uffici', magazzino: 'del magazzino', carne: 'della carne', crollo: 'delle rovine', mercato: 'del supermercato', atrio: 'dell\'atrio' };
  const verso8 = (i, j) => { const n = j < 0 ? 'nord' : j > 0 ? 'sud' : '', e = i > 0 ? 'est' : i < 0 ? 'ovest' : ''; return n && e ? n + '-' + e : n || e || 'qui'; };
  // fra due stanze accanto si passa? (l'arco, la porta aperta o sfondata, il muro col buco)
  function passaggio(i, j, i2, j2) {
    const L = i2 > i ? lato('E', i, j) : i2 < i ? lato('E', i - 1, j) : j2 > j ? lato('S', i, j) : lato('S', i, j - 1);
    if (L.fisso) return false;
    for (let a = -MZ + 0.6; a < MZ - 0.6; a += 0.5) if (!bloccaLato(L, a, 0.3)) return true;
    return false;
  }
  const baseM = new THREE.LineBasicMaterial({ color: 0xffa84a, transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false });
  const cavoBM = new THREE.LineBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, toneMapped: false, depthWrite: false });
  const caldoM = new THREE.MeshBasicMaterial({ map: aloneT, color: 0xff8a2a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  let basiG = null;
  const pianoCaldo = new THREE.PlaneGeometry(C - 0.6, C - 0.6).rotateX(-Math.PI / 2);
  function ricalcolaBasi() {
    basi.length = 0;
    basi.push({ principale: true, gens: [], celle: new Set([KC(0, 0)]), i: 0, j: 0, nome: 'l\'atrio', key: KC(0, 0), attiva: true });
    for (const o of difese) {
      if (o.tipo !== 'generatore') continue;
      const i = Math.round(o.x / C), j = Math.round(o.z / C), k = KC(i, j);
      let b = basi.find(q => q.key === k);
      if (!b) { b = { principale: !i && !j, gens: [], celle: new Set([k]), i, j, key: k, nome: 'il generatore ' + (NOMI_TEMA[temaDi(i, j)] || '') + ' a ' + verso8(i, j) }; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, c]) => { if (passaggio(i, j, i + a, j + c)) b.celle.add(KC(i + a, j + c)); }); basi.push(b); }
      b.gens.push(o);
    }
    basi.forEach(b => { b.attiva = b.principale || b.gens.some(q => !q.rotto); });
    // i segni per terra: il confine, la luce calda, il cavo fino all'atrio
    if (basiG) { g.remove(basiG); basiG.traverse(q => { if (q.geometry && q.geometry !== pianoCaldo) q.geometry.dispose(); }); basiG = null; }
    basiG = new THREE.Group(); g.add(basiG);
    const bordo = [], cavo = [];
    for (const b of basi) {
      if (b.principale) continue;
      b.celle.forEach(k => {
        const ii = Math.floor(k / 60000) - 30000, jj = k % 60000 - 30000, cx = ii * C, cz = jj * C, e = MZ - 0.35;
        for (const [ax, az, bx, bz] of [[-e, -e, e, -e], [e, -e, e, e], [e, e, -e, e], [-e, e, -e, -e]]) bordo.push(cx + ax, 0.03, cz + az, cx + bx, 0.03, cz + bz);
        if (b.attiva) { const pc = new THREE.Mesh(pianoCaldo, caldoM); pc.position.set(cx, 0.022, cz); pc.raycast = () => { }; basiG.add(pc); }
      });
      // il cavo: di stanza in stanza (per i passaggi, che stanno a meta' dei muri) fino all'atrio
      const strada = stradaCelle(b.i, b.j, 0, 0);
      for (let k = 0; k + 1 < strada.length; k++) { const [i1, j1] = strada[k], [i2, j2] = strada[k + 1], cur = (k % 2 ? 0.25 : -0.25); cavo.push(i1 * C + cur, 0.025, j1 * C - cur, i2 * C + (k % 2 ? -0.25 : 0.25), 0.025, j2 * C + cur); }
      const g0 = b.gens[0]; if (g0 && strada.length) cavo.push(g0.x, 0.025, g0.z, strada[0][0] * C - 0.25, 0.025, strada[0][1] * C + 0.25);
    }
    if (bordo.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(bordo, 3)); const l = new THREE.LineSegments(ge, baseM); l.raycast = () => { }; l.frustumCulled = false; basiG.add(l); }
    if (cavo.length) { const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(cavo, 3)); const l = new THREE.LineSegments(ge, cavoBM); l.raycast = () => { }; l.frustumCulled = false; basiG.add(l); }
  }
  // la strada fra due stanze, passando dove si passa (se non c'e', dritta)
  function stradaCelle(i0, j0, i1, j1) {
    const k0 = KC(i0, j0), k1 = KC(i1, j1), da = new Map([[k0, null]]), coda = [[i0, j0]]; let trovata = false;
    const lim = Math.max(Math.abs(i0 - i1), Math.abs(j0 - j1)) + 4;
    while (coda.length && da.size < 900) {
      const [i, j] = coda.shift(); if (KC(i, j) === k1) { trovata = true; break; }
      for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + a, nj = j + c, k = KC(ni, nj); if (da.has(k) || Math.abs(ni - i1) > lim || Math.abs(nj - j1) > lim) continue; if (!passaggio(i, j, ni, nj)) continue; da.set(k, [i, j]); coda.push([ni, nj]); }
    }
    const out = [];
    if (trovata) { let cur = [i1, j1]; while (cur) { out.unshift(cur); cur = da.get(KC(cur[0], cur[1])); } return out; }
    let i = i0, j = j0; out.push([i, j]); while (i !== i1 || j !== j1) { if (i !== i1) i += Math.sign(i1 - i); else j += Math.sign(j1 - j); out.push([i, j]); } return out;
  }
  const baseDi = (x, z) => { const k = KC(Math.round(x / C), Math.round(z / C)); return basi.find(b => b.celle.has(k)) || null; };
  // il generatore rotto: resta li', fuma, la spia rossa. si ripara tenendo premuto V (METTI) guardandolo
  function rompiGeneratore(o) {
    if (o.rotto) return; o.rotto = true; o.hp = 0; versD++;
    E.emetti(V3(o.x, 0.7, o.z), V3(0, 1, 0), 40, 3, COLORI.SCINTILLA, 1.4); E.emetti(V3(o.x, 0.7, o.z), V3(0, 0.6, 0), 20, 1, COLORI.FUMO, 1.2); suono('muro', 0.7); suono('zap', 1);
    o.gr.rotation.z = 0.12; o.gr.traverse(q => { if (q.material && q.material.color && q.material !== ferroM && q.material.color.getHex() === 0x5aff4a) q.material.color.setHex(0xff2a1a); });
    const b = basi.find(q => q.gens.includes(o)); annuncia('GENERATORE', (b ? b.nome : 'un generatore') + ' è rotto', 3); say((b ? b.nome : 'un generatore') + ' è giù: la base è al buio. tienilo premuto (' + (telefono ? 'METTI' : 'V') + ') per ripararlo');
  }
  function riparaGeneratore(o) {
    o.rotto = false; o.gr.rotation.z = 0; o.gr.traverse(q => { if (q.material && q.material.color && q.material.color.getHex() === 0xff2a1a && q.isMesh && q.geometry.type === 'SphereGeometry') q.material.color.setHex(0x5aff4a); }); versD++;
    say('il generatore riparte'); suono('bzz', 1);
  }
  const vicinaB = b => Math.abs(b.i - pcI) + Math.abs(b.j - pcJ) <= 2;
  // i nemici dell'ondata che nascono intorno alla base presa di mira (fuori dalla base, fuori dalla luce)
  function spawnaPerBase(b) {
    const gen = b.gens.find(q => !q.rotto); if (!gen) return null;
    for (let k = 0; k < 16; k++) {
      const di = ((r() * 5) | 0) - 2, dj = ((r() * 5) | 0) - 2, i = b.i + di, j = b.j + dj, kk = KC(i, j);
      if (b.celle.has(kk) || !celle.has(kk) || (!i && !j) || temaDi(i, j) === 'mercato') continue;
      const x = i * C + (r() - 0.5) * 6, z = j * C + (r() - 0.5) * 6;
      if (illuminato(x, z) || solido(x, z, 0.3) || Math.hypot(x - camL.x, z - camL.z) < 6) continue;
      const n = nuovoNemico(scegliTipo(), x, z); n.obiettivo = gen; return n;
    }
    return null;
  }
  // la base lontana sotto attacco: non la vedi, ma il generatore cede (i sorveglianti rallentano l'assedio)
  function assedio(dt) {
    const b = obiettivoB; if (!b || vicinaB(b)) return;
    const gen = b.gens.find(q => !q.rotto); if (!gen) { obiettivoB = null; return; }
    const guardie = difese.filter(q => q.tipo === 'sorvegliante' && q.baseKey === b.key).length, torri = difese.filter(q => q.tipo === 'torretta' && baseDi(q.x, q.z) === b).length;
    gen.hp -= dt * DF.assedio * Math.max(0.15, 1 - 0.3 * guardie - 0.15 * torri);
    if (!cedeDetto && gen.hp < gen.max * 0.5) { cedeDetto = true; say(b.nome + ' sta cedendo'); annuncia('ATTACCO', b.nome + ' sta cedendo', 2.5); }
    if (gen.hp <= 0) { rompiGeneratore(gen); obiettivoB = null; }
  }
  // nelle basi accese i nemici bruciano piano e camminano male; il ronzio dei generatori
  let ronzioB = null;
  function ronzioBase(si) { try { if (si && !ronzioB) { const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = 73.5; const o2 = AC.createOscillator(); o2.type = 'sine'; o2.frequency.value = 196.5; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const gn = AC.createGain(); gn.gain.value = 0; o.connect(lp); o2.connect(lp); lp.connect(gn).connect(uscita); o.start(); o2.start(); ronzioB = { o, o2, gn }; } if (!si && ronzioB) { ronzioB.o.stop(); ronzioB.o2.stop(); ronzioB = null; } } catch (e) { } }
  function aggiornaBasi(dt, vivi, t) {
    if (ronzioB) { let d = 99; for (const b of basi) if (!b.principale) for (const q of b.gens) if (!q.rotto) d = Math.min(d, Math.hypot(q.x - camL.x, q.z - camL.z)); ronzioB.gn.gain.setTargetAtTime(0.022 * Math.max(0, 1 - d / 9), AC.currentTime, 0.1); }
    basiT -= dt; if (basiT > 0 || basi.length < 2) return; basiT = 0.25;
    for (const n of vivi) {
      if (n.morto) continue; const b = baseDi(n.g.position.x, n.g.position.z); if (!b || b.principale || !b.attiva) continue;
      n.luce = t; n.vita -= 0.12;
      if (Math.random() < 0.5) E.emetti(V3(n.g.position.x, 1.2 + Math.random() * 0.6, n.g.position.z), V3(0, 0.6, 0), 3, 1.2, COLORI.SCINTILLA, 1.2);
      if (n.vita <= 0) muore(n, null, false);
    }
  }
  // il numero che vola nel contatore delle lampade
  function volaNumero(testo) {
    const el = document.createElement('div'); el.textContent = testo;
    el.style.cssText = 'position:fixed;left:50%;top:58%;transform:translate(-50%,-50%) scale(1.3);z-index:16;font:900 22px Inconsolata,Consolas,monospace;color:#ffd890;text-shadow:0 0 12px #ff9a3a;pointer-events:none;transition:left .9s cubic-bezier(.5,0,.8,.4),top .9s cubic-bezier(.5,0,.8,.4),transform .9s,opacity .9s';
    document.body.appendChild(el);
    const dst = $('lamp').getBoundingClientRect();
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = (dst.left + dst.width / 2) + 'px'; el.style.top = (dst.top + dst.height / 2) + 'px'; el.style.transform = 'translate(-50%,-50%) scale(.6)'; el.style.opacity = '0.2'; }));
    setTimeout(() => { el.remove(); const l = $('lamp'); l.style.transition = 'none'; l.style.transform = 'scale(1.25)'; requestAnimationFrame(() => { l.style.transition = 'transform .35s'; l.style.transform = 'scale(1)'; }); }, 920);
  }
  // il sorvegliante: pattuglia la sua base, spara a chi entra, raccoglie le lampade e te le porta
  function aggiornaSorvegliante(o, dt, vivi, t) {
    const b = basi.find(q => q.key === o.baseKey), au = o.gr.userData.auto;
    const vivo = b && b.attiva;
    if (!vivo || fermaD(o)) { if (!vivo && !o.spento) { o.spento = true; if (b) say('un sorvegliante si è spento: ' + b.nome + ' è giù'); } au.anima(t, dt, { spento: true, rotto: fermaD(o) }); return; }
    o.spento = false; let corsa = 0;
    const dentro = (x, z) => b.celle.has(KC(Math.round(x / C), Math.round(z / C)));
    if (o.bers && (o.bers.morto || o.bers.via || !dentro(o.bers.g.position.x, o.bers.g.position.z))) { if (o.bers.morto && !o.bers.via) o.raccogli = 2.5; o.bers = null; }
    o.mT -= dt;
    if (o.mT <= 0) { o.mT = 0.3; let best = null, bd = 10; for (const n of vivi) { const px = n.g.position.x, pz = n.g.position.z; if (!dentro(px, pz)) continue; const d = Math.hypot(px - o.x, pz - o.z); if (d < bd && vede(o.x, o.z, px, pz)) { bd = d; best = n; } } o.bers = best; }
    let tx = null, tz = null, v = 1.5;
    if (o.bers) { o.gr.rotation.y = Math.atan2(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z); if (o.cd <= 0) { o.cd = 0.42 * grado(o).svelto; sparaD(o, o.bers); } }
    else if (o.consegna) {   // te le porta
      const dC = Math.hypot(camL.x - o.x, camL.z - o.z);
      if (dC < 1.7) { lampadeN += o.carico; volaNumero('+' + o.carico); guadagno('+' + o.carico + ' lampade · il sorvegliante'); suono('cassa', 0.6); o.carico = 0; au.porta(0); o.consegna = false; aggiornaHud(); }
      else if (dC < 30) { const via = versoTe(o.x, o.z); tx = via ? via[0] : camL.x; tz = via ? via[1] : camL.z; v = 2.6; }
    } else {
      // le lampade per terra, dentro la base
      if (o.mira && (!lampade.includes(o.mira) || !o.mira.fermo)) o.mira = null;
      if (!o.mira && o.carico < 6) { let best = null, bd = 81; for (const l of lampade) { if (!l.fermo || (l.presa && l.presa !== o)) continue; const lp = l.gr.position; if (!dentro(lp.x, lp.z)) continue; const dd = (lp.x - o.x) ** 2 + (lp.z - o.z) ** 2; if (dd < bd) { bd = dd; best = l; } } if (best) { o.mira = best; best.presa = o; } }
      if (o.mira) { const lp = o.mira.gr.position; tx = lp.x; tz = lp.z; v = 2.2; if (Math.hypot(tx - o.x, tz - o.z) < 0.4) { g.remove(o.mira.gr); togli(lampade, o.mira); o.mira = null; o.carico++; au.porta(o.carico); suono('tink', 0.4); } }
      else if (o.carico >= 3 || (o.carico > 0 && stato !== 'ondata')) o.consegna = true;
      else {   // la ronda
        if (!o.giro || Math.hypot(o.giro[0] - o.x, o.giro[1] - o.z) < 0.4 || (o.giroT -= dt) <= 0) { const ks = [...b.celle], k = ks[(r() * ks.length) | 0], ii = Math.floor(k / 60000) - 30000, jj = k % 60000 - 30000; o.giro = [ii * C + (r() - 0.5) * 5, jj * C + (r() - 0.5) * 5]; o.giroT = 6; }
        tx = o.giro[0]; tz = o.giro[1];
      }
    }
    // fuori dalla base torna dentro (tranne quando consegna)
    if (!o.consegna && !dentro(o.x, o.z)) { tx = b.i * C; tz = b.j * C; v = 2.4; }
    if (tx != null) { const fatto = passo(o, tx, tz, v, dt); corsa = fatto / Math.max(dt, 1e-4); }
    o.gr.position.set(o.x, 0, o.z); au.anima(t, dt, { v: corsa, mira: mirino(o), guarda: o.consegna ? occhiTuoi() : null, umore: o.bers ? 1 : o.consegna ? 2 : 0 });
  }

  /* ---------------- gli aiutanti che ti seguono: il raccoglitore, il drone ---------------- */
  function schiera(tipo) {
    const gr = modelloD(tipo), a = r() * Math.PI * 2, x = camL.x + Math.cos(a) * 0.8, z = camL.z + Math.sin(a) * 0.8;
    const [w, d, hp] = DIMD[tipo];
    const o = { tipo, gr, x: solido(x, z, 0.2) ? camL.x : x, z: solido(x, z, 0.2) ? camL.z : z, y: tipo === 'drone' ? 2.2 : 0, w, d, hp, max: hp, cd: 0, usi: 0, t: r() * 9, mT: 0, bers: null, blocca: false, livelli: 1, dir: 0, carico: 0, segue: true, k: difese.filter(q => q.tipo === tipo).length, bloccoT: 0 };
    gr.position.set(o.x, o.y, o.z); g.add(gr);
    gr.traverse(q => { if (q.isMesh) q.userData.difesa = o; });
    difese.push(o); versD++;
    E.emetti(V3(o.x, 0.4, o.z), V3(0, 1, 0), 12, 1.4, COLORI.SCINTILLA, 1.1); suono('tink', 0.8);
  }
  // la strada verso di te: segue il campo delle distanze (quello che usano i nemici)
  function versoTe(x, z) {
    const c0 = gcella(x, z); if (c0 < 0 || dist[c0] <= 0) return null;
    let best = dist[c0], bi = -1; const i0 = c0 % GN, j0 = (c0 / GN) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= GN || jj >= GN) continue; const cc = jj * GN + ii; if (dist[cc] >= 0 && dist[cc] < best) { best = dist[cc]; bi = cc; } }
    return bi < 0 ? null : [GX0 + (bi % GN + 0.5) * GS, GZ0 + (((bi / GN) | 0) + 0.5) * GS];
  }
  // un passo per terra verso (tx, tz), scivolando sui muri. torna quanto ha camminato
  function passo(o, tx, tz, v, dt) {
    const dx = tx - o.x, dz = tz - o.z, dd = Math.hypot(dx, dz) || 1, sp = Math.min(dd, v * dt), nx = o.x + dx / dd * sp, nz = o.z + dz / dd * sp, x0 = o.x, z0 = o.z;
    if (!solido(nx, nz, 0.22)) { o.x = nx; o.z = nz; } else if (!solido(nx, o.z, 0.22)) o.x = nx; else if (!solido(o.x, nz, 0.22)) o.z = nz;
    if (dd > 0.05) { let da = Math.atan2(dx, dz) - o.gr.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.gr.rotation.y += da * Math.min(1, dt * 8); }
    return Math.hypot(o.x - x0, o.z - z0);
  }
  const MIR = new THREE.Vector3(), OCC = new THREE.Vector3(), mirino = o => { if (!o.bers) return null; const q = o.bers.g.position; MIR.set(q.x, 1.15 + (o.bers.su || 0) * HC * 0.55 - (o.bers.quattro ? 0.6 * (1 - (o.bers.su || 0)) : 0), q.z); return g.localToWorld(MIR); }, occhiTuoi = () => g.localToWorld(OCC.copy(camL));
  function aggiornaAiuti(o, dt, vivi, t) {
    const au = o.gr.userData.auto;
    if (fermaD(o)) { if (o.tipo === 'drone') { o.y += (0.35 - o.y) * Math.min(1, dt * 2); o.gr.position.y = o.y; } else { o.gr.rotation.z += (0.14 - o.gr.rotation.z) * Math.min(1, dt * 5); au.anima(t, dt, {}); if (au.muso) au.muso.u.luce.value = 0.15; } return; }
    if (o.tipo !== 'drone') { o.gr.rotation.z *= Math.max(0, 1 - dt * 6); if (au.muso) au.muso.u.luce.value = 1; }
    if (o.tipo === 'raccoglitore') {
      // cerca la lampada ferma per terra piu' vicina (non quelle che stanno gia' venendo da te), la prende, poi te le porta
      if (o.mira && (!lampade.includes(o.mira) || !o.mira.fermo)) o.mira = null;
      o.mT -= dt;
      if (o.mT <= 0 && o.carico < 6 && !o.torna) { o.mT = 0.5; let best = null, bd = 16 * 16; for (const l of lampade) { if (!l.fermo || (l.presa && l.presa !== o) || l.salta === o) continue; const lp = l.gr.position, dd = (lp.x - o.x) ** 2 + (lp.z - o.z) ** 2, dc = (lp.x - camL.x) ** 2 + (lp.z - camL.z) ** 2; if (dd < bd && dc > 3.6 * 3.6 && dc < 22 * 22) { bd = dd; best = l; } } if (best !== o.mira) { if (o.mira) o.mira.presa = null; o.mira = best; if (best) { best.presa = o; o.bloccoT = 0; } } }
      const dC = Math.hypot(camL.x - o.x, camL.z - o.z);
      let tx, tz, v = 2.8, corsa = 0;
      if (o.mira && !o.torna) {
        const lp = o.mira.gr.position; tx = lp.x; tz = lp.z;
        if (Math.hypot(tx - o.x, tz - o.z) < 0.35) {   // presa: dentro il cesto
          g.remove(o.mira.gr); togli(lampade, o.mira); o.mira = null; o.carico++; au.porta(o.carico); au.prendi();
          suono('tink', Math.max(0.1, 0.6 - dC / 30)); if (o.carico >= 6) o.torna = true; o.mT = 0;
        }
      } else if (o.carico > 0 || dC > 3) {
        if (o.carico > 0) o.torna = true;
        const via = dC > 1.4 ? versoTe(o.x, o.z) : null; tx = via ? via[0] : camL.x; tz = via ? via[1] : camL.z;
        if (o.carico > 0 && dC < 1.6) {   // consegna
          lampadeN += o.carico; guadagno('+' + o.carico + (o.carico > 1 ? ' lampade' : ' lampada') + ' · il raccoglitore'); suono('cassa', 0.5);
          o.carico = 0; au.porta(0); o.torna = false; aggiornaHud();
        }
        if (dC < 1.8 && !o.carico) { tx = null; }
      }
      if (tx != null) {
        const fatto = passo(o, tx, tz, v, dt); corsa = fatto / Math.max(dt, 1e-4);
        if (fatto < v * dt * 0.2) { o.bloccoT += dt; if (o.bloccoT > 2.5 && o.mira) { o.mira.salta = o; o.mira.presa = null; o.mira = null; o.bloccoT = 0; if (o.carico) o.torna = true; } } else o.bloccoT = 0;
      }
      o.gr.position.set(o.x, 0, o.z); au.anima(t, dt, { v: corsa, guarda: dC < 4 && !o.mira ? occhiTuoi() : null, contento: o.torna });
    } else if (o.tipo === 'drone') {
      // vola alla tua spalla (tre posti: destra, sinistra, sopra), spara a chi vede entro 12 metri
      const yaw = ctx.viaggio.st.yaw, lato = [1, -1, 0][o.k % 3], rx = Math.cos(yaw), rz = -Math.sin(yaw), bx = Math.sin(yaw), bz = Math.cos(yaw);
      const tx = camL.x + rx * 0.85 * lato + bx * (lato ? 0.35 : 0.7), tz = camL.z + rz * 0.85 * lato + bz * (lato ? 0.35 : 0.7), ty = Math.min(HC - 0.3, camL.y + (lato ? 0.55 : 0.85)) + Math.sin(o.t * 2.6 + o.k) * 0.06;
      const k = Math.min(1, dt * 3.2), vx = (tx - o.x) * 3.2, vz = (tz - o.z) * 3.2; o.x += (tx - o.x) * k; o.z += (tz - o.z) * k; o.y += (ty - o.y) * k;
      o.gr.position.set(o.x, o.y, o.z);
      if (o.bers && (o.bers.morto || o.bers.via)) o.bers = null;
      o.mT -= dt;
      if (o.mT <= 0) { o.mT = 0.25; let best = null, bd = 12; for (const n of vivi) { const d = Math.hypot(n.g.position.x - o.x, n.g.position.z - o.z); if (d < bd && vede(o.x, o.z, n.g.position.x, n.g.position.z)) { bd = d; best = n; } } o.bers = best; }
      const want = o.bers ? Math.atan2(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z) : yaw + Math.PI;
      let da = want - o.gr.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.gr.rotation.y += da * Math.min(1, dt * 7);
      { const a = o.gr.rotation.y, m = mirino(o); au.anima(t, dt, { mira: m, avanti: vx * Math.sin(a) + vz * Math.cos(a), lato: vx * Math.cos(a) - vz * Math.sin(a), giu: m ? Math.max(-0.3, Math.min(1, Math.atan2(o.y - 0.1 - 1.1, Math.hypot(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z)))) : 0 }); }
      if (o.bers && o.cd <= 0 && Math.abs(da) < 0.4) { o.cd = 0.38 * grado(o).svelto; sparaD(o, o.bers); }
    }
  }

  const P_OCCHI = 1.62;
  /* ---------------- salire: sulla vedetta, sui sacchi (una fila sola: piu' su c'e' il controsoffitto) ---------------- */
  let sopra = null, inAlto = 0, spintaT = 0;
  let spingiT = 0, spallaT = 0, spintoDetto = false;
  const salibile = o => o.tipo === 'vedetta' || (o.tipo === 'sacchi' && o.livelli === 1);
  const altezzaD = o => o.tipo === 'vedetta' ? ALTO.vedetta : 0.84;
  // da lassu' non ti prendono (tranne chi corre sul soffitto e il bruto, che ti tira giu')
  const lassu = n => sopra && inAlto > 0.5 && !n.T.soffitto && n.tipo !== 'bruto';
  function scendi() { if (!sopra) return; const dx = camL.x - sopra.x, dz = camL.z - sopra.z, d = Math.hypot(dx, dz) || 1; P.colpisci(dx / d, dz / d, 7); sopra = null; suono('tonfo', 0.4); }
  /* chi gioca: il motore del mondo fuori (giocatore.js). Qui gli si dice solo dove sono i muri, dove si sale, dove c'e' un buco */
  const FUORI = { y1: 99 }, TRE = ['pistola', 'mitra', 'fucile'];
  const dentroD = (o, x, z, q) => Math.abs(x - o.x) < o.w / 2 + q && Math.abs(z - o.z) < o.d / 2 + q;
  const terreno = {
    agganci: [], canale: false,
    ostacolo(x, z, y, alto, q, passo) {
      passoMio = true; const muro = solido(x, z, Math.min(q, 0.3)); passoMio = false; if (muro) return FUORI;
      for (const o of difese) { if (salibile(o)) { if (y + passo < altezzaD(o) && dentroD(o, x, z, q)) return { y1: altezzaD(o) }; } else if (o.tipo === 'buca' && o.usi < o.posti && y < 0.35 && inBuca(o, x, z, 0.12)) return { y1: 0 }; }   // la voragine si salta
      return null;
    },
    altezza(x, z, y, su, q) { let h = 0; for (const o of difese) if (salibile(o) && dentroD(o, x, z, q)) { const a = altezzaD(o); if (a <= y + su && a > h) h = a; } return h; }
  };
  const P = creaGiocatore({ C: terreno, Y, ctx, A, suono, pot: {}, confini: { x0: -1e6, x1: 1e6, z0: -1e6, z1: 1e6 }, marcia: { cammina: 3.4, corre: 5.6, scatto: 15 }, tetto: HC - P_OCCHI - 0.12 });
  const motore = (dt, f, s2) => { if (negAperto) f = s2 = 0; P.motore(dt, f, s2); };

  /* ---------------- il pavimento si rompe: la mazza, il piccone, le granate. Prima le crepe, poi la voragine ---------------- */
  const crepaPT = (() => { const c = telaLibera(256, 256), f = c.getContext('2d'), rl = rng(5511); f.clearRect(0, 0, 256, 256); f.strokeStyle = 'rgba(8,6,4,0.9)'; f.lineCap = 'round';
    for (let k = 0; k < 9; k++) { let x = 128, y = 128, a = k / 9 * Math.PI * 2 + rl() * 0.5; f.lineWidth = 3.2; f.beginPath(); f.moveTo(x, y); for (let s = 0; s < 9; s++) { a += (rl() - 0.5) * 0.9; const l = 8 + rl() * 10; x += Math.cos(a) * l; y += Math.sin(a) * l; f.lineTo(x, y); f.lineWidth = Math.max(0.6, 3.2 - s * 0.35); } f.stroke();
      if (rl() < 0.6) { f.lineWidth = 1; f.beginPath(); f.moveTo(x, y); f.lineTo(x + (rl() - 0.5) * 40, y + (rl() - 0.5) * 40); f.stroke(); } }
    const gr = f.createRadialGradient(128, 128, 0, 128, 128, 40); gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = gr; f.fillRect(0, 0, 256, 256);
    return texLibera(c); })();
  const crepaPM = new THREE.MeshBasicMaterial({ map: crepaPT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const crepaPG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const crepe = new Map();
  /* si rompe dappertutto: spari, mazza, piccone, pugni, granate. Restano interi solo i due passi davanti all'ascensore,
     dove arrivi: se no la partita comincerebbe dentro un buco. Una voragine colpita ancora si allarga (fino a RMAX) */
  const nelSicuro = (x, z, q = 0) => Math.abs(x) < 1.15 + q && z > 1.35 - q && z < MZ + 0.5;
  const buchePav = () => difese.filter(o => o.tipo === 'buca');
  const inBuca = (o, x, z, q = 0) => { const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz); return l < o.R * 1.3 + q && l < bordo(Math.atan2(dx, dz), o.R, o.seme) + q; };
  function colpoPavimento(p, forza, sparo) {
    if (nelSicuro(p.x, p.z)) { E.emetti(V3(p.x, 0.03, p.z), V3(0, 1, 0), 6, 1.2, COLORI.POLVERE, 1); return true; }
    const vic = buchePav().find(o => inBuca(o, p.x, p.z, 0.45));
    if (vic) {   // sul bordo: si allarga
      if (inBuca(vic, p.x, p.z, -0.05) && vic.usi < vic.posti) return true;   // e' finito dentro
      if (SA.chiudendo(vic)) { E.emetti(V3(p.x, 0.04, p.z), V3(0, 1, 0), 6, 1.4, COLORI.SCINTILLA, 1); return true; }   // si sta richiudendo: non la fermi piu'
      vic.crepa = (vic.crepa || 0) + forza; E.emetti(V3(p.x, 0.04, p.z), V3(0, 1, 0), 8, 1.6, COLORI.POLVERE, 1.2);
      if (vic.crepa >= 5 && vic.R < RMAX) { vic.crepa = 0; scava(vic, Math.min(RMAX, vic.R + 0.22)); crollo(vic, 0.6); }
      return true;
    }
    const k = Math.round(p.x / 0.9) + ',' + Math.round(p.z / 0.9);
    let c = crepe.get(k);
    if (!c) { const m = new THREE.Mesh(crepaPG, crepaPM); m.position.set(p.x, 0.014, p.z); m.rotation.y = r() * 6.3; m.scale.setScalar(0.4); m.raycast = () => { }; g.add(m); c = { m, hp: 0, x: p.x, z: p.z }; crepe.set(k, c); }
    c.t = 0; c.hp += forza; c.m.scale.setScalar(Math.min(1.9, 0.4 + c.hp * 0.21));
    E.emetti(V3(p.x, 0.04, p.z), V3(0, 1, 0), sparo ? 6 : 10, 1.6, COLORI.POLVERE, 1.2); E.emetti(V3(p.x, 0.04, p.z), V3(0, 1, 0), 5, 1.8, MATTONE, 1);
    if (!sparo || rumoreMuroT <= 0) { suono('colpoMuro', sparo ? 0.3 : 0.5); rumoreMuroT = 0.05; }
    if (c.hp >= 7) { g.remove(c.m); crepe.delete(k); voragine(c.x, c.z); }
    return true;
  }
  function scava(o, R) {
    // non arriva mai davanti all'ascensore
    while (R > 0.35 && nelSicuro(o.x, o.z, R * 1.2)) R -= 0.1;
    o.R = R; o.w = o.d = R * 2; o.posti = Math.round(5 * (R / 0.7) ** 2) + 1;
    o.gr.children.slice().forEach(m => { o.gr.remove(m); m.geometry.dispose(); });
    const m = new THREE.Mesh(fossa(R, o.seme), fossaM()); m.raycast = () => { }; m.receiveShadow = hi; o.gr.add(m); if (o.usi > 0) o.usi = Math.min(o.usi, o.posti - 1); versB = true; if (o.vitaB != null) SA.allarga(o);
  }
  /* quello che ci stava sopra va giu' */
  function crollo(o, k) {
    const { x, z, R } = o;
    E.emetti(V3(x, 0.1, z), V3(0, 1, 0), 40 * k | 0, 2.4, COLORI.POLVERE, 1.8); E.emetti(V3(x, 0.1, z), V3(0, 1, 0), 18 * k | 0, 2.2, MATTONE, 1.4); suono('muro', 0.8 * k); suono('tonfo', 0.7 * k);
    for (const q of difese.slice()) if (q !== o && q.tipo !== 'buca' && q.tipo !== 'drone' && !q.segue && q.tipo !== 'robot' && q.tipo !== 'sorvegliante' && Math.hypot(q.x - x, q.z - z) < R * 0.8) { if (q.tipo === 'generatore') { if (!q.rotto) rompiGeneratore(q); } else rompiDifesa(q, true); }
    celle.forEach(ce => { if (Math.abs(ce.cx - x) > C || Math.abs(ce.cz - z) > C) return; (ce.casse || []).slice().forEach(q => { if (!q.via && Math.hypot(q.x - x, q.z - z) < R) rompiCassa(q, V3(0, -1, 0)); }); if (ce.mobili) for (const [a, b] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const mo = mobileA(ce, V3(x + a * R, 0.2, z + b * R)); if (mo) rompiMobile(mo, V3(0, 0.2, 0)); } });
    if (Math.hypot(camL.x - x, camL.z - z) < 7) ctx.viaggio.st.pitch += 0.03 * k;
  }
  let versB = false, bucaDetta = false, bucheT = 0;
  function voragine(x, z, R = 0.62 + r() * 0.16) {
    if (nelSicuro(x, z, 0.3)) return; const vic = buchePav().find(o => Math.hypot(o.x - x, o.z - z) < o.R + 0.5); if (vic) { if (vic.R < RMAX && !SA.chiudendo(vic)) { scava(vic, Math.min(RMAX, vic.R + 0.3)); crollo(vic, 0.7); } return; }
    const gr = new THREE.Group(); gr.position.set(x, 0, z); g.add(gr);
    const o = { tipo: 'buca', gr, x, z, R, seme: r() * 6.28, w: 1.2, d: 1.2, hp: 0, max: 0, cd: 0, usi: 0, t: 0, mT: 0, bers: null, blocca: false, livelli: 1, dir: 0, rotta: true };
    difese.push(o); scava(o, R); SA.apri(o); crollo(o, 1);
    if (!bucaDetta && Math.hypot(camL.x - x, camL.z - z) < 7) { bucaDetta = true; nota('il pavimento ha ceduto. ci cadono dentro, tu la salti. in dieci secondi si richiude da solo'); }
  }
  /* si richiude da solo, sempre: buche e crepe durano dieci secondi (lucidus-suolo.js, la sarta) */
  const SA = sarta(g, hi, {
    emetti: (p, n, oro) => E.emetti(p.clone(), V3(0, 1, 0), n, oro ? 1.5 : 2.6, oro ? COLORI.SCINTILLA : COLORI.POLVERE, 1),
    suono: (che, o) => { const d = Math.hypot(camL.x - o.x, camL.z - o.z), v = Math.max(0, 1 - d / 15); if (v > 0.04) suono(che, v); },
    chiusa: o => { togli(difese, o); g.remove(o.gr); o.gr.children.forEach(m => m.geometry.dispose()); versB = true; }
  });
  function rimargina(dt) {
    if (SA.muovi(dt)) versB = true;
    crepe.forEach((c, k) => { c.t = (c.t || 0) + dt; if (c.t > 10) { const q = 1 - (c.t - 10) / 0.7; if (q <= 0) { g.remove(c.m); crepe.delete(k); } else c.m.scale.setScalar(Math.max(0.01, Math.min(1.9, 0.4 + c.hp * 0.21) * q)); } });
  }
  function pulisciPavimento() { crepe.forEach(c => g.remove(c.m)); crepe.clear(); SA.via(); }

  function aggiornaDifese(dt, vivi, t) {
    for (let i = difese.length - 1; i >= 0; i--) {
      const o = difese[i]; o.cd -= dt; o.t += dt;
      if (AUTOMI[o.tipo]) {   // chi e' a terra, chi e' stato spento, chi sente l'interferenza
        if (o.spentoT > 0) { o.spentoT -= dt; if (Math.random() < dt * 5) E.emetti(V3(o.x, 1.2, o.z), V3(0, 0.5, 0), 3, 1.2, COLORI.SCINTILLA, 1); }
        if (o.ko > 0) { o.ko -= dt; o.allarme.material.opacity = Math.sin(o.t * (o.ko < 12 ? 16 : 7)) > 0 ? 0.9 : 0.08; if (Math.random() < dt * 4) E.emetti(V3(o.x, 1, o.z), V3(0, 0.8, 0), 1, 0.5, COLORI.FUMO, 0.6); if (o.ko <= 0) { nota(NOMI_R[o.tipo] + ' non si è più rialzato', 3); rompiDifesa(o, true); continue; } }
        o.distT = (o.distT || 0) - dt; if (o.distT <= 0) { o.distT = 0.4; o.riparato = o.tipo === 'torretta' ? o.acceso : alimentato(o) || (baseDi(o.x, o.z) || {}).attiva; }
        const d0 = o.disturbato; o.disturbato = ha('disturbo') && !o.riparato && (t + (o.k || 0) * 0.4) % 8 > 5.2; if (o.disturbato && !d0 && Math.hypot(o.x - camL.x, o.z - camL.z) < 12) suono('zap', 0.25);
        if (o.salutaT > 0) o.salutaT -= dt;
      }
      if (o.tipo === 'robot' && fermaD(o)) o.gr.userData.auto.anima(t, dt, { spento: true, rotto: true });
      else if (o.tipo === 'torretta' && fermaD(o)) { o.bers = null; o.gr.userData.auto.anima(t, dt, { spento: true }); if (o.gr.userData.laser) o.gr.userData.laser.material.opacity = 0; }
      else if (o.tipo === 'torretta' || o.tipo === 'robot') {
        if (o.bers && (o.bers.morto || o.bers.via)) o.bers = null;
        o.mT -= dt;
        const nelCono = n => { if (o.tipo !== 'torretta') return true; const da = Math.atan2(Math.sin(Math.atan2(n.g.position.x - o.x, n.g.position.z - o.z) - o.dir), Math.cos(Math.atan2(n.g.position.x - o.x, n.g.position.z - o.z) - o.dir)); return Math.abs(da) < CONO; };
        if (o.bers && !nelCono(o.bers)) o.bers = null;
        if (o.mT <= 0) { o.mT = 0.3; let best = null, bd = o.tipo === 'robot' ? 11 : 14; for (const n of vivi) { const d = Math.hypot(n.g.position.x - o.x, n.g.position.z - o.z); if (d < bd && nelCono(n) && vede(o.x, o.z, n.g.position.x, n.g.position.z)) { bd = d; best = n; } } o.bers = best; }
        if (o.tipo === 'robot') {
          const qui = o.posto && ordine === 'resta' ? o.posto : null, cx = qui ? qui[0] : camL.x, cz = qui ? qui[1] : camL.z, dQ = Math.hypot(cx - o.x, cz - o.z), combatte = o.bers && dQ < (qui ? 5 : 9);   // non si allontana troppo da te, o dal posto che gli hai dato
          const tx = combatte ? o.bers.g.position.x : cx, tz = combatte ? o.bers.g.position.z : cz, ferma = combatte ? 4.5 : qui ? 0.35 : 2.2; let corsa = 0;
          const dx = tx - o.x, dz = tz - o.z, dd = Math.hypot(dx, dz) || 1;
          // senza bersaglio ti viene dietro per la strada vera (non attraverso i muri)
          if (dd > ferma) { const via = !combatte && !qui ? versoTe(o.x, o.z) : null; corsa = passo(o, via ? via[0] : tx, via ? via[1] : tz, combatte ? 2.3 : Math.min(3.6, 2.1 + Math.max(0, dd - 5) * 0.4), dt) / Math.max(dt, 1e-4); }
          else if (combatte && dd < 2.6) { const y0 = o.gr.rotation.y; corsa = -passo(o, o.x - dx / dd * 2, o.z - dz / dd * 2, 1.9, dt) / Math.max(dt, 1e-4); o.gr.rotation.y = y0; }   // troppo vicino: arretra sparando
          const volta = o.bers ? Math.atan2(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z) : dd <= ferma && !qui ? Math.atan2(camL.x - o.x, camL.z - o.z) : null;
          if (volta != null) { let da = volta - o.gr.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); o.gr.rotation.y += da * Math.min(1, dt * 9); }
          o.gr.position.set(o.x, 0, o.z); o.gr.userData.auto.anima(t, dt, { v: Math.abs(corsa), mira: mirino(o), guarda: !o.bers && !qui && dd < 5 ? occhiTuoi() : null, saluta: o.salutaT > 0, umore: o.bers ? 1 : o.salutaT > 0 ? 2 : 0, ferito: o.hp < o.max * 0.4 });
        } else {
          const tst = o.gr.userData.testa;
          const vuole = o.bers ? Math.atan2(Math.sin(Math.atan2(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z) - o.dir), Math.cos(Math.atan2(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z) - o.dir)) : Math.sin(o.t * 0.7) * CONO * 0.8;   // senza bersaglio scruta a destra e a sinistra
          // gira con inerzia: accelera, frena, a volte supera il bersaglio e torna
          o.av = (o.av || 0) + ((vuole - tst.rotation.y) * (o.bers ? 60 : 6) - (o.av || 0) * (o.bers ? 11 : 4)) * dt; tst.rotation.y += o.av * dt;
          o.gr.userData.auto.anima(t, dt, { mira: o.bers });
          o.rin = Math.max(0, (o.rin || 0) - dt * 9); tst.position.set(-Math.sin(tst.rotation.y) * o.rin * 0.07, 1.02 - o.rin * 0.012, -Math.cos(tst.rotation.y) * o.rin * 0.07);   // il rinculo
          const ls = o.gr.userData.laser; if (ls) { const lp = ls.geometry.attributes.position, L2 = o.bers ? Math.max(0.8, Math.hypot(o.bers.g.position.x - o.x, o.bers.g.position.z - o.z) - 0.5) : 5; lp.setZ(1, 0.74 + L2); lp.needsUpdate = true; ls.material.opacity = (o.acceso ? 0.45 : 0.25) * (Math.random() < 0.03 ? 0.3 : 1); }
        }
        if (o.bers && o.cd <= 0) { o.cd = (o.tipo === 'robot' ? 0.45 : o.acceso ? 0.13 : 0.22) * grado(o).svelto * Math.pow(0.8, pot.scintilla || 0); sparaD(o, o.bers); if (o.tipo === 'torretta') { o.rin = 1; if (Math.hypot(camL.x - o.x, camL.z - o.z) < 14 && Math.random() < (hi ? 0.6 : 0.3)) { const b = new THREE.Mesh(bossoloG, bossoloM), a = o.gr.userData.testa.rotation.y + o.dir; b.position.set(o.x + Math.cos(a) * 0.15, 1.05, o.z - Math.sin(a) * 0.15); b.raycast = () => { }; g.add(b); E.lancia(b, V3(Math.cos(a) * 1.6 + (r() - 0.5), 1.4 + r(), -Math.sin(a) * 1.6 + (r() - 0.5)), V3(r() * 20, r() * 20, r() * 20), true); detrito(b, 6); if (Math.random() < 0.3) setTimeout(() => suono('tink', 0.15), 350); } } }   // con la corrente la torretta spara quasi il doppio
      }
      if (o.segue) aggiornaAiuti(o, dt, vivi, t);
      if (o.tipo === "sorvegliante") aggiornaSorvegliante(o, dt, vivi, t);
      if (o.monta > 0) { o.monta += dt; const k = Math.min(1, o.monta / 0.4), s = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.18 * (1 - k) + (k - 1) * 0 : 1; o.gr.scale.set(k < 1 ? Math.min(1.12, k * 1.15) : 1, k < 1 ? Math.min(1.15, k * k * 1.2) : 1, k < 1 ? Math.min(1.12, k * 1.15) : 1); if (k >= 1) { o.monta = 0; o.gr.scale.setScalar(1); E.emetti(V3(o.x, 0.1, o.z), V3(0, 0.6, 0), 10, 1.2, COLORI.POLVERE, 1.6); suono("tink", 0.6); } void s; }
      if (o.tipo === "generatore") {
        const ud = o.gr.userData; ud.calda.material.opacity = o.rotto ? 0 : 0.3 + Math.sin(o.t * 7) * 0.03;
        if (o.rotto) { if (Math.random() < dt * 6) E.emetti(V3(o.x, 0.8, o.z), V3(0, 0.8, 0), 1, 0.5, COLORI.FUMO, 0.6); if (Math.random() < dt * 1.5) E.emetti(V3(o.x, 0.6, o.z), V3(0, 1, 0), 4, 1.6, COLORI.SCINTILLA, 1.2); continue; }
        ud.volano.rotation.z += dt * 22; o.gr.position.y = Math.sin(o.t * 60) * 0.004;   // trema
        if (Math.random() < dt * 5) { tmp.copy(ud.scarico).applyAxisAngle(V3(0, 1, 0), o.gr.rotation.y); tmp.x += o.x; tmp.z += o.z; E.emetti(tmp, V3(0, 0.9, 0), 1, 0.4, COLORI.FUMO, 0.5); }
      }
      if (o.tipo === 'faro') {
        const ud = o.gr.userData, k = o.acceso ? (Math.random() < 0.006 ? 0.3 : 1) : 0;
        ud.lenteM.emissiveIntensity = 2.4 * k; ud.fascio.material.opacity = 0.8 * k; ud.pozza.material.opacity = 0.3 * k;
        if (o.acceso) { const cx = o.x + Math.sin(o.dir) * 3.4, cz = o.z + Math.cos(o.dir) * 3.4; for (const n of vivi) if (Math.hypot(n.g.position.x - cx, n.g.position.z - cz) < 4.2) n.luce = t; }
      }
      if (o.tipo === 'lampione') {
        const ud = o.gr.userData, k = o.acceso ? 0.85 + Math.sin(o.t * 13) * 0.05 : 0;
        ud.lenteM.emissiveIntensity = 2.2 * k; ud.alone.material.opacity = 0.55 * k;
        if (o.acceso) for (const n of vivi) if (Math.hypot(n.g.position.x - o.x, n.g.position.z - o.z) < 3.2) n.luce = t;
      }
      if (o.tipo === 'bobina') {
        const toro = o.gr.userData.toro;
        if (!o.acceso) toro.material.emissiveIntensity = 0;
        else {
          toro.material.emissiveIntensity = 0.4 + Math.max(0, 1 - o.cd / 0.9) * 1.6 + (Math.random() < 0.05 ? 1 : 0);
          if (o.cd <= 0) {
            const vicini = vivi.filter(n => !n.morto && Math.hypot(n.g.position.x - o.x, n.g.position.z - o.z) < 3.4).sort((a, b) => a.g.position.distanceToSquared(o.gr.position) - b.g.position.distanceToSquared(o.gr.position)).slice(0, 2);
            if (vicini.length) {
              o.cd = 0.9; const da = V3(o.x, 1.36, o.z);
              vicini.forEach(n => {
                tmp2.set(n.g.position.x, 1.1 + (n.su || 0) * HC * 0.6, n.g.position.z); fulmine(da, tmp2); fulmine(da, tmp2);
                E.emetti(tmp2, V3(0, 0.5, 0), 10, 2.4, COLORI.SCINTILLA, 1.2);
                n.vita -= 1.3; n.stordito = 0.55; n.colpo = 1;
                if (n.vita <= 0) muore(n, V3(n.g.position.x - o.x, 0.3, n.g.position.z - o.z).normalize(), false);
              });
              if (Math.hypot(camL.x - o.x, camL.z - o.z) < 18) suono('zap', 0.8);
            }
          }
        }
      }
      if (o.tipo === 'trappola') for (const n of vivi) { if (n.morto || (n.su || 0) > 0.3 || n.scavalca > 0) continue; if (Math.abs(n.g.position.x - o.x) < 0.6 && Math.abs(n.g.position.z - o.z) < 0.6) { n.vita -= dt * 2.2; n.stordito = 0.15; if (Math.random() < dt * 8) E.emetti(V3(n.g.position.x, 0.25, n.g.position.z), V3(0, 1, 0), 3, 1.4, INCHIOSTRO, 1); if (n.vita <= 0) muore(n, null, false); } }
      if (o.tipo === 'buca' && o.usi < o.posti) for (const n of vivi) {
        if (n.morto || (n.su || 0) > 0.3 || n.scavalca > 0) continue; const px = n.g.position.x, pz = n.g.position.z, l = Math.hypot(px - o.x, pz - o.z); if (l > o.R * 1.3 + 0.8) continue;
        // alla lunga imparano: arrivati al bordo la saltano (i grossi no: ci passano sopra, e se e' larga ci cadono)
        if (inBuca(o, px, pz, 0.55) && !inBuca(o, px, pz, 0.05) && n.saltaB !== o) { n.saltaB = o; if (n.tipo !== 'bruto' && r() < Math.min(0.75, (onda - 5) * 0.09)) { n.scavDur = n.scavalca = 0.35 + o.R * 0.62 / Math.max(1, n.vel * 0.55); n.altScav = 0.9; continue; } }
        if (!inBuca(o, px, pz, n.tipo === 'bruto' ? -0.45 : -0.08) || (n.tipo === 'bruto' && o.R < 1.1)) continue;
        if (n.boss) { n.stordito = 0.6; n.vita -= dt * 14; if (n.vita > 0) continue; }
        n.inBuca = 0.001; o.usi += n.tipo === 'bruto' ? 4 : 1; muore(n, null, false); suono('urlo', 0.6);
        if (o.usi >= o.posti) { const m = new THREE.Mesh(colma(o.R, o.seme), fossaM()); m.raycast = () => { }; o.gr.add(m); say('una buca è piena: ci ripassano sopra'); break; }
      }
      // chi gli sta addosso la rompe (il bruto in fretta)
      if (o.max > 0 && !o.rotto) { for (const n of vivi) { if (n.morto) continue; const dx = Math.abs(n.g.position.x - o.x) - o.w / 2, dz = Math.abs(n.g.position.z - o.z) - o.d / 2; if (dx < 0.5 && dz < 0.5) o.hp -= dt * (n.tipo === 'bruto' ? 40 : DF.morso); } if (o.hp <= 0) { if (o.tipo === "generatore") rompiGeneratore(o); else rompiDifesa(o); } }
    }
    traccianti.forEach(tr => { if (tr.t > 0) { tr.t -= dt; if (tr.t <= 0) tr.l.visible = false; } });
    fulmini.forEach(f => { if (f.t > 0) { f.t -= dt; fulmM.opacity = Math.random() < 0.5 ? 1 : 0.5; if (f.t <= 0) f.l.visible = false; } });
    // la corrente: si ricalcola quando metti o togli qualcosa
    if (versC !== versD) ricalcolaCorrente();
    // le luci vere ai fari accesi piu' vicini a te
    if (luciF.length) {
      const fari = difese.filter(o => o.tipo === 'faro' && o.acceso);
      if (fari.length > luciF.length) fari.sort((a, b) => Math.hypot(a.x - camL.x, a.z - camL.z) - Math.hypot(b.x - camL.x, b.z - camL.z));
      luciF.forEach((l, i) => { const o = fari[i]; if (!o || Math.hypot(o.x - camL.x, o.z - camL.z) > 24) { l.intensity = 0; return; } l.position.set(o.x + Math.sin(o.dir) * 2.6, 2.1, o.z + Math.cos(o.dir) * 2.6); l.intensity = 4; });
    }
  }
  // i tasti del telefono: COSTRUISCI e METTI, a sinistra sopra la levetta
  const tastiD = document.createElement('div'); tastiD.style.cssText = 'position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(188px,calc(env(safe-area-inset-bottom) + 188px));z-index:14;display:none;flex-direction:column;gap:10px';
  const tastoD = txt => { const b = document.createElement('div'); b.textContent = txt; b.style.cssText = 'padding:12px;border-radius:3px;font:700 12px Inconsolata,Consolas,monospace;color:#e8ffe0;background:#0d1915e0;border:1px solid #9ddfa1;touch-action:none;user-select:none;-webkit-user-select:none;text-align:center'; tastiD.appendChild(b); return b; };
  const tCostr = tastoD('COSTRUISCI'), tMetti = tastoD('METTI');
  tCostr.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); cicla(); });
  tMetti.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); premiInizio(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => tMetti.addEventListener(t, e => { e.stopPropagation(); premiFine(); }));
  if (!ctx.comandi) document.body.appendChild(tastiD);
  else {   // coi comandi nuovi stanno attorno al pollice destro
    const c = ctx.comandi, z = 'gioco2';
    c.metti('costruisci', { zona: z, nome: 'costruisci', posto: 'extra1', su: () => cicla(), mostra: () => !negAperto && ORDINE_D.some(k => inv[k] > 0) });
    c.metti('metti', { zona: z, nome: 'metti', posto: 'extra2', su: () => premiInizio(), giu: () => premiFine(), mostra: () => !negAperto && (!!scelta || difese.some(o => o.ko > 0 && Math.hypot(o.x - camL.x, o.z - camL.z) < 3)) });
    c.metti('ordine', { zona: z, nome: 'ordine', icona: 'mano', posto: [240, 86, 46], su: () => comanda(), mostra: () => !negAperto && difese.some(o => o.tipo === 'robot' && !o.rotto), acceso: () => ordine === 'resta' });
    c.metti('salta', { zona: z, nome: 'salta', su: () => P.salta(), mostra: () => !negAperto });
    c.metti('scatto', { zona: z, nome: 'scatto', su: () => P.scatta(), carica: () => P.ricarica[0] / 1.25, mostra: () => !negAperto });
  }

  /* ---------------- la partita ---------------- */
  function aggiornaHud() {
    $('ondaN').textContent = onda ? 'ONDATA ' + onda : 'LUCIDUS'; $('ondaW').textContent = stato==='attesa'?'PREPARAZIONE':stato==='pausa'?'RIFORNIMENTO':ord.length?ord.map(k=>ORDINI[k].nome).join(' + '):onda%5===0?(DF.capi>1?'I DIRETTORI':'IL DIRETTORE'):'DIFENDI IL SETTORE';
    $('via').hidden = stato!=='attesa' || avvioT<=3;
    $('progresso').style.transform='scaleX('+ Math.min(1,Math.max(0,stato==='ondata'?uccisi/Math.max(1,daFare):stato==='attesa'?avvioT/60:prossimaT/OGNI)) +')';
    $('serie').textContent = caricaSerie>0 ? '×'+serieLuce+'  /  '+caricaSerie.toFixed(1)+' s  ·  '+(3-serieLuce%3)+' al bonus' : '';
    $('restano').textContent = stato === 'ondata' ? `restano ${Math.max(0, daFare - uccisi)} · la prossima fra ${mmss(prossimaT)}` : stato === 'pausa' ? `la prossima ondata fra ${mmss(prossimaT)} · compra, costruisci` : stato === 'attesa' ? `la prima ondata fra ${mmss(avvioT)}` : '';
    const inm = ORDINE_D.filter(k => inv[k] > 0).map(k => NOMI_D[k].split(' ')[0] + ' ' + inv[k]).join(' · ');
    $('costr').innerHTML = (scelta ? `costruisci: <b style="color:#8aff6a">${NOMI_D[scelta]}</b> ×${inv[scelta]}<br><span style="opacity:.7">${telefono ? 'METTI · COSTRUISCI cambia' : 'V metti · B cambia'}</span>` : (inm ? `<span style="opacity:.75">${inm}</span><br><span style="opacity:.55">${telefono ? 'COSTRUISCI per sceglierne uno' : 'B costruisci'}</span>` : ''));
    $('lamp').textContent = lampadeN + ' LAMPADE'; $('ucc').textContent = 'spenti ' + uccisiTot;
    $('rec').textContent = (delGiorno ? 'del giorno · ' : '') + `record: ondata ${record.onda} · ${record.uccisi} spenti`;
  }
  function annuncia(t1, t2, dur = 3) { $('annT').textContent = t1; $('annS').textContent = t2 || ''; const el = $('annuncio'); el.style.opacity = 1; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = 0; }, dur * 1000); }
  function guadagno(testo) { const el = $('punto'); el.textContent = testo; el.style.transition = 'none'; el.style.opacity = 1; el.style.top = '58%'; requestAnimationFrame(() => { el.style.transition = 'opacity .9s, top .9s'; el.style.opacity = 0; el.style.top = '54%'; }); }
  function nuovaOnda() {
    const resto = stato === 'ondata' ? Math.max(0, daFare - fatti) : 0;   // quelli che non sono ancora arrivati si sommano ai nuovi
    serieLuce = caricaSerie = 0;
    onda++; DF = difficolta(onda); OGNI = DF.ogni; ord = ordini(onda, r); stato = 'ondata';
    const st6 = studia(onda, { torrette: difese.filter(o => o.tipo === 'torretta').length, robot: difese.filter(o => o.tipo === 'robot').length, vedetta: S6.vedetta, fermo: S6.fermo }); razze = st6.P; S6.vedetta = S6.fermo = 0; if (st6.detto) setTimeout(() => { if (attiva_) nota(st6.detto, 5); }, 11000);
    daFare = Math.round(DF.quanti * (ha('sciame') ? ORDINI.sciame.quanti : 1)) + resto; fatti = 0; uccisi = 0; spawnT = 2.5; prossimaT = OGNI; capiT = 0;
    ord.forEach((k, i) => setTimeout(() => { if (attiva_ && ord.includes(k)) { annuncia(ORDINI[k].nome, ORDINI[k].desc, 3.6); say('ordine della ditta: ' + ORDINI[k].nome.toLowerCase() + '. ' + ORDINI[k].desc); if (k === 'buio') { suono('zap', 1); suono('tonfo', 0.6); } } }, 3300 + i * 3900));
    annuncia('ONDATA ' + onda, 'WAVE ' + onda); suono('onda');
    const nuovi = Object.values(TIPI).filter(t => t.dal === onda); if (nuovi.length && onda > 1) setTimeout(() => say('arriva ' + nuovi[0].nome), 2500);
    obiettivoB = null; cedeDetto = false;
    { const cand = basi.filter(b => !b.principale && b.attiva); if (cand.length && onda >= 2 && (ha('demolitori') || r() < Math.min(0.95, 0.65 + Math.max(0, onda - 5) * 0.03))) { obiettivoB = cand[(r() * cand.length) | 0]; const nm = obiettivoB.nome.replace(/^il /, 'al '); setTimeout(() => { if (attiva_ && obiettivoB) { annuncia('ATTACCO', 'stanno andando ' + nm, 3.5); say('stanno andando ' + nm + '. difendilo'); } }, 3600); } }
    if (onda % 5 === 0) { bossT = 7; capiT = DF.capi - 1; setTimeout(() => { if (attiva_) say(DF.capi > 1 ? 'passi pesanti, dietro i muri. sono ' + (DF.capi > 2 ? 'in tre' : 'in due') : 'un passo pesante, dietro i muri. la Lucidus manda il direttore'); }, 3200); }   // ogni cinque ondate, il capo
    sacca.via = false; sacca.gr.visible = true;
    if(onda>1 && spotTV.filter(o=>!o.rotto).length<2){
      const guasto=spotTV.find(o=>o.rotto); if(guasto)riparaTV(guasto);
    }
    aggiornaHud();
  }
  function fineOnda() { if (onda >= 2 && !A.armi.balestra.presa) A.prendi('balestra'); serieLuce = caricaSerie = 0; stato = 'pausa'; obiettivoB = null; pausaT = 16; annuncia('ONDATA ' + onda, 'superata · la prossima arriva fra ' + mmss(prossimaT), 3); suono('fine', 0.8); lampadeN += onda * 2; guadagno('+' + onda * 2 + ' lampade · ondata superata'); aggiornaHud(); setTimeout(sussurraFilamento, 4500); setTimeout(() => { if (attiva_ && stato === 'pausa' && !A.morto) apriPotenziamenti(); }, 1800); }
  // il labirinto del giorno: lo stesso per tutti, oggi; ha il suo record
  let delGiorno = false;
  const oggi = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const semeGiorno = () => { let h = 2166136261; for (const ch of 'lucidus-' + oggi()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return 1 + ((h >>> 0) % 2147483000); };
  const chiaveRec = () => delGiorno ? RECORD + '-giorno-' + oggi() : RECORD;
  const leggiRecord = () => { record = { onda: 0, uccisi: 0 }; try { record = Object.assign(record, JSON.parse(localStorage.getItem(chiaveRec())) || {}); } catch (e) { } };
  const salvaRecord = () => { if (onda > record.onda || (onda === record.onda && uccisiTot > record.uccisi)) { record = { onda, uccisi: uccisiTot }; try { localStorage.setItem(chiaveRec(), JSON.stringify(record)); } catch (e) { } } };
  function cambiaLabirinto(giorno) {
    if (giorno === delGiorno) return;
    salvaRecord(); versa(); delGiorno = giorno; leggiRecord(); nuovaPartita();
    const e = entry; ctx.viaggio.place(e.pos, Math.atan2(-(e.look[0] - e.pos[0]), -(e.look[2] - e.pos[2])), -0.05);
    annuncia(giorno ? 'IL LABIRINTO DEL GIORNO' : 'UN LABIRINTO NUOVO', giorno ? oggi() + ' · lo stesso per tutti, fino a mezzanotte' : 'ogni partita, muri diversi', 4);
  }
  const hubCielo = []; for (let id = 0; id < QN * QN; id++) { hub.cielo.getMatrixAt(id, Mx); hubCielo.push(Mx.clone()); }
  const hubFatte = new Set(hub.fatte);
  // l'atrio torna com'era: i mobili rotti, la merce caduta, i carrelli spinti, la plafoniera
  function ripristinaHub() {
    let rifai = false;
    hub.mobili.forEach(o => { if (!o.via) { o.hp = o.hp0; o.ferito = false; return; } o.via = false; o.hp = o.hp0; o.ferito = false; o.cols.forEach(c => hub.col.push(c)); o.extra.forEach(m => { m.visible = true; }); rifai = true; });
    if (rifai) hub.bk.forEach(b => { if (b.geos) faiSecchio(hub, b, null); });
    (hub.prodotti || []).forEach(q => { if (q.via && q.m) { q.via = false; q.m.setMatrixAt(q.k, q.mx); q.m.instanceMatrix.needsUpdate = true; } });
    hub.casse.forEach(o => { if (o.via) { o.via = false; g.add(o.m); ostacoli.push(o.m); coperture.push(o.m); hub.col.push(o.cr); if (o.tipo !== "carrello") regCassa(o); } o.hp = o.S.hp; o.x = o.cr.x = o.x0; o.z = o.cr.z = o.z0; o.m.position.x = o.x0; o.m.position.z = o.z0; });
    const L = hub.luce; if (L && L.rotta) { L.rotta = false; L.m.visible = true; luci.push(L); ostacoli.push(L.m); }
  }
  function nuovaPartita() {
    serieLuce = caricaSerie = miglioreSerie = 0;
    nemici.forEach(n => g.remove(n.g)); nemici.length = 0;
    lampade.forEach(o => g.remove(o.gr)); lampade.length = 0; lasciate.forEach(o => g.remove(o.gr)); lasciate.length = 0; proiettili.forEach(o => g.remove(o.m)); proiettili.length = 0;
    // un labirinto nuovo
    SEME = delGiorno ? semeGiorno() : 1 + ((Math.random() * 2147483000) | 0);
    [...celle.values()].forEach(ce => { if (!ce.hub) scaricaCella(ce); });
    hub.lati.forEach(L => smontaLato(L)); lati.clear(); cadute.clear(); casseRotte.clear(); visti.clear(); mobRotti.clear(); posSciolti.clear(); neonRotti.clear(); ripristinaHub();
    hub.lati = [lato('E', 0, 0), lato('E', -1, 0), lato('S', 0, 0), lato('S', 0, -1)]; hub.lati.forEach(L => { L.ref = 1; costruisciLato(L); });
    hubCielo.forEach((m, id) => hub.cielo.setMatrixAt(id, m)); hub.cielo.instanceMatrix.needsUpdate = true; hub.fatte = new Set(hubFatte); cadute.set(hub.key, hub.fatte);
    for (let i = 0; i < NBUCHI; i++) { buchi.setMatrixAt(i, ZERO); bPos[i].set(0, -99, 0); } buchi.instanceMatrix.needsUpdate = true;
    Object.keys(pot).forEach(k => { delete pot[k]; }); vampN = 0; batteria = 100; elitiViste.clear();
    onda = 0; DF = difficolta(0); OGNI = DF.ogni; ord = []; razze = {}; capiT = 0; risorgono.length = 0; S6.vedetta = S6.fermo = 0; ordine = 'segui'; Object.keys(comprati).forEach(k => { delete comprati[k]; }); stato = 'attesa'; avvioT = 60; prossimaT = 0; uccisi = 0; uccisiTot = 0; lampadeN = 0; fatti = 0;
    difese.slice().forEach(o => togliD(o, false)); versB = true; sopra = null; inAlto = 0; spintaT = 0; pulisciPavimento(); lamiere.forEach(m => { g.remove(m); m.dispose(); }); lamiere.length = 0; Object.keys(inv).forEach(k => { inv[k] = 0; }); inv.sacchi = 3; inv.mattoni = 8; scelta = null;
    mappaSi = false; torciaGrande = false; torcia.angle = 0.5; torcia.distance = 14; mini.style.display = 'none'; apriMappa(false);
    Object.keys(A.armi).forEach(k => { A.armi[k].presa = false; delete A.armi[k].scorta; }); A.arma = null; A.stato = 'pronta';
    nelGioco.fucile.scorta = 16; nelGioco.revolver.scorta = 12;
    lampadeN = 8;
    for (const k of TRE) { Object.assign(A.armi[k], DOTE[k], { presa: true }); }   // le stesse tre armi del mondo fuori, pronte da subito; il resto si compra
    A.segrete('gioco2');   // quelle vinte qui, e l'occhio: arsenale.js
    A.impugna('mitra'); A.stato = 'cambio'; A.t = 0;
    raccolte.forEach(o => { o.via = false; o.gr.visible = true; });
    spotTV.forEach(o=>{if(o.rotto)riparaTV(o);});
    pcI = 0; pcJ = 0; visti.add(KC(0, 0)); centraCampo();
    bossT = -1; bossN = null; bossVita = null; barraD.style.display = 'none'; versato = false; obiettivoB = null;
    applicaSblocchi(); nuovoReliquiario(true);
    A.hud(); aggiornaHud();
  }

  /* ---- LE MANI (mischia.js): l'omino lampadina si afferra, si strappa in due, si spinge, si lancia.
     Il bruto no: pesa troppo, al massimo lo smuovi. Il kamikaze lanciato scoppia dove cade; strappato, scoppia in mano ---- */
  const PRENDE = { caccia: 1, attacca: 1, lancia: 1, sfonda: 1 };
  const libero2 = (x, z) => !solido(x, z, 0.22);
  const prendibile = n => !n.morto && !n.via && !n.preso && !n.volo && n.stato in PRENDE && !((n.su || 0) > 0.3) && !(n.scavalca > 0) && !(n.giu > 0.3) && n.busto.parent === n.anca;
  const prese2 = {
    libero: libero2, terra: () => 0,
    cerca(o, f, R) {
      let best = null, bd = R;
      for (const n of nemici) {
        if (!prendibile(n) || n.tipo === 'bruto') continue;
        const p = n.g.position, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
        if (d > bd || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.45)) continue;
        best = n; bd = d;
      }
      return best && { chi: best, d: bd };
    },
    afferra(n) { n.preso = true; n.spinta = null; n.aTerra = 0; n.giu = 0; n.stato = 'caccia'; n.attT = 0; n.g.position.y = 0; n.g.rotation.x = 0; n.g.rotation.z = 0; suono('urlo', 0.7); return true; },
    radice: n => n.g, fianchi: n => 0.95 * n.g.scale.y,
    vivo: n => !n.morto && n.busto.parent === n.anca,
    posa(n, t, dt, k) {
      const f = t * (10 + k * 5) + n.ph;
      n.gm.forEach((L, i) => { if (L.via) return; L.an.rotation.x = -0.45 + Math.sin(f + i * 2.4) * 0.75; L.gin.rotation.x = 0.7 + Math.sin(f * 1.3 + i) * 0.55; });
      n.br.forEach((b, i) => { if (b.via) return; b.sp.rotation.x = -1.6 + Math.sin(f * 0.9 + i * 3) * 0.7; b.sp.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(f * 1.4 + i) * 0.2); b.gom.rotation.x = -0.7 + Math.sin(f * 1.7 + i) * 0.45; });
      n.busto.rotation.x = 0.12 + Math.sin(f * 0.7) * 0.14; n.collo.rotation.x = -0.35 + Math.sin(f * 1.1) * 0.3;
      n.fl = Math.random() < 0.2 ? 0.2 : 1; n.vm.emissiveIntensity = 1.9 * n.fl;   // la lampadina sfarfalla dalla paura
    },
    lascia(n) { n.preso = false; n.volo = false; n.g.rotation.x = 0; n.g.rotation.z = 0; n.g.position.y = 0; n.stordito = 0.3; },
    strappa(n, lato, av) {
      const sopra = n.busto, sotto = n.anca;
      sopra.getWorldPosition(tmp); g.worldToLocal(tmp); const pl = tmp.clone();
      [sopra, sotto].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.via = true; }));
      const c1 = new THREE.Mesh(GE.bacino, tumoreM); c1.scale.set(0.9, 0.35, 0.7); sopra.add(c1);
      const c2 = new THREE.Mesh(GE.bacino, tumoreM); c2.scale.set(0.9, 0.35, 0.7); c2.position.y = 0.04; sotto.add(c2);
      g.attach(sopra); g.attach(sotto);
      E.lancia(sopra, V3(lato.x * 3.4 + av.x * 1.2, 2.8, lato.z * 3.4 + av.z * 1.2), V3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, 7), false);
      E.lancia(sotto, V3(-lato.x * 3 + av.x * 1.2, 1.9, -lato.z * 3 + av.z * 1.2), V3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, -6), false);
      sparsi.push({ o: sopra, t: 14 }, { o: sotto, t: 14 });
      n.moncherini.push({ o: sopra, pos: V3(0, 0, 0), t: 5 }, { o: sotto, pos: V3(0, 0.05, 0), t: 5 });
      E.emetti(pl, V3(0, 1, 0), 120, 4.6, INCHIOSTRO, 1.8); E.emetti(pl, av, 40, 3.2, INCHIOSTRO, 1.2); macchia(pl.x, pl.z, 1.4);
      suono('urlo', 1); suono('tonfo', 0.8); A.suono('taglio', 1); A.suono('osso', 0.8);
      n.preso = false; n.g.rotation.x = 0; n.g.rotation.z = 0; n.g.position.y = 0;
      muore(n, av, false); n.cade = 10;   // il fusto e' vuoto: niente caduta
    },
    vola(n) { n.preso = false; n.volo = true; },
    atterra(n, vel, dir, muro) {
      n.volo = false; n.g.position.y = 0; n.g.rotation.x = 0; n.g.rotation.z = 0;
      suono('tonfo', 1); tmp.copy(n.g.position); tmp.y = 0.4; E.emetti(tmp, V3(0, 1, 0), 24 + vel * 3 | 0, 2.2, INCHIOSTRO, 1.4); macchia(n.g.position.x - dir.x * 0.5, n.g.position.z - dir.z * 0.5, 0.6);
      n.vita -= muro ? 1.5 + vel * 0.4 : vel * 0.2; if (n.tipo === 'kamikaze') n.vita = 0;
      if (n.vita <= 0) muore(n, dir, false); else { n.aTerra = 1.8; n.giu = 0.9; n.g.rotation.x = -1.3; }
    },
    spingi(o, f, R, forza) {
      let quanti = 0;
      for (const n of nemici) {
        if (!prendibile(n) && !(n.stato === 'innesco' && !n.morto && !n.preso && !n.volo)) continue;   // il kamikaze che sta per scoppiare: spingilo via
        const p = n.g.position, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
        if (d > R || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.35)) continue;
        const v = forza * (1.15 - 0.45 * d / R) * (n.tipo === 'bruto' ? 0.3 : n.quattro ? 0.6 : 1), w2 = d > 0.3 ? 0.5 : 0, ux = dx / (d || 1) * w2 + f.x * (1 - w2), uz = dz / (d || 1) * w2 + f.z * (1 - w2), ul = Math.hypot(ux, uz);
        n.spinta = { x: ux / ul * v, z: uz / ul * v, cade: Math.random() < 0.55 || d < 1 }; if (n.stato === 'attacca') n.stato = 'caccia';
        quanti++;
      }
      return quanti;
    },
    urta(x, z, r2, dir, forza, escl) {
      let si = false;
      for (const n of nemici) {
        if (n === escl || !prendibile(n) || n.spinta) continue;
        if (Math.hypot(n.g.position.x - x, n.g.position.z - z) > r2 + 0.35) continue;
        n.spinta = { x: dir.x * Math.max(3, forza * 0.7) * (n.tipo === 'bruto' ? 0.3 : 1), z: dir.z * Math.max(3, forza * 0.7) * (n.tipo === 'bruto' ? 0.3 : 1), cade: n.tipo !== 'bruto' }; n.vita -= 0.5; si = true;
      }
      return si;
    }
  };
  /* ================= IL DIRETTORE, IL FILAMENTO D'ORO, IL CONTO =================
     · ogni cinque ondate arriva IL DIRETTORE: un bruto gigante col globo verde e la corona di
       lampadine. entra sfondando un muro, il controsoffitto gli cade intorno; ogni tanto la testa
       si gonfia di luce e scoppia: se ti vede, ti acceca e ti brucia (nasconditi dietro un muro).
       a meta' chiama le schegge. spento, lascia una pioggia di lampade e ne versa sul conto.
     · nel profondo del labirinto (dove e' carne) brilla IL FILAMENTO D'ORO: lo prendi passandoci
       sopra. lampade, vita piena, lampade sul conto. poi ce n'e' un altro, ancora piu' giu'.
     · IL CONTO (missioni.js, lo stesso dello sportello in citta'): resta fra una partita e l'altra.
       quando muori (o esci) ci va meta' di quello che hai guadagnato, piu' due lampade per ondata.
       con il conto l'uomo lanterna vende gli SBLOCCHI: per sempre, ogni partita parte piu' forte.
     Niente tele del registro qui: la cottura non si sposta. ================= */
  const SBLOCCHI = [
    { id: 'tasche', nome: 'Tasche larghe', desc: 'ogni partita cominci con 20 lampade, non 8', prezzo: 30 },
    { id: 'cantiere', nome: 'Il cantiere', desc: 'ogni partita: +6 sacchi, +16 mattoni e una torretta', prezzo: 35 },
    { id: 'torcia', nome: 'La torcia grande', desc: 'ogni partita cominci con la torcia grande', prezzo: 40 },
    { id: 'pistola', nome: 'La katana di scorta', desc: 'ogni partita cominci anche con la katana', prezzo: 45 },
    { id: 'mappa', nome: 'La mappa del commesso', desc: 'ogni partita cominci con la mappa', prezzo: 50 },
    { id: 'drone', nome: 'Il drone fedele', desc: 'ogni partita un drone ti segue da subito', prezzo: 90 }
  ];
  let lampadeInizio = 8, versato = false;
  function applicaSblocchi() {
    const S2 = leggiConto().sblocchi;
    if (S2.tasche) lampadeN = 20;
    lampadeInizio = lampadeN;
    if (S2.cantiere) { inv.sacchi += 6; inv.mattoni += 16; inv.torretta += 1; }
    if (S2.torcia) { torciaGrande = true; torcia.angle = 0.72; torcia.distance = 22; }
    if (S2.mappa) { mappaSi = true; mini.style.display = 'block'; }
    if (S2.pistola && A.armi.katana) A.armi.katana.presa = true;   // il nome resta 'pistola': chi l'aveva gia' presa si ritrova la katana
    if (S2.drone) setTimeout(() => { if (attiva_ && !difese.some(o => o.tipo === 'drone')) schiera('drone'); }, 1500);
  }
  // a fine partita: meta' del guadagno, piu' due lampade per ondata (una volta sola per partita)
  function versa() {
    if (versato) return 0; versato = true;
    const q = Math.floor(Math.max(0, lampadeN - lampadeInizio) / 2) + onda * 2;
    if (q <= 0) return 0;
    const c = leggiConto(); c.lampade += q; scriviConto(c); return q;
  }
  function disegnaConto(el) {
    const CO = leggiConto();
    let h = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;padding:9px 12px;border:1px solid rgba(255,216,144,.4);background:linear-gradient(90deg,rgba(255,200,80,.1),rgba(255,200,80,.02))"><span><b style="color:#ffd890;letter-spacing:.14em">IL CONTO LUCIDUS</b> <span style="opacity:.65;font-size:11.5px">· resta fra una partita e l'altra · gli sblocchi sono per sempre</span></span><span style="display:flex;gap:10px;align-items:center"><b style="color:#ffd890;font-size:16px">${CO.lampade} sul conto</b><button data-ritira style="font:600 12px Inconsolata,Consolas,monospace;color:#ffe9b0;background:rgba(255,200,80,.1);border:1px solid rgba(255,216,144,.5);padding:6px 10px;cursor:${CO.lampade >= 10 ? 'pointer' : 'default'};opacity:${CO.lampade >= 10 ? 1 : 0.4};touch-action:manipulation">ritira 10</button></span></div>`;
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:7px;margin-top:7px">';
    SBLOCCHI.forEach(sb => {
      const mio = !!CO.sblocchi[sb.id], caro = CO.lampade < sb.prezzo;
      h += `<button data-sb="${sb.id}" style="text-align:left;font:12.5px Inconsolata,Consolas,monospace;color:#f0e8d0;background:${mio ? 'rgba(255,200,80,.14)' : 'rgba(255,255,255,.03)'};border:1px solid ${mio ? 'rgba(255,216,144,.7)' : 'rgba(255,216,144,.25)'};padding:8px 11px;cursor:${mio ? 'default' : 'pointer'};touch-action:manipulation;display:flex;flex-direction:column;gap:2px"><span style="display:flex;justify-content:space-between;gap:8px"><b>${mio ? '★ ' : ''}${sb.nome}</b><span style="color:${mio ? '#ffd890' : caro ? '#c46a5a' : '#ffd890'}">${mio ? 'tuo' : sb.prezzo + ' dal conto'}</span></span><span style="opacity:.65;font-size:11px">${sb.desc}</span></button>`;
    });
    el.innerHTML = h + '</div>';
    el.querySelectorAll('[data-sb]').forEach(b => b.addEventListener('click', () => compraSblocco(SBLOCCHI.find(s => s.id === b.dataset.sb))));
    el.querySelector('[data-ritira]').addEventListener('click', () => { const c = leggiConto(); if (c.lampade < 10) { suono('no'); voce('il conto è vuoto. bzz'); return; } c.lampade -= 10; scriviConto(c); lampadeN += 10; lampadeInizio += 10; suono('cassa'); voce('dieci lampade dal conto. spendile bene'); disegnaNegozio(); aggiornaHud(); });
  }
  function compraSblocco(sb) {
    const c = leggiConto();
    if (c.sblocchi[sb.id]) { voce('è già tuo. per sempre. bzz'); return; }
    if (c.lampade < sb.prezzo) { suono('no'); voce('sul conto ne mancano ' + (sb.prezzo - c.lampade) + '. il conto si riempie a fine partita, coi direttori e coi filamenti d\'oro'); return; }
    c.lampade -= sb.prezzo; c.sblocchi[sb.id] = true; scriviConto(c); suono('cassa'); suono('onda', 0.4);
    voce(sb.nome.toLowerCase() + ': da adesso, ogni partita. la Lucidus non dimentica');
    disegnaNegozio();
  }

  // ---- il direttore ----
  const coronaM = new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false }), spentaCM = new THREE.MeshStandardMaterial({ color: 0x3a3a30, roughness: 0.4 });
  const fasciaM = new THREE.MeshStandardMaterial({ color: 0x1e7a1a, emissive: 0x0a3a08, roughness: 0.5 });
  let bossT = -1, bossN = null, bossVita = null;
  function vestiDirettore(n) {
    n.tipo = 'bruto'; n.boss = true;   // si comporta da bruto (sfonda i muri, non lo afferri), ma e' il capo
    { const k = DF.capo * (DF.capi > 1 ? 0.75 : 1); n.vita = n.vitaMax = (40 + onda * 6) * k; n.testaHp = n.testaMax = (22 + onda * 2.4) * k; }
    n.vel = 1.05 + Math.min(onda, 20) * 0.015;
    n.scala = 1.5; n.g.scale.set(1.5 * 1.14, 1.5, 1.5 * 1.14);
    // la corona: otto lampadine piccole su un anello, sopra il globo; gira piano
    const cor = new THREE.Group(); cor.position.y = n.hb + 0.2; n.testa.add(cor);
    const an = new THREE.Mesh(GE.gabbia, ferroM); an.rotation.x = Math.PI / 2; an.scale.set(0.72, 0.72, 2.2); an.raycast = () => { }; cor.add(an);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, b = new THREE.Mesh(GE.mano, coronaM); b.scale.set(0.85, 1.3, 0.85); b.position.set(Math.cos(a) * 0.155, 0.06, Math.sin(a) * 0.155); b.raycast = () => { }; cor.add(b); }
    n.corona = cor;
    // la fascia della Lucidus, di traverso sul petto
    const fa = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 4, 20), fasciaM); fa.position.y = 0.3; fa.rotation.set(Math.PI / 2, 0.62, 0); fa.scale.set(1.3, 0.78, 1); fa.raycast = () => { }; n.busto.add(fa);
    n.alone.scale.setScalar(1.6);
    n.lampoT = 6 + r() * 3; n.carica = 0; n.chiamato = false; n.tileT = 0;
  }
  const barraD = document.createElement('div');
  barraD.className = 'g2-boss';   // sul telefono (la regola nello <style> del hud) scende sotto il titolo dell'ondata
  barraD.style.cssText = `position:absolute;left:50%;top:max(104px,calc(env(safe-area-inset-top) + 104px));transform:translateX(-50%);width:min(520px,72vw);display:none;text-align:center;text-shadow:0 0 6px #000`;
  barraD.innerHTML = '<div style="font:900 clamp(15px,2.2vw,21px)/1 \'Arial Black\',Inconsolata,sans-serif;letter-spacing:.16em;color:#a8ff7a;text-shadow:0 0 14px rgba(120,255,80,.6),0 2px 6px #000">IL DIRETTORE</div><div style="position:relative;height:9px;margin:6px 0 4px;background:rgba(6,16,6,.85);border:1px solid rgba(150,255,120,.55);box-shadow:0 0 16px rgba(120,255,80,.35);overflow:hidden"><div data-b="v" style="position:absolute;inset:0;transform-origin:0 50%;background:linear-gradient(90deg,#1a6a10,#8aff4a 70%,#f0ffc0);transition:transform .15s"></div></div><div style="font-size:11px;letter-spacing:.06em;opacity:.78">mira al globo · quando si gonfia di luce, mettiti dietro un muro</div>';
  hud.appendChild(barraD);
  const vB = barraD.querySelector('[data-b="v"]');
  // il lampo: tutto bianco-verde per un attimo, poi si spegne piano
  const lampoEl = document.createElement('div'); lampoEl.style.cssText = 'position:fixed;inset:0;z-index:12;pointer-events:none;background:radial-gradient(circle at 50% 45%,#fbfff4,#d8ffc0 45%,rgba(170,255,130,.88));opacity:0';
  document.body.appendChild(lampoEl);
  function flash(k) { lampoEl.style.transition = 'none'; lampoEl.style.opacity = String(0.86 * k); void lampoEl.offsetWidth; lampoEl.style.transition = 'opacity 1.7s cubic-bezier(.2,.7,.3,1)'; lampoEl.style.opacity = '0'; }
  function spawnaDirettore() {
    if (nemici.filter(q => q.boss && !q.morto).length >= DF.capi) return;
    const n = spawna('direttore'); if (!n) { bossT = 1.5; return; }   // nessun posto buono adesso: riprova fra poco
    bossN = n; bossT = capiT > 0 ? 11 : -1; capiT = Math.max(0, capiT - 1); daFare++; fatti++;   // conta come uno dell'ondata: finche' c'e' lui, l'ondata non finisce
    if (bossVita) { n.vita = Math.min(n.vitaMax, bossVita[0]); n.testaHp = Math.min(n.testaMax, bossVita[1]); if (n.testaHp < n.testaMax) n.crepa.visible = true; bossVita = null; }
    else { annuncia('IL DIRETTORE', 'la Lucidus manda il capo', 3.5); suono('onda',.6); flash(0.45); scuoti(1); }
    barraD.style.display = 'block'; suono('ruggito', 1); suono('muro', 0.8);
  }
  function aggiornaDirettore(n, dt, dP, cam, t) {
    const p = n.g.position;
    // il controsoffitto non lo regge: dove passa, le piastrelle cadono
    n.tileT -= dt;
    if (n.tileT <= 0) { n.tileT = 0.3 + r() * 0.3; const ce = celle.get(KC(Math.round(p.x / C), Math.round(p.z / C))); if (ce && ce.cielo) { const a = Math.floor((p.x - (ce.cx - QN * QS / 2)) / QS + (r() - 0.5) * 2.4), b = Math.floor((p.z - (ce.cz - QN * QS / 2)) / QS + (r() - 0.5) * 2.4); if (a >= 0 && b >= 0 && a < QN && b < QN) cadePiastrella(ce, a * QN + b, V3((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6)); } }
    n.corona.rotation.y += dt * 0.7;
    // il lampo: si ferma, la testa si gonfia di luce (1.2 s); se ti vede quando scoppia, ti acceca
    if (n.carica > 0) {
      n.carica += dt; const k = Math.min(1, n.carica / 1.2);
      n.vm.emissiveIntensity = 1.9 * (1 + k * 3) + Math.sin(t * 50) * k; n.aM.opacity = 1; n.alone.scale.setScalar(1.6 + k * 3.2); n.stordito = 0.05;
      if (n.carica >= 1.2) {
        n.carica = 0; n.alone.scale.setScalar(1.6); n.lampoT = 7 + r() * 5; suono('zap', 1); suono('vetro', 0.4);
        if (dP < 24 && vede(p.x, p.z, cam.x, cam.z) && !A.morto) { ferisci((9 + Math.min(10, onda * 0.6)) * DF.danno); flash(1); ctx.viaggio.st.pitch += (r() - 0.5) * 0.05; if (!n.detto) { n.detto = true; say('il direttore ti si accende addosso: quando si gonfia di luce, mettiti dietro un muro'); } }
        else flash(dP < 24 ? 0.22 : 0);
      }
    } else if (n.stato === 'caccia') { n.lampoT -= dt; if (n.lampoT <= 0 && dP < 18 && n.vedi && !n.testaRotta) { n.carica = 0.001; suono('bzz', 1); } }
    // a meta' chiama i suoi: tre schegge
    if (!n.chiamato && (n.vita / n.vitaMax < 0.5 || n.testaHp / n.testaMax < 0.5)) {
      n.chiamato = true; suono('ruggito', 1); say('il direttore chiama i suoi: le schegge');
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, x = p.x + Math.cos(a) * 1.5, z = p.z + Math.sin(a) * 1.5; if (!solido(x, z, 0.25)) { const s2 = nuovoNemico('scheggia', x, z); s2.furia = 3; daFare++; fatti++; } }
    }
  }
  function direttoreSpento(n) {
    bossN = nemici.find(q => q.boss && !q.morto && q !== n) || null; if (!bossN) barraD.style.display = 'none'; n.carica = 0;
    n.corona.traverse(m => { if (m.material === coronaM) m.material = spentaCM; });
    const p = n.g.position.clone(), q = 12 + onda * 2;
    const c = leggiConto(); c.lampade += q; c.direttori = (c.direttori || 0) + 1; scriviConto(c);
    lasciaVita(p.x + 0.7, p.z); lasciaColpi(p.x - 0.6, p.z + 0.5);
    for (let k = 0; k < 7; k++) setTimeout(() => { if (!attiva_) return; tmp.set(p.x + (r() - 0.5) * 1.8, 1 + r() * 2, p.z + (r() - 0.5) * 1.8); E.emetti(tmp.clone(), V3(0, 1, 0), 34, 3.2, COLORI.SCINTILLA, 1.9); suono('zap', 0.6); }, k * 170);
    flash(0.45); annuncia('DIRETTORE SPENTO', `+${q} lampade sul conto Lucidus`, 4.2); suono('fine', 1);
  }

  // ---- il filamento d'oro: nel profondo, sempre piu' giu' ----
  const RQ = { i: 0, j: 0, n: 0, attivo: false, gr: null, bulbo: null, al: null };
  const oroM = new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xffb040, emissiveIntensity: 2.4, roughness: 0.12, metalness: 0.2, toneMapped: false });
  const altareM = new THREE.MeshStandardMaterial({ color: 0x4a0c0e, roughness: 0.28, emissive: 0x1a0002 });
  const filoOroM = new THREE.MeshBasicMaterial({ color: 0xfff4d0, toneMapped: false });
  function nuovoReliquiario(daCapo) {
    if (daCapo) RQ.n = 0;
    if (RQ.gr) { g.remove(RQ.gr); RQ.gr = null; }
    const dist = 11 + RQ.n * 5, a = r() * Math.PI * 2;   // la stanza: a 11 stanze dall'atrio, poi 16, 21...
    RQ.i = Math.max(-dist, Math.min(dist, Math.round(Math.cos(a) * dist))); RQ.j = (dist - Math.abs(RQ.i)) * (Math.sin(a) < 0 ? -1 : 1);
    RQ.attivo = true;
  }
  function costruisciReliquiario() {
    let x = RQ.i * C, z = RQ.j * C;
    if (solido(x, z, 0.6)) { cerca: for (let rr = 0.6; rr < 3.4; rr += 0.5) for (let a = 0; a < 6.28; a += 0.55) { const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (!solido(px, pz, 0.6)) { x = px; z = pz; break cerca; } } }
    const gr = new THREE.Group(); gr.position.set(x, 0, z);
    // un altare di carne, i fili che salgono dal pavimento, e sospesa la lampadina d'oro
    const alt = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.56, 0.9, 12), altareM); alt.position.y = 0.45; gr.add(alt);
    const orlo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20), altareM); orlo.rotation.x = Math.PI / 2; orlo.position.y = 0.9; gr.add(orlo);
    const bulbo = new THREE.Mesh(GE.globo, oroM); bulbo.position.y = 1.55; bulbo.scale.set(1.15, 1.4, 1.15); gr.add(bulbo);
    const att = new THREE.Mesh(GE.attacco, attaccoM); att.position.y = 1.26; att.scale.setScalar(1.7); gr.add(att);
    const fil = new THREE.Mesh(GE.filo, filoOroM); fil.position.y = 1.58; fil.scale.setScalar(2.2); gr.add(fil);
    const al = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xffc060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); al.scale.setScalar(2.8); al.position.y = 1.55; gr.add(al);
    gr.traverse(o => { o.raycast = () => { }; if (o.isMesh) o.castShadow = hi; });
    g.add(gr); RQ.gr = gr; RQ.bulbo = bulbo; RQ.fil = fil; RQ.al = al;
  }
  function aggiornaReliquiario(dt, t, cam) {
    if (!RQ.attivo) return;
    const dc = Math.abs(pcI - RQ.i) + Math.abs(pcJ - RQ.j);
    if (!RQ.gr && dc <= 2 && celle.has(KC(RQ.i, RQ.j))) { costruisciReliquiario(); say('qualcosa d\'oro brilla, qui vicino'); }
    else if (RQ.gr && dc > 4) { g.remove(RQ.gr); RQ.gr = null; }
    if (!RQ.gr) return;
    const p = RQ.gr.position, k = 0.5 + 0.5 * Math.sin(t * 2.6);
    RQ.bulbo.position.y = 1.55 + Math.sin(t * 1.4) * 0.06; RQ.fil.position.y = RQ.bulbo.position.y + 0.03; RQ.al.position.y = RQ.bulbo.position.y;
    RQ.fil.rotation.y += dt * 3; oroM.emissiveIntensity = 1.8 + k * 1.6; RQ.al.material.opacity = 0.55 + k * 0.4; RQ.al.scale.setScalar(2.5 + k * 0.8);
    if (Math.random() < dt * 6) E.emetti(V3(p.x + (r() - 0.5) * 0.5, 1.2 + r() * 0.8, p.z + (r() - 0.5) * 0.5), V3(0, 0.6, 0), 1, 0.4, COLORI.SCINTILLA, 0.4);
    if (Math.hypot(cam.x - p.x, cam.z - p.z) < 1.1 && !A.morto) prendiReliquiario();
  }
  function prendiReliquiario() {
    const p = RQ.gr.position.clone(), n = RQ.n + 1, inTasca = 20 + n * 10, sulConto = 15 + n * 5;
    lampadeN += inTasca; A.vita = 100; A.hud();
    const c = leggiConto(); c.lampade += sulConto; c.filamenti = (c.filamenti || 0) + 1; scriviConto(c);
    E.emetti(V3(p.x, 1.5, p.z), V3(0, 1, 0), hi ? 70 : 40, 3.6, COLORI.SCINTILLA, 2.2); suono('cassa', 1); suono('onda', 0.5);
    annuncia('IL FILAMENTO D\'ORO', `+${inTasca} lampade · vita piena · +${sulConto} sul conto`, 4.5);
    say('il filamento d\'oro. ce n\'è un altro, ancora più giù');
    RQ.n++; nuovoReliquiario(false); aggiornaHud();
  }
  // senza mappa: ogni tanto qualcuno ti dice dov'e' (a fine ondata)
  function sussurraFilamento() {
    if (!attiva_ || !RQ.attivo) return;
    const di = RQ.i - pcI, dj = RQ.j - pcJ, d = Math.abs(di) + Math.abs(dj); if (d < 2) return;
    const nord = dj < -Math.abs(di) * 0.4 ? 'nord' : dj > Math.abs(di) * 0.4 ? 'sud' : '', est = di > Math.abs(dj) * 0.4 ? 'est' : di < -Math.abs(dj) * 0.4 ? 'ovest' : '';
    say(`nel profondo brilla il filamento d'oro: a ${nord && est ? nord + '-' + est : nord || est}, a ${d} stanze da qui` + (mappaSi ? ' (il rombo d\'oro sulla mappa)' : ''));
  }

  // ---- la pagina del menu (Esc): la partita, il conto, gli sblocchi ----
  ctx.menuZona = ctx.menuZona || {};
  ctx.menuZona.gioco2 = (ctx.menuZona.gioco2 || []).filter(p => p.id !== 'conto' && p.id !== 'basi' && p.id !== 'giorno').concat([{
    id: 'conto', nome: 'conto e sblocchi',
    riassunto: () => `<p>${onda ? 'ondata ' + onda : 'la prima ondata deve ancora arrivare'} · ${uccisiTot} spenti · ${lampadeN} lampade in tasca</p><p style="opacity:.6">sul conto Lucidus: ${leggiConto().lampade} lampade · record: ondata ${record.onda}</p>`,
    disegna(el) {
      const CO = leggiConto();
      let h = `<h2>Il conto Lucidus</h2><p>le lampade sul conto restano fra una partita e l'altra. quando ti spengono (o esci) ci va metà di quello che hai guadagnato, più due lampade per ogni ondata. le versano anche il direttore e il filamento d'oro. si spendono dall'uomo lanterna, per gli sblocchi, o allo sportello in città.</p><p><b style="color:#ffd890">${CO.lampade} lampade sul conto</b> · direttori spenti: ${CO.direttori || 0} · filamenti d'oro: ${CO.filamenti || 0}</p><h3>gli sblocchi (per sempre)</h3>`;
      SBLOCCHI.forEach(sb => { h += `<p>${CO.sblocchi[sb.id] ? '★' : '·'} <b style="color:#f4ecd8">${sb.nome}</b> — ${sb.desc} <span style="opacity:.6">(${CO.sblocchi[sb.id] ? 'tuo' : sb.prezzo + ' dal conto'})</span></p>`; });
      h += `<h3>il direttore</h3><p>ogni cinque ondate. entra sfondando un muro. mira al globo; quando la testa si gonfia di luce, mettiti dietro un muro. a metà chiama le schegge.</p><h3>il filamento d'oro</h3><p>nel profondo del labirinto, dove i muri sono carne. passaci sopra: lampade, vita piena, lampade sul conto. poi ce n'è un altro, più giù.</p>`;
      el.innerHTML = h;
    }
  }, {
    id: 'giorno', nome: 'il labirinto del giorno',
    riassunto: () => `<p>${delGiorno ? 'stai giocando il labirinto di oggi' : 'un labirinto a caso'} · record di oggi: ondata ${(() => { try { return (JSON.parse(localStorage.getItem(RECORD + '-giorno-' + oggi())) || {}).onda || 0; } catch (e) { return 0; } })()}</p>`,
    disegna(el) {
      let rg = { onda: 0, uccisi: 0 }; try { rg = Object.assign(rg, JSON.parse(localStorage.getItem(RECORD + '-giorno-' + oggi())) || {}); } catch (e) { }
      el.innerHTML = `<h2>Il labirinto del giorno</h2><p>ogni giorno la Lucidus costruisce un labirinto solo: gli stessi muri, le stesse stanze, la stessa carne in fondo. fino a mezzanotte. ha il suo record, separato da quello di sempre.</p><p><b style="color:#ffd890">${oggi()}</b> · record di oggi: ondata ${rg.onda} · ${rg.uccisi} spenti</p><p>${delGiorno ? 'ci sei dentro adesso.' : 'adesso giochi un labirinto a caso.'} cambiare ricomincia la partita (quello che hai guadagnato va sul conto, come quando ti spengono).</p><p><button data-g="si" style="font:600 14px Inconsolata,Consolas,monospace;padding:10px 16px;background:#2a1a06;color:#ffd890;border:1px solid #ffd89088;cursor:pointer">${delGiorno ? 'torna al labirinto a caso' : 'entra nel labirinto di oggi'}</button></p>`;
      el.querySelector('[data-g="si"]').addEventListener('click', e => { e.stopPropagation(); const v = !delGiorno; if (ctx.menu) ctx.menu.chiudi(true); setTimeout(() => cambiaLabirinto(v), 60); });
    }
  }, {
    id: 'basi', nome: 'le basi',
    riassunto: () => { const n = basi.filter(b => !b.principale).length; return `<p>${n ? n + (n > 1 ? ' basi' : ' base') + ' oltre l\'atrio' : 'solo l\'atrio: metti un generatore in un\'altra stanza'}</p>`; },
    disegna(el) {
      let h = `<h2>Le basi</h2><p>la base è dove c'è un generatore: la stanza (e quelle aperte accanto) si scalda, le torrette hanno la corrente, i nemici bruciano. le ondate scelgono una base da prendere e lo dicono. il generatore rotto si ripara tenendo premuto ${telefono ? 'METTI' : 'V'} mentre lo guardi. i robot sorveglianti fanno la guardia e ti portano le lampade.</p>`;
      basi.forEach(b => { const gen = b.gens[0], sv = difese.filter(q => q.tipo === 'sorvegliante' && q.baseKey === b.key).length, tr = difese.filter(q => q.tipo === 'torretta' && baseDi(q.x, q.z) === b).length; h += `<p><b style="color:${b.attiva ? '#ffb060' : '#ff5a4a'}">${b.principale ? 'l\'atrio (la base principale)' : b.nome}</b> — ${b.principale ? 'sempre accesa' : b.attiva ? 'accesa' + (gen ? ' · generatore ' + Math.round(100 * gen.hp / gen.max) + '%' : '') : 'AL BUIO: il generatore è rotto'} · sorveglianti ${sv} · torrette ${tr}${obiettivoB === b && stato === 'ondata' ? ' · <b style="color:#ff5a4a">SOTTO ATTACCO</b>' : ''}</p>`; });
      el.innerHTML = h;
    }
  }]);

  ctx.__lucidus = { nemici, nuovoNemico };   // per le prove (window.__kaoss.ctx)
  if (VE) {   // i muri e i pavimenti sopra la loro vernice, tutto il resto a seconda di che materia e'
    VE.vesti([...['atrio', 'studio', 'clinica', 'uffici', 'magazzino', 'crollo'].map(k => MURO[k]), mattM, pilM], 'parete', hi); VE.vesti(['atrio', 'studio', 'uffici', 'magazzino', 'crollo'].map(k => PAV[k]), 'pavimento', hi);
    VE.vesti([ferroM, plasticaM, plasticaB, pelleM, legnoM, cromoM, grigioM, verdeM, macerieM, cartoneM, cassaM, fogliM, astaM, portaM, buioM, nastroM, prodM, lattM, bottM, ...casseM, ...Object.values(CIBI).map(q => q && q.mat).filter(Boolean), g], '', hi);
  }
  const stanza = {
    g, effetti: E, ostacoli,
    prese: [prese2],
    pavimento: colpoPavimento, spariATerra: true,
    bersagli: () => { const l = []; nemici.forEach(n => { if (!n.morto) n.parti.forEach(m => { if (!m.userData.via && (m.userData.parte !== 'testa' || !n.testaRotta)) l.push(m); }); }); return l; },
    colpisci: (m, p, d, f) => { const n = m.userData.nem, vivo = n && !n.morto, testa = m.userData.parte === 'testa', ff = f * Math.pow(1.2, pot.mano || 0) * (testa ? Math.pow(1.4, pot.testa || 0) : 1); colpisci(m, p, d, ff); if (vivo) segnaColpo(n.morto, testa, p, Math.max(1, Math.round(ff * 10))); }, impatto, esplosione,
    sparo: () => { },
    morte: () => {
      salvaRecord(); suono('fine');
      const q = versa();   // meta' di quello che hai guadagnato, piu' le ondate, va sul conto: la prossima partita parte da li'
      annuncia('TI HANNO SPENTO', `ondata ${onda} · ${uccisiTot} spenti · serie migliore ×${miglioreSerie}` + (q ? ` · +${q} sul conto` : ''), 4.5);
      nuovaPartita();
      const e = entry; ctx.viaggio.place(e.pos, Math.atan2(-(e.look[0] - e.pos[0]), -(e.look[2] - e.pos[2])), -0.05);
    },
    rinasci: () => { const e = entry; ctx.viaggio.place(e.pos, 0, 0); }
  };

  const entry = view(at(0, 1.6, 2.3), at(0, 1.5, -2));
  // dove puoi camminare: fuori dai muri e dalle difese; sopra la vedetta, dentro la pedana (oltre il bordo scendi); mai dentro una voragine
  const libero = (x, z) => {
    if (difese.some(o => o.tipo === 'buca' && o.usi < o.posti && inBuca(o, x, z, 0.12))) return false;
    return !solido(x, z, 0.3);
  };
  const P0 = V3();
  const FOV = telefono ? 78 : 80; let strada = 0, fov0 = 0, near0 = 0;
  let distT = 0, mappaT = 0, polT = 0, hudT = 0;
  window.__lucidus = { pot, apriPotenziamenti, prendiPotenziamento, get potScelte() { return potScelte; }, forseElite, get batteria() { return batteria; }, set batteria(v) { batteria = v; }, get torciaOn() { return torciaOn; }, cambiaLabirinto, get delGiorno() { return delGiorno; }, get seme() { return SEME; }, inv, difese, metti, ripara, cicla, usa, get scelta() { return scelta; }, set scelta(v) { scelta = v; }, get prossimaT() { return prossimaT; }, set avvio(v) { avvioT = v; }, nemici, celle, lati, tvs, A, solido, spawna, nuovoNemico, get stato() { return stato; }, nuovaOnda, set onda(v) { onda = v; DF = difficolta(v); OGNI = DF.ogni; }, get DF() { return DF; }, get ord() { return ord; }, set ord(v) { ord = v; }, comanda, atterra, rialza, promuovi, costo, get ordine() { return ordine; }, get onda() { return onda; }, dai: n => { lampadeN += n; aggiornaHud(); }, set uccisi(v) { uccisiTot = v; }, apriNegozio, chiudiNegozio, esplosione, schiera, voragine, colpoPavimento, lampade, get sopra() { return sopra; }, get inAlto() { return inAlto; }, P, direttore: spawnaDirettore, get boss() { return bossN; }, RQ, prendiReliquiario, versa, rompiMobile, basi, ricalcolaBasi, rompiGeneratore, aggiornaSorvegliante, get obiettivoB() { return obiettivoB; }, spawnaPerBase, colpoMobile, rompiPorta, colpoPorta, portaDavanti, spingi, rompiNeon, ostacoloIn, impatto, hub };

  // armi e guanti: i riflessi del mondo fuori, solo su di loro (il supermercato resta buio)
  function vesti(e) { const l = ctx.camera.getObjectByName('lente dell\'arma'); l && l.traverse(o => { if (!o.isMesh) return; for (const m of [].concat(o.material)) if (!m.userData.opaco && m.isMeshStandardMaterial && m.envMap !== e) { m.envMap = e; m.envMapIntensity = e ? 0.75 : 1; m.needsUpdate = true; } }); }
  const obj = {
    Y, group: g, interact, nodes, colliders: [], entry, libero,
    /* LA PROVA GENERALE (main.js, riscalda): tutti i nemici, gli elite, il direttore, le macchine, una voragine, un reparto per
       tipo. Si disegnano una volta dietro la schermata d'attesa e si tolgono: quando arrivano davvero sono gia' pronti */
    prova() {
      const L = [], su = o => { g.add(o); L.push(o); }, viste = new Set(elitiViste), N0 = nemici.length; Object.keys(ELITE).forEach(k => elitiViste.add(k)); while (cuciti.length) cuciti.shift()();
      Object.keys(TIPI).forEach((t, i) => { const n = nuovoNemico(t, -2 + (i % 5) * 0.9, -2 - (i / 5 | 0)); if (t !== 'direttore') forseElite(n, Object.keys(ELITE)[i % 5]); n.crepa.visible = true; });
      for (const t of Object.keys(DIMD)) if (t !== 'buca') { const m = modelloD(t); su(m); } { const m = new THREE.Mesh(fossa(0.7, 1), fossaM()); su(m); } 
      lasciaLampade(0, 1, -2, 1); const la = lampade.pop(); L.push(la.gr); { const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xff3a2a, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })); su(a); const c = new THREE.Mesh(crepaPG, crepaPM); su(c); for (const G of gradoM) su(new THREE.Mesh(gradoG, G)); }
      const temi = new Set([...celle.values()].map(c => c.tema)), nuove = []; for (let R = 2; R < 9 && nuove.length < 8; R++) for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== R || celle.has(KC(a, b))) continue; const te = temaDi(a, b); if (temi.has(te)) continue; temi.add(te); nuove.push(caricaCella(a, b)); }
      const armi = A.prova ? A.prova(stanza) : null, cuce = SA.prova();
      return () => { nemici.splice(N0).forEach(n => g.remove(n.g)); L.forEach(o => g.remove(o)); nuove.forEach(ce => scaricaCella(ce)); elitiViste.clear(); viste.forEach(k => elitiViste.add(k)); armi && armi(); cuce(); };
    },
    benvenuto: 'il supermercato Lucidus. l\'uomo lanterna vende armi e difese. hai pistola, mitra e fucile: i colpi della pistola non finiscono mai. fra un minuto arrivano',
    bounds: { x0: -1e4, x1: 1e4, z0: -1e4, z1: 1e4 },
    attiva(v) {
      attiva_ = v;
      if (v) {
        this._nebbia = scene.fog; scene.fog = new THREE.FogExp2(0x0b1516, 0.05);
        A.stanza = stanza;
        this._armi = JSON.parse(JSON.stringify(A.armi)); this._arma = A.arma;
        const c = ctx.camera; fov0 = c.fov; near0 = c.near; c.fov = FOV; c.near = 0.07; c.updateProjectionMatrix(); A.fov0 = null;
        if (!env) { env = riflessiArma(ctx.renderer, true); difese.forEach(o => { if (o.gr.userData.auto) rifletti(o.gr.userData.auto.g, env); }); } vesti(env);
        ctx.viaggio.st.motore = motore; P.adotta();
        A.mostra(true); hud.style.display = 'block'; ctx.camera.add(torcia, torcia.target);
        g.traverse(o => { if (o.isLight) o.visible = true; });
        musica.avvia(true); ronzioBase(true); nuovaPartita();
        setTimeout(() => { if (attiva_) say('il labirinto non finisce, e più vai lontano più è carne. le ondate arrivano ogni due minuti: compra, costruisci, chiudi le porte coi mattoni'); }, 6000);
      } else {
        chiudiNegozio(); apriMappa(false); mini.style.display = 'none'; tastiD.style.display = 'none'; vitaD.style.display = 'none'; notaEl.style.opacity = '0'; notaT = 0; premi = null; scelta = null; aggiornaFantasma();
        scene.fog = this._nebbia || null; if (A.stanza === stanza) A.stanza = null;
        salvaRecord(); versa(); lampoEl.style.opacity = '0';
        A.mostra(false); hud.style.display = 'none'; ctx.camera.remove(torcia, torcia.target); vesti(null);
        if (ctx.viaggio.st.motore === motore) ctx.viaggio.st.motore = null;
        { const c = ctx.camera; c.fov = fov0; c.near = near0; c.updateProjectionMatrix(); }
        musica.avvia(false); ronzioBase(false);
        if (this._armi) { Object.keys(this._armi).forEach(k => { A.armi[k] = this._armi[k]; }); Object.values(A.armi).forEach(s => { delete s.scorta; }); A.arma = null; if (this._arma && A.armi[this._arma] && A.armi[this._arma].presa) A.impugna(this._arma); }
        nemici.forEach(n => g.remove(n.g)); nemici.length = 0; stato = 'attesa';
      }
    },
    update(t, dt, camera, renderer) {
      if (!g.visible) return;
      dt = Math.min(dt, 0.05);
      const cam = P0.copy(camera.position); g.worldToLocal(cam); camL.copy(cam);
      if (!negAperto) A.update(t, dt);
      // Il negozio passa dall'illuminazione di servizio all'allarme senza luci aggiuntive.
      const allarme = stato==='ondata' ? Math.min(1, (OGNI-prossimaT)*.75) : 0;
      emi.color.setRGB(.056+allarme*.085,.114-allarme*.035,.138-allarme*.06);
      organoM.emissiveIntensity = 0.5 + 0.6 * Math.max(0, Math.sin(t * 2.4)) * Math.max(0, Math.sin(t * 2.4 + 0.6));   // la carne batte come un cuore
      tastiD.style.display = telefono && !negAperto ? 'flex' : 'none';
      aggiornaFantasma(); animaMercato(t, dt, cam);
      aggiornaRiparazione(dt); aggiornaVitaD(dt);
      hudT -= dt; if (hudT <= 0) { hudT = 0.5; aggiornaHud(); }
      E.update(dt);
      rumoreMuroT -= dt;
      { const inBase = !!baseDi(cam.x, cam.z);   // la pila: si scarica accesa, si ricarica spenta (nelle basi anche accesa)
        if (torciaOn) { if (!inBase) batteria -= (torciaGrande ? 0.6 : 0.45) * (ha('buio') ? 2 : 1) * Math.pow(0.5, pot.batteria || 0) * dt; else batteria += 1.2 * dt; }
        else batteria += (inBase ? 5 : 2.5) * dt;
        batteria = Math.max(0, Math.min(100, batteria));
        if (torciaOn && batteria <= 0) { torciaOn = false; say('la pila è morta. spegni e aspetta'); suono('zap', 0.5); }
        if (batteria < 15 && torciaOn && !battVuota) { battVuota = true; say('la pila sta finendo'); } if (batteria > 30) battVuota = false;
        const trem = batteria < 15 ? (Math.random() < 0.08 + (15 - batteria) * 0.02 ? 0.15 + Math.random() * 0.4 : 1) * (0.55 + batteria / 33) : 1;
        // la torcia sta davanti alle mani, non dietro: prima le bruciava di bianco. Contro un muro arretra
        { const y = ctx.viaggio.st.yaw, fx = -Math.sin(y), fz = -Math.cos(y); let q = 0.95; while (q > 0.1 && solido(cam.x + fx * q, cam.z + fz * q, 0.05)) q -= 0.2; torcia.position.z += (-Math.max(0, q) - torcia.position.z) * Math.min(1, dt * 14); }
        torcia.intensity = torciaOn ? (hi ? 9 : 8) * (torciaGrande ? 1.35 : 1) * (Math.random() < 0.004 ? 0.2 : 1) * trem * (presagio > 0 ? (Math.random() < 0.5 ? 0.05 : 0.5) : 1) : 0;
        const bb = $('battB'); if (bb) { bb.style.width = Math.round(batteria * 0.5) + 'px'; bb.style.background = batteria < 15 ? '#ff5a3a' : batteria < 40 ? '#ffc04a' : '#fff0c8'; bb.style.opacity = torciaOn ? 1 : 0.45 + 0.25 * Math.sin(t * 4); } }

      // ---- dove sei: la stanza, le stanze intorno che si costruiscono ----
      const ni = Math.round(cam.x / C), nj = Math.round(cam.z / C);
      if (ni !== pcI || nj !== pcJ) { pcI = ni; pcJ = nj; visti.add(KC(ni, nj)); centraCampo(); }
      for (let a = -2, fatto = false; a <= 2 && !fatto; a++) for (let b = -2; b <= 2; b++) { if (Math.abs(a) + Math.abs(b) > 3) continue; const k = KC(pcI + a, pcJ + b); if (!celle.has(k) && Math.abs(a) + Math.abs(b) <= 1) { caricaCella(pcI + a, pcJ + b); fatto = true; break; } }
      { let best = null, bd = 99; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const d = Math.abs(a) + Math.abs(b); if (d > 3 || d >= bd) continue; if (!celle.has(KC(pcI + a, pcJ + b))) { best = [pcI + a, pcJ + b]; bd = d; } } if (best) caricaCella(best[0], best[1]); }
      celle.forEach(ce => { if (ce.hub) return; const da = Math.abs(ce.i - pcI), db = Math.abs(ce.j - pcJ); if (da > 3 || db > 3 || da + db > 4) scaricaCella(ce); });
      if (sporcoA) { const s = sporcoA; sporcoA = null; riempiPassa(s[0], s[1], s[2], s[3]); ultimaG = -1; }

      // ---- il commesso, lo spaccio ----
      const dC = Math.hypot(cam.x + 2.4, cam.z);
      animaCommesso(dt, dC);
      vicinoCommesso = dC < 2.6 && Math.abs(cam.z) < 2.6;
      const aiuto = $('aiuto'); aiuto.style.display = vicinoCommesso && !negAperto ? 'block' : 'none'; aiuto.textContent = telefono ? 'tocca l\'uomo lanterna: il negozio' : 'F · il negozio dell\'uomo lanterna';
      if (!vicinoCommesso && !negAperto) { const cv = cassaDavanti(); if (cv) { aiuto.style.display = 'block'; aiuto.textContent = telefono ? (cv.tipo === 'armadio' ? 'tocca l\'armadietto: aprilo' : 'tocca la cassa: aprila') : (cv.tipo === 'armadio' ? 'E · apri l\'armadietto' : 'E · apri la cassa'); } }
      nastriTV.aggiorna(t); musica.aggiorna(stato,onda,A.vita);
      if (negAperto) return;

      // ---- spingere le cose sciolte (casse, armadietti, carrelli); la spallata alle porte chiuse ----
      if (!sopra) {
        const K = ctx.viaggio.st.keys || {}, J = ctx.viaggio.st.joy || { x: 0, y: 0 }, avanti = K.KeyW || K.ArrowUp || J.y < -0.35;
        const yaw = ctx.viaggio.st.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        let cand = null, porta = null;
        if (avanti) {
          const ce = celle.get(KC(pcI, pcJ));
          if (ce) for (const o of ce.casse) { if (o.via) continue; const ex = Math.abs(cam.x - o.x) - o.w / 2, ez = Math.abs(cam.z - o.z) - o.d / 2; if (ex < 0.48 && ez < 0.48) { const dx = o.x - cam.x, dz = o.z - cam.z, dd = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / dd > 0.5) cand = o; } }
          if (!cand) porta = portaDavanti(cam.x, cam.z, fx, fz);
        }
        if (cand) { spingiT += dt; if (spingiT > 0.12 && spingi(cand, cam, dt) && !spintoDetto) { spintoDetto = true; say(telefono ? 'le casse, gli armadietti, i carrelli si spingono: chiudici le porte' : 'cammini contro le casse, gli armadietti, i carrelli: si spingono. chiudici le porte'); } } else spingiT = 0;
        if (porta) { spallaT += dt; if (spallaT > 0.6) { spallaT = 0; colpoPorta(porta, 2.2, V3(fx, 0.2, fz)); ctx.viaggio.st.pitch += 0.03; if (porta.porta.via) say('la porta è venuta giù'); } } else spallaT = Math.max(0, spallaT - dt * 2);
      }
      // le cose colpite tremano
      celle.forEach(ce => ce.casse.forEach(o => { if (o.scossa > 0) { o.scossa -= dt; o.m.position.x = o.x + (o.scossa > 0 ? (Math.random() - 0.5) * 0.05 : 0); o.m.position.z = o.z + (o.scossa > 0 ? (Math.random() - 0.5) * 0.05 : 0); } }));
      lati.forEach(L => { const P = L.porta; if (P && P.scossa > 0 && P.m) { P.scossa -= dt; const k = Math.max(0, P.scossa) * 0.25; P.m.children[0].rotation.z = (Math.random() - 0.5) * k; P.m.children[0].position.x = (Math.random() - 0.5) * k * 0.4; } });

      // ---- salire: si salta; chi ci spinge contro per un attimo salta da solo ----
      { const prima = sopra; sopra = null; if (P.y > 0.3) for (const o of difese) if (salibile(o) && dentroD(o, P.x, P.z, 0.25) && P.y > altezzaD(o) - 0.12) sopra = o;
        inAlto = P.y; if (sopra && sopra !== prima && P.aTerra) { suono('legno', 0.5); if (!sopra.detto) { sopra.detto = true; say(sopra.tipo === 'vedetta' ? 'sei sulla vedetta: da quassù non ti prendono' : 'sopra i sacchi'); } } }
      if (!sopra && P.aTerra) {
        const K = ctx.viaggio.st.keys || {}, J = ctx.viaggio.st.joy || { x: 0, y: 0 }, avanti = K.KeyW || K.ArrowUp || J.y < -0.35;
        const yaw = ctx.viaggio.st.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
        const cand = avanti && difese.some(o => { if (!salibile(o) || !dentroD(o, cam.x, cam.z, 0.6)) return false; const dx = o.x - cam.x, dz = o.z - cam.z; return (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1) > 0.3; });
        if (cand) { spintaT += dt; if (spintaT > 0.3) { spintaT = 0; P.salta(); } } else spintaT = 0;
      }
      // i passi, e l'obiettivo che si apre con la corsa e lo scatto (come fuori)
      if (P.aTerra && P.vel > 0.6) { strada += P.vel * dt; if (strada > falcata(P.vel)) { strada = 0; ctx.passi.batti(suoloDi(P.x, P.z), { corre: P.corre }); } }
      if (A.fov0 != null) A.fov0 += (FOV + (P.scattoT > 0 ? 9 : P.corre ? 5 : 0) - A.fov0) * Math.min(1, dt * 8);

      if (caricaSerie>0) {
        caricaSerie=Math.max(0,caricaSerie-dt);
        if (!caricaSerie) { serieLuce=0; hudT=0; }
      }
      // ---- la partita ----
      if (stato === 'attesa') { avvioT -= dt; if (avvioT <= 0) nuovaOnda(); }
      else { prossimaT -= dt; if (prossimaT <= 0) nuovaOnda(); }   // ogni due minuti, anche se la prima non e' finita
      if (stato === 'ondata') {
        spawnT -= dt; const vivi = nemici.filter(n => !n.morto).length;
        if (spawnT <= 0 && fatti < daFare && vivi < DF.insieme(hi)) {
          spawnT = DF.nasce * (ha('sciame') ? 0.6 : 1) * (0.6 + r() * 0.8);
          if ((obiettivoB && vicinaB(obiettivoB) && r() < 0.6 ? spawnaPerBase(obiettivoB) : null) || spawna()) { forseElite(nemici[nemici.length - 1]); fatti++; if (r() < 0.4) suono('urlo', 0.35); }
        }
        if (fatti >= daFare && uccisi >= daFare) fineOnda();
        assedio(dt);
      }
      if (bossT > 0 && stato !== 'attesa') { const b0 = bossT; bossT -= dt; if (bossT > 0 && bossT < 3.2 && Math.floor(b0) !== Math.floor(bossT)) passoDirettore(3 - Math.floor(bossT)); if (bossT <= 0) spawnaDirettore(); }
      if (cuciti.length) cuciti.shift()();
      aggiornaNota(dt);
      rimargina(dt); bucheT -= dt; if (versB || bucheT <= 0) { versB = false; bucheT = 0.5; LU.buche(SA.scie.length ? buchePav().concat(SA.scie) : buchePav(), camL); }
      if (inAlto > 0.5) S6.vedetta += dt; if (stato === 'ondata') { if (Math.hypot(cam.x - S6.fx, cam.z - S6.fz) > 4) { S6.fx = cam.x; S6.fz = cam.z; } else S6.fermo += dt; }
      for (let i = risorgono.length - 1; i >= 0; i--) { const o = risorgono[i]; if ((o.t -= dt) > 0) continue; risorgono.splice(i, 1); const q = o.n.g.position; if (o.n.via || solido(q.x, q.z, 0.2) || stato !== 'ondata') continue; const f = nuovoNemico(o.n.T === TIPI.direttore ? 'camminatore' : o.n.tipo, q.x, q.z); f.vita *= 0.55; f.vita0 = f.vita; f.rialzato = true; f.giu = 1; f.aTerra = 0.25; f.g.rotation.y = o.n.g.rotation.y; g.remove(o.n.g); o.n.via = true; daFare++; fatti++; suono('bzz', 0.5); E.emetti(V3(q.x, 0.4, q.z), V3(0, 1, 0), 14, 1.6, COLORI.SCINTILLA, 1.2); }
      presagio = Math.max(0, presagio - dt); aggiornaNumeri(dt);
      if (bossN && !bossN.morto) { const L = nemici.filter(q => q.boss && !q.morto); vB.style.transform = `scaleX(${Math.max(0, L.reduce((a, q) => a + Math.min(q.vita / q.vitaMax, q.testaHp / q.testaMax), 0) / Math.max(1, L.length))})`; const nomeB = L.length > 1 ? L.length + ' DIRETTORI' : 'IL DIRETTORE'; if (barraD.firstChild.textContent !== nomeB) barraD.firstChild.textContent = nomeB; }
      aggiornaReliquiario(dt, t, cam);

      distT -= dt; if (distT <= 0) { distT = 0.2; calcolaDistanze(cam.x, cam.z); }
      distGT -= dt; if (distGT <= 0) { distGT = 0.6; const gq = obiettivoB && vicinaB(obiettivoB) ? obiettivoB.gens.find(q => !q.rotto) : null; distGgen = gq; if (gq) calcolaCampoG(gq.x, gq.z); }

      // ---- I NEMICI ----
      const vivi = [];
      for (const n of nemici) {
        n.t += dt;
        n.moncherini.forEach(mo => { if (mo.t <= 0 || !mo.o.parent) return; mo.t -= dt; if (Math.random() < dt * 14) { mo.o.localToWorld(tmp.copy(mo.pos)); g.worldToLocal(tmp); E.emetti(tmp, V3(0, -0.2, 0), 1, 0.7, INCHIOSTRO, 0.5); } });
        if (n.morto) {
          if (n.inBuca) { n.inBuca += dt; n.g.position.y -= dt * (2 + n.inBuca * 5); if (n.inBuca > 1.0) { g.remove(n.g); n.via = true; } continue; }
          if (n.g.position.y > 0.001 && !(n.cade > 9)) { n.g.position.y = Math.max(0, n.g.position.y - dt * 7); n.g.rotation.z *= Math.max(0, 1 - dt * 8); }
          n.cade += dt;
          if (n.boom != null) { n.boom -= dt; if (n.boom <= 0) { n.boom = null; scoppiaKamikaze(n); } }
          animaElite(n, dt, t);
          if (n.boomE != null) { n.boomE -= dt; if (n.boomE <= 0) { n.boomE = null; tmp.copy(n.g.position); tmp.y += 1.0; A.esplodi(g.localToWorld(tmp.clone()), stanza, 3.0, 8); } }
          if (n.quattro) { n.anca.position.y = Math.max(0.12, n.anca.position.y - dt * 1.5); n.busto.rotation.x = Math.min(1.55, n.busto.rotation.x + dt * 2); }
          else if (Math.abs(n.g.rotation.x) < 1.45) { n.velCade += dt * 7; n.g.rotation.x += n.dirCade * n.velCade * dt; if (Math.abs(n.g.rotation.x) >= 1.45) { n.g.rotation.x = 1.45 * n.dirCade; E.emetti(n.g.position, V3(0, 0.5, 0), 12, 1.2, COLORI.POLVERE, 1.4); suono('tonfo', 0.5); macchia(n.g.position.x + Math.sin(n.g.rotation.y) * n.dirCade * 1.0, n.g.position.z + Math.cos(n.g.rotation.y) * n.dirCade * 1.0, 0.5); } }
          n.br.forEach(b2 => { if (!b2.via) b2.sp.rotation.x += (-0.2 - b2.sp.rotation.x) * dt * 3; }); n.collo.rotation.x += (0.6 - n.collo.rotation.x) * dt * 2;
          if (n.spegni > 0) { n.spegni -= dt; const k = Math.max(0, n.spegni / 1.4) * (Math.random() < 0.3 ? 0.1 : 1); n.vm.emissiveIntensity = 2.6 * k; n.aM.opacity = 0.9 * k; n.fM.opacity = 0.11 * k; if (n.spegni <= 0) { if (n.bello) n.bello.spegni(); n.vm.emissiveIntensity = 0; n.vm.color.set(0x4a4438); n.alone.visible = false; n.fascio.visible = false; if (n.pozza) n.pozza.visible = false; } }
          if (n.cade > 9) n.g.position.y -= dt * 0.12;
          if (n.cade > 13) { g.remove(n.g); n.via = true; }
          continue;
        }
        const p = n.g.position, dx = cam.x - p.x, dz = cam.z - p.z, dP = Math.hypot(dx, dz);
        // troppo lontano (sei scappato): torna nel mucchio e rinasce piu' vicino
        if (dP > 34) { g.remove(n.g); n.via = true; if (n.boss) { bossVita = [n.vita, n.testaHp]; bossN = nemici.find(q => q.boss && !q.morto && !q.via) || null; if (bossT > 0) capiT++; bossT = 6; daFare--; if (!bossN) barraD.style.display = 'none'; } fatti = Math.max(0, fatti - 1); continue; }   // il direttore torna, con le ferite che aveva
        vivi.push(n);
        n.flT -= dt; if (n.flT <= 0) { n.flT = 0.04 + r() * 0.3; n.fl = r() < 0.12 ? 0.15 + r() * 0.3 : 0.85 + r() * 0.3; }
        if (n.ferT > 0) { n.ferT -= dt; n.fl = r() < 0.5 ? 0.08 : 1.6; }   // ferito: la lampadina sfarfalla forte
        n.vm.emissiveIntensity = 1.9 * n.fl; n.aM.opacity = 0.85 * n.fl; n.fM.opacity = 0.11 * n.fl; if (n.pozza) n.pozza.material.opacity = Math.min(0.5, 0.26 * n.fl);
        if (n.boss) aggiornaDirettore(n, dt, dP, cam, t);
        if (n.panciaM) n.panciaM.emissiveIntensity = n.stato === 'innesco' ? (Math.sin(n.t * 40) > 0 ? 5 : 0.6) : 2.4 + Math.sin(n.t * 5) * 0.9;
        if (n.preso || n.volo) continue;   // in mano tua, o in volo (mischia.js)
        // spinto: scivola indietro; contro un muro ci sbatte; se il colpo era forte cade, poi si rialza
        if (n.spinta) {
          const s = n.spinta, v = Math.hypot(s.x, s.z) || 0.001, nx = p.x + s.x * dt, nz = p.z + s.z * dt;
          if (solido(nx, nz, 0.22)) {
            n.spinta = null;
            if (v > 1.8) { suono('tonfo', 0.9); n.vita -= 0.8 + v * 0.35; tmp.set(p.x, 1.2, p.z); E.emetti(tmp, V3(-s.x / v, 0.4, -s.z / v), 30, 2.4, INCHIOSTRO, 1.1); macchia(p.x, p.z, 0.5); }
            if (n.vita <= 0) { muore(n, V3(s.x / v, 0, s.z / v), false); continue; }
            if (!n.quattro && n.tipo !== 'bruto') n.aTerra = 1.7; n.stordito = 0.6;
          } else {
            p.x = nx; p.z = nz; const k = Math.max(0, v - dt * 7.5) / v; s.x *= k; s.z *= k;
            if (v * k < 0.35) { n.spinta = null; if (s.cade && !n.quattro && n.tipo !== 'bruto') n.aTerra = 1.5; n.stordito = 0.4; }
          }
          posa(n, dt, 0); if (!n.quattro) n.busto.rotation.x = -0.45; continue;
        }
        // a terra (spinto o lanciato): un momento giu', poi si tira su
        if (n.aTerra > 0 || n.giu > 0) {
          if (n.aTerra > 0) n.aTerra -= dt;
          n.giu = Math.max(0, Math.min(1, (n.giu || 0) + (n.aTerra > 0 ? dt * 2.6 : -dt * 1.3)));
          const e = n.giu * n.giu * (3 - 2 * n.giu); n.g.rotation.x = -1.45 * e; n.g.position.y = 0.1 * e;
          if (n.giu > 0) { posa(n, dt, 0); continue; }
        }
        if (n.stordito > 0) n.stordito -= dt;
        n.lancioT -= dt;
        let mov = 0, mx = 0, mz = 0, guarda = null;
        if (n.furia > 0) n.furia -= dt;
        if (n.T.urla) { n.urlaT = (n.urlaT == null ? 3 + r() * 3 : n.urlaT) - dt; if (n.urlaT <= 0 && dP < 15) { n.urlaT = 6 + r() * 4; n.colpo = 1; suono('ruggito', 1); if (dP < 10) { ctx.viaggio.st.yaw += (r() - 0.5) * 0.06; ctx.viaggio.st.pitch += (r() - 0.5) * 0.05; } let quanti = 0; nemici.forEach(o => { if (!o.morto && o !== n && o.g.position.distanceTo(p) < 10) { o.furia = 4.5; quanti++; } }); if (quanti) say("l'urlatore li chiama: corrono"); } }
        n.urloT -= dt; if (n.urloT <= 0) { n.urloT = 5 + r() * 9; if (dP < 14) suono(n.tipo === 'bruto' ? 'ruggito' : 'urlo', 0.5 * Math.max(0.2, 1 - dP / 14)); }
        const st = n.stato;
        if (st === 'caccia') {
          n.vedeT -= dt; if (n.vedeT <= 0) { n.vedeT = 0.4; n.vedi = dP < 14 && vede(p.x, p.z, cam.x, cam.z); }
          if (n.tipo === 'kamikaze' && dP < 2.2 && n.vedi) { n.stato = 'innesco'; n.attT = 0; suono('innesco', 1); }
          else if (n.tipo === 'lanciatore' && n.lancioT <= 0 && dP > 3.5 && dP < 12 && n.vedi && !n.br[1].viaG) { n.stato = 'lancia'; n.attT = 0; n.lanciato = false; }
          else if (dP < (n.tipo === 'bruto' ? (n.boss ? 2.05 : 1.6) : 1.15) && !A.morto && n.tipo !== 'kamikaze' && !lassu(n)) { n.stato = 'attacca'; n.attT = 0; n.colpito = false; }
          else {
            let tx = cam.x, tz = cam.z;
            const c0 = gcella(p.x, p.z);
            const scappa = n.tipo === 'lanciatore' && dP < 4.5 && n.vedi;
            if (n.T.sabota) { n.cercaT = (n.cercaT || 0) - dt; if (n.cercaT <= 0) { n.cercaT = 0.7; let bd = 26, best = null; for (const q of macchine()) { const d = Math.hypot(q.x - p.x, q.z - p.z) * (q.spentoT > 0 ? 2 : 1); if (d < bd) { bd = d; best = q; } } n.obiettivo = best; n.vedeOb = !!best && vede(p.x, p.z, best.x, best.z); } }
            const og = n.T.sabota ? (n.obiettivo && n.vedeOb && !n.obiettivo.rotto && difese.includes(n.obiettivo) ? n.obiettivo : null) : n.obiettivo && !n.obiettivo.rotto && difese.includes(n.obiettivo) && !(n.vedi && dP < 6) ? n.obiettivo : null;
            if (og) { tx = og.x; tz = og.z; if (distGgen === og && c0 >= 0 && distG[c0] > 1) { let best = distG[c0], bi = -1; const i0 = c0 % GN, j0 = (c0 / GN) | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= GN || jj >= GN) continue; const cc = jj * GN + ii; if (distG[cc] >= 0 && distG[cc] < best) { best = distG[cc]; bi = cc; } } if (bi >= 0) { tx = GX0 + (bi % GN + 0.5) * GS; tz = GZ0 + (((bi / GN) | 0) + 0.5) * GS; } } if (Math.hypot(og.x - p.x, og.z - p.z) < 1.35) { n.stato = 'rompe'; n.ost = og; n.strappoT = 0; n.rompeT = -20; } }
            else if (scappa) { tx = p.x - dx; tz = p.z - dz; }
            else if (dP > 1.6 && c0 >= 0 && dist[c0] !== 0) {
              const R = dist[c0] > 0 ? 1 : 2; let best = dist[c0] > 0 ? dist[c0] : 1e9, bi = -1; const i0 = c0 % GN, j0 = (c0 / GN) | 0;
              for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= GN || jj >= GN) continue; const cc = jj * GN + ii; if (dist[cc] >= 0 && dist[cc] < best) { best = dist[cc]; bi = cc; } }
              if (bi >= 0) { tx = GX0 + (bi % GN + 0.5) * GS; tz = GZ0 + (((bi / GN) | 0) + 0.5) * GS; }
            }
            // il bruto non gira intorno: se il muro e' fra voi, lo sfonda
            if (n.tipo === 'bruto' && dP < 16 && !scappa) { const mdv = muroDavanti(p.x, p.z, dx / dP, dz / dP); if (mdv) { n.stato = 'sfonda'; n.muro = mdv; n.strappoT = 0; } }
            const ddx = tx - p.x, ddz = tz - p.z, d = Math.hypot(ddx, ddz) || 1; mx = ddx / d; mz = ddz / d; mov = 1; guarda = scappa ? [dx, dz] : [mx, mz];
            if (n.vedi && dP < 6) guarda = [dx, dz];
          }
        } else if (st === 'sfonda') {
          const { L, a } = n.muro; n.strappoT = (n.strappoT || 0) + dt;
          guarda = L.s ? [0, (L.j * C + MZ) - p.z] : [(L.i * C + MZ) - p.x, 0];
          // si avvicina al muro, poi lo graffia via un blocco alla volta (il bruto a manate)
          const wx = L.s ? L.i * C + a : L.i * C + MZ, wz = L.s ? L.j * C + MZ : L.j * C + a, dW = Math.hypot(wx - p.x, wz - p.z);
          if (dW > 0.75) { mx = (wx - p.x) / dW; mz = (wz - p.z) / dW; mov = 0.6; }
          const ogni = n.tipo === 'bruto' ? 0.85 : 0.55;
          if (n.strappoT > ogni && dW < 1.1) {
            n.strappoT = 0;
            const Pt = L.porta, dirP = L.s ? V3(0, 0.2, Math.sign((L.j * C + MZ) - p.z)) : V3(Math.sign((L.i * C + MZ) - p.x), 0.2, 0);
            if (Pt && !Pt.via && a > Pt.a0 - 0.4 && a < Pt.a1 + 0.4) { colpoPorta(L, n.tipo === 'bruto' ? 4 : 0.8, dirP); if (n.tipo === 'bruto') suono('muro', 0.5); } else {
            const c = Math.floor((a + MZ) / CW), cand = [];
            for (let cc = c - 1; cc <= c + 1; cc++) for (let q = 0; q < 5; q++) { if (cc < 0 || cc >= NC) continue; const id = q * NC + cc; if (!L.vuoto[id]) cand.push(id); }
            cand.sort((u, v) => ((u / NC) | 0) - ((v / NC) | 0));
            const quanti = n.tipo === 'bruto' ? 4 : 1 + (r() < 0.4 ? 1 : 0), dir = L.s ? V3(0, 0.2, Math.sign((L.j * C + MZ) - p.z)) : V3(Math.sign((L.i * C + MZ) - p.x), 0.2, 0);
            for (let k = 0; k < quanti && cand.length; k++) rompiPezzo(L, cand.splice((r() * Math.min(cand.length, 3)) | 0, 1)[0], dir);
            if (n.tipo === 'bruto') { suono('muro', 0.8); if (dP < 8) { ctx.viaggio.st.pitch += (r() - 0.5) * 0.02; ctx.viaggio.st.yaw += (r() - 0.5) * 0.015; } } else suono('colpoMuro', 0.6);
            }
          }
          if (!bloccaLato(L, a, 0.3) || L.fisso) { n.stato = 'caccia'; if (r() < 0.6) suono('urlo', 0.7); }
        } else if (st === 'rompe') {   // la barricata: la prende a colpi finche' non cede
          const o = n.ost; n.strappoT += dt; n.rompeT += dt;
          if (!o || o.via || (o.max && (o.rotto || !difese.includes(o))) || n.rompeT > 9 || (dP < 1.3 && !lassu(n))) { n.stato = 'caccia'; n.ost = null; }
          else {
            let ox, oz; if (o.cr || o.max) { ox = o.x; oz = o.z; } else { o.box.getCenter(tmp3); ox = tmp3.x; oz = tmp3.z; }
            guarda = [ox - p.x, oz - p.z];
            if (n.T.sabota && o.max && !(o.spentoT > 0.5)) { o.spentoT = 7; suono('zap', 0.7); E.emetti(V3(o.x, 1.1, o.z), V3(0, 0.6, 0), 22, 2.4, COLORI.SCINTILLA, 1.3); if (!sabotDetto) { sabotDetto = true; nota('un sabotatore ti ha spento una macchina: per sette secondi non spara. buttalo giù prima lui'); } }
            if (n.strappoT > (n.tipo === 'bruto' ? 0.6 : 0.75)) { n.strappoT = 0; const dd = Math.hypot(ox - p.x, oz - p.z) || 1; colpisciOstacolo(o, n.tipo === 'bruto' ? 6 : 0.9 + onda * 0.05, V3((ox - p.x) / dd, 0.2, (oz - p.z) / dd)); }
          }
        } else if (st === 'attacca') {
          n.attT += dt; guarda = [dx, dz];
          if (n.attT > 0.3 && !n.colpito) { n.colpito = true; if (dP < (n.tipo === 'bruto' ? (n.boss ? 2.6 : 2.1) : 1.7) && !A.morto && !lassu(n)) { if (n.tipo === 'bruto' && sopra) { scendi(); say('il bruto ti ha tirato giù'); } const d = n.forzaBr > 0 ? n.T.danno * (0.45 + 0.55 * n.forzaBr) : 6; ferisci((d + Math.min(8, onda * 0.5)) * DF.danno); if (n.elite === 'vampiro') { n.vita += 3 * DF.vita; n.eliteS.material.opacity = 1; } suono('legno', 0.3); if (n.tipo === 'bruto') { ctx.viaggio.st.pitch += 0.08; ctx.viaggio.st.yaw += (r() - 0.5) * 0.2; } } }
          if (n.attT > (n.tipo === 'bruto' ? 0.9 : 0.6)) { n.stato = 'caccia'; n.strappoT = 0; }
        } else if (st === 'lancia') {
          n.attT += dt; guarda = [dx, dz];
          if (n.attT > 0.55 && !n.lanciato) { n.lanciato = true; lancia(n, cam); if (n.scorta) n.scorta.visible = false; }
          if (n.attT > 0.9) { n.stato = 'caccia'; n.lancioT = 2.4 + r() * 2; setTimeout(() => { if (n.scorta && !n.morto) n.scorta.visible = true; }, 900); }
        } else if (st === 'innesco') {
          n.attT += dt; guarda = [dx, dz];
          if (n.attT > 0.9) { n.vita = 0; muore(n, null, false); n.boom = 0.01; }
        }
        // il passo: separati fra loro, contro muri e mobili scivolano; bloccati a lungo, sfondano
        if (mov > 0 && !(n.stordito > 0)) {
          const v = n.vel * mov * (n.furia > 0 ? 1.65 : 1) * (n.luce && t - n.luce < 0.4 ? 0.55 : 1);   // chi ha sentito l'urlatore corre; nella luce dei fari arranca
          let sx = mx * v * dt, sz = mz * v * dt;
          for (const o of nemici) { if (o === n || o.morto) continue; const ex = p.x - o.g.position.x, ez = p.z - o.g.position.z, ed = ex * ex + ez * ez; if (ed < 0.36 && ed > 1e-6) { const k = (0.6 - Math.sqrt(ed)) * 0.5 * dt * 6; sx += ex * k; sz += ez * k; } }
          const nx = p.x + sx, nz = p.z + sz, ox = p.x, oz = p.z;
          if (n.tipo === 'bruto' && st === 'caccia') { const ob = ostacoloIn(nx + mx * 0.3, nz + mz * 0.3, 0.22); if (ob) { if (ob.cr) rompiCassa(ob, V3(mx, 0.3, mz)); else rompiMobile(ob, V3(mx, 0.3, mz)); suono('muro', 0.6); if (dP < 8) ctx.viaggio.st.pitch += 0.015; } }   // il bruto ci passa attraverso
          const ign = (n.T.soffitto && (n.su || 0) > 0.5) || n.scavalca > 0, sol = (x2, z2) => solido(x2, z2, 0.22, ign);
          if (!sol(nx, nz)) { p.x = nx; p.z = nz; } else if (!sol(nx, p.z)) p.x = nx; else if (!sol(p.x, nz)) p.z = nz; else if (sol(p.x, p.z)) { p.x = nx; p.z = nz; }
          const fatto = Math.hypot(p.x - ox, p.z - oz);
          if (st === 'caccia' && fatto < v * dt * 0.25) { n.bloccoT += dt; const dif = difesaVicina(p.x, p.z, 1.1); if (dif && dif.tipo === 'sacchi' && dif.livelli < 3 && n.tipo !== 'bruto' && !(n.scavalca > 0)) { n.scavDur = n.scavalca = 1.2 * dif.livelli; n.altScav = 0.95 * dif.livelli; if (r() < 0.5) suono('urlo', 0.4); } if (n.bloccoT > 1.2) { n.bloccoT = 0; const ost = ostacoloIn(p.x + mx * 0.5, p.z + mz * 0.5, 0.2) || (dP > 0.1 ? ostacoloIn(p.x + dx / dP * 0.5, p.z + dz / dP * 0.5, 0.2) : null); if (ost) { n.stato = 'rompe'; n.ost = ost; n.strappoT = 0; n.rompeT = 0; } else { const mdv = muroDavanti(p.x, p.z, mx, mz) || (dP > 0.1 ? muroDavanti(p.x, p.z, dx / dP, dz / dP) : null); if (mdv) { n.stato = 'sfonda'; n.muro = mdv; n.strappoT = 0; } } } } else n.bloccoT = Math.max(0, n.bloccoT - dt);
          n.ph += dt * (n.quattro ? 9 : n.tipo === 'corridore' ? 11 : n.tipo === 'bruto' ? 4.5 : 6.5) * mov;
          n.passoT -= dt; if (n.passoT <= 0) { n.passoT = n.tipo === 'bruto' ? 0.7 : 0.45; if (dP < 9) { if (n.tipo === 'bruto') suono('tonfo', 0.8 * (1 - dP / 9)); else ctx.passi.batti(suoloDi(n.x, n.z), { altri: true, vol: 0.6 * (1 - dP / 9), peso: 1.12, corre: true }); } }
        }
        // l'altezza: sopra i sacchi mentre li scavalca; il rampicante sul soffitto, a testa in giu', finche' non ti e' vicino
        if (n.scavalca > 0) { n.scavalca -= dt; n.g.position.y = n.scavalca > 0 ? Math.sin((1 - n.scavalca / n.scavDur) * Math.PI) * n.altScav : 0; }
        if (n.T.soffitto) { const vuole = st === 'caccia' && dP > 2.6 ? 1 : 0; n.su = (n.su || 0) + (vuole - (n.su || 0)) * Math.min(1, dt * (vuole ? 2.2 : 6)); n.g.position.y = n.su * HC; n.g.rotation.z = n.su * Math.PI; }
        if (guarda) { const want = Math.atan2(guarda[0], guarda[1]); let da = want - n.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); n.g.rotation.y += da * Math.min(1, dt * (st === 'caccia' ? 8 : 5)); }
        posa(n, dt, mov > 0 && !(n.stordito > 0) ? Math.min(1, mov + 0.2) : 0);
      }
      for (let i = nemici.length - 1; i >= 0; i--) if (nemici[i].via) nemici.splice(i, 1);
      // le luci vere vanno alle lampadine piu' vicine
      vivi.sort((a, b) => a.g.position.distanceToSquared(cam) - b.g.position.distanceToSquared(cam));
      luciB.forEach((l, i) => { const n = vivi[i]; if (!n || n.testaRotta) { l.intensity = 0; return; } n.bulbo.getWorldPosition(tmp); g.worldToLocal(tmp); l.position.copy(tmp); l.color.setHex(n.T.luce); l.intensity = (n.tipo === 'bruto' ? 5 : 3.5) * n.fl; });
      aggiornaProiettili(dt, cam);
      aggiornaDifese(dt, vivi, t);
      aggiornaBasi(dt, vivi, t);

      // ---- le lampade: saltano fuori, poi vengono da te ----
      for (let i = lampade.length - 1; i >= 0; i--) {
        const o = lampade[i], p = o.gr.position; o.t += dt;
        tmp.set(cam.x - p.x, cam.y - 0.5 - p.y, cam.z - p.z); const d = tmp.length();
        const rag = 3.4 + 2.6 * Math.min(2, pot.magnete || 0);
        if (o.t > 0.5 && d < rag) { tmp.multiplyScalar(1 / d); o.v.lerp(tmp.multiplyScalar(10), Math.min(1, dt * 8)); o.fermo = false; }
        if (!o.fermo) { o.v.y -= (o.t > 0.5 && d < rag ? 0 : 9.8) * dt; p.addScaledVector(o.v, dt); if (p.y < 0.14) { p.y = 0.14; o.v.y = Math.abs(o.v.y) * 0.35; o.v.x *= 0.6; o.v.z *= 0.6; if (Math.abs(o.v.y) < 0.4) o.fermo = true; } }
        else p.y = 0.16 + Math.sin(t * 3 + i) * 0.03;
        o.gr.rotation.y += dt * 2;
        if (d < 0.6) { lampadeN++; batteria = Math.min(100, batteria + 4); suono('tink', 0.8); guadagno('+1 lampada'); g.remove(o.gr); lampade.splice(i, 1); aggiornaHud(); }
        else if (ha('ladri') && o.t > 9 && (o.gr.visible = Math.sin(o.t * 16) > -0.3, o.t > 14)) { E.emetti(p, V3(0, 1, 0), 8, 1.4, COLORI.FUMO, 1); g.remove(o.gr); lampade.splice(i, 1); }
        else if (o.t > 80) { g.remove(o.gr); lampade.splice(i, 1); }
      }
      for (let i = lasciate.length - 1; i >= 0; i--) { const o = lasciate[i]; o.t -= dt; o.gr.rotation.y += dt; if (Math.hypot(cam.x - o.gr.position.x, cam.z - o.gr.position.z) < 0.8) { if (o.cosa === 'vita') { { const cu = 35 + 15 * (pot.cuore || 0); A.vita = Math.min(100, A.vita + cu); A.hud(); say('la lampadina verde: +' + cu); }; suono('tink'); } else munizioni(0.5, 'colpi'); g.remove(o.gr); lasciate.splice(i, 1); } else if (o.t <= 0) { g.remove(o.gr); lasciate.splice(i, 1); } }
      raccolte.forEach(o => { if (!o.via && Math.hypot(cam.x - o.x, cam.z - o.z) < 0.85) raccogli(o); });

      // ---- i televisori ----
      tvs.forEach(o => {
        if (o.appeso && !o.cade) { o.corpo.rotation.z = Math.sin(t * 0.9 + o.fase) * 0.035; o.corpo.rotation.x = Math.sin(t * 0.7 + o.fase * 2) * 0.02; }
        if (o.cade) { o.corpo.rotation.z += dt * 0.6; if (o.gr.position.y > 0.35) { o.vy = (o.vy || 0) - 9.8 * dt; o.gr.position.y += o.vy * dt; if (o.gr.position.y <= 0.35) { o.gr.position.y = 0.35; o.cade = 0; o.appeso = false; E.emetti(o.gr.position, V3(0, 0.5, 0), 20, 1.5, COLORI.POLVERE, 1.4); suono('tonfo'); } } }
        if (o.fumo > 0) { o.fumo -= dt; if (Math.random() < dt * 8) { o.sc.getWorldPosition(tmp); g.worldToLocal(tmp); E.emetti(tmp, V3(0, 0.6, 0), 1, 0.5, COLORI.FUMO, 0.3); } }
      });

      // ---- le luci delle stanze: i neon saltano; le poche luci vere vanno ai piu' vicini ----
      luci.forEach(n2 => {
        n2.t -= dt;
        if (n2.sempre) n2.lv = Math.random() < 0.01 ? 0.4 : 1;
        else if (n2.stato === 'on') { n2.lv = Math.random() < 0.02 ? 0.2 : 1; if (n2.t <= 0) { n2.stato = Math.random() < 0.5 ? 'sfarfalla' : 'off'; n2.t = n2.stato === 'off' ? 0.5 + Math.random() * 4 : 0.5 + Math.random() * 1.5; } }
        else if (n2.stato === 'sfarfalla') { n2.lv = Math.random() < 0.5 ? 1 : 0.05; if (n2.t <= 0) { n2.stato = 'on'; n2.t = 3 + Math.random() * 8; } }
        else { n2.lv = 0.02; if (n2.t <= 0) { n2.stato = 'sfarfalla'; n2.t = 0.4; } }
        if (ha('buio') && !n2.sempre) { const bb = baseDi(n2.x, n2.z); if (!bb || !bb.attiva) n2.lv *= Math.random() < 0.004 ? 0.5 : 0.015; }
        n2.m.material.emissiveIntensity = 2.6 * n2.lv; n2.d2 = (n2.x - cam.x) ** 2 + (n2.z - cam.z) ** 2;
      });
      const vicine = luci.slice().sort((a, b) => a.d2 - b.d2);
      poolL.forEach((l, i) => { const n2 = vicine[i]; LU.neon(i, n2 && n2.d2 <= 400 ? n2 : null); if (!n2 || n2.d2 > 400) { l.intensity = 0; return; } l.position.set(n2.x, HC - 0.35, n2.z); l.color.setHex(n2.colore); l.intensity = n2.base * n2.lv; });
      { const acc = [...PUNTI]; celle.forEach(ce => { if (ce.punti) acc.push(...ce.punti); });   // quello che si specchia per terra: insegne, frigoriferi, teste accese
        nemici.forEach(n => { if (n.vm.emissiveIntensity > 0.2) { n.testa.getWorldPosition(tmp); g.worldToLocal(tmp); acc.push({ x: tmp.x, y: tmp.y + 0.2, z: tmp.z, col: n.aM.color, k: n.vm.emissiveIntensity * 0.9, r: 0.24 }); } });
        LU.punti(acc, cam); }
      emergenza.intensity = 2.2 * (0.6 + 0.4 * Math.sin(t * 4));
      // ogni tanto il controsoffitto cede da solo
      if (stato === 'ondata' && Math.random() < dt * 0.06) { const ce = celle.get(KC(pcI, pcJ)); if (ce) cadePiastrella(ce, (Math.random() * QN * QN) | 0); }

      // ---- la polvere intorno a te, i pezzi che si consumano ----
      polT += dt; const pa = polG.attributes.position;
      for (let i = 0; i < NPOL; i++) { const j = i * 3; pa.array[j + 1] -= dt * 0.03; pa.array[j] += Math.sin(polT * 0.3 + i) * dt * 0.02; if (pa.array[j + 1] < 0) pa.array[j + 1] = HC; if (pa.array[j] - cam.x > 7) pa.array[j] -= 14; else if (pa.array[j] - cam.x < -7) pa.array[j] += 14; if (pa.array[j + 2] - cam.z > 7) pa.array[j + 2] -= 14; else if (pa.array[j + 2] - cam.z < -7) pa.array[j + 2] += 14; }
      pa.needsUpdate = true;
      for (let i = sparsi.length - 1; i >= 0; i--) { const s = sparsi[i]; s.t -= dt; if (s.t <= 0) { s.o.parent && s.o.parent.remove(s.o); sparsi.splice(i, 1); } }
      for (let i = volanti.length - 1; i >= 0; i--) { const s = volanti[i]; s.t -= dt; if (s.t <= 0) { s.m.parent && s.m.parent.remove(s.m); volanti.splice(i, 1); } }

      // ---- la mappa ----
      if (mappaSi) { mappaT -= dt; if (mappaT <= 0) { mappaT = 0.15; const yaw = ctx.viaggio.st.yaw; disegnaMappa(mini, 2, cam, yaw); if (mappaGrande) disegnaMappa(grande, 8, cam, yaw); } }
    }
  };
  window.__lucidus.obj = obj;
  return obj;
}
