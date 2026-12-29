/* =========================================================
   LA PIAZZA — l'atrio del sito 3D.
   Una piazza che e' un occhio: il pavimento si apre a iride attorno a
   una buca, e nella buca c'e' l'occhio vero, che si solleva per vedere
   chi arriva (piazza/buca.js). Gli alberi stanno in cerchio, con le
   radici che ci finiscono dentro; arbusti tosati e rovi nelle aiuole
   (piazza/verde.js). Sopra, il cielo e' uno schermo: c'e' Charles fatto
   di codice, che ogni tanto si corrompe (piazza/cielo.js).

   Ogni porta (I-VI, chiuse: si toccano e si entra) ha il suo palazzo:
   la cucina con le posate alte come il muro, la radio con le torri di
   casse, il cinema, l'osservatorio, l'hotel sotto gli schermi, la mostra
   coi manifesti sulla facciata. A sud la metro LIMINAL con la mappa.
   Poche luci, e sfarfallano (uTremi, notte04/luce.js). Chi ci gira: solo
   sagome nere (piazza/vita.js, piazza/creature.js).

   Il motore e' quello del mondo fuori (notte04/). Nord = -z. Sta sotto
   terra (Y): main.js disegna solo la stanza dove si e'.
   ========================================================= */
import * as T from 'three';
import { creaLuce, NT } from './notte04/luce.js?v=9';
import { creaCitta } from './notte04/citta.js?v=11';
import { schermiVideo } from './schermi.js?v=10';
import { spotOcchio } from './spot.js?v=3';
import { creaCreature, scarica } from './piazza/creature.js?v=3';
import { animaPiazza } from './piazza/vita.js?v=1';
import { creaCielo, CHARLES, SPOT, VIDEO } from './piazza/cielo.js?v=4';
import { creaVerde } from './piazza/verde.js?v=1';
import { creaBuca, orloBuca, BUCA } from './piazza/buca.js?v=2';
import { creaManifesti } from './piazza/manifesti.js?v=3';

export const Y = -80;
const OCCHI = 1.62, SCALE = { x: 2.6, z0: 17.5, z1: 24.4 }, NORD = -36, LATO = 17;
export const PORTE = [
  { id: 'chi', num: 'I', nome: 'Chi sono' }, { id: 'kaoss', num: 'II', nome: 'Radio KaOsS' }, { id: 'visual', num: 'III', nome: 'Visual & AI' },
  { id: 'cosmo', num: 'IV', nome: 'Memorie del Cosmo' }, { id: 'codice', num: 'V', nome: 'Hotel' }, { id: 'illustrazioni', num: 'VI', nome: 'Illustrazioni' }
];
/* dove sta ogni porta: x, z, la normale */
const POSTI = { chi: [-LATO, 8, 1, 0], visual: [-LATO, -9, 1, 0], illustrazioni: [-LATO, -26, 1, 0], kaoss: [LATO, 8, -1, 0], cosmo: [LATO, -9, -1, 0], codice: [0, NORD, 0, 1] };
/* i video del muro: passano uno alla volta, su tutti gli schermi insieme */
const VIDEO_MURO = ['DSSlnXeicsQ', 'TzRSjsjwbbY', 'aSD5oB4C2k0', '7Nyp5zsjTrs', 'yHmR2vto5jY', 'IA8NHwhZ0mE', '3wkQ1VnV9MQ', '2Jwhzy_S8os', 'J3xjF9M7McU', 'kdEGkCbDpNo', 'ljEb-Hk1RXM', 'ewnP55nij-w', 'ydTiEnOoZOw', 'd15N1SJYna8', 'NGz5EvXMUKc', 'OLdtHKF-bF0', 'mBuTbn52NwU', 'pSX-55V5WDs', 'gooO59AD_rs', 'JssRfsHdp7E', 'sTxUuiy72gg', 'idShNGihgTo', 'HazCE6VEUZg', 'Jr15_es8qso', '1UVq6lwP8RY', 'd4vJcflAObA'];
/* gli schermi sulla facciata, in ordine attorno a quello grande: x, y, larghezza, altezza. Dal primo viene il suono */
const SCHERMI = [[0, 10.5, 9.6, 5.4], [-8.05, 11.9, 5.6, 3.15], [8.05, 11.9, 5.6, 3.15], [-7.75, 8.45, 5, 2.8], [7.75, 8.45, 5, 2.8], [-13.9, 11.4, 5.2, 2.93], [13.9, 11.4, 5.2, 2.93], [-13.0, 8.15, 4.6, 2.6], [13.0, 8.15, 4.6, 2.6], [-2.6, 15.0, 5, 2.81], [2.6, 15.0, 5, 2.81]];
/* i manifesti: due file corte ai lati della via, prima e dopo la buca */
const FILE = [9.6, 4.6, -20.2, -25.2, -30.2], FX = [7.7, 6.9, 5.6, 5.6, 5.6], FA = .40;
/* gli alberi: x, z, altezza, quanto pende verso l'occhio */
const ALBERI = [[-12.4, -.6, 12.5, .30], [12.4, -.6, 11.8, .30], [-12.2, -17.8, 11.4, .26], [12.2, -17.8, 12.8, .28], [-12.8, 14.2, 9.6, .22], [12.8, 14.2, 10.4, .22]];

/* i segnali: la neve e la scritta che scorre */
function neveTv() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const f = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
  const S = ['NON DIVENTARE', 'TRASPARENTE', 'LIMINAL', 'NON BASTA', 'STARE FERMI', 'ED, TORNA A CASA'], id = f.createImageData(128, 96), d = id.data;
  return { t, disegna(tt) { for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 170; d[i] = v * .86; d[i + 1] = v * .95; d[i + 2] = v; d[i + 3] = 255; } f.putImageData(id, 0, 0); if (Math.sin(tt * .7) > .2) { f.fillStyle = 'rgba(0,0,0,.7)'; f.fillRect(0, 36, 128, 26); f.fillStyle = '#ff3a2a'; f.font = 'bold 13px Arial, sans-serif'; f.textAlign = 'center'; f.fillText(S[Math.floor(tt / 2.2) % S.length], 64, 54); } t.needsUpdate = true; } };
}

