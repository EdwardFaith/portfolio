/* ============================================================
   GLI ARCHI — violino, viola, violoncello, contrabbasso e i loro archetti, fatti in codice:
   la cassa bombata con le fasce e il filetto, le effe, il manico, la tastiera d'ebano, il ponticello,
   la cordiera, le quattro corde (si vedono), il cavigliere coi piroli e il riccio; l'archetto con la
   bacchetta incurvata, il crine teso, il nasetto e la punta.
   Ogni strumento sa dove stanno le sue corde: il ponticello, il capotasto, il punto dove l'arco
   le tocca, la tastiera sotto le dita (servono alle mani).

   Il riferimento dello strumento (come in sala.json): l'origine al bottone in fondo, +y verso il
   riccio, +z fuori dalla tavola armonica.
   ============================================================ */
import * as THREE from 'three';

function hex(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
function mixC(a, b, q) { return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; }
function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };

function Bozza() { this.p = []; this.c = []; this.m = []; this.i = []; this.n = 0; }
Bozza.prototype.v = function (x, y, z, col, rugo, met) { this.p.push(x, y, z); this.c.push(col[0], col[1], col[2]); this.m.push(rugo, met || 0); return this.n++; };
Bozza.prototype.t = function (a, b, c) { this.i.push(a, b, c); };
Bozza.prototype.q = function (a, b, c, d) { this.t(a, b, c); this.t(a, c, d); };
Bozza.prototype.cuci = function (a, b, N) { for (var i = 0; i < N; i++) { var j = (i + 1) % N; this.q(a + i, a + j, b + j, b + i); } };
Bozza.prototype.tappo = function (a, N, c, s) { for (var i = 0; i < N; i++) { var j = (i + 1) % N; if (s > 0) this.t(a + i, a + j, c); else this.t(a + j, a + i, c); } };
Bozza.prototype.geo = function () {
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
  g.setAttribute('mat', new THREE.Float32BufferAttribute(this.m, 2));
  g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
};
// un tubo lungo una spezzata (anelli di N lati)
function tubo(B, P, R, N, col, rugo, met, chiudi) {
  var X = V(0, 0, 1), an = [];
  for (var i = 0; i < P.length; i++) {
    var T = (i === 0 ? P[1].clone().sub(P[0]) : i === P.length - 1 ? P[i].clone().sub(P[i - 1]) : P[i + 1].clone().sub(P[i - 1])).normalize();
    X.addScaledVector(T, -X.dot(T)); if (X.lengthSq() < 1e-8) { X.set(1, 0, 0); X.addScaledVector(T, -X.dot(T)); } X.normalize();
    var Y = new THREE.Vector3().crossVectors(T, X), r = R[i] != null ? R[i] : R, a = B.n;
    for (var k = 0; k < N; k++) { var th = k / N * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); B.v(P[i].x + (X.x * c + Y.x * s) * r, P[i].y + (X.y * c + Y.y * s) * r, P[i].z + (X.z * c + Y.z * s) * r, typeof col === 'function' ? col(i, th) : col, rugo, met); }
    an.push(a);
  }
  for (i = 0; i < an.length - 1; i++) B.cuci(an[i], an[i + 1], N);
  if (chiudi) { var e = P[P.length - 1], c1 = B.v(e.x, e.y, e.z, typeof col === 'function' ? col(P.length - 1, 0) : col, rugo, met); B.tappo(an[an.length - 1], N, c1, 1); var s0 = P[0], c0 = B.v(s0.x, s0.y, s0.z, typeof col === 'function' ? col(0, 0) : col, rugo, met); B.tappo(an[0], N, c0, -1); }
  return an;
}
// un parallelepipedo orientato (per piroli, nasetto, punta)
function scatola(B, c, X, Y, Z, col, rugo, met) {
  var v = [];
  for (var k = 0; k < 8; k++) { var p = c.clone().addScaledVector(X, k & 1 ? 1 : -1).addScaledVector(Y, k & 2 ? 1 : -1).addScaledVector(Z, k & 4 ? 1 : -1); v.push(B.v(p.x, p.y, p.z, col, rugo, met)); }
  var F = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  F.forEach(function (f) { B.q(v[f[0]], v[f[1]], v[f[2]], v[f[3]]); });
}

