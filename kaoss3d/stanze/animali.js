/* =========================================================
   GLI ANIMALI DI CASA, visti da chi e' alto un dito:
   · il CRICETO nella palla di plastica, che ti rotola addosso;
   · il GATTO, accucciato davanti alla tana: la testa ti segue, le
     zampe calano, la coda spazza.
   Le forme vengono da bestie.bin; il pelo e' lo stesso corpo
   ridisegnato piu' volte, sempre piu' largo e piu' rado.
   ========================================================= */
import * as T from 'three';
import { pelle } from './corpi.js?v=2';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { sin, cos, min, max, abs, PI, sqrt } = Math, m1 = new T.Matrix4(), m2 = new T.Matrix4(), e1 = new T.Euler(), q1 = new T.Quaternion(), U1 = V(1, 1, 1), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V();
const S = [0, 0, 0, 1];
const strati = (p, m, n, colpo, bagnato) => { S[1] = bagnato; S[2] = colpo; for (let i = 0; i < n; i++) { S[3] = 1 - i / n * (1 - bagnato * .6); p.mat(m, S); } S[3] = 1; S[2] = 0; S[1] = 0; };
const mat = (x, y, z, rx, ry, rz, s = 1) => { q1.setFromEuler(e1.set(rx, ry, rz, 'YXZ')); return new T.Matrix4().compose(v1.set(x, y, z), q1, U1.clone().multiplyScalar(s)); };
const PELO = 'attribute vec2 aM';

