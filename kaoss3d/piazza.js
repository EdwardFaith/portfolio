/* =========================================================
   LA PIAZZA — l'atrio del sito 3D (prima era un hangar: cestino/hangar-3d).
   Una piazza all'aperto di una citta' marcia: piove, e' notte, al
   posto del sole c'e' un buco nero. In mezzo la terra si e' aperta e
   in fondo c'e' un occhio che ti segue. Dietro ai palazzi, con le mani
   sui tetti, sta il coniglio: grande come un quartiere, le ali rotte.

   Attorno, le caserme: ognuna e' una porta del sito (I-VI). A nord il
   muro degli schermi, a sud le scale della metro LIMINAL con la mappa.
   I manifesti portano nel resto del sito (piazza/manifesti.js).

   Il motore e' quello del mondo fuori (notte04/): stessi palazzi, stessa
   luce, stessa pioggia sull'asfalto. Le creature sono scolpite dal
   codice (piazza/scolpisci.mjs) e vivono in piazza/creature.js.
   Nord = -z. Sta sotto terra (Y): main.js disegna solo la stanza dove si e'.
   ========================================================= */
import * as T from 'three';
import { creaLuce } from './notte04/luce.js?v=5';
import { creaCitta } from './notte04/citta.js?v=6';
import { atlante } from './notte04/insegne.js?v=3';
import { schermiVideo } from './schermi.js?v=8';
import { spotOcchio } from './spot.js?v=2';
import { creaCreature, scarica } from './piazza/creature.js?v=2';
import { creaManifesti } from './piazza/manifesti.js?v=1';

export const Y = -80;
const OCCHI = 1.62, BUCA = { x: 0, z: -7, r: 6.1 }, SCALE = { x: 2.6, z0: 17.5, z1: 24.4 }, NORD = -36, LATO = 17;
const COLOSSO = { x: 0, y: 14.9, z: -64, s: 24 };
/* le frasi dal libro «anche i conigli hanno le ali» */
const FRASI = [['NON', 'DIVENTARE', 'TRASPARENTE'], ['I CONIGLI', 'SI ESTINGUONO', 'DA SOLI'], ['NON DISTURBA', 'QUEL', 'RUMORE?'], ['ED', 'TORNA', 'A CASA'], ['SENZA', 'RICORDO', 'NON TI', 'PERDONO'], ['EDWARD', 'ERA UN', 'CONIGLIO'], ['NON BASTA', 'STARE', 'FERMI'], ['NON', 'GUARDARE', 'GIÙ']];
const TESTI = {
  ORIZ: ['CHI SONO', 'RADIO KAOSS', 'VISUAL & AI', 'MEMORIE DEL COSMO', 'HOTEL', 'ILLUSTRAZIONI', 'LIMINAL', 'NON GUARDARE GIÙ', 'CARNE FRESCA', 'ON AIR', 'HANNO LE ALI', 'DIO È CHIUSO', 'SI AFFITTANO TANE', 'DENTI USATI', 'ANCHE I CONIGLI', 'LA METRO · SCENDI'],
  VERT: ['HOTEL', 'CARNE', 'TANA', 'LIMINAL', 'DENTI', 'KAOSS', 'SETA', 'OSSA', 'MUTA', 'NIDO', 'CINEMA', 'OCCHI', 'BAVA 04', 'DORMI', 'PELLI', 'METRO'], MANI: FRASI
};
export const PORTE = [
  { id: 'chi', num: 'I', nome: 'Chi sono' }, { id: 'kaoss', num: 'II', nome: 'Radio KaOsS' }, { id: 'visual', num: 'III', nome: 'Visual & AI' },
  { id: 'cosmo', num: 'IV', nome: 'Memorie del Cosmo' }, { id: 'codice', num: 'V', nome: 'Hotel' }, { id: 'illustrazioni', num: 'VI', nome: 'Illustrazioni' }
];
/* dove sta ogni porta: x, z, la normale */
const POSTI = { chi: [-LATO, 8, 1, 0], visual: [-LATO, -9, 1, 0], illustrazioni: [-LATO, -26, 1, 0], kaoss: [LATO, 8, -1, 0], cosmo: [LATO, -9, -1, 0], codice: [0, NORD, 0, 1] };
/* i video del muro: passano uno alla volta, su tutti gli schermi insieme */
const VIDEO_MURO = ['DSSlnXeicsQ', 'TzRSjsjwbbY', 'aSD5oB4C2k0', '7Nyp5zsjTrs', 'yHmR2vto5jY', 'IA8NHwhZ0mE', '3wkQ1VnV9MQ', '2Jwhzy_S8os', 'J3xjF9M7McU', 'kdEGkCbDpNo', 'ljEb-Hk1RXM', 'ewnP55nij-w', 'ydTiEnOoZOw', 'd15N1SJYna8', 'JVGrP0rJb6I', 'OLdtHKF-bF0', 'mBuTbn52NwU', 'pSX-55V5WDs', 'gooO59AD_rs', 'JssRfsHdp7E', 'sTxUuiy72gg', 'idShNGihgTo', 'HazCE6VEUZg', 'Jr15_es8qso', '1UVq6lwP8RY', 'd4vJcflAObA'];
/* gli schermi sulla facciata: x, y, larghezza, altezza. Il primo e' quello grande, e da li' viene il suono */
const SCHERMI = [[0, 10.3, 9.6, 5.4], [-8.3, 12.2, 5.6, 3.15], [8.4, 11.9, 5.6, 3.15], [-8.0, 8.2, 5, 2.8], [7.9, 7.9, 5, 2.8], [-14.6, 10.6, 5.2, 2.93], [14.5, 11.3, 5.2, 2.93], [-14.0, 6.9, 4.2, 2.36], [13.7, 7.6, 4.2, 2.36], [-3.2, 15.2, 4.4, 2.48], [2.9, 15.5, 4.8, 2.7]];

/* i segnali: la neve e la scritta che scorre */
function neveTv() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const f = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
  const S = ['ANCHE I CONIGLI', 'HANNO LE ALI', 'NON DIVENTARE', 'TRASPARENTE', 'LIMINAL', 'ED, TORNA A CASA'], id = f.createImageData(128, 96), d = id.data;
  return { t, disegna(tt) { for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 170; d[i] = v * .86; d[i + 1] = v * .95; d[i + 2] = v; d[i + 3] = 255; } f.putImageData(id, 0, 0); if (Math.sin(tt * .7) > .2) { f.fillStyle = 'rgba(0,0,0,.7)'; f.fillRect(0, 36, 128, 26); f.fillStyle = '#ff3a2a'; f.font = 'bold 13px Arial, sans-serif'; f.textAlign = 'center'; f.fillText(S[Math.floor(tt / 2.2) % S.length], 64, 54); } t.needsUpdate = true; } };
}

