/* =========================================================
   LA GUERRA — quello che serve al bunker e alla piazza, in un
   posto solo:
   · L'ARMERIA: il fucile a pompa in mano (uno solo per tutto il sito
     3D, lo porti da una stanza all'altra), il mirino, i colpi, la
     vita, il suono, i tasti del telefono. Due colpi, una pompata fra
     uno e l'altro, poi la ricarica: il fucile si gira, le cartucce
     entrano una alla volta dal basso, si pompa.
   · GLI EFFETTI: il sangue (particelle con la gravita'), le chiazze
     che si allargano per terra, i pezzi che volano e rimbalzano, i
     monconi che spruzzano, i petali che cadono volteggiando.
   · LE MARGHERITE: un corpo con le articolazioni vere e la gravita'.
     Stanno a terra e si alzano quando arrivi; vagano, spingono
     passeggini; ti vedono, si girano di scatto, corrono. Sparagli: le
     braccia e le gambe si staccano; senza una gamba saltellano verso
     di te, senza tutte e due cadono e strisciano; la testa esplode
     in petali. Cadono davvero: ruotano sui piedi accelerando, battono
     per terra, rimbalzano un poco.
   ========================================================= */
import * as THREE from 'three';
import { crash } from './glitch.js';
import { mani } from './mischia.js?v=6';
import { manoArma, manoPistola, GRILLETTO } from './guanto.js?v=9';
import { creaArmiNuove, fiamme, raggio } from './armi-nuove.js?v=1';
import { sblocca, tua, SEGRETE } from './arsenale.js?v=3';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';

let SC = 1;
function cv(w, h) { const c = canvas(w * SC, h * SC); if (SC !== 1) { try { const f = c.getContext('2d'); f && f.scale && f.scale(SC, SC); } catch (e) { } } return c; }
const T = new THREE.Vector3(), T2 = new THREE.Vector3(), Qt = new THREE.Quaternion();
export const COLORI = {
  ROSSO: [[0.32, 0.01, 0.02], [0.2, 0.0, 0.01], [0.45, 0.03, 0.04], [0.06, 0.0, 0.0]],
  PETALO: [[0.95, 0.94, 0.9], [0.85, 0.83, 0.78]], GIALLO: [[0.85, 0.6, 0.1], [0.5, 0.35, 0.05]],
  POLVERE: [[0.5, 0.48, 0.45], [0.7, 0.68, 0.62]], SCINTILLA: [[1, 0.8, 0.4], [1, 0.95, 0.7]], FUMO: [[0.55, 0.55, 0.55]]
};

/* ======================= LE RISORSE DELLA MARGHERITA ======================= */
let RIS = null;
function risorse() {
  if (RIS) return RIS;
  const pc = cv(64, 256), pf = pc.getContext('2d');
  const gr = pf.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, '#b8b098'); gr.addColorStop(0.25, '#f2eee4'); gr.addColorStop(1, '#fbf9f2');
  pf.fillStyle = gr; pf.beginPath(); pf.moveTo(32, 256); pf.quadraticCurveTo(2, 170, 10, 40); pf.quadraticCurveTo(32, -10, 54, 40); pf.quadraticCurveTo(62, 170, 32, 256); pf.fill();
  pf.strokeStyle = 'rgba(150,140,120,.35)'; pf.lineWidth = 1.2; [-10, 0, 10].forEach(dx => { pf.beginPath(); pf.moveTo(32, 250); pf.quadraticCurveTo(32 + dx, 120, 32 + dx * 1.4, 30); pf.stroke(); });
  pf.fillStyle = 'rgba(90,60,30,.25)'; pf.beginPath(); pf.ellipse(40, 60, 6, 14, 0.3, 0, 7); pf.fill();   // le macchie: sono fiori vecchi
  const dc = cv(256, 256), df = dc.getContext('2d');
  df.fillStyle = '#8a6410'; df.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) { const a = i * 2.39996, rr = Math.sqrt(i) * 4.6; df.fillStyle = i % 3 ? '#d8a21a' : '#6a4808'; df.beginPath(); df.arc(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr, 3.2, 0, 7); df.fill(); }
  // la pelle: nera vellutata, con le pieghe
  const sc = cv(256, 256), sf = sc.getContext('2d'); sf.fillStyle = '#808080'; sf.fillRect(0, 0, 256, 256);
  const rr2 = rng(77); for (let i = 0; i < 1400; i++) { sf.strokeStyle = rr2() > 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.3)'; sf.lineWidth = 1; sf.beginPath(); const x = rr2() * 256, y = rr2() * 256; sf.moveTo(x, y); sf.lineTo(x + (rr2() - 0.5) * 10, y + rr2() * 3); sf.stroke(); }
  const petGeo = new THREE.PlaneGeometry(0.075, 0.3, 1, 6); petGeo.translate(0, 0.15, 0);
  const pp = petGeo.attributes.position; for (let i = 0; i < pp.count; i++) { const y = pp.getY(i); pp.setZ(i, -Math.pow(y / 0.3, 2) * 0.06); } petGeo.computeVertexNormals();
  RIS = {
    pelle: new THREE.MeshPhysicalMaterial({ color: 0x080808, roughness: 0.6, bumpMap: toTex(sc, false), bumpScale: 0.6, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(0x3c3c3c) }),
    petaloM: new THREE.MeshStandardMaterial({ map: toTex(pc), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.7 }),
    discoM: new THREE.MeshStandardMaterial({ map: toTex(dc), roughness: 0.85 }),
    steloM: new THREE.MeshStandardMaterial({ color: 0x18240f, roughness: 0.7 }),
    carneM: new THREE.MeshStandardMaterial({ color: 0x5a0408, roughness: 0.3, emissive: 0x120000 }),
    ossoM: new THREE.MeshStandardMaterial({ color: 0xd8d0b8, roughness: 0.5 }),
    petGeo, capsula: {}, corolla: {}, geo: {}
  };
  return RIS;
}
/* le forme del corpo sono uguali per tutte le margherite: si fanno una volta sola e si condividono
   (prima ogni margherita nuova ne faceva altre venti, e quelle sparite restavano in memoria per sempre) */
const forma = (R, k, f) => R.geo[k] || (R.geo[k] = f());
/* la corolla in un pezzo solo: due giri di petali fusi in una geometria (leggera da disegnare) */
function corolla(R, seed, appassita) {
  const k = seed % 4 + (appassita ? 10 : 0);
  if (R.corolla[k]) return R.corolla[k];
  const r = rng(900 + k), geos = [], M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  for (let giro = 0; giro < 2; giro++) for (let i = 0; i < 22; i++) {
    const a = (i + giro * 0.5) / 22 * Math.PI * 2, manca = appassita ? r() < 0.35 : r() < 0.06;
    if (manca) continue;
    const cad = appassita ? 0.9 + r() * 0.6 : 0.12 + giro * 0.08 + (r() - 0.5) * 0.12;
    E.set(cad, 0, a - Math.PI / 2, 'ZXY'); Q.setFromEuler(E); P.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.01 - giro * 0.012); const s = 0.9 + r() * 0.25 - giro * 0.06; S.set(s, s, s);
    M.compose(P, Q, S); const g = R.petGeo.clone(); g.applyMatrix4(M); geos.push(g);
  }
  R.corolla[k] = mergeGeometries(geos);
  return R.corolla[k];
}
function osso(R, r0, L) {
  const k = r0.toFixed(3) + L.toFixed(3);
  if (!R.capsula[k]) { const geo = new THREE.CapsuleGeometry(r0, L, 6, 12); geo.translate(0, -L / 2 - r0 * 0.6, 0); R.capsula[k] = geo; }
  return new THREE.Mesh(R.capsula[k], R.pelle);
}

/* ======================= IL CORPO ======================= */
export function margherita(seed, opt = {}) {
  SC = opt.hi === false ? 0.5 : SC;
  const R = risorse(), r = rng(seed), s = 0.94 + r() * 0.14;
  const g = new THREE.Group(); g.scale.setScalar(s);
  const perno = new THREE.Group(); g.add(perno);                 // ruota sui piedi quando cade
  const bacino = new THREE.Group(); bacino.position.y = 0.95; perno.add(bacino);
  const mBac = new THREE.Mesh(forma(R, 'bacino', () => new THREE.SphereGeometry(0.15, 16, 12)), R.pelle); mBac.scale.set(1.15, 0.85, 0.8); bacino.add(mBac);
  const busto = new THREE.Group(); busto.position.y = 0.06; bacino.add(busto);
  const tor = new THREE.Mesh(forma(R, 'torso', () => new THREE.LatheGeometry([[0.12, 0], [0.135, 0.12], [0.165, 0.3], [0.19, 0.44], [0.17, 0.52], [0.07, 0.58], [0.04, 0.6], [0, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 24)), R.pelle); tor.scale.z = 0.68; busto.add(tor);
  // le costole sotto la pelle, appena: sono magri
  const dettagli = [];   // le costole e le dita: piccole, da lontano non si vedono e non si disegnano (orda: update)
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(forma(R, 'costola' + i, () => new THREE.TorusGeometry(0.155 - i * 0.004, 0.008, 6, 20, Math.PI * 0.9)), R.pelle); dettagli.push(c); c.position.set(0, 0.26 + i * 0.055, 0.0); c.rotation.set(Math.PI / 2, 0, Math.PI * 0.05); c.scale.set(1, 0.68, 1); busto.add(c); }
  const collo = new THREE.Group(); collo.position.y = 0.58; busto.add(collo);
  const stelo = new THREE.Mesh(forma(R, 'stelo', () => new THREE.CylinderGeometry(0.02, 0.04, 0.26, 10)), R.steloM); stelo.position.y = 0.13; collo.add(stelo);
  // una foglia sullo stelo
  const foglia = new THREE.Mesh(forma(R, 'foglia', () => new THREE.SphereGeometry(0.05, 8, 6)), R.steloM); foglia.scale.set(0.4, 1.4, 0.1); foglia.position.set(0.04, 0.12, 0); foglia.rotation.z = -0.8; collo.add(foglia);
  const fiore = new THREE.Group(); fiore.position.y = 0.3; collo.add(fiore);
  const disco = new THREE.Mesh(forma(R, 'disco', () => new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.4)), R.discoM); disco.rotation.x = Math.PI / 2; fiore.add(disco);
  const retro = new THREE.Mesh(forma(R, 'retro', () => new THREE.CircleGeometry(0.1, 20)), R.steloM); retro.position.z = -0.012; retro.rotation.y = Math.PI; fiore.add(retro);
  const petali = new THREE.Mesh(corolla(R, seed, opt.appassita), R.petaloM); fiore.add(petali);
  const braccia = [-1, 1].map(k => {
    const spalla = new THREE.Group(); spalla.position.set(k * 0.2, 0.5, 0); busto.add(spalla);
    const sup = osso(R, 0.045, 0.24); spalla.add(sup);
    const gomito = new THREE.Group(); gomito.position.y = -0.32; spalla.add(gomito);
    const inf = osso(R, 0.036, 0.22); gomito.add(inf);
    const mano = new THREE.Group(); mano.position.y = -0.29; gomito.add(mano);
    const palmo = new THREE.Mesh(forma(R, 'palmo', () => new THREE.SphereGeometry(0.045, 10, 8)), R.pelle); palmo.scale.set(0.8, 1.2, 0.45); mano.add(palmo);
    for (let d = 0; d < 4; d++) { const dito = osso(R, 0.009, 0.11 + (d % 2) * 0.03); dettagli.push(dito); dito.position.set((d - 1.5) * 0.018, -0.04, 0); dito.rotation.z = (d - 1.5) * 0.08; mano.add(dito); }
    spalla.rotation.z = k * 0.08;
    return { spalla, gomito, mano, sup, inf, k };
  });
  const gambe = [-1, 1].map(k => {
    const anca = new THREE.Group(); anca.position.set(k * 0.095, -0.03, 0); bacino.add(anca);
    const cos = osso(R, 0.068, 0.36); anca.add(cos);
    const ginocchio = new THREE.Group(); ginocchio.position.y = -0.47; anca.add(ginocchio);
    const sti = osso(R, 0.05, 0.36); ginocchio.add(sti);
    const piede = new THREE.Mesh(forma(R, 'piede', () => new RoundedBoxGeometry(0.08, 0.05, 0.22, 2, 0.02)), R.pelle); piede.position.set(0, -0.46, 0.05); ginocchio.add(piede);
    return { anca, ginocchio, cos, sti, piede, k };
  });
  const parti = [];
  const segna = (o, parte, i) => o.traverse(m => { if (m.isMesh) { m.userData.parte = parte; m.userData.lato = i; parti.push(m); } });
  segna(fiore, 'testa', 0); segna(stelo, 'testa', 0); segna(tor, 'busto', 0); busto.children.forEach(c => { if (c.geometry && c.geometry.type === 'TorusGeometry') segna(c, 'busto', 0); }); segna(mBac, 'bacino', 0);
  braccia.forEach((b, i) => { segna(b.sup, 'braccio', i); segna(b.inf, 'avambraccio', i); segna(b.mano, 'avambraccio', i); });
  gambe.forEach((b, i) => { segna(b.cos, 'coscia', i); segna(b.sti, 'stinco', i); segna(b.piede, 'stinco', i); });
  g.traverse(o => { if (o.isMesh) { o.castShadow = !!opt.ombre; o.receiveShadow = false; } });
  return { g, perno, bacino, busto, collo, fiore, braccia, gambe, parti, s, dettagli };
}

/* le pose: un vettore di angoli, cosi' si passa da una all'altra */
const IN_PIEDI = { px: 0, pz: 0, py: 0, by: 0.95, bx: 0, bz: 0, tx: 0.06, cx: 0.1, sx: [0, 0], sz: [-0.08, 0.08], gx: [-0.15, -0.15], ax: [0, 0], kx: [0, 0] };
const POSE = {
  prono: { px: 1.5, pz: 0, py: 0.13, by: 0.95, bx: 0, bz: 0, tx: 0, cx: -0.4, sx: [-2.9, -2.6], sz: [-0.4, 0.3], gx: [-0.3, -0.5], ax: [0.1, -0.05], kx: [0.2, 0.4] },
  supino: { px: -1.5, pz: 0, py: 0.13, by: 0.95, bx: 0, bz: 0, tx: 0, cx: 0.5, sx: [0.4, 0.2], sz: [-0.7, 0.9], gx: [-0.6, -0.2], ax: [0.05, -0.1], kx: [0.3, 0.1] },
  feto: { px: 0, pz: 1.48, py: 0.17, by: 0.95, bx: 0, bz: 0, tx: 0.9, cx: 0.9, sx: [-1.3, -1.4], sz: [0.3, -0.2], gx: [-2.0, -2.1], ax: [-1.7, -1.8], kx: [2.4, 2.3] },
  seduto: { px: 0, pz: 0, py: -0.48, by: 0.95, bx: 0, bz: 0, tx: 0.5, cx: 0.9, sx: [-0.3, -0.2], sz: [-0.2, 0.2], gx: [-0.6, -0.6], ax: [-1.5, -1.5], kx: [1.6, 1.6] }
};
export const POSA_IN_PIEDI = IN_PIEDI;
export function mettiPosa(n, p) {
  n.perno.rotation.set(p.px, 0, p.pz); n.perno.position.y = p.py; n.bacino.position.y = p.by; n.bacino.rotation.set(p.bx, 0, p.bz);
  n.busto.rotation.x = p.tx; n.collo.rotation.x = p.cx;
  n.braccia.forEach((b, i) => { b.spalla.rotation.x = p.sx[i]; b.spalla.rotation.z = p.sz[i]; b.gomito.rotation.x = p.gx[i]; });
  n.gambe.forEach((b, i) => { b.anca.rotation.x = p.ax[i]; b.ginocchio.rotation.x = p.kx[i]; });
}
function leggiPosa(n) {
  return { px: n.perno.rotation.x, pz: n.perno.rotation.z, py: n.perno.position.y, by: n.bacino.position.y, bx: n.bacino.rotation.x, bz: n.bacino.rotation.z, tx: n.busto.rotation.x, cx: n.collo.rotation.x, sx: n.braccia.map(b => b.spalla.rotation.x), sz: n.braccia.map(b => b.spalla.rotation.z), gx: n.braccia.map(b => b.gomito.rotation.x), ax: n.gambe.map(b => b.anca.rotation.x), kx: n.gambe.map(b => b.ginocchio.rotation.x) };
}
function mescola(a, b, k) {
  const l = (x, y) => x + (y - x) * k, o = {};
  for (const key in a) o[key] = Array.isArray(a[key]) ? a[key].map((v, i) => l(v, b[key][i])) : l(a[key], b[key]);
  return o;
}
/* un corpo morto, in posa, per le cataste */
export function cadavere(seed, posa, opt = {}) {
  const n = margherita(seed, { appassita: true, ombre: opt.ombre });
  const p = JSON.parse(JSON.stringify(POSE[posa] || POSE.prono)), r = rng(seed);
  p.sx = p.sx.map(v => v + (r() - 0.5) * 1.2); p.ax = p.ax.map(v => v + (r() - 0.5) * 0.6); p.kx = p.kx.map(v => Math.max(0, v + (r() - 0.5) * 0.8)); p.cx += (r() - 0.5) * 1.2;
  mettiPosa(n, p); n.fiore.rotation.set((r() - 0.5) * 1.5, (r() - 0.5), r() * 6);
  return n;
}
/* il passeggino: vecchio, la capote strappata, e dentro una margherita piccola che spunta */
export function passeggino(seed) {
  const r = rng(seed), g = new THREE.Group();
  const stoffa = new THREE.MeshStandardMaterial({ color: [0x2a2622, 0x3a2a2a, 0x22262a][seed % 3], roughness: 0.95, side: THREE.DoubleSide });
  const metallo = new THREE.MeshStandardMaterial({ color: 0x8a8a86, metalness: 0.8, roughness: 0.45 });
  const cesta = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stoffa); cesta.scale.set(1, 0.7, 1.4); cesta.position.y = 0.72; g.add(cesta);
  const bordo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 6, 24), metallo); bordo.rotation.x = Math.PI / 2; bordo.scale.set(1, 1.4, 1); bordo.position.y = 0.72; g.add(bordo);
  const capote = new THREE.Mesh(new THREE.SphereGeometry(0.33, 16, 10, Math.PI * 0.05, Math.PI * 0.9, 0, Math.PI / 2), stoffa); capote.rotation.set(-0.3, Math.PI / 2, 0); capote.position.set(0, 0.72, -0.2); g.add(capote);
  [[-0.25, 0.35], [0.25, 0.35], [-0.25, -0.38], [0.25, -0.38]].forEach(([x, z], i) => {
    const ru = new THREE.Group(); ru.position.set(x, 0.24, z); ru.rotation.y = Math.PI / 2; g.add(ru);
    ru.add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 28), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.8 })));
    for (let k = 0; k < 8; k++) { const raggio = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.42, 4), metallo); raggio.rotation.z = k / 8 * Math.PI; ru.add(raggio); }
    if (i === 3) ru.rotation.x = 0.3;   // una ruota storta
  });
  [-1, 1].forEach(k => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), metallo); t.position.set(k * 0.22, 0.55, 0); t.rotation.x = Math.PI / 2; g.add(t); const sb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 6), metallo); sb.position.set(k * 0.22, 0.86, 0.62); sb.rotation.x = -0.75; g.add(sb); });
  const manico = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.7 })); manico.rotation.z = Math.PI / 2; manico.position.set(0, 1.08, 0.84); g.add(manico);
  // dentro: una margherita piccola che guarda fuori
  const R = risorse(), fio = new THREE.Group(); fio.position.set(0, 0.88, 0.05); g.add(fio);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.015, 0.2, 6), R.steloM); st.position.y = -0.05; fio.add(st);
  const fi = new THREE.Group(); fi.position.y = 0.06; fi.rotation.x = -0.3; fio.add(fi);
  const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), R.discoM); d.rotation.x = Math.PI / 2; fi.add(d);
  const pt = new THREE.Mesh(corolla(R, seed + 1, false), R.petaloM); pt.scale.setScalar(0.4); fi.add(pt);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData = { fio: fi };
  return g;
}

