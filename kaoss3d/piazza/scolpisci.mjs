/* =========================================================
   LO SCULTORE — le creature della piazza, scolpite dal codice.
   Niente modelli scaricati e niente Blender: ogni corpo e' una somma
   di forme morbide (campo di distanza), che qui diventa una pelle di
   triangoli. Si lancia a mano, una volta, quando si cambia una forma:

     node kaoss3d/piazza/scolpisci.mjs <cartella con meshoptimizer> [coniglio,ragno]

   e scrive kaoss3d/piazza/creature.bin (lo legge creature.js).
   Per ogni punto: posizione, normale, materia, buio (quanto la luce
   non ci arriva), quanto segue la testa.
   Materie: 0 pelo · 1 carne · 2 osso · 3 occhio · 4 dentro l'orecchio · 5 stoffa · 6 bava · 7 guscio · 8 berretto
   ========================================================= */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { MeshoptSimplifier: SIM } = createRequire(join(process.argv[2] || '.', 'x.js'))('meshoptimizer'); await SIM.ready;

const { sin, cos, sqrt, abs, min, max, hypot, PI } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v;
let seme = 7; const R = () => ((seme = Math.imul(seme, 1664525) + 1013904223 >>> 0) / 4294967296);
/* il rumore: per la pelle che non e' liscia */
const hs = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 % 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
function rum(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), L = (p, q, t) => p + (q - p) * t; return L(L(L(hs(i, j, k), hs(i + 1, j, k), a), L(hs(i, j + 1, k), hs(i + 1, j + 1, k), a), b), L(L(hs(i, j, k + 1), hs(i + 1, j, k + 1), a), L(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; }

/* ---------------- le forme ---------------- */
const rot = (rx = 0, ry = 0, rz = 0) => { const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz); return [c * e + d * b * f, -c * f + d * b * e, d * a, a * f, a * e, -b, -d * e + c * b * f, d * f + c * b * e, c * a]; };
const S = {
  /* ellissoide */ e: (c, r, g = [0, 0, 0]) => { const M = rot(...g), q = min(...r); return { b: [c, max(...r)], f: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const X = (M[0] * x + M[3] * y + M[6] * z), Y = (M[1] * x + M[4] * y + M[7] * z), Z = (M[2] * x + M[5] * y + M[8] * z), k0 = hypot(X / r[0], Y / r[1], Z / r[2]), k1 = hypot(X / r[0] / r[0], Y / r[1] / r[1], Z / r[2] / r[2]); return k0 < 1e-4 ? -q : k0 * (k0 - 1) / k1; } }; },
  /* cono coi capi tondi, da a (raggio ra) a b (raggio rb) */ c: (a, b, ra, rb = ra) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9; return { b: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sqrt(L) / 2 + max(ra, rb)], f: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = lim((px * d[0] + py * d[1] + pz * d[2]) / L, 0, 1); return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t); } }; }
};
/* una scultura: si aggiunge, si toglie, si sfuma */
function scultura() {
  const P = [];
  const o = {
    P, testa: 0,
    piu(s, k = .02, m = 0, t = o.testa) { P.push({ ...s, k, m, t, op: 1 }); return o; },
    meno(s, k = .01, m = -1) { P.push({ ...s, k, m, op: -1 }); return o; },
    filo(pt, ra, rb, k, m) { for (let i = 0; i < pt.length - 1; i++) { const n = pt.length - 1, r = t => ra + (rb - ra) * t / n; o.piu(S.c(pt[i], pt[i + 1], r(i), r(i + 1)), k, m); } return o; },
    pelle: null
  };
  return o;
}
function campo(sc) {
  const P = sc.P, out = { m: 0, t: 0 };
  const f = (x, y, z, vuole) => {
    let d = 1e3, m = 0, t = 0, best = 1e3;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], c = p.b[0], lon = hypot(x - c[0], y - c[1], z - c[2]) - p.b[1];
      if (p.op > 0) { if (lon > d + p.k * 1.2 && lon > .0) continue; const v = p.f(x, y, z); if (vuole && v < best) { best = v; m = p.m; t = p.t; } if (d > 900) { d = v; continue; } const h = max(p.k - abs(d - v), 0) / (p.k || 1); d = min(d, v) - h * h * p.k * .25; }
      else { if (lon > -d + p.k + .5) continue; const v = -p.f(x, y, z); const h = max(p.k - abs(d - v), 0) / (p.k || 1); if (vuole && p.m >= 0 && v > d - p.k * .6) { m = p.m; } d = max(d, v) + h * h * p.k * .25; }
    }
    if (sc.pelle) d += sc.pelle(x, y, z, d); if (sc.taglio) d = max(d, sc.taglio(x, y, z));
    if (vuole) { out.m = m; out.t = t; } return d;
  };
  f.out = out; return f;
}

