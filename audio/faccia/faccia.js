/* ============================================================
   LA FACCIA — un volto 3D fatto in codice, con i 52 blendshape di ARKit (quelli che da' il tracker
   della webcam), i 15 visemi del parlato e quattro espressioni in piu' (rabbia, tristezza, paura, ghigno).
   Una faccia sola:
     charles  Charles, il bambino truccato da clown, nel cappuccio nero (il trucco bianco, i triangoli blu, le lacrime, il naso rosso)
   La testa in codice da' le forme e la bocca dentro; quella che si vede e' la scansione (animaScansione, piu' sotto).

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

/* ---------------- la faccia: Charles ---------------- */
export var STILI = {
  charles: {   // l'iride: il grigio-verde chiaro degli occhi della foto, piu' calda intorno alla pupilla; grande (meta' dell'occhio, come nella foto)
    nome: 'Charles', rx: 0.079, ry: 0.1, rz: 0.091, mento: 0.2, ex: 0.031, ey: 0.018, re: 0.0142, MY: -0.047, mw: 0.021, naso: 0.7, zigomi: 0.6, labbra: 0.8, apre: [0.5, 0.33],
    pelle: '#f0d6c8', guance: '#e9a49a', iride: '#e4d81c', irideCentro: '#fbf25a', sclera: ['#eeedeb', '#e7e4e1', '#d9d0cd', '#b8a29d', '#6a4945'], irideAng: 0.6, pupilla: 0.24, vene: 0.12, capelli: '#4a2e1c', cappuccio: 1, nasoRosso: 1, trucco: 'clown', collo: 0.04, corpo: '#0b0b0d'
  }
};
export function stileGiusto(nome) { return STILI[nome] ? nome : 'charles'; }   // i nomi vecchi (bimbo, gotica) diventano Charles

function cl(v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; }
function sm(a, b, x) { var t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }
function g(x, y, cx, cy, sx, sy) { var a = (x - cx) / sx, b = (y - cy) / sy; return Math.exp(-a * a - b * b); }
function mix(a, b, q) { return a + (b - a) * q; }

