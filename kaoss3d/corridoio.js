/* =========================================================
   IL CORRIDOIO — l'atrio del museo, l'hub del sito 3D.
   Una stazione della metropolitana abbandonata diventata l'ingresso
   di un museo dell'orrore: la volta a botte con le costole di ferro,
   le piastrelle crema e sangue secco, le colonne, i tornelli rotti.
   Al centro una tavola imbandita di organi; sopra, un lampadario di
   marionette impiccate. Dal pavimento escono i morti, tenuti giù da
   radici e filamenti. Sui muri i trofei: conigli con le ali. Ragni
   ovunque. Gli schermi passano i video del muro dei tubi del sito, uno
   alla volta (come a Lucidus). Ovunque: «anche i conigli hanno le ali».
   Le porte delle stanze sui lati (I, II Radio KaOsS, III, IV, VI) e
   in fondo (V); in fondo, al centro, le scale scendono alla metro
   (metro.js): chi ci mette piede arriva in stazione.
   Si parte da qui. Dietro, da dove si arriva: la porta per tornare a
   liminal.exe. Sta sotto terra (Y): main.js disegna solo la stanza dove si è.
   ========================================================= */
import * as THREE from 'three';
import { canvas, toTex, rng, torn, wallTextures, ceilingTextures } from '../stanza/tex.js';
import { panel, scrawl, spray, FONT } from '../stanza/graffiti.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { schermiVideo } from './schermi.js';
import { buildLumache } from './lumache.js';
import { ragno } from './ragno.js';

export const Y = -80;
const X0 = -5, X1 = 5, Z0 = -27, Z1 = 3, H = 4.2, VOLTA = 2.0;   // H: dove i muri finiscono e comincia la volta, alta VOLTA

/* frasi dal libro «anche i conigli hanno le ali» */
const FRASI = [
  ['Non diventare trasparente.'],
  ['Edward era un coniglio', 'spaventato dal mondo', 'e dall\'ordine delle cose.'],
  ['I conigli si estinguono sempre,', 'e si estinguono da soli.'],
  ['Un piccolo bambino truccato', 'emerse dalla parete.'],
  ['Ciao "uomo",', 'non ti ricordi di me?'],
  ['Senza ricordo,', 'non ti perdono.'],
  ['ED, devi tornare a casa, ED!'],
  ['Non basta esistere,', 'non basta stare fermi.'],
  ['Non disturba, quel rumore?'],
  ['I ratti, gli scarafaggi', 'e gli adulti ti calpestano.']
];

/* ---------------------------------------------------------
   L'INCHIOSTRO: la carta da parati non perde sangue, perde
   inchiostro. Nero, denso, lucido. Esce dagli strappi e dalla
   cornice in alto, cola in rivoli che si assottigliano, si ferma
   in una goccia gonfia, a volte si divide; sotto, schizzi e una
   macchia che si allarga sul battiscopa.
   Si disegna tre volte con la stessa sequenza casuale: sul colore
   (nero con un filo di luce), sul rilievo (l'inchiostro è in
   rilievo sulla carta) e sulla ruvidità (l'inchiostro è liscio:
   le lampadine ci si riflettono).
   --------------------------------------------------------- */
export function inchiostro(c, seed, ppm, mode) {
  const f = c.getContext('2d'), W = c.width, Hc = c.height, r = rng(seed);
  const C = mode === 'color', R = mode === 'rough';
  const nero = C ? 'rgba(6,6,8,0.96)' : R ? 'rgb(18,18,18)' : 'rgb(235,235,235)';
  const alone = C ? 'rgba(10,10,14,0.35)' : R ? 'rgba(60,60,60,0.5)' : 'rgba(200,200,200,0.3)';
  f.save();
  // le sorgenti: macchie in alto (dalla cornice) e qualche strappo a metà
  const fonti = [];
  for (let i = 0; i < Math.round(W / ppm * 0.9); i++) fonti.push([r() * W, r() < 0.7 ? r() * 0.12 * Hc : (0.25 + r() * 0.35) * Hc, (0.05 + r() * 0.16) * ppm]);
  fonti.forEach(([x, y, rad]) => {
    // la macchia di partenza, frastagliata, con un alone che la carta ha bevuto
    f.fillStyle = alone; torn(f, r, x, y, rad * 1.7, rad * 1.2, 0.6, 40); f.fill();
    f.fillStyle = nero; torn(f, r, x, y, rad, rad * 0.7, 0.5, 40); f.fill();
    // i rivoli che scendono
    const n = 1 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) rivolo(x + (r() - 0.5) * rad * 1.4, y + rad * 0.4, (0.012 + r() * 0.03) * ppm, (0.3 + r() * 1.7) * ppm, 0);
    // schizzi intorno
    for (let k = 0; k < 14; k++) { const a = r() * 6.28, d = rad * (1.2 + r() * 2.5), s = (0.002 + r() * 0.008) * ppm; f.fillStyle = nero; f.beginPath(); f.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, s, s * (0.7 + r() * 0.6), a, 0, 7); f.fill(); }
  });
  function rivolo(x, y, w, len, gen) {
    // un rivolo: largo in alto, sottile in basso, ondeggia appena
    const passi = Math.max(8, Math.round(len / (0.02 * ppm)));
    let px = x, py = y, pw = w;
    const punti = [];
    for (let i = 0; i <= passi; i++) {
      punti.push([px, py, pw]);
      py += len / passi; px += (r() - 0.5) * 0.004 * ppm; pw = w * (1 - 0.55 * i / passi) * (0.92 + r() * 0.16);
      if (gen < 1 && i > passi * 0.3 && r() < 0.025) rivolo(px, py, pw * 0.6, len * (0.2 + r() * 0.4), gen + 1);
    }
    f.fillStyle = nero; f.beginPath();
    punti.forEach(([qx, qy, qw], i) => i ? f.lineTo(qx - qw / 2, qy) : f.moveTo(qx - qw / 2, qy));
    for (let i = punti.length - 1; i >= 0; i--) f.lineTo(punti[i][0] + punti[i][2] / 2, punti[i][1]);
    f.closePath(); f.fill();
    // la goccia gonfia in fondo
    const [ex, ey, ew] = punti[punti.length - 1];
    f.beginPath(); f.ellipse(ex, ey + ew * 0.8, ew * 1.05, ew * 1.5, 0, 0, 7); f.fill();
    if (C) {   // il filo di luce sull'inchiostro bagnato
      f.strokeStyle = 'rgba(190,200,220,0.16)'; f.lineWidth = Math.max(1, w * 0.12); f.beginPath();
      punti.forEach(([qx, qy, qw], i) => i ? f.lineTo(qx - qw * 0.18, qy) : f.moveTo(qx - qw * 0.18, qy)); f.stroke();
      f.fillStyle = 'rgba(220,225,240,0.35)'; f.beginPath(); f.ellipse(ex - ew * 0.3, ey + ew * 0.4, ew * 0.22, ew * 0.38, 0, 0, 7); f.fill();
    }
  }
  // in basso: l'inchiostro arrivato fin giù si allarga sul battiscopa
  for (let i = 0; i < Math.round(W / ppm * 0.5); i++) {
    const x = r() * W, y = Hc - (0.02 + r() * 0.08) * ppm, rx = (0.08 + r() * 0.3) * ppm;
    f.fillStyle = alone; torn(f, r, x, y, rx * 1.4, rx * 0.35, 0.5, 30); f.fill();
    f.fillStyle = nero; torn(f, r, x, y, rx, rx * 0.22, 0.45, 30); f.fill();
  }
  f.restore();
}

/* il muro come quello della sala (mattoni, intonaco, carta strappata),
   con l'inchiostro sopra; Lm metri di muro, ripetuti `rip` volte */
export function muroCurato(seed, Lm, Hm, rip, paper) {
  const t = wallTextures(seed, Lm, Hm, { paper, tearsN: Math.round(Lm * 1.6), holes: 2 });
  const ppm = t.map.image.width / Lm;
  inchiostro(t.map.image, seed + 900, ppm, 'color');
  inchiostro(t.bump.image, seed + 900, ppm, 'height');
  const rc = canvas(t.map.image.width, t.map.image.height), rf = rc.getContext('2d');
  rf.fillStyle = 'rgb(236,236,236)'; rf.fillRect(0, 0, rc.width, rc.height);
  inchiostro(rc, seed + 900, ppm, 'rough');
  const rough = toTex(rc, false);
  [t.map, t.bump, rough].forEach(x => { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rip, 1); x.needsUpdate = true; });
  return new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.3, roughnessMap: rough, roughness: 1, metalness: 0.05 });
}

/* terriccio: terra umida, sassi, chiazze scure */
function terriccio(seed) {
  const r = rng(seed), c = canvas(512, 512), f = c.getContext('2d');
  f.fillStyle = '#3a2a1a'; f.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 120; i++) { f.fillStyle = `rgba(${20 + r() * 40 | 0},${14 + r() * 25 | 0},${6 + r() * 12 | 0},${0.25 + r() * 0.4})`; f.beginPath(); f.ellipse(r() * 512, r() * 512, 10 + r() * 50, 8 + r() * 40, r() * 3, 0, 7); f.fill(); }
  for (let i = 0; i < 700; i++) { const v = 70 + r() * 70 | 0; f.fillStyle = `rgba(${v},${v - 10},${v - 25},${0.4 + r() * 0.5})`; f.beginPath(); f.ellipse(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); f.fill(); }
  for (let i = 0; i < 9000; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,220,160,.05)' : 'rgba(0,0,0,.12)'; f.fillRect(r() * 512, r() * 512, 1, 1); }
  for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(60,80,20,${0.15 + r() * 0.2})`; f.beginPath(); f.ellipse(r() * 512, r() * 512, 6 + r() * 26, 4 + r() * 18, r() * 3, 0, 7); f.fill(); }
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* l'insegna sopra la porta: EXIT, rossa, come quelle d'emergenza. Sotto, piccolo, dove porta.
   (misura del canvas diversa da prima: così le vecchie insegne "cotte" non tornano fuori) */
const ROSSO = '#ff1e14';
function neon(nome) {
  const c = canvas(1024, 400), f = c.getContext('2d');
  f.clearRect(0, 0, 1024, 400);
  // la scatola di metallo scuro, col vetro rosso dentro
  f.fillStyle = '#120807'; f.beginPath(); f.roundRect ? f.roundRect(8, 8, 1008, 384, 22) : f.rect(8, 8, 1008, 384); f.fill();
  f.strokeStyle = '#3a2a26'; f.lineWidth = 8; f.stroke();
  const gv = f.createLinearGradient(0, 30, 0, 370); gv.addColorStop(0, '#3a0604'); gv.addColorStop(0.5, '#220302'); gv.addColorStop(1, '#300504');
  f.fillStyle = gv; f.fillRect(36, 36, 952, 328);
  f.textAlign = 'center'; f.textBaseline = 'middle';
  const scrivi = (txt, y, size, blur, spazio) => {
    f.font = `900 ${size}px Arial Black, Arial, sans-serif`;
    if ('letterSpacing' in f) f.letterSpacing = spazio + 'px';
    const largo = f.measureText(txt).width; if (largo > 900) { size = Math.floor(size * 900 / largo); f.font = `900 ${size}px Arial Black, Arial, sans-serif`; }
    f.shadowColor = ROSSO; f.shadowBlur = blur; f.fillStyle = ROSSO; f.fillText(txt, 512, y); f.fillText(txt, 512, y);
    f.shadowBlur = 0; f.fillStyle = '#ffb0a0'; f.globalAlpha = 0.5; f.fillText(txt, 512, y); f.globalAlpha = 1;
  };
  scrivi('EXIT', 165, 220, 50, 28);
  if ('letterSpacing' in f) f.letterSpacing = '0px';
  f.fillStyle = 'rgba(255,30,20,.5)'; f.fillRect(120, 282, 784, 4);
  scrivi(nome.toUpperCase(), 326, 44, 18, 6);
  if ('letterSpacing' in f) f.letterSpacing = '0px';
  const t = toTex(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.36), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false }));
  // la scatola vera, dietro il vetro
  const cassa = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.05), new THREE.MeshStandardMaterial({ color: 0x140a08, metalness: 0.6, roughness: 0.45 }));
  cassa.position.z = -0.027; m.add(cassa);
  return m;
}

/* una porta: telaio, anta (che può essere socchiusa), maniglia */
function porta({ colore = 0x5a4a32, aperta = 0, lavori = false }) {
  const g = new THREE.Group();
  const W = 0.95, Hd = 2.1, fm = new THREE.MeshStandardMaterial({ color: 0x241e16, roughness: 0.7 });
  [[-W / 2 - 0.05, Hd / 2, 0.1, Hd + 0.1], [W / 2 + 0.05, Hd / 2, 0.1, Hd + 0.1]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), fm); m.position.set(x, y, 0); g.add(m); });
  const top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.1, 0.14), fm); top.position.set(0, Hd + 0.05, 0); g.add(top);
  const buio = new THREE.Mesh(new THREE.PlaneGeometry(W, Hd), new THREE.MeshBasicMaterial({ color: 0x000000 })); buio.position.set(0, Hd / 2, -0.06); g.add(buio);
  const cerniera = new THREE.Group(); cerniera.position.set(-W / 2, 0, 0); g.add(cerniera);
  const anta = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, Hd - 0.02, 0.045), new THREE.MeshStandardMaterial({ color: colore, roughness: 0.8 }));
  anta.position.set(W / 2, Hd / 2, 0); cerniera.add(anta);
  [[0.55, 1.5], [0.55, 0.55]].forEach(([h, y]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(W - 0.3, h, 0.012), new THREE.MeshStandardMaterial({ color: new THREE.Color(colore).multiplyScalar(0.8), roughness: 0.8 })); p.position.set(W / 2, y, 0.028); cerniera.add(p); });
  const man = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshStandardMaterial({ color: 0xb8a060, metalness: 0.8, roughness: 0.3 })); man.position.set(W - 0.1, 1.0, 0.05); cerniera.add(man);
  // una mano d'inchiostro sull'anta
  const mano = canvas(128, 128), mf = mano.getContext('2d'); mf.fillStyle = 'rgba(6,6,8,.92)';
  mf.beginPath(); mf.ellipse(64, 80, 26, 30, 0, 0, 7); mf.fill(); [[-24, -30, -0.5], [-9, -44, -0.15], [7, -46, 0.05], [22, -38, 0.35], [36, 0, 1.1]].forEach(([x, y, a]) => { mf.save(); mf.translate(64 + x, 70 + y); mf.rotate(a); mf.fillRect(-5, -18, 10, 34); mf.restore(); });
  mf.fillRect(52, 100, 5, 28);
  const mm = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshStandardMaterial({ map: toTex(mano), transparent: true, roughness: 0.4, depthWrite: false }));
  mm.position.set(W * 0.6, 1.25, 0.03); mm.rotation.z = (Math.random() - 0.5) * 0.6; cerniera.add(mm);
  cerniera.rotation.y = aperta;
  if (lavori) {   // nastro rosso a croce: la stanza è in lavorazione
    const nm = new THREE.MeshStandardMaterial({ color: 0xc4211c, emissive: 0x5a0a08, roughness: 0.6 });
    [0.62, -0.62].forEach(a => { const n = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.01), nm); n.position.set(0, 1.05, 0.09); n.rotation.z = a; g.add(n); });
  }
  g.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { anta, cerniera, base: aperta };
  return g;
}

/* la porta d'hotel: per la V «Codice», che porta alla hall. Legno scuro a sei riquadri in rilievo,
   la cornice modanata, il numero d'ottone, lo spioncino, la maniglia a leva, la piastra in basso,
   il cartellino «non disturbare» appeso; davanti la passatoia rossa, ai lati due applique */
function portaHotel({ aperta = 0 }) {
  const g = new THREE.Group(), r = rng(611);
  const W = 1.05, Hd = 2.32;
  const lc = canvas(256, 512), lf = lc.getContext('2d');   // il legno: mogano scuro, venato, consumato dove si appoggia la mano
  lf.fillStyle = '#3a1a10'; lf.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 90; i++) { lf.strokeStyle = `rgba(${20 + r() * 30 | 0},${8 + r() * 10 | 0},4,${0.25 + r() * 0.4})`; lf.lineWidth = 0.6 + r() * 1.6; lf.beginPath(); const x = r() * 256; lf.moveTo(x, 0); lf.bezierCurveTo(x + (r() - 0.5) * 20, 170, x + (r() - 0.5) * 20, 340, x + (r() - 0.5) * 14, 512); lf.stroke(); }
  const gm = lf.createRadialGradient(200, 260, 4, 200, 260, 60); gm.addColorStop(0, 'rgba(120,70,40,.35)'); gm.addColorStop(1, 'rgba(120,70,40,0)'); lf.fillStyle = gm; lf.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 14; i++) { lf.strokeStyle = 'rgba(200,170,130,.18)'; lf.lineWidth = 1; lf.beginPath(); const x = r() * 256, y = r() * 512; lf.moveTo(x, y); lf.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); lf.stroke(); }   // i graffi
  const legno = new THREE.MeshStandardMaterial({ map: toTex(lc), roughness: 0.45, metalness: 0.05 });
  const legnoC = new THREE.MeshStandardMaterial({ map: legno.map, color: 0x8a6a5a, roughness: 0.5 });
  const ottone = new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.9, roughness: 0.28 });
  // la cornice modanata, a tre gradini
  [[0.16, 0.06], [0.1, 0.1], [0.05, 0.14]].forEach(([sp, dz], i) => { [[-W / 2 - sp / 2 - i * 0.04, Hd / 2 + 0.04, sp, Hd + 0.08], [W / 2 + sp / 2 + i * 0.04, Hd / 2 + 0.04, sp, Hd + 0.08]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h + i * 0.08, dz), legnoC); m.position.set(x, y + i * 0.04, dz / 2); g.add(m); }); const tp = new THREE.Mesh(new THREE.BoxGeometry(W + 0.34 + i * 0.12, sp, dz), legnoC); tp.position.set(0, Hd + sp / 2 + i * 0.05, dz / 2); g.add(tp); });
  const capp = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.1, 0.2), legnoC); capp.position.set(0, Hd + 0.3, 0.1); g.add(capp);
  const buio = new THREE.Mesh(new THREE.PlaneGeometry(W, Hd), new THREE.MeshBasicMaterial({ color: 0x000000 })); buio.position.set(0, Hd / 2, -0.06); g.add(buio);
  const cerniera = new THREE.Group(); cerniera.position.set(-W / 2, 0, 0); g.add(cerniera);
  const anta = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, Hd - 0.02, 0.05), legno); anta.position.set(W / 2, Hd / 2, 0); cerniera.add(anta);
  for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) { const h = row === 1 ? 0.42 : 0.58, y = [0.42, 1.08, 1.72][row], x = W / 2 + (col ? 0.22 : -0.22); const pr = new THREE.Mesh(new THREE.BoxGeometry(0.34, h, 0.02), legno); pr.position.set(x, y, 0.035); cerniera.add(pr); const bm = new THREE.Mesh(new THREE.BoxGeometry(0.38, h + 0.04, 0.012), legnoC); bm.position.set(x, y, 0.028); cerniera.add(bm); }
  const nc = canvas(128, 160), nf = nc.getContext('2d'); nf.fillStyle = '#c8a050'; nf.fillRect(0, 0, 128, 160); nf.strokeStyle = '#6a4a18'; nf.lineWidth = 6; nf.strokeRect(6, 6, 116, 148); nf.fillStyle = '#2a1a08'; nf.font = 'bold 96px Georgia, serif'; nf.textAlign = 'center'; nf.fillText('V', 64, 116);
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.18), new THREE.MeshStandardMaterial({ map: toTex(nc), metalness: 0.8, roughness: 0.3 })); num.position.set(W / 2, 1.82, 0.05); cerniera.add(num);
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 14), ottone); sp.rotation.x = Math.PI / 2; sp.position.set(W / 2, 1.58, 0.04); cerniera.add(sp);
  const plac = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.015), ottone); plac.position.set(W - 0.12, 1.0, 0.035); cerniera.add(plac);
  const leva = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.14, 8), ottone); leva.rotation.z = Math.PI / 2; leva.position.set(W - 0.18, 1.04, 0.07); cerniera.add(leva);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.2, 0.008), ottone); kick.position.set(W / 2, 0.13, 0.03); cerniera.add(kick);
  const hc = canvas(128, 256), hf = hc.getContext('2d'); hf.fillStyle = '#e8dcc0'; hf.fillRect(0, 0, 128, 256); hf.fillStyle = '#7a1a10'; hf.beginPath(); hf.arc(64, 34, 22, 0, 7); hf.fill(); hf.fillStyle = '#e8dcc0'; hf.beginPath(); hf.arc(64, 34, 14, 0, 7); hf.fill();
  hf.fillStyle = '#2a1a10'; hf.font = 'bold 22px Georgia, serif'; hf.textAlign = 'center'; ['NON', 'DISTUR-', 'BARE'].forEach((t, i) => hf.fillText(t, 64, 110 + i * 30)); hf.font = 'italic 15px Georgia, serif'; hf.fillText('sei dentro', 64, 220); hf.fillText('il programma', 64, 238);
  const hang = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.2), new THREE.MeshStandardMaterial({ map: toTex(hc), roughness: 0.8, side: THREE.DoubleSide })); hang.position.set(W - 0.18, 0.9, 0.085); hang.rotation.z = 0.06; cerniera.add(hang);
  const pc = canvas(128, 256), pf = pc.getContext('2d'); pf.fillStyle = '#5a0e0a'; pf.fillRect(0, 0, 128, 256); pf.strokeStyle = '#b8902a'; pf.lineWidth = 4; pf.strokeRect(10, -4, 108, 264); for (let y = 20; y < 256; y += 40) { pf.fillStyle = 'rgba(184,144,42,.6)'; pf.beginPath(); pf.moveTo(64, y); pf.lineTo(80, y + 14); pf.lineTo(64, y + 28); pf.lineTo(48, y + 14); pf.fill(); } for (let i = 0; i < 400; i++) { pf.fillStyle = `rgba(0,0,0,${r() * 0.25})`; pf.fillRect(r() * 128, r() * 256, 3, 3); }
  const tappeto = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.6), new THREE.MeshStandardMaterial({ map: toTex(pc), roughness: 0.95 })); tappeto.rotation.x = -Math.PI / 2; tappeto.position.set(0, 0.006, 1.35); g.add(tappeto);
  [-1, 1].forEach(k => { const ap = new THREE.Group(); ap.position.set(k * (W / 2 + 0.38), 1.95, 0.02); g.add(ap); const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14), ottone); pl.rotation.x = Math.PI / 2; ap.add(pl); const br = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), ottone); br.rotation.x = Math.PI / 2; br.position.z = 0.08; ap.add(br); const pm = new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffb860, emissiveIntensity: 1.6, transparent: true, opacity: 0.9 }); const par = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.14, 14, 1, true), pm); par.position.set(0, 0.05, 0.16); ap.add(par); });
  const calda = new THREE.PointLight(0xffb060, 2.2, 3.5, 1.6); calda.position.set(0, 2.0, 0.6); g.add(calda);
  cerniera.rotation.y = aperta;
  g.traverse(o => { if (o.isMesh && !o.material.transparent && o !== tappeto) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { anta, cerniera, base: aperta, W, Hd };
  return g;
}


/* ---------------------------------------------------------
   I PENNELLI DELL'ATRIO: piccoli canvas che si ripetono (costano poco
   anche sul telefono), invece di un'immagine enorme per ogni muro.
   --------------------------------------------------------- */
const tinta = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.min(255, ((n >> 16) & 255) * k) | 0},${Math.min(255, ((n >> 8) & 255) * k) | 0},${Math.min(255, (n & 255) * k) | 0})`; };
const uvScala = (geo, sx, sy) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); return geo; };
const ripeti = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/* FONDI: tutte le mesh ferme di un gruppo diventano una mesh per materiale (una chiamata di disegno
   invece di trenta: i trofei, le marionette, i morti). Le parti nascoste restano fuori */