/* ---------------- la pelle (surface nets) ---------------- */
function rete(sc, passo) {
  const f = campo(sc), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of sc.P) if (p.op > 0) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], p.b[0][k] - p.b[1]); hi[k] = max(hi[k], p.b[0][k] + p.b[1]); }
  const N = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / passo) + 5), O = lo.map(v => v - passo * 2), [nx, ny, nz] = N, D = new Float32Array(nx * ny * nz).fill(1e3), ix = (i, j, k) => (k * ny + j) * nx + i;
  // a blocchi: dove la pelle e' lontana non si guarda
  const B = 6; for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = f(O[0] + (I + B / 2) * passo, O[1] + (J + B / 2) * passo, O[2] + (K + B / 2) * passo); if (abs(c) > B * passo * 2.2) { if (c < 0) for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) D[ix(i, j, k)] = -1; continue; }
    for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) D[ix(i, j, k)] = f(O[0] + i * passo, O[1] + j * passo, O[2] + k * passo); }
  const V = [], id = new Int32Array(nx * ny * nz).fill(-1), T = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0; const v = q => D[ix(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) { if (q & b) continue; const a = v(q), c = v(q | b); if (a < 0 === c < 0) continue; const t = lim(a / (a - c), 0, 1); sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2) + (b === 4 ? t : 0); n++; }
    if (!n) continue; id[ix(i, j, k)] = V.length / 3; V.push(O[0] + (i + sx / n) * passo, O[1] + (j + sy / n) * passo, O[2] + (k + sz / n) * passo);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[ix(i, j, k)] < 0; for (const [b, A, C] of [[ix(i + 1, j, k), [0, 1, 0], [0, 0, 1]], [ix(i, j + 1, k), [0, 0, 1], [1, 0, 0]], [ix(i, j, k + 1), [1, 0, 0], [0, 1, 0]]]) { if (a === D[b] < 0) continue; const g = (p, q) => id[ix(i - A[0] * p - C[0] * q, j - A[1] * p - C[1] * q, k - A[2] * p - C[2] * q)], w = [g(1, 1), g(0, 1), g(0, 0), g(1, 0)]; if (w.some(q => q < 0)) continue; if (a) T.push(w[0], w[1], w[2], w[0], w[2], w[3]); else T.push(w[0], w[2], w[1], w[0], w[3], w[2]); } }
  return { f, V: new Float32Array(V), T: new Uint32Array(T), passo };
}
/* si sfoltisce, poi le normali e il buio si leggono dal campo */
function leva(nome, sc, passo, tri, err = .012) {
  const t0 = Date.now(), { f, V, T } = rete(sc, passo); const [idx, e] = SIM.simplify(T, V, 3, min(T.length, tri * 3), err, []);
  const mappa = new Map(), P = [], I = new Uint16Array(idx.length); idx.forEach((v, i) => { let n = mappa.get(v); if (n === undefined) { n = mappa.size; mappa.set(v, n); P.push(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]); } I[i] = n; });
  const n = P.length / 3; if (n > 65535) throw new Error(nome + ': troppi punti'); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { lo[i % 3] = min(lo[i % 3], P[i]); hi[i % 3] = max(hi[i % 3], P[i]); }
  const gr = max(...hi.map((v, k) => v - lo[k])), A = new Uint16Array(n * 4), N = new Int8Array(n * 4), h = passo * .6;
  for (let i = 0; i < n; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h); const l = hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    let buio = 0, w = 1; for (let q = 1; q <= 5; q++) { const s = sc.ao * q * q / 6; buio += w * max(0, s - f(x + a * s, y + b * s, z + c * s)) / s; w *= .75; } const ao = lim(1 - buio * .42, 0, 1);
    f(x, y, z, true); const { m, t } = f.out; for (let k = 0; k < 3; k++) A[i * 4 + k] = Math.round((P[i * 3 + k] - lo[k]) / gr * 65535); A[i * 4 + 3] = Math.round(ao * 255) * 256 + m * 16 ; N.set([a * 127, b * 127, c * 127, t * 127], i * 4);
  }
  console.log(nome, n, 'punti', idx.length / 3, 'triangoli', 'errore', e.toFixed(4), Date.now() - t0, 'ms'); return { nome, n, i: I.length, lo, gr, A, N, I };
}