/* ======================= LA TESTA ======================= */
export function crea(nomeStile) {
  nomeStile = stileGiusto(nomeStile);
  var ST = STILI[nomeStile], S = ST;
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
  var ANG = S.irideAng || 0.42;
  var texO = new THREE.CanvasTexture(texOcchio(S.iride, S.vene, S.rossi, ANG, { centro: S.irideCentro, pupilla: S.pupilla, sclera: S.sclera })); texO.colorSpace = THREE.SRGBColorSpace; texO.anisotropy = 8;
  var matO = new THREE.MeshPhysicalMaterial({ map: texO, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, ior: 1.38 });
  var bulbi = occhi.map(function (E) {
    var gg = new THREE.SphereGeometry(RE, 64, 40), p = gg.attributes.position, uvv = gg.attributes.uv;
    for (var k = 0; k < p.count; k++) {   // la cornea in fuori; le uv centrate sul davanti
      var x = p.getX(k) / RE, y = p.getY(k) / RE, z = p.getZ(k) / RE, th2 = Math.acos(cl(z, -1, 1)), ph2 = Math.atan2(y, x), bump = th2 < ANG ? 1 + 0.04 * Math.pow(Math.cos(th2 / ANG * Math.PI / 2), 2) : 1;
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
    gira: function (x, y, z) { perno.rotation.set(x, y, z); },   // la testa (la scansione la sostituisce: col cappuccio che si piega)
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
/* ---------------- il cappuccio (in codice, quando manca la scansione): un guscio intorno alla testa, aperto sul viso ---------------- */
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
// l'occhio dipinto: uv centrate sul davanti del bulbo (raggio uv 0.5 = il polo dietro); ang = il raggio dell'iride in radianti sul bulbo
// opz: { centro: il colore intorno alla pupilla, pupilla: (frazione del raggio dell'iride) }
export function texOcchio(irideHex, vene, rosso, ang, opz) {
  ang = ang || 0.42; opz = opz || {};
  var S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  var x = c.getContext('2d'), cx = S / 2, k = 0, rnd = function () { k++; var v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  // la sclera: bianco (caldo di base, opz.sclera per cambiarlo), che verso i lati (dentro l'orbita) diventa rosato e scuro
  var g2 = x.createRadialGradient(cx, cx, 0, cx, cx, cx);
  var sc = opz.sclera || ['#e9e0d7', '#e2d5ca', '#d4bcb0', '#b98d82', '#6e3e37'];
  g2.addColorStop(0, sc[0]); g2.addColorStop(0.3, sc[1]); g2.addColorStop(0.5, rosso ? '#e4b4aa' : sc[2]); g2.addColorStop(0.72, sc[3]); g2.addColorStop(1, sc[4]);
  x.fillStyle = g2; x.fillRect(0, 0, S, S);
  function vena(a, r0, w, n) {
    var r = r0, an = a; x.beginPath(); x.moveTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r);
    while (r > S * 0.2 && w > 0.2) { r -= 5 + rnd() * 9; an += (rnd() - 0.5) * 0.14; x.lineTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r); if (rnd() < 0.07 && n < 3) { x.strokeStyle = 'rgba(170,40,40,' + (0.12 + 0.2 * rnd()) + ')'; x.lineWidth = w; x.stroke(); vena(an + (rnd() - 0.5) * 0.7, r, w * 0.6, n + 1); x.beginPath(); x.moveTo(cx + Math.cos(an) * r, cx + Math.sin(an) * r); } w *= 0.97; }
    x.strokeStyle = 'rgba(170,40,40,' + (0.15 + 0.2 * rnd()) + ')'; x.lineWidth = w; x.lineCap = 'round'; x.stroke();
  }
  for (var i = 0; i < 30 * vene; i++) vena(rnd() * 6.283, S * 0.5, 0.8 + rnd() * 1.6, 0);
  var ri = S * 0.5 * (ang / Math.PI), col = new THREE.Color(irideHex), cen = new THREE.Color(opz.centro || irideHex);
  var cs = function (k2, a, cc) { var c2 = (cc || col).clone().multiplyScalar(k2); return 'rgba(' + Math.round(255 * Math.min(1, c2.r)) + ',' + Math.round(255 * Math.min(1, c2.g)) + ',' + Math.round(255 * Math.min(1, c2.b)) + ',' + a + ')'; };
  // l'ombra appena fuori dall'iride (il limbo sfuma nella sclera)
  var gl = x.createRadialGradient(cx, cx, ri * 0.95, cx, cx, ri * (rosso ? 1.45 : 1.18)); gl.addColorStop(0, 'rgba(55,45,40,.45)'); gl.addColorStop(1, 'rgba(55,45,40,0)'); x.fillStyle = gl; x.beginPath(); x.arc(cx, cx, ri * 1.5, 0, 7); x.fill();
  // l'iride: il colore di fondo, piu' caldo intorno alla pupilla, piu' scuro verso il bordo
  var gi = x.createRadialGradient(cx, cx, 0, cx, cx, ri);
  gi.addColorStop(0, cs(0.6, 1, cen)); gi.addColorStop(0.3, cs(1.05, 1, cen)); gi.addColorStop(0.46, cs(1.12, 1)); gi.addColorStop(0.72, cs(1, 1)); gi.addColorStop(0.86, cs(0.78, 1)); gi.addColorStop(0.95, cs(0.42, 1)); gi.addColorStop(1, cs(0.3, 1));
  x.fillStyle = gi; x.beginPath(); x.arc(cx, cx, ri, 0, 7); x.fill();
  // le fibre: tante, sottili, poco contrasto (chiare e scure)
  for (i = 0; i < 1400; i++) {
    var a = rnd() * 6.283, r1 = ri * (0.28 + rnd() * 0.2), r2 = ri * (0.7 + rnd() * 0.28), cu = (rnd() - 0.5) * 0.12;
    x.strokeStyle = rnd() < 0.55 ? cs(1.45, 0.08 + rnd() * 0.12) : cs(0.45, 0.1 + rnd() * 0.12); x.lineWidth = 0.5 + rnd() * 1.4;
    x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1); x.quadraticCurveTo(cx + Math.cos(a + cu) * (r1 + r2) / 2, cx + Math.sin(a + cu) * (r1 + r2) / 2, cx + Math.cos(a) * r2, cx + Math.sin(a) * r2); x.stroke();
  }
  // le cripte: piccole macchie scure allungate a meta' raggio
  for (i = 0; i < 55; i++) {
    var a2 = rnd() * 6.283, rr = ri * (0.45 + rnd() * 0.35); x.save(); x.translate(cx + Math.cos(a2) * rr, cx + Math.sin(a2) * rr); x.rotate(a2);
    x.fillStyle = cs(0.35, 0.18 + rnd() * 0.15); x.beginPath(); x.ellipse(0, 0, ri * (0.04 + rnd() * 0.06), ri * (0.015 + rnd() * 0.02), 0, 0, 7); x.fill(); x.restore();
  }
  // il collaretto: un anello frastagliato chiaro a 0.42 del raggio
  x.beginPath();
  for (i = 0; i <= 90; i++) { var a3 = i / 90 * 6.283, r3 = ri * (0.42 + 0.035 * Math.sin(a3 * 11 + 1.3) + 0.02 * (rnd() - 0.5)); if (i) x.lineTo(cx + Math.cos(a3) * r3, cx + Math.sin(a3) * r3); else x.moveTo(cx + Math.cos(a3) * r3, cx + Math.sin(a3) * r3); }
  x.strokeStyle = cs(1.25, 0.35, cen); x.lineWidth = ri * 0.035; x.stroke();
  // l'anello scuro del bordo, morbido
  var gr = x.createRadialGradient(cx, cx, ri * 0.84, cx, cx, ri); gr.addColorStop(0, 'rgba(30,36,30,0)'); gr.addColorStop(0.75, 'rgba(30,36,30,.55)'); gr.addColorStop(1, 'rgba(25,28,24,.75)');
  x.fillStyle = gr; x.beginPath(); x.arc(cx, cx, ri, 0, 7); x.fill();
  // la pupilla
  var rp = ri * (opz.pupilla || 0.3), gp = x.createRadialGradient(cx, cx, 0, cx, cx, rp * 1.12); gp.addColorStop(0, '#030202'); gp.addColorStop(0.85, '#050404'); gp.addColorStop(1, 'rgba(5,4,4,0)');
  x.fillStyle = gp; x.beginPath(); x.arc(cx, cx, rp * 1.12, 0, 7); x.fill();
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
/* ---- il filtro VHS: bianco e nero, i colori che restano sono il rosso e il giallo (gli occhi); righe, rumore, sbavature, nastro che trema.
   A colori (uColore = 1): gli stessi difetti del nastro, ma i colori restano (sbavati a destra, un po' spenti) ---- */
var VHS_FS = [
  'uniform sampler2D tScena; uniform vec2 uRis; uniform float uTempo, uEsp, uColore; varying vec2 vUv;',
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
  '  float giallo = smoothstep(0.35, 0.6, (min(cc.r, cc.g) - cc.b) / max(max(cc.r, cc.g), 0.001)) * smoothstep(0.2, 0.4, min(cc.r, cc.g)) * (1. - smoothstep(0.25, 0.45, abs(cc.r - cc.g) / max(cc.r, 0.001)));',
  '  o = mix(o, vec3(max(Y, cc.r) * 1.05, max(Y, cc.g) * 0.95, Y * 0.12), giallo);',   // e il giallo (gli occhi di Charles)
  '  vec3 cr = vec3(Y) + (cc - vec3(dot(cc, vec3(0.299, 0.587, 0.114)))) * 0.85; o = mix(o, clamp(cr, 0., 1.) * vec3(1.02, 0.99, 0.95), uColore);',   // a colori: la luce nitida, il colore sbavato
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
Palco.prototype.filtro = function (acceso, colore) {   // acceso: il nastro; colore: a colori (se no bianco e nero col rosso)
  this.vhs = !!acceso; this.vhsColore = !!colore; colore = !!colore;
  // col filtro le luci di contorno diventano bianche: il rosso deve venire solo dalle cose rosse
  this.luci.contro.color.set(acceso && !colore ? 0xffffff : 0xff2a14); this.luci.contro2.color.set(acceso && !colore ? 0xffffff : 0x70ff9a);
  if (acceso && !this.rt) {
    var s = this.r.getSize(new THREE.Vector2());
    this.rt = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: 4 });
    this.mVhs = new THREE.ShaderMaterial({ uniforms: { tScena: { value: this.rt.texture }, uRis: { value: s }, uTempo: { value: 0 }, uEsp: { value: 1.05 }, uColore: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: VHS_FS, depthTest: false, depthWrite: false });
    this.sVhs = new THREE.Scene(); this.sVhs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mVhs)); this.cVhs = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  if (this.mVhs) this.mVhs.uniforms.uColore.value = colore ? 1 : 0;
};
/* ---- le mani: sagome nere davanti a tutto, dove sono le tue nella webcam (21 punti per mano, 0..1 nell'immagine).
   Disegnate su una tela 2D (dita come tratti tondi, il palmo pieno) che sta attaccata davanti alla telecamera: il VHS le prende come il resto ---- */
var OSSA = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
Palco.prototype.mani = function (lista) {
  if (!this.tMani) {
    if (!lista || !lista.length) return;
    var c = document.createElement('canvas'); c.width = 640; c.height = 480; this.tMani = c;
    var tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    m.renderOrder = 999; m.frustumCulled = false; this.pMani = m; this.cam.add(m); if (!this.cam.parent) this.scena.add(this.cam);
  }
  var c2 = this.tMani, Wv = Math.round(480 * this.cam.aspect);   // la tela ha la forma della vista (cambia: texture nuova, la vecchia non si allarga)
  if (c2.width !== Wv) { c2.width = Wv; var m0 = this.pMani.material; m0.map.dispose(); m0.map = new THREE.CanvasTexture(c2); m0.map.colorSpace = THREE.SRGBColorSpace; m0.needsUpdate = true; }
  var x = c2.getContext('2d'), W = c2.width, H = c2.height, vuote = !lista || !lista.length, Wc = H * 4 / 3;   // la webcam (4:3) riempie l'altezza
  x.clearRect(0, 0, W, H); this.pMani.visible = !vuote;
  if (vuote) { this.pMani.material.map.needsUpdate = true; return; }
  // il piano: davanti alla telecamera, grande quanto la vista
  var d = 0.1, h = 2 * d * Math.tan(this.cam.fov * Math.PI / 360), w = h * this.cam.aspect;
  this.pMani.position.set(0, 0, -d); this.pMani.scale.set(w, h, 1);
  // ogni pezzo pieno su una tela a parte (l'unione, senza buchi), poi sulla tela vera con l'alone una volta sola
  if (!this.tMani2) this.tMani2 = document.createElement('canvas');
  var t2 = this.tMani2; if (t2.width !== W || t2.height !== H) { t2.width = W; t2.height = H; }
  var y = t2.getContext('2d'); y.clearRect(0, 0, W, H); y.fillStyle = '#040404';
  var scala = 0;
  // a grandezza naturale: le tue mani rispetto ai tuoi occhi diventano mani rispetto agli occhi di Charles
  var a2p = null, oc = lista.occhi, F = this.f;
  if (oc && oc.d > 0.01 && F && F.occhi && F.occhi.length === 2) {
    var cam = this.cam, pr = function (o) { var v = o.getWorldPosition(new THREE.Vector3()).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    var A = pr(F.occhi[0]), B = pr(F.occhi[1]), Cx = (A[0] + B[0]) / 2, Cy = (A[1] + B[1]) / 2, k = Math.hypot(A[0] - B[0], A[1] - B[1]) / oc.d;
    a2p = function (q) { return [Cx + (q[0] - oc.x) * 4 / 3 * k, Cy + (q[1] - oc.y) * k]; };
  }
  var cerchio = function (p, r) { y.beginPath(); y.arc(p[0], p[1], r, 0, 6.2832); y.fill(); };
  // un tratto che si assottiglia da a (raggio ra) a b (raggio rb): i due cerchi e le tangenti esterne
  var tratto = function (a, b, ra, rb) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6; dx /= L; dy /= L;
    var s = Math.max(-0.99, Math.min(0.99, (ra - rb) / L)), c = Math.sqrt(1 - s * s), nx = -dy, ny = dx;
    var n1x = nx * c + dx * s, n1y = ny * c + dy * s, n2x = -nx * c + dx * s, n2y = -ny * c + dy * s;
    y.beginPath(); y.moveTo(a[0] + n1x * ra, a[1] + n1y * ra); y.lineTo(b[0] + n1x * rb, b[1] + n1y * rb); y.lineTo(b[0] + n2x * rb, b[1] + n2y * rb); y.lineTo(a[0] + n2x * ra, a[1] + n2y * ra); y.closePath(); y.fill();
    cerchio(a, ra); cerchio(b, rb);
  };
  var mix2 = function (a, b, q) { return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };
  // le dita: [i punti dalla base alla punta], i raggi (in lunghezze del palmo) alla base, alle nocche, alla punta
  var DITA = [[[1, 2, 3, 4], [0.15, 0.125, 0.11, 0.092]], [[5, 6, 7, 8], [0.112, 0.104, 0.094, 0.08]], [[9, 10, 11, 12], [0.116, 0.108, 0.098, 0.083]], [[13, 14, 15, 16], [0.11, 0.1, 0.091, 0.077]], [[17, 18, 19, 20], [0.095, 0.086, 0.078, 0.067]]];
  lista.forEach(function (L) {
    var P = L.map(a2p || function (q) { return [W / 2 + (q[0] - 0.5) * Wc, q[1] * H]; });
    var d = function (i, j) { return Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); };
    var s = Math.max(d(0, 9), d(5, 17) * 1.25, d(0, 5) * 1.05);   // la lunghezza del palmo (anche di taglio non crolla)
    scala = Math.max(scala, s);
    y.beginPath();
    // il palmo: un poligono morbido dal polso alle nocche, un po' piu' largo dei punti
    var cx0 = (P[0][0] + P[5][0] + P[9][0] + P[13][0] + P[17][0]) / 5, cy0 = (P[0][1] + P[5][1] + P[9][1] + P[13][1] + P[17][1]) / 5;
    var fuori = function (p, r) { var dx = p[0] - cx0, dy = p[1] - cy0, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * r, p[1] + dy / l * r]; };
    var polsoA = mix2(P[0], P[1], 0.25), polsoB = mix2(P[0], P[17], 0.18);
    var bordo = [fuori(polsoA, s * 0.12), fuori(P[1], s * 0.1), fuori(mix2(P[1], P[5], 0.5), s * 0.06), fuori(P[5], s * 0.1), fuori(P[9], s * 0.11), fuori(P[13], s * 0.1), fuori(P[17], s * 0.1), fuori(mix2(P[17], P[0], 0.45), s * 0.13), fuori(polsoB, s * 0.12)];
    y.moveTo((bordo[0][0] + bordo[bordo.length - 1][0]) / 2, (bordo[0][1] + bordo[bordo.length - 1][1]) / 2);
    for (var i = 0; i < bordo.length; i++) { var a = bordo[i], b = bordo[(i + 1) % bordo.length]; y.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    y.closePath(); y.fill();
    // le dita, affusolate, con le nocche appena piu' grosse
    DITA.forEach(function (dd) {
      var ix = dd[0], r = dd[1];
      tratto(P[ix[0]], P[ix[1]], r[0] * s, r[1] * s * 1.04); tratto(P[ix[1]], P[ix[2]], r[1] * s * 1.04, r[2] * s * 1.03); tratto(P[ix[2]], P[ix[3]], r[2] * s * 1.03, r[3] * s);
    });
    tratto(P[0], P[1], s * 0.2, s * 0.15);   // la base del pollice
    // il polso e l'avambraccio: escono dal palmo verso il basso dello schermo, si allargano un poco
    var px0 = P[0][0] - P[9][0], py0 = P[0][1] - P[9][1], lp = Math.hypot(px0, py0) || 1, polso = mix2(polsoA, polsoB, 0.5);
    var gomito = [polso[0] + px0 / lp * s * 3.2, polso[1] + py0 / lp * s * 3.2 + s * 1.5];
    tratto(polso, gomito, s * 0.3, s * 0.4);
  });
  // un alone chiaro intorno (la luce da dietro): nere sul cappuccio nero se no sparirebbero
  x.save(); x.shadowColor = 'rgba(225,228,235,0.85)'; x.shadowBlur = Math.max(3, scala * 0.16); x.drawImage(t2, 0, 0); x.shadowColor = 'rgba(255,255,255,0.4)'; x.shadowBlur = Math.max(1.5, scala * 0.04); x.drawImage(t2, 0, 0); x.restore();
  this.pMani.material.map.needsUpdate = true;
};
Palco.prototype.metti = function (f) { if (this.f) this.scena.remove(this.f.gruppo); this.f = f; if (f) this.scena.add(f.gruppo); };
Palco.prototype.misura = function (W, H) { this.r.setSize(W, H, false); if (this.rt) { this.rt.setSize(W, H); this.mVhs.uniforms.uRis.value.set(W, H); } this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); };
Palco.prototype.disegna = function (t) {
  if (this.f) this.f.U.uTempo.value = t || 0;
  if (this.vhs) { this.r.setRenderTarget(this.rt); this.r.render(this.scena, this.cam); this.r.setRenderTarget(null); this.mVhs.uniforms.uTempo.value = t || 0; this.r.render(this.sVhs, this.cVhs); }
  else this.r.render(this.scena, this.cam);
  return this.r.domElement;
};

