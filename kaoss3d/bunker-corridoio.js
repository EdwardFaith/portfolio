/* =========================================================
   IL CORRIDOIO DEL BUNKER — una passerella chiusa, sospesa sopra la
   piazza. Stesso motore della citta' (notte04/): stessi pezzi, stessa
   luce, stessa pioggia. A destra il vetro, e dietro il vetro la citta'
   com'e' adesso: legge il salvataggio di Notte 04, quindi prima della
   festa c'e' la gente che gira, dopo solo margherite, e a ogni
   ripetitore preso e' piu' buia e piu' rotta (rovina.js).
   Non ci sono armi: quelle stanno nel gioco.

   Le misure sono quelle di bunker.js (x ±1.6, z da 0 a -40, alto 3).
   Nelle coordinate della citta' il corridoio sta a (OX, H0, OZ).
   ========================================================= */
import * as T from 'three';
import { creaLuce } from './notte04/luce.js?v=3';
import { creaCitta, NODI } from './notte04/citta.js?v=3';
import { atlante } from './notte04/insegne.js?v=2';
import { creaGente, creaCielo } from './notte04/gente.js?v=4';
import { creaRovina } from './notte04/rovina.js?v=1';
import { creaIstanze, creaAntenne } from './notte04/antenna.js?v=1';

const OX = -46.6, OZ = 3, H0 = 5.4;

