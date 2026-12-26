/* =========================================================
   GLI SCHERMI COL VIDEO VERO (YouTube) dentro la scena 3D.
   Lo schermo e' dipinto di un colore-chiave (magenta) e il film di
   main.js lo buca: dietro la tela c'e' il riquadro col video, girato
   in prospettiva (matrix3d) esattamente sopra lo schermo.

   Perche' due video non si sovrappongano mai:
   · ogni schermo ha il SUO riquadro e il SUO video (non si scambiano)
   · un riquadro si mostra solo se lo schermo si vede davvero: davanti
     alla camera, girato verso di te, non coperto da un muro
   · i riquadri sono ordinati per distanza: il piu' vicino sta sopra
   · il riquadro e' tagliato al bordo dello schermo (overflow hidden)
   Gli schermi sono muti, tranne con opt.audio (l'atrio): li' il suono
   esce SOLO dallo schermo piu' vicino (due insieme farebbero l'eco),
   leggero, e sale man mano che ti avvicini (opt.volume = il massimo).
   Con opt.voce = n il suono esce sempre dallo schermo n (e lui fa da
   orologio per gli altri): un solo audio, che non salta.
   opt.vicino, opt.lontano: i metri dove il suono e' pieno e dove finisce
   (uno schermo grande come un palazzo si sente da piu' lontano).
   opt.zitto = () => true: per adesso muto (la festa in piazza).
   aggiungi(..., { cielo: true }): lo schermo grande come il cielo (piazza/cielo.js).
   E' larghissimo: quando ti giri un pezzo finisce dietro le spalle, e lo si posa con
   la matrice intera invece che coi quattro angoli. Sul telefono prende uno dei due posti.

   IL GIRO (opt.giro = [id, id, ...]): tutti gli schermi mostrano la
   STESSA pubblicita' nello stesso momento; quando finisce passano
   tutti insieme alla prossima, e dopo l'ultima si ricomincia. Il primo
   schermo acceso fa da orologio, gli altri lo seguono.
   ========================================================= */
import * as THREE from 'three';

function matriceQuad(w, h, q) {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1; if (Math.abs(det) < 1e-9) return null;
  const a13 = (dx3 * dy2 - dx2 * dy3) / det, a23 = (dx1 * dy3 - dx3 * dy1) / det;
  const a11 = x1 - x0 + a13 * x1, a21 = x3 - x0 + a23 * x3, a12 = y1 - y0 + a13 * y1, a22 = y3 - y0 + a23 * y3;
  return `matrix3d(${a11 / w},${a12 / w},0,${a13 / w},${a21 / h},${a22 / h},0,${a23 / h},0,0,1,0,${x0},${y0},0,1)`;
}

