/* ============================================================
   LA FACCIA — un volto 3D fatto in codice, con i 52 blendshape di ARKit (quelli che da' il tracker
   della webcam), i 15 visemi del parlato e quattro espressioni in piu' (rabbia, tristezza, paura, ghigno).
   Tre facce, stesso "rig" di forme (si scambiano tenendo l'animazione):
     bimbo    il bambino truccato da clown, nel cappuccio nero (il trucco bianco, i triangoli blu, le lacrime, il naso rosso)
     gotica   la donna pallida dai capelli neri lunghi e gli occhi rossi
   Stilizzate, non fotografiche: nessuna e' il ritratto di qualcuno.

   Come e' fatto: una griglia (longitudine, latitudine) deformata in una testa; la bocca e gli occhi sono
   tagli nella griglia (le labbra e le palpebre sono i due lembi del taglio), le palpebre stanno appoggiate
   sul bulbo (si chiudono girandoci sopra, non lo bucano). Ogni forma e' una funzione della posa:
   forma(nome) = posa(nome = 1) - posa(riposo). Dentro: la cavita' della bocca, i denti, la lingua.

     crea(stile) -> { gruppo, testa, occhi: [sx, dx], mesh, indice: {nome: i}, metti(pesi), stile, info }
     NOMI, VISEMI, EXTRA
   ============================================================ */
import * as THREE from 'three';

export var NOMI = ['browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'cheekPuff', 'cheekSquintLeft', 'cheekSquintRight',
  'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight',
  'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight', 'jawForward', 'jawLeft', 'jawOpen', 'jawRight', 'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight',
  'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel', 'mouthLeft', 'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthSmileLeft', 'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight',
  'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight', 'tongueOut'];
// i visemi: combinazioni delle forme (come li usano i sistemi di lip-sync)
export var VISEMI = {
  sil: {},
  PP: { mouthPressLeft: 0.6, mouthPressRight: 0.6, mouthRollUpper: 0.25, mouthRollLower: 0.3, mouthClose: 0.1 },
  FF: { mouthRollLower: 0.75, mouthUpperUpLeft: 0.3, mouthUpperUpRight: 0.3, jawOpen: 0.08 },
  TH: { jawOpen: 0.16, tongueOut: 0.4, mouthUpperUpLeft: 0.1, mouthUpperUpRight: 0.1 },
  DD: { jawOpen: 0.26, mouthStretchLeft: 0.2, mouthStretchRight: 0.2 },
  kk: { jawOpen: 0.32, mouthStretchLeft: 0.25, mouthStretchRight: 0.25 },
  CH: { jawOpen: 0.15, mouthFunnel: 0.6, mouthShrugUpper: 0.3 },
  SS: { jawOpen: 0.1, mouthStretchLeft: 0.45, mouthStretchRight: 0.45, mouthSmileLeft: 0.2, mouthSmileRight: 0.2 },
  nn: { jawOpen: 0.18, mouthStretchLeft: 0.12, mouthStretchRight: 0.12 },
  RR: { jawOpen: 0.2, mouthFunnel: 0.35, mouthPucker: 0.25 },
  aa: { jawOpen: 0.7, mouthLowerDownLeft: 0.3, mouthLowerDownRight: 0.3, mouthUpperUpLeft: 0.15, mouthUpperUpRight: 0.15 },
  E: { jawOpen: 0.4, mouthStretchLeft: 0.5, mouthStretchRight: 0.5, mouthSmileLeft: 0.15, mouthSmileRight: 0.15 },
  I: { jawOpen: 0.22, mouthSmileLeft: 0.35, mouthSmileRight: 0.35, mouthStretchLeft: 0.55, mouthStretchRight: 0.55 },
  O: { jawOpen: 0.5, mouthFunnel: 0.75 },
  U: { jawOpen: 0.18, mouthPucker: 0.9 }
};
export var EXTRA = {
  rabbia: { browDownLeft: 1, browDownRight: 1, noseSneerLeft: 0.6, noseSneerRight: 0.6, mouthPressLeft: 0.4, mouthPressRight: 0.4, eyeSquintLeft: 0.35, eyeSquintRight: 0.35, jawForward: 0.2, mouthFrownLeft: 0.3, mouthFrownRight: 0.3 },
  tristezza: { browInnerUp: 1, mouthFrownLeft: 0.8, mouthFrownRight: 0.8, mouthShrugLower: 0.45, eyeSquintLeft: 0.15, eyeSquintRight: 0.15, eyeLookDownLeft: 0.25, eyeLookDownRight: 0.25 },
  paura: { eyeWideLeft: 1, eyeWideRight: 1, browInnerUp: 0.85, browOuterUpLeft: 0.5, browOuterUpRight: 0.5, mouthStretchLeft: 0.6, mouthStretchRight: 0.6, jawOpen: 0.2 },
  ghigno: { mouthSmileLeft: 1, mouthSmileRight: 0.1, eyeSquintLeft: 0.5, browDownRight: 0.45, mouthUpperUpLeft: 0.4, cheekSquintLeft: 0.6, browOuterUpLeft: 0.3 }
};

/* ---------------- le tre facce ---------------- */
export var STILI = {
  bimbo: {
    nome: 'il bimbo clown', rx: 0.079, ry: 0.1, rz: 0.091, mento: 0.2, ex: 0.031, ey: 0.018, re: 0.0142, MY: -0.047, mw: 0.021, naso: 0.7, zigomi: 0.6, labbra: 0.8, apre: [0.5, 0.33],
    pelle: '#f0d6c8', guance: '#e9a49a', iride: '#6f8a45', vene: 0.35, capelli: '#4a2e1c', cappuccio: 1, nasoRosso: 1, trucco: 'clown', collo: 0.04, corpo: '#0b0b0d'
  },
  gotica: {
    nome: 'Madama Morte', rx: 0.073, ry: 0.104, rz: 0.092, mento: 0.27, ex: 0.03, ey: 0.028, re: 0.0132, MY: -0.048, mw: 0.023, naso: 0.85, zigomi: 1.0, labbra: 1.1, apre: [0.44, 0.3],
    pelle: '#efe2dc', guance: '#e6c4bf', iride: '#c0100e', vene: 0.55, capelli: '#070707', lunghi: 1, rossetto: '#8d3b45', collo: 0.042, corpo: '#060606', ciglia: 1.5, rossi: 1
  }
};

