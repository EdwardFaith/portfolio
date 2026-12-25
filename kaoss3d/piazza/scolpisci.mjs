/* =========================================================
   LO SCULTORE — le creature della piazza, scolpite dal codice.
   Niente modelli scaricati e niente Blender: ogni corpo e' una somma
   di forme morbide (campo di distanza), che qui diventa una pelle di
   triangoli. Si lancia a mano, una volta, quando si cambia una forma:

     node kaoss3d/piazza/scolpisci.mjs <cartella con meshoptimizer> [coniglio,ragno]

   e scrive kaoss3d/piazza/creature.bin (lo legge creature.js).
   Per ogni punto: posizione, normale, materia, buio (quanto la luce
   non ci arriva), quanto segue la testa.
   Materie: 0 pelo · 1 carne · 2 osso · 3 occhio · 4 dentro l'orecchio · 6 bava · 7 guscio · 8 berretto (per le sagome e' un'altra cosa: vedi sotto)
   ========================================================= */
import { S, scultura, bottega, rum, sin, cos, sqrt, abs, min, max, hypot, PI, lim, R } from '../scultore.mjs';

/* ================= LE CREATURE ================= */
/* la testa di coniglio: o = dove sta, s = quanto e' grande (1 = coniglio vero, testa di 18 cm). morto: meta' teschio */
function testa(sc, o, s, { morto = 0, incl = 0, orecchie = [[.10, -.10, 1], [-.16, -.28, 1]], bocca = .3 } = {}) {
  const ci = cos(incl), si = sin(incl), G = p => [o[0] + p[0] * s, o[1] + (p[1] * ci - p[2] * si) * s, o[2] + (p[1] * si + p[2] * ci) * s], E = (c, r, g = [0, 0, 0]) => S.e(G(c), r.map(v => v * s), [g[0] + incl, g[1], g[2]]), Cn = (a, b, r, q = r) => S.c(G(a), G(b), r * s, q * s); sc.testa = 1; const K = k => k * s;
  sc.piu(E([0, .055, .0], [.070, .072, .088]), K(.05)).piu(E([0, .045, .07], [.050, .050, .075], [.25, 0, 0]), K(.04)).piu(E([0, .022, .125], [.036, .032, .042]), K(.03));
  for (const k of [-1, 1]) { sc.piu(E([k * .034, .018, .065], [.038, .042, .052]), K(.03)).piu(E([k * .018, .012, .148], [.022, .020, .022]), K(.012)).piu(E([k * .047, .083, .055], [.022, .012, .034], [.2, k * .3, k * -.5]), K(.02)); }   // guance, labbra, arcate
  sc.piu(E([0, -.018, .075], [.030, .020, .062], [-bocca * .5, 0, 0]), K(.02));                                         // la mandibola
  sc.meno(E([0, .000 - bocca * .02, .150], [.021, .010 + bocca * .022, .040], [-bocca * .3, 0, 0]), K(.008), 1);
  for (const k of [-1, 1]) sc.piu(Cn([k * .0065, .006, .158], [k * .006, -.028 - bocca * .02, .160], .0062, .0045), K(.002), 2); for (const k of [-1, 1]) sc.piu(Cn([k * .005, -.032 - bocca * .02, .145], [k * .005, -.012, .152], .005, .0035), K(.002), 2);
  sc.meno(E([0, .030, .172], [.004, .016, .012]), K(.006)); sc.piu(E([0, .037, .164], [.013, .008, .010]), K(.004), 1);      // il naso spaccato
  for (const k of [-1, 1]) {
    const cr = morto && k > 0; sc.meno(E([k * .066, .062, .052], cr ? [.030, .030, .030] : [.021, .019, .022]), K(.012), cr ? 1 : -1); sc.piu(E([k * (cr ? .046 : .053), .062, .053], cr ? [.017, .017, .017] : [.0175, .0175, .0175]), K(.002), 3);
    if (cr) { // la pelle non c'e' piu': zigomo, denti di lato, la guancia aperta
      sc.meno(E([.060, .008, .085], [.030, .024, .046]), K(.010), 1); sc.piu(Cn([.052, .034, .030], [.036, .020, .118], .0085, .006), K(.006), 2); for (let i = 0; i < 6; i++) { sc.piu(Cn([.034, .012, .058 + i * .013], [.033, -.004, .058 + i * .013], .0055, .0045), K(.002), 2); sc.piu(Cn([.032, -.022, .056 + i * .013], [.032, -.008, .057 + i * .013], .0052, .004), K(.002), 2); }
      sc.piu(Cn([.044, -.030, .020], [.026, -.030, .120], .010, .007), K(.006), 2);
    }
    const [aperta, dietro, lunga] = orecchie[k < 0 ? 0 : 1], L = .20 * lunga, bx = k * .030, by = .110, bz = -.020, dx = k * (.18 + aperta) , dz = dietro, l = hypot(dx, 1, dz), d = [dx / l, 1 / l, dz / l], M = t => [bx + d[0] * L * t, by + d[1] * L * t, bz + d[2] * L * t], g = [dietro, 0, -k * (.18 + aperta)];
    sc.piu(Cn([k * .024, .085, -.015], M(.15), .022, .017), K(.02)); sc.piu(E(M(.55), [.030, L * .52, .0125], g), K(.018)); const u = M(.56); sc.meno(E([u[0], u[1], u[2] + .013], [.0205, L * .43, .0125], g), K(.006), 4);
    if (lunga < .85) for (let i = 0; i < 3; i++) { const q = M(1.02 - i * .06); sc.meno(E([q[0] + (i - 1) * .017, q[1], q[2]], [.012, .022, .03]), K(.004), 1); } else if (k > 0) { const q = M(.8); sc.meno(E([q[0] + .030, q[1], q[2]], [.014, .020, .03]), K(.004), 1); }
  }
  sc.testa = 0;
}
function coniglio() {
  const s = scultura(); s.ao = .03;
  s.piu(S.e([0, .20, -.09], [.125, .150, .185], [.35, 0, 0]), .02).piu(S.c([0, .20, .02], [0, .315, .085], .108, .070), .08).piu(S.e([0, .30, -.07], [.085, .07, .12], [.6, 0, 0]), .08);
  for (const k of [-1, 1]) { s.piu(S.e([k * .095, .135, -.115], [.062, .118, .125], [-.25, 0, k * -.12]), .035).piu(S.c([k * .115, .035, -.17], [k * .118, .024, .045], .030, .024), .025).piu(S.e([k * .118, .018, .062], [.026, .018, .034]), .015);
    s.piu(S.c([k * .060, .215, .060], [k * .050, .105, .110], .048, .026), .04).piu(S.c([k * .050, .105, .110], [k * .047, .028, .100], .025, .019), .015).piu(S.e([k * .047, .018, .122], [.022, .017, .034]), .012); for (let i = -1; i < 2; i++) { s.meno(S.c([k * .047 + i * .008, .022, .150], [k * .047 + i * .008, .026, .135], .003), .004); s.piu(S.c([k * .047 + i * .012, .012, .150], [k * .047 + i * .013, .006, .166], .0035, .0012), .002, 2); } }
  s.piu(S.e([0, .110, -.275], [.045, .045, .040]), .015);
  // il fianco aperto: le costole
  s.meno(S.e([.118, .225, .000], [.050, .070, .085], [.3, 0, 0]), .012, 1); for (let i = 0; i < 5; i++) { const z = -.055 + i * .027, q = []; for (let a = 0; a <= 6; a++) { const t = -.55 + a * .28; q.push([.052 + cos(t) * .054, .222 + sin(t) * .082, z + sin(t) * .022]); } s.filo(q, .0062, .0046, .004, 2); }
  s.piu(S.c([0, .30, .075], [0, .375, .105], .062, .050), .05); testa(s, [0, .385, .105], 1, { bocca: .25 });
  s.pelle = (x, y, z, d) => abs(d) < .03 ? .0028 * rum(x * 55, y * 38, z * 55) + .0016 * rum(x * 130, y * 90, z * 130) : 0; return s;
}
/* ================= LE SAGOME: gente, vista solo di contorno =================
   Alte 1,78, i piedi a zero, guardano +z, le braccia un poco staccate dal corpo: la scheda video le piega (creature.js).
   La materia qui dice che pezzo e': 0 busto e cappotto · 1 testa · 2 braccio · 3 gamba · 5 quello che portano in mano */
