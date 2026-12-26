/* =========================================================
   LE ARMI FATTE IN CASA — nel fanciullo le armi del museo cambiano
   pelle: latta di scatole di biscotti, matite mangiucchiate, bachelite
   di vecchi bottoni; e addosso elastici, nastro, bottoni, spille.
   Sono gli stessi modelli (e le stesse mani): si scambiano i materiali
   entrando, si rimettono i loro uscendo.
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materia } from './casa.js?v=3';

export const NOMI_CASA = { pistola: 'la molletta', fucile: 'doppia matita', katana: 'la lametta', revolver: 'il ditale a sei', piccone: 'la forchetta', mitra: 'la cucitrice', carabina: 'l\'ago lungo', mazza: 'il batticarne', lanciagranate: 'lancia-bottoni', balestra: 'la balestrina', lanciafiamme: 'il fiammifero', occhio: 'l\'occhio' };
const TINTE = { pistola: [0xa8261c, 0xe0cfa0], fucile: [0x1f5a58, 0xdcc894], revolver: [0xc08a1e, 0x6a1a14], mitra: [0x9a2a20, 0xd8c8a0], carabina: [0x2a4a6a, 0xd8caa0], lanciagranate: [0x4a6a34, 0xe0c890], balestra: [0x7a2a4a, 0xd8c090], lanciafiamme: [0xb0381a, 0xf0d070], occhio: [0x5a1a1a, 0xc8b088], piccone: [0x8a8e90, 0x5a5c60], mazza: [0x9a6a34, 0x5a2a18], katana: [0x9aa0a4, 0x5a5c60] };

/* LA BALESTRINA — l'unica arma che si trova nella casa. Due bastoncini del ghiacciolo legati col filo rosso, uno curvo per arco,
   un elastico, una molletta da bucato che tiene la corda e la lascia. Spara stuzzicadenti.
   Come le altre: canna verso -z, l'origine sopra l'impugnatura. userData: bocca, anima(q), dardo() come le armi del sito;
   presaD, presaS: dove stringono le due mani (stanze/braccia.js): p il posto, a verso il pollice, f verso le nocche */
