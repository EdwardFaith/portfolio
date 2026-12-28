/* =========================================================
   LO SCULTORE DEI RATTI del Fanciullo.

     node kaoss3d/stanze/scolpisci-ratti.mjs <cartella con meshoptimizer>

   scrive kaoss3d/stanze/ratti.bin (lo legge corpi.js, insieme a bestie.bin). Le materie sono quelle di scolpisci.mjs:
   3 occhio nero · 5 artiglio · 6 pelo · 7 pelle rosa · 10 denti · 11 bocca.
   ========================================================= */
import { S, scultura, bottega, rum, sin, cos, abs, min, max, PI, lim } from '../scultore.mjs';
const due = f => { for (const k of [-1, 1]) f(k); };

/* ---- IL RATTO: magro, la schiena a gobba, il muso lungo coi denti fuori ---- */
function ratto() {
  const s = scultura(); s.ao = .10;
  s.piu(S.e([0, .02, -.26], [.205, .215, .330]), .02, 6).piu(S.e([0, .085, -.12], [.150, .185, .260], [.2, 0, 0]), .10, 6).piu(S.e([0, .01, .16], [.150, .165, .200]), .12, 6);
  s.piu(S.c([0, .05, .22], [0, .06, .46], .130, .105), .06, 6).piu(S.e([0, .055, .46], [.108, .104, .130]), .04, 6).piu(S.c([0, .040, .54], [0, .000, .745], .078, .034), .05, 6);
  for (let i = 0; i < 5; i++) due(k => s.meno(S.c([k * .165, .11, .10 - i * .055], [k * .125, -.10, .13 - i * .055], .010), .020));                      // le costole
  due(k => {
    s.piu(S.e([k * .125, -.030, -.36], [.085, .135, .140], [.3, 0, 0]), .05, 6).piu(S.e([k * .100, -.040, .190], [.055, .095, .075]), .04, 6);
    s.piu(S.e([k * .098, .175, .400], [.074, .092, .020], [-.35, k * .55, k * -.45]), .012, 7).meno(S.e([k * .102, .180, .420], [.052, .068, .018], [-.35, k * .55, k * -.45]), .010, 7);
    s.meno(S.e([k * .078, .092, .535], [.030, .028, .030]), .012).piu(S.e([k * .074, .092, .528], [.030, .030, .030]), .002, 3);
    s.piu(S.c([k * .016, -.030, .728], [k * .013, -.100, .736], .012, .006), .003, 10).piu(S.c([k * .013, -.062, .690], [k * .012, -.018, .712], .010, .006), .003, 10);
  });
  s.piu(S.e([0, .008, .762], [.024, .020, .018]), .008, 7); s.meno(S.c([0, -.028, .72], [0, -.034, .60], .018, .012), .012, 11).piu(S.c([0, -.052, .56], [0, -.060, .690], .036, .015), .02, 6);
  s.piu(S.c([0, .0, -.54], [0, -.02, -.66], .070, .040), .05, 7);
  s.pelle = (x, y, z, d) => abs(d) < .05 ? .0065 * rum(x * 22, y * 16, z * 18) + .0035 * rum(x * 52, y * 36, z * 44) : 0; return s;
}
function tcoscia() { const s = scultura(); s.ao = .08; s.piu(S.c([0, 0, .02], [0, .0, .55], .160, .135), .02, 6).piu(S.c([0, 0, .5], [0, 0, .98], .125, .075), .04, 6); s.pelle = (x, y, z, d) => abs(d) < .03 ? .010 * rum(x * 20, y * 20, z * 8) : 0; return s; }
function tgamba() { const s = scultura(); s.ao = .07; s.piu(S.c([0, 0, .02], [0, .01, .5], .085, .058), .02, 6).piu(S.c([0, .01, .5], [0, 0, .98], .055, .042), .03, 7); return s; }
function tpiede() { const s = scultura(); s.ao = .06; s.piu(S.c([0, 0, .0], [0, 0, .55], .050, .062), .02, 7); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .052; s.piu(S.c([x * .6, 0, .55], [x * 1.7, .010, .84], .030, .024), .012, 7).piu(S.c([x * 1.7, .010, .84], [x * 1.9, -.020, 1.0], .018, .004), .008, 5); } return s; }
function tcoda() { const s = scultura(); s.ao = .05; s.piu(S.c([0, 0, -.06], [0, 0, 1.06], .034, .030), .01, 7); for (let i = 0; i < 7; i++) s.meno(S.c([-.06, .034, i / 6.5], [.06, .034, i / 6.5], .007), .010); return s; }

await bottega({
  ratto: [ratto, .0088, 3600, .008], ratto0: [ratto, .0115, 1900, .015], tcoscia: [tcoscia, .018, 220, .03], tgamba: [tgamba, .013, 180, .03], tpiede: [tpiede, .012, 320, .03], tcoda: [tcoda, .010, 160, .03]
}, import.meta.url, 'ratti.bin');
