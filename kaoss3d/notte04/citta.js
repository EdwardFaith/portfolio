/* =========================================================
   NOTTE 04 · LA CITTA'
   Tutto procedurale, niente modelli da scaricare. Si costruisce una
   volta sola in pochi pezzi grossi (divisi a quadranti: quelli fuori
   vista non si disegnano). Da qui escono anche:
   · gli ostacoli (scatole in una griglia: per camminare, sparare e
     far girare i nemici, senza raycast sulla geometria);
   · la mappa della luce (il neon visto dall'alto);
   · gli agganci per il gancio, le casse nascoste, i lampioni.
   Nord = -z (la torre e l'occhio), sud = +z (il bunker).
   ========================================================= */
import * as T from 'three';
import { MAPPA } from './luce.js?v=1';
import { CELLE, uvCella } from './insegne.js?v=1';

export const CONFINI = { x0: -149, x1: 149, z0: -164, z1: 164 };
const VX = [[-118, 10], [-62, 9], [0, 15], [60, 10], [116, 10]], VZ = [[126, 10], [76, 8], [22, 9], [-58, 10], [-112, 10]];
/* i cinque ripetitori: x, z, raggio del contagio, quota */
export const NODI = [
  { id: 'piazza', nome: 'PIAZZA DEL GIUDIZIO', x: 0, z: -18, r: 62, y: 0.6, col: [0.25, 1.25, 1.35] },
  { id: 'mercato', nome: 'IL MERCATO', x: 88, z: 50, r: 46, y: 0.16, col: [1.4, 0.62, 0.18] },
  { id: 'neon', nome: 'QUARTIERE NEON', x: -90, z: 49, r: 46, y: 0.16, col: [1.4, 0.28, 0.95] },
  { id: 'chiesa', nome: 'LA CHIESA APERTA', x: -90, z: -86, r: 48, y: 0.16, col: [0.7, 1.25, 0.95] },
  { id: 'ossa', nome: 'LA VIA DELLE OSSA', x: 88, z: -86, r: 48, y: 0.16, col: [1.35, 1.05, 0.25] }
];
export const BUNKER = { x: 0, z: 152 };
export const VALLE = { x: 0, z: -142 };

const C = { cemento: [92, 94, 100], scuro: [46, 48, 54], ferro: [62, 64, 70], ruggine: [104, 62, 44], rame: [70, 104, 96], osso: [196, 186, 160], legno: [88, 62, 46], nero: [22, 23, 27], bianco: [190, 192, 196], rosso: [150, 34, 28] };
const TINTE = { ambra: [255, 176, 84], ciano: [84, 226, 255], rosa: [255, 88, 176], viola: [166, 104, 255], rosso: [255, 70, 52], verde: [120, 255, 172], giallo: [255, 226, 96], bianco: [226, 236, 255], blu: [82, 130, 255] };
const PALETTE = {
  cortile: ['ambra', 'ciano', 'ambra'], viale: ['rosa', 'ciano', 'viola', 'ambra', 'rosso'], mercato: ['ambra', 'rosso', 'giallo', 'ambra'], neon: ['rosa', 'viola', 'ciano', 'rosa', 'blu'],
  chiesa: ['verde', 'bianco', 'ciano'], ossa: ['giallo', 'ambra', 'verde'], valle: ['rosso', 'bianco', 'rosso'], canale: ['blu', 'ciano', 'viola'], piazza: ['ciano', 'rosa', 'bianco', 'viola'], citta: ['ciano', 'ambra', 'rosa', 'verde', 'blu']
};
export function quartiere(x, z) {
  if (z < -113) return 'valle'; if (z > 124) return 'cortile'; if (x < -120) return 'canale';
  if (Math.abs(x) < 58 && z < 26 && z > -62) return 'piazza';
  for (const n of NODI) if (n.id !== 'piazza' && Math.hypot(x - n.x, z - n.z) < 40) return n.id;
  if (Math.abs(x) < 30) return 'viale'; return 'citta';
}
export const NOMI = { valle: 'VALLE EDWARD', cortile: 'CORTILE DEL BUNKER', canale: 'IL BELVEDERE', piazza: 'PIAZZA DEL GIUDIZIO', mercato: 'IL MERCATO', neon: 'QUARTIERE NEON', chiesa: 'LA CHIESA APERTA', ossa: 'LA VIA DELLE OSSA', viale: 'VIA DEI MANIFESTI', citta: 'CITTÀ BASSA' };

