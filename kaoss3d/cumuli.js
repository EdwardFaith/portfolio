/* =====================================================================
   I CUMULI DELL'HANGAR: grovigli di macchine (cavi, guaine, fascette,
   occhi di vetro rivettati, morsetti d'ottone, ingranaggi, alette).
   Li fa Blender (blender/cumuli.py) in tre forme, con l'occlusione cotta
   nei colori dei vertici; qui ognuna si rimette più volte lungo i muri,
   girata e scalata. Sul telefono arriva la versione leggera (cumuli_lo).
   Qualche occhio è acceso: ronza, sfarfalla, ogni cumulo per conto suo.
   Si caricano dopo l'hangar, senza farlo aspettare.
   ===================================================================== */
import * as THREE from 'three';

const FRASI = [
  'cavi, occhi di vetro, ottone: tutto quello che il sito ha staccato e buttato qui.',
  'qualche occhio è ancora acceso. guarda chi passa.',
  'nessuno sa più dove vanno questi cavi. forse da nessuna parte.',
  'il groviglio respira: senti il ronzio?',
  'le macchine vecchie non si buttano. si ammucchiano.',
];
// cx, cz, quanto esce dal muro (rx), quanto è lungo sul muro (rz), alto, forma, specchiato
const CUMULI = [
  [9.0, -11.0, 2.6, 1.75, 3.2, 'A', 1],   // a sinistra, tra Chi sono e Visual, niente: lì ci sono i televisori
  [-9.0, -19.0, 2.8, 1.7, 4.0, 'A', 1], [9.0, -19.0, 2.7, 1.7, 3.7, 'A', 0],
  [-9.1, -2.75, 2.3, 1.3, 2.7, 'B', 0], [9.1, -2.75, 2.3, 1.3, 2.5, 'B', 1],
  [-9.1, -26.9, 2.3, 1.2, 2.7, 'B', 1], [9.1, -26.9, 2.3, 1.2, 2.9, 'B', 0],
  [-8.9, -33.5, 2.8, 1.7, 2.5, 'C', 0], [8.9, -33.5, 2.8, 1.7, 2.3, 'C', 1],
  [-9.1, 3.3, 2.0, 1.4, 2.4, 'B', 1], [9.1, 3.3, 2.0, 1.4, 2.3, 'B', 0],
];
const FORME = { A: [1.75, 2.7, 3.2], B: [1.3, 2.3, 2.5], C: [1.7, 2.8, 2.2] };   // come in blender/cumuli.py
const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
const COLORI = {
  ferro: [[0.09, 0.085, 0.08], 0.85, 0.5, true], acciaio: [[0.58, 0.59, 0.61], 1.0, 0.3, true], ottone: [[0.72, 0.56, 0.3], 1.0, 0.35],
  rame: [[0.8, 0.42, 0.25], 1.0, 0.32], plastica: [[0.03, 0.03, 0.033], 0.1, 0.5], guaina: [[0.035, 0.035, 0.035], 0.2, 0.45],
  cavo_nero: [[0.025, 0.025, 0.027], 0.0, 0.55], cavo_rosso: [[0.25, 0.03, 0.025], 0.0, 0.5], cavo_giallo: [[0.42, 0.3, 0.05], 0.0, 0.5],
  cavo_blu: [[0.04, 0.07, 0.16], 0.0, 0.5], cavo_verde: [[0.12, 0.14, 0.08], 0.0, 0.55], occhio_fondo: [[0.02, 0.018, 0.016], 0.5, 0.4],
};

