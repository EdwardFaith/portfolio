/* =========================================================
   LO SPAZIO — che cosa c'e' in ogni punto della stanza, visto da LUI.
   Dai triangoli veri dei mobili si fa una griglia in tre dimensioni: ogni
   nodo sa qual e' la cosa piu' vicina e quanto dista. Con quella si sa
   tutto: se una mano ci sta, da che parte spostarla, se si passa in piedi,
   se si passa solo gattonando, su che cosa si puo' saltare, che cosa
   bisogna sfondare. Quando una cosa si rompe si rifa' solo quel pezzo.
   ========================================================= */
import { LX, LZ, ALTO } from './fisica.js?v=2';
const { min, max, abs, hypot, floor, ceil, round, sqrt } = Math;
const P = .5, NX = 61, NZ = 69, NY = 33, RIGA = NX * NZ, TUTTI = RIGA * NY, LONTANO = 9;
const X = i => i * P - 15, Z = k => k * P - 17, ix = x => max(0, min(NX - 1, round((x + 15) / P))), iz = z => max(0, min(NZ - 1, round((z + 17) / P)));
/* che cosa si rompe. Il numero: quanto gli costa passarci in mezzo quando ti insegue */
export const FRAGILI = { tavolino: 5, comodino: 6, lampada: 4, pianta: 4, cavallo: 5, tele: 7, tavolo: 14 };
/* su che cosa salta */
const SALIBILI = { letto: 1, divano: 1, tavolo: 1, tavolino: 1, bancone: 1, cucina: 1, radio: 1, vasca: 1, tele: 1, comodino: 1 };
/* quanto e' largo: in piedi, e a quattro zampe */
const RITTO = y => y < 4.2 ? 1.0 : y < 8.6 ? 1.3 : 1.5, CARPONI = y => y < 4.6 ? 1.35 : 1.15, H_SU = 11.5, H_GIU = 5.0;

