/* =========================================================
   LA FISICA — la casa e' fatta di SCATOLE: { x, z, w, d, y0, y1 }.
   Da li' si sa tutto: dove si cammina, dove si sta in piedi, a che cosa
   si attacca il rampino, se lui ti vede, da che parte si passa.
   Niente raggi contro i triangoli: poche decine di scatole, solo numeri.
   ========================================================= */
const { min, max, abs, hypot, floor, round, sign } = Math;
export const LX = 15, LZ = 17, ALTO = 16;          // mezza stanza, e il soffitto
export const TU = 1.72, GRADINO = .56, PANCIA = .34; // quanto sei alto, che scalino fai senza saltare, quanto sei largo
const P = .5, NX = 61, NZ = 69;                     // la griglia per chi cammina: mezzo passo
const ix = x => max(0, min(NX - 1, round((x + 15) / P))), iz = z => max(0, min(NZ - 1, round((z + 17) / P))), X = i => i * P - 15, Z = j => j * P - 17;

export function creaFisica(S) {   // S: le scatole
  const tocca = (b, x, z, r) => abs(x - b.x) < b.w / 2 + r && abs(z - b.z) < b.d / 2 + r;
  const F = {
    S,
    /* il suolo sotto i piedi: la cima piu' alta che non superi y + un gradino */
    suolo(x, z, y, r = PANCIA * .6, fermi = false) { let q = 0; for (const b of S) if (!(fermi && b.mob) && b.y1 > q && b.y1 <= y + GRADINO && tocca(b, x, z, r)) q = b.y1; return q; },
    /* ci stai? coi piedi a y, largo r, alto h */
    libero(x, z, y = 0, r = PANCIA, h = TU, fermi = false) { if (abs(x) > LX - .1 - r || abs(z) > LZ - .1 - r) return false; for (const b of S) if (b.y1 > y + GRADINO && b.y0 < y + h && !(fermi && b.mob) && tocca(b, x, z, r)) return false; return true; },   // fermi: le cose che si spostano (cose.js) non contano
    /* chi vola: a (x, y, z), largo r, sta in una scatola? */
    pieno(x, y, z, r) { if (abs(x) > LX - r - .1 || abs(z) > LZ - r - .1 || y < r || y > ALTO - r - .2) return true; for (const b of S) if (y + r > b.y0 && y - r < b.y1 && tocca(b, x, z, r)) return true; return false; },
    /* il soffitto sopra la testa (per i salti) */
    sopra(x, z, y, r = PANCIA) { let q = ALTO; for (const b of S) if (b.y0 >= y - .05 && b.y0 < q && tocca(b, x, z, r)) q = b.y0; return q; },
    /* sei sotto qualcosa? torna la scatola che ti copre */
    sotto(x, z, y) { let q = null; for (const b of S) if (b.y0 > y + TU - .1 && b.y0 < 7 && !b.fine && tocca(b, x, z, 0) && (!q || b.y0 < q.y0)) q = b; return q; },
    /* un raggio (da o, verso d unitario, lungo L): la prima scatola che tocca, il punto e la faccia */
    raggio(o, d, L = 20, salta) {
      let T = L, B = null, n = null;
      for (const b of S) { if (salta && salta(b)) continue; let a = 0, z = T, N = null, no = false; for (const [k, c, h] of [['x', b.x, b.w / 2], ['z', b.z, b.d / 2], ['y', (b.y0 + b.y1) / 2, (b.y1 - b.y0) / 2]]) { const p = o[k] - c, q = d[k]; if (abs(q) < 1e-6) { if (abs(p) > h) { no = true; break; } continue; } let t0 = (-h - p) / q, t1 = (h - p) / q, s = -1; if (t0 > t1) { [t0, t1] = [t1, t0]; s = 1; } if (t0 > a) { a = t0; N = [k, s]; } if (t1 < z) z = t1; if (a > z) { no = true; break; } } if (!no && N && a < T) { T = a; B = b; n = N; } }
      let muro = null; for (const [k, h] of [['x', LX], ['z', LZ]]) if (abs(d[k]) > 1e-6) { const t = (sign(d[k]) * h - o[k]) / d[k]; if (t < T) { T = t; B = null; muro = k; n = [k, -sign(d[k])]; } } if (d.y < -1e-6) { const t = -o.y / d.y; if (t < T) { T = t; B = null; muro = 'terra'; n = ['y', 1]; } }
      return T < L ? { t: T, b: B, muro, n, x: o.x + d.x * T, y: o.y + d.y * T, z: o.z + d.z * T } : null;
    },
    /* si vedono? da a a b, niente di spesso in mezzo */
    vede(a, b) { const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, l = hypot(d.x, d.y, d.z) || 1; d.x /= l; d.y /= l; d.z /= l; const h = F.raggio(a, d, l - .05, q => q.fine); return !h || h.muro === 'terra' || !h.b && l - h.t < .6; },
    /* il rampino ha preso qui: dove si sale? */
    approdo(h, o) { let b = h.b; if (b && b.mob && b.y0 > 1) { let q = null; for (const s of S) if (!s.mob && s.y1 <= b.y0 + .3 && s.y1 > b.y0 - 1.2 && tocca(s, b.x, b.z, 0) && (!q || s.y1 > q.y1)) q = s; b = q || b; }   // un libro sulla mensola: si sale sulla mensola
      if (!b || b.y1 > 14.8 || b.y1 < .7) return null; const m = .42, mx = max(0, b.w / 2 - m), mz = max(0, b.d / 2 - m); let q = null, qd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const x = max(b.x - mx, min(b.x + mx, h.x + i * 1.1)), z = max(b.z - mz, min(b.z + mz, h.z + j * 1.1)); if (!F.libero(x, z, b.y1, .26)) continue; const e = hypot(x - h.x, z - h.z); if (e < qd) { qd = e; q = { x, y: b.y1, z }; } } return q && qd < 3.4 ? q : null; },

    /* ---------- chi cammina: la griglia ---------- */
    griglia(r, h, bassi = .5) { const G = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X(i), z = Z(j); let no = abs(x) > LX - r || abs(z) > LZ - r; if (!no) for (const b of S) if (b.y1 > bassi && b.y0 < h && !b.scavalca && tocca(b, x, z, r)) { no = true; break; } G[j * NX + i] = no ? 1 : 0; } return G; },
    /* quanto manca a (x, z), da ogni casella: basta scendere */
    onda(G, x, z, D = new Int16Array(NX * NZ)) {
      D.fill(-1); let s = iz(z) * NX + ix(x); if (G[s]) s = F.accanto(G, x, z); if (s < 0) return D; const Q = [s]; D[s] = 0; for (let k = 0; k < Q.length; k++) { const c = Q[k], i = c % NX, j = (c - i) / NX, e = D[c] + 1; if (i > 0 && !G[c - 1] && D[c - 1] < 0) { D[c - 1] = e; Q.push(c - 1); } if (i < NX - 1 && !G[c + 1] && D[c + 1] < 0) { D[c + 1] = e; Q.push(c + 1); } if (j > 0 && !G[c - NX] && D[c - NX] < 0) { D[c - NX] = e; Q.push(c - NX); } if (j < NZ - 1 && !G[c + NX] && D[c + NX] < 0) { D[c + NX] = e; Q.push(c + NX); } } return D;
    },
    accanto(G, x, z, R = 14) { const i0 = ix(x), j0 = iz(z); let b = -1, bd = 1e9; for (let j = max(0, j0 - R); j <= min(NZ - 1, j0 + R); j++) for (let i = max(0, i0 - R); i <= min(NX - 1, i0 + R); i++) if (!G[j * NX + i]) { const d = hypot(i - i0, j - j0); if (d < bd) { bd = d; b = j * NX + i; } } return b; },
    a: (D, x, z) => D[iz(z) * NX + ix(x)], qui: (G, x, z) => !G[iz(z) * NX + ix(x)], punto: c => [X(c % NX), Z(floor(c / NX))],
    /* la prossima casella verso la meta: guarda avanti finche' la strada e' dritta, cosi' non cammina a scalini */
    verso(G, D, x, z) { let c = iz(z) * NX + ix(x); if (D[c] < 0) { c = F.accanto(G, x, z, 6); if (c < 0 || D[c] < 0) return null; if (D[c] >= 0 && G[iz(z) * NX + ix(x)]) return F.punto(c); } let u = null; for (let k = 0; k < 14 && D[c] > 0; k++) { let m = -1, md = D[c]; const i = c % NX, j = (c - i) / NX; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= NX || q >= NZ) continue; const e = q * NX + p; if (D[e] < 0 || D[e] >= md || a && b && (G[j * NX + p] || G[q * NX + i])) continue; md = D[e]; m = e; } if (m < 0) break; const w = F.punto(m); if (k && !F.dritto(G, x, z, w[0], w[1])) break; u = w; c = m; } return u; },
    /* un passo lungo s verso w, senza mai mettere piede in una casella piena: se il filo taglia uno spigolo si torna in mezzo alla casella e si riparte dritti */
    passo(G, x, z, w, s) { const d = hypot(w[0] - x, w[1] - z) || 1e-6, k = min(1, s / d), nx = x + (w[0] - x) * k, nz = z + (w[1] - z) * k; if (!G[iz(nz) * NX + ix(nx)]) return [nx, nz]; if (G[iz(z) * NX + ix(x)]) return [nx, nz]; const cx = X(ix(x)), cz = Z(iz(z)), e = hypot(cx - x, cz - z); if (e > .02) { const q = min(1, s / e); return [x + (cx - x) * q, z + (cz - z) * q]; } const a = [x + Math.sign(w[0] - x) * s, z], b = [x, z + Math.sign(w[1] - z) * s]; for (const p of abs(w[0] - x) > abs(w[1] - z) ? [a, b] : [b, a]) if (!G[iz(p[1]) * NX + ix(p[0])]) return p; return [x, z]; },
    dritto(G, x, z, u, w) { const n = Math.ceil(hypot(u - x, w - z) / .3); for (let i = 1; i <= n; i++) if (G[iz(z + (w - z) * i / n) * NX + ix(x + (u - x) * i / n)]) return false; return true; },
    X, Z, NX, NZ
  };
  return F;
}