const _inv = new THREE.Matrix4(), _rel = new THREE.Matrix4();
function fondi(root, ombra = false) {
  root.updateMatrixWorld(true); _inv.copy(root.matrixWorld).invert();
  const per = new Map(), via = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh) return;
    via.push(o);
    for (let q = o; q && q !== root; q = q.parent) if (!q.visible) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    _rel.multiplyMatrices(_inv, o.matrixWorld); geo.applyMatrix4(_rel);
    Object.keys(geo.attributes).forEach(k => { if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k); });
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!per.has(o.material)) per.set(o.material, []); per.get(o.material).push(geo);
  });
  via.forEach(o => o.parent && o.parent.remove(o));
  const out = [];
  per.forEach((geos, mat) => { const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = ombra; m.receiveShadow = ombra; root.add(m); out.push(m); });
  return out;
}

/* il muro della stazione: battiscopa, fascia di piastrelle color sangue secco, filetto,
   piastrelle diamantate crema fino in alto, poi l'intonaco. 4 metri di muro, si ripete */
function muroStazione(seed, hi) {
  const ppm = hi ? 200 : 110, W = 4 * ppm, Hh = Math.round(H * ppm), r = rng(seed);
  const c = canvas(W, Hh), f = c.getContext('2d'), b = canvas(W / 2, Hh / 2), fb = b.getContext('2d');
  const yv = m => Hh - m * ppm;
  f.fillStyle = '#3e372f'; f.fillRect(0, 0, W, Hh); fb.fillStyle = '#7a7a7a'; fb.fillRect(0, 0, W / 2, Hh / 2);
  for (let i = 0; i < 260; i++) { f.fillStyle = `rgba(${20 + r() * 50 | 0},${16 + r() * 40 | 0},${12 + r() * 30 | 0},${0.1 + r() * 0.3})`; torn(f, r, r() * W, r() * (0.7 * ppm), 10 + r() * 40, 6 + r() * 30, 0.6, 18); f.fill(); }
  const piastrelle = (y0, y1, tw, th, sfalsa, tav, fuga) => {
    f.fillStyle = fuga; f.fillRect(0, yv(y1), W, (y1 - y0) * ppm); fb.fillStyle = '#262626'; fb.fillRect(0, yv(y1) / 2, W / 2, (y1 - y0) * ppm / 2);
    let riga = 0;
    for (let y = y0; y < y1 - 0.001; y += th, riga++) {
      const off = sfalsa && riga % 2 ? tw / 2 : 0, g = 0.005, yt = Math.min(y1, y + th);
      for (let x = -off; x < 4; x += tw) {
        const xa = Math.max(0, x) + g, xb = Math.min(4, x + tw) - g; if (xb <= xa) continue;
        const px = xa * ppm, py = yv(yt - g), pw = (xb - xa) * ppm, ph = (yt - y - 2 * g) * ppm;
        if (r() < 0.04) { f.fillStyle = `rgb(${46 + r() * 18 | 0},${40 + r() * 14 | 0},${34 + r() * 10 | 0})`; f.fillRect(px, py, pw, ph); fb.fillStyle = '#101010'; fb.fillRect(px / 2, py / 2, pw / 2, ph / 2); continue; }   // la piastrella caduta
        f.fillStyle = tinta(tav[(r() * tav.length) | 0], 0.82 + r() * 0.3); f.fillRect(px, py, pw, ph);
        const lu = f.createLinearGradient(0, py, 0, py + ph); lu.addColorStop(0, 'rgba(255,250,235,.16)'); lu.addColorStop(0.4, 'rgba(255,250,235,0)'); lu.addColorStop(1, 'rgba(0,0,0,.14)'); f.fillStyle = lu; f.fillRect(px, py, pw, ph);
        fb.fillStyle = '#d4d4d4'; fb.fillRect(px / 2, py / 2, pw / 2, ph / 2);
        if (r() < 0.07) { f.strokeStyle = 'rgba(20,14,10,.75)'; f.lineWidth = 1; f.beginPath(); let cx = px + r() * pw, cy = py; f.moveTo(cx, cy); for (let k = 0; k < 4; k++) { cx += (r() - 0.5) * pw * 0.5; cy += ph / 4; f.lineTo(cx, cy); } f.stroke(); }
      }
    }
  };
  f.fillStyle = '#120e0c'; f.fillRect(0, yv(0.12), W, 0.12 * ppm);
  piastrelle(0.12, 1.2, 0.15, 0.15, false, ['#4a1512', '#3e110f', '#561a16', '#43130f'], '#1a0c0a');
  f.fillStyle = '#0e0b0a'; f.fillRect(0, yv(1.28), W, 0.08 * ppm); f.fillStyle = '#7a1410'; f.fillRect(0, yv(1.245), W, 0.012 * ppm);
  piastrelle(1.28, 3.45, 0.2, 0.1, true, ['#c9bfa6', '#bdb296', '#d2c8ae', '#b3a88c', '#c4b89a'], '#4a4236');
  f.fillStyle = '#0e0b0a'; f.fillRect(0, yv(3.53), W, 0.08 * ppm);
  // lo sporco: dal basso la terra, dall'alto la fuliggine, in mezzo l'acqua che è colata per anni
  let gr = f.createLinearGradient(0, yv(1.6), 0, Hh); gr.addColorStop(0, 'rgba(40,24,12,0)'); gr.addColorStop(1, 'rgba(30,18,8,.65)'); f.fillStyle = gr; f.fillRect(0, yv(1.6), W, 1.6 * ppm);
  gr = f.createLinearGradient(0, 0, 0, yv(2.6)); gr.addColorStop(0, 'rgba(8,6,5,.85)'); gr.addColorStop(1, 'rgba(8,6,5,0)'); f.fillStyle = gr; f.fillRect(0, 0, W, yv(2.6));
  for (let i = 0; i < 26; i++) { const x = r() * W, l = (0.6 + r() * 2.6) * ppm, w = (0.02 + r() * 0.12) * ppm, g2 = f.createLinearGradient(0, 0, 0, l); g2.addColorStop(0, `rgba(${30 + r() * 30 | 0},${22 + r() * 16 | 0},10,${0.25 + r() * 0.3})`); g2.addColorStop(1, 'rgba(30,20,10,0)'); f.fillStyle = g2; f.fillRect(x, 0, w, l); }
  for (let i = 0; i < 9; i++) { f.fillStyle = `rgba(${20 + r() * 20 | 0},${24 + r() * 16 | 0},${12 + r() * 8 | 0},${0.35 + r() * 0.35})`; torn(f, r, r() * W, yv(0.3 + r() * 3.6), (0.05 + r() * 0.3) * ppm, (0.04 + r() * 0.2) * ppm, 0.7, 30); f.fill(); }   // la muffa
  for (let i = 0; i < 4; i++) { f.fillStyle = `rgba(110,40,12,${0.25 + r() * 0.2})`; const x = r() * W; f.fillRect(x, yv(3.4), (0.03 + r() * 0.05) * ppm, (0.6 + r() * 1.4) * ppm); }   // la ruggine
  for (let i = 0; i < 3; i++) {   // le mani: qualcuno si è appoggiato, sporco di rosso
    const x = r() * W, y = yv(0.9 + r() * 1.1), s = 0.09 * ppm; f.fillStyle = 'rgba(90,8,6,.75)';
    f.beginPath(); f.ellipse(x, y, s * 0.55, s * 0.65, 0, 0, 7); f.fill();
    [[-0.5, -1.25, -0.4], [-0.18, -1.5, -0.1], [0.15, -1.5, 0.08], [0.45, -1.3, 0.3], [0.75, -0.2, 1.0]].forEach(([dx, dy, a]) => { f.save(); f.translate(x + dx * s, y + dy * s * 0.6); f.rotate(a); f.fillRect(-s * 0.1, -s * 0.5, s * 0.2, s * 0.8); f.restore(); });
    f.fillRect(x - s * 0.1, y, s * 0.12, s * (1 + r() * 2));
  }
  return { map: ripeti(toTex(c)), bump: ripeti(toTex(b, false)) };
}

/* il pavimento: scacchi bianchi e neri da stazione, consumati, sporchi di terra */
function pavimento(seed, hi) {
  const N = hi ? 512 : 256, r = rng(seed), c = canvas(N, N), f = c.getContext('2d'), b = canvas(N / 2, N / 2), fb = b.getContext('2d');
  const t = N / 10;   // 3 metri, 10 piastrelle
  fb.fillStyle = '#202020'; fb.fillRect(0, 0, N / 2, N / 2);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
    const chiara = (i + j) % 2 === 0, x = i * t + 1, y = j * t + 1;
    if (r() < 0.05) { f.fillStyle = '#2a1e14'; f.fillRect(x, y, t - 2, t - 2); continue; }
    f.fillStyle = chiara ? tinta('#bdb5a2', 0.8 + r() * 0.25) : tinta('#1c1917', 0.8 + r() * 0.4); f.fillRect(x, y, t - 2, t - 2);
    fb.fillStyle = '#c8c8c8'; fb.fillRect(x / 2, y / 2, (t - 2) / 2, (t - 2) / 2);
  }
  for (let i = 0; i < 90; i++) { f.fillStyle = `rgba(${30 + r() * 40 | 0},${20 + r() * 26 | 0},${10 + r() * 14 | 0},${0.15 + r() * 0.35})`; torn(f, r, r() * N, r() * N, 6 + r() * N * 0.12, 5 + r() * N * 0.09, 0.6, 22); f.fill(); }
  f.strokeStyle = 'rgba(8,6,4,.8)'; for (let i = 0; i < 14; i++) { f.lineWidth = 0.6 + r() * 1.2; f.beginPath(); let x = r() * N, y = r() * N; f.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * N * 0.15; y += (r() - 0.5) * N * 0.15; f.lineTo(x, y); } f.stroke(); }
  for (let i = 0; i < N * 6; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,230,190,.05)' : 'rgba(0,0,0,.14)'; f.fillRect(r() * N, r() * N, 1, 1); }
  return { map: ripeti(toTex(c)), bump: ripeti(toTex(b, false)) };
}

/* la volta: cemento nero di fuliggine, rigato dall'acqua */
function cemento(seed, hi) {
  const N = hi ? 512 : 256, r = rng(seed), c = canvas(N, N), f = c.getContext('2d');
  f.fillStyle = '#2b2622'; f.fillRect(0, 0, N, N);
  for (let i = 0; i < 70; i++) { const v = 25 + r() * 35 | 0; f.fillStyle = `rgba(${v},${v - 4},${v - 8},${0.3 + r() * 0.4})`; torn(f, r, r() * N, r() * N, 8 + r() * N * 0.18, 6 + r() * N * 0.14, 0.6, 22); f.fill(); }
  for (let i = 0; i < 30; i++) { f.fillStyle = `rgba(${70 + r() * 30 | 0},${60 + r() * 20 | 0},40,${0.08 + r() * 0.12})`; f.fillRect(r() * N, 0, 1 + r() * 5, N); }
  for (let i = 0; i < N * 5; i++) { f.fillStyle = r() > 0.5 ? 'rgba(255,240,210,.05)' : 'rgba(0,0,0,.18)'; f.fillRect(r() * N, r() * N, 1, 1); }
  return ripeti(toTex(c));
}

/* la carne: una trama bagnata, vene e grasso, che si tinge col colore di ogni organo */
function carneTex(seed) {
  const r = rng(seed), c = canvas(256, 256), f = c.getContext('2d');
  f.fillStyle = '#d8b4b0'; f.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(${120 + r() * 80 | 0},${30 + r() * 40 | 0},${40 + r() * 30 | 0},${0.15 + r() * 0.3})`; torn(f, r, r() * 256, r() * 256, 6 + r() * 30, 5 + r() * 24, 0.6, 18); f.fill(); }
  f.strokeStyle = 'rgba(70,10,30,.55)'; for (let i = 0; i < 40; i++) { f.lineWidth = 0.5 + r() * 2; f.beginPath(); let x = r() * 256, y = r() * 256; f.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; f.lineTo(x, y); } f.stroke(); }
  for (let i = 0; i < 50; i++) { f.fillStyle = `rgba(250,236,200,${0.2 + r() * 0.3})`; f.beginPath(); f.ellipse(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); f.fill(); }
  return ripeti(toTex(c));
}
/* la pelle dei morti: grigia, verdastra, coi lividi */
function pelleMorta(seed) {
  const r = rng(seed), c = canvas(256, 256), f = c.getContext('2d');
  f.fillStyle = '#a9a594'; f.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) { const k = r(); f.fillStyle = k < 0.4 ? `rgba(90,100,80,${0.15 + r() * 0.25})` : k < 0.7 ? `rgba(80,40,60,${0.12 + r() * 0.2})` : `rgba(40,30,24,${0.15 + r() * 0.2})`; torn(f, r, r() * 256, r() * 256, 5 + r() * 28, 4 + r() * 20, 0.6, 18); f.fill(); }
  f.strokeStyle = 'rgba(50,40,60,.4)'; for (let i = 0; i < 26; i++) { f.lineWidth = 0.5 + r(); f.beginPath(); let x = r() * 256, y = r() * 256; f.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; f.lineTo(x, y); } f.stroke(); }
  return ripeti(toTex(c));
}
/* il pelo dei trofei */
function peloTex(seed, base) {
  const r = rng(seed), c = canvas(256, 256), f = c.getContext('2d');
  f.fillStyle = base; f.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const x = r() * 256, y = r() * 256, l = 3 + r() * 6, v = r(); f.strokeStyle = v < 0.5 ? 'rgba(0,0,0,.22)' : 'rgba(255,248,235,.2)'; f.lineWidth = 0.8; f.beginPath(); f.moveTo(x, y); f.lineTo(x + (r() - 0.5) * 2, y + l); f.stroke(); }
  return ripeti(toTex(c));
}
/* le venature del legno */
function legnoTex(seed) {
  const r = rng(seed), c = canvas(128, 256), f = c.getContext('2d');
  f.fillStyle = '#b08a68'; f.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 70; i++) { const x0 = r() * 128, w = 0.5 + r() * 2.5; f.strokeStyle = `rgba(${40 + r() * 30 | 0},${20 + r() * 16 | 0},10,${0.15 + r() * 0.35})`; f.lineWidth = w; f.beginPath(); f.moveTo(x0, 0); for (let y = 0; y <= 256; y += 16) f.lineTo(x0 + Math.sin(y * 0.03 + i) * 4 + (r() - 0.5) * 2, y); f.stroke(); }
  for (let i = 0; i < 3; i++) { const x = r() * 128, y = r() * 256; f.strokeStyle = 'rgba(40,20,10,.5)'; for (let k = 1; k < 6; k++) { f.lineWidth = 1; f.beginPath(); f.ellipse(x, y, k * 3, k * 7, 0, 0, 7); f.stroke(); } }   // i nodi
  return ripeti(toTex(c));
}
/* la piuma: rachide, barbe, punta scura. Si ritaglia con alphaTest */
function piumaTex(seed) {
  const r = rng(seed), c = canvas(64, 256), f = c.getContext('2d');
  f.clearRect(0, 0, 64, 256);
  f.save(); f.beginPath(); f.moveTo(32, 2); f.bezierCurveTo(62, 40, 60, 180, 34, 254); f.lineTo(30, 254); f.bezierCurveTo(4, 180, 2, 40, 32, 2); f.clip();
  const g = f.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2a2320'); g.addColorStop(0.3, '#d8d0c0'); g.addColorStop(1, '#e8e0d0'); f.fillStyle = g; f.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 2) { f.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.1 + r() * 0.15})`; f.beginPath(); f.moveTo(32, y); f.lineTo(0, y - 14); f.moveTo(32, y); f.lineTo(64, y - 14); f.stroke(); }
  for (let i = 0; i < 5; i++) { f.clearRect(r() < 0.5 ? 0 : 40, 60 + r() * 180, 24, 3 + r() * 5); }   // le barbe strappate
  f.restore(); f.fillStyle = '#5a5248'; f.fillRect(31, 0, 2, 256);
  return toTex(c);
}
/* la neve dei televisori senza segnale: una sola tela per tutti, ogni tanto la scritta */
function neveTv() {
  const c = canvas(128, 96), f = c.getContext('2d'), t = toTex(c);
  const SCRITTE = ['ANCHE I CONIGLI', 'HANNO LE ALI', 'NON DIVENTARE', 'TRASPARENTE', 'LIMINAL', 'ED, TORNA A CASA'];
  let k = 0;
  return {
    t, disegna(tt) {
      if (c.__finto) return;
      const id = f.createImageData(128, 96), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 200; d[i] = v * 1.1; d[i + 1] = v * 0.86; d[i + 2] = v * 0.8; d[i + 3] = 255; }
      f.putImageData(id, 0, 0);
      if (Math.sin(tt * 0.7) > 0.2) { k = Math.floor(tt / 2.2) % SCRITTE.length; f.fillStyle = 'rgba(0,0,0,.7)'; f.fillRect(0, 36, 128, 26); f.fillStyle = '#ff3a2a'; f.font = 'bold 13px Arial, sans-serif'; f.textAlign = 'center'; f.fillText(SCRITTE[k], 64, 54); }
      t.needsUpdate = true;
    }
  };
}

/* un organo: una sfera deformata (bozze lente + pieghe fitte) */
/* il dettaglio delle geometrie curve: pieno sul computer, ridotto sul telefono (lo fissa buildCorridoio) */
let DETT = 1;
const sg = n => Math.max(6, Math.round(n * DETT));
function organo(raggio, scala, seed, lento, fitto, seg = 18) {
  seg = sg(seg);
  const geo = new THREE.SphereGeometry(raggio, seg, Math.round(seg * 0.75)), p = geo.attributes.position, v = new THREE.Vector3(), r = rng(seed);
  const a = [r() * 6, r() * 6, r() * 6, r() * 6];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const u = v.clone().normalize();
    const n = lento * (Math.sin(u.x * 3 + a[0]) * Math.sin(u.y * 2.6 + a[1]) + 0.5 * Math.sin(u.z * 3.4 + a[2])) + fitto * Math.sin(u.x * 23 + a[3]) * Math.sin(u.y * 19) * Math.sin(u.z * 21 + a[0]);
    v.multiplyScalar(1 + n); v.x *= scala[0]; v.y *= scala[1]; v.z *= scala[2]; p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals(); return geo;
}

/* le ali: un ventaglio di piume in tre file (remiganti lunghe, copritrici, piumino), aperto contro il muro.
   k = -1 sinistra, 1 destra. Restano dietro, verso -z */
function ala(M, r, k, n = 9) {
  const g = new THREE.Group();
  for (let fila = 0; fila < 3; fila++) {
    const nf = fila === 0 ? n : fila === 1 ? n - 2 : n - 4, base = fila === 0 ? 0.26 : fila === 1 ? 0.17 : 0.1;
    for (let i = 0; i < nf; i++) {
      const lung = base + i * (fila === 0 ? 0.034 : 0.022) + r() * 0.035, a = (0.12 + i * (1.2 / nf)) * k;
      const p = new THREE.Mesh(M.piumaG, fila === 2 ? M.piumino : M.piuma); p.scale.set(lung * (fila === 2 ? 0.45 : 0.3), lung, 1);
      p.position.set(Math.sin(a) * 0.02 * (fila + 1), -fila * 0.012, i * 0.0018 + fila * 0.012);
      p.rotation.set(fila * 0.06, 0, -a - k * 0.35 + (r() - 0.5) * 0.06); g.add(p);
    }
  }
  // l'osso dell'ala, sotto le piume: il gomito sporge
  const os = new THREE.Mesh(M.ossoAlaG, M.pelo); os.rotation.z = -k * 0.9; os.position.set(k * 0.07, 0.07, -0.006); g.add(os);
  return g;
}

/* lo scudo da trofeo, sagomato: due lobi in alto, la punta in basso */
function formaScudo(w, h) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x, y * 0.72); s.quadraticCurveTo(-x * 0.55, y * 1.12, 0, y * 0.86); s.quadraticCurveTo(x * 0.55, y * 1.12, x, y * 0.72);
  s.bezierCurveTo(x * 1.06, -y * 0.1, x * 0.6, -y * 0.7, 0, -y); s.bezierCurveTo(-x * 0.6, -y * 0.7, -x * 1.06, -y * 0.1, -x, y * 0.72);
  return s;
}

/* la testa di coniglio impagliata: cranio, guance, cuscinetti dei baffi, naso, denti, occhi di vetro
   con le palpebre, orecchie col dentro rosa (una piegata), i baffi. Guarda +z */
function testaConiglio(M, r, rossi, corna) {
  const testa = new THREE.Group();
  testa.add(new THREE.Mesh(M.testaG, M.pelo));
  [-1, 1].forEach(k => {
    const gu = new THREE.Mesh(M.guanciaG, M.pelo); gu.position.set(k * 0.075, -0.035, 0.06); testa.add(gu);
    const cu = new THREE.Mesh(M.cuscinoG, M.pelo); cu.position.set(k * 0.026, -0.05, 0.165); testa.add(cu);
    const o = new THREE.Mesh(M.occhioG, rossi ? M.occhioRosso : M.occhio); o.position.set(k * 0.098, 0.035, 0.068); o.scale.set(0.8, 1, 1); testa.add(o);
    const lu = new THREE.Mesh(M.lucciolaG, M.luccica); lu.position.set(k * 0.106, 0.05, 0.086); testa.add(lu);
    const pa = new THREE.Mesh(M.palpebraG, M.pelo); pa.position.copy(o.position); pa.rotation.set(0.3, k * 0.5, 0); testa.add(pa);
    const piega = r() < 0.35;
    const orG = new THREE.Group(); orG.position.set(k * 0.05, 0.13, -0.03); orG.rotation.set(-0.35, 0, -k * (0.16 + r() * 0.28)); testa.add(orG);
    const or = new THREE.Mesh(M.orecchioG, M.pelo); or.position.y = 0.15; or.scale.z = 0.38; orG.add(or);
    const dentro = new THREE.Mesh(M.orecchioDentroG, M.rosa); dentro.position.set(0, 0.15, 0.022); dentro.scale.z = 0.2; orG.add(dentro);
    if (piega) { orG.rotation.z += -k * 0.5; orG.rotation.x -= 0.4; }
    for (let w = 0; w < 4; w++) { const b = new THREE.Mesh(M.baffoG, M.baffo); b.position.set(k * 0.05, -0.05 + w * 0.008, 0.17); b.rotation.set(0, k * (1.25 + w * 0.08), (w - 1.5) * 0.12 * k); testa.add(b); }
    if (corna) { const c = new THREE.Mesh(M.cornoG, M.osso); c.position.set(k * 0.07, 0.11, 0.02); c.rotation.set(-0.3, 0, -k * 0.5); testa.add(c); const c2 = new THREE.Mesh(M.cornoG, M.osso); c2.scale.setScalar(0.5); c2.position.set(k * 0.11, 0.19, 0.02); c2.rotation.set(-0.2, 0, -k * 1.2); testa.add(c2); }
  });
  const muso = new THREE.Mesh(M.musoG, M.pelo); muso.position.set(0, -0.03, 0.115); testa.add(muso);
  const naso = new THREE.Mesh(M.nasoG, M.naso); naso.position.set(0, -0.012, 0.188); naso.rotation.x = Math.PI / 2 + 0.3; testa.add(naso);
  const labbro = new THREE.Mesh(M.labbroG, M.naso); labbro.position.set(0, -0.042, 0.178); testa.add(labbro);
  [-1, 1].forEach(k => { const d = new THREE.Mesh(M.denteG, M.osso); d.position.set(k * 0.011, -0.085, 0.165); testa.add(d); });   // i denti lunghi
  const mento = new THREE.Mesh(M.mentoG, M.pelo); mento.position.set(0, -0.09, 0.12); testa.add(mento);
  return testa;
}

/* il trofeo: lo scudo di legno sagomato col bordo d'ottone e la targa, il collare di pelo,
   la testa di coniglio impagliata, le ali aperte dietro. Guarda +z (si appende con la schiena a z=0) */