export function creaSpazio(T, pezzi, S, cose = []) {   // T: i triangoli dei mobili, di fila. pezzi: chi e' chi. S: le scatole. cose: quello che si sposta (cose.js): per lui non e' un ostacolo, gli va contro e vola
  const campo = () => ({ q: new Float32Array(TUTTI * 3), d: new Float32Array(TUTTI).fill(LONTANO), chi: new Int16Array(TUTTI).fill(-1) }), duro = campo(), C = campo(), rotti = new Set(), sciolto = new Uint8Array(T.length / 9); for (const c of cose) for (let t = c.da / 9; t < c.a / 9; t++) sciolto[t] = 1;
  const fragile = pezzi.map(p => FRAGILI[p.nome] || 0), box = pezzi.map(p => { const b = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let i = p.da; i < p.a; i += 3) for (let k = 0; k < 3; k++) { b[k] = min(b[k], T[i + k]); b[k + 3] = max(b[k + 3], T[i + k]); } return b; });
  /* un punto di un mobile: lo sanno gli otto nodi attorno */
  function posa(F, x, y, z, chi) {
    const a = floor((x + 15) / P), b = floor(y / P), c = floor((z + 17) / P);
    for (let j = max(0, b); j <= min(NY - 1, b + 1); j++) for (let k = max(0, c); k <= min(NZ - 1, c + 1); k++) for (let i = max(0, a); i <= min(NX - 1, a + 1); i++) { const n = (j * NZ + k) * NX + i, e = hypot(X(i) - x, j * P - y, Z(k) - z); if (e < F.d[n]) { F.d[n] = e; F.q[n * 3] = x; F.q[n * 3 + 1] = y; F.q[n * 3 + 2] = z; F.chi[n] = chi; } }
  }
  function mobile(F, w) {
    const p = pezzi[w]; if (p.nome === 'tappeto') return;
    for (let t = p.da; t < p.a; t += 9) {
      const y1 = max(T[t + 1], T[t + 4], T[t + 7]); if (y1 < .2 || sciolto[t / 9]) continue;   // tappeti e dischi: ci si cammina sopra
      const ux = T[t + 3] - T[t], uy = T[t + 4] - T[t + 1], uz = T[t + 5] - T[t + 2], vx = T[t + 6] - T[t], vy = T[t + 7] - T[t + 1], vz = T[t + 8] - T[t + 2], n = max(1, ceil(max(hypot(ux, uy, uz), hypot(vx, vy, vz), hypot(ux - vx, uy - vy, uz - vz)) / .34));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) posa(F, T[t] + (ux * i + vx * j) / n, T[t + 1] + (uy * i + vy * j) / n, T[t + 2] + (uz * i + vz * j) / n, w);
    }
    // dentro: quello che e' chiuso e' pieno
    for (let s = p.sda; s < p.sa; s++) { const b = S[s]; if (!b || b.fine || b.via || b.mob) continue; const e = .34; for (let j = max(0, ceil((b.y0 + e) / P)); j <= min(NY - 1, floor((b.y1 - e) / P)); j++) for (let k = max(0, ceil((b.z - b.d / 2 + e + 17) / P)); k <= min(NZ - 1, floor((b.z + b.d / 2 - e + 17) / P)); k++) for (let i = max(0, ceil((b.x - b.w / 2 + e + 15) / P)); i <= min(NX - 1, floor((b.x + b.w / 2 - e + 15) / P)); i++) { const n = (j * NZ + k) * NX + i; F.d[n] = 0; F.q[n * 3] = X(i); F.q[n * 3 + 1] = j * P; F.q[n * 3 + 2] = Z(k); F.chi[n] = w; } }
  }
  /* la notizia passa di nodo in nodo: avanti, e indietro */
  function spargi(F, i0 = 0, i1 = NX - 1, j0 = 0, j1 = NY - 1, k0 = 0, k1 = NZ - 1) {
    const { q, d, chi } = F, da = (n, m, x, y, z) => { if (chi[m] < 0) return; const a = q[m * 3], b = q[m * 3 + 1], c = q[m * 3 + 2], e = sqrt((a - x) * (a - x) + (b - y) * (b - y) + (c - z) * (c - z)); if (e < d[n]) { d[n] = e; q[n * 3] = a; q[n * 3 + 1] = b; q[n * 3 + 2] = c; chi[n] = chi[m]; } };
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const r = (j * NZ + k) * NX, y = j * P, z = Z(k); for (let i = i0; i <= i1; i++) { const n = r + i, x = X(i); if (j > 0) da(n, n - RIGA, x, y, z); if (k > 0) da(n, n - NX, x, y, z); if (i > 0) da(n, n - 1, x, y, z); } for (let i = i1; i >= i0; i--) if (i < NX - 1) da(r + i, r + i + 1, X(i), y, z); }
    for (let j = j1; j >= j0; j--) for (let k = k1; k >= k0; k--) { const r = (j * NZ + k) * NX, y = j * P, z = Z(k); for (let i = i1; i >= i0; i--) { const n = r + i, x = X(i); if (j < NY - 1) da(n, n + RIGA, x, y, z); if (k < NZ - 1) da(n, n + NX, x, y, z); if (i < NX - 1) da(n, n + 1, x, y, z); } for (let i = i0; i <= i1; i++) if (i > 0) da(r + i, r + i - 1, X(i), y, z); }
  }
  const intorno = (b, m = 3) => [max(0, floor((b[0] - m + 15) / P)), min(NX - 1, ceil((b[3] + m + 15) / P)), max(0, floor((b[1] - m) / P)), min(NY - 1, ceil((b[4] + m) / P)), max(0, floor((b[2] - m + 17) / P)), min(NZ - 1, ceil((b[5] + m + 17) / P))];
  const vicini = (a, b, m) => a[0] - m < b[3] && b[0] - m < a[3] && a[2] - m < b[5] && b[2] - m < a[5];
  function copiaZona(R) { const [i0, i1, j0, j1, k0, k1] = R; for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const a = (j * NZ + k) * NX + i0, b = a + i1 - i0 + 1; C.d.set(duro.d.subarray(a, b), a); C.chi.set(duro.chi.subarray(a, b), a); C.q.set(duro.q.subarray(a * 3, b * 3), a * 3); } }

  /* ---------- dove si passa ---------- */
  const modo = new Uint8Array(RIGA), osta = new Int16Array(RIGA), costo = new Int16Array(RIGA);   // modo: 0 no, 1 in piedi, 2 a quattro zampe, 3 sfondando
  const col = (F, i, k, h, r) => { const m = min(NY - 1, ceil(h / P)), c = k * NX + i; for (let j = 1; j <= m; j++) if (F.d[j * RIGA + c] < r(j * P)) return false; return true; };
  const chiOsta = (i, k, h, r) => { const m = min(NY - 1, ceil(h / P)), c = k * NX + i; let b = -1, bd = 9; for (let j = 1; j <= m; j++) { const n = j * RIGA + c, e = C.d[n] - r(j * P); if (e < bd) { bd = e; b = C.chi[n]; } } return b; };
  function rilievo() {
    for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const c = k * NX + i, x = X(i), z = Z(k); osta[c] = -1; if (abs(x) > LX - 1.5 || abs(z) > LZ - 1.5) { modo[c] = 0; continue; } modo[c] = col(C, i, k, H_SU, RITTO) ? 1 : col(C, i, k, H_GIU, CARPONI) ? 2 : 0; if (!modo[c] && col(duro, i, k, H_SU, RITTO)) { const w = chiOsta(i, k, H_SU, RITTO); if (w >= 0 && fragile[w] && !rotti.has(w)) { modo[c] = 3; osta[c] = w; } } costo[c] = modo[c] === 1 ? 10 : modo[c] === 2 ? 15 : 10; }
    salti();
  }

  /* ---------- i salti: sopra un mobile, e di la' ---------- */
  let piani = [], legami = [];   // piani: { x, z, y, w }. legami: { a, b } nodi. Un nodo oltre RIGA e' un piano
  function altezza(x, z, y) { let q = 0; for (const b of S) if (!b.via && !b.fine && !b.mob && b.y1 <= y + 1.2 && b.y1 > q && abs(x - b.x) < b.w / 2 && abs(z - b.z) < b.d / 2) q = b.y1; return q; }
  const arco = (a, b, h) => { const n = 9; for (let i = 0; i <= n; i++) { const u = i / n, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u + 4 * h * u * (1 - u) + 2.1; if (y > ALTO - 1.6) return false; if (S1.d(x, y, z) < (i < 2 || i > n - 2 ? 1.05 : 1.3)) return false; } return true; };
  const alzata = (a, b) => max(1.6, (max(a[1], b[1]) - min(a[1], b[1])) * .55 + 1.2);
  function salti() {
    piani = []; legami = [];
    for (let w = 0; w < pezzi.length; w++) { const p = pezzi[w]; if (!SALIBILI[p.nome] || rotti.has(w)) continue; const mio = []; for (let s = p.sda; s < p.sa; s++) { const b = S[s]; if (b.fine || b.via || b.mob || b.y1 < 2.4 || b.y1 > 8.7 || min(b.w, b.d) < 2.9) continue; for (let x = b.x - b.w / 2 + 1.2; x <= b.x + b.w / 2 - 1.15; x += .8) for (let z = b.z - b.d / 2 + 1.2; z <= b.z + b.d / 2 - 1.15; z += .8) { if (abs(x) > LX - 1.7 || abs(z) > LZ - 1.7) continue; let ok = true; for (const h of [1.45, 2.6, 3.9]) if (S1.d(x, b.y1 + h, z) < 1.2) { ok = false; break; } if (ok) mio.push({ x, z, y: b.y1, w, b }); } }
      // pochi, e lontani fra loro
      mio.sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z)); const presi = []; for (const q of mio) if (presi.length < 5 && presi.every(o => hypot(o.x - q.x, o.z - q.z) > 2.9)) presi.push(q); for (const q of presi) { q.n = RIGA + piani.length; piani.push(q); }
    }
    for (const q of piani) { for (let g = 0; g < 16; g++) { const a = g / 16 * 6.2832; for (let l = 2.4; l < 8.4; l += .5) { const x = q.x + Math.cos(a) * l, z = q.z + Math.sin(a) * l; if (abs(x) > LX - 1.6 || abs(z) > LZ - 1.6) break; const c = iz(z) * NX + ix(x); if (modo[c] !== 1) continue; const A = [X(c % NX), 0, Z(floor(c / NX))], B = [q.x, q.y, q.z]; if (arco(A, B, alzata(A, B))) legami.push({ a: c, b: q.n, c: 60 + l * 8 | 0 }); break; } } for (const o of piani) if (o.n > q.n) { const l = hypot(o.x - q.x, o.z - q.z); if (l < 7.5) { const A = [q.x, q.y, q.z], B = [o.x, o.y, o.z]; if (o.w === q.w || arco(A, B, alzata(A, B))) legami.push({ a: q.n, b: o.n, c: 30 + l * 8 | 0 }); } } }
    // per terra: si scavalca quello che e' basso, se il giro e' lungo
    for (let k = 4; k < NZ - 3; k += 3) for (let i = 4; i < NX - 3; i += 3) { const c = k * NX + i; if (modo[c] !== 1) continue; for (const [u, v] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const l of [10, 14]) { const s = u && v ? round(l * .7) : l, i2 = i + u * s, k2 = k + v * s; if (i2 < 3 || k2 < 3 || i2 >= NX - 3 || k2 >= NZ - 3) continue; const e = k2 * NX + i2; if (modo[e] !== 1) continue; let chiuso = 0; for (let t = 1; t < s; t++) { const m = modo[(k + v * t) * NX + i + u * t]; if (m === 0 || m === 3) chiuso++; } if (chiuso < 2) continue; const A = [X(i), 0, Z(k)], B = [X(i2), 0, Z(k2)]; if (arco(A, B, 2.7)) { legami.push({ a: c, b: e, c: 90 + l * 6, h: 2.7 }); break; } } }
    vie = new Map(); for (const L of legami) for (const [a, b] of [[L.a, L.b], [L.b, L.a]]) { if (!vie.has(a)) vie.set(a, []); vie.get(a).push([b, L.c, L]); }
  }
  let vie = new Map();
  /* quanto manca alla meta, da ogni nodo. sfonda: quanto ha voglia di rompere (0 mai) ; salta: se puo' saltare */
  const CODA = Array.from({ length: 128 }, () => []);
  function onda(da, { sfonda = 1, salta = true, carponi = true } = {}, D) {
    const M = RIGA + piani.length; if (!D || D.length !== M) D = new Int32Array(M); D.fill(1e9); for (const c of CODA) c.length = 0; let n = 0; for (const s of da) { D[s] = 0; CODA[0].push(s); n++; } let t = 0;
    const metti = (m, d) => { if (d < D[m]) { D[m] = d; CODA[d & 127].push(m); n++; } };
    while (n > 0) { const L = CODA[t & 127]; for (let q = 0; q < L.length; q++) { const c = L[q]; n--; if (D[c] !== t) continue; if (c < RIGA) { const i = c % NX, k = (c - i) / NX; for (let e = 0; e < 8; e++) { const u = DI[e], v = DK[e], a = i + u, b = k + v; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const m = b * NX + a, w = modo[m]; if (!w || w === 3 && !sfonda || w === 2 && !carponi) continue; if (e > 3 && !(va(modo[k * NX + a]) && va(modo[b * NX + i]))) continue; const s = w === 3 ? 12 + fragile[osta[m]] * 3 / sfonda : costo[m]; metti(m, t + min(125, (e > 3 ? s * 1.42 : s) | 0)); } } if (salta) { const V = vie.get(c); if (V) for (const [m, s] of V) metti(m, t + min(125, s)); } } L.length = 0; t++; }
    return D;
  }
  const va = m => m === 1 || m === 2, DI = [1, -1, 0, 0, 1, 1, -1, -1], DK = [0, 0, 1, -1, 1, -1, 1, -1];
  /* il nodo buono piu' vicino a (x, z). va(m): che modi vanno bene */
  function accanto(x, z, va = m => m === 1 || m === 2, R = 16) { const a = ix(x), b = iz(z); let q = -1, d = 1e9; for (let k = max(0, b - R); k <= min(NZ - 1, b + R); k++) for (let i = max(0, a - R); i <= min(NX - 1, a + R); i++) if (va(modo[k * NX + i])) { const e = hypot(i - a, k - b); if (e < d) { d = e; q = k * NX + i; } } return q; }
  const punto = c => c >= RIGA ? piani[c - RIGA] : { x: X(c % NX), z: Z(floor(c / NX)), y: 0 }, nodo = (x, z) => iz(z) * NX + ix(x);
  /* si va dritti da qui a li' restando in caselle dello stesso modo (o migliori)? */
  function dritto(x, z, u, w, m0) { const n = ceil(hypot(u - x, w - z) / .25); for (let i = 1; i <= n; i++) { const m = modo[nodo(x + (u - x) * i / n, z + (w - z) * i / n)]; if (!m || m === 3 || m0 === 1 && m !== 1) return false; } return true; }
  /* il prossimo passo scendendo l'onda. c: il nodo dove sta */
  function passo(D, x, z, c) {
    if (c == null) c = nodo(x, z); if (c < RIGA && (!modo[c] || modo[c] === 3 && D[c] >= 1e9)) { const e = accanto(x, z, m => m === 1 || m === 2, 6); if (e < 0) return null; const p = punto(e); return { x: p.x, z: p.z, modo: modo[e], n: e, d: D[e] }; } if (D[c] >= 1e9) return null; if (D[c] === 0) return { x: punto(c).x, z: punto(c).z, modo: c < RIGA ? modo[c] : 2, n: c, d: 0, fine: 1 };
    let u = null, primo = null, q = c, basso = 99; for (let s = 0; s < 14; s++) {
      let m = -1, md = D[q], leg = null; const V = vie.get(q); if (V) for (const [e, k, L] of V) if (D[e] + min(125, k) <= D[q] + 1 && D[e] < md) { md = D[e]; m = e; leg = L; }
      if (q < RIGA) { const i = q % NX, k = (q - i) / NX; for (let e = 0; e < 8; e++) { const a = i + DI[e], b = k + DK[e]; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const w = b * NX + a; if (!modo[w] || D[w] > md || D[w] >= D[q]) continue; if (e > 3 && !(va(modo[k * NX + a]) && va(modo[b * NX + i]))) continue; if (D[w] < md || !leg && m < 0) { md = D[w]; m = w; leg = null; } } }
      if (m < 0) break; if (leg) { if (!s) return { salto: 1, a: punto(m), n: m, h: leg.h || 0, d: D[c], x: punto(m).x, z: punto(m).z, modo: 1 }; break; } if (modo[m] === 3) { if (!s) return { rompi: osta[m], n: m, d: D[c], x: punto(m).x, z: punto(m).z, modo: 1 }; break; } if (modo[m] === 2 && s < basso) basso = s;
      const p = punto(m); primo ||= p; if (s && !dritto(x, z, p.x, p.z, modo[c])) break; u = { x: p.x, z: p.z, modo: modo[m], n: m, d: D[c] }; q = m; if (D[q] === 0) break;
    }
    if (u) { u.basso = basso; u.px = primo.x; u.pz = primo.z; } return u;
  }

  /* ---------- le domande del corpo ---------- */
  const S1 = {
    P, NX, NZ, RIGA, modo, pezzi, box, fragile, rotti, C, duro, get piani() { return piani; }, get legami() { return legami; }, punto, nodo, accanto, onda, passo, dritto, altezza, alzata,
    /* quanto dista la cosa piu' vicina a (x, y, z). Il pavimento non conta */
    d(x, y, z) {
      let a = (x + 15) / P, b = y / P, c = (z + 17) / P; a = a < 0 ? 0 : a > NX - 1.001 ? NX - 1.001 : a; b = b < 0 ? 0 : b > NY - 1.001 ? NY - 1.001 : b; c = c < 0 ? 0 : c > NZ - 1.001 ? NZ - 1.001 : c; const i = a | 0, j = b | 0, k = c | 0, u = a - i, v = b - j, w = c - k, n = (j * NZ + k) * NX + i, d = C.d;
      const p = d[n] + (d[n + 1] - d[n]) * u, q = d[n + NX] + (d[n + NX + 1] - d[n + NX]) * u, r = d[n + RIGA] + (d[n + RIGA + 1] - d[n + RIGA]) * u, s = d[n + RIGA + NX] + (d[n + RIGA + NX + 1] - d[n + RIGA + NX]) * u, e = p + (q - p) * w, f = r + (s - r) * w; let o = e + (f - e) * v;
      const m = y < 1.8 ? .45 : .06; return min(o, LX - m - abs(x), LZ - m - abs(z), ALTO - .2 - y);
    },
    /* sposta p (x, y, z) finche' una palla larga r ci sta. Torna quanto l'ha mossa */
    spingi(p, r, giri = 3) {
      const x0 = p.x, y0 = p.y, z0 = p.z; for (let g = 0; g < giri; g++) { const e = S1.d(p.x, p.y, p.z); if (e >= r) break; const h = .22; let a = S1.d(p.x + h, p.y, p.z) - S1.d(p.x - h, p.y, p.z), b = S1.d(p.x, p.y + h, p.z) - S1.d(p.x, p.y - h, p.z), c = S1.d(p.x, p.y, p.z + h) - S1.d(p.x, p.y, p.z - h); const l = hypot(a, b, c); if (l < 1e-3) { p.y += r - e; continue; } const s = min(1.2, r - e + .02) / l; p.x += a * s; p.y += b * s; p.z += c * s; } return hypot(p.x - x0, p.y - y0, p.z - z0);
    },
    /* una palla larga r passa dritta da A a B? */
    libera(A, B, r) { const l = hypot(B.x - A.x, B.y - A.y, B.z - A.z), n = max(1, ceil(l / .3)); for (let i = 0; i <= n; i++) { const t = i / n; if (S1.d(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t) < r) return false; } return true; },
    /* qui ci sta in piedi (1), a quattro zampe (2), no (0) */
    qui: (x, z) => modo[nodo(x, z)],
    rilievo,
    rompi(w) { if (rotti.has(w)) return false; rotti.add(w); const p = pezzi[w]; const R = intorno(box[w]); copiaZona(R); for (let k = 0; k < pezzi.length; k++) if (fragile[k] && !rotti.has(k) && vicini(box[k], box[w], 6)) mobile(C, k); spargi(C, ...R); rilievo(); return true; },
    ripara() { if (rotti.size) { rotti.clear(); intero(); } }
  };
  function intero() { C.d.set(duro.d); C.q.set(duro.q); C.chi.set(duro.chi); for (let w = 0; w < pezzi.length; w++) if (fragile[w]) mobile(C, w); spargi(C); rilievo(); }
  for (let w = 0; w < pezzi.length; w++) if (!fragile[w]) mobile(duro, w); spargi(duro); intero();
  return S1;
}
