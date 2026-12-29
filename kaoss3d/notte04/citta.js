/* =========================================================
   NOTTE 04 · LA CITTA'
   La citta' dopo la bomba: palazzi spezzati, edera, accampamenti.
   Tutto procedurale, niente modelli da scaricare. Si costruisce a
   ISOLATI: subito quelli attorno al bunker, gli altri un po' alla
   volta mentre si cammina (pochi millesimi a fotogramma). Ogni isolato
   e' un gruppo di pezzi suo: fuori vista non si disegna, e le cose
   piccole si disegnano solo da vicino. Da qui escono anche:
   · gli ostacoli (scatole in una griglia: per camminare, sparare e
     far girare i nemici, senza raycast sulla geometria);
   · la mappa della luce (il neon visto dall'alto);
   · gli agganci per il gancio, le casse nascoste, i lampioni.
   Nord = -z (la torre e l'occhio), sud = +z (il bunker).
   ========================================================= */
import * as T from 'three';
import { MAPPA } from './luce.js?v=9';
import { CELLE, uvCella } from './insegne.js?v=3';

export const CONFINI = { x0: -149, x1: 149, z0: -164, z1: 164 };
const VX = [[-118, 10], [-62, 9], [0, 15], [60, 10], [116, 10]], VZ = [[126, 10], [76, 8], [22, 9], [-58, 10], [-112, 10]];
/* i cinque ripetitori: x, z, raggio del contagio, quota */
export const NODI = [
  { id: 'piazza', nome: 'PIAZZA DEL GIUDIZIO', x: 0, z: -18, r: 62, y: 0.6, col: [0.25, 1.25, 1.35] },
  { id: 'mercato', nome: 'IL MERCATO', x: 88, z: 50, r: 46, y: 0.16, col: [1.4, 0.62, 0.18] },
  { id: 'neon', nome: 'QUARTIERE NEON', x: -90, z: 49, r: 46, y: 0.16, col: [1.5, 0.22, 0.14] },
  { id: 'chiesa', nome: 'LA CHIESA APERTA', x: -90, z: -86, r: 48, y: 0.16, col: [0.7, 1.25, 0.95] },
  { id: 'ossa', nome: 'LA VIA DELLE OSSA', x: 88, z: -86, r: 48, y: 0.16, col: [1.35, 1.05, 0.25] }
];
export const BUNKER = { x: 0, z: 152 };
export const VALLE = { x: 0, z: -142 };

const C = { cemento: [134, 127, 117], scuro: [82, 77, 72], ferro: [78, 75, 73], ruggine: [128, 72, 46], rame: [70, 104, 96], osso: [196, 186, 160], legno: [112, 82, 58], tela: [126, 120, 88], telo: [70, 104, 116], mattone: [132, 72, 54], nero: [22, 23, 27], bianco: [190, 192, 196], rosso: [150, 34, 28] };
/* poche tinte, le stesse dei disegni: ambra, osso, petrolio e rosso sangue. Niente rosa, niente viola */
const TINTE_FUORI = { ambra: [255, 170, 82], ciano: [64, 196, 188], rosa: [255, 58, 42], viola: [226, 60, 40], rosso: [255, 50, 36], verde: [128, 214, 150], giallo: [255, 200, 104], bianco: [240, 230, 208], blu: [58, 138, 150] };
const BASI_FUORI = [[126, 112, 94], [118, 92, 78], [96, 106, 100], [112, 108, 102], [128, 112, 92], [92, 98, 100], [122, 82, 66], [118, 108, 98]];
const TINTE_PIAZZA = { ...TINTE_FUORI, ambra: [255, 176, 84], ciano: [84, 226, 255], rosso: [255, 70, 52], verde: [120, 255, 172], giallo: [255, 226, 96], bianco: [226, 236, 255], blu: [82, 130, 255] };
const BASI_PIAZZA = [[176, 148, 112], [166, 122, 98], [140, 148, 126], [150, 146, 138], [184, 162, 128], [128, 132, 136], [158, 108, 84], [172, 158, 140]];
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
export const NOMI = { valle: 'EDWARD INDUSTRIES', cortile: 'CORTILE DELL\'HOTEL', canale: 'IL BELVEDERE', piazza: 'PIAZZA DEL GIUDIZIO', mercato: 'IL MERCATO', neon: 'QUARTIERE NEON', chiesa: 'LA CHIESA APERTA', ossa: 'LA VIA DELLE OSSA', viale: 'VIA DEI MANIFESTI', citta: 'CITTÀ BASSA' };

/* opt.fetta: costruisce solo certi isolati e basta (la usava il corridoio del bunker, tolto); opt.dentro: con gli stessi attrezzi ci si aggiunge altro.
   opt.scena(attrezzi): niente citta', solo quello che costruisce lei (la piazza del sito: kaoss3d/piazza.js) */
