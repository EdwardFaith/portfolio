/* =========================================================
   LE MANI SULLA PISTOLA — scolpite dal codice (campo di distanza), come le creature della piazza.
   Presa vera a due mani, pollici in avanti: la destra impugna, la sinistra riempie il fianco e chiude davanti.
   Si lancia a mano quando si cambia una forma:
     node kaoss3d/mani/scolpisci-mani.mjs <cartella con meshoptimizer>
   e scrive kaoss3d/mani/pistola.bin (lo legge guanto.js: maniPistola).
   Dopo la pistola: LE TRE PRESE delle altre armi (prese.bin), sullo stesso stampo. Le dita non sono messe a occhio:
   ogni falange si chiude finche' tocca il manico, come una mano vera.
     grilletto  impugna un calcio a pistola, l'indice sul grilletto
     pugno      chiusa attorno a un manico (katana, mazza, impugnatura davanti)
     sotto      il palmo sotto la canna, il pollice lungo il fianco
   node … <cartella> prese   rifa' solo quelle; senza niente, solo la pistola.
   Misure in metri, nello spazio del manico: y su lungo il manico (0 = sotto il fusto), x a destra, z verso chi spara.
   ========================================================= */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { MeshoptSimplifier: SIM } = createRequire(join(process.argv[2] || '.', 'x.js'))('meshoptimizer'); await SIM.ready;
const { min, max, abs, hypot, exp, sin, cos, sqrt } = Math, lim = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, passo = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const mix = (a, b, t) => a + (b - a) * t, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nor = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const hs = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const rum = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k); let r = 0; for (let q = 0; q < 8; q++) r += hs(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c); return r - .5; };

/* un cono coi capi tondi: distanza e a che punto si e' (0..1) */
const osso = (p, a, b, ra, rb) => { const d = sub(b, a), t = lim(dot(sub(p, a), d) / dot(d, d)); return [hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - mix(ra, rb, t), t]; };
const uovo = (p, c, r, ax) => { const q = sub(p, c), u = ax.map((a, i) => dot(q, a) / r[i]), k0 = hypot(...u), k1 = hypot(...u.map((v, i) => v / r[i])); return k0 < 1e-6 ? -min(...r) : k0 * (k0 - 1) / k1; };

/* un dito: quattro punti (nocca, falange, falangina, punta). Il guanto finisce poco dopo la prima piega; l'unghia guarda verso «dorso» */
function dito(p, D) {
  const [P0, P1, P2, P3] = D.p, r = D.r; const a = osso(p, P0, P1, r * 1.14, r * 1.02), b = osso(p, P1, P2, r * 1.03, r * .93), c = osso(p, P2, P3, r * .93, r * .80);
  let d = smin(smin(a[0], b[0], r * .45), c[0], r * .45); const q = a[0] <= b[0] && a[0] <= c[0] ? a[1] : b[0] <= c[0] ? 1 + b[1] : 2 + c[1];
  // le nocche escono sul dorso, i polpastrelli dentro
  const esce = (o, k, h) => { const f = nor(D.dorso), C = [o[0] + f[0] * r * h, o[1] + f[1] * r * h, o[2] + f[2] * r * h]; d = smin(d, hypot(...sub(p, C)) - r * k, r * .7); };
  esce(P1, .72, .46); esce(P2, .62, .40);
  const G = D.guanto; if (q < G) d -= .00085 * passo(G, G - .03, q) + .0010 * exp(-(((q - G + .07) / .035) ** 2)); // lo spessore del cuoio e l'orlo cucito
  const pieghe = exp(-(((q - 1) / .16) ** 2)) * .00042 + exp(-(((q - 2) / .13) ** 2)) * .00034; if (pieghe > 1e-5) d += pieghe * sin(q * 95);
  let unghia = 0; if (D.unghia) { const f = nor(D.unghia), t = nor(sub(P3, P2)), n = nor(sub(f, t.map(v => v * dot(f, t)))), s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], C = P3.map((v, i) => v + n[i] * r * .60 + t[i] * r * .10), u = uovo(p, C, [r * .60, r * .24, r * .80], [s, n, t]); unghia = u; d = min(d, u); }
  return [d, q, unghia];
}
const lato = (s, [x, y, z]) => [x * s, y, z];

