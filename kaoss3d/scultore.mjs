/* =========================================================
   LO SCULTORE — gli attrezzi: una forma e' una somma di pezzi morbidi
   (campo di distanza) che diventa una pelle di triangoli. Lo usano
   piazza/scolpisci.mjs e stanze/scolpisci.mjs, che scrivono i .bin.
   Per ogni punto: posizione, normale, materia, buio, quanto segue la testa.
   ========================================================= */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { MeshoptSimplifier: SIM } = createRequire(join(process.argv[2] || '.', 'x.js'))('meshoptimizer'); await SIM.ready;

export const { sin, cos, sqrt, abs, min, max, hypot, PI } = Math, lim = (v, a, b) => v < a ? a : v > b ? b : v;
let seme = 7; export const R = () => ((seme = Math.imul(seme, 1664525) + 1013904223 >>> 0) / 4294967296);
/* il rumore: per la pelle che non e' liscia */
const hs = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 % 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function rum(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), L = (p, q, t) => p + (q - p) * t; return L(L(L(hs(i, j, k), hs(i + 1, j, k), a), L(hs(i, j + 1, k), hs(i + 1, j + 1, k), a), b), L(L(hs(i, j, k + 1), hs(i + 1, j, k + 1), a), L(hs(i, j + 1, k + 1), hs(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; }

/* ---------------- le forme ---------------- */
const rot = (rx = 0, ry = 0, rz = 0) => { const a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz); return [c * e + d * b * f, -c * f + d * b * e, d * a, a * f, a * e, -b, -d * e + c * b * f, d * f + c * b * e, c * a]; };
export const S = {
  /* ellissoide */ e: (c, r, g = [0, 0, 0]) => { const M = rot(...g), q = min(...r); return { b: [c, max(...r)], f: (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const X = (M[0] * x + M[3] * y + M[6] * z), Y = (M[1] * x + M[4] * y + M[7] * z), Z = (M[2] * x + M[5] * y + M[8] * z), k0 = hypot(X / r[0], Y / r[1], Z / r[2]), k1 = hypot(X / r[0] / r[0], Y / r[1] / r[1], Z / r[2] / r[2]); return k0 < 1e-4 ? -q : k0 * (k0 - 1) / k1; } }; },
  /* cono coi capi tondi, da a (raggio ra) a b (raggio rb) */ c: (a, b, ra, rb = ra) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9; return { b: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], sqrt(L) / 2 + max(ra, rb)], f: (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = lim((px * d[0] + py * d[1] + pz * d[2]) / L, 0, 1); return hypot(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - (ra + (rb - ra) * t); } }; }
};
/* una scultura: si aggiunge, si toglie, si sfuma */
export function scultura() {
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
export function leva(nome, sc, passo, tri, err = .012) {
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

/* ognuno nel suo filo di lavoro, tre alla volta. Il terzo argomento (facoltativo) rifa' solo alcuni: coniglio,ragno */
export async function bottega(LAVORI, chi, file) {
const FILE = join(dirname(fileURLToPath(chi)), file), pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, 32)]), B = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
if (!isMainThread) { const [f, ...o] = LAVORI[workerData]; parentPort.postMessage(leva(workerData, f(), ...o)); }
else {
  const vecchi = {}; if (existsSync(FILE)) { const b = readFileSync(FILE), h = b.readUInt32LE(0); let o = 4 + h; for (const q of JSON.parse(b.subarray(4, 4 + h))) { const l = q.n * 12 + Math.ceil(q.i * 2 / 4) * 4; vecchi[q.nome] = { ...q, dati: b.subarray(o, o + l) }; o += l; } }
  const solo = process.argv[3]?.split(','), coda = Object.keys(LAVORI).filter(n => !vecchi[n] || !solo || solo.includes(n.replace('0', ''))), fatti = { ...vecchi };
  await Promise.all([0, 1, 2].map(async () => { while (coda.length) { const n = coda.shift(); const q = await new Promise((si, no) => { const w = new Worker(fileURLToPath(chi), { workerData: n, argv: process.argv.slice(2) }); w.once('message', si); w.once('error', no); }); fatti[n] = { nome: n, n: q.n, i: q.i, lo: q.lo.map(v => +v.toFixed(5)), gr: +q.gr.toFixed(5), dati: Buffer.concat([B(q.A), B(q.N), pad(B(q.I))]) }; } }));
  const F = Object.keys(LAVORI).map(n => fatti[n]), H = pad(Buffer.from(JSON.stringify(F.map(({ dati, ...q }) => q)))), L = Buffer.alloc(4); L.writeUInt32LE(H.length); const t = Buffer.concat([L, H, ...F.map(q => q.dati)]); writeFileSync(FILE, t); console.log((t.length / 1024).toFixed(0) + ' KB');
}
}
