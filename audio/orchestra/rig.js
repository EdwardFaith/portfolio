/* ============================================================
   IL RIG — un musicista vivo: la pelle (SkinnedMesh) sopra lo scheletro di corpo.js,
   la cinematica diretta fatta a mano (niente gerarchia di Object3D da aggiornare: le matrici
   del mondo delle ossa si scrivono qui, una volta per fotogramma) e la cinematica inversa
   a due segmenti con il polo (spalla-gomito-polso, anca-ginocchio-caviglia), le dita, lo sguardo.
   ============================================================ */
import * as THREE from 'three';
import { costruisci, texOcchio } from './corpo.js';

var Q = THREE.Quaternion, V3 = THREE.Vector3, M4 = THREE.Matrix4;
var _q = new Q(), _q2 = new Q(), _q3 = new Q(), _v = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3(), _m0 = new M4(), _m1 = new M4();
var UNO = new V3(1, 1, 1);

/* ---------------- i materiali (condivisi) ---------------- */
var MAT = null;
export function materiali() {
  if (MAT) return MAT;
  var U = { uSudore: { value: 0 }, uTempo: { value: 0 } };
  var corpo = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
  corpo.onBeforeCompile = function (s) {
    s.uniforms.uSudore = U.uSudore;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mat; varying vec2 vMat; varying vec3 vOP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = mat; vOP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSudore; varying vec2 vMat; varying vec3 vOP;\n' +
      'float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' +
      'float rum(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }')
      // la trama: il tessuto (righe fitte e lisi), la pelle (pori e chiazze); tutto attaccato al corpo (coordinate di riposo)
      .replace('#include <color_fragment>', '#include <color_fragment>\n float pel = vMat.y;\n' +
        ' float tes = 0.5 + 0.5 * sin((vOP.x + vOP.y * 0.7) * 900.0) * sin((vOP.z - vOP.y * 0.7) * 900.0);\n' +
        ' float liso = rum(vOP * 22.0), mac = rum(vOP * 7.0 + 3.1);\n' +
        ' diffuseColor.rgb *= mix(0.88 + 0.12 * tes * (0.6 + 0.4 * liso) + 0.25 * smoothstep(0.72, 0.95, liso) , 0.92 + 0.12 * mac - 0.06 * rum(vOP * 160.0), pel);\n')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vMat.x, 0.18, uSudore * vMat.y) - 0.05 * rum(vOP * 90.0) * vMat.y;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { float b = (rum(vOP * 240.0) - 0.5) * mix(0.25, 0.6, vMat.y) + (rum(vOP * 60.0) - 0.5) * 0.3; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float bx = dFdx(b), by = dFdy(b); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 g = sign(det) * (bx * r1 + by * r2); normal = normalize(abs(det) * normal - g * 0.9); }');
  };
  corpo.customProgramCacheKey = function () { return 'orchestra-corpo-1'; };
  MAT = { corpo: corpo, U: U, occhi: {} };
  return MAT;
}
function matOcchio(V) {
  var M = materiali(), k = V.iride + '|' + V.vene;
  if (M.occhi[k]) return M.occhi[k];
  var t = new THREE.CanvasTexture(texOcchio(V.iride, V.vene, V.st * 10)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  var m = new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0 });
  m.onBeforeCompile = function (s) {
    s.uniforms.uRosso = M.U.uSudore;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRosso;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.0), vec3(1.05, 0.82, 0.78), uRosso * 0.5);');
  };
  return (M.occhi[k] = m);
}

/* ---------------- la geometria per variante (cache) ---------------- */
var GEO = {};
export function corpoDi(V) {
  var k = V.nome + (V.inpiedi ? '|in piedi' : '');
  if (!GEO[k]) GEO[k] = { alta: costruisci(V, 1), bassa: costruisci(V, 0) };
  return GEO[k];
}

