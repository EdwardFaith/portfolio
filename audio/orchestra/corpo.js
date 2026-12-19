/* ============================================================
   IL CORPO — i musicisti nuovi, fatti in codice: scheletro, pelle, frac, mani con le dita, scarpe,
   e l'occhio al posto della testa (con le palpebre vere, le ciglia, il sopracciglio).
   Niente da scaricare: ogni corporatura si genera qui, uguale ogni volta (dal seme).

   Lo scheletro (le ossa hanno tutte la rotazione di riposo "zero": la direzione sta nelle posizioni)
     radice > bacino > sp1 > sp2 > petto > collo > testa > occhio, palpS, palpI, ciglio, capelli
                                 petto > cla_d > ome_d > ava_d > man_d > (pol|ind|med|anu|mig)1..3_d   (e _s)
            bacino > cos_d > tib_d > pie_d > pun_d (e _s);  bacino > coda (le falde del frac)
   Il musicista guarda +z, la sua destra e' -x (come in sala.json).

     costruisci(V, q)   V = la variante (vedi VARIANTI), q = 1 alta definizione, 0 bassa (LOD)
                        -> { geo (BufferGeometry: gruppo 0 il corpo, 1 l'occhio), ossa: [{n, p, padre}], I: {nome: indice}, mani }
   ============================================================ */
import * as THREE from 'three';

