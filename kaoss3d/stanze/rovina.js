/* =========================================================
   LA STANZA DEL FANCIULLO — dove ti parla prima del gioco.
   Una camera da bambino in cima al mare, di notte: il muro in fondo e
   mezzo soffitto sono crollati, restano i mattoni a gradini, i travetti
   nudi, la carta da parati strappata. Lui e' una sagoma nera in
   camicia da notte, col filo di luce attorno, china su un coniglio
   bianco che tiene in mano (il disegno opere/grande/13). Fuori,
   nell'acqua fino alla vita, ce n'e' un altro uguale, enorme: tiene in
   mano la luna. Accanto a lui la casa di bambola accesa: le sue quattro
   stanze sono quelle del gioco. Sopra, una lampadina.
   Niente cache del museo (canvas(), wallTextures()…): tutto e' fatto con
   materia() di casa.js e con tele sue, quindi si cambia senza paura.
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from '../../stanza/tex.js';
import { materia } from './casa.js?v=2';

export const RX = 5, RZ = 5.5, RH = 3.9, BX = -.22, BZ = -2.10;   // la stanza: x ±5, z ±5,5; lui
const { sin, cos, abs, min, max, PI, hypot } = Math, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), V2 = (x, y) => new T.Vector2(x, y);
export const CAX = 1.95, CAZ = -2.75;
const LUNA = V(4, 52, -212), MARE = -6;

/* ---------- le forme scolpite (scolpisci-fanciullo.mjs) ---------- */
const forme = async () => {
  const r = await fetch(new URL('./fanciullo.bin?v=1', import.meta.url)); if (!r.ok) throw new Error('fanciullo.bin ' + r.status); const b = await r.arrayBuffer(), h = new DataView(b).getUint32(0, true), R = {}; let o = 4 + h;
  for (const k of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)))) {
    const A = new Uint16Array(b, o, k.n * 4); o += k.n * 8; const N = new Int8Array(b, o, k.n * 4); o += k.n * 4; const I = new Uint16Array(b, o, k.i); o += Math.ceil(k.i / 2) * 4;
    const P = new Float32Array(k.n * 3), Q = new Float32Array(k.n * 3), M = new Float32Array(k.n * 2); for (let i = 0; i < k.n; i++) { for (let j = 0; j < 3; j++) { P[i * 3 + j] = k.lo[j] + A[i * 4 + j] / 65535 * k.gr; Q[i * 3 + j] = N[i * 4 + j] / 127; } M[i * 2] = (A[i * 4 + 3] & 255) >> 4; M[i * 2 + 1] = (A[i * 4 + 3] >> 8) / 255; }
    const G = R[k.nome] = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(Q, 3)); G.setAttribute('aM', new T.BufferAttribute(M, 2)); G.setIndex(new T.BufferAttribute(I, 1)); G.computeBoundingSphere();
  } return R;
};

const RUM = `float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){return n1(p)*.52+n1(p*2.1+7.)*.27+n1(p*4.3+3.)*.14+n1(p*8.7)*.07;}`;
/* il colore dell'aria attorno alla luna: osso e rosa bruciato, poi petrolio, poi nero. Lo usano cielo, mare e il gigante */
const ARIA = `uniform vec3 uL;vec3 aria(vec3 d){float a=max(0.,dot(d,uL)),y=max(0.,d.y);vec3 c=mix(vec3(.052,.030,.034),vec3(.006,.011,.016),smoothstep(0.,.42,y));c+=vec3(.27,.215,.205)*pow(a,7.)*(1.-.55*smoothstep(.0,.55,y))+vec3(.55,.49,.44)*pow(a,60.);c+=vec3(.10,.012,.010)*exp(-y*16.)*(1.-a*.6);return c;}`;

/* la sagoma: nera, con un filo di luce chiaro sul bordo, come tracciato a mano */
function ombra(U, { filo = 1.0, colpo = { value: 0 } } = {}) {
  return new T.ShaderMaterial({ uniforms: { ...U, uF: { value: filo }, uC: colpo }, vertexShader: `varying vec3 n,v,p;uniform float uC,uT;void main(){p=position;vec3 q=position+normal*uC*.03*sin(position.y*60.+uT*40.);vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec3 n,v,p;uniform float uF,uC,uT;${RUM}void main(){float f=1.-abs(dot(normalize(n),normalize(v)));float t=n1(p.xy*26.+p.z*19.);float l=smoothstep(.70+.12*t,.96,f)*(.35+.9*t);gl_FragColor=vec4(vec3(.0035,.003,.0045)+vec3(.80,.76,.70)*l*uF+vec3(.5,.02,.01)*uC*f*f,1.-uC*.55*n1(p.xy*40.+uT*9.));}`, transparent: true });
}

/* un bordo rotto. mattoni: a gradini, sulla griglia dei mattoni; carta: strappato */
function rotto(pt, come, r) {
  const O = []; for (let i = 0; i < pt.length - 1; i++) { const [a, b] = pt[i], [c, d] = pt[i + 1], L = hypot(c - a, d - b), n = max(1, Math.round(L / (come === 'carta' ? .13 : .16))); for (let k = 0; k < n; k++) O.push([a + (c - a) * k / n, b + (d - b) * k / n]); } O.push(pt[pt.length - 1]);
  if (come === 'carta') return O.map(([x, y], i) => i === 0 || i === O.length - 1 ? [x, y] : [x + (r() - .5) * .17, y + (r() - .5) * .15]);
  const S = [], g = O.map(([x, y]) => [Math.round((x + (r() - .5) * .22) / .125) * .125, Math.round((y + (r() - .5) * .10) / .083) * .083]); g.forEach((p, i) => { if (i && g[i - 1][0] !== p[0] && g[i - 1][1] !== p[1]) S.push([p[0], g[i - 1][1]]); if (!i || g[i - 1][0] !== p[0] || g[i - 1][1] !== p[1]) S.push(p); }); return S;
}
const forma = (P, buchi = []) => { const s = new T.Shape(P.map(p => V2(...p))); for (const b of buchi) s.holes.push(new T.Path(b.map(p => V2(...p)))); return s; };