function gamba(s, k, { r = 1, tacco = 0 } = {}) {
  const X = k * .098; s.piu(S.c([k * .085, .95, 0], [X, .52, .008], .092 * r, .060 * r), .03, 3).piu(S.c([X, .52, .008], [X, .10, -.012], .058 * r, .040 * r), .015, 3).piu(S.e([X, .36, -.022], [.050 * r, .11, .052 * r]), .03, 3);
  s.piu(S.c([X, .055, -.035], [X + k * .012, .036, .135], .042, .034), .02, 3).piu(S.e([X, .030, -.045], [.036, .034 + tacco * .02, .036]), .01, 3);
}
function braccio(s, k, { sp = [.195, 1.44, -.015], go = [.262, 1.155, -.03], po = [.292, .885, .02], r = 1, dita = 1 } = {}) {
  const P = q => [k * q[0], q[1], q[2]], a = P(sp), g = P(go), m = P(po); s.piu(S.c(a, g, .066 * r, .050 * r), .035, 2).piu(S.c(g, m, .050 * r, .038 * r), .012, 2).piu(S.c([m[0], m[1] + .03, m[2] - .004], m, .044 * r, .043 * r), .008, 2);
  const d = [m[0] - g[0], m[1] - g[1], m[2] - g[2]], l = hypot(...d), u = d.map(v => v / l), Q = (t, x, z) => [m[0] + u[0] * t + k * x, m[1] + u[1] * t, m[2] + u[2] * t + z]; s.piu(S.e(Q(.055, 0, .004), [.021, .050, .036]), .012, 2);
  for (let i = 0; i < 4; i++) { const z = .028 - i * .0175, e = (.075 - abs(i - 1.3) * .010) * dita; s.piu(S.c(Q(.085, 0, z), Q(.085 + e * .55, -.004, z + .003), .0088, .0078), .006, 2).piu(S.c(Q(.085 + e * .55, -.004, z + .003), Q(.085 + e, -.014, z + .004), .0076, .0052), .002, 2); } s.piu(S.c(Q(.030, -.006, .032), Q(.095 * (.6 + dita * .4), -.014, .056), .0105, .0070), .008, 2);
}
/* la stoffa: pieghe che scendono e si allargano verso l'orlo */
const pieghe = (n, forza, alto, basso) => (x, y, z, d) => { if (abs(d) > .05) return 0; const a = Math.atan2(x, z), g = lim((alto - y) / (alto - basso), 0, 1); return -(sin(a * n + rum(x * 5, y * 3, z * 5) * 2.2) * forza * g * (abs(x) > .235 ? .15 : 1) + rum(x * 26, y * 14, z * 26) * .0045); };
/* 1 · l'uomo col cappello, il cappotto aperto e la valigia */
function uomo() {
  const s = scultura(); s.ao = .08; for (const k of [-1, 1]) gamba(s, k);
  s.piu(S.e([0, 1.02, -.01], [.150, .13, .105]), .03).piu(S.e([0, 1.24, -.015], [.165, .22, .108]), .06).piu(S.c([-.15, 1.445, -.02], [.15, 1.445, -.02], .066, .066), .05).piu(S.e([0, 1.36, -.045], [.16, .13, .085]), .04);
  s.piu(S.c([0, 1.02, -.015], [0, .62, -.045], .160, .205), .06); s.meno(S.c([0, .50, .20], [0, .98, .16], .060, .010), .03); s.meno(S.c([0, .42, -.26], [0, .78, -.24], .022, .004), .02);
  for (const k of [-1, 1]) { s.piu(S.c([k * .055, 1.50, .035], [k * .085, 1.20, .098], .032, .014), .015).piu(S.c([k * .075, 1.50, -.03], [k * .030, 1.545, .045], .034, .026), .02); braccio(s, k); }
  s.testa = 1; s.piu(S.c([0, 1.46, -.02], [0, 1.60, .012], .052, .050), .03, 1, .5).piu(S.e([0, 1.685, .018], [.072, .098, .090]), .02, 1).piu(S.e([0, 1.635, .058], [.045, .050, .048]), .03, 1).piu(S.c([0, 1.690, .100], [0, 1.655, .124], .010, .013), .012, 1);
  s.piu(S.e([0, 1.742, .010], [.152, .0125, .170], [.10, 0, .05]), .010, 1).piu(S.c([0, 1.755, .002], [0, 1.825, -.006], .088, .074), .012, 1); s.meno(S.e([0, 1.905, .0], [.020, .034, .085]), .03); s.testa = 0;
  { const m = [.300, .800, .024]; s.piu(S.c([m[0], .735, -.055], [m[0], .735, .100], .012, .012), .004, 5); for (const z of [-.055, .100]) s.piu(S.c([m[0], .735, z], [m[0], .690, z], .010, .010), .004, 5); for (let i = -4; i <= 4; i++) s.piu(S.c([m[0], .665, .022 + i * .056], [m[0], .435, .022 + i * .056], .056, .056), .018, 5); }
  s.pelle = pieghe(11, .016, 1.1, .55); s.taglio = (x, y, z) => abs(x) < .265 && y > .40 && y < .72 && !(abs(abs(x) - .098) < .062 && abs(z) < .10) ? .545 + .035 * rum(x * 9, 1, z * 9) - y : -1; return s;
}
/* 2 · la donna: i capelli lunghi, il vestito che si strappa sull'orlo */
function donna() {
  const s = scultura(); s.ao = .08; for (const k of [-1, 1]) gamba(s, k, { r: .80, tacco: 1 });
  s.piu(S.e([0, .98, -.02], [.158, .14, .118]), .03).piu(S.e([0, 1.17, -.005], [.112, .16, .082]), .06).piu(S.e([0, 1.34, -.005], [.135, .12, .090]), .05).piu(S.c([-.125, 1.435, -.015], [.125, 1.435, -.015], .044, .044), .04);
  s.piu(S.c([0, .98, -.02], [0, .46, -.035], .150, .215), .06); for (const k of [-1, 1]) braccio(s, k, { sp: [.165, 1.425, -.015], go: [.250, 1.150, -.045], po: [.288, .900, .005], r: .72, dita: 1.25 });
  s.testa = 1; s.piu(S.c([0, 1.44, -.015], [0, 1.60, .008], .040, .040), .03, 1, .5).piu(S.e([0, 1.680, .014], [.066, .095, .083]), .02, 1).piu(S.e([0, 1.625, .050], [.036, .044, .042]), .03, 1).piu(S.c([0, 1.685, .092], [0, 1.655, .112], .008, .010), .01, 1);
  s.piu(S.e([0, 1.705, -.020], [.088, .096, .094]), .02, 1); s.testa = .55; for (let i = -4; i <= 4; i++) { const a = i * .34; s.piu(S.c([sin(a) * .075, 1.70, -.030 - cos(a) * .055], [sin(a) * .125, 1.28 - .05 * cos(i * 2.3), -.030 - cos(a) * .105], .030, .008), .022, 1); } s.testa = 0;
  s.pelle = pieghe(13, .020, 1.0, .35); s.taglio = (x, y, z) => abs(x) < .28 && y < .62 && !(abs(abs(x) - .098) < .058 && abs(z) < .11 && y < .60) ? .375 + .10 * rum(x * 11, 2, z * 11) + .05 * rum(x * 34, 5, z * 34) - y : -1; return s;
}
/* 3 · il vecchio curvo, col bastone */
function vecchio() {
  const s = scultura(); s.ao = .08; for (const k of [-1, 1]) gamba(s, k, { r: .92 });
  s.piu(S.e([0, 1.00, -.03], [.150, .13, .115]), .03).piu(S.e([0, 1.19, .01], [.160, .20, .115], [.35, 0, 0]), .06).piu(S.e([0, 1.355, .035], [.165, .13, .125], [.6, 0, 0]), .06).piu(S.c([-.15, 1.355, .085], [.15, 1.355, .085], .060, .060), .05);
  s.piu(S.c([0, 1.00, -.03], [0, .60, -.03], .158, .200), .06); s.meno(S.c([0, .50, .20], [0, .94, .15], .050, .010), .03);
  braccio(s, -1, { sp: [.190, 1.345, .085], go: [.265, 1.075, .050], po: [.285, .825, .125] }); braccio(s, 1, { sp: [.190, 1.345, .085], go: [.285, 1.085, .080], po: [.275, .945, .280], dita: .5 });
  s.testa = 1; s.piu(S.c([0, 1.38, .09], [0, 1.475, .200], .050, .046), .03, 1, .5).piu(S.e([0, 1.545, .235], [.070, .090, .090], [.35, 0, 0]), .02, 1).piu(S.e([0, 1.485, .270], [.040, .044, .046], [.35, 0, 0]), .03, 1).piu(S.c([0, 1.535, .315], [0, 1.495, .330], .010, .014), .012, 1).piu(S.e([0, 1.592, .222], [.084, .042, .096], [.30, 0, 0]), .012, 1).piu(S.e([0, 1.585, .318], [.058, .008, .045], [.45, 0, 0]), .008, 1); s.testa = 0;
  s.piu(S.c([.276, .885, .300], [.268, .02, .385], .0125, .0105), .004, 5).piu(S.c([.276, .890, .355], [.276, .890, .235], .0150, .0140), .008, 5);
  s.pelle = pieghe(10, .015, 1.05, .5); s.taglio = (x, y, z) => abs(x) < .245 && y > .40 && y < .70 && !(abs(abs(x) - .098) < .062 && abs(z) < .10) ? .52 + .04 * rum(x * 9, 1, z * 9) - y : -1; return s;
}
/* 4 · la cappa: il cappuccio vuoto, la stoffa fino a terra, le mani troppo lunghe */
function cappa() {
  const s = scultura(); s.ao = .10; const px = [[.02, -.02, .270], [.45, -.03, .215], [.95, -.025, .165], [1.28, -.02, .172], [1.47, -.02, .120]]; for (let i = 0; i < 4; i++) s.piu(S.c([0, px[i][0], px[i][1]], [0, px[i + 1][0], px[i + 1][1]], px[i][2], px[i + 1][2]), .06);
  s.piu(S.c([-.14, 1.46, -.02], [.14, 1.46, -.02], .062, .062), .06); s.meno(S.c([0, .0, .30], [0, 1.0, .20], .050, .012), .05);
  for (const k of [-1, 1]) braccio(s, k, { sp: [.185, 1.455, -.015], go: [.268, 1.140, -.01], po: [.300, .820, .055], r: 1.12, dita: 2.3 });
  s.testa = 1; s.piu(S.c([0, 1.48, -.02], [0, 1.62, .0], .085, .095), .05, 1, .5).piu(S.e([0, 1.700, .004], [.112, .135, .135], [.18, 0, 0]), .03, 1).piu(S.c([0, 1.795, -.045], [0, 1.835, -.115], .055, .012), .05, 1); s.meno(S.e([0, 1.665, .125], [.070, .100, .105], [.10, 0, 0]), .018); s.testa = 0;
  s.pelle = pieghe(9, .030, 1.35, .1); s.taglio = (x, y, z) => abs(x) < .29 || y < .5 ? .055 + .055 * rum(x * 9, 3, z * 9) + .03 * rum(x * 30, 7, z * 30) - y : -1; return s;
}
/* LA MANO: quella del disegno del vortice (kaoss3d/opere/14). La sinistra di chi guarda: l'avambraccio sale dal basso a
   sinistra, pollice e indice pizzicano il filo a destra (in PIZZICO), le altre dita si aprono. x destra, y su, z verso chi guarda */
