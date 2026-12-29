/* =========================================================
   FUORI · NOTTE 04 — l'entrata del mondo esterno.
   Stesso contratto delle altre stanze del sito (buildFuori): main.js
   non sa che dietro e' cambiato tutto. Il mondo di prima sta in
   cestino/mondo-esterno-vecchio/.
   ========================================================= */
import * as T from 'three';
import { armeria } from '../guerra.js';
import { schermiVideo } from '../schermi.js?v=10';
import { creaTransizione } from '../transizione.js?v=1';
import { creaLuce } from './luce.js?v=9';
import { creaCitta, NODI, quartiere } from './citta.js?v=11';
import { atlante } from './insegne.js?v=3';
import { creaGente, creaEffetti, creaCielo } from './gente.js?v=6';
import { creaGiocatore } from './giocatore.js?v=5';
import { riflessiArma } from './riflessi.js?v=1';
import { CONFINI } from './citta.js?v=11';
import { creaNemici } from './nemici.js?v=5';
import { creaPartita, TRE } from './partita.js?v=15';
import { creaSuono } from './musica.js?v=3';
import { falcata } from '../passi.js?v=1';
import { creaFesta } from './festa.js?v=11';
import { creaRovina } from './rovina.js?v=8';
import { creaIstanze, creaAntenne } from './antenna.js?v=1';

