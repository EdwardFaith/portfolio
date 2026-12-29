/* =========================================================
   PUNKMAN — GLI OCCHI CON LA CRESTA. Un corpo da cartone tirato troppo
   in lungo, la maglia a righe, le dita che non finiscono; al posto della
   testa un occhio, e l'occhio si apre in due come il Pac-Man: dentro ci
   sono denti umani e una lingua. Da lontano la tengono chiusa e battono
   i denti; da vicino la aprono. Si muovono «a due», una posa ogni due
   disegni, e ogni tanto la testa scatta.
   Quando mordi tu diventano lividi di paura. Ognuno caccia a modo suo:
     0 ti sta dietro · 1 ti taglia la strada · 2 ti prende dall'altra
     parte · 3 ti viene addosso e poi scappa
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DIR } from './labirinto.js?v=3';
import { C, occhioTela } from './mondo.js?v=3';
import { cel, quadro, raw } from './ottanta.js?v=1';

/* giubbotto · maglia (a righe d'inchiostro) · chiodi · stivali · cresta */
const O = '#f1e6c9', TINTE = [['#e0202e', '#3dff7a'], ['#1fb6d8', '#ff3fa8'], ['#f0a81c', '#8a4cff'], ['#d83aa8', '#ffe23a'], ['#58b83a', '#ff7a2a'], ['#e8641c', '#2af0ff'], ['#7a48d8', '#ff4a5a']].map(([g, c]) => [g, O, O, '#160a10', c]);
const muto = o => { o.raycast = () => { }; return o; };

