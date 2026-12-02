/* =========================================================
   GIOCO 2 — LUCIDUS (bottone 2 dell'ascensore).
   Le porte si aprono su uno studio televisivo morto e, di lato, una
   clinica dentistica: la sede della Lucidus Company. Sui muri, a
   stampino: LUCIDUS COMPANY, LAMPADE GRATIS, LUCIDUS ILLUMINA ANCHE
   L'INFERNO. Dai televisori appesi partono le pubblicita' vere della
   radio (gli spot del sito): urlano finche' non li spacchi.

   Si sopravvive a ONDATE. Le sagome nere con la lampadina al posto
   della testa arrivano dal buio di fuori: strappano le assi delle
   finestre, sfondano i muri deboli, entrano. Alcune corrono, altre
   vanno a quattro zampe. Spara alla lampadina: si spacca e muoiono.
   Spara alle gambe: cadono e strisciano.

   Si rompe tutto: i muri prendono i buchi, i pannelli del set e i
   mattoni volano via, le piastrelle del controsoffitto cadono, i
   televisori si spaccano. Le barricate si riparano (F, o RIPARA).
   Per terra: il fucile, il revolver, il piccone, le sacche di colpi.
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, torn } from '../stanza/tex.js';
import { armeria, effetti, COLORI } from './guerra.js';
import { schermiVideo } from './schermi.js';

export const Y = -520;
// gli spot della radio, dal sito (museo/data.js · SPOT & SPONSOR)
const SPOT = [['pSX-55V5WDs', 'Latte Materno'], ['gooO59AD_rs', 'Purify'], ['JssRfsHdp7E', 'Clinica Uccidi il Ricordo'], ['sTxUuiy72gg', 'Spedizione su Venere'], ['3wkQ1VnV9MQ', 'Bici Interattiva'], ['idShNGihgTo', 'lucidus'], ['HazCE6VEUZg', 'lucidus news']];
const RECORD = 'kaoss/lucidus-record';
const STENCIL = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
const H = 3.6, HC = 3.2, T = 0.3;   // l'altezza dei muri, il controsoffitto, lo spessore
const INCHIOSTRO = [[0.012, 0.011, 0.01], [0.03, 0.026, 0.02], [0.06, 0.05, 0.03]];
const VETRO = [[1, 0.95, 0.8], [0.9, 0.9, 0.85], [1, 0.75, 0.35]];
const LEGNO = [[0.35, 0.24, 0.14], [0.5, 0.36, 0.22], [0.25, 0.17, 0.1]];
const INTONACO = [[0.62, 0.6, 0.55], [0.5, 0.48, 0.44], [0.72, 0.7, 0.64]];
const MATTONE = [[0.45, 0.22, 0.15], [0.55, 0.3, 0.2], [0.6, 0.58, 0.52]];

/* ---------------- gli attrezzi ---------------- */
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texDi = (c, rep, colore = true) => { const t = new THREE.CanvasTexture(c); if (colore) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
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

/* ================================================================== */
export async function buildGioco2(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  const tick = () => new Promise(res => { requestAnimationFrame(() => res()); setTimeout(res, 60); });
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [], colliders = [], ostacoli = [], coperture = [];
  const at = (x, y, z) => [x, Y + y, z];
  const A = armeria(ctx), E = effetti(g, hi);
  const r = rng(5201);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const tmp = V3(), tmp2 = V3();

  /* ---------------- i materiali ---------------- */
  const tIntS = texDi(intonaco(5202, false)), tIntC = texDi(intonaco(5203, true)), tMat = texDi(mattoni(5204));
  [tIntS, tIntC, tMat].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const muroS = new THREE.MeshStandardMaterial({ map: tIntS, bumpMap: tIntS, bumpScale: 0.6, roughness: 0.92 });
  const muroC = new THREE.MeshStandardMaterial({ map: tIntC, bumpMap: tIntC, bumpScale: 0.4, roughness: 0.6 });
  const mattM = new THREE.MeshStandardMaterial({ map: tMat, bumpMap: tMat, bumpScale: 1.2, roughness: 0.95 });
  const tPavS = texDi(pavimento(5205, false)), tPavC = texDi(pavimento(5206, true));
  [tPavS, tPavC].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  const pavS = new THREE.MeshStandardMaterial({ map: tPavS, bumpMap: tPavS, bumpScale: 0.3, roughness: 0.82 });
  const pavC = new THREE.MeshStandardMaterial({ map: tPavC, roughness: 0.45, metalness: 0.05 });
  const buioM = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1 });
  const ferroM = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.8, roughness: 0.45 });
  const ruggineM = new THREE.MeshStandardMaterial({ color: 0x4a3426, metalness: 0.5, roughness: 0.8 });
  const plasticaM = new THREE.MeshStandardMaterial({ color: 0x3a3631, roughness: 0.6 });
  const plasticaB = new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: 0.55 });
  const pelleM = new THREE.MeshStandardMaterial({ color: 0x6a3a22, roughness: 0.55, metalness: 0.05 });
  const legnoM = new THREE.MeshStandardMaterial({ map: texDi(assiTex(1, '')), roughness: 0.8 });
  const assiM = ['LUCIDUS COMPANY', '', 'LUCIDUS COMPANY', 'LUCIDUS CO.', ''].map((s, i) => new THREE.MeshStandardMaterial({ map: texDi(assiTex(10 + i, s)), roughness: 0.82 }));
  const cromoM = new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.95, roughness: 0.25 });

  /* ---------------- i pezzi uniti per materiale (pochi disegni) ---------------- */
  const secchi = new Map();
  const add = (geo, mat, solido = true) => { const k = mat.uuid + (solido ? 's' : 'n'); if (!secchi.has(k)) secchi.set(k, { mat, solido, geos: [] }); const ng = geo.index ? geo.toNonIndexed() : geo; ['uv1', 'uv2', 'color'].forEach(a => ng.deleteAttribute && ng.deleteAttribute(a)); secchi.get(k).geos.push(ng); };
  const chiudi = () => { secchi.forEach(({ mat, solido, geos }) => { const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.receiveShadow = true; m.castShadow = hi && solido; g.add(m); if (solido) { ostacoli.push(m); coperture.push(m); } geos.forEach(q => q.dispose()); }); secchi.clear(); };
  const scatola = (w, h, d, x, y, z, ry = 0) => { const ge = new THREE.BoxGeometry(w, h, d); if (ry) ge.rotateY(ry); ge.translate(x, y, z); return ge; };

  /* ---------------- LA PIANTA ----------------
     lo studio: x -7..7, z -6..7 · la clinica: x -14..-7, z -6..3
     il varco fra i due: sul muro x = -7, z -1.2..1.8 */
  const SX0 = -7, SX1 = 7, SZ0 = -6, SZ1 = 7, CX0 = -14, CZ1 = 3;
  // LE BARRICATE: finestre con le assi e muri deboli che si sfondano (dall'ondata indicata)
  const BARR = [
    { id: 'finestra nord', tipo: 'finestra', asse: 'x', k: SZ0, c: -3.0, dentro: 1 },
    { id: 'finestra nord-est', tipo: 'finestra', asse: 'x', k: SZ0, c: 3.6, dentro: 1 },
    { id: 'muro est', tipo: 'muro', asse: 'z', k: SX1, c: 0.2, dentro: -1, onda: 2 },
    { id: 'finestra della clinica', tipo: 'finestra', asse: 'z', k: CX0, c: -2.0, dentro: 1 },
    { id: 'muro della clinica', tipo: 'muro', asse: 'x', k: SZ0, c: -10.5, dentro: 1, onda: 4 }
  ];
  const BW = 1.4;
  BARR.forEach(b => { b.y0 = b.tipo === 'finestra' ? 0.8 : 0; b.y1 = b.tipo === 'finestra' ? 2.2 : 2.1; b.nx = b.asse === 'z' ? b.dentro : 0; b.nz = b.asse === 'x' ? b.dentro : 0; b.x = b.asse === 'x' ? b.c : b.k; b.z = b.asse === 'x' ? b.k : b.c; b.ry = Math.atan2(b.nx, b.nz); });
  const aperture = (asse, k) => BARR.filter(b => b.asse === asse && b.k === k).map(b => ({ a0: b.c - BW / 2, a1: b.c + BW / 2, y0: b.y0, y1: b.y1, muro: b.tipo === 'muro' }));
  // un muro dritto con le sue aperture; i buchi dei muri deboli restano vuoti: li riempiono i mattoni staccabili
  function muro(asse, k, a0, a1, ap, mat) {
    const box = (b0, b1, y0, y1) => { if (b1 - b0 < 0.01 || y1 - y0 < 0.01) return; const L = b1 - b0, cc = (b0 + b1) / 2; const ge = asse === 'x' ? scatola(L, y1 - y0, T, cc, (y0 + y1) / 2, k) : scatola(T, y1 - y0, L, k, (y0 + y1) / 2, cc); add(uvMondo(ge, 0.4, 0, H), mat); };
    let cur = a0;
    for (const p of ap.sort((u, v) => u.a0 - v.a0)) { box(cur, p.a0, 0, H); box(p.a0, p.a1, 0, p.y0); box(p.a0, p.a1, p.y1, H); cur = p.a1; }
    box(cur, a1, 0, H);
  }
  muro('x', SZ0, SX0, SX1, aperture('x', SZ0).filter(p => p.a0 > SX0), muroS);                     // nord, studio
  muro('x', SZ1, SX0, SX1, [{ a0: -0.8, a1: 0.8, y0: 0, y1: 2.3 }], muroS);                         // sud: l'ascensore
  muro('z', SX1, SZ0, SZ1, aperture('z', SX1), muroS);                                               // est
  muro('z', SX0, SZ0, SZ1, [{ a0: -1.2, a1: 1.8, y0: 0, y1: 2.5 }], muroS);                         // ovest: il varco per la clinica
  muro('x', SZ0, CX0, SX0, aperture('x', SZ0).filter(p => p.a1 < SX0), muroC);                     // nord, clinica
  muro('x', CZ1, CX0, SX0, [], muroC);                                                              // sud, clinica
  muro('z', CX0, SZ0, CZ1, aperture('z', CX0), muroC);                                               // ovest, clinica
  // i pavimenti, il solaio sopra il controsoffitto
  const pav = (x0, x1, z0, z1, mat, s) => { const ge = new THREE.PlaneGeometry(x1 - x0, z1 - z0); ge.rotateX(-Math.PI / 2); ge.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); add(uvMondo(ge, s), mat); };
  pav(SX0, SX1, SZ0, SZ1, pavS, 0.25); pav(CX0, SX0, SZ0, CZ1, pavC, 0.25);
  { const ge = new THREE.PlaneGeometry(SX1 - CX0, SZ1 - SZ0); ge.rotateX(Math.PI / 2); ge.translate((SX1 + CX0) / 2, H - 0.01, (SZ0 + SZ1) / 2); add(ge, buioM, false); }
  // fuori: la terra nera, i muri delle rovine lontane
  { const ge = new THREE.PlaneGeometry(70, 50); ge.rotateX(-Math.PI / 2); ge.translate(-3, -0.01, -2); const fuoriM = new THREE.MeshStandardMaterial({ map: texDi(pavimento(5207, false), [10, 7]), color: 0x403a34, roughness: 1 }); const m = new THREE.Mesh(ge, fuoriM); m.receiveShadow = true; g.add(m); ostacoli.push(m); }
  [[-3, -17, 30, 6], [19, -2, 6, 26], [-26, -3, 6, 22], [-3, 13, 30, 4]].forEach(([x, z, w, d], i) => { for (let k = 0; k < 6; k++) { const hh = 2 + rng(i * 10 + k)() * 6; add(scatola(w / 6 * 0.9, hh, d / 2, x + (w > d ? (k - 2.5) * w / 6 : 0), hh / 2, z + (w > d ? 0 : (k - 2.5) * d / 6)), mattM); } });
  // le finestre: il telaio di legno, il davanzale, i vetri rotti
  const vetroRottoM = new THREE.MeshStandardMaterial({ color: 0x9ab0b0, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, depthWrite: false });
  BARR.forEach(b => {
    b.gr = new THREE.Group(); b.gr.position.set(b.x, 0, b.z); b.gr.rotation.y = b.ry; g.add(b.gr);
    if (b.tipo === 'finestra') {
      const P = [];
      P.push(scatola(BW + 0.24, 0.08, T + 0.14, 0, b.y0 - 0.04, 0.02), scatola(BW + 0.2, 0.1, T, 0, b.y1 + 0.05, 0));
      for (const s of [-1, 1]) P.push(scatola(0.1, b.y1 - b.y0 + 0.2, T, s * (BW / 2 + 0.05), (b.y0 + b.y1) / 2, 0));
      P.push(scatola(0.05, b.y1 - b.y0, 0.06, 0, (b.y0 + b.y1) / 2, -0.08), scatola(BW, 0.05, 0.06, 0, (b.y0 + b.y1) / 2, -0.08));
      const m = new THREE.Mesh(mergeGeometries(P.map(q => q.toNonIndexed()), false), legnoM); m.castShadow = hi; m.receiveShadow = true; b.gr.add(m); ostacoli.push(m);
      // i vetri: schegge rimaste nel telaio
      for (let k = 0; k < 4; k++) { const s = new THREE.Shape(); const x0 = (k % 2 ? 0.05 : -BW / 2 + 0.05), y0 = k < 2 ? b.y0 + 0.05 : (b.y0 + b.y1) / 2 + 0.05; s.moveTo(x0, y0); s.lineTo(x0 + 0.55, y0); s.lineTo(x0 + 0.1 + r() * 0.3, y0 + 0.1 + r() * 0.35); s.lineTo(x0, y0 + 0.2 + r() * 0.3); const vm = new THREE.Mesh(new THREE.ShapeGeometry(s), vetroRottoM); vm.position.z = -0.08; vm.raycast = () => { }; b.gr.add(vm); }
      b.n = 5; b.max = 5; b.rotto = true;
    } else {
      // il muro debole: mattoni staccabili, dentro l'intonaco, fuori il mattone
      b.pezzi = []; b.rotto = false; b.n = 0; b.max = 5;
      const cols = 4, rows = 7, cw = BW / cols, rh = (b.y1 - b.y0) / rows;
      b.gr.updateMatrix();
      // i gruppi delle facce del cubo: +x -x +y -y +z -z; il +z del telaio guarda dentro: li' l'intonaco, il resto mattone
      const intM = b.c < SX0 && b.asse === 'x' ? muroC : muroS, mats = [mattM, mattM, mattM, mattM, intM, mattM];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const ge = new THREE.BoxGeometry(cw - 0.004, rh - 0.004, T); ge.translate(-BW / 2 + (i + 0.5) * cw, b.y0 + (j + 0.5) * rh, 0);
        ge.applyMatrix4(b.gr.matrix);   // nelle coordinate della stanza: l'intonaco combacia col muro intorno
        uvMondo(ge, 0.4, 0, H);
        const lc = new THREE.Vector3(); ge.computeBoundingBox(); ge.boundingBox.getCenter(lc); ge.translate(-lc.x, -lc.y, -lc.z);
        const m = new THREE.Mesh(ge, mats); m.position.copy(lc); m.castShadow = hi; m.receiveShadow = true; g.add(m);
        m.userData = { pezzoMuro: true, b, hp: 2.2, j, i }; ostacoli.push(m); coperture.push(m); b.pezzi.push(m);
      }
      // i bordi rotti, dentro e fuori: compaiono quando il muro cede
      b.bordi = [1, -1].map(s => { const bm = bordoRotto(5500 + b.c * 10 + s, BW + 1.0, b.y1 + 0.35, BW, b.y1, b.c < SX0); bm.position.set(0, (b.y1 + 0.35) / 2, s * (T / 2 + 0.014)); if (s < 0) bm.rotation.y = Math.PI; bm.visible = false; b.gr.add(bm); return bm; });
    }
    // le assi: inchiodate dalla parte di dentro, storte
    b.assi = []; const ys = b.tipo === 'finestra' ? [0.98, 1.26, 1.52, 1.78, 2.04] : [0.3, 0.68, 1.06, 1.44, 1.82];
    ys.forEach((y, i) => { const a = new THREE.Mesh(new THREE.BoxGeometry(BW + 0.36, 0.17, 0.035), assiM[i % assiM.length]); a.position.set((r() - 0.5) * 0.08, y, T / 2 + 0.03 + i * 0.004); a.rotation.z = (i % 2 ? 1 : -1) * (0.12 + r() * 0.22); a.castShadow = hi; a.raycast = () => { }; a.visible = b.tipo === 'finestra'; a.userData.casa = { p: a.position.clone(), rz: a.rotation.z }; b.gr.add(a); b.assi.push(a); });
    b.coda = [];
  });
  chiudi();
  await tick();

  /* ---------------- il controsoffitto: piastrelle che cadono ---------------- */
  const tCiel = (() => { const c = tela(128, 128), f = c.getContext('2d'), rr = rng(5210); f.fillStyle = '#8e887a'; f.fillRect(0, 0, 128, 128); for (let i = 0; i < 300; i++) { f.fillStyle = `rgba(60,56,48,${rr() * 0.4})`; f.fillRect(rr() * 128, rr() * 128, 1.5, 1.5); } f.fillStyle = 'rgba(110,80,40,.25)'; torn(f, rr, 50 + rr() * 30, 60, 30, 24, 0.5, 20); f.fill(); f.strokeStyle = '#3a3630'; f.lineWidth = 6; f.strokeRect(0, 0, 128, 128); return texDi(c); })();
  const cielM = new THREE.MeshStandardMaterial({ map: tCiel, roughness: 0.95 });
  const QS = 0.6, celle = [];
  for (let x = CX0 + QS / 2; x < SX1; x += QS) for (let z = SZ0 + QS / 2; z < SZ1; z += QS) { if (x < SX0 && z > CZ1) continue; if (r() < 0.1) continue; celle.push([x, z]); }
  const cielo = new THREE.InstancedMesh(new THREE.BoxGeometry(QS - 0.01, 0.025, QS - 0.01), cielM, celle.length);
  const Mx = new THREE.Matrix4(), Qx = new THREE.Quaternion(), Sx = V3(1, 1, 1), Ex = new THREE.Euler(), colT = new THREE.Color();
  celle.forEach(([x, z], i) => { const st = r() < 0.07; Ex.set(st ? (r() - 0.5) * 0.5 : 0, 0, st ? (r() - 0.5) * 0.5 : 0); Qx.setFromEuler(Ex); Mx.compose(V3(x, HC - (st ? 0.15 : 0), z), Qx, Sx); cielo.setMatrixAt(i, Mx); const v = 0.5 + r() * 0.35; colT.setRGB(v, v * (0.95 + r() * 0.05), v * 0.9); cielo.setColorAt(i, colT); });
  cielo.receiveShadow = true; cielo.userData.cielo = true; g.add(cielo); ostacoli.push(cielo);
  const cadute = new Set();
  // la griglia di alluminio: le T che reggono le piastrelle
  { const P = []; for (let x = CX0; x <= SX1 + 0.01; x += QS) P.push(scatola(0.025, 0.03, x < SX0 ? CZ1 - SZ0 : SZ1 - SZ0, x, HC + 0.01, x < SX0 ? (SZ0 + CZ1) / 2 : (SZ0 + SZ1) / 2)); for (let z = SZ0; z <= SZ1 + 0.01; z += QS) P.push(scatola(z > CZ1 ? SX1 - SX0 : SX1 - CX0, 0.03, 0.025, z > CZ1 ? 0 : (CX0 + SX1) / 2, HC + 0.01, z)); const m = new THREE.Mesh(mergeGeometries(P.map(q => q.toNonIndexed()), false), new THREE.MeshStandardMaterial({ color: 0x8a8880, metalness: 0.6, roughness: 0.5 })); m.raycast = () => { }; g.add(m); }
  // i cavi che pendono dai buchi
  { const pts = []; for (let k = 0; k < 26; k++) { const x = CX0 + 1 + r() * (SX1 - CX0 - 2), z = SZ0 + 1 + r() * (SZ1 - SZ0 - 2); if (x < SX0 && z > CZ1) continue; const l = 0.4 + r() * 1.4; let px = x, pz = z, py = HC + 0.2; for (let s = 0; s < 6; s++) { const ny = py - l / 6, nx2 = px + (r() - 0.5) * 0.12, nz2 = pz + (r() - 0.5) * 0.12; pts.push(px, py, pz, nx2, ny, nz2); px = nx2; py = ny; pz = nz2; } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(ge, new THREE.LineBasicMaterial({ color: 0x050505 })); l.raycast = () => { }; g.add(l); }
  function cadePiastrella(id, spinta) {
    if (id == null || cadute.has(id)) return; cadute.add(id);
    cielo.getMatrixAt(id, Mx); const p = V3().setFromMatrixPosition(Mx);
    Mx.makeScale(0, 0, 0); cielo.setMatrixAt(id, Mx); cielo.instanceMatrix.needsUpdate = true;
    const m = new THREE.Mesh(cielo.geometry, cielM); m.position.copy(p); m.castShadow = hi; m.raycast = () => { }; g.add(m);
    E.lancia(m, V3((r() - 0.5) * 1.2 + (spinta ? spinta.x : 0), -0.5, (r() - 0.5) * 1.2 + (spinta ? spinta.z : 0)), V3((r() - 0.5) * 6, (r() - 0.5) * 2, (r() - 0.5) * 6), false);
    E.emetti(p, V3(0, -0.5, 0), 16, 1.2, COLORI.POLVERE, 1.4);
    detriti(m, 30);
  }
  const rovine = [];
  function detriti(m, vita) { rovine.push({ m, t: vita }); if (rovine.length > 60) { const o = rovine.shift(); o.m.parent && o.m.parent.remove(o.m); } }

  /* ---------------- i buchi dei colpi ---------------- */
  const NBUCHI = hi ? 260 : 120;
  const buchi = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: texDi(bucoTex()), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }), NBUCHI);
  for (let i = 0; i < NBUCHI; i++) { Mx.makeScale(0, 0, 0); buchi.setMatrixAt(i, Mx); }
  buchi.raycast = () => { }; buchi.frustumCulled = false; buchi.renderOrder = 2; g.add(buchi);
  let bN = 0; const Z1 = V3(0, 0, 1);
  const buco = (p, n, s) => { Qx.setFromUnitVectors(Z1, n); Qx.multiply(new THREE.Quaternion().setFromAxisAngle(Z1, r() * 6.28)); Mx.compose(tmp2.copy(p).addScaledVector(n, 0.004), Qx, Sx.set(s, s, s)); buchi.setMatrixAt(bN, Mx); bN = (bN + 1) % NBUCHI; buchi.instanceMatrix.needsUpdate = true; Sx.set(1, 1, 1); };

  /* ---------------- le scritte sui muri ---------------- */
  const scrivi = (righe, w, h, x, y, z, ry, seed, col) => { const m = scrittaMesh(righe, w, h, seed, col); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  scrivi([['LUCIDUS', 1.15, true], ['COMPANY', 0.75]], 3.6, 1.7, 0.3, 2.0, SZ0 + T / 2 + 0.012, 0, 5301);
  scrivi([['LUCIDUS ILLUMINA', 1], ['ANCHE L\'INFERNO', 1]], 3.4, 1.2, SX1 - T / 2 - 0.012, 1.9, 4.2, -Math.PI / 2, 5302);
  scrivi([['LAMPADE', 1], ['GRATIS', 1]], 2.6, 1.6, SX0 + T / 2 + 0.012, 2.0, 4.6, Math.PI / 2, 5303);
  scrivi([['LUCIDUS', 1, true], ['COMPANY', 0.7]], 2.8, 1.3, -10.8, 2.5, CZ1 - T / 2 - 0.012, Math.PI, 5304);
  scrivi([['LAMPADE GRATIS', 1]], 3.2, 0.7, -9.6, 1.2, CZ1 - T / 2 - 0.012, Math.PI, 5305, '#1e1c1a');
  scrivi([['LUCIDUS ILLUMINA', 1], ['ANCHE L\'INFERNO', 1]], 3.0, 1.0, CX0 + T / 2 + 0.012, 2.4, 1.0, Math.PI / 2, 5306);
  scrivi([['NON SPEGNERE', 1], ['MAI LA LUCE', 1]], 1.6, 0.8, -4.2, 1.4, SZ0 + T / 2 + 0.012, 0, 5307, '#5a1410');
  scrivi([['LUCIDUS COMPANY', 1]], 2.4, 0.4, 4.0, 2.75, SZ1 - T / 2 - 0.012, Math.PI, 5308);

  /* ---------------- i mobili e le cose (collidono) ---------------- */
  const col = (x, z, w, d) => colliders.push({ x, z, w, d });
  // il pilastro: LAMPADE GRATIS · LUCIDUS COMPANY
  add(uvMondo(scatola(0.6, H, 0.6, 2.6, H / 2, -1.2), 0.4, 0, H), muroS); col(2.6, -1.2, 0.6, 0.6);
  scrivi([['LAMPADE', 1], ['GRATIS', 1]], 0.56, 0.6, 2.6, 2.3, -1.2 + 0.302, 0, 5309);
  scrivi([['LUCIDUS', 1], ['COMPANY', 1]], 0.56, 0.5, 2.6 - 0.302, 1.7, -1.2, -Math.PI / 2, 5310);
  // il tavolo col fucile, vicino all'ascensore
  const tavolo = (x, z, w, d, ry = 0) => { add(scatola(w, 0.05, d, x, 0.78, z, ry), legnoM); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lx = sx * (w / 2 - 0.05), lz = sz * (d / 2 - 0.05); add(scatola(0.05, 0.76, 0.05, x + lx * Math.cos(ry) + lz * Math.sin(ry), 0.38, z - lx * Math.sin(ry) + lz * Math.cos(ry)), ferroM); } col(x, z, ry ? d : w, ry ? w : d); };
  tavolo(2.0, 5.3, 1.3, 0.6);
  // la scrivania lunga coi monitor e le cassette (muro ovest dello studio)
  add(scatola(0.8, 0.06, 2.8, -6.3, 0.76, 4.3), plasticaB); add(scatola(0.75, 0.7, 0.05, -6.3, 0.38, 2.95), plasticaB); add(scatola(0.75, 0.7, 0.05, -6.3, 0.38, 5.65), plasticaB); add(scatola(0.7, 0.55, 0.5, -6.3, 0.35, 3.4), plasticaB);
  col(-6.3, 4.3, 0.9, 2.9);
  // le cassette VHS impilate
  const vhsM = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }), etM = new THREE.MeshStandardMaterial({ color: 0xc8c0a8, roughness: 0.8 });
  for (let k = 0; k < 14; k++) { const x = -6.5 + r() * 0.3, z = 3.0 + r() * 2.4, yb = 0.8 + (k % 4) * 0.026; add(scatola(0.19, 0.025, 0.1, x, yb, z, r() * 0.6), vhsM); }
  for (let k = 0; k < 12; k++) { const x = -5 + r() * 9, z = -4 + r() * 9; if (Math.abs(x - 2.6) < 0.6 && Math.abs(z + 1.2) < 0.6) continue; add(scatola(0.19, 0.025, 0.1, x, 0.013, z, r() * 6), vhsM, false); add(scatola(0.12, 0.002, 0.06, x, 0.027, z, 0), etM, false); }
  // il treppiede con la telecamera da studio
  const treppiede = (x, z, ry) => {
    for (let k = 0; k < 3; k++) { const a = ry + k * 2.094; const ge = new THREE.CylinderGeometry(0.015, 0.02, 1.45, 6); ge.translate(0, 0.72, 0); ge.rotateX(0.32); ge.rotateY(a); ge.translate(x, 0, z); add(ge, ferroM); }
    add(scatola(0.22, 0.26, 0.5, x, 1.52, z, ry), plasticaM); { const ge = new THREE.CylinderGeometry(0.09, 0.1, 0.22, 14); ge.rotateX(Math.PI / 2); ge.rotateY(ry); ge.translate(x + Math.sin(ry) * 0.3, 1.52, z + Math.cos(ry) * 0.3); add(ge, ferroM); }
    add(scatola(0.06, 0.06, 0.4, x - Math.sin(ry) * 0.35, 1.45, z - Math.cos(ry) * 0.35, ry), ferroM);
    col(x, z, 0.6, 0.6);
  };
  treppiede(-1.1, 2.8, 2.8); treppiede(3.6, 2.4, -2.2); treppiede(-11.4, 0.6, 1.2);
  // la poltrona da dentista: la seduta, lo schienale, il braccio con la lampada, il riunito
  const poltrona = (x, z, ry) => {
    const R = (lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    { const [px, pz] = R(0, 0); const ge = new THREE.CylinderGeometry(0.22, 0.3, 0.45, 16); ge.translate(px, 0.22, pz); add(ge, plasticaB); }
    { const ge = new RoundedBoxGeometry(0.62, 0.14, 0.75, 2, 0.05); ge.translate(0, 0.55, 0.05); ge.rotateY(ry); ge.translate(x, 0, z); add(ge, pelleM); }
    { const ge = new RoundedBoxGeometry(0.58, 0.12, 0.8, 2, 0.05); ge.rotateX(-1.05); ge.translate(0, 0.95, -0.4); ge.rotateY(ry); ge.translate(x, 0, z); add(ge, pelleM); }
    { const ge = new RoundedBoxGeometry(0.5, 0.12, 0.6, 2, 0.05); ge.rotateX(0.35); ge.translate(0, 0.5, 0.62); ge.rotateY(ry); ge.translate(x, 0, z); add(ge, pelleM); }
    { const ge = new RoundedBoxGeometry(0.28, 0.1, 0.2, 2, 0.04); ge.translate(0, 1.32, -0.72); ge.rotateY(ry); ge.translate(x, 0, z); add(ge, pelleM); }
    { const [px, pz] = R(0.55, -0.1); add(scatola(0.06, 1.7, 0.06, px, 0.85, pz), cromoM); const ge = new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8); ge.rotateZ(Math.PI / 2); ge.translate(0.1, 0, 0); ge.rotateY(ry + 0.5); ge.translate(px, 1.72, pz); add(ge, cromoM); const [lx, lz] = R(-0.05, 0.25); const lg = new THREE.CylinderGeometry(0.06, 0.14, 0.12, 16); lg.translate(lx, 1.62, lz); add(lg, plasticaB); }
    { const [px, pz] = R(-0.6, 0.3); add(scatola(0.4, 0.04, 0.3, px, 0.95, pz, ry), plasticaB); add(scatola(0.05, 0.95, 0.05, px, 0.47, pz), cromoM); for (let k = 0; k < 5; k++) add(scatola(0.012, 0.012, 0.2, px - 0.12 + k * 0.06, 0.98, pz, ry), cromoM); }
    const [cx2, cz2] = R(0, 0.1); col(cx2, cz2, 0.85, 0.85);
  };
  poltrona(-2.8, 0.9, 0.7); poltrona(-12.4, -3.4, 0.3); poltrona(-8.6, -3.6, -0.4);
  // la fila di sedie della sala d'attesa
  for (let k = 0; k < 5; k++) { const x = -13.2 + k * 0.6; add(scatola(0.48, 0.05, 0.45, x, 0.45, 2.5), plasticaM); add(scatola(0.48, 0.5, 0.05, x, 0.72, 2.72), plasticaM); add(scatola(0.04, 0.45, 0.04, x - 0.2, 0.22, 2.3), ferroM); add(scatola(0.04, 0.45, 0.04, x + 0.2, 0.22, 2.3), ferroM); }
  col(-12.0, 2.5, 3.1, 0.6);
  // l'armadietto della clinica
  add(scatola(1.2, 1.9, 0.45, -8.0, 0.95, 2.6), plasticaB); col(-8.0, 2.6, 1.2, 0.5);
  // le macerie per terra
  { const pietre = []; const mucchio = (x, z, n, s) => { for (let k = 0; k < n; k++) pietre.push([x + (r() - 0.5) * s, z + (r() - 0.5) * s, 0.04 + r() * 0.1]); }; mucchio(-4.5, -4.8, 18, 1.4); mucchio(5.8, -4.6, 14, 1.2); mucchio(0.5, -0.5, 10, 2.2); mucchio(-10.2, -1.2, 12, 1.6); mucchio(4.5, 5.6, 8, 1.2);
    const ge = new THREE.DodecahedronGeometry(1, 0), mm = new THREE.InstancedMesh(ge, new THREE.MeshStandardMaterial({ color: 0x8a847a, roughness: 1 }), pietre.length);
    pietre.forEach(([x, z, s], i) => { Ex.set(r() * 3, r() * 3, r() * 3); Qx.setFromEuler(Ex); Mx.compose(V3(x, s * 0.4, z), Qx, V3(s * (1 + r()), s * 0.6, s * (1 + r()))); mm.setMatrixAt(i, Mx); });
    mm.receiveShadow = true; mm.castShadow = hi; mm.raycast = () => { }; g.add(mm); }
  // i fogli per terra
  { const fogli = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.21, 0.29), new THREE.MeshStandardMaterial({ color: 0xcfc8b4, roughness: 0.9, side: THREE.DoubleSide }), 70);
    for (let i = 0; i < 70; i++) { const x = CX0 + 0.5 + r() * (SX1 - CX0 - 1), z = SZ0 + 0.5 + r() * (SZ1 - SZ0 - 1); Ex.set(-Math.PI / 2 + (r() - 0.5) * 0.2, 0, r() * 6); Qx.setFromEuler(Ex); Mx.compose(V3(x, 0.006 + i * 0.0002, z), Qx, Sx); fogli.setMatrixAt(i, Mx); const v = 0.5 + r() * 0.5; fogli.setColorAt(i, colT.setRGB(v, v * 0.96, v * 0.86)); }
    fogli.raycast = () => { }; fogli.receiveShadow = true; g.add(fogli); }
  // l'americana: il traliccio delle luci sopra lo studio
  { const P = []; const trave = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (const [dy, dx] of [[0, -0.15], [0, 0.15], [0.28, 0]]) { const ge = new THREE.CylinderGeometry(0.022, 0.022, L, 6); ge.rotateX(Math.PI / 2); ge.translate(dx, 2.85 + dy, 0); ge.rotateY(a); ge.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); P.push(ge); } };
    trave(-4.5, -3.5, 4.5, -3.5); trave(-4.5, 4.5, 4.5, 4.5); trave(-4.5, -3.5, -4.5, 4.5); trave(4.5, -3.5, 4.5, 4.5);
    for (const [x, z] of [[-4.5, -3.5], [4.5, -3.5], [-4.5, 4.5], [4.5, 4.5]]) { const ge = new THREE.CylinderGeometry(0.012, 0.012, HC - 3.1, 4); ge.translate(x, (HC + 3.1) / 2, z); P.push(ge); }
    const m = new THREE.Mesh(mergeGeometries(P.map(q => q.toNonIndexed()), false), ferroM); m.castShadow = hi; m.raycast = () => { }; g.add(m);
    // i fari appesi
    for (const [x, z, ax, az] of [[-3, -3.5, 0, -6], [0, -3.5, 0.5, -6], [3, -3.5, 1, -6], [-4.5, 1, -7, 1], [4.5, 0, 7, -1], [-1.5, 4.5, -2, 1]]) { const f = new THREE.Group(); f.position.set(x, 2.7, z); g.add(f); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.32, 14), plasticaM); c.rotation.x = Math.PI / 2; f.add(c); f.lookAt(V3(ax, Y + 1.0, az)); c.raycast = () => { }; } }
  // la parete del set: pannelli bianchi che si spaccano
  const pannelli = []; const panM = new THREE.MeshStandardMaterial({ map: texDi((() => { const c = tela(256, 256), f = c.getContext('2d'), rr = rng(5320); f.fillStyle = '#d8d4c8'; f.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(80,70,60,${rr() * 0.2})`; torn(f, rr, rr() * 256, rr() * 256, 10 + rr() * 40, 8 + rr() * 30, 0.5, 14); f.fill(); } return c; })()), roughness: 0.85 });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.78), panM); m.position.set(5.0, 0.42 + j * 0.8, -4.4 + i * 0.8); m.castShadow = hi; m.receiveShadow = true; m.userData = { pannello: true, hp: 2.5 }; g.add(m); ostacoli.push(m); coperture.push(m); pannelli.push(m); }
  add(scatola(0.08, 2.5, 0.06, 5.0, 1.25, -4.85), legnoM); add(scatola(0.08, 2.5, 0.06, 5.0, 1.25, -2.0), legnoM); add(scatola(0.08, 0.06, 2.9, 5.0, 2.45, -3.4), legnoM); add(scatola(0.5, 0.06, 0.06, 5.25, 0.03, -4.85), legnoM); add(scatola(0.5, 0.06, 0.06, 5.25, 0.03, -2.0), legnoM);
  col(5.0, -3.4, 0.2, 2.9);
  chiudi();
  await tick();

  /* ---------------- I TELEVISORI: con le pubblicita' vere, o col marchio ---------------- */
  // il marchio che gira sui televisori senza video: LUCIDUS, gli slogan, la neve
  const iC = tela(320, 240), iF = iC.getContext('2d'), iT = texDi(iC); const identM = new THREE.MeshBasicMaterial({ map: iT, toneMapped: false });
  const nC = tela(160, 120), nF = nC.getContext('2d'), nT = texDi(nC); const neveM = new THREE.MeshBasicMaterial({ map: nT, toneMapped: false });
  const SLOGAN = ['LUCIDUS ILLUMINA ANCHE L\'INFERNO', 'LAMPADE GRATIS', 'UNA LUCE CHE TI È AMICA', 'NON SPEGNERE MAI LA LUCE', 'LUCIDUS TI VEDE'];
  const disegnaIdent = t => {
    const f = iF; const gr = f.createRadialGradient(160, 110, 10, 160, 120, 220); gr.addColorStop(0, '#5a5e64'); gr.addColorStop(1, '#0e1012'); f.fillStyle = gr; f.fillRect(0, 0, 320, 240);
    const fase = Math.floor(t / 3.2) % SLOGAN.length;
    marchio(f, 138, 92, 52, '#f0eee8'); f.fillStyle = '#f0eee8'; f.textAlign = 'center'; f.font = `900 38px ${STENCIL}`; f.fillText('LUCIDUS', 160, 132); f.font = '600 15px Arial, sans-serif'; f.fillText('C O M P A N Y', 160, 152);
    f.font = `900 15px ${STENCIL}`; f.fillText(SLOGAN[fase], 160, 192);
    for (let k = 0; k < 5; k++) { const y = Math.random() * 236 | 0, hh = 2 + (Math.random() * 6 | 0); f.drawImage(iC, 0, y, 320, hh, (Math.random() - 0.5) * 30, y, 320, hh); }
    const id = f.getImageData(0, 0, 320, 240), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 70; d[i] += n; d[i + 1] += n; d[i + 2] += n; } f.putImageData(id, 0, 0);
    f.fillStyle = 'rgba(0,0,0,.3)'; for (let y = (t * 40 | 0) % 3; y < 240; y += 3) f.fillRect(0, y, 320, 1);
    f.fillStyle = 'rgba(255,255,255,.07)'; f.fillRect(0, (t * 60) % 300 - 30, 320, 22);
    iT.needsUpdate = true;
  };
  const disegnaNeve = () => { const id = nF.createImageData(160, 120), d = id.data; for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } nF.putImageData(id, 0, 0); if (Math.random() < 0.15) { nF.fillStyle = 'rgba(10,10,10,.7)'; nF.font = `900 28px ${STENCIL}`; nF.textAlign = 'center'; nF.fillText('LUCIDUS', 80, 70); } nT.needsUpdate = true; };
  const rottiM = [0, 1, 2].map(i => new THREE.MeshBasicMaterial({ map: texDi(rottoTex(5400 + i)), color: 0x9a9a9a }));
  const casseM = [new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.5 })];
  const video = schermiVideo(ctx, { coperture, volume: 0.75 });
  const tvs = [];
  const tv = (sz, x, y, z, guardaX, guardaZ, opt = {}) => {
    const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = Math.atan2(guardaX - x, guardaZ - z); if (opt.inclina) gr.rotation.x = opt.inclina; g.add(gr);
    const corpo = new THREE.Group(); gr.add(corpo);   // dondola, se e' appeso
    const cassa = new THREE.Mesh(new RoundedBoxGeometry(sz * 1.32, sz, sz * 0.95, 3, sz * 0.06), casseM[opt.cassa != null ? opt.cassa : (r() * 3) | 0]); cassa.castShadow = hi; corpo.add(cassa);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(sz * 1.2, sz * 0.88, 0.02), plasticaM); cornice.position.z = sz * 0.475 - 0.004; corpo.add(cornice);
    const w = sz * 1.0, h = sz * 0.75;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), opt.mat || identM); sc.position.set(-sz * 0.08, 0, sz * 0.475 + 0.012); corpo.add(sc);   // davanti alla cornice: prima ci finiva dietro e non si vedeva
    for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(sz * 0.04, sz * 0.04, 0.02, 10), cromoM); m.rotation.x = Math.PI / 2; m.position.set(sz * 0.52, sz * (0.15 - k * 0.2), sz * 0.48); corpo.add(m); }
    const o = { gr, corpo, cassa, sc, w, h, hp: 2, rotto: false, appeso: !!opt.appeso, fase: r() * 6, video: null, mat: opt.mat || identM };
    if (opt.appeso) { for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, HC - y - sz / 2, 4), ferroM); c.position.set(s * sz * 0.45, sz / 2 + (HC - y - sz / 2) / 2, 0); c.raycast = () => { }; corpo.add(c); } }
    [cassa, sc, cornice].forEach(m => { m.userData.tv = o; ostacoli.push(m); });
    tvs.push(o); return o;
  };
  // con la pubblicita' (le prime quattro, la quinta solo sui computer forti)
  const spotTV = [
    tv(0.62, -1.2, 2.45, -2.4, 0.5, 4, { appeso: true, cassa: 0 }),
    tv(0.62, 3.3, 2.45, 3.2, -2, -1, { appeso: true, cassa: 2 }),
    tv(0.8, 6.15, 1.25, 3.4, 0, 3.0, { cassa: 1 }),
    tv(0.6, -13.55, 2.05, 0.4, -8, 0.4, { cassa: 0 }),
    hi ? tv(0.5, -6.35, 1.05, 4.6, 0, 4.6, { cassa: 2 }) : null
  ].filter(Boolean);
  // il carrello sotto al televisore grande, la staffa della clinica
  add(scatola(0.9, 0.06, 0.8, 6.15, 0.82, 3.4), ferroM); add(scatola(0.9, 0.06, 0.8, 6.15, 0.2, 3.4), ferroM); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(scatola(0.04, 0.8, 0.04, 6.15 + sx * 0.4, 0.45, 3.4 + sz * 0.35), ferroM); col(6.15, 3.4, 0.9, 0.85);
  add(scatola(0.5, 0.05, 0.4, -13.62, 1.72, 0.4), ferroM); add(scatola(0.05, 0.35, 0.05, -13.82, 1.58, 0.4), ferroM);
  chiudi();
  let spotN = 0;
  spotTV.forEach(o => { const [id, titolo] = SPOT[spotN++ % SPOT.length]; o.video = video.aggiungi(o.sc, o.w, o.h, id, identM, titolo); o.titolo = titolo; });
  // senza video: il marchio, la neve
  tv(0.55, 0.4, 2.5, 1.3, 0, 6, { appeso: true, mat: neveM });
  tv(0.5, -6.3, 1.05, 3.4, 0, 3.4, { mat: identM, cassa: 0 });
  const pila = (x, z, gx, gz) => { tv(0.62, x, 0.31, z, gx, gz, { mat: neveM }); tv(0.58, x + 0.08, 0.31 + 0.6, z + 0.04, gx, gz, { mat: identM }); tv(0.5, x - 0.05, 0.31 + 1.16, z - 0.02, gx, gz + 0.5, { mat: neveM }); col(x, z, 0.9, 0.9); };
  pila(-6.1, -4.9, 0, 0); pila(-13.2, -5.0, -9, 0);
  tv(0.45, -8.0, 2.12, 2.55, -8.0, 0, { mat: identM });

  function rompiTV(o, dir) {
    if (o.rotto) return; o.rotto = true;
    const mat = rottiM[(r() * 3) | 0];
    if (o.video) { video.rompi(o.video, mat); punti(50, 'silenzio +50'); if (o.titolo) say('«' + o.titolo + '» tace'); } else o.sc.material = mat;
    o.mat = mat; o.fumo = 4;
    o.sc.getWorldPosition(tmp); g.worldToLocal(tmp);
    E.emetti(tmp, dir || V3(0, 0.4, 0), 24, 2.4, VETRO, 1.2); E.emetti(tmp, V3(0, 0.8, 0), 14, 3.2, COLORI.SCINTILLA, 1.6);
    suono('vetro', 0.8); suono('zap', 0.6);
    if (o.appeso && r() < 0.5) { o.cade = 0.001; }
  }

  /* ---------------- LE LUCI ---------------- */
  const emi = new THREE.HemisphereLight(0x3a3e48, 0x0c0a08, hi ? 0.32 : 0.45); g.add(emi);
  const tubi = [];
  const neon = (x, z, ruota) => { const m = new THREE.Mesh(new THREE.BoxGeometry(ruota ? 0.2 : 1.25, 0.05, ruota ? 1.25 : 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8f0ff, emissiveIntensity: 1.6 })); m.position.set(x, HC - 0.03, z); m.raycast = () => { }; g.add(m); const l = new THREE.PointLight(0xdfe6ff, 5, 8.5, 1.4); l.position.set(x, HC - 0.35, z); g.add(l); tubi.push({ m, l, stato: 'on', t: r() * 5, lv: 1, base: 5 }); };
  neon(-3.2, 2.4); neon(3.5, -1.8, true); neon(-10.5, -1.2);
  const faro = new THREE.SpotLight(0xffe2b8, hi ? 16 : 13, 14, 0.62, 0.8, 1.3); faro.position.set(0, 2.7, -3.4); faro.target.position.set(0.3, 1.9, SZ0); g.add(faro, faro.target);
  const emergenza = new THREE.PointLight(0xff2210, 2.2, 6, 1.5); emergenza.position.set(0, 2.55, SZ1 - 0.4); g.add(emergenza);
  const emM = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.08), new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff1a0a, emissiveIntensity: 2 })); emM.position.set(0, 2.6, SZ1 - T / 2 - 0.05); g.add(emM);
  // la torcia: in mano, sempre accesa (T per spegnerla)
  const torcia = new THREE.SpotLight(0xfff0d8, 0, 14, 0.5, 0.85, 1.6); torcia.position.set(0.22, -0.18, 0.1); torcia.target.position.set(0.05, -0.1, -4);
  if (hi) { torcia.castShadow = true; torcia.shadow.mapSize.set(1024, 1024); torcia.shadow.bias = -0.0008; torcia.shadow.camera.near = 0.2; torcia.shadow.camera.far = 16; }
  let torciaOn = true;
  // le lampadine dei nemici: poche luci vere, date ai piu' vicini
  const luciB = Array.from({ length: hi ? 4 : 2 }, () => { const l = new THREE.PointLight(0xffc27a, 0, 5.5, 1.7); g.add(l); return l; });
  // la polvere nell'aria, il fumo sotto il soffitto
  const NPOL = hi ? 500 : 220, polP = new Float32Array(NPOL * 3);
  for (let i = 0; i < NPOL; i++) { polP[i * 3] = CX0 + r() * (SX1 - CX0); polP[i * 3 + 1] = r() * HC; polP[i * 3 + 2] = SZ0 + r() * (SZ1 - SZ0); }
  const polG = new THREE.BufferGeometry(); polG.setAttribute('position', new THREE.BufferAttribute(polP, 3));
  const polvere = new THREE.Points(polG, new THREE.PointsMaterial({ size: 0.018, color: 0xd8c8a8, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); polvere.raycast = () => { }; polvere.frustumCulled = false; g.add(polvere);
  const fumoT = texDi((() => { const c = tela(128, 128), f = c.getContext('2d'); const gg = f.createRadialGradient(64, 64, 4, 64, 64, 64); gg.addColorStop(0, 'rgba(200,190,170,.5)'); gg.addColorStop(1, 'rgba(200,190,170,0)'); f.fillStyle = gg; f.fillRect(0, 0, 128, 128); return c; })());
  const fumi = Array.from({ length: hi ? 14 : 7 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fumoT, transparent: true, opacity: 0.12, depthWrite: false })); s.position.set(CX0 + 1 + r() * (SX1 - CX0 - 2), 2.3 + r() * 0.8, SZ0 + 1 + r() * (SZ1 - SZ0 - 2)); const k = 3 + r() * 3; s.scale.set(k, k * 0.5, 1); s.raycast = () => { }; g.add(s); return { s, v: (r() - 0.5) * 0.08 }; });

  /* ---------------- L'ASCENSORE (sul muro sud): da li' si torna ---------------- */
  const acciaioM = new THREE.MeshStandardMaterial({ color: 0x8a8c90, metalness: 0.85, roughness: 0.35 });
  const anteA = [-1, 1].map(k => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.28, 0.05), acciaioM); a.position.set(k * 0.39, 1.14, SZ1 - 0.05); g.add(a); return a; });
  const dispC = tela(128, 48), dispF = dispC.getContext('2d'); dispF.fillStyle = '#100404'; dispF.fillRect(0, 0, 128, 48); dispF.fillStyle = '#ff2a1a'; dispF.font = 'bold 34px monospace'; dispF.textAlign = 'center'; dispF.fillText('∞', 64, 36);
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), new THREE.MeshBasicMaterial({ map: texDi(dispC), toneMapped: false })); disp.position.set(0, 2.45, SZ1 - T / 2 - 0.01); disp.rotation.y = Math.PI; g.add(disp);
  const nAsc = { id: 'ascensore', label: 'l\'ascensore', view: view(at(0, 1.6, SZ1 - 1.6), at(0, 1.3, SZ1)) }; nodes.push(nAsc);
  const torna = () => { say('l\'ascensore. si torna su'); ctx.entra && ctx.entra('lift'); };
  anteA.forEach(a => ostacoli.push(a)); ostacoli.push(disp);
  anteA.forEach(a => interact.push({ mesh: a, label: 'l\'ascensore · torna su (finisce la partita)', view: null, action: torna }));

  /* ---------------- LE ARMI PER TERRA, LE SACCHE ---------------- */
  const raccolte = [];
  const oggetto = (mesh, x, y, z, ry, nome, prendi, ripete) => {
    const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; gr.add(mesh); g.add(gr);
    const o = { gr, x, z, nome, prendi, ripete, via: false };
    gr.traverse(m => { if (m.isMesh) { m.castShadow = hi; interact.push({ mesh: m, label: nome + ' · prendi', view: null, action: () => raccogli(o) }); } });
    raccolte.push(o); return o;
  };
  const modello = (fn, s = 1) => { const m = fn(); m.traverse(o => { if (o.isMesh) { o.renderOrder = 0; o.frustumCulled = true; delete o.raycast; } }); m.scale.setScalar(s); return m; };
  const nelGioco = { fucile: { colpi: 2, scorta: 16 }, revolver: { colpi: 6, scorta: 12 }, piccone: {} };
  const prendiArma = nome => () => { const s = A.armi[nome]; Object.assign(s, nelGioco[nome]); A.prendi(nome); A.hud(); if (stato === 'attesa' && nome === 'fucile') avvioT = Math.min(avvioT, 5); };
  const fucileP = modello(A.fucile); fucileP.rotation.set(0, 0, Math.PI / 2); const oF = oggetto(fucileP, 2.0, 0.84, 5.3, 1.35, 'il fucile a pompa', prendiArma('fucile'));
  const revP = modello(A.revolver, 1.2); revP.rotation.set(0, 0, Math.PI / 2); const oR = oggetto(revP, -3.6, 0.03, 0.2, 0.8, 'il revolver', prendiArma('revolver'));
  const picP = modello(A.piccone); picP.rotation.set(0, 0, Math.PI / 2); const oP = oggetto(picP, 0.8, 0.05, -0.8, 2.2, 'il piccone', prendiArma('piccone'));
  const sacca = () => { const gr = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 10), new THREE.MeshStandardMaterial({ color: 0x3e4228, roughness: 0.9 })); b.rotation.z = Math.PI / 2; b.position.y = 0.13; b.scale.z = 0.8; gr.add(b); const cin = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2a2a1a })); cin.position.y = 0.2; cin.rotation.y = Math.PI / 2; gr.add(cin); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), k % 2 ? new THREE.MeshStandardMaterial({ color: 0xa8140f, roughness: 0.5 }) : new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.9, roughness: 0.3 })); c.position.set(-0.1 + k * 0.04, 0.27, 0); gr.add(c); } return gr; };
  // i colpi vanno nella scorta dell'arma; se l'arma non e' ancora presa, la aspettano
  const munizioni = (sF, sR, msg) => () => { [['fucile', sF, 48], ['revolver', sR, 36]].forEach(([k, n, mx]) => { const s = A.armi[k]; if (s.presa && s.scorta != null) s.scorta = Math.min(mx, s.scorta + n); else nelGioco[k].scorta = Math.min(mx, nelGioco[k].scorta + n); }); A.suono('cartuccia'); A.hud(); say(msg); };
  const sacche = [oggetto(sacca(), 0.2, 0, 1.0, 0.4, 'una sacca di colpi', munizioni(14, 12, 'la sacca: colpi per il fucile e il revolver'), true), oggetto(sacca(), -10.0, 0, 1.2, -0.3, 'una sacca di colpi', munizioni(14, 12, 'la sacca: colpi per il fucile e il revolver'), true)];
  function raccogli(o) { if (o.via) return; o.via = true; o.gr.visible = false; o.prendi(); }
  const lasciate = [];   // i colpi che lasciano i morti
  const scatolaColpi = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a1a10, roughness: 0.6 }));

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
      else if (tipo === 'martello') { for (let k = 0; k < 2; k++) { rumore(t0 + k * 0.16, 0.08, 'bandpass', 1800, 3, 0.6 * v); tono(t0 + k * 0.16, 900, 0.06, 0.1 * v, 'square', 600); } }
      else if (tipo === 'muro') { rumore(t0, 0.9, 'lowpass', 900, 0.8, 1.0 * v, 120); tono(t0, 60, 0.5, 0.4 * v, 'sine', 30); }
      else if (tipo === 'colpoMuro') { rumore(t0, 0.25, 'lowpass', 600, 1, 0.7 * v, 150); tono(t0, 80, 0.15, 0.3 * v, 'sine', 40); }
      else if (tipo === 'urlo') { const n = AC.createBufferSource(); n.buffer = rumoreB; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; const f0 = 900 + Math.random() * 1200; bp.frequency.setValueAtTime(f0, t0); bp.frequency.linearRampToValueAtTime(f0 * 0.5, t0 + 0.9); bp.Q.value = 9; const gn = AC.createGain(); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(0.35 * v, t0 + 0.06); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 1.0); const tr = AC.createOscillator(); tr.frequency.value = 30 + Math.random() * 20; const tg = AC.createGain(); tg.gain.value = 0.3 * v; tr.connect(tg).connect(gn.gain); tr.start(t0); tr.stop(t0 + 1.0); n.connect(bp).connect(gn).connect(uscita); n.start(t0); n.stop(t0 + 1.05); tono(t0, 60 + Math.random() * 30, 0.8, 0.08 * v, 'sawtooth', 40); }
      else if (tipo === 'ronzio') { tono(t0, 100, 0.35, 0.05 * v, 'sawtooth'); tono(t0, 50, 0.35, 0.05 * v, 'square'); }
      else if (tipo === 'onda') { [[0, 523], [0.28, 415], [0.56, 311], [0.84, 207]].forEach(([d, f]) => { tono(t0 + d, f, 0.9, 0.12 * v, 'triangle'); tono(t0 + d, f * 1.007, 0.9, 0.06 * v, 'sawtooth'); }); rumore(t0, 1.6, 'bandpass', 300, 0.6, 0.15 * v, 80); }
      else if (tipo === 'fine') { [[0, 311], [0.5, 233], [1.0, 155]].forEach(([d, f]) => tono(t0 + d, f, 1.2, 0.12 * v, 'triangle')); }
      else if (tipo === 'passo') { rumore(t0, 0.07, 'lowpass', 500 + Math.random() * 300, 1, 0.25 * v); }
    } catch (e) { }
  }
  // il ronzio della stanza: la corrente, il neon
  let ronzioN = null;
  const ronzio = si => { try { if (si && !ronzioN) { const o1 = AC.createOscillator(); o1.frequency.value = 50; o1.type = 'sawtooth'; const o2 = AC.createBufferSource(); o2.buffer = rumoreB; o2.loop = true; const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 160; bp.Q.value = 0.8; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200; const gn = AC.createGain(); gn.gain.value = 0.035; o1.connect(lp).connect(gn); o2.connect(bp).connect(gn); gn.connect(AC.destination); o1.start(); o2.start(); ronzioN = { o1, o2, gn }; } if (!si && ronzioN) { ronzioN.o1.stop(); ronzioN.o2.stop(); ronzioN = null; } } catch (e) { } };

  /* ---------------- IL HUD: l'ondata, i punti, la barricata ---------------- */
  const hud = document.createElement('div'); hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:13;display:none;font-family:Consolas,monospace;color:#e8e0cc';
  hud.innerHTML = `
    <div data-k="onda" style="position:absolute;top:max(30px,calc(env(safe-area-inset-top) + 30px));left:50%;transform:translateX(-50%);text-align:center;text-shadow:0 0 6px #000,0 0 2px #000"><div data-k="ondaN" style="font:600 22px/1.1 Consolas,monospace;letter-spacing:.2em">ONDATA 1</div><div data-k="ondaW" style="font-size:11px;letter-spacing:.35em;opacity:.65">WAVE 1</div><div data-k="restano" style="font-size:11px;letter-spacing:.15em;opacity:.55;margin-top:4px"></div></div>
    <div data-k="punti" style="position:absolute;top:max(16px,env(safe-area-inset-top));right:max(22px,env(safe-area-inset-right));text-align:right;text-shadow:0 0 5px #000;font-size:13px;letter-spacing:.08em"></div>
    <div data-k="barr" style="position:absolute;left:50%;bottom:max(22px,env(safe-area-inset-bottom));transform:translateX(-50%);width:250px;display:none;text-shadow:0 0 4px #000"><div style="font-size:12px;letter-spacing:.06em;margin-bottom:4px" data-k="barrT">Integrità Barricata</div><div style="height:7px;background:rgba(0,0,0,.6);border:1px solid rgba(235,228,209,.45)"><i data-k="barrV" style="display:block;height:100%;width:100%;background:#d8d0b8"></i></div><div data-k="barrH" style="font-size:11px;opacity:.75;margin-top:4px"></div></div>
    <div data-k="annuncio" style="position:absolute;top:34%;left:50%;transform:translate(-50%,-50%);text-align:center;opacity:0;transition:opacity .6s;text-shadow:0 0 18px #000"><div data-k="annT" style="font:900 clamp(40px,8vw,92px)/1 'Arial Black',Impact,sans-serif;letter-spacing:.1em;color:#c4211c"></div><div data-k="annS" style="font-size:14px;letter-spacing:.4em;margin-top:8px;opacity:.85"></div></div>
    <div data-k="punto" style="position:absolute;left:50%;top:58%;transform:translateX(-50%);font-size:13px;color:#f0e0a0;opacity:0;transition:opacity .4s, top .6s"></div>`;
  document.body.appendChild(hud);
  const $ = k => hud.querySelector(`[data-k="${k}"]`);
  const telefono = ctx.touch != null ? ctx.touch : matchMedia('(hover: none)').matches;
  const bRipara = document.createElement('div'); bRipara.textContent = 'RIPARA'; bRipara.style.cssText = 'position:fixed;left:50%;bottom:max(96px,calc(env(safe-area-inset-bottom) + 96px));transform:translateX(-50%);z-index:14;display:none;padding:12px 22px;border-radius:24px;font:600 13px Consolas,monospace;color:#f0ead8;background:rgba(120,90,40,.45);border:1.5px solid rgba(235,228,209,.6);touch-action:none;user-select:none';
  document.body.appendChild(bRipara);
  let riparaSu = false;
  bRipara.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); riparaSu = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => bRipara.addEventListener(t, () => { riparaSu = false; }));
  const tasti = {}; let attiva_ = false; addEventListener('keydown', e => { if (!attiva_) return; tasti[e.code] = true; if (e.code === 'KeyT') { torciaOn = !torciaOn; say(torciaOn ? 'la torcia' : 'al buio'); } }); addEventListener('keyup', e => { tasti[e.code] = false; });

  /* ---------------- I NEMICI: le sagome con la lampadina ---------------- */
  const nemM = new THREE.MeshBasicMaterial({ color: 0x020202 });   // nere davvero: sagome senza faccia, la luce non le schiarisce
  const attaccoM = new THREE.MeshStandardMaterial({ color: 0x9a907a, metalness: 0.9, roughness: 0.35 });
  const filoM = new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false });
  const aloneT = texDi(aloneTex()), fascioT = texDi(fascioTex());
  const GE = {
    torso: new THREE.CapsuleGeometry(0.15, 0.32, 4, 12), bacino: new THREE.CapsuleGeometry(0.12, 0.08, 4, 10), collo: new THREE.CylinderGeometry(0.035, 0.045, 0.14, 8),
    bulbo: new THREE.SphereGeometry(0.12, 20, 14), attacco: new THREE.CylinderGeometry(0.052, 0.045, 0.1, 14), filo: new THREE.TorusGeometry(0.03, 0.004, 4, 16),
    omero: new THREE.CapsuleGeometry(0.048, 0.26, 4, 8), avamb: new THREE.CapsuleGeometry(0.04, 0.32, 4, 8), mano: new THREE.SphereGeometry(0.05, 8, 6),
    coscia: new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), stinco: new THREE.CapsuleGeometry(0.055, 0.34, 4, 8), piede: new THREE.BoxGeometry(0.09, 0.06, 0.22),
    fascio: (() => { const ge = new THREE.ConeGeometry(0.85, 3.2, 20, 1, true); ge.translate(0, -1.6, 0); return ge; })()
  };
  const nemici = [];
  function nuovoNemico(tipo, b) {
    const g2 = new THREE.Group(); g2.rotation.order = 'YXZ'; g.add(g2);   // cosi' cade in avanti o all'indietro rispetto a dove guarda
    const parti = [];
    const mesh = (geo, mat, par, parte, lato) => { const m = new THREE.Mesh(geo, mat); m.castShadow = hi; par.add(m); if (parte) { m.userData = { parte, lato }; parti.push(m); } return m; };
    const anca = new THREE.Group(); anca.position.y = 0.95; g2.add(anca);
    mesh(GE.bacino, nemM, anca, 'busto').rotation.z = Math.PI / 2;
    const busto = new THREE.Group(); anca.add(busto);
    const tor = mesh(GE.torso, nemM, busto, 'busto'); tor.position.y = 0.3; tor.scale.set(1.25, 1, 0.72);
    const collo = new THREE.Group(); collo.position.y = 0.6; busto.add(collo);
    mesh(GE.collo, nemM, collo, 'busto').position.y = 0.06;
    const testa = new THREE.Group(); testa.position.y = 0.12; collo.add(testa);
    const vm = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffc06a, emissiveIntensity: 1.9, roughness: 0.12, transparent: true, opacity: 0.93 });
    const bulbo = mesh(GE.bulbo, vm, testa, 'testa'); bulbo.position.y = 0.19; bulbo.scale.set(1, 1.18, 1); bulbo.castShadow = false;
    const att = mesh(GE.attacco, attaccoM, testa, 'testa'); att.position.y = 0.04;
    for (let k = 0; k < 3; k++) { const an = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 4, 14), attaccoM); an.rotation.x = Math.PI / 2; an.position.y = 0.01 + k * 0.025; testa.add(an); }
    const filo = new THREE.Mesh(GE.filo, filoM); filo.position.y = 0.19; filo.raycast = () => { }; testa.add(filo);
    const aM = new THREE.SpriteMaterial({ map: aloneT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    const alone = new THREE.Sprite(aM); alone.scale.set(0.7, 0.7, 1); alone.position.y = 0.19; alone.raycast = () => { }; testa.add(alone);
    const fM = new THREE.MeshBasicMaterial({ map: fascioT, color: 0xffd8a0, transparent: true, opacity: 0.11, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const fascio = new THREE.Mesh(GE.fascio, fM); fascio.position.y = 0.19; fascio.rotation.x = -Math.PI / 2 + 0.38; fascio.raycast = () => { }; testa.add(fascio);
    const braccio = s => { const sp = new THREE.Group(); sp.position.set(s * 0.22, 0.5, 0); busto.add(sp); const su = mesh(GE.omero, nemM, sp, 'braccio', s); su.position.y = -0.17; const gom = new THREE.Group(); gom.position.y = -0.34; sp.add(gom); const giu = mesh(GE.avamb, nemM, gom, 'braccio', s); giu.position.y = -0.2; const mano = mesh(GE.mano, nemM, gom, 'braccio', s); mano.position.y = -0.43; mano.scale.set(0.8, 1.7, 0.5); return { sp, gom, via: false, danno: 0 }; };
    const gamba = s => { const an = new THREE.Group(); an.position.set(s * 0.1, -0.03, 0); anca.add(an); const cos = mesh(GE.coscia, nemM, an, 'gamba', s); cos.position.y = -0.22; const gin = new THREE.Group(); gin.position.y = -0.46; an.add(gin); const sti = mesh(GE.stinco, nemM, gin, 'gamba', s); sti.position.y = -0.23; const pie = mesh(GE.piede, nemM, gin, 'gamba', s); pie.position.set(0, -0.46, 0.05); return { an, gin, via: false, danno: 0 }; };
    const br = [braccio(-1), braccio(1)], gm = [gamba(-1), gamba(1)];
    const n = { g: g2, anca, busto, collo, testa, bulbo, vm, alone, aM, fascio, fM, filo, br, gm, parti, tipo, b, stato: 'arriva', t: 0, ph: r() * 6, vita: 3 + onda * 0.55, morto: false, cade: 0, fl: 1, flT: 0, vel: tipo === 'corre' ? 3.1 + onda * 0.06 : tipo === 'quattro' ? 2.5 + onda * 0.05 : 1.25 + onda * 0.05, colpoT: 0, strappoT: 0, urloT: 2 + r() * 6, testaRotta: false, quattro: tipo === 'quattro', luce: 0, scala: 0.92 + r() * 0.16, attT: 0, giro: 0 };
    n.g.scale.setScalar(n.scala);
    parti.forEach(m => { m.userData.nem = n; });
    // nasce nel buio, fuori dalla sua barricata
    const lat = (r() - 0.5) * 6;
    n.g.position.set(b.x - b.nx * 9 + (b.asse === 'x' ? lat : 0), 0, b.z - b.nz * 9 + (b.asse === 'z' ? lat : 0));
    nemici.push(n); return n;
  }
  // la posa: il corpo che cammina, corre, va a quattro zampe, strappa, colpisce
  function posa(n, dt, mov) {
    const s = Math.sin(n.ph), c2 = Math.cos(n.ph), t = n.t;
    const tw = Math.sin(t * 23 + n.ph) > 0.93 ? (r() - 0.5) * 0.5 : 0;   // gli scatti della testa
    n.collo.rotation.z += ((Math.sin(t * 1.3 + n.ph) * 0.18 + tw) - n.collo.rotation.z) * Math.min(1, dt * 14);
    if (n.quattro) {
      n.anca.position.y = 0.52 + Math.abs(s) * 0.05 * mov;
      n.busto.rotation.x = 1.3; n.collo.rotation.x = -1.15 + Math.sin(t * 6) * 0.06;
      n.br.forEach((b2, i) => { const k = i ? s : -s; b2.sp.rotation.x = -1.3 - 0.45 + k * 0.5 * mov; b2.sp.rotation.z = (i ? 1 : -1) * 0.25; b2.gom.rotation.x = 0.35 + Math.max(0, k) * 0.5 * mov; });
      n.gm.forEach((l, i) => { const k = i ? -s : s; l.an.rotation.x = -1.05 + k * 0.45 * mov; l.an.rotation.z = (i ? 1 : -1) * 0.2; l.gin.rotation.x = 1.75 - Math.max(0, k) * 0.4 * mov; });
      return;
    }
    n.anca.position.y = 0.95 + Math.abs(c2) * 0.035 * mov - (n.stato === 'strappa' || n.stato === 'sfonda' ? 0.06 : 0);
    const corre = n.tipo === 'corre' ? 1 : 0;
    n.busto.rotation.x = 0.12 + corre * 0.32 * mov + (n.stato === 'attacca' ? 0.25 : 0);
    n.collo.rotation.x = -0.05 - corre * 0.25;
    const amp = 0.5 + corre * 0.35;
    n.gm.forEach((l, i) => { const k = i ? -s : s; l.an.rotation.x = k * amp * mov; l.an.rotation.z = 0; l.gin.rotation.x = Math.max(0, (i ? c2 : -c2)) * (0.9 + corre * 0.6) * mov + 0.05; });
    if (n.stato === 'strappa' || n.stato === 'sfonda') {
      const v = n.stato === 'sfonda' ? 7 : 9;
      n.br.forEach((b2, i) => { const k = Math.sin(t * v + i * Math.PI); b2.sp.rotation.x = -1.55 + k * 0.55; b2.sp.rotation.z = (i ? 1 : -1) * 0.15; b2.gom.rotation.x = -0.5 + Math.max(0, -k) * 0.6; });
    } else if (n.stato === 'attacca') {
      const k = Math.min(1, n.attT / 0.55), a = k < 0.4 ? -2.6 * (k / 0.4) : -2.6 + 3.1 * ((k - 0.4) / 0.6);
      n.br[1].sp.rotation.x = a; n.br[1].gom.rotation.x = -0.4; n.br[0].sp.rotation.x = -0.6; n.br[0].gom.rotation.x = -0.5;
    } else {
      n.br.forEach((b2, i) => { const k = i ? s : -s; b2.sp.rotation.x = k * (0.4 + corre * 0.5) * mov - corre * 0.4; b2.sp.rotation.z = (i ? 1 : -1) * 0.1; b2.gom.rotation.x = -0.25 - corre * 0.7; });
    }
  }

  /* ---------------- dove si cammina ---------------- */
  function dentroStanze(x, z, m) {
    const inS = x > SX0 + m && x < SX1 - m && z > SZ0 + m && z < SZ1 - m;
    const inC = x > CX0 + m && x < SX0 + 0.01 && z > SZ0 + m && z < CZ1 - m;
    const varco = x > SX0 - 0.4 && x < SX0 + 0.4 && z > -1.2 + m && z < 1.8 - m;
    return inS || (inC && (x < SX0 - m || varco)) || varco;
  }
  const libero = (x, z) => dentroStanze(x, z, 0.3) && !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.28 && Math.abs(z - c.z) < c.d / 2 + 0.28);
  const liberoN = (x, z) => dentroStanze(x, z, 0.22) && !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.22 && Math.abs(z - c.z) < c.d / 2 + 0.22);
  // la mappa delle distanze dal giocatore: i nemici dentro la seguono e girano attorno ai mobili
  const GX0 = CX0, GZ0 = SZ0, GS = 0.5, GNX = Math.ceil((SX1 - CX0) / GS), GNZ = Math.ceil((SZ1 - SZ0) / GS);
  const passa = new Uint8Array(GNX * GNZ), dist = new Int16Array(GNX * GNZ), coda = new Int32Array(GNX * GNZ);
  // una cella e' buona se ci si sta in mezzo e anche verso i bordi: cosi' la strada non taglia gli spigoli dei muri
  for (let j = 0; j < GNZ; j++) for (let i = 0; i < GNX; i++) { const cx = GX0 + (i + 0.5) * GS, cz = GZ0 + (j + 0.5) * GS; passa[j * GNX + i] = [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]].every(([ox, oz]) => liberoN(cx + ox, cz + oz)) ? 1 : 0; }
  let ultimaCella = -1;
  const cella = (x, z) => { const i = Math.floor((x - GX0) / GS), j = Math.floor((z - GZ0) / GS); return i < 0 || j < 0 || i >= GNX || j >= GNZ ? -1 : j * GNX + i; };
  function calcolaDistanze(px, pz) {
    const c0 = cella(px, pz); if (c0 < 0 || c0 === ultimaCella) return; ultimaCella = c0;
    dist.fill(-1); let a = 0, z2 = 0; dist[c0] = 0; coda[z2++] = c0;
    while (a < z2) { const c = coda[a++], i = c % GNX, j = (c / GNX) | 0, d = dist[c];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= GNX || jj >= GNZ) continue; const cc = jj * GNX + ii; if (!passa[cc] || dist[cc] >= 0) continue; if (di && dj && (!passa[j * GNX + ii] || !passa[jj * GNX + i])) continue; dist[cc] = d + 1; coda[z2++] = cc; } }
  }

  /* ---------------- LA PARTITA ---------------- */
  let stato = 'attesa', onda = 0, daFare = 0, fatti = 0, uccisi = 0, pausaT = 0, avvioT = 25, spawnT = 0, puntiT = 0, record = { onda: 0, punti: 0 };
  try { record = JSON.parse(localStorage.getItem(RECORD)) || record; } catch (e) { }
  const totale = n => Math.round(5 + n * 2.6 + n * n * 0.22);
  const maxVivi = n => Math.min(hi ? 14 : 9, 4 + n * 1.5);
  let puntiTot = 0;
  function punti(p, testo) { puntiTot += p; const el = $('punto'); el.textContent = '+' + p + (testo ? ' · ' + testo.replace(/ \+\d+$/, '') : ''); el.style.transition = 'none'; el.style.opacity = 1; el.style.top = '58%'; requestAnimationFrame(() => { el.style.transition = 'opacity .9s, top .9s'; el.style.opacity = 0; el.style.top = '54%'; }); aggiornaHud(); }
  function aggiornaHud() {
    $('ondaN').textContent = onda ? 'ONDATA ' + onda : 'LUCIDUS'; $('ondaW').textContent = onda ? 'WAVE ' + onda : 'ILLUMINA ANCHE L\'INFERNO';
    const vivi = nemici.filter(q => !q.morto).length;
    $('restano').textContent = stato === 'ondata' ? `restano ${daFare - uccisi}` : stato === 'pausa' ? 'respira' : stato === 'attesa' ? (A.armi.fucile.presa ? 'stanno arrivando' : 'prendi il fucile sul tavolo') : '';
    $('punti').innerHTML = `PUNTI ${puntiTot}<br><span style="opacity:.6;font-size:11px">record: ondata ${record.onda} · ${record.punti} punti</span><br><span style="opacity:.5;font-size:11px">F ripara · T torcia · R ricarica · 1 4 5 armi</span>`;
    if (telefono) $('punti').lastElementChild.style.display = 'none';
  }
  function annuncia(t1, t2, dur = 3) { $('annT').textContent = t1; $('annS').textContent = t2 || ''; const el = $('annuncio'); el.style.opacity = 1; clearTimeout(el._t); el._t = setTimeout(() => { el.style.opacity = 0; }, dur * 1000); }
  function parla(testo) { try { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(testo); u.lang = 'it-IT'; u.rate = 0.82; u.pitch = 0.45; u.volume = 0.8; speechSynthesis.speak(u); } catch (e) { } }
  function nuovaOnda() {
    onda++; daFare = totale(onda); fatti = 0; uccisi = 0; stato = 'ondata'; spawnT = 2.5;
    annuncia('ONDATA ' + onda, 'WAVE ' + onda); suono('onda'); parla(onda === 1 ? 'Lucidus illumina anche l\'inferno. Ondata uno.' : 'ondata ' + onda);
    // le sacche tornano; una pubblicita' spaccata si riaccende (Lucidus non sta mai zitta)
    sacche.forEach(o => { o.via = false; o.gr.visible = true; });
    if (onda > 1) { const attivi = tvs.filter(o => o.video && !o.rotto).length, rotto = tvs.find(o => o.video && o.rotto); if (attivi < 2 && rotto) { const [id, titolo] = SPOT[spotN++ % SPOT.length]; rotto.rotto = false; rotto.fumo = 0; rotto.titolo = titolo; rotto.mat = identM; video.ripara(rotto.video, id, identM); say('una pubblicità si riaccende: «' + titolo + '»'); } }
    aggiornaHud();
  }
  function fineOnda() { stato = 'pausa'; pausaT = 9; annuncia('ONDATA ' + onda, 'superata · ripara le barricate', 3); suono('fine', 0.8); punti(onda * 40, 'ondata superata'); }
  function nuovaPartita() {
    nemici.forEach(n => g.remove(n.g)); nemici.length = 0; lasciate.forEach(o => g.remove(o.gr)); lasciate.length = 0;
    onda = 0; stato = 'attesa'; avvioT = 25; puntiTot = 0; uccisi = 0;
    BARR.forEach(b => { b.coda.length = 0; if (b.rotto) { b.n = b.max; b.assi.forEach(a => { a.visible = true; a.position.copy(a.userData.casa.p); a.scale.setScalar(1); }); } });
    raccolte.forEach(o => { o.via = false; o.gr.visible = true; });
    ['fucile', 'revolver', 'piccone'].forEach(k => { A.armi[k].presa = false; }); A.arma = null; A.stato = 'pronta';
    nelGioco.fucile.scorta = 16; nelGioco.revolver.scorta = 12;
    tvs.forEach((o, i) => { if (o.video && o.rotto) { o.rotto = false; o.fumo = 0; o.mat = identM; const [id, titolo] = SPOT[spotN++ % SPOT.length]; o.titolo = titolo; video.ripara(o.video, id, identM); } });
    A.hud(); aggiornaHud();
  }
  const salvaRecord = () => { if (onda > record.onda || (onda === record.onda && puntiTot > record.punti)) { record = { onda, punti: puntiTot }; try { localStorage.setItem(RECORD, JSON.stringify(record)); } catch (e) { } } };

  /* ---------------- colpire: i nemici, i muri, le cose ---------------- */
  const sparsi = [];
  function staccaArto(n, arto, dir) {
    if (arto.via) return; arto.via = true;
    const radice = arto.sp || arto.an;
    radice.traverse(m => { if (m.isMesh) m.userData.via = true; });
    radice.getWorldPosition(tmp); g.worldToLocal(tmp);
    E.emetti(tmp, dir, 26, 2.6, INCHIOSTRO, 1.0); macchia(tmp.x, tmp.z, 0.35);
    E.getta(radice, dir); sparsi.push({ o: radice, t: 14 });
    if (arto.an) { n.quattro = true; n.vel *= 0.55; n.tipo = 'quattro'; }   // senza una gamba: striscia
  }
  function muore(n, dir, testa) {
    if (n.morto) return; n.morto = true; n.cade = 0.001; n.dirCade = dir ? (Math.sign(dir.x * Math.sin(n.g.rotation.y) + dir.z * Math.cos(n.g.rotation.y)) || -1) : -1;   // colpito davanti: cade all'indietro
    n.velCade = 0; uccisi++;
    if (n.b) { const i = n.b.coda.indexOf(n); if (i >= 0) n.b.coda.splice(i, 1); }
    punti(testa ? 110 : 60, testa ? 'in testa' : '');
    if (r() < 0.14) { const gr = new THREE.Group(); const m = scatolaColpi.clone(); m.position.y = 0.03; gr.add(m); gr.position.set(n.g.position.x, 0, n.g.position.z); g.add(gr); lasciate.push({ gr, t: 30 }); }
    if (!testa) { n.spegni = 1.4; } else { n.fM.opacity = 0; n.aM.opacity = 0; }
    suono('tonfo');
  }
  function macchia(x, z, s) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(s * (0.7 + r() * 0.6), 14), new THREE.MeshStandardMaterial({ color: 0x030303, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.008 + r() * 0.002, z); m.scale.set(1, 0.6 + r() * 0.6, 1); m.raycast = () => { }; g.add(m); sparsi.push({ o: m, t: 90 });
  }
  function colpisci(m, p, dir, forza) {
    const n = m.userData.nem; if (!n || n.morto) return;
    const pl = g.worldToLocal(p.clone()), parte = m.userData.parte;
    E.emetti(pl, dir, 8 + forza * 6 | 0, 1.6 + forza * 0.4, INCHIOSTRO, 0.9);
    if (parte === 'testa') {
      // la lampadina: si spacca
      n.testaRotta = true; n.bulbo.visible = false; n.filo.visible = false; n.alone.visible = false; n.fascio.visible = false;
      n.testa.getWorldPosition(tmp); g.worldToLocal(tmp); tmp.y += 0.2;
      E.emetti(tmp, dir, 30, 2.8, VETRO, 1.5); E.emetti(tmp, V3(0, 1, 0), 12, 2.6, COLORI.SCINTILLA, 1.8); suono('vetro', 1); suono('zap', 0.5);
      muore(n, dir, true); return;
    }
    n.vita -= forza * (parte === 'busto' ? 1 : 0.75);
    punti(10); n.stordito = 0.18; n.g.position.x += dir.x * 0.08 * forza; n.g.position.z += dir.z * 0.08 * forza;
    if (parte === 'braccio' || parte === 'gamba') { const arto = (parte === 'braccio' ? n.br : n.gm)[m.userData.lato > 0 ? 1 : 0]; arto.danno += forza; if (arto.danno > (parte === 'braccio' ? 2.2 : 2.8)) staccaArto(n, arto, dir); }
    if (n.vita <= 0) muore(n, dir, false);
    else if (n.stato === 'arriva' && r() < 0.3) suono('urlo', 0.6);
  }
  function impatto(p, hO, forza = 1) {
    const o = hO.object, ud = o.userData || {};
    const nrm = hO.face ? hO.face.normal.clone().transformDirection(o.matrixWorld) : V3(0, 1, 0);
    if (ud.tv) { const tvO = ud.tv; tvO.hp -= forza; E.emetti(p, nrm, 6, 1.6, tvO.rotto ? COLORI.POLVERE : VETRO, 1); if (tvO.hp <= 0) rompiTV(tvO, nrm); else suono('zap', 0.3); return; }
    if (ud.pezzoMuro) { ud.hp -= forza; E.emetti(p, nrm, 10, 1.8, MATTONE, 1.2); suono('colpoMuro', 0.4); if (ud.hp <= 0) staccaMattone(o, V3(-nrm.x, 0.3, -nrm.z)); else buco(p, nrm, 0.06 + r() * 0.04); return; }
    if (ud.pannello) { ud.hp -= forza; E.emetti(p, nrm, 10, 1.6, INTONACO, 1.2); if (ud.hp <= 0) { const i = ostacoli.indexOf(o); if (i >= 0) ostacoli.splice(i, 1); const j = coperture.indexOf(o); if (j >= 0) coperture.splice(j, 1); E.lancia(o, V3(-nrm.x * 2.5, 1.2, -nrm.z * 2.5), V3((r() - 0.5) * 8, (r() - 0.5) * 8, (r() - 0.5) * 8), false); detriti(o, 40); E.emetti(p, nrm, 30, 2.2, INTONACO, 1.6); suono('colpoMuro', 0.8); } else buco(p, nrm, 0.07); return; }
    if (ud.cielo) { if (hO.instanceId != null) cadePiastrella(hO.instanceId, V3(0, 0, 0)); return; }
    // un muro, il pavimento, un mobile: il buco, la polvere, le schegge
    const metallo = o.material && o.material.metalness > 0.5;
    E.emetti(p, nrm, metallo ? 6 : 12, metallo ? 2.6 : 1.6, metallo ? COLORI.SCINTILLA : INTONACO, 1.0);
    if (!metallo) buco(p, nrm, (forza > 1.5 ? 0.11 : 0.05) + r() * 0.04);
  }
  function staccaMattone(m, dir) {
    const b = m.userData.b; if (!b || m.userData.via) return; m.userData.via = true;
    let i = ostacoli.indexOf(m); if (i >= 0) ostacoli.splice(i, 1); i = coperture.indexOf(m); if (i >= 0) coperture.splice(i, 1);
    E.lancia(m, V3(dir.x * (2 + r() * 2), 0.6 + r() * 1.6, dir.z * (2 + r() * 2)), V3((r() - 0.5) * 10, (r() - 0.5) * 10, (r() - 0.5) * 10), false);
    E.emetti(m.position, dir, 14, 2, MATTONE, 1.4); E.emetti(m.position, V3(0, 0.6, 0), 10, 1, COLORI.POLVERE, 1.6);
    b.pezzi = b.pezzi.filter(q => q !== m);
    if (b.bordi && !b.bordi[0].visible) b.bordi.forEach(q => { q.visible = true; });
    if (!b.rotto && b.pezzi.filter(q => q.userData.j < 6).length === 0) { b.rotto = true; b.n = 0; b.pezzi.slice().forEach(q => staccaMattone(q, dir)); suono('muro', 1); say('il ' + b.id + ' è crollato: si può barricare'); }
  }
  // l'asse strappata: vola dentro la stanza
  function strappa(b) {
    if (b.n <= 0) return; b.n--;
    const a = b.assi[b.n]; a.visible = false;
    const c = a.clone(); b.gr.localToWorld(c.position.copy(a.position)); g.worldToLocal(c.position); c.rotation.set(0, b.ry, a.rotation.z); c.raycast = () => { }; g.add(c);
    E.lancia(c, V3(b.nx * (2.5 + r() * 2) + (r() - 0.5), 1 + r() * 1.5, b.nz * (2.5 + r() * 2) + (r() - 0.5)), V3((r() - 0.5) * 12, (r() - 0.5) * 12, (r() - 0.5) * 12), false);
    E.emetti(c.position, V3(b.nx, 0.4, b.nz), 18, 2.2, LEGNO, 1.4); suono('legno', 1);
    detriti(c, 12);
  }
  function inchioda(b) {
    if (b.n >= b.max || !b.rotto) return false;
    const a = b.assi[b.n]; a.visible = true; a.scale.setScalar(0.01); a.userData.cresce = 0; b.n++;
    suono('martello'); punti(10, 'asse'); return true;
  }

  const stanza = {
    g, effetti: E, ostacoli,
    bersagli: () => { const l = []; nemici.forEach(n => { if (!n.morto) n.parti.forEach(m => { if (!m.userData.via && (m.userData.parte !== 'testa' || !n.testaRotta)) l.push(m); }); }); return l; },
    colpisci, impatto,
    sparo: () => { nemici.forEach(n => { if (!n.morto && n.stato === 'arriva' && r() < 0.15) suono('urlo', 0.4); }); },
    morte: () => {
      salvaRecord(); suono('fine');
      annuncia('TI HANNO PRESO', `ondata ${onda} · ${puntiTot} punti`, 4.5);
      nuovaPartita();
      const e = entry; ctx.viaggio.place(e.pos, Math.atan2(-(e.look[0] - e.pos[0]), -(e.look[2] - e.pos[2])), -0.05);
    },
    rinasci: () => { const e = entry; ctx.viaggio.place(e.pos, 0, 0); }
  };

  const entry = view(at(0, 1.6, SZ1 - 1.2), at(0, 1.5, 0));
  window.__lucidus = { nemici, BARR, tvs, video, A, get stato() { return stato; }, nuovaOnda, set onda(v) { onda = v; }, get onda() { return onda; } };
  const P0 = V3(), F = V3();
  let barrVicina = null, riparaT = 0, polT = 0, identT = 0, distT = 0;

  const obj = {
    Y, group: g, interact, nodes, colliders, entry, libero,
    benvenuto: 'la Lucidus Company. prendi il fucile sul tavolo: stanno arrivando',
    bounds: { x0: CX0, x1: SX1, z0: SZ0, z1: SZ1 },
    attiva(v) {
      attiva_ = v;
      if (v) {
        this._nebbia = scene.fog; scene.fog = new THREE.FogExp2(0x070605, 0.06);
        A.stanza = stanza;
        // le armi del resto del sito restano fuori: qui si ricomincia con quello che si trova per terra
        this._armi = JSON.parse(JSON.stringify(A.armi)); this._arma = A.arma;
        Object.keys(A.armi).forEach(k => { A.armi[k].presa = false; }); A.arma = null; A.stato = 'pronta';
        A.mostra(true); hud.style.display = 'block'; ctx.camera.add(torcia, torcia.target);
        g.traverse(o => { if (o.isLight) o.visible = true; });
        video.accendi(true); ronzio(true); nuovaPartita();
        setTimeout(() => { if (attiva_) say('le pubblicità urlano: spacca i televisori per farle stare zitte'); }, 6000);
      } else {
        scene.fog = this._nebbia || null; if (A.stanza === stanza) A.stanza = null;
        salvaRecord();
        A.mostra(false); hud.style.display = 'none'; bRipara.style.display = 'none'; ctx.camera.remove(torcia, torcia.target);
        video.accendi(false); ronzio(false); try { speechSynthesis.cancel(); } catch (e) { }
        if (this._armi) { Object.keys(this._armi).forEach(k => { A.armi[k] = this._armi[k]; }); Object.values(A.armi).forEach(s => { delete s.scorta; }); A.arma = null; if (this._arma && A.armi[this._arma] && A.armi[this._arma].presa) A.impugna(this._arma); }
        nemici.forEach(n => g.remove(n.g)); nemici.length = 0; stato = 'attesa';
      }
    },
    update(t, dt, camera, renderer) {
      if (!g.visible) return;
      dt = Math.min(dt, 0.05);
      const cam = P0.copy(camera.position); g.worldToLocal(cam);
      A.update(t, dt); E.update(dt);
      torcia.intensity = torciaOn ? (hi ? 9 : 8) * (Math.random() < 0.004 ? 0.2 : 1) : 0;

      // ---- LA PARTITA ----
      if (stato === 'attesa') { avvioT -= dt; if (avvioT <= 0) nuovaOnda(); }
      else if (stato === 'pausa') { pausaT -= dt; if (pausaT <= 0) nuovaOnda(); }
      else if (stato === 'ondata') {
        spawnT -= dt; const vivi = nemici.filter(n => !n.morto).length;
        if (spawnT <= 0 && fatti < daFare && vivi < maxVivi(onda)) {
          spawnT = Math.max(0.5, 2.4 - onda * 0.15) * (0.6 + r() * 0.8);
          const aperte = BARR.filter(b => b.tipo === 'finestra' || b.rotto || onda >= b.onda);
          const b = aperte[(r() * aperte.length) | 0];
          const pc = Math.min(0.45, 0.06 + onda * 0.06), pr = onda >= 3 ? Math.min(0.35, (onda - 2) * 0.08) : 0, q = r();
          nuovoNemico(q < pc ? 'quattro' : q < pc + pr ? 'corre' : 'cammina', b); fatti++;
          if (r() < 0.4) suono('urlo', 0.35);
        }
        if (fatti >= daFare && uccisi >= daFare) fineOnda();
      }
      puntiT -= dt; if (puntiT <= 0) { puntiT = 0.5; aggiornaHud(); }

      // ---- la mappa delle distanze ----
      distT -= dt; if (distT <= 0) { distT = 0.2; calcolaDistanze(cam.x, cam.z); }

      // ---- I NEMICI ----
      const vivi = [];
      for (const n of nemici) {
        n.t += dt;
        if (n.morto) {
          // cadono: ruotano sui piedi accelerando, battono per terra; poi affondano nel buio
          n.cade += dt;
          if (n.quattro) { n.anca.position.y = Math.max(0.12, n.anca.position.y - dt * 1.5); n.busto.rotation.x = Math.min(1.55, n.busto.rotation.x + dt * 2); }
          else if (Math.abs(n.g.rotation.x) < 1.45) { n.velCade += dt * 7; n.g.rotation.x += n.dirCade * n.velCade * dt; if (Math.abs(n.g.rotation.x) >= 1.45) { n.g.rotation.x = 1.45 * n.dirCade; E.emetti(n.g.position, V3(0, 0.5, 0), 12, 1.2, COLORI.POLVERE, 1.4); suono('tonfo', 0.5); macchia(n.g.position.x + Math.sin(n.g.rotation.y) * n.dirCade * 1.0, n.g.position.z + Math.cos(n.g.rotation.y) * n.dirCade * 1.0, 0.5); } }
          n.br.forEach(b2 => { b2.sp.rotation.x += (-0.2 - b2.sp.rotation.x) * dt * 3; }); n.collo.rotation.x += (0.6 - n.collo.rotation.x) * dt * 2;
          if (n.spegni > 0) { n.spegni -= dt; const k = Math.max(0, n.spegni / 1.4) * (Math.random() < 0.3 ? 0.1 : 1); n.vm.emissiveIntensity = 2.6 * k; n.aM.opacity = 0.9 * k; n.fM.opacity = 0.11 * k; if (n.spegni <= 0) { n.vm.emissiveIntensity = 0; n.vm.color.set(0x4a4438); n.alone.visible = false; n.fascio.visible = false; } }
          if (n.cade > 9) n.g.position.y -= dt * 0.12;
          if (n.cade > 13) { g.remove(n.g); n.via = true; }
          continue;
        }
        vivi.push(n);
        // la lampadina che sfarfalla
        n.flT -= dt; if (n.flT <= 0) { n.flT = 0.04 + r() * 0.3; n.fl = r() < 0.12 ? 0.15 + r() * 0.3 : 0.85 + r() * 0.3; }
        n.vm.emissiveIntensity = 1.9 * n.fl; n.aM.opacity = 0.85 * n.fl; n.fM.opacity = 0.11 * n.fl;
        if (n.stordito > 0) { n.stordito -= dt; }
        const p = n.g.position, b = n.b;
        let mov = 0, mx = 0, mz = 0, guarda = null;
        const dx = cam.x - p.x, dz = cam.z - p.z, dP = Math.hypot(dx, dz);
        n.urloT -= dt; if (n.urloT <= 0) { n.urloT = 5 + r() * 9; if (dP < 14) suono('urlo', 0.5 * Math.max(0.2, 1 - dP / 14)); }
        if (n.stato === 'arriva') {
          // verso la barricata, in coda
          if (!b.coda.includes(n)) b.coda.push(n);
          const k = b.coda.indexOf(n), lat = k < 2 ? (k ? 0.38 : -0.38) : ((k % 3) - 1) * 0.8, dietro = k < 2 ? 0.75 : 1.9 + Math.floor(k / 3) * 0.7;
          const tx = b.x - b.nx * dietro + (b.asse === 'x' ? lat : 0), tz = b.z - b.nz * dietro + (b.asse === 'z' ? lat : 0);
          const ddx = tx - p.x, ddz = tz - p.z, d = Math.hypot(ddx, ddz);
          if (d > 0.08) { mx = ddx / d; mz = ddz / d; mov = 1; guarda = [b.x - p.x, b.z - p.z]; }
          else { guarda = [b.nx, b.nz]; if (k < 2) { if (!b.rotto) n.stato = k === 0 ? 'sfonda' : 'aspetta'; else if (b.n > 0) n.stato = 'strappa'; else if (k === 0) { n.stato = 'entra'; n.entraT = 0; n.da = p.clone(); } } }
        } else if (n.stato === 'aspetta') {
          guarda = [b.nx, b.nz]; if (b.rotto) n.stato = 'arriva';
        } else if (n.stato === 'sfonda') {
          guarda = [b.nx, b.nz]; n.strappoT += dt;
          if (n.strappoT > 0.5) { n.strappoT = 0; const cand = b.pezzi.filter(q => q.userData.j < 6).sort((u, v) => u.userData.j - v.userData.j); if (cand.length) { suono('colpoMuro', 0.9); const quanti = 1 + (r() < 0.5 ? 1 : 0); for (let k = 0; k < quanti && cand.length; k++) { const q = cand.splice((r() * Math.min(cand.length, 4)) | 0, 1)[0]; staccaMattone(q, V3(b.nx, 0.2, b.nz)); } if (dP < 6) { ctx.viaggio.st.pitch += (r() - 0.5) * 0.01; } } }
          if (b.rotto) { n.stato = 'arriva'; }
        } else if (n.stato === 'strappa') {
          guarda = [b.nx, b.nz]; n.strappoT += dt;
          // se sei li' dietro, ti prende attraverso le assi
          const dD = Math.hypot(cam.x - (b.x + b.nx * 0.6), cam.z - (b.z + b.nz * 0.6));
          if (dD < 1.1 && b.n <= 3) { n.stato = 'attacca'; n.attT = 0; n.colpito = false; n.tornaA = 'strappa'; }
          else if (n.strappoT > Math.max(0.8, 1.7 - onda * 0.07)) { n.strappoT = 0; if (b.n > 0) strappa(b); }
          if (b.n <= 0) { const k = b.coda.indexOf(n); if (k === 0) { n.stato = 'entra'; n.entraT = 0; n.da = p.clone(); } else n.stato = 'arriva'; }
        } else if (n.stato === 'entra') {
          // scavalca: dalla finestra salta giu', dal buco del muro passa curvo
          n.entraT += dt / 0.95; const k = Math.min(1, n.entraT);
          const ax = n.da.x, az = n.da.z, bx = b.x + b.nx * 0.9, bz = b.z + b.nz * 0.9;
          p.x = ax + (bx - ax) * k; p.z = az + (bz - az) * k; p.y = b.tipo === 'finestra' ? Math.sin(k * Math.PI) * 0.85 : 0;
          guarda = [b.nx, b.nz]; mov = 0.6;
          if (k >= 1) { p.y = 0; n.stato = 'caccia'; const i = b.coda.indexOf(n); if (i >= 0) b.coda.splice(i, 1); if (r() < 0.6) suono('urlo', 0.8); }
        } else if (n.stato === 'caccia') {
          if (dP < 1.15 && !A.morto) { n.stato = 'attacca'; n.attT = 0; n.colpito = false; n.tornaA = 'caccia'; }
          else {
            let tx = cam.x, tz = cam.z;
            const c0 = cella(p.x, p.z);
            // fuori dalla mappa (contro un muro, appena entrato): cerca la cella buona piu' vicina, due celle intorno
            if (dP > 1.6 && c0 >= 0 && dist[c0] !== 0) { const R = dist[c0] > 0 ? 1 : 2; let best = dist[c0] > 0 ? dist[c0] : 1e9, bi = -1; const i0 = c0 % GNX, j0 = (c0 / GNX) | 0; for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const ii = i0 + di, jj = j0 + dj; if (ii < 0 || jj < 0 || ii >= GNX || jj >= GNZ) continue; const cc = jj * GNX + ii; if (dist[cc] >= 0 && dist[cc] < best) { best = dist[cc]; bi = cc; } } if (bi >= 0) { tx = GX0 + (bi % GNX + 0.5) * GS; tz = GZ0 + (((bi / GNX) | 0) + 0.5) * GS; } }
            const ddx = tx - p.x, ddz = tz - p.z, d = Math.hypot(ddx, ddz) || 1; mx = ddx / d; mz = ddz / d; mov = 1; guarda = [dx, dz];
          }
        } else if (n.stato === 'attacca') {
          n.attT += dt; guarda = [dx, dz];
          if (n.attT > 0.3 && !n.colpito) { n.colpito = true; if (dP < 1.7 && !A.morto) { A.danneggia(n.quattro ? 9 + onda * 0.5 : Math.min(30, 13 + onda)); suono('legno', 0.3); } }
          if (n.attT > 0.6) { n.stato = n.tornaA || 'caccia'; n.strappoT = 0; }
        }
        // il passo: separati fra loro, contro i mobili scivolano
        if (mov > 0 && !(n.stordito > 0)) {
          const v = n.vel * (n.stato === 'arriva' ? 0.9 : 1) * (n.quattro && n.tipo !== 'quattro' ? 0.6 : 1);
          let sx = mx * v * dt, sz = mz * v * dt;
          for (const o of nemici) { if (o === n || o.morto) continue; const ex = p.x - o.g.position.x, ez = p.z - o.g.position.z, ed = ex * ex + ez * ez; if (ed < 0.36 && ed > 1e-6) { const k = (0.6 - Math.sqrt(ed)) * 0.5 * dt * 6; sx += ex * k; sz += ez * k; } }
          if (n.stato === 'caccia') { const nx = p.x + sx, nz = p.z + sz; if (liberoN(nx, nz)) { p.x = nx; p.z = nz; } else if (liberoN(nx, p.z)) p.x = nx; else if (liberoN(p.x, nz)) p.z = nz; else if (!liberoN(p.x, p.z)) { p.x = nx; p.z = nz; } }
          else if (n.stato === 'arriva') { p.x += sx; p.z += sz; }
          n.ph += dt * (n.quattro ? 9 : n.tipo === 'corre' ? 11 : 6.5) * mov;
        }
        if (guarda) { const want = Math.atan2(guarda[0], guarda[1]); let da = want - n.g.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); n.g.rotation.y += da * Math.min(1, dt * (n.stato === 'caccia' ? 8 : 5)); }
        posa(n, dt, mov > 0 && !(n.stordito > 0) ? mov : 0);
      }
      for (let i = nemici.length - 1; i >= 0; i--) if (nemici[i].via) nemici.splice(i, 1);
      // le luci vere vanno alle lampadine piu' vicine
      vivi.sort((a, b) => (a.g.position.distanceToSquared(cam)) - (b.g.position.distanceToSquared(cam)));
      luciB.forEach((l, i) => { const n = vivi[i]; if (!n || n.testaRotta) { l.intensity = 0; return; } n.bulbo.getWorldPosition(tmp); g.worldToLocal(tmp); l.position.copy(tmp); l.intensity = 3.5 * n.fl; });

      // ---- LE BARRICATE: la piu' vicina, la riparazione ----
      barrVicina = null; let bd = 1.9;
      BARR.forEach(b => {
        const d = Math.hypot(cam.x - (b.x + b.nx * 0.7), cam.z - (b.z + b.nz * 0.7)); if (d < bd) { bd = d; barrVicina = b; }
        b.assi.forEach(a => { if (a.userData.cresce != null) { a.userData.cresce += dt * 5; const k = Math.min(1, a.userData.cresce); a.scale.setScalar(k); if (k >= 1) a.userData.cresce = null; } });
      });
      const bv = barrVicina;
      if (bv) {
        $('barr').style.display = 'block';
        const integ = bv.rotto ? bv.n / bv.max : bv.pezzi.length / 28;
        $('barrT').textContent = bv.rotto ? 'Integrità Barricata' : 'Integrità del muro'; $('barrV').style.width = (integ * 100).toFixed(0) + '%'; $('barrV').style.background = integ < 0.35 ? '#c4211c' : integ < 0.7 ? '#d8a040' : '#d8d0b8';
        const puo = bv.rotto && bv.n < bv.max;
        $('barrH').textContent = puo ? (telefono ? 'tieni premuto RIPARA' : 'tieni premuto F per inchiodare le assi') : bv.rotto ? 'la barricata è intera' : 'il muro regge, per ora';
        bRipara.style.display = puo && telefono ? 'block' : 'none';
        if (puo && (tasti.KeyF || riparaSu)) { riparaT -= dt; if (riparaT <= 0) { riparaT = 0.6; inchioda(bv); } } else riparaT = 0.15;
      } else { $('barr').style.display = 'none'; bRipara.style.display = 'none'; }

      // ---- le cose da raccogliere: basta passarci sopra ----
      raccolte.forEach(o => { if (!o.via && Math.hypot(cam.x - o.x, cam.z - o.z) < 0.85) raccogli(o); });
      for (let i = lasciate.length - 1; i >= 0; i--) { const o = lasciate[i]; o.t -= dt; o.gr.rotation.y += dt; if (Math.hypot(cam.x - o.gr.position.x, cam.z - o.gr.position.z) < 0.8) { munizioni(4, 3, 'colpi: +4 fucile, +3 revolver')(); g.remove(o.gr); lasciate.splice(i, 1); } else if (o.t <= 0) { g.remove(o.gr); lasciate.splice(i, 1); } }

      // ---- i televisori: il marchio, la neve, quelli appesi dondolano, quelli rotti fumano ----
      identT -= dt; if (identT <= 0) { identT = 0.08; disegnaIdent(t); disegnaNeve(); }
      tvs.forEach(o => {
        if (o.appeso && !o.cade) { o.corpo.rotation.z = Math.sin(t * 0.9 + o.fase) * 0.035; o.corpo.rotation.x = Math.sin(t * 0.7 + o.fase * 2) * 0.02; }
        if (o.cade) { o.cade += dt; o.corpo.rotation.z += dt * 0.6; if (o.gr.position.y > 0.35) { o.vy = (o.vy || 0) - 9.8 * dt; o.gr.position.y += o.vy * dt; if (o.gr.position.y <= 0.35) { o.gr.position.y = 0.35; E.emetti(o.gr.position, V3(0, 0.5, 0), 20, 1.5, COLORI.POLVERE, 1.4); suono('tonfo'); } } }
        if (o.fumo > 0) { o.fumo -= dt; if (Math.random() < dt * 8) { o.sc.getWorldPosition(tmp); g.worldToLocal(tmp); E.emetti(tmp, V3(0, 0.6, 0), 1, 0.5, COLORI.FUMO, 0.3); if (Math.random() < 0.3) E.emetti(tmp, V3(0, 0.5, 0), 3, 1.5, COLORI.SCINTILLA, 1); } }
      });
      video.aggiorna(camera, renderer, dt);

      // ---- le luci della stanza: i neon saltano, il faro trema ----
      tubi.forEach(n2 => { n2.t -= dt; if (n2.stato === 'on') { n2.lv = Math.random() < 0.02 ? 0.2 : 1; if (n2.t <= 0) { n2.stato = Math.random() < 0.5 ? 'sfarfalla' : 'off'; n2.t = n2.stato === 'off' ? 0.5 + Math.random() * 4 : 0.5 + Math.random() * 1.5; } } else if (n2.stato === 'sfarfalla') { n2.lv = Math.random() < 0.5 ? 1 : 0.05; if (n2.t <= 0) { n2.stato = 'on'; n2.t = 3 + Math.random() * 8; } } else { n2.lv = 0.02; if (n2.t <= 0) { n2.stato = 'sfarfalla'; n2.t = 0.4; } } n2.m.material.emissiveIntensity = 1.6 * n2.lv; n2.l.intensity = n2.base * n2.lv; });
      faro.intensity = (hi ? 16 : 13) * (Math.random() < 0.01 ? 0.3 : 1);
      emergenza.intensity = 2.2 * (0.6 + 0.4 * Math.sin(t * 4)); emM.material.emissiveIntensity = 1 + Math.sin(t * 4);
      // ogni tanto il controsoffitto cede da solo (piu' spesso durante le ondate)
      if (stato === 'ondata' && Math.random() < dt * 0.05) { const id = (Math.random() * celle.length) | 0; cielo.getMatrixAt(id, Mx); tmp.setFromMatrixPosition(Mx); if (Math.hypot(tmp.x - cam.x, tmp.z - cam.z) < 7) cadePiastrella(id); }

      // ---- la polvere, il fumo, i pezzi che si consumano ----
      polT += dt; const pa = polG.attributes.position;
      for (let i = 0; i < NPOL; i++) { pa.array[i * 3 + 1] -= dt * 0.03; pa.array[i * 3] += Math.sin(polT * 0.3 + i) * dt * 0.02; if (pa.array[i * 3 + 1] < 0) pa.array[i * 3 + 1] = HC; }
      pa.needsUpdate = true;
      fumi.forEach(f => { f.s.position.x += f.v * dt; if (f.s.position.x > SX1) f.s.position.x = CX0; if (f.s.position.x < CX0) f.s.position.x = SX1; });
      for (let i = sparsi.length - 1; i >= 0; i--) { const s = sparsi[i]; s.t -= dt; if (s.t <= 0) { s.o.parent && s.o.parent.remove(s.o); sparsi.splice(i, 1); } }
      for (let i = rovine.length - 1; i >= 0; i--) { const s = rovine[i]; s.t -= dt; if (s.t <= 0) { s.m.parent && s.m.parent.remove(s.m); rovine.splice(i, 1); } }
    }
  };
  window.__lucidus.obj = obj;
  return obj;
}
