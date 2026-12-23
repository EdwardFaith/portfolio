/* =========================================================
   NOTTE 04 · COM'E' FATTA UNA MARGHERITA
   Un vestito nero con dentro qualcuno che non c'e' piu': la giacca
   stretta in vita, i risvolti, le code strappate, le mani con le dita
   troppo lunghe. Dal collo esce lo stelo, le radici scendono sul petto
   e su un braccio. Al posto della testa il fiore: due giri di petali
   veri (curvi, col solco, tutti diversi, uno manca), il bottone giallo
   fatto di semi, e in mezzo l'occhio.

   Tre misure, stessa sagoma:
     2  da vicino, computer · 1  da vicino, telefono · 0  da lontano
   I vertici sono in comune fra i triangoli (indice): alla scheda video
   ne arrivano un terzo di quelli che servivano prima.

   corpo()  il sacco di pezzi con l'osso scritto sul vertice (serve
            anche a gente.js) · fiore(B, osso, liv) solo la testa
   ========================================================= */
import * as T from 'three';

export function corpo() {
  const p = [], n = [], c = [], o = [], idx = [];
  const add = (g, m, col, osso, em = 0, tinta = null) => {
    g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, b = p.length / 3, I = g.index, C = g.attributes.color;
    for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); const k = C ? [C.getX(i), C.getY(i), C.getZ(i)] : col; c.push((k[0] / 255) ** 2, (k[1] / 255) ** 2, (k[2] / 255) ** 2, em); o.push(osso); }
    if (I) for (let i = 0; i < I.count; i++) idx.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(b + i);
  };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  return {
    box: (x, y, z, w, h, d, col, osso, em, r = [0, 0, 0]) => add(new T.BoxGeometry(w, h, d), M(x, y, z, ...r), col, osso, em),
    sfera: (x, y, z, r, col, osso, em, s = [1, 1, 1], q = 8) => add(new T.SphereGeometry(r, q, Math.max(4, q - 2)), M(x, y, z, 0, 0, 0, ...s), col, osso, em),
    tubo: (x, y, z, r1, r2, h, col, osso, em, q = 7, r = [0, 0, 0]) => add(new T.CylinderGeometry(r1, r2, h, q), M(x, y, z, ...r), col, osso, em),
    geo(g, m, col, osso, em) { add(g, m, col, osso, em); }, M,
    /* anelli uno sull'altro [y, raggio x, raggio z, centro x, centro z], cuciti in una pelle sola */
    pelle(anelli, q, col, osso, em) {
      const P = [], I = [], na = anelli.length; for (const [y, rx, rz, cx = 0, cz = 0] of anelli) for (let i = 0; i < q; i++) { const a = i / q * 6.28319; P.push(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rz); }
      for (let j = 0; j < na - 1; j++) for (let i = 0; i < q; i++) { const a = j * q + i, b = j * q + (i + 1) % q, e = a + q, f = b + q; if (anelli[j + 1][0] > anelli[j][0]) I.push(a, b, f, a, f, e); else I.push(a, f, b, a, e, f); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, M(0, 0, 0), col, osso, em);
    },
    /* un filo che segue dei punti: le radici */
    filo(punti, r, col, osso, seg = 12, q = 4) { add(new T.TubeGeometry(new T.CatmullRomCurve3(punti.map(k => new T.Vector3(...k))), seg, r, q), M(0, 0, 0), col, osso, 0); },
    fine() { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new T.Float32BufferAttribute(c, 4)); G.setAttribute('aO', new T.Float32BufferAttribute(o, 1)); G.setIndex(idx); return G; }
  };
}

const ca = n => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); };

