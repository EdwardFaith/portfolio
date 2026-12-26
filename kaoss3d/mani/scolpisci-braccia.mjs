/* =========================================================
   LE BRACCIA DEL FANCIULLO — un braccio solo (il destro; il sinistro e' lo stesso allo specchio), scolpito dal codice
   e con le OSSA dentro: polso, pollice e quattro dita da tre falangi l'una. Cosi' le dita si aprono e si chiudono.
   Mano nuda e sporca, bende strette sul palmo e sull'avambraccio, la manica di lana tirata su.
     node kaoss3d/mani/scolpisci-braccia.mjs <cartella con meshoptimizer>   →  kaoss3d/mani/braccia.bin (lo legge stanze/braccia.js)
   Spazio: il polso nell'origine, le dita verso -z, il palmo in giu' (-y), il pollice a sinistra (-x), il gomito verso +z. Metri.
   Le dita sono scolpite gia' mezze piegate (PIEGA): da li' si aprono o si chiudono di poco, e la pelle non si schiaccia.
   ========================================================= */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { MeshoptSimplifier: SIM } = createRequire(join(process.argv[2] || '.', 'x.js'))('meshoptimizer'); await SIM.ready;
const { min, max, abs, hypot, exp, sin, cos, sqrt, PI, floor } = Math, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, passo = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], piu = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nor = a => { const l = hypot(...a) || 1; return a.map(v => v / l); }, croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hs = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const rum = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k); let r = 0; for (let q = 0; q < 8; q++) r += hs(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c); return r - .5; };
const osso = (p, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = lim(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return [hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t, p[2] - a[2] - dz * t) - mix(ra, rb, t), t]; };
const uovo = (p, c, r, ax) => { const q = sub(p, c), u = ax.map((a, i) => dot(q, a) / r[i]), k0 = hypot(...u), k1 = hypot(...u.map((v, i) => v / r[i])); return k0 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; };

/* ---- lo scheletro. Ogni dito: la nocca, dove punta (imbardata), quanto e' lungo, quanto e' grosso ---- */
export const PIEGA = [.52, .66, .42];   // nocca, falange, falangina: la piega gia' scolpita
const DITA = [
  { k: [-.0290, .0030, -.0900], y: .10, l: [.0430, .0262, .0215], r: .0091 },
  { k: [-.0080, .0062, -.0945], y: .02, l: [.0470, .0300, .0225], r: .0093 },
  { k: [.0128, .0042, -.0895], y: -.07, l: [.0435, .0285, .0222], r: .0089 },
  { k: [.0315, -.0012, -.0800], y: -.17, l: [.0345, .0212, .0195], r: .0079 }];
const gira = (d, lato, a) => { const c = cos(a), s = sin(a), x = croce(lato, d), k = dot(lato, d) * (1 - c); return d.map((v, i) => v * c + x[i] * s + lato[i] * k); };
for (const D of DITA) { const lato = [cos(D.y), 0, -sin(D.y)]; D.lato = lato; let d = [-sin(D.y), 0, -cos(D.y)], p = D.k; D.p = [p]; D.d = []; D.su = []; D.l.forEach((l, i) => { d = gira(d, lato, -PIEGA[i]); D.d.push(d); D.su.push(nor(croce(lato, d).map(v => v))); p = piu(p, d, l); D.p.push(p); }); if (D.su[0][1] < 0) D.su = D.su.map(v => v.map(q => -q)); }
/* il pollice: metacarpo, falange, punta. Guarda di lato: l'unghia sta verso l'alto e in fuori */
const POL = { p: [[-.0185, -.0075, -.0170], [-.0420, -.0165, -.0480], [-.0505, -.0225, -.0800], [-.0490, -.0265, -.1050]], r: .0108 }; POL.d = [0, 1, 2].map(i => nor(sub(POL.p[i + 1], POL.p[i]))); POL.lato = nor([.42, -.86, .28]); POL.su = POL.d.map(d => { const u = nor(sub([-.72, .62, .10], d.map(v => v * dot([-.72, .62, .10], d)))); return u; });

