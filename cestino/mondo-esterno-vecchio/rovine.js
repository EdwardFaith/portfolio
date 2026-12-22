/* LE COSE CHE SI ROMPONO, FUORI: barili che esplodono (a catena), casse con dentro qualcosa, vetrine che si
   frantumano, carcasse d'auto che prendono fuoco e saltano, cavi scoperti nelle pozzanghere (si spengono
   sparando alla centralina), assi inchiodate sulle porte (si sfondano e si passa).
   Pochi materiali, geometrie condivise; le vetrine sono una InstancedMesh sola. Niente setTimeout: tutto
   corre nell'update, cosi' col menu aperto si ferma. */
import * as THREE from 'three';

export function rovine(o) {
  const { g, colliders, ostacoli, dentro, libero, terra, E, A, COLORI, hi, telefono, aloneT, premio, colpi, say, impronte, zone } = o;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  let seme = 7741; const r = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
  const tela = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const M = {
    barile: new THREE.MeshStandardMaterial({ map: tela(128, 64, (f, w, h) => { f.fillStyle = '#8a1a10'; f.fillRect(0, 0, w, h); f.fillStyle = '#d8b020'; f.fillRect(0, 26, w, 12); f.fillStyle = '#141414'; f.font = 'bold 11px Arial'; f.fillText('☢ INFIAMMABILE', 14, 36); for (let k = 0; k < 160; k++) { f.fillStyle = `rgba(60,30,10,${Math.random() * 0.4})`; f.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3); } }), roughness: 0.6, metalness: 0.5 }),
    cassa: new THREE.MeshStandardMaterial({ map: tela(64, 64, (f, w, h) => { f.fillStyle = '#7a5630'; f.fillRect(0, 0, w, h); f.strokeStyle = '#4a3018'; f.lineWidth = 3; for (let y = 0; y < h; y += 16) { f.beginPath(); f.moveTo(0, y); f.lineTo(w, y); f.stroke(); } f.lineWidth = 5; f.strokeRect(2, 2, w - 4, h - 4); f.beginPath(); f.moveTo(2, 2); f.lineTo(w - 2, h - 2); f.stroke(); }), roughness: 0.85 }),
    asse: new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.9 }),
    vetro: new THREE.MeshStandardMaterial({ color: 0x8aa0a8, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.38, depthWrite: false }),
    auto: new THREE.MeshStandardMaterial({ color: 0x3a2a24, roughness: 0.75, metalness: 0.45 }),
    autoB: new THREE.MeshStandardMaterial({ color: 0x0c0a0a, roughness: 0.9 }),
    ruggine: new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.95, metalness: 0.2 }),
    acqua: new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.02, metalness: 0.4, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    cavo: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.6 }),
    scatola: new THREE.MeshStandardMaterial({ color: 0x5a6a5a, roughness: 0.6, metalness: 0.5 }),
    spia: new THREE.MeshBasicMaterial({ color: 0xff3a1a, toneMapped: false }),
    fuoco: new THREE.SpriteMaterial({ map: aloneT, color: 0xff6a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  };
  const GEO = {
    barile: new THREE.CylinderGeometry(0.32, 0.32, 0.95, 12),
    cassa: new THREE.BoxGeometry(0.8, 0.8, 0.8),
    scheggia: new THREE.BoxGeometry(0.5, 0.06, 0.14),
    lamiera: new THREE.BoxGeometry(0.4, 0.04, 0.3),
    asse: new THREE.BoxGeometry(1, 0.2, 0.05)
  };
  const cose = [];   // tutto quello che si colpisce: { tipo, hp, mesh(es), x, z, col }
  const togliCol = c => { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); };
  const togliOst = m => { const i = ostacoli.indexOf(m); if (i >= 0) ostacoli.splice(i, 1); };
  const vola = (geo, mat, p, n, vel) => { for (let k = 0; k < n; k++) { const m = new THREE.Mesh(geo, mat); m.position.copy(p).add(V3((r() - 0.5) * 0.6, r() * 0.5, (r() - 0.5) * 0.6)); m.rotation.set(r() * 6, r() * 6, r() * 6); m.raycast = () => { }; g.add(m); E.lancia(m, V3((r() - 0.5) * vel, 1.5 + r() * vel * 0.6, (r() - 0.5) * vel), V3(r() * 12, r() * 12, r() * 12), true); } };

  // dove: un punto libero lungo un muro (cosi' i barili e le casse non stanno in mezzo alla strada)
  const vicinoMuro = (x, z) => { for (const [dx, dz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (!dentro(x + dx, z + dz)) return true; return false; };
  const punto = (zona, muro) => { for (let k = 0; k < 60; k++) { const [a, b, c, d] = zona[(r() * zona.length) | 0], x = a + 0.8 + r() * (b - a - 1.6), z = c + 0.8 + r() * (d - c - 1.6); if (!libero(x, z) || (muro && !vicinoMuro(x, z)) || cose.some(q => Math.hypot(q.x - x, q.z - z) < 2.5)) continue; return [x, z]; } return null; };

  /* ---- i barili ---- */
  const nuovoBarile = (x, z) => {
    const y = terra(x, z), m = new THREE.Mesh(GEO.barile, M.barile); m.position.set(x, y + 0.48, z); m.rotation.y = r() * 6; m.castShadow = !!hi; g.add(m); ostacoli.push(m);
    const col = { x, z, w: 0.6, d: 0.6 }; colliders.push(col);
    const q = { tipo: 'barile', hp: 3, m, x, z, y, col }; m.userData.rovina = q; cose.push(q);
  };
  /* ---- le casse ---- */
  const nuovaCassa = (x, z, ry = r()) => {
    const y = terra(x, z), m = new THREE.Mesh(GEO.cassa, M.cassa); m.position.set(x, y + 0.4, z); m.rotation.y = ry; m.castShadow = !!hi; g.add(m); ostacoli.push(m);
    const col = { x, z, w: 0.85, d: 0.85 }; colliders.push(col);
    const q = { tipo: 'cassa', hp: 2, m, x, z, y, col }; m.userData.rovina = q; cose.push(q);
  };
  /* ---- le carcasse d'auto ---- */
  const nuovaAuto = (x, z, ry) => {
    const y = terra(x, z), gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; g.add(gr);
    const sc = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 4.2), M.auto); sc.position.y = 0.6; gr.add(sc);
    const ab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.1), M.auto); ab.position.set(0, 1.2, -0.3); gr.add(ab);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.42, 2.0), M.autoB); fin.position.set(0, 1.22, -0.3); gr.add(fin);
    for (const sx of [-1, 1]) for (const sz of [-1.35, 1.35]) { const ru = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 10), M.autoB); ru.rotation.z = Math.PI / 2; ru.position.set(sx * 0.85, 0.32, sz); gr.add(ru); }
    gr.traverse(m => { if (m.isMesh) { m.castShadow = !!hi; ostacoli.push(m); } });
    const c = Math.abs(Math.cos(ry)) > 0.7, col = { x, z, w: c ? 1.9 : 4.3, d: c ? 4.3 : 1.9 }; colliders.push(col);
    const fuoco = []; for (let k = 0; k < 3; k++) { const s = new THREE.Sprite(M.fuoco); s.scale.set(1.2, 1.8, 1); s.position.set((r() - 0.5) * 1, 1.4, (r() - 0.5) * 2); s.visible = false; gr.add(s); fuoco.push(s); }
    const q = { tipo: 'auto', hp: 14, gr, x, z, y, col, fuoco, brucia: 0 }; gr.traverse(m => { m.userData.rovina = q; }); cose.push(q);
  };
  /* ---- le auto ferme di fuori.js: disegnate tutte insieme (InstancedMesh), si rompono come le carcasse ----
     lista: [{ x, z, y, ry, col, nascondi }]; ogni mesh ha in userData.lista l'auto di ogni istanza */
  const AUTO_I = { tipo: 'autoI' };
  function autoFerme(lista, meshes) {
    lista.forEach(a => {
      const fg = new THREE.Group(); fg.position.set(a.x, a.y, a.z); g.add(fg);
      const fuoco = []; for (let k = 0; k < 2; k++) { const s = new THREE.Sprite(M.fuoco); s.scale.set(1.3, 1.9, 1); s.position.set((r() - 0.5) * 0.8, 1.4, (r() - 0.5) * 1.8); s.visible = false; fg.add(s); fuoco.push(s); }
      a.q = { tipo: 'auto', hp: 14, gr: null, fg, x: a.x, z: a.z, y: a.y, ry: a.ry, col: a.col, fuoco, brucia: 0, nascondi: a.nascondi }; cose.push(a.q);
    });
    meshes.forEach(m => { m.userData.rovina = AUTO_I; ostacoli.push(m); });
  }
  // il relitto di un'auto ferma: la scocca bruciata e schiacciata, l'abitacolo sfondato, i cerchi senza gomme
  const relittoFermo = q => {
    const gr = new THREE.Group(); gr.position.set(q.x, q.y - 0.12, q.z); gr.rotation.set(0, q.ry, (r() - 0.5) * 0.12); g.add(gr);
    const sc = new THREE.Mesh(GEO.rScocca || (GEO.rScocca = new THREE.BoxGeometry(1.78, 0.55, 4.3)), M.ruggine); sc.position.y = 0.6; sc.rotation.x = (r() - 0.5) * 0.06; gr.add(sc);
    const ab = new THREE.Mesh(GEO.rAbit || (GEO.rAbit = new THREE.BoxGeometry(1.5, 0.34, 1.9)), M.autoB); ab.position.set(0, 1.04, -0.3); ab.rotation.z = (r() - 0.5) * 0.2; gr.add(ab);
    gr.traverse(m => { if (m.isMesh) { m.castShadow = !!hi; ostacoli.push(m); } });
    q.fg.position.y = q.y - 0.12; return gr;
  };
  /* ---- i cavi nelle pozzanghere: la pozza, il cavo che sfrigola, la centralina con la spia ---- */
  const cavi = [];
  const nuovoCavo = (x, z) => {
    const y = terra(x, z);
    const p = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2), M.acqua); p.position.set(x, y + 0.02, z); p.raycast = () => { }; g.add(p);
    const cv = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 5), M.cavo); cv.rotation.z = Math.PI / 2 - 0.5; cv.rotation.y = r() * 6; cv.position.set(x, y + 0.7, z); cv.raycast = () => { }; g.add(cv);
    // la centralina: un passo piu' in la', contro il muro
    let bx = x, bz = z; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!dentro(x + dx * 1.2, z + dz * 1.2)) { bx = x + dx * 0.9; bz = z + dz * 0.9; break; }
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), M.scatola); b.position.set(bx, y + 1.3, bz); g.add(b); ostacoli.push(b);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), M.spia); sp.position.set(bx, y + 1.72, bz); sp.raycast = () => { }; g.add(sp);
    const q = { tipo: 'centralina', hp: 2, m: b, x: bx, z: bz, y, sp, pozza: { x, z, y }, vivo: true, t: r() * 3 };
    b.userData.rovina = q; cose.push(q); cavi.push(q);
  };
  /* ---- le assi inchiodate su una porta: [x, z, larghezza, lungo x?] ---- */
  const nuoveAssi = (x, z, w, lungoX) => {
    const y = terra(x, z), gr = new THREE.Group(); gr.position.set(x, y, z); if (!lungoX) gr.rotation.y = Math.PI / 2; g.add(gr);
    for (let k = 0; k < 6; k++) { const a = new THREE.Mesh(GEO.asse, M.asse); a.scale.x = w + 0.4; a.position.set((r() - 0.5) * 0.2, 0.35 + k * 0.36, (k % 2) * 0.06); a.rotation.z = (r() - 0.5) * 0.35; a.castShadow = !!hi; gr.add(a); ostacoli.push(a); }
    for (const s of [-1, 1]) { const c = new THREE.Mesh(GEO.cassa, M.cassa); c.scale.setScalar(0.8); c.position.set(s * w * 0.3, 0.32, 0.5); gr.add(c); ostacoli.push(c); }
    const col = { x, z, w: lungoX ? w : 0.6, d: lungoX ? 0.6 : w }; colliders.push(col);
    const q = { tipo: 'assi', hp: 7, gr, x, z, y, col }; gr.traverse(m => { m.userData.rovina = q; }); cose.push(q);
  };
  /* ---- le vetrine: i pianterreni dei palazzi che danno su una strada ---- */
  const vetrine = [], NV = telefono ? 24 : 56;
  const vetrineI = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.0, 0.05), M.vetro, NV); vetrineI.count = 0; g.add(vetrineI); ostacoli.push(vetrineI);
  vetrineI.userData.rovina = { tipo: 'vetrina' };
  const DUM = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  if (impronte) {
    for (const k of impronte) {
      if (vetrine.length >= NV) break;
      if (k.w < 4 || k.d < 4) continue;
      // i quattro lati: dove davanti si cammina, una vetrina al pianterreno
      for (const [lx, lz, ry0] of [[0, k.d / 2, 0], [0, -k.d / 2, Math.PI], [k.w / 2, 0, Math.PI / 2], [-k.w / 2, 0, -Math.PI / 2]]) {
        if (vetrine.length >= NV || r() < 0.55) continue;
        const nx = lx === 0 ? 0 : Math.sign(lx), nz = lz === 0 ? 0 : Math.sign(lz);
        const fx = k.x + k.c * (lx + nx * 0.07) + k.s * (lz + nz * 0.07), fz = k.z - k.s * (lx + nx * 0.07) + k.c * (lz + nz * 0.07);
        const ax = k.x + k.c * (lx + nx * 1.4) + k.s * (lz + nz * 1.4), az = k.z - k.s * (lx + nx * 1.4) + k.c * (lz + nz * 1.4);
        if (!dentro(ax, az)) continue;
        const y = terra(ax, az); DUM.position.set(fx, y + 1.3, fz); DUM.rotation.set(0, Math.atan2(k.s, k.c) + ry0, 0); DUM.scale.set(1, 1, 1); DUM.updateMatrix();
        vetrineI.setMatrixAt(vetrine.length, DUM.matrix); vetrine.push({ x: fx, y: y + 1.3, z: fz, via: false });
      }
    }
    vetrineI.count = vetrine.length; vetrineI.instanceMatrix.needsUpdate = true; vetrineI.computeBoundingSphere();
  }

  // si distribuisce: barili e casse nelle zone, le auto lungo le strade larghe, i cavi negli angoli
  const NB = telefono ? 10 : 18, NC = telefono ? 12 : 22, NA = telefono ? 4 : 8, NK = telefono ? 3 : 6;
  for (let k = 0; k < NB; k++) { const p = punto(zone, true); if (p) { nuovoBarile(p[0], p[1]); if (r() < 0.4) { const p2 = [p[0] + 0.7, p[1] + 0.2]; if (libero(p2[0], p2[1])) nuovoBarile(p2[0], p2[1]); } } }
  for (let k = 0; k < NC; k++) { const p = punto(zone, true); if (p) nuovaCassa(p[0], p[1]); }
  for (let k = 0; k < NA; k++) { const p = punto(zone, true); if (!p) continue; let ry = 0; if (!dentro(p[0] + 2, p[1]) || !dentro(p[0] - 2, p[1])) ry = 0; else ry = Math.PI / 2; const c = Math.abs(Math.cos(ry)) > 0.7; let ok = true; for (let a = -2.2; a <= 2.2; a += 0.5) { const x = p[0] + (c ? 0 : a), z = p[1] + (c ? a : 0); if (!libero(x, z)) { ok = false; break; } } if (ok) nuovaAuto(p[0], p[1], ry + (r() - 0.5) * 0.3); }
  for (let k = 0; k < NK; k++) { const p = punto(zone, true); if (p) nuovoCavo(p[0], p[1]); }
  (o.assi || []).forEach(([x, z, w, lx]) => nuoveAssi(x, z, w, lx));

  /* ---- il colpo, la rottura ---- */
  function rompi(q, dir) {
    if (q.via) return; q.via = true;
    if (q.col) togliCol(q.col);
    const p = V3(q.x, (q.y || 0) + 0.6, q.z);
    if (q.tipo === 'barile') {
      g.remove(q.m); togliOst(q.m); vola(GEO.lamiera, M.barile, p, telefono ? 3 : 6, 7);
      q.boom = 0.12;   // un attimo dopo: cosi' le catene di barili scoppiano una dopo l'altra
      boom.push(q);
    } else if (q.tipo === 'cassa') {
      g.remove(q.m); togliOst(q.m); vola(GEO.scheggia, M.cassa, p, telefono ? 4 : 8, 4); E.emetti(p, V3(0, 0.5, 0), 10, 1.6, COLORI.POLVERE, 1.2); A.suono('tonfo', 0.5);
      const u = r(); if (u < 0.5) { premio && premio(q.x, q.z, 1 + (r() < 0.3 ? 1 : 0)); } else if (u < 0.8) { colpi && colpi(q.x, q.z); say && say('nella cassa: dei colpi'); }
    } else if (q.tipo === 'assi') {
      q.gr.traverse(m => { if (m.isMesh) togliOst(m); }); g.remove(q.gr); vola(GEO.asse, M.asse, p, telefono ? 4 : 7, 5); vola(GEO.scheggia, M.cassa, p, telefono ? 3 : 6, 4); E.emetti(p, V3(0, 0.4, 0), 14, 1.8, COLORI.POLVERE, 1.4); A.suono('tonfo', 0.8); say && say('le assi saltano: si passa');
    } else if (q.tipo === 'auto' && !q.gr) {   // un'auto ferma di fuori.js: sparisce l'istanza, resta il relitto
      q.nascondi(); q.gr = relittoFermo(q); q.fuoco.forEach(s => { s.visible = true; s.scale.multiplyScalar(1.6); });
      colliders.push(q.col); q.via = 'relitto';
      q.boom = 0.05; boom.push(q); vola(GEO.lamiera, M.auto, p, telefono ? 4 : 9, 9);
    } else if (q.tipo === 'auto') {
      q.gr.traverse(m => { if (m.isMesh) togliOst(m); m.userData.rovina = null; }); q.fuoco.forEach(s => { s.visible = true; s.scale.multiplyScalar(1.6); });
      q.gr.children.forEach(m => { if (m.isMesh) m.material = M.ruggine; }); q.gr.position.y -= 0.18; q.gr.rotation.z = (r() - 0.5) * 0.15;
      colliders.push(q.col); q.via = 'relitto';
      q.boom = 0.05; boom.push(q); vola(GEO.lamiera, M.auto, p, telefono ? 4 : 9, 9);
    } else if (q.tipo === 'centralina') {
      q.vivo = false; q.sp.visible = false; E.emetti(V3(q.x, q.y + 1.3, q.z), V3(0, 0.5, 0), 16, 2.4, COLORI.SCINTILLA, 1.2); A.suono('pistola', 0.3); say && say('la centralina salta: il cavo è morto');
      togliOst(q.m);
    }
  }
  const boom = [];
  function colpo(hO, forza, pL) {
    const ud = hO.object.userData; let q = ud && ud.rovina; if (!q) return false;
    if (q.tipo === 'autoI') { const a = ud.lista && ud.lista[hO.instanceId]; q = a && a.q; if (!q) return true; }   // un'auto ferma: quale, dall'istanza colpita
    if (q.tipo === 'vetrina') {
      const id = hO.instanceId; if (id == null || !vetrine[id] || vetrine[id].via) return true; const v = vetrine[id]; v.via = true;
      vetrineI.setMatrixAt(id, ZERO); vetrineI.instanceMatrix.needsUpdate = true;
      const p = V3(v.x, v.y, v.z); for (let k = 0; k < (telefono ? 2 : 4); k++) E.emetti(p.clone().add(V3((r() - 0.5) * 2, (r() - 0.5) * 1.5, 0)), V3(0, 0.2, 0), 12, 2.2, [[0.7, 0.8, 0.85], [0.9, 0.95, 1]], 1.4);
      A.suono('vuoto', 0.5); A.suono('cartuccia', 0.6); return true;
    }
    if (q.via === true) return true;
    q.hp -= forza;
    E.emetti(pL, V3(0, 0.5, 0), 6, 1.6, q.tipo === 'cassa' || q.tipo === 'assi' ? COLORI.POLVERE : COLORI.SCINTILLA, 1);
    if (q.tipo === 'auto' && q.hp < 7 && !q.brucia) { q.brucia = 1; q.fuoco.forEach(s => { s.visible = true; }); say && say('la macchina prende fuoco: allontanati'); }
    if (q.hp <= 0) rompi(q, null);
    return true;
  }
  function esplosione(pl, R, forza) {
    cose.forEach(q => { if (q.via === true) return; const d = Math.hypot(q.x - pl.x, q.z - pl.z); if (d > R + 0.6) return; q.hp -= forza * (1 - d / (R + 0.6)) * 1.5; if (q.tipo === 'auto' && q.hp < 7 && !q.brucia) { q.brucia = 1; q.fuoco.forEach(s => { s.visible = true; }); } if (q.hp <= 0 && q.via !== 'relitto') rompi(q, null); });
    vetrine.forEach((v, id) => { if (v.via || Math.hypot(v.x - pl.x, v.z - pl.z) > R + 1.5) return; colpo({ object: vetrineI, instanceId: id }, 1, V3(v.x, v.y, v.z)); });
  }

  /* ---- l'update: le esplosioni ritardate, il fuoco, i cavi che sfrigolano e scottano ---- */
  let scossaT = 0;
  function update(t, dt, cam, esplodi) {
    for (let i = boom.length - 1; i >= 0; i--) { const q = boom[i]; q.boom -= dt; if (q.boom <= 0) { boom.splice(i, 1); esplodi(V3(q.x, q.y + 0.6, q.z), q.tipo === 'auto' ? 4.2 : 3.4, q.tipo === 'auto' ? 11 : 9); } }
    cose.forEach(q => {
      if (q.tipo === 'auto' && (q.brucia || q.via === 'relitto')) { q.fuoco.forEach((s, k) => { s.material.opacity = 0.6 + 0.4 * Math.sin(t * 9 + k * 2); s.position.y = 1.4 + Math.sin(t * 5 + k) * 0.1; }); if (q.brucia && q.via !== 'relitto') { q.hp -= dt * 0.9; if (q.hp <= 0) rompi(q, null); } if (Math.random() < dt * 3) E.emetti(V3(q.x, q.y + 1.8, q.z), V3(0, 1, 0), 2, 1.2, COLORI.FUMO, 0.5); }
    });
    scossaT -= dt;
    cavi.forEach(q => {
      if (!q.vivo) return; q.t -= dt;
      const d = Math.hypot(cam.x - q.pozza.x, cam.z - q.pozza.z), vicino = d < 25;
      if (vicino && q.t <= 0) { q.t = 0.15 + Math.random() * 0.9; E.emetti(V3(q.pozza.x, q.pozza.y + 0.15, q.pozza.z), V3(0, 1, 0), telefono ? 4 : 9, 2.2, COLORI.SCINTILLA, 1.6); if (d < 10) A.suono('cartuccia', 0.12); }
      q.sp.visible = Math.sin(t * 8) > 0;
      if (d < 1.5 && scossaT <= 0 && Math.abs(cam.y - q.pozza.y - 1.6) < 1) { scossaT = 0.45; A.danneggia(9); E.emetti(V3(cam.x, q.pozza.y + 0.3, cam.z), V3(0, 1, 0), 14, 2.6, COLORI.SCINTILLA, 1.4); say && say('la pozza è elettrica: spara alla centralina'); }
    });
  }
  return { update, colpo, esplosione, cose, vetrine, cavi, autoFerme };
}