export async function creaCitta(g, L, hi, respiro0 = async () => { }, opt = {}) {
  const TINTE = scena ? TINTE_PIAZZA : TINTE_FUORI, BASI = scena ? BASI_PIAZZA : BASI_FUORI;
  /* si lavora a pezzetti: all'inizio svelti, poi (mentre si gioca) solo qualche millesimo a fotogramma */
  let tR = performance.now(), piano = false; const respiro = async () => { const ora = performance.now(); if (ora - tR < (piano ? 5 : 24)) return; if (piano) await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); else await respiro0(); tR = performance.now(); };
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

  /* ================= la geometria: un sacco per tipo, si svuota a ogni isolato ================= */
  let sacchi = new Map();
  const sacco = tipo => { let S = sacchi.get(tipo); if (!S) sacchi.set(tipo, S = { tipo, p: [], n: [], c: [], u: [], s: [], a: [], i: [] }); return S; };
  let luci = [], insegneQ = [], piante = [];
  const luce = (x, z, r, col, k = 1) => luci.push([x, z, r, col, k]);
  /* aloni, fuochi e vapori: un disegno solo per tutta la citta', che si allunga man mano */
  const serie = (max, nomi, m, ord, rif) => { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const at = nomi.map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); G.setAttribute(k, a); return a; }); G.instanceCount = 0; const q = new T.Mesh(G, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.raycast = () => { }; q.renderOrder = ord; if (rif) q.layers.enable(1); g.add(q); let n = 0; return { m: q, metti(...v) { if (n >= max) return; v.forEach((w, k) => at[k].array.set(w, n * 4)); n++; }, invia() { if (G.instanceCount === n) return; G.instanceCount = n; for (const a of at) a.needsUpdate = true; } }; };
  const sAloni = serie(2600, ['aP', 'aC'], L.alone, 6, true), sFuoco = serie(90, ['aP'], L.fuoco, 7, true), sVap = serie(hi ? 700 : 380, ['aP'], L.vapore, 7, false);
  const ALO = [], alone = (x, y, z, r, col, k = 1) => (r < 8 && k > .3 && ALO.push({ x, y, z, r, k, c: col }), 0) || sAloni.metti([x, y, z, r], [(col[0] / 255) ** 2, (col[1] / 255) ** 2, (col[2] / 255) ** 2, k]);
  const vapore = { push(v) { const n = hi ? 5 : 3; for (let k = 0; k < n; k++) sVap.metti([v[0], v[1], v[2], k / n + (Math.abs(v[0]) * 7.7) % 1]); } };
  const fiamma = (x, y, z, s) => { sFuoco.metti([x, y, z, s]); alone(x, y + s * .6, z, s * 3.4, [255, 140, 50], .55); luce(x, z, 5 + s * 7, [255, 130, 44], 1); };
  const fasciQ = { push() { } };

  const vA = new T.Vector3(), vB = new T.Vector3(), vN = new T.Vector3();
  function quad(S, a, b, c, d, col, em = 0) {   // antiorario visto da fuori
    const i = S.p.length / 3; vA.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); vB.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); vN.crossVectors(vA, vB).normalize();
    for (const q of [a, b, c, d]) { S.p.push(q[0], q[1], q[2]); S.n.push(vN.x, vN.y, vN.z); S.c.push(col[0], col[1], col[2], em * 255); }
    S.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /* una scatola: centro x,z · base y · misure · colore · em (0..1 luce propria) · ry */
  function box(x, y, z, w, h, d, col, o = {}) {
    const S = o.S || sacco(o.min ? 'minuti' : 'pezzi'), c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), cx = Math.cos(o.rx || 0), sx = Math.sin(o.rx || 0), cz = Math.cos(o.rz || 0), sz = Math.sin(o.rz || 0), t = o.t ?? 1;   // t: rastremata in alto
    const P = (i, j, k) => { const u = j ? t : 1; let X = i * w / 2 * u, Yq = (j - .5) * h, Z = k * d / 2 * u, q; q = X * cz - Yq * sz; Yq = X * sz + Yq * cz; X = q; q = Yq * cx - Z * sx; Z = Yq * sx + Z * cx; Yq = q; return [x + X * c + Z * s, y + h / 2 + Yq, z - X * s + Z * c]; };
    const e = o.em || 0, A = P(-1, 0, 1), B = P(1, 0, 1), C1 = P(1, 1, 1), D = P(-1, 1, 1), E = P(-1, 0, -1), F = P(1, 0, -1), G = P(1, 1, -1), H = P(-1, 1, -1);
    quad(S, A, B, C1, D, col, e); quad(S, F, E, H, G, col, e); quad(S, B, F, G, C1, col, e); quad(S, E, A, D, H, col, e); quad(S, D, C1, G, H, col, e); if (!o.senzaSotto && y > .3) quad(S, E, F, B, A, col, e);
    if (o.muro !== false && !o.rx && !o.rz) { const ac = Math.abs(c), as = Math.abs(s), W = (w * ac + d * as) / 2, D2 = (w * as + d * ac) / 2; if (o.muro || (w > .25 && d > .25 && h > .3) || (h > .8 && w * d > .05)) muro(x - W, z - D2, x + W, z + D2, y, y + h, o.tipo); }
  }
  function cil(x, y, z, r, h, col, o = {}) {
    const S = sacco(o.min ? 'minuti' : 'pezzi'), n = o.n || 8, r2 = o.r2 ?? r, e = o.em || 0;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; quad(S, [x + Math.cos(b) * r, y, z + Math.sin(b) * r], [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(a) * r2, y + h, z + Math.sin(a) * r2], [x + Math.cos(b) * r2, y + h, z + Math.sin(b) * r2], col, e); if (r2 > .02) quad(S, [x, y + h, z], [x, y + h, z], [x + Math.cos(b) * r2, y + h, z + Math.sin(b) * r2], [x + Math.cos(a) * r2, y + h, z + Math.sin(a) * r2], col, e); }
    if (o.muro !== false) muro(x - r * .9, z - r * .9, x + r * .9, z + r * .9, y, y + h, o.tipo);
  }
  // un tratto fra due punti (cavi, tubi, ossa, tiranti)
  function asta(a, b, r, col, em = 0, r2 = r, min = r < .055) {
    const S = sacco(min ? 'minuti' : 'pezzi'), d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > .9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), s = new T.Vector3().crossVectors(d, u).normalize(), t = new T.Vector3().crossVectors(s, d), q = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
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
  const palazzi = [], agganci = [], casse = [], porte = [], presse = [];
  function parete(S, x0, z0, x1, z1, y0, H, seed, stile, acc, base, v0 = 0) {
    const W = Math.hypot(x1 - x0, z1 - z0), i = S.p.length / 3, nx = -(z1 - z0) / W, nz = (x1 - x0) / W;
    [[x0, y0, z0, 0, v0], [x1, y0, z1, W, v0], [x1, y0 + H, z1, W, v0 + H], [x0, y0 + H, z0, 0, v0 + H]].forEach(q => { S.p.push(q[0], q[1], q[2]); S.n.push(nx, 0, nz); S.u.push(q[3], q[4]); S.s.push(seed, stile, W, v0 + H); S.a.push(...acc); S.c.push(...base); });
    S.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /* il corpo: quattro facce. sez = quali facce sono tagliate (si vedono le stanze): [sud, est, nord, ovest] */
  function corpoPalazzo(x, z, w, d, y, H, seed, stile, acc, base, sez = [0, 0, 0, 0], senzaTetto = false) {
    const S = sacco('facciata'), a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, st = k => sez[k] ? 5 : stile;
    parete(S, a, e, b, e, y, H, seed, st(0), acc, base, y); parete(S, b, e, b, c, y, H, seed + .13, st(1), acc, base, y); parete(S, b, c, a, c, y, H, seed + .29, st(2), acc, base, y); parete(S, a, c, a, e, y, H, seed + .41, st(3), acc, base, y);
    if (!senzaTetto) quad(sacco('pezzi'), [a, y + H, e], [b, y + H, e], [b, y + H, c], [a, y + H, c], [112, 104, 94]);
    muro(a, c, b, e, y, y + H, 'palazzo');
  }
  /* il palazzo: una fila di fette alte diverse. Dove una fetta e' crollata quella accanto resta aperta, con le stanze in vista;
     in cima i pilastri coi ferri fuori. o.intero: tutto in piedi · o.porta: su quella faccia (0 sud, 1 nord, 2 est, 3 ovest) c'e' una porta vera, si lascia sgombra */
  function palazzo(x, z, w, d, H, o = {}) {
    const q = quartiere(x, z), seed = R(), stile = o.stile ?? scegli(H > 44 ? [1, 0, 2] : [0, 0, 1, 2, 3, 0]), acc = TINTE[o.tinta || scegli(PALETTE[q])], base = scegli(BASI);
    H = Math.round(H / 3.3) * 3.3 + 4.4 + 1.2; const lungo = w >= d, L0 = lungo ? w : d, n = o.intero || L0 < 11 ? 1 : L0 > 19 ? 3 : 2, y0 = .16;
    const tagli = [0]; for (let i = 1; i < n; i++) tagli.push(i / n + Rr(-.07, .07)); tagli.push(1); const sano = (R() * n) | 0;
    const fette = tagli.slice(1).map((t, i) => { const a = tagli[i], L1 = (t - a) * L0, c = ((a + t) / 2 - .5) * L0, giu = i === sano ? 0 : Math.min(Math.floor((H - 9) / 3.3), 1 + (R() * R() * 9 | 0)); return { x: x + (lungo ? c : 0), z: z + (lungo ? 0 : c), w: lungo ? L1 : w, d: lungo ? d : L1, h: H - Math.max(0, giu) * 3.3 }; });
    fette.forEach((f, i) => {
      const pr = fette[i - 1], su = fette[i + 1], bassi = [pr && pr.h < f.h ? pr.h : f.h, su && su.h < f.h ? su.h : f.h], min = Math.min(...bassi);
      // sotto la quota del vicino e' facciata; sopra, i lati verso il vicino crollato sono sezione
      if (min < f.h - .1) { const h1 = Math.floor((min - 5.6) / 3.3) * 3.3 + 5.6; corpoPalazzo(f.x, f.z, f.w, f.d, y0, h1, seed + i * .017, stile, acc, base, undefined, true); const sz = lungo ? [0, bassi[1] < f.h ? 1 : 0, 0, bassi[0] < f.h ? 1 : 0] : [bassi[1] < f.h ? 1 : 0, 0, bassi[0] < f.h ? 1 : 0, 0]; corpoPalazzo(f.x, f.z, f.w, f.d, y0 + h1, f.h - h1, seed + i * .017, stile, acc, base, sz); }
      else corpoPalazzo(f.x, f.z, f.w, f.d, y0, f.h, seed + i * .017, stile, acc, base);
      f.top = y0 + f.h; if (f.h < H - .1 || (!o.intero && R() < .3)) corona(f, base); else tetto(f, base, i, o);
    });
    const alto = fette[sano], P = { x, z, w, d, H: alto.top, q, acc, seed, fette }; palazzi.push(P);
    if (alto.h > 36) alone(alto.x, alto.top + 1, alto.z, 1.5, TINTE.rosso, .4);
    // le facce: rilievi, balconi, tubi, tende, insegne
    const facce = [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]];
    facce.forEach(([nx, nz, W], k) => {
      const fx = x + nx * w / 2, fz = z + nz * d / 2, strada = o.facce ? o.facce[k] : versoStrada(fx, fz, nx, nz), P3 = (u, y, s = 0) => [fx + nz * u + nx * s, y, fz + nx * u + nz * s];
      const orizz = (u, y, W2, h, s, col, op = {}) => { const p = P3(u, y, s / 2); box(p[0], y, p[2], nx ? s : W2, h, nz ? s : W2, col, { muro: false, ...op }); };
      const alt = u => { const p = P3(u, 0, -1); let h = 0; for (const f of fette) if (p[0] > f.x - f.w / 2 && p[0] < f.x + f.w / 2 && p[2] > f.z - f.d / 2 && p[2] < f.z + f.d / 2) h = f.h; return h; };
      const pie = base.map(q2 => q2 * .8), nf = Math.max(1, Math.round(W / 5.2));
      orizz(0, 4.3, W + .3, .36, .42, pie);                                                        // la fascia sopra i negozi
      if (!strada) { if (hi && R() < .7) for (let i = 0; i < 3; i++) { const u = Rr(-.4, .4) * W; if (alt(u) > 12) orizz(u, 5 + 3.3 * (R() * 3 | 0), 1, .7, .45, C.ruggine, { min: 1 }); } if (R() < .5) macerie(...[P3(Rr(-.3, .3) * W, 0, 1.4)].flatMap(p => [p[0], p[2]]), 1.5, .8, 0, .16); return; }
      for (let i = 0; i <= nf; i++) orizz(-W / 2 + W / nf * i, .16, .5, 4.2, .28, pie);              // i pilastri
      for (let i = 0; i < nf; i++) { const u = -W / 2 + W / nf * (i + .5), p = P3(u, 0, 1.8); if (R() < .2) luce(p[0], p[2], 6.5, TINTE.ambra, .7);
        if (R() < .34 && !(o.porta === k && i === nf >> 1)) { const c2 = scegli([[140, 52, 40], [74, 104, 104], [168, 128, 70], [120, 118, 92]]), a = P3(u, 3.5, .8), st = R() < .4 ? .55 : .22; box(a[0], 3.4 - (st > .3 ? .3 : 0), a[2], nx ? 1.7 : W / nf * .82, .07, nz ? 1.7 : W / nf * .82, c2, { muro: false, rx: nz * st, rz: -nx * st }); } }
      for (let y = 4.4 + 3.3 * 2; y < Math.min(H - 3, 40); y += 3.3 * (stile === 1 ? 6 : 3)) { const seg = Math.max(2, Math.round(W / 6)); for (let i = 0; i < seg; i++) { const u = -W / 2 + W / seg * (i + .5); if (alt(u) > y + 1 && R() < .82) orizz(u, y, W / seg + .02, .24, .26, pie); } }
      // i balconi: ringhiera, panni, piante; qualcuno pende
      const nb = W > 9 ? 2 : 1; for (let b = 0; b < nb; b++) { if (R() > .72) continue; const col = (b - (nb - 1) / 2) * W * .46 + Rr(-1, 1); for (let y = 7.7; y < Math.min(alt(col) - 3, 26); y += 3.3) { if (R() < .16) continue; const rotto = R() < .12; orizz(col, y, 2.9, .16, 1.2, C.cemento, rotto ? { rx: nz * .4, rz: -nx * .4 } : {}); if (rotto) continue; orizz(col, y + .98, 2.9, .05, .05, C.ferro); const p = P3(col, 0, 1.15); box(p[0], y + .98, p[2], nx ? .05 : 2.9, .05, nz ? .05 : 2.9, C.ruggine, { muro: false }); for (let i = -4; i <= 4; i++) { const e = P3(col + i * .35, 0, 1.15); box(e[0], y + .16, e[2], .03, .84, .03, C.ruggine, { muro: false, min: 1 }); }
        const t = R(); if (t < .3) { const e = P3(col + Rr(-.8, .8), 0, 1.2); piante.push([e[0], y + .5, e[2], 1.4 + R(), 3, R() * 6, .7, R()]); } else if (t < .55) for (let i = 0; i < 3; i++) { const e = P3(col - .9 + i * .8, 0, 1.2); box(e[0], y + .3, e[2], nx ? .03 : .6, .75, nz ? .03 : .6, scegli([[190, 178, 150], [150, 74, 56], [86, 110, 120], [170, 140, 80]]), { muro: false, min: 1 }); } } }
      for (let i = 0; i < (hi ? 6 : 3); i++) { const u = Rr(-.45, .45) * W, y = 5.2 + 3.3 * (R() * 5 | 0); if (alt(u) > y + 3) orizz(u, y, .95, .65, .5, scegli([C.bianco, C.ruggine]), { min: 1 }); }
      if (R() < .6) { const u = Rr(-.45, .45) * W; if (alt(u) > 10) { orizz(u, 4.6, .16, alt(u) - 6, .18, C.ruggine); orizz(u + .3, 4.6, .1, alt(u) - 9, .14, C.ferro, { min: 1 }); } }
      // i rampicanti che colano dalla fascia e dai buchi
      for (let i = 0; i < 4; i++) { const u = Rr(-.48, .48) * W, y = R() < .5 ? 4.4 : Math.min(alt(u), 4.4 + 3.3 * (1 + (R() * 4 | 0))); if (y > alt(u) + .1) continue; const p = P3(u, 0, .4); piante.push([p[0], y + .1, p[2], Rr(1.6, 3.6), 3, nx ? 1.57 : 0, Rr(1.2, 2.2), R()]); }
      // le macerie ai piedi delle fette crollate
      if (R() < .55 && o.porta !== k) { const u = Rr(-.35, .35) * W, p = P3(u, 0, 1.2); if (!(Math.abs(p[0]) < 10 && p[2] > 125)) macerie(p[0], p[2], Rr(1.1, 1.9), Rr(.5, 1.1), 0, .16); }
      if (q === 'viale' && nx === -Math.sign(x) && porte.length < 5 && R() < .85) {   // le porte rosse: stanze del sito, corrotte
        const p = P3(W * .12, 0, .12); box(p[0], .16, p[2], .5, 3, 1.9, C.nero, { muro: false }); box(p[0] + nx * .22, .3, p[2], .12, 2.5, 1.35, [150, 26, 20], { em: .1, muro: false }); box(p[0] + nx * .3, 3.05, p[2], .12, .1, 1.7, TINTE.rosso, { em: 1, muro: false });
        luce(p[0] + nx * 1.5, p[2], 5, TINTE.rosso, .9); alone(p[0] + nx * .5, 2.2, p[2], 2.4, TINTE.rosso, .35); porte.push({ x: p[0] + nx * 1.2, z: p[2], nx, nz, id: ['chi', 'cosmo', 'visual', 'codice', 'illustrazioni'][porte.length] });
      }
      const vivo = { viale: .75, neon: .9, mercato: .7, piazza: .6, citta: .3, cortile: .5, canale: .3, chiesa: .1, ossa: .2, valle: 0 }[q], tin = () => TINTE[scegli(PALETTE[q])];
      if (R() < vivo) { const h = Rr(4, 7.5), u = (R() < .5 ? -1 : 1) * W * .38, p = P3(u, 0, 0); if (alt(u) > 9 + h) bandiera(p[0], 6 + h / 2 + R() * 2, p[2], nx, nz, h / 4, h, scegli(CELLE.v), tin()); }
      if (R() < vivo && o.porta !== k) { const w2 = Math.min(W * .7, Rr(4.4, 8)), p = P3(Rr(-.12, .12) * W, 0, .34); insegna(p[0], 5.5, p[2], nx, nz, w2, w2 / 4, scegli(CELLE.o), tin()); }
      if (R() < vivo * .3 && W > 11 && alt(0) > 22 && o.porta !== k) { const s = Math.min(W * .5, 9), p = P3(0, 0, .5); orizz(0, 9.6, s + .6, s + .6, .4, C.ruggine); insegna(p[0], 9.9 + s / 2, p[2], nx, nz, s, s, scegli(CELLE.s), tin(), .42); }
      if (q === 'viale' || q === 'cortile' || q === 'piazza' || R() < .45) for (let i = 0; i < 4; i++) if (R() < .6 && o.porta !== k) { const u = (Math.floor(Rr(0, nf + 1)) / nf - .5) * W, p = P3(u + Rr(-.3, .3), 0, .3); insegna(p[0], 1.9 + R() * .4, p[2], nx, nz, .95, 1.9, scegli(CELLE.m), [255, 255, 255], .5, 1); }
    });
    const f = fette.reduce((a, b) => b.top < a.top ? b : a); if (f.top < 34 && !o.senzaGancio) agganci.push({ x: f.x, y: f.top, z: f.z });
    return P;
  }
  /* la cima spezzata: pilastri, ferri, pezzi di muro, un solaio che pende */
  function corona(f, base) {
    const { x, z, w, d, top } = f, bs = base.map(q => q * .85), P = (i, j) => [x + i * (w / 2 - .3), z + j * (d / 2 - .3)];
    const nx = Math.max(2, Math.round(w / 4.4)), nz = Math.max(2, Math.round(d / 4.4));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i && j && i < nx && j < nz) continue; if (R() < .22) continue; const [a, b] = P(i / nx * 2 - 1, j / nz * 2 - 1), h = Rr(.5, 3.3); box(a, top, b, .42, h, .42, C.cemento, { muro: h > .9 }); for (let k = 0; k < 3; k++) asta([a + Rr(-.12, .12), top + h, b + Rr(-.12, .12)], [a + Rr(-.5, .5), top + h + Rr(.4, 1.3), b + Rr(-.5, .5)], .022, C.ruggine);
      if (R() < .5 && (j === 0 || j === nz) && i < nx) { const L1 = 2 * (w / 2 - .3) / nx, k = Rr(.5, 1), hh = Rr(.4, 2.4); box(a + L1 * k / 2, top, b, L1 * k, hh, .26, bs, { muro: true, tipo: 'parapetto' }); if (R() < .5) box(a + L1 * k * .8, top + hh, b, L1 * k * .35, Rr(.3, .9), .26, bs, { muro: false, t: .5 }); }
      else if (R() < .5 && (i === 0 || i === nx) && j < nz) { const L1 = 2 * (d / 2 - .3) / nz, k = Rr(.5, 1), hh = Rr(.4, 2.4); box(a, top, b + L1 * k / 2, .26, hh, L1 * k, bs, { muro: true, tipo: 'parapetto' }); } }
    if (R() < .6) { const k = R() < .5 ? -1 : 1; box(x + k * (w / 2 + .5), top - 1.3, z + Rr(-.2, .2) * d, 2.6, .24, Rr(2.4, 4.4), C.cemento, { muro: false, rz: -k * Rr(.5, 1) }); }
    if (w > 5 && d > 5) macerie(x + Rr(-.15, .15) * w, z + Rr(-.15, .15) * d, Math.min(w, d) * .28, .7, 1, top);
    for (let i = 0; i < 5; i++) piante.push([x + Rr(-.42, .42) * w, top, z + Rr(-.42, .42) * d, Rr(.6, 1.6), scegli([0, 1, 2]), R() * 6, Rr(.8, 1.7), R()]);
    if (R() < .3) albero(x + Rr(-.2, .2) * w, z + Rr(-.2, .2) * d, Rr(3, 5), R() < .6 ? 1 : 0, top);
  }
  function tetto({ x, z, w, d, top }, base, i, o) {
    const pc = base.map(q => q * .8); for (const [bx, bz, bw, bd] of [[x, z + d / 2 - .15, w, .3], [x, z - d / 2 + .15, w, .3], [x + w / 2 - .15, z, .3, d - .6], [x - w / 2 + .15, z, .3, d - .6]]) box(bx, top, bz, bw, .55, bd, pc, { tipo: 'parapetto', muro: true });
    const n = 1 + (R() * 3 | 0); for (let k = 0; k < n; k++) box(x + Rr(-.3, .3) * w, top, z + Rr(-.3, .3) * d, Rr(1.2, 2.6), Rr(.9, 2.2), Rr(1.2, 2.4), scegli([C.cemento, C.ferro, C.ruggine]));
    if (R() < .45 && w > 6 && d > 6) { const bx = x + w * .22, bz = z - d * .22; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(bx + a, top, bz + b, .14, 2.2, .14, C.ferro, { muro: false }); cil(bx, top + 2.2, bz, 1.5, 2.4, C.legno, { n: 10 }); cil(bx, top + 4.6, bz, 1.6, .7, C.ferro, { n: 10, r2: .1 }); }
    if (R() < .5) antenna(x - w * .3, top, z + d * .3); if (R() < .4) { const a = scegli([C.tela, C.telo]); box(x - w * .1, top + 1.9, z + d * .16, 3.2, .07, 2.6, a, { muro: false, rx: .12 }); for (const k of [-1, 1]) box(x - w * .1 + k * 1.5, top, z + d * .16 + 1.2, .07, 2, .07, C.legno, { muro: false }); }
    for (let k = 0; k < 3; k++) piante.push([x + Rr(-.4, .4) * w, top, z + Rr(-.4, .4) * d, Rr(.5, 1.2), scegli([0, 1]), R() * 6, 1, R()]);
  }
  function antenna(x, y, z) { const h = Rr(3, 7), st = Rr(-.12, .12); box(x, y, z, .12, h, .12, C.ruggine, { muro: false, rz: st }); for (let i = 1; i < 4; i++) box(x - st * h * i / 4, y + h * i / 4, z, 1.6 - i * .3, .05, .05, C.ruggine, { muro: false, min: 1, rz: st }); }
  const versoStrada = (x, z, nx, nz) => { const px = x + nx * 5, pz = z + nz * 5; return VX.some(([c, w]) => Math.abs(px - c) < w / 2 + 2.5) || VZ.some(([c, w]) => Math.abs(pz - c) < w / 2 + 2.5) || quartiere(px, pz) === 'piazza'; };

  /* ================= la strada ================= */
  const SU = { p: [], u: [], s: [], i: [] };
  const suolo = (x0, z0, x1, z1, y, tipo, uv, a, b, c) => { const i = SU.p.length / 3, nx = Math.max(1, Math.ceil((x1 - x0) / 24)), nz = Math.max(1, Math.ceil((z1 - z0) / 24)); for (let j = 0; j <= nz; j++) for (let k = 0; k <= nx; k++) { const x = x0 + (x1 - x0) * k / nx, z = z0 + (z1 - z0) * j / nz, q = uv ? uv(x, z) : [x, z]; SU.p.push(x, y, z); SU.u.push(q[0], q[1]); SU.s.push(tipo, a || 0, b || 0, c || 0); if (j < nz && k < nx) { const n = i + j * (nx + 1) + k; SU.i.push(n, n + nx + 1, n + nx + 2, n, n + nx + 2, n + 1); } } };
  const xs = [-150, ...VX.flatMap(([c, w]) => [c - w / 2, c + w / 2]), 150], zs = [165, ...VZ.flatMap(([c, w]) => [c + w / 2, c - w / 2]), -165];
  if (!opt.scena) VX.forEach(([c, w]) => { for (let j = 0; j < zs.length; j += 2) if (!(c === 0 && j === 6)) suolo(c - w / 2, zs[j + 1], c + w / 2, zs[j], 0, 0, (x, z) => [x - c, z - zs[j + 1]], w, zs[j] - zs[j + 1]); });
  if (!opt.scena) VZ.forEach(([c, w]) => { for (let i = 0; i < xs.length; i += 2) suolo(xs[i], c - w / 2, xs[i + 1], c + w / 2, 0, 0, (x, z) => [z - c, x - xs[i]], w, xs[i + 1] - xs[i]); VX.forEach(([d, u]) => suolo(d - u / 2, c - w / 2, d + u / 2, c + w / 2, 0, 0, (x, z) => [x - d, 9], 99, 10)); });
  const lastra = (x0, z0, x1, z1, tipo = 1, a, b, c) => { suolo(x0, z0, x1, z1, .16, tipo, null, a, b, c); muro(x0, z0, x1, z1, -1, .16, 'suolo'); for (const [x, z, w, d] of [[(x0 + x1) / 2, z1, x1 - x0, .24], [(x0 + x1) / 2, z0, x1 - x0, .24], [x0, (z0 + z1) / 2, .24, z1 - z0], [x1, (z0 + z1) / 2, .24, z1 - z0]]) box(x, 0, z, w, .165, d, [104, 106, 112], { muro: false }); };

  /* ================= la roba di chi e' rimasto, e di chi non c'e' piu' ================= */
  const scene = [];   // dove sta la gente: { x, z, y, yaw, fa: 'siede' | 'parla' }
  const siede = (x, z, yaw, y = .16) => { scene.push({ x, z, y, yaw, fa: 'siede' }); box(x - Math.sin(yaw) * .1, y, z - Math.cos(yaw) * .1, .55, .42, .45, scegli([C.legno, C.ruggine, C.cemento]), { muro: false, ry: yaw }); };
  const parla = (x, z, yaw, n = 1, y = .16) => { for (let i = 0; i < n; i++) { const a = yaw + i / n * 6.283; scene.push(n === 1 ? { x, z, y, yaw, fa: 'parla' } : { x: x - Math.sin(a) * .85, z: z - Math.cos(a) * .85, y, yaw: a, fa: 'parla' }); } };
  /* macerie: lastroni, blocchi, mattoni, ferri. Si sale (due gradini di scatole) */
  function macerie(x, z, r, h, zitte = 0, y = .16) {
    const n = Math.round((hi ? 13 : 7) * r * .8);
    for (let i = 0; i < n; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * r, k = 1 - q / r, s = Rr(.18, .6) * (1 + k * .6); box(x + Math.cos(a) * q, y + k * h * Rr(.2, .85) - .1, z + Math.sin(a) * q, s * Rr(.8, 1.7), s * Rr(.4, .9), s * Rr(.8, 1.4), scegli([C.cemento, C.cemento, C.mattone, [150, 140, 122], C.scuro]), { muro: false, min: 1, ry: R() * 3, rx: Rr(-.5, .5), rz: Rr(-.5, .5) }); }
    for (let i = 0; i < 3; i++) { const a = R() * 6.283, q = r * .4; box(x + Math.cos(a) * q, y + h * .15, z + Math.sin(a) * q, r * Rr(.5, .9), .2, r * Rr(.4, .7), C.cemento, { muro: false, ry: R() * 3, rx: Rr(-.5, .5), rz: Rr(-.4, .4) }); }
    box(x, y, z, r * 1.25, h * .62, r * 1.25, [126, 114, 98], { muro: false, t: .45, ry: R() * 3 });
    for (let i = 0; i < 4; i++) { const a = R() * 6.283, q = R() * r * .7; asta([x + Math.cos(a) * q, y + h * .3, z + Math.sin(a) * q], [x + Math.cos(a) * (q + .5), y + h * .6 + Rr(.4, 1.1), z + Math.sin(a) * (q + .5)], .02, C.ruggine); }
    if (!zitte) { if (h > .5) muro(x - r * .62, z - r * .62, x + r * .62, z + r * .62, y, y + Math.min(.5, h * .45), 'macerie'); if (h > .9) muro(x - r * .36, z - r * .36, x + r * .36, z + r * .36, y, y + h * .78, 'macerie'); }
    for (let i = 0; i < 3; i++) { const a = R() * 6.283; piante.push([x + Math.cos(a) * r * .9, y, z + Math.sin(a) * r * .9, Rr(.5, 1.1), scegli([0, 1, 2]), R() * 6, Rr(.8, 1.4), R()]); }
  }
  /* erba in un rettangolo; vuoto = raggio al centro da lasciare libero */
  function erbaccia(x, z, rx, rz, vuoto = 0) { const n = Math.round(Math.min(hi ? 110 : 44, rx * rz * (hi ? .55 : .22))); for (let i = 0; i < n; i++) { const X = x + Rr(-1, 1) * rx, Z = z + Rr(-1, 1) * rz; if (vuoto && Math.hypot(X - x, Z - z) < vuoto) continue; const t = R(), c = t < .42 ? 0 : t < .72 ? 1 : t < .82 ? 2 : t < .92 ? 6 : 5; piante.push([X, .16, Z, c === 5 ? .35 : c === 6 ? Rr(.4, .6) : Rr(.35, .95), c, R() * 6, c === 5 ? .3 : Rr(.6, 1.3), R()]); } }
  /* un albero: rami veri che si dividono; chioma se vivo */
  function albero(x, z, h, vivo, y = .16) {
    const corteccia = vivo ? [96, 74, 56] : [84, 74, 66]; muro(x - .3, z - .3, x + .3, z + .3, y, y + h * .5);
    const ramo = (p, d, l, r, g2) => { const q = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l]; asta(p, q, r, corteccia, 0, r * .72, false); if (g2 === 0 || l < .5) { if (vivo) for (let k = 0; k < 2; k++) piante.push([q[0] + Rr(-.4, .4), q[1] - .9, q[2] + Rr(-.4, .4), Rr(1.5, 2.4), 4, R() * 6, Rr(1.6, 2.6), R()]); return; } const n = g2 > 2 ? 3 : 2; for (let k = 0; k < n; k++) { const a = R() * 6.283, s = Rr(.45, .85); let e = [d[0] + Math.cos(a) * s, d[1] + Rr(-.05, .35), d[2] + Math.sin(a) * s]; const m = Math.hypot(...e); ramo(q, e.map(v => v / m), l * Rr(.62, .82), r * .66, g2 - 1); } };
    ramo([x, y, z], [Rr(-.12, .12), 1, Rr(-.12, .12)], h * .34, h * .035, hi ? 3 : 2);
  }
  function falo(x, z, y = .16) {   // il bidone acceso
    cil(x, y, z, .32, .85, C.ruggine, { n: 9, muro: true }); for (let i = 0; i < 4; i++) box(x + Rr(-.15, .15), y + .7, z + Rr(-.15, .15), .09, .4, .09, C.legno, { muro: false, min: 1, rx: Rr(-.4, .4), rz: Rr(-.4, .4) }); fiamma(x, y + .78, z, .62);
  }
  function tenda(x, z, ry) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c], col = scegli([C.tela, C.telo, [150, 104, 66], [108, 96, 84]]), S = sacco('pezzi'), A = P(-1.2, .16, 1.5), B = P(1.2, .16, 1.5), D = P(1.2, .16, -1.5), E = P(-1.2, .16, -1.5), F = P(0, 1.85, 1.35), G = P(0, 1.7, -1.35);
    quad(S, B, D, G, F, col); quad(S, E, A, F, G, col.map(q => q * .9)); quad(S, D, E, G, G, col); quad(S, D, B, F, G, col.map(q => q * .5)); quad(S, A, E, G, F, col.map(q => q * .5)); box(x, .17, z, 1.5, .1, 2.2, [120, 100, 84], { muro: false, ry }); muro(x - .8, z - .8, x + .8, z + .8, .16, 1.3, 'tenda');
    for (const k of [-1, 1]) { const a = P(k * 1.2, .16, 1.5), b = P(k * 1.9, .16, 1.9); asta([(k > 0 ? F : F)[0], 1.8, F[2]], b, .012, C.legno); }
  }
  function panni(a, b) { cavo(a, b, .5, C.nero, .012); const L1 = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(L1 / .85), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); for (let i = 1; i < n; i++) { if (R() < .25) continue; const t = i / n, h = Rr(.5, 1.2); box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * .5 - h, a[2] + (b[2] - a[2]) * t, Rr(.4, .75), h, .025, scegli([[196, 184, 158], [152, 72, 54], [84, 108, 118], [176, 146, 84], [120, 122, 96], [160, 150, 140]]), { muro: false, min: 1, ry, t: Rr(.85, 1.1) }); } }
  function bandierine(a, b) { cavo(a, b, 1.8, C.nero, .014); const n = Math.floor(Math.hypot(b[0] - a[0], b[2] - a[2]) / .8), ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); for (let i = 1; i < n; i++) { const t = i / n; box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.8 - .38, a[2] + (b[2] - a[2]) * t, .34, .38, .015, [[186, 66, 48], [206, 170, 90], [78, 120, 124], [200, 190, 164]][i % 4], { muro: false, min: 1, ry, t: 1.9 }); } }
  function tv(x, y, z, acceso, ry = 0) { box(x, y, z, .82, .68, .62, scegli([C.scuro, C.legno, C.ferro]), { muro: false, ry }); const s = Math.sin(ry), c = Math.cos(ry); box(x + s * .32, y + .1, z + c * .32, .58, .46, .03, acceso ? [170, 210, 230] : [34, 38, 38], { em: acceso ? .7 : 0, muro: false, ry }); if (acceso) { luce(x + s, z + c, 4, [150, 200, 230], .5); alone(x + s * .5, y + .3, z + c * .5, 1.3, [150, 200, 230], .3); } }
  /* la carcassa: sfondata, senza ruote, l'erba dentro */
  function autoMorta(x, z, ry, c = scegli([[150, 62, 44], [96, 116, 118], [168, 150, 112], [112, 104, 96], [78, 92, 84], [170, 120, 56]]), y = 0) {
    const s = Math.sin(ry), k = Math.cos(ry), P = (a, b) => [x + a * k + b * s, z - a * s + b * k], B = (a, yy, b, w, h, d, col, o = {}) => { const p = P(a, b); box(p[0], y + yy, p[1], w, h, d, col, { ry, muro: false, ...o }); }, giu = R() < .5 ? .1 : 0;
    B(0, .3 - giu, 0, 1.8, .42, 4.3, c); B(0, .72 - giu, 1.55, 1.7, .2, 1.15, c.map(q => q * .85), { t: .9 }); B(0, .72 - giu, -1.7, 1.7, .22, .85, c.map(q => q * .9), { t: .92 }); B(0, .74 - giu, -.1, 1.5, .1, 2.2, [44, 38, 34]);
    for (const [a, b, l] of [[.78, .92, .16], [-.78, .92, .16], [.78, -.15, 0], [-.78, -.15, 0], [.76, -1.2, -.14], [-.76, -1.2, -.14]]) { const p = P(a, b), q = P(a * .86, b - l * 3); asta([p[0], y + .7 - giu, p[1]], [q[0], y + 1.32 - giu, q[1]], .045, c, 0, .04, false); }
    B(0, 1.3 - giu, -.2, 1.42, .07, 1.7, c.map(q => q * .8), { rz: R() < .3 ? .12 : 0 }); for (const a of [-.4, .4]) { B(a, .8 - giu, .25, .5, .22, .5, [96, 70, 50]); B(a, .95 - giu, .0, .5, .5, .12, [90, 66, 48], { rx: -.15 }); }
    for (const a of [-1, 1]) for (const b of [-1.4, 1.4]) if (R() < .6) { const p = P(a * .8, b), S = sacco('minuti'); box(p[0], y, p[1], .24, .58, .58, [40, 37, 35], { ry, muro: false }); } else B(a * .8, .1, b, .16, .3, .3, C.ruggine);
    if (R() < .4) B(1.35, .3 - giu, .4, .08, .6, 1.1, c, { ry: ry + .8 }); const f = P(0, 1.6); piante.push([f[0], y + .5, f[1], 1, scegli([0, 2]), R() * 6, 1.1, R()]); for (let i = 0; i < 4; i++) { const p = P(Rr(-1.2, 1.2), Rr(-2.3, 2.3)); piante.push([p[0], y, p[1], Rr(.4, .8), scegli([0, 1]), R() * 6, 1, R()]); }
    const L4 = Math.abs(k) > .7; muro(x - (L4 ? .92 : 2.15), z - (L4 ? 2.15 : .92), x + (L4 ? .92 : 2.15), z + (L4 ? 2.15 : .92), y, y + 1);
  }
  function tram(x, z, ry) {
    const s = Math.sin(ry), k = Math.cos(ry), P = (a, b) => [x + a * k + b * s, z - a * s + b * k], B = (a, y, b, w, h, d, col, o = {}) => { const p = P(a, b); box(p[0], y, p[1], w, h, d, col, { ry, muro: false, ...o }); }, c = scegli([[176, 124, 52], [140, 58, 46], [92, 118, 112]]), pn = [206, 190, 156];
    B(0, .3, 0, 2.4, .3, 11, C.scuro); for (const a of [-1.16, 1.16]) { B(a, .6, 0, .08, 1, 11, c); B(a, 2.6, 0, .08, .4, 11, pn); for (let i = 0; i <= 7; i++) B(a, 1.6, -5.4 + i * 1.543, .09, 1, .13, pn); } for (const b of [-5.5, 5.5]) { B(0, .6, b, 2.4, 1, .08, c); B(0, 2.6, b, 2.4, .4, .08, pn); for (const a of [-1.1, 0, 1.1]) B(a, 1.6, b, .12, 1, .08, pn); B(0, 1, b + Math.sign(b) * .05, .34, .34, .06, [230, 220, 180], { em: .12 }); }
    B(0, 3, 0, 2.5, .14, 11.2, [150, 140, 120], { t: .94 }); for (let i = 0; i < 6; i++) for (const a of [-.75, .75]) { B(a, .6, -4.4 + i * 1.7, .7, .42, .5, C.legno); B(a, 1, -4.6 + i * 1.7, .7, .5, .08, C.legno); } for (let i = 0; i < 6; i++) { const p = P(Rr(-1.1, 1.1), Rr(-5, 5)); piante.push([p[0], R() < .5 ? .6 : 3.1, p[1], .9, scegli([0, 1, 2]), R() * 6, 1, R()]); }
    for (const a of [-1.3, 1.3]) for (let i = 0; i < 3; i++) { const p = P(a, Rr(-5, 5)); piante.push([p[0], 3.1, p[1], 1.6, 3, ry + 1.57, 1.5, R()]); }
    const L4 = Math.abs(k) > .7; muro(x - (L4 ? 1.25 : 5.6), z - (L4 ? 5.6 : 1.25), x + (L4 ? 1.25 : 5.6), z + (L4 ? 5.6 : 1.25), 0, 3.1);
  }
  function carro(x, z, ry, V = [96, 98, 74]) {   // il carro armato, muto da anni
    const s = Math.sin(ry), k = Math.cos(ry), P = (a, b) => [x + a * k + b * s, z - a * s + b * k], B = (a, y, b, w, h, d, col, o = {}) => { const p = P(a, b); box(p[0], y, p[1], w, h, d, col, { ry, muro: false, ...o }); };
    B(0, .55, 0, 2.5, .8, 5.6, V, { t: .92 }); for (const a of [-1.5, 1.5]) { B(a, .1, 0, .6, .95, 5.9, C.scuro, { t: .9 }); for (let i = 0; i < 6; i++) B(a, .16, -2.3 + i * .92, .66, .6, .6, C.ruggine); } B(0, 1.35, -.3, 2, .75, 2.6, V, { t: .78 }); const a = P(0, .8), b = P(.3, 4.4); asta([a[0], 1.75, a[1]], [b[0], 1.35, b[1]], .11, V, 0, .09, false); B(.4, 2.1, -.7, .7, .14, .7, V); for (let i = 0; i < 6; i++) { const p = P(Rr(-1.6, 1.6), Rr(-3, 3)); piante.push([p[0], i < 3 ? 1.3 : .1, p[1], .8, scegli([0, 1, 2]), R() * 6, 1, R()]); }
    const q = 2.4; muro(x - q, z - q, x + q, z + q, 0, 1.4); muro(x - 1.1, z - 1.1, x + 1.1, z + 1.1, 1.4, 2.1);
  }
  function barca(x, z, ry) { for (let i = -4; i <= 4; i++) { const w = 1.5 * (1 - Math.pow(Math.abs(i) / 4.6, 2.2)), s = Math.sin(ry), k = Math.cos(ry); box(x + i * .8 * s, -.45, z + i * .8 * k, w * 2, 1.1, .84, i % 2 ? [120, 66, 48] : [130, 74, 52], { ry, muro: false, t: 1.15, rz: .12 }); } box(x, .5, z, 1.6, 1.3, 1.8, [176, 164, 140], { ry, muro: false, rz: .12 }); }
  function bancarella(x, z, ry) {
    const s = Math.sin(ry), k = Math.cos(ry), P = (a, b) => [x + a * k + b * s, z - a * s + b * k], B = (a, y, b, w, h, d, col, o = {}) => { const p = P(a, b); box(p[0], y, p[1], w, h, d, col, { ry, muro: false, ...o }); }, c = scegli([[158, 62, 46], [84, 112, 112], [176, 138, 72], [128, 120, 88]]);
    B(0, .16, 0, 3, .9, 1.2, C.legno); B(0, 1.06, 0, 3.2, .06, 1.4, [140, 106, 76]); for (const a of [-1.5, 1.5]) for (const b of [-.8, .8]) B(a, .16, b, .08, 2.4 + b * .3, .08, C.legno); B(0, 2.6, 0, 3.5, .06, 2.3, c, { rx: .14 }); for (let i = 0; i < 9; i++) B(Rr(-1.4, 1.4), 1.12, Rr(-.5, .5), Rr(.12, .34), Rr(.1, .34), Rr(.12, .3), scegli([[190, 100, 50], [170, 60, 46], [180, 160, 80], [96, 116, 70], [200, 190, 164], C.telo]), { min: 1 }); muro(x - 1.3, z - 1.3, x + 1.3, z + 1.3, .16, 1.1, 'banco'); box(P(0, 0)[0], 2.2, P(0, 0)[1], .16, .22, .16, [255, 196, 120], { em: .8, muro: false }); luce(x, z, 6, TINTE.ambra, .7); alone(x, 2.3, z, 1.2, TINTE.ambra, .35);
  }

  /* ================= LE CASE DOVE SI ENTRA: muri veri coi buchi, scale, stanze, il tetto ================= */
  function casa(x, z, w, d, piani, porta, o = {}) {
    const T0 = .16, HP = 3.2, sp = .3, col = scegli(BASI), dentro = scegli([[150, 118, 96], [118, 134, 120], [160, 142, 104], [140, 112, 116]]), q = quartiere(x, z);
    /* il muro coi buchi: lungo u, i buchi sono [u0,u1,v0,v1] */
    const facc = (k, y, buchi, h = HP) => {
      const [nx, nz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][k], W = nx ? d : w, cx = x + nx * (w / 2 - sp / 2), cz = z + nz * (d / 2 - sp / 2);
      const pz = (u0, u1, v0, v1, tipo = '') => { if (u1 - u0 < .02 || v1 - v0 < .02) return; const u = (u0 + u1) / 2; box(cx + (nx ? 0 : u), y + v0, cz + (nx ? u : 0), nx ? sp : u1 - u0, v1 - v0, nx ? u1 - u0 : sp, col, { muro: true, tipo }); };
      let u = -W / 2; buchi.sort((a, b) => a[0] - b[0]); for (const [a, b, v0, v1] of buchi) { pz(u, a, 0, h); pz(a, b, 0, v0); pz(a, b, v1, h); if (v0 > .3) box(cx + nx * .22 + (nx ? 0 : (a + b) / 2), y + v0 - .06, cz + nz * .22 + (nx ? (a + b) / 2 : 0), nx ? .3 : b - a + .3, .08, nx ? b - a + .3 : .3, C.cemento, { muro: false }); u = b; } pz(u, W / 2, 0, h);
    };
    const fin = (W, n) => { const f = []; for (let i = 0; i < n; i++) { const u = -W / 2 + W / n * (i + .5); if (R() < .85) f.push([u - .65, u + .65, .85, 2.35]); } return f; };
    const sx = x - w / 2 + .3 + .7, lung = 11 * .4, z0s = z - d / 2 + .5;   // la scala: sul muro ovest, sale verso sud
    for (let p = 0; p < piani; p++) {
      const y = T0 + p * HP;
      for (let k = 0; k < 4; k++) { const W = k < 2 ? w : d, n = Math.max(1, Math.round(W / 3.4)); let b = k === 3 ? fin(W, n).filter(f => f[1] > z0s + lung - z + .6) : fin(W, n); if (p === 0 && k === porta) b = b.filter(f => f[1] < -1 || f[0] > 1).concat([[-.8, .8, 0, 2.4]]); if (p === 0 && k !== porta) b = b.filter(() => R() < .7); if (p === piani - 1 && !o.intera && R() < .6 && W > 6) b.push([W * .2, W * .2 + 2.4, .4, HP]); b = b.filter((f, i) => !b.some((e, j) => j < i && f[0] < e[1] + .2 && f[1] > e[0] - .2)); facc(k, y, b); }
      // il solaio di sopra, col buco della scala
      const ys = y + HP - .2, dx = sx + .72; box((dx + x + w / 2) / 2, ys, z, x + w / 2 - dx, .2, d, C.cemento, { muro: true, tipo: 'solaio' }); const zb = z0s + lung + .1; box((x - w / 2 + dx) / 2, ys, (zb + z + d / 2) / 2, dx - x + w / 2, .2, z + d / 2 - zb, C.cemento, { muro: true, tipo: 'solaio' }); box((x - w / 2 + dx) / 2, ys, z - d / 2 + .25, dx - x + w / 2, .2, .5, C.cemento, { muro: true, tipo: 'solaio' });
      const zz = p % 2 ? 1 : 1; for (let i = 0; i < 11; i++) box(sx, y, z0s + .2 + i * .4 * zz, 1.2, HP / 11 * (i + 1), .41, C.cemento, { muro: true, senzaSotto: true });
      box(x, y - .02 + .02, z, w - .5, .03, d - .5, p ? [120, 90, 64] : [112, 100, 86], { muro: false });
      stanza(x + .8, y + .03, z, w - 2.6, d - 1, dentro, p);
    }
    const top = T0 + piani * HP; for (const [a, b, ww, dd] of [[x, z + d / 2 - .15, w, .3], [x, z - d / 2 + .15, w, .3], [x + w / 2 - .15, z, .3, d], [x - w / 2 + .15, z, .3, d]]) box(a, top, b, ww, Rr(.5, .8), dd, col, { muro: true, tipo: 'parapetto' });
    macerie(x + w * .2, z + d * .2, 1.4, .7, 1, top); for (let i = 0; i < 6; i++) piante.push([x + Rr(-.2, .45) * w, top, z + Rr(-.45, .45) * d, Rr(.5, 1.3), scegli([0, 1, 2]), R() * 6, 1, R()]); panni([x - w / 2 + .4, top + 2, z + d / 2 - .4], [x + w / 2 - .4, top + 1.8, z + d / 2 - .5]); for (const k of [-1, 1]) box(x + k * (w / 2 - .4), top, z + d / 2 - .45, .08, 2.1, .08, C.legno, { muro: false });
    for (let i = 0; i < 8; i++) { const k = (R() * 4) | 0, [nx, nz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][k], u = Rr(-.45, .45); piante.push([x + nx * (w / 2 + .12) + (nz ? u * w : 0), top - R() * 3, z + nz * (d / 2 + .12) + (nx ? u * d : 0), Rr(1.6, 3.4), 3, nx ? 1.57 : 0, Rr(1.3, 2.2), R()]); }
    const [nx, nz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][porta]; luce(x, z, Math.max(w, d) * .55, TINTE.ambra, .9); agganci.push({ x: x + w * .2, y: top, z: z - d * .2 }); palazzi.push({ x, z, w, d, H: top, q, casa: 1, fette: [] }); insegna(x + nx * (w / 2 + .1), 2.95, z + nz * (d / 2 + .1), nx, nz, 2.6, .65, scegli(CELLE.o), TINTE.ambra); return { x, z, top };
  }
  /* una stanza vissuta: letto, tavolo, scaffali, televisore, tappeto, calendario */
  function stanza(x, y, z, w, d, carta, p) {
    const m = (a, b, yy, ww, h, dd, col, o = {}) => box(x + a, y + yy, z + b, ww, h, dd, col, { muro: false, min: 1, ...o }), X = w / 2, Z = d / 2;
    m(0, 0, 0, w * .5, .02, d * .42, scegli([[140, 60, 48], [84, 100, 92], [150, 120, 70]]));                                                             // il tappeto
    m(X - .6, -Z + 1.2, 0, 1, .34, 2.1, C.legno, { muro: true, min: 0 }); m(X - .6, -Z + 1.2, .34, .95, .18, 2, [186, 172, 146]); m(X - .6, -Z + .5, .5, .7, .14, .42, [206, 198, 180]); m(X - .6, -Z + 1.6, .5, 1, .07, 1.2, scegli([C.telo, [150, 66, 50], C.tela]));       // il letto
    m(-.2, Z - 1.1, .7, 1.5, .06, .85, C.legno, { muro: true, min: 0 }); for (const a of [-.65, .65]) for (const b of [-.35, .35]) m(-.2 + a, Z - 1.1 + b, 0, .07, .7, .07, C.legno); m(-.5, Z - 1.1, .76, .12, .2, .12, [90, 120, 90]); m(0, Z - 1, .76, .3, .04, .22, [206, 190, 150]); m(.25, Z - 1.2, .76, .1, .13, .1, [200, 160, 100], { em: .8 }); luce(x, z + Z - 1.1, 5, TINTE.ambra, .7); alone(x + .05, y + 1, z + Z - 1.2, .9, TINTE.ambra, .4);
    m(-.2, Z - 2, 0, .45, .45, .45, C.legno); m(-.2, Z - 2.2, .45, .45, .5, .06, C.legno);
    const sc = X - .2; m(sc, .6, 0, .34, 2, 1.8, C.legno, { muro: true, min: 0 }); for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) if (R() < .75) m(sc - .2, -.15 + k * .28, .12 + i * .48, .16, Rr(.16, .36), Rr(.08, .2), scegli([[150, 60, 48], [80, 110, 110], [180, 150, 90], [110, 120, 80], [200, 190, 160]]));
    tv(x - .8, y, z - Z + .5, R() < .4); m(1, -Z + .15, 1.2, 1, .8, .04, [120, 104, 84]); m(1, -Z + .18, 1.27, .84, .66, .03, scegli([[92, 116, 122], [150, 118, 76], [140, 80, 66]]));
    for (let i = 0; i < 9; i++) m(Rr(-.8, .8) * X, Rr(-.9, .9) * Z, 0, Rr(.1, .3), Rr(.03, .2), Rr(.1, .3), scegli([C.cemento, C.mattone, [196, 184, 156], C.legno]), { ry: R() * 3 });
    if (p === 0) { siede(x - .4, z + .2, .6, y); } else if (R() < .6) parla(x + .3, z - .3, 2, 1, y);
  }

  /* ================= gli isolati ================= */
  function lotti(x0, z0, x1, z1, H, prof = 0) {
    const w = x1 - x0, d = z1 - z0;
    if (Math.max(w, d) > 23 && prof < 4) { const vic = R() < .65 ? 3.6 : .02, k = Rr(.42, .58), m = w > d ? x0 + w * k : z0 + d * k; if (vic > 1) { for (let i = 0; i < 5; i++) piante.push(w > d ? [m + Rr(-1.4, 1.4), .16, Rr(z0, z1), Rr(.5, 1), scegli([0, 1, 2]), R() * 6, 1, R()] : [Rr(x0, x1), .16, m + Rr(-1.4, 1.4), Rr(.5, 1), scegli([0, 1, 2]), R() * 6, 1, R()]); } if (w > d) { lotti(x0, z0, m - vic / 2, z1, H, prof + 1); lotti(m + vic / 2, z0, x1, z1, H, prof + 1); } else { lotti(x0, z0, x1, m - vic / 2, H, prof + 1); lotti(x0, m + vic / 2, x1, z1, H, prof + 1); } return; }
    if (w < 7 || d < 7) return; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = R();
    if (t < .13 && w > 8.5 && d > 8.5 && w < 17 && d < 17) { const [px, pz] = [Math.min(...VX.map(([c]) => Math.abs(x0 - c))), 0]; casa(cx, cz, Math.min(w, 11), Math.min(d, 12), 2 + (R() * 2 | 0), versoPorta(cx, cz, Math.min(w, 11), Math.min(d, 12))); erbaccia(cx, cz, w / 2, d / 2, 6); return; }
    if (t < .24) return rudere(cx, cz, w, d);
    palazzo(cx, cz, w, d, H(cx, cz));
  }
  const versoPorta = (x, z, w, d) => { const c = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([nx, nz], k) => { const px = x + nx * w / 2, pz = z + nz * d / 2; return [k, Math.min(...(nx ? VX : VZ).map(([q, u]) => { const e = (nx ? px : pz), s = nx || nz; return (q - e) * s > 0 ? Math.abs(q - e) : 99; }))]; }); return c.sort((a, b) => a[1] - b[1])[0][0]; };
  /* quello che resta di un palazzo: lo scheletro, i solai, un muro solo, le macerie */
  function rudere(x, z, w, d) {
    const n = 2 + (R() * 3 | 0), nx = Math.max(2, Math.round(w / 4.6)), nz = Math.max(2, Math.round(d / 4.6)), base = scegli(BASI), alt = []; w -= 1; d -= 1; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) alt.push(Math.max(1, n - (R() * n * .9 | 0)));
    const A = (i, j) => alt[i * (nz + 1) + j]; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = x - w / 2 + w / nx * i, b = z - d / 2 + d / nz * j, h = A(i, j) * 3.3 + Rr(-1.6, .6); box(a, .16, b, .5, h, .5, C.cemento); for (let k = 0; k < 3; k++) asta([a, h + .1, b], [a + Rr(-.4, .4), h + Rr(.5, 1.4), b + Rr(-.4, .4)], .022, C.ruggine);
      if (i < nx && j < nz) for (let f = 1; f < n; f++) { if (Math.min(A(i, j), A(i + 1, j), A(i, j + 1), A(i + 1, j + 1)) < f || R() < .18) continue; box(a + w / nx / 2, .16 + f * 3.3 - .26, b + d / nz / 2, w / nx + .3, .26, d / nz + .3, C.cemento, { muro: true, tipo: 'solaio' }); if (R() < .5) macerie(a + w / nx / 2, b + d / nz / 2, 1.2, .5, 1, .16 + f * 3.3); piante.push([a, .16 + f * 3.3, b + 1, 2.4, 3, R() * 6, 1.8, R()]); } }
    for (let k = 0; k < 2; k++) { const lato = R() < .5, s = R() < .5 ? -1 : 1, W = lato ? w : d, h = 5.6 + (R() * 2 | 0) * 3.3, S = sacco('facciata'), a = lato ? z + s * d / 2 : x + s * w / 2, seed = R(); if (lato) { parete(S, x - w / 2, a + .16, x + w / 2, a + .16, .16, h, seed, 0, TINTE.ambra, base, .16); parete(S, x + w / 2, a - .16, x - w / 2, a - .16, .16, h, seed, 0, TINTE.ambra, base, .16); muro(x - w / 2, a - .16, x + w / 2, a + .16, .16, h, 'palazzo'); } else { parete(S, a + .16, z + d / 2, a + .16, z - d / 2, .16, h, seed, 0, TINTE.ambra, base, .16); parete(S, a - .16, z - d / 2, a - .16, z + d / 2, .16, h, seed, 0, TINTE.ambra, base, .16); muro(a - .16, z - d / 2, a + .16, z + d / 2, .16, h, 'palazzo'); } for (let i = 0; i < 6; i++) { const u = (i + .5) / 6 - .5; box(lato ? x + u * w : a, .16 + h, lato ? a : z + u * d, lato ? w / 6 : .34, Rr(.2, 1.7), lato ? .34 : d / 6, base.map(q => q * .85), { muro: false, t: Rr(.4, 1) }); } }
    macerie(x + Rr(-.2, .2) * w, z + Rr(-.2, .2) * d, Math.min(w, d) * .34, 1.8); macerie(x + Rr(-.4, .4) * w, z + Rr(-.4, .4) * d, 2, 1.1); erbaccia(x, z, w / 2, d / 2); if (R() < .6) albero(x + w * .22, z - d * .2, Rr(5, 9), 1); palazzi.push({ x, z, w, d, H: 5, q: quartiere(x, z), rudere: 1, fette: [] });
  }
  const alt = (x, z) => { const c = Math.max(0, 1 - Math.hypot(x, z + 30) / 150), q = quartiere(x, z); const b = q === 'viale' ? Rr(20, 38) : Rr(9, 27); return b + c * Rr(0, 24) + (R() < .1 ? 24 : 0); };
  const cassa = (x, y, z) => casse.push({ x, y, z, id: Math.round(x) + ',' + Math.round(z) });

  /* ---- isolati con una storia ---- */
  function lunaPark(x0, z0, x1, z1) {   // la ruota ferma, la giostra, i banchi
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, RX = cx - 6, RZ = cz - 5, RR = 13, Y0 = 15.5, V = [170, 82, 60]; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4);
    for (const k of [-1.3, 1.3]) { let p = null; for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, q = [RX + Math.cos(a) * RR, Y0 + Math.sin(a) * RR, RZ + k]; if (p) asta(p, q, .12, V, 0, .12, false); if (i % 2 === 0) { asta([RX, Y0, RZ + k], q, .06, C.ferro, 0, .06, false); } p = q; } for (const s of [-1, 1]) { asta([RX + s * 7, .16, RZ + k * 2.2], [RX, Y0, RZ + k], .26, C.ruggine, 0, .2, false); muro(RX + s * 7 - .4, RZ + k * 2.2 - .4, RX + s * 7 + .4, RZ + k * 2.2 + .4, 0, 4); } }
    asta([RX, Y0, RZ - 2], [RX, Y0, RZ + 2], .5, C.ferro, 0, .5, false); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .13, x = RX + Math.cos(a) * RR, y = Y0 + Math.sin(a) * RR, c = scegli([[150, 62, 48], [84, 116, 116], [180, 144, 76], [190, 178, 150]]); asta([x, y, RZ - 1.3], [x, y, RZ + 1.3], .05, C.ferro, 0, .05, false); if (i === 4) continue; box(x, y - 2.1, RZ, 1.7, .9, 1.9, c, { muro: false, rz: Rr(-.12, .12) }); box(x, y - .5, RZ, 1.9, .1, 2.1, c.map(q => q * .8), { muro: false }); for (const s of [-1, 1]) for (const e of [-1, 1]) box(x + s * .8, y - 1.3, RZ + e * .85, .06, .9, .06, C.ferro, { muro: false, min: 1 }); }
    box(RX + 9, .16, RZ + 8, 1.9, .9, 1.7, [150, 62, 48]); macerie(RX, RZ, 3, .8);
    // la giostra dei cavalli
    const gx = x1 - 11, gz = z1 - 11; cil(gx, .16, gz, 5, .4, C.legno, { n: 18, muro: false }); muro(gx - 3.8, gz - 3.8, gx + 3.8, gz + 3.8, .16, .56, 'suolo'); cil(gx, .56, gz, .7, 3.6, [186, 160, 104], { n: 10 }); cil(gx, 4.1, gz, 5.4, 1.5, [160, 70, 54], { n: 18, r2: .4, muro: false }); cil(gx, 3.7, gz, 5.4, .45, [206, 186, 140], { n: 18, muro: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, x = gx + Math.cos(a) * 3.6, z = gz + Math.sin(a) * 3.6, y = 1.2 + (i % 3) * .25; asta([x, .56, z], [x, 3.8, z], .035, [190, 160, 90], 0, .035, false); if (i === 5) continue; const ry = -a, c = scegli([[200, 188, 164], [140, 96, 70], [96, 92, 90]]); box(x, y, z, .4, .5, 1.1, c, { ry, muro: true }); box(x + Math.sin(ry) * .6, y + .35, z + Math.cos(ry) * .6, .24, .6, .3, c, { ry, muro: false, rx: .4 }); for (const s of [-1, 1]) for (const e of [-1, 1]) box(x + Math.cos(ry) * .13 * s + Math.sin(ry) * .4 * e, y - .5, z - Math.sin(ry) * .13 * s + Math.cos(ry) * .4 * e, .09, .55, .09, c, { ry, muro: false, min: 1 }); }
    for (const [x, z, a] of [[x0 + 6, z1 - 6, 0], [x0 + 13, z1 - 5.6, .1], [x1 - 6, z0 + 7, 1.6], [x1 - 6, z0 + 14, 1.5]]) bancarella(x, z, a); insegna(cx, 6.4, z1 - .6, 0, 1, 11, 2.75, CELLE.o[6], TINTE.rosa); for (const k of [-1, 1]) box(cx + k * 6, .16, z1 - .8, .4, 7.6, .4, V); box(cx, 7.7, z1 - .8, 12.4, .3, .4, V, { muro: false });
    bandierine([cx - 6, 7.4, z1 - 1], [gx, 5.6, gz]); bandierine([cx + 6, 7.4, z1 - 1], [gx, 5.6, gz]); albero(x0 + 7, z0 + 8, 9, 1); albero(x1 - 13, z0 + 5, 7, 0); erbaccia(cx, cz, 22, 19); falo(cx + 5, cz + 6); siede(cx + 6.7, cz + 6.4, -1.7); siede(cx + 4, cz + 7.6, 2.6); parla(gx - 6.4, gz, 1.5, 2); cassa(gx + 1.6, .6, gz + 1); tenda(x0 + 8, cz + 3, .5); macerie(x1 - 5, cz, 2.8, 1.3); agganci.push({ x: RX, y: Y0 + .6, z: RZ });
  }
  function scalo(x0, z0, x1, z1) {   // lo scalo: binari, vagoni, la cisterna dell'acqua
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4); const bin = [z0 + 8, z0 + 15, z0 + 22];
    for (const z of bin) { for (const k of [-.72, .72]) box(cx, .2, z + k, x1 - x0 - 3, .12, .09, C.ruggine, { muro: false }); for (let x = x0 + 2; x < x1 - 2; x += .95) box(x, .17, z, .26, .06, 2.1, C.legno, { muro: false, min: 1 }); }
    const vag = (x, z, c, aperto) => { box(x, .75, z, 9.4, .3, 2.7, C.scuro, { muro: true }); for (const k of [-3.2, 3.2]) for (const e of [-.72, .72]) { box(x + k - .7, .3, z + e, .75, .75, .16, C.ferro, { muro: false }); box(x + k + .7, .3, z + e, .75, .75, .16, C.ferro, { muro: false }); } muro(x - 4.7, z - 1.35, x + 4.7, z + 1.35, .16, 1.05); if (aperto === 2) { cil2(x, 2.35, z, 1.25, 9, c); muro(x - 4.5, z - 1.1, x + 4.5, z + 1.1, 1, 3.5); return; } for (const e of [-1.3, 1.3]) { if (e > 0 || !aperto) box(x, 1.05, z + e, 9.4, 2.6, .1, c, { muro: true }); else { box(x - 3.1, 1.05, z + e, 3.2, 2.6, .1, c, { muro: true }); box(x + 3.1, 1.05, z + e, 3.2, 2.6, .1, c, { muro: true }); } for (let i = 0; i < 10; i++) box(x - 4.5 + i, 1.05, z + e * 1.05, .1, 2.6, .06, c.map(q => q * .7), { muro: false, min: 1 }); } for (const e of [-4.65, 4.65]) box(x + e, 1.05, z, .1, 2.6, 2.7, c, { muro: true }); box(x, 3.65, z, 9.6, .14, 2.9, c.map(q => q * .8), { muro: true }); if (aperto) { box(x + 3, 1.05, z + .4, 1, .4, 1.8, C.legno); luce(x, z - 2, 6, TINTE.ambra, .7); siede(x - 1, z, Math.PI, 1.05); } };
    vag(cx - 12, bin[0], [142, 64, 48], 0); vag(cx + 1, bin[0], [88, 110, 104], 1); vag(cx + 14, bin[1], [160, 124, 70], 0); vag(cx - 4, bin[1], [130, 122, 108], 2); vag(cx - 14, bin[2], [100, 92, 84], 1); vag(cx + 8, bin[2], [140, 70, 50], 0);
    const wx = x0 + 9, wz = z1 - 8; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { box(wx + a * 2, .16, wz + b * 2, .3, 9, .3, C.ruggine); asta([wx + a * 2, 1, wz + b * 2], [wx - a * 2, 8, wz + b * 2], .06, C.ruggine, 0, .06, false); } box(wx, 9.1, wz, 5, .2, 5, C.legno, { muro: true }); cil(wx, 9.3, wz, 2.2, 3.4, C.legno, { n: 14 }); cil(wx, 12.7, wz, 2.4, 1.2, C.ruggine, { n: 14, r2: .1, muro: false }); agganci.push({ x: wx + 2.2, y: 9.3, z: wz + 2.2 }); cassa(wx - 2, 9.3, wz - 2);
    casa(x1 - 8, z1 - 8, 11, 11, 2, 0); erbaccia(cx, cz, 22, 18); falo(cx, z1 - 7); siede(cx + 1.8, z1 - 7.4, -1.4); siede(cx - 1.4, z1 - 5.9, 2.2); tenda(cx - 5, z1 - 6, .4); albero(cx + 4, z1 - 12, 7, 1); macerie(x1 - 6, z0 + 6, 3.4, 1.6); parla(cx - 6, z1 - 11, 2, 2);
  }
  function cil2(x, y, z, r, h, col) { const S = sacco('pezzi'), n = 12; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (q, k) => [x + (k - .5) * h, y + Math.sin(q) * r, z + Math.cos(q) * r]; quad(S, P(a, 0), P(a, 1), P(b, 1), P(b, 0), col); quad(S, [x - h / 2, y, z], P(a, 0), P(b, 0), P(b, 0), col); quad(S, [x + h / 2, y, z], P(b, 1), P(a, 1), P(a, 1), col); } }
  function bosco(x0, z0, x1, z1) {   // il parco: il verde si e' ripreso tutto. Serra, stagno, orti, tendopoli
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4); for (let i = 0; i < (hi ? 26 : 16); i++) { const x = Rr(x0 + 4, x1 - 4), z = Rr(z0 + 4, z1 - 4); if (Math.hypot(x - cx, z - cz) < 13 || Math.abs(x - cx) < 2.5) continue; albero(x, z, Rr(6, 12), R() < .75 ? 1 : 0); }
    suolo(cx - 6, cz - 5, cx + 6, cz + 5, .2, 3); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; box(cx + Math.cos(a) * 7.4, .16, cz + Math.sin(a) * 6.4, Rr(.7, 1.3), Rr(.25, .6), Rr(.7, 1.2), C.cemento, { muro: false, ry: R() * 3, rx: Rr(-.2, .2) }); piante.push([cx + Math.cos(a) * 6.6, .16, cz + Math.sin(a) * 5.6, Rr(.8, 1.6), scegli([0, 0, 1]), a, 1, R()]); }
    // la serra: archi di ferro, vetri rimasti, l'orto dentro
    const sx = x0 + 11, sz = z1 - 12; for (let i = 0; i <= 6; i++) { const z = sz - 6 + i * 2; let p = null; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI, q = [sx - Math.cos(a) * 3.6, .16 + Math.sin(a) * 3.7, z]; if (p) asta(p, q, .06, [176, 178, 164], 0, .06, false); p = q; } } for (let i = 0; i < 6; i++) for (let k = 0; k < 8; k++) if (R() < .45) { const a = (k + .5) / 8 * Math.PI; box(sx - Math.cos(a) * 3.6, .1 + Math.sin(a) * 3.7, sz - 5 + i * 2, .03, 1.35, 1.9, [128, 152, 146], { muro: false, rz: a - Math.PI / 2 + Math.PI / 2 * 0 }); } for (const k of [-1.7, 1.7]) { box(sx + k, .16, sz, 1.3, .4, 11, C.legno, { muro: true }); for (let i = 0; i < 16; i++) piante.push([sx + k + Rr(-.4, .4), .5, sz - 5 + i * .66, Rr(.6, 1.1), scegli([0, 2, 6]), R() * 6, .8, R()]); } parla(sx, sz + 3, 3, 1); parla(sx, sz - 4, 0, 1);
    for (let i = 0; i < 5; i++) tenda(x1 - 9 + Rr(-3, 3), z1 - 8 - i * 6.5, Rr(0, 6)); falo(x1 - 13, z1 - 15); for (let k = 0; k < 4; k++) { const a = k * 1.57; siede(x1 - 13 + Math.cos(a) * 1.9, z1 - 15 + Math.sin(a) * 1.9, Math.atan2(-Math.cos(a), -Math.sin(a))); } panni([x1 - 6, 3.4, z1 - 12], [x1 - 13, 3.2, z1 - 22]); box(x1 - 6, .16, z1 - 12, .1, 3.3, .1, C.legno, { muro: false }); box(x1 - 13, .16, z1 - 22, .1, 3.1, .1, C.legno, { muro: false });
    erbaccia(cx, cz + 18, 22, 14); erbaccia(cx, cz - 18, 22, 16); erbaccia(cx + 14, cz, 8, 10); erbaccia(cx - 14, cz, 8, 10); autoMorta(x0 + 9, z0 + 9, .6); casa(x1 - 9, z0 + 9, 11, 10, 2, 2); cassa(cx - 9, .3, cz + 2); macerie(x0 + 14, cz - 14, 3, 1.4);
    // il gazebo
    cil(cx, .16, z0 + 17, 3.6, .5, [176, 164, 140], { n: 8, muro: false }); muro(cx - 3, z0 + 14, cx + 3, z0 + 20, .16, .66, 'suolo'); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; box(cx + Math.cos(a) * 3.2, .66, z0 + 17 + Math.sin(a) * 3.2, .16, 2.8, .16, [196, 184, 158], { muro: true }); } cil(cx, 3.4, z0 + 17, 4, 1.7, C.rame, { n: 8, r2: .2, muro: false }); parla(cx, z0 + 17, 0, 2, .66);
  }
  function cratere(x0, z0, x1, z1) {   // dove e' caduta. L'orlo di roccia, la pozza che brilla, l'aereo piantato dentro
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4); suolo(cx - 8.6, cz - 8.6, cx + 8.6, cz + 8.6, .22, 5); luce(cx, cz, 24, TINTE.verde, 1.2); for (let i = 0; i < 5; i++) alone(cx + Rr(-5, 5), 1.4, cz + Rr(-5, 5), 5, [110, 255, 90], .3); for (let i = 0; i < 6; i++) vapore.push([cx + Rr(-6, 6), .2, cz + Rr(-6, 6)]);
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, r = 10.4, h = 1.5 + Math.sin(a * 3) * .5 + R() * .5; if (Math.abs(Math.sin(a) - 1) < .06) continue; box(cx + Math.cos(a) * r, .1, cz + Math.sin(a) * r, 3.4, h, 2.6, [118, 102, 82], { muro: false, ry: -a + 1.57, t: .5, rx: Rr(-.2, .1) }); box(cx + Math.cos(a) * (r + 2), .1, cz + Math.sin(a) * (r + 2), 3.2, h * .5, 2.6, [134, 114, 90], { muro: false, ry: -a + 1.57, t: .5 }); const q = [cx + Math.cos(a) * r, cz + Math.sin(a) * r], e = [cx + Math.cos(a) * (r + 2), cz + Math.sin(a) * (r + 2)]; muro(q[0] - .9, q[1] - .9, q[0] + .9, q[1] + .9, 0, Math.min(1.1, h * .7), 'roccia'); muro(e[0] - .9, e[1] - .9, e[0] + .9, e[1] + .9, 0, .55, 'roccia'); if (i % 3 === 0) macerie(cx + Math.cos(a) * (r + 3.6), cz + Math.sin(a) * (r + 3.6), 1.7, .7, 1); }
    // l'aereo: il muso nella pozza, la coda in aria
    { const Fx = [186, 178, 162]; let p = null; for (let i = 0; i <= 9; i++) { const t = i / 9, q = [cx - 1 + t * 15, 1.2 + t * 10, cz + 2 - t * 4], r2 = i === 0 ? .7 : i > 7 ? 1.7 - (i - 7) * .5 : 1.75; if (p) { tuboRotto(p, q, p[3], r2, Fx, i); } p = [...q, r2]; } const a = [cx + 5, 5, cz + .6]; for (const k of [-1, 1]) { const S = sacco('pezzi'), b = [a[0] + 3.4, a[1] + 1.4, a[2] + k * (k > 0 ? 9 : 5)]; quad(S, [a[0] - 1.6, a[1] - 1.2, a[2] + k], [a[0] + 2.4, a[1] + 1.2, a[2] + k], [b[0] + 1, b[1] + .6, b[2]], [b[0] - .6, b[1] - .5, b[2]], Fx); quad(S, [b[0] - .6, b[1] - .7, b[2]], [b[0] + 1, b[1] + .4, b[2]], [a[0] + 2.4, a[1] + 1, a[2] + k], [a[0] - 1.6, a[1] - 1.4, a[2] + k], Fx.map(q => q * .7)); } box(cx + 13.6, 11.4, cz - 1.8, 2.4, 4.6, .22, [160, 66, 50], { muro: false, t: .55, rz: -.6 }); box(cx + 13.6, 10.8, cz - 1.8, 1.8, .16, 7, Fx, { muro: false, rz: .58 }); muro(cx + 1, cz - 1.4, cx + 5, cz + 3, 0, 5); agganci.push({ x: cx + 10, y: 10.6, z: cz - .8 }); cassa(cx + 5.8, 7.3, cz + .2); muro(cx + 4.6, cz - 1.2, cx + 8, cz + 1.8, 6.4, 7.25, 'suolo'); }
    for (const [x, z, a] of [[x0 + 7, z0 + 9, .5], [x1 - 7, z1 - 8, 2.2], [x0 + 8, z1 - 10, 1]]) autoMorta(x, z, a); tram(x0 + 6, cz + 6, .16); carro(cx + 4, z1 - 11, 1.2); rudere(x1 - 9, z0 + 10, 14, 15); rudere(x0 + 9, z0 + 24, 12, 12); casa(cx - 6, z1 - 9, 11, 11, 2, 0); erbaccia(cx, z1 - 14, 21, 11); erbaccia(cx, z0 + 14, 21, 11); albero(x1 - 8, cz + 12, 8, 0); albero(x0 + 16, z0 + 8, 7, 0); albero(x1 - 6, cz + 20, 6, 0); parla(cx + 1, z1 - 4.5, 3, 3);
  }
  function tuboRotto(a, b, r1, r2, col, seme2) { const S = sacco('pezzi'), d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new T.Vector3().crossVectors(d, new T.Vector3(0, 0, 1)).normalize(), t = new T.Vector3().crossVectors(s, d), n = 12, P = (o, q, r) => [o[0] + (s.x * Math.cos(q) + t.x * Math.sin(q)) * r, o[1] + (s.y * Math.cos(q) + t.y * Math.sin(q)) * r, o[2] + (s.z * Math.cos(q) + t.z * Math.sin(q)) * r]; for (let i = 0; i < n; i++) { if ((i * 7 + seme2 * 5) % 11 === 0) continue; const p = i / n * 6.2832, q = (i + 1) / n * 6.2832, c = i === 3 || i === 9 ? [150, 66, 50] : (i + seme2) % 5 === 0 ? col.map(v => v * .7) : col; quad(S, P(a, p, r1), P(b, p, r2), P(b, q, r2), P(a, q, r1), c); } }
  function benzinaio(x0, z0, x1, z1) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4); box(cx - 3, 4.6, cz + 5, 15, .7, 9, [190, 70, 52], { muro: true, rz: .05 }); box(cx - 3, 4.5, cz + 9.6, 15.2, .8, .2, [206, 190, 156], { muro: false, rz: .05 }); for (const a of [-7, 1]) for (const b of [2.4, 7.6]) box(cx + a, .16, cz + b, .4, 4.5, .4, C.bianco); for (const a of [-7, -3, 1]) { box(cx + a, .16, cz + 5, .8, 1.8, .55, [180, 66, 50]); box(cx + a, 1.2, cz + 5.3, .5, .4, .04, [70, 74, 70], { muro: false }); } casa(cx + 1, cz - 9, 13, 9, 1, 0, { intera: 1 }); autoMorta(cx - 5, cz + 8.4, 1.5); autoMorta(cx + 6, cz + 13, .3); insegna(x0 + 2, 8, cz + 13, -1, 0, 4, 8, CELLE.v[2], TINTE.rosso); box(x0 + 2.4, .16, cz + 13, .4, 12, .4, C.ferro); erbaccia(cx, cz, 13, 20); macerie(x1 - 5, cz + 1, 3, 1.4); falo(cx + 5, cz + 3); siede(cx + 6.4, cz + 4, -2); siede(cx + 3.6, cz + 2, .9); cassa(cx - 3, 5.45, cz + 5); agganci.push({ x: cx - 6, y: 5.3, z: cz + 6 }); parla(cx - 1, cz - 2.4, 0, 2); for (let i = 0; i < 9; i++) cil(cx + 7 + (i % 3) * .7, .16 + (i / 3 | 0) * .24, cz - 2, .34, .24, [44, 41, 38], { n: 9, muro: i < 3 }); }
  function sfasciacarrozze(x0, z0, x1, z1) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const x = x0 + 6 + i * 6, z = z0 + 9 + j * 13, n = 1 + (R() * 3.4 | 0); if (R() < .15) continue; for (let k = 0; k < n; k++) autoMorta(x + Rr(-.2, .2), z, Rr(-.12, .12) + (k % 2 ? Math.PI : 0), undefined, .16 + k * 1.02); } erbaccia(cx, cz, 22, 20); const gx = cx + 3, gz = cz + 4; for (const s of [-1, 1]) box(gx + s * 9, .16, gz, .8, 12, .8, [190, 142, 56]); box(gx, 12, gz, 20, 1, 1.2, [190, 142, 56], { muro: true }); asta([gx - 3, 12, gz], [gx - 3, 6.4, gz], .05, C.nero, 0, .05, false); cil(gx - 3, 5.9, gz, 1.2, .5, C.ferro, { n: 10, muro: false }); agganci.push({ x: gx, y: 13, z: gz }); falo(x0 + 9, z1 - 5); siede(x0 + 10.7, z1 - 5, -1.5); tenda(x0 + 5, z1 - 6, .2); }
  function presidio(x0, z0, x1, z1) { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; suolo(x0 + 1, z0 + 1, x1 - 1, z1 - 1, .175, 4); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = x0 + 10 + i * 12, z = z0 + 11 + j * 13; box(x, .16, z, 6, 2, 9, C.tela, { muro: true }); box(x, 2.16, z, 6.4, 1.5, 9.4, C.tela, { t: .3, muro: false }); box(x, .16, z + 4.55, 1.6, 1.9, .06, [54, 50, 40], { muro: false }); } for (let x = x0 + 3; x < x1 - 3; x += 1.5) { if (Math.abs(x - cx) < 4) continue; for (let k = 0; k < 3; k++) box(x + (k % 2) * .4, .16 + k * .3, z1 - 3, 1.4, .3, .7, [150, 134, 102], { muro: false, ry: Rr(-.08, .08) }); muro(x - .75, z1 - 3.4, x + .75, z1 - 2.6, .16, 1.06, 'sacchi'); } carro(cx + 12, z1 - 9, 2.9); carro(cx - 13, z1 - 9, .3); box(x1 - 6, .16, z1 - 7, 2.6, 7, 2.6, C.legno, { muro: false, t: .8 }); muro(x1 - 7.2, z1 - 8.2, x1 - 4.8, z1 - 5.8, 0, 7.2); box(x1 - 6, 7.2, z1 - 7, 4, .2, 4, C.legno, { muro: true }); box(x1 - 6, 9.4, z1 - 7, 4.4, .12, 4.4, C.ruggine, { muro: false }); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(x1 - 6 + a * 1.9, 7.4, z1 - 7 + b * 1.9, .12, 2, .12, C.legno, { muro: false }); agganci.push({ x: x1 - 6, y: 7.4, z: z1 - 7 }); cassa(x1 - 6.6, 7.4, z1 - 7.6); erbaccia(cx, cz, 21, 20); albero(x0 + 5, z1 - 6, 7, 0); }

  /* le strade: quello che ci e' caduto sopra */
  async function strade(libera) {
    const via = (x, z, m) => libera(x, z) && !scatole.some(b => b.y1 > .4 && b.y0 < 2 && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m);
    for (let k = 0; k < 90; k++) { const v = R() < .55, [c, w] = scegli(v ? VX : VZ), p = Rr(-108, 128), u = (R() < .5 ? -1 : 1) * Rr(w * .28, w * .5), x = v ? c + u : p, z = v ? p : c + u; if (Math.abs(x) > 144 || !via(x, z, 1.5) || (Math.abs(x) < 6 && z > 128)) continue; macerie(x, z, Rr(1, 2.1), Rr(.4, 1.3), 0, 0); if (k % 20 === 0) await respiro(); }
    for (const [c, w] of VX) for (let z = -108; z < 160; z += 7) { for (let i = 0; i < (hi ? 7 : 3); i++) { const u = (R() < .5 ? -1 : 1) * (w / 2 - R() * R() * w * .5), t = R(), cel = t < .5 ? 0 : t < .75 ? 1 : t < .87 ? 5 : 6; piante.push([c + u, 0, z + Rr(-4, 4), cel === 5 ? .3 : Rr(.3, .8), cel, R() * 6, cel === 5 ? .3 : Rr(.6, 1.1), R()]); } }
    await respiro();
    for (const [c, w] of VZ) for (let x = -112; x < 147; x += 7) for (let i = 0; i < (hi ? 7 : 3); i++) { const u = (R() < .5 ? -1 : 1) * (w / 2 - R() * R() * w * .5), t = R(), cel = t < .5 ? 0 : t < .75 ? 1 : t < .87 ? 5 : 2; piante.push([x + Rr(-4, 4), 0, c + u, cel === 5 ? .3 : Rr(.3, .8), cel, R() * 6, cel === 5 ? .3 : Rr(.6, 1.1), R()]); }
    tram(-3.6, 72, .12); for (const [x, z, yaw, n] of [[7, 118, 1, 2], [-8.6, 101, 2, 2], [8.8, 84, 4, 3], [-8.4, 58, 1, 2], [8.6, 44, 3, 2], [-8.8, 33, 0, 2], [-62, 90, 1, 2], [64, 116, 2, 2]]) parla(x, z, yaw, n, Math.abs(x) > 7.5 && Math.abs(x) < 20 ? .16 : 0);
    falo(-8.8, 116); siede(-10.2, 116.6, 1.6); siede(-8.4, 117.8, 3); falo(9, 66); siede(9.6, 67.8, -2.8); bancarella(9.3, 109, 1.57); bancarella(-9.3, 88, -1.57); bancarella(9.3, 50, 1.57); bancarella(-9.4, 42, -1.57); for (let z = 112; z > 34; z -= 13) bandierine([-9.6, 6.4 + R(), z], [9.6, 6.4 + R(), z + Rr(-3, 3)]); for (let z = 106; z > 34; z -= 17) panni([-9.8, 8.6 + R() * 2, z], [9.8, 8.8 + R() * 2, z + Rr(-3, 3)]);
  }

  /* ---------------- il cortile del bunker: si parte da qui ---------------- */
  function cortile(x0, z0, x1, z1, i) {
    lastra(x0, z0, x1, z1);
    if (i === 2) { palazzo(-41, 148, 27, 28, 24, { tinta: 'ambra' }); const p0 = palazzo(-19.5, 155, 13, 14, 15, { tinta: 'ciano', intero: 1 }); cassa(-19.5, p0.H + .1, 155); macerie(-16, 139, 3.2, 1.2); falo(-13, 144.5); tenda(-17, 143.6, .5); siede(-14.4, 145.6, 2.4); siede(-11.8, 143.6, -1); panni([-26, 4.4, 133], [-13.4, 4, 137]); erbaccia(-34, 132.5, 9, 14); }
    else { palazzo(39, 148, 27, 28, 28, { tinta: 'rosso' }); palazzo(18.5, 155, 13, 14, 12, { tinta: 'ambra' }); macerie(14, 137, 3.4, 1.4); autoMorta(17, 143, 1.1); erbaccia(20, 134, 9, 14); parla(12.4, 134, .4, 2); }
    if (i === 3) {   // il portale del bunker, in fondo al viale
      box(-6.6, 0, 163, 4, 9, 3, C.cemento); box(6.6, 0, 163, 4, 9, 3, C.cemento); box(0, 6.4, 163, 9.2, 2.6, 3, C.cemento); box(0, 0, 164.1, 9.2, 6.4, .6, C.nero, { muro: true });
      cilZ(0, 3.2, 163.6, 2.9, .5, C.ferro, 24); cilZ(0, 3.2, 163.3, 2.3, .4, C.ruggine, 24); cilZ(0, 3.2, 163.05, .5, .5, C.ferro, 12); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; asta([Math.cos(a) * .4, 3.2 + Math.sin(a) * .4, 162.8], [Math.cos(a) * 2, 3.2 + Math.sin(a) * 2, 162.8], .09, C.ferro); }
      box(0, 6.2, 161.9, 8.4, .12, .12, TINTE.ambra, { em: .8, muro: false }); insegna(0, 7.7, 161.4, 0, -1, 7.6, 1.9, CELLE.o[13], TINTE.ambra); luce(0, 158, 11, TINTE.ambra, .9); alone(0, 6.2, 161.5, 4, TINTE.ambra, .5);
      for (const k of [-1, 1]) { box(k * 9.6, 0, 157, .5, 1.1, 8, C.giallo || [150, 120, 40]); }
      // il chiosco del robot gentile
      box(-6.3, .0, 143.5, 3.6, 2.9, 2.4, C.ruggine, { muro: true }); box(-4.4, 1.05, 143.5, .5, .1, 2.2, C.legno, { muro: false }); box(-4.46, 1.2, 143.5, .06, 1.2, 1.9, TINTE.ambra, { em: .16, muro: false }); box(-5.4, 2.9, 143.5, 5.6, .14, 3.1, C.rosso, { muro: false }); insegna(-4.3, 3.45, 143.5, 1, 0, 3.4, .85, CELLE.o[5], TINTE.rosa); luce(-3, 143.5, 8, TINTE.ambra, 1);
    }
  }
  function cilZ(x, y, z, r, h, col, n) { const S = sacco('pezzi'); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (q, k) => [x + Math.cos(q) * r, y + Math.sin(q) * r, z + (k - .5) * h]; quad(S, P(a, 0), P(b, 0), P(b, 1), P(a, 1), col); quad(S, [x, y, z - h / 2], [x, y, z - h / 2], P(b, 0), P(a, 0), col); } }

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
    // chi e' rimasto si trova qui: tende, fuochi, bandierine, il tram fermo, un albero che ce l'ha fatta
    for (const [x, z, a] of [[-34, 4, .3], [-39, -1, 1.2], [-30, 11, 2.4], [31, 9, -.4], [36, -40, 2], [-33, -43, .8]]) tenda(x, z, a);
    for (const [x, z] of [[-34, -3.5], [30, 3], [-26, -38], [33, -33]]) { falo(x, z); for (let k = 0; k < 3; k++) { const a = k * 2.1 + x; siede(x + Math.cos(a) * 1.9, z + Math.sin(a) * 1.9, Math.atan2(-Math.cos(a), -Math.sin(a))); } }
    bandierine([-24, 8.2, 8], [0, 7.5, -18]); bandierine([24, 8.2, 8], [0, 7.5, -18]); bandierine([-24, 8.2, -44], [0, 7.5, -18]); bandierine([24, 8.2, -44], [0, 7.5, -18]);
    tram(-12, 12.5, Math.PI / 2 + .08); tram(27, -47.5, Math.PI / 2 - .1); albero(-20, -14, 9, 1); albero(22, -4, 7.5, 1); albero(19, -36, 6, 0);
    for (const [x, z, r2, h] of [[-46, 12, 4.6, 2.2], [47, 12, 4, 1.8], [-44, -47, 5, 2.4], [44, -46, 4.4, 2]]) macerie(x, z, r2, h);
    // la statua di Edward, caduta di faccia
    { const x = 14, z = 9; box(x, .16, z, 3.4, 1.6, 3.4, C.cemento); box(x, 1.76, z, 2.4, .5, 2.4, C.bianco); box(x - .5, 2.2, z, .5, 1.7, .6, C.rame, { muro: false, rz: .1 }); box(x + .5, 2.2, z, .5, 1.1, .6, C.rame, { muro: false }); box(x + 5.2, .5, z + .6, 4.6, 1.5, 1.8, C.rame, { muro: true, t: .8 }); cil(x + 8.4, .2, z + .7, .85, 1.5, C.rame, { n: 9, r2: .7 }); box(x + 8.4, .7, z - .1, .3, .3, .3, TINTE.rosso, { em: .4, muro: false }); }
    for (let k = 0; k < 9; k++) erbaccia(-50 + R() * 100, R() < .5 ? 12 + R() * 4 : -50 + R() * 4, 6, 9); erbaccia(0, -18, 24, 26, 9);
    bancarella(-8, 5, 0); bancarella(8.4, 2, .4); bancarella(-20, -30, 1.4); parla(-7, 7.4, 3.1, 2); parla(8, 4.6, 3, 2); parla(-14, -8, 1, 3); parla(12, -9, 4, 2); parla(5, -31, 0, 3); parla(-9, -33, 2, 2);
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
    insegna(cx, 5.1, z1 + .4 - 3, 0, 1, 9, 2.25, CELLE.o[15], TINTE.ambra); cassa(cx, .3, z0 + 5);
    for (const [x, z] of [[cx - 5, cz + 17], [cx + 6, cz - 17]]) { falo(x, z); siede(x + 1.8, z, -1.57); siede(x - 1.2, z + 1.5, 2.4); } for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [0, -1], [1, 1]]) parla(cx + i * 9, cz + j * 9.4, Math.atan2(i, j), 1 + (i + j > 0)); erbaccia(cx, cz, 19, 34); panni([x0 + 4, 5, cz - 9], [cx - 3, 5.4, cz - 11]); panni([cx + 4, 5.2, cz + 10], [x1 - 4, 5, cz + 8]); macerie(x0 + 6, cz, 2.6, 1); autoMorta(cx + 16, cz + 1, .1);
  }

  /* ---------------- il quartiere neon: vicoli stretti, passerelle, il tetto ---------------- */
  function quartiereNeon(x0, z0, x1, z1) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = [[18, 9, 15], [22, 0, 26], [13, 24, 20]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (i === 1 && j === 1) continue; palazzo(cx + (i - 1) * 14.6, cz + (j - 1) * 14.3, 10.6, 10.6, H[i][j], { stile: i === 1 ? 1 : 0 }); }
    // il pozzo in mezzo: quattro muri di insegne
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([i, j], k) => { insegna(cx + i * 8.9, 8.6, cz + j * 8.6, -i, -j, 8, 8, CELLE.s[k], TINTE[['rosa', 'ciano', 'viola', 'blu'][k]], .5); bandiera(cx + i * 9.2 + j * 3.4, 15.5, cz + j * 9 + i * 3.4, -i, -j, 1.6, 6.4, CELLE.v[k * 3 + 1], TINTE[['ciano', 'rosa', 'ambra', 'rosa'][k]]); });
    for (let k = 0; k < 10; k++) cavo([cx + Rr(-9, 9), Rr(6, 13), cz - 9], [cx + Rr(-9, 9), Rr(6, 13), cz + 9], Rr(.5, 1.6), k % 4 ? C.nero : scegli([TINTE.rosa, TINTE.ciano]), .03, k % 4 ? 0 : .5);
    macerie(cx - 7, cz + 7, 2.4, 1); macerie(cx + 7.4, cz - 7, 2.6, 1.3); erbaccia(cx, cz, 9, 16); falo(cx + 4, cz + 5.5); siede(cx + 5.6, cz + 6, -1.8); parla(cx - 4, cz - 5.6, 1, 2); panni([cx - 9, 7, cz - 3], [cx + 9, 7.4, cz - 4]);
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
    albero(cx - 3, cz + 6, 11, 1); albero(cx + 17, cz + 2, 7, 1); albero(cx - 18, cz - 4, 8, 0); erbaccia(cx, cz, 9, 30, 6); erbaccia(cx - 16, cz, 8, 26, 6); erbaccia(cx + 16, cz, 8, 26, 6); macerie(cx + 5.5, cz - 5, 2.8, 1.5); macerie(cx - 5.4, cz + 9, 2.6, 1.3); macerie(cx + 12, cz + 9, 3.4, 1.6); siede(cx + 3, cz - 4.7, Math.PI); siede(cx - 3.4, cz - 1, Math.PI); siede(cx + 3.6, cz + 2.4, Math.PI); parla(cx + 1, cz - 10.4, Math.PI, 1);
    for (let i = 0; i < 7; i++) { const x = cx - 3 + i, h = 1.6 + (i * 7 % 3) * .8; for (let k = 0; k < h; k++) tv(x, 1.76 + k * .72 - 1.1 * (Math.abs(i - 3) > 1.6 ? 1 : 0), cz - 15.6, (i * 3 + k) % 4 === 0); } cassa(cx, 1.8, cz - 14.4); agganci.push({ x: cx + 8.6, y: 22.2, z: cz + 17.6 }); lampione(cx - 14, cz + 1, 'verde', 6); lampione(cx + 14, cz + 1, 'verde', 6);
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
    erbaccia(cx, cz, 10, 36, 5); erbaccia(cx, cz - 6, 20, 30, 8); macerie(cx - 11, cz - 4, 3, 1.4); macerie(cx + 10, cz + 11, 3.4, 1.7); falo(cx - 9.6, cz + 7); siede(cx - 11, cz + 8.4, 2.4); siede(cx - 8, cz + 8.6, -2.4); parla(cx + 4, cz + 3, 1, 2); tenda(cx - 13, cz + 10.4, .7); autoMorta(cx + 9, cz + 1, 2.2);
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
    const xb = -137; lastra(xb, z0, x1, z1); suolo(-420, z0 - 12, xb, z1 + 12, -.4, 3); for (let q = 0; q < 5; q++) macerie(xb - 3 - R() * 16, z0 + R() * (z1 - z0), 3 + R() * 3, 1.2, 1); muro(xb - .4, z0 - 6, xb, z1 + 6, 0, 1.15, 'ringhiera');
    for (let z = z0; z < z1; z += 2.1) box(xb + .1, .16, z, .07, 1, .07, C.ferro, { muro: false }); box(xb + .1, 1.12, (z0 + z1) / 2, .1, .08, z1 - z0, C.ferro, { muro: false }); box(xb + .1, .6, (z0 + z1) / 2, .05, .05, z1 - z0, C.ferro, { muro: false });
    for (let z = z0 + 6; z < z1; z += 13) { lampione(xb + 1.6, z, 'blu', 4.6); box(xb + 4, .16, z + 6, .6, .45, 2.4, C.legno); }
    if (j === 3) { for (let s = 0; s < 16; s++) box(-131, .16, -4 - s * .52, 3, .3 * (s + 1), .54, C.cemento, { muro: true, senzaSotto: true }); box(-131, .16, -18, 8, 4.8, 11.4, C.cemento); insegna(-126.8, 3, -18, 1, 0, 8, 2, CELLE.o[1], TINTE.blu); cassa(-134, 5.05, -22); luce(-131, -18, 10, TINTE.blu, .7); lampione(-131, -18, 'blu', 3.4, 4.96); }
    if (j === 1 || j === 4) palazzo(-129, (z0 + z1) / 2, 9, 14, 12);
    barca(-148 - j * 3, z0 + 20, .4 + j); erbaccia(-133, (z0 + z1) / 2, 6, 16, 9); if (j === 2) { falo(-131, z0 + 12); siede(-132.8, z0 + 12.4, 1.6); siede(-130, z0 + 13.8, -2.6); tenda(-128, z0 + 15, .2); albero(-130, z1 - 9, 7, 1); }
  }

  /* ---------------- LA EDWARD INDUSTRIES: il capannone dove fanno le margherite, sotto la torre. Si entra dal portone nel
     muro di fondo della citta'. Dentro: le vasche, il nastro delle teste, le presse, le fornaci, e il pozzo da cui esce lui ---------------- */
  const vasche = [];
  function valle() {
    const x0 = -57.5, x1 = 55, z0 = -165, z1 = -117, xm = (x0 + x1) / 2, AL = 24; suolo(x0, z0, x1, z1, .16, 2, null, 0, 0, -142); muro(x0, z0, x1, z1, -1, .16, 'suolo'); box(xm, 0, z1, x1 - x0, .17, .3, C.bianco, { muro: false });
    const G = [48, 50, 58], G2 = [34, 35, 42], FU = [255, 104, 30], VE = [150, 255, 170];
    // la facciata: alta, cieca, con le feritoie accese
    for (const [a, b] of [[-57.5, -9], [9, 55]]) { box((a + b) / 2, .16, -118.4, b - a, AL, 1.6, G); box((a + b) / 2, 7.2, -117.5, b - a, .16, .3, TINTE.rosso, { em: .42, muro: false }); for (let x = a + 4; x < b - 2; x += 7.6) { box(x + 3.8, .16, -117.3, .9, AL, .8, G2, { muro: false }); for (const y of [11.4, 17.2]) if (R() < .8) box(x, y, -117.55, 4.4, 1.3, .1, R() < .3 ? FU : TINTE.rosso, { em: .12 + R() * .14, muro: false }); } }
    for (const k of [-1, 1]) { box(k * 9.6, .16, -118.4, 2.4, AL + 1.4, 3, G); box(k * 8.5, .4, -116.8,   .16, 12, .16, TINTE.rosso, { em: .5, muro: false }); luce(k * 7, -114, 9, TINTE.rosso, .9); alone(k * 9, 12, -116.6, 4, TINTE.rosso, .5); }
    box(0, 9.3, -118.4, 17, AL - 9.1, 1.4, G, { muro: false }); muro(-9, -119.1, 9, -117.7, 9.3, AL + .2, 'palazzo'); insegna(0, 13.8, -117.2, 0, 1, 16.4, 4.1, CELLE.o[0], TINTE.rosso, .42); insegna(0, 20, -117.2, 0, 1, 5.4, 5.4, CELLE.s[1], TINTE.rosso, .5);
    // i muri, le costole, il tetto con le capriate
    box(-56.6, .16, -142, 1.6, AL, 46, G); box(54, .16, -142, 1.6, AL, 46, G); box(xm, .16, -164.6, x1 - x0, AL, 1, G); box(xm, AL + .1, -142, x1 - x0, .7, 48, G2, { muro: true });
    for (let z = -162; z <= -121; z += 8.2) for (const k of [-1, 1]) { const x = k < 0 ? -55.4 : 52.8; box(x, .16, z, 1, AL, 1.1, G2, { muro: false }); }
    for (let x = -50; x <= 48; x += 14) { asta([x, AL - .4, -164], [x, AL - .4, -119], .28, G2); for (let z = -163; z < -121; z += 6) { asta([x, AL - .4, z], [x, AL - 3.2, z + 3], .1, G2); asta([x, AL - 3.2, z + 3], [x, AL - .4, z + 6], .1, G2); } asta([x, AL - 3.2, -161], [x, AL - 3.2, -121], .16, G2); }
    for (let x = -43; x <= 41; x += 14) for (const z of [-151, -133]) { asta([x, AL, z], [x, AL - 5, z], .04, C.nero, 0, .04, false); box(x, AL - 5.5, z, 2.6, .24, .7, [230, 220, 190], { em: .75, muro: false }); alone(x, AL - 5.7, z, 3, [255, 224, 180], .28); luce(x, z, 15, [255, 214, 168], .6); }
    // le vasche: dentro, le margherite che non sono ancora nate (gente.js · campioni)
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) { const x = k < 0 ? -50.4 : 47.9, z = -160 + i * 7; cil(x, .16, z, 1.9, .8, G2, { n: 12 }); cil(x, 5.7, z, 1.9, 1, G2, { n: 12, muro: false }); for (let q = 0; q < 4; q++) { const a = q * 1.571 + .785; asta([x + Math.cos(a) * 1.72, .9, z + Math.sin(a) * 1.72], [x + Math.cos(a) * 1.72, 5.8, z + Math.sin(a) * 1.72], .07, C.ferro, 0, .07, false); } cil(x, .96, z, 1.6, .06, VE, { em: .3, n: 12, muro: false }); cil(x, 5.62, z, 1.6, .06, VE, { em: .3, n: 12, muro: false }); luce(x - k * 1.6, z, 8, VE, .4); alone(x, 3.2, z, 3.8, VE, .2); asta([x, 6.7, z], [x, 13, z + 1], .14, C.rame, 0, .14, false); asta([x, 13, z + 1], [x + k * 5, 13.6, z + 1], .14, C.rame, 0, .14, false); vasche.push({ x, z, y: .98, k }); }
    // le fornaci, in fondo
    for (const x of [-34, 0, 32]) { box(x, .16, -163, 15, 12.5, 3, G2); for (let q = 0; q < 6; q++) box(x, 1.4 + q * 1.34, -161.35, 10.6, 1.36, .3, [255, 150 - q * 17, 60 - q * 8], { em: .56 - q * .07, muro: false }); for (let i = -4; i <= 4; i++) box(x + i * 1.25, 1.2, -161, .2, 8.4, .2, C.nero, { muro: false }); box(x, 5.2, -161, 11, .24, .24, C.nero, { muro: false }); luce(x, -156, 22, FU, 1); luce(x, -146, 26, FU, .5); alone(x, 5, -159.6, 9, FU, .5); fiamma(x - 3, 1.2, -160.6, 1.5); fiamma(x + 3, 1.2, -160.6, 1.7); box(x, 12.6, -163, 4, AL - 12.4, 2.6, C.ruggine, { muro: false }); }
    insegna(0, 17.6, -160.9, 0, 1, 26, 6.5, CELLE.o[0], TINTE.rosso, .42);
    // le presse: il telaio qui, la testa che batte la muove notte.js
    for (const k of [-1, 1]) { const x = k * 22 - 1.2; for (const q of [-1, 1]) box(x + q * 3.6, .16, -153, 1.2, 12, 1.6, C.ferro); box(x, 11, -153, 9.4, 1.8, 2.4, C.ferro, { muro: false }); box(x, .16, -153, 6, 1.1, 3.4, G2); box(x, 1.28, -153, 5.4, .06, 2.8, FU, { em: .5, muro: false }); luce(x, -150, 6, FU, .5); presse.push({ x, z: -153 }); }
    // il pozzo: strisce gialle e nere attorno al posto da cui sale
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; box(Math.cos(a) * 6.4, .165, -150 + Math.sin(a) * 5, 1.1, .03, .7, k % 2 ? [220, 170, 40] : C.nero, { ry: -a, muro: false, em: k % 2 ? .12 : 0 }); }
    // i ripari: macchine ferme, in cerchio
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, x = Math.cos(a) * 19, z = -140 + Math.sin(a) * 11.5; box(x, .16, z, 3.2, 2, 3.2, G); box(x, 2.16, z, 3.3, .08, 3.3, TINTE.rosso, { em: .3, muro: false }); box(x, 2.24, z, 1.4, .7, 1.4, G2, { muro: false }); cavo([x, 2.6, z], [x * 1.4, 9, z], 1.4); luce(x, z, 6, TINTE.rosso, .5); }
    // le passerelle sui lati lunghi, con le scale: dall'alto si spara meglio
    for (const k of [-1, 1]) { const x = k < 0 ? -44.4 : 41.9; box(x, 6.2, -141, 3, .3, 30, C.ferro, { muro: true }); for (const q of [-1, 1]) { box(x + q * 1.45, 7.1, -141, .07, .07, 30, C.ferro, { muro: false }); for (let z = -155; z <= -127; z += 3.5) box(x + q * 1.45, 6.5, z, .06, .7, .06, C.ferro, { muro: false }); } for (let s = 0; s < 20; s++) box(x, .16, -120.8 - s * .28 - .0, 2.6, .3 * (s + 1), .3, C.ferro, { muro: true, senzaSotto: true }); box(x, 5.86, -126.4, 2.6, .34, 1.2, C.ferro, { muro: true }); for (let z = -150; z <= -130; z += 10) box(x, .16, z, .4, 6, .4, C.ferro); agganci.push({ x, y: 6.9, z: -140 }); }
    for (const z of [-128, -156]) asta([-55, 14.4, z], [52, 14.4, z], .13, C.ferro, 0, .13, false);   // il binario delle teste
    for (const [x, y] of [[-20, 8.6], [20, 8.6]]) { box(x, y, -120, 5, 3, .3, C.nero, { muro: false }); insegna(x, y + 1.5, -120.25, 0, -1, 4.6, 2.7, CELLE.s[1], TINTE.rosso, .4); }
    // la torre: gradoni di vetro e acciaio, piu' alta delle nuvole
    let w = 62, y = 0; for (const h of [22, 28, 26, 20, 13]) { corpoLontano(0, -206, w, w * .8, y, h, 1, TINTE.rosso, [52, 54, 62]); for (const k of [-1, 1]) for (const q of [-1, 1]) boxL(k * w * .5, y, -206 + q * w * .4, 2.2, h, 2.2, [40, 42, 48]); boxL(0, y + h - .5, -206, w + 2.4, 1.2, w * .8 + 2.4, [60, 20, 20], .0); boxL(0, y + h - .1, -206 + w * .4 + 1.3, w + 2, .5, .3, TINTE.rosso, .9); y += h; w *= .76; }
    boxL(0, y, -206, 2.4, 22, 2.4, [60, 62, 70]); for (let i = 0; i < 3; i++) alone(0, y + 7 + i * 7, -206, 9 - i * 2, TINTE.rosso, .7); insegna(0, 36, -186.6, 0, 1, 34, 8.5, CELLE.o[0], TINTE.rosso, .8); insegna(0, 11.5, -180.8, 0, 1, 17, 17, CELLE.s[1], TINTE.rosso, .6);
  }
  function boxL(x, y, z, w, h, d, col, em = 0) { box(x, y, z, w, h, d, col, { em, muro: false }); }
  function corpoLontano(x, z, w, d, y, H, stile, acc, base) { const S = sacco('facciata'), a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, s = R(); parete(S, a, e, b, e, y, H, s, stile, acc, base, y); parete(S, b, e, b, c, y, H, s + .1, stile, acc, base, y); parete(S, b, c, a, c, y, H, s + .2, stile, acc, base, y); parete(S, a, c, a, e, y, H, s + .3, stile, acc, base, y); quad(sacco('pezzi'), [a, y + H, e], [b, y + H, e], [b, y + H, c], [a, y + H, c], [40, 42, 48]); }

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
    fasciQ.push([x + dx, y0 + h - .25, z, 2.5, h - .2, c]);
  }
  const auto = (x, z, ry, c) => autoMorta(x, z, ry, c);
  async function arredo() {
    const libera = (x, z, m = 2) => !NODI.some(n => Math.hypot(n.x - x, n.z - z) < 20) && quartiere(x, z) !== 'valle' && ![100, -6, -90].some(q => Math.abs(x - 60) < 9 && z < q + 5 && z > q - 21);
    VX.forEach(([c, w]) => { for (let z = 158, k = 0; z > -110; z -= 19, k++) { if (VZ.some(([q, u]) => Math.abs(q - z) < u / 2 + 1.5) || (c === 0 && z < 20) || c === 60) continue; const s = k % 2 ? 1 : -1; if (c === 0 && z > 138) continue; const t = scegli(PALETTE[quartiere(c, z)]); const x = c + s * (w / 2 + .7); box(x, .16, z, .16, 7, .16, C.ferro, { muro: true }); box(x - s * .75, 7, z, 1.6, .1, .1, C.ferro, { muro: false }); box(x - s * 1.5, 6.9, z, .8, .1, .34, TINTE[t], { em: 1, muro: false }); alone(x - s * 1.5, 6.86, z, 2.7, TINTE[t], R() < .5 ? .6 : 0); luce(x - s * 1.5, z, 11, TINTE[t], .95); fasciQ.push([x - s * 1.5, 6.86, z, 2.5, 6.8, TINTE[t]]); } });
    await respiro();
    VZ.forEach(([c, w]) => { for (let x = -106, k = 0; x < 145; x += 21, k++) { if (VX.some(([q, u]) => Math.abs(q - x) < u / 2 + 2)) continue; const s = k % 2 ? 1 : -1, z = c + s * (w / 2 + .7), t = scegli(PALETTE[quartiere(x, c)]); box(x, .16, z, .16, 6.4, .16, C.ferro, { muro: true }); box(x, 6.4, z - s * .7, .1, .1, 1.5, C.ferro, { muro: false }); box(x, 6.3, z - s * 1.4, .34, .1, .8, TINTE[t], { em: 1, muro: false }); alone(x, 6.26, z - s * 1.4, 2.6, TINTE[t], .58); luce(x, z - s * 1.4, 10.5, TINTE[t], .9); fasciQ.push([x, 6.26, z - s * 1.4, 2.4, 6.2, TINTE[t]]); } });
    const CC = [[142, 58, 42], [92, 88, 84], [150, 134, 104], [84, 108, 110], [164, 118, 58], [104, 82, 66]];
    for (let k = 0; k < 62; k++) { const v = R() < .55, [c, w] = scegli(v ? VX : VZ), p = Rr(-100, 140), s = R() < .5 ? -1 : 1, x = v ? c + s * (w / 2 - 1.35) : p, z = v ? p : c + s * (w / 2 - 1.35); if (c === 60 && v) continue; if ((v ? VZ : VX).some(([q, u]) => Math.abs(q - p) < u / 2 + 4) || !libera(x, z) || (v && c === 0 && p < 22) || Math.abs(x) > 146 || Math.hypot(x, z - 150) < 13) continue; if (scatole.some(b => b.y1 > .3 && b.y0 < 1.2 && x > b.x0 - 2.6 && x < b.x1 + 2.6 && z > b.z0 - 2.6 && z < b.z1 + 2.6)) continue; auto(x, z, (v ? 0 : Math.PI / 2) + (s > 0 ? Math.PI : 0) + Rr(-.05, .05), scegli(CC)); }
    // ribaltata in mezzo al viale: il primo riparo che incontri
    auto(3.6, 92, .5, CC[0]); auto(-4.2, 60, 1.9, CC[3]); for (const [x, z] of [[-3, 40], [3.4, 37]]) { box(x, 0, z, 3.4, 1.05, .6, C.cemento, { t: .7 }); box(x, .4, z - .32, 3.2, .3, .05, C.nero, { muro: false }); }
    // sui marciapiedi: cassonetti, distributori, cabine, idranti, sacchi
    // le strade: macerie che ci sono scese sopra, erba, cartacce, barricate, tram
    await strade(libera);
    // i cavi e i ponticelli sopra il viale: il cielo tagliato a strisce
    for (let z = 118; z > 28; z -= 5.5) { if (VZ.some(([q, u]) => Math.abs(q - z) < u / 2 + 1)) continue; const y = Rr(7.5, 15); cavo([-10.2, y, z], [10.2, y + Rr(-2, 2), z + Rr(-4, 4)], Rr(.6, 2), C.nero, .03); if (R() < .5) { const n = 9, c = scegli([TINTE.rosa, TINTE.ambra, TINTE.ciano]); for (let i = 1; i < n; i++) { const t = i / n; box(-10.2 + 20.4 * t, y - .35 - Math.sin(t * Math.PI) * 1.2, z, .16, .22, .16, c, { em: .8, muro: false }); } } }
    for (const [z, y] of [[105, 10.5], [52, 13]]) { box(0, y, z, 21, .3, 2, C.ferro, { muro: true }); for (const k of [-1, 1]) { box(0, y + .3, z + k, 21, .06, .06, C.ferro, { muro: false }); box(0, y + 1.2, z + k, 21, .06, .06, C.ferro, { muro: false }); for (let i = -10; i <= 10; i += 2) asta([i, y + .3, z + k], [i + 1, y + 1.2, z + k], .03, C.ferro); } insegna(0, y - 1.1, z + 1.2, 0, 1, 8.4, 2.1, CELLE.o[z > 60 ? 14 : 1], z > 60 ? TINTE.ciano : TINTE.rosso); insegna(0, y - 1.1, z - 1.2, 0, -1, 8.4, 2.1, CELLE.o[10], TINTE.rosa); }
    // l'entrata della metro
    const mx = 11.5, mz = 99; box(mx, 2.9, mz, 3.4, .16, 4.6, C.nero, { muro: false }); for (const k of [-1, 1]) box(mx + k * 1.6, .16, mz, .12, 2.7, 4.4, [60, 80, 92]); box(mx, .16, mz - 2.2, 3.2, 2.7, .2, C.nero); box(mx, .2, mz + .3, 2.8, .04, 3.6, TINTE.ciano, { em: .3, muro: false }); insegna(mx - 1.8, 3.7, mz + 2, 0, 1, 1.1, 4.4 * .5, CELLE.v[15], TINTE.ciano); insegna(mx, 3.5, mz + 2.4, 0, 1, 3, .75, CELLE.o[9], TINTE.ciano); luce(mx, mz, 7, TINTE.ciano, 1);
  }
  function sfiati() { for (let k = 0; k < (hi ? 26 : 12); k++) { const v = R() < .6, [c] = scegli(v ? VX : VZ), p = Rr(-100, 135); vapore.push(v ? [c + Rr(-3, 3), .05, p] : [p, .05, c + Rr(-2, 2)]); } }

  /* ---------------- l'orizzonte: torri lontane, oltre il muro e oltre il canale ---------------- */
  function orizzonte() {
    // il muro della citta': dove il mondo finisce, i palazzi non lasciano passare
    for (const [x0, z0, x1, z1] of [[-150, 164, -9, 168], [9, 164, 150, 168], [149, -170, 153, 168], [-150, -168, 150, -164]]) muro(x0, z0, x1, z1, 0, 90, 'palazzo');
    const f = [92, 94, 102]; for (const [cc, w] of VX) { if (cc !== 0) box(cc, 0, 166, w + 2, 12, 1.4, f, { muro: false }); if (cc !== 0) box(cc, 0, -166, w + 2, 12, 1.4, f, { muro: false }); } for (const [cc, w] of VZ) box(151, 0, cc, 1.4, 12, w + 2, f, { muro: false }); box(0, 9, 166, 17, 6, 1.4, f, { muro: false });
    const n = hi ? 120 : 76; for (let k = 0; k < n; k++) { const a = k / n * 6.283, r = Rr(205, 380), x = Math.cos(a) * r * 1.05, z = Math.sin(a) * r * 1.08; if (z < -170 && Math.abs(x) < 60) continue; const w = Rr(16, 38), h = Rr(40, 105) + (r > 280 ? Rr(0, 90) : 0), t = TINTE[scegli(['ciano', 'rosa', 'ambra', 'rosso', 'blu', 'viola'])]; corpoLontano(x, z, w, Rr(16, 34), -2, h, scegli([1, 0, 2, 0]), t, scegli(BASI)); if (R() < .55) { const h2 = Rr(5, 16); corpoLontano(x + w * Rr(-.25, .25), z, w * Rr(.3, .55), 14, h - 2, h2, 5, t, scegli(BASI)); } if (R() < .6) alone(x, h, z, 4, TINTE.rosso, .7); if (R() < .3) insegna(x * (1 - w * .6 / r), h * .7, z * (1 - w * .6 / r), -Math.sign(x) * (Math.abs(x) > Math.abs(z) ? 1 : 0), -Math.sign(z) * (Math.abs(x) > Math.abs(z) ? 0 : 1), 9, 36 * Math.min(1, h / 80), scegli(CELLE.v), t, .6); }
  }

  /* ================= si chiude un isolato: i sacchi diventano geometria ================= */
  const mesh = [];
  const geo = (S, att) => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(S.p, 3)); if (S.n && S.n.length) { const n = new Int8Array(S.n.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(S.n[i] * 127); G.setAttribute('normal', new T.BufferAttribute(n, 3, true)); } for (const k in att) G.setAttribute(k, att[k]); G.setIndex(S.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(S.i, 1) : new T.Uint16BufferAttribute(S.i, 1)); G.computeBoundingSphere(); G.computeBoundingBox(); return G; };
  const u8 = (a, n) => { const o = new Uint8Array(a.length); for (let i = 0; i < o.length; i++) o[i] = Math.max(0, Math.min(255, a[i])); return new T.BufferAttribute(o, n, true); };
  const metti = (G, m, riflette = true, ord = 0, lontano = 1e9) => { const q = new T.Mesh(G, m); q.matrixAutoUpdate = false; q.raycast = () => { }; q.renderOrder = ord; if (riflette) q.layers.enable(1); q.userData.rif = riflette; q.userData.max = lontano; g.add(q); mesh.push(q); return q; };
  // le piante: due quadri incrociati
  const croce = () => { const G = new T.InstancedBufferGeometry(), p = [], u = [], i = []; for (let k = 0; k < 2; k++) { const b = k * 4; for (const [x, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { p.push(k ? 0 : x, y, k ? x : 0); u.push(x + .5, y); } i.push(b, b + 1, b + 2, b, b + 2, b + 3); } G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); G.setIndex(i); return G; };
  const LM = hi ? 70 : 38, LP = hi ? 58 : 34, LR = hi ? 90 * 90 : 45 * 45;
  /* piu' isolati in un colpo: a = area da aggiornare nelle mappe */
  async function chiudi(a) {
    for (const S of sacchi.values()) { if (!S.i.length) continue; await respiro(); metti(S.tipo === 'facciata' ? geo(S, { aU: new T.Float32BufferAttribute(S.u, 2), aS: new T.Float32BufferAttribute(S.s, 4), aA: u8(S.a, 3), aB: u8(S.c, 3) }) : geo(S, { aC: u8(S.c, 4) }), S.tipo === 'facciata' ? L.facciata : L.pezzi, S.tipo !== 'minuti', 0, S.tipo === 'minuti' ? LM : 1e9); }
    if (SU.i.length) { metti(geo(SU, { aU: new T.Float32BufferAttribute(SU.u, 2), aS: new T.Float32BufferAttribute(SU.s, 4) }), L.strada, false, 1); SU.p = []; SU.u = []; SU.s = []; SU.i = []; }
    if (insegneQ.length) { const S = { p: [], n: [], i: [] }, u = [], c = [], f = []; for (const q of insegneQ) { const i = S.p.length / 3; q.p.forEach((p, k) => { S.p.push(...p); S.n.push(...q.n); u.push(k === 0 || k === 3 ? q.uv[0] : q.uv[2], k < 2 ? q.uv[1] : q.uv[3]); c.push(q.col[0], q.col[1], q.col[2], q.forza * 255); f.push(q.f, q.carta); }); S.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } metti(geo(S, { aU: new T.Float32BufferAttribute(u, 2), aC: u8(c, 4), aF: new T.Float32BufferAttribute(f, 2) }), L.insegna); }
    // le piante a tessere di 32 metri, cosi' si disegnano solo quelle vicine
    const tess = new Map(); for (const q of piante) { const k = Math.floor(q[0] / 32) + ',' + Math.floor(q[2] / 32); let t = tess.get(k); if (!t) tess.set(k, t = []); t.push(q); }
    for (const t of tess.values()) { const G = croce(), P = new Float32Array(t.length * 4), V = new Float32Array(t.length * 4), bb = new T.Box3(), v = new T.Vector3(); t.forEach((q, i) => { P.set([q[0], q[1], q[2], q[3]], i * 4); V.set([q[4], q[5], q[6], q[7]], i * 4); bb.expandByPoint(v.set(q[0], q[1], q[2])); }); G.setAttribute('aP', new T.InstancedBufferAttribute(P, 4)); G.setAttribute('aV', new T.InstancedBufferAttribute(V, 4)); G.instanceCount = t.length; G.boundingBox = bb.expandByScalar(3); G.boundingSphere = bb.getBoundingSphere(new T.Sphere()); metti(G, L.piante, false, 0, LP); }
    sAloni.invia(); sFuoco.invia(); sVap.invia(); sacchi = new Map(); insegneQ = []; piante = []; await respiro();
    mappe(a); await respiro(); ombre(); mappaPassi(a[0] - 4, a[1] - 4, a[2] + 4, a[3] + 4); citta.versione++;
  }

  /* ================= la mappa della luce: si aggiunge un pezzo alla volta ================= */
  const PX = hi ? 640 : 400, PZ = Math.round(PX * MAPPA.d / MAPPA.w), k = PX / MAPPA.w, tela = () => { const c = document.createElement('canvas'); c.width = PX; c.height = PZ; return c; };
  const cA = tela(), fA = cA.getContext('2d', { willReadFrequently: true }); fA.fillStyle = '#000'; fA.fillRect(0, 0, PX, PZ); fA.globalCompositeOperation = 'lighter';
  const cB = tela(), fB = cB.getContext('2d', { willReadFrequently: true }), dati = new Uint8Array(PX * PZ * 4), tex = new T.DataTexture(dati, PX, PZ); tex.magFilter = tex.minFilter = T.LinearFilter; L.U.uLuce.value = tex; for (let i = 3; i < dati.length; i += 4) dati[i] = 255;
  function mappe([x0, z0, x1, z1]) {
    for (const [x, z, r, col, q] of luci) { const X = (x - MAPPA.x) * k, Z = (z - MAPPA.z) * k, r2 = r * k; if (X < -r2 || Z < -r2 || X > PX + r2 || Z > PZ + r2) continue; const gr = fA.createRadialGradient(X, Z, 0, X, Z, r2), c = `${col[0]},${col[1]},${col[2]}`; for (const [s, a] of [[0, .62], [.18, .46], [.42, .19], [.7, .055], [1, 0]]) gr.addColorStop(s, `rgba(${c},${a * q})`); fA.fillStyle = gr; fA.fillRect(X - r2, Z - r2, r2 * 2, r2 * 2); x0 = Math.min(x0, x - r); z0 = Math.min(z0, z - r); x1 = Math.max(x1, x + r); z1 = Math.max(z1, z + r); } luci = [];
    const X0 = Math.max(0, Math.floor((x0 - 8 - MAPPA.x) * k)), Z0 = Math.max(0, Math.floor((z0 - 8 - MAPPA.z) * k)), W = Math.min(PX, Math.ceil((x1 + 8 - MAPPA.x) * k)) - X0, H = Math.min(PZ, Math.ceil((z1 + 8 - MAPPA.z) * k)) - Z0; if (W < 2 || H < 2) return;
    // l'ombra di contatto: i palazzi e le cose scuriscono la strada attorno
    fB.save(); fB.beginPath(); fB.rect(X0, Z0, W, H); fB.clip(); fB.globalAlpha = 1; fB.fillStyle = '#fff'; fB.fillRect(X0, Z0, W, H); const dentro = b => (b.x1 - MAPPA.x) * k > X0 && (b.x0 - MAPPA.x) * k < X0 + W && (b.z1 - MAPPA.z) * k > Z0 && (b.z0 - MAPPA.z) * k < Z0 + H, R0 = b => fB.fillRect((b.x0 - MAPPA.x) * k, (b.z0 - MAPPA.z) * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k);
    fB.fillStyle = '#000'; for (const b of scatole) if (b.tipo !== 'suolo' && b.y0 < 2 && b.y1 > .5 && dentro(b)) R0(b); fB.fillStyle = 'rgba(0,0,0,.4)'; for (const b of scatole) if (b.y0 > 2.5 && b.y0 < 12 && b.y1 - b.y0 < 2 && dentro(b)) R0(b);
    const giu = q => { const c = document.createElement('canvas'); c.width = Math.max(1, W / q | 0); c.height = Math.max(1, H / q | 0); const f = c.getContext('2d'); f.imageSmoothingQuality = 'high'; f.drawImage(cB, X0, Z0, W, H, 0, 0, c.width, c.height); return c; }, a1 = giu(2), a2 = giu(8); fB.imageSmoothingQuality = 'high'; fB.globalAlpha = .75; fB.drawImage(a1, X0, Z0, W, H); fB.globalAlpha = .45; fB.drawImage(a2, X0, Z0, W, H); fB.restore();
    const dA = fA.getImageData(X0, Z0, W, H).data, dB = fB.getImageData(X0, Z0, W, H).data; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = (j * W + i) * 4, o = ((j + Z0) * PX + i + X0) * 4; for (let q = 0; q < 3; q++) { const v = dA[a + q] / 255; dati[o + q] = 255 * v * (.35 + .65 * v); } dati[o + 3] = dB[a]; } tex.needsUpdate = true;
  }
  const luceA = (x, z, out) => { const i = Math.max(0, Math.min(PX - 1, (x - MAPPA.x) * k | 0)), j = Math.max(0, Math.min(PZ - 1, (z - MAPPA.z) * k | 0)), o = (j * PX + i) * 4; return out.setRGB(dati[o] / 255, dati[o + 1] / 255, dati[o + 2] / 255); };

  /* ================= le ombre del sole: per ogni metro quadro, fino a che altezza arriva l'ombra =================
     Il sole sta a sud-ovest esatto (-x, +z): l'ombra di una cella e' quella della cella in diagonale verso il sole,
     scesa di quanto scende il raggio in un passo. Una passata sola, un paio di millesimi. */
  const OX = MAPPA.w, OZ = MAPPA.d, alte = new Float32Array(OX * OZ), hs = new Float32Array(OX * OZ), oD = new Uint8Array(OX * OZ * 4), oT = new T.DataTexture(oD, OX, OZ); oT.magFilter = oT.minFilter = T.LinearFilter; L.U.uOmbra.value = oT; let viste = 0;
  function ombre() {
    for (; viste < scatole.length; viste++) { const b = scatole[viste]; if (b.y1 < .8 || b.tipo === 'muraglia' || b.x1 - b.x0 < .5 || b.z1 - b.z0 < .5) continue; for (let j = Math.max(0, Math.round(b.z0 - MAPPA.z)); j < Math.min(OZ, Math.max(Math.round(b.z1 - MAPPA.z), Math.round(b.z0 - MAPPA.z) + 1)); j++) for (let i = Math.max(0, Math.round(b.x0 - MAPPA.x)); i < Math.min(OX, Math.max(Math.round(b.x1 - MAPPA.x), Math.round(b.x0 - MAPPA.x) + 1)); i++) alte[j * OX + i] = Math.max(alte[j * OX + i], b.y1); }
    const giu = Math.SQRT2 * .424 / .905; for (let j = OZ - 1; j >= 0; j--) for (let i = 0; i < OX; i++) { const o = j * OX + i, s = i > 0 && j < OZ - 1 ? hs[o + OX - 1] - giu : 0; hs[o] = Math.max(alte[o], s); oD[o * 4] = Math.min(255, hs[o] / 120 * 255); } oT.needsUpdate = true;
  }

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
  function mappaPassi(x0, z0, x1, z1) { for (let j = Math.max(0, Math.floor((z0 - MAPPA.z) / NL)); j < Math.min(NZ, Math.ceil((z1 - MAPPA.z) / NL)); j++) for (let i = Math.max(0, Math.floor((x0 - MAPPA.x) / NL)); i < Math.min(NX, Math.ceil((x1 - MAPPA.x) / NL)); i++) { const x = MAPPA.x + (i + .5) * NL, z = MAPPA.z + (j + .5) * NL; chiuso[j * NX + i] = x < -136 || ostacolo(x, z, .16, 1.7, .62, .7) ? 1 : 0; } }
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

  /* ================= L'ORDINE DEI LAVORI: prima quello che si vede dal bunker, poi il resto, mentre si gioca ================= */
  const lista = [];   // [area, costruttore]
  const iso = (i, j) => [xs[i * 2], zs[j * 2 + 1], xs[i * 2 + 1], zs[j * 2]], semeDi = n => { seme = 40417 + n * 7919; R(); R(); };
  const STORIE = { '1,1': lunaPark, '4,1': scalo, '1,3': bosco, '4,3': cratere, '5,2': benzinaio, '1,5': sfasciacarrozze, '4,5': presidio, '4,2': mercato, '1,2': quartiereNeon };
  const CENTRO = { '1,4': chiesa, '4,4': ossa };
  function isolato(i, j) {
    const [x0, z0, x1, z1] = iso(i, j), q = i + ',' + j, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (i === 0 && j >= 1 && j <= 4) return canale(x0, z0, x1, z1, j); if (j === 0 && (i === 2 || i === 3)) return cortile(x0, z0, x1, z1, i); lastra(x0, z0, x1, z1);
    if (STORIE[q]) return STORIE[q](x0, z0, x1, z1); if (CENTRO[q]) return CENTRO[q](cx, cz, x0, z0, x1, z1);
    if (q === '2,1') { casa(-14, 113, 11, 11, 3, 2); casa(-14, 88, 11, 12, 2, 2); rudere(-14, 100.6, 12, 11); lotti(x0 + 2.8, z0 + 2.8, -22, z1 - 2.8, alt); return; }
    if (q === '3,1') { casa(33, 113, 11, 11, 2, 0); palazzo(22, 88.6, 24, 12, 23); palazzo(44, 101, 16, 34, 30); rudere(33, 100.6, 9, 10); macerie(16, 112, 3, 1.3); albero(18, 108, 7, 1); return; }
    if (q === '2,2') { palazzo(-15, 60, 10.5, 18, 26); casa(-14.4, 41, 11, 12, 3, 2); palazzo(-15, 31.6, 10.5, 5.5, 15, { intero: 1 }); lotti(x0 + 2.8, z0 + 2.8, -23, z1 - 2.8, alt); return; }
    if (q === '3,2') { rudere(15, 63.6, 11, 11); palazzo(15.4, 47.6, 10.8, 16, 24); casa(15.8, 33, 11, 9.6, 2, 3); lotti(24, z0 + 2.8, x1 - 2.8, z1 - 2.8, alt); return; }
    lotti(x0 + 2.8, z0 + 2.8, x1 - 2.8, z1 - 2.8, alt);
  }
  const passi1 = [[2, 0], [3, 0], [2, 1], [3, 1], [2, 2], [3, 2]], passi2 = [[1, 1], [4, 1], [1, 2], [4, 2], [1, 0], [4, 0], [1, 3], [4, 3], [2, 4], [3, 4], [1, 4], [4, 4], [0, 1], [0, 2], [0, 3], [0, 4], [0, 0], [5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [0, 5], [1, 5], [4, 5], [5, 5]];
  const citta = { aloni: ALO, /* dove sono le lampade: la grafica migliore ci accende l'aria intorno */ mesh, muro, scatole, palazzi, agganci, casse, porte, scene, vasche, presse, VX, VZ, isolati: { xs, zs }, altezza, ostacolo, raggio, RN, vede, luceA, campo, freccia, aperto, passi, TINTE, versione: 0, pronta: false, quota: 0,
    /* le cose piccole solo da vicino (chiamata a ogni fotogramma, costa niente) */
    guarda(x, y, z) { for (const m of mesh) { const q = m.userData.max, b = m.geometry.boundingBox, dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(b.min.z - z, 0, z - b.max.z), d = dx * dx + dz * dz; if (q < 1e8) m.visible = d < q * q; if (m.userData.rif) { if (d < LR) m.layers.enable(1); else m.layers.disable(1); } } } };
  if (opt.scena) {
    semeDi(opt.seme || 77); await opt.scena({ box, cil, asta, cavo, quad, sacco, insegna, bandiera, luce, alone, fiamma, vapore, suolo, SU, muro, palazzo, corpoLontano, macerie, erbaccia, albero, falo, tenda, panni, tv, autoMorta, tram, carro, piante, agganci, CELLE, TINTE, BASI, C, R, Rr, scegli, respiro });
    await chiudi(opt.area || [-70, -70, 70, 60]); citta.quota = 1; citta.pronta = true; citta.versione++; return citta;
  }
  if (opt.fetta) {
    semeDi(900); orizzonte(); await respiro(); semeDi(901); viadotto(); await respiro(); semeDi(902); piazza(); await respiro();
    for (const [i, j] of opt.fetta) { semeDi(i * 7 + j); isolato(i, j); await respiro(); }
    semeDi(906); opt.dentro && opt.dentro({ box, cil, asta, cavo, quad, sacco, insegna, bandiera, luce, alone, suolo, muro, CELLE, TINTE, C, R, Rr, scegli, vapore });
    await chiudi([-70, -70, 125, 80]); citta.quota = 1; citta.pronta = true; citta.versione++; return citta;
  }
  semeDi(900); orizzonte(); await respiro(); semeDi(901); viadotto(); await respiro(); semeDi(902); piazza(); await respiro(); semeDi(903); valle(); await chiudi([-160, -175, 160, 175]);
  for (const [i, j] of passi1) { semeDi(i * 7 + j); isolato(i, j); await respiro(); } semeDi(904); await arredo(); sfiati(); await chiudi([-60, 24, 58, 166]);
  /* il resto della citta', piano piano */
  const lon = ([i, j]) => { const [x0, z0, x1, z1] = iso(i, j), p = citta.chi || { x: 0, z: 147 }; return Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)); };   // prima il piu' vicino a chi gioca
  citta.lavori = (async () => { await respiro0(); piano = true; let n = 0; while (passi2.length) { passi2.sort((a, b) => lon(b) - lon(a)); const [i, j] = passi2.pop(); semeDi(i * 7 + j); isolato(i, j); await respiro(); await chiudi(iso(i, j)); citta.quota = ++n / 26; } mappaPassi(-160, -175, 160, 175); citta.pronta = true; citta.versione++; })().catch(e => console.error('notte04: ', e));
  return citta;
}