function dito(p, D, pol) {
  const [P0, P1, P2, P3] = D.p, r = D.r; const a = osso(p, P0, P1, r * (pol ? 1.12 : 1.12), r * (pol ? 1.04 : 1.0)), b = osso(p, P1, P2, r * (pol ? 1.0 : 1.02), r * .92), c = osso(p, P2, piu(P3, D.d[2], -r * .75), r * (pol ? 1.02 : .93), r * (pol ? .86 : .80));
  let d = smin(smin(a[0], b[0], r * .5), c[0], r * .5); const q = a[0] <= b[0] && a[0] <= c[0] ? a[1] : b[0] <= c[0] ? 1 + b[1] : 2 + c[1];
  // le nocche sul dorso, i cuscinetti dalla parte del palmo
  const gobba = (o, n, k, h, m) => { d = smin(d, hypot(p[0] - o[0] - n[0] * r * h, p[1] - o[1] - n[1] * r * h, p[2] - o[2] - n[2] * r * h) - r * k, r * m); };
  gobba(P1, nor(piu(D.su[0], D.su[1])), .78, .40, .55); gobba(P2, nor(piu(D.su[1], D.su[2])), .66, .36, .5);
  const med = (A, B, t) => A.map((v, i) => mix(v, B[i], t)); if (!pol) gobba(med(P0, P1, .55), D.su[0], .82, -.42, .6); gobba(med(P1, P2, .52), D.su[1], .78, -.36, .6); gobba(med(P2, P3, .56), D.su[2], .74, -.30, .6);
  // le pieghe: fitte e sottili sul dorso delle nocche, una riga netta dentro
  const alt = (j, i) => dot(sub(p, D.p[j]), D.su[i]) / r; for (const [j, i, w] of [[1, 1, .0042], [2, 2, .0032]]) { const s = dot(sub(p, D.p[j]), nor(piu(D.d[i - 1], D.d[i]))), h = alt(j, i); if (abs(s) < .012) { d += .00042 * passo(.2, .9, h) * exp(-((s / w) ** 2)) * (.5 + .5 * sin(s * 3600 + 2 * rum(p[0] * 300, p[1] * 300, p[2] * 300))); d += .00105 * passo(-.1, -.7, h) * exp(-((s / .0010) ** 2)); } }
  // l'unghia: una lamina che esce dalla sua piega
  const n = D.su[2], t = D.d[2], l = nor(croce(n, t)), C = piu(piu(P3, n, r * .50), t, -r * .62), U = [r * .62, r * .30, r * .86], u = uovo(p, C, U, [l, n, t]), bordo = uovo(p, C, [U[0] * 1.12, U[1] * 1.02, U[2] * 1.08], [l, n, t]); if (dot(sub(p, C), n) > r * .04) d = max(d, -bordo * .8 - .0004); d = min(d, u);
  return [d, q, u, bordo];
}

