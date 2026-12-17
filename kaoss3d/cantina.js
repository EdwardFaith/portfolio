/* =========================================================
   LA STANZA DEL LIVE — sotto la sala di Radio KaOsS.
   Lo studio dove si trasmette: una stanza grande e abbandonata, i
   muri blu che si spellano, il pavimento bagnato, carte e cavi per
   terra. In fondo il telo verde, e il proiettore appeso al soffitto
   ci proietta sopra Radio KaOsS live, la pagina vera (proiezione.js).
   Il bancone col mixer, i microfoni sui bracci e il monitor; il
   tavolo coi piatti; la telecamera sul treppiede; la finestra con la
   notte blu (e qualcuno dietro). Le casse impilate, i conigli, le
   lumache, e la lampadina che non ha mai deciso se restare accesa.
     · il telo (o il proiettore): si entra in Radio KaOsS live
       (RadioKaoSs/index.html), col cabinato
     · il monitor del bancone: il gioco di Radio KaOsS (museo 2D)
   La stanza sta sotto terra (Y0): main.js spegne la sala quando si
   è qui sotto. Ci si arriva dalla porta della sala (portaRadio),
   con la schermata d'attesa come per le altre porte.
   ========================================================= */
import * as THREE from 'three';
import { canvas, toTex, rng } from '../stanza/tex.js';
import { panel, spray, FONT } from '../stanza/graffiti.js';
import { buildLumache } from './lumache.js?v=2';
import { coniglio } from './coniglio.js';
import { entraNelCabinato } from './cabinato.js?v=2';
import { proiezione } from './proiezione.js';

export const Y0 = -40;                       // il pavimento della cantina
export const CANTINA = { x0: -7, x1: 7, z0: -5.5, z1: 5.5, h: 4.2 };
const LIVE_URL = 'RadioKaoSs/index.html';
const GIOCO_URL = 'museo.html?stanza=kaoss';

/* ---------------- le texture dipinte ---------------- */

/* il muro: vernice blu che si spella, l'intonaco grigio sotto, l'umido che cola */
function pareteBlu(seed) {
  const r = rng(seed), W = 1024, H = 512, c = canvas(W, H), f = c.getContext('2d');
  const gr = f.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1c2633'); gr.addColorStop(0.45, '#2a3a4e'); gr.addColorStop(1, '#18202c');
  f.fillStyle = gr; f.fillRect(0, 0, W, H);
  for (let i = 0; i < 130; i++) { f.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.14})`; f.beginPath(); f.ellipse(r() * W, r() * H, 14 + r() * 90, 10 + r() * 60, r() * 3, 0, 7); f.fill(); }
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(120,150,190,${0.03 + r() * 0.07})`; f.beginPath(); f.ellipse(r() * W, r() * H, 10 + r() * 60, 8 + r() * 40, r() * 3, 0, 7); f.fill(); }
  // la vernice che si stacca: sotto l'intonaco grigio, col bordo chiaro della pittura sollevata
  for (let i = 0; i < 30; i++) {
    const cx = r() * W, cy = r() * H, rr = 6 + r() * 30, n = 9 + (r() * 5 | 0);
    f.beginPath();
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, d = rr * (0.45 + r() * 0.75); f[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d); }
    f.closePath();
    const v = 50 + r() * 22 | 0; f.fillStyle = `rgb(${v},${v + 2},${v + 6})`; f.fill();
    f.strokeStyle = 'rgba(160,185,210,0.25)'; f.lineWidth = 2; f.stroke();
    for (let k = 0; k < 14; k++) { f.fillStyle = `rgba(0,0,0,${r() * 0.3})`; f.fillRect(cx + (r() - 0.5) * rr, cy + (r() - 0.5) * rr * 0.8, 2, 2); }
  }
  // le colature dall'alto
  for (let i = 0; i < 46; i++) { const x = r() * W, len = 60 + r() * 380, g2 = f.createLinearGradient(0, 0, 0, len); g2.addColorStop(0, 'rgba(8,8,10,0.4)'); g2.addColorStop(1, 'rgba(8,8,10,0)'); f.fillStyle = g2; f.fillRect(x, 0, 2 + r() * 5, len); }
  // la ruggine (o peggio) che sale dal basso
  for (let i = 0; i < 18; i++) { const x = r() * W, len = 40 + r() * 200, g3 = f.createLinearGradient(0, H, 0, H - len); g3.addColorStop(0, `rgba(96,22,16,${0.2 + r() * 0.25})`); g3.addColorStop(1, 'rgba(96,22,16,0)'); f.fillStyle = g3; f.fillRect(x, H - len, 3 + r() * 14, len); }
  // gli schizzi neri
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(4,4,6,${0.3 + r() * 0.5})`; f.beginPath(); f.arc(r() * W, r() * H, 1 + r() * 4, 0, 7); f.fill(); }
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.05})` : `rgba(0,0,0,${r() * 0.08})`; f.fillRect(r() * W, r() * H, 1, 1); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* il pavimento: cemento bagnato, le macchie rossastre, le crepe */
function cementoBagnato(seed) {
  const r = rng(seed), S = 1024, c = canvas(S, S), f = c.getContext('2d');
  f.fillStyle = '#23262b'; f.fillRect(0, 0, S, S);
  for (let i = 0; i < 160; i++) { f.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.15})`; f.beginPath(); f.ellipse(r() * S, r() * S, 20 + r() * 110, 14 + r() * 80, r() * 3, 0, 7); f.fill(); }
  for (let i = 0; i < 50; i++) { f.fillStyle = `rgba(90,110,140,${0.04 + r() * 0.08})`; f.beginPath(); f.ellipse(r() * S, r() * S, 20 + r() * 90, 14 + r() * 60, r() * 3, 0, 7); f.fill(); }
  for (let i = 0; i < 22; i++) { f.fillStyle = `rgba(110,28,22,${0.12 + r() * 0.2})`; f.beginPath(); f.ellipse(r() * S, r() * S, 8 + r() * 50, 6 + r() * 30, r() * 3, 0, 7); f.fill(); }
  f.strokeStyle = 'rgba(0,0,0,0.55)'; f.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) { let x = r() * S, y = r() * S; f.beginPath(); f.moveTo(x, y); for (let k = 0; k < 10; k++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 50; f.lineTo(x, y); } f.stroke(); }
  for (let i = 0; i < 14000; i++) { f.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.05})` : `rgba(0,0,0,${r() * 0.1})`; f.fillRect(r() * S, r() * S, 1, 1); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* il telo verde: le pieghe verticali, piu' scuro in alto e ai bordi */
function telaVerde(seed) {
  const r = rng(seed), W = 512, H = 512, c = canvas(W, H), f = c.getContext('2d');
  f.fillStyle = '#35ac3d'; f.fillRect(0, 0, W, H);
  const fasi = [r() * 6, r() * 6, r() * 6];
  for (let x = 0; x < W; x++) {
    const v = Math.sin(x * 0.045 + fasi[0]) * 0.5 + Math.sin(x * 0.11 + fasi[1]) * 0.3 + Math.sin(x * 0.27 + fasi[2]) * 0.2;
    f.fillStyle = v > 0 ? `rgba(220,255,210,${v * 0.08})` : `rgba(0,30,0,${-v * 0.16})`; f.fillRect(x, 0, 1, H);
  }
  const g = f.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(0,20,0,0.35)'); g.addColorStop(0.15, 'rgba(0,0,0,0)'); g.addColorStop(0.9, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,20,0,0.3)'); f.fillStyle = g; f.fillRect(0, 0, W, H);
  const g2 = f.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, 'rgba(0,20,0,0.3)'); g2.addColorStop(0.1, 'rgba(0,0,0,0)'); g2.addColorStop(0.9, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,20,0,0.3)'); f.fillStyle = g2; f.fillRect(0, 0, W, H);
  for (let i = 0; i < 5000; i++) { f.fillStyle = `rgba(0,0,0,${r() * 0.06})`; f.fillRect(r() * W, r() * H, 1, 1); }
  return toTex(c);
}

/* il legno dei tavoli: venature, graffi, cerchi di bicchiere */
function legnoVecchio(seed) {
  const r = rng(seed), W = 512, H = 256, c = canvas(W, H), f = c.getContext('2d');
  f.fillStyle = '#3e2a1c'; f.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) { const v = Math.sin(y * 0.09 + Math.sin(y * 0.013) * 4) * 0.5 + 0.5; f.fillStyle = `rgba(${20 + v * 40 | 0},${12 + v * 22 | 0},${6 + v * 10 | 0},0.5)`; f.fillRect(0, y, W, 1 + (r() * 2 | 0)); }
  f.strokeStyle = 'rgba(200,170,130,0.18)'; f.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H; f.beginPath(); f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 80, y + (r() - 0.5) * 8); f.stroke(); }
  for (let i = 0; i < 6; i++) { f.strokeStyle = `rgba(10,5,2,${0.2 + r() * 0.2})`; f.lineWidth = 3; f.beginPath(); f.arc(r() * W, r() * H, 14 + r() * 10, 0, 7); f.stroke(); }
  for (let i = 0; i < 3000; i++) { f.fillStyle = `rgba(0,0,0,${r() * 0.12})`; f.fillRect(r() * W, r() * H, 1, 1); }
  return toTex(c);
}

/* il piano di un mixer: le strisce dei canali, le fessure dei cursori, i led */
function pianoMixer(seed, canali) {
  const r = rng(seed), W = 1024, H = 512, c = canvas(W, H), f = c.getContext('2d');
  f.fillStyle = '#1a1b1e'; f.fillRect(0, 0, W, H);
  const cw = W / canali;
  for (let i = 0; i < canali; i++) {
    const x = i * cw;
    f.fillStyle = i % 2 ? '#1e2024' : '#202226'; f.fillRect(x + 2, 6, cw - 4, H - 12);
    f.fillStyle = '#050506'; f.fillRect(x + cw / 2 - 2, H * 0.52, 4, H * 0.42);   // la fessura del cursore
    for (let k = 0; k < 8; k++) { f.fillStyle = '#56585e'; f.fillRect(x + cw / 2 + 6, H * 0.54 + k * H * 0.05, 6, 1); }
    for (let k = 0; k < 6; k++) { const on = r() < 0.5; f.fillStyle = k > 4 ? (on ? '#ff3a2a' : '#401010') : k > 3 ? (on ? '#ffc13a' : '#403010') : (on ? '#3aff5a' : '#103a14'); f.beginPath(); f.arc(x + cw / 2, H * 0.47 - k * 9, 3, 0, 7); f.fill(); }
    f.fillStyle = '#8a8c92'; f.font = `11px ${FONT}`; f.textAlign = 'center'; f.fillText(String(i + 1), x + cw / 2, H - 2);
  }
  f.fillStyle = 'rgba(255,255,255,0.05)'; f.fillRect(0, 0, W, 4);
  return toTex(c);
}

