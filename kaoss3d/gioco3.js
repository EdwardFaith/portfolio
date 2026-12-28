/* =========================================================
   GIOCO 3 — PUNKMAN 3D (bottone 3 dell'ascensore, il manifesto «l'occhio»
   della piazza, e la terza porta della soffitta nel sito 2D).
   Uscendo si torna da dove si e' entrati: chi arriva dal sito 2D
   (?da=2d) torna alla soffitta, chi arriva dal 3D resta nel 3D.
   Pac-Man visto da dentro: sei la bocca. Mangi tutti i denti del
   labirinto, gli occhi con la cresta ti cercano; i quattro occhi
   grandi ti danno la mascella: per qualche secondo i mostri sono il
   pranzo, e quello che mastichi puoi sputarlo addosso agli altri.
   Finito un livello, quello dopo e' un altro posto: un'altra pianta,
   altri muri, altri colori, un altro cielo. Li inventa il codice.

   punkman/labirinto.js  la pianta e l'aspetto (numeri e basta)
   punkman/mondo.js      il posto in 3D
   punkman/nemici.js     gli occhi con la cresta
   qui                   chi gioca: passo, bocca, punti, suoni, schermo
   ========================================================= */
import * as THREE from 'three';
import { difficile, labirinto, aspetto } from './punkman/labirinto.js?v=2';
import { creaMondo, occhioTela, C } from './punkman/mondo.js?v=2';
import { creaNemici } from './punkman/nemici.js?v=2';
import { creaBraccio, PIATTE, verso } from './stanze/braccia.js?v=3';

export const Y = -640;
const OCCHIO = 1.6, R = .46, CHIAVE = 'liminal/punkman-record';

