/* =========================================================
   GIOCO 2 — IL FANCIULLO (bottone 2 dell'ascensore).
   Un cartone animato del 1963, in tre dimensioni. Si entra, e tutto e'
   disegnato: contorni a penna che tremano, colori stampati storti,
   mobili con le gambe sottili (kaoss3d/cartone/tratto.js e' la mano).

   LA SOGLIA (x = 0) cartone/soglia.js: la camera rotta sul mare. Lui e'
   li' col coniglio, e ti chiede se vuoi giocare.

   LA CASA (x = CX): SI GIOCA A NASCONDINO.
   Diventi alto un dito. Lui sta davanti alla TANA, girato verso il muro, e
   CONTA. Tu cerchi i CONIGLI BIANCHI che ha nascosto; ti seguono in fila.
   Quando li hai tutti si corre alla tana: TANA LIBERA TUTTI, e si va
   nella stanza dopo. Se ti vede ti insegue, se ti prende ti mangia: hai
   tre vite. In alto c'e' un occhio: piu' e' aperto, piu' ti sta vedendo.
   Lui (lui.js, mente.js) corre, gattona sotto i tavoli, salta sui mobili,
   sfonda quello che ha davanti. Sotto quelli bassi infila il braccio: la
   mano si schiva, o si punge. Chi corre fa rumore, e chi rompe un vaso di piu'.
   Vasi, libri, sedie, giocattoli sono cose vere (cose.js): si urtano.
   In mano: lo STUZZICADENTI (chi pungi si schiaccia), il RAMPINO (sali sui
   mobili, o tiri a te un coniglio), il BUCO PORTATILE (lo butti per terra:
   ci casca lui, o ci caschi tu e piovi dal soffitto da un'altra parte).
   Ogni stanza e' un corto col suo titolo. Ogni quattro e' tutta nera,
   disegnata col gesso. Il record resta salvato.
   Le versioni di prima: cestino/fanciullo-*.
   ========================================================= */
import * as THREE from 'three';
import { sblocca } from './arsenale.js?v=1';
import { creaMani } from './stanze/braccia.js?v=4';
import { inchiostroP } from './stanze/nero.js?v=2';
import { creaLuce, creaInchiostro, creaOmbra } from './cartone/tratto.js?v=2';
import { creaSoglia, RX, RZ, BX, BZ, CAX, CAZ } from './cartone/soglia.js?v=2';
import { creaCasa, TIPI, PARTENZA } from './cartone/casa.js?v=2';
import { LX, LZ, ALTO, TU, GRADINO, PANCIA } from './cartone/fisica.js?v=2';
import { creaFascio, creaEssere, creaSguardi, pezzo, cl, verso, NERO, CREMA, ROSSO } from './cartone/gente.js?v=2';
import { creaLui } from './cartone/lui.js?v=1';
import { creaMente } from './cartone/mente.js?v=1';
import { creaCartelli } from './cartone/cartelli.js?v=2';
import { creaBanda } from './cartone/banda.js?v=2';
import { creaFrasi, NUMERI, GRIDA } from './cartone/frasi.js?v=2';

export const Y = -280;
const CX = 600, RECORD = 'liminal/stanze-record', { PI, sin, cos, min, max, abs, hypot, atan2, random, floor } = Math;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), caso1 = L => L[random() * L.length | 0], calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* quanto e' difficile la stanza n */
export const difficile = n => ({ ...dura(n), ...(n === 1 ? { passo: 2.0, corsa: 4.0, vista: 12, pronto: .5, fiuto: .08, sfonda: 0, bestia: 0, carica: .78, manina: 1.9 } : {}) });   // la prima stanza e' per imparare
const dura = n => ({
  conigli: [0, 1, 2, 2, 3, 3, 3, 4][n] || 4, conta: max(5, 11 - n), ritmo: max(.52, .92 - n * .05), bara: n > 2 ? min(.6, .15 + n * .07) : 0,
  passo: min(4.2, 2.2 + n * .24), corsa: min(6.1, 3.8 + n * .21), vista: min(26, 13 + n * 1.5), pronto: min(1.8, .46 + n * .11), fiuto: min(.60, .10 + n * .06), guardia: min(.40, .06 + n * .05),
  sfonda: n < 2 ? 0 : 1, salta: min(.8, .15 + n * .1), bestia: n < 3 ? 0 : min(.6, .15 + n * .06), carica: max(.42, .80 - n * .034), manina: min(4.6, 2.0 + n * .28), tavolo: min(.7, .1 + n * .1),   // rompe, salta quando non ti ha visto, insegue a quattro zampe, quanto ci mette ad alzare il braccio, quanto corre la mano sotto i mobili, se il tavolo cede
  bestie: [[], ['topo'], ['blatta', 'mosca'], ['ragno', 'topo', 'blatta'], ['ragno', 'ragno', 'mosca'], ['topo', 'blatta', 'ragno']][n] || ['topo', 'ragno', 'ragno', 'blatta', 'mosca', ...(n > 7 ? ['blatta', 'topo'] : [])]
});
const SOTTOTITOLI = { 1: 'in cui si conta fino a dieci', 2: 'in cui qualcuno corre lungo i muri', 3: 'in cui qualcosa pende dal soffitto', 4: 'in cui si è spenta la luce', 5: 'in cui qualcuno gattona' }, ALTRI = ['in cui i quadri guardano', 'in cui lui salta dei numeri', 'in cui nessuno apre la porta', 'in cui si sente contare', 'in cui la mamma non torna', 'in cui le orecchie sono di meno', 'in cui è sempre la stessa notte', 'in cui qualcuno bara'];

