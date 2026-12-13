/* =========================================================
   LE LUMACHE — strisciano per terra e sui tavoli.
   Lente, il corpo si allunga e si accorcia, le antenne ondeggiano;
   dietro lasciano una scia lucida di bava. Ognuna resta nel suo
   spazio: il pavimento, o il piano del suo tavolo.
   ========================================================= */
import * as THREE from 'three';
import { canvas, toTex, rng } from '../stanza/tex.js';

/* la trama del guscio: x = lungo la spirale (dall'apice alla bocca), y = intorno al tubo.
   Le bande scure corrono lungo la spirale, le linee di crescita la attraversano */
function shellTexture(seed) {
  const r = rng(seed), c = canvas(512, 128), f = c.getContext('2d');
  const base = [150 + r() * 30 | 0, 104 + r() * 20 | 0, 58 + r() * 14 | 0];
  const gr = f.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, `rgb(${base[0] * 0.55 | 0},${base[1] * 0.5 | 0},${base[2] * 0.5 | 0})`); gr.addColorStop(0.25, `rgb(${base})`); gr.addColorStop(1, `rgb(${base[0] + 20},${base[1] + 14},${base[2] + 8})`);
  f.fillStyle = gr; f.fillRect(0, 0, 512, 128);
  // le bande lungo la spirale (sulla parte che si vede, verso l'esterno)
  [[20, 7], [38, 4], [58, 10], [84, 5]].forEach(([y, h]) => { f.fillStyle = `rgba(52,28,14,${0.55 + r() * 0.3})`; for (let x = 0; x < 512; x += 2) { const w = h * (0.7 + 0.3 * Math.sin(x * 0.05 + y)); f.fillRect(x, y - w / 2 + Math.sin(x * 0.11) * 1.2, 2, w); } });
  // le macchie a fiamma
  for (let i = 0; i < 70; i++) { f.fillStyle = `rgba(70,40,18,${0.2 + r() * 0.3})`; const x = r() * 512, y = r() * 128; f.beginPath(); f.ellipse(x, y, 2 + r() * 5, 4 + r() * 10, 0.3, 0, 7); f.fill(); }
  // le linee di crescita, fitte, verso la bocca sempre piu' larghe
  for (let x = 0; x < 512; x += 1.5 + x / 160) { f.strokeStyle = r() < 0.5 ? 'rgba(30,16,8,.32)' : 'rgba(240,210,170,.22)'; f.lineWidth = 0.7; f.beginPath(); f.moveTo(x, 0); f.lineTo(x + (r() - 0.5) * 2, 128); f.stroke(); }
  // il bordo della bocca, chiaro
  f.fillStyle = 'rgba(235,215,185,.85)'; f.fillRect(500, 0, 12, 128);
  const t = toTex(c); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; return t;
}

/* il guscio: un tubo avvolto a spirale logaritmica (come le chiocciole vere), la spira un po' sporgente
   di lato. La bocca guarda in basso, verso il corpo. Coordinate: la spirale sta nel piano XY */
function shellGeometry(Rb, giri, nU, nV) {
  const b = Math.log(2.15) / (Math.PI * 2), th1 = -Math.PI / 2, th0 = th1 - giri * Math.PI * 2;
  const pos = [], uv = [], idx = [], P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), T = new THREE.Vector3(), Q = new THREE.Vector3();
  const centro = (th, out) => { const R = Rb * Math.exp(b * (th - th1)); return out.set(R * Math.cos(th), R * Math.sin(th), (Rb - R) * 0.55); };
  for (let i = 0; i <= nU; i++) {
    const u = i / nU, th = th0 + u * (th1 - th0), R = Rb * Math.exp(b * (th - th1)), rt = R * 0.47;
    centro(th, P); centro(th + 0.01, Q); T.subVectors(Q, P).normalize();
    N.set(-Math.cos(th), -Math.sin(th), 0); B.crossVectors(T, N).normalize(); N.crossVectors(B, T).normalize();
    for (let j = 0; j <= nV; j++) {
      const v = j / nV, ph = v * Math.PI * 2, k = 1 + 0.03 * Math.sin(ph * 2);
      pos.push(P.x + rt * k * (Math.cos(ph) * N.x + Math.sin(ph) * B.x), P.y + rt * k * (Math.cos(ph) * N.y + Math.sin(ph) * B.y), P.z + rt * k * (Math.cos(ph) * N.z + Math.sin(ph) * B.z));
      uv.push(u, v);
    }
  }
  for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const a = i * (nV + 1) + j, c = a + nV + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

