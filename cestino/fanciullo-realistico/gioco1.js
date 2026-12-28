import { pianta, liberoIn, visita, partenza } from './percorso.js?v=2';
/* =========================================================
   GIOCO 2 — IL FANCIULLO (bottone 2 dell'ascensore).
   Due posti nello stesso modulo, lontani tra loro (si accende solo
   quello dove sei):

   LA STANZA DIROCCATA (x = 0)
   Tutta in stanze/rovina.js. Esci dall'ascensore in una camera crollata
   sul mare. In mezzo il fanciullo: un'ombra con gli occhi rossi, china su
   un coniglio bianco, e accanto una casa di bambola con le luci accese. Ti parla di quello che ti e'
   successo: quante stanze hai fatto, chi ti ha preso, che cosa hai in
   mano (frasi.js). Se gli spari non si fa niente: «non mi sembra il caso».

   LA CASA (x = CX): un survival horror
   Se rispondi si' ti chiede se hai paura dei ragni, e fa il contrario (si':
   li lascia; no: spariscono, con tele e frasi). Poi diventi alto un
   dito e ci finisci dentro, alle tre di notte. In ogni stanza c'e' da
   TROVARE L'USCITA: un buco nel battiscopa coperto, su un muro qualsiasi.
   Te la dicono le briciole, l'aria che passa (la fiamma in alto si piega da
   quella parte) e la luce sotto la tela. Ogni stanza e' peggio: difficile()
   qui sotto, chi la abita in stanze/abitanti.js, cio' che si vede e si sente
   in stanze/orrore.js. Dalla quarta il BAMBINO OMBRA ti cerca: si scappa.
   In mano hai cose piccole: lo STUZZICADENTI (punge), il RAMPINO (ti porta
   via, o porta a te chi agganci), il GOMITOLO (rotola: chi ci passa resta
   impigliato, il gatto e il bambino lo guardano). Le armi da fuoco si trovano,
   e i colpi sono contati: in ogni stanza ci sono le provviste.
   La vita e' una barra, come negli altri giochi. Il record resta salvato.
   Le versioni di prima: cestino/fanciullo-vecchio, -a-ondate, -acqua.
   ========================================================= */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, torn } from '../stanza/tex.js';
import { sblocca } from './arsenale.js?v=1';
import { effetti } from './guerra.js';
import { creaCasa, materia, cuoci, cottura } from './stanze/casa.js?v=4';
import { creaCorpi } from './stanze/corpi.js?v=5';
import { creaAbitanti } from './stanze/abitanti.js?v=4';
import { creaPelle, balestrina, NOMI_CASA } from './stanze/armi-casa.js?v=4';
import { creaMani } from './stanze/braccia.js?v=3';
import { creaQuote } from './stanze/quote.js?v=1';
import { creaFrasi } from './stanze/frasi.js?v=4';
import { creaOrrore } from './stanze/orrore.js?v=2';
import { creaRovina, RX, RZ, BX, BZ, CAX, CAZ } from './stanze/rovina.js?v=7';

export const Y = -280;
const CX = 600;          // dove sta la casa, lontano dalla stanza diroccata
const RECORD = 'liminal/stanze-record';

/* la ragnatela che sparano i ragni: raggi, spirale, fili appiccicosi */
function telaCanvas(seed, S = 256, vero = false) {
  const r = rng(seed), c = Object.assign(document.createElement('canvas'), { width: S, height: S }), f = c.getContext('2d'), cx = S / 2, R = S * 0.48;
  f.clearRect(0, 0, S, S); f.strokeStyle = 'rgba(240,240,235,.9)'; f.lineCap = 'round';
  const N = 14, ang = []; for (let i = 0; i < N; i++) ang.push(i / N * Math.PI * 2 + (r() - 0.5) * 0.2);
  f.lineWidth = S / (vero ? 320 : 180); ang.forEach(a => { f.beginPath(); f.moveTo(cx, cx); f.lineTo(cx + Math.cos(a) * R * (0.85 + r() * 0.15), cx + Math.sin(a) * R * (0.85 + r() * 0.15)); f.stroke(); });
  f.lineWidth = S / (vero ? 480 : 260); if (vero) f.strokeStyle = 'rgba(230,230,222,.7)';
  for (let k = 0.08; k < 0.95; k += 0.055 + r() * 0.02) { f.beginPath(); ang.concat([ang[0] + Math.PI * 2]).forEach((a, i) => { const rr2 = R * k * (0.94 + r() * 0.1), x = cx + Math.cos(a) * rr2, y = cx + Math.sin(a) * rr2; i ? f.quadraticCurveTo(cx + Math.cos(a - 0.2) * rr2 * 0.96, cx + Math.sin(a - 0.2) * rr2 * 0.96, x, y) : f.moveTo(x, y); }); f.stroke(); }
  // le gocce di colla
  f.fillStyle = 'rgba(255,255,250,.85)'; for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, d = r() * R; f.beginPath(); f.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, S / 300 + r() * S / 260, 0, 7); f.fill(); }
  return c;
}

/* LE COSE IN MANO. L'origine e' nel pugno.
   Lo stuzzicadenti: legno chiaro, la punta sporca, il manico fasciato di filo rosso. */
const via = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.renderOrder = 10; } }); return g; };
function stuzzicadenti() {
  const g = new THREE.Group(), legno = new THREE.MeshStandardMaterial({ color: 0xa87e48, roughness: .9 }), filo = materia('stoffa', 0x8a1a18, { scala: 16 }), sporco = new THREE.MeshStandardMaterial({ color: 0x4a0a08, roughness: .35 }), p = (x, y) => new THREE.Vector2(x, y);
  g.add(new THREE.Mesh(new THREE.LatheGeometry([p(0, .80), p(.0030, .775), p(.0088, .69), p(.0106, .55), p(.0110, .20), p(.0108, -.10), p(.0092, -.15), p(.0040, -.19), p(0, -.20)].reverse(), 9), legno));
  g.add(new THREE.Mesh(new THREE.LatheGeometry([p(0, .803), p(.0034, .777), p(.0091, .70), p(.0100, .665), p(0, .66)].reverse(), 9), sporco));
  for (const [y, a] of [[.36, .4], [.47, 2.6], [.27, 4.4]]) { const s = new THREE.Mesh(new THREE.ConeGeometry(.0022, .06, 4), legno); s.position.set(Math.cos(a) * .011, y, Math.sin(a) * .011); s.rotation.set(.35 * Math.sin(a), 0, -.35 * Math.cos(a)); g.add(s); }
  const giri = []; for (let i = 0; i < 24; i++) giri.push(new THREE.TorusGeometry(.0145 + .0012 * Math.sin(i * 2.4), .0030, 6, 14).rotateX(Math.PI / 2).rotateZ(.09 * Math.sin(i * 1.7)).translate(0, -.040 + i * .0050, 0)); g.add(new THREE.Mesh(mergeGeometries(giri), filo));
  g.scale.setScalar(.60); return via(g);
}
/* il gomitolo: fili girati in tutti i versi attorno a una palla */
const filoRosso = () => new THREE.MeshStandardMaterial({ color: 0xa01712, roughness: .95, emissive: 0x220302 });
function gomitoloG(R) { const L = [new THREE.SphereGeometry(R * .93, 14, 10)]; for (let i = 0; i < 17; i++) L.push(new THREE.TorusGeometry(R * (.93 + (i % 3) * .035), R * .055, 5, 22).rotateX(i * 1.9).rotateY(i * 2.63).rotateZ(i * .77)); return mergeGeometries(L); }
/* il rampino: un amo a tre punte col gambo fasciato di filo rosso; dal pugno pendono due giri di filo */
function rampino() {
  const g = new THREE.Group(), ac = materia('metallo', 0xa4a8ac, { v: [0, .3], scala: 9 }), filo = filoRosso(), amo = new THREE.Group(); g.add(amo);
  const testa = new THREE.Mesh(amoG(1), ac); testa.position.y = .055; amo.add(testa); amo.add(new THREE.Mesh(new THREE.CylinderGeometry(.0052, .0052, .125, 7), ac)); const oc = new THREE.Mesh(new THREE.TorusGeometry(.010, .0032, 6, 16), ac); oc.position.y = -.070; amo.add(oc);
  const giri = []; for (let i = 0; i < 17; i++) giri.push(new THREE.TorusGeometry(.0098 + .0012 * Math.sin(i * 2.1), .0030, 5, 14).rotateX(Math.PI / 2).rotateZ(.11 * Math.sin(i * 1.7)).translate(0, -.042 + i * .0052, 0)); amo.add(new THREE.Mesh(mergeGeometries(giri), filo));
  const P = (...q) => new THREE.Vector3(...q), L = [[P(0, -.072, 0), P(.012, -.12, .006), P(.030, -.175, .004), P(.016, -.215, -.004), P(-.014, -.200, 0), P(-.016, -.150, .004), P(-.004, -.085, .008)], [P(.004, -.070, .004), P(-.014, -.130, .012), P(-.030, -.205, .010), P(-.006, -.250, .004), P(.020, -.225, 0), P(.018, -.150, -.004), P(.006, -.080, -.004)], [P(0, -.072, 0), P(-.02, -.16, 0), P(-.03, -.30, .03), P(-.01, -.55, .06)]].map(p => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 30, .0027, 5)); g.add(new THREE.Mesh(mergeGeometries(L), filo));
  return Object.assign(via(g), { amo });
}
/* il filo teso: un cavo che pende un poco e, appena lanciato, ondeggia. Un disegno solo, i punti si spostano da qui */
function cavo(m, n = 20, lati = 5) {
  const g = new THREE.BufferGeometry(), P = new Float32Array((n + 1) * lati * 3), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < lati; j++) { const a = i * lati + j, b = i * lati + (j + 1) % lati; I.push(a, b, a + lati, b, b + lati, a + lati); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length), 3)); g.setIndex(I); const o = new THREE.Mesh(g, m), d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Vector3();
  o.tendi = (a, b, molle, onda, t, r0 = .006, r1 = .016) => {
    d.subVectors(b, a); const l = d.length() || 1; u.set(-d.z, 0, d.x).normalize(); w.crossVectors(d, u).normalize(); const N = g.attributes.normal.array;
    for (let i = 0; i <= n; i++) { const k = i / n, s = Math.sin(k * Math.PI), q = onda * s; c.copy(a).addScaledVector(d, k); c.y -= molle * s * l * .12; c.addScaledVector(u, q * Math.sin(k * 15 - t * 34) * .30).addScaledVector(w, q * Math.cos(k * 13 - t * 29) * .24); const R = r0 + (r1 - r0) * Math.min(1, k * l * .22); for (let j = 0; j < lati; j++) { const e = j / lati * 6.283, x = Math.cos(e), y = Math.sin(e), o3 = (i * lati + j) * 3; for (let z = 0; z < 3; z++) { const nn = u.getComponent(z) * x + w.getComponent(z) * y; N[o3 + z] = nn; P[o3 + z] = c.getComponent(z) + nn * R; } } }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  return o;
}
function amoG(k) { const L = []; for (const a of [0, 2.094, 4.189]) { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0, .10, 0], [.018, .135, 0], [.050, .125, 0], [.058, .085, 0], [.044, .062, 0]].map(q => new THREE.Vector3(...q).multiplyScalar(k))); L.push(new THREE.TubeGeometry(c, 14, .0052 * k, 6).rotateY(a)); } return mergeGeometries(L); }