/* ---------------- le rotazioni utili ---------------- */
// la rotazione che porta il riferimento (a0, b0) su (a1, b1) (a e b ortogonalizzati)
var _x0 = new V3(), _y0 = new V3(), _z0 = new V3(), _x1 = new V3(), _y1 = new V3(), _z1 = new V3();
export function daRiferimenti(out, a0, b0, a1, b1) {
  _x0.copy(a0).normalize(); _y0.copy(b0).addScaledVector(_x0, -b0.dot(_x0)).normalize(); _z0.crossVectors(_x0, _y0);
  _x1.copy(a1).normalize(); _y1.copy(b1).addScaledVector(_x1, -b1.dot(_x1)).normalize(); _z1.crossVectors(_x1, _y1);
  _m0.makeBasis(_x0, _y0, _z0).transpose(); _m1.makeBasis(_x1, _y1, _z1).multiply(_m0);
  return out.setFromRotationMatrix(_m1);
}
// la parte di torsione di q attorno all'asse (swing-twist)
function torsione(out, q, asse) {
  var d = q.x * asse.x + q.y * asse.y + q.z * asse.z;
  out.set(asse.x * d, asse.y * d, asse.z * d, q.w);
  var l = Math.hypot(out.x, out.y, out.z, out.w); if (l < 1e-9) return out.identity();
  return out.set(out.x / l, out.y / l, out.z / l, out.w / l);
}

/* ======================= IL MUSICISTA ======================= */
export function Musicista(V, root, scena) {
  var C = corpoDi(V), A = C.alta, O = A.ossa, N = O.length;
  this.V = V; this.C = C; this.I = A.I; this.O = O; this.N = N; this.mani = A.mani; this.R = A.R;
  this.root = root.clone(); this.rootQ = new Q().setFromRotationMatrix(root); this.rootP = new V3().setFromMatrixPosition(root);
  // la posa: rotazione locale e spostamento per osso; il mondo calcolato
  this.q = []; this.t = []; this.Qw = []; this.Pw = []; this.rel = [];
  for (var i = 0; i < N; i++) {
    this.q.push(new Q()); this.t.push(new V3()); this.Qw.push(new Q()); this.Pw.push(new V3());
    this.rel.push(O[i].padre >= 0 ? O[i].p.clone().sub(O[O[i].padre].p) : O[i].p.clone());
  }
  // le ossa di three (solo per la pelle: le matrici le scrivo io)
  var bones = [], inv = [];
  for (i = 0; i < N; i++) {
    var b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; bones.push(b);
    inv.push(new M4().makeTranslation(-O[i].p.x, -O[i].p.y, -O[i].p.z));
  }
  this.bones = bones;
  this.skel = new THREE.Skeleton(bones, inv);
  var M = materiali();
  this.mesh = new THREE.SkinnedMesh(A.geo, [M.corpo, matOcchio(V)]);
  this.mesh.bindMode = 'detached';
  this.mesh.bind(this.skel, new M4());
  this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
  this.mesh.matrixAutoUpdate = false; this.mesh.matrixWorldAutoUpdate = false;
  this.lod = 1;
  if (scena) scena.add(this.mesh);
  this.centro = new V3(0, 1.0, 0).applyMatrix4(root);
  // i pezzi attaccati (strumenti, archetti, bacchette): { obj, osso, off (Matrix4 nel riferimento di riposo dell'osso) }
  this.attacchi = [];
}
var P = Musicista.prototype;
P.i = function (n) { return this.I[n]; };
P.riposa = function () { for (var i = 0; i < this.N; i++) { this.q[i].identity(); this.t[i].set(0, 0, 0); } };
// la cinematica diretta (da un osso in giu', o tutto)
P.fk = function (da) {
  var O = this.O;
  for (var i = da || 0; i < this.N; i++) {
    var p = O[i].padre;
    if (p < 0) { this.Qw[i].copy(this.rootQ).multiply(this.q[i]); this.Pw[i].copy(this.rel[i]).add(this.t[i]).applyQuaternion(this.rootQ).add(this.rootP); continue; }
    _v.copy(this.rel[i]).add(this.t[i]).applyQuaternion(this.Qw[p]);
    this.Pw[i].copy(this.Pw[p]).add(_v);
    this.Qw[i].copy(this.Qw[p]).multiply(this.q[i]);
  }
};
// scrive le matrici per la pelle e muove gli attacchi
P.scrivi = function () {
  for (var i = 0; i < this.N; i++) this.bones[i].matrixWorld.compose(this.Pw[i], this.Qw[i], UNO);
  for (var k = 0; k < this.attacchi.length; k++) {
    var a = this.attacchi[k]; if (!a.obj.visible) continue;
    this.mondo(a.osso, _m0); a.obj.matrixWorld.multiplyMatrices(_m0, a.off);
    if (a.dopo) a.dopo(a.obj.matrixWorld);
  }
};
// la matrice "come se fosse in riposo" dell'osso (porta coordinate del musicista a riposo nel mondo posato)
P.mondo = function (i, out) {
  out.compose(this.Pw[i], this.Qw[i], UNO);
  var p = this.O[i].p; return out.multiply(_m1.makeTranslation(-p.x, -p.y, -p.z));
};
// un punto del corpo a riposo (coordinate del musicista) -> mondo, seguendo l'osso i
P.punto = function (i, p, out) {
  out.copy(p).sub(this.O[i].p).applyQuaternion(this.Qw[i]).add(this.Pw[i]); return out;
};
// la rotazione locale che fa avere all'osso i la rotazione del mondo Qd
P.mettiMondo = function (i, Qd) {
  var p = this.O[i].padre; _q.copy(this.Qw[p]).invert(); this.q[i].multiplyQuaternions(_q, Qd);
  this.Qw[i].copy(Qd);
};