function cl(v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; }
function sm(a, b, x) { var t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function g(x, y, cx, cy, sx, sy) { var a = (x - cx) / sx, b = (y - cy) / sy; return Math.exp(-a * a - b * b); }
function mix(a, b, q) { return a + (b - a) * q; }

/* ======================= LA TESTA ======================= */
export function crea(nomeStile) {
  var ST = STILI[nomeStile] || STILI.gotica, S = ST;
  var rx = S.rx, ry = S.ry, rz = S.rz, EX = S.ex, EY = S.ey, RE = S.re, MY = S.MY, MW = S.mw;
  var NU = 160, NV = 104, PHI0 = -1.5, PHIN = -0.78;
  // le latitudini: un po' piu' fitte sul viso; due righe esatte per la bocca e per gli occhi
  var phis = [];
  for (var j = 0; j <= NV; j++) { var q = j / NV; phis.push(PHI0 + (Math.PI / 2 - 0.02 - PHI0) * (q + 0.12 * Math.sin(q * Math.PI * 2) / (Math.PI * 2) * -1)); }
  function forma0(th, ph) {   // l'ellissoide di base (prima dei lineamenti)
    var c = Math.cos(ph), s = Math.sin(ph), kx = 1 - S.mento * Math.pow(sm(0, 1, -s), 1.3), ry2 = s < 0 ? ry * 0.98 : ry;
    var zb = Math.cos(th) < 0 ? 1.06 + 0.05 * sm(0, 1, s) : 1 - 0.08 * sm(0.2, 1, -s) * sm(0, 1, Math.cos(th));
    return [rx * kx * Math.sin(th) * c * (1 + 0.04 * sm(0, 1, s)), ry2 * s, rz * zb * Math.cos(th) * c];
  }
  var jM = 0, jE = 0, bM = 1e9, bE = 1e9;
  for (j = 0; j <= NV; j++) { var y = forma0(0, phis[j])[1]; if (Math.abs(y - MY) < bM) { bM = Math.abs(y - MY); jM = j; } if (Math.abs(y - EY) < bE) { bE = Math.abs(y - EY); jE = j; } }
  phis[jM] = Math.asin(cl(MY / (ry * 0.98), -1, 1)); phis[jE] = Math.asin(cl(EY / ry, -1, 1));
  var thOf = function (i) { return -Math.PI + 2 * Math.PI * i / NU; };

  /* ---- i lineamenti: spostamenti lungo la normale, in coordinate del viso (fx, fy) ---- */
  function lineamenti(fx, fy, fw) {
    var ax = Math.abs(fx), d = 0, N = S.naso;
    d += 0.006 * g(ax, fy, EX * 0.95, EY + 0.024, 0.026, 0.009);                       // l'arcata
    d -= 0.006 * g(ax, fy, EX, EY - 0.002, 0.02, 0.015);                              // l'orbita
    d -= 0.004 * g(ax, fy, 0.064, EY + 0.012, 0.012, 0.03);                            // le tempie
    // il naso: il dorso, la punta, le ali, sotto le narici
    var NY = MY + 0.04, sh = cl((EY + 0.004 - fy) / (EY + 0.004 - NY));
    if (fy < EY + 0.01 && fy > NY - 0.012) d += N * (0.003 + 0.016 * Math.pow(sh, 1.3)) * Math.exp(-Math.pow(fx / (0.0055 + 0.004 * sh), 2)) * sm(NY - 0.012, NY - 0.003, fy);
    d += N * 0.012 * g(fx, fy, 0, NY, 0.0085, 0.0075);
    d += N * 0.008 * g(ax, fy, 0.0115, NY - 0.0035, 0.0065, 0.0055);
    d -= N * 0.003 * g(ax, fy, 0.0058, NY - 0.0085, 0.0035, 0.0024);
    d += 0.007 * S.zigomi * g(ax, fy, 0.042, EY - 0.026, 0.02, 0.017);                // gli zigomi
    // le labbra (piene, il fiocco di Cupido), il solco sopra, la piega sotto, il mento
    var L = S.labbra;
    d += 0.008 * g(fx, fy, 0, MY - 0.004, 0.03, 0.028);   // il muso: la bocca sta piu' avanti
    d += L * 0.0062 * g(fx, fy, 0, MY + 0.0045, MW * 0.92, 0.005) * (1 - 0.25 * g(fx, fy, 0, MY + 0.0075, 0.004, 0.003));
    d += L * 0.0075 * g(fx, fy, 0, MY - 0.0062, MW * 0.8, 0.0065);
    d -= 0.0013 * g(fx, fy, 0, MY + 0.013, 0.003, 0.006);
    d -= 0.0028 * g(ax, fy, MW, MY, 0.0045, 0.005);
    d -= 0.0018 * g(fx, fy, 0, MY - 0.017, 0.012, 0.0035);
    d += 0.011 * g(fx, fy, 0, MY - 0.043, 0.017, 0.013);
    d += 0.0035 * g(ax, fy, 0.03, MY - 0.005, 0.018, 0.02) * (S.zigomi);              // le guance
    return d * fw;
  }

  /* ---- i vertici a riposo ---- */
  var V = [];   // { B (3), N (3), fx, fy, fw, lato, tipo, occhio, s, t, u, v, cth }
  var idx = [];   // idx[j][i] = [sotto, sopra] (uguali fuori dai tagli)
  function taglio(i, j) {
    var th = thOf(i), f = forma0(th, phis[j]), fx = f[0];
    if (j === jM && Math.abs(fx) < MW * 0.995 && Math.cos(th) > 0) return 'bocca';
    if (j === jE && Math.cos(th) > 0 && Math.abs(Math.abs(fx) - EX) < 0.0215 * 0.7) return 'occhio';
    return null;
  }
  for (j = 0; j <= NV; j++) {
    var riga = [];
    for (var i = 0; i < NU; i++) {
      var th = thOf(i), ph = phis[j], f = forma0(th, ph), fw = sm(0.15, 0.55, Math.cos(th));
      var nb = new THREE.Vector3(f[0] / (rx * rx), f[1] / (ry * ry), f[2] / (rz * rz)).normalize();
      var base = { fx: f[0], fy: f[1], fw: fw, th: th, ph: ph, cth: Math.cos(th), N: nb, u: 0.5 + th / (2 * Math.PI), v: 0.5 + ph / Math.PI, tipo: 0, lato: 0 };
      // sotto il mento: il collo
      if (ph < PHIN) {
        var qn = (PHIN - ph) / (PHIN - PHI0), fn = forma0(th, PHIN), rn = S.collo;
        var nx = rn * Math.sin(th) * 1.05, nz = -0.012 + rn * Math.cos(th);
        var k = sm(0, 0.35, qn);
        base.fx = mix(fn[0], nx, k); base.fy = fn[1] - qn * 0.14; base.zc = mix(fn[2], nz, k); base.collo = qn;
        base.N = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)); base.fw = fw * (1 - k);
      }
      var tg = taglio(i, j);
      if (tg) {
        var a = Object.assign({}, base, { lato: -1 }), b2 = Object.assign({}, base, { lato: 1 });
        V.push(a); V.push(b2); riga.push([V.length - 2, V.length - 1]);
      } else { V.push(base); riga.push([V.length - 1, V.length - 1]); }
    }
    idx.push(riga);
  }
  // gli occhi: dove sta ogni bulbo (dietro la pelle, un poco in fuori)
  var occhi = [-1, 1].map(function (sx) {
    var thE = Math.asin(cl(sx * EX / (rx * Math.cos(Math.asin(EY / ry))), -1, 1)), f = forma0(thE, Math.asin(EY / ry));
    return new THREE.Vector3(sx * EX, EY, f[2] - RE * 0.62);
  });
  var Z_LAB = forma0(0, Math.asin(MY / (ry * 0.98)))[2] + 0.008 + 0.0062 * S.labbra;   // il davanti delle labbra
  V.forEach(function (v) {
    if (v.zc == null) v.zc = forma0(v.th, v.ph)[2];
    v.B = new THREE.Vector3(v.fx, v.fy, v.zc).addScaledVector(v.N, v.collo ? 0 : lineamenti(v.fx, v.fy, v.fw));
    // nella zona degli occhi: s (orizzontale) e t (verticale), -1..1
    var sx = v.fx >= 0 ? 1 : -1;
    v.occhio = sx > 0 ? 1 : 0; v.s = (v.fx - sx * EX) / 0.0215 * sx; v.t = (v.fy - EY) / 0.017;
    v.inOcchio = v.cth > 0.2 && Math.hypot(v.s, v.t) < 1.05;
  });

  /* ---- la bocca dentro: la cavita', i denti, la lingua ---- */
  // la riga vera delle labbra (i lineamenti la spostano): tutto il dentro si appoggia li'
  var vL = V[idx[jM][NU / 2 | 0][0]], LY = vL.B.y, dY = LY - MY;
  var DENTRO = [];
  function punto(x, y, z, tipo, extra) { var o = Object.assign({ B: new THREE.Vector3(x, y + (tipo >= 1 && tipo < 5 ? dY : 0), z), N: new THREE.Vector3(0, 0, 1), fx: x, fy: y, fw: 1, tipo: tipo, lato: 0, u: 0.01, v: 0.01 }, extra || {}); V.push(o); return V.length - 1; }
  var cav = [], CC = new THREE.Vector3(0, MY - 0.002, Z_LAB - 0.011);
  for (j = 0; j <= 10; j++) {   // una cupola dietro le labbra, aperta davanti (vista da dentro)
    var rr = [], al = -Math.PI / 2 + Math.PI * j / 10;
    for (i = 0; i <= 16; i++) { var be = Math.PI + Math.PI * i / 16, ca = Math.cos(al); rr.push(punto(CC.x + Math.cos(be) * MW * 1.02 * Math.pow(ca, 0.5), CC.y + Math.sin(al) * (0.005 + 0.013 * Math.max(0, -Math.sin(be))) * (al < 0 ? 0.6 : 1), CC.z + Math.sin(be) * 0.034 * Math.pow(ca, 0.7), 1, { u: 0.03, v: 0.01, dentro: Math.sin(al) })); }
    cav.push(rr);
  }
  for (j = 0; j < 10; j++) for (i = 0; i < 16; i++) { DENTRO.push([cav[j][i], cav[j + 1][i], cav[j + 1][i + 1], cav[j][i + 1]]); DENTRO.push([cav[j][i], cav[j][i + 1], cav[j + 1][i + 1], cav[j + 1][i]]); }
  /* ---- la dentatura: 16 denti per arcata (incisivi, laterali, canini, premolari, molari) e le gengive ----
     ogni dente e' un superellissoide con la sua larghezza, spessore, altezza e forma (gli incisivi a scalpello);
     fc.y dei denti = quanto si e' vicini al bordo (0 al colletto, 1 al taglio): serve allo shader (il bordo traslucido) */
  var KD = MW / 0.023;   // la scala della bocca
  var DENTI = [   // [larghezza, spessore, altezza, scalpello (0 molare .. 1 incisivo)] in metri, dal centro all'indietro
    [0.0086, 0.0070, 0.0105, 1], [0.0066, 0.0062, 0.0090, 0.9], [0.0076, 0.0080, 0.0100, 0.55], [0.0070, 0.0090, 0.0080, 0.25],
    [0.0066, 0.0090, 0.0075, 0.2], [0.0100, 0.0110, 0.0070, 0], [0.0092, 0.0105, 0.0065, 0], [0.0085, 0.0100, 0.0060, 0]];
  function arco(sopra) {   // la curva dell'arcata: ritorna punto e tangente per lunghezza d'arco s (0 = centro)
    var A = (sopra ? 0.0245 : 0.0215) * KD, P2 = (sopra ? 0.036 : 0.033) * KD, zT = Z_LAB - (sopra ? 0.0098 : 0.0135);
    var tab = [[0, 0, zT]], L = [0];
    for (var k = 1; k <= 200; k++) { var q = k / 200 * 1.25, x = A * Math.sin(q), z = zT - P2 * (1 - Math.cos(q)) * 1.3; var pr = tab[k - 1]; L.push(L[k - 1] + Math.hypot(x - pr[0], z - pr[2])); tab.push([x, 0, z]); }
    return function (s) { var as = Math.abs(s), k = 1; while (k < 200 && L[k] < as) k++; var f = (as - L[k - 1]) / (L[k] - L[k - 1] || 1), p0 = tab[k - 1], p1 = tab[k];
      var x = mix(p0[0], p1[0], f), z = mix(p0[2], p1[2], f), tx = p1[0] - p0[0], tz = p1[2] - p0[2], tl = Math.hypot(tx, tz) || 1; return { x: s < 0 ? -x : x, z: z, tx: (s < 0 ? -tx : tx) / tl, tz: tz / tl }; };
  }
  function orienta(q, cx, cy, cz, verso) {   // spinge il quadrilatero girato in modo che guardi lontano (verso=1) o verso (-1) il punto c
    var A = V[q[0]].B, B = V[q[1]].B, C = V[q[2]].B, ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = C.x - A.x, vy = C.y - A.y, vz = C.z - A.z;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, d = (nx * (A.x - cx) + ny * (A.y - cy) + nz * (A.z - cz)) * verso;
    if (Math.abs(nx) + Math.abs(ny) + Math.abs(nz) < 1e-14) { A = V[q[0]].B; C = V[q[3]].B; B = V[q[2]].B; }
    DENTRO.push(d >= 0 ? q : [q[0], q[3], q[2], q[1]]);
  }
  function dentatura(sopra) {
    var curva = arco(sopra), sg = sopra ? 1 : -1, tipoD = sopra ? 2 : 3;
    var yTaglio = sopra ? MY - 0.0042 : MY - 0.0026, s0 = 0;   // il morso: i superiori coprono un poco gli inferiori
    var NA = 10, NB = 8;
    [-1, 1].forEach(function (lato) {
      s0 = 0;
      DENTI.forEach(function (dd, n) {
        var w = dd[0] * KD * (sopra ? 1 : (n < 2 ? 0.66 : 0.95)), sp = dd[1] * KD, h = dd[2] * KD * (sopra ? 1 : 0.85), sc = dd[3];
        var sc0 = s0 + w / 2; s0 += w * 0.98;
        var c = curva(lato * sc0), nx = c.tz, nz = -c.tx;   // la normale (verso fuori: le labbra)
        if (nz < 0) { nx = -nx; nz = -nz; }
        var base = [], tiltT = (sopra ? 0.12 : -0.05) * sc;   // gli incisivi un po' inclinati in avanti
        for (var a = 0; a <= NA; a++) {
          var rg = [], v = a / NA, ph = -Math.PI / 2 + Math.PI * v;
          for (var b = 0; b < NB; b++) {
            var th = 2 * Math.PI * b / NB, ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), spp = Math.sin(ph);
            var e = 0.8, fx = Math.sign(ct) * Math.pow(Math.abs(ct), e) * Math.pow(Math.abs(cp), e), fz = Math.sign(st) * Math.pow(Math.abs(st), e) * Math.pow(Math.abs(cp), e), fy = Math.sign(spp) * Math.pow(Math.abs(spp), 0.8);
            var hy = (fy + 1) / 2;   // 0 al colletto .. 1 al taglio
            var spes = sp / 2 * (1 - sc * 0.75 * Math.pow(hy, 1.4)) * (1 - 0.15 * (1 - hy)), larg = w / 2 * (0.82 + 0.18 * hy) * (sc > 0.5 && sc < 0.7 ? (1 - 0.45 * Math.pow(hy, 3)) : 1);
            var lx = fx * larg, lz = fz * spes, ly = -sg * (hy * h);
            var X = c.x + c.tx * lx + nx * lz + nx * tiltT * hy * h * 0.3, Z = c.z + c.tz * lx + nz * lz + nz * tiltT * hy * h * 0.3, Y = yTaglio + sg * h - (sg * h - ly) ;
            Y = yTaglio + sg * (h - hy * h);
            if (n >= 3) Y += sg * 0.0012 * KD * Math.min(1, n - 2) * 0.6;   // i denti di dietro un po' piu' alti/bassi (la curva di Spee)
            rg.push(punto(X, Y, Z, tipoD, { u: 0.05, v: 0.01, fx: n, fy: hy }));
          }
          base.push(rg);
        }
        var cX = c.x, cZ = c.z, cY = yTaglio + sg * h * 0.5;
        for (a = 0; a < NA; a++) for (var b2 = 0; b2 < NB; b2++) { var b3 = (b2 + 1) % NB; orienta([base[a][b2], base[a][b3], base[a + 1][b3], base[a + 1][b2]], cX, cY, cZ, 1); }
      });
    });
    // le gengive: un nastro davanti e uno dietro, col bordo a festoni fra un dente e l'altro
    [1, -1].forEach(function (fuori) {
      var file = [], NS = 64, Ltot = 0; DENTI.forEach(function (dd) { Ltot += dd[0] * KD * 0.98; });
      for (var k = 0; k <= 3; k++) {
        var rg = [];
        for (var i2 = 0; i2 <= NS; i2++) {
          var ss = -Ltot + 2 * Ltot * i2 / NS, c = curva(ss), nx = c.tz, nz = -c.tx; if (nz < 0) { nx = -nx; nz = -nz; }
          var acc = 0, fase = 0, as = Math.abs(ss); for (var n2 = 0; n2 < DENTI.length; n2++) { var ww = DENTI[n2][0] * KD * 0.98; if (as <= acc + ww) { fase = (as - acc) / ww; break; } acc += ww; }
          var hD = DENTI[Math.min(n2, 7)][2] * KD, bordo = yTaglio + sg * (hD - 0.0006 - 0.0018 * Math.pow(Math.sin(fase * Math.PI), 2));
          var y = bordo + sg * k * (sopra ? 0.0014 : 0.0009), off = fuori * (DENTI[Math.min(n2, 7)][1] * KD / 2 * 0.95 + 0.0005) - k * (sopra ? 0.0012 : 0.0016);
          rg.push(punto(c.x + nx * off, y, c.z + nz * off, tipoD + 0.3, { u: 0.05, v: 0.01, fx: 0, fy: k / 3 }));
        }
        file.push(rg);
      }
      var c0 = curva(0); for (k = 0; k < 3; k++) for (var i3 = 0; i3 < NS; i3++) orienta([file[k][i3], file[k][i3 + 1], file[k + 1][i3 + 1], file[k + 1][i3]], 0, yTaglio, c0.z - 0.03 * KD, fuori);
    });
  }
  dentatura(true); dentatura(false);
  var lin = [], LC = new THREE.Vector3(0, MY - 0.0105, Z_LAB - 0.036);
  for (j = 0; j <= 6; j++) {
    var rr2 = [], al3 = Math.PI * j / 6 * 0.5;
    for (i = 0; i <= 14; i++) { var be2 = Math.PI * i / 14; rr2.push(punto(LC.x + Math.cos(be2) * MW * 0.78 * Math.cos(al3), LC.y + Math.sin(al3) * 0.0065, LC.z + Math.sin(be2) * 0.022 * Math.cos(al3), 4, { u: 0.07, v: 0.01, punta: Math.sin(be2) * Math.cos(al3) })); }
    lin.push(rr2);
  }
  for (j = 0; j < 6; j++) for (i = 0; i < 14; i++) DENTRO.push([lin[j][i], lin[j + 1][i], lin[j + 1][i + 1], lin[j][i + 1]]);
  /* ---- le ciglia: carte sul bordo delle palpebre (seguono il bordo in ogni posa) ---- */
  var CIGLIA = [];
  [0, 1].forEach(function (oc) {
    [1, -1].forEach(function (su) {
      var n = su > 0 ? 34 : 20;
      for (var k = 0; k < n; k++) {
        var w0 = su > 0 ? 0.64 : 0.55, s0 = -w0 + 2 * w0 * (k + 0.5) / n;
        var a = punto(0, 0, 0, 5, { occhio: oc, s: s0 - 0.022, cs: su, cl: 0, u: 0.09, v: 0.01 }), b = punto(0, 0, 0, 5, { occhio: oc, s: s0 + 0.022, cs: su, cl: 0, u: 0.09, v: 0.01 }), c = punto(0, 0, 0, 5, { occhio: oc, s: s0, cs: su, cl: 1, u: 0.09, v: 0.01 });
        CIGLIA.push([a, b, c]);
      }
    });
  });

  /* ======================= LA POSA: dove va ogni vertice, dati i pesi ======================= */
  var J = new THREE.Vector3(0, EY - 0.032, -0.03);   // il perno della mascella (davanti all'orecchio)
  var _v = new THREE.Vector3(), _r = new THREE.Vector3();
  function bordoOcchio(P, oc, su, b) {   // l'angolo del bordo della palpebra (radianti sul bulbo), dato b
    var L = oc ? 'Left' : 'Right', prof = Math.pow(Math.max(0, Math.cos(Math.min(1, Math.abs(b) / 1.15) * Math.PI / 2)), 0.7);
    var bl = P['eyeBlink' + L] || 0, wi = P['eyeWide' + L] || 0, sq = P['eyeSquint' + L] || 0, lu = P['eyeLookUp' + L] || 0, ld = P['eyeLookDown' + L] || 0, cs = P['cheekSquint' + L] || 0;
    if (su > 0) { var o = S.apre[0] + 0.3 * wi - 0.08 * sq + 0.12 * lu - 0.26 * ld; o = mix(o, -0.03, bl); return prof * o + (1 - prof) * 0.0; }
    var o2 = S.apre[1] - 0.2 * sq - 0.06 * cs - 0.06 * lu + 0.1 * ld + 0.06 * wi; o2 = mix(o2, 0.02, bl); return -(prof * o2);
  }
  function palpebra(P, v, out) {   // il punto della palpebra sul bulbo
    var oc = v.occhio, E = occhi[oc], sx = oc ? 1 : -1, b = cl(v.s * 1.6, -1.3, 1.3), su = v.lato > 0 || (v.lato === 0 && v.t > 0) ? 1 : -1;
    var a0 = bordoOcchio(P, oc, su, b), t = Math.abs(v.t), a = su > 0 ? a0 + t * (1.3 - a0) : a0 - t * (1.15 + a0);
    var r = RE * ((su > 0 ? 1.075 : 1.06) + 0.1 * Math.min(1, t) - (su > 0 ? 0.004 / RE * g(t, 0, 0.45, 0, 0.12, 1) : 0));
    return out.set(E.x + sx * Math.sin(b) * Math.cos(a) * r, E.y + Math.sin(a) * r, E.z + Math.cos(b) * Math.cos(a) * r);
  }
  function posa(P, v, out) {
    var fx = v.fx, fy = v.fy, ax = Math.abs(fx), sx = fx >= 0 ? 1 : -1;
    if (v.tipo === 5) {   // le ciglia
      var oc = v.occhio, E = occhi[oc], b = v.s * 1.6, su = v.cs, a = bordoOcchio(P, oc, su, b), r = RE * (su > 0 ? 1.08 : 1.065);
      out.set(E.x + (oc ? 1 : -1) * Math.sin(b) * Math.cos(a) * r, E.y + Math.sin(a) * r, E.z + Math.cos(b) * Math.cos(a) * r);
      if (v.cl) { var L = (su > 0 ? 0.0062 : 0.0026) * (S.ciglia || 1) * (1 - 1.1 * v.s * v.s), nn = _r.subVectors(out, E).normalize(); out.z += L * 0.5; out.y += su * L * 0.85; out.x += (oc ? 1 : -1) * L * 0.3 * v.s; }
      return out;
    }
    out.copy(v.B);
    if (v.tipo === 0) {
      if (v.inOcchio) { var w = 1 - sm(0.72, 1.02, Math.hypot(v.s * 1.15, v.t)); if (w > 0) out.lerp(palpebra(P, v, _v), w); }
      var fw = v.fw, sL = sm(-MW * 0.4, MW * 0.4, fx), sR = 1 - sL;
      var sopra = v.lato > 0 || (v.lato === 0 && fy > MY), sotto = v.lato < 0 || (v.lato === 0 && fy < MY);
      var labS = sopra ? g(fx, fy, 0, MY + 0.005, MW * 1.05, 0.011) : 0, labI = sotto ? g(fx, fy, 0, MY - 0.008, MW * 1.0, 0.013) : 0;
      var vic = g(fx, fy, 0, MY, MW * 1.25, 0.02) * fw;   // tutta la bocca
      var angL = g(fx, fy, MW, MY, 0.015, 0.014) * fw, angR = g(fx, fy, -MW, MY, 0.015, 0.014) * fw;
      var guL = g(fx, fy, MW + 0.014, MY + 0.016, 0.02, 0.02) * fw, guR = g(fx, fy, -MW - 0.014, MY + 0.016, 0.02, 0.02) * fw;
      function p(n) { return P[n] || 0; }
      var dx = 0, dy = 0, dz = 0;
      // il sorriso, il broncio, lo stiramento, le fossette
      dx += (p('mouthSmileLeft') * angL - p('mouthSmileRight') * angR) * 0.006; dy += (p('mouthSmileLeft') * (angL + guL * 0.45) + p('mouthSmileRight') * (angR + guR * 0.45)) * 0.011; dz -= (p('mouthSmileLeft') * angL + p('mouthSmileRight') * angR) * 0.005;
      dz += (p('mouthSmileLeft') * guL + p('mouthSmileRight') * guR) * 0.003;
      dy -= (p('mouthFrownLeft') * angL + p('mouthFrownRight') * angR) * 0.009;
      var stL = g(fx, fy, MW, MY, 0.022, 0.018) * fw, stR = g(fx, fy, -MW, MY, 0.022, 0.018) * fw;
      dx += (p('mouthStretchLeft') * stL - p('mouthStretchRight') * stR) * 0.0085; dy -= (p('mouthStretchLeft') * stL + p('mouthStretchRight') * stR) * 0.003; dz -= (p('mouthStretchLeft') * stL + p('mouthStretchRight') * stR) * 0.004;
      var fo = function (s2) { return g(fx, fy, s2 * (MW + 0.004), MY - 0.002, 0.006, 0.006) * fw; };
      dz -= (p('mouthDimpleLeft') * fo(1) + p('mouthDimpleRight') * fo(-1)) * 0.005; dx += (p('mouthDimpleLeft') * fo(1) - p('mouthDimpleRight') * fo(-1)) * 0.003;
      // le labbra
      var vicino = Math.exp(-Math.pow((fy - MY) / 0.006, 2));
      dz -= (p('mouthPressLeft') * sL + p('mouthPressRight') * sR) * (labS + labI) * 0.0025; dy += (p('mouthPressLeft') * sL + p('mouthPressRight') * sR) * (labI - labS) * 0.0012;
      dy -= (p('mouthLowerDownLeft') * sL + p('mouthLowerDownRight') * sR) * labI * 0.009; dz += (p('mouthLowerDownLeft') * sL + p('mouthLowerDownRight') * sR) * labI * 0.0015;
      dy += (p('mouthUpperUpLeft') * sL + p('mouthUpperUpRight') * sR) * labS * 0.008; dz += (p('mouthUpperUpLeft') * sL + p('mouthUpperUpRight') * sR) * labS * 0.001;
      dy -= p('mouthRollUpper') * labS * vicino * 0.004; dz -= p('mouthRollUpper') * labS * 0.006;
      dy += p('mouthRollLower') * labI * vicino * 0.005; dz -= p('mouthRollLower') * labI * 0.0065;
      dy += p('mouthShrugUpper') * labS * 0.004; dz += p('mouthShrugUpper') * labS * 0.003;
      var mentoM = g(fx, fy, 0, MY - 0.03, 0.02, 0.02) * fw;
      dy += p('mouthShrugLower') * (labI * 0.005 + mentoM * 0.004); dz += p('mouthShrugLower') * (labI * 0.004 + mentoM * 0.003);
      // l'imbuto e il bacio: le labbra avanti e strette
      dz += p('mouthFunnel') * vic * 0.012; dx -= p('mouthFunnel') * vic * fx * 0.32; dy += p('mouthFunnel') * (labS * 0.0045 - labI * 0.0065);
      dz += p('mouthPucker') * vic * 0.015; dx -= p('mouthPucker') * vic * fx * 0.48; dy += p('mouthPucker') * (labI * 0.0012 - labS * 0.0008);
      dy += p('mouthClose') * (labI * 0.028 + (sotto ? vicino * 0.004 : 0)) - p('mouthClose') * labS * 0.004;
      dx += (p('mouthLeft') - p('mouthRight')) * vic * 0.011;
      // le guance, il naso, le sopracciglia
      var gonfia = (g(fx, fy, 0.042, MY + 0.012, 0.022, 0.024) + g(fx, fy, -0.042, MY + 0.012, 0.022, 0.024)) * fw;
      out.addScaledVector(v.N, p('cheekPuff') * gonfia * 0.012); dz += p('cheekPuff') * vic * 0.003;
      var occL = g(fx, fy, EX, EY - 0.024, 0.02, 0.011) * fw, occR = g(fx, fy, -EX, EY - 0.024, 0.02, 0.011) * fw;
      dy += (p('cheekSquintLeft') * occL + p('cheekSquintRight') * occR) * 0.005; dz += (p('cheekSquintLeft') * occL + p('cheekSquintRight') * occR) * 0.002;
      dy += (p('eyeSquintLeft') * occL + p('eyeSquintRight') * occR) * 0.002;
      var nsL = g(fx, fy, 0.011, MY + 0.04, 0.009, 0.012) * fw, nsR = g(fx, fy, -0.011, MY + 0.04, 0.009, 0.012) * fw;
      dy += (p('noseSneerLeft') * nsL + p('noseSneerRight') * nsR) * 0.005; dz += (p('noseSneerLeft') * nsL + p('noseSneerRight') * nsR) * 0.0015;
      dy += (p('noseSneerLeft') * sL + p('noseSneerRight') * sR) * labS * 0.002;
      var brL = g(fx, fy, EX, EY + 0.026, 0.024, 0.012) * fw, brR = g(fx, fy, -EX, EY + 0.026, 0.024, 0.012) * fw;
      var inn = (g(fx, fy, 0.013, EY + 0.024, 0.011, 0.014) + g(fx, fy, -0.013, EY + 0.024, 0.011, 0.014)) * fw;
      var esL = g(fx, fy, EX + 0.014, EY + 0.022, 0.014, 0.012) * fw, esR = g(fx, fy, -EX - 0.014, EY + 0.022, 0.014, 0.012) * fw;
      dy -= (p('browDownLeft') * brL + p('browDownRight') * brR) * 0.006; dx -= (p('browDownLeft') * brL - p('browDownRight') * brR) * 0.003; dz += (p('browDownLeft') * brL + p('browDownRight') * brR) * 0.0015;
      dy += p('browInnerUp') * inn * 0.008; dy += (p('browOuterUpLeft') * esL + p('browOuterUpRight') * esR) * 0.007;
      out.x += dx; out.y += dy; out.z += dz;
    }
    // la lingua fuori
    if (v.tipo === 4) { var tp = cl(v.punta); out.z += P.tongueOut ? P.tongueOut * (0.012 + 0.028 * tp) : 0; out.y -= (P.tongueOut || 0) * 0.006 * tp; }
    // la mascella: tutto quello che sta sotto la bocca gira sul perno (e va avanti, di lato)
    var wj = 0;
    if (v.tipo === 0) {
      var sotto2 = v.lato < 0 || (v.lato === 0 && fy < MY);
      var lab2 = sm(0.012, 0.004, Math.abs(fy - MY)), ang2 = sm(MW * 0.25, MW * 1.0, ax);   // agli angoli le due labbra si dividono la mascella: la bocca si apre ovale
      var dentroB = sotto2 ? mix(1, mix(1, 0.5, ang2), lab2) : 0.5 * ang2 * lab2 * (v.lato > 0 ? 1 : 0.6), fuori = sm(MY + 0.01, MY - 0.014, fy);
      var base2 = mix(dentroB, fuori, sm(MW * 0.85, MW * 1.2, ax));
      wj = base2 * (1 - sm(0.05, 0.08, ax)) * sm(-0.25, 0.3, v.cth) * (v.collo ? 1 - sm(0.05, 0.45, v.collo) : 1);
    } else if (v.tipo === 1) wj = sm(0.15, -0.35, v.dentro);
    else if (Math.floor(v.tipo) === 3 || v.tipo === 4) wj = 1;
    if (wj > 0) {
      var ang = ((P.jawOpen || 0) * 0.36) * wj;
      if (ang) { _r.subVectors(out, J); var c = Math.cos(ang), s = Math.sin(ang), yy = _r.y * c - _r.z * s, zz = _r.y * s + _r.z * c; out.set(J.x + _r.x, J.y + yy, J.z + zz); }
      out.z += (P.jawForward || 0) * 0.01 * wj; out.x += ((P.jawLeft || 0) - (P.jawRight || 0)) * 0.009 * wj;
    }
    return out;
  }

  /* ---- la geometria e le forme ---- */
  var NVt = V.length, pos = new Float32Array(NVt * 3), uv = new Float32Array(NVt * 2), fc = new Float32Array(NVt * 2), riposo = {};
  for (i = 0; i < NVt; i++) { posa(riposo, V[i], _v); pos[i * 3] = _v.x; pos[i * 3 + 1] = _v.y; pos[i * 3 + 2] = _v.z; uv[i * 2] = V[i].u; uv[i * 2 + 1] = V[i].v; fc[i * 2] = V[i].fx; fc[i * 2 + 1] = V[i].fy; }
  var I = [];
  for (j = 0; j < NV; j++) for (i = 0; i < NU; i++) {
    var i2 = (i + 1) % NU, a1 = idx[j][i][1], b1 = idx[j][i2][1], c1 = idx[j + 1][i2][0], d1 = idx[j + 1][i][0];
    I.push(a1, b1, c1, a1, c1, d1);
  }
  DENTRO.forEach(function (f) { I.push(f[0], f[1], f[2], f[0], f[2], f[3]); });
  var nPelle = I.length;
  CIGLIA.forEach(function (f) { I.push(f[0], f[1], f[2], f[0], f[2], f[1]); });
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('fc', new THREE.BufferAttribute(fc, 2));
  var tipo = new Float32Array(NVt); for (i = 0; i < NVt; i++) tipo[i] = V[i].tipo;
  geo.setAttribute('tipo', new THREE.BufferAttribute(tipo, 1));
  geo.setIndex(I);
  geo.computeVertexNormals();
  var nRiposo = geo.attributes.normal.array.slice();
  // le forme: le 52, poi i visemi, poi le espressioni
  var tutte = NOMI.map(function (n) { var o = {}; o[n] = 1; return [n, o]; });
  Object.keys(VISEMI).forEach(function (k) { tutte.push(['viseme_' + k, VISEMI[k]]); });
  Object.keys(EXTRA).forEach(function (k) { tutte.push(['x_' + k, EXTRA[k]]); });
  var MP = [], MN = [], indice = {};
  var tmp = new THREE.BufferGeometry(); tmp.setIndex(I);
  tutte.forEach(function (x, k) {
    var P = x[1], dp = new Float32Array(NVt * 3), pp = new Float32Array(NVt * 3);
    for (var i3 = 0; i3 < NVt; i3++) { posa(P, V[i3], _v); pp[i3 * 3] = _v.x; pp[i3 * 3 + 1] = _v.y; pp[i3 * 3 + 2] = _v.z; dp[i3 * 3] = _v.x - pos[i3 * 3]; dp[i3 * 3 + 1] = _v.y - pos[i3 * 3 + 1]; dp[i3 * 3 + 2] = _v.z - pos[i3 * 3 + 2]; }
    tmp.setAttribute('position', new THREE.BufferAttribute(pp, 3)); tmp.deleteAttribute('normal'); tmp.computeVertexNormals();
    var nn = tmp.attributes.normal.array, dn = new Float32Array(NVt * 3); for (i3 = 0; i3 < NVt * 3; i3++) dn[i3] = nn[i3] - nRiposo[i3];
    MP.push(new THREE.BufferAttribute(dp, 3)); MN.push(new THREE.BufferAttribute(dn, 3)); indice[x[0]] = k;
  });
  geo.morphAttributes.position = MP; geo.morphAttributes.normal = MN; geo.morphTargetsRelative = true;
  geo.addGroup(0, nPelle, 0); geo.addGroup(nPelle, I.length - nPelle, 1);
  geo.computeBoundingSphere(); geo.boundingSphere.radius *= 1.3;

  /* ---- i materiali ---- */
  var tex = new THREE.CanvasTexture(dipingi(S, forma0)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  var U = { uRughe: { value: new THREE.Vector4() }, uRughe2: { value: new THREE.Vector4() }, uGlitch: { value: S.glitch ? 1 : 0 }, uTempo: { value: 0 }, uBocca: { value: new THREE.Vector4(MY, MW, EX, EY) } };
  var pelle = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.52, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color(0.9, 0.35, 0.28), clearcoat: S.trucco ? 0.15 : 0.05, clearcoatRoughness: 0.4 });
  pelle.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 fc; attribute float tipo; varying vec2 vFc; varying float vTipo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFc = fc; vTipo = tipo;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 uRughe, uRughe2, uBocca; uniform float uGlitch, uTempo; varying vec2 vFc; varying float vTipo;\n' +
      'float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' +
      'float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hh(i), hh(i + vec2(1,0)), f.x), mix(hh(i + vec2(0,1)), hh(i + vec2(1,1)), f.x), f.y); }\n' +
      // le rughe che vengono con le espressioni: fronte (sopracciglia su), zampe di gallina (sorriso, strizza), naso-labbro (sorriso), fra le sopracciglia (aggrotta)
      'float rughe(vec2 p){ float MY = uBocca.x, MW = uBocca.y, EX = uBocca.z, EY = uBocca.w, ax = abs(p.x), h = 0.0;\n' +
      '  h += uRughe.x * sin(p.y * 900.0 + sin(p.x * 120.0) * 2.0) * smoothstep(EY + 0.035, EY + 0.05, p.y) * (1.0 - smoothstep(EY + 0.075, EY + 0.085, p.y)) * (1.0 - smoothstep(0.04, 0.06, ax));\n' +
      '  float zg = atan(p.y - EY, ax - EX - 0.02); h += uRughe.y * sin(zg * 14.0) * exp(-pow((length(vec2(ax - EX - 0.026, p.y - EY)) - 0.006) / 0.006, 2.0)) * step(EX + 0.02, ax);\n' +
      '  float nl = ax - (MW + 0.006 + (p.y - MY) * 0.35); h -= uRughe.z * exp(-nl * nl / 0.000006) * smoothstep(MY - 0.012, MY, p.y) * (1.0 - smoothstep(MY + 0.03, MY + 0.04, p.y)) * 2.0;\n' +
      '  h += uRughe.w * sin(ax * 1300.0) * exp(-ax * ax / 0.00006) * exp(-pow((p.y - EY - 0.018) / 0.01, 2.0));\n' +
      '  return h * 0.0006 + (nn(p * 1800.0) - 0.5) * 0.00006 + (nn(p * 500.0) - 0.5) * 0.00008; }')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (vTipo < 0.5) { float b = rughe(vFc); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float bx = dFdx(b), by = dFdy(b); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 gg = sign(det) * (bx * r1 + by * r2); normal = normalize(abs(det) * normal - gg); }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness; if (vTipo > 0.5 && vTipo < 1.5) roughnessFactor = 0.18; if (vTipo > 1.5 && vTipo < 3.45) roughnessFactor = fract(vTipo) > 0.2 ? 0.35 : 0.16; if (vTipo > 3.5 && vTipo < 4.5) roughnessFactor = 0.3;\n' +
        ' if (vTipo < 0.5) { float lb = exp(-pow((vFc.y - uBocca.x) / 0.007, 2.0)) * exp(-pow(vFc.x / uBocca.y, 4.0)); roughnessFactor = mix(roughnessFactor, 0.28, lb); }')
      .replace('#include <map_fragment>', '#include <map_fragment>\n' +
        ' if (vTipo > 0.5 && vTipo < 1.5) diffuseColor.rgb = vec3(0.16, 0.02, 0.025);\n' +
        ' if (vTipo > 1.5 && vTipo < 3.45) { if (fract(vTipo) > 0.2) diffuseColor.rgb = mix(vec3(0.62, 0.24, 0.26), vec3(0.78, 0.38, 0.40), vFc.y); else { float hy = vFc.y; diffuseColor.rgb = mix(vec3(0.80, 0.74, 0.60), vec3(0.93, 0.91, 0.86), smoothstep(0.0, 0.5, hy)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.76, 0.80), smoothstep(0.82, 1.0, hy) * 0.55); diffuseColor.rgb *= 1.0 - 0.06 * vFc.x / 7.0; } }\n' +
        ' if (vTipo > 3.5 && vTipo < 4.5) diffuseColor.rgb = vec3(0.55, 0.16, 0.17);\n' +
        ' if (vTipo > 4.5) diffuseColor.rgb = vec3(0.015);')
      // la pelle trasparente (finta): la luce passa ai bordi e nelle zone sottili, rossa
      .replace('#include <opaque_fragment>', ' if (vTipo < 0.5) { float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5); outgoingLight += diffuseColor.rgb * vec3(0.55, 0.12, 0.06) * fres * 0.45; }\n' +
        '   if (vTipo > 0.5 && vTipo < 1.5) outgoingLight = diffuseColor.rgb * 0.35;\n   if (vTipo > 1.5 && vTipo < 4.5) { float lu = dot(outgoingLight, vec3(0.3, 0.59, 0.11)); outgoingLight = diffuseColor.rgb * lu * 1.15; }\n if (uGlitch > 0.5) { float l = dot(outgoingLight, vec3(0.3, 0.55, 0.15)); float q = floor(l * 7.0 + 0.5) / 7.0; float ban = step(0.5, fract(vFc.y * 260.0 + uTempo * 0.7));\n' +
        '   vec3 pal = mix(vec3(0.05, 0.04, 0.16), vec3(0.45, 0.42, 0.85), smoothstep(0.05, 0.4, q)); pal = mix(pal, vec3(0.75, 0.95, 0.55), smoothstep(0.45, 0.8, q)); pal = mix(pal, vec3(0.95, 0.9, 1.0), smoothstep(0.8, 1.0, q));\n' +
        '   float bordo = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0); pal = mix(pal, vec3(0.1, 0.05, 0.35), bordo * 0.8);\n' +
        '   if (vTipo < 0.5) outgoingLight = mix(outgoingLight, pal * (0.92 + 0.08 * ban), 0.88); }\n#include <opaque_fragment>');
  };
  pelle.customProgramCacheKey = function () { return 'faccia-pelle-' + (S.glitch ? 'g' : 'n'); };
  var ciglia = new THREE.MeshBasicMaterial({ color: 0x080605, side: THREE.DoubleSide });
  var mesh = new THREE.Mesh(geo, [pelle, ciglia]);
  mesh.castShadow = mesh.receiveShadow = true;

  /* ---- gli occhi: bulbi veri, girano dentro le palpebre ---- */
  var texO = new THREE.CanvasTexture(texOcchio(S.iride, S.vene, S.rossi)); texO.colorSpace = THREE.SRGBColorSpace; texO.anisotropy = 8;
  var matO = new THREE.MeshPhysicalMaterial({ map: texO, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.38 });
  var bulbi = occhi.map(function (E) {
    var gg = new THREE.SphereGeometry(RE, 48, 32), p = gg.attributes.position, uvv = gg.attributes.uv;
    for (var k = 0; k < p.count; k++) {   // la cornea in fuori; le uv centrate sul davanti
      var x = p.getX(k) / RE, y = p.getY(k) / RE, z = p.getZ(k) / RE, th2 = Math.acos(cl(z, -1, 1)), ph2 = Math.atan2(y, x), bump = th2 < 0.42 ? 1 + 0.045 * Math.pow(Math.cos(th2 / 0.42 * Math.PI / 2), 2) : 1;
      p.setXYZ(k, x * RE * bump, y * RE * bump, z * RE * bump); uvv.setXY(k, 0.5 + 0.5 * (th2 / Math.PI) * Math.cos(ph2), 0.5 + 0.5 * (th2 / Math.PI) * Math.sin(ph2));
    }
    gg.computeVertexNormals();
    var m = new THREE.Mesh(gg, matO); m.position.copy(E); m.castShadow = false; m.receiveShadow = true; return m;
  });

  /* ---- la testa, il collo, il corpo, i capelli o il cappuccio ---- */
  var testa = new THREE.Group(); testa.add(mesh); bulbi.forEach(function (b) { testa.add(b); });
  var perno = new THREE.Group(); perno.position.set(0, -0.12, -0.01); testa.position.set(0, 0.12, 0.01); perno.add(testa);
  var gruppo = new THREE.Group(); gruppo.add(perno);
  var corpo = busto(S); gruppo.add(corpo);
  if (S.cappuccio) testa.add(cappuccio(S, forma0, corpo));
  if (S.lunghi || S.corti || S.cappuccio) testa.add(capelli(S, forma0));
  if (S.nasoRosso) { var nr = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0xb3120f, roughness: 0.3, clearcoat: 0.6 })); nr.position.set(0, MY + 0.041, forma0(0, Math.asin((MY + 0.04) / ry))[2] + 0.011 * S.naso + 0.006); testa.add(nr); }
  return {
    gruppo: gruppo, perno: perno, testa: testa, mesh: mesh, occhi: bulbi, indice: indice, stile: nomeStile, S: S, U: U, materiali: [pelle, matO],
    tri: I.length / 3, forme: tutte.length, nPelle: nPelle, RE: RE,
    dati: function () { return V.map(function (v) { return [v.fw || 0, v.collo || 0, v.inOcchio ? 1 : 0, v.tipo, v.lato || 0]; }); },   // per gli strumenti (Blender): peso del viso, collo, occhio, tipo, lato del taglio
    metti: function (pesi) {   // pesi: {nome: 0..1}; i visemi come 'viseme_aa', le espressioni come 'x_rabbia'
      var inf = mesh.morphTargetInfluences;
      for (var k in pesi) { var n2 = indice[k]; if (n2 != null) inf[n2] = pesi[k]; }
      // gli occhi: girano coi blendshape dello sguardo
      [0, 1].forEach(function (oc) {
        var L = oc ? 'Left' : 'Right', sgn = oc ? 1 : -1, P = pesi;
        var yaw = ((P['eyeLookOut' + L] || 0) - (P['eyeLookIn' + L] || 0)) * 0.6 * sgn, pitch = ((P['eyeLookDown' + L] || 0) - (P['eyeLookUp' + L] || 0)) * 0.42;
        bulbi[oc].rotation.set(pitch, yaw, 0, 'YXZ');
      });
      var w = function (n) { return pesi[n] || 0; };
      U.uRughe.value.set(w('browInnerUp') + 0.5 * (w('browOuterUpLeft') + w('browOuterUpRight')), Math.max(w('mouthSmileLeft'), w('mouthSmileRight'), w('eyeSquintLeft'), w('eyeSquintRight'), w('cheekSquintLeft')), Math.max(w('mouthSmileLeft'), w('mouthSmileRight')) * 0.8 + w('noseSneerLeft') * 0.5, Math.max(w('browDownLeft'), w('browDownRight')));
    }
  };
}

