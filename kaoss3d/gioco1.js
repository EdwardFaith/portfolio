import { pianta, liberoIn, visita, partenza } from './percorso.js?v=2';
import { manoArma } from './guanto.js?v=6';
/* =========================================================
   GIOCO 2 — IL FANCIULLO (bottone 2 dell'ascensore).
   Due posti nello stesso modulo, lontani tra loro (si accende solo
   quello dove sei):

   LA STANZA DIROCCATA (x = 0)
   Esci dall'ascensore in una stanza in rovina. In mezzo il fanciullo:
   un'ombra coi due occhi rossi e un coniglio in braccio, e accanto a lui
   una casa di bambola con le luci accese. Ti parla di quello che ti e'
   successo: quante stanze hai fatto, chi ti ha preso, che cosa hai in
   mano (frasi.js). Se gli spari non si fa niente: «non mi sembra il caso».

   LA CASA (x = CX)
   Se rispondi si' diventi alto un dito e ci finisci dentro, alle tre di
   notte. Camera, salotto, cucina, bagno (stanze/casa.js). In ogni stanza
   c'e' da TROVARE L'USCITA: un buco nel battiscopa coperto da una tela,
   su un muro qualsiasi, dietro file di libri, cassette, lattine. Te la
   dicono le briciole, l'aria che passa (la fiamma del cerino in alto si
   piega da quella parte, il vento si sente) e la luce sotto la tela. Ogni
   stanza e' piu' difficile (difficile(), qui sotto): piu' muri di cose,
   strada piu' lunga, buchi finti con qualcuno dentro, meno briciole,
   l'aria che si sente solo da vicino, meno luce, piu' bestie
   (stanze/abitanti.js). Non serve ammazzarle: serve uscire. Quando entri
   in una stanza nuova trovi due scatole di fiammiferi: un'arma o qualcosa
   che aiuta, se ne prende una.
   Hai cinque bottoni: ogni morso ne stacca uno.
   Con l'arma riposta hai l'acqua (spinge, bagna, rallenta) e l'ago (taglia
   le tele e chi hai davanti). Il record delle stanze resta salvato.
   La versione di prima e' in cestino/fanciullo-vecchio.
   ========================================================= */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, toTex, rng, torn, ceilingTextures, floorTextures, wallTextures } from '../stanza/tex.js';
import { FONT } from '../stanza/graffiti.js';
import { coniglio } from './coniglio.js?v=3';
import { sblocca, tua } from './arsenale.js?v=1';
import { effetti } from './guerra.js';
import { creaCasa, materia } from './stanze/casa.js?v=2';
import { creaCorpi } from './stanze/corpi.js?v=1';
import { creaAbitanti } from './stanze/abitanti.js?v=1';
import { creaPelle, NOMI_CASA } from './stanze/armi-casa.js?v=2';
import { creaFrasi } from './stanze/frasi.js?v=2';

export const Y = -280;
const CX = 600;          // dove sta la casa, lontano dalla stanza diroccata
const RECORD = 'liminal/stanze-record';

/* ---------------------------------------------------------
   pezzi comuni: le ossa, il teschio, il foglio
   --------------------------------------------------------- */
function ossoGeo() {
  const parti = [new THREE.CylinderGeometry(0.035, 0.045, 0.6, 8).rotateZ(Math.PI / 2)];
  [-1, 1].forEach(k => [-1, 1].forEach(j => parti.push(new THREE.SphereGeometry(0.055, 8, 6).translate(k * 0.3, 0, j * 0.03))));
  return mergeGeometries(parti.map(p => p.toNonIndexed ? p.toNonIndexed() : p));
}
function teschio(m, scuro) {
  const g = new THREE.Group();
  const cr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), m); cr.scale.set(0.9, 0.85, 1.1); cr.position.y = 0.1; g.add(cr);
  const vis = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.1), m); vis.position.set(0, 0.04, 0.07); g.add(vis);
  const mand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.08), m); mand.position.set(0, 0.005, 0.06); mand.rotation.x = 0.25; g.add(mand);
  [-1, 1].forEach(k => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), scuro); o.position.set(k * 0.04, 0.09, 0.1); g.add(o); });
  const naso = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.03, 3), scuro); naso.position.set(0, 0.055, 0.12); naso.rotation.x = Math.PI; g.add(naso);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
function foglioTex(seed, righe) {
  const r = rng(seed), c = canvas(256, 340), f = c.getContext('2d');
  f.fillStyle = '#d8d0bc'; f.fillRect(0, 0, 256, 340);
  for (let i = 0; i < 18; i++) { f.fillStyle = `rgba(80,60,40,${0.05 + r() * 0.12})`; torn(f, r, r() * 256, r() * 340, 10 + r() * 40, 8 + r() * 30, 0.6, 18); f.fill(); }
  f.strokeStyle = 'rgba(60,80,140,.25)'; for (let y = 40; y < 340; y += 22) { f.beginPath(); f.moveTo(10, y); f.lineTo(246, y); f.stroke(); }
  scrawl(f, righe, 16, 52, 19, 22, seed, '#1a1410', '#8a1a14', ['conigli', 'ali']);
  f.globalCompositeOperation = 'destination-out'; [[0, 0], [256, 340]].forEach(([x, y]) => { if (r() < 0.7) { torn(f, r, x, y, 30 + r() * 30, 30 + r() * 30, 0.7, 16); f.fill(); } }); f.globalCompositeOperation = 'source-over';
  return toTex(c);
}

/* IL FANCIULLO: una sagoma nera di bambino, seduto per terra a gambe
   incrociate, che stringe al petto un coniglio (nero anche lui, una
   sagoma sola). La testa china sul coniglio, gli occhi rossi accesi.
   Nient'altro: niente fili, niente prese, niente capelli a punta. */
function bambino() {
  const g = new THREE.Group();
  const nero = new THREE.MeshStandardMaterial({ color: 0x161424, roughness: 0.95, metalness: 0 });
  const SU = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const palla = (r, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), nero); m.scale.set(sx, sy, sz); return m; };
  // un pezzo morbido (capsula) tra due punti: gambe e braccia senza giunture che si vedono
  const tra = (par, a, b, r) => { const v = b.clone().sub(a), L = v.length(); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, L), 6, 16), nero); m.quaternion.setFromUnitVectors(SU, v.normalize()); m.position.copy(a).add(b).multiplyScalar(0.5); par.add(m); return m; };

  const bacino = new THREE.Group(); bacino.position.y = 0.1; g.add(bacino);
  bacino.add(palla(0.13, 1, 0.55, 0.85));
  // le gambe incrociate: le ginocchia aperte ai lati, gli stinchi che si incrociano davanti, i piedi sotto
  [-1, 1].forEach(k => {
    const anca = V(k * 0.07, 0, 0.02), gin = V(k * 0.25, 0.0, 0.17), cav = V(-k * 0.11, -0.045 + (k > 0 ? 0.035 : 0), 0.25);
    tra(bacino, anca, gin, 0.055);
    tra(bacino, gin, cav, 0.042);
    const pie = palla(0.035, 0.8, 0.55, 1.6); pie.position.copy(cav).add(V(-k * 0.045, -0.01, -0.01)); pie.rotation.y = k * 1.2; bacino.add(pie);
  });
  // il busto, curvo in avanti sul coniglio
  const busto = new THREE.Group(); busto.position.y = 0.04; busto.rotation.x = 0.24; bacino.add(busto);
  const tornio = new THREE.Mesh(new THREE.LatheGeometry([[0.1, 0], [0.118, 0.08], [0.12, 0.18], [0.108, 0.26], [0.07, 0.305], [0.03, 0.32], [0, 0.322]].map(([x, y]) => new THREE.Vector2(x, y)), 28), nero); tornio.scale.z = 0.74; busto.add(tornio);
  const collo = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.07, 14), nero); collo.position.y = 0.34; busto.add(collo);
  // la testa: grande, tonda, china sul coniglio
  const testa = new THREE.Group(); testa.position.y = 0.44; testa.rotation.x = 0.045; busto.add(testa);
  testa.add(palla(0.112, 0.95, 1.03, 0.98));
  [[-0.05, 0.08, -0.02, 0.045], [0.04, 0.09, 0.01, 0.04], [0, 0.1, -0.05, 0.05], [0.07, 0.04, -0.05, 0.035]].forEach(([x, y, z, r]) => { const c = palla(r); c.position.set(x, y, z); testa.add(c); });   // i capelli: ciuffi morbidi
  // gli occhi rossi: accesi, con un alone
  const rosso = new THREE.MeshBasicMaterial({ color: 0xff2414, toneMapped: false });
  const alone = document.createElement('canvas'); alone.width = alone.height = 64; { const f = alone.getContext('2d'), gr = f.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,60,30,1)'); gr.addColorStop(0.25, 'rgba(255,20,10,.55)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); f.fillStyle = gr; f.fillRect(0, 0, 64, 64); }
  const aloneM = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(alone), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false });
  const occhi = [];
  [-1, 1].forEach(k => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), rosso); o.scale.set(1.3, 0.7, 0.5); o.position.set(k * 0.038, -0.01, 0.1); o.rotation.z = k * 0.15; testa.add(o);
    const s = new THREE.Sprite(aloneM); s.scale.setScalar(0.06); s.position.set(k * 0.038, -0.01, 0.12); testa.add(s);
    occhi.push(o, s);
  });
  // il coniglio, stretto al petto: una sagoma nera, le orecchie lunghe (una piegata)
  const con = new THREE.Group(); con.position.set(0, 0.13, 0.12); con.rotation.x = -0.2; busto.add(con);
  con.add(palla(0.095, 0.95, 1.15, 0.8));
  const cTesta = palla(0.062, 1, 0.95, 1); cTesta.position.set(0, 0.13, 0.03); con.add(cTesta);
  const or1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.12, 4, 10), nero); or1.scale.z = 0.5; or1.position.set(-0.025, 0.24, 0.0); or1.rotation.z = 0.2; con.add(or1);
  const or2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 4, 10), nero); or2.scale.z = 0.5; or2.position.set(0.06, 0.2, 0.0); or2.rotation.z = -1.1; con.add(or2);
  [-1, 1].forEach(k => { const z = palla(0.03, 1, 0.8, 1.5); z.position.set(k * 0.05, -0.09, 0.06); con.add(z); });   // le zampe che pendono
  // le braccia: lo abbracciano, gli avambracci si incrociano davanti al coniglio
  const braccia = [-1, 1].map(k => {
    const s = new THREE.Group(); s.position.set(k * 0.112, 0.26, 0); busto.add(s);
    s.add(palla(0.04));
    const gomito = V(k * 0.05, -0.13, 0.13);
    tra(s, V(0, 0, 0), gomito, 0.034);
    const go = new THREE.Group(); go.position.copy(gomito); s.add(go);
    const mano = V(-k * 0.16, 0.0, 0.11);
    tra(go, V(0, 0, 0), mano, 0.028);
    const m = palla(0.03, 0.9, 0.7, 1.2); m.position.copy(mano); go.add(m);
    return { s, go };
  });
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { g, busto, testa, braccia, occhi, con };
}

/* la ragnatela che sparano i ragni: raggi, spirale, fili appiccicosi */
function telaCanvas(seed, S = 256, vero = false) {
  const r = rng(seed), c = vero ? Object.assign(document.createElement('canvas'), { width: S, height: S }) : canvas(S, S), f = c.getContext('2d'), cx = S / 2, R = S * 0.48;
  f.clearRect(0, 0, S, S); f.strokeStyle = 'rgba(240,240,235,.9)'; f.lineCap = 'round';
  const N = 14, ang = []; for (let i = 0; i < N; i++) ang.push(i / N * Math.PI * 2 + (r() - 0.5) * 0.2);
  f.lineWidth = S / (vero ? 320 : 180); ang.forEach(a => { f.beginPath(); f.moveTo(cx, cx); f.lineTo(cx + Math.cos(a) * R * (0.85 + r() * 0.15), cx + Math.sin(a) * R * (0.85 + r() * 0.15)); f.stroke(); });
  f.lineWidth = S / (vero ? 480 : 260); if (vero) f.strokeStyle = 'rgba(230,230,222,.7)';
  for (let k = 0.08; k < 0.95; k += 0.055 + r() * 0.02) { f.beginPath(); ang.concat([ang[0] + Math.PI * 2]).forEach((a, i) => { const rr2 = R * k * (0.94 + r() * 0.1), x = cx + Math.cos(a) * rr2, y = cx + Math.sin(a) * rr2; i ? f.quadraticCurveTo(cx + Math.cos(a - 0.2) * rr2 * 0.96, cx + Math.sin(a - 0.2) * rr2 * 0.96, x, y) : f.moveTo(x, y); }); f.stroke(); }
  // le gocce di colla
  f.fillStyle = 'rgba(255,255,250,.85)'; for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, d = r() * R; f.beginPath(); f.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, S / 300 + r() * S / 260, 0, 7); f.fill(); }
  return c;
}

/* LA PISTOLA AD ACQUA: plastica verde e arancione, il serbatoio trasparente
   sopra con l'acqua che cala mentre spari, la pompa sotto la canna. */
function pistolaAcqua() {
  const g = new THREE.Group();
  const verde = materia('latta', 0x1f5a58, { b: 0xd8c894, scala: 11 });
  const arancio = materia('plastica', 0x9a1c12, { scala: 9 });
  const giallo = materia('metallo', 0xa87c2c, { v: [0, .5], scala: 9 });
  const vetro = new THREE.MeshStandardMaterial({ color: 0xcfe8f0, roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false });
  const acquaM = new THREE.MeshStandardMaterial({ color: 0x3a9ade, roughness: 0.1, transparent: true, opacity: 0.8, emissive: 0x0a2a4a });
  // la canna: una capsula lunga, il davanti più stretto
  const canna = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.2, 6, 16), verde); canna.rotation.x = Math.PI / 2; g.add(canna);
  const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.06, 14), giallo); punta.rotation.x = Math.PI / 2; punta.position.z = -0.15; g.add(punta);
  const ugello = new THREE.Object3D(); ugello.position.z = -0.185; g.add(ugello);
  // il calcio e l'impugnatura
  const imp = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.05), verde); imp.position.set(0, -0.07, 0.07); imp.rotation.x = -0.28; g.add(imp);
  [0, 1, 2].forEach(i => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.052), arancio); s.position.set(0, -0.04 - i * 0.03, 0.062 + i * 0.008); s.rotation.x = -0.28; g.add(s); });
  // il grilletto e la guardia
  const gril = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.035, 0.012), arancio); gril.position.set(0, -0.042, 0.02); gril.rotation.x = 0.3; g.add(gril);
  const guardia = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 16, Math.PI), verde); guardia.rotation.set(0, Math.PI / 2, Math.PI); guardia.position.set(0, -0.03, 0.025); g.add(guardia);
  // la pompa sotto la canna
  const pompa = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 14), arancio); pompa.rotation.x = Math.PI / 2; pompa.position.set(0, -0.035, -0.07); g.add(pompa);
  [-0.035, -0.07, -0.105].forEach(z => { const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.003, 5, 16), giallo); r2.position.set(0, -0.035, z); g.add(r2); });
  // il serbatoio sopra: vetro, e dentro l'acqua
  // il serbatoio: una bottiglietta trasparente in piedi sulla canna
  const serb = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 20, 1, true), vetro); serb.position.set(0, 0.075, 0.025); g.add(serb);
  const spalla = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), vetro); spalla.position.set(0, 0.12, 0.025); g.add(spalla);
  const tappo = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.022, 12), giallo); tappo.position.set(0, 0.155, 0.025); g.add(tappo);
  const acqua = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.088, 20), acquaM); acqua.geometry.translate(0, 0.044, 0); acqua.position.set(0, 0.031, 0.025); g.add(acqua);
  const attacco = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 20), arancio); attacco.position.set(0, 0.028, 0.025); g.add(attacco);
  const guanto=manoArma(g,0,-.079,.073,'grilletto');
  guanto.rotation.x=-.28;
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 10; } });
  return { g, ugello, guanto, livello(k) { acqua.scale.y = Math.max(0.02, k); } };
}