/* ---------------- i quattro della famiglia ---------------- */
// L corpo, h fasce, a bombatura, n manico (al capotasto), pb altezza del ponticello, k le corde, ac il lato delle corde acute (+x o -x)
export var TIPI = {
  violino: { L: 0.356, h: 0.031, a: 0.016, n: 0.13, pb: 0.033, sp: [0.034, 0.0165], cord: 0.0007, ac: 1, vern: '#7a2a0c', punta: 0, arco: 0.745, crine: 0.010 },
  viola: { L: 0.41, h: 0.037, a: 0.018, n: 0.15, pb: 0.037, sp: [0.038, 0.018], cord: 0.0008, ac: 1, vern: '#6a2a10', punta: 0, arco: 0.735, crine: 0.011 },
  violoncello: { L: 0.755, h: 0.12, a: 0.024, n: 0.28, pb: 0.088, sp: [0.05, 0.026], cord: 0.0013, ac: -1, vern: '#5a1e08', punta: 0.38, arco: 0.72, crine: 0.012 },
  contrabbasso: { L: 1.12, h: 0.19, a: 0.03, n: 0.42, pb: 0.15, sp: [0.075, 0.04], cord: 0.0022, ac: -1, vern: '#3e1607', punta: 0.4, arco: 0.70, crine: 0.013, spalle: 1 }
};
// il contorno della cassa: mezza larghezza / lunghezza, alla frazione di lunghezza
var CONT = [[0, 0.02], [0.02, 0.16], [0.06, 0.245], [0.12, 0.282], [0.2, 0.29], [0.28, 0.272], [0.36, 0.215], [0.42, 0.165], [0.47, 0.152], [0.52, 0.158], [0.58, 0.198], [0.66, 0.232], [0.74, 0.238], [0.82, 0.222], [0.9, 0.18], [0.95, 0.125], [0.985, 0.06], [1, 0.02]];
var CONT_BASSO = [[0, 0.02], [0.02, 0.16], [0.06, 0.25], [0.12, 0.29], [0.2, 0.3], [0.3, 0.282], [0.38, 0.23], [0.45, 0.19], [0.52, 0.19], [0.6, 0.215], [0.68, 0.215], [0.76, 0.19], [0.84, 0.15], [0.9, 0.11], [0.95, 0.07], [1, 0.03]];
function larghezza(C, u) {
  for (var i = 0; i < C.length - 1; i++) if (u <= C[i + 1][0]) { var q = (u - C[i][0]) / (C[i + 1][0] - C[i][0]); q = q * q * (3 - 2 * q) * 0.5 + q * 0.5; return C[i][1] + (C[i + 1][1] - C[i][1]) * q; }
  return C[C.length - 1][1];
}