/* ---------------- il busto: le spalle, il collo dell'abito ---------------- */
function busto(S) {
  var pts = [], N = 40, M = 14, pos = [], ind = [];
  for (var j = 0; j <= M; j++) {
    var q = j / M, y = -0.15 - q * 0.33, w = 0.048 + 0.17 * Math.pow(Math.min(1, q * 2.2), 0.6), d = 0.042 + 0.08 * Math.pow(Math.min(1, q * 2.5), 0.7);
    for (var i = 0; i < N; i++) { var a = i / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); pos.push(w * Math.sign(s) * Math.pow(Math.abs(s), 0.65), y - (q > 0.3 ? 0.03 * Math.pow(Math.abs(s), 3) : 0), -0.015 + d * c); }
  }
  for (j = 0; j < M; j++) for (i = 0; i < N; i++) { var a1 = j * N + i, b = j * N + (i + 1) % N, c1 = (j + 1) * N + (i + 1) % N, d1 = (j + 1) * N + i; ind.push(a1, d1, c1, a1, c1, b); }
  var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setIndex(ind); g2.computeVertexNormals();
  var m = new THREE.Mesh(g2, matStoffa(S.corpo)); m.castShadow = m.receiveShadow = true; return m;
}
function matStoffa(col) {
  var m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col), roughness: 0.92, side: THREE.DoubleSide });
  m.onBeforeCompile = function (sh) {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.85 + 0.3 * fract(sin(dot(floor(vOP * 900.0), vec3(12.9, 78.2, 37.7))) * 43758.5) * 0.4;');
  };
  return m;
}
/* ---------------- il cappuccio (il bimbo): un guscio intorno alla testa, aperto sul viso ---------------- */
function cappuccio(S, forma0, corpo) {
  var NU = 72, NV = 40, pos = [], ind = [], dentro = [];
  for (var j = 0; j <= NV; j++) {
    var q = j / NV, ph = -1.15 + (Math.PI / 2 + 1.15) * q;
    for (var i = 0; i <= NU; i++) {
      var th = -Math.PI + 2 * Math.PI * i / NU, f = forma0(th, Math.max(ph, -0.9));
      var fx = f[0], fy = f[1], c = Math.cos(th);
      var faccia = c > 0 ? Math.pow(fx / 0.071, 2) + Math.pow((fy + 0.003) / 0.093, 2) : 9;
      var off = 0.016 + 0.018 * (1 - c) / 2 + 0.012 * Math.max(0, Math.sin(ph)) + (ph < -0.9 ? (-0.9 - ph) * 0.25 : 0);
      var nx = f[0] / (S.rx * S.rx), ny = f[1] / (S.ry * S.ry), nz = f[2] / (S.rz * S.rz), l = Math.hypot(nx, ny, nz);
      var y = ph < -0.9 ? fy - (-0.9 - ph) * 0.35 : fy;
      // il bordo: si piega verso il viso
      var bordo = Math.max(0, 1 - Math.abs(faccia - 1) / 0.25) * (faccia > 1 ? 1 : 0);
      pos.push(f[0] + nx / l * off * (1 - 0.4 * bordo), y + ny / l * off, f[2] + nz / l * off * (1 - 0.4 * bordo) - 0.004 * bordo);
      dentro.push(faccia < 1 ? 1 : 0);
    }
  }
  var W = NU + 1;
  for (j = 0; j < NV; j++) for (i = 0; i < NU; i++) { var a = j * W + i, b = a + 1, c2 = a + W + 1, d = a + W; if (dentro[a] || dentro[b] || dentro[c2] || dentro[d]) continue; ind.push(a, b, c2, a, c2, d); }
  var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setIndex(ind); g2.computeVertexNormals();
  var m = new THREE.Mesh(g2, matStoffa('#0a0a0c')); m.castShadow = m.receiveShadow = true; return m;
}
/* ---------------- i capelli ---------------- */
function capelli(S, forma0) {
  var pos = [], uv = [], ind = [], NU = 96, NV = 30;
  var mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(S.capelli), roughness: 0.45, side: THREE.DoubleSide });
  mat.onBeforeCompile = function (sh) {   // le ciocche: righe sottili lungo la caduta, riflesso a bande
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n float st = fract(sin(floor(vUv.x * 900.0) * 91.7) * 4375.5); diffuseColor.rgb *= 0.55 + 0.9 * st * (0.6 + 0.4 * sin(vUv.y * 40.0 + st * 6.0));')
      .replace('#include <common>', '#include <common>\nvarying vec2 vUv;');
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUv = uv;');
  };
  function cuffia(off, attaccatura, lunghi) {
    var b = pos.length / 3;
    for (var j = 0; j <= NV; j++) {
      var q = j / NV;
      for (var i = 0; i <= NU; i++) {
        var th = -Math.PI + 2 * Math.PI * i / NU, c = Math.cos(th);
        var ph = mix(attaccatura(th), Math.PI / 2 - 0.01, q), f = forma0(th, ph);
        var nx = f[0] / (S.rx * S.rx), ny = f[1] / (S.ry * S.ry), nz = f[2] / (S.rz * S.rz), l = Math.hypot(nx, ny, nz), o = off * (1 + 0.25 * Math.sin(th * 9 + q * 4));
        pos.push(f[0] + nx / l * o, f[1] + ny / l * o, f[2] + nz / l * o); uv.push(i / NU, q);
      }
    }
    for (j = 0; j < NV; j++) for (i = 0; i < NU; i++) { var a = b + j * (NU + 1) + i; ind.push(a, a + 1, a + NU + 2, a, a + NU + 2, a + NU + 1); }
  }
  if (S.lunghi) {
    // la calotta con la riga in mezzo, poi la tenda che scende fino al petto (davanti alle spalle ai lati del viso)
    cuffia(0.007, function (th) { var c = Math.cos(th); return c > 0.55 ? 0.62 - 0.08 * Math.abs(Math.sin(th)) : c > 0 ? 0.25 : -0.55; }, true);
    var b0 = pos.length / 3, NC = 80, NL = 26;
    for (var k = 0; k <= NC; k++) {
      var th2 = -2.55 + 5.1 * k / NC; if (Math.abs(th2) < 0.02) th2 = 0.02;
      var th3 = th2 > 0 ? Math.PI - (Math.PI - 0.62) * (1 - th2 / 2.55) : -Math.PI + (Math.PI - 0.62) * (1 + th2 / 2.55);
      for (var j2 = 0; j2 <= NL; j2++) {
        var q2 = j2 / NL, ph2 = mix(0.5, -0.5, Math.min(1, q2 * 2.2)), f2 = forma0(th3, ph2), avanti = Math.cos(th3) > 0;
        var r = 1 + 0.12 + q2 * 0.55 * (avanti ? 0.6 : 1), y = q2 < 0.45 ? f2[1] + 0.006 : f2[1] - (q2 - 0.45) * 0.42;
        var x = f2[0] * r * (q2 > 0.45 ? 1 + (q2 - 0.45) * 0.9 : 1), z = (q2 > 0.45 ? mix(f2[2], avanti ? 0.04 : -0.06, (q2 - 0.45) * 1.5) : f2[2] * 1.12);
        pos.push(x, y, z); uv.push(k / NC * 3.1, q2);
      }
    }
    for (k = 0; k < NC; k++) for (j2 = 0; j2 < NL; j2++) { var a2 = b0 + k * (NL + 1) + j2; ind.push(a2, a2 + NL + 1, a2 + NL + 2, a2, a2 + NL + 2, a2 + 1); }
  } else if (S.corti) {
    cuffia(0.006, function (th) { var c = Math.cos(th); return c > 0.6 ? 0.72 : c > 0 ? 0.25 : -0.5; });
  } else if (S.cappuccio) {
    // la frangia sotto il cappuccio
    cuffia(0.005, function (th) { var c = Math.cos(th); return c > 0.5 ? 0.42 + 0.06 * Math.sin(th * 23) : 0.2; });
  }
  var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setIndex(ind); g2.computeVertexNormals();
  var m = new THREE.Mesh(g2, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

/* ---------------- la pelle dipinta: (u, v) = (longitudine, latitudine) ---------------- */
function dipingi(S, forma0) {
  var W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H;
  var x = c.getContext('2d');
  // dalla faccia (fx, fy) alla tela
  function P(fx, fy) {
    var ph = Math.asin(cl(fy / (fy < 0 ? S.ry * 0.98 : S.ry), -1, 1)), f = forma0(0.0001, ph), kx = f[0] / Math.sin(0.0001) || S.rx * Math.cos(ph);
    var th = Math.asin(cl(fx / Math.max(1e-4, kx), -1, 1));
    return [(0.5 + th / (2 * Math.PI)) * W, (1 - (0.5 + ph / Math.PI)) * H];
  }
  function ell(fx, fy, rx, ry, col, blur) { var p = P(fx, fy), q = P(fx + rx, fy + ry); x.save(); x.filter = blur ? 'blur(' + blur + 'px)' : 'none'; x.fillStyle = col; x.beginPath(); x.ellipse(p[0], p[1], Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]), 0, 0, 7); x.fill(); x.restore(); }
  function poli(pts, col, blur) { x.save(); x.filter = blur ? 'blur(' + blur + 'px)' : 'none'; x.fillStyle = col; x.beginPath(); pts.forEach(function (pp, i) { var q = P(pp[0], pp[1]); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.closePath(); x.fill(); x.restore(); }
  // la pelle, con le chiazze leggere
  x.fillStyle = S.pelle; x.fillRect(0, 0, W, H);
  for (var i = 0; i < 900; i++) { var rx = Math.random() * W, ry = Math.random() * H, r = 4 + Math.random() * 30; x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '160,70,60' : '255,240,230') + ',' + (0.02 + Math.random() * 0.03) + ')'; x.beginPath(); x.arc(rx, ry, r, 0, 7); x.fill(); }
  var MY = S.MY, MW = S.mw, EX = S.ex, EY = S.ey;
  // le guance, le palpebre un po' piu' scure, il naso
  ell(0.04, EY - 0.032, 0.02, 0.015, S.guance + '88', 18); ell(-0.04, EY - 0.032, 0.02, 0.015, S.guance + '88', 18);
  ell(EX, EY + 0.004, 0.02, 0.012, 'rgba(120,60,70,.18)', 10); ell(-EX, EY + 0.004, 0.02, 0.012, 'rgba(120,60,70,.18)', 10);
  ell(0, MY + 0.04, 0.01, 0.008, 'rgba(190,90,80,.25)', 8);
  // le sopracciglia
  [-1, 1].forEach(function (s) {
    var pts = []; for (var k = 0; k <= 12; k++) { var u = k / 12, xx = s * (0.012 + u * 0.035), yy = EY + 0.02 + 0.008 * Math.sin(u * Math.PI * 0.9) - (S.rossi ? 0 : 0.002 * u); pts.push([xx, yy + 0.0028 * (1 - u * 0.6)]); }
    for (k = 12; k >= 0; k--) { var u2 = k / 12, x2 = s * (0.012 + u2 * 0.035), y2 = EY + 0.02 + 0.008 * Math.sin(u2 * Math.PI * 0.9) - (S.rossi ? 0 : 0.002 * u2); pts.push([x2, y2 - 0.0028 * (1 - u2 * 0.6) * (S.rossi ? 0.6 : 1)]); }
    poli(pts, S.trucco ? 'rgba(90,60,40,.55)' : S.rossi ? 'rgba(20,12,10,.9)' : 'rgba(40,26,18,.85)', 1.5);
  });
  // le labbra
  var lab = S.rossetto || '#b56a64';
  [[0.0055, 0.006], [-0.0068, 0.0078]].forEach(function (L) { ell(0, MY + L[0], MW * 0.95, Math.abs(L[1]), lab, 3); });
  if (S.barba) { for (i = 0; i < 9000; i++) { var bx = (Math.random() - 0.5) * 0.12, by = MY - 0.06 + Math.random() * 0.075; if (Math.abs(bx) > 0.055 + (by - MY) * 0.4 || (Math.abs(bx) < MW * 1.1 && Math.abs(by - MY) < 0.01)) continue; var p = P(bx, by); x.fillStyle = 'rgba(30,20,15,' + (0.15 + Math.random() * 0.25) + ')'; x.fillRect(p[0], p[1], 1.6, 1.6); } }
  if (S.trucco === 'clown') {
    // il bianco intorno agli occhi (due archi), i triangoli blu sopra, le lacrime sotto, la bocca rossa dipinta piu' larga
    [-1, 1].forEach(function (s) {
      ell(s * EX, EY + 0.008, 0.019, 0.018, 'rgba(250,250,248,.95)', 2);
      poli([[s * EX - 0.006, EY + 0.012], [s * EX + 0.006, EY + 0.012], [s * EX, EY + 0.029]], '#1d63b8', 1);
      poli([[s * EX - 0.0025, EY - 0.012], [s * EX + 0.0025, EY - 0.012], [s * EX + 0.001, EY - 0.04], [s * EX - 0.001, EY - 0.04]], 'rgba(40,70,130,.85)', 1.5);
      ell(s * EX, EY - 0.043, 0.0032, 0.0032, 'rgba(70,40,40,.9)', 1);
      x.save(); x.strokeStyle = 'rgba(70,40,40,.6)'; x.lineWidth = 3; var a = P(s * (EX - 0.02), EY + 0.008), b = P(s * EX, EY + 0.027), cc = P(s * (EX + 0.02), EY + 0.008); x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(b[0], b[1] - 20, cc[0], cc[1]); x.stroke(); x.restore();
    });
    var pts2 = []; for (var k2 = 0; k2 <= 20; k2++) { var u3 = k2 / 20 * 2 - 1; pts2.push([u3 * MW * 1.45, MY + 0.003 - 0.006 * u3 * u3 + 0.004 * Math.cos(u3 * 9) * 0.2]); }
    for (k2 = 20; k2 >= 0; k2--) { var u4 = k2 / 20 * 2 - 1; pts2.push([u4 * MW * 1.45, MY - 0.009 + 0.004 * u4 * u4]); }
    poli(pts2, '#c4161b', 2);
    ell(0.024, MY - 0.022, 0.0016, 0.0016, 'rgba(70,40,30,.7)', 0.5);
  }
  if (S.rossi) { [-1, 1].forEach(function (s) { ell(s * EX, EY - 0.004, 0.02, 0.011, 'rgba(110,20,30,.22)', 12); }); }
  return c;
}

