/* =========================================================
   NOTTE 04 · LA GENTE
   Tutti (margherite, guardie, passanti, droni, torrette, il gigante)
   usano un materiale solo: le ossa le muove la scheda video, qui si
   scrivono solo pochi numeri a testa. Cinquanta persone sono tre
   disegni, non settecento.
   Per ogni corpo:  aP  x y z verso · aQ  fase del passo, quanto corre,
   attacco (0-1), caduta (0-1) · aT  scala, lampo del colpo, testa
   (1 c'e', 0 no), seme · aK  colore proprio + luce · aB  (solo i
   civili) quanto balla, quanto e' seduto, quanto e' gia' margherita
   ========================================================= */
import * as T from 'three';

/* ---- un sacco di pezzi con l'osso scritto sul vertice ---- */
function corpo() {
  const p = [], n = [], c = [], o = [], idx = [];
  const add = (geo, m, col, osso, em = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, b = p.length / 3;
    for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push((col[0] / 255) ** 2, (col[1] / 255) ** 2, (col[2] / 255) ** 2, em); o.push(osso); idx.push(b + i); }
  };
  const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
  return {
    box: (x, y, z, w, h, d, col, osso, em, r = [0, 0, 0]) => add(new T.BoxGeometry(w, h, d), M(x, y, z, ...r), col, osso, em),
    sfera: (x, y, z, r, col, osso, em, s = [1, 1, 1], q = 8) => add(new T.SphereGeometry(r, q, Math.max(4, q - 2)), M(x, y, z, 0, 0, 0, ...s), col, osso, em),
    tubo: (x, y, z, r1, r2, h, col, osso, em, q = 7, r = [0, 0, 0]) => add(new T.CylinderGeometry(r1, r2, h, q), M(x, y, z, ...r), col, osso, em),
    geo(g, m, col, osso, em) { add(g, m, col, osso, em); }, M,
    fine() { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new T.Float32BufferAttribute(c, 4)); G.setAttribute('aO', new T.Float32BufferAttribute(o, 1)); return G; }
  };
}
/* ossa: 13 il fiore dei civili (cresce) · 14 la testa dei civili (sparisce) · 0 busto · 1 testa · 2/3 braccio sx/dx · 4/5 avambraccio · 6/7 coscia · 8/9 stinco · 10 cosa in mano (dx) · 11 niente ossa · 12 petali */
const NERO = [30, 30, 34], PELLE = [38, 37, 42];
export function fMargherita(hi) {
  const B = corpo(), q = hi ? 9 : 6;
  B.sfera(0, .98, 0, .16, PELLE, 0, 0, [1.1, .85, .85], q); B.tubo(0, 1.24, 0, .2, .13, .5, PELLE, 0, 0, q); B.sfera(0, 1.46, 0, .2, PELLE, 0, 0, [1.05, .5, .75], q);
  for (const k of [-1, 1]) {
    const a = k < 0 ? 0 : 1; B.tubo(k * .25, 1.27, 0, .058, .048, .4, PELLE, 2 + a, 0, 6); B.tubo(k * .25, .92, 0, .046, .036, .38, PELLE, 4 + a, 0, 6); for (let i = 0; i < 3; i++) B.tubo(k * .25 + (i - 1) * .03, .66, 0, .004, .013, .17, [70, 66, 62], 4 + a, 0, 4);
    B.tubo(k * .095, .72, 0, .085, .066, .46, PELLE, 6 + a, 0, 6); B.tubo(k * .095, .27, 0, .06, .044, .46, PELLE, 8 + a, 0, 6); B.box(k * .095, .04, .05, .1, .08, .25, NERO, 8 + a, 0);
  }
  B.tubo(0, 1.6, 0, .022, .038, .26, [44, 70, 36], 1, 0, 6); B.geo(new T.SphereGeometry(.05, 6, 4), B.M(.06, 1.6, 0, 0, 0, .6, 1.4, .3, .7), [50, 84, 40], 1, 0);
  const n = hi ? 15 : 10; for (let g = 0; g < 2; g++) for (let i = 0; i < n; i++) { const a = (i + g * .5) / n * 6.2832, G = new T.PlaneGeometry(.1, .3, 1, 2); G.translate(0, .25, 0); const P = G.attributes.position; for (let j = 0; j < P.count; j++) { const y = P.getY(j); P.setZ(j, (y - .1) * (y - .1) * (g ? .7 : .25)); if (y > .35) P.setX(j, P.getX(j) * .5); } B.geo(G, B.M(0, 1.86, .02 - g * .02, 0, 0, a), [236, 232, 222], 12, .09); }
  B.geo(new T.SphereGeometry(.125, 10, 6), B.M(0, 1.86, .03, 0, 0, 0, 1, 1, .5), [226, 158, 36], 1, .3); B.geo(new T.SphereGeometry(.05, 8, 5), B.M(0, 1.86, .085, 0, 0, 0, 1, 1, .5), [255, 60, 40], 1, 1);
  return B.fine();
}
function fGuardia(hi) {
  const B = corpo(), A = [74, 78, 90], S = [36, 38, 46], R = [255, 66, 48];
  B.box(0, 1.02, 0, .36, .2, .26, S, 0, 0); B.box(0, 1.33, 0, .5, .46, .34, A, 0, 0); B.box(0, 1.4, .18, .2, .1, .03, R, 0, .9); B.box(0, 1.34, -.24, .34, .4, .16, S, 0, 0); B.box(0, 1.6, 0, .62, .1, .3, A, 0, 0);
  B.box(0, 1.78, .01, .26, .26, .27, A, 1, 0); B.box(0, 1.8, .15, .22, .055, .02, R, 1, 1); B.box(.1, 2, -.08, .02, .28, .02, S, 1, 0);
  for (const k of [-1, 1]) { const a = k < 0 ? 0 : 1; B.box(k * .36, 1.52, 0, .2, .2, .26, A, 2 + a, 0); B.box(k * .35, 1.28, 0, .12, .36, .14, S, 2 + a, 0); B.box(k * .35, .94, 0, .14, .38, .16, A, 4 + a, 0); B.box(k * .13, .74, 0, .17, .44, .2, S, 6 + a, 0); B.box(k * .13, .3, .01, .18, .42, .2, A, 8 + a, 0); B.box(k * .13, .05, .05, .18, .1, .32, S, 8 + a, 0); }
  B.box(.35, .74, .22, .08, .13, .72, NERO, 5, 0); B.box(.35, .77, .58, .035, .035, .12, R, 5, 1); return B.fine();
}
/* i civili: chi e' rimasto. Una forma sola con dentro tutti i guardaroba: ognuno mostra il suo (il decimale dell'osso dice quale pezzo e').
   em -1 = pelle, -2 = capelli, -3 = pantaloni: il colore lo sceglie lo shader dal seme. Dentro la testa dorme gia' il fiore. */
