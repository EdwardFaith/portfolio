/* =========================================================
   LA METROPOLITANA — la stazione LIMINAL, sotto il corridoio.
   Prima la metro era una mappa sul muro che ti spostava e basta.
   Adesso e' un posto: si scende dalle scale, e c'e' la stazione.

   · LA STAZIONE. Una volta di cemento macchiato sopra la banchina,
     piastrelle bianche sporche (fuga, crepe, colature, tag), il
     pavimento di graniglia con le gomme e le pozze dove si specchiano
     i neon, la linea gialla coi bottoni, il binario nella trincea
     (ghiaia, traversine, rotaie lucide), le bocche delle gallerie ai
     due capi. Sui muri i quadri del sito come manifesti, il nome della
     stazione, gli orologi che glitchano (ognuno un'ora diversa), il
     tabellone delle partenze. Sulle panche le sagome nere che respirano;
     il controllore col fanale rosso ti guarda passare.
   · IL GIOCO. Si fa il biglietto alla macchinetta (senza biglietto il
     controllore non ti fa salire). Sulla mappa grande si sceglie la
     fermata: il tabellone conta i secondi e il treno arriva dal buio
     (il faro, il rombo, i freni, le scintille), si ferma e apre le
     porte: la luce calda esce sulla banchina. Si sale camminando dentro
     la porta (o toccandola). Se non sali, dopo un po' riparte.
   · IL VIAGGIO. Le porte si chiudono e la stazione scivola via dai
     finestrini; la galleria, le lampade che passano, i neon della
     carrozza che sfarfallano, le maniglie che dondolano, le sagome
     sedute. Poi la galleria si apre: il paesaggio delle terre, il cielo
     ocra e verde da tubo catodico, le montagne che scorrono a velocita'
     diverse, l'occhio al posto del sole, la lumaca e il carro armato
     che si inseguono sull'orizzonte. Di nuovo il buio, i freni, il
     bianco: sei arrivato.
   Il treno resta fermo e si muove il mondo intorno: la galleria e' fatta
   di pezzi da 10 m che si ripetono (instanced), il paesaggio e' una
   scenografia che scorre.
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { FONT, spray } from '../stanza/graffiti.js';
import { bestia } from './bestie.js?v=1';

export const Y = -580;
const PX1 = 6, PZ = 30;                 // la banchina: x da 0 a 6, z da -30 a 30
const TX = -2.2, XW = -4.4, FONDO = -1.15;   // il binario: il centro, il muro di fronte, il fondo della trincea
const HM = 3.4, VB = 2.1;               // dove comincia la volta, quanto sale
const RG = 2.2, YG = 1.5;               // la galleria: il raggio dell'arco, dove comincia
const SEG = 10, NSEG = 28, REL0 = -140; // i pezzi di galleria: 10 m, quanti, da dove (rispetto al treno)
const APERTO0 = 130, APERTO1 = 420;     // il tratto all'aperto (metri di viaggio): una decina di secondi di paesaggio
const LC = 13, PASSO_C = 13.6;          // una carrozza, e la distanza fra due carrozze
const PORTE_Z = [-3.4, 3.4];            // le porte di una carrozza (rispetto al suo centro)

const FERMATE = [
  ['corridoio', 'la piazza'], ['sala', 'Radio KaOsS'], ['live', 'la stanza del live'], ['chi', 'I · la cucina'],
  ['visual', 'III · il cinema'], ['cosmo', 'IV · la cameretta'], ['illustrazioni', 'VI · la mostra'], ['codice', 'V · l\'hotel'],
  ['lift', 'l\'ascensore'], ['gioco2', '1 · Lucidus'], ['gioco1', '2 · il fanciullo']
];
const nomeF = id => (FERMATE.find(f => f[0] === id) || [, '?'])[1];

/* ---------------------------------------------------------------- le texture ---- */
function piastrelle(seed, S) {
  const r = rng(seed), W = S, H = S / 2, c = canvas(W, H), f = c.getContext('2d'), b = canvas(W, H), fb = b.getContext('2d');
  const tw = W / 12, th = H / 12, fuga = Math.max(2, S / 340);
  f.fillStyle = '#5c584e'; f.fillRect(0, 0, W, H); fb.fillStyle = '#000'; fb.fillRect(0, 0, W, H);
  for (let j = 0; j < 12; j++) for (let i = -1; i < 12; i++) {
    const x = i * tw + (j % 2 ? tw / 2 : 0), y = j * th;
    const fascia = j === 9;   // una fascia di piastrelle rosso scuro, come nelle stazioni vecchie
    const manca = r() < 0.012;
    let v = 222 + (r() - 0.5) * 22, gi = r() < 0.12 ? 16 : 0;
    let col = fascia ? `rgb(${120 + r() * 20 | 0},${28 + r() * 10 | 0},${26 + r() * 8 | 0})` : `rgb(${v | 0},${v - 4 - gi | 0},${v - 14 - gi * 1.6 | 0})`;
    if (manca) col = '#4a463e';
    const gr = f.createLinearGradient(x, y, x + tw, y + th);
    gr.addColorStop(0, col); gr.addColorStop(1, manca ? col : fascia ? '#5a1210' : `rgb(${v - 26 | 0},${v - 30 | 0},${v - 40 | 0})`);
    f.fillStyle = gr; f.fillRect(x + fuga / 2, y + fuga / 2, tw - fuga, th - fuga);
    if (!manca) {   // il lucido dello smalto, un filo in alto
      f.fillStyle = 'rgba(255,255,255,.22)'; f.fillRect(x + fuga, y + fuga, tw - fuga * 2, Math.max(1, th * 0.1));
      const gb = fb.createLinearGradient(x, y, x, y + th); gb.addColorStop(0, '#fff'); gb.addColorStop(0.2, '#d8d8d8'); gb.addColorStop(1, '#bdbdbd');
      fb.fillStyle = gb; fb.fillRect(x + fuga / 2, y + fuga / 2, tw - fuga, th - fuga);
    } else { fb.fillStyle = '#333'; fb.fillRect(x, y, tw, th); }
    if (!manca && r() < 0.07) {   // una crepa
      f.strokeStyle = 'rgba(40,36,30,.55)'; f.lineWidth = 1; f.beginPath(); let cx = x + r() * tw, cy = y; f.moveTo(cx, cy);
      for (let k = 0; k < 6; k++) { cx += (r() - 0.5) * tw * 0.4; cy += th / 6; f.lineTo(cx, cy); } f.stroke();
    }
  }
  // sporco nelle fughe e qua e la'
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(${70 + r() * 40 | 0},${58 + r() * 30 | 0},${40 + r() * 20 | 0},${0.03 + r() * 0.08})`; torn(f, r, r() * W, r() * H, 10 + r() * 60, 6 + r() * 40, 0.6, 18); f.fill(); }
  return { map: toTex(c), bump: toTex(b, false) };
}
// lo sporco di un muro intero (non si ripete): la fuliggine in basso, le colature, l'umidita', i tag, la colla dei manifesti strappati
function sporcoMuro(seed, Lm, Hm, ppm, scritte) {
  const r = rng(seed), W = Math.round(Lm * ppm), H = Math.round(Hm * ppm), c = canvas(W, H), f = c.getContext('2d');
  const gr = f.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(26,20,14,.75)'); gr.addColorStop(0.18, 'rgba(30,24,16,.32)'); gr.addColorStop(0.45, 'rgba(30,24,16,0)');
  f.fillStyle = gr; f.fillRect(0, 0, W, H);
  const gs = f.createLinearGradient(0, 0, 0, H * 0.3); gs.addColorStop(0, 'rgba(20,16,12,.5)'); gs.addColorStop(1, 'rgba(20,16,12,0)'); f.fillStyle = gs; f.fillRect(0, 0, W, H * 0.3);
  for (let i = 0; i < Lm * 2.2; i++) {   // le colature di ruggine dall'alto
    const x = r() * W, len = H * (0.15 + r() * 0.6), w = 1 + r() * ppm * 0.04;
    const g = f.createLinearGradient(0, 0, 0, len); g.addColorStop(0, `rgba(${90 + r() * 40 | 0},${50 + r() * 20 | 0},${20},${0.25 + r() * 0.3})`); g.addColorStop(1, 'rgba(80,45,20,0)');
    f.fillStyle = g; f.fillRect(x, 0, w, len);
  }
  for (let i = 0; i < Lm * 0.6; i++) { f.fillStyle = `rgba(${60 + r() * 30 | 0},${70 + r() * 30 | 0},${50 + r() * 20 | 0},${0.06 + r() * 0.12})`; torn(f, r, r() * W, r() * H * 0.7, ppm * (0.3 + r()), ppm * (0.4 + r() * 1.2), 0.7, 26); f.fill(); }
  for (let i = 0; i < Lm * 0.25; i++) {   // la carta dei manifesti strappati
    const x = r() * W, y = H * (0.3 + r() * 0.3), w = ppm * (0.4 + r() * 1.2), h = ppm * (0.3 + r() * 0.9);
    f.fillStyle = `rgba(${200 + r() * 30 | 0},${190 + r() * 30 | 0},${160 + r() * 30 | 0},${0.35 + r() * 0.3})`; torn(f, r, x, y, w / 2, h / 2, 0.9, 30); f.fill();
  }
  const TAG = ['KAOSS', 'EB', 'non chiudere gli occhi', 'porte = 8 // su 7', 'ED', 'IL TRENO NON ASPETTA', '03:33', 'LIMINAL', 'chi scende non risale', 'ascolta', 'Δ', 'DIO DEVE MORIRE'];
  const COL = ['#c4211c', '#1a1a1a', '#e8e0c8', '#3ad8a0', '#e8b820', '#7a3ad8'];
  for (let i = 0; i < (scritte || 0); i++) {
    const t = TAG[(r() * TAG.length) | 0], size = ppm * (0.18 + r() * 0.35);
    spray(f, t, r() * (W - size * t.length * 0.5), H * (0.28 + r() * 0.42), size, COL[(r() * COL.length) | 0], seed + i * 7, { rot: (r() - 0.5) * 0.15 });
  }
  const t = toTex(c); t.premultiplyAlpha = true; return t;
}
function cemento(seed, S, base) {
  const r = rng(seed), c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = base; f.fillRect(0, 0, S, S);
  const d = f.getImageData(0, 0, S, S), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * 26; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  f.putImageData(d, 0, 0);
  for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(${20 + r() * 30 | 0},${18 + r() * 24 | 0},${14 + r() * 20 | 0},${0.05 + r() * 0.15})`; torn(f, r, r() * S, r() * S, 20 + r() * S * 0.2, 20 + r() * S * 0.15, 0.7, 24); f.fill(); }
  for (let i = 0; i < 18; i++) { const x = r() * S, len = S * (0.1 + r() * 0.5); const g = f.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(10,8,6,.35)'); g.addColorStop(1, 'rgba(10,8,6,0)'); f.fillStyle = g; f.fillRect(x, r() * S * 0.5, 1 + r() * 4, len); }
  f.strokeStyle = 'rgba(15,12,10,.35)'; for (let i = 0; i < 6; i++) { f.lineWidth = 1 + r(); f.beginPath(); let x = r() * S, y = r() * S; f.moveTo(x, y); for (let k = 0; k < 14; k++) { x += (r() - 0.5) * 40; y += (r() - 0.3) * 30; f.lineTo(x, y); } f.stroke(); }
  return toTex(c);
}
function graniglia(seed, S) {
  const r = rng(seed), c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = '#5e5a52'; f.fillRect(0, 0, S, S);
  for (let i = 0; i < S * S / 70; i++) { const v = r(); f.fillStyle = v < 0.5 ? `rgba(${150 + r() * 80 | 0},${140 + r() * 70 | 0},${120 + r() * 60 | 0},.7)` : v < 0.8 ? `rgba(${30 + r() * 30 | 0},${28 + r() * 26 | 0},${24 + r() * 20 | 0},.7)` : `rgba(${120 + r() * 60 | 0},${60 + r() * 30 | 0},${40 + r() * 20 | 0},.6)`; f.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 30; i++) { f.fillStyle = `rgba(20,16,12,${0.05 + r() * 0.12})`; torn(f, r, r() * S, r() * S, 20 + r() * 90, 15 + r() * 60, 0.7, 22); f.fill(); }
  for (let i = 0; i < 26; i++) { f.fillStyle = `rgba(${25 + r() * 20 | 0},${22 + r() * 18 | 0},${20 + r() * 14 | 0},.85)`; f.beginPath(); f.ellipse(r() * S, r() * S, 3 + r() * 6, 3 + r() * 5, r() * 3, 0, 7); f.fill(); }   // le gomme
  f.strokeStyle = 'rgba(30,26,22,.5)'; f.lineWidth = 2; for (let x = 0; x <= S; x += S / 2) { f.beginPath(); f.moveTo(x, 0); f.lineTo(x, S); f.stroke(); f.beginPath(); f.moveTo(0, x); f.lineTo(S, x); f.stroke(); }   // i giunti delle lastre
  return toTex(c);
}
function lineaGialla(S) {
  const c = canvas(S, S / 8), f = c.getContext('2d'), r = rng(808);
  f.fillStyle = '#c99a14'; f.fillRect(0, 0, S, S / 8);
  for (let x = S / 64; x < S; x += S / 32) for (let y = S / 64; y < S / 8; y += S / 32) { f.fillStyle = 'rgba(255,220,90,.55)'; f.beginPath(); f.arc(x, y, S / 120, 0, 7); f.fill(); f.fillStyle = 'rgba(80,60,10,.35)'; f.beginPath(); f.arc(x + 1, y + 1.5, S / 120, 0, 7); f.fill(); }
  for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(40,32,20,${0.08 + r() * 0.2})`; torn(f, r, r() * S, r() * S / 8, 10 + r() * 40, 4 + r() * 10, 0.6, 14); f.fill(); }
  return toTex(c);
}
function ghiaia(seed, S) {
  const r = rng(seed), c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = '#2a2622'; f.fillRect(0, 0, S, S);
  for (let i = 0; i < S * S / 26; i++) { const v = 50 + r() * 70 | 0; f.fillStyle = `rgb(${v + 8},${v + 2},${v - 6})`; f.beginPath(); const x = r() * S, y = r() * S, rr = 1.5 + r() * 4; f.moveTo(x - rr, y); f.lineTo(x, y - rr * 0.8); f.lineTo(x + rr, y + rr * 0.2); f.lineTo(x - rr * 0.2, y + rr); f.fill(); }
  const g = f.createLinearGradient(S * 0.35, 0, S * 0.65, 0); g.addColorStop(0, 'rgba(90,40,14,0)'); g.addColorStop(0.5, 'rgba(90,40,14,.35)'); g.addColorStop(1, 'rgba(90,40,14,0)'); f.fillStyle = g; f.fillRect(0, 0, S, S);   // la ruggine in mezzo, dove gocciola il treno
  return toTex(c);
}
/* la fiancata di una carrozza (13 m x 3,75 m): vernice, la fascia rossa, i finestrini, le porte, i tag. Insieme: la maschera dei buchi (finestrini e porte) e quella della luce */
function fiancata(seed, ppm) {
  const r = rng(seed), W = Math.round(LC * ppm), H = Math.round(3.75 * ppm), c = canvas(W, H), f = c.getContext('2d'), a = canvas(W, H), fa = a.getContext('2d'), e = canvas(W, H), fe = e.getContext('2d');
  const X = z => (z + LC / 2) / LC * W, YY = y => H - (y + 0.75) / 3.75 * H;   // z della carrozza -> px; y (0 = pavimento) -> px
  const gr = f.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b8b6ae'); gr.addColorStop(0.7, '#a29f96'); gr.addColorStop(1, '#4a463e'); f.fillStyle = gr; f.fillRect(0, 0, W, H);
  f.fillStyle = '#8a1a14'; f.fillRect(0, YY(0.95), W, ppm * 0.16); f.fillStyle = '#2a2a2a'; f.fillRect(0, YY(0.72), W, ppm * 0.05);
  // le lamiere: giunti e rivetti
  f.strokeStyle = 'rgba(40,38,34,.45)'; f.lineWidth = 2; for (let z = -LC / 2; z <= LC / 2; z += 1.3) { f.beginPath(); f.moveTo(X(z), 0); f.lineTo(X(z), H); f.stroke(); }
  f.fillStyle = 'rgba(60,58,52,.6)'; for (let z = -LC / 2 + 0.1; z < LC / 2; z += 0.18) { f.fillRect(X(z), YY(2.45), 2, 2); f.fillRect(X(z), YY(0.5), 2, 2); }
  fa.fillStyle = '#fff'; fa.fillRect(0, 0, W, H); fe.fillStyle = '#000'; fe.fillRect(0, 0, W, H);
  // i finestrini, fra le porte
  const fin = [[-6.1, -4.3], [-2.5, -0.9], [0.9, 2.5], [4.3, 6.1], [-0.7, 0.7]];
  fin.forEach(([z0, z1]) => {
    const x0 = X(z0), x1 = X(z1), y0 = YY(1.95), y1 = YY(0.98), rad = ppm * 0.1;
    f.fillStyle = '#1a1c1e'; f.beginPath(); f.roundRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8, rad); f.fill();
    fa.fillStyle = '#000'; fa.beginPath(); fa.roundRect(x0, y0, x1 - x0, y1 - y0, rad); fa.fill();
  });
  // le porte: il vano (bucato) e una cornice scura
  PORTE_Z.forEach(z => { const x0 = X(z - 0.66), x1 = X(z + 0.66), y0 = YY(2.06), y1 = YY(0.0); f.fillStyle = '#2a2826'; f.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 5); fa.fillStyle = '#000'; fa.fillRect(x0, y0, x1 - x0, y1 - y0); });
  // la ruggine che cola dai finestrini, lo sporco in basso
  for (let i = 0; i < 40; i++) { const x = r() * W, y = YY(0.95) + r() * ppm * 0.2, len = ppm * (0.2 + r() * 0.8); const g = f.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, 'rgba(110,50,20,.45)'); g.addColorStop(1, 'rgba(110,50,20,0)'); f.fillStyle = g; f.fillRect(x, y, 1 + r() * 3, len); }
  // i tag, sotto i finestrini e sulle porte
  const TAG = ['KAOSS', 'EB', 'LMN', 'ED', 'NON SCENDERE', 'ASCOLTA', 'ΔΣΨ', '13', 'LIMINAL'];
  const COL = ['#e8e0c8', '#c4211c', '#1a1a1a', '#3ad8a0', '#e8b820', '#5a8aff', '#ff5ab0'];
  for (let i = 0; i < 9; i++) { const t = TAG[(r() * TAG.length) | 0], s = ppm * (0.25 + r() * 0.4); spray(f, t, r() * (W - s * 3), YY(0.1 + r() * 0.5), s, COL[(r() * COL.length) | 0], seed + i * 13, { rot: (r() - 0.5) * 0.12 }); }
  f.fillStyle = '#1a1a1a'; f.font = `bold ${ppm * 0.16}px Arial, sans-serif`; f.fillText('LMN ' + (100 + (seed % 900)), X(-6.2), YY(2.3));
  return { map: toTex(c), alpha: toTex(a, false), luce: toTex(e, false) };
}
function rivestimento(seed, ppm) {   // dentro la carrozza: plastica beige graffiata, coi buchi dei finestrini e delle porte
  const r = rng(seed), W = Math.round(LC * ppm), H = Math.round(3.75 * ppm), c = canvas(W, H), f = c.getContext('2d');
  const X = z => (z + LC / 2) / LC * W, YY = y => H - (y + 0.75) / 3.75 * H;
  const gr = f.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b8b09a'); gr.addColorStop(0.5, '#a89f88'); gr.addColorStop(1, '#8a826e'); f.fillStyle = gr; f.fillRect(0, 0, W, H);
  f.fillStyle = '#3e5a3a'; f.fillRect(0, YY(0.95), W, YY(0.05) - YY(0.95));   // sotto i finestrini, il verde delle panche
  f.fillStyle = 'rgba(30,26,20,.5)'; f.fillRect(0, YY(0.95) - 2, W, 3);
  // i pannelli di plastica: giunti, qualche graffio sottile, ditate e macchie leggere
  f.strokeStyle = 'rgba(50,44,34,.35)'; f.lineWidth = 1; for (let z = -LC / 2; z <= LC / 2; z += 1.1) { f.beginPath(); f.moveTo(X(z), 0); f.lineTo(X(z), YY(0.95)); f.stroke(); }
  for (let i = 0; i < 28; i++) { f.strokeStyle = `rgba(40,34,26,${0.05 + r() * 0.1})`; f.lineWidth = 0.6; f.beginPath(); const x = r() * W, y = r() * H * 0.6; f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * ppm * 0.5, y + (r() - 0.5) * ppm * 0.1); f.stroke(); }
  for (let i = 0; i < 10; i++) { f.fillStyle = `rgba(60,48,34,${0.04 + r() * 0.08})`; torn(f, r, r() * W, r() * H * 0.7, ppm * (0.2 + r() * 0.5), ppm * (0.2 + r() * 0.6), 0.7, 18); f.fill(); }
  // le cornici di gomma dei finestrini e delle porte (meta' cade nel buco: resta un bordo di 3 cm), il davanzale
  [[-6.1, -4.3], [-2.5, -0.9], [0.9, 2.5], [4.3, 6.1], [-0.7, 0.7]].forEach(([z0, z1]) => {
    f.strokeStyle = '#1e1c1a'; f.lineWidth = ppm * 0.07; f.beginPath(); f.roundRect(X(z0), YY(1.95), X(z1) - X(z0), YY(0.98) - YY(1.95), ppm * 0.1); f.stroke();
    f.fillStyle = 'rgba(255,255,255,.12)'; f.fillRect(X(z0), YY(0.98) + ppm * 0.035, X(z1) - X(z0), ppm * 0.02);
  });
  PORTE_Z.forEach(z => { f.strokeStyle = '#2a2826'; f.lineWidth = ppm * 0.08; f.strokeRect(X(z - 0.66), YY(2.06), X(z + 0.66) - X(z - 0.66), YY(0) - YY(2.06)); });
  // la striscia delle pubblicita' sopra i finestrini
  const P = ['LUCIDUS · lampade per chi non dorme', 'PURIFY · lava via tutto', 'RADIO KAOSS · 13', 'CLINICA · uccidi il ricordo', 'SPEDIZIONE SU VENERE'];
  for (let z = -6; z < 6; z += 2.4) { const x = X(z); f.fillStyle = '#e8e0c8'; f.fillRect(x, YY(2.5), (2.2 / LC) * W, YY(2.05) - YY(2.5)); f.fillStyle = '#2a1a14'; f.font = `${ppm * 0.09}px ${FONT}`; f.fillText(P[(r() * P.length) | 0], x + 6, YY(2.22)); }
  return toTex(c);
}
function muso(ppm) {   // la testa del treno: il parabrezza, i fari, l'occhio
  const W = Math.round(2.8 * ppm), H = Math.round(3.75 * ppm), c = canvas(W, H), f = c.getContext('2d');
  const YY = y => H - (y + 0.75) / 3.75 * H;
  f.fillStyle = '#a8a59c'; f.fillRect(0, 0, W, H); f.fillStyle = '#8a1a14'; f.fillRect(0, YY(0.95), W, ppm * 0.16);
  f.fillStyle = '#121416'; f.beginPath(); f.roundRect(W * 0.08, YY(2.3), W * 0.84, YY(1.15) - YY(2.3), ppm * 0.12); f.fill();
  f.fillStyle = 'rgba(255,255,255,.08)'; f.beginPath(); f.moveTo(W * 0.15, YY(2.25)); f.lineTo(W * 0.4, YY(2.25)); f.lineTo(W * 0.2, YY(1.2)); f.lineTo(W * 0.1, YY(1.2)); f.fill();
  // l'occhio, dipinto sotto il parabrezza
  const ex = W / 2, ey = YY(0.55), ew = ppm * 0.42;
  f.fillStyle = '#f0ece0'; f.beginPath(); f.ellipse(ex, ey, ew, ew * 0.42, 0, 0, 7); f.fill();
  f.fillStyle = '#c4211c'; f.beginPath(); f.arc(ex, ey, ew * 0.34, 0, 7); f.fill(); f.fillStyle = '#000'; f.beginPath(); f.arc(ex, ey, ew * 0.16, 0, 7); f.fill();
  f.strokeStyle = '#1a1a1a'; f.lineWidth = 4; f.beginPath(); f.ellipse(ex, ey, ew, ew * 0.42, 0, 0, 7); f.stroke();
  return toTex(c);
}
function display(w, h) { const c = canvas(w, h); return { c, f: c.getContext('2d'), t: toTex(c) }; }
/* le scritte a puntini arancio, come i tabelloni vecchi */
function puntini(D, righe, glitch) {
  const { c, f } = D, W = c.width, H = c.height;
  f.fillStyle = '#0b0705'; f.fillRect(0, 0, W, H);
  const n = righe.length, rh = H / n;
  righe.forEach((rg, i) => {
    f.font = `bold ${rh * 0.62}px ${FONT}`; f.textBaseline = 'middle';
    f.fillStyle = rg.c || '#ff9a1a'; f.shadowColor = rg.c || '#ff7a00'; f.shadowBlur = rh * 0.25;
    f.textAlign = rg.a || 'left'; f.fillText(rg.t, rg.a === 'right' ? W - rh * 0.3 : rg.a === 'center' ? W / 2 : rh * 0.3, rh * (i + 0.55) + (glitch ? (Math.random() - 0.5) * 4 : 0));
  });
  f.shadowBlur = 0; f.fillStyle = 'rgba(0,0,0,.45)';
  for (let x = 0; x < W; x += 4) f.fillRect(x, 0, 1, H);
  for (let y = 0; y < H; y += 4) f.fillRect(0, y, W, 1);
  D.t.needsUpdate = true;
}


/* ---- dentro la carrozza ---- */
// la moquette dei sedili: verde petrolio coi ghirigori arancio e viola, consumata dove ci si siede
function moquette(seed, S) {
  const r = rng(seed), c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = '#1c3434'; f.fillRect(0, 0, S, S);
  const d = f.getImageData(0, 0, S, S), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * 22; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  f.putImageData(d, 0, 0);
  const passo = S / 4;
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x = i * passo + (j % 2 ? passo / 2 : 0), y = j * passo;
    f.strokeStyle = '#c8641e'; f.lineWidth = S / 90; f.beginPath(); f.moveTo(x, y + passo * 0.3);
    f.bezierCurveTo(x + passo * 0.3, y, x + passo * 0.4, y + passo * 0.7, x + passo * 0.75, y + passo * 0.35); f.stroke();
    f.fillStyle = '#6a3a8a'; f.beginPath(); f.arc(x + passo * 0.2, y + passo * 0.75, S / 60, 0, 7); f.fill();
    f.fillStyle = '#3a8a80'; f.fillRect(x + passo * 0.55, y + passo * 0.65, S / 40, S / 40);
  }
  for (let i = 0; i < 20; i++) { f.fillStyle = `rgba(${150 + r() * 40 | 0},${140 + r() * 30 | 0},${110},${0.03 + r() * 0.05})`; torn(f, r, r() * S, r() * S, S * (0.05 + r() * 0.15), S * (0.05 + r() * 0.12), 0.6, 16); f.fill(); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// il pavimento della carrozza: gomma grigia a bolli, sporca, coi segni delle suole
function pavimentoTreno(seed, S) {
  const r = rng(seed), c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = '#2e3234'; f.fillRect(0, 0, S, S);
  const g = S / 10;
  for (let y = g / 2; y < S; y += g) for (let x = g / 2; x < S; x += g) {
    f.fillStyle = 'rgba(0,0,0,.45)'; f.beginPath(); f.arc(x + 1.5, y + 1.5, g * 0.28, 0, 7); f.fill();
    f.fillStyle = '#3c4144'; f.beginPath(); f.arc(x, y, g * 0.28, 0, 7); f.fill();
    f.fillStyle = 'rgba(255,255,255,.07)'; f.beginPath(); f.arc(x - g * 0.08, y - g * 0.08, g * 0.12, 0, 7); f.fill();
  }
  for (let i = 0; i < 26; i++) { f.fillStyle = `rgba(${20 + r() * 20 | 0},${16 + r() * 14 | 0},${12},${0.08 + r() * 0.18})`; torn(f, r, r() * S, r() * S, S * (0.04 + r() * 0.12), S * (0.03 + r() * 0.08), 0.7, 16); f.fill(); }
  f.strokeStyle = 'rgba(10,10,10,.35)'; f.lineWidth = 2; for (let i = 0; i < 14; i++) { f.beginPath(); const x = r() * S, y = r() * S; f.moveTo(x, y); f.quadraticCurveTo(x + (r() - 0.5) * S * 0.2, y + (r() - 0.5) * S * 0.1, x + (r() - 0.5) * S * 0.3, y + (r() - 0.5) * S * 0.2); f.stroke(); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// la testata di dentro (2,8 m x 2,62 m dal pavimento al soffitto): la porta d'intercomunicazione (o della cabina),
// l'estintore, il freno d'emergenza, il numero della carrozza
function testataInterna(seed, ppm, cabina) {
  const r = rng(seed), W = Math.round(2.8 * ppm), H = Math.round(2.62 * ppm), c = canvas(W, H), f = c.getContext('2d');
  const X = x => (x + 1.4) / 2.8 * W, YY = y => H - y / 2.62 * H;
  const gr = f.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#b8b09a'); gr.addColorStop(0.6, '#a89f88'); gr.addColorStop(1, '#5a5446'); f.fillStyle = gr; f.fillRect(0, 0, W, H);
  f.fillStyle = '#3e5a3a'; f.fillRect(0, YY(0.95), W, YY(0.05) - YY(0.95));
  f.strokeStyle = 'rgba(50,44,34,.4)'; f.lineWidth = 2; [-0.55, 0.55].forEach(x => { f.beginPath(); f.moveTo(X(x), 0); f.lineTo(X(x), H); f.stroke(); });
  // la porta
  const d0 = X(-0.42), d1 = X(0.42), dt = YY(2.0);
  f.fillStyle = '#2a2826'; f.fillRect(d0 - 6, dt - 6, d1 - d0 + 12, H - dt + 6);
  const gp = f.createLinearGradient(d0, 0, d1, 0); gp.addColorStop(0, '#7a766c'); gp.addColorStop(0.5, '#8e8a80'); gp.addColorStop(1, '#6e6a60'); f.fillStyle = gp; f.fillRect(d0, dt, d1 - d0, H - dt);
  const w0 = X(-0.3), w1 = X(0.3), wt = YY(1.85), wb = YY(1.15);
  if (cabina) {
    f.fillStyle = '#08090a'; f.fillRect(w0, wt, w1 - w0, (wb - wt) * 0.6);
    f.fillStyle = '#c4211c'; f.fillRect(X(-0.34), YY(1.05), X(0.34) - X(-0.34), ppm * 0.12);
    f.fillStyle = '#f0ece0'; f.font = `bold ${ppm * 0.055}px Arial, sans-serif`; f.textAlign = 'center'; f.fillText('CABINA · VIETATO L\'INGRESSO', X(0), YY(1.05) + ppm * 0.08);
  } else {   // la carrozza dopo, dal vetro: la luce calda, una sagoma lontana
    const gl = f.createRadialGradient(X(0), YY(1.5), 4, X(0), YY(1.5), (w1 - w0) * 0.7); gl.addColorStop(0, '#ffe0a0'); gl.addColorStop(0.6, '#a07a40'); gl.addColorStop(1, '#3a2a14');
    f.fillStyle = gl; f.fillRect(w0, wt, w1 - w0, wb - wt);
    f.fillStyle = 'rgba(10,8,6,.85)'; f.beginPath(); f.ellipse(X(0.12), YY(1.42), ppm * 0.03, ppm * 0.045, 0, 0, 7); f.fill(); f.fillRect(X(0.12) - ppm * 0.04, YY(1.37), ppm * 0.08, wb - YY(1.37));
  }
  f.strokeStyle = '#1a1816'; f.lineWidth = 4; f.strokeRect(w0, wt, w1 - w0, cabina ? (wb - wt) * 0.6 : wb - wt);
  f.fillStyle = 'rgba(255,255,255,.12)'; f.beginPath(); f.moveTo(w0 + 6, wt + 6); f.lineTo(w0 + (w1 - w0) * 0.35, wt + 6); f.lineTo(w0 + 6, wt + (wb - wt) * 0.5); f.fill();
  f.fillStyle = '#c8c4b8'; f.fillRect(X(0.28), YY(1.05), ppm * 0.03, ppm * 0.16);   // la maniglia
  // l'estintore
  f.fillStyle = '#9a1410'; f.beginPath(); f.roundRect(X(-1.05), YY(0.95), ppm * 0.16, ppm * 0.42, ppm * 0.05); f.fill();
  f.fillStyle = '#1a1a1a'; f.fillRect(X(-1.03), YY(1.0), ppm * 0.12, ppm * 0.06); f.strokeStyle = '#1a1a1a'; f.lineWidth = 3; f.beginPath(); f.moveTo(X(-0.9), YY(0.98)); f.quadraticCurveTo(X(-0.8), YY(0.8), X(-0.88), YY(0.6)); f.stroke();
  f.fillStyle = '#e8e0c8'; f.font = `bold ${ppm * 0.04}px Arial, sans-serif`; f.textAlign = 'left'; f.fillText('ESTINTORE', X(-1.08), YY(1.1));
  // il freno d'emergenza
  f.fillStyle = '#c4211c'; f.fillRect(X(0.75), YY(1.75), ppm * 0.4, ppm * 0.3); f.fillStyle = '#f0ece0'; f.font = `bold ${ppm * 0.045}px Arial, sans-serif`;
  f.fillText('FRENO', X(0.79), YY(1.61)); f.fillText('D\'EMERGENZA', X(0.79), YY(1.53)); f.fillStyle = '#ffd040'; f.fillRect(X(0.83), YY(1.5), ppm * 0.24, ppm * 0.03);
  f.fillStyle = '#3a3630'; f.font = `${ppm * 0.035}px Arial, sans-serif`; f.fillText('solo in caso di pericolo', X(0.75), YY(1.37));
  f.fillStyle = '#1a1a1a'; f.font = `bold ${ppm * 0.09}px Arial, sans-serif`; f.fillText('LMN ' + (400 + (seed % 90)), X(0.7), YY(2.35));
  // un graffio sulla porta, un adesivo strappato
  spray(f, r() < 0.5 ? 'ED' : 'KAOSS', X(-0.36), YY(0.6), ppm * 0.16, '#1a1a1a', seed + 3, { rot: -0.1 });
  f.fillStyle = 'rgba(230,220,190,.7)'; torn(f, r, X(-0.75), YY(1.6), ppm * 0.12, ppm * 0.08, 0.9, 20); f.fill();
  // lo sporco in basso
  const gs = f.createLinearGradient(0, H, 0, H * 0.75); gs.addColorStop(0, 'rgba(20,16,12,.6)'); gs.addColorStop(1, 'rgba(20,16,12,0)'); f.fillStyle = gs; f.fillRect(0, H * 0.75, W, H * 0.25);
  return toTex(c);
}

/* ---- fuori: le terre ---- */
// il suolo: terra ocra secca, ciuffi d'erba bruciata, chiazze scure, crepe
function campagna(seed, S) {
  const r = rng(seed), c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = '#6e5a34'; f.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const v = r(); f.fillStyle = v < 0.4 ? `rgba(40,30,16,${0.1 + r() * 0.2})` : v < 0.7 ? `rgba(80,90,40,${0.1 + r() * 0.2})` : `rgba(160,130,70,${0.08 + r() * 0.15})`; torn(f, r, r() * S, r() * S, S * (0.03 + r() * 0.12), S * (0.03 + r() * 0.1), 0.7, 18); f.fill(); }
  const d = f.getImageData(0, 0, S, S), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (r() - 0.5) * 30; p[i] += n; p[i + 1] += n * 0.9; p[i + 2] += n * 0.6; }
  f.putImageData(d, 0, 0);
  for (let i = 0; i < S * 3; i++) { const x = r() * S, y = r() * S, h = 2 + r() * S / 60; f.strokeStyle = r() < 0.5 ? 'rgba(150,120,60,.55)' : 'rgba(50,46,22,.5)'; f.lineWidth = 1; f.beginPath(); f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 3, y - h); f.stroke(); }
  f.strokeStyle = 'rgba(30,22,12,.4)'; for (let i = 0; i < 10; i++) { f.lineWidth = 1 + r(); f.beginPath(); let x = r() * S, y = r() * S; f.moveTo(x, y); for (let k = 0; k < 10; k++) { x += (r() - 0.5) * S * 0.06; y += (r() - 0.5) * S * 0.06; f.lineTo(x, y); } f.stroke(); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// una catena di monti (un nastro che si ripete): il crinale frattale, sotto la foschia che sale dal basso
function crinale(seed, W, H, alto, basso, cima, ruvido, y0, y1) {
  const r = rng(seed), c = canvas(W, H), f = c.getContext('2d');
  const N = 256, pts = new Float32Array(N + 1);
  pts[0] = pts[N] = (y0 + y1) / 2;
  for (let step = N / 2, amp = (y1 - y0) * 0.5; step >= 1; step /= 2, amp *= ruvido) for (let i = step; i < N; i += step * 2) pts[i] = (pts[i - step] + pts[i + step]) / 2 + (r() - 0.5) * amp * 2;
  const Y = i => Math.max(H * 0.04, Math.min(H * 0.98, pts[i] * H));
  const gr = f.createLinearGradient(0, H * Math.min(y0, y1) * 0.8, 0, H); gr.addColorStop(0, alto); gr.addColorStop(1, basso);
  f.fillStyle = gr; f.beginPath(); f.moveTo(0, H);
  for (let i = 0; i <= N; i++) f.lineTo(i / N * W, Y(i));
  f.lineTo(W, H); f.fill();
  if (cima) { f.strokeStyle = cima; f.lineWidth = 2; f.beginPath(); for (let i = 0; i <= N; i++) f[i ? 'lineTo' : 'moveTo'](i / N * W, Y(i) + 1); f.stroke(); }
  return toTex(c);
}
// le sagome sull'orizzonte: il carro armato e la lumaca, che si inseguono e non si raggiungono
function sagomaPiatta(tipo) {
  const c = canvas(512, 256), f = c.getContext('2d');
  f.fillStyle = '#0c0906'; f.strokeStyle = 'rgba(200,150,70,.5)'; f.lineWidth = 3;
  f.beginPath();
  if (tipo === 'carro') {
    f.roundRect(40, 160, 400, 60, 28); f.rect(120, 110, 200, 56); f.rect(300, 124, 200, 16); f.rect(180, 84, 40, 30);
  } else {
    f.ellipse(250, 210, 210, 28, 0, Math.PI, 0); f.rect(40, 200, 420, 30);
    f.moveTo(400, 205); f.quadraticCurveTo(440, 150, 470, 120); f.lineTo(480, 126); f.quadraticCurveTo(452, 170, 430, 210);
    f.moveTo(232 + 92, 150); f.arc(232, 150, 92, 0, Math.PI * 2);
  }
  f.fill(); f.stroke();
  if (tipo !== 'carro') { f.strokeStyle = 'rgba(200,150,70,.35)'; f.lineWidth = 4; f.beginPath(); for (let a = 0; a < 14; a += 0.1) { const rr = 6 + a * 6; f.lineTo(232 + Math.cos(a) * rr, 150 + Math.sin(a) * rr); } f.stroke(); f.fillStyle = '#0c0906'; f.fillRect(472, 104, 4, 20); f.fillRect(482, 108, 4, 18); }
  return toTex(c);
}

/* ---------------------------------------------------------------- la geometria ---- */
// la volta: un mezzo ellisse estruso lungo z
function volta(x0, x1, y0, rise, L, n) {
  const pos = [], uv = [], idx = [], cx = (x0 + x1) / 2, a = (x1 - x0) / 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n * Math.PI, x = cx + a * Math.cos(t), y = y0 + rise * Math.sin(t);
    pos.push(x, y, -L / 2, x, y, L / 2); uv.push(i / n * 4, 0, i / n * 4, L / 4);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// il muro di testa: la sezione della stazione, con la bocca della galleria scavata dal basso
function testata() {
  const s = new THREE.Shape(); s.moveTo(0, FONDO); s.lineTo(PX1, FONDO); s.lineTo(PX1, HM);
  const cx = (XW + PX1) / 2, a = (PX1 - XW) / 2; for (let i = 1; i <= 24; i++) { const t = i / 24 * Math.PI; s.lineTo(cx + a * Math.cos(t), HM + VB * Math.sin(t)); }
  s.lineTo(XW, YG); for (let i = 1; i <= 20; i++) { const t = Math.PI - i / 20 * Math.PI; s.lineTo(TX + RG * Math.cos(t), YG + RG * Math.sin(t)); }
  s.lineTo(0, FONDO);
  return new THREE.ShapeGeometry(s);
}
// una sagoma nera seduta (o in piedi): il corpo, la testa; respira
function sagoma(nera, seduta, alta = 1) {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.19 * alta, 0.42 * alta, 4, 10), nera); corpo.position.y = seduta ? 0.78 : 1.05 * alta; g.add(corpo);
  const testa = new THREE.Group(); testa.position.y = seduta ? 1.32 : 1.62 * alta; g.add(testa);
  testa.add(new THREE.Mesh(new THREE.SphereGeometry(0.12 * alta, 14, 12), nera));
  if (seduta) { const cosce = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.36, 4, 8), nera); cosce.rotation.x = Math.PI / 2; cosce.position.set(0, 0.48, 0.2); g.add(cosce); const g2 = cosce.clone(); cosce.position.x = -0.1; g2.position.x = 0.1; g.add(g2); const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.4, 4, 8), nera); st.position.set(0, 0.22, 0.42); g.add(st); }
  else { [-0.1, 0.1].forEach(x => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.7 * alta, 4, 8), nera); l.position.set(x, 0.42 * alta, 0); g.add(l); }); }
  g.userData = { corpo, testa, fase: Math.random() * 6 };
  bestia(g, { r: .30 * alta, alto: (seduta ? .68 : .92) * alta, y: (seduta ? .76 : .90) * alta, vita: 2, persona: true, sangue: 'nero', nome: 'sagoma' });
  return g;
}

/* ================================================================= LA STAZIONE ==== */
export async function buildMetro(scene, ctx, opt = {}) {
  const { view, say, quality } = ctx;
  const hi = quality.high, ppm = hi ? 64 : 32, S = hi ? 1024 : 512;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const stazione = new THREE.Group(); g.add(stazione);   // tutto quello che scivola via quando il treno parte
  const binario = new THREE.Group(); g.add(binario);     // la ghiaia, le traversine: scorrono
  const interact = [], nodes = [];
  const at = (x, y, z) => [x, Y + y, z];
  const st = { stato: 'vuota', t: 0, dest: null, conto: -1, biglietto: false, s: 0, v: 0, zTreno: -120, porte: 0, aspetta: 0, saliti: false };
  // opt.guscio3d (metro3d.js): le forme della stazione e il ferro dell'hangar fatti in Blender, con la luce che rimbalza.
  // Le piastrelle, il cemento e la graniglia restano questi, ripetuti come prima (le forme hanno le stesse UV).
  const G3 = opt.guscio3d || null;
  const pezzo = n => G3 && G3.pezzi[n];
  const cotta = mat => { if (G3) { mat.lightMap = G3.luce; mat.lightMapIntensity = G3.forza; } return mat; };
  const forma = (nome, crea, mat, posa, padre = stazione) => {   // la forma di Blender se c'e' (gia' al suo posto), se no quella di prima
    const p = pezzo(nome), m = new THREE.Mesh(p ? p.geometry : crea(), p ? cotta(mat) : mat);
    if (!p) posa(m); m.name = nome; padre.add(m); return m;
  };

  /* ---- le superfici ---- */
  const pT = piastrelle(5801, S);
  const pianoT = (tex, rx, ry) => { const t = tex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
  const muroM = (L, H) => new THREE.MeshStandardMaterial({ map: pianoT(pT.map, L / 2.4, H / 1.2), bumpMap: pianoT(pT.bump, L / 2.4, H / 1.2), bumpScale: 1.6, roughness: 0.32, metalness: 0.02, color: 0xdedad0 });
  const sopra = (mesh, tex) => {   // lo sporco: uno strato trasparente appena davanti
    const m = new THREE.Mesh(mesh.geometry, new THREE.MeshStandardMaterial({ map: tex, transparent: true, premultipliedAlpha: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.copy(mesh.position); m.rotation.copy(mesh.rotation); m.renderOrder = 1; m.raycast = () => { }; mesh.parent.add(m); return m;
  };
  const L = PZ * 2;
  // il muro di fondo (dietro la banchina): con il vano delle scale
  const VANO0 = -27.6, VANO1 = -24.4, VANOH = 2.5;
  {
    const parti = [[VANO1, PZ], [-PZ, VANO0]];
    parti.forEach(([z0, z1], i) => {
      const l = z1 - z0, m = forma('fondo_' + i, () => new THREE.PlaneGeometry(l, HM), muroM(l, HM), m => { m.position.set(PX1, HM / 2, (z0 + z1) / 2); m.rotation.y = -Math.PI / 2; }); m.receiveShadow = true;
      cotta(sopra(m, sporcoMuro(5810 + i, l, HM, hi ? 40 : 22, Math.round(l / 6))).material);
    });
    forma('fondo_arco', () => new THREE.PlaneGeometry(VANO1 - VANO0, HM - VANOH), muroM(VANO1 - VANO0, HM - VANOH), a => { a.position.set(PX1, (HM + VANOH) / 2, (VANO0 + VANO1) / 2); a.rotation.y = -Math.PI / 2; });
  }
  // il muro di fronte, oltre il binario
  {
    const h = HM - FONDO, m = forma('fronte', () => new THREE.PlaneGeometry(L, h), muroM(L, h), m => { m.position.set(XW, FONDO + h / 2, 0); m.rotation.y = Math.PI / 2; }); m.receiveShadow = true;
    cotta(sopra(m, sporcoMuro(5820, L, h, hi ? 40 : 22, 12)).material);
  }
  // la volta
  const cemT = cemento(5830, S / 2, '#4a4640'); cemT.wrapS = cemT.wrapT = THREE.RepeatWrapping;
  forma('volta', () => volta(XW, PX1, HM, VB, L, 28), new THREE.MeshStandardMaterial({ map: cemT, roughness: 0.95, side: THREE.DoubleSide, color: 0x8a847a }), () => { });
  // le testate, con la bocca della galleria
  [PZ, -PZ].forEach(z => {
    const t = pianoT(pT.map, 1 / 2.4, 1 / 1.2), b = pianoT(pT.bump, 1 / 2.4, 1 / 1.2);
    forma(z > 0 ? 'testata_n' : 'testata_s', testata, new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.6, roughness: 0.35, color: 0xcfcac0, side: THREE.DoubleSide }), m => { m.position.z = z; });
    // la ghiera di cemento intorno alla bocca
    const gh = new THREE.Mesh(new THREE.TorusGeometry(RG + 0.12, 0.14, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.9 })); gh.position.set(TX, YG, z); stazione.add(gh);
  });
  // la banchina: il pavimento, il bordo, la linea gialla, la faccia verso il binario
  const gT = graniglia(5840, S); gT.wrapS = gT.wrapT = THREE.RepeatWrapping; gT.repeat.set(PX1 / 3, L / 3);
  forma('banchina', () => new THREE.PlaneGeometry(PX1, L), new THREE.MeshStandardMaterial({ map: gT, roughness: 0.55, metalness: 0.05 }), p => { p.rotation.x = -Math.PI / 2; p.position.set(PX1 / 2, 0, 0); }).receiveShadow = true;
  { const b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, L), new THREE.MeshStandardMaterial({ color: 0xb8b2a4, roughness: 0.6 })); b.position.set(0.17, -0.02, 0); stazione.add(b); }
  { const yt = lineaGialla(S); yt.wrapS = yt.wrapT = THREE.RepeatWrapping; yt.repeat.set(L / 4, 1); const y = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.18), new THREE.MeshStandardMaterial({ map: yt, roughness: 0.7 })); y.rotation.set(-Math.PI / 2, 0, Math.PI / 2); y.position.set(0.56, 0.004, 0); stazione.add(y); }
  { const t = cemT.clone(); t.repeat.set(L / 3, 0.4); t.needsUpdate = true; forma('faccia', () => new THREE.PlaneGeometry(L, -FONDO), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, color: 0x6a6258 }), f => { f.position.set(0, FONDO / 2, 0); f.rotation.y = -Math.PI / 2; }); }
  // le pozze: nere, lucide, ci si specchiano i neon
  { const pm = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.03, metalness: 0.4, transparent: true, opacity: 0.9, depthWrite: false }), rp = rng(5850);
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.2 + rp() * 0.5, 20), pm); p.rotation.x = -Math.PI / 2; p.scale.y = 0.5 + rp() * 0.6; p.position.set(1 + rp() * 4.4, 0.005, -26 + rp() * 52); stazione.add(p); } }

  /* ---- le luci: i neon appesi, uno guasto ---- */
  const neonM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdde8ff, emissiveIntensity: 2.2 });
  const neonGuasto = neonM.clone();
  const plafM = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6, roughness: 0.5 });
  const fili = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
  const luci = [];
  for (let z = -24; z <= 24; z += 6) {
    const guasto = z === 6;
    const p = new THREE.Group(); p.position.set(2.6, 3.05, z); stazione.add(p);
    const tubo = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 1.5), guasto ? neonGuasto : neonM); p.add(tubo);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 1.56), plafM); cap.position.y = 0.05; p.add(cap);
    [-0.6, 0.6].forEach(dz => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.6, 4), fili); f.position.set(0, 0.85, dz); p.add(f); });
    if (z % 12 === 0) { const l = new THREE.PointLight(0xdde6ff, 7, 15, 1.5); l.position.set(2.6, 2.85, z); stazione.add(l); luci.push({ l, guasto: false, base: 7 }); }
    if (guasto) { const l = new THREE.PointLight(0xdde6ff, 4, 9, 1.6); l.position.set(2.6, 2.85, z); stazione.add(l); luci.push({ l, guasto: true, base: 4 }); }
  }
  stazione.add(new THREE.HemisphereLight(0x9ab0a0, 0x1a1410, 0.35));

  /* ---- il nome della stazione, sui muri ---- */
  const nomeC = canvas(1024, 192), nf = nomeC.getContext('2d');
  nf.fillStyle = '#1a1816'; nf.fillRect(0, 0, 1024, 192); nf.fillStyle = '#c4211c'; nf.fillRect(0, 60, 1024, 72);
  nf.fillStyle = '#f3ece0'; nf.font = 'bold 64px Arial, sans-serif'; nf.textAlign = 'center'; nf.textBaseline = 'middle'; nf.fillText('LIMINAL', 512, 98);
  nf.font = '22px Arial, sans-serif'; nf.fillStyle = '#b8b0a0'; nf.fillText('stazione · tutte le stanze del sito', 512, 164);
  const nomeT = toTex(nomeC), nomeMat = new THREE.MeshStandardMaterial({ map: nomeT, roughness: 0.5 });
  [[-16, 1], [14, 1], [-6, -1], [22, -1]].forEach(([z, lato]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.45), nomeMat);
    if (lato > 0) { m.position.set(XW + 0.02, 2.4, z); m.rotation.y = Math.PI / 2; } else { m.position.set(PX1 - 0.02, 2.55, z); m.rotation.y = -Math.PI / 2; }
    stazione.add(m);
  });

  /* ---- i manifesti: i quadri del sito, sui muri ---- */
  const loader = new THREE.TextureLoader();
  const cornM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.5, roughness: 0.4 });
  const OPERE = ['4', '9', '13', 'impegno', 'pasaggio', '14', '5', '11', 'whisky', '6', '15', 'simboli'];
  const manifesto = (nome, x, z, ry, alt) => {
    const grp = new THREE.Group(); grp.position.set(x, alt, z); grp.rotation.y = ry; stazione.add(grp);
    const cor = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.04), cornM); grp.add(cor);
    const mat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.45 });
    const quadro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); quadro.position.z = 0.025; grp.add(quadro);
    const vetro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.05, metalness: 0.6, depthWrite: false })); vetro.position.z = 0.03; grp.add(vetro);
    const H = 1.55;
    loader.load('kaoss3d/opere/desktop/' + nome + '.webp', t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const k = t.image.width / t.image.height, w = Math.min(2.3, H * k), h = w / k;
      mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true;
      quadro.scale.set(w, h, 1); vetro.scale.set(w, h, 1); cor.scale.set(w + 0.1, h + 0.1, 1);
    });
    interact.push({ mesh: quadro, label: 'un manifesto · un lavoro del sito', view: null, action: () => say('un manifesto, attaccato storto. sotto qualcuno ha scritto: «chi lo guarda troppo, ci resta dentro»') });
  };
  [-21, -11, -1, 9, 19].forEach((z, i) => manifesto(OPERE[i], XW + 0.03, z, Math.PI / 2, 1.2));
  [-18, -2, 20].forEach((z, i) => manifesto(OPERE[5 + i], PX1 - 0.03, z, -Math.PI / 2, 1.55));

  /* ---- la mappa grande: si sceglie la fermata ---- */
  const MW = 4, MH = 1.7, MZ = 8.5;
  const mapC = canvas(hi ? 1600 : 1000, hi ? 680 : 425), mf = mapC.getContext('2d'), MWp = mapC.width, MHp = mapC.height, k = MWp / 1600;
  const posF = {}; FERMATE.forEach(([id], i) => { const x = 130 + i * 122; posF[id] = [x * k, (i % 2 ? 330 : 300) * k]; });
  function disegnaMappa() {
    const r = rng(5860);
    mf.fillStyle = '#ece6d8'; mf.fillRect(0, 0, MWp, MHp);
    for (let i = 0; i < 50; i++) { mf.fillStyle = `rgba(${110 + r() * 40 | 0},${90 + r() * 30 | 0},${60 + r() * 20 | 0},${0.04 + r() * 0.1})`; torn(mf, r, r() * MWp, r() * MHp, 20 * k + r() * 120 * k, 20 * k + r() * 80 * k, 0.6, 20); mf.fill(); }
    mf.fillStyle = '#1a1816'; mf.fillRect(0, 0, MWp, 84 * k); mf.fillStyle = '#ece6d8'; mf.font = `bold ${44 * k}px Arial, sans-serif`; mf.textAlign = 'left'; mf.textBaseline = 'middle'; mf.fillText('LINEA LIMINAL · RETE DELLE STANZE', 34 * k, 44 * k);
    mf.fillStyle = '#c4211c'; mf.font = `${24 * k}px Arial, sans-serif`; mf.textAlign = 'right'; mf.fillText('tocca una fermata: il treno arriva', MWp - 34 * k, 44 * k);
    // la linea: un tratto solo, a zig zag leggero, coi colori delle zone
    const COLORI = ['#c4211c', '#c4211c', '#c4211c', '#e8b820', '#2ab8a0', '#3a6ad8', '#b89a6a', '#5aa82a', '#5aa82a', '#5aa82a', '#5aa82a', '#7a7a76'];
    mf.lineCap = 'round'; mf.lineWidth = 20 * k;
    FERMATE.forEach(([id], i) => { if (!i) return; const a = posF[FERMATE[i - 1][0]], b = posF[id]; mf.strokeStyle = COLORI[i]; mf.beginPath(); mf.moveTo(a[0], a[1]); mf.lineTo(b[0], b[1]); mf.stroke(); });
    FERMATE.forEach(([id, nome], i) => {
      const [x, y] = posF[id], scelta = st.dest === id;
      mf.fillStyle = scelta ? '#c4211c' : '#fff'; mf.strokeStyle = '#1a1816'; mf.lineWidth = 6 * k; mf.beginPath(); mf.arc(x, y, (scelta ? 26 : 18) * k, 0, 7); mf.fill(); mf.stroke();
      mf.save(); mf.translate(x, y + (i % 2 ? 40 : -40) * k); mf.rotate(-0.6); mf.fillStyle = scelta ? '#c4211c' : '#1a1816'; mf.font = `${scelta ? 'bold ' : ''}${26 * k}px Arial, sans-serif`; mf.textAlign = i % 2 ? 'right' : 'left'; mf.fillText(nome, 0, 0); mf.restore();
    });
    // sei qui: la stazione e' sotto il corridoio
    const [qx, qy] = posF.corridoio; mf.fillStyle = '#c4211c'; mf.font = `bold ${22 * k}px Arial, sans-serif`; mf.textAlign = 'center'; mf.fillText('▼ LIMINAL · sei qui (sotto il corridoio)', qx + 120 * k, qy + 150 * k);
    mf.fillStyle = '#3a3630'; mf.font = `italic ${22 * k}px Arial, sans-serif`; mf.textAlign = 'left'; mf.fillText('biglietto obbligatorio · un viaggio solo, senza ritorno · il mondo fuori non è sulla mappa', 34 * k, MHp - 40 * k);
    for (let i = 0; i < 4000 * k; i++) { mf.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'; mf.fillRect(r() * MWp, r() * MHp, 2, 2); }
    mapT.needsUpdate = true;
  }
  const mapT = toTex(mapC);
  const mappa = new THREE.Group(); mappa.position.set(PX1 - 0.05, 1.6, MZ); mappa.rotation.y = -Math.PI / 2; stazione.add(mappa);
  mappa.add(new THREE.Mesh(new THREE.BoxGeometry(MW + 0.14, MH + 0.14, 0.05), new THREE.MeshStandardMaterial({ color: 0x2a2a28, metalness: 0.7, roughness: 0.4 })));
  const carta = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({ map: mapT, roughness: 0.6 })); carta.position.z = 0.03; mappa.add(carta);
  { const l = new THREE.PointLight(0xfff0d8, 2.2, 3.4, 1.6); l.position.set(0, 1.1, 0.6); mappa.add(l); }
  disegnaMappa();
  const nMappa = { id: 'mappa', label: 'la mappa', view: view(at(PX1 - 2.2, 1.65, MZ), at(PX1, 1.5, MZ)) }; nodes.push(nMappa);
  FERMATE.forEach(([id, nome]) => {
    const [x, y] = posF[id];
    const hs = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hs.position.set((x / MWp - 0.5) * MW, (0.5 - y / MHp) * MH, 0.05); mappa.add(hs);
    interact.push({ mesh: hs, label: 'metro · ' + nome, view: null, action: () => scegli(id) });
  });
  interact.push({ mesh: carta, label: 'la mappa · tocca una fermata', view: nMappa.view, action: () => say('tocca una fermata: il treno arriva') });

  /* ---- il tabellone delle partenze (appeso, due facce) e gli orologi ---- */
  const tab = display(hi ? 768 : 512, hi ? 256 : 170);
  const tabG = new THREE.Group(); tabG.position.set(2.8, 2.6, -3); stazione.add(tabG);
  [0, Math.PI].forEach(ry => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.8), new THREE.MeshBasicMaterial({ map: tab.t, toneMapped: false })); m.rotation.y = ry; m.position.z = ry ? -0.06 : 0.06; tabG.add(m); });
  tabG.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.9, 0.1), plafM));
  [-1, 1].forEach(s => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 4), fili); f.position.set(s * 1.1, 1.0, 0); tabG.add(f); });
  const orologi = [];
  [[-12, 0], [18, 1]].forEach(([z, n]) => {
    const D = display(256, 96), m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.26), new THREE.MeshBasicMaterial({ map: D.t, toneMapped: false }));
    const grp = new THREE.Group(); grp.position.set(2.8, 2.75, z); stazione.add(grp);
    const m2 = m.clone(); m.position.z = 0.04; m2.rotation.y = Math.PI; m2.position.z = -0.04; grp.add(m, m2); grp.add(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 0.06), plafM));
    orologi.push({ D, scarto: n ? 7 * 3600 + 13 * 60 : -2 * 3600 - 41 * 60 });
  });

  /* ---- le panche e le sagome nere ---- */
  const nera = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 });
  const legnoM = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.7 }), ferroM = new THREE.MeshStandardMaterial({ color: 0x2a2c2a, metalness: 0.7, roughness: 0.5 });
  const sagome = [];
  const colliders = [];
  [[-14, 2], [16, 1], [24, 0], [-6, 1]].forEach(([z, n]) => {
    const b = new THREE.Group(); b.position.set(PX1 - 0.45, 0, z); b.rotation.y = -Math.PI / 2; stazione.add(b);
    const sed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.42), legnoM); sed.position.y = 0.46; b.add(sed);
    const sch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.04), legnoM); sch.position.set(0, 0.72, -0.2); sch.rotation.x = -0.12; b.add(sch);
    [-0.95, 0.95].forEach(x => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.38), ferroM); l.position.set(x, 0.23, 0); b.add(l); });
    for (let i = 0; i < n; i++) { const s = sagoma(nera, true); s.position.set(-0.6 + i * 0.9 + (Math.random() - 0.5) * 0.2, 0, 0.02); b.add(s); sagome.push(s); }
    colliders.push({ x: PX1 - 0.45, z, w: 0.6, d: 2.3 });
  });
  // le colonne d'acciaio, coi rivetti
  const colM = new THREE.MeshStandardMaterial({ color: 0x2e4a3a, metalness: 0.55, roughness: 0.55 });
  if (G3) G3.ferro.forEach(m => stazione.add(m));   // le colonne chiodate, la trave lunga, i costoloni, le lesene: Blender
  [-20, -8, 4, 16, 26].forEach(z => {
    colliders.push({ x: 4.3, z, w: 0.5, d: 0.5 });
    if (G3) return;
    const c = new THREE.Group(); c.position.set(4.3, 0, z); stazione.add(c);
    const an = new THREE.Mesh(new THREE.BoxGeometry(0.06, HM + 1.2, 0.3), colM); an.position.y = (HM + 1.2) / 2; c.add(an);
    [-0.14, 0.14].forEach(dz => { const al = new THREE.Mesh(new THREE.BoxGeometry(0.3, HM + 1.2, 0.03), colM); al.position.set(0, (HM + 1.2) / 2, dz); c.add(al); });
  });

  /* ---- il controllore: alto, il berretto, il fanale rosso ---- */
  const controllore = sagoma(nera, false, 1.12); controllore.position.set(1.6, 0, -9); stazione.add(controllore);
  { const ber = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.1, 16), nera); ber.position.y = 0.12; controllore.userData.testa.add(ber); const vis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 16, 1, false, -0.9, 1.8), nera); vis.position.set(0, 0.07, 0.04); controllore.userData.testa.add(vis); }
  const fanaleM = new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a0a, emissiveIntensity: 3 });
  { const fa = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), fanaleM); fa.position.set(0.28, 0.85, 0.1); controllore.add(fa); const fl = new THREE.PointLight(0xff2a1a, 1.2, 2.4, 1.8); fl.position.copy(fa.position); controllore.add(fl); }
  colliders.push({ x: 1.6, z: -9, w: 0.7, d: 0.7 });
  const FRASI_C = ['biglietto.', 'il treno non aspetta.', 'chi scende non risale.', 'scegli una fermata sulla mappa.', 'non guardare le sagome. non ti guardano neanche loro.', 'la linea gialla. dietro la linea gialla.'];
  let fraseC = 0;
  const parlaC = () => { const f = !st.biglietto ? 'biglietto. la macchinetta è vicino alle scale.' : !st.dest ? 'scegli una fermata sulla mappa. il treno arriva.' : FRASI_C[fraseC++ % FRASI_C.length]; say('il controllore: «' + f + '»'); };
  controllore.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'il controllore', view: null, action: parlaC }); });

  /* ---- la macchinetta dei biglietti ---- */
  const mac = new THREE.Group(); mac.position.set(PX1 - 0.4, 0, -21.5); mac.rotation.y = -Math.PI / 2; stazione.add(mac);
  const macD = display(256, 192);
  { const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.7, 0.5), new THREE.MeshStandardMaterial({ color: 0x8a1a14, metalness: 0.4, roughness: 0.5 })); corpo.position.y = 0.85; mac.add(corpo);
    const sch = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshBasicMaterial({ map: macD.t, toneMapped: false })); sch.position.set(0, 1.25, 0.26); mac.add(sch);
    const fes = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.02), nera); fes.position.set(0, 0.8, 0.26); mac.add(fes);
    [corpo, sch, fes].forEach(m => interact.push({ mesh: m, label: st.biglietto ? 'la macchinetta' : 'la macchinetta · fai il biglietto', view: null, action: () => biglietto() })); }
  colliders.push({ x: PX1 - 0.4, z: -21.5, w: 0.6, d: 0.9 });
  const scriviMac = () => puntini(macD, st.biglietto ? [{ t: 'BIGLIETTO', a: 'center' }, { t: 'PRESO', a: 'center', c: '#9dff3a' }] : [{ t: 'BIGLIETTI', a: 'center' }, { t: 'tocca', a: 'center' }, { t: '1 viaggio', a: 'center', c: '#ffcf6a' }]);
  scriviMac();
  const bigliettoM = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.14), new THREE.MeshBasicMaterial({ color: 0xf0e6c8 })); bigliettoM.position.set(0, 0.76, 0.27); bigliettoM.visible = false; mac.add(bigliettoM);
  function biglietto() {
    if (st.biglietto) { say('il biglietto ce l\'hai già. vale un viaggio solo'); return; }
    st.biglietto = true; scriviMac(); bigliettoM.visible = true; setTimeout(() => { bigliettoM.visible = false; }, 1800);
    suono.stampa();
    say('il biglietto esce caldo dalla fessura: «valido per un viaggio solo. senza ritorno»');
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) { }
  }

  /* ---- le scale: si torna su, al corridoio ---- */
  {
    const sc = new THREE.Group(); sc.position.set(PX1, 0, (VANO0 + VANO1) / 2); stazione.add(sc);
    const w = VANO1 - VANO0, gradM = new THREE.MeshStandardMaterial({ map: gT, roughness: 0.6 });
    const via = m => { if (pezzo(m.userData.nome)) m.position.set(-PX1, 0, -(VANO0 + VANO1) / 2); };   // le forme di Blender sono gia' al loro posto nella stazione
    if (pezzo('gradini')) via(Object.assign(forma('gradini', null, gradM, null, sc), { userData: { nome: 'gradini' } }));
    else for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, w), gradM); s.position.set(0.16 + i * 0.3, 0.085 + i * 0.17, 0); sc.add(s); }
    [-1, 1].forEach(sd => { const n = 'scala_muro_' + (sd > 0 ? 1 : 0); via(Object.assign(forma(n, () => new THREE.PlaneGeometry(4.6, 4.8), muroM(4.6, 4.8), m => { m.position.set(2.3, 2.4, sd * w / 2); m.rotation.y = sd > 0 ? Math.PI : 0; }, sc), { userData: { nome: n } })); });
    via(Object.assign(forma('scala_cielo', () => new THREE.PlaneGeometry(4.6, w), new THREE.MeshStandardMaterial({ map: cemT, roughness: 0.95, color: 0x6a645a }), cie => { cie.rotation.x = Math.PI / 2; cie.position.set(2.3, 4.8, 0); }, sc), { userData: { nome: 'scala_cielo' } }));
    const luceSu = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6), new THREE.MeshBasicMaterial({ color: 0xffe8c0, toneMapped: false })); luceSu.position.set(4.5, 3.9, 0); luceSu.rotation.y = -Math.PI / 2; sc.add(luceSu);
    const l = new THREE.PointLight(0xffd8a0, 4, 7, 1.5); l.position.set(3.4, 3.4, 0); sc.add(l);
    const cart = canvas(512, 128), cf = cart.getContext('2d'); cf.fillStyle = '#0e5a2a'; cf.fillRect(0, 0, 512, 128); cf.fillStyle = '#f0f0e8'; cf.font = 'bold 44px Arial, sans-serif'; cf.textBaseline = 'middle'; cf.fillText('↑ USCITA', 24, 46); cf.font = '28px Arial, sans-serif'; cf.fillText('il corridoio · le porte', 24, 98);
    const ins = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: toTex(cart), toneMapped: false })); ins.position.set(-0.04, VANOH + 0.3, 0); ins.rotation.y = -Math.PI / 2; sc.add(ins);
    const su = () => { say('sali le scale…'); ctx.vaiCorridoio ? ctx.vaiCorridoio() : ctx.entra && ctx.entra('kaoss'); };
    sc.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'le scale · torna in piazza', view: null, action: su }); });
  }

  /* ================================================================ IL BINARIO ==== */
  const ghT = ghiaia(5870, S / 2); ghT.wrapS = ghT.wrapT = THREE.RepeatWrapping; ghT.repeat.set(1, 280 / 3);
  const ballast = new THREE.Mesh(new THREE.PlaneGeometry(-XW, 280), new THREE.MeshStandardMaterial({ map: ghT, roughness: 1 })); ballast.rotation.x = -Math.PI / 2; ballast.position.set(TX, FONDO + 0.01, 0); g.add(ballast);
  const NTR = 470, trav = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0x3a2e24, roughness: 0.9 }), NTR);
  { const o = new THREE.Object3D(); for (let i = 0; i < NTR; i++) { o.position.set(TX, FONDO + 0.08, -141 + i * 0.6); o.rotation.y = (Math.random() - 0.5) * 0.03; o.updateMatrix(); trav.setMatrixAt(i, o.matrix); } }
  binario.add(trav);
  const rotaiaM = new THREE.MeshStandardMaterial({ color: 0x6a6460, metalness: 0.85, roughness: 0.32 });
  [-0.72, 0.72].forEach(dx => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 280), rotaiaM); r.position.set(TX + dx, FONDO + 0.215, 0); g.add(r); });
  { const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 280), new THREE.MeshStandardMaterial({ color: 0x8a7a40, metalness: 0.4, roughness: 0.6 })); t3.position.set(XW + 0.5, FONDO + 0.3, 0); g.add(t3); }

  /* ================================================================ LA GALLERIA ==== */
  // pezzi da 10 m, instanced: i due muri, l'arco, una lampada, un costolone, i cavi
  const galT = cemento(5880, S / 2, '#3a3632'); galT.wrapS = galT.wrapT = THREE.RepeatWrapping; galT.repeat.set(2, 1);
  const galM = new THREE.MeshStandardMaterial({ map: galT, roughness: 0.95, color: 0x8a8278 });
  const galArcoM = new THREE.MeshStandardMaterial({ map: galT, roughness: 0.95, color: 0x6a645c, side: THREE.BackSide });
  const hMuro = YG - FONDO;
  const geoMuro = new THREE.PlaneGeometry(SEG, hMuro);
  const geoArco = new THREE.CylinderGeometry(RG, RG, SEG, 18, 1, true, Math.PI / 2, Math.PI); geoArco.rotateX(Math.PI / 2);
  const geoLamp = new THREE.BoxGeometry(0.12, 0.2, 0.3);
  const geoCost = new THREE.TorusGeometry(RG - 0.04, 0.07, 5, 18, Math.PI);
  const geoCavo = new THREE.CylinderGeometry(0.025, 0.025, SEG, 5); geoCavo.rotateX(Math.PI / 2);
  const lampM = new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffa040, emissiveIntensity: 3 });
  const costM = new THREE.MeshStandardMaterial({ color: 0x2a2624, metalness: 0.5, roughness: 0.6 });
  const IM = {
    muroL: new THREE.InstancedMesh(geoMuro, galM, NSEG), muroR: new THREE.InstancedMesh(geoMuro, galM, NSEG), arco: new THREE.InstancedMesh(geoArco, galArcoM, NSEG),
    lamp: new THREE.InstancedMesh(geoLamp, lampM, NSEG), cost: new THREE.InstancedMesh(geoCost, costM, NSEG), cavo: new THREE.InstancedMesh(geoCavo, costM, NSEG * 2)
  };
  Object.values(IM).forEach(m => { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); });
  const O = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const galleriaQui = p => (p >= PZ || p + SEG <= -PZ) && !(p + SEG > APERTO0 && p < APERTO1);
  function posaGalleria(s) {
    const n0 = Math.floor((s + REL0) / SEG);
    for (let k = 0; k < NSEG; k++) {
      const p = (n0 + k) * SEG, zc = p - s + SEG / 2, vis = galleriaQui(p);
      const metti = (im, i, x, y, z, ry, rz) => { if (!vis) { im.setMatrixAt(i, ZERO); return; } O.position.set(x, y, z); O.rotation.set(0, ry || 0, rz || 0); O.scale.set(1, 1, 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); };
      metti(IM.muroL, k, XW, FONDO + hMuro / 2, zc, Math.PI / 2);
      metti(IM.muroR, k, 0, FONDO + hMuro / 2, zc, -Math.PI / 2);
      metti(IM.arco, k, TX, YG, zc);
      metti(IM.lamp, k, XW + 0.08, 1.1, zc);
      metti(IM.cost, k, TX, YG, zc - SEG / 2 + 0.1);
      metti(IM.cavo, k * 2, XW + 0.06, 0.55, zc); metti(IM.cavo, k * 2 + 1, XW + 0.06, 0.7, zc);
    }
    Object.values(IM).forEach(m => { m.instanceMatrix.needsUpdate = true; });
  }
  posaGalleria(0);

  /* ================================================================ IL TRENO ==== */
  const treno = new THREE.Group(); treno.position.set(TX, 0, -120); g.add(treno);
  const carrozze = [];
  const vetroM = new THREE.MeshStandardMaterial({ color: 0x9ab0b8, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.6, depthWrite: false });
  const lucePorte = [];   // la luce che esce dalle porte sulla banchina
  const macchiaT = (() => { const c = canvas(128, 128), f = c.getContext('2d'), gr = f.createRadialGradient(64, 40, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,200,120,1)'); gr.addColorStop(0.5, 'rgba(255,170,90,.45)'); gr.addColorStop(1, 'rgba(255,150,80,0)'); f.fillStyle = gr; f.fillRect(0, 0, 128, 128); return toTex(c); })();
  const portaM = new THREE.MeshStandardMaterial({ color: 0x9a978e, metalness: 0.5, roughness: 0.45 });
  const geoFinA = new THREE.PlaneGeometry(0.4, 0.8), finM = new THREE.MeshStandardMaterial({ color: 0x1a2226, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.4, depthWrite: false });   // il vetro delle ante: ci si vede fuori
  const interni = new THREE.MeshStandardMaterial({ color: 0xffefc8, emissive: 0xffe0a0, emissiveIntensity: 1.6 });
  const pavT = pavimentoTreno(5960, hi ? 512 : 256); pavT.repeat.set(2.72 / 0.9, LC / 0.9);
  const pavC = new THREE.MeshStandardMaterial({ map: pavT, roughness: 0.85 });
  const moqT = moquette(5965, hi ? 256 : 128); moqT.repeat.set(1.2, 1.2);
  const pancaM = new THREE.MeshStandardMaterial({ map: moqT, roughness: 0.95 });
  const zoccoloM = new THREE.MeshStandardMaterial({ color: 0x3a3a36, metalness: 0.6, roughness: 0.45 });
  const gialloM = new THREE.MeshStandardMaterial({ color: 0xc99a14, roughness: 0.6 });
  const geoCusc = new RoundedBoxGeometry(0.44, 0.1, 0.46, 2, 0.035), geoSchien = new RoundedBoxGeometry(0.07, 0.52, 0.44, 2, 0.03);
  // il display sopra le porte, dentro: la prossima fermata, a puntini (uno solo, per tutte le porte)
  const ledD = display(512, 64); let ledX = 0;
  const ledM = new THREE.MeshBasicMaterial({ map: ledD.t, toneMapped: false });
  const soleT = (() => { const c = canvas(128, 64), f = c.getContext('2d'); f.filter = 'blur(6px)'; f.fillStyle = '#fff'; f.beginPath(); f.roundRect(14, 12, 100, 40, 10); f.fill(); return toTex(c); })();   // la finestra di luce, coi bordi morbidi
  const macchieSole = [];   // la luce dell'occhio-sole che entra dai finestrini di sinistra e cade sui sedili di destra
  const paloM = new THREE.MeshStandardMaterial({ color: 0xc8c4b8, metalness: 0.9, roughness: 0.25 });
  const tettoM = new THREE.MeshStandardMaterial({ color: 0x8a877e, metalness: 0.4, roughness: 0.6 });
  const plafTrenoM = new THREE.MeshStandardMaterial({ color: 0x8e887a, metalness: 0.3, roughness: 0.6 });
  const maniglie = [];
  let ante = [];
  const sedute = [];
  for (let ci = -1; ci <= 1; ci++) {
    const cz = ci * PASSO_C, car = new THREE.Group(); car.position.z = cz; treno.add(car);
    const fi = fiancata(5900 + ci * 31 + 31, ppm), riv = rivestimento(5950 + ci, hi ? 56 : 32);
    const fianM = new THREE.MeshStandardMaterial({ map: fi.map, alphaMap: fi.alpha, alphaTest: 0.5, emissive: 0xffd890, emissiveMap: fi.luce, emissiveIntensity: 0, metalness: 0.45, roughness: 0.5 });
    const rivM = new THREE.MeshStandardMaterial({ map: riv, alphaMap: fi.alpha, alphaTest: 0.5, roughness: 0.75 });
    const geoF = new THREE.PlaneGeometry(LC, 3.75);
    [1, -1].forEach(sd => {
      const est = new THREE.Mesh(geoF, fianM); est.position.set(sd * 1.4, 0.75 + 0.375 - 0.75, 0); est.position.y = 3.75 / 2 - 0.75; est.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; car.add(est);
      const den = new THREE.Mesh(geoF, rivM); den.position.set(sd * 1.33, 3.75 / 2 - 0.75, 0); den.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; car.add(den);
      const ve = new THREE.Mesh(new THREE.PlaneGeometry(LC - 0.2, 1.0), vetroM); ve.position.set(sd * 1.38, 1.47, 0); ve.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; ve.raycast = () => { }; car.add(ve);
      PORTE_Z.forEach(pz => {
        [-1, 1].forEach(k => {
          const an = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.04, 0.66), portaM); an.position.set(sd * 1.365, 1.04, pz + k * 0.33); car.add(an);
          [1, -1].forEach(lato => { const fin = new THREE.Mesh(geoFinA, finM); fin.position.set(sd * lato * 0.017, 0.35, 0); fin.rotation.y = sd * lato > 0 ? Math.PI / 2 : -Math.PI / 2; an.add(fin); });   // il vetro dell'anta, fuori e dentro
          ante.push({ an, z0: pz + k * 0.33, k, sd, car: ci });
        });
        if (sd > 0) {   // la luce calda che esce sulla banchina
          const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshBasicMaterial({ map: macchiaT, color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); lp.rotation.x = -Math.PI / 2; lp.position.set(1.4 + 0.85, 0.01, pz); lp.raycast = () => { }; car.add(lp); lucePorte.push(lp);
        }
      });
    });
    // il pavimento, il soffitto coi neon, il tetto curvo, il sotto (carrelli e ruote)
    const pav = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.06, LC), pavC); pav.position.y = 0.02; car.add(pav);
    const cie = new THREE.Mesh(new THREE.PlaneGeometry(2.66, LC), new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: 0.7 })); cie.rotation.x = Math.PI / 2; cie.position.y = 2.62; car.add(cie);
    const strisce = [-0.6, 0.6].map(x => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, LC - 1), interni); s.position.set(x, 2.6, 0); car.add(s); return s; });
    const tetto = new THREE.Mesh(new THREE.CylinderGeometry(2.975, 2.975, LC, 14, 1, true, Math.PI - 0.49, 0.98), tettoM); tetto.rotation.x = Math.PI / 2; tetto.position.y = 0.375; car.add(tetto);
    const sotto = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, LC - 0.6), new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: 0.8 })); sotto.position.y = -0.6; car.add(sotto);
    [-4.6, 4.6].forEach(bz => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 2.4), ferroM); b.position.set(0, -0.62, bz); car.add(b); [-0.8, 0.8].forEach(wz => [-0.72, 0.72].forEach(wx => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), ferroM); r.rotation.z = Math.PI / 2; r.position.set(wx, -0.46, bz + wz); car.add(r); })); });
    // dentro: i sedili lungo i fianchi (uno per persona, imbottiti, la moquette), lo zoccolo d'acciaio, i braccioli
    const nPosti = [], cusc = [], schi = [];
    [-1, 1].forEach(sd => [[-5.9, -4.2], [-2.6, 2.6], [4.2, 5.9]].forEach(([z0, z1]) => {
      const n = Math.round((z1 - z0) / 0.47), w = (z1 - z0) / n;
      for (let i = 0; i < n; i++) { const z = z0 + w * (i + 0.5); cusc.push([sd * 1.04, 0.47, z, sd]); schi.push([sd * 1.27, 0.78, z, sd]); }
      const zo = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, z1 - z0), zoccoloM); zo.position.set(sd * 1.08, 0.21, (z0 + z1) / 2); car.add(zo);
      [z0, z1].forEach(zb => { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), paloM); br.rotation.x = Math.PI / 2; br.rotation.z = Math.PI / 2; br.position.set(sd * 1.02, 0.72, zb); car.add(br); const gb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), paloM); gb.position.set(sd * 0.8, 0.6, zb); car.add(gb); });
      if (ci === 0 && sd > 0 && z0 < 0 && z1 > 0) sedute.push({ x: sd * 1.05, z: 0 });
      nPosti.push(n);
    }));
    { const O2 = new THREE.Object3D(), ic = new THREE.InstancedMesh(geoCusc, pancaM, cusc.length), is = new THREE.InstancedMesh(geoSchien, pancaM, schi.length);
      cusc.forEach(([x, y, z, sd], i) => { O2.position.set(x, y, z); O2.rotation.set(0, 0, sd * 0.04); O2.updateMatrix(); ic.setMatrixAt(i, O2.matrix); });
      schi.forEach(([x, y, z, sd], i) => { O2.position.set(x, y, z); O2.rotation.set(0, 0, -sd * 0.12); O2.updateMatrix(); is.setMatrixAt(i, O2.matrix); });
      car.add(ic, is); }
    // il pavimento davanti alle porte: la striscia gialla. Sopra le porte, dentro, il display della prossima fermata
    PORTE_Z.forEach(pz => [-1, 1].forEach(sd => {
      const gs = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1.32), gialloM); gs.rotation.x = -Math.PI / 2; gs.position.set(sd * 1.24, 0.052, pz); car.add(gs);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.12), ledM); led.position.set(sd * 1.315, 2.2, pz); led.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; car.add(led);
      const cas = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 1.0), plafTrenoM); cas.position.set(sd * 1.335, 2.2, pz); car.add(cas);
    }));
    // il soffitto: la griglia dell'aria in mezzo, le canalette delle luci
    { const gr = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.025, LC - 1.2), new THREE.MeshStandardMaterial({ color: 0x5a5850, metalness: 0.6, roughness: 0.5 })); gr.position.set(0, 2.605, 0); car.add(gr); }
    [-0.6, 0.6].forEach(x => { const cn = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, LC - 0.8), plafTrenoM); cn.position.set(x, 2.615, 0); car.add(cn); });
    // la luce dell'occhio: dai finestrini di sinistra cade obliqua sui sedili e sul fianco di destra
    if (ci === 0) [[-6.1, -4.3], [-2.5, -0.9], [-0.7, 0.7], [0.9, 2.5], [4.3, 6.1]].forEach(([z0, z1]) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, 0.9), new THREE.MeshBasicMaterial({ map: soleT, color: 0xffb860, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.position.set(1.3, 1.0, (z0 + z1) / 2 - 0.5); m.rotation.y = -Math.PI / 2; m.raycast = () => { }; m.scale.set(1.1, 1, 1); car.add(m);
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, (z1 - z0) * 0.9), m.material.clone()); p2.rotation.x = -Math.PI / 2; p2.position.set(0.35, 0.056, (z0 + z1) / 2 - 0.6); p2.raycast = () => { }; car.add(p2);
      macchieSole.push({ m, p2, z: (z0 + z1) / 2 - 0.5 });
    });
    [-4.2, -2.6, 2.6, 4.2].forEach(pz => [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.6, 8), paloM); p.position.set(sd * 0.75, 1.32, pz); car.add(p); }));
    [-0.55, 0.55].forEach(x => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, LC - 1, 8), paloM); bar.rotation.x = Math.PI / 2; bar.position.set(x, 2.2, 0); car.add(bar);
      for (let z = -5.4; z <= 5.4; z += 0.9) { const pv = new THREE.Group(); pv.position.set(x, 2.2, z); car.add(pv); const cin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.012), nera); cin.position.y = -0.12; pv.add(cin); const an = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), paloM); an.position.y = -0.29; pv.add(an); maniglie.push({ pv, f: z * 1.3 + x }); }
    });
    // le sagome: sedute, e una in piedi in fondo appesa alla maniglia
    const pos = ci === 0 ? [[-1, -5.0], [-1, -1.2], [1, 1.8], [-1, 4.8], [1, -5.2]] : [[-1, -1.5], [1, 2.2], [-1, 5.1]];
    pos.forEach(([sd, z]) => { const s = sagoma(nera, true); s.position.set(sd * 1.0, 0.05, z); s.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2; car.add(s); sagome.push(s); });
    if (ci === 0) { const s = sagoma(nera, false); s.position.set(-0.3, 0.05, -5.6); s.rotation.y = 0.4; car.add(s); sagome.push(s); }
    // le teste e le code
    [LC / 2, -LC / 2].forEach(ez => {
      const testa = ci === 1 && ez > 0, coda = ci === -1 && ez < 0;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.75), testa ? new THREE.MeshStandardMaterial({ map: muso(ppm), metalness: 0.4, roughness: 0.5 }) : new THREE.MeshStandardMaterial({ color: 0x8a877e, metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide }));
      m.position.set(0, 3.75 / 2 - 0.75, ez); m.rotation.y = ez > 0 ? 0 : Math.PI; car.add(m);
      if (!testa && !coda) { const sf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 0.6), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 1 })); sf.position.set(0, 1.1, ez + Math.sign(ez) * 0.3); car.add(sf); }   // il soffietto fra due carrozze
      // la faccia di dentro: la porta (d'intercomunicazione, o della cabina), l'estintore, il freno d'emergenza
      const ti = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 2.62), new THREE.MeshStandardMaterial({ map: testataInterna(6000 + ci * 7 + (ez > 0 ? 1 : 0), hi ? 200 : 110, testa || coda), roughness: 0.7 }));
      ti.position.set(0, 1.31, ez - Math.sign(ez) * 0.03); ti.rotation.y = ez > 0 ? Math.PI : 0; car.add(ti);
    });
    carrozze.push({ car, fianM, strisce });
  }
  // il faro, i fanali, la scritta della destinazione
  const faroM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 4 });
  const fanaliM = new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff1a0a, emissiveIntensity: 3 });
  [-0.85, 0.85].forEach(x => { const f = new THREE.Mesh(new THREE.CircleGeometry(0.13, 16), faroM); f.position.set(x, 0.35, PASSO_C + LC / 2 + 0.02); treno.add(f); const c2 = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), fanaliM); c2.position.set(x, 0.35, -PASSO_C - LC / 2 - 0.02); c2.rotation.y = Math.PI; treno.add(c2); });
  const faro = new THREE.SpotLight(0xfff0d0, 0, 60, 0.42, 0.6, 1.2); faro.position.set(0, 0.6, PASSO_C + LC / 2 + 0.2); faro.userData.prio = 2; treno.add(faro); faro.target.position.set(0, -0.5, PASSO_C + 40); treno.add(faro.target);
  const destD = display(512, 64);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.2), new THREE.MeshBasicMaterial({ map: destD.t, toneMapped: false })); m.position.set(0, 2.55, PASSO_C + LC / 2 + 0.03); treno.add(m); }
  const scriviDest = () => puntini(destD, [{ t: st.dest ? 'per ' + nomeF(st.dest) : 'LIMINAL', a: 'center' }]);
  scriviDest();
  { const amb = new THREE.HemisphereLight(0x8a8070, 0x141008, 0.25); amb.userData.prio = 3; treno.add(amb); }
  const luceC = new THREE.PointLight(0xffe2b0, 0, 12, 1.4); luceC.position.set(0, 2.3, 0); luceC.userData.prio = 3; treno.add(luceC);   // prio: sul telefono non la spegne il limite delle luci (nasce spenta)
  // le scintille dei freni
  const NSC = 60, scG = new THREE.BufferGeometry(), scP = new Float32Array(NSC * 3), scV = new Float32Array(NSC * 3), scT = new Float32Array(NSC);
  scG.setAttribute('position', new THREE.BufferAttribute(scP, 3));
  const scintille = new THREE.Points(scG, new THREE.PointsMaterial({ color: 0xffb040, size: 0.05, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); scintille.frustumCulled = false; treno.add(scintille);
  for (let i = 0; i < NSC; i++) scP[i * 3 + 1] = -99;
  const sputa = (n) => { for (let i = 0; i < NSC && n > 0; i++) if (scT[i] <= 0) { n--; const bz = [-4.6, 4.6][i % 2] + PASSO_C * (((i / 2) | 0) % 3 - 1); scP[i * 3] = (i % 4 < 2 ? -0.72 : 0.72); scP[i * 3 + 1] = -0.88; scP[i * 3 + 2] = bz + (Math.random() - 0.5) * 1.6; scV[i * 3] = (Math.random() - 0.5) * 2; scV[i * 3 + 1] = 1 + Math.random() * 2; scV[i * 3 + 2] = -2 - Math.random() * 4; scT[i] = 0.3 + Math.random() * 0.4; } };
  // salire: le porte (toccate) sul lato della banchina
  ante.filter(a => a.sd > 0).forEach(a => interact.push({ mesh: a.an, label: 'il treno · sali', view: null, action: () => sali() }));

  /* ================================================================ IL PAESAGGIO ==== */
  // si vede solo dal treno, quando la galleria si apre. Le terre: il cielo ocra e verde da tubo catodico con
  // le nuvole che passano, i monti a strati (piu' lontani, piu' sbiaditi), la terra secca. Vicino passano i pali
  // del telegrafo coi fili, la recinzione; piu' in la' alberi morti, case sventrate (una con la luce accesa),
  // tralicci, cartelloni coi quadri del sito, e ogni tanto una sagoma nera in piedi nel campo che guarda il treno.
  // A sinistra l'occhio al posto del sole; a destra, sull'orizzonte, il carro armato e la lumaca.
  const paesaggio = new THREE.Group(); paesaggio.visible = false; g.add(paesaggio);
  const cieloLuce = new THREE.HemisphereLight(0xe8c080, 0x3a2a14, 1.1); paesaggio.add(cieloLuce);   // la luce ocra del cielo, dai finestrini
  const OCCHIO_DIR = new THREE.Vector3(-290, 78, 60).normalize();
  const soleLuce = new THREE.DirectionalLight(0xffc070, 1.6); soleLuce.position.copy(OCCHIO_DIR).multiplyScalar(50); paesaggio.add(soleLuce); paesaggio.add(soleLuce.target);
  // il cielo: una sfera, il colore lo fa uno shader (gradiente, il bagliore dell'occhio, le nuvole, le righe del tubo)
  const cieloM = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { t: { value: 0 }, va: { value: 0 }, sole: { value: OCCHIO_DIR.clone() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t; uniform float va; uniform vec3 sole; varying vec3 vD;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * nz(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vD); float y = d.y;
        vec3 zen = vec3(0.07, 0.11, 0.07), mid = vec3(0.32, 0.38, 0.17), oriz = vec3(0.80, 0.60, 0.26), sotto = vec3(0.30, 0.22, 0.11);
        vec3 c = y > 0.0 ? mix(mix(oriz, mid, smoothstep(0.0, 0.16, y)), zen, smoothstep(0.14, 0.7, y)) : mix(oriz * 0.8, sotto, smoothstep(0.0, 0.05, -y));
        float s = max(dot(d, normalize(sole)), 0.0);
        c += vec3(1.0, 0.72, 0.36) * (pow(s, 6.0) * 0.45 + pow(s, 40.0) * 0.6);   // il bagliore intorno all'occhio
        if (y > 0.005) {   // le nuvole: strisce basse e sporche che passano piano
          vec2 q = d.xz / (y + 0.12); q.y += va * 0.004 + t * 0.01; q.x += t * 0.004;
          float n = fbm(q * vec2(0.9, 0.35)); float k = smoothstep(0.5, 0.78, n) * smoothstep(0.0, 0.08, y) * (1.0 - smoothstep(0.35, 0.8, y));
          vec3 nc = mix(vec3(0.16, 0.13, 0.07), vec3(0.95, 0.66, 0.32), pow(s, 3.0) * 0.8 + 0.12);
          c = mix(c, nc, k * 0.75);
        }
        c *= 0.9 + 0.1 * step(1.0, mod(gl_FragCoord.y, 3.0));   // le righe del tubo catodico
        gl_FragColor = vec4(c, 1.0);
      }`
  });
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 16), cieloM); cielo.position.set(TX, 1.6, 0); cielo.renderOrder = -10; cielo.frustumCulled = false; paesaggio.add(cielo);
  // l'occhio al posto del sole: grande, col suo alone; ogni tanto sbatte la palpebra, e segue il treno
  const occhioD = display(512, 256);
  const aloneT = (() => { const c = canvas(256, 256), f = c.getContext('2d'), gr = f.createRadialGradient(128, 128, 8, 128, 128, 128); gr.addColorStop(0, 'rgba(255,220,150,.9)'); gr.addColorStop(0.25, 'rgba(255,180,90,.35)'); gr.addColorStop(1, 'rgba(255,160,70,0)'); f.fillStyle = gr; f.fillRect(0, 0, 256, 256); return toTex(c); })();
  const occhioG = new THREE.Group(); occhioG.position.copy(OCCHIO_DIR).multiplyScalar(300); occhioG.position.x += TX; occhioG.lookAt(TX, 1.6, 0); paesaggio.add(occhioG);
  { const al = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshBasicMaterial({ map: aloneT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })); al.renderOrder = -9; occhioG.add(al); }
  const occhioSole = new THREE.Mesh(new THREE.PlaneGeometry(88, 44), new THREE.MeshBasicMaterial({ map: occhioD.t, transparent: true, fog: false, toneMapped: false, depthWrite: false }));
  occhioSole.renderOrder = -8; occhioSole.position.z = 1; occhioG.add(occhioSole);
  const disegnaOcchio = (ap, guarda) => {
    const { f } = occhioD, W = 512, H = 256; f.clearRect(0, 0, W, H);
    const px = W / 2 + (guarda || 0) * 60;
    f.save(); f.beginPath(); f.ellipse(W / 2, H / 2, 200, 92 * ap + 1, 0, 0, 7); f.clip();
    const sb = f.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 200); sb.addColorStop(0, '#fff4dc'); sb.addColorStop(1, '#d8b888'); f.fillStyle = sb; f.fillRect(0, 0, W, H);
    f.strokeStyle = 'rgba(170,40,30,.45)'; f.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = i * 0.7; f.beginPath(); f.moveTo(W / 2 + Math.cos(a) * 200, H / 2 + Math.sin(a) * 80); f.quadraticCurveTo(W / 2 + Math.cos(a + 0.3) * 120, H / 2 + Math.sin(a) * 40, px + Math.cos(a) * 70, H / 2 + Math.sin(a) * 30); f.stroke(); }
    const ir = f.createRadialGradient(px, H / 2, 10, px, H / 2, 74); ir.addColorStop(0, '#3a1a06'); ir.addColorStop(0.35, '#c47a1a'); ir.addColorStop(0.8, '#e8a030'); ir.addColorStop(1, '#5a2a08'); f.fillStyle = ir; f.beginPath(); f.arc(px, H / 2, 74, 0, 7); f.fill();
    f.fillStyle = '#080402'; f.beginPath(); f.arc(px, H / 2, 28, 0, 7); f.fill();
    f.fillStyle = 'rgba(255,255,255,.8)'; f.beginPath(); f.arc(px - 22, H / 2 - 24, 9, 0, 7); f.fill();
    f.restore(); f.strokeStyle = '#2a1a0a'; f.lineWidth = 8; f.beginPath(); f.ellipse(W / 2, H / 2, 200, 92 * ap + 1, 0, 0, 7); f.stroke();
    f.strokeStyle = '#1a0e06'; f.lineWidth = 3; for (let i = -6; i <= 6; i++) { const x = W / 2 + i * 28, y = H / 2 - Math.sqrt(Math.max(0, 1 - (i * 28 / 200) ** 2)) * (92 * ap + 1); f.beginPath(); f.moveTo(x, y); f.lineTo(x + i * 3, y - 18 * ap - 4); f.stroke(); }   // le ciglia
    occhioD.t.needsUpdate = true;
  };
  disegnaOcchio(1, 0);
  // i monti: nastri a strati, a destra e a sinistra; ognuno scorre alla sua velocita' (piu' lontano, piu' piano)
  const monti = [];
  [[290, '#8a7444', '#b89458', 'rgba(230,190,120,.5)', 0.56, 0.3, 0.62, 0.30],
   [210, '#5e5230', '#9a7e4a', 'rgba(220,170,100,.45)', 0.58, 0.38, 0.7, 0.22],
   [140, '#3a3420', '#7a6438', 'rgba(210,150,80,.4)', 0.6, 0.5, 0.82, 0.16],
   [80, '#1e1a10', '#4a3c22', 'rgba(200,130,60,.35)', 0.62, 0.55, 0.9, 0.11]].forEach(([R, alto, basso, cima, ruvido, y0, y1, hk], li) => {
    [-1, 1].forEach(lato => {
      const t = crinale(6010 + li * 11 + (lato > 0 ? 5 : 0), hi ? 2048 : 1024, 256, alto, basso, cima, ruvido, y0, y1); t.wrapS = THREE.RepeatWrapping;
      const Lp = R * 5, rep = Math.max(2, Math.round(Lp / (R * 1.6))); t.repeat.set(rep, 1);
      const alt = R * hk, m = new THREE.Mesh(new THREE.PlaneGeometry(Lp, alt), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false }));
      m.position.set(TX + lato * R, FONDO - 2 + alt / 2, 0); m.rotation.y = lato < 0 ? Math.PI / 2 : -Math.PI / 2; m.renderOrder = -7 + li * 0.5; m.frustumCulled = false;
      paesaggio.add(m); monti.push({ t, passo: rep / Lp, lato });
    });
  });
  // il suolo: la terra secca, larga fino ai monti
  const cenereT = campagna(5995, hi ? 512 : 256); cenereT.repeat.set(900 / 14, 900 / 14);
  const suolo = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshBasicMaterial({ map: cenereT, color: 0xd8b888 })); suolo.rotation.x = -Math.PI / 2; suolo.position.set(TX, FONDO - 0.04, 0); paesaggio.add(suolo);
  // le cose che passano: tutte in un gruppo che scorre (cose[i].z e' la loro posizione lungo il binario)
  const scorre = new THREE.Group(); paesaggio.add(scorre);
  const legnoP = new THREE.MeshLambertMaterial({ color: 0x3a2c1e }), scuroP = new THREE.MeshLambertMaterial({ color: 0x1c1612 }), muroP = new THREE.MeshLambertMaterial({ color: 0x6a5a44 });
  const ferroP = new THREE.MeshLambertMaterial({ color: 0x2a2826 }), rocciaP = new THREE.MeshLambertMaterial({ color: 0x4a4030, flatShading: true }), filoP = new THREE.LineBasicMaterial({ color: 0x0e0c0a });
  const lumeP = new THREE.MeshBasicMaterial({ color: 0xffb050, toneMapped: false });
  // i pali del telegrafo, a sinistra, ogni 25 m: ognuno porta i suoi fili fino al prossimo (cosi' scorrono insieme)
  const PALO = 25, NPALI = 16, pali = new THREE.Group(); scorre.add(pali);
  for (let i = 0; i < NPALI; i++) {
    const pg = new THREE.Group(); pg.position.set(TX - 8.5, FONDO, -200 + i * PALO); pali.add(pg);
    const fu = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.4, 6), legnoP); fu.position.y = 2.7; fu.rotation.z = (i % 3 - 1) * 0.03; pg.add(fu);
    [4.9, 4.4].forEach((y, k) => { const tr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.4 - k * 0.3), legnoP); tr.position.y = y; pg.add(tr); });
    [[4.98, -0.6], [4.98, 0], [4.98, 0.6], [4.48, -0.45], [4.48, 0.45]].forEach(([y, x]) => {
      const iso = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.1, 5), scuroP); iso.position.set(0, y + 0.08, x); pg.add(iso);
      const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10; pts.push(new THREE.Vector3(x * 0.05, y + 0.12 - Math.sin(u * Math.PI) * 0.55, x + u * PALO)); }
      const fl = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), filoP); fl.frustumCulled = false; pg.add(fl);
    });
  }
  // la recinzione a destra: paletti ogni 3,2 m e due fili spinati (che non cambiano: non serve farli scorrere)
  const RECP = 3.2, NREC = 125, rec = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.25, 0.07), legnoP, NREC); rec.frustumCulled = false;
  { const o = new THREE.Object3D(); for (let i = 0; i < NREC; i++) { o.position.set(TX + 6.2, FONDO + 0.6, -200 + i * RECP); o.rotation.set((i * 7 % 5 - 2) * 0.03, 0, (i * 3 % 5 - 2) * 0.04); o.updateMatrix(); rec.setMatrixAt(i, o.matrix); } }
  const recinto = new THREE.Group(); recinto.add(rec); scorre.add(recinto);
  [0.75, 1.1].forEach(y => { const fl = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(TX + 6.2, FONDO + y, -200), new THREE.Vector3(TX + 6.2, FONDO + y, 200)]), filoP); paesaggio.add(fl); });
  // le cose sparse: si fanno una volta, poi girano (quando una esce dietro, rientra davanti, un po' altrove)
  const cose = [], rc = rng(6100), CAMPO = 460;
  const albero = () => {
    const a = new THREE.Group(), h = 4 + rc() * 5;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.28, h, 6), scuroP); tr.position.y = h / 2; tr.rotation.z = (rc() - 0.5) * 0.15; a.add(tr);
    const ramo = (par, y, len, rot, liv) => { const r = new THREE.Group(); r.position.y = y; r.rotation.set(rot[0], rot[1], rot[2]); par.add(r); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02 + 0.04 / liv, 0.05 + 0.06 / liv, len, 5), scuroP); m.position.y = len / 2; r.add(m); if (liv < 3) for (let k = 0; k < 2; k++) ramo(r, len * (0.6 + rc() * 0.35), len * 0.6, [(rc() - 0.5) * 1.4, rc() * 6, (rc() - 0.5) * 1.4], liv + 1); };
    for (let k = 0; k < 4; k++) ramo(tr, h * (0.1 + rc() * 0.35), h * (0.3 + rc() * 0.2), [(rc() - 0.5) * 1.6, rc() * 6, (rc() - 0.5) * 1.6], 1);
    return { o: a, d0: 9, d1: 110 };
  };
  const casa = () => {
    const c = new THREE.Group(), w = 5 + rc() * 4, d = 4 + rc() * 3, h = 3 + rc() * 3;
    [[w, h, 0.25, 0, -d / 2], [w, h * (0.5 + rc() * 0.5), 0.25, 0, d / 2], [0.25, h, d, -w / 2, 0], [0.25, h * (0.4 + rc() * 0.4), d, w / 2, 0]].forEach(([a, b, e, x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, e), muroP); m.position.set(x, b / 2, z); c.add(m); });
    const tetto = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.2, d * 1.1), scuroP); tetto.position.set(-w * 0.2, h, 0); tetto.rotation.z = 0.25; c.add(tetto);
    const acceso = rc() < 0.35;
    [-1, 1].forEach(k => { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1), acceso && k > 0 ? lumeP : scuroP); f.position.set(k * w * 0.22, h * 0.55, -d / 2 - 0.14); f.rotation.y = Math.PI; c.add(f); const f2 = f.clone(); f2.position.z = d / 2 + 0.14; f2.rotation.y = 0; f2.position.y = Math.min(f.position.y, h * 0.3); c.add(f2); });
    return { o: c, d0: 22, d1: 150 };
  };
  const traliccio = () => {
    const t = new THREE.Group(), h = 22 + rc() * 8;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, 0.25), ferroP); m.position.set(x * 1.2, h / 2, z * 1.2); m.rotation.set(-z * 0.06, 0, x * 0.06); t.add(m); });
    [0.3, 0.55, 0.8].forEach(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(k > 0.7 ? 9 : 5, 0.25, 0.25), ferroP); m.position.y = h * k; t.add(m); });
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, h / 6 * 1.4, 0.12), ferroP); m.position.set((k % 2 ? 1 : -1) * 0.2, h / 6 * (k + 0.5), 1.2); m.rotation.z = (k % 2 ? 1 : -1) * 0.7; t.add(m); }
    return { o: t, d0: 60, d1: 190 };
  };
  const cartellone = (nome) => {
    const c = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0x444444 });
    [-2.2, 2.2].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6, 0.2), ferroP); p.position.set(x, 3, 0); c.add(p); });
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6), mat); pan.position.y = 5; c.add(pan);
    const dietro = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.6), ferroP); dietro.position.set(0, 5, -0.05); dietro.rotation.y = Math.PI; c.add(dietro);
    loader.load('kaoss3d/opere/desktop/' + nome + '.webp', t => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.color.set(0xb8a890); mat.needsUpdate = true; });
    return { o: c, d0: 16, d1: 45, guarda: true };
  };
  const figura = () => { const f = sagoma(nera, false, 1.1); return { o: f, d0: 12, d1: 40, guarda: true }; };
  const roccia = () => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + rc() * 1.6, 0), rocciaP); m.scale.y = 0.5 + rc() * 0.4; m.position.y = 0.2; const r = new THREE.Group(); r.add(m); return { o: r, d0: 7, d1: 70 }; };
  const piano = hi ? { albero: 16, casa: 6, traliccio: 5, cartellone: 3, figura: 3, roccia: 14 } : { albero: 9, casa: 4, traliccio: 3, cartellone: 2, figura: 2, roccia: 8 };
  let nCart = 0;
  Object.entries(piano).forEach(([tipo, n]) => { for (let i = 0; i < n; i++) { const c = tipo === 'albero' ? albero() : tipo === 'casa' ? casa() : tipo === 'traliccio' ? traliccio() : tipo === 'cartellone' ? cartellone(OPERE[(nCart++ * 5 + 3) % OPERE.length]) : tipo === 'figura' ? figura() : roccia(); c.tipo = tipo; scorre.add(c.o); cose.push(c); } });
  const posa = (c, z) => {
    const lato = rc() < 0.5 ? -1 : 1, dist = c.d0 + rc() * (c.d1 - c.d0);
    c.z = z; c.o.position.set(TX + lato * dist, FONDO, z); c.o.rotation.y = c.guarda ? (lato < 0 ? Math.PI / 2 : -Math.PI / 2) + (rc() - 0.5) * 0.5 : rc() * 6.28;
    if (c.tipo === 'figura') c.o.rotation.y = lato < 0 ? Math.PI / 2 : -Math.PI / 2;   // ti guarda
  };
  cose.forEach((c, i) => posa(c, -CAMPO / 2 + (i + rc()) * CAMPO / cose.length));
  // sull'orizzonte a destra: il carro armato e la lumaca che lo insegue
  const orizzonte = new THREE.Group(); paesaggio.add(orizzonte);
  [['carro', 0, 14], ['lumaca', -34, 11]].forEach(([tipo, dz, w]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: sagomaPiatta(tipo), transparent: true, depthWrite: false })); m.position.set(TX + 125, FONDO + w / 4 - 0.4, dz); m.rotation.y = -Math.PI / 2; orizzonte.add(m); });
  // la nebbia della scena, durante il viaggio all'aperto, diventa la foschia ocra delle terre (stessa nebbia: niente da ricompilare)
  const FOSCHIA = new THREE.Color(0xa88850); let nebbiaPrima = null;
  function foschia(k) {
    const n = scene.fog; if (!n) return;
    if (!nebbiaPrima) nebbiaPrima = { c: n.color.clone(), d: n.density, nf: n.near, ff: n.far };
    n.color.copy(nebbiaPrima.c).lerp(FOSCHIA, k);
    if (n.isFogExp2) n.density = THREE.MathUtils.lerp(nebbiaPrima.d, 0.0042, k); else { n.near = THREE.MathUtils.lerp(nebbiaPrima.nf, 30, k); n.far = THREE.MathUtils.lerp(nebbiaPrima.ff, 380, k); }
  }
  function nebbiaVia() { const n = scene.fog; if (n && nebbiaPrima) { n.color.copy(nebbiaPrima.c); if (n.isFogExp2) n.density = nebbiaPrima.d; else { n.near = nebbiaPrima.nf; n.far = nebbiaPrima.ff; } } nebbiaPrima = null; }
  // la luce delle lampade della galleria che passa sulla carrozza
  const lampG = new THREE.PointLight(0xffb060, 0, 7, 1.6); lampG.userData.prio = 3; g.add(lampG);

  /* ================================================================ I SUONI ==== */
  const AC = ctx.listener.context, OUT = ctx.listener.getInput();
  const suono = (() => {
    let rombo = null, rumore = null;
    const nb = () => { if (!rumore) { rumore = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(); s.buffer = rumore; s.loop = true; return s; };
    const ok = () => AC.state === 'running';
    function avvia() {
      if (rombo || !ok()) return;
      const n = nb(), lp = AC.createBiquadFilter(), gn = AC.createGain(); lp.type = 'lowpass'; lp.frequency.value = 120; gn.gain.value = 0;
      const o = AC.createOscillator(), og = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = 38; og.gain.value = 0.25; o.connect(og); og.connect(lp);
      const fr = nb(), fb = AC.createBiquadFilter(), fg = AC.createGain(); fb.type = 'bandpass'; fb.frequency.value = 3200; fb.Q.value = 18; fg.gain.value = 0;
      n.connect(lp); lp.connect(gn); gn.connect(OUT); fr.connect(fb); fb.connect(fg); fg.connect(OUT); n.start(); o.start(); fr.start();
      rombo = { lp, gn, o, fg, fb };
    }
    const colpo = (f, q, dur, vol, tipo = 'bandpass', quando = 0) => { if (!ok()) return; const t0 = AC.currentTime + quando, s = nb(), b = AC.createBiquadFilter(), gg = AC.createGain(); b.type = tipo; b.frequency.value = f; b.Q.value = q; gg.gain.setValueAtTime(vol, t0); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(b); b.connect(gg); gg.connect(OUT); s.start(t0); s.stop(t0 + dur + 0.05); };
    const tono = (f, dur, vol, quando = 0) => { if (!ok()) return; const t0 = AC.currentTime + quando, o = AC.createOscillator(), gg = AC.createGain(); o.frequency.value = f; gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(vol, t0 + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(gg); gg.connect(OUT); o.start(t0); o.stop(t0 + dur + 0.05); };
    return {
      // v: la velocita' (0..1), vicino: quanto il treno e' vicino (0..1), freno: 0..1
      treno(v, vicino, freno) {
        avvia(); if (!rombo) return; const t = AC.currentTime;
        rombo.gn.gain.setTargetAtTime(Math.min(0.5, vicino * (0.08 + 0.42 * v)), t, 0.1);
        rombo.lp.frequency.setTargetAtTime(90 + 520 * v * vicino, t, 0.1); rombo.o.frequency.setTargetAtTime(30 + 40 * v, t, 0.2);
        rombo.fg.gain.setTargetAtTime(freno * 0.05 * vicino, t, 0.05); rombo.fb.frequency.setTargetAtTime(2600 + 1400 * freno + Math.random() * 300, t, 0.05);
      },
      giunto(vol) { colpo(160, 1, 0.12, vol, 'lowpass'); colpo(140, 1, 0.12, vol * 0.8, 'lowpass', 0.11); },
      porte(apri) { [659, 523].forEach((f, i) => tono(apri ? f : f * 0.75, 0.5, 0.05, i * 0.22)); colpo(2400, 0.7, 0.6, 0.08, 'highpass', 0.45); },
      stampa() { for (let i = 0; i < 9; i++) colpo(3000, 2, 0.03, 0.05, 'bandpass', i * 0.06); tono(880, 0.12, 0.03, 0.6); }
    };
  })();

  /* ================================================================ IL GIOCO ==== */
  function scegli(id) {
    if (id === st.dest && st.stato !== 'vuota') { say('il treno per ' + nomeF(id) + ' è già chiamato'); return; }
    if (st.stato === 'corsa') return;
    st.dest = id; disegnaMappa(); scriviDest();
    if (st.stato === 'vuota') { st.conto = 7; say('fermata scelta: ' + nomeF(id) + '. il treno arriva' + (st.biglietto ? '' : '. fai il biglietto alla macchinetta')); }
    else say('il treno ora va: ' + nomeF(id));
  }
  function sali() {
    if (st.stato !== 'ferma' || st.porte < 0.7) { say(st.stato === 'arriva' ? 'aspetta che si fermi' : 'le porte sono chiuse'); return; }
    if (!st.biglietto) { say('il controllore: «biglietto.» (la macchinetta è vicino alle scale)'); try { navigator.vibrate && navigator.vibrate([40, 40, 40]); } catch (e) { } return; }
    st.stato = 'corsa'; st.t = 0; st.s = 0; st.v = 0; st.biglietto = false; scriviMac(); st.saliti = true; suono.porte(false);
    // dentro: in piedi davanti alla porta, si guarda il finestrino di fronte
    const sz = 2.6;
    ctx.viaggio && ctx.viaggio.place([TX + 0.55, Y + 1.62, sz], Math.PI / 2, -0.04);
    say('sei salito. le porte si chiudono · per ' + nomeF(st.dest));
  }
  // dove si puo' stare: la banchina (fuori dalle cose), oppure dentro il treno
  function libero(x, z) {
    if (st.stato === 'corsa') return x > TX - 1.05 && x < TX + 1.05 && z > -6 && z < 6;
    if (x > PX1 - 0.3 || z < -PZ + 0.6 || z > PZ - 0.6) {
      // le scale: ci si puo' entrare un po'
      return x < PX1 + 1.2 && z > VANO0 + 0.3 && z < VANO1 - 0.3 && x > PX1 - 0.4;
    }
    if (x < 0.45) {   // il bordo: solo davanti a una porta aperta (e allora si sale)
      if (st.stato === 'ferma' && st.porte > 0.7 && x > -0.1) return PORTE_Z.some(pz => [-1, 0, 1].some(c => Math.abs(z - (c * PASSO_C + pz)) < 0.55));
      return false;
    }
    return !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.25 && Math.abs(z - c.z) < c.d / 2 + 0.25);
  }

  /* ---- il flash bianco dell'arrivo ---- */
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:9;background:#f6f2e8;opacity:0;pointer-events:none;transition:opacity .5s';
  document.body.appendChild(flash);
  function arrivato() {
    const id = st.dest; flash.style.opacity = '1';
    setTimeout(() => {
      riposa();
      if (id === 'corridoio') ctx.vaiCorridoio ? ctx.vaiCorridoio() : ctx.entra('kaoss');
      else if (id === 'live') ctx.alLive && ctx.alLive();
      else if (id === 'sala') ctx.entra('kaoss');
      else ctx.entra(id);
      setTimeout(() => { flash.style.opacity = '0'; }, 350);
    }, 550);
  }
  function riposa() {   // la stazione torna com'era
    st.stato = 'vuota'; st.t = 0; st.s = 0; st.v = 0; st.dest = null; st.conto = -1; st.zTreno = -120; st.porte = 0;
    stazione.position.z = 0; stazione.visible = true; paesaggio.visible = false; binario.position.z = 0; ghT.offset.y = 0;
    treno.position.z = st.zTreno; posaGalleria(0); disegnaMappa(); scriviDest();
    carrozze.forEach(c => { c.fianM.emissiveIntensity = 0; }); luceC.intensity = 0; faro.intensity = 0;
    nebbiaVia(); lampG.intensity = 0; macchieSole.forEach(ms => { ms.m.material.opacity = 0; ms.p2.material.opacity = 0; });
  }

  /* ---- il tabellone ---- */
  let tabT = 0;
  function scriviTab(t) {
    const gl = Math.random() < 0.04;
    const per = st.dest ? 'per ' + (gl ? '∞' : nomeF(st.dest)) : 'scegli una fermata sulla mappa';
    let stato = '';
    if (st.stato === 'vuota') stato = st.conto > 0 ? 'tra 0:' + String(Math.ceil(st.conto)).padStart(2, '0') : st.dest ? 'IN ARRIVO' : '— — —';
    else if (st.stato === 'arriva') stato = 'IN ARRIVO';
    else if (st.stato === 'ferma') stato = st.biglietto ? 'IN BANCHINA · SALIRE' : 'SALIRE · CON BIGLIETTO';
    else if (st.stato === 'parte') stato = 'IN PARTENZA';
    else stato = 'IN VIAGGIO';
    puntini(tab, [{ t: 'LIMINAL · PROSSIMO TRENO', c: '#ffcf6a' }, { t: per }, { t: stato, a: 'right', c: st.stato === 'ferma' ? '#9dff3a' : '#ff9a1a' }], gl);
    orologi.forEach(o => {
      const d = new Date(Date.now() + o.scarto * 1000), gl2 = Math.random() < 0.05;
      puntini(o.D, [{ t: gl2 ? '03:33' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), a: 'center', c: '#ff3a2a' }], gl2);
    });
  }

  /* ---- il movimento ---- */
  const MAXV = 24;
  let giuntoS = 0, occhioT = 0, occhioChiuso = 0, occhioR = 0, ledT = 0;
  const cl01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  function aggiorna(t, dt, camera) {
    tabT -= dt; if (tabT <= 0) { tabT = 0.3; scriviTab(t); }
    ledT -= dt; if (ledT <= 0 && treno.visible) {   // il display dentro: scorre a scatti, una lettera alla volta
      ledT = 0.16; const testo = (st.stato === 'corsa' ? 'prossima fermata: ' + nomeF(st.dest) + '   ·   non sporgersi dai finestrini   ·   ' : 'LIMINAL   ·   per ' + (st.dest ? nomeF(st.dest) : '∞') + '   ·   ') + '   ';
      ledX = (ledX + 1) % testo.length; puntini(ledD, [{ t: (testo + testo).slice(ledX, ledX + 30) }], Math.random() < 0.03);
    }
    // le luci: una sfarfalla
    luci.forEach(o => { if (o.guasto) { const on = Math.sin(t * 17) > 0.6 || Math.random() < 0.02 ? 0.1 : 1; o.l.intensity = o.base * on; neonGuasto.emissiveIntensity = 2.2 * on; } });
    // le sagome respirano; il controllore ti guarda
    sagome.forEach(s => { const u = s.userData; u.corpo.scale.y = 1 + Math.sin(t * 1.1 + u.fase) * 0.025; });
    if (camera) {
      const cp = controllore.getWorldPosition(new THREE.Vector3()), d = camera.position.distanceTo(cp);
      const vuole = d < 8 ? Math.atan2(camera.position.x - cp.x, camera.position.z - cp.z) : 0;
      controllore.rotation.y += (vuole - controllore.rotation.y) * Math.min(1, dt * 1.5);
    }
    maniglie.forEach(m => { m.pv.rotation.z = Math.sin(t * 1.8 + m.f) * (0.05 + 0.25 * st.v / MAXV); m.pv.rotation.x = Math.sin(t * 1.3 + m.f * 0.7) * 0.06 * (st.v / MAXV); });
    // le scintille
    for (let i = 0; i < NSC; i++) { if (scT[i] <= 0) continue; scT[i] -= dt; scV[i * 3 + 1] -= 9.8 * dt; scP[i * 3] += scV[i * 3] * dt; scP[i * 3 + 1] += scV[i * 3 + 1] * dt; scP[i * 3 + 2] += scV[i * 3 + 2] * dt; if (scT[i] <= 0) scP[i * 3 + 1] = -99; }
    scG.attributes.position.needsUpdate = true;

    st.t += dt;
    const apri = (k) => { st.porte = k; ante.forEach(a => { a.an.position.z = a.z0 + a.k * 0.62 * k; }); lucePorte.forEach(l => { l.material.opacity = 0.32 * k; }); carrozze.forEach(c => { c.fianM.emissiveIntensity = 0.8 + 0.8 * k; }); };
    let vicino = 0, freno = 0;
    if (st.stato === 'vuota') {
      treno.visible = false; faro.intensity = 0;
      if (st.conto > 0) { st.conto -= dt; if (st.conto <= 0) { st.stato = 'arriva'; st.t = 0; treno.visible = true; luceC.intensity = 6; carrozze.forEach(c => { c.fianM.emissiveIntensity = 0.8; }); } }
      vicino = st.conto > 0 ? Math.max(0, 1 - st.conto / 7) * 0.4 : 0;
    } else if (st.stato === 'arriva') {
      const D = 5.5, k = Math.min(1, st.t / D), e = 1 - Math.pow(1 - k, 2.2);
      st.zTreno = -120 + 120 * e; treno.position.z = st.zTreno;
      st.v = MAXV * Math.pow(1 - k, 1.2); vicino = 0.6 + 0.4 * k; freno = k > 0.55 ? 1 - Math.abs(k - 0.8) * 2.5 : 0; faro.intensity = 40 * (1 - k * 0.7);
      if (k > 0.55 && k < 0.97) sputa(3);
      if (k >= 1) { st.stato = 'ferma'; st.t = 0; st.v = 0; suono.porte(true); say(st.biglietto ? 'il treno è in banchina: entra dalla porta' : 'il treno è in banchina. senza biglietto non si sale'); }
    } else if (st.stato === 'ferma') {
      apri(Math.min(1, st.t / 1.1)); vicino = 0.25; faro.intensity = 8;
      if (st.t > 26) { st.stato = 'parte'; st.t = 0; suono.porte(false); say('le porte si chiudono. il treno riparte senza di te'); }
    } else if (st.stato === 'parte') {
      apri(Math.max(0, 1 - st.t / 1.1));
      const tt = Math.max(0, st.t - 1.3), s = 0.5 * 5 * tt * tt; treno.position.z = s; st.v = Math.min(MAXV, 5 * tt); vicino = Math.max(0, 1 - s / 120);
      if (s > 135) { treno.visible = false; st.stato = 'vuota'; st.t = 0; st.conto = st.dest ? 18 : -1; st.v = 0; treno.position.z = -120; }
    } else if (st.stato === 'corsa') {
      // le porte si chiudono; poi il mondo scorre: la stazione via, la galleria, il paesaggio, la galleria, il freno
      apri(Math.max(0, 1 - st.t / 1.1));
      const T0 = 1.4, TOT = 26;
      const tt = Math.max(0, st.t - T0);
      const acc = 7;
      let v = Math.min(MAXV, acc * tt);
      const resto = TOT - st.t;
      if (resto < 3.2) { v = MAXV * Math.max(0.15, resto / 3.2); freno = 1 - resto / 3.2; if (Math.random() < 0.3) sputa(2); }
      st.v = v; st.s += v * dt; vicino = 1;
      stazione.position.z = -st.s; stazione.visible = st.s < 100;
      binario.position.z = -(st.s % 0.6); ghT.offset.y = -(st.s / 3) % 1;
      posaGalleria(st.s);
      paesaggio.visible = st.s > APERTO0 - 30 && st.s < APERTO1 + 30;
      const fuori = Math.min(cl01((st.s - APERTO0 + 25) / 35), cl01((APERTO1 + 25 - st.s) / 35));   // 0 in galleria, 1 all'aperto
      foschia(fuori); cieloLuce.intensity = 1.1 * fuori; soleLuce.intensity = 1.6 * fuori;
      if (paesaggio.visible) {
        cieloM.uniforms.t.value = t; cieloM.uniforms.va.value = st.s;
        monti.forEach(m => { m.t.offset.x = (m.t.offset.x + m.lato * v * dt * m.passo) % 1; });
        cenereT.offset.y = (cenereT.offset.y - v * dt / 14) % 1;
        pali.position.z = -(st.s % PALO); recinto.position.z = -(st.s % RECP);
        cose.forEach(c => { c.z -= v * dt; if (c.z < -CAMPO / 2) posa(c, c.z + CAMPO); c.o.position.z = c.z; });
        orizzonte.position.z = 60 - (st.s - APERTO0) * 0.82;   // il carro e la lumaca quasi tengono il passo del treno
      }
      // la luce dell'occhio che entra dai finestrini di sinistra; quando passa un palo, la sua ombra
      macchieSole.forEach(ms => {
        let ombra = 1; const zp = ((ms.z + 2.05 + st.s) % PALO + PALO) % PALO; if (zp < 0.45 || zp > PALO - 0.45) ombra = 0.2;
        const o = 0.42 * fuori * ombra * (0.92 + 0.08 * Math.sin(t * 13)); ms.m.material.opacity = o; ms.p2.material.opacity = o * 0.7;
      });
      // in galleria: la lampada piu' vicina passa sulla carrozza
      { const n = Math.round((st.s - SEG / 2) / SEG), zc = n * SEG - st.s + SEG / 2; lampG.position.set(XW + 0.6, 1.15, zc); lampG.intensity = galleriaQui(n * SEG) ? 5 * Math.max(0, 1 - Math.abs(zc) / 8) : 0; }
      // i giunti delle rotaie, i neon della carrozza che sfarfallano
      giuntoS += v * dt; if (giuntoS > 18) { giuntoS = 0; suono.giunto(0.06 + 0.1 * v / MAXV); }
      const sf = Math.random() < 0.015 ? 0.15 : 1; carrozze.forEach(c => c.strisce.forEach(s => { s.material.emissiveIntensity = 1.6 * sf; })); luceC.intensity = 6 * sf;
      // l'occhio al posto del sole: ogni tanto si chiude
      occhioT -= dt; if (occhioT <= 0) { occhioT = 3 + Math.random() * 4; occhioChiuso = 0.25; }
      const guarda = Math.sin(t * 0.35) * 0.45;
      if (occhioChiuso > 0) { occhioChiuso -= dt; disegnaOcchio(Math.abs(occhioChiuso / 0.25 - 0.5) * 2, guarda); }
      else if (paesaggio.visible && (occhioR -= dt) <= 0) { occhioR = 0.25; disegnaOcchio(1, guarda); }
      // la carrozza trema un po'
      treno.position.x = TX + (Math.random() - 0.5) * 0.004 * v / MAXV; treno.position.y = (Math.random() - 0.5) * 0.004 * v / MAXV;
      if (st.t >= TOT && st.stato === 'corsa') { st.stato = 'arrivo'; arrivato(); }
    }
    if (st.stato !== 'corsa') { treno.position.x = TX; treno.position.y = 0; }
    suono.treno(Math.min(1, st.v / MAXV), vicino, Math.max(0, freno));
    // si sale anche camminando dentro la porta
    if (camera && st.stato === 'ferma' && st.porte > 0.7 && camera.position.x < 0.15 && Math.abs(camera.position.y - Y - 1.6) < 1) sali();
  }

  window.__metro = st;   // per le prove (come window.__stanze nel gioco 1)
  const entry = view(at(PX1 - 1.4, 1.62, (VANO0 + VANO1) / 2), at(0, 1.4, -14));
  return {
    Y, group: g, interact, nodes, entry, colliders,
    get benvenuto() { return st.dest ? 'la metropolitana · il treno per ' + nomeF(st.dest) + ' sta arrivando' + (st.biglietto ? '' : '. fai il biglietto alla macchinetta') : 'la metropolitana · stazione LIMINAL. fai il biglietto, scegli una fermata sulla mappa'; },
    bounds: { x0: 0.45, x1: PX1 - 0.3, z0: -PZ + 0.6, z1: PZ - 0.6 },
    libero, ambiente: 'metro',
    get suono() { return { pavimento: st.stato === 'corsa' ? 'metallo' : 'piastrelle' }; },
    // dal corridoio (la mappa piccola): si arriva con la fermata gia' scelta
    chiama(id) { if (id) scegli(id); },
    attiva(si) { if (!si) { if (st.stato === 'corsa') riposa(); nebbiaVia(); suono.treno(0, 0, 0); } else if (ctx.destinazioneMetro) { const d = ctx.destinazioneMetro; ctx.destinazioneMetro = null; scegli(d); } },
    update(t, dt, camera) { if (!g.visible) return; aggiorna(t, dt, camera); }
  };
}
