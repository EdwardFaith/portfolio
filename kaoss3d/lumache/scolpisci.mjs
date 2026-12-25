/* =========================================================
   LE LUMACHE, SCOLPITE — quella piccola delle stanze e quella
   della reception. Guscio e corpo sono UNA pelle sola: il guscio
   nasce dalla schiena e la carne gli risale attorno, senza giunture.
   Guardano +x. Si rifanno a mano, quando si cambia una forma:

     node kaoss3d/lumache/scolpisci.mjs <cartella con meshoptimizer> [piccola,grande]

   e scrive kaoss3d/lumache/lumache.bin (lo legge ../lumache.js).
   Materie: 1 bocca · 2 denti · 3 occhio · 6 carne · 7 guscio
   ========================================================= */
import { S, scultura, bottega, rum, sin, cos, abs, max, hypot, PI } from '../scultore.mjs';
const { exp } = Math;

/* il guscio: un tubo che si avvolge. L'ultimo giro passa sopra e scende davanti, dove c'e' la bocca.
   c = centro, r1 = raggio del giro, k = quanto cresce, fe = l'angolo dove finisce. Gli stessi numeri stanno in ../lumache.js, che ci dipinge le fasce */
function guscio(s, { c, r1, k, fe, giri, alto, n }, m = 7) {
  const G = giri * 2 * PI; let prima = null;
  for (let i = 0; i <= n; i++) { const a = i / n * G, r = r1 * exp((a - G) * k), f = fe + (G - a), t = i / n, bocca = max(0, (t - .965) / .035), q = r * .575 * (1 + .07 * bocca * bocca), P = [c[0] + cos(f) * r, c[1] + sin(f) * r, alto * (1 - t * t)]; if (prima) s.piu(S.c(prima[0], P, prima[1], q), r1 * .018, m); prima = [P, q]; }
  s.piu(S.e([c[0], c[1], 0], [r1 * .40, r1 * .40, r1 * .22]), r1 * .05, m);
  return prima;   // la bocca del guscio: dove sta e quanto e' larga
}
const PIC = { c: [-.10, .425], r1: .268, k: .172, fe: -.42, giri: 2.7, alto: .105, n: 100 }, GRA = { c: [.05, .945], r1: .525, k: .172, fe: -.46, giri: 2.9, alto: .20, n: 130 };