export async function creaCitta(g, L, hi, respiro = async () => { }) {
  let seme = 40417; const R = () => ((seme = Math.imul(seme, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a), scegli = a => a[(R() * a.length) | 0];

  /* ================= gli ostacoli ================= */
  const LATO = 8, GX = Math.ceil(MAPPA.w / LATO), GZ = Math.ceil(MAPPA.d / LATO), griglia = Array.from({ length: GX * GZ }, () => []), scatole = [];
  const cella = (x, z) => { const i = Math.floor((x - MAPPA.x) / LATO), j = Math.floor((z - MAPPA.z) / LATO); return i < 0 || j < 0 || i >= GX || j >= GZ ? null : griglia[j * GX + i]; };
  function muro(x0, z0, x1, z1, y0, y1, tipo = '') {
    const b = { x0, z0, x1, z1, y0, y1, tipo, m: 0 }; scatole.push(b);
    for (let i = Math.max(0, Math.floor((x0 - MAPPA.x) / LATO)); i <= Math.min(GX - 1, Math.floor((x1 - MAPPA.x) / LATO)); i++)
      for (let j = Math.max(0, Math.floor((z0 - MAPPA.z) / LATO)); j <= Math.min(GZ - 1, Math.floor((z1 - MAPPA.z) / LATO)); j++) griglia[j * GX + i].push(b);
    return b;
  }

  /* ================= la geometria, a quadranti ================= */
  const QN = 4, sacchi = new Map();
  const sacco = (tipo, x, z) => {
    const i = Math.max(0, Math.min(QN - 1, Math.floor((x + 160) / 80))), j = Math.max(0, Math.min(QN - 1, Math.floor((z + 175) / 87.5))), k = tipo + i + j;
    let s = sacchi.get(k); if (!s) sacchi.set(k, s = { tipo, p: [], n: [], c: [], u: [], s: [], a: [], i: [] }); return s;
  };
  const luci = [], aloni = [], insegneQ = [], fasciQ = [], lampade = [];
  const luce = (x, z, r, col, k = 1) => luci.push([x, z, r, col, k]);
  const alone = (x, y, z, r, col, k = 1) => aloni.push([x, y, z, r, col[0] / 255, col[1] / 255, col[2] / 255, k]);

  const vA = new T.Vector3(), vB = new T.Vector3(), vN = new T.Vector3();
  function quad(S, a, b, c, d, col, em = 0) {   // antiorario visto da fuori
    const i = S.p.length / 3; vA.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); vB.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); vN.crossVectors(vA, vB).normalize();
    for (const q of [a, b, c, d]) { S.p.push(q[0], q[1], q[2]); S.n.push(vN.x, vN.y, vN.z); S.c.push(col[0], col[1], col[2], em * 255); }
    S.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /* una scatola: centro x,z · base y · misure · colore · em (0..1 luce propria) · ry */
  function box(x, y, z, w, h, d, col, o = {}) {
    const S = o.S || sacco('pezzi', x, z), c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), cx = Math.cos(o.rx || 0), sx = Math.sin(o.rx || 0), cz = Math.cos(o.rz || 0), sz = Math.sin(o.rz || 0), t = o.t ?? 1;   // t: rastremata in alto
    const P = (i, j, k) => { const u = j ? t : 1; let X = i * w / 2 * u, Yq = (j - .5) * h, Z = k * d / 2 * u, q; q = X * cz - Yq * sz; Yq = X * sz + Yq * cz; X = q; q = Yq * cx - Z * sx; Z = Yq * sx + Z * cx; Yq = q; return [x + X * c + Z * s, y + h / 2 + Yq, z - X * s + Z * c]; };
    const e = o.em || 0, A = P(-1, 0, 1), B = P(1, 0, 1), C1 = P(1, 1, 1), D = P(-1, 1, 1), E = P(-1, 0, -1), F = P(1, 0, -1), G = P(1, 1, -1), H = P(-1, 1, -1);
    quad(S, A, B, C1, D, col, e); quad(S, F, E, H, G, col, e); quad(S, B, F, G, C1, col, e); quad(S, E, A, D, H, col, e); quad(S, D, C1, G, H, col, e); if (!o.senzaSotto && y > .3) quad(S, E, F, B, A, col, e);
    if (o.muro !== false && !o.rx && !o.rz) { const ac = Math.abs(c), as = Math.abs(s), W = (w * ac + d * as) / 2, D2 = (w * as + d * ac) / 2; if (o.muro || (w > .25 && d > .25 && h > .3) || (h > .8 && w * d > .05)) muro(x - W, z - D2, x + W, z + D2, y, y + h, o.tipo); }
  }
  function cil(x, y, z, r, h, col, o = {}) {
    const S = sacco('pezzi', x, z), n = o.n || 8, r2 = o.r2 ?? r, e = o.em || 0;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; quad(S, [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(a) * r2, y + h, z + Math.sin(a) * r2], [x + Math.cos(b) * r2, y + h, z + Math.sin(b) * r2], col, e); if (r2 > .02) quad(S, [x, y + h, z], [x, y + h, z], [x + Math.cos(b) * r2, y + h, z + Math.sin(b) * r2], [x + Math.cos(a) * r2, y + h, z + Math.sin(a) * r2], col, e); }
    if (o.muro !== false) muro(x - r * .9, z - r * .9, x + r * .9, z + r * .9, y, y + h, o.tipo);
  }
  // un tratto fra due punti (cavi, tubi, ossa, tiranti)
  function asta(a, b, r, col, em = 0, r2 = r) {
    const S = sacco('pezzi', a[0], a[2]), d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), s = new T.Vector3().crossVectors(d, u).normalize(), t = new T.Vector3().crossVectors(s, d), q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    const P = (o, k, rr) => [o[0] + (s.x * q[k][0] + t.x * q[k][1]) * rr, o[1] + (s.y * q[k][0] + t.y * q[k][1]) * rr, o[2] + (s.z * q[k][0] + t.z * q[k][1]) * rr];
    for (let k = 0; k < 4; k++) quad(S, P(a, k, r), P(b, k, r2), P(b, (k + 1) % 4, r2), P(a, (k + 1) % 4, r), col, em);
  }
  const cavo = (a, b, giu, col = C.nero, r = .025, em = 0) => { const n = hi ? 8 : 5; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * giu, a[2] + (b[2] - a[2]) * t]; asta(p, q, r, col, em); p = q; } };

  /* insegne: centro, normale (nx,nz), misure, cella, colore */
  function insegna(x, y, z, nx, nz, w, h, cel, col, forza = .5, carta = 0) {
    const tx = nz, tz = -nx, uv = uvCella(cel), f = R();
    insegneQ.push({ p: [[x - tx * w / 2, y - h / 2, z - tz * w / 2], [x + tx * w / 2, y - h / 2, z + tz * w / 2], [x + tx * w / 2, y + h / 2, z + tz * w / 2], [x - tx * w / 2, y + h / 2, z - tz * w / 2]], n: [nx, 0, nz], uv, col, forza, f, carta });
    if (!carta) { const k = Math.min(1.1, .35 + w * h * .035); luce(x + nx * 1.4, z + nz * 1.4, 4 + Math.sqrt(w * h) * 1.35 + y * .22, col, k * Math.max(.25, 1 - y * .022)); alone(x + nx * .3, y, z + nz * .3, Math.min(9, 1.6 + Math.max(w, h) * .55), col, .17); }
  }
  /* insegna a bandiera: sporge dal muro, si legge camminando */
  function bandiera(x, y, z, nx, nz, w, h, cel, col) {
    const cx = x + nx * (w / 2 + .35), cz = z + nz * (w / 2 + .35);
    box(cx, y - h / 2 - .06, cz, Math.abs(nx) * (w + .1) + Math.abs(nz) * .24, h + .12, Math.abs(nz) * (w + .1) + Math.abs(nx) * .24, C.nero, { muro: false });
    insegna(cx + nz * .14, y, cz + nx * .14, nz, nx, w, h, cel, col, .55); insegna(cx - nz * .14, y, cz - nx * .14, -nz, -nx, w, h, cel, col, .55);
    asta([x, y + h * .35, z], [cx, y + h * .35, cz], .05, C.ferro); asta([x, y - h * .35, z], [cx, y - h * .35, cz], .05, C.ferro);
  }

  /* ================= i palazzi ================= */
  const palazzi = [], agganci = [], casse = [], porte = [];
  function parete(S, x0, z0, x1, z1, y0, H, seed, stile, acc, base, v0 = 0) {
    const W = Math.hypot(x1 - x0, z1 - z0), i = S.p.length / 3, nx = -(z1 - z0) / W, nz = (x1 - x0) / W;
    [[x0, y0, z0, 0, v0], [x1, y0, z1, W, v0], [x1, y0 + H, z1, W, v0 + H], [x0, y0 + H, z0, 0, v0 + H]].forEach(q => { S.p.push(q[0], q[1], q[2]); S.n.push(nx, 0, nz); S.u.push(q[3], q[4]); S.s.push(seed, stile, W, v0 + H); S.a.push(...acc); S.c.push(...base); });
    S.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function corpoPalazzo(x, z, w, d, y, H, seed, stile, acc, base) {
    const S = sacco('facciata', x, z), a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2;
    parete(S, a, e, b, e, y, H, seed, stile, acc, base, y); parete(S, b, e, b, c, y, H, seed + .13, stile, acc, base, y); parete(S, b, c, a, c, y, H, seed + .29, stile, acc, base, y); parete(S, a, c, a, e, y, H, seed + .41, stile, acc, base, y);
    quad(sacco('pezzi', x, z), [a, y + H, e], [b, y + H, e], [b, y + H, c], [a, y + H, c], [58, 60, 66]);
    muro(a, c, b, e, y, y + H, 'palazzo');
  }
  const BASI = [[78, 82, 92], [96, 84, 78], [70, 78, 84], [88, 90, 96], [92, 74, 70], [64, 70, 82], [84, 86, 78]];
  function palazzo(x, z, w, d, H, o = {}) {
    const q = quartiere(x, z), seed = R(), stile = o.stile ?? (H > 44 ? scegli([1, 1, 2]) : scegli([0, 0, 2, 3, 0])), nt = o.tinta || scegli(PALETTE[q]), acc = TINTE[nt], base = scegli(BASI);
    H = Math.round(H / 3.3) * 3.3 + 4.4 + 1.2;
    corpoPalazzo(x, z, w, d, .16, H, seed, stile, acc, base);
    const top = .16 + H, P = { x, z, w, d, H: top, q, acc, seed }; palazzi.push(P);
    // il parapetto (si scavalca) e la roba sui tetti
    const pc = [52, 54, 60]; for (const [bx, bz, bw, bd] of [[x, z + d / 2 - .15, w, .3], [x, z - d / 2 + .15, w, .3], [x + w / 2 - .15, z, .3, d - .6], [x - w / 2 + .15, z, .3, d - .6]]) box(bx, top, bz, bw, .55, bd, pc, { tipo: 'parapetto', muro: true });
    if (H > 30 && w > 13 && d > 13 && R() < .7 && !o.basso) { const w2 = w * Rr(.5, .72), d2 = d * Rr(.5, .72), h2 = Rr(8, 26); corpoPalazzo(x, z, w2, d2, top, h2, seed + .5, stile, acc, base); P.H2 = top + h2; antenna(x, top + h2, z, acc); }
    else {
      const n = 2 + (R() * 4 | 0); for (let i = 0; i < n; i++) { const bw = Rr(1.2, 3), bd = Rr(1.2, 3), bx = x + Rr(-.33, .33) * w, bz = z + Rr(-.33, .33) * d; box(bx, top, bz, bw, Rr(.9, 2.2), bd, scegli([C.cemento, C.ferro, C.ruggine])); }
      if (R() < .4) { const bx = x + w * .25, bz = z - d * .25; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(bx + i, top, bz + j, .14, 2.2, .14, C.ferro, { muro: false }); cil(bx, top + 2.2, bz, 1.5, 2.4, C.ruggine, { n: 10 }); cil(bx, top + 4.6, bz, 1.6, .7, C.ferro, { n: 10, r2: .1 }); }
      if (R() < .5) antenna(x - w * .3, top, z + d * .3, acc);
    }
    if (H > 36) { for (const [i, j] of [[1, 1], [-1, -1]]) { alone(x + i * w / 2, (P.H2 || top) + .6, z + j * d / 2, 1.5, TINTE.rosso, .5); } }
    // le facce: rilievi, balconi, condizionatori, scale antincendio, insegne
    const facce = [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]];
    facce.forEach(([nx, nz, W], k) => {
      const fx = x + nx * w / 2, fz = z + nz * d / 2, strada = o.facce ? o.facce[k] : versoStrada(fx, fz, nx, nz), P3 = (u, y, s = 0) => [fx + nz * u + nx * s, y, fz + nx * u + nz * s];
      const orizz = (u, y, W2, h, s, col, op = {}) => { const p = P3(u, y, s / 2); box(p[0], y, p[2], nx ? s : W2, h, nz ? s : W2, col, { muro: false, ...op }); };
      orizz(0, 4.35, W + .4, .32, .5, C.scuro);                                                    // la fascia sopra i negozi
      if (!strada) { for (let i = 0; i < 3; i++) orizz(Rr(-.4, .4) * W, 5 + 3.3 * (R() * Math.min(5, H / 4) | 0), 1, .7, .45, C.cemento); return; }
      const nf = Math.max(1, Math.round(W / 5.2));
      for (let i = 0; i <= nf; i++) orizz(-W / 2 + W / nf * i, .16, .5, 4.2, .28, C.scuro);          // i pilastri
      for (let i = 0; i < nf; i++) {   // la luce delle vetrine sul marciapiede
        const p = P3(-W / 2 + W / nf * (i + .5), 0, 1.8); if (R() < .7) luce(p[0], p[2], 6.5, acc, .5);
        if (R() < .42) { const c2 = scegli([C.rosso, [40, 62, 70], [96, 70, 40], [60, 34, 70]]), a = P3(-W / 2 + W / nf * (i + .5), 3.5, .8); box(a[0], 3.45, a[2], nx ? 1.7 : W / nf * .82, .09, nz ? 1.7 : W / nf * .82, c2, { muro: false, rx: nz * .22, rz: -nx * .22 }); }
      }
      for (let y = 4.4 + 3.3 * 3; y < H - 3; y += 3.3 * (stile === 1 ? 8 : 4)) orizz(0, y, W + .24, .22, .3, C.scuro);
      if (stile !== 1) {
        const col = Rr(-.3, .3) * W; if (R() < .55) for (let y = 7.7; y < Math.min(H - 4, 30); y += 3.3) { orizz(col, y, 2.8, .12, 1.15, C.ferro); orizz(col, y + .95, 2.8, .05, .05, C.ferro); const p = P3(col, 0, 1.1); box(p[0], y + .95, p[2], nx ? .05 : 2.8, .05, nz ? .05 : 2.8, C.ferro, { muro: false }); if (hi) for (let i = -2; i <= 2; i++) { const e = P3(col + i * .68, 0, 1.1); box(e[0], y + .1, e[2], .04, .88, .04, C.ferro, { muro: false }); } }
        for (let i = 0; i < (hi ? 9 : 4); i++) { const u = Rr(-.45, .45) * W, y = 5.2 + 3.3 * (R() * Math.min(8, (H - 6) / 3.3) | 0); orizz(u, y, .95, .65, .5, C.bianco); }
        if (R() < .6) { const u = Rr(-.45, .45) * W; orizz(u, 4.6, .16, H - 6, .18, C.ruggine); orizz(u + .3, 4.6, .1, H - 9, .14, C.ferro); }
      }
      if (q === 'viale' && nx === -Math.sign(x) && porte.length < 5 && R() < .8) {   // le porte rosse: stanze del sito, corrotte
        const p = P3(W * .12, 0, .12); box(p[0], .16, p[2], .5, 3, 1.9, C.nero, { muro: false }); box(p[0] + nx * .22, .3, p[2], .12, 2.5, 1.35, [120, 16, 14], { em: .16, muro: false }); box(p[0] + nx * .3, 3.05, p[2], .12, .1, 1.7, TINTE.rosso, { em: 1, muro: false });
        luce(p[0] + nx * 1.5, p[2], 5, TINTE.rosso, .9); alone(p[0] + nx * .5, 2.2, p[2], 2.4, TINTE.rosso, .35); porte.push({ x: p[0] + nx * 1.2, z: p[2], nx, nz, id: ['chi', 'cosmo', 'visual', 'codice', 'illustrazioni'][porte.length] });
      }
      // le insegne: piu' fitte nei quartieri che ne vivono
      const vivo = { viale: 1, neon: 1, mercato: .85, piazza: .8, citta: .45, cortile: .5, canale: .4, chiesa: .2, ossa: .3, valle: 0 }[q], tin = () => TINTE[scegli(PALETTE[q])];
      if (R() < vivo) { const h = Rr(5, 9.5), u = (R() < .5 ? -1 : 1) * W * .38, p = P3(u, 0, 0); bandiera(p[0], 6 + h / 2 + R() * 3, p[2], nx, nz, h / 4, h, scegli(CELLE.v), tin()); }
      if (R() < vivo) { const w2 = Math.min(W * .7, Rr(5, 9)), p = P3(Rr(-.12, .12) * W, 0, .34); insegna(p[0], 5.6, p[2], nx, nz, w2, w2 / 4, scegli(CELLE.o), tin()); }
      if (R() < vivo * .5 && H > 30) { const h = Rr(12, 20), p = P3((R() < .5 ? -1 : 1) * W * .25, 0, 0); bandiera(p[0], 18 + h / 2, p[2], nx, nz, h / 4, h, scegli(CELLE.v), tin()); }
      if (R() < vivo * .32 && W > 11 && H > 24) { const s = Math.min(W * .62, 11), p = P3(0, 0, .5); orizz(0, 11.6, s + .6, s + .6, .4, C.nero); insegna(p[0], 11.9 + s / 2, p[2], nx, nz, s, s, scegli(CELLE.s), tin(), .42); }
      if (q === 'viale' || q === 'cortile' || q === 'piazza' || R() < .35) for (let i = 0; i < 3; i++) if (R() < .6) { const u = (Math.floor(Rr(0, nf + 1)) / nf - .5) * W, p = P3(u + Rr(-.2, .2), 0, .3); insegna(p[0], 2 + R() * .3, p[2], nx, nz, .95, 1.9, scegli(CELLE.m), [255, 255, 255], .5, 1); }
    });
    // il gancio: sugli spigoli dei tetti raggiungibili
    if (H < 34 && !o.senzaGancio) { const i = x > 0 ? -1 : 1, j = R() < .5 ? 1 : -1; agganci.push({ x: x + i * (w / 2 - 1.1), y: top, z: z + j * (d / 2 - 1.1) }); P.aggancio = true; }
    return P;
  }
  function antenna(x, y, z) { const h = Rr(4, 9); box(x, y, z, .14, h, .14, C.ferro, { muro: false }); for (let i = 1; i < 4; i++) box(x, y + h * i / 4, z, 1.6 - i * .3, .06, .06, C.ferro, { muro: false }); alone(x, y + h, z, 1.3, TINTE.rosso, .55); box(x, y + h, z, .2, .2, .2, TINTE.rosso, { em: .6, muro: false }); }
  const versoStrada = (x, z, nx, nz) => { const px = x + nx * 5, pz = z + nz * 5; return VX.some(([c, w]) => Math.abs(px - c) < w / 2 + 2.5) || VZ.some(([c, w]) => Math.abs(pz - c) < w / 2 + 2.5) || quartiere(px, pz) === 'piazza'; };

  /* ================= la strada ================= */
  const SU = { p: [], u: [], s: [], i: [] };
  const suolo = (x0, z0, x1, z1, y, tipo, uv, a, b, c) => { const i = SU.p.length / 3, nx = Math.max(1, Math.ceil((x1 - x0) / 24)), nz = Math.max(1, Math.ceil((z1 - z0) / 24)); for (let j = 0; j <= nz; j++) for (let k = 0; k <= nx; k++) { const x = x0 + (x1 - x0) * k / nx, z = z0 + (z1 - z0) * j / nz, q = uv ? uv(x, z) : [x, z]; SU.p.push(x, y, z); SU.u.push(q[0], q[1]); SU.s.push(tipo, a || 0, b || 0, c || 0); if (j < nz && k < nx) { const n = i + j * (nx + 1) + k; SU.i.push(n, n + nx + 1, n + nx + 2, n, n + nx + 2, n + 1); } } };
  const xs = [-150, ...VX.flatMap(([c, w]) => [c - w / 2, c + w / 2]), 150], zs = [165, ...VZ.flatMap(([c, w]) => [c + w / 2, c - w / 2]), -165];
  VX.forEach(([c, w]) => { for (let j = 0; j < zs.length; j += 2) if (!(c === 0 && j === 6)) suolo(c - w / 2, zs[j + 1], c + w / 2, zs[j], 0, 0, (x, z) => [x - c, z - zs[j + 1]], w, zs[j] - zs[j + 1]); });
  VZ.forEach(([c, w]) => { for (let i = 0; i < xs.length; i += 2) suolo(xs[i], c - w / 2, xs[i + 1], c + w / 2, 0, 0, (x, z) => [z - c, x - xs[i]], w, xs[i + 1] - xs[i]); VX.forEach(([d, u]) => suolo(d - u / 2, c - w / 2, d + u / 2, c + w / 2, 0, 0, (x, z) => [x - d, 9], 99, 10)); });
  const lastra = (x0, z0, x1, z1, tipo = 1, a, b, c) => { suolo(x0, z0, x1, z1, .16, tipo, null, a, b, c); muro(x0, z0, x1, z1, -1, .16, 'suolo'); for (const [x, z, w, d] of [[(x0 + x1) / 2, z1, x1 - x0, .24], [(x0 + x1) / 2, z0, x1 - x0, .24], [x0, (z0 + z1) / 2, .24, z1 - z0], [x1, (z0 + z1) / 2, .24, z1 - z0]]) box(x, 0, z, w, .165, d, [104, 106, 112], { muro: false }); };

  /* gli isolati */
  function lotti(x0, z0, x1, z1, H, prof = 0) {
    const w = x1 - x0, d = z1 - z0;
    if (Math.max(w, d) > 25 && prof < 4) { const vic = R() < .6 ? 3.4 : .02, k = Rr(.42, .58); if (w > d) { const m = x0 + w * k; lotti(x0, z0, m - vic / 2, z1, H, prof + 1); lotti(m + vic / 2, z0, x1, z1, H, prof + 1); } else { const m = z0 + d * k; lotti(x0, z0, x1, m - vic / 2, H, prof + 1); lotti(x0, m + vic / 2, x1, z1, H, prof + 1); } return; }
    if (w < 7 || d < 7) return;
    palazzo((x0 + x1) / 2, (z0 + z1) / 2, w, d, H((x0 + x1) / 2, (z0 + z1) / 2));
  }
  const alt = (x, z) => { const c = Math.max(0, 1 - Math.hypot(x, z + 30) / 150), q = quartiere(x, z); const b = q === 'viale' ? Rr(22, 46) : Rr(10, 30); return b + c * Rr(0, 34) + (R() < .1 ? 26 : 0); };
  const cassa = (x, y, z) => casse.push({ x, y, z });

  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const x0 = xs[i * 2], x1 = xs[i * 2 + 1], z1 = zs[j * 2], z0 = zs[j * 2 + 1], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    await respiro();
    if (i === 0 && j >= 1 && j <= 4) { canale(x0, z0, x1, z1, j); continue; }
    if (j === 3 && (i === 2 || i === 3)) continue;                      // la piazza, tutta insieme
    if (j === 5 && (i === 2 || i === 3)) continue;                      // la valle
    if (j === 0 && (i === 2 || i === 3)) { cortile(x0, z0, x1, z1, i); continue; }
    lastra(x0, z0, x1, z1);
    if (i === 4 && j === 2) { mercato(x0, z0, x1, z1); continue; }
    if (i === 1 && j === 2) { quartiereNeon(x0, z0, x1, z1); continue; }
    if (i === 1 && j === 4) { chiesa(cx, cz, x0, z0, x1, z1); continue; }
    if (i === 4 && j === 4) { ossa(cx, cz, x0, z0, x1, z1); continue; }
    lotti(x0 + 2.8, z0 + 2.8, x1 - 2.8, z1 - 2.8, alt);
  }
  piazza(); valle(); viadotto(); arredo(); orizzonte();
  await respiro();

  /* ---------------- il cortile del bunker: si parte da qui ---------------- */
  function cortile(x0, z0, x1, z1, i) {
    lastra(x0, z0, x1, z1);
    if (i === 2) { palazzo(-41, 148, 27, 28, 24, { tinta: 'ambra' }); palazzo(-19.5, 155, 13, 14, 15, { tinta: 'ciano' }); cassa(-19.5, 15 + 6, 155); }
    else { palazzo(39, 148, 27, 28, 28, { tinta: 'rosso' }); palazzo(18.5, 155, 13, 14, 12, { tinta: 'ambra' }); }
    if (i === 3) {   // il portale del bunker, in fondo al viale
      box(-6.6, 0, 163, 4, 9, 3, C.cemento); box(6.6, 0, 163, 4, 9, 3, C.cemento); box(0, 6.4, 163, 9.2, 2.6, 3, C.cemento); box(0, 0, 164.1, 9.2, 6.4, .6, C.nero, { muro: true });
      cilZ(0, 3.2, 163.6, 2.9, .5, C.ferro, 24); cilZ(0, 3.2, 163.3, 2.3, .4, C.ruggine, 24); cilZ(0, 3.2, 163.05, .5, .5, C.ferro, 12); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; asta([Math.cos(a) * .4, 3.2 + Math.sin(a) * .4, 162.8], [Math.cos(a) * 2, 3.2 + Math.sin(a) * 2, 162.8], .09, C.ferro); }
      box(0, 6.2, 161.9, 8.4, .12, .12, TINTE.ambra, { em: .8, muro: false }); insegna(0, 7.7, 161.4, 0, -1, 7.6, 1.9, CELLE.o[13], TINTE.ambra); luce(0, 158, 11, TINTE.ambra, .9); alone(0, 6.2, 161.5, 4, TINTE.ambra, .5);
      for (const k of [-1, 1]) { box(k * 9.6, 0, 157, .5, 1.1, 8, C.giallo || [150, 120, 40]); }
      // il chiosco del robot gentile
      box(-6.3, .0, 143.5, 3.6, 2.9, 2.4, [70, 46, 40], { muro: true }); box(-4.4, 1.05, 143.5, .5, .1, 2.2, C.legno, { muro: false }); box(-4.46, 1.2, 143.5, .06, 1.2, 1.9, TINTE.ambra, { em: .16, muro: false }); box(-5.4, 2.9, 143.5, 5.6, .14, 3.1, C.rosso, { muro: false }); insegna(-4.3, 3.45, 143.5, 1, 0, 3.4, .85, CELLE.o[5], TINTE.rosa); luce(-3, 143.5, 8, TINTE.ambra, 1);
    }
  }
  function cilZ(x, y, z, r, h, col, n) { const S = sacco('pezzi', x, z); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (q, k) => [x + Math.cos(q) * r, y + Math.sin(q) * r, z + (k - .5) * h]; quad(S, P(a, 0), P(b, 0), P(b, 1), P(a, 1), col); quad(S, [x, y, z - h / 2], [x, y, z - h / 2], P(b, 0), P(a, 0), col); } }

  /* ---------------- la piazza del giudizio ---------------- */
  function piazza() {
    const x0 = -57.5, x1 = 55, z0 = -53, z1 = 17.5; suolo(x0, z0, x1, z1, .16, 2, null, 0, 0, -18); muro(x0, z0, x1, z1, -1, .16, 'suolo');
    for (const [x, z, w, d] of [[(x0 + x1) / 2, z1, x1 - x0, .3], [(x0 + x1) / 2, z0, x1 - x0, .3], [x0, (z0 + z1) / 2, .3, z1 - z0], [x1, (z0 + z1) / 2, .3, z1 - z0]]) box(x, 0, z, w, .17, d, C.bianco, { muro: false });
    // il palco del ripetitore: due gradoni
    cil(0, .16, -18, 7.2, .28, [70, 72, 80], { n: 28, muro: false }); muro(-5.6, -23.6, 5.6, -12.4, 0, .44, 'suolo'); cil(0, .44, -18, 5.6, .26, [84, 86, 94], { n: 28, muro: false }); muro(-4.6, -22.6, 4.6, -13.4, 0, .7, 'suolo');
    // il grande schermo a ovest, sul suo traliccio: la neve da lontano, l'occhio da vicino (come nell'hangar)
    for (const z of [-32, -4]) { box(-52, .16, z, 1.6, 25, 1.6, C.ferro); for (let y = 2; y < 24; y += 3.4) { asta([-52.9, y, z], [-52.9, y + 3.4, z + (z < -18 ? 3 : -3)], .08, C.ferro); } }
    box(-52.6, 7.4, -18, .8, 16.6, 28.8, C.nero, { muro: false }); muro(-53.2, -32.6, -52, -3.4, 7.4, 24, 'palazzo'); box(-51, 6.9, -18, 2.4, .2, 29, C.ferro, { muro: true });
    for (let z = -31; z <= -5; z += 13) { box(-50.2, 24.2, z, .5, .4, 1.4, TINTE.bianco, { em: .9, muro: false }); alone(-50, 24.2, z, 3, TINTE.bianco, .5); }
    luce(-44, -18, 26, [150, 190, 255], .75);
    // fioriere-trincea, panche, colonne spezzate: ripari attorno al ripetitore
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + .39, r = 17.5, x = Math.cos(a) * r, z = -18 + Math.sin(a) * r; box(x, .16, z, 4.2, .95, 1.5, C.cemento, { ry: Math.abs(Math.cos(a)) > .7 ? Math.PI / 2 : 0 }); box(x, 1.1, z, Math.abs(Math.cos(a)) > .7 ? 1.1 : 3.7, .35, Math.abs(Math.cos(a)) > .7 ? 3.7 : 1.1, [40, 70, 48], { muro: false }); const c = k % 2 ? TINTE.ciano : TINTE.rosa; box(x, .2, z, Math.abs(Math.cos(a)) > .7 ? 1.56 : 4.26, .08, Math.abs(Math.cos(a)) > .7 ? 4.26 : 1.56, c, { em: .55, muro: false }); luce(x, z, 5, c, .45); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, x = Math.cos(a) * 32, z = -18 + Math.sin(a) * 31; if (Math.abs(x) < 9 || x < -46) continue; const h = [9, 4.6, 10.5, 2.4, 8, 10][k % 6]; cil(x, .16, z, 1.15, .7, C.bianco, { n: 10 }); cil(x, .86, z, .85, h, C.bianco, { n: 10, r2: .74 }); if (h > 8) { box(x, .86 + h, z, 2.1, .5, 2.1, C.bianco); } }
    // il tribunale: una scalinata a est, con la terrazza e il gancio
    for (let s = 0; s < 14; s++) box(43 + s * .55, .16, -18, .56, .3 * (s + 1), 20, [98, 100, 108], { muro: true, senzaSotto: true });
    box(52.8, .16, -18, 4.4, 4.2, 20, [98, 100, 108]); for (let k = -4; k <= 4; k++) { cil(53.6, 4.36, -18 + k * 2.2, .42, 7, C.bianco, { n: 8 }); } box(53, 11.36, -18, 3.6, 1.8, 21, C.bianco); insegna(51.1, 12.3, -18, -1, 0, 14, 3.5, CELLE.o[4], TINTE.rosso, .6); agganci.push({ x: 52.6, y: 13.16, z: -10 }); cassa(53.4, 13.3, -25); luce(45, -18, 14, TINTE.rosso, .55);
    for (const [x, z] of [[-24, 8], [24, 8], [-24, -44], [24, -44]]) lampione(x, z, 'ciano', 8.5);
  }

  /* ---------------- il mercato: tettoie, lanterne, banchi ---------------- */
  function mercato(x0, z0, x1, z1) {
    palazzo(x0 + 9, z1 - 9, 12.4, 12.4, 14); palazzo(x1 - 9, z0 + 9, 12.4, 12.4, 17); palazzo(x1 - 8.6, z1 - 8.6, 11.6, 11.6, 21); palazzo(x0 + 8.6, z0 + 8.6, 11.6, 11.6, 11);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = cx + i * 11.5, z = cz + j * 12.5, lungo = j === 0; const c = scegli([C.rosso, [130, 84, 34], [40, 74, 82], [104, 40, 64]]);
      const w = lungo ? 2.2 : 5.4, d = lungo ? 5.4 : 2.2; box(x, .16, z, w, .95, d, C.legno); box(x, 1.12, z, w + .3, .07, d + .3, [120, 90, 64], { muro: false });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(x + a * (w / 2 + .3), .16, z + b * (d / 2 + .3), .09, 2.7, .09, C.ferro, { muro: false });
      box(x, 2.9, z, w + 1.9, .1, d + 1.9, c, { muro: false, rx: lungo ? 0 : .12 * (j || 1), rz: lungo ? .12 * i : 0 });
      for (let k = 0; k < (hi ? 14 : 6); k++) box(x + Rr(-.45, .45) * w, 1.19, z + Rr(-.4, .4) * d, Rr(.15, .4), Rr(.1, .35), Rr(.15, .4), scegli([[190, 90, 40], [170, 40, 36], [180, 160, 70], [80, 110, 60], [200, 190, 170]]), { muro: false });
      luce(x, z, 8, TINTE.ambra, .8); alone(x, 2.5, z, 1.7, TINTE.ambra, .5); box(x, 2.35, z, .3, .3, .3, [255, 200, 130], { em: 1, muro: false }); vapore.push([x + .8, 1.3, z]);
    }
    for (let k = 0; k < 7; k++) { const z = z0 + 6 + k * 5.6; const a = [x0 + 3, 6.4 + (k % 2), z], b = [x1 - 3, 6 + (k % 3) * .5, z + 2]; cavo(a, b, 1.6); for (let q = 1; q < 9; q++) { const t = q / 9, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.6, zz = a[2] + 2 * t, c = q % 3 ? [255, 120, 60] : [255, 190, 90]; cil(x, y - .62, zz, .2, .46, c, { em: .55, n: 6, muro: false, r2: .16 }); if (q % 2) { alone(x, y - .4, zz, 1.15, c, .32); luce(x, zz, 4.6, c, .24); } } }
    insegna(cx, 5.1, z1 + .4 - 3, 0, 1, 9, 2.25, CELLE.o[15], TINTE.ambra); cassa(x0 + 8.6, 17, z0 + 8.6);
  }

  /* ---------------- il quartiere neon: vicoli stretti, passerelle, il tetto ---------------- */
  function quartiereNeon(x0, z0, x1, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = [[18, 9, 15], [22, 0, 26], [13, 24, 20]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i === 1 && j === 1) continue; palazzo(cx + (i - 1) * 14.6, cz + (j - 1) * 14.3, 10.6, 10.6, H[i][j], { stile: i === 1 ? 1 : 0 }); }
    // il pozzo in mezzo: quattro muri di insegne
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([i, j], k) => { insegna(cx + i * 8.9, 8.6, cz + j * 8.6, -i, -j, 8, 8, CELLE.s[k], TINTE[['rosa', 'ciano', 'viola', 'blu'][k]], .5); bandiera(cx + i * 9.2 + j * 3.4, 15.5, cz + j * 9 + i * 3.4, -i, -j, 1.6, 6.4, CELLE.v[k * 3 + 1], TINTE[['ciano', 'rosa', 'ambra', 'rosa'][k]]); });
    for (let k = 0; k < 10; k++) cavo([cx + Rr(-9, 9), Rr(6, 13), cz - 9], [cx + Rr(-9, 9), Rr(6, 13), cz + 9], Rr(.5, 1.6), k % 4 ? C.nero : scegli([TINTE.rosa, TINTE.ciano]), .03, k % 4 ? 0 : .5);
    // la scala fra i tetti bassi
    const s = palazzi.filter(p => p.q === 'neon' && p.H < 24); if (s[0]) cassa(s[0].x + 2, s[0].H + .1, s[0].z - 2);
    for (const [i, j] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) lampione(cx + i * 7.3, cz + j * 7.1, 'viola', 4.4);
  }

  /* ---------------- la chiesa sventrata: archi, candele, la luce che entra ---------------- */
  function chiesa(cx, cz, x0, z0, x1, z1) {
    const P = [118, 116, 110], L2 = 32, W2 = 15;
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) {
      const z = cz - L2 / 2 + i * L2 / 6, x = cx + k * W2 / 2, rotto = (k === 1 && i === 2) || (k === -1 && i === 5);
      const h = rotto ? 4 : 13; box(x, .16, z, 1.3, h, 1.5, P); box(x + k * 1.35, .16, z, 1.4, h * .55, 1, P);
      if (i < 6 && !rotto && !(k === 1 && i === 1)) { box(x, .16, z + L2 / 12, .8, 3.2, L2 / 6 - 1.5, P); box(x, 11.2, z + L2 / 12, .8, 2, L2 / 6 - 1.4, P, { muro: false }); vetrata(x, z + L2 / 12, k, i); }
      if (k === 1 && !rotto && i !== 5) { let p = [cx - W2 / 2, 13, z]; for (let a = 1; a <= 8; a++) { const t = a / 8, q = [cx - W2 / 2 + W2 * t, 13 + (1 - Math.pow(Math.abs(t * 2 - 1), 1.5)) * 6.4, z]; if (!(i === 3 && a > 3 && a < 6)) asta(p, q, .4, P); p = q; } }
    }
    // la facciata col rosone, a sud, e l'abside a nord
    for (const k of [-1, 1]) { box(cx + k * 5.6, .16, cz + 17.4, 4.6, 15, 1.4, P); box(cx + k * 8.6, .16, cz + 17.6, 3.4, 22, 3.4, P); box(cx + k * 8.6, 22.16, cz + 17.6, 3.6, 7, 3.6, C.scuro, { t: .05, muro: false }); }
    box(cx, 6.4, cz + 17.4, 6.8, 3, 1.4, P, { muro: true }); box(cx, 14, cz + 17.4, 6.8, 2.4, 1.4, P, { muro: false }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; asta([cx, 11.7, cz + 17.4], [cx + Math.cos(a) * 2.4, 11.7 + Math.sin(a) * 2.4, cz + 17.4], .07, P); asta([cx + Math.cos(a) * 2.4, 11.7 + Math.sin(a) * 2.4, cz + 17.4], [cx + Math.cos(a + .393) * 2.4, 11.7 + Math.sin(a + .393) * 2.4, cz + 17.4], .16, i % 2 ? TINTE.verde : P, i % 2 ? .4 : 0); } alone(cx, 11.7, cz + 18, 5, TINTE.verde, .22);
    box(cx, .16, cz - 17.4, 15, 9, 1.2, P); box(cx, .16, cz - 13.4, 7, .5, 4.4, P, { muro: true }); box(cx, .66, cz - 14.4, 3.4, 1.1, 1.2, [150, 146, 136]); 
    asta([cx, 3, cz - 16.4], [cx, 8.6, cz - 16.4], .16, TINTE.bianco, .55); asta([cx - 1.9, 6.8, cz - 16.4], [cx + 1.9, 6.8, cz - 16.4], .16, TINTE.bianco, .55); alone(cx, 6.5, cz - 16, 6, TINTE.verde, .35); luce(cx, cz - 12, 14, TINTE.verde, 1);
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) { const z = cz - 5 + i * 3.6; if ((i === 2 && k === 1)) continue; box(cx + k * 4, .16, z, 4, .5, .5, C.legno); box(cx + k * 4, .16, z + .3, 4, 1.05, .1, C.legno, { muro: true }); }
    for (let i = 0; i < (hi ? 46 : 22); i++) { const a = R() * 6.28, r = Rr(3, 6.5), x = cx + Math.cos(a) * r, z = cz - 12.5 + Math.sin(a) * r * .5, h = Rr(.12, .4); if (Math.abs(x - cx) > 6.6) continue; box(x, .16, z, .09, h, .09, C.osso, { muro: false }); box(x, .16 + h, z, .05, .11, .05, [255, 200, 120], { em: 1, muro: false }); if (i % 3 === 0) { alone(x, .4 + h, z, .8, TINTE.ambra, .4); luce(x, z, 4, TINTE.ambra, .3); } }
    for (const [i, j] of [[-15, -14], [15, 13], [-16, 12], [16, -12]]) { palazzoMozzo(cx + i, cz + j); }
    for (let i = 0; i < 16; i++) { const k = R() < .5 ? -1 : 1, x = cx + k * Rr(11, 21), z = cz + Rr(-6, 6); lapide(x, z); }
    fascioLuce(cx + 7, 17, cz - 5, cx - 2, cz - 3, 3.4, TINTE.verde); cassa(cx, 1.8, cz - 14.4); agganci.push({ x: cx + 8.6, y: 22.2, z: cz + 17.6 }); lampione(cx - 14, cz + 1, 'verde', 6); lampione(cx + 14, cz + 1, 'verde', 6);
    muro(cx + 7, cz + 16, cx + 10.2, cz + 19.2, 21.9, 22.16, 'suolo');
  }
  function vetrata(x, z, k, i) { const col = [[200, 60, 60], [70, 160, 220], [220, 180, 80], [90, 200, 130]]; for (let a = 0; a < 2; a++) for (let b = 0; b < 5; b++) if (R() < .72) box(x, 3.5 + b * 1.5, z + (a - .5) * 1.7, .06, 1.35, 1.5, scegli(col), { em: .16, muro: false }); luce(x - k * 3, z, 6, scegli(col), .3); }
  function palazzoMozzo(x, z) { palazzo(x, z, 9, 10, Rr(9, 16)); }
  function lapide(x, z) { box(x, .16, z, .8, Rr(.8, 1.4), .2, [120, 122, 118], { muro: true, rz: 0 }); }

  /* ---------------- la via delle ossa: la gabbia di un animale enorme, le gru, i container ---------------- */
  function ossa(cx, cz, x0, z0, x1, z1) {
    const O = C.osso; let pv = null;
    for (let i = 0; i < 9; i++) {
      const z = cz + 18 - i * 4.4, s = Math.sin((i + 1) / 10 * Math.PI), h = 7.5 + s * 7, w = 5 + s * 5.5;
      for (const k of [-1, 1]) { let p = [cx, h, z]; for (let a = 1; a <= 7; a++) { const t = a / 7 * 1.75, q = [cx + k * Math.sin(t) * w, Math.max(.1, h * (.5 + .5 * Math.cos(t * 1.32)) - a * .1), z - Math.sin(t) * .8]; if (k === 1 && i === 4 && a > 4) break; asta(p, q, .42 - a * .028, O, 0, .40 - a * .028); if (q[1] < 3) muro(q[0] - .35, q[2] - .35, q[0] + .35, q[2] + .35, 0, 4); p = q; } }
      box(cx, h - .35, z, 1.1, .9, 1.7, O, { muro: false }); box(cx, h + .4, z, .35, 1.5, .7, O, { muro: false, t: .3 }); if (pv) asta(pv, [cx, h, z], .32, O); pv = [cx, h, z];
      if (i % 2 === 0) { alone(cx, h - 1, z, 3.4, TINTE.giallo, .28); luce(cx, z, 9, TINTE.giallo, .55); box(cx, h - 1.1, z, 1.5, .1, .3, TINTE.giallo, { em: .9, muro: false }); }
    }
    // il cranio, a nord: ci si passa dentro
    const z = cz - 21.5; box(cx, 5.2, z, 6.4, 4.6, 5.4, O, { muro: true, t: .74 }); for (const k of [-1, 1]) { box(cx + k * 2.6, .16, z - 1.6, 1, 5.2, 3, O, { t: 1.2 }); box(cx + k * 1.6, 6.8, z + 2.55, 1.5, 1.5, .5, C.nero, { muro: false }); alone(cx + k * 1.6, 7.5, z + 3, 1.7, TINTE.rosso, .7); box(cx + k * 1.6, 7.4, z + 2.85, .4, .4, .1, TINTE.rosso, { em: 1, muro: false }); for (let t = 0; t < 4; t++) box(cx + k * (.5 + t * .55), 4.3, z + 2.3, .3, .95, .3, O, { muro: false, t: 1.6 }); }
    cassa(cx, 9.9, z); agganci.push({ x: cx, y: 9.8, z: z - 1 });
    // container a gradini e la gru
    const K = [[150, 60, 40], [44, 84, 100], [140, 112, 50], [70, 76, 82]]; const cont = (x, y, z, ry, c) => { box(x, y, z, 2.5, 2.6, 6.2, c, { ry }); for (let i = -5; i <= 5; i++) { const o = i * .56; for (const k of [-1, 1]) box(x + (ry ? o : k * 1.28), y + .15, z + (ry ? k * 1.28 : o), ry ? .12 : .06, 2.3, ry ? .06 : .12, c.map(q => q * .72), { muro: false }); } };
    cont(x0 + 5, .16, cz - 6, 0, K[0]); cont(x0 + 5, .16, cz + 1, 0, K[1]); cont(x0 + 5, 2.76, cz - 5, 0, K[2]); cont(x0 + 8.4, .16, cz + 9, Math.PI / 2, K[3]); cont(x1 - 5, .16, cz + 5, 0, K[2]); cont(x1 - 5, .16, cz - 2, 0, K[0]); cont(x1 - 5, 2.76, cz + 2, 0, K[1]); cont(x1 - 8, .16, cz - 12, Math.PI / 2, K[1]); cont(x1 - 8.4, .16, cz + 14, Math.PI / 2, K[0]);
    box(x0 + 7.6, .16, cz - 1.5, 1.6, 1.3, 1.6, C.legno); box(x1 - 7.6, .16, cz + 1.5, 1.6, 1.3, 1.6, C.legno);
    const gx = x1 - 6, gz = cz - 18; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(gx + i, .16, gz + j, .3, 34, .3, [170, 130, 40], { muro: i === 1 && j === 1 }); for (let y = 1; y < 33; y += 2.6) for (const k of [-1, 1]) { asta([gx - 1, y, gz + k], [gx + 1, y + 2.6, gz + k], .07, [170, 130, 40]); asta([gx + k, y, gz - 1], [gx + k, y + 2.6, gz + 1], .07, [170, 130, 40]); }
    for (const k of [-1, 1]) asta([gx + 9, 34.4, gz + k], [gx - 34, 34.4, gz + k + 9], .16, [170, 130, 40]); asta([gx, 39, gz], [gx - 30, 35, gz + 8], .06, C.ferro); asta([gx, 39, gz], [gx + 9, 35, gz], .06, C.ferro); box(gx, 34, gz, 2.4, 5, 2.4, [170, 130, 40], { muro: false, t: .2 }); asta([gx - 24, 34, gz + 6.6], [gx - 24, 19, gz + 6.6], .05, C.nero); box(gx - 24, 17.4, gz + 6.6, 1.2, 1.6, 1.2, C.ruggine, { muro: false }); alone(gx - 34, 34.6, gz + 9, 2, TINTE.rosso, .6); alone(gx, 39.4, gz, 2, TINTE.rosso, .6);
    palazzo(x0 + 8, z0 + 8, 11, 11, 13, { stile: 3 }); lampione(cx - 12, cz + 16, 'giallo', 9); lampione(cx + 12, cz - 16, 'giallo', 9);
  }

  /* ---------------- il belvedere sul canale ---------------- */
  function canale(x0, z0, x1, z1, j) {
    const xb = -137; lastra(xb, z0, x1, z1); suolo(-420, z0 - 12, xb, z1 + 12, -.4, 3); muro(xb - .4, z0 - 6, xb, z1 + 6, 0, 1.15, 'ringhiera');
    for (let z = z0; z < z1; z += 2.1) box(xb + .1, .16, z, .07, 1, .07, C.ferro, { muro: false }); box(xb + .1, 1.12, (z0 + z1) / 2, .1, .08, z1 - z0, C.ferro, { muro: false }); box(xb + .1, .6, (z0 + z1) / 2, .05, .05, z1 - z0, C.ferro, { muro: false });
    for (let z = z0 + 6; z < z1; z += 13) { lampione(xb + 1.6, z, 'blu', 4.6); box(xb + 4, .16, z + 6, .6, .45, 2.4, C.legno); }
    if (j === 3) { for (let s = 0; s < 16; s++) box(-131, .16, -4 - s * .52, 3, .3 * (s + 1), .54, C.cemento, { muro: true, senzaSotto: true }); box(-131, .16, -18, 8, 4.8, 11.4, C.cemento); insegna(-126.8, 3, -18, 1, 0, 8, 2, CELLE.o[1], TINTE.blu); cassa(-134, 5.05, -22); luce(-131, -18, 10, TINTE.blu, .7); lampione(-131, -18, 'blu', 3.4, 4.96); }
    if (j === 1 || j === 4) palazzo(-129, (z0 + z1) / 2, 9, 14, 12);
  }

  /* ---------------- la valle Edward: il cancello, l'arena, la torre fuori dal mondo ---------------- */
  function valle() {
    const x0 = -57.5, x1 = 55, z0 = -165, z1 = -117; suolo(x0, z0, x1, z1, .16, 2, null, 0, 0, -142); muro(x0, z0, x1, z1, -1, .16, 'suolo'); box((x0 + x1) / 2, 0, z1, x1 - x0, .17, .3, C.bianco, { muro: false });
    const G = [48, 50, 58]; for (const [a, b] of [[-57.5, -9], [9, 55]]) { box((a + b) / 2, .16, -118.4, b - a, 7, 1.6, G); box((a + b) / 2, 7.2, -118.4, b - a, .16, .3, TINTE.rosso, { em: .8, muro: false }); }
    for (const k of [-1, 1]) { box(k * 9.6, .16, -118.4, 2.4, 13, 3, G); box(k * 8.5, .4, -116.8, .16, 12, .16, TINTE.rosso, { em: .9, muro: false }); luce(k * 7, -114, 9, TINTE.rosso, .9); alone(k * 9, 12, -116.6, 4, TINTE.rosso, .5); }
    insegna(0, 11.4, -117.2, 0, 1, 15, 3.75, CELLE.o[0], TINTE.rosso, .7); box(0, 9.3, -118.4, 17, 4.2, 1.4, G, { muro: false });
    box(-56.6, .16, -142, 1.6, 12, 46, G); box(54, .16, -142, 1.6, 12, 46, G);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + .5, x = Math.cos(a) * 19, z = -142 + Math.sin(a) * 14; box(x, .16, z, 3.2, 1.9, 3.2, G); box(x, 2.06, z, 3.3, .08, 3.3, TINTE.rosso, { em: .5, muro: false }); luce(x, z, 6, TINTE.rosso, .5); }
    for (const x of [-46, 44]) for (const z of [-128, -156]) lampione(x, z, 'rosso', 10);
    // la torre: gradoni di vetro e acciaio, piu' alta delle nuvole
    let w = 62, y = 0; for (const h of [22, 28, 26, 20, 13]) { corpoLontano(0, -206, w, w * .8, y, h, 1, TINTE.rosso, [52, 54, 62]); for (const k of [-1, 1]) for (const q of [-1, 1]) boxL(k * w * .5, y, -206 + q * w * .4, 2.2, h, 2.2, [40, 42, 48]); boxL(0, y + h - .5, -206, w + 2.4, 1.2, w * .8 + 2.4, [60, 20, 20], .0); boxL(0, y + h - .1, -206 + w * .4 + 1.3, w + 2, .5, .3, TINTE.rosso, .9); y += h; w *= .76; }
    boxL(0, y, -206, 2.4, 22, 2.4, [60, 62, 70]); for (let i = 0; i < 3; i++) alone(0, y + 7 + i * 7, -206, 9 - i * 2, TINTE.rosso, .7); insegna(0, 36, -186.6, 0, 1, 34, 8.5, CELLE.o[0], TINTE.rosso, .8); insegna(0, 11.5, -180.8, 0, 1, 17, 17, CELLE.s[1], TINTE.rosso, .6);
  }
  function boxL(x, y, z, w, h, d, col, em = 0) { box(x, y, z, w, h, d, col, { em, muro: false }); }
  function corpoLontano(x, z, w, d, y, H, stile, acc, base) { const S = sacco('facciata', x, z), a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, s = R(); parete(S, a, e, b, e, y, H, s, stile, acc, base, y); parete(S, b, e, b, c, y, H, s + .1, stile, acc, base, y); parete(S, b, c, a, c, y, H, s + .2, stile, acc, base, y); parete(S, a, c, a, e, y, H, s + .3, stile, acc, base, y); quad(sacco('pezzi', x, z), [a, y + H, e], [b, y + H, e], [b, y + H, c], [a, y + H, c], [40, 42, 48]); }

  /* ---------------- il viadotto: la strada sopra la strada, e la monorotaia ---------------- */
  function viadotto() {
    const X = 60, y = 7.4, z0 = -108, z1 = 122;
    for (let z = z0; z < z1; z += 23) { const L3 = 23; box(X, y, z + L3 / 2, 6.6, .7, L3, C.cemento); for (const k of [-1, 1]) { box(X + k * 3.2, y + .7, z + L3 / 2, .25, .85, L3, C.scuro, { muro: true, tipo: 'parapetto' }); box(X + k * 3.36, y + .2, z + L3 / 2, .06, .14, L3, k > 0 ? TINTE.ciano : TINTE.rosa, { em: .7, muro: false }); box(X + k * 1.7, y - .1, z + L3 / 2, .5, .1, L3 * .6, TINTE.bianco, { em: .34, muro: false }); }
      luce(X, z + L3 / 2, 9, TINTE.bianco, .42); if (![-58, 22, 76, 126, -112].some(q => Math.abs(q - z) < 8)) { box(X, 0, z, 1.7, y, 1.7, C.cemento); box(X, y - 1.1, z, 5, 1.1, 1.8, C.cemento, { muro: false, t: 1.1 }); } }
    // le rampe: a sud, in piazza, a nord
    for (const [zz, k] of [[100, 1], [-6, -1], [-90, 1]]) { for (let s = 0; s < 25; s++) box(X + k * 4.9, 0, zz - s * .62, 2.6, .325 * (s + 1), .63, C.cemento, { muro: true, senzaSotto: true }); box(X + k * 4.5, y + .4, zz - 16.6, 3.6, .3, 2.6, C.cemento, { muro: true }); luce(X + k * 5, zz, 5, TINTE.ciano, .5); box(X + k * 6.3, .1, zz - 7.6, .08, .5, 14, TINTE.ciano, { em: .5, muro: false });
      const i = scatole.findIndex(b => b.tipo === 'parapetto' && Math.abs((b.x0 + b.x1) / 2 - (X + k * 3.2)) < .3 && b.z0 <= zz - 16.6 && b.z1 >= zz - 16.6); if (i >= 0) { const b = scatole[i], z1b = b.z1; b.z1 = zz - 18.2; muro(b.x0, zz - 15, b.x1, z1b, b.y0, b.y1, 'parapetto'); } }
    cassa(X, y + .8, 60); agganci.push({ x: X, y: y + .75, z: 40 }, { x: X, y: y + .75, z: -70 }, { x: X, y: y + .75, z: 112 });
    // la monorotaia: solo da vedere
    box(-62, 14, 0, 1.1, 1.1, 340, C.cemento, { muro: false }); for (let z = -150; z < 160; z += 28) if (!VZ.some(([c]) => Math.abs(c - z) < 9)) { box(-62, 0, z, 1.1, 14, 1.1, C.cemento); }
  }

  /* ---------------- lampioni, auto, cassonetti, cavi, cabine: la strada vissuta ---------------- */
  function lampione(x, z, tinta, h = 7, y0 = .16) {
    const c = TINTE[tinta], ax = Math.abs(x) < 9 ? -Math.sign(x || 1) : 0; box(x, y0, z, .16, h, .16, C.ferro, { muro: true }); box(x, y0, z, .4, .5, .4, C.ferro, { muro: false });
    const dx = ax * 1.3; if (dx) box(x + dx / 2, y0 + h - .12, z, Math.abs(dx) + .2, .1, .1, C.ferro, { muro: false }); box(x + dx, y0 + h - .2, z, .75, .1, .34, c, { em: 1, muro: false }); alone(x + dx, y0 + h - .25, z, 2.7, c, .6); luce(x + dx, z, 10.5, c, .95);
    lampade.push([x + dx, y0 + h - .25, z]); fasciQ.push([x + dx, y0 + h - .25, z, 2.5, h - .2, c]);
  }
  function auto(x, z, ry, c) {
    const s = Math.sin(ry), k = Math.cos(ry), P = (a, b) => [x + a * k + b * s, z - a * s + b * k], B = (a, y, b, w, h, d, col, o = {}) => { const p = P(a, b); box(p[0], y, p[1], w, h, d, col, { ry, muro: false, ...o }); };
    B(0, .32, 0, 1.86, .5, 4.5, c); B(0, .82, -.15, 1.66, .5, 2.4, C.nero, { t: .78 }); B(0, .74, 1.6, 1.7, .14, 1.2, c.map(q => q * .8), { t: .9 }); B(0, .24, 0, 1.94, .14, 3.6, C.nero);
    for (const a of [-1, 1]) for (const b of [-1.45, 1.45]) { B(a * .86, 0, b, .26, .66, .66, [16, 16, 18]); B(a * 1, .24, b, .02, .2, .2, C.bianco); }
    B(0, .56, 2.27, 1.7, .07, .05, TINTE.bianco, { em: .35 }); B(0, .6, -2.27, 1.7, .08, .05, TINTE.rosso, { em: .55 }); const p = P(0, -3); luce(p[0], p[1], 3, TINTE.rosso, .3); B(0, .3, 0, 1.96, .03, 3.4, scegli([TINTE.ciano, TINTE.rosa, TINTE.ambra]), { em: .3 });
    const L4 = Math.abs(k) > .7; muro(x - (L4 ? .95 : 2.25), z - (L4 ? 2.25 : .95), x + (L4 ? .95 : 2.25), z + (L4 ? 2.25 : .95), 0, 1.15);
  }
  function arredo() {
    const libera = (x, z, m = 2) => !NODI.some(n => Math.hypot(n.x - x, n.z - z) < 20) && quartiere(x, z) !== 'valle' && ![100, -6, -90].some(q => Math.abs(x - 60) < 9 && z < q + 5 && z > q - 21);
    VX.forEach(([c, w]) => { for (let z = 158, k = 0; z > -110; z -= 19, k++) { if (VZ.some(([q, u]) => Math.abs(q - z) < u / 2 + 1.5) || (c === 0 && z < 20) || c === 60) continue; const s = k % 2 ? 1 : -1; if (c === 0 && z > 138) continue; const t = scegli(PALETTE[quartiere(c, z)]); const x = c + s * (w / 2 + .7); box(x, .16, z, .16, 7, .16, C.ferro, { muro: true }); box(x - s * .75, 7, z, 1.6, .1, .1, C.ferro, { muro: false }); box(x - s * 1.5, 6.9, z, .8, .1, .34, TINTE[t], { em: 1, muro: false }); alone(x - s * 1.5, 6.86, z, 2.7, TINTE[t], .6); luce(x - s * 1.5, z, 11, TINTE[t], .95); fasciQ.push([x - s * 1.5, 6.86, z, 2.5, 6.8, TINTE[t]]); } });
    VZ.forEach(([c, w]) => { for (let x = -106, k = 0; x < 145; x += 21, k++) { if (VX.some(([q, u]) => Math.abs(q - x) < u / 2 + 2)) continue; const s = k % 2 ? 1 : -1, z = c + s * (w / 2 + .7), t = scegli(PALETTE[quartiere(x, c)]); box(x, .16, z, .16, 6.4, .16, C.ferro, { muro: true }); box(x, 6.4, z - s * .7, .1, .1, 1.5, C.ferro, { muro: false }); box(x, 6.3, z - s * 1.4, .34, .1, .8, TINTE[t], { em: 1, muro: false }); alone(x, 6.26, z - s * 1.4, 2.6, TINTE[t], .58); luce(x, z - s * 1.4, 10.5, TINTE[t], .9); fasciQ.push([x, 6.26, z - s * 1.4, 2.4, 6.2, TINTE[t]]); } });
    const CC = [[120, 30, 34], [36, 40, 48], [96, 100, 108], [30, 70, 86], [120, 92, 40], [60, 40, 84]];
    for (let k = 0; k < 46; k++) { const v = R() < .55, [c, w] = scegli(v ? VX : VZ), p = Rr(-100, 140), s = R() < .5 ? -1 : 1, x = v ? c + s * (w / 2 - 1.35) : p, z = v ? p : c + s * (w / 2 - 1.35); if (c === 60 && v) continue; if ((v ? VZ : VX).some(([q, u]) => Math.abs(q - p) < u / 2 + 4) || !libera(x, z) || (v && c === 0 && p < 22) || Math.hypot(x, z - 150) < 13) continue; if (scatole.some(b => b.y1 > .3 && b.y0 < 1.2 && x > b.x0 - 2.6 && x < b.x1 + 2.6 && z > b.z0 - 2.6 && z < b.z1 + 2.6)) continue; auto(x, z, (v ? 0 : Math.PI / 2) + (s > 0 ? Math.PI : 0) + Rr(-.05, .05), scegli(CC)); }
    // ribaltata in mezzo al viale: il primo riparo che incontri
    auto(3.6, 92, .5, CC[0]); auto(-4.2, 60, 1.9, CC[3]); for (const [x, z] of [[-3, 40], [3.4, 37]]) { box(x, 0, z, 3.4, 1.05, .6, [150, 130, 60]); box(x, .4, z - .32, 3.2, .3, .05, C.nero, { muro: false }); }
    // sui marciapiedi: cassonetti, distributori, cabine, idranti, sacchi
    palazzi.forEach(p => { if (p.q === 'valle') return; for (let k = 0; k < (hi ? 5 : 3); k++) { const lato = (R() * 4) | 0, nx = [0, 0, 1, -1][lato], nz = [1, -1, 0, 0][lato], u = Rr(-.42, .42), x = p.x + nx * (p.w / 2 + .65) + nz * u * p.w, z = p.z + nz * (p.d / 2 + .65) + nx * u * p.d, q = R(); if (!libera(x, z) || VX.some(([c, w]) => Math.abs(c - x) < w / 2 + .5) || VZ.some(([c, w]) => Math.abs(c - z) < w / 2 + .5)) continue;
      const w = nx ? .8 : 1.5, d = nx ? 1.5 : .8;
      if (q < .3) { box(x, .16, z, w, 1.15, d, scegli([[44, 74, 60], [70, 72, 78], [90, 60, 40]])); box(x, 1.31, z, w + .08, .1, d + .08, C.nero, { muro: false }); if (hi) for (let i = 0; i < 3; i++) box(x + Rr(-1.2, 1.2) * (nx ? .2 : 1), .16, z + Rr(-1.2, 1.2) * (nz ? .2 : 1), .5, .4, .45, [26, 27, 32], { muro: false, t: .6, ry: R() * 3 }); }
      else if (q < .5) { const c = scegli([TINTE.ciano, TINTE.rosa, TINTE.rosso, TINTE.verde]); box(x, .16, z, nx ? .8 : 1.05, 2, nx ? 1.05 : .8, C.scuro); box(x + nx * .41, .55, z + nz * .41, nx ? .03 : .85, 1.4, nx ? .85 : .03, c, { em: .42, muro: false }); luce(x + nx, z + nz, 4, c, .7); alone(x + nx * .5, 1.2, z + nz * .5, 1.5, c, .25); for (let i = 0; i < 4; i++) box(x + nx * .44, .7 + i * .3, z + nz * .44, nx ? .03 : .8, .03, nx ? .8 : .03, C.nero, { muro: false }); }
      else if (q < .62) { cil(x, .16, z, .15, .7, C.rosso, { n: 6 }); }
      else if (q < .8) for (let i = 0; i < 3; i++) box(x + (nx ? 0 : i * .7 - .7), .16, z + (nx ? i * .7 - .7 : 0), .6, Rr(.35, .8), .6, [96, 74, 54], { ry: R() });
    } });
    // i cavi e i ponticelli sopra il viale: il cielo tagliato a strisce
    for (let z = 118; z > 28; z -= 5.5) { if (VZ.some(([q, u]) => Math.abs(q - z) < u / 2 + 1)) continue; const y = Rr(7.5, 15); cavo([-10.2, y, z], [10.2, y + Rr(-2, 2), z + Rr(-4, 4)], Rr(.6, 2), C.nero, .03); if (R() < .5) { const n = 9, c = scegli([TINTE.rosa, TINTE.ambra, TINTE.ciano]); for (let i = 1; i < n; i++) { const t = i / n; box(-10.2 + 20.4 * t, y - .35 - Math.sin(t * Math.PI) * 1.2, z, .16, .22, .16, c, { em: .8, muro: false }); } } }
    for (const [z, y] of [[105, 10.5], [52, 13]]) { box(0, y, z, 21, .3, 2, C.ferro, { muro: true }); for (const k of [-1, 1]) { box(0, y + .3, z + k, 21, .06, .06, C.ferro, { muro: false }); box(0, y + 1.2, z + k, 21, .06, .06, C.ferro, { muro: false }); for (let i = -10; i <= 10; i += 2) asta([i, y + .3, z + k], [i + 1, y + 1.2, z + k], .03, C.ferro); } insegna(0, y - 1.1, z + 1.2, 0, 1, 8.4, 2.1, CELLE.o[z > 60 ? 14 : 1], z > 60 ? TINTE.ciano : TINTE.rosso); insegna(0, y - 1.1, z - 1.2, 0, -1, 8.4, 2.1, CELLE.o[10], TINTE.rosa); }
    // l'entrata della metro
    const mx = 11.5, mz = 99; box(mx, 2.9, mz, 3.4, .16, 4.6, C.nero, { muro: false }); for (const k of [-1, 1]) box(mx + k * 1.6, .16, mz, .12, 2.7, 4.4, [60, 80, 92]); box(mx, .16, mz - 2.2, 3.2, 2.7, .2, C.nero); box(mx, .2, mz + .3, 2.8, .04, 3.6, TINTE.ciano, { em: .3, muro: false }); insegna(mx - 1.8, 3.7, mz + 2, 0, 1, 1.1, 4.4 * .5, CELLE.v[15], TINTE.ciano); insegna(mx, 3.5, mz + 2.4, 0, 1, 3, .75, CELLE.o[9], TINTE.ciano); luce(mx, mz, 7, TINTE.ciano, 1);
  }
  // gli sfiati nei tombini
  for (let k = 0; k < (hi ? 30 : 14); k++) { const v = R() < .6, [c] = scegli(v ? VX : VZ), p = Rr(-100, 135); vapore.push(v ? [c + Rr(-3, 3), .05, p] : [p, .05, c + Rr(-2, 2)]); }

  /* ---------------- l'orizzonte: torri lontane, oltre il muro e oltre il canale ---------------- */
  function orizzonte() {
    // il muro della citta': dove il mondo finisce, i palazzi non lasciano passare
    for (const [x0, z0, x1, z1] of [[-150, 164, -9, 168], [9, 164, 150, 168], [149, -170, 153, 168], [-150, -168, 150, -164]]) muro(x0, z0, x1, z1, 0, 90, 'palazzo');
    const f = [92, 94, 102]; for (const [cc, w] of VX) { if (cc !== 0) box(cc, 0, 166, w + 2, 12, 1.4, f, { muro: false }); if (cc !== 0) box(cc, 0, -166, w + 2, 12, 1.4, f, { muro: false }); } for (const [cc, w] of VZ) box(151, 0, cc, 1.4, 12, w + 2, f, { muro: false }); box(0, 9, 166, 17, 6, 1.4, f, { muro: false });
    const n = hi ? 120 : 76; for (let k = 0; k < n; k++) { const a = k / n * 6.283, r = Rr(205, 380), x = Math.cos(a) * r * 1.05, z = Math.sin(a) * r * 1.08; if (z < -170 && Math.abs(x) < 60) continue; const w = Rr(16, 38), h = Rr(40, 105) + (r > 280 ? Rr(0, 90) : 0), t = TINTE[scegli(['ciano', 'rosa', 'ambra', 'rosso', 'blu', 'viola'])]; corpoLontano(x, z, w, Rr(16, 34), -2, h, scegli([1, 1, 2, 0]), t, scegli(BASI)); if (R() < .6) alone(x, h, z, 4, TINTE.rosso, .7); if (R() < .3) insegna(x * (1 - w * .6 / r), h * .7, z * (1 - w * .6 / r), -Math.sign(x) * (Math.abs(x) > Math.abs(z) ? 1 : 0), -Math.sign(z) * (Math.abs(x) > Math.abs(z) ? 0 : 1), 9, 36 * Math.min(1, h / 80), scegli(CELLE.v), t, .6); }
  }

  /* ================= si chiudono i sacchi ================= */
  const mesh = [];
  const geo = (S, att) => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(S.p, 3)); if (S.n && S.n.length) { const n = new Int8Array(S.n.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(S.n[i] * 127); G.setAttribute('normal', new T.BufferAttribute(n, 3, true)); } for (const k in att) G.setAttribute(k, att[k]); G.setIndex(S.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(S.i, 1) : new T.Uint16BufferAttribute(S.i, 1)); G.computeBoundingSphere(); return G; };
  const u8 = (a, n) => { const o = new Uint8Array(a.length); for (let i = 0; i < o.length; i++) o[i] = Math.max(0, Math.min(255, a[i])); return new T.BufferAttribute(o, n, true); };
  const metti = (G, m, riflette = true, ord = 0) => { const q = new T.Mesh(G, m); q.matrixAutoUpdate = false; q.raycast = () => { }; q.renderOrder = ord; if (riflette) q.layers.enable(1); g.add(q); mesh.push(q); return q; };
  for (const S of sacchi.values()) metti(S.tipo === 'facciata' ? geo(S, { aU: new T.Float32BufferAttribute(S.u, 2), aS: new T.Float32BufferAttribute(S.s, 4), aA: u8(S.a, 3), aB: u8(S.c, 3) }) : geo(S, { aC: u8(S.c, 4) }), S.tipo === 'facciata' ? L.facciata : L.pezzi);
  await respiro();
  const terra = metti(geo(SU, { aU: new T.Float32BufferAttribute(SU.u, 2), aS: new T.Float32BufferAttribute(SU.s, 4) }), L.strada, false, 1);
  { const S = { p: [], n: [], i: [] }, u = [], c = [], f = []; for (const q of insegneQ) { const i = S.p.length / 3; q.p.forEach((p, k) => { S.p.push(...p); S.n.push(...q.n); u.push(k === 0 || k === 3 ? q.uv[0] : q.uv[2], k < 2 ? q.uv[1] : q.uv[3]); c.push(q.col[0], q.col[1], q.col[2], q.forza * 255); f.push(q.f, q.carta); }); S.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } metti(geo(S, { aU: new T.Float32BufferAttribute(u, 2), aC: u8(c, 4), aF: new T.Float32BufferAttribute(f, 2) }), L.insegna); }
  { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const p = [], c = []; for (const a of aloni) { p.push(a[0], a[1], a[2], a[3]); c.push(a[4] * a[4], a[5] * a[5], a[6] * a[6], a[7]); } G.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(p), 4)); G.setAttribute('aC', new T.InstancedBufferAttribute(new Float32Array(c), 4)); G.instanceCount = aloni.length; const m = metti(G, L.alone, true, 6); m.frustumCulled = false; }
  { const S = { p: [], n: [], i: [] }, c = [], n = hi ? 12 : 8; for (const [x, y, z, r, h, col] of fasciQ) for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, i = S.p.length / 3; for (const [q, rr, yy, al] of [[a, r, y - h, 0], [b, r, y - h, 0], [b, .2, y, 1], [a, .2, y, 1]]) { S.p.push(x + Math.cos(q) * rr, yy, z + Math.sin(q) * rr); S.n.push(Math.cos(q), 0, Math.sin(q)); c.push(col[0], col[1], col[2], al * 255); } S.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } metti(geo(S, { aC: u8(c, 4) }), L.fascio, false, 5); }
  function fascioLuce(x, y, z, x2, z2, r, col) { fasciQ.push([(x + x2) / 2, y, (z + z2) / 2, r, y - .2, col]); }
  { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const p = []; vapore.forEach(v => { for (let k = 0; k < (hi ? 6 : 4); k++) p.push(v[0], v[1], v[2], k / (hi ? 6 : 4) + (v[0] * 7.7 % 1 + 1) % 1); }); G.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(p), 4)); G.instanceCount = p.length / 4; const m = metti(G, L.vapore, false, 7); m.frustumCulled = false; }

  /* ================= la mappa della luce ================= */
  const PX = hi ? 640 : 400, PZ = Math.round(PX * MAPPA.d / MAPPA.w), k = PX / MAPPA.w, tela = () => { const c = document.createElement('canvas'); c.width = PX; c.height = PZ; return c; };
  const cA = tela(), fA = cA.getContext('2d', { willReadFrequently: true }); fA.fillStyle = '#000'; fA.fillRect(0, 0, PX, PZ); fA.globalCompositeOperation = 'lighter';
  for (const [x, z, r, col, q] of luci) { const X = (x - MAPPA.x) * k, Z = (z - MAPPA.z) * k, r2 = r * k; if (X < -r2 || Z < -r2 || X > PX + r2 || Z > PZ + r2) continue; const gr = fA.createRadialGradient(X, Z, 0, X, Z, r2), c = `${col[0]},${col[1]},${col[2]}`; for (const [s, a] of [[0, .62], [.18, .46], [.42, .19], [.7, .055], [1, 0]]) gr.addColorStop(s, `rgba(${c},${a * q})`); fA.fillStyle = gr; fA.fillRect(X - r2, Z - r2, r2 * 2, r2 * 2); }
  // l'ombra di contatto: i palazzi e le cose scuriscono la strada attorno
  const cB = tela(), fB = cB.getContext('2d', { willReadFrequently: true }); fB.fillStyle = '#fff'; fB.fillRect(0, 0, PX, PZ); fB.fillStyle = '#000'; for (const b of scatole) if (b.tipo !== 'suolo' && b.y0 < 2 && b.y1 > .5) fB.fillRect((b.x0 - MAPPA.x) * k, (b.z0 - MAPPA.z) * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); fB.fillStyle = 'rgba(0,0,0,.4)'; for (const b of scatole) if (b.y0 > 5 && b.y0 < 12 && b.y1 - b.y0 < 2) fB.fillRect((b.x0 - MAPPA.x) * k, (b.z0 - MAPPA.z) * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k);
  const sf = document.createElement('canvas'); sf.width = PX >> 1; sf.height = PZ >> 1; const fs = sf.getContext('2d'); fs.drawImage(cB, 0, 0, sf.width, sf.height); fB.globalAlpha = .75; fB.drawImage(sf, 0, 0, PX, PZ); const sf2 = document.createElement('canvas'); sf2.width = PX >> 3; sf2.height = PZ >> 3; const f2 = sf2.getContext('2d'); f2.imageSmoothingQuality = 'high'; f2.drawImage(sf, 0, 0, sf2.width, sf2.height); fB.globalAlpha = .45; fB.imageSmoothingQuality = 'high'; fB.drawImage(sf2, 0, 0, PX, PZ);
  const dA = fA.getImageData(0, 0, PX, PZ).data, dB = fB.getImageData(0, 0, PX, PZ).data, dati = new Uint8Array(PX * PZ * 4);
  for (let i = 0; i < dati.length; i += 4) { for (let j = 0; j < 3; j++) { const q = dA[i + j] / 255; dati[i + j] = 255 * q * (.35 + .65 * q); } dati[i + 3] = dB[i]; }
  const tex = new T.DataTexture(dati, PX, PZ); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true; L.U.uLuce.value = tex;
  const luceA = (x, z, out) => { const i = Math.max(0, Math.min(PX - 1, (x - MAPPA.x) * k | 0)), j = Math.max(0, Math.min(PZ - 1, (z - MAPPA.z) * k | 0)), o = (j * PX + i) * 4; return out.setRGB(dati[o] / 255, dati[o + 1] / 255, dati[o + 2] / 255); };

  /* ================= domande agli ostacoli ================= */
  /* il terreno sotto un punto: la cosa piu' alta su cui si puo' stare, senza salire piu' di `passo` */
  function altezza(x, z, y, passo = .55, r = .24) { let h = 0; const c = cella(x, z); if (c) for (const b of c) if (b.y1 <= y + passo && b.y1 > h && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) h = b.y1; if (x < -137.2) h = Math.max(h, -.4); return h; }
  let giro = 0;
  function ostacolo(x, z, y, alto = 1.7, r = .34, passo = .55) {
    if (x < CONFINI.x0 + r || x > CONFINI.x1 - r || z < CONFINI.z0 + r || z > CONFINI.z1 - r) return MURO;
    const i0 = Math.floor((x - r - MAPPA.x) / LATO), i1 = Math.floor((x + r - MAPPA.x) / LATO), j0 = Math.floor((z - r - MAPPA.z) / LATO), j1 = Math.floor((z + r - MAPPA.z) / LATO);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = griglia[j * GX + i]; if (c) for (const b of c) if (b.y1 > y + passo && b.y0 < y + alto && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return b; }
    return null;
  }
  const MURO = { x0: -1e3, x1: 1e3, z0: -1e3, z1: 1e3, y0: -9, y1: 1e3, tipo: 'palazzo' };
  /* un raggio contro le scatole: cammina cella per cella. Ritorna la distanza (o max) e la normale in RN */
  const RN = new T.Vector3();
  function raggio(ox, oy, oz, dx, dy, dz, max) {
    let best = max; RN.set(0, 1, 0); giro++;
    if (dy < -1e-5) { const t = -oy / dy; if (t < best) { best = t; } }
    let i = Math.floor((ox - MAPPA.x) / LATO), j = Math.floor((oz - MAPPA.z) / LATO); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tdx = Math.abs(LATO / (dx || 1e-9)), tdz = Math.abs(LATO / (dz || 1e-9));
    let tx = ((i + (dx > 0 ? 1 : 0)) * LATO + MAPPA.x - ox) / (dx || 1e-9), tz = ((j + (dz > 0 ? 1 : 0)) * LATO + MAPPA.z - oz) / (dz || 1e-9), t0 = 0;
    for (let n = 0; n < 90 && t0 < best; n++) {
      if (i >= 0 && j >= 0 && i < GX && j < GZ) for (const b of griglia[j * GX + i]) {
        if (b.m === giro) continue; b.m = giro;
        let a = 0, e = best, asse = -1, seg = 0;
        const t1 = (b.x0 - ox) / dx, t2 = (b.x1 - ox) / dx, lo = Math.min(t1, t2), hiX = Math.max(t1, t2); if (dx === 0) { if (ox < b.x0 || ox > b.x1) continue; } else { if (lo > a) { a = lo; asse = 0; seg = -si; } e = Math.min(e, hiX); if (a > e) continue; }
        const y1 = (b.y0 - oy) / dy, y2 = (b.y1 - oy) / dy, ly = Math.min(y1, y2); if (dy === 0) { if (oy < b.y0 || oy > b.y1) continue; } else { if (ly > a) { a = ly; asse = 1; seg = dy > 0 ? -1 : 1; } e = Math.min(e, Math.max(y1, y2)); if (a > e) continue; }
        const z1 = (b.z0 - oz) / dz, z2 = (b.z1 - oz) / dz, lz = Math.min(z1, z2); if (dz === 0) { if (oz < b.z0 || oz > b.z1) continue; } else { if (lz > a) { a = lz; asse = 2; seg = -sj; } e = Math.min(e, Math.max(z1, z2)); if (a > e) continue; }
        if (asse >= 0 && a < best) { best = a; RN.set(asse === 0 ? seg : 0, asse === 1 ? seg : 0, asse === 2 ? seg : 0); }
      }
      if (tx < tz) { t0 = tx; tx += tdx; i += si; } else { t0 = tz; tz += tdz; j += sj; }
    }
    return best;
  }
  const vede = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4; return raggio(a.x, a.y, a.z, dx / d, dy / d, dz / d, d) >= d - .05; };

  /* ================= la strada per i nemici: un campo di frecce che scende verso di te ================= */
  const NL = 2, NX = MAPPA.w / NL, NZ = MAPPA.d / NL, chiuso = new Uint8Array(NX * NZ), dist = new Uint16Array(NX * NZ), coda = new Int32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = MAPPA.x + (i + .5) * NL, z = MAPPA.z + (j + .5) * NL; chiuso[j * NX + i] = x < -136 || ostacolo(x, z, .16, 1.7, .62, .7) ? 1 : 0; }
  function campo(x, z, raggioMax = 60) {
    dist.fill(65535); let i = Math.floor((x - MAPPA.x) / NL), j = Math.floor((z - MAPPA.z) / NL), a = 0, b = 0; i = Math.max(1, Math.min(NX - 2, i)); j = Math.max(1, Math.min(NZ - 2, j));
    if (chiuso[j * NX + i]) { let ok = false; for (let r = 1; r < 12 && !ok; r++) for (let q = -r; q <= r && !ok; q++) for (let w = -r; w <= r && !ok; w++) { if (Math.max(Math.abs(q), Math.abs(w)) !== r) continue; const I = i + q, J = j + w; if (I > 0 && J > 0 && I < NX && J < NZ && !chiuso[J * NX + I]) { dist[J * NX + I] = 0; coda[b++] = J * NX + I; if (b > 5) ok = true; } } }
    else { dist[j * NX + i] = 0; coda[b++] = j * NX + i; }
    while (a < b) { const c = coda[a++], d = dist[c] + 1; if (d > raggioMax) break; const ci = c % NX; if (ci > 0 && !chiuso[c - 1] && dist[c - 1] > d) { dist[c - 1] = d; coda[b++] = c - 1; } if (ci < NX - 1 && !chiuso[c + 1] && dist[c + 1] > d) { dist[c + 1] = d; coda[b++] = c + 1; } if (c >= NX && !chiuso[c - NX] && dist[c - NX] > d) { dist[c - NX] = d; coda[b++] = c - NX; } if (c < NX * (NZ - 1) && !chiuso[c + NX] && dist[c + NX] > d) { dist[c + NX] = d; coda[b++] = c + NX; } }
  }
  function freccia(x, z, out) {   // la cella vicina piu' bassa, in otto direzioni
    const i = Math.floor((x - MAPPA.x) / NL), j = Math.floor((z - MAPPA.z) / NL); let best = dist[j * NX + i] ?? 65535, bi = 0, bj = 0; const qui = best;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue; const d = dist[J * NX + I]; if (d >= best) continue; if (a && b && (chiuso[j * NX + I] || chiuso[J * NX + i])) continue; best = d; bi = a; bj = b; }
    if (!bi && !bj) { out.x = out.z = 0; return qui; }
    const tx = MAPPA.x + (i + bi + .5) * NL - x, tz = MAPPA.z + (j + bj + .5) * NL - z, l = Math.hypot(tx, tz) || 1; out.x = tx / l; out.z = tz / l; return qui;
  }
  const aperto = (x, z) => { const i = Math.floor((x - MAPPA.x) / NL), j = Math.floor((z - MAPPA.z) / NL); return i > 0 && j > 0 && i < NX && j < NZ && !chiuso[j * NX + i]; };
  const passi = (x, z) => dist[Math.floor((z - MAPPA.z) / NL) * NX + Math.floor((x - MAPPA.x) / NL)] ?? 65535;

  return { mesh, terra, muro, scatole, palazzi, agganci, casse, porte, VX, VZ, isolati: { xs, zs }, altezza, ostacolo, raggio, RN, vede, luceA, campo, freccia, aperto, passi, TINTE };
}
const vapore = [];