export async function buildGioco1(scene, ctx) {
  const { quality, view, say } = ctx;
  const hi = !!quality.fanciulloAlta; cottura.alta = hi; cottura.piccola = !quality.high;   // le materie si cuociono in immagini una volta sola (stanze/casa.js); in qualita' alta si calcolano a ogni pixel
  const inforna = () => { if (ctx.renderer) cuoci(ctx.renderer); };
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [];
  const at = (x, y, z) => [x, Y + y, z];
  const tick = () => new Promise(r => setTimeout(r, 0));

  /* ===================== LA STANZA DIROCCATA (il fanciullo ti aspetta): stanze/rovina.js ===================== */
  const RV = await creaRovina({ hi, tick, RECORD }), landa = RV.g; g.add(landa); await tick();
  const segnaConto = RV.segnaConto, EF2 = effetti(landa, hi);
  const nB = { id: 'bambino', label: 'il bambino', view: view(at(BX + .55, 1.45, BZ + 2.0), at(BX + .12, .92, BZ)) }; nodes.push(nB);
  /* l'ascensore, alle tue spalle: da li' si torna */
  const nAsc = { id: 'ascensore', label: 'l\'ascensore', view: view(at(0, 1.6, RZ - 1.4), at(0, 1.2, RZ)) }; nodes.push(nAsc);
  const torna = () => { chiudiDialogo(); ctx.esciDalGioco ? ctx.esciDalGioco('lift') : ctx.entra && ctx.entra('lift'); };
  RV.ante.forEach(m => interact.push({ mesh: m, label: 'l\'ascensore · torna su', view: nAsc.view, porta: true, action: torna }));

  /* ---------- il dialogo col fanciullo: le frasi stanno in stanze/frasi.js ---------- */
  const FR = creaFrasi(), dlg = document.createElement('div'); dlg.id = 'bambino-dlg'; document.body.appendChild(dlg);
  let dialogo = null, dopoNo = 0, gen = 0;
  function scrivi(testo, scelte, poi) {
    { const c = document.getElementById('eb-consenso'); dlg.style.marginBottom = c && innerHeight > 500 ? '96px' : ''; }   // l'avviso dei cookie sta li' sotto: non ci si copre
    dlg.style.display = 'block'; dlg.innerHTML = '<div class="t" style="min-height:1.36em"></div><div class="s" style="margin-top:14px;display:flex;gap:12px"></div>';
    const tEl = dlg.querySelector('.t'), sEl = dlg.querySelector('.s'), mio = ++gen; let i = 0; dlg._scelte = null;
    clearInterval(dlg._t); dlg._t = setInterval(() => {
      if (mio !== gen) return; tEl.textContent = testo.slice(0, ++i); if (i < testo.length) return; clearInterval(dlg._t);
      if (scelte && scelte.length) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { } let fatto = false; dlg._scelte = scelte.map(([etichetta, fn]) => { const via = () => { if (fatto || mio !== gen) return; fatto = true; dlg._scelte = null; fn(); }, b = document.createElement('button'); b.textContent = etichetta; ['pointerdown', 'mousedown', 'touchstart'].forEach(tp => b.addEventListener(tp, e => e.stopPropagation())); b.addEventListener('pointerup', e => { e.stopPropagation(); e.preventDefault(); via(); }); b.addEventListener('click', e => { e.stopPropagation(); via(); }); sEl.appendChild(b); return via; }); }
      if (poi) setTimeout(() => { if (mio === gen) poi(); }, 900 + testo.length * 22);
    }, 30); return mio;
  }
  function chiudiDialogo() { gen++; scherzo = false; clearInterval(dlg._t); dlg.style.display = 'none'; dialogo = null; dlg._scelte = null; }
  // con la tastiera: S / N (o 1 / 2, Invio = sì; non per i ragni: li' un sì scappato te li mette tutti in casa)
  addEventListener('keydown', e => { if (!dlg._scelte || dlg.style.display === 'none') return; const i = { KeyS: 0, Digit1: 0, Enter: 0, KeyN: 1, Digit2: 1 }[e.code]; if (i != null && dlg._scelte[i] && !(scherzo && e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); dlg._scelte[i](); } }, true);
  // mentre ci sono le scelte, un clic fuori dai tasti non riprende il mouse (così i tasti restano cliccabili)
  addEventListener('mousedown', e => { if (dlg._scelte && dlg.style.display !== 'none' && !dlg.contains(e.target)) e.stopPropagation(); }, true);
  /* quello che il fanciullo sa di te, adesso */
  const adesso = () => ({ ...esito, partite, tolti, record: +(localStorage.getItem(RECORD) || 0), arma: armato() ? ctx.__armeria.arma : '', ora: new Date().getHours() });
  function domanda(ancora) {
    const s = adesso(); scrivi(FR.domanda(s, ancora), [
      ['sì', () => { dopoNo = 1e9; const entra = () => scrivi(FR.si(adesso()), [], () => { chiudiDialogo(); inizia(); dopoNo = 3; if (window.Tutorial3D) window.Tutorial3D.cosa('casa-fanciullo', matchMedia('(hover: none)').matches, ctx); }); chiediRagni(entra); }],
      ['no', () => { dopoNo = 9; scrivi(FR.no(), [], () => chiudiDialogo()); }]
    ]);
  }
  /* LO SCHERZO. Chiede se hai paura dei ragni e fa il contrario: se dici si' li tiene, se dici no li toglie
     (tutti, con le tele e le frasi che ne parlano). Ti prende in giro in tutti e due i casi, quando rispondi e
     quando muori (FR.ragni, FR.preso), e ogni volta che rientri te lo richiede, sempre con lo stesso trucco */
  let tolti = null, scherzo = false;   // tolti: i ragni sono tolti (null = non gliel'ha ancora chiesto); scherzo: la domanda e' questa
  function chiediRagni(poi) {
    const prima = tolti, scegli = togli => () => { scherzo = false; tolti = togli; O.ragni = !togli; FR.senza = togli; if (pronta) { butta(pronta); pronta = null; prepara(); } scrivi(FR.ragni(togli, prima), [], poi); };
    scherzo = true; scrivi(prima === null ? 'prima dimmi una cosa. hai paura dei ragni?' : 'te lo richiedo. hai paura dei ragni?', [['sì', scegli(false)], ['no', scegli(true)]]);
  }
  function parla(morto) {
    if (dialogo || inCasa) return; dialogo = true; const s = adesso(), frasi = morto ? FR.preso(s) : FR.saluto(s); animali(); setTimeout(prepara, 350);
    (function di(i) { i < frasi.length ? scrivi(frasi[i], [], () => di(i + 1)) : domanda(morto); })(0);
  }
  for (const m of [RV.corpo, RV.testa, RV.coniglio]) interact.push({ mesh: m, label: 'il fanciullo', view: nB.view, action: () => parla() });
  RV.casetta.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la casa di bambola', view: view(at(CAX - .85, 1.35, CAZ + 1.75), at(CAX, .80, CAZ)), action: () => dialogo ? 0 : parla() }); });

  /* ===================== LA CASA ===================== */
  const casa = new THREE.Group(); casa.position.x = CX; casa.visible = false; g.add(casa);
  const W = 30, D = 34, hw = W / 2, hd = D / 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const FAB = creaCasa(hi); await tick();
  // La rovina non usa gli animali: caricali durante il dialogo.
  const C3 = {}; let carico = null;
  function animali() {
    if (!carico) carico = creaCorpi({ hi }).then(c => {
      Object.assign(C3,c); casa.add(c.g);
      return true;
    }).catch(err => { console.warn('Fanciullo: animali',err); carico=null; return false; });
    return carico;
  }
  const QT = creaQuote(casa), effG = new THREE.Group(); casa.add(effG); const EF = effetti(effG, hi), pelle = creaPelle();
  const TIPI = ['camera', 'cucina', 'bagno', 'salotto'], NOMI = { bagno: 'il bagno', cucina: 'la cucina', salotto: 'il salotto', camera: 'la camera' };

  /* ---------- quello che si vede sullo schermo: poche cose, nello stile dei comandi ---------- */
  const telefono = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
  const hud = document.createElement('div'); hud.id = 'rk-filo'; hud.style.display = 'none';
  hud.innerHTML = `<style>
    #rk-filo{position:fixed;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:12;pointer-events:none;color:#efe8d6;width:min(330px,60vw);font:13px/1.35 Inconsolata,Consolas,monospace;letter-spacing:.03em;text-shadow:0 0 4px #000,0 1px 2px #000;text-align:center}
    #rk-filo .vi{width:220px;height:6px;background:rgba(0,0,0,.6);border:1px solid rgba(235,228,209,.4);margin:0 auto 7px;transition:border-color .2s}#rk-filo .vi i{display:block;height:100%;width:100%;background:#c4211c;transition:width .25s}#rk-filo .vi.poca i{animation:rkv .7s infinite alternate}#rk-filo .vi.di{border-color:#c2c6c8;box-shadow:0 0 0 2px #c2c6c855}@keyframes rkv{to{background:#ff6a50}}
    #rk-filo .st{display:inline-block;padding:2px 10px 3px;background:rgba(6,4,5,.58);border-radius:3px}#rk-filo .st b{color:#fff;font-weight:400}
    #rk-filo .ro{margin-top:7px;font-size:12px;display:flex;gap:14px;justify-content:center;opacity:.9}#rk-filo .ro span{transition:opacity .2s}#rk-filo .ro span.no{opacity:.28}#rk-filo .ro kbd{font:inherit;color:#ff8a74;margin-right:4px}
    
    #rk-onda{position:fixed;left:50%;top:27%;transform:translateX(-50%);z-index:12;pointer-events:none;text-align:center;color:#efe8d6;font-family:Inconsolata,Consolas,monospace;text-shadow:0 0 14px #000,0 2px 4px #000;opacity:0;transition:opacity .35s;width:92vw}
    #rk-onda small{display:block;font-size:14px;letter-spacing:.12em;color:#efe8d6cc}#rk-onda b{display:block;font-size:clamp(34px,7vw,68px);line-height:1.04;font-weight:700;letter-spacing:-.02em;margin:2px 0 4px}#rk-onda u{display:block;width:64px;height:3px;background:#c4211c;margin:0 auto 8px;text-decoration:none;transform-origin:center;transform:scaleX(0);transition:transform .5s .1s}#rk-onda.si{opacity:1}#rk-onda.si u{transform:scaleX(1)}
    #rk-morso{position:fixed;inset:0;z-index:25;pointer-events:none;opacity:0;transition:opacity .5s;background:radial-gradient(circle at 50% 50%,transparent 38%,#7a0604cc 92%)}
    #rk-morso i{position:absolute;left:50%;top:50%;width:0;height:0}#rk-morso i::after{content:'';position:absolute;left:-90px;top:calc(-1*min(38vh,38vw));width:180px;height:34px;border-radius:50% 50% 0 0/100% 100% 0 0;border-top:7px solid #ff3a22;filter:blur(1.5px)}
    #bambino-dlg{box-sizing:border-box;position:fixed;left:50%;bottom:max(70px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;width:min(620px,92vw);padding:16px 20px;background:rgba(6,4,5,.82);border:0;border-left:3px solid #c4211c;color:#efe8d6;font:clamp(17px,2vw,21px)/1.36 Inconsolata,Consolas,monospace;text-align:left;display:none}
    #bambino-dlg .s:empty{display:none!important}
    #bambino-dlg button{font:inherit;font-size:17px;color:#efe8d6;background:rgba(20,8,8,.6);border:1px solid rgba(232,224,208,.45);border-bottom-width:3px;border-radius:4px;padding:9px 26px;cursor:pointer;touch-action:manipulation;pointer-events:auto}
    #bambino-dlg button:hover,#bambino-dlg button:focus-visible{background:#c4211c;color:#fff}
    @media(max-height:500px){#rk-filo .ce{position:absolute;right:calc(100% + 4px);top:-4px;width:34px;height:44px}#bambino-dlg{bottom:8px;padding:9px 14px}#rk-filo{top:calc(6px + env(safe-area-inset-top));font-size:12px}#rk-filo .vi{width:150px;margin-bottom:4px}#rk-onda{top:20%}}
    @media(max-width:620px){#rk-filo{top:calc(52px + env(safe-area-inset-top));width:74vw}}
    #rk-filo .ce{display:block;width:40px;height:52px;margin:0 auto -2px;overflow:visible;filter:drop-shadow(0 0 9px #ff8a2a99)}
  </style><svg class="ce" viewBox="0 0 40 52"><path d="M18.6 33h2.8v18h-2.8z" fill="#8d7450"/><circle cx="20" cy="33" r="3.1" fill="#2a120c"/><g class="fi"><path d="M20 3c4 8 9 13 9 21a9 10 0 0 1-18 0c0-8 6-12 9-21z" fill="#ff8a24" opacity=".85"/><path d="M20 14c2.4 5 5 8 5 12.4a5 6.4 0 0 1-10 0c0-4.600 3-7.400 5-12.400z" fill="#ffe9a8"/></g></svg><div class="vi"><i></i></div><div class="st"></div><div class="ro"></div>`;
  document.body.appendChild(hud);
  const q$ = s => hud.querySelector(s), viF = q$('.vi'), stF = q$('.st'), roF = q$('.ro'), ceF = q$('.fi');
  const ondaF = document.createElement('div'); ondaF.id = 'rk-onda'; ondaF.innerHTML = '<small></small><b></b><u></u><small></small>'; document.body.appendChild(ondaF);
  const morsoF = document.createElement('div'); morsoF.id = 'rk-morso'; morsoF.innerHTML = '<i></i>'; document.body.appendChild(morsoF);
  let ondaT = 0, hudT = 0, vitaF = '';
  function annuncia(grande, sotto, n = '', ms = 2300) { clearTimeout(ondaT); const [a, b, , c] = ondaF.children; a.textContent = n || ''; b.textContent = grande; c.textContent = sotto || ''; ondaF.classList.add('si'); ondaT = setTimeout(() => ondaF.classList.remove('si'), ms); }

  /* ---------- la partita ---------- */
  /* quanto fa male ognuno; quanti colpi ci sono in una scatola, arma per arma */
  const DANNO = { mosca: 7, blatta: 7, pulce: 4, ratto: 11, ragno: 13, muro: 13, centopiedi: 16, gatto: 26 };
  /* niente armi da fuoco qui dentro: l'unica che si trova e' la balestrina, che spara stuzzicadenti */
  const SCATOLA = { balestra: 6 };
  const nuovaPartita = () => ({ armi: new Set(), scorte: {}, vita: 100, max: 100, scudo: false, uccisi: 0, forza: 1, passo: 1, chi: '' });
  let G1 = nuovaPartita(), partite = 0, esito = { chi: '', arrivo: 0, nuovo: false, ucciso: 0, tornato: false, vita: 100 };
  let stanza = null, percorso = null, livello = 0, inCasa = false, uscitaIt = null, uscitaB = null, colliderCasa = [], passaggio = false, ordine = [], precedente, invulne = 0, trema = 0, aperta = false, tana = null, scatole = [], presa = null, vicinoOmbra = 0, pronta = null, tempoG = 0;
  const spinta = { x: 0, z: 0 }, camL = V3();
  /* i piedi: quota = a che altezza poggi (0 = il pavimento, se no il mobile dove sei salito); vy, aria = stai cadendo; occhi = l'altezza vera della vista, morbida */
  let quota = 0, vy = 0, aria = false, occhi = 1.6, daX = 0, daZ = 0, veloce = 0, tonfoV = 0, tonfoP = 0, salibile = false, mirT = 0, bambinoVicino = 0;

  /* ---------- in mano: a destra lo stuzzicadenti, a sinistra l'amo col filo (stanze/braccia.js: le braccia e le mosse) ---------- */
  const SPA = stuzzicadenti(), RA = rampino(), filoM = filoRosso(), pallaM = new THREE.Group(); pallaM.add(new THREE.Mesh(gomitoloG(.040), filoM)); via(pallaM);
  const mano = creaMani({ camera: ctx.camera, spada: SPA, amo: RA, palla: pallaM }), BR = mano.g;
  /* il filo teso, l'amo in volo, il gomitolo per terra e il filo che lascia */
  const corda = cavo(filoM), amoV = new THREE.Mesh(amoG(3), materia('metallo', 0xa4a8ac, { v: [0, .3], scala: 3 })), pallaV = new THREE.Mesh(gomitoloG(.34), filoM);
  const imbroglio = (() => { const L = []; for (let i = 0; i < 5; i++) { const p = []; for (let j = 0; j < 11; j++) { const a = i * 1.3 + j * (1.1 + i * .17), d = 2.3 * (.25 + .75 * Math.abs(Math.sin(j * 1.7 + i))); p.push(new THREE.Vector3(Math.cos(a) * d, .05 + .10 * Math.abs(Math.sin(j * 2.1 + i)), Math.sin(a) * d)); } L.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 70, .020, 4)); } return new THREE.Mesh(mergeGeometries(L), filoM); })();
  for (const m of [corda, amoV, pallaV, imbroglio]) { m.visible = false; m.frustumCulled = false; m.raycast = () => { }; g.add(m); } pallaV.castShadow = true;
  const telaT = new THREE.CanvasTexture(telaCanvas(1670, 256, true)); telaT.colorSpace = THREE.SRGBColorSpace;
  const telaM = new THREE.MeshBasicMaterial({ map: telaT, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const tele = [], arm = { spadaCd: 0, trap: null, ramp: null, rampCd: 0, gom: null, lancio: false };
  const anello = document.createElement('div'); anello.style.cssText = 'position:fixed;left:50%;top:50%;width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;border:2px solid rgba(239,232,214,.7);z-index:13;pointer-events:none;display:none;box-shadow:0 0 10px rgba(0,0,0,.6)'; document.body.append(anello);
  const addosso = document.createElement('canvas'); addosso.width = 512; addosso.height = 512; addosso.style.cssText = 'position:fixed;left:-10vmax;top:-10vmax;width:calc(100vw + 20vmax);height:calc(100vh + 20vmax);z-index:26;pointer-events:none;display:none;opacity:.92'; addosso.getContext('2d').drawImage(telaCanvas(1671, 512, true), 0, 0); document.body.appendChild(addosso);
  const mira$ = document.createElement('div'); mira$.id = 'rk-mira'; mira$.innerHTML = '<style>#rk-mira{position:fixed;left:50%;top:50%;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:rgba(239,232,214,.75);box-shadow:0 0 4px #000;z-index:12;pointer-events:none;display:none;transition:opacity .15s}#rk-mira::before{content:"";position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-14.5px 0 0 -14.5px;border:1.5px solid #ffd890;border-radius:50%;opacity:0;transform:scale(1.7);transition:all .16s}#rk-mira::after{content:"";position:absolute;left:50%;top:-24px;width:8px;height:8px;margin-left:-4.5px;border:solid #ffd890;border-width:2px 0 0 2px;transform:rotate(45deg);opacity:0;transition:opacity .16s}#rk-mira.su{background:#ffd890}#rk-mira.su::before{opacity:.95;transform:none}#rk-mira.su::after{opacity:1}</style>'; document.body.appendChild(mira$);
  const attivo = () => inCasa && g.visible, armato = () => !!(ctx.ovunque && ctx.ovunque.armato);   // con un'arma in mano acqua e ago aspettano (ovunque.js)
  if (ctx.comandi) {   // sul telefono: il tasto grande punge, accanto il rampino, sopra il gomitolo
    ctx.comandi.metti('punge', { zona: 'gioco1', nome: 'punge', icona: 'lama', posto: 'grande', guarda: true, su: () => fendente(), mostra: () => attivo() && !armato() });
    ctx.comandi.metti('rampino', { zona: 'gioco1', nome: 'rampino', icona: 'gancio', posto: [240, 96, 54], guarda: true, su: () => lanciaRampino(), mostra: attivo, acceso: () => salibile, etichetta: () => salibile ? 'sali' : 'rampino', carica: () => arm.rampCd > 0 ? arm.rampCd / .9 : 0 });
    ctx.comandi.metti('gomitolo', { zona: 'gioco1', nome: 'gomitolo', posto: [150, 144, 50], guarda: true, su: () => lanciaGomitolo(), mostra: attivo, acceso: () => !!arm.gom || arm.lancio });
  }
  addEventListener('mousedown', e => { if (!attivo() || !document.pointerLockElement || armato()) return; if (e.button === 0) fendente(); if (e.button === 2) lanciaRampino(); });
  addEventListener('contextmenu', e => { if (attivo()) e.preventDefault(); });
  addEventListener('keydown', e => { if (!attivo() || e.repeat || ctx.pausa) return; const f = { Space: () => armato() || fendente(), KeyF: lanciaRampino, KeyG: lanciaGomitolo }[e.code]; if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); } }, true);

  /* ---------- i suoni: rumore filtrato e fischi, dal volume del sito ---------- */
  const RUM = {   // durata, filtro, frequenza (da → a), volume
    taglio: [.22, 'bandpass', 1500, 5000, .45], colpo: [.5, 'lowpass', 300, 120, .8], tela: [.3, 'bandpass', 900, 600, .25], schiocco: [.07, 'bandpass', 1900, 700, .5], schiaccia: [.26, 'lowpass', 1500, 260, .8], soffio: [.42, 'highpass', 2600, 4200, .30], soffia: [.95, 'highpass', 2200, 5200, .50], tonfo: [.42, 'lowpass', 190, 60, 1.1], crepa: [.10, 'highpass', 3000, 1900, .45], rompe: [.6, 'highpass', 1700, 4200, .7], rotola: [.8, 'lowpass', 420, 160, .5], brucia: [1.1, 'bandpass', 700, 2600, .35], bottone: [.05, 'highpass', 3200, 3200, .3]
    , bussa: [.16, 'lowpass', 220, 90, 1.0], gratta: [1.1, 'bandpass', 2400, 1500, .22], spegne: [.5, 'highpass', 4200, 900, .35], ombra: [.9, 'bandpass', 300, 1100, .5], urlo: [1.0, 'bandpass', 1500, 520, 1.5], mastica: [.17, 'bandpass', 760, 300, 1.1], passo: [.30, 'lowpass', 130, 50, 1.2], sussurro: [1.4, 'bandpass', 3300, 2200, .20], fune: [.35, 'bandpass', 700, 2600, .3], aggancia: [.08, 'highpass', 3400, 2000, .6]
  }, TONI = { risata: [[620, 700, .10], [560, 640, .10], [600, 660, .10], [470, 540, .16]], capito: [[150, 70, .9]], miao: [[520, 760, .16], [760, 330, .62]], lagna: [[210, 160, .12]], squit: [[2300, 3100, .07], [2900, 2100, .10]], ronza: [[190, 330, .5]], prendi: [[660, 660, .07], [990, 990, .16]], ferito: [[190, 90, .22]] };
  function suono(tipo, vol = 1) {
    if (tipo === 'bussa') { for (let i = 1; i < 3; i++) setTimeout(() => attivo() && suono('tonfo', .5), i * 260); }
    try {
      const AC = ctx.listener.context; if (AC.state !== 'running') return; const out = ctx.listener.getInput(), t0 = AC.currentTime;
      if (TONI[tipo]) { let t = t0; const saw = /miao|ronza|lagna|ferito/.test(tipo); for (const [a, b, d] of TONI[tipo]) { const o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter(); o.type = saw ? 'sawtooth' : 'triangle'; f.type = 'lowpass'; f.frequency.value = tipo === 'miao' ? 1700 : 3600; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); if (tipo === 'miao') { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 7; lg.gain.value = 16; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); } gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(.16 * vol, t + .02); gn.gain.linearRampToValueAtTime(0, t + d); o.connect(f); f.connect(gn); gn.connect(out); o.start(t); o.stop(t + d + .02); t += d * .92; } return; }
      const [len, ft, f0, f1, v] = RUM[tipo] || RUM.schiocco, onde = tipo === 'gratta' || tipo === 'sussurro' || tipo === 'urlo', buf = AC.createBuffer(1, Math.floor(AC.sampleRate * len), AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) { const k = i / d.length; d[i] = (Math.random() * 2 - 1) * (onde ? Math.sin(k * Math.PI) * (.35 + .65 * Math.abs(Math.sin(k * (tipo === 'gratta' ? 26 : tipo === 'urlo' ? 90 : 17)))) : tipo === 'taglio' || tipo === 'soffia' ? Math.sin(k * Math.PI) : (1 - k) ** 1.6); }
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(); s.buffer = buf; f.type = ft; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + len); gn.gain.value = v * vol; s.connect(f); f.connect(gn); gn.connect(out); s.start();
    } catch (e) { }
  }
  /* il ronzio delle mosche: una voce sola che si alza quando sono vicine */
  let ron = null; function ronzio(k, t) { try { const AC = ctx.listener.context; if (!ron) { if (k < .03 || AC.state !== 'running') return; const o = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 1.4; gn.gain.value = 0; o.connect(f); f.connect(gn); gn.connect(ctx.listener.getInput()); o.start(); ron = { o, gn }; } ron.o.frequency.value = 165 + 60 * k + 14 * Math.sin(t * 9) + 9 * Math.sin(t * 23); ron.gn.gain.value += (k * k * .16 - ron.gn.gain.value) * .2; } catch (e) { } }

  /* il vento che passa sotto l'uscita: piu' forte da vicino, dalla parte giusta */
  let ariaV = 0, filo = 0, ariaA = 0, ven = null; function vento(k, lato) { try { const AC = ctx.listener.context; if (!ven) { if (k < .02 || AC.state !== 'running') return; const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); for (let i = 0, a = 0; i < d.length; i++) { a = a * .97 + (Math.random() * 2 - 1) * .03; d[i] = a * 5 * Math.min(1, i / 4000, (d.length - i) / 4000); } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(), p = AC.createStereoPanner(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.2; gn.gain.value = 0; s.connect(f); f.connect(gn); gn.connect(p); p.connect(ctx.listener.getInput()); s.start(); ven = { f, gn, p }; } ven.f.frequency.value = 340 + 420 * k + 90 * Math.sin(tempoG * 1.3) + 50 * Math.sin(tempoG * 3.1); ven.gn.gain.value += (k * .55 - ven.gn.gain.value) * .1; ven.p.pan.value = Math.max(-.85, Math.min(.85, lato)); } catch (e) { } }

  /* i colpi di stuzzicadenti si alternano (affondo, taglio, rovescio): il male arriva quando la punta e' davanti, non quando premi */
  function fendente() {
    if (armato() || !attivo() || arm.trap || arm.spadaCd > 0 || presa) return; arm.spadaCd = 0.40; setTimeout(() => attivo() && suono('taglio', .8), 70);
    mano.colpo(() => {
      if (!attivo()) return; tele.forEach(w => { if (w.morta) return; const d = w.m.position.distanceTo(camL); if (d > 0.2 && d < 2.7) { w.morta = true; w.k = 0; } });
      const v = ctx.camera.getWorldDirection(V3()); const l = Math.hypot(v.x, v.z) || 1; if (O.lama(camL.x - CX, camL.y, camL.z, v.x / l, v.z / l, 2.5)) { mano.urta(.7); trema = Math.max(trema, .22); }
    });
  }
  /* ---------- IL RAMPINO: su un mobile ci si sale, su un muro ci si va sotto; una bestia piccola la porta a te ---------- */
  const raggio = new THREE.Raycaster(), mondo = (x, y, z) => g.localToWorld(V3(x, y, z)), GITTATA = 17;
  /* che cosa c'e' davanti: h il punto, su = il posto dove si sale (stanze/quote.js), se c'e' */
  function mirino() {
    if (!stanza) return null; const d = ctx.camera.getWorldDirection(V3()), P = camL.clone(); raggio.set(mondo(P.x, P.y, P.z), d); raggio.far = GITTATA; const h = raggio.intersectObject(stanza.C.g, true)[0]; if (!h) return { d, P, h: null };
    const p = P.clone().addScaledVector(d, h.distance), sotto = h.face && h.face.normal.y < -.6; let su = sotto ? null : QT.appiglio({ x: p.x - CX, y: p.y, z: p.z }, d); if (su && Math.abs(su.y - quota) < .5 && Math.hypot(su.x - P.x + CX, su.z - P.z) < 1.6) su = null; return { d, P, h, p, su };
  }
  function lanciaRampino() {
    if (!attivo() || passaggio || presa || arm.trap || arm.ramp || arm.lancio || arm.rampCd > 0 || !stanza) return; arm.lancio = true; setTimeout(() => attivo() && suono('taglio', .4), 90);
    mano.gioca('lancia', () => {
      arm.lancio = false; if (!attivo() || passaggio || presa || arm.trap || !stanza) return; const m = mirino(), muro = m.h ? m.h.distance : GITTATA, b = O.mira(m.P.x - CX, m.P.y, m.P.z, m.d.x, m.d.y, m.d.z, muro + .4), l = b ? b.d : muro;
      arm.rampCd = .9; arm.ramp = { stato: 'va', da: g.worldToLocal(mano.pugno('S')), a: m.P.clone().addScaledVector(m.d, l), k: 0, v: 38 / Math.max(1, l), q: b && b.q, leggero: b && b.leggero, preso: !!(m.h || b), su: b ? null : m.su, d: m.d }; suono('fune');
    });
  }
  /* se non c'e' niente su cui salire: l'ultimo punto libero per terra prima di quello agganciato, se da li' si cammina */
  function approdo(a) { const x0 = camL.x - CX, z0 = camL.z, x1 = a.x - CX, z1 = a.z, l = Math.hypot(x1 - x0, z1 - z0); for (let d = l; d > 1.4; d -= .25) { const x = x0 + (x1 - x0) * d / l, z = z0 + (z1 - z0) * d / l; if (percorso.libero(x, z, .5) && percorso.mancano(x, z) < 99) return { x, y: 0, z }; } return null; }
  const presaS = mano.posa({ p: [0, 0, -.5], a: [0, 1, 0], f: [0, 0, -1], m: 'corda' }), dL = V3(), q0 = new THREE.Quaternion();
  function aggancia(R0) {   // l'amo ha preso qualcosa: una bestia, un mobile, un muro
    suono('aggancia'); mano.rincula(-.5); if (R0.q) { O.ferisci(R0.q, V3(R0.a.x - CX, R0.a.y, R0.a.z), V3(0, 0, 0), 1.2); R0.stato = R0.leggero ? 'tira' : 'torna'; return; }
    const M = R0.su || approdo(R0.a); if (!M) { R0.stato = 'torna'; return; } const h = Math.hypot(R0.d.x, R0.d.z) || 1, sale = R0.sale = M.y > quota + .8;
    R0.stato = 'vola'; R0.t = -.10; R0.M = M; R0.p0 = camL.clone(); R0.p2 = V3(M.x + CX, M.y + 1.6, M.z); R0.p1 = sale ? V3(R0.a.x - R0.d.x / h * 1.25, Math.max(R0.p0.y, R0.p2.y + .55), R0.a.z - R0.d.z / h * 1.25) : R0.p0.clone().lerp(R0.p2, .5).setY(Math.max(R0.p0.y, R0.p2.y) + 1.4);   // davanti al bordo, poi sopra
    R0.dur = Math.max(.34, R0.p0.distanceTo(R0.p2) / 13) + (sale ? .16 : 0); invulne = Math.max(invulne, R0.dur + .25); suono('fune', .8);
  }
  function muoviRampino(dt, cam) {
    arm.rampCd = Math.max(0, arm.rampCd - dt); if (arm.lancio && !mano.L.S.ev) { arm.lancio = false; pallaM.visible = false; } const R0 = arm.ramp; RA.amo.visible = !R0; if (!R0) { corda.visible = amoV.visible = false; mano.porta('S', null); return; } let tende = 1;
    if (R0.stato === 'va') { R0.k = Math.min(1, R0.k + dt * R0.v); R0.p = R0.da.clone().lerp(R0.a, R0.k); tende = 1 - R0.k; if (R0.k >= 1) { if (R0.preso) aggancia(R0); else R0.stato = 'torna'; } }
    else if (R0.stato === 'vola') {
      tende = 0; R0.t += dt / R0.dur; const k = Math.max(0, Math.min(1, R0.t)), e = R0.sale ? 1 - Math.pow(1 - k, 1.7) : k * k * (3 - 2 * k), a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e, A = R0.p0, B = R0.p1, C = R0.p2; camL.set(A.x * a + B.x * b + C.x * c, A.y * a + B.y * b + C.y * c, A.z * a + B.z * b + C.z * c); occhi = camL.y; aria = true; cam.position.set(camL.x, Y + camL.y, camL.z); daX = camL.x; daZ = camL.z;
      if (R0.sale && !R0.su1 && k > .60) { R0.su1 = 1; mano.gioca('sale'); suono('gratta', .5); }
      if (k >= 1) { quota = R0.M.y; occhi = quota + 1.6; aria = false; vy = 0; suono('tonfo', .5); tonfoV -= 1.6; mano.atterra(.7); trema = Math.max(trema, .25); O.rumore(quota > 1 ? 3.5 : 5); if (quota > 1 && !G1.salito) { G1.salito = 1; say('da qui vedi tutto. ma qualcuno si arrampica'); } R0.stato = 'fine'; }
    }
    else if (R0.stato === 'tira') { tende = .15; R0.p.set(R0.q.p.x + CX, R0.q.p.y + .3, R0.q.p.z); if (O.tira(R0.q, dt)) R0.stato = 'fine'; }
    else { tende = 1.6; R0.p.lerp(V3(camL.x, camL.y - .3, camL.z), Math.min(1, dt * 11)); if (R0.p.distanceTo(camL) < 1.1) R0.stato = 'fine'; }
    if (R0.stato === 'fine') { arm.ramp = null; corda.visible = amoV.visible = false; mano.porta('S', null); return; }
    // la mano sinistra tiene il filo: verso l'amo quando ti tira su, contro il petto quando tiri tu
    dL.set(R0.p.x - camL.x, R0.p.y - camL.y, R0.p.z - camL.z).normalize().applyQuaternion(cam.getWorldQuaternion(q0).invert()); mano.specchio('S', dL); const vola = R0.stato === 'vola', tira = R0.stato === 'tira' ? .5 + .5 * Math.sin(tempoG * 26) : 0;
    if (!(vola && R0.su1)) { presaS.p.set(.115, -.120, -.250).addScaledVector(dL, vola ? .30 : .24 - .10 * tira); presaS.p.z = Math.min(-.30, presaS.p.z); presaS.a.copy(dL); presaS.f.set(-.45, .55, -.70); mano.porta('S', presaS); } else mano.porta('S', null);
    const u = g.worldToLocal(mano.pugno('S')); corda.visible = amoV.visible = true; amoV.position.copy(R0.p); amoV.lookAt(mondo(u.x, u.y, u.z)); amoV.rotateX(-Math.PI / 2); corda.tendi(u, R0.p, tende, R0.stato === 'va' ? 1 - R0.k * .8 : tende * .25, tempoG);
  }
  /* ---------- I PIEDI: per terra ci pensano gli ostacoli di sempre (viaggio.js). Su un mobile, qui: dove si passa, dove si sale un gradino, dove si cade ---------- */
  const GR = .55, inAlto = () => quota > .35 || aria, terraLibera = (x, z) => { let b = null, bd = 1e9; for (let k = -10; k <= 10; k++) for (let j = -10; j <= 10; j++) { const a = x + j * .4, c = z + k * .4, d = Math.hypot(a - x, c - z); if (d < bd && percorso.libero(a, c, .46) && percorso.mancano(a, c) < 99) { bd = d; b = [a, c]; } } return b; };
  function piedi(dt, cam) {
    const x = camL.x - CX, z = camL.z, dx = camL.x - daX, dz = camL.z - daZ, salto = Math.hypot(dx, dz) > 1.2; veloce += ((salto ? 0 : Math.hypot(dx, dz) / Math.max(.004, dt)) - veloce) * Math.min(1, dt * 12);
    if (inAlto() && !salto) {
      const x0 = daX - CX, z0 = daZ, ok = (a, b) => QT.libero(a, b, quota, .24); let nx = x, nz = z; if (!ok(nx, nz) && ok(x0, z0)) { if (ok(nx, z0)) nz = z0; else if (ok(x0, nz)) nx = x0; else { nx = x0; nz = z0; } }
      if (!aria) { const s = QT.suolo(nx, nz, quota); if (quota - s < .56) quota = s; else { aria = true; vy = 0; } }
      if (aria) {
        vy = Math.max(-19, vy - 27 * dt); quota += vy * dt; const f = QT.suolo(nx, nz, quota - GR); if (quota < 2.2 && f < .35 && !percorso.libero(nx, nz, .43)) { const l = terraLibera(nx, nz); if (l) { const d = Math.hypot(l[0] - nx, l[1] - nz) || 1, k = Math.min(d, 9 * dt); nx += (l[0] - nx) / d * k; nz += (l[1] - nz) / d * k; } }
        if (quota <= f) { const v = -vy; quota = f < .35 ? 0 : f; aria = false; vy = 0; if (v > 3) { suono('tonfo', Math.min(1, v * .06)); tonfoV -= Math.min(4.2, v * .26); mano.atterra(Math.min(1.8, v * .12)); trema = Math.max(trema, v * .03); O.rumore(2 + v * .5); } if (quota === 0 && !percorso.libero(nx, nz, .42)) { const l = terraLibera(nx, nz); if (l) [nx, nz] = l; } }
      }
      if (nx !== x || nz !== z) { cam.position.x = camL.x = nx + CX; cam.position.z = camL.z = nz; }
    } else if (salto) { quota = 0; aria = false; vy = 0; }
    daX = camL.x; daZ = camL.z; const meta = quota + 1.6; occhi = aria ? meta : occhi + (meta - occhi) * Math.min(1, dt * 16); tonfoV += (-tonfoP * 190 - tonfoV * 17) * dt; tonfoP += tonfoV * dt; cam.position.y = Y + occhi + Math.max(-.5, tonfoP); camL.y = occhi;
  }
  /* ---------- IL GOMITOLO: rotola, si ferma, e il filo tiene chi ci passa. Uno solo: torna dopo un po', o passandoci sopra ---------- */
  function lanciaGomitolo() {
    if (!attivo() || passaggio || presa || arm.trap || arm.gom || arm.lancio || arm.ramp) return; arm.lancio = true; setTimeout(() => { if (arm.lancio) { RA.visible = false; pallaM.visible = true; } }, 95);
    mano.gioca('gomitolo', () => { arm.lancio = false; pallaM.visible = false; if (!attivo() || passaggio || presa) return; const d = ctx.camera.getWorldDirection(V3()); arm.gom = { p: V3(camL.x + d.x * .8, camL.y - .12, camL.z + d.z * .8), v: V3(d.x * 11, d.y * 11 + 2.2, d.z * 11), t: 0, fermo: 0 }; pallaV.visible = true; suono('fune', .7); });
  }
  function muoviGomitolo(dt) {
    const G2 = arm.gom; if (!G2) { pallaV.visible = imbroglio.visible = false; O.esca = null; return; } G2.t += dt; const p = G2.p, v = G2.v, x = p.x - CX, l0 = Math.hypot(v.x, v.z);
    const te = QT.suolo(x, p.z, Math.max(0, p.y - .3)); if (l0 > .25 || p.y > te + .36) { v.y -= 15 * dt; const alto = p.y > 2.1 || te > .6; let nx = x + v.x * dt, nz = p.z + v.z * dt; const ok = (a, b) => alto ? Math.abs(a) < 14.5 && Math.abs(b) < 16.5 : percorso.libero(a, b, .3); if (!ok(nx, p.z)) { v.x *= -.5; nx = x; suono('tonfo', .15); } if (!ok(nx, nz)) { v.z *= -.5; nz = p.z; } p.set(nx + CX, p.y + v.y * dt, nz); if (p.y < te + .34) { p.y = te + .34; if (v.y < -2) { v.y *= -.4; suono('tonfo', .2); } else v.y = 0; const k = Math.max(0, 1 - dt * 1.9); v.x *= k; v.z *= k; } pallaV.rotateOnWorldAxis(V3(v.z, 0, -v.x).normalize(), l0 * dt / .34); }
    else G2.fermo += dt; pallaV.position.copy(p); O.esca = { x: p.x - CX, z: p.z }; const giu = p.y < te + .5 && G2.t > .35; imbroglio.visible = giu; if (giu) { const k = Math.min(1, (G2.t - .35) * 2.4); imbroglio.position.set(p.x, te, p.z); imbroglio.scale.set(k, 1, k); if (O.lega(p.x - CX, p.z, 2.4 * k, te)) suono('tela'); }
    if (G2.t > 7.5 || G2.t > 1.6 && Math.hypot(p.x - camL.x, p.z - camL.z) < 1.1 && Math.abs(p.y - quota) < 1.4) { arm.gom = null; suono('prendi', .6); if (!armato()) mano.gioca('raccoglie'); }
  }

  function intrappola() {
    if (invulne > 0) return; if (arm.trap) { arm.trap.t = 2.2; return; } arm.trap = { t: 2.2, x: ctx.camera.position.x, z: ctx.camera.position.z }; suono('colpo'); try { navigator.vibrate && navigator.vibrate([200, 80, 200]); } catch (e) { } addosso.style.display = 'block';
  }
  function libera() { if (!arm.trap) return; arm.trap = null; addosso.style.display = 'none'; }
  function pulisciTele() { tele.forEach(w => { g.remove(w.m); w.m.material.dispose(); w.m.geometry.dispose(); }); tele.length = 0; }
  function armi(si) {
    BR.visible = si; if (si) mano.gioca('prende'); arm.ramp = arm.gom = null; arm.rampCd = 0; arm.lancio = false; salibile = false; pallaM.visible = false; mira$.style.display = si ? 'block' : 'none'; corda.visible = amoV.visible = pallaV.visible = imbroglio.visible = false; O.esca = null; if (!si) { libera(); pulisciTele(); anello.style.display = 'none'; ondaF.classList.remove('si'); if (ron) ron.gn.gain.value = 0; if (ven) ven.gn.gain.value = 0; }
  }
  function sputa(p) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), telaM.clone()); m.position.set(p.x + CX, p.y, p.z); m.scale.setScalar(0.25); m.raycast = () => { }; g.add(m); tele.push({ m, v: Math.min(10.5, 6.5 + livello * 0.3), fatto: 0, morta: false, k: 0, giro: (Math.random() - 0.5) * 6 }); suono('tela'); }

  /* ---------- quello che succede quando le bestie ti arrivano ---------- */
  const O = creaAbitanti({ casa, hi, C: C3, E: EF, QT, arma: () => balestrina(), ev: {
    dito: telefono, trovato() { suono('risata', .9); suono('urlo', .35); }, perso() { say('ti ha perso. non farti sentire'); }, mangiato: q => catturato(q),
    suono, annuncia, tela: p => tele.filter(w => !w.morta).length < 3 && sputa(p), chiazza: (x, z, s) => EF.chiazza(x, z, s), trema: k => { trema = Math.max(trema, k); },
    spingi: (x, z) => { spinta.x += x; spinta.z += z; },
    morso(n, x, z, sx, sz) {
      if (invulne > 0 || !inCasa || passaggio || presa) return false; const capo = O.nem.reduce((a, q) => { const d = Math.hypot(q.p.x - x, q.p.z - z); return !a || d < a.d ? { d, t: q.tipo } : a; }, null); G1.chi = capo ? capo.t : '';
      invulne = .95; if (!armato()) mano.gioca('male'); mano.urta(1); spinta.x += sx; spinta.z += sz; trema = Math.max(trema, .7); suono('colpo'); suono('ferito'); try { navigator.vibrate && navigator.vibrate([70, 40, 90]); } catch (e) { }
      const a = Math.atan2(-(x + CX - camL.x), -(z - camL.z)) - ctx.viaggio.st.yaw; morsoF.firstElementChild.style.transform = `rotate(${-a}rad)`; morsoF.style.transition = 'none'; morsoF.style.opacity = G1.scudo ? '.4' : '1'; requestAnimationFrame(() => requestAnimationFrame(() => { morsoF.style.transition = 'opacity .7s'; morsoF.style.opacity = '0'; }));
      if (G1.scudo) { G1.scudo = false; say('il ditale si è ammaccato'); segnaVita(); return true; } G1.vita -= (DANNO[G1.chi] || 10) * (1 + Math.min(.5, (livello - 1) * .05)); segnaVita(); if (G1.vita <= 0) preso(); return true;
    },
    uccisa(t) { G1.uccisi++; },
    prendi(che) {
      if (arm.trap || arm.ramp) return false; if (!armato() && !arm.lancio && !(che === 'cura' && G1.vita >= G1.max)) mano.gioca('raccoglie');
      if (che === 'cura') { if (G1.vita >= G1.max) return false; G1.vita = Math.min(G1.max, G1.vita + 35); suono('prendi'); segnaVita(); say('un cerotto'); return true; }
      if (che === 'colpi') { dammiColpi(); suono('prendi'); return true; }
      suono('prendi'); prendiArma(che); return true;
    },
    presenta() { annuncia('ti sta cercando', 'scappa, o vai sotto un mobile', '', 2200); suono('risata'); }
  } });
  function segnaVita() { const f = Math.round(G1.vita) + '/' + G1.max + G1.scudo; if (f === vitaF) return; vitaF = f; viF.firstElementChild.style.width = Math.max(0, G1.vita / G1.max * 100) + '%'; viF.style.width = (telefono ? 150 : 220) * G1.max / 100 + 'px'; viF.classList.toggle('poca', G1.vita < 28); viF.classList.toggle('di', G1.scudo); }
  /* ---------- le armi trovate e i colpi: contati. ovunque.js tiene l'arma, qui si dice quanta scorta ha ---------- */
  const montata = () => { const A = ctx.__armeria; return A && ctx.ovunque && A.stanza === ctx.ovunque.scena ? A : null; };
  function prendiArma(k) { const nuova = !G1.armi.has(k); G1.armi.add(k); G1.scorte[k] = (G1.scorte[k] || 0) + (SCATOLA[k] || 0) * (nuova ? 1 : 2); annuncia(NOMI_CASA[k], 'spara stuzzicadenti, uno alla volta', nuova ? 'hai trovato' : '', 2200); ctx.ovunque && ctx.ovunque.rivedi(k); versa(); }
  /* una scatola di stuzzicadenti: sei colpi per la balestrina. Se non l'hai ancora trovata, restano da parte */
  function dammiColpi() { G1.scorte.balestra = (G1.scorte.balestra || 0) + SCATOLA.balestra; versa(); say(G1.armi.has('balestra') ? `+${SCATOLA.balestra} stuzzicadenti` : 'stuzzicadenti. serve qualcosa per lanciarli'); }
  function versa() { const A = montata(); if (!A) return; for (const k of G1.armi) if (SCATOLA[k] && G1.scorte[k]) { A.armi[k].scorta = (A.armi[k].scorta || 0) + G1.scorte[k]; G1.scorte[k] = 0; } A.arma && A.hud(); }
  /* il bambino ti ha preso: ti gira verso la sua faccia, apre la bocca, buio */
  function catturato(q) { if (presa || !inCasa || passaggio) return; presa = { q, t: 0, yaw: ctx.viaggio.st.yaw, pitch: ctx.viaggio.st.pitch }; G1.chi = 'ombra'; G1.vita = 0; segnaVita(); arm.ramp = null; arm.lancio = false; suono('capito', 1.6); suono('risata'); try { navigator.vibrate && navigator.vibrate([400]); } catch (e) { } }
  /* ti prende con due mani, ti solleva fino alla faccia, apre la bocca */
  function mangiami(t, dt, cam) {
    const P = presa, a = P.q.a, p = P.q.p, st = ctx.viaggio.st; P.t += dt; if (!P.da) { P.da = cam.position.clone(); a.dir = P.q.dir = Math.atan2(camL.x - CX - p.x, camL.z - p.z); } const su = THREE.MathUtils.smootherstep(P.t, .35, 1.75), den = THREE.MathUtils.smoothstep(P.t, 1.95, 2.45);
    a.vel = 0; a.china = P.t < .35 ? Math.min(1, P.t * 4) : 1 - su; a.apre = P.t < 1.1 ? .25 : 1; a.mastica = 1; a.guarda.set(0, .18 + .30 * (1 - su)); a.occhio = null; a.disegna(t, dt, p); const f = a.testa.localToWorld(V3(0, .055, .10)), q = a.testa.localToWorld(V3(0, .035, .52 - .37 * den));
    cam.position.lerpVectors(P.da, q, su); const dx = f.x - cam.position.x, dz = f.z - cam.position.z, yaw = Math.atan2(-dx, -dz), k = Math.min(1, dt * 9); st.yaw += Math.atan2(Math.sin(yaw - st.yaw), Math.cos(yaw - st.yaw)) * k + (Math.random() - .5) * .02; st.pitch += (Math.atan2(f.y - cam.position.y, Math.hypot(dx, dz) || .01) - st.pitch) * k + (Math.random() - .5) * .02; BR.visible = false;
    if (P.t > 1.95 && !P.morso) { P.morso = 1; suono('urlo', 1.6); } if (P.t > 2.5) { presa = null; suono('mastica', 1.5); quota = 0; aria = false; occhi = 1.6; cam.position.y = Y + 1.6; preso(); }
  }

  /* ---------- la tana in fondo: chiusa da una tela che brucia ---------- */
  const tanaSh = new THREE.Shape(); { const r = rng(77), P = []; for (let i = 0; i <= 26; i++) { const a = Math.PI * (1 - i / 26), y = Math.sin(a) * 1.02; P.push([Math.cos(a) * 1.04 * (1 + (r() - .5) * .09), .62 + y * (1 + (r() - .5) * .10)]); } tanaSh.moveTo(-1.0, 0); P.forEach(p => tanaSh.lineTo(...p)); tanaSh.lineTo(1.0, 0); tanaSh.lineTo(-1.0, 0); }
  const nero0 = new THREE.MeshBasicMaterial({ color: 0x000000 }), orloM = materia('legno', 0x8a6440), telaP = new THREE.MeshBasicMaterial({ map: telaT, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xb8b4a8 }), fondoM = new THREE.MeshBasicMaterial({ color: 0xffa860, transparent: true, opacity: 0, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), g2 = f.createRadialGradient(32, 46, 2, 32, 46, 40); g2.addColorStop(0, '#fff'); g2.addColorStop(.5, '#fff6'); g2.addColorStop(1, '#fff0'); f.fillStyle = g2; f.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
  /* senza ragni niente ragnatele: il buco e' tappato da uno straccio sfilacciato */
  const straccioT = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 256; const f = c.getContext('2d'), q = rng(44); for (let y = 6; y < 250; y += 3) { const a = 14 + q() * 26, b = 242 - q() * 26; f.strokeStyle = `rgba(${150 + q() * 60 | 0},${120 + q() * 40 | 0},${96 + q() * 40 | 0},${.45 + q() * .4})`; f.lineWidth = 1.6; f.beginPath(); f.moveTo(a, y); for (let x = a; x < b; x += 12) f.lineTo(x, y + Math.sin(x * .05 + y * .1) * 2 + q() * 1.4); f.stroke(); } for (let x = 20; x < 238; x += 4) { f.strokeStyle = `rgba(120,92,74,${.25 + q() * .4})`; f.beginPath(); f.moveTo(x, 4 + q() * 26); f.lineTo(x + q() * 4 - 2, 252 - q() * 36); f.stroke(); } f.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { f.beginPath(); f.ellipse(30 + q() * 196, 40 + q() * 190, 6 + q() * 20, 10 + q() * 26, q() * 3, 0, 7); f.fill(); } return c; })()); straccioT.colorSpace = THREE.SRGBColorSpace;
  function faiTana(gr, x, z, ry) {   // un buco rosicchiato nel battiscopa, coi bordi di legno vivo
    const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = ry; gr.add(t); const bu = new THREE.Mesh(new THREE.ShapeGeometry(tanaSh, 4), nero0); bu.position.set(0, .004, .30); t.add(bu);
    const sch = [], P = tanaSh.getPoints(4), r = rng(31); for (let i = 1; i < P.length - 1; i++) { const p = P[i], q = P[i + 1], l = p.distanceTo(q); if (l > .5 || p.y < .02) continue; const n = V3(p.x, p.y - .55, 0).normalize(), k = new THREE.ConeGeometry(.07 + r() * .05, .16 + r() * .22, 4).rotateX(Math.PI / 2 + .4 + r() * .7); k.lookAt(n.multiplyScalar(-1).setZ(.9)); sch.push(k.translate(p.x * 1.03, p.y * 1.02, .30)); }
    const o = new THREE.Mesh(mergeGeometries(sch), orloM); o.castShadow = true; t.add(o); return { t, bu };
  }
  /* arrivi all'uscita col cerino: la tela brucia e si passa. Se il buco e' finto, dietro c'e' il muro, e qualcuno */
  function apri() { if (!stanza || aperta) return; aperta = true; suono('brucia'); stanza.C.apri(true); O.rumore(6); annuncia('l\'uscita', 'passaci dentro', '', 1700); }
  function finto(b) { b.visto = 0.001; suono('brucia', .6); say(['dietro c\'è solo il muro. e qualcuno', 'non era questa', 'l\'aria non passa di qui'][Math.random() * 3 | 0]); setTimeout(() => { if (inCasa && !passaggio && !presa && stanza && stanza.finti.includes(b)) { O.imboscata(b.u.ax, b.u.az); trema = Math.max(trema, .4); } }, 650); }
  /* ---------- le due scatole di fiammiferi: un aiuto a scelta ---------- */
  const AIUTI = { ago: ['ago e filo', 'ricuce tutto', () => { G1.vita = G1.max; }], rocchetto: ['rocchetto', 'la vita si allunga', () => { G1.max = Math.min(160, G1.max + 20); G1.vita = Math.min(G1.max, G1.vita + 40); }], peperoncino: ['peperoncino', 'i colpi fanno più male', () => { G1.forza += .28; O.forza = G1.forza; }], ditale: ['ditale', 'para un colpo', () => { G1.scudo = true; }], zucchero: ['zolletta', 'corri di più', () => { G1.passo = Math.min(1.5, G1.passo + .16); }], stecchi: ['stuzzicadenti', 'dodici, per la balestrina', () => { dammiColpi(); dammiColpi(); }] };
  function scatola(nome, sotto, icona, colore) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 356; const f = c.getContext('2d'), r = rng(nome.length * 97 + 5); f.fillStyle = colore; f.fillRect(0, 0, 512, 356); f.strokeStyle = '#ecdcae'; f.lineWidth = 9; f.strokeRect(17, 17, 478, 322); f.lineWidth = 3; f.strokeRect(29, 29, 454, 298); f.fillStyle = '#ecdcae'; f.textAlign = 'center';
    f.font = '24px Georgia,serif'; f.fillText('· fiammiferi di casa ·', 256, 66); let s = 76; do { f.font = `bold ${s -= 4}px Georgia,serif`; } while (f.measureText(nome).width > 420); f.fillText(nome, 256, 262); f.font = '26px Georgia,serif'; f.fillText(sotto, 256, 306);
    f.save(); f.translate(256, 138); f.fillStyle = f.strokeStyle = '#17100c'; f.beginPath(); f.arc(0, 0, 58, 0, 7); f.fillStyle = '#ecdcae'; f.fill(); f.fillStyle = f.strokeStyle = '#1a0f0a'; f.lineWidth = 9; f.lineCap = 'round'; f.lineJoin = 'round'; icona(f); f.restore();
    for (let i = 0; i < 900; i++) { f.fillStyle = r() < .5 ? 'rgba(20,10,4,.16)' : 'rgba(255,240,210,.10)'; f.fillRect(r() * 512, r() * 356, 1 + r() * 9, 1 + r() * 2); } for (let i = 0; i < 12; i++) { f.fillStyle = `rgba(214,196,160,${.25 + r() * .4})`; torn(f, r, r() < .5 ? r() * 40 : 512 - r() * 40, r() * 356, 5 + r() * 20, 4 + r() * 18, .7, 14); f.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const fr = new THREE.MeshStandardMaterial({ map: t, roughness: .75, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .34 }), la = new THREE.MeshStandardMaterial({ color: 0x3a1c14, roughness: .95 }), ca = new THREE.MeshStandardMaterial({ color: 0xa8926a, roughness: .95 }), m = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.42, .52), [la, la, ca, ca, fr, fr]); m.castShadow = true; m.raycast = () => { }; return m;
  }
  const BOTT = f => { f.beginPath(); f.arc(0, 0, 32, 0, 7); f.stroke(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { f.beginPath(); f.arc(a * 10, b * 10, 4, 0, 7); f.fill(); } };
  function premi() {
    togliScatole(); const scelte = [];
    let aiuti = Object.keys(AIUTI).filter(k => !(k === 'ditale' && G1.scudo) && !(k === 'ago' && G1.vita > G1.max * .7) && !(k === 'rocchetto' && G1.max >= 160)); if (G1.vita < 35) aiuti = ['ago', 'rocchetto'].filter(k => aiuti.includes(k)); while (scelte.length < 2 && aiuti.length) scelte.push(aiuti.splice(Math.random() * aiuti.length | 0, 1)[0]);
    scelte.forEach((k, i) => { const a = AIUTI[k], m = scatola(a[0], a[1], BOTT, i ? '#27474a' : '#8c2016'); let x = 0, z = hd - 7; for (const [dx, dz] of [[1.7, 7], [1.7, 6.2], [2.3, 6.6], [2.6, 5.4], [3, 4.4], [1.6, 8.4], [3.4, 3.2]]) { x = dx * (i ? 1 : -1); z = hd - dz; if (percorso.libero(x, z, .8)) break; } m.position.set(x, 9, z); m.rotation.y = Math.atan2(camL.x - CX - x, camL.z - z) * .55 + (i ? -.12 : .12); stanza.C.g.add(m); scatole.push({ k, m, v: 0, x, z, t: -.9 - .35 * i }); });
  }
  function togliScatole() { for (const s of scatole) { s.m.parent && s.m.parent.remove(s.m); s.m.geometry.dispose(); s.m.material[4].map.dispose(); s.m.material.forEach(q => q.dispose()); } scatole = []; }
  function vinci(s) {
    const a = AIUTI[s.k]; suono('prendi'); EF.emetti(s.m.position, V3(0, .6, 0), 40, 3, [[.9, .8, .6], [.6, .15, .1], [1, .7, .3]], 1.6); togliScatole(); a[2](); segnaVita(); annuncia(a[0], a[1], '', 1900); if (!armato() && !arm.lancio) mano.gioca('raccoglie');
  }

  /* ---------- una stanza nuova ---------- */
  function prossima() { if (!ordine.length) { ordine = TIPI.slice(); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[ordine[i], ordine[j]] = [ordine[j], ordine[i]]; } let j = livello === 1 ? ordine.indexOf('camera') : ordine.findIndex(t => t !== precedente);[ordine[0], ordine[j]] = [ordine[j], ordine[0]]; } return precedente = ordine.shift(); }
  /* quanto e' difficile la stanza numero n: muri di cose, strada, buchi finti, briciole, aria, luce sotto la tela, buio */
  const difficile = n => ({ muri: Math.min(11, 2 + n), quanto: Math.min(.86, .52 + n * .07), finte: Math.min(5, n - 1), briciole: [1, 1, .6, .35, .2][n] || 0, portata: [99, 99, 30, 22, 17, 14, 12][n] || Math.max(7, 16 - n), svela: Math.max(0, 1.5 - n * .4), chiaro: Math.max(.42, .86 - n * .062) });
  /* i muri di cose: si aggiungono solo se nessun angolo della stanza resta chiuso fuori */
  function labirinto(S, n, largo, r) {
    const tutta = visita(liberoIn(S.col), partenza).coda.length; let messi = 0, area = tutta;
    for (let k = 0; k < 160 && messi < n; k++) {
      const giu = r() < .5, L = 4.5 + r() * (largo ? 3 : 6), x = Math.round((r() - .5) * 26), z = Math.round((r() - .5) * 28 - 1.5), T1 = 2, a = giu ? T1 / 2 : L / 2, b = giu ? L / 2 : T1 / 2, m = .15;
      if (Math.abs(x) + a > 15.2 || Math.abs(z) + b > 17.2 || (Math.abs(x) - a < 3.2 && z + b > 8.6)) continue;
      if (S.col.some(c => Math.abs(x - c.x) < a + c.w / 2 + m && Math.abs(z - c.z) < b + c.d / 2 + m)) continue;
      const qui = { x, z, w: a * 2, d: b * 2 }, dopo = visita(liberoIn([...S.col, qui]), partenza).coda.length, perso = area - dopo; if (perso > (L + 1.4) * (T1 + 1.4) * 4 + 14 || dopo < tutta * .5) continue;
      S.muretto(x, z, L, giu); area = dopo; messi++;
    }
    return messi;
  }
  function costruisci(tipo, n) {
    const D1 = difficile(n), aperto = n > 3;   // il bambino e il gatto hanno bisogno di spazio
    for (let giro = 0; ; giro++) try {
      const r = rng(1800 + Math.floor(Math.random() * 1e6)), S = FAB.stanza(tipo, r); labirinto(S, aperto ? Math.min(4, D1.muri) : D1.muri, aperto, r);
      const P = pianta(S.collisioni, { quanto: D1.quanto, finte: D1.finte, r, vieta: (x, z) => x < -14 && S.tende != null && Math.abs(z - S.tende) < 7.4 }), u = P.uscita; if (giro < 5 && P.finte.length < D1.finte) throw Error('pochi buchi');
      S.semina(P.libero, P.strada, D1.briciole); S.porta(u, D1.svela); S.buio(D1.chiaro);
      const buco = b => { const t = faiTana(S.g, b.x, b.z, b.ry), te = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), telaP.clone()); if (tolti) te.material.map = straccioT; te.position.set(0, .95, .36); t.t.add(te); const te2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), telaP.clone()); if (tolti) te2.material.map = straccioT; te2.position.set(.35, .7, .52); te2.rotation.set(.1, .15, 1.1); t.t.add(te2); te.raycast = te2.raycast = () => { }; return { ...t, u: b, tele: [te, te2], k: 0 }; };
      const t = buco(u), ind = faiTana(S.g, 0, hd, Math.PI), fo = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.7), fondoM.clone()); fo.position.set(0, .8, .305); fo.raycast = () => { }; t.t.add(fo); fo.material.opacity = D1.svela * .5;
      const finti = P.finte.map(b => { const f = buco(b), oc = [-1, 1].map(k => { const o = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2410, toneMapped: false })); o.position.set(k * .2, .62, .34); o.visible = false; o.raycast = () => { }; f.t.add(o); return o; }); return { ...f, occhi: oc, visto: 0 }; });
      return { C: S, tipo, n, D1, percorso: P, tana: t, indietro: ind, tele: t.tele, fondo: fo, finti, k: 0 };
    } catch (e) { if (giro > 12) throw e; }
  }
  const butta = S => { if (!S) return; casa.remove(S.C.g); S.C.g.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose(); }); };
  /* mentre il fanciullo parla: la prima stanza si costruisce e i materiali si preparano, cosi' si entra senza scatti */
  function prepara() {
    if (pronta || inCasa || !dialogo) return;
    if (!C3.g) { animali().then(ok => { if(ok && dialogo) prepara(); }); return; }
    pronta = costruisci('camera', 1); const s0 = [casa.visible, landa.visible, stanza && stanza.C.g.visible]; casa.add(pronta.C.g); casa.visible = true; landa.visible = false; pronta.C.anima(0, .016, { x: 0, y: 1.6, z: 14 }); if (stanza) stanza.C.g.visible = false;
    for (const p of C3.tutti) p.m.visible = true; inforna(); ctx.precompila && ctx.precompila(casa);   // solo la casa: prima si preparava tutto il museo, e lui restava muto per secondi
    for (const p of C3.tutti) p.m.visible = p.m.count > 0; casa.visible = s0[0]; landa.visible = s0[1];
  }
  const allUscita = () => Math.hypot(camL.x - CX - percorso.uscita.x, camL.z - percorso.uscita.z);
  function togliUscite() { [uscitaIt, uscitaB].forEach(it => { const i = ctx.interact.indexOf(it); if (i >= 0) ctx.interact.splice(i, 1); }); uscitaIt = uscitaB = null; }
  function nuovaStanza() {
    togliScatole(); togliUscite(); pulisciTele(); libera(); EF.pulisci(); livello++; const tipo = prossima(); if (stanza && stanza !== pronta) butta(stanza);
    if (pronta && pronta.tipo === tipo && pronta.n === livello) stanza = pronta; else { butta(pronta); stanza = costruisci(tipo, livello); casa.add(stanza.C.g); } pronta = null; inforna(); stanza.C.g.visible = true; percorso = stanza.percorso; aperta = false; arm.gom = arm.ramp = null; presa = null; invulne = 1.5; spinta.x = spinta.z = 0;
    colliderCasa = stanza.C.collisioni.map(c => ({ x: c.x + CX, z: c.z, w: c.w, d: c.d })); casa.updateMatrixWorld(true); QT.leggi(stanza.C.g); quota = vy = tonfoV = tonfoP = 0; aria = false; occhi = 1.6; arm.lancio = false; salibile = false; O.comincia(livello, percorso, stanza.C.g, [...stanza.C.tane, ...percorso.finte.map(b => [b.ax, b.az])], 0, hd - 2.5); OR.vesti(stanza.C, livello); nebbiaCasa(true);
    /* LE PROVVISTE: in ogni stanza. Una scatola di stuzzicadenti e' sempre sulla strada, il resto nei vicoli ciechi e IN ALTO,
       sui mobili: ci si arriva solo col rampino. La balestrina sta su un mobile della prima stanza; chi non la prende la ritrova per terra */
    { const V = percorso.vicoli(), st1 = percorso.strada.filter(([x, z]) => z < hd - 6), messi = [], libera = (x, z, m) => messi.every(q => Math.hypot(q[0] - x, q[1] - z) >= m), metti = (che, L, m = 5) => { for (let k = 0; k < 40 && L.length; k++) { const [x, z] = L[Math.random() * L.length | 0]; if (z > hd - 5 || !libera(x, z, m)) continue; O.lascia(che, x, z, true); messi.push([x, z]); return true; } return false; };
      const CI = QT.cime.filter(([x, , z]) => z < hd - 3), su = (che, y0, y1, vicinoA, m = 4) => { let b = null, bs = 1e9; for (let k = 0; k < 160 && CI.length; k++) { const c = CI[Math.random() * CI.length | 0]; if (c[1] < y0 || c[1] > y1 || !libera(c[0], c[2], m)) continue; const q = vicinoA ? Math.hypot(c[0] - vicinoA[0], c[2] - vicinoA[1]) + Math.random() * 2 : Math.random(); if (q < bs) { bs = q; b = c; } } if (!b) return false; O.lascia(che, b[0], b[2], true, b[1]); messi.push([b[0], b[2]]); return b; };
      if (!G1.armi.has('balestra')) { if (livello === 1 && su('balestra', 1.5, 8.5, [0, hd - 9])) setTimeout(() => attivo() && livello === 1 && say('qualcosa brilla in alto. mira al bordo e lancia il rampino'), 5200); else { const [x, z] = st1[Math.min(3, st1.length - 1)] || [0, 8]; O.lascia('balestra', x, z, true); messi.push([x, z]); } } metti('colpi', st1, 4);
      const altri = ['colpi', 'cura', ...(livello > 2 ? ['colpi'] : []), ...(livello > 4 ? ['cura'] : []), ...(G1.vita < 40 ? ['cura'] : [])]; altri.forEach((c, i) => (i % 2 === 1 && su(c, 1.4, 9)) || metti(c, V) || metti(c, st1, 3)); su('colpi', 2, 10); } if (livello > 1) premi();
    uscitaIt = { mesh: stanza.tana.bu, label: 'un buco nel muro', view: null, action: () => { if (allUscita() < 3.4 && quota < 1) { if (!aperta) apri(); else avanti(); } else say('avvicinati: se è l\'uscita, brucia'); } };
    uscitaB = { mesh: stanza.indietro.bu, label: 'la tana · torna dal fanciullo', view: null, action: () => { if (camL.z < hd - 3.2) return; if (armato()) say('prima riponi l\'arma'); else ritorno(); } }; ctx.interact.push(uscitaIt, uscitaB); segnaVita(); return stanza;
  }
  const velo = document.getElementById('velo'), OR = creaOrrore({ ctx, casa, hi, suono, say }); let transizione;
  function battito(fn) { clearTimeout(transizione); if (velo) { velo.style.transition = 'opacity .35s'; velo.style.opacity = '1'; } transizione = setTimeout(() => { fn(); if (velo) velo.style.opacity = '0'; setTimeout(() => { if (velo) velo.style.transition = ''; }, 400); }, 380); }
  const piazza = () => { ctx.viaggio.place([CX, Y + 1.6, hd - 2.5], 0, -0.02); daX = CX; daZ = hd - 2.5; mano.gioca('prende'); }, nebbiaCasa = si => { if (scene.fog) { scene.fog.color.set(0x000000); if (si) scene.fog.color.copy(OR.aria(livello)); scene.fog.density = si ? .017 + Math.min(.020, livello * .0024) : .0016; } };
  const arrivo0 = () => { const rec = +(localStorage.getItem(RECORD) || 0); return rec; };
  async function inizia() {
    if (inCasa || passaggio) return;
    passaggio = true;
    if (!C3.g) {
      const token=gen;
      annuncia('la casa','sto preparando le stanze…','',1800);
      const ok=await animali();
      if(token!==gen || !passaggio || !g.visible) { if(token===gen) passaggio=false; return; }
      if(!ok){ passaggio=false; dopoNo=0; annuncia('la casa','caricamento interrotto','parla ancora al fanciullo',3200); return; }
    }
    battito(() => { passaggio = false; livello = 0; ordine = []; G1 = nuovaPartita(); O.forza = 1; O.ragni = !tolti; partite++; inCasa = true; casa.visible = true; landa.visible = false; nebbiaCasa(true); nuovaStanza(); piazza(); hud.style.display = 'block'; armi(true); ctx.ovunque && ctx.ovunque.rivedi(); annuncia(NOMI[stanza.tipo], 'trova l\'uscita', 'sei alto un dito', 2900); });
  }
  function avanti() {
    if (!inCasa || passaggio || arm.trap || !aperta) return; passaggio = true; suono('tonfo', .4);
    battito(() => { const s = nuovaStanza(); piazza(); if (livello >= 5) setTimeout(() => sblocca('occhio'), 2600); annuncia(NOMI[s.tipo], livello === 4 ? 'qualcuno ti ha seguito' : 'trova l\'uscita', `stanza ${livello}`, 2300); passaggio = false; });
  }
  function chiudi() { inCasa = false; casa.visible = false; landa.visible = true; O.pulisci(); togliScatole(); armi(false); togliUscite(); hud.style.display = 'none'; OR.zitto(); presa = null; quota = 0; aria = false; occhi = 1.6; ctx.camera.position.y = Y + 1.6; nebbiaCasa(false); ctx.ovunque && ctx.ovunque.rivedi(); segnaConto(); }
  // tornare indietro: dalla tana alle spalle si torna dal fanciullo (il record resta)
  function ritorno() {
    if (!inCasa || passaggio) return; passaggio = true; const fatte = livello - 1, rec = arrivo0(); if (fatte > rec) try { localStorage.setItem(RECORD, String(fatte)); } catch (e) { }
    esito = { chi: '', arrivo: fatte, nuovo: fatte > rec, ucciso: G1.uccisi, tornato: true, vita: G1.vita }; battito(() => { chiudi(); ctx.viaggio.place(nB.view.pos, 0, -0.1); dopoNo = 4; passaggio = false; });
  }
  // il nero col glitch: quando ti prendono non c'è scritto niente
  const nero = document.createElement('div'); nero.style.cssText = 'position:fixed;inset:0;z-index:40;background:#000;display:none;pointer-events:none;transition:opacity .7s';
  const gc = document.createElement('canvas'); gc.width = 160; gc.height = 90; gc.style.cssText = 'width:100%;height:100%;display:block;image-rendering:pixelated'; nero.appendChild(gc); document.body.appendChild(nero);
  let glitchT = null;
  function glitch(ms, meta, poi) {
    clearInterval(glitchT); nero.style.transition = 'none'; nero.style.opacity = '1'; nero.style.display = 'block';
    const f = gc.getContext('2d'), t0 = performance.now(); let fatto = false;
    glitchT = setInterval(() => {
      const k = (performance.now() - t0) / ms;
      f.fillStyle = '#000'; f.fillRect(0, 0, 160, 90);
      // a scatti: bande che strappano lo schermo, sempre meno
      const n = k < 0.25 ? 11 : k < 0.6 ? 5 : 2;
      for (let i = 0; i < n; i++) { const y = Math.random() * 90 | 0, h = 1 + (Math.random() * (k < 0.25 ? 9 : 3) | 0), c = Math.random(); f.fillStyle = c < 0.06 ? 'rgba(200,0,30,.55)' : c < 0.1 ? 'rgba(0,200,190,.35)' : `rgba(255,255,255,${0.04 + Math.random() * (k < 0.25 ? 0.32 : 0.14)})`; f.fillRect(Math.random() * 60 - 30, y, 40 + Math.random() * 150, h); }
      if (k < 0.3 && Math.random() < 0.5) { const img = f.getImageData(0, 0, 160, 90), d = img.data; for (let j = 0; j < d.length; j += 4 * (2 + (Math.random() * 6 | 0))) { const v = Math.random() * 90; d[j] += v * 0.6; d[j + 1] += v * 0.6; d[j + 2] += v * 0.6; } f.putImageData(img, 0, 0); }
      if (!fatto && k >= 0.5) { fatto = true; meta && meta(); }
      if (k >= 1) { clearInterval(glitchT); f.fillStyle = '#000'; f.fillRect(0, 0, 160, 90); nero.style.transition = 'opacity .7s'; nero.style.opacity = '0'; setTimeout(() => { nero.style.display = 'none'; }, 750); poi && poi(); }
    }, 45);
  }
  function preso() {
    if (!inCasa || passaggio) return; passaggio = true; const fatte = livello, rec = arrivo0(); if (fatte > rec) try { localStorage.setItem(RECORD, String(fatte)); } catch (e) { }
    esito = { chi: G1.chi, arrivo: fatte, nuovo: fatte > rec, ucciso: G1.uccisi, tornato: false, vita: 0 }; try { navigator.vibrate && navigator.vibrate([60, 40, 60, 40, 220]); } catch (e) { } hud.style.display = 'none';
    glitch(1700, () => { chiudi(); passaggio = false; dopoNo = 5; ctx.viaggio.place(nB.view.pos, 0, -0.1); }, () => setTimeout(() => parla(true), 500));
  }

  const entry = view(at(.15, 1.6, 2.1), at(.12, 1.44, BZ));   // esci dall'ascensore: lui è lì in mezzo
  const boundsLanda = { x0: -RX + 0.4, x1: RX - 0.4, z0: -RZ + 0.45, z1: RZ - 0.45 }, boundsCasa = { x0: CX - hw + 0.5, x1: CX + hw - 0.5, z0: -hd + 0.5, z1: hd - 0.5 };
  const collLanda = RV.scontri;
  let nebbia = null, lista = [];
  window.__stanze = { O, QT, mano, get quota() { return quota; }, set quota(k) { quota = k; occhi = k + 1.6; }, get aria() { return aria; }, get salibile() { return salibile; }, mirino, get G() { return G1; }, get stanza() { return stanza; }, get percorso() { return percorso?.strada; }, get camera() { return precedente; }, get livello() { return livello; }, get inCasa() { return inCasa; }, get aperta() { return aperta; }, get arm() { return arm; }, get tele() { return tele.length; }, get scatole() { return scatole; }, frasi: FR, parla: m => { chiudiDialogo(); parla(m); }, esito: e => { Object.assign(esito, e); }, muori: () => preso(), fendente, lanciaRampino, lanciaGomitolo, get tolti() { return tolti; }, ragni(si) { tolti = !si; O.ragni = si; FR.senza = !si; }, OR, avanza(sec) { for (let i = 0; i < sec * 25; i++) obj.update(tempoG + .04, .04, ctx.camera); }, inizia, apri, difficile, get pianta() { return percorso; }, get finti() { return stanza ? stanza.finti : []; }, vento: () => ariaV, avanti, salta: () => { aperta = true; avanti(); }, camL };
  /* per le armi (ovunque.js): chi si puo' colpire. Al fanciullo si puo' sparare, e non si fa niente */
  const ombraB = [[1.10, .20], [.62, .30]].map(([y, r]) => ({ r, dove: p => { if (inCasa) return false; g.localToWorld(p.set(BX, y, BZ)); return true; }, colpito(p, d) { sfuma(p, d); risposta(); } }));
  let fumoT = 0; function sfuma(p, d) { RV.colpo.value = 1; if (tempoG - fumoT < .05) return; fumoT = tempoG; EF2.emetti(p, V3(d.x * .4, .8, d.z * .4), 14, 1.3, [[.02, .01, .02], [.06, .04, .06], [.10, .02, .02]], 1.4); }
  let rispT = -9; function risposta() { if (tempoG - rispT < 1.1 || dlg._scelte) return; rispT = tempoG; const A = ctx.__armeria; dialogo = true; const id = scrivi(FR.sparo(A && A.arma), []); setTimeout(() => { if (id === gen) { chiudiDialogo(); dopoNo = Math.max(dopoNo, 4); } }, 3400); }
  const S_anima = (t, dt) => { if (!stanza) return; stanza.C.anima(t, dt, { x: camL.x - CX, y: camL.y, z: camL.z }); O.aggiorna(t, .0001, 999, camL.y, 999, null); };
  let passoT = 0, prX = 0, prZ = 0;
  /* le braccia: cosa stanno facendo i piedi, dove guardi, che cosa tieni. Con la balestrina in mano le mani stanno dove si stringe lei */
  const faro = { D: null, S: null }, ricS = mano.posa({ p: [0, 0, 0], a: [0, 0, -1], f: [-1, 0, 0], m: 'pizzico' }), tieni = { p: V3(), a: V3(), f: V3() }, SM = THREE.MathUtils.smoothstep;
  function suBalestra(A) {
    const mod = A.modelli.balestra, u = mod.userData.mia.userData, vm = mod.parent, k = u.k; vm.updateMatrix(); mod.updateMatrix(); faro.D = mano.suArma('D', vm, mod, u.presaD, 'grilletto'); const o = faro.S = mano.suArma('S', vm, mod, u.presaS, 'sotto'); if (k < 0) return faro;
    // la ricarica: la sinistra tira l'elastico, scende a prendere uno stecchino, lo infila, torna sotto
    const tir = SM(k, 0, .10) * (1 - SM(k, .38, .46)), inf = SM(k, .52, .60) * (1 - SM(k, .82, .90)), tasca = SM(k, .38, .47) * (1 - SM(k, .50, .58)), i = 1 - SM(k, .60, .80), w = Math.max(tir, inf);
    if (w > 0) { tieni.p.set(-.014 * tir - .024 * i * inf, .030 + .050 * i * inf, tir > inf ? u.nodoZ : .035 - .15 * i); tieni.a.set(.10, .90, -.42); tieni.f.set(.72, .34, -.60); mano.suArma('S', vm, mod, tieni, 'pizzico', ricS); o.p.lerp(ricS.p, w); o.a.lerp(ricS.a, w).normalize(); o.f.lerp(ricS.f, w).normalize(); for (let j = 0; j < 21; j++) o.d[j] += (ricS.d[j] - o.d[j]) * w; }
    if (tasca > 0) { o.p.y -= .34 * tasca; o.p.z += .10 * tasca; o.p.x += .04 * tasca; } return faro;
  }
  function braccia(t, dt) {
    const A = ctx.__armeria, ar = !!(armato() && A && A.arma === 'balestra' && A.modelli && A.modelli.balestra.userData.mia), st = ctx.viaggio.st; if (!g.visible || presa || !inCasa && !ar) { BR.visible = false; return; }
    BR.visible = true; SPA.visible = !ar; const m = mano.L.S.mossa && mano.L.S.nome; RA.visible = !pallaM.visible && !(m === 'gomitolo' && mano.L.S.t < .46 && mano.L.S.t > .09) && (!ar || !!arm.ramp || m === 'lancia'); RA.amo.visible = !arm.ramp && m !== 'sale';
    mano.aggiorna(dt, t, { vel: inCasa ? veloce : 0, yaw: st.yaw, pitch: st.pitch, armato: ar, arma: ar ? suBalestra(A) : null, aria: aria || !!(arm.ramp && arm.ramp.stato === 'vola'), paura: bambinoVicino, preso: !!arm.trap });
  }
  const obj = {
    get giro() { return inCasa ? livello : 0; }, prede: () => [], volanti() { lista.length = 0; if (inCasa) { O.volanti(lista); for (const w of tele) if (!w.morta) lista.push(w.preda ||= { r: .55, dove: p => { g.localToWorld(p.copy(w.m.position)); return !w.morta; }, spezza() { w.morta = true; w.k = 0; suono('taglio'); } }); } else lista.push(...ombraB); return lista; },
    arsenale: k => G1.armi.has(k), disarmato() { say(inCasa ? 'non hai ancora trovato niente che spara' : 'le tue armi qui non ci sono. là dentro si usa quello che si trova'); },
    /* le braccia si mettono dopo l'arma (ovunque.js la muove per ultima): cosi' le mani non restano indietro di un fotogramma */
    dopoArmi(t, dt) { braccia(t, Math.min(dt, .05)); },
    /* ovunque.js ha rimesso a posto le armi: qui dentro i colpi si contano, di la' no */
    scorte(k, a, nuova) { if (!inCasa) { delete a.scorta; if (a.max) a.colpi = a.max; } else if (SCATOLA[k] && a.scorta == null) a.scorta = 0; }, versa, pelleArmi: (si, lente, A) => { const k = pelle.metti(lente, A, si); inforna(); return k; },
    Y, group: g, interact, nodes, entry, benvenuto: 'il fanciullo',
    spavento() { if (inCasa) O.rumore(); },
    get ambiente() { return inCasa ? 'casa' : 'stanza'; },
    get suono() { if (!inCasa) return { vicino: Math.max(0, 1 - Math.hypot(camL.x - BX, camL.z - BZ) / 7) }; const a = O.ascolta(); if (arm.trap) a.tensione = Math.max(.8, a.tensione); return a; },
    get bounds() { return inCasa ? boundsCasa : boundsLanda; }, get colliders() { return !inCasa ? collLanda : inAlto() || arm.ramp && arm.ramp.stato === 'vola' ? [] : colliderCasa; },
    attiva(si) {
      if (si) { if (scene.fog) { nebbia = { c: scene.fog.color.getHex(), d: scene.fog.density }; nebbiaCasa(false); } }
      else { clearTimeout(transizione); passaggio = false; chiudiDialogo(); clearInterval(glitchT); nero.style.display = 'none'; if (inCasa) { inCasa = false; casa.visible = false; landa.visible = true; O.pulisci(); togliScatole(); togliUscite(); OR.zitto(); presa = null; } hud.style.display = 'none'; armi(false); if (nebbia && scene.fog) { scene.fog.color.setHex(nebbia.c); scene.fog.density = nebbia.d; } }
    },
    update(t, dt, cam) {
      if (!g.visible) return; dt = Math.min(dt, .05); tempoG = t; if (cam) { camL.copy(cam.position); g.worldToLocal(camL); }
      if (!inCasa) {
        // il fanciullo sta chino sul coniglio; se ti avvicini alza la testa. Se gli spari sfuma e si ricompone
        EF2.update(dt); RV.anima(t, dt, camL, !!dialogo || Math.hypot(camL.x - BX, camL.z - BZ) < 4.2);
        if (dopoNo > 0) dopoNo -= dt; const vicino = Math.hypot(camL.x - BX, camL.z - BZ); if (!dialogo && dopoNo <= 0 && vicino < 3.6) parla(); if (dialogo && vicino > 7) chiudiDialogo(); return;
      }
      if (dialogo || dlg.style.display !== 'none') chiudiDialogo();
      if (presa) { S_anima(t, dt); mangiami(t, dt, cam); return; } if (cam && !passaggio && !(arm.ramp && arm.ramp.stato === 'vola')) piedi(dt, cam); muoviRampino(dt, cam); muoviGomitolo(dt);
      const lx = camL.x - CX, lz = camL.z, S = stanza; invulne = Math.max(0, invulne - dt); S.C.anima(t, dt, { x: lx, y: camL.y, z: lz }); { const B = O.bambino, k = B ? Math.max(0, 1 - Math.hypot(B.p.x - lx, B.p.z - lz) / 26) : 0; vicinoOmbra += (k - vicinoOmbra) * Math.min(1, dt * 2); OR.anima(t, dt, vicinoOmbra, S.D1.chiaro); if (B && B.a.vel > .5 && (passoT -= dt * B.a.vel) < 0) { passoT = B.a.falcata; suono('passo', .25 + k); trema = Math.max(trema, k * .34); } }
      O.quota = aria ? Math.max(0, camL.y - 1.6) : quota; if (!passaggio) O.aggiorna(t, dt, lx, camL.y, lz, ctx.camera); else O.aggiorna(t, Math.min(dt, .001), lx, camL.y, lz, ctx.camera);
      // l'uscita: arrivi li' davanti, la tela brucia dal centro. I buchi finti: la tela si strappa, due occhi
      const vicinoA = u => Math.hypot(lx - u.ax, lz - u.az) < 1.9; if (!aperta && !passaggio && quota < 1.4 && vicinoA(percorso.uscita)) apri();
      const brucia = (o, k, giu) => o.tele.forEach((m, i) => { const q = Math.min(1, k * 1.3 - i * .2); m.material.color.setRGB(1.2 + q, .8 - q * .5, .5 - q * .45); m.material.opacity = Math.max(0, 1 - q * q); m.scale.setScalar(1 + Math.max(0, q) * .25); m.position.y -= dt * q * giu; });
      if (aperta && S.k < 1) { S.k = Math.min(1, S.k + dt * 1.1); brucia(S, S.k, .4); S.fondo.material.opacity = Math.max(S.fondo.material.opacity, S.k * .85); }
      for (const b of S.finti) { if (!b.visto) { if (!passaggio && quota < 1.4 && vicinoA(b.u)) finto(b); continue; } if (b.visto < 1) { b.visto = Math.min(1, b.visto + dt * .9); brucia(b, b.visto, .9); b.occhi.forEach(o => { o.visible = b.visto > .25 && b.visto < .8; o.scale.y = b.visto < .35 ? .2 : 1; }); } }
      // le scatole cadono e aspettano; se ne prende una sola
      for (const s of scatole) { s.t += dt; if (s.t < 0) continue; const y = s.m.position.y; if (y > .71 || s.v > .4) { s.v -= 16 * dt; s.m.position.y += s.v * dt; if (s.m.position.y < .71) { s.m.position.y = .71; if (s.v < -2) { s.v *= -.3; suono('tonfo', .5); EF.emetti(s.m.position, V3(0, -.2, 0), 14, 2, [[.5, .46, .4]], 1.6); } else s.v = 0; } } s.m.rotation.z = Math.sin(t * 1.6 + s.x) * .02; if (s.t > .8 && quota < 1 && Math.hypot(lx - s.x, lz - s.z) < 1.55) { vinci(s); break; } }
      // la tana aperta si attraversa camminandoci dentro (quella alle spalle no: ci si finirebbe spinti)
      if (presa) return; if (!passaggio && !arm.trap && !arm.ramp) { if (aperta && quota < .6 && !aria && S.k > .55 && allUscita() < 1.5) { avanti(); return; } }
      // chi ti spinge, la terra che trema, lo zucchero
      const px = lx, pz = lz; if (cam) { const zu = G1.passo - 1, vx = zu && veloce > .3 ? cam.position.x - prX : 0, vz = zu && veloce > .3 ? cam.position.z - prZ : 0, tr = Math.hypot(vx, vz) < .4, passa = (x, z) => inAlto() ? QT.libero(x, z, quota, .24) : percorso.libero(x, z, .4), mx = spinta.x * dt + (tr ? vx * zu / (1 + zu) : 0), mz = spinta.z * dt + (tr ? vz * zu / (1 + zu) : 0); if (Math.abs(mx) + Math.abs(mz) > 1e-5) { if (passa(px + mx, pz)) { cam.position.x += mx; daX += mx; } if (passa(px, pz + mz)) { cam.position.z += mz; daZ += mz; } } prX = cam.position.x; prZ = cam.position.z; const k = Math.max(0, 1 - dt * 5); spinta.x *= k; spinta.z *= k; if (trema > .01) { ctx.viaggio.st.pitch += (Math.random() - .5) * trema * .03; ctx.viaggio.st.yaw += (Math.random() - .5) * trema * .024; trema = Math.max(0, trema - dt * 2.6); } }
      if (arm.trap) { arm.trap.t -= dt; cam.position.x = arm.trap.x; cam.position.z = arm.trap.z; addosso.style.transform = `translate(${(Math.random() - 0.5) * 14}px,${(Math.random() - 0.5) * 14}px) rotate(${Math.sin(t * 9) * 2}deg)`; addosso.style.opacity = String(0.4 + 0.45 * Math.min(1, arm.trap.t / 0.6)); if (arm.trap.t <= 0) libera(); }
      const ar = armato(); arm.spadaCd = Math.max(0, arm.spadaCd - dt); { const B = O.bambino; bambinoVicino = B ? Math.max(0, 1 - Math.hypot(B.p.x - lx, B.p.z - lz) / (B.stato === 'insegue' ? 16 : 9)) : 0; }
      // il puntino in mezzo: si accende quando il rampino ti porterebbe su
      if ((mirT -= dt) < 0) { mirT = .24; const m = !arm.ramp && !arm.lancio && !arm.trap && !passaggio ? mirino() : null; salibile = !!(m && m.su && m.su.y > quota + .5); mira$.classList.toggle('su', salibile); mira$.style.opacity = ar ? 0 : 1; }
      // ---- le tele in volo: si tagliano quando il cerchio e' verde, o si sparano ----
      let vicina = 99; for (let i = tele.length - 1; i >= 0; i--) {
        const w = tele[i], via = () => { g.remove(w.m); w.m.material.dispose(); w.m.geometry.dispose(); tele.splice(i, 1); }; if (w.morta) { w.k += dt / 0.35; w.m.scale.x *= 1 + dt * 3; w.m.scale.y *= 1 - dt * 2.5; w.m.rotation.z += dt * 8; w.m.material.opacity = Math.max(0, 1 - w.k); w.m.position.y -= dt * 1.5; if (w.k >= 1) via(); continue; }
        const v = V3(camL.x, camL.y - 0.08, camL.z).sub(w.m.position), d = v.length(); if (d < 0.25) { via(); intrappola(); continue; } const p2 = Math.min(d, w.v * dt); w.m.position.addScaledVector(v.normalize(), p2); w.fatto += p2; if (w.m.position.y < 1.95 && !percorso.libero(w.m.position.x - CX, w.m.position.z, .03)) { w.morta = true; continue; } w.m.lookAt(ctx.camera.position); w.m.rotateZ(w.giro * t); w.m.scale.setScalar(0.25 + Math.min(1, w.fatto / 3.5) * 0.85); vicina = Math.min(vicina, d);
      }
      if (vicina < 10 && !arm.trap && !ar) { const ora = vicina > 0.2 && vicina < 2.7, dim = 46 + Math.max(0, vicina - 2.7) * 34; anello.style.display = 'block'; anello.style.width = anello.style.height = dim + 'px'; anello.style.margin = `${-dim / 2}px 0 0 ${-dim / 2}px`; anello.style.borderColor = ora ? 'rgba(110,255,150,.95)' : 'rgba(239,232,214,.7)'; } else anello.style.display = 'none';
      ronzio(O.ascolta().ronzio, t);
      // l'aria: la fiamma si piega verso l'uscita, e il vento viene da quella parte
      ariaV += ((passaggio ? 0 : filo) - ariaV) * Math.min(1, dt * 3); vento(ariaV * ariaV, -Math.sin(ariaA)); { const tr = Math.sin(t * 13) * .5 + Math.sin(t * 29) * .5, pi = -Math.sin(ariaA) * 58 * ariaV + tr * (2 + 5 * ariaV); ceF.setAttribute('transform', `translate(20 34) skewX(${(-pi * .72).toFixed(1)}) scale(${(1 - .12 * ariaV + tr * .03).toFixed(3)} ${(1 + .32 * ariaV * Math.cos(ariaA) + tr * .05).toFixed(3)}) translate(-20 -34)`); }
      // ---- quello che si legge ----
      if ((hudT -= dt) < 0) {
        hudT = .12; if (!telefono) { const q = `<span class="${ar ? 'no' : ''}"><kbd>clic</kbd>${ar ? 'spara' : 'stuzzicadenti'}</span><span class="${arm.rampCd > 0 ? 'no' : ''}"><kbd>${ar ? 'F' : 'destro'}</kbd>${salibile ? '<b style="color:#ffd890">sali</b>' : 'rampino'}</span><span class="${arm.gom ? 'no' : ''}"><kbd>G</kbd>gomitolo</span>`.replace('class="no"><kbd>clic</kbd>spara', 'class=""><kbd>clic</kbd>spara'); if (roF._t !== q) roF.innerHTML = roF._t = q; } 
        const [vx, vz] = percorso.direzione(lx, lz), an = Math.atan2(-(vx - lx), -(vz - lz)) - ctx.viaggio.st.yaw, m = percorso.mancano(lx, lz), P1 = S.D1.portata; filo = m < P1 ? Math.max(.25, Math.min(1, 1.25 - m / Math.min(P1, 34))) : 0; ariaA = an;
        const B2 = O.bambino; let s; if (B2 && B2.stato === 'insegue') s = B2.a.china > .5 ? '<b style="color:#ff5a44">ti guarda. resta sotto</b>' : '<b style="color:#ff5a44">ti ha visto. corri, o vai sotto un mobile</b>'; else if (B2 && B2.stato === 'mangia' && vicinoOmbra > .3) s = 'sta mangiando'; else if (arm.trap) s = `<b>la tela</b> · ancora ${arm.trap.t.toFixed(1)}`; else if (aperta) s = `stanza ${livello} · <b>l'uscita è qui</b>`; else { const co = Math.cos(an), si = Math.sin(an); s = `stanza ${livello} · ` + (!filo ? 'l\'aria è ferma, cerca' : co > .82 ? 'l\'aria tira <b>avanti</b>' : co < -.6 ? 'l\'aria tira <b>indietro</b>' : si > 0 ? 'l\'aria tira <b>a sinistra</b>' : 'l\'aria tira <b>a destra</b>'); } if (stF._t !== s) { stF._t = s; stF.innerHTML = s; }
      }
    }
  };
  inforna(); window.__stanze.obj = obj; return obj;
}