/* L'AGO: la spada di chi e' alto un dito. Un ago da cucito lungo, un
   bottone per guardia, il manico fasciato di filo rosso, e il filo che
   pende ancora dalla cruna. L'origine è nel pugno. */
function ago() {
  const g = new THREE.Group(), acciaio = materia('metallo', 0xb4b8bc, { v: [0, .25], scala: 9 }), filo = materia('stoffa', 0x8a1a18, { scala: 16 }), bott = materia('plastica', 0xd0bf94, { scala: 9 }), nero = new THREE.MeshBasicMaterial({ color: 0x050404 });
  const p = (x, y) => new THREE.Vector2(x, y);
  g.add(new THREE.Mesh(new THREE.LatheGeometry([p(0, .86), p(.0012, .84), p(.0052, .74), p(.0074, .55), p(.0080, .30), p(.0084, .09), p(0, .09)].reverse(), 18), acciaio));
  g.add(new THREE.Mesh(new THREE.LatheGeometry([p(0, -.150), p(.0060, -.146), p(.0092, -.13), p(.0098, -.06), p(.0088, -.04)], 16).scale(1.15, 1, .62), acciaio));
  const cruna = new THREE.Mesh(new THREE.CapsuleGeometry(.0036, .036, 4, 10).scale(1, 1, 3.4), nero); cruna.position.y = -.100; g.add(cruna);
  const sh = new THREE.Shape(); sh.absarc(0, 0, .050, 0, 7); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const h = new THREE.Path(); h.absarc(a * .019, b * .019, .0052, 0, 7, true); sh.holes.push(h); }
  const guardia = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .006, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 2, curveSegments: 26 }).rotateX(-Math.PI / 2), bott); guardia.position.y = .088; g.add(guardia);
  const orlo = new THREE.Mesh(new THREE.TorusGeometry(.046, .0052, 8, 40).rotateX(Math.PI / 2), bott); orlo.position.y = .100; g.add(orlo);
  const giri = []; for (let i = 0; i < 27; i++) giri.push(new THREE.TorusGeometry(.0150 + .0012 * Math.sin(i * 2.4), .0029, 6, 18).rotateX(Math.PI / 2).rotateZ(.09 * Math.sin(i * 1.7)).translate(0, -.042 + i * .0048, 0)); g.add(new THREE.Mesh(mergeGeometries(giri), filo));
  const coda = new THREE.CatmullRomCurve3([[0, -.10, .012], [.02, -.13, .02], [.028, -.19, .012], [.012, -.24, .02], [.022, -.30, .014]].map(a => new THREE.Vector3(...a))); g.add(new THREE.Mesh(new THREE.TubeGeometry(coda, 26, .0022, 5), filo));
  g.userData.guanto = manoArma(g, 0, .022, 0, 'stretta', -1);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 10; } });
  return g;
}

/* LA CASA DI BAMBOLA, accanto al fanciullo: le finestre accese, il muro
   davanti aperto a meta'. E' quella in cui si entra. */
function casaBambola() {
  const g = new THREE.Group(), muro = materia('vernice', 0x7c7a68, { scala: 5 }), tetto = materia('legno', 0x4a1c16, { scala: 5 }), legno = materia('legno', 0x3a2416, { scala: 6 }), luce = new THREE.MeshBasicMaterial({ color: 0xffa650, toneMapped: false }), rossa = new THREE.MeshBasicMaterial({ color: 0xff3a1c, toneMapped: false }), buio = new THREE.MeshBasicMaterial({ color: 0x050304 });
  const b = (w, h, d, m, x, y, z, rz = 0, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  b(1.06, .05, .74, legno, 0, .025, 0); b(.94, .86, .03, muro, 0, .48, -.31); for (const k of [-1, 1]) b(.03, .86, .62, muro, k * .47, .48, 0); b(.94, .02, .62, legno, 0, .47, 0); b(.02, .84, .60, muro, .06, .48, 0);
  const fr = new THREE.Shape(); fr.moveTo(-.50, 0); fr.lineTo(.50, 0); fr.lineTo(0, .44); const ti = new THREE.Mesh(new THREE.ExtrudeGeometry(fr, { depth: .62, bevelEnabled: false }), muro); ti.position.set(0, .90, -.31); ti.castShadow = true; g.add(ti);
  for (const k of [-1, 1]) { b(.74, .035, .76, tetto, k * .275, 1.135, 0, -k * .722); for (let i = 0; i < 6; i++) b(.74, .012, .006, legno, k * .280, 1.158, -.30 + i * .12, -k * .722); } b(.11, .30, .11, legno, .28, 1.30, -.12);
  // il davanti: una meta' aperta come un'anta, l'altra con la finestra e la porta
  b(.44, .86, .02, muro, -.245, .48, .31); b(.44, .86, .02, muro, .66, .48, .47, 0, -.95); b(.15, .24, .022, buio, -.25, .17, .312); for (const [x, y] of [[-.36, .68], [-.14, .68]]) { b(.12, .17, .024, luce, x, y, .312); b(.014, .17, .03, legno, x, y, .315); b(.12, .014, .03, legno, x, y, .315); } b(.06, .06, .024, rossa, 0, 1.05, .312);
  // dentro: un lettino, un tavolo, una lampada accesa, un ragno sul muro
  b(.24, .07, .34, legno, .31, .56, -.08); b(.23, .05, .30, new THREE.MeshStandardMaterial({ color: 0x6a2a24, roughness: 1 }), .31, .61, -.06); b(.20, .015, .16, legno, .28, .22, -.05); for (const [x, z] of [[.20, -.11], [.36, -.11], [.20, .01], [.36, .01]]) b(.014, .17, .014, legno, x, .13, z);
  for (const [x, y] of [[.27, .85], [.27, .42]]) { const o = new THREE.Mesh(new THREE.SphereGeometry(.022, 12, 8), luce); o.position.set(x, y, 0); g.add(o); }
  const r = new THREE.Group(); r.position.set(.38, .74, -.285); g.add(r); const co = new THREE.Mesh(new THREE.SphereGeometry(.028, 12, 8).scale(1, 1.25, .8), buio); r.add(co); for (let i = 0; i < 8; i++) { const k = i & 1 ? 1 : -1, a = .7 - (i >> 1) * .42, c = new THREE.CatmullRomCurve3([[0, 0, 0], [k * .05, a * .07, .035], [k * .095, a * .13, .002]].map(q => new THREE.Vector3(...q))); r.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, .0042, 5), buio)); }
  g.traverse(o => { if (o.isMesh && o.material !== luce && o.material !== rossa) o.castShadow = true; }); g.userData = { ragno: r, luce, base: luce.color.clone() }; return g;
}

// tutti i pezzi di un gruppo, uniti per materiale (un disegno per materiale); quelli che non si uniscono restano come sono
function unisci(g) {
  g.updateMatrixWorld(true);
  const per = new Map(), fuori = new THREE.Group();
  const sole = [];
  g.traverse(o => { if (!o.isMesh || !o.geometry) return; if (!o.geometry.index) { sole.push(o); return; } const k = o.material.uuid; if (!per.has(k)) per.set(k, { mat: o.material, geos: [] }); const ge = o.geometry.clone(); ge.applyMatrix4(o.matrixWorld); ['uv1', 'uv2', 'color'].forEach(a => ge.deleteAttribute(a)); per.get(k).geos.push(ge); });
  sole.forEach(o => { const c = o.clone(); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); fuori.add(c); });
  per.forEach(({ mat, geos }) => { try { const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = m.receiveShadow = true; fuori.add(m); } catch (e) { } geos.forEach(q => q.dispose()); });
  return fuori;
}

/* LO SCHELETRO DI CONIGLIO: un solo pezzo (geometrie unite, colori per vertice:
   osso e buchi scuri), così se ne mettono tanti con un disegno solo.
   È sdraiato sul fianco: il cranio lungo col muso, le orbite grandi, gli
   incisivi; la colonna che si incurva; le costole; il bacino; le zampe
   di dietro lunghissime, ripiegate; quelle davanti corte. */
function scheletroConiglio() {
  const pezzi = [], OSSO = new THREE.Color(0xd8ccae), VECCHIO = new THREE.Color(0xb0a280), BUIO = new THREE.Color(0x0a0806);
  const metti = (geo, col, m) => { geo = geo.toNonIndexed(); if (m) geo.applyMatrix4(m); const n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (geo.attributes.uv) geo.deleteAttribute('uv'); pezzi.push(geo); };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const osso = (a, b, r0, r1, col = OSSO) => { const v = new THREE.Vector3().subVectors(b, a), L = v.length(); const g = new THREE.CylinderGeometry(r1, r0, L, 7); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); metti(g, col, new THREE.Matrix4().compose(a.clone().addScaledVector(v, L / 2), q, new THREE.Vector3(1, 1, 1))); metti(new THREE.SphereGeometry(r0 * 1.3, 7, 5), col, M(a.x, a.y, a.z)); metti(new THREE.SphereGeometry(r1 * 1.3, 7, 5), col, M(b.x, b.y, b.z)); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // il cranio: lungo, il muso affusolato, le orbite e le narici scure, gli incisivi
  metti(new THREE.SphereGeometry(0.03, 14, 10), OSSO, M(0.17, 0.04, 0, 0, 0, 0, 1.25, 0.85, 0.85));
  metti(new THREE.ConeGeometry(0.022, 0.07, 10).rotateZ(-Math.PI / 2), OSSO, M(0.225, 0.035, 0, 0, 0, 0, 1, 0.8, 0.9));
  [-1, 1].forEach(k => metti(new THREE.SphereGeometry(0.013, 8, 6), BUIO, M(0.18, 0.05, k * 0.021)));
  metti(new THREE.SphereGeometry(0.007, 6, 4), BUIO, M(0.258, 0.035, 0, 0, 0, 0, 1, 1, 1.6));
  metti(new THREE.BoxGeometry(0.006, 0.016, 0.01), new THREE.Color(0xe8d090), M(0.255, 0.018, 0));
  metti(new THREE.BoxGeometry(0.07, 0.008, 0.026), VECCHIO, M(0.2, 0.012, 0, 0, 0, 0.12));   // la mandibola
  // la colonna: vertebre in fila che si incurvano
  const spina = new THREE.CatmullRomCurve3([V(0.13, 0.04, 0), V(0.06, 0.06, 0), V(-0.03, 0.07, 0), V(-0.11, 0.05, 0), V(-0.17, 0.035, 0), V(-0.24, 0.03, 0)]);
  for (let i = 0; i <= 26; i++) { const p = spina.getPointAt(i / 26); metti(new THREE.CylinderGeometry(0.008, 0.008, 0.007, 7).rotateZ(Math.PI / 2), OSSO, M(p.x, p.y, p.z)); if (i % 2 === 0 && i < 22) metti(new THREE.ConeGeometry(0.003, 0.012, 4), OSSO, M(p.x, p.y + 0.01, p.z)); }
  // le costole: archi che scendono dalla colonna
  for (let i = 0; i < 11; i++) { const p = spina.getPointAt(0.12 + i * 0.045); [-1, 1].forEach(k => { const arco = new THREE.TorusGeometry(0.034 - Math.abs(i - 5) * 0.0018, 0.0022, 4, 10, Math.PI * 0.85); metti(arco, i % 3 ? OSSO : VECCHIO, M(p.x, p.y - 0.032, p.z + k * 0.003, Math.PI / 2, 0, k > 0 ? 0 : Math.PI)); }); }
  // il bacino
  metti(new THREE.TorusGeometry(0.018, 0.005, 6, 12), OSSO, M(-0.17, 0.03, 0, 0, Math.PI / 2, 0, 1.4, 1, 1));
  // le zampe di dietro: femore, tibia, il piede lungo — ripiegate
  [-1, 1].forEach(k => { const z = k * 0.016; osso(V(-0.17, 0.03, z), V(-0.11, 0.0, z + k * 0.01), 0.005, 0.004); osso(V(-0.11, 0.0, z + k * 0.01), V(-0.21, 0.006, z + k * 0.02), 0.0045, 0.0035); osso(V(-0.21, 0.006, z + k * 0.02), V(-0.12, 0.004, z + k * 0.03), 0.0035, 0.0025); for (let d = 0; d < 4; d++) osso(V(-0.12, 0.004, z + k * 0.03), V(-0.09, 0.003, z + k * 0.03 + (d - 1.5) * 0.004), 0.0018, 0.0012); });
  // le zampe davanti, corte
  [-1, 1].forEach(k => { const z = k * 0.012; osso(V(0.09, 0.05, z), V(0.11, 0.01, z + k * 0.01), 0.0035, 0.003); osso(V(0.11, 0.01, z + k * 0.01), V(0.15, 0.004, z + k * 0.012), 0.003, 0.0022); });
  const geo = mergeGeometries(pezzi); geo.computeVertexNormals();
  geo.scale(1.6, 1.6, 1.6);
  return geo;
}
/* il dente: la corona, le radici; ossa e denti hanno lo stesso materiale */
function dente() {
  const pezzi = [], c1 = new THREE.Color(0xe8dcc0), c2 = new THREE.Color(0xb89a6a);
  const metti = (geo, col, m) => { geo = geo.toNonIndexed(); if (m) geo.applyMatrix4(m); const n = geo.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (geo.attributes.uv) geo.deleteAttribute('uv'); pezzi.push(geo); };
  metti(new THREE.SphereGeometry(0.009, 8, 6), c1, new THREE.Matrix4().makeScale(1, 0.9, 0.85));
  [-1, 1].forEach(k => metti(new THREE.ConeGeometry(0.004, 0.017, 6).rotateX(Math.PI), c2, new THREE.Matrix4().makeTranslation(k * 0.0035, -0.011, 0)));
  const geo = mergeGeometries(pezzi); geo.computeVertexNormals(); geo.scale(1.8, 1.8, 1.8); return geo;
}