/* ======================= GLI EFFETTI: sangue, pezzi, petali ======================= */
export function effetti(g, hi) {
  SC = hi ? 1 : 0.5;
  const NP = hi ? 1400 : 600, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pVita = new Float32Array(NP), pTerra = new Float32Array(NP);
  for (let i = 0; i < NP; i++) pPos[i * 3 + 1] = -999;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const gocC = cv(32, 32), gf = gocC.getContext('2d'); gf.fillStyle = '#fff'; gf.beginPath(); gf.arc(16, 16, 14, 0, 7); gf.fill();
  const punti = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.045, vertexColors: true, map: toTex(gocC), alphaTest: 0.5 })); punti.frustumCulled = false; punti.raycast = () => { }; g.add(punti);
  let pN = 0;
  const E = {};
  let terraY = () => 0;
  E.terra = f => { terraY = f; };
  E.emetti = (pos, dir, n, vel, col, spread = 0.6) => {
    for (let k = 0; k < n; k++) {
      const i = pN; pN = (pN + 1) % NP;
      pPos[i * 3] = pos.x; pPos[i * 3 + 1] = pos.y; pPos[i * 3 + 2] = pos.z;
      const v = vel * (0.35 + Math.random() * 0.9);
      pVel[i * 3] = (dir.x + (Math.random() - 0.5) * spread) * v; pVel[i * 3 + 1] = (dir.y + (Math.random() - 0.3) * spread) * v; pVel[i * 3 + 2] = (dir.z + (Math.random() - 0.5) * spread) * v;
      const c = col[(Math.random() * col.length) | 0]; pCol[i * 3] = c[0]; pCol[i * 3 + 1] = c[1]; pCol[i * 3 + 2] = c[2];
      pVita[i] = 1.4 + Math.random() * 1.4; pTerra[i] = terraY(pos.x, pos.z);
    }
  };
  // le chiazze per terra
  const macchia = (seed, col) => { const r = rng(seed), c = cv(256, 256), f = c.getContext('2d'); f.fillStyle = col; torn(f, r, 128, 128, 60, 52, 0.55, 40); f.fill(); f.fillStyle = 'rgba(255,255,255,.08)'; torn(f, r, 110, 112, 30, 16, 0.6, 20); f.fill(); f.fillStyle = col; for (let i = 0; i < 22; i++) { const a = r() * 6.28, d = 60 + r() * 60; f.beginPath(); f.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + r() * 8, 0, 7); f.fill(); } return toTex(c); };
  const mM = [macchia(3660, '#3a0204'), macchia(3661, '#1e0102')].map(t => new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.12, metalness: 0.25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const chiazze = []; let cN = 0;
  for (let i = 0; i < (hi ? 90 : 45); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mM[i % 2]); m.rotation.x = -Math.PI / 2; m.visible = false; m.raycast = () => { }; g.add(m); chiazze.push(m); }
  E.chiazza = (x, z, sz) => { const m = chiazze[cN]; cN = (cN + 1) % chiazze.length; m.visible = true; m.position.set(x, terraY(x, z) + 0.012 + cN * 0.0001, z); m.rotation.z = Math.random() * 6.28; m.scale.setScalar(0.01); m.userData.sz = sz; m.userData.t = 0; };
  // i pezzi che volano
  const pezzi = [];
  E.getta = (obj, dir, piccolo) => { g.attach(obj); pezzi.push({ o: obj, v: new THREE.Vector3(dir.x * 4 + (Math.random() - 0.5) * 2, 2 + Math.random() * 2.5, dir.z * 4 + (Math.random() - 0.5) * 2), w: new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12), fermo: false, piccolo }); };
  E.lancia = (obj, v, w, piccolo) => { pezzi.push({ o: obj, v, w, fermo: false, piccolo }); };
  // i petali veri, che volteggiano
  const R = risorse(), NPet = hi ? 120 : 50, petMesh = new THREE.InstancedMesh(R.petGeo, R.petaloM, NPet); petMesh.frustumCulled = false; petMesh.raycast = () => { };
  const pet = []; const Mx = new THREE.Matrix4(), Px = new THREE.Vector3(), Ex = new THREE.Euler(), Sx = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < NPet; i++) { pet.push({ p: new THREE.Vector3(0, -999, 0), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), vita: 0 }); Mx.makeTranslation(0, -999, 0); petMesh.setMatrixAt(i, Mx); }
  g.add(petMesh); let petN = 0;
  E.petali = (pos, dir, n) => { for (let k = 0; k < n; k++) { const q = pet[petN]; petN = (petN + 1) % NPet; q.p.copy(pos); q.v.set(dir.x * 3 + (Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, dir.z * 3 + (Math.random() - 0.5) * 4); q.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.w.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9); q.vita = 14; } };
  const zampilli = [];
  E.pulisci = () => { chiazze.forEach(m => { m.visible = false; }); for (const p of pezzi) p.o.parent && p.o.parent.remove(p.o); pezzi.length = 0; pPos.fill(-999); pVita.fill(0); };
  E.zampillo = (padre, pos, t, dir) => zampilli.push({ padre, pos, t, t0: t, dir });
  const tmp = new THREE.Vector3(), su = new THREE.Vector3();
  E.update = (dt) => {
    for (let i = 0; i < NP; i++) {
      if (pVita[i] <= 0) continue;
      pVita[i] -= dt; const j = i * 3;
      if (pPos[j + 1] > pTerra[i] + 0.015) {
        pVel[j + 1] -= 9.8 * dt; pPos[j] += pVel[j] * dt; pPos[j + 1] += pVel[j + 1] * dt; pPos[j + 2] += pVel[j + 2] * dt;
        if (pPos[j + 1] <= pTerra[i] + 0.015) { pPos[j + 1] = pTerra[i] + 0.015; if (pCol[j] > 0.15 && pCol[j + 1] < 0.1 && Math.random() < 0.035) E.chiazza(pPos[j], pPos[j + 2], 0.12 + Math.random() * 0.25); }
      }
      if (pVita[i] <= 0) pPos[j + 1] = -999;
    }
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
    for (let i = zampilli.length - 1; i >= 0; i--) {
      const z = zampilli[i]; z.t -= dt;
      if (z.t <= 0 || !z.padre.parent) { zampilli.splice(i, 1); continue; }
      z.padre.localToWorld(tmp.copy(z.pos)); g.worldToLocal(tmp);
      const forza = z.t / z.t0, batt = 0.5 + 0.5 * Math.sin(z.t * 14);   // a fiotti, come il cuore
      su.set(Math.random() - 0.5, 0.9, Math.random() - 0.5);
      if (Math.random() < forza * batt + 0.1) E.emetti(tmp, su, 2, 2.2 * forza * batt + 0.3, COLORI.ROSSO, 0.45);
    }
    pezzi.forEach(p => {
      if (p.fermo) return;
      p.v.y -= 9.8 * dt; p.o.position.addScaledVector(p.v, dt);
      p.o.rotation.x += p.w.x * dt; p.o.rotation.y += p.w.y * dt; p.o.rotation.z += p.w.z * dt;
      const terra = terraY(p.o.position.x, p.o.position.z) + (p.piccolo ? 0.012 : 0.06);
      if (p.o.position.y < terra) {
        p.o.position.y = terra; p.v.y *= -0.32; p.v.x *= 0.55; p.v.z *= 0.55; p.w.multiplyScalar(0.45);
        if (!p.piccolo && Math.abs(p.v.y) > 0.4) E.chiazza(p.o.position.x, p.o.position.z, 0.3 + Math.random() * 0.3);
        if (Math.abs(p.v.y) < 0.3) { p.fermo = true; if (!p.piccolo) { p.o.rotation.x = Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); } }
      }
    });
    while (pezzi.length > 70) { const p = pezzi.shift(); if (p.o.parent) p.o.parent.remove(p.o); }
    chiazze.forEach(m => { if (!m.visible || m.userData.t > 1) return; m.userData.t += dt * 0.6; const s = m.userData.sz * Math.sqrt(Math.min(1, m.userData.t)); m.scale.set(s, s, 1); });
    for (let i = 0; i < NPet; i++) {
      const q = pet[i]; if (q.vita <= 0) continue; q.vita -= dt;
      const tY = terraY(q.p.x, q.p.z) + 0.01;
      if (q.p.y > tY) { q.v.y = Math.max(q.v.y - 4 * dt, -0.7); q.v.x *= 1 - dt * 0.8; q.v.z *= 1 - dt * 0.8; q.p.addScaledVector(q.v, dt); q.p.x += Math.sin(q.vita * 3 + i) * dt * 0.4; q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; q.r.z += q.w.z * dt; if (q.p.y < tY) { q.p.y = tY; q.r.x = -Math.PI / 2; q.r.y = 0; } }
      Ex.copy(q.r); Qt.setFromEuler(Ex); Mx.compose(q.vita > 0 ? q.p : Px.set(0, -999, 0), Qt, Sx); petMesh.setMatrixAt(i, Mx);
    }
    petMesh.instanceMatrix.needsUpdate = true;
  };
  return E;
}

/* ======================= L'ARMERIA: tre armi, una sola per tutto il sito ======================= */
/* il fucile a pompa (2 colpi, pompata, ricarica), la pistola (8 colpi, caricatore), la katana
   (taglia gli arti di netto). Si prendono dalla parete del bunker; si cambia con 1 2 3, la rotella,
   o il tasto ARMA sul telefono. */
