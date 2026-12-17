/* =========================================================
   ENTRARE NEL CABINATO — per ogni computer e cabinato del sito 3D.
   Tocchi lo schermo: la camera si avvicina piano fino a lui, lo
   schermo si allarga e diventa tutta la vista (il gioco 2D, il sito,
   la radio, dentro un iframe: non si lascia mai la pagina 3D).
   Per uscire: «esci ✕», Esc, oppure INDIETRO (del browser o del
   telefono): lo schermo si richiude nel cabinato e la camera si
   allontana, fino a dove eri. Niente ricaricamenti, niente schermate
   d'ingresso.

     entraNelCabinato(ctx, { schermo, url, titolo, vicino, onMessaggio })
       schermo: la mesh dello schermo (ci si mette davanti, lungo la sua normale)
       vicino:  a che distanza dallo schermo si ferma la camera (m)
       onMessaggio(data, chiudi): i messaggi che manda la pagina dentro
   ========================================================= */
import * as THREE from 'three';

let aperto = null;
const P = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3();
const liscia = k => k * k * (3 - 2 * k);

// la camera va da A a B in `dur` secondi (posizione e sguardo), poi fatto()
function vola(ctx, da, a, dur, fatto) {
  const cam = ctx.camera, st = ctx.viaggio.st, t0 = performance.now();
  let y0 = da.yaw, y1 = a.yaw; while (y1 - y0 > Math.PI) y1 -= Math.PI * 2; while (y1 - y0 < -Math.PI) y1 += Math.PI * 2;
  const passo = () => {
    const k = Math.min(1, (performance.now() - t0) / (dur * 1000)), e = liscia(k);
    cam.position.lerpVectors(da.pos, a.pos, e);
    st.yaw = y0 + (y1 - y0) * e; st.pitch = da.pitch + (a.pitch - da.pitch) * e;
    if (k < 1) requestAnimationFrame(passo); else fatto && fatto();
  };
  requestAnimationFrame(passo);
}

export function entraNelCabinato(ctx, { schermo, url, titolo = '', vicino = 0.75, onMessaggio } = {}) {
  if (aperto || !schermo) return;
  const st = ctx.viaggio.st, cam = ctx.camera;
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
  ctx.audio && ctx.audio.claim && ctx.audio.claim('video');
  ctx.viaggio.enable(false);
  // dove sei adesso (per tornarci), e davanti allo schermo
  const prima = { pos: cam.position.clone(), yaw: st.yaw, pitch: st.pitch };
  schermo.updateWorldMatrix(true, false);
  schermo.getWorldPosition(P); schermo.getWorldQuaternion(Q); N.set(0, 0, 1).applyQuaternion(Q).normalize();
  // la normale deve guardare verso di te (alcuni schermi sono girati)
  if (V.copy(prima.pos).sub(P).dot(N) < 0) N.negate();
  const dove = P.clone().addScaledVector(N, vicino);
  const d = P.clone().sub(dove);
  const davanti = { pos: dove, yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };

  const w = document.createElement('div');
  w.style.cssText = 'position:fixed;inset:0;z-index:40;background:#000;opacity:0;pointer-events:none;transform:scale(.18);transition:opacity .45s, transform .55s cubic-bezier(.2,.8,.2,1)';
  w.innerHTML = '<iframe allow="autoplay; gyroscope; accelerometer; gamepad; camera; fullscreen" style="width:100%;height:100%;border:0;display:block;background:#000"></iframe>' +
    '<div aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.14) 0 1px,transparent 1px 3px);opacity:.5"></div>' +
    '<button type="button" aria-label="esci dal cabinato" style="position:fixed;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:2;font:15px Consolas,monospace;background:#c4211c;color:#fff;border:0;padding:6px 12px;cursor:pointer;touch-action:manipulation">esci ✕</button>';
  const fr = w.querySelector('iframe'); fr.title = titolo;
  let voluta = ''; try { voluta = new URL(url, location.href).pathname; } catch (e) { }
  document.body.appendChild(w);
  const stato = { w, fr, voce: null, chiuso: false, prima };
  aperto = stato;

  // 1. la camera si avvicina al cabinato; 2. lo schermo si allarga e diventa tutto
  vola(ctx, prima, davanti, 0.85, () => {
    if (stato.chiuso) return;
    fr.src = url;
    ctx.onWindowOpen && ctx.onWindowOpen();
    ctx.viaggio.enable(false);
    w.style.pointerEvents = 'auto'; w.style.opacity = '1'; w.style.transform = 'scale(1)';
    setTimeout(() => { if (!stato.chiuso) { ctx.pausa = true; try { fr.focus(); } catch (e) { } } }, 600);   // il 3D dietro si ferma: il telefono respira
  });
  if (window.Storia) stato.voce = window.Storia.apri(() => chiudi(true));   // INDIETRO (browser o telefono): si esce dal cabinato
  if (titolo) ctx.say && ctx.say(titolo);

  // se la pagina dentro prova ad andarsene dal sito (torna al sito, a liminal.exe, al 3D): si esce dal cabinato
  fr.addEventListener('load', () => {
    // (la pagina che si e' aperta apposta, come RadioKaoSs/index.html, non conta: quella si resta a guardarla)
    try { const p = fr.contentWindow.location.pathname; if (p !== voluta && (/(^|\/)(index|sito|radio-kaoss)\.html$/.test(p) || p === '/')) chiudi(); } catch (e) { }
  });
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); chiudi(); } };
  const onMsg = e => { if (onMessaggio) onMessaggio(e.data, chiudi); };
  addEventListener('keydown', onKey, true); addEventListener('message', onMsg);
  w.querySelector('button').addEventListener('click', () => chiudi());

  function chiudi(daStoria) {
    if (stato.chiuso) return; stato.chiuso = true;
    removeEventListener('keydown', onKey, true); removeEventListener('message', onMsg);
    if (stato.voce && daStoria !== true && window.Storia) window.Storia.chiuso(stato.voce);
    ctx.pausa = false;
    // lo schermo si richiude nel cabinato, poi la camera si allontana fino a dove eri
    w.style.pointerEvents = 'none'; w.style.transform = 'scale(.18)'; w.style.opacity = '0';
    setTimeout(() => { fr.src = 'about:blank'; w.remove(); }, 560);
    const ora = { pos: cam.position.clone(), yaw: st.yaw, pitch: st.pitch };
    setTimeout(() => vola(ctx, ora, prima, 0.8, () => { ctx.viaggio.enable(true); ctx.viaggio.align && ctx.viaggio.align(); ctx.onWindowClose && ctx.onWindowClose(); aperto = null; }), 250);
  }
  stato.chiudi = chiudi;
  return stato;
}
export const cabinatoAperto = () => !!aperto;