export async function buildGioco1(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = quality.high;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [];
  const at = (x, y, z) => [x, Y + y, z];
  const tick = () => new Promise(r => setTimeout(r, 0));
  const rr = rng(1601);

  /* ===================== LA STANZA DIROCCATA (il fanciullo ti aspetta) ===================== */
  const landa = new THREE.Group(); g.add(landa);
  const RX = 7, RZ = 6, RH = 3.4;            // la stanza: x ±7, z ±6, alta 3,4
  const alt = () => 0;
  const BX = 0, BZ = -2.2;                   // il bambino, in mezzo, un po' verso il muro crollato
  // i muri: carta marcia e intonaco (come la sala di Radio KaOsS), coi buchi
  const muroRotto = (L, buchi, tile, seed) => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, RH); sh.lineTo(0, RH); sh.lineTo(0, 0);
    buchi.forEach(b => sh.holes.push(b));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
    const t = wallTextures(seed, tile, RH, { paper: ['#2a241c', '#342c22', '#3e3428'], tearsN: Math.round(tile * 3), holes: 4 });
    [t.map, t.bump].forEach(x => { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(1 / tile, 1 / RH); });
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 1.4, roughness: 0.95 })); m.castShadow = m.receiveShadow = true; return m;
  };
  const crollo = (cx, cy, rx, ry, seed) => { const r = rng(seed), p = new THREE.Path(), n = 30; for (let i = 0; i <= n; i++) { const a = -i / n * Math.PI * 2, k = 0.7 + r() * 0.35; const x = cx + Math.cos(a) * rx * k, y = Math.max(0.12, Math.min(RH - 0.12, cy + Math.sin(a) * ry * k)); i ? p.lineTo(x, y) : p.moveTo(x, y); } return p; };
  const porta = { x0: RX - 0.68, x1: RX + 0.68, y1: 2.25 };   // il vano dell'ascensore nel muro davanti
  const vano = new THREE.Path(); vano.moveTo(porta.x0, 0.0); vano.lineTo(porta.x1, 0.0); vano.lineTo(porta.x1, porta.y1); vano.lineTo(porta.x0, porta.y1); vano.lineTo(porta.x0, 0.0);
  const fondo = muroRotto(RX * 2, [crollo(RX - 0.3, 1.75, 5.6, 1.75, 2101)], 7, 2102); fondo.position.set(-RX, 0, -RZ - 0.3); landa.add(fondo);
  const davanti = muroRotto(RX * 2, [vano, crollo(2.2, 2.5, 0.5, 0.35, 2103)], 7, 2104); davanti.rotation.y = Math.PI; davanti.position.set(RX, 0, RZ + 0.3); landa.add(davanti);
  const sinistra = muroRotto(RZ * 2, [crollo(4, 1.9, 0.7, 0.55, 2105), crollo(9.2, 2.6, 0.5, 0.4, 2106)], 6, 2107); sinistra.rotation.y = Math.PI / 2; sinistra.position.set(-RX - 0.3, 0, RZ); landa.add(sinistra);
  const destra = muroRotto(RZ * 2, [crollo(3.2, 1.2, 0.6, 0.6, 2108)], 6, 2109); destra.rotation.y = -Math.PI / 2; destra.position.set(RX + 0.3, 0, -RZ); landa.add(destra);
  // il conto: sul muro a sinistra il fanciullo segna col gesso le stanze che hai fatto (il record),
  // a stanghette, cinque alla volta, con la scrittura storta di un bambino. Tela sua, fuori dalla cottura.
  const contoC = document.createElement('canvas'); contoC.width = 1024; contoC.height = 512;
  const contoT = new THREE.CanvasTexture(contoC); contoT.colorSpace = THREE.SRGBColorSpace; contoT.anisotropy = 4;
  const conto = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.05), new THREE.MeshStandardMaterial({ map: contoT, transparent: true, roughness: 1, emissive: 0xffffff, emissiveMap: contoT, emissiveIntensity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  conto.rotation.y = Math.PI / 2; conto.position.set(-RX + 0.012, 1.12, -1.62); landa.add(conto);
  let contoN = -1;
  const segnaConto = () => {
    const n = +(localStorage.getItem(RECORD) || 0); if (n === contoN) return; contoN = n;
    const f = contoC.getContext('2d'), r = rng(1663); f.clearRect(0, 0, 1024, 512);
    const gesso = (x0, y0, x1, y1, w) => { f.strokeStyle = `rgba(226,222,208,${0.7 + r() * 0.25})`; f.lineWidth = w; f.lineCap = 'round'; f.beginPath(); f.moveTo(x0, y0); const mx = (x0 + x1) / 2 + (r() - 0.5) * 6, my = (y0 + y1) / 2 + (r() - 0.5) * 6; f.quadraticCurveTo(mx, my, x1, y1); f.stroke();
      f.strokeStyle = 'rgba(240,236,224,.25)'; f.lineWidth = w * 0.4; f.beginPath(); f.moveTo(x0 + 2, y0 + 1); f.lineTo(x1 + 1, y1 - 1); f.stroke(); };
    // la scritta in alto, lettere grandi e storte
    f.save(); f.translate(40, 92); f.rotate(-0.05); f.font = 'bold 74px "Comic Sans MS", "Chalkboard", cursive'; f.fillStyle = 'rgba(228,224,210,.85)';
    let x = 0; 'stanze'.split('').forEach(ch => { f.save(); f.translate(x, (r() - 0.5) * 12); f.rotate((r() - 0.5) * 0.25); f.fillText(ch === 'n' && r() < 0.5 ? 'N' : ch, 0, 0); f.restore(); x += f.measureText(ch).width + 4 + r() * 6; });
    f.restore();
    if (n === 0) { f.font = '54px "Comic Sans MS", cursive'; f.fillStyle = 'rgba(220,216,200,.55)'; f.fillText('ancora niente', 80, 250); contoT.needsUpdate = true; return; }
    // le stanghette: gruppi da cinque (quattro dritte e una di traverso); se sono troppe si stringono
    const gruppi = Math.ceil(n / 5), perRiga = 8, righe = Math.ceil(gruppi / perRiga), sc = Math.min(1, 3 / righe);
    for (let gI = 0; gI < gruppi; gI++) {
      const riga = Math.floor(gI / perRiga), col = gI % perRiga, k = Math.min(5, n - gI * 5);
      const gx = 50 + col * 118 * Math.max(0.7, sc) + (r() - 0.5) * 8, gy = 150 + riga * 120 * sc + (r() - 0.5) * 10, h = 96 * sc;
      for (let s = 0; s < Math.min(4, k); s++) { const sx = gx + s * 20 * Math.max(0.75, sc); gesso(sx + (r() - 0.5) * 5, gy + (r() - 0.5) * 6, sx + (r() - 0.5) * 7, gy + h + (r() - 0.5) * 8, 7 * Math.max(0.7, sc)); }
      if (k === 5) gesso(gx - 12, gy + h * 0.78, gx + 82 * Math.max(0.75, sc), gy + h * 0.22, 7 * Math.max(0.7, sc));
    }
    // il numero, cerchiato, in basso a destra
    f.save(); f.translate(860, 440); f.rotate(0.06); f.font = 'bold 86px "Comic Sans MS", cursive'; f.fillStyle = 'rgba(232,228,214,.9)'; f.textAlign = 'center'; f.fillText(String(n), 0, 0);
    f.strokeStyle = 'rgba(226,222,208,.7)'; f.lineWidth = 5; f.beginPath(); f.ellipse(0, -28, 90, 62, -0.1, 0.2, Math.PI * 2.1); f.stroke(); f.restore();
    contoT.needsUpdate = true;
  };
  segnaConto();
  await tick();
  // il pavimento di assi, il soffitto sfondato
  const ft = floorTextures(2110, RX * 2, RZ * 2);
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshStandardMaterial({ map: ft.map, bumpMap: ft.bump, bumpScale: 1, roughness: 0.8, color: 0x8a7a68 })); pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; landa.add(pav);
  const cieloBuco = new THREE.Shape(); cieloBuco.moveTo(-RX, -RZ); cieloBuco.lineTo(RX, -RZ); cieloBuco.lineTo(RX, RZ); cieloBuco.lineTo(-RX, RZ); cieloBuco.lineTo(-RX, -RZ);
  { const r = rng(2111), p = new THREE.Path(); for (let i = 0; i <= 24; i++) { const a = -i / 24 * Math.PI * 2, k = 0.65 + r() * 0.4; const x = -1.5 + Math.cos(a) * 3.4 * k, z = -3.2 + Math.sin(a) * 2.2 * k; i ? p.lineTo(x, z) : p.moveTo(x, z); } cieloBuco.holes.push(p); }
  const ct2 = ceilingTextures(2112, RX * 2, RZ * 2);
  const sof = new THREE.Mesh(new THREE.ShapeGeometry(cieloBuco, 12), new THREE.MeshStandardMaterial({ map: ct2.map, bumpMap: ct2.bump, color: 0x6a6258, roughness: 0.95, side: THREE.DoubleSide }));
  { const uv = sof.geometry.attributes.uv, pp = sof.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pp.getX(i) + RX) / (RX * 2), (pp.getY(i) + RZ) / (RZ * 2)); }
  sof.rotation.x = Math.PI / 2; sof.position.y = RH; landa.add(sof);
  // le macerie: calcinacci e travi cadute sotto il crollo
  const maceria = new THREE.MeshStandardMaterial({ color: 0x5a5248, roughness: 1 }), mattone = new THREE.MeshStandardMaterial({ color: 0x6e2e22, roughness: 0.95 }), trave = new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.85 });
  const rm = rng(2113), rovine = new THREE.Group();
  for (let i = 0; i < (hi ? 70 : 40); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12 + rm() * 0.3, 0.06 + rm() * 0.12, 0.1 + rm() * 0.2), rm() < 0.5 ? mattone : maceria); const nearBack = rm() < 0.7; m.position.set((rm() - 0.5) * (nearBack ? 11 : 13), 0.05, nearBack ? -RZ + 0.3 + rm() * 1.6 : (rm() - 0.5) * 11); m.rotation.set(rm() * 0.5, rm() * 6.28, rm() * 0.5); m.castShadow = m.receiveShadow = true; rovine.add(m); }
  landa.add(unisci(rovine));
  [[-3.5, 0.25, -4.8, 0.4, 0.9], [2.6, 0.6, -4.4, -0.6, 0.35]].forEach(([x, y, z, ry, rz]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.26), trave); m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.castShadow = true; landa.add(m); });
  await tick();

  /* ---- fuori dal muro crollato: il cielo e il mare ---- */
  canvas(16,512); // Riserva lo stesso indice nella cache del museo.
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false })); landa.add(cielo);
  const NS = hi ? 1350 : 620, sp = new Float32Array(NS * 3), sc2 = new Float32Array(NS * 3);
  for (let i = 0; i < NS; i++) { const u = rr(), a = rr() * Math.PI * 2, y = 0.06 + u * 0.94, rad = Math.sqrt(1 - y * y); sp.set([Math.cos(a) * rad * 850, y * 850, Math.sin(a) * rad * 850], i * 3); const b = 0.35 + rr() * 0.65; sc2.set([b, b, b], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc2, 3));
  const stelle = new THREE.Points(sg, new THREE.PointsMaterial({ size: hi ? 2.2 : 3, vertexColors: true, fog: false, transparent: true, opacity: 0.9 })); landa.add(stelle);
  // Un orizzonte di foschia, senza cartelloni. I riflessi si calcolano una sola volta.
  const aria = document.createElement('canvas'); aria.width=2; aria.height=256;
  const pennello=aria.getContext('2d'), notte=pennello.createLinearGradient(0,0,0,256);
  for(const [h,c] of [[0,'#020512'],[.38,'#0e1a31'],[.47,'#335369'],[.5,'#91a7ae'],[.54,'#111f37'],[1,'#020408']]) notte.addColorStop(h,c);
  pennello.fillStyle=notte;pennello.fillRect(0,0,2,256);
  cielo.material.map=new THREE.CanvasTexture(aria);
  cielo.material.map.colorSpace=THREE.SRGBColorSpace;
  const acquaScura=document.createElement('canvas'); acquaScura.width=512; acquaScura.height=256;
  const mareF=acquaScura.getContext('2d'), mareR=rng(613), grad=mareF.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'#486479');grad.addColorStop(1,'#08101f');mareF.fillStyle=grad;mareF.fillRect(0,0,512,256);
  for(let i=0;i<850;i++){mareF.fillStyle=i%2?'#c9e6fa33':'#080e1844';mareF.fillRect(mareR()*512,mareR()*256,2+mareR()*41,1);}
  const mareT=new THREE.CanvasTexture(acquaScura);mareT.colorSpace=THREE.SRGBColorSpace;
  mareT.wrapS=THREE.RepeatWrapping;mareT.repeat.x=6;
  const mare = new THREE.Mesh(new THREE.PlaneGeometry(1250,800),new THREE.MeshBasicMaterial({map:mareT,fog:false}));
  mare.rotation.x=-Math.PI/2; mare.position.set(0,-9,-400); landa.add(mare);
  const scogliera = new THREE.Mesh(new THREE.BoxGeometry(60, 9, 8), new THREE.MeshStandardMaterial({ color: 0x0c0a08, roughness: 1 })); scogliera.position.set(0, -4.5, -RZ - 4.3); landa.add(scogliera);
  const orizzonte = new THREE.DirectionalLight(0x4a5a8a, 1.2); orizzonte.position.set(0, 4, -30); landa.add(orizzonte);
  await tick();

  /* ---- il bambino, col coniglio, legato ai fili ---- */
  const B = bambino(); B.g.position.set(BX, 0, BZ); landa.add(B.g);
  B.g.scale.setScalar(1.65);
  const EF2 = effetti(landa, hi), BAM = casaBambola(); BAM.position.set(BX + 1.75, 0, BZ + .15); BAM.rotation.y = -.55; BAM.scale.setScalar(.92); landa.add(BAM);
  // una lampadina nuda sopra di lui, che dondola piano: sotto c'e' lui, il resto e' buio
  const cavo = new THREE.Group(); cavo.position.set(BX + .5, RH, BZ + .9); landa.add(cavo);
  { const f = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .95, 5), new THREE.MeshStandardMaterial({ color: 0x0c0a0a })); f.position.y = -.475; const po = new THREE.Mesh(new THREE.CylinderGeometry(.026, .032, .08, 12), new THREE.MeshStandardMaterial({ color: 0x6a4a1c, metalness: .8, roughness: .4 })); po.position.y = -.98; const bu = new THREE.Mesh(new THREE.SphereGeometry(.052, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffdca0, toneMapped: false })); bu.scale.y = 1.25; bu.position.y = -1.06; cavo.add(f, po, bu); }
  const animaLanda = (t, dt) => { cavo.rotation.z = Math.sin(t * .9) * .09; cavo.rotation.x = Math.cos(t * .7) * .06; riflesso.position.set(cavo.position.x + Math.sin(cavo.rotation.z) * 1.1, RH - 1.12, cavo.position.z - Math.sin(cavo.rotation.x) * 1.1); riflesso.intensity = 17 * (Math.sin(t * 31) * Math.sin(t * 4.7) > .93 ? .4 : 1); const u = BAM.userData, sp = Math.sin(t * .37) > .9; u.luce.color.copy(u.base).multiplyScalar((sp ? .12 : 1) * (.93 + .07 * Math.sin(t * 13))); u.ragno.position.y = .74 + Math.sin(t * .5) * .06; u.ragno.rotation.z = Math.sin(t * .31) * .8; };
  const C = coniglio(1610, 'bianco', 0.75);   // costruito ma non messo: il coniglio adesso e' la sagoma nera che abbraccia (cosi' le texture gia' cotte della stanza restano valide)
  const nB = { id: 'bambino', label: 'il bambino', view: view(at(BX, 1.6, BZ + 2.4), at(BX, 0.5, BZ)) }; nodes.push(nB);
  // i fili: partono da lui, strisciano per terra e finiscono nelle lampadine
  const filoM = new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.4, metalness: 0.5 });
  const vetroSpento = new THREE.MeshStandardMaterial({ color: 0x3a3830, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.65 });
  const portalampadaM = new THREE.MeshStandardMaterial({ color: 0x1a1816, metalness: 0.5, roughness: 0.5 });
  const lampadine = [];
  const NL = hi ? 10 : 7;
  for (let i = 0; i < NL; i++) {
    const a = i / NL * Math.PI * 2 + rr() * 0.3, R = 1.8 + rr() * 3.6;
    let x = BX + Math.cos(a) * R, z = BZ + Math.sin(a) * R * 0.9; x = Math.max(-RX + 0.5, Math.min(RX - 0.5, x)); z = Math.max(-RZ + 0.6, Math.min(RZ - 1.2, z));
    if (Math.abs(x)<.9) x = x<0 ? -.9 : .9;
    const p0 = new THREE.Vector3(BX + (rr() - 0.5) * 0.1, 0.22 + rr() * 0.18, BZ - 0.1);   // dalle prese nella schiena
    const curva = new THREE.CatmullRomCurve3([p0, new THREE.Vector3(BX + Math.cos(a) * 0.35, 0.03, BZ + Math.sin(a) * 0.35), new THREE.Vector3((BX + x) / 2 + (rr() - 0.5) * 0.8, 0.02, (BZ + z) / 2 + (rr() - 0.5) * 0.8), new THREE.Vector3(x, 0.06, z)]);
    void curva;   // i fili non ci sono piu': il fanciullo e' solo una sagoma col coniglio
    const lamp = new THREE.Group(); lamp.position.set(x, 0, z); lamp.rotation.z = (rr() - 0.5) * 1.4; landa.add(lamp);
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.08, 10), portalampadaM); pl.position.y = 0.04; lamp.add(pl);
    const accesa = i % 4 === 0;   // solo poche sono accese
    const mat = accesa ? new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffb860, emissiveIntensity: 2 }) : vetroSpento;
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), mat); v.scale.y = 1.25; v.position.y = 0.14; lamp.add(v);
    if (accesa) { const l = new THREE.PointLight(0xffb060, 8, 7, 1.5); l.position.set(0, 0.3, 0); lamp.add(l); lampadine.push({ l, mat, f: rr() * 10, scatto: 0 }); }
  }
  await tick();

  /* ---- gli scheletri di coniglio e i denti (instanced: tanti, leggeri) ---- */
  const ossoM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
  const NSC = hi ? 10 : 5, scheletri = new THREE.InstancedMesh(scheletroConiglio(), ossoM, NSC), o3 = new THREE.Object3D();
  const libero = (x, z, m) => Math.hypot(x - BX, z - BZ) > m && Math.abs(x) < RX - 0.4 && z > -RZ + 0.4 && z < RZ - 0.4 && !(Math.abs(x) < 1 && z > RZ - 1.8);
  for (let i = 0; i < NSC; i++) { let x, z, k = 0; do { x = (rr() - 0.5) * (RX * 2 - 1); z = (rr() - 0.5) * (RZ * 2 - 1); k++; } while (k < 30 && !libero(x, z, 0.9)); o3.position.set(x, 0, z); o3.rotation.set(0, rr() * 6.28, 0); const s = 0.9 + rr() * 0.5; o3.scale.set(s, s, s); o3.updateMatrix(); scheletri.setMatrixAt(i, o3.matrix); }
  scheletri.castShadow = true; scheletri.receiveShadow = true; landa.add(scheletri);
  const ND = hi ? 230 : 105, denti = new THREE.InstancedMesh(dente(), ossoM, ND);
  for (let i = 0; i < ND; i++) {
    const mucchio = i < ND * 0.35;   // un terzo ammucchiato ai piedi del bambino
    let x, z; if (mucchio) { const a = rr() * 6.28, d = 0.3 + rr() * 0.9; x = BX + Math.cos(a) * d; z = BZ + 0.3 + Math.sin(a) * d * 0.7; } else { x = (rr() - 0.5) * (RX * 2 - 1); z = (rr() - 0.5) * (RZ * 2 - 1); }
    o3.position.set(x, 0.006, z); o3.rotation.set(rr() * 3, rr() * 6.28, rr() * 3); const s = 0.8 + rr() * 0.9; o3.scale.set(s, s, s); o3.updateMatrix(); denti.setMatrixAt(i, o3.matrix);
  }
  denti.castShadow = true; landa.add(denti);
  await tick();

  /* ---- i manifesti: anche i conigli hanno le ali ---- */
  const MAN = [['anche i conigli', 'hanno le ali'], ['chi ha visto', 'IL GATTO?', 'grande come una stanza'], ['le briciole', 'portano alla tana'], ['non guardare', 'sotto il letto'], ['senza ricordo,', 'non ti perdono'], ['regola 1: zitto', 'regola 2: guarda', 'in alto'], ['anche i conigli', 'hanno le ali'], ['ED, devi tornare', 'a casa, ED!']];
  const manifesto = (righe, seed) => {
    const r = rng(seed), c = Object.assign(document.createElement('canvas'), { width: 384, height: 512 }), f = c.getContext('2d');
    const carta = r() < 0.3 ? '#c4b898' : '#ddd2b8'; f.fillStyle = carta; f.fillRect(0, 0, 384, 512);
    for (let i = 0; i < 24; i++) { f.fillStyle = `rgba(70,50,30,${0.05 + r() * 0.14})`; torn(f, r, r() * 384, r() * 512, 10 + r() * 60, 8 + r() * 50, 0.6, 20); f.fill(); }
    f.fillStyle = '#120c08'; f.textAlign = 'center'; f.textBaseline = 'middle';
    righe.forEach((t, i) => { let size = 52; f.font = `900 ${size}px Impact, "Arial Black", ${FONT}`; while (f.measureText(t).width > 340 && size > 18) { size -= 3; f.font = `900 ${size}px Impact, "Arial Black", ${FONT}`; } f.fillStyle = /ali|GATTO|perdono|letto|alto|tana/.test(t) ? '#8a1008' : '#120c08'; f.fillText(t, 192, 180 + i * 72 - (righe.length - 2) * 36); });
    // il coniglio con le ali, disegnato in fondo
    f.strokeStyle = '#120c08'; f.lineWidth = 4; f.beginPath(); f.ellipse(192, 420, 34, 24, 0, 0, 7); f.stroke(); f.beginPath(); f.ellipse(176, 378, 8, 26, -0.2, 0, 7); f.stroke(); f.beginPath(); f.ellipse(206, 378, 8, 26, 0.2, 0, 7); f.stroke();
    f.beginPath(); f.moveTo(160, 410); f.quadraticCurveTo(110, 370, 96, 420); f.quadraticCurveTo(122, 412, 160, 425); f.stroke(); f.beginPath(); f.moveTo(224, 410); f.quadraticCurveTo(274, 370, 288, 420); f.quadraticCurveTo(262, 412, 224, 425); f.stroke();
    f.globalCompositeOperation = 'destination-out'; [[0, 0], [384, 0], [0, 512], [384, 512]].forEach(([x, y]) => { if (r() < 0.55) { torn(f, r, x, y, 30 + r() * 50, 30 + r() * 50, 0.7, 18); f.fill(); } }); f.globalCompositeOperation = 'source-over';
    const geo = new THREE.PlaneGeometry(0.66, 0.88, 6, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (y < -0.3 && Math.abs(x) > 0.2 ? (Math.abs(x) - 0.2) * 0.3 : 0) + Math.sin(y * 8) * 0.004); } geo.computeVertexNormals();
    return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: (t => { t.colorSpace = THREE.SRGBColorSpace; return t; })(new THREE.CanvasTexture(c)), transparent: true, alphaTest: 0.1, roughness: 0.85, side: THREE.DoubleSide }));
  };
  [[-RX + 0.02, 1.7, -3.4, Math.PI / 2], [-RX + 0.02, 1.5, 0.2, Math.PI / 2], [-RX + 0.02, 1.8, 3.4, Math.PI / 2], [RX - 0.02, 1.6, -2.2, -Math.PI / 2], [RX - 0.02, 1.9, 1.4, -Math.PI / 2], [RX - 0.02, 1.4, 4.4, -Math.PI / 2], [-2.4, 1.6, RZ - 0.02, Math.PI], [3.6, 1.7, RZ - 0.02, Math.PI]].forEach(([x, y, z, ry], i) => {
    const m = manifesto(MAN[i], 2130 + i); m.position.set(x, y, z); m.rotation.y = ry; m.rotation.z = (rr() - 0.5) * 0.1; landa.add(m);
    interact.push({ mesh: m, label: MAN[i].join(' '), view: null, action: () => say(MAN[i].join(' ')) });
  });
  await tick();

  /* ---- l'ascensore, alle tue spalle: da lì si torna ---- */
  const acciaioM = new THREE.MeshStandardMaterial({ color: 0x8a8c90, metalness: 0.85, roughness: 0.35 });
  const anteA = [-1, 1].map(k => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.25, 0.05), acciaioM); a.position.set(k * 0.5, 1.125, RZ + 0.12); landa.add(a); return { a, k }; });
  const cabinaLuce = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 2.25), new THREE.MeshBasicMaterial({ color: 0xd8e0f0, toneMapped: false })); cabinaLuce.position.set(0, 1.125, RZ + 0.28); cabinaLuce.rotation.y = Math.PI; landa.add(cabinaLuce);
  const luceAsc = new THREE.PointLight(0xc8d4f0, 4, 5, 1.6); luceAsc.position.set(0, 1.8, RZ - 0.3); landa.add(luceAsc);
  const nAsc = { id: 'ascensore', label: 'l\'ascensore', view: view(at(0, 1.6, RZ - 1.4), at(0, 1.2, RZ)) }; nodes.push(nAsc);
  const torna = () => { chiudiDialogo(); ctx.esciDalGioco ? ctx.esciDalGioco('lift') : ctx.entra && ctx.entra('lift'); };
  [...anteA.map(q => q.a), cabinaLuce].forEach(m => interact.push({ mesh: m, label: 'l\'ascensore · torna su', view: nAsc.view, action: torna }));
  const fioca = new THREE.HemisphereLight(0x697ca1, 0x36211c, 2.9); landa.add(fioca);
  const riflesso = new THREE.PointLight(0xffc382, 17, 8, 1.6);
  riflesso.position.set(BX-1.6,2.4,BZ+1.9); riflesso.userData.prio=2;
  landa.add(riflesso);
  await tick();

  /* ---------- il dialogo col fanciullo: le frasi stanno in stanze/frasi.js ---------- */
  const FR = creaFrasi(), dlg = document.createElement('div'); dlg.id = 'bambino-dlg'; document.body.appendChild(dlg);
  let dialogo = null, dopoNo = 0, gen = 0;
  function scrivi(testo, scelte, poi) {
    dlg.style.display = 'block'; dlg.innerHTML = '<div class="t" style="min-height:1.36em"></div><div class="s" style="margin-top:14px;display:flex;gap:12px"></div>';
    const tEl = dlg.querySelector('.t'), sEl = dlg.querySelector('.s'), mio = ++gen; let i = 0; dlg._scelte = null;
    clearInterval(dlg._t); dlg._t = setInterval(() => {
      if (mio !== gen) return; tEl.textContent = testo.slice(0, ++i); if (i < testo.length) return; clearInterval(dlg._t);
      if (scelte && scelte.length) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { } let fatto = false; dlg._scelte = scelte.map(([etichetta, fn]) => { const via = () => { if (fatto || mio !== gen) return; fatto = true; dlg._scelte = null; fn(); }, b = document.createElement('button'); b.textContent = etichetta; ['pointerdown', 'mousedown', 'touchstart'].forEach(tp => b.addEventListener(tp, e => e.stopPropagation())); b.addEventListener('pointerup', e => { e.stopPropagation(); e.preventDefault(); via(); }); b.addEventListener('click', e => { e.stopPropagation(); via(); }); sEl.appendChild(b); return via; }); }
      if (poi) setTimeout(() => { if (mio === gen) poi(); }, 900 + testo.length * 22);
    }, 30); return mio;
  }
  function chiudiDialogo() { gen++; clearInterval(dlg._t); dlg.style.display = 'none'; dialogo = null; dlg._scelte = null; }
  // con la tastiera: S / N (o 1 / 2, Invio = sì)
  addEventListener('keydown', e => { if (!dlg._scelte || dlg.style.display === 'none') return; const i = { KeyS: 0, Digit1: 0, Enter: 0, KeyN: 1, Digit2: 1 }[e.code]; if (i != null && dlg._scelte[i]) { e.preventDefault(); e.stopImmediatePropagation(); dlg._scelte[i](); } }, true);
  // mentre ci sono le scelte, un clic fuori dai tasti non riprende il mouse (così i tasti restano cliccabili)
  addEventListener('mousedown', e => { if (dlg._scelte && dlg.style.display !== 'none' && !dlg.contains(e.target)) e.stopPropagation(); }, true);
  /* quello che il fanciullo sa di te, adesso */
  const adesso = () => ({ ...esito, partite, record: +(localStorage.getItem(RECORD) || 0), arma: armato() ? ctx.__armeria.arma : '', ora: new Date().getHours() });
  function domanda(ancora) {
    const s = adesso(); scrivi(FR.domanda(s, ancora), [
      ['sì', () => { dopoNo = 1e9; scrivi(FR.si(s), [], () => { chiudiDialogo(); inizia(); dopoNo = 3; if (window.Tutorial3D) window.Tutorial3D.cosa('casa-fanciullo', matchMedia('(hover: none)').matches, ctx); }); }],
      ['no', () => { dopoNo = 9; scrivi(FR.no(), [], () => chiudiDialogo()); }]
    ]);
  }
  function parla(morto) {
    if (dialogo || inCasa) return; dialogo = true; const s = adesso(), frasi = morto ? FR.preso(s) : FR.saluto(s); setTimeout(prepara, 350);
    (function di(i) { i < frasi.length ? scrivi(frasi[i], [], () => di(i + 1)) : domanda(morto); })(0);
  }
  B.g.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'il fanciullo', view: nB.view, action: () => parla() }); });

  /* ===================== LA CASA ===================== */
  const casa = new THREE.Group(); casa.position.x = CX; casa.visible = false; g.add(casa);
  const W = 30, D = 34, hw = W / 2, hd = D / 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const FAB = creaCasa(hi); await tick();
  const C3 = await creaCorpi({ hi }); casa.add(C3.g); await tick();
  const effG = new THREE.Group(); casa.add(effG); const EF = effetti(effG, hi), pelle = creaPelle();
  const TIPI = ['camera', 'cucina', 'bagno', 'salotto'], NOMI = { bagno: 'il bagno', cucina: 'la cucina', salotto: 'il salotto', camera: 'la camera' };

  /* ---------- quello che si vede sullo schermo: poche cose, nello stile dei comandi ---------- */
  const telefono = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
  const hud = document.createElement('div'); hud.id = 'rk-filo'; hud.style.display = 'none';
  const BOT = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.4"/><circle cx="12" cy="12" r="7.4" class="o"/><g class="b"><circle cx="9.7" cy="9.7" r="1.35"/><circle cx="14.3" cy="9.7" r="1.35"/><circle cx="9.7" cy="14.3" r="1.35"/><circle cx="14.3" cy="14.3" r="1.35"/></g></svg>';
  hud.innerHTML = `<style>
    #rk-filo{position:fixed;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:12;pointer-events:none;color:#efe8d6;width:min(330px,60vw);font:13px/1.35 Inconsolata,Consolas,monospace;letter-spacing:.03em;text-shadow:0 0 4px #000,0 1px 2px #000;text-align:center}
    #rk-filo .bo{display:flex;justify-content:center;gap:5px;margin:0 0 5px}
    #rk-filo .bo svg{width:21px;height:21px;fill:#b3241a;filter:drop-shadow(0 1px 2px #000);transition:transform .25s,opacity .25s}
    #rk-filo .bo svg .o{fill:none;stroke:#5e0d08;stroke-width:1.4}#rk-filo .bo svg .b{fill:#1a0403}
    #rk-filo .bo svg.no{opacity:.28;fill:#2a2624;transform:scale(.8) rotate(40deg)}#rk-filo .bo svg.di{fill:#c2c6c8}
    #rk-filo .st{display:inline-block;padding:2px 10px 3px;background:rgba(6,4,5,.58);border-radius:3px}#rk-filo .st b{color:#fff;font-weight:400}
    #rk-filo .ac{height:3px;background:#0008;margin:6px auto 0;width:128px;border-radius:2px;overflow:hidden}#rk-filo .ac i{display:block;height:100%;background:#9fd6ea;transform-origin:left}
    #rk-filo .ac.gelo i{background:#e6fbff}
    #rk-filo .ca{margin-top:8px;display:none}#rk-filo .ca.si{display:block}#rk-filo .ca div{height:5px;background:#000a;border:1px solid #efe8d655;margin-top:3px}#rk-filo .ca i{display:block;height:100%;background:#c4211c;transform-origin:left;transition:transform .2s}
    #rk-onda{position:fixed;left:50%;top:27%;transform:translateX(-50%);z-index:12;pointer-events:none;text-align:center;color:#efe8d6;font-family:Inconsolata,Consolas,monospace;text-shadow:0 0 14px #000,0 2px 4px #000;opacity:0;transition:opacity .35s;width:92vw}
    #rk-onda small{display:block;font-size:14px;letter-spacing:.12em;color:#efe8d6cc}#rk-onda b{display:block;font-size:clamp(34px,7vw,68px);line-height:1.04;font-weight:700;letter-spacing:-.02em;margin:2px 0 4px}#rk-onda u{display:block;width:64px;height:3px;background:#c4211c;margin:0 auto 8px;text-decoration:none;transform-origin:center;transform:scaleX(0);transition:transform .5s .1s}#rk-onda.si{opacity:1}#rk-onda.si u{transform:scaleX(1)}
    #rk-morso{position:fixed;inset:0;z-index:25;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(circle at 50% 50%,transparent 38%,#7a0604cc 92%)}
    #rk-morso i{position:absolute;left:50%;top:50%;width:0;height:0}#rk-morso i::after{content:'';position:absolute;left:-90px;top:calc(-1*min(38vh,38vw));width:180px;height:34px;border-radius:50% 50% 0 0/100% 100% 0 0;border-top:7px solid #ff3a22;filter:blur(1.5px)}
    #bambino-dlg{box-sizing:border-box;position:fixed;left:50%;bottom:max(70px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;width:min(620px,92vw);padding:16px 20px;background:rgba(6,4,5,.82);border:0;border-left:3px solid #c4211c;color:#efe8d6;font:clamp(17px,2vw,21px)/1.36 Inconsolata,Consolas,monospace;text-align:left;display:none}
    #bambino-dlg .s:empty{display:none!important}
    #bambino-dlg button{font:inherit;font-size:17px;color:#efe8d6;background:rgba(20,8,8,.6);border:1px solid rgba(232,224,208,.45);border-bottom-width:3px;border-radius:4px;padding:9px 26px;cursor:pointer;touch-action:manipulation;pointer-events:auto}
    #bambino-dlg button:hover,#bambino-dlg button:focus-visible{background:#c4211c;color:#fff}
    @media(max-height:500px){#rk-filo .ce{position:absolute;right:calc(100% + 4px);top:-4px;width:34px;height:44px}#bambino-dlg{bottom:8px;padding:9px 14px}#rk-filo{top:calc(6px + env(safe-area-inset-top));font-size:12px}#rk-filo .bo svg{width:17px;height:17px}#rk-onda{top:20%}}
    @media(max-width:620px){#rk-filo{top:calc(52px + env(safe-area-inset-top));width:74vw}}
    #rk-filo .ce{display:block;width:40px;height:52px;margin:0 auto -2px;overflow:visible;filter:drop-shadow(0 0 9px #ff8a2a99)}
  </style><svg class="ce" viewBox="0 0 40 52"><path d="M18.6 33h2.8v18h-2.8z" fill="#8d7450"/><circle cx="20" cy="33" r="3.1" fill="#2a120c"/><g class="fi"><path d="M20 3c4 8 9 13 9 21a9 10 0 0 1-18 0c0-8 6-12 9-21z" fill="#ff8a24" opacity=".85"/><path d="M20 14c2.4 5 5 8 5 12.4a5 6.4 0 0 1-10 0c0-4.600 3-7.400 5-12.400z" fill="#ffe9a8"/></g></svg><div class="bo"></div><div class="st"></div><div class="ac"><i></i></div><div class="ca"><span></span><div><i></i></div></div>`;
  document.body.appendChild(hud);
  const q$ = s => hud.querySelector(s), boF = q$('.bo'), stF = q$('.st'), acF = q$('.ac'), caF = q$('.ca'), ceF = q$('.fi');
  const ondaF = document.createElement('div'); ondaF.id = 'rk-onda'; ondaF.innerHTML = '<small></small><b></b><u></u><small></small>'; document.body.appendChild(ondaF);
  const morsoF = document.createElement('div'); morsoF.id = 'rk-morso'; morsoF.innerHTML = '<i></i>'; document.body.appendChild(morsoF);
  let ondaT = 0, hudT = 0, botti = '';
  function annuncia(grande, sotto, n = '', ms = 2300) { clearTimeout(ondaT); const [a, b, , c] = ondaF.children; a.textContent = n || ''; b.textContent = grande; c.textContent = sotto || ''; ondaF.classList.add('si'); ondaT = setTimeout(() => ondaF.classList.remove('si'), ms); }

  /* ---------- la partita ---------- */
  const nuovaPartita = () => ({ armi: new Set(['pistola']), vita: 5, max: 5, scudo: false, uccisi: 0, forza: 1, passo: 1, avuti: {}, chi: '' });
  let G1 = nuovaPartita(), partite = 0, esito = { chi: '', arrivo: 0, nuovo: false, ucciso: 0, tornato: false, vita: 5 };
  let stanza = null, percorso = null, livello = 0, inCasa = false, uscitaIt = null, uscitaB = null, colliderCasa = [], passaggio = false, ordine = [], precedente, invulne = 0, trema = 0, aperta = false, tana = null, scatole = [], frammenti = 0, pronta = null, tempoG = 0;
  const spinta = { x: 0, z: 0 }, camL = V3();

  /* ---------- l'acqua (spinge, bagna) e l'ago (taglia) ---------- */
  let ultimoX = 0, ultimoZ = 0, faseMani = 0, moto = 0;
  const mano = new THREE.Group(); mano.visible = false; ctx.camera.add(mano);
  const PIS = pistolaAcqua(); PIS.g.position.set(0.19, -0.2, -0.42); PIS.g.rotation.set(0.05, 0.1, 0); mano.add(PIS.g);
  const spadaBase = new THREE.Group(); spadaBase.position.set(-0.24, -0.3, -0.44); spadaBase.scale.setScalar(0.70); mano.add(spadaBase);
  const SPA = ago(); spadaBase.add(SPA); SPA.rotation.set(-0.95, 0, -0.32);
  const NG = hi ? 300 : 170, gPos = new Float32Array(NG * 3).fill(-999), gVel = new Float32Array(NG * 3), gVita = new Float32Array(NG);
  const gGeo = new THREE.BufferGeometry(); gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  const goccia = document.createElement('canvas'); goccia.width = goccia.height = 32; { const f = goccia.getContext('2d'), gr = f.createRadialGradient(13, 12, 1, 16, 16, 15); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(170,220,255,.9)'); gr.addColorStop(1, 'rgba(120,190,255,0)'); f.fillStyle = gr; f.beginPath(); f.arc(16, 16, 15, 0, 7); f.fill(); }
  const gocce = new THREE.Points(gGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(goccia), color: 0xb8dcf0, size: 0.05, transparent: true, opacity: 0.8, depthWrite: false })); gocce.frustumCulled = false; gocce.visible = false; gocce.raycast = () => { }; g.add(gocce);
  let gNext = 0, gAcc = 0;
  const telaT = new THREE.CanvasTexture(telaCanvas(1670, 256, true)); telaT.colorSpace = THREE.SRGBColorSpace;
  const telaM = new THREE.MeshBasicMaterial({ map: telaT, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const tele = [], arm = { getto: 0, acqua: 1, vuota: false, spruzzo: false, spadaT: 9, spadaCd: 0, trap: null, sSpr: 0 };
  const anello = document.createElement('div'); anello.style.cssText = 'position:fixed;left:50%;top:50%;width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;border:2px solid rgba(239,232,214,.7);z-index:13;pointer-events:none;display:none;box-shadow:0 0 10px rgba(0,0,0,.6)'; document.body.append(anello);
  const addosso = document.createElement('canvas'); addosso.width = 512; addosso.height = 512; addosso.style.cssText = 'position:fixed;left:-10vmax;top:-10vmax;width:calc(100vw + 20vmax);height:calc(100vh + 20vmax);z-index:26;pointer-events:none;display:none;opacity:.92'; addosso.getContext('2d').drawImage(telaCanvas(1671, 512, true), 0, 0); document.body.appendChild(addosso);
  const attivo = () => inCasa && g.visible, armato = () => !!(ctx.ovunque && ctx.ovunque.armato);   // con un'arma in mano acqua e ago aspettano (ovunque.js)
  if (ctx.comandi) {   // sul telefono: il tasto grande spruzza (tenuto, e trascinandolo si mira), quello accanto taglia
    ctx.comandi.metti('acqua', { zona: 'gioco1', nome: 'acqua', posto: 'grande', guarda: true, classe: 'azzurro', su: () => { arm.spruzzo = true; }, giu: () => { arm.spruzzo = false; }, mostra: () => attivo() && !armato(), carica: () => arm.vuota ? 1 - arm.acqua : 0 });
    ctx.comandi.metti('spada', { zona: 'gioco1', nome: 'ago', icona: 'lama', posto: 'accanto', su: () => fendente(), mostra: () => attivo() && !armato() });
  }
  addEventListener('mousedown', e => { if (!attivo() || !document.pointerLockElement || armato()) return; if (e.button === 0) arm.spruzzo = true; if (e.button === 2) fendente(); });
  addEventListener('mouseup', e => { if (e.button === 0) arm.spruzzo = false; });
  addEventListener('contextmenu', e => { if (attivo()) e.preventDefault(); });
  addEventListener('keydown', e => { if (!attivo()) return; if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); fendente(); } });

  /* ---------- i suoni: rumore filtrato e fischi, dal volume del sito ---------- */
  const RUM = {   // durata, filtro, frequenza (da → a), volume
    spruzzo: [.12, 'bandpass', 2600, 2600, .10], taglio: [.22, 'bandpass', 1500, 5000, .45], colpo: [.5, 'lowpass', 300, 120, .8], tela: [.3, 'bandpass', 900, 600, .25], schiocco: [.07, 'bandpass', 1900, 700, .5], schiaccia: [.26, 'lowpass', 1500, 260, .8], soffio: [.42, 'highpass', 2600, 4200, .30], soffia: [.95, 'highpass', 2200, 5200, .50], tonfo: [.42, 'lowpass', 190, 60, 1.1], crepa: [.10, 'highpass', 3000, 1900, .45], rompe: [.6, 'highpass', 1700, 4200, .7], rotola: [.8, 'lowpass', 420, 160, .5], brucia: [1.1, 'bandpass', 700, 2600, .35], bottone: [.05, 'highpass', 3200, 3200, .3]
  }, TONI = { miao: [[520, 760, .16], [760, 330, .62]], lagna: [[210, 160, .12]], squit: [[2300, 3100, .07], [2900, 2100, .10]], ronza: [[190, 330, .5]], prendi: [[660, 660, .07], [990, 990, .16]], ferito: [[190, 90, .22]] };
  function suono(tipo, vol = 1) {
    try {
      const AC = ctx.listener.context; if (AC.state !== 'running') return; const out = ctx.listener.getInput(), t0 = AC.currentTime;
      if (TONI[tipo]) { let t = t0; const saw = /miao|ronza|lagna|ferito/.test(tipo); for (const [a, b, d] of TONI[tipo]) { const o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter(); o.type = saw ? 'sawtooth' : 'triangle'; f.type = 'lowpass'; f.frequency.value = tipo === 'miao' ? 1700 : 3600; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); if (tipo === 'miao') { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 7; lg.gain.value = 16; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); } gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.16 * vol, t + .02); gn.gain.linearRampToValueAtTime(0, t + d); o.connect(f); f.connect(gn); gn.connect(out); o.start(t); o.stop(t + d + .02); t += d * .92; } return; }
      const [len, ft, f0, f1, v] = RUM[tipo] || RUM.schiocco, buf = AC.createBuffer(1, Math.floor(AC.sampleRate * len), AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * (tipo === 'taglio' || tipo === 'soffia' ? Math.sin(k * Math.PI) : (1 - k) ** 1.6); }
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(); s.buffer = buf; f.type = ft; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + len); gn.gain.value = v * vol; s.connect(f); f.connect(gn); gn.connect(out); s.start();
    } catch (e) { }
  }
  /* il ronzio delle mosche: una voce sola che si alza quando sono vicine */
  let ron = null; function ronzio(k, t) { try { const AC = ctx.listener.context; if (!ron) { if (k < .03 || AC.state !== 'running') return; const o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1.4; gn.gain.value = 0; o.connect(f); f.connect(gn); gn.connect(ctx.listener.getInput()); o.start(); ron = { o, gn }; } ron.o.frequency.value = 165 + 60 * k + 14 * Math.sin(t * 9) + 9 * Math.sin(t * 23); ron.gn.gain.value += (k * k * .16 - ron.gn.gain.value) * .2; } catch (e) { } }

  /* il vento che passa sotto l'uscita: piu' forte da vicino, dalla parte giusta */
  let ariaV = 0, filo = 0, ariaA = 0, ven = null; function vento(k, lato) { try { const AC = ctx.listener.context; if (!ven) { if (k < .02 || AC.state !== 'running') return; const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0, a = 0; i < d.length; i++) { a = a * .97 + (Math.random() * 2 - 1) * .03; d[i] = a * 5 * Math.min(1, i / 4000, (d.length - i) / 4000); } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(), p = AC.createStereoPanner(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.2; gn.gain.value = 0; s.connect(f); f.connect(gn); gn.connect(p); p.connect(ctx.listener.getInput()); s.start(); ven = { f, gn, p }; } ven.f.frequency.value = 340 + 420 * k + 90 * Math.sin(tempoG * 1.3) + 50 * Math.sin(tempoG * 3.1); ven.gn.gain.value += (k * .55 - ven.gn.gain.value) * .1; ven.p.pan.value = Math.max(-.85, Math.min(.85, lato)); } catch (e) { } }

  function fendente() {
    if (armato() || !attivo() || arm.trap || arm.spadaCd > 0) return; arm.spadaT = 0; arm.spadaCd = 0.42; suono('taglio');
    tele.forEach(w => { if (w.morta) return; const d = w.m.position.distanceTo(camL); if (d > 0.2 && d < 2.7) { w.morta = true; w.k = 0; } });
    const v = ctx.camera.getWorldDirection(V3()); const l = Math.hypot(v.x, v.z) || 1; O.lama(camL.x - CX, camL.y, camL.z, v.x / l, v.z / l, 2.6);
  }
  function intrappola() {
    if (invulne > 0) return; if (arm.trap) { arm.trap.t = 2.2; return; } arm.trap = { t: 2.2, x: ctx.camera.position.x, z: ctx.camera.position.z }; arm.spruzzo = false; suono('colpo'); try { navigator.vibrate && navigator.vibrate([200, 80, 200]); } catch (e) { } addosso.style.display = 'block';
  }
  function libera() { if (!arm.trap) return; arm.trap = null; addosso.style.display = 'none'; }
  function pulisciTele() { tele.forEach(w => { g.remove(w.m); w.m.material.dispose(); w.m.geometry.dispose(); }); tele.length = 0; }
  function armi(si) {
    mano.visible = si; gocce.visible = si; if (!si) { arm.spruzzo = false; libera(); pulisciTele(); anello.style.display = 'none'; gPos.fill(-999); gGeo.attributes.position.needsUpdate = true; ondaF.classList.remove('si'); if (ron) ron.gn.gain.value = 0; if (ven) ven.gn.gain.value = 0; } arm.acqua = 1; arm.vuota = false; arm.getto = 0;
  }
  function sputa(p) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), telaM.clone()); m.position.set(p.x + CX, p.y, p.z); m.scale.setScalar(0.25); m.raycast = () => { }; g.add(m); tele.push({ m, v: Math.min(10.5, 6.5 + livello * 0.3), fatto: 0, morta: false, k: 0, giro: (Math.random() - 0.5) * 6 }); suono('tela'); }

  /* ---------- quello che succede quando le bestie ti arrivano ---------- */
  const O = creaAbitanti({ casa, hi, C: C3, E: EF, ev: {
    suono, annuncia, tela: p => tele.filter(w => !w.morta).length < 3 && sputa(p), chiazza: (x, z, s) => EF.chiazza(x, z, s), trema: k => { trema = Math.max(trema, k); },
    spingi: (x, z) => { spinta.x += x; spinta.z += z; },
    morso(n, x, z, sx, sz) {
      if (invulne > 0 || !inCasa || passaggio) return false; const capo = O.nem.reduce((a, q) => { const d = Math.hypot(q.p.x - x, q.p.z - z); return !a || d < a.d ? { d, t: q.tipo } : a; }, null); G1.chi = capo ? capo.t : '';
      invulne = 1.25; spinta.x += sx; spinta.z += sz; trema = Math.max(trema, .7); suono('colpo'); suono('ferito'); try { navigator.vibrate && navigator.vibrate([70, 40, 90]); } catch (e) { }
      const a = Math.atan2(-(x + CX - camL.x), -(z - camL.z)) - ctx.viaggio.st.yaw; morsoF.firstElementChild.style.transform = `rotate(${-a}rad)`; morsoF.style.transition = 'none'; morsoF.style.opacity = G1.scudo ? '.4' : '1'; requestAnimationFrame(() => requestAnimationFrame(() => { morsoF.style.transition = 'opacity .7s'; morsoF.style.opacity = '0'; }));
      if (G1.scudo) { G1.scudo = false; say('il ditale si è ammaccato'); segnaVita(); return true; } G1.vita -= n; segnaVita(); if (G1.vita <= 0) preso(); return true;
    },
    uccisa(t) { G1.uccisi++; },
    prendi(che) {
      if (arm.trap) return false; if (che === 'bottone') { if (G1.vita >= G1.max) return false; G1.vita++; suono('prendi'); segnaVita(); return true; }
      arm.acqua = 1; arm.vuota = false; arm.getto = 4; frammenti++; suono('prendi'); if (frammenti === 3 && !G1.scudo) { G1.scudo = true; segnaVita(); say('un ditale in testa: ti para un colpo'); } else say('acqua piena, e per un po\' spinge più forte'); return true;
    },
    presenta(t) { annuncia(...{ gatto: ['il gatto', 'ti ha sentito. odia l\'acqua'], madre: ['la madre', 'dormiva davanti all\'uscita'], centopiedi: ['il centopiedi', 'non si ferma'], criceto: ['il criceto', 'la palla si rompe'] }[t], '', 1900); if (t === 'gatto') suono('miao'); }
  } });
  function segnaVita() { const f = G1.vita + '/' + G1.max + G1.scudo; if (f === botti) return; botti = f; boF.innerHTML = Array.from({ length: G1.max }, (_, i) => BOT.replace('<svg', `<svg class="${i < G1.vita ? '' : 'no'}"`)).join('') + (G1.scudo ? BOT.replace('<svg', '<svg class="di"') : ''); }

  /* ---------- la tana in fondo: chiusa da una tela che brucia ---------- */
  const tanaSh = new THREE.Shape(); { const r = rng(77), P = []; for (let i = 0; i <= 26; i++) { const a = Math.PI * (1 - i / 26), y = Math.sin(a) * 1.02; P.push([Math.cos(a) * 1.04 * (1 + (r() - .5) * .09), .62 + y * (1 + (r() - .5) * .10)]); } tanaSh.moveTo(-1.0, 0); P.forEach(p => tanaSh.lineTo(...p)); tanaSh.lineTo(1.0, 0); tanaSh.lineTo(-1.0, 0); }
  const nero0 = new THREE.MeshBasicMaterial({ color: 0x000000 }), orloM = materia('legno', 0x8a6440), telaP = new THREE.MeshBasicMaterial({ map: telaT, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xb8b4a8 }), fondoM = new THREE.MeshBasicMaterial({ color: 0xffa860, transparent: true, opacity: 0, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), g2 = f.createRadialGradient(32, 46, 2, 32, 46, 40); g2.addColorStop(0, '#fff'); g2.addColorStop(.5, '#fff6'); g2.addColorStop(1, '#fff0'); f.fillStyle = g2; f.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
  function faiTana(gr, x, z, ry) {   // un buco rosicchiato nel battiscopa, coi bordi di legno vivo
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; gr.add(t); const bu = new THREE.Mesh(new THREE.ShapeGeometry(tanaSh, 4), nero0); bu.position.set(0, .004, .30); t.add(bu);
    const sch = [], P = tanaSh.getPoints(4), r = rng(31); for (let i = 1; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], l = p.distanceTo(q); if (l > .5 || p.y < .02) continue; const n = V3(p.x, p.y - .55, 0).normalize(), k = new THREE.ConeGeometry(.07 + r() * .05, .16 + r() * .22, 4).rotateX(Math.PI / 2 + .4 + r() * .7); k.lookAt(n.multiplyScalar(-1).setZ(.9)); sch.push(k.translate(p.x * 1.03, p.y * 1.02, .30)); }
    const o = new THREE.Mesh(mergeGeometries(sch), orloM); o.castShadow = true; t.add(o); return { t, bu };
  }
  /* arrivi all'uscita col cerino: la tela brucia e si passa. Se il buco e' finto, dietro c'e' il muro, e qualcuno */
  function apri() { if (!stanza || aperta) return; aperta = true; suono('brucia'); stanza.C.apri(true); annuncia('l\'uscita', 'passaci dentro', '', 1700); }
  function finto(b) { b.visto = 0.001; suono('brucia', .6); say(['dietro c\'è solo il muro. e qualcuno', 'non era questa', 'l\'aria non passa di qui'][Math.random() * 3 | 0]); setTimeout(() => { if (inCasa && !passaggio && stanza && stanza.finti.includes(b)) { O.imboscata(b.u.ax, b.u.az); trema = Math.max(trema, .4); } }, 650); }
  /* ---------- le due scatole di fiammiferi: un'arma o un aiuto ---------- */
  const AIUTI = { bottoni: ['ago e filo', 'ricuce tutti i bottoni', () => { G1.vita = G1.max; }], rocchetto: ['un bottone in più', 'la vita si allunga', () => { G1.max = Math.min(8, G1.max + 1); G1.vita = Math.min(G1.max, G1.vita + 2); }], peperoncino: ['peperoncino', 'i colpi fanno più male', () => { G1.forza += .28; O.forza = G1.forza; }], ghiaccio: ['ghiaccio', 'l\'acqua congela le zampe', () => { G1.gelo = 1; O.gelo = 1.7; acF.classList.add('gelo'); }], ditale: ['ditale', 'para un colpo', () => { G1.scudo = true; }], zucchero: ['zolletta', 'corri di più', () => { G1.passo = Math.min(1.5, G1.passo + .16); }] };
  const DICE = { fucile: 'due colpi larghi, da vicino', mitra: 'trenta punti a raffica', revolver: 'sei colpi pesanti', balestra: 'trapassa tutti in fila', carabina: 'lontano, uno solo, preciso', lanciafiamme: 'tienili lontani col fuoco', lanciagranate: 'non tirarlo ai piedi', katana: 'taglia da vicino', mazza: 'lenta, schiaccia', piccone: 'svelta, infilza' };
  function scatola(nome, sotto, icona, colore) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 356; const f = c.getContext('2d'), r = rng(nome.length * 97 + 5); f.fillStyle = colore; f.fillRect(0, 0, 512, 356); f.strokeStyle = '#ecdcae'; f.lineWidth = 9; f.strokeRect(17, 17, 478, 322); f.lineWidth = 3; f.strokeRect(29, 29, 454, 298); f.fillStyle = '#ecdcae'; f.textAlign = 'center';
    f.font = '24px Georgia,serif'; f.fillText('· fiammiferi di casa ·', 256, 66); let s = 76; do { f.font = `bold ${s -= 4}px Georgia,serif`; } while (f.measureText(nome).width > 420); f.fillText(nome, 256, 262); f.font = '26px Georgia,serif'; f.fillText(sotto, 256, 306);
    f.save(); f.translate(256, 138); f.fillStyle = f.strokeStyle = '#17100c'; f.beginPath(); f.arc(0, 0, 58, 0, 7); f.fillStyle = '#ecdcae'; f.fill(); f.fillStyle = f.strokeStyle = '#1a0f0a'; f.lineWidth = 9; f.lineCap = 'round'; f.lineJoin = 'round'; icona(f); f.restore();
    for (let i = 0; i < 900; i++) { f.fillStyle = r() < .5 ? 'rgba(20,10,4,.16)' : 'rgba(255,240,210,.10)'; f.fillRect(r() * 512, r() * 356, 1 + r() * 9, 1 + r() * 2); } for (let i = 0; i < 12; i++) { f.fillStyle = `rgba(214,196,160,${.25 + r() * .4})`; torn(f, r, r() < .5 ? r() * 40 : 512 - r() * 40, r() * 356, 5 + r() * 20, 4 + r() * 18, .7, 14); f.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const fr = new THREE.MeshStandardMaterial({ map: t, roughness: .75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .34 }), la = new THREE.MeshStandardMaterial({ color: 0x3a1c14, roughness: .95 }), ca = new THREE.MeshStandardMaterial({ color: 0xa8926a, roughness: .95 }), m = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.42, .52), [la, la, ca, ca, fr, fr]); m.castShadow = true; m.raycast = () => { }; return m;
  }
  const ARMA = f => { f.beginPath(); f.moveTo(-36, -10); f.lineTo(34, -10); f.lineTo(34, 2); f.lineTo(-10, 2); f.lineTo(-18, 28); f.lineTo(-34, 28); f.lineTo(-28, 2); f.lineTo(-36, 2); f.closePath(); f.fill(); }, MISC = f => { f.beginPath(); f.moveTo(-30, 32); f.lineTo(24, -30); f.stroke(); f.beginPath(); f.arc(28, -34, 8, 0, 7); f.fill(); }, BOTT = f => { f.beginPath(); f.arc(0, 0, 32, 0, 7); f.stroke(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { f.beginPath(); f.arc(a * 10, b * 10, 4, 0, 7); f.fill(); } }, GOC = f => { f.beginPath(); f.moveTo(0, -38); f.bezierCurveTo(10, -14, 28, 0, 26, 16); f.arc(0, 14, 26, 0, Math.PI); f.bezierCurveTo(-28, 0, -10, -14, 0, -38); f.fill(); };
  function premi() {
    togliScatole(); const manca = ['fucile', 'mitra', 'revolver', 'balestra', 'katana', 'carabina', 'lanciafiamme', 'lanciagranate', 'mazza', 'piccone'].filter(n => !G1.armi.has(n)), scelte = []; if (manca.length) scelte.push(manca[Math.random() * Math.min(3, manca.length) | 0]);
    let aiuti = Object.keys(AIUTI).filter(k => !(k === 'ghiaccio' && G1.gelo) && !(k === 'ditale' && G1.scudo) && !(k === 'bottoni' && G1.vita >= G1.max) && !(k === 'rocchetto' && G1.max >= 8)); if (G1.vita <= 2) aiuti = ['bottoni', 'rocchetto'].filter(k => aiuti.includes(k)); while (scelte.length < 2 && aiuti.length) scelte.push(aiuti.splice(Math.random() * aiuti.length | 0, 1)[0]);
    scelte.forEach((k, i) => { const a = AIUTI[k], m = a ? scatola(a[0], a[1], k === 'ghiaccio' ? GOC : BOTT, '#27474a') : scatola(NOMI_CASA[k].replace(/^(la|il|l'|lo) ?/, ''), DICE[k], /katana|mazza|piccone/.test(k) ? MISC : ARMA, '#8c2016'); let x = 0, z = hd - 7; for (const [dx, dz] of [[1.7, 7], [1.7, 6.2], [2.3, 6.6], [2.6, 5.4], [3, 4.4], [1.6, 8.4], [3.4, 3.2]]) { x = dx * (i ? 1 : -1); z = hd - dz; if (percorso.libero(x, z, .8)) break; } m.position.set(x, 9, z); m.rotation.y = Math.atan2(camL.x - CX - x, camL.z - z) * .55 + (i ? -.12 : .12); stanza.C.g.add(m); scatole.push({ k, m, v: 0, x, z, t: -.9 - .35 * i }); });
  }
  function togliScatole() { for (const s of scatole) { s.m.parent && s.m.parent.remove(s.m); s.m.geometry.dispose(); s.m.material[4].map.dispose(); s.m.material.forEach(q => q.dispose()); } scatole = []; }
  function vinci(s) {
    const a = AIUTI[s.k]; suono('prendi'); EF.emetti(s.m.position, V3(0, .6, 0), 40, 3, [[.9, .8, .6], [.6, .15, .1], [1, .7, .3]], 1.6); togliScatole(); if (a) { a[2](); segnaVita(); annuncia(a[0], a[1], '', 1900); }
    else { G1.armi.add(s.k); sblocca(s.k); annuncia(NOMI_CASA[s.k], DICE[s.k], '', 1900); ctx.ovunque && ctx.ovunque.rivedi(s.k); }
  }

  /* ---------- una stanza nuova ---------- */
  function prossima() { if (!ordine.length) { ordine = TIPI.slice(); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[ordine[i], ordine[j]] = [ordine[j], ordine[i]]; } let j = livello === 1 ? ordine.indexOf('camera') : ordine.findIndex(t => t !== precedente);[ordine[0], ordine[j]] = [ordine[j], ordine[0]]; } return precedente = ordine.shift(); }
  /* quanto e' difficile la stanza numero n: muri di cose, strada, buchi finti, briciole, aria, luce sotto la tela, buio */
  const difficile = n => ({ muri: Math.min(11, 2 + n), quanto: Math.min(.86, .52 + n * .07), finte: Math.min(5, n - 1), briciole: [1, 1, .6, .35, .2][n] || 0, portata: [99, 99, 30, 22, 17, 14, 12][n] || Math.max(7, 16 - n), svela: Math.max(0, 1.5 - n * .4), chiaro: Math.max(.42, 1.06 - n * .08) });
  /* i muri di cose: si aggiungono solo se nessun angolo della stanza resta chiuso fuori */
  function labirinto(S, n, largo, r) {
    const tutta = visita(liberoIn(S.col), partenza).coda.length; let messi = 0, area = tutta;
    for (let k = 0; k < 160 && messi < n; k++) {
      const giu = r() < .5, L = 4.5 + r() * (largo ? 3 : 6), x = Math.round((r() - .5) * 26), z = Math.round((r() - .5) * 28 - 1.5), T1 = 2, a = giu ? T1 / 2 : L / 2, b = giu ? L / 2 : T1 / 2, m = .15;
      if (Math.abs(x) + a > 15.2 || Math.abs(z) + b > 17.2 || (Math.abs(x) - a < 3.2 && z + b > 8.6)) continue;
      if (S.col.some(c => Math.abs(x - c.x) < a + c.w / 2 + m && Math.abs(z - c.z) < b + c.d / 2 + m)) continue;
      const qui = { x, z, w: a * 2, d: b * 2 }, dopo = visita(liberoIn([...S.col, qui]), partenza).coda.length, perso = area - dopo; if (perso > (L + 1.4) * (T1 + 1.4) * 4 + 14 || dopo < tutta * .5) continue;
      S.muretto(x, z, L, giu); area = dopo; messi++;
    }
    return messi;
  }
  function costruisci(tipo, n) {
    const D1 = difficile(n), aperto = n % 5 === 0 || (n % 5 === 3 && n > 2);   // il gatto e la palla del criceto hanno bisogno di spazio
    for (let giro = 0; ; giro++) try {
      const r = rng(1800 + Math.floor(Math.random() * 1e6)), S = FAB.stanza(tipo, r); labirinto(S, aperto ? Math.min(4, D1.muri) : D1.muri, aperto, r);
      const P = pianta(S.collisioni, { quanto: D1.quanto, finte: D1.finte, r, vieta: (x, z) => x < -14 && S.tende != null && Math.abs(z - S.tende) < 7.4 }), u = P.uscita; if (giro < 5 && P.finte.length < D1.finte) throw Error('pochi buchi');
      S.semina(P.libero, P.strada, D1.briciole); S.porta(u, D1.svela); S.buio(D1.chiaro);
      const buco = b => { const t = faiTana(S.g, b.x, b.z, b.ry), te = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), telaP.clone()); te.position.set(0, .95, .36); t.t.add(te); const te2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), telaP.clone()); te2.position.set(.35, .7, .52); te2.rotation.set(.1, .15, 1.1); t.t.add(te2); te.raycast = te2.raycast = () => { }; return { ...t, u: b, tele: [te, te2], k: 0 }; };
      const t = buco(u), ind = faiTana(S.g, 0, hd, Math.PI), fo = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.7), fondoM.clone()); fo.position.set(0, .8, .305); fo.raycast = () => { }; t.t.add(fo); fo.material.opacity = D1.svela * .5;
      const finti = P.finte.map(b => { const f = buco(b), oc = [-1, 1].map(k => { const o = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2410, toneMapped: false })); o.position.set(k * .2, .62, .34); o.visible = false; o.raycast = () => { }; f.t.add(o); return o; }); return { ...f, occhi: oc, visto: 0 }; });
      return { C: S, tipo, n, D1, percorso: P, tana: t, indietro: ind, tele: t.tele, fondo: fo, finti, k: 0 };
    } catch (e) { if (giro > 12) throw e; }
  }
  const butta = S => { if (!S) return; casa.remove(S.C.g); S.C.g.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); }); };
  /* mentre il fanciullo parla: la prima stanza si costruisce e i materiali si preparano, cosi' si entra senza scatti */
  function prepara() {
    if (pronta || inCasa) return; pronta = costruisci('camera', 1); const s0 = [casa.visible, landa.visible, stanza && stanza.C.g.visible]; casa.add(pronta.C.g); casa.visible = true; landa.visible = false; pronta.C.anima(0, .016, { x: 0, y: 1.6, z: 14 }); if (stanza) stanza.C.g.visible = false;
    for (const p of C3.tutti) p.m.visible = true; try { ctx.renderer && ctx.renderer.compileAsync && ctx.renderer.compileAsync(scene, ctx.camera).catch(() => { }); } catch (e) { } for (const p of C3.tutti) p.m.visible = p.m.count > 0; casa.visible = s0[0]; landa.visible = s0[1];
  }
  const allUscita = () => Math.hypot(camL.x - CX - percorso.uscita.x, camL.z - percorso.uscita.z);
  function togliUscite() { [uscitaIt, uscitaB].forEach(it => { const i = ctx.interact.indexOf(it); if (i >= 0) ctx.interact.splice(i, 1); }); uscitaIt = uscitaB = null; }
  function nuovaStanza() {
    togliScatole(); togliUscite(); pulisciTele(); libera(); EF.pulisci(); livello++; const tipo = prossima(); if (stanza && stanza !== pronta) butta(stanza);
    if (pronta && pronta.tipo === tipo && pronta.n === livello) stanza = pronta; else { butta(pronta); stanza = costruisci(tipo, livello); casa.add(stanza.C.g); } pronta = null; stanza.C.g.visible = true; percorso = stanza.percorso; aperta = false; frammenti = 0; invulne = 1.5; spinta.x = spinta.z = 0;
    colliderCasa = stanza.C.collisioni.map(c => ({ x: c.x + CX, z: c.z, w: c.w, d: c.d })); casa.updateMatrixWorld(true); O.comincia(livello, percorso, stanza.C.g, [...stanza.C.tane, ...percorso.finte.map(b => [b.ax, b.az])], 0, hd - 2.5); nebbiaCasa(true);
    // nei vicoli ciechi c'e' sempre qualcosa: cercare serve
    { const V = percorso.vicoli(), messi = []; for (let k = 0; k < 60 && messi.length < 4 && V.length; k++) { const [x, z] = V[Math.random() * V.length | 0]; if (z > hd - 6 || messi.some(q => Math.hypot(q[0] - x, q[1] - z) < 6)) continue; O.lascia(messi.length === 1 ? 'bottone' : 'goccia', x, z, true); messi.push([x, z]); } } if (livello > 1) premi();
    uscitaIt = { mesh: stanza.tana.bu, label: 'un buco nel muro', view: null, action: () => { if (allUscita() < 3.4) { if (!aperta) apri(); else avanti(); } else say('avvicinati col cerino: se è l\'uscita, la tela brucia'); } };
    uscitaB = { mesh: stanza.indietro.bu, label: 'la tana · torna dal fanciullo', view: null, action: () => { if (camL.z < hd - 3.2) return; if (armato()) say('prima riponi l\'arma'); else ritorno(); } }; ctx.interact.push(uscitaIt, uscitaB); segnaVita(); return stanza;
  }
  const velo = document.getElementById('velo'); let transizione;
  function battito(fn) { clearTimeout(transizione); if (velo) { velo.style.transition = 'opacity .35s'; velo.style.opacity = '1'; } transizione = setTimeout(() => { fn(); if (velo) velo.style.opacity = '0'; setTimeout(() => { if (velo) velo.style.transition = ''; }, 400); }, 380); }
  const piazza = () => ctx.viaggio.place([CX, Y + 1.6, hd - 2.5], 0, -0.02), nebbiaCasa = si => { if (scene.fog) { scene.fog.color.set(si ? 0x0a0e12 : 0x000000); scene.fog.density = si ? .021 + Math.min(.024, livello * .0028) : .0016; } };
  const arrivo0 = () => { const rec = +(localStorage.getItem(RECORD) || 0); return rec; };
  function inizia() {
    if (inCasa || passaggio) return; passaggio = true; battito(() => { passaggio = false; livello = 0; ordine = []; G1 = nuovaPartita(); O.forza = 1; O.gelo = 1; acF.classList.remove('gelo'); partite++; inCasa = true; casa.visible = true; landa.visible = false; nebbiaCasa(true); nuovaStanza(); piazza(); hud.style.display = 'block'; armi(true); ctx.ovunque && ctx.ovunque.rivedi('pistola'); annuncia(NOMI[stanza.tipo], 'trova l\'uscita', 'sei alto un dito', 2900); });
  }
  function avanti() {
    if (!inCasa || passaggio || arm.trap || !aperta) return; passaggio = true; suono('tonfo', .4);
    battito(() => { const s = nuovaStanza(); piazza(); if (livello >= 5) sblocca('occhio'); if (livello === 6) { G1.armi.add('occhio'); ctx.ovunque && ctx.ovunque.rivedi(); } annuncia(NOMI[s.tipo], 'trova l\'uscita', `stanza ${livello}`, 2300); passaggio = false; });
  }
  function chiudi() { inCasa = false; casa.visible = false; landa.visible = true; O.pulisci(); togliScatole(); armi(false); togliUscite(); hud.style.display = 'none'; nebbiaCasa(false); ctx.ovunque && ctx.ovunque.rivedi(); segnaConto(); }
  // tornare indietro: dalla tana alle spalle si torna dal fanciullo (il record resta)
  function ritorno() {
    if (!inCasa || passaggio) return; passaggio = true; const fatte = livello - 1, rec = arrivo0(); if (fatte > rec) try { localStorage.setItem(RECORD, String(fatte)); } catch (e) { }
    esito = { chi: '', arrivo: fatte, nuovo: fatte > rec, ucciso: G1.uccisi, tornato: true, vita: G1.vita }; battito(() => { chiudi(); ctx.viaggio.place(nB.view.pos, 0, -0.1); dopoNo = 4; passaggio = false; });
  }
  // il nero col glitch: quando ti prendono non c'è scritto niente
  const nero = document.createElement('div'); nero.style.cssText = 'position:fixed;inset:0;z-index:40;background:#000;display:none;pointer-events:none;transition:opacity .7s';
  const gc = document.createElement('canvas'); gc.width = 160; gc.height = 90; gc.style.cssText = 'width:100%;height:100%;display:block;image-rendering:pixelated'; nero.appendChild(gc); document.body.appendChild(nero);
  let glitchT = null;
  function glitch(ms, meta, poi) {
    clearInterval(glitchT); nero.style.transition = 'none'; nero.style.opacity = '1'; nero.style.display = 'block';
    const f = gc.getContext('2d'), t0 = performance.now(); let fatto = false;
    glitchT = setInterval(() => {
      const k = (performance.now() - t0) / ms;
      f.fillStyle = '#000'; f.fillRect(0, 0, 160, 90);
      // a scatti: bande che strappano lo schermo, sempre meno
      const n = k < 0.25 ? 11 : k < 0.6 ? 5 : 2;
      for (let i = 0; i < n; i++) { const y = Math.random() * 90 | 0, h = 1 + (Math.random() * (k < 0.25 ? 9 : 3) | 0), c = Math.random(); f.fillStyle = c < 0.06 ? 'rgba(200,0,30,.55)' : c < 0.1 ? 'rgba(0,200,190,.35)' : `rgba(255,255,255,${0.04 + Math.random() * (k < 0.25 ? 0.32 : 0.14)})`; f.fillRect(Math.random() * 60 - 30, y, 40 + Math.random() * 150, h); }
      if (k < 0.3 && Math.random() < 0.5) { const img = f.getImageData(0, 0, 160, 90), d = img.data; for (let j = 0; j < d.length; j += 4 * (2 + (Math.random() * 6 | 0))) { const v = Math.random() * 90; d[j] += v * 0.6; d[j + 1] += v * 0.6; d[j + 2] += v * 0.6; } f.putImageData(img, 0, 0); }
      if (!fatto && k >= 0.5) { fatto = true; meta && meta(); }
      if (k >= 1) { clearInterval(glitchT); f.fillStyle = '#000'; f.fillRect(0, 0, 160, 90); nero.style.transition = 'opacity .7s'; nero.style.opacity = '0'; setTimeout(() => { nero.style.display = 'none'; }, 750); poi && poi(); }
    }, 45);
  }
  function preso() {
    if (!inCasa || passaggio) return; passaggio = true; const fatte = livello, rec = arrivo0(); if (fatte > rec) try { localStorage.setItem(RECORD, String(fatte)); } catch (e) { }
    esito = { chi: G1.chi, arrivo: fatte, nuovo: fatte > rec, ucciso: G1.uccisi, tornato: false, vita: 0 }; try { navigator.vibrate && navigator.vibrate([60, 40, 60, 40, 220]); } catch (e) { } hud.style.display = 'none'; arm.spruzzo = false;
    glitch(1700, () => { chiudi(); passaggio = false; dopoNo = 5; ctx.viaggio.place(nB.view.pos, 0, -0.1); }, () => setTimeout(() => parla(true), 500));
  }

  const entry = view(at(0, 1.6, 2.25), at(BX, 1.04, BZ));   // esci dall'ascensore: lui è lì in mezzo
  const boundsLanda = { x0: -RX + 0.4, x1: RX - 0.4, z0: -RZ + 0.45, z1: RZ - 0.45 }, boundsCasa = { x0: CX - hw + 0.5, x1: CX + hw - 0.5, z0: -hd + 0.5, z1: hd - 0.5 };
  const collLanda = [{ x: BX, z: BZ, w: 0.8, d: 0.8 }, { x: BAM.position.x, z: BAM.position.z, w: 1.2, d: 1.1 }];
  let aperturaT = 0, nebbia = null, lista = [];
  window.__stanze = { O, get G() { return G1; }, get stanza() { return stanza; }, get percorso() { return percorso?.strada; }, get camera() { return precedente; }, get livello() { return livello; }, get inCasa() { return inCasa; }, get aperta() { return aperta; }, get arm() { return arm; }, get tele() { return tele.length; }, get scatole() { return scatole; }, frasi: FR, parla: m => { chiudiDialogo(); parla(m); }, esito: e => { Object.assign(esito, e); }, muori: () => preso(), fendente, avanza(sec) { for (let i = 0; i < sec * 25; i++) obj.update(tempoG + .04, .04, ctx.camera); }, inizia, apri, difficile, get pianta() { return percorso; }, get finti() { return stanza ? stanza.finti : []; }, vento: () => ariaV, avanti, salta: () => { aperta = true; avanti(); }, camL };
  /* per le armi (ovunque.js): chi si puo' colpire. Al fanciullo si puo' sparare, e non si fa niente */
  const ombraB = [[1.05, .30], [.48, .46]].map(([y, r]) => ({ r, dove: p => { if (inCasa) return false; g.localToWorld(p.set(BX, y, BZ)); return true; }, colpito(p, d) { sfuma(p, d); risposta(); } }));
  let fumoT = 0; function sfuma(p, d) { B.colpo = 1; if (tempoG - fumoT < .05) return; fumoT = tempoG; EF2.emetti(p, V3(d.x * .4, .8, d.z * .4), 14, 1.3, [[.02, .01, .02], [.06, .04, .06], [.10, .02, .02]], 1.4); }
  let rispT = -9; function risposta() { if (tempoG - rispT < 1.1 || dlg._scelte) return; rispT = tempoG; const A = ctx.__armeria; dialogo = true; const id = scrivi(FR.sparo(A && A.arma), []); setTimeout(() => { if (id === gen) { chiudiDialogo(); dopoNo = Math.max(dopoNo, 4); } }, 3400); }
  const obj = {
    get giro() { return inCasa ? livello : 0; }, prede: () => [], volanti() { lista.length = 0; if (inCasa) { O.volanti(lista); for (const w of tele) if (!w.morta) lista.push(w.preda ||= { r: .55, dove: p => { g.localToWorld(p.copy(w.m.position)); return !w.morta; }, spezza() { w.morta = true; w.k = 0; suono('taglio'); } }); } else lista.push(...ombraB); return lista; },
    arsenale: k => inCasa ? G1.armi.has(k) : tua(k), pelleArmi: (si, lente, A) => pelle.metti(lente, A, si),
    Y, group: g, interact, nodes, entry, benvenuto: 'il fanciullo',
    spavento() { if (inCasa) O.rumore(); },
    get ambiente() { return inCasa ? 'casa' : 'stanza'; },
    get suono() { if (!inCasa) return { vicino: Math.max(0, 1 - Math.hypot(camL.x - BX, camL.z - BZ) / 7) }; const a = O.ascolta(); if (arm.trap) a.tensione = Math.max(.8, a.tensione); return a; },
    get bounds() { return inCasa ? boundsCasa : boundsLanda; }, get colliders() { return inCasa ? colliderCasa : collLanda; },
    attiva(si) {
      if (si) { if (scene.fog) { nebbia = { c: scene.fog.color.getHex(), d: scene.fog.density }; nebbiaCasa(false); } aperturaT = 0; }
      else { clearTimeout(transizione); passaggio = false; chiudiDialogo(); clearInterval(glitchT); nero.style.display = 'none'; if (inCasa) { inCasa = false; casa.visible = false; landa.visible = true; O.pulisci(); togliScatole(); togliUscite(); } hud.style.display = 'none'; armi(false); if (nebbia && scene.fog) { scene.fog.color.setHex(nebbia.c); scene.fog.density = nebbia.d; } }
    },
    update(t, dt, cam) {
      if (!g.visible) return; dt = Math.min(dt, .05); tempoG = t; if (cam) { camL.copy(cam.position); g.worldToLocal(camL); }
      if (!inCasa) {
        mareT.offset.x = t * .004; stelle.material.opacity = 0.8 + Math.sin(t * 2.3) * 0.1; EF2.update(dt);
        lampadine.forEach(q => { q.scatto -= dt; if (q.scatto <= 0) { q.on = Math.random() < 0.72; q.scatto = q.on ? 0.04 + Math.random() * (Math.random() < 0.25 ? 1.8 : 0.3) : 0.03 + Math.random() * 0.35; } const v = q.on ? 0.85 + Math.random() * 0.15 : 0.03; q.l.intensity = 8 * v; q.mat.emissiveIntensity = 2.2 * v + 0.04; });
        if (aperturaT < 2) { aperturaT += dt; const o = Math.min(1, Math.max(0, aperturaT - 0.3) / 1.3), e = 1 - Math.pow(1 - o, 3); anteA.forEach(q => { q.a.position.x = q.k * (0.34 + 0.7 * e); }); }
        // il fanciullo respira, ti guarda, accarezza il coniglio; se gli spari sfuma e si ricompone
        B.colpo = Math.max(0, (B.colpo || 0) - dt * 2.2); const sf = B.colpo * .05; B.g.position.set(BX + (Math.random() - .5) * sf, 0, BZ + (Math.random() - .5) * sf);
        B.busto.scale.y = 1 + Math.sin(t * 2.2) * 0.012; { const k = 0.85 + Math.sin(t * 1.7) * 0.15 + B.colpo * .8, bat = Math.max(.08, Math.min(1, Math.abs((t % 5.3) - 2.5) * 12)); B.occhi.forEach((o, i) => { if (i % 2) o.scale.setScalar(0.06 * k); else o.scale.y = .7 * bat; }); }
        const want = Math.atan2(camL.x - BX, camL.z - BZ); let d = want - B.g.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; B.testa.rotation.y += (THREE.MathUtils.clamp(d, -0.7, 0.7) - B.testa.rotation.y) * Math.min(1, dt * 1.5); B.testa.rotation.z = Math.sin(t * 0.4) * 0.12; B.braccia[1].go.rotation.y = Math.sin(t * 1.3) * 0.15; animaLanda(t, dt);
        if (dopoNo > 0) dopoNo -= dt; const vicino = Math.hypot(camL.x - BX, camL.z - BZ); if (!dialogo && dopoNo <= 0 && vicino < 3.6) parla(); if (dialogo && vicino > 7) chiudiDialogo(); return;
      }
      if (dialogo || dlg.style.display !== 'none') chiudiDialogo();
      const lx = camL.x - CX, lz = camL.z, S = stanza; invulne = Math.max(0, invulne - dt); S.C.anima(t, dt, { x: lx, y: camL.y, z: lz }); if (!passaggio) O.aggiorna(t, dt, lx, camL.y, lz); else O.aggiorna(t, Math.min(dt, .001), lx, camL.y, lz);
      // l'uscita: arrivi li' davanti, la tela brucia dal centro. I buchi finti: la tela si strappa, due occhi
      const vicinoA = u => Math.hypot(lx - u.ax, lz - u.az) < 1.9; if (!aperta && !passaggio && vicinoA(percorso.uscita)) apri();
      const brucia = (o, k, giu) => o.tele.forEach((m, i) => { const q = Math.min(1, k * 1.3 - i * .2); m.material.color.setRGB(1.2 + q, .8 - q * .5, .5 - q * .45); m.material.opacity = Math.max(0, 1 - q * q); m.scale.setScalar(1 + Math.max(0, q) * .25); m.position.y -= dt * q * giu; });
      if (aperta && S.k < 1) { S.k = Math.min(1, S.k + dt * 1.1); brucia(S, S.k, .4); S.fondo.material.opacity = Math.max(S.fondo.material.opacity, S.k * .85); }
      for (const b of S.finti) { if (!b.visto) { if (!passaggio && vicinoA(b.u)) finto(b); continue; } if (b.visto < 1) { b.visto = Math.min(1, b.visto + dt * .9); brucia(b, b.visto, .9); b.occhi.forEach(o => { o.visible = b.visto > .25 && b.visto < .8; o.scale.y = b.visto < .35 ? .2 : 1; }); } }
      // le scatole cadono e aspettano; se ne prende una sola
      for (const s of scatole) { s.t += dt; if (s.t < 0) continue; const y = s.m.position.y; if (y > .71 || s.v > .4) { s.v -= 16 * dt; s.m.position.y += s.v * dt; if (s.m.position.y < .71) { s.m.position.y = .71; if (s.v < -2) { s.v *= -.3; suono('tonfo', .5); EF.emetti(s.m.position, V3(0, -.2, 0), 14, 2, [[.5, .46, .4]], 1.6); } else s.v = 0; } } s.m.rotation.z = Math.sin(t * 1.6 + s.x) * .02; if (s.t > .8 && Math.hypot(lx - s.x, lz - s.z) < 1.55) { vinci(s); break; } }
      // la tana aperta si attraversa camminandoci dentro (quella alle spalle no: ci si finirebbe spinti)
      if (!passaggio && !arm.trap) { if (aperta && S.k > .55 && allUscita() < 1.5) { avanti(); return; } }
      // chi ti spinge, la terra che trema, lo zucchero
      const px = lx, pz = lz; if (cam) { const zu = G1.passo - 1, vx = ultimoX ? camL.x - ultimoX : 0, vz = ultimoX ? camL.z - ultimoZ : 0, tr = Math.hypot(vx, vz) < .4; const mx = spinta.x * dt + (zu && tr ? vx * zu / (1 + zu) : 0), mz = spinta.z * dt + (zu && tr ? vz * zu / (1 + zu) : 0); if (Math.abs(mx) + Math.abs(mz) > 1e-5) { if (percorso.libero(px + mx, pz, .4)) cam.position.x += mx; if (percorso.libero(px, pz + mz, .4)) cam.position.z += mz; } const k = Math.max(0, 1 - dt * 5); spinta.x *= k; spinta.z *= k; if (trema > .01) { ctx.viaggio.st.pitch += (Math.random() - .5) * trema * .03; ctx.viaggio.st.yaw += (Math.random() - .5) * trema * .024; trema = Math.max(0, trema - dt * 2.6); } }
      const avanti3 = ctx.camera.getWorldDirection(V3());
      if (arm.trap) { arm.trap.t -= dt; cam.position.x = arm.trap.x; cam.position.z = arm.trap.z; addosso.style.transform = `translate(${(Math.random() - 0.5) * 14}px,${(Math.random() - 0.5) * 14}px) rotate(${Math.sin(t * 9) * 2}deg)`; addosso.style.opacity = String(0.4 + 0.45 * Math.min(1, arm.trap.t / 0.6)); if (arm.trap.t <= 0) libera(); }
      // ---- l'acqua ----
      arm.getto = Math.max(0, arm.getto - dt); if (arm.acqua < 0.02) arm.vuota = true; else if (arm.acqua > 0.25) arm.vuota = false;
      const ar = armato(); mano.visible = !ar; if (ar) arm.spruzzo = false; const spruzza = arm.spruzzo && !arm.vuota;
      if (spruzza) {
        arm.acqua = Math.max(0, arm.acqua - dt * (arm.getto > 0 ? 0 : .20)); const u = PIS.ugello.getWorldPosition(V3()); g.worldToLocal(u); const fz = arm.getto > 0 ? 15 : 11; gAcc += dt * 210;
        while (gAcc >= 1) { gAcc--; const i = gNext; gNext = (gNext + 1) % NG; gPos[i * 3] = u.x; gPos[i * 3 + 1] = u.y; gPos[i * 3 + 2] = u.z; gVel[i * 3] = avanti3.x * fz + (Math.random() - 0.5) * 0.8; gVel[i * 3 + 1] = avanti3.y * fz + 0.8 + (Math.random() - 0.5) * 0.8; gVel[i * 3 + 2] = avanti3.z * fz + (Math.random() - 0.5) * 0.8; gVita[i] = 1.1; }
        arm.sSpr -= dt; if (arm.sSpr <= 0) { suono('spruzzo'); arm.sSpr = 0.09; } O.acqua(lx, camL.y, lz, avanti3.x, avanti3.y, avanti3.z, arm.getto > 0, dt);
      } else { arm.acqua = Math.min(1, arm.acqua + dt * (O.svegli ? .085 : .22)); gAcc = 0; }
      PIS.livello(arm.acqua); PIS.guanto.userData.premi(spruzza ? 1 : 0); PIS.g.position.z = -0.42 + (spruzza ? Math.sin(t * 70) * 0.004 + 0.01 : 0);
      for (let i = 0; i < NG; i++) { if (gVita[i] <= 0) continue; gVita[i] -= dt; gVel[i * 3 + 1] -= 9.8 * dt; gPos[i * 3] += gVel[i * 3] * dt; gPos[i * 3 + 1] += gVel[i * 3 + 1] * dt; gPos[i * 3 + 2] += gVel[i * 3 + 2] * dt; if (gVita[i] <= 0 || gPos[i * 3 + 1] < 0.02) { gVita[i] = 0; gPos[i * 3 + 1] = -999; } } gGeo.attributes.position.needsUpdate = true;
      // ---- l'ago: da sinistra a destra, poi torna. Schermo stretto: le mani vengono verso il centro ----
      arm.spadaCd = Math.max(0, arm.spadaCd - dt); const kx = Math.min(1, ctx.camera.aspect * 0.85), distanza = Math.hypot(camL.x - ultimoX, camL.z - ultimoZ); ultimoX = camL.x; ultimoZ = camL.z; const cammina = distanza < 1 ? Math.min(1, distanza / Math.max(.001, dt * 3)) : 0; moto += (cammina - moto) * Math.min(1, dt * 9); faseMani += dt * 8 * moto;
      mano.position.set(.01 * moto * Math.sin(faseMani), -.115 * (1 - kx) + .003 * Math.sin(t * 2) + .008 * moto * Math.sin(faseMani * 2), -.39 * (1 - kx)); PIS.g.position.x = .23 * kx; if (arm.spadaT >= 1) spadaBase.position.x = -.3 * kx;
      if (arm.spadaT < 1) { arm.spadaT = Math.min(1, arm.spadaT + dt / 0.42); const k = arm.spadaT, a = k < 0.4 ? THREE.MathUtils.smootherstep(k / 0.4, 0, 1) : 1 - THREE.MathUtils.smoothstep((k - 0.4) / 0.6, 0, 1); spadaBase.position.set((-0.3 + 0.46 * a) * kx, -0.3 + 0.12 * Math.sin(a * Math.PI), -0.44 - 0.08 * a); SPA.rotation.set(-0.95 - 0.35 * a, 0.2 * a, -0.32 - 1.5 * a); }
      PIS.guanto.userData.segui(ctx.camera); SPA.userData.guanto.userData.segui(ctx.camera);
      // ---- le tele in volo: si tagliano quando il cerchio e' verde, o si sparano ----
      let vicina = 99; for (let i = tele.length - 1; i >= 0; i--) {
        const w = tele[i], via = () => { g.remove(w.m); w.m.material.dispose(); w.m.geometry.dispose(); tele.splice(i, 1); }; if (w.morta) { w.k += dt / 0.35; w.m.scale.x *= 1 + dt * 3; w.m.scale.y *= 1 - dt * 2.5; w.m.rotation.z += dt * 8; w.m.material.opacity = Math.max(0, 1 - w.k); w.m.position.y -= dt * 1.5; if (w.k >= 1) via(); continue; }
        const v = V3(camL.x, camL.y - 0.08, camL.z).sub(w.m.position), d = v.length(); if (d < 0.25) { via(); intrappola(); continue; } const p2 = Math.min(d, w.v * dt); w.m.position.addScaledVector(v.normalize(), p2); w.fatto += p2; if (w.m.position.y < 1.95 && !percorso.libero(w.m.position.x - CX, w.m.position.z, .03)) { w.morta = true; continue; } w.m.lookAt(ctx.camera.position); w.m.rotateZ(w.giro * t); w.m.scale.setScalar(0.25 + Math.min(1, w.fatto / 3.5) * 0.85); vicina = Math.min(vicina, d);
      }
      if (vicina < 10 && !arm.trap && !ar) { const ora = vicina > 0.2 && vicina < 2.7, dim = 46 + Math.max(0, vicina - 2.7) * 34; anello.style.display = 'block'; anello.style.width = anello.style.height = dim + 'px'; anello.style.margin = `${-dim / 2}px 0 0 ${-dim / 2}px`; anello.style.borderColor = ora ? 'rgba(110,255,150,.95)' : 'rgba(239,232,214,.7)'; } else anello.style.display = 'none';
      ronzio(O.ascolta().ronzio, t);
      // l'aria: la fiamma si piega verso l'uscita, e il vento viene da quella parte
      ariaV += ((passaggio ? 0 : filo) - ariaV) * Math.min(1, dt * 3); vento(ariaV * ariaV, -Math.sin(ariaA)); { const tr = Math.sin(t * 13) * .5 + Math.sin(t * 29) * .5, pi = -Math.sin(ariaA) * 58 * ariaV + tr * (2 + 5 * ariaV); ceF.setAttribute('transform', `translate(20 34) skewX(${(-pi * .72).toFixed(1)}) scale(${(1 - .12 * ariaV + tr * .03).toFixed(3)} ${(1 + .32 * ariaV * Math.cos(ariaA) + tr * .05).toFixed(3)}) translate(-20 -34)`); }
      // ---- quello che si legge ----
      if ((hudT -= dt) < 0) {
        hudT = .12; acF.firstElementChild.style.transform = `scaleX(${arm.acqua.toFixed(2)})`; acF.style.display = ar ? 'none' : ''; const c = O.capo; caF.classList.toggle('si', !!c); if (c) { caF.firstElementChild.textContent = { madre: 'la madre', centopiedi: 'il centopiedi', criceto: c.fase ? 'il criceto' : 'la palla del criceto', gatto: 'il gatto' }[c.tipo] || ''; caF.querySelector('i').style.transform = `scaleX(${Math.max(0, c.vita / c.max).toFixed(3)})`; }
        const [vx, vz] = percorso.direzione(lx, lz), an = Math.atan2(-(vx - lx), -(vz - lz)) - ctx.viaggio.st.yaw, m = percorso.mancano(lx, lz), P1 = S.D1.portata; filo = m < P1 ? Math.max(.25, Math.min(1, 1.25 - m / Math.min(P1, 34))) : 0; ariaA = an;
        let s; if (arm.trap) s = `<b>la tela</b> · ancora ${arm.trap.t.toFixed(1)}`; else if (aperta) s = `stanza ${livello} · <b>l'uscita è qui</b>`; else { const co = Math.cos(an), si = Math.sin(an); s = `stanza ${livello} · ` + (!filo ? 'l\'aria è ferma, cerca' : co > .82 ? 'l\'aria tira <b>avanti</b>' : co < -.6 ? 'l\'aria tira <b>indietro</b>' : si > 0 ? 'l\'aria tira <b>a sinistra</b>' : 'l\'aria tira <b>a destra</b>'); } if (stF._t !== s) { stF._t = s; stF.innerHTML = s; }
      }
    }
  };
  return obj;
}