/* un petalo: stretto alla base, largo a due terzi, la punta appena spaccata; incavato in mezzo e piegato in avanti */
function petalo(lungo, largo, curva, punta, seg, colonne) {
  const P = [], C = [], I = [];
  for (let j = 0; j <= seg; j++) {
    const t = j / seg, w = largo * Math.pow(Math.sin(3.14159 * Math.min(.97, .12 + .82 * t)), .62);
    for (let i = 0; i < colonne; i++) {
      const s = colonne === 1 ? 0 : i / (colonne - 1) * 2 - 1, mezzo = 1 - Math.abs(s);
      P.push(s * w, .078 + t * lungo - (j === seg && colonne > 2 ? mezzo * .016 : 0), curva * t * t + punta * t * t * t * t + Math.abs(s) * .012 * Math.sin(t * 3.1));
      const k = .70 + .24 * Math.min(1, t * 1.4) - (colonne > 2 ? mezzo * .09 : 0) + (1 - mezzo) * .04; C.push(240 * Math.max(.83, k), 235 * Math.max(.835, k), 222 * (k - .16 * (1 - t) * (1 - t)));
    }
  }
  for (let j = 0; j < seg; j++) for (let i = 0; i < colonne - 1; i++) { const a = j * colonne + i; I.push(a, a + 1, a + colonne + 1, a, a + colonne + 1, a + colonne); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/* la testa: osso = 1 (e 12 per i petali) nei nemici, 13 nella gente che si trasforma */
export function fiore(B, osso, liv) {
  const op = osso === 1 ? 12 : osso, Y = 1.86, VE = [52, 82, 40], g = [[19, .300, .043, .03, .02], [15, .236, .038, .12, .02]], lon = liv === 0;
  // lo stelo, con due nodi, e il calice dietro
  if (lon) B.tubo(0, 1.66, -.01, .024, .034, .34, VE, osso, 0, 4);
  else { B.filo([[0, 1.52, .004], [.012, 1.62, -.016], [-.008, 1.74, -.034], [0, Y, -.012]], .026, VE, osso, 8, 6); B.sfera(.008, 1.63, -.016, .034, VE, osso, 0, [1, .6, 1], 6); }
  if (!lon) for (let i = 0; i < 9; i++) { const G = petalo(.085, .026, -.02, 0, 2, 2); G.deleteAttribute('color'); B.geo(G, B.M(0, Y, -.022, 0, 0, i / 9 * 6.2832), [46, 74, 36], osso, 0); }
  // i petali: due giri. Ognuno ha la sua lunghezza e la sua piega; nel giro di fuori ne manca uno
  const giri = lon ? [[11, .295, .062, .05, 0]] : liv === 1 ? [[13, .298, .056, .03, .02], [10, .238, .048, .12, .02]] : g;
  giri.forEach(([n, lu, la, cu, pu], u) => { for (let i = 0; i < n; i++) {
    const q = i * 7.3 + u * 131, a = (i + u * .5 + (ca(q) - .5) * .34) / n * 6.2832; if (!lon && u === 0 && i === 4) continue;
    const giu = ca(q + 1) > .84 ? -.10 : 0; B.geo(petalo(lu * (.87 + ca(q + 2) * .22), la * (.9 + ca(q + 3) * .2), cu + giu + (ca(q + 4) - .5) * .05, pu, lon ? 1 : liv === 1 ? 3 : 4, lon ? 2 : 3), B.M(0, Y, .016 + u * .012, 0, (ca(q + 5) - .5) * .3, a), null, op, .035);
  } });
  // il bottone: una cupola di semi
  { const r = .128, G = new T.SphereGeometry(r, lon ? 8 : liv === 1 ? 14 : 20, lon ? 3 : liv === 1 ? 5 : 8, 0, 6.2832, 0, 1.62), P = G.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = P.getY(i), d = Math.hypot(x, z) / r, s = ca(i * 3.7); if (!lon) { const k = 1 + (s - .5) * .13; P.setXYZ(i, x * k, y * k, z * k); } const k = (1 - .38 * d * d) * (.80 + s * .34); C.push(238 * k, 172 * k * (.92 + s * .1), 44 * k); }
    G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.computeVertexNormals(); B.geo(G, B.M(0, Y, .012, Math.PI / 2, 0, 0, 1, .56, 1), null, osso, .24); }
  // l'occhio
  if (lon) { B.sfera(0, Y, .082, .046, [255, 60, 40], osso, 1, [1, 1, .5], 6); return; }
  B.sfera(0, Y, .062, .058, [214, 198, 176], osso, .03, [1.12, .86, .62], liv === 1 ? 8 : 12); B.geo(new T.TorusGeometry(.058, .012, 5, liv === 1 ? 10 : 16), B.M(0, Y, .070, 0, 0, 0, 1.12, .9, 1), [112, 58, 14], osso, 0);
  B.sfera(0, Y, .090, .033, [214, 22, 14], osso, .62, [1, 1, .4], liv === 1 ? 8 : 12); B.sfera(0, Y, .1035, .0155, [4, 2, 2], osso, 0, [.62, 1.5, .3], 8);
}

const GIACCA = [40, 39, 45], RISVOLTO = [62, 60, 68], PANTA = [30, 30, 35], MANO = [78, 70, 60], SCARPA = [24, 23, 25], RADICE = [58, 78, 42];
export function fMargherita(liv) {
  if (liv === true) liv = 2; else if (liv === false) liv = 1;
  const B = corpo(), lon = liv === 0, q = lon ? 6 : liv === 1 ? 9 : 14, qb = lon ? 4 : liv === 1 ? 6 : 8;
  // la giacca: orlo largo, vita stretta, spalle, il colletto alzato
  B.pelle(lon ? [[.82, .180, .130], [1.02, .150, .106], [1.34, .200, .128], [1.47, .176, .100], [1.56, .060, .058]]
    : [[.815, .188, .140], [.88, .180, .130], [.97, .160, .113], [1.06, .150, .106], [1.17, .166, .114], [1.30, .194, .127, 0, .004], [1.40, .206, .124], [1.465, .186, .104], [1.512, .112, .080], [1.535, .078, .070], [1.585, .084, .078, 0, -.008]], q, GIACCA, 0, 0);
  if (!lon) {
    for (const k of [-1, 1]) { B.box(k * .070, 1.355, .113, .052, .30, .014, RISVOLTO, 0, 0, [-.05, k * .28, k * .15]); B.box(k * .1, 1.03, .10, .085, .028, .02, RISVOLTO, 0, 0, [0, k * .5, 0]); }
    B.sfera(0, 1.17, .118, .012, [120, 104, 70], 0, .03, [1, 1, .5], 5); B.sfera(0, 1.07, .108, .012, [120, 104, 70], 0, .03, [1, 1, .5], 5);
    B.box(0, 1.355, .116, .070, .31, .010, [112, 108, 106], 0, 0, [-.06, 0, 0]); B.box(0, 1.36, .126, .036, .30, .012, [150, 18, 16], 0, 0, [-.06, 0, 0]); B.box(0, 1.50, .112, .046, .034, .03, [150, 18, 16], 0, 0);   // la cravatta: rossa
    // le code strappate
    for (let i = 0; i < (liv === 1 ? 5 : 8); i++) { const a = 1.9 + i / (liv === 1 ? 4 : 7) * 2.5, h = .13 + ca(i + 3) * .16; B.box(Math.sin(a) * .178, .815 - h / 2 + .02, Math.cos(a) * .132, .062 - ca(i) * .02, h, .008, GIACCA, 0, 0, [Math.cos(a) * -.12, a, (ca(i + 9) - .5) * .3]); }
    // le radici: dal collo giu' sul petto e attorno alla vita
    B.filo([[.05, 1.56, .062], [.092, 1.47, .098], [.128, 1.35, .118], [.09, 1.22, .124], [.14, 1.08, .086], [.158, .96, .04]], .0125, RADICE, 0, liv === 1 ? 8 : 16, 4);
    B.filo([[-.04, 1.56, .066], [-.10, 1.48, .09], [-.16, 1.38, .084], [-.196, 1.28, .03], [-.17, 1.16, -.06]], .0115, RADICE, 0, liv === 1 ? 7 : 13, 4);
    if (liv === 2) for (const [x, y, z, r] of [[.132, 1.335, .122, .6], [.10, 1.2, .128, -.9], [-.168, 1.37, .09, 1.2], [.15, 1.05, .09, -.4]]) { const G = petalo(.07, .02, .02, 0, 2, 3); G.deleteAttribute('color'); B.geo(G, B.M(x, y, z, .7, 0, r), [70, 96, 46], 0, 0); }
  }
  for (const k of [-1, 1]) {
    const a = k < 0 ? 0 : 1, x = k * .25;
    B.sfera(k * .212, 1.442, 0, .070, GIACCA, 2 + a, 0, [1, .95, 1], lon ? 4 : 8);
    B.pelle(lon ? [[1.46, .060, .062, k * .232], [1.10, .045, .046, x]] : [[1.485, .050, .054, k * .218], [1.44, .066, .068, k * .230], [1.36, .061, .063, k * .242], [1.24, .051, .054, x], [1.13, .047, .049, x], [1.075, .046, .047, x]], qb, GIACCA, 2 + a, 0);
    B.pelle(lon ? [[1.12, .046, .046, x], [.84, .040, .042, x]] : [[1.115, .044, .046, x], [1.05, .049, .051, x], [.95, .043, .046, x], [.862, .046, .050, x], [.848, .050, .054, x], [.838, .034, .038, x]], qb, GIACCA, 4 + a, 0);
    // la mano: il palmo, quattro dita lunghe in due pezzi, il pollice
    if (lon) B.box(x, .70, .01, .03, .26, .07, MANO, 4 + a, 0);
    else {
      B.pelle([[.846, .024, .030, x], [.80, .025, .043, x], [.75, .020, .044, x, .002], [.728, .016, .038, x, .002]], 6, MANO, 4 + a, 0);
      for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .023, l = i === 0 || i === 3 ? .92 : 1; B.tubo(x, .728 - .055 * l, z, .0095, .0082, .115 * l, MANO, 4 + a, 0, 5, [z * -1.2, 0, k * -.06]); B.tubo(x - k * .008, .728 - .165 * l, z * 1.25 + .006, .0078, .0016, .125 * l, MANO, 4 + a, 0, 4, [-.10, 0, k * .10]); }
      B.tubo(x - k * .004, .762, .058, .010, .004, .105, MANO, 4 + a, 0, 5, [-.62, 0, 0]);
      if (k > 0) B.filo([[x + .03, 1.11, .04], [x - .035, 1.03, .045], [x + .03, .95, .046], [x - .02, .87, .05], [x, .79, .05]], .009, RADICE, 5, liv === 1 ? 7 : 14, 4);
    }
    const g = k * .094;
    B.pelle(lon ? [[.98, .092, .100, g], [.50, .058, .062, g]] : [[.985, .088, .098, g], [.90, .096, .104, g], [.78, .086, .092, g], [.64, .070, .075, g], [.53, .062, .066, g], [.475, .060, .063, g]], qb, PANTA, 6 + a, 0);
    B.pelle(lon ? [[.53, .060, .064, g], [.09, .050, .056, g]] : [[.525, .057, .062, g], [.44, .063, .070, g, -.008], [.33, .058, .064, g, -.006], [.20, .052, .056, g], [.11, .056, .064, g, .004], [.085, .054, .062, g, .006]], qb, PANTA, 8 + a, 0);
    if (lon) B.box(g, .045, .05, .09, .08, .25, SCARPA, 8 + a, 0);
    else { B.sfera(g, .060, .078, .066, SCARPA, 8 + a, 0, [.82, .78, 1.75], 8); B.sfera(g, .072, -.012, .056, SCARPA, 8 + a, 0, [.95, 1, 1.05], 7); B.box(g, .012, .05, .104, .024, .275, [16, 15, 16], 8 + a, 0); }
  }
  fiore(B, 1, liv);
  return B.fine();
}