/* ---------------- l'occhio: sclera, vene, iride a fibre, pupilla ---------------- */
export function texOcchio(irideHex, vene, rosso) {
  var S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  var x = c.getContext('2d'), cx = S / 2, k = 0, rnd = function () { k++; var v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  var g2 = x.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g2.addColorStop(0, '#f6f1ea'); g2.addColorStop(0.35, '#efe6dc'); g2.addColorStop(0.6, rosso ? '#e4b4aa' : '#e6d2c6'); g2.addColorStop(1, '#b46d62');
  x.fillStyle = g2; x.fillRect(0, 0, S, S);
  function vena(a, r0, w, n) {
    var r = r0, an = a; x.beginPath(); x.moveTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r);
    while (r > S * 0.14 && w > 0.2) { r -= 3 + rnd() * 5; an += (rnd() - 0.5) * 0.16; x.lineTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r); if (rnd() < 0.07 && n < 3) { x.strokeStyle = 'rgba(170,30,30,' + (0.25 + 0.35 * rnd()) + ')'; x.lineWidth = w; x.stroke(); vena(an + (rnd() - 0.5) * 0.7, r, w * 0.6, n + 1); x.beginPath(); x.moveTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r); } w *= 0.98; }
    x.strokeStyle = 'rgba(175,30,32,' + (0.3 + 0.3 * rnd()) + ')'; x.lineWidth = w; x.lineCap = 'round'; x.stroke();
  }
  for (var i = 0; i < 30 * vene; i++) vena(rnd() * 6.283, S * 0.5, 0.8 + rnd() * 1.8, 0);
  var ri = S * 0.5 * (0.42 / Math.PI) * 1.02, col = new THREE.Color(irideHex);
  var cs = function (k2, a) { var c2 = col.clone().multiplyScalar(k2); return 'rgba(' + Math.round(255 * Math.min(1, c2.r)) + ',' + Math.round(255 * Math.min(1, c2.g)) + ',' + Math.round(255 * Math.min(1, c2.b)) + ',' + a + ')'; };
  // un alone scuro intorno all'iride (piu' grande per gli occhi rossi)
  var gl = x.createRadialGradient(cx, cx, ri * 0.9, cx, cx, ri * (rosso ? 1.45 : 1.15)); gl.addColorStop(0, 'rgba(40,10,10,.5)'); gl.addColorStop(1, 'rgba(40,10,10,0)'); x.fillStyle = gl; x.beginPath(); x.arc(cx, cx, ri * 1.5, 0, 7); x.fill();
  var gi = x.createRadialGradient(cx, cx, ri * 0.25, cx, cx, ri);
  gi.addColorStop(0, cs(1.6, 1)); gi.addColorStop(0.45, cs(1.15, 1)); gi.addColorStop(0.85, cs(0.7, 1)); gi.addColorStop(1, cs(0.25, 1));
  x.fillStyle = gi; x.beginPath(); x.arc(cx, cx, ri, 0, 7); x.fill();
  for (i = 0; i < 320; i++) { var a = rnd() * 6.283, r1 = ri * (0.3 + rnd() * 0.15), r2 = ri * (0.75 + rnd() * 0.25); x.strokeStyle = rnd() < 0.5 ? cs(1.9, 0.35) : cs(0.3, 0.4); x.lineWidth = 0.6 + rnd() * 1.3; x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1); x.quadraticCurveTo(cx + Math.cos(a + 0.1) * (r1 + r2) / 2, cx + Math.sin(a + 0.1) * (r1 + r2) / 2, cx + Math.cos(a) * r2, cx + Math.sin(a) * r2); x.stroke(); }
  x.strokeStyle = 'rgba(10,6,4,.8)'; x.lineWidth = ri * 0.1; x.beginPath(); x.arc(cx, cx, ri * 0.96, 0, 7); x.stroke();
  var gp = x.createRadialGradient(cx, cx, 0, cx, cx, ri * 0.36); gp.addColorStop(0, '#000'); gp.addColorStop(0.85, '#020101'); gp.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gp; x.beginPath(); x.arc(cx, cx, ri * 0.36, 0, 7); x.fill();
  return c;
}