/* ---- la destra ---- */
const destra = {
  polso: [.030, -.074, .094], verso: null, palmo: [.0305, -.030, .022],
  dita: [
    { p: [[.0330, .0030, .0170], [.0325, .0015, -.0270], [.0185, -.0080, -.0475], [.0015, -.0098, -.0500]], r: .0094, dorso: [1, .2, -.2], guanto: 1.32 },
    { p: [[.0360, -.0190, .0170], [.0315, -.0225, -.0255], [.0045, -.0235, -.0385], [-.0195, -.0225, -.0300]], r: .0098, dorso: [.8, 0, -.6], guanto: 1.30 },
    { p: [[.0355, -.0400, .0200], [.0305, -.0425, -.0225], [.0035, -.0430, -.0365], [-.0190, -.0420, -.0275]], r: .0095, dorso: [.8, 0, -.6], guanto: 1.30 },
    { p: [[.0330, -.0590, .0250], [.0285, -.0610, -.0130], [.0050, -.0610, -.0315], [-.0155, -.0600, -.0265]], r: .0085, dorso: [.8, 0, -.6], guanto: 1.30 }],
  pollice: { p: [[-.0030, -.0120, .0385], [-.0225, .0005, .0240], [-.0275, .0060, -.0050], [-.0258, .0075, -.0275]], r: .0104, dorso: [-.5, .85, .1], guanto: 1.62, unghia: [-.55, .83, 0] }
};
/* ---- la sinistra: il palmo sul fianco scoperto, le dita sopra quelle dell'altra, il pollice davanti e sotto l'altro pollice ---- */
const sinistra = {
  polso: [-.051, -.086, .082], palmo: [-.0375, -.044, .018],
  dita: [
    { p: [[-.0465, -.0235, -.0130], [-.0305, -.0275, -.0520], [.0030, -.0290, -.0590], [.0285, -.0285, -.0480]], r: .0097, dorso: [-.5, 0, -.85], guanto: 1.30 },
    { p: [[-.0480, -.0430, -.0110], [-.0315, -.0470, -.0510], [.0035, -.0485, -.0575], [.0300, -.0475, -.0455]], r: .0098, dorso: [-.5, 0, -.85], guanto: 1.30 },
    { p: [[-.0470, -.0625, -.0070], [-.0310, -.0665, -.0460], [.0030, -.0675, -.0530], [.0280, -.0660, -.0415]], r: .0094, dorso: [-.5, 0, -.85], guanto: 1.30 },
    { p: [[-.0440, -.0800, .0000], [-.0305, -.0840, -.0340], [-.0010, -.0845, -.0430], [.0205, -.0830, -.0345]], r: .0084, dorso: [-.5, 0, -.85], guanto: 1.30 }],
  pollice: { p: [[-.0265, -.0360, .0420], [-.0400, -.0190, .0180], [-.0440, -.0115, -.0140], [-.0395, -.0085, -.0400]], r: .0104, dorso: [-.75, .65, 0], guanto: 1.62, unghia: [-.80, .60, 0] }
};
/* il manico e' inclinato all'indietro: piu' si scende, piu' le mani arretrano */
const PENDE = .245; for (const M of [destra, sinistra]) for (const q of [M.polso, M.palmo, ...M.dita.flatMap(d => d.p), ...M.pollice.p]) if (q[1] < 0) q[2] -= q[1] * PENDE;
function campo(M, s) {
  const K = M.dita.map(d => d.p[0]), Q = M.pollice.p[0], W = M.polso, asse = nor(sub(M.palmo, W)); M.asse = asse; const W1 = W.map((v, i) => v + asse[i] * .030), C = K[1].map((v, i) => (v + K[2][i]) / 2);
  const croce = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], meta = Q.map((v, i) => mix(v, K[0][i], .52)), lungoM = nor(sub(meta, W)), latoM = nor(croce(lungoM, nor(croce(sub(K[0], Q), lungoM))));
  const fuori = nor([s, 0, .35]), out = { m: 0, q: 0, u: 1, s: 0 };
  return Object.assign((x, y, z, vuole) => {
    const p = [x, y, z]; let pal = 1;
    // i quattro metacarpi: il dorso scende un po' fra l'uno e l'altro
    const met = K.map((k, i) => osso(p, k, W1.map((v, j) => v + (j === 1 ? (1.5 - i) * .0085 : 0)), .0118 - i * .0004, .0150)); for (const m of met) pal = smin(pal, m[0], .0075);
    pal = smin(pal, osso(p, C, W1, .0165, .0215)[0], .012);                                                // il pieno del palmo
    pal = smin(pal, osso(p, W, W1, .0245, .0235)[0], .018);                                                // il polso
    pal = smin(pal, osso(p, K[3], W1.map((v, j) => v - (j === 1 ? .012 : 0)), .0105, .0170)[0], .012);     // il taglio della mano
    pal = smin(pal, osso(p, Q, W1.map((v, j) => mix(v, Q[j], .25)), .0150, .0190)[0], .014);               // il muscolo del pollice
    pal = smin(pal, osso(p, Q, K[0], .0088, .0092)[0], .013);                                              // la pelle fra pollice e indice
    const F = M.dita.map(d => dito(p, d)), T = dito(p, M.pollice); let f = 1; for (const q of F) f = smin(f, q[0], .0016);
    let d = smin(pal, f, .0095); d = smin(d, T[0], .0085);
    // il cinturino al polso
    const a = dot(sub(p, W), asse); if (a < .022) d -= .0016 * passo(.0205, .0190, a) * passo(.0020, .0035, a);
    // le placche sulle nocche, cucite
    let placca = 0; for (let i = 0; i < 4; i++) { const k = K[i], o = [k[0] + fuori[0] * .0085, k[1], k[2] + fuori[2] * .0085], e = hypot((p[0] - o[0]) / .010, (p[1] - o[1]) / .0078, (p[2] - o[2]) / .0125); placca = max(placca, passo(1.02, .90, e)); } d -= .0012 * placca;
    // la cucitura lungo il dorso
    let cuce = 0; if (pal < .004) for (let i = 0; i < 3; i++) { const g = osso(p, K[i].map((v, j) => (v + K[i + 1][j]) / 2 + (j === 0 ? s * .012 : 0)), W1.map((v, j) => v + (j === 1 ? (1 - i) * .0085 : j === 0 ? s * .022 : 0)), 0, 0); cuce = max(cuce, exp(-((g[0] / .0022) ** 2)) * passo(.05, .15, g[1]) * passo(.85, .6, g[1])); } d += .0009 * cuce;
    // la cucitura lunga che divide il pezzo del pollice dal dorso: si vede sempre, sta davanti agli occhi. Un solco e i punti
    let filo = 0; if (pal < .006 && a > .026) { const m = dot(sub(p, meta), lungoM), h = dot(sub(p, meta), latoM) - .0030 * sin(m * 45); if (m > -.075 && m < .012) { d += .0011 * exp(-((h / .0010) ** 2)); const pt = exp(-(((abs(h) - .0030) / .0009) ** 2)) * passo(.15, .6, sin(m * 1150)); d -= .0006 * pt; filo = max(pt, 0); } }
    // il cuoio si arriccia sopra il cinturino, e dove il pollice si apre
    const ric = passo(.022, .030, a) * passo(.062, .036, a); if (ric > 0) d += .00085 * ric * sin(a * 760 + 5 * rum(x * 55, y * 55, z * 55));
    { const e = hypot(p[0] - Q[0], p[1] - Q[1], p[2] - Q[2]); if (e < .034) d += .00050 * passo(.034, .016, e) * sin(e * 1050 + 4 * rum(x * 70, y * 70, z * 70)); }
    d += .00055 * rum(x * 150, y * 150, z * 150) + .00022 * rum(x * 420, y * 420, z * 420);
    if (vuole) { let b = pal, m = 0, q = 0, u = 1; F.forEach((e, i) => { if (e[0] < b) { b = e[0]; m = 1 + i; q = e[1]; } }); if (T[0] < b) { b = T[0]; m = 5; q = T[1]; } if (T[2]) u = T[2]; Object.assign(out, { m, q, u, placca, cuce, a, filo, us: rum(x * 62, y * 62, z * 62) + .5 * rum(x * 170, y * 170, z * 170) }); }
    return d;
  }, { out });
}
/* i colori, gli stessi di guanto.js */
const CUOIO = [.036, .030, .027], CUOIO2 = [.017, .015, .014], CUCITO = [.15, .115, .08], PELLE = [.42, .235, .155], ROSSA = [.46, .19, .125], UNGHIA = [.40, .24, .175], CONSUMO = [.105, .080, .062], FILO = [.30, .24, .17], misc = (a, b, t) => a.map((v, i) => mix(v, b[i], lim(t)));
function colore(M, o, p, buio) {
  const D = o.m === 5 ? M.pollice : o.m ? M.dita[o.m - 1] : null; let c = CUOIO;
  if (D && o.q > D.guanto) { c = misc(PELLE, ROSSA, exp(-(((o.q - 2) / .16) ** 2)) * .7 + passo(2.6, 3, o.q) * .5); if (o.u < .0004) c = UNGHIA; else if (o.u < .0011) c = misc(ROSSA, [.2, .08, .05], .5); }
  else if (D && o.q > D.guanto - .085) c = o.q > D.guanto - .03 ? CUOIO2 : CUCITO;
  else if (o.a < .0205 && o.a > .002) c = CUOIO2;
  else { if (o.placca > .55) c = CUOIO2; else if (o.placca > .08) c = misc(CUOIO, CUCITO, .55); if (o.cuce > .4) c = misc(c, CUCITO, .6 * o.cuce); c = misc(c, CONSUMO, passo(.04, .42, o.us) * .75); if (o.filo > .25) c = misc(c, FILO, o.filo * 1.4); }
  return c.map(v => v * mix(.22, 1, buio));
}
function scolpisci(nome, M, s, passoG, tri) {
  const f = campo(M, s), lo = [1, 1, 1], hi = [-1, -1, -1]; for (const q of [...M.dita.flatMap(d => d.p), ...M.pollice.p, M.polso]) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], q[k] - .030); hi[k] = max(hi[k], q[k] + .030); }
  const [nx, ny, nz] = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / passoG)), D = new Float32Array(nx * ny * nz).fill(1), ix = (i, j, k) => (k * ny + j) * nx + i, B = 6;
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) { const c = f(lo[0] + (I + B / 2) * passoG, lo[1] + (J + B / 2) * passoG, lo[2] + (K + B / 2) * passoG); const lon = abs(c) > passoG * B * 1.25 + .004; for (let k = K; k < min(nz, K + B); k++) for (let j = J; j < min(ny, J + B); j++) for (let i = I; i < min(nx, I + B); i++) D[ix(i, j, k)] = lon ? c : f(lo[0] + i * passoG, lo[1] + j * passoG, lo[2] + k * passoG); }
  const V = [], T = [], id = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let n = 0, S = [0, 0, 0]; const v = q => D[ix(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; for (let q = 0; q < 8; q++) for (let e = 0; e < 3; e++) { const b = 1 << e; if (q & b) continue; const a = v(q), c = v(q | b); if (a < 0 === c < 0) continue; const t = a / (a - c); for (let w = 0; w < 3; w++) S[w] += (q >> w & 1) + (w === e ? t : 0); n++; } if (n) { id[ix(i, j, k)] = V.length / 3; V.push(lo[0] + (i + S[0] / n) * passoG, lo[1] + (j + S[1] / n) * passoG, lo[2] + (k + S[2] / n) * passoG); } }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[ix(i, j, k)]; for (let e = 0; e < 3; e++) { const c = D[ix(i + (e === 0), j + (e === 1), k + (e === 2))]; if (a < 0 === c < 0) continue; const u = (e + 1) % 3, w = (e + 2) % 3, g = (du, dw) => { const q = [i, j, k]; q[u] -= du; q[w] -= dw; return id[ix(...q)]; }, [A, Bb, C, E] = [g(0, 0), g(1, 0), g(1, 1), g(0, 1)]; if (min(A, Bb, C, E) < 0) continue; a < 0 ? T.push(A, Bb, C, A, C, E) : T.push(A, C, Bb, A, E, C); } }
  const pos = new Float32Array(V), col = new Float32Array(V.length); for (let i = 0; i < V.length; i += 3) { f(V[i], V[i + 1], V[i + 2], 1); const c = colore(M, f.out, null, 1); col.set(c.map(v => sqrt(v)), i); }
  const [I, err] = SIM.simplifyWithAttributes(new Uint32Array(T), pos, 3, col, 3, [.35, .35, .35], null, tri * 3, .02, []);
  const mappa = new Map(), idx = new Uint16Array(I.length), P = []; I.forEach((v, i) => { if (!mappa.has(v)) { mappa.set(v, P.length); P.push(v); } idx[i] = mappa.get(v); });
  const n = P.length, oP = new Int16Array(n * 4), oN = new Int8Array(n * 4), oC = new Uint8Array(n * 4), e = .0007; let fuori = 0;
  P.forEach((v, i) => {
    const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2], N = nor([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]); let b = 0; for (const h of [.002, .005, .010, .018]) b += lim(f(x + N[0] * h, y + N[1] * h, z + N[2] * h) / h); b = lim((b / 4 - .15) / .8);
    f(x, y, z, 1); const c = colore(M, f.out, null, b); [x, y, z].forEach((q, w) => oP[i * 4 + w] = Math.round(q / .2 * 32767)); N.forEach((q, w) => oN[i * 4 + w] = Math.round(q * 127)); c.forEach((q, w) => oC[i * 4 + w] = Math.round(sqrt(q) * 255));
  });
  console.log(nome, V.length / 3, '→', n, 'punti', I.length / 3, 'triangoli', err.toFixed(5));
  return { testa: { nome, n, i: idx.length, W: M.polso, dir: M.asse }, dati: [oP, oN, oC, idx] };
}