function piccola() {
  const s = scultura(); s.ao = .10;
  s.piu(S.e([.02, .045, 0], [.60, .050, .165]), .03, 6).piu(S.c([-.42, .055, 0], [-.93, .016, 0], .085, .012), .08, 6);
  for (const k of [-1, 1]) for (let i = 0; i < 13; i++) { const x = -.50 + i * .088, w = .150 + .010 * sin(i * 1.9 + k) - max(0, abs(i - 6) - 3) * .022; s.piu(S.e([x, .022, k * w], [.050, .018, .034]), .035, 6); }
  s.piu(S.c([.22, .12, 0], [.60, .20, 0], .125, .100), .10, 6).piu(S.c([.56, .19, 0], [.76, .30, 0], .095, .078), .06, 6, .7); s.testa = 1;
  s.piu(S.e([.80, .315, 0], [.090, .080, .082]), .05, 6).piu(S.e([.865, .275, 0], [.050, .045, .060]), .03, 6);
  for (const k of [-1, 1]) { s.piu(S.c([.88, .27, k * .045], [.965, .235, k * .075], .016, .009), .02, 6).piu(S.c([.80, .37, k * .045], [.855, .56, k * .095], .026, .017), .025, 6).piu(S.c([.855, .56, k * .095], [.930, .735, k * .135], .017, .014), .01, 6).piu(S.e([.932, .742, k * .136], [.029, .029, .029]), .008, 6).piu(S.e([.944, .750, k * .139], [.0215, .0215, .0215]), .001, 3); }
  s.meno(S.e([.915, .262, 0], [.020, .007, .034]), .008, 1); s.testa = 0;
  const [B, q] = guscio(s, PIC);
  // il mantello: la carne esce dalla bocca del guscio e lo tiene
  s.piu(S.c([-.34, .115, 0], [.24, .165, 0], .118, .150), .085, 6).piu(S.e([.17, .235, 0], [.165, .095, .150]), .07, 6);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; s.piu(S.e([B[0] + cos(a) * q * .98, B[1] - q * .62 + cos(a) * .035, sin(a) * q * .98], [.034, .030, .034]), .040, 6); }
  s.pelle = (x, y, z, d) => abs(d) > .05 ? 0 : hypot(x - PIC.c[0], y - PIC.c[1]) < .43 && y > .24 ? .0035 * sin(Math.atan2(y - PIC.c[1], x - PIC.c[0]) * 44 + rum(x * 9, y * 9, z * 9) * 2) : .0065 * abs(rum(x * 34, y * 26, z * 34)) + .003 * rum(x * 70, y * 60, z * 70);
  return s;
}
function grande() {
  const s = scultura(); s.ao = .16;
  // il piede: largo, si spande sul banco, l'orlo increspato
  s.piu(S.e([.05, .075, 0], [.92, .085, .36]), .05, 6).piu(S.c([-.62, .10, 0], [-1.18, .028, .03], .150, .020), .12, 6);
  for (const k of [-1, 1]) for (let i = 0; i < 21; i++) { const x = -.80 + i * .083, w = .335 + .020 * sin(i * 1.7 + k * 2) - max(0, abs(i - 10) - 5) * .032; s.piu(S.e([x, .030 + .010 * sin(i * 2.6), k * w], [.052, .026, .056]), .05, 6); }
  // il collo che si alza, si assottiglia, e la testa larga che pende in avanti
  const collo = [[.50, .28, 0], [.84, .46, 0], [1.05, .80, 0], [1.10, 1.20, .02], [1.07, 1.58, .05], [1.08, 1.88, .07]], rag = [.315, .300, .245, .195, .165, .165];
  for (let i = 0; i < 5; i++) s.piu(S.c(collo[i], collo[i + 1], rag[i], rag[i + 1]), .17, 6);
  for (let i = 0; i < 7; i++) { const t = i / 6, y = 1.02 + t * .72; s.piu(S.e([1.075 + .03 * cos(t * 3), y, .02 + t * .04], [.205 - t * .035, .020, .212 - t * .038], [0, 0, -.16 + t * .30]), .055, 6); }   // le pieghe del collo
  s.testa = 1; s.piu(S.e([1.15, 2.03, .07], [.265, .185, .225], [0, 0, -.18]), .12, 6).piu(S.e([1.345, 1.955, .07], [.150, .112, .180], [0, 0, -.10]), .07, 6);
  for (const k of [-1, 1]) {
    const z = .07 + k * .115; s.piu(S.e([1.375, 1.870, z], [.105, .095, .082], [0, 0, .25]), .045, 6).piu(S.e([1.20, 1.975, .07 + k * .185], [.150, .095, .075], [0, 0, -.2]), .06, 6);   // le guance
    s.piu(S.c([1.20, 2.13, .07 + k * .105], [1.225, 2.215, .07 + k * .115], .070, .056), .05, 6).piu(S.c([1.42, 1.985, .07 + k * .125], [1.585, 1.935, .07 + k * .205], .040, .017), .035, 6);   // le radici delle antenne, e quelle corte
  }
  s.meno(S.e([1.480, 1.915, .07], [.095, .024, .122], [0, 0, -.10]), .020, 1); for (let i = 0; i < 11; i++) { const z = .07 + (i - 5) * .0205, l = abs(i - 5) * .0052; s.piu(S.c([1.462 - l, 1.944, z], [1.468 - l, 1.912 - .006 * (i % 2), z], .0100, .0062), .002, 2); }
  for (let i = 0; i < 7; i++) { const l = (i - 3) * .046; s.piu(S.c([1.375 - abs(l) * .6, 1.815, .07 + l], [1.372 - abs(l) * .7, 1.690 + .030 * (i % 3), .07 + l * 1.25], .0230, .0075), .026, 6); }   // la barba di carne
  s.testa = 0;
  const [B, q] = guscio(s, GRA);
  // il corpo riempie la bocca del guscio e gli risale attorno: un collare spesso, che gli cola sui fianchi
  s.piu(S.c([-.55, .215, 0], [.30, .285, 0], .205, .275), .15, 6).piu(S.e([.60, .47, 0], [.330, .200, .300]), .13, 6);
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; s.piu(S.e([B[0] + .02 + cos(a) * q * 1.02, B[1] - q * .55 + cos(a) * .10 + .018 * sin(i * 2.3), sin(a) * q * 1.02], [.060, .052 + .014 * sin(i * 1.7), .060]), .070, 6); }
  for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const x = -.42 + i * .12; s.piu(S.c([x, .36 + .04 * sin(i * 2.1 + k), k * .225], [x - .02, .20, k * .280], .040, .060), .10, 6); }
  s.pelle = (x, y, z, d) => {
    if (abs(d) > .08) return 0; const r = hypot(x - GRA.c[0], y - GRA.c[1]);
    if (r < .84 && y > .50 && x < .84) return .0045 * sin(Math.atan2(y - GRA.c[1], x - GRA.c[0]) * 62 + rum(x * 5, y * 5, z * 5) * 2.4) + .0030 * rum(x * 26, y * 26, z * 26);
    const c = rum(x * 21, y * 15, z * 21); return .0060 * abs(c) + .0022 * rum(x * 52, y * 40, z * 52);
  };
  return s;
}
await bottega({ piccola: [piccola, .0105, 3400, .03], grande: [grande, .0125, 20000], grande0: [grande, .020, 6500, .02] }, import.meta.url, 'lumache.bin');