export function strumento(tipo, sem) {
  var T = TIPI[tipo], L = T.L, h = T.h, a = T.a, k = L / 0.356, B = new Bozza(), C = T.spalle ? CONT_BASSO : CONT;
  var VERN = hex(T.vern), VERN2 = mixC(VERN, [0.02, 0.008, 0.003], 0.55), FIL = [0.012, 0.008, 0.006], EBANO = [0.012, 0.011, 0.011], ACERO = [0.75, 0.55, 0.32], CORDA = [0.62, 0.58, 0.52], ORO = [0.55, 0.35, 0.1];
  var sv = (sem || 0) * 0.37;
  function ztop(x, y) {   // la tavola: la bombatura che cala verso i bordi e verso le due estremita'
    var u = y / L, w = larghezza(C, u) * L, e = Math.sin(Math.PI * cl(u, 0, 1)) ;
    return h / 2 + a * Math.pow(Math.max(0, 1 - Math.pow(x / Math.max(w, 1e-4), 2)), 1.4) * Math.pow(e, 0.4);
  }
  /* ---- la cassa ---- */
  var NR = 32, NA = 44, anelli = [];
  for (var i = 0; i <= NA; i++) {
    var u = i / NA, y = u * L, w = larghezza(C, u) * L, an = B.n;
    for (var j = 0; j < NR; j++) {
      var th = j / NR * Math.PI * 2, s = Math.sin(th), c = Math.cos(th);
      var x = w * Math.sign(s) * Math.pow(Math.abs(s), 0.22);
      var zr = Math.sign(c) * (h / 2 * Math.pow(Math.abs(c), 0.3)) + (c > 0 ? 1 : -1) * (ztop(x, y) - h / 2) * Math.pow(Math.abs(c), 0.6);
      var bordo = Math.abs(x) / Math.max(w, 1e-4), col;
      if (Math.abs(c) < 0.35) col = mixC(VERN, VERN2, 0.35);   // le fasce
      else if (bordo > 0.9 && bordo < 0.935) col = FIL;   // il filetto
      else col = mixC(VERN, VERN2, Math.pow(bordo, 3) * 0.8 + 0.08 * Math.sin(y * 160 + sv) * (c < 0 ? 1 : 0.3));   // piu' scura sul bordo; la fiamma dietro
      B.v(x, y, zr, col, 0.3, 0);
    }
    anelli.push(an);
  }
  for (i = 0; i < NA; i++) B.cuci(anelli[i], anelli[i + 1], NR);
  B.tappo(anelli[0], NR, B.v(0, 0, 0, VERN2, 0.3, 0), -1); B.tappo(anelli[NA], NR, B.v(0, L, 0, VERN2, 0.3, 0), 1);
  /* ---- le effe: due strisce scure a S sulla tavola ---- */
  [-1, 1].forEach(function (sx) {
    var pts = [], W0 = 0.0028 * k;
    for (var i2 = 0; i2 <= 16; i2++) {
      var s2 = i2 / 16, yy = L * (0.36 + 0.21 * s2), xx = sx * L * (0.105 + 0.022 * Math.sin((s2 - 0.5) * Math.PI * 1.6) - 0.012 * (s2 - 0.5));
      pts.push([xx, yy]);
    }
    for (i2 = 0; i2 < pts.length - 1; i2++) {
      var p0 = pts[i2], p1 = pts[i2 + 1], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
      var ww = W0 * (i2 === 0 || i2 === pts.length - 2 ? 1.9 : 0.8 + 0.5 * Math.sin(i2 / 15 * Math.PI));
      var a0 = B.v(p0[0] + nx * ww, p0[1] + ny * ww, ztop(p0[0], p0[1]) + 0.0007 * k, [0.004, 0.003, 0.002], 0.9), a1 = B.v(p0[0] - nx * ww, p0[1] - ny * ww, ztop(p0[0], p0[1]) + 0.0007 * k, [0.004, 0.003, 0.002], 0.9);
      var b0 = B.v(p1[0] + nx * ww, p1[1] + ny * ww, ztop(p1[0], p1[1]) + 0.0007 * k, [0.004, 0.003, 0.002], 0.9), b1 = B.v(p1[0] - nx * ww, p1[1] - ny * ww, ztop(p1[0], p1[1]) + 0.0007 * k, [0.004, 0.003, 0.002], 0.9);
      B.q(a1, b1, b0, a0);
    }
  });
  /* ---- le corde: dal ponticello al capotasto ---- */
  var yb = 0.45 * L, zb = ztop(0, yb) + T.pb, yn = L + T.n, zn = h / 2 + a * 0.25 + 0.016 * Math.pow(k, 0.7);
  var CB = [], CN = [], CC = [], arcoR = T.sp[0] * 1.2;
  for (var s3 = 0; s3 < 4; s3++) {
    var f = (s3 - 1.5) / 1.5, xb = f * T.sp[0] / 2 * T.ac, xn = f * T.sp[1] / 2 * T.ac;   // s3 = 0 la piu' grave, 3 la piu' acuta
    var zbb = zb - arcoR + Math.sqrt(arcoR * arcoR - xb * xb);
    CB.push(V(xb, yb, zbb)); CN.push(V(xn, yn, zn));
  }
  function zCorda(s4, y) { var q = (y - yb) / (yn - yb); return CB[s4].z + (CN[s4].z - CB[s4].z) * q; }
  /* ---- il manico, la tastiera ---- */
  var yt = yn - 0.27 * k;   // dove finisce la tastiera sopra la cassa
  var tast = [], NT = 10;
  for (i = 0; i <= NT; i++) {
    var q2 = i / NT, yy2 = yt + (yn - yt) * q2, ww2 = (0.021 + (0.012 - 0.021) * q2) * k * 1.0 + 0.004 * k, zz = (zCorda(1, yy2) + zCorda(2, yy2)) / 2 - (0.0035 + 0.003 * (1 - q2)) * Math.pow(k, 0.6);
    tast.push([yy2, ww2, zz]);
  }
  // la tastiera: sopra curva, sotto piatta
  var tA = [];
  tast.forEach(function (tt) {
    var an2 = B.n;
    for (var j2 = 0; j2 < 12; j2++) { var th2 = j2 / 12 * Math.PI * 2, c2 = Math.cos(th2), s5 = Math.sin(th2); B.v(tt[1] * Math.sign(s5) * Math.pow(Math.abs(s5), 0.3), tt[0], tt[2] + (c2 > 0 ? 0.0015 * k * Math.pow(c2, 0.5) : -0.005 * k * Math.pow(-c2, 0.2)), EBANO, 0.25, 0); }
    tA.push(an2);
  });
  for (i = 0; i < tA.length - 1; i++) B.cuci(tA[i], tA[i + 1], 12);
  B.tappo(tA[0], 12, B.v(0, tast[0][0], tast[0][2], EBANO, 0.25), -1);
  // il manico sotto la tastiera, dal tallone al cavigliere
  var mA = [];
  for (i = 0; i <= 8; i++) {
    var q3 = i / 8, yy3 = L - 0.01 * k + (yn - L + 0.01 * k) * q3, zt = (tast[0][2] + (tast[NT][2] - tast[0][2]) * ((yy3 - yt) / (yn - yt))) - 0.004 * k, ww3 = (0.016 - 0.004 * q3) * k, dd = (q3 < 0.15 ? 0.035 - q3 * 0.08 : 0.022 - 0.003 * q3) * k;
    var an3 = B.n;
    for (var j3 = 0; j3 < 12; j3++) { var th3 = j3 / 12 * Math.PI * 2; B.v(Math.sin(th3) * ww3, yy3, zt - (1 - Math.cos(th3)) * 0.5 * dd, mixC(VERN, VERN2, 0.3), 0.35); }
    mA.push(an3);
  }
  for (i = 0; i < mA.length - 1; i++) B.cuci(mA[i], mA[i + 1], 12);
  // il capotasto
  scatola(B, V(0, yn, zn - 0.002 * k), V(0.012 * k, 0, 0), V(0, 0.0015 * k, 0), V(0, 0, 0.0025 * k), [0.85, 0.82, 0.75], 0.4);
  // il cavigliere: un blocco che sale indietro, coi piroli
  var cy0 = yn, cy1 = yn + 0.075 * k, cz = zn - 0.012 * k;
  var cvA = [];
  for (i = 0; i <= 5; i++) {
    var q4 = i / 5, yy4 = cy0 + (cy1 - cy0) * q4, z4 = cz - 0.012 * k * q4 * q4, an4 = B.n;
    for (var j4 = 0; j4 < 10; j4++) { var th4 = j4 / 10 * Math.PI * 2; B.v(Math.sign(Math.sin(th4)) * Math.pow(Math.abs(Math.sin(th4)), 0.4) * (0.0115 - 0.002 * q4) * k, yy4, z4 + Math.cos(th4) * 0.012 * k, Math.cos(th4) > 0.8 ? [0.02, 0.01, 0.005] : mixC(VERN, VERN2, 0.25), 0.35); }
    cvA.push(an4);
  }
  for (i = 0; i < cvA.length - 1; i++) B.cuci(cvA[i], cvA[i + 1], 10);
  for (var pi = 0; pi < 4; pi++) {
    var py = cy0 + (cy1 - cy0) * (0.2 + 0.22 * pi), pz = cz - 0.004 * k, sx2 = pi % 2 ? 1 : -1;
    tubo(B, [V(-sx2 * 0.012 * k, py, pz), V(sx2 * 0.03 * k, py, pz)], [0.0028 * k, 0.0028 * k], 6, EBANO, 0.3, 0, true);
    scatola(B, V(sx2 * 0.036 * k, py, pz), V(0.006 * k, 0, 0), V(0, 0.009 * k, 0), V(0, 0, 0.0035 * k), EBANO, 0.3);
  }
  // il riccio: una spirale che si avvolge
  var sp = [], r0 = 0.019 * k, rc = [];
  var Cc = V(0, cy1 + 0.012 * k, cz - 0.006 * k);
  for (i = 0; i <= 22; i++) { var ph = -Math.PI * 0.5 + i / 22 * Math.PI * 2.4, r1 = r0 * Math.exp(-0.32 * (ph + Math.PI * 0.5)); sp.push(V(0, Cc.y + Math.cos(ph) * r1 * 0.9, Cc.z - Math.sin(ph) * r1)); rc.push(0.0095 * k * (0.35 + 0.65 * (1 - i / 22))); }
  tubo(B, sp, rc, 10, function (ii, th5) { return mixC(VERN, VERN2, 0.2 + 0.4 * Math.abs(Math.cos(th5))); }, 0.35, 0, true);
  /* ---- il ponticello: una lastra d'acero col dorso ad arco ---- */
  var bw = T.sp[0] * 0.66 + 0.004 * k, bt = 0.002 * k, ytop = zb, contorno = [];
  for (i = 0; i <= 12; i++) { var x5 = -bw + 2 * bw * i / 12; contorno.push([x5, zb - arcoR + Math.sqrt(Math.max(0, arcoR * arcoR - x5 * x5)) + 0.0008 * k]); }
  var piedi = [[bw * 0.95, ztop(bw * 0.8, yb)], [bw * 0.55, ztop(bw * 0.5, yb) + 0.004 * k], [bw * 0.35, ztop(bw * 0.3, yb) + 0.012 * k], [-bw * 0.35, ztop(bw * 0.3, yb) + 0.012 * k], [-bw * 0.55, ztop(bw * 0.5, yb) + 0.004 * k], [-bw * 0.95, ztop(bw * 0.8, yb)]];
  var poli = contorno.concat(piedi), fr = [], rt = [];
  poli.forEach(function (pp) { fr.push(B.v(pp[0], yb - bt, pp[1], ACERO, 0.6)); rt.push(B.v(pp[0], yb + bt, pp[1], ACERO, 0.6)); });
  var cf = B.v(0, yb - bt, (zb + ztop(0, yb)) / 2, ACERO, 0.6), cr = B.v(0, yb + bt, (zb + ztop(0, yb)) / 2, ACERO, 0.6);
  for (i = 0; i < poli.length; i++) { var j5 = (i + 1) % poli.length; B.t(cf, fr[j5], fr[i]); B.t(cr, rt[i], rt[j5]); B.q(fr[i], fr[j5], rt[j5], rt[i]); }
  /* ---- la cordiera e il bottone ---- */
  var yc0 = 0.035 * L, yc1 = 0.2 * L, cdA = [];
  for (i = 0; i <= 6; i++) {
    var q6 = i / 6, yy6 = yc0 + (yc1 - yc0) * q6, ww6 = (0.012 + 0.012 * q6) * k, z6 = ztop(0, yy6) + (0.006 + 0.008 * q6) * Math.pow(k, 0.8), an6 = B.n;
    for (var j6 = 0; j6 < 10; j6++) { var th6 = j6 / 10 * Math.PI * 2; B.v(Math.sin(th6) * ww6, yy6, z6 + Math.cos(th6) * 0.003 * k, EBANO, 0.25); }
    cdA.push(an6);
  }
  for (i = 0; i < cdA.length - 1; i++) B.cuci(cdA[i], cdA[i + 1], 10);
  B.tappo(cdA[6], 10, B.v(0, yc1 + 0.002, ztop(0, yc1) + 0.014 * Math.pow(k, 0.8), EBANO, 0.25), 1);
  /* ---- le corde (tre tratti: cordiera, ponticello, capotasto, dentro il cavigliere) ---- */
  for (s3 = 0; s3 < 4; s3++) {
    var f2 = (s3 - 1.5) / 1.5, xc = f2 * 0.009 * k * T.ac, zc = ztop(0, yc1) + 0.015 * Math.pow(k, 0.8);
    var rr = T.cord * (1.4 - 0.3 * s3), colc = s3 === 3 && tipo === 'violino' ? [0.8, 0.78, 0.74] : s3 < 2 ? [0.55, 0.42, 0.25] : CORDA;
    tubo(B, [V(xc, yc1, zc), CB[s3], CN[s3], V(CN[s3].x * 0.6, cy0 + (cy1 - cy0) * (0.2 + 0.22 * s3), cz)], rr, 4, colc, 0.25, 0.9);
  }
  // le meccaniche del contrabbasso, il puntale di cello e contrabbasso
  if (T.punta) tubo(B, [V(0, 0.005, 0), V(0, -T.punta, 0)], [0.006 * Math.pow(k, 0.5), 0.003], 6, [0.5, 0.5, 0.52], 0.3, 1, true);
  var g = B.geo();
  var info = {
    tipo: tipo, L: L, k: k, yb: yb, yn: yn, yt: yt, CB: CB, CN: CN, ac: T.ac, zCorda: zCorda, ztop: ztop,
    // dove l'arco tocca la corda s (fra ponticello e tastiera)
    contatto: function (s, out) { return (out || V()).lerpVectors(CB[s], CN[s], 0.09); },
    // la normale della corda s (perpendicolare all'arco del ponticello): l'arco ci si appoggia sopra
    normale: function (s, out) { out = out || V(); return out.set(CB[s].x, 0, CB[s].z - (zb - arcoR)).normalize(); },
    // il punto sulla corda s, a una posizione p del manico (0 il capotasto, 1 dove finisce la tastiera), schiacciato sulla tastiera
    tasto: function (s, p, out) { out = out || V(); var y = yn + (yt - yn) * p; var q = (y - yb) / (yn - yb); out.lerpVectors(CB[s], CN[s], q); out.z -= 0.0025 * Math.pow(k, 0.6); return out; },
    arcoL: T.arco
  };
  return { geo: g, info: info, tri: g.index.count / 3 };
}

