/* =========================================================
   LE QUOTE — su che cosa si puo' salire. Una stanza e' fatta di mobili veri: qui, una volta sola quando ci entri, si legge
   ogni triangolo e per ogni casella (un quarto di unita') si segnano le SUPERFICI (quello che guarda in su) e le PANCE
   (quello che guarda in giu'). Da li' si sa tutto: se in un punto si sta in piedi, quanto e' alto il suolo, dove si atterra
   lanciando il rampino contro il bordo di un tavolo. Niente raggi mentre si cammina: solo numeri gia' pronti.
   ========================================================= */
import * as T from 'three';
const { min, max, abs, hypot, floor, ceil } = Math, Q = .25, NX = 121, NZ = 137, N = NX * NZ, X0 = -15, Z0 = -17;
const TESTA = 1.65, GRADINO = .55;   // quanto sei alto; quanto sali senza rampino

export function creaQuote(casa) {
  let su = [], giu = [], cime = [];
  const ix = v => floor((v - X0) / Q + .5), iz = v => floor((v - Z0) / Q + .5), cella = (x, z) => { const a = ix(x), b = iz(z); return a < 0 || b < 0 || a >= NX || b >= NZ ? -1 : b * NX + a; };
  const metti = (L, i, y) => { const l = L[i] ||= []; for (const v of l) if (abs(v - y) < .08) return; l.push(y); };

  function leggi(stanza) {
    su = new Array(N); giu = new Array(N); cime = []; const M = new T.Matrix4(), I = casa.matrixWorld.clone().invert(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); stanza.updateWorldMatrix(true, true);
    stanza.traverse(m => {
      if (!m.isMesh || !m.visible || !m.geometry.attributes.position || m.userData.finto) return; const mat = Array.isArray(m.material) ? m.material[0] : m.material; if (mat.transparent || mat.isShaderMaterial) return; const P = m.geometry.attributes.position, X = m.geometry.index, n = X ? X.count : P.count, due = mat.side === T.DoubleSide; M.multiplyMatrices(I, m.matrixWorld);
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(M); b.fromBufferAttribute(P, X ? X.getX(i + 1) : i + 1).applyMatrix4(M); c.fromBufferAttribute(P, X ? X.getX(i + 2) : i + 2).applyMatrix4(M);
        const y0 = min(a.y, b.y, c.y), y1 = max(a.y, b.y, c.y); if (y1 < .12 || y0 > 15) continue; const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z, ny = uz * vx - ux * vz, nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, l = hypot(nx, ny, nz); if (l < 1e-7 || abs(ny) / l < .5) continue;
        const i0 = max(0, ceil((min(a.x, b.x, c.x) - X0) / Q - .02)), i1 = min(NX - 1, floor((max(a.x, b.x, c.x) - X0) / Q + .02)), k0 = max(0, ceil((min(a.z, b.z, c.z) - Z0) / Q - .02)), k1 = min(NZ - 1, floor((max(a.z, b.z, c.z) - Z0) / Q + .02)); if (i0 > i1 || k0 > k1) continue; const de = 1 / ny;
        for (let k = k0; k <= k1; k++) for (let j = i0; j <= i1; j++) { const px = X0 + j * Q - a.x, pz = Z0 + k * Q - a.z, s = (pz * vx - px * vz) * de, t = (uz * px - ux * pz) * de; if (s < -.02 || t < -.02 || s + t > 1.02) continue; const y = a.y + uy * s + vy * t, q = k * NX + j; if (ny > 0 || due) metti(su, q, y); if (ny < 0 || due) metti(giu, q, y); }
      }
    });
    for (let i = 0; i < N; i++) { su[i] && su[i].sort((p, q) => p - q); giu[i] && giu[i].sort((p, q) => p - q); }
    // i posti dove si sta comodi: servono per mettere le provviste in alto
    for (let k = 4; k < NZ - 4; k += 2) for (let j = 4; j < NX - 4; j += 2) { const l = su[k * NX + j]; if (!l) continue; const x = X0 + j * Q, z = Z0 + k * Q; if (abs(x) > 14 || abs(z) > 16) continue; for (const y of l) if (y > 1.4 && y < 10.5 && comodo(x, z, y, .62)) cime.push([x, y, z]); }
  }
  /* in quella casella, coi piedi a quota y, il corpo ci sta? Sopra o c'e' aria, o una pancia abbastanza in alto */
  function aria(i, y) {
    const U = su[i]; let u = 1e9; if (U) for (const v of U) if (v > y + GRADINO) { u = v; break; } let p = 1e9; const G = giu[i]; if (G) for (const v of G) if (v > y + .30) { p = v; break; }
    return p < u ? p >= y + TESTA : u > 1e8;
  }
  /* il suolo sotto di te: la superficie piu' alta che non supera i piedi (piu' un gradino). null = solo il pavimento */
  function suolo(x, z, y) { const i = cella(x, z); if (i < 0) return 0; const l = su[i]; let b = 0; if (l) for (const v of l) if (v <= y + GRADINO && v > b) b = v; return b; }
  /* ci si puo' mettere li', a quella quota? r = quanto sei largo */
  function libero(x, z, y, r = .30) { if (abs(x) > 14.5 || abs(z) > 16.5) return false; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const i = cella(x + a, z + b); if (i < 0 || !aria(i, max(y, 0))) return false; } return true; }
  /* c'e' da appoggiarsi tutto intorno, alla stessa altezza */
  function comodo(x, z, y, r = .30) { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const i = cella(x + a, z + b); if (i < 0) return false; const s = suolo(x + a, z + b, y); if (abs(s - y) > .40 || !aria(i, y)) return false; } return true; }
  const regge = (x, z, y) => abs(suolo(x, z, y) - y) < .5 && libero(x, z, y, .1);
  /* IL RAMPINO ha preso li' (p), venendo da quella parte (d): dove si arriva? Il posto comodo piu' vicino, sopra o poco piu' in la' */
  function appiglio(p, d) {
    const l = hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, cx = p.x + dx * .75, cz = p.z + dz * .75; let b = null, bc = 1e9;
    for (let k = -11; k <= 11; k++) for (let j = -11; j <= 11; j++) { const x = X0 + ix(cx + j * Q) * Q, z = Z0 + iz(cz + k * Q) * Q, h = hypot(x - cx, z - cz); if (h > 2.75) continue; if (abs(x) > 14.2 || abs(z) > 16.2) continue; const i = cella(x, z), U = i < 0 ? null : su[i]; if (!U) continue; for (const y of U) { if (y < .9 || y < p.y - 1.3 || y > p.y + 3.4) continue; const c = h * .9 + abs(y - p.y) * (y < p.y ? 1.3 : .8); if (c < bc && comodo(x, z, y, .28)) { bc = c; b = { x, y, z }; } } }
    return b;
  }
  /* un posto sullo stesso piano, a una certa distanza da te: da li' salgono le bestie */
  function accanto(x, z, y, d0 = 1.5, d1 = 4) { let b = null, bd = 1e9; for (let t = 0; t < 40; t++) { const a = Math.random() * 6.283, d = d0 + Math.random() * (d1 - d0), u = x + Math.cos(a) * d, w = z + Math.sin(a) * d; if (!regge(u, w, y)) continue; const orlo = [0, 1.57, 3.14, 4.71].some(q => !regge(u + Math.cos(q) * .8, w + Math.sin(q) * .8, y)), c = (orlo ? 0 : 3) + d * .2; if (c < bd) { bd = c; b = [u, w]; } } return b; }
  return { leggi, suolo, libero, comodo, regge, appiglio, accanto, get cime() { return cime; } };
}