/* ================= LE CREATURE ================= */
/* la testa di coniglio: o = dove sta, s = quanto e' grande (1 = coniglio vero, testa di 18 cm). morto: meta' teschio */
function testa(sc, o, s, { morto = 0, incl = 0, orecchie = [[.10, -.10, 1], [-.16, -.28, 1]], bocca = .3 } = {}) {
  const ci = cos(incl), si = sin(incl), G = p => [o[0] + p[0] * s, o[1] + (p[1] * ci - p[2] * si) * s, o[2] + (p[1] * si + p[2] * ci) * s], E = (c, r, g = [0, 0, 0]) => S.e(G(c), r.map(v => v * s), [g[0] + incl, g[1], g[2]]), Cn = (a, b, r, q = r) => S.c(G(a), G(b), r * s, q * s); sc.testa = 1; const K = k => k * s;
  sc.piu(E([0, .055, .0], [.070, .072, .088]), K(.05)).piu(E([0, .045, .07], [.050, .050, .075], [.25, 0, 0]), K(.04)).piu(E([0, .022, .125], [.036, .032, .042]), K(.03));
  for (const k of [-1, 1]) { sc.piu(E([k * .034, .018, .065], [.038, .042, .052]), K(.03)).piu(E([k * .018, .012, .148], [.022, .020, .022]), K(.012)).piu(E([k * .047, .083, .055], [.022, .012, .034], [.2, k * .3, k * -.5]), K(.02)); }   // guance, labbra, arcate
  sc.piu(E([0, -.018, .075], [.030, .020, .062], [-bocca * .5, 0, 0]), K(.02));                                         // la mandibola
  sc.meno(E([0, .000 - bocca * .02, .150], [.021, .010 + bocca * .022, .040], [-bocca * .3, 0, 0]), K(.008), 1);
  for (const k of [-1, 1]) sc.piu(Cn([k * .0065, .006, .158], [k * .006, -.028 - bocca * .02, .160], .0062, .0045), K(.002), 2); for (const k of [-1, 1]) sc.piu(Cn([k * .005, -.032 - bocca * .02, .145], [k * .005, -.012, .152], .005, .0035), K(.002), 2);
  sc.meno(E([0, .030, .172], [.004, .016, .012]), K(.006)); sc.piu(E([0, .037, .164], [.013, .008, .010]), K(.004), 1);      // il naso spaccato
  for (const k of [-1, 1]) {
    const cr = morto && k > 0; sc.meno(E([k * .066, .062, .052], cr ? [.030, .030, .030] : [.021, .019, .022]), K(.012), cr ? 1 : -1); sc.piu(E([k * (cr ? .046 : .053), .062, .053], cr ? [.017, .017, .017] : [.0175, .0175, .0175]), K(.002), 3);
    if (cr) { // la pelle non c'e' piu': zigomo, denti di lato, la guancia aperta
      sc.meno(E([.060, .008, .085], [.030, .024, .046]), K(.010), 1); sc.piu(Cn([.052, .034, .030], [.036, .020, .118], .0085, .006), K(.006), 2); for (let i = 0; i < 6; i++) { sc.piu(Cn([.034, .012, .058 + i * .013], [.033, -.004, .058 + i * .013], .0055, .0045), K(.002), 2); sc.piu(Cn([.032, -.022, .056 + i * .013], [.032, -.008, .057 + i * .013], .0052, .004), K(.002), 2); }
      sc.piu(Cn([.044, -.030, .020], [.026, -.030, .120], .010, .007), K(.006), 2);
    }
    const [aperta, dietro, lunga] = orecchie[k < 0 ? 0 : 1], L = .20 * lunga, bx = k * .030, by = .110, bz = -.020, dx = k * (.18 + aperta) , dz = dietro, l = hypot(dx, 1, dz), d = [dx / l, 1 / l, dz / l], M = t => [bx + d[0] * L * t, by + d[1] * L * t, bz + d[2] * L * t], g = [dietro, 0, -k * (.18 + aperta)];
    sc.piu(Cn([k * .024, .085, -.015], M(.15), .022, .017), K(.02)); sc.piu(E(M(.55), [.030, L * .52, .0125], g), K(.018)); const u = M(.56); sc.meno(E([u[0], u[1], u[2] + .013], [.0205, L * .43, .0125], g), K(.006), 4);
    if (lunga < .85) for (let i = 0; i < 3; i++) { const q = M(1.02 - i * .06); sc.meno(E([q[0] + (i - 1) * .017, q[1], q[2]], [.012, .022, .03]), K(.004), 1); } else if (k > 0) { const q = M(.8); sc.meno(E([q[0] + .030, q[1], q[2]], [.014, .020, .03]), K(.004), 1); }
  }
  sc.testa = 0;
}
function coniglio() {
  const s = scultura(); s.ao = .03;
  s.piu(S.e([0, .20, -.09], [.125, .150, .185], [.35, 0, 0]), .02).piu(S.c([0, .20, .02], [0, .315, .085], .108, .070), .08).piu(S.e([0, .30, -.07], [.085, .07, .12], [.6, 0, 0]), .08);
  for (const k of [-1, 1]) { s.piu(S.e([k * .095, .135, -.115], [.062, .118, .125], [-.25, 0, k * -.12]), .035).piu(S.c([k * .115, .035, -.17], [k * .118, .024, .045], .030, .024), .025).piu(S.e([k * .118, .018, .062], [.026, .018, .034]), .015);
    s.piu(S.c([k * .060, .215, .060], [k * .050, .105, .110], .048, .026), .04).piu(S.c([k * .050, .105, .110], [k * .047, .028, .100], .025, .019), .015).piu(S.e([k * .047, .018, .122], [.022, .017, .034]), .012); for (let i = -1; i < 2; i++) { s.meno(S.c([k * .047 + i * .008, .022, .150], [k * .047 + i * .008, .026, .135], .003), .004); s.piu(S.c([k * .047 + i * .012, .012, .150], [k * .047 + i * .013, .006, .166], .0035, .0012), .002, 2); } }
  s.piu(S.e([0, .110, -.275], [.045, .045, .040]), .015);
  // il fianco aperto: le costole
  s.meno(S.e([.118, .225, .000], [.050, .070, .085], [.3, 0, 0]), .012, 1); for (let i = 0; i < 5; i++) { const z = -.055 + i * .027, q = []; for (let a = 0; a <= 6; a++) { const t = -.55 + a * .28; q.push([.052 + cos(t) * .054, .222 + sin(t) * .082, z + sin(t) * .022]); } s.filo(q, .0062, .0046, .004, 2); }
  s.piu(S.c([0, .30, .075], [0, .375, .105], .062, .050), .05); testa(s, [0, .385, .105], 1, { bocca: .25 });
  s.pelle = (x, y, z, d) => abs(d) < .03 ? .0028 * rum(x * 55, y * 38, z * 55) + .0016 * rum(x * 130, y * 90, z * 130) : 0; return s;
}
/* chi abita la piazza: un cappotto lungo, le mani troppo lunghe, e la testa di coniglio */
function abitante() {
  const s = scultura(); s.ao = .1;
  const px = [[0, .02, .0, .30], [.0, .55, -.01, .245], [0, 1.0, 0, .175], [0, 1.30, -.01, .195], [0, 1.52, -.03, .15]]; for (let i = 0; i < 4; i++) s.piu(S.c(px[i].slice(0, 3), px[i + 1].slice(0, 3), px[i][3], px[i + 1][3]), .06, 5);
  for (const k of [-1, 1]) s.piu(S.c([k * .085, .04, .03], [k * .08, .5, .0], .040, .05), .01, 1);
  s.piu(S.e([0, 1.52, -.035], [.225, .075, .115], [.15, 0, 0]), .08, 5); s.meno(S.c([0, 0, .32], [0, .95, .22], .055, .012), .05); s.meno(S.c([.0, 1.0, .25], [0, 1.55, .17], .02, .045), .04);
  for (const k of [-1, 1]) { const g = [k * .33, 1.12, .015], m = [k * .345, .80, .10]; s.piu(S.c([k * .215, 1.50, -.03], g, .078, .062), .05, 5).piu(S.c(g, m, .062, .058), .02, 5); s.meno(S.e([m[0], m[1] - .075, m[2] + .02], [.045, .05, .045]), .01); s.piu(S.c([k * .345, .82, .10], [k * .345, .70, .125], .026, .022), .01, 1).piu(S.e([k * .345, .655, .135], [.022, .052, .040]), .02, 1);
    for (let i = 0; i < 4; i++) { const z = .165 - i * .022, y0 = .625, a = [k * .345, y0, z], b = [k * (.35 + i * .003), y0 - .10, z + .012], c = [k * (.342), y0 - .20 + abs(i - 1.5) * .016, z + .004]; s.piu(S.c(a, b, .0105, .0088), .008, 1).piu(S.c(b, c, .0092, .0068), .003, 1).piu(S.c(c, [c[0] - k * .004, c[1] - .035, c[2] - .006], .006, .001), .002, 2); } s.piu(S.c([k * .33, .665, .165], [k * .318, .58, .205], .011, .008), .01, 1);
     s.piu(S.c([k * .06, 1.55, .07], [k * .105, 1.36, .155], .034, .020), .02, 5); }
  s.piu(S.c([0, 1.50, -.02], [0, 1.66, .03], .062, .05), .04, 0, .4); testa(s, [0, 1.70, .02], 1.7, { morto: 1, incl: .12, bocca: .12, orecchie: [[.02, -.12, 1.25], [.10, -.20, .75]] });
  s.pelle = (x, y, z, d) => { if (abs(d) > .08 || y > 1.6) return abs(d) < .05 ? .002 * rum(x * 60, y * 40, z * 60) : 0; const a = Math.atan2(x, z), g = lim((1.25 - y) / 1.2, 0, 1), c = abs(x) > .29 ? .2 : 1; return -(sin(a * 9 + rum(x * 3, y * 2, z * 3) * 2.4) * .024 * g + rum(x * 12, y * 5, z * 12) * .010 + rum(x * 34, y * 22, z * 34) * .003) * c; }; s.taglio = (x, y, z) => { if (abs(x) > .3 && y > .4) return -1; const l = .13 + .07 * rum(x * 9, 3, z * 9) + .03 * rum(x * 30, 7, z * 30) - y; for (const k of [-1, 1]) if (hypot(x - k * .085, z - .03) < .062 && y > .012) return -1; return l * .6; }; return s;
}
/* IL COLOSSO: dalla vita in su, dietro ai palazzi. L'unita' e' circa la larghezza delle spalle; le mani stanno sui tetti */
const MANI = { x: 1.02, y: -.10, z: 1.02 };
function colosso() {
  const s = scultura(); s.ao = .16;
  s.piu(S.e([0, .10, -.02], [.40, .56, .27]), .05).piu(S.c([0, -.35, -.10], [0, -1.35, -.05], .17, .26), .22).piu(S.e([0, .46, -.02], [.50, .16, .20]), .14);
  s.meno(S.e([0, -.50, .22], [.30, .30, .26]), .12); s.meno(S.e([0, .02, .27], [.105, .36, .20]), .04, 1);
  // la gabbia: le costole escono dalla pelle, e davanti non si chiudono
  for (let i = 0; i < 10; i++) for (const k of [-1, 1]) { const y = .46 - i * .092, w = .405 * sqrt(max(.05, 1 - ((y - .10) / .62) ** 2)), q = []; for (let a = 0; a <= 9; a++) { const t = -1.35 + a * .30, ap = i > 6 ? .72 : 1; if (a / 9 > ap) break; q.push([k * cos(t) * (w + .012), y - (a / 9) * .13 - max(0, a - 7) * .02, sin(t) * (.275 * w / .40 + .018)]); } s.filo(q, .022, .015, .014, i % 3 && k > 0 ? 2 : 0); }
  for (let i = 0; i < 9; i++) s.piu(S.e([0, -.36 - i * .10, .060], [.055, .036, .06]), .02, 2);                     // le vertebre, dalla pancia vuota
  for (const k of [-1, 1]) {
    s.piu(S.c([k * .03, .53, .16], [k * .50, .55, .04], .032, .042), .035).piu(S.e([k * .56, .47, -.02], [.155, .15, .14]), .10);
    const g = [k * .98, .30, .30], m = [k * MANI.x, .09, .93]; s.piu(S.c([k * .56, .46, -.01], g, .110, .070), .06).piu(S.e([k * .76, .42, .11], [.13, .085, .085], [0, k * .7, 0]), .06).piu(S.e(g, [.078, .078, .078]), .04).piu(S.c(g, m, .070, .045), .03).piu(S.c([g[0] - k * .02, g[1] + .02, g[2] + .1], [m[0] - k * .02, m[1] + .02, m[2] - .12], .058, .03), .04); for (let i = 0; i < 3; i++) s.piu(S.c([g[0] + k * (.03 - i * .03), g[1] + .05, g[2]], [m[0] + k * (.02 - i * .02), m[1] + .035, m[2]], .014, .010), .012);
    // la mano che stringe il cornicione
    s.piu(S.e([m[0], m[1] - .005, m[2] + .075], [.095, .034, .105], [.12, 0, 0]), .04); for (let i = 0; i < 4; i++) { const u = (i - 1.5) * .055, a = [m[0] + u, m[1], m[2] + .15], b = [m[0] + u * 1.5, m[1] + .030, m[2] + .27 - abs(i - 1.4) * .012], c = [m[0] + u * 1.65, m[1] - .070, m[2] + .355 - abs(i - 1.4) * .016], d = [m[0] + u * 1.7, m[1] - .21, m[2] + .345 - abs(i - 1.4) * .014]; s.piu(S.c(a, b, .026, .023), .02).piu(S.e(b, [.027, .027, .027]), .012).piu(S.c(b, c, .022, .019), .008).piu(S.e(c, [.0225, .0225, .0225]), .008).piu(S.c(c, d, .018, .013), .006).piu(S.c(d, [d[0], d[1] - .08, d[2] - .03], .012, .002), .004, 2); }
    s.piu(S.c([m[0] - k * .08, m[1] - .01, m[2] + .04], [m[0] - k * .175, m[1] - .01, m[2] + .13], .028, .022), .02).piu(S.c([m[0] - k * .175, m[1] - .01, m[2] + .13], [m[0] - k * .19, m[1] - .11, m[2] + .20], .021, .013), .008);
  }
  s.piu(S.c([0, .50, -.03], [0, .86, .14], .150, .105), .12).piu(S.c([0, .82, .12], [0, .95, .24], .11, .10), .06, 0, .5); for (const k of [-1, 1]) for (const a of [.045, .10]) s.piu(S.c([k * a * 1.3, .52, .10], [k * a * .75, .86, .235], .017, .014), .02);
  testa(s, [0, .93, .27], 2.35, { morto: 1, incl: .28, bocca: .75, orecchie: [[-.02, -.10, 1.75], [.30, -.22, .8]] });
  s.pelle = (x, y, z, d) => abs(d) < .12 ? .011 * rum(x * 9, y * 5, z * 9) + .005 * rum(x * 26, y * 15, z * 26) : 0; return s;
}
function ragno() {
  const s = scultura(); s.ao = .06;
  s.piu(S.e([0, .02, .13], [.115, .070, .150]), .02).piu(S.e([0, .055, .185], [.062, .050, .075]), .04).piu(S.c([0, .02, 0], [0, .03, -.08], .035, .045), .03).piu(S.e([0, .075, -.27], [.165, .140, .215], [.12, 0, 0]), .03);
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) s.meno(S.c([0, .10, .10 + i * .035 - .03], [k * .12, .055, .06 + i * .055], .006), .014);
  for (const k of [-1, 1]) { s.piu(S.e([k * .034, .000, .285], [.032, .046, .042], [.3, 0, 0]), .012).piu(S.c([k * .034, -.035, .310], [k * .016, -.105, .290], .013, .002), .008, 2); s.piu(S.c([k * .060, .000, .25], [k * .115, .035, .345], .017, .014), .01).piu(S.c([k * .115, .035, .345], [k * .085, -.070, .405], .014, .010), .008); for (let i = 0; i < 3; i++) s.piu(S.c([k * (.012 + i * .012), .02, -.47], [k * (.014 + i * .016), .03 - i * .01, -.53], .013, .005), .01); }
  for (const [x, y, z, r] of [[.022, .075, .252, .017], [.052, .078, .235, .013], [.026, .103, .222, .011], [.062, .100, .200, .009]]) for (const k of [-1, 1]) s.piu(S.e([x * k, y, z], [r, r, r]), .002, 3);
  // sul dorso qualcosa preme da dentro: una faccia
  s.meno(S.e([.052, .195, -.245], [.026, .030, .036]), .02).meno(S.e([-.052, .195, -.245], [.026, .030, .036]), .02).meno(S.e([0, .165, -.395], [.040, .030, .030]), .02).piu(S.e([0, .212, -.30], [.016, .012, .040]), .03);
  s.pelle = (x, y, z, d) => abs(d) < .05 ? .005 * rum(x * 32, y * 32, z * 22) + .003 * rum(x * 90, y * 90, z * 90) : 0; return s;
}

