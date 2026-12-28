/* =========================================================
   LE MANI SULLE ARMI — in tutto il sito le mani sono le stesse: nere, una sfera e cinque dita (stanze/braccia.js).
   Stanno girate un poco in dentro: cosi' da dietro si vedono le dita attorno al manico, non solo la sfera. Qui si dice solo DOVE stringono: ogni arma ha i suoi due segnaposto, e un paio di braccia
   solo per tutte le armi va a mettersi sui segnaposto di quella che hai in mano.
     manoArma(padre, x,y,z, tipo, lato, opz)   tipo: 'grilletto' | 'stretta' | 'appoggio' (sotto la canna)
     manoPistola(padre, x,y,z, 'destra' | 'sinistra')   le due mani sulla pistola
   Torna un segnaposto: si puo' spostare e girare (la ricarica lo fa), e ha
     userData.segui(lente)  da chiamare a ogni fotogramma, dopo aver mosso l'arma
     userData.premi(t)      l'indice tira il grilletto
   Le mani di prima stanno in cestino/mani-vecchie (scolpite chiuse) e cestino/mani-fasciate (con la manica).
   ========================================================= */
import * as T from 'three';
import { creaBraccio, materiaPelle, forteP, verso, PIATTE } from './stanze/braccia.js?v=4';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const GRILLETTO = [0, .039, -.056];   // dove sta il grilletto, visto dal centro dell'impugnatura
/* p: il centro del pugno · a: verso il pollice · f: verso le nocche · m: le dita (stanze/braccia.js) */
const PRESE = {
  grilletto: { p: V(.002, -.020, .004), a: V(0, 1, 0), f: V(-.52, .05, -.86), m: 'grilletto' },
  stretta: { p: V(0, -.004, 0), a: V(0, 1, 0), f: V(-.62, .10, -.78), m: 'manico' },
  appoggio: { p: V(0, -.006, 0), a: V(0, .04, -1), f: V(.80, .60, -.06), m: 'sotto' },
  destra: { p: V(.002, -.024, .010), a: V(0, .970, -.243), f: V(-.62, -.10, -.78), m: 'grilletto' },
  sinistra: { p: V(-.010, -.050, -.016), a: V(-.10, .960, -.260), f: V(.95, -.05, -.30), m: 'coppa' }
};
const PAIA = new WeakMap(), M = new T.Matrix4(), S = new T.Matrix4().makeScale(-1, 1, 1), I = new T.Matrix4(), p = V(), a = V(), f = V(), q = new T.Quaternion(), d = new Float32Array(21);

function segui(g, lente) {
  g.updateMatrix(); M.copy(g.matrix); let o = g.parent, vm = g; for (; o && o !== lente; o = o.parent) { o.updateMatrix(); M.premultiply(o.matrix); vm = o; } if (!o) return;
  let P = PAIA.get(vm); if (!P) { P = {}; for (const [k, l] of [['D', 1], ['S', -1]]) { P[k] = creaBraccio(l); vm.add(P[k].g); } PAIA.set(vm, P); }
  const u = g.userData, k = u.sinistra ? 'S' : 'D', b = P[k]; if (!(b.g.visible = g.visible)) return; forteP.value = 2.8;   // il museo e' buio: il filo di luce sul bordo si vede un po' di piu'
  /* le braccia stanno dentro il gruppo dell'arma (se si nasconde, si nascondono), ma si calcolano davanti agli occhi: si disfa il giro dell'arma */
  b.g.matrixAutoUpdate = false; b.g.matrix.copy(I.copy(vm.matrix).invert()); if (u.sinistra) b.g.matrix.multiply(S); b.g.matrixWorldNeedsUpdate = true;
  const R = u.presa; p.copy(R.p).applyMatrix4(M); a.copy(R.a).transformDirection(M); f.copy(R.f).transformDirection(M); if (u.sinistra) { p.x *= -1; a.x *= -1; f.x *= -1; }
  d.set(PIATTE[R.m]); if (u.grosso) for (let i = 0; i < 16; i += 4) { d[i] -= u.grosso * .5; d[i + 1] -= u.grosso; } if (u.t) { d[1] += .30 * u.t; d[2] += .15 * u.t; } b.aggiorna(p, verso(a, f, q), d);
}
function segnaposto(parent, x, y, z, presa, sinistra, grosso = 0) {
  const g = new T.Group(); g.position.set(x, y, z); g.name = 'impugnatura in prima persona'; parent.add(g);
  Object.assign(g.userData, { presa, sinistra, grosso, t: 0, premi: t => { g.userData.t = t; }, segui: lente => segui(g, lente) }); return g;
}
export const manoPistola = (parent, x, y, z, parte) => segnaposto(parent, x, y, z, PRESE[parte], parte === 'sinistra');
/* opz.rx: mezza larghezza del manico. Piu' e' grosso, meno si chiudono le dita */
export const manoArma = (parent, x, y, z, tipo, lato = 1, opz = {}) => segnaposto(parent, x, y, z, PRESE[tipo], tipo === 'appoggio' ? lato > 0 : lato < 0, Math.max(0, ((opz.rx ?? .018) - .018) * 16));
export const pelleGuanto = materiaPelle;