/* ======================= IL PALCO: la faccia illuminata, pronta da disegnare ======================= */
export function Palco(W, H, canvas) {
  var r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  var scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, W / H, 0.05, 10);
  cam.position.set(0, 0.0, 0.62); cam.lookAt(0, -0.02, 0);
  var chiave = new THREE.SpotLight(0xffe2c8, 6, 4, 0.28, 0.7, 1.5); chiave.position.set(0.35, 0.35, 0.6); chiave.castShadow = true; chiave.shadow.mapSize.set(2048, 2048); chiave.shadow.camera.near = 0.3; chiave.shadow.camera.far = 1.6; chiave.shadow.bias = -0.0001; chiave.shadow.normalBias = 0.0006; chiave.shadow.radius = 3;
  var riemp = new THREE.HemisphereLight(0xa0b4ff, 0x402018, 1.1); var davanti = new THREE.DirectionalLight(0xfff0e8, 0.7); davanti.position.set(-0.2, 0.05, 1);
  var contro = new THREE.SpotLight(0xff2a14, 5, 4, 0.6, 0.8, 1.5); contro.position.set(-0.45, 0.25, -0.45);
  var contro2 = new THREE.SpotLight(0x70ff9a, 1.6, 4, 0.6, 0.8, 1.5); contro2.position.set(0.5, 0.1, -0.4);
  var basso = new THREE.PointLight(0xffd0b0, 0.25, 2, 2); basso.position.set(0, -0.3, 0.4);
  [chiave, contro, contro2].forEach(function (l) { l.target.position.set(0, 0, 0); scena.add(l.target); });
  scena.add(chiave, riemp, davanti, contro, contro2, basso);
  this.r = r; this.scena = scena; this.cam = cam; this.luci = { chiave: chiave, contro: contro, contro2: contro2, riemp: riemp };
}
/* ---- il filtro VHS: bianco e nero, l'unico colore che resta e' il rosso; righe, rumore, sbavature, nastro che trema ---- */
var VHS_FS = [
  'uniform sampler2D tScena; uniform vec2 uRis; uniform float uTempo, uEsp; varying vec2 vUv;',
  'float h1(float n) { return fract(sin(n) * 43758.5453); }',
  'float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
  'vec3 neutro(vec3 c) { c *= uEsp; float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float pk = max(c.r, max(c.g, c.b));',
  '  if (pk < 0.76) return c; float d = 0.24; float np = 1. - d * d / (pk + d - 0.76); c *= np / pk; float g = 1. - 1. / (0.15 * (pk - np) + 1.); return mix(c, vec3(np), g); }',
  'vec3 srgb(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - 0.055, step(0.0031308, c)); }',
  'vec3 prendi(vec2 uv) { return srgb(neutro(texture2D(tScena, uv).rgb)); }',
  'void main() {',
  '  vec2 uv = vUv; float t = uTempo, riga = floor(uv.y * 240.);',
  '  uv.x += (h1(riga + floor(t * 30.) * 7.) - 0.5) * 0.0016;',                              // ogni riga trema un poco
  '  float fascia = fract(t * 0.07); float bf = smoothstep(0.035, 0., abs(uv.y - (1. - fascia)));',   // la fascia del tracking che scende
  '  uv.x += bf * (h1(riga * 3.1 + t) - 0.3) * 0.012;',
  '  float fondo = smoothstep(0.035, 0., uv.y); uv.x += fondo * (h1(riga + t * 50.) - 0.5) * 0.03;',    // lo sfrangiato in basso
  '  vec2 px = vec2(1. / uRis.x, 0.);',
  '  vec3 c = prendi(uv) * 0.4 + (prendi(uv - px) + prendi(uv + px)) * 0.2 + (prendi(uv - 2. * px) + prendi(uv + 2. * px)) * 0.1;',
  '  vec3 cc = vec3(0.); for (int i = -4; i <= 4; i++) cc += prendi(uv - px * (float(i) * 2.5 + 5.));',  // il colore sbava a destra
  '  cc /= 9.;',
  '  float Y = dot(c, vec3(0.299, 0.587, 0.114));',
  '  float sat = (cc.r - max(cc.g, cc.b)) / max(cc.r, 0.001);',
  '  float rosso = smoothstep(0.42, 0.62, sat) * smoothstep(0.12, 0.3, cc.r) * (1. - smoothstep(0.15, 0.35, abs(cc.g - cc.b) / max(cc.r, 0.001)));',
  '  Y = smoothstep(0.03, 0.97, Y);',                                                                  // un po' di contrasto
  '  vec3 o = mix(vec3(Y), vec3(max(Y, cc.r) * 1.05, Y * 0.18, Y * 0.16), rosso);',
  '  o *= 0.88 + 0.12 * sin(vUv.y * uRis.y * 3.14159);',                                                // le righe
  '  o += (h2(vUv * uRis + t * 61.) - 0.5) * 0.09 + bf * h2(vUv * uRis * 0.5 + t) * 0.25;',            // la grana e la fascia
  '  for (int k = 0; k < 2; k++) {',                                                                       // poche onde colorate (viola, verde, giallo)
  '    float fk = float(k), per = 5.3 + fk * 3.7, ph = fract(t / per + fk * 0.41); float on = step(ph, 0.22);',
  '    float yc = 1. - ph / 0.22, w = 0.025 + 0.02 * h1(floor(t / per) + fk), dy = (vUv.y - yc) / w;',
  '    float b = exp(-dy * dy) * on; float ond = sin(vUv.x * 40. + t * 9. + dy * 3.) * 0.5 + 0.5;',
  '    vec3 col = h1(floor(t / per) * 3. + fk) < 0.33 ? vec3(0.6, 0.2, 0.9) : (h1(floor(t / per) * 3. + fk) < 0.66 ? vec3(0.2, 0.9, 0.35) : vec3(0.95, 0.85, 0.2));',
  '    o = mix(o, o * 0.6 + col * (0.35 + 0.5 * Y) * ond, b * 0.55);',
  '  }',
  '  float gl = step(0.985, h1(floor(t * 8.))) * step(abs(vUv.y - h1(floor(t * 8.) + 2.)), 0.03);',      // ogni tanto un blocco che salta
  '  o = mix(o, prendi(vUv + vec2(0.03, 0.)) * vec3(0.9, 0.95, 1.1), gl * 0.7);',
  '  vec2 q = vUv - 0.5; o *= 1. - dot(q, q) * 0.9;',                                                   // la vignetta
  '  gl_FragColor = vec4(clamp(o, 0., 1.), 1.);',
  '}'].join('\n');