function alone() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,200,130,1)'); gr.addColorStop(0.2, 'rgba(255,130,50,.5)'); gr.addColorStop(0.55, 'rgba(255,80,20,.1)'); gr.addColorStop(1, 'rgba(255,60,10,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function caricaCumuli({ g, loader, cartella, ver, hi, registra, interact, say, metallo }) {
  const zone = [], cumuli = [], luci = [];
  let pronto = false, fr = 0;
  const materiali = {};
  const materiale = nome => {
    const k = nome.replace(/\.\d+$/, '');
    if (materiali[k]) return materiali[k];
    let m;
    if (k === 'vetro_occhio') m = new THREE.MeshStandardMaterial({ color: lin(0.03, 0.035, 0.04), roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.6, vertexColors: true });
    else if (k === 'occhio_acceso') m = new THREE.MeshStandardMaterial({ color: lin(0.2, 0.06, 0.01), emissive: lin(1.0, 0.35, 0.08), emissiveIntensity: 3 });
    else {
      const [c, met, ru, tex] = COLORI[k] || [[0.1, 0.1, 0.1], 0.5, 0.5];
      m = new THREE.MeshStandardMaterial({ color: lin(...c), metalness: met, roughness: ru, vertexColors: true });
      if (tex && metallo) { m.map = metallo.col; m.roughnessMap = metallo.orm; m.normalMap = metallo.nor; m.normalScale.set(0.7, 0.7); m.roughness = ru / 0.55; }
    }
    m.name = k; registra(m);
    return (materiali[k] = m);
  };

  const costruisci = sc => {
    const forme = {};
    for (const nome of Object.keys(FORME)) {
      const r = sc.getObjectByName('cumulo_' + nome); if (!r) continue;
      r.traverse(o => {
        if (!o.isMesh) return;
        let m = materiale(o.material.name);
        if (m.vertexColors && !o.geometry.attributes.color) { const k = m.name + '-'; m = materiali[k] || (materiali[k] = m.clone()); m.vertexColors = false; }   // senza occlusione cotta: niente colori dei vertici (sarebbe nero)
        o.material = m; o.raycast = () => {};
      });
      forme[nome] = r;
    }
    const tex = alone(), V = new THREE.Vector3();
    CUMULI.forEach(([cx, cz, rx, rz, h, f, sp], k) => {
      const src = forme[f]; if (!src) return;
      const [ax, ay, h0] = FORME[f];
      const c = src.clone(true);
      c.position.set(cx, 0, cz);
      // tutti contro un muro laterale: il davanti guarda il centro dell'hangar
      c.rotation.y = (cx < 0 ? Math.PI / 2 : -Math.PI / 2) + (Math.sin(k * 7.3) * 0.12);
      c.scale.set((sp ? -1 : 1) * rz / ax, h / h0, rx / ay);
      g.add(c); c.updateMatrixWorld(true);
      // gli occhi accesi: ogni cumulo ha il suo materiale (sfarfallano ognuno per conto suo) e i suoi aloni
      const mat = materiali.occhio_acceso ? materiali.occhio_acceso.clone() : null;
      const stato = { mat, k: 1, base: 0.85 + ((k * 37) % 10) / 25, morente: k % 4 === 1, raffica: 0, prossima: 2 + k, fase: k * 3.1, aloni: [], punti: [] };
      c.traverse(o => {
        if (o.isMesh && o.material.name === 'occhio_acceso' && mat) o.material = mat;
        if (/^luce_/.test(o.name)) {
          o.getWorldPosition(V); const p = g.worldToLocal(V.clone()); stato.punti.push(p);
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
          s.position.copy(p); s.scale.setScalar(0.9); s.raycast = () => {}; g.add(s); stato.aloni.push(s);
        }
      });
      cumuli.push(stato);
      zone.push([cx, cz, rx * 0.82 + 0.35, rz * 0.82 + 0.35]);
      // dove si tocca: un guscio invisibile e semplice
      const hit = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.set(cx, 0, cz); hit.scale.set(rx * 0.9, h * 0.95, rz * 0.9); g.add(hit);
      interact.push({ mesh: hit, label: 'il cumulo · cavi, occhi, macchine', view: null, action: () => say(FRASI[fr++ % FRASI.length]) });
    });
    // le luci calde vere: poche, solo sul computer
    if (hi) cumuli.filter((s, i) => [0, 1, 2, 3].includes(i) && s.punti.length).forEach(s => {
      const p = s.punti.reduce((a, b) => (b.y > a.y ? b : a));
      const l = new THREE.PointLight(0xff8a3a, 6, 7, 2); l.position.copy(p); l.userData.prio = 0; g.add(l); luci.push({ l, s, int: 6 });
    });
    pronto = true;
  };

  loader.loadAsync(cartella + (hi ? 'cumuli.glb' : 'cumuli_lo.glb') + ver).then(r => costruisci(r.scene)).catch(e => console.warn('cumuli: non arrivano', e));

  return {
    libero: (x, z) => !zone.some(([cx, cz, ax, az]) => ((x - cx) / ax) ** 2 + ((z - cz) / az) ** 2 < 1),
    update(t, dt) {
      if (!pronto) return;
      cumuli.forEach(s => {
        let k = s.base * (0.93 + 0.07 * Math.sin(t * 8.7 + s.fase) * Math.sin(t * 1.9 + s.fase * 0.6));
        if (s.raffica > 0) { s.raffica -= dt; k *= Math.random() < (s.morente ? 0.55 : 0.35) ? 0.05 + Math.random() * 0.25 : 0.8 + Math.random() * 0.3; }
        else { s.prossima -= dt; if (s.prossima <= 0) { s.raffica = 0.15 + Math.random() * (s.morente ? 1.3 : 0.4); s.prossima = (s.morente ? 1.5 : 7) + Math.random() * (s.morente ? 5 : 16); } }
        s.k += (k - s.k) * Math.min(1, dt * 30);
        if (s.mat) s.mat.emissiveIntensity = 3 * s.k;
        s.aloni.forEach(a => { a.material.opacity = Math.min(1, 0.55 * s.k); });
      });
      luci.forEach(L => { L.l.intensity = L.int * L.s.k; });
    },
  };
}
