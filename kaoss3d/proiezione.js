/* =========================================================
   LA PROIEZIONE — una pagina vera del sito (Radio KaOsS live)
   proiettata su una tela della scena 3D.
   Stesso trucco degli schermi col video (schermi.js): la tela si
   dipinge del colore-chiave (magenta), il film di main.js la buca e
   dietro c'e' la pagina dentro un iframe, girata in prospettiva
   (matrix3d) esattamente sopra la tela. Quello che passa davanti
   (il bancone, i microfoni) la copre davvero.
   La pagina proiettata e' solo da guardare: niente clic, niente
   suono (si toccano la tela o il proiettore per entrarci davvero,
   col cabinato).

     const P = proiezione(ctx, mesh, w, h, url, { coperture })
     P.accendi(si)          quando si entra / si esce dalla stanza
     P.aggiorna(cam, renderer)   a ogni fotogramma
     P.visibile             se adesso si vede la pagina (non il materiale di riserva)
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

export function proiezione(ctx, mesh, w, h, url, opt = {}) {
  const CHIAVE = new THREE.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false, fog: false });
  const riserva = mesh.material;
  const W = 1280, H = Math.round(W * h / w);
  const strato = document.createElement('div');
  strato.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;display:none';
  const div = document.createElement('div');
  // la luce del proiettore: un po' slavata, piu' chiara al centro, coi bordi che sfumano
  div.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;pointer-events:none;overflow:hidden;background:#05040a;filter:contrast(1.08) saturate(.9) brightness(1.05)`;
  strato.appendChild(div); document.body.appendChild(strato);
  const coperture = opt.coperture || [];
  const ang = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]].map(([x, y]) => new THREE.Vector3(x, y, 0.002));
  const va = new THREE.Vector3(), vc = new THREE.Vector3(), centro = new THREE.Vector3(), normale = new THREE.Vector3(), ray = new THREE.Raycaster();
  let acceso = false, ifr = null, pronta = 0, vis = false, zitti = 0;

  // la pagina proiettata non deve suonare: e' dello stesso sito, quindi si puo' zittire da qui
  function zittisci() {
    try {
      const d = ifr && ifr.contentDocument; if (!d) return;
      d.querySelectorAll('audio,video').forEach(m => { m.muted = true; m.volume = 0; });
    } catch (e) { }
  }
  function carica() {
    if (ifr) return;
    div.innerHTML = `<iframe src="${url}" tabindex="-1" title="${opt.titolo || ''}" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000"></iframe>` +
      '<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.07),rgba(0,0,0,0) 55%,rgba(0,0,0,.45) 100%)"></div>' +
      '<div style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0 2px,transparent 2px 4px)"></div>';
    ifr = div.querySelector('iframe'); pronta = 0;
    ifr.addEventListener('load', () => { pronta = performance.now(); zittisci(); });
  }
  function spegni() { div.innerHTML = ''; ifr = null; pronta = 0; vis = false; mesh.material = riserva; }
  function accendi(si) {
    if (si === acceso) return; acceso = si;
    strato.style.display = si ? 'block' : 'none';
    if (si) { carica(); ctx.chiave && ctx.chiave(true); }
    else { spegni(); ctx.chiave && ctx.chiave(false); }
  }
  function posa(camera, rect) {
    const q = [];
    for (const p of ang) { va.copy(p); mesh.localToWorld(va); va.project(camera); if (va.z > 1 || va.z < -1) return false; q.push(rect.left + (va.x + 1) / 2 * rect.width, rect.top + (1 - va.y) / 2 * rect.height); }
    const m = matriceQuad(W, H, q); if (!m) return false; div.style.transform = m; return true;
  }
  function aggiorna(camera, renderer, dt = 0.016) {
    if (!acceso) return;
    if ((zitti -= dt) <= 0) { zitti = 1; zittisci(); }
    const cp = camera.position;
    mesh.updateWorldMatrix(true, false); mesh.getWorldPosition(centro); normale.set(0, 0, 1).transformDirection(mesh.matrixWorld);
    vc.copy(centro).sub(cp); const d = vc.length();
    let ok = mesh.visible && !!pronta && performance.now() - pronta > 400 && vc.dot(normale) < -0.02 * d;   // la pagina c'e' e la tela e' girata verso di te
    if (ok) { va.copy(centro).project(camera); ok = va.z < 1 && Math.abs(va.x) < 1.8 && Math.abs(va.y) < 1.8; }
    if (ok && coperture.length) { ray.set(cp, vc.normalize()); ray.near = 0; ray.far = Math.max(0.05, d - 0.15); ok = !ray.intersectObjects(coperture, false).length; }
    if (ok) ok = posa(camera, renderer.domElement.getBoundingClientRect());
    vis = ok; div.style.display = ok ? 'block' : 'none'; mesh.material = ok ? CHIAVE : riserva;
  }
  return { accendi, aggiorna, get visibile() { return vis; }, get acceso() { return acceso; } };
}
