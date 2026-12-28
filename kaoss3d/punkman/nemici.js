/* =========================================================
   PUNKMAN — GLI OCCHI CON LA CRESTA. Sagome nere come te, magre, il
   cappotto strappato, le spalle coi chiodi, le mani troppo grandi; un
   occhio vero al posto della testa e la cresta al neon. Il filo di luce
   sul bordo e' del loro colore (stanze/nero.js). Ognuno caccia a modo suo:
     0 ti sta dietro · 1 ti taglia la strada · 2 ti prende dall'altra
     parte · 3 ti viene addosso e poi scappa
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DIR } from './labirinto.js?v=2';
import { C, occhioTela } from './mondo.js?v=2';
import { nero } from '../stanze/nero.js?v=1';

const TINTE = [.985, .52, .13, .86, .34, .07, .72];
const muto = o => { o.raycast = () => { }; return o; };

export function creaNemici(scena, hi) {
  /* ---------- i corpi: poche forme, uguali per tutti. Nere: basta la sagoma ---------- */
  const V2 = (x, y) => new T.Vector2(x, y), uni = L => mergeGeometries(L.map(q => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); return q; }));
  const corpoG = (() => {
    const L = []; L.push(new T.LatheGeometry([V2(0, .80), V2(.10, .80), V2(.125, .88), V2(.105, .98), V2(.115, 1.10), V2(.165, 1.26), V2(.20, 1.40), V2(.165, 1.49), V2(.07, 1.54), V2(.048, 1.60), V2(.05, 1.72), V2(0, 1.74)], 18).scale(1, 1, .70));
    // il cappotto: si apre in basso, l'orlo e' strappato
    { const c = new T.CylinderGeometry(.135, .30, .62, 26, 5, true).translate(0, .66, 0), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, (.97 - y) / .62), an = Math.atan2(p.getZ(i), p.getX(i)); if (y < .37) p.setY(i, y - .02 - .17 * Math.abs(Math.sin(an * 5.5 + 1)) + .07 * Math.sin(an * 13)); p.setX(i, p.getX(i) * (1 + .10 * k * Math.sin(an * 7))); p.setZ(i, p.getZ(i) * (.78 + .12 * k * Math.cos(an * 6))); } c.computeVertexNormals(); L.push(c); }
    // le spalle, coi chiodi; il collare
    for (const s of [-1, 1]) { L.push(new T.SphereGeometry(.085, 10, 8).scale(1.15, .8, .95).translate(s * .215, 1.435, 0)); for (let i = 0; i < 4; i++) L.push(new T.ConeGeometry(.018, .12 + .03 * (i % 2), 5).translate(0, .13, 0).rotateZ(-s * (.15 + i * .36)).translate(s * .215, 1.435, (i % 2 - .5) * .05)); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; L.push(new T.ConeGeometry(.013, .10, 4).rotateX(Math.PI / 2).rotateY(a).translate(Math.sin(a) * .105, 1.60, Math.cos(a) * .095)); }
    return uni(L);
  })();
  const gambaG = uni([new T.LatheGeometry([V2(0, .02), V2(.072, 0), V2(.066, -.16), V2(.050, -.34), V2(.054, -.44), V2(.042, -.62), V2(.052, -.70), V2(0, -.76)], 10), new T.SphereGeometry(1, 10, 8).scale(.068, .062, .15).translate(0, -.755, .055), new T.BoxGeometry(.125, .035, .29).translate(0, -.805, .055)]);
  const braccioG = uni([new T.LatheGeometry([V2(0, .03), V2(.050, 0), V2(.040, -.22), V2(.034, -.34), V2(.038, -.42), V2(.028, -.62), V2(0, -.64)], 9), new T.SphereGeometry(.056, 12, 9).translate(0, -.67, 0), ...[-.50, -.17, .17, .50, 1.15].map((a, i) => new T.CapsuleGeometry(.0145, i > 3 ? .07 : .115, 2, 6).translate(0, -(i > 3 ? .075 : .105), 0).rotateX(-.25).rotateZ(a).translate(0, -.69, .01))]);
  const testaG = new T.SphereGeometry(.31, hi ? 32 : 22, hi ? 22 : 16);
  /* la cresta: undici aculei curvi, neri alla radice e accesi in punta */
  const crestaG = (() => { const L = []; for (let i = 0; i < 11; i++) { const a = -1.15 + i * .265, l = .36 + .24 * Math.sin((i + .6) / 11 * Math.PI), c = new T.ConeGeometry(.050, l, 6, 5).translate(0, l / 2, 0), p = c.attributes.position, q = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { const k = p.getY(j) / l; p.setZ(j, p.getZ(j) * 1.35 - k * k * .10); q.fill(.02 + 1.35 * k * k, j * 3, j * 3 + 3); } c.setAttribute('color', new T.BufferAttribute(q, 3)); L.push(c.translate(0, .275, 0).rotateX(-a)); } return uni(L); })();
  const palpebraG = new T.SphereGeometry(.326, 22, 9, 0, Math.PI * 2, 0, Math.PI * .5);
  const paura = nero({ filo: 0x4a6cff, forza: 9, lato: T.DoubleSide }), pauraC = new T.MeshBasicMaterial({ color: 0x86a4ff, vertexColors: true });
  const occhioT = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }, spentoM = new T.MeshStandardMaterial({ map: occhioT(occhioTela(.62, 128, .6, true)), roughness: .12, emissive: 0x3048c8, emissiveIntensity: .7 });
  const alone = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), f = c.getContext('2d'), g = f.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#888'); g.addColorStop(1, '#000'); f.fillStyle = g; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const veste = TINTE.map(h => { const c = new T.Color().setHSL(h, 1, .55); return { h, c, testa: new T.MeshStandardMaterial({ map: occhioT(occhioTela(h, hi ? 512 : 256, .8)), roughness: .08, emissive: 0xffffff, emissiveIntensity: .42 }), cresta: new T.MeshBasicMaterial({ color: c, vertexColors: true }), pelle: nero({ filo: c.clone().multiplyScalar(1.2).getHex(), forza: 5, lato: T.DoubleSide }), aura: new T.SpriteMaterial({ map: alone, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .34 }), luce: new T.MeshBasicMaterial({ map: alone, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .34 }) }; });
  veste.forEach(v => { v.testa.emissiveMap = v.testa.map; }); spentoM.emissiveMap = null;
  function corpo(i) {
    const v = veste[i % TINTE.length], g = new T.Group(), me = (geo, mat, p = g) => { const m = muto(new T.Mesh(geo, mat)); p.add(m); return m; }, su = new T.Group(); g.add(su);
    const b = { g, v, su, corpo: me(corpoG, v.pelle, su), testa: new T.Group(), arti: [] }; b.testa.position.y = 1.93; su.add(b.testa); b.occhio = me(testaG, v.testa, b.testa); b.cresta = me(crestaG, v.cresta, b.testa); b.pal = me(palpebraG, v.pelle, b.testa); b.aura = muto(new T.Sprite(v.aura)); b.aura.scale.setScalar(2.3); b.testa.add(b.aura);
    for (const [geo, x, y, s] of [[gambaG, -.085, .83, 1], [gambaG, .085, .83, -1], [braccioG, -.245, 1.43, -1], [braccioG, .245, 1.43, 1]]) { const m = me(geo, v.pelle, su); if (geo === braccioG) m.rotation.z = Math.sign(x) * .13; m.position.set(x, y, 0); b.arti.push([m, s]); }
    b.luce = me(new T.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), v.luce); b.luce.position.y = .03; return b;
  }
  const corpi = [], N = [];
  let L = null, D = null, campi = new Map(), modoT = 0, caccia = false;

  function nuovi(lab, diff) {
    L = lab; D = diff; while (corpi.length < D.nemici) { const b = corpo(corpi.length); corpi.push(b); scena.add(b.g); } corpi.forEach((b, i) => { b.g.visible = i < D.nemici; }); N.length = 0; for (let i = 0; i < D.nemici; i++) N.push({ i, b: corpi[i], mente: i % 4 }); aCasa();
  }
  /* chi ti ha preso: ti viene davanti, si piega su di te, allunga le mani, e la testa si fa enorme */
  let boia = null, boiaT = 0;
  function prendi(n, p) { boia = n; boiaT = 0; let x = n.px - p.x, z = n.pz - p.z, d = Math.hypot(x, z); if (d < .25) { x = -p.dx || 0; z = -p.dz || 0; d = Math.hypot(x, z) || (z = 1); } n.bx = p.x + x / d * 1.42; n.bz = p.z + z / d * 1.42; return Math.atan2(-x, -z); }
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
      b.g.position.set(n.px, 0, n.pz); b.su.rotation.y = n.giro; const am = Math.min(1, n.vel / 2.4) * .75, s = Math.sin(n.passo); b.arti.forEach(([m, k], i) => { m.visible = !man; m.rotation.x = s * k * am * (i > 1 ? .8 : 1) - (i > 1 && pan ? 2.5 : i > 1 && dist < 5 && !man ? 1.15 : 0); }); b.corpo.visible = !man; b.su.position.y = man ? .0 : Math.abs(Math.cos(n.passo)) * .06 * am; if (n === boia) { boiaT += dt; const k = 1 - Math.exp(-boiaT * 5); n.px += (n.bx - n.px) * k; n.pz += (n.bz - n.pz) * k; b.g.position.set(n.px, 0, n.pz); b.su.rotation.order = 'YXZ'; b.su.rotation.y = n.giro = Math.atan2(p.x - n.px, p.z - n.pz); }
      let g = Math.atan2(dx, dz) - n.giro; g = Math.atan2(Math.sin(g), Math.cos(g)); const vede = dist < 13 && !man; b.testa.rotation.y += ((vede ? Math.max(-1.3, Math.min(1.3, pan ? g * .4 : g)) : Math.sin(t * .9 + n.i * 2) * .5) - b.testa.rotation.y) * Math.min(1, dt * 7); b.testa.rotation.z = Math.sin(n.passo) * .06; b.testa.position.y = man ? 1.45 + Math.sin(t * 7 + n.i) * .1 : 1.93; b.testa.scale.setScalar(pan ? 1 + .05 * Math.sin(t * 22) : 1);
      if (n === boia) { const k = Math.min(1, boiaT * 1.6); b.su.rotation.x = .44 * k; b.arti.forEach(([m], i) => { m.rotation.x = i > 1 ? -(1.25 + .22 * Math.sin(t * 19 + i * 2)) * k : (i - .5) * .25; }); b.testa.rotation.set(.46 * k, 0, .10 * Math.sin(t * 5)); b.testa.scale.setScalar(1 + .60 * k + .02 * Math.sin(t * 31)); }
      const lam = pan && fame < 2.6 && Math.sin(t * 17) > 0, blu = pan && !lam; b.occhio.material = blu ? spentoM : b.v.testa; b.cresta.material = blu ? pauraC : b.v.cresta; b.corpo.material = blu ? paura : b.v.pelle; b.arti.forEach(([m]) => { m.material = blu ? paura : b.v.pelle; }); b.aura.visible = !blu; b.pal.material = blu ? paura : b.v.pelle; b.pal.visible = !man; b.pal.rotation.x = -.62 - (pan ? .7 : 0) + (caccia && !pan ? .30 : 0) + ((t * .37 + n.i * .31) % 1 < .025 ? 1.5 : 0); b.luce.visible = !blu;
      n.dist = dist; n.preda = pan; if (dist < 1.05 && !man && n.attesa <= 0) vicini.push(n);
    }
    return vicini;
  }
  return { N, nuovi, aCasa, aggiorna, prendi, tinta: n => n.b.v.c, mangia(n) { n.stato = 'mangiato'; n.fermo = .15; }, stordisci(n) { n.fermo = 3; }, inverti() { for (const n of N) if (n.stato === 'gira' && (n.nx !== n.x || n.ny !== n.y) && !n.salta) { [n.x, n.nx] = [n.nx, n.x]; [n.y, n.ny] = [n.ny, n.y]; n.k = 1 - n.k; n.d = (n.d + 2) % 4; } }, get caccia() { return caccia; } };
}