export const PIZZICO = [.352, -.222, .060];
function mano() {
  const s = scultura(); s.ao = .10; const W = [-.42, -.42], D = .7071, H = (d, e, z = 0) => [W[0] + D * d + D * e, W[1] + D * d - D * e, z];
  // l'avambraccio: due ossa, i tendini, il polso stretto
  s.piu(S.c(H(-2.1, -.02, -.06), H(-.85, .0, -.03), .235, .200), .05).piu(S.c(H(-.85, .0, -.03), H(-.03, .0, 0), .195, .112), .08).piu(S.c(H(-.5, -.085, -.03), H(-.02, -.085, -.015), .085, .066), .05).piu(S.e(H(-.075, -.125, -.02), [.050, .050, .050]), .04);
  for (const e of [-.03, .025, .07]) s.piu(S.c(H(-.75, e * .8, .125), H(.06, e, .068), .020, .015), .035);
  // il palmo, il monte del pollice, le nocche
  s.piu(S.e(H(.20, -.03, 0), [.300, .165, .092], [0, 0, D * 1.1107]), .05).piu(S.e(H(.34, -.03, .0), [.215, .185, .078], [0, 0, D * 1.1107]), .06).piu(S.e(H(.16, .125, .045), [.150, .090, .080], [0, 0, .62]), .06);
  const dito = (p, r, u = 1) => { for (let i = 0; i < 3; i++) { s.piu(S.c(p[i], p[i + 1], r[i], r[i + 1] * .94), .022).piu(S.e(p[i], [r[i] * 1.13, r[i] * 1.13, r[i] * 1.13]), .018); } const a = p[2], b = p[3], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map(k => (b[k] - a[k]) / l); s.piu(S.c([b[0] - d[0] * .030 - d[1] * r[3] * .55 * u, b[1] - d[1] * .030 + d[0] * r[3] * .55 * u, b[2] + r[3] * .15], [b[0] + d[0] * .060 - d[1] * r[3] * .35 * u, b[1] + d[1] * .060 + d[0] * r[3] * .35 * u, b[2]], r[3] * .62, r[3] * .16), .010, 2); };
  dito([H(.53, .150, .040), [.245, .030, .085], [.352, -.070, .080], [.362, -.186, .066]], [.060, .050, .042, .033]);                          // l'indice, piegato a uncino
  dito([H(.555, .035, .020), [.185, .225, .040], [.335, .368, .046], [.462, .440, .046]], [.062, .050, .041, .031]);
  dito([H(.535, -.085, -.005), [.020, .312, -.002], [.128, .488, .004], [.222, .586, .008]], [.058, .047, .038, .029]);
  dito([H(.480, -.195, -.030), [-.178, .300, -.036], [-.128, .440, -.034], [-.070, .535, -.032]], [.051, .040, .033, .025]);
  dito([H(.140, .165, .060), [.030, -.452, .095], [.215, -.372, .092], [.332, -.262, .070]], [.082, .058, .049, .037], -1);                          // il pollice
  s.meno(S.c(H(.42, .075, .115), H(.22, -.02, .125), .010, .006), .022); s.meno(S.c(H(.30, .115, .13), H(.10, .02, .125), .010, .006), .022);              // le pieghe del palmo
  s.pelle = (x, y, z, d) => abs(d) < .05 ? .0045 * rum(x * 17, y * 17, z * 17) + .0022 * rum(x * 48, y * 48, z * 48) : 0; return s;
}
/* LA LUMACA COL BERRETTO: il guscio rosso a spirale, il corpo verde scuro, la faccia da vecchio, la coppola di traverso */
const GUSCIO = [.262, -.135];   // y, z: il centro della spirale (lo sa anche creature.js)
function lumaca() {
  const s = scultura(); s.ao = .07;
  // il piede: largo, coi bordi che si arricciano; la coda si assottiglia
  s.piu(S.e([0, .045, -.05], [.135, .055, .40]), .03, 6).piu(S.c([0, .05, -.30], [0, .018, -.60], .070, .012), .06, 6).piu(S.e([0, .050, .24], [.115, .055, .17]), .06, 6);
  for (const k of [-1, 1]) for (let i = 0; i < 13; i++) { const z = -.40 + i * .062, w = .118 + .022 * sin(i * 1.9 + k) - max(0, abs(i - 6) - 3) * .017; s.piu(S.e([k * w, .020 + .010 * sin(i * 2.3), z], [.030, .016, .030]), .022, 6); }
  // il collo che si alza, la testa, le guance che cadono
  s.piu(S.c([0, .10, .14], [0, .24, .345], .105, .074), .09, 6, .35).piu(S.c([0, .22, .33], [0, .335, .425], .072, .068), .05, 6, .8); s.testa = 1;
  s.piu(S.e([0, .335, .445], [.066, .070, .074]), .04, 6).piu(S.e([0, .295, .495], [.046, .036, .040]), .025, 6);
  for (const k of [-1, 1]) { s.piu(S.e([k * .044, .290, .470], [.027, .042, .036], [.2, 0, k * .2]), .02, 6).piu(S.e([k * .030, .352, .497], [.022, .011, .016], [0, 0, k * -.35]), .014, 6); s.meno(S.e([k * .027, .337, .512], [.013, .009, .012]), .008); s.piu(S.e([k * .026, .337, .503], [.0085, .0085, .0085]), .001, 3); }
  s.piu(S.e([0, .325, .520], [.015, .020, .020]), .012, 6); s.meno(S.e([0, .280, .525], [.030, .0085, .030], [.25, 0, 0]), .006, 1); for (let i = 0; i < 5; i++) s.piu(S.c([(i - 2) * .0095, .289, .519 - abs(i - 2) * .003], [(i - 2) * .0095, .279, .521 - abs(i - 2) * .003], .0040, .0028), .001, 2);
  // la barba di carne, i tentacoli corti, i peduncoli lunghi con gli occhi in cima
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .017; s.piu(S.c([a, .264, .492 - abs(i - 3) * .006], [a * 1.5, .195 + .016 * (i % 3), .498 - abs(i - 3) * .010], .0088, .0030), .008, 6); }
  for (const k of [-1, 1]) { s.piu(S.c([k * .040, .300, .505], [k * .066, .272, .575], .011, .007), .010, 6).piu(S.c([k * .046, .375, .435], [k * .088, .485, .462], .017, .0115), .016, 6).piu(S.c([k * .088, .485, .462], [k * .118, .590, .515], .0115, .0095), .006, 6).piu(S.e([k * .119, .598, .519], [.0195, .0195, .0195]), .006, 6).piu(S.e([k * .121, .601, .530], [.0140, .0140, .0140]), .001, 3); }
  // la coppola: la cupola schiacciata, il bordo, la visiera, il bottone
  { const g = [.16, 0, .20], c = [.006, .408, .430]; s.piu(S.e(c, [.084, .029, .090], g), .004, 8).piu(S.e([c[0] - .010, c[1] + .010, c[2] - .012], [.070, .031, .070], g), .02, 8).piu(S.e([c[0] + .004, c[1] - .020, c[2] + .084], [.056, .0085, .044], [.38, 0, .16]), .010, 8).piu(S.e([c[0] - .010, c[1] + .043, c[2] - .014], [.0085, .006, .0085]), .003, 8); for (let i = 0; i < 6; i++) { const a = i * 1.047; s.meno(S.c([c[0] - .010, c[1] + .046, c[2] - .012], [c[0] + cos(a) * .080, c[1] + .010, c[2] + sin(a) * .086], .0030), .006); } }
  s.testa = 0;
  // il guscio nasce dalla schiena: l'ultimo giro passa sopra, scende davanti e finisce dentro il mantello, che gli risale attorno
  { const G = 2.6 * 2 * PI, N = 80, c = GUSCIO, r1 = .222; let a0 = null; for (let i = 0; i <= N; i++) { const t = i / N, a = t * G, r = r1 * Math.exp((a - G) * .176), q = r * .575, an = a - G + 2.05, P = [.080 * (1 - t * t), c[0] + cos(an) * r * .97, c[1] + sin(an) * r]; if (a0) s.piu(S.c(a0[0], P, a0[1], q + .008), .008, 7); a0 = [P, q + .008]; }
    s.piu(S.e([.0, c[0], c[1]], [.080, .115, .115]), .03, 7);
    // il mantello: la carne che esce dalla bocca del guscio e lo tiene, con l'orlo spesso
    s.piu(S.c([0, .120, .020], [0, .150, .165], .128, .100), .075, 6).piu(S.e([0, .085, -.150], [.128, .070, .235]), .055, 6).piu(S.e([0, .070, -.330], [.088, .050, .130]), .06, 6);
    for (let i = 0; i <= 12; i++) { const a = -1.75 + i * .2917, y = .152 + cos(a) * .118, x = sin(a) * .122, z = .092 - cos(a) * .040; s.piu(S.e([x, y, z], [.026, .026, .030]), .030, 6); } }
  s.pelle = (x, y, z, d) => { if (abs(d) > .03) return 0; const sg = hypot(y - GUSCIO[0], z - GUSCIO[1]); if (y > .17 && z < .06 && sg < .34) { const a = Math.atan2(z - GUSCIO[1], y - GUSCIO[0]); return .0030 * sin(a * 46 + rum(x * 20, y * 20, z * 20) * 2) * lim(sg * 7, 0, 1) + .0022 * rum(x * 70, y * 70, z * 70); } if (y > .392 && abs(x) < .1) return .0010 * rum(x * 260, y * 260, z * 260); const c = rum(x * 95, y * 60, z * 60); return .0032 * abs(c) + .0018 * rum(x * 190, y * 120, z * 190); }; return s;
}

const LAVORI = { coniglio: [coniglio, .0042, 9000], coniglio0: [coniglio, .0062, 2200, .03], lumaca: [lumaca, .0050, 12000], lumaca0: [lumaca, .0085, 2600, .03], uomo: [uomo, .0085, 6500], uomo0: [uomo, .012, 1500, .04], donna: [donna, .0085, 6000], donna0: [donna, .012, 1500, .04], vecchio: [vecchio, .0085, 6500], vecchio0: [vecchio, .012, 1500, .04], cappa: [cappa, .0095, 5000], cappa0: [cappa, .013, 1300, .04], mano: [mano, .0085, 16000], mano0: [mano, .012, 6000, .03] };
await bottega(LAVORI, import.meta.url, 'creature.bin');
