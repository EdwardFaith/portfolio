/* =========================================================
   L'HANGAR — l'atrio del museo, l'hub del sito 3D.
   Un hangar di acciaio scuro: pilastri, croci di Sant'Andrea, la
   passerella in alto, le capriate ad arco con le strisce di luce
   fredda. In mezzo, su un cerchio di lamiera, la scultura: un fascio
   di cavi che sale e si apre in un sole con un occhio. Immobile.
   Per terra girano due macchine: un ragno e una lumaca di metallo.
   In fondo il muro degli schermi (passano i video del sito) con la
   porta V; sui lati le porte stagne delle stanze, con l'EXIT rosso.
   Alle spalle di chi arriva: i tornelli e le scale della metro.
   I modelli (l'architettura, la scultura, il ragno, la lumaca) sono
   fatti in Blender: kaoss3d/blender/*.py → kaoss3d/hangar/*.glb.
   Qui: i materiali, le luci, le scritte, la mappa, le animazioni.
   Sta sotto terra (Y): main.js disegna solo la stanza dove si è.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { panel, scrawl, spray } from '../stanza/graffiti.js';
import { schermiVideo } from './schermi.js?v=7';
import { caricaCumuli } from './cumuli.js?v=4';
import { decoroAnte, dipinto, foglio, onAir, zerbino } from './porte.js?v=1';

export const Y = -80;
// la pianta (uguale a blender/hangar.py): x da -10 a 10, z da +4 (la stazione) a -34 (il muro degli schermi)
const X0 = -10, X1 = 10, ZF = 4, ZB = -34, ZS = -15, PX = 3.6, ZT = 2.3;
const CARTELLA = new URL('./hangar/', import.meta.url).href, VER = '?v=6';

/* frasi dal libro «anche i conigli hanno le ali» */
const FRASI = [
  ['Non diventare trasparente.'],
  ['Edward era un coniglio', 'spaventato dal mondo', 'e dall\'ordine delle cose.'],
  ['I conigli si estinguono sempre,', 'e si estinguono da soli.'],
  ['Senza ricordo,', 'non ti perdono.'],
  ['ED, devi tornare a casa, ED!'],
  ['Non basta esistere,', 'non basta stare fermi.'],
  ['Non disturba, quel rumore?']
];
const PORTE = [
  { id: 'chi', num: 'I', nome: 'Chi sono' },
  { id: 'kaoss', num: 'II', nome: 'Radio KaOsS' },
  { id: 'visual', num: 'III', nome: 'Visual & AI' },
  { id: 'cosmo', num: 'IV', nome: 'Memorie del Cosmo' },
  { id: 'codice', num: 'V', nome: 'Hotel' },   // la porta in fondo: la hall dell'hotel (poi l'ascensore)
  { id: 'illustrazioni', num: 'VI', nome: 'Illustrazioni' }
];
/* i video del muro dei tubi del sito: passano uno alla volta, su tutti gli schermi col video */
const VIDEO_MURO = ['DSSlnXeicsQ', 'TzRSjsjwbbY', 'aSD5oB4C2k0', '7Nyp5zsjTrs', 'yHmR2vto5jY', 'IA8NHwhZ0mE', '3wkQ1VnV9MQ', '2Jwhzy_S8os', 'J3xjF9M7McU', 'kdEGkCbDpNo', 'ljEb-Hk1RXM', 'ewnP55nij-w', 'ydTiEnOoZOw', 'd15N1SJYna8', 'JVGrP0rJb6I', 'OLdtHKF-bF0', 'mBuTbn52NwU', 'pSX-55V5WDs', 'gooO59AD_rs', 'JssRfsHdp7E', 'sTxUuiy72gg', 'idShNGihgTo', 'HazCE6VEUZg', 'Jr15_es8qso', '1UVq6lwP8RY', 'd4vJcflAObA'];

/* ---------------------------------------------------------
   I MATERIALI: nei .glb c'è solo il nome; qui il colore (lineare,
   come in Blender), metallo, ruvidità e la texture che si ripete
   (metallo, carbonio, lamiera, cemento: blender/texture.py).
   --------------------------------------------------------- */
const MAT = {
  pavimento: [[0.2, 0.21, 0.21], 0.2, 0.6, 'cemento'],
  lamiera: [[0.22, 0.23, 0.23], 0.9, 0.45, 'lamiera'],
  grata: [[0.09, 0.1, 0.1], 0.9, 0.5, 'metallo'],
  struttura: [[0.13, 0.15, 0.145], 0.75, 0.5, 'metallo'],
  pannello: [[0.17, 0.19, 0.185], 0.6, 0.55, 'metallo'],
  metallo_scuro: [[0.06, 0.06, 0.065], 0.9, 0.36, 'metallo'],
  acciaio: [[0.58, 0.59, 0.61], 1.0, 0.3, 'metallo'],
  gomma: [[0.02, 0.02, 0.022], 0.0, 0.62],
  piastrelle: [[0.62, 0.58, 0.5], 0.0, 0.35, 'cemento'],
  cornice_schermo: [[0.04, 0.045, 0.05], 0.8, 0.35, 'metallo'],
  corazza: [[0.13, 0.135, 0.14], 0.8, 0.48, 'metallo'],
  carbonio: [[0.16, 0.16, 0.17], 0.3, 0.38, 'carbonio'],
  cromo: [[0.85, 0.85, 0.87], 1.0, 0.14],
  rame: [[0.8, 0.42, 0.25], 1.0, 0.32],
  ottone: [[0.72, 0.56, 0.3], 1.0, 0.35],
  vetro_lente: [[0.01, 0.012, 0.015], 0.2, 0.05],
  bronzo_scuro: [[0.12, 0.11, 0.1], 0.85, 0.4, 'metallo'],
  bronzo_veste: [[0.1, 0.095, 0.09], 0.8, 0.46, 'metallo'],
  rame_scuro: [[0.42, 0.22, 0.13], 1.0, 0.4, 'metallo'],
  sclera: [[0.5, 0.48, 0.44], 0.0, 0.25],
  pupilla: [[0.005, 0.005, 0.006], 0.0, 0.05],
  // gli oggetti attorno alle porte (blender/porte.py)
  legno: [[0.25, 0.14, 0.07], 0.0, 0.6], tessuto: [[0.1, 0.025, 0.02], 0.0, 0.92], plastica: [[0.03, 0.03, 0.033], 0.1, 0.5],
  specchio: [[0.9, 0.9, 0.92], 1.0, 0.04], vernice_rossa: [[0.55, 0.03, 0.02], 0.0, 0.35], gomma_rosa: [[0.7, 0.33, 0.33], 0.0, 0.75],
  tela: [[0.75, 0.72, 0.65], 0.0, 0.85], pelle: [[0.16, 0.07, 0.035], 0.0, 0.55], tappeto: [[0.32, 0.02, 0.02], 0.0, 0.95], pianeta: [[0.3, 0.07, 0.05], 0.3, 0.5], tv_schermo: [[0.1, 0.12, 0.12], 0.0, 0.2]
};
// quelli che fanno luce: colore della luce, forza
const LUCE = {
  neon_bianco: [[0.85, 0.92, 1.0], 3.2], neon_rosso: [[1.0, 0.08, 0.04], 3.0],
  occhio_ciano: [[0.15, 0.85, 1.0], 4.0], occhio_arancio: [[1.0, 0.45, 0.06], 4.0],
  lente_ambra: [[0.9, 0.55, 0.12], 1.2], iride: [[0.1, 0.4, 0.45], 0.9], schermo: [[0.1, 1.0, 0.2], 1.0], led: [[1.0, 0.08, 0.04], 4.0]
};
const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);

/* ---------------------------------------------------------
   IL RAGNO: otto zampe, ognuna anca (gira), femore, tibia, piede.
   Le zampe si muovono a gruppi di quattro (D0 S1 D2 S3 / S0 D1 S2 D3):
   i piedi restano fermi per terra finché il corpo non li lascia
   indietro, poi fanno il passo. Gli angoli li trova l'IK a due ossa.
   --------------------------------------------------------- */
const LF = 0.72, LT = 0.95, CAVIGLIA = 0.154;
/* un perno nuovo in `puntoW` (mondo) dentro il genitore di `o`, e `o` appeso al perno senza muoversi.
   Serve perché la compressione dei .glb (meshopt) sposta l'origine dei pezzi senza figli: si ruota il perno, non il pezzo */