/* ---- un file: quante mani si vuole ---- */
function scrivi(file, F) {
  const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, 32)]), H = pad(Buffer.from(JSON.stringify(F.map(q => q.testa)))), L = Buffer.alloc(4); L.writeUInt32LE(H.length);
  const t = Buffer.concat([L, H, ...F.flatMap(q => q.dati.map(a => pad(Buffer.from(a.buffer, a.byteOffset, a.byteLength))))]); writeFileSync(join(dirname(fileURLToPath(import.meta.url)), file), t); console.log(file, (t.length / 1024 | 0) + ' KB');
}

/* ---- le tre prese: una mano destra attorno a un manico che sale lungo y (il palmo a destra, le dita girano davanti, verso -z).
   rs, rf: mezza larghezza e mezza profondita' del manico. La sinistra e' la stessa mano allo specchio (guanto.js) ---- */
function presa(tipo, rs, rf, grill) {
  const manico = (x, z) => { const a = Math.atan2(z, x), c = abs(cos(a)), q = abs(sin(a)); return hypot(x, z) - 1 / Math.pow(Math.pow(c / rs, 2.5) + Math.pow(q / rf, 2.5), 1 / 2.5); };
  const LU = [[.0440, .0265, .0200], [.0470, .0295, .0210], [.0440, .0275, .0205], [.0355, .0215, .0185]], RG = [.0095, .0098, .0095, .0085], ALT = [.0315, .0108, -.0102, -.0300], sotto = tipo === 'sotto', dita = [];
  for (let i = 0; i < 4; i++) {
    const r = RG[i], K = sotto ? [rs + .0150, ALT[i] * 1.08, .0165 + [.002, 0, .002, .006][i]] : [rs + .0165 - (i === 3 ? .002 : 0), ALT[i], .0135 + [.001, 0, .002, .006][i]], p = [K]; let v = Math.atan2(-1, .25), P = K;   // la prima falange parte in avanti e un poco in fuori
    if (i === 0 && tipo === 'grilletto') { const [, gy, gz] = grill; dita.push({ p: [K, [rs + .0145, mix(K[1], gy, .62), mix(K[2], gz, .58)], [.0165, gy + .0012, gz + .0010], [-.0010, gy - .0004, gz - .0068]], r, dorso: [1, .2, -.2], guanto: 1.32 }); continue; }
    for (let f = 0; f < 3; f++) {   // si chiude finche' la falange tocca
      const L = LU[i][f], gira = f ? 2.0 : 1.5, rr = r * [1.02, .93, .84][f] * .90; let k = 0; for (; k < gira; k += .01) { let tocca = 0; for (let t = .15; t <= 1; t += .05) { const x = P[0] + cos(v - k) * L * t, z = P[2] + sin(v - k) * L * t; if (manico(x, z) < rr) { tocca = 1; break; } } if (tocca) break; }
      k = max(0, k - .01); v -= k; P = [P[0] + cos(v) * L, K[1] * (sotto ? 1 : 1 - .05 * (f + 1)) - (sotto ? .0012 * (f + 1) : 0), P[2] + sin(v) * L]; p.push(P);
    }
    dita.push({ p, r, dorso: sotto ? [.6, 0, -.8] : [.8, 0, -.6], guanto: 1.30, unghia: sotto ? [-.2, 0, -1] : 0 });
  }
  const M = { dita };
  if (sotto) { M.polso = [rs + .0370, -.0690, rf + .0400]; M.palmo = [rs + .0190, .0000, rf * .55]; M.pollice = { p: [[rs + .0100, -.0260, rf + .0130], [rs * .62, -.0030, rf + .0165], [-.0010, .0260, rf + .0125], [-.0075, .0490, rf + .0100]], r: .0104, dorso: [-.35, 0, .95], guanto: 1.62, unghia: [-.35, 0, .95] }; }
  else if (tipo === 'grilletto') { M.polso = [rs * .5 + .0215, -.0470, rf + .0790]; M.palmo = [rs + .0130, -.0040, rf * .6]; M.pollice = { p: [[-.0010, .0140, rf + .0150], [-rs - .0060, .0270, rf + .0010], [-rs - .0118, .0350, -.0050], [-rs - .0100, .0385, -.0290]], r: .0104, dorso: [-.5, .85, .1], guanto: 1.62, unghia: [-.55, .83, 0] }; }
  else { M.polso = [rs * .5 + .0225, -.0420, rf + .0780]; M.palmo = [rs + .0130, .0000, rf * .6]; M.pollice = { p: [[.0010, .0090, rf + .0150], [-rs - .0055, .0250, rf + .0040], [-rs - .0118, .0390, -.0060], [-rs - .0050, .0440, -rf - .0100]], r: .0104, dorso: [-.6, .75, .1], guanto: 1.62, unghia: [-.62, .78, 0] }; }
  M.manico = [rs, rf, grill]; return M;
}
const solo = process.argv[3];
if (solo !== 'prese') scrivi('pistola.bin', [scolpisci('destra', destra, 1, .00080, 11000), scolpisci('sinistra', sinistra, -1, .00080, 11000)]);
else { const P = { grilletto: presa('grilletto', .0185, .026, [0, .0390, -.0560]), pugno: presa('pugno', .0180, .0190), sotto: presa('sotto', .0260, .0280) }; const passo_ = +process.argv[4] || .00080; scrivi('prese.bin', Object.entries(P).map(([n, M]) => { const q = scolpisci(n, M, 1, passo_, 9500); q.testa.manico = M.manico; return q; })); }