/* ======================= LA FACCIA VERA: la testa in codice adattata a una testa generata =======================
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

/* ======================= IL CAPPUCCIO MOBILE =======================
   Il 'resto' della scansione diventa una mesh con le ossa, tre:
     corpo    fermo: le spalle, il petto, il fondo del cappuccio che poggia sulle spalle
     testa    gira col perno del collo, come la faccia: la calotta e il bordo intorno al viso
     stoffa   va dove va la testa ma in ritardo, con una molla: il volume del cappuccio dietro e ai lati
   I pesi sfumano dall'uno all'altro (sul collo meta' e meta'), cosi' la stoffa si piega invece di girare tutta.
   f.gira(x, y, z, dt) mette la testa (in radianti) e muove le ossa: va chiamata a ogni fotogramma. */
function cappuccioMobile(f, resto) {
  var g = resto.geometry, P = g.attributes.position, n = P.count, piv = f.perno.position.clone();
  var si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (var i = 0; i < n; i++) {
    var x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z + 0.02);
    var wT = sm(-0.13, -0.045, y);                                    // sopra il mento: con la testa
    wT *= 1 - sm(0.11, 0.17, r) * (1 - sm(-0.06, 0.01, y));            // le spalle, e il fondo del cappuccio che ci poggia: fermi
    if (z > -0.01 && r < 0.115) wT = Math.max(wT, sm(-0.165, -0.1, y));  // il bordo intorno al viso (anche sotto il mento) segue la faccia
    var k = sm(-0.05, -0.12, z) * sm(0.07, 0.11, r) * 0.6;              // il volume dietro, lontano dal cranio: stoffa, arriva dopo (vicino ai capelli no: ci entrerebbe)
    si[i * 4] = 0; si[i * 4 + 1] = 1; si[i * 4 + 2] = 2;
    sw[i * 4] = 1 - wT; sw[i * 4 + 1] = wT * (1 - k); sw[i * 4 + 2] = wT * k;
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  var corpo = new THREE.Bone(), osT = new THREE.Bone(), osS = new THREE.Bone();
  osT.position.copy(piv); osS.position.copy(piv); corpo.add(osT); corpo.add(osS);
  var sk = new THREE.SkinnedMesh(g, resto.material);
  sk.name = 'cappuccio'; sk.castShadow = resto.castShadow; sk.receiveShadow = resto.receiveShadow; sk.frustumCulled = false;
  resto.parent.remove(resto); sk.add(corpo); f.gruppo.add(sk);
  f.gruppo.updateMatrixWorld(true);
  sk.bind(new THREE.Skeleton([corpo, osT, osS]));
  f.cappuccio = sk;
  var mc = [0, 0, 0], mv = [0, 0, 0], K = 70, D = 2 * Math.sqrt(70) * 0.5;   // la molla della stoffa: poco smorzata, ondeggia appena
  f.gira = function (x, y, z, dt) {
    f.perno.rotation.set(x, y, z); osT.quaternion.copy(f.perno.quaternion);
    dt = Math.min(0.05, dt > 0 ? dt : 1 / 60);
    var m = [x, y, z];
    for (var a = 0; a < 3; a++) { mv[a] += (K * (m[a] - mc[a]) - D * mv[a]) * dt; mc[a] += mv[a] * dt; }
    osS.rotation.set(mc[0], mc[1], mc[2]);
  };
}

/* ======================= GLI OCCHI DELLA FOTO =======================
   X = viso.userData.occhi (dal glb, strumenti/charles.py: MediaPipe sulla foto):
     dx, sx   il contorno delle palpebre, 16 punti in uv del viso (0 angolo esterno, 1-7 sopra, 8 angolo interno, 9-15 sotto)
     iride    [x, y, raggio] di ogni iride nel modello; pxUv: un pixel della foto in uv
   - il viso si buca esattamente a mandorla (prima il buco della scansione era frastagliato) e lungo il bordo di sopra
     si scurisce la riga delle ciglia;
   - i bulbi vanno dove sono le iridi della foto (a riposo Charles guarda come nella foto);
   - dietro, l'orbita: una conca scura (gli angoli della mandorla sono piu' larghi del bulbo); davanti al bulbo l'ombra della
     palpebra di sopra e degli angoli, che non gira col bulbo (l'iride ci scorre sotto). */
