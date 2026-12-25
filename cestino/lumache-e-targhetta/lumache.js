/* =========================================================
   LE LUMACHE — strisciano per terra e sui tavoli.
   Lente, il corpo si allunga e si accorcia, le antenne ondeggiano;
   dietro lasciano una scia lucida di bava. Ognuna resta nel suo
   spazio: il pavimento, o il piano del suo tavolo.
   ========================================================= */
import * as THREE from 'three';
import { canvas, toTex, rng } from '../stanza/tex.js';
import { bestia } from './bestie.js?v=1';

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
  const centro = (th, out) => { const R = Rb * Math.exp(b * (th - th1)); return out.set(R * Math.cos(th), R * Math.sin(th), (Rb - R) * 0.95); };
  for (let i = 0; i <= nU; i++) {
    const u = i / nU, th = th0 + u * (th1 - th0), R = Rb * Math.exp(b * (th - th1)), rt = R * 0.5;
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

/* il corpo: un pezzo solo. Una sfera stirata lungo x e piegata: la coda che si assottiglia, la suola piatta,
   la gobba del mantello sotto il guscio, il collo che si alza e la testa tonda. La pelle ha le rughe */
function bodyGeometry(s) {
  const geo = new THREE.SphereGeometry(1, 40, 20); geo.rotateZ(-Math.PI / 2);   // i poli lungo x: -x la coda, +x la testa
  const p = geo.attributes.position, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const coda = t < 0 ? Math.pow(1 + t, 0.75) : 1, punta = t > 0.75 ? Math.sqrt(Math.max(0, 1 - ((t - 0.75) / 0.25) ** 2)) * 0.5 + 0.5 : 1;
    const w = s * 0.2 * (0.25 + 0.75 * coda) * (t > 0.6 ? 1 - (t - 0.6) * 0.75 : 1);
    const gobba = Math.exp(-(((t + 0.05) / 0.38) ** 2)), h = s * (0.07 + 0.17 * gobba * coda + 0.09 * sm(0.35, 0.9, t)) * Math.max(0.35, coda);
    const collo = s * 0.2 * sm(0.4, 1, t);
    const ang = Math.atan2(z, y), ruga = 1 + 0.06 * Math.sin(t * 46) * Math.sin(ang * 7) * (y > 0 ? 1 : 0);
    const X = t * s * 0.78 + (t > 0.8 ? (punta - 1) * s * 0.05 : 0);
    const Y = (y > 0 ? y * h * ruga : y * s * 0.035) + collo + s * 0.035;
    const Z = z * w * (y < 0 ? 1.08 : ruga);
    p.setXYZ(i, X, Y, Z);
  }
  geo.computeVertexNormals(); return geo;
}

export function snail(seed) {
  const g = new THREE.Group(), r = rng(seed);
  const s = 0.09 + r() * 0.05;
  const tinta = new THREE.Color().setHSL(0.07 + r() * 0.03, 0.18 + r() * 0.1, 0.24 + r() * 0.07);
  const skin = new THREE.MeshStandardMaterial({ color: tinta, roughness: 0.18, metalness: 0.05 });
  const body = new THREE.Mesh(bodyGeometry(s), skin); g.add(body);
  // il guscio: grande, con la spira che sporge di lato, la bocca affondata nel mantello
  const sm = new THREE.MeshStandardMaterial({ map: shellTexture(seed), roughness: 0.32, metalness: 0.02, side: THREE.DoubleSide });
  const Rb = s * 0.33, shell = new THREE.Mesh(shellGeometry(Rb, 3.6, 140, 18), sm);
  shell.position.set(-s * 0.1, s * 0.2 + Rb * 1.0, -s * 0.03); shell.rotation.set(0.12, -0.25, 0.2 + (r() - 0.5) * 0.15); g.add(shell);
  // le antenne lunghe con gli occhi, e le due piccole davanti, in basso
  const stalks = [], occhioM = new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.15 });
  [-1, 1].forEach(k => {
    const sp = new THREE.Group(); sp.position.set(s * 0.68, s * 0.33, k * s * 0.05);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.018, s * 0.034, s * 0.46, 7), skin); st.position.y = s * 0.23; sp.add(st);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(s * 0.036, 10, 8), occhioM); eye.position.y = s * 0.47; sp.add(eye);
    sp.rotation.z = -0.45; sp.rotation.x = k * 0.32; g.add(sp); stalks.push(sp);
    const pic = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.012, s * 0.024, s * 0.12, 6), skin); pic.position.set(s * 0.82, s * 0.2, k * s * 0.05); pic.rotation.z = -1.25; pic.rotation.x = k * 0.3; g.add(pic);
  });
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  bestia(g, { r: s * .75, y: s * .4, sangue: 'bava', nome: 'lumaca' });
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
      sn.body.scale.set(0.95 + pulse * 0.08, 1, 1);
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