/* ---- la cinematica inversa a due segmenti: iU (spalla/anca), iF (gomito/ginocchio), iH (polso/caviglia) ----
   T dove deve arrivare iH, Pl il polo (verso dove esce il gomito), Qh la rotazione voluta di iH (o null), tw quanta
   torsione della mano passa all'avambraccio (contro l'effetto caramella) */
var _S = new V3(), _E = new V3(), _W = new V3(), _d = new V3(), _u = new V3(), _n0 = new V3(), _n1 = new V3(), _e0 = new V3(), _e1 = new V3(), _f = new V3();
var _Qu = new Q(), _Qf = new Q(), _tw = new Q(), _id = new Q();
P.ik2 = function (iU, iF, iH, T, Pl, Qh, tw) {
  var O = this.O;
  this.fk(iU);   // la spalla dove sta adesso (dopo petto e clavicola)
  _S.copy(this.Pw[iU]);
  _e0.copy(O[iF].p).sub(O[iU].p); _e1.copy(O[iH].p).sub(O[iF].p);
  var L0 = _e0.length(), L1 = _e1.length();
  _d.subVectors(T, _S); var D = _d.length();
  D = Math.max(Math.abs(L0 - L1) + 1e-3, Math.min(D, (L0 + L1) * 0.9985)); _d.normalize();
  var ca = (L0 * L0 + D * D - L1 * L1) / (2 * L0 * D), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  _u.subVectors(Pl, _S); _u.addScaledVector(_d, -_u.dot(_d)); if (_u.lengthSq() < 1e-10) _u.set(0, -1, 0); _u.normalize();
  _E.copy(_S).addScaledVector(_d, L0 * ca).addScaledVector(_u, L0 * sa);
  _W.copy(_S).addScaledVector(_d, D);
  // il piano del gomito: a riposo e adesso
  _n0.crossVectors(_e0, _e1); if (_n0.lengthSq() < 1e-10) _n0.set(1, 0, 0); _n0.normalize();
  _v2.subVectors(_E, _S); _v3.subVectors(_W, _E);
  _n1.crossVectors(_v2, _v3); if (_n1.lengthSq() < 1e-10) _n1.crossVectors(_v2, _u); _n1.normalize();
  // il riferimento di riposo e' nel riferimento del musicista: si gira dentro al mondo con la radice
  _e0.applyQuaternion(this.rootQ); _e1.applyQuaternion(this.rootQ); _n0.applyQuaternion(this.rootQ);
  daRiferimenti(_Qu, _e0, _n0, _v2, _n1).multiply(this.rootQ);
  daRiferimenti(_Qf, _e1, _n0, _v3, _n1).multiply(this.rootQ);
  if (Qh && tw) {   // meta' della torsione della mano la prende l'avambraccio
    _q2.copy(_Qf).invert().multiply(Qh);
    _f.copy(O[iH].p).sub(O[iF].p).normalize();
    torsione(_tw, _q2, _f); _id.identity(); _tw.slerp(_id, 1 - tw);
    _Qf.multiply(_tw);
  }
  this.mettiMondo(iU, _Qu); this.fk(iU);
  this.mettiMondo(iF, _Qf); this.fk(iF);
  if (Qh) { this.mettiMondo(iH, Qh); this.fk(iH); }
  return _E;
};
// la rotazione del mondo per la mano: le dita verso F, il palmo verso Np (la mano l: 'd' o 's')
var _fb = new V3(), _nb = new V3();
P.manoVerso = function (l, F, Np, out) {
  var m = this.mani[l]; _fb.copy(m.f).applyQuaternion(this.rootQ); _nb.copy(m.n).applyQuaternion(this.rootQ);
  return daRiferimenti(out || new Q(), _fb, _nb, F, Np).multiply(this.rootQ);
};
// le dita: c = [pollice, indice, medio, anulare, mignolo] da 0 (stese) a 1 (pugno); a = apertura (allarga)
var DITA = ['pol', 'ind', 'med', 'anu', 'mig'], ALLARGA = [0, 0.09, 0, -0.08, -0.17];
P.dita = function (l, c, a, pol) {
  var m = this.mani[l], s = l === 'd' ? -1 : 1;
  for (var k = 1; k < 5; k++) {
    var d = DITA[k], v = c[k];
    this.q[this.I[d + '1_' + l]].setFromAxisAngle(m.piega, v * 1.45 - 0.05).multiply(_q3.setFromAxisAngle(m.n, s * -ALLARGA[k] * (a || 0) * (m.dentro.x * s > 0 ? -1 : 1)));
    this.q[this.I[d + '2_' + l]].setFromAxisAngle(m.piega, v * 1.65 + 0.06);
    this.q[this.I[d + '3_' + l]].setFromAxisAngle(m.piega, v * 1.05 + 0.04);
  }
  // il pollice: piega verso il palmo e si oppone
  var pc = c[0], op = pol == null ? 0.4 : pol;
  this.q[this.I['pol1_' + l]].setFromAxisAngle(m.piegaP, pc * 0.5 + 0.1).multiply(_q3.setFromAxisAngle(m.f, s * op * 0.6 * (m.dentro.x * s > 0 ? -1 : 1)));
  this.q[this.I['pol2_' + l]].setFromAxisAngle(m.piegaP, pc * 0.75);
  this.q[this.I['pol3_' + l]].setFromAxisAngle(m.piegaP, pc * 0.8);
};
// il livello di dettaglio, dalla distanza della camera
P.dettaglio = function (cam, Rp) {
  var d = cam.position.distanceTo(this.centro) * Rp, l = d < 9 ? 1 : 0;
  if (l !== this.lod) { this.lod = l; this.mesh.geometry = l ? this.C.alta.geo : this.C.bassa.geo; }
  return l ? this.C.alta.tri : this.C.bassa.tri;
};