/* un foglio per terra: righe scritte fitte, qualche macchia */
function foglio(seed) {
  const r = rng(seed), W = 256, H = 352, c = canvas(W, H), f = c.getContext('2d');
  f.fillStyle = '#d6d1c3'; f.fillRect(0, 0, W, H);
  f.fillStyle = '#2a2622';
  for (let y = 30; y < H - 20; y += 11) { let x = 20; while (x < W - 30) { const w = 6 + r() * 30; if (r() < 0.9) f.fillRect(x, y, w, 2); x += w + 5; } if (r() < 0.12) y += 10; }
  for (let i = 0; i < 4; i++) { f.fillStyle = `rgba(90,60,30,${0.1 + r() * 0.2})`; f.beginPath(); f.ellipse(r() * W, r() * H, 10 + r() * 40, 8 + r() * 30, r() * 3, 0, 7); f.fill(); }
  const g = f.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); f.fillStyle = g; f.fillRect(0, 0, W, H);
  return toTex(c);
}

/* una cassa acustica: legno nero, un woofer che pulsa e un tweeter */
function speaker(w, h, d, seed) {
  const g = new THREE.Group(), r = rng(seed);
  const wood = new THREE.MeshStandardMaterial({ color: 0x15110e, roughness: 0.8 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); box.position.y = h / 2; g.add(box);
  const grill = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 0.95 });
  const coneM = new THREE.MeshStandardMaterial({ color: 0x24201c, roughness: 0.6, metalness: 0.2 });
  const rw = Math.min(w, h) * 0.34;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rw, rw * 0.08, 8, 28), grill); ring.position.set(0, h * 0.38, d / 2 + 0.005); g.add(ring);
  const woofer = new THREE.Mesh(new THREE.ConeGeometry(rw * 0.95, rw * 0.35, 28, 1, true), coneM);
  woofer.rotation.x = -Math.PI / 2; woofer.position.set(0, h * 0.38, d / 2 - rw * 0.1); g.add(woofer);
  const dust = new THREE.Mesh(new THREE.SphereGeometry(rw * 0.18, 12, 8), coneM); dust.position.set(0, h * 0.38, d / 2 + 0.01); g.add(dust);
  const tw = new THREE.Mesh(new THREE.CircleGeometry(rw * 0.3, 18), new THREE.MeshStandardMaterial({ color: 0x3a3430, metalness: 0.5, roughness: 0.4 }));
  tw.position.set(0, h * 0.8, d / 2 + 0.003); g.add(tw);
  g.userData.woofer = woofer; g.userData.dust = dust; g.userData.phase = r() * 6;
  return g;
}

/* una cassa di legno, di quelle del latte */
function crate(seed) {
  const g = new THREE.Group(), r = rng(seed);
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.07, 0.35, 0.18 + r() * 0.06), roughness: 0.9 });
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.02), m); s.position.set(0, 0.06 + i * 0.11, 0.2); g.add(s); const s2 = s.clone(); s2.position.z = -0.2; g.add(s2); }
  [-0.3, 0.3].forEach(x => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.44, 0.42), m); s.position.set(x, 0.22, 0); g.add(s); });
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.42), m); bottom.position.y = 0.01; g.add(bottom);
  return g;
}

/* ---------------- piccoli attrezzi per costruire ---------------- */
const SU = new THREE.Vector3(0, 1, 0);
function box(par, w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); par.add(m); return m; }
// un tubo dritto da a a b (gambe, aste, bracci)
function asta(par, a, b, r, mat, seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, seg), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(SU, d.normalize()); par.add(m); return m;
}
// un cavo morbido che passa per i punti dati
function cavo(par, punti, r, mat) {
  const curva = new THREE.CatmullRomCurve3(punti.map(p => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(12, punti.length * 10), r, 5, false), mat); par.add(m); return m;
}

/* il microfono: corpo scuro, la griglia argentata, la sospensione elastica */
function microfono(M) {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.15, 16), M.nero); corpo.position.y = -0.03; g.add(corpo);
  const griglia = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.08, 16), M.griglia); griglia.position.y = 0.08; g.add(griglia);
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.griglia); cupola.position.y = 0.12; g.add(cupola);
  const anello = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.005, 6, 24), M.metallo); anello.rotation.x = Math.PI / 2; anello.position.y = 0.0; g.add(anello);
  const anello2 = anello.clone(); anello2.position.y = -0.07; g.add(anello2);
  return g;
}

/* LA PORTA DELLO STUDIO: la porta di Radio KaOsS live (nella sala) e quella per tornare (nella
   stanza del live). Una porta insonorizzata, imbottita e trapuntata, nel telaio d'acciaio con la
   ruggine; l'oblò che lascia intravedere il verde del telo; il maniglione; la lamiera in basso,
   graffiata; gli adesivi. Sopra, la scatola luminosa ON AIR che sfarfalla, col posto dove porta.
   Guarda +z: chi la usa la ruota verso la stanza. */