Palco.prototype.filtro = function (acceso) {
  this.vhs = acceso;
  // col filtro le luci di contorno diventano bianche: il rosso deve venire solo dalle cose rosse
  this.luci.contro.color.set(acceso ? 0xffffff : 0xff2a14); this.luci.contro2.color.set(acceso ? 0xffffff : 0x70ff9a);
  if (acceso && !this.rt) {
    var s = this.r.getSize(new THREE.Vector2());
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 });
    this.mVhs = new THREE.ShaderMaterial({ uniforms: { tScena: { value: this.rt.texture }, uRis: { value: s }, uTempo: { value: 0 }, uEsp: { value: 1.05 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: VHS_FS, depthTest: false, depthWrite: false });
    this.sVhs = new THREE.Scene(); this.sVhs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mVhs)); this.cVhs = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
};
Palco.prototype.metti = function (f) { if (this.f) this.scena.remove(this.f.gruppo); this.f = f; if (f) this.scena.add(f.gruppo); };
Palco.prototype.misura = function (W, H) { this.r.setSize(W, H, false); if (this.rt) { this.rt.setSize(W, H); this.mVhs.uniforms.uRis.value.set(W, H); } this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); };
Palco.prototype.disegna = function (t) {
  if (this.f) this.f.U.uTempo.value = t || 0;
  if (this.vhs) { this.r.setRenderTarget(this.rt); this.r.render(this.scena, this.cam); this.r.setRenderTarget(null); this.mVhs.uniforms.uTempo.value = t || 0; this.r.render(this.sVhs, this.cVhs); }
  else this.r.render(this.scena, this.cam);
  return this.r.domElement;
};

