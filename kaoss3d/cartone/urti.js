/* =========================================================
   GLI URTI — niente si infila in niente. Prima di lasciare un mobile dov'e'
   lo si prova contro tutti gli altri e contro i muri, triangolo per
   triangolo: se un bordo passa attraverso una faccia, quel posto non va bene.
   Chi si appoggia soltanto va bene. Si fa mentre la stanza nasce
   (casa.js), una volta sola.
   ========================================================= */
const { min, max, abs, hypot } = Math, FILO = .045;   // quanto ci si puo' sfiorare
/* il segmento i→j (indici in A) buca il triangolo t (indice in B)? */
function buca(A, i, j, B, t) {
  const dx = A[j] - A[i], dy = A[j + 1] - A[i + 1], dz = A[j + 2] - A[i + 2], ax = B[t], ay = B[t + 1], az = B[t + 2], ux = B[t + 3] - ax, uy = B[t + 4] - ay, uz = B[t + 5] - az, vx = B[t + 6] - ax, vy = B[t + 7] - ay, vz = B[t + 8] - az;
  const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, a = ux * hx + uy * hy + uz * hz; if (abs(a) < 1e-7) return false; const f = 1 / a, sx = A[i] - ax, sy = A[i + 1] - ay, sz = A[i + 2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < .01 || u > .99) return false;
  const kx = sy * uz - sz * uy, ky = sz * ux - sx * uz, kz = sx * uy - sy * ux, v = f * (dx * kx + dy * ky + dz * kz); if (v < .01 || u + v > .99) return false; const q = f * (vx * kx + vy * ky + vz * kz); return q > 0 && q < 1 && min(q, 1 - q) * hypot(dx, dy, dz) > FILO;
}
const scatola = (P, a, b) => { const q = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let i = a; i < b; i += 3) for (let k = 0; k < 3; k++) { const v = P[i + k]; if (v < q[k]) q[k] = v; if (v > q[k + 3]) q[k + 3] = v; } return q; };
const vicine = (a, b) => a[0] < b[3] && b[0] < a[3] && a[1] < b[4] && b[1] < a[4] && a[2] < b[5] && b[2] < a[5];
/* i triangoli di un pezzo che stanno dentro la scatola di un altro */
function dentro(O, q) { const L = [], P = O.P; for (let t = O.da; t < O.a; t += 9) { if (max(P[t], P[t + 3], P[t + 6]) < q[0] || min(P[t], P[t + 3], P[t + 6]) > q[3] || max(P[t + 1], P[t + 4], P[t + 7]) < q[1] || min(P[t + 1], P[t + 4], P[t + 7]) > q[4] || max(P[t + 2], P[t + 5], P[t + 8]) < q[2] || min(P[t + 2], P[t + 5], P[t + 8]) > q[5]) continue; L.push(t); } return L; }
function urta(A, B) {
  if (!vicine(A.b, B.b)) return false; const L = dentro(A, B.b); if (!L.length) return false; const M = dentro(B, A.b), P = A.P, Q = B.P;
  for (const s of L) { const x0 = min(P[s], P[s + 3], P[s + 6]), x1 = max(P[s], P[s + 3], P[s + 6]), y0 = min(P[s + 1], P[s + 4], P[s + 7]), y1 = max(P[s + 1], P[s + 4], P[s + 7]), z0 = min(P[s + 2], P[s + 5], P[s + 8]), z1 = max(P[s + 2], P[s + 5], P[s + 8]); for (const t of M) { if (max(Q[t], Q[t + 3], Q[t + 6]) < x0 || min(Q[t], Q[t + 3], Q[t + 6]) > x1 || max(Q[t + 1], Q[t + 4], Q[t + 7]) < y0 || min(Q[t + 1], Q[t + 4], Q[t + 7]) > y1 || max(Q[t + 2], Q[t + 5], Q[t + 8]) < z0 || min(Q[t + 2], Q[t + 5], Q[t + 8]) > z1) continue; for (let k = 0; k < 9; k += 3) if (buca(P, s + k, s + (k + 3) % 9, Q, t) || buca(Q, t + k, t + (k + 3) % 9, P, s)) return true; } }
  return false;
}
export function creaUrti() {
  const L = [];
  return {
    L, /* si mette se non tocca nessuno. Torna il nome di chi ci sta gia', o null */
    prova(nome, P, da, a) { const O = { nome, P, da, a, b: scatola(P, da, a) }; for (const o of L) if (urta(O, o)) return o.nome; L.push(O); return null; },
    tieni(nome, P, da, a) { L.push({ nome, P, da, a, b: scatola(P, da, a) }); }, togli() { L.pop(); }, scatola
  };
}