function trofeo(M, seed, { corna = false, rossi = false, scudo = true, ali = true } = {}) {
  const g = new THREE.Group(), r = rng(seed);
  if (scudo) {
    const s = new THREE.Mesh(M.scudoG, M.legno); s.position.z = 0.012; g.add(s);
    const fondo = new THREE.Mesh(M.scudoBordoG, M.ottone); fondo.position.z = 0.0; g.add(fondo);
    const pannello = new THREE.Mesh(M.scudoPannelloG, M.legnoScuro); pannello.position.z = 0.05; g.add(pannello);
    const targa = new THREE.Mesh(M.targaG, M.targhe[seed % M.targhe.length]); targa.position.set(0, -0.27, 0.07); targa.rotation.x = -0.12; g.add(targa);
    [-1, 1].forEach(k => { const v = new THREE.Mesh(M.viteG, M.ottone); v.position.set(k * 0.09, -0.27, 0.075); v.rotation.x = Math.PI / 2; g.add(v); });
  }
  if (ali) [-1, 1].forEach(k => { const a = ala(M, r, k); a.position.set(k * 0.1, 0.06, 0.07); a.rotation.z = k * -0.2; g.add(a); });
  const collo = new THREE.Mesh(M.colloG, M.pelo); collo.rotation.x = Math.PI / 2; collo.position.z = 0.12; g.add(collo);
  for (let i = 0; i < 16; i++) {   // il collare di pelo, arruffato, dove la testa entra nello scudo
    const a = i / 16 * Math.PI * 2, c = new THREE.Mesh(M.ciuffoG, M.pelo);
    c.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.11, 0.07); c.rotation.set(0, 0, a - Math.PI / 2); c.rotateX(0.9 + r() * 0.4); c.scale.setScalar(0.8 + r() * 0.5); g.add(c);
  }
  const testa = testaConiglio(M, r, rossi, corna); testa.position.set(0, 0.03, 0.22); testa.rotation.set(0.2, (r() - 0.5) * 0.3, (r() - 0.5) * 0.2); g.add(testa);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}

/* una marionetta impiccata: testa di porcellana crepata coi capelli, il cappio, il colletto a gorgiera,
   il corsetto, la gonna a pieghe strappata, gli snodi di legno a sfera, le mani con le dita, le scarpe.
   Il gruppo ha l'origine al nodo (in alto); tutto il resto pende sotto */
function marionetta(M, seed, corda) {
  const r = rng(seed), g = new THREE.Group(), vest = M.vestiti[seed % M.vestiti.length];
  const fune = new THREE.Mesh(M.funeG, M.fune); fune.scale.y = corda; fune.position.y = -corda / 2; g.add(fune);
  const corpo = new THREE.Group(); corpo.position.y = -corda; g.add(corpo);
  const nodo = new THREE.Mesh(M.nodoG, M.fune); nodo.position.y = -0.21; nodo.rotation.x = Math.PI / 2; corpo.add(nodo);
  const spire = new THREE.Mesh(M.spireG, M.fune); spire.position.set(0.03, -0.1, -0.02); corpo.add(spire);
  const tg = new THREE.Group(); tg.position.y = -0.11; tg.rotation.set(0.3 + r() * 0.3, -Math.PI / 2 + (r() - 0.5) * 0.6, (r() < 0.5 ? 1 : -1) * (0.45 + r() * 0.35)); corpo.add(tg);
  tg.add(new THREE.Mesh(M.testaMG, M.faccia));
  const cap = new THREE.Mesh(M.capelliG, M.capelli[seed % M.capelli.length]); cap.rotation.set(-0.25, 0, 0); tg.add(cap);
  for (let i = 0; i < 9; i++) { const a = Math.PI * 0.15 + i / 8 * Math.PI * 0.7 + Math.PI, c = new THREE.Mesh(M.ciocca, M.capelli[seed % M.capelli.length]); c.position.set(Math.cos(a) * 0.088, -0.03 - r() * 0.03, Math.sin(a) * 0.088); c.rotation.set((r() - 0.5) * 0.3, -a, 0.1); c.scale.y = 0.7 + r() * 0.7; tg.add(c); }
  const collo = new THREE.Mesh(M.colloMG, M.legnoM); collo.position.y = -0.235; corpo.add(collo);
  const gorgiera = new THREE.Mesh(M.gorgieraG, M.pizzo); gorgiera.position.y = -0.262; corpo.add(gorgiera);
  const busto = new THREE.Mesh(M.bustoG, vest); busto.position.y = -0.39; corpo.add(busto);
  const lacci = new THREE.Mesh(M.lacciG, M.pizzo); lacci.position.set(0, -0.4, 0.068); corpo.add(lacci);
  const gonna = new THREE.Mesh(M.gonnaG, vest); gonna.position.y = -0.47; corpo.add(gonna);
  const sotto = new THREE.Mesh(M.sottogonnaG, M.pizzo); sotto.position.y = -0.48; corpo.add(sotto);
  const arti = [];
  const arto = (x, y, l1, l2, gamba) => {
    const sp = new THREE.Group(); sp.position.set(x, y, 0); corpo.add(sp);
    sp.add(new THREE.Mesh(M.giuntoG, M.legnoM));
    const a = new THREE.Mesh(gamba ? M.artoG : M.manicaG, gamba ? M.calza : vest); a.scale.y = l1; sp.add(a);
    const gom = new THREE.Group(); gom.position.y = -l1; sp.add(gom);
    gom.add(new THREE.Mesh(M.giuntoG, M.legnoM));
    const b = new THREE.Mesh(M.artoG, gamba ? M.calza : M.legnoM); b.scale.y = l2; gom.add(b);
    if (!gamba) { const pol = new THREE.Mesh(M.polsinoG, M.pizzo); pol.position.y = -0.01; gom.add(pol); }
    const m = new THREE.Mesh(gamba ? M.piedeG : M.manoG, gamba ? M.scarpa : M.legnoM); m.position.set(0, -l2 - 0.02, gamba ? 0.035 : 0); gom.add(m);
    const o = { sp, gom, f: r() * 6, k: 0.08 + r() * 0.12 }; arti.push(o);
    sp.rotation.set((r() - 0.5) * 0.3, 0, (gamba ? 1 : 2.2) * (x < 0 ? 0.08 : -0.08) + (r() - 0.5) * 0.3); gom.rotation.x = (gamba ? 0.1 : 0.3) + r() * 0.4;
  };
  arto(-0.13, -0.29, 0.2, 0.19, false); arto(0.13, -0.29, 0.2, 0.19, false);
  arto(-0.055, -0.66, 0.24, 0.23, true); arto(0.055, -0.66, 0.24, 0.23, true);
  // la croce di legno del burattinaio, ancora appesa sopra la testa, coi fili
  const croce = new THREE.Group(); croce.position.y = 0.32; croce.rotation.z = (r() - 0.5) * 0.4; corpo.add(croce);
  const c1 = new THREE.Mesh(M.asticciolaG, M.legnoM); croce.add(c1); const c2 = new THREE.Mesh(M.asticciolaG, M.legnoM); c2.rotation.y = Math.PI / 2; croce.add(c2);
  [-1, 1].forEach(k => { const p = new THREE.Mesh(M.pomoG, M.legnoM); p.position.set(k * 0.19, 0, 0); croce.add(p); const q = new THREE.Mesh(M.pomoG, M.legnoM); q.position.set(0, 0, k * 0.19); croce.add(q); });
  const fili = new THREE.BufferGeometry().setFromPoints([[-0.19, 0.32, 0], [-0.16, -0.7, 0.02], [0.19, 0.32, 0], [0.16, -0.68, 0.02], [0, 0.32, -0.19], [-0.06, -0.95, 0], [0, 0.32, 0.19], [0.06, -0.95, 0], [-0.1, 0.32, 0], [-0.09, -0.12, 0], [0.1, 0.32, 0], [0.09, -0.12, 0]].map(p => new THREE.Vector3(...p)));
  corpo.add(new THREE.LineSegments(fili, M.filo));
  return { g, corpo, arti, f: r() * 6, amp: 0.05 + r() * 0.06, giro: (r() - 0.5) * 0.4 };
}

/* i pezzi dei morti, fatti una volta sola: il busto scavato con le costole, il cranio, la mascella, il braccio magro */
let _PM = null;
function pezziMorti() {
  if (_PM) return _PM;
  // il busto: una capsula schiacciata, le costole in rilievo davanti e sui fianchi, la pancia incavata, le clavicole
  const busto = new THREE.CapsuleGeometry(0.16, 0.3, sg(10), sg(24)), p = busto.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fronte = z > -0.02, costole = y > -0.05 && y < 0.24 ? Math.max(0, Math.sin((y + 0.05) * 52)) : 0;
    let k = 1;
    if (fronte) k -= costole * 0.07 * (0.4 + Math.abs(x) * 4); else k -= costole * 0.035;
    if (y < -0.06 && fronte) k -= 0.12 * Math.min(1, (-0.06 - y) * 8) * (1 - Math.abs(x) * 3);   // la pancia incavata
    if (Math.abs(x) < 0.02 && fronte && y > -0.05) k -= 0.04;   // lo sterno
    x *= k * 1.12; z *= k * 0.72; if (y > 0.22) { x *= 1 + (y - 0.22) * 1.6; }   // le spalle
    p.setXYZ(i, x, y, z);
  }
  busto.computeVertexNormals();
  const clav = [-1, 1].map(k => new THREE.CapsuleGeometry(0.012, 0.13, 2, 6).rotateZ(k * 1.35).translate(k * 0.08, 0.3, 0.09));
  // il cranio: la volta, gli zigomi in fuori, le guance scavate, il naso a cresta
  const cranio = new THREE.SphereGeometry(0.1, sg(22), sg(18)), q = cranio.attributes.position;
  for (let i = 0; i < q.count; i++) {
    let x = q.getX(i), y = q.getY(i), z = q.getZ(i);
    if (z > 0.02 && y < 0.0 && y > -0.07) { const sc = 1 - 0.18 * Math.exp(-((Math.abs(x) - 0.06) ** 2) / 0.0006); x *= sc; z *= sc; }   // le guance scavate
    if (z > 0.06 && Math.abs(y - 0.015) < 0.02) { x *= 1.06; }   // gli zigomi
    if (z > 0.07 && Math.abs(x) < 0.015 && y < 0.03 && y > -0.03) z += 0.012 * (1 - Math.abs(x) / 0.015);   // il naso
    if (y < -0.05) { x *= 0.86; z *= 0.95; }
    q.setXYZ(i, x * 0.9, y * 1.08, z);
  }
  cranio.computeVertexNormals();
  const mascella = new THREE.CapsuleGeometry(0.035, 0.06, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.7, 1.3);
  const arto = new THREE.LatheGeometry([[0, 0], [0.034, 0.01], [0.036, 0.06], [0.026, 0.2], [0.03, 0.36], [0.036, 0.42], [0.03, 0.46], [0, 0.47]].map(([x, y]) => new THREE.Vector2(x, y)), 10).scale(1, 1 / 0.47, 1);
  const dito = new THREE.CapsuleGeometry(0.0075, 0.03, 2, 6).translate(0, 0.015, 0);
  const dente = new THREE.BoxGeometry(0.008, 0.016, 0.006);
  const ciocca = new THREE.CylinderGeometry(0.004, 0.0015, 1, 3).translate(0, -0.5, 0);
  const straccio = new THREE.PlaneGeometry(0.12, 0.3, 2, 6); { const s2 = straccio.attributes.position; for (let i = 0; i < s2.count; i++) s2.setZ(i, Math.sin(s2.getY(i) * 20 + s2.getX(i) * 9) * 0.012); straccio.computeVertexNormals(); }
  _PM = { busto, clav: mergeGeometries(clav), cranio, mascella, arto, dito, dente, ciocca, straccio, zolla: new THREE.DodecahedronGeometry(0.035, 0), nocca: new THREE.SphereGeometry(0.03, 10, 8) };
  return _PM;
}

/* un morto che esce dal pavimento: si costruisce con l'origine a terra, i pezzi sotto non si vedono */
function cadavere(M, seed, tipo) {
  const g = new THREE.Group(), r = rng(seed), attacchi = [], PM = pezziMorti(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const pezzo = (geo, mat, pos, rot, sc, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (rot) m.rotation.set(...rot); if (sc) m.scale.set(...sc); (par || g).add(m); if (!par) attacchi.push(m); return m; };
  const busto = (pos, rot, sc) => {
    const b = pezzo(PM.busto, M.pelle, pos, rot, sc);
    pezzo(PM.clav, M.pelle, [0, 0, 0], null, null, b);
    for (let i = 0; i < 2 + (r() * 2 | 0); i++) { const st = pezzo(PM.straccio, M.straccio, [(r() - 0.5) * 0.2, -0.1 - r() * 0.15, 0.1 + r() * 0.02], [0.1, (r() - 0.5) * 0.6, (r() - 0.5) * 0.5], [0.8 + r(), 0.6 + r() * 0.6, 1], b); st.material = M.straccio; }
    for (let i = 0; i < 5; i++) pezzo(PM.zolla, M.terra, [(r() - 0.5) * 0.3, -0.25 + r() * 0.3, (r() - 0.3) * 0.2], [r() * 3, r() * 3, 0], [0.6 + r(), 0.5 + r() * 0.5, 0.6 + r()], b);
    return b;
  };
  const testa = (pos, rot, aperta = 0.5) => {
    const t = pezzo(PM.cranio, M.pelle, pos, rot, [1, 1, 1]);
    [-1, 1].forEach(k => {
      pezzo(M.orbitaG, M.buio, [k * 0.036, 0.022, 0.078], null, [1, 0.85, 0.7], t);
      pezzo(M.occhioMG, M.occhioM, [k * 0.036, 0.018, 0.074], null, null, t);
      pezzo(PM.nocca, M.pelle, [k * 0.088, 0.0, -0.005], null, [0.35, 0.7, 0.5], t);   // le orecchie
    });
    const m = pezzo(PM.mascella, M.pelle, [0, -0.075 - aperta * 0.02, 0.035], [aperta * 0.5, 0, 0], null, t);
    pezzo(M.boccaG, M.buio, [0, -0.06 - aperta * 0.012, 0.072], null, [1.5, 0.9 + aperta * 1.4, 0.6], t);
    for (let d = 0; d < 7; d++) { pezzo(PM.dente, M.denti, [-0.024 + d * 0.008, -0.045, 0.082 - Math.abs(d - 3) * 0.003], [0, 0, (r() - 0.5) * 0.3], null, t); if (r() < 0.7) pezzo(PM.dente, M.denti, [-0.02 + d * 0.007, 0.02, 0.05 - Math.abs(d - 3) * 0.003], [0, 0, (r() - 0.5) * 0.3], null, m); }
    for (let c = 0; c < 9; c++) { const a = r() * Math.PI * 2, e = r() * 0.9; const h = pezzo(PM.ciocca, M.capelli, [Math.cos(a) * 0.07 * Math.sin(e + 0.4), 0.06 + Math.cos(e) * 0.03, Math.sin(a) * 0.07 * Math.sin(e + 0.4) - 0.02], [(r() - 0.5) * 1.2, 0, (r() - 0.5) * 1.2], [1, 0.12 + r() * 0.2, 1], t); void h; }
    return t;
  };
  const braccio = (spalla, dir, piega, artiglio = 0.6) => {   // dalla spalla verso dir, il gomito ossuto, il polso, la mano a cinque dita piegate
    const s = V(...spalla), d = V(...dir).normalize();
    const gomito = s.clone().addScaledVector(d, 0.29), d2 = d.clone().add(V(...piega)).normalize(), polso = gomito.clone().addScaledVector(d2, 0.27);
    const seg = (a, b, rad) => { const m = new THREE.Mesh(PM.arto, M.pelle); m.position.copy(a); m.scale.set(rad, a.distanceTo(b), rad); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); attacchi.push(m); return m; };
    seg(s, gomito, 1.1); seg(gomito, polso, 0.85);
    const ng = new THREE.Mesh(PM.nocca, M.pelle); ng.position.copy(gomito); ng.scale.setScalar(1.05); g.add(ng);
    const mano = new THREE.Group(); mano.position.copy(polso); mano.quaternion.setFromUnitVectors(V(0, 1, 0), d2); mano.rotateY((r() - 0.5) * 1.2); g.add(mano);
    const palmo = new THREE.Mesh(M.palmoG, M.pelle); palmo.position.y = 0.045; mano.add(palmo);
    for (let i = 0; i < 4; i++) {
      const base = new THREE.Group(); base.position.set(-0.03 + i * 0.02, 0.09, 0); base.rotation.x = artiglio * (0.4 + r() * 0.5); mano.add(base);
      const f1 = new THREE.Mesh(PM.dito, M.pelle); f1.scale.y = 1.1 - Math.abs(i - 1.5) * 0.12; base.add(f1);
      const sec = new THREE.Group(); sec.position.y = 0.035; sec.rotation.x = artiglio * (0.6 + r() * 0.6); base.add(sec);
      const f2 = new THREE.Mesh(PM.dito, M.pelle); f2.scale.set(0.85, 0.85, 0.85); sec.add(f2);
      const un = new THREE.Mesh(M.unghiaG, M.unghia); un.position.set(0, 0.03, 0.005); sec.add(un);
    }
    const pol = new THREE.Group(); pol.position.set(0.045, 0.045, 0.01); pol.rotation.set(0.3, 0, -0.8); mano.add(pol); pol.add(new THREE.Mesh(PM.dito, M.pelle));
    return polso;
  };
  if (tipo === 0) {   // esce fino al petto, la testa rovesciata, un braccio che chiede aiuto al soffitto
    busto([0, 0.1, 0], [-0.45, 0, 0.1]);
    const collo = pezzo(M.colloCG, M.pelle, [0.01, 0.36, -0.11], [-0.75, 0, 0.12]); void collo;
    testa([0.02, 0.45, -0.17], [-0.9, 0.2, 0.15], 1);
    braccio([0.19, 0.3, -0.05], [0.25, 1, 0.25], [0, 0.4, -0.3], 0.4);
    braccio([-0.19, 0.26, -0.05], [-0.7, -0.6, 0.2], [0, -0.5, 0], 1.1);
  } else if (tipo === 1) {   // disteso, mezzo affondato: la faccia girata, una mano ad artiglio, l'altra che graffia il pavimento
    busto([0, 0.07, 0], [Math.PI / 2, 0, 0.1], [1, 1, 0.8]);
    pezzo(M.colloCG, M.pelle, [0.02, 0.07, 0.31], [Math.PI / 2, 0, 0.3]);
    testa([0.03, 0.06, 0.43], [-Math.PI / 2 + 0.3, 0, 0.7], 0.8);
    braccio([-0.1, 0.0, -0.3], [0, 1, -0.5], [0, -1.4, -0.4], 1.2);
    braccio([0.22, 0.02, 0.18], [0.4, 1, 0.1], [0, 0.2, 0.4], 0.8);
  } else if (tipo === 2) {   // solo la testa fino al naso, e due braccia che escono intorno
    testa([0, 0.03, 0], [-0.25, 0.3, 0], 0.6);
    braccio([-0.3, -0.1, 0.1], [-0.3, 1, 0.3], [0.1, 0.5, 0.4], 0.9);
    braccio([0.32, -0.12, -0.05], [0.4, 1, -0.2], [-0.2, 0.3, -0.5], 0.5);
  } else {   // la schiena inarcata che riemerge, la spina dorsale fuori, la testa ancora dentro la terra
    busto([0, 0.06, 0], [Math.PI / 2 - 0.5, 0, 0], [1.05, 1.1, 0.85]);
    for (let v = 0; v < 9; v++) pezzo(M.vertebraG, M.osso, [0, 0.13 + Math.sin(v / 8 * Math.PI) * 0.05, -0.2 + v * 0.05], [Math.PI / 2 - 0.5 + v * 0.06, 0, 0]);
    braccio([0.2, 0.05, 0.12], [0.6, 0.6, 0.5], [0, -1.2, 0.3], 1.3);
    braccio([-0.2, 0.0, 0.05], [-0.8, 0.3, 0.3], [0, -0.8, 0], 1.0);
  }
  // la terra smossa intorno, le piastrelle sollevate e rotte
  const tumulo = new THREE.Mesh(M.tumuloG, M.terra); tumulo.scale.set(0.85 + r() * 0.3, 0.16, 0.85 + r() * 0.3); tumulo.position.y = -0.04; tumulo.receiveShadow = true; g.add(tumulo);
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = 0.3 + r() * 0.4, z2 = new THREE.Mesh(PM.zolla, M.terra); z2.position.set(Math.cos(a) * d, 0.04, Math.sin(a) * d); z2.scale.set(1 + r() * 1.5, 0.6 + r(), 1 + r() * 1.5); g.add(z2); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 0.55 + r() * 0.45, s = new THREE.Mesh(M.cocciG, r() < 0.5 ? M.coccioChiaro : M.coccioScuro); s.position.set(Math.cos(a) * d, 0.03 + r() * 0.05, Math.sin(a) * d); s.rotation.set((r() - 0.5) * 1.3, r() * 3, (r() - 0.5) * 1.3); s.scale.set(0.6 + r() * 0.8, 1, 0.6 + r() * 0.8); g.add(s); }
  g.updateMatrixWorld(true);
  return { g, attacchi };
}

/* le radici e i filamenti: da un punto del morto, fuori, giù nella terra. Tante curve, un disegno solo */
function radici(cad, r, n, spesse, fini) {
  const v = new THREE.Vector3(), box = new THREE.Box3();
  for (let i = 0; i < n; i++) {
    const m = cad.attacchi[(r() * cad.attacchi.length) | 0];
    box.setFromObject(m); box.getCenter(v); v.x += (r() - 0.5) * 0.12; v.y = Math.max(0.03, v.y + (r() - 0.5) * 0.15); v.z += (r() - 0.5) * 0.12;
    const a = r() * 6.28, d = 0.6 + r() * 1.1, alto = r() * 0.25;
    const pts = [v.clone(), new THREE.Vector3(v.x + Math.cos(a) * d * 0.3, v.y + alto, v.z + Math.sin(a) * d * 0.3), new THREE.Vector3(v.x + Math.cos(a + (r() - 0.5)) * d * 0.7, 0.02 + r() * 0.04, v.z + Math.sin(a + (r() - 0.5)) * d * 0.7), new THREE.Vector3(v.x + Math.cos(a) * d, -0.12, v.z + Math.sin(a) * d)];
    const fine = r() < 0.4;
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, fine ? 0.003 + r() * 0.004 : 0.007 + r() * 0.012, 4, false);
    geo.applyMatrix4(cad.g.matrix); (fine ? fini : spesse).push(geo);
  }
  // due radici si avvolgono intorno a un braccio, dalla terra in su
  for (let k = 0; k < 2; k++) {
    const m = cad.attacchi[cad.attacchi.length - 1 - k]; if (!m) break;
    box.setFromObject(m); const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), pts = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * 9 + k * 3; pts.push(new THREE.Vector3(c.x + Math.cos(a) * (0.05 + s.x * 0.3), Math.max(-0.1, c.y - s.y * 0.5 + t * s.y), c.z + Math.sin(a) * (0.05 + s.z * 0.3))); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.006, 4, false); geo.applyMatrix4(cad.g.matrix); spesse.push(geo);
  }
}

/* le ragnatele: raggi e spirale, linee sottili */
function ragnatela(raggio, seed) {
  const r = rng(seed), raggi = 9 + (r() * 5 | 0), pts = [];
  const ang = []; for (let i = 0; i < raggi; i++) ang.push(i / raggi * Math.PI * 2 + (r() - 0.5) * 0.3);
  ang.forEach(a => { const l = raggio * (0.7 + r() * 0.3); pts.push(0, 0, 0, Math.cos(a) * l, Math.sin(a) * l, 0); });
  for (let giro = 1; giro < 12; giro++) {
    const rr = raggio * giro / 12;
    for (let i = 0; i < raggi; i++) { const a = ang[i], b = ang[(i + 1) % raggi], q = rr * (0.92 + r() * 0.16); if (r() < 0.08) continue; pts.push(Math.cos(a) * q, Math.sin(a) * q, 0, Math.cos(b) * q * 0.97, Math.sin(b) * q * 0.97, 0); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb8b0a0, transparent: true, opacity: 0.16, depthWrite: false }));
}