let DARDO = null; export function stecchino() {   // uno stuzzicadenti che vola: la punta verso -z
  DARDO ||= (() => { const l = new T.LatheGeometry([[0, .19], [.0016, .178], [.0048, .148], [.0052, 0], [.0048, -.140], [.0014, -.168], [0, -.172]].map(p => new T.Vector2(...p)).reverse(), 7).rotateX(-Math.PI / 2).translate(0, 0, -.15), r = new T.LatheGeometry([[0, .1915], [.0021, .178], [.0052, .150], [0, .146]].map(p => new T.Vector2(...p)).reverse(), 7).rotateX(-Math.PI / 2).translate(0, 0, -.15); return { l, r, ml: new T.MeshStandardMaterial({ color: 0xb48d54, roughness: .8 }), mr: new T.MeshStandardMaterial({ color: 0x5a0c0a, roughness: .4 }) }; })();
  const g = new T.Group(); g.add(new T.Mesh(DARDO.l, DARDO.ml), new T.Mesh(DARDO.r, DARDO.mr)); return g;
}
export function balestrina() {
  const g = new T.Group(), { sin, cos, PI } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), S = T.MathUtils.smoothstep; g.name = 'balestrina';
  const legno = materia('legno', 0x9c7844, { v: [1, 0], scala: 7 }), legno2 = materia('legno', 0x8a6236, { v: [1, 0], scala: 9 }), filo = new T.MeshStandardMaterial({ color: 0xa01712, roughness: .95, emissive: 0x1c0302 }), ferro = materia('metallo', 0xa4a8ac, { v: [0, .35], scala: 9 }), gomma = new T.MeshStandardMaterial({ color: 0xb87a46, roughness: .7 }), matita = materia('matita', 0xd8a01c, { b: 0x8a1c14, v: [1, 1], scala: 9 }), nastro = materia('carta', 0xcdbb8e, { scala: 9 });
  const me = (ge, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, pa = g) => { const o = new T.Mesh(ge, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.renderOrder = 10; pa.add(o); return o; };
  /* un bastoncino da ghiacciolo: piatto, coi capi tondi, lungo z */
  const bast = (l, w, h) => { const s = new T.Shape(); s.absarc(0, l / 2 - w / 2, w / 2, 0, PI); s.absarc(0, -l / 2 + w / 2, w / 2, PI, 2 * PI); const e = new T.ExtrudeGeometry(s, { depth: h - .002, bevelEnabled: true, bevelThickness: .001, bevelSize: .001, bevelSegments: 2, curveSegments: 9 }); return e.translate(0, 0, -(h - .002) / 2).rotateX(-PI / 2); };
  const giri = (n, r1, r2, x, y, z, passo, asse = 'z', pa = g) => { const L = []; for (let i = 0; i < n; i++) { const t = new T.TorusGeometry(1, .0022 / Math.max(r1, r2), 5, 18); t.scale(r1 + .0006 * sin(i * 2.7), r2 + .0006 * cos(i * 1.9), Math.max(r1, r2)); t.rotateZ(.2 * sin(i * 3.1)); if (asse === 'x') t.rotateY(PI / 2); if (asse === 'y') t.rotateX(PI / 2); t.translate(asse === 'x' ? i * passo : .0008 * sin(i * 5), asse === 'y' ? i * passo : 0, asse === 'z' ? i * passo : 0); t.rotateY(asse === 'z' ? .05 * sin(i * 1.7) : 0); L.push(t); } return me(mergeGeometries(L), filo, x, y, z, 0, 0, 0, pa); };
  // il fusto: due bastoncini, uno sopra l'altro, con due fiammiferi in mezzo che fanno la canalina
  me(bast(.47, .034, .007), legno, 0, .012, -.165); me(bast(.40, .031, .007), legno2, 0, .0015, -.125); for (const k of [-1, 1]) me(new T.BoxGeometry(.0052, .0052, .30), legno2, k * .0082, .0185, -.215, 0, .004 * k);
  for (const [z, n] of [[-.305, 7], [-.020, 6], [-.128, 5]]) giri(n, .0185, .0112, 0, .0070, z, .0046);
  me(new T.CylinderGeometry(1, 1, .026, 20, 1, true).rotateX(PI / 2).scale(.0186, .0113, 1), nastro, 0, .0070, -.175);
  // l'impugnatura: un mozzicone di matita, fasciato
  const im = new T.Group(); im.position.set(0, -.004, .050); im.rotation.x = -.30; g.add(im); me(new T.CylinderGeometry(.0135, .0135, .125, 6), matita, 0, -.056, 0, 0, 0, 0, im); giri(15, .0156, .0156, 0, -.098, 0, .0050, 'y', im); me(new T.CylinderGeometry(.0136, .0136, .012, 14), new T.MeshStandardMaterial({ color: 0xb8685e, roughness: .9 }), 0, -.124, 0, 0, 0, 0, im); giri(5, .019, .013, 0, .003, .040, .0044);
  // la molletta che tiene la corda: la ganascia di sopra si alza quando spari
  const mol = new T.Group(); mol.position.set(0, .021, .020); g.add(mol); const ganascia = l => { const s = new T.Shape(); s.moveTo(-.030, 0); s.lineTo(-.030, .0052); s.lineTo(-.016, .0088); s.lineTo(.010, .0092); s.lineTo(.075, .0062); s.lineTo(.077, .0010); s.lineTo(.016, 0); s.lineTo(.010, .0018); s.lineTo(.002, 0); s.closePath(); return new T.ExtrudeGeometry(s, { depth: l, bevelEnabled: true, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 1 }).translate(0, 0, -l / 2).rotateY(-PI / 2); };
  { const q = ganascia(.013).scale(1, -1, 1), v = q.attributes.position.array; for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; } q.computeVertexNormals(); me(q, legno, 0, .0072, 0, 0, 0, 0, mol); } const leva = new T.Group(); leva.position.set(0, .0086, .006); mol.add(leva); me(ganascia(.013).translate(0, 0, -.006), legno, 0, 0, 0, 0, 0, 0, leva); for (let i = 0; i < 4; i++) me(new T.TorusGeometry(.0062, .0011, 5, 16), ferro, (i - 1.5) * .0030, .0080, .006, 0, PI / 2, 0, mol); for (const k of [-1, 1]) me(new T.CylinderGeometry(.0011, .0011, .030, 5), ferro, k * .0052, .0165, .018, PI / 2 - .10, 0, 0, mol);
  // l'arco: un bastoncino che si e' fatto curvo, tenuto da una croce di filo. Due meta', si piegano con l'elastico
  const archi = [-1, 1].map(k => { const p = new T.Group(); p.position.set(0, .0055, -.352); g.add(p); const n = 22, P = [], I = [], b = [[-.0085, -.0022], [-.0085, .0022], [.0085, .0022], [.0085, -.0022]]; for (let i = 0; i <= n; i++) { const t = i / n, x = k * t * .205, z = .055 * t * t * (1.3 - .3 * t), a = Math.atan2(.11 * t, .205), h = 1 - .35 * S(t, .82, 1); for (const [y, d] of b) P.push(x - k * d * sin(a) * 1, y * h, z + d * cos(a)); if (i < n) for (let j = 0; j < 4; j++) { const q = i * 4 + j, w = i * 4 + (j + 1) % 4; k > 0 ? I.push(q, w, q + 4, w, w + 4, q + 4) : I.push(w, q, q + 4, w, q + 4, w + 4); } } I.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4, n * 4 + 3, n * 4 + 2, n * 4); let ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge = ge.toNonIndexed(); ge.computeVertexNormals(); me(ge, legno, 0, 0, 0, 0, 0, 0, p); giri(5, .0105, .0040, k * .176, 0, .046, k * .0040, 'x', p); const punta = new T.Object3D(); punta.position.set(k * .190, 0, .054); p.add(punta); return { p, k, punta }; });
  { const L = []; for (const a of [-1, 1]) for (let i = 0; i < 5; i++) { const t = new T.TorusGeometry(1, .13, 5, 20); t.scale(.0225, .0150, .0185); t.rotateY(a * .72 + i * .05); t.translate(0, .0065, -.352 + (i - 2) * .0018); L.push(t); } me(mergeGeometries(L), filo); }
  // l'elastico, in due pezzi: dalla punta dell'arco al nodo; il nodo e' un giro di filo
  const cG = new T.CylinderGeometry(.0021, .0021, 1, 6), corde = [me(cG, gomma), me(cG, gomma)], nodo = giri(4, .0036, .0036, -.006, .0265, 0, .0040, 'x');
  // la mira: uno spillo con la testa rossa davanti, l'occhiello di una graffetta dietro
  me(new T.CylinderGeometry(.0009, .0009, .046, 5), ferro, 0, .0430, -.330); me(new T.SphereGeometry(.0042, 12, 10), new T.MeshStandardMaterial({ color: 0xff3a22, emissive: 0xb01808, roughness: .3 }), 0, .0670, -.330); me(new T.TorusGeometry(.0085, .0011, 6, 22), ferro, 0, .0670, .036); me(new T.CylinderGeometry(.0011, .0011, .022, 5), ferro, 0, .0475, .036);
  // la faretra: gli stecchini di scorta, legati sotto con un elastico. Se ne vedono quanti ne hai
  const far = new T.Group(); far.position.set(-.021, -.004, -.215); far.rotation.set(0, .05, .5); g.add(far); const scorta = Array.from({ length: 6 }, (_, i) => { const s = stecchino(); s.scale.setScalar(.62); s.position.set((i % 3 - 1) * .0072, (i / 3 | 0) * -.0068, .10 + .006 * sin(i * 4)); s.rotation.z = i; far.add(s); return s; }); for (const z of [-.030, .052]) me(new T.TorusGeometry(1, .13, 5, 20).scale(.0135, .0095, .012), gomma, 0, -.0034, z, 0, 0, 0, far);
  const da = stecchino(); da.position.set(0, .0262, -.004); g.add(da);
  const a = V(), b = V(), D = V(), SU = V(0, 1, 0), tira = (m, p, q) => { m.position.copy(p).add(q).multiplyScalar(.5); m.scale.set(1, p.distanceTo(q), 1); m.quaternion.setFromUnitVectors(SU, D.subVectors(q, p).normalize()); }, POSA = -.262, TESA = -.004; let teso = 1, vibra = 0;
  /* la ricarica: tiri l'elastico (.10-.36), la mano scende a prendere uno stecchino, lo infila (.56-.80) */
  const anima = q => {
    const k = q.stato === 'ricarica' ? q.tempo / q.ric : -1; let v = 1; if (k >= 0) v = S(k, .12, .36); else if (q.colpi <= 0) v = 0; if (v < teso - .5) vibra = 1; teso = v; vibra = Math.max(0, vibra - q.dt * 4.5); const z = POSA + (TESA - POSA) * teso + sin(q.t * 170) * .012 * vibra;
    archi.forEach(o => { o.p.rotation.y = -o.k * .36 * teso + o.k * sin(q.t * 160) * .04 * vibra; o.p.updateMatrix(); a.copy(o.punta.position).applyMatrix4(o.p.matrix); b.set(o.k * .004, .0265, z); tira(corde[o.k < 0 ? 0 : 1], a, b); }); nodo.position.z = z; leva.rotation.x = -(k >= 0 ? .30 * (S(k, .02, .10) - S(k, .36, .44)) : q.colpi <= 0 ? .30 : 0);
    da.visible = k >= 0 ? k > .56 : q.colpi > 0; const i = k >= 0 ? 1 - S(k, .60, .80) : 0; da.position.set(-.020 * i, .0262 + .055 * i, -.004 - .15 * i); da.rotation.set(-.35 * i, -.25 * i, 0); g.userData.k = k; g.userData.nodoZ = z; const n = g.userData.scorta ?? 6; scorta.forEach((s, j) => { s.visible = j < n; });
  };
  g.userData = { bocca: V(0, .026, -.36), anima, dardo: stecchino, presaD: { p: V(0, -.052, .066), a: V(0, .955, .295), f: V(-.12, .12, -1) }, presaS: { p: V(0, -.020, -.190), a: V(0, .05, -1), f: V(.80, .60, -.06) }, k: -1, nodoZ: TESA }; anima({ t: 0, dt: 0, stato: 'pronta', colpi: 1, tempo: 0, ric: 1 }); g.traverse(o => { o.castShadow = o.receiveShadow = false; if (o.material) o.material.userData.opaco = true; }); return g;
}