var GLSL_OCCHI = [
  'uniform vec2 uOcc[32]; uniform vec4 uOccC; uniform float uOccPx;',
  'float occSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }',
  // x: dentro (1/0), y: distanza dalla palpebra di sopra, z: da quella di sotto (in pixel della foto)
  'vec3 occUno(vec2 p, int o) { bool dentro = false; float du = 1e3, dl = 1e3;',
  '  for (int i = 0; i < 16; i++) { vec2 a = uOcc[o * 16 + i], b = uOcc[o * 16 + (i + 1) % 16];',
  '    if (((a.y > p.y) != (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) dentro = !dentro;',
  '    float d = occSeg(p, a, b); if (i < 8) du = min(du, d); else dl = min(dl, d); }',
  '  return vec3(dentro ? 1.0 : 0.0, du / uOccPx, dl / uOccPx); }',
  'vec3 occhi(vec2 p) { vec3 r = vec3(0.0, 1e3, 1e3);',
  '  if (distance(p, uOccC.xy) < 0.08) r = occUno(p, 0);',
  '  if (distance(p, uOccC.zw) < 0.08) { vec3 q = occUno(p, 1); r = vec3(max(r.x, q.x), min(r.y, q.y), min(r.z, q.z)); }',
  '  return r; }'
].join('\n');
function occhiVeri(f, viso, X) {
  var pts = X.dx.concat(X.sx).map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  var cen = [X.dx, X.sx].map(function (c) { var s = [0, 0]; c.forEach(function (p) { s[0] += p[0] / c.length; s[1] += p[1] / c.length; }); return s; });
  var U = { uOcc: { value: pts }, uOccC: { value: new THREE.Vector4(cen[0][0], cen[0][1], cen[1][0], cen[1][1]) }, uOccPx: { value: X.pxUv } };
  var mm = viso.material;
  mm.onBeforeCompile = function (sh) {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_OCCHI)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n vec3 occ = occhi(vMapUv); if (occ.x > 0.5) discard;')
      // la riga delle ciglia: netta sul bordo di sopra (piu' spessa verso l'esterno non serve: la foto ce l'ha gia'), leggera sotto
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= (1.0 - 0.6 * exp(-pow(occ.y / 2.4, 2.0))) * (1.0 - 0.3 * exp(-pow(occ.z / 1.5, 2.0)));');
  };
  mm.customProgramCacheKey = function () { return 'charles-viso-occhi'; };
  mm.needsUpdate = true;
  // le forme delle palpebre della scansione, intorno alla mandorla, a zero: la pelle li' si strappava (scalini); chiude il guscio
  var MP = viso.geometry.morphAttributes.position, VP = viso.geometry.attributes.position;
  var ell = [X.dxM, X.sxM].map(function (c) {
    var x0 = 1, x1 = -1, y0 = 1, y1 = -1; c.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    return [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2];
  });
  if (MP && X.dxM) ['eyeBlinkLeft', 'eyeBlinkRight', 'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight'].forEach(function (n) {
    var k = f.indice[n]; if (k == null || !MP[k]) return; var a = MP[k].array;
    for (var i = 0; i < VP.count; i++) {
      var x = VP.getX(i), y = VP.getY(i), q = 9;
      ell.forEach(function (e) { q = Math.min(q, Math.hypot((x - e[0]) / e[2], (y - e[1]) / (e[3] + 0.004))); });
      var w = sm(1.15, 1.9, q); if (w < 1) { a[i * 3] *= w; a[i * 3 + 1] *= w; a[i * 3 + 2] *= w; }
    }
    MP[k].needsUpdate = true;
  });
  f.occhi.forEach(function (o, k) {
    var ir = X.iride[k], R = f.RE * o.scale.x;
    o.position.x = ir[0]; o.position.y = ir[1]; o.position.z -= 0.0009;   // un poco piu' dentro: sotto la palpebra di sotto il bulbo bucava la pelle
    if (f.palpebre) {   // la palpebra: aperta appena sopra la mandorla, chiusa appena sotto (gli angoli dal contorno della foto)
      var pg = f.palpebre[k], u = pg.userData, cm = k ? X.sxM : X.dxM;
      pg.position.x = ir[0]; pg.position.y = ir[1];
      if (cm) {
        var su = -1, giu = 1; cm.forEach(function (q) { su = Math.max(su, q[1] - ir[1]); giu = Math.min(giu, q[1] - ir[1]); });
        u.su = Math.asin(cl((su + 0.0009) / u.Ro, -1, 1)); u.giu = Math.asin(cl((giu - 0.0013) / u.Ro, -1, 1)); pg.rotation.x = -u.su;
      }
      // il colore della palpebra: quello del trucco subito sopra l'occhio nella foto (prima era un beige unico: un disco da manichino
      // sul viso bianco), un poco piu' scuro verso la piega e con la riga delle ciglia sul bordo
      try {
        var img = viso.material.map && viso.material.map.image, cont = k ? X.sx : X.dx;
        if (img && cont && !occhiVeri.tela) { occhiVeri.tela = document.createElement('canvas'); occhiVeri.tela.width = img.width; occhiVeri.tela.height = img.height; occhiVeri.tela.getContext('2d').drawImage(img, 0, 0); }
        if (img && cont) {
          // la pelle chiara intorno all'occhio: un anello fuori dalla mandorla; via le ombre della piega, le ciglia e il trucco blu
          var cx2 = occhiVeri.tela.getContext('2d'), cc = [0, 0], cam2 = [];
          cont.forEach(function (q) { cc[0] += q[0] / cont.length; cc[1] += q[1] / cont.length; });
          cont.forEach(function (q) { [1.6, 1.9, 2.2].forEach(function (s2) {
            var uu = cc[0] + (q[0] - cc[0]) * s2, vv = cc[1] + (q[1] - cc[1]) * s2, d = cx2.getImageData(Math.round(uu * (img.width - 1)), Math.round(vv * (img.height - 1)), 1, 1).data;
            if (d[2] < d[0]) cam2.push([d[0], d[1], d[2], d[0] * 0.3 + d[1] * 0.59 + d[2] * 0.11]);
          }); });
          cam2.sort(function (a2, b2) { return b2[3] - a2[3]; }); cam2 = cam2.slice(0, Math.max(1, Math.ceil(cam2.length * 0.4)));
          var base = [0, 1, 2].map(function (q) { var s3 = 0; cam2.forEach(function (c3) { s3 += c3[q]; }); return s3 / cam2.length / 255; }), lg = function (x) { return Math.pow(x, 2.2); };
          occhiVeri.ultimoColore = base;
          var mm = pg.children[0], pos = mm.geometry.attributes.position, colA = mm.geometry.attributes.color, Ro2 = u.Ro;
          for (var vi = 0; vi < pos.count; vi++) {
            var tt = Math.atan2(pos.getY(vi), pos.getZ(vi)), xs = Math.abs(pos.getX(vi)) / (Ro2 * 0.97);
            var kk2 = tt < 0 ? 0.035 : tt < 0.07 ? 0.16 : tt < 0.14 ? 0.62 : (1 - 0.22 * sm(0.35, 1.2, tt)) * (0.94 + 0.06 * (1 - xs)) * (1 - 0.25 * sm(0.75, 1, xs));
            colA.setXYZ(vi, lg(base[0]) * kk2 * 0.97, lg(base[1]) * kk2 * 0.95, lg(base[2]) * kk2 * 0.95);
          }
          colA.needsUpdate = true; mm.material.roughness = 0.62;
        }
      } catch (e) { }
    }
    // l'orbita: dentro una sfera piu' grande si vede solo la meta' di dietro, sempre dietro al bulbo
    // l'orbita: sotto scura (la profondita' agli angoli), sopra del colore della palpebra in ombra: alzando le sopracciglia la pelle
    // sale e prima si apriva una fascia nera fra palpebra e sopracciglio
    var gC = new THREE.SphereGeometry(R * 1.4, 32, 20), pC = gC.attributes.position, cC = new Float32Array(pC.count * 3), bc = occhiVeri.ultimoColore || [0.85, 0.7, 0.65];
    for (var iC2 = 0; iC2 < pC.count; iC2++) {
      var yC = pC.getY(iC2) / (R * 1.4), wC = sm(-0.05, 0.45, yC);
      var buioC = [0x24 / 255, 0x10 / 255, 0x0d / 255];
      for (var cq = 0; cq < 3; cq++) cC[iC2 * 3 + cq] = Math.pow(buioC[cq] + (bc[cq] * 0.62 - buioC[cq]) * wC, 2.2);
    }
    gC.setAttribute('color', new THREE.BufferAttribute(cC, 3));
    var conca = new THREE.Mesh(gC, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
    // l'ombra: palpebra di sopra e angoli, un velo trasparente appena fuori dal bulbo
    var gg = new THREE.SphereGeometry(R * 1.012, 48, 32), p = gg.attributes.position, col = new Float32Array(p.count * 4);
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R;
      var top = sm(-0.3, 0.62, y) * 0.88, ang = sm(0.4, 0.95, Math.abs(x)) * 0.65, sot = sm(-0.5, -0.9, y) * 0.35;
      var a = 1 - (1 - top) * (1 - ang) * (1 - sot) * 0.94;
      col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = a * sm(-0.1, 0.35, z);
    }
    gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    var ombra = new THREE.Mesh(gg, new THREE.MeshBasicMaterial({ color: 0x0e0604, vertexColors: true, transparent: true, depthWrite: false }));
    ombra.renderOrder = 2;
    var gr = new THREE.Group(); gr.position.copy(o.position); gr.add(conca, ombra); f.testa.add(gr);
  });
}

/* ---- la bocca vera (Charles): il taglio fra le labbra della scansione (extras.bocca: le coppie di vertici sopra/sotto, gia'
   portate sulla linea delle labbra della foto da charles.py) e, attaccato li', tutto il dentro:
   - il dentro delle labbra: due nastri che dal bordo girano indietro (su per il labbro di sopra, giu' per quello di sotto);
     il bordo segue i vertici del taglio in ogni forma, il fondo sta fermo (sopra) o va con la mascella (sotto)
   - i denti: due arcate di 12 (incisivi a scalpello, canini, molari col piano), smalto con il colletto piu' caldo e il bordo
     degli incisivi traslucido; le gengive a festoni; la lingua; la cavita' scura
   - la mascella: dalle forme della scansione (il mento) si ricava per ogni forma l'angolo e lo spostamento; i denti di sotto,
     la lingua e il fondo della cavita' girano li'.
   Niente ombre vere qui dentro (facevano i puntini): il buio della bocca e' nei colori dei vertici. */