/* LA LUMACA COL BERRETTO: il guscio rosso a spirale, il corpo verde scuro, la faccia da vecchio, la coppola di traverso */
function lumaca() {
  const s = scultura(); s.ao = .07;
  // il piede: largo, coi bordi che si arricciano; la coda si assottiglia
  s.piu(S.e([0, .045, -.05], [.135, .055, .40]), .03, 6).piu(S.c([0, .05, -.30], [0, .018, -.60], .070, .012), .06, 6).piu(S.e([0, .050, .24], [.115, .055, .17]), .06, 6);
  for (const k of [-1, 1]) for (let i = 0; i < 13; i++) { const z = -.40 + i * .062, w = .118 + .022 * sin(i * 1.9 + k) - max(0, abs(i - 6) - 3) * .017; s.piu(S.e([k * w, .020 + .010 * sin(i * 2.3), z], [.030, .016, .030]), .022, 6); }
  // il collo che si alza, la testa, le guance che cadono
  s.piu(S.c([0, .10, .14], [0, .24, .345], .105, .074), .09, 6, .35).piu(S.c([0, .22, .33], [0, .335, .425], .072, .068), .05, 6, .8); s.testa = 1;
  s.piu(S.e([0, .335, .445], [.066, .070, .074]), .04, 6).piu(S.e([0, .295, .495], [.046, .036, .040]), .025, 6);
  for (const k of [-1, 1]) { s.piu(S.e([k * .044, .290, .470], [.027, .042, .036], [.2, 0, k * .2]), .02, 6).piu(S.e([k * .030, .352, .497], [.022, .011, .016], [0, 0, k * -.35]), .014, 6); s.meno(S.e([k * .027, .337, .512], [.013, .009, .012]), .008); s.piu(S.e([k * .026, .337, .503], [.0085, .0085, .0085]), .001, 3); }
  s.piu(S.e([0, .325, .520], [.015, .020, .020]), .012, 6); s.meno(S.e([0, .280, .525], [.030, .0085, .030], [.25, 0, 0]), .006, 1); for (let i = 0; i < 5; i++) s.piu(S.c([(i - 2) * .0095, .289, .519 - abs(i - 2) * .003], [(i - 2) * .0095, .279, .521 - abs(i - 2) * .003], .0040, .0028), .001, 2);
  // la barba di carne, i tentacoli corti, i peduncoli lunghi con gli occhi in cima
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .017; s.piu(S.c([a, .264, .492 - abs(i - 3) * .006], [a * 1.5, .195 + .016 * (i % 3), .498 - abs(i - 3) * .010], .0088, .0030), .008, 6); }
  for (const k of [-1, 1]) { s.piu(S.c([k * .040, .300, .505], [k * .066, .272, .575], .011, .007), .010, 6).piu(S.c([k * .046, .375, .435], [k * .088, .485, .462], .017, .0115), .016, 6).piu(S.c([k * .088, .485, .462], [k * .118, .590, .515], .0115, .0095), .006, 6).piu(S.e([k * .119, .598, .519], [.0195, .0195, .0195]), .006, 6).piu(S.e([k * .121, .601, .530], [.0140, .0140, .0140]), .001, 3); }
  // la coppola: la cupola schiacciata, il bordo, la visiera, il bottone
  { const g = [.16, 0, .20], c = [.006, .408, .430]; s.piu(S.e(c, [.084, .029, .090], g), .004, 8).piu(S.e([c[0] - .010, c[1] + .010, c[2] - .012], [.070, .031, .070], g), .02, 8).piu(S.e([c[0] + .004, c[1] - .020, c[2] + .084], [.056, .0085, .044], [.38, 0, .16]), .010, 8).piu(S.e([c[0] - .010, c[1] + .043, c[2] - .014], [.0085, .006, .0085]), .003, 8); for (let i = 0; i < 6; i++) { const a = i * 1.047; s.meno(S.c([c[0] - .010, c[1] + .046, c[2] - .012], [c[0] + cos(a) * .080, c[1] + .010, c[2] + sin(a) * .086], .0030), .006); } }
  s.testa = 0;
  // il guscio: un tubo che gira su se stesso e cresce, un po' storto
  { const G = 2.75 * 2 * PI, N = 74, c = [0, .345, -.115]; let a0 = null; for (let i = 0; i <= N; i++) { const t = i / N, a = t * G, r = .012 * Math.exp(a * .172), q = r * .56, an = -a + G - 1.95, P = [c[0] + .075 - .075 * t * t * 1.0, c[1] + cos(an) * r * .98, c[2] + sin(an) * r]; if (a0) s.piu(S.c(a0[0], P, a0[1], q * 1.04 + .010), .010, 7); a0 = [P, q * 1.04 + .010]; } s.piu(S.e([.0, .345, -.115], [.088, .125, .125]), .03, 7); s.meno(S.e([0, .165, .115], [.085, .075, .060], [.6, 0, 0]), .02, 1); }
  // sul guscio e' cresciuto qualcosa: chiodi, denti
  for (let i = 0; i < 7; i++) { const a = -.9 + i * .42, r = .232 + .008 * sin(i * 3); s.piu(S.c([.012 * sin(i * 4), .345 + cos(a) * r, -.115 - sin(a) * r], [.020 * sin(i * 4), .345 + cos(a) * (r + .036 + .02 * (i % 2)), -.115 - sin(a) * (r + .036 + .02 * (i % 2))], .0125, .0022), .008, 2); }
  s.pelle = (x, y, z, d) => { if (abs(d) > .03) return 0; const sg = hypot(y - .345, z + .115); if (y > .13 && z < .115 && sg < .30) { const a = Math.atan2(z + .115, y - .345); return .0030 * sin(a * 46 + rum(x * 20, y * 20, z * 20) * 2) * lim(sg * 7, 0, 1) + .0022 * rum(x * 70, y * 70, z * 70); } if (y > .392 && abs(x) < .1) return .0010 * rum(x * 260, y * 260, z * 260); const c = rum(x * 95, y * 60, z * 60); return .0032 * abs(c) + .0018 * rum(x * 190, y * 120, z * 190); }; return s;
}