export function schermiVideo(ctx, opt = {}) {
  const CHIAVE = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false, fog: false });
  const strato = document.createElement('div'); strato.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;display:none'; document.body.appendChild(strato);
  const lista = [];
  const coperture = opt.coperture || [];   // le cose che coprono uno schermo (i muri)
  const va = new THREE.Vector3(), vc = new THREE.Vector3(), ray = new THREE.Raycaster();
  let acceso = false, gesto = false, volT = 0;
  /* QUANTI VIDEO INSIEME. Ogni riquadro e' un lettore YouTube intero: 17 insieme fanno finire la memoria grafica
     del telefono, e sul computer bloccano la scena. Sul telefono se ne accendono due (uno solo dopo un crollo), sul
     computer tre: quelli che vedi piu' grandi. Gli altri fanno la neve, e prendono il video quando ti avvicini */
  const MAX = window.leggero3D ? 1 : matchMedia('(pointer: coarse)').matches ? 2 : 3;
  let postiT = 0;
  const avanti = new THREE.Vector3();
  function guarda(S, camera) { S.mesh.updateWorldMatrix(true, false); S.mesh.getWorldPosition(centro).sub(camera.position).normalize(); return centro.dot(camera.getWorldDirection(avanti)) > 0.05; }
  function posti(camera, dt) {
    if (MAX === Infinity || (postiT -= dt) > 0) return; postiT = 0.6;
    for (const S of lista) {
      S.punti = 0; if (S.rotto || !S.mesh.visible) continue;
      if (S.cielo) { S.punti = guarda(S, camera) ? 2 : 0.05; continue; }   // se non lo guardi tiene il posto, ma chi e' grande e vicino glielo puo' prendere
      S.mesh.updateWorldMatrix(true, false); S.mesh.getWorldPosition(centro); normale.set(0, 0, 1).transformDirection(S.mesh.matrixWorld);
      vc.copy(centro).sub(camera.position); const d = Math.max(0.5, vc.length()), fac = -vc.dot(normale) / d; if (fac < 0.05) continue;
      va.copy(centro).project(camera); if (va.z > 1 || Math.abs(va.x) > 1.2 || Math.abs(va.y) > 1.2) continue;
      if (coperture.length) { ray.set(camera.position, vc.normalize()); ray.near = 0; ray.far = Math.max(0.05, d - 0.12); if (ray.intersectObjects(coperture, false).length) continue; }
      S.punti = S.w * S.h * fac / (d * d);
    }
    const accesi = lista.filter(S => S.ifr), nuovo = lista.filter(S => !S.ifr && !S.rotto && S.punti > 0).sort((a, b) => b.punti - a.punti)[0];
    if (!nuovo) return;   // uno alla volta: mai due lettori che nascono insieme
    if (accesi.length < MAX) { carica(nuovo); return; }
    const peggio = accesi.sort((a, b) => a.punti - b.punti)[0];
    if (nuovo.punti > peggio.punti * 2.5) { spegni(peggio); carica(nuovo); }
  }
  addEventListener('pointerdown', () => { gesto = true; }, true); addEventListener('keydown', () => { gesto = true; }, true);

  const comanda = (S, func, args = []) => { try { if (S.ifr && S.ifr.contentWindow) S.ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); } catch (e) { } };
  addEventListener('message', e => {
    if (!acceso || typeof e.data !== 'string' || e.data[0] !== '{') return;
    const S = lista.find(q => q.ifr && q.ifr.contentWindow === e.source); if (!S) return;
    try {
      const d = JSON.parse(e.data);
      if (d.event === 'onReady' || d.event === 'initialDelivery' || d.event === 'infoDelivery') { if (!S.pronto) { S.pronto = true; S.vol = -1; riprendi(S); } }
      // un video che non si puo' vedere (tolto, privato, non incorporabile): si salta al prossimo, lo schermo non resta nero
      if (d.event === 'onError') { S.errori = (S.errori || 0) + 1; S.gira = false; if (S.errori < 30) { comanda(S, 'nextVideo'); comanda(S, 'playVideo'); } }
      if (d.info && d.info.playerState === 1) S.gira = true;
      if (d.info) { if (typeof d.info.playlistIndex === 'number' && d.info.playlistIndex >= 0) S.idx = d.info.playlistIndex; if (typeof d.info.currentTime === 'number') { S.tempo = d.info.currentTime; S.tempoA = performance.now(); } }
    } catch (er) { }
  });

  /* uno schermo: la mesh (un piano, centrato, che guarda +z), la sua misura, il video, il materiale quando non c'e' il video */
  function aggiungi(mesh, w, h, id, mat, titolo = '', px = 480, { cielo = false } = {}) {
    const W = px, H = Math.round(W * h / w);
    const div = document.createElement('div'); div.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;pointer-events:none;display:none;overflow:hidden;background:#05040a;filter:${cielo ? 'contrast(1.12) brightness(1.18) saturate(.92)' : 'contrast(1.15) saturate(.85) sepia(.15)'}`; strato.appendChild(div);
    const S = { mesh, w, h, W, H, id, mat: mat || mesh.material, titolo, div, cielo, ifr: null, pronto: false, vivo: false, rotto: false, vol: -1, d: 99, vis: false, ang: [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([x, y]) => new THREE.Vector3(x, y, 0.002)) };
    lista.push(S); if (acceso && MAX === Infinity) carica(S); return S;
  }
  function carica(S) {
    if (S.rotto || S.ifr) return;
    const giro = opt.giro && opt.giro.length ? opt.giro : null;
    // se lo schermo era gia' acceso prima, riparte da dove era rimasto (il primo video del giro: subito col parametro start)
    const R = S.ricordo ? Object.assign({}, S.ricordo) : null; S.riprendi = R;
    const src = `https://www.youtube-nocookie.com/embed/${giro ? giro[0] : S.id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${giro ? giro.join(',') : S.id}&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    // il video riempie lo schermo ritagliato (non stirato), un po' piu' grande: i bordi di YouTube restano fuori
    let w0 = S.H * 16 / 9, h0 = S.H; if (w0 < S.W) { w0 = S.W; h0 = S.W * 9 / 16; } w0 *= 1.12; h0 *= 1.12;
    S.div.innerHTML = `<iframe src="${src}" allow="autoplay; encrypted-media" tabindex="-1" title="${S.titolo}" style="position:absolute;border:0;width:${w0}px;height:${h0}px;left:${(S.W - w0) / 2}px;top:${(S.H - h0) / 2}px"></iframe>${S.cielo ? '' : '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.2) 0 2px,transparent 2px 4px)"></div>'}`;
    S.ifr = S.div.querySelector('iframe'); S.pronto = false; S.gira = false; S.tCarica = 0;
    S.ifr.addEventListener('load', () => { S.tCarica = performance.now(); const asc = () => S.ifr && S.ifr.contentWindow && S.ifr.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 's' + lista.indexOf(S), channel: 'widget' }), '*'); asc(); setTimeout(asc, 700); setTimeout(asc, 2000); });
  }
  /* IL SEGNO: quando esci dalla stanza lo schermo si spegne, ma si ricorda dov'era (quale video del giro,
     a che secondo). Quando torni riparte da li', non da capo. */
  function ricorda(S) {
    if (!S.ifr || S.tempo == null) return;
    const t = S.tempo + (S.gira ? (performance.now() - (S.tempoA || performance.now())) / 1000 : 0);
    S.ricordo = { idx: S.idx || 0, tempo: Math.max(0, t) };
  }
  function riprendi(S) {
    const R = S.riprendi; if (!R) return; S.riprendi = null;
    S.idx = R.idx; S.tempo = R.tempo; S.tempoA = performance.now(); S.salta = 3; S.attesa = performance.now() + (R.idx > 0 ? 1800 : 900);   // intanto resta la neve: non si vede l'inizio
    if (R.idx > 0) { comanda(S, 'playVideoAt', [R.idx]); setTimeout(() => { comanda(S, 'seekTo', [R.tempo + 0.9, true]); comanda(S, 'playVideo'); }, 900); }
    else { comanda(S, 'seekTo', [R.tempo, true]); comanda(S, 'playVideo'); }
  }
  function spegni(S) { ricorda(S); S.div.innerHTML = ''; S.div.style.display = 'none'; S.ifr = null; S.pronto = false; S.vis = S.vivo = false; if (S.mesh.material === CHIAVE) S.mesh.material = S.mat; }
  function accendi(si) {
    if (!window.videoEsterni) return;
    if (si === acceso) return; acceso = si;
    strato.style.display = si ? 'block' : 'none';
    if (si) { postiT = 0.8; if (MAX === Infinity) lista.forEach(carica); ctx.chiave && ctx.chiave(true); }
    else { lista.forEach(spegni); ctx.chiave && ctx.chiave(false); }
  }
  // lo schermo rotto: il video si ferma e se ne va, resta il vetro spaccato
  function rompi(S, matRotto) { if (S.rotto) return; S.rotto = true; comanda(S, 'stopVideo'); spegni(S); S.mat = matRotto || S.mat; S.mesh.material = S.mat; }
  // lo schermo che si riaccende (con un altro video)
  function ripara(S, id, mat) { S.rotto = false; if (id) S.id = id; if (mat) S.mat = mat; S.mesh.material = S.mat; if (acceso && MAX === Infinity) carica(S); }

  /* la matrice intera: dal riquadro (in pixel) allo schermo, passando dalla telecamera. Quello che sta dietro resta dietro (w negativo) */
  const MM = new THREE.Matrix4(), VP = new THREE.Matrix4();
  function posaCielo(S, camera, rect) {
    const e = MM.multiplyMatrices(VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), S.mesh.matrixWorld).elements, a = S.w / S.W, b = -S.h / S.H, r = [];
    for (let c = 0; c < 3; c++) {
      const q = i => c === 0 ? e[i] * a : c === 1 ? e[4 + i] * b : e[12 + i] - e[i] * S.w / 2 + e[4 + i] * S.h / 2, w = q(3);
      r.push((q(0) + w) / 2 * rect.width + w * rect.left, (w - q(1)) / 2 * rect.height + w * rect.top, w);
    }
    const n = Math.abs(r[8]) > 1 ? Math.abs(r[8]) : 1; S.div.style.transform = `matrix3d(${r[0] / n},${r[1] / n},0,${r[2] / n},${r[3] / n},${r[4] / n},0,${r[5] / n},0,0,1,0,${r[6] / n},${r[7] / n},0,${r[8] / n})`; return true;
  }
  function posa(S, camera, rect) {
    const q2 = [];
    for (const p of S.ang) { va.copy(p); S.mesh.localToWorld(va); va.project(camera); if (va.z > 1 || va.z < -1) return false; q2.push(rect.left + (va.x + 1) / 2 * rect.width, rect.top + (1 - va.y) / 2 * rect.height); }
    const m = matriceQuad(S.W, S.H, q2); if (!m) return false; S.div.style.transform = m; return true;
  }
  const normale = new THREE.Vector3(), centro = new THREE.Vector3();
  function aggiorna(camera, renderer, dt) {
    if (!acceso) return;
    posti(camera, dt || 0.016);
    const rect = renderer.domElement.getBoundingClientRect(), cp = camera.position, visti = [];
    for (const S of lista) {
      if (S.rotto || !S.ifr) continue;
      S.mesh.updateWorldMatrix(true, false); S.mesh.getWorldPosition(centro); normale.set(0, 0, 1).transformDirection(S.mesh.matrixWorld);
      vc.copy(centro).sub(cp); S.d = vc.length();
      S.vivo = !(((!(S.pronto && S.gira) && !(S.tCarica && performance.now() - S.tCarica > 5000)) || (S.attesa && performance.now() < S.attesa)));   // il video e' partito davvero
      if (S.cielo) { S.d = lista[0].mesh.getWorldPosition(centro).distanceTo(cp);   // il suono si sente come se venisse dal muro
        const su = S.mesh.visible && S.vivo && guarda(S, camera) && posaCielo(S, camera, rect); S.vis = su; S.div.style.display = su ? 'block' : 'none'; if (su) visti.push(S); continue; }
      let ok = S.mesh.visible && vc.dot(normale) < -0.02 * S.d;   // girato verso di te
      if (ok) { va.copy(centro).project(camera); ok = va.z < 1 && Math.abs(va.x) < 1.6 && Math.abs(va.y) < 1.6; }
      if (ok && coperture.length) { ray.set(cp, vc.normalize()); ray.near = 0; ray.far = Math.max(0.05, S.d - 0.12); ok = !ray.intersectObjects(coperture, false).length; }
      if (ok) ok = posa(S, camera, rect);
      if (ok && !S.vivo) { S.div.style.display = 'none'; S.mesh.material = S.mat; S.vis = false; continue; }   // finche' il video non parte: la neve
      S.vis = ok; S.div.style.display = ok ? 'block' : 'none'; S.mesh.material = ok ? CHIAVE : S.mat;
      if (ok) visti.push(S);
    }
    visti.sort((a, b) => (b.cielo ? 1e9 : b.d) - (a.cielo ? 1e9 : a.d)).forEach((S, i) => { S.div.style.zIndex = String(i + 1); });
    if (opt.giro) sincronizza(dt);
    if (opt.audio) { audio(dt); return; }
    // gli schermi sono muti: ogni tanto si ripete «mute» (se il player si fosse riacceso col suono)
    volT -= dt; if (volT <= 0) { volT = 2; for (const S of lista) if (S.pronto && !S.rotto) comanda(S, 'mute'); }
  }
  /* il suono che viene dallo schermo: solo il piu' vicino suona, il volume segue la distanza
     (pieno entro VICINO metri, zero oltre LONTANO), a scalini per non mandare troppi comandi */
  const VICINO = opt.vicino || 2.5, LONTANO = opt.lontano || 15;
  let audT = 0;
  function audio(dt) {
    audT -= dt; if (audT > 0) return; audT = 0.15;
    volT -= 0.15; const ripeti = volT <= 0; if (ripeti) volT = 2;   // ogni due secondi si ripete tutto: un video nuovo del giro puo' ripartire muto
    let vic = null;
    for (const S of lista) if (S.pronto && !S.rotto && S.ifr && (!vic || S.d < vic.d)) vic = S;
    // opt.voce: il suono viene sempre da quello schermo (un solo audio, niente salti); il volume segue lo schermo piu' vicino
    const dist = vic ? vic.d : 99, voce = opt.voce != null ? lista[opt.voce] : null;
    if (voce && voce.pronto && !voce.rotto && voce.ifr) vic = voce;
    const max = Math.round(100 * (opt.volume != null ? opt.volume : 0.3));
    for (const S of lista) {
      if (!S.pronto || S.rotto || !S.ifr) continue;
      let v = 0;
      if (S === vic && gesto && !document.hidden && !(opt.zitto && opt.zitto())) { const k = Math.min(1, Math.max(0, 1 - ((voce ? dist : S.d) - VICINO) / (LONTANO - VICINO))); v = Math.round(max * k * k / 2) * 2; }
      if (v === S.vol && !ripeti) continue;
      if (v <= 0) comanda(S, 'mute'); else { comanda(S, 'unMute'); comanda(S, 'setVolume', [v]); }
      S.vol = v;
    }
  }
  // il giro: il primo schermo acceso e' l'orologio; chi e' su un'altra pubblicita' (o indietro di piu' di due secondi) lo raggiunge
  let sincT = 0;
  function sincronizza(dt) {
    sincT -= dt; if (sincT > 0) return; sincT = 1;
    const vivi = lista.filter(S => S.pronto && !S.rotto && S.ifr);
    const v0 = opt.voce != null ? lista[opt.voce] : null;   // l'orologio e' lo schermo che suona: il suono non salta mai
    const capo = (v0 && vivi.includes(v0) && v0.idx != null && v0.tempo != null) ? v0 : vivi.find(S => S.idx != null && S.tempo != null); if (!capo) return;
    const ora = capo.tempo + (performance.now() - capo.tempoA) / 1000;
    for (const S of vivi) {
      if (S === capo) continue;
      if (S.idx !== capo.idx) { comanda(S, 'playVideoAt', [capo.idx]); S.idx = capo.idx; S.tempo = 0; S.tempoA = performance.now(); S.salta = 2; continue; }
      if (S.salta > 0) { S.salta--; continue; }
      const suo = S.tempo != null ? S.tempo + (performance.now() - S.tempoA) / 1000 : 0;
      if (Math.abs(suo - ora) > 2) { comanda(S, 'seekTo', [ora + 0.4, true]); S.tempo = ora + 0.4; S.tempoA = performance.now(); S.salta = 2; }
    }
  }
  const pausa = si => lista.forEach(S => comanda(S, si ? 'pauseVideo' : 'playVideo'));
  return { lista, aggiungi, accendi, rompi, ripara, aggiorna, pausa, CHIAVE, get acceso() { return acceso; } };
}
