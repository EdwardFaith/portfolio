/* =========================================================
   LA PIAZZA — l'atrio del sito 3D.
   Una citta' finita: pietra nera bagnata, muri alti senza finestre, e
   a nord il cielo del disegno del vortice, con le due mani che tengono
   il filo. Tutto tira l'occhio li': i binari per terra, le due file di
   manifesti accesi, gli stendardi coi disegni, il muro degli schermi.

   Sei porte uguali e chiuse (I-VI), si toccano e si entra. A sud le
   scale della metro LIMINAL con la mappa. Poche luci, e sfarfallano:
   ognuna per conto suo (uTremi, notte04/luce.js).
   Chi ci gira: solo sagome nere (piazza/vita.js, piazza/creature.js).
   Il cielo: piazza/cielo.js. I manifesti: piazza/manifesti.js.

   Il motore e' quello del mondo fuori (notte04/). Nord = -z. Sta sotto
   terra (Y): main.js disegna solo la stanza dove si e'.
   ========================================================= */
import * as T from 'three';
import { creaLuce, NT } from './notte04/luce.js?v=6';
import { creaCitta } from './notte04/citta.js?v=7';
import { schermiVideo } from './schermi.js?v=8';
import { spotOcchio } from './spot.js?v=2';
import { creaCreature, scarica, passo, ritmo } from './piazza/creature.js?v=3';
import { animaPiazza } from './piazza/vita.js?v=1';
import { creaCielo } from './piazza/cielo.js?v=1';
import { creaManifesti } from './piazza/manifesti.js?v=2';