/* ---------------- l'archetto: x dal nasetto (0) alla punta (L); il crine sta a y = 0, la bacchetta sopra ---------------- */
export function archetto(tipo) {
  var T = TIPI[tipo], L = T.arco, B = new Bozza(), LEGNO = [0.18, 0.06, 0.02], CRINE = [0.78, 0.74, 0.64], EBANO = [0.01, 0.01, 0.01], ARG = [0.7, 0.7, 0.72];
  function alto(x) { var u = x / L; return 0.0185 * (1 - u) + 0.0115 * u - 0.006 * Math.sin(Math.PI * Math.pow(u, 0.9)); }   // la bacchetta sopra il crine (incurvata verso il crine)
  var pts = [], rr = [];
  for (var i = 0; i <= 14; i++) { var x = -0.03 + (L + 0.03) * i / 14; pts.push(V(x, alto(Math.max(0, x)) , 0)); rr.push(0.0042 - 0.0017 * Math.max(0, x) / L); }
  tubo(B, pts, rr, 7, LEGNO, 0.35, 0, true);
  // il crine: un nastro piatto (due facce)
  var w = T.crine / 2, x0 = 0.045, x1 = L - 0.012;
  var a = B.v(x0, 0, -w, CRINE, 0.8), b = B.v(x1, 0, -w, CRINE, 0.8), c = B.v(x1, 0, w, CRINE, 0.8), d = B.v(x0, 0, w, CRINE, 0.8);
  B.q(a, b, c, d); B.q(a, d, c, b);
  // il nasetto (con l'occhio di madreperla) e il bottone
  scatola(B, V(0.022, alto(0.022) * 0.5 - 0.002, 0), V(0.022, 0, 0), V(0, alto(0.022) * 0.5 + 0.003, 0), V(0, 0, 0.0065), EBANO, 0.25);
  scatola(B, V(0.02, alto(0.02) * 0.5, 0.0068), V(0.003, 0, 0), V(0, 0.003, 0), V(0, 0, 0.0005), [0.9, 0.88, 0.95], 0.1);
  tubo(B, [V(-0.045, alto(0), 0), V(-0.03, alto(0), 0)], [0.0045, 0.0045], 8, ARG, 0.25, 1, true);
  // la punta
  scatola(B, V(L - 0.006, alto(L) * 0.5, 0), V(0.007, 0, 0), V(0, alto(L) * 0.5 + 0.0015, 0), V(0, 0, 0.004), [0.9, 0.88, 0.82], 0.3);
  var g = B.geo();
  return { geo: g, L: L, presa: 0.035, alto: alto, crine: [x0, x1], tri: g.index.count / 3 };
}

/* ---------------- il materiale degli strumenti (vernice lucida, metallo delle corde) ---------------- */
var MS = null;
export function matStrumenti() {
  if (MS) return MS;
  var m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = function (s) {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mat; varying vec2 vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = mat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vMat;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;');
  };
  m.customProgramCacheKey = function () { return 'orchestra-strumenti-1'; };
  return (MS = m);
}
