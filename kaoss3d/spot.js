/* =========================================================
   LO SPOT DELL'OCCHIO sugli schermi dell'hangar.
   E' il video che sta nell'occhio di liminal.exe
   (liminal/presentazione.mp4): passa PRIMA dei video di YouTube.
   · da lontano gli schermi fanno solo la neve; il file si scarica la
     prima volta che ti avvicini, non prima
   · un solo <video> e una sola texture per tutti gli schermi: si
     carica una volta e vanno insieme per forza
   · se ti allontani torna la neve e lo spot si ferma; riparte da li'
   · finito (o se non arriva) chiama opt.fine: parte YouTube
   ========================================================= */
import * as THREE from 'three';

const SRC = new URL('../liminal/presentazione.mp4?v=2', import.meta.url).href;   // lo stesso indirizzo di liminal/avvio.js: se l'hai gia' visto e' in memoria
const ENTRA = 12, ESCE = 15;             // metri dallo schermo piu' vicino: si accende, si spegne
const VICINO = 2.5, LONTANO = 15;        // il suono: come schermi.js
const PAZIENZA = 20;                     // secondi di neve davanti agli schermi, poi si passa a YouTube

export function spotOcchio(opt = {}) {
  const entra = opt.entra || ENTRA, esce = opt.esce || ESCE, lontano = Math.max(LONTANO, opt.lontano || esce);
  const schermi = [], p = new THREE.Vector3();
  let v = null, tex = null, mat = null, vicino = false, visibile = false, finito = false, attivo = false, gesto = false, senzaSuono = false, inPlay = false, attesa = 0, volT = 0;
  const alGesto = () => { gesto = true; senzaSuono = false; };
  addEventListener('pointerdown', alGesto, true); addEventListener('keydown', alGesto, true);

  /* uno schermo: il video lo riempie ritagliato, non stirato (la texture e' una per tutti: si ritaglia nelle UV) */
  function aggiungi(mesh, w, h) {
    const k = (w / h) / (16 / 9), uv = mesh.geometry.attributes.uv, su = Math.min(1, k), sv = Math.min(1, 1 / k);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * su, 0.5 + (uv.getY(i) - 0.5) * sv);
    schermi.push({ mesh, neve: mesh.material });
  }
  function mostra(si) {
    if (si === visibile) return; visibile = si;
    schermi.forEach(S => { S.mesh.material = si ? mat : S.neve; });
  }
  function carica() {
    v = document.createElement('video');
    v.playsInline = true; v.preload = 'auto'; v.volume = 0;
    v.addEventListener('ended', chiudi); v.addEventListener('error', chiudi);
    v.src = SRC;
    tex = new THREE.VideoTexture(v); tex.colorSpace = THREE.SRGBColorSpace;
    mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }
  function suona() {
    if (inPlay || !v.paused) return;
    v.muted = !gesto || senzaSuono; inPlay = true;
    v.play().catch(e => { if (e && e.name === 'NotAllowedError') senzaSuono = true; }).finally(() => { inPlay = false; if (v && (!attivo || !vicino)) v.pause(); });
  }
  function chiudi() {
    if (finito) return; finito = true;
    mostra(false);
    removeEventListener('pointerdown', alGesto, true); removeEventListener('keydown', alGesto, true);
    if (v) { v.removeEventListener('ended', chiudi); v.removeEventListener('error', chiudi); v.pause(); v.removeAttribute('src'); v.load(); tex.dispose(); mat.dispose(); v = null; }
    opt.fine && opt.fine();
  }
  function attiva(si) {
    attivo = si;
    if (!si && !finito) { vicino = false; mostra(false); if (v) v.pause(); }
  }
  function aggiorna(cam, dt) {
    if (finito || !attivo || !schermi.length) return;
    let d = Infinity;
    for (const S of schermi) d = Math.min(d, S.mesh.getWorldPosition(p).distanceTo(cam.position));
    const ora = d < (vicino ? esce : entra);
    if (ora !== vicino) { vicino = ora; if (!ora) { mostra(false); if (v) v.pause(); } }
    if (!vicino) return;
    if (!v) carica();
    suona();
    const pronto = v.readyState >= 2 && v.videoWidth > 0 && (visibile || v.currentTime > 0);
    if (pronto) { mostra(true); attesa = 0; }
    else if ((attesa += dt) > PAZIENZA) { chiudi(); return; }
    if ((volT -= dt) > 0) return; volT = 0.1;
    const k = Math.min(1, Math.max(0, 1 - (d - VICINO) / (lontano - VICINO)));
    v.volume = (opt.volume != null ? opt.volume : 0.3) * k * k;
    if (gesto && !senzaSuono && v.muted) v.muted = false;
  }
  return { aggiungi, attiva, aggiorna, chiudi, get finito() { return finito; }, get visibile() { return visibile; }, get tex() { return finito ? null : tex; }, get video() { return v; } };
}