function boccaVera(f, viso, B) {
  var gv = viso.geometry, PA = gv.attributes.position.array, MPA = gv.morphAttributes.position, infl = viso.morphTargetInfluences;
  var su = B.su, giu = B.giu, N = su.length, i, j, k;
  var S0 = su.map(function (n) { return new THREE.Vector3(PA[n * 3], PA[n * 3 + 1], PA[n * 3 + 2]); });
  var xa = S0[0].x, xb = S0[N - 1].x, xc = (xa + xb) / 2, hw = (xb - xa) / 2, ic = 0;
  S0.forEach(function (p, n) { if (Math.abs(p.x - xc) < Math.abs(S0[ic].x - xc)) ic = n; });
  var yL = S0[ic].y, zL = S0[ic].z, ks = hw / 0.031;
  // gli angoli della bocca restano chiusi: la bocca vera si apre a ovale, solo nel mezzo (prima si spalancava da un angolo all'altro).
  // Le copie del taglio verso gli angoli prendono lo stesso spostamento (la media di sopra e sotto) in ogni forma.
  var stessi = {}; for (i = 0; i < PA.length / 3; i++) { var ch = Math.round(PA[i * 3] * 5e5) + ',' + Math.round(PA[i * 3 + 1] * 5e5) + ',' + Math.round(PA[i * 3 + 2] * 5e5); (stessi[ch] = stessi[ch] || []).push(i); }
  // LE FORME LISCE intorno alla bocca: nella scansione certe forme (guance gonfie, labbra arricciate o premute) spostano i vertici
  // delle labbra a dente di sega e il bordo del rossetto si strappava. Gli spostamenti si lisciano sulla rete (media coi vicini,
  // qualche passata), pieno vicino alla bocca e a sfumare fuori; poi il taglio si ricuce qui sotto.
  (function () {
    var ix = gv.index && gv.index.array, nv = PA.length / 3; if (!ix) return;
    var peso = new Float32Array(nv), zona = [];
    for (var q = 0; q < nv; q++) {
      var dx = Math.abs(PA[q * 3] - xc) / (hw * 1.9), dy = (PA[q * 3 + 1] - (yL - 0.006 * ks)) / (0.032 * ks), dz = zL - 0.03 * ks - PA[q * 3 + 2];
      var r = Math.hypot(dx, dy); if (r < 1 && dz < 0) { peso[q] = 1 - sm(0.6, 1, r); zona.push(q); }
    }
    var vic = new Map(); zona.forEach(function (q) { vic.set(q, []); });
    for (var a = 0; a < ix.length; a += 3) for (var e = 0; e < 3; e++) { var u0 = ix[a + e], u1 = ix[a + (e + 1) % 3]; if (vic.has(u0)) vic.get(u0).push(u1); if (vic.has(u1)) vic.get(u1).push(u0); }
    // i vertici doppi (le cuciture della texture) si muovono insieme, se no si aprono crepe; non quelli del taglio della bocca
    var taglio = new Set(su.concat(giu)), gruppi = {}, zi0 = new Map(); zona.forEach(function (q, zi) { zi0.set(q, zi); var ch = Math.round(PA[q * 3] * 5e5) + ',' + Math.round(PA[q * 3 + 1] * 5e5) + ',' + Math.round(PA[q * 3 + 2] * 5e5); (gruppi[ch] = gruppi[ch] || []).push(zi); });
    var doppi = []; for (var ch2 in gruppi) { var gq = gruppi[ch2]; if (gq.length > 1 && !gq.some(function (zi) { return taglio.has(zona[zi]); })) doppi.push(gq); }
    // e i loro vicini si sommano: ogni copia vede tutti i vicini del gruppo
    doppi.forEach(function (gq) { var tutti = []; gq.forEach(function (zi) { tutti = tutti.concat(vic.get(zona[zi])); }); gq.forEach(function (zi) { vic.set(zona[zi], tutti); }); });
    var tmp = new Float32Array(zona.length * 3);
    MPA.forEach(function (at) {
      var A = at.array;
      for (var pass = 0; pass < 5; pass++) {
        zona.forEach(function (q, zi) { var L = vic.get(q), s = [0, 0, 0]; L.forEach(function (w2) { s[0] += A[w2 * 3]; s[1] += A[w2 * 3 + 1]; s[2] += A[w2 * 3 + 2]; }); var l = L.length || 1, wq = peso[q] * 0.6;
          for (var c = 0; c < 3; c++) tmp[zi * 3 + c] = A[q * 3 + c] + (s[c] / l - A[q * 3 + c]) * wq; });
        doppi.forEach(function (gq) { for (var c = 0; c < 3; c++) { var m = 0; gq.forEach(function (zi) { m += tmp[zi * 3 + c]; }); m /= gq.length; gq.forEach(function (zi) { tmp[zi * 3 + c] = m; }); } });
        zona.forEach(function (q, zi) { for (var c = 0; c < 3; c++) A[q * 3 + c] = tmp[zi * 3 + c]; });
      }
      at.needsUpdate = true;
    });
  })();
  // Le forme che NON aprono la bocca (guance gonfie, labbra arricciate o premute, bocca di lato, sorriso, broncio...) tengono il taglio
  // chiuso per tutta la sua lunghezza: prima i due lembi andavano ognuno per conto suo e le labbra si strappavano.
  // Quelle che aprono (mascella, «o», labbra su e giu', visemi) restano aperte solo nel mezzo, con gli angoli cuciti piu' larghi
  // (prima negli urli si aprivano cunei neri agli angoli).
  var nomeDi = []; for (var nm in f.indice) nomeDi[f.indice[nm]] = nm;   // i nomi stanno in f.indice (nel dizionario del glb sono solo numeri)
  var apre = function (j) { return /^(jawOpen|mouthClose|mouthFunnel|mouthLowerDown|mouthUpperUp|viseme_|x_)/.test(nomeDi[j] || '') && !/viseme_(PP|FF|sil)/.test(nomeDi[j] || ''); };
  S0.forEach(function (p, n) {
    var zA = sm(0.32, 0.78, Math.abs((p.x - xc) / hw));
    var cp = stessi[Math.round(p.x * 5e5) + ',' + Math.round(p.y * 5e5) + ',' + Math.round(p.z * 5e5)] || [su[n], giu[n]];
    MPA.forEach(function (at, j) { var z = apre(j) ? zA : 1; if (!z) return; var a = at.array; for (var c = 0; c < 3; c++) { var m = 0; cp.forEach(function (v) { m += a[v * 3 + c]; }); m /= cp.length; cp.forEach(function (v) { a[v * 3 + c] += (m - a[v * 3 + c]) * z; }); } at.needsUpdate = true; });
  });
  // la pelle davanti (la z piu' avanti del viso a riposo, in celle di 1 mm): il dentro non deve bucarla
  var CX0 = xa - 0.015, CY0 = yL - 0.035, NC = 100, pelle = new Float32Array(NC * NC).fill(-1);
  for (i = 0; i < PA.length; i += 3) {
    var cx = Math.floor((PA[i] - CX0) / 0.001), cy = Math.floor((PA[i + 1] - CY0) / 0.001);
    if (cx >= 0 && cy >= 0 && cx < NC && cy < NC && PA[i + 2] > pelle[cy * NC + cx]) pelle[cy * NC + cx] = PA[i + 2];
  }
  function zPelle(x, y) {
    var cx = Math.floor((x - CX0) / 0.001), cy = Math.floor((y - CY0) / 0.001), z = -1;
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var X = cx + a, Y = cy + b; if (X >= 0 && Y >= 0 && X < NC && Y < NC) z = Math.max(z, pelle[Y * NC + X]); }
    return z < 0 ? 1 : z;
  }
  // la mascella: per ogni forma, l'angolo intorno al perno (sotto l'orecchio) e lo spostamento che fanno meglio il mento
  var J = new THREE.Vector3(xc, yL + 0.042, zL - 0.11), mento = [];
  for (i = 0; i < PA.length / 3; i++) { var x = PA[i * 3], y = PA[i * 3 + 1], z = PA[i * 3 + 2]; if (Math.abs(x - xc) < 0.012 * ks && y < yL - 0.022 && y > yL - 0.04 && z > zPelle(x, y) - 0.002) mento.push(i); }
  var nM = mento.length; for (i = 0; i < N; i++) if (Math.abs(S0[i].x - xc) < hw * 0.4) for (j = 0; j < Math.max(1, nM / 12 | 0); j++) mento.push(giu[i]);   // il labbro di sotto pesa quanto il mento
  var MA = [], MT = [];
  MPA.forEach(function (at) {
    var a = at.array, dx = 0, dy = 0, dz = 0, my = 0, mz = 0;
    mento.forEach(function (n) { dx += a[n * 3]; dy += a[n * 3 + 1]; dz += a[n * 3 + 2]; my += PA[n * 3 + 1] - J.y; mz += PA[n * 3 + 2] - J.z; });
    var m = mento.length || 1; dx /= m; dy /= m; dz /= m; my /= m; mz /= m;
    var an = -dy / mz; MA.push(Math.abs(an) > 0.002 ? an : 0); MT.push(Math.abs(an) > 0.002 || Math.abs(dx) > 0.0005 || Math.abs(dz) > 0.0005 ? [dx, 0, dz - an * my] : [0, 0, 0]);
  });
  var jaw = { A: 0, T: new THREE.Vector3() };
  function mascella(p, out) {   // p a riposo -> dove lo porta la mascella adesso
    var ry = p.y - J.y, rz = p.z - J.z, c = Math.cos(jaw.A), s = Math.sin(jaw.A);
    return out.set(p.x + jaw.T.x, J.y + ry * c - rz * s + jaw.T.y, J.z + ry * s + rz * c + jaw.T.z);
  }
  var lin = function (r, g, b) { return [Math.pow(r / 255, 2.2), Math.pow(g / 255, 2.2), Math.pow(b / 255, 2.2)]; };
  var buio = function (z) { return 1 - 0.82 * sm(0.004, 0.045, zL - z); };   // piu' dentro, piu' buio
  function mesh(pos, col, ind, mat) {
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ind); g.computeVertexNormals(); var m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; return m;
  }
  var sopra = new THREE.Group(), perno = new THREE.Group(), sotto = new THREE.Group();
  perno.position.copy(J); sotto.position.copy(J).negate(); perno.add(sotto); f.testa.add(sopra); f.testa.add(perno);
  var Y0 = new THREE.Vector3();

  /* -- le arcate: la linea davanti dei denti al livello del taglio, punti di controllo (x, profondita') per meta' -- */
  function arco(ctrl) {
    var P = [], L = [0], k2, t;
    var cr = function (p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
    var C = [[-ctrl[1][0], ctrl[1][1]]].concat(ctrl, [[2 * ctrl[ctrl.length - 1][0] - ctrl[ctrl.length - 2][0], 2 * ctrl[ctrl.length - 1][1] - ctrl[ctrl.length - 2][1]]]);
    for (k2 = 1; k2 < C.length - 2; k2++) for (t = 0; t < 1; t += 0.05) P.push([cr(C[k2 - 1][0], C[k2][0], C[k2 + 1][0], C[k2 + 2][0], t), cr(C[k2 - 1][1], C[k2][1], C[k2 + 1][1], C[k2 + 2][1], t)]);
    P.push(ctrl[ctrl.length - 1]);
    for (k2 = 1; k2 < P.length; k2++) L.push(L[k2 - 1] + Math.hypot(P[k2][0] - P[k2 - 1][0], P[k2][1] - P[k2 - 1][1]));
    return function (s) {   // s: lunghezza d'arco dal centro (negativa = a destra di Charles, x piu' piccole)
      var as = Math.abs(s), n = 1; while (n < P.length - 1 && L[n] < as) n++;
      var q = (as - L[n - 1]) / (L[n] - L[n - 1] || 1), x = mix(P[n - 1][0], P[n][0], q), d = mix(P[n - 1][1], P[n][1], q);
      var tx = P[n][0] - P[n - 1][0], td = P[n][1] - P[n - 1][1], tl = Math.hypot(tx, td) || 1; tx /= tl; td /= tl;
      if (as > L[L.length - 1]) { var e = as - L[L.length - 1]; x = P[P.length - 1][0] + tx * e; d = P[P.length - 1][1] + td * e; }
      var sg = s < 0 ? -1 : 1;
      // T: la tangente (in fuori), Nn: la normale verso le labbra; in (x, z) con z = avanti
      return { x: xc + sg * x * ks, d: d * ks, T: [sg * tx, -td], Nn: [sg * td, tx] };
    };
  }
  var ARCO = [[0, 0], [0.008, 0.001], [0.0145, 0.0036], [0.0192, 0.0078], [0.0222, 0.0128], [0.0246, 0.0195], [0.0265, 0.028], [0.0276, 0.038], [0.0282, 0.047]];
  // [larghezza, altezza, spessore al colletto, incisivo 0..1, canino 0..1]
  var DS = [[0.0090, 0.0108, 0.0070, 1, 0], [0.0071, 0.0094, 0.0060, 0.85, 0], [0.0080, 0.0100, 0.0080, 0.3, 1], [0.0072, 0.0080, 0.0088, 0.1, 0], [0.0072, 0.0076, 0.0094, 0, 0], [0.0100, 0.0070, 0.0105, 0, 0]];
  var DI = [[0.0056, 0.0090, 0.0058, 1, 0], [0.0061, 0.0090, 0.0060, 0.9, 0], [0.0070, 0.0098, 0.0074, 0.3, 1], [0.0074, 0.0080, 0.0082, 0.1, 0], [0.0076, 0.0076, 0.0090, 0, 0], [0.0110, 0.0070, 0.0102, 0, 0]];
  var matDenti = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.4, clearcoatRoughness: 0.22 });
  var matGengive = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 });
  function dentatura(su_) {
    var tab = su_ ? DS : DI, sg = su_ ? 1 : -1;
    var zE = zL - (su_ ? 0.0092 : 0.0128) * ks, yE = yL + (su_ ? -0.0034 : -0.0015) * ks;   // il bordo degli incisivi: quelli di sopra coprono un po' quelli di sotto
    var curva = arco(ARCO.map(function (p) { return [p[0] * (su_ ? 1 : 0.93), p[1]]; }));
    var pos = [], col = [], ind = [], NU = 18, NV = 14;
    var smalto = lin(228, 220, 204), colletto = lin(212, 190, 152), traslucido = lin(184, 190, 196);
    var tieni = [];   // per le gengive: dove sta ogni dente lungo l'arco
    [-1, 1].forEach(function (lato) {
      var s0 = 0;
      tab.forEach(function (dd, n) {
        var w = dd[0] * ks, h = dd[1] * ks, sp = dd[2] * ks, inc = dd[3], can = dd[4];
        var sc = s0 + w / 2; s0 += w * 0.955; tieni.push([lato * (s0 - w * 0.955), lato * s0, h, n]);
        var c = curva(lato * sc), z0 = zE - c.d, spee = (su_ ? 1 : -1) * 0.0011 * ks * sm(1.5, 4.5, n);
        var base = pos.length / 3;
        for (var a = 0; a <= NV; a++) {
          var ph = -Math.PI / 2 + Math.PI * a / NV, sph = Math.sin(ph), cph = Math.cos(ph);
          var ev = inc > 0.5 ? 0.22 : 0.45, yy = (sph < 0 ? -1 : 1) * Math.pow(Math.abs(sph), ev), cs = Math.pow(Math.abs(cph), inc > 0.5 ? 0.18 : 0.4);
          var hy = (yy + 1) / 2 * 1.3 - 0.3;   // 0 al colletto, 1 al bordo; sotto 0 e' dentro la gengiva
          var larg = w / 2 * (0.74 + 0.26 * sm(-0.1, 0.65, hy)) * (1 - 0.42 * can * Math.pow(cl(hy), 3)), spes = sp / 2 * (1 - inc * 0.7 * Math.pow(cl(hy), 1.3));
          var Y = yE + sg * (1 - hy) * h + spee, inclina = -(1 - hy) * h * (su_ ? 0.16 : 0.24);
          for (var b = 0; b < NU; b++) {
            var th = 2 * Math.PI * b / NU, ct = Math.cos(th), st = Math.sin(th);
            var fx = (ct < 0 ? -1 : 1) * Math.pow(Math.abs(ct), 0.55) * cs, fz = (st < 0 ? -1 : 1) * Math.pow(Math.abs(st), 0.55) * cs;
            if (!inc && hy > 0.85) Y += 0;   // i molari: il piano
            var lx = fx * larg, lz = (fz - 1) * spes + inclina;   // lz: 0 sulla faccia davanti
            var X = c.x + c.T[0] * lx + c.Nn[0] * lz, Z = z0 + c.T[1] * lx + c.Nn[1] * lz;
            pos.push(X, Y, Z);
            var cc = [mix(colletto[0], smalto[0], sm(0, 0.45, hy)), mix(colletto[1], smalto[1], sm(0, 0.45, hy)), mix(colletto[2], smalto[2], sm(0, 0.45, hy))];
            if (inc > 0.5) { var tr = sm(0.82, 1, hy) * 0.7; cc = [mix(cc[0], traslucido[0], tr), mix(cc[1], traslucido[1], tr), mix(cc[2], traslucido[2], tr)]; }
            var ao = buio(Z) * (1 - 0.2 * sm(0.6, 1, Math.abs(fx))) * (fz < 0 ? 0.6 : 1) * (0.72 + 0.28 * sm(0, 0.5, hy));
            col.push(cc[0] * ao, cc[1] * ao, cc[2] * ao);
          }
        }
        for (a = 0; a < NV; a++) for (var b2 = 0; b2 < NU; b2++) { var p0 = base + a * NU + b2, p1 = base + a * NU + (b2 + 1) % NU, p2 = p0 + NU, p3 = p1 + NU; ind.push(p0, p2, p1, p1, p2, p3); }
      });
    });
    var denti = mesh(pos, col, ind, matDenti);
    // le gengive: un nastro davanti, dal colletto (a festoni: la papilla scende fra un dente e l'altro) fino al fondo del labbro
    var gp = [], gc = [], gi = [], NS = 120, K = 5, Ltot = 0; tab.forEach(function (dd) { Ltot += dd[0] * ks * 0.955; });
    var bordo = lin(200, 104, 110), fondo = lin(150, 56, 66);
    for (var kk = 0; kk <= K; kk++) for (var q = 0; q <= NS; q++) {
      var ss = -Ltot + 2 * Ltot * q / NS, as = Math.abs(ss), n = 0, acc = 0;
      while (n < tab.length - 1 && as > acc + tab[n][0] * ks * 0.955) { acc += tab[n][0] * ks * 0.955; n++; }
      var fase = cl((as - acc) / (tab[n][0] * ks * 0.955)), h2 = tab[n][1] * ks, c2 = curva(ss), sp2 = tab[n][2] * ks;
      var spee2 = (su_ ? 1 : -1) * 0.0011 * ks * sm(1.5, 4.5, n);
      var marg = yE + sg * (h2 * 0.95 - 0.0024 * ks * (1 - Math.pow(Math.sin(fase * Math.PI), 2))) + spee2;
      var t2 = kk / K, Y2 = marg + sg * t2 * 0.0075 * ks, out = 0.0007 + 0.0011 * Math.sin(t2 * Math.PI * 0.6);
      var lz2 = -h2 * (su_ ? 0.16 : 0.24) * (1 + t2 * 0.5) + out, z2 = zE - c2.d;
      var X2 = c2.x + c2.Nn[0] * lz2, Z2 = z2 + c2.Nn[1] * lz2;
      gp.push(X2, Y2, Z2);
      var ao2 = buio(Z2) * (0.85 + 0.15 * (1 - t2)), cb = [mix(bordo[0], fondo[0], t2), mix(bordo[1], fondo[1], t2), mix(bordo[2], fondo[2], t2)];
      gc.push(cb[0] * ao2, cb[1] * ao2, cb[2] * ao2);
    }
    for (kk = 0; kk < K; kk++) for (q = 0; q < NS; q++) { var a0 = kk * (NS + 1) + q, a1 = a0 + 1, a2 = a0 + NS + 1, a3 = a2 + 1; if (su_) gi.push(a0, a1, a2, a1, a3, a2); else gi.push(a0, a2, a1, a1, a2, a3); }
    var gengive = mesh(gp, gc, gi, matGengive); gengive.material.side = THREE.DoubleSide;
    (su_ ? sopra : sotto).add(denti, gengive);
  }
  dentatura(true); dentatura(false);

  var lingua = null, iLingua = f.indice.tongueOut;
  /* -- la lingua: un ellissoide schiacciato dietro gli incisivi di sotto, col solco nel mezzo -- */
  (function () {
    var C = new THREE.Vector3(xc, yL - 0.0165 * ks, zL - 0.043 * ks), R = [0.0185 * ks, 0.0068 * ks, 0.025 * ks], pos = [], col = [], ind = [], NU = 32, NV = 18;
    var rosa = lin(158, 64, 74);
    for (var a = 0; a <= NV; a++) for (var b = 0; b <= NU; b++) {
      var ph = -Math.PI / 2 + Math.PI * a / NV, th = 2 * Math.PI * b / NU, x = Math.cos(ph) * Math.cos(th), z = Math.cos(ph) * Math.sin(th), y = Math.sin(ph);
      var X = C.x + x * R[0] * (1 - 0.25 * sm(0, 1, z)), Y = C.y + y * R[1] * (y < 0 ? 1.5 : 1), Z = C.z + z * R[2];
      if (y > 0) Y -= 0.0012 * ks * Math.exp(-Math.pow(x * R[0] / (0.004 * ks), 2)) * y;   // il solco
      pos.push(X, Y, Z); var ao = buio(Z) * (y < 0 ? 0.45 : 0.9) * (1 - 0.5 * sm(0, 1, -z)); col.push(rosa[0] * ao, rosa[1] * ao, rosa[2] * ao);
    }
    for (a = 0; a < NV; a++) for (b = 0; b < NU; b++) { var p0 = a * (NU + 1) + b; ind.push(p0, p0 + 1, p0 + NU + 1, p0 + 1, p0 + NU + 2, p0 + NU + 1); }
    var m = mesh(pos, col, ind, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.35, side: THREE.DoubleSide }));
    sotto.add(m); lingua = m;
  })();

  /* -- la cavita': un ellissoide visto da dentro; la meta' di sotto va con la mascella (vertici aggiornati a ogni posa) -- */
  var cav = (function () {
    var C = new THREE.Vector3(xc, yL - 0.002, zL - 0.03 * ks), R = [hw * 1.32, 0.024 * ks, 0.035 * ks], pos = [], col = [], ind = [], pj = [], NU = 36, NV = 20;
    var mucosa = lin(112, 24, 30), cielo = lin(120, 32, 40), buco = lin(14, 3, 4);
    for (var a = 0; a <= NV; a++) for (var b = 0; b <= NU; b++) {
      var ph = -Math.PI / 2 + Math.PI * a / NV, th = 2 * Math.PI * b / NU, x = Math.cos(ph) * Math.cos(th), z = Math.cos(ph) * Math.sin(th), y = Math.sin(ph);
      var X = C.x + x * R[0], Y = C.y + y * R[1], Z = Math.min(C.z + z * R[2], zPelle(C.x + x * R[0], C.y + y * R[1]) - 0.003 - 0.01 * sm(0.25, 0.85, Math.abs(x)) * (y < 0.1 ? 1 : 0.35));   // ai lati e in basso piu' indietro: col bacio le labbra vanno indietro e il rosso bucava la pelle
      pos.push(X, Y, Z); pj.push(sm(C.y + 0.004 * ks, C.y - 0.01 * ks, Y));
      var dentro = sm(0.006, 0.03, zPelle(X, Y) - Z) * sm(0.004, 0.02, zL - Z), base = y > 0.2 ? cielo : mucosa;
      col.push(mix(base[0], buco[0], dentro), mix(base[1], buco[1], dentro), mix(base[2], buco[2], dentro));
    }
    for (a = 0; a < NV; a++) for (b = 0; b < NU; b++) { var p0 = a * (NU + 1) + b; ind.push(p0, p0 + NU + 1, p0 + 1, p0 + 1, p0 + NU + 1, p0 + NU + 2); }
    var m = mesh(pos, col, ind, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.BackSide }));
    f.testa.add(m); return { m: m, riposo: pos.slice(), pj: pj };
  })();

  /* -- il dentro delle labbra: per ogni punto del taglio un profilo a quarto d'ellisse, indietro e poi su (sopra) o giu' (sotto) -- */
  var R_ = 8;
  function nastro(su_) {
    var pos = [], col = [], ind = [], rip = [];
    var orlo = lin(170, 50, 56), dentro = lin(150, 58, 66), fondo = lin(58, 18, 22);
    for (var n = 0; n < N; n++) {
      var p = S0[n], u = (p.x - xc) / hw, tap = Math.max(0.28, Math.sqrt(Math.max(0, 1 - u * u)));
      var Hy = (su_ ? 0.014 : -0.012) * ks * tap, Dz = (su_ ? 0.0078 : 0.0098) * ks * Math.max(0.45, tap);
      for (var r = 0; r <= R_; r++) {
        var s = r / R_, al = s * Math.PI / 2, x = p.x, y = p.y + Hy * (1 - Math.cos(al)), z = p.z - Dz * Math.sin(al);
        if (r > 0) z = Math.min(z, zPelle(x, y) - 0.0028 * Math.min(1, s * 3));
        pos.push(x, y, z); rip.push(x, y, z);
        var cc = r === 0 ? orlo : [mix(dentro[0], fondo[0], sm(0.2, 1, s)), mix(dentro[1], fondo[1], sm(0.2, 1, s)), mix(dentro[2], fondo[2], sm(0.2, 1, s))], ao = buio(z);
        col.push(cc[0] * ao, cc[1] * ao, cc[2] * ao);
      }
    }
    for (n = 0; n < N - 1; n++) for (r = 0; r < R_; r++) { var a0 = n * (R_ + 1) + r, a1 = a0 + 1, b0 = a0 + R_ + 1, b1 = b0 + 1; ind.push(a0, b0, a1, a1, b0, b1); }
    var m = mesh(pos, col, ind, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25, side: THREE.DoubleSide }));
    var tieni = S0.map(function (p) { var u = (p.x - xc) / hw; return sm(0.45, 0.85, Math.sqrt(Math.max(0, 1 - u * u))); });   // agli angoli il nastro va tutto col bordo
    f.testa.add(m); return { m: m, riposo: rip, idx: su_ ? su : giu, su: su_, tieni: tieni };
  }
  var nastri = [nastro(true), nastro(false)];

  // la vecchia bocca dentro della testa in codice: via
  var gm = f.mesh.geometry; gm.setIndex([]); gm.clearGroups();

  var _p = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3();
  function adesso(n, out) {   // il vertice n del viso nella posa di adesso (le forme sommate a mano: sono pochi vertici)
    out.set(PA[n * 3], PA[n * 3 + 1], PA[n * 3 + 2]);
    for (var k2 = 0; k2 < infl.length; k2++) { var w = infl[k2]; if (!w) continue; var a = MPA[k2].array; out.x += w * a[n * 3]; out.y += w * a[n * 3 + 1]; out.z += w * a[n * 3 + 2]; }
    return out;
  }
  function aggiorna() {
    jaw.A = 0; jaw.T.set(0, 0, 0);
    for (k = 0; k < infl.length; k++) { var w = infl[k]; if (!w || k >= MA.length) continue; jaw.A += w * MA[k]; jaw.T.x += w * MT[k][0]; jaw.T.z += w * MT[k][2]; }
    perno.rotation.x = jaw.A; perno.position.copy(J).add(jaw.T);
    // la linguaccia: la lingua esce oltre le labbra e si schiarisce (al buio in fondo alla bocca era quasi nera)
    if (lingua && iLingua != null) { var wl = infl[iLingua] || 0; lingua.position.set(0, 0.007 * ks * wl, 0.03 * ks * wl); lingua.material.color.setScalar(1 + 1.4 * wl); }
    var cp = cav.m.geometry.attributes.position, ca = cp.array;
    for (i = 0; i < cav.pj.length; i++) {
      var wj = cav.pj[i]; _p.fromArray(cav.riposo, i * 3); if (wj > 0) { mascella(_p, _q); _p.lerp(_q, wj); }
      ca[i * 3] = _p.x; ca[i * 3 + 1] = _p.y; ca[i * 3 + 2] = _p.z;
    }
    cp.needsUpdate = true;
    nastri.forEach(function (ns) {
      var at = ns.m.geometry.attributes.position, a = at.array;
      for (var n = 0; n < N; n++) {
        adesso(ns.idx[n], _d).sub(S0[n]);
        for (var r = 0; r <= R_; r++) {
          var o = (n * (R_ + 1) + r) * 3, s = r / R_, be = sm(0.15, 1, s) * ns.tieni[n];
          _p.fromArray(ns.riposo, o);
          if (ns.su) _p.addScaledVector(_d, 1 - be);
          else { mascella(_p, _q); _q.sub(_p); _p.addScaledVector(_d, 1 - be).addScaledVector(_q, be); }
          a[o] = _p.x; a[o + 1] = _p.y; a[o + 2] = _p.z;
        }
      }
      at.needsUpdate = true; ns.m.geometry.computeVertexNormals();
    });
  }
  var metti0 = f.metti;
  // mouthClose ha senso solo con la bocca aperta (le labbra si chiudono mentre la mascella scende): da sola le labbra si
  // sovrapponevano e si strappavano; mouthRollLower piena faceva spuntare i denti attraverso il labbro
  var iJ = f.indice.jawOpen, iC = f.indice.mouthClose, iRL = f.indice.mouthRollLower;
  f.metti = function (pesi) {
    metti0(pesi);
    if (iC != null) infl[iC] = Math.min(infl[iC] || 0, iJ != null ? infl[iJ] || 0 : 0);
    if (iRL != null) infl[iRL] = Math.min(infl[iRL] || 0, 0.45);
    ['eyeWideLeft', 'eyeWideRight'].forEach(function (n) { var q = f.indice[n]; if (q != null) infl[q] = Math.min(infl[q] || 0, 0.3); });   // sgranati: la pelle saliva oltre la palpebra e scopriva il buio dell'orbita
    aggiorna();
  };
  aggiorna();
  f.bocca = { J: J, MA: MA, MT: MT, mento: mento.length, sopra: sopra, sotto: sotto, cav: cav.m, nastri: nastri.map(function (n) { return n.m; }) };
}