export const Y = -80;
const OCCHI = 1.62, SCALE = { x: 2.6, z0: 17.5, z1: 24.4 }, NORD = -36, LATO = 17;
export const PORTE = [
  { id: 'chi', num: 'I', nome: 'Chi sono' }, { id: 'kaoss', num: 'II', nome: 'Radio KaOsS' }, { id: 'visual', num: 'III', nome: 'Visual & AI' },
  { id: 'cosmo', num: 'IV', nome: 'Memorie del Cosmo' }, { id: 'codice', num: 'V', nome: 'Hotel' }, { id: 'illustrazioni', num: 'VI', nome: 'Illustrazioni' }
];
/* dove sta ogni porta: x, z, la normale */
const POSTI = { chi: [-LATO, 8, 1, 0], visual: [-LATO, -9, 1, 0], illustrazioni: [-LATO, -26, 1, 0], kaoss: [LATO, 8, -1, 0], cosmo: [LATO, -9, -1, 0], codice: [0, NORD, 0, 1] };
/* lo stendardo di ogni porta: quale disegno (kaoss3d/opere) e quale pezzo (0-1) */
const STENDARDI = { chi: ['whisky', .5, .35], kaoss: ['10', .92, .4], visual: ['9', .04, .5], cosmo: ['14', .5, .5], illustrazioni: ['6', .42, .5], codice: ['11', .5, .8] };
/* i video del muro: passano uno alla volta, su tutti gli schermi insieme */
const VIDEO_MURO = ['DSSlnXeicsQ', 'TzRSjsjwbbY', 'aSD5oB4C2k0', '7Nyp5zsjTrs', 'yHmR2vto5jY', 'IA8NHwhZ0mE', '3wkQ1VnV9MQ', '2Jwhzy_S8os', 'J3xjF9M7McU', 'kdEGkCbDpNo', 'ljEb-Hk1RXM', 'ewnP55nij-w', 'ydTiEnOoZOw', 'd15N1SJYna8', 'JVGrP0rJb6I', 'OLdtHKF-bF0', 'mBuTbn52NwU', 'pSX-55V5WDs', 'gooO59AD_rs', 'JssRfsHdp7E', 'sTxUuiy72gg', 'idShNGihgTo', 'HazCE6VEUZg', 'Jr15_es8qso', '1UVq6lwP8RY', 'd4vJcflAObA'];
/* gli schermi sulla facciata, in ordine attorno a quello grande: x, y, larghezza, altezza. Dal primo viene il suono */
const SCHERMI = [[0, 10.5, 9.6, 5.4], [-8.05, 11.9, 5.6, 3.15], [8.05, 11.9, 5.6, 3.15], [-7.75, 8.45, 5, 2.8], [7.75, 8.45, 5, 2.8], [-13.9, 11.4, 5.2, 2.93], [13.9, 11.4, 5.2, 2.93], [-13.0, 8.15, 4.6, 2.6], [13.0, 8.15, 4.6, 2.6], [-2.6, 15.0, 5, 2.81], [2.6, 15.0, 5, 2.81]];
/* i manifesti: due file ai lati dei binari */
const FILE = [7.6, .1, -7.4, -14.9, -22.4], FX = 6.2, FA = .40;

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
  const posti = [], targhe = [], teli = [], FUOCO = [-11.2, -17.6];

  /* ======================================================================
     LA SCENA, con gli attrezzi della citta'
     ====================================================================== */
  async function scena(A) {
    const { box, cil, asta, cavo, sacco, luce, alone, fiamma, vapore, muro, palazzo, macerie, tv, autoMorta, carro, piante, C, R, Rr, scegli } = A;
    const M0 = { muro: false }, NERO = [17, 16, 18], PIETRA = [44, 41, 42], CHIARA = [66, 61, 60], ROSSO = [255, 46, 30], SANGUE = [112, 14, 10], OSSO = [226, 206, 176], FERRO = [46, 43, 44], RUG = [84, 46, 32];

    /* ---------------- i muri: palazzi ciechi, contrafforti, tubi ---------------- */
    const alto = { chi: 16, visual: 23, illustrazioni: 15, kaoss: 20, cosmo: 16 };
    for (const id in alto) { const [x, z, nx] = POSTI[id], d = id === 'illustrazioni' ? 14 : id === 'visual' || id === 'cosmo' ? 17 : 15; palazzo(x - nx * 7.5, z, 15, d, alto[id], { facce: [0, 0, 0, 0], porta: nx > 0 ? 2 : 3, stile: 1, tinta: 'rosso', senzaGancio: 1, intero: id === 'visual' || id === 'chi' }); }
    palazzo(LATO + 7.5, -26.5, 15, 15, 13, { facce: [0, 0, 0, 0], porta: 3, stile: 1, tinta: 'rosso', senzaGancio: 1 });
    palazzo(0, NORD - 6, 56, 12, 10, { facce: [0, 0, 0, 0], porta: 0, stile: 1, intero: 1, tinta: 'rosso' }); palazzo(0, 31, 44, 12, 11, { facce: [0, 0, 0, 0], porta: 1, stile: 1, tinta: 'rosso' });
    await A.respiro();
    for (const k of [-1, 1]) {
      const x = k * (LATO - .05); for (let z = 14.2; z > -35; z -= 4.25) { const v = Object.values(POSTI).some(p => p[2] === -k && Math.abs(z - p[1]) < 3.6); if (v) continue; const h = Rr(9.5, 14.5); box(x, 0, z, 1.5, h, .95, PIETRA, { t: .86, muro: true }); box(x - k * .1, 0, z, 1.9, 1.0, 1.35, CHIARA, { ...M0, t: .9 }); for (let i = 0; i < 3; i++) asta([x - k * .3, h, z + (i - 1) * .3], [x - k * Rr(0, .6), h + Rr(.6, 1.9), z + (i - 1) * .3 + Rr(-.3, .3)], .03, RUG); }
      // i tubi grossi che corrono lungo il muro, e quello che scende
      for (const [y, r] of [[8.2, .22], [8.75, .12]]) asta([x - k * .55, y, 15], [x - k * .55, y, -35.4], r, y > 8.5 ? RUG : NERO, 0, r, false); for (let z = 12; z > -35; z -= 8.5) box(x - k * .45, 7.8, z, .5, 1.3, .16, FERRO, M0);
      box(k * (LATO + .1), 0, -10.5, .5, .55, 51, CHIARA, M0);
    }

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
      // lo stendardo: appeso di traverso, si vede arrivando
      if (!grande) { const q = F.P(0, 0, 0), k = -F.nx, z = F.z - 4.6, x = F.x - k * 2.55; asta([F.x + k * .2, 14.6, z], [F.x - k * 4.6, 14.6, z], .085, FERRO, 0, .06, false); asta([F.x + k * .1, 16.0, z], [F.x - k * 3.9, 14.65, z], .03, NERO); teli.push([i, x, 14.5, z, 0, 1, 3.5, 7.7]); void q; }
      else for (const k of [-1, 1]) { }
    });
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

    /* ---------------- i manifesti: lastre nere accese, due file ai lati dei binari ---------------- */
    FILE.forEach((z, j) => { for (const k of [-1, 1]) { const x = k * FX, ry = -k * FA, nx = Math.sin(ry), nz = Math.cos(ry), i = j * 2 + (k > 0 ? 1 : 0); box(x, 0, z, 2.6, .22, 1.3, CHIARA, { ...M0, ry }); box(x, .22, z, 2.0, 3.55, .42, NERO, { ry, muro: true, t: .97 }); box(x, 3.80, z, 2.06, .09, .50, FERRO, { ...M0, ry }); luce(x + nx * 1.6, z + nz * 1.6, 3.4, [255, 196, 150], .42); if (j < 4 || k < 0) alone(x + nx * .5, 2, z + nz * .5, 2.4, [255, 170, 120], .10);
      posti.push([[0, 1, 9, 2, 10, 4, 6, 7, 3, 14][i], x + nx * .245, 2.06, z + nz * .245, nx, nz, 1.62, 0]); if (i < 10) posti.push([[5, 8, 11, 12, 13, 5, 8, 11, 12, 13][i], x - nx * .245, 2.06, z - nz * .245, -nx, -nz, 1.62, 0]); } });

    /* ---------------- quello che resta della guerra ---------------- */
    carro(12.6, -18.2, 2.65, [64, 60, 56]); macerie(14.4, -30.6, 1.5, 1.1, 0, 0); macerie(-14.6, 1.0, 1.2, .8, 0, 0); macerie(14.8, .6, 1.1, .7, 0, 0); macerie(-14.4, -33.2, 1.3, 1.0, 0, 0); autoMorta(-14.2, 13.6, .35, [34, 31, 31], 0);
    for (const k of [-1, 1]) { muro(k > 0 ? 16.6 : -18.4, 15, k > 0 ? 18.4 : -16.6, 26, 0, 6); for (let z = 15.6; z < 25; z += .5) asta([k * 17.4, 0, z], [k * 17.4 + Rr(-.08, .08), 3.4 + Rr(-.3, .2), z], .034, RUG, 0, .034, true); for (const y of [.6, 2.9]) asta([k * 17.4, y, 15.2], [k * 17.4, y, 25], .05, FERRO, 0, .05, false); }
    cil(FUOCO[0], 0, FUOCO[1], .33, .86, [58, 34, 26], { muro: true, n: 14 }); for (const y of [.02, .30, .58, .82]) cil(FUOCO[0], y, FUOCO[1], .355, .05, [44, 30, 26], { muro: false, n: 14 }); luce(-11.6, -.4, 5.5, [255, 120, 84], .55); luce(11, -15.6, 5, [230, 170, 130], .5); fiamma(FUOCO[0], .78, FUOCO[1], .62);
    for (const [z, k] of [[6, .30], [-9, .30], [-23, .28]]) luce(0, z, 19, [226, 122, 96], k);   // il chiarore del vortice, che arriva fino a terra
    // i cavi sopra la testa: tesi da muro a muro
    for (let i = 0; i < (hi ? 11 : 7); i++) { const z = 11 - i * (hi ? 4.2 : 6.6); cavo([-LATO, Rr(10, 13.5), z + Rr(-1, 1)], [LATO, Rr(10, 13.5), z + Rr(-1, 1)], Rr(1.2, 2.6), NERO, .032); }
    vapore.push([-3.2, 0, -10.6], [3.6, 0, -25], [-13, 0, 4]);
    // tutto fuliggine: niente mattoni accesi, niente calcinacci chiari
    for (const S of [sacco('pezzi'), sacco('minuti')]) for (let i = 0; i < S.c.length; i += 4) { if (S.c[i + 3] > 1) continue; const y = S.c[i] * .3 + S.c[i + 1] * .55 + S.c[i + 2] * .15, k = Math.min(1, 74 / (y + 12)); for (let q = 0; q < 3; q++) S.c[i + q] = (y + (S.c[i + q] - y) * .30) * k * [1.06, .97, .95][q]; }
    piante.length = 0;   // niente verde: qui non cresce piu' niente
  }
  const TVN = [];   // i televisori che fanno la neve: x, y, z, verso
  const C = await creaCitta(g, L, hi, respiro, { scena, seme: 77, area: [-62, -72, 62, 58] });
  await respiro();

  /* ======================================================================
     PER TERRA: lastre di pietra nera bagnata, la striscia dei binari
     ====================================================================== */
  {
    const p = [], ix = [], q = (a, b, c, d) => { const o = p.length / 3; p.push(a, 0, d, c, 0, d, c, 0, b, a, 0, b); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    q(-40, -50, 40, SCALE.z0); q(-40, SCALE.z0, -SCALE.x, SCALE.z1); q(SCALE.x, SCALE.z0, 40, SCALE.z1); q(-40, SCALE.z1, 40, 40);
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix);
    const m = new T.Mesh(G, L.mat('pavimento', 'uniform mat4 uRifM; varying vec3 vP; varying vec4 vR; void main(){vP=position;vR=uRifM*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      uniform sampler2D uRif; uniform float uRifOk; varying vec3 vP; varying vec4 vR;
      vec2 gocce(vec2 p){vec2 r=vec2(0.);for(int k=0;k<${hi ? 2 : 1};k++){vec2 q=p*(k==0?1.9:3.1)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float h=h2(i),a=fract(uT*(.8+h*.5)+h*9.);vec2 o=f-(vec2(h2(i+3.),h2(i+8.))-.5)*.5;float d=length(o),w=sin((d-a*.45)*48.)*smoothstep(.07,0.,abs(d-a*.45))*(1.-a);r+=o/max(d,.01)*w;}return r;}
      void main(){
        vec2 p=vP.xz;vec3 v=vP-uCam;float dist=length(v);v/=dist;float ax=abs(p.x),stri=step(ax,1.62),e=max(fwidth(p.x),fwidth(p.y)),fine=1.-smoothstep(.02,.14,e);
        // le lastre: grandi e sfalsate; sulla striscia dei binari, strette e di traverso
        vec2 D=stri>.5?vec2(3.24,.80):vec2(2.6,1.7),q=stri>.5?vec2(p.x+1.62,p.y):p-vec2(1.62*sign(p.x),0.);q/=D;q.x+=(1.-stri)*.5*mod(floor(q.y),2.);vec2 id=floor(q)+stri*91.,f=fract(q);
        vec2 b=min(f,1.-f)*D;float gi=min(b.x,b.y),h=h2(id),fu=1.-smoothstep(.010,.024+e,gi);
        float g3=texture2D(uGrana,p*.83).b,g4=texture2D(uGrana,p*2.7).r,cr=abs(texture2D(uGrana,p*.19+h*3.).g-.5),rotta=step(.80,h)*smoothstep(.010,.0,cr)*fine;
        vec3 al=vec3(.062,.056,.056)*(.62+.6*h)*(.72+.5*g3);al*=1.-.80*max(fu,rotta)*mix(.55,1.,fine);al*=.75+.25*smoothstep(0.,.10,gi);
        // i binari, e il solco
        float bi=abs(ax-1.05),ro=smoothstep(.040+e*.5,.030,bi),so=smoothstep(.075+e*.5,.062,bi)*(1.-ro);al=mix(al,vec3(.004),so);al=mix(al,vec3(.20,.17,.155)*(.6+.6*g4),ro);
        vec4 Lq=luceQui(p);vec3 lu=neon(vP,vec3(0.,1.,0.))*(.35+.65*Lq.a)+cielo(vec3(0.,1.,0.))*Lq.a;vec3 c=al*lu*2.4;
        // l'acqua: un velo su tutto, che specchia di piu' dove la pietra e' liscia
        vec2 rn=dist<24.?gocce(p)*(1.-dist/24.)*.8:vec2(0.);float liscia=clamp(.30+.55*fract(h*7.7)+stri*.35,0.,1.)*(1.-.6*fu);
        float fr=pw(1.-max(0.,-v.y),4.),fo=mix(.10,.92,fr)*mix(.55,1.,liscia)*(.45+.55*Lq.a);fo=mix(fo,1.,ro*.35)*(1.-so*.8);
        vec2 pe=(vec2(h2(id+11.),h2(id+23.))-.5)*.010*(1.-stri*.7);vec3 rif;
        if(uRifOk>.5){vec2 uv=vR.xy/vR.w+rn*.016+pe*vec2(.6,1.)+vec2((g3-.5)*.004,0.);float st=mix(.050,.006,liscia)*min(1.,7./max(dist,3.)+.2),j=h2(gl_FragCoord.xy+fract(uT)*60.),k=0.;rif=vec3(0.);
          for(int i=0;i<${hi ? 5 : 3};i++){float a=(float(i)+j)/${hi ? 5 : 3}.,w=1.-a*.6;rif+=min(texture2D(uRif,uv+vec2((a-.5)*st*.10,(a-.35)*st)).rgb,vec3(4.))*w;k+=w;}rif/=k;}
        else{vec3 r=reflect(v,normalize(vec3(rn.x*.3,1.,rn.y*.3)));rif=coloreAria(r)+luceQui(p+r.xz*6.).rgb;}
        c+=rif*fo*1.15;c+=length(rn)*lu*.05;
        // il filo di luce lungo i binari: tratti morti, tratti che sfarfallano, un impulso che corre verso l'hotel
        float sg=floor(p.y/2.4),hs=h1(sg+(p.x>0.?37.:0.)),viva=step(.30,hs)*(1.-step(.80,hs)*step(.42,h1(floor(uT*13.)+sg*7.)));float dl=abs(ax-1.78),pu=pw(.5+.5*sin(p.y*.30+uT*1.5),10.),en=step(-35.,p.y)*step(p.y,16.8);
        float lin=smoothstep(.022+e*.6,.012,dl)*step(.05,fract(p.y/2.4));c+=vec3(1.5,.085,.040)*viva*en*(lin*(.42+1.5*pu)+exp(-dl*5.5)*(.022+.07*pu))*min(1.,.03/max(e,.012)+.25);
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

  /* ======================================================================
     GLI STENDARDI: i disegni appesi, larghi come una stanza; il vento li gonfia
     ====================================================================== */
  {
    const w = hi ? 340 : 200, h = Math.round(w * 2.2), c = document.createElement('canvas'); c.width = w * 6; c.height = h; const f = c.getContext('2d'); f.fillStyle = '#0a0606'; f.fillRect(0, 0, c.width, h); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = hi ? 8 : 4; U.uTeli = { value: t };
    const base = i => { f.save(); f.translate(i * w, 0); f.fillStyle = '#120808'; f.fillRect(0, 0, w, h); f.fillStyle = '#c4200f'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = `400 ${w * .30}px Impact,"Arial Narrow",Arial,sans-serif`; f.fillText(PORTE[i].num, w / 2, h - w * .22); f.fillRect(w * .1, h - w * .42, w * .8, 3); f.restore(); };
    PORTE.forEach((_, i) => base(i)); (async () => { for (let i = 0; i < 6; i++) { const S = STENDARDI[PORTE[i].id], im = new Image(); im.src = new URL(`./opere/telefono/${S[0]}.webp`, import.meta.url).href; try { await im.decode(); const H1 = h - w * .46, A = w / H1, a = im.width / im.height; let sw = im.width, sh = im.height; if (a > A) sw = sh * A; else sh = sw / A; f.drawImage(im, (im.width - sw) * S[1], (im.height - sh) * S[2], sw, sh, i * w, 0, w, H1); } catch (e) { } } t.needsUpdate = true; })();
    const p = [], u = [], ix = [], NX = hi ? 12 : 7, NY = hi ? 22 : 12; teli.forEach(([q, x, y, z, , , la, al], j) => { const o = p.length / 3; for (let a = 0; a <= NY; a++) for (let b = 0; b <= NX; b++) { p.push(x + (b / NX - .5) * la, y - a / NY * al, z); u.push(q, b / NX, a / NY, j); if (a < NY && b < NX) { const k = o + a * (NX + 1) + b; ix.push(k, k + NX + 1, k + NX + 2, k, k + NX + 2, k + 1); } } });
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('aU', new T.Float32BufferAttribute(u, 4)); G.setIndex(ix);
    const m = new T.Mesh(G, L.mat('teli', /* glsl */`attribute vec4 aU; uniform float uT; varying vec4 vU; varying vec3 vP,vN;
      vec3 gonfia(vec2 u,float j){float v=.55+.45*sin(uT*.31+j*1.7),k=u.y*u.y*.55+u.y*.45;return vec3(.10*sin(uT*1.1+u.y*4.+j)*k,.10*k*k*v,(.34*sin(uT*1.25+u.x*3.2-u.y*4.2+j*2.)+.16*sin(uT*2.3+u.x*7.-u.y*7.)+.45*v-.2)*k);}
      void main(){vU=aU;vec2 u=aU.yz;vec3 o=gonfia(u,aU.w);vP=position+o;vec3 a=gonfia(u+vec2(.02,0.),aU.w)-o+vec3(.07,0.,0.),b=gonfia(u+vec2(0.,.02),aU.w)-o+vec3(0.,-.154,0.);vN=normalize(cross(b,a));gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
      uniform sampler2D uTeli; varying vec4 vU; varying vec3 vP,vN;
      void main(){
        vec2 u=vU.yz;float g=texture2D(uGrana,vP.xy*.35).r,g2=texture2D(uGrana,vec2(u.x*1.4+vU.w*.3,.3)).g;if(u.y>.985-.13*g2*g2-.05*g)discard;                         // l'orlo sfilacciato
        float st=texture2D(uGrana,vec2(u.x*.5+vU.w,u.y*.22)).b;if(st>.905&&u.y>.45)discard;vec2 t0=u;if(!gl_FrontFacing)t0.x=1.-t0.x;vec3 t=texture2D(uTeli,vec2((vU.x+.006+t0.x*.988)/6.,1.-u.y)).rgb;t*=t;
        // la tavolozza della piazza: nero, rosso, osso
        float y=dot(t,vec3(.3,.55,.15)),r=max(0.,t.r-max(t.g,t.b)*1.05);t=mix(vec3(y)*vec3(1.05,.92,.80),t,.35)+vec3(.9,.03,.01)*r*.5;
        vec3 n=normalize(vN);if(dot(n,vP-uCam)>0.)n=-n;float pi=.55+.45*n.x*.8+.35*n.z;vec3 L0=neon(vec3(vP.x,2.,vP.z),vec3(0.,0.,1.))*.65*exp(-(vP.y-6.)*.05)+cielo(n)*1.4+vec3(.10,.085,.075);
        vec3 c=t*L0*(.45+.75*pi)*(.7+.5*g)*1.9;c*=.35+.65*smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);gl_FragColor=vec4(limpida(c,vP),1.);}`, { side: T.DoubleSide })); m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
  }
  { const n = hi ? 1100 : 380, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n; const m = new T.Mesh(G, L.pioggia); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 9; g.add(m); }

  /* ======================================================================
     LE PORTE: chiuse. Si tocca, si entra
     ====================================================================== */
  const porta = {};
  for (const p of PORTE) { const [x, z, nx, nz] = POSTI[p.id], v = vista(x, z, nx, nz, 2.4, 3.6); porta[p.id] = { view: v }; nodes.push({ id: p.id, label: p.nome, view: v }); toccabile(5.2, 6.8, 1.2, x + nx * .5, 3.4, z + nz * .5, Math.atan2(nx, nz), { label: p.num + ' · ' + p.nome + ' · entra', view: v, porta: true, action() { ctx.suoni?.evento?.('porta'); ctx.entra && ctx.entra(p.id); } }); }

  /* ======================================================================
     IL MURO DEGLI SCHERMI: da lontano la neve, da vicino l'occhio di liminal, poi YouTube
     ====================================================================== */
  const neve = neveTv(), neveM = new T.MeshBasicMaterial({ map: neve.t, toneMapped: false, fog: false }); neveM.color.setScalar(.55);
  const conVideo = !!window.videoEsterni, video = schermiVideo(ctx, { audio: true, volume: .3, giro: VIDEO_MURO, voce: 0, vicino: 6, lontano: 27 });
  let attivo = false; const spot = spotOcchio({ volume: .3, entra: 16, esce: 20, fine: () => { if (attivo) video.accendi(true); } });
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (attivo && video.acceso) video.pausa(si); });
  SCHERMI.forEach(([x, y, w, h], i) => {
    const s = new T.Mesh(new T.PlaneGeometry(w, h), neveM); s.position.set(x, y, NORD + .40); s.layers.enable(1); g.add(s); spot.aggiungi(s, w, h);
    if (conVideo) video.aggiungi(s, w, h, VIDEO_MURO[0], neveM, 'il muro degli schermi', i ? (hi ? 280 : 210) : (hi ? 560 : 360));
    interact.push({ mesh: s, label: 'lo schermo · il muro dei video', view: null, action: () => say(!spot.finito ? 'prima c\'è solo la neve. poi, se ti avvicini, si apre l\'occhio di liminal.' : 'tutti gli schermi passano lo stesso video del sito. il suono viene da quello grande.') });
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
  const suolo = (x, z, r = .28) => { if (Math.abs(x) < SCALE.x - .3 && z > SCALE.z0 - .6 && z < SCALE.z1 - .8) return true; if (z > SCALE.z0 - .55 || z < NORD + 1.1 || Math.abs(x) > LATO - .55) return false; return !C.ostacolo(x, z, 0, 1.6, r, .5); };
  let vita = null, cielo = null, ultimaCam = null; const pronte = creaCreature({ g, L, hi }).then(K => {
    cielo = creaCielo({ g, L, hi, K, area: Y });
    vita = animaPiazza({ K, hi, P, suolo: (x, z, r) => z < 16 && suolo(x, z, r), schermiZ: NORD, fuoco: FUOCO, bordi: [[-15.1, 1.8, 1.4], [15.3, -2.6, 1.6], [-14.9, -18.4, 1.8], [15.2, 13.0, 1.4], [15.0, -33.4, .9], [8.4, -22.6, .8], [-4.7, 8.6, .6]], grande: [-13.1, -.4, 2.75, 2.7],
      seduti: [[-3.3, 0, -31.0, 3.05, .74], [-2.45, 0, -31.3, 3.2, .62], [-4.3, 0, -31.4, 2.8, .80], [3.0, 0, -31.2, -3.05, .70], [3.95, 0, -30.9, -2.8, .82], [-11.6, 2.1, NORD + 2.0, .4, .72], [10.2, 2.1, NORD + 2.0, -.3, .66], [12.5, 2.24, -18.9, -1.9, .72], [FX + .2, 3.89, -7.4, -1.2, .60]].slice(0, hi ? 9 : 7) });
    vita.aggiungi((t, dt) => cielo.update(t, dt, ultimaCam, passo, ritmo)); vita.update(0, .01); if (g.visible) ctx.precompila?.();
  }).catch(e => console.warn('piazza: le creature non arrivano', e));

  /* ======================================================================
     LE LAMPADE: ognuna sfarfalla per conto suo; ogni tanto va via la corrente a tutte
     ====================================================================== */
  const lampade = [...PORTE.map(p => [POSTI[p.id][0] + POSTI[p.id][2] * 1.5, POSTI[p.id][1] + POSTI[p.id][3] * 1.5, 7.5]), [0, NORD + 6, 17], [0, 18.5, 7], [FUOCO[0], FUOCO[1], 7]].map(([x, z, r], i) => { U.uTremi.value[i].set(x, z, r, 1); return { v: 1, t: 1 + Math.random() * 6, giu: 0, fuoco: i === 8, schermi: i === 6 }; }); let salto = 26;
  function sfarfalla(t, dt) {
    if ((salto -= dt) < -1.5) salto = 34 + Math.random() * 40; const via = salto < 0 && (salto < -.35 || Math.sin(salto * 90) > 0);
    lampade.forEach((l, i) => {
      let m; if (l.fuoco) m = .78 + .16 * Math.sin(t * 9.1) + .12 * Math.sin(t * 17.3 + 1) * Math.sin(t * 5.7);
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
    if (!renderer || (!hi && (giroR++ & 1) && U.uRifOk.value)) return; const w = hi ? Math.min(768, Math.round(renderer.domElement.width * .5)) : Math.min(300, Math.round(renderer.domElement.width * .5)), h = Math.max(64, Math.round(w / camera.aspect)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); rC.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(tA); cR.position.set(rC.x, 2 * Y - rC.y, rC.z); cR.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(qt)); cR.up.y *= -1; cR.up.negate(); cR.lookAt(rC.x + tA.x, 2 * Y - rC.y - tA.y, rC.z + tA.z); cR.projectionMatrix.copy(camera.projectionMatrix); cR.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cR.updateMatrixWorld();
    U.uRifM.value.copy(mezzo).multiply(cR.projectionMatrix).multiply(cR.matrixWorldInverse).multiply(g.matrixWorld); const u0 = lente.copy(U.uCam.value); U.uCam.value.set(rC.x, Y - rC.y, rC.z); U.uRifOk.value = 0;
    const tr = renderer.getRenderTarget(), sm = renderer.shadowMap.autoUpdate, ex = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cR); renderer.setRenderTarget(tr); renderer.shadowMap.autoUpdate = sm; renderer.toneMapping = ex; U.uCam.value.copy(u0); U.uRifOk.value = 1;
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
  const at = (x, y, z) => [x, Y + y, z], entry = { pos: at(0, OCCHI, 13.4), look: at(0, 7.1, -8), su: .22 }, daMetro = { pos: at(0, OCCHI, 15.6), look: at(0, 7.3, -6), su: .22 };
  let fog0 = null, fov0 = 0, near0 = 0, far0 = 0, rend = null, nevT = 0, lampo = 9; const colL = new T.Color();
  /* i muri della citta' fermano i colpi (e si bucano): li cerca nella sua griglia, non triangolo per triangolo */
  const muro = new T.Object3D(); g.add(muro); muro.raycast = (rc, hits) => { const o = rc.ray.origin, d = rc.ray.direction, far = Math.min(rc.far, 140), m = C.raggio(o.x, o.y - Y, o.z, d.x, d.y, d.z, far); if (m < far - 1e-3) hits.push({ distance: m, point: o.clone().addScaledVector(d, m), object: muro, normale: C.RN.clone() }); };
  const obj = {
    muro, Y, group: g, interact, nodes, entry, porta, daMetro, libero: (x, z) => suolo(x, z), colliders, bounds: { x0: -LATO, x1: LATO, z0: NORD, z1: SCALE.z1 }, citta: { pronta: true }, luce: L, P, get vita() { return vita; }, pronte, quota,
    spavento() { vita && vita.spavento(); },
    primaDisegno(camera) { riflesso(camera, rend); }, dopoDisegno() { },
    attiva(si) {
      attivo = si; spot.attiva(si); if (!si || spot.finito) video.accendi(si); const c = ctx.camera, S = st();
      if (si) { fog0 = scene.fog; scene.fog = null; fov0 = c.fov; near0 = c.near; far0 = c.far; c.fov = Math.max(c.fov, ctx.touch ? 74 : 72); c.near = .07; c.far = 1200; c.updateProjectionMatrix(); S.motore = motore; ultima.set(1e9, 0, 0); scesa = false; }
      else { if (S.motore === motore) S.motore = null; scene.fog = fog0; c.fov = fov0; c.near = near0; c.far = far0; c.updateProjectionMatrix(); }
    },
    update(t, dt, cam, renderer) {
      if (!g.visible) return; dt = Math.min(dt, .1); rend = renderer || rend; ultimaCam = cam || ultimaCam; U.uT.value += dt; const T0 = U.uT.value;
      if (cam) { P.x = cam.position.x; P.z = cam.position.z; U.uCam.value.set(cam.position.x, cam.position.y - Y, cam.position.z); C.guarda(P.x, OCCHI, P.z); spot.aggiorna(cam, dt); if (renderer) video.aggiorna(cam, renderer, dt); }
      // le scale: dopo qualche gradino si e' in metro
      if (P.z > SCALE.z0 + 2.4 && Math.abs(P.x) < SCALE.x && !scesa) { scesa = true; say('scendi le scale… la metro'); ctx.metro && ctx.metro(null); } if (P.z < SCALE.z0) scesa = false;
      if ((nevT -= dt) <= 0) { nevT = .09; neve.disegna(t); }
      sfarfalla(T0, dt); neveM.color.setScalar(.38 + .22 * lampade[6].v);
      // i lampi
      U.uLampo.value *= Math.exp(-dt * 5); if ((lampo -= dt) < 0) { lampo = Math.random() < .35 ? .16 : 14 + Math.random() * 22; U.uLampo.value = .45 + Math.random() * .4; }
      C.luceA(P.x, P.z, colL); tua.color.copy(colL).multiplyScalar(1 / Math.max(.05, colL.r, colL.g, colL.b)); tua.position.set(P.x + .8, 2.6, P.z + .4);
      puntoQui.visible = Math.sin(t * 5) > -.3; if (vita) vita.update(T0, dt);
    }
  };
  void NT; ctx.__piazza = obj; return obj;
}