/* gli occhi: una palla con l'iride dipinta dal codice; la pupilla si apre e si chiude */
/* tutto nero e bagnato: dentro ci si vede solo la finestra */
const NERO = `diffuseColor.rgb=vec3(.0015);vec2 w=(o.xy-vec2(-.26,.34))*vec2(1.,.86);float fi=smoothstep(.20,.16,max(abs(w.x+w.y*.16),abs(w.y)))*smoothstep(.012,.03,abs(w.x+w.y*.16))*smoothstep(.012,.03,abs(w.y));float lu=smoothstep(.10,.03,length(o.xy-vec2(.36,-.36)));float bo=smoothstep(.62,.98,d)*step(0.,o.z);oE=(vec3(.62,.78,1.)*fi*.85+vec3(1.,.55,.24)*lu*.30+vec3(.05,.06,.08)*bo)*step(0.,o.z);`;
function occhio(r, iride, fessura, nero) {
  const m = new T.MeshStandardMaterial({ roughness: .04, metalness: 0 }), u = { uPu: { value: .4 }, uAcc: { value: .3 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float uPu,uAcc;vec3 oE;').replace('#include <color_fragment>', `{vec3 o=normalize(vO);float d=length(o.xy),a=atan(o.y,o.x);float f=.5+.5*sin(a*38.+sin(a*9.)*3.)*sin(a*17.+d*9.);float ir=smoothstep(.80,.76,d)*step(0.,o.z);
      vec3 I=mix(${iride[0]},${iride[1]},smoothstep(.2,.72,d))*(.55+.7*f)*(1.-.75*smoothstep(.62,.80,d));float p=${fessura ? 'smoothstep(1.,.86,length(vec2(o.x/max(.05,uPu*.62),o.y/.70)))' : 'smoothstep(.80,.70,d/max(.05,uPu+.3))'};vec3 c=mix(vec3(.62,.56,.50),I,ir);c=mix(c,vec3(.004),p*step(0.,o.z));diffuseColor.rgb=c;oE=I*ir*(1.-p)*uAcc;${nero ? NERO : ''}}`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=oE;'); };
  m.customProgramCacheKey = () => 'occhio' + fessura + (nero ? 'n' : ''); const o = new T.Mesh(new T.SphereGeometry(r, 32, 24), m); o.raycast = () => { }; o.userData.u = u; return o;
}
const baffi = (n, l) => { const g = new T.Group(), M = new T.MeshStandardMaterial({ color: 0xe8e0d0, roughness: .5, side: T.DoubleSide }); for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const y = (i / (n - 1) - .5), c = new T.CatmullRomCurve3([V(0, 0, 0), V(k * l * .5, y * l * .35 + .06 * l, -.05 * l), V(k * l, y * l * .7 - .10 * l, -.30 * l)]), b = new T.TubeGeometry(c, 10, .012 * l * .5, 4), a = b.attributes.position; for (let j = 0; j < a.count; j++) { const t = Math.floor(j / 5) / 10, p = c.getPoint(t); v1.fromBufferAttribute(a, j).lerp(p, t * .9); a.setXYZ(j, v1.x, v1.y, v1.z); } const m = new T.Mesh(b, M); m.position.x = k * (.18 + .03 * (i % 2)) * l * .5; m.raycast = () => { }; g.add(m); } return g; };

/* ---------------- IL CRICETO ---------------- */
export function creaCriceto(C, hi) {
  const g = new T.Group(), n = hi ? 11 : 4, M = pelle(2, .115, 2.2), corpo = new C.Pezzo(C.geo(C.Q.criceto), M, n, g), zam = new C.Pezzo(C.geo(C.Q.mzampa), pelle(2, .05, 2.6), 20, g), mezzi = [corpo, zam], ba = baffi(5, .62); g.add(ba); ba.matrixAutoUpdate = false;
  const R = 1.72, plast = new T.MeshPhysicalMaterial({ color: 0xff8a5a, roughness: .06, metalness: 0, transparent: true, opacity: .20, side: T.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1 }), palla = new T.Group(); g.add(palla);
  const guscio = new T.Mesh(new T.SphereGeometry(R, 48, 32), plast); guscio.renderOrder = 4; palla.add(guscio); const bordo = new T.MeshStandardMaterial({ color: 0xc8401c, roughness: .25, transparent: true, opacity: .85 });
  const giu = new T.Mesh(new T.TorusGeometry(R, .045, 10, 64), bordo); palla.add(giu); for (const k of [-1, 1]) { const t = new T.Mesh(new T.CylinderGeometry(.50, .56, .07, 32), bordo); t.rotation.x = PI / 2; t.position.z = k * R * .955; palla.add(t); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, f = new T.Mesh(new T.CapsuleGeometry(.028, .26, 3, 8), bordo); f.position.set(cos(a) * .86, sin(a) * .86, k * sqrt(R * R - .74) * 1.0); f.lookAt(0, 0, 0); f.rotateZ(a); palla.add(f); } }
  // le crepe: compaiono coi colpi
  const cr = document.createElement('canvas'); cr.width = 1024; cr.height = 512; const f = cr.getContext('2d'), crT = new T.CanvasTexture(cr), crM = new T.MeshBasicMaterial({ map: crT, transparent: true, depthWrite: false, side: T.DoubleSide }), crepe = new T.Mesh(new T.SphereGeometry(R * 1.003, 48, 32), crM); crepe.renderOrder = 5; palla.add(crepe);
  function crepa(n) { for (let i = 0; i < n; i++) { const x = Math.random() * 1024, y = 80 + Math.random() * 350; for (let j = 0; j < 8; j++) { let a = j / 8 * 6.28 + Math.random() * .5, px = x, py = y; f.strokeStyle = `rgba(255,250,240,${.5 + Math.random() * .4})`; f.lineWidth = .8 + Math.random() * 1.6; f.beginPath(); f.moveTo(px, py); const k = 3 + Math.random() * 5; for (let q = 0; q < k; q++) { a += (Math.random() - .5) * .9; px += cos(a) * 16; py += sin(a) * 13; f.lineTo(px, py); } f.stroke(); } } crT.needsUpdate = true; }
  [guscio, giu, crepe, ...palla.children].forEach(o => { o.raycast = () => { }; o.castShadow = false; });
  const O = {
    g, R, p: V(0, R, 0), dir: 0, vel: 0, giro: new T.Quaternion(), rotta: false, colpo: 0, bagnato: 0, stanco: 0, crepa,
    riparti() { O.rotta = false; palla.visible = true; f.clearRect(0, 0, 1024, 512); crT.needsUpdate = true; O.colpo = O.bagnato = O.stanco = 0; },
    rompi() { O.rotta = true; palla.visible = false; },
    disegna(t, dt) {
      corpo.zero(); zam.zero(); const pa = t * (O.rotta ? 5 : 4 + O.vel * 3), s = 1.45, a = O.rotta ? .74 : 1.02, y = O.rotta ? O.p.y - R + a : O.p.y - R + .92, bob = abs(sin(pa)) * .05 * min(1, O.vel), st = O.stanco;
      m1.copy(mat(O.p.x, y + bob, O.p.z, sin(pa * .5) * .05 * min(1, O.vel) + st * .16, O.dir, sin(pa) * .03 + st * sin(t * 5) * .08, s)); strati(corpo, m1, n, O.colpo, O.bagnato);
      for (let i = 0; i < 4; i++) { const k = i & 1 ? 1 : -1, d = i < 2, w = sin(pa + (i === 0 || i === 3 ? 0 : PI)) * min(1, O.vel); m2.copy(mat(k * .24, -.40 + max(0, w) * .10, (d ? .40 : -.42) + w * .16, w * .5, k * .15, 0, d ? 1 : 1.25)).premultiply(m1); strati(zam, m2, 4, O.colpo, O.bagnato); }
      ba.matrix.copy(mat(0, .02 + sin(t * 23) * .006, .74, 0, 0, sin(t * 19) * .03)).premultiply(m1); for (const p of mezzi) p.fine();
      if (!O.rotta) { q1.setFromAxisAngle(v1.set(cos(O.dir), 0, -sin(O.dir)), O.vel * dt / R); O.giro.premultiply(q1); palla.quaternion.copy(O.giro); palla.position.copy(O.p); }
    }
  }; return O;
}

/* ---------------- IL GATTO ---------------- */
export function creaGatto(C, hi) {
  const g = new T.Group(), n = hi ? 10 : 3, pz = (nome, muso, pancia, lungo, freq, k) => { const M = pelle(1, lungo, freq); M.userData = { muso, pancia }; M.customProgramCacheKey = () => 'gatto' + lungo + freq; return new C.Pezzo(C.geo(C.Q[nome]), M, k, g); };
  const corpo = pz('gcorpo', 0, 0, .42, .34, n), testa = pz('gtesta', .85, 0, .15, 1.05, n), masc = pz('gmascella', 1, .9, .07, 1.05, 3), bra = pz('gbraccio', 0, 0, .10, 1.1, n * 4), zam = pz('gzampa', 0, .5, .09, 1.1, n * 2), coda = pz('gcoda', 0, 0, .17, 1.0, n * 9), tutti = [corpo, testa, masc, bra, zam, coda];
  const occhi = [-1, 1].map(k => { const o = occhio(.275, ['vec3(1.,.72,.10)', 'vec3(.70,.95,.18)'], 1, 1); g.add(o); o.matrixAutoUpdate = false; return o; }), palM = new T.MeshStandardMaterial({ color: 0x1c130e, roughness: .8 }), pal = [-1, 1].flatMap(() => [0, 1].map(j => { const o = new T.Mesh(new T.SphereGeometry(.292, 28, 14, 0, PI * 2, 0, PI / 2), palM); g.add(o); o.matrixAutoUpdate = false; o.raycast = () => { }; return o; })), ba = baffi(6, 1.7); g.add(ba); ba.matrixAutoUpdate = false;
  const SP = [V(-1.12, 1.95, 1.05), V(1.12, 1.95, 1.05)], RIP = [V(-1.05, .30, 2.35), V(1.05, .30, 2.35)], L1 = 1.75, L2 = 1.75;
  const O = {
    g, yaw: 0, pitch: .1, collo: V(0, 3.75, 1.75), bocca: 0, colpo: 0, bagnato: 0, palpebra: 0, pupilla: .5, coda: 0, codaV: 0, abbassa: 0, alza: 0,
    zampe: RIP.map(p => ({ p: p.clone(), rip: p, incl: 0 })), testaM: new T.Matrix4(), muso: V(), puntoCoda: V(),
    disegna(t, dt) {
      for (const p of tutti) p.zero(); const re = sin(t * 1.25) * .012, gu = -O.abbassa * .9 + O.alza * 1.0;
      m1.copy(mat(0, gu * .5, -O.alza * .4, -O.alza * .10, 0, 0)).scale(v1.set(1 + re, 1 + re * 1.6, 1)); strati(corpo, m1, n, O.colpo * .5, O.bagnato);
      const T0 = O.testaM.copy(mat(O.collo.x, O.collo.y + gu + sin(t * 1.25) * .03, O.collo.z + O.abbassa * .5, O.pitch, O.yaw, sin(t * .7) * .04 + O.yaw * .15, 1.22)); strati(testa, T0, n, O.colpo, O.bagnato);
      m2.copy(mat(0, -.40 - O.bocca * .06, .10, .04 + O.bocca * .62, 0, 0)).premultiply(T0); for (let i = 0; i < 3; i++) { S[2] = O.colpo; S[3] = 1 - i / 4; masc.mat(m2, S); } S[3] = 1; S[2] = 0;
      occhi.forEach((o, i) => { const k = i ? 1 : -1; o.userData.u.uPu.value = O.pupilla; o.userData.u.uAcc.value = .25 + O.pupilla * .3; o.matrix.copy(mat(k * .405, .165, .700, 0, k * .30, 0)).premultiply(T0); const b = O.palpebra; for (let j = 0; j < 2; j++) pal[i * 2 + j].matrix.copy(mat(k * .405, .165, .695, j ? PI + 1.02 - b * .72 : -.72 + b * 1.10 + O.alza * .1, 0, k * (j ? .10 : -.22))).premultiply(T0); });
      ba.matrix.copy(mat(0, -.20, 1.00, .05 + O.bocca * -.2, 0, sin(t * 3) * .02)).premultiply(T0); O.muso.set(0, 0, .9).applyMatrix4(T0);
      O.zampe.forEach((z, i) => { const k = i ? 1 : -1, A = v2.copy(SP[i]); A.y += gu * .5; const W = v3.copy(z.p); W.y += .10; W.z -= .28; v4.subVectors(W, A); let d = v4.length(); const D = min(d, (L1 + L2) * .995); v4.multiplyScalar(1 / d); const h = sqrt(max(0, L1 * L1 - D * D / 4)); v5.set(k * .55, .35, -1).addScaledVector(v4, -v5.set(k * .55, .35, -1).dot(v4)); v5.normalize(); const G = V().copy(A).addScaledVector(v4, D / 2).addScaledVector(v5, h);
        for (let j = 0; j < n; j++) { S[1] = O.bagnato; S[2] = O.colpo * .6; S[3] = 1 - j / n; bra.metti(A.x, A.y, A.z, G.x, G.y, G.z, 0, 0, 1, 1.75, S); bra.metti(G.x, G.y, G.z, W.x, W.y, W.z, 0, 0, 1, 1.28, S); } S[1] = S[2] = 0; S[3] = 1;
        m2.copy(mat(z.p.x, z.p.y, z.p.z, z.incl, k * .06, 0)); strati(zam, m2, n, O.colpo * .6, O.bagnato); });
      // la coda: esce da dietro, gira intorno al corpo e la punta spazza
      const B = v2.set(1.0, .55, -3.7); let x = B.x, z = B.z, y = B.y, an = -.5; const px = x, sw = O.coda; for (let i = 0; i < 9; i++) { const q = i / 8; an = -.75 + q * (1.9 + sw * 1.5) + sin(t * 1.7 - i * .5) * .10 * q; const l = .86, nx = x + cos(an) * l * (i < 3 ? 1 : .75) , nz = z + sin(an) * l * 1.1, ny = .42 + sin(t * 2.2 - i * .7) * .10 * q + (i > 6 ? .25 : 0) + (i < 1 ? .1 : 0); for (let j = 0; j < n; j++) { S[1] = O.bagnato; S[2] = O.colpo * .4; S[3] = 1 - j / n; coda.metti(x, y, z, nx, ny, nz, 0, 1, 0, 1.25 - q * .35, S); } x = nx; y = ny; z = nz; } S[1] = S[2] = 0; S[3] = 1; O.puntoCoda.set(x, y, z);
      for (const p of tutti) p.fine();
    }
  }; return O;
}