export function creaPelle() {
  let fatta = false; const mia = new WeakMap(), addobbi = [];
  const legno = materia('matita', 0xd8a01c, { b: 0x8a1c14, v: [1, 1], scala: 9 }), righello = materia('matita', 0xb8925a, { b: 0x5a2a14, v: [1, 1], scala: 9 }), bach = materia('plastica', 0x1c1210, { scala: 9 }), allu = materia('metallo', 0x9ca0a2, { v: [0, .35], scala: 9 }), ottone = materia('metallo', 0xa87c2c, { v: [0, .5], scala: 9 }), rosso = materia('plastica', 0x9a1c12, { scala: 9 }), nastro = materia('carta', 0xc8b486, { scala: 9 }), gomma = materia('plastica', 0xb06a3a, { scala: 9 }), filo = materia('stoffa', 0x8a1a18, { scala: 14 });
  const latte = {}, latta = n => latte[n] ||= materia('latta', (TINTE[n] || TINTE.pistola)[0], { b: (TINTE[n] || TINTE.pistola)[1], scala: 11 });
  const mano = o => { for (; o; o = o.parent) if (o.name === 'impugnatura in prima persona') return true; return false; };
  /* di che cosa e' fatto, in casa, quel pezzo */
  function scegli(m, nome, o) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.emissiveIntensity > 1 && m.emissive.r > .3) return null; const c = m.color, l = c.r * .3 + c.g * .6 + c.b * .1;
    if (m.metalness > .5) { if (nome === 'katana' || nome === 'piccone') return allu; if (c.r > c.b * 1.5 && l > .12) return ottone; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new T.Vector3()), g = s.x * s.y * s.z; return g > 6e-5 ? latta(nome) : l > .15 ? ottone : allu; }
    if (m.map || c.r > c.b * 1.25 && l < .4) return nome === 'carabina' || nome === 'mazza' || nome === 'piccone' ? righello : legno; return l < .05 ? bach : null;
  }
  /* bottoni, elastici, nastro: si appoggiano dove l'arma e' davvero (un raggio di lato) */
  function addobba(m, nome) {
    m.updateWorldMatrix(true, true); const inv = m.matrixWorld.clone().invert(), corpi = [], b = new T.Box3(), v = new T.Vector3(); m.traverse(o => { if (o.isMesh && !mano(o) && o.visible && o.raycast.length) { corpi.push(o); o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } }); if (!corpi.length || b.max.z - b.min.z < .12) return;
    const g = new T.Group(); g.name = 'addobbi'; const ray = new T.Raycaster(), Q = m.matrixWorld, L = b.max.z - b.min.z, posa = (y, z, lato) => { ray.set(v.set(lato * .3, y, z).applyMatrix4(Q).clone(), new T.Vector3(-lato, 0, 0).transformDirection(Q)); const h = ray.intersectObjects(corpi, false)[0]; return h ? inv.clone() && h.point.applyMatrix4(inv) : null; };
    const metti = (ge, ma, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(ge, ma); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.renderOrder = 10; o.raycast = () => { }; g.add(o); return o; };
    const bot = new T.LatheGeometry([[0, .0016], [.0085, .0016], [.0095, .0034], [.0125, .0034], [.0135, .002], [.0135, 0]].map(p => new T.Vector2(...p)), 26), foro = new T.CylinderGeometry(.0013, .0013, .001, 8);
    for (const [y, k, lato, ma] of [[.022, .16, 1, rosso], [.024, .16, -1, ottone], [.020, .30, -1, rosso]]) { const z = b.max.z - L * k - .05, p = posa(y, z, lato); if (!p) continue; const o = metti(bot, ma, p.x, y, z, 0, 0, -lato * Math.PI / 2); for (const [a, c] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const f = new T.Mesh(foro, bach); f.position.set(a * .003, .0018, c * .003); f.renderOrder = 10; f.raycast = () => { }; o.add(f); } }
    // l'elastico, girato due volte intorno alla canna; il nastro di carta
    for (const [k, r0, che] of [[.62, .0022, gomma], [.645, .0020, gomma], [.80, 0, nastro], [.50, .0016, filo], [.51, .0016, filo], [.52, .0016, filo]]) { const z = b.max.z - L * k, D = posa(.030, z, 1), S = posa(.030, z, -1); if (!D || !S) continue; const rx = Math.min(.045, (D.x - S.x) / 2 + .001), cx = (D.x + S.x) / 2; if (rx < .006) continue; ray.set(v.set(cx, .3, z).applyMatrix4(Q).clone(), new T.Vector3(0, -1, 0).transformDirection(Q)); const su = ray.intersectObjects(corpi, false)[0]; ray.set(v.set(cx, -.3, z).applyMatrix4(Q).clone(), new T.Vector3(0, 1, 0).transformDirection(Q)); const gi = ray.intersectObjects(corpi, false)[0]; if (!su || !gi) continue; const y1 = su.point.applyMatrix4(inv).y, y0 = gi.point.applyMatrix4(inv).y, ry = Math.min(.05, (y1 - y0) / 2 + .001); const o = che === nastro ? metti(new T.CylinderGeometry(1.03, 1.03, .024, 26, 1, true), che, cx, (y1 + y0) / 2, z, Math.PI / 2) : metti(new T.TorusGeometry(1, r0 / rx, 7, 34), che, cx, (y1 + y0) / 2, z, 0, .06 * (k * 37 % 1 - .5)); if (che === nastro) o.scale.set(rx, 1, ry); else o.scale.set(rx, ry, rx); }
    m.add(g); addobbi.push(g);
  }
  return {
    /* lente: il gruppo «lente dell'arma»; si: vesti o spoglia */
    metti(lente, A, si) {
      if (!lente || !A || !A.modelli || si === fatta) return; fatta = si; A.nomi = si ? NOMI_CASA : null;
      for (const nome in A.modelli) { if (nome === 'balestra') continue; const m = A.modelli[nome]; m.traverse(o => { if (!o.isMesh || mano(o) || Array.isArray(o.material)) return; if (si) { const k = scegli(o.material, nome, o); if (k) { mia.set(o, o.material); o.material = k; } } else if (mia.has(o)) { o.material = mia.get(o); mia.delete(o); } }); if (si && !m.userData.addobbato && nome !== 'balestra') { m.userData.addobbato = 1; if (!/katana|piccone|mazza/.test(nome)) try { const v = m.visible; m.visible = true; addobba(m, nome); m.visible = v; } catch (e) { console.warn('addobbi', nome, e); } } }
      // la balestra del museo si mette da parte: qui c'e' quella fatta coi bastoncini, e la tengono le mani di qui (le sue si nascondono)
      { const m = A.modelli.balestra; if (m) { if (!m.userData.mia) { const b = balestrina(); m.userData.mia = b; b.visible = false; m.add(b); } const b = m.userData.mia; if (si) { m.userData.sua = { anima: m.userData.anima, bocca: m.userData.bocca, dardo: m.userData.dardo }; const an = b.userData.anima; m.userData.anima = q => { b.userData.scorta = A.armi.balestra.scorta ?? 6; an(q); }; m.userData.bocca = b.userData.bocca; m.userData.dardo = b.userData.dardo; } else if (m.userData.sua) Object.assign(m.userData, m.userData.sua); for (const c of m.children) if (c === b) c.visible = si; else if (si) { c.userData.vis0 ??= c.visible; c.visible = false; } else if (c.userData.vis0 != null) { c.visible = c.userData.vis0; c.userData.vis0 = null; } } }
      for (const g of addobbi) g.visible = si; A.hud && A.arma && A.hud();
    }
  };
}