/* ---- quanto e' grosso il braccio a quella quota: larghezza e spessore ---- */
const AVA = z => { const t = lim(z / .30); return [mix(.0262, .0400, passo(0, .72, t)) + .0035 * sin(t * PI) - .0045 * passo(.75, 1, t), mix(.0192, .0365, passo(0, .8, t)) + .0020 * sin(t * PI)]; };
const RISVOLTO = [.150, .186], FINE = .40;
const out = {};
function campo(x, y, z, vuole) {
  const p = [x, y, z], W = [0, 0, 0]; let pal = 1;
  // l'avambraccio: un'ellisse che cresce, col tendine sotto e l'osso del polso in fuori
  { const zz = max(z, -.030), [a, b] = AVA(max(0, zz)), yy = y + .002 + .010 * passo(0, .3, zz), k = hypot(x / a, yy / b), l = hypot(x / a / a, yy / b / b) || 1; let d = k < 1e-4 ? -b : k * (k - 1) / l; if (z < 0) d = hypot(max(d, -.004), 0) * Math.sign(d) + max(0, -z - .004) * .55; pal = d; pal = smin(pal, hypot(x - .0215, y - .0120, z - .0060) - .0085, .012); }
  let m = 1; DITA.forEach((D, i) => { m = smin(m, osso(p, D.k, [(-1.1 + i * .72) * .0105, .0010, -.0040], .0112 - (i === 3 ? .0010 : 0), .0135)[0], .0085); });
  pal = smin(pal, m, .016); pal = smin(pal, uovo(p, [.0020, -.0070, -.0520], [.0330, .0130, .0430], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), .012);
  pal = smin(pal, uovo(p, [-.0225, -.0125, -.0350], [.0165, .0135, .0290], [nor([.80, 0, -.60]), [0, 1, 0], nor([.60, 0, .80])]), .013);   // il muscolo del pollice
  pal = smin(pal, uovo(p, [.0245, -.0095, -.0420], [.0130, .0125, .0330], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]), .012);                       // il taglio della mano
  // i tendini: quattro corde sul dorso, dalla nocca al polso
  let ten = 0; if (y > -.004 && z < .01) DITA.forEach((D, i) => { const g = osso(p, piu(D.k, [0, .0105, 0]), [(-1.1 + i * .7) * .006, .0165, .004], 0, 0); ten = max(ten, exp(-((g[0] / .0030) ** 2)) * passo(.02, .2, g[1]) * passo(1, .5, g[1])); }); pal -= .0011 * ten;
  // le nocche, e le due linee del palmo
  for (const D of DITA) pal = smin(pal, hypot(x - D.k[0], y - D.k[1] - .0050, z - D.k[2] - .0010) - D.r * .92, .008);
  let riga = 0; if (y < 0 && z < -.02) { const a = z + .070 + .010 * sin(x * 40 + 1) - x * .25, b = z + .056 - x * .55; riga = max(exp(-((a / .0011) ** 2)) * passo(-.034, -.02, x), exp(-((b / .0011) ** 2)) * passo(.03, .0, x)); pal += .0010 * riga; }
  const F = DITA.map(D => dito(p, D)), T = dito(p, POL, true); let f = 1; for (const q of F) f = smin(f, q[0], .0010);
  let d = smin(pal, f, .0070); d = smin(d, smin(T[0], pal, .0125), .003);
  // la pelle fra pollice e indice
  d = smin(d, osso(p, piu(POL.p[1], [.006, .004, .004]), piu(DITA[0].k, [.002, -.006, .016]), .0062, .0070)[0], .015);
  const carne = d; d += .00030 * rum(x * 260, y * 260, z * 260) + .00045 * rum(x * 95, y * 95, z * 95);
  // LE BENDE: strisce una sull'altra, girate un po' storte. Sul palmo e dal polso in su
  let benda = 0, giro = 0; const tp = osso(p, POL.p[1], POL.p[3], 0, 0)[0], nf = min(...F.map(q => q[0]));
  { const lim1 = passo(-.0800, -.0770, z - .10 * abs(x) * 1.2 + .004 * sin(x * 70)) * passo(-.030, -.034, z + .35 * x + .003 * sin(x * 60 + y * 90)) * passo(.0150, .0185, tp) * passo(-.0005, .0020, nf - pal) , s1 = (z + .20 * x + .06 * y) / .0150;
    const lim2 = passo(-.014, -.010, z - .15 * x) * passo(RISVOLTO[0] + .02, RISVOLTO[0] + .01, z), s2 = (z - .26 * x * Math.sign(y + .0001) * .6 + .22 * y) / .0185; const L = max(lim1, lim2), s = lim1 > lim2 ? s1 : s2 + .3 * rum(floor(s2) * 3.1, 0, 0);
    if (L > 0) { const u = s - floor(s); benda = L; giro = u; d -= L * (.0011 + .00115 * u + .0005 * rum(x * 60, y * 60, z * 60) + .00018 * sin((x * cos(floor(s)) + y) * 2600) * sin(z * 2600)); } }
  // LA MANICA: lana grossa, arrotolata sopra il gomito; il risvolto e' piu' spesso
  let lana = 0, coste = 0; if (z > RISVOLTO[0] - .01) { const [a, b] = AVA(min(z, .30)), th = Math.atan2(y / b, x / a), ri = passo(RISVOLTO[0] - .002, RISVOLTO[0] + .004, z) * passo(RISVOLTO[1] + .003, RISVOLTO[1] - .004, z), pie = z > RISVOLTO[1] ? .5 + .5 * sin((z + .018 * sin(th * 2 + 1) + .010 * sin(th * 3)) * 190 + 2.5 * rum(x * 26, y * 26, z * 26)) : 0; coste = .5 + .5 * sin(th * 46); const g = .0050 + .0052 * ri + .0052 * pie * passo(RISVOLTO[1], RISVOLTO[1] + .03, z) + .0011 * coste * (.4 + .6 * ri) + .0016 * rum(x * 90, y * 90, z * 90) + .0040 * passo(.2, .36, z);
      const m0 = max(carne - g, RISVOLTO[0] + .0025 * sin(th * 5 + 1) + .0016 * sin(th * 13) - z); if (m0 < d) { lana = 1; } d = smin(d, m0, .0015); }
  d = max(d, z - FINE);
  if (vuole) { let b = pal, mm = 0, q = 0, u = 1, bo = 1; F.forEach((e, i) => { if (e[0] < b) { b = e[0]; mm = 2 + i; q = e[1]; u = e[2]; bo = e[3]; } }); if (T[0] < b) { mm = 1; q = T[1]; u = T[2]; bo = T[3]; } Object.assign(out, { m: mm, q, u, bo, benda, giro, lana, coste, ten, riga, carne, us: rum(x * 62, y * 62, z * 62) + .5 * rum(x * 170, y * 170, z * 170), us2: rum(x * 24 + 9, y * 24, z * 24) }); }
  return d;
}
/* ---- i colori ---- */
const PELLE = [.46, .262, .178], ROSSA = [.50, .175, .120], SCURA = [.30, .145, .095], UNGHIA = [.52, .36, .28], LUNETTA = [.10, .065, .045], BENDA = [.47, .40, .29], BENDA2 = [.26, .20, .13], SANGUE = [.17, .018, .012], LANA = [.085, .100, .112], LANA2 = [.030, .036, .042], SPORCO = [.075, .055, .040], misc = (a, b, t) => a.map((v, i) => mix(v, b[i], lim(t)));
function colore(o, x, y, z, buio) {
  let c;
  if (o.lana) c = misc(LANA2, LANA, .25 + .75 * o.coste * (.6 + .8 * o.us));
  else if (o.benda > .5) { c = misc(BENDA2, BENDA, .30 + .75 * o.giro + .5 * o.us); c = misc(c, SPORCO, passo(.10, .55, o.us2 + .4 * o.us) * .75); const s = passo(.18, .34, rum(x * 38 + 3, y * 38 + 1, z * 38)) * (z < -.02 ? 1 : passo(.03, .10, z) * passo(.14, .11, z)); c = misc(c, SANGUE, s * .85); if (o.giro < .10) c = misc(c, SPORCO, .55); }
  else {
    c = misc(PELLE, ROSSA, o.m ? exp(-(((o.q - 1) / .20) ** 2)) * .45 + exp(-(((o.q - 2) / .16) ** 2)) * .40 + passo(2.5, 3, o.q) * .45 : .18); c = misc(c, SCURA, .35 * max(0, o.us + .1) + .5 * o.riga); if (o.ten > .4) c = misc(c, [.52, .32, .23], .3);
    if (o.m && o.u < .0002) { c = misc(UNGHIA, SPORCO, .10 + .3 * max(0, o.us)); c = misc(c, LUNETTA, passo(2.975, 2.995, o.q) * .8); } else if (o.m && o.bo < .0003) c = misc(ROSSA, SPORCO, .35);
    c = misc(c, SPORCO, passo(.08, .50, o.us2 * 1.2 + .5 * o.us + (o.m && o.q > 2.2 ? .16 : 0)) * .62);   // le mani sono sporche
    const g = rum(x * 21 + 40, y * 60, z * 21); if (y > .002 && z > -.10 && z < -.02 && abs(g) < .012) c = misc(c, SANGUE, .8);   // i graffi sul dorso
  }
  return c.map(v => v * mix(.20, 1, buio));
}
/* ---- le ossa: 0 avambraccio, 1 mano, 2..4 pollice, 5..7 indice, 8..10 medio, 11..13 anulare, 14..16 mignolo ---- */
function pesi(x, y, z, o) {
  const p = [x, y, z], W = new Float32Array(17), mano = passo(.034, -.014, z); W[0] = 1 - mano; W[1] = mano;
  const pren = (i, k) => { for (let j = 0; j < 17; j++) W[j] *= 1 - k; W[i] += k; };
  const catena = (D, b, ingresso) => { const k0 = ingresso; if (k0 <= 0) return; pren(b, k0); const g = (j, w) => passo(-w, w, dot(sub(p, D.p[j]), nor(piu(D.d[j - 1], D.d[j])))); const s1 = g(1, .0062) * k0, s2 = g(2, .0052) * k0; pren(b + 1, s1 >= 1 ? 1 : s1); if (s2 > 0) pren(b + 2, s2); };
  if (o.lana) return W; const dist = DITA.map(D => min(osso(p, D.p[0], D.p[1], D.r, D.r)[0], osso(p, D.p[1], D.p[2], D.r, D.r)[0], osso(p, D.p[2], D.p[3], D.r, D.r)[0])), i = dist.indexOf(min(...dist)), D = DITA[i], dp = min(osso(p, POL.p[1], POL.p[2], POL.r, POL.r)[0], osso(p, POL.p[2], POL.p[3], POL.r, POL.r)[0]), dm = osso(p, POL.p[0], POL.p[1], .004, .010);
  if (o.m === 1 || dp < dist[i] && dp < .006) { catena(POL, 2, passo(.020, .004, dm[0]) > .5 || dp < .004 ? max(passo(.018, .003, dm[0]), passo(.006, .001, dp)) : passo(.018, .003, dm[0])); return W; }
  const s0 = dot(sub(p, D.k), nor(piu([0, 0, -1], D.d[0]))); const dentro = passo(-.0085, .0085, s0); if (dentro > 0) catena(D, 5 + i * 3, dentro); else { const k = passo(.016, .002, dm[0]) * passo(-.05, .35, dm[1]) * .9; if (k > 0) pren(2, k); }
  return W;
}

