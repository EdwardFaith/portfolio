/* =========================================================
   IL BRANCO DELL'HANGAR — chi ci vive.
   · i conigli saltano da un punto all'altro, si fermano, ti guardano
   · i ragni stanno SUI MURI, mai per terra: corrono a scatti sulle
     lamiere, girano attorno a porte e pilastri, e salgono se ti avvicini
   · le lumache strisciano, e lasciano la bava
   · le sagome delle margherite vagano piano; se sei vicino si fermano e
     girano la testa verso di te
   NESSUNO ATTRAVERSA NESSUNO: ognuno e' un cerchio con un peso. Prima di
   fare un passo guarda se davanti c'e' posto; se due si toccano lo stesso
   (un coniglio che atterra, tu che cammini) si spingono, e cede il piu'
   leggero. Valgono anche i muri, le porte, i cumuli e tu.
   Sono pochi, apposta: la sala deve respirare.
   Arrivano uno alla volta, dopo: l'hangar non li aspetta.
   ========================================================= */
import * as THREE from 'three';
import { ragno, mantelloCasa } from './ragno.js';
import { coniglio } from './coniglio.js';
import { snail } from './lumache.js?v=3';
import { schiera, passo } from './margherite-vive.js?v=2';
import { quota } from './hangar-muri.js?v=2';

