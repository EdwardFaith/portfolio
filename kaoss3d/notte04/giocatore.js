/* NOTTE 04 · CHI GIOCA: camminare, correre, saltare (due volte), scattare, aggrapparsi, il gancio.
   Sostituisce il passo del sito (viaggio.st.motore) nel mondo fuori e nel labirinto di Lucidus: le altre stanze restano come sono.
   confini: fin dove si va · marcia: quanto si corre (nei corridoi meno che in strada) · tetto: quanto in alto arrivano i piedi. */
import * as T from 'three';

const OCCHI = 1.62;
export function creaGiocatore({ C, Y, ctx, A, suono, pot, confini: CONFINI, marcia: { cammina = 4.3, corre = 7, scatto = 19 } = {}, tetto = Infinity }) {
  const st = ctx.viaggio.st, cam = ctx.camera;
  const P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, aTerra: true, salti: 0, coyote: 0, scattoT: 0, ricarica: [0, 0], gancio: null, bersaglio: null, inAria: 0, vel: 0, corre: false, luogo: '', spinta: { x: 0, z: 0 }, occhio: new T.Vector3(), passi: 0, invuln: 0 };
  const ultima = new T.Vector3(1e9, 0, 0), dir = new T.Vector3(), v = new T.Vector3();
  let premuto = 0;
  P.salta = () => { premuto = .14; };
  P.scatta = () => {
    const i = P.ricarica[0] <= 0 ? 0 : pot.scatto && P.ricarica[1] <= 0 ? 1 : -1; if (i < 0 || P.gancio || A.morto) return;
    const K = st.keys; let f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - st.joy.y, s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + st.joy.x; if (Math.hypot(f, s) < .15) f = 1;
    const l = Math.hypot(f, s), sy = Math.sin(st.yaw), cy = Math.cos(st.yaw); f /= l; s /= l; P.dx = -sy * f + cy * s; P.dz = -cy * f - sy * s; P.scattoT = .19; P.invuln = .26; P.ricarica[i] = 1.25; suono('scatto');
  };
  P.aggancia = () => { if (!P.bersaglio || P.gancio || A.morto) return; P.gancio = { ...P.bersaglio, t: 0 }; suono('gancio'); };
  P.colpisci = (dx, dz, f) => { P.vx += dx * f; P.vz += dz * f; P.vy = Math.max(P.vy, f * .35); };
  P.vai = (x, y, z, yaw = st.yaw, pitch = 0) => { P.vx = P.vy = P.vz = 0; P.gancio = null; ctx.viaggio.place([x, Y + y + OCCHI, z], yaw, pitch); adotta(); };
  function adotta() { P.x = cam.position.x; P.z = cam.position.z; P.y = cam.position.y - Y - OCCHI; P.vx = P.vy = P.vz = 0; P.gancio = null; ultima.copy(cam.position); }
  const ancoraQui = () => ultima.distanceToSquared(cam.position) < 100;   // nessuno ci ha spostati di colpo
  const libero = (x, z) => !C.ostacolo(x, z, P.y, 1.66, .32, .55);

  /* chiamata da viaggio.js al posto del passo normale */
  function motore(dt, f, s) {
    if (!ancoraQui()) { const q0 = cam.position.y - Y; if (q0 < -25 || q0 > 28) return; }   // ci hanno portati in un'altra stanza: la fisica di qui non c'entra piu'
    if (ultima.distanceToSquared(cam.position) > .0004) adotta();   // qualcuno ci ha spostati (una porta, la mappa)
    const K = st.keys, joy = Math.hypot(st.joy.x, st.joy.y), l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    P.corre = l > .1 && ((K.ShiftLeft || K.ShiftRight) || joy > .86) && f > -.2 && !A.miraSu;
    const vmax = (A.miraSu ? 2.5 : P.corre ? corre : cammina), sy = Math.sin(st.yaw), cy = Math.cos(st.yaw), tx = (-sy * f + cy * s) * vmax, tz = (-cy * f - sy * s) * vmax;
    const k = 1 - Math.exp(-dt * (P.aTerra ? (l > .1 ? 11 : 14) : 3.2)); P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k;
    for (let i = 0; i < 2; i++) P.ricarica[i] = Math.max(0, P.ricarica[i] - dt); P.invuln = Math.max(0, P.invuln - dt); premuto -= dt;
    if (P.gancio) {   // il volo: si passa sopra gli spigoli, si arriva col saltello
      const G = P.gancio; G.t += dt; v.set(G.x - P.x, G.y + .25 - P.y, G.z - P.z); const d = v.length(), sp = Math.min(34, 9 + G.t * 60); v.divideScalar(d || 1); const m = Math.min(d, sp * dt); P.x += v.x * m; P.y += v.y * m; P.z += v.z * m;
      if (d < 1.1 || G.t > 3) { P.gancio = null; P.vx = v.x * 3; P.vz = v.z * 3; P.vy = 3.4; P.salti = 1; }
    } else {
      let vx = P.vx, vz = P.vz; if (P.scattoT > 0) { P.scattoT -= dt; vx = P.dx * scatto; vz = P.dz * scatto; P.vy = Math.max(P.vy, 0); if (P.scattoT <= 0) { P.vx = P.dx * corre; P.vz = P.dz * corre; } }
      const passi = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .22)), d = dt / passi; let urto = null;
      for (let i = 0; i < passi; i++) {
        const nx = P.x + vx * d, nz = P.z + vz * d, dentro = !libero(P.x, P.z);
        if (dentro || libero(nx, nz)) { P.x = nx; P.z = nz; } else if (libero(nx, P.z)) { P.x = nx; urto = C.ostacolo(P.x, nz, P.y, 1.66, .32, .55); } else if (libero(P.x, nz)) { P.z = nz; urto = C.ostacolo(nx, P.z, P.y, 1.66, .32, .55); } else { urto = C.ostacolo(nx, nz, P.y, 1.66, .32, .55); break; }
        if (dentro) { P.x = Math.max(CONFINI.x0 + .6, Math.min(CONFINI.x1 - .6, P.x)); P.z = Math.max(CONFINI.z0 + .6, Math.min(CONFINI.z1 - .6, P.z)); }
      }
      // il bordo raggiungibile con le mani: ci si tira su
      if (urto && !P.aTerra && l > .3 && urto.y1 - P.y < 1.75 && urto.y1 - P.y > .3 && P.vy < 5 && !C.ostacolo(P.x + (tx / vmax) * .7, P.z + (tz / vmax) * .7, urto.y1, 1.6, .3, .3)) { P.vy = Math.max(P.vy, 6.2); if (!P.presa) suono('presa'); P.presa = .3; }
      P.presa = Math.max(0, (P.presa || 0) - dt);
      const s0 = C.altezza(P.x, P.z, P.y, .55, .22);
      P.vy -= 19 * dt; const y1 = P.y + P.vy * dt;
      if (P.vy <= 0 && y1 <= s0 + (P.aTerra ? .5 : 0)) { if (!P.aTerra && P.vy < -7) { suono('atterra', Math.min(1, -P.vy / 18)); if (P.vy < -11) ctx.corpo?.scuoti?.(.35); } const sale = s0 - P.y; P.y = sale > .02 ? P.y + Math.min(sale, dt * (5 + sale * 16)) : s0; P.vy = 0; P.aTerra = true; P.salti = 0; P.coyote = .11; }
      else { P.y = y1; P.aTerra = false; P.coyote -= dt; if (P.vy > 0 && C.ostacolo(P.x, P.z, P.y + .9, .85, .2, 0)) P.vy = 0; }
      if (P.y > tetto) { P.y = tetto; P.vy = Math.min(0, P.vy); }
      P.inAria = P.aTerra ? 0 : P.inAria + dt;
      if (premuto > 0 && !A.morto) { if (P.aTerra || P.coyote > 0) { P.vy = 7.4; P.aTerra = false; P.coyote = 0; P.salti = 1; premuto = 0; suono('salto'); } else if (P.salti < 2) { P.vy = 7.2; P.salti = 2; premuto = 0; suono('salto2'); P.vx = tx * .9 + P.vx * .1; P.vz = tz * .9 + P.vz * .1; } }
      if (C.canale !== false && P.x < -137.3 && P.y < -.2) { P.vai(-133, .3, P.z); ctx.say('l\'acqua del canale non perdona. torni sulla riva.'); }
    }
    P.vel = Math.hypot(P.vx, P.vz);
    cam.position.set(P.x, Y + P.y + OCCHI, P.z); ultima.copy(cam.position);
  }
  /* quale aggancio si sta guardando */
  let gT = 0;
  function cerca(dt) {
    if ((gT -= dt) > 0) return; gT = .1; P.occhio.set(P.x, P.y + OCCHI, P.z); cam.getWorldDirection(dir); let best = null, bs = .955; const max = pot.gancio ? 62 : 42;
    for (const a of C.agganci) { v.set(a.x - P.x, a.y + .8 - P.occhio.y, a.z - P.z); const d = v.length(); if (d < 5 || d > max) continue; v.divideScalar(d); const c = v.dot(dir); if (c < bs) continue; bs = c; best = a; }
    P.bersaglio = best;
  }
  return Object.assign(P, { motore, adotta, ancoraQui, cerca, OCCHI });
}
