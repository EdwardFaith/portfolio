/* =========================================================
   PUNKMAN — GLI OCCHI CON LA CRESTA. Un chiodo di pelle con le
   borchie, un collare di spuntoni, un occhio al posto della testa e
   la cresta al neon del suo colore. Ognuno caccia a modo suo:
     0 ti sta dietro · 1 ti taglia la strada · 2 ti prende dall'altra
     parte · 3 ti viene addosso e poi scappa
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DIR } from './labirinto.js';
import { C, occhioTela } from './mondo.js';

const TINTE = [.985, .52, .13, .86, .34, .07, .72];
const muto = o => { o.raycast = () => { }; return o; };
const tinge = (g, h) => { const c = new T.Color(h), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g = g.index ? g.toNonIndexed() : g; const q = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < q.length; i += 3) q.set([c.r, c.g, c.b], i); g.setAttribute('color', new T.BufferAttribute(q, 3)); g.deleteAttribute('uv'); return g; };

export function creaNemici(scena, hi) {
  /* ---------- i corpi: poche forme, uguali per tutti ---------- */
  const corpoG = (() => {
    const L = [], V = (x, y) => new T.Vector2(x, y);
    L.push(tinge(new T.LatheGeometry([V(.17, .78), V(.23, .80), V(.25, .95), V(.30, 1.18), V(.34, 1.34), V(.27, 1.44), V(.12, 1.50)], 14).scale(1, 1, .72), 0x17161a));
    for (const s of [-1, 1]) { L.push(tinge(new T.BoxGeometry(.045, .5, .02).rotateZ(s * .28).translate(s * .10, 1.17, .225), 0x2c2a30)); for (let i = 0; i < 4; i++) L.push(tinge(new T.ConeGeometry(.026, .09, 5).rotateZ(-s * (.5 + i * .1)).translate(s * (.20 + i * .045), 1.47 - i * .025, 0), 0xd8dade)); L.push(tinge(new T.SphereGeometry(.10, 8, 6).translate(s * .33, 1.36, 0), 0x1d1c21)); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; L.push(tinge(new T.ConeGeometry(.024, .11, 5).rotateX(Math.PI / 2).rotateY(a).translate(Math.sin(a) * .20, 1.50, Math.cos(a) * .17), 0xe4e6ea)); }
    L.push(tinge(new T.TorusGeometry(.15, .035, 6, 16).rotateX(Math.PI / 2).translate(0, 1.50, 0), 0x0c0b0d)); L.push(tinge(new T.TorusGeometry(.225, .03, 5, 16).rotateX(Math.PI / 2).scale(1, 1, .74).translate(0, .82, 0), 0x9a7a30));
    for (let i = 0; i < 5; i++) L.push(tinge(new T.TorusGeometry(.022, .006, 4, 8).translate(.16 + .03 * Math.sin(i * 1.3), .76 - i * .032, .15), 0xd0d2d8));
    return mergeGeometries(L);
  })();
  const gambaG = mergeGeometries([tinge(new T.CapsuleGeometry(.082, .52, 3, 8).translate(0, -.32, 0), 0x25304a), tinge(new T.CylinderGeometry(.10, .11, .26, 8).translate(0, -.62, 0), 0x0d0c0e), tinge(new T.BoxGeometry(.17, .11, .32).translate(0, -.73, .06), 0x0d0c0e), tinge(new T.BoxGeometry(.18, .03, .34).translate(0, -.795, .06), 0xd8c040)]);
  const braccioG = mergeGeometries([tinge(new T.CapsuleGeometry(.066, .44, 3, 8).translate(0, -.26, 0), 0x17161a), tinge(new T.SphereGeometry(.075, 8, 6).translate(0, -.57, 0), 0xd8b89a), tinge(new T.CylinderGeometry(.08, .08, .07, 8).translate(0, -.46, 0), 0x0c0b0d), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * 6.283; return tinge(new T.ConeGeometry(.018, .07, 4).rotateX(Math.PI / 2).rotateY(a).translate(Math.sin(a) * .10, -.46, Math.cos(a) * .10), 0xe4e6ea); })]);
  const testaG = new T.SphereGeometry(.30, hi ? 28 : 18, hi ? 20 : 14);
  const crestaG = mergeGeometries(Array.from({ length: 9 }, (_, i) => { const a = -1.05 + i * .30, l = .34 + .16 * Math.sin(i / 8 * Math.PI); return new T.ConeGeometry(.062, l, 5).scale(.85, 1, 1.25).translate(0, .27 + l / 2, 0).rotateX(-a); }));
  const palpebraG = new T.SphereGeometry(.315, 18, 8, 0, Math.PI * 2, 0, Math.PI * .5);
  const stoffa = new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .25, emissive: 0x08080c });
  const paura = new T.MeshStandardMaterial({ color: 0x2438d8, emissive: 0x1626c0, emissiveIntensity: .9, roughness: .5 }), pauraC = new T.MeshBasicMaterial({ color: 0x7a9aff });
  const occhioT = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }, spentoM = new T.MeshStandardMaterial({ map: occhioT(occhioTela(.62, 128, .6, true)), roughness: .2, emissive: 0x2030a0, emissiveIntensity: .5 });
  const alone = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), f = c.getContext('2d'), g = f.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#888'); g.addColorStop(1, '#000'); f.fillStyle = g; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const veste = TINTE.map(h => { const c = new T.Color().setHSL(h, 1, .55); return { h, c, testa: new T.MeshStandardMaterial({ map: occhioT(occhioTela(h, hi ? 256 : 128, .8)), roughness: .16, emissive: 0xffffff, emissiveIntensity: .22 }), cresta: new T.MeshBasicMaterial({ color: c }), pelle: new T.MeshStandardMaterial({ color: new T.Color().setHSL(h, .4, .16), roughness: .5 }), luce: new T.MeshBasicMaterial({ map: alone, color: c, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: .55 }) }; });
  veste.forEach(v => { v.testa.emissiveMap = v.testa.map; }); spentoM.emissiveMap = null;
  function corpo(i) {
    const v = veste[i % TINTE.length], g = new T.Group(), me = (geo, mat, p = g) => { const m = muto(new T.Mesh(geo, mat)); p.add(m); return m; }, su = new T.Group(); g.add(su);
    const b = { g, v, su, corpo: me(corpoG, stoffa, su), testa: new T.Group(), arti: [] }; b.testa.position.y = 1.82; su.add(b.testa); b.occhio = me(testaG, v.testa, b.testa); b.cresta = me(crestaG, v.cresta, b.testa); b.pal = me(palpebraG, v.pelle, b.testa);
    for (const [geo, x, y, s] of [[gambaG, -.12, .82, 1], [gambaG, .12, .82, -1], [braccioG, -.37, 1.36, -1], [braccioG, .37, 1.36, 1]]) { const m = me(geo, stoffa, su); m.position.set(x, y, 0); b.arti.push([m, s]); }
    b.luce = me(new T.PlaneGeometry(2.7, 2.7).rotateX(-Math.PI / 2), v.luce); b.luce.position.y = .03; return b;
  }
  const corpi = [], N = [];
  let L = null, D = null, campi = new Map(), modoT = 0, caccia = false;

  function nuovi(lab, diff) {
    L = lab; D = diff; while (corpi.length < D.nemici) { const b = corpo(corpi.length); corpi.push(b); scena.add(b.g); } corpi.forEach((b, i) => { b.g.visible = i < D.nemici; }); N.length = 0; for (let i = 0; i < D.nemici; i++) N.push({ i, b: corpi[i], mente: i % 4 }); aCasa();
  }
  function aCasa() { modoT = D.tregua; caccia = false; N.forEach(n => { n.x = L.tana[0] + n.i % 3 - 1; n.y = L.tana[1] + (n.i / 3 | 0) % 3 - 1; Object.assign(n, { d: 3, k: 0, stato: 'gira', attesa: .6 + n.i * 1.7, morso: 0, px: 0, pz: 0, giro: Math.PI, passo: n.i, fermo: 0, vel: 0 }); n.nx = n.x; n.ny = n.y; }); }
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
      b.g.position.set(n.px, 0, n.pz); b.su.rotation.y = n.giro; const am = Math.min(1, n.vel / 2.4) * .75, s = Math.sin(n.passo); b.arti.forEach(([m, k], i) => { m.visible = !man; m.rotation.x = s * k * am * (i > 1 ? .8 : 1) - (i > 1 && pan ? 2.5 : i > 1 && dist < 5 && !man ? 1.15 : 0); }); b.corpo.visible = !man; b.su.position.y = man ? .0 : Math.abs(Math.cos(n.passo)) * .06 * am;
      let g = Math.atan2(dx, dz) - n.giro; g = Math.atan2(Math.sin(g), Math.cos(g)); const vede = dist < 13 && !man; b.testa.rotation.y += ((vede ? Math.max(-1.3, Math.min(1.3, pan ? g * .4 : g)) : Math.sin(t * .9 + n.i * 2) * .5) - b.testa.rotation.y) * Math.min(1, dt * 7); b.testa.rotation.z = Math.sin(n.passo) * .06; b.testa.position.y = man ? 1.45 + Math.sin(t * 7 + n.i) * .1 : 1.82; b.testa.scale.setScalar(pan ? 1 + .05 * Math.sin(t * 22) : 1);
      const lam = pan && fame < 2.6 && Math.sin(t * 17) > 0, blu = pan && !lam; b.occhio.material = blu ? spentoM : b.v.testa; b.cresta.material = blu ? pauraC : b.v.cresta; b.corpo.material = blu ? paura : stoffa; b.arti.forEach(([m]) => { m.material = blu ? paura : stoffa; }); b.pal.material = blu ? paura : b.v.pelle; b.pal.visible = !man; b.pal.rotation.x = -.62 - (pan ? .7 : 0) + (caccia && !pan ? .30 : 0) + ((t * .37 + n.i * .31) % 1 < .025 ? 1.5 : 0); b.luce.visible = !blu;
      n.dist = dist; n.preda = pan; if (dist < 1.05 && !man && n.attesa <= 0) vicini.push(n);
    }
    return vicini;
  }
  return { N, nuovi, aCasa, aggiorna, tinta: n => n.b.v.c, mangia(n) { n.stato = 'mangiato'; n.fermo = .15; }, stordisci(n) { n.fermo = 3; }, inverti() { for (const n of N) if (n.stato === 'gira' && (n.nx !== n.x || n.ny !== n.y) && !n.salta) { [n.x, n.nx] = [n.nx, n.x]; [n.y, n.ny] = [n.ny, n.y]; n.k = 1 - n.k; n.d = (n.d + 2) % 4; } }, get caccia() { return caccia; } };
}