/* ---------------- il caso, dal seme ---------------- */
export function seme(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
function liscio(a, b, x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function mix(a, b, q) { return a + (b - a) * q; }
function mixC(a, b, q) { return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; }
function hex(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }   // lineari

/* ---------------- le corporature: dieci, mai due uguali vicine ---------------- */
// st statura del busto, sp spalle, pa pancia, ma magrezza, cu curvo (eta'), mn mani
export var VARIANTI = [
  { nome: 'il lungo', st: 1.07, sp: 0.95, pa: 0, ma: 1.2, cu: 0.1, mn: 1.05, abito: '#0c0c0f', gilet: '#d9d2c4', camicia: '#e9e4d8', fiocco: '#efe9df', scarpe: '#050505', pelle: '#d9ad94', iride: '#4f7a2a', vene: 0.6, capo: 'radi', capelli: '#8d8a84' },
  { nome: 'il tondo', st: 0.93, sp: 1.08, pa: 1, ma: 0.85, cu: 0.15, mn: 1.1, abito: '#141416', gilet: '#111113', camicia: '#ddd5c3', fiocco: '#0a0a0a', scarpe: '#0a0706', pelle: '#c8917a', iride: '#9a6a14', vene: 0.9, capo: 'calvo', capelli: '#222' },
  { nome: 'il vecchio', st: 0.97, sp: 0.92, pa: 0.3, ma: 1.05, cu: 1, mn: 1, abito: '#1d140f', gilet: '#c9bfa9', camicia: '#d8cfba', fiocco: '#5a0f14', scarpe: '#24150c', pelle: '#e3c2ad', iride: '#8fb3c7', vene: 1, capo: 'bianchi', capelli: '#e8e4dc', monocolo: 1 },
  { nome: 'il giovane', st: 1.02, sp: 1.0, pa: 0, ma: 1.1, cu: 0, mn: 0.98, abito: '#0a0a0c', gilet: '#0d0d0f', camicia: '#f0ede6', fiocco: '#080808', scarpe: '#040404', pelle: '#b57f63', iride: '#6b4a24', vene: 0.4, capo: 'ciuffo', capelli: '#120c08', fazzoletto: '#a3161a' },
  { nome: 'il miope', st: 1.0, sp: 0.97, pa: 0.4, ma: 1, cu: 0.3, mn: 1, abito: '#0b120d', gilet: '#dcd6c8', camicia: '#e6e0d2', fiocco: '#ece6da', scarpe: '#060606', pelle: '#e0b9a0', iride: '#6d7478', vene: 0.7, capo: 'radi', capelli: '#3b2f25', occhiali: 1 },
  { nome: 'la bombetta', st: 0.96, sp: 1.06, pa: 0.8, ma: 0.9, cu: 0.2, mn: 1.08, abito: '#101012', gilet: '#18181a', camicia: '#e2dccd', fiocco: '#8e1016', scarpe: '#050505', pelle: '#9c6b52', iride: '#a3201a', vene: 0.8, capo: 'bombetta', capelli: '#0b0b0b' },
  { nome: 'il secco', st: 1.04, sp: 0.9, pa: 0, ma: 1.25, cu: 0.4, mn: 1.02, abito: '#0b0d18', gilet: '#0c0e18', camicia: '#e9e5dc', fiocco: '#060606', scarpe: '#060606', pelle: '#efd1bf', iride: '#3f8a52', vene: 0.5, capo: 'calvo', capelli: '#222', fiore: '#a0141c' },
  { nome: 'lo spettinato', st: 0.99, sp: 1.0, pa: 0.2, ma: 1, cu: 0.2, mn: 1, abito: '#19191a', gilet: '#cfc8b8', camicia: '#d9d1bf', fiocco: '#e3dccf', scarpe: '#22160e', pelle: '#c79c84', iride: '#6c3f7a', vene: 0.75, capo: 'arruffati', capelli: '#2d1f14', usura: 1 },
  { nome: 'la signora', st: 0.95, sp: 0.88, pa: 0.1, ma: 1.12, cu: 0.05, mn: 0.92, abito: '#0a0909', gilet: '#0a0909', camicia: '#efe8dc', fiocco: '#0b0b0b', scarpe: '#070505', pelle: '#e8c4ae', iride: '#2f5f8a', vene: 0.45, capo: 'crocchia', capelli: '#1c120c', ciglia: 1.6 },
  { nome: 'il barbuto', st: 1.01, sp: 1.04, pa: 0.5, ma: 0.95, cu: 0.25, mn: 1.06, abito: '#121010', gilet: '#3a0d10', camicia: '#e4ddcc', fiocco: '#0a0a0a', scarpe: '#0a0605', pelle: '#b8866b', iride: '#5c6b2a', vene: 0.65, capo: 'ciuffo', capelli: '#4a3220', fazzoletto: '#e8e2d4' }
];
export var DIRETTORE = { nome: 'il direttore', st: 1.08, sp: 1.02, pa: 0.15, ma: 1.05, cu: 0, mn: 1.08, abito: '#050506', gilet: '#ece7dc', camicia: '#f2efe8', fiocco: '#f2efe8', scarpe: '#020202', pelle: '#e2b8a0', iride: '#b0201a', vene: 1.2, capo: 'criniera', capelli: '#d9d4ca', ciglia: 1.3, direttore: 1 };

/* ---------------- la bozza: vertici, colori, pesi ---------------- */
function Bozza() { this.p = []; this.c = []; this.r = []; this.si = []; this.sw = []; this.uv = []; this.ia = []; this.ib = []; this.n = 0; this.occhio = false; }
// pesi: [[osso, w], ...] (fino a 4)
Bozza.prototype.v = function (x, y, z, col, rugo, pelle, pesi, u, vv) {
  this.p.push(x, y, z); this.c.push(col[0], col[1], col[2]); this.r.push(rugo, pelle);
  var s = [0, 0, 0, 0], w = [0, 0, 0, 0], tot = 0;
  for (var k = 0; k < pesi.length && k < 4; k++) { s[k] = pesi[k][0]; w[k] = pesi[k][1]; tot += pesi[k][1]; }
  for (k = 0; k < 4; k++) w[k] /= tot || 1;
  this.si.push(s[0], s[1], s[2], s[3]); this.sw.push(w[0], w[1], w[2], w[3]);
  this.uv.push(u || 0, vv || 0);
  return this.n++;
};
Bozza.prototype.t = function (a, b, c) { (this.occhio ? this.ib : this.ia).push(a, b, c); };
Bozza.prototype.q = function (a, b, c, d) { this.t(a, b, c); this.t(a, c, d); };
// cuce due anelli chiusi di N vertici (a poi b lungo la tangente): le facce guardano fuori
Bozza.prototype.cuci = function (a, b, N, aperto) {
  for (var i = 0; i < N - (aperto ? 1 : 0); i++) { var j = (i + 1) % N; this.q(a + i, a + j, b + j, b + i); }
};
Bozza.prototype.tappo = function (a, N, centro, verso) {   // verso = +1 se il tappo chiude la fine del tubo
  for (var i = 0; i < N; i++) { var j = (i + 1) % N; if (verso > 0) this.t(a + i, a + j, centro); else this.t(a + j, a + i, centro); }
};

var _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
function V(x, y, z) { return new THREE.Vector3(x, y, z); }
function se(c, e) { return Math.sign(c) * Math.pow(Math.abs(c), 2 / e); }   // superellisse

// un anello: centro C, assi X (theta = 0) e Y (theta = 90), raggi rx ry, N lati, esponente e
// col(theta, i) -> [colore, rugo, pelle];  pesi: lista o funzione(theta)
function anello(B, C, X, Y, rx, ry, N, e, col, pesi, off) {
  var a = B.n;
  for (var i = 0; i < N; i++) {
    var th = (i / N) * Math.PI * 2 + (off || 0), cx = se(Math.cos(th), e || 2), sy = se(Math.sin(th), e || 2);
    var x = C.x + X.x * rx * cx + Y.x * ry * sy, y = C.y + X.y * rx * cx + Y.y * ry * sy, z = C.z + X.z * rx * cx + Y.z * ry * sy;
    var k = col(th, i), w = typeof pesi === 'function' ? pesi(th, x, y, z) : pesi;
    B.v(x, y, z, k[0], k[1], k[2], w);
  }
  return a;
}
// i riferimenti di un tubo che segue una spezzata (trasporto parallelo): per ogni punto T, X, Y con X x Y = T
function telai(P, su) {
  var F = [], X = (su || V(0, 0, 1)).clone();
  for (var i = 0; i < P.length; i++) {
    var T = (i === 0 ? _a.subVectors(P[1], P[0]) : i === P.length - 1 ? _a.subVectors(P[i], P[i - 1]) : _a.subVectors(P[i + 1], P[i - 1])).clone().normalize();
    X.addScaledVector(T, -X.dot(T)); if (X.lengthSq() < 1e-8) X.set(1, 0, 0).addScaledVector(T, -T.x); X.normalize();
    var Y = new THREE.Vector3().crossVectors(T, X);   // X x Y = T  ->  Y = T x X
    F.push({ T: T, X: X.clone(), Y: Y });
  }
  return F;
}
// un tubo: punti P, raggi R (o [rx, ry]), pesi per punto, colori
function tubo(B, P, R, N, col, pesi, opz) {
  opz = opz || {};
  var F = telai(P, opz.su), anelli = [];
  for (var i = 0; i < P.length; i++) {
    var r = R[i], rx = r.length ? r[0] : r, ry = r.length ? r[1] : r;
    anelli.push(anello(B, P[i], F[i].X, F[i].Y, rx, ry, N, opz.e || 2, function (th) { return col(th, i); }, typeof pesi === 'function' ? function (th, x, y, z) { return pesi(i, th, x, y, z); } : pesi[i]));
  }
  for (i = 0; i < anelli.length - 1; i++) B.cuci(anelli[i], anelli[i + 1], N);
  if (opz.chiudi0) { var c0 = B.v(P[0].x, P[0].y, P[0].z, col(0, 0)[0], col(0, 0)[1], col(0, 0)[2], typeof pesi === 'function' ? pesi(0, 0, P[0].x, P[0].y, P[0].z) : pesi[0]); B.tappo(anelli[0], N, c0, -1); }
  if (opz.chiudi1) {
    var L = P.length - 1, d = F[L].T, k = opz.chiudi1 === true ? 0 : opz.chiudi1, Pe = P[L].clone().addScaledVector(d, k);
    var c1 = B.v(Pe.x, Pe.y, Pe.z, col(0, L)[0], col(0, L)[1], col(0, L)[2], typeof pesi === 'function' ? pesi(L, 0, Pe.x, Pe.y, Pe.z) : pesi[L]); B.tappo(anelli[L], N, c1, 1);
  }
  return anelli;
}

/* ---------------- lo scheletro ---------------- */
function scheletro(V0) {
  var st = V0.st, cu = V0.cu || 0, sp = V0.sp, inpiedi = !!V0.inpiedi, dz = inpiedi ? 0.43 : 0;
  function Y(y) { return 0.53 + dz + (y - 0.53) * st; }
  var O = [], I = {};
  function o(n, p, padre) { I[n] = O.length; O.push({ n: n, p: p, padre: padre == null ? -1 : I[padre] }); }
  o('radice', V(0, 0, 0));
  o('bacino', V(0, Y(0.53), -0.06));
  o('sp1', V(0, Y(0.63), -0.07 + 0.005 * cu));
  o('sp2', V(0, Y(0.75), -0.07 + 0.015 * cu));
  o('petto', V(0, Y(0.87), -0.065 + 0.035 * cu));
  o('collo', V(0, Y(1.02), -0.05 + 0.065 * cu));
  o('testa', V(0, Y(1.30), -0.03 + 0.085 * cu));
  ['occhio', 'palpS', 'palpI', 'ciglio', 'capelli'].forEach(function (n) { o(n, O[I.testa].p.clone(), 'testa'); });
  o('coda', V(0, Y(0.70), -0.17), 'bacino');
  ['d', 's'].forEach(function (l) {
    var sx = l === 'd' ? -1 : 1, md = V0.mn || 1;
    o('cla_' + l, V(0.035 * sx, Y(0.985), -0.04 + 0.03 * cu), 'petto');
    var S = V(0.19 * sp * sx, Y(0.985), -0.065 + 0.03 * cu);
    o('ome_' + l, S, 'cla_' + l);
    var E = S.clone().add(V(0.015 * sx, -0.285 * st, 0.06)); o('ava_' + l, E, 'ome_' + l);
    var W = E.clone().add(V(0.01 * sx, -0.15 * st, 0.205 * st)); o('man_' + l, W, 'ava_' + l);
    // la mano: avanti lungo l'avambraccio, il palmo verso il basso
    var f = W.clone().sub(E).normalize(), n = V(0, -1, 0).addScaledVector(f, f.y).normalize(), lat = V(0, 0, 0).crossVectors(n, f).normalize();   // lat verso... dipende dal lato
    var dentro = lat.clone().multiplyScalar(lat.x * sx > 0 ? -1 : 1);   // verso il centro del corpo (dove sta il pollice)
    var DITA = { ind: [0.027, 0, [0.043, 0.026, 0.020], 0.0094], med: [0.009, 0.005, [0.047, 0.029, 0.021], 0.0099], anu: [-0.009, 0, [0.044, 0.027, 0.020], 0.0092], mig: [-0.025, -0.009, [0.034, 0.021, 0.018], 0.0081] };
    var nocche = W.clone().addScaledVector(f, 0.088 * md);
    Object.keys(DITA).forEach(function (d) {
      var D = DITA[d], b = nocche.clone().addScaledVector(dentro, D[0] * md).addScaledVector(f, D[1] * md).addScaledVector(n, -0.002);
      o(d + '1_' + l, b, 'man_' + l);
      var b2 = b.clone().addScaledVector(f, D[2][0] * md); o(d + '2_' + l, b2, d + '1_' + l);
      var b3 = b2.clone().addScaledVector(f, D[2][1] * md); o(d + '3_' + l, b3, d + '2_' + l);
    });
    // il pollice: dal polso, in avanti, verso dentro e un po' sotto
    var pd = f.clone().multiplyScalar(0.72).addScaledVector(dentro, 0.62).addScaledVector(n, 0.32).normalize();
    var p1 = W.clone().addScaledVector(f, 0.022 * md).addScaledVector(dentro, 0.02 * md).addScaledVector(n, 0.008);
    o('pol1_' + l, p1, 'man_' + l);
    var p2 = p1.clone().addScaledVector(pd, 0.042 * md); o('pol2_' + l, p2, 'pol1_' + l);
    var p3 = p2.clone().addScaledVector(pd, 0.032 * md); o('pol3_' + l, p3, 'pol2_' + l);
    // le gambe
    var Hh = inpiedi ? V(0.095 * sx, 0.93, -0.035) : V(0.095 * sx, 0.505, -0.01);
    var K = inpiedi ? V(0.1 * sx, 0.5, -0.005) : V(0.105 * sx, 0.5, 0.43);
    var A = inpiedi ? V(0.105 * sx, 0.085, -0.03) : V(0.11 * sx, 0.088, 0.47);
    var Tt = inpiedi ? V(0.115 * sx, 0.028, 0.12) : V(0.118 * sx, 0.028, 0.62);
    o('cos_' + l, Hh, 'bacino'); o('tib_' + l, K, 'cos_' + l); o('pie_' + l, A, 'tib_' + l); o('pun_' + l, A.clone().lerp(Tt, 0.72), 'pie_' + l);
    O[I['pun_' + l]].punta = Tt;
  });
  return { O: O, I: I };
}

/* ---------------- la trama: colori con l'usura ---------------- */
function usura(c, x, y, z, k) {   // macchie e lisi, stabili (dal punto)
  var n = Math.sin(x * 41.3 + y * 17.1) * Math.sin(y * 29.7 - z * 23.3) * Math.sin(z * 37.1 + x * 13.9);
  var q = 1 + k * (0.12 * n - 0.04);
  return [c[0] * q, c[1] * q, c[2] * q];
}

/* ======================= IL CORPO ======================= */
export function costruisci(V0, q) {
  q = q == null ? 1 : q;
  var S = scheletro(V0), O = S.O, I = S.I, P = function (n) { return O[I[n]].p; };
  var B = new Bozza(), hi = q > 0.5;
  var ABITO = hex(V0.abito), RASO = mixC(hex(V0.abito), [0.02, 0.02, 0.025], 0.4), GILET = hex(V0.gilet), CAMICIA = hex(V0.camicia), FIOCCO = hex(V0.fiocco);
  var SCARPE = hex(V0.scarpe), PELLE = hex(V0.pelle), CAPELLI = hex(V0.capelli), SUOLA = [0.035, 0.022, 0.015];
  var CARNE = mixC(PELLE, [0.42, 0.06, 0.05], 0.38), UNGHIA = mixC(PELLE, [0.95, 0.8, 0.78], 0.55);
  var us = V0.usura ? 2.2 : 1, ma = V0.ma || 1, pa = V0.pa || 0, st = V0.st, dz = V0.inpiedi ? 0.43 : 0;
  function Y(y) { return 0.53 + dz + (y - 0.53) * st; }
  function w1(n) { return [[I[n], 1]]; }
  function w2(a, b, k) { return [[I[a], 1 - k], [I[b], k]]; }

  /* ---- il busto: anelli dal sedere al collo, il frac aperto davanti sul gilet e la camicia ---- */
  var NB = hi ? 36 : 16, RIGHE = [
    // y, mezza larghezza, mezza profondita', centro z, esponente
    [0.455, 0.150, 0.110, -0.035, 2.4], [0.50, 0.170, 0.128, -0.04, 2.4], [0.56, 0.165, 0.122, -0.045, 2.3], [0.63, 0.152, 0.113, -0.05, 2.2],
    [0.70, 0.148, 0.106, -0.055, 2.2], [0.77, 0.158, 0.108, -0.058, 2.3], [0.84, 0.172, 0.112, -0.058, 2.4], [0.90, 0.186, 0.106, -0.056, 2.6],
    [0.945, 0.198, 0.096, -0.054, 2.9], [0.985, 0.188, 0.083, -0.052, 2.8], [1.012, 0.135, 0.072, -0.05, 2.4], [1.03, 0.075, 0.06, -0.048, 2.1]
  ];
  var ossaB = [['bacino', 0.53], ['sp1', 0.63], ['sp2', 0.75], ['petto', 0.87], ['collo', 1.02]];
  function pesoBusto(y, x) {
    var yy = 0.53 + (y - 0.53 - dz) / st, r = [];
    if (yy <= ossaB[0][1]) r = w1('bacino');
    else if (yy >= 0.97) r = w2('petto', 'collo', liscio(0.99, 1.04, yy) * 0.5);
    else for (var k = 0; k < ossaB.length - 1; k++) if (yy >= ossaB[k][1] && yy < ossaB[k + 1][1]) { r = w2(ossaB[k][0], ossaB[k + 1][0], (yy - ossaB[k][1]) / (ossaB[k + 1][1] - ossaB[k][1])); break; }
    if (!r.length) r = w1('petto');
    var ks = liscio(0.86, 0.97, yy) * liscio(0.09, 0.17, Math.abs(x)) * 0.65;   // le spalle seguono la clavicola
    if (ks > 0) { r = r.map(function (p) { return [p[0], p[1] * (1 - ks)]; }); r.push([I[x < 0 ? 'cla_d' : 'cla_s'], ks]); }
    return r;
  }
  function apertura(yy) { return yy > 0.985 ? 0.7 : yy > 0.86 ? mix(0.42, 0.7, (yy - 0.86) / 0.125) : yy > 0.66 ? mix(0.30, 0.42, (yy - 0.66) / 0.2) : 0; }
  var anB = [];
  RIGHE.forEach(function (R, ri) {
    var yy = R[0], y = Y(yy), cu = V0.cu || 0, zc = R[3] + cu * 0.04 * liscio(0.7, 1.0, yy) - (yy > 0.9 ? cu * 0.01 : 0);
    var w = R[1] * (yy > 0.8 ? V0.sp : 1) * (yy < 0.8 ? mix(1, 0.92, (ma - 1) * 3) : 1), d = R[2] + pa * 0.05 * Math.exp(-Math.pow((yy - 0.66) / 0.09, 2)) * (1 + 0.2 * Math.sin(yy * 9));
    if (ma > 1) d *= mix(1, 0.93, (ma - 1) * 3);
    var zf = zc + pa * 0.025 * Math.exp(-Math.pow((yy - 0.66) / 0.1, 2));   // la pancia spinge avanti
    anB.push(anello(B, V(0, y, zf), V(0, 0, 1), V(1, 0, 0), d, w, NB, R[4], function (th) {
      var a = Math.atan2(Math.sin(th), Math.cos(th)), A = Math.abs(a), op = apertura(yy), x = Math.sin(th) * w, z = Math.cos(th) * d;
      if (A < op && yy > 0.66) {
        if (yy > 0.875) return [usura(CAMICIA, x, y, z, 0.3), 0.55, 0];
        if (A < 0.035 && Math.abs(((yy - 0.66) * 30) % 1 - 0.5) < 0.18) return [[0.6, 0.55, 0.45], 0.3, 0];   // i bottoni
        return [usura(GILET, x, y, z, 0.6 * us), 0.62, 0];
      }
      if (A < op + 0.16 && yy > 0.7) return [RASO, 0.32, 0];   // il revers di raso
      return [usura(ABITO, x, y, z, us), 0.78, 0];
    }, function (th, x, y) { return pesoBusto(y, x); }));
  });
  for (var i = 0; i < anB.length - 1; i++) B.cuci(anB[i], anB[i + 1], NB);
  var fondo = B.v(0, Y(0.45), -0.04, ABITO, 0.8, 0, w1('bacino')); B.tappo(anB[0], NB, fondo, -1);
  var cima = B.v(0, Y(1.035), -0.048, ABITO, 0.8, 0, w1('collo')); B.tappo(anB[anB.length - 1], NB, cima, 1);

  /* ---- le falde del frac: due code che scendono dietro (seduto: oltre il bordo della sedia) ---- */
  [-1, 1].forEach(function (sx) {
    var Nf = hi ? 6 : 3, righe = [];
    for (var k = 0; k <= Nf; k++) {
      var u = k / Nf, yy = mix(0.72, V0.inpiedi ? 0.3 : 0.28, u), y = Y(0.72) - (0.72 - yy) * (V0.inpiedi ? 1 : 1), z0 = -0.155 - u * (V0.inpiedi ? 0.03 : 0.12);
      if (!V0.inpiedi && yy < 0.46) z0 = -0.27 - (0.46 - yy) * 0.08;
      var x0 = sx * mix(0.03, 0.022, u), x1 = sx * mix(0.15, 0.085, u * u), riga = [];
      for (var j = 0; j <= 2; j++) {
        var x = mix(x0, x1, j / 2), z = z0 - 0.012 * Math.sin(Math.PI * j / 2);
        riga.push(B.v(x, y, z, usura(ABITO, x, y, z, us), 0.8, 0, u < 0.15 ? w1('bacino') : w2('bacino', 'coda', liscio(0.1, 0.6, u))));
      }
      righe.push(riga);
    }
    for (k = 0; k < Nf; k++) for (var j = 0; j < 2; j++) {
      var a = righe[k][j], b = righe[k][j + 1], c = righe[k + 1][j + 1], d = righe[k + 1][j];
      if (sx > 0) { B.q(a, d, c, b); B.q(a, b, c, d); } else { B.q(a, b, c, d); B.q(a, d, c, b); }   // tutte e due le facce
    }
  });

  /* ---- il colletto, il fiocco, gli accessori sul petto ---- */
  var Ccol = V(0, Y(1.035), -0.045 + 0.065 * (V0.cu || 0) * 0.5);
  var colA = anello(B, Ccol, V(0, 0, 1), V(1, 0, 0), 0.062, 0.066, hi ? 20 : 10, 2, function () { return [CAMICIA, 0.5, 0]; }, w1('collo'));
  var colB = anello(B, Ccol.clone().add(V(0, 0.045, 0.004)), V(0, 0, 1), V(1, 0, 0), 0.056, 0.06, hi ? 20 : 10, 2, function () { return [CAMICIA, 0.5, 0]; }, w1('collo'));
  B.cuci(colA, colB, hi ? 20 : 10);
  // le punte del colletto ad ala
  [-1, 1].forEach(function (sx) {
    var a = B.v(sx * 0.012, Ccol.y + 0.03, Ccol.z + 0.064, CAMICIA, 0.5, 0, w1('collo')), b = B.v(sx * 0.04, Ccol.y + 0.04, Ccol.z + 0.055, CAMICIA, 0.5, 0, w1('collo')), c = B.v(sx * 0.03, Ccol.y + 0.012, Ccol.z + 0.068, CAMICIA, 0.5, 0, w1('collo'));
    B.t(a, b, c); B.t(a, c, b);
  });
  // il fiocco: due ali e il nodo
  var Fc = V(0, Ccol.y + 0.012, Ccol.z + 0.07);
  [-1, 1].forEach(function (sx) {
    var Nn = hi ? 8 : 5, ala = [];
    var ce = Fc.clone().add(V(sx * 0.028, 0.0, -0.004));
    for (var k = 0; k < Nn; k++) { var th = k / Nn * Math.PI * 2; ala.push(B.v(ce.x + sx * 0.012 * Math.cos(th), ce.y + 0.017 * Math.sin(th), ce.z + 0.006 * Math.cos(th * 2), FIOCCO, 0.45, 0, w1('collo'))); }
    var nod = B.v(Fc.x, Fc.y, Fc.z + 0.004, FIOCCO, 0.45, 0, w1('collo'));
    for (k = 0; k < Nn; k++) { var j = (k + 1) % Nn; B.t(nod, ala[k], ala[j]); B.t(nod, ala[j], ala[k]); }
  });
  tubo(B, [Fc.clone().add(V(0, 0, -0.002)), Fc.clone().add(V(0, 0, 0.006))], [[0.009, 0.011], [0.009, 0.011]], 6, function () { return [FIOCCO, 0.45, 0]; }, [w1('collo'), w1('collo')], { su: V(1, 0, 0), chiudi1: true });
  if (V0.fazzoletto) {   // il fazzoletto nel taschino (a sinistra del petto)
    var Fz = V(0.105 * V0.sp, Y(0.915), -0.056 + 0.106 * 0.92), K = hex(V0.fazzoletto);
    var f1 = B.v(Fz.x - 0.025, Fz.y, Fz.z, K, 0.7, 0, w1('petto')), f2 = B.v(Fz.x + 0.022, Fz.y, Fz.z - 0.006, K, 0.7, 0, w1('petto')), f3 = B.v(Fz.x - 0.006, Fz.y + 0.04, Fz.z + 0.004, K, 0.7, 0, w1('petto')), f4 = B.v(Fz.x + 0.012, Fz.y + 0.03, Fz.z, K, 0.7, 0, w1('petto'));
    B.t(f1, f2, f3); B.t(f1, f3, f2); B.t(f2, f4, f3); B.t(f2, f3, f4);
  }
  if (V0.fiore) {   // il garofano all'occhiello
    var Fo = V(0.075 * V0.sp, Y(0.95), -0.054 + 0.1), K2 = hex(V0.fiore);
    tubo(B, [Fo, Fo.clone().add(V(0.004, 0.004, 0.016))], [0.012, 0.016], 7, function () { return [K2, 0.7, 0]; }, [w1('petto'), w1('petto')], { chiudi1: true });
  }

  /* ---- il collo: il muscolo che regge l'occhio ---- */
  var R = 0.155, Tc = P('testa'), Cb = P('collo');
  var NC = hi ? 14 : 8, colli = [];
  for (var k = 0; k <= 6; k++) {
    var u = k / 6, pp = Cb.clone().lerp(Tc, u * 0.72); pp.z += -0.012 * Math.sin(u * Math.PI);
    var rr = mix(0.046, 0.04, Math.sin(u * Math.PI / 1.3)) + liscio(0.6, 1, u) * 0.06;
    colli.push(pp); colli[k].rr = rr;
  }
  tubo(B, colli, colli.map(function (p) { return [p.rr * 1.05, p.rr]; }), NC, function (th, i2) {
    var tendine = Math.pow(Math.abs(Math.cos(th * 2 + 0.4)), 8) * 0.25;   // i tendini
    return [mixC(CARNE, PELLE, 0.3 + tendine), 0.5, 1];
  }, function (i2) { var u = i2 / 6; return u < 0.5 ? w1('collo') : w2('collo', 'testa', liscio(0.45, 0.9, u)); }, { su: V(0, 0, 1) });

  /* ---- le braccia (manica, polsino) ---- */
  var MANI = {};
  ['d', 's'].forEach(function (l) {
    var sx = l === 'd' ? -1 : 1, Sh = P('ome_' + l), E = P('ava_' + l), W = P('man_' + l), md = V0.mn || 1;
    var S0 = Sh.clone().add(V(-sx * 0.05, 0.01, 0));
    var pts = [S0, Sh.clone().lerp(S0, 0.4)], rad = [0.058, 0.06], pes = [w2('cla_' + l, 'ome_' + l, 0.5), w2('cla_' + l, 'ome_' + l, 0.8)];
    var NU = hi ? 7 : 3, NF = hi ? 7 : 3;
    for (var k = 0; k <= NU; k++) { var u = k / NU; pts.push(Sh.clone().lerp(E, u)); rad.push(mix(0.058, 0.044, u) * (V0.ma > 1.1 ? 0.92 : 1) * (1 + 0.08 * Math.sin(u * Math.PI))); pes.push(u < 0.75 ? w1('ome_' + l) : w2('ome_' + l, 'ava_' + l, (u - 0.75) / 0.5)); }
    for (k = 1; k <= NF; k++) { var u2 = k / NF; pts.push(E.clone().lerp(W, u2 * 0.92)); rad.push(mix(0.044, 0.039, u2) * (1 + 0.1 * Math.sin(u2 * Math.PI * 0.8))); pes.push(u2 < 0.25 ? w2('ome_' + l, 'ava_' + l, 0.5 + u2 * 2) : u2 > 0.8 ? w2('ava_' + l, 'man_' + l, (u2 - 0.8) * 1.2) : w1('ava_' + l)); }
    tubo(B, pts, rad, hi ? 14 : 7, function (th, i2) { return [usura(ABITO, pts[i2].x, pts[i2].y, pts[i2].z + th * 0.01, us), 0.78, 0]; }, pes, { su: V(0, 0, 1) });
    // il polsino bianco, un dito fuori dalla manica
    var f = W.clone().sub(E).normalize();
    tubo(B, [W.clone().addScaledVector(f, -0.03), W.clone().addScaledVector(f, 0.004)], [0.034, 0.033], hi ? 12 : 6, function () { return [CAMICIA, 0.5, 0]; }, [w2('ava_' + l, 'man_' + l, 0.3), w2('ava_' + l, 'man_' + l, 0.85)], { su: V(0, 1, 0) });
    MANI[l] = mano(B, l, I, O, V0, md, PELLE, UNGHIA, hi);
  });

  /* ---- le gambe e le scarpe ---- */
  ['d', 's'].forEach(function (l) {
    var sx = l === 'd' ? -1 : 1, Hh = P('cos_' + l), K = P('tib_' + l), A = P('pie_' + l), Tt = O[I['pun_' + l]].punta;
    var pts = [], rad = [], pes = [], NT = hi ? 7 : 3, NS = hi ? 7 : 3, fil = V0.ma > 1.1 ? 0.88 : V0.pa > 0.6 ? 1.1 : 1;
    var H0 = Hh.clone().add(V(-sx * 0.02, 0.03, -0.03));
    pts.push(H0); rad.push(0.085 * fil); pes.push(w2('bacino', 'cos_' + l, 0.5));
    for (var k = 0; k <= NT; k++) { var u = k / NT; pts.push(Hh.clone().lerp(K, u)); rad.push(mix(0.082, 0.056, u) * fil); pes.push(u < 0.15 ? w2('bacino', 'cos_' + l, 0.6 + u * 2.6) : u > 0.8 ? w2('cos_' + l, 'tib_' + l, (u - 0.8) * 2.5) : w1('cos_' + l)); }
    for (k = 1; k <= NS; k++) { var u2 = k / NS; pts.push(K.clone().lerp(A, u2 * 0.96)); rad.push(mix(0.056, 0.047, u2) * (1 + 0.12 * Math.sin(u2 * Math.PI * 0.9)) * fil); pes.push(u2 < 0.2 ? w2('cos_' + l, 'tib_' + l, 0.5 + u2 * 2.5) : w1('tib_' + l)); }
    tubo(B, pts, rad, hi ? 14 : 7, function (th) {
      var fuori = Math.cos(th) * sx;   // la banda di raso sul lato esterno dei pantaloni
      return Math.abs(th - (sx > 0 ? Math.PI / 2 : Math.PI * 1.5)) < 0.18 ? [RASO, 0.3, 0] : [ABITO, 0.8, 0];
    }, pes, { su: V(sx, 0, 0) });
    // la scarpa: dal tallone alla punta, la suola piatta sul pavimento
    var avanti = V(Tt.x - A.x, 0, Tt.z - A.z).normalize(), lato = V(0, 0, 0).crossVectors(avanti, V(0, 1, 0));
    var prof = [[-0.075, 0.034, 0.085, 0.5], [-0.05, 0.04, 0.10, 0.7], [-0.01, 0.043, 0.098, 0.9], [0.04, 0.045, 0.082, 1], [0.08, 0.048, 0.068, 1], [0.12, 0.046, 0.055, 1], [0.15, 0.04, 0.045, 1], [0.172, 0.028, 0.034, 1], [0.185, 0.012, 0.02, 1]];
    var base = V(A.x, 0, A.z), NSc = hi ? 14 : 8, an = [];
    prof.forEach(function (pr, j) {
      var C = base.clone().addScaledVector(avanti, pr[0]); C.y = pr[2] / 2 + 0.004;
      var ww = pr[1], wpes = pr[0] < 0.05 ? w1('pie_' + l) : pr[0] < 0.1 ? w2('pie_' + l, 'pun_' + l, (pr[0] - 0.05) / 0.05) : w1('pun_' + l);
      an.push(anello(B, C, V(0, 1, 0), lato.clone().multiplyScalar(-1), pr[2] / 2, ww, NSc, 3.2, function (th) {
        var yv = Math.sin(-th) < -0.7 ? 1 : 0, giu = Math.cos(th) < -0.82;
        return giu ? [SUOLA, 0.6, 0] : [SCARPE, 0.18, 0];
      }, wpes));
    });
    for (k = 0; k < an.length - 1; k++) B.cuci(an[k], an[k + 1], NSc);
    var tc = B.v(base.x - avanti.x * 0.085, 0.045, base.z - avanti.z * 0.085, SCARPE, 0.2, 0, w1('pie_' + l)); B.tappo(an[0], NSc, tc, -1);
    var pc = B.v(base.x + avanti.x * 0.19, 0.012, base.z + avanti.z * 0.19, SCARPE, 0.2, 0, w1('pun_' + l)); B.tappo(an[an.length - 1], NSc, pc, 1);
  });

  /* ---- l'occhio (gruppo 1: il suo materiale) ---- */
  B.occhio = true;
  var NE = hi ? 40 : 18, ME = hi ? 30 : 12, iride = 0.42, base0 = B.n;
  for (var a = 0; a <= ME; a++) {
    var th = a / ME * Math.PI;   // dall'avanti (+z) al dietro
    for (var b = 0; b <= NE; b++) {
      var ph = b / NE * Math.PI * 2, dx = Math.sin(th) * Math.cos(ph), dy = Math.sin(th) * Math.sin(ph), dzz = Math.cos(th);
      var rr2 = R * (1 + (th < iride ? 0.07 * Math.pow(Math.cos(th / iride * Math.PI / 2), 2) : 0));   // la cornea
      var uu = 0.5 + 0.5 * (th / Math.PI) * Math.cos(ph), vv = 0.5 + 0.5 * (th / Math.PI) * Math.sin(ph);
      B.v(Tc.x + dx * rr2, Tc.y + dy * rr2, Tc.z + dzz * rr2, [1, 1, 1], 0.2, 0, w1('occhio'), uu, vv);
    }
  }
  for (a = 0; a < ME; a++) for (b = 0; b < NE; b++) {
    var i0 = base0 + a * (NE + 1) + b, i1 = i0 + 1, i2 = i0 + NE + 1, i3 = i2 + 1;
    B.q(i0, i2, i3, i1);
  }
  B.occhio = false;

  /* ---- le palpebre: due gusci sopra il bulbo, che ruotano sul suo centro (non lo bucano mai) ---- */
  var PALPA = mixC(PELLE, [0.55, 0.2, 0.2], 0.25), BORDO = mixC(PELLE, [0.7, 0.25, 0.25], 0.5);
  function guscio(su) {
    var Nb = hi ? 24 : 10, Na = hi ? 9 : 4, Bm = 1.45, r0 = R * (su ? 1.075 : 1.065), r1 = R * (su ? 1.02 : 1.015), righe = [];
    var osso = su ? 'palpS' : 'palpI';
    for (var j = 0; j <= Nb; j++) {
      var bb = (j / Nb * 2 - 1) * Bm, prof = Math.pow(Math.max(0, Math.cos(bb / Bm * Math.PI / 2)), 0.55);
      var bordo = su ? (0.02 + 0.5 * prof) : -(0.02 + 0.46 * prof);   // il bordo (angolo a) quando e' aperta a riposo
      var fine = su ? 1.25 + 0.2 * prof : -1.05 - 0.15 * prof;   // dove finisce dietro/sotto
      var w = liscio(0.0, 0.55, prof);   // gli angoli restano fermi, il centro segue l'osso
      var col = [], strato;
      for (strato = 0; strato < 2; strato++) {
        for (var k = 0; k <= Na; k++) {
          var aa = mix(bordo, fine, k / Na), rr3 = strato ? r1 : r0;
          if (strato) rr3 = r1 + (r0 - r1) * liscio(0.6, 1, k / Na);   // dietro i due strati si chiudono
          var x = Math.sin(bb) * rr3, y = Math.cos(bb) * Math.sin(aa) * rr3, z = Math.cos(bb) * Math.cos(aa) * rr3;
          var cc = k === 0 ? BORDO : mixC(PALPA, PELLE, k / Na);
          col.push(B.v(Tc.x + x, Tc.y + y, Tc.z + z, usura(cc, x * 3, y * 3, z * 3, 0.5), 0.55, 1, [[I[osso], w], [I.testa, 1 - w]]));
        }
      }
      righe.push(col);
    }
    var nA = Na + 1;
    for (j = 0; j < Nb; j++) {
      var A1 = righe[j], A2 = righe[j + 1];
      for (var k = 0; k < Na; k++) {
        if (su) { B.q(A1[k], A1[k + 1], A2[k + 1], A2[k]); B.q(A1[nA + k], A2[nA + k], A2[nA + k + 1], A1[nA + k + 1]); }
        else { B.q(A1[k], A2[k], A2[k + 1], A1[k + 1]); B.q(A1[nA + k], A1[nA + k + 1], A2[nA + k + 1], A2[nA + k]); }
      }
      // il bordo: chiude i due strati (lo spessore della palpebra)
      if (su) B.q(A1[0], A2[0], A2[nA], A1[nA]); else B.q(A1[0], A1[nA], A2[nA], A2[0]);
    }
    // le ciglia: sul bordo, verso fuori e in avanti
    if (q > 0.5) {
      var cil = (V0.ciglia || 1) * (su ? 0.02 : 0.009);
      for (j = 2; j < Nb - 1; j += 1) {
        var bb2 = (j / Nb * 2 - 1) * Bm, pr2 = Math.pow(Math.max(0, Math.cos(bb2 / Bm * Math.PI / 2)), 0.55); if (pr2 < 0.15) continue;
        var aa2 = su ? (0.02 + 0.5 * pr2) : -(0.02 + 0.46 * pr2), n = V(Math.sin(bb2), Math.cos(bb2) * Math.sin(aa2), Math.cos(bb2) * Math.cos(aa2));
        var e0 = n.clone().multiplyScalar(R * 1.075).add(Tc), e1 = e0.clone().addScaledVector(n, cil).add(V(0, (su ? 1 : -1) * cil * 0.7, 0)), lt = V(Math.cos(bb2), 0, -Math.sin(bb2)).multiplyScalar(0.004);
        var ww = liscio(0, 0.55, pr2), ps = [[I[osso], ww], [I.testa, 1 - ww]];
        var c0 = B.v(e0.x - lt.x, e0.y, e0.z - lt.z, CAPELLI, 0.7, 0, ps), c1 = B.v(e0.x + lt.x, e0.y, e0.z + lt.z, CAPELLI, 0.7, 0, ps), c2 = B.v(e1.x, e1.y, e1.z, CAPELLI, 0.7, 0, ps);
        B.t(c0, c1, c2); B.t(c0, c2, c1);
      }
    }
  }
  guscio(true); guscio(false);
  // il sopracciglio: due ciocche sopra la palpebra
  for (var cc2 = 0; cc2 < (hi ? 3 : 1); cc2++) {
    var pts2 = [];
    for (var k2 = 0; k2 <= 8; k2++) { var bb3 = mix(-0.95, 0.95, k2 / 8), aa3 = 0.88 + 0.05 * cc2 - 0.1 * Math.abs(bb3) * Math.abs(bb3), r4 = R * (1.1 + 0.012 * cc2); pts2.push(V(Tc.x + Math.sin(bb3) * r4, Tc.y + Math.cos(bb3) * Math.sin(aa3) * r4, Tc.z + Math.cos(bb3) * Math.cos(aa3) * r4)); }
    tubo(B, pts2, pts2.map(function (p, k3) { var e2 = Math.sin(k3 / 8 * Math.PI); return [0.006 + 0.006 * e2, 0.004 + 0.004 * e2]; }), 5, function () { return [CAPELLI, 0.85, 0]; }, pts2.map(function () { return w1('ciglio'); }), { su: V(0, 1, 0), chiudi0: true, chiudi1: true });
  }
  // le vene del muscolo dietro il bulbo (una corona di carne dove il collo entra)
  /* ---- sopra il bulbo: capelli, cappello, occhiali ---- */
  capo(B, V0, Tc, R, I, CAPELLI, hi);

  /* ---- la geometria ---- */
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  g.setAttribute('mat', new THREE.Float32BufferAttribute(B.r, 2));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(B.si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(B.sw, 4));
  var idx = B.ia.concat(B.ib);
  g.setIndex(idx);
  g.addGroup(0, B.ia.length, 0); g.addGroup(B.ia.length, B.ib.length, 1);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return { geo: g, ossa: O, I: I, mani: MANI, R: R, tri: idx.length / 3 };
}

/* ---------------- la mano: il palmo e cinque dita, con le unghie ---------------- */
function mano(B, l, I, O, V0, md, PELLE, UNGHIA, hi) {
  var P = function (n) { return O[I[n]].p; }, sx = l === 'd' ? -1 : 1;
  var W = P('man_' + l), E = P('ava_' + l), f = W.clone().sub(E).normalize(), n = V(0, -1, 0).addScaledVector(f, f.y).normalize();
  var lat = new THREE.Vector3().crossVectors(n, f).normalize(), dentro = lat.clone().multiplyScalar(lat.x * sx > 0 ? -1 : 1);
  var su = n.clone().negate();
  // il palmo: da polso alle nocche, piatto (superellisse), il dorso piu' chiaro
  var prof = [[0, 0.026, 0.017], [0.02, 0.031, 0.017], [0.045, 0.037, 0.0155], [0.07, 0.04, 0.0135], [0.086, 0.041, 0.012]];
  var NP = hi ? 14 : 8, an = [];
  prof.forEach(function (pr, j) {
    var C = W.clone().addScaledVector(f, pr[0] * md).addScaledVector(dentro, j === 0 ? 0 : 0.003 * md);
    an.push(anello(B, C, su, dentro, pr[2] * md, pr[1] * md, NP, 2.8, function (th) { return [mixC(PELLE, [0.6, 0.3, 0.25], Math.cos(th) < -0.5 ? 0.12 : 0), 0.5, 1]; }, j === 0 ? [[I['man_' + l], 0.6], [I['ava_' + l], 0.4]] : [[I['man_' + l], 1]]));
  });
  for (var k = 0; k < an.length - 1; k++) B.cuci(an[k], an[k + 1], NP);
  var cc = W.clone().addScaledVector(f, 0.092 * md); B.tappo(an[an.length - 1], NP, B.v(cc.x, cc.y, cc.z, PELLE, 0.5, 1, [[I['man_' + l], 1]]), 1);
  var cw = W.clone().addScaledVector(f, -0.004); B.tappo(an[0], NP, B.v(cw.x, cw.y, cw.z, PELLE, 0.5, 1, [[I['man_' + l], 1]]), -1);
  // le dita
  var RAGGI = { ind: 0.0094, med: 0.0099, anu: 0.0092, mig: 0.0081, pol: 0.0115 };
  ['pol', 'ind', 'med', 'anu', 'mig'].forEach(function (d) {
    var a = P(d + '1_' + l), b = P(d + '2_' + l), c = P(d + '3_' + l), dir = c.clone().sub(b).normalize(), L3 = (d === 'pol' ? 0.026 : d === 'mig' ? 0.018 : 0.021) * md, e = c.clone().addScaledVector(dir, L3);
    var r = RAGGI[d] * md, pts = [], rad = [], pes = [], base = d === 'pol' ? a.clone().addScaledVector(b.clone().sub(a).normalize(), -0.012) : a.clone().addScaledVector(f, -0.012);
    var N1 = hi ? 3 : 1;
    pts.push(base); rad.push(r * 1.15); pes.push([[I['man_' + l], 1]]);
    [[a, b, d + '1_' + l, d + '2_' + l], [b, c, d + '2_' + l, d + '3_' + l]].forEach(function (s, si) {
      for (var k2 = 0; k2 <= N1; k2++) {
        var u = k2 / N1; if (si && !k2) continue;
        pts.push(s[0].clone().lerp(s[1], u)); rad.push(r * (si ? 0.93 : 1.02) * (1 - 0.06 * Math.sin(u * Math.PI)));
        pes.push(u < 0.25 ? [[I[s[2]], 0.5 + u * 2], [I[si ? s[2].replace('2_', '1_') : 'man_' + l], 0.5 - u * 2]] : u > 0.75 ? [[I[s[2]], 1 - (u - 0.75) * 2], [I[s[3]], (u - 0.75) * 2]] : [[I[s[2]], 1]]);
      }
    });
    for (var k3 = 1; k3 <= (hi ? 3 : 1); k3++) { var u3 = k3 / (hi ? 3 : 1); pts.push(c.clone().lerp(e, u3)); rad.push(r * 0.86 * (1 - 0.05 * u3)); pes.push([[I[d + '3_' + l], 1]]); }
    tubo(B, pts, rad, hi ? 8 : 4, function (th, i2) {
      var punta = i2 >= pts.length - 2, dorso = Math.cos(th) > 0.55;
      return punta && dorso ? [UNGHIA, 0.22, 1] : [PELLE, 0.5, 1];
    }, pes, { su: d === 'pol' ? dentro.clone().cross(dir).normalize().negate() : su, chiudi1: r * 0.85 });
  });
  // gli assi: curl delle dita (verso il palmo) e del pollice, nel riferimento di riposo
  var piega = new THREE.Vector3().crossVectors(f, n).normalize();   // ruotando di +angolo attorno a questo, f va verso n
  var pd = P('pol3_' + l).clone().sub(P('pol2_' + l)).normalize();
  var piegaP = new THREE.Vector3().crossVectors(pd, n.clone().addScaledVector(dentro, -0.7).normalize()).normalize();
  return { f: f, n: n, dentro: dentro, piega: piega, piegaP: piegaP };
}

/* ---------------- sopra la testa ---------------- */
function capo(B, V0, Tc, R, I, CAP, hi) {
  var k = V0.capo, rng = 0;
  function rnd() { rng++; return seme(rng * 3.71 + (V0.st * 100)); }
  function ciocca(a, b, len, curva, r, osso) {   // da un punto sul bulbo (angoli a dall'avanti verso su, b di lato), verso fuori e giu'
    var n = V(Math.sin(b), Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a)), p = n.clone().multiplyScalar(R * 1.0).add(Tc), pts = [p.clone()];
    var d = n.clone(), seg = hi ? 5 : 3;
    for (var j = 1; j <= seg; j++) { d.y -= curva / seg; d.z -= 0.25 / seg; d.normalize(); p = p.clone().addScaledVector(d, len / seg); pts.push(p); }
    var ww = function (j2) { return j2 === 0 ? [[I.testa, 1]] : [[I.testa, 1 - j2 / seg * 0.8], [I[osso || 'capelli'], j2 / seg * 0.8]]; };
    tubo(B, pts, pts.map(function (q2, j3) { return r * (1 - j3 / (seg + 1)); }), hi ? 5 : 3, function () { return [CAP, 0.75, 0]; }, pts.map(function (q2, j4) { return ww(j4); }), { su: V(1, 0, 0), chiudi1: true });
  }
  if (k === 'radi') for (var i = 0; i < (hi ? 9 : 4); i++) ciocca(1.4 + rnd() * 0.5, (rnd() - 0.5) * 1.6, 0.06 + rnd() * 0.05, 0.9, 0.0045);
  if (k === 'bianchi') { for (i = 0; i < (hi ? 16 : 6); i++) { var bb = (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.5); ciocca(0.6 + rnd() * 1.2, bb, 0.06 + rnd() * 0.06, 1.4, 0.006); } }
  if (k === 'ciuffo') for (i = 0; i < (hi ? 14 : 6); i++) ciocca(0.95 + rnd() * 0.4, (rnd() - 0.5) * 0.9, 0.09 + rnd() * 0.05, 1.5, 0.008);
  if (k === 'arruffati') for (i = 0; i < (hi ? 22 : 8); i++) ciocca(0.7 + rnd() * 1.6, (rnd() - 0.5) * 2.4, 0.07 + rnd() * 0.08, (rnd() - 0.3) * 2.2, 0.006);
  if (k === 'criniera') for (i = 0; i < (hi ? 34 : 12); i++) ciocca(0.9 + rnd() * 1.7, (rnd() - 0.5) * 2.6, 0.12 + rnd() * 0.12, 1.2 + rnd(), 0.0075);
  if (k === 'crocchia') {
    for (i = 0; i < (hi ? 16 : 6); i++) ciocca(1.0 + rnd() * 0.9, (rnd() - 0.5) * 1.8, 0.05 + rnd() * 0.03, 2.2, 0.009);
    var cr = V(Tc.x, Tc.y + R * 0.75, Tc.z - R * 0.8), pts = [cr.clone().add(V(0, -0.03, 0.02)), cr, cr.clone().add(V(0, 0.03, -0.02))];
    tubo(B, pts, [0.03, 0.05, 0.03], hi ? 10 : 6, function () { return [CAP, 0.7, 0]; }, pts.map(function () { return [[I.testa, 1]]; }), { chiudi0: true, chiudi1: true });
  }
  if (k === 'bombetta') {   // la bombetta: la cupola e la tesa
    var pts2 = [], rr = [];
    for (i = 0; i <= 6; i++) { var u = i / 6; pts2.push(V(Tc.x, Tc.y + R * 0.78 + u * 0.11, Tc.z - 0.01)); rr.push(i === 0 ? 0.13 : 0.115 * Math.sqrt(Math.max(0.02, 1 - Math.pow(u, 2.5)))); }
    tubo(B, pts2, rr, hi ? 18 : 10, function (th, j) { return [j < 2 ? [0.06, 0.012, 0.01] : [0.025, 0.023, 0.022], 0.6, 0]; }, pts2.map(function () { return [[I.testa, 1]]; }), { su: V(0, 0, 1), chiudi1: true });
    var t0 = [V(Tc.x, Tc.y + R * 0.76, Tc.z - 0.01), V(Tc.x, Tc.y + R * 0.79, Tc.z - 0.01)];
    tubo(B, t0, [0.2, 0.2], hi ? 20 : 10, function () { return [[0.02, 0.019, 0.018], 0.6, 0]; }, [[[I.testa, 1]], [[I.testa, 1]]], { su: V(0, 0, 1), e: 2, chiudi0: true, chiudi1: true });
  }
  if (V0.monocolo || V0.occhiali) {   // la lente davanti all'occhio (un anello d'oro), col filo
    var C = V(Tc.x + (V0.monocolo ? 0.01 : 0), Tc.y - 0.005, Tc.z + R * 1.16), pts3 = [], N = hi ? 20 : 10, rL = V0.monocolo ? 0.072 : 0.095;
    for (i = 0; i <= N; i++) { var th = i / N * Math.PI * 2; pts3.push(V(C.x + Math.cos(th) * rL, C.y + Math.sin(th) * rL, C.z - 0.02 * (1 - Math.cos(th * 2)) * 0.2)); }
    tubo(B, pts3, pts3.map(function () { return 0.0045; }), 5, function () { return [[0.75, 0.5, 0.18], 0.25, 0]; }, pts3.map(function () { return [[I.testa, 1]]; }), { su: V(0, 0, 1) });
    if (V0.occhiali) [-1, 1].forEach(function (s) { var a = V(C.x + s * rL, C.y, C.z), b = V(C.x + s * R * 1.05, C.y + 0.01, Tc.z); tubo(B, [a, b, b.clone().add(V(0, -0.02, -0.06))], [0.004, 0.004, 0.003], 4, function () { return [[0.75, 0.5, 0.18], 0.25, 0]; }, [[[I.testa, 1]], [[I.testa, 1]], [[I.testa, 1]]], { su: V(0, 1, 0) }); });
    else { var c0 = V(C.x - rL, C.y - 0.02, C.z), pts4 = [c0]; for (i = 1; i <= 5; i++) pts4.push(c0.clone().add(V(-0.02 * i, -0.06 * i + 0.006 * i * i, -0.03 * i))); tubo(B, pts4, pts4.map(function () { return 0.0018; }), 3, function () { return [[0.75, 0.5, 0.18], 0.3, 0]; }, pts4.map(function (p, j) { return j < 2 ? [[I.testa, 1]] : [[I.petto, 1]]; }), { su: V(0, 0, 1) }); }
  }
}

/* ---------------- la trama dell'occhio: sclera venata, iride a fibre, pupilla (una per variante) ---------------- */
export function texOcchio(irideHex, vene, sem) {
  var S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  var x = c.getContext('2d'), cx = S / 2, rnd = (function () { var k = 0; return function () { k++; return seme(k * 1.13 + sem * 7.7); }; })();
  // la sclera: avorio, piu' rosata e sporca verso dietro (verso il bordo del cerchio)
  var g = x.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0, '#f4efe6'); g.addColorStop(0.45, '#ede3d6'); g.addColorStop(0.75, '#d9b7a8'); g.addColorStop(1, '#a5524a');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // le vene: dal dietro verso l'iride, si diramano e si assottigliano
  function vena(a, r0, w, n) {
    var r = r0, an = a;
    x.beginPath(); x.moveTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r);
    while (r > S * 0.13 && w > 0.25) {
      r -= 4 + rnd() * 6; an += (rnd() - 0.5) * 0.18;
      x.lineTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r);
      if (rnd() < 0.08 && n < 3) { x.strokeStyle = 'rgba(150,20,22,' + (0.35 + 0.4 * rnd()) + ')'; x.lineWidth = w; x.stroke(); vena(an + (rnd() - 0.5) * 0.6, r, w * 0.6, n + 1); x.beginPath(); x.moveTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r); }
      w *= 0.985;
    }
    x.strokeStyle = 'rgba(160,22,24,' + (0.4 + 0.3 * rnd()) + ')'; x.lineWidth = w; x.lineCap = 'round'; x.stroke();
  }
  for (var i = 0; i < 26 * vene; i++) vena(rnd() * Math.PI * 2, S * 0.5, 1.2 + rnd() * 2.6, 0);
  // l'iride: a fibre radiali, l'anello del limbo scuro, il collaretto chiaro intorno alla pupilla
  var ri = S * 0.5 * (0.42 / Math.PI) * 1.02, col = new THREE.Color(irideHex);
  var cs = function (k, a) { var c2 = col.clone().multiplyScalar(k); return 'rgba(' + Math.round(255 * Math.min(1, c2.r)) + ',' + Math.round(255 * Math.min(1, c2.g)) + ',' + Math.round(255 * Math.min(1, c2.b)) + ',' + a + ')'; };
  var gi = x.createRadialGradient(cx, cx, ri * 0.25, cx, cx, ri);
  gi.addColorStop(0, cs(1.5, 1)); gi.addColorStop(0.45, cs(1.1, 1)); gi.addColorStop(0.85, cs(0.7, 1)); gi.addColorStop(1, cs(0.25, 1));
  x.fillStyle = gi; x.beginPath(); x.arc(cx, cx, ri, 0, 7); x.fill();
  for (i = 0; i < 260; i++) {
    var a = rnd() * Math.PI * 2, r1 = ri * (0.3 + rnd() * 0.15), r2 = ri * (0.75 + rnd() * 0.25);
    x.strokeStyle = rnd() < 0.5 ? cs(1.8, 0.35) : cs(0.35, 0.4); x.lineWidth = 0.6 + rnd() * 1.4;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1); x.quadraticCurveTo(cx + Math.cos(a + 0.1) * (r1 + r2) / 2, cx + Math.sin(a + 0.1) * (r1 + r2) / 2, cx + Math.cos(a) * r2, cx + Math.sin(a) * r2); x.stroke();
  }
  x.strokeStyle = 'rgba(10,6,4,.75)'; x.lineWidth = ri * 0.1; x.beginPath(); x.arc(cx, cx, ri * 0.96, 0, 7); x.stroke();
  x.strokeStyle = cs(2, 0.5); x.lineWidth = ri * 0.06; x.beginPath(); for (i = 0; i <= 40; i++) { var a2 = i / 40 * Math.PI * 2, rr = ri * (0.44 + 0.03 * Math.sin(a2 * 7)); x.lineTo(cx + Math.cos(a2) * rr, cx + Math.sin(a2) * rr); } x.stroke();
  // la pupilla
  var gp = x.createRadialGradient(cx, cx, 0, cx, cx, ri * 0.38); gp.addColorStop(0, '#000'); gp.addColorStop(0.85, '#030202'); gp.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gp; x.beginPath(); x.arc(cx, cx, ri * 0.38, 0, 7); x.fill();
  // il bianco attorno all'iride piu' umido, un'ombra sotto
  return c;
}