/* ======================= LA FACCIA VERA: la testa in codice adattata a una testa generata (clown, gotica) =======================
   dati: { pos: Float32Array (le posizioni adattate, nel sistema della testa), occhi: [[x,y,z],[x,y,z]], kOcchi }
   pelle: la texture trasferita (stesse uv della testa); corpo: capelli, cappuccio, spalle della testa generata (Object3D) */
export function monta(f, dati, pelle, corpo) {
  var g = f.mesh.geometry, P = g.attributes.position;
  P.array.set(dati.pos); P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.3;
  f.occhi.forEach(function (o, i) { o.position.fromArray(dati.occhi[i]); o.scale.setScalar(dati.kOcchi || 1); });
  f.testa.children.forEach(function (o) { if (o !== f.mesh && f.occhi.indexOf(o) < 0) o.visible = false; });
  f.gruppo.children.forEach(function (o) { if (o !== f.perno) o.visible = false; });
  var m = f.mesh.material[0]; pelle.colorSpace = THREE.SRGBColorSpace; pelle.anisotropy = 8; m.map = pelle; m.needsUpdate = true;
  if (corpo) {
    corpo.traverse(function (o) { if (o.isMesh) { o.castShadow = o.receiveShadow = true; var mm = o.material; if (mm) { mm.metalness = 0; mm.metalnessMap = null; mm.roughness = 0.85; mm.needsUpdate = true; } } });
    f.testa.add(corpo); f.corpo = corpo;
  }
  return f;
}