export function creaNemici(scena, hi) {
  /* ---------- i corpi: poche forme, uguali per tutti. Nere: basta la sagoma ---------- */
  const V2 = (x, y) => new T.Vector2(x, y), uni = L => mergeGeometries(L.map(q => { const k = q.pt || 0; q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); q.setAttribute('parte', new T.BufferAttribute(new Float32Array(q.attributes.position.count).fill(k), 1)); return q; })), pt = (q, k) => { q.pt = k; return q; };   // parte: 0 giubbotto, 1 maglia e calzoni, 2 chiodi, 3 stivali, 4 guanti
  const corpoG = (() => {
    const L = []; L.push(pt(new T.LatheGeometry([V2(0, .80), V2(.10, .80), V2(.125, .88), V2(.105, .98), V2(.115, 1.10), V2(.165, 1.26), V2(.20, 1.40), V2(.165, 1.49), V2(.07, 1.54), V2(.048, 1.60), V2(.05, 1.72), V2(0, 1.74)], 18).scale(1.12, 1, .80), 1));
    // il cappotto: si apre in basso, l'orlo e' strappato
    { const c = new T.CylinderGeometry(.135, .30, .62, 26, 5, true).translate(0, .66, 0), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, (.97 - y) / .62), an = Math.atan2(p.getZ(i), p.getX(i)); if (y < .37) p.setY(i, y - .02 - .17 * Math.abs(Math.sin(an * 5.5 + 1)) + .07 * Math.sin(an * 13)); p.setX(i, p.getX(i) * (1 + .10 * k * Math.sin(an * 7))); p.setZ(i, p.getZ(i) * (.78 + .12 * k * Math.cos(an * 6))); } c.computeVertexNormals(); L.push(c); }
    // le spalle, coi chiodi; il collare
    for (const s of [-1, 1]) { L.push(new T.SphereGeometry(.115, 12, 9).scale(1.15, .8, .95).translate(s * .215, 1.435, 0)); for (let i = 0; i < 4; i++) L.push(pt(new T.ConeGeometry(.034, .16 + .04 * (i % 2), 6).translate(0, .15, 0).rotateZ(-s * (.15 + i * .36)).translate(s * .215, 1.435, (i % 2 - .5) * .07), 2)); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; L.push(pt(new T.ConeGeometry(.024, .12, 5).rotateX(Math.PI / 2).rotateY(a).translate(Math.sin(a) * .105, 1.60, Math.cos(a) * .095), 2)); }
    return uni(L);
  })();
  const gambaG = uni([pt(new T.LatheGeometry([V2(0, .02), V2(.072, 0), V2(.066, -.16), V2(.050, -.34), V2(.054, -.44), V2(.042, -.62), V2(.052, -.70), V2(0, -.76)], 10).scale(1.25, 1, 1.25), 1), pt(new T.CylinderGeometry(.085, .075, .26, 12).translate(0, -.62, 0), 3), pt(new T.SphereGeometry(1, 12, 9).scale(.105, .085, .19).translate(0, -.755, .065), 3), pt(new T.BoxGeometry(.19, .045, .36).translate(0, -.815, .065), 4)]);
  const braccioG = uni([new T.LatheGeometry([V2(0, .03), V2(.050, 0), V2(.040, -.22), V2(.034, -.34), V2(.038, -.42), V2(.028, -.62), V2(0, -.64)], 9).scale(1.35, 1, 1.35), pt(new T.TorusGeometry(.050, .022, 7, 14).rotateX(Math.PI / 2).translate(0, -.60, 0), 4), pt(new T.SphereGeometry(.092, 14, 10).translate(0, -.69, 0), 4), ...[-.42, 0, .42, 1.25].map((a, i) => pt(new T.CapsuleGeometry(.021, i > 2 ? .10 : .22, 3, 7).translate(0, -(i > 2 ? .10 : .17), 0).rotateX(-.30).rotateZ(a * .8).translate(0, -.70, .01), 4)), ...[-.42, 0, .42].map(a => pt(new T.CapsuleGeometry(.017, .13, 3, 7).translate(0, -.07, 0).rotateX(-.95).translate(0, -.29, 0).rotateX(-.30).rotateZ(a * .8).translate(0, -.70, .01), 4))]).scale(1, 1.16, 1);
  /* la testa: un occhio tagliato in due all'altezza della bocca. TA: dove si taglia (0 in cima, 1 in fondo) */
  const RT = .38, TA = .62, yT = RT * Math.cos(TA * Math.PI), rT = RT * Math.sin(TA * Math.PI), fetta = (a, b) => { const q = new T.SphereGeometry(RT, hi ? 32 : 22, hi ? 16 : 11, 0, Math.PI * 2, a * Math.PI, (b - a) * Math.PI), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - (a + (1 - u.getY(i)) * (b - a))); return q; };
  const testaG = fetta(0, TA), sottoG = fetta(TA, 1);
  const giraDente = (q, a, su) => q.rotateY(a).translate(Math.sin(a) * rT * .90, yT + su, Math.cos(a) * rT * .90);
  const denti = (v, n) => { const L = [pt(new T.CircleGeometry(rT * .985, 28).rotateX(v < 0 ? Math.PI / 2 : -Math.PI / 2).translate(0, yT - v * .004, 0), 0), pt(new T.TorusGeometry(rT * .90, .030, 7, 26, Math.PI * 1.24).rotateX(Math.PI / 2).rotateY(Math.PI * .12 + Math.PI).translate(0, yT, 0), 3)]; for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) / ((n - 1) / 2), a = k * 1.62, cane = Math.abs(Math.abs(k) - .42) < .09, l = cane ? .075 : .046; L.push(pt(giraDente(new T.CapsuleGeometry(cane ? .024 : .030, l, 3, 8).scale(1, 1, .62), a, v * (l * .5 + .018)), 4)); } return L; };
  const boccaSu = uni(denti(-1, 11)), boccaGiu = uni([...denti(1, 10), pt(new T.SphereGeometry(1, 16, 10).scale(.135, .040, .26).translate(0, yT + .035, .10), 2), pt(new T.SphereGeometry(1, 14, 10).scale(.10, .17, .034).rotateX(-.30).translate(0, yT - .10, .40), 2)]);
  /* la cresta: sette punte grosse */
  const crestaG = (() => { const L = []; for (let i = 0; i < 7; i++) { const a = -.66 + i * .36, l = .42 + .28 * Math.sin((i + .6) / 7 * Math.PI), c = new T.ConeGeometry(.105, l, 8, 5).translate(0, l / 2, 0), p = c.attributes.position, q = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { const k = p.getY(j) / l; p.setZ(j, p.getZ(j) * 1.35 - k * k * .10); q.fill(.02 + 1.35 * k * k, j * 3, j * 3 + 3); } c.setAttribute('color', new T.BufferAttribute(q, 3)); L.push(c.translate(0, .33, 0).rotateX(-a)); } return uni(L); })();
  const palpebraG = new T.SphereGeometry(.402, 24, 10, 0, Math.PI * 2, 0, Math.PI * .5);
  const parti = (L, n) => cel({ numero: n, lato: T.DoubleSide, ombra: '#6a4458', def: { PARTI: '' }, altri: { uQ: { value: L.map(h => raw(h)) } } }), testa = (t, n) => cel({ numero: n, mappa: quadro(t), ombra: '#a87e86', luce: .6 });
  const paura = parti(['#2f4fd8', '#bcd4ff', '#d6ecff', '#141a5a', '#dfeaff'], .80), pauraC = cel({ colore: '#9fe4ff', numero: .86, lato: T.DoubleSide }), pauraP = cel({ colore: '#3f6cff', numero: .87, lato: T.DoubleSide }), spentoM = testa(occhioTela('#3f6cff', hi ? 384 : 192, { spento: true }), .88);
  /* l'ombra tonda per terra: stesso numero del pavimento, cosi' non prende il contorno */
  const ombraM = cel({ colore: '#0e0508', numero: .30, def: { PIATTO: '' } }), ombraG = new T.CircleGeometry(.46, 24).rotateX(-Math.PI / 2);
  const veste = TINTE.map((q, i) => { const n = .62 + i * .020; return { c: new T.Color(q[0]), testa: testa(occhioTela(q[0], hi ? 512 : 256), n + .012), cresta: cel({ colore: q[4], numero: n + .006, lato: T.DoubleSide }), pelle: parti([q[0], q[1], q[2], q[3], O], .60 + i * .004), pal: cel({ colore: q[0], numero: n + .016, lato: T.DoubleSide }) }; });
  const boccaM = parti(['#2a060c', O, '#d0263c', '#86121f', O], .82);   // 0 il buio, 2 la lingua, 3 la gengiva, 4 i denti
  function corpo(i) {
    const v = veste[i % TINTE.length], g = new T.Group(), me = (geo, mat, p = g) => { const m = muto(new T.Mesh(geo, mat)); p.add(m); return m; }, su = new T.Group(); g.add(su);
    const b = { g, v, su, corpo: me(corpoG, v.pelle, su), testa: new T.Group(), arti: [] }; b.testa.position.y = 1.98; su.add(b.testa); { const perno = () => { const q = new T.Group(), k = new T.Group(); q.position.set(0, yT, -rT * .72); k.position.set(0, -yT, rT * .72); q.add(k); b.testa.add(q); return [q, k]; }, [A, a] = perno(), [Z, z] = perno(); b.alto = A; b.basso = Z; b.apre = 0; b.occhio = me(testaG, v.testa, a); b.cresta = me(crestaG, v.cresta, a); b.pal = me(palpebraG, v.pal, a); me(boccaSu, boccaM, a); b.sotto = me(sottoG, v.testa, z); me(boccaGiu, boccaM, z); }
    for (const [geo, x, y, s] of [[gambaG, -.085, .83, 1], [gambaG, .085, .83, -1], [braccioG, -.245, 1.43, -1], [braccioG, .245, 1.43, 1]]) { const m = me(geo, v.pelle, su); if (geo === braccioG) m.rotation.z = Math.sign(x) * .13; m.position.set(x, y, 0); b.arti.push([m, s]); }
    b.luce = me(ombraG, ombraM); b.luce.position.y = .025; return b;
  }
  const corpi = [], N = [];
  let L = null, D = null, campi = new Map(), modoT = 0, caccia = false;

  function nuovi(lab, diff) {
    L = lab; D = diff; while (corpi.length < D.nemici) { const b = corpo(corpi.length); corpi.push(b); scena.add(b.g); } corpi.forEach((b, i) => { b.g.visible = i < D.nemici; }); N.length = 0; for (let i = 0; i < D.nemici; i++) N.push({ i, b: corpi[i], mente: i % 4 }); aCasa();
  }
  /* chi ti ha preso: ti viene davanti, si piega su di te, allunga le mani, e la testa si fa enorme */
  let boia = null, boiaT = 0;
  function prendi(n, p) { boia = n; boiaT = 0; let x = n.px - p.x, z = n.pz - p.z, d = Math.hypot(x, z); if (d < .25) { x = -p.dx || 0; z = -p.dz || 0; d = Math.hypot(x, z) || (z = 1); } n.bx = p.x + x / d * 1.62; n.bz = p.z + z / d * 1.62; return Math.atan2(-x, -z); }
  function aCasa() { if (boia) { boia.b.su.rotation.x = boia.b.testa.rotation.x = 0; boia = null; } modoT = D.tregua; caccia = false; N.forEach(n => { n.x = L.tana[0] + n.i % 3 - 1; n.y = L.tana[1] + (n.i / 3 | 0) % 3 - 1; Object.assign(n, { d: 3, k: 0, stato: 'gira', attesa: .6 + n.i * 1.7, morso: 0, px: 0, pz: 0, giro: Math.PI, passo: n.i, fermo: 0, vel: 0 }); n.nx = n.x; n.ny = n.y; }); }
  const campo = (x, y) => { const k = y * L.N + x; let c = campi.get(k); if (!c) { if (campi.size > 60) campi.clear(); campi.set(k, c = L.campo(x, y)); } return c; };
  const buono = (x, y) => { x = Math.max(0, Math.min(L.N - 1, Math.round(x))); y = Math.max(0, Math.min(L.N - 1, Math.round(y))); if (!L.g[y][x]) return [x, y]; for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const X = x + a, Y = y + b; if (X > 0 && Y > 0 && X < L.N - 1 && Y < L.N - 1 && !L.g[Y][X]) return [X, Y]; } return L.tana; };
  function meta(n, p, fame) {
    if (n.stato === 'mangiato') return [L.tana, 1]; const io = [p.cx, p.cy]; if (fame) return [io, -1];
    const angolo = L.occhi[n.i % 4], d = campo(...io)[n.y * L.N + n.x]; if (!caccia && d > 3) return [angolo, 1];
    if (n.mente === 1) return [buono(p.cx + p.dx * 4, p.cy + p.dz * 4), 1];
    if (n.mente === 2) { const o = N[0]; return [buono(2 * p.cx + 2 * p.dx - o.x, 2 * p.cy + 2 * p.dz - o.y), 1]; }
    if (n.mente === 3 && d < 5 && n.stufo > 0) return [angolo, 1];
    return [io, 1];
  }
  function scegli(n, p, fame) {
    const [m, segno] = meta(n, p, fame && n.stato !== 'mangiato'), c = campo(...m), op = []; n.stufo = n.mente === 3 ? ((n.stufo || 0) > -6 ? (n.stufo || 0) - 1 : 6) : 0;
    DIR.forEach(([a, b], d) => { let X = n.x + a; const Y = n.y + b; if (!L.libero(X, Y)) return; const w = X < 0 || X >= L.N; X = (X + L.N) % L.N; op.push([d, X, Y, w, c[Y * L.N + X] * segno + (d === (n.d + 2) % 4 && n.stato !== 'mangiato' ? 40 : 0) + Math.random() * (n.stato === 'mangiato' ? .1 : fame ? 2.5 : D.corsa > 3.6 ? .3 : 1.2)]); });
    if (!op.length) return; op.sort((a, b) => a[4] - b[4]); [n.d, n.nx, n.ny, n.salta] = op[0]; n.k = 0;
  }
  /* p: { x, z, cx, cy, dx, dz } del giocatore. Torna chi e' abbastanza vicino da toccarsi */
  function aggiorna(t, dt, p, fame, X, fermi) {
    const vicini = []; if (!fermi) { modoT -= dt; if (modoT < 0) { caccia = !caccia; modoT = caccia ? 17 + D.corsa * 2 : D.tregua; } }
    for (const n of N) {
      const b = n.b, pan = fame > 0 && n.stato === 'gira' && !n.salvo, man = n.stato === 'mangiato'; if (fame <= 0) n.salvo = false; let v = man ? 8 : pan ? D.corsa * .55 : D.corsa * (1 + n.i * .012); if (n.fermo > 0) { n.fermo -= dt; v = 0; } if (n.attesa > 0) { n.attesa -= fermi ? 0 : dt; v = 0; } if (fermi) v = 0; n.vel += (v - n.vel) * Math.min(1, dt * 8);
      if (v) { n.k += n.vel * dt / C; if (n.x === n.nx && n.y === n.ny || n.k >= 1) { const resto = Math.max(0, n.k - 1); n.x = n.nx; n.y = n.ny; if (man && n.x === L.tana[0] && n.y === L.tana[1]) { n.stato = 'gira'; n.attesa = 2.2; n.salvo = true; n.k = 0; } else { scegli(n, p, pan); n.k = Math.min(.9, resto); } } }
      const [a, e] = DIR[n.d], muove = n.nx !== n.x || n.ny !== n.y; let gx = n.x + (muove ? a * n.k : 0); const gy = n.y + (muove ? e * n.k : 0); if (gx < -.5) gx += L.N; if (gx > L.N - .5) gx -= L.N; n.px = X(gx); n.pz = X(gy);
      const dx = p.x - n.px, dz = p.z - n.pz, dist = Math.hypot(dx, dz), verso = muove ? Math.atan2(a, e) : Math.atan2(dx, dz); let q = verso - n.giro; q = Math.atan2(Math.sin(q), Math.cos(q)); n.giro += q * Math.min(1, dt * 9); n.passo += n.vel * dt * 2.7;
      // il corpo: il passo, la testa che ti cerca, la palpebra
      b.g.position.set(n.px + (n.i % 3 - 1) * .15, 0, n.pz + (n.i * 2 % 5 - 2) * .10); /* due nella stessa cella non sono mai uno dentro l'altro */ b.su.rotation.y = n.giro; const am = Math.min(1, n.vel / 2.4) * .75, s = Math.sin(Math.floor(n.passo / .52) * .52); b.arti.forEach(([m, k], i) => { m.visible = !man; m.rotation.x = s * k * am * (i > 1 ? .8 : 1) - (i > 1 && pan ? 2.5 : i > 1 && dist < 5 && !man ? 1.15 : 0); }); b.corpo.visible = !man; b.su.position.y = man ? .0 : Math.abs(Math.cos(Math.floor(n.passo / .52) * .52)) * .10 * am; if (n === boia) { boiaT += dt; const k = 1 - Math.exp(-boiaT * 5); n.px += (n.bx - n.px) * k; n.pz += (n.bz - n.pz) * k; b.g.position.set(n.px, 0, n.pz); b.su.rotation.order = 'YXZ'; b.su.rotation.y = n.giro = Math.atan2(p.x - n.px, p.z - n.pz); }
      let g = Math.atan2(dx, dz) - n.giro; g = Math.atan2(Math.sin(g), Math.cos(g)); const vede = dist < 13 && !man; b.testa.rotation.y += ((vede ? Math.max(-1.3, Math.min(1.3, pan ? g * .4 : g)) : Math.sin(t * .9 + n.i * 2) * .5) - b.testa.rotation.y) * Math.min(1, dt * 7); b.testa.rotation.z = Math.sin(n.passo) * .06; b.testa.position.y = man ? 1.45 + Math.sin(t * 7 + n.i) * .1 : 1.98; b.testa.scale.setScalar(pan ? 1 + .05 * Math.sin(t * 22) : 1);
      if (n === boia) { const k = Math.min(1, boiaT * 1.6); b.su.rotation.x = .44 * k; b.arti.forEach(([m], i) => { m.rotation.x = i > 1 ? -(1.25 + .22 * Math.sin(t * 19 + i * 2)) * k : (i - .5) * .25; }); b.testa.rotation.set(.02 * k, 0, .10 * Math.sin(t * 5)); b.testa.position.y = 1.98 - .10 * k; b.testa.position.z = .30 * k; b.testa.scale.setScalar(1 + .55 * k + .02 * Math.sin(t * 31)); } else b.testa.position.z = 0;
      /* la bocca: chiusa batte i denti; piu' sei vicino piu' si apre. A scatti, dodici disegni al secondo */
      { const t12 = Math.floor(t * 12), vuole = n === boia ? 1.0 : man ? .10 + .22 * (t12 % 2) : pan ? .16 + .10 * (t12 % 2) : dist < 6.5 ? Math.min(1.05, (6.5 - dist) / 4.4) + .07 * (t12 % 2) : .05 + (Math.sin(t * .8 + n.i * 2) > .55 ? .09 * (t12 % 2) : 0); b.apre += (vuole - b.apre) * Math.min(1, dt * (n === boia ? 5 : 13)); b.alto.rotation.x = -b.apre * .62; b.basso.rotation.x = b.apre * .50; const sc = Math.sin(Math.floor(t * 1.6 + n.i * 3.7) * 91.7); if (n !== boia && sc > .90 && (t * 1.6 + n.i * 3.7) % 1 < .30) { b.testa.rotation.z += .55 * (t12 % 2 ? 1 : -.6); b.testa.rotation.y += .30 * (t12 % 2 ? -1 : 1); } }
      const lam = pan && fame < 2.6 && Math.sin(t * 17) > 0, blu = pan && !lam; b.occhio.material = b.sotto.material = blu ? spentoM : b.v.testa; b.cresta.material = blu ? pauraC : b.v.cresta; b.corpo.material = blu ? paura : b.v.pelle; b.arti.forEach(([m]) => { m.material = blu ? paura : b.v.pelle; }); b.pal.material = blu ? pauraP : b.v.pal; b.pal.visible = !man; b.pal.rotation.x = -.62 - (pan ? .7 : 0) + (caccia && !pan ? .30 : 0) + ((t * .37 + n.i * .31) % 1 < .025 ? 1.5 : 0); b.luce.visible = !man;
      n.dist = dist; n.preda = pan; if (dist < 1.05 && !man && n.attesa <= 0) vicini.push(n);
    }
    return vicini;
  }
  return { N, nuovi, aCasa, aggiorna, prendi, tinta: n => n.b.v.c, mangia(n) { n.stato = 'mangiato'; n.fermo = .15; }, stordisci(n) { n.fermo = 3; }, inverti() { for (const n of N) if (n.stato === 'gira' && (n.nx !== n.x || n.ny !== n.y) && !n.salta) { [n.x, n.nx] = [n.nx, n.x]; [n.y, n.ny] = [n.ny, n.y]; n.k = 1 - n.k; n.d = (n.d + 2) % 4; } }, get caccia() { return caccia; } };
}