/* ---- le sopracciglia (Charles): sotto il trucco bianco non si vedono, si rifanno di peli. Dove stanno: le sopracciglia
   della foto (MediaPipe, extras.sopracciglia: il bordo di sopra e di sotto, dall'esterno verso il naso). Ogni pelo e'
   una striscia sottile appoggiata sulla pelle, che nasce dal basso e va verso l'esterno (all'attacco del naso va su).
   Seguono la pelle: ogni vertice copia le forme del vertice del viso piu' vicino (le forme delle sopracciglia un po' piu' forti). */
function soprCiglia(f, viso, SC) {
  var gv = viso.geometry, PA = gv.attributes.position.array, NA = gv.attributes.normal.array, MPA = gv.morphAttributes.position, nV = PA.length / 3;
  var pos = [], col = [], ind = [], vic = [], k = 0, rnd = function () { k++; var v = Math.sin(k * 91.7 + 17.3) * 43758.5453; return v - Math.floor(v); };
  // i vertici del viso nella zona delle sopracciglia (davanti), per trovare il piu' vicino
  var zona = [], xs = [], ys = []; ['dx', 'sx'].forEach(function (l) { SC[l].su.concat(SC[l].giu).forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
  var x0 = Math.min.apply(null, xs) - 0.012, x1 = Math.max.apply(null, xs) + 0.012, y0 = Math.min.apply(null, ys) - 0.012, y1 = Math.max.apply(null, ys) + 0.012;
  for (var i = 0; i < nV; i++) { var x = PA[i * 3], y = PA[i * 3 + 1]; if (x > x0 && x < x1 && y > y0 && y < y1 && NA[i * 3 + 2] > 0.2) zona.push(i); }
  function vicino(x, y) {   // il vertice davanti piu' vicino in (x, y)
    var b = -1, bd = 1e9; for (var j = 0; j < zona.length; j++) { var n = zona[j], dx = PA[n * 3] - x, dy = PA[n * 3 + 1] - y, d = dx * dx + dy * dy - PA[n * 3 + 2] * 1e-3; if (d < bd) { bd = d; b = n; } } return b;
  }
  function sulla(x, y, alto) {   // un punto sulla pelle in (x, y), alto metri fuori lungo la normale
    var n = vicino(x, y), nx = NA[n * 3], ny = NA[n * 3 + 1], nz = NA[n * 3 + 2];
    var z = PA[n * 3 + 2] - (nx * (x - PA[n * 3]) + ny * (y - PA[n * 3 + 1])) / Math.max(0.2, nz);   // sul piano tangente
    pos.push(x + nx * alto, y + ny * alto, z + nz * alto); vic.push(n);
  }
  var lin = function (r, g, b) { return [Math.pow(r / 255, 2.2), Math.pow(g / 255, 2.2), Math.pow(b / 255, 2.2)]; };
  var scuro = lin(52, 34, 24), chiaro = lin(96, 66, 44);
  ['dx', 'sx'].forEach(function (l) {
    var su = SC[l].su, giu = SC[l].giu, n = su.length, fuori = Math.sign(su[0][0] - su[n - 1][0]);   // fuori: verso l'esterno in x
    var cur = function (A, t) { var s = t * (n - 1), a = Math.min(n - 2, Math.floor(s)), q = s - a; return [mix(A[a][0], A[a + 1][0], q), mix(A[a][1], A[a + 1][1], q)]; };
    for (var h = 0; h < 260; h++) {
      var t = Math.pow(rnd(), 0.85), s = rnd();   // t: 0 fuori .. 1 al naso; s: 0 sotto .. 1 sopra
      var a = cur(giu, t), b = cur(su, t), spes = 1 - 0.55 * sm(0.55, 0, t) * Math.abs(s - 0.5) * 2;   // la coda e' sottile
      if (rnd() > spes) continue;
      var rx = mix(a[0], b[0], s), ry = mix(a[1], b[1], s);
      // la direzione: verso fuori e un poco su; al naso dritti su
      var ang = mix(0.25, 1.35, sm(0.7, 1, t)) + (rnd() - 0.5) * 0.35, L = (0.0035 + 0.0025 * rnd()) * mix(1, 0.75, sm(0.8, 1, t)), w = 0.00022 + 0.00012 * rnd();
      var dx = Math.cos(ang) * fuori, dy = Math.sin(ang), px = -dy, py = dx, base = pos.length / 3;
      for (var r = 0; r <= 2; r++) {
        var q = r / 2, cx = rx + dx * L * q, cy = ry + dy * L * q + 0.0006 * Math.sin(q * Math.PI) * 0, ww = w * (1 - 0.8 * q);
        sulla(cx - px * ww, cy - py * ww, 0.0003 + 0.0005 * q); sulla(cx + px * ww, cy + py * ww, 0.0003 + 0.0005 * q);
        var c = rnd() < 0.7 ? scuro : chiaro, ao = 0.85 + 0.15 * q; col.push(c[0] * ao, c[1] * ao, c[2] * ao, c[0] * ao, c[1] * ao, c[2] * ao);
      }
      for (r = 0; r < 2; r++) { var p0 = base + r * 2; ind.push(p0, p0 + 1, p0 + 2, p0 + 1, p0 + 3, p0 + 2); }
    }
  });
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ind); g.computeVertexNormals();
  // le forme: copiate dal vertice del viso piu' vicino (quelle delle sopracciglia x1.4: sulla scansione sono deboli)
  var MP = [], nomi = Object.keys(viso.morphTargetDictionary).sort(function (a, b) { return viso.morphTargetDictionary[a] - viso.morphTargetDictionary[b]; });
  MPA.forEach(function (at, kk) {
    var a = at.array, o = new Float32Array(vic.length * 3), forte = /^brow/.test(nomi[kk] || '') ? 1.4 : 1;
    for (var j = 0; j < vic.length; j++) { o[j * 3] = a[vic[j] * 3] * forte; o[j * 3 + 1] = a[vic[j] * 3 + 1] * forte; o[j * 3 + 2] = a[vic[j] * 3 + 2] * forte; }
    MP.push(new THREE.Float32BufferAttribute(o, 3));
  });
  g.morphAttributes.position = MP; g.morphTargetsRelative = true; g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5;
  var m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
  m.morphTargetInfluences = viso.morphTargetInfluences; m.morphTargetDictionary = viso.morphTargetDictionary; m.castShadow = false; m.receiveShadow = false;
  viso.parent.add(m); f.sopracciglia = m;
}

/* ======================= LA SCANSIONE ANIMATA: il modello generato (Charles) si muove con le forme della testa in codice =======================
   scena: il glb con due mesh, 'viso' (si muove) e 'resto' (capelli, cappuccio, spalle); bin: gli spostamenti di ogni forma
   (per forma: indici uint32 dei vertici di 'viso', poi spostamenti int16 x,y,z da moltiplicare per dati.q).
   Della testa in codice restano solo la bocca dentro (cavita', denti, gengive, lingua) e gli occhi. */
export function animaScansione(f, dati, scena, bin) {
  var g = f.mesh.geometry, P = g.attributes.position;
  P.array.set(dati.pos); P.needsUpdate = true; g.computeVertexNormals();
  var tipo = g.attributes.tipo.array, I = g.index.array, tieni = [];
  for (var i = 0; i < f.nPelle; i += 3) { var tp = tipo[I[i]]; if (tp > 0.5 && tp < 4.5) tieni.push(I[i], I[i + 1], I[i + 2]); }
  g.setIndex(tieni); g.clearGroups(); g.addGroup(0, tieni.length, 0); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.5;
  f.mesh.castShadow = f.mesh.receiveShadow = false;   // la bocca dentro: niente ombre (sui denti facevano i puntini)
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
    // i vertici in coda (le facce che avevano le uv stirate, rifatte con vertici propri): le forme le copiano dal vertice d'origine
    var so = gv.attributes._sorgente;
    if (so) for (i = 0; i < nV; i++) {
      var s0 = so.getX(i); if (s0 === i) continue;
      for (var k2 = 0; k2 < nF; k2++) { var a2 = MP[k2].array; a2[i * 3] = a2[s0 * 3]; a2[i * 3 + 1] = a2[s0 * 3 + 1]; a2[i * 3 + 2] = a2[s0 * 3 + 2]; }
    }
    gv.morphAttributes.position = MP; gv.morphTargetsRelative = true;
    viso.morphTargetInfluences = f.mesh.morphTargetInfluences; viso.morphTargetDictionary = f.mesh.morphTargetDictionary;
    gv.computeBoundingSphere(); gv.boundingSphere.radius *= 1.3; f.viso = viso;
  }
  f.testa.add(scena); f.corpo = scena;
  // il cappuccio, la felpa, le spalle: non girano tutti con la testa come un blocco (vedi cappuccioMobile)
  var resto = null; scena.traverse(function (o) { if (o.isMesh && o.name === 'resto') resto = o; });
  if (resto) cappuccioMobile(f, resto);
  // le palpebre vere: un guscio sferico sopra ogni occhio che scende ruotando (la pelle della scansione da sola si strappa)
  if (dati.palpebre) {
    f.palpebre = dati.palpebre.map(function (p) {
      var Ro = p.R * 1.1 + 0.0006, hw = Math.min(p.larg * 0.6, Ro * 0.98), NX = 28, NT = 18, pos = [], col = [], ind = [];
      for (var a = 0; a <= NT; a++) for (var b = 0; b <= NX; b++) {
        var t = -0.09 + 1.79 * Math.pow(a / NT, 1.3), x = -hw + 2 * hw * b / NX, rr = Math.sqrt(Math.max(Ro * Ro - x * x, 1e-8));
        pos.push(x, rr * Math.sin(t), rr * Math.cos(t));
        var k = t < 0 ? 0.04 : t < 0.07 ? 0.18 : t < 0.14 ? 0.6 : 1 - 0.3 * sm(0.45, 1.3, t);   // sotto il bordo una frangia scura: le ciglia (a occhio chiuso la riga delle ciglia)   // la riga delle ciglia sul bordo; piu' scura verso la piega
        col.push(Math.pow(p.col[0] * 0.95, 2.2) * k, Math.pow(p.col[1] * 0.88, 2.2) * k, Math.pow(p.col[2] * 0.85, 2.2) * k);   // il colore e' sRGB: i colori dei vertici vanno lineari
      }
      for (a = 0; a < NT; a++) for (b = 0; b < NX; b++) { var i0 = a * (NX + 1) + b; ind.push(i0, i0 + 1, i0 + NX + 2, i0, i0 + NX + 2, i0 + NX + 1); }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.setIndex(ind); gg.computeVertexNormals();
      var m = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }));
      var gr = new THREE.Group(); gr.position.fromArray(p.c); gr.add(m); f.testa.add(gr);
      gr.userData = { su: p.su + 0.12, giu: p.giu - 0.06, Ro: Ro }; gr.rotation.x = -gr.userData.su; return gr;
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
  if (viso && viso.userData.occhi && !/[?&]piatto/.test(location.search)) occhiVeri(f, viso, viso.userData.occhi);
  if (viso && viso.userData.bocca && viso.morphTargetInfluences) boccaVera(f, viso, viso.userData.bocca);
  if (viso && viso.userData.sopracciglia && viso.morphTargetInfluences) soprCiglia(f, viso, viso.userData.sopracciglia);
  return f;
}