export function creaBranco({ g, hi, libero, area }) {
  const tutti = [], murali = [], N = hi ? { margherita: 3, coniglio: 2, ragno: 5, lumaca: 3 } : { margherita: 2, coniglio: 2, ragno: 4, lumaca: 2 }, V = hi ? 60 : 19;
  const M = schiera(N.margherita, { hi, luce: .8 }); M.mat.color.setScalar(.8); g.add(M.mesh);
  /* l'ombra sotto a ognuno: un tondo sfumato, un disegno solo */
  const oc = document.createElement('canvas'); oc.width = oc.height = 64; { const f = oc.getContext('2d'), gr = f.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.72)'); gr.addColorStop(.5, 'rgba(0,0,0,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); f.fillStyle = gr; f.fillRect(0, 0, 64, 64); }
  const quanti = Object.values(N).reduce((a, b) => a + b), og = new THREE.PlaneGeometry(1, 1); og.rotateX(-Math.PI / 2); const ombre = new THREE.InstancedMesh(og, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(oc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), quanti); ombre.frustumCulled = false; ombre.raycast = () => { }; ombre.renderOrder = 1; ombre.count = 0; g.add(ombre);
  const bavaM = new THREE.MeshStandardMaterial({ color: 0x9fb0a8, roughness: .06, metalness: .1, transparent: true, opacity: .28, depthWrite: false });

  /* un cerchio di raggio r ci sta? (i muri e i mobili li sa l'hangar) */
  const sta = (x, z, r) => x > area.x0 + r && x < area.x1 - r && z > area.z0 + r && z < area.z1 - r && libero(x, z) && libero(x + r, z) && libero(x - r, z) && libero(x, z + r) && libero(x, z - r);
  const altro = (x, z, r, io, m = .06) => tutti.some(q => q !== io && (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + r + m) ** 2);
  let ioU = { x: 0, z: .6 };   // dov'eri tu l'ultima volta: nessuno compare addosso a te
  function posto(r) { for (let i = 0; i < 160; i++) { const x = area.x0 + Math.random() * (area.x1 - area.x0), z = area.z0 + Math.random() * (area.z1 - area.z0); if (sta(x, z, r) && !altro(x, z, r, null, .5) && Math.hypot(x, z - .6) > 2.4 && Math.hypot(x - ioU.x, z - ioU.z) > 3) return { x, z }; } return null; }
  /* sul muro: un ragno largo r ci sta se la lamiera li' attorno e' tutta alla stessa quota (niente porte, travi, cartelli) */
  const suMuro = (q, z, y) => { if (y < 1.05 || y > 4.3 || z < area.z0 - .9 || z > area.z1) return false; const d = quota(q.lato, z, y), R = q.r + .06; if (d < 8.1) return false; for (let i = 0; i < 8; i++) { const a = i * .7854, e = quota(q.lato, z + Math.cos(a) * R, y + Math.sin(a) * R); if (Math.abs(e - d) > .13) return false; } return !murali.some(o => o !== q && o.lato === q.lato && (o.z - z) ** 2 + (o.y - y) ** 2 < (o.r + q.r + .08) ** 2); };
  const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));

  /* ---- chi nasce ---- */
  let manto = null; const MANTI = ['bianco', 'agouti', 'nero', 'grigio', 'bianco'];
  function nasce(tipo, i) {
    let q;
    if (tipo === 'margherita') q = { tipo, r: .36, peso: 9, sc: .96 + Math.random() * .16, seme: Math.random(), yaw: Math.random() * 6.28, vel: .38 + Math.random() * .3, t: Math.random() * 4 };
    if (tipo === 'coniglio') { const k = coniglio(1200 + i, MANTI[i % MANTI.length], 1.45); q = { tipo, k, g: k.g, r: .25, peso: 1.6 }; }
    if (tipo === 'ragno') { manto = manto || mantelloCasa(); const k = ragno(1300 + i, i === 0 ? .17 : .07 + Math.random() * .055, manto); q = { tipo, k, g: k.g, r: k.s * 2.5, lato: i % 2 ? 1 : -1, yaw: Math.random() * 6.28, t: Math.random() * 2, vai: 0, w: 0, gira: 0 };
      for (let n = 0; n < 400; n++) { const z = area.z0 + Math.random() * (area.z1 - area.z0), y = 1.2 + Math.random() * 2.9; if (i < 3 && n < 200 && z < -14) continue; if (!suMuro(q, z, y)) continue; q.z = z; q.y = y; q.x = q.lato * quota(q.lato, z, y); q.g.rotation.z = q.lato * Math.PI / 2; g.add(q.g); murali.push(q); return; } return; }
    if (tipo === 'lumaca') { const k = snail(1400 + i); k.g.scale.setScalar(1.35); q = { tipo, k, g: k.g, r: k.s * 1.25, peso: 5, yaw: Math.random() * 6.28, vel: .016 + Math.random() * .012, f: Math.random() * 9, bava: 0 }; const G = new THREE.BufferGeometry(), n = 90; G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const ix = []; for (let j = 0; j < n - 1; j++) ix.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); G.setIndex(ix); G.setDrawRange(0, 0); const nn = new Float32Array(n * 6); for (let j = 1; j < nn.length; j += 3) nn[j] = 1; G.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); q.scia = { m: new THREE.Mesh(G, bavaM), n: 0, max: n }; q.scia.m.frustumCulled = false; q.scia.m.raycast = () => { }; }
    const p = posto(q.r); if (!p) return; q.x = p.x; q.z = p.z; if (q.g) { q.g.position.set(q.x, .002, q.z); g.add(q.g); } if (q.scia) g.add(q.scia.m); q.w = 0; tutti.push(q);
  }
  /* le tele di questi animali non sono fra quelle cotte (stanza/tex.js): si disegnano con un conto a parte, se no scalano quelle delle altre stanze */
  const fila = []; for (const k in N) for (let i = 0; i < N[k]; i++) fila.push([k, i]); fila.sort((a, b) => a[1] - b[1]);
  function prossimo() { const f = fila.shift(); if (!f) return; const T = window.__texCache, s = T && { amb: T.amb, n: T.n, ok: T.ok }; if (T) T.amb = 'branco'; try { nasce(...f); } catch (e) { console.warn('branco:', e); } if (T) Object.assign(T, s); }
  let attesa = 1.2;

  /* ---- come si muovono: ognuno decide un passo (dx, dz), poi si guarda se c'e' posto ---- */
  function prova(q, dx, dz) { const x = q.x + dx, z = q.z + dz; if (!sta(x, z, q.r) || altro(x, z, q.r, q, .02)) return false; q.x = x; q.z = z; return true; }
  function davanti(q, L) { const x = q.x + Math.sin(q.yaw) * L, z = q.z + Math.cos(q.yaw) * L; return sta(x, z, q.r) && !altro(x, z, q.r, q, .12); }
  const fare = {
    margherita(q, t, dt, io) {
      const d = Math.hypot(io.x - q.x, io.z - q.z); let v = 0; q.t -= dt; if (d < 3.4) q.guarda = .8; else if (q.guarda > 0) q.guarda -= dt;
      if (q.guarda > 0) { const a = angolo(Math.atan2(io.x - q.x, io.z - q.z) - q.yaw); if (Math.abs(a) > 1.1) q.yaw += Math.sign(a) * dt * .7; }
      else {
        if (q.t < 0) { q.t = 3 + Math.random() * 6; q.fermo = Math.random() < .28; q.gira = (Math.random() - .5) * .5; }
        if (!q.fermo) { if (!davanti(q, .8)) { q.lato = q.lato || (Math.random() < .5 ? -1 : 1); q.yaw += q.lato * dt * 1.7; v = .12; } else { q.lato = 0; q.yaw += q.gira * dt; v = q.vel; } if (!prova(q, Math.sin(q.yaw) * v * dt, Math.cos(q.yaw) * v * dt)) v = 0; }
      }
      passo(q, dt, v, d < 7 ? io : null);
    },
    coniglio(q, t, dt, io) {   // a balzi: l'arrivo dev'essere libero, e nessun altro ci sta andando
      const k = q.k, p = k.g.position; p.x = q.x; p.z = q.z; k.vaga(t, dt, (x, z) => sta(x, z, q.r) && !altro(x, z, q.r, q, .1) && Math.hypot(x - io.x, z - io.z) > .9, { x0: Math.max(area.x0, q.x - 5), x1: Math.min(area.x1, q.x + 5), z0: Math.max(area.z0, q.z - 5), z1: Math.min(area.z1, q.z + 5) }, Math.hypot(io.x - q.x, io.z - q.z) < 6 ? io : null); q.x = p.x; q.z = p.z;
    },
    /* sul muro il ragno ragiona in due misure: z lungo la sala, y in su. La pancia sta sulla lamiera (il gruppo e' coricato) */
    ragno(q, t, dt, io) {
      const d = Math.hypot(io.x - q.x, io.z - q.z, 1.5 - q.y), paura = d < 2.5; q.t -= dt; if (paura && q.vai !== 2) { q.vai = 2; q.t = .7 + Math.random() * .6; } else if (q.t < 0) { q.vai = q.vai ? 0 : 1; q.t = q.vai ? .6 + Math.random() * 1.5 : 1.2 + Math.random() * 4; q.gira = (Math.random() - .5) * 2.6; }
      // yaw 0 = lungo la sala (verso +z), un quarto di giro = in su
      if (q.vai === 2) q.yaw += angolo(Math.atan2(1.1, q.z - io.z) - q.yaw) * Math.min(1, dt * 7); else if (q.vai) q.yaw += q.gira * dt;
      let v = q.vai === 2 ? 1.2 : q.vai ? .46 : 0; const a = Math.cos(q.yaw), b = Math.sin(q.yaw), L = q.r * .5 + .1; if (v && !suMuro(q, q.z + a * L, q.y + b * L)) { q.svolta = q.svolta || (Math.random() < .5 ? -1 : 1); q.yaw += q.svolta * dt * 5; v *= .2; } else q.svolta = 0;
      if (v && suMuro(q, q.z + a * v * dt, q.y + b * v * dt)) { q.z += a * v * dt; q.y += b * v * dt; } else v = 0; const x = q.lato * quota(q.lato, q.z, q.y); q.x += (x - q.x) * Math.min(1, dt * 9);
      q.w += ((v ? Math.min(1.3, v * 1.6) : 0) - q.w) * Math.min(1, dt * 12); q.k.dir.rotation.y = q.lato > 0 ? q.yaw : -q.yaw; q.k.update(dt, q.w, t); q.g.position.set(q.x, q.y, q.z);
    },
    lumaca(q, t, dt) {
      q.yaw += Math.sin(t * .13 + q.f) * .22 * dt; const pu = .5 + .5 * Math.sin(t * 2.2 + q.f), v = q.vel * (.4 + pu), dx = Math.sin(q.yaw), dz = Math.cos(q.yaw);
      if (!davanti(q, .18)) q.yaw += dt * .9; prova(q, dx * v * dt, dz * v * dt);
      q.k.g.rotation.y = q.yaw - Math.PI / 2; q.k.body.scale.x = .95 + pu * .08; q.k.stalks.forEach((s, i) => { s.rotation.z = -.35 + Math.sin(t * 1.7 + i + q.f) * .12; });
      q.bava -= dt; if (q.bava <= 0) { q.bava = 1.3; const S = q.scia, a = S.m.geometry.attributes.position.array, w = q.r * .34; if (S.n >= S.max) { a.copyWithin(0, 6); S.n = S.max - 1; } const o = S.n * 6; a[o] = q.x - dz * w; a[o + 1] = .006; a[o + 2] = q.z + dx * w; a[o + 3] = q.x + dz * w; a[o + 4] = .006; a[o + 5] = q.z - dx * w; S.n++; S.m.geometry.attributes.position.needsUpdate = true; S.m.geometry.setDrawRange(0, Math.max(0, (S.n - 1) * 6)); }
    }
  };
  /* chi si tocca si stacca. Due giri bastano: sono pochi */
  function separa(io) {
    for (let giro = 0; giro < 2; giro++) {
      for (let i = 0; i < tutti.length; i++) { const a = tutti[i];
        for (let j = i + 1; j < tutti.length; j++) { const b = tutti[j]; let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); const R = a.r + b.r; if (d >= R) continue; if (d < 1e-4) { dx = .01; dz = 0; d = .01; } const k = (R - d) / d, wa = b.peso / (a.peso + b.peso); sposta(a, -dx * k * wa, -dz * k * wa) || sposta(b, dx * k, dz * k); sposta(b, dx * k * (1 - wa), dz * k * (1 - wa)) || sposta(a, -dx * k, -dz * k); }
        const dx = a.x - io.x, dz = a.z - io.z, d = Math.hypot(dx, dz) || .01, R = a.r + .28; if (d < R && a.tipo !== 'lumaca') sposta(a, dx / d * (R - d), dz / d * (R - d));   // e da te (le lumache no: attento a dove metti i piedi)
      }
    }
  }
  function sposta(q, dx, dz) { if (!sta(q.x + dx, q.z + dz, q.r)) return false; q.x += dx; q.z += dz; return true; }

  const m4 = new THREE.Matrix4(), pM = new THREE.Vector3(), qM = [-1, 1].map(s => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s * Math.PI / 2)), sM = new THREE.Vector3();
  const branco = {
    tutti, murali,
    /* la margherita e' alta come te: ci si gira attorno, non ci si passa dentro */
    occupa(x, z) { return tutti.some(q => q.tipo === 'margherita' && (q.x - x) ** 2 + (q.z - z) ** 2 < (q.r + .16) ** 2); },
    update(t, dt, io) {
      ioU = io;
      if (fila.length && (attesa -= dt) < 0) { attesa = .12; prossimo(); }
      dt = Math.min(dt, .06); for (const q of tutti) { q.vis = Math.hypot(q.x - io.x, q.z - io.z) < V; if (q.g && q.g.visible !== q.vis) q.g.visible = q.vis; if (q.vis || q.tipo === 'margherita') fare[q.tipo](q, t, dt, io); }
      for (const q of murali) { q.vis = Math.hypot(q.x - io.x, q.z - io.z) < V; q.g.visible = q.vis; if (q.vis) fare.ragno(q, t, dt, io); }
      separa(io); M.azzera(t); let n = 0;
      for (const q of tutti) {
        if (q.g) { q.g.position.x = q.x; q.g.position.z = q.z; } else M.metti(q); if (!q.vis) continue;
        const alto = q.tipo === 'coniglio' ? Math.max(0, q.g.position.y) : 0, s = q.r * (q.tipo === 'margherita' ? 2.6 : 2.5) * (1 - Math.min(.5, alto * 2)); ombre.setMatrixAt(n++, m4.makeScale(s, 1, s).setPosition(q.x, .012, q.z));
      }
      for (const q of murali) if (q.vis) { const s = q.r * 2.3; ombre.setMatrixAt(n++, m4.compose(pM.set(q.x - q.lato * .012, q.y - .03, q.z), qM[q.lato > 0 ? 1 : 0], sM.set(s, 1, s))); }
      M.invia(); ombre.count = n; ombre.instanceMatrix.needsUpdate = true;
    }
  };
  window.__branco = branco;   // per le prove
  return branco;
}
