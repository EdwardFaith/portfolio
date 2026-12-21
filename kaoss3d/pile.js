/* =====================================================================
   LE PILE DELL'HANGAR: denti da latte e lampadine bruciate.
   I pezzi li modella Blender (blender/pile.py): sei denti (incisivo, canino,
   molare, puliti e col sangue secco), cinque lampadine a incandescenza
   (intera, fumé, rotta, spaccata, a globo), le schegge di vetro e la lampadina
   ancora accesa. Blender li ammucchia anche: pile.json dice dove sta ogni
   pezzo (posizione, rotazione, scala, quanto è in ombra, se è in superficie).
   Qui ogni pezzo diventa un InstancedMesh: migliaia di copie in poche chiamate.
   Le pile si caricano dopo l'hangar, senza farlo aspettare.
   ===================================================================== */
import * as THREE from 'three';

const FRASI = [
  'denti da latte. tutti quelli che nessuno ha messo sotto il cuscino.',
  'lampadine bruciate: ognuna ha fatto luce a qualcuno, una volta.',
  'il topolino dei denti non è mai passato a prenderli.',
  'qualcuna è ancora accesa. nessuno sa da dove le arriva la corrente.',
  'più in fondo scavi, più sono vecchi.',
];

// il bulbo di vetro della lampadina, nelle coordinate del pezzo (Blender: alta 0.36, il vetro a 0.7)
const CENTRO_BULBO = new THREE.Vector3(0, 0.25, 0);
const CALDO = new THREE.Color(1.0, 0.52, 0.18), CALDO_VETRO = new THREE.Color(1.0, 0.62, 0.3);