export async function buildGioco1(scene, ctx) {
  const { view, say } = ctx, tick = () => new Promise(r => setTimeout(r, 0)), g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const interact = [], nodes = [], at = (x, y, z) => [x, Y + y, z], telefono = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
  const luce = creaLuce(), PENNA = creaInchiostro(), OMBRA = creaOmbra(luce), CA = creaCartelli(telefono), BA = creaBanda(ctx), FR = creaFrasi(); await tick();

  /* ===================== LA SOGLIA ===================== */
  const SO = creaSoglia(luce), landa = SO.g; g.add(landa); await tick(); SO.segnaConto(record());
  function record() { try { return +(localStorage.getItem(RECORD) || 0); } catch (e) { return 0; } }
  const nB = { id: 'bambino', label: 'il bambino', view: view(at(BX + .55, 1.45, BZ + 2.0), at(BX + .12, .92, BZ)) }, nAsc = { id: 'ascensore', label: 'l\'ascensore', view: view(at(0, 1.6, RZ - 1.4), at(0, 1.2, RZ)) }; nodes.push(nB, nAsc);
  const torna = () => { chiudiDialogo(); ctx.esciDalGioco ? ctx.esciDalGioco('lift') : ctx.entra && ctx.entra('lift'); };
  interact.push({ mesh: SO.tocca.porta, label: 'l\'ascensore · torna su', view: nAsc.view, porta: true, action: torna }, { mesh: SO.tocca.lui, label: 'il fanciullo', view: nB.view, action: () => parla() }, { mesh: SO.tocca.casa, label: 'la casa di bambola', view: view(at(CAX - .85, 1.35, CAZ + 1.75), at(CAX, .80, CAZ)), action: () => dialogo ? 0 : parla() });

  /* ---------- il dialogo ---------- */
  const dlg = document.createElement('div'); dlg.id = 'bambino-dlg'; dlg.innerHTML = `<style>
    #bambino-dlg{box-sizing:border-box;position:fixed;left:50%;bottom:max(64px,env(safe-area-inset-bottom));transform:translateX(-50%) rotate(-.5deg);z-index:60;width:min(640px,92vw);padding:18px 26px 20px;background:#0b080c;color:#f1e4c6;font:clamp(21px,2.500vw,29px)/1.18 Boogaloo,Impact,sans-serif;display:none;clip-path:polygon(.800% 5%,99.400% 0,98.700% 96%,0 100%)}
    #bambino-dlg .t{min-height:1.2em}#bambino-dlg .s{margin-top:14px;display:flex;gap:14px}#bambino-dlg .s:empty{display:none}
    #bambino-dlg button{font:inherit;color:#0b080c;background:#f1e4c6;border:0;padding:5px 30px 8px;cursor:pointer;touch-action:manipulation;clip-path:polygon(4% 6%,98% 0,100% 90%,0 100%)}#bambino-dlg button:hover,#bambino-dlg button:focus-visible{background:#d2261a;color:#f1e4c6;outline:0}
    @media(max-height:500px){#bambino-dlg{bottom:8px;padding:9px 18px 11px}}</style><div class="t"></div><div class="s"></div>`; document.body.appendChild(dlg);
  const tEl = dlg.querySelector('.t'), sEl = dlg.querySelector('.s'); let dialogo = null, dopoNo = 0, gen = 0, muove = false;
  function scrivi(testo, scelte, poi) {
    { const c = document.getElementById('eb-consenso'); dlg.style.marginBottom = c && innerHeight > 500 ? '96px' : ''; } dlg.style.display = 'block'; tEl.textContent = ''; sEl.textContent = ''; const mio = ++gen; let i = 0; muove = true; dlg._scelte = null; clearInterval(dlg._t);
    dlg._t = setInterval(() => {
      if (mio !== gen) return; if (i % 3 === 0) BA.suona('lettera'); tEl.textContent = testo.slice(0, ++i); if (i < testo.length) return; muove = false; clearInterval(dlg._t);
      if (scelte && scelte.length) { try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { } let fatto = false; dlg._scelte = scelte.map(([etichetta, fn]) => { const via = () => { if (fatto || mio !== gen) return; fatto = true; dlg._scelte = null; fn(); }, b = document.createElement('button'); b.textContent = etichetta; ['pointerdown', 'mousedown', 'touchstart'].forEach(tp => b.addEventListener(tp, e => e.stopPropagation())); b.addEventListener('pointerup', e => { e.stopPropagation(); e.preventDefault(); via(); }); b.addEventListener('click', e => { e.stopPropagation(); via(); }); sEl.appendChild(b); return via; }); }
      if (poi) setTimeout(() => { if (mio === gen) poi(); }, 900 + testo.length * 22);
    }, 30); return mio;
  }
  function chiudiDialogo() { gen++; muove = false; clearInterval(dlg._t); dlg.style.display = 'none'; dialogo = null; dlg._scelte = null; }
  // con la tastiera: S / N (o 1 / 2, Invio = sì)
  addEventListener('keydown', e => { if (!dlg._scelte || dlg.style.display === 'none') return; const i = { KeyS: 0, Digit1: 0, Enter: 0, KeyN: 1, Digit2: 1 }[e.code]; if (i != null && dlg._scelte[i]) { e.preventDefault(); e.stopImmediatePropagation(); dlg._scelte[i](); } }, true);
  addEventListener('mousedown', e => { if (dlg._scelte && dlg.style.display !== 'none' && !dlg.contains(e.target)) e.stopPropagation(); }, true);
  const adesso = () => ({ ...esito, partite, record: record(), ora: new Date().getHours() });
  function domanda(ancora) { scrivi(FR.domanda(adesso(), ancora), [['sì', () => { dopoNo = 1e9; scrivi(FR.si(adesso()), [], () => { chiudiDialogo(); inizia(); dopoNo = 3; }); }], ['no', () => { dopoNo = 9; scrivi(FR.no(), [], () => chiudiDialogo()); }]]); }
  function parla(preso) { if (dialogo || inCasa || passaggio) return; dialogo = true; const s = adesso(), frasi = preso ? FR.preso(s) : FR.saluto(s); (function di(i) { i < frasi.length ? scrivi(frasi[i], [], () => di(i + 1)) : domanda(preso); })(0); }

  /* ===================== LA CASA ===================== */
  const casa = new THREE.Group(); casa.position.x = CX; casa.visible = false; g.add(casa); const FAB = creaCasa(luce), SG = creaSguardi(casa), luiG = new THREE.Group(); casa.add(luiG); const lui = creaLui(luiG, luce), fascio = creaFascio(casa); fascio.visible = false;
  const om = new THREE.Mesh(new THREE.CircleGeometry(1, 22).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x08050a, transparent: true, opacity: .6, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); om.position.y = .05; casa.add(om);
  await tick();
  let S = null, F = null, D = null, inCasa = false, passaggio = false, livello = 0, partite = 0, esito = { arrivo: 0, nuovo: false, tornato: false, conigli: 0, come: '' }, vite = 3, salvati = 0, presi = 0, ordine = [], tempo = 0, presa = null, nascosto = null, trema = 0, tela = 0, rumoreT = 0, giro = 0, fallito = 0;
  const T0 = V3(), T1 = V3(), T2 = V3(), DIR = V3();
  /* le cose che succedono fra un po', col tempo del gioco (se e' in pausa aspettano) */
  let coda = []; const dopo = (s, fn) => coda.push({ t: s, fn, g: giro });
  /* l'iride */
  const IR = { r: 3, a: 3, v: 0, x: .5, y: .5, poi: null }; function iride(a, v, su, poi) { IR.a = a; IR.v = v; IR.poi = poi || null; if (su) { T0.copy(su).project(ctx.camera); if (T0.z < 1) { IR.x = cl((T0.x + 1) / 2, .08, .92); IR.y = cl((T0.y + 1) / 2, .08, .92); } else IR.x = IR.y = .5; } else IR.x = IR.y = .5; }
  const mondo = (x, y, z, o = V3()) => o.set(CX + x, Y + y, z);

  /* ---------- tu ---------- */
  const V = { x: 0, y: 0, z: 14, vx: 0, vz: 0, vy: 0, terra: true, occhi: 0, vel: 0, corre: false, passo: 0, spx: 0, spz: 0, cadi: 0 }, scia = [];
  let volo = null, lancio = null, salibile = false, mirT = 0, sciaN = 0;
  function traccia() { const u = scia[scia.length - 1]; if (!u || hypot(u.x - V.x, u.y - V.y, u.z - V.z) > .28) { scia.push({ x: V.x, y: V.y, z: V.z, n: sciaN++ }); if (scia.length > 140) scia.shift(); } }
  const UL = V3();   // dove ho lasciato la telecamera
  function posa(x, y, z, yaw) { V.x = x; V.y = V.occhi = y; V.z = z; V.vx = V.vz = V.vy = V.spx = V.spz = 0; V.terra = true; V.cadi = 0; volo = lancio = null; scia.length = 0; ctx.viaggio.place([CX + x, Y + y + 1.6, z], yaw, -.02); UL.copy(ctx.camera.position); }
  const suoloTu = () => max(F.suolo(V.x, V.z, V.y, undefined, true), S.CO.suolo(V.x, V.z, V.y, V.terra && V.y < .1 ? .10 : .5)), FU = { x: 0, z: 0 };
  /* contro le cose: si spostano, e un po' ti fermano */
  function urti(dt) { FU.x = FU.z = 0; const CO = S.CO; for (const h of [.37, .95, 1.42]) CO.urta(V.x, V.y + h, V.z, .37, V.vx + V.spx, V.vy * .3, V.vz + V.spz, .55, FU); let m = hypot(FU.x, FU.z); if (m > .002) { if (m > .5) { FU.x *= .5 / m; FU.z *= .5 / m; } if (F.libero(V.x + FU.x, V.z, V.y, PANCIA, TU, true)) V.x += FU.x; if (F.libero(V.x, V.z + FU.z, V.y, PANCIA, TU, true)) V.z += FU.z; const e = max(0, 1 - dt * 5); V.vx *= e; V.vz *= e; } }
  /* lui ti viene addosso: ti sposti */
  function scansa(dt) { if (bloccato() || volo || ME.LU.stato === 'cade' || ME.LU.stato === 'conta') return; for (const s of lui.sfere) { if (s.y - s.r > V.y + 1.65 || s.y + s.r < V.y + .1) continue; const dx = V.x - s.x, dz = V.z - s.z, l = hypot(dx, dz), r = s.r + .34; if (l >= r || l < .001) continue; const k = (r - l) * min(1, dt * 14) / l; if (F.libero(V.x + dx * k, V.z, V.y, PANCIA, TU, true)) V.x += dx * k; if (F.libero(V.x, V.z + dz * k, V.y, PANCIA, TU, true)) V.z += dz * k; } }
  const bloccato = () => passaggio || presa || !S || V.cadi > 0;
  function salta() { if (!inCasa || bloccato() || volo || !V.terra) return; V.vy = 10.3; V.terra = false; BA.suona('salto'); }
  function motore(dt, f, s) {
    const st = ctx.viaggio.st, K = st.keys; if (!inCasa) return; if (UL.distanceTo(ctx.camera.position) > 9) return;   // il sito ti ha portato altrove (il menu, l'ascensore): non ti si riporta indietro
    const jm = hypot(st.joy.x, st.joy.y); V.corre = !!(K.ShiftLeft || K.ShiftRight) || jm > .93;
    if (V.cadi > 0) { cadi(dt); return; } if (presa) { mangiami(dt); return; } if (volo) { vola(dt); return; }
    const fermo = passaggio, l = max(1, hypot(f, s)), sp = fermo ? 0 : (V.corre ? 6.3 : 3.6) * (tela > 0 ? .38 : 1), yw = st.yaw, wx = (-sin(yw) * f + cos(yw) * s) / l * sp, wz = (-cos(yw) * f - sin(yw) * s) / l * sp, k = 1 - Math.exp(-dt * (V.terra ? 13 : 4)); V.vx += (wx - V.vx) * k; V.vz += (wz - V.vz) * k;
    const mx = (V.vx + V.spx) * dt, mz = (V.vz + V.spz) * dt, n = max(1, Math.ceil(hypot(mx, mz) / .2)); for (let i = 0; i < n; i++) { const a = V.x + mx / n, b = V.z + mz / n; if (F.libero(a, V.z, V.y, PANCIA, TU, true) && !corpi(a, V.z)) V.x = a; else V.vx *= .5; if (F.libero(V.x, b, V.y, PANCIA, TU, true) && !corpi(V.x, b)) V.z = b; else V.vz *= .5; } urti(dt); scansa(dt); const e = max(0, 1 - dt * 4.2); V.spx *= e; V.spz *= e;
    const q = suoloTu(); if (V.terra) { if (q < V.y - GRADINO - .02) { V.terra = false; V.vy = 0; } else V.y = q; } if (!V.terra) { V.vy -= 23 * dt; let y = V.y + V.vy * dt; const so = F.sopra(V.x, V.z, V.y + .2) - TU; if (y > so && V.vy > 0) { y = max(V.y, so); V.vy = 0; } if (V.vy <= 0 && y <= suoloTu()) { y = suoloTu(); const h = -V.vy; V.terra = true; V.vy = 0; if (h > 7) { BA.suona('atterra'); mano.atterra(min(2, h / 9)); fai(V.x, V.z, min(9, h * .55)); } } V.y = max(0, y); }
    V.vel = hypot(V.vx, V.vz); V.occhi += (V.y - V.occhi) * min(1, dt * (V.terra ? 15 : 40));
    // i passi: ogni passo e' una nota
    if (V.terra && V.vel > .6 && !fermo) { V.passo += V.vel * dt; if (V.passo > (V.corre ? 2.1 : 1.55)) { V.passo = 0; BA.suona(V.corre ? 'corri' : 'passo'); fai(V.x, V.z, V.corre ? 10 : 3.4); } }
    traccia(); camera();
  }
  /* lui, le bestie: sono solidi. Ci si va contro, non dentro */
  function corpi(x, z) { if (!S) return false; const c = (a, b, r) => { const n = hypot(x - a, z - b); return n < r && n < hypot(V.x - a, V.z - b); }; if (ME.LU.stato !== 'cade') for (const q of lui.sfere) if (q.y - q.r < V.y + 1.65 && q.y + q.r > V.y + .1 && c(q.x, q.z, q.r + .30)) return true; for (const q of bestie) if (q.e.piatto <= 0 && !q.e.f.vola && abs(q.e.y - V.y) < 1.5 && c(q.e.x, q.e.z, q.e.f.r + PANCIA)) return true; return false; }
  function camera(dy = 0) { const c = ctx.camera, k = trema > .01 && !calmo ? trema : 0; c.position.set(CX + V.x + (random() - .5) * k * .10, Y + V.occhi + 1.6 + dy + (random() - .5) * k * .10, V.z); UL.copy(c.position); trema = max(0, trema - .012); }
  /* un rumore: chi lo sente ci va */
  function fai(x, z, r) { if (!S || passaggio) return; rumoreT = max(rumoreT, r); ME.sente(x, z, r); }

  /* ---------- in mano ---------- */
  const SPA = new THREE.Group(), AMO = new THREE.Group(), DISCO = new THREE.Group();
  SPA.add(pezzo(luce, f => { f.tornio([[0, -.13], [.006, -.12], [.0075, 0], [.0075, .25], [.004, .34], [0, .385]], '#e9c98a', { lati: 6 }); f.tornio([[.0077, .27], [.0045, .34], [0, .386]], ROSSO, { lati: 6 }); f.tornio([[.0105, -.05], [.0105, .05]], ROSSO, { lati: 8 }); }, true));
  AMO.add(pezzo(luce, f => { f.asta([0, -.06, 0], [0, .055, 0], .0055, .0055, '#b9bec0', { lati: 6 }); for (const a of [0, 2.094, 4.189]) f.tubo([[0, .052, 0], [cos(a) * .018, .074, sin(a) * .018], [cos(a) * .046, .070, sin(a) * .046], [cos(a) * .056, .045, sin(a) * .056], [cos(a) * .050, .028, sin(a) * .050]], .0052, '#b9bec0', { lati: 5 }); f.tubo([[0, -.06, 0], [.014, -.12, .006], [.028, -.19, 0], [-.004, -.23, 0], [-.018, -.16, .004], [0, -.08, 0]], .0035, ROSSO, { lati: 4 }); }, true)); AMO.amo = AMO.children[0];
  DISCO.add(pezzo(luce, f => f.palla(.052, .012, .052, '#050305', { lati: 18, giri: 6 }), true));
  const mano = creaMani({ camera: ctx.camera, spada: SPA, amo: AMO, palla: DISCO }), BR = mano.g;
  const corda = pezzo(luce, f => f.asta([0, 0, 0], [0, 0, 1], .02, .02, ROSSO, { lati: 4 })), amoV = pezzo(luce, f => { f.asta([0, 0, -.5], [0, 0, 0], .05, .05, '#b9bec0', { lati: 5 }); for (const a of [0, 2.094, 4.189]) f.tubo([[0, 0, 0], [cos(a) * .3, sin(a) * .3, .06], [cos(a) * .42, sin(a) * .42, -.16]], .045, '#b9bec0', { lati: 4 }); }); corda.visible = amoV.visible = false; casa.add(corda, amoV);
  const attivo = () => inCasa && g.visible && !bloccato();
  let pungeT = 0; function punge() { if (!attivo() || volo || lancio || tempo - pungeT < .34) return; pungeT = tempo; BA.suona('zac'); mano.colpo(() => { let b = null, bd = 2.9; ctx.camera.getWorldDirection(DIR); for (const q of bestie) { const dx = q.e.x - V.x, dy = q.e.y + q.e.f.alto * .5 - V.occhi - 1.4, dz = q.e.z - V.z, d = hypot(dx, dy, dz) - q.e.f.r; if (d < bd && (dx * DIR.x + dy * DIR.y + dz * DIR.z) / (d + q.e.f.r) > .55 && q.e.piatto <= 0) { bd = d; b = q; } } if (b) { colpisci(b); return; } for (const q of lui.sfere) { const dx = q.x - V.x, dy = q.y - V.occhi - 1.5, dz = q.z - V.z, l = hypot(dx, dy, dz); if (l - q.r < 2.7 && (dx * DIR.x + dy * DIR.y + dz * DIR.z) / (l || 1) > .60 && ME.punto()) { trema = .4; return; } } const L = S.CO.corpi; for (const k of L) if (!k.via) { const dx = k.p.x - V.x, dy = k.p.y - V.occhi - 1.5, dz = k.p.z - V.z, l = hypot(dx, dy, dz); if (l - k.R < 1.5 && (dx * DIR.x + dy * DIR.y + dz * DIR.z) / (l || 1) > .75) { S.CO.tira(k, DIR.x, .35, DIR.z, 6 / (.6 + k.peso)); BA.suona('legnetto'); return; } } }); }
  function colpisci(q) { q.e.schiaccia(6.5); CA.grida(caso1(['ZAC!', 'SPLAT!', 'PUM!', 'TOC!']), { dove: mondo(q.e.x, q.e.y + 1.4, q.e.z), dim: 1.5, colore: '#ffb03a', ms: 800 }); BA.suona('colpito'); BA.suona('piatto'); trema = .5; ctx.fermo = .06; q.colpito && q.colpito(); fai(q.e.x, q.e.z, 6); }
  const GITTATA = 17;
  function mirino() { ctx.camera.getWorldDirection(DIR); const o = { x: V.x, y: V.occhi + 1.6, z: V.z }, h = F.raggio(o, DIR, GITTATA); let L = h ? h.t : GITTATA, b = null; for (const c of conigli) if (c.stato === 'nascosto') { T0.set(c.e.x - o.x, c.e.y + .7 - o.y, c.e.z - o.z); const l = T0.length(), p = T0.dot(DIR); if (p > 1.5 && p < L + 1 && sqrt2(l * l - p * p) < .85) { L = p; b = c; } } for (const q of bestie) { T0.set(q.e.x - o.x, q.e.y + q.e.f.alto * .5 - o.y, q.e.z - o.z); const l = T0.length(), p = T0.dot(DIR); if (p > 1.2 && p < L && sqrt2(l * l - p * p) < q.e.f.r + .3) { L = p; b = q; } } if (b) return { b, p: V3(o.x + DIR.x * L, o.y + DIR.y * L, o.z + DIR.z * L) }; if (h && h.b && h.b.cosa && h.b.cosa.peso < 2 && (h.b.y0 < 1 || !F.approdo(h, o))) return { p: V3(h.x, h.y, h.z), n: h.n, cosa: h.b.cosa }; if (!h) return { p: V3(o.x + DIR.x * GITTATA, o.y + DIR.y * GITTATA, o.z + DIR.z * GITTATA), no: 1 }; return { p: V3(h.x, h.y, h.z), n: h.n, su: F.approdo(h, o) }; }
  const sqrt2 = x => Math.sqrt(max(0, x));
  function rampino() { if (!attivo() || volo || lancio) return; const m = mirino(); lancio = { m, t: 0, k: 0 }; BA.suona('lancia'); mano.gioca('lancia', () => { if (lancio) lancio.via = 1; }); setTimeout(() => { if (lancio && lancio.m === m) lancio.via = 1; }, 260); }
  function muoviRampino(dt) {
    const L = lancio || volo; corda.visible = amoV.visible = !!(L && (volo || L.via)); mano.amo.amo.visible = !corda.visible; if (!L) { mano.porta('S', null); return; } mano.pugno('S', T1); casa.worldToLocal(T1); const M = volo ? volo.gancio : lancio.m.p;
    if (lancio) { if (!lancio.via) return; lancio.t += dt; const d = T1.distanceTo(M), v = 46; lancio.k = lancio.torna ? lancio.k - dt * v / d : min(1, lancio.k + dt * v / d); T2.lerpVectors(T1, M, max(0, lancio.k)); if (lancio.porta) { const c = lancio.porta; c.e.x = T2.x; c.e.y = max(0, T2.y - .6); c.e.z = T2.z; c.e.preciso = 1; }
      if (!lancio.torna && lancio.k >= 1) { const m = lancio.m; if (m.b) { BA.suona('aggancia'); if (m.b.stato === 'nascosto') { lancio.porta = m.b; lancio.torna = 1; } else { colpisci(m.b); lancio.torna = 1; } } else if (m.cosa && !m.cosa.via) { BA.suona('aggancia'); const q = T0.set(V.x - m.p.x, 0, V.z - m.p.z), l = q.length() || 1; S.CO.tira(m.cosa, q.x / l, .55, q.z / l, min(9, 3 + l * .5)); lancio.torna = 1; } else if (m.su && !passaggio) { BA.suona('aggancia'); BA.suona('vola'); const s = m.su, dd = hypot(s.x - V.x, s.y - V.y, s.z - V.z); { const n = m.n || ['y', 1], fx = n[0] === 'x' ? m.p.x + n[1] * .85 : n[0] === 'z' ? m.p.x : (V.x + s.x) / 2, fz = n[0] === 'z' ? m.p.z + n[1] * .85 : n[0] === 'x' ? m.p.z : (V.z + s.z) / 2; volo = { da: V3(V.x, V.y, V.z), su: V3(fx, s.y + .35, fz), a: V3(s.x, s.y, s.z), gancio: m.p, t: 0, d: cl(dd / 17, .42, .95) }; } lancio = null; fai(V.x, V.z, 6); return; } else { BA.suona('manca'); lancio.torna = 1; } }
      if (lancio.torna && lancio.k <= .04) { if (lancio.porta) { lancio.porta.e.preciso = 0; prendi(lancio.porta); } lancio = null; corda.visible = amoV.visible = false; return; } } else T2.copy(M);
    corda.position.copy(T1); T0.subVectors(T2, T1); const l = T0.length(); corda.scale.set(1, 1, l); mondo(T2.x, T2.y, T2.z, T0); corda.lookAt(T0); amoV.position.copy(T2); amoV.quaternion.copy(corda.quaternion);
  }
  function vola(dt) { const q = volo; q.t += dt / q.d; const k = min(1, q.t), u = min(1, k / .66), w = cl((k - .66) / .34, 0, 1), e = u * u * (3 - 2 * u); T0.lerpVectors(q.da, q.su, e); if (w > 0) { T0.x += (q.a.x - T0.x) * w; T0.z += (q.a.z - T0.z) * w; T0.y += (q.a.y - T0.y) * w * w; } if (F.libero(T0.x, T0.z, T0.y, .26)) { V.x = T0.x; V.z = T0.z; V.y = T0.y; } else if (F.libero(V.x, V.z, T0.y, .26)) V.y = T0.y; else if (F.libero(T0.x, T0.z, V.y, .26)) { V.x = T0.x; V.z = T0.z; } V.occhi = V.y; V.vel = 0; traccia(); urti(dt);   // fino al bordo, e poi sopra: mai attraverso il piano
    if (k >= 1) { V.y = V.occhi = q.a.y; V.terra = true; V.vx = V.vz = V.vy = 0; volo = null; mano.gioca('sale'); BA.suona('atterra'); } camera(); }
  /* il buco portatile */
  const buco = pezzo(luce, f => { const n = 26, L = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; L.push([cos(a) * 1.55 * (1 + .06 * sin(a * 3)), sin(a) * 1.55 * (1 + .07 * cos(a * 2))]); } f.piatta(L, .02, '#050305', { y: .12 }); }); buco.visible = false; casa.add(buco); const bucoSu = new THREE.Mesh(buco.geometry, buco.material); bucoSu.rotation.x = PI; bucoSu.visible = false; bucoSu.frustumCulled = false; bucoSu.raycast = () => { }; casa.add(bucoSu);   // e quando torna, ce n'e' uno nel soffitto
  const BU = { qui: false, x: 0, y: 0, z: 0, scorta: 1, t: 0 };
  function buttaBuco() {
    if (!attivo() || volo) return; if (BU.qui) { BU.qui = false; BU.scorta++; BA.suona('buco'); mano.gioca('raccoglie'); return; } if (!BU.scorta) { say('niente buchi in tasca'); return; } BU.scorta--; ctx.camera.getWorldDirection(DIR); const l = hypot(DIR.x, DIR.z) || 1;
    mano.gioca('gomitolo', () => { let q = null; for (const d of [4.2, 3.4, 2.6]) { const x = V.x + DIR.x / l * d, z = V.z + DIR.z / l * d; if (F.libero(x, z, V.y, .9, 1.5)) { q = [x, F.suolo(x, z, V.y), z]; break; } } if (!q) { BU.scorta++; say('qui non ci sta'); return; } BU.qui = true; BU.x = q[0]; BU.y = q[1]; BU.z = q[2]; BU.t = 0; BA.suona('buco'); CA.grida('BUCO', { dove: mondo(q[0], q[1] + .8, q[2]), dim: .9, ms: 700 }); });
  }
  const nelBuco = (x, y, z, r = 1.1) => BU.qui && BU.t > .35 && abs(y - BU.y) < .8 && hypot(x - BU.x, z - BU.z) < r;
  function cadi(dt) { V.cadi += dt; const t = V.cadi; if (t < .55) { V.occhi = V.y - (t / .55) ** 2 * 4; camera(); return; } if (!V.su) { V.su = 1; BU.qui = false; let q = null, qd = -1; for (let i = 0; i < 50; i++) { const x = (random() - .5) * 27, z = (random() - .5) * 31, d = min(12, hypot(x - LU.x, z - LU.z)) + random() * 3; if (d > qd && F.libero(x, z, 0, .6, 15) && F.qui(S.gu, x, z)) { qd = d; q = [x, z]; } } q ||= PARTENZA; V.x = q[0]; V.z = q[1]; V.y = V.occhi = 13; V.vy = 0; UL.set(CX + V.x, Y + 14.6, V.z); ctx.camera.position.copy(UL); BA.suona('vola'); ctx.viaggio.st.pitch = -.6; scia.length = 0; fila().forEach((c, i) => { c.e.x = V.x + (i % 2 ? 1.5 : -1.5); c.e.z = V.z + (i > 1 ? 1.4 : -.6); if (!F.libero(c.e.x, c.e.z, 0, .4, 15)) { c.e.x = V.x; c.e.z = V.z; } c.e.y = 14 - i * .3; c.cade = 1; c.vy = -1 - i; c.i = null; }); } V.vy -= 14 * dt; V.y += V.vy * dt; V.occhi = V.y; if (V.y <= 0) { V.y = V.occhi = 0; V.cadi = V.su = 0; V.terra = true; V.vy = 0; BA.suona('boing'); CA.grida('BOING!', { dim: 1.3, ms: 800 }); trema = .9; fai(V.x, V.z, 7); } traccia(); camera(); }

  if (ctx.comandi) {
    ctx.comandi.metti('cPunge', { zona: 'gioco1', nome: 'punge', icona: 'lama', posto: 'grande', guarda: true, su: () => punge(), mostra: () => inCasa && !passaggio });
    ctx.comandi.metti('cSalta', { zona: 'gioco1', nome: 'salta', icona: 'salta', posto: 'accanto', guarda: true, su: () => salta(), mostra: () => inCasa && !passaggio });
    ctx.comandi.metti('cRampino', { zona: 'gioco1', nome: 'rampino', icona: 'gancio', posto: [240, 96, 54], guarda: true, su: () => rampino(), mostra: () => inCasa && !passaggio, acceso: () => salibile, etichetta: () => salibile ? 'sali' : 'rampino' });
    ctx.comandi.metti('cBuco', { zona: 'gioco1', nome: 'buco', icona: 'buco', posto: [156, 118, 50], guarda: true, su: () => buttaBuco(), mostra: () => inCasa && !passaggio, acceso: () => BU.qui });
  }
  addEventListener('mousedown', e => { if (!attivo() || !document.pointerLockElement) return; if (e.button === 0) punge(); if (e.button === 2) rampino(); });
  addEventListener('contextmenu', e => { if (inCasa && g.visible) e.preventDefault(); });
  addEventListener('keydown', e => { if (!inCasa || !g.visible || e.repeat || ctx.pausa || CA.aperto) return; const f = { Space: salta, KeyF: rampino, KeyG: buttaBuco, KeyC: punge }[e.code]; if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); } }, true);

  /* ---------- i conigli ---------- */
  let conigli = [];
  /* un essere piccolo e' solido: la distanza dai mobili e' quella vera (spazio.js). r: quanto e' largo, h: a che altezza lo si misura */
  const PS = { x: 0, y: 0, z: 0 }, FE = { x: 0, z: 0 }; function solido(e, r = .60, h = .74, su = false) { const x0 = e.x, z0 = e.z; PS.x = e.x; PS.y = e.y + h; PS.z = e.z; if (S.SP.spingi(PS, r, 3) > 0) { e.x = PS.x; e.z = PS.z; if (su) e.y = max(0, PS.y - h); } if (ME.LU.stato !== 'cade') for (const s of lui.sfere) { if (s.y - s.r > e.y + h * 2 || s.y + s.r < e.y) continue; const dx = e.x - s.x, dz = e.z - s.z, l = hypot(dx, dz) || .01, m = s.r + r * .8; if (l < m) { const a = e.x + dx / l * (m - l), b = e.z + dz / l * (m - l); if (S.SP.d(a, e.y + h, b) > r * .8) { e.x = a; e.z = b; } } } FE.x = FE.z = 0; S.CO.urta(e.x, e.y + h * .7, e.z, r * .75, 0, 0, 0, .12, FE); if (FE.x || FE.z) { const a = e.x + FE.x, b = e.z + FE.z; if (S.SP.d(a, e.y + h, b) > r * .8) { e.x = a; e.z = b; } } return hypot(e.x - x0, e.z - z0); }
  const cista = p => F.libero(p.x, p.z, p.y, .42, 1.3) && S.SP.d(p.x, p.y + .74, p.z) > .60 && (p.y < .5 || abs(F.suolo(p.x, p.z, p.y, .3) - p.y) < .15);
  function nascondi(n) { const L = S.posti.filter(cista), Q = []; for (let k = 0; k < 200 && Q.length < n && L.length; k++) { const p = L.splice(random() * L.length | 0, 1)[0]; if (Q.some(q => hypot(q.x - p.x, q.z - p.z) < 6) && k < 120) continue; if (livello === 1 && p.y > 0) continue; if (Q.filter(q => q.y > .5).length >= Math.ceil(n / 2) && p.y > .5) continue; Q.push(p); } while (Q.length < n && S.posti.length) Q.push(caso1(S.posti)); return Q; }
  function mettiConigli() { conigli.forEach(c => c.e.via()); presi = 0; conigli = nascondi(D.conigli).map((p, i) => { const e = creaEssere('coniglio', luce, casa); e.x = p.x; e.y = e.suolo = p.y; e.z = p.z; e.dir = random() * 6; return { e, stato: 'nascosto', p, t: 4 + i * 2.5 + random() * 3 }; }); CA.conigli(conigli.length, 0); }
  function prendi(c) { if (c.stato === 'segue') return; c.stato = 'segue'; c.i = c.j = null; c.cade = 0; c.n = conigli.filter(q => q.stato === 'segue').length - 1; presi = conigli.filter(q => q.stato === 'segue').length; BA.suona('coniglio'); CA.conigli(conigli.length, presi); if (!lancio) mano.gioca('raccoglie'); const m = conigli.length - presi; if (!m) { CA.grida('alla TANA!', { dim: 1.9, colore: '#ffb03a', ms: 1700 }); BA.suona('arrivo'); } else CA.grida(m === 1 ? 'ne manca uno' : `ne mancano ${m}`, { dim: 1.1, ms: 1200 }); }
  const fila = () => conigli.filter(c => c.stato === 'segue').sort((a, b) => a.n - b.n);
  function perdi() { const c = fila().pop(); if (!c) return null; c.stato = 'scappa'; const p = caso1(S.posti.filter(q => q.y < .5 && conigli.every(o => o === c || hypot(o.e.x - q.x, o.e.z - q.z) > 2))) || S.posti[0]; c.p = p; c.D = F.onda(S.gt, p.x, p.z); c.e.suolo = 0; presi = fila().length; CA.conigli(conigli.length, presi); CA.grida('è scappato!', { dove: mondo(c.e.x, c.e.y + 1.8, c.e.z), dim: .9 }); BA.suona('perso'); return c; }
  function cammina(e, G, W, v, dt) { const w = F.verso(G, W, e.x, e.z); if (!w) { e.vel = 0; return true; } const dx = w[0] - e.x, dz = w[1] - e.z, d = hypot(dx, dz), a = atan2(dx, dz); e.dir += verso(a, e.dir) * min(1, dt * 10); const s = min(d, v * dt); if (d > .01) [e.x, e.z] = F.passo(G, e.x, e.z, w, s); e.vel = v; return d < .3 && F.a(W, e.x, e.z) <= 1; }
  function muoviConigli(t, dt) {
    /* in fila: ognuno sta un po' indietro sulla tua scia, ne' dentro ne' fuori. Il primo salto e' per raggiungerla */
    let i = 0; const ul = scia.length ? scia[scia.length - 1].n : 0; for (const c of fila()) {
      const m = max(scia.length ? scia[0].n : 0, ul - 8 - i * 5); if (!scia.length) { c.e.vel = 0; i++; continue; }
      if (c.cade) { c.vy = (c.vy || 0) - 20 * dt; c.e.y += c.vy * dt; c.e.preciso = 1; if (c.e.y <= 0) { c.e.y = 0; c.cade = 0; c.vy = 0; c.e.preciso = 0; c.i = null; BA.suona('passo'); } c.e.suolo = 0; i++; continue; }
      if (c.i == null) { c.j ||= { t: 0, x: c.e.x, y: c.e.y, z: c.e.z }; c.j.t = min(1, c.j.t + dt * 2.2); const s = scia[max(0, min(scia.length - 1, m - scia[0].n))], k = c.j.t; c.e.x = c.j.x + (s.x - c.j.x) * k; c.e.z = c.j.z + (s.z - c.j.z) * k; c.e.y = c.j.y + (s.y - c.j.y) * k + sin(k * PI) * 1.1; c.e.vel = 1; c.e.preciso = 1; if (k >= 1) { c.i = m; c.j = null; c.e.preciso = 0; } }
      else { const d = m - c.i; if (d > .15) { c.i += min(d, dt * (d > 9 ? 34 : 24)); c.e.vel = min(1, d * .5); } else c.e.vel = 0; c.i = max(c.i, scia[0].n); const f = c.i - scia[0].n, a = scia[min(scia.length - 1, floor(f))], b = scia[min(scia.length - 1, floor(f) + 1)], w = f - floor(f), x = a.x + (b.x - a.x) * w, z = a.z + (b.z - a.z) * w; if (hypot(x - c.e.x, z - c.e.z) > .02) c.e.dir += verso(atan2(x - c.e.x, z - c.e.z), c.e.dir) * min(1, dt * 12); else if (c.e.vel < .05) c.e.dir += verso(atan2(V.x - c.e.x, V.z - c.e.z), c.e.dir) * min(1, dt * 4); c.e.x = x; c.e.z = z; c.e.y = a.y + (b.y - a.y) * w; }
      solido(c.e, .58, .74, !!c.j); c.e.suolo = c.e.y; c.e.scosta = hypot(c.e.x - V.x, c.e.z - V.z) < .95 && abs(c.e.y - V.y) < 1; i++;   // se ti giri e gli vai addosso si schiaccia da parte
    }
    for (const c of conigli) {
      if (c.stato === 'nascosto') { c.noia = (c.noia || 0) + dt; if (c.noia > 70 && hypot(c.e.x - V.x, c.e.z - V.z) > 9) { c.noia = 0; const p = caso1(S.posti.filter(q => cista(q) && hypot(q.x - V.x, q.z - V.z) > 7 && (livello > 1 || q.y < .5) && conigli.every(o => hypot(o.e.x - q.x, o.e.z - q.z) > 3))); if (p) { c.p = p; c.e.x = p.x; c.e.y = c.e.suolo = p.y; c.e.z = p.z; } }   // si stufa e cambia posto: cosi' non ce n'e' mai uno che non si prende
        { const q = F.suolo(c.e.x, c.e.z, c.e.y, .25); if (c.e.y > q + .06 || c.vy) { c.vy = (c.vy || 0) - 22 * dt; c.e.y += c.vy * dt; c.e.preciso = 1; if (c.e.y <= q) { if (c.vy < -5) BA.suona('boing'); c.e.y = q; c.vy = 0; c.e.preciso = 0; } } c.e.suolo = q; solido(c.e); }   // gli hanno tolto il mobile da sotto: cade
        const d = hypot(c.e.x - V.x, c.e.z - V.z), dy = abs(c.e.y - V.y); c.e.vel = d < 5 ? .5 : 0; if (d < 6) c.e.dir += verso(atan2(V.x - c.e.x, V.z - c.e.z), c.e.dir) * min(1, dt * 5); if (d < 1.55 && dy < 1.9 && !passaggio && !(lancio && lancio.porta === c)) prendi(c); else if ((c.t -= dt) < 0) { c.t = 4.5 + random() * 4; if (!inCaccia()) { CA.grida('pss', { dove: mondo(c.e.x, c.e.y + 1.9, c.e.z), dim: cl(1.5 - d / 26, .6, 1.2), ms: 1300, colore: '#f8f2e2' }); if (d < 17) BA.suona('pss'); } } }
      else if (c.stato === 'scappa') { if (cammina(c.e, S.gt, c.D, 5.2, dt)) { c.stato = 'nascosto'; c.t = 3; } solido(c.e); }
      if (!c.cade) { const h = F.sopra(c.e.x, c.e.z, c.e.y + .4, .3) - c.e.y; c.e.basso = (c.e.basso || 0) + (cl((2.35 - h) / .8, 0, 1) - (c.e.basso || 0)) * min(1, dt * 12); }   // dove e' basso piega le orecchie
      c.e.disegna(t, dt);
    }
  }

  /* ---------- le bestie: gag, non mostri ---------- */
  let bestie = []; const libero1 = (r = .8, lon = 6, h = 3) => { for (let i = 0; i < 80; i++) { const x = (random() - .5) * 27, z = (random() - .5) * 31; if (F.libero(x, z, 0, r, h) && F.qui(S.gu, x, z) && S.SP.d(x, .7, z) > r && hypot(x - PARTENZA[0], z - PARTENZA[1]) > lon && hypot(x - S.tana.ax, z - S.tana.az) > 3) return [x, z]; } return [0, 0]; };
  const urto = (q, r = .9) => !bloccato() && !volo && q.e.piatto <= 0 && hypot(q.e.x - V.x, q.e.z - V.z) < q.e.f.r + r && abs(q.e.y - V.y) < 1.6, spinta = (dx, dz, k) => { const l = hypot(dx, dz) || 1; V.spx += dx / l * k; V.spz += dz / l * k; };
  const muso = (e, l, r) => { PS.x = e.x + sin(e.dir) * l; PS.y = .62; PS.z = e.z + cos(e.dir) * l; const a = PS.x, b = PS.z; if (S.SP.spingi(PS, r, 2) > 0) { e.x += PS.x - a; e.z += PS.z - b; } S.CO.urta(PS.x, .55, PS.z, r * .9, sin(e.dir) * e.vel, 0, cos(e.dir) * e.vel, .2, null); };   // il topo e' lungo: naso e sedere
  const ANIMO = {
    topo(q) { const e = q.e;[e.x, e.z] = libero1(); q.stato = 'gira'; q.W = null; q.t = 0; q.colpito = () => { if (q.c) { q.c.stato = 'nascosto'; q.c.t = .5; q.c.e.y = q.c.e.suolo = 0; q.c = null; } q.stato = 'gira'; q.W = null; }; return (t, dt) => { if (e.piatto > 0) return; muso(e, .95, .40); muso(e, -.55, .50); if (q.stato === 'gira') { if (!q.W || (q.t -= dt) < 0) { const f = fila(), p = f.length && random() < .75 ? [V.x, V.z] : libero1(.6, 0); q.W = F.onda(S.gt, ...p, q.W || undefined); q.t = f.length ? 1.2 : 5; } if (cammina(e, S.gt, q.W, fila().length ? 4.3 : 2.6, dt)) q.t = 0; const c = fila().pop(); if (c && hypot(c.e.x - e.x, c.e.z - e.z) < 1.3 && abs(c.e.y - e.y) < 1) { c.stato = 'rubato'; q.c = c; presi = fila().length; CA.conigli(conigli.length, presi); q.stato = 'scappa'; const p = libero1(.6, 0); q.W = F.onda(S.gt, ...p); BA.suona('ruba'); BA.suona('perso'); CA.grida('AL LADRO!', { dove: mondo(e.x, 1.8, e.z), dim: 1.4, colore: '#ff5a3c', ms: 1300 }); } } else { if (cammina(e, S.gt, q.W, 5.0, dt)) { const p = libero1(.6, 0); q.W = F.onda(S.gt, ...p, q.W); if (random() < .5) q.colpito(); } if (q.c) { q.c.e.x = e.x; q.c.e.z = e.z; q.c.e.y = 1.1; q.c.e.suolo = 0; q.c.e.preciso = 1; q.c.e.dir = e.dir; q.c.e.vel = .3; } } }; },
    blatta(q) { const e = q.e;[e.x, e.z] = libero1(); q.a = random() * 6.28; return (t, dt) => { if (e.piatto > 0) return; if ((q.t = (q.t || 1) - dt) < 0) { q.fermo = q.fermo ? 0 : 1; q.t = q.fermo ? .5 + random() : 1.4 + random() * 2.4; if (!q.fermo) q.a += (random() - .5) * 2.2; } if (q.fermo) { e.vel = 0; return; } const x = e.x + sin(q.a) * 7.2 * dt, z = e.z + cos(q.a) * 7.2 * dt; if (F.libero(x, z, -.5, 1.15, 1.5) && S.SP.d(x, .55, z) > 1.12 && !bestie.some(b => b !== q && !b.e.f.vola && b.e.y < 1 && hypot(b.e.x - x, b.e.z - z) < b.e.f.r + 1.1)) { e.x = x; e.z = z; S.CO.urta(x, .4, z, .7, sin(q.a) * 7, 0, cos(q.a) * 7, .25, null); } else q.a += 1.7 + random() * 2; e.dir += verso(q.a, e.dir) * min(1, dt * 14); e.vel = 1; if (urto(q, .5) && V.terra) { spinta(V.x - e.x, V.z - e.z, 9); V.vy = 6; V.terra = false; q.scivola = 1; scivola(); } }; },
    mosca(q) { const e = q.e;[e.x, e.z] = libero1(.8, 6, 5); e.y = 3; e.preciso = 1; q.v = [0, 0, 0]; q.t = 3; return (t, dt) => { if (e.piatto > 0) { if (!F.pieno(e.x, e.y - dt * 9, e.z, .3)) e.y -= dt * 9; return; } q.t -= dt; const punta = q.t < 0 && !passaggio, r = punta ? 0 : 4.2, a = t * 1.7 + e.t0, X = V.x + cos(a) * r, Z = V.z + sin(a) * r, H = V.y + (punta ? 1.4 : 3.4 + sin(t * 2.3) * .9), k = punta ? 15 : 7; const d = [X - e.x, H - e.y, Z - e.z], l = hypot(...d) || 1; for (let i = 0; i < 3; i++) q.v[i] += (d[i] / l * k - q.v[i]) * min(1, dt * 2.4); { const nx = e.x + q.v[0] * dt, ny = e.y + q.v[1] * dt, nz = e.z + q.v[2] * dt, R = .55, pi = (a, b, c) => F.pieno(a, b, c, R) || S.SP.d(a, b, c) < R || lui.sfere.some(k => hypot(k.x - a, k.y - b, k.z - c) < k.r + R); if (!pi(nx, e.y, e.z)) e.x = nx; else { q.v[0] *= -.4; q.v[1] += 9 * dt * 6; } if (!pi(e.x, e.y, nz)) e.z = nz; else { q.v[2] *= -.4; q.v[1] += 9 * dt * 6; } if (!pi(e.x, ny, e.z)) e.y = ny; else q.v[1] *= -.4; } e.dir = atan2(q.v[0], q.v[2]); e.suolo = 0; e.vel = 1; if (punta && l < .9) { spinta(q.v[0], q.v[2], 8); q.t = 5 + random() * 4; q.v = q.v.map(v => -v); BA.suona('scivola'); CA.grida('BZZT!', { dim: 1, ms: 600 }); trema = .5; fai(V.x, V.z, 7); } if (q.t < -4) q.t = 4; }; },
    ragno(q) { const e = q.e; let p = null; for (let i = 0; i < 24 && !p; i++) { const k = libero1(2.0, 5, 15); if ((k[0] || k[1]) && [2, 4, 6, 8, 10, 12, 13.5].every(h => S.SP.d(k[0], h, k[1]) > 1.7)) p = k; } if (!p) return null; e.x = p[0]; e.z = p[1]; e.preciso = 1; q.alto = ALTO - .3; e.y = q.alto - 3; q.stato = 'su'; q.t = 0; return (t, dt) => { e.f.filo.scale.y = max(.1, (q.alto - e.y) / max(.2, e.q.scale.y)); e.suolo = 0; e.dir += verso(atan2(V.x - e.x, V.z - e.z), e.dir) * min(1, dt * 3); if (e.piatto > 0) { q.stato = 'sale'; return; } const d = hypot(V.x - e.x, V.z - e.z), lv = lui.sfere.some(k => hypot(k.x - e.x, k.z - e.z) < k.r + 2.1); if (lv && q.stato === 'giu') q.stato = 'sale'; if (q.stato === 'su') { e.y += (q.alto - (lv ? 1.5 : 3.2) + sin(t * .9 + e.t0) * .5 - e.y) * min(1, dt * 1.5); e.vel = .1; if (d < 2.3 && !lv && V.y < e.y - 2 && !passaggio) { q.stato = 'giu'; BA.suona('ruba'); } } else if (q.stato === 'giu') { e.vel = 1; e.y = max(V.y + 1.3, e.y - 15 * dt); if (d < 1.5 && e.y < V.y + 2.4 && !bloccato()) { tela = 2.8; BA.suona('tela'); CA.grida('SPLAT!', { dim: 1.5, ms: 800 }); perdi(); fai(V.x, V.z, 9); q.stato = 'sale'; } if (e.y <= V.y + 1.35) q.stato = 'sale'; } else { e.vel = .6; e.y += 3.2 * dt; if (e.y > q.alto - 3.2) q.stato = 'su'; } }; }
  };
  function scivola() { BA.suona('scivola'); CA.grida('OPLÀ!', { dim: 1.4, ms: 800 }); perdi(); trema = 1; fai(V.x, V.z, 9); giratT = .5; } let giratT = 0;
  function mettiBestie() { bestie.forEach(b => b.e.via()); bestie = []; for (const k of D.bestie) { const q = { e: creaEssere(k, luce, casa) }; q.vai = ANIMO[k](q); if (!q.vai) { q.e.via(); continue; } bestie.push(q); } }

  /* ---------- LUI: il corpo e' lui.js, la testa e' mente.js ---------- */
  const inCaccia = () => /insegue|afferra|martella|salta|sfonda/.test(ME.LU.stato) && ME.LU.sospetto > .3;
  const GI = {
    lui, luiG, V, BU, BA, CA, FR, mondo, fascio, om, bucoSu, dopo, bloccato, trema(k, piu) { trema = max(trema, k); }, preso: c => preso(c), get S() { return S; }, get F() { return F; }, get D() { return D; }, get livello() { return livello; }, get passaggio() { return passaggio; }, get presa() { return presa; }, get nascosto() { return nascosto; }, get volo() { return volo; }, get bestie() { return bestie; }, get tempo() { return tempo; },
    /* un mobile e' andato in pezzi: la luce che aveva, le strade, le ombre */
    rotto(w) { const p = S.pezzi[w]; spegni(p.lda, p.la); S.rifai(); fai(p.x, p.z, 3); },
    /* prende a pugni il mobile dove sei: le cose saltano, tu anche; al terzo voli giu' */
    scuoti(m, butta) { for (const b of S.CO.corpi) if (!b.via && b.bb[1] > 1 && hypot(b.p.x - m.x, b.p.z - m.z) < 6.5) S.CO.tira(b, (random() - .5) * .8, .8, (random() - .5) * .8, 3.6); if (V.y < 1 || bloccato() || hypot(V.x - m.x, V.z - m.z) > 8) return; V.vy = butta ? 8 : 3.6; V.terra = false; volo = null; if (butta) { let q = 0, qd = -1; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, x = V.x + sin(a) * 4.6, z = V.z + cos(a) * 4.6; if (F.suolo(x, z, 20) > V.y - 1 || !F.libero(x, z, V.y, .4, 2, true)) continue; const d = hypot(x - ME.LU.x, z - ME.LU.z); if (d > qd) { qd = d; q = a; } } V.spx = sin(q) * 13; V.spz = cos(q) * 13; BA.suona('zampata'); CA.grida('GIÙ!', { dim: 1.8, colore: '#ffb03a' }); } },
    /* e' atterrato: trema tutto */
    atterra(L, d) { for (const b of S.CO.corpi) if (!b.via && hypot(b.p.x - L.x, b.p.z - L.z) < 6) S.CO.tira(b, (random() - .5) * .7, .7, (random() - .5) * .7, 3.2); if (d < 5 && V.terra && !bloccato() && abs(V.y - L.y) < 2.5) { V.vy = 5; V.terra = false; spinta(V.x - L.x, V.z - L.z, 7); } }
  };
  const ME = creaMente(GI), LU = ME.LU;
  function spegni(a, b) { if (a == null || a >= b) return; let q = 0; for (let i = a; i < b; i++) if (S.lampade[i] && S.lampade[i][3]) { S.lampade[i][3] = 0; q = 1; } if (q) { vesti(); BA.suona('spegne'); } }
  /* quello che succede alle cose: rumori, vetri rotti */
  const VETRO = /vaso|bottigli|ciotola|fruttiera|abatjour|barattolo|pentola/, CARTA = /libro|rivista|disco|scatola|rotolo|matita/; let gridoT = 0;
  function evento(chi, b, d, x, y, z) {
    if (!S || !inCasa) return; if (chi === 'fermo') { S.rifai(); vesti(); return; } if (chi === 'occhi') { for (let i = b.occhi[0]; i < b.occhi[1]; i++) if (S.sguardi[i]) S.sguardi[i].s = 0; SG.metti(S.sguardi); return; } const l = hypot(x - V.x, z - V.z), suo = hypot(x - LU.x, z - LU.z) < 5;
    if (chi === 'botta') { if (l < 24) BA.suona(VETRO.test(b.nome) ? 'tintinna' : CARTA.test(b.nome) ? 'carta' : 'legnetto', min(1, d / 9) * (1 - l / 26)); if (d > 3.4 && !suo) fai(x, z, min(12, d * (.55 + b.peso * .35))); return; }
    if (chi === 'puf') return; if (b.luci) spegni(...b.luci); BA.suona(chi === 'vetro' ? 'vetro' : 'crac'); if (tempo - gridoT > .35 && chi !== 'sfondato') { gridoT = tempo; CA.grida(chi === 'vetro' ? caso1(['CRASH!', 'CRIC!', 'TLANG!']) : 'CRAC!', { dove: mondo(x, y + 1, z), dim: 1.2, ms: 700 }); } if (!suo && chi !== 'sfondato') fai(x, z, chi === 'vetro' ? 16 : 10);
  }

  /* ti ha preso: la mano si chiude, ti tira su, apre la bocca. Quello che vedi da dentro il pugno */
  function preso(come) { if (bloccato()) return; esito.come = come; presa = { t: 0, da: { x: V.x, y: V.y + .95, z: V.z }, come }; volo = lancio = null; ME.mangia(); BA.umore = 'zitto'; BA.suona('preso'); CA.grida('PRESO!', { dim: 2.4, colore: '#ff5a3c', ms: 1300 }); trema = 1; try { navigator.vibrate && navigator.vibrate([300, 60, 200]); } catch (e) { } fascio.visible = false; }
  const PC = { x: 0, y: 0, z: 0 };
  function mangiami(dt) {
    const P = presa, st = ctx.viaggio.st, c = ctx.camera, m = lui.mani[1], h = lui.testaQui; P.t += dt; const e = 1 - Math.exp(-dt * 22), k = cl(P.t / .12, 0, 1); P.c ||= { x: V.x, y: V.occhi + 1.6, z: V.z }; PC.x = m.q.x + m.pn.x * .42 + m.fd.x * .98; PC.y = m.q.y + m.pn.y * .42 + m.fd.y * .98; PC.z = m.q.z + m.pn.z * .42 + m.fd.z * .98; if (P.t < 1.45) S.SP.spingi(PC, .26, 3); for (const a of ['x', 'y', 'z']) P.c[a] += (PC[a] - P.c[a]) * (k < 1 ? e * k : e); const q = trema > .01 && !calmo ? trema * .08 : 0; c.position.set(CX + P.c.x + (random() - .5) * q, Y + P.c.y + (random() - .5) * q, P.c.z); trema = max(0, trema - .02); UL.copy(c.position); V.x = P.c.x; V.z = P.c.z;
    const giu = cl((P.t - 1.0) / .5, 0, 1) * .62, vx = h.x - P.c.x, vy = h.y - giu - P.c.y, vz = h.z - P.c.z, r = min(1, dt * 9); st.yaw += verso(atan2(-vx, -vz), st.yaw) * r; st.pitch += (cl(atan2(vy, hypot(vx, vz) || .01), -1.2, 1.2) - st.pitch) * r; BR.visible = false;
    if (P.t > 1.5 && !P.morso) { P.morso = 1; BA.suona('mastica'); iride(0, 5.5, mondo(h.x, h.y - .7, h.z)); } if (P.t > 2.4 && !P.fine) { P.fine = 1; mangiato(); }
  }
  async function mangiato() {
    const io = giro; vite--; CA.vite(vite); passaggio = true; if (vite > 0) { fallito++; const ok = await CA.titolo({ n: fallito + 1, nome: 'rifacciamola', sopra: 'ripresa', sotto: vite === 1 ? 'questa è l\'ultima' : 'lui ricomincia a contare', nera: true }, 1900); if (!ok || io !== giro) return; presa = null; BR.visible = true; ricomincia(); CA.viaTitolo(); return; }
    const fatte = livello - 1, rec = record(); if (fatte > rec) try { localStorage.setItem(RECORD, String(fatte)); } catch (e) { } Object.assign(esito, { arrivo: fatte, nuovo: fatte > rec, tornato: false, conigli: salvati });
    const ok = await CA.titolo({ n: 0, nome: 'fine', sopra: ' ', sotto: `${fatte === 1 ? 'una stanza' : fatte + ' stanze'} · ${salvati === 1 ? 'un coniglio' : salvati + ' conigli'} in salvo`, nera: true }, 2800); if (!ok || io !== giro) return; chiudi(); dopoNo = 5; ctx.viaggio.place(nB.view.pos, 0, -.1); IR.r = 0; iride(3, 2.4); CA.viaTitolo(); passaggio = false; setTimeout(() => { if (io + 1 === giro && !inCasa) parla(true); }, 900);
  }

  /* ---------- una stanza ---------- */
  function vesti() { luce.uO.value.set(inCasa ? CX : 0, Y, 0); luce.uScala.value = inCasa ? 1 : 3; PENNA.U.scala.value = inCasa ? 1 : 3; PENNA.U.lui.value = inCasa ? 1 : .34; const L = inCasa ? S.lampade : SO.luci, nt = inCasa ? S.P.notte : SO.notte; luce.uNotte.value.set(...nt); luce.uFondo.value = .3; for (let i = 0; i < 4; i++) L[i] ? luce.uL.value[i + 1].set(...L[i]) : luce.uL.value[i + 1].set(0, 0, 0, 0); luce.uL.value[0].set(0, 0, 0, 0); if (ctx.renderer) { const m = inCasa ? S.ombrosi : []; if (m.length) OMBRA.getta(ctx.renderer, m, V3(-.5, .8, .42)); else luce.uOmbra.value = 0; } PENNA.U.aria.value.set(...(inCasa ? [.10, .07, .16] : [0, 0, 0]), inCasa && !S.P.rovescio ? .75 : 0); }
  function nuovaStanza() {
    bestie.forEach(b => b.e.via()); bestie = []; if (S) S.butta(); if (!ordine.length) { ordine = TIPI.slice(1).sort(() => random() - .5); if (livello > 1) ordine.splice(1 + (random() * 3 | 0), 0, 'camera'); else ordine.unshift('camera'); if (S && ordine[0] === S.tipo) ordine.push(ordine.shift()); } S = FAB.stanza(ordine.shift(), livello); casa.add(S.g); F = S.F; S.anima(evento); S.lampade0 = S.lampade.map(l => l[3]); S.occhi0 = S.sguardi.map(q => q.s); D = difficile(livello); fallito = 0; vesti(); SG.metti(S.sguardi); BU.scorta = 1; ricomincia();
  }
  function ricomincia() { S.ripara(); S.lampade.forEach((l, i) => { l[3] = S.lampade0[i]; }); S.sguardi.forEach((q, i) => { q.s = S.occhi0[i]; }); SG.metti(S.sguardi); vesti(); coda = []; presa = null; tela = 0; BU.qui = false; bucoSu.visible = false; BU.scorta = max(1, BU.scorta); mettiBestie(); mettiConigli(); { let m = 0, ml = -1; for (let i = -5; i <= 5; i++) { const a = i * .13, h = F.raggio({ x: PARTENZA[0], y: 2.2, z: PARTENZA[1] }, { x: -sin(a), y: 0, z: -cos(a) }, 34), l = (h ? h.t : 34) - abs(i) * .5; if (l > ml) { ml = l; m = a; } } posa(PARTENZA[0], 0, PARTENZA[1], m); }   // si parte guardando dove c'e' piu' spazio
    ME.faiContare(); CA.mostra(true); CA.vite(vite); CA.dice(''); BR.visible = true; mano.gioca('prende'); IR.r = 0; iride(3, 2.2); passaggio = false; }
  async function prossima() { const io = giro; passaggio = true; livello++; const nera = livello > 1 && livello % 4 === 0; BA.umore = 'zitto'; if (!ordine.length && livello === 1) ordine = []; nuovaStanza(); passaggio = true; BA.suona('titolo'); const so = SOTTOTITOLI[livello] || ALTRI[(livello * 5 + partite) % ALTRI.length]; IR.r = IR.a = 0; const ok = await CA.titolo({ n: livello, nome: S.nome, sotto: so, nera }, 2500); if (!ok || io !== giro) return; passaggio = false; IR.r = 0; iride(3, 2.0); BA.suona('iride'); CA.viaTitolo(); LU.nT = 1.0; if (livello === 1 && window.Tutorial3D) window.Tutorial3D.cosa('casa-fanciullo', matchMedia('(hover: none)').matches, ctx); if (livello === 6) setTimeout(() => sblocca('occhio'), 1600); }
  function inizia() { if (inCasa || passaggio) return; passaggio = true; giro++; const io = giro; BA.suona('iride'); T0.set(BX, 1.08, BZ); g.localToWorld(T0); iride(0, 3.0, T0, async () => { if (io !== giro) return; inCasa = true; partite++; livello = 0; vite = 3; salvati = 0; ordine = []; esito.come = ''; casa.visible = true; landa.visible = false; ctx.viaggio.st.motore = motore; ctx.ovunque && ctx.ovunque.rivedi(); await prossima(); }); }
  /* tana libera tutti */
  function vinci() { if (bloccato()) return; passaggio = true; fascio.visible = false; BA.umore = 'zitto'; BA.suona('tana'); CA.grida('TANA LIBERA TUTTI!', { dim: 2.5, colore: '#ffb03a', ms: 2100, gira: -4 }); salvati += conigli.length; const io = giro, n = livello, rec = record(); if (n > rec) try { localStorage.setItem(RECORD, String(n)); } catch (e) { } ME.rabbia(); dopo(1.35, () => { if (io !== giro) return; BA.suona('iride'); iride(0, 3.2, mondo(S.tana.x, 1.4, S.tana.z), () => { if (io === giro) prossima(); }); }); }
  function chiudi() { giro++; coda = []; inCasa = false; casa.visible = false; landa.visible = true; presa = null; BR.visible = false; corda.visible = amoV.visible = false; CA.mostra(false); CA.annulla(); BU.qui = false; bestie.forEach(b => b.e.via()); bestie = []; conigli.forEach(c => c.e.via()); conigli = []; if (ctx.viaggio.st.motore === motore) ctx.viaggio.st.motore = null; if (S) { S.butta(); S = null; } vesti(); SO.segnaConto(record()); passaggio = false; BA.umore = 'fuori'; PENNA.U.paura.value = 0; }
  function ritorno() { if (!inCasa || passaggio || presa) return; passaggio = true; const fatte = livello - 1; Object.assign(esito, { arrivo: fatte, nuovo: false, tornato: true, conigli: salvati, come: '' }); iride(0, 3, null, () => { chiudi(); ctx.viaggio.place(nB.view.pos, 0, -.1); dopoNo = 4; IR.r = 0; iride(3, 2.2); }); }
  const portaM = new THREE.Mesh(new THREE.BoxGeometry(7, 12, .5), new THREE.MeshBasicMaterial({ visible: false })); portaM.position.set(0, 6, LZ - .3); casa.add(portaM); interact.push({ mesh: portaM, label: 'la porta dei grandi · torna dal fanciullo', view: null, porta: true, action: () => { if (inCasa && V.z > LZ - 5) ritorno(); } });

  /* ===================== PER IL SITO ===================== */
  const entry = view(at(.15, 1.6, 2.1), at(.12, 1.44, BZ)), boundsLanda = { x0: -RX + .4, x1: RX - .4, z0: -RZ + .45, z1: RZ - .45 }, boundsCasa = { x0: CX - LX, x1: CX + LX, z0: -LZ, z1: LZ }, camL = V3(), vuota = []; let hudT = 0, riti = 0; vesti(); BA.umore = 'fuori';
  const obj = {
    giro: 0, prede: () => vuota, volanti: () => vuota, arsenale: () => false, disarmato() { say(inCasa ? 'qui le armi vere non ci stanno. sei alto un dito' : 'le tue armi qui non ci sono'); }, Y, group: g, interact, nodes, entry, benvenuto: 'il fanciullo', spavento() { }, ambiente: 'cartone', get suono() { return null; },
    get bounds() { return inCasa ? boundsCasa : boundsLanda; }, get colliders() { return inCasa ? vuota : SO.scontri; },
    attiva(si) { inchiostroP.value = si ? 1 : 0; if (si) { vesti(); BA.umore = inCasa ? 'cerca' : 'fuori'; IR.r = IR.a = 3; } else { BA.zitta(); chiudiDialogo(); if (inCasa) chiudi(); BA.zitta(); giro++; passaggio = false; CA.annulla(); CA.mostra(false); BR.visible = false; } },
    /* la zona si disegna da sola: la penna (cartone/tratto.js) al posto dei filtri del sito */
    disegna(R, c, t) { PENNA.U.iride.value.set(IR.x, IR.y, IR.r); PENNA.disegna(R, scene, c, t, calmo); },
    update(t, dt, cam) {
      if (!g.visible) return; dt = min(dt, .05); tempo = t; if (cam) { camL.copy(cam.position); g.worldToLocal(camL); }
      if (IR.r !== IR.a) { const s = dt * IR.v; IR.r = IR.r < IR.a ? min(IR.a, IR.r + s * (.35 + IR.r)) : max(IR.a, IR.r - s * (.25 + IR.r)); if (IR.r === IR.a && IR.poi) { const f = IR.poi; IR.poi = null; f(); } }
      if (!inCasa) { BR.visible = false; luce.uL.value[0].set(0, 0, 0, 0); SO.anima(t, dt, camL, muove ? 2 : !!dialogo || hypot(camL.x - BX, camL.z - BZ) < 4.2); BA.batti(); if (dopoNo > 0) dopoNo -= dt; const v = hypot(camL.x - BX, camL.z - BZ); if (!dialogo && dopoNo <= 0 && v < 3.6 && !passaggio) parla(); if (dialogo && v > 7) chiudiDialogo(); return; }
      if (dlg.style.display !== 'none') chiudiDialogo(); if (!S) return;
      for (let i = coda.length - 1; i >= 0; i--) if ((coda[i].t -= dt) < 0) { const q = coda.splice(i, 1)[0]; if (q.g === giro) q.fn(); }
      const s0 = F.sotto(V.x, V.z, V.y); nascosto = s0; if (!CA.aperto) { ME.passo(t, dt); S.CO.passo(dt); } for (const q of bestie) { if (!passaggio && !presa) q.vai(t, dt); q.e.disegna(t, dt); } muoviConigli(t, passaggio ? min(dt, .02) : dt); if (cam) muoviRampino(dt);
      if (BU.qui) BU.t += dt; buco.visible = BU.qui; if (BU.qui) { buco.position.set(BU.x, BU.y, BU.z); const k = min(1, BU.t * 6); const gr = LU.stato === 'cade' && LU.t < 1 ? 1.45 : 1; buco.scale.set(k * gr * (1 + sin(t * 9) * .02), 1, k * gr); if (V.terra && nelBuco(V.x, V.y, V.z, .95) && !bloccato() && !volo) { V.cadi = .001; V.su = 0; BA.suona('cade'); CA.grida('AAAAH!', { dim: 1.6, ms: 700 }); } }
      if (tela > 0) tela -= dt; CA.tela(tela); if (giratT > 0) giratT -= dt;
      ctx.camera.getWorldDirection(DIR); SG.guarda(t, dt, { x: V.x, y: V.occhi + 1.6, z: V.z }, DIR, livello); luce.uL.value[0].set(V.x, V.occhi + 1.6, V.z, S.P.rovescio ? 7 : 5.5);
      // la tana
      const dt1 = hypot(V.x - S.tana.ax, V.z - S.tana.az); if (!bloccato() && dt1 < 1.7 && V.y < 1 && LU.stato !== 'conta') { if (presi === conigli.length) vinci(); else if (!S.detto || t - S.detto > 4) { S.detto = t; const m = conigli.length - presi; CA.grida(m === 1 ? 'manca un coniglio' : `mancano ${m} conigli`, { dim: 1.2, ms: 1500 }); } }
      // la musica, l'occhio, la paura
      const dl = hypot(LU.x - V.x, LU.z - V.z), vic = LU.stato === 'conta' || LU.stato === 'cade' ? 0 : cl(1 - dl / 18, 0, 1); let ro = 0; for (const q of bestie) if (q.e.tipo === 'mosca' && q.e.piatto <= 0) ro = max(ro, cl(1 - hypot(q.e.x - V.x, q.e.y - V.y - 1.5, q.e.z - V.z) / 9, 0, 1)); if (!CA.aperto) BA.batti(vic, passaggio ? 0 : ro); const cac = inCaccia(); PENNA.U.paura.value += ((cac ? .75 : presa ? .6 : vic > .55 && !nascosto ? (vic - .55) * .8 : 0) - PENNA.U.paura.value) * min(1, dt * 5); CA.occhio(LU.stato === 'conta' ? 0 : cac ? 1 : cl(LU.sospetto, 0, .95), t, cac); CA.muoviGrida(dt, ctx.camera);
      // le mani
      const st = ctx.viaggio.st; if (!presa) BR.visible = !CA.aperto; mano.aggiorna(dt, t, { yaw: st.yaw, pitch: st.pitch, vel: V.vel, aria: !V.terra, paura: cac ? .8 : 0, preso: V.cadi > 0 }); { const h = F.raggio({ x: V.x, y: V.occhi + 1.45, z: V.z }, DIR, 1.3), q = h ? cl((1.3 - h.t) / .9, 0, 1) : 0; riti += (q - riti) * min(1, dt * 12); BR.position.set(0, -.045 * riti, .12 * riti); } mano.palla.visible = false; if (mano.L.S.nome === 'gomitolo' && mano.L.S.mossa && mano.L.S.t > .1 && mano.L.S.t < .305) mano.palla.visible = true; mano.amo.visible = !mano.palla.visible;
      if ((mirT -= dt) < 0) { mirT = .16; const m = attivo() && !volo && !lancio ? mirino() : null; salibile = !!(m && (m.su && m.su.y > V.y + .5 || m.b)); CA.mira(!passaggio && !presa, salibile); }
      if ((hudT -= dt) < 0) { hudT = .15; CA.dice(passaggio || presa ? '' : LU.stato === 'conta' ? 'sta contando: <b>cerca i conigli bianchi</b>' : LU.stato === 'martella' ? '<b>reggiti!</b> o salta giù' : cac ? nascosto ? '<b>resta sotto</b>, lontano dal bordo' : '<b>ti ha visto!</b> vai sotto un mobile basso' : LU.stato === 'infila' ? '<b>la mano!</b> spostati, o pungila' : LU.stato === 'afferra' ? '<b>scansati!</b>' : LU.stato === 'spia' && nascosto ? '<b>non muoverti</b>' : presi === conigli.length ? '<b>corri alla tana!</b>' : nascosto ? 'qui sotto non ti vede' : ''); if (!telefono) CA.mani(passaggio || presa ? '' : `<span><kbd>clic</kbd>punge</span><span><kbd>destro</kbd>${salibile ? '<b style="color:#ffb03a;font-weight:400">sali!</b>' : 'rampino'}</span><span class="${BU.scorta || BU.qui ? '' : 'no'}"><kbd>G</kbd>${BU.qui ? 'riprendi il buco' : 'buco'}</span><span><kbd>spazio</kbd>salta</span><span><kbd>maiusc</kbd>corri</span>`); }
    }
  };
  /* per le prove (tools/, console) */
  window.__cartone = { obj, V, LU, lui, BU, PENNA, luce, CA, BA, get S() { return S; }, get F() { return F; }, get D() { return D; }, get conigli() { return conigli; }, get bestie() { return bestie; }, get inCasa() { return inCasa; }, get livello() { return livello; }, set livello(n) { livello = n; }, get vite() { return vite; }, get presa() { return presa; }, molla() { presa = null; LU.stato = 'guarda'; LU.t = 0; posa(PARTENZA[0], 0, PARTENZA[1], 0); }, get passaggio() { return passaggio; }, get sospetto() { return LU.sospetto; }, set sospetto(k) { LU.sospetto = k; }, ME, evento, get nascosto() { return nascosto; }, get presi() { return presi; }, inizia, prossima, vinci, preso, ritorno, posa, prendi, punge, rampino, buttaBuco, salta, motore, mirino, FR, parla, difficile, ordine: L => { ordine = L; }, IR };
  return obj;
}