/* ognuno nel suo filo di lavoro, tre alla volta. Il terzo argomento (facoltativo) rifa' solo alcuni: coniglio,ragno */
const LAVORI = { colosso: [colosso, .0115, 30000], colosso0: [colosso, .016, 11000, .03], abitante: [abitante, .010, 11000], coniglio: [coniglio, .0042, 9000], coniglio0: [coniglio, .0062, 2200, .03], abitante0: [abitante, .014, 3000, .03], ragno: [ragno, .0052, 5000], ragno0: [ragno, .009, 1100, .04], lumaca: [lumaca, .0050, 12000], lumaca0: [lumaca, .0085, 2600, .03] };
const QUI = dirname(fileURLToPath(import.meta.url)), FILE = join(QUI, 'creature.bin'), pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, 32)]), B = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
if (!isMainThread) { const [f, ...o] = LAVORI[workerData]; parentPort.postMessage(leva(workerData, f(), ...o)); }
else {
  const vecchi = {}; if (existsSync(FILE)) { const b = readFileSync(FILE), h = b.readUInt32LE(0); let o = 4 + h; for (const q of JSON.parse(b.subarray(4, 4 + h))) { const l = q.n * 12 + Math.ceil(q.i * 2 / 4) * 4; vecchi[q.nome] = { ...q, dati: b.subarray(o, o + l) }; o += l; } }
  const solo = process.argv[3]?.split(','), coda = Object.keys(LAVORI).filter(n => !vecchi[n] || !solo || solo.includes(n.replace('0', ''))), fatti = { ...vecchi };
  await Promise.all([0, 1, 2].map(async () => { while (coda.length) { const n = coda.shift(); const q = await new Promise((si, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: n, argv: process.argv.slice(2) }); w.once('message', si); w.once('error', no); }); fatti[n] = { nome: n, n: q.n, i: q.i, lo: q.lo.map(v => +v.toFixed(5)), gr: +q.gr.toFixed(5), dati: Buffer.concat([B(q.A), B(q.N), pad(B(q.I))]) }; } }));
  const F = Object.keys(LAVORI).map(n => fatti[n]), H = pad(Buffer.from(JSON.stringify(F.map(({ dati, ...q }) => q)))), L = Buffer.alloc(4); L.writeUInt32LE(H.length); const t = Buffer.concat([L, H, ...F.map(q => q.dati)]); writeFileSync(FILE, t); console.log((t.length / 1024).toFixed(0) + ' KB');
}
