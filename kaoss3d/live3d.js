/* =========================================================
   LA STANZA DEL LIVE, FATTA IN BLENDER — sotto la sala di Radio KaOsS.
   Lo studio abbandonato di prima (il blu che si scrosta, il pavimento
   bagnato, il telo verde, il banco, i piatti, le casse) con dentro il
   ferro dell'hangar: pilastri a H chiodati, travi, croci di Sant'Andrea,
   la lamiera ondulata in basso sui muri, le strisce di luce fredda,
   il neon rosso ON AIR.
   Il modello e la luce li fa Blender: kaoss3d/live3d/blender/stanza.py
   cuoce luce e ombre in due immagini (guscio, cose) ed esporta live.glb.
   Qui la stanza non si illumina: si mostra gia' illuminata (leggera
   anche sul telefono). Sopra ci mette solo quello che si muove:
   la proiezione di Radio KaOsS live sul telo, il monitor, i coni delle
   casse che pulsano, la lampadina che ci ripensa, i conigli, le lumache,
   la porta per tornare nella sala.
   Se il modello non arriva, main.js torna alla stanza di prima (cantina.js).
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { canvas, toTex, rng } from '../stanza/tex.js';
import { panel, spray, FONT } from '../stanza/graffiti.js';
import { buildLumache } from './lumache.js?v=4';
import { coniglio } from './coniglio.js?v=3';
import { entraNelCabinato } from './cabinato.js?v=2';
import { proiezione } from './proiezione.js';
import { Y0, portaRadio } from './cantina.js?v=5';

const CARTELLA = new URL('./live3d/', import.meta.url).href, VER = '?v=1';
const LIVE_URL = 'RadioKaoSs/index.html';
const GIOCO_URL = 'museo.html?stanza=kaoss';
// le misure della stanza (uguali a blender/stanza.py)
const X0 = -7, X1 = 7, Z0 = -5, Z1 = 5, H = 4.3;
const TELO = { x: -0.65, z: -4.45, w: 4.7, h: 3.15, y0: 0.45 };

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const lato = quality.high ? '' : '-2k';
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + lato + '.webp' + VER, t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 4 : 1; ok(t); }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'live.glb' + VER), img('guscio'), img('cose')]).finally(() => draco.dispose());
}

export async function buildLive3D(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  const [gltf, texG, texC] = await carica(quality);
  const g = new THREE.Group(); g.position.y = Y0; scene.add(g);
  const interact = [], colliders = [], nodes = [];
  const at = (x, y, z) => [x, Y0 + y, z];
  const N = (id, label, pos, look) => { const n = { id, label, view: view(at(...pos), at(...look)) }; nodes.push(n); return n; };
  const PX = TELO.x, PZ = TELO.z + 0.07, PW = 4.2, PH = 2.36, PY = TELO.y0 + TELO.h / 2 + 0.05;
  const nIngresso = N('ingresso', 'l\'ingresso', [4.5, 1.65, 3.6], [PX, 1.9, PZ]);
  const nUscita = N('porta', 'la porta', [4.6, 1.6, 3.4], [4.6, 1.3, Z1]);
  const nSchermo = N('schermo', 'lo schermo', [PX, 1.65, -0.6], [PX, 2.0, PZ]);
  const nBancone = N('bancone', 'il bancone', [1.1, 1.65, -0.6], [1.1, 0.95, -2.4]);
  const nPiatti = N('piatti', 'i piatti', [4.4, 1.7, 0.3], [4.6, 1.0, -1.7]);
  const nCasse = N('casse', 'le casse', [-4.6, 1.6, 1.6], [-7, 1.0, 1.6]);
  const nFinestra = N('finestra', 'la finestra', [-4.4, 1.65, -2.5], [-7, 2.0, -2.5]);

  /* ---- il modello: la luce e' gia' dentro le immagini ---- */
  const cotto = t => new THREE.MeshBasicMaterial({ map: t, toneMapped: false });
  const mG = cotto(texG), mC = cotto(texC);
  const nero = new THREE.MeshBasicMaterial({ color: 0x07070a });
  const woofer = [], segni = {};
  let monitorM = null;
  const radice = gltf.scene;
  radice.traverse(o => {
    if (o.isMesh) {
      if (o.name === 'guscio') o.material = mG;
      else if (o.name.startsWith('woofer_')) { o.material = nero; woofer.push(o); }
      else if (o.name === 'monitor_schermo') monitorM = o;
      else o.material = mC;   // le cose e il telo (schermo)
      o.updateMatrix(); o.matrixAutoUpdate = o.name.startsWith('woofer_');
    } else if (o !== radice) segni[o.name] = o;
  });
  g.add(radice);
  radice.updateMatrixWorld(true);

  /* gli ingombri: gli urto_* di Blender (w e d negli extras) */
  Object.values(segni).forEach(o => {
    if (!o.name.startsWith('urto_')) return;
    const u = o.userData || {};
    colliders.push({ x: o.position.x, z: o.position.z, w: u.w || 0.6, d: u.d || 0.6 });
  });
  // i pilastri del ferro (stanza.py: PIL_X, PIL_XF, PIL_Z)
  [-5.4, 5.2].forEach(x => colliders.push({ x, z: Z0 + 0.13, w: 0.45, d: 0.35 }));
  [-3.6, 2.8].forEach(x => colliders.push({ x, z: Z1 - 0.13, w: 0.45, d: 0.35 }));
  [-0.4, 2.4].forEach(z => { colliders.push({ x: X0 + 0.13, z, w: 0.35, d: 0.45 }); colliders.push({ x: X1 - 0.13, z, w: 0.35, d: 0.45 }); });

  /* le prese per toccare le cose: il modello e' un pezzo solo, qui ci sono scatole invisibili */
  const presaM = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const presa = (w, h, d, x, y, z, label, v, action) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), presaM); m.position.set(x, y, z); g.add(m);
    interact.push({ mesh: m, label, view: v, action }); return m;
  };

  /* ---- la luce che si muove: poca, solo per quello che non e' cotto (conigli, lumache, porta) ---- */
  g.add(new THREE.AmbientLight(0x2a3a58, 1.1));
  g.add(new THREE.HemisphereLight(0x7a94c8, 0x141012, 0.8));
  const lp = segni.lampadina ? segni.lampadina.position : new THREE.Vector3(-2, H - 1.25, 0.6);
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb060, emissiveIntensity: 2.4 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), bulbM); bulb.position.copy(lp); g.add(bulb);
  const luce = new THREE.PointLight(0xffb878, 6, 7, 1.6); luce.position.copy(lp); luce.position.y -= 0.08; luce.userData.prio = 3; g.add(luce);
  const verde = new THREE.PointLight(0x3cff5a, 2.4, 6, 1.6); verde.position.set(PX, 1.4, PZ + 1.0); g.add(verde);
  const rossa = new THREE.PointLight(0xff2a1a, 2.2, 5, 1.8); rossa.position.set(X1 - 0.5, 3.0, -1.6); g.add(rossa);

  /* ---- la proiezione: Radio KaOsS live, la pagina vera, sul telo ---- */
  const sc = canvas(1024, 576), sf = sc.getContext('2d');
  const sTex = toTex(sc);
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: sTex, toneMapped: false }));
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
  const apri = (src, titolo, mesh, vicino) => entraNelCabinato(ctx, { schermo: mesh, url: src, titolo, vicino });
  const live = () => apri(LIVE_URL, 'Radio KaOsS live', schermo, 2.4);
  interact.push({ mesh: schermo, label: 'Radio KaOsS live · entra nella radio', view: nSchermo.view, action: live });
  presa(TELO.w, TELO.h, 0.2, PX, TELO.y0 + TELO.h / 2, TELO.z, 'il telo verde · Radio KaOsS live', nSchermo.view, live);

  /* il proiettore: il fascio, la polvere che ci gira dentro */
  const L = segni.proiettore_luce ? segni.proiettore_luce.position.clone() : new THREE.Vector3(PX + 0.08, H - 0.62, 0.38);
  presa(0.5, 0.3, 0.5, L.x - 0.08, L.y, L.z + 0.2, 'il proiettore · Radio KaOsS live', nSchermo.view, live);
  {
    const angoli = [[PX - PW / 2, PY + PH / 2], [PX + PW / 2, PY + PH / 2], [PX + PW / 2, PY - PH / 2], [PX - PW / 2, PY - PH / 2]];
    const pos = [], alfa = [];
    for (let i = 0; i < 4; i++) { const a = angoli[i], b = angoli[(i + 1) % 4]; pos.push(L.x, L.y, L.z, a[0], a[1], PZ + 0.02, b[0], b[1], PZ + 0.02); alfa.push(1, 0.25, 0.25); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('alfa', new THREE.Float32BufferAttribute(alfa, 1));
    const fm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { forza: { value: hi ? 0.06 : 0.045 } },
      vertexShader: 'attribute float alfa; varying float vA; void main(){ vA = alfa; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float forza; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.75,0.85,1.0) * forza * vA, 1.0); }'
    });
    g.add(new THREE.Mesh(fg, fm));
  }
  let polvere = null;
  if (hi) {
    const n = 260, pp = new Float32Array(n * 3), R0 = rng(91);
    for (let i = 0; i < n; i++) { const k = R0(); pp[i * 3] = L.x + (PX - L.x) * k + (R0() - 0.5) * PW * k; pp[i * 3 + 1] = L.y + (PY - L.y) * k + (R0() - 0.5) * PH * k; pp[i * 3 + 2] = L.z + (PZ - L.z) * k; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    polvere = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xbfd6ff, size: 0.014, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(polvere);
  }

  /* ---- il monitor del banco: le onde della registrazione; toccalo: il gioco di Radio KaOsS ---- */
  const mc = canvas(512, 300), mf = mc.getContext('2d'), mTex = toTex(mc);
  mTex.flipY = false;   // le UV vengono da Blender (glTF: l'alto dell'immagine e' v = 0)
  if (monitorM) monitorM.material = new THREE.MeshBasicMaterial({ map: mTex, toneMapped: false, color: 0xcfd8e8 });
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
    });
    f.fillStyle = '#c4211c'; f.fillRect(0, h - 40, w, 40); f.fillStyle = '#efe7d6'; f.font = `bold 20px ${FONT}`; f.textAlign = 'center'; f.fillText('▶ IL GIOCO DI RADIO KAOSS', w / 2, h - 14);
    mTex.needsUpdate = true;
  }
  disegnaMonitor(0);
  const gioco = () => apri(GIOCO_URL, 'il gioco di Radio KaOsS', monitorM || schermo, 0.7);
  if (monitorM) interact.push({ mesh: monitorM, label: 'il monitor · il gioco di Radio KaOsS', view: nBancone.view, action: gioco });

  /* ---- le altre cose da toccare (stanza.py: scrivania, regia_dj, telecamera, finestra, casse) ---- */
  presa(1.1, 0.3, 0.6, 1.2, 0.95, -2.33, 'il mixer · i cursori sono tutti al massimo', nBancone.view, () => say('i cursori sono tutti al massimo. Qualcuno li ha incollati'));
  presa(1.1, 0.25, 0.4, 1.1, 1.3, -2.25, 'il microfono · in onda', nBancone.view, () => say('il microfono è aperto. Respira piano'));
  presa(1.8, 0.25, 0.6, 4.55, 1.0, -1.7, 'i piatti · girano da soli', nPiatti.view, () => say('i dischi girano da soli. Nessuno li ha messi su'));
  presa(0.4, 0.4, 0.4, 4.55, 1.55, -3.9, 'la telecamera · registra', nPiatti.view, () => say('la lucina è rossa: registra. Non si sa per chi'));
  presa(0.3, 2.1, 2.4, X0 - 0.1, 2.05, -2.5, 'la finestra · c\'è qualcuno', nFinestra.view, () => say('dietro il vetro c\'è qualcuno. Ascolta anche lui'));
  presa(0.4, 2.8, 3.4, X0 + 0.45, 1.4, 1.8, 'le casse · fanno tremare la stanza', nCasse.view, () => say('le casse tremano anche quando la radio tace'));
  presa(0.4, 2.4, 1.6, X1 - 0.45, 1.2, 1.2, 'le casse · fanno tremare la stanza', nCasse.view, () => say('le casse tremano anche quando la radio tace'));
  presa(0.5, 0.6, 2.0, X1 - 0.15, 3.15, -1.6, 'ON AIR · si trasmette', nPiatti.view, () => say('ON AIR. Il neon non si spegne mai, neanche quando la radio tace'));
  // i piatti che girano: due dischi sopra quelli cotti (stanza.py regia_dj)
  const vinileT = (() => { const c = canvas(256, 256), f = c.getContext('2d'); f.fillStyle = '#0a0a0b'; f.fillRect(0, 0, 256, 256); for (let r2 = 40; r2 < 126; r2 += 3) { f.strokeStyle = `rgba(255,255,255,${0.03 + (r2 % 9) * 0.006})`; f.beginPath(); f.arc(128, 128, r2, 0, 7); f.stroke(); } f.fillStyle = '#c4211c'; f.beginPath(); f.arc(128, 128, 38, 0, 7); f.fill(); f.fillStyle = '#efe7d6'; f.font = `bold 13px ${FONT}`; f.textAlign = 'center'; f.fillText('KAOSS', 128, 124); f.fillText('33', 128, 142); f.fillStyle = '#ddd'; f.beginPath(); f.arc(128, 128, 4, 0, 7); f.fill(); return toTex(c); })();
  const vinileM = new THREE.MeshBasicMaterial({ map: vinileT, color: 0x8a90a0 });
  const piatti = [4.6 - 0.6, 4.6 + 0.6].map(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.004, 40), vinileM); p.position.set(x - 0.04, 0.88 + 0.13, -1.7); g.add(p); return p; });
  const tallyM = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
  { const t = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), tallyM); t.position.set(4.57, 1.63, -3.84); g.add(t); }

  /* ---- la porta per tornare nella sala (sul muro davanti, sotto l'EXIT) ---- */
  const ritorno = portaRadio('SALA');
  ritorno.position.set(4.6, 0, Z1 - 0.02); ritorno.rotation.y = Math.PI; g.add(ritorno);
  const torna = () => ctx.salire && ctx.salire();
  ritorno.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la porta · torna nella sala', porta: true, view: nUscita.view, action: torna }); });

  /* ---- le scritte a spruzzo, sopra il ferro ---- */
  const nome = panel(4.2, 0.9, hi ? 200 : 110, (c, w, h, ppm) => spray(c, 'RADIO KAOSS', w / 2, h * 0.72, 0.5 * ppm, '#c9221d', 81, { align: 'center', rot: -0.02, drips: 6 }));
  nome.position.set(-0.8, 2.75, Z1 - 0.03); nome.rotation.y = Math.PI; g.add(nome);
  const scritta = panel(2.4, 0.5, 300, (c, w, h, ppm) => spray(c, 'qui sotto si trasmette', w / 2, h * 0.7, 0.18 * ppm, '#e9e3d2', 77, { align: 'center', drips: 3 }));
  scritta.position.set(X0 + 0.07, 0.7, -4.0); scritta.rotation.y = Math.PI / 2; g.add(scritta);
  const scritta2 = panel(2.4, 0.5, 300, (c, w, h, ppm) => spray(c, 'non spegnere la luce', w / 2, h * 0.7, 0.18 * ppm, '#c9221d', 78, { align: 'center', drips: 2 }));
  scritta2.position.set(X1 - 0.02, 1.75, 3.7); scritta2.rotation.y = -Math.PI / 2; g.add(scritta2);

  /* ---- i conigli: sulle casse (i sopra_* di Blender) ti guardano, gli altri vagano ---- */
  const R = rng(611);
  const MANTI = ['bianco', 'agouti', 'nero', 'bianco', 'grigio', 'agouti', 'bianco', 'agouti', 'nero', 'bianco'];
  const tops = Object.values(segni).filter(o => o.name.startsWith('sopra_')).map(o => [o.position.x - 0.18, o.position.x + 0.18, o.position.z - 0.15, o.position.z + 0.15, o.position.y]);
  const seduti = [], vaganti = [];
  tops.slice(0, hi ? 4 : 2).forEach((t, i) => {
    const k = coniglio(700 + i, MANTI[i], 1.25);
    k.g.position.set((t[0] + t[1]) / 2, t[4], (t[2] + t[3]) / 2); k.g.rotation.y = R() * Math.PI * 2; g.add(k.g); seduti.push(k);
  });
  const liberoGiu = (x, z) => x > X0 + 0.4 && x < X1 - 0.4 && z > Z0 + 0.5 && z < Z1 - 0.5 && !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.2 && Math.abs(z - c.z) < c.d / 2 + 0.2);
  [[-2.6, -1.4], [-1.6, 0.4], [-3.4, 0.8], [-1.4, 1.4], [2.0, 1.2], [-0.4, 2.6], [1.2, 0.2], [-4.4, -0.6]].slice(0, hi ? 8 : 5).forEach(([x, z], i) => {
    const k = coniglio(720 + i, MANTI[(i + 2) % MANTI.length], 1.3 + R() * 0.25);
    k.g.position.set(x, 0, z); k.g.rotation.y = R() * Math.PI * 2; g.add(k.g); vaganti.push(k);
  });
  const areaGiu = { x0: X0 + 0.5, x1: X1 - 0.5, z0: Z0 + 0.6, z1: Z1 - 0.6 };
  const floorArea = [X0 + 0.5, X1 - 0.5, Z0 + 0.5, Z1 - 0.5, 0];
  const lumache = buildLumache(g, [floorArea, floorArea, floorArea, ...tops], hi ? 16 : 10, colliders);
  // niente ombre vere: le ombre sono gia' nelle immagini di Blender
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

  const camL = new THREE.Vector3();
  let frame = 0, buio = 1;
  return {
    group: g, interact, colliders, nodes, entry: nIngresso.view,
    bounds: { x0: X0 + 0.35, x1: X1 - 0.35, z0: Z0 + 0.35, z1: Z1 - 0.35 },
    benvenuto: 'la stanza del live. Sul telo verde c\'è Radio KaOsS live',
    attiva(si) { proietta.accendi(si); },
    update(t, dt, cam0, renderer) {
      if (!g.visible) return;
      // la lampadina: quasi sempre accesa, ogni tanto ci ripensa; quando si spegne la stanza cala un poco
      const spenta = Math.sin(t * 23) > 0.93 || Math.sin(t * 0.7) > 0.985;
      const k = spenta ? 0.15 + Math.random() * 0.3 : 0.92 + Math.random() * 0.08;
      luce.intensity = 6 * k; bulbM.emissiveIntensity = 2.4 * k;
      buio += ((spenta ? 0.86 : 1) - buio) * Math.min(1, dt * 20);
      mG.color.setScalar(buio); mC.color.setScalar(buio);
      bulb.position.x = lp.x + Math.sin(t * 0.6) * 0.013;
      verde.intensity = 2.2 + Math.sin(t * 3) * 0.3;
      rossa.intensity = Math.sin(t * 31) > 0.97 ? 0.4 : 2.2;   // il neon che sfarfalla
      if (polvere) { polvere.rotation.z = Math.sin(t * 0.05) * 0.01; polvere.position.y = Math.sin(t * 0.3) * 0.03; }
      // i coni delle casse pulsano a tempo
      const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * 1.6)), 6);
      woofer.forEach((w, i) => w.scale.setScalar(1 + beat * 0.07 * (0.6 + 0.4 * Math.sin(i * 1.7))));
      piatti.forEach((p, i) => { p.rotation.y -= dt * 3.46 * (i ? 1 : 0.98); });
      tallyM.color.setHex(Math.floor(t * 1.2) % 2 ? 0xff2a1a : 0x300604);
      camL.copy(cam0.position); g.worldToLocal(camL);
      seduti.forEach(c => c.anima(t, dt, camL));
      vaganti.forEach(c => c.vaga(t, dt, liberoGiu, areaGiu, camL));
      lumache(t, dt);
      if (renderer) proietta.aggiorna(cam0, renderer, dt);
      frame++;
      if (!proietta.visibile && (frame & 1) === 0) disegnaSchermo(t);
      if (frame % 3 === 0) disegnaMonitor(t);
    }
  };
}