export async function creaRovina({ hi, tick, RECORD }) {
  const g = new T.Group(), F = await forme(), r = rng(613), uT = { value: 0 }, uL = { value: LUNA.clone().setY(LUNA.y).normalize() }, U = { uT, uL }, fogli = [];
  const legno = materia('legno', 0x3a2c24, { scala: 5, v: [1, 0] }), travi = materia('trave', 0x30261f, { scala: 4 }), mattoni = materia('mattoni', 0x5e3429, { scala: 1 }), carta = materia('parete', 0x3c4648, { b: 0x39332e, scala: 3.2 }), intonaco = materia('soffitto', 0x47443f, { scala: 3 }), ferro = materia('metallo', 0x4c4844, { v: [0, 1], scala: 8 }), lenzuolo = materia('stoffa', 0xa8a294, { scala: 9, lato: T.DoubleSide });
  const parti = new Map(), metti = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, par = null) => { const G = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(G.attributes)) if (k !== 'position' && k !== 'normal') G.deleteAttribute(k); G.clearGroups(); G.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)); if (par) G.applyMatrix4(par); if (!parti.has(mat)) parti.set(mat, []); parti.get(mat).push(G); };
  const box = (w, h, d, m, x, y, z, rx, ry, rz, par) => metti(new T.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz, par), tubo = (pt, ra, m, par, n = 20, l = 7) => metti(new T.TubeGeometry(new T.CatmullRomCurve3(pt.map(p => V(...p))), n, ra, l), m, 0, 0, 0, 0, 0, 0, par);

  /* ---- i muri: i mattoni, e sopra la carta strappata piu' indietro, cosi' lungo la rottura si vede il muro nudo ---- */
  function muro(L, P, Pc, buchi, buchiC, x, z, ry) {
    const M = new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z), ma = new T.ExtrudeGeometry(forma(P, buchi), { depth: .26, bevelEnabled: false }).translate(0, 0, -.26); metti(ma, mattoni, 0, 0, 0, 0, 0, 0, M);
    metti(new T.ExtrudeGeometry(forma(Pc, buchiC), { depth: .028, bevelEnabled: false }), carta, 0, 0, 0, 0, 0, 0, M);
  }
  const anello = (cx, cy, a, b, come, k = 1) => { const p = []; for (let i = 0; i <= 14; i++) { const t = -i / 14 * 2 * PI; p.push([cx + cos(t) * a * k, cy + sin(t) * b * k]); } return rotto(p, come, r); };
  { // il fondo: due monconi, e in mezzo resta un muretto basso
    const L = RX * 2, su = [[L, RH], [L - 1.25, RH], [L - 1.55, 2.9], [L - 1.15, 2.2], [L - 1.75, 1.35], [L - 2.05, .62], [L - 3.4, .34], [5.2, .20], [3.6, .36], [2.35, .56], [1.75, 1.5], [1.95, 2.3], [1.25, 3.1], [1.1, RH], [0, RH]], ca = [[L, RH], [L - .75, RH], [L - 1.0, 2.9], [L - .70, 2.1], [L - 1.2, 1.3], [L - 1.5, .42], [L - 1.7, 0]], cb = [[2.0, 0], [1.75, .40], [1.2, 1.5], [1.4, 2.2], [.75, 3.0], [.55, RH], [0, RH]];
    const M = new T.Matrix4().makeTranslation(-RX, 0, -RZ); metti(new T.ExtrudeGeometry(forma([[0, 0], [L, 0], ...rotto(su, 'mattoni', r)]), { depth: .26, bevelEnabled: false }).translate(0, 0, -.26), mattoni, 0, 0, 0, 0, 0, 0, M);
    for (const P of [[[L, 0], ...rotto(ca, 'carta', r)], [[0, 0], ...rotto(cb, 'carta', r)]]) metti(new T.ExtrudeGeometry(forma(P), { depth: .028, bevelEnabled: false }), carta, 0, 0, 0, 0, 0, 0, M);
  }
  await tick();
  { const L = RZ * 2;
    // a sinistra (il lato del mare e' u = L) e a destra (u = 0): in alto, verso il mare, mancano due morsi
    muro(L, [[0, 0], [L, 0], ...rotto([[L, 3.2], [L - .7, 3.0], [L - 1.5, 3.6], [L - 1.9, RH]], 'mattoni', r), [0, RH]], [[0, 0], [L, 0], ...rotto([[L, 2.7], [L - .9, 2.5], [L - 1.8, 3.2], [L - 2.4, RH]], 'carta', r), [0, RH]], [anello(7.2, 2.15, .34, .28, 'mattoni')], [anello(7.2, 2.15, .62, .50, 'carta')], -RX, RZ, PI / 2);
    muro(L, [[0, 0], [L, 0], [L, RH], ...rotto([[1.6, RH], [1.3, 3.4], [.6, 3.1], [0, 3.3]], 'mattoni', r)], [[0, 0], [L, 0], [L, RH], ...rotto([[2.2, RH], [1.7, 3.1], [.7, 2.7], [0, 2.9]], 'carta', r)], [], [anello(6.6, .95, .70, .52, 'carta')], RX, -RZ, -PI / 2);
    const vano = [[RX - .70, 0], [RX - .70, 2.3], [RX + .70, 2.3], [RX + .70, 0]], W = RX * 2; muro(W, [[0, 0], vano[0], vano[1], vano[2], vano[3], [W, 0], [W, RH], [0, RH]], [[0, 0], vano[0], vano[1], vano[2], vano[3], [W, 0], [W, RH], [0, RH]], [], [anello(1.9, 2.6, .55, .42, 'carta')], RX, RZ, PI); }
  for (const [w, x, z, ry] of [[RZ * 2 - 1, -RX + .05, .5, PI / 2], [RZ * 2 - .9, RX - .05, .45, PI / 2]]) box(w, .16, .035, legno, x, .08, z, 0, ry);
  for (const k of [-1, 1]) box(RX - .75, .16, .035, legno, k * (RX + .75) / 2, .08, RZ - .05); for (const k of [-1, 1]) box(.12, 2.42, .09, legno, k * .76, 1.21, RZ - .05); box(1.64, .14, .09, legno, 0, 2.37, RZ - .05);

  /* ---- il pavimento: asse per asse; verso il mare sono spezzate, qualcuna pende ---- */
  const assi = materia('assi', 0x43352c, { scala: 9 }), LA = 3.1 / 9, na = Math.ceil(RX / LA);
  for (let i = -na; i < na; i++) { const x = (i + .5) * LA, m = 1 - min(1, abs(x + .2) / 4.2), fine = -RZ - .20 - (m > 0 ? (r() * 1.5 - .45) * min(1, m * 2.4) : -.1), G = new T.BoxGeometry(LA - .014, .055, RZ - fine, 1, 1, 26).translate(x, -.0275 + (r() - .5) * .007, (RZ + fine) / 2), a = G.attributes.position, pende = r() * .20, t1 = r() * 6; for (let k = 0; k < a.count; k++) { const z = a.getZ(k), f = max(0, -z - RZ + .15); a.setY(k, a.getY(k) - f * f * pende - .004 * sin(z * 1.7 + t1)); if (z < fine + .01) a.setZ(k, z + abs(a.getX(k) - x) * .5 * r() + r() * .10); } G.computeVertexNormals(); metti(G, assi); }
  { const o = new T.Mesh(new T.PlaneGeometry(RX * 2, RZ * 2 - .3), new T.MeshBasicMaterial({ color: 0x030203 })); o.rotation.x = -PI / 2; o.position.set(0, -.07, .15); g.add(o); }
  box(RX * 2, .22, .16, travi, 0, -.17, -RZ - .05); for (let i = 0; i < 7; i++) box(.12, .20, 3.2, travi, -4.4 + i * 1.46, -.17, -RZ + .8 - r() * .5);

  /* ---- il soffitto: meta' non c'e' piu'. I travetti restano, come costole ---- */
  { const P = rotto([[RX, -1.5], [3.4, -2.3], [2.0, -.9], [.6, -1.4], [-.9, -.4], [-2.4, -1.6], [-3.6, -.9], [-RX, -2.2]], 'carta', r).map(([x, z]) => [x, -z]), G = new T.ExtrudeGeometry(forma([[-RX, -RZ], [RX, -RZ], ...P]), { depth: .05, bevelEnabled: false }); metti(G, intonaco, 0, RH, 0, -PI / 2, 0, 0);
    for (let i = 0; i < 8; i++) { const x = -4.55 + i * 1.3, f = [-4.9, -3.4, -4.6, -2.5, -1.5, -3.0, -5.1, -4.2][i]; box(.13, .20, RZ - f, travi, x, RH + .12, (RZ + f) / 2, (r() - .5) * .012, 0, (r() - .5) * .05); }
    for (let i = 0; i < 9; i++) { const x = -4.4 + r() * 8.8, z = -1.2 - r() * 1.3; if (x > .1 && x < 1.9) continue; box(.055, .012, .7 + r() * .8, legno, x, RH - .14 - r() * .22, z, -.35 - r() * .5, (r() - .5) * .5, 0); }
    box(.16, .20, 3.6, travi, 3.55, .98, -3.95, .52, .30, .1);   // quello caduto, appoggiato al moncone
  }
  await tick();

  /* ---- il letto, la sedia girata verso il mare, i mattoni caduti ---- */
  { const M = new T.Matrix4().makeRotationY(.10).setPosition(-3.95, 0, -.55);
    for (const [z, h] of [[-1.0, .92], [1.0, 1.22]]) { for (const k of [-1, 1]) { tubo([[k * .46, 0, z], [k * .46, h, z]], .021, ferro, M, 3); metti(new T.SphereGeometry(.036, 12, 8), ferro, k * .46, h + .02, z, 0, 0, 0, M); } tubo([[-.46, h - .12, z], [-.2, h + .06, z], [.2, h + .06, z], [.46, h - .12, z]], .016, ferro, M); tubo([[-.46, .42, z], [.46, .42, z]], .016, ferro, M, 3); for (let i = 1; i < 6; i++) tubo([[-.46 + i * .153, .42, z], [-.46 + i * .153, h - .12 + sin(i / 6 * PI) * .17, z]], .009, ferro, M, 3, 6); }
    for (const k of [-1, 1]) box(.03, .05, 2, ferro, k * .46, .36, 0, 0, 0, 0, M);
    const mat = new T.BoxGeometry(.92, .17, 1.94, 12, 2, 24), a = mat.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); a.setY(i, a.getY(i) - .035 * Math.exp(-((x * 3) ** 2 + ((z - .1) * 1.6) ** 2)) + .006 * sin(x * 17 + z * 9)); } mat.computeVertexNormals(); metti(mat, lenzuolo, 0, .47, 0, 0, 0, 0, M);
    const cu = new T.SphereGeometry(.30, 20, 12).scale(1.12, .28, .66); metti(cu, lenzuolo, .02, .60, .70, .05, .12, 0, M);
    // il lenzuolo tirato via: scende dal letto e striscia verso il mare
    const pa = new T.PlaneGeometry(1.0, 2.5, 20, 40), b = pa.attributes.position; for (let i = 0; i < b.count; i++) { const u = b.getX(i), v = .5 - b.getY(i) / 2.5, x = -.35 + v * 2.35, giu = T.MathUtils.smoothstep(x, .42, .58), h = .585 * (1 - giu) + .018, on = .022 * sin(u * 19 + v * 5) + .014 * sin(u * 41 + v * 9); b.setXYZ(i, x - giu * .16, h + abs(on) * (.7 + giu), u * (1 - v * .25) - .28 - v * v * .9 + on * .8 * giu); } pa.computeVertexNormals(); metti(pa, materia('stoffa', 0x5e2420, { scala: 9, lato: T.DoubleSide }), 0, 0, 0, 0, 0, 0, M); }
  { const M = new T.Matrix4().makeRotationY(2.85).setPosition(-2.75, 0, -4.15); for (const [x, z] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) box(.032, .42, .032, legno, x, .21, z, 0, 0, 0, M); box(.42, .03, .42, legno, 0, .43, 0, 0, 0, 0, M); for (const k of [-1, 1]) box(.032, .52, .028, legno, k * .17, .69, -.19, -.09, 0, 0, M); for (const y of [.62, .76, .90]) box(.36, .055, .018, legno, 0, y, -.185 - (y - .45) * .09, -.09, 0, 0, M); }
  for (let i = 0; i < (hi ? 90 : 55); i++) { const lato = r(), x = lato < .62 ? (r() - .5) * 9.2 : (r() < .5 ? -1 : 1) * (2.6 + r() * 2), z = -RZ + .25 + r() ** 2.4 * 2.0; if (hypot(x - BX, z - BZ) < .9 || (x > .9 && x < 3.0 && z > -3.9)) continue; const s = .5 + r() * .5; box(.24 * s, .078 * (s < .7 ? 1.2 : 1), .115, mattoni, x, .04, z, (r() - .5) * .5, r() * 6.3, (r() - .5) * .3); }
  await tick();

  /* ---- LA CASA DI BAMBOLA: senza facciata, le quattro stanze del gioco accese ---- */
  const casetta = new T.Group(), cP = [], luci = []; casetta.position.set(CAX, 0, CAZ); casetta.rotation.y = -.52; casetta.scale.setScalar(.86); g.add(casetta);
  { const W = 1.62, H = .70, D = .58, S0 = 24, tav = materia('vernice', 0x55524a, { scala: 6 }), scu = materia('legno', 0x2c1c14, { scala: 9 }), teg = materia('vernice', 0x3a1916, { scala: 7 }), M0 = new T.Matrix4(), c = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const G = new T.BoxGeometry(w, h, d).toNonIndexed(); G.deleteAttribute('uv'); G.applyMatrix4(M0.makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)); cP.push([m, G]); }, geo = (G, m, x, y, z, rx = 0, ry = 0, rz = 0) => { G = G.index ? G.toNonIndexed() : G; G.deleteAttribute('uv'); G.applyMatrix4(M0.makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z)); cP.push([m, G]); };
    const y0 = .10; c(W + .16, .06, D + .20, scu, 0, .03, .03); c(W + .08, .045, D + .10, tav, 0, .08, .0);
    for (const k of [-1, 1]) { c(.035, H * 2 + .06, D, tav, k * W / 2, y0 + H, 0); c(.055, H * 2 + .06, .05, tav, k * (W / 2), y0 + H, D / 2 + .005); } c(W, H * 2, .025, tav, 0, y0 + H, -D / 2 - .012);
    for (const y of [0, 1, 2]) { c(W, .03, D, scu, 0, y0 + y * H, 0); c(W + .04, .05, .03, tav, 0, y0 + y * H, D / 2 + .008); } c(.026, H * 2, D - .01, tav, 0, y0 + H, 0); c(.045, H * 2, .03, tav, 0, y0 + H, D / 2 + .006);
    // il tetto: due falde di tegole, l'abbaino con la finestra rossa, il camino
    const an = .74, fl = (W / 2 + .16) / cos(an); geo(new T.ExtrudeGeometry(new T.Shape([V2(-W / 2, 0), V2(W / 2, 0), V2(0, W / 2 * Math.tan(an))]), { depth: .03, bevelEnabled: false }), tav, 0, y0 + H * 2, -D / 2); geo(new T.ExtrudeGeometry(new T.Shape([V2(-W / 2, 0), V2(W / 2, 0), V2(0, W / 2 * Math.tan(an))]), { depth: .03, bevelEnabled: false }), tav, 0, y0 + H * 2, D / 2 - .05);
    for (const k of [-1, 1]) for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) { const t = (i + .5) / 10 * fl, x = k * (W / 2 + .16 - t * cos(an)), y = y0 + H * 2 - .16 * Math.tan(an) + t * sin(an) + .012, st = (r() - .5) * .03; if (r() < .035) continue; c(fl / 10 + .022, .012, (D + .16) / 9 - .005, teg, x, y + r() * .004, -(D + .16) / 2 + (j + .5) * (D + .16) / 9 + (i % 2 ? .012 : -.012), st, 0, -k * an + k * .10); }
    c(.05, .035, D + .20, scu, 0, y0 + H * 2 + W / 2 * Math.tan(an) + .035, 0); c(.13, .42, .13, mattoni, .42, y0 + H * 2 + .52, -.10); c(.16, .03, .16, scu, .42, y0 + H * 2 + .74, -.10);
    const rossa = new T.Mesh(new T.CircleGeometry(.085, 28), new T.MeshBasicMaterial({ color: 0xc8180c })); rossa.position.set(0, y0 + H * 2 + .30, D / 2 - .016); casetta.add(rossa); geo(new T.TorusGeometry(.092, .013, 8, 28), scu, 0, y0 + H * 2 + .30, D / 2 - .015); c(.012, .17, .012, scu, 0, y0 + H * 2 + .30, D / 2 - .010); c(.17, .012, .012, scu, 0, y0 + H * 2 + .30, D / 2 - .010); luci.push(rossa.material);
    // dentro: gli stessi muri e pavimenti del gioco, in piccolo
    const st = [['camera', -1, 1, 0x39434a, 0x453e35, 'assi', 0x46301f, 0xff9a48], ['salotto', 1, 1, 0x521f1b, 0x24140f, 'assi', 0x33200f, 0xc8d8e4], ['cucina', -1, 0, 0x5c5232, 0x4a4a3e, 'piastrelle', 0x67624f, 0xffb060], ['bagno', 1, 0, 0x3a4e4a, 0x5c5e56, 'piastrelle', 0x59625f, 0xb8e8d4]];
    for (const [nome, sx, su, co, co2, pa, cp, lu] of st) {
      const x0 = sx * W / 4, yy = y0 + su * H + .016, w = W / 2 - .045, mu = materia('parete', co, { b: co2, scala: S0 }), pv = materia(pa, cp, { b: 0x33291f, v: [3.6, 1], scala: S0 }); mu.emissive.setHex(lu); mu.emissiveIntensity = .035; mu.userData.mini = pv.userData.mini = 1; pv.emissive.setHex(lu); pv.emissiveIntensity = .02;
      geo(new T.PlaneGeometry(w, H - .03).translate(0, (H - .03) / 2, 0), mu, x0, yy, -D / 2 + .004); for (const k of [-1, 1]) geo(new T.PlaneGeometry(D - .02, H - .03).translate(0, (H - .03) / 2, 0), mu, x0 + k * w / 2, yy, 0, 0, -k * PI / 2); geo(new T.PlaneGeometry(w, D - .02), pv, x0, yy + .002, 0, -PI / 2);
      const L = new T.MeshBasicMaterial({ color: lu, toneMapped: false }); L.userData.base = new T.Color(lu); L.userData.nome = nome; luci.push(L); const st2 = materia('stoffa', 0x561f1b, { scala: S0 }), bi = materia('ceramica', 0x8f8c80, { scala: S0 }), q = (w, h, d, m, x, y, z, ry = 0) => c(w, h, d, m, x0 + x, yy + y, z, 0, ry), lam = (x, y, z, R = .026) => geo(new T.SphereGeometry(R, 14, 10), L, x0 + x, yy + y, z);
      if (nome === 'camera') { q(.26, .035, .36, scu, -.17, .10, -.08); q(.25, .05, .34, bi, -.17, .14, -.08); q(.255, .02, .22, st2, -.17, .172, -.02); q(.27, .22, .02, scu, -.17, .15, -.265); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q(.018, .10, .018, scu, -.17 + a * .115, .05, -.08 + b * .16); q(.10, .13, .10, scu, .06, .065, -.20); geo(new T.ConeGeometry(.045, .05, 16, 1, true), L, x0 + .06, yy + .205, -.20); q(.18, .42, .12, scu, .24, .21, -.21); q(.003, .38, .004, materia('plastica', 0x050404, { scala: 9 }), .24, .21, -.148); }
      else if (nome === 'salotto') { q(.40, .07, .16, st2, .08, .08, -.17); q(.40, .17, .05, st2, .08, .16, -.24); for (const k of [-1, 1]) q(.05, .13, .17, st2, .08 + k * .20, .10, -.17); q(.20, .015, .11, scu, .05, .085, .03); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q(.012, .08, .012, scu, .05 + a * .085, .04, .03 + b * .04); q(.10, .13, .16, scu, -.29, .065, .02, .5); q(.12, .13, .17, scu, -.29, .20, .02, .5); { const o = new T.Mesh(new T.PlaneGeometry(.13, .095), L); o.position.set(x0 - .29 + .062 * cos(.5) + .001, yy + .20, .02 - .062 * sin(.5) + .001); o.rotation.y = PI / 2 + .5; casetta.add(o); } }
      else if (nome === 'cucina') { q(.40, .20, .12, bi, -.14, .10, -.21); q(.41, .014, .13, scu, -.14, .205, -.21); q(.34, .13, .08, bi, -.14, .50, -.24); q(.15, .38, .14, bi, .27, .19, -.20); q(.006, .36, .008, scu, .20, .19, -.128); q(.24, .014, .17, scu, -.02, .20, .06); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) q(.014, .19, .014, scu, -.02 + a * .10, .10, .06 + b * .065); lam(-.02, .52, .04); q(.004, .14, .004, scu, -.02, .60, .04); }
      else { geo(new T.SphereGeometry(.12, 22, 12, 0, PI * 2, PI / 2, PI / 2).scale(1.55, .85, .72), bi, x0 - .12, yy + .15, -.15); geo(new T.TorusGeometry(.12, .010, 8, 28).rotateX(PI / 2).scale(1.55, 1, .72), bi, x0 - .12, yy + .152, -.15); geo(new T.CylinderGeometry(.020, .036, .17, 14), bi, x0 + .25, yy + .085, -.20); geo(new T.CylinderGeometry(.062, .034, .045, 20), bi, x0 + .25, yy + .19, -.19); q(.15, .012, .012, L, .25, .47, -.275); q(.13, .17, .006, materia('metallo', 0x8a9698, { v: [0, .2], scala: S0 }), .25, .35, -.28); q(.09, .11, .06, bi, .06, .19, -.25); geo(new T.CylinderGeometry(.045, .030, .10, 16), bi, x0 + .06, yy + .05, -.20); }
    }
    const per = new Map(); for (const [m, G] of cP) { if (!per.has(m)) per.set(m, []); per.get(m).push(G); } per.forEach((L, m) => { const o = new T.Mesh(mergeGeometries(L, false), m); o.castShadow = !m.userData.mini && !m.isMeshBasicMaterial; o.receiveShadow = true; L.forEach(q => q.dispose()); casetta.add(o); }); }
  const lCasa = new T.PointLight(0xffc08c, 2.4, 4.5, 1.6); lCasa.position.set(.05, .95, .85); casetta.add(lCasa);
  await tick();

  /* ---- tutto quello che sta fermo: un disegno per materia ---- */
  parti.forEach((L, m) => { const o = new T.Mesh(mergeGeometries(L, false), m); o.castShadow = true; o.receiveShadow = m !== travi && m !== legno; L.forEach(q => q.dispose()); g.add(o); });

  /* ---- LUI: il corpo, la testa che si gira, il coniglio bianco ---- */
  const colpo = { value: 0 }, nero = ombra(U, { colpo }), lui = new T.Group(), collo = new T.Group(); lui.position.set(BX, 0, BZ); lui.rotation.y = .95; g.add(lui); const corpo = new T.Mesh(F.corpo, nero), testa = new T.Mesh(F.testa, nero); collo.position.set(0, .995, .022); collo.add(testa); lui.add(corpo, collo); corpo.castShadow = testa.castShadow = true;
  { const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); corpo.customDepthMaterial = testa.customDepthMaterial = d; }
  const rosso = new T.MeshBasicMaterial({ color: 0xff2414, toneMapped: false }), occhi = [-1, 1].map(k => { const o = new T.Mesh(new T.SphereGeometry(.0105, 14, 10), rosso); o.scale.set(1.35, .75, .6); o.position.set(k * .036, .106, .102); testa.add(o); return o; }), alo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), q = f.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,70,40,1)'); q.addColorStop(.25, 'rgba(255,24,12,.5)'); q.addColorStop(1, 'rgba(255,0,0,0)'); f.fillStyle = q; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })(), aloni = [-1, 1].map(k => { const s = new T.Sprite(new T.SpriteMaterial({ map: alo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.scale.setScalar(.05); s.position.set(k * .036, .106, .122); testa.add(s); return s; });
  const pelo = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .85, emissive: 0xffffff, emissiveIntensity: .16 }); pelo.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 aM;varying vec2 vM;varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vQ=position;'); s.fragmentShader = 'varying vec2 vM;varying vec3 vQ;\n' + RUM + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat pe=n1(vec2(vQ.x*420.,vQ.y*160.)+vQ.z*300.);vec3 co=vec3(.60,.575,.55)*(.66+.5*pe);if(vM.x>3.5&&vM.x<4.5)co=vec3(.50,.05,.05);if(vM.x>2.5&&vM.x<3.5)co=vec3(.05,.002,.002);co*=.25+.75*vM.y;diffuseColor.rgb=co;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=diffuseColor.rgb;'); };
  const coniglio = new T.Mesh(F.coniglio, pelo); coniglio.scale.setScalar(1.18); coniglio.position.set(0, .752, .262); coniglio.rotation.y = PI * .92; coniglio.castShadow = true; lui.add(coniglio);

  /* ---- fuori: il cielo, la luna, il mare, l'altro ---- */
  const cielo = new T.Mesh(new T.SphereGeometry(620, 40, 24), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float uT;${RUM}${ARIA}void main(){vec3 v=normalize(d);vec3 c=aria(v);vec2 q=v.xz/(abs(v.y)+.16);float n=fb(q*1.15+vec2(uT*.010,0.)),n2=fb(q*2.6+vec2(uT*.016,3.)+n);float nu=smoothstep(.40,.74,n*.6+n2*.45);float a=max(0.,dot(v,uL));c=mix(c,c*.32+vec3(.055,.030,.030)*pow(a,3.)+vec3(.26,.22,.20)*pow(a,26.)*(1.-n2),nu*.88*smoothstep(-.02,.10,v.y));vec2 sq=v.xy/v.z*120.,s=floor(sq);float st=step(.993,h1(s))*smoothstep(.22,.02,length(fract(sq)-.5))*step(v.z,0.)*(1.-nu)*smoothstep(.12,.4,v.y);c+=st*.6*(.6+.4*sin(uT*2.+h1(s+3.)*40.));gl_FragColor=vec4(c,1.);}` })); cielo.renderOrder = -10; g.add(cielo);
  const luna = new T.Mesh(new T.PlaneGeometry(44, 44), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float uT;${RUM}void main(){vec2 p=u*1.47;float r=length(p);vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));float m=fb(p*2.2+4.),m2=fb(p*6.+1.);/* le macchie: un coniglio accucciato */float co=min(length((p-vec2(.08,-.22))*vec2(1.,1.25))-.38,min(length(p-vec2(-.28,.13))-.20,min(length((p-vec2(-.10,.46))*mat2(.86,.5,-.5,.86)*vec2(2.6,.72))-.26,length((p-vec2(.12,.42))*mat2(.72,.69,-.69,.72)*vec2(2.7,.72))-.26)));float ma=smoothstep(.10,-.06,co+(m2-.5)*.22);vec3 c=vec3(.98,.93,.86)*(.62+.5*m2)*(.72+.28*n.z);c*=1.-ma*.46;c*=1.-.25*smoothstep(.45,.7,m);float al=smoothstep(1.,.975,r);float g=exp(-max(0.,r-1.)*5.5)*.30*(1.-al)*smoothstep(1.47,1.1,r);gl_FragColor=vec4(c*al*1.5+vec3(.62,.54,.48)*g,max(al,g));}` })); luna.position.copy(LUNA); luna.lookAt(0, 1.6, 2); luna.renderOrder = -8; g.add(luna);
  const mare = new T.Mesh(new T.PlaneGeometry(1240, 610, 1, 1), new T.ShaderMaterial({ uniforms: U, fog: false, vertexShader: 'varying vec3 w,o;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;o=cameraPosition;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying vec3 w,o;uniform float uT;${RUM}${ARIA}
    void main(){vec3 v=normalize(w-o);float di=length(w-o);vec2 p=w.xz;float k=exp(-di*.006);vec2 e=vec2(.06+di*.004,0.);
    #define H(q) (n1((q)*vec2(.10,.24)+vec2(uT*.05,uT*.16))*1.6+n1((q)*vec2(.31,.70)+vec2(-uT*.10,uT*.34))*.55+n1((q)*vec2(1.1,2.3)+vec2(uT*.2,uT*.7))*.16*k)
    float h=H(p);vec3 n=normalize(vec3(-(H(p+e.xy)-h)/e.x*.30,1.,-(H(p+e.yx)-h)/e.x*.30));vec3 R=reflect(v,n);R.y=abs(R.y);float fr=.03+.97*pow(1.-max(0.,dot(-v,n)),5.);
    vec3 c=mix(vec3(.004,.007,.010),aria(normalize(R)),fr*.85);float s=max(0.,dot(normalize(R),uL));c+=vec3(1.,.90,.80)*(pow(s,420.)*3.2+pow(s,60.)*.34)*(.5+.5*k);
    vec2 g=p-vec2(46.,-206.);float cr=exp(-abs(length(g*vec2(1.,1.6))-30.-3.*sin(uT*.5))*.16)*smoothstep(.45,.7,n1(p*.22+uT*.1));c+=vec3(.20,.17,.16)*cr*.6;
    vec3 or=aria(normalize(vec3(v.x,.004,v.z)));c=mix(c,or,smoothstep(150.,430.,di)*.97);gl_FragColor=vec4(c,1.);}` })); mare.rotation.x = -PI / 2; mare.position.set(0, MARE, -310); g.add(mare);
  /* il grande: la stessa sagoma, 132 volte. Respira piano; ogni tanto apre gli occhi */
  const lontano = new T.ShaderMaterial({ uniforms: { ...U, uP: { value: LUNA } }, fog: false, vertexShader: 'varying vec3 w,n,o;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=mat3(modelMatrix)*normal;o=cameraPosition;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `varying vec3 w,n,o;uniform float uT;uniform vec3 uP;${RUM}${ARIA}void main(){vec3 v=normalize(w-o),N=normalize(n);vec3 a=aria(normalize(vec3(v.x,max(.01,v.y),v.z)));vec3 L=uP+vec3(0.,o.y-1.6,0.)-w;float d=length(L);float lu=max(0.,dot(N,L/d))*exp(-d*.030),f=pow(1.-abs(dot(N,v)),3.6);float ne=smoothstep(26.,-8.,w.y-o.y+6.+7.*fb(w.xz*.02+uT*.03));vec3 c=vec3(.004,.004,.006)+a*.035;c+=vec3(.95,.84,.74)*(lu*lu*.34+f*(.012+.85*exp(-d*.034)));c=mix(c,a*.95,ne*.90);gl_FragColor=vec4(c,1.);}` });
  const grande = new T.Group(), gCollo = new T.Group(), SG = 132; grande.scale.setScalar(SG); grande.rotation.y = -PI / 2 + .16; { const f = V(0, 0, .285 * SG).applyAxisAngle(V(0, 1, 0), grande.rotation.y); grande.position.set(LUNA.x - f.x, LUNA.y - 14.5 - .755 * SG, LUNA.z - f.z); } const gC = new T.Mesh(F.corpo, lontano), gT = new T.Mesh(F.testa, lontano); gCollo.position.set(0, .995, .022); gCollo.add(gT); grande.add(gC, gCollo); g.add(grande); gC.frustumCulled = gT.frustumCulled = false;
  const gOcchi = [-1, 1].map(k => { const o = new T.Mesh(new T.SphereGeometry(.0085, 12, 8), new T.MeshBasicMaterial({ color: 0xd01408, fog: false, transparent: true, opacity: 0 })); o.scale.set(1.5, .55, .6); o.position.set(k * .036, .106, .103); gT.add(o); return o; });

  /* ---- la tenda strappata che il vento muove ---- */
  const tenda = new T.Mesh(new T.PlaneGeometry(1.5, 3.1, 30, 34).translate(.75, -1.55, 0), new T.ShaderMaterial({ uniforms: U, transparent: true, side: T.DoubleSide, depthWrite: false, vertexShader: `varying vec2 u;varying float on;uniform float uT;void main(){u=uv;vec3 q=position;float g=1.-uv.y,x=uv.x;float w=sin(x*16.+uT*1.3-g*2.)*.055+sin(x*31.-uT*2.1+g*4.)*.018;q.z+=w*(.45+g)+g*g*(.55+.40*sin(uT*.55)+.16*sin(uT*1.7+g*3.));q.x=q.x*(1.-g*.18)+g*g*(.22+.18*sin(uT*.8+1.));q.y+=g*g*.16*(1.+sin(uT*.55));on=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`, fragmentShader: `varying vec2 u;varying float on;uniform float uT;${RUM}void main(){float g=1.-u.y;float st=n1(vec2(u.x*9.,u.y*22.)+4.)*.6+n1(vec2(u.x*31.,u.y*60.))*.4;float buchi=smoothstep(.62,.66,st+g*.10);float orlo=smoothstep(.0,.05,u.y-.05*n1(vec2(u.x*14.,2.))-.09*n1(vec2(u.x*4.,8.)))*smoothstep(0.,.03,u.x)*smoothstep(1.,.93+.05*n1(vec2(u.y*20.,1.)),u.x);float tr=.5+.5*sin(u.x*620.)*sin(u.y*1250.);vec3 c=vec3(.17,.155,.15)*clamp(.62+on*3.2,.25,1.)*(.8+.3*n1(u*vec2(6.,3.)));c=mix(c,vec3(.12,.05,.04),smoothstep(.55,.8,n1(u*vec2(3.,5.)+9.))*.5);float a=(.70+.12*tr)*orlo*(1.-buchi);if(a<.02)discard;gl_FragColor=vec4(c,a);}` })); tenda.position.set(-3.95, 3.62, -RZ + .32); g.add(tenda);
  { const o = new T.Mesh(new T.CylinderGeometry(.016, .016, 2.1, 8).rotateZ(PI / 2), ferro); o.position.set(-3.3, 3.64, -RZ + .32); o.rotation.z = -.05; g.add(o); }

  /* ---- i disegni appesi a un filo, sul muro a destra ---- */
  const TL = new T.TextureLoader(), DIS = ['13', '3', '9', 'pasaggio', '10'], base = new URL('../opere/', import.meta.url).href;
  { const zz = i => -2.7 + i * 1.12, yy = z => 1.98 - .10 * cos((z + .46) / 3.2 * PI / 2); const pt = []; for (let i = 0; i <= 16; i++) { const z = -3.4 + i / 16 * 5.9; pt.push(V(RX - .07, yy(z), z)); } const f = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pt), 40, .0045, 5), new T.MeshStandardMaterial({ color: 0x6a1410, roughness: .8 })); g.add(f);
    DIS.forEach((k, i) => { const z = zz(i), m = new T.MeshStandardMaterial({ color: 0x8f8a80, roughness: .92, side: T.DoubleSide }), o = new T.Mesh(new T.PlaneGeometry(.80, .56, 10, 6), m), a = o.geometry.attributes.position; for (let j = 0; j < a.count; j++) { const y = a.getY(j), x = a.getX(j); a.setZ(j, .05 * ((.28 - y) / .56) ** 2 * (1 + .6 * sin(i * 3 + x * 5))); } o.geometry.computeVertexNormals(); const p = new T.Group(); p.position.set(RX - .075, yy(z), z); p.rotation.y = -PI / 2; o.position.y = -.29; p.add(o); p.userData.d = i; for (const s of [-1, 1]) { const mo = new T.Mesh(new T.BoxGeometry(.018, .065, .022), legno); mo.position.set(s * .27, -.012, .006); p.add(mo); } g.add(p); fogli.push(p);
      TL.load(`${base}${hi ? 'desktop' : 'telefono'}/${k}.webp`, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const c = t.image, R = c.width / c.height, w = R > 1 ? .80 : .56 * R * 1.0, h = R > 1 ? .80 / R : .56; o.scale.set(w / .80, h / .56, 1); o.position.y = -h / 2 - .01; m.map = t; m.color.setHex(0xd8d2c6); m.needsUpdate = true; }); }); }

  /* ---- la lampadina ---- */
  const cavo = new T.Group(); cavo.position.set(.62, RH + .02, BZ + .30); g.add(cavo); const LU = 1.42; { const f = new T.Mesh(new T.CylinderGeometry(.007, .007, LU, 6).translate(0, -LU / 2, 0), new T.MeshStandardMaterial({ color: 0x0c0a0a, roughness: .7 })), po = new T.Mesh(new T.CylinderGeometry(.021, .027, .085, 14).translate(0, -LU - .03, 0), new T.MeshStandardMaterial({ color: 0x1c1512, roughness: .5, metalness: .5 })); cavo.add(f, po); }
  const vetro = new T.Mesh(new T.LatheGeometry([[.0, -.125], [.022, -.122], [.041, -.104], [.047, -.078], [.040, -.048], [.022, -.018], [.018, 0]].map(q => V2(...q)), 22).translate(0, -LU - .07, 0), new T.MeshPhysicalMaterial({ color: 0xffd8a0, roughness: .05, transparent: true, opacity: .34, emissive: 0xff9c3c, emissiveIntensity: .5, depthWrite: false })), filamento = new T.Mesh(new T.TorusGeometry(.014, .0026, 6, 18, PI).translate(0, -LU - .145, 0), new T.MeshBasicMaterial({ color: 0xffe0a8, toneMapped: false })), aLu = new T.Sprite(new T.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const f = c.getContext('2d'), q = f.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,214,150,.95)'); q.addColorStop(.10, 'rgba(255,170,84,.42)'); q.addColorStop(.4, 'rgba(255,130,50,.10)'); q.addColorStop(1, 'rgba(255,110,30,0)'); f.fillStyle = q; f.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })(), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); aLu.scale.setScalar(.95); aLu.position.y = -LU - .15; cavo.add(vetro, filamento, aLu);
  const lampo = new T.PointLight(0xffb070, 8, 9, 1.6); lampo.userData.prio = 2; g.add(lampo);

  /* ---- le luci ---- */
  const sole = new T.DirectionalLight(0xd8cfc4, hi ? 1.9 : 1.15); sole.position.copy(LUNA).normalize().multiplyScalar(18).add(V(0, 1, 0)); sole.target.position.set(0, 0, -.5); sole.castShadow = hi; sole.shadow.mapSize.set(2048, 2048); Object.assign(sole.shadow.camera, { left: -6.5, right: 6.5, top: 5.5, bottom: -5.5, near: 6, far: 32 }); sole.shadow.bias = -.0006; sole.shadow.normalBias = .06; g.add(sole, sole.target);
  g.add(new T.HemisphereLight(0x56626c, 0x2a1c18, 1.35));

  /* ---- l'ascensore alle spalle: chiuso ---- */
  const acciaio = materia('metallo', 0x85888c, { v: [0, .6], scala: 4 }), ante = [-1, 1].map(k => { const a = new T.Mesh(new T.BoxGeometry(.69, 2.3, .05), acciaio); a.position.set(k * .349, 1.15, RZ + .12); a.receiveShadow = true; g.add(a); return a; }); const lAsc = new T.PointLight(0xc8d4f0, 2.2, 4, 1.6); lAsc.position.set(0, 2.1, RZ - .5); g.add(lAsc); { const s = new T.Mesh(new T.PlaneGeometry(.34, .10), new T.MeshBasicMaterial({ color: 0xb01c10 })); s.position.set(0, 2.53, RZ - .10); s.rotation.y = PI; g.add(s); }

  /* ---- il conto, col gesso: le stanze che hai fatto ---- */
  const cC = document.createElement('canvas'); cC.width = 1024; cC.height = 512; const cT = new T.CanvasTexture(cC); cT.colorSpace = T.SRGBColorSpace; cT.anisotropy = 4;
  const conto = new T.Mesh(new T.PlaneGeometry(1.9, .95), new T.MeshStandardMaterial({ map: cT, transparent: true, roughness: 1, emissive: 0xffffff, emissiveMap: cT, emissiveIntensity: .25, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); conto.rotation.y = PI / 2; conto.position.set(-RX + .034, 1.75, 2.55); g.add(conto); let fatto = -1;
  function segnaConto() {
    const n = +(localStorage.getItem(RECORD) || 0); if (n === fatto) return; fatto = n; const f = cC.getContext('2d'), r = rng(1663); f.clearRect(0, 0, 1024, 512); f.lineCap = 'round';
    const gesso = (a, b, c, d, w) => { for (let k = 0; k < 3; k++) { f.strokeStyle = `rgba(228,224,212,${.28 + r() * .3})`; f.lineWidth = w * (.4 + r() * .6); f.beginPath(); f.moveTo(a + (r() - .5) * 3, b + (r() - .5) * 3); f.quadraticCurveTo((a + c) / 2 + (r() - .5) * 8, (b + d) / 2 + (r() - .5) * 8, c + (r() - .5) * 4, d + (r() - .5) * 4); f.stroke(); } };
    f.save(); f.translate(44, 92); f.rotate(-.04); f.font = '600 62px Inconsolata,Consolas,monospace'; f.fillStyle = 'rgba(228,224,212,.80)'; let x = 0; for (const ch of n ? 'stanze' : 'nessuna stanza') { f.save(); f.translate(x, (r() - .5) * 9); f.rotate((r() - .5) * .16); f.fillText(ch, 0, 0); f.restore(); x += 38 + r() * 5; } f.restore();
    const gr = Math.ceil(n / 5), k0 = min(1, 3 / Math.ceil(gr / 8)); for (let i = 0; i < gr; i++) { const x = 54 + i % 8 * 118 + (r() - .5) * 8, y = 150 + Math.floor(i / 8) * 122 * k0 + (r() - .5) * 8, h = 96 * k0, q = min(5, n - i * 5); for (let s = 0; s < min(4, q); s++) gesso(x + s * 20, y, x + s * 20 + (r() - .5) * 7, y + h, 8); if (q === 5) gesso(x - 12, y + h * .8, x + 76, y + h * .2, 8); }
    // polvere di gesso
    f.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { f.fillStyle = `rgba(0,0,0,${.2 + r() * .5})`; f.fillRect(r() * 1024, r() * 512, 1 + r() * 3, 1 + r() * 2); } f.globalCompositeOperation = 'source-over'; cT.needsUpdate = true;
  }
  segnaConto();

  /* ---- la polvere nell'aria ---- */
  const nP = hi ? 170 : 80, pP = new Float32Array(nP * 3); for (let i = 0; i < nP; i++) { pP[i * 3] = (r() - .5) * 9; pP[i * 3 + 1] = r() * 3.4; pP[i * 3 + 2] = -5 + r() * 9; } const pG = new T.BufferGeometry(); pG.setAttribute('position', new T.BufferAttribute(pP, 3)); const polvere = new T.Points(pG, new T.PointsMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const f = c.getContext('2d'), q = f.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = q; f.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })(), color: 0xb8a48c, size: .022, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })); polvere.raycast = () => { }; g.add(polvere);
  for (const o of [cielo, luna, mare, gC, gT, ...gOcchi, aLu, tenda, ...aloni]) o.raycast = () => { };

  const q1 = V(), gira = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; }; let attento = 0, tremola = 0, spento = 0;
  return {
    g, lui, corpo, testa, coniglio, casetta, ante, segnaConto, colpo, fogli,
    scontri: [{ x: BX, z: BZ, w: .5, d: .5 }, { x: CAX, z: CAZ, w: 1.6, d: 1.3 }, { x: -3.95, z: -.55, w: 1.15, d: 2.3 }, { x: -2.75, z: -4.15, w: .5, d: .5 }, { x: 3.5, z: -4.1, w: .9, d: 2.6 }],
    /* parla: 0-1 quanto ti sta guardando; cam: dove sei (coordinate della stanza) */
    anima(t, dt, cam, parla) {
      uT.value = t; colpo.value = max(0, colpo.value - dt * 1.8);
      cavo.rotation.set(cos(t * .71) * .05, 0, sin(t * .93) * .075); q1.set(0, -LU - .15, 0).applyEuler(cavo.rotation).add(cavo.position); lampo.position.copy(q1).add(V(0, -.05, .12));
      if ((spento -= dt) < 0) { spento = tremola ? 2.5 + Math.random() * 9 : .04 + Math.random() * .10; tremola = tremola ? 0 : 1; if (tremola && Math.random() < .4) spento = .05; } const lu = (tremola ? .30 : 1) * (.96 + .04 * sin(t * 37)); lampo.intensity = 8 * lu; vetro.material.emissiveIntensity = .5 * lu; filamento.material.color.setRGB(1.6 * lu, 1.1 * lu, .6 * lu); aLu.material.opacity = lu;
      // le quattro stanzette: la tele del salotto e il neon del bagno
      for (const m of luci) { const b = m.userData.base; if (!b) continue; const k = m.userData.nome === 'salotto' ? .7 + .3 * sin(t * 19) * sin(t * 7.3) : m.userData.nome === 'bagno' ? (sin(t * 31) * sin(t * 13.7) > .6 ? .25 : 1) : .95 + .05 * sin(t * 9); m.color.copy(b).multiplyScalar(k); } lCasa.intensity = 2.4 * (.94 + .06 * sin(t * 8.3) * sin(t * 3.1));
      // lui: sta chino sul coniglio; quando ti avvicini alza la testa e ti guarda
      attento += ((parla ? 1 : 0) - attento) * min(1, dt * 2.2); const k = attento * attento * (3 - 2 * attento), dx = cam.x - BX, dz = cam.z - BZ, v = Math.atan2(dx, dz), a = gira(lui.rotation.y, v, 1) - lui.rotation.y;
      lui.rotation.y = gira(lui.rotation.y, .95 * (1 - k * .55) + v * k * .55, min(1, dt * 1.4)); collo.rotation.y = max(-1.1, min(1.1, a)) * k + sin(t * .43) * .05 * (1 - k); collo.rotation.x = .50 * (1 - k) - .10 * k + sin(t * 1.1) * .012; collo.rotation.z = .05 * sin(t * .37) + .10 * k * sin(t * .5);
      corpo.scale.set(1 + .006 * sin(t * 1.5), 1 + .004 * sin(t * 1.5), 1 + .008 * sin(t * 1.5)); const sf = colpo.value * .05; lui.position.set(BX + (Math.random() - .5) * sf, 0, BZ + (Math.random() - .5) * sf);
      const ba = t % 5.3 < .13 ? .08 : 1, ap = max(.10, k) * ba; occhi.forEach(o => { o.scale.y = .75 * ap; }); aloni.forEach(o => { o.scale.setScalar((.028 + .034 * k + colpo.value * .06) * (.5 + .5 * ba)); });
      // il coniglio: annusa, muove le orecchie, ogni tanto si volta
      coniglio.rotation.y = PI * .92 + .22 * sin(t * .31) + (t % 11 < 1.2 ? .5 * sin((t % 11) / 1.2 * PI) : 0); coniglio.position.y = .752 + .0016 * sin(t * 7); coniglio.scale.set(1.18, 1.18 * (1 + .012 * sin(t * 3.4)), 1.18);
      // il grande
      gCollo.rotation.set(.52 + .035 * sin(t * .21), .05 * sin(t * .13), 0); grande.rotation.z = .006 * sin(t * .17); const og = t % 23, oa = og > 15 && og < 19.5 ? sin((og - 15) / 4.5 * PI) : 0; gCollo.rotation.y += oa * .75; gOcchi.forEach(o => { o.material.opacity = min(1, oa * 2.2); });
      polvere.position.set(.25 * sin(t * .10), .12 * sin(t * .17), .25 * cos(t * .13));
      for (const p of fogli) p.rotation.x = .05 * sin(t * (1 + p.userData.d * .13) + p.userData.d * 2) + .03;
    }
  };
}