export async function buildPiazza(scene, ctx) {
  const hi = ctx.quality.high, say = ctx.say || (() => { }), g = new T.Group(); g.position.y = Y; scene.add(g); g.matrixWorldNeedsUpdate = true;
  scarica().catch(() => { });
  const interact = [], nodes = [], colliders = [], respiro = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const L = creaLuce(hi, { orrore: 1 }), U = L.U; U.uNotte.value = 1; U.uPioggia.value = 1; U.uRov.value = 0; U.uNodi.value.forEach(n => n.set(0, 0, 1, 1));
  const vista = (x, z, nx, nz, y = 1.8, d = 2.3) => ({ pos: [x + nx * d, Y + OCCHI, z + nz * d], look: [x, Y + y, z] });
  const tocco = new T.MeshBasicMaterial({ visible: false }), toccabile = (w, h, d, x, y, z, ry, voce) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), tocco); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); interact.push({ mesh: m, ...voce }); return m; };
  const posti = [], targhe = [], FUOCO = [8.6, 4.6];

  /* ======================================================================
     LA SCENA, con gli attrezzi della citta'
     ====================================================================== */
  let verde = null;
  async function scena(A) {
    const { box, cil, asta, cavo, sacco, luce, alone, fiamma, vapore, muro, palazzo, macerie, tv, piante, quad, C, R, Rr, scegli } = A;
    const M0 = { muro: false }, NERO = [17, 16, 18], PIETRA = [47, 51, 56], CHIARA = [70, 76, 82], ROSSO = [255, 46, 30], SANGUE = [120, 14, 10], OSSO = [226, 206, 176], FERRO = [46, 43, 44], RUG = [84, 46, 32], ACCIAIO = [128, 126, 122];
    verde = creaVerde({ g, L, hi, buca: BUCA, muro, vieta: (x, y, z) => y > 4.2 && y < 7.6 && Object.values(POSTI).some(([a, b, nx]) => nx && (x - a) * nx < 5 && (x - a) * nx > 0 && Math.abs(z - b) < 3.4) });
    /* un tubo tondo che segue dei punti: radici, budelli, cavi grossi */
    function tubo(pt, r0, r1, col, lati = hi ? 7 : 5, seg = 0, em = 0) {
      const S = sacco('pezzi'), cu = new T.CatmullRomCurve3(pt.map(p => new T.Vector3(...p))), N = seg || pt.length * (hi ? 5 : 3), fr = cu.computeFrenetFrames(N, false), P = new T.Vector3(), b = S.p.length / 3;
      for (let i = 0; i <= N; i++) { const t = i / N; cu.getPoint(t, P); const r = (r0 + (r1 - r0) * t) * (1 + .22 * Math.sin(i * 1.9 + pt[0][0]) * (r0 > .06 ? 1 : 0)); for (let j = 0; j <= lati; j++) { const a = j / lati * 6.2832, c = Math.cos(a), s = Math.sin(a), n = fr.normals[i], q = fr.binormals[i], x = n.x * c + q.x * s, y = n.y * c + q.y * s, z = n.z * c + q.z * s; S.p.push(P.x + x * r, P.y + y * r, P.z + z * r); S.n.push(x, y, z); S.c.push(col[0], col[1], col[2], em * 255); if (i < N && j < lati) { const o = b + i * (lati + 1) + j; S.i.push(o, o + lati + 2, o + 1, o, o + lati + 1, o + lati + 2); } } }
    }
    /* un corpo di rotazione: [raggio, quota] uno sopra l'altro (cupole, pianeti, bozzoli) */
    function tornio(x, y, z, prof, col, em = 0, lati = hi ? 14 : 9, sx = 1, storto = 0) {
      const S = sacco('pezzi'), b = S.p.length / 3; prof.forEach(([r, h], i) => { const a = prof[Math.max(0, i - 1)], c = prof[Math.min(prof.length - 1, i + 1)], nr = c[1] - a[1], ny = a[0] - c[0], l = Math.hypot(nr, ny) || 1; for (let j = 0; j <= lati; j++) { const q = j / lati * 6.2832, k = Math.cos(q), s = Math.sin(q); S.p.push(x + k * r * sx + storto * h, y + h, z + s * r); S.n.push(k * nr / l, ny / l, s * nr / l); S.c.push(col[0], col[1], col[2], em * 255); if (i < prof.length - 1 && j < lati) { const o = b + i * (lati + 1) + j; S.i.push(o, o + lati + 1, o + lati + 2, o, o + lati + 2, o + 1); } } });
    }
    const palla = (x, y, z, r, col, em = 0) => { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; p.push([Math.sin(a) * r, -Math.cos(a) * r]); } tornio(x, y, z, p, col, em, hi ? 20 : 12); };

    /* ---------------- i palazzi: uno per porta, ognuno col suo mestiere ---------------- */
    const alto = { chi: 13, visual: 18, illustrazioni: 11, kaoss: 16, cosmo: 13 };
    for (const id in alto) { const [x, z, nx] = POSTI[id], d = id === 'illustrazioni' ? 14 : id === 'visual' || id === 'cosmo' ? 17 : 15; palazzo(x - nx * 7.5, z, 15, d, alto[id], { facce: [1, 1, nx > 0, nx < 0].map(Number), porta: nx > 0 ? 2 : 3, stile: { chi: 0, visual: 2, illustrazioni: 0, kaoss: 1, cosmo: 0 }[id], intero: id === 'cosmo' || id === 'kaoss' || id === 'chi', tinta: 'rosso', senzaGancio: 1 }); }
    palazzo(LATO + 7.5, -26.5, 15, 15, 11, { facce: [0, 0, 0, 1], porta: 3, stile: 0, tinta: 'rosso', senzaGancio: 1 });
    palazzo(0, NORD - 6, 56, 12, 11, { facce: [0, 0, 0, 0], porta: 0, stile: 0, intero: 1, tinta: 'rosso' }); palazzo(0, 31, 44, 12, 11, { facce: [0, 1, 0, 0], porta: 1, stile: 0, tinta: 'rosso' });
    await A.respiro();
    /* la faccia di un edificio: u di lato, y in alto, s verso la piazza */
    const faccia = ([x, z, nx, nz]) => { const tx = nz, tz = -nx, P = (u, y, s = 0) => [x + tx * u + nx * s, y, z + tz * u + nz * s], b = (u, y, s, w, h, d, col, o = {}) => { const p = P(u, y, s); box(p[0], y, p[2], nx ? d : w, h, nx ? w : d, col, { ...M0, ...o }); }; return { P, b, x, z, nx, nz, luce: (u, s, r, c, k) => { const p = P(u, 0, s); luce(p[0], p[2], r, c, k); }, alone: (u, y, s, r, c, k) => { const p = P(u, y, s); alone(p[0], y, p[2], r, c, k); }, asta: (a, q, r, c, em) => asta(P(...a), P(...q), r, c, em, r, false) }; };
    /* ---------------- le porte: tutte uguali, tutte chiuse. Tre cornici di pietra una dentro l'altra, due ante di ferro ---------------- */
    const DW = 2.9, DH = 4.1;
    PORTE.forEach((p, i) => {
      const F = faccia(POSTI[p.id]), grande = p.id === 'codice';
      for (const [w, h, s, t, col] of [[6.6, 6.95, 1.30, .85, PIETRA], [5.0, 5.55, .85, .60, CHIARA], [3.8, 4.65, .45, .45, PIETRA]]) { for (const k of [-1, 1]) F.b(k * (w - t) / 2, 0, s / 2, t, h, s, col, { muro: true }); F.b(0, h - t, s / 2, w, t, s + .04, col); }
      F.b(0, 0, 1.1, 5.2, .10, 2.2, CHIARA); F.b(0, .10, .72, 4.1, .10, 1.4, PIETRA);
      // le ante, chiuse: lamiera, traverse, chiodi, la serratura
      const FE = [40, 35, 35]; for (const k of [-1, 1]) { F.b(k * DW / 4, .2, .10, DW / 2 - .03, DH, .16, FE); for (let j = 0; j < 4; j++) { F.b(k * DW / 4, .45 + j * 1.0, .20, DW / 2 - .16, .16, .07, [62, 54, 52]); for (const e of [-.52, -.17, .17, .52]) F.b(k * DW / 4 + e, .49 + j * 1.0, .25, .07, .07, .05, [96, 84, 78], { min: 1 }); } for (let j = 0; j < 3; j++) F.b(k * DW / 4, .72 + j * 1.0, .185, DW / 2 - .42, .62, .03, [27, 23, 24]); F.asta([k * .16, 1.55, .32], [k * .16, 2.15, .32], .032, [150, 132, 112]); }
      F.b(0, .20, .22, .045, DH, .06, NERO); F.b(0, 1.68, .26, .20, .34, .10, [110, 96, 86], { min: 1 }); F.b(0, .205, .12, DW - .2, .012, .5, ROSSO, { em: .55 });        // una lama di luce da sotto
      // la targa: il numero e il nome, e la lampada in gabbia che la illumina
      { const q = F.P(0, 5.92, 1.36); F.b(0, 5.32, 1.32, 5.0, 1.24, .06, NERO); targhe.push([i, q[0], 5.94, q[2], F.nx, F.nz, 4.84, 1.21]); F.b(0, 6.98, 1.55, .34, .16, .8, FERRO); F.b(0, 6.80, 1.80, .46, .18, .20, OSSO, { em: .8 }); F.alone(0, 6.75, 1.95, 1.7, OSSO, .34); }
      F.luce(0, 2.4, 8.6, [255, 178, 130], .95); F.luce(0, 1.2, 4.6, [255, 190, 150], .8); F.luce(0, .9, 2.6, ROSSO, .4);
    });
    /* I · chi sono: la cucina di un gigante. Forchetta e coltello appoggiati al muro, alti come lui; il piatto rotto */
    { const F = faccia(POSTI.chi), fk = 5.3; F.asta([fk, .4, 1.5], [fk - .2, 7.4, .55], .15, ACCIAIO); F.b(fk - .22, 7.35, .52, 1.36, .95, .16, ACCIAIO, { t: 1 }); for (let i = 0; i < 4; i++) F.asta([fk - .80 + i * .39, 8.2, .52], [fk - .82 + i * .39, 10.6, .34], .075, ACCIAIO);
      F.asta([-5.3, .4, 1.6], [-5.05, 4.0, .85], .21, [74, 34, 28]); F.b(-4.95, 3.9, .70, .95, 6.2, .12, [142, 140, 134], { t: .50 }); F.b(-4.92, 6.4, .78, .60, 2.6, .05, SANGUE, { t: .6 });
      const c = F.P(-4.7, 0, 4.3); tornio(c[0], .02, c[2], [[.1, .05], [1.0, .06], [1.55, .24], [1.62, .30], [1.55, .27]], [150, 146, 136], 0, hi ? 24 : 14); F.luce(5, 2.4, 5, [200, 210, 214], .75); F.luce(-5, 2.4, 5, [200, 210, 214], .60); }
    /* II · la radio: due torri di casse e il traliccio sul tetto */
    { const F = faccia(POSTI.kaoss); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i % 2, y = (i >> 1) * 1.44, u = k * (4.25 + a * 1.42); if (i === 8 && k > 0) continue; F.b(u, y, .85, 1.36, 1.40, 1.15, [30 + (i % 3) * 5, 27, 29], { muro: i < 2 }); F.b(u, y + .04, 1.44, 1.26, 1.32, .04, [15, 14, 16]); const p = F.P(u, y + .54, 1.48), q = F.P(u, y + 1.10, 1.48), n = hi ? 16 : 10; for (const [o, r, em] of [[p, .43, 0], [p, .16, 1], [q, .19, 0]]) for (let j = 0; j < n; j++) { const z0 = j / n * 6.2832, z1 = (j + 1) / n * 6.2832; asta([o[0], o[1] + Math.sin(z0) * r, o[2] + Math.cos(z0) * r], [o[0], o[1] + Math.sin(z1) * r, o[2] + Math.cos(z1) * r], .034, em && i % 3 === 0 ? ROSSO : [82, 78, 77], em && i % 3 === 0 ? .55 : 0, .034, true); } }
      const [tx, tz] = [LATO + 7, 8], b = 21.8, hh = 17; for (let i = 0; i < 8; i++) { const y0 = b + i * hh / 8, y1 = y0 + hh / 8, r0 = 1.5 * (1 - i / 9), r1 = 1.5 * (1 - (i + 1) / 9); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785, c = a + 1.571, P = (q, r, y) => [tx + Math.cos(q) * r, y, tz + Math.sin(q) * r]; asta(P(a, r0, y0), P(a, r1, y1), .07, FERRO, 0, .07, false); asta(P(a, r0, y0), P(c, r1, y1), .04, FERRO, 0, .04, false); asta(P(a, r1, y1), P(c, r1, y1), .04, FERRO, 0, .04, false); } } alone(tx, b + hh, tz, 4, ROSSO, .9); palla(tx, b + hh, tz, .28, ROSSO, 1); }
    /* III · il cinema: la pensilina con le lampadine, i televisori morti in pila */
    { const F = faccia(POSTI.visual); F.b(0, 7.15, 1.6, 8.4, .62, 3.2, [44, 14, 12]); F.b(0, 7.08, 1.6, 8.0, .06, 2.9, [255, 206, 150], { em: .24 }); for (let i = 0; i < 21; i++) F.b(-4.0 + i * .4, 7.40, 3.24, .14, .14, .1, [255, 220, 150], { em: i % 4 ? .85 : .04, min: 1 }); for (const k of [-1, 1]) { F.asta([k * 3.9, 7.7, 3.1], [k * 3.5, 10.4, .1], .04, FERRO); for (let i = 0; i < 7; i++) { const riga = i < 3 ? 0 : i < 5 ? 1 : i < 6 ? 2 : 3, col = i < 3 ? i : i < 5 ? i - 3 + .5 : 1, p = F.P(k * (4.2 + col * .92), 0, 1.0), ry = Math.atan2(F.nx, F.nz) + ((i * 7) % 5 - 2) * .06; tv(p[0], riga * .68, p[2], 0, ry); if (i % 3 !== 1) TVN.push([p[0], riga * .68, p[2], ry]); } } F.luce(0, 2.6, 8, [255, 150, 90], .4); }
    /* IV · l'osservatorio: la cupola spaccata, il cannocchiale, il pianeta appeso davanti alla porta */
    { const F = faccia(POSTI.cosmo), cx = LATO + 7.5, cz = -9, ty = 16.4, cu = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.5; cu.push([5.4 * Math.cos(a), 1.2 + 5.4 * Math.sin(a)]); } tornio(cx, ty, cz, [[5.6, 0], [5.6, 1.1], ...cu], [84, 96, 98], 0, hi ? 26 : 16); box(cx - 3.4, ty + 2, cz, 5.2, 4.4, 1.5, [6, 8, 12], M0); asta([cx - 1, ty + 2.4, cz], [cx - 8.8, ty + 6.4, cz], .55, [126, 104, 62], 0, .72, false); asta([cx - 8.6, ty + 6.3, cz], [cx - 9.0, ty + 6.5, cz], .60, [26, 52, 56], .05, .60, false);
      const pn = F.P(-5.6, 0, 2.5), py = 5.9; palla(pn[0], py, pn[2], 1.25, [104, 62, 44]); for (const [r, c] of [[1.80, [180, 152, 108]], [2.12, [116, 96, 74]]]) { const n = hi ? 34 : 20; for (let i = 0; i < n; i++) { const a = i / n * 6.283, b = (i + 1) / n * 6.283, P = q => [pn[0] + Math.cos(q) * r, py + Math.sin(q) * r * .28 + Math.cos(q) * .3, pn[2] + Math.sin(q) * r]; asta(P(a), P(b), .075, c, .02, .075, false); } } asta([pn[0], py + 1.2, pn[2]], F.P(-5.6, 11.4, .3), .03, NERO, 0, .03, false); F.alone(-5.6, py, 2.5, 3.2, [70, 180, 190], .30); F.luce(-5.6, 2.6, 6, [70, 170, 180], .7); for (let i = 0; i < 14; i++) F.b(Rr(-7, 7), Rr(8.4, 12), .16, .09, .09, .05, [200, 236, 240], { em: .9, min: 1 }); }
    /* VI · la mostra: la facciata tappezzata di manifesti, la vernice che cola */
    { const F = faccia(POSTI.illustrazioni); for (const [k, u, y, la, st] of [[9, -5.2, 2.5, 2.4, 0], [5, 5.2, 2.5, 2.4, 0], [6, -5.2, 6.6, 2.4, 0], [4, 5.2, 6.6, 2.4, 0]]) { const p = F.P(u, 0, .34); F.b(u, y - la * .75 - .10, .18, la + .22, la * 1.5 + .2, .22, NERO); posti.push([k, p[0], y, p[2], F.nx, F.nz, la, st, 1]); } for (let i = 0; i < 11; i++) { const u = Rr(-6.6, 6.6), l = Rr(.8, 3.0); F.b(u, 11.4 - l, .2, Rr(.06, .18), l, .03, scegli([SANGUE, [20, 18, 20], [150, 146, 138]]), { min: 1 }); } for (const k of [-1, 1]) F.luce(k * 5.0, 1.8, 5, [255, 214, 180], .55); }
    /* V · l'hotel: la guida rossa, la pensilina */
    { const F = faccia(POSTI.codice); F.b(0, .012, 5.4, 2.5, .02, 8.4, [104, 12, 10]); for (const k of [-1, 1]) { for (const s of [2.4, 5.0, 7.6]) { cil(...F.P(k * 1.75, 0, s), .055, 1.02, [150, 124, 76], { muro: true }); const p = F.P(k * 1.75, 1.02, s); palla(p[0], p[1] + .05, p[2], .09, [150, 124, 76]); } for (const s of [2.4, 5.0]) cavo(F.P(k * 1.75, .95, s), F.P(k * 1.75, .95, s + 2.6), .24, SANGUE, .032); } }
    await A.respiro();

    /* ---------------- il muro degli schermi: un telaio solo, dritto ---------------- */
    for (const [x, y, w, h] of SCHERMI) { box(x, y - h / 2 - .13, NORD + .20, w + .26, h + .26, .34, NERO, M0); }
    for (let x = -16.8; x <= 16.9; x += 4.2) if (Math.abs(x) > 4) asta([x, 0, NORD + .62], [x, 13.4, NORD + .62], .09, FERRO, 0, .09, false); for (const y of [6.72, 13.42]) box(0, y, NORD + .5, 33.8, .18, .5, FERRO, M0); box(0, 16.55, NORD + .5, 10.6, .16, .5, FERRO, M0);
    for (const [x, r, k] of [[0, 15, .50], [-11, 11, .34], [11, 11, .34]]) luce(x, NORD + 5, r, [168, 158, 150], k);
    for (let i = 0; i < (hi ? 16 : 9); i++) { const a = SCHERMI[1 + (R() * 8 | 0)], k = Rr(-1, 1); if (Math.abs(a[0] + k * a[2] * .4) < 5) continue; cavo([a[0] + k * a[2] * .4, a[1] - a[3] / 2, NORD + .5], [a[0] + k * a[2] * .4 + Rr(-3, 3), Rr(.05, 1), NORD + Rr(.7, 1.6)], Rr(-.4, .8), NERO, .035); }
    // i cumuli di televisori morti, ai due lati della porta: qualcuno fa ancora la neve
    for (const k of [-1, 1]) { const cx = k * 10.6, cz = NORD + 2.3; muro(cx - 4.2, NORD, cx + 4.2, cz + .9, 0, 2.4, 'macerie'); for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - r * 2; i++) { const x = cx + (i - (8 - r * 2) / 2) * .92 + Rr(-.1, .1), y = r * .68, z = cz + .35 - r * .42 + Rr(-.12, .12), ry = Rr(-.22, .22); tv(x, y, z, 0, ry); if (R() < .22) TVN.push([x, y, z, ry]); } }

    /* ---------------- la metro: la bocca, le scale, una scritta sola ---------------- */
    { const { x: X, z0, z1 } = SCALE; for (let i = 0; i < 18; i++) box(0, -.26 - i * .235, z0 + .19 + i * .38, X * 2, .24, .4, i % 2 ? [62, 58, 57] : [50, 47, 46], M0);
      for (const k of [-1, 1]) { box(k * (X + .14), -4.6, (z0 + z1) / 2, .28, 5.6, z1 - z0, [58, 55, 54], M0); muro(k * (X + .14) - .2, z0, k * (X + .14) + .2, z1 + 1, -1, 1.1, 'parapetto'); asta([k * (X - .12), .95, z0], [k * (X - .12), -3.1, z1], .04, [120, 106, 92], 0, .04, false); box(k * (X + .14), 1, (z0 + z1) / 2, .42, .10, z1 - z0, FERRO, M0); box(k * (X + .3), 0, z0 - .1, .7, 4.5, .7, PIETRA, { muro: true }); }
      box(0, -4.6, z1 + .1, X * 2 + .6, 4.9, .2, NERO, M0); box(0, -4.3, z1 - .04, X * 1.5, .10, .06, OSSO, { em: .5, muro: false }); luce(0, 21.4, 5, [225, 170, 125], .8); luce(0, 16.6, 6, [235, 175, 130], .7); alone(0, -1.4, 22.4, 2.6, [220, 160, 120], .4); vapore.push([0, -2, 21]);
      box(0, 4.4, z0 - .1, X * 2 + 1.9, 1.75, .74, NERO, M0); box(0, 6.15, z0 + 3.1, X * 2 + 1.9, .16, 7.2, PIETRA, M0); for (const k of [-1, 1]) asta([k * (X + .5), 0, z1 + .3], [k * (X + .5), 6.15, z1 + .3], .11, FERRO, 0, .11, false);
      targhe.push([6, 0, 5.28, z0 - .50, 0, -1, 6.4, 1.6], [6, 0, 5.28, z0 + .30, 0, 1, 6.4, 1.6]); }
    // la mappa: un pannello di ferro accanto alle scale
    { const x = 7.4, z = 13.4; for (const k of [-1, 1]) box(x + .12, 0, z + k * 1.78, .16, 3.5, .16, FERRO, { muro: true }); box(x + .12, 1.05, z, .14, 2.3, 3.7, NERO, M0); box(x - .1, 3.42, z, .6, .1, 3.9, FERRO, M0); box(x - .2, 3.36, z, .1, .06, 3.4, OSSO, { em: .7, muro: false }); luce(x - 1, z, 4.2, [226, 196, 160], .7); }


    /* ---------------- i manifesti: lastre nere accese ---------------- */
    FILE.forEach((z, j) => { for (const k of [-1, 1]) { const x = k * FX[j], ry = -k * FA, nx = Math.sin(ry), nz = Math.cos(ry), i = j * 2 + (k > 0 ? 1 : 0); box(x, 0, z, 2.6, .22, 1.3, CHIARA, { ...M0, ry }); box(x, .22, z, 2.0, 3.55, .42, NERO, { ry, muro: true, t: .97 }); box(x, 3.80, z, 2.06, .09, .50, FERRO, { ...M0, ry }); luce(x + nx * 1.6, z + nz * 1.6, 3.4, [255, 196, 150], .42);
      posti.push([[0, 1, 9, 2, 10, 4, 6, 7, 3, 14][i], x + nx * .245, 2.06, z + nz * .245, nx, nz, 1.62, 0]); posti.push([[5, 8, 11, 12, 13, 5, 8, 11, 12, 13][i], x - nx * .245, 2.06, z - nz * .245, -nx, -nz, 1.62, 0]); } });

    /* ---------------- l'orlo della buca ---------------- */
    orloBuca(A, hi);

    /* ---------------- il verde: le vasche degli alberi, le aiuole ad arco, i cespugli ai muri ---------------- */
    const TERRA = [26, 20, 18], vasca = (x, z, r) => { const n = hi ? 22 : 14; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, l = 6.2832 * r / n * .95, c = 78 + (i * 31) % 17; if (Math.abs(Math.atan2(Math.sin(a - Math.atan2(BUCA.z - z, BUCA.x - x)), Math.cos(a - Math.atan2(BUCA.z - z, BUCA.x - x)))) < .28) continue; box(x + Math.cos(a) * r, 0, z + Math.sin(a) * r, .34, .46, l, [c - 8, c - 2, c + 4], { ...M0, ry: -a }); } tornio(x, 0, z, [[r - .12, .20], [r * .6, .34], [.05, .40]], TERRA, 0, n); muro(x - r * .86, z - r * .86, x + r * .86, z + r * .86, 0, .9, 'vasca'); };
    ALBERI.forEach(([x, z, h, pe], i) => { const r = 1.95, d = Math.atan2(BUCA.z - z, BUCA.x - x); vasca(x, z, r); verde.albero(x, z, h, pe, d, i % 3 === 2 ? .16 : .06); if (i < 4) { verde.radice(x + Math.cos(d) * 1.2, z + Math.sin(d) * 1.2, .7 * (i % 2 ? 1 : -1)); verde.radice(x + Math.cos(d + .5) * 1.2, z + Math.sin(d + .5) * 1.2, i % 2 ? -1.1 : 1.1); } else verde.radice(x + Math.cos(d) * 1.2, z + Math.sin(d) * 1.2, i % 2 ? 1.6 : -1.6);
      for (let k = 0; k < 6; k++) { const a = d + .75 + k * .96, q = r * .62; verde.selvatico(x + Math.cos(a) * q, .34, z + Math.sin(a) * q, Rr(.55, .85), [2, 1, 3, 2, 1, 2][k], [.9, .8, .85, 1, .7, .9][k], k === 2 ? 2 : 0); } });
    /* le aiuole: quattro archi attorno alla buca. Un cordolo tagliato, il bosso tosato a palle, in mezzo il lampione che si china sull'occhio */
    const RA = 8.75, RB = 10.05; for (let q = 0; q < 4; q++) { const am = Math.PI / 4 + q * Math.PI / 2, D = .33, n = hi ? 12 : 8, P = (a, r) => [BUCA.x + Math.cos(a) * r, BUCA.z + Math.sin(a) * r];
      for (let i = 0; i < n; i++) { const a = am - D + (i + .5) / n * D * 2, c = 80 + (i * 29) % 15; for (const r of [RA, RB]) { const p = P(a, r); box(p[0], 0, p[1], .24, .42, r * D * 2 / n * .97, [c - 8, c - 2, c + 4], { ...M0, ry: -a }); } const [p, s] = [P(a, RA + .1), P(a, RB - .1)], [u, v] = [P(a + D / n * 1.02, RA + .1), P(a + D / n * 1.02, RB - .1)], [e, f] = [P(a - D / n * 1.02, RA + .1), P(a - D / n * 1.02, RB - .1)]; quad(sacco('pezzi'), [e[0], .33, e[1]], [u[0], .33, u[1]], [v[0], .33, v[1]], [f[0], .33, f[1]], TERRA); void p; void s; const m = P(a, (RA + RB) / 2); muro(m[0] - .62, m[1] - .62, m[0] + .62, m[1] + .62, 0, .9, 'vasca'); }
      for (const e of [-1, 1]) for (let j = 0; j < 7; j++) { const p = P(am + e * D, RA + .1 + (j + .5) / 7 * (RB - RA - .2)); box(p[0], 0, p[1], (RB - RA) / 7, .42, .22, CHIARA, { ...M0, ry: -(am + e * D) }); }
      for (let i = 0; i < 5; i++) { const a = am + (i - 2) * D * .42, p = P(a, 9.4), gr = i % 2 === 0; if (i === 2) { verde.selvatico(p[0], .33, p[1], .8, 2, .95); continue; } gr ? verde.tosato(p[0], .72, p[1], .56, .60, .56, 74, 1, hi ? 4 : 2) : verde.tosato(p[0], .58, p[1], .42, .42, .42, 48, .85, 1); }
      // il lampione: il collo si piega e la testa guarda giu', nella buca
      { const p = P(am, 9.4), k = (r, y) => { const w = P(am, r); return [w[0], y, w[1]]; }; cil(p[0], .3, p[1], .17, .5, FERRO, { ...M0, n: 10, r2: .10 }); tubo([k(9.4, .6), k(9.42, 2.4), k(9.36, 4.2), k(8.95, 5.35), k(8.2, 5.62), k(7.55, 5.15), k(7.35, 4.72)], .075, .05, FERRO, hi ? 8 : 5, hi ? 22 : 14); const t = k(7.32, 4.38); tornio(t[0], t[1], t[2], [[.34, 0], [.30, .10], [.15, .30], [.06, .40]], FERRO, 0, 12); tornio(t[0], t[1] - .10, t[2], [[.02, 0], [.17, .04], [.22, .12]], [255, 214, 160], .85, 12); luce(t[0], t[2], 6.2, [255, 186, 124], .85); luce(p[0], p[1], 3.2, [255, 186, 124], .35); alone(t[0], t[1], t[2], 1.9, [255, 190, 130], .5); } }
    /* ai piedi dei muri: aiuole lunghe fra una porta e l'altra, e il rampicante che scende */
    for (const k of [-1, 1]) for (const [z0, z1] of [[-2.4, 1.2], [-20.6, -15.2]]) { const x0 = k * 15.35, x1 = k * 16.9; for (let z = z0 + .3; z < z1; z += .62) box(x0, 0, z, .24, .40, .58, CHIARA, M0); for (const z of [z0, z1]) box((x0 + x1) / 2, 0, z, Math.abs(x1 - x0), .40, .22, CHIARA, M0); quad(sacco('pezzi'), k > 0 ? [x0, .32, z1] : [x1, .32, z1], k > 0 ? [x1, .32, z1] : [x0, .32, z1], k > 0 ? [x1, .32, z0] : [x0, .32, z0], k > 0 ? [x0, .32, z0] : [x1, .32, z0], TERRA); muro(Math.min(x0, x1), z0, Math.max(x0, x1), z1, 0, 1, 'vasca');
      const n = Math.round((z1 - z0) / 1.1); for (let i = 0; i < n; i++) { const z = z0 + .5 + i / Math.max(1, n - 1) * (z1 - z0 - 1); verde.selvatico(k * 16.15 + Rr(-.2, .2), .32, z, Rr(1.0, 1.7), [3, 1, 2][i % 3], [.72, .95, .8][i % 3], i % 3 === 0 ? 3 : 0); } }
    for (const [x, z, nx, la, y, giu] of [[-LATO, 1.6, 1, 4.6, 12.6, 6.5], [-LATO, -17.6, 1, 5.4, 11, 7], [LATO, -17.8, -1, 5.6, 11.4, 7.5], [LATO, .3, -1, 3.8, 13, 7], [-LATO, -31, 1, 4.4, 10.4, 5], [LATO, -30, -1, 6, 10.4, 6]]) verde.edera(x + nx * .06, y, z, nx, 0, la, giu, .92);
    for (const k of [-1, 1]) { verde.tosato(k * 3.5, .52, NORD + 3.0, .50, .56, .50, 60, 1, 1); tornio(k * 3.5, 0, NORD + 3.0, [[.40, 0], [.46, .10], [.42, .34], [.52, .48], [.48, .52]], CHIARA, 0, 14); muro(k * 3.5 - .4, NORD + 2.6, k * 3.5 + .4, NORD + 3.4, 0, 1, 'vasca'); verde.tosato(k * 4.6, .66, 15.7, .62, .66, .62, 70, 1, 2); tornio(k * 4.6, 0, 15.7, [[.46, 0], [.54, .12], [.48, .42], [.62, .62], [.56, .66]], CHIARA, 0, 14); muro(k * 4.6 - .5, 15.2, k * 4.6 + .5, 16.2, 0, 1, 'vasca'); }
    await A.respiro();

    /* ---------------- la sedia: vuota, con le gambe troppo lunghe. Guarda l'occhio anche lei ---------------- */
    { const x = -10.4, z = -28.6, ry = .62, c = Math.cos(ry), s = Math.sin(ry), W = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c], LE = [66, 38, 28], hS = 8.2; for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { asta(W(a * 1.55, 0, b * 1.5), W(a * 1.05, hS, b * 1.0), .085, LE, 0, .15, false); const p = W(a * 1.55, 0, b * 1.5); muro(p[0] - .16, p[2] - .16, p[0] + .16, p[2] + .16, 0, 6, 'gamba'); } for (const [y, k] of [[2.6, 1.38], [5.4, 1.22]]) for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) asta(W(p[0] * k, y + (p[1] === q[1] ? 0 : .5), p[1] * k * .97), W(q[0] * k, y + (p[1] === q[1] ? 0 : .5), q[1] * k * .97), .055, LE, 0, .055, false);
      { const p = W(0, hS, 0); box(p[0], hS, p[2], 2.5, .22, 2.4, LE, { ...M0, ry }); box(p[0], hS + .22, p[2], 2.2, .16, 2.1, [96, 16, 14], { ...M0, ry, t: .94 }); } for (const a of [-1, 1]) asta(W(a * 1.08, hS, -1.05), W(a * 1.0, hS + 3.6, -1.45), .12, LE, 0, .08, false); for (const y of [1.2, 2.2, 3.2]) { const p = W(0, 0, -1.05 - y * .11); box(p[0], hS + y, p[2], 2.1, .42, .10, LE, { ...M0, ry }); } }

    /* ---------------- quello che resta ---------------- */
    macerie(14.6, -32.4, 1.3, 1.0, 0, 0); macerie(-14.6, -33.6, 1.2, .9, 0, 0);
    for (const k of [-1, 1]) { muro(k > 0 ? 16.6 : -18.4, 15.4, k > 0 ? 18.4 : -16.6, 26, 0, 6); for (let z = 16; z < 25; z += .5) { asta([k * 17.4, 0, z], [k * 17.4, 3.5, z], .034, NERO, 0, .034, true); asta([k * 17.4, 3.5, z], [k * 17.4, 3.9, z], .05, NERO, 0, .005, true); } for (const y of [.6, 3.1]) asta([k * 17.4, y, 15.6], [k * 17.4, y, 25], .05, FERRO, 0, .05, false); }
    cil(FUOCO[0], 0, FUOCO[1], .33, .86, [58, 34, 26], { muro: true, n: 14 }); for (const y of [.02, .30, .58, .82]) cil(FUOCO[0], y, FUOCO[1], .355, .05, [44, 30, 26], { muro: false, n: 14 }); fiamma(FUOCO[0], .78, FUOCO[1], .62);
    for (const [z, r, k] of [[9, 17, .26], [-22, 17, .24]]) luce(0, z, r, [120, 176, 176], k);   // il chiarore freddo del cielo
    vapore.push([-3.2, 0, 3.6], [3.6, 0, -25], [-13, 0, 6]);
    // i colori si calmano: niente calcinacci chiari, niente mattoni accesi
    for (const S of [sacco('pezzi'), sacco('minuti')]) for (let i = 0; i < S.c.length; i += 4) { if (S.c[i + 3] > 1) continue; const y = S.c[i] * .3 + S.c[i + 1] * .55 + S.c[i + 2] * .15, k = Math.min(1, 112 / (y + 12)); for (let q = 0; q < 3; q++) S.c[i + q] = (y + (S.c[i + q] - y) * .72) * k; }
    piante.length = 0; tri = verde.chiudi();   // il verde e' tutto di piazza/verde.js
    void C; void RUG; void PIETRA; void cavo;
  }
  let tri = 0;
  const TVN = [];   // i televisori che fanno la neve: x, y, z, verso
  const C = await creaCitta(g, L, hi, respiro, { scena, seme: 77, area: [-62, -72, 62, 58] });
  await respiro();
  const buca = creaBuca({ g, L, hi }); buca.alla(Y);
  await respiro();

  /* ======================================================================
     PER TERRA: attorno alla buca le pietre fanno un'iride, piu' in la' lastroni; dove l'acqua si ferma si specchia il cielo
     ====================================================================== */
  {
    const p = [], ix = [], tr = (a, b, c) => { const o = p.length / 3; p.push(...a, ...b, ...c); ix.push(o, o + 1, o + 2); }, q = (a, b, c, d) => { tr([a, 0, d], [c, 0, d], [c, 0, b]); tr([a, 0, d], [c, 0, b], [a, 0, b]); }, Q = 9;
    q(-40, -50, 40, BUCA.z - Q); q(-40, BUCA.z - Q, -Q, BUCA.z + Q); q(Q, BUCA.z - Q, 40, BUCA.z + Q); q(-40, BUCA.z + Q, 40, SCALE.z0); q(-40, SCALE.z0, -SCALE.x, SCALE.z1); q(SCALE.x, SCALE.z0, 40, SCALE.z1); q(-40, SCALE.z1, 40, 40);
    const N = 72, V = (i, r) => { const a = i / N * 6.28319, c = Math.cos(a), s = Math.sin(a), k = r || Q / Math.max(Math.abs(c), Math.abs(s)); return [BUCA.x + c * k, 0, BUCA.z + s * k]; }; for (let i = 0; i < N; i++) { tr(V(i, BUCA.r + .1), V(i + 1), V(i)); tr(V(i, BUCA.r + .1), V(i + 1, BUCA.r + .1), V(i + 1)); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix);
    const m = new T.Mesh(G, L.mat('pavimento', 'uniform mat4 uRifM; varying vec3 vP; varying vec4 vR; void main(){vP=position;vR=uRifM*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      uniform sampler2D uRif; uniform float uRifOk; varying vec3 vP; varying vec4 vR;
      vec2 gocce(vec2 p){vec2 r=vec2(0.);for(int k=0;k<${hi ? 2 : 1};k++){vec2 q=p*(k==0?1.9:3.1)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float h=h2(i),a=fract(uT*(.8+h*.5)+h*9.);vec2 o=f-(vec2(h2(i+3.),h2(i+8.))-.5)*.5;float d=length(o),w=sin((d-a*.45)*48.)*smoothstep(.07,0.,abs(d-a*.45))*(1.-a);r+=o/max(d,.01)*w;}return r;}
      void main(){
        vec2 p=vP.xz,k=p-vec2(${BUCA.x.toFixed(1)},${BUCA.z.toFixed(1)});vec3 v=vP-uCam;float dist=length(v);v/=dist;float e=max(fwidth(p.x),fwidth(p.y)),fine=1.-smoothstep(.02,.14,e),R=length(k),an=atan(k.y,k.x);
        vec2 f,D,id;float gi,iride=1.-step(14.6,R);
        if(iride>.5){float an0=floor((R-8.)/1.32),n=floor(6.28319*(8.7+an0*1.32)/1.75),ri=8.+an0*1.32;f=vec2(fract(an/6.28319*n+.5*mod(an0,2.)),(R-ri)/1.32);D=vec2(6.28319*R/n,1.32);id=vec2(floor(an/6.28319*n+.5*mod(an0,2.)),an0+60.);}
        else{D=vec2(2.4,1.5);vec2 q=p/D;q.x+=.5*mod(floor(q.y),2.);id=floor(q);f=fract(q);}
        vec2 b=min(f,1.-f)*D;gi=min(b.x,b.y);if(iride<.5)gi=min(gi,max(0.,R-14.6));float h=h2(id),fu=1.-smoothstep(.010,.024+e,gi);
        float g3=texture2D(uGrana,p*.83).b,g4=texture2D(uGrana,p*2.7).r,g1=texture2D(uGrana,p*.11+h).g,cr=abs(texture2D(uGrana,p*.19+h*3.).g-.5),rotta=step(.86,h)*smoothstep(.010,.0,cr)*fine;
        vec3 al=vec3(.082,.080,.082)*(.66+.55*h)*(.70+.35*g3+.25*g1);
        // l'iride: fibre chiare e scure incastrate nella pietra, che si allargano; due cerchi d'ottone
        if(iride>.5){float t=(R-8.)/6.6,f1=texture2D(uGrana,vec2(an*1.5915,R*.030)).r,f2=texture2D(uGrana,vec2(an*3.8197+.4,R*.045)).g,w=smoothstep(.40,.66,f1*.62+f2*.42);al*=mix(vec3(.62,.66,.70),mix(vec3(2.35,1.75,1.15),vec3(1.15,1.75,1.55),smoothstep(.10,.75,t)),w*(1.-.55*t));al*=mix(.62,1.,smoothstep(0.,.35,abs(t-.5)*2.+.3));}
        float ot=smoothstep(.035+e,.028,abs(R-14.6))+smoothstep(.030+e,.024,abs(R-10.62))*step(0.,1.);al*=1.-.80*max(fu,rotta)*mix(.55,1.,fine);al*=.78+.22*smoothstep(0.,.09,gi);al=mix(al,vec3(.34,.22,.10)*(.6+.5*g4),min(1.,ot));
        vec4 Lq=luceQui(p);vec3 lu=neon(vP,vec3(0.,1.,0.))*(.35+.65*Lq.a)+cielo(vec3(0.,1.,0.))*Lq.a*1.6;vec3 c=al*lu*2.3;
        // l'acqua: ferma nei bassi, col bordo netto; altrove la pietra e' solo umida
        float ba=texture2D(uGrana,p*.043+.37).r*.7+texture2D(uGrana,p*.13).g*.3+(1.-smoothstep(0.,.10,gi))*.035-.05*step(R,8.05),pz=smoothstep(.555,.580,ba)*step(R,40.),umido=smoothstep(.47,.555,ba);
        c*=mix(1.,.62,umido);vec2 rn=dist<24.?gocce(p)*(1.-dist/24.)*.8*pz:vec2(0.);float fr=pw(1.-max(0.,-v.y),4.),fo=mix(mix(.015,.16,fr)*(.4+.6*umido),mix(.16,.90,fr),pz)*(.45+.55*Lq.a);fo=mix(fo,mix(.2,.8,fr),min(1.,ot)*.5);
        vec3 rif;if(uRifOk>.5){vec2 uv=vR.xy/vR.w+rn*.016+vec2((g3-.5)*.003,0.)*(1.-pz);if(pz>.5)rif=min(texture2D(uRif,uv).rgb,vec3(4.));else{float st=.040*min(1.,7./max(dist,3.)+.2),j=h2(gl_FragCoord.xy+fract(uT)*60.);rif=min(texture2D(uRif,uv+vec2(0.,(j-.4)*st)).rgb,vec3(1.5));}}
        else{vec3 r=reflect(v,normalize(vec3(rn.x*.3,1.,rn.y*.3)));rif=coloreAria(r)+luceQui(p+r.xz*6.).rgb;}
        c+=rif*fo*1.10;c+=length(rn)*lu*.05;
        // il rosso della buca che striscia fuori, a respiri
        c+=al*vec3(1.2,.15,.06)*exp(-max(0.,R-8.)*.55)*(.55+.18*sin(uT*1.4));
        gl_FragColor=vec4(aria(c,vP),1.);
      }`)); m.matrixAutoUpdate = false; m.raycast = () => { }; m.renderOrder = 1; g.add(m);
  }

  /* ======================================================================
     LE SCRITTE: una tela sola, un carattere solo. Le targhe delle porte e l'insegna della metro
     ====================================================================== */
  {
    const k = hi ? 1 : .5, W = 1024, H = 256, c = document.createElement('canvas'); c.width = W * 2 * k; c.height = H * 4 * k; const f = c.getContext('2d'); f.scale(k, k); f.fillStyle = '#000'; f.fillRect(0, 0, W * 2, H * 4); f.textBaseline = 'middle';
    const FT = 'Impact,"Arial Narrow","Helvetica Neue",Arial,sans-serif', spazi = (t, x, y, sp) => { for (const ch of t) { f.fillText(ch, x, y); x += f.measureText(ch).width + sp; } return x; }, largo = (t, sp) => [...t].reduce((a, ch) => a + f.measureText(ch).width + sp, -sp);
    PORTE.forEach((p, i) => { f.save(); f.translate(i % 2 * W, (i >> 1) * H); const t = p.nome.toUpperCase(); f.fillStyle = '#ff3a24'; f.font = `400 150px ${FT}`; f.textAlign = 'left'; const n = largo(p.num, 6); let d = 118; do { f.font = `400 ${d}px ${FT}`; d -= 3; } while (largo(t, 7) + n + 110 > W - 60 && d > 40); const w = largo(t, 7), x0 = (W - w - n - 74) / 2; f.fillStyle = '#efe0c6'; spazi(t, x0 + n + 74, H / 2 + 6, 7); f.font = `400 150px ${FT}`; f.fillStyle = '#ff3a24'; spazi(p.num, x0, H / 2 + 6, 6); f.fillRect(x0 + n + 34, 62, 6, H - 124); f.restore(); });
    f.save(); f.translate(0, 3 * H); f.fillStyle = '#efe0c6'; f.font = `400 178px ${FT}`; f.textAlign = 'left'; const w = largo('LIMINAL', 30); spazi('LIMINAL', (W - w) / 2, H / 2 - 16, 30); f.fillStyle = '#ff3a24'; f.fillRect((W - w) / 2, H - 46, w, 9); f.restore();
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; U.uTarghe = { value: t };
    const p = [], u = [], n = [], ix = []; targhe.forEach(([q, x, y, z, nx, nz, w2, h2]) => { const o = p.length / 3, tx = nz, tz = -nx, a = q % 2 / 2, b = 1 - (q >> 1) / 4; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + tx * i * w2 / 2, y + j * h2 / 2, z + tz * i * w2 / 2); n.push(nx, 0, nz); u.push(a + (i + 1) / 4, b - (1 - j) / 8, q); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aU', new T.Float32BufferAttribute(u, 3)); G.setIndex(ix);
    const m = new T.Mesh(G, L.mat('targhe', 'attribute vec3 aU; varying vec3 vU,vP,vN; void main(){vU=aU;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      uniform sampler2D uTarghe; varying vec3 vU,vP,vN; void main(){vec3 t=texture2D(uTarghe,vU.xy).rgb;t*=t;float g=texture2D(uGrana,vP.xy*.6+vP.z*.6).r;vec3 c=t*(.10+1.45*tremi(vP.xz))*(.70+.45*g)+vec3(.012,.010,.011)*(neon(vP,vN)*2.+1.)*(.4+g);gl_FragColor=vec4(limpida(c,vP),1.);}`)); m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
  }

  { const n = hi ? 1100 : 380, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n; const m = new T.Mesh(G, L.pioggia); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 9; g.add(m); }

  /* ======================================================================
     LE PORTE: chiuse. Si tocca, si entra
     ====================================================================== */
  const porta = {};
  for (const p of PORTE) { const [x, z, nx, nz] = POSTI[p.id], v = vista(x, z, nx, nz, 2.4, 3.6); porta[p.id] = { view: v }; nodes.push({ id: p.id, label: p.nome, view: v }); toccabile(5.2, 6.8, 1.2, x + nx * .5, 3.4, z + nz * .5, Math.atan2(nx, nz), { label: p.num + ' · ' + p.nome + ' · entra', view: v, porta: true, action() { ctx.suoni?.evento?.('porta'); ctx.entra && ctx.entra(p.id); } }); }

  /* ======================================================================
     IL MURO DEGLI SCHERMI: da lontano la neve; a meta' piazza parte l'occhio di liminal, poi YouTube.
     Lo stesso video si prende anche il cielo, al posto di Charles; se ti allontani lui torna
     ====================================================================== */
  const neve = neveTv(), neveM = new T.MeshBasicMaterial({ map: neve.t, toneMapped: false, fog: false }); neveM.color.setScalar(.55);
  const conVideo = !!window.videoEsterni, video = schermiVideo(ctx, { audio: true, volume: .3, giro: VIDEO_MURO, voce: 0, vicino: 6, lontano: 52 });
  const PARTE = 36, SMETTE = 41; let attivo = false, vicino = false; const spot = spotOcchio({ volume: .3, entra: PARTE + 1, esce: SMETTE + 1, lontano: 55, fine: () => { if (attivo) video.accendi(true); } });
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (attivo && video.acceso) video.pausa(si); });
  SCHERMI.forEach(([x, y, w, h], i) => {
    const s = new T.Mesh(new T.PlaneGeometry(w, h), neveM); s.position.set(x, y, NORD + .40); s.layers.enable(1); g.add(s); spot.aggiungi(s, w, h);
    if (conVideo) video.aggiungi(s, w, h, VIDEO_MURO[0], neveM, 'il muro degli schermi', i ? (hi ? 280 : 210) : (hi ? 560 : 360));
    interact.push({ mesh: s, label: 'lo schermo · il muro dei video', view: null, action: () => say(!spot.finito ? 'prima c\'è solo la neve. poi, se ti avvicini, si apre l\'occhio di liminal.' : 'tutti gli schermi passano lo stesso video del sito, e anche il cielo. il suono viene da quello grande.') });
  });
  if (navigator.connection?.saveData) spot.chiudi();
  { const p = [], u = [], ix = []; TVN.forEach(([x, y, z, ry]) => { const s = Math.sin(ry), c = Math.cos(ry), o = p.length / 3; for (const [a, b] of [[-.29, 0], [.29, 0], [.29, .46], [-.29, .46]]) { p.push(x + s * .345 + c * a, y + .1 + b, z + c * .345 - s * a); u.push(a / .58 + .5, b / .46); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); G.setIndex(ix); const m = new T.Mesh(G, neveM); m.raycast = () => { }; m.layers.enable(1); g.add(m); }

  /* ======================================================================
     LA METRO: la mappa si tocca, le scale si scendono
     ====================================================================== */
  let puntoQui;
  {
    const FERMATE = [['sala', 'Radio KaOsS', 150, 330], ['live', 'la stanza del live', 150, 470], ['corridoio', 'la piazza', 400, 330], ['chi', 'I · la cucina', 400, 140], ['visual', 'III · il cinema', 560, 180], ['cosmo', 'IV · la cameretta', 600, 470], ['codice', 'V · la hall dell\'hotel', 660, 330], ['lift', 'l\'ascensore', 820, 230], ['gioco2', '1 · Lucidus', 930, 140], ['gioco1', '2 · il fanciullo', 930, 320, 'sotto'], ['illustrazioni', 'VI · la mostra', 400, 560]];
    const LINEE = [['#c4211c', 'linea KaOsS', ['live', 'sala', 'corridoio']], ['#e8b820', 'linea Chi sono', ['corridoio', 'chi']], ['#2ab8a0', 'linea Visual', ['corridoio', 'visual']], ['#3a6ad8', 'linea Cosmo', ['corridoio', 'cosmo']], ['#5aa82a', 'linea Codice', ['corridoio', 'codice', 'lift', 'gioco2']], ['#5aa82a', '', ['lift', 'gioco1']], ['#b89a6a', 'linea Illustrazioni', ['corridoio', 'illustrazioni']]];
    const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const f = c.getContext('2d'), pos = id => FERMATE.find(q => q[0] === id); let s = 40; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
    f.fillStyle = '#d9d0ba'; f.fillRect(0, 0, 1024, 640); for (let i = 0; i < 26; i++) { const x = R() * 1024, y = R() * 640, r = 30 + R() * 110, q = f.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(70,40,24,${.05 + R() * .14})`); q.addColorStop(1, 'rgba(70,40,24,0)'); f.fillStyle = q; f.fillRect(x - r, y - r, r * 2, r * 2); }
    f.fillStyle = '#141110'; f.fillRect(0, 0, 1024, 64); f.fillStyle = '#e8dec8'; f.font = 'bold 34px Arial, sans-serif'; f.fillText('LIMINAL · RETE DELLE STANZE', 28, 44); f.font = '18px Arial, sans-serif'; f.fillStyle = '#ff4030'; f.fillText('tocca: scendi in metro', 790, 42);
    for (const [col, , fe] of LINEE) { f.strokeStyle = col; f.lineWidth = 14; f.lineCap = f.lineJoin = 'round'; f.beginPath(); fe.forEach((id, i) => { const [, , x, y] = pos(id); if (!i) return f.moveTo(x, y); const [, , px, py] = pos(fe[i - 1]), dx = x - px, dy = y - py, k = Math.min(Math.abs(dx), Math.abs(dy)); f.lineTo(px + Math.sign(dx) * k, py + Math.sign(dy) * k); f.lineTo(x, y); }); f.stroke(); }
    for (const [id, nome, x, y, dove] of FERMATE) { const sc = ['corridoio', 'codice', 'sala', 'lift'].includes(id); f.fillStyle = '#fff'; f.strokeStyle = '#141110'; f.lineWidth = sc ? 7 : 5; f.beginPath(); f.arc(x, y, sc ? 19 : 13, 0, 7); f.fill(); f.stroke(); f.fillStyle = '#141110'; f.font = `${sc ? 'bold ' : ''}23px Arial, sans-serif`; const w = f.measureText(nome).width; if (dove === 'sotto') f.fillText(nome, Math.min(x - w / 2, 1004 - w), y + 44); else f.fillText(nome, x + 26 + w > 1010 ? Math.min(x - w / 2, 1004 - w) : x + 26, y < 200 ? y - 20 : y + 12 - 26); }
    let lx = 28; for (const [col, n] of LINEE) { if (!n) continue; f.fillStyle = col; f.fillRect(lx, 606, 26, 10); f.fillStyle = '#2a2420'; f.font = '15px Arial, sans-serif'; f.fillText(n, lx + 32, 616); lx += 40 + f.measureText(n).width; }
    f.fillStyle = '#a4150f'; f.font = 'italic 16px Arial, sans-serif'; f.fillText('il mondo fuori non è sulla mappa. ci si arriva a piedi, dal vault dell\'hotel.', 480, 580); f.fillStyle = 'rgba(120,10,8,.72)'; for (let k = 0; k < 5; k++) { f.save(); f.translate(842 + k * 15, 496 - Math.abs(k - 2) * 9); f.beginPath(); f.ellipse(0, 0, 6, 17, (k - 2) * .16, 0, 7); f.fill(); f.restore(); } f.beginPath(); f.ellipse(872, 536, 30, 24, 0, 0, 7); f.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const MW = 3.5, MH = MW * 640 / 1024, q = new T.Group(); q.position.set(7.4 + .03, 2.2, 13.4); q.rotation.y = -Math.PI / 2; g.add(q); const v = vista(7.4, 13.4, -1, 0, 2.1, 2.5); nodes.push({ id: 'mappa', label: 'la mappa', view: v });
    const carta = new T.Mesh(new T.PlaneGeometry(MW, MH), new T.MeshBasicMaterial({ map: t, color: 0x8f8a84, toneMapped: false, fog: false })); q.add(carta);
    puntoQui = new T.Mesh(new T.CircleGeometry(.055, 20), new T.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false, fog: false })); const [, , qx, qy] = pos('corridoio'); puntoQui.position.set((qx / 1024 - .5) * MW, (.5 - qy / 640) * MH, .02); puntoQui.raycast = () => { }; q.add(puntoQui);
    for (const [id, nome, x, y] of FERMATE) { const h = new T.Mesh(new T.CircleGeometry(.13, 12), tocco); h.position.set((x / 1024 - .5) * MW, (.5 - y / 640) * MH, .03); q.add(h); interact.push({ mesh: h, label: 'metro · ' + nome + (id !== 'corridoio' ? ' · scendi in stazione' : ''), view: v, action: () => { if (id === 'corridoio') say('sei qui.'); else if (ctx.metro) ctx.metro(id); } }); }
    interact.push({ mesh: carta, label: 'la mappa della metropolitana · scendi in stazione', view: v, action: () => ctx.metro && ctx.metro(null) });
    toccabile(6.4, 1.8, .6, 0, 5.05, SCALE.z0 - .2, 0, { label: 'la metro · scendi le scale', view: null, action: () => say('le scale scendono alla metro: il treno porta in tutte le stanze.') });
  }
  creaManifesti({ g, L, hi, ctx, vicino: (x, z, nx, nz, y) => vista(x, z, nx, nz, y, 1.9), interact, posti, say });

  /* ======================================================================
     CHI CI VIVE, E IL CIELO
     ====================================================================== */
  const P = { x: 0, y: 0, z: 13, vx: 0, vz: 0 };
  const suolo = (x, z, r = .28) => { if (Math.abs(x) < SCALE.x - .3 && z > SCALE.z0 - .6 && z < SCALE.z1 - .8) return true; if (Math.hypot(x - BUCA.x, z - BUCA.z) < BUCA.r + 1.0 + r) return false; if (z > SCALE.z0 - .55 || z < NORD + 1.1 || Math.abs(x) > LATO - .55) return false; return !C.ostacolo(x, z, 0, 1.6, r, .5); };
  let vita = null, ultimaCam = null; const cielo = creaCielo({ g, L, hi }), suCielo = conVideo ? video.aggiungi(cielo.riquadro, 1, .5625, VIDEO_MURO[0], cielo.riquadro.material, 'il cielo', hi ? 960 : 480, { cielo: true }) : null; const pronte = creaCreature({ g, L, hi }).then(K => {
    vita = animaPiazza({ K, hi, P, suolo: (x, z, r) => z < 16 && suolo(x, z, r), schermiZ: NORD, fuoco: FUOCO, bordi: [[-14.4, 3.2, 1.0], [15.3, -4.6, 1.2], [-14.2, -13.4, 1.0], [15.2, 11.4, 1.0], [15.0, -33.4, .9], [8.4, -22.6, .8], [-4.7, 11.6, .6]], grande: [-9.0, 5.4, 2.6, 2.3],
      seduti: [[-3.3, 0, -31.0, 3.05, .74], [-2.45, 0, -31.3, 3.2, .62], [-4.3, 0, -31.4, 2.8, .80], [3.0, 0, -31.2, -3.05, .70], [3.95, 0, -30.9, -2.8, .82], [-11.6, 2.1, NORD + 2.0, .4, .72], [10.2, 2.1, NORD + 2.0, -.3, .66], [FX[1] + .2, 3.89, FILE[1], -1.2, .60]].slice(0, hi ? 9 : 7) });
    vita.update(0, .01); if (g.visible) ctx.precompila?.();
  }).catch(e => console.warn('piazza: le creature non arrivano', e));

  /* che cosa passa in cielo: lo stesso video del muro, quando sei abbastanza vicino da farlo partire */
  function alCielo() {
    const d = P.z - NORD; vicino = d < (vicino ? SMETTE : PARTE); cielo.riquadro.visible = vicino && spot.finito;
    cielo.mostra(!vicino ? CHARLES : spot.visibile ? SPOT : spot.finito && suCielo && video.acceso && suCielo.vivo ? VIDEO : CHARLES, spot.tex);
  }

  /* ======================================================================
     LE LAMPADE: ognuna sfarfalla per conto suo; ogni tanto va via la corrente a tutte
     ====================================================================== */
  const lampade = [...PORTE.map(p => [POSTI[p.id][0] + POSTI[p.id][2] * 1.5, POSTI[p.id][1] + POSTI[p.id][3] * 1.5, 7.5]), [0, NORD + 6, 17], [0, 18.5, 7], [BUCA.x, BUCA.z, 13]].map(([x, z, r], i) => { U.uTremi.value[i].set(x, z, r, 1); return { v: 1, t: 1 + Math.random() * 6, giu: 0, fuoco: i === 8, schermi: i === 6 }; }); let salto = 26;
  function sfarfalla(t, dt) {
    if ((salto -= dt) < -1.5) salto = 34 + Math.random() * 40; const via = salto < 0 && (salto < -.35 || Math.sin(salto * 90) > 0);
    lampade.forEach((l, i) => {
      let m; if (l.fuoco) m = .84 + .12 * Math.sin(t * 1.4) + (cielo.rotto > .3 ? -.55 * Math.random() : 0);
      else { if ((l.t -= dt) < 0) { l.giu = l.giu ? 0 : Math.random() < .25 ? 2 : 1; l.t = l.giu ? (l.giu > 1 ? .5 + Math.random() * 1.8 : .18 + Math.random() * .7) : 1.4 + Math.random() * 7; } m = l.schermi ? .80 + .20 * Math.sin(t * 7.3) * Math.sin(t * 3.1) - (l.giu ? .35 : 0) : l.giu > 1 ? .05 : l.giu ? (Math.random() < .5 ? .10 : 1) : .90 + .10 * Math.sin(t * 47 + i * 9); if (via && !l.schermi) m = .03; }
      l.v += (m - l.v) * Math.min(1, dt * 34); U.uTremi.value[i].w = l.v;
    });
  }

  /* ======================================================================
     IL RIFLESSO sulla pietra bagnata: la piazza capovolta, piccola (come in notte04/notte.js)
     ====================================================================== */
  const rt = new T.WebGLRenderTarget(hi ? 640 : 256, hi ? 360 : 256, { type: T.HalfFloatType, depthBuffer: true }); rt.texture.generateMipmaps = false; U.uRif.value = rt.texture;
  const cR = new T.PerspectiveCamera(); cR.layers.set(1); const rC = new T.Vector3(), tA = new T.Vector3(), qt = new T.Quaternion(), mezzo = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), lente = new T.Vector3(); let giroR = 0;
  function riflesso(camera, renderer) {
    const ogni = !hi || ctx.livello === 1 ? 2 : ctx.livello > 1 ? 3 : 1; if (!renderer || (giroR++ % ogni && U.uRifOk.value)) return;   // se il computer fatica il riflesso si rifa' un fotogramma si' e due no
     const w = hi ? Math.min(768, Math.round(renderer.domElement.width * .5)) : Math.min(300, Math.round(renderer.domElement.width * .5)), h = Math.max(64, Math.round(w / camera.aspect)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); rC.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(tA); cR.position.set(rC.x, 2 * Y - rC.y, rC.z); cR.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(qt)); cR.up.y *= -1; cR.up.negate(); cR.lookAt(rC.x + tA.x, 2 * Y - rC.y - tA.y, rC.z + tA.z); cR.projectionMatrix.copy(camera.projectionMatrix); cR.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cR.updateMatrixWorld();
    U.uRifM.value.copy(mezzo).multiply(cR.projectionMatrix).multiply(cR.matrixWorldInverse).multiply(g.matrixWorld); const u0 = lente.copy(U.uCam.value); U.uCam.value.set(rC.x, Y - rC.y, rC.z); U.uRifOk.value = 0; U.uFig.value.w = 1;
    const tr = renderer.getRenderTarget(), sm = renderer.shadowMap.autoUpdate, ex = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cR); renderer.setRenderTarget(tr); renderer.shadowMap.autoUpdate = sm; renderer.toneMapping = ex; U.uCam.value.copy(u0); U.uRifOk.value = 1; U.uFig.value.w = 0;
  }

  /* ======================================================================
     CAMMINARE: piu' svelti che nelle stanze, e le scale scendono davvero
     ====================================================================== */
  const st = () => ctx.viaggio.st, ultima = new T.Vector3(1e9, 0, 0); let scesa = false;
  const quota = (x, z) => z > SCALE.z0 && Math.abs(x) < SCALE.x ? -Math.min(4, (z - SCALE.z0) * .62) : 0;
  function motore(dt, f, s) {
    const cam = ctx.camera, S = st(); if (Math.abs(cam.position.y - Y) > 12) return;   // ci hanno portati in un'altra stanza
    if (ultima.distanceToSquared(cam.position) > .0004) { P.x = cam.position.x; P.z = cam.position.z; P.vx = P.vz = 0; }
    const l = Math.hypot(f, s), joy = Math.hypot(S.joy.x, S.joy.y); if (l > 1) { f /= l; s /= l; } const v = S.keys.ShiftLeft || S.keys.ShiftRight || joy > .9 ? 5.6 : 3.3, a = Math.sin(S.yaw), c = Math.cos(S.yaw), k = 1 - Math.exp(-dt * 11); if (S.keys.KeyQ) S.yaw += dt * 1.6; if (S.keys.KeyE) S.yaw -= dt * 1.6;
    P.vx += ((-a * f + c * s) * v - P.vx) * k; P.vz += ((-c * f - a * s) * v - P.vz) * k; const n = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / .2)), d = dt / n, r = P.y < -.2 ? .2 : .28;
    for (let i = 0; i < n; i++) { const x = P.x + P.vx * d, z = P.z + P.vz * d, dentro = !suolo(P.x, P.z, r); if (dentro || suolo(x, z, r)) { P.x = Math.max(-LATO + .4, Math.min(LATO - .4, x)); P.z = Math.max(NORD + .9, Math.min(SCALE.z1 - 1, z)); } else if (suolo(x, P.z, r)) P.x = x; else if (suolo(P.x, z, r)) P.z = z; }
    P.y += (quota(P.x, P.z) - P.y) * Math.min(1, dt * 14); cam.position.set(P.x, Y + P.y + OCCHI, P.z); ultima.copy(cam.position);
  }

  /* chi ti guarda le mani guarda anche queste: luci vere, solo per il corpo in prima persona */
  g.add(new T.HemisphereLight(0x6a5a58, 0x401410, 1.0)); const tua = new T.PointLight(0xff5a3a, 5, 9, 1.6); g.add(tua);
  const at = (x, y, z) => [x, Y + y, z], entry = { pos: at(0, OCCHI, 13.4), look: at(0, 7.8, -8), su: .30 }, daMetro = { pos: at(0, OCCHI, 15.6), look: at(0, 7.3, -6), su: .30 };
  let fog0 = null, fov0 = 0, near0 = 0, far0 = 0, rend = null, nevT = 0, lampo = 9; const colL = new T.Color();
  /* i muri della citta' fermano i colpi (e si bucano): li cerca nella sua griglia, non triangolo per triangolo */
  const muro = new T.Object3D(); g.add(muro); muro.raycast = (rc, hits) => { const o = rc.ray.origin, d = rc.ray.direction, far = Math.min(rc.far, 140), m = C.raggio(o.x, o.y - Y, o.z, d.x, d.y, d.z, far); if (m < far - 1e-3 && !(C.RN.y > .9 && Math.hypot(o.x + d.x * m - BUCA.x, o.z + d.z * m - BUCA.z) < BUCA.r)) hits.push({ distance: m, point: o.clone().addScaledVector(d, m), object: muro, normale: C.RN.clone() }); };
  const obj = {
    muro, Y, group: g, interact, nodes, entry, porta, daMetro, libero: (x, z) => suolo(x, z), colliders, bounds: { x0: -LATO, x1: LATO, z0: NORD, z1: SCALE.z1 }, citta: { pronta: true }, aloni: C.aloni, luce: L, P, get vita() { return vita; }, pronte, quota,
    buca, cielo, spot, video, volanti: () => [buca.bersaglio],
    spavento() { vita && vita.spavento(); },
    primaDisegno(camera) { riflesso(camera, rend); }, dopoDisegno() { },
    attiva(si) {
      attivo = si; spot.attiva(si); if (!si || spot.finito) video.accendi(si); const c = ctx.camera, S = st();
      if (si) { fog0 = scene.fog; scene.fog = null; fov0 = c.fov; near0 = c.near; far0 = c.far; c.fov = Math.max(c.fov, ctx.touch ? 74 : 72); c.near = .07; c.far = 1200; c.updateProjectionMatrix(); S.motore = motore; ultima.set(1e9, 0, 0); scesa = false; }
      else { if (S.motore === motore) S.motore = null; scene.fog = fog0; c.fov = fov0; c.near = near0; c.far = far0; c.updateProjectionMatrix(); }
    },
    update(t, dt, cam, renderer) {
      if (!g.visible) return; dt = Math.min(dt, .1); rend = renderer || rend; ultimaCam = cam || ultimaCam; U.uT.value += dt; const T0 = U.uT.value;
      if (cam) { P.x = cam.position.x; P.z = cam.position.z; U.uCam.value.set(cam.position.x, cam.position.y - Y, cam.position.z); C.guarda(P.x, OCCHI, P.z); spot.aggiorna(cam, dt); alCielo(); if (renderer) video.aggiorna(cam, renderer, dt); }
      // le scale: dopo qualche gradino si e' in metro
      if (P.z > SCALE.z0 + 2.4 && Math.abs(P.x) < SCALE.x && !scesa) { scesa = true; say('scendi le scale… la metro'); ctx.metro && ctx.metro(null); } if (P.z < SCALE.z0) scesa = false;
      if ((nevT -= dt) <= 0) { nevT = .09; neve.disegna(t); }
      cielo.update(T0, dt, cam || ultimaCam); buca.update(T0, dt, P, cielo.rotto); U.uBattito.value += ((cielo.fase ? 1.6 : 0) - U.uBattito.value) * Math.min(1, dt * 2);
      sfarfalla(T0, dt); neveM.color.setScalar(.38 + .22 * lampade[6].v);
      // i lampi
      U.uLampo.value *= Math.exp(-dt * 5); if ((lampo -= dt) < 0) { lampo = Math.random() < .35 ? .16 : 14 + Math.random() * 22; U.uLampo.value = .45 + Math.random() * .4; }
      C.luceA(P.x, P.z, colL); tua.color.copy(colL).multiplyScalar(1 / Math.max(.05, colL.r, colL.g, colL.b)); tua.position.set(P.x + .8, 2.6, P.z + .4);
      puntoQui.visible = Math.sin(t * 5) > -.3; if (vita) vita.update(T0, dt);
    }
  };
  void NT; ctx.__piazza = obj; return obj;
}