export function armeria(ctx) {
  if (ctx.__armeria) return ctx.__armeria;
  const hi = ctx.quality.high;
  SC = hi ? 1 : 0.5;
  const A = { armi: { fucile: { presa: false, colpi: 2, max: 2 }, pistola: { presa: false, colpi: 8, max: 8 }, katana: { presa: false } }, arma: null, stato: 'pronta', t: 0, rinculo: 0, bob: 0, ultimoDanno: -99, vita: 100, morto: 0, stanza: null, visibile: false, inseriti: 0, cambio: 0 };
  Object.defineProperty(A, 'presa', { get: () => !!A.arma });
  Object.defineProperty(A, 'colpi', { get: () => A.arma && A.armi[A.arma].colpi != null ? A.armi[A.arma].colpi : 0, set: v => { if (A.arma && A.armi[A.arma].colpi != null) A.armi[A.arma].colpi = v; } });
  ctx.__armeria = A;
  const tmp = new THREE.Vector3(), avanti = new THREE.Vector3(), orig = new THREE.Vector3(), q = new THREE.Quaternion();
  const acc = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, metalness: 0.9, roughness: 0.3 });
  const brunito = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.95, roughness: 0.2 });
  const filo = (m, k) => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float fr=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);totalEmissiveRadiance+=vec3(.030,.032,.036)*' + k.toFixed(2) + '*(.12+pow(fr,2.4));}'); }; m.customProgramCacheKey = () => 'filo' + k; };   // un filo di luce sui bordi: nelle stanze buie l'arma non e' una macchia nera
  filo(acc, 1); filo(brunito, 1.25);
  const legnoC = cv(256, 64), lf = legnoC.getContext('2d'); lf.fillStyle = '#4a240e'; lf.fillRect(0, 0, 256, 64); { const lr = rng(55); for (let i = 0; i < 40; i++) { lf.strokeStyle = `rgba(${90 + lr() * 40 | 0},${40 + lr() * 20 | 0},16,.5)`; lf.lineWidth = 1 + lr() * 2; lf.beginPath(); const y = lr() * 64; lf.moveTo(0, y); lf.bezierCurveTo(80, y + (lr() - 0.5) * 10, 170, y + (lr() - 0.5) * 10, 256, y); lf.stroke(); } }
  const legno = new THREE.MeshStandardMaterial({ map: toTex(legnoC), roughness: 0.42 });
  // il guanto: cuoio nero consumato, con la grana, le pieghe e le cuciture (la luce disegna le dita e le nocche)
  const cuoioC = Object.assign(document.createElement('canvas'),{width:256*SC,height:256*SC}), cf = cuoioC.getContext('2d');
  cf.scale(SC,SC);
  {
    const cr = rng(912); cf.fillStyle = '#3a3330'; cf.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const v = 40 + cr() * 34 | 0; cf.fillStyle = `rgba(${v},${v - 6},${v - 10},.5)`; cf.fillRect(cr() * 256, cr() * 256, 1 + cr() * 2, 1 + cr() * 2); }
    for (let i = 0; i < 26; i++) { cf.strokeStyle = `rgba(10,8,6,${0.25 + cr() * 0.3})`; cf.lineWidth = 0.6 + cr() * 1.2; cf.beginPath(); const x = cr() * 256, y = cr() * 256; cf.moveTo(x, y); cf.quadraticCurveTo(x + (cr() - 0.5) * 40, y + (cr() - 0.5) * 12, x + (cr() - 0.5) * 70, y + (cr() - 0.5) * 20); cf.stroke(); }
    cf.strokeStyle = 'rgba(150,140,124,.55)'; cf.lineWidth = 1.4; cf.setLineDash([4, 3]); for (const x of [64, 192]) { cf.beginPath(); cf.moveTo(x, 0); cf.lineTo(x, 256); cf.stroke(); } cf.setLineDash([]);
    for (let i = 0; i < 60; i++) { cf.fillStyle = `rgba(200,190,170,${cr() * 0.08})`; cf.beginPath(); cf.arc(cr() * 256, cr() * 256, 3 + cr() * 10, 0, 7); cf.fill(); }
  }
  const cuoioT = toTex(cuoioC); cuoioT.wrapS = cuoioT.wrapT = THREE.RepeatWrapping;
  const guantoM = new THREE.MeshStandardMaterial({ color: 0x756257, emissive: 0x140e0b, map: cuoioT, bumpMap: cuoioT, bumpScale: 0.006, roughness: 0.5, metalness: 0.05 });

  /* ---- il fucile a pompa ---- */
  // il legno: anelli cuciti [y, z, mezza altezza, mezza larghezza, inclinazione]
  const loft = (an, n = 18) => { const p = [], uv = [], ix = []; an.forEach(([y, z, h, w, in_ = 0], j) => { for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), X = Math.sign(c) * Math.pow(Math.abs(c), .74) * w, Y1 = Math.sign(q) * Math.pow(Math.abs(q), .74) * h; p.push(X, y + Y1 * Math.cos(in_), z + Y1 * Math.sin(in_)); uv.push(j * .28, i / n); } }); for (let j = 0; j < an.length - 1; j++) for (let i = 0; i < n; i++) { const a2 = j * (n + 1) + i, b2 = a2 + n + 1; ix.push(a2, b2, a2 + 1, a2 + 1, b2, b2 + 1); } const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setIndex(ix); g2.computeVertexNormals(); return new THREE.Mesh(g2, legno); };
  /* un grilletto e la sua guardia */
  const scatto = (gr, y, z, r = .021) => { const g = new THREE.Mesh(new THREE.TorusGeometry(r, .0030, 8, 20, Math.PI), acc); g.rotation.set(0, Math.PI / 2, Math.PI); g.position.set(0, y + .010, z + .002); gr.add(g); const t = new THREE.Mesh(new RoundedBoxGeometry(.006, .026, .006, 2, .002), new THREE.MeshStandardMaterial({ color: 0x8a8680, metalness: 1, roughness: .25 })); t.position.set(0, y, z); t.rotation.x = .28; gr.add(t); };
  function fucile() {
    const gr = new THREE.Group();
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.64, 20), brunito); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.032, -0.43); gr.add(canna);
    const bocca = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.004, 8, 20), brunito); bocca.position.set(0, 0.032, -0.75); gr.add(bocca);
    const foro = new THREE.Mesh(new THREE.CircleGeometry(0.0125, 14), new THREE.MeshBasicMaterial({ color: 0x000000 })); foro.position.set(0, 0.032, -0.749); foro.rotation.y = Math.PI; gr.add(foro);
    const serb = new THREE.Mesh(new THREE.CylinderGeometry(0.0155, 0.0155, 0.52, 16), acc); serb.rotation.x = Math.PI / 2; serb.position.set(0, -0.004, -0.38); gr.add(serb);
    const tappo = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.03, 16), brunito); tappo.rotation.x = Math.PI / 2; tappo.position.set(0, -0.004, -0.645); gr.add(tappo);
    const bindella = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.006, 0.6), acc); bindella.position.set(0, 0.053, -0.42); gr.add(bindella);
    const mirino = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xe8d8a0, metalness: 0.6, emissive: 0x302810 })); mirino.position.set(0, 0.06, -0.73); gr.add(mirino);
    const pompa = new THREE.Group(); pompa.position.set(0, -0.004, -0.37); gr.add(pompa);
    pompa.add(new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.052, 0.21, 4, 0.016), legno));
    for (let i = 0; i < 9; i++) { const sc2 = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.003, 0.004), acc); sc2.position.set(0, (i % 2 ? 0.012 : -0.012), -0.08 + i * 0.02); pompa.add(sc2); }
    const binari = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.18), acc); binari.position.set(0, -0.02, 0.15); pompa.add(binari);
    const cass = new THREE.Mesh(new RoundedBoxGeometry(0.058, 0.088, 0.27, 4, 0.008), acc); cass.position.set(0, 0.012, -0.035); gr.add(cass);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.085), brunito); fin.position.set(0.002, 0.026, -0.045); gr.add(fin);
    const otturatore = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.022, 0.07), new THREE.MeshStandardMaterial({ color: 0xa8a8a8, metalness: 1, roughness: 0.15 })); otturatore.position.set(0.031, 0.026, -0.045); gr.add(otturatore);
    const boccaC = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.07), new THREE.MeshBasicMaterial({ color: 0x050505 })); boccaC.position.set(0, -0.033, -0.05); gr.add(boccaC);
    // la cassa non e' una scatola: guancia incassata, perni, viti, la sella dietro, la tacca di mira e la slitta zigrinata
    { const pz = (ge, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); gr.add(o); return o; }, usato = new THREE.MeshStandardMaterial({ color: 0x5c5a56, metalness: .9, roughness: .42 }); filo(usato, 1);
      for (const q of [-1, 1]) { pz(new RoundedBoxGeometry(.003, .034, .205, 2, .0014), brunito, q * .0292, -.008, -.040); for (const [y, z] of [[-.021, .070], [-.021, -.120], [.034, .084]]) pz(new THREE.CylinderGeometry(.0050, .0050, .003, 12), usato, q * .0300, y, z, 0, Math.PI / 2); pz(new THREE.BoxGeometry(.0012, .0016, .24), usato, q * .0291, .0440, -.036); }
      for (let i = 0; i < 9; i++) pz(new THREE.BoxGeometry(.020, .004, .0045), usato, 0, .0575, -.150 + i * .0125);
      pz(new RoundedBoxGeometry(.050, .050, .050, 4, .016), acc, 0, .014, .096, .42);
      for (const q of [-1, 1]) pz(new THREE.BoxGeometry(.0045, .011, .008), acc, q * .0068, .0620, .070); pz(new THREE.CylinderGeometry(.0038, .0038, .064, 10), usato, 0, -.021, .050, 0, Math.PI / 2); }
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 16, Math.PI), acc); guard.rotation.set(0, Math.PI / 2, Math.PI); guard.position.set(0, -0.038, 0.035); gr.add(guard);
    const grill = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.032, 0.008), new THREE.MeshStandardMaterial({ color: 0xa8a8a8, metalness: 1, roughness: 0.2 })); grill.position.set(0, -0.045, 0.035); grill.rotation.x = 0.3; gr.add(grill);
    /* il legno: l'impugnatura scende inclinata, il calcio parte alto dalla cassa e si allarga alla spalla (anelli cuciti) */
    gr.add(loft([[.010, .085, .036, .025], [.004, .125, .030, .022], [-.002, .165, .025, .0195], [-.008, .205, .027, .0195], [-.020, .245, .036, .021], [-.034, .295, .047, .023], [-.045, .350, .055, .0245], [-.052, .405, .060, .0250], [-.053, .418, .058, .0235]]));
    { const P = [], G = [[-.022, .086, .032, .022], [-.045, .096, .030, .0205], [-.072, .107, .0275, .0195], [-.100, .119, .0275, .0195], [-.124, .130, .031, .0215], [-.136, .1355, .030, .0205], [-.139, .137, .001, .001]]; const g3 = loft(G.map(([y, z, h, w]) => [y, z, h, w, Math.PI / 2 - .10])); gr.add(g3); }
    for (const [y, z] of [[-.058, .1015], [-.115, .127]]) { const v2 = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .043, 10), brunito); v2.rotation.z = Math.PI / 2; v2.position.set(0, y, z); gr.add(v2); }
    const calcioP = new THREE.Mesh(new RoundedBoxGeometry(0.047, 0.118, 0.022, 3, 0.009), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 })); calcioP.position.set(0, -0.053, 0.428); gr.add(calcioP);
    gr.userData = { pompa, otturatore, bocca: new THREE.Vector3(0, 0.032, -0.8) };
    return gr;
  }
  /* ---- la pistola: carrello, fusto, impugnatura inclinata, il caricatore che esce ---- */
  function pistola() {
    const gr = new THREE.Group();
    const fusto = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.03, 0.17, 3, 0.006), acc); fusto.position.set(0, 0, -0.06); gr.add(fusto);
    const carrello = new THREE.Group(); gr.add(carrello);
    const cb = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.034, 0.19, 3, 0.006), brunito); cb.position.set(0, 0.03, -0.065); carrello.add(cb);
    for (let i = 0; i < 6; i++) { const z = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.026, 0.003), acc); z.position.set(0, 0.03, 0.005 + i * 0.006 - 0.03); carrello.add(z); }   // le zigrinature
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.012, 0.035), new THREE.MeshBasicMaterial({ color: 0x050505 })); fin.position.set(0.002, 0.04, -0.06); carrello.add(fin);
    const tacca = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.006), acc); tacca.position.set(0, 0.05, 0.02); carrello.add(tacca);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.008, 0.006), new THREE.MeshStandardMaterial({ color: 0xe8e0c0, emissive: 0x403820 })); mir.position.set(0, 0.05, -0.15); carrello.add(mir);
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.02, 12), brunito); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.03, -0.165); gr.add(canna);
    const imp = new THREE.Group(); imp.position.set(0, -0.015, 0.02); imp.rotation.x = -0.24; gr.add(imp);   // il manico pende verso chi spara
    const gril = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.02, 0.005, 2, 0.002), acc); gril.position.set(0, -0.022, -0.024); gril.rotation.x = 0.25; gr.add(gril);
    const impM = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.11, 0.045, 3, 0.008), new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.7 })); impM.position.y = -0.05; imp.add(impM);
    const caric = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.034), acc); caric.position.set(0, -0.06, 0.002); imp.add(caric);
    const fondello = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, 0.042), brunito); fondello.position.set(0, -0.113, 0); imp.add(fondello);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0028, 8, 22, Math.PI), acc); guard.rotation.set(0, Math.PI / 2, Math.PI); guard.scale.set(1.35, 1.25, 1); guard.position.set(0, -0.014, -0.031); gr.add(guard);
    const cane = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.016, 0.01), brunito); cane.position.set(0, 0.04, 0.035); cane.rotation.x = -0.4; gr.add(cane);
    gr.userData = { carrello, caric, bocca: new THREE.Vector3(0, 0.03, -0.18) };
    return gr;
  }
  /* ---- la katana: lama curva con la linea della tempra, tsuba, tsuka fasciata ---- */
  function katana() {
    const gr = new THREE.Group();
    const lamaS = new THREE.Shape(), Lb = 0.72, cur = 0.025;
    lamaS.moveTo(0, -0.014); for (let i = 1; i <= 20; i++) { const t = i / 20; lamaS.lineTo(t * Lb, -0.014 + cur * t * t - (t > 0.92 ? (t - 0.92) / 0.08 * 0.0 : 0)); }
    lamaS.quadraticCurveTo(Lb + 0.03, cur + 0.002, Lb - 0.01, cur + 0.016);
    for (let i = 20; i >= 0; i--) { const t = i / 20; lamaS.lineTo(t * Lb, 0.014 + cur * t * t); }
    const hc = cv(512, 32), hf = hc.getContext('2d'); const hg = hf.createLinearGradient(0, 0, 0, 32); hg.addColorStop(0, '#9aa0a8'); hg.addColorStop(0.45, '#c8ccd2'); hg.addColorStop(0.55, '#f0f2f4'); hg.addColorStop(1, '#e8eaee'); hf.fillStyle = hg; hf.fillRect(0, 0, 512, 32);
    hf.strokeStyle = 'rgba(255,255,255,.8)'; hf.lineWidth = 2; hf.beginPath(); for (let x = 0; x < 512; x += 8) hf.lineTo(x, 15 + Math.sin(x * 0.12) * 3 + Math.sin(x * 0.31) * 1.5); hf.stroke();   // l'hamon
    const lamaG = new THREE.ExtrudeGeometry(lamaS, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }); lamaG.translate(0, 0, -0.002);
    const lama = new THREE.Mesh(lamaG, new THREE.MeshPhysicalMaterial({ map: toTex(hc), metalness: 0.55, roughness: 0.18, clearcoat: 1, emissive: 0x3a4048, emissiveIntensity: 0.6 })); lama.rotation.y = Math.PI / 2; lama.rotation.z = Math.PI / 2; lama.position.y = 0.04; gr.add(lama);
    const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.034), new THREE.MeshStandardMaterial({ color: 0xb8902a, metalness: 0.9, roughness: 0.3 })); habaki.position.y = 0.055; gr.add(habaki);
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 24), new THREE.MeshStandardMaterial({ color: 0x1a1a18, metalness: 0.8, roughness: 0.5 })); tsuba.position.y = 0.035; tsuba.scale.z = 0.8; gr.add(tsuba);
    const tc = cv(64, 256), tf = tc.getContext('2d'); tf.fillStyle = '#e8e0d0'; tf.fillRect(0, 0, 64, 256); tf.fillStyle = '#141414'; for (let y = -32; y < 256; y += 32) { tf.beginPath(); tf.moveTo(0, y); tf.lineTo(32, y + 16); tf.lineTo(64, y); tf.lineTo(64, y + 14); tf.lineTo(32, y + 30); tf.lineTo(0, y + 14); tf.fill(); }
    const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.017, 0.26, 12), new THREE.MeshStandardMaterial({ map: toTex(tc), roughness: 0.8 })); tsuka.scale.z = 0.75; tsuka.position.y = -0.1; gr.add(tsuka);
    const kashira = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1a1a18, metalness: 0.8 })); kashira.scale.set(1, 0.6, 0.75); kashira.position.y = -0.235; gr.add(kashira);
    // la scia del fendente
    const sciaC = cv(256, 64), sf = sciaC.getContext('2d'); const sg = sf.createLinearGradient(0, 0, 256, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(230,240,255,.55)'); sf.fillStyle = sg; sf.fillRect(0, 0, 256, 64);
    gr.userData = { lama, sciaT: toTex(sciaC), punta: new THREE.Vector3(0, 0.78, 0) };
    return gr;
  }
  /* ---- il revolver: il tamburo che gira, la canna lunga, il calcio di legno ---- */
  function revolver() {
    const gr = new THREE.Group();
    const telaio = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.05, 0.09, 3, 0.006), brunito); telaio.position.set(0, 0.022, -0.04); gr.add(telaio);
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.17, 14), brunito); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.034, -0.165); gr.add(canna);
    const sotto = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.15), acc); sotto.position.set(0, 0.02, -0.16); gr.add(sotto);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.01, 0.012), acc); mir.position.set(0, 0.046, -0.24); gr.add(mir);
    const tamburo = new THREE.Group(); tamburo.position.set(0, 0.024, -0.045); gr.add(tamburo);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.042, 18), acc); tb.rotation.x = Math.PI / 2; tamburo.add(tb);
    for (let i = 0; i < 6; i++) { const sc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.043, 6), new THREE.MeshBasicMaterial({ color: 0x060606 })); const a = i / 6 * Math.PI * 2; sc2.rotation.x = Math.PI / 2; sc2.position.set(Math.cos(a) * 0.021, Math.sin(a) * 0.021, 0); tamburo.add(sc2); }
    const cane = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.02, 0.012), brunito); cane.position.set(0, 0.05, 0.008); cane.rotation.x = -0.5; gr.add(cane);
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0035, 6, 14, Math.PI), acc); guard.rotation.set(0, Math.PI / 2, Math.PI); guard.scale.set(1.4, 1.3, 1); guard.position.set(0, -0.003, -0.033);
    const gril = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.02, 0.005, 2, 0.002), acc); gril.position.set(0, -0.011, -0.026); gril.rotation.x = 0.25; gr.add(gril); gr.add(guard);
    const imp = new THREE.Group(); imp.position.set(0, -0.004, 0.018); imp.rotation.x = -0.24; gr.add(imp);
    const impM = new THREE.Mesh(new RoundedBoxGeometry(0.028, 0.105, 0.042, 3, 0.012), legno); impM.position.y = -0.05; imp.add(impM);
    gr.userData = { tamburo, cane, bocca: new THREE.Vector3(0, 0.034, -0.26) };
    return gr;
  }
  /* ---- il piccone: il manico lungo di legno, la testa di ferro arrugginita a due punte ---- */
  /* ---- il piccone: la testa di ferro forgiato, curva, con una punta lunga e una penna piatta; il manico di frassino
     un po' storto, l'impugnatura fasciata di cuoio, il cuneo che tiene la testa ---- */
  function piccone() {
    const gr = new THREE.Group();
    const ferroP = new THREE.MeshStandardMaterial({ color: 0x3e3a36, metalness: 0.85, roughness: 0.48 }), taglioM = new THREE.MeshStandardMaterial({ color: 0xa8a8ac, metalness: 0.95, roughness: 0.22 });
    const cuoioM = new THREE.MeshStandardMaterial({ color: 0x3a2416, roughness: 0.82 });
    // il manico: si allarga verso la testa
    const manico = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.016, 0.8, 12), legno); manico.position.y = 0.2; manico.rotation.z = 0.015; gr.add(manico);
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.004, 5, 14), cuoioM); f.rotation.x = Math.PI / 2 + (i % 2 ? 0.25 : -0.25); f.position.y = -0.14 + i * 0.022; gr.add(f); }   // la fascia di cuoio
    const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), cuoioM); pomo.scale.y = 0.6; pomo.position.y = -0.2; gr.add(pomo);
    // la testa: un arco di ferro, piu' spesso al centro, che si assottiglia nelle due punte
    const testa = new THREE.Group(); testa.position.y = 0.6; gr.add(testa);
    const occhio = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.07, 0.05, 2, 0.008), ferroP); testa.add(occhio);
    const cuneo = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.02, 0.03), legno); cuneo.position.y = 0.04; testa.add(cuneo);
    const ramo = (lato, lungo, piatta) => {
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(lato * (0.025 + t * lungo), -t * t * 0.07, 0)); }
      const curva = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curva, 16, 0.02, 8, false);
      const pos = geo.attributes.position, v = new THREE.Vector3(), n = pos.count, giri = 9;
      for (let q = 0; q < n; q++) { const t = Math.floor(q / giri) / 16, c = curva.getPointAt(Math.min(1, t)); v.set(pos.getX(q), pos.getY(q), pos.getZ(q)).sub(c); const k = (1 - t * 0.85); v.multiplyScalar(k); if (piatta) v.z *= 1 + t * 1.6, v.y *= 1 - t * 0.6; v.add(c); pos.setXYZ(q, v.x, v.y, v.z); }
      geo.computeVertexNormals(); const m = new THREE.Mesh(geo, ferroP); testa.add(m);
      const punta = new THREE.Mesh(new THREE.ConeGeometry(piatta ? 0.012 : 0.006, 0.03, 6), taglioM); const fine = curva.getPointAt(1), tg = curva.getTangentAt(1); punta.position.copy(fine).addScaledVector(tg, 0.012); punta.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); if (piatta) punta.scale.set(2.4, 1, 0.5); testa.add(punta);
    };
    ramo(1, 0.27, false); ramo(-1, 0.2, true);
    gr.userData = { punta: new THREE.Vector3(0.3, 0.55, 0) };
    return gr;
  }
  const plasticaN = new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.55 });
  /* ---- il mitra: corpo squadrato, caricatore lungo, calcio di filo, la maniglia d'armamento ---- */
  function mitra() {
    const gr = new THREE.Group();
    const corpo = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.07, 0.32, 3, 0.008), acc); corpo.position.set(0, 0.012, -0.1); gr.add(corpo);
    const coper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.26), brunito); coper.position.set(0, 0.052, -0.11); gr.add(coper);
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.14, 12), brunito); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.024, -0.33); gr.add(canna);
    const manic = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.13, 14), acc); manic.rotation.x = Math.PI / 2; manic.position.set(0, 0.024, -0.3); gr.add(manic);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.005, 8), new THREE.MeshBasicMaterial({ color: 0x050505 })); f.position.set(0.0195, 0.024, -0.25 - i * 0.022); f.rotation.y = Math.PI / 2; gr.add(f); }
    const caric = new THREE.Group(); caric.position.set(0, -0.025, -0.09); gr.add(caric);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.12, 0.045), acc); c1.position.y = -0.06; caric.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.1, 0.045), acc); c2.position.set(0, -0.15, -0.012); c2.rotation.x = 0.22; caric.add(c2);
    const imp = new THREE.Group(); imp.position.set(0, -0.022, 0.039); imp.rotation.x = -0.32; gr.add(imp);
    const impM = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.11, 0.045, 3, 0.01), plasticaN); impM.position.y = -0.05; imp.add(impM);
    scatto(gr, -.036, -.016);
    const anter = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.075, 0.035, 2, 0.008), plasticaN); anter.position.set(0, -0.05, -0.24); gr.add(anter);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6), acc); f.rotation.x = Math.PI / 2; f.position.set(s * 0.016, 0.0, 0.17); gr.add(f); }
    const piastra = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.012), acc); piastra.position.set(0, -0.02, 0.29); gr.add(piastra);
    const otturatore = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.03), new THREE.MeshStandardMaterial({ color: 0xa8a8a8, metalness: 1, roughness: 0.2 })); otturatore.position.set(0.03, 0.03, -0.06); gr.add(otturatore);
    const tacca = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.008), acc); tacca.position.set(0, 0.066, 0.01); gr.add(tacca);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.018, 0.006), acc); mir.position.set(0, 0.066, -0.23); gr.add(mir);
    gr.userData = { caric, otturatore, ot0: -0.06, bocca: new THREE.Vector3(0, 0.024, -0.41) };
    return gr;
  }
  /* ---- la carabina: canna lunga, il cannocchiale, l'otturatore girevole, il calcio di legno ---- */
  function carabina() {
    const gr = new THREE.Group();
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.013, 0.62, 16), brunito); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.03, -0.47); gr.add(canna);
    const freno = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 12), acc); freno.rotation.x = Math.PI / 2; freno.position.set(0, 0.03, -0.79); gr.add(freno);
    const cass = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.05, 0.22, 3, 0.008), acc); cass.position.set(0, 0.028, -0.07); gr.add(cass);
    const legnoF = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.05, 0.42, 3, 0.012), legno); legnoF.position.set(0, 0.0, -0.32); gr.add(legnoF);
    /* il calcio vero: il polso stretto dietro la cassa, l'impugnatura che scende all'indietro, la guancia, la spalla */
    gr.add(loft([[.014, .020, .024, .0215], [.010, .050, .025, .0205], [.002, .085, .0225, .0185], [-.004, .125, .0245, .0190], [-.006, .175, .031, .0215], [-.013, .235, .042, .0235], [-.019, .300, .050, .0245], [-.023, .352, .053, .0245], [-.023, .362, .051, .0230]]));
    gr.add(loft([[-.004, .026, .032, .0215], [-.027, .036, .030, .0200], [-.054, .047, .0275, .0190], [-.082, .059, .0275, .0190], [-.106, .070, .031, .0210], [-.118, .0755, .030, .0200], [-.121, .077, .001, .001]].map(([y, z, h, w]) => [y, z, h, w, Math.PI / 2 - .10])));
    const calcioP = new THREE.Mesh(new RoundedBoxGeometry(0.048, 0.108, 0.022, 3, 0.008), plasticaN); calcioP.position.set(0, -0.023, 0.371); gr.add(calcioP);
    scatto(gr, -.026, -.026);
    // il cannocchiale
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 16), plasticaN); tubo.rotation.x = Math.PI / 2; tubo.position.set(0, 0.085, -0.08); gr.add(tubo);
    for (const [z, rr] of [[-0.215, 0.024], [0.055, 0.021]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 0.8, 0.05, 16), plasticaN); c.rotation.x = Math.PI / 2; c.position.set(0, 0.085, z); gr.add(c); }
    const lente = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), new THREE.MeshStandardMaterial({ color: 0x203048, metalness: 0.9, roughness: 0.05, emissive: 0x081020 })); lente.position.set(0, 0.085, -0.241); lente.rotation.y = Math.PI; gr.add(lente);
    for (const z of [-0.12, -0.02]) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.016), acc); a.position.set(0, 0.06, z); gr.add(a); }
    const torretta = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 10), acc); torretta.position.set(0, 0.106, -0.08); gr.add(torretta);
    const otturatore = new THREE.Group(); otturatore.position.set(0.024, 0.035, -0.02); gr.add(otturatore);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0xa8a8a8, metalness: 1, roughness: 0.2 })); ob.rotation.z = Math.PI / 2; ob.position.x = 0.022; otturatore.add(ob);
    const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), acc); pomo.position.x = 0.046; otturatore.add(pomo);
    gr.userData = { otturatore, ot0: -0.02, bocca: new THREE.Vector3(0, 0.03, -0.83) };
    return gr;
  }
  /* ---- la mazza: il manico lungo di frassino, la testa d'acciaio pesante ---- */
  function mazza() {
    const gr = new THREE.Group();
    const manico = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.86, 10), legno); manico.position.y = 0.24; gr.add(manico);
    const testaM = new THREE.MeshStandardMaterial({ color: 0x3a3c40, metalness: 0.85, roughness: 0.4 });
    const testa = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.1, 0.1, 3, 0.012), testaM); testa.position.y = 0.68; gr.add(testa);
    for (const k of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.105, 0.105), new THREE.MeshStandardMaterial({ color: 0x8a8a8e, metalness: 1, roughness: 0.25 })); f.position.set(k * 0.15, 0.68, 0); gr.add(f); }
    const fascia = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0x8a1410, roughness: 0.8 })); fascia.position.y = -0.12; gr.add(fascia);
    gr.userData = { punta: new THREE.Vector3(0.15, 0.68, 0) };
    return gr;
  }
  /* ---- il lanciagranate: canna grossa, il tamburo da sei, due impugnature ---- */
  function lanciagranate() {
    const gr = new THREE.Group();
    const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.32, 18), acc); canna.rotation.x = Math.PI / 2; canna.position.set(0, 0.04, -0.36); gr.add(canna);
    const bocca = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 18), brunito); bocca.position.set(0, 0.04, -0.52); gr.add(bocca);
    const foro = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16), new THREE.MeshBasicMaterial({ color: 0x000000 })); foro.position.set(0, 0.04, -0.519); foro.rotation.y = Math.PI; gr.add(foro);
    const tamburo = new THREE.Group(); tamburo.position.set(0, 0.02, -0.1); gr.add(tamburo);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.16, 18), new THREE.MeshStandardMaterial({ color: 0x3a3a2a, metalness: 0.6, roughness: 0.5 })); tb.rotation.x = Math.PI / 2; tamburo.add(tb);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.161, 10), new THREE.MeshStandardMaterial({ color: 0x6a5a20, metalness: 0.7, roughness: 0.4 })); s.rotation.x = Math.PI / 2; s.position.set(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0); tamburo.add(s); }
    const telaio = new THREE.Mesh(new RoundedBoxGeometry(0.030, 0.022, 0.50, 2, .004), acc); telaio.position.set(0, -0.055, -0.15); gr.add(telaio);
    const imp = new THREE.Group(); imp.position.set(0, -0.05, 0.05); imp.rotation.x = -0.35; gr.add(imp); scatto(gr, -.078, .000);
    const impM = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.11, 0.05, 3, 0.01), plasticaN); impM.position.y = -0.05; imp.add(impM);
    const anter = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.09, 0.04, 2, 0.008), plasticaN); anter.position.set(0, -0.090, -0.375); gr.add(anter);
    const calcio = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.070, 0.27, 3, 0.02), plasticaN); calcio.position.set(0, -0.018, 0.215); gr.add(calcio);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.004), acc); mir.position.set(0, 0.09, -0.2); gr.add(mir);
    gr.userData = { tamburo, bocca: new THREE.Vector3(0, 0.04, -0.55) };
    return gr;
  }
  A.fucile = fucile; A.pistola = pistola; A.katana = katana; A.revolver = revolver; A.piccone = piccone; A.mitra = mitra; A.carabina = carabina; A.mazza = mazza; A.lanciagranate = lanciagranate;
  A.armi.revolver = { presa: false, colpi: 6, max: 6 }; A.armi.piccone = { presa: false };
  A.armi.mitra = { presa: false, colpi: 30, max: 30 }; A.armi.carabina = { presa: false, colpi: 5, max: 5 }; A.armi.lanciagranate = { presa: false, colpi: 6, max: 6 }; A.armi.mazza = { presa: false };
  A.armi.balestra = { presa: false, colpi: 1, max: 1 }; A.armi.lanciafiamme = { presa: false, colpi: 100, max: 100 }; A.armi.occhio = { presa: false, colpi: 60, max: 60 };   // le segrete (armi-nuove.js, arsenale.js)
  const NUOVE = creaArmiNuove({ acc, brunito, legno, plastica: plasticaN }); Object.assign(A, { balestra: NUOVE.balestra, lanciafiamme: NUOVE.lanciafiamme, occhio: NUOVE.occhio });
  const MISCHIA = { katana: true, piccone: true, mazza: true };   // le armi che non sparano: un fendente
  // le armi nuove: quanto dura il rinculo, il giro dell'otturatore, la ricarica
  const GEN = { mitra: { cad: 0.078, ric: 1.6, auto: true }, carabina: { cad: 0.14, ciclo: 0.8, ric: 2.3 }, lanciagranate: { cad: 0.4, ric: 2.7 }, balestra: { cad: 0.16, ric: 1.35 }, lanciafiamme: { cad: 0.045, ric: 2.4, auto: true }, occhio: { cad: 0.075, ric: 2.1, auto: true } };

  /* LA LENTE DELL'ARMA: il mondo si guarda largo (fino a 80 gradi e piu'), e con lo stesso obiettivo le cose vicine si
     stirano: il braccio diventava un tubo lungo mezzo schermo. Come in tutti gli sparatutto, l'arma e le braccia hanno il
     loro obiettivo (FV gradi): si allargano x e y di quanto l'obiettivo del mondo e' piu' largo, ed e' lo stesso disegno */
  const FV = 50, lenteA = new THREE.Group(); lenteA.name = 'lente dell\'arma'; ctx.camera.add(lenteA);
  const vm = new THREE.Group(); vm.name="arma"; lenteA.add(vm); vm.visible = false;
  const modelli = { fucile: fucile(), pistola: pistola(), katana: katana(), revolver: revolver(), piccone: piccone(), mitra: mitra(), carabina: carabina(), mazza: mazza(), lanciagranate: lanciagranate(), balestra: NUOVE.balestra(), lanciafiamme: NUOVE.lanciafiamme(), occhio: NUOVE.occhio() };
  // Le copie sul muro e a terra non ricevono mai braccia.
  const prese = {}, appoggi = {};
  /* [arma, x,y,z della mano (per chi ha il grilletto si trova da sola), inclinazione del manico (meno: scende all'indietro), mezza larghezza, mezza profondita', dove sta il grilletto] */
  for (const [nome, x, y, z, angolo, rx, rz, gr] of [
    
    ['mitra', 0, 0, 0, -.32, .0165, .0235, [0, -.036, -.016]], ['carabina', 0, 0, 0, -.42, .0195, .0275, [0, -.026, -.026]],
    ['lanciagranate', 0, 0, 0, -.35, .0175, .026, [0, -.078, 0]], ['fucile', 0, 0, 0, -.42, .0195, .0275, [0, -.044, .035]],
    ['katana', 0, -.055, 0, 0, .0175, .0145], ['piccone', 0, -.10, 0, 0, .0195, .0195], ['mazza', 0, -.12, 0, 0, .021, .021]
    , ['balestra', 0, 0, 0, -.36, .0185, .027, [0, -.040, .024]], ['lanciafiamme', 0, 0, 0, -.34, .0175, .026, [0, -.038, .012]], ['occhio', 0, 0, 0, -.38, .0195, .024, [0, -.042, .018]]
  ]) {
    let py = y, pz = z; if (gr) { const c = Math.cos(angolo), q = Math.sin(angolo); py = gr[1] - GRILLETTO[1] * c + GRILLETTO[2] * q; pz = gr[2] - GRILLETTO[1] * q - GRILLETTO[2] * c; }   // l'indice e' scolpito: la mano sta dove il dito arriva al grilletto
    const mano = manoArma(modelli[nome], x, py, pz, gr ? 'grilletto' : 'stretta', 1, { rx, rz });
    mano.rotation.x = angolo; prese[nome] = mano;
  }
  /* l'altra mano: sotto la canna per le armi lunghe, sopra le dita della prima per quelle corte */
  for (const [nome, y, z, rs, rf] of [['fucile', 0, 0, .027, .029], ['carabina', 0, -.36, .025, .026], ['balestra', .006, -.255, .021, .021], ['occhio', .004, -.255, .031, .031]]) appoggi[nome] = manoArma(modelli[nome].userData.pompa || modelli[nome], 0, y, z, 'appoggio', 1, { rx: rs, rz: rf });
  for (const [nome, y, z, rx, rz] of [['mitra', -.062, -.24, .0165, .019], ['lanciagranate', -.098, -.375, .0165, .0215], ['lanciafiamme', -.066, -.245, .0165, .0195], ['katana', -.150, 0, .0175, .0145], ['piccone', .06, 0, .0195, .0195], ['mazza', .04, 0, .021, .021]]) appoggi[nome] = manoArma(modelli[nome], 0, y, z, 'stretta', -1, { rx, rz });
  for (const [nome, y, z] of [['pistola', -.015, .02], ['revolver', -.004, .018]]) { prese[nome] = manoPistola(modelli[nome], 0, y, z, 'destra'); appoggi[nome] = manoPistola(modelli[nome], 0, y, z, 'sinistra'); }   // le due mani scolpite
  for (const k in appoggi) appoggi[k].userData.p0 = appoggi[k].position.clone();
  /* dove sta l'arma, visti dagli occhi. MIRINO: a che altezza va quando si mira (la tacca al centro dello schermo) */
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const BASE = { fucile: v3(.150, -.172, -.545), pistola: v3(.128, -.148, -.560), katana: v3(.215, -.205, -.540), revolver: v3(.128, -.148, -.545), piccone: v3(.235, -.290, -.560), mitra: v3(.150, -.168, -.520), carabina: v3(.148, -.176, -.520), mazza: v3(.250, -.330, -.580), lanciagranate: v3(.165, -.190, -.520), balestra: v3(.135, -.165, -.560), lanciafiamme: v3(.165, -.178, -.530), occhio: v3(.160, -.180, -.520) };
  const MIRINO = { pistola: -.060, revolver: -.060, fucile: -.073, mitra: -.058, carabina: -.067, lanciagranate: -.080, balestra: -.070, lanciafiamme: -.105, occhio: -.125 };
  modelli.piccone.rotation.set(-0.25, 0.2, -0.35); modelli.mazza.rotation.set(-0.3, 0.2, -0.4);
  Object.entries(modelli).forEach(([k, m]) => { m.visible = false; vm.add(m); });
  modelli.katana.rotation.set(-0.35, 0.25, -0.45);
  // la cartuccia che entra nella ricarica, il caricatore nuovo della pistola
  const cartuccia = new THREE.Group(); { const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.068, 12), new THREE.MeshStandardMaterial({ color: 0xa8140f, roughness: 0.5 })); cartuccia.add(c1); const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 12), new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.9, roughness: 0.25 })); c2.position.y = -0.034; cartuccia.add(c2); }
  cartuccia.rotation.x = Math.PI / 2; cartuccia.visible = false; modelli.fucile.add(cartuccia);
  // il lampo
  const flC = cv(128, 128), ff = flC.getContext('2d'); const fg = ff.createRadialGradient(64, 64, 2, 64, 64, 64); fg.addColorStop(0, 'rgba(255,250,220,1)'); fg.addColorStop(0.25, 'rgba(255,190,80,.9)'); fg.addColorStop(1, 'rgba(255,90,10,0)'); ff.fillStyle = fg; for (let i = 0; i < 9; i++) { ff.save(); ff.translate(64, 64); ff.rotate(i / 9 * 6.28); ff.beginPath(); ff.moveTo(0, -7); ff.lineTo(62, 0); ff.lineTo(0, 7); ff.fill(); ff.restore(); } ff.beginPath(); ff.arc(64, 64, 26, 0, 7); ff.fill();
  const flM = new THREE.MeshBasicMaterial({ map: toTex(flC), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const lampo = new THREE.Group(); vm.add(lampo);
  [0, 1, 2].forEach(i => { const qd = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), flM); qd.rotation.set(i === 2 ? -Math.PI / 2 : 0, i === 1 ? Math.PI / 2 : 0, 0); if (i === 2) qd.scale.setScalar(0.7); lampo.add(qd); });
  lampo.visible = false;
  // la luce dello sparo sta sulla camera, non nell'arma: se sparisse con l'arma (arma riposta, mani occupate)
  // cambierebbe il numero di luci e la scheda video rifarebbe tutti gli shader: il gioco si pianterebbe
  const luceSparo = new THREE.PointLight(0xffb060, 0, 10, 2); luceSparo.position.set(0.05, -0.08, -0.9); ctx.camera.add(luceSparo); A.luce = luceSparo; A.modelli = modelli;
  // la scia della katana
  const scia = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 24, 1, 0, Math.PI * 0.7), new THREE.MeshBasicMaterial({ map: modelli.katana.userData.sciaT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); scia.position.set(0, 0, -0.45); scia.visible = false; vm.add(scia);
  vm.traverse(o => { if (o.isMesh) { o.renderOrder = 10; o.frustumCulled = false; o.raycast = () => { }; } });
  const bossoloGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10), bossoloM = [new THREE.MeshStandardMaterial({ color: 0xa8140f, roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: 0xc8a040, metalness: 0.9, roughness: 0.3 })];
  const bossolo = (pist) => { const b = new THREE.Group(); if (pist) { b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.02, 8), bossoloM[1])); return b; } b.add(new THREE.Mesh(bossoloGeo, bossoloM[0])); const o2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.018, 10), bossoloM[1]); o2.position.y = -0.03; b.add(o2); return b; };

  /* ---- il suono ---- */
  const AC = ctx.listener.context;
  const rumore = d => { const b = AC.createBuffer(1, Math.floor(AC.sampleRate * d), AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; };
  A.suono = (tipo, vol = 1) => {
    try {
      if (AC.state !== 'running') AC.resume();
      const out = AC.createGain(); out.gain.value = vol * 0.5; const morb = AC.createBiquadFilter(); morb.type = "lowpass"; morb.frequency.value = 5200; out.connect(morb).connect(AC.destination); const t0 = AC.currentTime;   // piu' bassi e smussati: stanno nel mix invece di bucarlo
      const clic = (dt, f, v, d = 0.05) => { const n = AC.createBufferSource(); n.buffer = rumore(d + 0.01); const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 3; const gn = AC.createGain(); gn.gain.setValueAtTime(v, t0 + dt); gn.gain.exponentialRampToValueAtTime(0.001, t0 + dt + d); n.connect(bp).connect(gn).connect(out); n.start(t0 + dt); };
      const botto = (f0, f1, d, v, lp) => { const n = AC.createBufferSource(); n.buffer = rumore(d + 0.1); const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(lp, t0); l.frequency.exponentialRampToValueAtTime(300, t0 + d * 0.6); const gn = AC.createGain(); gn.gain.setValueAtTime(v, t0); gn.gain.exponentialRampToValueAtTime(0.001, t0 + d); n.connect(l).connect(gn).connect(out); n.start(); const o = AC.createOscillator(); o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + d * 0.3); const go = AC.createGain(); go.gain.setValueAtTime(v * 0.8, t0); go.gain.exponentialRampToValueAtTime(0.001, t0 + d * 0.4); o.connect(go).connect(out); o.start(); o.stop(t0 + d * 0.45); };
      if (tipo === 'sparo') { botto(120, 36, 1.1, 1.2, 6000); clic(0.25, 900, 0.12, 0.4); }
      else if (tipo === 'pistola') { botto(220, 60, 0.45, 0.8, 7000); clic(0.04, 4000, 0.2, 0.03); }
      else if (tipo === 'fendente') { const n = AC.createBufferSource(); n.buffer = rumore(0.35); const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, t0); bp.frequency.exponentialRampToValueAtTime(3500, t0 + 0.2); bp.Q.value = 2; const gn = AC.createGain(); gn.gain.setValueAtTime(0.001, t0); gn.gain.linearRampToValueAtTime(0.5, t0 + 0.1); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3); n.connect(bp).connect(gn).connect(out); n.start(); }
      else if (tipo === 'lama') { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.value = 2400; const go = AC.createGain(); go.gain.setValueAtTime(0.15, t0); go.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6); o.connect(go).connect(out); o.start(); o.stop(t0 + 0.6); clic(0, 5000, 0.2, 0.04); }
      else if (tipo === 'pompa') { clic(0, 1700, 0.65); clic(0.05, 900, 0.3); clic(0.2, 2400, 0.75); }
      else if (tipo === 'carrello') { clic(0, 2600, 0.5, 0.04); clic(0.08, 1800, 0.55, 0.04); }
      else if (tipo === 'caricatore') { clic(0, 1200, 0.5, 0.06); }
      else if (tipo === 'cartuccia') { clic(0, 3000, 0.45); clic(0.06, 1300, 0.35); }
      else if (tipo === 'carne') { clic(0, 520, 0.6, 0.08); clic(0.02, 240, 0.7, 0.12); }
      else if (tipo === 'taglio') { clic(0, 700, 0.7, 0.1); clic(0.03, 300, 0.6, 0.15); }
      else if (tipo === 'osso') { clic(0, 2200, 0.7, 0.03); clic(0.03, 800, 0.5, 0.06); }
      else if (tipo === 'vuoto') clic(0, 3500, 0.35);
      else if (tipo === 'tonfo') { const o = AC.createOscillator(); o.frequency.setValueAtTime(70, t0); o.frequency.exponentialRampToValueAtTime(30, t0 + 0.2); const go = AC.createGain(); go.gain.setValueAtTime(0.5, t0); go.gain.exponentialRampToValueAtTime(0.001, t0 + 0.25); o.connect(go).connect(out); o.start(); o.stop(t0 + 0.3); clic(0, 300, 0.3, 0.1); }
      else if (tipo === 'urlo') { const n = AC.createBufferSource(); n.buffer = rumore(0.9); const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(1500, t0); bp.frequency.linearRampToValueAtTime(650, t0 + 0.8); bp.Q.value = 7; const gn = AC.createGain(); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(0.4, t0 + 0.08); gn.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85); const tr = AC.createOscillator(); tr.frequency.value = 26; const tg = AC.createGain(); tg.gain.value = 0.35; tr.connect(tg).connect(gn.gain); tr.start(); tr.stop(t0 + 0.9); n.connect(bp).connect(gn).connect(out); n.start(); }
      else if (tipo === 'corda') { const o = AC.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(210, t0); o.frequency.exponentialRampToValueAtTime(70, t0 + .16); const go = AC.createGain(); go.gain.setValueAtTime(.55, t0); go.gain.exponentialRampToValueAtTime(.001, t0 + .26); o.connect(go).connect(out); o.start(); o.stop(t0 + .28); clic(0, 1500, .7, .03); clic(.02, 420, .5, .09); }
      else if (tipo === 'fiamma') { const n = AC.createBufferSource(); n.buffer = rumore(.34); const l = AC.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(700 + Math.random() * 500, t0); const gn = AC.createGain(); gn.gain.setValueAtTime(.001, t0); gn.gain.linearRampToValueAtTime(.55, t0 + .06); gn.gain.exponentialRampToValueAtTime(.001, t0 + .32); n.connect(l).connect(gn).connect(out); n.start(); }
      else if (tipo === 'occhio') { for (const [f, v] of [[73, .32], [147 + Math.random() * 6, .14], [1180, .025]]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, t0); o.frequency.linearRampToValueAtTime(f * .97, t0 + .2); const go = AC.createGain(); go.gain.setValueAtTime(.001, t0); go.gain.linearRampToValueAtTime(v, t0 + .03); go.gain.exponentialRampToValueAtTime(.001, t0 + .22); o.connect(go).connect(out); o.start(); o.stop(t0 + .24); } }
      else if (tipo === 'mitra') { botto(260, 90, 0.22, 0.75, 8000); clic(0.01, 3200, 0.15, 0.02); }
      else if (tipo === 'carabina') { botto(150, 34, 1.4, 1.35, 7500); clic(0.02, 5000, 0.3, 0.03); clic(0.5, 600, 0.06, 0.6); }
      else if (tipo === 'granata') { botto(95, 55, 0.35, 0.7, 1600); clic(0, 700, 0.3, 0.08); }
      else if (tipo === 'esplosione') { botto(70, 18, 2.2, 1.7, 3200); clic(0.03, 300, 0.6, 1.2); clic(0.15, 1800, 0.15, 0.8); }
      else if (tipo === 'otturatore') { clic(0, 2200, 0.5, 0.04); clic(0.18, 1500, 0.45, 0.04); clic(0.32, 2800, 0.5, 0.03); }
      else if (tipo === 'colpito') { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.25); const go = AC.createGain(); go.gain.setValueAtTime(0.5, t0); go.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3); o.connect(go).connect(out); o.start(); o.stop(t0 + 0.32); }
    } catch (e) { }
  };

  /* ---- l'interfaccia ---- */
  const telefono = ctx.touch != null ? ctx.touch : (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(hover: none)').matches);   // i tasti solo col dito, mai sul computer
  const hud = document.createElement('div'); hud.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:13;display:none;font:14px Consolas,monospace;color:#e8e0cc';
  hud.innerHTML = `
    <div data-k="mirino" style="position:absolute;left:50%;top:50%;width:0;height:0">${[0, 90, 180, 270].map(a => `<i style="position:absolute;left:-1px;top:-1px;width:2px;height:9px;background:rgba(240,235,220,.85);transform:rotate(${a}deg) translateY(-16px);transform-origin:1px 1px;box-shadow:0 0 2px #000"></i>`).join('')}<i style="position:absolute;left:-1.5px;top:-1.5px;width:3px;height:3px;background:#fff;border-radius:50%"></i></div>
    <div data-k="hit" style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;opacity:0;transition:opacity .12s"><i style="position:absolute;left:12px;top:-4px;width:2px;height:34px;background:#fff;transform:rotate(45deg)"></i><i style="position:absolute;left:12px;top:-4px;width:2px;height:34px;background:#fff;transform:rotate(-45deg)"></i></div>
    <div data-k="colpi" style="position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom));display:flex;gap:5px;align-items:flex-end"></div>
    <div data-k="armi" style="position:absolute;right:max(24px,env(safe-area-inset-right));bottom:max(74px,calc(env(safe-area-inset-bottom) + 74px));display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;font-size:12px;opacity:.85;max-width:min(70vw,620px)"></div>
    <div data-k="vita" style="position:absolute;left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);width:220px;height:6px;background:rgba(0,0,0,.6);border:1px solid rgba(235,228,209,.4)"><i style="display:block;height:100%;width:100%;background:#c4211c"></i></div>
    <div data-k="rosso" style="position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 40%,rgba(140,0,0,.85) 100%)"></div>
    <div data-k="morto" style="position:absolute;inset:0;opacity:0;background:#000;display:flex;align-items:center;justify-content:center;font-size:30px;letter-spacing:.3em;color:#c4211c;transition:opacity .6s">TI HANNO PRESO</div>`;
  document.body.appendChild(hud);
  const $ = k => hud.querySelector(`[data-k="${k}"]`);
  // il cannocchiale della carabina: il cerchio nero, il reticolo
  const mirinoC = document.createElement('div'); mirinoC.style.cssText = 'position:absolute;inset:0;display:none;background:radial-gradient(circle at center,rgba(0,0,0,0) 0,rgba(0,0,0,0) 31vmin,#000 31.5vmin)';
  mirinoC.innerHTML = '<i style="position:absolute;left:50%;top:19vmin;bottom:19vmin;width:1px;background:rgba(0,0,0,.85)"></i><i style="position:absolute;top:50%;left:calc(50% - 31vmin);right:calc(50% - 31vmin);height:1px;background:rgba(0,0,0,.85)"></i><i style="position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px;border-radius:50%;background:#c4211c"></i>';
  hud.appendChild(mirinoC);
  const tastiT = document.createElement('div'); tastiT.style.cssText = 'position:fixed;right:max(18px,env(safe-area-inset-right));bottom:max(110px,calc(env(safe-area-inset-bottom) + 110px));z-index:14;display:none;flex-direction:column;align-items:center;gap:12px';
  const tasto = (txt, size) => { const b = document.createElement('div'); b.textContent = txt; b.style.cssText = `width:${size}px;height:${size}px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:600 12px Consolas,monospace;color:#f0ead8;background:rgba(160,20,15,.25);border:1.5px solid rgba(235,228,209,.55);touch-action:none;user-select:none;-webkit-user-select:none`; tastiT.appendChild(b); return b; };
  const tArma = tasto('ARMA', 64), tRic = tasto('R', 46), tMira = tasto('MIRA', 56), tSpara = tasto('SPARA', 84);
  /* SUL TELEFONO un tasto solo, ARMA (cambia arma). Per attaccare si tocca lo schermo dove si vuole colpire;
     tenendo premuto si spara a raffica; trascinando ci si guarda intorno. La ricarica e' automatica. */
  tRic.style.display = 'none'; tMira.style.display = 'none'; tSpara.style.display = 'none';
  tArma.style.fontSize = '13px'; tArma.textContent = 'ARMA ⟳';
  const nuovi = telefono && !!ctx.comandi;   // i comandi del telefono stanno in comandi.js: qui niente tasti, niente dita
  const tela3D = !nuovi && ctx.renderer && ctx.renderer.domElement;
  const puntoDa = (x, y) => { const rc = ctx.renderer.domElement.getBoundingClientRect(); return { x: (x - rc.left) / rc.width * 2 - 1, y: -((y - rc.top) / rc.height) * 2 + 1 }; };
  /* il dito punta: la visuale si gira dove hai toccato (in un attimo), poi spara li' */
  const rayT = new THREE.Raycaster(), ndcT = new THREE.Vector2();
  function verso(x, y) {
    const nd = puntoDa(x, y); ndcT.set(nd.x, nd.y); rayT.setFromCamera(ndcT, ctx.camera); const d = rayT.ray.direction, st = ctx.viaggio.st;
    let dy = Math.atan2(-d.x, -d.z) - st.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    return { dy, dp: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)) - st.pitch };
  }
  const gira = (dy, dp) => { const st = ctx.viaggio.st; st.yaw += dy; st.pitch = THREE.MathUtils.clamp(st.pitch + dp, -1.35, 1.35); };
  let tween = 0;
  function puntaVerso(x, y, poi) {
    const { dy, dp } = verso(x, y), t0 = performance.now(), D = 90, id = ++tween; let fatto = 0;
    const passo = () => { if (id !== tween) return; const k = Math.min(1, (performance.now() - t0) / D), e = k * (2 - k); gira(dy * (e - fatto), dp * (e - fatto)); fatto = e; if (k < 1) requestAnimationFrame(passo); else if (poi) poi(); };
    requestAnimationFrame(passo);
  }
  let dito = null;
  if (tela3D) {
    tela3D.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return; A.lungo = false;
      if (!(A.visibile && A.arma && A.stanza) || dito) return;
      // tenuto premuto (senza trascinare): punta e spara a raffica, seguendo il dito
      dito = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(() => { if (!dito) return; A.lungo = true; ctx.viaggio.st.drag = null; puntaVerso(dito.x, dito.y, () => { if (dito) { A.grilletto = true; A.spara(); } }); }, 260) };
    });
    tela3D.addEventListener('pointermove', e => {
      if (!dito || e.pointerId !== dito.id) return;
      if (A.lungo) { const { dy, dp } = verso(e.clientX, e.clientY); tween++; gira(dy * 0.5, dp * 0.5); return; }   // la raffica segue il dito
      if (Math.hypot(e.clientX - dito.x, e.clientY - dito.y) > 12) { clearTimeout(dito.t); dito = null; }   // trascina: si guarda intorno, non si spara
    });
    const via = e => { if (dito && e.pointerId === dito.id) { clearTimeout(dito.t); dito = null; A.grilletto = false; } };
    tela3D.addEventListener('pointerup', via); tela3D.addEventListener('pointercancel', via);
  }
  // il tocco breve (main.js lo passa qui quando il dito non ha toccato una cosa da usare): punta e spara
  ctx.sparaTocco = (x, y) => {
    if (!(telefono && A.visibile && A.arma && A.stanza)) return false;
    if (A.lungo) { A.lungo = false; return true; }   // era la raffica: ha gia' sparato
    A.punta = null; puntaVerso(x, y, () => A.spara()); return true;
  };
  tMira.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); A.miraSu = !A.miraSu; tMira.style.background = A.miraSu ? 'rgba(220,40,30,.5)' : 'rgba(160,20,15,.25)'; });
  document.body.appendChild(tastiT);
  tSpara.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); A.grilletto = true; A.spara(); tSpara.style.background = 'rgba(220,40,30,.5)'; setTimeout(() => { tSpara.style.background = 'rgba(160,20,15,.25)'; }, 140); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => tSpara.addEventListener(t, () => { A.grilletto = false; }));
  tRic.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); A.ricarica(); });
  tArma.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); A.prossima(); });
  const NOMI = A.NOMI = ['fucile', 'pistola', 'katana', 'revolver', 'piccone', 'mitra', 'carabina', 'mazza', 'lanciagranate', 'balestra', 'lanciafiamme', 'occhio'];
  if (nuovi) { $('vita').style.top = 'calc(33px + env(safe-area-inset-top,0px))'; $('vita').style.width = '160px'; }   // sotto al tasto dello schermo intero, che sta in cima al centro
  if (nuovi) { $('armi').style.visibility = $('colpi').style.visibility = 'hidden'; }   // l'arma e i colpi stanno nella scheda in basso al centro (comandi.js)
  const scorta = s => s.scorta != null ? `<span style="margin-left:10px;opacity:.85">+${s.scorta}</span>` : '';
  A.detto = n => A.nomi && A.nomi[n] || n;   // nel fanciullo le armi si chiamano come le cose di casa
  A.hud = () => {
    const a = A.arma, s = a && A.armi[a]; $('mirino').style.visibility = A.riposta ? 'hidden' : ''; $('colpi').style.visibility = $('armi').style.visibility = nuovi || A.riposta ? 'hidden' : ''; { const t = document.getElementById('riponi'); if (t) t.style.visibility = +$('armi').style.opacity > .5 && $('armi').style.visibility !== 'hidden' ? 'hidden' : ''; } $('vita').style.visibility = A.stanza && A.stanza.pace ? 'hidden' : '';
    if (a === 'fucile') $('colpi').innerHTML = [0, 1].map(i => `<i style="display:block;width:12px;height:34px;border-radius:2px;background:${i < s.colpi ? 'linear-gradient(#c4211c 70%,#c8a040 70%)' : 'rgba(255,255,255,.12)'};box-shadow:0 0 4px #000"></i>`).join('') + `<span style="margin-left:8px;opacity:.7">${A.stato === 'ricarica' ? 'ricarico…' : s.colpi ? '' : 'R · ricarica'}</span>`;
    else if (a === 'pistola') $('colpi').innerHTML = Array.from({ length: 8 }, (_, i) => `<i style="display:block;width:5px;height:20px;border-radius:2px;background:${i < s.colpi ? '#c8a040' : 'rgba(255,255,255,.12)'};box-shadow:0 0 3px #000"></i>`).join('') + `<span style="margin-left:8px;opacity:.7">${A.stato === 'ricarica' ? 'ricarico…' : s.colpi ? '' : 'R · ricarica'}</span>`;
    else if (a === 'revolver') $('colpi').innerHTML = Array.from({ length: 6 }, (_, i) => `<i style="display:block;width:7px;height:16px;border-radius:3px 3px 1px 1px;background:${i < s.colpi ? '#c8a040' : 'rgba(255,255,255,.12)'};box-shadow:0 0 3px #000"></i>`).join('') + `<span style="margin-left:8px;opacity:.7">${A.stato === 'ricarica' ? 'ricarico…' : s.colpi ? '' : (s.scorta === 0 ? 'niente colpi' : 'R · ricarica')}</span>`;
    else if (a === 'mitra') $('colpi').innerHTML = `<span style="font-size:22px;letter-spacing:.05em;text-shadow:0 0 4px #000">${s.colpi}</span><span style="opacity:.55;margin-left:4px">/ ${s.max}</span><i style="display:block;width:70px;height:6px;margin-left:8px;background:rgba(255,255,255,.12);box-shadow:0 0 3px #000"><b style="display:block;height:100%;width:${s.colpi / s.max * 100}%;background:#c8a040"></b></i><span style="margin-left:8px;opacity:.7">${A.stato === 'ricarica' ? 'ricarico…' : s.colpi ? '' : (s.scorta === 0 ? 'niente colpi' : 'R · ricarica')}</span>`;
    else if (a === 'carabina' || a === 'lanciagranate') { const gr = a === 'lanciagranate'; $('colpi').innerHTML = Array.from({ length: s.max }, (_, i) => `<i style="display:block;width:${gr ? 13 : 6}px;height:${gr ? 20 : 26}px;border-radius:${gr ? '6px 6px 2px 2px' : '3px 3px 1px 1px'};background:${i < s.colpi ? (gr ? 'linear-gradient(#6a7a30 60%,#c8a040 60%)' : '#c8a040') : 'rgba(255,255,255,.12)'};box-shadow:0 0 3px #000"></i>`).join('') + `<span style="margin-left:8px;opacity:.7">${A.stato === 'ricarica' ? 'ricarico…' : s.colpi ? '' : (s.scorta === 0 ? 'niente colpi' : 'R · ricarica')}</span>`; }
    else if (SEGRETE[a]) $('colpi').innerHTML = `<span style="opacity:.8;margin-right:8px;text-shadow:0 0 4px #000">${A.nomi ? A.detto(a) : SEGRETE[a].nome}</span>` + (a === 'balestra' ? `<i style="display:block;width:46px;height:3px;margin-bottom:6px;background:${s.colpi ? '#c8a040' : 'rgba(255,255,255,.14)'};box-shadow:0 0 3px #000"></i>` : `<i style="display:block;width:92px;height:7px;margin-bottom:5px;background:rgba(255,255,255,.12);box-shadow:0 0 3px #000"><b style="display:block;height:100%;width:${s.colpi / s.max * 100}%;background:${a === 'occhio' ? '#e2241c' : '#e8862a'}"></b></i>`) + (A.stato === 'ricarica' ? '<span style="margin-left:8px;opacity:.7">ricarico…</span>' : '');
    else $('colpi').innerHTML = a === 'katana' ? `<span style="opacity:.7">${A.nomi ? A.detto(a) : 'la katana'}</span>` : a === 'piccone' ? `<span style="opacity:.7">${A.nomi ? A.detto(a) : 'il piccone'}</span>` : a === 'mazza' ? `<span style="opacity:.7">${A.nomi ? A.detto(a) : 'la mazza'}</span>` : '';
    if (s && s.scorta != null) $('colpi').insertAdjacentHTML('beforeend', scorta(s));
    { const f = a + NOMI.filter(n => A.armi[n].presa).length; if (f !== A._elenco) { A._elenco = f; const e = $('armi'); e.style.transition = 'none'; e.style.opacity = .9; clearTimeout(e._t); e._t = setTimeout(() => { e.style.transition = 'opacity .6s'; e.style.opacity = 0; }, 1900); } }   // l'elenco si vede solo quando si cambia: poi lascia libera la vista
    $('armi').innerHTML = NOMI.map((n, i) => A.armi[n].presa ? `<span style="padding:2px 6px;text-shadow:0 0 4px #000;border:1px solid ${n === a ? '#c4211c' : 'rgba(235,228,209,.3)'};background:${n === a ? 'rgba(196,33,28,.25)' : 'rgba(0,0,0,.35)'}">${i < 9 ? i + 1 : 0} ${A.detto(n)}</span>` : '').join('');
    $('vita').firstElementChild.style.width = Math.max(0, A.vita) + '%';
  };
  /* RIPONI: l'arma va via dalle mani e resta tua; sparare, un numero o la rotella la riprendono (il tasto: comandi.js e ovunque.js) */
  A.riponi = (si = true) => { if (A.riposta === si) return; A.riposta = si; A.grilletto = A.miraSu = false; if (si) A.suono('tonfo', .3); else if (A.arma) { A.stato = 'cambio'; A.t = 0; A.cambio = 1; A.suono('carrello', .6); } A.hud(); };
  A.mostra = si => { A.visibile = si; A.riposta = false; hud.style.display = si ? 'block' : 'none'; if (!si) {
    A.mani?.riponi(); A.grilletto=false; luceSparo.intensity=0; lampo.visible=false;
    mirinoC.style.display='none'; lagX=lagY=0;
    tastiT.style.display = 'none'; vm.visible = false; A.miraSu = false; A.mira = 0; if (A.fov0 != null) { ctx.camera.fov = A.fov0; ctx.camera.updateProjectionMatrix(); A.fov0 = null; } if (ctx.viaggio) ctx.viaggio.st.sens = 1; } };
  const attivo = () => A.visibile && A.arma && A.stanza;
  addEventListener('mousedown', e => { if (!attivo() || !document.pointerLockElement) return; if (e.button === 0) { if (A.stanza.usa && A.stanza.usa()) return; A.grilletto = true; A.spara(); } else if (e.button === 2) A.miraSu = true; });
  addEventListener('mouseup', e => { if (e.button === 2) A.miraSu = false; if (e.button === 0) A.grilletto = false; });
  addEventListener('contextmenu', e => { if (A.visibile) e.preventDefault(); });
  addEventListener('keydown', e => { if (A.visibile && e.code === 'KeyC') A.miraSu = !A.miraSu; });   // senza tasto destro: C mira e smette
  addEventListener('keydown', e => {
    if (!A.visibile) return;
    if (e.code === 'KeyR') A.ricarica();
    const k = { Digit1: 'fucile', Digit2: 'pistola', Digit3: 'katana', Digit4: 'revolver', Digit5: 'piccone', Digit6: 'mitra', Digit7: 'carabina', Digit8: 'mazza', Digit9: 'lanciagranate' }[e.code]; if (k) A.impugna(k);
    if (e.code === 'Digit0') { const S0 = Object.keys(SEGRETE).filter(n => A.armi[n].presa); if (S0.length) A.impugna(S0[(S0.indexOf(A.arma) + 1) % S0.length]); }   // 0: le segrete, una dopo l'altra
  });
  addEventListener('wheel', e => { if (attivo()) A.prossima(e.deltaY > 0 ? 1 : -1); }, { passive: true });

  A.impugna = (nome) => {
    if (A.riposta && A.armi[nome] && A.armi[nome].presa) A.riponi(false);
    if (!A.armi[nome] || !A.armi[nome].presa || A.arma === nome) return;
    A.arma = nome; A.stato = 'cambio'; A.t = 0; A.cambio = 1;
    Object.entries(modelli).forEach(([k, m]) => { m.visible = k === nome; });
    lampo.position.copy(modelli[nome].userData.bocca || new THREE.Vector3(0, 0, -0.8));
    A.suono(nome === 'katana' ? 'lama' : nome === 'balestra' ? 'corda' : nome === 'lanciafiamme' ? 'caricatore' : nome === 'occhio' ? 'carne' : nome === 'piccone' || nome === 'mazza' ? 'tonfo' : nome === 'pistola' || nome === 'revolver' || nome === 'mitra' ? 'carrello' : nome === 'carabina' ? 'otturatore' : 'pompa', 0.7); A.hud();
  };
  A.prossima = (d = 1) => { const prese = NOMI.filter(n => A.armi[n].presa); if (!prese.length) return; const i = prese.indexOf(A.arma); A.impugna(prese[(i + d + prese.length) % prese.length]); };
  A.prendi = (nome = 'fucile') => {
    if (A.armi[nome].presa) { A.impugna(nome); return; }
    A.armi[nome].presa = true; sblocca(nome);   // le segrete si ricordano (arsenale.js); le altre restano in questo gioco
    if (SEGRETE[nome]) { A.armi[nome].colpi = A.armi[nome].max; A.arma = null; A.impugna(nome); return; }
    // sul telefono niente tasti da tastiera (comandi.js)
    if (telefono) ctx.say && ctx.say({ fucile: 'il fucile a pompa. tocca dove vuoi colpire · ARMA per cambiare', pistola: 'la pistola. tocca dove vuoi sparare · ARMA per cambiare', katana: 'la katana. taglia gli arti di netto · tocca per colpire', revolver: 'il revolver. sei colpi pesanti: uno in testa basta', piccone: 'il piccone. spacca teste, muri, televisori', mitra: 'il mitra. tieni il dito giù: trenta colpi a raffica', carabina: 'la carabina. un colpo trapassa più corpi', mazza: 'la mazza. lenta, pesantissima: sfonda i muri in un colpo', lanciagranate: 'il lanciagranate. scoppiano dove toccano. non tirarle ai piedi' }[nome]);
    else ctx.say && ctx.say({ fucile: 'il fucile a pompa. due colpi, una pompata fra l\'uno e l\'altro, poi si ricarica (R). 1 2 3 per cambiare arma', pistola: 'la pistola. otto colpi, poi il caricatore (R). 1 2 3 per cambiare arma', katana: 'la katana. taglia gli arti di netto. 1 2 3 per cambiare arma', revolver: 'il revolver. sei colpi, pesanti: uno in testa basta. R per ricaricare, 4 per prenderlo', piccone: 'il piccone. spacca teste, muri, televisori. 5 per prenderlo', mitra: 'il mitra. tieni premuto: trenta colpi a raffica. 6 per prenderlo', carabina: 'la carabina col cannocchiale. un colpo trapassa più corpi; mira (tasto destro) per vedere lontano. 7 per prenderla', mazza: 'la mazza. lenta, pesantissima: sfonda i muri in un colpo. 8 per prenderla', lanciagranate: 'il lanciagranate. sei granate: scoppiano dove toccano e aprono i muri. non tirarle ai piedi. 9 per prenderlo' }[nome]);
    A.arma = null; A.impugna(nome);
  };
  A.segrete = dove => { for (const n in SEGRETE) { const s = A.armi[n]; s.presa = tua(n, dove); if (s.presa) s.colpi = s.max; } };   // i giochi ridanno le loro a chi le ha gia' vinte, e l'occhio
  const segno = () => { const h = $('hit'); h.style.opacity = 1; clearTimeout(h._t); h._t = setTimeout(() => { h.style.opacity = 0; }, 140); };
  const ray = new THREE.Raycaster();
  /* dove va il colpo: al centro dello sguardo o, col giroscopio, dove ha toccato il dito (A.punta) */
  const scarto = v => { const tf = Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov) / 2); return v.set(A.punta ? A.punta.x * tf * ctx.camera.aspect : 0, A.punta ? A.punta.y * tf : 0, -1); };
  A.direzione = v => { ctx.camera.getWorldQuaternion(q); return scarto(v).normalize().applyQuaternion(q); };
  /* le stanze col pavimento che si rompe (S.spariATerra: Lucidus): il colpo che non trova altro arriva per terra */
  function terra(S, hO, far, forza) { tmp.copy(orig); S.g.worldToLocal(tmp); const d = tmp.y / -avanti.y; if (d <= 0 || d > far || hO && hO.distance < d - 0.02) return; tmp.addScaledVector(avanti, d); tmp.y = 0; S.pavimento(tmp, forza * 0.35, true); }
  function raggi(n, sx, sy, far, forzaBase, pen = 1, zitto = false) {
    const S = A.stanza, bersagli = S.bersagli(), colpiti = new Map();
    ctx.camera.getWorldPosition(orig); ctx.camera.getWorldQuaternion(q);
    for (let k = 0; k < n; k++) {
      // col dito si spara dove si tocca, non solo al centro
      const tf = Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov) / 2), ox = A.punta ? A.punta.x * tf * ctx.camera.aspect : 0, oy = A.punta ? A.punta.y * tf : 0;
      avanti.set(ox + (Math.random() - 0.5) * sx, oy + (Math.random() - 0.5) * sy, -1).normalize().applyQuaternion(q);
      ray.set(orig, avanti); ray.far = far; ray.camera = ctx.camera;
      if (pen > 1) {
        // il colpo che trapassa: un corpo dopo l'altro, finche' non trova un muro
        const hO = ray.intersectObjects(S.ostacoli, false)[0], corpi = new Set(); let f = forzaBase;
        for (const h of ray.intersectObjects(bersagli, false)) {
          if (hO && h.distance > hO.distance) break;
          const chi = h.object.userData.nem || h.object.userData.bandito || h.object.uuid; if (corpi.has(chi)) continue;
          corpi.add(chi); colpiti.set(h.object.uuid, { m: h.object, p: h.point.clone(), d: avanti.clone(), forza: f }); f *= 0.75; if (corpi.size >= pen) break;
        }
        if (hO && corpi.size < pen) { tmp.copy(hO.point); S.g.worldToLocal(tmp); !zitto && S.impatto && S.impatto(tmp, hO, forzaBase * 0.8); }
        if (!zitto && S.spariATerra && avanti.y < -0.02 && !corpi.size) terra(S, hO, far, forzaBase);
        continue;
      }
      let hN = ray.intersectObjects(bersagli, false)[0];
      const hO = ray.intersectObjects(S.ostacoli, false)[0];
      // un aiuto piccolo, come nei giochi col mouse: se il colpo sfiora una margherita (meno di 2 gradi) la prende
      if (!hN && n === 1) {
        let best = null, bestA = 0.035;
        for (const m of bersagli) { m.getWorldPosition(tmp); const d = tmp.distanceTo(orig); if (d > far || d < 0.3) continue; const ang = tmp.sub(orig).normalize().angleTo(avanti); if (ang < bestA) { bestA = ang; best = { m, d }; } }
        if (best && (!hO || best.d < hO.distance)) { best.m.getWorldPosition(tmp); hN = { object: best.m, point: tmp.clone(), distance: best.d }; }
      }
      if (hN && (!hO || hN.distance < hO.distance)) { const m = hN.object, forza = Math.max(0.3, 1 - hN.distance / 26) * forzaBase, c = colpiti.get(m.uuid); colpiti.set(m.uuid, { m, p: hN.point.clone(), d: avanti.clone(), forza: (c ? c.forza : 0) + forza }); }
      else if (hO) { tmp.copy(hO.point); S.g.worldToLocal(tmp); !zitto && S.impatto && S.impatto(tmp, hO); }
      if (!zitto && S.spariATerra && avanti.y < -0.02 && !(hN && (!hO || hN.distance < hO.distance))) terra(S, hO, far, forzaBase);
    }
    return colpiti;
  }
  A.spara = () => {
    const S = A.stanza, a = A.arma;
    if (!a || A.morto || !S) return; if (A.riposta) { A.riponi(false); A.grilletto = false; return; }
    if (A.mani && A.mani.occupate) return;   // le mani sono occupate: niente spari
    if (A.stato !== 'pronta') return;
    if (MISCHIA[a]) {
      // il fendente: si carica dietro la spalla, poi taglia; a meta' colpisce tutto quello che c'e' nell'arco
      A.stato = 'fendente'; A.t = 0; A.colpito = false; A.verso = A.verso === 1 ? -1 : 1; A.suono('fendente');
      return;
    }
    const s = A.armi[a];
    if (s.colpi <= 0) { A.suono('vuoto'); A.ricarica(); return; }
    s.colpi--; A.stato = 'rinculo'; A.t = 0; A.rinculo = 1;
    if (SEGRETE[a]) { sparaSegreta(a, S, s); return; }
    luceSparo.color.setHex(0xffb060);
    lampo.visible = true; lampo.rotation.z = Math.random() * 6; luceSparo.intensity = a === 'fucile' || a === 'carabina' ? 16 : a === 'lanciagranate' ? 6 : 9;
    if (a === 'fucile') { A.suono('sparo'); ctx.viaggio.st.pitch = Math.min(1.3, ctx.viaggio.st.pitch + 0.05); }
    else if (a === 'revolver') { A.suono('sparo', 0.75); A.suono('pistola', 0.9); ctx.viaggio.st.pitch = Math.min(1.3, ctx.viaggio.st.pitch + 0.04); }
    else if (a === 'mitra') { A.suono('mitra', 0.8); ctx.viaggio.st.pitch = Math.min(1.3, ctx.viaggio.st.pitch + 0.009 + (A.apri || 0) * 0.006); }
    else if (a === 'carabina') { A.suono('carabina'); ctx.viaggio.st.pitch = Math.min(1.3, ctx.viaggio.st.pitch + 0.06); }
    else if (a === 'lanciagranate') { A.suono('granata'); ctx.viaggio.st.pitch = Math.min(1.3, ctx.viaggio.st.pitch + 0.035); }
    else { A.suono('pistola'); ctx.viaggio.st.pitch = Math.min(1.3, ctx.viaggio.st.pitch + 0.018); }
    ctx.viaggio.st.yaw += (Math.random() - 0.5) * (a === 'mitra' ? 0.02 : 0.012);
    // la rosa dei colpi: mirando si stringe, correndo si allarga
    const st0 = ctx.viaggio.st, K0 = st0.keys, corre = (K0.KeyW || K0.KeyS || K0.KeyA || K0.KeyD || Math.hypot(st0.joy.x, st0.joy.y) > 0.2) ? 1 : 0, ap = (1 - 0.6 * (A.mira || 0)) * (1 + corre * 0.5);
    if (a === 'lanciagranate') { lanciaGranata(); A.apri = 1; S.sparo && S.sparo(); A.hud(); return; }
    const preciso = A.mira > 0.8 ? 0.2 : 1;
    const colpiti = a === 'fucile' ? raggi(10, 0.1 * ap, 0.085 * ap, 60, 1)
      : a === 'mitra' ? raggi(1, (0.02 + (A.apri || 0) * 0.05) * ap, (0.02 + (A.apri || 0) * 0.05) * ap, 70, 1.35)
      : a === 'carabina' ? raggi(1, 0.006 * ap * preciso, 0.006 * ap * preciso, 140, 6, 3)
      : raggi(1, 0.012 * ap * preciso, 0.012 * ap * preciso, 80, a === 'revolver' ? 4 : 2.2);
    A.apri = Math.min(1, (A.apri || 0) + (a === 'fucile' ? 0.8 : a === 'mitra' ? 0.12 : 0.35));
    colpiti.forEach(c => S.colpisci(c.m, c.p, c.d, c.forza));
    if (colpiti.size) { segno(); A.suono('carne', 0.8); }
    S.sparo && S.sparo();
    A.hud();
  };
  /* ---- le tre segrete ---- */
  let FU = null, RA = null, tick = 0; const dardi = [], bW = new THREE.Vector3(), fW = new THREE.Vector3(), dW = new THREE.Vector3();
  const radice = () => { let r = ctx.camera; while (r.parent) r = r.parent; return r; };
  function sparaSegreta(a, S, s) {
    modelli[a].updateWorldMatrix(true, false); bW.copy(modelli[a].userData.bocca).applyMatrix4(modelli[a].matrixWorld); A.direzione(dW); ctx.camera.getWorldPosition(fW); tick++;
    const st = ctx.viaggio.st; A.apri = Math.min(1, (A.apri || 0) + .1); let colpiti;
    if (a === 'balestra') {
      A.suono('corda'); st.pitch = Math.min(1.3, st.pitch + .02); colpiti = raggi(1, .003, .003, 120, 7, 4);
      rayG.set(fW, dW); rayG.far = 90; rayG.camera = ctx.camera; const h = rayG.intersectObjects(S.ostacoli, false)[0]; if (h) { const d = dardi.length < 14 ? (modelli.balestra.userData.dardo || NUOVE.dardo)() : dardi.shift(); if (!d._l) { d._l = 1; d.traverse(o => { o.raycast = () => { }; }); } d.position.copy(h.point).addScaledVector(dW, .05); d.quaternion.setFromUnitVectors(tmp.set(0, 0, -1), dW); d.scale.setScalar(1.5); d.translateZ(-.12 + .34 * 1.5 - .02); radice().add(d); dardi.push(d); }
    } else if (a === 'lanciafiamme') {
      FU = FU || fiamme(radice(), hi); luceSparo.color.setHex(0xff7a28); luceSparo.intensity = 7 + Math.random() * 7; if (tick % 3 === 0) A.suono('fiamma', .8);
      for (let i = 0; i < (hi ? 4 : 2); i++) { fW.copy(dW).multiplyScalar(13 + Math.random() * 5); fW.x += (Math.random() - .5) * 2.4; fW.y += (Math.random() - .5) * 2; fW.z += (Math.random() - .5) * 2.4; tmp.copy(bW).addScaledVector(dW, Math.random() * .5); FU.butta(tmp, fW, .42 + Math.random() * .4); }
      if (tick % 2) { A.hud(); return; } colpiti = raggi(3, .24, .18, 8, .55, 1, true);
    } else {
      RA = RA || raggio(radice()); luceSparo.color.setHex(0xff2418); luceSparo.intensity = 9; if (tick % 2) A.suono('occhio', .8); st.pitch += (Math.random() - .5) * .003; rayG.set(fW, dW); rayG.far = 90; rayG.camera = ctx.camera; const h = rayG.intersectObjects(S.ostacoli, false)[0]; RA.tra(bW, h ? h.point : tmp.copy(fW).addScaledVector(dW, 90)); colpiti = raggi(1, .002, .002, 90, 1.5, 3, tick % 3 > 0);
    }
    colpiti.forEach(c => S.colpisci(c.m, c.p, c.d, c.forza)); if (colpiti.size) { segno(); if (tick % 4 === 0 || a === 'balestra') A.suono('carne', .7); } if (a !== 'lanciafiamme' || tick % 6 === 0) S.sparo && S.sparo(); A.hud();
  }
  const qA = {};
  function taglia() {
    // tanti raggi corti a ventaglio: cio' che tocca la lama si stacca
    const S = A.stanza; if (!S) return;
    const bersagli = S.bersagli(), fatti = new Set(), maz = A.arma === 'mazza', pic = A.arma === 'piccone' || maz;
    ctx.camera.getWorldPosition(orig); ctx.camera.getWorldQuaternion(q);
    let colpo = false;
    for (let k = 0; k < 11; k++) {
      const a = (k / 10 - 0.5) * (pic ? 0.7 : 1.3) * A.verso;
      avanti.set(Math.sin(a), -a * 0.35, -Math.cos(a)); if (A.punta) { scarto(tmp); avanti.x += tmp.x * .8; avanti.y += tmp.y * .8; } avanti.normalize().applyQuaternion(q);
      ray.set(orig, avanti); ray.far = pic ? 2.0 : 2.3; ray.camera = ctx.camera;
      const h = ray.intersectObjects(bersagli, false)[0];
      if (h && !fatti.has(h.object.uuid)) { fatti.add(h.object.uuid); S.colpisci(h.object, h.point.clone(), avanti.clone(), maz ? 7 : pic ? 4.5 : 3, !pic); colpo = true; }
    }
    // il piccone (e la mazza, piu' forte) spaccano anche i muri, gli schermi, le cose: un colpo al centro
    let muro = false;
    if (pic && !colpo && S.ostacoli) { avanti.set(0, 0, -1).applyQuaternion(q); ray.set(orig, avanti); ray.far = 2.0; const hO = ray.intersectObjects(S.ostacoli, false)[0]; if (hO) { muro = true; tmp.copy(hO.point); S.g.worldToLocal(tmp); S.impatto && S.impatto(tmp, hO, maz ? 7 : 3); A.suono(maz ? 'tonfo' : 'osso', 0.9); ctx.viaggio.st.pitch += maz ? 0.05 : 0.02; } }
    // guardando in basso, senza niente davanti: il colpo va sul pavimento (la stanza decide se si crepa: S.pavimento)
    if (!colpo && !muro && S.pavimento) {
      avanti.set(0, 0, -1).applyQuaternion(q);
      if (avanti.y < -0.35) { tmp.copy(orig); S.g.worldToLocal(tmp); const d = tmp.y / -avanti.y; if (d > 0 && d < 2.6) { tmp.addScaledVector(avanti, d); tmp.y = 0; if (S.pavimento(tmp, maz ? 7 : pic ? 3.5 : 1)) { A.suono(pic ? 'tonfo' : 'taglio', 0.7); ctx.viaggio.st.pitch += maz ? 0.04 : 0.015; } } }
    }
    if (colpo) { segno(); A.suono(pic ? 'carne' : 'taglio'); ctx.viaggio.st.yaw += A.verso * 0.01; }
  }
  /* ---- la granata: vola a parabola, scoppia dove tocca. La stanza decide cosa si rompe (S.esplosione) ---- */
  const granate = [];
  const granataGeo = new THREE.CapsuleGeometry(0.02, 0.035, 4, 8), granataM = new THREE.MeshStandardMaterial({ color: 0x5a6a28, roughness: 0.5, metalness: 0.4 });
  const rayG = new THREE.Raycaster();
  /* la prova generale (main.js, riscalda): le cose che nascono al primo colpo, messe in scena un momento */
  A.prova = (S, ce = () => true) => {   // ce(arma): nelle stanze del museo solo quello che li' puoi avere in mano
    if (!S || !S.g) return null; const L = [], su = (o, d = S.g) => { o.traverse(q => { q.raycast = () => { }; }); d.add(o); L.push(o); };
    if (ce('lanciafiamme')) FU = FU || fiamme(radice(), hi); if (ce('occhio')) RA = RA || raggio(radice()); if (ce('lanciagranate')) su(new THREE.Mesh(granataGeo, granataM)); if (ce('balestra')) su((modelli.balestra.userData.dardo || NUOVE.dardo)());
    return () => L.forEach(o => o.parent && o.parent.remove(o));
  };
  function lanciaGranata() {
    const S = A.stanza; if (!S) return;
    ctx.camera.getWorldPosition(orig); ctx.camera.getWorldQuaternion(q);
    scarto(avanti); avanti.y += 0.035; avanti.normalize().applyQuaternion(q);
    const m = new THREE.Mesh(granataGeo, granataM); m.raycast = () => { }; S.g.add(m);
    const p = orig.clone().addScaledVector(avanti, 0.6); p.y -= 0.08;
    granate.push({ m, p, v: avanti.clone().multiplyScalar(26), t: 0, S });
  }
  A.esplodi = (pW, S, R = 3.2, forza = 9) => {
    S = S || A.stanza; if (!S) return;
    const pl = S.g.worldToLocal(pW.clone());
    A.suono('esplosione', 1); ctx.viaggio.st.pitch += (Math.random() - 0.5) * 0.06; ctx.viaggio.st.yaw += (Math.random() - 0.5) * 0.05;
    S.effetti.emetti(pl, new THREE.Vector3(0, 1.2, 0), hi ? 60 : 34, 5.5, COLORI.SCINTILLA, 2.6); S.effetti.emetti(pl, new THREE.Vector3(0, 0.8, 0), hi ? 40 : 22, 2.2, COLORI.FUMO, 2.2);
    luceSparo.intensity = 30;
    // chi c'e' intorno: la stanza, se sa farlo; altrimenti i corpi vicini
    if (S.esplosione) S.esplosione(pl, R, forza);
    else S.bersagli().forEach(mm => { mm.getWorldPosition(tmp); const d = tmp.distanceTo(pW); if (d < R) S.colpisci(mm, tmp.clone(), tmp.clone().sub(pW).normalize(), forza * (1 - d / R)); });
    ctx.camera.getWorldPosition(orig); const dp = orig.distanceTo(pW); if (dp < R) A.danneggia(Math.round(70 * (1 - dp / R)));
  };
  function aggiornaGranate(dt) {
    for (let i = granate.length - 1; i >= 0; i--) {
      const gr = granate[i]; gr.t += dt; gr.v.y -= 9.8 * dt;
      const passo = gr.v.length() * dt; avanti.copy(gr.v).normalize(); rayG.set(gr.p, avanti); rayG.far = passo + 0.05;
      const S = gr.S, h = rayG.intersectObjects(S.ostacoli.concat(S.bersagli()), false)[0];
      if (h || gr.t > 4) { const pE = h ? h.point.clone().addScaledVector(avanti, -0.08) : gr.p.clone(); gr.m.parent && gr.m.parent.remove(gr.m); granate.splice(i, 1); A.esplodi(pE, S); continue; }
      gr.p.addScaledVector(gr.v, dt); tmp.copy(gr.p); S.g.worldToLocal(tmp); gr.m.position.copy(tmp); gr.m.rotation.x += dt * 12;
      if (Math.random() < 0.6) S.effetti.emetti(tmp.clone(), new THREE.Vector3(0, 0.2, 0), 1, 0.3, COLORI.FUMO, 0.2);
    }
  }
  A.ricarica = () => {
    const a = A.arma; if (!a || MISCHIA[a]) return;
    const s = A.armi[a]; if (s.colpi >= s.max || A.stato === 'ricarica' || A.stato === 'rinculo') return;
    if (s.scorta != null && s.scorta <= 0) { A.suono('vuoto'); A.hud(); return; }   // le munizioni di scorta (solo dove contano): finite, finite
    A.stato = 'ricarica'; A.t = 0; A.inseriti = 0; A.pompato = false; A.hud();
  };
  A.danneggia = (d) => {
    if (A.morto || (A.stanza && A.stanza.pace)) return;   // nel museo non ti fa male niente
    d *= 0.6;   // piu' vita: ogni colpo toglie il 40% in meno (la barra resta in %)
    A.vita -= d; A.ultimoDanno = performance.now() / 1000; A.suono('colpito');
    $('rosso').style.opacity = Math.min(1, 0.5 + d / 30);
    ctx.viaggio.st.yaw += (Math.random() - 0.5) * 0.14; ctx.viaggio.st.pitch += (Math.random() - 0.5) * 0.1;
    if (A.vita <= 0) { A.morto = 0.001; ctx.viaggio.enable(false); crash(ctx, 3.2); }   // non «game over»: si rompe il computer
    A.hud();
  };
  // la ricarica finita: pieno, oppure quanto resta nella scorta (dove la scorta c'e')
  const ricaricato = s => { if (s.scorta == null) { s.colpi = s.max; return; } const n = Math.min(s.max - s.colpi, s.scorta); s.colpi += n; s.scorta -= n; };
  let yaw0 = 0, pit0 = 0, lagX = 0, lagY = 0;
  const caricVecchio = modelli.pistola.userData.caric;
  A.update = (t, dt) => {
    if (granate.length) aggiornaGranate(Math.min(dt, 0.05)); FU && FU.update(dt); RA && RA.update(dt);
    if (A.mani) A.mani.update(t, dt);
    if (!A.visibile) return;
    const a = A.arma;
    vm.visible = !!a && !A.morto && !A.riposta && !(A.mani && A.mani.occupate); tastiT.style.display = a && telefono && !nuovi ? 'flex' : 'none';
    $('mirino').style.display = a && !MISCHIA[a] ? 'block' : 'none'; $('colpi').style.display = a ? 'flex' : 'none';
    if (a) {
      const st = ctx.viaggio.st, K = st.keys, M = modelli[a], s = A.armi[a];
      const mv = Math.hypot(st.joy.x, st.joy.y) + (K.KeyW || K.KeyS || K.KeyA || K.KeyD || K.ArrowUp || K.ArrowDown || K.ArrowLeft || K.ArrowRight ? 1 : 0);
      A.bob += dt * (mv > 0.1 ? 9.5 : 1.6);
      const bA = mv > 0.1 ? 0.011 : 0.0025;
      lagX += ((st.yaw - yaw0) * 0.6 - lagX) * Math.min(1, dt * 10); lagY += ((st.pitch - pit0) * 0.6 - lagY) * Math.min(1, dt * 10); yaw0 = st.yaw; pit0 = st.pitch; lagX *= 0.9; lagY *= 0.9;
      A.rinculo = Math.max(0, A.rinculo - dt * (a === 'pistola' ? 7 : a === 'revolver' ? 5 : a === 'mitra' ? 11 : 4.5));
      if (GEN[a] && GEN[a].auto && A.grilletto && A.stato === 'pronta' && s.colpi > 0) A.spara();   // il mitra: finche' tieni premuto
      const rc = Math.sin(Math.min(1, A.rinculo) * Math.PI * 0.5);
      let pumpZ = 0, giu = 0, rotZ = 0, rotX = 0, rotY = 0, avX = 0;
      A.t += dt;
      if (A.stato === 'cambio') { const k = Math.min(1, A.t / 0.35); const curva=1-k*k*(3-2*k);
        giu=-.28*curva+.014*Math.sin(k*Math.PI*2)*k;
        avX=.09*curva; rotZ=-.45*curva; rotX=-.48*curva; if (k >= 1) A.stato = 'pronta'; }
      if (a === 'fucile') {
        if (A.stato === 'rinculo' && A.t > 0.14) { A.stato = s.colpi > 0 ? 'pompa' : 'ricarica'; A.t = 0; A.inseriti = 0; A.pompato = false; A.espulso = false; A.hud(); }
        if (A.stato === 'pompa') {
          const k = Math.min(1, A.t / 0.55), sn = THREE.MathUtils.smoothstep(k,0,.39)-THREE.MathUtils.smoothstep(k,.5,.95);
          pumpZ = sn * 0.11; rotZ = sn * 0.1; rotX = sn * 0.06; M.userData.otturatore.position.z = -0.045 + sn * 0.07;
          if (k > 0.35 && !A.espulso) { A.espulso = true; A.suono('pompa'); espelli(false); }
          if (k >= 1) { A.stato = 'pronta'; M.userData.otturatore.position.z = -0.045; }
        } else if (A.stato === 'ricarica') {
          const k = A.t, su = Math.min(1, k / 0.3), via = k > 1.55 ? Math.min(1, (k - 1.55) / 0.3) : 0, gira = su * (1 - via);
          rotZ = -0.85 * gira; rotX = 0.35 * gira; rotY = -0.25 * gira; giu = -0.03 * gira;
          cartuccia.visible = false;
          [0.4, 0.95].forEach((f0, i) => {
            if (A.inseriti > i) return;
            const kk = (k - f0) / 0.42;
            if (kk > 0 && kk < 1) { cartuccia.visible = true; const sale = kk < 0.55 ? kk / 0.55 : 1, spinge = kk > 0.55 ? (kk - 0.55) / 0.45 : 0; cartuccia.position.set(0, -0.16 + sale * 0.125, 0.03 - spinge * 0.09); cartuccia.rotation.x = Math.PI / 2 - (1 - sale) * 0.6; }
            if (kk >= 1) { A.inseriti++; if (s.scorta == null) s.colpi = Math.min(2, s.colpi + 1); A.suono('cartuccia'); A.hud(); }
          });
          if (k > 1.6) { const kp = Math.min(1, (k - 1.6) / 0.45), sn = Math.sin(kp * Math.PI); pumpZ = sn * 0.11; rotX += sn * 0.05; M.userData.otturatore.position.z = -0.045 + sn * 0.07; if (kp > 0.35 && !A.pompato) { A.pompato = true; A.suono('pompa'); } }
          if (k > 2.1) { A.stato = 'pronta'; ricaricato(s); cartuccia.visible = false; M.userData.otturatore.position.z = -0.045; A.hud(); }
        }
        M.userData.pompa.position.z = -0.37 + pumpZ;
        const mano=appoggi.fucile, t=A.stato==='ricarica'?A.t:0;
        const sfilo=THREE.MathUtils.smoothstep(t,.03,.39)-THREE.MathUtils.smoothstep(t,1.3,1.59);
        const arco=Math.sin(Math.PI*sfilo);
        // Richiama il polso gradualmente anche tra le due cartucce.
        const ritorno=t<.95 ? .82 : 1.37;
        const residuo=t>=ritorno ? 1-THREE.MathUtils.smoothstep(t,ritorno,ritorno+.13) : 0;
        const quota=cartuccia.visible?cartuccia.position.y:-.16+.125*residuo;
        mano.position.set(-.046*arco-.012*sfilo,quota*sfilo-.09*arco,sfilo*(.37+(cartuccia.visible?cartuccia.position.z:.03-.09*residuo)));
        mano.rotation.set(.24*arco,-.23*sfilo,-.32*arco);
      } else if (a === 'pistola') {
        const car = M.userData.carrello;
        if (A.stato === 'rinculo') { car.position.z = Math.sin(Math.min(1, A.t / 0.08) * Math.PI) * 0.035; if (A.t > 0.04 && !A.espulso) { A.espulso = true; espelli(true); } if (A.t > 0.09) { A.stato = s.colpi > 0 ? 'pronta' : 'ricarica'; A.t = 0; A.espulso = false; car.position.z = s.colpi > 0 ? 0 : 0.035; A.hud(); } }
        else if (A.stato === 'ricarica') {
          // il caricatore vuoto cade, quello pieno entra dal basso, il carrello torna avanti
          const k = A.t; rotZ = -0.45 * Math.min(1, k / 0.2) * (k > 1.15 ? Math.max(0, 1 - (k - 1.15) / 0.2) : 1); rotX = 0.25 * Math.min(1, k / 0.2);
          if (k < 0.35) { caricVecchio.position.y = -0.06 - k / 0.35 * 0.2; }
          else if (k < 0.95) { const kk = (k - 0.35) / 0.6; caricVecchio.position.y = -0.26 + Math.min(1, kk / 0.7) * 0.2; if (!A.inseriti && kk > 0.7) { A.inseriti = 1; A.suono('caricatore'); } }
          else caricVecchio.position.y = -0.06;
          if (k > 1.0) { car.position.z = k < 1.12 ? 0.035 : 0; if (!A.pompato && k > 1.12) { A.pompato = true; A.suono('carrello'); } }
          if (k > 1.35) { A.stato = 'pronta'; ricaricato(s); car.position.z = 0; caricVecchio.position.y = -0.06; A.hud(); }
        }
      } else if (a === 'revolver') {
        // un colpo alla volta: il cane torna su, il tamburo gira di uno; la ricarica apre il tamburo di lato e le cartucce entrano insieme
        const tb = M.userData.tamburo;
        if (A.stato === 'rinculo') { M.userData.cane.rotation.x = -0.5 + Math.min(1, A.t / 0.05) * 0.5; tb.rotation.z = (6 - s.colpi) * Math.PI / 3 * Math.min(1, A.t / 0.2); if (A.t > 0.28) { A.stato = s.colpi > 0 ? 'pronta' : 'ricarica'; A.t = 0; A.inseriti = 0; A.pompato = false; A.espulso = false; M.userData.cane.rotation.x = -0.5; A.hud(); } }
        else if (A.stato === 'ricarica') {
          const k = A.t; rotZ = 0.9 * Math.min(1, k / 0.25) * (k > 1.5 ? Math.max(0, 1 - (k - 1.5) / 0.25) : 1); rotX = 0.3 * Math.min(1, k / 0.25);
          tb.position.x = k > 0.25 && k < 1.4 ? -0.03 : 0; if (k > 0.4 && k < 1.2) tb.rotation.z += dt * 14;
          if (k > 0.45 && !A.espulso) { A.espulso = true; A.suono('cartuccia', 0.7); }
          if (k > 1.0 && !A.inseriti) { A.inseriti = 1; A.suono('caricatore'); }
          if (k > 1.42 && !A.pompato) { A.pompato = true; A.suono('carrello', 0.8); }
          if (k > 1.75) { A.stato = 'pronta'; ricaricato(s); tb.position.x = 0; A.espulso = false; A.hud(); }
        }
      } else if (GEN[a]) {
        // le armi nuove: il rinculo, il giro dell'otturatore (la carabina), la ricarica (caricatore, o il tamburo che gira)
        const G = GEN[a], U = M.userData;
        if (A.stato === 'rinculo' && A.t > G.cad) { A.stato = s.colpi > 0 ? (G.ciclo ? 'ciclo' : 'pronta') : 'ricarica'; A.t = 0; A.inseriti = 0; A.pompato = false; A.espulso = false; A.hud(); if (a === 'mitra' && A.stato === 'pronta') espelli(true); }
        if (A.stato === 'rinculo' && a === 'mitra' && U.otturatore) U.otturatore.position.z = U.ot0 + Math.sin(Math.min(1, A.t / G.cad) * Math.PI) * 0.03;
        if (A.stato === 'rinculo' && a === 'lanciagranate') U.tamburo.rotation.z = (6 - s.colpi) * Math.PI / 3 - (1 - Math.min(1, A.t / G.cad)) * Math.PI / 3;
        if (A.stato === 'ciclo') {
          const k = Math.min(1, A.t / G.ciclo), sn = Math.sin(k * Math.PI); rotZ = sn * 0.22; rotX = sn * 0.06;
          U.otturatore.rotation.z = Math.min(1, k * 3) * (1 - Math.max(0, k * 3 - 2)) * 1.1; U.otturatore.position.z = U.ot0 + sn * 0.06;
          if (k > 0.35 && !A.espulso) { A.espulso = true; A.suono('otturatore', 0.8); espelli(true); }
          if (k >= 1) { A.stato = 'pronta'; U.otturatore.position.z = U.ot0; U.otturatore.rotation.z = 0; }
        } else if (A.stato === 'ricarica') {
          const k = A.t, su = Math.min(1, k / 0.3), via = k > G.ric - 0.3 ? Math.min(1, (k - G.ric + 0.3) / 0.3) : 0, gira = su * (1 - via);
          rotZ = (a === 'lanciagranate' ? 0.7 : -0.6) * gira; rotX = 0.3 * gira; giu = -0.03 * gira;
          if (U.caric) U.caric.position.y = -0.025 - (k > 0.3 && k < G.ric * 0.7 ? Math.sin(Math.min(1, (k - 0.3) / (G.ric * 0.4)) * Math.PI) * 0.22 : 0);
          if (U.tamburo && k > 0.4 && k < G.ric - 0.5) U.tamburo.rotation.z += dt * 9;
          if (k > 0.45 && !A.espulso) { A.espulso = true; A.suono('caricatore', 0.8); }
          if (k > G.ric * 0.62 && !A.inseriti) { A.inseriti = 1; A.suono(a === 'lanciagranate' ? 'cartuccia' : 'caricatore'); }
          if (k > G.ric * 0.8 && !A.pompato) { A.pompato = true; A.suono(a === 'carabina' ? 'otturatore' : 'carrello', 0.8); }
          if (k > G.ric) { A.stato = 'pronta'; ricaricato(s); if (U.caric) U.caric.position.y = -0.025; if (U.tamburo) U.tamburo.rotation.z = 0; A.espulso = false; A.hud(); }
        }
      } else if (MISCHIA[a]) {
        if (A.stato === 'fendente') {
          const k = Math.min(1, A.t / (a === 'piccone' ? 0.62 : a === 'mazza' ? 0.9 : 0.42)), v = a === 'piccone' || a === 'mazza' ? 1 : A.verso;
          // carica (0 - 0.3), taglio (0.3 - 0.6), ritorno
          const fase = k < 0.3 ? k / 0.3 : k < 0.62 ? 1 + (k - 0.3) / 0.32 : 2 + (k - 0.62) / 0.38;
          if (fase < 1) { rotZ = v * 0.9 * fase; rotX = -0.5 * fase; avX = v * 0.12 * fase; }
          else if (fase < 2) { const f = fase - 1; rotZ = v * (0.9 - 2.2 * f); rotX = -0.5 + 1.3 * f; avX = v * (0.12 - 0.34 * f); scia.visible = true; scia.rotation.z = v > 0 ? Math.PI * 0.15 - f * 2.4 : Math.PI * 0.85 + f * 2.4; scia.material.opacity = 0.9 * (1 - Math.abs(f - 0.5) * 2); if (f > 0.35 && !A.colpito) { A.colpito = true; taglia(); } }
          else { const f = fase - 2; rotZ = v * (-1.3 * (1 - f)); rotX = 0.8 * (1 - f); avX = v * -0.22 * (1 - f); scia.visible = false; }
          if (a === 'piccone' || a === 'mazza') { scia.visible = false; rotZ *= 0.4; avX *= 0.3; const am = a === 'mazza' ? 1.25 : 1; rotX = am * (fase < 1 ? -0.9 * fase : fase < 2 ? -0.9 + 2.1 * (fase - 1) : 1.2 * (3 - fase)); }
          if (k >= 1) { A.stato = 'pronta'; scia.visible = false; }
        }
      }
      if (M.userData.anima) { qA.t = t; qA.dt = dt; qA.stato = A.stato; qA.tempo = A.t; qA.colpi = s.colpi; qA.max = s.max; qA.ric = GEN[a].ric; qA.spara = A.stato === 'rinculo' || (A.grilletto && s.colpi > 0 && A.stato === 'pronta'); M.userData.anima(qA); }
      const B = BASE[a];
      // LA MIRA: tasto destro (o C, o MIRA sul telefono). L'arma sale al centro, la vista si stringe, il mouse rallenta
      const vuole = A.miraSu && !MISCHIA[a] && A.stato !== 'ricarica' ? 1 : 0;
      A.mira = (A.mira || 0) + (vuole - (A.mira || 0)) * Math.min(1, dt * 12);
      const cam = ctx.camera; if (A.fov0 == null) A.fov0 = cam.fov;
      const fov = A.fov0 - (A.fov0 - (a === 'pistola' || a === 'revolver' ? 46 : a === 'carabina' ? 22 : 52)) * A.mira; if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
      st.sens = 1 - (a === 'carabina' ? 0.72 : 0.5) * A.mira;
      A.apri = Math.max(0, (A.apri || 0) - dt * 2.2);
      const mm = A.mira, cX = B.x * (1 - mm * 0.97), cY = B.y + mm * ((MIRINO[a] ?? B.y + .085) - B.y);
      $('mirino').style.transform = `scale(${(0.55 + (1 - mm) * 0.45 + (mv > 0.1 ? 0.35 : 0) + (A.apri || 0) * 0.6).toFixed(3)})`;
      const kR = a === 'lanciafiamme' || a === 'occhio' ? .10 : a === 'fucile' || a === 'carabina' ? 1 : a === 'mitra' ? 0.35 : a === 'lanciagranate' ? 0.8 : 0.5;
      prese[a].userData.premi(rc);
      if (a !== 'fucile' && appoggi[a]) { const ap = appoggi[a], D = a === 'pistola' ? 1.35 : a === 'revolver' ? 1.75 : GEN[a] ? GEN[a].ric : 0, sm = THREE.MathUtils.smoothstep, k = A.stato === 'ricarica' && D ? sm(A.t, D * .08, D * .30) - sm(A.t, D * .62, D * .86) : A.stato === 'ciclo' ? 0 : 0; ap.position.copy(ap.userData.p0); ap.position.y -= .20 * k; ap.position.z += .05 * k; ap.position.x -= .04 * k; }   // la sinistra va a prendere il caricatore e torna
      const proporzione=Math.min(1,ctx.camera.aspect*1.42);
      vm.position.set(cX*proporzione + (Math.sin(A.bob) * bA - lagX * 0.08) * (1 - mm * 0.7) + avX, cY + (Math.abs(Math.cos(A.bob)) * bA * 0.8 - lagY * 0.06) * (1 - mm * 0.7) + giu, B.z - .16*(1-proporzione) + mm * (a === 'carabina' ? 0.1 : a === 'pistola' || a === 'revolver' ? -0.05 : -0.12) + rc * 0.1 * kR);
      vm.rotation.set(rc * (a === 'lanciafiamme' || a === 'occhio' ? .02 : a === 'balestra' ? .10 : a === 'fucile' || a === 'carabina' ? 0.24 : a === 'mitra' ? 0.08 : 0.35) + rotX + lagY * 0.3, rotY + lagX * 0.4 + (a==='fucile'?.145*(1-mm)*proporzione:0), rotZ + Math.sin(A.bob * 0.5) * bA * 2);
      if (nuovi) {   // l'arma si gira verso il punto toccato, e poi torna
        const p = A.punta, k = Math.min(1, dt * (p ? 26 : 7)); A.pX = (A.pX || 0) + ((p ? p.x : 0) - (A.pX || 0)) * k; A.pY = (A.pY || 0) + ((p ? p.y : 0) - (A.pY || 0)) * k;
        if (Math.abs(A.pX) + Math.abs(A.pY) > .004) { vm.rotation.y -= A.pX * .55; vm.rotation.x += A.pY * .34; vm.position.x += A.pX * .05; vm.position.y += A.pY * .03; }
      }
      const kL = Math.max(1, Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) / Math.tan(THREE.MathUtils.degToRad(FV) / 2)); lenteA.scale.set(kL, kL, 1); lenteA.updateMatrixWorld(true);
      if(vm.visible){
        prese[a].userData.segui(lenteA);
        appoggi[a]?.userData.segui(lenteA);
      }
      if (a === 'carabina') { const cieco = mm > 0.85; M.visible = !cieco; $('mirino').style.display = cieco ? 'none' : 'block'; mirinoC.style.display = cieco ? 'block' : 'none'; } else mirinoC.style.display = 'none';
      lampo.visible = A.rinculo > 0.85 && !MISCHIA[a] && !SEGRETE[a]; luceSparo.intensity *= 0.55;
      const S = A.stanza;
      if (S && A.rinculo > 0.4 && !MISCHIA[a] && !SEGRETE[a]) { lampo.getWorldPosition(tmp); S.g.worldToLocal(tmp); S.effetti.emetti(tmp, new THREE.Vector3(0, 0.6, 0), 1, 0.5, COLORI.FUMO, 0.3); }
    }
    if (!A.morto && A.vita < 100 && performance.now() / 1000 - A.ultimoDanno > 4) { A.vita = Math.min(100, A.vita + dt * 22); A.hud(); }   // 4 secondi senza colpi: si ricarica
    const ro = $('rosso'); ro.style.opacity = Math.max(+ro.style.opacity - dt * 1.2, (100 - A.vita) / 220);
    if (A.morto) { A.morto += dt; if (A.morto > 3.1) { A.morto = 0; A.vita = 100; ctx.viaggio.enable(true); A.hud(); if (A.stanza && A.stanza.morte) A.stanza.morte(); else if (ctx.entra) ctx.entra('codice'); else if (A.stanza && A.stanza.rinasci) A.stanza.rinasci(); } }   // si riavvia: si ricompare nella hall dell'hotel
  };
  function espelli(pist) {
    const S = A.stanza; if (!S) return;
    const b = bossolo(pist); modelli[A.arma].localToWorld(tmp.set(0.04, 0.03, -0.05)); S.g.worldToLocal(tmp); b.position.copy(tmp); S.g.add(b);
    ctx.camera.getWorldDirection(avanti);
    S.effetti.lancia(b, new THREE.Vector3(-avanti.z * 2.4 + avanti.x * 0.3, 2.2, avanti.x * 2.4 + avanti.z * 0.3), new THREE.Vector3(10, 5, 16), true);
  }
  A.mani = mani(ctx, A, { telefono, guantoM, puntaVerso, COLORI });   // il corpo a corpo: pugni, spallata, pestone, afferra, strappa, lancia, schianta
  A.hud();
  return A;
}