export async function creaCorridoio(dove, { hi, CW, CL, CH, UW, UH, LU }) {
  const g = new T.Group(); g.position.set(-OX, -H0, -OZ); dove.add(g);
  const respiro = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const D = (() => { try { const q = JSON.parse(localStorage.getItem('kaoss/notte04b')); if (q && q.v === 1) return q; } catch (e) { } return { festa: 0, nodi: [0, 0, 0, 0, 0], capo: 0 }; })();
  const L = creaLuce(hi), U = L.U; U.uAtl.value = atlante(hi); U.uRifOk.value = 0; await respiro();

  /* ---------------- il corridoio, con gli attrezzi della citta' ---------------- */
  const FIN = []; for (let z = -2.2; z > -CL + 1; z -= 4.7) FIN.push(z);   // i montanti del vetro
  function dentro({ box, asta, cavo, insegna, luce, alone, muro, CELLE, TINTE, C, R, Rr, scegli }) {
    const X = x => OX + x, Y = y => H0 + y, Z = z => OZ + z, F = { muro: false }, G = [70, 72, 78], G2 = [42, 43, 49], RU = [116, 74, 52], ZM = -CL / 2 + .25, L1 = CL + .5;
    const b = (x, y, z, w, h, d, col, o) => box(X(x), Y(y), Z(z), w, h, d, col, { ...F, ...o });
    muro(X(-CW - .25), Z(-CL), X(CW + .25), Z(.6), Y(-.35), Y(CH + .3), 'palazzo');   // fa ombra: dentro la luna non arriva
    // il pavimento: lastre, una griglia in mezzo coi neon sotto, il battiscopa
    b(0, -.34, ZM, CW * 2 + .5, .34, L1, G2);
    for (let z = -.6; z > -CL; z -= 1.3) { for (const k of [-1, 1]) b(k * 1.02, 0, z - .62, 1.1, .018, 1.24, [82 + R() * 18, 82 + R() * 16, 86 + R() * 14], { em: .028 }); }
    b(0, -.10, ZM, .84, .02, L1, [150, 235, 255], { em: .16 }); for (let z = -.2; z > -CL; z -= .17) b(0, -.005, z, .86, .022, .045, C.ferro); for (const k of [-1, 1]) b(k * .45, 0, ZM, .06, .03, L1, C.ferro);
    // il muro di sinistra: cemento, pannelli di lamiera, il corrimano, i tubi
    b(-CW - .12, 0, ZM, .24, CH, L1, G); for (let z = -1.4, i = 0; z > -CL; z -= 2.62, i++) { const n = i % 3; b(-CW + .02, .12, z - 1.1, .05, n === 1 ? 2.3 : 1.1, 2.34, n === 1 ? RU : [88, 92, 96]); if (n !== 1) b(-CW + .02, 1.3, z - 1.1, .05, 1.12, 2.34, n ? [96, 88, 76] : [64, 82, 86]); for (const y of [.22, 1.12]) for (const q of [-1, 1]) b(-CW + .05, y, z - 1.1 + q * 1.06, .03, .05, .05, C.ferro); }
    for (const [y, r, c] of [[2.62, .07, C.rame], [2.78, .045, C.ruggine], [2.47, .035, C.ferro]]) asta([X(-CW + .15), Y(y), Z(.4)], [X(-CW + .15), Y(y), Z(-CL)], r, c, 0, r, false); for (let z = -2; z > -CL; z -= 3.1) b(-CW + .12, 2.42, z, .18, .44, .06, C.ferro);
    asta([X(-CW + .16), Y(1.02), Z(.2)], [X(-CW + .16), Y(1.02), Z(-CL + .3)], .028, C.ferro, 0, .028, false); for (let z = -1; z > -CL; z -= 2.2) b(-CW + .09, .98, z, .14, .05, .04, C.ferro);
    // i manifesti strappati e le scritte, a sinistra
    [[-3.2, 0], [-4.7, 3], [-8.6, 2], [-13.1, 5], [-19.0, 4], [-20.5, 1], [-27.4, 6], [-33.8, 7], [-35.3, 2]].forEach(([z, i]) => insegna(X(-CW + .062), Y(1.62), Z(z), 1, 0, .78, 1.5, CELLE.m[i], [255, 255, 255], .5, 1));
    const neonS = (z, y, w, h, cel, c, f) => { b(-CW + .06, y - h / 2 - .05, z, .06, h + .1, w + .1, C.nero); insegna(X(-CW + .11), Y(y), Z(z), 1, 0, w, h, cel, c, f); luce(X(-.6), Z(z), 5, c, .9); alone(X(-CW + .3), Y(y), Z(z), 1.5, c, .3); };
    neonS(-10.8, 1.85, 2.5, .62, CELLE.o[1], TINTE.rosso, .5); neonS(-24, 1.72, 1.15, 1.15, CELLE.s[1], TINTE.ciano, .42); neonS(-30.6, 1.95, 2.3, .58, CELLE.o[10], TINTE.rosa, .5);
    // un distributore, uno schedario, un quadro elettrico, casse: chi e' passato di qui
    b(-1.28, 0, -16.2, .62, 1.95, 1, [128, 40, 34]); b(-.955, .85, -16.2, .02, .92, .8, [255, 196, 140], { em: .34 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) b(-.94, .92 + i * .28, -16.52 + j * .16, .03, .2, .09, scegli([[190, 60, 40], [60, 140, 170], [210, 180, 90], [90, 160, 90]]), { em: .1 }); luce(X(-.4), Z(-16.2), 4, TINTE.ambra, 1); alone(X(-.8), Y(1.3), Z(-16.2), 1.2, TINTE.ambra, .3);
    b(-1.33, 0, -36.9, .5, 1.5, .9, [72, 82, 76]); for (let i = 0; i < 3; i++) b(-1.07, .16 + i * .46, -36.9, .03, .36, .8, [84, 94, 88]); b(-1.44, 1.2, -6.6, .16, .8, .56, [92, 96, 90]); b(-1.35, 1.72, -6.44, .02, .05, .05, TINTE.rosso, { em: 1 }); b(-1.35, 1.72, -6.6, .02, .05, .05, TINTE.verde, { em: 1 });
    b(-1.2, 0, -22.1, .6, .42, .7, C.legno); b(-1.24, .42, -22.2, .44, .34, .5, C.legno);
    for (const [a, q, z] of [[2.45, .9, -5.4], [2.5, .7, -14], [2.55, 1.1, -28.6]]) cavo([X(-CW + .1), Y(a), Z(z + 1.7)], [X(-CW + .1), Y(a), Z(z - 1.7)], q, C.nero, .018);
    // il soffitto: costole, i tubi grossi, la canalina dei cavi. I neon li accende tubi() (tremano)
    b(0, CH, ZM, CW * 2 + .5, .3, L1, G2); for (let z = -1; z > -CL; z -= 2.35) b(0, CH - .14, z, CW * 2, .16, .14, G); asta([X(.95), Y(CH - .2), Z(.4)], [X(.95), Y(CH - .2), Z(-CL)], .13, G, 0, .13, false); asta([X(1.28), Y(CH - .17), Z(.4)], [X(1.28), Y(CH - .17), Z(-CL)], .06, C.ruggine, 0, .06, false); b(-.92, CH - .22, ZM, .34, .05, L1, C.ferro); for (let i = 0; i < 4; i++) asta([X(-1.04 + i * .08), Y(CH - .15), Z(.4)], [X(-1.04 + i * .08), Y(CH - .15), Z(-CL)], .02, scegli([C.nero, [90, 30, 26], [40, 60, 70]]), 0, .02, false);
    // il lato del vetro: il parapetto, il davanzale, i montanti, la trave
    b(CW + .1, 0, ZM, .2, .56, L1, G); b(CW, .56, ZM, .42, .07, L1, C.ferro, { em: .028 }); b(CW + .1, 2.66, ZM, .2, CH - 2.66, L1, G); b(CW, 2.6, ZM, .3, .08, L1, C.ferro);
    for (const z of [.2, ...FIN, -CL + .1]) { b(CW, .6, z, .22, 2.04, .13, C.ferro); b(CW - .13, 1.55, z, .03, .16, .05, TINTE.ambra, { em: .55 }); }
    for (let i = 0; i < FIN.length; i++) if (i % 2) b(CW - .02, 1.98, FIN[i] - 2.35, .06, .05, 4.5, C.ferro);
    b(CW - .08, .5, ZM, .03, .03, L1, TINTE.rosso, { em: .5 });
    // il giunto verso la hall e l'architrave della porta in fondo
    b(0, 0, .62, CW * 2 + .5, CH, .2, G2); b(0, CH - .3, -CL + .16, CW * 2, .3, .2, G); insegna(X(0), Y(CH - .17), Z(-CL + .28), 0, 1, 1.5, .24, CELLE.o[13], TINTE.verde, .5);
    // la luce: fredda dall'alto, a pozze; verso il vetro entra quella della piazza
    for (let z = -3.4; z > -CL; z -= 6.4) { luce(X(-.3), Z(z), 5.2, [214, 232, 255], 1); luce(X(-.3), Z(z), 3, [214, 232, 255], .8); alone(X(-.15), Y(CH - .32), Z(z), 1.5, [214, 232, 255], .3); }
    // da fuori: il guscio della sala degli schermi (se no dal vetro si vedrebbe attraverso) e il palazzo da cui parte la passerella
    const SZ = -CL - .5, W = UW + .25; for (const k of [-1, 1]) { b(k * (CW + W) / 2 + k * .1, -.4, SZ + .06, W - CW, UH + .7, .1, G); b(k * (W + .06), -.4, SZ - LU / 2, .12, UH + .7, LU + .4, G); } b(0, CH + .3, SZ + .06, CW * 2 + .4, UH - CH, .1, G); b(0, UH + .3, SZ - LU / 2, W * 2 + .3, .3, LU + .5, G2); b(0, -.7, SZ - LU / 2, W * 2 + .3, .3, LU + .5, G2);
    for (let i = 0; i < 3; i++) b(W + .15, 1.6, SZ - 1.8 - i * 3.1, .1, 1, 2, TINTE.ambra, { em: .16 }); insegna(X(W + .2), Y(4.2), Z(SZ - LU / 2), 1, 0, 6.4, 1.6, CELLE.o[0], TINTE.rosso, .5);
    b(-1, -H0, 8, 13, 22, 14, G); for (let y = -3; y < 14; y += 3.3) for (let z = 3; z < 14; z += 2.6) if (R() < .4) b(5.56, y, z, .1, 1.4, 1.2, scegli([TINTE.ambra, [255, 220, 170]]), { em: .12 + R() * .2 });
    for (let z = -6; z > -CL; z -= 11) { b(-.9, -H0, z, .7, H0 - .3, .7, G); b(.9, -H0, z, .7, H0 - .3, .7, G); }
  }
  const C = await creaCitta(g, L, hi, respiro, { fetta: hi ? [[4, 3], [3, 4], [3, 2], [4, 4], [4, 2], [2, 4], [2, 2], [5, 3], [5, 4], [5, 2]] : [[4, 3], [3, 4], [3, 2], [4, 4], [4, 2]], dentro });
  await respiro();

  /* ---------------- quello che si muove: cielo, antenne, pioggia, chi cammina ---------------- */
  let s = 9; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296); creaCielo(g, L, hi, R);
  // l'occhio: in citta' sta a nord; da qui lo si vede di sbieco oltre il vetro, basso sui palazzi
  const cieloC = new T.ShaderMaterial({ uniforms: U, vertexShader: L.volta.vertexShader, fragmentShader: L.volta.fragmentShader.replace('vec3 C=normalize(vec3(0.,.60,-1.)),X=vec3(1.,0.,0.)', 'vec3 C=normalize(vec3(.90,.40,-.52)),X=normalize(vec3(.52,0.,.90))'), side: T.BackSide, depthWrite: false }); cieloC.toneMapped = false;
  const volta = new T.Mesh(new T.SphereGeometry(500, 32, 20), cieloC); volta.frustumCulled = false; volta.raycast = () => { }; volta.renderOrder = 2; g.add(volta);
  creaAntenne(creaIstanze(g, L), NODI); const V = creaRovina({ g, L, C, hi }), presi = () => D.nodi.filter(Boolean).length; V.subito(!D.festa ? 0 : D.capo ? .34 : .10 + .18 * presi());
  NODI.forEach((n, i) => U.uNodi.value[i].set(n.x, n.z, n.r, D.festa ? D.nodi[i] : 1)); U.uNotte.value = D.capo ? .12 : D.festa ? 1 : .9; U.uPioggia.value = D.festa && !D.capo ? 1 : 0; U.uAlba.value = D.capo ? .55 : 0; U.uOcchio.value.w = D.festa && !D.capo ? 1 : 0; U.uOcchio.value.z = D.capo ? 1 : 0;
  const F = creaGente(g, L, hi, { nemici: 1, passanti: hi ? 44 : 22 }), folla = Array.from({ length: hi ? 44 : 22 }, () => ({ x: -36 + R() * 84, z: -48 + R() * 62, a: R() * 6.28, v: .5 + R() * .6, f: R() * 6, s: R(), t: R() * 5, c: [[.5, .44, .34], [.34, .4, .36], [.62, .3, .2], [.3, .36, .46]][(R() * 4) | 0] }));
  function cammina(dt) {
    F.lontani.azzera(); const mar = !!D.festa;
    for (const q of folla) {
      if ((q.t -= dt) < 0) { q.t = 2 + Math.random() * 6; q.a += (Math.random() - .5) * 2.4; q.fermo = Math.random() < .35; }
      const v = q.fermo ? 0 : q.v * (mar ? .45 + .5 * Math.max(0, Math.sin(q.f * .5)) : 1), x = q.x + Math.sin(q.a) * v * dt, z = q.z + Math.cos(q.a) * v * dt;
      if (x < -38 || x > 50 || z < -50 || z > 15 || C.ostacolo(x, z, .3, 1.5, .4)) q.a += 1.9; else { q.x = x; q.z = z; } q.f += v * dt * 4.2;
      F.lontani.metti(q.x, C.altezza(q.x, q.z, .9, .5, .05), q.z, q.a, q.f, Math.min(1, v / 1.6), 0, 0, 1, 0, 1, q.s, q.c[0], q.c[1], q.c[2], 0, 0, 0, mar ? 1 : 0);
    } F.lontani.invia();
  }
  // la pioggia sta fuori: le righe a sinistra del vetro non si disegnano
  { const n = hi ? 900 : 340, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n; const m0 = L.pioggia.clone(); m0.uniforms = U; m0.vertexShader = m0.vertexShader.replace('vA*=step(0.,p.y);', `vA*=step(0.,p.y)*step(${(OX + CW + .25).toFixed(2)},p.x)*(1.-step(p.z,${(OZ - CL - .3).toFixed(2)})*step(p.x,${(OX + UW + .5).toFixed(2)}));`); const m = new T.Mesh(G, m0); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 9; g.add(m); }

  /* ---------------- il vetro: gocce che scendono, il riflesso del corridoio, lo sporco agli angoli ---------------- */
  const vet = new T.Mesh(new T.PlaneGeometry(CL + .3, 2.04), L.mat('vetroCorr', `varying vec3 vP; varying vec2 vU; void main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `
    uniform float uPioggia; varying vec3 vP; varying vec2 vU;
    float scia(vec2 p,float n){vec2 i=floor(p*vec2(n,1.));float h=h2(i+n),v=fract(p.y*.55+uT*(.10+.32*h)+h*7.),x=fract(p.x*n)-.5+sin(p.y*7.+h*30.)*.13;return smoothstep(.16,.0,abs(x))*smoothstep(.0,.05,v)*pw(1.-v,5.)*step(.45,h);}
    void main(){
      vec3 V=normalize(vP-uCam);float fr=pw(1.-abs(V.x),3.);vec2 p=vec2(-vP.z,vP.y);
      float g=texture2D(uGrana,p*vec2(.5,.35)).r,gg=texture2D(uGrana,p*2.6).g;
      float go=uPioggia*(scia(p,5.)+scia(p+3.7,11.)*.7+smoothstep(.70,.80,texture2D(uGrana,p*7.3).b)*.16);
      vec2 b=abs(vec2(fract((-vP.z+${OZ.toFixed(1)}-2.2)/4.7)-.5,(vP.y-${(H0 + .6).toFixed(2)})/2.04-.5))*2.;float sp=smoothstep(.55,1.05,max(b.x,b.y))*g;
      // quello che ci si specchia dentro: i neon del soffitto, in fila
      float zr=vP.z+V.z/max(abs(V.x),.02)*2.,ne=smoothstep(.5,.0,abs(fract((-zr+${(OZ - 3.4).toFixed(2)})/6.4+.5)-.5)*6.4-.75)*smoothstep(.10,.0,abs(V.y/max(abs(V.x),.02)*2.+vP.y-${(H0 + CH - .3).toFixed(2)})*.35);
      vec3 l=luceQui(vP.xz+vec2(3.,0.)).rgb;
      gl_FragColor=vec4(vec3(.62,.72,.8)*(fr*.05+ne*.07)+(l*.9+vec3(.10,.12,.14))*go*.55+vec3(.10,.095,.085)*sp*.5*(.5+gg),clamp(sp*.62+go*.12+fr*.10,0.,.8));}`,
    { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); vet.geometry.rotateY(-Math.PI / 2); vet.geometry.translate(OX + CW + .02, H0 + 1.62, OZ - CL / 2); vet.matrixAutoUpdate = false; vet.renderOrder = 10; vet.raycast = () => { }; g.add(vet);

  /* ---------------- i neon del soffitto: tremano, uno e' quasi morto ---------------- */
  const pos = []; for (let z = -3.4; z > -CL; z -= 6.4) pos.push(z);
  const tubi = new T.InstancedMesh(new T.BoxGeometry(.07, .05, 1.5), L.mat('tubiCorr', 'varying float vI;void main(){vec4 p=instanceMatrix*vec4(position,1.);vI=p.z;gl_Position=projectionMatrix*modelViewMatrix*p;}', 'varying float vI;void main(){float h=h1(floor(vI)),k=h1(floor(uT*14.)+h*50.);float on=h>.78?step(.45,k):1.-.75*step(.985,k);gl_FragColor=vec4(vec3(1.5,1.85,2.1)*(.12+on),1.);}'), pos.length), M = new T.Matrix4(); pos.forEach((z, i) => tubi.setMatrixAt(i, M.makeTranslation(OX - .15, H0 + CH - .2, OZ + z))); tubi.frustumCulled = false; tubi.raycast = () => { }; g.add(tubi);

  /* ---------------- la porta in fondo: due ante di ferro della citta' ---------------- */
  const ante = [-1, 1].map(k => { const pz = [[new T.BoxGeometry(CW, CH, .16), 0, CH / 2, [84, 86, 92], 0], [new T.BoxGeometry(CW - .16, .5, .2), 0, .5, [116, 74, 52], 0], [new T.BoxGeometry(CW - .16, 1.2, .2), 0, 1.6, [70, 76, 84], 0], [new T.BoxGeometry(.05, CH - .3, .22), -k * (CW / 2 - .06), CH / 2, [255, 190, 90], .35], [new T.BoxGeometry(CW - .16, .05, .21), 0, 2.45, [255, 70, 52], .6]], p = [], n = [], c = []; for (const [q0, x, y, col, em] of pz) { const q = q0.toNonIndexed(); q.translate(OX + k * CW / 2 + x, H0 + y, OZ - CL); p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) c.push(col[0], col[1], col[2], em * 255); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new T.BufferAttribute(new Uint8Array(c), 4, true)); const m = new T.Mesh(G, L.pezzi); m.frustumCulled = false; g.add(m); return { m, k }; });

  let ap = 0;
  return {
    luce: L, citta: C, gruppo: g, ante: ante.map(a => a.m), get aperta() { return ap; },
    update(dt, cam) {   // cam: la camera nelle coordinate del bunker
      U.uT.value += dt; U.uCam.value.set(cam.x + OX, cam.y + H0, cam.z + OZ); const qui = cam.z > -CL - 1.2;   // nella sala degli schermi la citta' non si vede: non si disegna
      ap += ((Math.abs(cam.z + CL) < 4.5 ? 1 : 0) - ap) * Math.min(1, dt * 1.8); ante.forEach(a => { a.m.position.x = a.k * ap * CW * .94; });
      const vede = qui || ap > .03; if (g.visible !== vede) g.visible = vede; if (!vede) return;
      C.guarda(U.uCam.value.x, U.uCam.value.y, U.uCam.value.z); V.update(dt, V.quanto, 0); cammina(dt);
      U.uLampo.value *= Math.exp(-dt * 4); if (D.festa && !D.capo && Math.random() < dt * .05) U.uLampo.value = .8;
      const o = U.uOcchio.value, t = U.uT.value; o.x += (Math.max(-1, Math.min(1, (-cam.z - 20) / 20)) * .7 - o.x) * dt; o.y += ((-.5 + Math.sin(t * .21) * .2) - o.y) * dt;   // ti segue mentre cammini
      if (D.festa && !D.capo) o.z += ((Math.sin(t * .37) * Math.sin(t * .83) > .93 ? 1 : 0) - o.z) * Math.min(1, dt * 9);
    }
  };
}