function fPassante(hi, lon = false) {   // lon: la forma di chi sta lontano (e nel riflesso), un terzo dei triangoli
  const B = corpo(), S = [120, 120, 128], q = lon ? 5 : hi ? 10 : 7, w8 = lon ? 4 : 8, PE = [180, 150, 130], g = n => n * .05, X = [100, 100, 100];
  // il busto: giacca chiusa, spalle, colletto, bottoni, cintura
  B.tubo(0, 1.06, 0, .165, .175, .22, S, 0, 0, q); B.geo(new T.CylinderGeometry(.2, .165, .34, q), B.M(0, 1.33, 0, 0, 0, 0, 1.05, 1, .72), S, 0, 0); B.sfera(0, 1.485, 0, .2, S, 0, 0, [1.06, .42, .66], q); B.tubo(0, 1.55, 0, .062, .075, .1, PE, 0, -1, lon ? 4 : 7);
  B.geo(new T.TorusGeometry(.085, .03, lon ? 3 : 5, q), B.M(0, 1.525, .005, Math.PI / 2 - .15), S, 0, 0); B.box(0, 1.26, .135, .035, .42, .02, [70, 66, 62], 0, 0, [-.05, 0, 0]); B.geo(new T.TorusGeometry(.172, .018, 4, q), B.M(0, .97, 0, Math.PI / 2), [62, 44, 32], 0, 0); B.box(0, .97, .175, .05, .04, .015, [170, 150, 100], 0, 0);
  for (const k of [-1, 1]) { B.box(k * .1, 1.1, .15, .1, .1, .03, S, 0, 0, [-.05, k * .25, 0]); B.box(k * .1, 1.155, .165, .105, .03, .025, [92, 90, 94], 0, 0, [-.05, k * .25, 0]); }
  // 6: la gonna del cappotto lungo · 4: lo zaino con la coperta arrotolata · 7: la sciarpa
  B.geo(new T.CylinderGeometry(.18, .27, .46, q, 1, true), B.M(0, .76, 0, 0, 0, 0, 1, 1, .8), S, g(6), 0);
  B.box(0, 1.28, -.22, .3, .4, .18, [98, 92, 66], g(4), 0); B.box(0, 1.2, -.33, .2, .2, .07, [84, 78, 56], g(4), 0); B.tubo(0, 1.53, -.22, .075, .075, .42, [140, 74, 52], g(4), 0, 7, [0, 0, Math.PI / 2]); for (const k of [-1, 1]) B.box(k * .12, 1.36, .1, .045, .42, .02, [70, 60, 44], g(4), 0, [-.1, 0, k * .1]);
  B.geo(new T.TorusGeometry(.1, .048, 6, q), B.M(0, 1.55, .01, Math.PI / 2 - .2), [168, 66, 48], g(7), 0); B.box(.05, 1.36, .15, .09, .34, .03, [168, 66, 48], g(7), 0, [-.05, 0, .1]);
  // la testa: cranio, mascella, naso, occhi, sopracciglia, orecchie
  B.sfera(0, 1.71, -.005, .108, PE, 14, -1, [.92, 1.12, 1.02], q); B.sfera(0, 1.645, .025, .078, PE, 14, -1, [.92, .85, .95], 7); B.box(0, 1.69, .11, .026, .05, .035, PE, 14, -1, [-.3, 0, 0]); B.box(0, 1.635, .097, .05, .012, .012, [120, 62, 56], 14, 0);
  if (!lon) for (const k of [-1, 1]) { B.sfera(k * .038, 1.715, .092, .0145, [236, 230, 220], 14, .05, [1.15, .8, .6], 6); B.sfera(k * .038, 1.715, .101, .0075, [28, 22, 20], 14, 0, [1, 1, .6], 5); B.box(k * .04, 1.745, .1, .042, .01, .014, X, 14, -2, [0, 0, k * -.12]); B.sfera(k * .1, 1.7, 0, .022, PE, 14, -1, [.4, 1.2, .8], 5); }
  // 1: capelli corti · 2: il cappuccio · 3: capelli lunghi · 5: il berretto di lana · la maschera antigas sulla fronte = 8
  B.sfera(0, 1.745, -.022, .117, X, 14 + g(1), -2, [.95, .95, 1], q); B.sfera(0, 1.75, -.025, .12, X, 14 + g(3), -2, [.98, .98, 1], q); B.box(0, 1.6, -.085, .19, .3, .07, X, 14 + g(3), -2);
  B.geo(new T.SphereGeometry(.142, q, 7, 0, 6.2832, 0, 1.95), B.M(0, 1.7, -.02, -.55), S, 14 + g(2), 0); B.sfera(0, 1.775, -.01, .118, [150, 74, 48], 14 + g(5), 0, [1, .78, 1.02], q); B.geo(new T.TorusGeometry(.108, .022, 5, q), B.M(0, 1.745, -.005, Math.PI / 2 + .12), [170, 92, 60], 14 + g(5), 0); B.sfera(0, 1.875, -.01, .032, [200, 180, 150], 14 + g(5), 0, [1, 1, 1], 6);
  B.box(0, 1.8, .1, .15, .075, .05, [58, 60, 52], 14 + g(8), 0, [-.4, 0, 0]); for (const k of [-1, 1]) B.tubo(k * .04, 1.805, .13, .028, .028, .03, [150, 170, 160], 14 + g(8), .06, 8, [Math.PI / 2 - .4, 0, 0]);
  for (const k of [-1, 1]) {
    const a = k < 0 ? 0 : 1; B.tubo(k * .235, 1.32, 0, .07, .057, .34, S, 2 + a, 0, lon ? 4 : 7); B.sfera(k * .225, 1.47, 0, .076, S, 2 + a, 0, [1, 1, 1], lon ? 4 : 7); B.tubo(k * .24, 1.02, 0, .056, .05, .28, S, 4 + a, 0, lon ? 4 : 7); B.tubo(k * .24, .9, 0, .058, .058, .05, [84, 82, 86], 4 + a, 0, lon ? 4 : 7);
    B.sfera(k * .24, .83, .008, .045, PE, 4 + a, -1, [.6, 1.2, .95], 7); if (!lon) for (let i = 0; i < 4; i++) B.tubo(k * .24, .765 - (i % 3 ? .006 : 0), -.024 + i * .018, .0085, .0075, .075, PE, 4 + a, -1, 4); B.tubo(k * .225, .81, .045, .01, .009, .065, PE, 4 + a, -1, 4, [-.5, 0, 0]);
    B.tubo(k * .095, .74, 0, .098, .073, .46, X, 6 + a, -3, w8); B.sfera(k * .095, .5, .005, .074, X, 8 + a, -3, [1, 1, 1], lon ? 4 : 7); B.tubo(k * .095, .32, 0, .072, .06, .36, X, 8 + a, -3, w8); B.tubo(k * .095, .15, 0, .066, .064, .16, [62, 46, 36], 8 + a, 0, w8); B.geo(new T.SphereGeometry(.07, 8, 6), B.M(k * .095, .06, .07, 0, 0, 0, .8, .75, 1.6), [62, 46, 36], 8 + a, 0); B.box(k * .095, .015, .045, .115, .03, .27, [30, 27, 25], 8 + a, 0);
  }
  // il fiore: lo stelo, due giri di petali, il cuore
  B.tubo(0, 1.6, 0, .022, .038, .26, [44, 70, 36], 13, 0, 6); const n = lon ? 9 : hi ? 15 : 10; for (let u = 0; u < 2; u++) for (let i = 0; i < n; i++) { const a = (i + u * .5) / n * 6.2832, G = new T.PlaneGeometry(.1, .3, 1, lon ? 1 : 2); G.translate(0, .25, 0); const P = G.attributes.position; for (let j = 0; j < P.count; j++) { const y = P.getY(j); P.setZ(j, (y - .1) * (y - .1) * (u ? .7 : .25)); if (y > .35) P.setX(j, P.getX(j) * .5); } B.geo(G, B.M(0, 1.86, .02 - u * .02, 0, 0, a), [236, 232, 222], 13, .09); }
  B.geo(new T.SphereGeometry(.125, lon ? 6 : 10, lon ? 4 : 6), B.M(0, 1.86, .03, 0, 0, 0, 1, 1, .5), [226, 158, 36], 13, .3); return B.fine();
}
function fDrone(hi) {
  const B = corpo(), S = [52, 55, 64], q = hi ? 16 : 10;
  B.sfera(0, 0, 0, .34, [214, 206, 196], 11, .02, [1, 1, 1], q); B.geo(new T.SphereGeometry(.345, q, 6, 0, 6.2832, 0, .62), B.M(0, 0, 0, Math.PI / 2), [255, 90, 40], 11, .75); B.geo(new T.SphereGeometry(.352, 10, 4, 0, 6.2832, 0, .27), B.M(0, 0, 0, Math.PI / 2), [6, 5, 6], 11, 0);
  B.geo(new T.TorusGeometry(.46, .035, 5, q), B.M(0, 0, 0), S, 11, 0); for (const k of [-1, 1]) { B.box(k * .62, .04, 0, .34, .05, .14, S, 11, 0); B.geo(new T.CylinderGeometry(.27, .27, .025, 10), B.M(k * .84, .1, 0), [70, 74, 84], 11, 0); B.box(k * .84, .07, .27, .06, .04, .04, [255, 60, 40], 11, 1); }
  for (let i = 0; i < 4; i++) B.tubo((i - 1.5) * .12, -.52, -.05, .008, .02, .5, [120, 30, 30], 11, 0, 4); return B.fine();
}
function fTorretta() {
  const B = corpo(), S = [58, 62, 72], C = [90, 236, 255]; for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; B.box(Math.cos(a) * .3, .3, Math.sin(a) * .3, .08, .75, .08, S, 11, 0, [Math.sin(a) * -.5, 0, Math.cos(a) * .5]); }
  B.box(0, .82, 0, .5, .34, .6, S, 11, 0); B.box(0, 1.02, 0, .3, .08, .4, C, 11, .7); for (const k of [-1, 1]) B.tubo(k * .13, .84, .55, .04, .04, .62, NERO, 11, 0, 6, [Math.PI / 2, 0, 0]); B.box(0, .92, .31, .3, .05, .02, C, 11, 1); return B.fine();
}
function fGigante() {   // Edward: sette metri di acciaio e panno, un occhio solo al posto della faccia
  const B = corpo(), A = [66, 68, 78], S = [32, 33, 40], R = [255, 60, 40], O = [196, 186, 160];
  B.box(0, 1.0, 0, .42, .2, .3, S, 0, 0); B.box(0, 1.2, 0, .34, .24, .24, S, 0, 0); B.box(0, 1.42, 0, .62, .34, .4, A, 0, 0); B.box(0, 1.6, -.02, .8, .1, .36, A, 0, 0);
  B.sfera(0, 1.42, .2, .1, R, 0, 1, [1, 1, .5], 10); for (let i = 0; i < 4; i++) for (const k of [-1, 1]) B.box(k * .19, 1.3 + i * .08, .205, .16, .03, .03, O, 0, 0, [0, 0, k * -.25]);
  for (let i = 0; i < 6; i++) B.tubo((i - 2.5) * .11, 1.76 + (i % 2) * .05, -.16, .012, .03, .34, S, 0, 0, 5); for (let i = 0; i < 6; i++) B.box((i - 2.5) * .11, 1.95 + (i % 2) * .05, -.16, .03, .03, .03, R, 0, 1);
  B.box(0, 1.76, .04, .24, .26, .26, S, 1, 0); B.sfera(0, 1.8, .13, .12, [220, 210, 196], 1, .1, [1, .8, .7], 12); B.sfera(0, 1.8, .2, .058, R, 1, 1, [1, 1, .5], 10); B.box(0, 1.92, .03, .34, .05, .32, A, 1, 0); B.box(0, 1.98, .0, .22, .12, .2, S, 1, 0);
  for (const k of [-1, 1]) { const a = k < 0 ? 0 : 1; B.sfera(k * .44, 1.56, 0, .15, A, 2 + a, 0, [1, 1, 1], 8); B.box(k * .44, 1.28, 0, .15, .42, .17, S, 2 + a, 0); B.box(k * .44, .9, 0, .22, .42, .24, A, 4 + a, 0); B.box(k * .44, .92, .125, .05, .32, .02, R, 4 + a, .7); for (let i = 0; i < 4; i++) B.box(k * .44 + (i - 1.5) * .06, .6, .02, .04, .2, .07, O, 4 + a, 0);
    B.box(k * .16, .74, 0, .2, .46, .22, A, 6 + a, 0); B.sfera(k * .16, .5, .05, .095, R, 6 + a, .8, [1, 1, .8], 8); B.box(k * .16, .26, 0, .2, .46, .24, S, 8 + a, 0); B.box(k * .16, .05, .06, .26, .1, .42, A, 8 + a, 0); }
  // il cappotto stracciato
  for (let i = 0; i < 9; i++) { const a = Math.PI * (.9 + i / 8 * 1.2); B.box(Math.cos(a) * .25, .72, Math.sin(a) * .2 - .02, .15, .7 + (i % 3) * .1, .02, [58, 26, 26], 0, 0, [0, -a + Math.PI / 2, 0]); } return B.fine();
}