function scolpisci(passoG, tri) {
  const t0 = Date.now(), lo = [-.085, -.095, -.175], hi = [.070, .060, FINE + .006], f = campo, N3 = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / passoG)), [nx, ny, nz] = N3, D = new Float32Array(nx * ny * nz).fill(1), ix = (i, j, k) => (k * ny + j) * nx + i, B = 6;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = f(lo[0] + (I + B / 2) * passoG, lo[1] + (J + B / 2) * passoG, lo[2] + (K + B / 2) * passoG), lon = abs(c) > passoG * B * 1.25 + .006; for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) D[ix(i, j, k)] = lon ? c : f(lo[0] + i * passoG, lo[1] + j * passoG, lo[2] + k * passoG); }
  const V = [], T = [], id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let n = 0, S = [0, 0, 0]; const v = q => D[ix(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; for (let q = 0; q < 8; q++) for (let e = 0; e < 3; e++) { const b = 1 << e; if (q & b) continue; const a = v(q), c = v(q | b); if (a < 0 === c < 0) continue; const t = a / (a - c); for (let w = 0; w < 3; w++) S[w] += (q >> w & 1) + (w === e ? t : 0); n++; } if (n) { id[ix(i, j, k)] = V.length / 3; V.push(lo[0] + (i + S[0] / n) * passoG, lo[1] + (j + S[1] / n) * passoG, lo[2] + (k + S[2] / n) * passoG); } }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[ix(i, j, k)]; for (let e = 0; e < 3; e++) { const c = D[ix(i + (e === 0), j + (e === 1), k + (e === 2))]; if (a < 0 === c < 0) continue; const u = (e + 1) % 3, w = (e + 2) % 3, g = (du, dw) => { const q = [i, j, k]; q[u] -= du; q[w] -= dw; return id[ix(...q)]; }, [A, Bb, C, E] = [g(0, 0), g(1, 0), g(1, 1), g(0, 1)]; if (min(A, Bb, C, E) < 0) continue; a < 0 ? T.push(A, Bb, C, A, C, E) : T.push(A, C, Bb, A, E, C); } }
  const pos = new Float32Array(V), col = new Float32Array(V.length); for (let i = 0; i < V.length; i += 3) { f(V[i], V[i + 1], V[i + 2], 1); col.set(colore(out, V[i], V[i + 1], V[i + 2], 1).map(v => sqrt(v)), i); }
  const [I, err] = SIM.simplifyWithAttributes(new Uint32Array(T), pos, 3, col, 3, [.30, .30, .30], null, tri * 3, .02, []);
  // solo il pezzo grande: le briciole di pelle staccate si buttano
  const pa = new Int32Array(V.length / 3).map((_, i) => i), tr = a => { while (pa[a] !== a) a = pa[a] = pa[pa[a]]; return a; }; for (let i = 0; i < I.length; i += 3) { pa[tr(I[i])] = tr(I[i + 1]); pa[tr(I[i + 1])] = tr(I[i + 2]); } const cc = new Map(); for (const v of I) cc.set(tr(v), (cc.get(tr(v)) || 0) + 1); const gros = [...cc].sort((a, b) => b[1] - a[1])[0][0], J = [...I].filter((v, i) => tr(I[i - i % 3]) === gros);
  const mappa = new Map(), idx = new Uint16Array(J.length), P = []; J.forEach((v, i) => { if (!mappa.has(v)) { mappa.set(v, P.length); P.push(v); } idx[i] = mappa.get(v); });
  const n = P.length, oP = new Int16Array(n * 4), oN = new Int8Array(n * 4), oC = new Uint8Array(n * 4), oI = new Uint8Array(n * 4), oW = new Uint8Array(n * 4), e = .0007;
  P.forEach((v, i) => {
    const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2], N = nor([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); let b = 0; for (const h of [.002, .005, .010, .018]) b += lim(f(x + N[0] * h, y + N[1] * h, z + N[2] * h) / h); b = lim((b / 4 - .15) / .8);
    f(x, y, z, 1); const c = colore(out, x, y, z, b), W = [...pesi(x, y, z, out)].map((w, j) => [w, j]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = W.reduce((a, w) => a + w[0], 0) || 1; let re = 255; [x, y, z].forEach((q, w) => oP[i * 4 + w] = Math.round(q / .42 * 32767)); N.forEach((q, w) => oN[i * 4 + w] = Math.round(q * 127)); c.forEach((q, w) => oC[i * 4 + w] = Math.round(sqrt(q) * 255)); oC[i * 4 + 3] = out.lana ? 0 : out.benda > .5 ? 90 : out.m && out.u < .0002 ? 255 : 180; W.forEach((w, q) => { const k = q === 0 ? 0 : Math.round(w[0] / s * 255); oI[i * 4 + q] = w[1]; oW[i * 4 + q] = k; re -= k; }); oW[i * 4] = re;
  });
  console.log('braccio', n, 'punti', idx.length / 3, 'triangoli', 'errore', err.toFixed(4), ((Date.now() - t0) / 1000).toFixed(0) + ' s'); return { n, i: idx.length, dati: [oP, oN, oC, oI, oW, idx] };
}
const Q = scolpisci(+process.argv[3] || .00115, +process.argv[4] || 9000), pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, 32)]);
const testa = pad(Buffer.from(JSON.stringify({ n: Q.n, i: Q.i, scala: .42, piega: PIEGA, dita: DITA.map(D => ({ k: D.k, y: D.y, l: D.l })), pollice: { p: POL.p, su: POL.su } }))), L = Buffer.alloc(4); L.writeUInt32LE(testa.length);
const tutto = Buffer.concat([L, testa, ...Q.dati.map(a => pad(Buffer.from(a.buffer, a.byteOffset, a.byteLength)))]); writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'braccia.bin'), tutto); console.log((tutto.length / 1024).toFixed(0) + ' KB');
