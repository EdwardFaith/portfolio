/* =========================================================
   IL FANCIULLO, SCOLPITO — una sagoma di bambino in camicia da
   notte, china su un coniglio bianco che tiene in mano (il disegno
   opere/grande/13). Tre pezzi: il corpo, la testa (gira da sola),
   il coniglio. Guardano +z, misure vere in metri. Si rifa' a mano:

     node kaoss3d/stanze/scolpisci-fanciullo.mjs <cartella con meshoptimizer> [corpo,testa,coniglio]

   e scrive kaoss3d/stanze/fanciullo.bin (lo legge rovina.js).
   Materie: 1 stoffa · 2 capelli · 3 occhio · 4 dentro le orecchie · 6 pelle
   ========================================================= */
import { S, scultura, bottega, rum, sin, cos, abs, max, PI } from '../scultore.mjs';

function corpo() {
  const s = scultura(); s.ao = .06;
  for (const k of [-1, 1]) {
    s.piu(S.e([k * .062, .026, .040], [.034, .024, .078], [0, k * .22, 0]), .02, 6).piu(S.c([k * .060, .055, .000], [k * .066, .24, .010], .024, .034), .03, 6).piu(S.c([k * .066, .24, .010], [k * .062, .44, .000], .031, .045), .03, 6);
    for (let i = 0; i < 5; i++) s.piu(S.e([k * (.062 + .010 + k * 0) + (i - 2) * .0125, .014, .112 - abs(i - 1.5) * .006], [.0075, .009, .013]), .006, 6);
  }
  // la camicia da notte: si allarga, l'orlo a onde, le pieghe che scendono
  s.piu(S.c([0, .43, -.004], [0, .80, .000], .128, .092), .05, 1).piu(S.c([0, .76, .000], [0, .905, .012], .096, .082), .05, 1).piu(S.c([-.088, .915, .008], [.088, .915, .008], .046, .046), .05, 1);
  for (let i = 0; i < 17; i++) { const a = i / 17 * 2 * PI, r = .132 + .012 * sin(i * 2.4), y = .345 + .018 * sin(i * 1.7); s.piu(S.c([cos(a) * r, y, sin(a) * r * .86], [cos(a) * .088, .70, sin(a) * .076], .021, .012), .022, 1); }
  s.meno(S.e([0, .315, 0], [.120, .070, .100]), .02); for (const k of [-1, 1]) s.piu(S.c([k * .066, .22, .010], [k * .060, .50, .000], .032, .050), .012, 6);
  s.piu(S.c([0, .925, .012], [0, 1.03, .030], .033, .031), .025, 6).piu(S.e([0, .945, .012], [.062, .018, .055]), .012, 1);
  // le braccia avanti, le mani a coppa
  for (const k of [-1, 1]) {
    s.piu(S.c([k * .112, .915, .006], [k * .150, .765, .055], .041, .037), .03, 1).piu(S.c([k * .150, .765, .055], [k * .108, .748, .150], .038, .040), .02, 1);
    s.piu(S.c([k * .125, .752, .120], [k * .050, .742, .238], .023, .018), .02, 6).piu(S.e([k * .036, .738, .268], [.030, .013, .040], [0, k * -.45, k * .22]), .014, 6);
    for (let i = 0; i < 4; i++) { const x = k * (.052 - i * .0135), z = .296 + (i === 1 || i === 2 ? .010 : 0); s.piu(S.c([x, .738, z - .010], [x - k * .005, .744, z + .022], .0078, .0068), .006, 6).piu(S.c([x - k * .005, .744, z + .022], [x - k * .008, .762, z + .034], .0066, .0052), .004, 6); }
    s.piu(S.c([k * .060, .745, .252], [k * .070, .770, .285], .0085, .0065), .007, 6);
  }
  s.pelle = (x, y, z, d) => abs(d) > .03 ? 0 : y > .34 && y < .92 && z < .13 ? .0032 * sin(Math.atan2(z, x) * 23 + rum(x * 14, y * 5, z * 14) * 5) * max(0, 1 - (y - .34) * 1.5) : 0;
  return s;
}
/* la testa: l'origine e' in cima al collo */
function testa() {
  const s = scultura(); s.ao = .05;
  s.piu(S.c([0, -.030, -.004], [0, .040, .010], .030, .034), .02, 6).piu(S.e([0, .135, .012], [.092, .104, .104]), .02, 6).piu(S.e([0, .062, .046], [.060, .054, .064]), .05, 6);
  s.piu(S.e([0, .034, .086], [.022, .014, .018]), .02, 6).piu(S.c([0, .108, .108], [0, .084, .126], .010, .013), .014, 6).piu(S.e([0, .058, .106], [.022, .010, .010]), .012, 6);
  for (const k of [-1, 1]) s.piu(S.e([k * .048, .070, .070], [.030, .026, .030]), .03, 6).piu(S.e([k * .094, .092, .002], [.012, .028, .020], [0, k * .4, k * -.15]), .010, 6).meno(S.e([k * .036, .108, .108], [.020, .013, .016]), .012);
  // i capelli: ciocche storte che partono dalla cima, la frangia, la nuca lunga
  s.piu(S.e([0, .160, -.010], [.101, .096, .106]), .012, 2);
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, q = .22 + .78 * ((i * .618) % 1), dav = max(0, sin(a)), x0 = cos(a) * .060 * q, z0 = sin(a) * .066 * q - .010, r = .104 + .010 * sin(i * 3.1), x1 = cos(a + .5) * r, z1 = sin(a + .5) * r * 1.02 - .010, y1 = .150 - .085 * q + dav * .034 + .020 * sin(i * 1.9); s.piu(S.c([x0, .238 - .02 * q, z0], [x1, y1, z1], .020, .0065), .010, 2); }
  for (let i = 0; i < 9; i++) { const a = i * 2.39996 + .6, x = cos(a), z = sin(a); s.piu(S.c([x * .012, .240, z * .012 - .028], [x * .070, .238 + .008 * sin(i * 2.2), z * .066 - .030], .020, .011), .016, 2); }
  for (let i = 0; i < 9; i++) { const x = (i - 4) * .021; s.piu(S.c([x * .9, .15, -.072 + abs(x) * .25], [x * .86 + .006 * sin(i * 2), .040 + .016 * sin(i * 2.7), -.062 + abs(x) * .30 - .010 * (i % 2)], .020, .005), .014, 2); }
  return s;
}
/* il coniglio bianco: accucciato nella mano, le orecchie indietro */
function coniglio() {
  const s = scultura(); s.ao = .022;
  s.piu(S.e([0, .044, -.030], [.040, .044, .058]), .02, 6).piu(S.e([0, .050, .012], [.032, .038, .040]), .02, 6);
  for (const k of [-1, 1]) s.piu(S.e([k * .030, .034, -.044], [.018, .030, .034]), .012, 6).piu(S.e([k * .032, .008, -.022], [.011, .008, .032]), .008, 6).piu(S.c([k * .016, .036, .034], [k * .015, .006, .050], .011, .0075), .008, 6);
  s.piu(S.e([0, .040, -.092], [.015, .015, .014]), .008, 6);
  s.piu(S.e([0, .090, .046], [.027, .027, .032]), .018, 6).piu(S.e([0, .082, .074], [.017, .015, .018]), .014, 6);
  for (const k of [-1, 1]) {
    s.piu(S.e([k * .010, .078, .083], [.009, .008, .009]), .006, 6).piu(S.e([k * .0225, .096, .056], [.0050, .0058, .0062]), .0015, 3);
    s.piu(S.c([k * .012, .108, .034], [k * .024, .152, .006], .0085, .0125), .008, 6).piu(S.c([k * .024, .152, .006], [k * .032, .186, -.024], .0125, .0040), .006, 6).meno(S.c([k * .024, .124, .032], [k * .037, .178, -.006], .0030, .0062), .004, 4);
  }
  s.pelle = (x, y, z, d) => abs(d) > .02 ? 0 : .0013 * rum(x * 210, y * 160, z * 120);
  return s;
}
await bottega({ corpo: [corpo, .0068, 5200, .012], testa: [testa, .0052, 4200, .012], coniglio: [coniglio, .0026, 3000, .012] }, import.meta.url, 'fanciullo.bin');