export function creaGente(g, L, hi, MAX) {
  const VS = /* glsl */`
    uniform float uT,uBat; attribute vec4 aC; attribute float aO; attribute vec4 aP,aQ,aT,aK,aB; varying vec3 vP,vN; varying vec4 vC; varying vec2 vX;
    void gx(inout vec3 p,inout vec3 n,float a,vec3 k){float c=cos(a),s=sin(a);p-=k;p.yz=mat2(c,s,-s,c)*p.yz;p+=k;n.yz=mat2(c,s,-s,c)*n.yz;}
    void gz(inout vec3 p,inout vec3 n,float a,vec3 k){float c=cos(a),s=sin(a);p-=k;p.xy=mat2(c,s,-s,c)*p.xy;p+=k;n.xy=mat2(c,s,-s,c)*n.xy;}
    void gy(inout vec3 p,inout vec3 n,float a){float c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;}
    void main(){
      vec3 p=position,n=normal;float f=aQ.x,v=aQ.y,at=aQ.z,ca=aQ.w,o=floor(aO+.01),pz=floor((aO-o)*20.+.5),se=aT.w,ba=aB.x,sd=aB.y;vC=aC;
      if(aB.z>1.5){if((aB.z<2.5)==(o>=6.&&o<=9.)){gl_Position=vec4(2.,2.,2.,1.);return;}}         // strappato in due: 2 il sopra, 3 le gambe
      if(pz>.5){float si=1.,t=fract(se*5.13);                                             // il guardaroba: ognuno mostra il suo
        if(pz<1.5)si=step(t,.34);else if(pz<2.5)si=step(.72,t);else if(pz<3.5)si=step(.34,t)*step(t,.56);else if(pz<4.5)si=step(.55,fract(se*11.7));else if(pz<5.5)si=step(.56,t)*step(t,.72);else if(pz<6.5)si=step(.42,fract(se*7.9))*(1.-sd);else if(pz<7.5)si=step(.6,fract(se*17.3));else si=step(.8,fract(se*23.9))*step(t,.72);
        if(si<.5){gl_Position=vec4(2.,2.,2.,1.);return;}}
      if(o==14.){p=mix(p,vec3(0.,1.56,0.),smoothstep(.0,.35,aB.z));if(aB.z>.35){gl_Position=vec4(2.,2.,2.,1.);return;}}
      if(o==13.){float k=smoothstep(.2,1.,aB.z);if(k<.01){gl_Position=vec4(2.,2.,2.,1.);return;}p=mix(vec3(0.,1.52,0.),p,k*(1.+.35*sin(k*3.14159)));gz(p,n,(1.-k)*3.,vec3(0.,1.86,0.));}
      float md=0.,bt=uBat*3.14159,st=0.;if(ba>.001)st=floor(fract(se*3.71+floor(uBat/16.)*.37)*4.);
      if(o==11.)p.y+=.0;
      else{
        float k=(o==3.||o==5.||o==7.||o==9.||o==10.)?1.:-1.,s=sin(f)*k,c=cos(f)*k;
        if(o==1.||o==12.||o>12.5){                                                               // la testa: ciondola, si volta, senza petali se e' saltata
          gx(p,n,.10*sin(f*2.+1.)*v-.25*at,vec3(0.,1.52,0.));gz(p,n,.13*sin(uT*1.3+aT.w*30.),vec3(0.,1.52,0.));
          p=mix(vec3(0.,1.5,0.),p,aT.z);
          if(ba>.001){gx(p,n,.20*sin(bt*2.)*ba,vec3(0.,1.5,0.));gz(p,n,.22*sin(bt)*ba,vec3(0.,1.5,0.));}
          if(sd>.01)gx(p,n,.18*sd+.06*sin(uT*.7+se*20.)*sd,vec3(0.,1.5,0.));
        }
        // seduti
        if(sd>.01){if(o==8.||o==9.)gx(p,n,1.45*sd,vec3(0.,.5,0.));if(o>=6.&&o<=9.){gz(p,n,k*.10*sd,vec3(0.,.95,0.));gx(p,n,-1.5*sd,vec3(0.,.95,0.));}if(o==4.||o==5.)gx(p,n,-.75*sd,vec3(0.,1.12,0.));}
        // il ballo: quattro modi, ognuno il suo, e ogni otto battute si cambia
        if(ba>.001){
          float w=sin(bt),u=abs(sin(bt)),mv=k*w;
          if(o==8.||o==9.)gx(p,n,(.25+.95*max(0.,mv))*ba,vec3(0.,.5,0.));
          if(o>=6.&&o<=9.){gx(p,n,-(.12+.75*max(0.,mv))*ba,vec3(0.,.95,0.));gz(p,n,k*(.10+.06*u)*ba,vec3(0.,.95,0.));}
          if(o==4.||o==5.){float g=st<.5?-.5-.3*u:st<1.5?(k>0.?-.15:-1.5):st<2.5?-1.9+.5*w*k:-1.5;gx(p,n,g*ba,vec3(0.,1.13,0.));}
          if(o>=2.&&o<=5.){float a=st<.5?-2.75+.25*w:st<1.5?(k>0.?mix(-.5,-2.7,step(0.,w)):-.35):st<2.5?-.9-.5*k*w:-.6-.4*w;float b=st<.5?.35+.4*w*k:st<1.5?(k>0.?mix(-.6,.55,step(0.,w)):.5):st<2.5?.25:.9+.3*w*k;gx(p,n,a*ba,vec3(0.,1.46,0.));gz(p,n,k*b*ba,vec3(k*.2,1.46,0.));}
          if(o<6.||o>10.){gz(p,n,.13*w*ba,vec3(0.,.95,0.));gx(p,n,.10*u*ba,vec3(0.,.95,0.));gy(p,n,.35*sin(bt*.5)*ba);}
          md=(.13*u*(st==2.?1.7:1.)-.05)*ba;p.x+=.09*w*ba;
        }
        if(o==8.||o==9.)gx(p,n,.10+max(0.,-c)*1.15*v+ca*.5,vec3(0.,.5,0.));
        if(o>=6.&&o<=9.)gx(p,n,-s*.75*min(v,1.3)-ca*.25*k,vec3(0.,.95,0.));
        if(o==4.||o==5.)gx(p,n,-(.30+.55*v)*(1.-at)-at*(k>0.?.15:.5),vec3(0.,1.08,0.));
        if(o>=2.&&o<=5.){gz(p,n,k*(.10+.35*ca*sin(uT*9.+k)),vec3(k*.25,1.46,0.));gx(p,n,mix(s*.8*v-aK.w*1.15,-1.45-.25*sin(uT*30.)*aK.w,at),vec3(0.,1.46,0.));}
        if(o==10.)gz(p,n,.05*sin(uT+aT.w*9.),vec3(.2,1.2,.2));
        if(o<6.||o>9.5){gx(p,n,.05+.17*v+.18*at+ca*.35,vec3(0.,.95,0.));if(o<6.||o>11.5)gy(p,n,.12*sin(f)*v);}
        p.y+=abs(cos(f))*.045*v-.03*v+md-.46*sd;
      }
      // la caduta: ruota sui piedi, all'indietro o in avanti
      gx(p,n,-ca*1.5*(fract(aT.w*7.)>.5?1.:-.98),vec3(0.));p.y+=ca*.13;
      if(abs(aB.w)>.001)gx(p,n,aB.w,vec3(0.));                                                  // in mano a qualcuno, o per aria: si piega di quanto lo tengono
      p*=aT.x;gy(p,n,aP.w);p+=aP.xyz;
      vP=p;vN=n;vX=vec2(aT.y,ca);
      vec3 K=aK.rgb;if(aC.a<-.5){vec3 pk=fract(se*vec3(31.7,31.7,31.7)).x<.5?vec3(.62,.36,.24):fract(se*31.7)<.8?vec3(.40,.21,.13):vec3(.20,.10,.06);vec3 hr=fract(se*13.3)<.4?vec3(.035,.026,.02):fract(se*13.3)<.7?vec3(.12,.06,.03):fract(se*13.3)<.85?vec3(.34,.32,.30):vec3(.36,.20,.07);vec3 pt=fract(se*19.1)<.35?vec3(.05,.06,.09):fract(se*19.1)<.7?vec3(.13,.10,.07):vec3(.10,.105,.085);vC.rgb*=aC.a>-1.5?pk*3.2:aC.a>-2.5?hr*7.:pt*6.6;vC.a=aC.a>-1.5?.03:0.;}
      else if(aO==10.||aC.r==aC.g&&aC.r>.15&&aC.r<.3&&aC.b>aC.r)vC.rgb*=K;
      if(K.r>2.&&(aO<1.5||aO>11.5&&aO<12.5)&&min(aC.r,aC.g)>.6){vC.rgb=vec3(.80,.05,.04);vC.a*=.35;}                    // la rossa si riconosce da lontano: e' lei che scoppia
      if(aO>11.5&&aO<12.5||aO<1.5&&aC.a>.5)vC.a*=1.+aK.w*1.6;                                     // arrabbiati: l'occhio brucia
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  const FS = /* glsl */`
    varying vec3 vP,vN; varying vec4 vC; varying vec2 vX;
    void main(){
      vec3 V=normalize(vP-uCam),n=normalize(vN);if(dot(n,V)>0.)n=-n;
      vec3 lu=neon(vP,n)*(.5+.5*max(0.,n.y+.3))+cielo(n)*1.6;vec3 c=vC.rgb*lu*1.9;
      float r=pw(1.-max(0.,-dot(V,n)),2.6);vec3 lato=normalize(vec3(-V.z,.35,V.x));
      c+=(luceQui(vP.xz+n.xz*3.5).rgb*1.5+coloreAria(n)*2.2)*r*(.45+.4*max(0.,dot(n,lato)))*mix(.3,1.,uNotte);      // il controluce: stacca le sagome dal buio
      c+=vC.rgb*vC.a*3.4*(1.-vX.y*.8);
      c=mix(c,vec3(2.4,1.7,1.4),vX.x*.7);
      gl_FragColor=vec4(aria(c,vP),1.);
    }`;
  const mat = L.mat('gente', VS, FS, { side: T.DoubleSide });
  function folla(geo, max, riflette) {
    const at = {}; for (const k of ['aP', 'aQ', 'aT', 'aK', 'aB']) { at[k] = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); at[k].setUsage(T.DynamicDrawUsage); geo.setAttribute(k, at[k]); }
    geo.instanceCount = 0; const m = new T.Mesh(geo, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.visible = false; m.renderOrder = -1; if (riflette) m.layers.enable(1); g.add(m); let n = 0;
    return {
      m, azzera() { n = 0; },
      metti(x, y, z, yaw, fase, corsa, att, cade, sc, lampo, testa, seme, r = 1, gg = 1, b = 1, ira = 0, balla = 0, siede = 0, fiore = 0, piega = 0) {
        if (n >= max) return; const i = n++ * 4; let a = at.aP.array; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = yaw; a = at.aQ.array; a[i] = fase; a[i + 1] = corsa; a[i + 2] = att; a[i + 3] = cade; a = at.aT.array; a[i] = sc; a[i + 1] = lampo; a[i + 2] = testa; a[i + 3] = seme; a = at.aK.array; a[i] = r; a[i + 1] = gg; a[i + 2] = b; a[i + 3] = ira; a = at.aB.array; a[i] = balla; a[i + 1] = siede; a[i + 2] = fiore; a[i + 3] = piega;
      },
      invia() { geo.instanceCount = n; m.visible = n > 0; if (n) for (const k in at) { at[k].clearUpdateRanges(); at[k].addUpdateRange(0, n * 4); at[k].needsUpdate = true; } }
    };
  }
  return { margherite: folla(fMargherita(hi), MAX.nemici, hi), guardie: folla(fGuardia(hi), MAX.nemici, hi), passanti: folla(fPassante(hi), hi ? 26 : 9, false), lontani: folla(fPassante(hi, true), MAX.passanti, true), droni: folla(fDrone(hi), MAX.nemici, hi), torrette: folla(fTorretta(), 16, false), gigante: folla(fGigante(), 1, true),
    campioni: folla(fMargherita(false), 12, false), incompiuti: folla(fGigante(), 2, false) };   // nella Edward Industries: chi sta nelle vasche, e i giganti mai finiti
}

/* =========================================================
   GLI EFFETTI: schizzi, scintille, petali, lampi, colpi, macchie.
   Si scrive quando nascono e basta: il resto lo fa lo shader col tempo.
   Ha la stessa faccia di effetti() di guerra.js, cosi' le armi del
   sito funzionano senza cambiarle.
   ========================================================= */
export function creaEffetti(g, L, hi, terra) {
  const U = L.U, QUAD = () => { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); return G; };
  function serie(n, nomi, mat, ordine) {
    const G = QUAD(), at = nomi.map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4).fill(k === 'aN' ? -99 : 0), 4); a.setUsage(T.DynamicDrawUsage); G.setAttribute(k, a); return a; }); G.instanceCount = n;
    const m = new T.Mesh(G, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.renderOrder = ordine; m.visible = false; g.add(m); let i = 0, da = n, a = -1, fino = -1;
    return { m, nuovo(vals, vita) { const o = i * 4; vals.forEach((v, k) => at[k].array.set(v, o)); da = Math.min(da, i); a = Math.max(a, i); i = (i + 1) % n; fino = Math.max(fino, U.uT.value + vita); }, invia() { m.visible = U.uT.value < fino; if (a < 0) return; for (const q of at) { q.clearUpdateRanges(); q.addUpdateRange(da * 4, (a - da + 1) * 4); q.needsUpdate = true; } da = n; a = -1; } };
  }
  /* le particelle: aN posizione+nascita · aV velocita'+terra · aK colore+misura (negativa = petalo) */
  const part = serie(hi ? 1400 : 500, ['aN', 'aV', 'aK'], L.mat('schizzi', /* glsl */`
    attribute vec4 aN,aV,aK; uniform float uT; varying vec3 vC,vW; varying vec2 vQ; varying float vPet;
    void main(){
      float t=uT-aN.w,pet=step(aK.w,0.),vita=pet>.5?6.:1.9;vec3 p=aN.xyz;
      if(pet>.5){float a=min(t,2.5);p+=aV.xyz*(1.-exp(-a*1.6))*.8;p.y-=.55*t+.0;p.x+=sin(t*2.6+aN.x*9.)*.25;p.z+=cos(t*2.1+aN.z*7.)*.2;}
      else p+=aV.xyz*t-vec3(0.,4.9,0.)*t*t;
      float suolo=step(p.y,aV.w+.02);p.y=max(p.y,aV.w+.02);
      vec4 mv=modelViewMatrix*vec4(p,1.);float s=abs(aK.w)*(pet>.5?1.:smoothstep(vita,vita*.4,t))*(1.-.5*suolo*(1.-pet));
      vec2 q=position.xy;if(pet>.5){float a=t*(2.+fract(aN.x))*(1.-suolo);q=vec2(q.x*.55*cos(a*1.7),q.y);q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;}
      else{vec3 vv=mat3(modelViewMatrix)*(aV.xyz-vec3(0.,9.8,0.)*t);vec2 d=normalize(vv.xy+1e-4);float l=1.+min(2.6,length(vv.xy)*.14)*(1.-suolo);q=d*q.y*l+vec2(-d.y,d.x)*q.x;}
      mv.xy+=q*s;vQ=position.xy;vC=aK.rgb;vW=p;vPet=pet;gl_Position=projectionMatrix*mv;if(t>vita||t<0.)gl_Position=vec4(2.,2.,2.,1.);
    }`, /* glsl */`
    varying vec3 vC,vW; varying vec2 vQ; varying float vPet;
    void main(){if(dot(vQ,vQ)>1.)discard;float luce=max(vC.r,vC.g)>1.1?1.:0.;vec3 c=mix(vC*(neon(vW,vec3(0.,1.,0.))*1.6+cielo(vec3(0.,1.,0.))*4.+.05),vC*1.6,luce);gl_FragColor=vec4(c,1.);}`), 3);
  /* i lampi: esplosioni, fuochi di bocca, onde. aN posizione+nascita · aV misura, durata, tipo · aK colore */
  const lampi = serie(56, ['aN', 'aV', 'aK'], L.mat('lampi', /* glsl */`
    attribute vec4 aN,aV,aK; uniform float uT; varying vec2 vQ; varying vec4 vC; varying vec2 vK;
    void main(){float k=(uT-aN.w)/aV.y;vQ=position.xy;vC=aK;vK=vec2(k,aV.z);vec3 p=aN.xyz;vec4 mv;
      if(aV.z>.5&&aV.z<1.5){p+=vec3(position.x,0.,position.y)*aV.x*k;mv=modelViewMatrix*vec4(p,1.);}else{mv=modelViewMatrix*vec4(p,1.);mv.xy+=position.xy*aV.x*(aV.z>1.5?1.:.45+.55*sqrt(clamp(k,0.,1.)));}
      gl_Position=projectionMatrix*mv;if(k>1.||k<0.)gl_Position=vec4(2.,2.,2.,1.);}`, /* glsl */`
    varying vec2 vQ; varying vec4 vC; varying vec2 vK;
    void main(){float r=length(vQ);if(r>1.)discard;float a;if(vK.y>.5&&vK.y<1.5)a=smoothstep(.72,.95,r)*smoothstep(1.,.96,r)*(1.-vK.x)*1.6;else{float g=texture2D(uGrana,vQ*.35+vC.a).r;a=pw(1.-r,1.6)*(1.-vK.x)*(.5+g);if(vK.y<.5)a+=smoothstep(.12,0.,abs(r-vK.x*.95))*(1.-vK.x)*.5*g;}
      gl_FragColor=vec4(vC.rgb*a*2.2,1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 8);
  /* i tratti: scie dei colpi, raggi. da aN a aV in un istante; aK colore, w durata */
  const tratti = serie(64, ['aN', 'aV', 'aK'], L.mat('tratti', /* glsl */`
    attribute vec4 aN,aV,aK; uniform float uT; uniform vec3 uCam; varying float vA,vY; varying vec3 vC;
    void main(){float k=(uT-aN.w)/aK.w;vec3 d=aV.xyz-aN.xyz,p=aN.xyz+d*(position.y*.5+.5),l=normalize(cross(d,p-uCam));p+=l*position.x*aV.w;vA=(1.-k);vY=position.x;vC=aK.rgb;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);if(k>1.||k<0.)gl_Position=vec4(2.,2.,2.,1.);}`, /* glsl */`
    varying float vA,vY; varying vec3 vC;void main(){float a=1.-abs(vY);gl_FragColor=vec4((vC+pow(a,6.))*a*a*vA*1.7,1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), 8);
  /* le macchie: sangue e bruciature per terra, crescono e restano */
  const macchie = serie(hi ? 90 : 44, ['aN', 'aV'], L.mat('macchie', /* glsl */`
    attribute vec4 aN,aV; uniform float uT; varying vec2 vQ,vS; varying vec3 vP;
    void main(){float t=uT-aN.w,s=aV.x*sqrt(clamp(t*1.4,0.,1.)),c=cos(aV.y),i=sin(aV.y);vQ=position.xy;vS=vec2(aV.z,aV.y);vec2 q=mat2(c,i,-i,c)*position.xy*s;vP=aN.xyz+vec3(q.x,.015+.012*fract(aV.y*3.),q.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);if(t<0.||t>80.)gl_Position=vec4(2.,2.,2.,1.);}`, /* glsl */`
    varying vec2 vQ,vS; varying vec3 vP;
    void main(){float g=texture2D(uGrana,vQ*.22+vS.y).r,r=length(vQ)+(.55-g)*1.1;float a=smoothstep(.72,.6,r);if(a<.02)discard;vec3 V=normalize(vP-uCam);vec3 c=vS.x>.5?vec3(.006):vec3(.09,.002,.003)*(neon(vP,vec3(0.,1.,0.))*1.4+.12);c+=luceQui(vP.xz-V.xz*-4.).rgb*.18*pw(1.-max(0.,-V.y),2.)*(1.-vS.x);gl_FragColor=vec4(aria(c,vP),a*(vS.x>.5?.7:.92));}`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide }), 2);

  const lanciati = [], E = {};
  E.terra = () => { };
  E.emetti = (pos, dir, n, vel, col, spread = .6) => {
    const t = U.uT.value, y = terra(pos.x, pos.z, pos.y); n = hi ? n : Math.ceil(n * .5);
    for (let k = 0; k < n; k++) { const v = vel * (.35 + Math.random() * .9), c = col[(Math.random() * col.length) | 0], lu = c[0] > .9 && c[2] > .3 && c[2] < .75 ? 2.2 : 1; part.nuovo([[pos.x, pos.y, pos.z, t], [(dir.x + (Math.random() - .5) * spread) * v, (dir.y + (Math.random() - .3) * spread) * v, (dir.z + (Math.random() - .5) * spread) * v, y], [c[0] * lu, c[1] * lu, c[2] * lu, .02 + Math.random() * .022]], 2); }
  };
  E.petali = (pos, dir, n) => { const t = U.uT.value, y = terra(pos.x, pos.z, pos.y); n = hi ? n : Math.ceil(n * .5); for (let k = 0; k < n; k++) part.nuovo([[pos.x, pos.y, pos.z, t], [dir.x * 2 + (Math.random() - .5) * 4, 2 + Math.random() * 2.5, dir.z * 2 + (Math.random() - .5) * 4, y], [.95, .92, .86, -.075]], 6); };
  E.chiazza = (x, z, s, y, bruciato = 0) => macchie.nuovo([[x, y ?? terra(x, z, 1), z, U.uT.value], [s, Math.random() * 6.28, bruciato, 0]], 80);
  E.lampo = (x, y, z, s, dur, col, tipo = 0) => lampi.nuovo([[x, y, z, U.uT.value], [s, dur, tipo, 0], [col[0], col[1], col[2], Math.random()]], dur);
  E.tratto = (a, b, w, col, dur = .09) => tratti.nuovo([[a.x, a.y, a.z, U.uT.value], [b.x, b.y, b.z, w], [col[0], col[1], col[2], dur]], dur);
  E.lancia = (o, v, w) => { lanciati.push({ o, v, w, t: 0 }); if (lanciati.length > 14) { const q = lanciati.shift(); q.o.removeFromParent(); } };
  E.getta = (o) => o.removeFromParent(); E.zampillo = () => { };
  E.update = dt => {
    for (let i = lanciati.length - 1; i >= 0; i--) { const q = lanciati[i]; q.t += dt; if (q.t > 4) { q.o.removeFromParent(); lanciati.splice(i, 1); continue; } if (q.fermo) continue; q.v.y -= 9.8 * dt; q.o.position.addScaledVector(q.v, dt); q.o.rotation.x += q.w.x * dt; q.o.rotation.z += q.w.z * dt; const y = terra(q.o.position.x, q.o.position.z, q.o.position.y + .3) + .02; if (q.o.position.y < y) { q.o.position.y = y; q.v.multiplyScalar(.35); q.v.y = Math.abs(q.v.y); if (q.v.y < .25) q.fermo = true; } }
    part.invia(); lampi.invia(); tratti.invia(); macchie.invia();
  };
  return E;
}

/* ---- il traffico in cielo e gli ologrammi: si muovono da soli, dal tempo ---- */
export function creaCielo(g, L, hi, R) {
  const fuori = [];
  { // le macchine volanti: corsie fra le torri
    const G = new T.InstancedBufferGeometry(), b = new T.BoxGeometry(1, 1, 1).toNonIndexed(); G.setAttribute('position', b.attributes.position); G.setAttribute('normal', b.attributes.normal);
    const n = hi ? 90 : 46, a = new Float32Array(n * 4), c = new Float32Array(n * 4); const corsie = [[0, -62, 34, 1], [0, -59, 40, -1], [1, 0, 46, 1], [1, 5, 52, -1], [0, 76, 38, 1], [1, -118, 30, -1], [1, 116, 36, 1], [0, -112, 60, -1], [1, 60, 66, 1]];
    for (let i = 0; i < n; i++) { const q = corsie[i % corsie.length]; a.set([q[1] + (R() - .5) * 3, q[2] + (R() - .5) * 3, R() * 800, q[3] * (15 + R() * 9)], i * 4); c.set([q[0], R(), R(), 0], i * 4); } G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.setAttribute('aC', new T.InstancedBufferAttribute(c, 4)); G.instanceCount = n;
    const m = new T.Mesh(G, L.mat('volanti', /* glsl */`attribute vec4 aP,aC; uniform float uT; varying vec3 vP,vL; varying float vT;
      void main(){float s=mod(aP.z+uT*aP.w,800.)-400.,d=sign(aP.w);vec3 p=position*vec3(1.9,.9,4.6);p.x*=1.-.25*step(.1,position.y);vL=position*vec3(1.,1.,d);vec3 q=aC.x<.5?vec3(p.z*1.,p.y,p.x):p;q+=aC.x<.5?vec3(s,aP.y,aP.x):vec3(aP.x,aP.y,s);q.y+=.5*sin(uT*.7+aP.z);vP=q;vT=aC.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`, /* glsl */`
      varying vec3 vP,vL; varying float vT;void main(){float d=distance(vP,uCam);vec3 c=vec3(.012,.014,.02);float z=vL.z;c+=vec3(1.,.92,.75)*smoothstep(.44,.5,z)*3.4+vec3(1.,.08,.05)*smoothstep(-.44,-.5,z)*2.8;c+=(vT>.5?vec3(.1,.8,1.):vec3(1.,.3,.6))*step(vL.y,-.42)*1.1;gl_FragColor=vec4(aria(c,vP),1.);}`));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m); fuori.push(m);
  }
  { // le carpe di luce del quartiere neon, e la margherita enorme sulla piazza
    const G = new T.InstancedBufferGeometry(), P = new T.PlaneGeometry(1, 1, 18, 5); G.setAttribute('position', P.attributes.position); G.setAttribute('uv', P.attributes.uv); G.setIndex(P.index); const a = [], n = 7; for (let i = 0; i < n; i++) a.push(i / n * 6.283, 5 + (i % 3) * 3.2, 9 + (i % 4) * 5, i % 2 ? 1 : -1); G.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(a), 4)); G.instanceCount = n;
    const m = new T.Mesh(G, L.mat('carpe', /* glsl */`attribute vec4 aP; uniform float uT; varying vec2 vU; varying float vI; varying vec3 vP;
      void main(){vU=uv;vI=aP.x;float a=aP.x+uT*.085*aP.w+position.x*(4.6/aP.z)*aP.w*-1.;float on=sin(uT*2.2-uv.x*5.+aP.x*3.)*.5*(1.-uv.x);float r=aP.z+on;vec3 p=vec3(-90.+cos(a)*r,aP.y+5.+sin(uT*.35+aP.x*2.)*1.6+position.y*1.9,49.+sin(a)*r);vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
      varying vec2 vU; varying float vI; varying vec3 vP;
      void main(){float x=1.-vU.x,y=(vU.y-.5)*2.;x=vU.x;float t=x;/* testa a destra */float corpo=.62*sqrt(max(0.,1.-pow((t-.66)/.36,2.)));float coda=t<.34?mix(.95,.12,t/.34)*(1.-.35*cos(y*3.)):0.;float w=max(corpo,coda);float d=abs(y)-w;if(d>0.)discard;
        float s=smoothstep(-.10,0.,d);vec2 q=vec2(t*26.,y*7.);q.x+=mod(floor(q.y),2.)*.5;float sq=smoothstep(.5,.42,length(fract(q)-.5))*step(.32,t)*step(t,.86);
        float oc=smoothstep(.05,.03,length(vec2(t-.92,(y-.15)*.35)));float mk=step(.52,texture2D(uGrana,vec2(t*.6+vI,y*.12)).r);
        vec3 k=mix(vec3(1.,.95,.9),vec3(1.5,.22,.10),mk);vec3 c=k*(.16+.42*s+.22*sq)+vec3(.2,.9,1.)*s*.35;c*=.7+.3*sin(vP.y*42.-uT*4.);c+=oc;
        float dist=distance(vP,uCam);gl_FragColor=vec4(contagia(c,malato(vec2(-90.,49.)))*smoothstep(1.,5.,dist)*exp(-dist*.011)*mix(.25,1.,uNotte),1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.renderOrder = 6; m.layers.enable(1); g.add(m); fuori.push(m);
  }
  {
    const G = new T.InstancedBufferGeometry(), P = new T.PlaneGeometry(1, 1, 3, 9); G.setAttribute('position', P.attributes.position); G.setAttribute('uv', P.attributes.uv); G.setIndex(P.index); const n = 42, a = []; for (let i = 0; i < n; i++) a.push(i / 21 * 6.283 + (i >= 21 ? .15 : 0), i >= 21 ? 1 : 0, (i * 7.3) % 1, 0); G.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(a), 4)); G.instanceCount = n;
    const m = new T.Mesh(G, L.mat('fiore', /* glsl */`attribute vec4 aP; uniform float uT; varying vec2 vU; varying vec3 vP; varying float vG;
      void main(){vU=uv;float l=uv.y,ap=.72+.16*sin(uT*.4)+aP.y*.35;float w=(position.x)*2.7*(.35+1.5*l*(1.35-l));float r=1.4+l*7.6;vec3 p=vec3(w,sin(ap)*r*.62+l*l*(aP.y>.5?1.6:-1.4),cos(ap)*r);p.y+=.25*sin(uT*1.3+aP.z*20.+l*4.);float a=aP.x+uT*.11,c=cos(a),s=sin(a);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);p+=vec3(0.,17.5+.5*sin(uT*.5),-18.);vP=p;vG=aP.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
      varying vec2 vU; varying vec3 vP; varying float vG;
      void main(){float x=abs(vU.x-.5)*2.,b=smoothstep(.8,1.,x)+smoothstep(.93,1.,vU.y);float ne=smoothstep(.06,.0,abs(fract(vU.x*4.)-.5)-.44);vec3 k=mix(vec3(.55,1.05,1.15),vec3(1.2,.5,.95),vG*.7);k=mix(vec3(1.4,.9,.25),k,smoothstep(0.,.35,vU.y));
        float sc=.62+.38*sin(vP.y*30.-uT*5.);float gl=step(.985,h1(floor(uT*7.)+floor(vP.y*2.)));float d=distance(vP,uCam);
        gl_FragColor=vec4(contagia(k,malato(vec2(0.,-18.)))*(.10+.42*b+.10*ne+gl*.6)*sc*exp(-d*.0075)*uNotte*(1.-uFesta),1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.raycast = () => { }; m.renderOrder = 6; m.layers.enable(1); g.add(m); fuori.push(m);
  }
  return fuori;
}