export function portaRadio(insegna) {
  const g = new THREE.Group();
  const W = 1.05, Hd = 2.2, T = 0.2;
  const r = rng(insegna.length * 31 + 7);
  // l'acciaio del telaio: grigio scuro, graffi chiari e ruggine
  const mc = canvas(256, 256), mf = mc.getContext('2d');
  mf.fillStyle = '#2b2e33'; mf.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { mf.fillStyle = `rgba(120,50,20,${0.1 + r() * 0.3})`; mf.beginPath(); mf.ellipse(r() * 256, r() * 256, 3 + r() * 16, 2 + r() * 10, r() * 3, 0, 7); mf.fill(); }
  mf.strokeStyle = 'rgba(200,205,215,0.25)'; for (let i = 0; i < 50; i++) { const x = r() * 256, y = r() * 256; mf.beginPath(); mf.moveTo(x, y); mf.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 6); mf.stroke(); }
  const acciaio = new THREE.MeshStandardMaterial({ map: toTex(mc), metalness: 0.65, roughness: 0.5 });
  [[-W / 2 - 0.07, 0.14], [W / 2 + 0.07, 0.14]].forEach(([x, w]) => box(g, w, Hd + 0.14, T, acciaio, x, (Hd + 0.14) / 2, 0));
  box(g, W + 0.28, 0.14, T, acciaio, 0, Hd + 0.07, 0);
  // i bulloni del telaio
  const bulloneG = new THREE.SphereGeometry(0.012, 8, 6), bulloneM = new THREE.MeshStandardMaterial({ color: 0x55585e, metalness: 0.8, roughness: 0.35 });
  for (let k = 0; k < 6; k++) [-W / 2 - 0.07, W / 2 + 0.07].forEach(x => { const b = new THREE.Mesh(bulloneG, bulloneM); b.position.set(x, 0.2 + k * 0.38, T / 2 + 0.004); g.add(b); });
  // il buio dietro, col verde del telo in fondo
  const buio = new THREE.Mesh(new THREE.PlaneGeometry(W, Hd), new THREE.MeshBasicMaterial({ color: 0x030405 })); buio.position.set(0, Hd / 2, -0.06); g.add(buio);
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.55, Hd * 0.55), new THREE.MeshBasicMaterial({ color: 0x0c3a12 })); fondo.position.set(0.12, Hd * 0.42, -0.055); g.add(fondo);
  // l'anta imbottita: similpelle color sangue scuro, trapuntata a rombi coi bottoni
  const qc = canvas(256, 512), qf = qc.getContext('2d');
  qf.fillStyle = '#3c1110'; qf.fillRect(0, 0, 256, 512);
  const passo = 64;
  for (let y = -passo; y < 512 + passo; y += passo) for (let x = -passo; x < 256 + passo; x += passo) {
    const cx = x + ((y / passo) % 2 ? passo / 2 : 0), gr = qf.createRadialGradient(cx, y, 4, cx, y, passo * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.25, 'rgba(110,40,36,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    qf.fillStyle = gr; qf.beginPath(); qf.moveTo(cx, y - passo / 2); qf.lineTo(cx + passo / 2, y); qf.lineTo(cx, y + passo / 2); qf.lineTo(cx - passo / 2, y); qf.closePath(); qf.fill();
  }
  for (let y = 0; y <= 512; y += passo / 2) for (let x = 0; x <= 256; x += passo / 2) if (((x + y) / (passo / 2)) % 2 === 0) { qf.fillStyle = '#120404'; qf.beginPath(); qf.arc(x, y, 4, 0, 7); qf.fill(); qf.fillStyle = 'rgba(255,200,190,0.25)'; qf.beginPath(); qf.arc(x - 1, y - 1, 1.5, 0, 7); qf.fill(); }
  for (let i = 0; i < 26; i++) { qf.strokeStyle = `rgba(230,200,190,${0.08 + r() * 0.15})`; qf.lineWidth = 1; const x = r() * 256, y = r() * 512; qf.beginPath(); qf.moveTo(x, y); qf.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 30); qf.stroke(); }   // i tagli nella similpelle
  const qTex = toTex(qc);
  const pelle = new THREE.MeshStandardMaterial({ map: qTex, bumpMap: qTex, bumpScale: 2.5, roughness: 0.55 });
  const bordo = new THREE.MeshStandardMaterial({ color: 0x1a0807, roughness: 0.7 });
  const cerniera = new THREE.Group(); cerniera.position.set(-W / 2, 0, 0.03); g.add(cerniera);
  const anta = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, Hd - 0.02, 0.08), [bordo, bordo, bordo, bordo, pelle, pelle]); anta.position.set(W / 2, Hd / 2, 0); cerniera.add(anta);
  // l'oblò: anello cromato, il vetro spesso e il verde dello studio dietro
  const cromo = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.9, roughness: 0.22 });
  const oblo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 32), cromo); oblo.position.set(W / 2, 1.62, 0.045); cerniera.add(oblo);
  const vetroM = new THREE.MeshStandardMaterial({ color: 0x07140a, emissive: 0x1d7a2a, emissiveIntensity: 0.55, roughness: 0.06, metalness: 0.2 });
  const vetro = new THREE.Mesh(new THREE.CircleGeometry(0.14, 32), vetroM); vetro.position.set(W / 2, 1.62, 0.042); cerniera.add(vetro);
  // il maniglione e la placca
  box(cerniera, 0.06, 0.22, 0.015, cromo, W - 0.13, 1.02, 0.045);
  asta(cerniera, [W - 0.13, 1.08, 0.05], [W - 0.13, 1.08, 0.1], 0.012, cromo);
  asta(cerniera, [W - 0.13, 1.08, 0.1], [W - 0.36, 1.08, 0.1], 0.014, cromo);
  // la lamiera in basso, graffiata dai calci
  const lc = canvas(256, 64), lf = lc.getContext('2d'); lf.fillStyle = '#7a7e86'; lf.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 120; i++) { lf.strokeStyle = `rgba(${r() < 0.5 ? '20,20,24' : '220,225,235'},${0.1 + r() * 0.3})`; const x = r() * 256, y = r() * 64; lf.beginPath(); lf.moveTo(x, y); lf.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 10); lf.stroke(); }
  box(cerniera, W - 0.08, 0.24, 0.01, new THREE.MeshStandardMaterial({ map: toTex(lc), metalness: 0.75, roughness: 0.4 }), W / 2, 0.15, 0.045);
  // gli adesivi della radio sull'anta
  const ad = canvas(256, 256), af = ad.getContext('2d');
  af.fillStyle = '#e9e3d2'; af.fillRect(18, 30, 220, 70); af.fillStyle = '#c4211c'; af.font = `bold 40px ${FONT}`; af.textAlign = 'center'; af.fillText('ON AIR', 128, 80);
  af.fillStyle = '#111'; af.beginPath(); af.arc(128, 175, 52, 0, 7); af.fill(); af.fillStyle = '#c4211c'; af.font = `bold 22px ${FONT}`; af.fillText('KAOSS', 128, 183);
  const adm = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshStandardMaterial({ map: toTex(ad), transparent: true, roughness: 0.5 }));
  adm.position.set(W * 0.36, 1.2, 0.05); adm.rotation.z = 0.08; cerniera.add(adm);
  const tc = canvas(256, 64), tf = tc.getContext('2d');
  tf.fillStyle = '#c4211c'; tf.fillRect(0, 0, 256, 64); tf.fillStyle = '#efe7d6'; tf.font = `bold 26px ${FONT}`; tf.textAlign = 'center'; tf.textBaseline = 'middle'; tf.fillText('STUDIO 13 · SILENZIO', 128, 33);
  const targa = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshStandardMaterial({ map: toTex(tc), roughness: 0.5, metalness: 0.2 }));
  targa.position.set(W / 2, 1.97, 0.046); cerniera.add(targa);
  cerniera.rotation.y = 0;   // chiusa: la porta di Radio KaOsS non lascia piu' vedere dentro
  buio.visible = false; fondo.visible = false;   // dietro una porta chiusa non si vede niente: non si disegna
  // la scatola luminosa sopra: ON AIR, e sotto dove porta la porta
  const c = canvas(512, 200), f = c.getContext('2d');
  f.fillStyle = '#1a0202'; f.fillRect(0, 0, 512, 200);
  f.textAlign = 'center'; f.textBaseline = 'middle';
  f.shadowColor = '#ff2a1a'; f.shadowBlur = 26; f.fillStyle = '#ff3020'; f.font = `bold 92px ${FONT}`; f.fillText('ON AIR', 256, 82); f.fillText('ON AIR', 256, 82);
  f.shadowBlur = 0; f.fillStyle = 'rgba(255,225,210,.55)'; f.fillText('ON AIR', 256, 82);
  f.fillStyle = '#ff7a5a'; f.font = `bold 34px ${FONT}`; f.fillText('radio kaoss · ' + insegna.toLowerCase(), 256, 160);
  f.strokeStyle = '#ff3020'; f.lineWidth = 5; f.strokeRect(10, 10, 492, 180);
  const neonM = new THREE.MeshBasicMaterial({ map: toTex(c), toneMapped: false });
  const scatola = box(g, 0.92, 0.38, 0.14, new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.5, metalness: 0.4 }), 0, Hd + 0.42, 0.02);
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.32), neonM); neon.position.set(0, Hd + 0.42, 0.095); g.add(neon);
  // il cavo che sale dalla scatola, fissato al muro
  cavo(g, [[0.4, Hd + 0.6, 0.0], [0.45, Hd + 0.8, -0.02], [0.5, Hd + 1.4, -0.03]], 0.008, new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6 }));
  const luce = new THREE.PointLight(0xff2a1a, 1.8, 3.2, 1.8); luce.position.set(0, Hd + 0.3, 0.5); g.add(luce);
  // ON AIR: ogni tanto la scatola sfarfalla
  neon.onBeforeRender = () => {
    const t = performance.now() / 1000, k = Math.sin(t * 17) > 0.96 || Math.sin(t * 0.9) > 0.992 ? 0.35 : 1;
    neonM.color.setScalar(k); luce.intensity = 1.8 * k;
  };
  g.traverse(o => { if (o.isMesh && !o.material.transparent && (o.material.isMeshStandardMaterial || Array.isArray(o.material))) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { neonM, luce, cerniera, pezzi: [anta, buio, fondo, scatola, neon, ...cerniera.children] };
  return g;
}

/* la porta di prima: la usano ancora le altre stanze (cucina, cinema, cameretta, hotel) per tornare */
/* LA PORTA DEL LIVE: un telaio scuro, l'anta socchiusa, il buio dietro,
   un'insegna rossa sopra. È la stessa nella sala (per entrare, tra gli
   spot e le canzoni) e nella stanza del live (per tornare). Guarda +z:
   chi la usa la ruota verso la stanza. */
export function portaLive(insegna) {
  const g = new THREE.Group();
  const W = 0.95, Hd = 2.12;
  const fm = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.6 });
  [[-W / 2 - 0.06, Hd / 2, 0.12, Hd + 0.12], [W / 2 + 0.06, Hd / 2, 0.12, Hd + 0.12]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), fm); m.position.set(x, y, 0); g.add(m); });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.24, 0.12, 0.16), fm); top.position.set(0, Hd + 0.06, 0); g.add(top);
  // il buio dietro, con un filo di rosso in fondo
  const buio = new THREE.Mesh(new THREE.PlaneGeometry(W, Hd), new THREE.MeshBasicMaterial({ color: 0x050101 })); buio.position.set(0, Hd / 2, -0.04); g.add(buio);
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.5, Hd * 0.5), new THREE.MeshBasicMaterial({ color: 0x3a0604 })); fondo.position.set(0.1, Hd * 0.35, -0.035); g.add(fondo);
  const cerniera = new THREE.Group(); cerniera.position.set(-W / 2, 0, 0.02); g.add(cerniera);
  const legno = new THREE.MeshStandardMaterial({ color: 0x3a1410, roughness: 0.7 });
  const anta = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, Hd - 0.02, 0.05), legno); anta.position.set(W / 2, Hd / 2, 0); cerniera.add(anta);
  [[0.6, 1.5], [0.6, 0.55]].forEach(([h, y]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, h, 0.014), new THREE.MeshStandardMaterial({ color: 0x2a0e0b, roughness: 0.75 })); p.position.set(W / 2, y, 0.03); cerniera.add(p); });
  const man = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: 0xb8a060, metalness: 0.8, roughness: 0.3 })); man.position.set(W - 0.1, 1.0, 0.055); cerniera.add(man);
  // gli adesivi della radio sull'anta
  const ad = canvas(256, 256), af = ad.getContext('2d');
  af.fillStyle = '#e9e3d2'; af.fillRect(18, 30, 220, 70); af.fillStyle = '#c4211c'; af.font = `bold 40px ${FONT}`; af.textAlign = 'center'; af.fillText('ON AIR', 128, 80);
  af.fillStyle = '#111'; af.beginPath(); af.arc(128, 175, 52, 0, 7); af.fill(); af.fillStyle = '#c4211c'; af.font = `bold 22px ${FONT}`; af.fillText('KAOSS', 128, 183);
  const adm = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ map: toTex(ad), transparent: true, roughness: 0.5 }));
  adm.position.set(W / 2, 1.45, 0.04); adm.rotation.z = 0.06; cerniera.add(adm);
  cerniera.rotation.y = -0.35;   // socchiusa: dentro si intravede il rosso
  // l'insegna sopra la porta
  const c = canvas(512, 128), f = c.getContext('2d');
  f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = `bold 64px ${FONT}`;
  f.shadowColor = '#ff2a1a'; f.shadowBlur = 28; f.fillStyle = '#ff2a1a'; f.fillText(insegna, 256, 66); f.fillText(insegna, 256, 66);
  f.shadowBlur = 0; f.fillStyle = 'rgba(255,230,220,.6)'; f.fillText(insegna, 256, 66);
  const neonM = new THREE.MeshBasicMaterial({ map: toTex(c), transparent: true, toneMapped: false, depthWrite: false });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), neonM); neon.position.set(0, Hd + 0.38, 0.06); g.add(neon);
  const luce = new THREE.PointLight(0xff2a1a, 1.6, 2.6, 1.8); luce.position.set(0, Hd + 0.3, 0.4); g.add(luce);
  g.traverse(o => { if (o.isMesh && !o.material.transparent && o.material.isMeshStandardMaterial) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { neonM, luce, cerniera, pezzi: [anta, buio, fondo, top, neon, ...cerniera.children] };
  return g;
}

export function buildCantina(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  const C = CANTINA, W = C.x1 - C.x0, D = C.z1 - C.z0, H = C.h;
  const g = new THREE.Group(); g.position.y = Y0; scene.add(g);
  const interact = [], colliders = [], nodes = [];
  const at = (x, y, z) => [x, Y0 + y, z];
  const N = (id, label, pos, look) => { const n = { id, label, view: view(at(...pos), at(...look)) }; nodes.push(n); return n; };
  // dove sta lo schermo: il telo verde in fondo, la proiezione al centro del telo
  const PX = -0.6, PY = 2.15, PZ = C.z0 + 0.52, PW = 4.0, PH = 2.25;
  const nIngresso = N('ingresso', 'l\'ingresso', [4.6, 1.65, 3.5], [PX, 1.9, PZ]);
  const nUscita = N('porta', 'la porta', [4.6, 1.6, 3.7], [4.6, 1.3, C.z1]);
  const nSchermo = N('schermo', 'lo schermo', [PX, 1.65, 0.2], [PX, 2.0, PZ]);
  const nBancone = N('bancone', 'il bancone', [0.7, 1.7, -0.1], [0.7, 1.0, -1.6]);
  const nPiatti = N('piatti', 'i piatti', [3.4, 1.7, 0.9], [4.9, 1.0, -1.0]);
  const nCasse = N('casse', 'le casse', [-4.8, 1.6, 2.2], [-7, 1.0, 2.2]);
  const nFinestra = N('finestra', 'la finestra', [-4.6, 1.65, 0.6], [-7, 2.1, 0.6]);

  /* materiali che tornano */
  const M = {
    nero: new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.45, metalness: 0.5 }),
    metallo: new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.4, metalness: 0.8 }),
    griglia: new THREE.MeshStandardMaterial({ color: 0x9a9ca2, roughness: 0.35, metalness: 0.9 }),
    gomma: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.65 }),
    plastica: new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.5, metalness: 0.2 })
  };

  /* ---- muri, pavimento, soffitto ---- */
  const wallT = pareteBlu(301); wallT.repeat.set(2, 1);
  const wallM = new THREE.MeshStandardMaterial({ map: wallT, bumpMap: wallT, bumpScale: 1.2, roughness: 0.92 });
  const wallTz = wallT.clone(); wallTz.repeat.set(1.6, 1); wallTz.needsUpdate = true;
  const wallMz = new THREE.MeshStandardMaterial({ map: wallTz, bumpMap: wallTz, bumpScale: 1.2, roughness: 0.92 });
  const floorT = cementoBagnato(302); floorT.repeat.set(3, 2.4);
  const floorM = new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.62, metalness: 0.12 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const ceilM = new THREE.MeshStandardMaterial({ map: floorT, color: 0x6a7280, roughness: 0.95 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; g.add(ceil);
  const wall = (w, x, z, ry, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, H), m); p.position.set(x, H / 2, z); p.rotation.y = ry; p.receiveShadow = true; g.add(p); return p; };
  wall(W, 0, C.z0, 0, wallM); wall(W, 0, C.z1, Math.PI, wallM); wall(D, C.x0, 0, Math.PI / 2, wallMz); wall(D, C.x1, 0, -Math.PI / 2, wallMz);
  // il battiscopa marcio e i tubi sul soffitto
  const zoccoloM = new THREE.MeshStandardMaterial({ color: 0x14181e, roughness: 0.8 });
  box(g, W, 0.12, 0.03, zoccoloM, 0, 0.06, C.z0 + 0.015); box(g, W, 0.12, 0.03, zoccoloM, 0, 0.06, C.z1 - 0.015);
  box(g, 0.03, 0.12, D, zoccoloM, C.x0 + 0.015, 0.06, 0); box(g, 0.03, 0.12, D, zoccoloM, C.x1 - 0.015, 0.06, 0);
  const tuboM = new THREE.MeshStandardMaterial({ color: 0x2e3238, metalness: 0.6, roughness: 0.5 });
  [-3.4, -3.0, 3.8].forEach((z, i) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.06 + i * 0.015, 0.06 + i * 0.015, W, 10), tuboM); t.rotation.z = Math.PI / 2; t.position.set(0, H - 0.18 - i * 0.05, z); g.add(t); });
  // il filo rosso che corre in alto sul muro di destra (come nel riferimento)
  cavo(g, [[C.x1 - 0.03, H - 0.3, C.z0 + 0.3], [C.x1 - 0.03, H - 0.42, -2.5], [C.x1 - 0.03, H - 0.35, 0.5], [C.x1 - 0.03, H - 0.5, 3]], 0.012, new THREE.MeshStandardMaterial({ color: 0x7a1410, roughness: 0.5 }));

  /* ---- la luce ----
     la lampadina che pende (l'unica luce "vera"), il proiettore, il riflesso verde del telo,
     la notte blu dalla finestra, il chiarore del bancone */
  const filo = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.1, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  filo.position.set(0.4, H - 0.55, 1.6); g.add(filo);
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb060, emissiveIntensity: 2.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), bulbM); bulb.position.set(0.4, H - 1.15, 1.6); g.add(bulb);
  const luce = new THREE.PointLight(0xffb878, 22, 13, 1.4); luce.position.copy(bulb.position); luce.position.y -= 0.06; luce.userData.prio = 3;
  if (hi) { luce.castShadow = true; luce.shadow.mapSize.set(1024, 1024); luce.shadow.bias = -0.004; }
  g.add(luce);
  g.add(new THREE.AmbientLight(0x1c2a40, 0.85));
  g.add(new THREE.HemisphereLight(0x3a5478, 0x0a0806, 0.55));
  const verde = new THREE.PointLight(0x3cff5a, 3.2, 8, 1.6); verde.position.set(PX, 1.4, PZ + 1.0); g.add(verde);

  /* ---- il telo verde in fondo, sui suoi stativi ---- */
  const TW = 5.8, TH = 3.65, TZ = C.z0 + 0.42;
  const teloG = new THREE.PlaneGeometry(TW, TH, 48, 6), tp = teloG.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i); tp.setZ(i, Math.sin(x * 3.1) * 0.025 + Math.sin(x * 7.3 + 1) * 0.01 - (y < -TH / 2 + 0.3 ? 0.04 : 0)); }
  teloG.computeVertexNormals();
  const teloT = telaVerde(310);
  const teloM = new THREE.MeshStandardMaterial({ map: teloT, emissive: 0xffffff, emissiveMap: teloT, emissiveIntensity: 0.16, roughness: 0.95 });
  const telo = new THREE.Mesh(teloG, teloM); telo.position.set(PX, 0.25 + TH / 2, TZ); telo.receiveShadow = true; g.add(telo);
  [-1, 1].forEach(s => {
    const x = PX + s * (TW / 2 + 0.08);
    asta(g, [x, 0.25, TZ], [x, 4.0, TZ], 0.018, M.metallo);
    [0, 2.1, 4.2].forEach(a => asta(g, [x, 0.3, TZ], [x + Math.cos(a) * 0.45, 0.0, TZ + Math.sin(a) * 0.45], 0.012, M.metallo));
    box(g, 0.07, 0.09, 0.07, M.nero, x, 4.0, TZ);
    box(g, 0.05, 0.12, 0.05, M.nero, PX + s * (TW / 2 - 0.15), 0.25 + TH + 0.02, TZ + 0.03);   // le pinze
  });
  asta(g, [PX - TW / 2 - 0.08, 3.95, TZ], [PX + TW / 2 + 0.08, 3.95, TZ], 0.016, M.metallo);
  colliders.push({ x: PX, z: TZ, w: TW + 0.8, d: 1.1 });

  /* ---- la proiezione: Radio KaOsS live, la pagina vera, sul telo ----
     finche' la pagina non arriva (o se il browser non ce la fa), il proiettore manda la sua
     schermata: RADIO KAOSS LIVE, in onda, con l'equalizzatore */
  const sc = canvas(1024, 576), sf = sc.getContext('2d');
  const sTex = toTex(sc);
  const schermoM = new THREE.MeshBasicMaterial({ map: sTex, toneMapped: false });
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), schermoM);
  schermo.position.set(PX, PY, PZ); g.add(schermo);
  const proietta = proiezione(ctx, schermo, PW, PH, LIVE_URL, { titolo: 'Radio KaOsS live' });
  const bars = new Array(32).fill(0);
  function disegnaSchermo(t) {
    const f = sf, w = 1024, h = 576;
    f.fillStyle = '#050608'; f.fillRect(0, 0, w, h);
    for (let i = 0; i < bars.length; i++) {
      const target = 0.2 + 0.8 * Math.abs(Math.sin(t * (1.3 + i * 0.17) + i) * Math.sin(t * 0.7 + i * 0.4));
      bars[i] += (target - bars[i]) * 0.25;
      const bw = w / bars.length, bh = bars[i] * h * 0.42;
      f.fillStyle = `rgba(196,33,28,${0.25 + bars[i] * 0.5})`; f.fillRect(i * bw + 3, h * 0.72 - bh, bw - 6, bh);
    }
    f.textAlign = 'center'; f.textBaseline = 'middle';
    f.fillStyle = '#efe7d6'; f.font = `bold 84px ${FONT}`; f.fillText('RADIO KAOSS LIVE', w / 2, 110);
    if (Math.floor(t * 1.4) % 2) { f.fillStyle = '#ff2a1a'; f.beginPath(); f.arc(w / 2 - 120, 196, 13, 0, 7); f.fill(); }
    f.fillStyle = '#ff6a5a'; f.font = `34px ${FONT}`; f.fillText('IN ONDA', w / 2 + 20, 198);
    f.fillStyle = '#b9ad98'; f.font = `28px ${FONT}`; f.fillText('tocca lo schermo: entra nella radio', w / 2, h - 70);
    f.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 4) f.fillRect(0, y, w, 2);
    const by = (t * 90) % (h + 80) - 40; f.fillStyle = 'rgba(255,255,255,.05)'; f.fillRect(0, by, w, 30);
    sTex.needsUpdate = true;
  }
  disegnaSchermo(0);
  // LIVE: ci si avvicina al telo e ci si entra dentro (kaoss3d/cabinato.js); INDIETRO riporta nella stanza
  function apri(src, titolo, mesh, vicino) { entraNelCabinato(ctx, { schermo: mesh, url: src, titolo, vicino }); }
  const live = () => apri(LIVE_URL, 'Radio KaOsS live', schermo, 2.4);
  interact.push({ mesh: schermo, label: 'Radio KaOsS live · entra nella radio', view: nSchermo.view, action: live });
  interact.push({ mesh: telo, label: 'il telo verde · Radio KaOsS live', view: nSchermo.view, action: live });

  /* ---- il proiettore appeso al soffitto, e il suo fascio ---- */
  const proG = new THREE.Group(); proG.position.set(PX, H - 0.5, 0.6); g.add(proG);
  asta(proG, [0, 0.08, 0], [0, 0.5, 0], 0.02, M.metallo);
  box(proG, 0.46, 0.16, 0.38, new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.5 }), 0, 0, 0);
  box(proG, 0.36, 0.012, 0.25, M.nero, 0, 0.085, 0.02);   // le prese d'aria
  const lente = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.07, 20), M.nero); lente.rotation.x = Math.PI / 2; lente.position.set(0.1, -0.01, -0.22); proG.add(lente);
  const vetroL = new THREE.Mesh(new THREE.CircleGeometry(0.048, 20), new THREE.MeshBasicMaterial({ color: 0xdde8ff, toneMapped: false })); vetroL.position.set(0.1, -0.01, -0.256); vetroL.rotation.y = Math.PI; proG.add(vetroL);
  const ledP = new THREE.Mesh(new THREE.CircleGeometry(0.008, 8), new THREE.MeshBasicMaterial({ color: 0x3aff5a, toneMapped: false })); ledP.position.set(-0.17, 0.0, 0.191); proG.add(ledP);
  cavo(g, [[PX - 0.15, H - 0.45, 0.75], [PX - 0.4, H - 0.25, 1.4], [PX - 0.6, H - 0.06, 2.6]], 0.008, M.gomma);
  interact.push(...proG.children.filter(m => m.isMesh).map(m => ({ mesh: m, label: 'il proiettore · Radio KaOsS live', view: nSchermo.view, action: live })));
  const L = new THREE.Vector3(PX + 0.1, H - 0.51, 0.6 - 0.26);
  const proLuce = new THREE.SpotLight(0xe6eeff, 34, 12, 0.42, 0.55, 1.3); proLuce.position.copy(L); proLuce.target.position.set(PX, PY, PZ); proLuce.userData.prio = 2;
  g.add(proLuce, proLuce.target);
  // il fascio: una piramide di luce dalla lente agli angoli della proiezione
  {
    const angoli = [[PX - PW / 2, PY + PH / 2], [PX + PW / 2, PY + PH / 2], [PX + PW / 2, PY - PH / 2], [PX - PW / 2, PY - PH / 2]];
    const pos = [], alfa = [];
    for (let i = 0; i < 4; i++) { const a = angoli[i], b = angoli[(i + 1) % 4]; pos.push(L.x, L.y, L.z, a[0], a[1], PZ + 0.02, b[0], b[1], PZ + 0.02); alfa.push(1, 0.25, 0.25); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('alfa', new THREE.Float32BufferAttribute(alfa, 1));
    const fm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { forza: { value: hi ? 0.07 : 0.05 } },
      vertexShader: 'attribute float alfa; varying float vA; void main(){ vA = alfa; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float forza; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.75,0.85,1.0) * forza * vA, 1.0); }'
    });
    g.add(new THREE.Mesh(fg, fm));
  }
  // la polvere che gira nel fascio
  let polvere = null;
  if (hi) {
    const n = 260, pp = new Float32Array(n * 3), R0 = rng(91);
    for (let i = 0; i < n; i++) { const k = R0(); pp[i * 3] = L.x + (PX - L.x) * k + (R0() - 0.5) * PW * k; pp[i * 3 + 1] = L.y + (PY - L.y) * k + (R0() - 0.5) * PH * k; pp[i * 3 + 2] = L.z + (PZ - L.z) * k; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    polvere = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbfd6ff, size: 0.014, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(polvere);
  }

  /* ---- le casse da studio appese ai lati del telo ---- */
  const casse = [];
  [[PX - TW / 2 - 1.1, -1], [PX + TW / 2 + 1.0, 1]].forEach(([x, s], i) => {
    const sp = speaker(0.62, 0.92, 0.45, 380 + i); sp.position.set(x, 2.35, C.z0 + 0.3); sp.rotation.y = -s * 0.12; g.add(sp); casse.push(sp);
    box(g, 0.08, 0.5, 0.3, M.metallo, x, 2.2, C.z0 + 0.15);   // la staffa
  });

  /* ---- il bancone della diretta ---- */
  const legnoT = legnoVecchio(320);
  const legnoM = new THREE.MeshStandardMaterial({ map: legnoT, roughness: 0.62 });
  const banco = new THREE.Group(); banco.position.set(0.7, 0, -1.6); g.add(banco);
  const BW = 3.2, BD = 0.95, BH = 0.94;
  box(banco, BW, 0.06, BD, legnoM, 0, BH, 0);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(banco, 0.08, BH - 0.03, 0.08, legnoM, sx * (BW / 2 - 0.08), (BH - 0.03) / 2, sz * (BD / 2 - 0.08)));
  box(banco, BW - 0.2, 0.05, 0.05, legnoM, 0, 0.25, -BD / 2 + 0.08);
  colliders.push({ x: 0.7, z: -1.6, w: BW + 0.1, d: BD + 0.1 });
  // il computer sotto il bancone, col led blu
  box(banco, 0.22, 0.46, 0.46, M.plastica, 1.25, 0.23, -0.05);
  box(banco, 0.01, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: 0x3a8aff, toneMapped: false }), 1.36, 0.4, 0.17);
  // il mixer grande, in mezzo: il piano inclinato con le strisce dei canali, il ponte con i vu-meter
  const mixT = pianoMixer(330, 16);
  const mixTop = new THREE.MeshStandardMaterial({ map: mixT, roughness: 0.55, metalness: 0.3 });
  const mixer = new THREE.Group(); mixer.position.set(0.05, BH + 0.03, 0.02); banco.add(mixer);
  box(mixer, 1.2, 0.1, 0.58, M.nero, 0, 0.05, 0);
  const piano = box(mixer, 1.16, 0.012, 0.56, M.nero, 0, 0.11, 0); piano.material = [M.nero, M.nero, mixTop, M.nero, M.nero, M.nero]; piano.rotation.x = 0.09;
  box(mixer, 1.2, 0.17, 0.1, M.nero, 0, 0.2, -0.27);   // il ponte
  // i vu-meter: ambra, con l'ago che balla
  const vc = canvas(256, 128), vf = vc.getContext('2d');
  { const gr = vf.createRadialGradient(128, 150, 20, 128, 120, 170); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(1, '#c47a1a'); vf.fillStyle = gr; vf.fillRect(0, 0, 256, 128);
    vf.strokeStyle = '#2a1a08'; vf.lineWidth = 2; vf.beginPath(); vf.arc(128, 150, 110, Math.PI * 1.2, Math.PI * 1.8); vf.stroke();
    for (let k = 0; k <= 10; k++) { const a = Math.PI * (1.2 + k * 0.06); vf.beginPath(); vf.moveTo(128 + Math.cos(a) * 110, 150 + Math.sin(a) * 110); vf.lineTo(128 + Math.cos(a) * (k > 7 ? 92 : 100), 150 + Math.sin(a) * (k > 7 ? 92 : 100)); vf.strokeStyle = k > 7 ? '#b01a10' : '#2a1a08'; vf.stroke(); }
    vf.fillStyle = '#2a1a08'; vf.font = `bold 22px ${FONT}`; vf.textAlign = 'center'; vf.fillText('VU', 128, 110); }
  const vuM = new THREE.MeshBasicMaterial({ map: toTex(vc), toneMapped: false, color: 0xd8c0a0 });
  const aghi = [];
  [-0.3, 0, 0.3].forEach(x => {
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), vuM); v.position.set(x, 0.21, -0.219); mixer.add(v);
    const perno = new THREE.Group(); perno.position.set(x, 0.165, -0.217); mixer.add(perno);
    const ago = new THREE.Mesh(new THREE.PlaneGeometry(0.003, 0.085), new THREE.MeshBasicMaterial({ color: 0x1a0a04 })); ago.position.y = 0.042; perno.add(ago); aghi.push(perno);
  });
  // i cursori e le manopole (tanti: un oggetto solo, ripetuto)
  {
    const capG = new THREE.BoxGeometry(0.022, 0.018, 0.032), caps = new THREE.InstancedMesh(capG, new THREE.MeshStandardMaterial({ roughness: 0.5 }), 18);
    const knobG = new THREE.CylinderGeometry(0.011, 0.013, 0.02, 10), knobs = new THREE.InstancedMesh(knobG, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.3 }), 16 * 4);
    const o = new THREE.Object3D(), col = new THREE.Color(), R2 = rng(333);
    for (let i = 0; i < 16; i++) {
      const x = -0.58 + (i + 0.5) * 1.16 / 16;
      o.position.set(x, 0.13 + 0.01, 0.06 + R2() * 0.16); o.rotation.set(0.09, 0, 0); o.updateMatrix(); caps.setMatrixAt(i, o.matrix);
      caps.setColorAt(i, col.set(i > 13 ? 0xc4211c : i % 4 === 0 ? 0xd8d4cc : 0x6a6c72));
      for (let k = 0; k < 4; k++) { o.position.set(x, 0.123 - (0.2 - k * 0.05) * 0.09 + 0.01, -0.2 + k * 0.055); o.updateMatrix(); knobs.setMatrixAt(i * 4 + k, o.matrix); knobs.setColorAt(i * 4 + k, col.set(k === 0 ? 0xc4211c : k === 1 ? 0x2a6ad8 : 0xb0b2b8)); }
    }
    [16, 17].forEach((n, j) => { o.position.set(0.45 + j * 0.06, 0.15, 0.2); o.updateMatrix(); caps.setMatrixAt(n, o.matrix); caps.setColorAt(n, col.set(0xc4211c)); });
    mixer.add(caps, knobs);
  }
  // i due mixer piccoli ai lati
  const mixT2 = pianoMixer(331, 8);
  const mixTop2 = new THREE.MeshStandardMaterial({ map: mixT2, roughness: 0.55, metalness: 0.3 });
  [[-1.05, 0.1, 0.12, 0.52], [1.2, 0.05, -0.1, 0.6]].forEach(([x, z, ry, w]) => { const m = box(banco, w, 0.08, 0.34, M.nero, x, BH + 0.07, z); m.material = [M.nero, M.nero, mixTop2, M.nero, M.nero, M.nero]; m.rotation.y = ry; });
  interact.push(...[piano, ...mixer.children.filter(m => m.isMesh)].map(m => ({ mesh: m, label: 'il mixer · i cursori sono tutti al massimo', view: nBancone.view, action: () => say('i cursori sono tutti al massimo. Qualcuno li ha incollati') })));
  // il monitor: le onde della registrazione. Toccalo: il gioco di Radio KaOsS
  const mc = canvas(512, 300), mf = mc.getContext('2d'), mTex = toTex(mc);
  const monM = new THREE.MeshBasicMaterial({ map: mTex, toneMapped: false, color: 0xcfd8e8 });
  const monitor = new THREE.Group(); monitor.position.set(1.25, BH + 0.03, -0.28); monitor.rotation.y = -0.18; banco.add(monitor);
  box(monitor, 0.2, 0.012, 0.16, M.nero, 0, 0.006, 0); box(monitor, 0.04, 0.2, 0.03, M.nero, 0, 0.1, -0.03);
  const monCorpo = box(monitor, 0.66, 0.42, 0.035, M.nero, 0, 0.42, 0);
  const monSchermo = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), monM); monSchermo.position.set(0, 0.42, 0.019); monitor.add(monSchermo);
  const onda = new Float32Array(120);
  function disegnaMonitor(t) {
    const f = mf, w = 512, h = 300;
    f.fillStyle = '#121822'; f.fillRect(0, 0, w, h);
    f.fillStyle = '#1e2838'; f.fillRect(0, 0, w, 26); f.fillStyle = '#9fb4d8'; f.font = `15px ${FONT}`; f.textAlign = 'left'; f.fillText('RADIO_KAOSS_LIVE.wav', 10, 18);
    if (Math.floor(t * 2) % 2) { f.fillStyle = '#ff2a1a'; f.beginPath(); f.arc(w - 60, 13, 6, 0, 7); f.fill(); } f.fillStyle = '#ff6a5a'; f.fillText('REC', w - 48, 18);
    for (let i = 0; i < onda.length - 1; i++) onda[i] = onda[i + 1];
    onda[onda.length - 1] = 0.15 + 0.85 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 2.3 + 1) * (0.6 + 0.4 * Math.sin(t * 0.7)));
    [[90, '#5a9aff'], [190, '#a8c8ff']].forEach(([cy, colore], k) => {
      f.fillStyle = colore;
      for (let i = 0; i < onda.length; i++) { const a = onda[(i + k * 17) % onda.length] * 42; f.fillRect(10 + i * 4.1, cy - a, 3, a * 2); }
      f.fillStyle = 'rgba(255,255,255,.15)'; f.fillRect(10, cy, w - 20, 1);
    });
    f.fillStyle = '#efe7d6'; f.fillRect(w * 0.78, 30, 2, h - 70);
    f.fillStyle = '#c4211c'; f.fillRect(0, h - 40, w, 40); f.fillStyle = '#efe7d6'; f.font = `bold 20px ${FONT}`; f.textAlign = 'center'; f.fillText('▶ IL GIOCO DI RADIO KAOSS', w / 2, h - 14);
    mTex.needsUpdate = true;
  }
  disegnaMonitor(0);
  const gioco = () => apri(GIOCO_URL, 'il gioco di Radio KaOsS', monSchermo, 0.7);
  [monSchermo, monCorpo].forEach(m => interact.push({ mesh: m, label: 'il monitor · il gioco di Radio KaOsS', view: nBancone.view, action: gioco }));
  // i microfoni sui bracci snodati (uno col filtro antipop), che guardano chi parla
  const micM = [];
  [[-0.95, -0.38, [-0.75, 1.72, -0.1], [-0.55, 1.42, 0.25], true], [0.3, -0.42, [0.2, 1.62, -0.05], [0.05, 1.38, 0.22], false], [1.55, -0.38, [1.4, 1.75, -0.1], [1.15, 1.45, 0.22], false]].forEach(([bx, bz, gomito, punta, pop], i) => {
    asta(banco, [bx, BH, bz], [bx, BH + 0.45, bz], 0.012, M.nero);
    box(banco, 0.06, 0.05, 0.06, M.metallo, bx, BH + 0.03, bz);
    const gm = [gomito[0], gomito[1], gomito[2]], pm = [punta[0], punta[1] + 0.12, punta[2]];
    asta(banco, [bx, BH + 0.45, bz], gm, 0.01, M.nero); asta(banco, gm, pm, 0.009, M.nero);
    asta(banco, [bx + 0.02, BH + 0.48, bz], [gm[0] + 0.02, gm[1] - 0.03, gm[2]], 0.003, M.griglia);   // la molla
    const mic = microfono(M); mic.position.set(punta[0], punta[1], punta[2]); mic.rotation.x = -0.35; mic.rotation.z = (i - 1) * 0.15; banco.add(mic); micM.push(mic);
    if (pop) {
      const pf = new THREE.Group(); pf.position.set(punta[0], punta[1] + 0.07, punta[2] + 0.13); banco.add(pf);
      pf.add(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.006, 6, 28), M.nero));
      pf.add(new THREE.Mesh(new THREE.CircleGeometry(0.075, 28), new THREE.MeshStandardMaterial({ color: 0x050505, transparent: true, opacity: 0.6, side: THREE.DoubleSide, roughness: 1 })));
      asta(banco, [punta[0], punta[1] + 0.07, punta[2] + 0.13 - 0.075], [gm[0], gm[1] - 0.1, gm[2]], 0.003, M.nero);
    }
    cavo(banco, [[punta[0], punta[1] - 0.1, punta[2]], [gm[0], gm[1] - 0.2, gm[2] + 0.04], [bx, BH + 0.2, bz + 0.03], [bx + 0.05, BH + 0.02, bz + 0.1]], 0.004, M.gomma);
  });
  micM.forEach(m => m.children.forEach(p => interact.push({ mesh: p, label: 'il microfono · in onda', view: nBancone.view, action: () => say('il microfono è aperto. Respira piano') })));
  // le cuffie appese al bordo del bancone
  const cuffie = (par, x, y, z, ry) => {
    const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry; par.add(c);
    const arco = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.011, 6, 18, Math.PI), M.nero); c.add(arco);
    [-0.09, 0.09].forEach(px => { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.035, 16), M.plastica); cup.rotation.z = Math.PI / 2; cup.position.set(px, -0.02, 0); c.add(cup); });
    return c;
  };
  cuffie(banco, -0.3, BH - 0.12, BD / 2 + 0.02, 0);
  box(banco, 0.03, 0.03, 0.05, M.metallo, -0.3, BH - 0.015, BD / 2 - 0.01);   // il gancio
  // i cavi che scendono dal bancone fino a terra, e corrono sul pavimento
  const gomma = M.gomma;
  [[-1.2, 0.2], [-0.6, 0.3], [0.1, 0.35], [0.6, 0.2], [1.1, 0.3]].forEach(([x, dz], i) => {
    cavo(banco, [[x, BH, BD / 2 - 0.05], [x + 0.05, BH - 0.25, BD / 2 + 0.06], [x + 0.1 * (i - 2), 0.35, BD / 2 + dz], [x + 0.25 * (i - 2), 0.012, BD / 2 + dz + 0.6], [x + 0.6 * (i - 2) - 0.4, 0.012, BD / 2 + dz + 1.4 + i * 0.2]], 0.007, gomma);
  });

  /* ---- il tavolo dei piatti ---- */
  const dj = new THREE.Group(); dj.position.set(4.9, 0, -1.1); dj.rotation.y = -0.5; g.add(dj);
  const DW = 2.4, DD = 0.9, DH = 0.96;
  box(dj, DW, 0.06, DD, legnoM, 0, DH, 0);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(dj, 0.08, DH - 0.03, 0.08, legnoM, sx * (DW / 2 - 0.08), (DH - 0.03) / 2, sz * (DD / 2 - 0.08)));
  box(dj, DW - 0.2, 0.04, DD - 0.2, legnoM, 0, 0.3, 0);
  colliders.push({ x: 4.9, z: -1.1, w: 2.3, d: 1.9 });
  const piatti = [];
  const vinileT = (() => { const c = canvas(256, 256), f = c.getContext('2d'); f.fillStyle = '#0a0a0b'; f.fillRect(0, 0, 256, 256); for (let r2 = 40; r2 < 126; r2 += 3) { f.strokeStyle = `rgba(255,255,255,${0.03 + (r2 % 9) * 0.006})`; f.beginPath(); f.arc(128, 128, r2, 0, 7); f.stroke(); } f.fillStyle = '#c4211c'; f.beginPath(); f.arc(128, 128, 38, 0, 7); f.fill(); f.fillStyle = '#efe7d6'; f.font = `bold 13px ${FONT}`; f.textAlign = 'center'; f.fillText('KAOSS', 128, 124); f.fillText('33', 128, 142); f.fillStyle = '#ddd'; f.beginPath(); f.arc(128, 128, 4, 0, 7); f.fill(); return toTex(c); })();
  const vinileM = new THREE.MeshStandardMaterial({ map: vinileT, roughness: 0.25, metalness: 0.1 });
  [-0.68, 0.68].forEach(x => {
    box(dj, 0.52, 0.1, 0.42, new THREE.MeshStandardMaterial({ color: 0x2c2e33, roughness: 0.35, metalness: 0.7 }), x, DH + 0.08, 0);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 40), vinileM); p.position.set(x - 0.05, DH + 0.14, 0); dj.add(p); piatti.push(p);
    asta(dj, [x + 0.2, DH + 0.15, -0.14], [x + 0.2, DH + 0.18, -0.14], 0.02, M.metallo);
    asta(dj, [x + 0.2, DH + 0.18, -0.14], [x + 0.02, DH + 0.165, 0.08], 0.005, M.griglia);
    box(dj, 0.02, 0.005, 0.14, M.nero, x + 0.22, DH + 0.135, 0.1);   // il pitch
    box(dj, 0.012, 0.012, 0.025, new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }), x - 0.22, DH + 0.135, 0.17);
  });
  { const m = box(dj, 0.3, 0.09, 0.4, M.nero, 0, DH + 0.075, 0); m.material = [M.nero, M.nero, mixTop2, M.nero, M.nero, M.nero]; }
  cuffie(dj, 0.0, DH + 0.15, 0.12, 0.3).rotation.x = -1.2;
  [-0.9, 0.2, 0.9].forEach((x, i) => cavo(dj, [[x, DH, -DD / 2 + 0.05], [x + 0.05, DH - 0.3, -DD / 2 - 0.05], [x + 0.2, 0.3, -DD / 2 + 0.1], [x - 0.3 + i * 0.3, 0.012, DD / 2 + 0.5]], 0.007, gomma));
  piatti.forEach(p => interact.push({ mesh: p, label: 'i piatti · girano da soli', view: nPiatti.view, action: () => say('i dischi girano da soli. Nessuno li ha messi su') }));

  /* ---- la telecamera sul treppiede, con la lucina rossa ---- */
  const tri = new THREE.Group(); tri.position.set(5.9, 0, -3.7); g.add(tri);
  [0, 2.1, 4.2].forEach(a => asta(tri, [0, 1.25, 0], [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5], 0.012, M.nero));
  asta(tri, [0, 1.2, 0], [0, 1.5, 0], 0.016, M.metallo);
  const cam = new THREE.Group(); cam.position.set(0, 1.58, 0); cam.rotation.y = Math.atan2(0.7 - 5.9, -1.6 + 3.7) + Math.PI; tri.add(cam);
  box(cam, 0.14, 0.11, 0.22, M.nero, 0, 0, 0);
  const obb = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.12, 16), M.plastica); obb.rotation.x = Math.PI / 2; obb.position.set(0, 0, -0.16); cam.add(obb);
  box(cam, 0.06, 0.05, 0.08, M.nero, 0, 0.08, 0.02);
  const tallyM = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
  box(cam, 0.016, 0.016, 0.01, tallyM, 0.05, 0.035, -0.112);
  colliders.push({ x: 5.9, z: -3.7, w: 1, d: 1 });
  cam.children.forEach(m => interact.push({ mesh: m, label: 'la telecamera · registra', view: nPiatti.view, action: () => say('la lucina è rossa: registra. Non si sa per chi') }));
  // l'asta del microfono nell'angolo
  { const a = new THREE.Group(); a.position.set(6.4, 0, -4.8); g.add(a);
    [0, 2.1, 4.2].forEach(k => asta(a, [0, 0.25, 0], [Math.cos(k) * 0.3, 0, Math.sin(k) * 0.3], 0.01, M.nero));
    asta(a, [0, 0.25, 0], [0, 1.55, 0], 0.012, M.nero); asta(a, [0, 1.55, 0], [-0.3, 1.9, 0.25], 0.01, M.nero);
    const m = microfono(M); m.position.set(-0.32, 1.92, 0.27); m.rotation.z = 0.6; m.scale.setScalar(0.9); a.add(m);
    colliders.push({ x: 6.4, z: -4.8, w: 0.7, d: 0.7 }); }

  /* ---- la finestra sul muro di sinistra: la notte blu, e qualcuno dietro ---- */
  const fin = new THREE.Group(); fin.position.set(C.x0 + 0.04, 0, 0.6); fin.rotation.y = Math.PI / 2; g.add(fin);
  const FW = 2.3, FH = 1.9, FY = 2.25;
  const fc = canvas(512, 420), ff = fc.getContext('2d');
  { const gr = ff.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, '#0e2848'); gr.addColorStop(0.6, '#2a5a8a'); gr.addColorStop(1, '#183a60'); ff.fillStyle = gr; ff.fillRect(0, 0, 512, 420);
    const lu = ff.createRadialGradient(150, 90, 5, 150, 90, 200); lu.addColorStop(0, 'rgba(200,225,255,0.7)'); lu.addColorStop(1, 'rgba(200,225,255,0)'); ff.fillStyle = lu; ff.fillRect(0, 0, 512, 420);
    // la sagoma dietro il vetro: testa e spalle, sfocate
    ff.filter = 'blur(6px)'; ff.fillStyle = 'rgba(4,10,20,0.85)'; ff.beginPath(); ff.ellipse(150, 205, 34, 44, 0, 0, 7); ff.fill(); ff.beginPath(); ff.ellipse(150, 330, 92, 80, 0, Math.PI, 0); ff.fill(); ff.fillRect(58, 330, 184, 90); ff.filter = 'none';
    const R3 = rng(77);
    for (let i = 0; i < 70; i++) { const x = R3() * 512; ff.strokeStyle = `rgba(10,20,30,${0.15 + R3() * 0.3})`; ff.lineWidth = 1 + R3() * 3; ff.beginPath(); ff.moveTo(x, R3() * 100); ff.lineTo(x + (R3() - 0.5) * 8, 200 + R3() * 220); ff.stroke(); }   // lo sporco che cola
    for (let i = 0; i < 40; i++) { ff.fillStyle = `rgba(220,235,255,${R3() * 0.2})`; ff.beginPath(); ff.arc(R3() * 512, R3() * 420, 1 + R3() * 3, 0, 7); ff.fill(); }   // le gocce
    ff.fillStyle = 'rgba(255,255,255,0.08)'; ff.fillRect(330, 40, 140, 220);   // il foglio attaccato al vetro
  }
  const finT = toTex(fc);
  const vetroF = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), new THREE.MeshStandardMaterial({ map: finT, emissive: 0xffffff, emissiveMap: finT, emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.1 }));
  vetroF.position.set(0, FY, 0); fin.add(vetroF);
  const telaioM = new THREE.MeshStandardMaterial({ color: 0x0f1318, roughness: 0.7, metalness: 0.3 });
  box(fin, FW + 0.2, 0.1, 0.12, telaioM, 0, FY + FH / 2 + 0.05, 0.02); box(fin, FW + 0.3, 0.08, 0.22, telaioM, 0, FY - FH / 2 - 0.04, 0.07);
  box(fin, 0.1, FH, 0.12, telaioM, -FW / 2 - 0.05, FY, 0.02); box(fin, 0.1, FH, 0.12, telaioM, FW / 2 + 0.05, FY, 0.02);
  box(fin, 0.05, FH, 0.06, telaioM, 0, FY, 0.02); box(fin, FW, 0.05, 0.06, telaioM, 0, FY + 0.25, 0.02);
  // sotto la finestra, il pannello di legno marcio
  box(fin, FW + 0.2, FY - FH / 2 - 0.1, 0.05, new THREE.MeshStandardMaterial({ map: legnoT, color: 0x3a4658, roughness: 0.9 }), 0, (FY - FH / 2 - 0.1) / 2, 0.02);
  interact.push({ mesh: vetroF, label: 'la finestra · c\'è qualcuno', view: nFinestra.view, action: () => say('dietro il vetro c\'è qualcuno. Ascolta anche lui') });
  const luna = new THREE.SpotLight(0x6f9cff, 46, 16, 0.62, 0.7, 1.3); luna.position.set(C.x0 - 1.5, 3.4, 0.6); luna.target.position.set(0.5, 0, 0.2);
  g.add(luna, luna.target);

  /* ---- lo sgabello ---- */
  { const s = new THREE.Group(); s.position.set(-3.6, 0, -1.4); g.add(s);
    const seduta = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.05, 20), legnoM); seduta.position.y = 0.62; s.add(seduta);
    [0, 2.1, 4.2].forEach(a => asta(s, [Math.cos(a) * 0.12, 0.6, Math.sin(a) * 0.12], [Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24], 0.018, legnoM));
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.01, 6, 20), legnoM); anello.rotation.x = Math.PI / 2; anello.position.y = 0.25; s.add(anello);
    colliders.push({ x: -3.6, z: -1.4, w: 0.5, d: 0.5 }); }

  /* ---- le casse acustiche, impilate negli angoli ---- */
  const pila = (x, z, ry, n, seed) => {
    let y = 0;
    for (let i = 0; i < n; i++) {
      const w = 0.62 - i * 0.06, h = 0.78 - i * 0.12, d = 0.48;
      const s = speaker(w, h, d, seed + i); s.position.set(x + (i % 2 ? 0.03 : 0), y, z); s.rotation.y = ry + (i % 2 ? 0.06 : -0.04); g.add(s); casse.push(s);
      y += h;
    }
    colliders.push({ x, z, w: 0.75, d: 0.65 });
    return y;
  };
  const tops = [];
  [[-6.55, -4.7, Math.PI / 4, 3], [-6.55, -3.6, Math.PI / 2, 2], [-6.55, 2.6, Math.PI / 2, 3], [-6.55, 3.7, Math.PI / 2, 2],
   [6.55, 1.6, -Math.PI / 2, 2], [6.55, 2.7, -Math.PI / 2, 3], [2.6, -5.0, 0, 2]].forEach(([x, z, ry, n], i) => {
    const y = pila(x, z, ry, n, 400 + i * 7);
    tops.push([x - 0.2, x + 0.2, z - 0.15, z + 0.15, y]);
  });
  // qualche cassa di legno, una sull'altra
  [[-5.4, 4.8, 0.3], [-4.8, 4.95, -0.2], [-5.1, 4.85, 0.1, 0.46]].forEach(([x, z, ry, y = 0], i) => { const c = crate(500 + i); c.position.set(x, y, z); c.rotation.y = ry; g.add(c); });
  colliders.push({ x: -5.1, z: 4.9, w: 1.4, d: 0.6 });
  interact.push(...casse.map(s => ({ mesh: s.children[0], label: 'le casse · fanno tremare la stanza', view: nCasse.view, action: () => say('le casse tremano anche quando la radio tace') })));

  /* ---- per terra: le pozzanghere, i fogli, una lattina, un sacchetto ---- */
  const R = rng(611);
  const pozzaM = new THREE.MeshStandardMaterial({ color: 0x060a12, roughness: 0.04, metalness: 0.4, transparent: true, opacity: 0.55, depthWrite: false });
  [[-2.6, 2.4, 1.1], [-1.2, -0.2, 0.8], [2.2, 1.9, 1.3], [-4.6, -2.4, 0.9], [3.8, 3.6, 0.7], [0.4, 3.2, 0.6]].forEach(([x, z, s], i) => {
    const pg = new THREE.CircleGeometry(s, 24), pp = pg.attributes.position;
    for (let k = 1; k < pp.count; k++) { const a = Math.atan2(pp.getY(k), pp.getX(k)), d = 0.7 + 0.3 * Math.sin(a * 3 + i) + 0.12 * Math.sin(a * 7); pp.setXY(k, Math.cos(a) * s * d, Math.sin(a) * s * d * 0.7); }
    const p = new THREE.Mesh(pg, pozzaM); p.rotation.x = -Math.PI / 2; p.rotation.z = R() * 3; p.position.set(x, 0.004, z); g.add(p);
  });
  const fogliM = [foglio(620), foglio(621)].map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide }));
  const fogliG = new THREE.PlaneGeometry(0.21, 0.29);
  for (let i = 0; i < (hi ? 22 : 12); i++) {
    let x, z, n = 0; do { x = C.x0 + 0.6 + R() * (W - 1.2); z = C.z0 + 1.2 + R() * (D - 1.8); n++; } while (n < 20 && colliders.some(c => Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2));
    const f = new THREE.Mesh(fogliG, fogliM[i % 2]); f.rotation.x = -Math.PI / 2 + (R() - 0.5) * 0.12; f.rotation.z = R() * 6.3; f.position.set(x, 0.006 + i * 0.0004, z); f.receiveShadow = true; g.add(f);
  }
  { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0x5a5e66, metalness: 0.8, roughness: 0.35 })); l.rotation.z = Math.PI / 2; l.rotation.y = 0.7; l.position.set(-3.2, 0.034, 1.4); g.add(l); }
  { const sg = new THREE.IcosahedronGeometry(0.16, 2), sp = sg.attributes.position, R4 = rng(5);
    for (let k = 0; k < sp.count; k++) sp.setXYZ(k, sp.getX(k) * (0.8 + R4() * 0.5), sp.getY(k) * (0.4 + R4() * 0.3), sp.getZ(k) * (0.8 + R4() * 0.5));
    sg.computeVertexNormals();
    const s = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xc8d0dc, roughness: 0.3, transparent: true, opacity: 0.7 })); s.position.set(-2.4, 0.06, 0.7); g.add(s);
    const s2 = s.clone(); s2.position.set(6.1, 0.06, 0.4); s2.scale.setScalar(1.3); g.add(s2); }
  { const nastro = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.02, 8, 18), new THREE.MeshStandardMaterial({ color: 0x8a8070, roughness: 0.6 })); nastro.rotation.x = Math.PI / 2; nastro.position.set(1.8, 0.02, 0.9); g.add(nastro); }

  /* ---- la porta per tornare nella sala (sul muro dietro, da dove si entra) ---- */
  const ritorno = portaRadio('SALA');
  ritorno.position.set(4.6, 0, C.z1 - 0.02); ritorno.rotation.y = Math.PI; g.add(ritorno);
  const torna = () => ctx.salire && ctx.salire();
  ritorno.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la porta · torna nella sala', view: nUscita.view, action: torna }); });

  /* ---- le scritte sui muri ---- */
  const nome = panel(5.2, 1.1, hi ? 200 : 110, (c, w, h, ppm) => spray(c, 'RADIO KAOSS', w / 2, h * 0.72, 0.62 * ppm, '#c9221d', 81, { align: 'center', rot: -0.02, drips: 6 }));
  nome.position.set(C.x1 - 0.02, 3.15, -1.8); nome.rotation.y = -Math.PI / 2; g.add(nome);
  const scritta = panel(3.0, 0.6, 300, (c, w, h, ppm) => spray(c, 'qui sotto si trasmette', w / 2, h * 0.7, 0.22 * ppm, '#e9e3d2', 77, { align: 'center', drips: 3 }));
  scritta.position.set(C.x0 + 0.02, 1.0, -3.0); scritta.rotation.y = Math.PI / 2; g.add(scritta);
  const scritta2 = panel(2.4, 0.5, 300, (c, w, h, ppm) => spray(c, 'non spegnere la luce', w / 2, h * 0.7, 0.18 * ppm, '#c9221d', 78, { align: 'center', drips: 2 }));
  scritta2.position.set(C.x1 - 0.02, 1.9, 3.8); scritta2.rotation.y = -Math.PI / 2; g.add(scritta2);

  /* ---- il chiarore del bancone: i vu-meter e il monitor ---- */
  const banLuce = new THREE.PointLight(0xffb878, 1.6, 3.2, 1.6); banLuce.position.set(0.8, 1.35, -1.25); g.add(banLuce);

  /* ---- i conigli: veri. Alcuni stanno sulle casse e ti guardano,
     altri vagano per terra a balzi, girando intorno alle cose ---- */
  const MANTI = ['bianco', 'agouti', 'nero', 'bianco', 'grigio', 'agouti', 'bianco', 'agouti', 'nero', 'bianco'];
  const seduti = [], vaganti = [];
  tops.slice(0, hi ? 4 : 2).forEach((t, i) => {
    const k = coniglio(700 + i, MANTI[i], 1.25);
    k.g.position.set((t[0] + t[1]) / 2, t[4], (t[2] + t[3]) / 2); k.g.rotation.y = R() * Math.PI * 2; g.add(k.g); seduti.push(k);
  });
  const liberoGiu = (x, z) => x > C.x0 + 0.4 && x < C.x1 - 0.4 && z > C.z0 + 0.5 && z < C.z1 - 0.5 && !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.2 && Math.abs(z - c.z) < c.d / 2 + 0.2);
  [[-2.6, -2.6], [-1.6, -3.4], [-3.4, 0.8], [-1.4, 1.4], [2.0, 1.2], [-0.4, 2.6], [1.2, 0.2], [-4.4, -0.6]].slice(0, hi ? 8 : 5).forEach(([x, z], i) => {
    const k = coniglio(720 + i, MANTI[(i + 2) % MANTI.length], 1.3 + R() * 0.25);
    k.g.position.set(x, 0, z); k.g.rotation.y = R() * Math.PI * 2; g.add(k.g); vaganti.push(k);
  });
  const areaGiu = { x0: C.x0 + 0.5, x1: C.x1 - 0.5, z0: C.z0 + 0.6, z1: C.z1 - 0.6 };

  /* ---- le lumache: per terra e sopra le casse ---- */
  const floorArea = [C.x0 + 0.5, C.x1 - 0.5, C.z0 + 0.5, C.z1 - 0.5, 0];
  const lumache = buildLumache(g, [floorArea, floorArea, floorArea, ...tops], hi ? 16 : 10, colliders);

  // le ombre: le cose grandi le fanno, tutte le prendono
  g.traverse(o => {
    if (!o.isMesh || o.material.transparent || o === floor) return;
    o.receiveShadow = true;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius > 0.08) o.castShadow = true;
  });

  const camL = new THREE.Vector3();
  let frame = 0;
  return {
    group: g, interact, colliders, nodes, entry: nIngresso.view,
    bounds: { x0: C.x0 + 0.35, x1: C.x1 - 0.35, z0: C.z0 + 0.35, z1: C.z1 - 0.35 },
    benvenuto: 'la stanza del live. Sul telo verde c\'è Radio KaOsS live',
    attiva(si) { proietta.accendi(si); },
    update(t, dt, cam0, renderer) {
      if (!g.visible) return;
      // la lampadina: quasi sempre accesa, ogni tanto ci ripensa
      const k = Math.sin(t * 23) > 0.93 || (Math.sin(t * 0.7) > 0.985) ? 0.15 + Math.random() * 0.3 : 0.92 + Math.random() * 0.08;
      luce.intensity = 22 * k; bulbM.emissiveIntensity = 2.2 * k;
      filo.rotation.z = Math.sin(t * 0.6) * 0.03; bulb.position.x = 0.4 + Math.sin(t * 0.6) * 0.013;
      verde.intensity = 3.0 + Math.sin(t * 3) * 0.4;
      // il proiettore trema appena (la lampada), e la polvere gira nel fascio
      proLuce.intensity = 34 * (0.96 + Math.random() * 0.04);
      if (polvere) { polvere.rotation.z = Math.sin(t * 0.05) * 0.01; polvere.position.y = Math.sin(t * 0.3) * 0.03; }
      // le casse pulsano a tempo, gli aghi dei vu-meter ballano
      const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.6)), 6);
      casse.forEach(s => { const p = 1 + beat * 0.12 * (0.6 + 0.4 * Math.sin(s.userData.phase)); s.userData.woofer.scale.set(1, p, 1); });
      aghi.forEach((a, i) => { a.rotation.z = 0.6 - (0.25 + beat * 0.6 + Math.sin(t * (5 + i)) * 0.12) * 1.1; });
      // i piatti girano a 33 giri, la lucina della telecamera lampeggia
      piatti.forEach((p, i) => { p.rotation.y -= dt * 3.46 * (i ? 1 : 0.98); });
      tallyM.color.setHex(Math.floor(t * 1.2) % 2 ? 0xff2a1a : 0x300604);
      // i conigli: quelli sulle casse ti guardano, gli altri vagano
      camL.copy(cam0.position); g.worldToLocal(camL);
      seduti.forEach(c => c.anima(t, dt, camL));
      vaganti.forEach(c => c.vaga(t, dt, liberoGiu, areaGiu, camL));
      lumache(t, dt);
      // la proiezione: la pagina vera sul telo; se non c'e' (ancora), la schermata del proiettore
      if (renderer) proietta.aggiorna(cam0, renderer, dt);
      frame++;
      if (!proietta.visibile && (frame & 1) === 0) disegnaSchermo(t);
      if (frame % 3 === 0) disegnaMonitor(t);
    }
  };
}