function perno(o, puntoW) {
  const p = new THREE.Object3D(); p.name = o.name + '_perno';
  o.parent.add(p); p.position.copy(o.parent.worldToLocal(puntoW.clone())); p.updateMatrixWorld(true);
  p.attach(o); return p;
}
const centro = o => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
function zampe(root) {
  const gambe = [], v = new THREE.Vector3();
  root.updateMatrixWorld(true);
  ['D', 'S'].forEach((lato, li) => {
    for (let i = 0; i < 4; i++) {
      const anca = root.getObjectByName(`anca_${lato}${i}`); if (!anca) continue;
      const femore = root.getObjectByName(`femore_${lato}${i}`), tibia = root.getObjectByName(`tibia_${lato}${i}`), piede = root.getObjectByName(`piede_${lato}${i}`);
      tibia.localToWorld(v.set(LT, 0, 0));
      const pp = perno(piede, v);   // il perno della caviglia (senza rotazione propria: la dà l'IK)
      root.worldToLocal(v);
      const casa = new THREE.Vector3(v.x, CAVIGLIA, v.z);
      if (lato === 'S') { const d = gambe.find(q => q.anca.name === 'anca_D' + i); if (d) casa.set(-d.casa.x, CAVIGLIA, d.casa.z); }   // a sinistra: lo specchio della destra
      gambe.push({ anca, femore, tibia, piede: pp, casa, gruppo: (i + li) % 2, piedeW: new THREE.Vector3(), da: new THREE.Vector3(), a: new THREE.Vector3(), passo: -1 });
    }
  });
  return gambe;
}
const _t = new THREE.Vector3(), _h = new THREE.Vector3();
function ik(g, pW) {
  _t.copy(pW); g.anca.parent.worldToLocal(_t);
  const dx = _t.x - g.anca.position.x, dz = _t.z - g.anca.position.z, dy = _t.y - g.anca.position.y;
  g.anca.rotation.set(0, Math.atan2(-dz, dx), 0);   // tutta la rotazione: un'anca girata di più di 90° nel .glb arriva come (π, y, π)
  const d = Math.hypot(dx, dz), L = Math.min(LF + LT - 0.01, Math.max(0.35, Math.hypot(d, dy)));
  const th = Math.atan2(dy, d);
  const a = Math.acos(Math.min(1, Math.max(-1, (LF * LF + L * L - LT * LT) / (2 * LF * L))));
  const c = Math.acos(Math.min(1, Math.max(-1, (LF * LF + LT * LT - L * L) / (2 * LF * LT))));
  const al = th + a, be = -(Math.PI - c);
  g.femore.rotation.z = al; g.tibia.rotation.z = be; g.piede.rotation.z = -Math.PI / 2 - al - be;
}

/* l'occhio che segue: ruota (al massimo `max`) dalla posizione di riposo verso il punto */
function occhio(o, dirLocale) {
  return { o, riposo: o.quaternion.clone(), dir: dirLocale.clone(), q: new THREE.Quaternion() };
}
const _pq = new THREE.Quaternion(), _rq = new THREE.Quaternion(), _d0 = new THREE.Vector3(), _d1 = new THREE.Vector3(), _ow = new THREE.Vector3(), _dq = new THREE.Quaternion();
function guarda(e, puntoW, k, max) {
  e.o.parent.getWorldQuaternion(_pq);
  _rq.copy(_pq).multiply(e.riposo);
  _d0.copy(e.dir).applyQuaternion(_rq);
  e.o.getWorldPosition(_ow); _d1.copy(puntoW).sub(_ow).normalize();
  const ang = _d0.angleTo(_d1);
  if (ang > max) _d1.lerp(_d0, 1 - max / ang).normalize();
  _dq.setFromUnitVectors(_d0, _d1);
  const q = _dq.multiply(_rq);   // nel mondo
  q.premultiply(_pq.invert());   // nel genitore
  e.q.slerp(q, k);
  e.o.quaternion.copy(e.q);
}