export async function buildPiazza(scene, ctx) {
  const hi = ctx.quality.high, say = ctx.say || (() => { }), g = new T.Group(); g.position.y = Y; scene.add(g); g.matrixWorldNeedsUpdate = true;
  scarica().catch(() => { });
  const interact = [], nodes = [], colliders = [], respiro = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const L = creaLuce(hi, { orrore: 1 }), U = L.U; U.uAtl.value = atlante(hi, TESTI); U.uNotte.value = 1; U.uPioggia.value = 1; U.uRov.value = .5; U.uNodi.value.forEach(n => n.set(0, 0, 1, 1)); U.uNodi.value[0].set(BUCA.x, BUCA.z, 15, 0);
  const occhio = { x: 0, z: 0, chiuso: 0 }; U.uGuarda = { value: new T.Vector3() };
  const vista = (x, z, nx, nz, y = 1.8, d = 2.3) => ({ pos: [x + nx * d, Y + OCCHI, z + nz * d], look: [x, Y + y, z] });
  const tocco = new T.MeshBasicMaterial({ visible: false }), toccabile = (w, h, d, x, y, z, ry, voce) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), tocco); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); interact.push({ mesh: m, ...voce }); return m; };
  const ante = {}, posti = [];   // le ante delle porte, i manifesti

  /* ======================================================================
     LA SCENA, con gli attrezzi della citta'
     ====================================================================== */
  async function scena(A) {
    const { box, cil, asta, cavo, sacco, insegna, bandiera, luce, alone, fiamma, vapore, suolo, SU, muro, palazzo, corpoLontano, macerie, erbaccia, albero, falo, tv, autoMorta, tram, piante, CELLE, TINTE, BASI, C, R, Rr, scegli } = A;
    const M0 = { muro: false }, NERO = [20, 19, 22], ROSSO = TINTE.rosso, SANGUE = [120, 14, 10], OSSO = [186, 174, 148], FERRO = [58, 55, 56];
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
/* gli alberi dei disegni: il tronco che si apre in radici, i rami che si dividono e si torcono fino ai ramoscelli */
    function alberone(x, z, h, pende = 0, col = [24, 16, 20], punte = [96, 14, 24]) {
      const ramo = (p, d, l, r, n) => { const q = [p]; let a = p, v = d; const N = n > 2 ? 4 : 3; for (let i = 1; i <= N; i++) { v = [v[0] + Rr(-.26, .26), v[1] + Rr(-.12, .16) + (n < 3 ? -.05 : .04), v[2] + Rr(-.26, .26)]; const k = l / N / Math.hypot(...v); a = [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k]; q.push(a); } const r1 = r * (n ? .62 : .1); tubo(q, r, r1, n > 1 ? col : n ? [col[0] + 14, col[1], col[2] + 4] : punte, n > 3 ? 8 : n > 1 ? 5 : 3, n > 2 ? 9 : n ? 5 : 3); if (!n) return; const m = n > 3 ? 3 : 2 + (R() < (hi ? .55 : .2) ? 1 : 0), g0 = R() * 6.28; for (let i = 0; i < m; i++) { const g = g0 + i / m * 6.28 + Rr(-.4, .4), ap = Rr(.55, 1.05), b = i && n < 4 && R() < .4 ? q[q.length - 2] : a; ramo(b, [v[0] * .7 + Math.cos(g) * ap, Math.max(.05, v[1] * .7 + Rr(-.05, .35)), v[2] * .7 + Math.sin(g) * ap], l * Rr(.62, .82), r1 * Rr(.62, .85), n - 1); } };
      const R0 = h * .055, L0 = h * .40; for (let i = 0; i < 6; i++) { const a = i * 1.047 + Rr(-.3, .3), l = R0 * Rr(3.4, 6); tubo([[x + Math.cos(a) * R0 * .3, h * .16, z + Math.sin(a) * R0 * .3], [x + Math.cos(a) * R0 * 1.0, h * .045, z + Math.sin(a) * R0 * 1.0], [x + Math.cos(a + .2) * l * .6, .07, z + Math.sin(a + .2) * l * .6], [x + Math.cos(a + .1) * l, -.04, z + Math.sin(a + .1) * l]], R0 * .62, .03, col, 6, 8); }
      ramo([x, -.1, z], [pende * .5, 1, Rr(-.12, .12)], L0, R0, hi ? 5 : 4); muro(x - R0 * 1.4, z - R0 * 1.4, x + R0 * 1.4, z + R0 * 1.4, 0, 3, 'albero'); }

    /* ---------------- per terra: la pietra incisa attorno alla buca, il buco delle scale ---------------- */
    const pz = (a, b, c, d) => suolo(a, b, c, d, 0, 2, null, 0, BUCA.x, BUCA.z), Q = 10;
    pz(-62, -64, 62, BUCA.z - Q); pz(-62, BUCA.z - Q, -Q, BUCA.z + Q); pz(Q, BUCA.z - Q, 62, BUCA.z + Q); pz(-62, BUCA.z + Q, 62, SCALE.z0); pz(-62, SCALE.z0, -SCALE.x, SCALE.z1); pz(SCALE.x, SCALE.z0, 62, SCALE.z1); pz(-62, SCALE.z1, 62, 48);
    const NB = 72, orlo = Array.from({ length: NB }, (_, i) => BUCA.r + .45 * Math.sin(i * 1.7) * Math.sin(i * .61) + Rr(-.22, .22)); U.orlo = orlo;
    { const b = SU.p.length / 3; for (let i = 0; i <= NB; i++) { const a = i / NB * 6.28319, c = Math.cos(a), s = Math.sin(a), k = Q / Math.max(Math.abs(c), Math.abs(s)), r = orlo[i % NB]; for (const q of [r, r + (k - r) * .35, k]) { SU.p.push(BUCA.x + c * q, 0, BUCA.z + s * q); SU.u.push(0, 0); SU.s.push(2, 0, BUCA.x, BUCA.z); } if (i < NB) for (const j of [0, 1]) { const o = b + i * 3 + j; SU.i.push(o, o + 4, o + 1, o, o + 3, o + 4); } } }
    // l'orlo: lastre sollevate, ferri, la ringhiera che c'era
    for (let i = 0; i < (hi ? 34 : 20); i++) { const a = R() * 6.283, r = BUCA.r + Rr(.3, 1.1), s = Rr(.3, .75); box(BUCA.x + Math.cos(a) * r, Rr(-.16, .02), BUCA.z + Math.sin(a) * r, s, .16, s * Rr(.5, 1), scegli([C.cemento, C.scuro, [104, 98, 92]]), { ...M0, ry: R() * 3, rx: Rr(-.35, .35), rz: Rr(-.35, .35) }); }
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, b = (i + 1) / 34 * 6.283, P = (q, y, r = 7.05) => [BUCA.x + Math.cos(q) * r, y, BUCA.z + Math.sin(q) * r], rotta = (i * 7) % 11 < 4, st = rotta ? Rr(-.5, .1) : 0; asta(P(a, 0), P(a, 1.05, 7.05 + st), .035, FERRO); if (!rotta) { asta(P(a, 1.05), P(b, 1.05), .03, FERRO); asta(P(a, .55), P(b, .55), .018, FERRO); } else if (R() < .6) asta(P(a, 1.0, 7.05 + st), P(a + .12, .25, 6.2), .028, FERRO); }
    luce(BUCA.x, BUCA.z, 13, [255, 34, 16], 1); luce(BUCA.x, BUCA.z, 8, [255, 60, 26], .9); alone(BUCA.x, 1.2, BUCA.z, 9, [255, 40, 18], .5); for (let i = 0; i < 6; i++) { const a = i * 1.05; vapore.push([BUCA.x + Math.cos(a) * 4, -3, BUCA.z + Math.sin(a) * 4]); }
    // le radici: escono dalla buca e si infilano sotto le caserme
    for (let i = 0; i < (hi ? 17 : 11); i++) { const a = i / (hi ? 17 : 11) * 6.283 + Rr(-.15, .15), l = Rr(5, 11), p = [[BUCA.x + Math.cos(a) * 4.9, -4.4, BUCA.z + Math.sin(a) * 4.9], [BUCA.x + Math.cos(a) * 5.7, -1.2, BUCA.z + Math.sin(a) * 5.7], [BUCA.x + Math.cos(a) * 6.4, .13, BUCA.z + Math.sin(a) * 6.4]]; let q = a; for (let k = 1; k <= 5; k++) { q += Rr(-.16, .16); const r = 6.4 + l * k / 5; p.push([BUCA.x + Math.cos(q) * r, k % 2 ? .02 : .10, BUCA.z + Math.sin(q) * r]); } tubo(p, Rr(.16, .30), .02, i % 3 ? [34, 22, 24] : [70, 18, 18]); }

    /* ---------------- le caserme ---------------- */
    const alto = { chi: 13, visual: 19, illustrazioni: 10, kaoss: 16, cosmo: 13 };
    for (const id in alto) { const [x, z, nx] = POSTI[id], d = id === 'illustrazioni' ? 14 : id === 'visual' || id === 'cosmo' ? 17 : 15; palazzo(x - nx * 7.5, z, 15, d, alto[id], { facce: [1, 1, nx > 0, nx < 0].map(Number), porta: nx > 0 ? 2 : 3, stile: { chi: 0, visual: 2, illustrazioni: 0, kaoss: 1, cosmo: 0 }[id], intero: id === 'cosmo' || id === 'kaoss', tinta: 'rosso', senzaGancio: 1 }); }
    palazzo(0, NORD - 6, 56, 12, 11, { facce: [0, 0, 0, 0], porta: 0, stile: 0, intero: 1, tinta: 'rosso' }); palazzo(0, 31, 44, 12, 11, { facce: [0, 1, 0, 0], porta: 1, stile: 0, tinta: 'rosso' });
    await A.respiro();
    const lontani = [[-46, -4, 17, 30, 27], [-45, -44, 18, 20, 36], [47, 6, 16, 26, 31], [48, -46, 18, 18, 40], [-46, 30, 16, 20, 22], [46, 34, 16, 18, 26], [-33, -66, 14, 13, 41], [35, -68, 15, 14, 33], [0, 50, 40, 14, 34]]; for (const [x, z, w, d, h] of lontani) palazzo(x, z, w, d, h, { facce: [0, 0, 0, 0], tinta: 'rosso' });
    for (let k = 0; k < (hi ? 54 : 34); k++) { const a = k / (hi ? 54 : 34) * 6.283, r = Rr(95, 210), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -70 && Math.abs(x) < 34) continue; corpoLontano(x, z, Rr(12, 26), Rr(12, 24), -2, Rr(26, 80), scegli([1, 0, 2, 0]), ROSSO, scegli(BASI)); if (R() < .6) alone(x, Rr(30, 70), z, 3.4, ROSSO, .7); }

    /* la faccia di un edificio: u di lato, y in alto, s verso la piazza */
    const faccia = ([x, z, nx, nz]) => { const tx = nz, tz = -nx, P = (u, y, s = 0) => [x + tx * u + nx * s, y, z + tz * u + nz * s], b = (u, y, s, w, h, d, col, o = {}) => { const p = P(u, y, s); box(p[0], y, p[2], nx ? d : w, h, nx ? w : d, col, { ...M0, ...o }); }; return { P, b, x, z, nx, nz, luce: (u, s, r, c, k) => { const p = P(u, 0, s); luce(p[0], p[2], r, c, k); }, alone: (u, y, s, r, c, k) => { const p = P(u, y, s); alone(p[0], y, p[2], r, c, k); }, neon: (u, y, s, w, h, cel, c, f = .55) => { const p = P(u, y, s); insegna(p[0], y, p[2], nx, nz, w, h, cel, c, f); }, asta: (a, q, r, c, em) => asta(P(...a), P(...q), r, c, em, r, false) }; };
    /* il numero romano, a tubi */
    function numero(F, t, u, y, h, c) { const w = { I: .28, V: .62, X: .62 }, tot = [...t].reduce((a, k) => a + w[k] * h, 0); let q = u - tot / 2; for (const k of t) { const l = w[k] * h, a = q + l * .12, b = q + l * .88, m = q + l / 2, r = h * .045, S = .78; if (k === 'I') F.asta([m, y, S], [m, y + h, S], r, c, 1); if (k === 'V') { F.asta([a, y + h, S], [m, y, S], r, c, 1); F.asta([m, y, S], [b, y + h, S], r, c, 1); } if (k === 'X') { F.asta([a, y, S], [b, y + h, S], r, c, 1); F.asta([a, y + h, S], [b, y, S], r, c, 1); } q += l; } }
    /* il portale: lo stipite di ferro, il gradino, la luce che esce di sotto. Le ante si fanno a parte (si aprono) */
    const W = 2.5, H = 3.3;
    function portale(id, cel, tinta, luceC = ROSSO) {
      const F = faccia(POSTI[id]), num = PORTE.find(p => p.id === id).num; F.b(0, 0, -.35, W + .3, H + .1, .5, [9, 6, 6]); for (const k of [-1, 1]) { F.b(k * (W / 2 + .26), 0, .16, .52, H + .5, .62, FERRO); F.b(k * (W / 2 + .26), .4, .48, .16, H - .3, .06, tinta, { em: .5 }); for (let i = 0; i < 6; i++) F.b(k * (W / 2 + .42), .3 + i * .6, .48, .07, .07, .06, C.ruggine, { min: 1 }); }
      F.b(0, H, .2, W + 1.6, .55, .75, FERRO); F.b(0, H + .55, .28, W + 1.2, .14, .95, C.ruggine); F.b(0, 0, .55, W + 1.2, .12, 1.3, [84, 78, 74]); F.b(0, .12, .02, W, .02, .3, tinta, { em: .9 });
      numero(F, num, 0, H + .82, .78, tinta); F.neon(0, H + 2.55, .34, 5.6, 1.4, CELLE.o[cel], tinta, .62); F.b(0, H + 1.78, .14, 5.9, .08, .3, FERRO); F.b(0, H + 3.24, .14, 5.9, .08, .3, FERRO);
      F.luce(0, 1.6, 7.5, luceC, .6); F.luce(0, .6, 3.6, tinta, .4); F.alone(0, 2, .9, 3.4, luceC, .3); return F;
    }
    // I · chi sono: la cucina di un gigante. Le posate alte come il palazzo, il piatto rotto
    { const F = portale('chi', 0, TINTE.ambra, [255, 150, 60]); const fk = 4.9; F.asta([fk, 0, 1.4], [fk - .3, 6.2, .5], .13, [150, 146, 140]); for (let i = 0; i < 4; i++) F.asta([fk - .75 + i * .3, 7, .45], [fk - .78 + i * .3, 8.6, .32], .06, [150, 146, 140]); F.b(fk - .32, 6.2, .46, 1.15, .85, .14, [150, 146, 140], { t: 1 });
      F.asta([-4.9, 0, 1.5], [-4.6, 3.2, .8], .17, [70, 32, 26]); F.b(-4.45, 3.2, .62, .7, 4.6, .10, [160, 158, 152], { t: .55 }); F.b(-4.42, 4.6, .70, .5, 2.2, .04, SANGUE);
      const c = F.P(4.2, 0, 3); tornio(c[0], 0, c[2], [[.1, .04], [.9, .05], [1.5, .22], [1.56, .26]], [190, 184, 170], 0, 16); F.b(4.5, .1, 2.7, .7, .22, .5, SANGUE, { t: .5 }); }
    // II · la radio: casse una sull'altra, ON AIR, il traliccio sul tetto
    { const F = portale('kaoss', 1, ROSSO); for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i % 2, y = (i >> 1) * 1.36, u = k * (2.9 + a * 1.32) + Rr(-.08, .08); if (i === 6 && k > 0) continue; F.b(u, y, .85, 1.24, 1.32, 1.05, i % 3 ? [30, 28, 31] : [52, 22, 20], { muro: i < 2 }); const p = F.P(u, y + .5, 1.42), q = F.P(u, y + 1.02, 1.42); for (const [o, r] of [[p, .40], [q, .19]]) for (let j = 0; j < 12; j++) { const z0 = j / 12 * 6.283, z1 = (j + 1) / 12 * 6.283; asta([o[0], o[1] + Math.sin(z0) * r, o[2] + Math.cos(z0) * r], [o[0], o[1] + Math.sin(z1) * r, o[2] + Math.cos(z1) * r], .035, j % 12 === i ? ROSSO : [92, 88, 86], 0, .035, true); } }
      F.neon(-4.2, 4.95, .4, 2.6, .65, CELLE.o[9], ROSSO, .8); F.b(-4.2, 4.55, .2, 2.8, .8, .2, NERO);
      const [tx, tz] = [LATO + 7, 8], b = 21.8, hh = 19; for (let i = 0; i < 9; i++) { const y0 = b + i * hh / 9, y1 = y0 + hh / 9, r0 = 1.5 * (1 - i / 10), r1 = 1.5 * (1 - (i + 1) / 10); for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785, c = a + 1.571, P = (q, r, y) => [tx + Math.cos(q) * r, y, tz + Math.sin(q) * r]; asta(P(a, r0, y0), P(a, r1, y1), .07, C.ruggine, 0, .07, false); asta(P(a, r0, y0), P(c, r1, y1), .04, C.ruggine, 0, .04, false); asta(P(a, r1, y1), P(c, r1, y1), .04, C.ruggine, 0, .04, false); } } alone(tx, b + hh, tz, 5, ROSSO, 1); palla(tx, b + hh, tz, .3, ROSSO, 1); for (let k = 0; k < 4; k++) { const a = k * 1.571; for (let i = 0; i < 9; i++) { const z0 = i / 9 * 6.283, z1 = (i + 1) / 9 * 6.283, o = [tx + Math.cos(a) * 1.2, b + 12, tz + Math.sin(a) * 1.2]; if (k === 0 || k === 2) asta([o[0], o[1] + Math.sin(z0), o[2] + Math.cos(z0)], [o[0], o[1] + Math.sin(z1), o[2] + Math.cos(z1)], .06, OSSO, 0, .06, false); } } }
    // III · il cinema: la pensilina con le lampadine, i televisori morti ai lati
    { const F = portale('visual', 2, [255, 226, 200], [255, 90, 60]); F.b(0, 6.75, 1.4, 7.4, .5, 2.8, [44, 14, 12]); F.b(0, 6.68, 1.4, 7.0, .06, 2.5, [255, 206, 150], { em: .32 }); for (let i = 0; i < 19; i++) { F.b(-3.6 + i * .4, 6.92, 2.84, .13, .13, .1, [255, 220, 150], { em: i % 5 ? .95 : .05, min: 1 }); } for (const k of [-1, 1]) { F.asta([k * 3.5, 7.2, 2.7], [k * 3.2, 9.6, .1], .035, FERRO); for (let i = 0; i < 5; i++) { const y = (i >> 1) * .7, u = k * (3.1 + (i % 2) * .95), p = F.P(u, 0, .9 + (i % 3) * .1); tv(p[0], y, p[2], 0, Math.atan2(F.nx, F.nz) + Rr(-.3, .3)); TVN.push([p[0], y, p[2], Math.atan2(F.nx, F.nz)]); } } F.luce(0, 2.4, 9, [255, 140, 80], .4); const p = F.P(6.4, 0, 0); bandiera(p[0], 11.5, p[2], F.nx, F.nz, 1.9, 7.6, CELLE.v[10], ROSSO); }
    // IV · l'osservatorio: la cupola spaccata, il cannocchiale, il pianeta appeso
    { const F = portale('cosmo', 3, [120, 200, 255], [70, 130, 255]); const cx = LATO + 7.5, cz = -9, ty = 19; const cu = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.5; cu.push([5.4 * Math.cos(a), 1.2 + 5.4 * Math.sin(a)]); } tornio(cx, ty, cz, [[5.6, 0], [5.6, 1.1], ...cu], [96, 104, 106], 0, 22); box(cx - 3.4, ty + 2, cz, 5.2, 4.4, 1.5, [6, 8, 12], M0); asta([cx - 1, ty + 2.4, cz], [cx - 8.8, ty + 6.4, cz], .55, [126, 104, 62], 0, .72, false); asta([cx - 8.6, ty + 6.3, cz], [cx - 9.0, ty + 6.5, cz], .60, [120, 200, 255], .6, .60, false);
      const pn = F.P(-4.6, 0, 2.3), py = 5.4; palla(pn[0], py, pn[2], 1.05, [96, 60, 44]); for (const [r, c] of [[1.55, [190, 160, 110]], [1.85, [120, 98, 74]]]) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, b = (i + 1) / 26 * 6.283, P = q => [pn[0] + Math.cos(q) * r, py + Math.sin(q) * r * .28 + Math.cos(q) * .3, pn[2] + Math.sin(q) * r]; asta(P(a), P(b), .07, c, .03, .07, false); } asta([pn[0], py + 1, pn[2]], F.P(-4.6, 10.4, .3), .03, NERO, 0, .03, false); F.alone(-4.6, py, 2.3, 3, [90, 150, 255], .35); F.luce(-4.6, 2.4, 6, [80, 140, 255], .9); for (let i = 0; i < 16; i++) { const u = Rr(-7, 7), y = Rr(8.5, 15); F.b(u, y, .16, .09, .09, .05, [200, 226, 255], { em: 1, min: 1 }); F.alone(u, y, .3, .8, [120, 170, 255], .3); } }
    // VI · le illustrazioni: la facciata tappezzata, il cavalletto, la vernice che cola
    { const F = portale('illustrazioni', 5, [255, 235, 215], [255, 120, 80]); const q = Math.atan2(F.nx, F.nz); void q; for (const [k, u, y, la, st] of [[9, -4.6, 2.75, 2.7, .03], [5, 4.6, 2.7, 2.7, -.04], [6, -5.2, 7.2, 2.6, -.03], [4, 5.2, 7.2, 2.6, .05], [2, 0, 9.6, 3.1, .02]]) { const p = F.P(u, 0, .32); posti.push([k, p[0], y, p[2], F.nx, F.nz, la, st, 1]); } for (let i = 0; i < 12; i++) { const u = Rr(-6.4, 6.4), l = Rr(.8, 3.4); F.b(u, 12 - l, .2, Rr(.05, .16), l, .03, scegli([SANGUE, [20, 18, 20], [150, 146, 138]]), { min: 1 }); } for (const k of [-1, 1]) F.luce(k * 4.6, 1.6, 6, [255, 214, 180], .7); }
    // V · l'hotel sotto gli schermi: la guida rossa, la pensilina, le due bandiere
    { const F = portale('codice', 4, ROSSO); F.b(0, .012, 4.6, 2.3, .02, 8, [116, 12, 10]); F.b(0, 6.72, 1.1, 7, .34, 2.2, NERO); for (let i = 0; i < 15; i++) F.b(-3.3 + i * .47, 6.8, 2.24, .15, .15, .1, ROSSO, { em: 1, min: 1 }); for (const k of [-1, 1]) { const p = F.P(k * 18.6, 0, 0); bandiera(p[0], 9.5, p[2], 0, 1, 2, 8, CELLE.v[0], ROSSO); cil(...F.P(k * 2.4, 0, 1.6), .06, 1, OSSO, { muro: true }); cil(...F.P(k * 2.4, 0, 4.2), .06, 1, OSSO, { muro: true }); const a = F.P(k * 2.4, .95, 1.6), b = F.P(k * 2.4, .95, 4.2); cavo(a, b, .3, SANGUE, .03); }
      // l'impalcatura degli schermi
      for (const [x, y, w, h] of SCHERMI) { box(x, y - h / 2 - .22, NORD + .22, w + .44, h + .44, .36, [16, 15, 17], M0); box(x, y - h / 2 - .32, NORD + .3, w + .6, .12, .6, C.ruggine, M0); box(x, y + h / 2 + .22, NORD + .3, w + .6, .12, .6, C.ruggine, M0); luce(x, NORD + 3.5, 5 + w * .7, [150, 176, 200], .32 + w * .02); } for (let x = -19; x <= 19; x += 4.75) if (Math.abs(x) > 3) { asta([x, 0, NORD + .55], [x, 17.4 - Math.abs(x) * .09, NORD + .55], .07, C.ruggine, 0, .07, false); } for (const y of [4.9, 9.4, 13.7, 16.6]) asta([-19, y, NORD + .56], [19, y, NORD + .56], .055, C.ruggine, 0, .055, false);
      for (let i = 0; i < (hi ? 30 : 16); i++) { const a = scegli(SCHERMI), b = scegli(SCHERMI); cavo([a[0] + Rr(-2, 2), a[1] - a[3] / 2, NORD + .5], [b[0] + Rr(-2, 2), b[1] - b[3] / 2, NORD + .5], Rr(.6, 2.4), i % 4 ? NERO : SANGUE, .03); }
      // i cumuli: televisori, cavi e corpi avvolti, ai due lati della porta
      for (const k of [-1, 1]) { const cx = k * 10.2, cz = NORD + 2.6; muro(cx - 4, NORD, cx + 4, cz + 1.2, 0, 2.6, 'macerie'); macerie(cx, cz - .6, 3.6, 2.6, 1, 0); for (let i = 0; i < (hi ? 15 : 10); i++) { const u = Rr(-3.6, 3.6), t = 1 - Math.abs(u) / 4.4, y = Rr(0, 2.5) * t, z = cz + 1.1 - y * .62 + Rr(-.2, .2), ry = Rr(-.5, .5); tv(cx + u, y, z, 0, ry); if (R() < .72) TVN.push([cx + u, y, z, ry]); } for (let i = 0; i < 8; i++) { const a = Rr(-3.5, 3.5); tubo([[cx + a, 2.6, cz - .6], [cx + a + Rr(-1, 1), 1.4, cz + .8], [cx + a + Rr(-1.5, 1.5), .1, cz + 1.9], [cx + a * .6 + Rr(-2, 2), .05, cz + Rr(3, 5)]], .06, .03, i % 3 ? NERO : SANGUE, 5); } luce(cx, cz + 2, 7, [150, 180, 210], .7); } }
    await A.respiro();

    /* ---------------- la metro: la bocca, le scale, l'insegna ---------------- */
    { const { x: X, z0, z1 } = SCALE, PI = [150, 156, 150]; for (let i = 0; i < 18; i++) box(0, -.26 - i * .235, z0 + .19 + i * .38, X * 2, .24, .4, i % 2 ? [98, 94, 90] : [86, 82, 80], M0); for (const k of [-1, 1]) { box(k * (X + .14), -4.6, (z0 + z1) / 2, .28, 5.6, z1 - z0, [116, 118, 112], { muro: false }); muro(k * (X + .14) - .2, z0, k * (X + .14) + .2, z1 + 1, -1, 1.1, 'parapetto'); for (let i = 0; i < 6; i++) box(k * (X - .02), -.55 - i * .75, z0 + 1.4 + i * 1.0, .05, .5, .9, PI, { em: .02, muro: false }); asta([k * (X - .12), .95, z0], [k * (X - .12), -3.1, z1], .04, OSSO, 0, .04, false); box(k * (X + .14), 1, (z0 + z1) / 2, .4, .09, z1 - z0, C.ferro, M0); box(k * (X + .2), 0, z0 - .1, .5, 4.4, .5, FERRO, { muro: true }); box(k * (X + .2), .6, z0 - .37, .12, 3.2, .05, [190, 235, 255], { em: .7, muro: false }); }
      box(0, -4.6, z1 + .1, X * 2 + .6, 4.9, .2, [16, 20, 22], M0); box(0, -4.4, z1 - .04, X * 1.7, 2.6, .06, [150, 200, 220], { em: .16, muro: false }); insegna(0, -1.35, z1 - .1, 0, -1, 3.6, .9, CELLE.o[15], [200, 236, 255], .7); luce(0, 21.4, 5, [120, 190, 235], .30); luce(0, 16.5, 6, [150, 200, 240], .4); alone(0, -1, 22, 3, [150, 210, 255], .4); vapore.push([0, -2, 21]);
      box(0, 4.2, z0 - .1, X * 2 + 1.7, 1.75, .7, NERO, M0); insegna(0, 5.08, z0 - .48, 0, -1, 6.2, 1.55, CELLE.o[6], [210, 238, 255], .8); insegna(0, 5.08, z0 + .28, 0, 1, 6.2, 1.55, CELLE.o[6], [210, 238, 255], .8); for (const k of [-1, 1]) { box(k * 3.9, 5.05, z0 - .1, .9, .9, .5, ROSSO, { em: .5, muro: false }); } box(0, 5.95, z0 + 3, X * 2 + 1.2, .1, 7, [40, 46, 48], M0); for (let i = 0; i < 4; i++) asta([-X - .4, 5.95, z0 + 1 + i * 1.9], [X + .4, 5.95, z0 + 1 + i * 1.9], .06, FERRO, 0, .06, false); for (const k of [-1, 1]) asta([k * (X + .3), 0, z1 + .3], [k * (X + .3), 5.95, z1 + .3], .09, FERRO, 0, .09, false);
      insegna(0, 9.6, 24.62, 0, -1, 12, 3, CELLE.o[14], ROSSO, .6); insegna(0, 6.9, 24.62, 0, -1, 9.6, 2.4, CELLE.o[10], ROSSO, .6); }
    // la mappa: un pannello di ferro accanto alle scale
    { const x = 7.4, z = 13.4; for (const k of [-1, 1]) box(x + .12, 0, z + k * 1.78, .16, 3.5, .16, FERRO, { muro: true }); box(x + .12, 1.05, z, .14, 2.3, 3.7, NERO, M0); box(x - .1, 3.42, z, .6, .1, 3.9, C.ruggine, M0); box(x - .2, 3.36, z, .1, .06, 3.4, [220, 240, 255], { em: .8, muro: false }); luce(x - 1, z, 4.6, [190, 220, 240], .9); alone(x - .3, 3.2, z, 1.6, [190, 220, 240], .3); }

    /* ---------------- i totem dei manifesti ---------------- */
    [[-9.2, 10.4], [10.6, 5.2], [-11.2, -17.6], [11.4, -20.5]].forEach(([x, z], j) => { box(x, 0, z, 1.5, .3, 1.5, [84, 80, 76], M0); box(x, .3, z, 1.22, 2.7, 1.22, [34, 32, 34], { muro: true }); box(x, 3, z, 1.6, .16, 1.6, C.ruggine, M0); box(x, 3.16, z, .9, .3, .9, FERRO, { ...M0, t: .3 }); box(x, 2.93, z, 1.42, .07, 1.42, [255, 214, 170], { em: .55, muro: false }); luce(x, z, 5.6, [255, 190, 140], 1); alone(x, 2.9, z, 2.2, [255, 180, 120], .3);
      [[0, 1], [1, 0], [-1, 0], [0, -1]].forEach(([nx, nz], i) => { const k = [[0, 1, 9, 5], [6, 7, 2, 3], [8, 10, 11, 12], [14, 4, 13, 6]][j][i]; posti.push([k, x + nx * .62, 1.72, z + nz * .62, nx, nz, 1.12, Rr(-.02, .02)]); }); });
    // carta vecchia dappertutto: le frasi del libro
    for (const [x, z, nx] of [[-LATO, 8, 1], [LATO, 8, -1], [-LATO, -9, 1], [LATO, -9, -1]]) for (const u of [-6.6, -5.6, 6.0]) if (R() < .75) insegna(x + nx * .3, 1.75 + R() * .3, z - nx * u, nx, 0, 1, 2, scegli(CELLE.m), [255, 255, 255], .5, 1);
    for (let i = 0; i < 9; i++) { const u = -20 + i * 5; if (Math.abs(u) < 5) continue; insegna(u, 1.8, 24.66, 0, -1, 1.1, 2.2, scegli(CELLE.m), [255, 255, 255], .5, 1); }

    /* ---------------- quello che chiude la piazza: la strada a est sbarrata, gli angoli ---------------- */
    tram(21.5, -25.5, .35); autoMorta(17.9, -21, 1.2, undefined, 0); autoMorta(18.4, -31, 2.0, undefined, 0); macerie(18.6, -28.4, 2.2, 1.5, 1, 0); muro(16.6, -36, 18.2, -17.5, 0, 6); for (let i = 0; i < 7; i++) box(24 + i * 5, 0, -26 + Rr(-3, 3), Rr(1, 2), Rr(.5, 1.6), Rr(1, 2), C.cemento, { ...M0, ry: R() * 3 }); fiamma(23, .4, -30, 1.2); luce(30, -26, 16, [255, 60, 30], .8); vapore.push([22, 0, -23], [30, 0, -27]);
    for (const k of [-1, 1]) { const x = k * 17.4; muro(k > 0 ? 16.8 : -18.2, 15, k > 0 ? 18.2 : -16.8, 26, 0, 6); for (let z = 15.8; z < 25; z += .42) asta([x, 0, z], [x + Rr(-.12, .12), 3.1 + Rr(-.3, .2), z], .028, C.ruggine, 0, .028, true); for (const y of [.6, 2.6]) asta([x, y, 15.4], [x, y, 25], .035, C.ruggine, 0, .035, false); autoMorta(k * 21, 20, k * .7, undefined, 0); luce(k * 22, 20, 8, k > 0 ? [80, 160, 190] : ROSSO, .8); }
    alberone(-12.9, 1.2, 14, .5); alberone(13.2, -17.4, 12.5, -.5); alberone(-12.6, 13.2, 10.5, .55); alberone(12.6, 7.4, 9.5, -.6); albero(-23, 21, 10, 0, 0); albero(25, 19, 11, 0, 0); await A.respiro();
    falo(-6.2, -20.8, 0); falo(12.6, 11.9, 0); falo(-12.4, -11.5, 0); macerie(-13.6, -18.6, 1.7, 1.0, 0, 0); macerie(13.6, .2, 1.8, 1.1, 0, 0); macerie(5.6, 14.9, .9, .4, 1, 0); autoMorta(13.4, -13.2, .5, [66, 20, 18], 0);
    // i cavi sopra la testa, e quello che ci sta appeso
    for (let i = 0; i < (hi ? 17 : 10); i++) { const z = 13 - i * (hi ? 2.75 : 4.6), a = [-LATO, Rr(8, 15), z + Rr(-2, 2)], b = [LATO, Rr(8, 15), z + Rr(-2, 2)], giu = Rr(1, 3); cavo(a, b, giu, NERO, .028); }
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) tubo([[k * (17 + i * 1.2), 15.5, -36.5], [k * (13 + i * 2), 27, -46], [k * (9 + i * 5), 38 + i * 5, -62], [k * (16 + i * 8), 52 + i * 6, -78]], .10, .16, NERO, 5, 14);   // i tiranti che lo tengono
    // l'erba morta, le pozze, il vapore
    for (let i = 0; i < (hi ? 150 : 60); i++) { const a = R() * 6.283, r = Rr(7.5, 23), x = BUCA.x + Math.cos(a) * r, z = BUCA.z + Math.sin(a) * r; if (Math.abs(x) > 16.4 || z > 16 || z < -33 || (Math.abs(x) < 1.6 && z < -24)) continue; piante.push([x, 0, z, Rr(.2, .55), scegli([0, 1, 1, 5, 6]), R() * 6, Rr(.5, 1), R()]); }
    vapore.push([-6, 0, 6.5], [8.4, 0, -14.4], [-13, 0, -21], [5, 0, -29]);
  }
  const TVN = [];   // i televisori che fanno la neve: x, y, z, verso
  const C = await creaCitta(g, L, hi, respiro, { scena, seme: 77, area: [-62, -72, 62, 58] });
  await respiro();

  /* ======================================================================
     IL CIELO: il sole nero dietro al coniglio
     ====================================================================== */
  {
    const testa = L.volta.fragmentShader.split('// L\'OCCHIO')[0].replace('vec3(.16,.20,.26)*nu', 'vec3(.07,.028,.030)*nu').replace('lu0*(1.-nu*.55)', '0.').replace('vec3(.25,.31,.40)*pow', 'vec3(.0)*pow'), m = new T.ShaderMaterial({
      uniforms: U, vertexShader: L.volta.vertexShader, side: T.BackSide, depthWrite: false, fragmentShader: testa + /* glsl */`
      vec3 C=normalize(vec3(0.,.565,-1.));float z=dot(d,C);
      if(z>.2){
        vec2 e=vec2(d.x,dot(d,normalize(vec3(0.,1.,.565))))/z;float r=length(e),an=atan(e.y,e.x),R0=.205;
        // la corona: filamenti che si torcono, lenti, come dita
        float tw=an+.35*sin(r*9.-uT*.05)+.06*sin(uT*.13);float f1=texture2D(uGrana,vec2(tw*.6366,r*.10-uT*.0021)).r,f2=texture2D(uGrana,vec2(tw*1.5915+.3,r*.23+uT*.0032)).g;
        float fil=pw(f1*.62+f2*.55,3.2)*2.6,k=max(0.,r-R0);vec3 co=mix(vec3(.95,.060,.018),vec3(.20,.006,.005),smoothstep(0.,.45,k));
        vec3 q=co*fil*exp(-k*3.9)*1.25+vec3(1.7,.36,.12)*exp(-k*64.)*(.45+.75*f1)+vec3(.075,.004,.003)*exp(-k*1.7);
        float nv=.35+.65*smoothstep(.85,.30,n2);
        c=mix(c*.55+q*nv*.62,vec3(.0015,.001,.0016),smoothstep(R0+.004,R0-.004,r));
      }
      gl_FragColor=vec4(pellicola(c),1.);
    }` }); m.toneMapped = false; const v = new T.Mesh(new T.SphereGeometry(500, 32, 20), m); v.frustumCulled = false; v.raycast = () => { }; v.renderOrder = 2; v.layers.enable(1); g.add(v);
  }
  { const n = hi ? 1100 : 380, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n; const m = new T.Mesh(G, L.pioggia); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 9; g.add(m); }

  /* le foglie: rosse e magenta, girano su se stesse e non finiscono mai di cadere; vicino alla buca l'aria calda le riporta su */
  { const n = hi ? 260 : 110, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, .55, 0, .12, 0, 1, 0, -.55, 0, .12], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n;
    const m = new T.Mesh(G, L.mat('foglie', /* glsl */`attribute vec4 aP; varying vec3 vP,vN; varying float vS; uniform vec3 uCam; uniform float uT;
      void main(){ float t=uT*(.05+.05*aP.w)+aP.y,k=fract(t),e=floor(t);vec2 q=vec2(fract(aP.x+e*.37),fract(aP.z+e*.61));vec3 c=vec3(mix(-16.,16.,q.x),11.*(1.-k),mix(-35.,16.,q.y));vec2 b=c.xz-vec2(${BUCA.x.toFixed(1)},${BUCA.z.toFixed(1)});float su=exp(-dot(b,b)*.018);c.y=mix(c.y,9.*k-1.,su);c.x+=sin(uT*.9+aP.x*40.)*.7;c.z+=cos(uT*.7+aP.z*40.)*.7;
        float r=uT*(1.+2.*aP.w)+aP.x*30.,s=.055+.06*aP.z;vec3 p=position*s;p.xy=mat2(cos(r),sin(r),-sin(r),cos(r))*p.xy;p.yz=mat2(cos(r*.7),sin(r*.7),-sin(r*.7),cos(r*.7))*p.yz;vP=c+p;vN=normalize(p+vec3(0.,.02,0.));vS=aP.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
      varying vec3 vP,vN; varying float vS; void main(){vec3 al=mix(vec3(.55,.03,.03),vec3(.50,.03,.24),vS);gl_FragColor=vec4(aria(al*(neon(vP,vN)*1.6+cielo(vN)*3.+.05),vP),1.);}`, { side: T.DoubleSide })); m.frustumCulled = false; m.raycast = () => { }; g.add(m); }

  /* ======================================================================
     LA BUCA: le pareti che scendono, e in fondo l'occhio
     ====================================================================== */
  {
    const N = 72, J = hi ? 14 : 9, p = [], ix = [], FONDO = -5.2; for (let j = 0; j <= J; j++) for (let i = 0; i <= N; i++) { const t = j / J, a = i / N * 6.28319, r = U.orlo[i % N] * (1 - t) + t * 6.9 + (j ? (.34 * Math.sin(i * .9 + j * 1.7) * Math.sin(j * 2.1 + i * .3)) * (1 - t * .5) : 0); p.push(BUCA.x + Math.cos(a) * r, FONDO * t, BUCA.z + Math.sin(a) * r); if (j < J && i < N) { const o = j * (N + 1) + i; ix.push(o, o + N + 2, o + N + 1, o, o + 1, o + N + 2); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); { const n = G.attributes.normal, P = G.attributes.position; let q = 0; for (let i = 0; i < n.count; i += 37) q += n.getX(i) * (BUCA.x - P.getX(i)) + n.getZ(i) * (BUCA.z - P.getZ(i)); if (q < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
    const m = new T.Mesh(G, L.mat('buca', 'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      varying vec3 vP,vN; void main(){
        vec3 n=normalize(vN),V=normalize(vP-uCam);float a=atan(vP.z-(${BUCA.z.toFixed(1)}),vP.x),y=-vP.y;vec2 u=vec2(a*1.9099,y*.21);float g=texture2D(uGrana,u).r,g2=texture2D(uGrana,u*vec2(3.,2.3)).g,st=texture2D(uGrana,vec2(a*.3183,y*.9)).b;
        // sopra la strada tagliata, i mattoni, poi la terra; sotto diventa carne
        vec3 al=y<.35?vec3(.10,.095,.09):y<1.5?mix(vec3(.20,.075,.05),vec3(.10,.09,.08),step(.86,fract(y*6.+g*.4))):vec3(.10,.070,.052)*(.5+st);al*=.5+.9*g2;float ca=smoothstep(1.4,4.6,y+(g-.5)*3.4);
        float ve=smoothstep(.045,.0,abs(texture2D(uGrana,u*1.7+.2).r-.5));vec3 car=mix(vec3(.20,.018,.016),vec3(.085,.010,.014),g2)+vec3(.20,.02,.02)*ve;al=mix(al,car,ca);
        vec3 lu=vec3(1.35,.17,.07)*(.25+1.5*smoothstep(0.,5.2,y))*(.86+.14*sin(uT*1.4))+neon(vec3(vP.x,0.,vP.z),vec3(0.,1.,0.))*exp(-y*.9)*.5+cielo(vec3(0.,1.,0.))*exp(-y*.5);
        vec3 c=al*lu*2.;float fr=pw(1.-abs(dot(V,n)),3.);c+=vec3(1.,.16,.07)*ca*(pw(g2,5.)*2.2+fr*.35)*.5;gl_FragColor=vec4(aria(c,vP),1.);}`, { side: T.DoubleSide })); m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
    const E = new T.SphereGeometry(9.5, hi ? 56 : 32, hi ? 18 : 10, 0, 6.28319, 0, .82), eo = new T.Mesh(E, L.mat('occhioBuca', 'varying vec3 vP,vN;varying vec2 vQ;void main(){vN=normal;vP=position*vec3(1.,.62,1.)+vec3(' + `${BUCA.x.toFixed(1)},${(FONDO + .1 - 9.5 * .62 * Math.cos(.82)).toFixed(3)},${BUCA.z.toFixed(1)}` + ');vQ=position.xz/6.95;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}', /* glsl */`
      uniform vec3 uGuarda; varying vec3 vP,vN; varying vec2 vQ;
      void main(){
        vec3 V=normalize(vP-uCam),n=normalize(vN*vec3(1.,1.6,1.));vec2 q=vQ;float R1=length(q),a0=atan(q.y,q.x);
        vec2 i=q-uGuarda.xy*.42;float r=length(i),a=atan(i.y,i.x),g=texture2D(uGrana,q*1.3).r,g2=texture2D(uGrana,q*4.1).g;
        // il bianco non e' bianco: vene che si gonfiano verso il bordo
        float v1=abs(texture2D(uGrana,vec2(a0*.9549,R1*.30)).r-.5),v2=abs(texture2D(uGrana,vec2(a0*2.2282+.3,R1*.52)).g-.5);
        vec3 bi=mix(vec3(.80,.66,.52),vec3(.46,.17,.11),smoothstep(.45,1.,R1))*(.62+.5*g);bi=mix(bi,vec3(.40,.012,.010),clamp(smoothstep(.040,.0,v1)*smoothstep(.30,.75,R1)+smoothstep(.022,.0,v2)*smoothstep(.45,.9,R1)*.8,0.,1.));
        float f1=texture2D(uGrana,vec2(a*1.5915,r*.55-uT*.002)).r,f2=texture2D(uGrana,vec2(a*3.8197+.4,r*.9)).g,RI=.50;
        vec3 ir=mix(vec3(1.5,.62,.10),vec3(.85,.045,.018),smoothstep(.16,.44,r))*(.18+1.5*f1*f1+.55*f2*f2*f2);ir*=smoothstep(RI+.01,RI-.07,r);
        float iri=smoothstep(RI+.012,RI-.012,r),pu=.155+.02*sin(uT*.8)+.012*(f1-.5)*4.-.05*uGuarda.z*.0;vec3 c=mix(bi*(vec3(.62,.26,.18)+cielo(n)*2.),ir*1.35,iri);c*=1.-smoothstep(pu+.012,pu-.012,r);c*=1.-.6*smoothstep(.75,1.,R1);
        vec3 rf=reflect(V,n);c+=pw(max(0.,dot(rf,normalize(vec3(-.25,.8,-.45)))),60.)*vec3(1.6,1.4,1.3)+coloreAria(rf)*pw(1.-max(0.,-dot(V,n)),3.)*.9;
        // le palpebre: due pieghe di carne che si chiudono da nord e da sud
        float ap=(1.-uGuarda.z)*.98*sqrt(max(0.,1.-q.x*q.x*.92))+(g-.5)*.05,li=smoothstep(ap-.015,ap+.015,abs(q.y)),pi=.5+.5*sin((abs(q.y)-ap)*46.+g*5.);
        vec3 ca=mix(vec3(.10,.012,.012),vec3(.24,.045,.035),pi*.7+g2*.4)*(vec3(1.3,.5,.4)*.8);ca+=vec3(.8,.12,.06)*exp(-max(0.,abs(q.y)-ap)*22.)*.35*(1.-uGuarda.z);c=mix(c,ca,li);
        gl_FragColor=vec4(aria(c,vP),1.);}`)); eo.matrixAutoUpdate = false; eo.frustumCulled = false; eo.raycast = () => { }; eo.layers.enable(1); g.add(eo);
  }

  /* ======================================================================
     LE PORTE: due ante di ferro che si aprono
     ====================================================================== */
  const porta = {};
  for (const p of PORTE) {
    const [x, z, nx, nz] = POSTI[p.id], ry = Math.atan2(nx, nz), W = 2.5, H = 3.3, q = new T.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); const v = vista(x, z, nx, nz); porta[p.id] = { view: v }; nodes.push({ id: p.id, label: p.nome, view: v });
    const col = { chi: [96, 74, 50], kaoss: [74, 24, 22], visual: [56, 50, 58], cosmo: [44, 62, 82], codice: [104, 18, 15], illustrazioni: [120, 112, 98] }[p.id], tin = { chi: [255, 176, 84], cosmo: [110, 190, 255], visual: [255, 226, 200], illustrazioni: [255, 235, 215] }[p.id] || [255, 60, 40];
    const mk = k => {   // l'anta: lamiera bugnata, chiodi, una fessura che fa luce. Le coordinate sono quelle della piazza: la luce si legge da li'
      const P = [], N = [], K = [], ca = Math.cos(ry), sa = Math.sin(ry), b = (w, h, d, a, y, s, c, em = 0) => { const G = new T.BoxGeometry(w, h, d).toNonIndexed(), A = G.attributes.position, B = G.attributes.normal; for (let i = 0; i < A.count; i++) { const X = A.getX(i) + a + k * W / 4, Z = A.getZ(i) + s; P.push(x + X * ca + Z * sa, A.getY(i) + y, z - X * sa + Z * ca); N.push(B.getX(i) * ca + B.getZ(i) * sa, B.getY(i), -B.getX(i) * sa + B.getZ(i) * ca); K.push(c[0], c[1], c[2], em * 255); } };
      b(W / 2 - .02, H, .1, 0, H / 2, 0, col); for (let i = 0; i < 3; i++) b(W / 2 - .3, .78, .06, 0, .62 + i * 1.02, .06, col.map(c => c * .72)); for (let i = 0; i < 4; i++) { b(W / 2 - .04, .1, .07, 0, .12 + i * 1.02, .06, [58, 55, 56]); for (const e of [-1, 0, 1]) b(.06, .06, .05, e * .46, .12 + i * 1.02, .11, [128, 72, 46]); } b(.03, H - .3, .12, -k * (W / 4 - .035), H / 2, .01, tin, .8); b(.07, .62, .1, -k * (W / 4 - .2), 1.35, .13, [186, 174, 148]);
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('aC', new T.BufferAttribute(new Uint8Array(K), 4, true)); const m = new T.Mesh(G, L.pezzi); m.raycast = () => { }; m.layers.enable(1); m.userData = { dx: k * ca, dz: -k * sa }; g.add(m); return m;
    };
    const d = ante[p.id] = { pz: [mk(-1), mk(1)], a: 0, verso: 0, chiudi: 0 };
    toccabile(W + 1.2, H + .6, .7, x + nx * .2, (H + .6) / 2, z + nz * .2, ry, { label: p.num + ' · ' + p.nome + ' · entra', view: v, action() { if (d.verso) return; d.verso = 1; d.chiudi = 6; ctx.suoni?.evento?.('porta'); setTimeout(() => ctx.entra && ctx.entra(p.id), 650); } });
  }

  /* ======================================================================
     IL MURO DEGLI SCHERMI: da lontano la neve, da vicino l'occhio di liminal, poi YouTube
     ====================================================================== */
  const neve = neveTv(), neveM = new T.MeshBasicMaterial({ map: neve.t, toneMapped: false, fog: false }); neveM.color.setScalar(.8);
  const conVideo = !!window.videoEsterni, video = schermiVideo(ctx, { audio: true, volume: .3, giro: VIDEO_MURO, voce: 0, vicino: 6, lontano: 27 });
  let attivo = false; const spot = spotOcchio({ volume: .3, entra: 16, esce: 20, fine: () => { if (attivo) video.accendi(true); } });
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (attivo && video.acceso) video.pausa(si); });
  SCHERMI.forEach(([x, y, w, h], i) => {
    const s = new T.Mesh(new T.PlaneGeometry(w, h), neveM); s.position.set(x, y, NORD + .42); s.rotation.set(.02 * (i % 3), 0, [0, .02, -.03, -.015, .025, .03, -.02, .01, -.03, .02, -.01][i]); s.layers.enable(1); g.add(s); spot.aggiungi(s, w, h);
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
  toccabile(9, 1, 9, BUCA.x, -2.6, BUCA.z, 0, { label: 'l\'occhio', view: null, action: () => say(['non guardarlo. lui lo sa già.', 'I conigli si estinguono sempre, e si estinguono da soli.', 'Non disturba, quel rumore?', 'Senza ricordo, non ti perdono.', 'Non basta esistere, non basta stare fermi.'][Math.random() * 5 | 0]) });

  /* ======================================================================
     CHI CI VIVE
     ====================================================================== */
  const P = { x: 0, y: 0, z: 13, vx: 0, vz: 0 };
  const suolo = (x, z, r = .28) => { if (Math.abs(x) < SCALE.x - .3 && z > SCALE.z0 - .6 && z < SCALE.z1 - .8) return true; if (z > SCALE.z0 - .55 || z < NORD + 1.1 || Math.abs(x) > LATO - .55) return false; if (Math.hypot(x - BUCA.x, z - BUCA.z) < 7.05 + r) return false; return !C.ostacolo(x, z, 0, 1.6, r, .5); };
  let vita = null; const pronte = creaCreature({ g, L, hi, colosso: COLOSSO }).then(K => { vita = anima(K); vita.update(0, .01); if (g.visible) ctx.precompila?.(); }).catch(e => console.warn('piazza: le creature non arrivano', e));
  function anima(K) {
    let s = 1234; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a), libero = (r = .35, lon = 0) => { for (let i = 0; i < 60; i++) { const x = Rr(-16, 16), z = Rr(-33, 15.5); if (suolo(x, z, r) && !(Math.abs(x) < 1.7 && z < -22) && !(Math.abs(x) < 2.6 && z > 8) && Object.values(POSTI).every(p => Math.hypot(x - p[0] - p[2] * 2, z - p[1] - p[3] * 2) > 2.6) && Math.hypot(x - P.x, z - P.z) > lon) return [x, z]; } return [12, 2]; };
    const avv = (a, b, k) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return a + d * k; }, lim = (v, a, b) => v < a ? a : v > b ? b : v;
    /* i conigli: seduti in giro, qualcuno grande come un cane, qualcuno sulle macerie e sui televisori */
    const NC = K.conigli.max, co = [], CHIAVI = [[0, 0, 0, 0, 0], [.14, -.9, .25, -.35, 0], [.32, 1, -1.05, 1.05, .75], [.52, .8, -1.15, .75, 1], [.74, -.95, -.35, -1.0, .5], [.88, -.6, .35, -.55, 0], [1, 0, 0, 0, 0]], posaSalto = q => { let k = 1; while (k < 6 && q > CHIAVI[k][0]) k++; const a = CHIAVI[k - 1], b = CHIAVI[k]; let u = (q - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u); return [1, 2, 3, 4].map(i => a[i] + (b[i] - a[i]) * u); }, fissi = [[-2.6, 0, 4.6, .5], [2.9, 0, 3.6, -.4], [-10.6, 2.9, NORD + 2.2, .3], [9.4, 2.7, NORD + 2.3, -.2], [-9.2, 3.35, 10.4, .9], [11.4, 3.35, -20.5, -1.2], [13.6, 1.05, .2, -1.9]];
    for (let i = 0; i < NC; i++) { const f = fissi[i], [x, z] = f ? [f[0], f[2]] : libero(), nero = i % 4 === 1; co.push({ x, y: f ? f[1] : 0, z, a: f ? f[3] : Rr(-3.1, 3.1), s: i % 6 === 5 ? Rr(.34, .42) : Rr(.56, .82), H: [0, 0, 0, 0], umore: 0, tu: Rr(1, 6), k: nero ? 1 : i % 3 ? 0 : .45, e: R(), h: 0, p: 0, t: Rr(2, 9), salto: 0, fermo: !!f }); }
    /* gli incappucciati: fermi, girati verso di te. Se ti avvicini non ci sono piu' */
    const NA = K.abitanti.max, ab = []; for (let i = 0; i < NA; i++) { const q = [[-4.4, -15.6], [4.8, -16.2], [-8.6, -1], [8.9, -3.2], [-15.6, 2.2], [15.2, 3.0], [-5.4, -31.4], [15.4, -34.2]][i] || libero(.4); ab.push({ x: q[0], z: q[1], a: Math.atan2(-q[0], 13 - q[1]), e: R(), h: 0, v: 0, s: Rr(1, 1.22), attesa: 0 }); }
    /* i ragni: a terra, sui muri, sui cavi. Uno grande sul tetto dell'osservatorio, uno sulla torre */
    const NR = K.ragni.max, ra = [], muri = [[-LATO + .3, 8, 1], [LATO - .3, 8, -1], [-LATO + .3, -9, 1], [LATO - .3, -9, -1], [-LATO + .3, -26, 1]];
    ra.push({ x: 24.6, y: 25.4, z: -9, n: [0, 1, 0], v: [-1, 0, .12], s: 8.2, f: 0, vel: .22, sta: 1 }, { x: 32.4, y: 34, z: -59.2, n: [0, 0, 1], v: [-.3, -1, 0], s: 8, f: .3, vel: .18, sta: 1 }, { x: -21, y: 17.5, z: -8, n: [1, .15, 0], v: [0, -1, .3], s: 0.01, f: 0, vel: 0, sta: 1 });
    while (ra.length < NR) { const i = ra.length; if (i % 5 < 2) { const m = muri[i % muri.length]; ra.push({ muro: m, x: m[0], y: Rr(.5, 9), z: m[1] + Rr(-6, 6), n: [m[2], 0, 0], a: Rr(0, 6.28), s: i % 9 === 0 ? Rr(.9, 1.2) : Rr(.25, .6), f: R(), t: 0, vel: 0 }); } else { const [x, z] = libero(.2); ra.push({ x, y: 0, z, n: [0, 1, 0], a: Rr(0, 6.28), s: Rr(.2, .5), f: R(), t: 0, vel: 0 }); } }
    
    /* le lumache: una enorme col suo cavaliere (come nel disegno) gira attorno alla buca, le altre per terra e sui muri */
    const lu = [{ grande: 1, giro: 1.0, x: 0, y: 0, z: 0, n: [0, 1, 0], v: [0, 0, 1], a: 0, s: 3.5, f0: .31, f: 0, r: 0, vel: 1, lena: .42, ritmo: .42, scia: 0, h: 0 }], posL = [[-1.9, 9.6, 2.6], [2.4, 7.4, -2.2], [-4.6, 7.2, 1.2], [5.6, 9.2, -1]];
    while (lu.length < K.lumache.max) { const i = lu.length, m = i % 3 === 2 && muri[i % muri.length], q = posL[i - 1 - (i / 3 | 0)] || libero(.4), sz = i % 5 === 0 ? Rr(.95, 1.3) : Rr(.42, .78); lu.push({ muro: m, x: m ? m[0] : q[0], y: m ? Rr(1, 7.5) : 0, z: m ? m[1] + (R() < .5 ? -1 : 1) * Rr(2.8, 6.2) : q[1], n: m ? [m[2], 0, 0] : [0, 1, 0], v: [0, 0, 1], a: m ? Rr(-.7, .7) : q[2] ?? Rr(-3, 3), s: sz, f0: R(), f: R(), r: 0, vel: 1, lena: Rr(.10, .17) * (.5 + sz * .7), ritmo: Rr(.45, .7), scia: 0, h: 0 }); }
    return { ab, co, ra, lu, K, update(t, dt) {
      /* il colosso ti cerca */
      const te = U.uTesta.value, hx = COLOSSO.x, hy = COLOSSO.y + 16, hz = COLOSSO.z + 5; te.x += (lim(Math.atan2(P.x - hx, P.z - hz) * 1.2, -.8, .8) + .06 * Math.sin(t * .31) - te.x) * Math.min(1, dt * .7); te.y += (lim(Math.atan2(hy - 2, Math.hypot(P.x - hx, P.z - hz)) - .28, -.2, .45) - te.y) * Math.min(1, dt * .7);
      /* i conigli */
      co.forEach((c, i) => {
        if (c.morto) { c.morto += dt; c.H[3] += (-1 - c.H[3]) * Math.min(1, dt * 9); if (c.morto < 7) K.conigli.metti(0, [c.x, c.y, c.z, c.s], [c.a, c.h, .3, 0], [c.k, c.e, Math.max(0, c.morto - 5) / 2, 0], c.H); else if (c.morto > 22) { const q = c.fermo ? [c.x, c.z] : libero(.35, 8); c.x = q[0]; c.z = q[1]; c.morto = 0; c.vita = 0; c.H = [0, 0, 0, 0]; } return; }
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), v = Math.atan2(dx, dz), H = c.H; let y = c.y, inc = 0;
        if (c.salto > 0) {   // carica, slancio, volo, atterra: ogni balzo e' una posa dopo l'altra
          const pr = c.salto; c.salto -= dt * c.ritmo; const q = 1 - Math.max(0, c.salto) % 1 - (c.salto <= 0 ? 0 : 0), K4 = posaSalto(c.salto <= 0 ? 1 : q), vo = lim((q - .16) / .68, 0, 1); if (q > .16 && q < .84) { c.x += c.vx * dt * 1.47; c.z += c.vz * dt * 1.47; }
          y += Math.sin(vo * Math.PI) * .30 * c.s; inc = -Math.cos(vo * Math.PI) * .30 * Math.sin(Math.min(1, q * 1.1) * Math.PI); H[0] = K4[0]; H[1] = K4[1]; H[2] = K4[2]; H[3] += (0 - H[3]) * Math.min(1, dt * 14); if (Math.floor(pr) !== Math.floor(c.salto) && c.salto > 0) c.a += Rr(-.25, .25) * (c.fuga ? 1 : .3), c.vx = Math.sin(c.a) * c.sp, c.vz = Math.cos(c.a) * c.sp, suolo(c.x + c.vx / c.ritmo, c.z + c.vz / c.ritmo, .2) || (c.salto = 0); c.umore = 0;
        } else {
          if ((c.tu -= dt) < 0) { c.umore = d < 7 && R() < .5 ? 1 : R() * 4 | 0; c.tu = Rr(1.6, 5.5); }
          // fermo: seduto · in piedi a fare la guardia · bruca · si lava il muso con le zampe
          const u = c.umore, r = Math.sin(t * 15 + i) * (Math.sin(t * 1.7 + i) > -.3 ? 1 : 0), V = u === 1 ? [.10, -.75, 0, .92] : u === 2 ? [.35, .12, 0, 0] : u === 3 ? [-.35, -1.55 + r * .22, 0, .55] : [0, 0, 0, 0]; for (let k = 0; k < 4; k++) H[k] += (V[k] - H[k]) * Math.min(1, dt * (k === 1 && u === 3 ? 22 : 7));
          if (!c.fermo && ((c.t -= dt) < 0 || d < 1.9)) { c.fuga = d < 1.9 || c.paura; c.paura = 0; c.t = Rr(3, 11); const a = c.fuga ? v + Math.PI + Rr(-.6, .6) : c.a + Rr(-1.2, 1.2), n = c.fuga ? 3 + (R() * 3 | 0) : 1 + (R() * 2 | 0); c.ritmo = c.fuga ? 3.1 : 2.0; c.sp = (c.fuga ? 3.6 : 1.25) * (.55 + c.s * .6); const l = c.sp / c.ritmo; if (suolo(c.x + Math.sin(a) * l, c.z + Math.cos(a) * l, .25)) { c.a = a; c.vx = Math.sin(a) * c.sp; c.vz = Math.cos(a) * c.sp; c.salto = n - 1e-4; } }
        }
        let g0 = v - c.a; g0 = Math.atan2(Math.sin(g0), Math.cos(g0)); const guarda = d < 15 && Math.abs(g0) < 2.1 && c.umore < 2 && c.salto <= 0; c.h = avv(c.h, guarda ? lim(g0, -1.25, 1.25) : c.umore ? 0 : .5 * Math.sin(t * .4 + i), Math.min(1, dt * 5)); c.p += ((guarda ? -lim(Math.atan2(OCCHI - y - .45 * c.s, d), -.3, .5) : c.umore === 2 ? .75 : .12) - c.p) * Math.min(1, dt * 5);
        c.yv = y; K.conigli.metti(d < 9, [c.x, y, c.z, c.s], [c.a, c.h, c.p, inc], [c.k, c.e, 0, 1], H);
      }); K.conigli.invia();
      /* gli incappucciati */
      ab.forEach((c, i) => {
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), v = Math.atan2(dx, dz);
        if (c.attesa > 0) { c.attesa -= dt; if (c.attesa <= 0) { const q = libero(.4, 9); c.x = q[0]; c.z = q[1]; c.a = Math.atan2(P.x - c.x, P.z - c.z); } }
        else if (d < 3.6 || c.via) { c.via = 1; c.v = Math.min(1, c.v + dt * 1.5); if (c.v >= 1) { c.via = 0; c.attesa = Rr(6, 16); } } else c.v = Math.max(0, c.v - dt * .5);
        let g0 = v - c.a; g0 = Math.atan2(Math.sin(g0), Math.cos(g0)); if (Math.abs(g0) > .9) c.a = avv(c.a, v, Math.min(1, dt * .5)); c.h = avv(c.h, lim(g0, -1.1, 1.1), Math.min(1, dt * 1.6));
        if (!(c.attesa > 0)) K.abitanti.metti(d < 12, [c.x, .0, c.z, c.s], [c.a, c.h, -.10 + .05 * Math.sin(t * .5 + i), .02 * Math.sin(t * .33 + i * 2)], [i % 3 ? .15 : 1, c.e, c.v, 1], [0, 0, 0, 0]);
      });
      /* le lumache: vanno piano, a onde. Se ti avvicini si ritirano nel guscio e aspettano */
      lu.forEach((c, i) => {
        if (c.morto) { c.morto += dt; if (c.morto < 2.2) K.lumache.metti(0, [c.x, c.y, c.z, c.s], [...c.n, c.f0], [...c.v, c.f % 64], [0, c.f0, Math.min(1, c.morto / 1.8), 0], [0, .5, 1, 0]); else if (c.morto > 26) { if (!c.muro) { const q = libero(.4, 9); c.x = q[0]; c.z = q[1]; } c.morto = 0; c.r = 1; } return; }
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz, c.muro ? c.y - 1.4 : 0), paura = d < .9 + c.s * .5 && !c.grande || c.male > 0 ? 1 : 0; c.male = Math.max(0, (c.male || 0) - dt); c.r += (paura - c.r) * Math.min(1, dt * (paura ? 7 : .9)); c.vel += ((paura || c.r > .4 ? 0 : 1) - c.vel) * Math.min(1, dt * 2.5);
        const spinta = .55 + .45 * Math.sin(c.f * 6.283 + .6), l = c.vel * c.lena * spinta * dt; c.f += c.vel * dt * c.ritmo;
        if (c.grande) { c.giro += l / 9.3; c.x = BUCA.x + Math.sin(c.giro) * 9.3; c.z = BUCA.z + Math.cos(c.giro) * 9.3; c.a = c.giro + Math.PI / 2; }
        else if (c.muro) { c.a += Math.sin(t * .11 + i * 2) * dt * .12; const y = c.y + Math.cos(c.a) * l, z = c.z + Math.sin(c.a) * l; if (y < .6 || y > 8 || Math.abs(z - c.muro[1]) > 7 || (Math.abs(z - c.muro[1]) < 2.4 && y < 7.4)) c.a += dt * 1.2; else { c.y = y; c.z = z; } }
        else { c.a += Math.sin(t * .13 + i * 3) * dt * .16; const x = c.x + Math.sin(c.a) * l, z = c.z + Math.cos(c.a) * l; if (suolo(c.x + Math.sin(c.a) * c.s * .6, c.z + Math.cos(c.a) * c.s * .6, .15)) { c.x = x; c.z = z; } else c.a += dt * .8; }
        c.v = c.muro ? [0, Math.cos(c.a), Math.sin(c.a)] : [Math.sin(c.a), 0, Math.cos(c.a)]; if (!c.muro && (c.scia += l) > c.s * .30) { c.scia = 0; K.bava(c.x - c.v[0] * c.s * .5, c.z - c.v[2] * c.s * .5, c.a, c.s * .13, c.s * .19); }
        let g0 = c.muro ? 0 : Math.atan2(dx, dz) - c.a; g0 = Math.atan2(Math.sin(g0), Math.cos(g0)); c.h += ((d < 11 && Math.abs(g0) < 1.9 ? lim(g0, -.95, .95) : .4 * Math.sin(t * .3 + i)) - c.h) * Math.min(1, dt * 1.6);
        K.lumache.metti(d < 6 + c.s * 3, [c.x, c.y, c.z, c.s], [...c.n, c.f0], [...c.v, c.f % 64], [0, c.f0, 0, 1], [c.h, -.10, c.r, c.vel]);
        if (c.grande) { const y = .30 * c.s + .02 * c.s * Math.sin(c.f * 6.283 - .7); K.abitanti.metti(d < 12, [c.x - c.v[0] * .12 * c.s, y, c.z - c.v[2] * .12 * c.s, 1.12], [c.a, lim(g0, -1.1, 1.1), -.05, .05 * Math.sin(c.f * 6.283 - .7)], [0, .77, 0, 1], [0, 0, 0, 0]); }
      }); K.lumache.invia(); K.abitanti.invia();
      /* i ragni: scatti, pause, e ti lasciano spazio */
      ra.forEach((c, i) => {
        if (c.morto) { if ((c.morto += dt) > 24) c.morto = 0; return; }
        if (!c.sta) {
          const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz, c.muro ? c.y - 1.4 : 0); if ((c.t -= dt) < 0) { c.t = Rr(.4, 2.6); c.vuole = R() < .45 ? 0 : Rr(.5, 1.6); c.a += Rr(-1.1, 1.1); }
          if (d < 1.9) { c.vuole = 2.6; c.a = c.muro ? 0 : Math.atan2(dx, dz); c.t = .5; } c.vel += ((c.vuole || 0) - c.vel) * Math.min(1, dt * 9); const l = c.vel * dt * (.6 + c.s * .5);
          if (c.muro) { const y = c.y + Math.cos(c.a) * l, z = c.z + Math.sin(c.a) * l; if (y < .3 || y > 11 || Math.abs(z - c.muro[1]) > 7 || (Math.abs(z - c.muro[1]) < 2.2 && y < 7.4)) { c.a += 2.4; c.t = .7; } else { c.y = y; c.z = z; } c.v = [0, Math.cos(c.a), Math.sin(c.a)]; }
          else { const x = c.x + Math.sin(c.a) * l, z = c.z + Math.cos(c.a) * l; if (suolo(x, z, .12) || !suolo(c.x, c.z, .12)) { c.x = x; c.z = z; } else { c.a += 2.2; c.t = .5; } c.v = [Math.sin(c.a), 0, Math.cos(c.a)]; }
          c.f += l / (.34 * c.s); K.ragni.metti(d < 3 + c.s * 3, [c.x, c.y, c.z, c.s], [...c.n, c.f0 ??= R()], [...c.v, c.f % 64], [i % 6 ? 1 : .8, c.f0, 0, Math.min(1, c.vel * 3)]);
        } else { c.f += dt * c.vel * (.5 + .5 * Math.sin(t * .23 + i)); K.ragni.metti(1, [c.x, c.y, c.z, c.s], [...c.n, .3 + i * .2], [...c.v, c.f % 64], [.93, .4 + i * .1, 0, .55]); }
      }); K.ragni.invia();
    } };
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

  /* chi ti guarda le mani guarda anche queste: tre luci vere, solo per il corpo in prima persona */
  g.add(new T.HemisphereLight(0x5a6a80, 0x501410, 1.1)); const tua = new T.PointLight(0xff5a3a, 5, 9, 1.6); g.add(tua);
  const at = (x, y, z) => [x, Y + y, z], entry = { pos: at(0, OCCHI, 13.4), look: at(0, 4.6, -8) }, daMetro = { pos: at(0, OCCHI, 15.6), look: at(0, 5.2, -6) };
  let fog0 = null, fov0 = 0, near0 = 0, far0 = 0, rend = null, nevT = 0, lampo = 9, batte = 4; const colL = new T.Color();
  /* i muri della citta' fermano i colpi (e si bucano): li cerca nella sua griglia, non triangolo per triangolo */
  const muro = new T.Object3D(); g.add(muro); muro.raycast = (rc, hits) => { const o = rc.ray.origin, d = rc.ray.direction, far = Math.min(rc.far, 140), m = C.raggio(o.x, o.y - Y, o.z, d.x, d.y, d.z, far); if (m < far - 1e-3) hits.push({ distance: m, point: o.clone().addScaledVector(d, m), object: muro, normale: C.RN.clone() }); };
  const obj = {
    muro, Y, group: g, interact, nodes, entry, porta, daMetro, libero: (x, z) => suolo(x, z), colliders, bounds: { x0: -LATO, x1: LATO, z0: NORD, z1: SCALE.z1 }, citta: { pronta: true }, luce: L, P, get vita() { return vita; }, pronte, quota,
    occhio: { x: BUCA.x, y: -.4, z: BUCA.z, r: BUCA.r * .8, ahi() { batte = Math.min(batte, -.001); } },
    spavento() { if (vita) for (const c of vita.co) if (!c.fermo && !c.morto && c.salto <= 0 && Math.hypot(c.x - P.x, c.z - P.z) < 13) { c.t = Math.min(c.t, Math.random() * .25); c.paura = 1; } },
    primaDisegno(camera) { riflesso(camera, rend); }, dopoDisegno() { },
    attiva(si) {
      attivo = si; spot.attiva(si); if (!si || spot.finito) video.accendi(si); const c = ctx.camera, S = st();
      if (si) { fog0 = scene.fog; scene.fog = null; fov0 = c.fov; near0 = c.near; far0 = c.far; c.fov = Math.max(c.fov, ctx.touch ? 74 : 72); c.near = .07; c.far = 1200; c.updateProjectionMatrix(); S.motore = motore; ultima.set(1e9, 0, 0); scesa = false; }
      else { if (S.motore === motore) S.motore = null; scene.fog = fog0; c.fov = fov0; c.near = near0; c.far = far0; c.updateProjectionMatrix(); for (const k in ante) { const d = ante[k]; d.a = d.verso = 0; d.pz.forEach(m => m.position.set(0, 0, 0)); } }
    },
    update(t, dt, cam, renderer) {
      if (!g.visible) return; dt = Math.min(dt, .1); rend = renderer || rend; U.uT.value += dt; const T0 = U.uT.value;
      if (cam) { P.x = cam.position.x; P.z = cam.position.z; U.uCam.value.set(cam.position.x, cam.position.y - Y, cam.position.z); C.guarda(P.x, OCCHI, P.z); spot.aggiorna(cam, dt); if (renderer) video.aggiorna(cam, renderer, dt); }
      // le scale: dopo qualche gradino si e' in metro
      if (P.z > SCALE.z0 + 2.4 && Math.abs(P.x) < SCALE.x && !scesa) { scesa = true; say('scendi le scale… la metro'); ctx.metro && ctx.metro(null); } if (P.z < SCALE.z0) scesa = false;
      if ((nevT -= dt) <= 0) { nevT = .09; neve.disegna(t); }
      // l'occhio: ti segue, e batte le palpebre
      const e = U.uGuarda.value, dx = P.x - BUCA.x, dz = P.z - BUCA.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d / 9); e.x += (dx / d * k - e.x) * Math.min(1, dt * 2.2); e.y += (dz / d * k - e.y) * Math.min(1, dt * 2.2); batte -= dt; const pa = batte < 0 ? Math.sin(Math.min(1, -batte / .42) * Math.PI) : 0; if (batte < -.42) batte = 3 + Math.random() * 7; e.z = Math.max(pa, .10 + .06 * Math.sin(T0 * .4));
      // i lampi
      U.uLampo.value *= Math.exp(-dt * 5); if ((lampo -= dt) < 0) { lampo = Math.random() < .35 ? .16 : 9 + Math.random() * 16; U.uLampo.value = .7 + Math.random() * .5; }
      C.luceA(P.x, P.z, colL); tua.color.copy(colL).multiplyScalar(1 / Math.max(.05, colL.r, colL.g, colL.b)); tua.position.set(P.x + .8, 2.6, P.z + .4);
      for (const k in ante) { const q = ante[k]; if (q.verso && (q.chiudi -= dt) <= 0) q.verso = 0; if (Math.abs(q.a - q.verso) > .001) { q.a += Math.sign(q.verso - q.a) * Math.min(Math.abs(q.verso - q.a), dt * 1.7); const s = q.a * q.a * (3 - 2 * q.a) * 1.12; q.pz.forEach(m => m.position.set(m.userData.dx * s, 0, m.userData.dz * s)); } }
      puntoQui.visible = Math.sin(t * 5) > -.3; if (vita) vita.update(T0, dt);
    }
  };
  ctx.__piazza = obj; return obj;
}