export const Y = -420;
export async function buildFuori(scene, ctx) {
  const hi = ctx.quality.high, g = new T.Group(); g.position.y = Y; g.updateMatrixWorld(true); scene.add(g);
  const respiro = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const L = creaLuce(hi), U = L.U; U.uAtl.value = atlante(hi); await respiro();
  const C = await creaCitta(g, L, hi, respiro); let s = 9; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  const F = creaGente(g, L, hi, { nemici: hi ? 40 : 24, passanti: hi ? 72 : 30 }); creaCielo(g, L, hi, R); await respiro();
  const volta = new T.Mesh(new T.SphereGeometry(500, 32, 20), L.volta); volta.frustumCulled = false; volta.raycast = () => { }; volta.renderOrder = 2; volta.layers.enable(1); g.add(volta);
  { const n = hi ? 1300 : 460, G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute([-1, -.5, 0, 1, -.5, 0, 1, .5, 0, -1, .5, 0], 3)); G.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); G.setAttribute('aP', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = n; const m = new T.Mesh(G, L.pioggia); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 9; m.material.side = T.DoubleSide; g.add(m); }

  /* ---- i ripetitori (cinque uguali, un disegno solo), le casse, la sbarra della valle ---- */
  const istanze = creaIstanze(g, L); creaAntenne(istanze, NODI); NODI.forEach(n => C.muro(n.x - .8, n.z - .8, n.x + .8, n.z + .8, n.y - .2, n.y + 8, ''));
  const casse = istanze([[new T.BoxGeometry(1, .55, .6), 0, .28, 0, [120, 84, 50], 0], [new T.BoxGeometry(1.04, .07, .64), 0, .42, 0, [255, 255, 255], .5], [new T.BoxGeometry(.16, .2, .66), 0, .3, 0, [255, 255, 255], .7]], Array.from({ length: 24 }, () => ({ x: 0, y: -50, z: 0 })), 1); let nCasse = 0, vers = -1;
  let chiusa = null; const barra = new T.Mesh(new T.PlaneGeometry(17, 9, 1, 1), L.mat('sbarra', /* glsl */`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position+vec3(0.,4.5,-118.4);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`varying vec2 vU;varying vec3 vP;void main(){float g=texture2D(uGrana,vU*vec2(1.,.5)+vec2(0.,uT*.05)).r;float l=smoothstep(.42,.5,abs(fract(vU.y*9.-uT*.3)-.5));gl_FragColor=vec4(vec3(1.5,.09,.05)*(.10+.55*l+.35*g*g)*exp(-distance(vP,uCam)*.006),1.);}`, { transparent: true, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); barra.raycast = () => { }; barra.frustumCulled = false; barra.renderOrder = 6; g.add(barra);
  const muroV = C.muro(-8.5, -119, 8.5, -117.8, 0, 9, 'sbarra'); const sbarra = si => { chiusa = si; barra.visible = si; muroV.y1 = si ? 30 : -9; muroV.y0 = si ? 0 : -10; }; sbarra(true);

  /* ---- IL GRANDE SCHERMO DELLA PIAZZA: finche' la citta' e' in pace, Memorie del Cosmo, i quattro video, uno dopo l'altro (YouTube, come
     nell'hangar: lo schermo e' un buco nella scena, il video sta dietro). Da lontano, mentre il video arriva, o se gli
     schermi non sono stati accettati: l'occhio di Memorie del Cosmo che gira nella neve, col titolo.
     Attaccata l'antenna il segnale salta: sullo schermo resta l'occhio, e i video si vedono a tutto schermo nelle
     transizioni (transizione.js), quando un ripetitore e' preso ---- */
  const VIDEO_COSMO = ['ewnP55nij-w', 'J3xjF9M7McU', 'ljEb-Hk1RXM', 'kdEGkCbDpNo'];   // l'occhio nel cielo · la presentazione · la danza · il corto intero
  const occhioT = new T.TextureLoader().load(new URL('../occhio.webp', import.meta.url).href); occhioT.generateMipmaps = false; occhioT.minFilter = T.LinearFilter; U.uCosmo = { value: occhioT };   // 10 x 6 fotogrammi
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const f = c.getContext('2d'), si = !!window.videoEsterni; f.fillStyle = '#000'; f.fillRect(0, 0, 1024, 576); f.textAlign = 'center'; f.fillStyle = '#fff'; f.font = '700 74px "Arial Narrow", Arial, sans-serif'; f.fillText('MEMORIE DEL COSMO', 512, 486); f.font = '400 27px Consolas, monospace'; f.fillText(si ? 'ANNO 3013 DOPO TIX' : 'per accendere lo schermo: menu · schermi e cookie', 512, 532); const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; U.uTitolo = { value: t }; }
  const neve = L.mat('neve', 'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz-vec3(0.,-420.,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`uniform sampler2D uCosmo,uTitolo;varying vec2 vU;varying vec3 vP;void main(){
    vec2 u=vU;float st=step(.965,h2(vec2(floor(uT*5.),3.)));u.x+=(h2(vec2(floor(u.y*40.),floor(uT*22.)))-.5)*(.004+.07*st);
    vec2 c=floor(u*vec2(192.,108.));float n=h2(c+floor(uT*18.)*vec2(7.,13.)),b=smoothstep(.0,.08,abs(fract(u.y*1.3-uT*.11)-.5)-.42);
    vec2 e=(u-vec2(.5,.60))*vec2(16./9.,1.)/.62+.5;float q=floor(mod(uT*11.,60.));vec3 k=vec3(0.);
    if(e.x>.02&&e.x<.98&&e.y>.02&&e.y<.98){vec2 s=(vec2(mod(q,10.),5.-floor(q/10.))+e)/vec2(10.,6.);k=texture2D(uCosmo,s).rgb;k=k*k*1.5;}
    float ti=texture2D(uTitolo,u).r;k+=vec3(.92,.86,.76)*ti*(.75+.25*sin(uT*3.));
    k+=vec3(.42,.52,.66)*(n*n*.20+b*.28);k*=.80+.20*sin(vU.y*700.);k*=1.-dot(vU-.5,vU-.5)*.9;gl_FragColor=vec4(aria(k,vP),1.);}`);
  const schermo = new T.Mesh(new T.PlaneGeometry(27.6, 15.5), neve); schermo.position.set(-52.1, 15.7, -18); schermo.rotation.y = Math.PI / 2; schermo.raycast = () => { }; schermo.layers.enable(1); g.add(schermo);
  const video = schermiVideo(ctx, { audio: true, volume: .34, vicino: 16, lontano: 62, giro: VIDEO_COSMO, voce: 0, zitto: () => Z && Z.fase !== 'quiete' && Z.fase !== 'gioco' });   // durante la festa la musica e' una sola
  video.aggiungi(schermo, 27.6, 15.5, VIDEO_COSMO[0], neve, 'Memorie del Cosmo', hi ? 960 : 640);
  let dentroS = false, sT = 0; const guardaSchermo = dt => { if ((sT -= dt) > 0) return; sT = .4; const d = Math.hypot(P.x + 52, P.z + 18); const si = Z.fase === 'quiete' && d < (dentroS ? (hi ? 105 : 74) : (hi ? 92 : 60)); if (si !== dentroS) { dentroS = si; video.accendi(si); } };   // lontano il lettore si spegne (e si ricorda dov'era)
  (ctx.alMenu = ctx.alMenu || new Set()).add(si => { if (dentroS && video.acceso) video.pausa(si); });

  /* ---- chi gioca ---- */
  let Z = null;
  const A = armeria(ctx), musica = creaSuono(ctx), suono = musica.suono, pot = {};
  /* il gioco si ferma, va in onda il video, si riprende. 1-5 i ripetitori; 6 la fine: il corto intero */
  const TR = creaTransizione({ occhio: new URL('../occhio.webp', import.meta.url).href, touch: ctx.touch }), ONDA = [null, [0, 0, 45, 'l\'occhio nel cielo'], [1, 0, 45, 'la presentazione'], [2, 0, 45, 'la danza'], [3, 0, 45, 'il corto'], [3, 45, 60, 'il corto'], [3, 0, 3600, 'il corto intero']];
  function transizione(k, poi) { const q = ONDA[k]; if (!q || ctx.pausa) return poi(); ctx.pausa = true; A.grilletto = false; A.miraSu = false; ctx.viaggio.st.keys = {}; musica.attiva(false); TR.vai({ video: VIDEO_COSMO[q[0]], da: q[1], per: q[2], sotto: q[3] }).then(() => { ctx.pausa = false; if (ctx.viaggio.st.motore === P.motore) musica.attiva(true); poi(); }); }
  const P = creaGiocatore({ C, Y, ctx, A, suono, pot, confini: CONFINI }), E = creaEffetti(g, L, hi, (x, z, y = 1) => C.altezza(x, z, y, .1, .02));
  const su = {}, N = creaNemici({ C, E, F, A, g, Y, ctx, hi, P, suona: suono, su }), G = creaPartita({ C, N, E, L, A, P, ctx, hi, suono, Y, sbarra, transizione }); su.morto = G.morto; su.danno = G.danno; su.capoMorto = G.capoMorto; su.livello = G.livello; Object.setPrototypeOf(pot, G.D.pot);
  ctx.menuZona = ctx.menuZona || {}; ctx.menuZona.fuori = [G.pagina];

  /* le armi del sito chiedono: chi si puo' colpire, cosa ferma i colpi, cosa succede */
  const muro = new T.Object3D(), vR = new T.Vector3(), dn = new T.Vector3(), basso = new T.Vector3(0, .6, 0); g.add(muro);
  muro.raycast = (rc, hits) => { const o = rc.ray.origin, d = rc.ray.direction, m = C.raggio(o.x, o.y - Y, o.z, d.x, d.y, d.z, rc.far); if (m < rc.far - 1e-3) hits.push({ distance: m, point: o.clone().addScaledVector(d, m), object: muro, normale: C.RN.clone() }); };
  const SC = [[1, .8, .4], [1, .95, .7]], PO = [[.5, .48, .45], [.3, .3, .32]];
  const stanza = { g, ostacoli: [muro], bersagli: () => Z ? Z.bersagli(N.bersagli()) : N.bersagli(), usa: () => A.riposta && G.scelta ? (G.usa(), true) : false, effetti: E, prese: N.prese, colpisci(b, p, d, f, taglio) { const q = p.clone(); q.y -= Y; dn.copy(d); if (b.userData.gente) return Z.ferisci(b.userData.nem, f, dn, q); if (b.userData.boss) { N.boss.ferisci(f, b.userData.boss); E.emetti(q, basso, b.userData.boss === 'corpo' ? 5 : 16, 6, SC, 1.4); if (b.userData.boss !== 'corpo') E.lampo(q.x, q.y, q.z, 1.6, .2, [2, .8, .4]); } else N.ferisci(b.userData.nem, f, dn, b.userData.parte, q, taglio); },
    impatto(p, h) { const n = h.normale || basso; E.emetti(p, n, 5, 3.6, SC, 1); E.emetti(p, n, 5, 1.6, PO, 1); E.lampo(p.x + n.x * .05, p.y + n.y * .05, p.z + n.z * .05, .28, .1, [1.6, 1, .5]); },
    esplosione(p, R0, f) { N.scoppia(p.x, p.y, p.z, R0 * 1.5, 0, f * 1.3); Z.scoppia(p.x, p.y, p.z, R0 * 1.5, f * 1.3); }, sparo() { N.rumore(38); Z.spavento(34); const d = A.direzione ? A.direzione(vR) : ctx.camera.getWorldDirection(vR), o = { x: P.x + d.x * 1.4 + Math.cos(ctx.viaggio.st.yaw) * .17, y: P.y + 1.5 + d.y * 1.4, z: P.z + d.z * 1.4 - Math.sin(ctx.viaggio.st.yaw) * .17 }; const m = Math.min(60, C.raggio(P.x, P.y + P.OCCHI, P.z, d.x, d.y, d.z, 60)); if (A.arma !== 'lanciagranate' && !(A.mira > .8)) E.tratto(o, { x: P.x + d.x * m, y: P.y + P.OCCHI + d.y * m, z: P.z + d.z * m }, .018, [1.4, 1, .55], .06); E.lampo(o.x, o.y, o.z, .8, .07, [1.8, 1.1, .5]); }, morte() { G.morte(); } };

  /* le uniche luci vere: servono alle mani e all'arma, e prendono il colore del neon dove sei */
  const emi = new T.HemisphereLight(0x94a0b4, 0x241f22, 1.7), neon = new T.PointLight(0xffffff, 0, 5, 1.2); g.add(emi, neon); const cG = new T.Color(0xd8b48c), cN = new T.Color(), cM = new T.Color(1, 1, 1);

  /* le armi del sito sono di metallo: senza qualcosa da riflettere restano nere. Una stanzetta di neon, cotta una volta */
  let env = null, env0 = null; 

  /* ---- la gente e la festa (festa.js) ---- */
  const tre = () => { for (const k in A.armi) A.armi[k].presa = TRE.includes(k) || (G.D.armi || []).includes(k); A.segrete('fuori'); if (A.arma && !A.armi[A.arma].presa) A.arma = null; };   // solo quelle di qui: niente armi di Lucidus o delle altre stanze
  Z = creaFesta({ C, F, P, A, N, E, L, g, ctx, hi, suono, R, armato: () => { tre(); A.impugna('mitra'); A.mostra(true); A.stato = 'cambio'; A.t = 0; A.hud(); }, finita: () => G.comincia() }); G.festa(Z);

  /* ---- la rovina (rovina.js), e quello che si muove nella Edward Industries: le presse, le vasche piene, i giganti mai finiti ---- */
  const V = creaRovina({ g, L, C, hi }); V.subito(G.rovina());
  C.vasche.forEach((w, i) => F.campioni.metti(w.x, w.y + .25, w.z, w.k > 0 ? -1.57 : 1.57, i * 1.7, 0, .08, 0, .96, 0, i % 5 === 3 ? 0 : 1, (i * .137 + .05) % 1, i % 4 === 1 ? 2.6 : 1, i % 4 === 1 ? .12 : 1, i % 4 === 1 ? .1 : 1, .1, 0, .25)); F.campioni.invia();
  F.incompiuti.metti(-46.5, .16, -124.6, 2.3, 0, 0, .1, 0, 5.4, 0, 0, .31); F.incompiuti.metti(43, .16, -159.6, -.7, 0, 0, .1, 0, 5.8, 0, 1, .77); F.incompiuti.invia();
  const vetroV = (() => { const G0 = new T.CylinderGeometry(1.6, 1.6, 4.7, 18, 1, true), m = new T.InstancedMesh(G0, L.mat('vetroV', 'varying vec3 vP,vN;void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*p;}', 'varying vec3 vP,vN;void main(){vec3 V=normalize(vP-uCam);float f=pw(1.-abs(dot(V,normalize(vN))),2.2),b=texture2D(uGrana,vec2(vP.x*.3+vP.z*.3,vP.y*.35-uT*.12)).r;gl_FragColor=vec4(vec3(.22,.95,.38)*(f*.42+.035+.05*smoothstep(.45,.8,b)),1.);}', { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), C.vasche.length), M = new T.Matrix4(); C.vasche.forEach((w, i) => m.setMatrixAt(i, M.makeTranslation(w.x, 3.3, w.z))); m.frustumCulled = false; m.raycast = () => { }; m.renderOrder = 6; g.add(m); return m; })();
  const teste = C.presse.map(q => { const m = new T.Mesh(new T.BoxGeometry(5.6, 3, 3), L.pezzi), n = m.geometry.attributes.position.count, c = new Uint8Array(n * 4); for (let i = 0; i < n; i++) c.set([78, 75, 73, 0], i * 4); m.geometry.translate(q.x, 5, q.z); m.geometry.setAttribute('aC', new T.BufferAttribute(c, 4, true)); m.matrixAutoUpdate = true; m.raycast = () => { }; m.layers.enable(1); g.add(m); return m; }), battute = [0, 0];
  function fabbrica(dt) {
    const li = P.z < -88; vetroV.visible = F.campioni.m.visible = F.incompiuti.m.visible = li; teste.forEach(m => { m.visible = li; }); if (!li) return;
    teste.forEach((m, i) => { const t = (U.uT.value * .42 + i * .5) % 1, y = t < .62 ? 3.4 * (t / .62) : t < .70 ? 3.4 * (1 - (t - .62) / .08) : 0, q = Math.floor(U.uT.value * .42 + i * .5 - .70); m.position.y = y - 2.1; if (q !== battute[i]) { battute[i] = q; const s = C.presse[i], d = Math.hypot(P.x - s.x, P.z - s.z); suono('pesta', .5 * Math.max(0, 1 - d / 46)); if (d < 26) E.emetti(vR.set(s.x, 1.4, s.z), basso, 10, 4.5, SC, 1.2); if (d < 14) ctx.corpo?.scuoti?.(.18); if (Math.abs(P.x - s.x) < 3 && Math.abs(P.z - s.z) < 1.9 && P.y < 3) su.danno(60, s.x, s.z); } });
  }

  /* ---- il riflesso: la citta' capovolta, piccola, solo i pezzi grossi (livello 1) ---- */
  const rt = new T.WebGLRenderTarget(hi ? 640 : 256, hi ? 360 : 256, { type: T.HalfFloatType, depthBuffer: true }); rt.texture.generateMipmaps = false; U.uRif.value = rt.texture;
  const cR = new T.PerspectiveCamera(); cR.layers.set(1); const m4 = new T.Matrix4(), rC = new T.Vector3(), tA = new T.Vector3(), mezzo = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), specchio = new T.Matrix4(); let giroR = 0; const lente = new T.Vector3();
  function riflesso(camera, renderer) {
    if (!renderer || P.y > 26) { U.uRifOk.value = P.y > 26 ? 0 : U.uRifOk.value; return; } if (!hi && (giroR++ & 1) && U.uRifOk.value) return;
    const w = hi ? Math.min(768, Math.round(renderer.domElement.width * .5)) : Math.min(300, Math.round(renderer.domElement.width * .5)), h = Math.max(64, Math.round(w / camera.aspect)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camera.updateMatrixWorld(); rC.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(tA); cR.position.set(rC.x, 2 * Y - rC.y, rC.z); cR.up.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new T.Quaternion())); cR.up.y *= -1; cR.up.negate(); cR.lookAt(rC.x + tA.x, 2 * Y - rC.y - tA.y, rC.z + tA.z); cR.projectionMatrix.copy(camera.projectionMatrix); cR.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cR.updateMatrixWorld();
    U.uRifM.value.copy(mezzo).multiply(cR.projectionMatrix).multiply(cR.matrixWorldInverse).multiply(g.matrixWorld);
    const u0 = lente.copy(U.uCam.value); U.uCam.value.set(rC.x, Y - rC.y, rC.z); const tr = renderer.getRenderTarget(), sm = renderer.shadowMap.autoUpdate, ex = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping; const mS = schermo.material; if (mS === video.CHIAVE) schermo.material = neve; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cR); schermo.material = mS; renderer.setRenderTarget(tr); renderer.shadowMap.autoUpdate = sm; renderer.toneMapping = ex; U.uCam.value.copy(u0); U.uRifOk.value = 1;
  }

  let fog0 = null, fov0 = 0, near0 = 0, far0 = 0, strada = 0, rend = null, primo = true;
  const obj = {
    Y, group: g, interact: [], nodes: [], colliders: [], bounds: { x0: -149, x1: 149, z0: -164, z1: 164 }, pavimento: 'asfalto', ambiente: 'notte04',
    entry: { pos: [0, Y + P.OCCHI, 147], look: [0, Y + P.OCCHI + .4, 0] }, libero: () => true,
    benvenuto: 'fuori', aloni: C.aloni,
    get suono() { return { pavimento: 'muto' }; }, partita: G, festa: Z, nemici: N, rovina: V, giocatore: P, citta: C, luce: L,
    primaDisegno(camera) { riflesso(camera, rend); }, dopoDisegno() { }, prova: () => A.prova && A.prova(stanza),   // dietro la schermata d'attesa: quello che nasce al primo colpo
    attiva(si) {
      const c = ctx.camera, st = ctx.viaggio.st;
      if (si) {
        fog0 = scene.fog; scene.fog = null; if (!env) env = riflessiArma(ctx.renderer); env0 = scene.environment; scene.environment = env; fov0 = c.fov; near0 = c.near; far0 = c.far; c.fov = Math.max(c.fov, ctx.touch ? 78 : 80); c.near = .07; c.far = 1200; c.updateProjectionMatrix(); A.fov0 = null; A.stanza = stanza; A.mostra(!!G.D.festa); st.motore = P.motore; P.adotta(); st.fuori = P.ancoraQui; G.attiva(true); musica.attiva(true); sT = 0;
        tre(); if (!A.arma) A.impugna('pistola'); A.hud(); if (!G.D.festa) { A.mostra(true); A.riponi(true); Z.prepara(); }   // in pace l'arma c'e', ma sta riposta: la prendi tu if (primo) { primo = false; G.grande(G.D.festa ? 'Notte 04' : 'Fuori', G.presi() ? 'BENTORNATO' : G.D.festa ? 'L\'OCCHIO GUARDA LA CITTÀ' : 'QUARANT\'ANNI DOPO', 4.5); }
      } else { Z.annulla(); G.attiva(false); musica.attiva(false); dentroS = false; video.accendi(false); st.motore = null; st.fuori = null; scene.environment = env0; if (A.stanza === stanza) A.stanza = null; A.mostra(false); scene.fog = fog0; c.fov = fov0; c.near = near0; c.far = far0; c.updateProjectionMatrix(); }
    },
    update(t, dt, camera, renderer) {
      rend = renderer; U.uT.value += dt; const T0 = U.uT.value; P.occhio.set(P.x, P.y + P.OCCHI, P.z); U.uCam.value.set(camera.position.x, camera.position.y - Y, camera.position.z);
      C.chi = P; C.guarda(P.x, P.y, P.z); if (vers !== C.versione) { vers = C.versione; for (; nCasse < C.casse.length; nCasse++) { const q = C.casse[nCasse]; casse.setMatrixAt(nCasse, new T.Matrix4().makeTranslation(q.x, q.y, q.z)); } casse.instanceMatrix.needsUpdate = true; G.ridisegna(); }
      P.cerca(dt); N.update(dt); Z.update(dt); G.update(T0, dt); V.update(dt, G.rovina(), P.z); fabbrica(dt); if (P.z < -119 && P.z > -164) U.uPioggia.value = 0; /* sotto il tetto non piove */ E.update(dt); A.update(t, dt); guardaSchermo(dt); video.aggiorna(camera, renderer, dt); musica.tace(Z.canzone.va); musica.update(dt, G.pericolo(), N.boss.vivo ? 1 : 0, P.y);
      if (P.aTerra && P.vel > .6) { strada += P.vel * dt; if (strada > falcata(P.vel)) { strada = 0; ctx.passi.batti(P.y < .1 ? (Math.random() < .10 ? 'acqua' : 'bagnato') : 'pietra', { corre: P.corre }); } }
      const f = A.fov0; if (f != null) { const base = Math.max(fov0, ctx.touch ? 78 : 80), v2 = base + (P.scattoT > 0 ? 9 : P.gancio ? 12 : P.corre ? 5 : 0); A.fov0 = f + (v2 - f) * Math.min(1, dt * 8); }
      C.luceA(P.x, P.z, cN); const m = Math.max(cN.r, cN.g, cN.b, .02); cM.lerp(cN, Math.min(1, dt * 5)); const gN = (cM.r + cM.g + cM.b) / 3; neon.color.setRGB(gN * .6 + cM.r * .4, gN * .6 + cM.g * .4, gN * .6 + cM.b * .4).multiplyScalar(1 / Math.max(.05, Math.max(cM.r, cM.g, cM.b))); neon.intensity = 4 + 9 * m; const y = ctx.viaggio.st.yaw; neon.position.set(P.x - Math.cos(y) * .9 - Math.sin(y) * .2, P.y + 2.3, P.z + Math.sin(y) * .9 - Math.cos(y) * .2); emi.intensity = 1.7 + U.uLampo.value * 3 + (1 - U.uNotte.value) * 2.4; emi.color.setHex(0x94a0b4).lerp(cG, 1 - U.uNotte.value);
      C.casse.forEach((q, i) => { if (G.D.casse.includes(q.id) && !q.via) { q.via = 1; casse.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); casse.instanceMatrix.needsUpdate = true; } });
    }
  };
  ctx.__notte04 = obj;   // per le prove (window.__kaoss.ctx)
  return obj;
}