/* l'insegna sopra la porta: EXIT, rossa, come quelle d'emergenza. Sotto, piccolo, dove porta */
const ROSSO = '#ff1e14';
function neon(nome, solo) {
  const c = canvas(1024, 400), f = c.getContext('2d');
  f.clearRect(0, 0, 1024, 400);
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
  if (solo) { scrivi(solo, 205, 230, 55, 30); }   // la porta dell'hotel: solo HOTEL
  else {
    scrivi('EXIT', 165, 220, 50, 28);
    if ('letterSpacing' in f) f.letterSpacing = '0px';
    f.fillStyle = 'rgba(255,30,20,.5)'; f.fillRect(120, 282, 784, 4);
    scrivi(nome.toUpperCase(), 326, 44, 18, 6);
  }
  if ('letterSpacing' in f) f.letterSpacing = '0px';
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.36), new THREE.MeshBasicMaterial({ map: toTex(c), transparent: true, toneMapped: false, depthWrite: false }));
  const cassa = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.38, 0.05), new THREE.MeshStandardMaterial({ color: 0x140a08, metalness: 0.6, roughness: 0.45 }));
  cassa.position.z = -0.027; m.add(cassa);
  return m;
}
/* il simbolo di ogni porta: un'icona al neon che dice cosa c'è dietro */
function simbolo(id) {
  const c = canvas(256, 256), f = c.getContext('2d'), col = ROSSO;   // tutti i neon delle porte sono rossi
  f.strokeStyle = col; f.fillStyle = col; f.lineWidth = 12; f.lineCap = 'round'; f.lineJoin = 'round'; f.shadowColor = col; f.shadowBlur = 18;
  f.beginPath(); f.arc(128, 128, 116, 0, Math.PI * 2); f.globalAlpha = 0.35; f.lineWidth = 6; f.stroke(); f.globalAlpha = 1; f.lineWidth = 12;
  const B = () => f.beginPath();
  if (id === 'chi') { B(); f.arc(128, 96, 36, 0, Math.PI * 2); f.stroke(); B(); f.arc(128, 214, 70, Math.PI * 1.15, Math.PI * 1.85); f.stroke(); f.font = '900 64px Georgia, serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('?', 190, 70); }
  else if (id === 'kaoss') { f.strokeRect(58, 112, 140, 84); B(); f.arc(100, 154, 22, 0, Math.PI * 2); f.stroke(); B(); f.moveTo(140, 140); f.lineTo(176, 140); f.moveTo(140, 168); f.lineTo(176, 168); f.moveTo(80, 112); f.lineTo(150, 62); f.stroke(); [26, 48].forEach(r => { B(); f.arc(150, 62, r, -0.9, 0.2); f.stroke(); }); }
  else if (id === 'visual') { f.strokeRect(48, 96, 112, 80); B(); f.moveTo(160, 120); f.lineTo(210, 96); f.lineTo(210, 176); f.lineTo(160, 152); f.closePath(); f.stroke(); B(); f.arc(80, 72, 22, 0, Math.PI * 2); f.stroke(); B(); f.arc(132, 72, 22, 0, Math.PI * 2); f.stroke(); }
  else if (id === 'cosmo') { B(); f.arc(110, 132, 62, Math.PI * 0.35, Math.PI * 1.65); f.arc(140, 120, 50, Math.PI * 1.5, Math.PI * 0.5, true); f.closePath(); f.fill(); const st = (x, y, r) => { B(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.42 : r; f.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } f.closePath(); f.fill(); }; st(184, 76, 26); st(196, 160, 16); st(150, 200, 12); }
  else if (id === 'codice') { f.font = '900 96px Consolas, Menlo, monospace'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('</>', 128, 132); }
  else if (id === 'illustrazioni') { f.save(); f.translate(128, 128); f.rotate(-Math.PI / 4); f.strokeRect(-26, -96, 52, 130); B(); f.moveTo(-26, 34); f.lineTo(0, 92); f.lineTo(26, 34); f.stroke(); B(); f.moveTo(-26, -62); f.lineTo(26, -62); f.stroke(); f.restore(); B(); f.moveTo(52, 214); f.bezierCurveTo(90, 190, 120, 232, 160, 206); f.stroke(); }
  return new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshBasicMaterial({ map: toTex(c), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
}
/* la macchia di luce rossa dietro un'insegna o uno schermo (finta: le luci vere sul telefono costano) */
/* il pavimento a scacchi: piastrelle bianche e nere da 50 cm, vecchie. Il bianco è ingiallito,
   il nero opaco; le fughe sporche, qualche piastrella crepata, scheggiata o che manca (sotto il
   cemento), aloni d'acqua e d'olio, il nero dei passi. Una tela per 16 × 16 piastrelle (8 m). */
function piastrelle(px) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const f = c.getContext('2d'), N = 16, L = px / N, R = rng(4242), fuga = Math.max(1, L * 0.035);
  f.fillStyle = '#2a2826'; f.fillRect(0, 0, px, px);   // la malta
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * L, y = j * L, bianca = (i + j) % 2 === 0, r = R();
    if (r < 0.025) {   // manca: il cemento sotto, coi bordi rotti
      f.fillStyle = '#3b3935'; f.fillRect(x + fuga, y + fuga, L - 2 * fuga, L - 2 * fuga);
      for (let k = 0; k < 40; k++) { f.fillStyle = `rgba(${R() < 0.5 ? '20,19,18' : '90,86,80'},${0.2 + R() * 0.3})`; f.fillRect(x + R() * L, y + R() * L, 1 + R() * L * 0.06, 1 + R() * L * 0.06); }
      continue;
    }
    const v = bianca ? 196 + R() * 22 : 16 + R() * 10;
    f.fillStyle = bianca ? `rgb(${v},${v * 0.975},${v * 0.92})` : `rgb(${v},${v},${v * 1.04})`;
    f.fillRect(x + fuga, y + fuga, L - 2 * fuga, L - 2 * fuga);
    // la patina: più sporca verso i bordi
    const g = f.createRadialGradient(x + L / 2, y + L / 2, L * 0.15, x + L / 2, y + L / 2, L * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, bianca ? 'rgba(60,50,35,.28)' : 'rgba(80,80,80,.1)');
    f.fillStyle = g; f.fillRect(x + fuga, y + fuga, L - 2 * fuga, L - 2 * fuga);
    if (R() < 0.12) {   // la crepa
      f.strokeStyle = bianca ? 'rgba(40,36,30,.75)' : 'rgba(110,110,110,.45)'; f.lineWidth = Math.max(1, L * 0.008);
      f.beginPath(); let cx = x + R() * L, cy = y + (R() < 0.5 ? fuga : L - fuga); f.moveTo(cx, cy);
      for (let k = 0; k < 6; k++) { cx += (R() - 0.5) * L * 0.35; cy += (cy < y + L / 2 ? 1 : -1) * L * 0.16; f.lineTo(cx, cy); }
      f.stroke();
    }
    if (R() < 0.08) {   // l'angolo scheggiato
      const ax = x + (R() < 0.5 ? fuga : L - fuga), ay = y + (R() < 0.5 ? fuga : L - fuga), s = L * (0.08 + R() * 0.12);
      f.fillStyle = '#2f2d2a'; f.beginPath(); f.moveTo(ax, ay); f.lineTo(ax + (ax < x + L / 2 ? s : -s), ay); f.lineTo(ax, ay + (ay < y + L / 2 ? s : -s)); f.fill();
    }
  }
  // gli aloni: acqua, olio, ruggine, e il grigio dei passi
  for (let k = 0; k < 26; k++) {
    const x = R() * px, y = R() * px, r = L * (0.4 + R() * 2.2), tipo = R();
    const col = tipo < 0.45 ? '30,26,20' : tipo < 0.7 ? '10,10,12' : tipo < 0.85 ? '90,45,20' : '120,115,105';
    const g = f.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},${0.12 + R() * 0.2})`); g.addColorStop(0.7, `rgba(${col},${0.05 + R() * 0.08})`); g.addColorStop(1, `rgba(${col},0)`);
    f.fillStyle = g; f.fillRect(x - r, y - r, 2 * r, 2 * r);
    // il bordo dell'alone d'acqua, secco
    if (tipo < 0.45 && R() < 0.6) { f.strokeStyle = `rgba(${col},.18)`; f.lineWidth = Math.max(1, L * 0.01); f.beginPath(); f.arc(x, y, r * 0.72, 0, Math.PI * 2); f.stroke(); }
  }
  for (let k = 0; k < px * 3; k++) {   // la polvere
    f.fillStyle = R() < 0.6 ? `rgba(0,0,0,${R() * 0.18})` : `rgba(255,250,240,${R() * 0.08})`;
    f.fillRect(R() * px, R() * px, 1 + R() * 1.5, 1 + R() * 1.5);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.25, 0.25);   // gli UV del pavimento vanno a 2 m: la tela (8 m) ogni 4 unità
  return t;
}

function alone(forte = 0.55) {
  const c = canvas(128, 128), f = c.getContext('2d'), gr = f.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, `rgba(255,40,20,${forte})`); gr.addColorStop(0.55, `rgba(200,20,10,${forte * 0.3})`); gr.addColorStop(1, 'rgba(200,20,10,0)'); f.fillStyle = gr; f.fillRect(0, 0, 128, 128);
  return new THREE.MeshBasicMaterial({ map: toTex(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
}
/* la neve dei televisori senza segnale: una sola tela per tutti, ogni tanto la scritta */
function neveTv() {
  const c = canvas(128, 96), f = c.getContext('2d'), t = toTex(c);
  const SCRITTE = ['ANCHE I CONIGLI', 'HANNO LE ALI', 'NON DIVENTARE', 'TRASPARENTE', 'LIMINAL', 'ED, TORNA A CASA'];
  return {
    t, disegna(tt) {
      if (c.__finto) return;
      const id = f.createImageData(128, 96), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 170; d[i] = v * 0.86; d[i + 1] = v * 0.95; d[i + 2] = v; d[i + 3] = 255; }
      f.putImageData(id, 0, 0);
      if (Math.sin(tt * 0.7) > 0.2) { const k = Math.floor(tt / 2.2) % SCRITTE.length; f.fillStyle = 'rgba(0,0,0,.7)'; f.fillRect(0, 36, 128, 26); f.fillStyle = '#ff3a2a'; f.font = 'bold 13px Arial, sans-serif'; f.textAlign = 'center'; f.fillText(SCRITTE[k], 64, 54); }
      t.needsUpdate = true;
    }
  };
}
/* l'altro segnale: la scritta rossa che scorre, come sui tabelloni */
function scorreTv() {
  const c = canvas(256, 96), f = c.getContext('2d'), t = toTex(c), TESTO = '  ANCHE I CONIGLI HANNO LE ALI  ·  LIMINAL  ·  NON DIVENTARE TRASPARENTE  ·';
  return {
    t, disegna(tt) {
      if (c.__finto) return;
      f.fillStyle = '#060304'; f.fillRect(0, 0, 256, 96);
      f.font = '900 44px Arial Black, Arial, sans-serif'; f.textBaseline = 'middle';
      const w = f.measureText(TESTO).width, x = -((tt * 70) % w);
      f.shadowColor = '#ff2a1a'; f.shadowBlur = 10; f.fillStyle = '#ff3020'; f.fillText(TESTO, x, 50); f.fillText(TESTO, x + w, 50); f.shadowBlur = 0;
      f.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 96; y += 3) f.fillRect(0, y, 256, 1);
      t.needsUpdate = true;
    }
  };
}

/* il riflesso dell'hangar sul metallo: una scatola buia con le strisce di luce fredda e il rosso degli schermi */
function riflessi(renderer) {
  const s = new THREE.Scene(), b = (w, h, d, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide })); m.position.set(x, y, z); s.add(m); return m; };
  const p = (w, h, x, y, z, ry, rx, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); };
  b(20, 13, 38, 0, 4.9, -3, lin(0.018, 0.022, 0.022));
  [-5.2, 0, 5.2].forEach(x => p(0.4, 30, x, 9.8, -3, 0, Math.PI / 2, lin(4, 4.4, 5)));
  p(6, 3.2, 0, 4.4, -18.9, 0, 0, lin(2.4, 0.25, 0.12));
  p(7, 5, 0, 1, 18.9, 0, 0, lin(0.6, 0.66, 0.7));
  [-9.9, 9.9].forEach(x => p(30, 0.3, x, 2.6, -3, Math.PI / 2, 0, lin(0.9, 0.08, 0.05)));
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, 0.035, 0.1, 60);
  pm.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt.texture;
}

export async function buildHangar(scene, ctx) {
  const { quality, view } = ctx;
  const hi = quality.high;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [], colliders = [];
  const at = (x, y, z) => [x, Y + y, z];
  const say = t => ctx.say && ctx.say(t);
  const coperture = [];   // le cose che nascondono uno schermo (per i video)

  /* ================= I MODELLI DI BLENDER ================= */
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const imm = (nome, colore, ripeti = true) => {
    const variante = !hi && !nome.startsWith('tex/carbonio') ? 'mobile/' : '';
    const t = tl.load(CARTELLA + variante + nome + '.webp' + VER);
    t.flipY = false; if (colore) t.colorSpace = THREE.SRGBColorSpace;
    if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = hi ? 8 : 2; return t;
  };
  const TEX = {};
  ['metallo', 'carbonio', 'lamiera', 'cemento'].forEach(n => { TEX[n] = { col: imm('tex/' + n + '_col', true), orm: imm('tex/' + n + '_orm', false), nor: hi ? imm('tex/' + n + '_nor', false) : null }; });
  const ao = n => { const t = imm(n + '_ao', false, false); t.channel = 1; return t; };
  const tuttiMat = [];
  let envMappa = null;   // i riflessi: arrivano al primo fotogramma; chi nasce dopo li prende subito
  const registra = m => { tuttiMat.push(m); if (envMappa) { m.envMap = envMappa; m.envMapIntensity = 0.9; m.needsUpdate = true; } };
  const materiale = (nome, aoMap) => {
    const k = nome.replace(/\.\d+$/, '');
    let m;
    if (LUCE[k]) {
      const [c, forza] = LUCE[k];
      m = new THREE.MeshStandardMaterial({ color: MAT[k] ? lin(...MAT[k][0]) : lin(c[0] * 0.2, c[1] * 0.2, c[2] * 0.2), emissive: lin(...c), emissiveIntensity: forza, roughness: 0.3 });
      if (k === 'iride') m.color = lin(0.12, 0.32, 0.38);
    } else if (k === 'vetro') {
      m = new THREE.MeshStandardMaterial({ color: lin(0.5, 0.6, 0.6), roughness: 0.05, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false });
    } else {
      const [c, met, ru, tx] = MAT[k] || [[0.15, 0.15, 0.15], 0.7, 0.5];
      m = new THREE.MeshStandardMaterial({ color: lin(...c), metalness: met, roughness: tx ? ru / 0.55 : ru });
      if (tx) { const T = TEX[tx]; m.map = T.col; m.roughnessMap = T.orm; m.normalMap = T.nor; m.normalScale.set(0.8, 0.8); }
      if (aoMap) { m.aoMap = aoMap; m.aoMapIntensity = 1; }
      if (k === 'pavimento') {   // le piastrelle a scacchi, lucide quel tanto che basta a specchiare i neon
        m.map = piastrelle(hi ? 2048 : 1024); m.map.anisotropy = hi ? 8 : 2;
        m.color.setRGB(0.4, 0.4, 0.4); m.roughness = 0.42; m.normalScale.set(0.35, 0.35);
      }
    }
    m.name = k; registra(m); return m;
  };
  // ogni modello coi suoi materiali (la sua AO cotta in Blender)
  const prepara = (root, aoMap, ombre) => {
    const cache = {};
    root.traverse(o => {
      if (!o.isMesh) return;
      const n = (o.material && o.material.name) || 'struttura';
      const usaAo = aoMap && o.geometry.attributes.uv1;
      const chiave = n + (usaAo ? '+ao' : '');
      o.material = cache[chiave] || (cache[chiave] = materiale(n, usaAo ? aoMap : null));
      o.castShadow = !!ombre && hi; o.receiveShadow = true;
    });
    return root;
  };
  // sul telefono ragno, lumaca e statua arrivano semplificati (*_lo.glb, circa un terzo dei triangoli: blender/comprimi.sh)
  const LEGGERI = ['ragno', 'lumaca', 'statua'];
  const carica = n => loader.loadAsync(CARTELLA + (!hi && LEGGERI.includes(n) ? n + '_lo' : n) + '.glb' + VER).then(r => r.scene).catch(e => { console.warn('hangar: non arriva', n, e); return null; });
  const [hangar, statua, porteS] = await Promise.all(['hangar', 'statua', 'porte'].map(carica));

  /* ================= L'ARCHITETTURA ================= */
  if (hangar) {
    prepara(hangar, ao('hangar_2k'), false);
    g.add(hangar);
  } else {   // se il modello non arriva: almeno il pavimento e i muri, così si cammina
    const pav = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZF - ZB), new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.8 }));
    pav.rotation.x = -Math.PI / 2; pav.position.z = (ZF + ZB) / 2; g.add(pav);
    const muri = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 9, ZF - ZB), new THREE.MeshStandardMaterial({ color: 0x1a1e1e, side: THREE.BackSide })); muri.position.set(0, 4.5, (ZF + ZB) / 2); g.add(muri);
  }
  g.updateMatrixWorld(true);
  const posLocale = o => { const v = new THREE.Vector3(); o.getWorldPosition(v); return g.worldToLocal(v); };

  /* ================= LA SCULTURA: il sole con l'occhio, sui cavi ================= */
  if (statua) { prepara(statua, ao('statua'), true); statua.position.set(0, 0, ZS); g.add(statua); }
  // il corpo semplice della scultura: ferma il passo, i video dietro e il dito
  const ombraStatua = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.6, 8.6, 12), new THREE.MeshBasicMaterial({ visible: false }));
  ombraStatua.position.set(0, 4.3, ZS); g.add(ombraStatua); coperture.push(ombraStatua);
  const nodoStatua = { id: 'statua', label: 'la scultura', view: view(at(0, 1.6, ZS + 5.2), at(0, 4.5, ZS)) }; nodes.push(nodoStatua);
  const FRASI_STATUA = ['il sole che guarda: non si muove, non dorme.', 'i cavi salgono dal basamento e si aprono in un occhio.', 'anche i conigli hanno le ali.'];
  let fs = 0;
  interact.push({ mesh: ombraStatua, label: 'la scultura · il sole che guarda', view: nodoStatua.view, action: () => say(FRASI_STATUA[fs++ % FRASI_STATUA.length]) });

  /* ================= LE LUCI: fredde, dall'alto; il rosso solo dagli schermi e dalle insegne ================= */
  const emi = new THREE.HemisphereLight(0x9fb2b8, 0x1a1d1b, 0.75); g.add(emi);
  const lampade = [];
  const lampada = (x, y, z, forza, col = 0xdcecff, dist = 0) => { const l = new THREE.PointLight(col, forza, dist, 2); l.position.set(x, y, z); g.add(l); lampade.push({ l, int: forza, fase: Math.random() * 10 }); return l; };
  lampada(0, 9.5, -4, 150); lampada(0, 9.5, -27, 150);
  lampada(0, 4.2, ZB + 3, 26, 0xff3a24, 16).userData.rossa = true;
  lampada(0, 3.6, ZF + 2.2, 34, 0xe6f2ff, 14);
  lampada(0, 2.8, ZF - 3.5, 16, 0xcfe0ff, 10);
  // la scultura: un faro dall'alto, l'unica luce con le ombre
  const faro = new THREE.SpotLight(0xeaf3ff, 650, 0, 0.42, 0.65, 2);
  faro.position.set(0, 11.6, ZS + 2.5); faro.target.position.set(0, 3.2, ZS); g.add(faro); g.add(faro.target);
  faro.userData.prio = 1;
  if (hi) { faro.castShadow = true; faro.shadow.mapSize.set(1024, 1024); faro.shadow.bias = -0.0004; faro.shadow.normalBias = 0.03; faro.shadow.camera.near = 3; faro.shadow.camera.far = 20; }
  lampade.push({ l: faro, int: 650, fase: 3 });

  /* ================= LE PORTE: stagne, con le ante che scorrono, l'EXIT e il simbolo ================= */
  const nodoPorta = {}, porte = [], neons = [];
  const buio = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const alonePorta = alone(0.5);
  const tocco = new THREE.MeshBasicMaterial({ visible: false });
  const barraRossa = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });   // la barra di luce sopra l'anta: rossa come tutti i neon delle porte
  const tvSchermi = [], Y_AX = new THREE.Vector3(0, 1, 0);
  let pianeta = null;
  PORTE.forEach(p => {
    const nodo = hangar && hangar.getObjectByName('porta_' + p.id);
    const pos = nodo ? posLocale(nodo) : new THREE.Vector3(p.id === 'codice' ? 0 : 9.75, 0, -7);
    const fondo = p.id === 'codice', sx = Math.sign(pos.x) || 1;
    const dentro = fondo ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(-sx, 0, 0);   // verso l'hangar
    const ry = Math.atan2(dentro.x, dentro.z);
    const W = fondo ? 2.6 : 2.4, H = fondo ? 3.0 : 3.3;
    const quadro = new THREE.Group(); quadro.position.copy(pos); quadro.rotation.y = ry; g.add(quadro);
    // dietro le ante: il buio
    const b = new THREE.Mesh(new THREE.PlaneGeometry(W, H), buio); b.position.set(0, H / 2, -0.22); quadro.add(b);
    const hotel = p.id === 'codice';
    const ne = neon(p.num + ' · ' + p.nome, hotel ? 'HOTEL' : null); ne.scale.setScalar(hotel ? 1.5 : 1.3);
    const sim = simbolo(p.id); sim.scale.setScalar(1.45); sim.visible = !hotel;   // sopra l'hotel: niente simbolo
    const al = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), alonePorta.clone());
    if (fondo) { ne.position.set(0, 4.02, 0.3); sim.position.set(1.4, 4.02, 0.3); al.position.set(0, 4.0, 0.27); al.scale.set(1.3, 1, 1); }
    else { ne.position.set(0, 4.3, 0.22); sim.position.set(0, 5.3, 0.34); al.position.set(0, 4.3, 0.19); }
    quadro.add(ne, sim, al);
    const barra = new THREE.Mesh(new THREE.BoxGeometry(W * 0.5 + 0.03, 0.1, 0.08), barraRossa); barra.position.set(0, H + 0.45, 0.27); quadro.add(barra);
    const ante = nodo ? ['S', 'D'].map(l => hangar.getObjectByName(`anta_${p.id}_${l}`)).filter(Boolean) : [];
    const larghe = ante.map(() => W / 2), x0 = ante.map(a => a.position.x);
    const vista = view(at(...pos.clone().addScaledVector(dentro, 2.3).setY(1.6).toArray()), at(pos.x, 1.45, pos.z));
    const n = { id: p.id, label: p.nome, view: vista }; nodes.push(n); nodoPorta[p.id] = n;
    const d = { id: p.id, ante, larghe, x0, aperta: 0, verso: 0, chiudi: 0 };
    const action = () => {
      if (d.verso > 0) return;
      d.verso = 1; d.chiudi = 6; ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta');
      setTimeout(() => { ctx.entra && ctx.entra(p.id); }, 650);
    };
    const hit = new THREE.Mesh(new THREE.BoxGeometry(W + 0.9, H + 0.7, 0.5), tocco); hit.position.set(0, (H + 0.7) / 2, 0.1); quadro.add(hit);
    const label = p.num + ' · ' + p.nome + ' · entra';
    interact.push({ mesh: hit, label, view: vista, action }, { mesh: ne, label, view: vista, action });
    if (sim.visible) interact.push({ mesh: sim, label, view: vista, action });
    neons.push({ m: ne.material, al, fase: Math.random() * 10, guasto: p.id === 'chi' }, { m: sim.material, fase: Math.random() * 10, guasto: p.id === 'cosmo' });   // (il simbolo nascosto dell'hotel sfarfalla da solo, non si vede)
    porte.push(d);
    /* la porta vestita: gli oggetti di Blender attorno (blender/porte.py) e le ante dipinte (porte.js) */
    const tema = porteS && porteS.getObjectByName('tema_' + p.id);
    if (tema) {
      prepara(tema, null, false); quadro.add(tema); tema.position.set(0, 0, 0); tema.rotation.set(0, 0, 0); tema.scale.set(1, 1, 1);
      tema.traverse(o => { if (!o.isMesh) return; if (o.material.name === 'tv_schermo') tvSchermi.push(o); interact.push({ mesh: o, label, view: vista, action }); });
      quadro.updateMatrixWorld(true);
      const pl = tema.getObjectByName('pianeta_cosmo');
      if (pl) pianeta = perno(pl, quadro.localToWorld(new THREE.Vector3(2.0, 3.25, 0.95)));
    }
    if (ante.length === 2) {
      const tela = decoroAnte(p.id, W, H);
      d.deco = [0, 1].map(i => {
        const t = toTex(tela); t.repeat.set(0.5, 1); t.offset.set(i * 0.5, 0);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(W / 2 - 0.02, H - 0.08), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.55, metalness: 0.15, depthWrite: false }));
        m.position.set((i ? 1 : -1) * W / 4, (H - 0.05) / 2, 0.108); m.userData.x0 = m.position.x; quadro.add(m);
        interact.push({ mesh: m, label, view: vista, action }); return m;
      });
    }
    const piano = (w, h, tex, x, y, z, rx = 0, ry2 = 0, rz = 0, base = false) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), base ? new THREE.MeshBasicMaterial({ map: toTex(tex), transparent: true, toneMapped: false, depthWrite: false })
        : new THREE.MeshStandardMaterial({ map: toTex(tex), transparent: true, roughness: 0.85, depthWrite: false }));
      m.position.set(x, y, z); m.rotation.set(rx, ry2, rz); quadro.add(m); return m;
    };
    if (p.id === 'chi') piano(1.5, 0.75, zerbino(), 0, 0.03, 0.85, -Math.PI / 2);
    if (p.id === 'kaoss') {   // la scatola ON AIR sopra la cassa: si accende come le insegne
      const oa = piano(0.8, 0.28, onAir(), -2.15, 2.95, 0.125, 0, 0, 0, true);
      const al2 = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), alonePorta.clone()); al2.position.set(-2.15, 2.95, 0.1); quadro.add(al2);
      neons.push({ m: oa.material, al: al2, fase: Math.random() * 10, guasto: false });
    }
    if (p.id === 'illustrazioni') {   // la tela sul cavalletto e i fogli appesi al muro
      const cav = new THREE.Group(); cav.position.set(2.1, 0, 0.75); cav.rotation.y = 0.45; quadro.add(cav);
      const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: toTex(dipinto()), roughness: 0.8 }));
      tl.position.set(0, 1.3, 0.087); tl.rotation.x = -0.08; cav.add(tl);
      [[-2.45, 3.25, 0.12], [-3.0, 2.35, -0.08], [2.45, 3.3, -0.1], [3.0, 2.4, 0.06]].forEach(([x, y, rz], k) => piano(0.42, 0.56, foglio(k), x, y, 0.2, 0, 0, rz));
    }
    // dove non si passa: gli oggetti ai lati della porta (e il microfono della radio)
    const ostacolo = (lx, lz, lw, ld) => { const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(Y_AX, ry).add(pos); const lato = Math.abs(Math.sin(ry)) > 0.5; colliders.push({ x: v.x, z: v.z, w: lato ? ld : lw, d: lato ? lw : ld }); };
    if (tema) { ostacolo(-2.3, 0.7, 1.3, 1.4); if (p.id !== 'chi') ostacolo(2.3, 0.7, 1.3, 1.4); }   // a destra di Chi sono non c'è più niente
    if (tema && p.id === 'kaoss') ostacolo(-1.35, 1.25, 0.5, 0.5);
    if (tema && p.id === 'illustrazioni') ostacolo(-1.35, 0.85, 0.7, 0.8);
  });

  /* ================= IL MURO DEGLI SCHERMI ================= */
  const neve = neveTv(), scorre = scorreTv();
  const neveM = new THREE.MeshBasicMaterial({ map: neve.t, toneMapped: false });
  const scorreM = new THREE.MeshBasicMaterial({ map: scorre.t, toneMapped: false });
  tvSchermi.forEach(o => { o.material = neveM; });   // i televisori accanto alla porta di Visual & AI: la neve
  // tutti gli schermi passano lo stesso video, insieme; il suono è uno solo, quello dello schermo grande al centro (leggero: sale avvicinandosi al muro)
  const video = schermiVideo(ctx, { coperture, audio: true, volume: 0.3, giro: VIDEO_MURO, voce: 0 });
  let attivo = false;
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (attivo && video.acceso) video.pausa(si); });
  const aloniTv = [], aloneTv = alone(0.42);
  const schermi = [];
  if (hangar) hangar.traverse(o => { if (/^schermo_\d+$/.test(o.name)) schermi.push(o); });
  schermi.sort((a, b) => +a.name.split('_')[1] - +b.name.split('_')[1]);
  schermi.forEach((o, i) => {
    const u = o.userData || {}, w = u.w || 1, h = u.h || 0.6, conVideo = !!window.videoEsterni;
    const pos = g.worldToLocal(centro(o)); o.visible = false;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), conVideo ? neveM : (i % 3 === 1 ? scorreM : neveM));
    sc.position.copy(pos).setZ(pos.z + 0.012); g.add(sc);
    const al = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.55, h * 1.8), aloneTv.clone()); al.position.copy(sc.position).setZ(ZB + 0.33); g.add(al); aloniTv.push(al.material);
    if (conVideo) video.aggiungi(sc, w, h, VIDEO_MURO[0], neveM, 'il muro dei tubi', w >= 2.5 ? (hi ? 480 : 360) : (hi ? 260 : 200));   // i piccoli: un riquadro piccolo, YouTube manda il video leggero
    interact.push({ mesh: sc, label: 'lo schermo · il muro dei tubi', view: null, action: () => say('tutti gli schermi passano lo stesso video del sito. il suono viene da quello grande, al centro.') });
  });

  /* ================= LA STAZIONE: l'insegna sopra il portale ================= */
  {
    const targa = hangar && hangar.getObjectByName('targa_metro');
    const tp = targa ? g.worldToLocal(centro(targa)) : new THREE.Vector3(0, 7, ZF - 0.42);
    const c = canvas(hi ? 1640 : 1024, hi ? 320 : 200), f = c.getContext('2d'), W = c.width, H = c.height;
    f.fillStyle = '#0b0f12'; f.fillRect(0, 0, W, H);
    const gr = f.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.2)'); f.fillStyle = gr; f.fillRect(0, 0, W, H);
    f.fillStyle = '#c4211c'; f.fillRect(0, H * 0.86, W, H * 0.06);
    // il tondo rosso con la M
    const R = H * 0.3, cx = H * 0.55, cy = H * 0.45;
    f.fillStyle = '#d82018'; f.beginPath(); f.arc(cx, cy, R, 0, 7); f.fill();
    f.fillStyle = '#fff'; f.font = `900 ${R * 1.3}px Arial Black, Arial, sans-serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('M', cx, cy + R * 0.06);
    // le scritte si misurano e si stringono finché ci stanno: senza Arial Black (sul telefono) il carattere che la sostituisce è più largo
    const adatta = (testo, peso, px, fam, largo) => { f.font = `${peso} ${px}px ${fam}`; const w = f.measureText(testo).width; if (w > largo) { px *= largo / w; f.font = `${peso} ${px}px ${fam}`; } return px; };
    const destra = W - H * 0.25, colonna = W * 0.36;   // le due righe piccole stanno nell'ultimo terzo
    f.textAlign = 'right'; f.fillStyle = '#9fb0b4';
    adatta('METROPOLITANA · TUTTE LE STANZE', '', H * 0.13, 'Arial, sans-serif', colonna);
    const w1 = f.measureText('METROPOLITANA · TUTTE LE STANZE').width; f.fillText('METROPOLITANA · TUTTE LE STANZE', destra, H * 0.36);
    f.fillStyle = '#eef3f4'; adatta('↓  binari  ·  scendi le scale', 'bold', H * 0.15, 'Arial, sans-serif', colonna);
    const w2 = f.measureText('↓  binari  ·  scendi le scale').width; f.fillText('↓  binari  ·  scendi le scale', destra, H * 0.62);
    const x0 = H * 1.05, spazio = destra - Math.max(w1, w2) - H * 0.3 - x0;   // LIMINAL: dal tondo fino a un po' prima delle righe piccole
    f.textAlign = 'left'; f.fillStyle = '#eef3f4';
    const sp = 'letterSpacing' in f;
    if (sp) f.letterSpacing = (H * 0.04) + 'px';
    const px = adatta('LIMINAL', '900', H * 0.42, 'Arial Black, Arial, sans-serif', spazio);
    if (sp) f.letterSpacing = (px * 0.095) + 'px';
    f.fillText('LIMINAL', x0, H * 0.47);
    if (sp) f.letterSpacing = '0px';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 8.0 * H / W), new THREE.MeshBasicMaterial({ map: toTex(c), toneMapped: false, color: 0xcfd6d8 }));
    m.position.set(tp.x, tp.y, ZF - 0.62); m.rotation.y = Math.PI; g.add(m);   // davanti al traliccio
    interact.push({ mesh: m, label: 'la metro · scendi le scale', view: null, action: () => say('dietro i tornelli le scale scendono alla metro: il treno porta in tutte le stanze.') });
  }

  /* ================= LE SCRITTE: «anche i conigli hanno le ali», e il libro ================= */
  const pxm = hi ? 200 : 120;
  const scritta = (w, h, x, y, z, ry, draw) => { const p = panel(w, h, pxm, draw); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
  const SXW = X0 + 0.2, DXW = X1 - 0.2, RS = Math.PI / 2, RD = -Math.PI / 2;   // il davanti delle targhe dei muri
  const grande = (w, h, x, y, z, ry, seed, col = '#c4180e', testo = 'anche i conigli hanno le ali') => scritta(w, h, x, y, z, ry, (c, cw, ch) => spray(c, testo, cw / 2, ch * 0.62, Math.min(ch * 0.5, cw * 0.92 / (testo.length * 0.56)), col, seed, { align: 'center' }));
  grande(4.0, 1.0, SXW, 2.5, -30.3, RS, 1);
  grande(6.4, 1.2, 0, 9.05, ZF - 0.08, Math.PI, 2, '#a8120a');   // sopra il telaio dell'insegna, non dietro
  scritta(3.8, 1.25, DXW, 2.5, 0.3, RD, (c, cw, ch, ppm) => scrawl(c, ['QUESTO È IL MUSEO', 'DI EMANUELE BACCIGALUPI.', 'ogni porta è una stanza,', 'ogni stanza è un lavoro.', 'la II è la radio. dietro di te, la metro.'], cw * 0.04, ch * 0.2, 0.11 * ppm, 0.11 * ppm * 1.35, 11, '#d6d2c4', '#e0281c', ['stanza', 'radio', 'metro']));
  [[SXW, 0.3, RS, 0], [DXW, -30.3, RD, 2], [-6.0, ZF - 0.12, Math.PI, 1], [6.0, ZF - 0.12, Math.PI, 5]].forEach(([x, z, ry, k], i) => {
    const fr = FRASI[k], lung = Math.max(...fr.map(s => s.length)), w = Math.min(3.6, 0.4 + lung * 0.085), h = 0.35 + fr.length * 0.3;
    scritta(w, h, x, i < 2 ? 2.5 : 2.3, z, ry, (c, cw, ch, ppm) => scrawl(c, fr, cw * 0.04, ch * 0.26, 0.15 * ppm, 0.15 * ppm * 1.35, 20 + i, '#d6d2c4', '#e0281c', ['conigli', 'coniglio', 'ED', 'perdono', 'trasparente', 'rumore']));
  });
  {   // per terra, davanti alla scultura, a vernice rossa
    const p = panel(6.2, 1.1, pxm, (c, cw, ch) => spray(c, 'ANCHE I CONIGLI HANNO LE ALI', cw / 2, ch * 0.68, Math.min(ch * 0.5, cw * 0.92 / (28 * 0.6)), '#b0100a', 9, { align: 'center', drips: 0 }));
    p.rotation.x = -Math.PI / 2; p.position.set(0, 0.035, ZS + 5.0); g.add(p);
  }

  let puntoQui = null;
  /* LA MAPPA DELLA METROPOLITANA: sul muro di destra, nella campata senza porta. Si tocca una fermata e si scende in stazione */
  {
    const MW = 3.2, MH = 2.0, mz = -23;
    const FERMATE = [
      ['sala', 'Radio KaOsS', 150, 330], ['live', 'la stanza del live', 150, 470], ['corridoio', 'l\'hangar · l\'atrio', 400, 330],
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
    const mappa = new THREE.Group(); mappa.position.set(X1 - 0.2, 2.35, mz); mappa.rotation.y = -Math.PI / 2; g.add(mappa);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(MW + 0.16, MH + 0.16, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2e2e, metalness: 0.8, roughness: 0.35 })); cornice.position.z = -0.03; mappa.add(cornice);
    const mt = toTex(c);
    const carta = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({ map: mt, emissiveMap: mt, emissive: 0xffffff, emissiveIntensity: 0.45, roughness: 0.7 })); carta.position.z = 0.01; mappa.add(carta);
    const qui = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false })); const [, , qx, qy] = pos('corridoio'); qui.position.set((qx / 1024 - 0.5) * MW, (0.5 - qy / 640) * MH, 0.03); mappa.add(qui); mappa.userData.qui = qui;
    const vai = id => { if (id === 'corridoio') { say('sei qui.'); return; } if (id === 'live') { ctx.alLive && ctx.alLive(); return; } if (id === 'sala') { ctx.entra && ctx.entra('kaoss'); return; } ctx.entra && ctx.entra(id); };
    const nodoM = { id: 'mappa', label: 'la mappa', view: view(at(X1 - 2.2, 1.6, mz), at(X1, 2.2, mz)) }; nodes.push(nodoM);
    FERMATE.forEach(([id, nome, x, y]) => {
      const hs = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hs.position.set((x / 1024 - 0.5) * MW, (0.5 - y / 640) * MH, 0.04); mappa.add(hs);
      interact.push({ mesh: hs, label: 'metro · ' + nome + (id !== 'corridoio' ? ' · scendi in stazione' : ''), view: null, action: () => (ctx.metro && id !== 'corridoio' ? ctx.metro(id) : vai(id)) });
    });
    interact.push({ mesh: carta, label: 'la mappa della metropolitana · scendi in stazione', view: nodoM.view, action: () => { if (ctx.metro) ctx.metro(null); } });
    puntoQui = qui;
  }

  /* ================= LE MACCHINE CHE GIRANO: il ragno e la lumaca ================= */
  const vivi = [];
  // dove possono andare: il pavimento davanti, lontano dalla scultura, dalle porte, dai tornelli
  const AX0 = -5.3, AX1 = 5.3, AZ0 = -31, AZ1 = -2.5;   // ai lati ci sono i cumuli
  const metaNuova = (r, lontanoDa) => {
    for (let k = 0; k < 30; k++) {
      const x = AX0 + r() * (AX1 - AX0), z = AZ0 + r() * (AZ1 - AZ0);
      if (Math.hypot(x, z - ZS) < 4.6) continue;
      if (lontanoDa && Math.hypot(x - lontanoDa.x, z - lontanoDa.z) < 6) continue;
      return new THREE.Vector2(x, z);
    }
    return new THREE.Vector2(0, -6);
  };
  const toccaVivo = (root, label, frasi) => { let k = 0; root.traverse(o => { if (o.isMesh) interact.push({ mesh: o, label, view: null, action: () => say(frasi[k++ % frasi.length]) }); }); };
  async function popola(nome) {
    const modello = await carica(nome);
    if (!modello) return;
    const prima = interact.length;
    const ragnoS = nome === 'ragno' ? modello : null, lumacaS = nome === 'lumaca' ? modello : null;
  if (ragnoS) {
    prepara(ragnoS, ao('ragno'), true);
    ragnoS.position.set(0, 0, 0); ragnoS.rotation.set(0, 0, 0); ragnoS.updateMatrixWorld(true);
    const gambe = zampe(ragnoS), corpo = ragnoS.getObjectByName('ragno');   // il nodo radice: col corpo salgono e scendono anche le anche (l'IK tiene i piedi per terra)
    const r = rng(808), meta = metaNuova(r);
    ragnoS.position.set(-4.5, 0, -8); ragnoS.rotation.y = 0.6; g.add(ragnoS); ragnoS.updateMatrixWorld(true);
    gambe.forEach(z => { z.piedeW.copy(z.casa); ragnoS.localToWorld(z.piedeW); });
    const y0 = corpo ? corpo.position.y : 0;
    vivi.push({ tipo: 'ragno', root: ragnoS, gambe, corpo, y0, r, meta, v: 0, vMax: 0.95, giro: 1.8, pausa: 1.5, raggio: 1.6, fase: 0, vel: new THREE.Vector3(), prima: new THREE.Vector3().copy(ragnoS.position), allerta: 0 });
    toccaVivo(ragnoS, 'il ragno · una macchina', ['il ragno: otto zampe di carbonio e rame. non morde. forse.', 'gira per l\'hangar da solo. nessuno sa chi l\'ha acceso.', 'se ti avvicini troppo si ferma e ti guarda.']);
  }
  if (lumacaS) {
    prepara(lumacaS, ao('lumaca'), true);
    const testa = lumacaS.getObjectByName('lumaca_testa'), corpo = lumacaS.getObjectByName('lumaca_corpo');
    const steli = ['S', 'D'].map(l => lumacaS.getObjectByName('stelo_' + l)).filter(Boolean);
    lumacaS.position.set(0, 0, 0); lumacaS.rotation.set(0, 0, 0); lumacaS.updateMatrixWorld(true);
    // il corpo pulsa intorno al suo centro, appoggiato per terra
    let corpoP = null;
    if (corpo) { const c = centro(corpo); c.y = 0; corpoP = perno(corpo, c); }
    // gli occhi: a riposo guardano avanti (+z) e un po' in basso
    const occhi = ['S', 'D'].map(l => lumacaS.getObjectByName('occhio_' + l)).filter(Boolean).map(o0 => {
      const o = perno(o0, centro(o0)), q = new THREE.Quaternion(); o.getWorldQuaternion(q);
      return occhio(o, new THREE.Vector3(0, -0.15, 1).normalize().applyQuaternion(q.invert()));
    });
    const r = rng(909);
    lumacaS.position.set(4.8, 0, -24); lumacaS.rotation.y = 2.6; g.add(lumacaS);
    vivi.push({
      tipo: 'lumaca', root: lumacaS, testa, corpo: corpoP, steli, occhi, r, meta: metaNuova(r), v: 0, vMax: 0.26, giro: 0.45, pausa: 3, raggio: 1.5, fase: 0, allerta: 0,
      testa0: testa ? testa.rotation.clone() : null, steli0: steli.map(s => s.rotation.clone()), scala0: steli.map(s => s.scale.clone())
    });
    toccaVivo(lumacaS, 'la lumaca · una macchina', ['la lumaca: un guscio di acciaio e ottone, due telecamere sugli steli.', 'va piano. ha tutto il tempo del mondo.', 'ti ha visto. ti guarda con tutte e due le telecamere.']);
  }

    // main ha gia' copiato l'elenco iniziale delle interazioni.
    if (ctx.interact) ctx.interact.push(...interact.slice(prima));
  }
  let popolato = false;
  function avviaMacchine() {
    if (popolato || navigator.connection?.saveData) return;
    popolato = true;
    const avvia = async () => {
      await popola('ragno');
      await popola('lumaca');
    };
    if (window.requestIdleCallback) window.requestIdleCallback(avvia, { timeout: 1300 });
    else setTimeout(avvia, 200);
  }

  /* ================= I CUMULI: grovigli di cavi e macchine (cumuli.js; arrivano dopo, senza far aspettare) ================= */
  const cumuli = caricaCumuli({ g, loader, cartella: CARTELLA, ver: VER, hi, registra, interact, say, metallo: TEX.metallo });

  /* la polvere nella luce: punti che galleggiano */
  const NP = hi ? 420 : 160, pp = new Float32Array(NP * 3), rpo = rng(17);
  for (let i = 0; i < NP; i++) { pp[i * 3] = (rpo() - 0.5) * 18; pp[i * 3 + 1] = rpo() * 9; pp[i * 3 + 2] = ZF - rpo() * (ZF - ZB); }
  const polvereG = new THREE.BufferGeometry(); polvereG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvere = new THREE.Points(polvereG, new THREE.PointsMaterial({ color: 0xcfe2ea, size: 0.022, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(polvere);

  /* ================= DOVE SI PUÒ STARE ================= */
  for (let k = 0; k < 7; k++) colliders.push({ x: -PX + k * (2 * PX / 6), z: ZT, w: 0.3, d: 1.3 });   // i tornelli
  [-1, 1].forEach(s => colliders.push({ x: s * (PX + 1.6), z: ZT, w: 2.5, d: 0.12 }));             // le transenne
  const libero = (x, z) => {
    if (z > ZF - 0.4) return Math.abs(x) < PX - 0.4 && z < 7.0;   // il pianerottolo delle scale: un passo avanti e si scende
    if (x < X0 + 1.05 || x > X1 - 1.05 || z < ZB + 0.9) return false;
    if (Math.hypot(x, z - ZS) < 2.15) return false;   // la scultura
    if (!cumuli.libero(x, z)) return false;            // i cumuli
    return !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.18 && Math.abs(z - c.z) < c.d / 2 + 0.18);
  };

  const entry = view(at(0, 1.6, 0.6), at(0, 1.45, -12));
  const daMetro = view(at(0, 1.6, 5.0), at(0, 1.45, -10));
  const camL = new THREE.Vector3(), camW = new THREE.Vector3(), tmp = new THREE.Vector3();
  let nebbiaPrima = null, scesa = false, nevT = 0, envFatto = false;
  const nebbia = new THREE.FogExp2(0x0b0f10, 0.017);
  const mettiRiflessi = renderer => {
    if (envFatto || !renderer) return; envFatto = true;
    try { const env = envMappa = riflessi(renderer); tuttiMat.forEach(m => { m.envMap = env; m.envMapIntensity = 0.9; m.needsUpdate = true; }); } catch (e) { console.warn('hangar: riflessi', e); }
  };

  /* il passo di una macchina: va verso la sua meta, gira intorno alla scultura, si ferma davanti a te */
  const muovi = (a, t, dt) => {
    const R = a.root, p = R.position;
    const dCam = Math.hypot(camL.x - p.x, camL.z - p.z);
    a.allerta = Math.max(0, a.allerta - dt);
    if (dCam < (a.tipo === 'ragno' ? 3.2 : 2.6)) a.allerta = 2.5;
    let vuole = 0, dir = R.rotation.y;
    if (a.pausa > 0) { a.pausa -= dt; if (a.pausa <= 0) a.meta = metaNuova(a.r, p); }
    else {
      const dx = a.meta.x - p.x, dz = a.meta.y - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.6) { a.pausa = (a.tipo === 'ragno' ? 1 : 3) + a.r() * 4; }
      else {
        let sx = dx / dist, sz = dz / dist;
        // via dalla scultura, dall'altra macchina e da te
        const spingi = (cx, cz, rag, k) => { const ex = p.x - cx, ez = p.z - cz, e = Math.hypot(ex, ez); if (e < rag && e > 0.01) { const f = k * (rag - e) / rag; sx += ex / e * f; sz += ez / e * f; } };
        spingi(0, ZS, 4.8, 2.2);
        vivi.forEach(b => { if (b !== a) spingi(b.root.position.x, b.root.position.z, 4, 1.6); });
        spingi(camL.x, camL.z, 3.5, 1.2);
        dir = Math.atan2(sx, sz); vuole = a.vMax * Math.min(1, dist / 1.5 + 0.3);
      }
    }
    if (a.allerta > 0) { vuole = 0; dir = Math.atan2(camL.x - p.x, camL.z - p.z); }   // ti guarda
    // girarsi piano verso dove vuole andare (e rallentare se deve girare tanto)
    let dd = dir - R.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
    const giro = Math.max(-a.giro * dt, Math.min(a.giro * dt, dd)); R.rotation.y += giro;
    vuole *= Math.max(0, Math.cos(dd));
    a.v += (vuole - a.v) * Math.min(1, dt * 2.5);
    const fx = Math.sin(R.rotation.y), fz = Math.cos(R.rotation.y);
    let nx = p.x + fx * a.v * dt, nz = p.z + fz * a.v * dt;
    if (nx < AX0 - 0.6 || nx > AX1 + 0.6 || nz < AZ0 - 0.6 || nz > AZ1 + 0.8 || Math.hypot(nx, nz - ZS) < 3.4) { nx = p.x; nz = p.z; a.v = 0; a.meta = metaNuova(a.r, p); }
    p.x = nx; p.z = nz;
    return giro / Math.max(dt, 1e-4);
  };

  const animaRagno = (a, t, dt) => {
    const R = a.root;
    const prima = tmp.copy(R.position);
    const om = muovi(a, t, dt);
    a.vel.subVectors(R.position, prima).divideScalar(Math.max(dt, 1e-4));
    R.updateMatrixWorld(true);
    // il corpo: ondeggia col passo, si abbassa quando ti guarda
    a.fase += dt * (2 + a.v * 9);
    if (a.corpo) { a.corpo.position.y = a.y0 + Math.sin(a.fase * 2) * 0.025 * Math.min(1, a.v * 2) - (a.allerta > 0 ? 0.08 : 0) + Math.sin(t * 1.7) * 0.01; a.corpo.rotation.z = -om * 0.04; a.corpo.updateMatrixWorld(true); }
    // le zampe: ognuna sa dov'è il suo piede; quando resta troppo indietro fa il passo
    const muovendo = a.v > 0.05 || Math.abs(om) > 0.15, soglia = muovendo ? 0.3 : 0.1, durata = 0.26;
    const inVolo = a.gambe.some(z => z.passo >= 0);
    const casaW = z => _h.copy(z.casa).applyMatrix4(R.matrixWorld).addScaledVector(a.vel, durata * 0.9).setY(Y + CAVIGLIA);
    if (!inVolo) {
      let peggio = -1, bisogno = [0, 0];
      a.gambe.forEach(z => { const d = Math.hypot(z.piedeW.x - casaW(z).x, z.piedeW.z - _h.z); bisogno[z.gruppo] += d; if (d > soglia) peggio = Math.max(peggio, z.gruppo === 0 ? 0 : 1); });
      if (peggio >= 0) {
        const gr = bisogno[0] >= bisogno[1] ? 0 : 1;
        a.gambe.forEach(z => { if (z.gruppo === gr) { z.passo = 0; z.da.copy(z.piedeW); z.a.copy(casaW(z)); } });
      }
    }
    a.gambe.forEach(z => {
      if (z.passo >= 0) {
        z.passo = Math.min(1, z.passo + dt / durata);
        const k = z.passo * z.passo * (3 - 2 * z.passo);
        z.piedeW.lerpVectors(z.da, z.a, k); z.piedeW.y = Y + CAVIGLIA + Math.sin(Math.PI * z.passo) * 0.2;
        if (z.passo >= 1) { z.passo = -1; z.piedeW.y = Y + CAVIGLIA; }
      }
      ik(z, z.piedeW);
    });
  };

  const animaLumaca = (a, t, dt) => {
    const om = muovi(a, t, dt);
    a.fase += dt * (0.6 + a.v * 6);
    if (a.corpo) { a.corpo.scale.z = 1 + Math.sin(a.fase * 3) * 0.025 * Math.min(1, a.v * 4 + 0.2); a.corpo.position.y = Math.sin(a.fase * 3 + 1) * 0.008; }
    if (a.testa && a.testa0) { a.testa.rotation.x = a.testa0.x + Math.sin(a.fase * 1.3) * 0.05; a.testa.rotation.y = a.testa0.y + Math.max(-0.35, Math.min(0.35, om * 0.6)) + Math.sin(t * 0.4) * 0.08; }
    // gli steli: ondeggiano; se ti avvicini troppo si ritirano un po'
    const ritira = a.allerta > 0 && Math.hypot(camL.x - a.root.position.x, camL.z - a.root.position.z) < 1.8;
    a.steli.forEach((s, i) => {
      s.rotation.x = a.steli0[i].x + Math.sin(t * 1.1 + i * 2) * 0.08; s.rotation.z = a.steli0[i].z + Math.sin(t * 0.8 + i) * 0.07;
      const k = ritira ? 0.55 : 1; s.scale.lerp(tmp.copy(a.scala0[i]).multiplyScalar(k), Math.min(1, dt * 3));
    });
    // le telecamere: guardano te se sei vicino, altrimenti dove va
    a.root.updateMatrixWorld(true);
    const vicino = Math.hypot(camL.x - a.root.position.x, camL.z - a.root.position.z) < 9;
    const punto = vicino ? camW : tmp.set(Math.sin(a.root.rotation.y) * 5, 0.3, Math.cos(a.root.rotation.y) * 5).add(a.root.position).add(g.position);
    a.occhi.forEach((e, i) => guarda(e, vicino ? punto : tmp.clone().add(new THREE.Vector3(Math.sin(t * 0.5 + i * 3) * 2, 0, 0)), Math.min(1, dt * 4), 1.1));
  };

  return {
    group: g, interact, nodes, entry, porta: nodoPorta, daMetro, libero,
    bounds: { x0: X0 + 1.05, x1: X1 - 1.05, z0: ZB + 0.9, z1: 7.0 },
    colliders,
    attiva(si) {
      attivo = si; video.accendi(si);
      if (si) { mettiRiflessi(ctx.renderer); nebbiaPrima = scene.fog; scene.fog = nebbia; }
      else { if (scene.fog === nebbia) scene.fog = nebbiaPrima; scesa = false; porte.forEach(d => { d.verso = 0; d.aperta = 0; d.ante.forEach((an, i) => { an.position.x = d.x0[i]; }); if (d.deco) d.deco.forEach(m => { m.position.x = m.userData.x0; }); }); }
    },
    update(t, dt, cam, renderer) {
      if (!g.visible) return;
      dt = Math.min(dt, 0.1);
      if (renderer && !envFatto) mettiRiflessi(renderer);
      if (cam) { camW.copy(cam.position); camL.copy(cam.position); g.worldToLocal(camL); }
      // le scale: chi passa i tornelli e arriva in cima scende alla metro
      if (camL.z > 6.2 && Math.abs(camL.x) < PX && !scesa) { scesa = true; say('scendi le scale… la metro'); ctx.metro && ctx.metro(null); }
      if (camL.z < 5.5) scesa = false;
      if (cam && renderer) video.aggiorna(cam, renderer, dt);
      nevT -= dt; if (nevT <= 0) { nevT = 0.09; neve.disegna(t); scorre.disegna(t); }
      // le luci: ferme, ogni tanto una sfarfalla
      lampade.forEach(lp => {
        if (lp.raffica === undefined) { lp.raffica = 0; lp.prossima = 4 + Math.random() * 14; }
        let k = 1;
        if (lp.raffica > 0) { lp.raffica -= dt; k = Math.random() < 0.4 ? 0.15 + Math.random() * 0.3 : 0.85 + Math.random() * 0.2; }
        else { lp.prossima -= dt; if (lp.prossima <= 0) { lp.raffica = 0.2 + Math.random() * 0.5; lp.prossima = 8 + Math.random() * 20; } }
        if (lp.l.userData.rossa) k *= 0.8 + 0.2 * Math.sin(t * 0.9);
        lp.l.intensity = lp.int * k;
      });
      aloniTv.forEach((m, i) => { m.opacity = 0.6 + Math.sin(t * 2.3 + i) * 0.12 + Math.random() * 0.1; });
      neons.forEach(n => {
        let o = 0.9 + Math.sin(t * 50 + n.fase) * 0.04;
        if ((n.guasto && (Math.sin(t * 3.1 + n.fase) > 0.93 || Math.random() < 0.02)) || Math.random() < 0.003) o = 0.12;
        n.m.opacity = o; if (n.al) n.al.material.opacity = o;
      });
      if (puntoQui) puntoQui.visible = Math.sin(t * 5) > -0.3;
      // le porte che si aprono (e si richiudono dopo un po', se non sei entrato)
      porte.forEach(d => {
        if (d.verso > 0) { d.chiudi -= dt; if (d.chiudi <= 0) d.verso = 0; }
        const meta = d.verso > 0 ? 1 : 0;
        if (Math.abs(d.aperta - meta) > 0.001) {
          d.aperta += Math.sign(meta - d.aperta) * Math.min(Math.abs(meta - d.aperta), dt * 1.6);
          const k = d.aperta * d.aperta * (3 - 2 * d.aperta);
          d.ante.forEach((an, i) => { an.position.x = d.x0[i] + (/_S$/.test(an.name) ? -1 : 1) * k * d.larghe[i] * 0.92; });
          if (d.deco) d.deco.forEach((m, i) => { m.position.x = m.userData.x0 + (d.ante[i].position.x - d.x0[i]); });   // il disegno si spacca con le ante
        }
      });
      avviaMacchine();
      vivi.forEach(a => (a.tipo === 'ragno' ? animaRagno : animaLumaca)(a, t, dt));
      cumuli.update(t, dt);
      if (pianeta) pianeta.rotation.y += dt * 0.12;   // il pianeta della porta del Cosmo gira piano sul suo filo
      const pa = polvereG.attributes.position; for (let i = 0; i < NP; i++) { let y = pa.getY(i) + dt * 0.04; if (y > 9) y = 0; pa.setY(i, y); pa.setX(i, pa.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.02); } pa.needsUpdate = true;
    }
  };
}