/* ======================= LA SCANSIONE ANIMATA: il modello generato (clown, gotica) si muove con le forme della testa in codice =======================
   scena: il glb con due mesh, 'viso' (si muove) e 'resto' (capelli, cappuccio, spalle); bin: gli spostamenti di ogni forma
   (per forma: indici uint32 dei vertici di 'viso', poi spostamenti int16 x,y,z da moltiplicare per dati.q).
   Della testa in codice restano solo la bocca dentro (cavita', denti, gengive, lingua) e gli occhi. */
export function animaScansione(f, dati, scena, bin) {
  var g = f.mesh.geometry, P = g.attributes.position;
  P.array.set(dati.pos); P.needsUpdate = true; g.computeVertexNormals();
  var tipo = g.attributes.tipo.array, I = g.index.array, tieni = [];
  for (var i = 0; i < f.nPelle; i += 3) { var tp = tipo[I[i]]; if (tp > 0.5 && tp < 4.5) tieni.push(I[i], I[i + 1], I[i + 2]); }
  g.setIndex(tieni); g.clearGroups(); g.addGroup(0, tieni.length, 0); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5;
  f.occhi.forEach(function (o, k) { o.position.fromArray(dati.occhi[k]); o.scale.setScalar(dati.kO ? dati.kO[k] : (dati.kOcchi || 1)); });
  f.testa.children.forEach(function (o) { if (o !== f.mesh && f.occhi.indexOf(o) < 0) o.visible = false; });
  f.gruppo.children.forEach(function (o) { if (o !== f.perno) o.visible = false; });
  var viso = null;
  scena.traverse(function (o) {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = !/[?&]noombra/.test(location.search);
    var mm = o.material; if (mm) { mm.metalness = 0; mm.metalnessMap = null; mm.roughness = 0.6; mm.needsUpdate = true; }
    if (/[?&]piatto/.test(location.search) && mm) o.material = new THREE.MeshBasicMaterial({ map: mm.map });
    if (o.name === 'viso' || (o.parent && o.parent.name === 'viso')) viso = o;
  });
  if (viso) {
    var gv = viso.geometry, nV = gv.attributes.position.count, nF = g.morphAttributes.position.length, MP = [];
    for (i = 0; i < nF; i++) MP.push(new THREE.Float32BufferAttribute(new Float32Array(nV * 3), 3));
    var off = 0, q = dati.q;
    dati.forme.forEach(function (fm) {
      var n = fm[1], ix = new Uint32Array(bin.slice(off, off + 4 * n)); off += 4 * n;
      var dv = new Int16Array(bin.slice(off, off + 6 * n)); off += 6 * n;
      var k = f.indice[fm[0]]; if (k == null) return;
      var a = MP[k].array; for (var j = 0; j < n; j++) { var b = ix[j] * 3; a[b] = dv[3 * j] * q; a[b + 1] = dv[3 * j + 1] * q; a[b + 2] = dv[3 * j + 2] * q; }
    });
    gv.morphAttributes.position = MP; gv.morphTargetsRelative = true;
    viso.morphTargetInfluences = f.mesh.morphTargetInfluences; viso.morphTargetDictionary = f.mesh.morphTargetDictionary;
    gv.computeBoundingSphere(); gv.boundingSphere.radius *= 1.3; f.viso = viso;
  }
  f.testa.add(scena); f.corpo = scena;
  // le palpebre vere: un guscio sferico sopra ogni occhio che scende ruotando (la pelle della scansione da sola si strappa)
  if (dati.palpebre) {
    f.palpebre = dati.palpebre.map(function (p) {
      var Ro = p.R * 1.08 + 0.0006, hw = Math.min(p.larg * 0.56, Ro * 0.97), NX = 28, NT = 18, pos = [], col = [], ind = [];
      for (var a = 0; a <= NT; a++) for (var b = 0; b <= NX; b++) {
        var t = 1.7 * Math.pow(a / NT, 1.3), x = -hw + 2 * hw * b / NX, rr = Math.sqrt(Math.max(Ro * Ro - x * x, 1e-8));
        pos.push(x, rr * Math.sin(t), rr * Math.cos(t));
        var k = t < 0.05 ? 0.08 : t < 0.12 ? 0.55 : 1;   // la riga delle ciglia sul bordo
        col.push(p.col[0] * k, p.col[1] * k, p.col[2] * k);
      }
      for (a = 0; a < NT; a++) for (b = 0; b < NX; b++) { var i0 = a * (NX + 1) + b; ind.push(i0, i0 + 1, i0 + NX + 2, i0, i0 + NX + 2, i0 + NX + 1); }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.setIndex(ind); gg.computeVertexNormals();
      var m = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
      var gr = new THREE.Group(); gr.position.fromArray(p.c); gr.add(m); f.testa.add(gr);
      gr.userData = { su: p.su + 0.12, giu: p.giu - 0.06 }; gr.rotation.x = -gr.userData.su; return gr;
    });
    var metti0 = f.metti;
    f.metti = function (pesi) {
      metti0(pesi);
      ['Right', 'Left'].forEach(function (L, k) {
        var g2 = f.palpebre[k], u = g2.userData, w = function (n) { return pesi[n] || 0; };
        var c = Math.min(1, w('eyeBlink' + L) + 0.3 * w('eyeSquint' + L)), e = u.su + (u.giu - u.su) * c;
        g2.rotation.x = -e;
      });
    };
  }
  return f;
}