/* ======================= L'ORDA: le margherite di una stanza ======================= */
export function orda(g, E, A, opt) {
  const nemici = [], libero = opt.libero, terra = opt.terra || (() => 0);
  const tmp = new THREE.Vector3(), su = new THREE.Vector3(0, 1, 0);
  const STATI_A_TERRA = { aterra: 1, feto: 1 };
  let ultimoAllarme = -99;
  function nuova(seed, pos, stato, extra = {}) {
    const n = margherita(seed, { hi: opt.hi, ombre: opt.ombre });
    n.g.position.set(pos.x, terra(pos.x, pos.z), pos.z); n.g.rotation.y = pos.ry != null ? pos.ry : Math.random() * 6.28; g.add(n.g);
    Object.assign(n, { stato, fase: Math.random() * 10, t: 0, hp: { testa: 2, busto: 9, bacino: 6, braccio: [3, 3], avambraccio: [2, 2], coscia: [4, 4], stinco: [3, 3] }, via: { braccio: [0, 0], avambraccio: [0, 0], coscia: [0, 0], stinco: [0, 0] }, colpo: 0, attacco: 0, morto: 0, sparisci: 60, th: 0, om: 0, vy: 0, salto: 0, alza: 0, emerge: 0 }, extra);
    n.parti.forEach(m => { m.userData.nem = n; });
    if (stato === 'aterra') { mettiPosa(n, Math.random() < 0.5 ? POSE.prono : POSE.supino); n.posaTerra = leggiPosa(n); }
    else if (stato === 'feto') { mettiPosa(n, POSE.feto); n.posaTerra = leggiPosa(n); }
    else mettiPosa(n, IN_PIEDI);
    if (extra.passeggino) { extra.passeggino.position.set(pos.x, terra(pos.x, pos.z), pos.z); g.add(extra.passeggino); }
    nemici.push(n);
    return n;
  }
  const gambeVia = n => (n.via.coscia[0] || n.via.stinco[0] ? 1 : 0) + (n.via.coscia[1] || n.via.stinco[1] ? 1 : 0);
  const bracciaVia = n => (n.via.braccio[0] || n.via.avambraccio[0] ? 1 : 0) + (n.via.braccio[1] || n.via.avambraccio[1] ? 1 : 0);
  function cadi(n, dir, morto) {
    // la caduta vera: ruota sui piedi, accelera con la gravita'
    const fw = T.set(Math.sin(n.g.rotation.y), 0, Math.cos(n.g.rotation.y));
    const verso = dir ? (fw.dot(dir) >= 0 ? 1 : -1) : 1;
    n.cade = { verso, th: n.perno.rotation.x, om: verso * (morto ? 1.6 : 0.8), finito: false, morto };
  }
  function stacca(n, gruppo, dir, tipo, i) {
    const padre = gruppo.parent, posLoc = gruppo.position.clone();
    gruppo.traverse(o => { if (o.isMesh) o.userData.via = true; });
    // il pezzo: con l'osso che esce e la carne
    const R = risorse();
    const capo = new THREE.Mesh(forma(R, 'capo', () => new THREE.SphereGeometry(0.045, 10, 8)), R.carneM); capo.scale.set(1, 0.4, 1); gruppo.add(capo);
    const os2 = new THREE.Mesh(forma(R, 'os2', () => new THREE.CylinderGeometry(0.01, 0.013, 0.07, 6)), R.ossoM); os2.position.y = 0.03; gruppo.add(os2);
    E.getta(gruppo, dir);
    const mon = new THREE.Mesh(forma(R, 'moncone', () => new THREE.SphereGeometry(0.05, 10, 8)), R.carneM); mon.position.copy(posLoc); mon.scale.set(1, 0.45, 1); padre.add(mon);
    const os = new THREE.Mesh(forma(R, 'os', () => new THREE.CylinderGeometry(0.01, 0.014, 0.08, 6)), R.ossoM); os.position.copy(posLoc); os.position.y -= 0.03; padre.add(os);
    E.zampillo(padre, posLoc, 3.2, null);
    n.via[tipo][i] = 1;
    if (tipo === 'braccio') n.via.avambraccio[i] = 1; if (tipo === 'coscia') n.via.stinco[i] = 1;
    A.suono('osso', 0.7);
  }
  function uccidi(n, dir) {
    if (n.morto) return;
    n.morto = 0.001; n.stato = 'morto'; A.suono('urlo', 0.5);
    if (!n.cade) cadi(n, dir, true); else n.cade.morto = true;
    n.g.getWorldPosition(tmp); g.worldToLocal(tmp); E.chiazza(tmp.x + dir.x * 0.7, tmp.z + dir.z * 0.7, 1.5 + Math.random());
    if (opt.morte) opt.morte(n, tmp.clone());
  }
  function colpisci(m, punto, dir, forza, taglio) {
    const n = m.userData.nem; if (!n) return;
    const tipo = m.userData.parte, i = m.userData.lato;
    tmp.copy(punto); g.worldToLocal(tmp);
    E.emetti(tmp, dir, Math.round(10 + forza * 20), 2.2 + forza * 2.2, COLORI.ROSSO, 0.9);
    if (Math.random() < 0.6) E.chiazza(tmp.x + dir.x * (0.8 + Math.random()), tmp.z + dir.z * (0.8 + Math.random()), 0.35 + Math.random() * 0.5);
    n.colpo = 0.28; n.spintaColpo = dir.clone().setY(0).multiplyScalar(0.7 * forza); n.parteColpita = tipo;
    if (!n.morto && (n.stato in STATI_A_TERRA || n.stato === 'vaga' || n.stato === 'passeggino' || n.stato === 'immobile')) { if (n.stato in STATI_A_TERRA) { n.stato = 'rialza'; n.alza = 0; n.posaInizio = leggiPosa(n); } else n.stato = 'insegue'; lasciaPasseggino(n); }
    const danno = taglio ? 99 : Math.ceil(forza * 1.4);
    if (taglio && tipo === 'testa' && n.fiore.visible) {
      // la katana: la testa vola via intera, lo stelo spruzza
      n.fiore.traverse(o => { if (o.isMesh) o.userData.via = true; });
      E.getta(n.fiore, dir); E.zampillo(n.collo, new THREE.Vector3(0, 0.27, 0), 4.5, null); E.petali(tmp, dir, 8);
      A.suono('taglio'); uccidi(n, dir); return;
    }
    if (taglio && (tipo === 'busto' || tipo === 'bacino')) { n.hp[tipo] -= 5; E.emetti(tmp, dir, 60, 3.5, COLORI.ROSSO, 1.2); E.chiazza(tmp.x, tmp.z, 0.9); if (n.hp[tipo] <= 0) uccidi(n, dir); return; }
    if (tipo === 'testa') {
      n.hp.testa -= danno;
      if (n.hp.testa <= 0 && n.fiore.visible) {
        n.fiore.getWorldPosition(tmp); g.worldToLocal(tmp);
        E.petali(tmp, dir, 26); E.emetti(tmp, dir, 70, 4.5, COLORI.PETALO, 1.6); E.emetti(tmp, dir, 40, 3.5, COLORI.GIALLO, 1.4); E.emetti(tmp, dir, 60, 3.2, COLORI.ROSSO, 1.2);
        n.fiore.visible = false; n.fiore.traverse(o => { if (o.isMesh) o.userData.via = true; });
        E.zampillo(n.collo, new THREE.Vector3(0, 0.27, 0), 4, null);
        uccidi(n, dir);
      }
    } else if (tipo === 'busto' || tipo === 'bacino') {
      n.hp[tipo] -= danno;
      if (n.hp[tipo] <= 0) { E.emetti(tmp, dir, 70, 4.2, COLORI.ROSSO, 1.3); uccidi(n, dir); }
    } else {
      n.hp[tipo][i] -= danno;
      if (n.hp[tipo][i] <= 0 && !n.via[tipo][i]) {
        const parte = tipo === 'braccio' ? n.braccia[i].spalla : tipo === 'avambraccio' ? n.braccia[i].gomito : tipo === 'coscia' ? n.gambe[i].anca : n.gambe[i].ginocchio;
        E.emetti(tmp, dir, 60, 4, COLORI.ROSSO, 1.2);
        stacca(n, parte, dir, tipo, i);
        if (!n.morto) {
          const gv = gambeVia(n);
          if (gv === 2 && n.stato !== 'striscia') { n.stato = 'cade'; cadi(n, dir, false); A.suono('urlo', 0.5); }
          else if (gv === 1 && n.stato !== 'striscia' && !(n.stato in STATI_A_TERRA) && n.stato !== 'rialza') { n.stato = 'barcolla'; n.t = 0; }
        }
      }
    }
  }
  function lasciaPasseggino(n) { if (n.passeggino && !n.lasciato) { n.lasciato = true; n.pv = 0.6; } }

  /* ---- l'animazione ---- */
  const posaCamminata = (n, ph, amp, corsa, zoppo) => {
    n.bacino.position.y = 0.95 + Math.abs(Math.sin(ph)) * 0.035 * amp;
    n.bacino.rotation.z = 0;
    n.busto.rotation.x += ((corsa ? 0.34 : 0.07) - n.busto.rotation.x) * 0.15;
    n.gambe.forEach((b, i) => { const s = Math.sin(ph + i * Math.PI); b.anca.rotation.x = -s * amp * 0.75; b.ginocchio.rotation.x = Math.max(0, -Math.sin(ph + i * Math.PI + 1.2)) * amp * 1.35; });
    if (n.attacco <= 0) n.braccia.forEach((b, i) => { const s = Math.sin(ph + i * Math.PI); b.spalla.rotation.x = corsa ? -1.0 - s * 0.45 : s * amp * 0.6; b.spalla.rotation.z = b.k * (corsa ? 0.25 : 0.08); b.gomito.rotation.x = corsa ? -0.7 : -0.15 - Math.max(0, s) * 0.3; });
  };
  /* IL PASSO: prima andavano dritte verso di te e, se c'era un muro, giravano
     su se stesse sul posto. Adesso guardano avanti di mezzo metro: se e' chiuso
     provano a destra e a sinistra (prima dal lato che stavano gia' aggirando),
     scivolano lungo il muro, e se in un secondo e mezzo non hanno fatto strada
     cambiano lato. */
  /* LA STRADA: nel mondo aperto non basta andare dritte. Una griglia sopra il mondo (opt.griglie)
     sa dove si cammina; dal punto dove sei tu si allarga un'onda (BFS) che segna quanti passi
     mancano da ogni cella. Chi ti insegue scende l'onda: gira gli angoli, prende la strada
     lunga se quella corta non c'e', esce dai vicoli ciechi. Si ricalcola quando cambi cella. */
  const griglie = (opt.griglie || []).map(G => ({ ...G, nx: Math.ceil((G.x1 - G.x0) / G.S), nz: Math.ceil((G.z1 - G.z0) / G.S), ok: null, pc: -1, t: -9 }));
  const grigliaDi = (x, z) => griglie.find(G => x >= G.x0 && x < G.x1 && z >= G.z0 && z < G.z1);
  function prepara(G) {
    if (G.ok) return;
    const N = G.nx * G.nz; G.ok = new Uint8Array(N); G.dist = new Int32Array(N); G.coda = new Int32Array(N);
    for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) G.ok[j * G.nx + i] = libero(G.x0 + (i + 0.5) * G.S, G.z0 + (j + 0.5) * G.S) ? 1 : 0;
  }
  const VIC = [[1, 0, 2], [-1, 0, 2], [0, 1, 2], [0, -1, 2], [1, 1, 3], [1, -1, 3], [-1, 1, 3], [-1, -1, 3]];
  function onda(G, cam, t) {
    const ci = Math.floor((cam.x - G.x0) / G.S), cj = Math.floor((cam.z - G.z0) / G.S); if (ci < 0 || cj < 0 || ci >= G.nx || cj >= G.nz) return;
    const pc = cj * G.nx + ci; if (pc === G.pc && t - G.t < 2) return; G.pc = pc; G.t = t;
    bfs(G, pc, G.dist, G.coda);
  }
  // un'onda ferma, verso un punto che non si muove (la bandiera da riprendere): si calcola una volta sola
  const campi = new Map();
  function campoVerso(x, z) {
    const G = grigliaDi(x, z); if (!G) return null; prepara(G);
    const ci = Math.floor((x - G.x0) / G.S), cj = Math.floor((z - G.z0) / G.S), pc = cj * G.nx + ci, k = G.x0 + ':' + pc;
    if (campi.has(k)) return campi.get(k);
    const c = { G, dist: new Int32Array(G.nx * G.nz) }; bfs(G, pc, c.dist, G.coda); campi.set(k, c); return c;
  }
  function bfs(G, pc, D, Q) {
    const ok = G.ok, nx = G.nx; D.fill(-1); D[pc] = 0;
    // una coda a costi 2 (dritto) e 3 (in diagonale): due passate bastano a dare una distanza buona
    let a = 0, b = 0; Q[b++] = pc;
    while (a < b) {
      const c = Q[a++], i = c % nx, j = (c / nx) | 0, dc = D[c];
      for (const [di, dj, k] of VIC) {
        const i2 = i + di, j2 = j + dj; if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= G.nz) continue;
        const c2 = j2 * nx + i2; if (!ok[c2]) continue;
        if (di && dj && (!ok[j * nx + i2] || !ok[j2 * nx + i])) continue;   // niente angoli tagliati
        if (D[c2] === -1 || D[c2] > dc + k) { if (D[c2] === -1) Q[b++] = c2; D[c2] = dc + k; }
      }
    }
  }
  // dove andare: due celle piu' in giu' lungo l'onda
  function via(G, x, z, Dx) {
    let i = Math.floor((x - G.x0) / G.S), j = Math.floor((z - G.z0) / G.S); const nx = G.nx, D = Dx || G.dist;
    if (i < 0 || j < 0 || i >= nx || j >= G.nz) return null;
    let c = j * nx + i;
    if (D[c] < 0) { let best = -1; for (const [di, dj] of VIC) { const c2 = (j + dj) * nx + i + di; if (D[c2] >= 0 && (best < 0 || D[c2] < D[best])) best = c2; } if (best < 0) return null; c = best; }   // sei finita in una cella «chiusa» (un mobile): la vicina buona
    for (let s = 0; s < 2; s++) { const ci = c % nx, cj = (c / nx) | 0; let best = c; for (const [di, dj] of VIC) { const i2 = ci + di, j2 = cj + dj; if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= G.nz) continue; const c2 = j2 * nx + i2; if (D[c2] >= 0 && D[c2] < D[best] && (!di || !dj || (G.ok[cj * nx + i2] && G.ok[j2 * nx + ci]))) best = c2; } if (best === c) break; c = best; }
    return { x: G.x0 + (c % nx + 0.5) * G.S, z: G.z0 + (((c / nx) | 0) + 0.5) * G.S };
  }
  let Gora = null;
  const PROVE = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.9, -1.9, 2.6, -2.6];
  function passo(n, vel, dt) {
    const pos = n.g.position, base = n.g.rotation.y, lato = n.aggira || (n.aggira = Math.random() < 0.5 ? 1 : -1);
    let scelto = null;
    for (const o of PROVE) {
      const a = base + o * lato, cx = Math.sin(a), cz = Math.cos(a);
      if (libero(pos.x + cx * 0.55, pos.z + cz * 0.55) && libero(pos.x + cx * vel * dt, pos.z + cz * vel * dt)) { scelto = o * lato; break; }
    }
    let mosso = false;
    if (scelto !== null) {
      const a = base + scelto, sx = pos.x + Math.sin(a) * vel * dt, sz = pos.z + Math.cos(a) * vel * dt;
      pos.x = sx; pos.z = sz; mosso = true;
      if (scelto) n.g.rotation.y += scelto * Math.min(1, dt * 5);   // il corpo segue la strada che prende
    } else {   // chiusa davanti: almeno scivola lungo il muro
      const sx = pos.x + Math.sin(base) * vel * dt, sz = pos.z + Math.cos(base) * vel * dt;
      if (libero(sx, pos.z)) { pos.x = sx; mosso = true; } else if (libero(pos.x, sz)) { pos.z = sz; mosso = true; }
    }
    // incastrata? cambia lato
    n.trT = (n.trT || 0) + dt;
    if (n.trT > 1.5) { const fatto = n.trP ? Math.hypot(pos.x - n.trP.x, pos.z - n.trP.z) : 9; if (fatto < 0.35 * vel) { n.aggira = -lato; n.g.rotation.y += lato * 1.2; } n.trP = { x: pos.x, z: pos.z }; n.trT = 0; }
    return mosso;
  }
  function anima(n, t, dt, cam, vicino) {
    const pos = n.g.position, terraY = terra(pos.x, pos.z);
    // la caduta: un pendolo rovesciato, con la gravita'
    if (n.cade && !n.cade.finito) {
      const c = n.cade, L = 0.95;
      c.om += c.verso * (9.8 / L) * Math.max(0.15, Math.abs(Math.sin(c.th))) * dt;
      c.th += c.om * dt;
      if (Math.abs(c.th) >= 1.48) { c.th = 1.48 * c.verso; if (Math.abs(c.om) > 1.2) { c.om = -c.om * 0.22; A.suono('tonfo', 0.6); E.chiazza(pos.x + Math.sin(n.g.rotation.y) * c.verso * 0.9, pos.z + Math.cos(n.g.rotation.y) * c.verso * 0.9, 0.6 + Math.random() * 0.6); } else { c.om = 0; c.finito = true; if (!c.morto) { if (c.rialza && gambeVia(n) < 2) { n.stato = 'stordito'; n.t = 0; } else n.stato = 'striscia'; } } }
      n.perno.rotation.x = c.th; n.perno.position.y = 0.13 * Math.abs(Math.sin(c.th));
      n.braccia.forEach(b => { b.spalla.rotation.x += (-c.verso * 1.8 - b.spalla.rotation.x) * dt * 3; b.spalla.rotation.z += (b.k * 0.8 - b.spalla.rotation.z) * dt * 3; });
      n.collo.rotation.x += (c.verso * 0.6 - n.collo.rotation.x) * dt * 3;
      pos.y = terraY;
      if (c.morto) n.morto += dt;
      return;
    }
    if (n.morto) {
      n.morto += dt;
      if (n.morto < 2.2) { const s = Math.max(0, 2.2 - n.morto); n.braccia[0].gomito.rotation.x = -0.3 + Math.sin(t * 38) * 0.18 * s; n.gambe[1].ginocchio.rotation.x = 0.2 + Math.max(0, Math.sin(t * 31)) * 0.25 * s; }   // gli spasmi
      n.sparisci -= dt; pos.y = terraY - (n.sparisci < 3 ? (3 - n.sparisci) * 0.15 : 0);
      return;
    }
    // SPINTA: scivola indietro sbracciandosi; se c'e' un muro ci sbatte; se il colpo era forte cade
    if (n.spinta) {
      const s = n.spinta, v = Math.hypot(s.x, s.z) || 0.001, nx = pos.x + s.x * dt, nz = pos.z + s.z * dt, dir = T2.set(s.x / v, 0, s.z / v);
      n.busto.rotation.x += (-0.55 * Math.min(1, v / 4) - n.busto.rotation.x) * Math.min(1, dt * 14); n.collo.rotation.x = 0.5;
      n.braccia.forEach((b, i) => { b.spalla.rotation.x = -1.5 + Math.sin(t * 22 + i * 3) * 0.6; b.spalla.rotation.z = b.k * 0.9; });
      pos.y = terraY;
      if (n.stato !== 'striscia' && !libero(nx, nz)) {
        n.spinta = null;
        if (v > 1.8) {
          tmp.set(pos.x, terraY + 1.3, pos.z); E.emetti(tmp, dir.clone().negate(), 40, 2.6, COLORI.ROSSO, 1.1); E.chiazza(pos.x, pos.z, 0.7);
          A.suono('tonfo', 0.9); A.suono('osso', 0.6); n.hp.busto -= 1.5 + v * 0.9;
          if (n.hp.busto <= 0) { uccidi(n, dir.clone()); return; }
        }
        cadi(n, dir.clone(), false); n.cade.om *= 2.4; n.cade.rialza = true; n.stato = 'cade';
        return;
      }
      if (libero(nx, nz)) { pos.x = nx; pos.z = nz; }
      const k = Math.max(0, v - dt * 7.5) / v; s.x *= k; s.z *= k;
      if (v * k < 0.35) { n.spinta = null; if (s.cade && n.stato !== 'striscia') { cadi(n, dir.clone(), false); n.cade.om *= 2.4; n.cade.rialza = true; n.stato = 'cade'; } }
      return;
    }
    // STORDITO: e' caduto per una spinta, o l'hai lanciato. Un momento a terra, poi si rialza
    if (n.stato === 'stordito') {
      n.t += dt; pos.y = terraY;
      n.braccia[0].gomito.rotation.x = -0.4 + Math.sin(t * 17) * 0.15 * Math.max(0, 1.2 - n.t); n.collo.rotation.x += (0.3 - n.collo.rotation.x) * dt * 2;
      if (n.t > 1.5) { n.stato = 'rialza'; n.alza = 0; n.posaInizio = leggiPosa(n); n.cade = null; A.suono('urlo', 0.3); }
      return;
    }
    // LA DISCOTECA: quando l'occhio diventa la palla, tutte ballano e nessuna attacca
    if (balla && !(n.stato in STATI_A_TERRA) && n.stato !== 'rialza') { danza(n, t, dt, terraY); return; }
    // L'EMERSIONE: escono dal tombino, si tirano su con le braccia
    if (n.stato === 'emerge') {
      n.emerge += dt / 1.8; const k = Math.min(1, n.emerge), e = k * k * (3 - 2 * k);
      pos.y = terraY - 1.9 * (1 - e);
      n.braccia.forEach((b, i) => { b.spalla.rotation.x = -2.8 + e * 2.2 + Math.sin(t * 9 + i * 3) * 0.25 * (1 - e); b.gomito.rotation.x = -0.3 - (1 - e) * 0.6; });
      n.collo.rotation.x = -0.5 + Math.sin(t * 40) * 0.08; n.fiore.rotation.z = Math.sin(t * 30) * 0.2;
      if (k >= 1) { n.stato = 'scatto'; n.scatto = 0.35; pos.y = terraY; A.suono('urlo', 0.35); }
      return;
    }
    // si circonda, non si fa la fila: da lontano ognuna punta un posto suo intorno a te
    // L'ASSALTO: quelle di un'ondata vanno alla bandiera (n.assalto), finche' non arrivi tu vicino
    const as = n.assalto, assalta = !!(as && !as.finito && Math.hypot(cam.x - pos.x, cam.z - pos.z) > 8), mira = assalta ? as : cam;
    const giro = n.lato ?? (n.lato = Math.random() * 6.283), dist0 = Math.hypot(mira.x - pos.x, mira.z - pos.z), off = dist0 > 3.2 ? Math.min(1.6, (dist0 - 3.2) * 0.3) : 0;
    let tx = mira.x + Math.cos(giro) * off, tz = mira.z + Math.sin(giro) * off;
    const inMarcia = n.stato === 'insegue' || n.stato === 'striscia' || n.stato === 'saltella' || n.stato === 'scatto';
    if (assalta) { if (dist0 > 3 && inMarcia && as.campo && grigliaDi(pos.x, pos.z) === as.campo.G) { const v = via(as.campo.G, pos.x, pos.z, as.campo.dist); if (v) { tx = v.x; tz = v.z; } } }
    else if (dist0 > 3 && Gora && inMarcia && grigliaDi(pos.x, pos.z) === Gora) { const v = via(Gora, pos.x, pos.z); if (v) { tx = v.x; tz = v.z; } }   // lontana: segue la strada, non la linea d'aria
    const dx = tx - pos.x, dz = tz - pos.z, dist = dist0;
    const dirV = Math.atan2(dx, dz); let dA = dirV - n.g.rotation.y; while (dA > Math.PI) dA -= 6.283; while (dA < -Math.PI) dA += 6.283;
    const gv = gambeVia(n), bv = bracciaVia(n);
    let vel = 0, corsa = 0;
    if (n.colpo > 0) {
      n.colpo -= dt; const k = n.colpo / 0.28;
      if (n.stato !== 'striscia') { pos.x += n.spintaColpo.x * dt * 3; pos.z += n.spintaColpo.z * dt * 3; n.busto.rotation.x = -0.45 * k; n.collo.rotation.x = -0.6 * k; }
    }
    // a terra: aspettano. Quando arrivi vicino si alzano
    if (n.stato in STATI_A_TERRA) {
      const dist = Math.hypot(cam.x - pos.x, cam.z - pos.z);
      if (n.stato === 'feto') { n.busto.rotation.x = n.posaTerra.tx + Math.sin(t * 1.3 + n.fase) * 0.03; n.braccia[0].gomito.rotation.x = n.posaTerra.gx[0] + Math.sin(t * 7) * (Math.random() < 0.02 ? 0.3 : 0.01); }   // respira, trema
      if (balla || (vicino && dist < (n.stato === 'feto' ? 7 : 13))) { n.stato = 'rialza'; n.alza = 0; n.posaInizio = leggiPosa(n); A.suono('urlo', 0.4); }
      pos.y = terraY; return;
    }
    if (n.stato === 'rialza') {
      // si tira su: prima sulle braccia, poi in ginocchio, poi in piedi, a scatti
      n.alza += dt / (n.posaInizio.pz ? 2.4 : 1.9);
      const k = Math.min(1, n.alza), e = k * k * (3 - 2 * k);
      const mezzo = { ...IN_PIEDI, px: n.posaInizio.px * 0.4, pz: n.posaInizio.pz * 0.3, py: -0.4, tx: 0.8, cx: 0.6, sx: [-0.4, -0.5], gx: [-0.6, -0.5], ax: [-1.6, -0.6], kx: [1.8, 1.4] };
      const liscia = x => x * x * (3 - 2 * x);
      const p = k < 0.5 ? mescola(n.posaInizio, mezzo, liscia(k / 0.5)) : mescola(mezzo, IN_PIEDI, liscia((k - 0.5) / 0.5));
      if (Math.random() < 0.15) p.cx += (Math.random() - 0.5) * 0.8;   // gli scatti della testa
      if (gv > 0) { p.py = Math.min(p.py, -0.05); }
      mettiPosa(n, p); n.fiore.rotation.z = Math.sin(t * 50) * 0.08 * (1 - k);
      n.g.rotation.y += dA * Math.min(1, dt * 2) * k;
      if (k >= 1) { n.stato = gv === 2 ? 'striscia' : gv === 1 ? 'saltella' : balla ? 'vaga' : 'scatto'; n.scatto = 0.4; if (gv === 2) { mettiPosa(n, POSE.prono); } }
      pos.y = terraY; return;
    }
    // vedere: davanti a se', non troppo lontano; da vicino si sente anche dietro
    if (n.stato === 'immobile') {
      if (n.svegliata != null) { n.svegliata -= dt; n.collo.rotation.x += (-0.3 - n.collo.rotation.x) * dt * 8; n.g.rotation.y += dA * Math.min(1, dt * 7); n.fiore.rotation.z = Math.sin(t * 70) * 0.1; if (n.svegliata <= 0) { n.stato = 'scatto'; n.scatto = 0.3; } }
      else { n.collo.rotation.x = (n.guardaSu ? -0.45 : 0.75) + Math.sin(t * 0.4 + n.fase) * 0.04; n.busto.rotation.x = n.guardaSu ? -0.05 : 0.25;   /* guardaSu: le margherite che fissano lo schermo */ n.braccia.forEach(b => { b.spalla.rotation.x = 0.05; b.gomito.rotation.x = -0.05; }); if (vicino && dist < 3.2) n.svegliata = 0.4; }
      pos.y = terraY; return;
    }
    if ((n.stato === 'vaga' || n.stato === 'passeggino') && vicino && ((dist < 22 && Math.abs(dA) < 1.15) || dist < 6.5)) { n.stato = 'scatto'; n.scatto = 0.55; lasciaPasseggino(n); A.suono('urlo', Math.max(0.15, 1 - dist / 30)); }
    if (n.stato === 'barcolla') { n.t += dt; n.bacino.rotation.z = Math.sin(n.t * 9) * 0.3; n.busto.rotation.x = -0.3; if (n.t > 0.6) n.stato = 'saltella'; pos.y = terraY; return; }
    if (n.stato === 'scatto') {
      n.scatto -= dt; n.g.rotation.y += dA * Math.min(1, dt * 10); n.fiore.rotation.z = Math.sin(t * 60) * 0.15; n.collo.rotation.x = -0.35;
      n.braccia.forEach(b => { b.spalla.rotation.x += (-0.5 - b.spalla.rotation.x) * dt * 6; b.gomito.rotation.x = -0.9; });
      if (n.scatto <= 0) n.stato = 'insegue';
    } else if (n.stato === 'vaga' || n.stato === 'passeggino') {
      if (!n.meta || Math.hypot(n.meta.x - pos.x, n.meta.z - pos.z) < 1) { n.meta = (n.posto || opt.posto)(); n.pausa = n.stato === 'passeggino' ? 0.5 : Math.random() * 3; }
      if (n.pausa > 0) n.pausa -= dt;
      else { const a = Math.atan2(n.meta.x - pos.x, n.meta.z - pos.z); let d = a - n.g.rotation.y; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; n.g.rotation.y += Math.max(-dt * 1.2, Math.min(dt * 1.2, d)); vel = n.stato === 'passeggino' ? 0.55 : 0.8; }
      n.collo.rotation.x += (0.2 - n.collo.rotation.x) * dt * 2; n.fiore.rotation.z = Math.sin(t * 0.6 + n.fase) * 0.2;
    } else if (n.stato === 'insegue' || n.stato === 'saltella' || n.stato === 'striscia') {
      n.g.rotation.y += Math.max(-dt * 4, Math.min(dt * 4, dA));
      const lontano = n.stato === 'striscia' ? 1.0 : 1.35;
      if (dist > lontano) { vel = n.stato === 'striscia' ? 0.6 : n.stato === 'saltella' ? 0 : 3.7; corsa = n.stato === 'insegue' ? 1 : 0; }
      else if (n.attacco <= 0) { n.attacco = 0.75; n.colpito = false; }
      if (Math.random() < dt * 0.9) n.fiore.rotation.z = (Math.random() - 0.5) * 1.3;
      if (n.stato === 'insegue') n.collo.rotation.x += (-0.2 - n.collo.rotation.x) * dt * 4;
    }
    // l'attacco: con le braccia, o con la testa se le braccia non ci sono piu'
    if (n.attacco > 0) {
      n.attacco -= dt; const k = 1 - n.attacco / 0.75, alza = k < 0.55 ? k / 0.55 : 1 - (k - 0.55) / 0.45;
      if (bv < 2 && n.stato !== 'striscia') n.braccia.forEach(b => { b.spalla.rotation.x = -2.7 * alza - (k > 0.55 ? 0.6 : 0); b.gomito.rotation.x = -0.4 * alza; });
      else if (n.stato !== 'striscia') { n.busto.rotation.x = -0.4 * alza + (k > 0.55 ? 0.6 : 0); }
      if (k > 0.6 && !n.colpito) { n.colpito = true; if (dist < 1.9) { if (assalta) as.colpo && as.colpo(n); else A.danneggia(n.stato === 'striscia' ? 9 : bv === 2 ? 10 : 17); } }
    }
    // muoversi
    if (n.stato === 'saltella') {
      // su una gamba sola: un salto, l'atterraggio, un altro salto
      if (n.salto <= 0 && pos.y <= terraY + 0.001 && dist > 1.3) { n.salto = 1; n.vy = 3.1; n.vSalto = 2.4; A.suono('tonfo', 0.25); }
      if (n.salto > 0) {
        n.vy -= 9.8 * dt; pos.y += n.vy * dt;
        const sx = pos.x + Math.sin(n.g.rotation.y) * n.vSalto * dt, sz = pos.z + Math.cos(n.g.rotation.y) * n.vSalto * dt;
        if (libero(sx, sz)) { pos.x = sx; pos.z = sz; }
        if (pos.y <= terraY) { pos.y = terraY; n.salto = 0; n.atterra = 0.18; }
      } else pos.y = terraY;
      if (n.atterra > 0) n.atterra -= dt;
      const gS = n.via.coscia[0] || n.via.stinco[0] ? 1 : 0, gamba = n.gambe[gS];
      const sq = n.atterra > 0 ? n.atterra / 0.18 : 0;
      gamba.anca.rotation.x = n.salto > 0 ? -0.5 : -0.2 - sq * 0.6; gamba.ginocchio.rotation.x = n.salto > 0 ? 0.3 : sq * 1.1;
      n.bacino.position.y = 0.95 - sq * 0.12; n.bacino.rotation.z = (gS ? 1 : -1) * 0.18; n.busto.rotation.x = 0.25 + sq * 0.2;
      if (n.attacco <= 0) n.braccia.forEach((b, i) => { b.spalla.rotation.x = -0.8 + Math.sin(t * 6 + i) * 0.5; b.spalla.rotation.z = b.k * 0.7; b.gomito.rotation.x = -0.5; });   // le braccia per tenersi in equilibrio
    } else if (n.stato === 'striscia') {
      n.perno.rotation.x += (1.48 - n.perno.rotation.x) * dt * 4; n.perno.position.y = 0.13;
      const ph = t * 3.4 + n.fase;
      if (n.attacco <= 0) n.braccia.forEach((b, i) => { b.spalla.rotation.x = -2.6 + Math.sin(ph + i * Math.PI) * 0.6; b.gomito.rotation.x = -0.4 + Math.max(0, Math.cos(ph + i * Math.PI)) * 0.9; });
      n.collo.rotation.x = -1.1; n.fiore.rotation.x = -0.3;
      if (vel > 0) { const sp = vel * (0.4 + 0.6 * Math.max(0, Math.sin(ph * 2))); const sx = pos.x + Math.sin(n.g.rotation.y) * sp * dt, sz = pos.z + Math.cos(n.g.rotation.y) * sp * dt; if (libero(sx, sz)) { pos.x = sx; pos.z = sz; } }
      pos.y = terraY;
    } else {
      if (vel > 0) {
        const mosso = passo(n, vel, dt);
        if (!mosso && (n.stato === 'vaga' || n.stato === 'passeggino')) n.meta = null;
        n.fase += dt * (corsa ? 9.8 : 5.2) * (mosso ? 1 : 0.3);
      }
      const amp = vel > 0 ? (corsa ? 0.85 : 0.45) : 0;
      posaCamminata(n, n.fase, amp, corsa, false);
      if (n.stato === 'passeggino' && !n.lasciato) n.braccia.forEach(b => { b.spalla.rotation.x = -1.15; b.spalla.rotation.z = b.k * 0.05; b.gomito.rotation.x = -0.25; });
      pos.y = terraY;
    }
    // il passeggino: davanti alle mani; lasciato, rotola ancora un po' e si ferma
    if (n.passeggino) {
      const p = n.passeggino;
      if (!n.lasciato) { p.position.set(pos.x + Math.sin(n.g.rotation.y) * 0.95, terra(pos.x, pos.z), pos.z + Math.cos(n.g.rotation.y) * 0.95); p.rotation.y = n.g.rotation.y + Math.PI; }
      else if (n.pv > 0) { n.pv -= dt * 0.35; const sx = p.position.x - Math.sin(p.rotation.y) * n.pv * dt, sz = p.position.z - Math.cos(p.rotation.y) * n.pv * dt; if (libero(sx, sz)) { p.position.x = sx; p.position.z = sz; } p.rotation.y += dt * 0.15; }
      p.userData.fio.rotation.z = Math.sin(t * 1.4 + n.fase) * 0.25;
    }
  }
  const bersagli = () => { const b = []; nemici.forEach(n => n.parti.forEach(m => { if (!m.userData.via) b.push(m); })); return b; };
  /* i corpi: cerchi sul pavimento. In piedi uno; chi striscia o giace e' lungo, allora due
     (bacino e testa) lungo la direzione in cui e' caduto. Cosi' non si compenetrano piu'. */
  function corpi(n) {
    const p = n.g.position, ry = n.g.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
    const giace = n.stato === 'striscia' || n.stato in STATI_A_TERRA || n.morto || (n.cade && n.cade.finito);
    if (!giace) return [[p.x, p.z, 0.36]];
    const v = n.cade ? n.cade.verso : 1;
    return [[p.x + fx * v * 0.4, p.z + fz * v * 0.4, 0.32], [p.x + fx * v * 1.15, p.z + fz * v * 1.15, 0.3]];
  }
  const fermo = n => !!n.morto || n.stato in STATI_A_TERRA || n.stato === 'immobile';
  function spingi(n, x, z) { const p = n.g.position; if (libero(p.x + x, p.z + z)) { p.x += x; p.z += z; } else if (libero(p.x + x, p.z)) p.x += x; else if (libero(p.x, p.z + z)) p.z += z; }
  /* il ballo: ognuna a modo suo (tre stili), sul tempo della canzone */
  let balla = false;
  function danza(n, t, dt, terraY) {
    const pos = n.g.position, gv = gambeVia(n), b = t * Math.PI * 2 * 2.05 + n.fase * 0.3, stile = Math.floor(n.fase * 7) % 3;
    const su = Math.max(0, Math.sin(b)), giu = Math.abs(Math.sin(b));
    if (n.stato === 'striscia') {
      n.braccia.forEach((br, i) => { br.spalla.rotation.x = -2.9 + Math.sin(b + i * Math.PI) * 0.5; br.spalla.rotation.z = br.k * (0.6 + 0.4 * Math.sin(b)); br.gomito.rotation.x = -0.6; });
      n.collo.rotation.x = -1.1 + Math.sin(b) * 0.25; n.fiore.rotation.z = Math.sin(b * 0.5) * 0.6; pos.y = terraY; return;
    }
    n.perno.rotation.x *= 0.9; n.perno.position.y *= 0.9;
    n.g.rotation.y += dt * (stile === 1 ? 1.6 : 0.4) * (n.fase % 2 > 1 ? 1 : -1);   // girano su se stesse
    n.bacino.position.y = 0.95 - giu * 0.09 + (stile === 2 && gv === 0 ? su * su * 0.18 : 0);   // il molleggio, e chi salta
    n.bacino.rotation.z = Math.sin(b * 0.5) * (stile === 0 ? 0.22 : 0.1);
    n.busto.rotation.x = 0.05 + Math.sin(b) * 0.08; n.busto.rotation.y = Math.sin(b * 0.5) * (stile === 1 ? 0.5 : 0.25);
    n.collo.rotation.x = -0.15 + giu * 0.3;   // la testa va a tempo
    n.fiore.rotation.z += dt * (stile === 2 ? 5 : 1.5);   // il fiore gira come una palla
    n.braccia.forEach((br, i) => {
      if (stile === 0) { br.spalla.rotation.x = -2.8 + Math.sin(b + i * Math.PI) * 0.35; br.spalla.rotation.z = br.k * 0.35; br.gomito.rotation.x = -0.3 - su * 0.4; }   // le braccia al cielo
      else if (stile === 1) { br.spalla.rotation.x = -1.2 + Math.sin(b * 0.5 + i * Math.PI) * 0.9; br.spalla.rotation.z = br.k * (0.9 + Math.sin(b) * 0.3); br.gomito.rotation.x = -1.4; }   // le ali
      else { br.spalla.rotation.x = Math.sin(b + i * Math.PI) * 1.1; br.spalla.rotation.z = br.k * 0.2; br.gomito.rotation.x = -0.9 - su * 0.5; }   // a pugni chiusi, avanti e indietro
    });
    if (gv === 0) n.gambe.forEach((g2, i) => { const s2 = Math.sin(b + i * Math.PI); g2.anca.rotation.x = -0.2 - Math.max(0, s2) * 0.5; g2.ginocchio.rotation.x = 0.15 + giu * 0.4 + Math.max(0, s2) * 0.6; });
    pos.y = terraY;
  }
  function danzaTutte(si) {
    balla = si;
    if (!si) nemici.forEach(n => { if (n.morto) return; n.bacino.position.y = 0.95; n.bacino.rotation.z = 0; n.busto.rotation.y = 0; if (n.stato === 'vaga' || n.stato === 'insegue' || n.stato === 'scatto' || n.stato === 'immobile' || n.stato === 'passeggino') { n.stato = 'vaga'; n.meta = null; } });
  }
  function update(t, dt, cam, vicino) {
    // le lontane non si animano (e non si vedono): cosi' il mondo grande regge
    Gora = cam ? grigliaDi(cam.x, cam.z) || null : null;
    if (Gora && nemici.some(n => !n.morto && !n.lontana && (n.stato === 'insegue' || n.stato === 'striscia' || n.stato === 'scatto'))) { prepara(Gora); onda(Gora, cam, t); }
    nemici.forEach(n => { const d = Math.hypot(cam.x - n.g.position.x, cam.z - n.g.position.z); n.lontana = d > (opt.lontano || 90); n.g.visible = !!(n.preso || n.volo) || d < (opt.lontano || 90) + (opt.lontano ? 8 : 40); const lod = d > (opt.lontano ? 11 : 16); if (n.dettagli && n.lod !== lod) { n.lod = lod; n.dettagli.forEach(m => { m.visible = !lod; }); } if (n.preso || n.volo) return; if (!n.lontana || (n.morto && n.sparisci > 0)) anima(n, t, dt, cam, vicino); });
    const C = nemici.map(corpi);
    for (let i = 0; i < nemici.length; i++) for (let j = i + 1; j < nemici.length; j++) {
      const a = nemici[i], b = nemici[j], fa = fermo(a), fb = fermo(b); if ((fa && fb && a.stato !== 'immobile' && b.stato !== 'immobile') || a.lontana || b.lontana || a.preso || b.preso || a.volo || b.volo) continue;   // anche due ferme in piedi non stanno una dentro l'altra
      if (Math.abs(a.g.position.x - b.g.position.x) > 4 || Math.abs(a.g.position.z - b.g.position.z) > 4) continue;
      for (const ca of C[i]) for (const cb of C[j]) {
        const dx = cb[0] - ca[0], dz = cb[1] - ca[1], d = Math.hypot(dx, dz) || 0.001, min = ca[2] + cb[2];
        if (d >= min) continue;
        const pen = min - d, ux = dx / d, uz = dz / d;
        if (fa) spingi(b, ux * pen, uz * pen); else if (fb) spingi(a, -ux * pen, -uz * pen);
        else { spingi(a, -ux * pen / 2, -uz * pen / 2); spingi(b, ux * pen / 2, uz * pen / 2); }
      }
    }
    // gli altri corpi che si muovono (i robot): le margherite si scansano
    if (opt.altri) opt.altri().forEach(([ox, oz, orr]) => nemici.forEach((n, i) => { if (n.morto || n.lontana || n.preso || n.volo) return; for (const c of C[i]) { const dx = c[0] - ox, dz = c[1] - oz, d = Math.hypot(dx, dz) || 0.001, min = c[2] + orr; if (d < min) spingi(n, dx / d * (min - d), dz / d * (min - d)); } }));
    // e non ti entrano dentro: restano fuori dal tuo corpo
    if (cam) nemici.forEach((n, i) => { if (fermo(n) || n.preso || n.volo) return; for (const c of C[i]) { const dx = c[0] - cam.x, dz = c[1] - cam.z, d = Math.hypot(dx, dz) || 0.001, min = c[2] + 0.38; if (d < min) spingi(n, dx / d * (min - d), dz / d * (min - d)); } });
  }
  // lo sparo: le immobili alzano la testa tutte insieme e si girano verso di te
  function allarme() { nemici.forEach((n, i) => { if (n.stato === 'immobile' && n.svegliata == null) n.svegliata = 0.6 + i * 0.03; }); }

  /* ---- LE MANI (mischia.js): come si prende una margherita, come si strappa in due, come vola ---- */
  const PRENDIBILI = { insegue: 1, scatto: 1, vaga: 1, passeggino: 1, immobile: 1, saltella: 1, barcolla: 1, striscia: 1, stordito: 1 };
  const SPINGIBILI = { insegue: 1, scatto: 1, vaga: 1, passeggino: 1, immobile: 1, saltella: 1, barcolla: 1, striscia: 1 };
  const prese = {
    libero, terra,
    cerca(o, f, R) {
      let best = null, bd = R;
      for (const n of nemici) {
        if (n.morto || n.lontana || n.preso || n.volo || !(n.stato in PRENDIBILI) || n.busto.parent !== n.bacino) continue;
        const p = n.g.position, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
        if (d > bd || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.45)) continue;
        best = n; bd = d;
      }
      return best && { chi: best, d: bd };
    },
    afferra(n) {
      n.preso = true; lasciaPasseggino(n); n.attacco = 0; n.spinta = null; n.cade = null; n.colpo = 0;
      n.perno.rotation.set(0, 0, 0); n.perno.position.y = 0; n.bacino.position.y = 0.95; n.bacino.rotation.set(0, 0, 0); n.busto.rotation.y = 0;
      A.suono('urlo', 0.55); return true;
    },
    radice: n => n.g,
    fianchi: n => 0.95 * n.g.scale.y,
    vivo: n => !n.morto && n.busto.parent === n.bacino,
    posa(n, t, dt, k) {
      // scalcia, si dimena, ti graffia le braccia
      const f = t * (9 + k * 5) + n.fase;
      n.gambe.forEach((b, i) => { b.anca.rotation.x = -0.45 + Math.sin(f + i * 2.4) * 0.75; b.ginocchio.rotation.x = 0.7 + Math.sin(f * 1.3 + i) * 0.55; });
      n.braccia.forEach((b, i) => { b.spalla.rotation.x = -1.6 + Math.sin(f * 0.9 + i * 3) * 0.7; b.spalla.rotation.z = b.k * (0.25 + Math.sin(f * 1.4 + i) * 0.2); b.gomito.rotation.x = -0.7 + Math.sin(f * 1.7 + i) * 0.45; });
      n.busto.rotation.x = 0.12 + Math.sin(f * 0.7) * 0.14; n.collo.rotation.x = -0.35 + Math.sin(f * 1.1) * 0.3; n.fiore.rotation.z = Math.sin(f * 2.3) * 0.6;
    },
    lascia(n, scappa) {
      n.preso = false; const p = n.g.position; n.g.rotation.x = 0; n.g.rotation.z = 0; p.y = terra(p.x, p.z);
      if (n.morto) return;
      mettiPosa(n, IN_PIEDI);
      if (gambeVia(n) === 2) { n.stato = 'striscia'; n.cade = { verso: 1, th: 1.48, om: 0, finito: true }; n.perno.rotation.x = 1.48; }
      else { n.stato = 'scatto'; n.scatto = scappa ? 0.7 : 0.4; }
    },
    strappa(n, lato, av) {
      // in due, ai fianchi: sopra il busto (con le braccia e il fiore), sotto il bacino e le gambe
      const R = risorse(), sopra = n.busto, sotto = n.bacino;
      sopra.getWorldPosition(tmp); g.worldToLocal(tmp); const pl = tmp.clone();
      [sopra, sotto].forEach(o => o.traverse(m => { if (m.isMesh) m.userData.via = true; }));
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8), R.carneM); c1.scale.set(1.05, 0.32, 0.72); c1.position.y = 0.01; sopra.add(c1);
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 0.15, 6), R.ossoM); sp.position.set(0, -0.06, -0.06); sopra.add(sp);
      for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.12 + k * 0.05, 3, 6), R.carneM); b.position.set((k - 1) * 0.05, -0.08 - k * 0.03, 0.03); b.rotation.z = (k - 1) * 0.4; sopra.add(b); }   // quello che pende
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), R.carneM); c2.scale.set(1.08, 0.32, 0.74); c2.position.y = 0.07; sotto.add(c2);
      const sp2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.08, 6), R.ossoM); sp2.position.set(0, 0.1, -0.06); sotto.add(sp2);
      g.attach(sopra); g.attach(sotto);
      E.lancia(sopra, new THREE.Vector3(lato.x * 3.4 + av.x * 1.2, 2.8, lato.z * 3.4 + av.z * 1.2), new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, 7 * Math.sign(Math.random() - 0.5)), false);
      E.lancia(sotto, new THREE.Vector3(-lato.x * 3 + av.x * 1.2, 1.9, -lato.z * 3 + av.z * 1.2), new THREE.Vector3((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, -6), false);
      E.zampillo(sopra, new THREE.Vector3(0, 0.01, 0), 5.5, null); E.zampillo(sotto, new THREE.Vector3(0, 0.08, 0), 4.5, null);
      E.emetti(pl, su, 140, 4.8, COLORI.ROSSO, 1.8); E.emetti(pl, av, 50, 3.4, COLORI.ROSSO, 1.2);
      E.chiazza(pl.x, pl.z, 2.4); for (let k = 0; k < 4; k++) E.chiazza(pl.x + (Math.random() - 0.5) * 2.4, pl.z + (Math.random() - 0.5) * 2.4, 0.4 + Math.random() * 0.6);
      for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.022 + Math.random() * 0.015, 0.06 + Math.random() * 0.08, 3, 6), R.carneM); b.position.copy(pl); g.add(b); E.lancia(b, new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 5), new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14), true); }
      A.suono('taglio', 1); A.suono('osso', 0.9); A.suono('carne', 1); A.suono('urlo', 0.8);
      n.preso = false; n.morto = 0.001; n.stato = 'morto'; n.strappato = true; n.cade = { verso: 1, th: 0, om: 0, finito: true, morto: true }; n.sparisci = 40;
      n.g.rotation.x = 0; n.g.rotation.z = 0;
      if (opt.morte) opt.morte(n, pl, 'strappata');
    },
    vola(n) { n.preso = false; n.volo = true; },
    atterra(n, vel, dir, muro) {
      n.volo = false; const p = n.g.position; p.y = terra(p.x, p.z);
      // giace sulla schiena, la testa lontano da te, come dopo una caduta
      n.cade = { verso: -1, th: -1.48, om: 0, finito: true, morto: false };
      n.perno.rotation.set(-1.48, 0, 0); n.perno.position.y = 0.13;
      A.suono('tonfo', 1); tmp.set(p.x, p.y + 0.3, p.z); E.emetti(tmp, su, 30 + vel * 4, 2.4, COLORI.ROSSO, 1.4); E.chiazza(p.x - dir.x * 0.6, p.z - dir.z * 0.6, 0.8 + Math.random() * 0.6);
      n.hp.busto -= muro ? 3 + vel * 0.7 : vel * 0.35;
      if (n.hp.busto <= 0) uccidi(n, dir); else { n.stato = 'stordito'; n.t = 0; }
    },
    spingi(o, f, R, forza) {
      let quanti = 0;
      for (const n of nemici) {
        if (n.morto || n.lontana || n.preso || n.volo || !(n.stato in SPINGIBILI)) continue;
        const p = n.g.position, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz);
        if (d > R || (d > 0.5 && (dx * f.x + dz * f.z) / d < 0.35)) continue;
        const v = forza * (1.15 - 0.45 * d / R) * (n.stato === 'striscia' ? 0.5 : 1), w2 = d > 0.3 ? 0.5 : 0, ux = dx / (d || 1) * w2 + f.x * (1 - w2), uz = dz / (d || 1) * w2 + f.z * (1 - w2), ul = Math.hypot(ux, uz);
        n.spinta = { x: ux / ul * v, z: uz / ul * v, cade: Math.random() < 0.55 || d < 1 }; n.attacco = 0; n.svegliata = null;
        if (n.stato === 'immobile' || n.stato === 'vaga' || n.stato === 'passeggino') { n.stato = 'insegue'; lasciaPasseggino(n); }
        n.g.getWorldPosition(tmp); g.worldToLocal(tmp); tmp.y += 1.2; E.emetti(tmp, T.set(f.x, 0.3, f.z), 8, 1.6, COLORI.ROSSO, 0.8);
        quanti++;
      }
      return quanti;
    },
    urta(x, z, r, dir, forza, escl) {
      let si = false;
      for (const n of nemici) {
        if (n === escl || n.morto || n.lontana || n.preso || n.volo || n.spinta || !(n.stato in SPINGIBILI)) continue;
        const p = n.g.position; if (Math.hypot(p.x - x, p.z - z) > r + 0.36) continue;
        n.spinta = { x: dir.x * Math.max(3, forza * 0.7), z: dir.z * Math.max(3, forza * 0.7), cade: true }; n.hp.busto -= 1; si = true;
      }
      return si;
    }
  };
  return { nemici, nuova, update, bersagli: () => bersagli().filter(m => !m.userData.nem.lontana), colpisci, allarme, danza: danzaTutte, get balla() { return balla; }, prese, campoVerso };
}
