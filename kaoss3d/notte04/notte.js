/* =========================================================
   FUORI · NOTTE 04 — l'entrata del mondo esterno.
   Stesso contratto delle altre stanze del sito (buildFuori): main.js
   non sa che dietro e' cambiato tutto. Il mondo di prima sta in
   cestino/fuori-vecchio/.
   ========================================================= */
import * as T from 'three';
import { armeria } from '../guerra.js';
import { spotOcchio } from '../spot.js?v=2';
import { creaLuce } from './luce.js?v=1';
import { creaCitta, NODI, quartiere } from './citta.js?v=1';
import { atlante } from './insegne.js?v=1';
import { creaGente, creaEffetti, creaCielo } from './gente.js?v=1';
import { creaGiocatore } from './giocatore.js?v=1';
import { creaNemici } from './nemici.js?v=1';
import { creaPartita } from './partita.js?v=1';
import { creaSuono } from './musica.js?v=1';

export const Y = -420;
export async function buildFuori(scene, ctx) {
  const hi = ctx.quality.high, g = new T.Group(); g.position.y = Y; g.updateMatrixWorld(true); scene.add(g);
  const respiro = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const L = creaLuce(hi), U = L.U; U.uAtl.value = atlante(hi); await respiro();
  const C = await creaCitta(g, L, hi, respiro); let s = 9; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  const F = creaGente(g, L, hi, { nemici: hi ? 40 : 24, passanti: hi ? 44 : 18 }); creaCielo(g, L, hi, R); await respiro();
  const volta = new T.Mesh(new T.SphereGeometry(500, 32, 20), L.volta); volta.frustumCulled = false; volta.raycast = () => { }; volta.renderOrder = 2; volta.layers.enable(1); g.add(volta);
  { const n = hi ? 1300 : 460, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n; const m = new T.Mesh(G, L.pioggia); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 9; m.material.side = T.DoubleSide; g.add(m); }

  /* ---- i ripetitori (cinque uguali, un disegno solo), le casse, la sbarra della valle ---- */
  const dorme = L.mat('ripetitori', /* glsl */`attribute vec4 aC; varying vec3 vP,vN; varying vec4 vC; varying vec2 vI; void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(instanceMatrix)*normal;vC=aC;vI=instanceColor.rg;gl_Position=projectionMatrix*modelViewMatrix*p;}`, /* glsl */`varying vec3 vP,vN; varying vec4 vC; varying vec2 vI;
    void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);vec3 c=vC.rgb*vC.rgb*(neon(vP,n)+cielo(n)*1.5)*1.4;float w=malato(vP.xz);float o=.65+.35*sin(uT*4.-vP.y*1.7);vec3 k=vI.y>.5?vec3(1.6,.9,.3):mix(vec3(.25,1.35,1.5),vec3(1.9,.10,.05),w);c+=k*vC.a*3.*o;c+=(luceQui(vP.xz+n.xz*2.).rgb+.05)*pow(1.-max(0.,-dot(V,n)),3.)*.5;gl_FragColor=vec4(aria(c,vP),1.);}`);
  const istanze = (pezzi, posti, tipo) => { const p = [], n = [], c = []; for (const [geo, x, y, z, col, em] of pezzi) { const q = geo.index ? geo.toNonIndexed() : geo; q.translate(x, y, z); p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) c.push(col[0] / 255, col[1] / 255, col[2] / 255, em); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aC', new T.Float32BufferAttribute(c, 4)); const m = new T.InstancedMesh(G, dorme, posti.length), M = new T.Matrix4(); posti.forEach((q, i) => { m.setMatrixAt(i, M.makeTranslation(q.x, q.y, q.z)); m.setColorAt(i, new T.Color(0, tipo, 0)); }); m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m); return m; };
  { const A1 = [70, 74, 84], S1 = [34, 36, 44], z = [255, 255, 255], B = (w, h, d) => new T.BoxGeometry(w, h, d), pz = [[new T.CylinderGeometry(.75, 1.1, .7, 8), 0, .35, 0, A1, 0], [new T.CylinderGeometry(.16, .34, 8.4, 6), 0, 4.6, 0, S1, 0], [new T.TorusGeometry(1.5, .12, 6, 24).rotateX(1.57), 0, 5.2, 0, z, .8], [new T.TorusGeometry(1.05, .09, 6, 20).rotateX(1.57), 0, 6.7, 0, z, .8], [new T.SphereGeometry(.62, 14, 10), 0, 9.2, 0, z, .55], [new T.TorusGeometry(.95, .07, 6, 24), 0, 9.2, 0, A1, 0], [B(.7, .5, .1), 0, 1.25, .62, z, .5]]; for (let i = 0; i < 4; i++) { const a = i * 1.5708; pz.push([B(.12, 5, .12), Math.cos(a) * .62, 2.9, Math.sin(a) * .62, A1, 0], [B(.05, 3.4, .05), Math.cos(a) * .72, 2.7, Math.sin(a) * .72, z, .7]); } istanze(pz, NODI, 0); NODI.forEach(n => C.muro(n.x - .8, n.z - .8, n.x + .8, n.z + .8, n.y - .2, n.y + 8, '')); }
  const casse = istanze([[new T.BoxGeometry(1, .55, .6), 0, .28, 0, [120, 84, 50], 0], [new T.BoxGeometry(1.04, .07, .64), 0, .42, 0, [255, 255, 255], .5], [new T.BoxGeometry(.16, .2, .66), 0, .3, 0, [255, 255, 255], .7]], C.casse, 1);
  let chiusa = null; const barra = new T.Mesh(new T.PlaneGeometry(17, 9, 1, 1), L.mat('sbarra', /* glsl */`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position+vec3(0.,4.5,-118.4);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`varying vec2 vU;varying vec3 vP;void main(){float g=texture2D(uGrana,vU*vec2(1.,.5)+vec2(0.,uT*.05)).r;float l=smoothstep(.42,.5,abs(fract(vU.y*9.-uT*.3)-.5));gl_FragColor=vec4(vec3(1.5,.09,.05)*(.10+.55*l+.35*g*g)*exp(-distance(vP,uCam)*.006),1.);}`, { transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); barra.raycast = () => { }; barra.frustumCulled = false; barra.renderOrder = 6; g.add(barra);
  const muroV = C.muro(-8.5, -119, 8.5, -117.8, 0, 9, 'sbarra'); const sbarra = si => { chiusa = si; barra.visible = si; muroV.y1 = si ? 30 : -9; muroV.y0 = si ? 0 : -10; }; sbarra(true);

  /* ---- il grande schermo della piazza: neve da lontano, da vicino lo spot dell'occhio (lo stesso dell'hangar) ---- */
  const neve = L.mat('neve', 'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz-vec3(0.,-420.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`varying vec2 vU;varying vec3 vP;void main(){vec2 c=floor(vU*vec2(192.,108.));float n=h2(c+floor(uT*18.)*vec2(7.,13.));float b=smoothstep(.0,.08,abs(fract(vU.y*1.3-uT*.11)-.5)-.42);vec3 k=vec3(.42,.52,.66)*(n*n*1.3+b*.5)*(.85+.15*sin(vU.y*700.));gl_FragColor=vec4(aria(k,vP),1.);}`);
  const schermo = new T.Mesh(new T.PlaneGeometry(27.6, 15.5), neve); schermo.position.set(-52.1, 15.7, -18); schermo.rotation.y = Math.PI / 2; schermo.raycast = () => { }; schermo.layers.enable(1); g.add(schermo);
  const spot = spotOcchio({ volume: .22, entra: 34, esce: 42 }); spot.aggiungi(schermo, 27.6, 15.5);

  /* ---- chi gioca ---- */
  const A = armeria(ctx), musica = creaSuono(ctx), suono = musica.suono, pot = {};
  const P = creaGiocatore({ C, Y, ctx, A, suono, pot }), E = creaEffetti(g, L, hi, (x, z, y = 1) => C.altezza(x, z, y, .1, .02));
  const su = {}, N = creaNemici({ C, E, F, A, g, Y, ctx, hi, P, suona: suono, su }), G = creaPartita({ C, N, E, L, A, P, ctx, hi, suono, Y, sbarra }); su.morto = G.morto; su.danno = G.danno; su.capoMorto = G.capoMorto; Object.setPrototypeOf(pot, G.D.pot);
  ctx.menuZona = ctx.menuZona || {}; ctx.menuZona.fuori = [G.pagina];

  /* le armi del sito chiedono: chi si puo' colpire, cosa ferma i colpi, cosa succede */
  const muro = new T.Object3D(), vR = new T.Vector3(), dn = new T.Vector3(), basso = new T.Vector3(0, .6, 0); g.add(muro);
  muro.raycast = (rc, hits) => { const o = rc.ray.origin, d = rc.ray.direction, m = C.raggio(o.x, o.y - Y, o.z, d.x, d.y, d.z, rc.far); if (m < rc.far - 1e-3) hits.push({ distance: m, point: o.clone().addScaledVector(d, m), object: muro, normale: C.RN.clone() }); };
  const SC = [[1, .8, .4], [1, .95, .7]], PO = [[.5, .48, .45], [.3, .3, .32]];
  const stanza = { g, ostacoli: [muro], bersagli: N.bersagli, effetti: E, colpisci(b, p, d, f, taglio) { const q = p.clone(); q.y -= Y; dn.copy(d); if (b.userData.boss) { N.boss.ferisci(f, b.userData.boss); E.emetti(q, basso, b.userData.boss === 'corpo' ? 5 : 16, 6, SC, 1.4); if (b.userData.boss !== 'corpo') E.lampo(q.x, q.y, q.z, 1.6, .2, [2, .8, .4]); } else N.ferisci(b.userData.nem, f, dn, b.userData.parte, q, taglio); },
    impatto(p, h) { const n = h.normale || basso; E.emetti(p, n, 5, 3.6, SC, 1); E.emetti(p, n, 5, 1.6, PO, 1); E.lampo(p.x + n.x * .05, p.y + n.y * .05, p.z + n.z * .05, .28, .1, [1.6, 1, .5]); },
    esplosione(p, R0, f) { N.scoppia(p.x, p.y, p.z, R0 * 1.5, 0, f * 1.3); }, sparo() { N.rumore(38); const d = ctx.camera.getWorldDirection(vR), o = { x: P.x + d.x * 1.4 + Math.cos(ctx.viaggio.st.yaw) * .17, y: P.y + 1.5 + d.y * 1.4, z: P.z + d.z * 1.4 - Math.sin(ctx.viaggio.st.yaw) * .17 }; const m = Math.min(60, C.raggio(P.x, P.y + P.OCCHI, P.z, d.x, d.y, d.z, 60)); if (A.arma !== 'lanciagranate' && !(A.mira > .8)) E.tratto(o, { x: P.x + d.x * m, y: P.y + P.OCCHI + d.y * m, z: P.z + d.z * m }, .018, [1.4, 1, .55], .06); E.lampo(o.x, o.y, o.z, .8, .07, [1.8, 1.1, .5]); }, morte() { G.morte(); } };

  /* le uniche luci vere: servono alle mani e all'arma, e prendono il colore del neon dove sei */
  const emi = new T.HemisphereLight(0x7a8cb0, 0x38202c, 2.2), neon = new T.PointLight(0xffffff, 0, 5, 1.2); g.add(emi, neon); const cN = new T.Color(), cM = new T.Color(1, 1, 1);

  /* le armi del sito sono di metallo: senza qualcosa da riflettere restano nere. Una stanzetta di neon, cotta una volta */
  let env = null, env0 = null; function riflessiArma(r) { const p = new T.PMREMGenerator(r), q = new T.Scene(), b = (x, y, z, w, h, d, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); q.add(m); }; q.background = new T.Color(0x0b0f18); b(-6, 2, -1, .4, 4, 7, 0xff4fae, 7); b(6, 3, 1, .4, 5, 6, 0x38d6ff, 7); b(0, 7, 0, 5, .3, 5, 0x9fb4d8, 5); b(2, 1, 7, 6, 2, .3, 0xffa64d, 5); b(0, -5, 0, 14, .2, 14, 0x1a2030, 1); env = p.fromScene(q, .03).texture; p.dispose(); q.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); }

  /* ---- i passanti: girano attorno agli isolati, solo dove l'occhio non guarda piu' ---- */
  const gente = [], { xs, zs } = C.isolati, nP = hi ? 120 : 60; for (let i = 0; i < nP; i++) { const a = 1 + ((R() * 5) | 0), b = (R() * 5) | 0; if ((b === 3 || b === 5) && (a === 2 || a === 3)) continue; if (b === 0 && (a === 2 || a === 3)) continue; const x0 = xs[a * 2] + 1.4, x1 = xs[a * 2 + 1] - 1.4, z1 = zs[b * 2] - 1.4, z0 = zs[b * 2 + 1] + 1.4, c = new T.Color().setHSL([.52, .92, .08, .75, .58][i % 5], .8, .6), k = R() * .5 + .25; gente.push({ x0, x1, z0, z1, giro: 2 * (x1 - x0 + z1 - z0), s: R() * 400, v: (R() < .5 ? -1 : 1) * (1 + R() * .5), f: R() * 6, corre: 0, om: c, k, seme: R(), of: (R() - .5) * 1.1, yaw: 0 }); }
  function passanti(dt) {
    F.passanti.azzera(); const max = hi ? 78 : 48, pauraX = N.inCaccia > 0;
    for (const q of gente) { const cx = Math.max(q.x0, Math.min(q.x1, P.x)), cz = Math.max(q.z0, Math.min(q.z1, P.z)); if (Math.abs(cx - P.x) > max || Math.abs(cz - P.z) > max) continue; let s1 = ((q.s % q.giro) + q.giro) % q.giro, x, z, dx = 0, dz = 0; const w = q.x1 - q.x0, h = q.z1 - q.z0; if (s1 < w) { x = q.x0 + s1; z = q.z0 + q.of; dx = 1; } else if ((s1 -= w) < h) { x = q.x1 + q.of; z = q.z0 + s1; dz = 1; } else if ((s1 -= h) < w) { x = q.x1 - s1; z = q.z1 + q.of; dx = -1; } else { s1 -= w; x = q.x0 + q.of; z = q.z1 - s1; dz = -1; } const d = Math.hypot(x - P.x, z - P.z); if (d > max) { q.s += q.v * dt; continue; } let mal = 0; for (let i = 0; i < 5; i++) { const n = U.uNodi.value[i]; if (n.w < .5 && Math.hypot(x - n.x, z - n.y) < n.z * .9) mal = 1; } if (mal) { q.s += q.v * dt; continue; }
      q.corre += (((pauraX && d < 34) ? 1 : 0) - q.corre) * Math.min(1, dt * 2); const fermo = d < 1.1 && !q.corre, v = fermo ? 0 : q.v * (1 + q.corre * 2.6); q.s += v * dt; q.f += Math.abs(v) * dt * 4.2; const a = Math.atan2(dx * Math.sign(q.v), dz * Math.sign(q.v)); q.yaw += Math.atan2(Math.sin(a - q.yaw), Math.cos(a - q.yaw)) * Math.min(1, dt * 6); const o = C.altezza(x, z, .4, .4, .05); F.passanti.metti(x, o, z, q.yaw, q.f, Math.min(1, Math.abs(v) / 2.6 + .12), 0, 0, .93 + q.seme * .14, 0, 1, q.seme, q.om.r * (.5 + q.k), q.om.g * (.5 + q.k), q.om.b * (.5 + q.k), 0); }
    F.passanti.invia();
  }

  /* ---- il riflesso: la citta' capovolta, piccola, solo i pezzi grossi (livello 1) ---- */
  const rt = new T.WebGLRenderTarget(hi ? 640 : 256, hi ? 360 : 256, { type: T.HalfFloatType, depthBuffer: true }); rt.texture.generateMipmaps = false; U.uRif.value = rt.texture;
  const cR = new T.PerspectiveCamera(); cR.layers.set(1); const m4 = new T.Matrix4(), rC = new T.Vector3(), tA = new T.Vector3(), mezzo = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), specchio = new T.Matrix4(); let giroR = 0; const lente = new T.Vector3();
  function riflesso(camera, renderer) {
    if (!renderer || P.y > 26) { U.uRifOk.value = P.y > 26 ? 0 : U.uRifOk.value; return; } if (!hi && (giroR++ & 1) && U.uRifOk.value) return;
    const w = hi ? Math.min(768, Math.round(renderer.domElement.width * .5)) : Math.min(300, Math.round(renderer.domElement.width * .5)), h = Math.max(64, Math.round(w / camera.aspect)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); rC.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(tA); cR.position.set(rC.x, 2 * Y - rC.y, rC.z); cR.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new T.Quaternion())); cR.up.y *= -1; cR.up.negate(); cR.lookAt(rC.x + tA.x, 2 * Y - rC.y - tA.y, rC.z + tA.z); cR.projectionMatrix.copy(camera.projectionMatrix); cR.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cR.updateMatrixWorld();
    U.uRifM.value.copy(mezzo).multiply(cR.projectionMatrix).multiply(cR.matrixWorldInverse).multiply(g.matrixWorld);
    const u0 = lente.copy(U.uCam.value); U.uCam.value.set(rC.x, Y - rC.y, rC.z); const tr = renderer.getRenderTarget(), sm = renderer.shadowMap.autoUpdate, ex = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cR); renderer.setRenderTarget(tr); renderer.shadowMap.autoUpdate = sm; renderer.toneMapping = ex; U.uCam.value.copy(u0); U.uRifOk.value = 1;
  }

  let fog0 = null, fov0 = 0, near0 = 0, far0 = 0, strada = 0, rend = null, primo = true;
  const obj = {
    Y, group: g, interact: [], nodes: [], colliders: [], bounds: { x0: -149, x1: 149, z0: -164, z1: 164 }, pavimento: 'asfalto', ambiente: 'notte04',
    entry: { pos: [0, Y + P.OCCHI, 147], look: [0, Y + P.OCCHI + .4, 0] }, libero: () => true,
    benvenuto: 'fuori. è la notte quattro, e piove ancora. l\'occhio guarda la città: spegnigli i ripetitori.',
    get suono() { return { pavimento: 'muto' }; }, partita: G, nemici: N, giocatore: P, citta: C, luce: L,
    primaDisegno(camera) { riflesso(camera, rend); }, dopoDisegno() { },
    attiva(si) {
      const c = ctx.camera, st = ctx.viaggio.st;
      if (si) {
        fog0 = scene.fog; scene.fog = null; if (!env) riflessiArma(ctx.renderer); env0 = scene.environment; scene.environment = env; fov0 = c.fov; near0 = c.near; far0 = c.far; c.fov = Math.max(c.fov, ctx.touch ? 78 : 80); c.near = .07; c.far = 1200; c.updateProjectionMatrix(); A.fov0 = null; A.stanza = stanza; A.mostra(true); st.motore = P.motore; P.adotta(); st.fuori = P.ancoraQui; G.attiva(true); musica.attiva(true); spot.attiva(true);
        if (!Object.values(A.armi).some(q => q.presa)) { A.armi.pistola.presa = true; } if (!A.arma) A.impugna('pistola'); A.hud(); if (primo) { primo = false; G.grande('Notte 04', G.presi() ? 'BENTORNATO FUORI' : 'L\'OCCHIO GUARDA LA CITTÀ', 4.5); }
      } else { G.attiva(false); musica.attiva(false); spot.attiva(false); st.motore = null; st.fuori = null; scene.environment = env0; if (A.stanza === stanza) A.stanza = null; A.mostra(false); scene.fog = fog0; c.fov = fov0; c.near = near0; c.far = far0; c.updateProjectionMatrix(); }
    },
    update(t, dt, camera, renderer) {
      rend = renderer; U.uT.value += dt; const T0 = U.uT.value; P.occhio.set(P.x, P.y + P.OCCHI, P.z); U.uCam.value.set(camera.position.x, camera.position.y - Y, camera.position.z);
      P.cerca(dt); N.update(dt); passanti(dt); G.update(T0, dt); E.update(dt); A.update(t, dt); spot.aggiorna(camera, dt); musica.update(dt, G.pericolo(), N.boss.vivo ? 1 : 0, P.y);
      if (P.aTerra && P.vel > .6) { strada += P.vel * dt; if (strada > (P.corre ? 2.15 : 1.5)) { strada = 0; suono(P.y < .1 ? 'pozza' : 'passo', P.corre ? 1 : .75); } }
      const f = A.fov0; if (f != null) { const base = Math.max(fov0, ctx.touch ? 78 : 80), v2 = base + (P.scattoT > 0 ? 9 : P.gancio ? 12 : P.corre ? 5 : 0); A.fov0 = f + (v2 - f) * Math.min(1, dt * 8); }
      C.luceA(P.x, P.z, cN); const m = Math.max(cN.r, cN.g, cN.b, .02); cM.lerp(cN, Math.min(1, dt * 5)); neon.color.copy(cM).multiplyScalar(1 / Math.max(.05, Math.max(cM.r, cM.g, cM.b))); neon.intensity = 5 + 16 * m; const y = ctx.viaggio.st.yaw; neon.position.set(P.x - Math.cos(y) * .9 - Math.sin(y) * .2, P.y + 2.3, P.z + Math.sin(y) * .9 - Math.cos(y) * .2); emi.intensity = 2.2 + U.uLampo.value * 3;
      C.casse.forEach((q, i) => { if (G.D.casse.includes(i) && !q.via) { q.via = 1; casse.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); casse.instanceMatrix.needsUpdate = true; } });
    }
  };
  ctx.__notte04 = obj;   // per le prove (window.__kaoss.ctx)
  return obj;
}
