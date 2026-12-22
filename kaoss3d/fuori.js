import { indicizza, creaVista, segnaletica, folla } from './strada.js?v=1';
/* =========================================================
   FUORI — il mondo esterno. Piccolo, raccontato.

   Si esce dal portellone della sala della prima margherita e si
   sale in un cortile. Da li' un solo percorso, che racconta:

   1. IL CORTILE DELL'USCITA: la botola del bunker, un bidone che
      brucia, il primo manifesto. Tramonto sporco.
   2. VIA DEI MANIFESTI: un vicolo stretto e altissimo. I muri dicono
      tutti la stessa cosa. Le sagome a margherita sedute contro i
      muri. In fondo una telecamera: c'e' una rientranza buia per
      passarle accanto.
   3. LA PIAZZA DEL GIUDIZIO: lo schermo gigante sul palazzo cyber
      trasmette ancora Memorie del Cosmo; le margherite in piedi
      davanti lo fissano. Un robot fa la ronda con la sua luce.
   4. LA CHIESA: sventrata, senza tetto. Il campanile e' diventato
      una torre di guardia: un faro spazza la piazza, e se ti prende
      arrivano i droni. Dentro, al posto dell'altare, un altare di
      televisori; le margherite pregano lo schermo. Un biglietto.
   5. VIA DELLE OSSA: la strada passa sotto le costole di un gigante
      caduto l'ultimo giorno della guerra contro Dio.
   6. IL BELVEDERE: si affaccia sul vuoto. Laggiu', nel sole che
      tramonta, le fabbriche Edward con le ciminiere che fumano.

   Sopra tutto l'Occhio, a nord: non un modello, ma il cielo che si
   apre. Ogni 5 minuti suona tg0: l'occhio diventa una palla da
   discoteca e le margherite ballano.

   La luce si muove: il sole scende e risale piano, i lampi nelle
   nuvole, il faro, lo schermo che cambia colore, l'occhio che ti
   illumina mentre cammini. L'audio: il vento, gli altoparlanti
   della propaganda, il tuono, lo schermo, i droni.

   Leggero: poche texture condivise (si cuociono), geometria fusa
   a tessere, luci vere solo vicino a te, video solo sugli schermi
   vicini. Sul telefono meno luci, niente ombre, meno margherite.
   ========================================================= */
import { mondoVivo } from './mondo.js';
import { missioni } from './missioni.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { armeria, effetti, orda, passeggino, cadavere, COLORI } from './guerra.js';
import { macchine } from './citta.js';
import { fabbricaEdward, teleRobot, AREE as AREE_E, STANZE as STANZE_E } from './edward.js';
import { rovine } from './rovine.js';
import { abbellisci } from './abbellimenti.js';
import { giganti } from './giganti.js';

export const Y = -420;
const VIDEO = ['J3xjF9M7McU', 'ljEb-Hk1RXM', 'ewnP55nij-w', 'kdEGkCbDpNo'];   // Memorie del Cosmo: la presentazione e gli estratti prima, il corto sperimentale per ultimo
let SC = 1;
function cv(w, h) { const c = canvas(w * SC, h * SC); if (SC !== 1) { try { const f = c.getContext('2d'); f && f.scale && f.scale(SC, SC); } catch (e) { } } return c; }

/* ======================= LA FORMA DEL MONDO ======================= */
const PR = 21.3;   // il raggio della piazza dove si cammina

/* IL QUARTIERE DEL MERCATO: a nord-ovest della via delle ossa, due strade che salgono
   (A e B), una traversa (C) e in cima la piazzetta del mercato. Le strade fanno giri:
   ci si perde, si torna da un'altra parte. */
const MERCATO = [
  [-40.5, -35.5, 3, 48],    // strada A
  [-54.5, -49.5, 3, 48],    // strada B
  [-58, -31, 22, 27],       // la traversa
  [-58, -31, 38, 48]        // la piazzetta del mercato
];
/* LE FOGNE: sotto la citta', ma messe lontano (x + FX) per non toccare niente di sopra.
   Ogni tombino della strada ha la sua scala in fogna, nello stesso punto (x, z). */
export const FX = 400;
const FOGNE = [   // i cunicoli: [x0, x1, z0, z1] nelle coordinate della citta'
  [-53.3, 5.3, -1.3, 1.3],      // il collettore: sotto la via delle ossa e la piazza
  [-1.3, 1.3, -10.3, 42.3],     // sotto la piazza e la via dei manifesti
  [-39.3, -36.7, -1.3, 43.3],   // sotto la strada A
  [-53.3, -50.7, -1.3, 43.3],   // sotto la strada B
  [-53.3, -36.7, 23.2, 25.8],   // sotto la traversa
  [-53.3, -36.7, 40.7, 43.3],   // sotto la piazzetta
  [-26, -14, -6, 6],            // la camera di raccolta
  [-51, -39, 30, 37.5]          // il nido
];
/* IL QUARTIERE DEI NEON: a nord-est, dietro lo schermo. Una griglia vera di strade, viali e una piazza,
   dove le insegne sono rimaste accese anche dopo la fine. Ci si arriva dal cortile (a est) e dalla
   piazza (il vicolo a nord-est, fra i palazzi). Le strade si incrociano: ci si gira dentro liberi. */
const CITTA = [
  [15.5, 19.5, 11, 53],   // il vicolo dalla piazza
  [7, 62, 47, 53],        // via del cortile: dal cortile verso est
  [15.5, 62, 28, 33],     // via bassa
  [36, 41, 28, 75],       // il viale ovest
  [57, 62, 28, 75],       // il viale est
  [36, 62, 69, 75],       // via alta
  [41, 57, 53, 69]        // la piazza dei neon
];
const inCitta = (x, z) => CITTA.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
/* LA STRADA PER LA EDWARD INDUSTRIES: dal belvedere una rampa di cemento scende nella valle (14 m piu' giu'),
   attraversa i binari e diventa il viale Edward. Laggiu' una citta' operaia vera: strade che si incrociano,
   palazzine, il piazzale davanti ai capannoni. Si cammina a quota -14. */
const YE = -14;
const RAMPA = [-103, -63.6, 1.6, 5.4];   // x0, x1, z0, z1: scende verso ovest
const inRampa = (x, z) => x > RAMPA[0] && x <= RAMPA[1] + 0.4 && z > RAMPA[2] && z < RAMPA[3];
const quotaRampa = x => YE * Math.min(1, Math.max(0, (RAMPA[1] - x) / (RAMPA[1] - RAMPA[0])));
/* il terreno grande (le macerie ondulate intorno alla citta', la valle piatta della Edward): la stessa formula
   fa la mesh e dice ai palazzi dove affondare le fondamenta, cosi' nessuno resta sospeso sopra una conca */
const quotaSuolo = (x, z) => {
  if (x < -80) return YE - 0.05;   // la valle: piana, come un piazzale
  const d = Math.hypot(x, z - 10); let y = -0.05, k = Math.min(1, Math.max(0, (d - 60) / 70));
  if (x < -70) k *= 0.12; if (x > -74 && x < -18 && z > -4 && z < 62) k = 0; if (x > -10 && x < 96 && z > 0 && z < 104) k = 0;
  y += k * (Math.sin(x * 0.07) * Math.cos(z * 0.06) * 3 + Math.sin(x * 0.019 + z * 0.023) * 4 + 3);
  if (x < -66) y -= 14 * Math.min(1, (-66 - x) / 14);
  return y;
};
export const EDWARD = [
  [-182, -100, -1, 5.4],    // il viale Edward: dalla rampa al piazzale
  [-128, -122, -46, 46],    // via delle presse
  [-153, -147, -46, 46],    // via dei forni
  [-182, -100, -33, -27],   // via sud
  [-192.5, -100, 27, 33],   // via nord (arriva alla porta del magazzino)
  [-106, -100, -44, 44],    // lungo i binari
  [-192.5, -160, -14, 9],   // il piazzale della Edward Industries: davanti, il portone della sala dei giganti
  ...AREE_E                 // dentro la fabbrica (edward.js)
];
const inEdward = (x, z) => x < -99 && x > -239 && EDWARD.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
/* LE CASE DOVE SI ENTRA, SENZA CARICAMENTO: il piano terra di tanti palazzi e' una stanza vera,
   dietro la porta sulla strada. Si entra camminando, come in strada. */
const CASE = [];
function inCasa(x, z) {
  for (const k of CASE) {
    const dx = x - k.x, dz = z - k.z; if (Math.abs(dx) > k.r || Math.abs(dz) > k.r) continue;
    const lx = k.c * dx - k.s * dz, lz = k.s * dx + k.c * dz;
    if (Math.abs(lx) < k.rw / 2 - 0.2 && lz > k.z0 + 0.2 && lz < k.z1 + 0.02) return k;
    if (Math.abs(lx) < 0.64 && lz >= k.z1 - 0.3 && lz < k.zf) return k;   // la porta, fino alla strada
  }
  return null;
}
export const TOMBINI =[[0, 38], [0, 8], [-8, 0], [0, -9], [-30, 0], [-52, 0], [-38, 30], [-45, 24.5], [-52, 42], [-38, 12]];
const inMercato = (x, z) => MERCATO.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
const inFogna = (x, z) => x > FX - 100 && FOGNE.some(([a, b, c, d]) => x - FX > a && x - FX < b && z > c && z < d);
/* I PALAZZI DOVE SI ENTRA: gli interni stanno lontano a ovest (x + PX), come le fogne a est.
   Ogni piano e' una stanza; la scala sale davvero da una stanza a quella dopo. I piani stanno uno
   accanto all'altro (da dentro non si vede): cosi' il pavimento e' sempre uno solo sotto i piedi. */
export const PX = -700;
const HP = 3.2, RW = 10, RD = 8, SL = 6, PASSO = RW + SL, SZ0 = 0.3, SZ1 = 2.5;   // il piano, la stanza, la rampa (lungo il lato z basso)
const PALAZZI = [{ oz: 0, piani: 3 }, { oz: 30, piani: 3 }, { oz: 60, piani: 4 }, { oz: 90, piani: 6, cosmo: true }];
const inPalazzo = (x, z) => {
  if (x > PX + 200) return null;
  const lx = x - PX;
  for (let i = 0; i < PALAZZI.length; i++) {
    const P = PALAZZI[i], lz = z - P.oz; if (lz < -1 || lz > RD + 1) continue;
    for (let k = 0; k < P.piani; k++) {
      const x0 = k * PASSO;
      if (lx > x0 + 0.3 && lx < x0 + RW - 0.3 && lz > 0.3 && lz < RD - 0.3) return { i, k, q: k * HP };
      if (k < P.piani - 1 && lx >= x0 + RW - 0.3 && lx <= x0 + PASSO + 0.3 && lz > SZ0 + 0.05 && lz < SZ1 - 0.05) return { i, k, q: (k + Math.min(1, Math.max(0, (lx - x0 - RW) / SL))) * HP, rampa: true };
    }
  }
  return null;
};
function dentro(x, z) {
  if (x > FX - 100) return inFogna(x, z);
  if (x < PX + 200) return !!inPalazzo(x, z);
  if (CASE.length && x < -99) { if (inCasa(x, z)) return true; if (CASE.some(k => { const dx = x - k.x, dz = z - k.z; return Math.abs(k.c * dx - k.s * dz) < k.w / 2 && Math.abs(k.s * dx + k.c * dz) < k.d / 2; })) return false; }   // nella valle si cammina dappertutto, ma nei muri delle case no
  if (inMercato(x, z) || inCitta(x, z) || inRampa(x, z) || inEdward(x, z) || (CASE.length && inCasa(x, z))) return true;
  if (x > -7.5 && x < 7.5 && z > 43 && z < 57) return true;               // il cortile
  if (x > -2.2 && x < 2.2 && z >= 19 && z <= 43.5) return true;           // via dei manifesti
  if (x >= 2.2 && x < 4.3 && z > 29.4 && z < 32.6) return true;           // la rientranza buia
  if (z > -15.2 && x * x + z * z < PR * PR) return true;                  // la piazza
  if (x > -1.2 && x < 1.2 && z > -16.9 && z <= -15.2) return true;        // il portale
  if (x > -5.6 && x < 5.6 && z > -38.6 && z <= -16.8) return true;        // la navata
  if (z > -3.2 && z < 3.2 && x > -58.2 && x <= -20) return true;          // via delle ossa
  if (x > -63.6 && x <= -58 && z > -6.6 && z < 6.6) return true;          // il belvedere
  return false;
}
export function terra(x, z) {
  if (x < PX + 200) { const p = inPalazzo(x, z); return p ? p.q : 0; }   // dentro un palazzo: il piano, o la rampa
  if (CASE.length) { const k = inCasa(x, z); if (k) return k.y0; }   // dentro una casa: il suo pavimento
  if (x <= RAMPA[1] + 0.4 && x > -239) { if (inRampa(x, z)) return quotaRampa(x); if (inEdward(x, z)) return YE; }   // la rampa, la valle della Edward
  if (x > -7 && x < 7 && z < -13.6 && z > -15.4) return Math.min(3, Math.floor((-13.6 - z) / 0.6) + 1) * 0.2;   // i tre gradini della chiesa
  if (x > -7 && x < 7 && z <= -15.4 && z > -41) return 0.6;                // il pavimento della chiesa
  return 0;
}

/* ======================= LE TEXTURE ======================= */
function facciata(seed, base, tipo) {   // 512 px = 12 m: quattro piani, quattro campate
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = base; f.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { f.fillStyle = r() < 0.65 ? `rgba(26,24,22,${0.05 + r() * 0.2})` : `rgba(190,185,172,${0.04 + r() * 0.09})`; torn(f, r, r() * 512, r() * 512, 10 + r() * 70, 10 + r() * 70, 0.6, 20); f.fill(); }
  if (tipo === 'fabbrica') {
    for (let x = 0; x < 512; x += 128) { const g = f.createLinearGradient(x, 0, x + 24, 0); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(0.5, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); f.fillStyle = g; f.fillRect(x, 0, 24, 512); }
    for (let x = 28; x < 512; x += 128) for (let k = 0; k < 4; k++) { f.fillStyle = r() < 0.4 ? '#060606' : '#161a1a'; f.fillRect(x + k * 24, 20, 20, 64); }
  } else {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const X = x * 128 + 30, Yy = y * 128 + 30, W = 68, H = 80, v = r();
      if (v < 0.08) { f.fillStyle = 'rgba(70,66,60,1)'; f.fillRect(X, Yy, W, H); for (let k = 0; k < 6; k++) { f.fillStyle = 'rgba(0,0,0,.25)'; f.fillRect(X, Yy + k * 13, W, 2); } continue; }   // murata
      f.fillStyle = 'rgba(0,0,0,.5)'; f.fillRect(X - 5, Yy - 5, W + 10, H + 10);   // la mazzetta in ombra
      f.fillStyle = '#08080a'; f.fillRect(X, Yy, W, H);
      if (v < 0.5) { f.fillStyle = tipo === 'cyber' ? 'rgba(90,110,130,.32)' : 'rgba(110,116,116,.24)'; f.beginPath(); f.moveTo(X, Yy); f.lineTo(X + W * (0.2 + r() * 0.8), Yy); f.lineTo(X, Yy + H * r()); f.fill(); }
      f.strokeStyle = '#22201c'; f.lineWidth = 4; f.strokeRect(X, Yy, W, H); f.beginPath(); f.moveTo(X + W / 2, Yy); f.lineTo(X + W / 2, Yy + H); f.stroke();
      f.fillStyle = 'rgba(205,200,186,.22)'; f.fillRect(X - 7, Yy + H, W + 14, 6);
      const g = f.createLinearGradient(0, Yy + H, 0, Yy + H + 70); g.addColorStop(0, 'rgba(18,14,10,.5)'); g.addColorStop(1, 'rgba(18,14,10,0)'); f.fillStyle = g; f.fillRect(X + 8, Yy + H + 6, W - 16, 70);
      if (tipo === 'cyber' && r() < 0.1) { f.fillStyle = `rgba(${r() < 0.5 ? '255,60,40' : '40,210,255'},.45)`; f.fillRect(X + 4, Yy + H - 8, W - 8, 4); }
    }
  }
  for (let i = 0; i < 26; i++) { const x = r() * 512, g = f.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(12,10,8,.3)'); g.addColorStop(1, 'rgba(12,10,8,0)'); f.fillStyle = g; f.fillRect(x, r() * 200, 2 + r() * 8, 150 + r() * 300); }
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.1)'; f.fillRect(r() * 512, r() * 512, 2, 2); }
  return toTex(c, true, [1, 1]);
}
function cemento(seed, base) {
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = base; f.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { f.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.06})`; f.fillRect(0, y, 512, 32); f.fillStyle = 'rgba(0,0,0,.16)'; f.fillRect(0, y, 512, 1.5); }
  for (let i = 0; i < 60; i++) { f.fillStyle = r() < 0.65 ? `rgba(24,22,18,${0.06 + r() * 0.2})` : `rgba(110,64,28,${0.05 + r() * 0.14})`; torn(f, r, r() * 512, r() * 512, 15 + r() * 90, 15 + r() * 90, 0.6, 22); f.fill(); }
  for (let i = 0; i < 40; i++) { f.strokeStyle = 'rgba(10,10,10,.35)'; f.lineWidth = 1; f.beginPath(); let x = r() * 512, y = r() * 512; f.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 30; y += r() * 20; f.lineTo(x, y); } f.stroke(); }
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; f.fillRect(r() * 512, r() * 512, 2, 2); }
  return toTex(c, true, [1, 1]);
}
function sampietrini(seed) {   // il selciato a ventaglio, sporco, con le pozze lisce
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = '#1c1a18'; f.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 26; row++) for (let i = 0; i < 27; i++) {
    if (r() < 0.04) continue;
    const x = i * 20 + (row % 2) * 10 + (r() - 0.5) * 3 - 10, y = row * 20 + (r() - 0.5) * 3, v = 70 + r() * 46 | 0;
    f.fillStyle = `rgb(${v},${v - 4},${v - 9})`; f.beginPath(); f.roundRect ? f.roundRect(x + 1.5, y + 1.5, 17, 17, 5) : f.rect(x + 1.5, y + 1.5, 17, 17); f.fill();
    f.fillStyle = 'rgba(255,240,220,.07)'; f.fillRect(x + 4, y + 3, 9, 2);
  }
  for (let i = 0; i < 14; i++) { f.fillStyle = 'rgba(10,10,12,.35)'; torn(f, r, r() * 512, r() * 512, 20 + r() * 60, 10 + r() * 30, 0.5, 24); f.fill(); }
  for (let i = 0; i < 7000; i++) { f.fillStyle = r() > 0.6 ? 'rgba(200,195,185,.1)' : 'rgba(0,0,0,.16)'; f.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  return toTex(c, true, [1, 1]);
}
function asfalto(seed) {
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = '#3e3c38'; f.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) { f.fillStyle = r() < 0.55 ? `rgba(22,20,18,${0.1 + r() * 0.3})` : `rgba(110,104,94,${0.06 + r() * 0.16})`; torn(f, r, r() * 512, r() * 512, 10 + r() * 60, 10 + r() * 60, 0.7, 20); f.fill(); }
  for (let i = 0; i < 50; i++) { f.strokeStyle = 'rgba(10,10,10,.55)'; f.lineWidth = 1 + r() * 2; f.beginPath(); let x = r() * 512, y = r() * 512; f.moveTo(x, y); for (let k = 0; k < 10; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; f.lineTo(x, y); } f.stroke(); }
  for (let i = 0; i < 14000; i++) { f.fillStyle = r() > 0.6 ? 'rgba(200,195,185,.1)' : 'rgba(0,0,0,.18)'; f.fillRect(r() * 512, r() * 512, 1 + r() * 2.5, 1 + r() * 2.5); }
  return toTex(c, true, [1, 1]);
}
function pietra(seed) {   // la pietra della chiesa: conci squadrati, la malta, la fuliggine, le colature verdi
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = '#2a2622'; f.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) { let x = -(row % 2) * 40; while (x < 512) { const w = 60 + r() * 50, v = 104 + r() * 30 | 0; f.fillStyle = `rgb(${v},${v - 6},${v - 16})`; f.fillRect(x + 2, row * 64 + 2, w - 4, 60); f.fillStyle = 'rgba(255,255,255,.06)'; f.fillRect(x + 2, row * 64 + 2, w - 4, 4); x += w; } }
  for (let i = 0; i < 50; i++) { f.fillStyle = `rgba(20,18,14,${0.08 + r() * 0.25})`; torn(f, r, r() * 512, r() * 512, 15 + r() * 70, 15 + r() * 70, 0.6, 20); f.fill(); }
  for (let i = 0; i < 22; i++) { const x = r() * 512, g = f.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(40,52,30,.35)'); g.addColorStop(1, 'rgba(40,52,30,0)'); f.fillStyle = g; f.fillRect(x, 0, 3 + r() * 9, 200 + r() * 300); }
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; f.fillRect(r() * 512, r() * 512, 2, 2); }
  return toTex(c, true, [1, 1]);
}
function osso(seed) {
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = '#9e9482'; f.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) { f.fillStyle = r() < 0.6 ? `rgba(80,64,42,${0.1 + r() * 0.28})` : `rgba(200,192,170,${0.08 + r() * 0.18})`; torn(f, r, r() * 512, r() * 512, 15 + r() * 80, 10 + r() * 60, 0.6, 22); f.fill(); }
  for (let i = 0; i < 2500; i++) { f.fillStyle = `rgba(50,40,26,${0.15 + r() * 0.35})`; f.beginPath(); f.ellipse(r() * 512, r() * 512, 0.8 + r() * 2.2, 0.6 + r() * 1.4, r() * 3, 0, 7); f.fill(); }
  for (let i = 0; i < 34; i++) { f.strokeStyle = 'rgba(30,22,14,.55)'; f.lineWidth = 1 + r(); f.beginPath(); let x = r() * 512, y = r() * 512; f.moveTo(x, y); for (let k = 0; k < 12; k++) { x += (r() - 0.5) * 24; y += r() * 18; f.lineTo(x, y); } f.stroke(); }
  return toTex(c, true, [1, 1]);
}
function ruggine(seed) {
  const r = rng(seed), c = cv(256, 256), f = c.getContext('2d');
  f.fillStyle = '#4a3e32'; f.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { f.fillStyle = `rgba(${100 + r() * 60 | 0},${40 + r() * 30 | 0},${12 + r() * 12 | 0},${0.25 + r() * 0.5})`; torn(f, r, r() * 256, r() * 256, 5 + r() * 35, 5 + r() * 35, 0.7, 18); f.fill(); }
  for (let i = 0; i < 5000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.15)'; f.fillRect(r() * 256, r() * 256, 2, 2); }
  return toTex(c, true, [1, 1]);
}
function legno(seed) {
  const r = rng(seed), c = cv(256, 256), f = c.getContext('2d');
  for (let i = 0; i < 8; i++) { const v = 40 + r() * 24 | 0; f.fillStyle = `rgb(${v + 14},${v + 2},${v - 10})`; f.fillRect(0, i * 32, 256, 31); for (let k = 0; k < 26; k++) { f.strokeStyle = `rgba(14,10,6,${0.2 + r() * 0.3})`; f.lineWidth = 0.7; f.beginPath(); const y = i * 32 + r() * 31; f.moveTo(0, y); f.bezierCurveTo(80, y + (r() - 0.5) * 4, 170, y + (r() - 0.5) * 4, 256, y); f.stroke(); } f.fillStyle = 'rgba(6,4,2,.85)'; f.fillRect(0, i * 32 + 30, 256, 2); }
  return toTex(c, true, [1, 1]);
}
function insegnaEdward(seed) {   // le lettere in rilievo sulla facciata, sbiadite, con la ruggine che cola
  const r = rng(seed), c = cv(1024, 512), f = c.getContext('2d');
  f.clearRect(0, 0, 1024, 512);
  const scrivi = (testo, y, px) => { f.font = `bold ${px}px Impact, "Arial Black", sans-serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; while (f.measureText(testo).width > 980 && px > 40) { px -= 6; f.font = `bold ${px}px Impact, "Arial Black", sans-serif`; } f.fillStyle = 'rgba(0,0,0,.6)'; f.fillText(testo, 520, y + 10); f.fillStyle = '#a49c8e'; f.fillText(testo, 512, y); f.fillStyle = 'rgba(255,255,255,.16)'; f.fillText(testo, 510, y - 3); };
  scrivi('EDWARD', 150, 230); scrivi('INDUSTRIES', 380, 170);
  f.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 50; i++) { f.fillStyle = `rgba(${90 + r() * 50 | 0},${40 + r() * 20 | 0},16,${0.2 + r() * 0.4})`; torn(f, r, r() * 1024, r() * 512, 10 + r() * 50, 10 + r() * 50, 0.7, 18); f.fill(); } f.globalCompositeOperation = 'source-over';
  return toTex(c);
}
function fioreMargherita() {
  const c = cv(256, 256), f = c.getContext('2d'), r = rng(4321);
  f.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + r() * 0.1; f.save(); f.translate(128, 128); f.rotate(a); const g = f.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#c8c0a8'); g.addColorStop(0.3, '#f0ece2'); g.addColorStop(1, '#f8f6ee'); f.fillStyle = g; f.beginPath(); f.ellipse(0, 66, 11 + r() * 3, 54 + r() * 8, 0, 0, 7); f.fill(); f.restore(); }
  const gd = f.createRadialGradient(128, 128, 2, 128, 128, 34); gd.addColorStop(0, '#e0a818'); gd.addColorStop(0.8, '#c88a10'); gd.addColorStop(1, '#7a5208'); f.fillStyle = gd; f.beginPath(); f.arc(128, 128, 32, 0, 7); f.fill();
  return toTex(c);
}
function manifestoV(righe, seed) {   // il manifesto verticale dei vicoli: carta vecchia, rosso e nero, strappato
  const r = rng(seed), c = cv(512, 768), f = c.getContext('2d');
  f.fillStyle = '#d6cdb8'; f.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(${120 + r() * 60 | 0},${90 + r() * 40 | 0},${50 + r() * 30 | 0},${0.08 + r() * 0.22})`; torn(f, r, r() * 512, r() * 768, 20 + r() * 100, 15 + r() * 80, 0.6, 22); f.fill(); }
  const tot = righe.length, hh = 640 / tot;
  righe.forEach((riga, i) => { let px = Math.min(150, hh * 0.9); f.font = `bold ${px}px Impact, "Arial Black", sans-serif`; while (f.measureText(riga).width > 440 && px > 30) { px -= 4; f.font = `bold ${px}px Impact, "Arial Black", sans-serif`; } f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillStyle = (i === 1 || i === tot - 1) ? '#8a1a10' : '#1e1a16'; f.fillText(riga, 256, 80 + hh * i + hh / 2); });
  for (let i = 0; i < 50; i++) { const x = r() * 512, g = f.createLinearGradient(0, 0, 0, 768); g.addColorStop(0, 'rgba(100,46,16,.4)'); g.addColorStop(1, 'rgba(100,46,16,0)'); f.fillStyle = g; f.fillRect(x, 0, 1 + r() * 4, 100 + r() * 500); }
  f.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 6; i++) { torn(f, r, r() < 0.5 ? r() * 80 : 432 + r() * 80, r() * 768, 20 + r() * 60, 20 + r() * 80, 0.8, 26); f.fill(); } f.globalCompositeOperation = 'source-over';
  return toTex(c);
}
function cartellone(righe, seed) {   // il cartellone orizzontale della piazza
  const r = rng(seed), c = cv(1024, 512), f = c.getContext('2d');
  f.fillStyle = '#d0c8b6'; f.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(${120 + r() * 60 | 0},${90 + r() * 40 | 0},${50 + r() * 30 | 0},${0.08 + r() * 0.25})`; torn(f, r, r() * 1024, r() * 512, 20 + r() * 120, 15 + r() * 80, 0.6, 22); f.fill(); }
  righe.forEach((riga, i) => { let px = 130; f.font = `bold ${px}px Impact, "Arial Black", sans-serif`; while (f.measureText(riga).width > 940 && px > 30) { px -= 4; f.font = `bold ${px}px Impact, "Arial Black", sans-serif`; } f.fillStyle = i === 1 ? '#7a2a14' : '#26221e'; f.fillText(riga, 42, 190 + i * 170); });
  for (let i = 0; i < 60; i++) { const x = r() * 1024, g = f.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(110,50,18,.4)'); g.addColorStop(1, 'rgba(110,50,18,0)'); f.fillStyle = g; f.fillRect(x, 0, 1 + r() * 4, 100 + r() * 400); }
  f.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { torn(f, r, r() * 1024, r() * 512, 20 + r() * 90, 20 + r() * 90, 0.8, 26); f.fill(); } f.globalCompositeOperation = 'source-over';
  return toTex(c);
}
function metallo(seed, base) {   // ferro verniciato, la vernice che si scrosta, la ruggine nei graffi
  const r = rng(seed), c = cv(256, 256), f = c.getContext('2d');
  f.fillStyle = base; f.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { f.fillStyle = `rgba(${90 + r() * 50 | 0},${42 + r() * 24 | 0},${16 + r() * 10 | 0},${0.25 + r() * 0.5})`; torn(f, r, r() * 256, r() * 256, 3 + r() * 18, 3 + r() * 14, 0.8, 16); f.fill(); }
  for (let i = 0; i < 120; i++) { f.strokeStyle = `rgba(200,195,180,${0.08 + r() * 0.15})`; f.lineWidth = 0.6; f.beginPath(); const x = r() * 256, y = r() * 256; f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 26, y + (r() - 0.5) * 6); f.stroke(); }
  for (let i = 0; i < 14; i++) { const x = r() * 256, g = f.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(90,40,12,.45)'); g.addColorStop(1, 'rgba(90,40,12,0)'); f.fillStyle = g; f.fillRect(x, r() * 120, 2 + r() * 3, 60 + r() * 120); }
  for (let i = 0; i < 3000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.14)'; f.fillRect(r() * 256, r() * 256, 2, 2); }
  return toTex(c, true, [1, 1]);
}
function skyline(seed) {   // le citta' lontane, controluce, tutte intorno: cosi' da nessuna parte c'e' il vuoto
  const r = rng(seed), c = cv(2048, 256), f = c.getContext('2d');
  f.clearRect(0, 0, 2048, 256);
  for (let strato = 0; strato < 3; strato++) {
    const a = [0.35, 0.6, 0.95][strato]; f.fillStyle = `rgba(${26 + strato * 6},${22 + strato * 5},${22 + strato * 4},${a})`;
    let x = 0; while (x < 2048) { const w = 12 + r() * 60, h = 30 + r() * (strato === 0 ? 170 : strato === 1 ? 120 : 80); f.fillRect(x, 256 - h, w, h); if (r() < 0.25) f.fillRect(x + w * 0.4, 256 - h - 20 - r() * 40, 3 + r() * 5, 30 + r() * 40); if (r() < 0.08) { f.beginPath(); f.moveTo(x, 256 - h); f.quadraticCurveTo(x + w * 2, 256 - h - 80, x + w * 4, 256 - h + 10); f.lineWidth = 6; f.strokeStyle = f.fillStyle; f.stroke(); } x += w + r() * 10; }
  }
  for (let i = 0; i < 90; i++) { f.fillStyle = `rgba(255,${120 + r() * 80 | 0},40,${0.3 + r() * 0.5})`; f.fillRect(r() * 2048, 150 + r() * 100, 2, 2); }   // qualche fuoco lontano
  const g = f.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g;
  return toTex(c);
}
function finestreAccese(seed) {
  const r = rng(seed), c = cv(256, 256), f = c.getContext('2d');
  f.clearRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const v = r(); if (v > 0.16) continue; f.fillStyle = v < 0.05 ? 'rgba(255,170,80,.95)' : v < 0.1 ? 'rgba(255,214,150,.7)' : 'rgba(180,200,220,.45)'; f.fillRect(x * 16 + 3, y * 32 + 8, 10, 16); }
  return toTex(c, true, [1, 1]);
}
function sfumato(stops) { const c = cv(64, 256), f = c.getContext('2d'), g = f.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`)); f.fillStyle = g; f.fillRect(0, 0, 64, 256); return toTex(c); }
function alone() { const c = cv(128, 128), f = c.getContext('2d'), g = f.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = g; f.fillRect(0, 0, 128, 128); return toTex(c); }
function fumo() { const c = cv(256, 256), f = c.getContext('2d'), r = rng(7190); for (let i = 0; i < 30; i++) { const x = 128 + (r() - 0.5) * 120, y = 128 + (r() - 0.5) * 120, rr = 30 + r() * 70, g = f.createRadialGradient(x, y, 2, x, y, rr); g.addColorStop(0, 'rgba(40,36,32,.38)'); g.addColorStop(1, 'rgba(40,36,32,0)'); f.fillStyle = g; f.fillRect(0, 0, 256, 256); } return toTex(c); }
function fiamma() { const c = cv(64, 128), f = c.getContext('2d'), g = f.createRadialGradient(32, 96, 2, 32, 80, 64); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(0.3, 'rgba(255,150,40,.85)'); g.addColorStop(0.7, 'rgba(200,40,10,.4)'); g.addColorStop(1, 'rgba(60,0,0,0)'); f.fillStyle = g; f.beginPath(); f.moveTo(32, 0); f.quadraticCurveTo(62, 70, 52, 120); f.lineTo(12, 120); f.quadraticCurveTo(2, 70, 32, 0); f.fill(); return toTex(c); }

/* ---- le texture nuove: canvas propri (fuori dalla cottura), cosi' quelle gia' cotte restano al loro posto ---- */
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// dove la strada e' bagnata e dove e' asciutta: scuro = liscio (riflette le insegne), chiaro = ruvido. Grande, per rompere la ripetizione
function bagnato(seed) {
  const r = rng(seed), c = tela(512, 512), f = c.getContext('2d');
  f.fillStyle = '#b4b4b4'; f.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) { const x = r() * 512, y = r() * 512, R = 18 + r() * 120, v = r() < 0.55 ? 30 + r() * 60 | 0 : 215 + r() * 40 | 0, a = 0.45 + r() * 0.45; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const g = f.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, R); g.addColorStop(0, `rgba(${v},${v},${v},${a})`); g.addColorStop(0.6, `rgba(${v},${v},${v},${a * 0.5})`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); f.fillStyle = g; f.fillRect(x + ox - R, y + oy - R, R * 2, R * 2); } }
  for (let i = 0; i < 22000; i++) { const v = r() < 0.5 ? 255 : 40; f.fillStyle = `rgba(${v},${v},${v},.1)`; f.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.27, 0.27); t.anisotropy = 4; return t;
}
// il bordo della pozza: non un disco netto, una macchia che sfuma, frastagliata
function macchia(seed) {
  const r = rng(seed), c = tela(128, 128), f = c.getContext('2d');
  f.fillStyle = '#000'; f.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 26, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 22 + r() * 22, g = f.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = g; f.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c);
}
// le finestre accese: la stessa griglia di facciata() (4 x 4 su 512 px), qualcuna accesa, calda, con la tenda
function finestreLuce(seed, tipo) {
  const r = rng(seed), c = tela(256, 256), f = c.getContext('2d');
  f.fillStyle = '#000'; f.fillRect(0, 0, 256, 256);
  const COL = tipo === 'cyber' ? ['#5aa8d8', '#d83aa8', '#e8a868', '#ffb070'] : ['#e8a060', '#d88a50', '#f0b878', '#d85a3a', '#e89a58'];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    if (r() > (tipo === 'cyber' ? 0.34 : 0.24)) continue;
    const X = (x * 128 + 30) / 2, Yy = (y * 128 + 30) / 2, W = 34, H = 40, col = COL[(r() * COL.length) | 0];
    const g = f.createRadialGradient(X + W / 2, Yy + H * 0.6, 2, X + W / 2, Yy + H / 2, W * 0.8); g.addColorStop(0, col); g.addColorStop(1, 'rgba(40,16,8,1)');
    f.fillStyle = g; f.fillRect(X, Yy, W, H);
    f.fillStyle = 'rgba(0,0,0,.85)'; f.fillRect(X + W / 2 - 1, Yy, 2, H);   // il montante
    if (r() < 0.5) { f.fillStyle = 'rgba(0,0,0,.55)'; f.fillRect(X, Yy, W * (0.2 + r() * 0.3), H); }   // la tenda tirata a meta'
    if (r() < 0.2) { f.fillStyle = 'rgba(0,0,0,.9)'; f.beginPath(); f.ellipse(X + W * 0.62, Yy + H * 0.62, 4, 6, 0, 0, 7); f.fill(); f.fillRect(X + W * 0.62 - 5, Yy + H * 0.7, 10, H * 0.3); }   // qualcuno alla finestra
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// le insegne al neon: un atlante di scritte che brillano (in orizzontale 2 x 6, in verticale 8)
const NEON_O = [['BAR ROMA', '#ff2a3a'], ['HOTEL', '#2ae8ff'], ['KARAOKE', '#ff3ad0'], ['FARMACIA', '#4aff7a'], ['TABACCHI', '#ffb02a'], ['PIZZERIA', '#ff2a3a'], ['SALA GIOCHI', '#b46aff'], ['MOTEL', '#ff3ad0'], ['LAVANDERIA', '#2ae8ff'], ['RADIO KAOSS', '#ff2a1a'], ['VIDEOTECA', '#ffb02a'], ['APERTO 24H', '#4aff7a']];
const NEON_V = [['HOTEL', '#ff2a3a'], ['BAR', '#2ae8ff'], ['CINEMA', '#ffb02a'], ['NEON', '#ff3ad0'], ['KAOSS', '#ff2a1a'], ['OTTICA', '#4aff7a'], ['MOTEL', '#b46aff'], ['DISCO', '#2ae8ff']];
function atlanteNeon() {
  const c = tela(1024, 1024), f = c.getContext('2d'), celle = [];
  const font = px => `900 ${px}px "Arial Black", Impact, sans-serif`;
  const brilla = (txt, x, y, col, px) => { f.font = font(px); f.fillStyle = col; f.shadowColor = col; f.shadowBlur = 26; f.fillText(txt, x, y); f.shadowBlur = 12; f.fillText(txt, x, y); f.shadowBlur = 0; f.fillStyle = 'rgba(255,250,245,.78)'; f.fillText(txt, x, y); };
  f.textAlign = 'center'; f.textBaseline = 'middle';
  NEON_O.forEach(([txt, col], i) => {
    const x0 = (i % 2) * 512, y0 = Math.floor(i / 2) * 128;
    f.save(); f.beginPath(); f.rect(x0, y0, 512, 128); f.clip();
    if (i % 3 !== 1) { f.strokeStyle = col; f.lineWidth = 5; f.shadowColor = col; f.shadowBlur = 18; f.beginPath(); f.roundRect ? f.roundRect(x0 + 14, y0 + 14, 484, 100, 22) : f.rect(x0 + 14, y0 + 14, 484, 100); f.stroke(); f.shadowBlur = 0; f.strokeStyle = 'rgba(255,250,245,.6)'; f.lineWidth = 2; f.stroke(); }
    let px = 70; f.font = font(px); while (f.measureText(txt).width > 430 && px > 30) { px -= 4; f.font = font(px); }
    brilla(txt, x0 + 256, y0 + 66, col, px); f.restore();
    celle.push({ x0, y0, w: 512, h: 128, col, vert: false });
  });
  NEON_V.forEach(([txt, col], i) => {
    const x0 = i * 128, y0 = 768;
    f.save(); f.beginPath(); f.rect(x0, y0, 128, 256); f.clip();
    f.strokeStyle = col; f.lineWidth = 4; f.shadowColor = col; f.shadowBlur = 14; f.beginPath(); f.roundRect ? f.roundRect(x0 + 10, y0 + 10, 108, 236, 16) : f.rect(x0 + 10, y0 + 10, 108, 236); f.stroke(); f.shadowBlur = 0;
    const px = Math.min(54, 214 / txt.length); [...txt].forEach((ch, k) => brilla(ch, x0 + 64, y0 + 128 + (k - (txt.length - 1) / 2) * px * 0.98, col, px));
    f.restore(); celle.push({ x0, y0, w: 128, h: 256, col, vert: true });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, celle };
}
// il tendone a righe delle bancarelle, sbiadito, col bordo a festoni
function tendone(seed, colore) {
  const r = rng(seed), c = tela(256, 160), f = c.getContext('2d');
  for (let x = 0; x < 256; x += 32) { f.fillStyle = (x / 32) % 2 ? '#d8ccb0' : colore; f.fillRect(x, 0, 32, 128); }
  for (let x = 0; x < 256; x += 32) { f.fillStyle = (x / 32) % 2 ? '#d8ccb0' : colore; f.beginPath(); f.moveTo(x, 127); f.quadraticCurveTo(x + 16, 168, x + 32, 127); f.fill(); }
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(${r() < 0.5 ? '20,14,8' : '255,240,210'},${0.05 + r() * 0.12})`; torn(f, r, r() * 256, r() * 140, 8 + r() * 40, 6 + r() * 26, 0.6, 16); f.fill(); }
  const g = f.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = g; f.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ======================= GLI ATTREZZI ======================= */
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), V4 = new THREE.Vector3(), S4 = new THREE.Vector3();
function sposta(geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { M4.compose(V4.set(x, y, z), Q4.setFromEuler(E4.set(rx, ry, rz)), S4.set(sx, sy, sz)); geo.applyMatrix4(M4); return geo; }
function pulisci(g) {
  const q = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k);
  if (!q.attributes.normal) q.computeVertexNormals();
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
  q.morphAttributes = {}; q.clearGroups(); return q;
}
function uvMondo(geo, s) {   // la texture continua da un pezzo all'altro, in metri
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)); if (ny > nx && ny > nz) { uv[i * 2] = x * s; uv[i * 2 + 1] = z * s; } else if (nx > nz) { uv[i * 2] = z * s; uv[i * 2 + 1] = y * s; } else { uv[i * 2] = x * s; uv[i * 2 + 1] = y * s; } }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
const scatola = (w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, s = 0) => { const g = pulisci(sposta(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz)); return s ? uvMondo(g, s) : g; };
const cilindro = (r0, r1, h, x, y, z, seg = 12, rx = 0, ry = 0, rz = 0) => pulisci(sposta(new THREE.CylinderGeometry(r0, r1, h, seg), x, y, z, rx, ry, rz));
const tubo = (punti, r, seg = 24, rs = 6) => pulisci(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti), seg, r, rs, false));
function cantiere(T = 64, filtra=false) {   // raccoglie i pezzi per materiale e per tessera, poi li fonde: poche chiamate di disegno (tessere da 64 m: con 32 erano il doppio delle chiamate, e i vertici sono pochi)
  const m = new Map(), cc = new THREE.Vector3();
  return {
    add(geo, mat, lontano) { geo.computeBoundingBox(); geo.boundingBox.getCenter(cc); const TT = lontano ? T * 4 : T, tx = Math.floor(cc.x / TT), tz = Math.floor(cc.z / TT), key = mat.uuid + '|' + tx + '|' + tz + (lontano ? 'L' : ''); let e = m.get(key); if (!e) { e = { mat, geos: [], lontano }; m.set(key, e); } e.geos.push(geo); },
    chiudi(grp, ombre) { const out = []; m.forEach(e => { const g = mergeGeometries(e.geos, false); if (!g) return; g.computeBoundingSphere(); const mesh = new THREE.Mesh(g, e.mat); mesh.castShadow = !!ombre && !e.lontano && !e.mat.transparent; mesh.receiveShadow = !e.lontano && !e.mat.transparent; mesh.userData.lontano = !!e.lontano; mesh.matrixAutoUpdate = false; mesh.updateMatrix(); grp.add(mesh); if(filtra)indicizza(mesh,e.geos); out.push(mesh); e.geos.forEach(q => q.dispose()); }); m.clear(); return out; }
  };
}
/* LE LUCI VERE: il mondo fuori ha una trentina di luci puntiformi (lampioni, fuochi, insegne, la Edward, gli spari...)
   e ogni pixel le calcolava tutte, anche quelle a duecento metri o spente: era la prima causa degli scatti.
   Ora quelle luci restano dove sono (il gioco le accende, le sposta, le fa sfarfallare come prima) ma non illuminano
   piu' da sole: ogni fotogramma le K che contano di piu' da dove sei prestano posizione, colore e forza a K luci vere.
   Il numero di luci non cambia mai, cosi' la scheda video non deve rifare gli shader (altro scatto) quando una luce
   compare o sparisce. Il cambio fra una luce e l'altra e' una dissolvenza breve, non si vede. */
function luciVere(g, K) {
  const NESSUNA = {}, V = new THREE.Vector3(), VW = new THREE.Vector3(), FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SF = new THREE.Sphere();
  const slot = Array.from({ length: K }, () => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.5); l.userData.prio = 99; l.userData.vera = true; g.add(l); return { l, v: null, next: null, w: 0 }; });
  let tutte = [], cercaT = 0, sceltaT = 0;
  const cerca = () => { const a = []; g.traverse(o => { if (o.isPointLight && !o.userData.vera) { if (!o.userData.virtuale) { o.userData.virtuale = true; o.layers.set(31); } a.push(o); } }); tutte = a; };
  const accesa = o => { if (!(o.intensity > 0)) return false; let p = o; while (p && p !== g) { if (!p.visible) return false; p = p.parent; } return p === g; };
  const dove = (o, v) => o.parent === g ? v.copy(o.position) : g.worldToLocal(o.getWorldPosition(v));
  const peso = new Map();
  cerca();
  return {
    cerca,
    update(dt, cam, camera) {
      cercaT -= dt; if (cercaT <= 0) { cercaT = 2; cerca(); }   // le luci che arrivano dopo (la Edward, le missioni)
      sceltaT -= dt;
      if (sceltaT <= 0) {
        sceltaT = 0.1; peso.clear();
        // conta solo una luce che arriva dentro l'inquadratura: quella alle spalle non illumina niente che si veda
        if (camera) { camera.updateMatrixWorld(); PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FR.setFromProjectionMatrix(PM); }
        for (const o of tutte) {
          if (!accesa(o)) continue; const d = dove(o, V).distanceTo(cam), r = o.distance || 60; if (d > r + 30) continue;
          if (camera && o.distance) { SF.center.copy(g.localToWorld(VW.copy(V))); SF.radius = r + 2; if (!FR.intersectsSphere(SF)) continue; }
          peso.set(o, o.intensity * r / (d + 4));
        }
        const vuole = [...peso.keys()].sort((a, b) => peso.get(b) - peso.get(a)).slice(0, K), tiene = new Set();
        slot.forEach(s => { if (s.v && vuole.includes(s.v)) { tiene.add(s.v); s.next = null; } });
        const libere = vuole.filter(o => !tiene.has(o));
        slot.forEach(s => { if (s.v && tiene.has(s.v)) return; const nv = libere.shift() || null; if (!s.v) { s.v = nv; s.w = 0; s.next = null; } else s.next = nv || NESSUNA; });
      }
      for (const s of slot) {
        if (s.next) { s.w -= dt * 8; if (s.w <= 0) { s.v = s.next === NESSUNA ? null : s.next; s.next = null; s.w = 0; } }
        else if (s.v) s.w = Math.min(1, s.w + dt * 8);
        const o = s.v, l = s.l;
        if (!o || !accesa(o)) { l.intensity = 0; continue; }
        dove(o, l.position); l.color.copy(o.color); l.distance = o.distance; l.decay = o.decay; l.intensity = o.intensity * s.w;
      }
    }
  };
}
/* la matrice CSS che posa un rettangolo su un quadrilatero (il video sugli schermi, in prospettiva) */
function matriceQuad(w, h, q) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1; if (Math.abs(det) < 1e-9) return null;
  const a13 = (dx3 * dy2 - dx2 * dy3) / det, a23 = (dx1 * dy3 - dx3 * dy1) / det;
  const a11 = x1 - x0 + a13 * x1, a21 = x3 - x0 + a23 * x3, a12 = y1 - y0 + a13 * y1, a22 = y3 - y0 + a23 * y3;
  return `matrix3d(${a11 / w},${a12 / w},0,${a13 / w},${a21 / h},${a22 / h},0,${a23 / h},0,0,1,0,${x0},${y0},0,1)`;
}

/* ======================= IL MONDO ======================= */
export async function buildFuori(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  SC = hi ? 1 : 0.5;
  const tick = () => new Promise(res => { requestAnimationFrame(() => res()); setTimeout(res, 60); });
  const g = new THREE.Group(); g.position.y = Y; g.visible = false; scene.add(g);   // mentre si costruisce non si disegna (main.js lo accende quando ci entri)
  const interact = [], nodes = [], colliders = [], ostacoli = [], vista = [];
  const at = (x, y, z) => [x, Y + y, z];
  const r = rng(7100);
  const A = armeria(ctx), E = effetti(g, hi); E.terra(terra);
  const libero = (x, z) => dentro(x, z) && !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.25 && Math.abs(z - c.z) < c.d / 2 + 0.25);
  /* il corpo di chi gioca: non un punto ma un cerchio di 0.42 m. Si prova il bordo in otto direzioni,
     cosi' la faccia non entra mai nel muro (e la camera non vede attraverso). Le margherite vive
     sono solide: non ci si passa attraverso, ma ci si puo' sempre allontanare. */
  const RP = 0.42, ANELLO = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * RP, Math.sin(i * Math.PI / 4) * RP]);
  const qui = { x: 0, z: 0 };
  let corpiVivi = () => [];
  let FE = null;   // la fabbrica Edward, dentro (edward.js)
  let LV = null;   // i lavori (missioni.js): arrivano dopo il mondo vivo
  const liberoP = (x, z) => {
    if (!dentro(x, z)) return false;
    for (const [a, b] of ANELLO) if (!dentro(x + a, z + b)) return false;
    for (const c of colliders) if (Math.abs(x - c.x) < c.w / 2 + RP && Math.abs(z - c.z) < c.d / 2 + RP) return false;
    for (const p of corpiVivi()) { const d = Math.hypot(x - p.x, z - p.z); if (d < 0.75 && d < Math.hypot(qui.x - p.x, qui.z - p.z)) return false; }
    // il robot del negozio e' solido (e largo): prima ci si entrava dentro, e la camera finiva nel suo corpo (schermo nero, la testa bianca)
    { const ng = window.__negoziante; if (ng) { const p = ng.g.position, d = Math.hypot(x - p.x, z - p.z); if (d < 1.2 && d < Math.hypot(qui.x - p.x, qui.z - p.z)) return false; } }
    return true;
  };

  /* ---- le texture, tutte subito e sempre nello stesso ordine (cosi' si cuociono) ---- */
  const T = {
    vicolo: facciata(7101, '#5a5852', 'vicolo'), blocco: facciata(7102, '#6a665e', 'blocco'), cyber: facciata(7103, '#44464a', 'cyber'), fabbrica: facciata(7104, '#6e6a62', 'fabbrica'),
    cem: cemento(7105, '#76726a'), cem2: cemento(7106, '#55524c'), sel: sampietrini(7107), asf: asfalto(7108), pietra: pietra(7109), osso: osso(7110), rug: ruggine(7111), legno: legno(7112),
    edward: insegnaEdward(7113), fiore: fioreMargherita(),
    man: [['LA PARANOIA', 'DI DIO', 'DEVE ESSERE', 'PUNITA'], ['IL CIELO', 'CI', 'OSSERVA'], ['NIENTE', 'PERDONO', 'PER IL', 'CREATORE'], ['NON', 'GUARDARE', 'IN ALTO']].map((m, i) => manifestoV(m, 7120 + i)),
    cart: [cartellone(['LA PARANOIA', 'DI DIO DEVE MORIRE'], 7130), cartellone(['L\'OCCHIO', 'NEL CIELO'], 7131)],
    cono: sfumato([[0, 0.85], [0.3, 0.3], [1, 0]]), alone: alone(), fumo: fumo(), fiamma: fiamma(),
    met: metallo(7140, '#3a3c38'), metR: metallo(7141, '#5a2a1c'), sporco: cemento(7142, '#1c1a18'), luci: finestreAccese(7144)
  };
  // il rilievo leggero: troppo forte, da lontano, faceva il "disturbo" sui muri
  const mat = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t, bumpMap: null, bumpScale: 0.24, roughness: 0.95, ...o });
  const ACC = { vicolo: finestreLuce(7160, 'vicolo'), blocco: finestreLuce(7161, 'blocco'), cyber: finestreLuce(7162, 'cyber') };
  const conLuci = tipo => ({ emissive: 0xffffff, emissiveMap: ACC[tipo], emissiveIntensity: 0.95, bumpMap: null });   // niente rilievo sulle facciate: da lontano sfarfallava
  const BAGNATO = bagnato(7130);
  const MAT = {
    vicolo: mat(T.vicolo, conLuci('vicolo')), blocco: mat(T.blocco, conLuci('blocco')), cyber: mat(T.cyber, { roughness: 0.8, ...conLuci('cyber') }), fabbrica: mat(T.fabbrica),
    cem: mat(T.cem), cem2: mat(T.cem2), pietra: mat(T.pietra), osso: mat(T.osso, { roughness: 0.85 }), rug: mat(T.rug, { metalness: 0.45, roughness: 0.7 }), legno: mat(T.legno),
    sel: mat(T.sel, { roughness: 1, roughnessMap: BAGNATO, metalness: 0, bumpScale: 0.5 }), asf: mat(T.asf, { bumpMap: hi?T.asf:null, roughness: 1, roughnessMap: BAGNATO, metalness: 0, bumpScale: 0.45 }),   // bagnati a chiazze: dove e' liscio ci si specchiano le luci, dove e' asciutto no
    ferro: mat(T.met, { metalness: 0.55, roughness: 0.6 }), ferroR: mat(T.metR, { metalness: 0.5, roughness: 0.65 }),
    buio: mat(T.sporco, { color: 0x3a3632, roughness: 1 }),
    sagoma: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.72 }),
    fiore: new THREE.MeshStandardMaterial({ map: T.fiore, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }),
    pozza: new THREE.MeshStandardMaterial({ color: 0x0e0c0b, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.9, alphaMap: macchia(7131), depthWrite: false }),
    edward: new THREE.MeshStandardMaterial({ map: T.edward, transparent: true, alphaTest: 0.25, roughness: 0.9 }),
    man: T.man.map(t => new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.95, side: THREE.DoubleSide })),
    cart: T.cart.map(t => new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.9, side: THREE.DoubleSide }))
  };
  const C = cantiere(64,true), detriti = [];
  const candCase = [], impronte = [];   // i palazzi col piano terra visitabile (le case dove si entra); le impronte di tutti
  let DY = 0;   // quando si costruisce nella valle (la Edward): tutto 14 m piu' giu'
  const add = (geo, m, lontano) => { if (DY) geo.translate(0, DY, 0); return C.add(geo, m, lontano); };
  /* i riflessi: un piccolo mondo finto (il tramonto, le insegne rosse, ciano, magenta) da cui l'asfalto
     bagnato, le pozze e il ferro prendono i riflessi. Si calcola una volta sola. */
  let envT = null;
  if (ctx.renderer) {
    try {
      const envS = new THREE.Scene();
      envS.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = d.y; vec3 orz = mix(vec3(0.55, 0.16, 0.2), vec3(1.4, 0.6, 0.25), pow(max(0.0, dot(d, normalize(vec3(-0.93, 0.1, 0.35)))), 3.0)); vec3 c = mix(orz, vec3(0.05, 0.04, 0.07), smoothstep(0.0, 0.5, h)); if (h < 0.0) c = mix(orz * 0.4, vec3(0.02), smoothstep(0.0, -0.3, h)); gl_FragColor = vec4(c, 1.0); }' })));
      [[0xff2a3a, 22, 5, 4], [0x2ae8ff, -18, 6, 16], [0xff3ad0, 4, 7, -24], [0xffb02a, 14, 4, 22], [0xff2a3a, -24, 4, -10], [0x2ae8ff, 26, 8, -14]].forEach(([c2, x, y, z]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(c2).multiplyScalar(5), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, y, 0); envS.add(m); });
      const pm = new THREE.PMREMGenerator(ctx.renderer); envT = pm.fromScene(envS, 0.02).texture; pm.dispose();
      [[MAT.asf, 0.55], [MAT.sel, 0.5], [MAT.pozza, 0.7], [MAT.ferro, 0.35], [MAT.ferroR, 0.25], [MAT.rug, 0.3]].forEach(([m, k]) => { m.envMap = envT; m.envMapIntensity = k; m.needsUpdate = true; });
    } catch (e) { }
  }

  /* ======================= IL SUOLO ======================= */
  // il terreno grande, intorno: macerie ondulate; a ovest, oltre il belvedere, il vuoto
  { const N = hi ? 90 : 56, tg = new THREE.PlaneGeometry(900, 900, N, N); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position, col = new Float32Array(tp.count * 3), rr = rng(7150);
    for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, quotaSuolo(x, z)); const c2 = 0.6 + rr() * 0.15; col[i * 3] = c2; col[i * 3 + 1] = c2 * 0.96; col[i * 3 + 2] = c2 * 0.9; }
    tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals(); const uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, tp.getX(i) / 10, tp.getZ(i) / 10);
    const m = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ map: T.asf, roughness: 0.95, vertexColors: true })); m.receiveShadow = true; g.add(m); ostacoli.push(m); }
  // la piazza: un disco di selciato; i vicoli, la via, il cortile: asfalto spaccato
  { const d = new THREE.CircleGeometry(25, 72); d.rotateX(-Math.PI / 2); const uv = d.attributes.uv, p = d.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5); const m = new THREE.Mesh(d, MAT.sel); m.receiveShadow = true; g.add(m); ostacoli.push(m); }
  [[-8, 8, 42, 58], [-2.7, 2.7, 18, 44], [2.2, 4.5, 29, 33], [-60, -19, -3.6, 3.6], [-64, -58, -7, 7], ...MERCATO.map(([a, b, c, d]) => [a - 0.4, b + 0.4, c, d + 0.4]), ...CITTA.map(([a, b, c, d]) => [a - 0.4, b + 0.4, c - 0.4, d + 0.4])].forEach(([x0, x1, z0, z1]) => { const p = pulisci(sposta(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x0 + x1) / 2, 0.01, (z0 + z1) / 2, -Math.PI / 2)); uvMondo(p, 1 / 6); add(p, MAT.asf); });
  // le strade della Edward: lo stesso asfalto spaccato, giu' nella valle (la mesh del terreno li' e' piana)
  EDWARD.forEach(([x0, x1, z0, z1]) => { const p = pulisci(sposta(new THREE.PlaneGeometry(x1 - x0 + 0.8, z1 - z0 + 0.8), (x0 + x1) / 2, YE + 0.012, (z0 + z1) / 2, -Math.PI / 2)); uvMondo(p, 1 / 6); add(p, MAT.asf); });
  await tick();

  /* ======================= GLI EDIFICI ======================= */
  // un edificio vero: lo zoccolo sporco, i solai che sporgono a ogni piano, il cornicione col parapetto;
  // a volte rotto in cima a gradoni; davanti (verso +z locale) balconi, condizionatori, la serranda
  function edificio(x, z, w, d, h, ry, m, opt = {}) {
    const c = Math.cos(ry), sn = Math.sin(ry), loc = (lx, lz) => [x + c * lx + sn * lz, z - sn * lx + c * lz];
    // un palazzo non sta mai in mezzo a una strada del quartiere dei neon: se la tocca, non si costruisce
    if (!opt.lontano) { for (let a = -0.5; a <= 0.5; a += 0.125) for (let b = -0.5; b <= 0.5; b += 0.125) { const [px, pz] = loc(a * (w - 0.7), b * (d - 0.7)); if (inCitta(px, pz)) return false; } }
    const imp = { x, z, w, d, c, s: sn, ry, y0: DY, blocchi: [] }; if (!opt.lontano) impronte.push(imp);   // l'impronta: anche l'altezza, il tetto, le fondamenta (abbellimenti.js: tetti e controllo; giganti.js: i rampicanti sui muri)
    if (!opt.lontano && opt.fronte !== false && w >= 5.5 && d >= 5.5 && h >= 5) candCase.push({ x, z, w, d, ry, c, s: sn, y0: DY, loc });   // il piano terra si puo' visitare
    const rotto = opt.rotto ?? r() < 0.28, h1 = rotto ? h * (0.6 + r() * 0.15) : h;
    // le fondamenta: se sotto c'e' una conca il palazzo scende fino al terreno, cosi' non resta mai sospeso nel vuoto
    let base = 0; for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) { const [px, pz] = loc(a * w, b * d); base = Math.min(base, quotaSuolo(px, pz) - DY); }
    base = base < -0.05 ? base - 1.6 : 0;
    imp.h = h1; imp.base = base; imp.rotto = rotto; imp.fronte = opt.fronte !== false;
    add(scatola(w, h1 - base, d, x, (h1 + base) / 2, z, ry, 0, 0, 1 / 12), m, opt.lontano);
    if (rotto) { for (let k = 0; k < 3; k++) { const ww = w * (0.2 + r() * 0.35), off = (r() - 0.5) * (w - ww), hh = (h - h1) * (0.3 + r() * 0.7), [px, pz] = loc(off, (r() - 0.5) * d * 0.3); add(scatola(ww, hh, d * (0.5 + r() * 0.5), px, h1 + hh / 2, pz, ry, 0, 0, 1 / 12), m, opt.lontano); } }
    if (opt.lontano) return;
    add(scatola(w + 0.3, 1.0, d + 0.3, x, 0.5, z, ry, 0, 0, 1 / 6), MAT.cem2);
    for (let y = 3; y < h1 - 0.6; y += 3) add(scatola(w + 0.32, 0.26, d + 0.32, x, y, z, ry), MAT.cem);
    if (!rotto) { add(scatola(w + 0.6, 0.45, d + 0.6, x, h + 0.1, z, ry), MAT.cem); [[0, d / 2], [0, -d / 2], [w / 2, 0], [-w / 2, 0]].forEach(([a, b]) => { const [px, pz] = loc(a, b); add(scatola(b ? w + 0.5 : 0.22, 0.8, b ? 0.22 : d + 0.5, px, h + 0.7, pz, ry), MAT.cem2); }); for (let k = 0; k < 2; k++) { const [px, pz] = loc((r() - 0.5) * w * 0.6, (r() - 0.5) * d * 0.6), bw = 1.2 + r() * 2, bh = 1 + r() * 1.5, bd = 1.2 + r() * 2; add(scatola(bw, bh, bd, px, h + 1, pz, ry), MAT.cem2); imp.blocchi.push([px, pz, bw, bd]); } }
    if (opt.fronte !== false) {
      // il fronte: balconi coi parapetti di ferro, condizionatori, la serranda abbassata, i tubi
      for (let y = 6; y < h1 - 2; y += 3) for (let k = -w / 2 + 2.6; k < w / 2 - 2; k += 4.2) { if (r() < 0.5) continue; const [px, pz] = loc(k, d / 2 + 0.6); add(scatola(2.4, 0.16, 1.2, px, y, pz, ry), MAT.cem); const [qx, qz] = loc(k, d / 2 + 1.18); add(scatola(2.4, 0.9, 0.06, qx, y + 0.53, qz, ry), MAT.ferro); }
      for (let k = 0; k < 3; k++) { if (r() < 0.4) continue; const [px, pz] = loc((r() - 0.5) * w * 0.8, d / 2 + 0.3); add(scatola(0.8, 0.55, 0.5, px, 3.5 + r() * (h1 - 6), pz, ry), MAT.cem2); }
      if (r() < 0.6) { const [px, pz] = loc((r() - 0.5) * (w - 4), d / 2 + 0.05); add(scatola(3.2, 2.6, 0.12, px, 1.3, pz, ry), MAT.rug); }
      if (r() < 0.5) { const [px, pz] = loc(w / 2 - 0.5, d / 2 + 0.2); add(cilindro(0.12, 0.12, h1, px, h1 / 2, pz, 8), MAT.rug); }
    }
  }
  // l'anello di palazzi intorno alla piazza (a nord bassi e rotti: si vede l'occhio sopra)
  const anello = (a0, a1, hmin, hmax, m) => { const n = Math.ceil((a1 - a0) * 27 / 11), da = (a1 - a0) / n; for (let i = 0; i < n; i++) { const am = a0 + (i + 0.5) * da, cx = Math.cos(am) * 28.2, cz = Math.sin(am) * 28.2; edificio(cx, cz, da * 26, 10, hmin + r() * (hmax - hmin), Math.atan2(-cx, -cz), m); } };
  anello(0.68, 1.40, 14, 22, MAT.blocco); anello(1.74, 2.78, 13, 24, MAT.blocco); anello(-2.78, -2.25, 7, 12, MAT.vicolo); anello(-1.24, -0.68, 7, 13, MAT.vicolo);   // a est si apre: c'e' il palazzo dello schermo, largo 38 metri
  // via dei manifesti: due fronti alti, a pezzi di altezze diverse; la rientranza buia a est
  const fila = (xa, xb, za, zb, salta) => { let z0 = za; while (z0 < zb - 0.5) { const L = Math.min(zb - z0, 5 + r() * 4); if (!(salta && z0 + L > salta[0] && z0 < salta[1])) edificio((xa + xb) / 2, z0 + L / 2, Math.abs(xb - xa), L, 13 + r() * 9, 0, MAT.vicolo, { fronte: false }); z0 += L; } };
  fila(-12, -2.6, 21.2, 43); fila(2.6, 12, 21.2, 29.4); fila(2.6, 12, 32.6, 43); edificio(8.2, 31, 7.6, 3.2, 14, 0, MAT.vicolo, { fronte: false, rotto: false });
  // il cortile dell'uscita
  edificio(-13, 50, 10, 16, 11, Math.PI / 2, MAT.blocco); edificio(13, 50, 10, 16, 15, -Math.PI / 2, MAT.blocco); edificio(0, 62, 36, 9.2, 13, Math.PI, MAT.blocco, { rotto: true });
  // la via delle ossa: palazzi bassi e sventrati ai lati
  // a nord la fila si apre in due punti: le strade A e B che salgono al mercato
  for (const k of [-1, 1]) for (const [xa, xb] of (k < 0 ? [[-58, -21]] : [[-58, -54.5], [-49.5, -40.5], [-35.5, -21]])) { let x0 = xa; while (x0 < xb - 0.3) { const L = Math.min(xb - x0, 5 + r() * 5); edificio(x0 + L / 2, k * 8.6, L, 10, 6 + r() * 7, k > 0 ? Math.PI : 0, MAT.vicolo, { rotto: r() < 0.5 }); x0 += L; } }
  // IL QUARTIERE DEL MERCATO: gli isolati fra le strade, alti, coi balconi sulla strada
  const isolato = (x0, x1, z0, z1, hMin, hMax, ry = 0) => { const w = x1 - x0, d = z1 - z0; edificio((x0 + x1) / 2, (z0 + z1) / 2, ry ? d : w, ry ? w : d, hMin + r() * (hMax - hMin), ry, r() < 0.5 ? MAT.blocco : MAT.vicolo, { rotto: r() < 0.3 }); };
  isolato(-49.5, -40.5, 13.6, 22, 12, 18); isolato(-49.5, -40.5, 27, 38, 14, 22, Math.PI / 2);
  isolato(-66, -54.5, 13.6, 22, 10, 16, -Math.PI / 2); isolato(-66, -54.5, 27, 38, 12, 20, -Math.PI / 2);
  isolato(-68, -58, 22, 27, 9, 13, -Math.PI / 2); isolato(-68, -58, 38, 48, 11, 17, -Math.PI / 2);
  isolato(-35.5, -29, 13.6, 22, 11, 17, Math.PI / 2); isolato(-31, -25, 22, 38, 12, 19, Math.PI / 2); isolato(-31, -25, 38, 48, 10, 15, Math.PI / 2);
  isolato(-35.5, -31, 27, 38, 12, 18, Math.PI / 2);
  isolato(-60, -45, 48, 56, 13, 20, Math.PI); isolato(-45, -29, 48, 56, 10, 15, Math.PI);
  // il palazzo dello schermo: cyber, alto, a est
  edificio(28.5, 0, 38, 13, 42, -Math.PI / 2, MAT.cyber, { rotto: false, fronte: false });
  await tick();

  /* ======================= LA CHIESA ======================= */
  const acuto = (p, x0, x1, yb, ys) => { const w = x1 - x0; p.moveTo(x0, yb); p.lineTo(x0, ys); p.quadraticCurveTo(x0, ys + w * 0.6, (x0 + x1) / 2, ys + w * 0.9); p.quadraticCurveTo(x1, ys + w * 0.6, x1, ys); p.lineTo(x1, yb); p.lineTo(x0, yb); };
  const pietraU = (geo, s = 1 / 4) => uvMondo(pulisci(geo), s);
  { // la facciata: il portale acuto, il rosone, due lancette, il timpano
    const sh = new THREE.Shape(); sh.moveTo(-7, 0); sh.lineTo(7, 0); sh.lineTo(7, 13); sh.lineTo(0, 18.5); sh.lineTo(-7, 13); sh.lineTo(-7, 0);
    const po = new THREE.Path(); acuto(po, -1.5, 1.5, 0, 4.6); sh.holes.push(po);
    const ro = new THREE.Path(); ro.absarc(0, 10.4, 2.0, 0, Math.PI * 2, true); sh.holes.push(ro);
    [-4.4, 4.4].forEach(x => { const l = new THREE.Path(); acuto(l, x - 0.6, x + 0.6, 5.5, 8.4); sh.holes.push(l); });
    const fg = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false, curveSegments: 18 }); fg.translate(0, 0, -16.6);
    add(pietraU(fg), MAT.pietra);
    [-7.4, -3.1, 3.1, 7.4].forEach(x => { colliders.push({ x, z: -15.3, w: 1.0, d: 1.9 }); add(scatola(0.9, 12.5, 1.8, x, 6.25, -15.3, 0, 0, 0, 1 / 4), MAT.pietra); add(pulisci(sposta(new THREE.ConeGeometry(0.55, 2.6, 6), x, 13.8, -15.3)), MAT.pietra); });   // i contrafforti e i pinnacoli
    add(scatola(14.6, 0.5, 1.6, 0, 13, -15.6, 0, 0, 0, 1 / 4), MAT.pietra);
    add(pulisci(sposta(new THREE.TorusGeometry(2.0, 0.18, 8, 40), 0, 10.4, -15.35)), MAT.pietra);
    for (let i = 0; i < 12; i++) { if (i === 3 || i === 4) continue; const a = i / 12 * Math.PI * 2; add(scatola(0.12, 2.0, 0.14, Math.sin(a) * 1.0, 10.4 - Math.cos(a) * 1.0, -15.4, 0, 0, a), MAT.pietra); }   // la ruota del rosone, rotta
    [-2.2, 2.2].forEach(x => add(pulisci(sposta(new THREE.ConeGeometry(0.4, 2.2, 6), x, 16.8 - Math.abs(x) * 0.6, -15.9)), MAT.pietra));
    // i tre gradini
    for (let i = 0; i < 3; i++) add(scatola(14, 0.2 * (i + 1), 0.6, 0, 0.1 * (i + 1), -13.9 - i * 0.6, 0, 0, 0, 1 / 4), MAT.pietra);
    // le ante del portale: una appesa, una per terra
    add(scatola(1.5, 4.2, 0.12, -1.9, 2.1, -15.0, 0.9), MAT.legno); colliders.push({ x: -1.9, z: -15.0, w: 1.2, d: 1.2 }); add(scatola(1.5, 0.12, 4.2, 2.4, 0.66, -18.5, 0.3), MAT.legno);
    // i muri della navata, con le finestre a lancetta; quello est e' crollato a meta'
    const fianco = (x0, rottoM) => {
      const sh2 = new THREE.Shape(); sh2.moveTo(-40, 0); sh2.lineTo(-16.6, 0); sh2.lineTo(-16.6, 12);
      if (rottoM) { [[-21, 12], [-23, 7.5], [-26, 9], [-29, 4.5], [-32, 7], [-35, 11.5], [-40, 12]].forEach(([u, v]) => sh2.lineTo(u, v)); } else sh2.lineTo(-40, 12);
      sh2.lineTo(-40, 0);
      [-20.5, -25, -29.5, -34, -38].forEach(u => { if (rottoM && u > -36 && u < -21) return; const l = new THREE.Path(); acuto(l, u - 0.7, u + 0.7, 3.5, 7.2); sh2.holes.push(l); });
      const geo = new THREE.ExtrudeGeometry(sh2, { depth: 1, bevelEnabled: false, curveSegments: 10 }); geo.rotateY(-Math.PI / 2); geo.translate(x0, 0, 0);
      add(pietraU(geo), MAT.pietra);
    };
    fianco(-6.5, false); fianco(7.5, true);
    for (let k = 0; k < 6; k++) detriti.push([6.5 + r() * 3, -24 - r() * 10, 0.8 + r()]);
    // l'abside, e quel che resta del tetto: gli archi di pietra, le travi cadute, un pezzo di copertura
    { const ap = new THREE.CylinderGeometry(6.5, 6.5, 12, 28, 1, true, Math.PI / 2, Math.PI); ap.translate(0, 6, -40); const m = new THREE.Mesh(ap, MAT.pietra.clone()); m.material.side = THREE.DoubleSide; m.castShadow = hi; m.receiveShadow = true; g.add(m); vista.push(m); ostacoli.push(m); }
    [-19.5, -24.5, -29.5, -34.5].forEach((z, i) => add(pulisci(sposta(new THREE.TorusGeometry(6.9, 0.3, 8, 28, i === 1 ? Math.PI * 0.55 : Math.PI), 0, 12, z)), MAT.pietra));
    add(scatola(0.35, 0.4, 14, -3, 6.5, -27, 0, 0.55, 0.2), MAT.legno); add(scatola(0.35, 0.4, 11, 2.5, 3.6, -31, 0.4, 0.4, -0.3), MAT.legno);
    add(scatola(14, 0.3, 4.5, 0, 12.3, -38.5, 0, 0, 0.06, 1 / 4), MAT.cem2);
    // il pavimento, i banchi rotti, l'altare
    add(scatola(14, 0.6, 25.5, 0, 0.3, -28.2, 0, 0, 0, 1 / 3), MAT.pietra);
    for (let z = -20.4; z > -33; z -= 2.6) for (const k of [-1, 1]) { const rov = r() < 0.2; add(scatola(3.2, 0.12, 0.5, k * 3, 1.05, z, rov ? 0.3 : 0, 0, rov ? 1.2 : 0), MAT.legno); add(scatola(3.2, 0.8, 0.08, k * 3, 1.3, z + 0.25), MAT.legno); add(scatola(0.1, 0.5, 0.5, k * 3 - 1.5, 0.85, z), MAT.legno); add(scatola(0.1, 0.5, 0.5, k * 3 + 1.5, 0.85, z), MAT.legno); colliders.push({ x: k * 3, z, w: 3.3, d: 0.7 }); }
    add(scatola(3.2, 1.1, 1.3, 0, 1.15, -36.6, 0, 0, 0, 1 / 3), MAT.pietra); colliders.push({ x: 0, z: -36.6, w: 3.3, d: 1.4 }, { x: 0, z: -38.1, w: 3.6, d: 1.1 });
    // il campanile: torre di guardia. In cima il faro
    add(scatola(4.2, 26, 4.2, -9.1, 13, -18.2, 0, 0, 0, 1 / 4), MAT.pietra);
    for (const [dx, dz] of [[0, 2.11], [0, -2.11], [2.11, 0], [-2.11, 0]]) add(scatola(dx ? 0.1 : 1.6, 3.2, dz ? 0.1 : 1.6, -9.1 + dx, 22.5, -18.2 + dz), MAT.buio);   // le bifore della cella, buie
    for (let k = 0; k < 6; k++) add(scatola(0.8, 0.8 + r() * 1.4, 0.8, -9.1 + Math.cos(k) * 1.7, 26.5, -18.2 + Math.sin(k) * 1.7, k), MAT.pietra);
  }
  await tick();

  /* ======================= I DETTAGLI CHE RACCONTANO ======================= */
  // le margherite morte: il modello vero (pelle nera, petali, il disco), in pose da morte; a istanze, cosi' pesano poco
  const morti = { seduto: [], prono: [], supino: [], feto: [] };
  const sagoma = (x, z, ry, seduta, sopra = 0) => {
    const posa = seduta ? 'seduto' : ['prono', 'supino', 'feto', 'prono'][(r() * 4) | 0];
    morti[posa].push(new THREE.Matrix4().compose(new THREE.Vector3(x, terra(x, z) + sopra + (seduta ? 0.02 : 0), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, seduta ? 0 : (r() - 0.5) * 0.25)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.94 + r() * 0.12)));
  };
  const mucchio = (x, z, n, rag = 1.3) => { for (let i = 0; i < n; i++) sagoma(x + (r() - 0.5) * rag * 2, z + (r() - 0.5) * rag * 2, r() * 6.28, false, Math.floor(i / 4) * 0.22); colliders.push({ x, z, w: rag * 1.6, d: rag * 1.6 }); };
  const manif = (x, y, z, ry, i, s = 1) => add(pulisci(sposta(new THREE.PlaneGeometry(1.3 * s, 1.95 * s), x, y, z, 0, ry, (r() - 0.5) * 0.06)), MAT.man[i % MAT.man.length]);
  const pozza = (x, z, s) => add(pulisci(sposta(new THREE.CircleGeometry(s * 1.3, 20), x, terra(x, z) + 0.025, z, -Math.PI / 2, 0, 0, 1 + r() * 0.7, 1, 1)), MAT.pozza);
  const cavo = (a, b, cad) => { const m = a.clone().lerp(b, 0.5); m.y -= cad; add(tubo([a, m, b], 0.022, 12, 4), MAT.buio); };
  // via dei manifesti: i muri tappezzati, le sagome sedute, le scale antincendio, i cavi, le pozze
  for (let z = 22; z < 42.5; z += 1.7) for (const k of [-1, 1]) { if (k > 0 && z > 29 && z < 33) continue; if (r() < 0.25) continue; manif(k * 2.57, 1.5 + r() * 1.4, z + (r() - 0.5) * 0.5, k > 0 ? -Math.PI / 2 : Math.PI / 2, (r() * 4) | 0, 0.8 + r() * 0.5); }
  [[-1, 25, 4], [1, 27.5, 3], [-1, 34, 5], [1, 38, 3], [-1, 40.5, 2]].forEach(([k, z0, n]) => { for (let i = 0; i < n; i++) sagoma(k * 2.05, z0 + i * 0.8 + (r() - 0.5) * 0.2, (k > 0 ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 0.3, r() < 0.75); colliders.push({ x: k * 1.85, z: z0 + n * 0.37, w: 0.9, d: n * 0.75 + 0.3 }); });
  for (const [k, z0] of [[-1, 24], [1, 36], [-1, 37]]) for (let y = 3.6; y < 15; y += 3.2) { const x = k * 3.3; add(scatola(1.3, 0.06, 2.6, x, y, z0), MAT.ferro); add(scatola(0.04, 0.9, 2.6, x + k * 0.62, y + 0.45, z0), MAT.ferro); add(scatola(0.5, 3.3, 0.06, x, y - 1.6, z0 + 0.9, 0, 0.55), MAT.ferro); }
  for (let z = 22; z < 43; z += 2.2 + r() * 2) cavo(new THREE.Vector3(-2.6, 6 + r() * 9, z), new THREE.Vector3(2.6, 6 + r() * 9, z + (r() - 0.5) * 3), 0.5 + r());
  for (let k = 0; k < 6; k++) pozza((r() - 0.5) * 3, 21 + r() * 22, 0.5 + r() * 0.9);
  for (let k = 0; k < 10; k++) add(scatola(0.7, 0.5, 0.45, (r() < 0.5 ? -1 : 1) * 2.75, 3 + r() * 10, 22 + r() * 20), MAT.cem2);   // i condizionatori
  // il cortile: un mucchio, un'auto bruciata, il bidone che brucia, il primo manifesto
  mucchio(-4.5, 46.5, 6); manif(-3.87, 1.87, 43.04, 0, 0, .96); manif(3.88, 1.87, 43.04, 0, 2, .96); manif(-4.9, 1.89, 43.04, 0, 3, .58);
  // le auto abbandonate: la scocca verniciata (scrostata, coi riflessi), i vetri scuri, i fanali, le gomme; qualcuna e' solo ruggine
  const vernici = [0x6a1e1a, 0x22324a, 0xa8a090, 0x2e3a26, 0x4a2a3a], verniceM = new THREE.MeshStandardMaterial({ map: T.metR, color: 0xffffff, metalness: 0.5, roughness: 0.4, envMap: envT, envMapIntensity: 0.7 });
  const vetroA = new THREE.MeshStandardMaterial({ color: 0x08090c, metalness: 0.9, roughness: 0.06, envMap: envT, envMapIntensity: 1.1 });
  const gommaM = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.85 });
  const fanaleB = new THREE.MeshStandardMaterial({ color: 0xd8d0b8, emissive: 0x3a3020, roughness: 0.2 }), fanaleR = new THREE.MeshStandardMaterial({ color: 0x6a0a08, emissive: 0x3a0402, roughness: 0.3 });
  /* LE AUTO FERME: tutte uguali di forma, quindi si disegnano tutte insieme (una InstancedMesh per materiale,
     sei chiamate di disegno per tutte). Si rompono come le carcasse di rovine.js: i colpi, il fuoco, lo scoppio, il relitto
     (rovine.js, autoFerme). Qui si segna solo dove sono; le mesh si fanno dopo, quando c'e' RV. */
  const AUTO_F = [];
  const auto = (x, z, ry) => {
    const c = Math.cos(ry), sn = Math.sin(ry);
    const rug = r() < 0.3, vi = rug ? 0 : (r() * vernici.length) | 0, basso = r() < 0.3 ? 0.08 : 0;
    const ca = Math.abs(c), sa = Math.abs(sn), col = { x, z, w: ca * 1.9 + sa * 4.4, d: sa * 1.9 + ca * 4.4 }; colliders.push(col);
    AUTO_F.push({ x, z, y: DY, ry, rug, colore: vernici[vi], basso, col });
  };
  // la forma di un'auto, ferma all'origine: la scocca (vernice), sotto e le gomme, i vetri, i fanali
  const formaAuto = () => {
    const P = [[-0.77, 0.66], [0.77, 0.66], [-0.77, -1.26], [0.77, -1.26]], RU = [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.32], [0.86, -1.32]];
    const m = l => mergeGeometries(l, false);
    return {
      vernice: m([scatola(1.78, 0.6, 4.3, 0, 0.66, 0), scatola(1.58, 0.07, 1.7, 0, 1.44, -0.3), ...P.map(([a, b]) => scatola(0.06, 0.46, 0.08, a, 1.18, b))]),
      gomma: m([scatola(1.66, 0.14, 4.1, 0, 0.32, 0), ...RU.map(([a, b]) => cilindro(0.33, 0.33, 0.24, a, 0.33, b, 14, 0, 0, Math.PI / 2))]),
      vetro: scatola(1.52, 0.46, 2.0, 0, 1.18, -0.3),
      fanB: m([-1, 1].map(s => scatola(0.32, 0.13, 0.04, s * 0.6, 0.76, 2.15))),
      fanR: m([-1, 1].map(s => scatola(0.3, 0.12, 0.04, s * 0.62, 0.8, -2.15)))
    };
  };
  auto(4.5, 52, 0.4);
  // la piazza: il cartellone, il teschio del gigante, le macerie, un'auto, il mucchio grande
  { const cx = -14, cz = 6, ry = Math.atan2(14, -6) * 0; const rot = 0.9; add(pulisci(sposta(new THREE.PlaneGeometry(9, 4.5), cx, 5.6, cz, 0, rot, 0.03)), MAT.cart[0]); add(scatola(9.4, 4.9, 0.15, cx - Math.sin(rot) * 0.1, 5.6, cz - Math.cos(rot) * 0.1, rot), MAT.ferro); [-3, 3].forEach(o => add(scatola(0.25, 4, 0.25, cx + Math.cos(rot) * o, 2, cz - Math.sin(rot) * o, rot), MAT.ferro)); for (let k = 0; k < 4; k++) add(cilindro(0.05, 0.05, 1, cx + Math.cos(rot) * (k - 1.5) * 2.4 + Math.sin(rot) * 0.6, 8.2, cz - Math.sin(rot) * (k - 1.5) * 2.4 + Math.cos(rot) * 0.6, 6, 0.7, rot), MAT.ferro); [-3, 3].forEach(o => add(scatola(0.18, 5.4, 0.18, cx + Math.cos(rot) * o - Math.sin(rot) * 1.4, 2.6, cz - Math.sin(rot) * o - Math.cos(rot) * 1.4, rot, -0.42), MAT.ferroR)); colliders.push({ x: cx, z: cz, w: 6, d: 2 }); }
  { const ry2 = -2.4, cx = 13.5, cz = 15; add(pulisci(sposta(new THREE.PlaneGeometry(4.2, 2.1), cx, 1.7, cz, -0.18, ry2, 0.06)), MAT.cart[1]); add(scatola(4.4, 2.3, 0.1, cx - Math.sin(ry2) * 0.12, 1.7, cz - Math.cos(ry2) * 0.12, ry2, -0.18, 0.06), MAT.ferro); [-1.6, 1.6].forEach(o => add(scatola(0.14, 2.6, 0.14, cx + Math.cos(ry2) * o - Math.sin(ry2) * 0.3, 1.3, cz - Math.sin(ry2) * o - Math.cos(ry2) * 0.3, ry2, -0.1), MAT.ferroR)); detriti.push([cx, cz, 1.2]); colliders.push({ x: cx, z: cz, w: 3, d: 2 }); }
  auto(15, -9, 2.2); mucchio(-7, 15.5, 9, 1.5);
  for (let k = 0; k < 26; k++) { const a = r() * Math.PI * 2, d = 16 + r() * 5; detriti.push([Math.cos(a) * d, Math.sin(a) * d, 0.4 + r() * 1.1]); }
  for (let k = 0; k < 8; k++) pozza((r() - 0.5) * 30, (r() - 0.5) * 26, 0.8 + r() * 1.6);
  // le ossa: il teschio nella piazza, le costole sopra la via, il gigante all'orizzonte
  const teschio = (x, z, ry, S, sep = 0.35, lontano) => {
    const geo = new THREE.SphereGeometry(1, hi ? 40 : 24, hi ? 28 : 16), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { let X = p.getX(i), Yy = p.getY(i), Z = p.getZ(i); if (Z > 0) { const k = Math.min(1, Z); X *= 1 - 0.42 * k; Yy *= 1 - 0.38 * k; Z *= 2.3; } if (Yy < -0.35) Yy = -0.35 + (Yy + 0.35) * 0.4; X *= 1 + 0.16 * Math.exp(-Math.pow((Z - 0.5) / 0.35, 2)) * Math.exp(-Math.pow((Yy + 0.05) / 0.2, 2)); const ru = Math.sin(X * 13 + Z * 7) * Math.sin(Yy * 11 - Z * 5) * 0.025; X += X * ru * 2; Yy += Yy * ru * 2; p.setXYZ(i, X, Yy, Z); }
    geo.computeVertexNormals(); const y0 = S * (0.55 - sep);
    add(pulisci(sposta(geo, x, y0, z, -0.12, ry, 0.15, S, S, S)), MAT.osso, lontano);
    const c = Math.cos(ry), sn = Math.sin(ry), pt = (lx, ly, lz) => [x + (c * lx + sn * lz) * S, y0 + ly * S, z + (-sn * lx + c * lz) * S];
    [-1, 1].forEach(k => { const [a, b, d] = pt(k * 0.58, 0.28, 0.28); add(pulisci(sposta(new THREE.SphereGeometry(0.3 * S, 14, 10), a, b, d, 0, ry, 0, 1, 1.1, 0.8)), MAT.buio, lontano); });
    { const [a, b, d] = pt(0, 0.12, 1.95); add(pulisci(sposta(new THREE.SphereGeometry(0.2 * S, 12, 8), a, b, d, 0, ry, 0, 1.4, 0.8, 1)), MAT.buio, lontano); }
    for (let k = 0; k < 9; k++) { const t = k / 8, [a, b, d] = pt((t - 0.5) * 0.5, -0.32, 2.0 - Math.abs(t - 0.5) * 0.7); add(pulisci(sposta(new THREE.ConeGeometry(0.06 * S, 0.22 * S, 6), a, b, d, Math.PI, ry, 0)), MAT.osso, lontano); }
  };
  const gabbia = (x, z, ry, L, H, W, rotta = 0.25, lontano) => {
    const c = Math.cos(ry), sn = Math.sin(ry), pt = (lx, ly, lz) => new THREE.Vector3(x + c * lx + sn * lz, ly, z - sn * lx + c * lz);
    const sag = t => H * (1 - 0.16 * Math.pow(t * 2 - 1, 2));
    const nV = Math.round(L / 2.2);
    for (let i = 0; i <= nV; i++) { const t = i / nV, p = pt(0, sag(t), -L / 2 + L * t); add(pulisci(sposta(new THREE.SphereGeometry(H * 0.07, 10, 8), p.x, p.y, p.z, 0, ry, 0, 1.4, 1, 0.8)), MAT.osso, lontano); add(pulisci(sposta(new THREE.BoxGeometry(H * 0.04, H * 0.13, H * 0.05), p.x, p.y + H * 0.09, p.z, 0, ry, 0)), MAT.osso, lontano); }
    add(tubo(Array.from({ length: 6 }, (_, i) => pt(0, sag(i / 5), -L / 2 + L * i / 5)), H * 0.045, 30, 8), MAT.osso, lontano);
    const nR = Math.round(L / 3.4);
    for (let i = 1; i < nR; i++) for (const k of [-1, 1]) { const t = i / nR, z0 = -L / 2 + L * t, top = sag(t), ww = W * (0.7 + 0.3 * Math.sin(t * Math.PI)), rot = r() < rotta; const pts = [pt(0, top, z0), pt(k * ww * 0.45, top * 1.02, z0 + 0.6), pt(k * ww * 0.62, top * 0.6, z0 + 1.2), pt(k * ww * 0.55, top * 0.12, z0 + 1.6), pt(k * ww * 0.5, -0.6, z0 + 1.7)]; add(tubo(rot ? pts.slice(0, 3) : pts, H * (0.024 + (1 - t) * 0.012), 20, 6), MAT.osso, lontano); if (!rot && !lontano && dentro(pts[4].x, pts[4].z)) colliders.push({ x: pts[4].x, z: pts[4].z, w: 0.8, d: 0.8 }); }   // la costola piantata in strada: ci si gira intorno
  };
  teschio(-12, 12.5, 2.4, 2.6); colliders.push({ x: -12.4, z: 11.5, w: 6, d: 5 }, { x: -10.3, z: 10.66, w: 4.2, d: 4.2 }, { x: -8.9, z: 9.1, w: 2.8, d: 2.8 });   // il cranio e il muso, lungo
  gabbia(-40, 0, Math.PI / 2, 34, 17, 20, 0.2);
  await tick();

  /* ======================= LO SFONDO: la citta' morta, le fabbriche Edward, i giganti ======================= */
  const libereSfondo = (x, z, m) => { if (Math.hypot(x, z) < 38) return false; if (x > -78 && x < -16 && z > 8 && z < 66) return false;   /* il mercato */ if (x > -24 && x < 92 && z > 4 && z < 100) return false;   /* il quartiere dei neon */ if (x > -22 && x < 22 && z > 12 && z < 72) return false; if (x < -16 && x > -70 && Math.abs(z) < 18) return false; if (x < -72 && Math.abs(z) < 140) return false; return true; };
  { let n = 0; for (let k = 0; k < 400 && n < (hi ? 90 : 46); k++) { const a = r() * Math.PI * 2, d = 40 + r() * 130, x = Math.cos(a) * d, z = 10 + Math.sin(a) * d; const w = 10 + r() * 14; if (!libereSfondo(x, z, w)) continue; edificio(x, z, w, 9 + r() * 6, 14 + r() * (d > 90 ? 50 : 28), r() * 3, r() < 0.5 ? MAT.blocco : MAT.vicolo, { lontano: true }); n++; } }
  // le fabbriche Edward, a ovest, nel sole che tramonta
  const fumiS = [];
  const YF = -14, luciF = new THREE.MeshBasicMaterial({ map: T.luci, transparent: true, depthWrite: false, toneMapped: false });
  const FABBRICHE = [[-205, -62, 64, 40, 48], [-218, 72, 52, 50, 62], [-265, -5, 80, 40, 74], [-205, 120, 40, 30, 36], [-280, 90, 60, 46, 52], [-250, -110, 50, 40, 44]];
  // il tetto a denti di sega: un profilo vero, estruso lungo il capannone (non scatole inclinate)
  const denti = (d, w, n, th) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); for (let k = 0; k < n; k++) { const x0 = -d / 2 + k * d / n, x1 = x0 + d / n; s.lineTo(x0, th); s.lineTo(x1, 0); } s.lineTo(-d / 2, 0); const ge = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); ge.translate(0, 0, -w / 2); return ge; };
  const rf = rng(9311);   // un caso tutto suo: cosi' il resto della citta' resta com'era
  FABBRICHE.forEach(([x, z, w, d, h], i) => {
    const fr = x + d / 2;   // la facciata verso la citta' (est)
    add(scatola(d, h, w, x, YF + h / 2, z, 0, 0, 0, 1 / 12), MAT.fabbrica, true);
    for (let y = 6; y < h; y += 7) add(scatola(d + 0.9, 0.6, w + 0.9, x, YF + y, z), MAT.cem, true);   // i marcapiani
    add(uvMondo(pulisci(sposta(denti(d, w, Math.max(4, Math.round(d / 7)), 4.5), x, YF + h, z)), 1 / 12), MAT.cem2, true);
    add(scatola(d + 0.6, 1.2, w + 0.6, x, YF + h + 0.2, z), MAT.buio, true);   // il cornicione scuro: stacca il tetto dal cielo
    // i volumi addossati: un corpo basso, una torre scale, la torre alta (una si' e una no)
    add(scatola(d * 0.45, h * 0.42, w * 0.35, fr + d * 0.2, YF + h * 0.21, z + w * 0.18, 0, 0, 0, 1 / 12), MAT.fabbrica, true);
    add(scatola(6, h + 8, 6, fr - 2, YF + (h + 8) / 2, z - w / 2 + 3, 0, 0, 0, 1 / 12), MAT.cem, true);
    if (i % 2 === 0) { add(scatola(d * 0.35, h * 0.45, w * 0.3, x - d * 0.2, YF + h * 1.2, z - w * 0.3, 0, 0, 0, 1 / 12), MAT.fabbrica, true); add(scatola(d * 0.35 + 0.6, 0.8, w * 0.3 + 0.6, x - d * 0.2, YF + h * 1.42, z - w * 0.3), MAT.buio, true); }
    // le finestre accese: un po' staccate dal muro e DIETRO i marcapiani (prima stavano quasi a filo e sfarfallavano)
    const fin = pulisci(sposta(new THREE.PlaneGeometry(w * 0.92, h * 0.8), fr + 0.16, YF + h * 0.45, z, 0, Math.PI / 2)); const uv = fin.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w / 16, uv.getY(q) * h / 8); add(fin, luciF, true);
    if (i < 3) { const sw = Math.min(w * 0.7, 40); add(pulisci(sposta(new THREE.PlaneGeometry(sw, sw / 2), fr + 0.9, YF + h * 0.82, z, 0, Math.PI / 2)), MAT.edward, true); }
    // i tubi sulla facciata: verticali fino al tetto, e una rastrelliera orizzontale a meta'
    for (let k = 0; k < 4; k++) { const zz = z - w * 0.38 + k * w * 0.24 + (rf() - 0.5) * 3, rr = 0.5 + rf() * 0.5; add(cilindro(rr, rr, h + 3, fr + 1.4, YF + (h + 3) / 2, zz, 10), MAT.ferroR, true); }
    for (const yy of [h * 0.35, h * 0.38]) add(cilindro(0.6, 0.6, w * 0.95, fr + 2.4, YF + yy, z, 10, Math.PI / 2), MAT.ferroR, true);
    for (let k = 0; k < 5; k++) add(scatola(2.6, 0.3, 0.3, fr + 1.5, YF + h * 0.34, z - w * 0.4 + k * w * 0.2), MAT.ferro, true);
    // i serbatoi davanti: cilindri con la cupola, la scaletta
    for (let k = 0; k < 2 + (i % 2); k++) { const tx = fr + 9 + k * 9 + rf() * 3, tz = z + (rf() - 0.5) * w * 0.7, R = 3 + rf() * 2.5, H = 9 + rf() * 10; add(cilindro(R, R, H, tx, YF + H / 2, tz, 20), rf() < 0.5 ? MAT.ferroR : MAT.cem, true); add(pulisci(sposta(new THREE.SphereGeometry(R, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), tx, YF + H, tz, 0, 0, 0, 1, 0.35, 1)), MAT.ferro, true); add(scatola(0.4, H, 0.6, tx + R + 0.2, YF + H / 2, tz), MAT.ferro, true); }
    // sul tetto: gli sfiati, i camini piccoli
    for (let k = 0; k < 5; k++) { const vx = x + (rf() - 0.5) * d * 0.7, vz = z + (rf() - 0.5) * w * 0.8; if (rf() < 0.5) add(scatola(2 + rf() * 3, 2 + rf() * 2, 2 + rf() * 3, vx, YF + h + 5, vz), MAT.ferroR, true); else { add(cilindro(0.7, 0.9, 8, vx, YF + h + 8, vz, 10), MAT.cem, true); fumiS.push(new THREE.Vector3(vx, YF + h + 12, vz)); } }
    // il nastro trasportatore: dal tetto basso al capannone vicino
    if (i < 5) { const B2 = FABBRICHE[i + 1], a = new THREE.Vector3(fr - 2, YF + h * 0.5, z), b = new THREE.Vector3(B2[0] + B2[3] / 2 - 2, YF + B2[4] * 0.4, B2[1]); const m = a.clone().lerp(b, 0.5), L = a.distanceTo(b); if (L < 95) { const nas = pulisci(new THREE.BoxGeometry(L, 2.2, 2.6)); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize()); nas.applyQuaternion(q); nas.translate(m.x, m.y, m.z); add(nas, MAT.ferroR, true); for (let k = 1; k < 4; k++) { const p = a.clone().lerp(b, k / 4); add(scatola(0.6, p.y - YF, 0.6, p.x, YF + (p.y - YF) / 2, p.z), MAT.ferro, true); } } }
  });
  // i ponti di tubi fra i capannoni
  [[0, 1], [1, 2], [0, 5], [2, 4], [1, 3]].forEach(([a2, b2]) => { const A2 = FABBRICHE[a2], B2 = FABBRICHE[b2], y = YF + Math.min(A2[4], B2[4]) * 0.55; add(tubo([new THREE.Vector3(A2[0], y, A2[1]), new THREE.Vector3((A2[0] + B2[0]) / 2, y + 3, (A2[1] + B2[1]) / 2), new THREE.Vector3(B2[0], y, B2[1])], 1.1, 12, 8), MAT.ferroR, true); });
  // le torri di raffreddamento: la sagoma che si riconosce da lontano
  [[-310, -45, 24, 66], [-330, 55, 21, 58]].forEach(([x, z, R, H]) => { const pr = []; for (let q = 0; q <= 12; q++) { const t = q / 12; pr.push(new THREE.Vector2(R * (0.62 + 0.38 * Math.pow(Math.abs(t - 0.62) / 0.62, 1.6)), t * H)); } add(pulisci(sposta(new THREE.LatheGeometry(pr, 32), x, YF, z)), MAT.cem, true); fumiS.push(new THREE.Vector3(x, YF + H + 2, z)); });
  // le ciminiere, altissime, coi fari rossi d'ostacolo
  const fari = [];
  [[-190, -95, 110], [-240, 10, 130], [-205, 70, 105], [-290, 40, 140], [-262, -72, 120], [-232, 150, 95]].forEach(([x, z, h]) => {
    add(cilindro(2.6, 3.8, h, x, YF + h / 2, z, 16), MAT.cem, true);
    for (let y = 8; y < h; y += 12) add(pulisci(sposta(new THREE.TorusGeometry(3.5 - y / h * 0.9, 0.25, 6, 18), x, YF + y, z, Math.PI / 2)), MAT.rug, true);
    fumiS.push(new THREE.Vector3(x, YF + h + 1, z)); fari.push(new THREE.Vector3(x, YF + h + 0.6, z));
  });
  { // la valle: la citta' bassa, i binari, i tralicci con i cavi, i capannoni, i serbatoi
    const YV = -14;
    const falda = (w, d, rh) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rh); s.lineTo(-w / 2, 0); const ge = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); ge.translate(0, 0, -d / 2); return ge; };
    for (let k = 0, n = 0; k < 300 && n < (hi ? 80 : 40); k++) {
      const x = -96 - r() * 85, z = (r() - 0.5) * 280; if (Math.abs(x + 104) < 5) continue; if (x > -196 && z > -62 && z < 62) continue;   /* li' c'e' la citta' della Edward, vera */ const w = 6 + r() * 12, d = 6 + r() * 10, h = 2.5 + r() * 4 + Math.max(0, (-x - 115) * 0.22); /* vicino al belvedere bassi e scuri: da lassu' si guarda oltre */
      const ry = r() * 0.4, m = r() < 0.5 ? MAT.vicolo : MAT.cem2;
      add(scatola(w, h, d, x, YV + h / 2, z, ry, 0, 0, 1 / 12), m, true);
      // il tetto ruotato come la casa: a due falde o piatto col parapetto e il serbatoio
      if (rf() < 0.55) add(uvMondo(pulisci(sposta(falda(w * 1.08, d * 1.06, Math.min(w, d) * (0.22 + rf() * 0.15)), x, YV + h, z, 0, ry, 0)), 1 / 6), rf() < 0.5 ? MAT.rug : MAT.cem2, true);
      else { add(scatola(w + 0.3, 0.45, d + 0.3, x, YV + h + 0.1, z, ry), MAT.buio, true); if (rf() < 0.45) add(cilindro(0.9, 0.9, 1.8, x + (rf() - 0.5) * w * 0.5, YV + h + 1.2, z + (rf() - 0.5) * d * 0.5, 10), MAT.ferroR, true); }
      // qualche finestra accesa verso la citta'
      if (rf() < 0.6) { const c = Math.cos(ry), s = Math.sin(ry), fw = pulisci(sposta(new THREE.PlaneGeometry(d * 0.85, h * 0.7), x + c * (w / 2 + 0.12), YV + h * 0.5, z - s * (w / 2 + 0.12), 0, ry + Math.PI / 2, 0)); const uv = fw.attributes.uv, ou = rf(); for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * d / 16 + ou, uv.getY(q) * h / 8); add(fw, luciF, true); }
      n++;
    }
    for (const o of [-0.75, 0.75]) add(scatola(0.12, 0.14, 300, -104 + o, YV + 0.25, 0), MAT.ferroR, true);
    for (let z = -150; z < 150; z += 1.6) add(scatola(2.4, 0.12, 0.3, -104, YV + 0.12, z), MAT.legno, true);
    const tral = []; for (let z = -120; z <= 120; z += 60) { const x = -92, H = 26; for (const [a, b2] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) add(scatola(0.25, H, 0.25, x + a * 0.6, YV + H / 2, z + b2 * 0.6, 0, -a * 0.05, b2 * 0.05), MAT.ferro, true); for (let y = 4; y < H; y += 4) add(scatola(2.2 - y * 0.05, 0.12, 0.12, x, YV + y, z, 0), MAT.ferro, true); add(scatola(7, 0.25, 0.25, x, YV + H - 1, z), MAT.ferro, true); tral.push(new THREE.Vector3(x, YV + H - 1.2, z)); }
    for (let i = 0; i < tral.length - 1; i++) for (const o of [-3, 3]) { const a2 = tral[i].clone(), b3 = tral[i + 1].clone(); a2.x += o; b3.x += o; const m = a2.clone().lerp(b3, 0.5); m.y -= 5; add(tubo([a2, m, b3], 0.06, 16, 4), MAT.buio, true); }
    for (let k = 0; k < 4; k++) { const x = -118 + k * 6, z = 60 + (r() - 0.5) * 20; add(cilindro(4, 4, 9, x, YV + 4.5, z, 18), MAT.ferroR, true); }
  }
  /* ======================= LA RAMPA E LA CITTA' DELLA EDWARD =======================
     Dal varco del belvedere la rampa dei camion scende nella valle; sotto, il viale Edward, le strade
     operaie, le palazzine, il piazzale coi container davanti ai capannoni. Tutto a quota -14. */
  const luciEdward = [];
  {
    const [x0, x1, z0, z1] = RAMPA, L = Math.hypot(x1 - x0, YE), ang = Math.atan2(-YE, x1 - x0), cz = (z0 + z1) / 2, w = z1 - z0;
    add(scatola(L + 0.8, 0.5, w + 0.5, (x0 + x1) / 2, YE / 2 - 0.27, cz, 0, 0, ang, 1 / 4), MAT.cem);
    for (const s of [-1, 1]) add(scatola(L, 0.9, 0.22, (x0 + x1) / 2, YE / 2 + 0.45, cz + s * (w / 2 + 0.16), 0, 0, ang, 1 / 4), MAT.cem2);
    for (let x = -69; x > x0 + 2; x -= 6.5) { const yt = quotaRampa(x) - 0.5, h = yt - YE + 3; add(scatola(0.9, h, w * 0.7, x, yt - h / 2, cz, 0, 0, 0, 1 / 4), MAT.cem2); }
    /* L'ENTRATA FATTA BENE: la rampa non e' piu' un'asse sospesa. Sotto, i muri di contenimento fino al fondo
       della valle; sopra i parapetti il cordolo di ferro; i lampioni a destra e a sinistra; in cima il portale
       col cartello sopra la strada, in fondo il portale grande della EDWARD INDUSTRIES. */
    for (let x = x0 + 4; x < x1 - 0.5; x += 2) {   // i muri di contenimento, a gradoni (seguono la pendenza)
      const yt = quotaRampa(x + 1), h = yt - YE + 0.3;
      for (const s of [-1, 1]) add(scatola(2.02, h, 0.4, x + 1, YE + h / 2 - 0.3, cz + s * (w / 2 + 0.3), 0, 0, 0, 1 / 4), MAT.cem2);
    }
    for (const s of [-1, 1]) add(scatola(L, 0.12, 0.34, (x0 + x1) / 2, YE / 2 + 0.96, cz + s * (w / 2 + 0.16), 0, 0, ang, 1 / 4), MAT.ferroR);   // il cordolo sopra i parapetti
    for (let x = x1 - 5, k = 0; x > x0 + 3; x -= 9, k++) {   // i lampioni della rampa, alternati
      const s = k % 2 ? 1 : -1, z = cz + s * (w / 2 + 0.3), y = quotaRampa(x) + 0.9;
      add(cilindro(0.06, 0.09, 4.2, x, y + 2.1, z, 8), MAT.ferro); add(scatola(0.18, 0.1, 1.0, x, y + 4.2, z - s * 0.45), MAT.ferro);
      luciEdward.push(new THREE.Vector3(x, y + 4.12, z - s * 0.9));
    }
    // in cima: il portale col cartello sopra la strada (si legge arrivando dal belvedere)
    { const xp = x1 - 1.2; for (const zz of [z0 - 0.5, z1 + 0.5]) add(scatola(0.3, 5.2, 0.3, xp, 2.6, zz), MAT.ferroR);
      add(scatola(0.35, 0.35, z1 - z0 + 1.3, xp, 5.1, cz), MAT.ferroR);
      add(pulisci(sposta(new THREE.PlaneGeometry(4.2, 2.1), xp + 0.2, 3.95, cz, 0, Math.PI / 2)), MAT.edward); }
    // in fondo: il portale grande, a cavallo del viale (le colonne sono solide)
    { const xp = x0 - 1.5, za = -1.9, zb = 6.3, zc = (za + zb) / 2;
      for (const zz of [za, zb]) { add(scatola(1.1, 8, 1.1, xp, YE + 4, zz, 0, 0, 0, 1 / 4), MAT.cem2); add(scatola(1.4, 0.4, 1.4, xp, YE + 0.2, zz), MAT.cem); colliders.push({ x: xp, z: zz, w: 1.1, d: 1.1 }); }
      add(scatola(1.0, 1.0, zb - za + 1.1, xp, YE + 7.6, zc, 0, 0, 0, 1 / 4), MAT.ferroR);
      add(pulisci(sposta(new THREE.PlaneGeometry(7.5, 3.75), xp + 0.52, YE + 5.6, zc, 0, Math.PI / 2)), MAT.edward);
      add(pulisci(sposta(new THREE.PlaneGeometry(7.5, 3.75), xp - 0.52, YE + 5.6, zc, 0, -Math.PI / 2)), MAT.edward);
      for (const zz of [za + 1.2, zb - 1.2]) luciEdward.push(new THREE.Vector3(xp + 0.7, YE + 7.2, zz)); }
    DY = YE;
    // le palazzine operaie: gli isolati fra le strade, due file per isolato, i fronti sulle strade
    const re = rng(9411), XS = [[-182, -153], [-147, -128], [-122, -106]], ZS = [[-46, -33], [-27, -1], [5.4, 27], [33, 46]];
    const tocca = (a0, a1, b0, b1) => EDWARD.some(([a, b, c, d]) => a0 < b + 0.5 && a1 > a - 0.5 && b0 < d + 0.5 && b1 > c - 0.5);
    for (const [xa, xb] of XS) for (const [za, zb] of ZS) {
      const zm = (za + zb) / 2;
      for (const [q0, q1, ry] of [[za + 0.8, zm - 0.3, Math.PI], [zm + 0.3, zb - 0.8, 0]]) {
        const n = Math.max(1, Math.round((xb - xa) / 10)), lw = (xb - xa - 1.6) / n;
        for (let k = 0; k < n; k++) {
          const a0 = xa + 0.8 + k * lw + 0.15, a1 = a0 + lw - 0.3; if (tocca(a0, a1, q0, q1) || q1 - q0 < 4) continue;
          const h = 6 + re() * 9 + (xa < -150 ? 4 : 0), m = re() < 0.55 ? MAT.vicolo : re() < 0.7 ? MAT.blocco : MAT.fabbrica;
          edificio((a0 + a1) / 2, (q0 + q1) / 2, a1 - a0, q1 - q0, h, ry, m, { rotto: re() < 0.22, fronte: re() < 0.7 });
        }
      }
    }
    // il piazzale: il portale con l'insegna, i container, i bidoni, la gru ferma
    const [pa, pb, pc, pd] = EDWARD[6];
    // (il vecchio portale col cartello e' andato: adesso l'ingresso e' il portone della sala dei giganti, edward.js)
    const contM = [MAT.ferroR, MAT.rug, MAT.ferro];
    [[-184, -11, 0], [-184, -8.4, 0], [-176, 7, 1], [-170, 7.2, 1], [-166, -12, 0]].forEach(([x, z, rot], i) => {
      const cw = rot ? 6 : 2.4, cd = rot ? 2.4 : 6;
      add(scatola(cw, 2.6, cd, x, 1.3, z, 0, 0, 0, 1 / 3), contM[i % 3]); if (i === 1) add(scatola(cw, 2.6, cd, x, 3.9, z, 0, 0, 0, 1 / 3), contM[2]);
      colliders.push({ x, z, w: cw, d: cd });
    });
    for (let k = 0; k < 9; k++) { const x = -172 + re() * 9, z = -6 + re() * 9; add(cilindro(0.3, 0.3, 0.9, x, 0.45, z, 10), re() < 0.5 ? MAT.rug : MAT.ferroR); colliders.push({ x, z, w: 0.6, d: 0.6 }); }
    add(scatola(0.8, 18, 0.8, -186, 9, 6.5), MAT.ferroR); add(scatola(16, 0.8, 0.8, -180, 18, 6.5), MAT.ferroR); add(cilindro(0.03, 0.03, 9, -174, 13.5, 6.5, 4), MAT.buio);   // la gru
    colliders.push({ x: -186, z: 6.5, w: 0.8, d: 0.8 });
    FE = fabbricaEdward({ g, add, scatola, cilindro, pulisci, uvMondo, MAT, colliders, YE, hi, telefono: !hi, interact, say: t => say(t), A, E, COLORI, aloneT: T.alone, premio: (x, z, n) => MV && MV.lasciaTesta(x, z, n) });
    // i lampioni del viale: il palo, la lampada; la luce vera solo nel piazzale
    for (let x = -108; x > -180; x -= 12) for (const s of [-1, 1]) { const z = s < 0 ? -0.6 : 5.0; add(cilindro(0.07, 0.1, 5, x, 2.5, z, 8), MAT.ferro); add(scatola(0.9, 0.12, 0.2, x, 5, z - s * 0.4), MAT.ferro); luciEdward.push(new THREE.Vector3(x, YE + 4.9, z - s * 0.8)); colliders.push({ x, z, w: 0.3, d: 0.3 }); }
    /* LE STRADE OPERAIE, VISSUTE: i marciapiedi col cordolo, le strisce consumate, le auto lasciate, i cassonetti e i sacchi,
       i tombini, i lampioni, i cavi tesi fra le facciate, i manifesti sui muri, le targhe delle vie; lungo i binari, le
       rotaie e un vagone abbandonato. Tutto nel cantiere (add, gia' a quota della valle). */
    {
      const STRADE = EDWARD.slice(0, 6), lungoX = s => s[1] - s[0] > s[3] - s[2];
      const quante = (x, z) => STRADE.filter(([a, b, c, d]) => x > a - 3 && x < b + 3 && z > c - 3 && z < d + 3).length;   // >1: e' un incrocio
      const muroIn = (x, z) => impronte.some(o => { const dx = x - o.x, dz = z - o.z; return Math.abs(o.c * dx - o.s * dz) < o.w / 2 && Math.abs(o.s * dx + o.c * dz) < o.d / 2; });
      const muroDa = (x, z, ux, uz) => { for (let k = 0; k < 30; k++) { const px = x + ux * k * 0.1, pz = z + uz * k * 0.1; if (muroIn(px, pz)) return [px - ux * 0.04, pz - uz * 0.04]; } return null; };   // dal bordo strada verso fuori: il primo muro
      const lineaM = new THREE.MeshStandardMaterial({ color: 0xcfc6a8, roughness: 0.95, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const cassM = [new THREE.MeshStandardMaterial({ color: 0x2a4a2e, roughness: 0.7, metalness: 0.3 }), MAT.rug], saccoM = new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.35 });
      const targaT = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const f = c.getContext('2d'); ['VIALE EDWARD', 'VIA DELLE PRESSE', 'VIA DEI FORNI', 'VIA DEI BINARI'].forEach((t, i) => { const x = (i % 2) * 256, y = Math.floor(i / 2) * 128; f.fillStyle = '#e8e4d8'; f.fillRect(x + 4, y + 20, 248, 88); f.strokeStyle = '#1a2a4a'; f.lineWidth = 6; f.strokeRect(x + 12, y + 28, 232, 72); f.fillStyle = '#1a2a4a'; f.font = 'bold 26px Georgia,serif'; f.textAlign = 'center'; f.fillText(t, x + 128, y + 74); f.fillStyle = 'rgba(90,50,20,.35)'; f.fillRect(x + 4, y + 90, 248, 18); }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
      const targaM = [0, 1, 2, 3].map(i => { const t = targaT.clone(); t.repeat.set(0.5, 0.5); t.offset.set((i % 2) * 0.5, i < 2 ? 0.5 : 0); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); });
      STRADE.forEach((s, si) => {
        const [x0, x1, z0, z1] = s, X = lungoX(s), L = X ? x1 - x0 : z1 - z0, W = X ? z1 - z0 : x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const P = (u, v) => X ? [x0 + u, cz + v] : [cx + v, z0 + u];   // u lungo la strada, v di traverso
        // i marciapiedi: la lastra e il cordolo, ai due lati (interrotti agli incroci)
        for (let u = 0; u < L; u += 4) { const [mx, mz] = P(u + 2, 0); if (quante(mx, mz) > 1) continue; for (const sv of [-1, 1]) { const [px, pz] = P(u + 2, sv * (W / 2 - 0.55)); add(scatola(X ? 4 : 1.1, 0.14, X ? 1.1 : 4, px, 0.07, pz, 0, 0, 0, 1 / 3), MAT.cem); const [qx, qz] = P(u + 2, sv * (W / 2 - 1.1)); add(scatola(X ? 4 : 0.14, 0.17, X ? 0.14 : 4, qx, 0.085, qz), MAT.cem2); } }
        // le strisce in mezzo, consumate
        if (si !== 5) for (let u = 2; u < L - 2; u += 5) { const [px, pz] = P(u, 0); if (quante(px, pz) > 1) continue; add(pulisci(sposta(new THREE.PlaneGeometry(X ? 2.2 : 0.16, X ? 0.16 : 2.2), px, 0.03, pz, -Math.PI / 2)), lineaM); }
        // i tombini
        for (let u = 6; u < L - 4; u += 17) { const [px, pz] = P(u, (re() - 0.5) * 1.5); add(pulisci(sposta(new THREE.CircleGeometry(0.42, 16), px, 0.035, pz, -Math.PI / 2)), MAT.ferro); }
        if (si === 5) return;   // lungo i binari: solo le rotaie (sotto)
        for (let u = 5; u < L - 4; u += 7 + re() * 6) {
          const sv = re() < 0.5 ? -1 : 1, [mx, mz] = P(u, 0); if (quante(mx, mz) > 1) continue; const k = re();
          if (k < 0.32) { const [px, pz] = P(u, sv * (W / 2 - 2.1)); auto(px, pz, (X ? Math.PI / 2 : 0) + (re() < 0.5 ? Math.PI : 0) + (re() - 0.5) * 0.15); }   // l'auto lasciata accostata
          else if (k < 0.55) { const [px, pz] = P(u, sv * (W / 2 - 0.75)); add(scatola(X ? 1.8 : 1.1, 1.2, X ? 1.1 : 1.8, px, 0.75, pz, 0, 0, 0, 1 / 3), cassM[(re() * 2) | 0]); add(scatola(X ? 1.9 : 1.2, 0.08, X ? 1.2 : 1.9, px, 1.4, pz, 0, X ? 0 : 0.15, X ? 0.15 : 0), MAT.buio); colliders.push({ x: px, z: pz, w: X ? 1.8 : 1.1, d: X ? 1.1 : 1.8 });   // il cassonetto
            for (let q = 0; q < 4; q++) { const [bx, bz] = P(u + 1.3 + re() * 1.4, sv * (W / 2 - 0.6 - re() * 0.6)); add(pulisci(sposta(new THREE.SphereGeometry(0.32, 8, 6), bx, 0.22, bz, 0, re() * 3, 0, 1, 0.7 + re() * 0.3, 1.1)), saccoM); } }   // i sacchi
          else if (k < 0.75) { const [px, pz] = P(u, sv * (W / 2 - 0.3)); add(cilindro(0.08, 0.11, 5.2, px, 2.6, pz, 8), MAT.ferro); const [lx, lz] = P(u, sv * (W / 2 - 1.1)); add(scatola(X ? 0.25 : 1.6, 0.1, X ? 1.6 : 0.25, (px + lx) / 2, 5.2, (pz + lz) / 2), MAT.ferro); luciEdward.push(new THREE.Vector3(lx, YE + 5.05, lz)); colliders.push({ x: px, z: pz, w: 0.3, d: 0.3 }); }   // il lampione
        }
        // i cavi tesi fra le facciate, e i manifesti sui muri
        for (let u = 3; u < L - 3; u += 4 + re() * 4) {
          const [ax, az] = P(u, -W / 2), [bx, bz] = P(u + (re() - 0.5) * 2, W / 2), ux = X ? 0 : -1, uz = X ? -1 : 0;
          const A2 = muroDa(ax, az, ux, uz), B2 = muroDa(bx, bz, -ux, -uz);
          if (A2 && B2 && re() < 0.55) cavo(new THREE.Vector3(A2[0], 5 + re() * 5, A2[1]), new THREE.Vector3(B2[0], 5 + re() * 5, B2[1]), 0.4 + re() * 0.9);
          for (const [M2, sv] of [[A2, -1], [B2, 1]]) if (M2 && re() < 0.35) { const ry = X ? (sv < 0 ? 0 : Math.PI) : (sv < 0 ? Math.PI / 2 : -Math.PI / 2); manif(M2[0], 1.5 + re() * 1.2, M2[1], ry, (re() * 4) | 0, 0.7 + re() * 0.4); }
        }
        // la targa all'imbocco, su un palo
        const nome = [0, 1, 2, -1, -1, 3][si]; if (nome >= 0) { const [px, pz] = P(1.5, W / 2 - 0.3); add(cilindro(0.05, 0.05, 2.8, px, 1.4, pz, 6), MAT.ferro); add(pulisci(sposta(new THREE.PlaneGeometry(1.2, 0.6), px, 2.6, pz, 0, X ? Math.PI / 2 : 0)), targaM[nome]); add(pulisci(sposta(new THREE.PlaneGeometry(1.2, 0.6), px, 2.6, pz, 0, X ? -Math.PI / 2 : Math.PI)), targaM[nome]); }
      });
      // i binari: due rotaie sulle traversine, e un vagone merci abbandonato, con la porta aperta
      { const xr = -103; for (const s of [-0.72, 0.72]) add(scatola(0.09, 0.14, 88, xr + s, 0.1, 0), MAT.ferro);
        for (let z = -43.5; z < 44; z += 0.75) add(scatola(2.4, 0.08, 0.22, xr, 0.04, z), MAT.legno);
        const zw = 18; add(scatola(2.9, 2.9, 11, xr, 2.15, zw, 0, 0, 0, 1 / 3), MAT.rug); add(scatola(3.0, 0.2, 11.2, xr, 3.7, zw), MAT.ferroR); add(scatola(2.6, 0.4, 10.6, xr, 0.55, zw), MAT.buio);
        add(pulisci(sposta(new THREE.PlaneGeometry(2.2, 2.4), xr + 1.46, 2.0, zw, 0, Math.PI / 2)), MAT.buio);   // la porta aperta: dentro e' buio
        for (const dz of [-4, -3, 3, 4]) for (const s of [-1, 1]) add(cilindro(0.42, 0.42, 0.14, xr + s * 0.72, 0.45, zw + dz, 12, 0, 0, Math.PI / 2), MAT.buio);
        colliders.push({ x: xr, z: zw, w: 3, d: 11.2 }); }
    }
    /* IL PIAZZALE, VISSUTO: la garitta del custode con la sbarra alzata, le strisce gialle dei posti camion, un rimorchio
       senza motrice, i bancali coi sacchi, due torri faro, un bidone che brucia. */
    {
      const sbarraM = new THREE.MeshStandardMaterial({ color: 0xb02018, roughness: 0.6 }), gialloM = new THREE.MeshStandardMaterial({ color: 0xc8a020, roughness: 0.9, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      for (let k = 0; k < 6; k++) add(pulisci(sposta(new THREE.PlaneGeometry(0.18, 7), -188 + k * 4.2, 0.03, -4.5, -Math.PI / 2)), gialloM);
      add(pulisci(sposta(new THREE.PlaneGeometry(21, 0.18), -177.5, 0.03, -8, -Math.PI / 2)), gialloM);
      // la garitta: il box, il vetro buio, il tetto che sporge; la sbarra bianca e rossa alzata sul viale
      add(scatola(2.2, 2.5, 2.2, -162, 1.25, -3.6, 0, 0, 0, 1 / 3), MAT.cem2); add(scatola(2.6, 0.18, 2.6, -162, 2.6, -3.6), MAT.ferroR);
      add(pulisci(sposta(new THREE.PlaneGeometry(1.6, 0.9), -162, 1.6, -2.49)), MAT.buio); add(pulisci(sposta(new THREE.PlaneGeometry(1.6, 0.9), -160.89, 1.6, -3.6, 0, Math.PI / 2)), MAT.buio);
      add(scatola(0.4, 1.0, 0.4, -160.6, 0.5, -1.6), MAT.ferro);
      for (let k = 0; k < 6; k++) add(scatola(0.12, 1.0, 0.12, -160.6, 1.5 + k * 0.95 + 0.5, -1.6 + k * 0.05, 0.08, 0, 0), k % 2 ? sbarraM : MAT.cem);
      colliders.push({ x: -162, z: -3.6, w: 2.4, d: 2.4 });
      // il rimorchio senza motrice, appoggiato sui piedini
      add(scatola(9, 2.7, 2.5, -174, 2.55, -11.2, 0, 0, 0, 1 / 3), MAT.rug); add(scatola(9.1, 0.25, 2.6, -174, 1.1, -11.2), MAT.buio);
      for (const dx of [2.6, 3.5]) for (const s of [-1, 1]) add(cilindro(0.48, 0.48, 0.3, -174 + dx, 0.48, -11.2 + s * 1.05, 12, 0, 0, Math.PI / 2), MAT.buio);
      for (const s of [-1, 1]) add(scatola(0.12, 1.0, 0.12, -177.8, 0.5, -11.2 + s * 0.9), MAT.ferro);
      colliders.push({ x: -174, z: -11.2, w: 9.2, d: 2.7 });
      // i bancali, coi sacchi sopra
      [[-189, -12.6], [-187.4, -12.6], [-189, -11]].forEach(([x, z], i) => { add(scatola(1.2, 0.15, 1.0, x, 0.08, z), MAT.legno); if (i < 2) for (let q = 0; q < 3; q++) add(scatola(0.5, 0.25, 0.85, x - 0.3 + q * 0.3 + (re() - 0.5) * 0.05, 0.28 + (q % 2) * 0.25, z, 0, re() * 0.2, 0), MAT.cem); colliders.push({ x, z, w: 1.2, d: 1.0 }); });
      // le torri faro: il traliccio, la piattaforma, i quattro fari
      for (const [x, z] of [[-191, -13], [-161.5, 8]]) {
        for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) add(cilindro(0.05, 0.05, 13, x + a, 6.5, z + b, 5), MAT.ferroR);
        for (let y = 1.5; y < 13; y += 1.6) { add(scatola(0.75, 0.05, 0.05, x, y, z - 0.35), MAT.ferroR); add(scatola(0.75, 0.05, 0.05, x, y, z + 0.35), MAT.ferroR); }
        add(scatola(1.6, 0.12, 1.6, x, 13, z), MAT.ferro);
        for (let f = 0; f < 4; f++) { const fx = x - 0.55 + f * 0.37; add(scatola(0.32, 0.32, 0.22, fx, 13.5, z), MAT.ferro); luciEdward.push(new THREE.Vector3(fx, YE + 13.5, z + (z < 0 ? 0.2 : -0.2))); }
        colliders.push({ x, z, w: 1, d: 1 });
      }
      // il bidone che brucia, contro i container
      add(cilindro(0.32, 0.3, 0.95, -181.5, 0.48, -9.6, 12), MAT.ferroR); colliders.push({ x: -181.5, z: -9.6, w: 0.7, d: 0.7 });
      luciEdward.push(new THREE.Vector3(-181.5, YE + 1.2, -9.6));
    }

    DY = 0;
    for (let k = 0; k < 22; k++) { const [a, b, c2, d] = EDWARD[(re() * 6) | 0], x = a + 1 + re() * (b - a - 2), z = c2 + 1 + re() * (d - c2 - 2); pozza(x, z, 0.5 + re() * 1.4); }   // le pozze nelle strade della valle
    const aloneE = new THREE.SpriteMaterial({ map: T.alone, color: 0xffb060, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    luciEdward.forEach(p => { const s = new THREE.Sprite(aloneE); s.position.copy(p); s.scale.setScalar(1.7); s.raycast = () => { }; g.add(s); });
    if (hi) [[-174, -2], [-166, 5]].forEach(([x, z]) => { const l = new THREE.PointLight(0xffa050, 16, 28, 1.6); l.position.set(x, YE + 6, z); g.add(l); });
  }
  /* LA CORONA: la citta' non finisce. Tutt'intorno, oltre i palazzi vicini, altri palazzi, piu' alti e piu' sfumati;
     dietro le fabbriche Edward, i quartieri operai e le torri. Cosi' dal belvedere (e da ovunque) non si vede il bordo del mondo.
     I piedi affondano sotto il terreno: il suolo ondula e nessun palazzo resta sospeso.
     A PEZZI: la corona e' solo sfondo lontano (niente collider), si costruisce DOPO, quando sei gia' dentro:
     un anello alla volta, un fotogramma per volta (vedi DOPO, in fondo). */
  const DOPO = [];
  DOPO.push(async () => {
    const C3 = cantiere(), add = (geo, m, l) => C3.add(geo, m, l);
    const rc = rng(9821), MS = [MAT.blocco, MAT.vicolo, MAT.fabbrica, MAT.cem2];
    const palazzone = (x, z, w, d, h) => {
      const nx = -x, nz = 10 - z, l = Math.hypot(nx, nz) || 1, ry = Math.atan2(nx / l, nz / l) + (rc() - 0.5) * 0.5, base = x < -70 ? -30 : -18;
      add(scatola(w, h - base, d, x, (h + base) / 2, z, ry, 0, 0, 1 / 12), MS[(rc() * MS.length) | 0], true);
      add(scatola(w + 0.6, 0.9, d + 0.6, x, h, z, ry), MAT.buio, true);   // il cornicione scuro
      if (rc() < 0.45) add(scatola(w * (0.3 + rc() * 0.3), h * (0.1 + rc() * 0.25), d * 0.5, x, h + h * 0.08, z, ry, 0, 0, 1 / 12), MS[(rc() * MS.length) | 0], true);   // il corpo sul tetto
      if (rc() < 0.3) add(cilindro(0.15, 0.25, 8 + rc() * 10, x + (rc() - 0.5) * w * 0.5, h + 5, z, 6), MAT.ferro, true);   // l'antenna
      if (rc() < 0.55) { const c = Math.cos(ry), s = Math.sin(ry), fh = h * (0.5 + rc() * 0.3), fw = pulisci(sposta(new THREE.PlaneGeometry(w * 0.85, fh), x + s * (d / 2 + 0.15), h * 0.08 + fh / 2, z + c * (d / 2 + 0.15), 0, ry, 0)); const uv = fw.attributes.uv, ou = rc(); for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * w / 16 + ou, uv.getY(q) * fh / 8); add(fw, luciF, true); }   // le finestre accese, verso la citta'
    };
    const vallata = (x, z) => x < -86 && Math.abs(z) < 168;   // la valle e le fabbriche: da li' il belvedere deve vedere lontano
    // il primo anello: 150-290 m, palazzi alti 25-75 m
    for (let k = 0, n = 0; k < 900 && n < (hi ? 120 : 70); k++) {
      const a = rc() * Math.PI * 2, R = 150 + rc() * 140, x = Math.cos(a) * R, z = 10 + Math.sin(a) * R;
      if (!libereSfondo(x, z) || vallata(x, z)) continue;
      palazzone(x, z, 12 + rc() * 16, 10 + rc() * 12, 25 + rc() * 50); n++;
    }
    // il secondo anello: 300-420 m, le torri; a ovest stanno dietro le ciminiere
    for (let k = 0, n = 0; k < 900 && n < (hi ? 70 : 40); k++) {
      const a = rc() * Math.PI * 2, R = 300 + rc() * 120, x = Math.cos(a) * R, z = 10 + Math.sin(a) * R;
      if (Math.abs(x) > 440 || Math.abs(z - 10) > 440) continue;
      if (vallata(x, z) && x > -345) continue;
      palazzone(x, z, 16 + rc() * 22, 14 + rc() * 18, 45 + rc() * 80); n++;
    }
    // le due ali della valle, a nord e a sud del belvedere: capannoni e case basse fino all'orizzonte, dove prima c'era il vuoto
    for (let k = 0, n = 0; k < 600 && n < (hi ? 70 : 40); k++) {
      const x = -90 - rc() * 260, z = (rc() < 0.5 ? -1 : 1) * (150 + rc() * 120);
      const w = 10 + rc() * 22, d = 8 + rc() * 16, h = 6 + rc() * 14 + Math.max(0, (-x - 150) * 0.12);
      add(scatola(w, h + 16, d, x, -14 + (h - 16) / 2, z, rc() * 0.5, 0, 0, 1 / 12), rc() < 0.5 ? MAT.fabbrica : MAT.cem2, true);
      add(scatola(w + 0.5, 0.7, d + 0.5, x, -14 + h, z, 0), MAT.buio, true);
      if (rc() < 0.18) { const hc = 40 + rc() * 50; add(cilindro(1.8, 2.8, hc, x, -14 + hc / 2, z + d, 12), MAT.cem, true); fumiS.push(new THREE.Vector3(x, -14 + hc + 1, z + d)); }
      n++;
    }
    C3.chiudi(g, false).forEach(m => ostacoli.push(m));
  });
  gabbia(-228, -150, 0.5, 80, 44, 50, 0.35, true); teschio(-150, 115, 2.0, 12, 0.4, true);
  gabbia(40, -150, -0.3, 80, 44, 50, 0.4, true); teschio(-60, -140, 0.6, 13, 0.45, true);
  await tick();

  /* ---- fondere tutto, le sagome e le macerie a istanze ---- */
  /* ---- il mercato: le bancarelle abbandonate, le casse, i manifesti, i cavi ---- */
  /* la bancarella: quattro pali, il banco col telo, il tendone a righe inclinato col bordo a festoni,
     le cassette di frutta marcita, una lampadina appesa sotto. Davanti (verso +z locale) la strada. */
  const tendoni = ['#9a1a22', '#1a5a6a', '#6a1a5a', '#2a5a2a', '#a8661a'].map((cc, i) => new THREE.MeshStandardMaterial({ map: tendone(7300 + i, cc), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
  const frutta = [0x8a2a14, 0x6a7a1a, 0xa8661a, 0x5a1a3a].map(cc => new THREE.MeshStandardMaterial({ color: cc, roughness: 0.7 }));
  const panno = new THREE.MeshStandardMaterial({ color: 0x3a1418, roughness: 1 });
  const lampadine = [];   // le lampadine nude: sotto i tendoni e sui fili
  const bancarella = (x, z, ry) => {
    const c = Math.cos(ry), sn = Math.sin(ry), P = (lx, lz) => [x + c * lx + sn * lz, z - sn * lx + c * lz];
    for (const [a, b, hh] of [[-1.3, -0.7, 2.5], [1.3, -0.7, 2.5], [-1.3, 0.7, 2.1], [1.3, 0.7, 2.1]]) { const [px, pz] = P(a, b); add(cilindro(0.035, 0.035, hh, px, hh / 2, pz, 6), MAT.ferro); }
    { const [px, pz] = P(0, 0.05); add(scatola(2.6, 0.08, 1.3, px, 0.9, pz, ry), MAT.legno); const [qx, qz] = P(0, 0.66); add(scatola(2.6, 0.82, 0.04, qx, 0.48, qz, ry), panno); }
    { const [px, pz] = P(0, 0); add(pulisci(sposta(new THREE.PlaneGeometry(2.9, 1.75), px, 2.33, pz, -Math.PI / 2 + 0.24, ry, 0)), tendoni[(r() * tendoni.length) | 0]); }   // il tendone, inclinato verso la strada
    { const tm = tendoni[(r() * tendoni.length) | 0], [px, pz] = P(0, 0.86); const fe = new THREE.PlaneGeometry(2.9, 0.42); const uv = fe.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setY(q, uv.getY(q) * 0.3); add(pulisci(sposta(fe, px, 1.98, pz, 0, ry, 0)), tm); }   // il bordo a festoni
    for (let k = 0; k < 4; k++) { const lx = -0.95 + k * 0.63, [px, pz] = P(lx, 0.1); add(scatola(0.52, 0.2, 0.42, px, 1.04, pz, ry + (r() - 0.5) * 0.2), MAT.legno); for (let q = 0; q < 5; q++) { const [fx, fz] = P(lx + (r() - 0.5) * 0.34, 0.1 + (r() - 0.5) * 0.26); add(pulisci(sposta(new THREE.IcosahedronGeometry(0.06 + r() * 0.03, 0), fx, 1.17, fz)), frutta[k % frutta.length]); } }   // le cassette
    for (let k = 0; k < 2; k++) { const [px, pz] = P((r() - 0.5) * 2.6, -1.0 - r() * 0.3); add(scatola(0.5, 0.35, 0.4, px, 0.18, pz, ry + r()), MAT.legno); }
    if (r() < 0.75) { const [px, pz] = P(r() - 0.5, 0); add(cilindro(0.006, 0.006, 0.5, px, 1.97, pz, 4), MAT.buio); lampadine.push([px, 1.68, pz]); }
    const [cx, cz] = P(0, 0); colliders.push({ x: cx, z: cz, w: Math.abs(c) * 2.8 + Math.abs(sn) * 1.6, d: Math.abs(sn) * 2.8 + Math.abs(c) * 1.6 });
  };
  // i fili di lampadine fra le case: una catenaria con le lampadine appese
  const filoLuci = (a, b, cad, passo = 0.9) => { const m = a.clone().lerp(b, 0.5); m.y -= cad; add(tubo([a, m, b], 0.012, 14, 3), MAT.buio); const n = Math.max(2, Math.round(a.distanceTo(b) / passo)); for (let i = 1; i < n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= cad * 4 * t * (1 - t) + 0.08; lampadine.push([p.x, p.y, p.z]); } };
  [[-55, 40.2, 0], [-50.5, 40.2, 0], [-46, 40.2, 0], [-41.5, 40.2, 0], [-56.2, 45.4, Math.PI], [-46, 45.4, Math.PI], [-35.5, 45.4, Math.PI]].forEach(([x, z, ry]) => bancarella(x, z, ry));
  auto(-33.5, 41.5, 1.3); mucchio(-56, 24.5, 5, 1.0);
  for (let z = 6; z < 47; z += 2.1) for (const [xw, ry] of [[-40.47, Math.PI / 2], [-35.53, -Math.PI / 2], [-54.47, Math.PI / 2], [-49.53, -Math.PI / 2]]) { if (r() < 0.45) continue; if (z > 21.5 && z < 27.5) continue; if (z > 37.5) continue; manif(xw, 1.4 + r() * 1.6, z, ry, (r() * 4) | 0, 0.8 + r() * 0.6); }
  for (let x = -56.5; x < -32; x += 3.6) filoLuci(new THREE.Vector3(x, 5.4, 38.1), new THREE.Vector3(x + (r() - 0.5) * 2.5, 5.4, 47.9), 1.0);   // sopra la piazzetta del mercato
  for (let z = 9; z < 37; z += 4.5) { if (z > 20.5 && z < 28.5) continue; filoLuci(new THREE.Vector3(-40.45, 5.6, z), new THREE.Vector3(-35.55, 5.6, z + 1.2), 0.5); filoLuci(new THREE.Vector3(-54.45, 5.6, z + 2), new THREE.Vector3(-49.55, 5.6, z + 0.8), 0.5); }
  for (let z = 8; z < 47; z += 3 + r() * 3) { cavo(new THREE.Vector3(-40.5, 6 + r() * 8, z), new THREE.Vector3(-35.5, 6 + r() * 8, z + (r() - 0.5) * 2), 0.4 + r()); cavo(new THREE.Vector3(-54.5, 6 + r() * 8, z), new THREE.Vector3(-49.5, 6 + r() * 8, z + (r() - 0.5) * 2), 0.4 + r()); }
  for (let k = 0; k < 10; k++) pozza(-56 + r() * 24, 6 + r() * 40, 0.4 + r() * 1.1);
  for (let k = 0; k < 14; k++) { const [a, b, c2, d] = MERCATO[(r() * 4) | 0]; detriti.push([a + 0.8 + r() * (b - a - 1.6), c2 + 1 + r() * (d - c2 - 2), 0.25 + r() * 0.5]); }
  for (let k = 0; k < 8; k++) { const [a, b, c2, d] = MERCATO[(r() * 4) | 0], x = a + 1 + r() * (b - a - 2), z = c2 + 1 + r() * (d - c2 - 2); if (!colliders.some(cc => Math.abs(cc.x - x) < cc.w / 2 + 0.6 && Math.abs(cc.z - z) < cc.d / 2 + 0.6)) sagoma(x, z, r() * 6.28, false); }

  /* ======================= IL QUARTIERE DEI NEON: i palazzi, le insegne, le luci ======================= */
  const NEON = atlanteNeon();
  const neonM = new THREE.MeshBasicMaterial({ map: NEON.t, transparent: true, depthWrite: false, toneMapped: false }), neonG = neonM.clone();   // neonG: le insegne col contatto che salta
  const insegne = [];   // dove sono e di che colore: le luci vere vanno alle piu' vicine
  // un lotto e' libero se nessun punto dentro tocca una strada, una piazza, un vicolo
  const lottoLibero = (x0, x1, z0, z1) => { const nx = Math.max(2, Math.ceil((x1 - x0) / 1.1)), nz = Math.max(2, Math.ceil((z1 - z0) / 1.1)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (dentro(x0 + 0.25 + (x1 - x0 - 0.5) * i / nx, z0 + 0.25 + (z1 - z0 - 0.5) * j / nz)) return false; return true; };
  const fronti = [];
  const palazzoCitta = (cx, cz, w, d, ry) => {
    const alto = r() < 0.18, h = alto ? 26 + r() * 16 : 10 + r() * 14, tipo = r() < 0.38 ? 'blocco' : r() < 0.62 ? 'cyber' : 'vicolo';
    const rotto = !alto && r() < 0.12;
    // niente palazzi davanti o dentro il palazzo dello schermo: coprirebbero il video
    { const c = Math.cos(ry), s = Math.sin(ry); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const lx = a * w / 2, lz = b * d / 2, px = cx + c * lx + s * lz, pz = cz - s * lx + c * lz; if (px > 12 && px < 36 && pz > -21 && pz < 21) return; } }
    if (edificio(cx, cz, w, d, h, ry, MAT[tipo], { rotto, fronte: hi || r() < 0.4 }) === false) return;
    fronti.push({ x: cx + Math.sin(ry) * d / 2, z: cz + Math.cos(ry) * d / 2, ry, w, h, d, rotto });
  };
  // una fila di palazzi lungo un lato della strada: lotti di 6-11 m; se un lotto tocca un'altra strada si accorcia o si divide
  const filaCitta = (lato, s0, s1, linea) => {
    const prova = (a, b) => {
      const L = b - a, m = (a + b) / 2;
      for (let D = 12; D >= 3; D -= 1.5) {
        let q;
        if (lato === 'S') q = [a, b, linea - D, linea, m, linea - D / 2, 0];
        else if (lato === 'N') q = [a, b, linea, linea + D, m, linea + D / 2, Math.PI];
        else if (lato === 'O') q = [linea - D, linea, a, b, linea - D / 2, m, Math.PI / 2];
        else q = [linea, linea + D, a, b, linea + D / 2, m, -Math.PI / 2];
        if (lottoLibero(q[0], q[1], q[2], q[3])) { palazzoCitta(q[4], q[5], L, D, q[6]); return; }
      }
      if (L > 5) { prova(a, m); prova(m, b); }
    };
    let a = s0; while (a < s1 - 0.5) { const L = Math.min(s1 - a, 6 + r() * 5); prova(a, a + L); a += L; }
  };
  CITTA.forEach(([a, b, c, d]) => { filaCitta('S', a - 9, b + 9, c); filaCitta('N', a - 9, b + 9, d); filaCitta('O', c - 9, d + 9, a); filaCitta('E', c - 9, d + 9, b); });
  // le insegne: sopra le serrande (in orizzontale) o a bandiera sullo spigolo (in verticale)
  const cellaUV = (geo, cel) => { const uv = geo.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, (cel.x0 + uv.getX(q) * cel.w) / 1024, 1 - (cel.y0 + (1 - uv.getY(q)) * cel.h) / 1024); return geo; };
  const NO = NEON.celle.filter(cc => !cc.vert), NV = NEON.celle.filter(cc => cc.vert);
  fronti.forEach(F => {
    if (r() < 0.22) return;
    const c = Math.cos(F.ry), sn = Math.sin(F.ry), lungo = (o, fuori, y) => [F.x + c * o + sn * fuori, y, F.z - sn * o + c * fuori];
    const mt = r() < 0.18 ? neonG : neonM;
    if (r() < 0.6) {
      const cel = NO[(r() * NO.length) | 0], sw = Math.min(F.w * 0.78, 4.6), sh = sw / 4, o = (r() - 0.5) * (F.w - sw) * 0.8, y = 3.3 + r() * 0.5;
      const [px, py, pz] = lungo(o, 0.2, y);
      add(scatola(sw + 0.2, sh + 0.16, 0.12, ...lungo(o, 0.09, y), F.ry), MAT.ferro);   // la cassetta dietro le lettere
      add(pulisci(sposta(cellaUV(new THREE.PlaneGeometry(sw, sh), cel), px, py, pz, 0, F.ry, 0)), mt);
      insegne.push({ p: new THREE.Vector3(...lungo(o, 1.2, y)), col: new THREE.Color(cel.col), g: mt === neonG });
    } else {
      const cel = NV[(r() * NV.length) | 0], s = r() < 0.5 ? -1 : 1, o = s * (F.w / 2 - 0.7), y = 4.6 + r() * Math.min(5, F.h - 8);
      if (F.h < 9) return;
      for (const k of [0, 1]) { const [px, py, pz] = lungo(o + (k ? -0.012 : 0.012) * s, 0.78, y); add(pulisci(sposta(cellaUV(new THREE.PlaneGeometry(0.85, 1.7), cel), px, py, pz, 0, F.ry + (k ? -Math.PI / 2 : Math.PI / 2), 0)), mt); }
      add(scatola(0.06, 0.06, 0.4, ...lungo(o, 0.2, y + 0.6), F.ry), MAT.ferro); add(scatola(0.06, 0.06, 0.4, ...lungo(o, 0.2, y - 0.6), F.ry), MAT.ferro);
      insegne.push({ p: new THREE.Vector3(...lungo(o, 1.4, y)), col: new THREE.Color(cel.col), g: mt === neonG });
    }
  });
  // via del cortile e la via bassa: i fili di lampadine da una casa all'altra; i cavi sopra i viali
  for (let x = 9; x < 61; x += 4 + r() * 2) filoLuci(new THREE.Vector3(x, 6 + r(), 47.05), new THREE.Vector3(x + (r() - 0.5) * 3, 6 + r(), 52.95), 0.9);
  for (let x = 21; x < 61; x += 5 + r() * 3) filoLuci(new THREE.Vector3(x, 5.5 + r(), 28.05), new THREE.Vector3(x + (r() - 0.5) * 3, 5.5 + r(), 32.95), 0.7);
  for (let z = 30; z < 74; z += 3 + r() * 3) { cavo(new THREE.Vector3(36.05, 7 + r() * 8, z), new THREE.Vector3(40.95, 7 + r() * 8, z + (r() - 0.5) * 2), 0.4 + r()); cavo(new THREE.Vector3(57.05, 7 + r() * 8, z), new THREE.Vector3(61.95, 7 + r() * 8, z + (r() - 0.5) * 2), 0.4 + r()); }
  for (let z = 14; z < 46; z += 3 + r() * 3) cavo(new THREE.Vector3(15.55, 6 + r() * 7, z), new THREE.Vector3(19.45, 6 + r() * 7, z + (r() - 0.5) * 2), 0.3 + r() * 0.6);
  // LA PIAZZA DEI NEON: la fontana secca al centro, le panchine, il chiosco, i fili di luce a raggiera
  { const fx = 49, fz = 61;
    add(cilindro(3.2, 3.4, 0.7, fx, 0.35, fz, 32), MAT.pietra); add(cilindro(2.8, 2.8, 0.1, fx, 0.66, fz, 32), MAT.buio); add(cilindro(0.5, 0.7, 2.2, fx, 1.5, fz, 16), MAT.pietra); add(cilindro(1.3, 0.4, 0.4, fx, 2.7, fz, 20), MAT.pietra);
    add(pulisci(sposta(new THREE.CircleGeometry(2.75, 32), fx, 0.62, fz, -Math.PI / 2)), MAT.pozza);   // l'acqua nera rimasta sul fondo
    colliders.push({ x: fx, z: fz, w: 6.6, d: 6.6 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; const ex = fx + Math.cos(a) * 7.4, ez = fz + Math.sin(a) * 7.4; filoLuci(new THREE.Vector3(fx, 7.5, fz), new THREE.Vector3(ex, 5.2, ez), 0.6, 1.1); add(cilindro(0.05, 0.06, 5.3, ex, 2.65, ez, 6), MAT.ferro); colliders.push({ x: ex, z: ez, w: 0.3, d: 0.3 }); }
    add(cilindro(0.08, 0.08, 7.6, fx, 3.8, fz, 8), MAT.ferro);
    [[43.5, 55, 0.4], [54.5, 55.5, -0.5], [43, 67, 2.6], [55, 67, -2.5]].forEach(([x, z, ry]) => { add(scatola(1.8, 0.08, 0.5, x, 0.5, z, ry), MAT.legno); add(scatola(1.8, 0.5, 0.06, x - Math.sin(ry) * 0.24, 0.8, z - Math.cos(ry) * 0.24, ry), MAT.legno); add(scatola(0.08, 0.5, 0.45, x, 0.25, z, ry), MAT.ferro); colliders.push({ x, z, w: 1.6, d: 1.6 }); });
    // il chiosco dei giornali, chiuso, coi giornali vecchi incollati
    add(scatola(2.4, 2.6, 2, 44.5, 1.3, 63, 0.2, 0, 0, 1 / 4), MAT.ferroR); add(scatola(2.9, 0.15, 2.5, 44.5, 2.68, 63, 0.2), MAT.ferro);
    for (let k = 0; k < 3; k++) manif(44.5 + Math.cos(0.2) * (k - 1) * 0.75 + Math.sin(0.2) * 1.02, 1.5, 63 + Math.cos(0.2) * 1.02 - Math.sin(0.2) * (k - 1) * 0.75, 0.2, k, 0.5);
    colliders.push({ x: 44.5, z: 63, w: 2.6, d: 2.4 });
    sagoma(46.5, 57.6, 0.6, true); sagoma(51.2, 57.3, -0.4, true); sagoma(52.5, 65.5, 2.8, false);
  }
  // le auto lasciate lungo le strade, i cassonetti, i mucchi, le pozze, le macerie
  [[11, 49, 1.57], [27, 52, -1.6], [46, 48.5, 1.5], [24, 29.6, 1.6], [50, 31.6, -1.5], [38.5, 40, 0.05], [59.5, 44, 3.1], [38.6, 71, 1.6], [59.5, 60, 0.02], [17.5, 21, 3.12]].forEach(([x, z, ry]) => auto(x, z, ry));
  for (let k = 0; k < 18; k++) { const [a, b, c2, d] = CITTA[(r() * CITTA.length) | 0], x = a + 0.8 + r() * (b - a - 1.6), z = c2 + 0.8 + r() * (d - c2 - 1.6); pozza(x, z, 0.5 + r() * 1.3); }
  for (let k = 0; k < 9; k++) { const [a, b, c2, d] = CITTA[(r() * CITTA.length) | 0], x = a + 1 + r() * (b - a - 2), z = c2 + 1 + r() * (d - c2 - 2); if (!colliders.some(cc => Math.abs(cc.x - x) < cc.w / 2 + 1 && Math.abs(cc.z - z) < cc.d / 2 + 1)) detriti.push([x, z, 0.3 + r() * 0.5]); }
  mucchio(33.5, 30.5, 6, 1.0); mucchio(59.5, 72, 5, 1.0);
  for (let k = 0; k < 24; k++) { const F = fronti[(r() * fronti.length) | 0]; if (!F) break; const o = (r() - 0.5) * (F.w - 1.6); manif(F.x + Math.cos(F.ry) * o + Math.sin(F.ry) * 0.04, 1.4 + r() * 1.3, F.z - Math.sin(F.ry) * o + Math.cos(F.ry) * 0.04, F.ry, (r() * 4) | 0, 0.7 + r() * 0.5); }
  // tutte le macerie si urtano: non ci si passa attraverso
  detriti.forEach(([x, z, s2]) => { if (s2 >= 0.45 && dentro(x, z)) colliders.push({ x, z, w: s2 * 1.5, d: s2 * 1.5 }); });
  // le lampadine: tutte in un disegno solo
  { const bm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.073,0), bm, Math.max(1, lampadine.length)), m4 = new THREE.Matrix4(), cc = new THREE.Color();
    lampadine.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); im.setMatrixAt(i, m4); const v = r(); cc.setHex(v < 0.72 ? 0xffc47a : v < 0.84 ? 0xff4a3a : v < 0.93 ? 0x5ae0ff : 0xff5ad0).multiplyScalar(2.2); im.setColorAt(i, cc); });
    im.count = lampadine.length; im.raycast = () => { }; g.add(im); }
  /* ======================= LE PORTE DELLE CASE: le stanze corrotte =======================
     Il piano terra di tanti palazzi ha una porta chiusa sulla strada, con una luce rossa che filtra da sotto.
     Dentro non c'e' una stanza di "fuori": col caricamento si entra in una stanza del sito, rivista
     corrotta e vuota, senza nessuno (main.js, ctx.entraCorrotta). Si esce dalla stessa porta e si torna qui. */
  const lumiCase = [], luceCasa = new THREE.PointLight(0xffc080, 0, 9, 1.5); let casaQui = null; const PORTE = []; window.__case = PORTE;
  {
    const antaM = new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.7, metalness: 0.1, map: null }), filoM = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
    const antaG = new THREE.BoxGeometry(1.18, 2.2, 0.06);    // la stanza del sito dietro ogni porta: la cucina, il cinema, la cameretta, la mostra, la stanza del live
    const DIETRO = ['chi', 'visual', 'cosmo', 'illustrazioni', 'live'];
    const quanti = { 0: hi ? 14 : 9 }; quanti[YE] = hi ? 6 : 4;
    const fatti = { 0: 0 }; fatti[YE] = 0;
    const ok = k => { const [fx, fz] = k.loc(0, k.d / 2 + 1.1); return dentro(fx, fz) && Math.abs(terra(fx, fz) - k.y0) <= 0.3; };
    candCase.filter(ok).sort((a, b) => Math.hypot(a.x, a.z - 10) - Math.hypot(b.x, b.z - 10)).forEach(k => {
      if (fatti[k.y0] >= quanti[k.y0] || PORTE.some(o => Math.hypot(o.x - k.x, o.z - k.z) < 8.5)) return;
      const { loc, ry, y0, d } = k;
      const box = (bw, bh, bd, lx, y, lz, m) => { const [px, pz] = loc(lx, lz); add(scatola(bw, bh, bd, px, y0 + y, pz, ry, 0, 0, 1 / 3), m); };
      // lo stipite di legno, l'architrave, il gradino, il filo di luce rossa sotto la porta
      box(0.1, 2.35, 0.14, -0.67, 1.175, d / 2 + 0.07, MAT.legno); box(0.1, 2.35, 0.14, 0.67, 1.175, d / 2 + 0.07, MAT.legno); box(1.44, 0.12, 0.14, 0, 2.3, d / 2 + 0.07, MAT.legno); box(1.5, 0.08, 0.5, 0, 0.04, d / 2 + 0.3, MAT.cem2);
      box(1.16, 0.04, 0.02, 0, 0.1, d / 2 + 0.035, filoM);
      // la lampadina rossa sopra la porta, nella sua gabbia, e l'alone che fa a terra
      box(0.2, 0.09, 0.09, 0, 2.55, d / 2 + 0.06, filoM); box(0.26, 0.02, 0.14, 0, 2.61, d / 2 + 0.07, MAT.ferro);      // l'anta chiusa: e' lei che si tocca
      const anta = new THREE.Mesh(antaG, antaM); { const [px, pz] = loc(0, d / 2 + 0.02); anta.position.set(px, y0 + 1.21, pz); } anta.rotation.y = ry; g.add(anta);
      const maniglia = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), MAT.ferro); maniglia.position.set(-0.46, 0, 0.05); anta.add(maniglia);
      const id = DIETRO[PORTE.length % DIETRO.length], [pfx, pfz] = loc(0, d / 2 + 1.6);
      const porta = { x: k.x, z: k.z, y0, ry, loc, id, anta, porta: { x: pfx, z: pfz } };
      PORTE.push(porta); fatti[y0]++;
      interact.push({ mesh: anta, label: 'la porta · entra', view: {}, action: () => {
        // si torna qui: davanti alla porta, con la strada davanti
        const p = g.localToWorld(new THREE.Vector3(pfx, y0 + 1.6, pfz));
        if (ctx.entraCorrotta) ctx.entraCorrotta(id, { pos: p.toArray(), yaw: Math.atan2(-k.s, -k.c), pitch: 0 });
      } });
    });
  }
  /* NIENTE MURI INVISIBILI: si scandisce la pianta a mezzo metro; dove si cammina e accanto non si puo'
     (e li' non c'e' un palazzo o un ostacolo vero), quello era un muro invisibile. Al suo posto una
     recinzione vera: il new jersey di cemento, la rete, il filo spinato, e ogni tanto il cartello che spiega.
     Le stesse linee vanno sulla mappa (`bordi`). */
  const bordi = [];
  {
    // la valle della Edward: si cammina dappertutto fra i palazzi (che diventano ostacoli veri), non solo sulle strade
    impronte.forEach(o => { if (o.x < -99 && o.x > -193 && Math.abs(o.z) < 47 && Math.abs(o.s) < 0.01 && !CASE.some(k => k.x === o.x && k.z === o.z)) colliders.push({ x: o.x, z: o.z, w: o.w, d: o.d }); });
    EDWARD.push([-192.5, -100, -46, 46]);
    const SB = 0.5, bx0 = -241, bx1 = 66, bz0 = -50, bz1 = 80, NI = Math.round((bx1 - bx0) / SB), NJ = Math.round((bz1 - bz0) / SB);
    const W = new Uint8Array(NI * NJ);
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) W[j * NI + i] = dentro(bx0 + (i + 0.5) * SB, bz0 + (j + 0.5) * SB) ? 1 : 0;
    const pieno = (x, z) => impronte.some(o => { const dx = x - o.x, dz = z - o.z; return Math.abs(o.c * dx - o.s * dz) < o.w / 2 + 0.3 && Math.abs(o.s * dx + o.c * dz) < o.d / 2 + 0.3; }) || colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.3 && Math.abs(z - c.z) < c.d / 2 + 0.3);
    const chiuso = (x, z, dx, dz) => { for (let q = 1; q <= 4; q++) if (pieno(x + dx * (q * 0.5), z + dz * (q * 0.5))) return true; return false; };   // un palazzo o un ostacolo entro 2 m: e' un marciapiede, non il bordo del mondo
    const vert = new Map(), oriz = new Map();   // i lati liberi: chiave la linea, valore le celle lungo la linea
    const metti = (mp, k, v, lato) => { let a = mp.get(k); if (!a) mp.set(k, a = []); a.push([v, lato]); };
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
      if (!W[j * NI + i]) continue;
      const cx = bx0 + (i + 0.5) * SB, cz = bz0 + (j + 0.5) * SB;
      if (inRampa(cx, cz) || (Math.abs(cx) < 17 && cz < -13 && cz > -42) || (cx > -64.5 && cx < -57)) continue;   // la rampa, la chiesa, il belvedere: li' ci sono gia' i parapetti e i muri veri
      if (i + 1 < NI && !W[j * NI + i + 1] && !chiuso(cx, cz, 1, 0)) metti(vert, i + 1, j, 1);
      if (i > 0 && !W[j * NI + i - 1] && !chiuso(cx, cz, -1, 0)) metti(vert, i, j, -1);
      if (j + 1 < NJ && !W[(j + 1) * NI + i] && !chiuso(cx, cz, 0, 1)) metti(oriz, j + 1, i, 1);
      if (j > 0 && !W[(j - 1) * NI + i] && !chiuso(cx, cz, 0, -1)) metti(oriz, j, i, -1);
    }
    const unisci = (mp, verticale) => mp.forEach((celle, k) => {
      celle.sort((a, b) => a[0] - b[0]);
      let a0 = celle[0][0], prec = a0, lato = celle[0][1];
      const chiudiRun = (a, b, l) => { if (b - a + 1 < 3) return; const p = bx0 + k * SB, q0 = (verticale ? bz0 : bx0) + a * SB, q1 = (verticale ? bz0 : bx0) + (b + 1) * SB; bordi.push(verticale ? { x0: bz0 === bz0 ? p : p, z0: q0, x1: p, z1: q1, lato: l } : { x0: q0, z0: bz0 + k * SB, x1: q1, z1: bz0 + k * SB, lato: l }); };
      for (let q = 1; q < celle.length; q++) { const [v, l] = celle[q]; if (v === prec + 1 && l === lato) { prec = v; continue; } chiudiRun(a0, prec, lato); a0 = prec = v; lato = l; }
      chiudiRun(a0, prec, lato);
    });
    unisci(vert, true); unisci(oriz, false);
    // la rete: una tela sola, a rombi, col filo che luccica
    const reteT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'); f.strokeStyle = 'rgba(150,150,140,.95)'; f.lineWidth = 2; for (let k = -64; k < 128; k += 16) { f.beginPath(); f.moveTo(k, 0); f.lineTo(k + 64, 64); f.stroke(); f.beginPath(); f.moveTo(k + 64, 0); f.lineTo(k, 64); f.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const reteM = new THREE.MeshStandardMaterial({ map: reteT, alphaTest: 0.35, transparent: false, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5 });
    const cartT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const f = c.getContext('2d'); f.fillStyle = '#d8c8a0'; f.fillRect(0, 0, 256, 128); f.fillStyle = '#a01a12'; f.fillRect(0, 0, 256, 30); f.fillStyle = '#fff'; f.font = 'bold 20px Arial'; f.textAlign = 'center'; f.fillText('ZONA ROSSA', 128, 22); f.fillStyle = '#201010'; f.font = 'bold 15px Arial'; f.fillText("OLTRE QUESTA RETE", 128, 58); f.fillText("L'OCCHIO NON VEDE", 128, 80); f.font = '12px Arial'; f.fillText('non c\'è più niente. tornate indietro', 128, 108); for (let k = 0; k < 220; k++) { f.fillStyle = `rgba(90,50,20,${Math.random() * 0.25})`; f.fillRect(Math.random() * 256, Math.random() * 128, 2 + Math.random() * 8, 1 + Math.random() * 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const cartM = new THREE.MeshStandardMaterial({ map: cartT, roughness: 0.8, side: THREE.DoubleSide });
    let cartello = 0;
    bordi.forEach(b => {
      const L = Math.hypot(b.x1 - b.x0, b.z1 - b.z0), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, lungoX = b.z0 === b.z1, ry = lungoX ? 0 : Math.PI / 2;
      const y = terra(cx - (lungoX ? 0 : b.lato * 0.3), cz - (lungoX ? b.lato * 0.3 : 0));   // la quota del lato dove si cammina
      add(scatola(lungoX ? L : 0.45, 0.8, lungoX ? 0.45 : L, cx, y + 0.4, cz, 0, 0, 0, 1 / 3), MAT.cem);
      for (let s = 0; s <= L + 0.01; s += 2.5) { const px = lungoX ? b.x0 + Math.min(s, L) : b.x0, pz = lungoX ? b.z0 : b.z0 + Math.min(s, L); add(cilindro(0.045, 0.045, 2.0, px, y + 1.8, pz, 6), MAT.ferro); }
      const rete = pulisci(new THREE.PlaneGeometry(L, 1.6).rotateY(ry).translate(cx, y + 1.6, cz)); const uv = rete.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * L / 1.2, uv.getY(q) * 1.6 / 1.2); add(rete, reteM);
      add(cilindro(0.02, 0.02, L, cx, y + 2.65, cz, 4, lungoX ? 0 : Math.PI / 2, 0, lungoX ? Math.PI / 2 : 0), MAT.ferro);
      cartello -= L; if (cartello <= 0 && L > 3) { cartello = 22; const cp = pulisci(new THREE.PlaneGeometry(1.1, 0.55).rotateY(ry + (b.lato > 0 ? Math.PI : 0) + (lungoX ? 0 : 0)).translate(cx - (lungoX ? 0 : b.lato * 0.26), y + 1.5, cz - (lungoX ? b.lato * 0.26 : 0))); add(cp, cartM); }
    });
  }
  // le cose che si rompono (rovine.js): barili, casse, vetrine, carcasse, cavi nelle pozze, le assi sulle porte della fabbrica
  const RV = rovine({ g, colliders, ostacoli, dentro, libero, terra, E, A, COLORI, hi, telefono: !hi, aloneT: T.alone, impronte, zone: [...EDWARD, ...CITTA, ...MERCATO],
    premio: (x, z, n) => MV && MV.lasciaTesta(x, z, n), colpi: () => { const a = A.armi && A.armi.pistola; if (a) { a.scorta = (a.scorta || 0) + 8; A.hud && A.hud(); } }, say: t => say(t),
    assi: [[-192, 30, 4, false], [-221, 29, 2, true]] });
  // le auto ferme: le InstancedMesh (la vernice coi colori per istanza, la ruggine, le gomme, i vetri, i fanali) e il loro posto in RV
  {
    const F = formaAuto(), n = AUTO_F.length, fatte = [], m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3(1, 1, 1), cc = new THREE.Color();
    const fai = (geo, mat, chi) => { const lista = AUTO_F.filter(chi), im = new THREE.InstancedMesh(geo, mat, Math.max(1, lista.length)); im.count = lista.length; im.castShadow = hi; im.receiveShadow = hi; lista.forEach((a, i) => { (a.istanze || (a.istanze = [])).push([im, i]); m4.compose(v4.set(a.x, a.y - a.basso, a.z), q4.setFromEuler(e4.set(0, a.ry, a.basso, 'YXZ')), s4); im.setMatrixAt(i, m4); if (mat === verniceM) im.setColorAt(i, cc.setHex(a.colore)); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); g.add(im); fatte.push(im); im.userData.lista = lista; return im; };
    fai(F.vernice, verniceM, a => !a.rug); fai(F.vernice.clone(), MAT.rug, a => a.rug); fai(F.gomma, gommaM, () => true); fai(F.vetro, vetroA, () => true); fai(F.fanB, fanaleB, () => true); fai(F.fanR, fanaleR, () => true);
    const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    AUTO_F.forEach(a => { a.nascondi = () => a.istanze.forEach(([im, i]) => { im.setMatrixAt(i, ZERO); im.instanceMatrix.needsUpdate = true; }); });
    RV.autoFerme(AUTO_F, fatte);
    window.__autoF = n;
  }
  const tessere = C.chiudi(g, hi);
  const vistaCitta=creaVista(tessere,hi);
  tessere.forEach(m => { ostacoli.push(m); if (!m.material.transparent && !m.userData.lontano) vista.push(m); });
  const ist = (geo, m2, lista, conv, ombra) => { if (!lista.length) return null; const im = new THREE.InstancedMesh(geo, m2, lista.length); lista.forEach((x, i) => im.setMatrixAt(i, conv(x))); im.castShadow = hi && ombra; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); return im; };
  /* LE MARGHERITE MORTE: erano il 75% dei triangoli di ogni fotogramma (12 mila l'una, coi vertici ripetuti per ogni
     triangolo, tutte disegnate appena una era in vista). Ora i vertici sono condivisi (stessa forma, due volte e mezzo
     meno vertici) e da lontano, dove non si vedono, niente dita e costole: ogni tanto si guarda chi e' vicino e chi no */
  const mortiLod = [];
  // Mantieni posa e proporzioni a distanza usando un solido per osso.
  const ombraCorpi=new THREE.MeshStandardMaterial({color:0x211c23,roughness:.88});
  function sagomaCorpo(o){
    const ge=o.geometry;
    if(!ge.boundingBox)ge.computeBoundingBox();
    const centro=ge.boundingBox.getCenter(new THREE.Vector3()),d=ge.boundingBox.getSize(new THREE.Vector3());
    return new THREE.IcosahedronGeometry(1,0).scale(d.x*.51,d.y*.51,d.z*.51)
      .translate(centro.x,centro.y,centro.z).applyMatrix4(o.matrixWorld);
  }
  const fondi = geos => { const indice = geos.every(q => q.index); const pr = geos.map(q => { if (!indice) return pulisci(q); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k); q.morphAttributes = {}; q.clearGroups(); return q; }); const m2 = mergeGeometries(pr); pr.forEach(q => q.dispose()); return m2; };
  Object.keys(morti).forEach((posa, pi) => {
    const lista = morti[posa]; if (!lista.length) return;
    const n = cadavere(9900 + pi, posa, { ombre: false }); n.g.updateMatrixWorld(true);
    const piccoli = new Set(n.dettagli || []), per = new Map();
    n.g.traverse(o => { if (o.isMesh && o.visible) { const k2 = o.material.uuid; if (!per.has(k2)) per.set(k2, { mat: o.material, tutti: [], senza: [] }); const e = per.get(k2), q = o.geometry.clone().applyMatrix4(o.matrixWorld); e.tutti.push(q); if (!piccoli.has(o)) e.senza.push(sagomaCorpo(o)); } });
    const pos = lista.map(m2 => new THREE.Vector3().setFromMatrixPosition(m2));
    per.forEach(e => {
      const fai = (geos,mat) => { if (!geos.length) return null; const im = new THREE.InstancedMesh(fondi(geos), mat, lista.length); im.castShadow = hi && mat!==ombraCorpi; im.receiveShadow = true; im.count = 0; im.visible = false; g.add(im); return im; };
      mortiLod.push({ lista, pos, vicino: fai(e.tutti,e.mat), lontano: fai(e.senza,ombraCorpi) });
    });
  });
  const mortiT = { t: 0, x: 1e9, z: 1e9 };
  const aggiornaMorti = (cam, subito) => {
    if (!subito && Math.abs(cam.x - mortiT.x) < .85 && Math.abs(cam.z - mortiT.z) < .85) return; mortiT.x = cam.x; mortiT.z = cam.z;
    for (const L of mortiLod) {
      let nv = 0, nl = 0;
      L.lista.forEach((m2, i) => { const d=Math.hypot(L.pos[i].x-cam.x,L.pos[i].z-cam.z);
        if(d>(hi?42:30))return;
        const vicino=d<(hi?5.3:3.6);
        if(!vicino&&!L.lontano)return;
        if (vicino) L.vicino.setMatrixAt(nv++, m2); else L.lontano.setMatrixAt(nl++, m2); });
      for (const [im, c] of [[L.vicino, nv], [L.lontano, nl]]) { if (!im) continue; im.count = c; im.visible = c > 0; im.instanceMatrix.needsUpdate = true; if (c) im.computeBoundingSphere(); }
    }
  };
  aggiornaMorti({ x: 0, z: 50 }, true);
  ist(new THREE.IcosahedronGeometry(1, 0), MAT.cem2, detriti.flatMap(([x, z, s2]) => Array.from({ length: 4 }, () => [x + (r() - 0.5) * s2 * 2, z + (r() - 0.5) * s2 * 2, s2 * (0.25 + r() * 0.5)])), ([x, z, s2]) => new THREE.Matrix4().compose(new THREE.Vector3(x, terra(x, z) + s2 * 0.25, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 3, r() * 3, r() * 3)), new THREE.Vector3(s2 * (1 + r()), s2 * (0.45 + r() * 0.45), s2 * (1 + r()))), true);
  await tick();

  /* ======================= IL CIELO: nuvole vive, il tramonto, l'Occhio ======================= */
  const OCCHIO = new THREE.Vector3(0.22, 0.86, -1).normalize();   // alto (40 gradi): si vede da ogni strada, sopra i palazzi
  const SOLE = new THREE.Vector3(-0.93, 0.12, 0.35).normalize();
  const cieloU = { t: { value: 0 }, disco: { value: 0 }, notte: { value: 0 }, eyeDir: { value: OCCHIO }, sunDir: { value: SOLE.clone() }, palpebra: { value: 0 }, pupilla: { value: 1 }, guarda: { value: new THREE.Vector2() }, lampo: { value: 0 }, allarme: { value: 0 } };
  const volta = new THREE.Mesh(new THREE.SphereGeometry(700, 64, 32), new THREE.ShaderMaterial({
    uniforms: cieloU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float t, disco, notte, palpebra, pupilla, lampo, allarme; uniform vec3 eyeDir, sunDir; uniform vec2 guarda; varying vec3 vP;
      float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 6; i++) { v += a * n2(p); p = m * p; a *= 0.5; } return v; }
      void main(){
        vec3 d = normalize(vP); float h = d.y; float sd = max(dot(d, sunDir), 0.0);
        // il fondo: piombo allo zenit, all'orizzonte arancio verso il sole e viola sporco dall'altra parte
        vec3 horC = mix(vec3(0.30, 0.27, 0.30), vec3(0.98, 0.52, 0.2), pow(sd, 2.5));
        vec3 col = mix(horC, mix(vec3(0.24, 0.21, 0.22), vec3(0.06, 0.065, 0.08), smoothstep(0.2, 0.85, h)), smoothstep(0.0, 0.32, h));
        if (h < 0.0) col = mix(horC * 0.8, vec3(0.1, 0.085, 0.075), smoothstep(0.0, -0.2, h));
        col += vec3(1.0, 0.62, 0.25) * pow(sd, 60.0) * 3.0 + vec3(1.0, 0.45, 0.15) * pow(sd, 8.0) * 0.5;   // il sole, basso, dietro il velo
        // le nuvole: a strati, deformate dal vento; illuminate da sotto dal sole che tramonta
        vec2 uv = d.xz / (max(h, 0.0) + 0.13) * 0.85;
        vec2 w = vec2(fbm(uv * 0.5 + vec2(t * 0.01, 0.0)), fbm(uv * 0.5 + vec2(5.2, 1.3) - t * 0.008));
        vec2 base = uv * 0.8 + w * 2.0 + vec2(t * 0.016, t * 0.005);
        float c = fbm(base), cs = fbm(base + sunDir.xz * 0.09);
        float cov = smoothstep(0.34, 0.72, c) * smoothstep(-0.02, 0.12, h);
        float luce = clamp(0.5 + (c - cs) * 7.0, 0.0, 1.0);
        vec3 nuvB = vec3(0.07, 0.065, 0.07), nuvL = mix(vec3(0.42, 0.38, 0.36), vec3(1.0, 0.55, 0.25), pow(sd, 1.6));
        vec3 nuv = mix(nuvB, nuvL, luce * (0.35 + 0.65 * pow(sd, 1.2)));
        nuv += vec3(1.0, 0.6, 0.3) * pow(sd, 10.0) * (1.0 - cov) * 0.8;   // i bordi d'oro intorno al sole
        nuv = mix(nuv, horC * 0.85, smoothstep(0.22, 0.0, h) * 0.55);
        col = mix(col, nuv, cov);
        // LA NOTTE (quando suona tg0): il cielo si spegne, le nuvole diventano nere col bordo viola, escono le stelle
        if (notte > 0.001) {
          vec3 nc = mix(vec3(0.07, 0.04, 0.08), vec3(0.005, 0.005, 0.016), smoothstep(0.0, 0.5, h));
          vec3 sc3 = floor(d * 300.0); float st = h1(sc3.xy + sc3.z * 17.31);
          nc += vec3(0.95, 0.9, 1.0) * step(0.9972, st) * (0.55 + 0.45 * sin(t * 2.5 + st * 300.0)) * smoothstep(0.03, 0.25, h) * (1.0 - cov);
          nc = mix(nc, mix(vec3(0.01, 0.008, 0.016), vec3(0.11, 0.06, 0.13), luce * 0.6), cov * 0.9);
          if (h < 0.0) nc = vec3(0.025, 0.016, 0.03);
          col = mix(col, nc, notte);
        }
        col += vec3(0.75, 0.8, 1.0) * lampo * (0.25 + cov * 0.9) * smoothstep(-0.05, 0.3, h);   // il lampo dentro le nuvole
        // L'OCCHIO: il cielo che si apre a mandorla, con le palpebre di carne fatta di nuvola
        float de = dot(d, eyeDir);
        if (de > 0.5) {
          vec3 rg = normalize(cross(vec3(0.0, 1.0, 0.0), eyeDir)), up = cross(eyeDir, rg);
          vec2 q = vec2(dot(d, rg), dot(d, up)) / de; vec2 e = q / 0.3;
          float ap = (1.0 - palpebra) * 0.55 * pow(max(0.0, 1.0 - e.x * e.x), 0.75);
          float bordo = abs(e.y) - ap, dentro = smoothstep(0.03, -0.03, bordo);
          float lid = smoothstep(0.24, 0.0, bordo) * smoothstep(1.15, 0.9, abs(e.x)) * (1.0 - dentro);
          vec3 carne = mix(vec3(0.24, 0.16, 0.14), vec3(0.5, 0.38, 0.32), fbm(vec2(e.x * 4.0, bordo * 25.0)));
          carne *= (0.72 + 0.28 * sin(bordo * 55.0 + fbm(e * 5.0) * 7.0)) * (0.6 + 0.4 * smoothstep(0.0, 0.12, bordo));
          col = mix(col, carne * (0.6 + 0.6 * nuv), lid * 0.85 * (1.0 - disco));
          vec2 ic = e - guarda * 0.18; float ri = length(ic);
          float vene = pow(fbm(e * 9.0 + 3.0), 3.0) * smoothstep(0.2, 1.0, abs(e.x));
          vec3 occ = mix(vec3(0.52, 0.47, 0.42), vec3(0.55, 0.12, 0.1), vene * 2.2 + smoothstep(0.7, 1.0, abs(e.x)) * 0.5);
          float ang = atan(ic.y, ic.x), fib = fbm(vec2(ang * 9.0, ri * 6.0));
          vec3 iri = mix(vec3(0.36, 0.44, 0.38), vec3(0.62, 0.46, 0.24), smoothstep(0.17, 0.08, ri)) * (0.6 + fib * 0.8);
          iri = mix(iri, vec3(0.75, 0.12, 0.08), allarme * 0.6);   // quando ti cercano l'iride si arrossa
          iri *= smoothstep(0.36, 0.28, ri) * 0.8 + 0.2;
          occ = mix(occ, iri, smoothstep(0.37, 0.35, ri));
          occ = mix(occ, vec3(0.01), smoothstep(0.11 * pupilla + 0.005, 0.11 * pupilla - 0.005, ri));
          occ += vec3(0.9) * smoothstep(0.06, 0.0, length(ic - vec2(-0.1, 0.12)));
          occ *= 0.55 + 0.45 * smoothstep(0.0, 0.5, ap - abs(e.y) + 0.2);
          if (disco > 0.5) { float rb = length(e); vec2 tl = floor(vec2(atan(e.y, e.x) * 6.0 + t * 1.5, rb * 14.0)); vec3 spec = vec3(0.4) + 0.6 * vec3(h1(tl), h1(tl + 3.1), h1(tl + 7.7)) * step(0.7, h1(tl + floor(t * 6.0))); occ = spec * step(rb, 0.62); dentro = step(rb, 0.62); }
          col = mix(col, occ, dentro);
          col = mix(col, nuv, cov * smoothstep(0.55, 0.85, c) * 0.85 * clamp(lid + dentro, 0.0, 1.0));
        }
        col = mix(col, mix(horC * 1.05, vec3(0.08, 0.045, 0.1), notte), smoothstep(0.08, 0.0, abs(h)) * 0.5);   // la foschia sull'orizzonte
        gl_FragColor = vec4(col, 1.0);
      }`
  })); volta.position.y = -40; volta.renderOrder = -1; volta.frustumCulled = false; g.add(volta);

  /* ======================= LA LUCE ======================= */
  const emi = new THREE.HemisphereLight(0x8a8a98, 0x3a2e26, 0.8); g.add(emi);
  const sole = new THREE.DirectionalLight(0xffa060, 2); g.add(sole, sole.target);
  if (hi) { sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); const c2 = sole.shadow.camera; c2.left = -28; c2.right = 28; c2.top = 28; c2.bottom = -28; c2.near = 5; c2.far = 220; sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.04; }
  // le ombre ferme: il centro dell'ombra va a passi di un pixel della sua mappa (sul piano visto dal sole), cosi' camminando i bordi non tremano
  const ombraX = new THREE.Vector3(), ombraY = new THREE.Vector3(), ombraP = new THREE.Vector3();
  const ombraPasso = hi ? 56 / 1024 : 0;
  const nebbia = new THREE.FogExp2(0x6a5a4e, hi ? .016 : .021);   // l'aria: le cose lontane si sciolgono nella foschia, come nella realta'
  // l'occhio ti illumina: un cono di luce pallida che ti segue
  const sguardo = new THREE.SpotLight(0xffe4cc, 3, 0, 0.07, 0.85, 0); g.add(sguardo, sguardo.target);
  // i lampioni: gialli, qualcuno rosso, qualcuno sfarfalla, qualcuno morto; le luci vere vanno ai piu' vicini
  const lampioni = [], vetroLamp = []; let ferroLamp = null;
  const lampione = (x, z, rosso, umore) => {
    const gr = new THREE.Group(); gr.position.set(x, terra(x, z), z); g.add(gr);
    // il palo, il braccio e il cappello sono dello stesso ferro: una forma sola (la stessa per tutti i lampioni), una chiamata di disegno
    gr.add(new THREE.Mesh(ferroLamp || (ferroLamp = mergeGeometries([sposta(new THREE.CylinderGeometry(0.07, 0.12, 4.6, 8), 0, 2.3, 0), sposta(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), 0.45, 4.55, 0, 0, 0, Math.PI / 2), sposta(new THREE.ConeGeometry(0.24, 0.2, 6), 0.9, 4.65, 0)].map(q => pulisci(q)))), MAT.ferro));
    const vm = new THREE.MeshStandardMaterial({ color: rosso ? 0xff8070 : 0xffe0b0, emissive: rosso ? 0xff2a16 : 0xffa848, emissiveIntensity: 2.2, toneMapped: false });
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.32, 6), vm); v.position.set(0.9, 4.4, 0); gr.add(v);
    gr.rotation.y = r() * 6.28; gr.traverse(o => { if (o.isMesh && o !== v) o.castShadow = hi; });
    const p = new THREE.Vector3(); v.getWorldPosition(p); g.worldToLocal(p);
    lampioni.push({ vm, pos: p, colore: new THREE.Color(rosso ? 0xff2a16 : 0xffa848), umore, lv: 1, t: r() * 4, giu: false });
    colliders.push({ x, z, w: 0.5, d: 0.5 });
  };
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3; lampione(Math.cos(a) * 17.5, Math.sin(a) * 17.5, i % 4 === 1, i === 5 ? 'morto' : i % 3 === 0 ? 'sfarfalla' : 'fermo'); }
  lampione(1.6, 33, false, 'sfarfalla'); lampione(-6.6, 51, false, 'fermo'); lampione(-30, 2.6, true, 'fermo'); lampione(-48, -2.6, false, 'sfarfalla'); lampione(-61, 5.5, false, 'fermo');
  lampione(-36, 16, false, 'sfarfalla'); lampione(-40, 33, false, 'fermo'); lampione(-50, 12, true, 'fermo'); lampione(-54, 34, false, 'morto'); lampione(-44, 26.6, false, 'fermo'); lampione(-31.6, 46.5, true, 'sfarfalla'); lampione(-57.4, 39, false, 'fermo');   // il mercato
  // il quartiere dei neon
  [[12, 47.6, 0, 1], [24, 52.4, 0, 0], [34, 47.6, 1, 0], [46, 52.4, 0, 2], [55, 47.6, 0, 0], [22, 28.6, 0, 0], [33, 32.4, 0, 1], [48, 28.6, 1, 0], [36.6, 40, 0, 0], [40.4, 58, 0, 1], [36.6, 66, 0, 0], [61.4, 38, 0, 2], [57.6, 52, 1, 0], [61.4, 66, 0, 0], [45, 74.4, 0, 1], [53, 69.6, 0, 0], [19, 16, 0, 0], [16, 38, 0, 1]].forEach(([x, z, ro, u]) => lampione(x, z, !!ro, ["fermo", "sfarfalla", "morto"][u]));
  // Un'unica passata per i riflessi spezzati dei lampioni sull'asfalto bagnato.
  const pozzaLampade=document.createElement('canvas');pozzaLampade.width=96;pozzaLampade.height=192;
  const pennLampade=pozzaLampade.getContext('2d'), granaLampade=rng(970);
  pennLampade.scale(1,2);
  const rifLampade=pennLampade.createRadialGradient(48,48,1,48,48,46);
  rifLampade.addColorStop(0,'#ffffffc0');rifLampade.addColorStop(.24,'#ffffff52');rifLampade.addColorStop(1,'#ffffff00');
  pennLampade.fillStyle=rifLampade;pennLampade.fillRect(0,0,96,96);
  pennLampade.globalCompositeOperation='destination-out';
  for(let i=0;i<320;i++){
    pennLampade.fillStyle='rgba(0,0,0,'+granaLampade()*.92+')';
    pennLampade.fillRect(granaLampade()*94,granaLampade()*96,2+granaLampade()*60,.25+granaLampade());
  }
  const aloni=new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4,6.2).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(pozzaLampade),transparent:true,opacity:.57,depthWrite:false,blending:THREE.AdditiveBlending}),lampioni.length);
  const posAlone=new THREE.Object3D();
  lampioni.forEach((l,i)=>{
    const {x,z}=l.pos;
    posAlone.position.set(x,terra(x,z)+.045,z);
    posAlone.rotation.y=Math.abs(z)>42&&x>10?Math.PI/2:0;posAlone.updateMatrix();
    aloni.setMatrixAt(i,posAlone.matrix);aloni.setColorAt(i,l.colore);
  });
  aloni.raycast=()=>{};g.add(aloni);
  const atmosfera=segnaletica(g,terra,aloni.material.map,T.fumo,sibilo);
  // Un solo ramo del suono della pioggia, filtrato e orientato verso la grata più vicina.
  let sfiato=null;
  function sibilo(t,dx,dz,d){
    if(!sfiato||AC.state!=='running')return;
    const a=AC.currentTime;
    if(a<sfiato.prossimo)return;
    sfiato.prossimo=a+.06;
    const y=yawCam(), lato=(dx*Math.cos(y)-dz*Math.sin(y))/Math.max(1,d);
    sfiato.pan.pan.setTargetAtTime(Math.max(-.9,Math.min(.9,lato)),a,.055);
    sfiato.vol.gain.setTargetAtTime(.034*(1-d/8)**2*(.76+.24*Math.sin(t*1.52)),a,.13);
  }
  const NL = hi ? 4 : 2, luciL = Array.from({ length: NL }, () => { const l = new THREE.PointLight(0xffa848, 0, 15, 1.4); g.add(l); return l; });
  // il fuoco: i bidoni che bruciano
  const fiammaM = new THREE.SpriteMaterial({ map: T.fiamma, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const fuochi = [], fiamme = [];
  const bidone = (x, z) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16), MAT.rug); b.position.set(x, terra(x, z) + 0.45, z); b.castShadow = hi; g.add(b); ostacoli.push(b); colliders.push({ x, z, w: 0.7, d: 0.7 }); fuochi.push(new THREE.Vector3(x, terra(x, z) + 1.3, z)); for (let k = 0; k < 4; k++) { const s2 = new THREE.Sprite(fiammaM); s2.raycast = () => { }; s2.position.set(x + (r() - 0.5) * 0.3, terra(x, z) + 1.05 + r() * 0.2, z + (r() - 0.5) * 0.3); s2.scale.set(0.5, 0.9, 1); g.add(s2); fiamme.push({ s: s2, f: r() * 6, y0: s2.position.y }); } };
  bidone(30, 52); bidone(45.5, 70.5); bidone(60.5, 30.5); bidone(4.8, 47.5); bidone(-5.5, -11); bidone(-36, -2.5); bidone(0.8, -33.5); bidone(-51, 44); bidone(-36.2, 23.5);
  const luceFuoco = Array.from({ length: hi ? 2 : 1 }, () => { const l = new THREE.PointLight(0xff7a28, 0, 11, 1.5); g.add(l); return l; });
  // il fumo: le ciminiere lontane, e dietro i tetti
  const fumoM = new THREE.SpriteMaterial({ map: T.fumo, transparent: true, depthWrite: false, opacity: 0.85, color: 0x4a423c });
  const fumi = []; [...fumiS, new THREE.Vector3(30, 20, 40), new THREE.Vector3(-30, 14, -50)].forEach((p, k) => { for (let i = 0; i < (hi ? 6 : 3); i++) { const s2 = new THREE.Sprite(fumoM); s2.raycast = () => { }; s2.userData = { p, t: i / 6, k }; g.add(s2); fumi.push(s2); } });
  // i fuochi nella valle (la citta' della Edward) sono stati tolti: erano fuochi nel nulla.
  // I numeri a caso che usavano si consumano lo stesso, cosi' tutto il resto del mondo resta dov'era.
  for (let k = 0; k < (hi ? 9 : 5); k++) { r(); r(); for (let i = 0; i < 3; i++) { r(); r(); r(); r(); } }
  // i fari rossi sulle ciminiere: lampeggiano piano, si vedono anche nella foschia
  const faroRossoM = new THREE.SpriteMaterial({ map: T.alone, color: 0xff2a14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const fariS = fari.map((p, i) => { const s2 = new THREE.Sprite(faroRossoM.clone()); s2.position.copy(p); s2.scale.set(5, 5, 1); s2.raycast = () => { }; s2.userData.f = i * 0.7; g.add(s2); return s2; });
  // la foschia fra la valle e le fabbriche: veli larghi e bassi, del colore dell'aria; staccano i piani, cosi' le sagome non sembrano ritagliate
  const veloM = new THREE.SpriteMaterial({ map: T.alone, color: 0x6a5a4e, transparent: true, depthWrite: false, fog: false, opacity: 0.38 });
  { const rv = rng(4471); for (let k = 0; k < (hi ? 26 : 14); k++) { const s2 = new THREE.Sprite(veloM); s2.raycast = () => { }; const x = -105 - rv() * 210, z = (rv() - 0.5) * 320, sc = 60 + rv() * 90; s2.position.set(x, -10 + rv() * 16, z); s2.scale.set(sc * 2, sc * 0.4, 1); g.add(s2); } }
  // il pulviscolo nell'aria: si vede contro il sole
  const NP = hi ? 900 : 320, pp = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { pp[i * 3] = (r() - 0.5) * 50; pp[i * 3 + 1] = r() * 16; pp[i * 3 + 2] = (r() - 0.5) * 50; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const pulv = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xc8a888, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false })); pulv.raycast = () => { }; pulv.frustumCulled = false; g.add(pulv);
  // le luci vere delle insegne: poche, colorate, date alle piu' vicine (rosso, ciano, magenta sui muri bagnati)
  const NN = hi ? 4 : 2, luciN = Array.from({ length: NN }, () => { const l = new THREE.PointLight(0xff2a3a, 0, 11, 1.6); g.add(l); return l; });
  let assegnaN = 0, insegneVicine = [];
  /* LA PIOGGIA: righe sottili che cadono intorno a te, un po' storte dal vento; il suo fruscio */
  const NR = hi ? 1450 : 520, pioP = new Float32Array(NR * 6), pioV = new Float32Array(NR);
  for (let i = 0; i < NR; i++) { const x = (r() - 0.5) * 44, y = r() * 22, z = (r() - 0.5) * 44; pioP.set([x, y, z, x + 0.06, y + 0.55, z + 0.02], i * 6); pioV[i] = 15 + r() * 6; }
  const pioG = new THREE.BufferGeometry(); pioG.setAttribute('position', new THREE.BufferAttribute(pioP, 3));
  const pioggia = new THREE.LineSegments(pioG, new THREE.LineBasicMaterial({ color: 0xa8b0c8, transparent: true, opacity: 0.32, depthWrite: false })); pioggia.frustumCulled = false; pioggia.raycast = () => { }; g.add(pioggia);
  let pioSuono = null;
  const suonoPioggia = on => {
    try {
      if (on && !rumoreP) rumoreP = creaRumoreP();
      if (on && !pioSuono && rumoreP) { const n = AC.createBufferSource(); n.buffer = rumoreP; n.loop = true; const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3000; const gn = AC.createGain(); gn.gain.value = 0; n.connect(hp).connect(lp).connect(gn).connect((ctx.listener.getInput ? ctx.listener.getInput() : AC.destination)); n.start(); gn.gain.linearRampToValueAtTime(0.012, AC.currentTime + 2.5); pioSuono = { n, gn, lp };
        if(AC.createStereoPanner){
          const pan=AC.createStereoPanner(),vol=AC.createGain(),filtro=AC.createBiquadFilter();
          filtro.type='bandpass';filtro.frequency.value=1830;filtro.Q.value=.85;vol.gain.value=0;
          n.connect(filtro).connect(pan).connect(vol).connect(ctx.listener.getInput());
          sfiato={pan,vol,prossimo:0};
        }
      }
      else if (!on && pioSuono) { const s2 = pioSuono; pioSuono = null; if(sfiato){sfiato.vol.gain.setTargetAtTime(0,AC.currentTime,.045);sfiato=null} s2.gn.gain.linearRampToValueAtTime(0, AC.currentTime + 0.6); setTimeout(() => { try { s2.n.stop(); } catch (e) { } }, 800); }
    } catch (e) { }
  };
  let rumoreP = null; const creaRumoreP = () => { try { const b = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = v * (Math.random() < 0.0015 ? 4 : 1); } return b; } catch (e) { return null; } };
  await tick();

  /* ======================= LO SCHERMO GIGANTE e i televisori dell'altare ======================= */
  const SW = 28, SH = SW * 9 / 16, SX = 21.45, SYc = 30.6;   // lo schermo grande: 28 metri, alto sopra i tetti dell anello (max 22 m): prima era largo 36 e i palazzi agli angoli ci entravano dentro
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ color: 0x06060c, toneMapped: false })); schermo.position.set(SX, SYc, 0); schermo.rotation.y = -Math.PI / 2; g.add(schermo); ostacoli.push(schermo);
  { const cor = new THREE.Mesh(new THREE.BoxGeometry(0.6, SH + 0.9, SW + 0.9), MAT.ferro); cor.position.set(SX + 0.36, SYc, 0); g.add(cor); vista.push(cor);
    for (let k = 0; k < 5; k++) { const fa = new THREE.Group(); fa.position.set(SX - 1.2, SYc + SH / 2 + 1.1, -SW / 2 + 1.5 + k * (SW - 3) / 4); g.add(fa); const br2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), MAT.ferro); br2.position.x = 0.7; fa.add(br2); const tes = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.4, 10), MAT.ferro); tes.rotation.z = -0.9; fa.add(tes); }   // i fari sopra lo schermo
    for (let k = 0; k < 2; k++) { const dm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9 + r() * 1.3, 0.9 + r() * 1.6), MAT.buio); dm.position.set(SX - 0.04, SYc + (r() - 0.5) * SH * 0.85, (r() - 0.5) * SW * 0.85); g.add(dm); }   // i moduli LED morti: coprono il video
    for (let k = 0; k < 9; k++) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, SYc + SH / 2 + 2, 5), MAT.ferro); tb.position.set(SX + 0.7, (SYc + SH / 2 + 2) / 2, -SW / 2 + k * SW / 8); g.add(tb); } }
  const luceSchermo = new THREE.PointLight(0xc8d4ff, 18, 45, 1.1); luceSchermo.position.set(SX - 7, SYc, 0); g.add(luceSchermo);
  // l'altare dei televisori: tre per tre, accesi; due mostrano il video vero, gli altri il disturbo con l'occhio
  const tvC = document.createElement('canvas'); tvC.width = 96; tvC.height = 72; const tvF = tvC.getContext('2d'), tvT = new THREE.CanvasTexture(tvC); tvT.colorSpace = THREE.SRGBColorSpace;
  const tvM = new THREE.MeshBasicMaterial({ map: tvT, toneMapped: false });
  const disturbo = t => { const im = tvF.createImageData(96, 72), dd = im.data, occ = Math.sin(t * 0.7) > 0.2; for (let y = 0; y < 72; y++) for (let x = 0; x < 96; x++) { const i = (y * 96 + x) * 4; let v = Math.random() * 110 + (y % 2 ? 0 : 20); const ex = (x - 48) / 30, ey = (y - 36) / 14; if (occ && ex * ex + ey * ey < 1) { const ir = Math.hypot(x - 48, y - 36); v = ir < 6 ? 10 : ir < 12 ? 60 + Math.random() * 60 : 190 + Math.random() * 40; } dd[i] = v * 0.75; dd[i + 1] = v * 0.9; dd[i + 2] = v; dd[i + 3] = 255; } tvF.putImageData(im, 0, 0); tvT.needsUpdate = true; };
  disturbo(0);
  const casseTV = [0x6a5a4a, 0x2a2a28, 0x8a8070].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const tvAltare = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) { const sz = 0.7 + ((row + col) % 2) * 0.1, x = (col - 1) * 1.0, y = 1.75 + row * 0.82, z = -38.1; const cs = new THREE.Mesh(new RoundedBoxGeometry(sz * 1.3, sz, sz, 2, 0.04), casseTV[(row + col) % 3]); cs.position.set(x, y, z); cs.castShadow = hi; g.add(cs); const sc = new THREE.Mesh(new THREE.PlaneGeometry(sz * 1.05, sz * 0.78), tvM); sc.position.set(x, y, z + sz / 2 + 0.006); g.add(sc); tvAltare.push({ sc, w: sz * 1.05, h: sz * 0.78 }); }
  const luceTV = new THREE.PointLight(0x9ab8ff, 8, 12, 1.4); luceTV.position.set(0, 2.6, -35.5); g.add(luceTV);
  // le candele sull'altare
  const candele = []; for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.42, h = 0.15 + r() * 0.25; const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, h, 8), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.6 })); cd.position.set(x, 1.7 + h / 2, -36.6 + (r() - 0.5) * 0.4); g.add(cd); const fl = new THREE.Sprite(fiammaM); fl.scale.set(0.08, 0.16, 1); fl.position.set(x, 1.7 + h + 0.07, cd.position.z); fl.raycast = () => { }; g.add(fl); candele.push(fl); }
  const luceCandele = new THREE.PointLight(0xffa050, 4, 6, 1.6); luceCandele.position.set(0, 2.2, -36); g.add(luceCandele);
  // il biglietto sull'altare: la fine della storia
  const biglietto = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.9 })); biglietto.rotation.x = -Math.PI / 2; biglietto.position.set(0.5, 1.71, -36.3); g.add(biglietto);
  const LETTERA = ['sull\'altare un biglietto, scritto a mano: «abbiamo ucciso Dio perché ci guardava.»', '«adesso ci guarda l\'occhio. nessuno sa di chi sia.»', '«ogni tanto suona la canzone, e per un po\' nessuno ha paura.»'];
  let letto = 0; interact.push({ mesh: biglietto, label: 'un biglietto sull\'altare', view: null, action: () => { say(LETTERA[letto % LETTERA.length]); letto++; } });
  // il binocolo del belvedere
  const bino = new THREE.Group(); bino.position.set(-62.6, 0, 0); bino.rotation.y = Math.PI / 2; g.add(bino);
  { const pa = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.1, 8), MAT.ferro); pa.position.y = 0.55; bino.add(pa); const te = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.3, 0.36, 2, 0.06), MAT.rug); te.position.y = 1.25; bino.add(te); [-0.1, 0.1].forEach(x => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 10), MAT.ferro); l.rotation.x = Math.PI / 2; l.position.set(x, 1.28, 0.26); bino.add(l); }); }
  bino.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'il binocolo', view: null, action: () => say('nel binocolo: la Edward Industries. le ciminiere fumano ancora. nessuno ci lavora da anni.') }); });
  colliders.push({ x: -62.6, z: 0, w: 0.5, d: 0.5 });
  // il parapetto del belvedere, rotto
  for (let z = -6.6; z < 6.6; z += 1.2) { if (z + 0.5 > RAMPA[2] - 0.3 && z + 0.5 < RAMPA[3] + 0.3) continue; /* il varco: di li' scende la rampa */ const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 1.0), MAT.cem); p2.position.set(-63.9, 0.5, z + 0.5); p2.castShadow = hi; g.add(p2); }
  // l'uscita d'emergenza del bunker: il casotto di cemento col tetto inclinato, le prese d'aria, e il portellone tondo
  const casotto = new THREE.Group(); casotto.position.set(0, 0, 55.4); g.add(casotto);
  const PD = 1.15, PY = 1.45;
  { const cm = MAT.cem;
    const cor = new THREE.Shape(); cor.moveTo(-3, 0); cor.lineTo(3, 0); cor.lineTo(3, 3.2); cor.lineTo(-3, 3.6); cor.lineTo(-3, 0); const bu = new THREE.Path(); bu.absarc(0, PY, PD, 0, Math.PI * 2, true); cor.holes.push(bu);
    const fg = new THREE.ExtrudeGeometry(cor, { depth: 4, bevelEnabled: false, curveSegments: 40 }); fg.translate(0, 0, -2); const fm = new THREE.Mesh(uvMondo(pulisci(fg), 1 / 4), cm); fm.castShadow = hi; fm.receiveShadow = true; casotto.add(fm); ostacoli.push(fm); vista.push(fm);
    const tet = new THREE.Mesh(uvMondo(pulisci(new THREE.BoxGeometry(6.6, 0.3, 4.6)), 1 / 4), MAT.cem2); tet.position.set(0, 3.5, 0); tet.rotation.x = 0; tet.rotation.z = -0.065; tet.castShadow = hi; casotto.add(tet);
    const tun = new THREE.Mesh(new THREE.CylinderGeometry(PD, PD, 3.8, 32, 1, true), new THREE.MeshStandardMaterial({ map: T.sporco, color: 0x2a2826, side: THREE.BackSide })); tun.rotation.x = Math.PI / 2; tun.position.set(0, PY, 0); casotto.add(tun);
    const fondoB = new THREE.Mesh(new THREE.CircleGeometry(PD, 32), new THREE.MeshBasicMaterial({ color: 0x0a0806 })); fondoB.position.set(0, PY, 1.85); fondoB.rotation.y = Math.PI; casotto.add(fondoB);
    [-1.6, 1.6].forEach(x => { const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 12), MAT.ferroR); pr.position.set(x, 4.1, 0.8); casotto.add(pr); const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 12), MAT.ferroR); cap.position.set(x, 4.75, 0.8); casotto.add(cap); });   // le prese d'aria
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const st = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.02), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x141414 : 0xc8a018, roughness: 0.7 })); st.position.set(Math.cos(a) * (PD + 0.2), PY + Math.sin(a) * (PD + 0.2), -2.01); st.rotation.z = a + Math.PI / 2; casotto.add(st); }
  }
  const cardB = new THREE.Group(); cardB.position.set(-PD - 0.28, PY, -2.15); casotto.add(cardB);
  const portB = new THREE.Group(); portB.position.set(PD + 0.28, 0, 0); cardB.add(portB);
  const metB = MAT.ferro;
  { const dd = new THREE.Mesh(new THREE.CylinderGeometry(PD + 0.04, PD + 0.04, 0.3, 48), metB); dd.rotation.x = Math.PI / 2; portB.add(dd); const st = new THREE.Mesh(new THREE.CylinderGeometry(PD * 0.75, PD * 0.8, 0.08, 48), metB); st.rotation.x = Math.PI / 2; st.position.z = -0.18; portB.add(st);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6), MAT.buio); bb.rotation.x = Math.PI / 2; bb.position.set(Math.cos(a) * (PD - 0.1), Math.sin(a) * (PD - 0.1), -0.17); portB.add(bb); }
    for (let i = 0; i < 3; i++) { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 12), metB); c2.position.set(0, (i - 1) * 0.55, 0); cardB.add(c2); } }
  const volB = new THREE.Group(); volB.position.z = -0.38; portB.add(volB);
  { const vm = new THREE.MeshStandardMaterial({ color: 0x8a2a1a, metalness: 0.6, roughness: 0.45 }); volB.add(new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 10, 40), vm)); for (let i = 0; i < 3; i++) { const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.76, 8), vm); rg.rotation.z = i * Math.PI / 3; volB.add(rg); } }
  const spiaBM = new THREE.MeshStandardMaterial({ color: 0x002200, emissive: 0x2aff3a, emissiveIntensity: 2, toneMapped: false });
  { const sp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), spiaBM); sp.position.set(0, 3.0, -2.05); casotto.add(sp); }
  let statoB = 0, t0B = 0;
  const apriB = () => { if (statoB) return; statoB = 1; t0B = performance.now() / 1000; say('il volante gira. dentro, il bunker'); ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta'); };
  casotto.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'il portellone del bunker · torna dentro', view: null, action: apriB }); });
  colliders.push({ x: 0, z: 55.4, w: 6.4, d: 4.4 });
  // gli altoparlanti della propaganda
  const altoparlanti = [new THREE.Vector3(5.5, 5.5, 9), new THREE.Vector3(-2.3, 6, 34), new THREE.Vector3(-34, 6, 3.4)];
  altoparlanti.forEach((p, i) => { if (i === 0) { const pa = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, p.y, 8), MAT.ferro); pa.position.set(p.x, p.y / 2, p.z); g.add(pa); colliders.push({ x: p.x, z: p.z, w: 0.5, d: 0.5 }); } for (let k = 0; k < 2; k++) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.32, 0.6, 12, 1, true), MAT.rug); tr.material.side = THREE.DoubleSide; tr.rotation.z = Math.PI / 2 * (k ? 1 : -1); tr.rotation.y = i === 1 ? Math.PI / 2 : 0; tr.position.set(p.x + (k ? 0.3 : -0.3) * (i === 1 ? 0 : 1), p.y, p.z + (k ? 0.3 : -0.3) * (i === 1 ? 1 : 0)); g.add(tr); } });
  await tick();

  /* ======================= IL FARO DEL CAMPANILE ======================= */
  const FARO = new THREE.Vector3(-9.1, 26.6, -18.2);
  { const cas = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 0.9, 16), MAT.ferro); cas.rotation.x = Math.PI / 2; cas.position.copy(FARO).y -= 0.1; g.add(cas); }
  const faroLuce = new THREE.SpotLight(0xe8f0ff, hi ? 220 : 160, 80, 0.11, 0.35, 1.1); faroLuce.position.copy(FARO); g.add(faroLuce, faroLuce.target);
  const faroCono = new THREE.Mesh((() => { const cg = new THREE.ConeGeometry(1, 1, 24, 1, true); cg.translate(0, -0.5, 0); return cg; })(), new THREE.MeshBasicMaterial({ map: T.cono, color: 0xd8e4ff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  faroCono.raycast = () => { }; g.add(faroCono);
  const faroPozza = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: T.alone, color: 0xd8e4ff, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false })); faroPozza.rotation.x = -Math.PI / 2; faroPozza.raycast = () => { }; g.add(faroPozza);
  const faroBersaglio = new THREE.Vector3(), Vd = new THREE.Vector3(), Vs = new THREE.Vector3(0, -1, 0), rayF = new THREE.Raycaster();
  let faroSosp = 0, faroAttesa = 0, faroT = 0, faroVisto = false, faroSpento = false;
  // il lavoro del faro (missioni.js): la centralina sabotata lo spegne per sempre
  const faroApi = { pos: FARO, get spento() { return faroSpento; },
    spegni() { faroSpento = true; faroSosp = 0; faroVisto = false; faroLuce.intensity = 0; faroCono.visible = false; faroPozza.visible = false; },
    cerca() { if (!faroSpento) { faroSosp = 1; faroAttesa = 0; } } };

  /* ======================= IL VIDEO: uno solo, su tutti gli schermi =======================
     Il video vero sta DIETRO la scena: gli schermi sono dipinti di un colore-chiave e il film
     (main.js) li buca. Quello che passa davanti a uno schermo lo copre davvero. */
  const CHIAVE = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false, fog: false });
  schermo.material = CHIAVE;
  const ytSrc = () => `https://www.youtube-nocookie.com/embed/${VIDEO[0]}?autoplay=1&mute=1&controls=0&loop=1&playlist=${VIDEO.join(',')}&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  const riserva = (() => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const f = c.getContext('2d'), rr = rng(7199); const gr = f.createRadialGradient(320, 180, 10, 320, 180, 360); gr.addColorStop(0, '#3a2a5a'); gr.addColorStop(0.5, '#12182a'); gr.addColorStop(1, '#04040a'); f.fillStyle = gr; f.fillRect(0, 0, 640, 360); for (let i = 0; i < 60; i++) { const x = rr() * 640, y = rr() * 360, R2 = 20 + rr() * 90, g2 = f.createRadialGradient(x, y, 1, x, y, R2); g2.addColorStop(0, `hsla(${[200, 280, 30][i % 3]},70%,60%,.25)`); g2.addColorStop(1, 'hsla(0,0%,0%,0)'); f.fillStyle = g2; f.fillRect(0, 0, 640, 360); } for (let i = 0; i < 500; i++) { f.fillStyle = `rgba(255,255,255,${rr()})`; f.fillRect(rr() * 640, rr() * 360, 1.2, 1.2); } f.fillStyle = '#e8e0e4'; f.beginPath(); f.ellipse(320, 180, 120, 56, 0, 0, 7); f.fill(); const ig = f.createRadialGradient(320, 180, 8, 320, 180, 48); ig.addColorStop(0, '#000'); ig.addColorStop(0.3, '#0a0a10'); ig.addColorStop(0.35, '#2aa0b0'); ig.addColorStop(0.8, '#5a3a8a'); ig.addColorStop(1, '#1a1020'); f.fillStyle = ig; f.beginPath(); f.arc(320, 180, 48, 0, 7); f.fill(); f.fillStyle = 'rgba(255,255,255,.8)'; f.beginPath(); f.arc(300, 162, 9, 0, 7); f.fill(); return c.toDataURL('image/jpeg', 0.82); })();
  /* i video stanno tutti in uno strato sotto la scena; dentro lo strato il piu' lontano sta sotto:
     cosi' uno schermo lontano che finisce "dietro" quello grande non ci si infila dentro */
  const strato = document.createElement('div'); strato.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden'; document.body.appendChild(strato);
  if (!document.getElementById('kaoss-ballate')) { const st = document.createElement('style'); st.id = 'kaoss-ballate'; st.textContent = '@keyframes kaossBallate{0%{color:#ff2a6a;text-shadow:0 0 .3em #ff2a6a}25%{color:#3af0ff;text-shadow:0 0 .3em #3af0ff}50%{color:#ffe04a;text-shadow:0 0 .3em #ffe04a}75%{color:#b04aff;text-shadow:0 0 .3em #b04aff}100%{color:#ff2a6a;text-shadow:0 0 .3em #ff2a6a}}.kaoss-ballate{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(6,3,10,.72);font-family:Impact,"Arial Black",sans-serif;letter-spacing:.06em;line-height:1;animation:kaossBallate .9s steps(4) infinite}'; document.head.appendChild(st); }
  const slot = (w, h, filtro) => { const div = document.createElement('div'); div.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px;transform-origin:0 0;pointer-events:none;display:none;overflow:hidden;background:#05040a url(${riserva}) center/cover;filter:${filtro}`; strato.appendChild(div); return { div, w, h, ifr: null, info: null, schermo: null, dist: 0 }; };
  const capo = slot(1280, 720, 'contrast(1.08) saturate(.92)');
  const piccoli = Array.from({ length: hi ? 4 : 1 }, () => slot(640, 360, 'contrast(1.2) saturate(.78) sepia(.12)'));
  const tuttiSlot = [capo, ...piccoli];
  let acceso = false;
  const comanda = (S, func, args = []) => { if (S.ifr && S.ifr.contentWindow) S.ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); };
  const angoli = (w, h) => [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([x, y]) => new THREE.Vector3(x, y, 0.002));
  // quando nessun video e' libero, lo schermo mostra il segnale di riserva: l'occhio, la neve, la riga che scorre (o, in discoteca, BALLATE MARGHERITE)
  const rC = document.createElement('canvas'); rC.width = 320; rC.height = 180; const rF = rC.getContext('2d'), rT = new THREE.CanvasTexture(rC); rT.colorSpace = THREE.SRGBColorSpace;
  const riservaM = new THREE.MeshBasicMaterial({ map: rT, toneMapped: false });
  const rImg = new Image(); rImg.src = riserva;
  const disegnaRiserva = t => {
    const f = rF;
    if (disco) {
      f.fillStyle = '#07040a'; f.fillRect(0, 0, 320, 180); const hue = Math.floor(t * 4) * 90 % 360;
      f.textAlign = 'center'; f.font = 'bold 46px Impact, "Arial Black", sans-serif';
      f.fillStyle = `hsl(${hue},100%,62%)`; f.fillText('BALLATE', 160, 84); f.fillStyle = `hsl(${(hue + 150) % 360},100%,62%)`; f.fillText('MARGHERITE', 160, 136);
    } else {
      if (rImg.complete) f.drawImage(rImg, 0, 0, 320, 180); else { f.fillStyle = '#0a0812'; f.fillRect(0, 0, 320, 180); }
      for (let k = 0; k < 4; k++) { const y = (Math.random() * 176) | 0, hh = 2 + ((Math.random() * 8) | 0); f.drawImage(rC, 0, y, 320, hh, (Math.random() - 0.5) * 26, y, 320, hh); }
      f.fillStyle = 'rgba(0,0,0,.28)'; for (let y = (t * 30 | 0) % 4; y < 180; y += 4) f.fillRect(0, y, 320, 2);
      f.fillStyle = 'rgba(255,255,255,.06)'; f.fillRect(0, (t * 50) % 220 - 20, 320, 16);
      f.fillStyle = 'rgba(240,230,220,.75)'; f.font = '11px monospace'; f.textAlign = 'left'; f.fillText('MEMORIE DEL COSMO · SEGNALE DEBOLE', 10, 170);
    }
    rT.needsUpdate = true;
  };
  // uno schermo: dove sta (nel mondo), dove guarda, quanto e' grande; il colore che ha quando non ha il video
  const schermiV = [];
  const nuovoSchermo = (mesh, w, h, mat, lista = true) => { const sc = { mesh, mat: mat || mesh.material, ang: angoli(w, h), asp: w / h, area: w * h, centro: new THREE.Vector3(), normale: new THREE.Vector3(), pronto: false, d: 99, punti: 0 }; if (lista) schermiV.push(sc); return sc; };
  const fissa = sc => { if (sc.pronto) return; sc.mesh.updateWorldMatrix(true, false); sc.mesh.getWorldPosition(sc.centro); sc.normale.set(0, 0, 1).transformDirection(sc.mesh.matrixWorld); sc.pronto = true; };
  capo.schermo = nuovoSchermo(schermo, SW, SH, riservaM, false);
  // lo schermo spento (il lavoro dei ripetitori, missioni.js): vetro nero crepato, qualche modulo morto acceso a caso
  let schermoSpento = false;
  const spentoM = new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.55, color: 0x9a9aa0, map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const f = c.getContext('2d'); f.fillStyle = '#050507'; f.fillRect(0, 0, 512, 288); for (let i = 0; i < 26; i++) { f.fillStyle = ['rgba(255,0,60,.5)', 'rgba(0,200,255,.4)', 'rgba(40,255,90,.35)', 'rgba(255,255,255,.25)'][i % 4]; f.fillRect(Math.random() * 512, Math.random() * 288, 4 + Math.random() * 30, 2 + Math.random() * 10); } f.strokeStyle = 'rgba(210,220,230,.55)'; const cx = 330, cy = 120; for (let k = 0; k < 16; k++) { f.lineWidth = 0.6 + Math.random() * 1.6; f.beginPath(); f.moveTo(cx, cy); let x = cx, y = cy; const a = k / 16 * 6.283 + Math.random() * 0.3; for (let s = 0; s < 6; s++) { x += Math.cos(a + (Math.random() - 0.5) * 0.7) * (20 + Math.random() * 40); y += Math.sin(a + (Math.random() - 0.5) * 0.7) * (20 + Math.random() * 40); f.lineTo(x, y); } f.stroke(); } for (let r2 = 14; r2 < 70; r2 += 18) { f.beginPath(); f.arc(cx, cy, r2, 0, 7); f.stroke(); } const g2 = f.createLinearGradient(0, 0, 512, 288); g2.addColorStop(0, 'rgba(255,255,255,.07)'); g2.addColorStop(0.5, 'rgba(255,255,255,0)'); f.fillStyle = g2; f.fillRect(0, 0, 512, 288); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })() });
  const schermoApi = { SX, SYc, SW, SH, get spento() { return schermoSpento; },
    spegni() { schermoSpento = true; capo.schermo = null; capo.div.style.display = 'none'; comanda(capo, 'mute'); schermo.material = spentoM; luceSchermo.intensity = 0; } };
  tvAltare.slice(3, 6).forEach(t2 => nuovoSchermo(t2.sc, t2.w, t2.h, tvM));
  // il pezzo di ferro fuso: tante scatole in un disegno solo
  const ferraglia = (pezzi, mat, gr) => { const geo = mergeGeometries(pezzi, false); pezzi.forEach(q => q.dispose()); const m = new THREE.Mesh(geo, mat); m.castShadow = hi; gr.add(m); return m; };
  const cartM = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.62, metalness: 0.55, envMap: envT, envMapIntensity: 0.3 });
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false });
  // I CARTELLONI SUI TETTI: sui palazzi piu' alti, rivolti alla strada, su due gambe, con la passerella e i fari
  { const usati = [], alti = fronti.filter(F => F.h >= 15 && !F.rotto && F.w >= 6).sort((a, b) => b.h - a.h);
    for (const F of alti) {
      if (usati.length >= (hi ? 7 : 5)) break; if (usati.some(U => Math.hypot(U.x - F.x, U.z - F.z) < 15)) continue; usati.push(F);
      const bw = Math.min(F.w * 0.85, 10.5), bh = bw * 9 / 16, n0 = Math.sin(F.ry), n1 = Math.cos(F.ry), L = 1.5 + bh / 2;
      const gr = new THREE.Group(); gr.position.set(F.x - n0 * 1.1, F.h + L, F.z - n1 * 1.1); gr.rotation.y = F.ry; g.add(gr);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), riservaM); sc.position.z = 0.17; gr.add(sc); nuovoSchermo(sc, bw, bh, riservaM);
      const P = []; const box = (w, h, d, x, y, z, rx = 0) => P.push(pulisci(sposta(new THREE.BoxGeometry(w, h, d), x, y, z, rx, 0, 0)));
      box(bw + 0.5, bh + 0.5, 0.3, 0, 0, 0);   // la cornice
      for (const s of [-1, 1]) { box(0.24, L + 0.2, 0.24, s * bw * 0.32, -L / 2, -0.25); box(0.12, L * 1.25, 0.12, s * bw * 0.32, -L / 2 - 0.1, -1.0, -0.62); }   // le gambe e i puntoni
      box(bw + 0.6, 0.07, 0.95, 0, -bh / 2 - 0.55, 0.55); box(bw + 0.6, 0.04, 0.04, 0, -bh / 2 + 0.05, 1.0); for (let x = -bw / 2; x <= bw / 2 + 0.01; x += bw / 4) box(0.04, 0.6, 0.04, x, -bh / 2 - 0.25, 1.0);   // la passerella col parapetto
      for (let k = 0; k < 3; k++) box(0.08, 0.55, 0.08, (k - 1) * bw * 0.36, -bh / 2 - 0.25, 0.95 + 0.25, 0);
      ferraglia(P, cartM, gr);
      for (let k = 0; k < 3; k++) { const fa = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.2), lampM); fa.position.set((k - 1) * bw * 0.36, -bh / 2 - 0.05 + 0.5, 1.25); fa.rotation.x = -0.8; gr.add(fa); }
    }
  }
  // GLI SCHERMI SULLE FACCIATE intorno alla piazza: appesi alle staffe, a meta' altezza
  { let n = 0; for (const F of fronti.slice().sort((a, b) => Math.hypot(a.x - 49, a.z - 61) - Math.hypot(b.x - 49, b.z - 61))) {
      if (n >= 3) break; if (F.h < 12 || F.w < 6 || Math.hypot(F.x - 49, F.z - 61) > 24) continue;
      const bw = Math.min(F.w * 0.7, 7), bh = bw * 9 / 16, y = Math.min(F.h - bh / 2 - 1.2, 7.5 + bh / 2);
      const gr = new THREE.Group(); gr.position.set(F.x + Math.sin(F.ry) * 0.45, y, F.z + Math.cos(F.ry) * 0.45); gr.rotation.y = F.ry; g.add(gr);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), riservaM); sc.position.z = 0.13; gr.add(sc); nuovoSchermo(sc, bw, bh, riservaM);
      const P = [pulisci(new THREE.BoxGeometry(bw + 0.3, bh + 0.3, 0.24))]; for (const s of [-1, 1]) for (const v of [-1, 1]) P.push(pulisci(sposta(new THREE.BoxGeometry(0.1, 0.1, 0.5), s * bw * 0.35, v * bh * 0.3, -0.3)));
      ferraglia(P, cartM, gr); n++;
    } }
  // LE PILE DI TELEVISORI davanti ai negozi chiusi: due sotto su una cassa, uno sopra, storti; ognuno puo' prendere il video
  { const legno = MAT.legno, pile = [];
    const pila = (F, o) => {
      const c = Math.cos(F.ry), s = Math.sin(F.ry), x = F.x + c * o + s * 0.6, z = F.z - s * o + c * 0.6;
      const gr = new THREE.Group(); gr.position.set(x, terra(x, z), z); gr.rotation.y = F.ry + (r() - 0.5) * 0.2; g.add(gr);
      const cassa = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.7), legno); cassa.position.y = 0.21; cassa.castShadow = hi; gr.add(cassa);
      const tv = (lx, ly, sz, ry) => { const cs = new THREE.Mesh(new RoundedBoxGeometry(sz * 1.3, sz, sz * 0.95, 2, 0.04), casseTV[(r() * 3) | 0]); cs.position.set(lx, ly + sz / 2, 0); cs.rotation.y = ry; cs.castShadow = hi; gr.add(cs); const sc = new THREE.Mesh(new THREE.PlaneGeometry(sz * 1.05, sz * 0.78), riservaM); sc.position.z = sz * 0.475 + 0.006; cs.add(sc); nuovoSchermo(sc, sz * 1.05, sz * 0.78, riservaM); };
      tv(-0.36, 0.42, 0.5 + r() * 0.08, (r() - 0.5) * 0.3); tv(0.38, 0.42, 0.46 + r() * 0.08, (r() - 0.5) * 0.3); tv((r() - 0.5) * 0.3, 0.95, 0.44 + r() * 0.06, (r() - 0.5) * 0.4);
      colliders.push({ x, z, w: Math.abs(c) * 1.6 + Math.abs(s) * 0.9, d: Math.abs(s) * 1.6 + Math.abs(c) * 0.9 });
      pile.push({ x, z });
    };
    const fuoriF = (F, o, k) => { const c = Math.cos(F.ry), s = Math.sin(F.ry); return [F.x + c * o + s * k, F.z - s * o + c * k]; };
    for (const F of fronti.slice().sort(() => r() - 0.5)) {
      if (pile.length >= (hi ? 7 : 5)) break; if (F.w < 5) continue;
      const o = (r() - 0.5) * (F.w - 3), [ax, az] = fuoriF(F, o, 0.6), [bx, bz] = fuoriF(F, o, 3.6);
      if (!inCitta(ax, az) || !inCitta(bx, bz)) continue;   // solo dove la strada e' larga: non deve chiudere il passaggio
      if (pile.some(p => Math.hypot(p.x - ax, p.z - az) < 10)) continue;
      if (colliders.some(cc => Math.abs(cc.x - ax) < cc.w / 2 + 1.4 && Math.abs(cc.z - az) < cc.d / 2 + 1.4)) continue;
      pila(F, o);
    }
  }
  // il video dentro lo slot: riempie lo schermo (ritagliato, non stirato) e un po' piu' grande, cosi' i bordi di YouTube restano fuori
  const taglia = (S, asp) => { S.h = Math.round(S.w / asp); S.div.style.height = S.h + 'px'; if (!S.ifr) return; let w0 = S.h * 16 / 9, h0 = S.h; if (w0 < S.w) { w0 = S.w; h0 = S.w * 9 / 16; } w0 *= 1.14; h0 *= 1.14; Object.assign(S.ifr.style, { width: w0 + 'px', height: h0 + 'px', left: (S.w - w0) / 2 + 'px', top: (S.h - h0) / 2 + 'px' }); };
  const assegna = (S, sc) => { if (S.schermo === sc) return; if (S.schermo) S.schermo.mesh.material = S.schermo.mat; S.schermo = sc; if (sc) { taglia(S, sc.asp); sc.mesh.material = CHIAVE; } else S.div.style.display = 'none'; };
  const accendi = si => {
    if (!window.videoEsterni) return;
    if (si && !acceso) {
      acceso = true;
      tuttiSlot.forEach((S, i) => { S.div.innerHTML = `<iframe src="${ytSrc()}" allow="autoplay; encrypted-media" style="position:absolute;border:0" tabindex="-1" title="Memorie del Cosmo"></iframe><div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0 2px,transparent 2px 4px)"></div><div class="kaoss-ballate" style="font-size:${Math.round(S.w * 0.12)}px"><span>BALLATE</span><span>MARGHERITE</span></div>`; S.ifr = S.div.querySelector('iframe'); S.info = null; taglia(S, S.schermo ? S.schermo.asp : 16 / 9); S.ifr.addEventListener('load', () => { const asc = () => S.ifr && S.ifr.contentWindow && S.ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'f' + i, channel: 'widget' }), '*'); asc(); setTimeout(asc, 800); setTimeout(asc, 2500); }); });
      ctx.chiave && ctx.chiave(true);
    }
    if (!si && acceso) { acceso = false; tuttiSlot.forEach(S => { S.div.innerHTML = ''; S.div.style.display = 'none'; S.ifr = null; S.info = null; }); piccoli.forEach(S => assegna(S, null)); schermo.material = schermoSpento ? spentoM : riservaM; ctx.chiave && ctx.chiave(false); }
  };
  // il menu (Esc) ferma anche gli schermi; riprendono tornando a giocare (non durante la discoteca: li' sono gia' fermi)
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (acceso && !disco) tuttiSlot.forEach(S => comanda(S, si ? 'pauseVideo' : 'playVideo')); });
  const ballate = si => tuttiSlot.forEach(S => { comanda(S, si ? 'pauseVideo' : 'playVideo'); const b = S.div.querySelector('.kaoss-ballate'); if (b) b.style.display = si ? 'flex' : 'none'; });
  addEventListener('message', e => {
    if (!acceso || typeof e.data !== 'string' || e.data[0] !== '{') return;
    const S = tuttiSlot.find(q => q.ifr && q.ifr.contentWindow === e.source); if (!S) return;
    try { const inf = JSON.parse(e.data).info; if (!inf) return; if (inf.currentTime != null) S.info = { tempo: inf.currentTime, indice: inf.playlistIndex != null ? inf.playlistIndex : (S.info ? S.info.indice : 0), quando: performance.now() / 1000 }; else if (inf.playlistIndex != null && S.info) S.info.indice = inf.playlistIndex; } catch (er) { }
  });
  const ora = S => S.info ? S.info.tempo + (performance.now() / 1000 - S.info.quando) : null;
  const allinea = () => { const tc = ora(capo); if (tc == null) return; piccoli.forEach(S => { if (!S.info) return; if (S.info.indice !== capo.info.indice) { comanda(S, 'playVideoAt', [capo.info.indice]); S.info.indice = capo.info.indice; return; } if (Math.abs(ora(S) - tc) > 0.9) { comanda(S, 'seekTo', [tc + 0.35, true]); S.info.tempo = tc + 0.35; S.info.quando = performance.now() / 1000; } }); };
  const va = new THREE.Vector3(), vc = new THREE.Vector3(), rayV = new THREE.Raycaster();
  const posa = (S, camera, renderer) => { const sc = S.schermo, rect = renderer.domElement.getBoundingClientRect(), q2 = []; for (const p of sc.ang) { va.copy(p); sc.mesh.localToWorld(va); va.project(camera); if (va.z > 1 || va.z < -1) return false; q2.push(rect.left + (va.x + 1) / 2 * rect.width, rect.top + (1 - va.y) / 2 * rect.height); } const m = matriceQuad(S.w, S.h, q2); if (!m) return false; S.div.style.transform = m; return true; };
  // chi prende il video: gli schermi che vedi, che ti guardano, piu' grandi a vista; chi e' coperto da un palazzo no
  const scegli = camera => {
    const cp = camera.position;
    schermiV.forEach(sc => {
      fissa(sc); sc.punti = 0; vc.copy(sc.centro).sub(cp); const d = vc.length(); sc.d = d;
      if (d > 80) return; const fac = -vc.dot(sc.normale) / d; if (fac < 0.12) return;
      va.copy(sc.centro).project(camera); if (va.z > 1 || Math.abs(va.x) > 1.1 || Math.abs(va.y) > 1.1) return;
      sc.punti = sc.area * fac / (d * d) * (piccoli.some(S => S.schermo === sc) ? 1.4 : 1);
    });
    const scelti = [];
    for (const sc of schermiV.filter(q => q.punti > 0).sort((a, b) => b.punti - a.punti)) {
      if (scelti.length >= piccoli.length) break;
      rayV.set(cp, vc.copy(sc.centro).sub(cp).normalize()); rayV.near = 0; rayV.far = Math.max(0.1, sc.d - 0.7);
      if (rayV.intersectObjects(vista, false).length) continue;
      scelti.push(sc);
    }
    piccoli.forEach(S => { if (S.schermo && !scelti.includes(S.schermo)) assegna(S, null); });
    scelti.forEach(sc => { if (piccoli.some(S => S.schermo === sc)) return; const S = piccoli.find(q => !q.schermo); if (S) assegna(S, sc); });
  };
  let gesto = false; const gestoFatto = () => { gesto = true; }; addEventListener('pointerdown', gestoFatto, true); addEventListener('keydown', gestoFatto, true);

  /* ======================= LA DISCOTECA: ogni mezz'ora tg0, e si fa notte ======================= */
  const palla = new THREE.Group(); palla.visible = false; g.add(palla);
  const raggiD = []; for (let i = 0; i < (hi ? 14 : 7); i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(14, 420, 12, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(i / 14 * 0.7, 1, 0.55), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.geometry.translate(0, -210, 0); const piv = new THREE.Group(); piv.rotation.set(0.4 + r() * 0.9, i / 14 * Math.PI * 2, 0); piv.add(m); palla.add(piv); raggiD.push(piv); }
  const luciD = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 30, 1.2); g.add(l); return l; });
  const canzone = new Audio('RadioKaoSs/tg%20del%20cosmo/tg0.mpeg'); canzone.preload = 'none';
  const AC = ctx.listener.context;
  try { AC.createMediaElementSource(canzone).connect(ctx.listener.getInput()); } catch (e) { }
  let disco = false, discoT = 150, discoDur = 0, notteK = 0, rifT = 0;   // la prima dopo due minuti e mezzo, poi ogni 30

  /* ======================= LE MARGHERITE E LE MACCHINE ======================= */
  const postoPiazza = () => { for (let k = 0; k < 40; k++) { const a = r() * Math.PI * 2, d = r() * 18; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (libero(x, z)) return { x, z }; } return { x: 0, z: 5 }; };
  let morteO = null;   // chi vuole saperlo quando muore una margherita (le teste)
  const O = orda(g, E, A, { hi, libero, terra, posto: postoPiazza, ombre: false, lontano: hi ? 60 : 46, morte: (n, p) => { if (morteO) morteO(n, p); }, griglie: [{ x0: -66, x1: 64, z0: -42, z1: 77, S: 1 }, { x0: -192, x1: -64, z0: -48, z1: 48, S: 1 }, { x0: FX - 56, x1: FX + 8, z0: -12, z1: 46, S: 0.5 }], altri: () => M.robot.filter(s2 => !s2.morto).map(s2 => [s2.g.position.x, s2.g.position.z, 0.75]) });
  let semi = 7400;
  // davanti allo schermo, in piedi, lo guardano
  for (let i = 0, messe = []; i < (hi ? 7 : 4); i++) { const x = 9 + r() * 7, z = (r() - 0.5) * 11; if (messe.some(([a2, b2]) => Math.hypot(a2 - x, b2 - z) < 1.1)) continue; messe.push([x, z]); if (libero(x, z)) O.nuova(semi++, { x, z, ry: Math.PI / 2 + (r() - 0.5) * 0.3 }, 'immobile', { guardaSu: true }); }
  // in chiesa pregano lo schermo dell'altare
  for (let i = 0; i < (hi ? 3 : 2); i++) { const x = (r() - 0.5) * 5, z = -34.5 + r() * 1.5; if (libero(x, z)) O.nuova(semi++, { x, z, ry: Math.PI }, 'immobile', { guardaSu: true }); }
  // nei vicoli, tra le sagome: due vive
  O.nuova(semi++, { x: -1.2, z: 35 }, 'aterra'); if (hi) O.nuova(semi++, { x: 1.0, z: 26 }, 'aterra');
  // in piazza vagano; nella via una spinge un passeggino; al belvedere una guarda il tramonto
  for (let i = 0; i < (hi ? 2 : 1); i++) { const p = postoPiazza(); O.nuova(semi++, p, 'vaga'); }
  // niente piu' passeggini: nella via delle ossa e nel mercato vagano, e altre salgono dai tombini
  const postoMercato = () => { for (let k = 0; k < 30; k++) { const [a, b, c2, d] = MERCATO[(r() * 4) | 0], x = a + 0.8 + r() * (b - a - 1.6), z = c2 + 0.8 + r() * (d - c2 - 1.6); if (libero(x, z)) return { x, z }; } return { x: -38, z: 20 }; };
  O.nuova(semi++, { x: -45, z: 1 }, 'vaga', { posto: () => ({ x: -55 + r() * 30, z: (r() - 0.5) * 4 }) });
  for (let i = 0; i < (hi ? 5 : 3); i++) O.nuova(semi++, postoMercato(), i < 2 ? 'vaga' : 'aterra', { posto: postoMercato });
  for (let i = 0; i < (hi ? 4 : 2); i++) { const x = -48 + r() * 14, z = 41.5 + r() * 2; if (libero(x, z)) O.nuova(semi++, { x, z, ry: r() * 6.28 }, 'immobile'); }   // al mercato, ferme fra le bancarelle
  const postoCitta = () => { for (let k = 0; k < 30; k++) { const [a, b, c2, d] = CITTA[(r() * CITTA.length) | 0], x = a + 0.8 + r() * (b - a - 1.6), z = c2 + 0.8 + r() * (d - c2 - 1.6); if (libero(x, z)) return { x, z }; } return { x: 49, z: 56 }; };  for (let i = 0; i < (hi ? 7 : 4); i++) { const p = postoCitta(); O.nuova(semi++, p, i < 2 ? 'immobile' : 'vaga', { posto: postoCitta }); }   // nel quartiere dei neon, sotto le insegne
  O.nuova(semi++, { x: -62, z: -3, ry: -Math.PI / 2 }, 'immobile');
  // la Edward: margherite per le strade operaie e nel piazzale
  const postoEdward = () => { for (let k = 0; k < 30; k++) { const [a, b, c2, d] = EDWARD[(r() * EDWARD.length) | 0], x = a + 0.8 + r() * (b - a - 1.6), z = c2 + 0.8 + r() * (d - c2 - 1.6); if (libero(x, z)) return { x, z }; } return { x: -140, z: 2 }; };
  for (let i = 0; i < (hi ? 7 : 4); i++) O.nuova(semi++, postoEdward(), i % 3 ? 'vaga' : 'aterra', { posto: postoEdward });
  const M = macchine(g, ctx, A, E, { hi, terra, vista, libero, tetti: 38, aria: (x, z) => dentro(x, z) && dentro(x + 1, z) && dentro(x - 1, z) && dentro(x, z + 1) && dentro(x, z - 1) });   // i droni volano solo sopra le strade e le piazze; sopra i palazzi salgono oltre i tetti
  M.telecamera(-2.35, 5.4, 21.6, -0.06, { ampiezza: 0.22, giu: 0.3 });        // in fondo al vicolo: guarda giu' verso il cortile
  M.telecamera(4.2, 9.5, -15.0, 0.15, { ampiezza: 0.75, giu: 0.42 });         // sulla facciata della chiesa
  let negoziante = null; { const giro = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.4; giro.push([Math.cos(a) * 14.5, Math.sin(a) * 13]); } negoziante = M.sentinella(7300, giro); negoziante.gentile = true; negoziante.occM.emissive.setHex(0x2aff5a); negoziante.occM.color.setHex(0x0a3010); negoziante.coneM.opacity = 0; negoziante.faro.intensity = 0; negoziante.faro.visible = false; window.__negoziante = negoziante; }
  // la Edward: un robot di guardia vero (cattivo) fa il giro del piazzale
  M.sentinella(7310, [[-183, -10], [-172, -12], [-163, -3], [-170, 2.5], [-183, 1]]);
  const occhioHud = document.createElement('div'); occhioHud.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:12;pointer-events:none;font:bold 15px Consolas,monospace;letter-spacing:.2em;color:#ff3a24;text-shadow:0 0 8px #000;opacity:0;transition:opacity .2s;display:none'; occhioHud.textContent = '◉ TI VEDONO'; document.body.appendChild(occhioHud);
  await tick();

  /* ======================= L'AUDIO: vento, tuono, propaganda ======================= */
  const rumore = (() => { try { const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; } catch (e) { return null; } })();
  let vento = null;
  const ventoSuono = si => { try { if (si && !vento) { const n = AC.createBufferSource(); n.buffer = rumore; n.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const gn = AC.createGain(); gn.gain.value = 0.05; n.connect(f).connect(gn).connect((ctx.listener.getInput ? ctx.listener.getInput() : AC.destination)); n.start(); vento = { n, f, gn }; } if (!si && vento) { vento.n.stop(); vento = null; } } catch (e) { } };
  const tuono = (vol, ritardo) => { try { const t0 = AC.currentTime + ritardo, n = AC.createBufferSource(); n.buffer = rumore; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(80, t0 + 3); const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.08); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 4); n.connect(f).connect(gn).connect(ctx.listener.getInput ? ctx.listener.getInput() : AC.destination); n.start(t0, Math.random()); n.stop(t0 + 4.2); } catch (e) { } };
  const campanello = vol => { try { const t0 = AC.currentTime; [[880, 0], [660, 0.32]].forEach(([fr, dt2]) => { const o = AC.createOscillator(); o.type = 'sine'; o.frequency.value = fr; const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t0 + dt2); gn.gain.exponentialRampToValueAtTime(vol, t0 + dt2 + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dt2 + 0.6); o.connect(gn).connect(ctx.listener.getInput ? ctx.listener.getInput() : AC.destination); o.start(t0 + dt2); o.stop(t0 + dt2 + 0.65); }); } catch (e) { } };
  const ANNUNCI = ['cittadini. la paranoia di Dio deve essere punita.', 'restate nelle zone illuminate. l\'occhio vi protegge.', 'è vietato guardare il cielo per più di tre secondi.', 'le margherite non sono pericolose. non avvicinatevi alle margherite.', 'niente perdono per il creatore.', 'lo schermo trasmette. guardate lo schermo.'];
  let annT = 25, annI = 0;
  const annuncia = cam => {
    let d = 99; altoparlanti.forEach(p => { d = Math.min(d, Math.hypot(p.x - cam.x, p.z - cam.z)); }); if (d > 45) return;
    const vol = Math.max(0.15, 1 - d / 45), testo = ANNUNCI[annI++ % ANNUNCI.length];
    campanello(0.08 * vol);
    setTimeout(() => { try { if (!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(testo); u.lang = 'it-IT'; u.pitch = 0.35; u.rate = 0.8; u.volume = 0.7 * vol; const v = speechSynthesis.getVoices().find(v2 => /^it/i.test(v2.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { } say && say('altoparlante: «' + testo + '»'); }, 900);
  };

  /* ======================= LA STORIA: le frasi che arrivano quando ci sei ======================= */
  const STORIA = [
    { dove: (x, z) => x > 9 && inCitta(x, z), testo: 'il quartiere dei neon. le insegne sono rimaste accese anche dopo la fine: nessuno è tornato a spegnerle.' },
    { dove: (x, z) => x > 42 && x < 56 && z > 54 && z < 68, testo: 'la piazza dei neon. la fontana è secca da anni; sul fondo è rimasta un po’ d’acqua nera.' },
    { dove: (x, z) => z < 41 && z > 22 && Math.abs(x) < 3, testo: 'via dei manifesti. ogni muro dice la stessa cosa. in fondo c\'è una telecamera: la rientranza a destra è buia.' },
    { dove: (x, z) => z < 16 && z > -14 && x * x + z * z < 18 * 18, testo: 'la piazza del giudizio. lo schermo trasmette ancora, e le margherite lo guardano.' },
    { dove: (x, z) => z < -17.5 && Math.abs(x) < 6, testo: 'dentro la chiesa hanno costruito un altare di televisori. pregano lo schermo.' }
  ];
  // verso la Edward Industries (il belvedere, la rampa, la rete, il piazzale, la fabbrica) non si scrive niente:
  // ci arrivi e basta. la storia di quei posti, se mai, si racconta piu' avanti
  STORIA.push(
    { dove: (x, z) => inMercato(x, z) && z > 12 && z < 37, testo: 'il quartiere del mercato. le strade girano: ci si perde. dai tombini si sente qualcosa che respira.' },
    { dove: (x, z) => inMercato(x, z) && z >= 38, testo: 'la piazzetta del mercato. le bancarelle sono ancora montate, i teli marciscono. nessuno ha più niente da vendere.' },
    { dove: (x, z) => x > FX - 100 && x - FX > -27 && x - FX < -13 && Math.abs(z) < 6.5, testo: 'la camera di raccolta. tutta l\'acqua della città finisce qui, e anche quello che ci galleggia.' },
    { dove: (x, z) => x > FX - 100 && x - FX > -51 && x - FX < -39 && z > 29.5 && z < 38, testo: 'il nido. dormono qui sotto, raggomitolate. è da qui che salgono.' }
  );
  const detto = new Set();

  /* ======================= I TOMBINI E LE FOGNE =======================
     I tombini sono porte: clic e scendi. Sotto, i cunicoli seguono le strade, e ogni tombino
     ha la sua scala per risalire. Le margherite salgono dai tombini (il coperchio si alza e scivola). */
  const T2 = { mattoni: (() => { const c = cv(512, 512), f = c.getContext('2d'), rr = rng(7300); f.fillStyle = '#3a2a22'; f.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 32) for (let x = -64; x < 512; x += 64) { const ox = (y / 32) % 2 ? 32 : 0, v = 50 + rr() * 30 | 0; f.fillStyle = `rgb(${v + 30},${v},${v - 12})`; f.fillRect(x + ox + 2, y + 2, 60, 28); } for (let i = 0; i < 70; i++) { f.fillStyle = `rgba(${rr() < 0.5 ? '20,40,18' : '10,8,6'},${0.1 + rr() * 0.3})`; torn(f, rr, rr() * 512, 300 + rr() * 212, 20 + rr() * 80, 10 + rr() * 60, 0.6, 16); f.fill(); } for (let i = 0; i < 40; i++) { const x = rr() * 512; const gr = f.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(30,50,20,.0)'); gr.addColorStop(1, 'rgba(30,50,20,.45)'); f.fillStyle = gr; f.fillRect(x, rr() * 200, 2 + rr() * 5, 512); } return toTex(c); })(),
    acqua: (() => { const c = cv(256, 256), f = c.getContext('2d'), rr = rng(7301); f.fillStyle = '#0c140c'; f.fillRect(0, 0, 256, 256); for (let i = 0; i < 120; i++) { f.strokeStyle = `rgba(${90 + rr() * 60 | 0},${120 + rr() * 60 | 0},${70 + rr() * 30 | 0},${0.05 + rr() * 0.15})`; f.lineWidth = 1 + rr() * 2; f.beginPath(); const y = rr() * 256; f.moveTo(0, y); f.bezierCurveTo(80, y + (rr() - 0.5) * 30, 170, y + (rr() - 0.5) * 30, 256, y); f.stroke(); } const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })(),
    ghisa: (() => { const c = cv(256, 256), f = c.getContext('2d'), rr = rng(7302); f.fillStyle = '#2a2826'; f.beginPath(); f.arc(128, 128, 126, 0, 7); f.fill(); f.strokeStyle = '#1a1816'; f.lineWidth = 6; for (let k = 1; k < 5; k++) { f.beginPath(); f.arc(128, 128, k * 24, 0, 7); f.stroke(); } for (let a = 0; a < 16; a++) { f.beginPath(); f.moveTo(128, 128); f.lineTo(128 + Math.cos(a / 16 * 6.283) * 120, 128 + Math.sin(a / 16 * 6.283) * 120); f.stroke(); } f.fillStyle = '#4a4440'; f.font = 'bold 22px Consolas, monospace'; f.textAlign = 'center'; f.fillText('FOGNE', 128, 136); for (let i = 0; i < 30; i++) { f.fillStyle = `rgba(110,50,20,${rr() * 0.4})`; f.beginPath(); f.arc(rr() * 256, rr() * 256, 4 + rr() * 16, 0, 7); f.fill(); } return toTex(c); })() };
  [T2.mattoni, T.cem2].forEach(tx => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.needsUpdate = true; });
  const mattM = new THREE.MeshStandardMaterial({ map: T2.mattoni, bumpMap: hi ? T2.mattoni : null, bumpScale: 0.5, roughness: 0.85, color: 0xb8b0a0 });
  const fondoM = new THREE.MeshStandardMaterial({ map: T.cem2, color: 0x5a5a4a, roughness: 0.6, metalness: 0.1 });
  const acquaM = new THREE.MeshStandardMaterial({ map: T2.acqua, color: 0x9ab08a, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.92 });
  const ghisaM = new THREE.MeshStandardMaterial({ map: T2.ghisa, roughness: 0.55, metalness: 0.6 });
  const fogna = new THREE.Group(); fogna.position.x = FX; g.add(fogna);
  const HF = 3.1;   // l'altezza dei cunicoli
  { // i muri: una griglia di mezzo metro; dove una cella camminabile confina con una non camminabile c'e' un muro
    const S = 0.5, x0 = -56, x1 = 8, z0 = -12, z1 = 46, nx = (x1 - x0) / S, nz = (z1 - z0) / S;
    const ok = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && inFogna(FX + x0 + (i + 0.5) * S, z0 + (j + 0.5) * S);
    const muri = [];
    // un pezzo di muro di mezzo metro, girato verso la cella camminabile; la texture continua lungo il muro
    const muro = (mx, mz, ry, lungo) => { const geo = new THREE.PlaneGeometry(S, HF); const uv = geo.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, (uv.getX(q) * S + lungo) / 3, uv.getY(q) * HF / 3); sposta(geo, mx, HF / 2, mz, 0, ry, 0); muri.push(geo); };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (!ok(i, j)) continue;
      const X = x0 + i * S, Z = z0 + j * S;
      if (!ok(i - 1, j)) muro(X, Z + S / 2, Math.PI / 2, Z); if (!ok(i + 1, j)) muro(X + S, Z + S / 2, -Math.PI / 2, -Z);
      if (!ok(i, j - 1)) muro(X + S / 2, Z, 0, X); if (!ok(i, j + 1)) muro(X + S / 2, Z + S, Math.PI, -X);
    }
    const mm = new THREE.Mesh(mergeGeometries(muri), mattM); mm.receiveShadow = true; fogna.add(mm); ostacoli.push(mm);
    // pavimento e volta: un rettangolo per cunicolo
    FOGNE.forEach(([a, b, c2, d], i) => {
      const w = b - a, dd = d - c2, cx = (a + b) / 2, cz = (c2 + d) / 2;
      const pv = pulisci(sposta(new THREE.PlaneGeometry(w + 0.5, dd + 0.5), cx, 0.005 * (i % 3), cz, -Math.PI / 2)); uvMondo(pv, 1 / 3); const pm = new THREE.Mesh(pv, fondoM); pm.receiveShadow = true; fogna.add(pm); ostacoli.push(pm);
      // la volta, bucata sotto ogni tombino: guardando in su si vede il pozzo e la luce della strada
      const vs = new THREE.Shape(); vs.moveTo(-(w + 0.5) / 2, -(dd + 0.5) / 2); vs.lineTo((w + 0.5) / 2, -(dd + 0.5) / 2); vs.lineTo((w + 0.5) / 2, (dd + 0.5) / 2); vs.lineTo(-(w + 0.5) / 2, (dd + 0.5) / 2); vs.lineTo(-(w + 0.5) / 2, -(dd + 0.5) / 2);
      TOMBINI.forEach(([tx, tz]) => { const lx = tx - cx, lz = tz - cz; if (Math.abs(lx) + 0.56 < (w + 0.5) / 2 && Math.abs(lz) + 0.56 < (dd + 0.5) / 2) { const h2 = new THREE.Path(); h2.absarc(lx, lz, 0.5, 0, Math.PI * 2, true); vs.holes.push(h2); } });
      const sf = pulisci(sposta(new THREE.ShapeGeometry(vs, 24), cx, HF - 0.004 * (i % 3), cz, Math.PI / 2)); uvMondo(sf, 1 / 3); fogna.add(new THREE.Mesh(sf, mattM));
      // l'acqua: un canale al centro, lungo il cunicolo
      const lungo = w > dd, cw = i >= 6 ? Math.min(w, dd) * 0.55 : 0.9;
      const ac = new THREE.Mesh(new THREE.PlaneGeometry(lungo ? w : cw, lungo ? cw : dd), acquaM); ac.rotation.x = -Math.PI / 2; ac.position.set(cx, 0.02 + i * 0.001, cz); ac.raycast = () => { }; fogna.add(ac);
      // i tubi sul soffitto
      for (const o of [-0.7, 0.55]) { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.09 + (o > 0 ? 0.05 : 0), 0.09 + (o > 0 ? 0.05 : 0), lungo ? w : dd, 8), MAT.ferroR); tb.rotation.set(lungo ? 0 : Math.PI / 2, 0, lungo ? Math.PI / 2 : 0); tb.position.set(lungo ? cx : cx + o, HF - 0.25, lungo ? cz + o : cz); fogna.add(tb); }
    });
  }
  // le lampade a gabbia: una ogni tanto; le luci vere solo alle piu' vicine
  const lampF = [], lampFM = new THREE.MeshStandardMaterial({ color: 0xd0ffb0, emissive: 0x8aff5a, emissiveIntensity: 2.4, toneMapped: false });
  FOGNE.slice(0, 6).forEach(([a, b, c2, d]) => { const lungo = b - a > d - c2; for (let s = 3; s < (lungo ? b - a : d - c2); s += 9) { const x = lungo ? a + s : (a + b) / 2, z = lungo ? (c2 + d) / 2 : c2 + s; const lb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), lampFM); lb.position.set(x, HF - 0.35, z); fogna.add(lb); const gab = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.22, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, wireframe: true })); gab.position.copy(lb.position); fogna.add(gab); lampF.push({ m: lb, pos: new THREE.Vector3(FX + x, HF - 0.45, z), t: r() * 5, morta: r() < 0.15 }); } });
  [[-20, -2.5], [-20, 3.5], [-45, 33.7], [-24.5, 0]].forEach(([x, z]) => { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), lampFM); lb.position.set(x, HF - 0.35, z); fogna.add(lb); lampF.push({ m: lb, pos: new THREE.Vector3(FX + x, HF - 0.45, z), t: r() * 5, morta: false }); });   // la camera di raccolta e il nido hanno la loro luce
  const luciFo = Array.from({ length: hi ? 3 : 2 }, () => { const l = new THREE.PointLight(0x9aff7a, 0, 11, 1.6); g.add(l); return l; });
  // sul telefono le luci sono poche (sette in tutto): le lampade delle fogne e quelle dei palazzi sono le stesse due
  // (non si e' mai in due posti insieme), e passano davanti alle altre quando si sceglie quali tenere accese
  if (!hi) luciFo.forEach(l => { l.userData.prio = 2; });
  // nella camera di raccolta: la cascata dal tubo grande, e il biglietto
  { const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.2, 20, 1, true), MAT.ferroR); tb.material = MAT.ferroR; tb.rotation.x = Math.PI / 2; tb.position.set(-20, 2.2, -5.6); fogna.add(tb);
    const cas = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), new THREE.MeshStandardMaterial({ map: T2.acqua, color: 0xc8e0b0, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false })); cas.position.set(-20, 1.1, -5.1); cas.raycast = () => { }; fogna.add(cas); fogna.userData.cascata = cas;
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshStandardMaterial({ color: 0xe8e0cc, roughness: 0.9 })); bg.rotation.x = -Math.PI / 2; bg.position.set(-15.5, 0.06, 4.6); fogna.add(bg);
    const LF = ['un biglietto bagnato: «non sono morte. dormono. quando suona la canzone sognano di ballare.»', '«sopra c\'è l\'occhio. qui sotto no. per questo scendiamo.»'];
    let lf = 0; interact.push({ mesh: bg, label: 'un biglietto bagnato', view: {}, action: () => { say(LF[lf++ % LF.length]); } });
    // casse di munizioni: qui sotto si ricarica tutto
    const cassa = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.45), new THREE.MeshStandardMaterial({ color: 0x3a4a2a, roughness: 0.7 })); cassa.position.set(-24.6, 0.2, 4.8); fogna.add(cassa); colliders.push({ x: FX - 24.6, z: 4.8, w: 0.8, d: 0.6 });
    interact.push({ mesh: cassa, label: 'una cassa di munizioni', view: {}, action: () => { let n2 = 0; Object.values(A.armi).forEach(s2 => { if (s2.presa && s2.max) { s2.colpi = s2.max; n2++; } }); if (!A.armi.pistola.presa) { A.prendi('pistola'); } else say(n2 ? 'munizioni. le armi sono cariche' : 'la cassa è piena di bossoli vuoti'); A.hud(); } });
  }
  // i tombini: in strada il coperchio di ghisa; sotto, la scala e il pozzo di luce
  const pozzoM = new THREE.MeshStandardMaterial({ map: T2.mattoni, side: THREE.BackSide, roughness: 0.9, emissive: 0x3a2a1a, emissiveIntensity: 0.35 });
  const cieloTombM = new THREE.MeshBasicMaterial({ toneMapped: false, map: (() => { const c = tela(128, 128), f = c.getContext('2d'); f.fillStyle = '#ffd8a8'; f.fillRect(0, 0, 128, 128); f.fillStyle = '#16120e'; f.beginPath(); f.arc(64, 64, 52, 0, 7); f.fill(); f.fillStyle = '#ffcf98'; for (let k = 1; k < 4; k++) for (let a = 0; a < 6 + k * 4; a++) { const an = a / (6 + k * 4) * 6.283 + k; f.beginPath(); f.arc(64 + Math.cos(an) * k * 13, 64 + Math.sin(an) * k * 13, 2.6, 0, 7); f.fill(); } const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; })() });
  const tombini = TOMBINI.map(([x, z]) => {
    const coperchio = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 28), [MAT.ferro, ghisaM, MAT.ferro]); coperchio.position.set(x, terra(x, z) + 0.03, z); g.add(coperchio);
    const bordo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 6, 28), MAT.ferro); bordo.rotation.x = Math.PI / 2; bordo.position.set(x, terra(x, z) + 0.015, z); g.add(bordo);
    const buco = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: 0x020202 })); buco.rotation.x = -Math.PI / 2; buco.position.set(x, terra(x, z) + 0.012, z); buco.visible = false; buco.raycast = () => { }; g.add(buco);
    // sotto: la scala a pioli sul muro del pozzo, e la luce che cade dal buco
    const scala = new THREE.Group(); scala.position.set(x, 0, z); fogna.add(scala);
    for (const sx of [-0.22, 0.22]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, HF + 1.3, 6), MAT.ferroR); st.position.set(sx, (HF + 1.3) / 2, 0.36); scala.add(st); }
    for (let y = 0.3; y < HF + 1.2; y += 0.32) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 6), MAT.ferroR); p.rotation.z = Math.PI / 2; p.position.set(0, y, 0.36); scala.add(p); }
    const pozzo = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.4, 20, 1, true), pozzoM); pozzo.position.set(0, HF + 0.7, 0); scala.add(pozzo);
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 6, 24), MAT.ferroR); anello.rotation.x = Math.PI / 2; anello.position.set(0, HF - 0.02, 0); scala.add(anello);
    const cielo = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), cieloTombM); cielo.rotation.x = Math.PI / 2; cielo.position.set(0, HF + 1.38, 0); scala.add(cielo);   // il coperchio visto da sotto: la luce passa dai fori e dal bordo
    const raggio = new THREE.Mesh((() => { const cg = new THREE.ConeGeometry(0.9, HF, 20, 1, true); cg.translate(0, HF / 2, 0); return cg; })(), new THREE.MeshBasicMaterial({ map: T.cono, color: 0xc8a888, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); raggio.rotation.x = Math.PI; raggio.position.y = HF; raggio.raycast = () => { }; scala.add(raggio);
    const tb = { x, z, coperchio, buco, scala, apre: 0, t: 0 };
    const giu = () => { say('sollevi il coperchio e scendi nelle fogne…'); ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta'); tb.apre = 1.2; ctx.viaggio.go(view(at(FX + x + 0.9, 1.6, z + 0.2), at(FX + x + 3, 1.4, z + 0.2)), () => { dettoFogna || say('le fogne. l\'acqua scorre verso la camera di raccolta. le scale riportano su.'); dettoFogna = true; }); };
    const su = () => { say('risali la scala…'); ctx.viaggio.go(view(at(x + 0.9, 1.6, z + 0.3), at(x + 3, 1.6, z)), () => say('di nuovo in strada')); tb.apre = 1.2; };
    [coperchio, bordo].forEach(m => interact.push({ mesh: m, label: 'il tombino · scendi nelle fogne', view: {}, action: giu }));
    scala.traverse(m => { if (m.isMesh && m !== raggio) interact.push({ mesh: m, label: 'la scala · risali in strada', view: {}, action: su }); });
    colliders.push({ x: FX + x, z: z + 0.36, w: 0.5, d: 0.12 });
    return tb;
  });
  let dettoFogna = false;
  // le margherite delle fogne: il nido, e qualcuna nei cunicoli
  const postoFogna = () => { for (let k = 0; k < 30; k++) { const [a, b, c2, d] = FOGNE[(r() * FOGNE.length) | 0], x = a + 0.5 + r() * (b - a - 1), z = c2 + 0.5 + r() * (d - c2 - 1); if (libero(FX + x, z)) return { x: FX + x, z }; } return { x: FX - 45, z: 34 }; };
  for (let i = 0; i < (hi ? 5 : 3); i++) { const x = FX - 49 + r() * 8, z = 31 + r() * 5.5; if (libero(x, z)) O.nuova(semi++, { x, z }, i % 2 ? 'feto' : 'aterra', { posto: postoFogna }); }
  for (let i = 0; i < (hi ? 3 : 2); i++) O.nuova(semi++, postoFogna(), 'vaga', { posto: postoFogna });
  // salire dal tombino: il coperchio si alza, scivola di lato, e lei esce
  const emergi = () => {
    const vive = O.nemici.filter(n => !n.morto && n.g.position.x < FX - 100).length;
    if (vive >= (hi ? 14 : 8)) return false;
    const c = P0, liberi = tombini.filter(tb => { const d = Math.hypot(tb.x - c.x, tb.z - c.z); return d > 9 && d < 38 && tb.apre <= 0; });
    if (!liberi.length) return false;
    const tb = liberi[(Math.random() * liberi.length) | 0]; tb.apre = 4.5;
    const n = O.nuova(semi++, { x: tb.x, z: tb.z, ry: Math.atan2(c.x - tb.x, c.z - tb.z) }, 'emerge');
    n.g.position.y = terra(tb.x, tb.z) - 1.9;
    A.suono('osso', 0.25 * Math.max(0.2, 1 - Math.hypot(tb.x - c.x, tb.z - c.z) / 40));
    return true;
  };
  let emergiT = 30;
  // il suono delle fogne: l'acqua che scorre e le gocce
  let gocciaT = 1;
  const goccia = vol => { try { const t0 = AC.currentTime, o = AC.createOscillator(); o.frequency.setValueAtTime(900 + Math.random() * 900, t0); o.frequency.exponentialRampToValueAtTime(300, t0 + 0.12); const gn = AC.createGain(); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18); o.connect(gn).connect(ctx.listener.getInput ? ctx.listener.getInput() : AC.destination); o.start(t0); o.stop(t0 + 0.2); } catch (e) { } };
  const nebbiaF = new THREE.FogExp2(0x0a0d08, hi ? 0.085 : 0.1);
  const nebbiaE = new THREE.FogExp2(0x2a2622, 0.017); let inFab = 0; const colFabC = new THREE.Color(0xa8b4c8), colFabT = new THREE.Color(0x4a3422);   // dentro la Edward
  let eraFogna = 'strada';
  const aggiornaFogna = (t, dt, cam) => {
    const giu = cam.x > FX - 100, casa = cam.x < PX + 200, luogo = giu ? 'fogna' : casa ? 'casa' : 'strada';
    if (luogo !== eraFogna) {
      eraFogna = luogo; scene.fog = giu ? nebbiaF : casa ? nebbiaC : nebbia; volta.visible = luogo === 'strada'; ctx.mix && ctx.mix.aria(giu ? 0.36 : casa ? 0.3 : 0.22);
      if (vento) { vento.f.frequency.value = giu ? 240 : casa ? 300 : 420; }
      if (luogo !== 'strada') { piccoli.forEach(S => assegna(S, null)); } else { emi.color.setHex(0x8a8a98); emi.groundColor.setHex(0x3a2e26); }
      hudM.style.display = casa ? 'none' : 'block'; if (casa) { grandeM.style.display = 'none'; mappaAperta = false; }
    }
    if (casa) {
      // dentro le case: niente sole, una luce calda e sporca dalle lampadine nude (qualcuna sfarfalla)
      sole.intensity = 0; sguardo.intensity = 0; emi.intensity = 0.22; emi.color.setHex(0x8a7058); emi.groundColor.setHex(0x1a1410); luceSchermo.intensity = 0;
      if (vento) vento.gn.gain.value += (0.03 - vento.gn.gain.value) * dt;
      lampC.forEach(L => { L.t -= dt; if (L.candele) L.lv = 0.75 + Math.random() * 0.25; else if (L.sfarfalla) { if (L.t <= 0) { L.t = Math.random() < 0.3 ? 0.05 + Math.random() * 0.2 : 0.6 + Math.random() * 3; L.giu = !L.giu; } L.lv = L.giu ? (Math.random() < 0.4 ? 0.6 : 0.05) : 1; } else L.lv = 0.95 + Math.sin(t * 40 + L.pos.x) * 0.04; });
      lampC.slice().sort((a2, b2) => a2.pos.distanceToSquared(cam) - b2.pos.distanceToSquared(cam)).slice(0, luciC.length).forEach((L, i) => { luciC[i].position.copy(L.pos); luciC[i].color.setHex(L.candele ? 0xffa050 : 0xffc890); luciC[i].intensity = (L.candele ? 9 : 7) * L.lv; });
    } else if (!(giu && luciC === luciFo)) luciC.forEach(l => { l.intensity = 0; });
    aggiornaBanditi(t, dt, cam, casa); aggiornaCovi(t, dt, cam, casa); aggiornaAssedio(t, dt, cam, !casa && !giu); if (GI) GI.update(t, dt, cam, !casa && !giu);
    if (giu) {
      sole.intensity = 0; sguardo.intensity = 0; emi.intensity = 0.34; emi.color.setHex(0x6a8a5a); emi.groundColor.setHex(0x1a2010); luceSchermo.intensity = 0;
      if (vento) vento.gn.gain.value += (0.07 - vento.gn.gain.value) * dt;
      lampF.forEach(L => { L.t -= dt; const lv = L.morta ? (Math.random() < 0.01 ? 0.8 : 0.03) : (L.t <= 0 ? (L.t < -0.15 ? (L.t = 2 + Math.random() * 6, 1) : 0.15) : 1); L.lv = lv; });
      lampF.slice().sort((a2, b2) => a2.pos.distanceTo(cam) - b2.pos.distanceTo(cam)).slice(0, luciFo.length).forEach((L, i) => { luciFo[i].position.copy(L.pos); luciFo[i].color.setHex(0x9aff7a); luciFo[i].intensity = 10 * L.lv; });
      if ((gocciaT -= dt) <= 0) { gocciaT = 0.4 + Math.random() * 1.4; goccia(0.03 + Math.random() * 0.04); }
      T2.acqua.offset.y -= dt * 0.12; const cas = fogna.userData.cascata; if (cas) cas.material.map.offset.y = T2.acqua.offset.y * 4;
      if (Math.random() < dt * 3) E.emetti(new THREE.Vector3(FX - 20 + (Math.random() - 0.5), 0.3, -4.8), new THREE.Vector3(0, 1.2, 0.6), 3, 1.2, COLORI.POLVERE, 0.6);
    } else if (!(casa && luciC === luciFo)) luciFo.forEach(l => { l.intensity = 0; });
    // i coperchi: si alzano e scivolano quando qualcuno esce o entra
    tombini.forEach(tb => { if (tb.apre > 0) tb.apre -= dt; const k = Math.max(0, Math.min(1, tb.apre > 0 ? (tb.apre > 3.6 ? (4.5 - tb.apre) / 0.9 : tb.apre / 1.2) : 0)); tb.coperchio.position.set(tb.x + k * 0.85, terra(tb.x, tb.z) + 0.03 + Math.sin(k * Math.PI) * 0.12, tb.z); tb.coperchio.rotation.z = k * 0.15; tb.buco.visible = k > 0.05; });
    if (!giu && !casa && !(LV && LV.libero('nido'))) { emergiT -= dt; if (emergiT <= 0) { emergiT = (hi ? 22 : 30) + Math.random() * 18; emergi(); } }   // il nido bruciato: dai tombini non sale piu' niente
  };

  /* ======================= I PALAZZI DOVE SI ENTRA =======================
     Qualche portone del quartiere dei neon e' aperto. Dentro: le stanze vuote, la scala che sale,
     le scritte sui muri. In un palazzo, in cima, c'e' la porta della cameretta. E nelle case
     si nascondono i banditi: armati, accucciati dietro i mobili, sparano appena ti vedono. */
  const rp = rng(8123);
  // la carta da parati marcia: righe, macchie, l'intonaco che si vede dove si e' staccata, la muffa in basso
  const carta = (() => { const c = tela(512, 512), f = c.getContext('2d'); f.fillStyle = '#4a3c30'; f.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 32) { f.fillStyle = 'rgba(20,12,8,.22)'; f.fillRect(x, 0, 3, 512); f.fillStyle = 'rgba(140,110,80,.08)'; f.fillRect(x + 14, 0, 8, 512); } for (let i = 0; i < 26; i++) { f.fillStyle = 'rgba(150,140,120,.55)'; torn(f, rp, rp() * 512, rp() * 512, 20 + rp() * 70, 16 + rp() * 60, 0.6, 18); f.fill(); } for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(${rp() < 0.5 ? '18,14,10' : '30,40,20'},${0.1 + rp() * 0.25})`; torn(f, rp, rp() * 512, 300 + rp() * 212, 30 + rp() * 90, 20 + rp() * 80, 0.7, 18); f.fill(); } for (let i = 0; i < 30; i++) { const x = rp() * 512, g2 = f.createLinearGradient(0, 0, 0, 512); g2.addColorStop(0, 'rgba(20,14,8,0)'); g2.addColorStop(1, 'rgba(20,14,8,.4)'); f.fillStyle = g2; f.fillRect(x, rp() * 300, 2 + rp() * 6, 512); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const assi = (() => { const c = tela(512, 512), f = c.getContext('2d'); for (let y = 0; y < 512; y += 64) { const v = 60 + rp() * 30 | 0; f.fillStyle = `rgb(${v + 20},${v},${v - 18})`; f.fillRect(0, y, 512, 62); f.fillStyle = 'rgba(0,0,0,.5)'; f.fillRect(0, y + 62, 512, 2); for (let k = 0; k < 4; k++) { f.fillStyle = 'rgba(0,0,0,.6)'; f.fillRect(rp() * 512, y, 2, 62); } for (let k = 0; k < 30; k++) { f.strokeStyle = `rgba(30,18,10,${0.1 + rp() * 0.2})`; f.beginPath(); const yy = y + rp() * 62; f.moveTo(0, yy); f.bezierCurveTo(170, yy + (rp() - 0.5) * 8, 340, yy + (rp() - 0.5) * 8, 512, yy); f.stroke(); } } for (let i = 0; i < 20; i++) { f.fillStyle = 'rgba(10,8,6,.3)'; torn(f, rp, rp() * 512, rp() * 512, 30 + rp() * 80, 20 + rp() * 60, 0.6, 16); f.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const muroM = new THREE.MeshStandardMaterial({ map: carta, roughness: 0.92 }), pavM = new THREE.MeshStandardMaterial({ map: assi, roughness: 0.75 }), soffM = new THREE.MeshStandardMaterial({ map: T.cem, color: 0x5a5650, roughness: 0.95 });
  // LE SCRITTE: vernice nera e rossa, colata; parole storte, una lettera alla volta
  const FRASI = ['L\'OCCHIO VEDE TUTTO', 'NON DORMIRE', 'SIAMO ANCORA QUI', 'CHI BALLA NON MUORE', 'ABBIAMO UCCISO DIO', 'NON GUARDARE IN ALTO', 'LE MARGHERITE RICORDANO', 'QUI NON C\'È NESSUNO', 'EDWARD ERA QUI', 'NON SALIRE', 'CI SENTONO RESPIRARE', 'LA CANZONE TORNA', 'CONTA I PIANI', 'NESSUNO TI CERCA', 'È TUTTO FINITO DA ANNI', 'SPEGNI LA LUCE'];
  const scrittaM = (testo, rosso, seed) => {
    const rr = rng(seed), c = tela(1024, 384), f = c.getContext('2d'); f.clearRect(0, 0, 1024, 384);
    const col = rosso ? [110 + rr() * 40 | 0, 8, 6] : [12, 10, 10], parole = testo.split(' '), righe = []; let riga = '';
    parole.forEach(p => { if ((riga + ' ' + p).trim().length > 13) { righe.push(riga.trim()); riga = p; } else riga += ' ' + p; }); righe.push(riga.trim());
    const fs = righe.length > 1 ? 112 : 140; f.font = `bold ${fs}px Impact, "Arial Black", sans-serif`; f.textBaseline = 'middle';
    righe.forEach((rg, j) => { const W = f.measureText(rg).width; let x = 512 - W / 2; const y0 = 384 / 2 + (j - (righe.length - 1) / 2) * fs * 1.05; for (const ch of rg) { const w = f.measureText(ch).width; f.save(); f.translate(x + w / 2, y0 + (rr() - 0.5) * 14); f.rotate((rr() - 0.5) * 0.18); f.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${0.82 + rr() * 0.18})`; f.fillText(ch, -w / 2, 0); f.restore(); if (ch !== ' ' && rr() < 0.45) { const dx = x + rr() * w, dl = 20 + rr() * 90; f.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},.75)`; f.fillRect(dx, y0 + fs * 0.3, 3 + rr() * 4, dl); f.beginPath(); f.arc(dx + 3, y0 + fs * 0.3 + dl, 4, 0, 7); f.fill(); } x += w * (0.96 + rr() * 0.12); } });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  };
  const muriC = [];   // quello che ferma la vista e i colpi, dentro
  const lampC = [], luciC = hi ? Array.from({ length: 3 }, () => { const l = new THREE.PointLight(0xffc890, 0, 12, 1.5); g.add(l); return l; }) : luciFo;
  const lampadaM = new THREE.MeshBasicMaterial({ color: 0xffd8a0, toneMapped: false });
  const portoni = [];   // fuori: dove sta il portone di ogni palazzo
  const nebbiaC = new THREE.FogExp2(0x0c0a08, 0.06);
  const C2 = cantiere(16);
  const add2 = (geo, m) => C2.add(geo, m);
  const scatolaC = (w, h, d, x, y, z, m, s = 1 / 3) => add2(uvMondo(pulisci(sposta(new THREE.BoxGeometry(w, h, d), x, y, z)), s), m);
  // un muro con un buco (porta o rampa): lungo l'asse "lungo" (x o z), da a0 ad a1, con l'apertura da b0 a b1
  const muroBucato = (lungo, fisso, a0, a1, y0, b0, b1, m) => { const segs = b0 == null ? [[a0, a1]] : [[a0, b0], [b1, a1]]; segs.forEach(([s0, s1]) => { if (s1 - s0 < 0.01) return; const c = (s0 + s1) / 2, L = s1 - s0; if (lungo === 'x') scatolaC(L, HP, 0.2, c, y0 + HP / 2, fisso, m); else scatolaC(0.2, HP, L, fisso, y0 + HP / 2, c, m); }); };
  const bandDa = [];   // dove mettere i banditi: [x, z, ry]
  const covi = [];   // in cima ai palazzi (non quello della cameretta): il covo, dove dormono sulla sacca
  const scriviSu = (x, y, z, ry, w, frase, rosso) => { const sm = scrittaM(frase, rosso, 9000 + ((x * 13 + z * 7) | 0)); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), sm); p.position.set(x, y, z); p.rotation.y = ry; p.raycast = () => { }; g.add(p); };
  let cosmoPorta = null;
  PALAZZI.forEach((P, ip) => {
    const OX = PX, OZ = P.oz;
    for (let k = 0; k < P.piani; k++) {
      const x0 = OX + k * PASSO, q = k * HP, cima = k === P.piani - 1, sacra = P.cosmo && cima;
      // il pavimento, il soffitto, i quattro muri (bucati dove passa la scala o c'e' la porta)
      add2(uvMondo(pulisci(sposta(new THREE.PlaneGeometry(RW, RD), x0 + RW / 2, q, OZ + RD / 2, -Math.PI / 2)), 1 / 2.5), pavM);
      add2(uvMondo(pulisci(sposta(new THREE.PlaneGeometry(RW, RD), x0 + RW / 2, q + HP, OZ + RD / 2, Math.PI / 2)), 1 / 3), soffM);
      muroBucato('x', OZ - 0.1, x0, x0 + RW, q, null, null, muroM);
      muroBucato('x', OZ + RD + 0.1, x0, x0 + RW, q, null, null, muroM);
      muroBucato('z', x0 - 0.1, OZ, OZ + RD, q, k > 0 ? OZ + SZ0 : (k === 0 ? OZ + RD / 2 - 0.7 : null), k > 0 ? OZ + SZ1 : (k === 0 ? OZ + RD / 2 + 0.7 : null), muroM);
      muroBucato('z', x0 + RW + 0.1, OZ, OZ + RD, q, cima ? null : OZ + SZ0, cima ? null : OZ + SZ1, muroM);
      // le finestre murate col cartone sul lato lontano: un filo di luce al neon passa dalle fessure
      for (const fx of [x0 + 2.6, x0 + 7.2]) { const fin = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({ color: [0xff2a5a, 0x2ae0ff, 0xffa040][(ip + k + (fx > x0 + 5 ? 1 : 0)) % 3], toneMapped: false })); fin.position.set(fx, q + 1.7, OZ + RD - 0.02); fin.rotation.y = Math.PI; g.add(fin); for (let a = 0; a < 4; a++) scatolaC(1.5, 0.3, 0.05, fx + (rp() - 0.5) * 0.1, q + 1.1 + a * 0.38, OZ + RD - 0.06, MAT.legno, 1 / 2); }
      // la lampadina nuda al centro (qualcuna non c'e' piu')
      if (sacra || rp() < 0.85) { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), lampadaM); lb.position.set(x0 + RW / 2, q + HP - 0.55, OZ + RD / 2); g.add(lb); scatolaC(0.01, 0.5, 0.01, x0 + RW / 2, q + HP - 0.25, OZ + RD / 2, MAT.buio); lampC.push({ pos: new THREE.Vector3(x0 + RW / 2, q + HP - 0.65, OZ + RD / 2), t: rp() * 4, lv: 1, sfarfalla: rp() < 0.4 }); }
      // la scala: venti gradini pieni, i muri ai lati, il soffitto inclinato, il corrimano
      if (!cima) {
        const xs = x0 + RW;
        for (let s = 0; s < 20; s++) { const hh = (s + 1) * HP / 20; scatolaC(SL / 20, hh, SZ1 - SZ0, xs + (s + 0.5) * SL / 20, q + hh / 2, OZ + (SZ0 + SZ1) / 2, MAT.cem2); }
        for (const zz of [OZ + SZ0 - 0.1, OZ + SZ1 + 0.1]) scatolaC(SL + 0.2, HP * 2 + 0.2, 0.2, xs + SL / 2, q + HP, zz, muroM);
        { const sf = pulisci(new THREE.PlaneGeometry(Math.hypot(SL, HP), SZ1 - SZ0 + 0.2)); sf.rotateX(Math.PI / 2); sf.rotateZ(Math.atan2(HP, SL)); sf.translate(xs + SL / 2, q + HP + HP / 2, OZ + (SZ0 + SZ1) / 2); add2(uvMondo(sf, 1 / 3), soffM); }
        add2(tubo([new THREE.Vector3(xs, q + 0.95, OZ + SZ1 - 0.08), new THREE.Vector3(xs + SL, q + HP + 0.95, OZ + SZ1 - 0.08)], 0.03, 4, 6), MAT.ferroR);
        lampC.push({ pos: new THREE.Vector3(xs + SL / 2, q + HP * 1.5 + 1.4, OZ + (SZ0 + SZ1) / 2), t: rp() * 4, lv: 1, sfarfalla: true });
        { const lb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lampadaM); lb.position.set(xs + SL / 2, q + HP * 1.5 + 1.5, OZ + (SZ0 + SZ1) / 2); g.add(lb); }
        if (rp() < 0.6) scriviSu(xs + SL * 0.55, q + HP * 0.55 + 1.6, OZ + SZ1 - 0.01, Math.PI, 2.2, k === P.piani - 2 && P.cosmo ? 'SALI' : FRASI[(rp() * FRASI.length) | 0], rp() < 0.5);
      }
      // i mobili: un materasso, un tavolo rovesciato, l'armadio, le casse; dietro si nasconde chi spara
      const mobili = [];
      const mobile = (w, h, d, x, z, m, ry = 0) => { add2(uvMondo(pulisci(sposta(new THREE.BoxGeometry(w, h, d), x, q + h / 2, z, 0, ry, 0)), 1 / 2), m); const cw = Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d, cd = Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d; colliders.push({ x, z, w: cw, d: cd }); mobili.push({ x, z, w: cw, d: cd, h }); };
      if (!sacra) {
        mobile(1.9, 0.22, 0.95, x0 + 2 + rp() * 2, OZ + RD - 1.4, MAT.rug, (rp() - 0.5) * 0.4);   // il materasso
        mobile(0.6, 1.9, 1.4, x0 + RW - 0.6, OZ + RD - 1.4 - rp() * 2, MAT.legno);   // l'armadio
        mobile(1.4, 0.8, 0.9, x0 + 4 + rp() * 3, OZ + 3.6 + rp() * 1.4, MAT.legno, rp() * 0.6);   // il tavolo, rovesciato su un fianco
        if (rp() < 0.7) mobile(0.7, 0.7, 0.7, x0 + 1.2 + rp() * 1.5, OZ + 4 + rp() * 2, MAT.legno);   // una cassa
        // una televisione morta sul pavimento, accesa sulla neve
        { const tx = x0 + 1 + rp() * 2, tz = OZ + RD - 2.8; const cs = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.48, 0.45, 2, 0.04), casseTV[ip % 3]); cs.position.set(tx, q + 0.24, tz); cs.rotation.y = Math.PI / 2 + (rp() - 0.5) * 0.6; g.add(cs); muriC.push(cs); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.37), tvM); sc.position.z = 0.226; cs.add(sc); colliders.push({ x: tx, z: tz, w: 0.6, d: 0.6 }); }
        // dietro il tavolo e dietro l'armadio, accucciati: i banditi
        if (cima && !P.cosmo) covi.push({ ip, k, x0, q, OZ, mobili: mobili.slice() });
        else if (!(k === 0 && P.cosmo)) { const tv = mobili[2]; bandDa.push([tv.x + 1.0, tv.z + (rp() < 0.5 ? -0.9 : 0.9), q, ip, k]); if (rp() < (P.cosmo ? 0.3 : 0.55)) { const ar = mobili[1]; bandDa.push([ar.x - 0.9, ar.z - 1.3, q, ip, k]); } }
        // le scritte: due o tre per stanza, sui muri lunghi
        const n = 2 + (rp() < 0.5 ? 1 : 0); for (let s = 0; s < n; s++) { const fx = x0 + 1.9 + s * 3.1 + (rp() - 0.5) * 0.4; scriviSu(fx, q + 1.4 + rp() * 0.9, OZ + 0.01, 0, 2.3 + rp() * 0.6, FRASI[(rp() * FRASI.length) | 0], rp() < 0.4); }
        // le tacche contate sul muro, e le impronte delle mani
        scriviSu(x0 + 0.02, q + 1.3, OZ + 5.6, Math.PI / 2, 1.2, '|||| |||| ||||', false);
      } else {
        // IN CIMA: la stanza delle candele. Le stelle disegnate col gesso su tutti i muri, e la porta con la luce sotto
        for (let s = 0; s < 22; s++) { const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12 + rp() * 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.6 })); const a = s / 22 * 6.283, rr2 = 1.6 + rp() * 0.5; cd.position.set(x0 + RW / 2 + Math.cos(a) * rr2, q + 0.1, OZ + RD / 2 + Math.sin(a) * rr2); g.add(cd); const fl = new THREE.Sprite(fiammaM); fl.scale.set(0.06, 0.12, 1); fl.position.set(cd.position.x, q + 0.3, cd.position.z); fl.raycast = () => { }; g.add(fl); candele.push(fl); }
        lampC.push({ pos: new THREE.Vector3(x0 + RW / 2, q + 0.8, OZ + RD / 2), t: 0, lv: 1, sfarfalla: false, candele: true });
        const stelle = (() => { const c = tela(1024, 384), f = c.getContext('2d'), rr = rng(8899); f.clearRect(0, 0, 1024, 384); f.strokeStyle = 'rgba(235,230,215,.85)'; f.fillStyle = 'rgba(235,230,215,.9)'; f.lineWidth = 2; const pts = []; for (let i = 0; i < 70; i++) { const x = rr() * 1024, y = rr() * 384, R = 1 + rr() * 3; pts.push([x, y]); f.beginPath(); f.arc(x, y, R, 0, 7); f.fill(); } for (let i = 0; i < 26; i++) { const a = pts[(rr() * pts.length) | 0], b = pts[(rr() * pts.length) | 0]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 220) { f.beginPath(); f.moveTo(a[0], a[1]); f.lineTo(b[0], b[1]); f.stroke(); } } f.font = 'italic 44px Georgia, serif'; f.fillText('il cosmo ha memoria', 300, 340); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }); })();
        [[x0 + RW / 2, OZ + 0.02, 0], [x0 + RW / 2, OZ + RD - 0.02, Math.PI]].forEach(([x, z, ry]) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(RW - 0.6, (RW - 0.6) * 0.375), stelle); p.position.set(x, q + 1.9, z); p.rotation.y = ry; p.raycast = () => { }; g.add(p); });
        scriviSu(x0 + RW / 2 - 2.2, q + 0.9, OZ + 0.02, 0, 2.6, 'BUSSA PIANO', true);
        // la porta: sul muro in fondo (est), legno scuro; dalla fessura sotto esce la luce calda della cameretta
        const porta = new THREE.Group(); porta.position.set(x0 + RW - 0.02, q, OZ + RD / 2 + 1.5); porta.rotation.y = -Math.PI / 2; g.add(porta);
        const anta = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.15, 0.06), new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.6 })); anta.position.y = 1.075; porta.add(anta);
        const telaio = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.3, 0.04), MAT.legno); telaio.position.set(0, 1.15, -0.03); porta.add(telaio);
        const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.9, roughness: 0.3 })); pomo.position.set(0.38, 1.0, 0.06); porta.add(pomo);
        const fessura = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.03), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); fessura.position.set(0, 0.015, 0.035); porta.add(fessura);
        const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.alone, color: 0xffa040, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })); alone.scale.set(2.4, 0.5, 1); alone.position.set(x0 + RW - 0.3, q + 0.05, OZ + RD / 2 + 1.5); alone.raycast = () => { }; g.add(alone);
        const targa = (() => { const c = tela(256, 96), f = c.getContext('2d'); f.fillStyle = '#c8b890'; f.fillRect(0, 0, 256, 96); f.strokeStyle = '#3a2a18'; f.lineWidth = 4; f.strokeRect(6, 6, 244, 84); f.fillStyle = '#2a1a10'; f.font = 'italic 30px Georgia, serif'; f.textAlign = 'center'; f.fillText('memorie', 128, 42); f.fillText('del cosmo', 128, 76); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
        const tg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshStandardMaterial({ map: targa, roughness: 0.5 })); tg.position.set(0, 1.65, 0.035); porta.add(tg);
        cosmoPorta = porta;
        porta.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la porta · memorie del cosmo', view: null, action: () => { say('bussi piano. la porta si apre su una cameretta che conosci…'); ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta'); setTimeout(() => { ctx.entra && ctx.entra('cosmo'); }, 700); } }); });
        colliders.push({ x: x0 + RW - 0.2, z: OZ + RD / 2 + 1.5, w: 0.4, d: 1.2 });
      }
      // il primo piano: la porta per uscire, sul muro ovest
      if (k === 0) {
        const pg = new THREE.Group(); pg.position.set(x0 + 0.02, 0, OZ + RD / 2); pg.rotation.y = Math.PI / 2; g.add(pg);
        const anta = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, 0.08), MAT.ferroR); anta.position.set(0, 1.2, -0.1); pg.add(anta);
        const luce = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.04), new THREE.MeshBasicMaterial({ color: 0xff3a6a, toneMapped: false })); luce.position.set(0, 0.02, -0.04); pg.add(luce);
        const ex = (() => { const c = tela(256, 96), f = c.getContext('2d'); f.fillStyle = '#1a0806'; f.fillRect(0, 0, 256, 96); f.fillStyle = '#ff2a1a'; f.font = 'bold 64px Impact, "Arial Black", sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('EXIT', 128, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
        const cart = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), new THREE.MeshBasicMaterial({ map: ex, toneMapped: false })); cart.position.set(0, 2.62, -0.02); pg.add(cart);
        P.uscitaInt = pg;
      }
    }
  });
  C2.chiudi(g, false).forEach(m => { m.castShadow = false; m.receiveShadow = false; muriC.push(m); ostacoli.push(m); });
  // FUORI: i portoni aperti. Uno per palazzo, sulle facciate dei viali; quello della cameretta e' il piu' alto
  {
    const candidati = fronti.filter(F => !F.rotto && F.w >= 6.5).map(F => { const n0 = Math.sin(F.ry), n1 = Math.cos(F.ry); return { F, px: F.x + n0 * 1.2, pz: F.z + n1 * 1.2 }; }).filter(c => inCitta(c.px, c.pz) && inCitta(c.F.x + Math.sin(c.F.ry) * 3, c.F.z + Math.cos(c.F.ry) * 3) && !colliders.some(cc => Math.abs(cc.x - c.px) < cc.w / 2 + 1.2 && Math.abs(cc.z - c.pz) < cc.d / 2 + 1.2));
    const scelti = [], piuAlto = candidati.slice().sort((a, b) => b.F.h - a.F.h)[0];
    if (piuAlto) scelti.push(piuAlto);
    for (const c of candidati.slice().sort(() => rp() - 0.5)) { if (scelti.length >= PALAZZI.length) break; if (scelti.some(s2 => Math.hypot(s2.F.x - c.F.x, s2.F.z - c.F.z) < 14)) continue; scelti.push(c); }
    // il piu' alto va al palazzo della cameretta (l'ultimo della lista)
    const cosmoI = PALAZZI.findIndex(P => P.cosmo), altriI = PALAZZI.map((_, i) => i).filter(i => i !== cosmoI);
    const coppie = [[cosmoI, scelti[0]], ...altriI.map((i, j) => [i, scelti[j + 1]])];
    coppie.forEach(([i, c]) => {
      const P = PALAZZI[i]; if (!P || !c) return; const F = c.F, n0 = Math.sin(F.ry), n1 = Math.cos(F.ry);
      const gr = new THREE.Group(); gr.position.set(F.x + n0 * 0.06, 0, F.z + n1 * 0.06); gr.rotation.y = F.ry; g.add(gr);
      const buio = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x050403 })); buio.position.set(0, 1.3, 0.01); gr.add(buio);
      const P2 = [];
      P2.push(pulisci(sposta(new THREE.BoxGeometry(0.25, 2.9, 0.3), -0.92, 1.45, 0.05)), pulisci(sposta(new THREE.BoxGeometry(0.25, 2.9, 0.3), 0.92, 1.45, 0.05)), pulisci(sposta(new THREE.BoxGeometry(2.1, 0.3, 0.32), 0, 2.85, 0.05)));
      ferraglia(P2, MAT.cem, gr);
      // il battente: CHIUSO. Si apre (gira sui cardini, verso la strada) solo quando entri, e si richiude dietro di te
      const cardine = new THREE.Group(); cardine.position.set(-0.79, 0, 0.07); gr.add(cardine);
      const anta = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.58, 0.07), MAT.ferroR); anta.position.set(0.79, 1.29, 0); cardine.add(anta);
      const maniglia = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.05), MAT.ferro); maniglia.position.set(1.38, 1.1, 0.06); cardine.add(maniglia);
      const ruota = (a, b, dopo) => { const t0 = performance.now(); const passo = () => { const k = Math.min(1, (performance.now() - t0) / 450), e = k * k * (3 - 2 * k); cardine.rotation.y = a + (b - a) * e; if (k < 1) requestAnimationFrame(passo); else if (dopo) dopo(); }; requestAnimationFrame(passo); };
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), lampadaM); lb.position.set(0, 3.15, 0.3); gr.add(lb);
      if (P.cosmo) { const ins = (() => { const cc = tela(512, 128), f = cc.getContext('2d'); f.clearRect(0, 0, 512, 128); f.font = 'italic 54px Georgia, serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.shadowColor = '#7ae8ff'; f.shadowBlur = 18; f.fillStyle = '#c8f4ff'; f.fillText('memorie del cosmo', 256, 64); const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; return t; })(); const im = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: ins, transparent: true, toneMapped: false, depthWrite: false })); im.position.set(0, 2.32, 0.03); gr.add(im); insegne.push({ p: new THREE.Vector3(F.x + n0 * 1.2, 2.3, F.z + n1 * 1.2), col: new THREE.Color(0x7ae8ff), g: false }); }
      const esterno = { x: F.x + n0 * 1.4, z: F.z + n1 * 1.4, lx: F.x + n0 * 4, lz: F.z + n1 * 4 };
      portoni.push(esterno);
      let aprendo = false;
      const entra = () => { if (aprendo) return; aprendo = true; say(P.cosmo ? 'spingi il portone. dentro, odore di cera e di muffa. qualcuno ha scritto SALI.' : 'spingi il portone. dentro è buio. attento: le case non sono vuote.'); ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta');
        ruota(0, -1.25, () => { ctx.viaggio.go(view(at(PX + 1.4, 1.6, P.oz + RD / 2), at(PX + 5, 1.5, P.oz + RD / 2))); setTimeout(() => { cardine.rotation.y = 0; aprendo = false; }, 900); }); };
      [buio, anta, maniglia].forEach(m => interact.push({ mesh: m, label: P.cosmo ? 'il portone · memorie del cosmo' : 'il portone · entra nel palazzo', view: {}, action: entra }));
      if (P.uscitaInt) P.uscitaInt.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la porta · esci in strada', view: {}, action: () => { say('di nuovo in strada'); ctx.viaggio.go(view(at(esterno.x, 1.6, esterno.z), at(esterno.lx, 1.6, esterno.lz))); } }); });
    });
  }

  /* ---- I BANDITI: gente vera. Giaccone o felpa, jeans, anfibi; chi il passamontagna, chi il cappuccio,
     chi la cuffia e la bandana sul naso. La pistola a due mani. Accucciati dietro i mobili finche' non ti vedono ---- */
  // la stoffa: trama, pieghe, sporco (una tela sola per tutti i vestiti, fuori dalla cottura)
  const stoffa = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const f = c.getContext('2d'), r = rng(4401);
    f.fillStyle = '#d6d6d6'; f.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) { f.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`; f.fillRect(0, y, 128, 1); }
    for (let x = 0; x < 128; x += 2) { f.fillStyle = `rgba(255,255,255,${r() * 0.05})`; f.fillRect(x, 0, 1, 128); }
    for (let i = 0; i < 26; i++) { const x = r() * 128, w = 2 + r() * 6; const gr = f.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(0,0,0,${0.08 + r() * 0.14})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = gr; f.fillRect(x - w, 0, w * 2, 128); }
    for (let i = 0; i < 9; i++) { f.fillStyle = `rgba(40,30,20,${0.08 + r() * 0.12})`; torn(f, r, r() * 128, r() * 128, 6 + r() * 16, 4 + r() * 12, 0.6, 12); f.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
  })();
  const sm = (c, r = 0.8, m = 0, tela) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, map: tela || null, bumpMap: tela || null, bumpScale: tela ? 0.8 : 0 });
  const bandM = {
    giacche: [sm(0x3a2c20, 0.62, 0.04, stoffa), sm(0x3a4434, 0.9, 0, stoffa), sm(0x2a303c, 0.85, 0, stoffa), sm(0x4c4c50, 0.95, 0, stoffa), sm(0x5a3424, 0.66, 0.03, stoffa)],
    panta: [sm(0x34465e, 0.92, 0, stoffa), sm(0x24262a, 0.92, 0, stoffa), sm(0x4a4634, 0.94, 0, stoffa), sm(0x38383a, 0.9, 0, stoffa)],
    pelli: [sm(0x8a6a52, 0.68), sm(0xb08a70, 0.66), sm(0x5c4232, 0.7), sm(0xc29e84, 0.66)],
    passa: sm(0x0d0d0e, 0.95), scarpa: sm(0x141210, 0.6), suola: sm(0x2a2622, 0.9), cintura: sm(0x1a1410, 0.5, 0.1), fibbia: sm(0x8a8a84, 0.3, 0.8),
    cuffie: [sm(0x6a1612, 0.95), sm(0x1a1c20, 0.95), sm(0x3a4a2a, 0.95)], bandana: sm(0x7a1a14, 0.9), occhio: sm(0x0a0806, 0.3), capelli: sm(0x1a1410, 0.7),
    arma: sm(0x18181a, 0.35, 0.7), zip: sm(0x6a6a66, 0.35, 0.8),
    sclera: sm(0xd8d0c2, 0.35), iride: sm(0x1e140c, 0.2), labbra: sm(0x6e3c34, 0.55), buco: sm(0x060404, 0.9),
    guanto: sm(0x141312, 0.55, 0, stoffa), gilet: sm(0x2e3426, 0.85, 0, stoffa), gilet2: sm(0x1c1e1a, 0.85, 0, stoffa),
    sacca: sm(0x8a7a5a, 0.95, 0, stoffa), corda: sm(0x5a4a30, 0.95), laccio: sm(0x8a7e6a, 0.9), ginocchiera: sm(0x151514, 0.5)
  };
  bandM.passa = sm(0x101012, 0.98, 0, stoffa);   // il passamontagna e' di lana: la trama si vede
  /* I BANDITI SONO ROBOT IMPAZZITI. Hanno ancora la forma della gente (ce l'ha data Edward), ma sono lamiera
     rattoppata: piastre, bulloni, ruggine, il nastro adesivo; al posto della faccia uno schermo che glitcha.
     Si bloccano a scatti, la testa fa tic, parlano con una voce rotta; colpiti fanno scintille e perdono olio;
     morti, lo schermo si spegne come un televisore vecchio. Le tele: una volta sola, fuori dalla cottura. */
  const latta = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const f = c.getContext('2d'), r = rng(4402);
    f.fillStyle = '#c4c4c0'; f.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) {   // le piastre rattoppate, coi bulloni agli angoli
      const x = r() * 110, y = r() * 110, w = 18 + r() * 40, h = 14 + r() * 34; f.fillStyle = `rgba(${r() < 0.5 ? 40 : 150},${r() < 0.5 ? 40 : 140},${r() < 0.3 ? 20 : 120},${0.14 + r() * 0.2})`; f.fillRect(x, y, w, h);
      f.strokeStyle = 'rgba(0,0,0,.4)'; f.lineWidth = 1; f.strokeRect(x + 0.5, y + 0.5, w, h); f.fillStyle = 'rgba(20,20,20,.6)'; [[x + 3, y + 3], [x + w - 3, y + 3], [x + 3, y + h - 3], [x + w - 3, y + h - 3]].forEach(([a, b2]) => { f.beginPath(); f.arc(a, b2, 1.4, 0, 7); f.fill(); });
    }
    for (let i = 0; i < 14; i++) { f.fillStyle = `rgba(120,50,20,${0.12 + r() * 0.25})`; torn(f, r, r() * 128, r() * 128, 3 + r() * 10, 2 + r() * 8, 0.6, 10); f.fill(); }   // la ruggine
    for (let i = 0; i < 30; i++) { f.strokeStyle = `rgba(255,255,255,${0.06 + r() * 0.12})`; f.beginPath(); const x = r() * 128, y = r() * 128; f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); f.stroke(); }   // i graffi
    for (let i = 0; i < 3; i++) { f.save(); f.translate(r() * 128, r() * 128); f.rotate(r() * 3); f.fillStyle = 'rgba(200,180,120,.6)'; f.fillRect(-14, -3, 28, 6); f.restore(); }   // il nastro
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
  })();
  const smL = (c, r, m) => { const q = sm(c, r, m, latta); q.bumpScale = 0.5; return q; };
  // (niente mappa d'ambiente in questa scena: il metallo vero verrebbe nero, quindi poco metallico e un po' lucido)
  bandM.giacche = [smL(0x9a9080, 0.5, 0.3), smL(0x6a7a6a, 0.55, 0.28), smL(0x8a5a4a, 0.6, 0.25), smL(0x5a6a7a, 0.5, 0.3), smL(0xaa9a5a, 0.55, 0.25)];
  bandM.panta = [smL(0x4a4c50, 0.5, 0.35), smL(0x5a5450, 0.6, 0.3), smL(0x44484a, 0.5, 0.35), smL(0x6a6460, 0.6, 0.28)];
  bandM.pelli = [sm(0xaaaaa8, 0.4, 0.4), sm(0x7a7a80, 0.45, 0.4), sm(0xb09a7a, 0.45, 0.4), sm(0x6a6a6a, 0.5, 0.35)];
  bandM.guanto = sm(0x2a2a2c, 0.45, 0.4); bandM.gilet = smL(0x3a4030, 0.6, 0.5); bandM.gilet2 = smL(0x222220, 0.5, 0.6); bandM.ginocchiera = sm(0x2a2a2a, 0.4, 0.8);
  bandM.led = new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }); bandM.nastro = sm(0xc8b48a, 0.9);
  // le facce sullo schermo: due occhi diversi, le X, ERR, il ciclope, le spirali, il punto di domanda
  const FACCE = [['#5aff8a', 'occhi'], ['#ff4a3a', 'x'], ['#ffd04a', 'err'], ['#5ae8ff', 'ciclope'], ['#ff5ad0', 'spirale'], ['#5aff8a', 'domanda']];
  const facciaT = FACCE.map(([col, tipo], i) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 96; const f = c.getContext('2d'), r = rng(4500 + i);
    f.fillStyle = '#020806'; f.fillRect(0, 0, 128, 96); f.fillStyle = col; f.strokeStyle = col; f.lineWidth = 7; f.lineCap = 'round'; f.shadowColor = col; f.shadowBlur = 10;
    if (tipo === 'occhi') { f.beginPath(); f.arc(36, 40, 15, 0, 7); f.fill(); f.beginPath(); f.arc(92, 44, 7, 0, 7); f.fill(); f.fillRect(30, 70, 66, 6); }
    else if (tipo === 'x') { [[36, 40], [92, 40]].forEach(([x, y]) => { f.beginPath(); f.moveTo(x - 12, y - 12); f.lineTo(x + 12, y + 12); f.moveTo(x + 12, y - 12); f.lineTo(x - 12, y + 12); f.stroke(); }); f.beginPath(); f.moveTo(26, 74); for (let k = 0; k < 7; k++) f.lineTo(34 + k * 10, k % 2 ? 66 : 78); f.stroke(); }
    else if (tipo === 'err') { f.font = 'bold 40px Consolas,monospace'; f.textAlign = 'center'; f.fillText('ERR', 64, 52); f.font = '15px Consolas,monospace'; f.fillText('0xED·DIO·0', 64, 78); }
    else if (tipo === 'ciclope') { f.beginPath(); f.ellipse(64, 46, 40, 22, 0, 0, 7); f.stroke(); f.beginPath(); f.arc(64, 46, 12, 0, 7); f.fill(); }
    else if (tipo === 'spirale') { [36, 92].forEach(x => { f.lineWidth = 4; f.beginPath(); for (let a = 0; a < 18; a += 0.3) f.lineTo(x + Math.cos(a) * a * 0.9, 44 + Math.sin(a) * a * 0.9); f.stroke(); }); }
    else { f.font = 'bold 60px Georgia,serif'; f.textAlign = 'center'; f.fillText('?', 40, 64); f.fillText('?', 92, 64); }
    f.shadowBlur = 0; for (let y = 0; y < 96; y += 3) { f.fillStyle = 'rgba(0,0,0,.38)'; f.fillRect(0, y, 128, 1); }   // le righe dello schermo
    for (let k = 0; k < 5; k++) { const y = r() * 96; f.drawImage(c, 0, y, 128, 4, (r() - 0.5) * 18, y, 128, 4); }   // il glitch: strisce spostate
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  // la voce rotta: bip quadrati che saltano di nota, a singhiozzo (WebAudio, mezzo secondo: niente timer)
  const voceR = (vol, morte) => {
    try {
      if (vol <= 0.02 || AC.state !== 'running') return;
      const t0 = AC.currentTime, o = AC.createOscillator(), bp = AC.createBiquadFilter(), gn = AC.createGain(), n = 4 + ((Math.random() * 5) | 0), pz = 0.07;
      o.type = 'square'; bp.type = 'bandpass'; bp.Q.value = 5; gn.gain.setValueAtTime(0.0001, t0);
      for (let i = 0; i < n; i++) { const ti = t0 + i * pz; o.frequency.setValueAtTime(morte ? 320 - i * 34 : 150 + Math.random() * 460, ti); bp.frequency.setValueAtTime(700 + Math.random() * 1800, ti); gn.gain.setValueAtTime(Math.random() < 0.2 ? 0.0001 : vol * 0.11, ti); }
      gn.gain.setValueAtTime(0.0001, t0 + n * pz); o.connect(bp).connect(gn).connect(ctx.listener.getInput()); o.start(t0); o.stop(t0 + n * pz + 0.05);
    } catch (e) { }
  };
  const FRASI_R = ['U-UMANO. UMANO. UM—', 'ERRORE 404: PIETÀ NON TROVATA', 'EDWARD TI VEDE. EDWARD TI V', 'riavvio… riavvio… ti odio', 'BZZT. sei un numero sbagliato', 'TORNA NEL SOGNO DEL GIGANTE', 'i-i-io ero un frigorifero', 'NON SPEGNERMI NON SPEGN'];
  let fraseT = 0;
  const parlaR = (b, d) => { voceR(Math.max(0, 1 - d / 24), false); if (d < 14 && fraseT <= 0) { fraseT = 9; say && say('🤖 «' + FRASI_R[(Math.random() * FRASI_R.length) | 0] + '»'); } };
  const lampoBM = new THREE.SpriteMaterial({ map: T.alone, color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const luceB = new THREE.PointLight(0xffb060, 0, 9, 2); g.add(luceB);
  const banditi = [];
  // i pezzi riusati: si fanno una volta sola
  const GB = {
    coscia: (() => { const q = new THREE.CapsuleGeometry(0.074, 0.32, 4, 10); q.translate(0, -0.2, 0); return q; })(),
    stinco: (() => { const q = new THREE.CapsuleGeometry(0.058, 0.34, 4, 10); q.translate(0, -0.21, 0); return q; })(),
    scarpa: new RoundedBoxGeometry(0.12, 0.1, 0.27, 2, 0.035), suola: new THREE.BoxGeometry(0.125, 0.025, 0.28),
    busto: (() => { const q = new THREE.LatheGeometry([[0.0, -0.13], [0.19, -0.13], [0.195, -0.06], [0.185, 0.08], [0.178, 0.22], [0.2, 0.4], [0.215, 0.5], [0.19, 0.58], [0.1, 0.63], [0.0, 0.64]].map(([a, b]) => new THREE.Vector2(a, b)), 20); q.scale(1, 1, 0.62); return q; })(),
    bacino: (() => { const q = new THREE.SphereGeometry(0.17, 16, 10); q.scale(1, 0.55, 0.66); return q; })(),
    cintura: (() => { const q = new THREE.TorusGeometry(0.172, 0.022, 6, 22); q.rotateX(Math.PI / 2); q.scale(1, 1, 0.64); return q; })(),
    collo: new THREE.CylinderGeometry(0.048, 0.056, 0.12, 10), testa: (() => { const q = new THREE.SphereGeometry(0.105, 20, 14); q.scale(0.9, 1.08, 1.0); return q; })(),
    mascella: (() => { const q = new THREE.SphereGeometry(0.075, 14, 10); q.scale(1, 0.8, 1); return q; })(),
    naso: new THREE.ConeGeometry(0.016, 0.04, 6), orecchio: (() => { const q = new THREE.SphereGeometry(0.022, 8, 6); q.scale(0.45, 1, 0.75); return q; })(),
    occhio: new THREE.SphereGeometry(0.012, 8, 6), mano: (() => { const q = new THREE.SphereGeometry(0.042, 10, 8); q.scale(0.9, 0.75, 1.15); return q; })(),
    calotta: new THREE.SphereGeometry(0.112, 20, 12, 0, Math.PI * 2, 0, 1.55), risvolto: new THREE.CylinderGeometry(0.114, 0.114, 0.05, 20, 1, true),
    visiera: (() => { const q = new THREE.CylinderGeometry(0.12, 0.12, 0.012, 16, 1, false, -0.9, 1.8); return q; })(),
    cappuccio: (() => { const q = new THREE.SphereGeometry(0.135, 18, 12, Math.PI * 0.62, Math.PI * 1.76, 0, 2.2); q.scale(1, 1.08, 1.12); return q; })(),
    collo2: new THREE.TorusGeometry(0.075, 0.025, 6, 16), zip: new THREE.BoxGeometry(0.008, 0.5, 0.01), tasca: new THREE.BoxGeometry(0.1, 0.07, 0.012),
    carrello: new THREE.BoxGeometry(0.036, 0.034, 0.2), impugnatura: new THREE.BoxGeometry(0.032, 0.1, 0.045),
    // la faccia: gli occhi veri (bianco e iride), le sopracciglia aggrottate, l'arcata, gli zigomi, il naso, le labbra, il mento
    sclera: new THREE.SphereGeometry(0.0128, 10, 8), iride: new THREE.SphereGeometry(0.0068, 8, 6), sopracciglio: new THREE.BoxGeometry(0.036, 0.0075, 0.012),
    arcata: (() => { const q = new THREE.CapsuleGeometry(0.014, 0.075, 3, 8); q.rotateZ(Math.PI / 2); return q; })(), zigomo: new THREE.SphereGeometry(0.025, 8, 6),
    nasoP: (() => { const q = new THREE.BoxGeometry(0.021, 0.052, 0.028); q.translate(0, 0, -0.004); return q; })(), punta: new THREE.SphereGeometry(0.0145, 8, 6),
    labbro: (() => { const q = new THREE.CapsuleGeometry(0.0062, 0.032, 3, 6); q.rotateZ(Math.PI / 2); return q; })(), mento: (() => { const q = new THREE.SphereGeometry(0.031, 10, 8); q.scale(1.25, 0.85, 1); return q; })(),
    barba: new THREE.SphereGeometry(0.086, 16, 10, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.42), baffi: (() => { const q = new THREE.CapsuleGeometry(0.0075, 0.042, 3, 6); q.rotateZ(Math.PI / 2); return q; })(),
    // le mani chiuse sull'impugnatura: il palmo, le dita strette, il pollice lungo il carrello
    palmo: new RoundedBoxGeometry(0.07, 0.034, 0.08, 2, 0.013), dita: new RoundedBoxGeometry(0.068, 0.032, 0.05, 2, 0.013), pollice: (() => { const q = new THREE.CapsuleGeometry(0.012, 0.036, 3, 6); q.rotateX(Math.PI / 2); return q; })(),
    // i vestiti: il gilet con le tasche, il cappuccio abbassato coi lacci, la sacca sulla schiena, i risvolti, i lacci degli anfibi
    gilet: (() => { const q = new THREE.LatheGeometry([[0.0, -0.06], [0.206, -0.06], [0.208, 0.1], [0.198, 0.26], [0.222, 0.42], [0.0, 0.445]].map(([a, b]) => new THREE.Vector2(a, b)), 20); q.scale(1, 1, 0.69); return q; })(),
    tascaG: new RoundedBoxGeometry(0.07, 0.085, 0.036, 2, 0.009), radio: new RoundedBoxGeometry(0.045, 0.09, 0.03, 2, 0.008), antenna: new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4),
    cappuccioGiu: (() => { const q = new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.5); q.scale(1, 0.55, 0.8); return q; })(), laccetto: new THREE.CylinderGeometry(0.0045, 0.0045, 0.13, 4),
    sacca: (() => { const q = new THREE.SphereGeometry(0.2, 16, 12); q.scale(0.9, 1.2, 0.62); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y + Math.sin(p.getX(i) * 30) * 0.006); if (y > 0.18) { p.setX(i, p.getX(i) * 0.45); p.setZ(i, p.getZ(i) * 0.45); } } q.computeVertexNormals(); return q; })(),
    nodo: new THREE.TorusGeometry(0.035, 0.014, 6, 12), cinghia: new THREE.BoxGeometry(0.045, 0.5, 0.014),
    ginocchiera: new RoundedBoxGeometry(0.1, 0.11, 0.05, 2, 0.02), risvoltoG: new THREE.CylinderGeometry(0.066, 0.071, 0.055, 12, 1, true), lacci: new THREE.BoxGeometry(0.07, 0.006, 0.007)
  };
  // un osso tra due punti (per le braccia che tengono la pistola)
  const ossoB = (par, a, b2, r0, r1, mat, bb) => { const v = new THREE.Vector3().subVectors(b2, a), L = v.length(); const m = new THREE.Mesh(new THREE.CapsuleGeometry((r0 + r1) / 2, Math.max(0.01, L - (r0 + r1) / 2), 4, 8), mat); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); m.position.copy(a).addScaledVector(v, 0.5); m.castShadow = hi; m.userData.bandito = bb; par.add(m); bb.parti.push(m); return m; };
  let nB = 0;
  Object.assign(GB, { giunto: new THREE.SphereGeometry(0.068, 10, 8), giuntoP: new THREE.SphereGeometry(0.056, 8, 6), pistone: new THREE.CylinderGeometry(0.016, 0.016, 0.3, 6), sportello: new RoundedBoxGeometry(0.2, 0.2, 0.04, 1, 0.012), nucleo: new THREE.CircleGeometry(0.045, 16), zaino: new RoundedBoxGeometry(0.27, 0.3, 0.12, 2, 0.02), cavoN: new THREE.CylinderGeometry(0.012, 0.012, 0.26, 5), scarico: (() => { const q = new THREE.CylinderGeometry(0.035, 0.045, 0.34, 8); q.translate(0, 0.17, 0); return q; })() });
  const nucleoM = [0x5affa0, 0xff5a3a, 0x5ac8ff].map(c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false })), nucleoSpentoM = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
  Object.assign(GB, { cranio: new RoundedBoxGeometry(0.22, 0.19, 0.2, 2, 0.03), schermo: new THREE.PlaneGeometry(0.17, 0.13), cornice: new RoundedBoxGeometry(0.19, 0.15, 0.012, 1, 0.005), colloR: new THREE.CylinderGeometry(0.035, 0.045, 0.14, 8), cassaR: new THREE.CylinderGeometry(0.038, 0.038, 0.03, 10), antennaR: (() => { const q = new THREE.CylinderGeometry(0.004, 0.004, 0.18, 4); q.translate(0, 0.09, 0); return q; })(), puntaR: new THREE.SphereGeometry(0.015, 6, 4), nastroR: new THREE.BoxGeometry(0.1, 0.025, 0.004) });
  GB.spalla = new THREE.SphereGeometry(0.07, 12, 8); const ZERO_B = new THREE.Vector3();
  const nuovoBandito = (x, z, q, opzB = {}) => {
    const k = nB++, b = { vita: 3.6, stato: 'nascosto', t: Math.random() * 2, sparoT: 1 + Math.random(), visto: 0, morto: false, cade: 0, x, z, q, ry: 0, alza: 0, vedeT: 0, vede: false, passo: 0, parti: [] };
    const giacca = bandM.giacche[k % bandM.giacche.length], panta = bandM.panta[(k * 3 + 1) % bandM.panta.length], pelle = bandM.pelli[(k * 7 + 2) % bandM.pelli.length];
    const testaTipo = ['passamontagna', 'cuffia', 'cappuccio', 'berretto', 'passamontagna', 'nudo'][k % 6], bandana = testaTipo === 'cuffia' || testaTipo === 'nudo' && k % 2 === 0;
    const conGilet = k % 3 === 0, felpa = !conGilet && testaTipo !== 'cappuccio' && k % 2 === 1, barbuto = k % 4 === 1 && testaTipo !== 'passamontagna', guantato = k % 2 === 0;
    b.fase = k * 1.7; b.sacca = !!opzB.sacca;
    const gr = new THREE.Group(); gr.position.set(x, q, z); g.add(gr); b.g = gr;
    const corpo = new THREE.Group(); gr.add(corpo); b.corpo = corpo;
    const parte = (par, geo, m, x2, y2, z2, testa) => { const me = new THREE.Mesh(geo, m); me.position.set(x2, y2, z2); me.castShadow = hi; me.userData.bandito = b; me.userData.testa = !!testa; par.add(me); b.parti.push(me); return me; };
    // le gambe: l'anca, il ginocchio, l'anfibio
    const bacino = new THREE.Group(); bacino.position.y = 0.9; corpo.add(bacino); b.bacino = bacino;
    parte(bacino, GB.bacino, panta, 0, 0.0, 0);
    b.gambe = [-1, 1].map(s => {
      const anca = new THREE.Group(); anca.position.set(s * 0.095, 0, 0); bacino.add(anca);
      parte(anca, GB.coscia, panta, 0, 0, 0);
      const gin = new THREE.Group(); gin.position.y = -0.43; anca.add(gin);
      parte(gin, GB.stinco, panta, 0, 0, 0);
      const pie = new THREE.Group(); pie.position.y = -0.42; gin.add(pie);
      parte(pie, GB.scarpa, bandM.scarpa, 0, -0.01, 0.045); parte(pie, GB.suola, bandM.suola, 0, -0.06, 0.045);
      parte(pie, GB.risvoltoG, bandM.arma, 0, 0.065, 0);   // la caviglia: un anello di ferro
      parte(gin, GB.giunto, bandM.arma, 0, 0, 0);   // il ginocchio a sfera
      if (hi) parte(anca, GB.pistone, bandM.zip, 0, -0.2, 0.075).rotation.x = 0.05;   // il pistone lungo la coscia
      if (conGilet) parte(gin, GB.ginocchiera, bandM.ginocchiera, 0, 0.0, 0.055);
      return { anca, gin, pie };
    });
    // il busto: giaccone, cintura, zip, tasche, il colletto
    const busto = new THREE.Group(); busto.position.y = 0.04; bacino.add(busto); b.busto = busto;
    parte(busto, GB.busto, giacca, 0, 0, 0);
    parte(busto, GB.cintura, giacca, 0, -0.12, 0).scale.set(1.12, 1.3, 1.12);   // l'orlo del giaccone
    parte(busto, GB.sportello, pelle, 0, 0.33, 0.128);   // lo sportello sul petto, avvitato male
    b.nucleo = parte(busto, GB.nucleo, nucleoM[k % 3], 0.03, 0.34, 0.149);   // il nucleo acceso: si spegne quando muore
    if (!opzB.sacca) parte(busto, GB.zaino, bandM.arma, 0, 0.34, -0.16);   // la batteria sulla schiena
    parte(busto, GB.collo2, testaTipo === 'cappuccio' ? giacca : giacca, 0, 0.62, 0).rotation.x = Math.PI / 2;
    // il gilet tattico con le tasche e la radio; oppure la felpa col cappuccio abbassato e i lacci
    if (conGilet) {
      const gm = k % 2 ? bandM.gilet : bandM.gilet2;
      parte(busto, GB.gilet, gm, 0, 0.03, 0);
      [-0.085, 0, 0.085].forEach(x2 => parte(busto, GB.tascaG, gm, x2, 0.15, 0.142));
      parte(busto, GB.radio, bandM.arma, -0.12, 0.4, 0.1).rotation.z = 0.2; parte(busto, GB.antenna, bandM.arma, -0.13, 0.48, 0.1);
    } else if (felpa) {
      parte(busto, GB.cappuccioGiu, giacca, 0, 0.6, -0.075).rotation.x = -0.35;
      [-1, 1].forEach(s => parte(busto, GB.laccetto, bandM.laccio, s * 0.035, 0.53, 0.125).rotation.z = s * 0.08);
    }
    // la sacca di margherite sulla schiena: chiusa con la corda, due cinghie sulle spalle, un fiore che spunta
    if (b.sacca) {
      const n0 = b.parti.length;
      parte(busto, GB.sacca, bandM.sacca, 0, 0.3, -0.22);
      parte(busto, GB.nodo, bandM.corda, 0, 0.53, -0.22).rotation.x = Math.PI / 2;
      [-1, 1].forEach(s => { const c = parte(busto, GB.cinghia, bandM.corda, s * 0.1, 0.33, 0.0); c.scale.z = 0.8; c.position.z = -0.02; c.rotation.x = 0.06; const c2 = parte(busto, GB.cinghia, bandM.corda, s * 0.1, 0.33, 0.125); c2.scale.y = 0.75; });
      const fiore = new THREE.Mesh(GB.fiore || (GB.fiore = new THREE.PlaneGeometry(0.2, 0.2)), MAT.fiore);
      fiore.position.set(0.02, 0.62, -0.22); fiore.rotation.set(-0.3, 0.4, 0.2); fiore.userData.bandito = b; busto.add(fiore); b.parti.push(fiore);
      b.saccaParti = b.parti.slice(n0);
    }
    // la testa
    const capo = new THREE.Group(); capo.position.y = 0.66; busto.add(capo); b.capo = capo;
    // la testa del robot: la scatola, lo schermo con la faccia (il suo materiale: si spegne quando muore), gli altoparlanti, l'antenna
    parte(capo, GB.colloR, bandM.arma, 0, 0.05, 0, true);
    if (hi) [-1, 1].forEach(s => { parte(capo, GB.cavoN, bandM.arma, s * 0.05, 0.02, -0.08, true).rotation.x = -0.6; });   // i cavi scoperti, dalla nuca alla batteria
    parte(capo, GB.cranio, giacca, 0, 0.19, 0, true);
    parte(capo, GB.cornice, bandM.arma, 0, 0.19, 0.1, true);
    b.faccia = k % facciaT.length; b.schermo = new THREE.MeshBasicMaterial({ map: facciaT[b.faccia], toneMapped: false });
    b.sch = parte(capo, GB.schermo, b.schermo, 0, 0.19, 0.1075, true);
    [-1, 1].forEach(s => { parte(capo, GB.cassaR, pelle, s * 0.118, 0.19, 0, true).rotation.z = Math.PI / 2; });
    if (k % 2 === 0) { const an = parte(capo, GB.antennaR, bandM.arma, 0.06, 0.28, -0.04, true); an.rotation.z = -0.35; parte(capo, GB.puntaR, bandM.led, 0.06 + Math.sin(0.35) * 0.18, 0.28 + Math.cos(0.35) * 0.18, -0.04, true); }
    if (k % 3 === 1) parte(capo, GB.nastroR, bandM.nastro, -0.04, 0.255, 0.1, true).rotation.z = 0.5;   // lo schermo crepato, tenuto col nastro
    if (testaTipo === 'cappuccio') parte(capo, GB.cappuccio, giacca, 0, 0.18, -0.03, true).scale.set(1.12, 1.05, 1.1);   // il robot col cappuccio
    else if (testaTipo === 'cuffia') parte(capo, GB.calotta, bandM.cuffie[k % 3], 0, 0.25, -0.004, true).scale.set(1.1, 0.75, 1.0);
    else if (testaTipo === 'berretto') { parte(capo, GB.calotta, bandM.cuffie[(k + 1) % 3], 0, 0.255, -0.004, true).scale.set(1.08, 0.6, 1); parte(capo, GB.visiera, bandM.cuffie[(k + 1) % 3], 0, 0.27, 0.06, true).rotation.x = 0.12; }
    b.tic = Math.random() * 2; b.blocco = 0; b.ticY = 0; b.ticZ = 0; b.spento = 0;
    // le braccia tese avanti, la pistola a due mani
    const spalle = [-1, 1].map(s => new THREE.Vector3(s * 0.2, 0.55, 0)), gomiti = [-1, 1].map(s => new THREE.Vector3(s * 0.2, 0.4, 0.24)), mani = [-1, 1].map(s => new THREE.Vector3(s * 0.035, 0.5, 0.46));
    // ogni braccio e' un pezzo a se' (spalla, gomito): un colpo forte lo stacca, come alle margherite
    b.braccia = [0, 1].map(i => {
      const spalla = new THREE.Group(); spalla.position.copy(spalle[i]); busto.add(spalla);
      const gom = gomiti[i].clone().sub(spalle[i]), man = mani[i].clone().sub(gomiti[i]);
      parte(spalla, GB.spalla, giacca, 0, 0, 0); ossoB(spalla, ZERO_B, gom, 0.066, 0.058, giacca, b);
      const gomito = new THREE.Group(); gomito.position.copy(gom); spalla.add(gomito);
      parte(gomito, GB.giuntoP, bandM.arma, 0, 0, 0);
      ossoB(gomito, ZERO_B, man, 0.054, 0.042, giacca, b);
      // la mano stretta sull'impugnatura: il palmo di taglio, le dita avvolte davanti, il pollice lungo il carrello
      const mm = guantato ? bandM.guanto : pelle, s = i ? 1 : -1;
      parte(gomito, GB.palmo, mm, man.x + s * 0.006, man.y, man.z + 0.005).rotation.set(0.25, 0, Math.PI / 2);
      const di = parte(gomito, GB.dita, mm, man.x - s * 0.012, man.y - 0.008, man.z + 0.04); di.rotation.set(0.25, s * 0.35, Math.PI / 2);
      parte(gomito, GB.pollice, mm, man.x - s * 0.006, man.y + 0.027, man.z + 0.03).rotation.y = -s * 0.25;
      return { spalla, gomito, s0: spalla.rotation.clone() };
    });
    // la pistola e' nella mano destra: se il braccio vola via, vola via anche lei
    const gd = b.braccia[1].gomito, og = gomiti[1];
    parte(gd, GB.carrello, bandM.arma, -og.x, 0.55 - og.y, 0.53 - og.z); parte(gd, GB.impugnatura, bandM.arma, -og.x, 0.5 - og.y, 0.47 - og.z).rotation.x = -0.25;
    b.canna = new THREE.Object3D(); b.canna.position.set(-og.x, 0.55 - og.y, 0.65 - og.z); gd.add(b.canna);
    // dove l'hai preso: la testa, il busto, il bacino, un braccio, una coscia, uno stinco
    const segnaB = (o, tipo, i) => o.traverse(m => { if (m.isMesh && m.userData.bandito && !m.userData.parte) { m.userData.parte = tipo; m.userData.lato = i; } });
    segnaB(capo, 'testa', 0); b.braccia.forEach((br, i) => segnaB(br.spalla, 'braccio', i)); b.gambe.forEach((L, i) => { segnaB(L.gin, 'stinco', i); segnaB(L.anca, 'coscia', i); }); segnaB(busto, 'busto', 0); segnaB(bacino, 'bacino', 0);
    b.hp = { testa: 2.2, braccio: [2.6, 2.6], coscia: [3.2, 3.2], stinco: [2.6, 2.6] }; b.via = { braccio: [0, 0], gamba: [0, 0] }; b.sdraio = 0; b.stord = 0;
    b.lampo = new THREE.Sprite(lampoBM); b.lampo.scale.setScalar(0.5); b.lampo.visible = false; b.lampo.raycast = () => { }; b.canna.add(b.lampo);
    b.lampoT = 0;
    const tr = new THREE.BufferGeometry(); tr.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); b.traccia = new THREE.Line(tr, new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0, toneMapped: false })); b.traccia.frustumCulled = false; b.traccia.raycast = () => { }; g.add(b.traccia);
    posaB(b, 0, 0);
    banditi.push(b); return b;
  };
  // la posa: c (0 = accucciato, 1 = in piedi), il passo che oscilla quando cammina
  function posaB(b, c, passo) {
    const acc = 1 - c, sw = Math.sin(passo) * 0.45 * c;
    b.gambe.forEach((L, i) => { const s = i ? 1 : -1; L.anca.rotation.x = -1.35 * acc + s * sw; L.gin.rotation.x = 2.3 * acc + Math.max(0, -s * sw) * 0.9; L.pie.rotation.x = -0.95 * acc; L.anca.rotation.z = s * 0.12 * acc; });
    b.bacino.position.y = 0.9 - 0.47 * acc + Math.abs(Math.cos(passo)) * 0.02 * c;
    b.busto.rotation.x = 0.32 * acc; b.capo.rotation.x = -0.3 * acc;
  }
  bandDa.forEach(([x, z, q]) => nuovoBandito(x, z, q));
  // la Edward: i banditi di guardia, dietro i container e agli incroci
  [[-185, -5], [-172, 3.5], [-162, -7], [-150, -30], [-125, 30], [-140, 1], [-150, 14], [-125, -14]].forEach(([x, z]) => { nuovoBandito(x, z, YE).fuori = true; });
  // il covo dei robot nella Edward (l'ala nord): fanno la guardia ai server, accucciati dietro le scrivanie; due negli uffici
  [[-223.5, 33.5], [-219.5, 36.5], [-224.5, 36.8], [-233, 24], [-224, 22.5]].forEach(([x, z]) => { const b = nuovoBandito(x, z, YE); b.fuori = true; b.guardia = true; });
  const occhiB = new THREE.Vector3(), versoB = new THREE.Vector3(), rayB = new THREE.Raycaster(), camL = new THREE.Vector3();
  // si vedono? dalla testa del bandito alla tua, senza muri in mezzo
  const vedeB = (b, cam) => { occhiB.set(b.x, b.q + 1.55, b.z); versoB.copy(cam).sub(occhiB); const d = versoB.length(); if (d > 22) return false; versoB.divideScalar(d); rayB.set(g.localToWorld(occhiB.clone()), versoB); rayB.near = 0.3; rayB.far = d - 0.4; return !rayB.intersectObjects(muriC, false).length; };
  const allertaB = cam => { banditi.forEach(b => { if (!b.morto && b.stato === 'nascosto' && Math.hypot(b.x - cam.x, b.z - cam.z) < 16 && Math.abs(b.q - (terra(cam.x, cam.z))) < 2) { b.stato = 'alza'; b.t = 0.25 + Math.random() * 0.4; } }); const c = covoDi(cam); if (c) svegliaCovo(c, 'uno sparo'); };

  /* ======================= L'ASSEDIO: la sirena, le ondate dei robot impazziti =======================
     Ogni cinque minuti passati all'aperto suona la sirena: dalle recinzioni (la zona rossa) e dai bordi della
     citta' arrivano i robot, di corsa, e qualche margherita. In alto il contatore: l'ondata, quanti ne restano,
     il record. Respinta l'ondata: teste di margherita. Ogni quinta ondata scende il CAPOCANTIERE (due volte
     piu' grande, a meta' vita si infuria). Tutto col dt: il menu ferma anche la sirena (il suono e' sospeso). */
  const SALVA_ASS = 'kaoss/fuori-ondate';
  const capoM = (() => { const q = sm(0xd0a020, 0.5, 0.3, latta); q.bumpScale = 0.5; return q; })(), faroM = new THREE.MeshBasicMaterial({ color: 0xff8a1a, toneMapped: false }), tS = new THREE.Vector3();
  const telefonoB = !hi, discoAttivo = () => disco;
  const ass = { n: 0, attiva: false, T: 100, vivi: [], morti: [], record: 0, capo: null };
  let GI = null;   // i giganti e i rampicanti (giganti.js): arrivano anche con le ondate
  try { ass.record = (JSON.parse(localStorage.getItem(SALVA_ASS) || '{}').record) || 0; } catch (e) { }
  const assEl = document.createElement('div');
  assEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 92px);transform:translateX(-50%);z-index:14;display:none;font:700 13px Inconsolata,Consolas,monospace;color:#ffd0c0;text-align:center;letter-spacing:.14em;text-shadow:0 1px 4px #000;pointer-events:none;white-space:nowrap';
  if (telefonoB) assEl.style.cssText += ';left:auto;right:max(12px,env(safe-area-inset-right));transform:none;top:calc(env(safe-area-inset-top) + 206px);font-size:11px;letter-spacing:.08em;text-align:right';   // sul telefono: sotto la mappa, a destra
  document.body.appendChild(assEl);
  let allarme = 0;   // il rumore che fai fuori (spari, esplosioni): a 100 suona la sirena subito
  const disegnaAss = () => { const al = !ass.attiva && allarme > 15; assEl.innerHTML = ass.attiva ? `🚨 ONDATA ${ass.n} · 🤖 ${ass.vivi.filter(b => !b.morto).length}${ass.capo && !ass.capo.morto ? ' · <span style="color:#ff5a3a">CAPOCANTIERE ' + Math.max(0, Math.ceil(ass.capo.vita / ass.capo.vita0 * 100)) + '%</span>' : ''}<div style="font-size:10px;opacity:.7;margin-top:2px">record ${ass.record}</div>` : al ? `<span style="color:${allarme > 75 ? '#ff5a3a' : '#ffd070'}">⚠ ALLARME ${allarme | 0}%</span><div style="font-size:10px;opacity:.7;margin-top:2px">a 100 suona la sirena</div>` : ''; assEl.style.display = ass.attiva || al ? 'block' : 'none'; };
  const sirena = () => { try { if (AC.state !== 'running') return; const t0 = AC.currentTime, o = AC.createOscillator(), lp = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 1600; for (let i = 0; i < 4; i++) { o.frequency.setValueAtTime(380, t0 + i * 1.1); o.frequency.linearRampToValueAtTime(820, t0 + i * 1.1 + 0.55); o.frequency.linearRampToValueAtTime(380, t0 + i * 1.1 + 1.1); } gn.gain.setValueAtTime(0.0001, t0); gn.gain.linearRampToValueAtTime(0.08, t0 + 0.3); gn.gain.setValueAtTime(0.08, t0 + 4.1); gn.gain.linearRampToValueAtTime(0.0001, t0 + 4.4); o.connect(lp).connect(gn).connect(ctx.listener.getInput()); o.start(t0); o.stop(t0 + 4.5); } catch (e) { } };
  // da dove arrivano: lungo le recinzioni (bordi), poi un anello intorno a te; mai troppo vicino, mai dentro le case
  const postoAss = (cam, qCam) => {
    const va = (x, z) => libero(x, z) && !inCasa(x, z) && Math.abs(terra(x, z) - qCam) < 1.2 && Math.hypot(x - cam.x, z - cam.z) > 16;
    const vicini = bordi.filter(b2 => { const mx = (b2.x0 + b2.x1) / 2, mz = (b2.z0 + b2.z1) / 2; const dd = Math.hypot(mx - cam.x, mz - cam.z); return dd > 14 && dd < 75; });
    for (let k = 0; k < 30 && vicini.length; k++) { const b2 = vicini[(Math.random() * vicini.length) | 0], u = Math.random(), x = b2.x0 + (b2.x1 - b2.x0) * u + (Math.random() - 0.5) * 5, z = b2.z0 + (b2.z1 - b2.z0) * u + (Math.random() - 0.5) * 5; if (va(x, z)) return { x, z }; }
    for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, dd = 22 + Math.random() * 22, x = cam.x + Math.cos(a) * dd, z = cam.z + Math.sin(a) * dd; if (va(x, z)) return { x, z }; }
    return null;
  };
  const togliRobot = b => { if (b.g.parent) b.g.parent.remove(b.g); if (b.traccia.parent) b.traccia.parent.remove(b.traccia); b.parti.forEach(m => { m.userData.via = true; }); const i = banditi.indexOf(b); if (i >= 0) banditi.splice(i, 1); };
  function iniziaOndata(cam, qCam) {
    ass.morti.forEach(togliRobot); ass.morti = [];   // i rottami dell'ondata prima
    ass.n++; ass.attiva = true; ass.vivi = []; ass.capo = null;
    const quanti = Math.min(telefonoB ? 8 : 12, 3 + ass.n * 2), capo = ass.n % 5 === 0;
    for (let i = 0; i < quanti; i++) {
      const p = postoAss(cam, qCam); if (!p) continue;
      const b = nuovoBandito(p.x, p.z, terra(p.x, p.z)); b.fuori = true; b.ondata = true; b.stato = 'spara'; b.sparoT = -3.5 - Math.random() * 2; b.alza = 1;
      if (ass.n >= 3 && Math.random() < 0.25) { b.vita *= 2.2; b.g.scale.setScalar(1.15); b.hp.testa *= 1.8; }   // corazzato
      ass.vivi.push(b);
    }
    for (let i = 0; i < Math.min(6, ass.n); i++) { const p = postoAss(cam, qCam); if (p) O.nuova(semi++, p, 'insegue'); }   // e qualche margherita, di corsa
    if (capo) {
      const p = postoAss(cam, qCam);
      if (p) {
        const b = nuovoBandito(p.x, p.z, terra(p.x, p.z)); b.fuori = true; b.ondata = true; b.stato = 'spara'; b.sparoT = -3.5; b.alza = 1;
        b.g.scale.setScalar(2); b.vita = b.vita0 = 38 + ass.n * 2; b.hp.testa = 14; b.hp.braccio = [9, 9]; b.hp.coscia = [12, 12]; b.hp.stinco = [10, 10]; b.danno = 1.6; b.cad = 0.8; b.capoC = true;
        b.faccia = 2; b.schermo.map = facciaT[2]; b.entra = 26; b.g.position.y = b.q + 26;   // scende dal cielo
        b.corpo.traverse(m => { if (m.isMesh && bandM.giacche.includes(m.material)) m.material = capoM; });
        b.scarichi = [-1, 1].map(s => { const c = new THREE.Mesh(GB.scarico, bandM.arma); c.position.set(s * 0.12, 0.6, -0.2); c.rotation.x = -0.2; c.userData.bandito = b; c.userData.parte = 'busto'; b.busto.add(c); b.parti.push(c); return c; });
        b.faro = new THREE.Mesh(GB.puntaR, faroM); b.faro.scale.setScalar(2.4); b.faro.position.set(0, 0.31, -0.02); b.faro.userData.bandito = b; b.faro.userData.parte = 'testa'; b.capo.add(b.faro); b.parti.push(b.faro);
        ass.capo = b; ass.vivi.push(b);
      }
    }
    if (GI) GI.ondata(ass.n, cam);
    sirena(); A.suono('urlo', 0.5);
    say(capo ? `🚨 la sirena! ONDATA ${ass.n}: arriva il CAPOCANTIERE di Edward, coi suoi robot` : `🚨 la sirena! ONDATA ${ass.n}: i robot impazziti scavalcano le recinzioni. difenditi (torrette, sacchi)`);
    disegnaAss();
  }
  /* LO SPEGNIMENTO ALLE SPALLE: arrivi dietro un robot che non ti vede (o che dorme) e F gli apre lo sportello
     della schiena: si spegne in silenzio, senza allarme. Sul telefono compare il tasto SPEGNI solo quando si puo'. */
  let candSp = null, spDetto = false;
  const camSp = new THREE.Vector3();
  const candidatoSpegni = cam => {
    let best = null, bd = 1.8; const qc = terra(cam.x, cam.z);
    for (const b of banditi) {
      if (b.morto || b.preso || b.volo || b.capoC || b.entra > 0) continue;
      const dx = cam.x - b.x, dz = cam.z - b.z, d = Math.hypot(dx, dz); if (d > bd || Math.abs(qc - b.q) > 1) continue;
      if (b.stato !== 'dorme') { if ((dx * Math.sin(b.ry) + dz * Math.cos(b.ry)) / (d || 1) > -0.25) continue; if (b.vede && b.stato !== 'nascosto') continue; }
      best = b; bd = d;
    }
    return best;
  };
  function spegni(b) {
    const dir = new THREE.Vector3(Math.sin(b.ry), 0, Math.cos(b.ry));
    b.capo.getWorldPosition(tB); g.worldToLocal(tB); tB.y += 0.1; E.emetti(tB, suB, 26, 2.2, SCINTR, 1.2); tB.y -= 0.5; E.emetti(tB, dir.clone().negate(), 14, 1.6, SCINTR, 0.8);
    A.suono('caricatore', 0.5); A.suono('vuoto', 0.4); voceR(0.25, true);
    const co = b.covo, prima = co ? co.rumore : 0; uccidiB(b, dir); if (co && !co.sveglio) co.rumore = Math.min(95, prima + 15);   // spento piano: fa meno rumore di un corpo che cade
    allarme = Math.max(0, allarme - 10); candSp = null; spegniEl.style.display = 'none';
    say(Math.random() < 0.5 ? 'sportello aperto, filo staccato: spento' : 'si è spento in silenzio. lo schermo è diventato un punto');
  }
  const spegniEl = document.createElement('div');
  spegniEl.style.cssText = 'position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(250px,calc(env(safe-area-inset-bottom) + 250px));z-index:14;display:none;padding:12px 16px;border-radius:10px;font:700 13px Inconsolata,Consolas,monospace;color:#d0ffe0;background:rgba(10,30,18,.78);border:1px solid rgba(120,255,160,.5);letter-spacing:.1em;touch-action:none;user-select:none';
  spegniEl.textContent = 'SPEGNI'; document.body.appendChild(spegniEl);
  spegniEl.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (candSp && !candSp.morto) spegni(candSp); });
  function aggiornaSpegni(dt, cam) {
    ass.cT = (ass.cT || 0) - dt; if (ass.cT > 0) return; ass.cT = 0.15;
    candSp = candidatoSpegni(cam); spegniEl.style.display = candSp && telefonoB ? 'block' : 'none';
    if (candSp && !spDetto) { spDetto = true; say(telefonoB ? 'sei alle sue spalle e non ti vede: SPEGNI lo spegne in silenzio' : 'sei alle sue spalle e non ti vede: F lo spegne in silenzio'); }
  }
  /* GLI EVENTI, all'aperto e fuori dall'assedio, ogni tre-quattro minuti: una crepa nel cielo da cui piovono teste di
     margherita (una ventina, sparse), o uno sciame di margherite che ti ha sentito. Col dt. */
  const evento = { T: 45, pioggia: null };   // le margherite vengono spesso: la prima dopo 45 s, poi ogni 70-110 s
  const versoDi = (cam, x, z) => { const a = Math.atan2(x - cam.x, -(z - cam.z)), k = Math.round(a / (Math.PI / 4)); return ['a nord', 'a nord-est', 'a est', 'a sud-est', 'a sud', 'a sud-ovest', 'a ovest', 'a nord-ovest'][(k + 8) % 8]; };
  function aggiornaEventi(dt, cam, fuoriOK) {
    const P = evento.pioggia;
    if (P) {
      P.t -= dt; P.k -= dt;
      if (P.k <= 0 && P.t > 0) { P.k = 0.35; const x = P.x + (Math.random() - 0.5) * 5, z = P.z + (Math.random() - 0.5) * 5; if (libero(x, z) && MV) MV.lasciaTesta(x, z, 1); tB.set(x, terra(x, z) + 9, z); E.emetti(tB, suB.clone().negate(), 6, 2, COLORI.PETALO, 0.6); }
      if (P.t <= 0) evento.pioggia = null;
      return;
    }
    if (!fuoriOK || ass.attiva || A.morto) return;
    evento.T -= dt; if (evento.T > 0) return; evento.T = 70 + Math.random() * 40;
    const p = postoAss(cam, terra(cam.x, cam.z)); if (!p) return;
    if (Math.random() < 0.4) { evento.pioggia = { x: p.x, z: p.z, t: 7, k: 0 }; A.suono('urlo', 0.3); say(`nel cielo si è aperta una crepa ${versoDi(cam, p.x, p.z)}: piovono teste di margherita. corri`); }
    else { for (let i = 0, nS = hi ? 9 : 6; i < nS; i++) { const q = postoAss(cam, terra(cam.x, cam.z)); if (q) O.nuova(semi++, q, 'insegue'); } say(`uno sciame di margherite ti ha sentito: arrivano ${versoDi(cam, p.x, p.z)}`); }
  }
  function aggiornaAssedio(t, dt, cam, fuoriOK) {
    aggiornaSpegni(dt, cam);
    aggiornaEventi(dt, cam, fuoriOK);
    if (!ass.attiva) {
      allarme = Math.max(0, allarme - dt * 1.6); ass.dT = (ass.dT || 0) - dt; if (ass.dT <= 0) { ass.dT = 0.4; disegnaAss(); }
      if (allarme >= 98 && fuoriOK) { allarme = 0; ass.T = 0; say('hai fatto troppo rumore: la sirena!'); }
      if (fuoriOK && !A.morto && !discoAttivo()) { ass.T -= dt; if (ass.T <= 0) { ass.T = 140; iniziaOndata(cam, terra(cam.x, cam.z)); } }
      return;
    }
    // il capocantiere: scende dal cielo, atterra (la terra trema), a meta' vita si infuria
    const C = ass.capo;
    if (C && !C.morto) {
      if (C.entra > 0) {
        C.entra = Math.max(0, C.entra - dt * 22); C.g.position.y = C.q + C.entra; C.blocco = 0.2;
        if (C.entra === 0) { A.suono('esplosione', 0.7); tB.set(C.x, C.q + 0.2, C.z); E.emetti(tB, suB, 90, 4, COLORI.POLVERE, 2.2); E.emetti(tB, suB, 40, 5, SCINTR, 1.6); const dd = Math.hypot(cam.x - C.x, cam.z - C.z); ctx.corpo && ctx.corpo.scuoti(Math.max(0.2, 1.1 - dd / 30)); parlaR(C, dd); }
      }
      if (C.scarichi && Math.random() < dt * (C.rabbia ? 14 : 6)) { const s2 = C.scarichi[Math.random() < 0.5 ? 0 : 1]; s2.getWorldPosition(tS); g.worldToLocal(tS); tS.y += 0.6; E.emetti(tS, suB, 2, 1.2, C.rabbia ? SCINTR : COLORI.FUMO, 0.5); }
      if (C.faro) C.faro.material.color.setHex(Math.sin(t * (C.rabbia ? 18 : 8)) > 0 ? (C.rabbia ? 0xff2a1a : 0xff8a1a) : 0x2a1000);
      if (!C.rabbia && C.vita < C.vita0 / 2) { C.rabbia = true; C.cad = 0.3; C.danno = 1.9; voceR(1, false); tB.set(C.x, C.q + 3, C.z); E.emetti(tB, suB, 70, 4, SCINTR, 2); say('🤖 il CAPOCANTIERE si infuria: lo schermo diventa rosso, spara il triplo'); }
    }
    // chi muore resta per terra (fino alla prossima ondata); finiti tutti, l'ondata e' respinta
    for (let i = ass.vivi.length - 1; i >= 0; i--) { const b = ass.vivi[i]; if (b.morto) { ass.morti.push(b); ass.vivi.splice(i, 1); } }
    if (A.morto) {   // ti hanno preso: l'assedio finisce, si ricomincia dalla prima
      ass.vivi.forEach(togliRobot); ass.vivi = []; ass.attiva = false; ass.capo = null; ass.T = 140; say(`l'assedio ti ha preso all'ondata ${ass.n}. la sirena tornerà`); ass.n = 0; disegnaAss(); return;
    }
    if (!ass.vivi.length) {
      ass.attiva = false; ass.capo = null; const premio = 3 + ass.n * 2;
      if (ass.n > ass.record) { ass.record = ass.n; try { localStorage.setItem(SALVA_ASS, JSON.stringify({ record: ass.record })); } catch (e) { } }
      if (MV) { MV.stato.teste += premio; MV.premio(`🚨 ONDATA ${ass.n} RESPINTA`, `+${premio} teste di margherita · la prossima sirena fra un paio di minuti${ass.n === ass.record ? ' · nuovo record' : ''}`); }
      disegnaAss(); return;
    }
    // chi resta incastrato dietro un muro per qualche secondo rispunta da un'altra parte (lontano dai tuoi occhi)
    // i robot dell'assedio prendono a pugni le torrette e i sacchi che trovano sulla strada
    ass.pT = (ass.pT || 0) - dt; if (ass.pT <= 0 && MV) { ass.pT = 0.5; for (const b of ass.vivi) if (!b.morto && !(b.entra > 0)) MV.dannoCose(b.x, b.z, b.capoC ? 2.4 : 1.4, b.capoC ? 30 : 9); }
    ass.sT = (ass.sT || 0) - dt; if (ass.sT <= 0) { ass.sT = 4; for (const b of ass.vivi) { if (b.entra > 0 || b.vede || b.preso || b.volo) { b.ux = b.x; b.uz = b.z; continue; } if (b.ux != null && Math.hypot(b.x - b.ux, b.z - b.uz) < 0.6 && Math.hypot(b.x - cam.x, b.z - cam.z) > 6) { const p = postoAss(cam, terra(cam.x, cam.z)); if (p) { b.x = p.x; b.z = p.z; b.q = terra(p.x, p.z); b.g.position.set(b.x, b.q, b.z); } } b.ux = b.x; b.uz = b.z; } }
    ass.dT = (ass.dT || 0) - dt; if (ass.dT <= 0) { ass.dT = 0.4; disegnaAss(); }
  }

  /* ======================= IL COVO: la sacca di margherite =======================
     In cima a ogni palazzo (non quello della cameretta) dormono i banditi, e il capo dorme con la
     testa sulla sacca di margherite. Il gioco: prenderla senza svegliarli e portarla fuori.
     Si cammina piano (correre e sparare fanno rumore: la barra si riempie, e piu' sei vicino piu'
     sale). Si possono anche far fuori nel sonno, a mani nude o con la lama: ma un corpo che cade fa
     rumore. Se si svegliano il capo si mette la sacca in spalla e tutto il palazzo ti spara: per
     riaverla va buttato giu'. Fuori dal portone vale 30 teste di margherita. Poi il covo resta
     vuoto per mezz'ora (tempo vero). */
  const SALVA_COVI = 'kaoss/covi', VUOTO_PER = 30 * 60 * 1000;
  let memCovi = {}; try { memCovi = JSON.parse(localStorage.getItem(SALVA_COVI) || '{}'); } catch (e) { }
  const zzzM = new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const f = c.getContext('2d'); f.font = 'bold 34px Georgia,serif'; f.fillStyle = '#e8f0ff'; f.shadowColor = '#000'; f.shadowBlur = 6; f.fillText('z', 20, 104); f.font = 'bold 46px Georgia,serif'; f.fillText('z', 52, 72); f.font = 'bold 60px Georgia,serif'; f.fillText('Z', 80, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), transparent: true, depthWrite: false, opacity: 0.8 });
  // il sonno: sdraiato (sul materasso o per terra), le braccia lungo il corpo, il petto che sale e scende
  function dormi(b, t) {
    b.corpo.rotation.x = -Math.PI / 2 * 0.98; b.corpo.position.y = 0.12; posaB(b, 1, 0);
    b.braccia.forEach((br, i) => { br.spalla.rotation.set(1.25, 0, (i ? -1 : 1) * 0.18); });
    b.busto.scale.y = 1 + Math.sin(t * 1.3 + b.fase) * 0.025; b.capo.rotation.y = 0.5 + Math.sin(t * 0.15 + b.fase) * 0.12; b.capo.rotation.x = b.covo && b === b.covo.capo ? 0.45 : 0.15;   // il capo ha la testa sul cuscino (la sacca)
    b.traccia.material.opacity = 0; b.lampo.visible = false;
  }
  function addormenta(b, x, z, yLetto, ry) { b.stato = 'dorme'; b.g.position.set(x, b.q + yLetto, z); b.g.rotation.y = b.ry = ry; dormi(b, 0); }
  const COVI = covi.map(c => {
    const P = PALAZZI[c.ip], mat = c.mobili[0], tav = c.mobili[2], arm = c.mobili[1];
    const o = { ...c, P, sveglio: false, portata: false, aTerra: false, rumore: 0, dormienti: [], vuoto: Date.now() - (memCovi[c.ip] || 0) < VUOTO_PER };
    // il capo: sul materasso, i piedi verso ovest, la testa sulla sacca
    const capo = nuovoBandito(mat.x - 1.05, mat.z, c.q, { sacca: true }); capo.covo = o; o.capo = capo; o.prendi = () => prendiSacca(o);
    capo.saccaParti.forEach(m => { m.visible = false; m.userData.via = true; });
    addormenta(capo, mat.x - 1.05, mat.z, 0.2, -Math.PI / 2); o.dormienti.push(capo);
    // gli altri due: per terra, uno accanto al tavolo e uno contro l'armadio
    [[tav.x + 1.3, tav.z + 0.2, 0.4], [arm.x - 1.0, arm.z + 0.1, Math.PI * 0.85]].forEach(([x, z, ry]) => { const b = nuovoBandito(x, z, c.q); b.covo = o; addormenta(b, x, z, 0, ry); o.dormienti.push(b); });
    // la sacca: sotto la testa del capo (o, se l'hanno vuotata di recente, non c'e')
    const sac = new THREE.Group(); sac.position.set(mat.x + 0.8, c.q + 0.31, mat.z); sac.rotation.set(Math.PI / 2, 0, 0.3); sac.scale.set(1, 1, 0.7); g.add(sac); o.sac = sac;
    [[GB.sacca, bandM.sacca, 0, 0, 0], [GB.nodo, bandM.corda, 0, 0.23, 0]].forEach(([geo, m, x, y, z]) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); if (geo === GB.nodo) me.rotation.x = Math.PI / 2; sac.add(me); });
    const fiore = new THREE.Mesh(GB.fiore || (GB.fiore = new THREE.PlaneGeometry(0.2, 0.2)), MAT.fiore); fiore.position.set(0.04, 0.3, 0.02); fiore.rotation.set(-0.3, 0.4, 0.2); sac.add(fiore);
    sac.visible = !o.vuoto;
    sac.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la sacca di margherite · prendila piano', view: {}, action: () => prendiSacca(o) }); });
    // le zeta sopra chi dorme
    o.zzz = o.dormienti.map(b => { const s = new THREE.Sprite(zzzM); s.scale.setScalar(0.5); s.raycast = () => { }; g.add(s); return s; });
    // nella stanza: la refurtiva ammucchiata (altri sacchi vuoti), una candela per terra
    for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(GB.sacca, bandM.sacca); s.scale.set(0.8, 0.5, 0.8); s.position.set(arm.x - 0.2 - (k % 2) * 0.45, c.q + 0.12 + (k > 1 ? 0.2 : 0), arm.z - 1.4 - (k % 2) * 0.2); s.rotation.set(Math.PI / 2, 0, k); g.add(s); }
    return o;
  });
  function covoDi(cam) { return COVI.find(c => cam.x > c.x0 - 0.5 && cam.x < c.x0 + RW + 0.5 && cam.z > c.OZ - 0.5 && cam.z < c.OZ + RD + 0.5 && Math.abs(terra(cam.x, cam.z) - c.q) < 1.5) || null; }
  function svegliaCovo(o, perche) {
    if (o.sveglio) return; o.sveglio = true; o.rumore = 0;
    o.dormienti.forEach(b => { if (b.morto || b.preso || b.volo) return; b.stato = 'alza'; b.t = 0.6 + Math.random() * 0.6; b.sdraio = 1; b.g.position.y = b.q; b.braccia.forEach(br => br.spalla.rotation.copy(br.s0)); });
    o.zzz.forEach(s => { s.visible = false; });
    // il capo si mette la sacca in spalla (se c'e' ancora e non l'hai presa tu)
    const sacQui = !o.vuoto && !o.portata && !o.aTerra;
    if (sacQui && !o.capo.morto) { o.sac.visible = false; o.sac.position.y = -999; o.capo.saccaParti.forEach(m => { m.visible = true; m.userData.via = false; }); }
    // tutto il palazzo si sveglia: chi era accucciato si alza
    banditi.forEach(b => { if (!b.morto && b.stato === 'nascosto' && b.x < PX + 200 && Math.abs(b.z - o.OZ - RD / 2) < RD) { b.stato = 'alza'; b.t = 0.5 + Math.random(); } });
    A.suono('urlo', 0.8);
    say(o.portata ? `si sono svegliati (${perche})! scappa con la sacca: il portone è al piano terra` : sacQui ? `si sono svegliati (${perche})! il capo si è messo la sacca in spalla: buttalo giù e prendila` : `si sono svegliati (${perche})!`);
  }
  function prendiSacca(o) {
    if (o.vuoto) { say('qui non c\'è più niente: la sacca l\'hai già presa. torna fra un po\''); return; }
    if (o.portata) return;
    if (o.sveglio && !o.aTerra && !o.capo.morto) { say('ce l\'ha in spalla il capo: prima buttalo giù'); return; }
    o.portata = true; o.sac.visible = false; o.sac.position.y = -999; A.suono('carrello', 0.4);
    if (!o.sveglio) { o.rumore = Math.min(95, o.rumore + 30); say('hai la sacca. adesso piano piano: portala fuori dal portone, al piano terra (non correre)'); }
    else say('hai la sacca! portala fuori dal portone, al piano terra');
  }
  // il capo muore con la sacca in spalla: cade per terra
  function lasciaSacca(b) {
    const o = b.covo; if (!o || b !== o.capo || o.portata || o.vuoto || o.aTerra) return;
    if (!o.sveglio) return;   // dormiva: la sacca e' ancora sotto la testa, al suo posto
    o.aTerra = true; b.saccaParti.forEach(m => { m.visible = false; m.userData.via = true; });
    o.sac.position.set(b.x + 0.4, b.q + 0.2, b.z); o.sac.rotation.set(0.2, 0, 1.3); o.sac.visible = true; say('la sacca è caduta per terra: prendila');
  }
  const rumoreEl = document.createElement('div');
  rumoreEl.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 64px);transform:translateX(-50%);z-index:14;display:none;width:min(260px,60vw);font:600 11px Inconsolata,Consolas,monospace;color:#e8f0ff;text-align:center;letter-spacing:.12em;text-shadow:0 1px 3px #000;pointer-events:none';
  rumoreEl.innerHTML = '<div data-k="t">RUMORE</div><div style="height:7px;margin-top:4px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;border:1px solid rgba(255,255,255,.25)"><div data-k="b" style="height:100%;width:0;background:linear-gradient(90deg,#6ad0ff,#ffd04a,#ff3a2a)"></div></div>';
  document.body.appendChild(rumoreEl);
  const rumoreT = rumoreEl.querySelector('[data-k="t"]'), rumoreB = rumoreEl.querySelector('[data-k="b"]');
  const camPrima = new THREE.Vector3(); let camOk = false, coviDetto = false;
  function aggiornaCovi(t, dt, cam, casa) {
    const v = camOk ? Math.hypot(cam.x - camPrima.x, cam.z - camPrima.z) / Math.max(dt, 1e-3) : 0; camPrima.copy(cam); camOk = true;
    const qui = casa ? covoDi(cam) : null, portata = COVI.find(o => o.portata);
    // fuori dal palazzo con la sacca: consegnata
    if (portata && !casa && !A.morto) {
      portata.portata = false; portata.vuoto = true; memCovi[portata.ip] = Date.now(); try { localStorage.setItem(SALVA_COVI, JSON.stringify(memCovi)); } catch (e) { }
      if (MV) { MV.stato.teste += 30; MV.premio && MV.premio('🌼 LA SACCA È TUA', '+30 teste di margherita · il covo resta vuoto per mezz\'ora'); }
    }
    // morto con la sacca: torna al covo
    if (portata && A.morto) { portata.portata = false; portata.sac.position.set(portata.mobili[0].x + 0.8, portata.q + 0.31, portata.mobili[0].z); portata.sac.rotation.set(Math.PI / 2, 0, 0.3); portata.sac.visible = true; portata.aTerra = false; say('sei morto: la sacca è tornata al covo'); }
    // le zeta che salgono
    if (casa) COVI.forEach(o => o.dormienti.forEach((b, i) => { const s = o.zzz[i]; if (!s.visible) return; if (b.morto || b.preso || b.stato !== 'dorme') { s.visible = false; return; } const k = (t * 0.35 + i * 0.37) % 1; s.position.set(b.g.position.x + Math.sin(b.ry) * 0.2, b.q + 0.75 + k * 0.6 + (b === o.capo ? 0.2 : 0), b.g.position.z + Math.cos(b.ry) * 0.2 + (b === o.capo ? 0 : 0)); s.material.opacity = 0.8; s.scale.setScalar(0.3 + k * 0.3); }));
    // la prima volta che entri in un palazzo con un covo pieno: cosa c'e' da fare
    if (casa && !coviDetto && COVI.some(o => !o.vuoto && Math.abs(cam.z - o.OZ - RD / 2) < RD)) { coviDetto = true; say('in cima a questo palazzo c\'è il covo dei banditi: dormono, e il capo tiene la testa sulla sacca di margherite. prendila senza svegliarli, e portala fuori'); }
    // il rumore: solo nel covo, mentre dormono
    const ascolta = qui && !qui.sveglio && qui.dormienti.some(b => !b.morto && b.stato === 'dorme');
    if (ascolta) {
      let dmin = 99; qui.dormienti.forEach(b => { if (!b.morto && b.stato === 'dorme') dmin = Math.min(dmin, Math.hypot(b.g.position.x - cam.x, b.g.position.z - cam.z)); });
      const f = Math.max(0.12, Math.min(1, 1 - dmin / 8)), vv = v > 12 ? 0 : v;   // (un salto di posto, un teletrasporto: non conta)
      if (vv > 2.0) qui.rumore += dt * 38 * f; else if (vv > 0.25) qui.rumore += dt * 2.5 * f; else qui.rumore -= dt * 9;
      qui.rumore = Math.max(0, qui.rumore);
      if (qui.rumore >= 100) svegliaCovo(qui, 'hai fatto rumore');
    }
    const mostra = ascolta || !!portata;
    rumoreEl.style.display = mostra ? 'block' : 'none';
    if (mostra) {
      const r = ascolta ? qui.rumore : 0; rumoreB.style.width = Math.min(100, r) + '%'; rumoreB.parentNode.style.display = ascolta ? 'block' : 'none';
      rumoreT.textContent = portata ? (ascolta ? '🌼 HAI LA SACCA · PIANO · RUMORE' : '🌼 HAI LA SACCA · PORTALA FUORI') : (r > 70 ? 'RUMORE · si stanno girando nel sonno…' : 'RUMORE · cammina piano');
    }
  }
  /* I BANDITI SI ROMPONO come le margherite: la testa scoppia (o vola, con la katana), le braccia e le
     gambe si staccano. Senza il braccio destro non spara piu'; senza una gamba cade e spara da terra,
     finche' non si dissangua. E si possono afferrare, strappare in due, spingere, lanciare (mischia.js). */
  const RB = { carne: new THREE.MeshStandardMaterial({ color: 0xc8703a, roughness: 0.4, metalness: 0.35, emissive: 0x3a1000 }), osso: new THREE.MeshStandardMaterial({ color: 0xb4b4b8, roughness: 0.35, metalness: 0.4 }), moncone: new THREE.SphereGeometry(0.062, 10, 8), ossoG: new THREE.CylinderGeometry(0.011, 0.015, 0.09, 6), scheggia: new THREE.TetrahedronGeometry(0.03), taglio: new THREE.SphereGeometry(0.17, 12, 8), pezzo: new THREE.CapsuleGeometry(0.026, 0.08, 3, 6) };
  // i robot non sanguinano: scintille gialle e azzurre, gocce d'olio nero; i monconi sfrigolano per un po'
  const SCINTR = [[1, 0.85, 0.4], [1, 0.95, 0.7], [0.5, 0.85, 1], [0.05, 0.04, 0.03]], sprizzi = [], tB2 = new THREE.Vector3();
  const sprizzo = (padre, pos, t) => { sprizzi.push({ padre, pos, t }); };
  const aggiornaSprizzi = dt => { for (let i = sprizzi.length - 1; i >= 0; i--) { const z = sprizzi[i]; z.t -= dt; if (z.t <= 0 || !z.padre.parent) { sprizzi.splice(i, 1); continue; } if (Math.random() < 0.3) { z.padre.localToWorld(tB2.copy(z.pos)); g.worldToLocal(tB2); E.emetti(tB2, suB, 3, 2.4, SCINTR, 1.1); } } };
  const suB = new THREE.Vector3(0, 1, 0), tB = new THREE.Vector3();
  function staccaB(b, gruppo, dir) {
    const padre = gruppo.parent; if (!padre) return; const posLoc = gruppo.position.clone();
    gruppo.traverse(o => { if (o.isMesh) o.userData.via = true; });
    const c = new THREE.Mesh(RB.moncone, RB.carne); c.scale.set(1, 0.45, 1); gruppo.add(c);
    const os = new THREE.Mesh(RB.ossoG, RB.osso); os.position.y = 0.035; gruppo.add(os);
    E.getta(gruppo, dir);
    const m2 = new THREE.Mesh(RB.moncone, RB.carne); m2.position.copy(posLoc); m2.scale.set(1, 0.5, 1); padre.add(m2);
    sprizzo(padre, posLoc, 3.4, null); A.suono('vuoto', 0.8);
  }
  function esplodiTesta(b, dir) {
    b.capo.getWorldPosition(tB); g.worldToLocal(tB); tB.y += 0.17;
    E.emetti(tB, dir, 90, 4.6, SCINTR, 1.5); E.emetti(tB, suB, 40, 3.2, SCINTR, 1.2);
    for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(k < 3 ? RB.scheggia : RB.pezzo, k < 3 ? RB.osso : RB.carne); s.position.copy(tB); g.add(s); E.lancia(s, new THREE.Vector3(dir.x * 3 + (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.5, dir.z * 3 + (Math.random() - 0.5) * 3), new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12), true); }
    b.capo.visible = false; b.capo.traverse(o => { if (o.isMesh) o.userData.via = true; });
    sprizzo(b.busto, new THREE.Vector3(0, 0.64, 0), 4.5, null); E.chiazza(tB.x + dir.x * 1.2, tB.z + dir.z * 1.2, 1 + Math.random());
    A.suono('caricatore', 1); A.suono('vuoto', 0.8);
  }
  function uccidiB(b, dir) {
    if (b.morto) return;
    b.morto = true; b.cade = Math.max(0.001, Math.sqrt(b.sdraio || 0)); b.spinta = null; b.lampo.visible = false; A.suono('tonfo', 0.4); b.spento = 0.001; voceR(0.6, true); if (b.nucleo) b.nucleo.material = nucleoSpentoM;
    if (b.stato === 'dorme') b.cade = 1;
    if (b.covo) { if (!b.covo.sveglio) { b.covo.rumore += 45; if (b.covo.rumore >= 100) svegliaCovo(b.covo, 'un corpo che cade'); } lasciaSacca(b); }
    if (dir) { b.g.getWorldPosition(tB); g.worldToLocal(tB); E.chiazza(tB.x + dir.x * 0.8, tB.z + dir.z * 0.8, 1.2 + Math.random()); }
    const pi = A.armi.pistola; if (pi.presa && pi.colpi < pi.max) { pi.colpi = Math.min(pi.max, pi.colpi + 4); A.hud(); say && say('il robot aveva un caricatore: +4 colpi'); }
    if (morteB) morteB(b);
  }
  let morteB = null;   // chi vuole saperlo (le teste, i soldi)
  const colpisciB = (m, p, dir, forza, taglio) => {
    const b = m.userData.bandito; if (!b || b.morto || m.userData.via) return;
    const tipo = m.userData.parte || 'busto', i = m.userData.lato || 0;
    const lp = p.clone(); g.worldToLocal(lp); E.emetti(lp, dir.clone().multiplyScalar(-1).add(new THREE.Vector3(0, 0.5, 0)), 14, 2.4, SCINTR, 0.8); E.emetti(lp, dir, Math.round(8 + forza * 12), 2 + forza, SCINTR, 0.9);
    if (Math.random() < 0.5) E.chiazza(lp.x + dir.x * (0.6 + Math.random()), lp.z + dir.z * (0.6 + Math.random()), 0.3 + Math.random() * 0.4);
    if (b.stato === 'dorme') b.colpitoNelSonno = true;
    if (b.stato === 'nascosto') { b.stato = 'alza'; b.t = 0.15; }
    b.scossa = 0.25;
    if (tipo === 'testa') {
      b.hp.testa -= taglio ? 99 : forza * 1.5;
      if (b.hp.testa <= 0 && b.capo.visible) {
        if (taglio) { b.capo.traverse(o => { if (o.isMesh) o.userData.via = true; }); E.getta(b.capo, dir); sprizzo(b.busto, new THREE.Vector3(0, 0.64, 0), 4.5, null); A.suono('taglio'); }
        else esplodiTesta(b, dir);
        uccidiB(b, dir);
      }
      return;
    }
    if (tipo === 'braccio' || tipo === 'coscia' || tipo === 'stinco') {
      b.hp[tipo][i] -= taglio ? 99 : forza * 1.4;
      if (b.hp[tipo][i] <= 0) {
        E.emetti(lp, dir, 50, 3.6, SCINTR, 1.2);
        staccaB(b, tipo === 'braccio' ? b.braccia[i].spalla : tipo === 'coscia' ? b.gambe[i].anca : b.gambe[i].gin, dir);
        if (tipo === 'braccio') { b.via.braccio[i] = 1; if (i === 1) { b.disarmato = true; b.lampo.visible = false; } }
        else b.via.gamba[i] = 1;
        b.vita -= 0.8;
      } else b.vita -= forza * 0.3;
      if (b.vita <= 0) uccidiB(b, dir);
      return;
    }
    b.vita -= forza * (taglio ? 1.6 : 1);
    if (b.vita <= 0) uccidiB(b, dir);
  };
  // le mani (mischia.js): come si prende un bandito
  const prendibileB = b => !b.morto && !b.preso && !b.volo && b.sdraio < 0.3 && !(b.via.gamba[0] || b.via.gamba[1]) && b.busto.parent === b.bacino;
  const BP = {
    libero, terra,
    cerca(o, f, R) {
      let best = null, bd = R;
      for (const b of banditi) {
        if (!prendibileB(b)) continue;
        const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz);
        if (d > bd || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.45) || Math.abs(b.q - (o.y - 1.6)) > 1.2) continue;
        best = b; bd = d;
      }
      return best && { chi: best, d: bd };
    },
    afferra(b) { if (b.stato === 'dorme') { b.stato = 'spara'; b.g.position.y = b.q; b.braccia.forEach(br => br.spalla.rotation.copy(br.s0)); if (b.covo) svegliaCovo(b.covo, 'ne hai afferrato uno'); } b.preso = true; b.spinta = null; b.stord = 0; b.sdraio = 0; b.corpo.rotation.x = 0; b.corpo.position.y = 0; b.lampo.visible = false; if (b.stato === 'nascosto') b.stato = 'spara'; posaB(b, 1, 0); voceR(0.4); return true; },
    radice: b => b.g, fianchi: () => 0.9,
    vivo: b => !b.morto && b.busto.parent === b.bacino,
    posa(b, t, dt, k) {
      const f = t * (10 + k * 4) + b.x;
      b.gambe.forEach((L, i) => { L.anca.rotation.x = -0.4 + Math.sin(f + i * 2.4) * 0.7; L.gin.rotation.x = 0.7 + Math.sin(f * 1.3 + i) * 0.5; L.pie.rotation.x = 0; L.anca.rotation.z = 0; });
      b.braccia.forEach((br, i) => { br.spalla.rotation.x = -0.9 + Math.sin(f * 0.9 + i * 3) * 0.7; br.spalla.rotation.z = (i ? -1 : 1) * (0.2 + Math.sin(f * 1.4 + i) * 0.25); });
      b.busto.rotation.x = 0.1 + Math.sin(f * 0.7) * 0.12; b.capo.rotation.x = -0.3 + Math.sin(f * 1.1) * 0.25; b.capo.rotation.y = Math.sin(f * 1.9) * 0.5;
    },
    lascia(b) {
      b.preso = false; b.volo = false; b.g.rotation.x = 0; b.g.rotation.z = 0; b.x = b.g.position.x; b.z = b.g.position.z; b.q = terra(b.x, b.z); b.g.position.y = b.q; b.ry = b.g.rotation.y;
      b.braccia.forEach(br => { br.spalla.rotation.copy(br.s0); }); b.capo.rotation.y = 0; b.sparoT = 0.8;
    },
    strappa(b, lato, av) {
      const sopra = b.busto, sotto = b.bacino;
      sopra.getWorldPosition(tB); g.worldToLocal(tB); const pl = tB.clone();
      [sopra, sotto].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.via = true; }));
      const c1 = new THREE.Mesh(RB.taglio, RB.carne); c1.scale.set(1.05, 0.3, 0.68); sopra.add(c1);
      const sp = new THREE.Mesh(RB.ossoG, RB.osso); sp.scale.set(1.5, 1.6, 1.5); sp.position.set(0, -0.06, -0.06); sopra.add(sp);
      for (let k = 0; k < 3; k++) { const p2 = new THREE.Mesh(RB.pezzo, RB.carne); p2.position.set((k - 1) * 0.06, -0.09 - k * 0.03, 0.03); p2.scale.y = 1.4 + k * 0.5; p2.rotation.z = (k - 1) * 0.4; sopra.add(p2); }
      const c2 = new THREE.Mesh(RB.taglio, RB.carne); c2.scale.set(1.05, 0.3, 0.68); c2.position.y = 0.06; sotto.add(c2);
      g.attach(sopra); g.attach(sotto);
      E.lancia(sopra, new THREE.Vector3(lato.x * 3.4 + av.x * 1.2, 2.8, lato.z * 3.4 + av.z * 1.2), new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, 7), false);
      E.lancia(sotto, new THREE.Vector3(-lato.x * 3 + av.x * 1.2, 1.9, -lato.z * 3 + av.z * 1.2), new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, -6), false);
      sprizzo(sopra, new THREE.Vector3(0, 0, 0), 5.5, null); sprizzo(sotto, new THREE.Vector3(0, 0.07, 0), 4.5, null);
      E.emetti(pl, suB, 140, 4.8, SCINTR, 1.8); E.emetti(pl, av, 50, 3.4, SCINTR, 1.2); E.chiazza(pl.x, pl.z, 2.4);
      for (let k = 0; k < 4; k++) { const p2 = new THREE.Mesh(RB.pezzo, RB.carne); p2.position.copy(pl); g.add(p2); E.lancia(p2, new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 5), new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14), true); }
      A.suono('taglio', 1); A.suono('vuoto', 0.9); A.suono('caricatore', 1); voceR(0.7);
      b.preso = false; b.g.rotation.x = 0; b.g.rotation.z = 0; b.sdraio = 1; uccidiB(b, null); b.cade = 1;
    },
    vola(b) { b.preso = false; b.volo = true; },
    atterra(b, vel, dir, muro) {
      b.volo = false; b.x = b.g.position.x; b.z = b.g.position.z; b.q = terra(b.x, b.z); b.g.position.y = b.q; b.ry = b.g.rotation.y;
      b.braccia.forEach(br => { br.spalla.rotation.copy(br.s0); });
      A.suono('tonfo', 1); tB.set(b.x, b.q + 0.3, b.z); E.emetti(tB, suB, 30 + vel * 4, 2.4, SCINTR, 1.4); E.chiazza(b.x - dir.x * 0.6, b.z - dir.z * 0.6, 0.8 + Math.random() * 0.6);
      b.sdraio = 0.95; b.stord = 2.2; b.vita -= muro ? 1 + vel * 0.25 : vel * 0.12;
      if (b.vita <= 0) uccidiB(b, dir);
    },
    spingi(o, f, R, forza) {
      let n = 0;
      for (const b of banditi) {
        if (b.morto || b.preso || b.volo || b.sdraio > 0.5) continue;
        const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz);
        if (d > R || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.35) || Math.abs(b.q - (o.y - 1.6)) > 1.2) continue;
        const v = forza * (1.15 - 0.45 * d / R), w2 = d > 0.3 ? 0.5 : 0, ux = dx / (d || 1) * w2 + f.x * (1 - w2), uz = dz / (d || 1) * w2 + f.z * (1 - w2), ul = Math.hypot(ux, uz);
        b.spinta = { x: ux / ul * v, z: uz / ul * v, cade: Math.random() < 0.6 || d < 1 }; if (b.stato === 'nascosto') b.stato = 'spara'; b.sparoT = Math.max(b.sparoT, 1.2); n++;
      }
      return n;
    },
    urta(x, z, r, dir, forza, escl) {
      let si = false;
      for (const b of banditi) {
        if (b === escl || b.morto || b.preso || b.volo || b.spinta || b.sdraio > 0.5) continue;
        if (Math.hypot(b.x - x, b.z - z) > r + 0.35) continue;
        b.spinta = { x: dir.x * Math.max(3, forza * 0.7), z: dir.z * Math.max(3, forza * 0.7), cade: true }; b.vita -= 0.4; si = true;
      }
      return si;
    }
  };
  const aggiornaBanditi = (t, dt, cam, casa) => {
    aggiornaSprizzi(dt); fraseT -= dt;
    if (!casa && !banditi.some(b => b.morto ? (b.spento > 0 && b.spento < 1) || (b.cade > 0 && b.cade < 1) : b.fuori ? b.ondata || Math.abs(b.x - cam.x) < 32 && Math.abs(b.z - cam.z) < 32 : b.stato !== 'nascosto' && b.stato !== 'dorme')) return;   // (chi sta cadendo, o si sta spegnendo, finisce di farlo)
    const qCam = terra(cam.x, cam.z);
    for (const b of banditi) {
      if (b.morto) { if (b.spento > 0 && b.spento < 1) { b.spento = Math.min(1, b.spento + dt * 3); const e = b.spento; b.sch.scale.set(Math.max(0.02, 1 - e * e * 1.4), Math.max(0.03, 1 - e * 3), 1); b.schermo.color.setScalar(e < 0.4 ? 1.6 : 0.06); }   // il televisore vecchio: una riga, un punto, il buio
        if (b.cade > 0 && b.cade < 1) { b.cade = Math.min(1, b.cade + dt * 2.2); b.corpo.rotation.x = -b.cade * b.cade * Math.PI / 2 * 0.98; b.corpo.position.y = 0.12 * b.cade; } b.traccia.material.opacity = 0; continue; }
      if (b.preso || b.volo) { b.traccia.material.opacity = 0; continue; }   // ce l'hai in mano, o sta volando
      if (b.stato === 'dorme') { if (b.colpitoNelSonno) { b.colpitoNelSonno = false; b.stato = 'alza'; b.t = 0.3; b.sdraio = 1; b.g.position.y = b.q; b.braccia.forEach(br => br.spalla.rotation.copy(br.s0)); if (b.covo) svegliaCovo(b.covo, 'ne hai ferito uno'); } else { dormi(b, t); continue; } }
      // spinto: scivola indietro; se dietro c'e' un muro ci sbatte, e cade
      if (b.spinta) {
        const s = b.spinta, v = Math.hypot(s.x, s.z) || 0.001, nx = b.x + s.x * dt, nz = b.z + s.z * dt;
        if (!libero(nx, nz) || Math.abs(terra(nx, nz) - b.q) > 0.3) {
          b.spinta = null;
          if (v > 1.8) { A.suono('tonfo', 0.9); A.suono('vuoto', 0.5); b.vita -= 0.5 + v * 0.22; tB.set(b.x, b.q + 1.3, b.z); E.emetti(tB, suB, 30, 2.4, SCINTR, 1.1); E.chiazza(b.x, b.z, 0.7); }
          b.stord = 2; if (b.vita <= 0) { uccidiB(b, new THREE.Vector3(s.x / v, 0, s.z / v)); continue; }
        } else {
          b.x = nx; b.z = nz; b.g.position.x = nx; b.g.position.z = nz;
          const k = Math.max(0, v - dt * 7.5) / v; s.x *= k; s.z *= k;
          if (v * k < 0.35) { b.spinta = null; if (s.cade) b.stord = 1.8; }
        }
        posaB(b, 1, 0); b.busto.rotation.x = -0.45; b.capo.rotation.x = 0.4; b.lampo.visible = false; continue;
      }
      // a terra: stordito (poi si rialza) o senza una gamba (resta giu' e si dissangua, ma spara ancora)
      const gambaVia = b.via.gamba[0] || b.via.gamba[1];
      if (b.stord > 0) b.stord -= dt;
      b.sdraio = gambaVia || b.stord > 0 ? Math.min(1, b.sdraio + dt * 2.4) : Math.max(0, b.sdraio - dt * 1.3);
      if (b.sdraio > 0) { const e = b.sdraio * b.sdraio * (3 - 2 * b.sdraio); b.corpo.rotation.x = -e * Math.PI / 2 * 0.98; b.corpo.position.y = 0.12 * e; } else if (b.corpo.rotation.x) { b.corpo.rotation.x = 0; b.corpo.position.y = 0; }
      if (gambaVia) { b.vita -= dt * 0.22; if (b.vita <= 0) { uccidiB(b, null); continue; } }
      if (b.stord > 0) { b.traccia.material.opacity = 0; b.lampo.visible = false; continue; }
      const dx = cam.x - b.x, dz = cam.z - b.z, d = Math.hypot(dx, dz), stessoPiano = Math.abs(qCam - b.q) < 2.4;
      b.vedeT -= dt; if (b.vedeT <= 0) { b.vedeT = 0.25; b.vede = (casa || b.fuori) && stessoPiano && d < 22 && vedeB(b, cam); }
      // accucciato: piccolo dietro il mobile; in piedi: si gira verso di te
      const alto = b.stato === 'nascosto' ? 0 : 1; b.alza += (alto - b.alza) * Math.min(1, dt * 6);
      posaB(b, b.alza, b.passo);
      // respira; accucciato si guarda intorno a scatti, in piedi tiene la testa su di te
      b.busto.scale.y = 1 + Math.sin(t * (b.stato === 'nascosto' ? 1.7 : 2.6) + b.fase) * 0.012;
      const guarda = b.stato === 'nascosto' ? Math.round(Math.sin(t * 0.31 + b.fase) * 2) * 0.32 : 0; b.capo.rotation.y += (guarda - b.capo.rotation.y) * Math.min(1, dt * 5);
      if (b.scossa > 0) { b.scossa -= dt; b.busto.rotation.x -= b.scossa * 1.4; b.capo.rotation.x -= b.scossa; }   // il colpo lo piega
      // il robot impazzito: ogni tanto si inchioda, la testa fa tic, lo schermo cambia faccia e sfarfalla
      b.tic -= dt; if (b.tic <= 0) { b.tic = 0.5 + Math.random() * 2.2; b.blocco = b.stato !== 'nascosto' && Math.random() < 0.35 ? 0.15 + Math.random() * 0.4 : 0; b.ticY = (Math.random() - 0.5) * 1.3; b.ticZ = (Math.random() - 0.5) * 0.7; if (Math.random() < 0.3) b.schermo.map = facciaT[(b.faccia + 1 + ((Math.random() * 5) | 0)) % facciaT.length]; else b.schermo.map = facciaT[b.faccia]; if (b.blocco && d < 18) A.suono('caricatore', 0.25); }
      if (b.rabbia) b.schermo.color.setRGB(1.6, Math.random() < 0.2 ? 1 : 0.2, 0.15); else b.schermo.color.setScalar(Math.random() < 0.06 ? 0.25 : 1);
      b.capo.rotation.z += (b.ticZ * (b.blocco > 0 ? 1 : 0.2) - b.capo.rotation.z) * Math.min(1, dt * 18);
      if (b.stato === 'nascosto') { if (b.vede && d < 14) { b.stato = 'alza'; b.t = 0.35 + Math.random() * 0.4; } continue; }
      if (b.blocco > 0) { b.blocco -= dt; b.capo.rotation.y = b.ticY; b.lampo.visible = false; continue; }
      const ry = Math.atan2(dx, dz); let dr = ry - b.ry; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI; b.ry += dr * Math.min(1, dt * 7); b.g.rotation.y = b.ry;
      if (b.stato === 'alza') { b.t -= dt; if (b.t <= 0) { b.stato = 'spara'; b.sparoT = 1.0 + Math.random() * 0.7; parlaR(b, d); if (!detto.has('banditi')) { detto.add('banditi'); say && say('un robot impazzito! spara prima tu, o riparati. lo schermo è la testa'); } } continue; }
      // senza il braccio della pistola: ti viene addosso a mani nude
      if (b.disarmato) {
        if (d > 1.15 && !gambaVia) { const sx = b.x + dx / d * dt * 1.7, sz = b.z + dz / d * dt * 1.7; if (libero(sx, sz) && Math.abs(terra(sx, sz) - b.q) < 0.2) { b.x = sx; b.z = sz; b.g.position.set(b.x, b.q, b.z); b.passo += dt * 9; } }
        else if (d <= 1.3 && stessoPiano && (b.pugno = (b.pugno || 0) - dt) <= 0 && !A.morto) { b.pugno = 1.1; A.danneggia(6); A.suono('tonfo', 0.5); }
        b.traccia.material.opacity = 0; continue;
      }
      // spara: ogni secondo e mezzo, se ti vede; fra un colpo e l'altro si sposta di lato
      b.sparoT -= dt; b.lampoT -= dt; if (b.lampoT <= 0) { b.lampo.visible = false; b.traccia.material.opacity = Math.max(0, b.traccia.material.opacity - dt * 12); }
      if (b.vede && b.sparoT <= 0 && !A.morto) {
        b.sparoT = (1.1 + Math.random() * 0.9) * (b.cad || 1); b.lampo.visible = true; b.lampo.material.rotation = Math.random() * 6; b.lampoT = 0.06;
        const cp = b.canna.getWorldPosition(new THREE.Vector3()); g.worldToLocal(cp); luceB.position.copy(cp); luceB.intensity = 14;
        A.suono('pistola', Math.max(0.15, 0.7 - d * 0.03));
        const st0 = ctx.viaggio.st, K0 = st0.keys, corre = K0.KeyW || K0.KeyS || K0.KeyA || K0.KeyD;
        const prende = Math.random() < Math.max(0.1, Math.min(0.55, 0.62 - d * 0.03)) * (corre ? 0.6 : 1) * (A.mira > 0.5 ? 1.1 : 1);
        const fine = camL.copy(cam); if (!prende) { fine.x += (Math.random() - 0.5) * 1.6; fine.y += (Math.random() - 0.3) * 1.2; fine.z += (Math.random() - 0.5) * 1.6; } else fine.y -= 0.25;
        const pa = b.traccia.geometry.attributes.position; pa.setXYZ(0, cp.x, cp.y, cp.z); pa.setXYZ(1, fine.x, fine.y, fine.z); pa.needsUpdate = true; b.traccia.material.opacity = 0.9;
        if (prende) A.danneggia((8 + Math.random() * 5) * (b.danno || 1)); else E.emetti(fine.clone(), new THREE.Vector3(0, 0.6, 0), 4, 1.2, COLORI.POLVERE, 0.6);
      } else if (!b.vede && b.sparoT < -3) {
        // non ti vede da un po': viene a cercarti, piano, verso dove eri
        const vv = b.ondata ? 2.6 : 1.3, nv = GI && b.fuori && d > 3 ? GI.dir(b.x, b.z) : null, ux = nv ? nv.x : dx / d, uz = nv ? nv.z : dz / d, sx = b.x + ux * dt * vv, sz = b.z + uz * dt * vv, va = (x2, z2) => libero(x2, z2) && Math.abs(terra(x2, z2) - b.q) < 0.3;
        if (d > 2.5) { const [nx, nz] = va(sx, sz) ? [sx, sz] : va(sx, b.z) ? [sx, b.z] : va(b.x, sz) ? [b.x, sz] : [b.x, b.z]; if (nx !== b.x || nz !== b.z) { b.x = nx; b.z = nz; b.q = terra(nx, nz); b.g.position.set(b.x, b.q, b.z); b.passo += dt * 7 * vv / 1.3; } }
      }
    }
    luceB.intensity = Math.max(0, luceB.intensity - dt * 160);
  };
  /* ======================= L'ARMERIA: cosa si colpisce ======================= */
  const stanza = {
    g, effetti: E, ostacoli,
    bersagli: () => O.bersagli().concat(M.bersagli(), banditi.filter(b => !b.morto).flatMap(b => b.parti.filter(m => !m.userData.via))),
    colpisci: (m, p, d, f, t2) => { if (m.userData.bandito) colpisciB(m, p, d, f, t2); else if (m.userData.macchina) M.colpisci(m, p, d, f, t2); else O.colpisci(m, p, d, f, t2); },
    impatto: (p, hO, forza) => { if (hO && RV.colpo(hO, forza || 1, p)) return; E.emetti(p, new THREE.Vector3(0, 0.8, 0), 6, 1.6, COLORI.POLVERE, 1.2); },
    esplosione: (pl, R, forza) => {   // le cose (rovine.js), poi i corpi vicini come faceva l'armeria
      RV.esplosione(pl, R, forza); if (!ass.attiva) allarme = Math.min(100, allarme + 14); MV && MV.dannoCose(pl.x, pl.z, R, 70 * (forza || 1)); const pW = g.localToWorld(pl.clone()), tq = new THREE.Vector3();
      stanza.bersagli().forEach(mm => { mm.getWorldPosition(tq); const d = tq.distanceTo(pW); if (d < R) stanza.colpisci(mm, tq.clone(), tq.clone().sub(pW).normalize(), forza * (1 - d / R)); });
    },
    sparo: () => { O.allarme(); pupilla = 0.55; allertaB(qui); if (!ass.attiva) allarme = Math.min(100, allarme + 4); },
    prese: [O.prese, BP],   // il corpo a corpo (mischia.js): le margherite e i banditi
    rinasci:() => { ctx.viaggio.place(at(0, 1.6, 50), 0, 0); }
  };
  window.__fuori = { bordi, ass, evento, iniziaOndata: () => { const c = ctx.camera.getWorldPosition(new THREE.Vector3()); g.worldToLocal(c); iniziaOndata(c, terra(c.x, c.z)); }, FE: () => FE, RV, O, M, A, COVI, schermiV, tuttiSlot, get banditi() { return banditi; }, get portoni() { return portoni; }, disco: si => si ? avviaDisco() : fermaDisco() };
  /* ======================= IL MONDO VIVO: le teste, il negozio del robot, le torrette, la canzone (mondo.js) ======================= */
  const telefonoF = ctx.touch != null ? ctx.touch : (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(hover: none)').matches);
  const MV = mondoVivo(ctx, { g, A, E, O, M, stanza, colliders, ostacoli, interact, say, hi, telefono: telefonoF, aloneT: T.alone, fioreT: T.fiore, terra, libero, negoziante, banditi: () => banditi, disco: { avvia: () => avviaDisco(), ferma: () => fermaDisco(), get attiva() { return disco; } } });
  window.__fuori.MV = MV;
  morteO = MV.morteO; morteB = MV.morteB; window.__mondo = MV;
  // I LAVORI: il faro, lo schermo, il nido, il gigante; i tombini come stazioni; lo sportello Lucidus (missioni.js)
  LV = missioni(ctx, { g, A, E, O, M, MV, stanza, interact, colliders, say, hi, telefono: telefonoF, terra, libero, FX, tombini, NOMI: [['il cortile', 0, 50], ['via dei manifesti', 0, 31], ['la piazza', -2, 2], ['la chiesa', 0, -24], ['via delle ossa', -40, 0], ['il belvedere', -61, -9], ['il mercato', -45, 43], ['quartiere dei neon', 49, 61], ['via del cortile', 38, 50.5], ['via bassa', 46, 31], ['la rampa', -83, 8], ['la Edward', -175, -18], ['strada A', -38, 20], ['strada B', -52, 22], ['la traversa', -44, 24.5]], view, at,
    faro: faroApi, schermo: schermoApi, salto: () => saltoY, aloneT: T.alone, fiammaT: T.fiamma,
    pianta: () => ({ P: piantaC || (piantaC = disegnaPianta(MX0, MX1, MZ0, MZ1, MS, false)), x0: MX0, z0: MZ0, s: MS }),
    ciminiere: si => fumi.forEach(s2 => { if (s2.userData.k < fumiS.length) s2.visible = si; }) });
  window.__fuori.LV = LV;
  const entry = view(at(0, 1.6, 50.3), at(0, 1.8, 30));
  const P0 = new THREE.Vector3(), occ = new THREE.Vector3(), col1 = new THREE.Color(), col2 = new THREE.Color();
  let saltoV = 0, saltoY = 0;
  /* ======================= LA MAPPA: in alto a destra sempre, grande col tasto M ======================= */
  const MX0 = -241, MX1 = 66, MZ0 = -50, MZ1 = 80, MS = 3;   // la citta' (e la valle della Edward), 3 px per metro
  const FX0 = FX - 56, FX1 = FX + 8, FZ0 = -12, FZ1 = 46, FS = 6;   // le fogne, piu' strette
  const disegnaPianta = (x0, x1, z0, z1, s, fogna) => {
    const c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * s); c.height = Math.round((z1 - z0) * s); const f = c.getContext('2d');
    f.fillStyle = fogna ? '#0a0d0a' : '#120a0c'; f.fillRect(0, 0, c.width, c.height);
    const im = f.getImageData(0, 0, c.width, c.height), d = im.data;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const x = x0 + (i + 0.5) / s, z = z0 + (j + 0.5) / s; if (!dentro(x, z)) continue;
      const k = (j * c.width + i) * 4, cit = !fogna && inCitta(x, z), mer = !fogna && inMercato(x, z);
      d[k] = fogna ? 70 : cit ? 120 : mer ? 150 : 172; d[k + 1] = fogna ? 110 : cit ? 70 : mer ? 120 : 150; d[k + 2] = fogna ? 80 : cit ? 110 : mer ? 96 : 132; d[k + 3] = 255;
    }
    f.putImageData(im, 0, 0);
    if (!fogna) {   // i palazzi (le impronte vere) e la fabbrica Edward: muri e macchine
      f.fillStyle = '#2a1418'; f.strokeStyle = 'rgba(255,120,100,.35)'; f.lineWidth = 1;
      impronte.forEach(o => { const P = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => [(o.x + o.c * a * o.w + o.s * b * o.d - x0) * s, (o.z - o.s * a * o.w + o.c * b * o.d - z0) * s]); f.beginPath(); P.forEach(([px, pz], i) => i ? f.lineTo(px, pz) : f.moveTo(px, pz)); f.closePath(); f.fill(); f.stroke(); });
      if (FE) { FE.pianta.forEach(q => { if (q.b) { const [bx, bz, bw, bd, col] = q.b; f.fillStyle = col; f.fillRect((bx - bw / 2 - x0) * s, (bz - bd / 2 - z0) * s, bw * s, bd * s); } }); f.strokeStyle = '#f0d8c8'; f.lineWidth = 2; f.beginPath(); FE.pianta.forEach(q => { if (q.m) { f.moveTo((q.m[0] - x0) * s, (q.m[1] - z0) * s); f.lineTo((q.m[2] - x0) * s, (q.m[3] - z0) * s); } }); f.stroke(); }
    }
    if (!fogna && bordi.length) { f.strokeStyle = "rgba(255,70,50,.85)"; f.lineWidth = 2; f.setLineDash([3, 2]); f.beginPath(); bordi.forEach(b => { f.moveTo((b.x0 - x0) * s, (b.z0 - z0) * s); f.lineTo((b.x1 - x0) * s, (b.z1 - z0) * s); }); f.stroke(); f.setLineDash([]); }   // le recinzioni: dove finisce il mondo
    // il bordo delle strade: si legge meglio
    f.globalCompositeOperation = 'source-over'; f.strokeStyle = fogna ? 'rgba(120,200,140,.35)' : 'rgba(255,80,70,.25)'; f.lineWidth = 1;
    return c;
  };
  let piantaC = null, piantaF = null;
  const NOMI = [['il cortile · il bunker', 0, 50], ['via dei manifesti', 0, 31], ['la piazza dello schermo', -2, 2], ['la chiesa', 0, -28], ['via delle ossa', -40, 0], ['il belvedere', -61, -9], ['il mercato', -45, 43], ['quartiere dei neon', 49, 61], ['via del cortile', 38, 50.5], ['via bassa', 46, 31], ['la rampa', -83, 8], ['EDWARD INDUSTRIES', -175, -18], ['viale Edward', -140, 9], ['via delle presse', -125, -40], ['via dei forni', -150, 40], ...STANZE_E];
  const hudM = document.createElement('canvas'); hudM.width = hudM.height = 184; hudM.style.cssText = 'position:fixed;right:14px;top:44px;width:184px;height:184px;z-index:11;pointer-events:none;display:none;border-radius:50%;box-shadow:0 0 0 2px rgba(255,40,30,.55),0 0 18px rgba(255,30,20,.35)';
  const grandeM = document.createElement('canvas'); grandeM.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;pointer-events:none;display:none;max-width:92vw;max-height:86vh;box-shadow:0 0 0 2px rgba(255,40,30,.6),0 0 40px rgba(0,0,0,.8)';
  hudM.style.boxShadow='0 0 0 1px #91e5eb88,0 6px 25px #0007';
  hudM.style.width=hudM.style.height='clamp(108px,16vh,152px)';
  hudM.style.opacity='.79';
  document.body.appendChild(hudM); document.body.appendChild(grandeM);
  let mappaAperta = false, mappaT = 0;
  const quartiere=document.createElement('div');
  quartiere.style.cssText='position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(50px + clamp(108px,16vh,152px));padding:4px 8px;color:#d4ffff;background:#061925bb;border-right:2px solid #6be8f6;letter-spacing:1px;font:600 11px Inconsolata,monospace;pointer-events:none;z-index:11;display:none';
  document.body.appendChild(quartiere);
  // sul telefono non c'e' la M: si tocca la mappina per aprire quella grande, e la grande per chiuderla (e la mappina e' piu' piccola: lo schermo e' stretto)
  if (telefonoF) {
    hudM.style.width = hudM.style.height = 'clamp(78px,11vh,98px)'; hudM.style.top = 'calc(56px + env(safe-area-inset-top, 0px))'; hudM.style.pointerEvents = 'auto'; hudM.style.touchAction = 'manipulation';
    grandeM.style.pointerEvents = 'auto'; grandeM.style.touchAction = 'manipulation';
    ['pointerdown', 'mousedown', 'touchstart'].forEach(t => {
      hudM.addEventListener(t, e => { e.stopPropagation(); if (t === 'pointerdown') { mappaAperta = !mappaAperta; grandeM.style.display = mappaAperta ? 'block' : 'none'; } });
      grandeM.addEventListener(t, e => { e.stopPropagation(); if (t === 'pointerdown') { mappaAperta = false; grandeM.style.display = 'none'; } });
    });
  }
  const yawCam = () => (ctx.viaggio && ctx.viaggio.st ? ctx.viaggio.st.yaw : 0);
  const disegnaHud = (cam, grande) => {
    const sotto = cam.x > FX - 100, P = sotto ? (piantaF = piantaF || disegnaPianta(FX0, FX1, FZ0, FZ1, FS, true)) : (piantaC = piantaC || disegnaPianta(MX0, MX1, MZ0, MZ1, MS, false));
    const x0 = sotto ? FX0 : MX0, z0 = sotto ? FZ0 : MZ0, s = sotto ? FS : MS, yaw = yawCam();
    const vivi = O.nemici.filter(n => !n.morto && !n.lontana);
    if (!grande) {
      if(!telefonoF){
        let distanza=Infinity,nome='';
        for(const [via,x,z] of NOMI){const d=(cam.x-x)**2+(cam.z-z)**2;if(d<distanza){distanza=d;nome=via}}
        const testo=sotto?'FOGNE':nome.toUpperCase();
        if(quartiere.textContent!==testo)quartiere.textContent=testo;
        quartiere.style.display=hudM.style.display;
      }
      const f = hudM.getContext('2d'), R = 92, zoom = sotto ? 1.4 : 2.2;
      f.clearRect(0, 0, 184, 184); f.save(); f.beginPath(); f.arc(R, R, R - 1, 0, 7); f.clip(); f.fillStyle = '#080406'; f.fillRect(0, 0, 184, 184);
      f.translate(R, R); f.rotate(yaw); f.scale(zoom / s, zoom / s); f.translate(-(cam.x - x0) * s, -(cam.z - z0) * s); f.globalAlpha = 0.92; f.drawImage(P, 0, 0); f.globalAlpha = 1;
      // i tombini, le margherite vive vicine
      f.fillStyle = '#ffd24a'; TOMBINI.forEach(([tx, tz]) => { const X = ((sotto ? FX + tx : tx) - x0) * s, Z = (tz - z0) * s; f.beginPath(); f.arc(X, Z, 1.2 * s, 0, 7); f.fill(); });
      f.fillStyle = '#ff2a1a'; vivi.forEach(n => { const p = n.g.position; f.beginPath(); f.arc((p.x - x0) * s, (p.z - z0) * s, 0.9 * s, 0, 7); f.fill(); });
      LV && LV.segni(f, x0, z0, s, sotto, false);   // il lavoro: un rombo verde
      f.restore();
      // chi gioca: la freccia, sempre in su
      f.fillStyle = '#fff'; f.strokeStyle = '#ff2a1a'; f.lineWidth = 2; f.beginPath(); f.moveTo(R, R - 9); f.lineTo(R + 6, R + 7); f.lineTo(R, R + 3); f.lineTo(R - 6, R + 7); f.closePath(); f.fill(); f.stroke();
      // il nord: dove sta l'occhio
      f.fillStyle = '#98faff'; f.font = 'bold 19px Consolas,monospace'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('N', R + Math.sin(yaw) * (R - 12), R - Math.cos(yaw) * (R - 12));
      return;
    }
    const W = P.width, H = P.height, f = grandeM.getContext('2d'), GZ = 2; if (grandeM.width !== (W + 40) * GZ || grandeM.height !== (H + 70) * GZ) { grandeM.width = (W + 40) * GZ; grandeM.height = (H + 70) * GZ; grandeM.style.width = 'min(92vw, calc(84vh * ' + ((W + 40) / (H + 70)).toFixed(3) + '))'; } f.setTransform(GZ, 0, 0, GZ, 0, 0);
    f.fillStyle = 'rgba(8,4,6,.94)'; f.fillRect(0, 0, grandeM.width, grandeM.height); f.drawImage(P, 20, 50);
    f.fillStyle = '#ff3a2a'; f.font = 'bold 20px Consolas,monospace'; f.textAlign = 'left'; f.fillText(sotto ? 'LE FOGNE' : 'LA CITTÀ', 20, 32); f.fillStyle = 'rgba(240,230,220,.7)'; f.font = '13px Consolas,monospace'; f.fillText((telefonoF ? 'tocca per chiudere' : 'M chiude') + ' · gialli i tombini · rossi le margherite · il rombo verde è il lavoro', 160, 32);
    f.save(); f.translate(20, 50);
    f.fillStyle = '#ffd24a'; TOMBINI.forEach(([tx, tz]) => { f.beginPath(); f.arc(((sotto ? FX + tx : tx) - x0) * s, (tz - z0) * s, 4, 0, 7); f.fill(); });
    f.fillStyle = '#ff2a1a'; vivi.forEach(n => { const p = n.g.position; f.beginPath(); f.arc((p.x - x0) * s, (p.z - z0) * s, 3, 0, 7); f.fill(); });
    LV && LV.segni(f, x0, z0, s, sotto, true);
    if (!sotto) { f.font = 'italic 13px Georgia,serif'; f.textAlign = 'center'; NOMI.forEach(([t, x, z]) => { f.fillStyle = 'rgba(0,0,0,.7)'; f.fillText(t, (x - x0) * s + 1, (z - z0) * s + 1); f.fillStyle = '#f4e8dc'; f.fillText(t, (x - x0) * s, (z - z0) * s); }); }
    f.translate((cam.x - x0) * s, (cam.z - z0) * s); f.rotate(-yaw); f.fillStyle = '#fff'; f.strokeStyle = '#ff2a1a'; f.lineWidth = 2; f.beginPath(); f.moveTo(0, -11); f.lineTo(7, 8); f.lineTo(0, 4); f.lineTo(-7, 8); f.closePath(); f.fill(); f.stroke();
    f.restore();
  };
  /* i tasti del mondo fuori: spazio salta, F usa la cosa che hai davanti, M apre la mappa */
  const rayF2 = new THREE.Raycaster(), centro = new THREE.Vector2(0, 0);
  addEventListener('keydown', e => {
    if (A.stanza !== stanza || !ctx.viaggio || !ctx.viaggio.st.enabled) return;
    if (e.code === 'Space') { e.preventDefault(); if (saltoY <= 0.001 && !saltoV) { saltoV = 4.8; } }
    else if (e.code === 'KeyM') { mappaAperta = !mappaAperta; grandeM.style.display = mappaAperta ? 'block' : 'none'; }
    else if (e.code === 'KeyF') {
      if (candSp && !candSp.morto) { spegni(candSp); return; }
      rayF2.setFromCamera(centro, ctx.camera); rayF2.far = 4.5;
      const hit = rayF2.intersectObjects(interact.map(i => i.mesh), false)[0];
      const it = hit && interact.find(i => i.mesh === hit.object);
      if (it && it.action) it.action();
    }
  });
  corpiVivi = () => O.nemici.filter(n => !n.morto && !n.lontana && (n.stato === 'insegue' || n.stato === 'scatto' || n.stato === 'vaga' || n.stato === 'immobile' || n.stato === 'barcolla' || n.stato === 'saltella')).map(n => n.g.position).concat(banditi.filter(b => !b.morto).map(b => b.g.position));
  let fovPrima = 0, nearPrima = 0, nebbiaPrima = null, pupilla = 1, ammicca = 6, palpebra = 0, lampoT = 30 + r() * 30, lampo = 0, lampoSeq = 0, tvT0 = 0, syncT = 0, audioT = 0, sceltaT = 0, assegnaT = 0, assegnate = [], rinforzoT = 120;
  const ventoTarget = { v: 0.07 };

  /* GLI ABBELLIMENTI (abbellimenti.js): l'upscaling curato di tutta la mappa, solo da vedere */
  GI = giganti({ g, A, E, O, ctx, say, hi, terra, libero, dentro, colliders, impronte, stanza, MV, T, telefono: telefonoF, salto: () => saltoY, assedio: () => ass, robotCercano: () => ass.attiva || banditi.some(b => b.fuori && !b.morto && !b.vede && b.sparoT < -3) });
  window.__fuori.GI = GI;
  // A PEZZI: quello che e' solo sfondo si costruisce dopo che sei entrato, un pezzo per fotogramma
  setTimeout(async () => { for (const f of DOPO) { await new Promise(res => requestAnimationFrame(() => res())); try { await f(); } catch (e) { console.error(e); } } }, 1500);
  const AB = abbellisci({ g, hi, impronte, dentro, libero, terra, quotaSuolo, colliders, ostacoli, vista, CITTA, MERCATO, EDWARD, YE, TOMBINI, FX, PX, cantiere, scatola, cilindro, sposta, pulisci, MAT, T, nebbia, scene, porte: PORTE });
  const LP = luciVere(g, hi ? 4 : 2);
  /* I ROBOT DA LONTANO: erano sempre disegnati tutti, anche i 28 che dormono nei covi dei palazzi a 700 m (≈1300 chiamate
     di disegno per niente). Ora: i pezzi piccoli (dita, tasche, lacci, viti) solo da vicino, dove si vedono; quelli dei
     covi solo quando sei nei palazzi; quelli in strada fin dove la nebbia li lascia vedere. Non cambia quello che vedi. */
  const lodB = { t: 0 };
  // un pezzo di raggio r sparisce quando, a schermo pieno su un monitor alto 1080 px, sarebbe meno di 2 px (d > 690 r)
  const LOD_R = [0.05, 0.075, 0.11], LOD_D = hi ? [11,21,34] : [8,15,24];
  const pezziPiccoli = b => {
    if (b.lod0) return b.lod0;
    const tieni = new Set([b.sch, b.nucleo, ...(b.saccaParti || [])]), L = { liste: [[], [], []], liv: 0 };
    b.parti.forEach(me => { if (tieni.has(me) || !me.geometry) return; const ge = me.geometry; ge.boundingSphere || ge.computeBoundingSphere(); const rr = ge.boundingSphere.radius * Math.max(me.scale.x, me.scale.y, me.scale.z); const k = LOD_R.findIndex(x => rr < x); if (k >= 0) L.liste[k].push(me); });
    return (b.lod0 = L);
  };
  const lodBanditi = (dt, cam) => {
    lodB.t -= dt; if (lodB.t > 0) return; lodB.t = 0.2;
    const fd = scene.fog && scene.fog.density ? 2.4 / scene.fog.density : 900;   // oltre: la nebbia l'ha gia' mangiato
    for (const b of banditi) {
      if (!b.g.parent) continue;
      const d = Math.hypot(b.g.position.x - cam.x, b.g.position.z - cam.z);
      b.g.visible = b.covo && !b.fuori ? d < 45 : d < Math.min(fd,hi?70:55);
      const L = pezziPiccoli(b), liv = LOD_D.filter(x => d > x).length;   // 0: tutto; 1: via i pezzi sotto i 10 cm; 2: sotto i 15; 3: sotto i 22
      if (liv !== L.liv) { L.liv = liv; L.liste.forEach((l, k) => l.forEach(me => { me.visible = k >= liv; })); }
    }
  };
  /* LE ZONE: le fogne (a est) e gli interni dei palazzi (a ovest) stanno lontano dalla citta' apposta, e da fuori non si
     vedono mai (e da dentro non si vede fuori: la nebbia fitta e i muri). Ma si disegnavano lo stesso, sempre. Ora i pezzi
     fermi di ogni zona si disegnano solo quando ci sei (layers: per i colpi e la vista restano come prima). */
  const ZBOX = { fogna: [FX - 60, FX + 15, -16, 50], casa: [PX - 12, PX + 112, -12, 110] };
  const zonaDi = o => {
    const ge = o.geometry; let r = 0;
    if (ge) { ge.boundingSphere || ge.computeBoundingSphere(); if (!ge.boundingSphere) return null; V3z.copy(ge.boundingSphere.center).applyMatrix4(o.matrixWorld); r = ge.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); } else o.getWorldPosition(V3z);
    g.worldToLocal(V3z);
    for (const z in ZBOX) { const [x0, x1, z0, z1] = ZBOX[z]; if (V3z.x - r >= x0 && V3z.x + r <= x1 && V3z.z - r >= z0 && V3z.z + r <= z1) return z; }
    return 'strada';
  };
  const V3z = new THREE.Vector3(), zone = { fogna: [], casa: [], strada: [] }, esclusi = new Set();
  let zonaOra = null;
  const classifica = () => {
    g.updateMatrixWorld(true); zone.fogna = []; zone.casa = []; zone.strada = [];
    banditi.forEach(b => esclusi.add(b.g)); O.nemici.forEach(n => esclusi.add(n.g));
    for (const o of g.children) {
      if (o.isLight || o.frustumCulled === false || esclusi.has(o)) continue;
      const z = zonaDi(o); if (!z) continue;
      if (z === 'strada') { if (o.isMesh && !o.matrixAutoUpdate) zone.strada.push(o); continue; }   // della citta' si spengono solo le tessere fuse (ferme per costruzione)
      o.traverse(q => { if (q.isMesh || q.isSprite || q.isLine || q.isPoints) zone[z].push(q); });
    }
    zonaOra = null;
  };
  // Escludi i blocchi oltre la foschia. Non toccare l'IA né i collider.
  const distanze=new Map();
  let ultimoX=Infinity,ultimoZ=Infinity;
  function visibilitaStrada(cam){
    if(zonaOra!=='strada'||Math.hypot(cam.x-ultimoX,cam.z-ultimoZ)<3)return;
    ultimoX=cam.x;ultimoZ=cam.z;
    for(const o of zone.strada){
      let b=distanze.get(o);
      if(!b){
        o.geometry.computeBoundingBox();
        b=o.geometry.boundingBox.clone().applyMatrix4(o.matrix);distanze.set(o,b);
      }
      const dx=Math.max(0,b.min.x-cam.x,cam.x-b.max.x), dz=Math.max(0,b.min.z-cam.z,cam.z-b.max.z);
      const limite=o.userData.lontano?172:hi?118:87;
      if(dx*dx+dz*dz>limite*limite)o.layers.disable(0);else o.layers.enable(0);
    }
  }
  const zonaVista = luogo => {
    if (luogo === zonaOra) return; zonaOra = luogo; ultimoX=Infinity;
    for (const z in zone) zone[z].forEach(o => { if (z === luogo) o.layers.enable(0); else o.layers.disable(0); });
  };
  /* LE IMMAGINI IN ANTICIPO: la scheda video riceve un'immagine solo la prima volta che la vedi, e quel fotogramma scatta
     (girando l'angolo, entrando in una via nuova). Finito di costruire, le si manda tutte, due per fotogramma, mentre cammini */
  const comparse=folla(g,hi);
  const armaVista=ctx.camera.children.find(c=>c.name==='arma');
  let riparo=0;
  let daCaricare = [], ombraT = 0;
  const preparaImmagini = () => {
    const viste = new Set(), K = ['map', 'emissiveMap', 'bumpMap', 'roughnessMap', 'alphaMap', 'normalMap', 'metalnessMap', 'aoMap', 'lightMap'];
    const altrove = new Set([...zone.fogna, ...zone.casa]);   // le fogne e i palazzi no: sul telefono la memoria conta, e li' magari non ci vai
    g.traverse(o => { if (!o.material || altrove.has(o)) return; [].concat(o.material).forEach(m => K.forEach(k => { const t = m[k]; if (t && t.isTexture && !t.isVideoTexture && !t.isCubeTexture && (t.image || t.source?.data)) viste.add(t); })); });
    daCaricare = [...viste];
  };
  // finito di costruire a pezzi: le luci e le zone si contano, e i materiali nuovi passano subito dalla scheda video (non al primo sguardo, a scatti)
  DOPO.push(() => { LP.cerca(); classifica(); preparaImmagini(); if (g.visible && ctx.precompila) ctx.precompila(); });
  return {
    primaDisegno(camera){comparse.prima(camera,qui,O.nemici,banditi)},
    dopoDisegno:comparse.dopo,
    Y, group: g, interact, nodes, colliders, entry, libero: (x, z) => { const ok = liberoP(x, z); if (!ok && !liberoP(qui.x, qui.z) && dentro(x, z)) return true; return ok; },   // se per caso si e' gia' dentro qualcosa, si puo' uscire
    benvenuto: 'fuori. la guerra contro Dio è finita, e nessuno ha vinto. l\'occhio è a nord: non guardarlo troppo.',
    bounds: { x0: -195, x1: 66, z0: -50, z1: 80 },
    get suono() { return { pavimento: AB ? AB.pavimento(qui.x, qui.z) : 'asfalto' }; },   // i passi (suoni.js): su cosa cammini
    attiva(v) {
      const cam0 = ctx.camera;
      if (v) {
        nebbiaPrima = scene.fog; scene.fog = nebbia; eraFogna = 'strada'; volta.visible = true;
        // fuori la vista si allarga: si vede di piu' della citta' (e la mira la stringe)
        fovPrima = cam0.fov; cam0.fov = Math.max(cam0.fov, 76); nearPrima = cam0.near; cam0.near = 0.09; cam0.updateProjectionMatrix();   // il piano vicino piu' lontano: la profondita' basta anche per le fabbriche a 400 m (niente palazzi che sfarfallano)
        A.stanza = stanza; A.mostra(true); ventoSuono(true); accendi(true); occhioHud.style.display = 'block'; suonoPioggia(true); hudM.style.display = 'block'; MV.attiva(true); LV.attiva(true);
        // senza un'arma non si gioca: chi arriva qui a mani vuote trova la pistola
        if (!Object.values(A.armi).some(s2 => s2.presa)) setTimeout(() => { if (A.stanza === stanza && !A.arma) A.prendi('pistola'); }, 2200);
        say && setTimeout(() => say(telefonoF ? 'tocca dove vuoi sparare · ARMA cambia · PRESA afferra · la mano usa · tocca la mappa per aprirla' : 'tasto sinistro spara · tasto destro (o C) mira · R ricarica · 1 2 3 le armi · spazio salta · F usa · M la mappa · i tombini portano nelle fogne'), 6000);
      }
      else { quartiere.style.display='none'; if (ctx.renderer) ctx.renderer.shadowMap.autoUpdate = true; MV.attiva(false); LV.attiva(false); spegniEl.style.display = 'none'; assEl.style.display = 'none'; rumoreEl.style.display = 'none'; if (disco) fermaDisco(); scene.fog = nebbiaPrima; if (A.stanza === stanza) A.stanza = null; A.mostra(false); if (fovPrima) { cam0.fov = fovPrima; if (nearPrima) cam0.near = nearPrima; cam0.updateProjectionMatrix(); } ventoSuono(false); accendi(false); M.attiva(false); occhioHud.style.display = 'none'; suonoPioggia(false); hudM.style.display = 'none'; grandeM.style.display = 'none'; mappaAperta = false; luciFo.forEach(l => { l.intensity = 0; }); try { speechSynthesis.cancel(); } catch (e) { } }
    },
    update(t, dt, camera, renderer) {
      if (!g.visible) { if (renderer) renderer.shadowMap.autoUpdate = true; return; }
      const cam = P0.copy(camera.position); g.worldToLocal(cam);
      qui.x = cam.x; qui.z = cam.z;
      // il salto: spazio. Si sale e si ricade; i piedi tornano sempre sul terreno
      if (saltoV || saltoY > 0) { saltoV -= 13 * dt; saltoY += saltoV * dt; if (saltoY <= 0) { if (saltoV < -3) A.suono('tonfo', 0.35); saltoY = 0; saltoV = 0; } }
      const yTerra = Y + 1.6 + terra(cam.x, cam.z);
      camera.position.y = saltoY > 0 ? yTerra + saltoY : camera.position.y + (yTerra - camera.position.y) * Math.min(1, dt * 10);
      A.update(t, dt); E.update(dt);
      if(armaVista?.visible){
        const y=yawCam(), distanza=/fucile|carabina|mitra|lanciagranate/.test(A.arma)?.84:.51;
        const vicino=!libero(cam.x-Math.sin(y)*distanza,cam.z-Math.cos(y)*distanza);
        const vuole=vicino && !A.miraSu && A.stato==='pronta'?1:0;
        riparo+=(vuole-riparo)*(1-Math.exp(-dt*14));
        armaVista.rotation.x+=riparo*.59;
        armaVista.rotation.z+=riparo*.19;
        armaVista.position.z+=riparo*.045;
        armaVista.position.y-=riparo*.044;
      }else riparo=0;
      O.update(t, dt, cam, true);
      MV.update(t, dt, cam);
      LV.update(t, dt, cam);
      FE && FE.update(t, dt, cam);
      RV.update(t, dt, cam, (p, R, f) => A.esplodi(g.localToWorld(p.clone()), stanza, R, f));
      // le case: la lampada vera va nella casa dove sei; la prima volta che entri, qualche testa nascosta
      { const kc = CASE.length ? inCasa(cam.x, cam.z) : null; if (kc !== casaQui) { casaQui = kc; if (kc) { const L = lumiCase.find(o => o.casa === kc); if (L) { luceCasa.position.copy(L.p); luceCasa.intensity = kc.luce ? kc.luce.int : 5; luceCasa.color.setHex(kc.luce ? kc.luce.col : 0xffc080); } if (!kc.vista) { kc.vista = true; MV.lasciaTesta(kc.cx, kc.cz, 1 + ((Math.random() * 3) | 0)); say({ covo: 'un covo dei robot impazziti: schermi, cavi, i muri scritti fino al soffitto. fra le lattine, delle teste di margherita', casa: 'una casa. il letto è ancora fatto. qualcuno ha lasciato delle teste di margherita', bottega: 'una bottega. sotto il bancone, delle teste di margherita', officina: 'una vecchia officina. fra i bidoni, delle teste di margherita' }[kc.tipo]); } } else luceCasa.intensity = 0; } }
      occ.copy(cam); M.update(t, dt, occ);

      /* il sole: scende e risale piano, in dieci minuti; la luce cambia colore e forza */
      const k = 0.5 + 0.5 * Math.cos(t * Math.PI * 2 / 600), el = 0.06 + 0.13 * k;
      SOLE.set(-0.93 * Math.cos(el), Math.sin(el), 0.35 * Math.cos(el)).normalize(); cieloU.sunDir.value.copy(SOLE);
      ombraP.set(cam.x, 0, cam.z);
      if (ombraPasso) { ombraX.set(SOLE.z, 0, -SOLE.x).normalize(); ombraY.crossVectors(SOLE, ombraX); const u = Math.round(ombraP.dot(ombraX) / ombraPasso) * ombraPasso, v = Math.round(ombraP.dot(ombraY) / ombraPasso) * ombraPasso, w = ombraP.dot(SOLE); ombraP.copy(ombraX).multiplyScalar(u).addScaledVector(ombraY, v).addScaledVector(SOLE, w); }
      sole.target.position.copy(ombraP); sole.position.copy(ombraP).addScaledVector(SOLE, 90); sole.target.updateMatrixWorld();
      sole.color.copy(col1.setHex(0xff753d).lerp(col2.setHex(0xffbf89), k)); // quando suona tg0 si fa notte: piano, in qualche secondo, e piano torna il tramonto
      notteK += ((disco ? 1 : 0) - notteK) * Math.min(1, dt * 0.5); cieloU.notte.value = notteK;
      sole.intensity = (1.3 + 1.5 * k) * (1 - 0.88 * notteK);
      emi.intensity = (0.55 + 0.4 * k) * (1 - 0.55 * notteK) + lampo * 2.5; nebbia.color.setRGB(0.048, 0.164, 0.243).lerp(col2.setRGB(0.84, 0.39, 0.21), 0.06 + 0.12 * (1 - k)).multiplyScalar(0.92).lerp(col2.setRGB(0.05, 0.035, 0.07), notteK);
      veloM.color.copy(nebbia.color).multiplyScalar(1.15);   // il colore dell'orizzonte del cielo: cosi' le sagome lontane non sembrano ritagliate
      { const inF = !!(FE && FE.dentro(cam.x, cam.z)); inFab += ((inF ? 1 : 0) - inFab) * Math.min(1, dt * 3); emi.color.setHex(0x88c4ee).lerp(colFabC, inFab); emi.groundColor.setHex(0x48516a).lerp(colFabT, inFab); if (inFab > 0.01) { emi.intensity += (1.05 - emi.intensity) * inFab; sole.intensity *= 1 - 0.7 * inFab; } veloM.opacity = 0.38 * (1 - inFab); if (eraFogna === 'strada') scene.fog = inFab > 0.5 ? nebbiaE : nebbia; }   // nella fabbrica: buio, l'aria ferma
      AB.update(t, dt, cam, Math.max(1 - k, notteK));   // gli abbellimenti: il vento, le pozze, le finestre, la nebbia per zona
      // i lampi: due o tre colpi di luce nelle nuvole, poi il tuono
      lampoT -= dt; if (lampoT <= 0) { lampoT = 25 + Math.random() * 40; lampoSeq = 2 + (Math.random() * 2 | 0); tuono(0.2, 1 + Math.random() * 2); }
      if (lampoSeq > 0 && Math.random() < dt * 9) { lampo = 1; lampoSeq--; }
      lampo = Math.max(0, lampo - dt * 7); cieloU.lampo.value = lampo;
      /* il cielo e l'occhio ti seguono: l'occhio e' sempre la', a nord */
      volta.position.set(cam.x, -40, cam.z);
      fariS.forEach(s2 => { s2.material.opacity = Math.sin(t * 1.6 + s2.userData.f) > 0.2 ? 0.9 : 0.08; });
      cieloU.t.value = t;
      ammicca -= dt; if (ammicca <= 0) { palpebra = 0.35; ammicca = 5 + Math.random() * 9; } if (palpebra > 0) palpebra -= dt;
      cieloU.palpebra.value = palpebra > 0 ? Math.sin((0.35 - palpebra) / 0.35 * Math.PI) : 0;
      pupilla += (1 + Math.sin(t * 0.3) * 0.12 - pupilla) * dt * 0.8; cieloU.pupilla.value = pupilla;
      cieloU.guarda.value.set(Math.sin(t * 0.21) * 0.5 + Math.sin(t * 1.7) * 0.06, Math.sin(t * 0.13) * 0.25 - 0.2);
      const allarme = Math.max(M.livello(), faroSosp); cieloU.allarme.value += (allarme - cieloU.allarme.value) * dt * 2;
      // lo sguardo dell'occhio: un cerchio di luce pallida su di te, che si arrossa quando ti cercano
      sguardo.position.set(cam.x + OCCHIO.x * 120, OCCHIO.y * 120, cam.z + OCCHIO.z * 120); sguardo.target.position.set(cam.x, 0, cam.z); sguardo.target.updateMatrixWorld();
      sguardo.intensity = disco ? 0 : 0.7 + 0.4 * Math.sin(t * 0.4) + allarme * 4; sguardo.color.setHex(0xffe4cc).lerp(col2.setHex(0xff3a24), allarme);

      /* il faro del campanile: spazza la piazza; se ti prende, ti segue e chiama i droni (finche' la centralina non salta) */
      if (!faroSpento) {
      faroT += dt;
      const giroX = Math.sin(faroT * 0.21) * 13, giroZ = 2 + Math.sin(faroT * 0.29 + 1.3) * 13;
      if (faroSosp > 0.05) faroBersaglio.lerp(Vd.set(cam.x, 0, cam.z), Math.min(1, dt * 3)); else faroBersaglio.lerp(Vd.set(giroX, 0, giroZ), Math.min(1, dt * 1.5));
      faroLuce.target.position.copy(faroBersaglio); faroLuce.target.updateMatrixWorld();
      { Vd.copy(faroBersaglio).sub(FARO); const L = Vd.length(); Vd.divideScalar(L); faroCono.position.copy(FARO); faroCono.quaternion.setFromUnitVectors(Vs, Vd); const R2 = L * Math.tan(0.11); faroCono.scale.set(R2, L, R2); faroPozza.position.set(faroBersaglio.x, terra(faroBersaglio.x, faroBersaglio.z) + 0.04, faroBersaglio.z); faroPozza.scale.setScalar(R2 * 2.6); }
      const dFaro = Math.hypot(cam.x - faroBersaglio.x, cam.z - faroBersaglio.z);
      if (!detto.has('faro') && dFaro < 9 && cam.z > -15) { detto.add('faro'); say('dal campanile un faro spazza la piazza. se ti prende, arrivano i droni.'); }
      if (dFaro < 3.2 && cam.z > -15.5) { rayF.set(g.localToWorld(Vd.copy(FARO)), Vs.clone().copy(cam).sub(FARO).normalize()); rayF.far = FARO.distanceTo(cam) - 0.5; faroVisto = !rayF.intersectObjects(vista, false).length; } else faroVisto = false;
      faroSosp = faroVisto ? Math.min(1, faroSosp + dt * 1.4) : Math.max(0, faroSosp - dt * 0.35);
      faroAttesa -= dt; if (faroSosp >= 1 && faroAttesa <= 0) { faroAttesa = 25; M.chiamaDroni(cam.clone(), 2); }
      faroCono.material.opacity = (0.045 + faroSosp * 0.07) * Math.min(1, Math.max(0.2, (FARO.distanceTo(cam) - 4) / 10)); faroLuce.color.setHex(faroSosp > 0.3 ? 0xffb0a0 : 0xe8f0ff);
      }
      occhioHud.style.opacity = allarme > 0.05 ? Math.min(1, 0.3 + allarme) : 0; occhioHud.style.color = allarme >= 1 ? '#ff1a0a' : '#ff8a3a';

      /* i lampioni, i fuochi, le candele, lo schermo */
      const buio = 1.25 - k * 0.6 + notteK * 0.45;
      lampioni.forEach(L => { L.t -= dt; if (L.umore === 'morto') L.lv = Math.random() < 0.004 ? 0.8 : 0.02; else if (L.umore === 'sfarfalla') { if (L.t <= 0) { L.t = Math.random() < 0.3 ? 0.05 + Math.random() * 0.3 : 0.5 + Math.random() * 3; L.giu = !L.giu; } L.lv = L.giu ? (Math.random() < 0.4 ? 0.7 : 0.05) : 1; } else L.lv = 0.95 + Math.sin(t * 50 + L.pos.x) * 0.05; L.vm.emissiveIntensity = 2.3 * L.lv * buio; });
      assegnaT -= dt; if (assegnaT <= 0) { assegnaT = 0.5; assegnate = lampioni.filter(L => L.umore !== 'morto').sort((a2, b2) => a2.pos.distanceTo(cam) - b2.pos.distanceTo(cam)).slice(0, NL); assegnate.forEach((L, i) => { luciL[i].position.copy(L.pos).y -= 0.3; luciL[i].color.copy(L.colore); }); }
      assegnate.forEach((L, i) => { luciL[i].intensity = 11 * L.lv * buio; });
      fiamme.forEach(f => { const gk = f.grande ? 4 : 1; f.s.scale.set((0.45 + Math.sin(t * 9 + f.f) * 0.1) * gk, (0.85 + Math.sin(t * 13 + f.f * 2) * 0.2) * gk, 1); f.s.position.y = f.y0 + Math.sin(t * 7 + f.f) * 0.05; });
      fuochi.slice().sort((a2, b2) => a2.distanceTo(cam) - b2.distanceTo(cam)).slice(0, luceFuoco.length).forEach((p, i) => { luceFuoco[i].position.copy(p); luceFuoco[i].intensity = 9 + Math.sin(t * 17 + i) * 3 + Math.random() * 3; });
      if (Math.random() < dt * 4) { const p = fuochi[(Math.random() * fuochi.length) | 0]; E.emetti(p.clone(), new THREE.Vector3(0, 1, 0), 1, 1.0, COLORI.SCINTILLA, 0.5); }
      candele.forEach((c3, i) => { c3.scale.set(0.08, 0.15 + Math.sin(t * 11 + i) * 0.03, 1); }); luceCandele.intensity = 3.5 + Math.random() * 1.2;
      luceSchermo.color.setHSL(0.6 + Math.sin(t * 0.37) * 0.05, 0.22, 0.62); luceSchermo.intensity = schermoSpento ? 0 : (hi ? 18 : 14) + Math.sin(t * 3.1) * 5 + (Math.random() < 0.05 ? -14 : 0);
      tvT0 -= dt; if (tvT0 <= 0 && cam.z < -10) { tvT0 = 0.08; disturbo(t); }
      luceTV.intensity = 6 + Math.random() * 3;
      fumi.forEach(s2 => { const u = s2.userData; u.t = (u.t + dt * 0.03) % 1; s2.position.set(u.p.x + u.t * 20 + Math.sin(u.t * 5 + u.k) * 2, u.p.y + u.t * 32, u.p.z + u.t * 6); const sc = 5 + u.t * 18; s2.scale.set(sc, sc, 1); });
      { const a = pulv.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { a[i] += (Math.sin(t * 0.3 + i) * 0.15 + 0.25) * dt; a[i + 1] += Math.sin(t * 0.5 + i * 0.7) * 0.05 * dt - 0.03 * dt; if (Math.abs(a[i] - cam.x) > 25 || Math.abs(a[i + 2] - cam.z) > 25 || a[i + 1] < 0) { a[i] = cam.x + (Math.random() - 0.5) * 50; a[i + 1] = Math.random() * 14; a[i + 2] = cam.z + (Math.random() - 0.5) * 50; } } pulv.geometry.attributes.position.needsUpdate = true; }
      if(vento){
        const chiuso=cam.x>FX-100||cam.x<PX+200||!!casaQui||inFab>.5;
        const vicolo=Math.abs(cam.x)<3&&cam.z>19&&cam.z<43;
        vento.gn.gain.value+=((chiuso?.006:vicolo?.023:cam.x< -55?.075:.043)-vento.gn.gain.value)*dt*2;
        vento.f.frequency.value+=((chiuso?130:vicolo?275:475)-vento.f.frequency.value)*dt*2;
      }   // al belvedere il vento e' piu' forte

      /* il video: lo schermo grande sempre; gli altri video vanno agli schermi che vedi meglio (cartelloni, facciate, televisori) */
      if (renderer && acceso) {
        sceltaT -= dt;
        if (sceltaT <= 0) { sceltaT = 0.4; scegli(camera); }
        const visti = [];
        tuttiSlot.forEach(S => { const sc = S.schermo, ok = !!sc && posa(S, camera, renderer); S.div.style.display = ok ? 'block' : 'none'; if (sc) { sc.mesh.material = ok ? CHIAVE : sc.mat; if (ok) { fissa(sc); S.dist = sc.centro.distanceTo(camera.position); visti.push(S); } } });
        visti.sort((a2, b2) => b2.dist - a2.dist).forEach((S, i) => { S.div.style.zIndex = String(i + 1); });   // il piu' vicino sopra
        syncT -= dt; if (syncT <= 0) { syncT = 1.2; if (!disco) allinea(); }
        audioT -= dt; if (audioT <= 0 && gesto) { audioT = 0.5; if (disco || schermoSpento) comanda(capo, 'mute'); else { const dist = Math.min(Math.hypot(cam.x - SX, cam.z), Math.hypot(cam.x, cam.z + 36) + 12); comanda(capo, 'unMute'); comanda(capo, 'setVolume', [Math.round(Math.max(3, Math.min(100, 105 - dist * 2.4)))]); } }
      }
      rifT -= dt; if (rifT <= 0 && cam.x < FX - 100) { rifT = 0.1; disegnaRiserva(t); }

      /* la discoteca */
      // la canzone non parte piu' da sola: la compri dal robot e la metti tu quando sei nei guai (mondo.js)
      if (disco) {
        discoDur += dt; palla.position.set(cam.x + OCCHIO.x * 600, -40 + OCCHIO.y * 600, cam.z + OCCHIO.z * 600);
        raggiD.forEach((p2, i) => { p2.rotation.y += dt * (0.3 + (i % 3) * 0.15); p2.children[0].material.opacity = 0.06 + 0.06 * Math.max(0, Math.sin(t * 8.2 + i)); });
        luciD.forEach((l, i) => { const a2 = t * 1.3 + i * 2.1; l.position.set(cam.x + Math.cos(a2) * 7, 4, cam.z + Math.sin(a2) * 7); l.color.setHSL(((t * 0.2 + i / 3) % 1) * 0.7, 1, 0.55); l.intensity = 18 * (0.5 + 0.5 * Math.abs(Math.sin(t * 6.4 + i))); });
        if (canzone.ended || discoDur > 300 || (canzone.error && discoDur > 60)) fermaDisco();
      }

      /* il portellone dell'uscita: gira il volante, si apre, e si torna dentro */
      if (statoB) { const e = performance.now() / 1000 - t0B; volB.rotation.z = -Math.min(e, 1.4) * 3.2; const kk = Math.max(0, Math.min(1, (e - 1.5) / 1.6)); cardB.rotation.y = kk * kk * (3 - 2 * kk) * 1.8; spiaBM.emissive.set(kk > 0.5 ? 0xff2a1a : 0x2aff3a); if (e > 3.3 && statoB === 1) { statoB = 2; ctx.allaUscita ? ctx.allaUscita() : ctx.entra && ctx.entra('bunker'); } if (e > 7) { statoB = 0; cardB.rotation.y = 0; volB.rotation.z = 0; } }
      /* la storia, gli altoparlanti */
      if (cam.x > PX + 200) STORIA.forEach((s2, i) => { if (!detto.has(i) && s2.dove(cam.x, cam.z)) { detto.add(i); say(s2.testo); } });
      annT -= dt; if (annT <= 0 && gesto && !disco) { annT = 70 + Math.random() * 50; annuncia(cam); }

      /* le margherite morte spariscono; ogni tanto, in piazza, ne arriva un'altra */
      for (let i = O.nemici.length - 1; i >= 0; i--) { const n = O.nemici[i]; if (n.morto && n.sparisci <= 0) { g.remove(n.g); if (n.passeggino && n.passeggino.parent) n.passeggino.parent.remove(n.passeggino); O.nemici.splice(i, 1); } }
      // la piazza liberata (lo schermo spento, missioni.js): non arriva piu' nessuno
      rinforzoT -= dt; if (rinforzoT <= 0) { rinforzoT = 90; if (!LV.libero('schermo') && O.nemici.filter(n => !n.morto).length < (hi ? 10 : 6)) { const p = postoPiazza(); if (Math.hypot(p.x - cam.x, p.z - cam.z) > 14) O.nuova(semi++, p, 'vaga'); } }
      /* le fogne (luce, nebbia, suono) e i tombini: per ultimi, cosi' sotto terra il sole non entra */
      aggiornaFogna(t, dt, cam);
      /* la pioggia (sotto terra no), le insegne che si accendono e sfarfallano, la mappa */
      const sottoT = cam.x > FX - 100 || cam.x < PX + 200 || !!casaQui || inFab > 0.5;   // sotto terra o dentro una casa: niente pioggia, niente insegne
      pioggia.visible = !sottoT;
      if (!sottoT) { const a = pioP; for (let i = 0; i < NR; i++) { const o = i * 6, v = pioV[i] * dt; a[o + 1] -= v; a[o + 4] -= v; a[o] += 0.8 * dt; a[o + 3] += 0.8 * dt; if (a[o + 1] < 0 || Math.abs(a[o] - cam.x) > 22 || Math.abs(a[o + 2] - cam.z) > 22) { const y = a[o + 1] < 0 ? 18 + Math.random() * 4 : Math.random() * 22, x = cam.x + (Math.random() - 0.5) * 44, z = cam.z + (Math.random() - 0.5) * 44; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = x - 0.05; a[o + 4] = y + 0.55; a[o + 5] = z + 0.02; } } pioG.attributes.position.needsUpdate = true; }
      if (pioSuono) { pioSuono.gn.gain.value += ((sottoT ? 0.003 : 0.012) - pioSuono.gn.gain.value) * Math.min(1, dt * 2); pioSuono.lp.frequency.value = sottoT ? 600 : 3000; }   // la pioggia è un sottofondo, non un muro
      assegnaN -= dt;
      if (assegnaN <= 0) { assegnaN = 0.4; insegneVicine = sottoT ? [] : insegne.filter(s2 => Math.abs(s2.p.x - cam.x) < 26 && Math.abs(s2.p.z - cam.z) < 26).sort((a2, b2) => a2.p.distanceToSquared(cam) - b2.p.distanceToSquared(cam)).slice(0, NN); luciN.forEach((l, i) => { const s2 = insegneVicine[i]; if (s2) { l.position.copy(s2.p); l.color.copy(s2.col); } else l.intensity = 0; }); }
      const guasto = Math.sin(t * 2.3) > 0.85 || Math.random() < 0.03; neonG.opacity = guasto ? 0.12 + Math.random() * 0.25 : 1;
      insegneVicine.forEach((s2, i) => { luciN[i].intensity = (s2.g && guasto ? 0.5 : 7) * (0.95 + Math.sin(t * 60 + i) * 0.05); });
      mappaT -= dt; if (mappaT <= 0) { mappaT = 0.14; disegnaHud(cam, false); if (mappaAperta) disegnaHud(cam, true); }
      // le ombre del sole: un fotogramma si' e uno no (la mappa resta ferma nel mondo, il sole gira in dieci minuti: non si vede, e costava un terzo della scheda video)
      if (renderer) { const sm = renderer.shadowMap; sm.autoUpdate = false; ombraT-=dt; if(ombraT<=0){sm.needsUpdate=true;ombraT=.16;} }
      if (daCaricare.length && renderer && renderer.initTexture) for (let i = 0; i < 2 && daCaricare.length; i++) { try { renderer.initTexture(daCaricare.pop()); } catch (e) { } }

      aggiornaMorti(cam); lodBanditi(dt, cam); zonaVista(cam.x > FX - 100 ? 'fogna' : cam.x < PX + 200 ? 'casa' : 'strada');
      visibilitaStrada(cam);
      if(zonaOra!=='strada'&&sfiato)sibilo(t,0,0,8);
      if(zonaOra==='strada'){
        vistaCitta(cam,camera,g);
        atmosfera(t,cam,camera);
        for(let i=0;i<lampioni.length;i++){
          const l=lampioni[i];aloni.setColorAt(i,col1.copy(l.colore).multiplyScalar(Math.min(1,l.lv)));
        }
        aloni.instanceColor.needsUpdate=true;
      }
      LP.update(dt, cam, camera);   // per ultime: le luci vere prendono quello che il gioco ha appena deciso
    }
  };
  function avviaDisco() { disco = true; discoDur = 0; try { canzone.currentTime = 0; canzone.play().catch(() => { }); } catch (e) { } O.danza(true); palla.visible = true; cieloU.disco.value = 1; ballate(true); say && say('♪ la canzone · si fa notte. l\'occhio è diventato una palla da discoteca. le margherite ballano e non attaccano'); }
  function fermaDisco() { disco = false; discoT = 1800; try { canzone.pause(); } catch (e) { } O.danza(false); palla.visible = false; cieloU.disco.value = 0; luciD.forEach(l => { l.intensity = 0; }); ballate(false); }
}
