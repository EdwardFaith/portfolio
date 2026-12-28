/* =========================================================
   LE MANI — una sfera e cinque dita, nient'altro: niente polso, niente
   braccio. Sono le stesse in tutto il sito 3D (stanze/braccia.js dice
   dove stanno, guanto.js le mette sulle armi, mischia.js sui pugni).
   Metri; mano destra, palmo verso -Y, dita verso -Z, pollice a -X.
   Le ossa: 1 la sfera, 2-4 il pollice, 5-16 le quattro dita da tre.
   Ogni dito nasce dentro la sfera ed e' un pezzo unico: si assottiglia a
   meta' falange, si ingrossa sulla nocca, e finisce tondo.
   ========================================================= */
import * as T from 'three';
const v = (...a) => new T.Vector3(...a), { PI, sin, cos, max, min } = Math, liscia = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const SFERA = { c: v(0, .008, -.043), r: .0415 };
let mano = null;
export function braccio() {
  if (mano) return mano;
  const pos = [], nor = [], idx = [], ids = [], pesi = [];
  const punto = (p, n, a, b, w) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); ids.push(a, b, 0, 0); pesi.push(1 - w, w, 0, 0); };
  const pelle = (n0, giri, lati) => { for (let i = 0; i < giri; i++) for (let j = 0; j < lati; j++) { const a = n0 + i * (lati + 1) + j, b = a + lati + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } };
  /* la sfera */
  { const n0 = 0, G = 22, L = 32; for (let i = 0; i <= G; i++) for (let j = 0; j <= L; j++) { const a = PI * i / G, b = 2 * PI * j / L, n = v(sin(a) * cos(b), cos(a), -sin(a) * sin(b)); punto(n.clone().multiplyScalar(SFERA.r).add(SFERA.c), n, 1, 1, 0); } pelle(n0, G, L); }
  /* un dito: P le quattro giunture, r il raggio, id il primo osso. Dentro la sfera segue la sfera */
  function dito(P, r, id, su) {
    const l = [0, 1, 2].map(i => P[i].distanceTo(P[i + 1])), z = P[1].clone().sub(P[0]).normalize(), y = su.clone().addScaledVector(z, -su.dot(z)).normalize(), x = v().crossVectors(z, y), tot = l[0] + l[1] + l[2], n1 = l[0], n2 = l[0] + l[1];
    const raggio = s => { const g = c => Math.exp(-(((s - c) / (r * .95)) ** 2)), k = s / tot; return r * (.35 + .65 * liscia(-r * 1.7, -r * .1, s)) * (1.0 - .10 * max(0, k) + .045 * (g(n1) + g(n2)) - .030 * (g(n1 / 2) + g((n1 + n2) / 2)) + .07 * g(tot - r * 1.15)); };
    const tappo = tot - r * .92, S = []; for (let i = 0; i <= 26; i++) S.push([-r * 1.7 + (tappo + r * 1.7) * i / 26, 1, 0]); for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2; S.push([tappo + r * .92 * sin(a), cos(a), sin(a)]); }
    const LATI = 14, n0 = pos.length / 3, p = v(), n = v(), rT = raggio(tappo);
    S.forEach(([s, k, zz]) => {
      const R = zz ? rT * k : raggio(s), piega = 1.05 * r, a1 = liscia(-r * .9, r * .9, s), a2 = liscia(n1 - piega, n1 + piega, s), a3 = liscia(n2 - piega, n2 + piega, s);
      let a, b, w; if (s < n1 / 2) { a = 1; b = id; w = a1; } else if (s < (n1 + n2) / 2) { a = id; b = id + 1; w = a2; } else { a = id + 1; b = id + 2; w = a3; }
      const pend = zz ? 0 : (raggio(s + .0004) - raggio(s - .0004)) / .0008;
      for (let j = 0; j <= LATI; j++) { const t = 2 * PI * j / LATI, c = cos(t), q = sin(t); n.copy(x).multiplyScalar(c).addScaledVector(y, q); p.copy(P[0]).addScaledVector(z, s).addScaledVector(n, R); n.multiplyScalar(zz ? k : 1).addScaledVector(z, zz || -pend).normalize(); punto(p, n, a, b, w); }
    });
    pelle(n0, S.length - 1, LATI);
  }
  const D = (x, y, z, a, b, c, r) => ({ k: [x, y, z], l: [a, b, c], y: 0, r }), SU = v(0, 1, 0);
  const dita = [D(-.0335, .008, -.0700, .046, .030, .0245, .0121), D(-.0114, .011, -.0790, .049, .033, .0255, .0125), D(.0112, .010, -.0780, .047, .031, .0245, .0121), D(.0330, .006, -.0680, .038, .025, .0220, .0109)];
  dita.forEach((d, i) => { const p = [v(...d.k)]; d.l.forEach(l => p.push(p[p.length - 1].clone().add(v(0, 0, -l)))); dito(p, d.r, 5 + i * 3, SU); });
  /* il pollice esce di lato, dalla pancia della sfera */
  const P = [v(-.0270, -.0040, -.0290)], z = v(.70, .42, .58).normalize(), x = v().crossVectors(v(-1, .35, 0), z).normalize(), y = v().crossVectors(z, x); for (const l of [.040, .031, .0260]) P.push(P[P.length - 1].clone().addScaledVector(z, -l)); dito(P, .0142, 2, y);
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4)); G.setAttribute('skinWeight', new T.Float32BufferAttribute(pesi, 4)); G.setIndex(idx); G.computeBoundingSphere();
  // il verso dei triangoli deve guardare in fuori, come le normali
  { const A = G.index.array, a = v(), b = v(), c = v(), q = v(); for (let i = 0; i < A.length; i += 3) { a.fromArray(pos, A[i] * 3); b.fromArray(pos, A[i + 1] * 3); c.fromArray(pos, A[i + 2] * 3); q.fromArray(nor, A[i] * 3); if (b.sub(a).cross(c.sub(a)).dot(q) < 0) { const t = A[i + 1]; A[i + 1] = A[i + 2]; A[i + 2] = t; } } }
  return mano = { G, Q: { dita, pollice: { p: P.map(p => p.toArray()), su: [y.toArray(), y.toArray(), y.toArray()] }, piega: [0, 0, 0] } };
}