export async function buildGioco3(scene, ctx) {
  const { camera, viaggio, say, comandi, touch } = ctx, hi = !!(ctx.quality && ctx.quality.high);
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const mondo = creaMondo(hi), nem = creaNemici(g, hi); g.add(mondo.g);
  const muto = o => { o.raycast = () => { }; return o; }, st = viaggio.st;
  const V = { x: 0, z: 0, vx: 0, vz: 0, cx: 0, cy: 0, dx: 0, dz: -1 };
  let partita = 1, n = 1, L = null, D = null, A = null, stato = 'pronti', T = 0, vite = 3, punti = 0, record = 0, fame = 0, fameMax = 1, catena = 0, bocconi = 0, restano = 0, extra = false, mangiati = null, qui = false, trema = 0, passo = 0, caduta = 0, girati = null, primo = true;
  try { record = +localStorage.getItem(CHIAVE) || 0; } catch (e) { }

  /* ---------- gli occhi grandi, i bocconi sputati, le schegge ---------- */
  const oT = new THREE.CanvasTexture(occhioTela(.02, hi ? 256 : 128, 1)); oT.colorSpace = THREE.SRGBColorSpace;
  const oM = new THREE.MeshStandardMaterial({ map: oT, emissive: 0xffffff, emissiveMap: oT, emissiveIntensity: .45, roughness: .12 }), oG = new THREE.SphereGeometry(.34, 24, 16);
  const grandi = [0, 1, 2, 3].map(() => { const m = muto(new THREE.Mesh(oG, oM)); g.add(m); return m; });
  const bM = new THREE.MeshStandardMaterial({ map: oT, roughness: .2, emissive: 0xff3010, emissiveIntensity: .6 }), sputi = [0, 1, 2].map(() => { const m = muto(new THREE.Mesh(oG, bM)); m.scale.setScalar(.6); m.visible = false; g.add(m); return { m, v: 0, dx: 0, dz: 0 }; });
  const NS = 90, scG = new THREE.BufferGeometry(), scP = new Float32Array(NS * 3).fill(-99), scC = new Float32Array(NS * 3), scV = Array.from({ length: NS }, () => [0, 0, 0, 0]); scG.setAttribute('position', new THREE.BufferAttribute(scP, 3)); scG.setAttribute('color', new THREE.BufferAttribute(scC, 3));
  const schegge = muto(new THREE.Points(scG, new THREE.PointsMaterial({ size: .085, map: (() => { const c = Object.assign(document.createElement('canvas'), { width: 32, height: 32 }), f = c.getContext('2d'), q = f.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = q; f.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); schegge.frustumCulled = false; g.add(schegge); let scI = 0;
  function sprizza(x, y, z, c, q, f = 3) { for (let i = 0; i < q; i++) { const k = scI = (scI + 1) % NS; scP.set([x, y, z], k * 3); scC.set([c.r, c.g, c.b], k * 3); scV[k] = [(Math.random() - .5) * f, Math.random() * f * .9, (Math.random() - .5) * f, .8]; } scG.attributes.color.needsUpdate = true; }

  /* ---------- la mascella: due file di denti attaccate agli occhi di chi gioca ---------- */
  const bocca = new THREE.Group(); { const palla = (a, b, d) => { const k = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), f = k.getContext('2d'), r = f.createRadialGradient(24, 18, 2, 32, 32, 34); r.addColorStop(0, a); r.addColorStop(.3, b); r.addColorStop(1, d); f.fillStyle = r; f.fillRect(0, 0, 64, 64); const x = new THREE.CanvasTexture(k); x.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshMatcapMaterial({ matcap: x, fog: false }); }, den = palla('#fffdf2', '#d8c494', '#4a3418'), gen = palla('#ff9a90', '#8a1420', '#22040a');   // luce finta: cosi' la lampada di chi gioca non le brucia
    bocca.userData.archi = [1, -1].map(s => { const a = new THREE.Group(); for (let i = 0; i < 11; i++) { const k = (i - 5) / 5, cane = i === 2 || i === 8, d = muto(new THREE.Mesh(new THREE.ConeGeometry(.024, cane ? .115 : .07, 6), den)); d.scale.set(1, 1, .7); d.position.set(k * .30, 0, -.42 - .10 * (1 - k * k)); d.rotation.x = s > 0 ? Math.PI : 0; d.position.y = -s * (cane ? .055 : .035); a.add(d); } const t = muto(new THREE.Mesh(new THREE.TorusGeometry(.31, .042, 8, 22, Math.PI), gen)); t.rotation.x = -Math.PI / 2; t.scale.y = .38; t.position.set(0, s * .022, -.41); a.add(t); bocca.add(a); return a; }); bocca.visible = false; bocca.renderOrder = 9; }
  g.add(bocca); let morde = 0;

  /* ---------- le tue mani: nere, una sfera e cinque dita (stanze/braccia.js). Corrono con te, prendono i denti e li portano alla bocca ---------- */
  const maniG = new THREE.Group(), v3 = (...a) => new THREE.Vector3(...a); g.add(maniG); maniG.scale.setScalar(.5);   // piccole e vicine agli occhi: cosi' non entrano nei muri
  const posa = (p, a, f, m) => ({ p: v3(...p), a: v3(...a).normalize(), f: v3(...f).normalize(), d: Float32Array.from(PIATTE[m]) }), POSE = {
    corre: posa([.225, -.172, -.50], [-.62, .70, -.35], [-.36, .30, -.88], 'pugno'), ferma: posa([.225, -.200, -.50], [-.72, .60, -.34], [-.30, .22, -.92], 'riposo'), tende: posa([.045, -.115, -.66], [-.80, .52, -.30], [-.20, .16, -.96], 'aperta'),
    prende: posa([.050, -.125, -.60], [-.66, .66, -.36], [-.42, .30, -.86], 'pizzico'), bocca: posa([.030, -.265, -.27], [-.60, .78, .10], [-.62, .66, -.42], 'pugno'), artiglio: posa([.300, -.085, -.52], [-.90, .10, .42], [-.18, .93, -.30], 'palla'), cede: posa([.240, .02, -.46], [-.84, .20, .50], [-.10, .98, -.10], 'tesa')
  }, MANI = [1, -1].map(l => { const b = creaBraccio(l), o = posa([.24, -.5, -.4], [-.7, .6, -.3], [-.3, .2, -.9], 'riposo'); maniG.add(b.g); return { b, o, l, t: 0, q: new THREE.Quaternion(), tp: v3() }; }); let turno = 0;
  const prendi = () => { const m = MANI[turno ^= 1]; if (m.t <= 0) m.t = .30; };
  function muoviMani(t, dt, cam) {
    maniG.visible = stato !== 'fine' && stato !== 'attesa'; if (!maniG.visible) return; maniG.position.copy(cam.position); maniG.position.y -= Y; maniG.quaternion.copy(cam.quaternion); const st_ = Math.max(.62, Math.min(1, cam.aspect * .8));
    MANI.forEach((m, i) => {
      const k0 = V.bob || 0; let P = k0 > .35 ? POSE.corre : POSE.ferma, ve = 11; if (stato === 'morto') { P = POSE.cede; ve = 14; } else if (fame > 0 && m.t <= 0) { P = POSE.artiglio; ve = 9; } if (m.t > 0) { m.t -= dt; P = m.t > .19 ? POSE.tende : m.t > .12 ? POSE.prende : POSE.bocca; ve = 30; }
      const e = 1 - Math.exp(-dt * ve), o = m.o; o.p.lerp(P.p, e); o.a.lerp(P.a, e).normalize(); o.f.lerp(P.f, e).normalize(); for (let j = 0; j < 21; j++) o.d[j] += (P.d[j] - o.d[j]) * e;
      const fa = passo * 2.6 + i * Math.PI, q = m.tp.copy(o.p); q.x = q.x * st_ + .004 * Math.sin(t * 1.3 + i); q.y += .005 * Math.sin(t * 1.9 + i) + k0 * .026 * Math.sin(fa); q.z += k0 * .040 * Math.cos(fa); if (fame > 0) { q.x += .006 * Math.sin(t * 23 + i * 2); q.y += .010 * Math.sin(t * 9 + i * 2); } m.b.aggiorna(q, verso(o.a, o.f, m.q), o.d);
    });
  }

  /* ---------- la porta dell'ascensore, nel muro dietro alla partenza ---------- */
  const pc = Object.assign(document.createElement('canvas'), { width: 256, height: 384 }), pf = pc.getContext('2d'); pf.fillStyle = '#3a3d42'; pf.fillRect(0, 0, 256, 384); for (let i = 0; i < 256; i++) { pf.fillStyle = `rgba(${i % 7 ? 255 : 0},255,255,${Math.random() * .06})`; pf.fillRect(i, 0, 1, 384); } pf.fillStyle = '#08090a'; pf.fillRect(125, 40, 6, 344); pf.fillRect(0, 0, 256, 44); pf.strokeStyle = '#a8acb0'; pf.lineWidth = 8; pf.strokeRect(4, 4, 248, 380); pf.font = 'bold 26px Consolas,monospace'; pf.textAlign = 'center'; pf.fillStyle = '#ff3a26'; pf.font = '900 44px Impact,sans-serif'; pf.fillStyle = 'rgba(230,230,220,.8)'; pf.save(); pf.translate(128, 210); pf.rotate(-.14); pf.fillText('SCAPPA', 0, 0); pf.restore();
  const pT = new THREE.CanvasTexture(pc); pT.colorSpace = THREE.SRGBColorSpace; const targa = () => { pf.fillStyle = '#08090a'; pf.fillRect(9, 9, 238, 33); pf.font = 'bold 26px Consolas,monospace'; pf.fillStyle = '#ff3a26'; pf.fillText(ctx.da2d ? 'MUSEO' : 'USCITA', 128, 34); pT.needsUpdate = true; }; targa(); const porta = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.3), new THREE.MeshStandardMaterial({ map: pT, roughness: .4, metalness: .4, emissive: 0xffffff, emissiveMap: pT, emissiveIntensity: .35 })); g.add(porta);
  const esci = () => ctx.da2d ? ctx.tornaAl2d() : ctx.esciDalGioco ? ctx.esciDalGioco('lift') : ctx.entra('lift');
  const interact = [{ mesh: porta, get label() { return ctx.da2d ? 'la terza porta · torna al museo' : 'l\'uscita · torna indietro'; }, view: {}, action: esci }];

  /* ================= I SUONI: tutto sintetizzato ================= */
  let au = null; function audio() { if (!ctx.listener) return null; const c = ctx.listener.context; if (c.state !== 'running') return null; if (!au) { const o = c.createGain(), k = c.createDynamicsCompressor(), b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; o.gain.value = .5; o.connect(k); k.connect(ctx.listener.getInput()); const m = c.createGain(); m.gain.value = 0; m.connect(o); au = { c, o, m, b, batt: 0, i: 0 }; } return au; }
  function nota(f0, f1, d, v = .2, tipo = 'square', q = 0, dove) { const a = audio(); if (!a) return; const t = Math.max(a.c.currentTime + .005, q || a.c.currentTime), o = a.c.createOscillator(), e = a.c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(e); e.connect(dove || a.o); o.start(t); o.stop(t + d + .02); }
  function rumore(f, d, v = .3, tipo = 'bandpass', q = 0, dove) { const a = audio(); if (!a) return; const t = Math.max(a.c.currentTime + .005, q || a.c.currentTime), s = a.c.createBufferSource(), k = a.c.createBiquadFilter(), e = a.c.createGain(); s.buffer = a.b; k.type = tipo; k.frequency.value = f; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(k); k.connect(e); e.connect(dove || a.o); s.start(t, Math.random() * .5, d + .05); }
  const SU = {
    dente() { mangiaA = !mangiaA; nota(mangiaA ? 330 : 440, mangiaA ? 470 : 300, .07, .10); rumore(2600, .05, .16); }, occhio() { nota(90, 700, .5, .22, 'sawtooth'); rumore(500, .5, .4); }, morso() { rumore(900, .22, .8); rumore(240, .3, .8, 'lowpass'); nota(700, 90, .3, .2, 'sawtooth'); },
    sputo() { rumore(1500, .16, .5); nota(420, 120, .16, .2); }, colpito() { rumore(700, .2, .6); nota(180, 60, .25, .3); }, morto() { for (let i = 0; i < 9; i++) nota(620 - i * 58, 520 - i * 54, .13, .2, 'square', au ? au.c.currentTime + i * .13 : 0); rumore(200, .9, .6, 'lowpass'); }, vinto() { [392, 392, 523, 659, 784].forEach((f, i) => nota(f, f, .2, .16, 'square', au ? au.c.currentTime + i * .11 : 0)); }, via() { [196, 196, 262, 294].forEach((f, i) => nota(f, f, .16, .15, 'sawtooth', au ? au.c.currentTime + i * .14 : 0)); }, vita() { [523, 659, 784, 1046].forEach((f, i) => nota(f, f, .1, .14, 'square', au ? au.c.currentTime + i * .07 : 0)); }
  }; let mangiaA = false;
  // il giro punk: basso, cassa, rullante. Si scrive un sedicesimo alla volta, un pelo in anticipo; ogni livello ha il suo giro
  function musica(dt) {
    const a = audio(); if (!a) return; const suona = qui && !ctx.pausa && (stato === 'gioco' || stato === 'pronti'); a.m.gain.setTargetAtTime(suona ? (fame > 0 ? .8 : .55) : 0, a.c.currentTime, .15); if (!suona) { a.batt = 0; return; }
    const bpm = (fame > 0 ? 200 : 156 + 34 * (1 - restano / Math.max(1, L.denti.length))), s = 60 / bpm / 2; if (!a.batt || a.batt < a.c.currentTime - .3) a.batt = a.c.currentTime + .05;
    while (a.batt < a.c.currentTime + .12) { const i = a.i++ % 32, bar = i >> 3, giro = [[0, 5, 7, 5], [0, 3, 5, 6], [0, 0, 8, 7], [0, 10, 8, 7]][(A.seme >>> 3) % 4][bar], f = 55 * 2 ** ((giro + (A.seme >>> 7) % 5) / 12), t = a.batt; nota(f, f * .995, s * .85, .30, 'sawtooth', t, a.m); if (i % 2 === 0) nota(f * 1.5, f * 1.5, s * .5, .10, 'square', t, a.m); if (i % 4 === 0 || i % 8 === 3) nota(130, 38, .12, .6, 'sine', t, a.m); if (i % 4 === 2) rumore(1700, .11, .38, 'highpass', t, a.m); rumore(7000, .03, .10, 'highpass', t, a.m); a.batt += s; }
  }

  /* ================= LO SCHERMO ================= */
  const hud = document.createElement('div'); hud.id = 'rk-punk'; hud.hidden = true; hud.innerHTML = `<style>
  #rk-punk{position:fixed;inset:0;z-index:12;pointer-events:none;font-family:Impact,"Arial Narrow",sans-serif;color:#f6f0e2;--a:#f0f;--b:#0ff;text-transform:uppercase}
  #rk-punk .su{position:absolute;top:calc(10px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;gap:26px;align-items:flex-end;padding:7px 20px 8px;background:linear-gradient(#050406e6,#050406b0);clip-path:polygon(0 0,100% 0,97% 88%,72% 100%,50% 92%,24% 100%,3% 90%);white-space:nowrap}
  #rk-punk .su div{display:grid;justify-items:center;line-height:1}#rk-punk small{font:11px Consolas,monospace;letter-spacing:.12em;color:var(--b)}#rk-punk .su b{font-weight:400;font-size:26px;text-shadow:2px 0 var(--a)}
  #rk-punk .vite{display:flex;gap:4px;height:26px;align-items:center}#rk-punk .vite i{width:20px;height:20px;border-radius:50%;background:#ffd21f;clip-path:polygon(100% 0,100% 18%,48% 50%,100% 82%,100% 100%,0 100%,0 0)}
  #rk-punk .fame{position:absolute;top:calc(70px + env(safe-area-inset-top));left:50%;width:min(300px,50vw);height:8px;margin-left:calc(min(300px,50vw)/-2);background:#0009;opacity:0;transition:opacity .2s}#rk-punk .fame i{display:block;height:100%;background:#ff2a18;box-shadow:0 0 14px #ff2a18;transform-origin:left}
  #rk-punk canvas{position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(58px + env(safe-area-inset-top));width:clamp(92px,13vw,168px);opacity:.9;border:2px solid var(--a);background:#040306d0}
  #rk-punk .grande{position:absolute;left:0;right:0;top:27%;text-align:center;opacity:0;transform:scale(1.25) rotate(-2deg);transition:opacity .25s,transform .25s}#rk-punk .grande.on{opacity:1;transform:rotate(-2deg)}
  #rk-punk .grande b{display:flex;flex-wrap:wrap;justify-content:center;gap:.10em .42em;font-weight:900;font-size:clamp(34px,7.4vw,98px);line-height:1;filter:drop-shadow(0 .05em .10em #000)}#rk-punk .grande .pa{display:inline-flex;gap:.03em}#rk-punk .grande .pa i{display:inline-block;font-style:normal;padding:.05em .13em .07em;text-transform:none}#rk-punk .grande>span{display:inline-block;margin-top:18px;padding:5px 16px;background:#060508e0;font:clamp(13px,1.7vw,18px)/1.35 Consolas,monospace;text-transform:none}
  #rk-punk .piu{position:absolute;left:50%;top:44%;font-size:34px;transform:translate(-50%,0);opacity:0;text-shadow:2px 0 var(--a),0 0 14px #000}#rk-punk .piu.on{animation:rk-piu .9s}@keyframes rk-piu{0%{opacity:1;transform:translate(-50%,0) scale(1.5)}100%{opacity:0;transform:translate(-50%,-70px)}}
  #rk-punk .bordo{position:absolute;inset:0;opacity:0;box-shadow:inset 0 0 19vmin #f01808}#rk-punk .boc{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:4px 14px;background:#060508d0;font:14px Consolas,monospace;text-transform:none}
  #rk-punk .via{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(62px + env(safe-area-inset-top));pointer-events:auto;padding:9px 14px;border:1px solid var(--b);background:#060508e0;color:inherit;font:14px Consolas,monospace;cursor:pointer;touch-action:manipulation}
  @media(max-width:640px){#rk-punk .su{top:calc(52px + env(safe-area-inset-top));gap:15px;padding:6px 14px}#rk-punk .su b{font-size:20px}#rk-punk .fame{top:calc(106px + env(safe-area-inset-top))}#rk-punk canvas,#rk-punk .via{top:calc(118px + env(safe-area-inset-top))}}
  </style><div class="bordo"></div><div class="su"><div><small>livello</small><b data-k="n"></b></div><div><small>punti</small><b data-k="p"></b></div><div><small>denti</small><b data-k="d"></b></div><div><small>vite</small><span class="vite"></span></div><div><small>record</small><b data-k="r"></b></div></div><div class="fame"><i></i></div><canvas width="10" height="10"></canvas><button type="button" class="via">esci ✕</button><div class="grande"><b></b><span></span></div><div class="piu"></div><div class="boc" hidden></div>`;
  document.body.append(hud); const q = s => hud.querySelector(s), K = {}; ['n', 'p', 'd', 'r'].forEach(k => K[k] = q(`[data-k=${k}]`)); const gran = q('.grande'), piu = q('.piu'), boc = q('.boc'), mappa = q('canvas'), mf = mappa.getContext('2d'), via = q('.via'); let fondoM = null;
  via.onclick = esci; for (const t of ['pointerdown', 'mousedown']) via.addEventListener(t, e => e.stopPropagation());
  const LETT = [['#f1e7cf', '#0c0909', 'Impact,"Arial Narrow",sans-serif'], ['#0b0808', '#f1e7cf', 'Impact,"Arial Narrow",sans-serif'], ['#b3140e', '#f6ecd6', 'Georgia,"Times New Roman",serif'], ['#f1e7cf', '#b3140e', '"Arial Black",Impact,sans-serif'], ['#0b0808', 'var(--a)', 'Consolas,monospace']];
  /* le lettere tagliate dai giornali, una per una */
  const ritaglia = a => { let s = a.length * 7919 + 3; const R = () => (s = Math.imul(s, 48271) % 2147483647, Math.abs(s) / 2147483647); return a.split(' ').map(p => { const w = document.createElement('span'); w.className = 'pa'; for (const c of p) { const e = document.createElement('i'), [f, i, t] = LETT[R() * LETT.length | 0]; e.textContent = R() < .3 ? c.toLowerCase() : c.toUpperCase(); e.style.cssText = `background:${f};color:${i};font-family:${t};transform:rotate(${(R() - .5) * 13}deg) translateY(${(R() - .5) * .16}em);font-size:${.82 + R() * .30}em;clip-path:polygon(${R() * 7}% ${R() * 8}%,${93 + R() * 7}% ${R() * 9}%,${94 + R() * 6}% ${92 + R() * 8}%,${R() * 6}% ${90 + R() * 9}%)`; w.append(e); } return w; }); };
  const grida = (a, b) => { gran.classList.toggle('on', !!a); if (a) { gran.firstChild.replaceChildren(...ritaglia(a)); gran.firstChild.setAttribute('aria-label', a); gran.lastChild.textContent = b || ''; gran.lastChild.hidden = !b; } };
  const segna = s => { piu.textContent = s; piu.classList.remove('on'); void piu.offsetWidth; piu.classList.add('on'); };
  function scrivi() { K.n.textContent = n; K.p.textContent = punti; K.d.textContent = restano; K.r.textContent = record; const v = q('.vite'); if (v.children.length !== Math.max(0, vite)) v.innerHTML = '<i></i>'.repeat(Math.max(0, vite)); boc.hidden = !bocconi; if (bocconi) boc.textContent = (touch ? 'SPUTA' : 'clic o spazio: sputa') + ' × ' + bocconi; }
  function guadagna(k) { punti += k; if (punti > record) { record = punti; try { localStorage.setItem(CHIAVE, record); } catch (e) { } } if (!extra && punti >= 10000) { extra = true; vite++; SU.vita(); segna('una vita!'); } scrivi(); }
  function disegnaMappa() {
    const p = 7, W = L.N * p; if (!fondoM || fondoM.L !== L) { fondoM = Object.assign(document.createElement('canvas'), { width: W, height: W }); fondoM.L = L; const f = fondoM.getContext('2d'); f.fillStyle = '#' + mondo.M.neon.color.getHexString(); f.globalAlpha = .55; for (let y = 0; y < L.N; y++) for (let x = 0; x < L.N; x++) if (L.g[y][x]) f.fillRect(x * p, y * p, p, p); mappa.width = mappa.height = W; }
    mf.clearRect(0, 0, W, W); mf.drawImage(fondoM, 0, 0); mf.fillStyle = '#f6e6c0'; L.denti.forEach(([x, y], i) => { if (!mangiati[i]) mf.fillRect(x * p + 2.5, y * p + 2.5, 2, 2); }); const M = L.N >> 1, px = x => (x / C + M + .5) * p;
    grandi.forEach(o => { if (o.visible) { mf.fillStyle = '#ff4030'; mf.beginPath(); mf.arc(px(o.position.x), px(o.position.z), 3, 0, 7); mf.fill(); } });
    for (const e of nem.N) { mf.fillStyle = e.stato === 'mangiato' ? '#fff' : e.preda ? '#4a6aff' : '#' + nem.tinta(e).getHexString(); mf.beginPath(); mf.arc(px(e.px), px(e.pz), 3.4, 0, 7); mf.fill(); }
    const a = Math.atan2(-Math.cos(st.yaw), -Math.sin(st.yaw)); mf.fillStyle = '#ffd21f'; mf.beginPath(); mf.moveTo(px(V.x), px(V.z)); mf.arc(px(V.x), px(V.z), 5, a + .6, a - .6 + Math.PI * 2); mf.fill();
  }

  /* ================= LE REGOLE ================= */
  const libero = (x, z) => { const M = L.N >> 1, X = Math.round(x / C + M), Yy = Math.round(z / C + M); return L.libero(X, Yy); };
  const sta = (x, z) => libero(x - R, z - R) && libero(x + R, z - R) && libero(x - R, z + R) && libero(x + R, z + R);
  function inizio() {   // alla partenza, girati verso la strada piu' lunga
    const [x, y] = L.partenza, X = mondo.X; let best = [0, -1], bn = -1; for (const d of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { let k = 0; while (L.libero(x + d[0] * (k + 1), y + d[1] * (k + 1)) && k < 9) k++; if (k > bn) { bn = k; best = d; } }
    V.x = X(x); V.z = X(y); V.vx = V.vz = 0; V.dx = best[0]; V.dz = best[1]; caduta = 0; girati = null; viaggio.place([V.x, Y + OCCHIO, V.z], Math.atan2(-best[0], -best[1]), 0);
  }
  function costruisci() {
    D = difficile(n); A = aspetto(partita, n); L = labirinto(A.seme, D.N); mondo.costruisci(L, A); nem.nuovi(L, D); mangiati = new Uint8Array(L.denti.length); restano = L.denti.length; dove = new Map(L.denti.map((d, i) => [d[1] * L.N + d[0], i])); fame = 0; catena = 0; bocconi = 0; sputi.forEach(s => { s.m.visible = false; });
    grandi.forEach((m, i) => { m.visible = true; m.position.set(mondo.X(L.occhi[i][0]), 1.1, mondo.X(L.occhi[i][1])); }); const [px, py] = L.partenza; porta.position.set(mondo.X(px), 1.15, mondo.X(py) + C / 2 - .05); porta.rotation.y = Math.PI;
    hud.style.setProperty('--a', '#' + mondo.M.neon.color.getHexString()); hud.style.setProperty('--b', '#' + mondo.M.neon2.color.getHexString()); fondoM = null; nebbia(); inizio(); scrivi(); pronti();
  }
  let dove = new Map(); function pronti() { stato = 'pronti'; T = 0; SU.via(); grida('livello ' + n, A.nome); }
  function nuova() { partita = (Math.random() * 4294967296) >>> 0; n = 1; punti = 0; vite = 3; extra = false; costruisci(); }
  function batti(fn) { const P = window.Passaggio; if (P && P.batti) P.batti(fn, true); else fn(); }
  function morto(e) { stato = 'morto'; T = 0; vite--; fame = 0; trema = .5; SU.morto(); girati = nem.prendi(e, V); scrivi(); try { navigator.vibrate && navigator.vibrate([60, 40, 140]); } catch (er) { } }
  function vinto() { stato = 'vinto'; T = 0; fame = 0; SU.vinto(); grida('livello ' + n + ' superato', 'il prossimo è un altro posto'); }
  function sputa() { if (stato !== 'gioco' || !bocconi) return; const s = sputi.find(k => !k.m.visible); if (!s) return; bocconi--; s.dx = -Math.sin(st.yaw); s.dz = -Math.cos(st.yaw); s.v = 1.6; s.m.visible = true; s.m.position.set(V.x + s.dx * .5, 1.35, V.z + s.dz * .5); morde = .3; SU.sputo(); scrivi(); }
  function conferma() { if (stato === 'fine' && T > .8) { stato = 'attesa'; batti(nuova); } }
  const azione = () => { if (!qui || ctx.pausa) return; if (stato === 'fine') conferma(); else sputa(); };
  addEventListener('keydown', e => { if (!qui || e.repeat || !(viaggio.st.enabled)) return; if (e.code === 'Space') { e.preventDefault(); azione(); } else if (e.code === 'Enter') conferma(); });
  ctx.renderer && ctx.renderer.domElement.addEventListener('pointerdown', e => { if (qui && viaggio.st.enabled && (e.pointerType !== 'mouse' ? stato === 'fine' : e.button === 0 && (document.pointerLockElement || stato === 'fine'))) azione(); });
  if (comandi) comandi.metti('sputa', { zona: 'gioco3', nome: 'sputa', icona: 'pugno', posto: 'grande', guarda: true, su: azione, mostra: () => qui && (bocconi > 0 && stato === 'gioco') });

  function motore(dt, f, s) {
    if (Math.abs(camera.position.y - Y - OCCHIO) > 8) return;   // l'hanno portato via (l'ascensore, il menu «vai a»): non si riporta nel labirinto
    const K = st.keys; if (K.KeyQ) st.yaw += dt * 2.4; if (K.KeyE) st.yaw -= dt * 2.4;
    if (stato === 'gioco') {
      const m = Math.hypot(f, s), v = (fame > 0 ? 5.1 : 4.35), k = m > .05 ? v * Math.min(1, Math.max(.55, m)) / Math.max(m, .001) : 0; let wx = (-Math.sin(st.yaw) * f + Math.cos(st.yaw) * s) * k, wz = (-Math.cos(st.yaw) * f - Math.sin(st.yaw) * s) * k;
      // l'aiuto agli incroci: chi struscia contro uno spigolo viene accompagnato al centro del corridoio
      const M = L.N >> 1, cx = (Math.round(V.x / C + M) - M) * C, cz = (Math.round(V.z / C + M) - M) * C, ax = Math.abs(wx) > Math.abs(wz); if (ax) { if (libero(V.x + Math.sign(wx) * C, cz)) wz += Math.max(-1.8, Math.min(1.8, (cz - V.z) * 4)) * Math.min(1, Math.abs(wx) / 3); } else if (Math.abs(wz) > .1 && libero(cx, V.z + Math.sign(wz) * C)) wx += Math.max(-1.8, Math.min(1.8, (cx - V.x) * 4)) * Math.min(1, Math.abs(wz) / 3);
      const e = 1 - Math.exp(-13 * dt); V.vx += (wx - V.vx) * e; V.vz += (wz - V.vz) * e; const nx = V.x + V.vx * dt, nz = V.z + V.vz * dt; if (sta(nx, V.z)) V.x = nx; else V.vx = 0; if (sta(V.x, nz)) V.z = nz; else V.vz = 0;
      const lim = (M + .5) * C; if (V.x > lim) V.x -= lim * 2; if (V.x < -lim) V.x += lim * 2; const sp = Math.hypot(V.vx, V.vz); passo += sp * dt; if (sp > .5) { V.dx = Math.abs(V.vx) > Math.abs(V.vz) ? Math.sign(V.vx) : 0; V.dz = V.dx ? 0 : Math.sign(V.vz); }
      V.bob = Math.min(1, sp / 4);
    } else V.bob = 0;
    if (stato === 'morto' && girati != null) { let d = girati - st.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); st.yaw += d * Math.min(1, dt * 9); caduta = Math.min(1, T * .9); st.pitch += (.80 * caduta - st.pitch) * Math.min(1, dt * 4); }
    trema = Math.max(0, trema - dt); const tr = trema * .12, corp = (ctx.opz && ctx.opz.dondolio === false) ? 0 : 1;
    camera.position.set(V.x + (Math.random() - .5) * tr, Y + OCCHIO - caduta * .74 + Math.sin(passo * 2.6) * .035 * V.bob * corp + (Math.random() - .5) * tr, V.z);
  }
  let fogPrima; function nebbia() { if (!qui) return; const c = mondo.M.neon2.color.clone().multiplyScalar(.030); scene.fog = new THREE.FogExp2(c, .052); }
  let mT = 0;
  nuova();

  const stanza = {
    Y, group: g, interact, nodes: [], colliders: [], ambiente: 'gioco3', benvenuto: 'Punkman 3D. mangia tutti i denti, e non farti guardare',
    get entry() { return { pos: [V.x, Y + OCCHIO, V.z], look: [V.x + V.dx, Y + OCCHIO, V.z + V.dz] }; },
    bounds: { x0: -90, x1: 90, z0: -90, z1: 90 }, libero: (x, z) => sta(x, z),
    /* per le prove (tools/) */
    prova: ctx.punk = { get stato() { return stato; }, get livello() { return n; }, get aspetto() { return A; }, get denti() { return restano; }, get vite() { return vite; }, get punti() { return punti; }, V, nem, vinci() { restano = 1; mangiati.fill(1); mangiati[0] = 0; const d = L.denti[0]; V.x = mondo.X(d[0]); V.z = mondo.X(d[1]); }, va(x, z) { V.x = x; V.z = z; }, vai(k) { n = k; costruisci(); }, muori() { vite = 1; }, grandi, L: () => L, ce: (x, y) => { const i = dove.get(y * L.N + x); return i !== undefined ? !mangiati[i] : grandi.some((o, k) => o.visible && L.occhi[k][0] === x && L.occhi[k][1] === y); }, passo(t, dt, f, s) { motore(dt, f, s); stanza.update(t, dt, camera); } },
    attiva(si) {
      qui = si; hud.hidden = !si; if (si) { via.textContent = ctx.da2d ? 'torna al museo ✕' : 'esci ✕'; targa(); fogPrima = scene.fog; nebbia(); st.motore = motore; if (!primo && stato !== 'fine') { T = 0; stato = 'pronti'; nem.aCasa(); inizio(); grida('livello ' + n, A.nome); } if (stato === 'fine') nuova(); primo = false; scrivi(); }
      else { if (st.motore === motore) st.motore = null; if (scene.fog && scene.fog !== fogPrima) scene.fog = fogPrima || null; if (au) au.m.gain.setTargetAtTime(0, au.c.currentTime, .1); }
    },
    update(t, dt, cam) {
      if (!qui) return; T += dt; const M = L.N >> 1; V.cx = Math.max(0, Math.min(L.N - 1, Math.round(V.x / C + M))); V.cy = Math.max(0, Math.min(L.N - 1, Math.round(V.z / C + M))); musica(dt);
      if (stato === 'pronti' && T > 2.3) { stato = 'gioco'; grida(); }
      if (stato === 'gioco') {
        // i denti: basta passarci
        const i = dove.get(V.cy * L.N + V.cx); if (i !== undefined && !mangiati[i] && Math.hypot(V.x - mondo.X(V.cx), V.z - mondo.X(V.cy)) < .95) { mangiati[i] = 1; restano--; mondo.denti.togli(i); morde = .16; SU.dente(); prendi(); sprizza(mondo.X(V.cx), .95, mondo.X(V.cy), new THREE.Color(1, .9, .7), 5, 2.4); guadagna(10); if (!restano) vinto(); }
        for (const o of grandi) if (o.visible && Math.hypot(o.position.x - V.x, o.position.z - V.z) < 1) { o.visible = false; fame = fameMax = D.furia; catena = 0; nem.inverti(); SU.occhio(); trema = .2; sprizza(o.position.x, 1.1, o.position.z, new THREE.Color(1, .15, .08), 30, 5); segna('mordi!'); guadagna(50); }
      }
      if (stato === 'gioco' && fame > 0) fame = Math.max(0, fame - dt);
      const vic = nem.aggiorna(t, dt, V, fame, mondo.X, stato !== 'gioco');
      if (stato === 'gioco') for (const e of vic) {
        if (e.preda) { const k = 200 * 2 ** Math.min(4, catena++); nem.mangia(e); bocconi = Math.min(3, bocconi + 1); morde = .4; trema = .25; ctx.fermo = .09; SU.morso(); sprizza(e.px, 1.6, e.pz, nem.tinta(e), 34, 6); segna('+' + k); guadagna(k); } else if (e.fermo <= 0) { morto(e); break; }
      }
      if (stato === 'morto' && T > 2.1) { if (vite <= 0) { stato = 'fine'; T = 0; grida('masticato', punti + ' punti · ' + (touch ? 'tocca' : 'invio o clic') + ' per ricominciare'); } else { stato = 'attesa'; batti(() => { nem.aCasa(); inizio(); pronti(); }); } }
      if (stato === 'vinto' && T > 2.2) { stato = 'attesa'; n++; batti(costruisci); }
      // i bocconi sputati: volano dritti, chi li prende resta fermo tre secondi
      for (const s of sputi) if (s.m.visible) { s.v -= dt; const p = s.m.position; p.x += s.dx * 15 * dt; p.z += s.dz * 15 * dt; s.m.rotation.x += dt * 15; const c = nem.N.find(e => e.stato !== 'mangiato' && Math.hypot(e.px - p.x, e.pz - p.z) < .8); if (c) { nem.stordisci(c); SU.colpito(); guadagna(100); segna('stordito +100'); } if (c || s.v < 0 || !libero(p.x, p.z)) { s.m.visible = false; sprizza(p.x, 1.35, p.z, new THREE.Color(1, .2, .1), 16, 4); } }
      grandi.forEach((o, i) => { if (!o.visible) return; o.position.y = 1.1 + Math.sin(t * 2.2 + i) * .1; o.lookAt(cam.position.x, cam.position.y - .2, cam.position.z); o.scale.setScalar(1 + .06 * Math.sin(t * 7 + i)); });
      for (let i = 0; i < NS; i++) { const v = scV[i]; if (v[3] <= 0) continue; v[3] -= dt; if (v[3] <= 0) { scP[i * 3 + 1] = -99; continue; } v[1] -= 9 * dt; scP[i * 3] += v[0] * dt; scP[i * 3 + 1] = Math.max(.03, scP[i * 3 + 1] + v[1] * dt); scP[i * 3 + 2] += v[2] * dt; } scG.attributes.position.needsUpdate = true;
      // le due luci mobili: sui due mostri piu' vicini
      const due = nem.N.filter(e => e.stato !== 'mangiato').sort((a, b) => a.dist - b.dist); mondo.altre.forEach((l, i) => { const e = due[i]; if (!e) { l.intensity = 0; return; } l.position.set(e.px, 2.1, e.pz); l.color.copy(e.preda ? new THREE.Color(.15, .3, 1) : nem.tinta(e)); l.intensity = 9; });
      mondo.anima(t, dt, V, fame > 0 ? 1 : 0, stato === 'vinto' ? 1 : 0);
      muoviMani(t, dt, cam);
      // la mascella
      morde = Math.max(0, morde - dt); bocca.visible = fame > 0 || morde > 0 && stato === 'gioco' && fame > 0; if (bocca.visible) { cam.updateMatrixWorld(); g.updateMatrixWorld(); bocca.position.copy(cam.position); bocca.position.y -= Y; bocca.quaternion.copy(cam.quaternion); const ap = morde > 0 ? .02 : .13 + .07 * Math.sin(t * 11), z = Math.min(1.25, cam.aspect); bocca.scale.set(z, 1, 1); bocca.userData.archi[0].position.y = .10 + ap; bocca.userData.archi[1].position.y = -.10 - ap; }
      const fa = q('.fame'); fa.style.opacity = fame > 0 ? 1 : 0; if (fame > 0) fa.firstChild.style.transform = `scaleX(${fame / fameMax})`; const pr = stato === 'gioco' && fame <= 0 && due[0] ? Math.max(0, 1 - due[0].dist / 7) : stato === 'morto' ? 1 : 0; q('.bordo').style.opacity = (pr * (.55 + .35 * Math.sin(t * 9))).toFixed(2);
      via.hidden = !!document.pointerLockElement; if ((mT -= dt) < 0) { mT = .06; disegnaMappa(); }
    }
  };
  return stanza;
}
