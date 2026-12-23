/* =========================================================
   IL BUNKER — dietro il vault della hall (hotel.js).

   IL CORRIDOIO (z da 0 a -40): bunker-corridoio.js
   Una passerella chiusa sopra la piazza, fatta col motore della citta'
   (notte04/). A destra il vetro: dietro c'e' la citta', com'e' adesso.
   Niente armi: quelle stanno nel gioco.

   LA SALA DEGLI SCHERMI (z da -40 a -50)
   I monitor, i banchi, il cabinato di GODKILLER. In fondo il portellone
   per il mondo esterno (notte04/notte.js).

   Il mondo fuori e' un'altra zona: si carica solo quando ci arrivi.
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { FONT } from '../stanza/graffiti.js';
import { armeria } from './guerra.js';
import { creaCorridoio } from './bunker-corridoio.js?v=1';
import { entraNelCabinato } from './cabinato.js?v=2';

export const Y = -360;
const CW = 1.6, CL = 40, CH = 3.0;
const UW = 7.0, UZ0 = -40.4, UZ1 = -50.4, UH = 5.0;   // la sala degli schermi: 14 x 10, alta 5

let SC = 1;
function cv(w, h) { const c = canvas(w * SC, h * SC); if (SC !== 1) { try { const f = c.getContext('2d'); f && f.scale && f.scale(SC, SC); } catch (e) { } } return c; }

function lamiera(seed) {
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = '#34352f'; f.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(${90 + r() * 60 | 0},${40 + r() * 25 | 0},${14 + r() * 10 | 0},${0.15 + r() * 0.35})`; torn(f, r, r() * 512, r() * 512, 10 + r() * 70, 10 + r() * 60, 0.6, 22); f.fill(); }
  for (let i = 0; i < 40; i++) { const x = r() * 512, g = f.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(110,50,18,.5)'); g.addColorStop(1, 'rgba(110,50,18,0)'); f.fillStyle = g; f.fillRect(x, r() * 200, 2 + r() * 6, 200 + r() * 300); }
  f.strokeStyle = 'rgba(10,10,8,.85)'; f.lineWidth = 4; [0, 256, 512].forEach(x => { f.beginPath(); f.moveTo(x, 0); f.lineTo(x, 512); f.stroke(); }); [0, 170, 340, 512].forEach(y => { f.beginPath(); f.moveTo(0, y); f.lineTo(512, y); f.stroke(); });
  f.fillStyle = 'rgba(150,140,120,.7)'; for (let x = 12; x < 512; x += 28) [12, 158, 182, 328, 352, 500].forEach(y => { f.beginPath(); f.arc(x, y, 3, 0, 7); f.fill(); });
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; f.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}
function cementoBagnato(seed, rep) {
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d'), cr = cv(512, 512), fr = cr.getContext('2d');
  f.fillStyle = '#2c2d2a'; f.fillRect(0, 0, 512, 512); fr.fillStyle = '#b0b0b0'; fr.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) { f.fillStyle = `rgba(${15 + r() * 30 | 0},${15 + r() * 25 | 0},${12 + r() * 20 | 0},${0.2 + r() * 0.4})`; torn(f, r, r() * 512, r() * 512, 10 + r() * 80, 8 + r() * 60, 0.6, 24); f.fill(); }
  for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512, a = 20 + r() * 90, b = 10 + r() * 50; fr.fillStyle = 'rgba(10,10,10,.92)'; torn(fr, r, x, y, a, b, 0.5, 26); fr.fill(); f.fillStyle = 'rgba(5,6,6,.45)'; torn(f, r, x, y, a, b, 0.5, 26); f.fill(); }
  for (let i = 0; i < 14000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.12)'; f.fillRect(r() * 512, r() * 512, 2, 2); }
  return { map: toTex(c, true, rep), rough: toTex(cr, false, rep) };
}
function piastrelle(seed) {
  const r = rng(seed), c = cv(512, 512), f = c.getContext('2d');
  f.fillStyle = '#1a1a18'; f.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 32) { const v = 150 + r() * 40 | 0; f.fillStyle = r() < 0.05 ? '#3a3632' : `rgb(${v},${v - 4},${v - 12})`; f.fillRect(x + 2, y + 2, 28, 28); }
  for (let i = 0; i < 50; i++) { f.fillStyle = `rgba(${60 + r() * 40 | 0},${30 + r() * 20 | 0},10,${0.15 + r() * 0.35})`; torn(f, r, r() * 512, r() * 512, 10 + r() * 60, 10 + r() * 60, 0.6, 20); f.fill(); }
  for (let i = 0; i < 30; i++) { const x = r() * 512, g = f.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, 'rgba(40,10,8,.6)'); g.addColorStop(1, 'rgba(40,10,8,0)'); f.fillStyle = g; f.fillRect(x, 0, 2 + r() * 5, 120 + r() * 380); }
  f.strokeStyle = 'rgba(0,0,0,.6)'; for (let i = 0; i < 14; i++) { f.lineWidth = 1 + r(); f.beginPath(); let x = r() * 512, y = r() * 512; f.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; f.lineTo(x, y); } f.stroke(); }
  return toTex(c, true, [3, 1]);
}
function crt(f, t, righe) {
  f.fillStyle = '#0a1a14'; f.fillRect(0, 0, 256, 192);
  f.fillStyle = Math.sin(t * 9) > 0.92 ? '#ffb070' : '#ff7a3a'; f.shadowColor = '#ff6a2a'; f.shadowBlur = 10;
  f.font = `bold 36px ${FONT}`; f.textAlign = 'center';
  righe.forEach((riga, i) => f.fillText(riga, 128 + (Math.random() < 0.03 ? (Math.random() - 0.5) * 10 : 0), 82 + i * 42));
  f.shadowBlur = 0; f.fillStyle = 'rgba(0,0,0,.35)'; for (let y = (t * 30 | 0) % 3; y < 192; y += 3) f.fillRect(0, y, 256, 1);
  if (Math.sin(t * 2) > 0.6) { f.fillStyle = '#ff7a3a'; f.fillRect(40, 150, 14, 4); }
  const v = f.createRadialGradient(128, 96, 40, 128, 96, 160); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); f.fillStyle = v; f.fillRect(0, 0, 256, 192);
}

export async function buildBunker(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  SC = hi ? 1 : 0.5;
  const tick = () => new Promise(res => { requestAnimationFrame(() => res()); setTimeout(res, 60); });
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [], colliders = [], ostacoli = [];
  const at = (x, y, z) => [x, Y + y, z];
  const r = rng(3601);
  const A = armeria(ctx);

  /* ======================= IL CORRIDOIO ======================= */
  const piano = (w, h, m, x, y, z, rx, ry, dove) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx || 0, ry || 0, 0); dove.add(p); ostacoli.push(p); return p; };
  const lamSoff = new THREE.MeshStandardMaterial({ map: toTex(lamiera(3603), true, [1.5, 12]), roughness: 0.5, metalness: 0.5 });
  const tuboM = new THREE.MeshStandardMaterial({ map: toTex(lamiera(3606), true, [20, 1]), roughness: 0.55, metalness: 0.6, color: 0x8a7a6a });
  const K = await creaCorridoio(g, { hi, CW, CL, CH, UW, UH, LU: UZ0 - UZ1 });
  const vaultIn = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0x5a5c5e, metalness: 0.9, roughness: 0.4 })); vaultIn.rotation.x = Math.PI / 2; vaultIn.position.set(0, 1.4, 0.45); g.add(vaultIn);
  const luceV = new THREE.PointLight(0xd8e8ff, 5, 6, 1.5); luceV.position.set(0, 2.4, -1.4); g.add(luceV);
  interact.push({ mesh: vaultIn, label: 'il vault · torna nella hall', view: null, action: () => { ctx.allaVault ? ctx.allaVault() : ctx.entra && ctx.entra('codice'); } });
  colliders.push({ x: -1.28, z: -16.2, w: 0.7, d: 1.0 }, { x: -1.33, z: -36.9, w: 0.5, d: 0.9 }, { x: -1.2, z: -22.1, w: 0.6, d: 0.7 });   // il distributore, lo schedario, le casse
  await tick();

  /* ======================= LA SALA DEGLI SCHERMI (la camera d'uscita) =======================
     Una sala di controllo abbandonata, grande: banchi di console, una passerella in alto, cavi che
     pendono, e schermi ovunque — il muro di monitor, i terminali sui banchi, i monitor sopra le
     porte. Mostrano STAI ATTENTO, TI VEDONO, il corridoio visto dalle telecamere, l'occhio,
     il disturbo. La luce viene da loro, e da due neon freddi che sfarfallano. */
  const uscita = new THREE.Group(); g.add(uscita);
  const piM = new THREE.MeshStandardMaterial({ map: piastrelle(3620), roughness: 0.35 });
  const lamU = new THREE.MeshStandardMaterial({ map: toTex(lamiera(3623), true, [4, 1.5]), roughness: 0.5, metalness: 0.55 });
  const cbU = cementoBagnato(3621, [4, 3]);
  const pavU = new THREE.MeshStandardMaterial({ map: cbU.map, roughnessMap: cbU.rough, roughness: 1, metalness: 0.3, color: 0x8a8a86 });
  const LU = UZ0 - UZ1, ZC = (UZ0 + UZ1) / 2;
  piano(UW * 2, LU, pavU, 0, 0, ZC, -Math.PI / 2, 0, uscita);
  piano(UW * 2, LU, lamSoff, 0, UH, ZC, Math.PI / 2, 0, uscita);
  [-1, 1].forEach(k => { piano(LU, 1.6, piM, k * UW, 0.8, ZC, 0, -k * Math.PI / 2, uscita); piano(LU, UH - 1.6, lamU, k * UW, 1.6 + (UH - 1.6) / 2, ZC, 0, -k * Math.PI / 2, uscita); });
  [-1, 1].forEach(k => piano(UW - CW, UH, lamU, k * (CW + UW) / 2, UH / 2, UZ0, 0, Math.PI, uscita));
  piano(CW * 2, UH - CH, lamU, 0, (UH + CH) / 2, UZ0, 0, Math.PI, uscita);
  const PW = 1.5, PH = 2.7;
  [-1, 1].forEach(k => piano(UW - PW, UH, lamU, k * (PW + UW) / 2, UH / 2, UZ1, 0, 0, uscita));
  piano(PW * 2, UH - 3.1, lamU, 0, (UH + 3.1) / 2, UZ1, 0, 0, uscita);
  // i tubi e i cavi che pendono
  [[-5, UH - 0.3, 0.12], [-3.5, UH - 0.2, 0.08], [4.5, UH - 0.25, 0.1], [6, UH - 0.5, 0.15]].forEach(([x, y, rr]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, LU, 12), tuboM); t.rotation.x = Math.PI / 2; t.position.set(x, y, ZC); uscita.add(t); });
  const cavoM = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.6 });
  for (let i = 0; i < 14; i++) { const x0 = (r() - 0.5) * UW * 1.6, z0 = ZC + (r() - 0.5) * LU * 0.8, cad = 0.6 + r() * 2.2; const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x0, UH, z0), new THREE.Vector3(x0 + (r() - 0.5), UH - cad, z0 + (r() - 0.5)), new THREE.Vector3(x0 + (r() - 0.5) * 3, UH, z0 + (r() - 0.5) * 2)]); uscita.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.012 + r() * 0.015, 5), cavoM)); }
  // la passerella sul lato destro, con la scala
  const griM = new THREE.MeshStandardMaterial({ color: 0x3a3c3a, metalness: 0.8, roughness: 0.5 });
  const pass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, LU - 1), griM); pass.position.set(UW - 0.8, 2.7, ZC); uscita.add(pass);
  for (let z = UZ0 - 0.6; z > UZ1 + 0.6; z -= 1.2) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), griM); p.position.set(UW - 1.6, 3.2, z); uscita.add(p); }
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, LU - 1, 6), griM); ring.rotation.x = Math.PI / 2; ring.position.set(UW - 1.6, 3.7, ZC); uscita.add(ring);
  for (let i = 0; i < 10; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.3), griM); st.position.set(UW - 0.6, 0.27 * (i + 1), UZ0 - 0.6 - i * 0.28); uscita.add(st); }
  colliders.push({ x: UW - 0.6, z: UZ0 - 1.9, w: 1.3, d: 3.2 });

  // gli schermi: pochi quadri vivi, condivisi fra tanti monitor
  const QUADRI = [['STAI', 'ATTENTO'], ['TI', 'VEDONO'], 'neve', 'occhio', 'telecamera', ['NON DIVENTARE', 'TRASPARENTE']];
  const quadri = QUADRI.map((q, i) => { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const f = c.getContext('2d'); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return { q, c, f, tx, m: new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }) }; });
  const disegnaQuadro = (Q, t) => {
    const f = Q.f;
    if (Array.isArray(Q.q)) { crt(f, t, Q.q); }
    else if (Q.q === 'neve') { const im = f.createImageData(128, 96); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 200 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } f.putImageData(im, 0, 0); f.drawImage(Q.c, 0, 0, 128, 96, 0, 0, 256, 192); }
    else if (Q.q === 'occhio') { f.fillStyle = '#04040a'; f.fillRect(0, 0, 256, 192); f.fillStyle = '#d8d0d8'; f.beginPath(); f.ellipse(128, 96, 90, 42 * (Math.sin(t * 0.7) > 0.95 ? 0.1 : 1), 0, 0, 7); f.fill(); const gr = f.createRadialGradient(128 + Math.sin(t) * 10, 96, 4, 128, 96, 36); gr.addColorStop(0, '#000'); gr.addColorStop(0.35, '#0a0a0a'); gr.addColorStop(0.4, '#2a9aa0'); gr.addColorStop(1, '#4a2a6a'); f.fillStyle = gr; f.beginPath(); f.arc(128 + Math.sin(t) * 10, 96, 34, 0, 7); f.fill(); f.fillStyle = 'rgba(0,0,0,.3)'; for (let y = 0; y < 192; y += 3) f.fillRect(0, y, 256, 1); }
    else if (Q.q === 'telecamera') { f.fillStyle = '#0a0e0c'; f.fillRect(0, 0, 256, 192); f.strokeStyle = 'rgba(160,200,180,.6)'; f.lineWidth = 2; f.beginPath(); f.moveTo(0, 0); f.lineTo(110, 80); f.lineTo(146, 80); f.lineTo(256, 0); f.moveTo(0, 192); f.lineTo(110, 112); f.lineTo(146, 112); f.lineTo(256, 192); f.moveTo(110, 80); f.lineTo(110, 112); f.moveTo(146, 80); f.lineTo(146, 112); f.stroke(); f.fillStyle = 'rgba(200,240,220,.8)'; f.font = '12px monospace'; f.fillText('CAM 03 · CORRIDOIO', 8, 16); f.fillText(new Date(Date.now()).toLocaleTimeString(), 8, 184); if (Math.sin(t * 3) > 0) { f.fillStyle = '#e02a1a'; f.beginPath(); f.arc(244, 12, 5, 0, 7); f.fill(); } f.fillStyle = 'rgba(0,0,0,.35)'; for (let y = (t * 40 | 0) % 4; y < 192; y += 4) f.fillRect(0, y, 256, 1); }
    Q.tx.needsUpdate = true;
  };
  quadri.forEach(Q => disegnaQuadro(Q, 0));
  const casseM = new THREE.MeshStandardMaterial({ color: 0xa8a090, roughness: 0.6 }), casseM2 = new THREE.MeshStandardMaterial({ color: 0x4a4a46, roughness: 0.5 });
  const schermiU = [];
  const monitor = (x, y, z, ry, sz, k, dove = uscita) => {
    const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.y = ry; dove.add(m);
    const c = new THREE.Mesh(new RoundedBoxGeometry(sz * 1.25, sz, sz * 1.05, 2, 0.02), k % 3 === 0 ? casseM2 : casseM); c.position.z = -sz * 0.45; m.add(c);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sz * 1.05, sz * 0.8), quadri[k % quadri.length].m); s.position.z = 0.08 * sz + 0.005; m.add(s);
    schermiU.push(s); return m;
  };
  // il muro di monitor a sinistra: 6 per 3
  for (let rr2 = 0; rr2 < 3; rr2++) for (let cc = 0; cc < 6; cc++) monitor(-UW + 0.45, 1.75 + rr2 * 0.62, UZ0 - 2.2 - cc * 0.95, Math.PI / 2, 0.55, rr2 * 6 + cc + (cc % 2));
  const rackM = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.1, 6.2), casseM2); rackM.position.set(-UW + 0.25, 2.4, UZ0 - 4.6); uscita.add(rackM);
  colliders.push({ x: -UW + 0.4, z: UZ0 - 4.6, w: 0.8, d: 6.2 });
  // i banchi di console, due file, coi monitor, le tastiere, le sedie
  const bancoM = new THREE.MeshStandardMaterial({ color: 0x6a6a62, roughness: 0.7 });
  [[-2.4, ZC + 1.8], [1.6, ZC + 1.8], [-2.4, ZC - 2.2], [1.6, ZC - 2.2]].forEach(([x, z], bi) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.9, 0.9, 2, 0.03), bancoM); b.position.set(x, 0.45, z); uscita.add(b);
    const pann = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 0.5), casseM2); pann.position.set(x, 0.95, z - 0.15); pann.rotation.x = -0.5; uscita.add(pann);
    for (let i = 0; i < 12; i++) { const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: [0x2aff3a, 0xffb020, 0xff2a1a][(i + bi) % 3] })); led.position.set(x - 1.3 + i * 0.22, 1.0, z + 0.05); led.rotation.x = -0.5; uscita.add(led); }
    for (let i = 0; i < 2; i++) monitor(x - 0.7 + i * 1.4, 1.32, z - 0.15, 0, 0.5, bi * 2 + i + 2);
    const tast = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.18), casseM); tast.position.set(x + (bi % 2 ? 0.4 : -0.4), 0.92, z + 0.25); uscita.add(tast);
    colliders.push({ x, z, w: 3.2, d: 1.1 });
    // la sedia: a volte rovesciata
    const sed = new THREE.Group(); sed.position.set(x + (r() - 0.5), 0, z + 1.0); uscita.add(sed);
    const sM = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 });
    const seduta = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.08, 0.46, 2, 0.02), sM); seduta.position.y = 0.48; sed.add(seduta);
    const sch = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.5, 0.06, 2, 0.02), sM); sch.position.set(0, 0.78, 0.22); sed.add(sch);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), griM); col.position.y = 0.26; sed.add(col);
    for (let k = 0; k < 5; k++) { const z2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.28), griM); z2.rotation.y = k / 5 * Math.PI * 2; z2.position.set(Math.sin(k / 5 * Math.PI * 2) * 0.14, 0.05, Math.cos(k / 5 * Math.PI * 2) * 0.14); sed.add(z2); }
    if (bi % 2) { sed.rotation.set(Math.PI / 2, r() * 3, 0); sed.position.y = 0.25; }
    colliders.push({ x: sed.position.x, z: sed.position.z, w: bi % 2 ? 1.0 : 0.7, d: bi % 2 ? 1.0 : 0.7 });   // la sedia: non ci si passa dentro
  });
  // i monitor sopra le due porte, e il lettino con le cinghie
  for (let i = 0; i < 3; i++) monitor(-1.2 + i * 1.2, 3.6, UZ0 - 0.35, Math.PI, 0.6, i);
  for (let i = 0; i < 3; i++) monitor(-1.2 + i * 1.2, 3.55, UZ1 + 0.35, 0, 0.6, i + 3);
  const lettino = new THREE.Group(); lettino.position.set(-4.4, 0, ZC + 0.5); lettino.rotation.y = 0.3; uscita.add(lettino);
  const lM = new THREE.MeshStandardMaterial({ color: 0x8a8a80, metalness: 0.7, roughness: 0.4 });
  const mat = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.12, 2.0, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.8 })); mat.position.y = 0.8; lettino.add(mat);
  [[-0.35, -0.9], [0.35, -0.9], [-0.35, 0.9], [0.35, 0.9]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), lM); l.position.set(x, 0.37, z); lettino.add(l); });
  [-0.5, 0.1, 0.6].forEach(z => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.02, 0.07), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.7 })); c.position.set(0, 0.87, z); lettino.add(c); });
  colliders.push({ x: -4.4, z: ZC + 0.5, w: 1.2, d: 2.2 });
  // i fogli per terra
  const fogliM = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.95, side: THREE.DoubleSide });
  for (let i = 0; i < 40; i++) { const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), fogliM); f2.rotation.set(-Math.PI / 2, 0, r() * 6); f2.position.set((r() - 0.5) * UW * 1.7, 0.006 + i * 0.0003, ZC + (r() - 0.5) * LU * 0.85); f2.raycast = () => { }; uscita.add(f2); }
  // la luce: due neon freddi che sfarfallano, e il riverbero degli schermi
  const neonU = [];
  [-2.5, 2.5].forEach(x => { const m = new THREE.MeshStandardMaterial({ color: 0xe8fff0, emissive: 0xd0fff0, emissiveIntensity: 1.6, toneMapped: false }); const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), m); tb.rotation.x = Math.PI / 2; tb.position.set(x, UH - 0.12, ZC); uscita.add(tb); const l = new THREE.PointLight(0xd0ffe8, 7, 12, 1.4); l.position.set(x, UH - 0.5, ZC); uscita.add(l); neonU.push({ m, l, stato: 'on', t: 1 + r() * 4, lv: 1 }); });
  const riv = [[-UW + 1.4, 2.4, UZ0 - 4.6, 0x7ad8ff], [0, 1.6, ZC, 0x9affc8]].map(([x, y, z, c]) => { const l = new THREE.PointLight(c, 5, 9, 1.5); l.position.set(x, y, z); uscita.add(l); return l; });

  /* IL CABINATO DI GODKILLER: sotto la passerella, contro il muro di destra.
     Si tocca lo schermo e ci si entra dentro (kaoss3d/cabinato.js): GODKILLER — LA FORNACE,
     godkiller-fornace/fornace.html. Esc nel gioco mette in pausa, Esc di nuovo (o «esci ✕») e si torna qui. */
  const gkCab = new THREE.Group();
  const gkM = new THREE.MeshStandardMaterial({ color: 0x150708, roughness: 0.45, metalness: 0.3 });
  const gkLato = new THREE.Shape(); gkLato.moveTo(0, 0); gkLato.lineTo(0.78, 0); gkLato.lineTo(0.78, 1.0); gkLato.lineTo(0.56, 1.15); gkLato.lineTo(0.64, 1.88); gkLato.lineTo(0.2, 1.95); gkLato.lineTo(0, 1.95); gkLato.lineTo(0, 0);
  const gkLatoG = new THREE.ExtrudeGeometry(gkLato, { depth: 0.04, bevelEnabled: false });
  const gkLatoM = new THREE.MeshStandardMaterial({ color: 0x7a0c0c, roughness: 0.5, metalness: 0.2 });
  [-0.38, 0.34].forEach(x => { const s = new THREE.Mesh(gkLatoG, gkLatoM); s.rotation.y = -Math.PI / 2; s.position.set(x + 0.04, 0, -0.36); gkCab.add(s); });
  const gkCorpo = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.72), gkM); gkCorpo.position.set(0, 0.5, 0.02); gkCab.add(gkCorpo);
  const gkPann = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.3), new THREE.MeshStandardMaterial({ color: 0x220a0a, roughness: 0.6 })); gkPann.position.set(0, 1.04, 0.29); gkPann.rotation.x = -0.25; gkCab.add(gkPann);
  const gkStick = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc4211c, roughness: 0.3 })); gkStick.position.set(-0.13, 1.12, 0.29); gkCab.add(gkStick);
  [0.04, 0.12, 0.2].forEach(x => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.015, 16), new THREE.MeshStandardMaterial({ color: 0xe8e0cc })); b.position.set(x, 1.09, 0.29); b.rotation.x = -0.25; gkCab.add(b); });
  const gkSc = canvas(256, 192), gkF = gkSc.getContext('2d'), gkTx = toTex(gkSc);
  const gkSchermo = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), new THREE.MeshStandardMaterial({ map: gkTx, emissive: 0xffffff, emissiveMap: gkTx, emissiveIntensity: 0.55, roughness: 0.35 }));
  gkSchermo.position.set(0, 1.47, 0.2); gkSchermo.rotation.x = -0.12; gkCab.add(gkSchermo);
  const gkMc = canvas(512, 128), gkMf = gkMc.getContext('2d');
  gkMf.fillStyle = '#0a0203'; gkMf.fillRect(0, 0, 512, 128);
  gkMf.textAlign = 'center'; gkMf.font = `bold 64px ${FONT}`; gkMf.shadowColor = '#ff2a1a'; gkMf.shadowBlur = 18; gkMf.fillStyle = '#ff3b2a'; gkMf.fillText('GODKILLER', 256, 72);
  gkMf.shadowBlur = 0; gkMf.font = `22px ${FONT}`; gkMf.fillStyle = '#e8d8c0'; gkMf.fillText('la fornace', 256, 108);
  for (let i = 0; i < 9; i++) { gkMf.fillStyle = 'rgba(140,0,10,.8)'; const x = 40 + r() * 430; gkMf.fillRect(x, 0, 2 + r() * 3, 8 + r() * 26); }
  const gkMTx = toTex(gkMc);
  const gkMarq = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.17), new THREE.MeshStandardMaterial({ map: gkMTx, emissive: 0xffffff, emissiveMap: gkMTx, emissiveIntensity: 0.8 }));
  gkMarq.position.set(0, 1.85, 0.13); gkMarq.rotation.x = 0.08; gkCab.add(gkMarq);
  gkCab.position.set(6.35, 0, -47.6); gkCab.rotation.y = -Math.PI / 2; uscita.add(gkCab);
  colliders.push({ x: 6.35, z: -47.6, w: 0.9, d: 0.9 });
  const gkLuce = new THREE.PointLight(0xff3a2a, 1.0, 3.2, 2); gkLuce.position.set(5.5, 0.9, -47.6); uscita.add(gkLuce);
  function giocaGodkiller() {
    entraNelCabinato(ctx, { schermo: gkSchermo, url: 'godkiller-fornace/fornace.html', titolo: 'godkiller · la fornace', vicino: 0.55, onMessaggio: (d, chiudi) => { if (d === 'gk-fornace-exit') chiudi(); } });
  }
  [gkSchermo, gkCorpo, gkMarq].forEach(m => interact.push({ mesh: m, label: 'GODKILLER · la fornace · gioca', view: null, action: giocaGodkiller }));
  function disegnaGodkiller(t) {
    const f = gkF;
    f.fillStyle = '#050203'; f.fillRect(0, 0, 256, 192);
    // le ciminiere della Edward e il fumo
    f.fillStyle = '#1a0606'; f.fillRect(0, 130, 256, 62);
    [40, 70, 190, 214].forEach((x, i) => { f.fillStyle = '#0c0303'; f.fillRect(x, 70 + i * 6, 14, 70); f.fillStyle = 'rgba(70,40,40,.5)'; f.beginPath(); f.arc(x + 7 + Math.sin(t + i) * 4, 60 + i * 6 - ((t * 10 + i * 9) % 30), 8, 0, 7); f.fill(); });
    f.fillStyle = `rgba(255,70,30,${0.4 + 0.2 * Math.sin(t * 3)})`; f.fillRect(0, 128, 256, 2);
    f.textAlign = 'center'; f.font = `bold 34px ${FONT}`; f.shadowColor = '#ff2a1a'; f.shadowBlur = 12;
    const gx = Math.random() < 0.06 ? (Math.random() - 0.5) * 14 : 0;
    f.fillStyle = '#ff3b2a'; f.fillText('GODKILLER', 128 + gx, 60);
    f.shadowBlur = 0; f.font = `14px ${FONT}`; f.fillStyle = '#e8d8c0'; f.fillText('LA FORNACE', 128, 82);
    if (Math.floor(t * 1.5) % 2) { f.fillStyle = '#ffe27a'; f.font = `13px ${FONT}`; f.fillText('INSERT COIN', 128, 170); }
    f.fillStyle = 'rgba(0,0,0,.35)'; for (let y = (t * 30 | 0) % 3; y < 192; y += 3) f.fillRect(0, y, 256, 1);
    gkTx.needsUpdate = true;
  }

  /* LA PORTA DEL MONDO ESTERNO: un portellone da bunker, tondo, d'acciaio, coi bulloni e il volante.
     Si gira il volante, i chiavistelli rientrano, la porta si apre sui cardini verso la sala; dall'altra
     parte un tunnel corto, e in fondo la luce sporca del tramonto. Si cammina dentro e si e' fuori. */
  const metU = new THREE.MeshStandardMaterial({ map: toTex(lamiera(3622)), metalness: 0.85, roughness: 0.42, color: 0x7a7c76 });
  const cemPU = new THREE.MeshStandardMaterial({ map: cbU.map, color: 0x6a665e, roughness: 0.95 });
  const bk = new THREE.Group(); bk.position.set(0, 0, UZ1 + 0.02); uscita.add(bk);
  const DY = 1.62, DR = 1.3;
  { const sh = new THREE.Shape(); sh.moveTo(-2.1, 0); sh.lineTo(2.1, 0); sh.lineTo(2.1, 3.7); sh.lineTo(-2.1, 3.7); sh.lineTo(-2.1, 0); const h0 = new THREE.Path(); h0.absarc(0, DY, DR, 0, Math.PI * 2, true); sh.holes.push(h0);
    const cor = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 56 }), cemPU); bk.add(cor); ostacoli.push(cor); }
  // le strisce di pericolo sul bordo, gialle e nere
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; const st = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x141414 : 0xc8a018, roughness: 0.7 })); st.position.set(Math.cos(a) * (DR + 0.22), DY + Math.sin(a) * (DR + 0.22), 0.6); st.rotation.z = a + Math.PI / 2; bk.add(st); }
  const anelloU = new THREE.Mesh(new THREE.TorusGeometry(DR + 0.06, 0.1, 14, 64), metU); anelloU.position.set(0, DY, 0.58); bk.add(anelloU);
  // il tunnel dietro, e in fondo fuori: il cielo ocra, le rovine controluce
  const tunU = new THREE.Mesh(new THREE.CylinderGeometry(DR, DR, 3, 40, 1, true), new THREE.MeshStandardMaterial({ map: cbU.map, color: 0x4a4640, roughness: 0.9, side: THREE.BackSide })); tunU.rotation.x = Math.PI / 2; tunU.position.set(0, DY, -1.5); bk.add(tunU);
  const fuoriC = canvas(512, 512), fx = fuoriC.getContext('2d'); {
    const gr = fx.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#3a3634'); gr.addColorStop(0.45, '#a86a3a'); gr.addColorStop(0.62, '#e8a058'); gr.addColorStop(0.7, '#5a4a40'); gr.addColorStop(1, '#2a2622'); fx.fillStyle = gr; fx.fillRect(0, 0, 512, 512);
    const rr = rng(3640); fx.fillStyle = '#1a1614'; for (let x = 0; x < 512; x += 20 + rr() * 30) { const hh = 60 + rr() * 160; fx.fillRect(x, 330 - hh, 18 + rr() * 40, hh + 200); }
    fx.fillStyle = '#d8c8b0'; fx.beginPath(); fx.ellipse(300, 150, 60, 22, 0, 0, 7); fx.fill(); fx.fillStyle = '#3a4a46'; fx.beginPath(); fx.arc(300, 150, 16, 0, 7); fx.fill(); fx.fillStyle = '#050505'; fx.beginPath(); fx.arc(300, 150, 6, 0, 7); fx.fill();   // l'occhio, lontano
  }
  const fondoU = new THREE.Mesh(new THREE.CircleGeometry(DR, 40), new THREE.MeshBasicMaterial({ map: toTex(fuoriC) })); fondoU.position.set(0, DY, -3.0); bk.add(fondoU);
  const luceFuori = new THREE.PointLight(0xffb070, 0, 9, 1.4); luceFuori.position.set(0, DY, 0.8); bk.add(luceFuori);
  // i cardini a sinistra; la porta gira intorno a loro
  for (let i = 0; i < 3; i++) { const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 16), metU); c2.position.set(-DR - 0.32, DY + (i - 1) * 0.62, 0.72); bk.add(c2); }
  const cardine = new THREE.Group(); cardine.position.set(-DR - 0.32, DY, 0.72); bk.add(cardine);
  const portone = new THREE.Group(); portone.position.set(DR + 0.32, 0, 0); cardine.add(portone);
  const disU = new THREE.Mesh(new THREE.CylinderGeometry(DR + 0.04, DR + 0.04, 0.34, 64), metU); disU.rotation.x = Math.PI / 2; portone.add(disU);
  const gradU = new THREE.Mesh(new THREE.CylinderGeometry(DR * 0.76, DR * 0.82, 0.1, 64), metU); gradU.rotation.x = Math.PI / 2; gradU.position.z = 0.2; portone.add(gradU);
  const bullU = new THREE.MeshStandardMaterial({ color: 0x2a2a28, metalness: 0.9, roughness: 0.4 });
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 6), bullU); bb.rotation.x = Math.PI / 2; bb.position.set(Math.cos(a) * (DR - 0.12), Math.sin(a) * (DR - 0.12), 0.19); portone.add(bb); }
  const chiav = []; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const ch = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.08), metU); ch.position.set(Math.cos(a) * (DR - 0.2), Math.sin(a) * (DR - 0.2), 0.27); ch.rotation.z = a; portone.add(ch); chiav.push({ ch, a }); }   // i chiavistelli
  const volU = new THREE.Group(); volU.position.z = 0.44; portone.add(volU);
  const volMU = new THREE.MeshStandardMaterial({ color: 0x8a2a1a, metalness: 0.6, roughness: 0.45 });
  volU.add(new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 12, 48), volMU));
  for (let i = 0; i < 3; i++) { const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 10), volMU); rg.rotation.z = i * Math.PI / 3; volU.add(rg); }
  // la spia sopra: rossa chiusa, verde aperta
  const spiaUM = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2a1a, emissiveIntensity: 2.5, toneMapped: false });
  const spiaU = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), spiaUM); spiaU.position.set(0, 3.45, 0.62); bk.add(spiaU);
  // la targa: dove porta
  const tgU = canvas(512, 256), tf = tgU.getContext('2d'); tf.fillStyle = '#c8b89a'; tf.fillRect(0, 0, 512, 256); tf.strokeStyle = '#2a2622'; tf.lineWidth = 8; tf.strokeRect(8, 8, 496, 240); tf.fillStyle = '#1a1814'; tf.font = `bold 46px ${FONT}`; tf.fillText('USCITA EX-02', 36, 80); tf.font = `30px ${FONT}`; tf.fillText('MONDO ESTERNO', 36, 136); tf.fillStyle = '#8a0a06'; tf.font = `bold 34px ${FONT}`; tf.fillText('NON GUARDARE IN ALTO', 36, 206);
  const targaU = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshStandardMaterial({ map: toTex(tgU), roughness: 0.8 })); targaU.position.set(1.65, 3.25, 0.6); bk.add(targaU);
  let statoU = 0, t0U = 0, aperturaU = 0, uscendo = false;
  const giraVolante = () => { if (statoU) return; statoU = 1; t0U = performance.now() / 1000; say('il volante gira…'); ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta'); try { navigator.vibrate && navigator.vibrate([60, 80, 60]); } catch (e) { } };
  bk.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'il portellone · gira il volante', view: null, action: giraVolante }); });
  ctx.allaUscita = () => ctx.viaggio && ctx.viaggio.go(view(at(-0.4, 1.6, UZ1 + 1.4), at(-0.4, 1.4, UZ0)), () => say('di nuovo nel bunker. il portellone si richiude da solo'));
  function libero(x, z) {
    if (z > -CL - 0.2) { if (Math.abs(x) > CW - 0.3 || z > -0.4) return false; if (z < -CL + 0.6 && K.aperta < 0.8) return false; }
    else { if (z > UZ0 - 0.3 && Math.abs(x) > CW - 0.3) return false; if (Math.abs(x) > UW - 0.3) return false; if (z < UZ1 + 0.8 && !(aperturaU > 0.85 && Math.abs(x) < 0.8 && z > UZ1 - 2.6)) return false; }   // il portellone: ci si passa solo quando e' aperto
    return !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.25 && Math.abs(z - c.z) < c.d / 2 + 0.25);
  }
  const nebbiaDentro = new THREE.Fog(0x0c0e0d, 12, 60);
  let nebbiaPrima = null, far0 = 0;
  window.__bunker = { K, A };
  const entry = view(at(0, 1.6, -1.6), at(0, 1.5, -12));
  const P0 = new THREE.Vector3();

  return {
    Y, group: g, interact, nodes, colliders, entry, libero,
    benvenuto: 'il bunker. dal vetro si vede la città', citta: K.citta,
    bounds: { x0: -UW, x1: UW, z0: UZ1, z1: 0 },
    attiva(v) {
      const c = ctx.camera;
      if (v) { nebbiaPrima = scene.fog; scene.fog = nebbiaDentro; A.mostra(false); far0 = c.far; c.far = 900; c.updateProjectionMatrix(); }   // dal vetro si vede lontano
      else { scene.fog = nebbiaPrima; if (far0) { c.far = far0; c.updateProjectionMatrix(); } }
    },
    update(t, dt, camera) {
      if (!g.visible) return;
      const cam = P0.copy(camera.position); g.worldToLocal(cam);
      K.update(dt, cam); uscita.visible = cam.z < -CL + 3 || K.aperta > 0.02;
      // il portellone: prima il volante (1.6 s), i chiavistelli rientrano, poi la porta gira sui cardini
      if (statoU) {
        const e = performance.now() / 1000 - t0U;
        volU.rotation.z = -Math.min(e, 1.6) * 3.2;
        chiav.forEach(c2 => { const k = Math.min(1, e / 1.6); c2.ch.position.set(Math.cos(c2.a) * (DR - 0.2 - k * 0.3), Math.sin(c2.a) * (DR - 0.2 - k * 0.3), 0.27); });
        // la porta non si apre: gira solo il volante, i chiavistelli rientrano, e si e' fuori
        if (e > 1.7 && !uscendo) { uscendo = true; A.suono('tonfo', 0.5); ctx.entra && ctx.entra('fuori'); setTimeout(() => { uscendo = false; statoU = 0; }, 3000); }
      } else { aperturaU = Math.max(0, aperturaU - dt * 0.5); cardine.rotation.y = -aperturaU * 1.85; volU.rotation.z = 0; }
      spiaUM.emissive.set(aperturaU > 0.5 ? 0x2aff3a : 0xff2a1a);
      luceFuori.intensity = aperturaU * 10;
      // la sala degli schermi: i neon freddi saltano, gli schermi cambiano a turno
      neonU.forEach(n => { n.t -= dt; if (n.stato === 'on') { n.lv = Math.random() < 0.02 ? 0.15 : 1; if (n.t <= 0) { n.stato = 'off'; n.t = 0.2 + Math.random() * 1.6; } } else { n.lv = Math.random() < 0.3 ? 1 : 0.02; if (n.t <= 0) { n.stato = 'on'; n.t = 2 + Math.random() * 6; } } n.m.emissiveIntensity = 1.6 * n.lv; n.l.intensity = 15 * n.lv; });
      riv.forEach((l, i) => { l.intensity = 10 * (0.75 + 0.25 * Math.sin(t * (3 + i) + i)); });
      if (cam.z < -CL + 4 && ((t * 20) | 0) % 2) { disegnaGodkiller(t); gkLuce.intensity = 0.8 + 0.2 * Math.sin(t * 5); }
      if (cam.z < -CL + 4) { const k = ((t * 12) | 0) % quadri.length; disegnaQuadro(quadri[k], t); if (Math.random() < 0.5) disegnaQuadro(quadri[2], t); }
    }
  };
}