/* il cartello: un canvas con testo, su un piano */
function cartello(w, h, disegna, opz = {}) {
  const px = 256, c = canvas(w * px, h * px), f = c.getContext('2d'); disegna(f, c.width, c.height);
  const mat = opz.luce ? new THREE.MeshBasicMaterial({ map: toTex(c), toneMapped: false, transparent: !!opz.trasp }) : new THREE.MeshStandardMaterial({ map: toTex(c), roughness: 0.6, transparent: !!opz.trasp });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

/* i video del muro dei tubi del sito: qui passano uno alla volta, su tutti gli schermi insieme */
const VIDEO_MURO = ['DSSlnXeicsQ', 'TzRSjsjwbbY', 'aSD5oB4C2k0', '7Nyp5zsjTrs', 'yHmR2vto5jY', 'IA8NHwhZ0mE', '3wkQ1VnV9MQ', '2Jwhzy_S8os', 'J3xjF9M7McU', 'kdEGkCbDpNo', 'ljEb-Hk1RXM', 'ewnP55nij-w', 'ydTiEnOoZOw', 'd15N1SJYna8', 'JVGrP0rJb6I', 'OLdtHKF-bF0', 'mBuTbn52NwU', 'pSX-55V5WDs', 'gooO59AD_rs', 'JssRfsHdp7E', 'sTxUuiy72gg', 'idShNGihgTo', 'HazCE6VEUZg', 'Jr15_es8qso', '1UVq6lwP8RY', 'd4vJcflAObA'];

let metroQui = null;
export function buildCorridoio(scene, ctx) {
  const { quality, view } = ctx;
  const hi = quality.high;
  DETT = hi ? 1 : 0.6; _PM = null;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [], colliders = [];
  const at = (x, y, z) => [x, Y + y, z];
  const L = Z1 - Z0, Wc = X1 - X0, ZM = (Z0 + Z1) / 2;
  const say = t => ctx.say && ctx.say(t);
  const coperture = [];   // le cose che nascondono uno schermo (per i video)

  /* ================= IL GUSCIO: muri piastrellati, pavimento a scacchi, la volta ================= */
  const tm = muroStazione(41, hi);
  const muroM = new THREE.MeshStandardMaterial({ map: tm.map, bumpMap: tm.bump, bumpScale: 1.4, roughness: 0.62, metalness: 0.04 });
  const tp = pavimento(42, hi);
  const pavM = new THREE.MeshStandardMaterial({ map: tp.map, bumpMap: tp.bump, bumpScale: 1.2, roughness: 0.75 });
  const voltaM = new THREE.MeshStandardMaterial({ map: cemento(43, hi), roughness: 0.95, side: THREE.DoubleSide });
  const ferroM = new THREE.MeshStandardMaterial({ color: 0x241e1a, roughness: 0.55, metalness: 0.6 });
  const SC0 = -1.6, SC1 = 1.6, SZ = -21;   // la bocca delle scale della metro, in fondo
  const piano = (x0, x1, z0, z1) => { const geo = uvScala(new THREE.PlaneGeometry(x1 - x0, z1 - z0), (x1 - x0) / 3, (z1 - z0) / 3); const m = new THREE.Mesh(geo, pavM); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; g.add(m); return m; };
  piano(X0, X1, SZ, Z1); piano(X0, SC0, Z0, SZ); piano(SC1, X1, Z0, SZ);
  // i muri lunghi
  [[X0, Math.PI / 2], [X1, -Math.PI / 2]].forEach(([x, ry]) => { const m = new THREE.Mesh(uvScala(new THREE.PlaneGeometry(L, H), L / 4, 1), muroM); m.position.set(x, H / 2, ZM); m.rotation.y = ry; m.receiveShadow = true; g.add(m); coperture.push(m); });
  // le testate: quella dell'ingresso piena, quella in fondo con l'arco delle scale
  {
    const sv = new THREE.Shape(); sv.moveTo(X0, 0); sv.lineTo(X1, 0); sv.lineTo(X1, H); sv.lineTo(X0, H); sv.lineTo(X0, 0);
    const ingresso = new THREE.Mesh(uvScala(new THREE.ShapeGeometry(sv), 1 / 4, 1 / H), muroM); ingresso.position.z = Z1; ingresso.rotation.y = Math.PI; g.add(ingresso);
    const sf = new THREE.Shape(); sf.moveTo(X0, 0); sf.lineTo(SC0, 0); sf.lineTo(SC0, 2.2); sf.absellipse(0, 2.2, -SC0, 0.55, Math.PI, 0, true); sf.lineTo(SC1, 0); sf.lineTo(X1, 0); sf.lineTo(X1, H); sf.lineTo(X0, H); sf.lineTo(X0, 0);
    const geoF = new THREE.ShapeGeometry(sf); const uv = geoF.attributes.uv, pp = geoF.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) - X0) / 4, pp.getY(i) / H);
    const fondo = new THREE.Mesh(geoF, muroM); fondo.position.z = Z0; fondo.receiveShadow = true; g.add(fondo); coperture.push(fondo);
    // le lunette sotto la volta
    const sl = new THREE.Shape(); sl.moveTo(X1, H); sl.absellipse(0, H, X1, VOLTA, 0, Math.PI, false); sl.lineTo(X1, H);
    const gl = uvScala(new THREE.ShapeGeometry(sl), 1 / 4, 1 / 4);
    const l1 = new THREE.Mesh(gl, voltaM); l1.position.z = Z0; g.add(l1); const l2 = new THREE.Mesh(gl, voltaM); l2.position.z = Z1; l2.rotation.y = Math.PI; g.add(l2);
  }
  // la volta a botte
  {
    const geo = new THREE.PlaneGeometry(1, 1, 28, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, w = p.getY(i) + 0.5, a = u * Math.PI; p.setXYZ(i, X1 * Math.cos(a), H + VOLTA * Math.sin(a), Z1 - w * L); }
    geo.computeVertexNormals(); uvScala(geo, 15 / 4, L / 4);
    const volta = new THREE.Mesh(geo, voltaM); g.add(volta);
  }
  // le costole di ferro della volta e le lesene sui muri, a ogni campata; le colonne in mezzo
  const CAMPATE = [-3, -8, -13, -18, -23];
  {
    const costole = [], lesene = [], colonne = [];
    CAMPATE.forEach(z => {
      const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI; pts.push(new THREE.Vector3(X1 * 0.985 * Math.cos(a), H + VOLTA * 0.97 * Math.sin(a), z)); }
      costole.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.08, 5, false));
      [X0 + 0.07, X1 - 0.07].forEach(x => { lesene.push(uvScala(new THREE.BoxGeometry(0.14, H - 2.5, 0.4), 0.1, (H - 2.5) / H).translate(x, 2.5 + (H - 2.5) / 2, z)); lesene.push(new THREE.BoxGeometry(0.2, 0.12, 0.5).translate(x, 2.48, z)); });   // le lesene partono dalla mensola: sotto resta il muro per le scritte
      [-3, 3].forEach(x => {
        const hc = H + VOLTA * Math.sin(Math.acos(Math.abs(x) / X1));
        colonne.push(uvScala(new THREE.BoxGeometry(0.56, hc, 0.56), 0.14, hc / H).translate(x, hc / 2, z));
        colonne.push(new THREE.BoxGeometry(0.72, 0.16, 0.72).translate(x, 0.08, z));
        colonne.push(new THREE.BoxGeometry(0.7, 0.12, 0.7).translate(x, H - 0.4, z));
        colliders.push({ x, z, w: 0.72, d: 0.72 });
      });
    });
    const co = new THREE.Mesh(mergeGeometries(costole), ferroM); g.add(co);
    const le = new THREE.Mesh(mergeGeometries(lesene), muroM); le.receiveShadow = true; g.add(le);
    const cl = new THREE.Mesh(mergeGeometries(colonne.map(q => q.index ? q : q)), muroM); cl.castShadow = hi; cl.receiveShadow = true; g.add(cl); coperture.push(cl);
  }
  // i cavi che pendono dalla volta
  {
    const cavi = [], r = rng(5);
    for (let i = 0; i < 9; i++) {
      const z = Z1 - 1 - r() * (L - 3), a1 = 0.2 + r() * 1.2, a2 = Math.PI - 0.2 - r() * 1.2;
      const p1 = new THREE.Vector3(X1 * Math.cos(a1), H + VOLTA * Math.sin(a1) - 0.05, z), p2 = new THREE.Vector3(X1 * Math.cos(a2), H + VOLTA * Math.sin(a2) - 0.05, z + (r() - 0.5) * 3);
      const m = p1.clone().add(p2).multiplyScalar(0.5); m.y -= 1 + r() * 1.6;
      cavi.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p1, m, p2), 20, 0.012, 4, false));
    }
    g.add(new THREE.Mesh(mergeGeometries(cavi), new THREE.MeshStandardMaterial({ color: 0x0c0a09, roughness: 0.6 })));
  }

  /* ================= LE SCALE DELLA METRO, in fondo: si scende e si arriva in stazione ================= */
  const scale = new THREE.Group(); g.add(scale);
  {
    const gradini = [], nasi = [], N = 34, alzata = 0.19, pedata = 0.3;
    for (let i = 0; i < N; i++) { const z = SZ - (i + 0.5) * pedata, y = -(i + 0.5) * alzata; gradini.push(new THREE.BoxGeometry(SC1 - SC0, alzata, pedata).translate(0, y, z)); nasi.push(new THREE.BoxGeometry(SC1 - SC0, 0.02, 0.05).translate(0, y + alzata / 2 + 0.005, z + pedata / 2 - 0.03)); }
    const gm = new THREE.Mesh(mergeGeometries(gradini), new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.85 })); gm.receiveShadow = true; scale.add(gm);
    scale.add(new THREE.Mesh(mergeGeometries(nasi), new THREE.MeshStandardMaterial({ color: 0x6a5a22, roughness: 0.6, metalness: 0.3 })));
    const fine = SZ - N * pedata, fondoY = -N * alzata;
    // le pareti della tromba: sotto il pavimento dentro l'atrio, poi un tunnel oltre il muro
    const parete = (x, z0, z1, y0, y1) => { const m = new THREE.Mesh(uvScala(new THREE.PlaneGeometry(z0 - z1, y1 - y0), (z0 - z1) / 4, (y1 - y0) / H), muroM); m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scale.add(m); };
    [SC0, SC1].forEach(x => { parete(x, SZ, Z0, fondoY - 0.5, 0); parete(x, Z0, fine - 1, fondoY - 0.5, 2.75); });
    const testa = new THREE.Mesh(new THREE.PlaneGeometry(SC1 - SC0, 6.6), muroM); testa.position.set(0, -3.3, SZ); testa.rotation.y = Math.PI; scale.add(testa);
    const soff = new THREE.Mesh(new THREE.PlaneGeometry(SC1 - SC0, Math.hypot(Z0 - fine, 2.75 - (fondoY + 2.6))), voltaM); soff.position.set(0, (2.75 + fondoY + 2.6) / 2, (Z0 + fine) / 2); soff.rotation.x = Math.PI / 2 - Math.atan2(2.75 - (fondoY + 2.6), Z0 - fine); scale.add(soff);
    const buio = new THREE.Mesh(new THREE.PlaneGeometry(SC1 - SC0, 4), new THREE.MeshBasicMaterial({ color: 0x050101 })); buio.position.set(0, fondoY + 1.6, fine - 0.9); scale.add(buio);
    // i parapetti di ferro ai lati della bocca
    const pz = []; for (const x of [SC0 - 0.05, SC1 + 0.05]) { for (let z = SZ; z >= Z0; z -= 1.0) pz.push(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6).translate(x, 0.5, z)); pz.push(new THREE.CylinderGeometry(0.03, 0.03, SZ - Z0, 6).rotateX(Math.PI / 2).translate(x, 1.0, (SZ + Z0) / 2)); pz.push(new THREE.BoxGeometry(0.14, 0.12, SZ - Z0).translate(x, 0.06, (SZ + Z0) / 2)); }
    scale.add(new THREE.Mesh(mergeGeometries(pz.map(q => q.toNonIndexed())), ferroM));
    // l'insegna: M rossa, METRO · LIMINAL, la freccia in giù
    const ins = cartello(2.2, 0.5, (f, w, h) => { f.fillStyle = '#140504'; f.fillRect(0, 0, w, h); f.strokeStyle = '#c4211c'; f.lineWidth = 6; f.strokeRect(6, 6, w - 12, h - 12); f.fillStyle = '#c4211c'; f.fillRect(18, 16, h - 32, h - 32); f.fillStyle = '#fff'; f.font = `900 ${h * 0.6}px Arial Black, Arial, sans-serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('M', 18 + (h - 32) / 2, h / 2 + 4); f.textAlign = 'left'; f.font = `900 ${h * 0.36}px Arial Black, Arial, sans-serif`; f.fillText('METRO · LIMINAL', h + 10, h * 0.42); f.font = `${h * 0.18}px Arial, sans-serif`; f.fillStyle = '#e8c8c0'; f.fillText('↓ scendi · tutte le stanze del museo', h + 12, h * 0.78); }, { luce: true });
    ins.position.set(0, 2.85, SZ + 0.05); g.add(ins);
    const appesi = [-0.9, 0.9].map(x => new THREE.CylinderGeometry(0.008, 0.008, 2.5, 4).translate(x, 4.35, SZ + 0.05)); g.add(new THREE.Mesh(mergeGeometries(appesi), ferroM));
    const vai = () => { say('scendi le scale… la metro'); ctx.metro && ctx.metro(null); };
    interact.push({ mesh: ins, label: 'METRO · scendi in stazione', view: null, action: vai });
    interact.push({ mesh: gm, label: 'le scale · scendi alla metro', view: null, action: vai });
  }
  const daMetro = view(at(0, 1.6, SZ + 1.6), at(0, 1.45, -8));

  /* ================= LE LUCI ================= */
  const fondoL = new THREE.HemisphereLight(0xa07868, 0x1a0808, 0.95); g.add(fondoL);
  const lampade = [];
  const lampada = (x, z, col, int, dist, rotta) => {
    const perno = new THREE.Group(); perno.position.set(x, H + VOLTA * Math.sin(Math.acos(Math.min(1, Math.abs(x) / X1))) - 0.05, z); g.add(perno);
    const lungo = perno.position.y - 3.7;
    const filo = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, lungo, 4), ferroM); filo.position.y = -lungo / 2; perno.add(filo);
    const bm = new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: col, emissiveIntensity: 2.4 });
    const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), bm); bulbo.position.y = -lungo - 0.06; perno.add(bulbo);
    const gabbia = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.2, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide, wireframe: true })); gabbia.position.y = -lungo - 0.02; perno.add(gabbia);
    const piatto = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.14, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide })); piatto.position.y = -lungo + 0.06; perno.add(piatto);
    const l = new THREE.PointLight(col, int, dist, 1.6); l.position.y = -lungo - 0.15; perno.add(l);
    lampade.push({ perno, l, bm, int, z, fase: lampade.length * 1.9, amp: 0.05, rotta, acc: 1 });
    return l;
  };
  lampada(-1.6, -2.6, 0xffc890, 14, 11, false);
  lampada(1.8, -19.6, 0xffb070, 10, 10, true);
  lampada(-3.7, -10.4, 0xffb888, 7, 9, false);   // sopra la navata di sinistra, dove escono i morti
  const rossaScale = new THREE.PointLight(0xff1a0c, 26, 12, 1.4); rossaScale.position.set(0, -3.2, -27.6); g.add(rossaScale);
  const sottoTavola = new THREE.PointLight(0xff5a24, 1.7, 4, 1.8); sottoTavola.position.set(0, 1.0, -16.1); g.add(sottoTavola);   // le candele davanti a chi aspetta a capotavola: la maschera illuminata da sotto
  const rossaIngresso = new THREE.PointLight(0xff1e14, 4, 5, 1.6); rossaIngresso.position.set(0, 2.6, Z1 - 0.6); g.add(rossaIngresso);

  /* ================= IL LAMPADARIO DI MARIONETTE IMPICCATE, sopra la tavola ================= */
  const TZ0 = -6.8, TZ1 = -16.2, TZC = (TZ0 + TZ1) / 2;
  /* la gorgiera: un anello a pieghe */
  const pieghe = (geo, n, amp) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + amp * Math.sin(a * n); p.setX(i, x * k); p.setZ(i, z * k); } geo.computeVertexNormals(); return geo; };
  const strappa = (geo, seed, quanto) => { const p = geo.attributes.position, r = rng(seed); let ymin = Infinity; for (let i = 0; i < p.count; i++) ymin = Math.min(ymin, p.getY(i)); for (let i = 0; i < p.count; i++) if (p.getY(i) < ymin + 1e-4) p.setY(i, ymin + r() * quanto); geo.computeVertexNormals(); return geo; };
  const LM = {
    funeG: new THREE.CylinderGeometry(0.008, 0.008, 1, 5), fune: new THREE.MeshStandardMaterial({ color: 0x6a5a40, roughness: 0.95 }),
    nodoG: new THREE.TorusGeometry(0.05, 0.013, 6, 16), spireG: new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8),
    testaMG: new THREE.SphereGeometry(0.1, sg(22), sg(16)).scale(0.9, 1.06, 0.96),
    capelliG: new THREE.SphereGeometry(0.104, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.46).scale(0.92, 1.08, 0.98), ciocca: new THREE.BoxGeometry(0.03, 0.15, 0.008).translate(0, -0.075, 0),
    colloMG: new THREE.CylinderGeometry(0.024, 0.03, 0.07, 8), gorgieraG: pieghe(new THREE.TorusGeometry(0.065, 0.028, sg(8), sg(48)), 14, 0.16),
    bustoG: new THREE.LatheGeometry([[0, -0.12], [0.088, -0.12], [0.068, -0.06], [0.07, 0.0], [0.092, 0.06], [0.098, 0.095], [0.06, 0.12], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)), 16),
    lacciG: new THREE.BoxGeometry(0.026, 0.17, 0.004),
    gonnaG: strappa(pieghe(new THREE.CylinderGeometry(0.075, 0.2, 0.32, sg(40), 4, true).translate(0, -0.16, 0), 11, 0.1), 5, 0.08),
    sottogonnaG: strappa(pieghe(new THREE.CylinderGeometry(0.07, 0.18, 0.37, 30, 3, true).translate(0, -0.185, 0), 17, 0.06), 6, 0.06),
    giuntoG: new THREE.SphereGeometry(0.026, sg(10), sg(8)), artoG: new THREE.CylinderGeometry(0.02, 0.017, 1, 8).translate(0, -0.5, 0),
    manicaG: new THREE.CylinderGeometry(0.03, 0.048, 1, 10, 1, true).translate(0, -0.5, 0), polsinoG: new THREE.CylinderGeometry(0.03, 0.042, 0.03, 12, 1, true),
    manoG: mergeGeometries([new THREE.BoxGeometry(0.045, 0.055, 0.018).translate(0, -0.028, 0), ...[-0.016, -0.005, 0.006, 0.017].map((x, i) => new THREE.BoxGeometry(0.009, 0.04 - Math.abs(i - 1.5) * 0.005, 0.009).translate(x, -0.075, 0.003)), new THREE.BoxGeometry(0.009, 0.03, 0.009).rotateZ(0.6).translate(0.027, -0.035, 0.006)].map(q => q.toNonIndexed())),
    piedeG: mergeGeometries([new THREE.BoxGeometry(0.05, 0.035, 0.09).translate(0, 0, 0.01), new THREE.SphereGeometry(0.026, 8, 6).scale(1, 0.7, 1).translate(0, -0.004, 0.055), new THREE.BoxGeometry(0.045, 0.03, 0.02).translate(0, -0.03, -0.03)].map(q => q.toNonIndexed())),
    asticciolaG: new THREE.BoxGeometry(0.38, 0.022, 0.028), pomoG: new THREE.SphereGeometry(0.018, 8, 6),
    filo: new THREE.LineBasicMaterial({ color: 0xa8a090, transparent: true, opacity: 0.2 }),
    legnoM: new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.45 }),
    pizzo: new THREE.MeshStandardMaterial({ color: 0xd8cfba, roughness: 0.85, side: THREE.DoubleSide }),
    calza: new THREE.MeshStandardMaterial({ color: 0x2c2222, roughness: 0.7 }), scarpa: new THREE.MeshStandardMaterial({ color: 0x0c0808, roughness: 0.22, metalness: 0.2 }),
    capelli: [0x1a1210, 0x5a3418, 0x2a2420, 0x8a7656].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, side: THREE.DoubleSide })),
    vestiti: [0x5a0a0a, 0x1a1616, 0xcfc6b2, 0x4a3424, 0x7a1a14].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }))
  };
  {   // la faccia di porcellana: crepata, le guance dipinte, gli occhi di vetro, la bocca cucita, le lacrime nere
    const fc = canvas(256, 128), ff = fc.getContext('2d'), r = rng(88);
    const gr = ff.createRadialGradient(60, 64, 4, 60, 64, 70); gr.addColorStop(0, '#efe4d0'); gr.addColorStop(1, '#bfae92'); ff.fillStyle = gr; ff.fillRect(0, 0, 256, 128);
    ff.fillStyle = 'rgba(200,40,50,.35)'; [[38, 76], [82, 76]].forEach(([x, y]) => { const g2 = ff.createRadialGradient(x, y, 0, x, y, 11); g2.addColorStop(0, 'rgba(210,50,60,.55)'); g2.addColorStop(1, 'rgba(210,50,60,0)'); ff.fillStyle = g2; ff.beginPath(); ff.arc(x, y, 11, 0, 7); ff.fill(); });
    [[48, 54], [72, 54]].forEach(([x, y]) => {
      ff.fillStyle = '#f6f0e4'; ff.beginPath(); ff.ellipse(x, y, 9, 7, 0, 0, 7); ff.fill();
      ff.fillStyle = '#1a0c0a'; ff.beginPath(); ff.arc(x, y + 0.5, 6, 0, 7); ff.fill();
      ff.fillStyle = '#5a1810'; ff.beginPath(); ff.arc(x, y + 0.5, 3.8, 0, 7); ff.fill();
      ff.fillStyle = '#000'; ff.beginPath(); ff.arc(x, y + 0.5, 2, 0, 7); ff.fill();
      ff.fillStyle = 'rgba(255,255,255,.9)'; ff.beginPath(); ff.arc(x - 2, y - 2, 1.4, 0, 7); ff.fill();
      ff.strokeStyle = '#140808'; ff.lineWidth = 1.6; ff.beginPath(); ff.ellipse(x, y, 9.5, 7.5, 0, Math.PI * 1.05, Math.PI * 1.95); ff.stroke();
      for (let k = 0; k < 6; k++) { const a = Math.PI * (1.1 + k * 0.15); ff.beginPath(); ff.moveTo(x + Math.cos(a) * 9.5, y + Math.sin(a) * 7.5); ff.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 11); ff.stroke(); }
      ff.strokeStyle = '#2a1a14'; ff.lineWidth = 1.2; ff.beginPath(); ff.moveTo(x - 9, y - 13); ff.quadraticCurveTo(x, y - 17, x + 9, y - 13); ff.stroke();   // il sopracciglio dipinto
    });
    ff.fillStyle = '#7a1818'; ff.beginPath(); ff.ellipse(60, 90, 9, 3.4, 0, 0, 7); ff.fill();
    ff.strokeStyle = '#1a0808'; ff.lineWidth = 1.3; ff.beginPath(); ff.moveTo(49, 90); ff.lineTo(71, 90); ff.stroke(); for (let x = 51; x < 71; x += 3.2) { ff.beginPath(); ff.moveTo(x, 85.5); ff.lineTo(x + 1, 94.5); ff.stroke(); }   // la bocca cucita
    ff.fillStyle = 'rgba(16,6,6,.75)'; [[46, 60, 26], [74, 61, 18]].forEach(([x, y, l]) => { ff.fillRect(x, y, 1.8, l); ff.beginPath(); ff.arc(x + 0.9, y + l, 1.8, 0, 7); ff.fill(); });
    ff.strokeStyle = 'rgba(40,24,16,.7)'; ff.lineWidth = 0.8; for (let i = 0; i < 7; i++) { let x = 20 + r() * 90, y = r() * 128; ff.beginPath(); ff.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 18; y += (r() - 0.2) * 14; ff.lineTo(x, y); } ff.stroke(); }   // le crepe
    ff.fillStyle = 'rgba(120,96,70,.35)'; for (let i = 0; i < 40; i++) ff.fillRect(r() * 256, r() * 128, 1 + r() * 3, 1 + r() * 3);
    LM.faccia = new THREE.MeshStandardMaterial({ map: toTex(fc), roughness: 0.28, metalness: 0.02, color: 0xb0a090 });
  }
  const lampadario = new THREE.Group(); lampadario.position.set(0, 4.0, TZC); g.add(lampadario);
  const marionette = [];
  {
    const anello = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.045, 6, 40), ferroM); anello.rotation.x = Math.PI / 2; lampadario.add(anello);
    const anello2 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.035, 6, 28), ferroM); anello2.rotation.x = Math.PI / 2; anello2.position.y = 0.35; lampadario.add(anello2);
    const catene = []; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4, p1 = new THREE.Vector3(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3), p2 = new THREE.Vector3(0, H + VOLTA - 4.05, 0); const d = p2.clone().sub(p1); const c = new THREE.CylinderGeometry(0.012, 0.012, d.length(), 4); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); c.translate((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, (p1.z + p2.z) / 2); catene.push(c); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; catene.push(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 4).rotateZ(0.95).rotateY(-a).translate(Math.cos(a) * 0.95, 0.17, Math.sin(a) * 0.95)); }
    lampadario.add(new THREE.Mesh(mergeGeometries(catene), ferroM));
    // le candele sull'anello
    const NC = 14, ceraG = [], fiamme = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb860, toneMapped: false }), NC), o = new THREE.Object3D();
    for (let i = 0; i < NC; i++) { const a = (i + 0.5) / NC * Math.PI * 2, x = Math.cos(a) * 1.3, z = Math.sin(a) * 1.3, h = 0.08 + (i % 3) * 0.04; ceraG.push(new THREE.CylinderGeometry(0.022, 0.025, h, 6).translate(x, 0.045 + h / 2, z)); o.position.set(x, 0.07 + h, z); o.scale.set(0.012, 0.03, 0.012); o.updateMatrix(); fiamme.setMatrixAt(i, o.matrix); }
    lampadario.add(new THREE.Mesh(mergeGeometries(ceraG), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.7, emissive: 0x3a2008 }))); lampadario.add(fiamme);
    const r = rng(77), NM = hi ? 10 : 8;
    for (let i = 0; i < NM; i++) {
      const a = i / NM * Math.PI * 2 + 0.2, rr = i % 2 ? 1.3 : 0.6, corda = (i % 2 ? 0.6 : 0.36) + r() * 0.42;
      const mo = marionetta(LM, 900 + i, corda); mo.g.position.set(Math.cos(a) * rr, i % 2 ? 0 : 0.35, Math.sin(a) * rr); mo.corpo.rotation.y = -a + Math.PI / 2 + (r() - 0.5);
      const pezzi = fondi(mo.corpo, true); mo.arti = []; mo.fune = mo.g.children[0]; mo.fune.castShadow = true;
      lampadario.add(mo.g); marionette.push(mo);
      interact.push({ mesh: pezzi[0], label: 'la marionetta impiccata', view: null, action: () => say(['nessuno tira più i fili.', 'si muove ancora. è l\'aria, dicono.', 'anche lei voleva andarsene.'][i % 3]) });
    }
  }
  const luceLamp = new THREE.PointLight(0xffa050, 24, 14, 1.5); luceLamp.position.set(0, 2.9, TZC);   // in mezzo alle marionette: le loro ombre scendono sulla tavola g.add(luceLamp);
  if (hi) { luceLamp.castShadow = true; luceLamp.shadow.mapSize.set(1024, 1024); luceLamp.shadow.bias = -0.003; luceLamp.shadow.radius = 3; }
  lampade.push({ perno: null, l: luceLamp, bm: null, int: 24, z: TZC, fase: 0.3, amp: 0, rotta: false, acc: 1, candela: true });

  /* i materiali dei conigli impagliati (trofei, teca, maschera, arrosto) */
  const TM = {
    pelo: new THREE.MeshStandardMaterial({ map: peloTex(51, '#b4aa98'), roughness: 0.95, bumpMap: peloTex(53, '#808080'), bumpScale: 1.2 }),
    legno: new THREE.MeshStandardMaterial({ map: legnoTex(54), color: 0x8a5a3a, roughness: 0.42 }), legnoScuro: new THREE.MeshStandardMaterial({ map: legnoTex(55), color: 0x4a2a1a, roughness: 0.5 }),
    ottone: new THREE.MeshStandardMaterial({ color: 0xa88a40, roughness: 0.3, metalness: 0.85 }), osso: new THREE.MeshStandardMaterial({ color: 0xe2d8c0, roughness: 0.45 }),
    naso: new THREE.MeshStandardMaterial({ color: 0x7a3a3e, roughness: 0.35 }), rosa: new THREE.MeshStandardMaterial({ color: 0x9a5a58, roughness: 0.6 }),
    occhio: new THREE.MeshStandardMaterial({ color: 0x0a0404, roughness: 0.03, metalness: 0.6 }), luccica: new THREE.MeshBasicMaterial({ color: 0xfff0e0 }),
    occhioRosso: new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff1a0a, emissiveIntensity: 2.2, roughness: 0.1 }),
    baffo: new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.5 }),
    piuma: new THREE.MeshStandardMaterial({ map: piumaTex(52), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, color: 0xb0a698 }),
    piumino: new THREE.MeshStandardMaterial({ map: piumaTex(56), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, color: 0xa89a88 }),
    piumaG: new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), ossoAlaG: new THREE.CapsuleGeometry(0.02, 0.1, 3, 8),
    scudoG: new THREE.ExtrudeGeometry(formaScudo(0.6, 0.78), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2, curveSegments: 12 }),
    scudoBordoG: new THREE.ExtrudeGeometry(formaScudo(0.66, 0.85), { depth: 0.03, bevelEnabled: false, curveSegments: 12 }),
    scudoPannelloG: new THREE.ExtrudeGeometry(formaScudo(0.46, 0.6), { depth: 0.014, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.008, bevelSegments: 1, curveSegments: 12 }),
    targaG: new THREE.BoxGeometry(0.24, 0.06, 0.008), viteG: new THREE.CylinderGeometry(0.008, 0.008, 0.006, 8),
    colloG: new THREE.CylinderGeometry(0.085, 0.125, 0.16, 16), ciuffoG: new THREE.ConeGeometry(0.03, 0.09, 5).translate(0, 0.045, 0),
    testaG: new THREE.SphereGeometry(0.13, sg(24), sg(18)).scale(0.92, 0.86, 1.15), musoG: new THREE.SphereGeometry(0.075, 16, 12).scale(1.05, 0.8, 1),
    guanciaG: new THREE.SphereGeometry(0.06, 12, 10).scale(0.9, 0.85, 1), cuscinoG: new THREE.SphereGeometry(0.032, 12, 10).scale(1, 0.8, 0.9),
    mentoG: new THREE.SphereGeometry(0.04, 10, 8).scale(1, 0.6, 1),
    nasoG: new THREE.ConeGeometry(0.022, 0.018, 3), labbroG: new THREE.BoxGeometry(0.004, 0.03, 0.006),
    occhioG: new THREE.SphereGeometry(0.028, 14, 10), lucciolaG: new THREE.SphereGeometry(0.0065, 6, 4), palpebraG: new THREE.TorusGeometry(0.029, 0.008, 6, 14, Math.PI),
    orecchioG: new THREE.CapsuleGeometry(0.048, 0.26, 4, 12), orecchioDentroG: new THREE.CapsuleGeometry(0.03, 0.2, 3, 10),
    baffoG: new THREE.CylinderGeometry(0.0016, 0.0008, 0.15, 3).rotateZ(Math.PI / 2).translate(0.075, 0, 0),
    cornoG: new THREE.ConeGeometry(0.018, 0.16, 6), denteG: new THREE.BoxGeometry(0.018, 0.04, 0.008),
    targhe: ['Lepus alatus · 1911', 'Lepus alatus · femmina', 'non ha mai volato', 'Lepus cornutus alatus'].map(t => { const c = canvas(256, 64), f = c.getContext('2d'); f.fillStyle = '#a88a40'; f.fillRect(0, 0, 256, 64); f.strokeStyle = '#5a4418'; f.lineWidth = 4; f.strokeRect(4, 4, 248, 56); f.fillStyle = '#2a1e08'; f.font = 'italic 24px Georgia, serif'; f.textAlign = 'center'; f.fillText(t, 128, 40); return new THREE.MeshStandardMaterial({ map: toTex(c), roughness: 0.35, metalness: 0.6 }); })
  };

  /* ================= LA TAVOLA IMBANDITA DI ORGANI ================= */
  const tavola = new THREE.Group(); g.add(tavola);
  {
    const LT = TZ0 - TZ1, r = rng(31);
    // la tovaglia: bianca, macchiata di vino, di sangue, di cera e d'inchiostro
    const tc = canvas(hi ? 256 : 128, hi ? 1024 : 512), tf = tc.getContext('2d'), TW = tc.width, TH = tc.height;
    tf.fillStyle = '#d6ccb6'; tf.fillRect(0, 0, TW, TH);
    for (let i = 0; i < TW * TH / 40; i++) { tf.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.06)'; tf.fillRect(r() * TW, r() * TH, 1, 2); }
    tf.fillStyle = 'rgba(80,6,8,.85)'; tf.fillRect(TW * 0.36, 0, TW * 0.28, TH);   // il runner rosso
    for (let i = 0; i < 46; i++) { const x = r() * TW, y = r() * TH, s = 4 + r() * TW * 0.12, k = r(); tf.fillStyle = k < 0.6 ? `rgba(${90 + r() * 60 | 0},4,8,${0.5 + r() * 0.4})` : k < 0.8 ? `rgba(60,10,30,${0.3 + r() * 0.3})` : `rgba(10,8,8,${0.5 + r() * 0.4})`; torn(tf, r, x, y, s, s * (0.6 + r() * 0.6), 0.6, 26); tf.fill(); if (k < 0.6 && r() < 0.5) { tf.fillRect(x, y, 2 + r() * 3, TH * 0.06 * r()); } }
    for (let i = 0; i < 10; i++) { const x = r() * TW, y = r() * TH, s = 3 + r() * 6; tf.strokeStyle = 'rgba(20,10,4,.8)'; tf.lineWidth = 2; tf.beginPath(); tf.arc(x, y, s, 0, 7); tf.stroke(); tf.fillStyle = '#100808'; tf.beginPath(); tf.arc(x, y, s * 0.6, 0, 7); tf.fill(); }   // le bruciature
    const tov = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.03, LT + 0.2), new THREE.MeshStandardMaterial({ map: toTex(tc), roughness: 0.85 }));
    tov.position.set(0, 0.775, TZC); tov.castShadow = hi; tov.receiveShadow = true; tavola.add(tov);
    const piano = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.05, LT + 0.1), new THREE.MeshStandardMaterial({ color: 0x1a110c, roughness: 0.6 })); piano.position.set(0, 0.735, TZC); tavola.add(piano); coperture.push(tov, piano);
    {   // i lembi della tovaglia: pendono a pieghe, l'orlo strappato, il sangue che cola dal bordo
      const lc = canvas(512, 64), lf = lc.getContext('2d'); lf.fillStyle = '#d0c6b0'; lf.fillRect(0, 0, 512, 64);
      for (let i = 0; i < 26; i++) { const x = r() * 512, w = 2 + r() * 7, l = 8 + r() * 50; const gg = lf.createLinearGradient(0, 0, 0, l); gg.addColorStop(0, 'rgba(110,6,10,.85)'); gg.addColorStop(1, 'rgba(110,6,10,0)'); lf.fillStyle = gg; lf.fillRect(x, 0, w, l); lf.beginPath(); lf.arc(x + w / 2, l * 0.9, w * 0.7, 0, 7); lf.fill(); }
      for (let i = 0; i < 900; i++) { lf.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)'; lf.fillRect(r() * 512, r() * 64, 1, 3); }
      lf.fillStyle = 'rgba(40,20,10,.35)'; lf.fillRect(0, 58, 512, 6);
      const lembo = (len, alto, seed) => {
        const geo = new THREE.PlaneGeometry(len, alto, Math.max(8, Math.round(len * 30)), 5), pp = geo.attributes.position, rr = rng(seed);
        for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), t = (alto / 2 - y) / alto; pp.setZ(i, (Math.sin(x * 23 + Math.sin(x * 2.3) * 3) * 0.022 + Math.sin(x * 61) * 0.005) * t + t * t * 0.035); if (t > 0.99) pp.setY(i, y - (0.5 + 0.5 * Math.sin(x * 5.3)) * 0.05 - rr() * 0.035); }
        geo.computeVertexNormals(); return geo;
      };
      const pz = [];
      [-1, 1].forEach(k => { const a = lembo(LT + 0.2, 0.44, 70 + k); a.rotateY(k * Math.PI / 2).translate(k * 0.851, 0.79 - 0.22, TZC); pz.push(a); const b = lembo(1.7, 0.44, 80 + k); b.rotateY(k > 0 ? 0 : Math.PI).translate(0, 0.79 - 0.22, k > 0 ? TZ0 + 0.101 : TZ1 - 0.101); pz.push(b); });
      const lembi = new THREE.Mesh(mergeGeometries(pz), new THREE.MeshStandardMaterial({ map: toTex(lc), roughness: 0.92, side: THREE.DoubleSide })); lembi.castShadow = hi; lembi.receiveShadow = true; tavola.add(lembi); coperture.push(lembi);
    }
    const gambe = []; for (const x of [-0.7, 0.7]) for (let z = TZ0 - 0.2; z >= TZ1 + 0.1; z -= (LT - 0.3) / 3) gambe.push(new THREE.BoxGeometry(0.09, 0.37, 0.09).translate(x, 0.185, z));
    tavola.add(new THREE.Mesh(mergeGeometries(gambe), new THREE.MeshStandardMaterial({ color: 0x1a110c, roughness: 0.6 })));
    colliders.push({ x: 0, z: TZC, w: 2.5, d: LT + 1.2 });
    // le sedie: alte, nere; due rovesciate
    const schienaS = new THREE.Shape(); schienaS.moveTo(-0.2, 0); schienaS.lineTo(-0.2, 0.72); schienaS.quadraticCurveTo(-0.2, 0.92, 0, 1.0); schienaS.quadraticCurveTo(0.2, 0.92, 0.2, 0.72); schienaS.lineTo(0.2, 0); schienaS.lineTo(0.12, 0); schienaS.lineTo(0.12, 0.6); schienaS.quadraticCurveTo(0.1, 0.78, 0, 0.82); schienaS.quadraticCurveTo(-0.1, 0.78, -0.12, 0.6); schienaS.lineTo(-0.12, 0); schienaS.lineTo(-0.2, 0);
    const tornito = new THREE.LatheGeometry([[0, 0], [0.026, 0], [0.03, 0.04], [0.018, 0.12], [0.028, 0.22], [0.018, 0.34], [0.024, 0.44], [0, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 8);
    const sediaG = mergeGeometries([new THREE.BoxGeometry(0.48, 0.05, 0.46).translate(0, 0.46, 0), new THREE.BoxGeometry(0.42, 0.04, 0.4).translate(0, 0.5, 0.01),
      new THREE.ExtrudeGeometry(schienaS, { depth: 0.04, bevelEnabled: hi, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: hi ? 8 : 4 }).translate(0, 0.48, -0.24),
      new THREE.BoxGeometry(0.2, 0.36, 0.02).translate(0, 0.84, -0.215),
      ...[[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]].map(([x, z]) => tornito.clone().translate(x, 0, z)),
      ...[-0.2, 0.2].map(x => new THREE.SphereGeometry(0.03, 8, 6).translate(x, 1.24, -0.22))].map(q => q.toNonIndexed()));
    const POSTI = 7, sedie = new THREE.InstancedMesh(sediaG, new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.55 }), POSTI * 2), o = new THREE.Object3D();
    const piattoG = new THREE.LatheGeometry([[0, 0.003], [0.085, 0.003], [0.1, 0], [0.108, 0.006], [0.115, 0.014], [0.155, 0.022], [0.162, 0.026], [0.158, 0.029], [0.115, 0.02], [0.1, 0.011], [0, 0.011]].map(([x, y]) => new THREE.Vector2(x, y)), sg(28));
    const piattiI = new THREE.InstancedMesh(piattoG, new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.2, metalness: 0.05 }), POSTI * 2);
    const sottoI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.008, 28), new THREE.MeshStandardMaterial({ color: 0x8a6a30, roughness: 0.3, metalness: 0.85 }), POSTI * 2);
    const coperto = mergeGeometries([
      new THREE.BoxGeometry(0.11, 0.006, 0.014).translate(-0.02, 0.004, -0.24), new THREE.BoxGeometry(0.035, 0.004, 0.022).translate(0.053, 0.004, -0.24), ...[0, 1, 2, 3].map(q => new THREE.BoxGeometry(0.05, 0.003, 0.003).translate(0.095, 0.004, -0.249 + q * 0.006)),
      new THREE.BoxGeometry(0.09, 0.01, 0.016).translate(-0.03, 0.006, 0.23), new THREE.BoxGeometry(0.12, 0.003, 0.02).translate(0.075, 0.004, 0.232),
      new THREE.BoxGeometry(0.11, 0.005, 0.012).translate(-0.02, 0.004, 0.275), new THREE.SphereGeometry(0.022, 10, 6).scale(1.4, 0.25, 1).translate(0.06, 0.006, 0.275)
    ].map(q => q.toNonIndexed()));
    const posateI = new THREE.InstancedMesh(coperto, new THREE.MeshStandardMaterial({ color: 0xb8b2a8, roughness: 0.18, metalness: 0.92 }), POSTI * 2);
    const vinoI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.036, 0.03, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0x2a0204, roughness: 0.05, metalness: 0.3 }), POSTI * 2);
    const calici = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.035, 0.006], [0.006, 0.01], [0.005, 0.09], [0.03, 0.1], [0.042, 0.15], [0.04, 0.19]].map(([x, y]) => new THREE.Vector2(x, y)), 10), new THREE.MeshStandardMaterial({ color: 0x6a1010, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.75 }), POSTI * 2);
    const posti = [];
    for (let i = 0; i < POSTI; i++) for (const k of [-1, 1]) {
      const z = TZ0 - 0.6 - i * ((LT - 1.2) / (POSTI - 1)), n = i * 2 + (k > 0 ? 1 : 0), giu = (i === 2 && k < 0) || (i === 5 && k > 0);
      o.position.set(k * 1.12, 0, z); o.rotation.set(0, k > 0 ? -Math.PI / 2 : Math.PI / 2, 0); o.scale.set(1, 1, 1);
      if (giu) { o.position.set(k * 1.5, 0.23, z + 0.2); o.rotation.set(Math.PI / 2 * 0.98, k > 0 ? -Math.PI / 2 - 0.4 : Math.PI / 2 + 0.4, 0, 'YXZ'); }
      o.updateMatrix(); sedie.setMatrixAt(n, o.matrix);
      o.rotation.set(0, 0, 0); o.position.set(k * 0.5, 0.797, z); o.updateMatrix(); piattiI.setMatrixAt(n, o.matrix);
      o.position.set(k * 0.5, 0.793, z); o.updateMatrix(); sottoI.setMatrixAt(n, o.matrix);
      o.position.set(k * 0.3, 0.79, z - 0.28); o.updateMatrix(); calici.setMatrixAt(n, o.matrix);
      o.position.set(k * 0.3, 0.79 + 0.125, z - 0.28); o.scale.setScalar(0.6 + ((i * 3 + k) % 4) * 0.12); o.updateMatrix(); vinoI.setMatrixAt(n, o.matrix); o.scale.set(1, 1, 1);
      o.position.set(k * 0.5, 0.794, z); o.rotation.set(0, k > 0 ? Math.PI : 0, 0); o.updateMatrix(); posateI.setMatrixAt(n, o.matrix); o.rotation.set(0, 0, 0);
      posti.push([k * 0.5, z]);
    }
    sedie.castShadow = hi; [sedie, piattiI, sottoI, posateI, vinoI, calici].forEach(m => tavola.add(m));
    // gli organi
    const cT = carneTex(32);
    const carne = c => new THREE.MeshStandardMaterial({ map: cT, color: c, roughness: 0.26, metalness: 0.05, bumpMap: cT, bumpScale: 0.8 });
    const MO = { cuore: carne(0xb02424), cervello: carne(0xd89a96), fegato: carne(0x5a1414), rene: carne(0x7a2420), budella: carne(0xc4807a), polmone: carne(0xb88088), occhio: null };
    const oc = canvas(64, 32), of = oc.getContext('2d'); of.fillStyle = '#e8e0d0'; of.fillRect(0, 0, 64, 32); of.strokeStyle = 'rgba(160,20,20,.6)'; for (let i = 0; i < 12; i++) { of.beginPath(); of.moveTo(r() * 64, r() * 32); of.lineTo(16, 16); of.stroke(); } of.fillStyle = '#5a2a10'; of.beginPath(); of.arc(16, 16, 5, 0, 7); of.fill(); of.fillStyle = '#000'; of.beginPath(); of.arc(16, 16, 2.4, 0, 7); of.fill();
    MO.occhio = new THREE.MeshStandardMaterial({ map: toTex(oc), roughness: 0.15 });
    const GO = {
      cuore: (() => {
        const geo = organo(0.075, [1, 1.2, 0.9], 3, 0.12, 0.012, 24), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const k = 1 + y * 5; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } geo.computeVertexNormals();
        const aorta = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.01, 0.06, 0], [0.012, 0.13, 0.005], [0.04, 0.165, 0], [0.075, 0.15, -0.01], [0.085, 0.1, -0.02]].map(q => new THREE.Vector3(...q))), 16, 0.017, 8, false);
        const rami = [[0.02, 0.17], [0.038, 0.178], [0.055, 0.172]].map(([x, y]) => new THREE.CylinderGeometry(0.006, 0.008, 0.04, 6).translate(x, y + 0.015, 0));
        const vene = []; for (let k = 0; k < 3; k++) vene.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.02 + k * 0.02, 0.05, 0.065], [-0.01 + k * 0.025, 0.0, 0.07], [k * 0.02, -0.05, 0.05]].map(q => new THREE.Vector3(...q))), 8, 0.0035, 4, false));
        return mergeGeometries([geo, aorta, ...rami, new THREE.CylinderGeometry(0.016, 0.02, 0.07, 8).rotateZ(0.5).translate(-0.03, 0.09, 0.01), ...vene].map(q => q.toNonIndexed()));
      })(),
      cervello: (() => {
        const emi = k => { const geo = organo(0.08, [0.5, 0.66, 1.08], 5 + k, 0.035, 0.075, 40); geo.translate(k * 0.043, 0, 0); return geo; };
        const cerv = organo(0.04, [1.4, 0.6, 0.8], 13, 0.02, 0.05, 20).translate(0, -0.035, -0.07);
        return mergeGeometries([emi(-1), emi(1), cerv, new THREE.CylinderGeometry(0.014, 0.01, 0.06, 8).rotateX(0.5).translate(0, -0.06, -0.04)].map(q => q.toNonIndexed()));
      })(),
      fegato: mergeGeometries([organo(0.1, [1.3, 0.42, 0.85], 7, 0.16, 0.006, 22).translate(0.02, 0, 0), organo(0.07, [1.1, 0.4, 0.8], 8, 0.14, 0.006, 18).translate(-0.09, -0.004, 0.01)].map(q => q.toNonIndexed())),
      rene: (() => { const geo = organo(0.05, [0.62, 0.48, 1], 9, 0.1, 0.004), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (x < 0) p.setX(i, x * (1 - 0.7 * Math.exp(-(z * z) / 0.0006))); } geo.computeVertexNormals(); return mergeGeometries([geo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.012, 0, 0], [-0.04, -0.005, 0.01], [-0.06, -0.01, 0.05]].map(q => new THREE.Vector3(...q))), 8, 0.004, 4, false)].map(q => q.toNonIndexed())); })(),
      polmone: organo(0.08, [0.6, 1, 0.5], 11, 0.1, 0.03),
      budella: (() => { const pts = []; for (let i = 0; i < 60; i++) { const a = i * 0.55, rr = 0.03 + (i % 12) * 0.008 + Math.sin(i) * 0.01; pts.push(new THREE.Vector3(Math.cos(a) * rr * 1.6, 0.02 + i * 0.0016 + Math.sin(i * 1.3) * 0.006, Math.sin(a) * rr)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), sg(140), 0.016, 6, false); })(),
      occhio: mergeGeometries([new THREE.SphereGeometry(0.017, 12, 10), new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, -0.014], [0.006, -0.004, -0.03], [-0.004, -0.012, -0.05]].map(q => new THREE.Vector3(...q))), 8, 0.004, 5, false)].map(q => q.toNonIndexed()))
    };
    const TIPI = ['cuore', 'cervello', 'fegato', 'rene', 'budella', 'polmone', 'occhio'];
    const DETTI = { cuore: 'un cuore. batte ancora, se lo guardi abbastanza.', cervello: 'un cervello: i ricordi di qualcuno, serviti freddi.', fegato: 'il fegato. qualcuno ha già assaggiato.', rene: 'due reni, uno per chi arriva tardi.', budella: 'budella arrotolate come un nastro VHS.', polmone: 'i polmoni: l\'ultimo respiro, avanzato.', occhio: 'occhi. ti guardano dal piatto.' };
    posti.forEach(([x, z], i) => {
      const tipo = TIPI[i % TIPI.length], gr = new THREE.Group(); gr.position.set(x, 0.81, z); gr.rotation.y = r() * 6; tavola.add(gr);
      if (tipo === 'occhio') for (let k = 0; k < 5; k++) { const e = new THREE.Mesh(GO.occhio, MO.occhio); e.position.set((r() - 0.5) * 0.14, 0.017, (r() - 0.5) * 0.14); e.rotation.set(r() * 6, r() * 6, 0); gr.add(e); }
      else if (tipo === 'rene' || tipo === 'polmone') [-1, 1].forEach(k => { const m = new THREE.Mesh(GO[tipo], MO[tipo]); m.position.set(k * (tipo === 'rene' ? 0.045 : 0.05), tipo === 'rene' ? 0.025 : 0.05, 0); m.rotation.z = k * 0.2; gr.add(m); });
      else { const m = new THREE.Mesh(GO[tipo], MO[tipo]); m.position.y = tipo === 'fegato' ? 0.035 : tipo === 'budella' ? 0 : 0.06; gr.add(m); }
      fondi(gr); gr.traverse(q => { if (q.isMesh) { q.castShadow = false; interact.push({ mesh: q, label: 'sul piatto · ' + tipo, view: null, action: () => say(DETTI[tipo]) }); } });
    });
    // al centro: il vassoio delle budella, i candelabri, il coniglio arrosto con le ali, la torta di cuori
    const vassoioG = new THREE.CylinderGeometry(0.3, 0.26, 0.03, 26), argento = new THREE.MeshStandardMaterial({ color: 0x9a9690, roughness: 0.25, metalness: 0.85 });
    const vassoio = (z, sx) => { const v = new THREE.Mesh(vassoioG, argento); v.position.set(0, 0.805, z); v.scale.set(sx || 1, 1, 1.3); tavola.add(v); return v; };
    vassoio(-8.3); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(GO.budella, MO.budella); b.position.set((r() - 0.5) * 0.2, 0.82 + k * 0.03, -8.3 + (r() - 0.5) * 0.25); b.rotation.y = r() * 6; b.scale.setScalar(1.3); tavola.add(b); }
    vassoio(-13.4);
    for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(GO.cuore, MO.cuore); c.position.set(Math.cos(k) * 0.14, 0.86 + (k > 3 ? 0.1 : 0), -13.4 + Math.sin(k) * 0.16); c.rotation.set(r(), r() * 6, r()); tavola.add(c); }
    // il coniglio con le ali, arrosto, sul vassoio grande: la mela in bocca, le patate, le ali bruciate
    {
      vassoio(-12.2, 1.15);
      const arr = new THREE.Group(); arr.position.set(0, 0.83, -12.2); arr.rotation.y = 0.15; tavola.add(arr);
      const cotto = new THREE.MeshStandardMaterial({ map: cT, color: 0xa05a24, roughness: 0.2, metalness: 0.1, bumpMap: cT, bumpScale: 0.6, emissive: 0x1a0802 });
      const MA = { piumaG: TM.piumaG, ossoAlaG: TM.ossoAlaG, pelo: cotto, piuma: new THREE.MeshStandardMaterial({ map: TM.piuma.map, alphaTest: 0.5, side: THREE.DoubleSide, color: 0x2a1408, roughness: 0.6 }), piumino: new THREE.MeshStandardMaterial({ map: TM.piuma.map, alphaTest: 0.5, side: THREE.DoubleSide, color: 0x140a04, roughness: 0.7 }) };
      const corpo = new THREE.Mesh(organo(0.11, [0.85, 0.62, 1.5], 21, 0.06, 0.004, 22), cotto); corpo.position.y = 0.05; arr.add(corpo);
      [-1, 1].forEach(k => {
        const co = new THREE.Mesh(organo(0.065, [0.8, 0.8, 1.3], 22 + k, 0.08, 0.004, 14), cotto); co.position.set(k * 0.09, 0.03, -0.1); arr.add(co);
        const zp = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 3, 8).rotateX(Math.PI / 2 - 0.2), cotto); zp.position.set(k * 0.1, 0.0, -0.24); arr.add(zp);
        const os = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.05, 6).rotateX(Math.PI / 2), TM.osso); os.position.set(k * 0.1, 0.012, -0.33); arr.add(os);
        const zd = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.09, 3, 8).rotateX(Math.PI / 2 + 0.3), cotto); zd.position.set(k * 0.06, 0.0, 0.17); arr.add(zd);
        const a = ala(MA, rng(23 + k), k, 7); a.scale.setScalar(0.75); a.position.set(k * 0.07, 0.1, -0.02); a.rotation.set(-1.1, 0, k * -0.5); arr.add(a);
        const or = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 3, 8), cotto); or.scale.z = 0.4; or.position.set(k * 0.035, 0.1, 0.2); or.rotation.set(1.3, 0, k * 0.4); arr.add(or);
      });
      const testa = new THREE.Mesh(organo(0.06, [0.85, 0.8, 1.2], 25, 0.05, 0.004, 14), cotto); testa.position.set(0, 0.06, 0.2); arr.add(testa);
      const mela = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), new THREE.MeshStandardMaterial({ color: 0x8a0c0a, roughness: 0.3 })); mela.position.set(0, 0.045, 0.27); arr.add(mela);
      const patate = new THREE.MeshStandardMaterial({ color: 0x9a6a2a, roughness: 0.4 }), erbe = new THREE.MeshStandardMaterial({ color: 0x2a3a14, roughness: 0.8 }), ra = rng(26);
      for (let i = 0; i < 12; i++) { const a = ra() * 6.28, d = 0.2 + ra() * 0.08, pt = new THREE.Mesh(new THREE.DodecahedronGeometry(0.022 + ra() * 0.012, 0), patate); pt.position.set(Math.cos(a) * d * 0.9, -0.012, Math.sin(a) * d * 1.25); pt.rotation.set(ra() * 3, ra() * 3, 0); arr.add(pt); }
      for (let i = 0; i < 8; i++) { const a = ra() * 6.28, e = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.05, 4), erbe); e.position.set(Math.cos(a) * 0.17, 0.0, Math.sin(a) * 0.24); e.rotation.set(Math.PI / 2, 0, a); arr.add(e); }
      fondi(arr); arr.traverse(q => { if (q.isMesh) interact.push({ mesh: q, label: 'il piatto forte · coniglio con le ali, arrosto', view: null, action: () => say('il piatto forte. le ali non l\'hanno salvato.') }); });
    }
    // i teschi con la candela sopra, la cera colata sulle orbite
    const teschi = [[0.24, -9.4, 0.4], [-0.24, -14.95, -0.5]];
    {
      const osso = new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.55 }), buio = new THREE.MeshBasicMaterial({ color: 0x0a0404 }), cera = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6, emissive: 0x2a1404 });
      teschi.forEach(([x, z, ry]) => {
        const t = new THREE.Group(); t.position.set(x, 0.79, z); t.rotation.y = ry; tavola.add(t);
        const cr = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14).scale(0.86, 0.9, 1.05), osso); cr.position.y = 0.085; t.add(cr);
        const vi = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.07), osso); vi.position.set(0, 0.04, 0.03); t.add(vi);
        const ma = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.06), osso); ma.position.set(0, 0.014, 0.04); t.add(ma);
        [-1, 1].forEach(k => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), buio); o.position.set(k * 0.026, 0.075, 0.062); t.add(o); const zg = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), osso); zg.position.set(k * 0.05, 0.055, 0.04); t.add(zg); });
        const na = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.024, 3), buio); na.position.set(0, 0.048, 0.067); na.rotation.x = Math.PI; t.add(na);
        for (let d = 0; d < 7; d++) { const de = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.006), cera); de.position.set(-0.024 + d * 0.008, 0.03, 0.068); de.material = osso; t.add(de); }
        const ca = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.023, 0.1, 10), cera); ca.position.y = 0.2; t.add(ca);
        for (let d = 0; d < 5; d++) { const a = d * 1.3, co = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.05 + d * 0.012, 2, 5), cera); co.position.set(Math.cos(a) * 0.045, 0.13 - d * 0.006, Math.sin(a) * 0.05); t.add(co); }
        const pozza = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.25, 1), cera); pozza.position.y = 0.145; t.add(pozza);
        fondi(t); t.traverse(q => { if (q.isMesh) interact.push({ mesh: q, label: 'un teschio · fa da candeliere', view: null, action: () => say('qualcuno che è arrivato prima di te. adesso tiene la luce.') }); });
      });
    }
    // i candelabri
    const cande = []; const fiammeT = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb050, toneMapped: false }), 17), oo = new THREE.Object3D(); let nf = 0;
    teschi.forEach(([x, z]) => { oo.position.set(x, 0.79 + 0.27, z); oo.scale.set(0.011, 0.03, 0.011); oo.updateMatrix(); fiammeT.setMatrixAt(nf++, oo.matrix); });
    const cera = [];
    [-7.4, -10.9, -14.4].forEach(z => {
      cande.push(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 12).translate(0, 0.81, z), new THREE.CylinderGeometry(0.015, 0.02, 0.3, 8).translate(0, 0.97, z), new THREE.BoxGeometry(0.42, 0.02, 0.02).translate(0, 1.1, z));
      cande.push(new THREE.CylinderGeometry(0.025, 0.03, 0.03, 8).translate(-0.2, 1.1, z), new THREE.CylinderGeometry(0.025, 0.03, 0.03, 8).translate(0.2, 1.1, z));
      [-0.2, -0.1, 0, 0.1, 0.2].forEach((x, i) => { const h = 0.14 + ((i * 7) % 3) * 0.05; cera.push(new THREE.CylinderGeometry(0.014, 0.016, h, 6).translate(x, 1.11 + h / 2, z), new THREE.CapsuleGeometry(0.005, h * 0.5, 2, 4).translate(x + 0.013, 1.11 + h * 0.6, z), new THREE.CapsuleGeometry(0.004, h * 0.3, 2, 4).translate(x - 0.01, 1.11 + h * 0.75, z + 0.01), new THREE.SphereGeometry(0.022, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.3, 1).translate(x, 1.115, z)); oo.position.set(x, 1.13 + h, z); oo.scale.set(0.011, 0.028, 0.011); oo.updateMatrix(); fiammeT.setMatrixAt(nf++, oo.matrix); });
    });
    tavola.add(new THREE.Mesh(mergeGeometries(cande.map(q => q.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0x8a7a50, roughness: 0.35, metalness: 0.7 }))); tavola.add(fiammeT);
    tavola.add(new THREE.Mesh(mergeGeometries(cera.map(q => q.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6, emissive: 0x2a1404 })));
    // le pozze sotto la tavola, che colano dalla tovaglia
    const pozza = new THREE.MeshStandardMaterial({ color: 0x2a0204, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    [[0.95, -8.8, 0.35], [-0.9, -12.1, 0.5], [0.4, -15.4, 0.3], [-0.6, -6.5, 0.25]].forEach(([x, z, s]) => { const p = new THREE.Mesh(new THREE.CircleGeometry(s, 20), pozza); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; p.position.set(x, 0.004, z); tavola.add(p); });
    interact.push({ mesh: tov, label: 'la tavola imbandita', view: null, action: () => say('la tavola è apparecchiata per chi non è ancora arrivato. il posto libero è il tuo.') });
  }

  /* chi aspetta a capotavola: un uomo con la maschera da coniglio. Ti segue con la testa */
  const ospite = new THREE.Group(); ospite.position.set(0, 0, TZ1 - 0.75); g.add(ospite);
  let testaOspite;
  {
    const r = rng(61), V = (x, y, z) => new THREE.Vector3(x, y, z), messo = (m, x, y, z) => { m.position.set(x, y, z); return m; };
    const nero = new THREE.MeshStandardMaterial({ color: 0x131011, roughness: 0.78 }), raso = new THREE.MeshStandardMaterial({ color: 0x1c1616, roughness: 0.28, metalness: 0.15 });
    const camicia = new THREE.MeshStandardMaterial({ color: 0xcfc6b4, roughness: 0.7, side: THREE.DoubleSide }), guanto = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.55 });
    const rosso = new THREE.MeshStandardMaterial({ color: 0x6a0808, roughness: 0.35 }), velluto = new THREE.MeshStandardMaterial({ color: 0x3e0507, roughness: 0.98 });
    const argento = new THREE.MeshStandardMaterial({ color: 0xb0aca4, metalness: 0.9, roughness: 0.2 }), legnoT = new THREE.MeshStandardMaterial({ map: legnoTex(63), color: 0x4a1a12, roughness: 0.38 });
    const tubo = (a, b, rad, mat, par) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, Math.max(0.001, a.distanceTo(b)), 4, 12), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); (par || ospite).add(m); return m; };
    // il trono: lo schienale ad arco acuto, il velluto, le gambe tornite, i braccioli coi pomi d'ottone, le guglie
    const arco = (w, h, p) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, h - p); sh.quadraticCurveTo(-w, h - p * 0.25, 0, h); sh.quadraticCurveTo(w, h - p * 0.25, w, h - p); sh.lineTo(w, 0); sh.lineTo(-w, 0); return sh; };
    const tr = new THREE.Group(); ospite.add(tr);
    tr.add(new THREE.Mesh(new THREE.ExtrudeGeometry(arco(0.37, 1.85, 0.7), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 16 }).translate(0, 0.45, -0.38), legnoT));
    tr.add(new THREE.Mesh(new THREE.ExtrudeGeometry(arco(0.27, 1.5, 0.55), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 14 }).translate(0, 0.62, -0.3), velluto));
    for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), TM.ottone); const a = k / 8; b.position.set(-0.29 + a * 0.58, 0.6, -0.25); tr.add(b); }   // le borchie
    tr.add(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.62), legnoT).translateY(0.45));
    const cusc = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.5, 4, 10).rotateZ(Math.PI / 2).scale(1, 1, 4.2), velluto); cusc.position.set(0, 0.52, 0.0); tr.add(cusc);
    const gambaG = new THREE.LatheGeometry([[0, 0], [0.035, 0], [0.04, 0.03], [0.025, 0.08], [0.04, 0.16], [0.028, 0.26], [0.036, 0.38], [0.03, 0.42], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 10);
    [[-0.32, -0.27], [0.32, -0.27], [-0.32, 0.27], [0.32, 0.27]].forEach(([x, z]) => { const m = new THREE.Mesh(gambaG, legnoT); m.position.set(x, 0, z); tr.add(m); });
    [-1, 1].forEach(k => {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.56), legnoT); br.position.set(k * 0.38, 0.78, 0.0); tr.add(br);
      const co = new THREE.Mesh(gambaG, legnoT); co.scale.set(0.8, 0.78, 0.8); co.position.set(k * 0.38, 0.45, 0.22); tr.add(co);
      const po = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), TM.ottone); po.position.set(k * 0.38, 0.82, 0.28); tr.add(po);
      const gu = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 6), legnoT); gu.position.set(k * 0.39, 2.0, -0.34); tr.add(gu);
      const gp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), TM.ottone); gp.position.set(k * 0.39, 1.84, -0.34); tr.add(gp);
    });
    const cima = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), TM.ottone); cima.position.set(0, 2.33, -0.34); tr.add(cima);
    // il corpo: seduto, in frac, il tovagliolo al collo; i guanti bianchi tengono forchetta e coltello dritti
    const bacino = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.16, 4, 12).rotateZ(Math.PI / 2), nero); bacino.position.set(0, 0.64, -0.1); ospite.add(bacino);
    const busto = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 16), nero); busto.scale.set(1.12, 1, 0.7); busto.position.set(0, 0.96, -0.13); busto.rotation.x = 0.06; ospite.add(busto);
    const petto = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.34), camicia); petto.position.set(0, 1.01, -0.006); petto.rotation.x = 0.06; ospite.add(petto);
    [-1, 1].forEach(k => {
      const ba = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.016), raso); ba.position.set(k * 0.075, 1.0, 0.0); ba.rotation.set(0.06, k * 0.25, k * 0.22); ospite.add(ba);
      const fi = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.08, 4).rotateZ(-k * Math.PI / 2), rosso); fi.position.set(k * 0.04, 1.16, 0.016); ospite.add(fi);   // il farfallino
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), nero); sp.position.set(k * 0.2, 1.15, -0.13); sp.scale.set(1, 0.85, 1); ospite.add(sp);
      const coda = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.02), nero); coda.position.set(k * 0.09, 0.58, -0.26); coda.rotation.x = -0.1; ospite.add(coda);   // le code del frac, giù dal sedile
      // le gambe
      const anca = V(k * 0.11, 0.62, -0.05), gin = V(k * 0.13, 0.6, 0.3), cav = V(k * 0.14, 0.1, 0.36);
      tubo(anca, gin, 0.075, nero); tubo(gin, cav, 0.058, nero);
      const sc = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.14, 4, 10).rotateX(Math.PI / 2), raso); sc.position.set(k * 0.14, 0.05, 0.42); sc.scale.set(1, 0.7, 1); ospite.add(sc);
      // le braccia: i gomiti sui braccioli, le mani alzate davanti
      const spalla = V(k * 0.22, 1.12, -0.12), gom = V(k * 0.3, 0.86, 0.06), pol = V(k * 0.2, 1.0, 0.38);
      tubo(spalla, gom, 0.058, nero); tubo(gom, pol, 0.05, nero);
      const pols = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 6, 14), camicia); pols.position.copy(pol); pols.quaternion.setFromUnitVectors(V(0, 0, 1), pol.clone().sub(gom).normalize()); ospite.add(pols);
      const mano = new THREE.Group(); mano.position.copy(pol).add(V(0, 0.02, 0.05)); ospite.add(mano);
      mano.add(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.07, 0.05), guanto));
      for (let d = 0; d < 4; d++) { const dt = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.035, 2, 6).rotateX(Math.PI / 2), guanto); dt.position.set(-k * 0.035 + k * 0.012, 0.025 - d * 0.017, 0.035); dt.rotation.y = -k * 0.9; mano.add(dt); }
      const pu = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.035, 2, 6), guanto); pu.position.set(-k * 0.03, 0.045, 0.02); pu.rotation.z = k * 0.6; mano.add(pu);
      const posata = new THREE.Group(); posata.position.set(k * 0.005, 0, 0.035); mano.add(posata);
      posata.add(messo(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.14, 8), argento), 0, -0.02, 0));
      if (k > 0) { const lama = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.2, 0.004), argento); lama.position.y = 0.15; posata.add(lama); const punta = new THREE.Mesh(new THREE.ConeGeometry(0.0155, 0.04, 3), argento); punta.scale.z = 0.2; punta.position.y = 0.27; posata.add(punta); const sangue = new THREE.Mesh(new THREE.BoxGeometry(0.023, 0.07, 0.005), rosso); sangue.position.y = 0.21; posata.add(sangue); }
      else { posata.add(messo(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.005), argento), 0, 0.07, 0)); for (let q = 0; q < 4; q++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.08, 0.004), argento); d.position.set(-0.011 + q * 0.0073, 0.13, 0); posata.add(d); } }
    });
    const colletto = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.07, 14, 1, true), camicia); colletto.position.set(0, 1.21, -0.08); ospite.add(colletto);
    const collo = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.14, 12), nero); collo.position.set(0, 1.25, -0.08); ospite.add(collo);
    const tov = new THREE.Shape(); tov.moveTo(-0.11, 0); tov.lineTo(0.11, 0); tov.lineTo(0.02, -0.3); tov.lineTo(-0.03, -0.28); tov.lineTo(-0.11, 0);   // il tovagliolo, macchiato
    const tovM = new THREE.Mesh(new THREE.ShapeGeometry(tov), camicia); tovM.position.set(0, 1.17, 0.02); tovM.rotation.x = 0.1; ospite.add(tovM);
    [[0.01, 1.06, 0.035, 0.03], [-0.03, 1.1, 0.034, 0.018], [0.0, 0.97, 0.038, 0.014]].forEach(([x, y, z, rr]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(rr, 10), rosso); m.position.set(x, y, z); m.rotation.x = 0.1; ospite.add(m); });
    // le ali, grandi, aperte dietro le spalle davanti allo schienale
    [-1, 1].forEach(k => { const a = ala(TM, r, k, 11); a.scale.setScalar(1.75); a.position.set(k * 0.16, 1.14, -0.24); a.rotation.set(0, -k * 0.25, k * -0.15); ospite.add(a); });
    fondi(ospite, hi);
    // la testa: la maschera da coniglio col cilindro; le orecchie escono dal cappello
    testaOspite = new THREE.Group(); testaOspite.position.set(0, 1.4, -0.08); ospite.add(testaOspite);
    const maschera = testaConiglio(TM, r, true, false); maschera.scale.setScalar(1.5); maschera.position.set(0, 0, -0.02); testaOspite.add(maschera);
    const cil = new THREE.Group(); cil.position.set(0.02, 0.2, -0.04); cil.rotation.set(-0.12, 0, -0.16); testaOspite.add(cil);
    cil.add(messo(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.24, 20), raso), 0, 0.12, 0));
    cil.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 24), raso));
    cil.add(messo(new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.045, 20), rosso), 0, 0.035, 0));
    const carta = cartello(0.07, 0.05, (f, w, h) => { f.fillStyle = '#e8dcc0'; f.fillRect(0, 0, w, h); f.fillStyle = '#1a0a08'; f.font = `bold ${h * 0.34}px Georgia, serif`; f.textAlign = 'center'; f.fillText('10/6', w / 2, h * 0.62); }); carta.position.set(0.0, 0.06, 0.112); carta.rotation.set(0, 0, 0.2); cil.add(carta);
    fondi(testaOspite);
    ospite.traverse(q => { if (q.isMesh) { q.castShadow = hi; interact.push({ mesh: q, label: 'chi aspetta a capotavola', view: null, action: () => say(['siediti. la cena è pronta da anni.', 'anche i conigli hanno le ali. lo sapevi?', 'non toccare il piatto degli altri.', 'le porte sono stanze. le stanze sono lavori. tu cosa sei?'][(Math.random() * 4) | 0]) }); } });
    colliders.push({ x: 0, z: TZ1 - 0.75, w: 1.0, d: 0.9 });
  }

  /* ================= I CONIGLI CON LE ALI: i trofei sui muri, e uno intero nella teca ================= */
  [[X0, -8, 0], [X0, -13, 1], [X0, -18, 2], [X1, -8, 3], [X1, -13, 0], [X1, -23, 1]].forEach(([x, z, k], i) => {
    const t = trofeo(TM, 70 + i, { corna: i === 2 || i === 4, rossi: i === 5 });
    fondi(t); t.position.set(x < 0 ? x + 0.16 : x - 0.16, 3.25, z); t.scale.setScalar(1.35); t.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(t);
    t.traverse(q => { if (q.isMesh) interact.push({ mesh: q, label: 'il trofeo · coniglio con le ali', view: null, action: () => say(['anche i conigli hanno le ali.', 'Lepus alatus. impagliato prima che imparasse a volare.', 'le ali sono vere. il coniglio no, non più.'][i % 3]) }); });
    void k;
  });
  const MC0 = { sasso: new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 0.9 }) };
  {   // la teca in fondo a destra: il coniglio intero, in piedi, le ali aperte
    const tx = 3.5, tz = -24.6;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e1410, roughness: 0.5 })); base.position.set(tx, 0.4, tz); g.add(base);
    const vetro = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.5, 0.84), new THREE.MeshStandardMaterial({ color: 0xd8e0e0, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0.4, depthWrite: false })); vetro.position.set(tx, 1.55, tz); g.add(vetro);
    const cor = new THREE.Group(); cor.position.set(tx, 0.8, tz); g.add(cor);
    const rt = rng(97);
    const muschio = new THREE.MeshStandardMaterial({ map: terriccio(64), color: 0x5a7040, roughness: 1 });
    const zolla = new THREE.Mesh(new THREE.SphereGeometry(0.44, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.1, 0.14, 0.85), muschio); cor.add(zolla);
    for (let i = 0; i < 6; i++) { const sx = new THREE.Mesh(new THREE.DodecahedronGeometry(0.04 + rt() * 0.05, 0), MC0.sasso); sx.position.set((rt() - 0.5) * 0.7, 0.02, (rt() - 0.5) * 0.5); sx.rotation.set(rt() * 3, rt() * 3, 0); sx.scale.y = 0.6; cor.add(sx); }
    // in piedi sulle zampe di dietro, come negli stemmi: le cosce, i piedi lunghi, la pancia, le zampe davanti alzate, la coda
    const pancia = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16).scale(0.82, 1.3, 0.78), TM.pelo); pancia.position.set(0, 0.36, 0); pancia.rotation.x = -0.12; cor.add(pancia);
    const petto = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12).scale(1, 1.1, 0.8), TM.pelo); petto.position.set(0, 0.48, 0.07); cor.add(petto);
    [-1, 1].forEach(k => {
      const co = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12).scale(0.75, 1, 1.15), TM.pelo); co.position.set(k * 0.12, 0.15, -0.01); cor.add(co);
      const pi = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.2, 4, 10).rotateX(Math.PI / 2), TM.pelo); pi.position.set(k * 0.12, 0.04, 0.1); pi.scale.set(1, 0.7, 1); cor.add(pi);
      const zd = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.15, 4, 8), TM.pelo); zd.position.set(k * 0.12, 0.55, 0.12); zd.rotation.set(-1.0, 0, k * 0.5); cor.add(zd);
      for (let d = 0; d < 3; d++) { const u = new THREE.Mesh(TM.denteG, TM.osso); u.scale.set(0.5, 0.6, 1); u.position.set(k * (0.15 + d * 0.012), 0.64 - d * 0.004, 0.2); u.rotation.x = -1.2; cor.add(u); }   // le unghie
    });
    const cod = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), TM.pelo); cod.position.set(0, 0.14, -0.17); cor.add(cod);
    const tt = testaConiglio(TM, rt, true, false); tt.position.set(0, 0.74, 0.04); tt.rotation.x = 0.12; tt.scale.setScalar(1.12); cor.add(tt);
    [-1, 1].forEach(k => { const a = ala(TM, rt, k, 11); a.scale.setScalar(1.7); a.position.set(k * 0.08, 0.5, -0.14); a.rotation.set(-0.15, -k * 0.35, k * -0.25); cor.add(a); });
    fondi(cor);
    // la cornice d'ottone della teca
    const tel = [], W2 = 0.52, D2 = 0.42, Y0 = 0.8, Y1 = 2.3;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => tel.push(new THREE.BoxGeometry(0.025, Y1 - Y0, 0.025).translate(tx + a * W2, (Y0 + Y1) / 2, tz + b * D2)));
    [Y0, Y1].forEach(y => { tel.push(new THREE.BoxGeometry(W2 * 2 + 0.03, 0.03, 0.03).translate(tx, y, tz - D2), new THREE.BoxGeometry(W2 * 2 + 0.03, 0.03, 0.03).translate(tx, y, tz + D2), new THREE.BoxGeometry(0.03, 0.03, D2 * 2).translate(tx - W2, y, tz), new THREE.BoxGeometry(0.03, 0.03, D2 * 2).translate(tx + W2, y, tz)); });
    tel.push(new THREE.SphereGeometry(0.05, 12, 8).translate(tx, Y1 + 0.05, tz));
    g.add(new THREE.Mesh(mergeGeometries(tel.map(q => q.toNonIndexed())), TM.ottone));
    const tg = cartello(0.6, 0.12, (f, w, h) => { f.fillStyle = '#a88a40'; f.fillRect(0, 0, w, h); f.fillStyle = '#2a1e08'; f.font = `italic ${h * 0.42}px Georgia, serif`; f.textAlign = 'center'; f.fillText('LEPUS ALATUS · l\'ultimo', w / 2, h * 0.64); }); tg.position.set(tx, 0.62, tz + 0.455); g.add(tg);
    colliders.push({ x: tx, z: tz, w: 1.2, d: 1.0 });
    interact.push({ mesh: vetro, label: 'la teca · Lepus alatus, l\'ultimo', view: null, action: () => say('l\'ultimo coniglio con le ali. dicono che dentro la teca, di notte, si senta battere.') });
  }

  /* ================= I MORTI CHE ESCONO DALLA TERRA, con le radici ================= */
  const MC = {
    pelle: new THREE.MeshStandardMaterial({ map: pelleMorta(61), color: 0xfff4e8, roughness: 0.62, emissive: 0x2c2018 }), buio: new THREE.MeshBasicMaterial({ color: 0x050202 }),
    osso: TM.osso, terra: new THREE.MeshStandardMaterial({ map: terriccio(62), roughness: 1 }),
    coccioChiaro: new THREE.MeshStandardMaterial({ color: 0xb4ac98, roughness: 0.6 }), coccioScuro: new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.6 }),
    testaCG: new THREE.SphereGeometry(0.1, 14, 12), orbitaG: new THREE.SphereGeometry(0.026, 10, 8), boccaG: new THREE.SphereGeometry(0.022, 10, 8),
    occhioMG: new THREE.SphereGeometry(0.012, 8, 6), occhioM: new THREE.MeshStandardMaterial({ color: 0xc8c0a0, roughness: 0.15, emissive: 0x100c04 }),
    denti: new THREE.MeshStandardMaterial({ color: 0xc8b890, roughness: 0.5 }), unghia: new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.4 }), unghiaG: new THREE.BoxGeometry(0.012, 0.014, 0.004),
    capelli: new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.8 }), straccio: new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 1, side: THREE.DoubleSide }),
    colloCG: new THREE.CylinderGeometry(0.045, 0.055, 0.14, 10), vertebraG: new THREE.CylinderGeometry(0.03, 0.026, 0.035, 8),
    bustoCG: new THREE.CapsuleGeometry(0.16, 0.32, 4, 12), palmoG: new THREE.BoxGeometry(0.075, 0.09, 0.026),
    ditoG: new THREE.CapsuleGeometry(0.009, 0.07, 2, 5).translate(0, 0.035, 0), colonnaG: new THREE.CapsuleGeometry(0.03, 0.4, 3, 6),
    tumuloG: new THREE.SphereGeometry(0.75, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), cocciG: new THREE.BoxGeometry(0.15, 0.02, 0.15)
  };
  const spesse = [], fini = [];
  const MORTI = [[-4.1, -3.9, 0, 0.5], [2.0, -4.6, 1, 2.2], [-1.9, -19.4, 2, 0], [4.1, -20.4, 3, 1.4], [4.2, -12.0, 1, 4.0], [-1.95, -12.0, 0, 3.5], [-4.2, -8.4, 3, 5.1]].slice(0, hi ? 7 : 5);
  MORTI.forEach(([x, z, tipo, ry], i) => {
    const cad = cadavere(MC, 400 + i, tipo); cad.g.position.set(x, 0, z); cad.g.rotation.y = ry; cad.g.updateMatrix(); cad.g.updateMatrixWorld(true);
    // le radici si calcolano nel sistema del gruppo: si torna all'origine per misurare, poi si rimette a posto
    const pos = cad.g.position.clone(), rot = cad.g.rotation.y; cad.g.position.set(0, 0, 0); cad.g.rotation.y = 0; cad.g.updateMatrixWorld(true);
    cad.g.position.copy(pos); cad.g.rotation.y = rot; cad.g.scale.setScalar(1.35); cad.g.updateMatrix();
    radici(cad, rng(500 + i), hi ? 18 : 11, spesse, fini); fondi(cad.g, true);
    g.add(cad.g); colliders.push({ x, z, w: 1.3, d: 1.3 });
    cad.g.traverse(q => { if (q.isMesh && q.material === MC.pelle) interact.push({ mesh: q, label: 'qualcuno che esce dalla terra', view: null, action: () => say(['respira? no. sono le radici che si muovono.', 'ha provato a uscire. il museo non lascia andare nessuno.', 'i filamenti lo tengono giù. o lo tengono vivo.', 'ha ancora gli occhi aperti, sotto la terra.'][i % 4]) }); });
  });
  // i filamenti lunghi: dai morti verso la tavola e le colonne, sul pavimento
  {
    const r = rng(808);
    MORTI.forEach(([x, z]) => {
      for (let k = 0; k < (hi ? 4 : 2); k++) {
        const tx = (r() < 0.5 ? (x < 0 ? -0.75 : 0.75) : (x < 0 ? -3 : 3)), tz = r() < 0.5 ? TZC + (r() - 0.5) * 8 : CAMPATE[(r() * CAMPATE.length) | 0];
        const pts = [new THREE.Vector3(x, 0.05, z)]; for (let s = 1; s < 6; s++) { const t = s / 6; pts.push(new THREE.Vector3(x + (tx - x) * t + (r() - 0.5) * 0.6, 0.015, z + (tz - z) * t + (r() - 0.5) * 0.6)); } pts.push(new THREE.Vector3(tx, 0.25 + r() * 0.4, tz));
        (r() < 0.5 ? fini : spesse).push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.006 + r() * 0.008, 4, false));
      }
    });
  }
  const radiciM = new THREE.Mesh(mergeGeometries(spesse), new THREE.MeshStandardMaterial({ color: 0x1a0e08, roughness: 0.45, metalness: 0.1 })); radiciM.castShadow = hi; g.add(radiciM);
  const filiM = new THREE.MeshStandardMaterial({ color: 0xd8c8b0, roughness: 0.5, emissive: 0x3a1408, emissiveIntensity: 1 });
  g.add(new THREE.Mesh(mergeGeometries(fini), filiM));

  /* ================= GLI SCHERMI: come a Lucidus, un video alla volta del muro dei tubi ================= */
  const neve = neveTv();
  const neveM = new THREE.MeshBasicMaterial({ map: neve.t, toneMapped: false });
  const video = schermiVideo(ctx, { coperture, volume: 0.5, giro: VIDEO_MURO });
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (attivo && video.acceso) video.pausa(si); });
  const cassaM = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.4, metalness: 0.3 });
  const schermo = (w, h, pos, ry, appeso) => {
    const gr = new THREE.Group(); gr.position.set(...pos); gr.rotation.y = ry; g.add(gr);
    const cassa = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.16), cassaM); cassa.position.z = -0.085; gr.add(cassa);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), neveM); gr.add(sc);
    if (appeso) { const top = 6.1 - pos[1]; [-w / 2 + 0.1, w / 2 - 0.1].forEach(x => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, top, 4), ferroM); c.position.set(x, h / 2 + top / 2, -0.08); gr.add(c); }); }
    video.aggiungi(sc, w, h, VIDEO_MURO[0], neveM, 'il muro dei tubi');
    interact.push({ mesh: cassa, label: 'lo schermo · il muro dei tubi', view: null, action: () => say('passano i video del sito, uno alla volta, su tutti gli schermi.') });
    return gr;
  };
  schermo(1.6, 0.9, [0, 3.55, -4.3], 0, true);
  schermo(1.7, 0.95, [0, 3.45, Z0 + 0.03], 0, false);
  schermo(0.72, 0.54, [-3, 2.1, -18 + 0.3], 0, false);
  if (hi) schermo(0.72, 0.54, [3, 2.1, -8 + 0.3], 0, false);
  // la pila di televisori senza segnale, nell'angolo
  {
    const r = rng(12), tvG = new THREE.BoxGeometry(1, 1, 1), scG = new THREE.PlaneGeometry(1, 1);
    const casse = [new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0x5a4a38, roughness: 0.45 }), new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.5 })];
    let y = 0; const pila = new THREE.Group(); pila.position.set(-4.35, 0, -21.8); pila.rotation.y = 0.5; g.add(pila);
    [[0.7, 0], [0.62, 0.05], [0.55, -0.06], [0.45, 0.08], [0.38, -0.02]].forEach(([s, dx], i) => {
      const t = new THREE.Group(); t.position.set(dx, y + s * 0.38, (r() - 0.5) * 0.06); t.rotation.y = (r() - 0.5) * 0.3; pila.add(t);
      const c = new THREE.Mesh(tvG, casse[i % 3]); c.scale.set(s, s * 0.76, s * 0.8); t.add(c);
      const sc = new THREE.Mesh(scG, neveM); sc.scale.set(s * 0.74, s * 0.55, 1); sc.position.z = s * 0.401; t.add(sc);
      y += s * 0.76;
    });
    colliders.push({ x: -4.35, z: -21.8, w: 1.0, d: 1.0 });
  }

  /* ================= L'INGRESSO: i tornelli, le teche coi reperti, l'insegna del museo ================= */
  {
    const tor = [], r = rng(21);
    [-4.2, -3.1, -2.0, 2.0, 3.1, 4.2].forEach((x, i) => {
      tor.push(new THREE.BoxGeometry(0.26, 0.95, 0.9).translate(x - 0.35, 0.475, 0.3));
      const rotto = i === 2;
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + (rotto ? 0.9 : 0); tor.push(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6).rotateZ(Math.PI / 2).translate(0.27, 0, 0).rotateX(a).translate(x - 0.22, 0.85, 0.3)); }
    });
    tor.push(new THREE.BoxGeometry(0.26, 0.95, 0.9).translate(4.85 - 0.0, 0.475, 0.3));
    g.add(new THREE.Mesh(mergeGeometries(tor.map(q => q.toNonIndexed())), new THREE.MeshStandardMaterial({ color: 0x6a6660, roughness: 0.35, metalness: 0.75 })));
    colliders.push({ x: -3.2, z: 0.3, w: 3.6, d: 0.9 }, { x: 3.2, z: 0.3, w: 3.6, d: 0.9 });
    const insegna = cartello(3.4, 0.55, (f, w, h) => { f.fillStyle = '#0c0606'; f.fillRect(0, 0, w, h); f.fillStyle = '#c4211c'; f.fillRect(0, h - 10, w, 10); f.fillStyle = '#efe6d2'; f.font = `900 ${h * 0.46}px Georgia, serif`; f.textAlign = 'center'; f.fillText('MUSEO DELLE STANZE', w / 2, h * 0.5); f.font = `italic ${h * 0.2}px Georgia, serif`; f.fillStyle = '#d8a898'; f.fillText('ingresso · non si esce uguali', w / 2, h * 0.8); }, { luce: true });
    insegna.position.set(0, 2.7, 0.45); g.add(insegna);
    // le due teche coi reperti: un cuore che galleggia, un coniglio con le ali appena nato
    [[-4.3, -1.4, 0], [4.3, -1.4, 1]].forEach(([x, z, k]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.05, 14), new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.5 })); p.position.set(x, 0.525, z); g.add(p);
      const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.14, roughness: 0.03, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide })); cam.position.set(x, 1.3, z); g.add(cam);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), cam.material); cup.position.set(x, 1.55, z); g.add(cup);
      const liquido = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0x8a6a20, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false })); liquido.position.set(x, 1.27, z); g.add(liquido);
      let dentro;
      if (k === 0) { dentro = new THREE.Mesh(organo(0.075, [1, 1.2, 0.9], 13, 0.12, 0.01), new THREE.MeshStandardMaterial({ color: 0x9a2020, roughness: 0.3 })); dentro.scale.setScalar(1.3); }
      else { dentro = trofeo(TM, 120, { scudo: false }); fondi(dentro); dentro.scale.setScalar(0.65); }
      dentro.position.set(x, 1.28, z); dentro.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(dentro);
      colliders.push({ x, z, w: 0.7, d: 0.7 });
      const testo = k === 0 ? 'reperto 1 · il cuore di chi è entrato per primo. non ha smesso.' : 'reperto 2 · coniglio con le ali, nato qui, sotto la tavola.';
      [p, cam].forEach(m => interact.push({ mesh: m, label: k === 0 ? 'reperto 1 · un cuore' : 'reperto 2 · un coniglio con le ali', view: null, action: () => say(testo) }));
    });
  }

  /* ================= LE SCRITTE: «anche i conigli hanno le ali», e il libro ================= */
  const pxm = hi ? 220 : 140;
  const scritta = (w, h, x, y, z, ry, draw) => { const p = panel(w, h, pxm, draw); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
  const SX = X0 + 0.02, DX = X1 - 0.02, RS = Math.PI / 2, RD = -Math.PI / 2;
  const grande = (w, h, x, y, z, ry, seed, col = '#b0140e', testo = 'anche i conigli hanno le ali') => scritta(w, h, x, y, z, ry, (c, cw, ch) => spray(c, testo, cw / 2, ch * 0.62, Math.min(ch * 0.5, cw * 0.92 / (testo.length * 0.56)), col, seed, { align: 'center' }));
  grande(4.2, 0.8, SX, 2.1, -2.6, RS, 1);
  grande(3.4, 0.7, DX, 1.7, -22.2, RD, 2);
  grande(7.0, 1.0, 0, 4.75, Z0 + 0.04, 0, 3, '#8a0a08');
  scritta(2.6, 1.3, DX, 1.75, -2.6, RD, (c, cw, ch, ppm) => scrawl(c, ['QUESTO È IL MUSEO', 'DI EMANUELE BACCIGALUPI.', 'ogni porta è una stanza,', 'ogni stanza è un lavoro.', 'la II è la radio. in fondo, la metro.'], cw * 0.04, ch * 0.2, 0.11 * ppm, 0.11 * ppm * 1.35, 11, '#120806', '#b0140e', ['stanza', 'radio', 'metro']));
  [[SX, -8, RS], [DX, -8, RD], [SX, -13, RS], [SX, -19.2, RS], [DX, -19.4, RD], [SX, -24.4, RS]].forEach(([x, z, ry], i) => {
    const fr = FRASI[(i + 1) % FRASI.length], lung = Math.max(...fr.map(s => s.length)), w = Math.min(2.4, 0.35 + lung * 0.066), h = 0.3 + fr.length * 0.24;
    scritta(w, h, x, i === 5 ? 2.2 : 1.55, z, ry, (c, cw, ch, ppm) => scrawl(c, fr, cw * 0.04, ch * 0.24, 0.12 * ppm, 0.12 * ppm * 1.35, 20 + i, i % 3 === 1 ? '#5a0604' : '#0e0806', '#b0140e', ['conigli', 'coniglio', 'ED', 'perdono', 'trasparente']));
  });
  {   // per terra, davanti alla tavola, a vernice rossa
    const p = panel(4.4, 0.9, pxm, (c, cw, ch) => spray(c, 'ANCHE I CONIGLI HANNO LE ALI', cw / 2, ch * 0.68, Math.min(ch * 0.5, cw * 0.92 / (28 * 0.6)), '#9a0c08', 9, { align: 'center', drips: 0 }));
    p.rotation.x = -Math.PI / 2; p.position.set(0, 0.006, -4.6); g.add(p);
  }
  // le targhe della stazione: LIMINAL, come nelle metropolitane vere
  {
    const tg = cartello(2.0, 0.42, (f, w, h) => { f.fillStyle = '#efe6d2'; f.fillRect(0, 0, w, h); f.fillStyle = '#8a1410'; f.fillRect(0, 0, w, h * 0.18); f.fillRect(0, h * 0.82, w, h * 0.18); f.fillStyle = '#1a0e0c'; f.font = `900 ${h * 0.48}px Arial Black, Arial, sans-serif`; f.textAlign = 'center'; f.fillText('LIMINAL', w / 2, h * 0.68); for (let i = 0; i < 900; i++) { f.fillStyle = `rgba(40,24,12,${Math.random() * 0.12})`; f.fillRect(Math.random() * w, Math.random() * h, 3, 3); } });
    [[SX, -24.5, RS], [DX, -15.5 + 3.6, RD]].forEach(([x, z, ry]) => { const t = tg.clone(); t.position.set(x, 3.75, z); t.rotation.y = ry; g.add(t); });
  }

  /* ================= LE PORTE, coi neon ================= */
  const blocca = (nome) => {
    let w = document.getElementById('corr-lavori');
    if (!w) { w = document.createElement('div'); w.id = 'corr-lavori'; w.className = 'ostacolo'; document.body.appendChild(w); }
    w.innerHTML = '<b>in lavorazione</b><span>' + nome + ' · la stanza non è ancora costruita</span>';
    w.hidden = false; clearTimeout(w._t); w._t = setTimeout(() => { w.hidden = true; }, 2600);
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (e) { }
  };
  // il riverbero rosso dell'insegna sul muro: una macchia di luce finta (niente luci vere: sul telefono costano)
  const alone = (() => { const c = canvas(128, 128), f = c.getContext('2d'), gr = f.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,40,20,.55)'); gr.addColorStop(1, 'rgba(255,40,20,0)'); f.fillStyle = gr; f.fillRect(0, 0, 128, 128); return new THREE.MeshBasicMaterial({ map: toTex(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); })();
  const porte = [], neons = [];
  const PORTE = [
    { id: 'chi', num: 'I', nome: 'Chi sono', lato: -1, z: -5.5, colore: 0x6a5a1a, viva: true },
    { id: 'kaoss', num: 'II', nome: 'Radio KaOsS', lato: 1, z: -5.5, colore: 0x5a1a14, viva: true },
    { id: 'visual', num: 'III', nome: 'Visual & AI', lato: -1, z: -10.5, colore: 0x2c3440, viva: true },
    { id: 'cosmo', num: 'IV', nome: 'Memorie del Cosmo', lato: 1, z: -10.5, colore: 0x1e2a3a, viva: true },
    { id: 'codice', num: 'V', nome: 'Codice', lato: 0, x: -3.3, z: Z0, colore: 0x2a3a26, viva: true },
    { id: 'illustrazioni', num: 'VI', nome: 'Illustrazioni', lato: -1, z: -15.5, colore: 0x4a4038, viva: true }
  ];
  const nodoPorta = {};
  const cornici = [];
  PORTE.forEach(p => {
    const d = p.id === 'codice' ? portaHotel({ aperta: 0 }) : porta({ colore: p.colore, aperta: 0, lavori: !p.viva });
    if (p.id !== 'codice') d.scale.setScalar(1.15);
    const ne = neon(p.num + ' · ' + p.nome); ne.scale.setScalar(1.2);
    const al = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), alone);
    let pos, look;
    if (p.lato === 0) {
      d.position.set(p.x, 0, Z0 + 0.07); ne.position.set(p.x, 2.95, Z0 + 0.06); al.position.set(p.x, 2.8, Z0 + 0.05);
      pos = [p.x, 1.6, Z0 + 2.2]; look = [p.x, 1.3, Z0];
    } else {
      const x = p.lato < 0 ? X0 + 0.07 : X1 - 0.07, ry = p.lato < 0 ? Math.PI / 2 : -Math.PI / 2;
      d.position.set(x, 0, p.z); d.rotation.y = ry;
      ne.position.set(p.lato < 0 ? X0 + 0.06 : X1 - 0.06, 2.85, p.z); ne.rotation.y = ry;
      al.position.set(p.lato < 0 ? X0 + 0.05 : X1 - 0.05, 2.7, p.z); al.rotation.y = ry;
      pos = [x - p.lato * 1.7, 1.6, p.z]; look = [x, 1.3, p.z];
      // la cornice di pietra scura intorno alla porta
      const cf = new THREE.Group(); cf.position.copy(d.position); cf.rotation.y = ry;
      cornici.push(...[[-0.78, 1.3, 0.22, 2.6], [0.78, 1.3, 0.22, 2.6], [0, 2.62, 1.78, 0.24]].map(([cx, cy, w, h]) => { const q = new THREE.BoxGeometry(w, h, 0.12).translate(cx, cy, 0.02); cf.updateMatrix(); q.applyMatrix4(cf.matrix); return q; }));
    }
    g.add(d); g.add(ne); g.add(al);
    neons.push({ m: ne.material, al, fase: Math.random() * 10, guasto: p.id === 'chi' });
    const n = { id: p.id, label: p.nome, view: view(at(...pos), at(...look)) }; nodes.push(n); nodoPorta[p.id] = n;
    const action = p.viva ? () => ctx.entra && ctx.entra(p.id) : () => { blocca(p.nome); d.userData.trema = 0.5; };
    d.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: p.num + ' · ' + p.nome + (p.viva ? ' · entra' : ' · in lavorazione'), view: n.view, action }); });
    interact.push({ mesh: ne, label: p.num + ' · ' + p.nome, view: n.view, action });
    porte.push(d);
  });
  g.add(new THREE.Mesh(mergeGeometries(cornici), new THREE.MeshStandardMaterial({ color: 0x1e1814, roughness: 0.6 })));

  /* LA MAPPA DELLA METROPOLITANA: sul muro di destra. Si tocca una fermata e si scende in stazione */
  {
    const MW = 2.2, MH = 1.38, mz = -15.5;
    const FERMATE = [
      ['sala', 'Radio KaOsS', 150, 330], ['live', 'la stanza del live', 150, 470], ['corridoio', 'l\'atrio del museo', 400, 330],
      ['chi', 'I · la cucina', 400, 140], ['visual', 'III · il cinema', 560, 180], ['cosmo', 'IV · la cameretta', 600, 470],
      ['codice', 'V · la hall dell\'hotel', 660, 330], ['lift', 'l\'ascensore', 820, 230], ['gioco1', 'il fanciullo', 930, 140], ['gioco2', 'Lucidus', 930, 320, 'sotto'], ['bunker', 'il bunker', 860, 430],
      ['illustrazioni', 'VI · la mostra', 400, 560]
    ];
    const LINEE = [
      ['#c4211c', 'linea KaOsS', ['live', 'sala', 'corridoio']], ['#e8b820', 'linea Chi sono', ['corridoio', 'chi']], ['#2ab8a0', 'linea Visual', ['corridoio', 'visual']],
      ['#3a6ad8', 'linea Cosmo', ['corridoio', 'cosmo']], ['#5aa82a', 'linea Codice', ['corridoio', 'codice', 'lift', 'gioco1']], ['#5aa82a', '', ['lift', 'gioco2']],
      ['#7a7a76', 'diramazione bunker', ['codice', 'bunker']], ['#b89a6a', 'linea Illustrazioni', ['corridoio', 'illustrazioni']]
    ];
    const pos = id => FERMATE.find(f => f[0] === id);
    const c = canvas(1024, 640), f = c.getContext('2d'), rr = rng(4040);
    f.fillStyle = '#ece6d8'; f.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(${110 + rr() * 40 | 0},${90 + rr() * 30 | 0},${60 + rr() * 20 | 0},${0.04 + rr() * 0.1})`; torn(f, rr, rr() * 1024, rr() * 640, 20 + rr() * 90, 20 + rr() * 70, 0.6, 20); f.fill(); }
    f.fillStyle = '#1a1816'; f.fillRect(0, 0, 1024, 64); f.fillStyle = '#ece6d8'; f.font = 'bold 34px Arial, sans-serif'; f.fillText('LIMINAL · RETE DELLE STANZE', 28, 44); f.font = '18px Arial, sans-serif'; f.fillStyle = '#c4211c'; f.fillText('tocca: scendi in metro', 760, 42);
    LINEE.forEach(([col, , ferm]) => { f.strokeStyle = col; f.lineWidth = 14; f.lineCap = 'round'; f.lineJoin = 'round'; f.beginPath(); ferm.forEach((id, i) => { const [, , x, y] = pos(id); if (!i) f.moveTo(x, y); else { const [, , px, py] = pos(ferm[i - 1]); const dx = x - px, dy = y - py, k = Math.min(Math.abs(dx), Math.abs(dy)); f.lineTo(px + Math.sign(dx) * k, py + Math.sign(dy) * k); f.lineTo(x, y); } }); f.stroke(); });
    FERMATE.forEach(([id, nome, x, y, dove]) => {
      const scambio = id === 'corridoio' || id === 'codice' || id === 'sala' || id === 'lift';
      f.fillStyle = '#fff'; f.strokeStyle = '#1a1816'; f.lineWidth = scambio ? 7 : 5; f.beginPath(); f.arc(x, y, scambio ? 19 : 13, 0, 7); f.fill(); f.stroke();
      f.fillStyle = '#1a1816'; f.font = `${scambio ? 'bold ' : ''}22px Arial, sans-serif`; const tw = f.measureText(nome).width;
      if (dove === 'sotto') f.fillText(nome, x - tw / 2, y + 42);
      else { const tx = x + 26 + tw > 1010 ? x - 26 - tw : x + 26; f.fillText(nome, tx, y + (y < 200 ? -18 : 30) + (y < 200 ? 0 : -24) + 8); }
    });
    let lx = 28; LINEE.forEach(([col, nome]) => { if (!nome) return; f.fillStyle = col; f.fillRect(lx, 606, 26, 10); f.fillStyle = '#3a3630'; f.font = '15px Arial, sans-serif'; f.fillText(nome, lx + 32, 616); lx += 40 + f.measureText(nome).width; });
    f.fillStyle = 'rgba(196,33,28,.9)'; f.font = 'italic 16px Arial, sans-serif'; f.fillText('il mondo fuori non è sulla mappa. ci si arriva a piedi, dal bunker.', 520, 580);
    for (let i = 0; i < 3000; i++) { f.fillStyle = rr() > 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.06)'; f.fillRect(rr() * 1024, rr() * 640, 2, 2); }
    const mappa = new THREE.Group(); mappa.position.set(X1 - 0.04, 1.6, mz); mappa.rotation.y = -Math.PI / 2; g.add(mappa);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(MW + 0.12, MH + 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0x2a2a28, metalness: 0.7, roughness: 0.4 })); cornice.position.z = -0.02; mappa.add(cornice);
    const mt = toTex(c);
    const carta = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({ map: mt, emissiveMap: mt, emissive: 0xffffff, emissiveIntensity: 0.32, roughness: 0.7 })); carta.position.z = 0.01; mappa.add(carta);
    const qui = new THREE.Mesh(new THREE.CircleGeometry(0.035, 20), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); const [, , qx, qy] = pos('corridoio'); qui.position.set((qx / 1024 - 0.5) * MW, (0.5 - qy / 640) * MH, 0.03); mappa.add(qui); mappa.userData.qui = qui;
    const vai = id => { if (id === 'corridoio') { say('sei qui.'); return; } if (id === 'live') { ctx.alLive && ctx.alLive(); return; } if (id === 'sala') { ctx.entra && ctx.entra('kaoss'); return; } ctx.entra && ctx.entra(id); };
    const nodoM = { id: 'mappa', label: 'la mappa', view: view(at(X1 - 1.4, 1.6, mz), at(X1, 1.5, mz)) }; nodes.push(nodoM);
    FERMATE.forEach(([id, nome, x, y]) => {
      const hs = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hs.position.set((x / 1024 - 0.5) * MW, (0.5 - y / 640) * MH, 0.04); mappa.add(hs);
      interact.push({ mesh: hs, label: 'metro · ' + nome + (id !== 'corridoio' ? ' · scendi in stazione' : ''), view: null, action: () => (ctx.metro && id !== 'corridoio' ? ctx.metro(id) : vai(id)) });
    });
    interact.push({ mesh: carta, label: 'la mappa della metropolitana · scendi in stazione', view: nodoM.view, action: () => { if (ctx.metro) ctx.metro(null); } });
    metroQui = qui;
  }

  /* la porta da dove si arriva: torna a liminal.exe */
  const uscita = porta({ colore: 0x1a1a1a }); uscita.scale.setScalar(1.15);
  uscita.position.set(0, 0, Z1 - 0.07); uscita.rotation.y = Math.PI; g.add(uscita);
  const nu = neon('◁ liminal.exe'); nu.position.set(0, 2.85, Z1 - 0.06); nu.rotation.y = Math.PI; g.add(nu);
  neons.push({ m: nu.material, fase: 3, guasto: true });
  const nUscita = { id: 'uscita', label: 'liminal.exe', view: view(at(0, 1.6, Z1 - 2), at(0, 1.3, Z1)) }; nodes.push(nUscita);
  const esci = () => { location.href = 'index.html?riavvio'; };
  uscita.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'torna a liminal.exe', view: nUscita.view, action: esci }); });

  /* l'inchiostro che cola dai muri */
  const goccia = new THREE.MeshStandardMaterial({ color: 0x040405, roughness: 0.03, metalness: 0.4 });
  const sciaM = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.95, depthWrite: false });
  const gocce = [], rg = rng(55);
  for (let i = 0; i < (hi ? 12 : 7); i++) {
    const sx = rg() < 0.5, m = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), goccia); m.scale.y = 1.8;
    const scia = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 1), sciaM);
    const x = sx ? X0 + 0.012 : X1 - 0.012, z = Z1 - 2 - rg() * (L - 4);
    m.position.set(x, H - 0.05, z); scia.position.set(x + (sx ? 0.002 : -0.002), H, z); scia.rotation.y = sx ? Math.PI / 2 : -Math.PI / 2;
    g.add(m); g.add(scia);
    gocce.push({ m, scia, x, z, y: H - 0.05 - rg() * 1.5, v: 0.05 + rg() * 0.1, cade: 0, ferma: 1.1 + rg() * 0.8 });
  }
  // pozze d'inchiostro
  {
    const pozzaM = new THREE.MeshStandardMaterial({ color: 0x030304, roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const rp = rng(91);
    for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.1 + rp() * 0.35, 18), pozzaM); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6 + rp() * 0.6; p.position.set(rp() < 0.5 ? X0 + 0.3 + rp() * 0.6 : X1 - 0.3 - rp() * 0.6, 0.004, Z1 - 2 - rp() * (L - 6)); g.add(p); }
  }

  /* le lumache, i ragni sui muri e sulla tavola, le ragnatele, il ragno grande che scende sulle scale */
  const lumache = buildLumache(g, [[X0 + 0.4, X0 + 1.6, Z0 + 1, Z1 - 3, 0], [X1 - 1.6, X1 - 0.4, Z0 + 1, Z1 - 3, 0]], hi ? 10 : 4);
  const vietato = (sx, y, z) => PORTE.some(d => d.lato !== 0 && (d.lato < 0) === sx && Math.abs(z - d.z) < 1.1 && y < 3.3) || (y > 2.3 && [-8, -13, -18, -23].some(q => Math.abs(z - q) < 0.5)) || (!sx && Math.abs(z + 15.5) < 1.3 && y < 2.5);
  const ragni = [];
  for (let i = 0; i < (hi ? 8 : 3); i++) {
    const rr = rng(300 + i), sp = ragno(300 + i, 0.06 + rr() * 0.07), sx = i % 2 === 0;
    sp.g.rotation.z = sx ? -Math.PI / 2 : Math.PI / 2;
    let py, pz, k = 0; do { py = 0.6 + rr() * 3.2; pz = Z1 - 1.5 - rr() * (L - 3); k++; } while (k < 30 && vietato(sx, py, pz));
    sp.g.position.set(sx ? X0 + 0.02 : X1 - 0.02, py, pz); g.add(sp.g);
    ragni.push({ ...sp, sx, dir0: rr() * 6.28, pausa: rr() * 3, v: 0.14 + rr() * 0.2, t: rr() * 10, muro: true });
  }
  for (let i = 0; i < (hi ? 2 : 1); i++) {   // due ragni che camminano tra i piatti
    const sp = ragno(380 + i, 0.05); sp.g.position.set((i ? 0.3 : -0.3), 0.8, TZC + (i ? 2 : -2)); g.add(sp.g);
    ragni.push({ ...sp, dir0: i * 2, pausa: 1 + i, v: 0.12, t: 0, tavola: true });
  }
  {
    const tele = [[X0 + 0.9, H + 0.5, Z1 - 0.05, 0, 1.1], [X1 - 0.9, H + 0.5, Z1 - 0.05, 0, 1.2], [X0 + 0.9, H + 0.4, Z0 + 0.05, 0, 1.0], [-2.75, 3.2, -13 + 0.29, 0, 0.6], [2.75, 2.6, -3 + 0.29, 0, 0.5], [X1 - 0.05, 3.6, -24.5, -Math.PI / 2, 0.9]];
    tele.forEach(([x, y, z, ry, s], i) => { const t = ragnatela(s, 600 + i); t.position.set(x, y, z); t.rotation.y = ry; t.rotation.z = i * 0.7; g.add(t); });
  }
  const ragnone = ragno(777, 0.34); ragnone.g.rotation.x = -Math.PI / 2; ragnone.g.position.set(0.6, 3.5, -23.2); g.add(ragnone.g);
  const filoR = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 3), new THREE.MeshBasicMaterial({ color: 0xc8c0b0, transparent: true, opacity: 0.5 })); g.add(filoR);
  ragnone.g.traverse(q => { if (q.isMesh) interact.push({ mesh: q, label: 'il ragno che scende', view: null, action: () => say('scende quando non guardi. sale quando guardi.') }); });

  /* la polvere nella luce: punti che galleggiano */
  const NP = hi ? 360 : 160, pp = new Float32Array(NP * 3), rpo = rng(17);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (rpo() - 0.5) * 9; pp[i * 3 + 1] = rpo() * 5; pp[i * 3 + 2] = Z1 - rpo() * L; }
  const polvereG = new THREE.BufferGeometry(); polvereG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvere = new THREE.Points(polvereG, new THREE.PointsMaterial({ color: 0xffd8b0, size: 0.018, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(polvere);

  const entry = view(at(0, 1.6, 1.9), at(0, 1.45, -12));
  const camL = new THREE.Vector3();
  let blackout = 0, prossimoBlackout = 14, attivo = false, nevT = 0, scesa = false, nebbiaPrima = null;
  const nebbia = new THREE.FogExp2(0x070303, 0.034);
  /* dove si può stare: dentro l'atrio, fuori dalle colonne, dalla tavola e dai morti; sulle scale si scende */
  const libero = (x, z) => {
    if (x < X0 + 0.35 || x > X1 - 0.35 || z > Z1 - 0.45) return false;
    if (z < SZ + 0.1 && Math.abs(x) < SC1 + 0.35) return Math.abs(x) < SC1 - 0.3 && z > SZ - 1.6;
    if (z < Z0 + 0.45) return false;
    return !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.3 && Math.abs(z - c.z) < c.d / 2 + 0.3);
  };
  return {
    group: g, interact, nodes, entry, porta: nodoPorta, daMetro, libero,
    bounds: { x0: X0 + 0.35, x1: X1 - 0.35, z0: Z0 + 0.45, z1: Z1 - 0.45 },
    colliders,
    attiva(si) {
      attivo = si; video.accendi(si);
      if (si) { nebbiaPrima = scene.fog; scene.fog = nebbia; } else { if (scene.fog === nebbia) scene.fog = nebbiaPrima; scesa = false; }
    },
    update(t, dt, cam, renderer) {
      if (!g.visible) return;
      if (cam) { camL.copy(cam.position); g.worldToLocal(camL); }
      // le scale: chi ci mette piede scende alla metro
      if (camL.z < SZ - 0.5 && Math.abs(camL.x) < SC1 && !scesa) { scesa = true; say('scendi le scale… la metro'); ctx.metro && ctx.metro(null); }
      if (camL.z > SZ + 1) scesa = false;
      if (cam && renderer) video.aggiorna(cam, renderer, dt);
      nevT -= dt; if (nevT <= 0) { nevT = 0.09; neve.disegna(t); }
      prossimoBlackout -= dt;
      if (prossimoBlackout <= 0) { blackout = 0.5 + Math.random() * 0.7; prossimoBlackout = 12 + Math.random() * 16; }
      if (blackout > 0) blackout -= dt;
      lampade.forEach(lp => {
        if (lp.perno) { lp.perno.rotation.x = Math.sin(t * 1.1 + lp.fase) * lp.amp; lp.perno.rotation.z = Math.sin(t * 0.8 + lp.fase * 1.3) * lp.amp * 0.6; }
        let k = 1;
        if (lp.candela) k = 0.85 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23 + 1) * 0.04 + (Math.random() - 0.5) * 0.06;
        else if (lp.rotta) k = (Math.sin(t * 17) > 0.6 || Math.random() < 0.05) ? 0.06 : 1;
        else if (Math.random() < 0.005) k = 0.2;
        if (blackout > 0) k *= lp.candela ? 0.35 : 0.03;
        lp.l.intensity = lp.int * k; if (lp.bm) lp.bm.emissiveIntensity = 0.2 + 2.4 * k;
      });
      sottoTavola.intensity = 5 * (0.8 + Math.sin(t * 11) * 0.1 + Math.random() * 0.1);
      rossaScale.intensity = 26 * (0.75 + 0.25 * Math.sin(t * 0.9));
      // il lampadario dondola piano, le marionette ognuna per conto suo
      lampadario.rotation.y = Math.sin(t * 0.13) * 0.25; lampadario.rotation.z = Math.sin(t * 0.37) * 0.015;
      marionette.forEach(m => {
        m.g.rotation.x = Math.sin(t * 0.9 + m.f) * m.amp; m.g.rotation.z = Math.sin(t * 0.7 + m.f * 1.7) * m.amp * 0.8;
        m.corpo.rotation.y += Math.sin(t * 0.3 + m.f) * dt * m.giro;
        m.arti.forEach(a => { a.sp.rotation.x = Math.sin(t * 1.3 + a.f) * a.k; a.gom.rotation.x = 0.15 + Math.sin(t * 1.3 + a.f - 0.6) * a.k * 0.8; });
      });
      // chi aspetta a capotavola gira la testa verso di te, lento
      { const dx = camL.x - ospite.position.x, dz = camL.z - ospite.position.z, voglio = Math.max(-0.9, Math.min(0.9, Math.atan2(dx, dz))); testaOspite.rotation.y += (voglio - testaOspite.rotation.y) * Math.min(1, dt * 0.8); testaOspite.rotation.z = Math.sin(t * 0.5) * 0.08; }
      neons.forEach(n => {
        let o = 0.88 + Math.sin(t * 50 + n.fase) * 0.04;
        if (n.guasto && (Math.sin(t * 3.1 + n.fase) > 0.93 || Math.random() < 0.02)) o = 0.12;
        if (blackout > 0) o *= 0.5;
        n.m.opacity = o; if (n.al) n.al.material.opacity = o;
      });
      porte.forEach(d => { const u = d.userData; if (u.trema > 0) { u.trema -= dt; u.cerniera.rotation.y = u.base + Math.sin(u.trema * 60) * 0.03 * u.trema; } });
      gocce.forEach(q => {
        if (q.cade > 0) { q.cade += dt; q.m.position.y -= dt * (1 + q.cade * 9); if (q.m.position.y < 0.02) { q.cade = 0; q.y = H - 0.05; q.m.position.y = q.y; } }
        else { q.y -= q.v * dt * (Math.sin(t * 0.7 + q.z) > -0.3 ? 1 : 0.1); q.m.position.y = q.y; if (q.y < q.ferma) q.cade = 0.001; }
        const bottom = Math.max(q.ferma, Math.min(q.y, H - 0.05));
        q.scia.scale.y = Math.max(0.01, H - bottom); q.scia.position.y = (H + bottom) / 2;
      });
      ragni.forEach(s => {
        s.t += dt;
        if (s.pausa > 0) { s.pausa -= dt; s.update(dt, 0, t); if (s.pausa <= 0) { s.dir0 += (Math.random() - 0.5) * 2.4; s.corsa = 0.6 + Math.random() * 1.6; } return; }
        s.corsa -= dt;
        if (s.tavola) {
          let nx = s.g.position.x + Math.sin(s.dir0) * s.v * dt, nz = s.g.position.z + Math.cos(s.dir0) * s.v * dt;
          if (Math.abs(nx) > 0.72 || nz > TZ0 - 0.1 || nz < TZ1 + 0.1) { s.dir0 += Math.PI + (Math.random() - 0.5); nx = s.g.position.x; nz = s.g.position.z; }
          s.g.position.x = nx; s.g.position.z = nz; s.dir.rotation.y = s.dir0;
        } else {
          const dz = Math.cos(s.dir0) * s.v * dt, dy = Math.sin(s.dir0) * s.v * dt;
          let ny = s.g.position.y + dy, nz = s.g.position.z + dz;
          if (ny < 0.4 || ny > H - 0.1 || nz < Z0 + 0.4 || nz > Z1 - 0.4 || vietato(s.sx, ny, nz)) { s.dir0 += Math.PI + (Math.random() - 0.5); ny = s.g.position.y; nz = s.g.position.z; }
          s.g.position.y = ny; s.g.position.z = nz;
          s.dir.rotation.y = (s.sx ? 1 : -1) * s.dir0 + (s.sx ? 0 : Math.PI);
        }
        s.update(dt, 1, t);
        if (s.corsa <= 0) s.pausa = 0.8 + Math.random() * 3.5;
      });
      // il ragno grande: scende quando gli volti le spalle, sale quando lo guardi
      {
        const rp = ragnone.g.position, guarda = cam ? (() => { const d = new THREE.Vector3(); cam.getWorldDirection(d); const v = new THREE.Vector3(rp.x - camL.x, rp.y - camL.y, rp.z - camL.z).normalize(); return d.dot(v) > 0.8; })() : false;
        rp.y = Math.max(2.0, Math.min(5.4, rp.y + (guarda ? 0.5 : -0.12) * dt));
        ragnone.update(dt, 0.3, t);
        const top = H + VOLTA - 0.15; filoR.scale.y = top - rp.y; filoR.position.set(rp.x, (top + rp.y) / 2, rp.z);
      }
      const pa = polvereG.attributes.position; for (let i = 0; i < NP; i++) { let y = pa.getY(i) + dt * 0.03; if (y > 5) y = 0; pa.setY(i, y); pa.setX(i, pa.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.02); } pa.needsUpdate = true;
      lumache(t, dt);
    }
  };
}