function alone() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(0.18, 'rgba(255,160,70,.55)'); gr.addColorStop(0.5, 'rgba(255,110,30,.12)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// un numero a caso ma fisso per ogni pezzo (il telefono ne tiene sempre gli stessi)
const hash = i => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

export function caricaPile({ g, loader, cartella, ver, hi, registra, interact, say }) {
  const zone = [], accese = [], luci = [];
  let pronto = false, fr = 0;

  const materiali = {};
  const materiale = (nome, colori) => {
    const k = nome + (colori ? '+c' : '');
    if (materiali[k]) return materiali[k];
    let m;
    if (nome === 'filamento_acceso') m = new THREE.MeshBasicMaterial({ color: 0xffffff });
    else if (nome === 'vetro_acceso') m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    else if (nome === 'vetro_lampadina') m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide });
    else if (nome === 'base_lampadina') m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.85 });
    else if (nome === 'filamento') m = new THREE.MeshStandardMaterial({ color: 0x6a625a, roughness: 0.5, metalness: 0.6 });
    else if (nome === 'mucchio') m = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.3, 0.28, 0.26).multiplyScalar(hi ? 1 : 1.5), roughness: 1, metalness: 0 });   // il fondo: in ombra, tra un pezzo e l'altro (sul telefono i pezzi sono meno: più chiaro)
    else m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0 });   // i denti: smalto
    m.vertexColors = !!colori; m.name = nome;
    if (!m.isMeshBasicMaterial && nome !== 'mucchio') registra(m);   // i riflessi dell'hangar
    return (materiali[k] = m);
  };

  const costruisci = (sc, d) => {
    sc.updateMatrixWorld(true);
    const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), col = new THREE.Color();
    let triangoli = 0;
    for (const [nome, lista0] of Object.entries(d.pezzi)) {
      const radice = sc.getObjectByName('v_' + nome);
      if (!radice || !lista0.length) continue;
      const accesa = nome === 'lampadina_accesa';
      // il telefono: solo quelli in superficie, e poco più di un terzo (ma tutte le lampadine accese)
      const lista = hi || accesa ? lista0 : lista0.filter((v, i) => v[9] === 1 && hash(i * 31 + nome.length) < 0.38);
      if (!lista.length) continue;
      const inv = radice.matrixWorld.clone().invert();
      const parti = [];
      radice.traverse(o => { if (o.isMesh) parti.push(o); });
      parti.forEach(o => {
        const nm = o.material.name;
        if (!hi && nm === 'filamento') return;   // il filo spento dietro al vetro: sul telefono non si vede
        const rel = inv.clone().multiply(o.matrixWorld);
        const im = new THREE.InstancedMesh(o.geometry, materiale(nm, !!o.geometry.attributes.color), lista.length);
        lista.forEach((v, i) => {
          P.set(v[0], v[1], v[2]); Q.set(v[3], v[4], v[5], v[6]).normalize(); S.setScalar(v[7]);
          M.compose(P, Q, S).multiply(rel); im.setMatrixAt(i, M);
          if (accesa && nm !== 'base_lampadina') col.setRGB(1, 1, 1);
          else { const o2 = Math.pow(v[8], 1.5), h = hash(i + 7) - 0.5; col.setRGB(o2 * (1 + 0.06 * h), o2, o2 * (1 - 0.1 * h)); }   // l'ombra cotta, e un po' di giallo dei denti vecchi
          im.setColorAt(i, col);
        });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.raycast = () => {};   // il dito non deve contare migliaia di denti
        im.castShadow = false; im.receiveShadow = false;
        im.name = 'pile_' + nome + '_' + nm;
        im.computeBoundingSphere();
        g.add(im);
        triangoli += (o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3) * lista.length;
      });
      if (accesa) {
        const tex = alone();
        lista.forEach((v, i) => {
          P.set(v[0], v[1], v[2]); Q.set(v[3], v[4], v[5], v[6]).normalize();
          const c = CENTRO_BULBO.clone().multiplyScalar(v[7]).applyQuaternion(Q).add(P);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
          sp.position.copy(c); sp.scale.setScalar(0.75 + hash(i) * 0.3); sp.raycast = () => {}; g.add(sp);
          const r = hash(i * 13 + 5);
          accese.push({ i, c, sp, base: 0.85 + r * 0.35, morente: r < 0.3, raffica: 0, prossima: 2 + hash(i) * 10, fase: hash(i + 3) * 50, k: 1 });
        });
        // le parti accese (filo e vetro) si trovano per nome; quasi tutte ronzano tranquille, qualcuna sta morendo
        g.children.forEach(o => {
          if (o.name === 'pile_lampadina_accesa_filamento_acceso') accese.forEach(a => { a.fil = o; });
          if (o.name === 'pile_lampadina_accesa_vetro_acceso') accese.forEach(a => { a.vetro = o; });
        });
      }
    }
    // i nuclei: il fondo scuro di ogni cumulo, sotto i pezzi
    const nucleo = sc.getObjectByName('pile_mucchio');
    if (nucleo) {
      nucleo.traverse(o => { if (o.isMesh) { o.material = materiale('mucchio', !!o.geometry.attributes.color); o.raycast = () => {}; o.receiveShadow = true; } });
      const w = nucleo.matrixWorld.clone(); nucleo.removeFromParent(); w.decompose(nucleo.position, nucleo.quaternion, nucleo.scale); g.add(nucleo);
    }
    // dove non si passa, e dove si tocca (un guscio invisibile e semplice per cumulo)
    const hitM = new THREE.MeshBasicMaterial({ visible: false }), hitG = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    d.pile.forEach(([cx, cz, rx, rz, h]) => {
      zone.push([cx, cz, rx * 0.82 + 0.35, rz * 0.82 + 0.35]);
      const hit = new THREE.Mesh(hitG, hitM); hit.position.set(cx, 0, cz); hit.scale.set(rx * 0.9, h * 0.95, rz * 0.9); g.add(hit);
      interact.push({ mesh: hit, label: 'il mucchio · denti da latte e lampadine bruciate', view: null, action: () => say(FRASI[fr++ % FRASI.length]) });
    });
    // le luci calde vere: poche, solo sul computer, vicino alle lampadine più in vista
    if (hi) {
      const scelte = [];
      accese.forEach(a => { if (!scelte.some(b => b.c.distanceTo(a.c) < 6)) scelte.push(a); });
      scelte.slice(0, 4).forEach(a => {
        const l = new THREE.PointLight(0xff9a48, 7, 7.5, 2); l.position.copy(a.c); l.position.y += 0.25; l.userData.prio = 0; g.add(l);
        luci.push({ l, a, int: 7 });
      });
    }
    pronto = true;
    console.info('pile: pezzi', Object.values(d.pezzi).reduce((s, l) => s + l.length, 0), 'triangoli', Math.round(triangoli));
  };

  Promise.all([
    loader.loadAsync(cartella + 'pile.glb' + ver).then(r => r.scene),
    fetch(cartella + 'pile.json' + ver).then(r => r.json()),
  ]).then(([sc, d]) => costruisci(sc, d)).catch(e => console.warn('pile: non arrivano', e));

  const col = new THREE.Color();
  return {
    libero: (x, z) => !zone.some(([cx, cz, ax, az]) => ((x - cx) / ax) ** 2 + ((z - cz) / az) ** 2 < 1),
    update(t, dt) {
      if (!pronto || !accese.length) return;
      let fil = null, vetro = null;
      accese.forEach(a => {
        // il ronzio della corrente, e ogni tanto un buio: quelle che stanno morendo più spesso
        let k = a.base * (0.94 + 0.06 * Math.sin(t * 9.3 + a.fase) * Math.sin(t * 2.1 + a.fase * 0.7));
        if (a.raffica > 0) { a.raffica -= dt; k *= Math.random() < (a.morente ? 0.55 : 0.35) ? 0.05 + Math.random() * 0.25 : 0.8 + Math.random() * 0.3; }
        else { a.prossima -= dt; if (a.prossima <= 0) { a.raffica = 0.15 + Math.random() * (a.morente ? 1.4 : 0.4); a.prossima = (a.morente ? 1.5 : 7) + Math.random() * (a.morente ? 5 : 18); } }
        a.k += (k - a.k) * Math.min(1, dt * 30);
        if (a.fil) { col.copy(CALDO).multiplyScalar(3.2 * a.k); a.fil.setColorAt(a.i, col); fil = a.fil; }
        if (a.vetro) { col.copy(CALDO_VETRO).multiplyScalar(0.85 * a.k); a.vetro.setColorAt(a.i, col); vetro = a.vetro; }
        a.sp.material.opacity = Math.min(1, 0.6 * a.k);
      });
      if (fil) fil.instanceColor.needsUpdate = true;
      if (vetro) vetro.instanceColor.needsUpdate = true;
      luci.forEach(L => { L.l.intensity = L.int * L.a.k; });
    },
  };
}