function snail(seed) {
  const g = new THREE.Group(), r = rng(seed);
  const s = 0.09 + r() * 0.05;
  const skin = new THREE.MeshStandardMaterial({ color: 0x7a7062, roughness: 0.2, metalness: 0.05 });
  // il piede: lungo, schiacciato, la coda che si assottiglia; la testa davanti un po' alzata
  const piede = new THREE.LatheGeometry([[0, -0.5], [0.12, -0.46], [0.2, -0.3], [0.26, 0.0], [0.28, 0.25], [0.25, 0.42], [0.16, 0.5], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x * s, y * s * 1.7)), 14);
  const body = new THREE.Mesh(piede, skin);
  body.rotation.z = -Math.PI / 2; body.scale.set(0.55, 1, 0.95); body.position.y = s * 0.1; g.add(body);
  const testa = new THREE.Mesh(new THREE.SphereGeometry(s * 0.2, 12, 10), skin); testa.position.set(s * 0.82, s * 0.2, 0); testa.scale.set(1.3, 0.9, 0.95); g.add(testa);
  const collo = new THREE.Mesh(new THREE.SphereGeometry(s * 0.22, 12, 10), skin); collo.position.set(s * 0.5, s * 0.22, 0); collo.scale.set(1.6, 0.9, 0.85); g.add(collo);
  // il guscio
  const sm = new THREE.MeshStandardMaterial({ map: shellTexture(seed), roughness: 0.38, metalness: 0.02, side: THREE.DoubleSide });
  const Rb = s * 0.36, shell = new THREE.Mesh(shellGeometry(Rb, 3.4, 110, 14), sm);
  shell.position.set(-s * 0.12, s * 0.22 + Rb * 1.05, -s * 0.04); shell.rotation.set(0, 0, 0.12 + (r() - 0.5) * 0.2); g.add(shell);
  // le antenne lunghe con gli occhi, e le due piccole in basso
  const stalks = [], occhioM = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.15 });
  [-1, 1].forEach(k => {
    const sp = new THREE.Group(); sp.position.set(s * 0.9, s * 0.3, k * s * 0.07);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.022, s * 0.04, s * 0.55, 6), skin); st.position.y = s * 0.27; sp.add(st);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(s * 0.048, 8, 6), occhioM); eye.position.y = s * 0.56; sp.add(eye);
    sp.rotation.z = -0.4; sp.rotation.x = k * 0.3; g.add(sp); stalks.push(sp);
    const pic = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.015, s * 0.03, s * 0.16, 5), skin); pic.position.set(s * 1.05, s * 0.14, k * s * 0.06); pic.rotation.z = -1.1; g.add(pic);
  });
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g, body, stalks, s };
}

/* aree: [x0, x1, z0, z1, y] — il pavimento o il piano di un tavolo */
/* evita: rettangoli { x, z, w, d } dove le lumache non entrano (mobili, casse, porte) */
export function buildLumache(scene, areas, count = 10, evita = []) {
  const list = [], r = rng(808);
  const trailMat = new THREE.LineBasicMaterial({ color: 0xcfd8d0, transparent: true, opacity: 0.35 });
  for (let i = 0; i < count; i++) {
    const area = areas[i % areas.length];
    const sn = snail(900 + i);
    sn.area = area;
    let px, pz, tent = 0;
    do { px = area[0] + r() * (area[1] - area[0]); pz = area[2] + r() * (area[3] - area[2]); tent++; } while (tent < 20 && area[4] < 0.05 && evita.some(c => Math.abs(px - c.x) < c.w / 2 + 0.1 && Math.abs(pz - c.z) < c.d / 2 + 0.1));
    sn.g.position.set(px, area[4] + 0.002, pz);
    sn.heading = r() * Math.PI * 2; sn.speed = 0.012 + r() * 0.01; sn.phase = r() * 10;
    scene.add(sn.g);
    const pts = new Float32Array(160 * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3)); geo.setDrawRange(0, 0);
    sn.trail = new THREE.Line(geo, trailMat); sn.trailN = 0; sn.lastDrop = 0;
    scene.add(sn.trail);
    list.push(sn);
  }
  return (t, dt) => {
    list.forEach(sn => {
      const a = sn.area, p = sn.g.position, m = 0.06;
      // gira piano, e torna indietro dai bordi
      sn.heading += (Math.sin(t * 0.13 + sn.phase) * 0.25) * dt;
      const nx = p.x + Math.cos(sn.heading) * 0.4, nz = p.z - Math.sin(sn.heading) * 0.4;
      const dentro = a[4] < 0.05 && evita.some(c => Math.abs(nx - c.x) < c.w / 2 + 0.05 && Math.abs(nz - c.z) < c.d / 2 + 0.05);
      if (nx < a[0] + m || nx > a[1] - m || nz < a[2] + m || nz > a[3] - m || dentro) sn.heading += dt * 1.2;
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + sn.phase);
      const v = sn.speed * (0.4 + pulse);
      p.x += Math.cos(sn.heading) * v * dt; p.z -= Math.sin(sn.heading) * v * dt;
      sn.g.rotation.y = sn.heading;
      sn.body.scale.y = 0.92 + pulse * 0.14;
      sn.stalks.forEach((st, k) => { st.rotation.z = -0.35 + Math.sin(t * 1.7 + k + sn.phase) * 0.12; });
      // la bava
      if (t - sn.lastDrop > 0.6) {
        sn.lastDrop = t;
        const arr = sn.trail.geometry.attributes.position.array;
        if (sn.trailN >= 160) { arr.copyWithin(0, 3); sn.trailN = 159; }
        arr[sn.trailN * 3] = p.x; arr[sn.trailN * 3 + 1] = p.y + 0.002; arr[sn.trailN * 3 + 2] = p.z;
        sn.trailN++;
        sn.trail.geometry.setDrawRange(0, sn.trailN); sn.trail.geometry.attributes.position.needsUpdate = true;
      }
    });
  };
}
