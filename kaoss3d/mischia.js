/* =========================================================
   LE MANI — il corpo a corpo, uguale nell'open world e in Lucidus.
   · PUGNI: un colpo = un pugno, sinistro e poi destro; il TERZO di fila e' la SPINTA a due mani:
     chi ti sta davanti vola indietro; se dietro c'e' un muro ci sbatte, e a volte non si rialza
   · SPALLATA: se stai correndo il colpo e' una spallata, butta giu' chi trovi davanti
   · PESTONE: guardando per terra il colpo e' un calcio dall'alto: su chi e' giu', o sul pavimento (che si crepa)
   · AFFERRA: lo prendi per i fianchi e lo sollevi. Scalcia, si dimena, la presa cala (la barra sotto
     il mirino) e quando finisce ti scappa graffiandoti. Intanto ti fa da SCUDO: i colpi li prende lui
   · con uno in mano: lo STRAPPI IN DUE, lo LANCI addosso agli altri, o — guardando per terra — lo
     SCHIANTI al suolo: l'onda butta giu' chi ti sta intorno
   Computer: G (un colpo = pugno, tenuto = afferra). Con uno in mano: clic = strappa, G = lancia (giu': schianta).
   Telefono: nessun tasto, si tocca lo schermo. Tocco = pugno, dito tenuto = afferra. Con uno in mano:
   tocco = lo lanci li' (toccando in basso lo schianti), dito tenuto = lo strappi.
   Ogni stanza dice com'e' fatta la sua gente in S.prese: uno o piu' «sistemi»
   (le margherite: orda() in guerra.js; i banditi: fuori.js; gli omini lampadina: gioco2.js).
   Un sistema: { libero, terra, cerca, afferra, radice, fianchi, vivo, posa, lascia,
   strappa, vola, atterra, spingi, urta } — tutto nelle coordinate del gruppo della stanza.
   I pugni e il pestone usano quello che usano le armi: S.bersagli(), S.colpisci(), S.ostacoli, S.pavimento.
   ========================================================= */
import * as THREE from 'three';
import { creaBraccio, PIATTE, sangueP, forteP } from './stanze/braccia.js?v=1';

export function mani(ctx, A, { telefono, guantoM, puntaVerso, COLORI }) {
  const cam = ctx.camera, st = () => ctx.viaggio.st;
  const M = { stato: 'libere', t: 0, chi: null, P: null, S: null, usi: +(localStorage.getItem('kaoss/mani2') || 0), combo: 0, ultimo: -9, coda: false, resta: 0, lato: -1, scudo: 0 };
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const tmp = V(), tmp2 = V(), cW = V(), off = V(), meta = V(), dirT = V(), su = V(0, 1, 0), giuC = V(), origR = V(), dirR = V();
  const q = new THREE.Quaternion(), ray = new THREE.Raycaster();
  const NIENTE = [];
  const sistemi = () => { const S = A.stanza; if (!S || !S.prese) return NIENTE; return Array.isArray(S.prese) ? S.prese : [S.prese]; };
  const pronte = () => A.visibile && A.stanza && !A.morto && sistemi().length > 0;
  // il colpo d'arresto: per un attimo il mondo quasi si ferma (main.js rallenta il dt), e il colpo pesa
  const ferma = s => { ctx.fermo = Math.max(ctx.fermo || 0, s); };
  const fx = (pl, dir, n, v, col, sz) => { const S = A.stanza; if (S && S.effetti && COLORI && COLORI[col]) S.effetti.emetti(pl, dir, n, v, COLORI[col], sz); };

  /* ---- le braccia: la spalla (fuori campo), l'omero, il gomito, l'avambraccio nella manica, il guanto nero dell'armeria.
     La mano va dove dice la posa; il gomito lo trova un IK a due ossa (in basso e in fuori): cosi' il braccio parte
     sempre dal corpo. Un pugno nasce dalla spalla, una presa tira con tutte e due le braccia ---- */
  const mv = new THREE.Group(); mv.name="braccia"; cam.add(mv); mv.visible = false;
  // le maniche del cappotto (lo stesso di corpo.js): lana marrone scuro, la trama e le cuciture (si vede la forma del braccio, non un tubo nero)
  const telaC = document.createElement('canvas'); telaC.width = telaC.height = 128;
  {
    const f = telaC.getContext('2d'); f.fillStyle = '#3e342c'; f.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) { f.fillStyle = y % 4 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,240,.05)'; f.fillRect(0, y, 128, 1); }
    for (let x = 0; x < 128; x += 2) { f.fillStyle = 'rgba(0,0,0,.08)'; f.fillRect(x, 0, 1, 128); }
    for (let i = 0; i < 900; i++) { f.fillStyle = `rgba(${Math.random() < 0.5 ? '20,18,12' : '120,112,90'},${Math.random() * 0.18})`; f.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1); }
    f.strokeStyle = 'rgba(20,18,12,.55)'; f.lineWidth = 1; f.setLineDash([3, 2]); f.beginPath(); f.moveTo(64, 0); f.lineTo(64, 128); f.stroke();
  }
  const telaT = new THREE.CanvasTexture(telaC); telaT.colorSpace = THREE.SRGBColorSpace; telaT.wrapS = telaT.wrapT = THREE.RepeatWrapping; telaT.repeat.set(2, 2);
  const manicaM = new THREE.MeshStandardMaterial({ map: telaT, bumpMap: telaT, bumpScale: 0.6, color: 0x9a8e84, roughness: 0.9 });
  const polsinoM = new THREE.MeshStandardMaterial({ color: 0x6a1814, roughness: 0.85 });   // il polsino della camicia rossa, che spunta dalla manica
  const manica2M = new THREE.MeshStandardMaterial({ map: telaT, color: 0x5a5648, roughness: 0.92 });   // le pieghe e l'orlo, piu' scuri
  const borchiaM = new THREE.MeshStandardMaterial({ color: 0x48443e, roughness: 0.32, metalness: 0.9 });
  const sangueM = new THREE.MeshStandardMaterial({ color: 0x5a0408, roughness: 0.22, metalness: 0.25, transparent: true, opacity: 0, depthWrite: false });
  const gocciaM = new THREE.MeshBasicMaterial({ color: 0x4a0306, transparent: true, opacity: 0.92, depthWrite: false });
  const Y1 = V(0, 1, 0), qX90 = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2);
  const cilU = (r0, r1) => { const ge = new THREE.CylinderGeometry(r1, r0, 1, 14, 1, true); ge.translate(0, 0.5, 0); return ge; };
  // una falange: la capsula e, in fondo, l'articolazione dove attaccare la prossima
  const falange = (par, len, r) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), guantoM); m.rotation.x = Math.PI / 2; m.position.z = -len / 2 - r * 0.2; par.add(m); const j = new THREE.Group(); j.position.z = -len - r * 0.55; par.add(j); return j; };
  function mano(lato) {
    const polso = new THREE.Group(); mv.add(polso);
    // il polsino del guanto, stretto da un laccio di metallo
    const polsino = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.06, 16, 1, true), guantoM); polsino.rotation.x = Math.PI / 2; polsino.position.z = 0.022; polso.add(polsino);
    const laccio = new THREE.Mesh(new THREE.TorusGeometry(0.0455, 0.0055, 5, 18), borchiaM); laccio.position.z = 0.012; polso.add(laccio);
    // il palmo largo e piatto, il dorso appena bombato, il muscolo del pollice
    const palmo = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), guantoM); palmo.scale.set(1.12, 0.5, 1.28); palmo.position.z = -0.036; polso.add(palmo);
    const dorso = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), guantoM); dorso.scale.set(1.15, 0.38, 1.12); dorso.position.set(0, 0.009, -0.042); polso.add(dorso);
    const tenar = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), guantoM); tenar.scale.set(1, 0.8, 1.4); tenar.position.set(-lato * 0.03, -0.012, -0.025); polso.add(tenar);
    // quattro dita a tre falangi, la borchia sulla nocca (col pugno chiuso guarda avanti)
    const dita = [];
    [0.043, 0.05, 0.047, 0.038].forEach((L, i) => {
      const d = new THREE.Group(); d.position.set((i - 1.5) * 0.0215 * -lato, 0.003, -0.079 + Math.abs(i - 1.5) * 0.004); polso.add(d);
      const j1 = falange(d, L * 0.42, 0.0109), j2 = falange(j1, L * 0.3, 0.0103); falange(j2, L * 0.24, 0.0097);
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.0135, 0.0065, 0.011), borchiaM); b.position.set(0, 0.0118, -0.003); d.add(b);
      dita.push({ d, j1, j2 });
    });
    // il pollice: dal lato, girato verso le dita
    const pol = new THREE.Group(); pol.position.set(-lato * 0.046, -0.008, -0.03); pol.rotation.set(0, lato * 0.75, lato * 0.4); polso.add(pol);
    const pj = falange(pol, 0.024, 0.0128), pj2 = falange(pj, 0.019, 0.0118); falange(pj2, 0.014, 0.011);
    const macchia = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 8), sangueM); macchia.scale.set(1.2, 0.58, 1.38); macchia.position.z = -0.037; polso.add(macchia);
    const h = { polso, dita, pj, pj2, pol, lato, p: V(lato * 0.24, -0.62, -0.22), r: V(0.2, 0, 0), c: 0 };
    polso.position.copy(h.p); polso.scale.setScalar(1.14);   // in prima persona una mano vera e' grande: quasi quanto il viso
    return h;
  }
  function braccio(lato) {
    const omero = new THREE.Mesh(cilU(0.078, 0.066), manicaM), avamb = new THREE.Mesh(cilU(0.066, 0.052), manicaM);
    const gomito = new THREE.Mesh(new THREE.SphereGeometry(0.067, 14, 10), manicaM);
    const orlo = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 18), polsinoM);
    const pieghe = [0, 1, 2].map(k => new THREE.Mesh(new THREE.TorusGeometry(0.064 - k * 0.004, 0.0065, 5, 16), manica2M));
    [omero, avamb, gomito, orlo, ...pieghe].forEach(m => mv.add(m));
    return { lato, omero, avamb, gomito, orlo, pieghe, S: V(), E: V(), W: V() };
  }
  const MANI = [mano(-1), mano(1)], BRACCIA = [braccio(-1), braccio(1)];
  /* le braccia che si vedono sono quelle vere, con le ossa (stanze/braccia.js), le stesse di tutto il sito: queste di prima restano
     come scheletro, per le pose e i conti, e non si disegnano piu' */
  for (const h of MANI) h.polso.clear(); for (const B of BRACCIA) [B.omero, B.avamb, B.gomito, B.orlo, ...B.pieghe].forEach(m => mv.remove(m));
  const VERE = [-1, 1].map(l => { const b = creaBraccio(l, { spalla: V(.25, -.47, .05), polo: V(.55, -1, .20) }); mv.add(b.g); return b; }), wV = V(), qV = new THREE.Quaternion(), dV = new Float32Array(21), eV = new THREE.Euler(), CHIUSE = [[-1.65, 'pugno'], [-1.15, 'manico'], [-.35, 'riposo'], [.30, 'aperta'], [.8, 'aperta']];
  const quanto = c => { let i = 0; while (i < CHIUSE.length - 2 && c > CHIUSE[i + 1][0]) i++; const [a, A0] = CHIUSE[i], [b, B0] = CHIUSE[i + 1], k = Math.max(0, Math.min(1, (c - a) / (b - a))); for (let j = 0; j < 21; j++) dV[j] = PIATTE[A0][j] + (PIATTE[B0][j] - PIATTE[A0][j]) * k; return dV; };
  const SPALLA = [V(-0.25, -0.37, 0.15), V(0.25, -0.37, 0.15)], POLO = [V(-0.75, -1, 0.3).normalize(), V(0.75, -1, 0.3).normalize()];
  const BA = 0.33, BB = 0.31, ikD = V(), ikP = V(), segD = V();
  function segmento(m, a, b) { segD.subVectors(b, a); const L = segD.length() || 0.001; m.position.copy(a); m.quaternion.setFromUnitVectors(Y1, segD.multiplyScalar(1 / L)); m.scale.set(1, L, 1); }
  // il sangue che cola dai guanti, goccia a goccia
  const gocce = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 5, 4), gocciaM); m.visible = false; mv.add(m); gocce.push({ m, v: 0, t: 0 }); }
  mv.traverse(o => { if (o.isMesh) { o.renderOrder = 10; o.frustumCulled = false; o.raycast = () => { }; } });
  // le pose, per la mano destra (la sinistra e' lo specchio): posizione, rotazione, quanto sono chiuse le dita
  const POSE = {
    giu: { p: [0.26, -0.66, -0.24], r: [0.3, 0, -0.2], c: 0.1 },
    guardia: { p: [0.17, -0.27, -0.42], r: [0.4, 0, -0.5], c: -0.7 },
    guardiaP: { p: [0.135, -0.235, -0.4], r: [0.5, 0.1, -0.6], c: -1.6 },
    carica: { p: [0.18, -0.25, -0.3], r: [0.62, 0.15, -0.9], c: -1.65 },
    pugno: { p: [0.045, -0.15, -0.64], r: [0.04, -0.05, -0.18], c: -1.65 },
    spinta: { p: [0.135, -0.12, -0.68], r: [1.38, 0.05, -0.12], c: 0.12 },
    spalla: { p: [0.04, -0.3, -0.36], r: [0.25, 0.85, -1.2], c: -1.4 },
    equilibrio: { p: [0.44, -0.32, -0.42], r: [0.25, -0.4, -0.95], c: 0.25 },
    afferra: { p: [0.27, -0.3, -0.66], r: [0.08, 0, -1.3], c: 0.3 },
    tiene: { p: [0.235, -0.4, -0.64], r: [0.12, 0, -1.42], c: -1.15 },
    strappoSu: { p: [0.2, -0.22, -0.64], r: [0.3, 0, -1.25], c: -1.35 },
    strappoGiu: { p: [0.22, -0.56, -0.64], r: [-0.25, 0, -1.45], c: -1.35 },
    strappatoSu: { p: [0.36, -0.02, -0.52], r: [0.55, 0, -0.9], c: -0.6 },
    strappatoGiu: { p: [0.34, -0.74, -0.46], r: [-0.4, 0, -1.2], c: -0.6 },
    lancia: { p: [0.1, -0.04, -0.76], r: [1.05, 0, -0.25], c: 0.35 },
    alza: { p: [0.19, 0.15, -0.48], r: [0.4, 0, -1.35], c: -1.3 },
    schianta: { p: [0.17, -0.52, -0.66], r: [-0.45, 0, -1.3], c: -1.3 }
  };
  function verso(h, nome, k, dx = 0, dy = 0, dz = 0) {
    const P = POSE[nome], L = h.lato;
    meta.set(P.p[0] * L + dx, P.p[1] + dy, P.p[2] + dz); h.p.lerp(meta, k);
    h.r.x += (P.r[0] - h.r.x) * k; h.r.y += (P.r[1] * L - h.r.y) * k; h.r.z += (P.r[2] * L - h.r.z) * k; h.c += (P.c - h.c) * k;
  }
  // senza ammorbidire: da una posa all'altra lungo e (0..1, e oltre 1 per lo slancio che supera il bersaglio)
  function tra(h, nA, nB, e, dz = 0) {
    const A2 = POSE[nA], B2 = POSE[nB], L = h.lato, f = (a, b) => a + (b - a) * e;
    h.p.set(f(A2.p[0], B2.p[0]) * L, f(A2.p[1], B2.p[1]), f(A2.p[2], B2.p[2]) + dz);
    h.r.set(f(A2.r[0], B2.r[0]), f(A2.r[1], B2.r[1]) * L, f(A2.r[2], B2.r[2]) * L); h.c = f(A2.c, B2.c);
  }
  const fuori = x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };   // easeOutBack: arriva, supera, torna
  // il corpo dietro le braccia: si gira nel pugno, va avanti nella spallata (si ammorbidisce da solo)
  const corpo = { x: 0, y: 0, z: 0, ry: 0, rz: 0 }, corpoT = { x: 0, y: 0, z: 0, ry: 0, rz: 0 };
  function applica(dt) {
    const kc = 1 - Math.exp(-dt * 16);
    for (const k in corpo) { corpo[k] += (corpoT[k] - corpo[k]) * kc; corpoT[k] = 0; }
    mv.position.set(corpo.x, corpo.y, corpo.z); mv.rotation.set(0, corpo.ry, corpo.rz);
    MANI.forEach((h, i) => {
      h.polso.position.copy(h.p); h.polso.rotation.set(h.r.x, h.r.y, h.r.z);
      { const L = h.lato; wV.set(h.p.x * L, h.p.y, h.p.z); qV.setFromEuler(eV.set(h.r.x, h.r.y, h.r.z)); if (L < 0) { qV.y *= -1; qV.z *= -1; } VERE[i].daPolso(wV, qV, quanto(h.c)); sangueP.value = sangueM.opacity; forteP.value = 2.8; }
      h.dita.forEach((f, j) => { f.d.rotation.x = h.c * (0.85 + j * 0.05) * (M.stato==="tiene" ? .75+.25*Math.min(1,Math.max(0,M.t*9-j*.18)) : 1); f.j1.rotation.x = h.c * 1.05; f.j2.rotation.x = h.c * 0.75; });
      h.pj.rotation.x = h.c * 0.45; h.pj2.rotation.x = h.c * 0.55;
      { const ch = Math.max(0, Math.min(1, -h.c / 1.6)), L = h.lato, pol = h.pol;   /* il pollice: aperto di lato; nel pugno scende sotto le dita (non resta su a uncino) */
        pol.rotation.set(-0.9 * ch, L * (0.75 - 0.4 * ch), L * (0.4 + 0.5 * ch)); pol.position.set(-L * (0.046 - 0.006 * ch), -0.008 - 0.014 * ch, -0.03 - 0.015 * ch); }
      // il braccio: dal polsino alla spalla; se non arriva, la spalla va avanti (il pugno porta il corpo)
      const B = BRACCIA[i];
      B.W.set(0, 0, 0.05).applyEuler(h.polso.rotation).add(h.p);
      B.S.copy(SPALLA[i]);
      ikD.subVectors(B.W, B.S); let d = ikD.length(); ikD.multiplyScalar(1 / (d || 1));
      const Lmax = BA + BB - 0.004; if (d > Lmax) { B.S.addScaledVector(ikD, d - Lmax); d = Lmax; }
      const ca = Math.max(-1, Math.min(1, (BA * BA + d * d - BB * BB) / (2 * BA * d))), sa = Math.sqrt(1 - ca * ca);
      ikP.copy(POLO[i]).addScaledVector(ikD, -POLO[i].dot(ikD)).normalize();
      B.E.copy(B.S).addScaledVector(ikD, BA * ca).addScaledVector(ikP, BA * sa);
      segmento(B.omero, B.S, B.E); segmento(B.avamb, B.E, B.W); B.gomito.position.copy(B.E);
      q.copy(B.avamb.quaternion).multiply(qX90);
      B.orlo.position.lerpVectors(B.E, B.W, 0.985); B.orlo.quaternion.copy(q);
      B.pieghe.forEach((m, k) => { m.position.lerpVectors(B.E, B.W, 0.2 + k * 0.24); m.quaternion.copy(q); });
    });
  }

  /* ---- dove sei, dove guardi (nelle coordinate della stanza) ---- */
  function qui() { cam.getWorldPosition(cW); return A.stanza.g.worldToLocal(cW.clone()); }
  function avantiH() { const y = st().yaw; return { x: -Math.sin(y), z: -Math.cos(y) }; }
  function bersaglio(R) {
    const o = qui(), f = avantiH(); let best = null;
    for (const P of sistemi()) { const r = P.cerca(o, f, R); if (r && (!best || r.d < best.d)) best = { chi: r.chi, d: r.d, P }; }
    return best;
  }
  // il punto dove tieni i fianchi: davanti a te, un po' piu' giu' degli occhi
  function presa(out) {
    cam.getWorldPosition(cW); const y = st().yaw;
    out.set(cW.x - Math.sin(y) * 0.76, cW.y - 0.47, cW.z - Math.cos(y) * 0.76);
    return A.stanza.g.worldToLocal(out);
  }
  // mette il corpo con i fianchi in c, girato verso di te (yaw), piegato indietro (lean), di traverso (roll)
  function piazza(root, P, chi, c, yaw, lean, roll) {
    root.rotation.order = 'YXZ'; root.rotation.set(lean, yaw, roll);
    off.set(0, P.fianchi(chi), 0).applyEuler(root.rotation); root.position.copy(c).sub(off);
  }
  const giro = a => Math.atan2(Math.sin(a), Math.cos(a));
  // pochi raggi corti a ventaglio dagli occhi, come le lame (guerra.js): il primo corpo che tocca prende il colpo
  function colpoAvanti(R, forza, ampiezza, giu) {
    const S = A.stanza; if (!S || !S.bersagli) return null;
    const bers = S.bersagli(); cam.getWorldPosition(origR); cam.getWorldQuaternion(q);
    let best = null, bestD = null;
    for (let k = -2; k <= 2; k++) {
      const a = k * ampiezza;
      dirR.set(Math.sin(a), -giu, -Math.cos(a)).normalize().applyQuaternion(q);
      ray.set(origR, dirR); ray.far = R; ray.camera = cam;
      const h = ray.intersectObjects(bers, false)[0];
      if (h && (!best || h.distance < best.distance)) { best = h; bestD = dirR.clone(); }
    }
    if (best) { S.colpisci(best.object, best.point.clone(), bestD, forza, false); return { chi: true }; }
    // niente corpi: un muro? (le nocche lo sentono)
    if (S.ostacoli) {
      dirR.set(0, -giu, -1).normalize().applyQuaternion(q); ray.set(origR, dirR); ray.far = R * 0.75;
      const h = ray.intersectObjects(S.ostacoli, false)[0];
      if (h) { const pl = S.g.worldToLocal(h.point.clone()); return { muro: true, pl, n: dirR.clone().negate() }; }
    }
    return null;
  }
  // il punto del pavimento che guardi (se e' a portata di piede)
  function piedeA(R, out) {
    const o = qui(), P = sistemi()[0]; cam.getWorldDirection(dirR);
    if (!P || dirR.y > -0.3) return null;
    const y0 = P.terra(o.x, o.z), d = (o.y - y0) / -dirR.y;
    if (d <= 0 || d > R) return null;
    return out.set(o.x + dirR.x * d, y0, o.z + dirR.z * d);
  }

  function vai(s) { M.stato = s; M.t = 0; M.fatto = false; }
  function usato() { M.usi++; try { localStorage.setItem('kaoss/mani2', M.usi); } catch (e) { } }
  function molla(scappa) {
    if (M.root && M.sy) M.root.scale.y = M.sy;   // se era tirato, torna com era
    if (M.chi && M.P) { M.P.lascia(M.chi, !!scappa); if (M.root) M.root.rotation.set(0, M.root.rotation.y, 0); }
    M.chi = null; M.P = null; M.root = null;
  }

  /* ---- i gesti ---- */
  let corsa = 0, ora = 0;   // quanto vai veloce (m/s): sopra i 2 il colpo diventa una spallata; ora: l'orologio del gioco (la serie di pugni)
  M.colpo = () => {
    if (!pronte()) return;
    if (M.stato === 'pugno' || M.stato === 'spinta') { if (M.t > 0.08) M.coda = true; return; }   // il prossimo della serie, appena finisce questo
    if (M.stato !== 'libere') return;
    if (st().pitch < -0.62) { vai('pestone'); A.suono('fendente', 0.3); M.combo = 0; return; }
    if (corsa > 2.05) { vai('spallata'); A.suono('fendente', 0.5); M.combo = 0; return; }
    M.combo = ora - M.ultimo < 0.85 ? M.combo + 1 : 0; M.ultimo = ora;
    if (M.combo >= 2) { M.combo = -1; vai('spinta'); A.suono('fendente', 0.45); return; }
    M.lato = M.combo === 0 ? -1 : 1; vai('pugno'); A.suono('fendente', 0.2);
  };
  M.spingi = M.colpo;
  M.afferra = () => { if (!pronte() || (M.stato !== 'libere')) return; vai('presa'); A.suono('fendente', 0.25); };
  M.strappa = () => { if (M.stato !== 'tiene') return; vai('strappo'); A.suono('carne', 0.6); A.suono('urlo', 0.55); };
  M.lancia = () => { if (M.stato !== 'tiene') return; M.imp = null; vai(st().pitch < -0.42 ? 'schianto' : 'lancio'); if (M.stato === 'schianto') A.suono('fendente', 0.6); };
  Object.defineProperty(M, 'occupate', { get: () => M.stato !== 'libere' || mv.visible });
  Object.defineProperty(M, 'tiene', { get: () => M.stato === 'tiene' });

  // lo SCUDO: con uno in mano davanti a te, i colpi li prende lui (e la presa cala)
  const danneggia0 = A.danneggia;
  if (danneggia0) A.danneggia = d => {
    if (M.stato === 'tiene' && M.chi) { M.durata -= 0.7; M.scudo = 0.3; A.suono('carne', 0.45); return danneggia0(d * 0.3); }
    return danneggia0(d);
  };

  function pugno(lato) {
    const s = st(), r = colpoAvanti(1.8, 0.7, 0.09, 0.04);
    if (r && r.chi) {
      A.suono('tonfo', 0.6); A.suono('carne', 0.5); ferma(0.05);
      s.yaw += lato * 0.012; s.pitch += 0.008; sangueM.opacity = Math.max(sangueM.opacity, 0.28); usato();
    } else if (r && r.muro) {
      // contro il muro: fa male a te
      A.suono('tonfo', 0.35); ferma(0.03); s.pitch += 0.014; fx(r.pl, r.n, 8, 1.2, 'POLVERE', 0.8);
    }
  }
  function pestone() {
    const s = st(), r = colpoAvanti(2.5, 2.4, 0.07, 0);
    if (r && r.chi) { A.suono('tonfo', 0.9); A.suono('osso', 0.7); A.suono('carne', 0.6); ferma(0.07); s.pitch -= 0.02; sangueM.opacity = Math.max(sangueM.opacity, 0.15); usato(); return; }
    const p = piedeA(2.6, tmp); if (!p) return;
    const S = A.stanza;
    if (S.pavimento) S.pavimento(p.clone(), 2.4); else { tmp2.set(p.x, p.y + 0.04, p.z); fx(tmp2, su, 12, 1.4, 'POLVERE', 1.1); }
    A.suono('tonfo', 0.7); ferma(0.03); s.pitch -= 0.015;
  }
  function schianta() {
    const P = M.P, chi = M.chi, im = M.imp, f = avantiH(), S = A.stanza;
    // giu': resta dove sbatte, di faccia, con tutto il peso
    M.root.rotation.set(0, M.yaw, 0); M.root.position.set(im.x, P.terra(im.x, im.z), im.z);
    P.vola(chi); P.atterra(chi, 15, V(f.x, 0, f.z), true);
    M.chi = null; M.P = null; M.root = null;
    // l'onda: chi ti sta intorno va giu'
    let n = 0;
    for (const Q of sistemi()) for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) n += Q.spingi(im, { x, z }, 2.7, 5.2) || 0;
    if (S.pavimento) S.pavimento(im.clone(), 3.6);
    tmp2.set(im.x, im.y + 0.1, im.z); fx(tmp2, su, 34, 3, 'POLVERE', 1.8); fx(tmp2, su, 46, 3.8, 'ROSSO', 1.4);
    A.suono('tonfo', 1); A.suono('osso', 1); A.suono('carne', 0.9);
    ferma(0.12); st().pitch -= 0.045; st().yaw += (Math.random() - 0.5) * 0.03;
    sangueM.opacity = 0.9; schizza(0.55); usato();
  }

  /* ---- i corpi lanciati: volano girando su se stessi, sbattono, rotolano addosso agli altri ---- */
  const voli = [];
  function aggiornaVoli(dt) {
    for (let i = voli.length - 1; i >= 0; i--) {
      const v = voli[i], P = v.P;
      if (A.stanza !== v.S) { voli.splice(i, 1); continue; }
      v.t += dt; v.v.y -= 9.8 * dt;
      const nx = v.c.x + v.v.x * dt, nz = v.c.z + v.v.z * dt, ny = v.c.y + v.v.y * dt, vh = Math.hypot(v.v.x, v.v.z);
      dirT.set(v.v.x, 0, v.v.z); if (vh > 0.01) dirT.multiplyScalar(1 / vh);
      let fine = null;
      if (!P.libero(nx, nz)) fine = 'muro';
      else { v.c.set(nx, ny, nz); if (v.v.y < 0 && ny <= P.terra(nx, nz) + 0.3) fine = 'terra'; }
      // addosso agli altri: li butta giu' come birilli, e rallenta
      if (!fine && v.t > 0.05) for (const Q of sistemi()) if (Q.urta(v.c.x, v.c.z, 0.5, dirT, vh, v.chi)) { v.v.x *= 0.6; v.v.z *= 0.6; A.suono('tonfo', 0.7); ferma(0.04); }
      v.lean += v.w * dt; piazza(v.root, P, v.chi, v.c, v.yaw, v.lean, v.roll);
      if (fine || v.t > 4) {
        const vel = Math.hypot(v.v.x, v.v.y, v.v.z);
        v.root.rotation.set(0, v.yaw, 0); v.root.position.set(v.c.x, P.terra(v.c.x, v.c.z), v.c.z);
        P.atterra(v.chi, vel, dirT.clone(), fine === 'muro'); voli.splice(i, 1);
        if (fine === 'muro') A.suono('osso', 0.6);
      }
    }
  }

  /* ---- il telefono: niente tasti, si tocca lo schermo ----
     Prima c'era un tasto tondo con la mano: brutto, e un tasto in piu'
     da cercare. Adesso le mani sono il dito sullo schermo:
     · tocco breve = pugno, verso dove tocchi (il terzo spinge; di corsa e' la spallata)
     · dito tenuto fermo = afferra
     · con uno in mano: tocco = lo lanci li' (in basso: lo schianti), dito tenuto = lo strappi
     Le cose da usare, da vicino, vengono prima (main.js non chiama sparaTocco su di loro),
     e con un'arma in mano il dito spara (guerra.js). Trascinare resta guardarsi intorno. */
  const tela = ctx.renderer && ctx.renderer.domElement;
  let ditoM = null;
  const nuovi = telefono && !!ctx.comandi;   // i tasti e le dita stanno in comandi.js
  if (telefono && tela && !nuovi) {
    tela.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      M.lungo = false;
      if (ditoM || !pronte()) return;
      if (A.arma && M.stato !== 'tiene') return;   // con l'arma in mano il dito tenuto e' la raffica
      ditoM = {
        id: e.pointerId, x: e.clientX, y: e.clientY,
        t: setTimeout(() => {
          if (!ditoM) return;
          M.lungo = true; ctx.viaggio.st.drag = null;   // non e' piu' un tocco: niente pugno quando si alza il dito
          if (M.stato === 'tiene') M.strappa(); else M.afferra();
        }, 260)
      };
    });
    tela.addEventListener('pointermove', e => {
      if (!ditoM || e.pointerId !== ditoM.id) return;
      if (Math.hypot(e.clientX - ditoM.x, e.clientY - ditoM.y) > 12) { clearTimeout(ditoM.t); ditoM = null; }   // trascina: si guarda intorno
    });
    const viaM = e => { if (ditoM && e.pointerId === ditoM.id) { clearTimeout(ditoM.t); ditoM = null; } };
    tela.addEventListener('pointerup', viaM); tela.addEventListener('pointercancel', viaM);
  }
  /* ---- il tasto PRESA (solo telefono, dove si puo' afferrare: Lucidus, fuori, il bunker) ----
     Con un'arma in mano il dito tenuto spara, e afferrare non si poteva piu'. Un tasto tondo
     come ARMA (guerra.js), alla sua sinistra:
     · mani libere: tocca = afferra chi hai davanti
     · con uno in mano: tocca = lancialo (guardando in basso: schiantalo), tieni premuto = strappalo */
  const tastoP = document.createElement('div');
  tastoP.textContent = 'PRESA';
  tastoP.style.cssText = 'position:fixed;right:calc(max(18px,env(safe-area-inset-right)) + 3px);bottom:max(113px,calc(env(safe-area-inset-bottom) + 113px));z-index:14;width:58px;height:58px;border-radius:50%;display:none;align-items:center;justify-content:center;font:600 12px Consolas,monospace;color:#f0ead8;background:rgba(160,20,15,.25);border:1.5px solid rgba(235,228,209,.55);touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none';
  if (telefono && !nuovi) document.body.appendChild(tastoP);
  let tP = null;
  const accendiP = on => { tastoP.style.background = on ? 'rgba(220,40,30,.5)' : 'rgba(160,20,15,.25)'; };
  tastoP.addEventListener('pointerdown', e => {
    e.stopPropagation(); e.preventDefault(); if (!pronte()) return;
    accendiP(true);
    if (M.stato === 'tiene') { clearTimeout(tP); tP = setTimeout(() => { tP = 'fatto'; M.strappa(); }, 300); }
    else { tP = null; M.afferra(); }
  });
  const lasciaP = e => {
    e.stopPropagation(); accendiP(false);
    if (tP && tP !== 'fatto') { clearTimeout(tP); M.lancia(); }
    tP = null;
  };
  tastoP.addEventListener('pointerup', lasciaP); tastoP.addEventListener('pointercancel', e => { e.stopPropagation(); accendiP(false); if (tP && tP !== 'fatto') clearTimeout(tP); tP = null; });
  const mostraP = () => {
    if (!telefono || nuovi) return;
    const si = pronte() && ctx.viaggio.st.enabled;
    tastoP.style.display = si ? 'flex' : 'none'; if (!si) return;
    // accanto al tasto ARMA, a sinistra (sopra c'e' la mappa); senza arma prende il suo posto
    const r = A.arma ? 'calc(max(18px,env(safe-area-inset-right)) + 78px)' : 'calc(max(18px,env(safe-area-inset-right)) + 3px)'; if (tastoP._r !== r) { tastoP._r = r; tastoP.style.right = r; }
    const scritta = M.stato === 'tiene' ? 'LANCIA' : 'PRESA'; if (tastoP.textContent !== scritta) tastoP.textContent = scritta;
    tastoP.style.opacity = M.stato === 'tiene' || M.stato === 'libere' ? '1' : '0.5';
  };
  // il tocco breve (main.js lo passa qui quando il dito non ha toccato una cosa da usare)
  const sparaPrima = ctx.sparaTocco;
  ctx.sparaTocco = (x, y) => {
    if (M.lungo) { M.lungo = false; return true; }
    if (M.stato === 'tiene') { puntaVerso(x, y, () => M.lancia()); return true; }
    if (sparaPrima && sparaPrima(x, y)) return true;   // un'arma in mano: spara
    if (telefono && pronte()) { puntaVerso(x, y, () => M.colpo()); return true; }
    return false;
  };

  /* ---- il computer: G, e il clic ---- */
  let gT = null;
  const scrive = e => e.target && /INPUT|TEXTAREA/.test(e.target.tagName);
  addEventListener('keydown', e => {
    if (e.code !== 'KeyG' || e.repeat || scrive(e) || !pronte()) return;
    if (M.stato === 'tiene') { M.lancia(); return; }
    clearTimeout(gT); gT = setTimeout(() => { gT = null; M.afferra(); }, 220);
  });
  addEventListener('keyup', e => { if (e.code !== 'KeyG') return; if (gT) { clearTimeout(gT); gT = null; M.colpo(); } });
  addEventListener('mousedown', e => { if (e.button === 0 && M.stato === 'tiene' && document.pointerLockElement) M.strappa(); });

  /* ---- la scritta d'aiuto, piccola, in basso ---- */
  const aiuto = document.createElement('div');
  aiuto.style.cssText = 'position:fixed;left:50%;bottom:max(66px,calc(env(safe-area-inset-bottom) + 66px));transform:translateX(-50%);z-index:13;pointer-events:none;font:12px Consolas,monospace;letter-spacing:.06em;color:#efe6d2;text-shadow:0 0 4px #000,0 0 2px #000;opacity:0;transition:opacity .25s;text-align:center;' + (telefono ? 'width:min(92vw,360px);white-space:normal' : 'max-width:92vw;white-space:pre-wrap');
  document.body.appendChild(aiuto);
  const scrivi = s => { if (aiuto._s !== s) { aiuto._s = s; if (s) aiuto.textContent = s; aiuto.style.opacity = s ? 0.85 : 0; } };

  /* ---- la presa: una barra sotto il mirino che si consuma ---- */
  const presaEl = document.createElement('div');
  presaEl.style.cssText = 'position:fixed;left:50%;top:calc(50% + 30px);width:84px;height:5px;margin-left:-42px;z-index:13;pointer-events:none;display:none;background:rgba(0,0,0,.5);border:1px solid rgba(240,234,216,.35);border-radius:3px;overflow:hidden';
  const presaB = document.createElement('div'); presaB.style.cssText = 'height:100%;width:100%;background:#f0ead8;transform-origin:left center';
  presaEl.appendChild(presaB); document.body.appendChild(presaEl);

  /* ---- il sangue sulla lente: quando strappi, ti arriva in faccia ---- */
  const lente = document.createElement('div');
  lente.style.cssText = 'position:fixed;inset:0;z-index:12;pointer-events:none;opacity:0';
  document.body.appendChild(lente);
  let lenteO = 0;
  function schizza(k) {
    const g = [], n = 3 + Math.round(k * 6);
    for (let i = 0; i < n; i++) {
      const x = Math.random() < 0.5 ? Math.random() * 28 : 72 + Math.random() * 28, y = 8 + Math.random() * 84, r = 2.5 + Math.random() * 8 * k;
      g.push(`radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(64,2,6,.88) 0, rgba(92,4,9,.62) ${(r * 0.55).toFixed(1)}vmin, rgba(92,4,9,0) ${r.toFixed(1)}vmin)`);
    }
    g.push('radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(110,0,6,.5) 100%)');
    lente.style.background = g.join(','); lenteO = Math.min(1, 0.5 + k * 0.5); lente.style.opacity = lenteO;
  }

  /* ---- le gocce che cadono dai guanti insanguinati ---- */
  function aggiornaGocce(dt) {
    if (mv.visible && sangueM.opacity > 0.22 && Math.random() < dt * 7 * sangueM.opacity) {
      const gg = gocce.find(o => !o.m.visible);
      if (gg) { const h = MANI[Math.random() < 0.5 ? 0 : 1]; gg.m.position.set(h.p.x + (Math.random() - 0.5) * 0.04, h.p.y - 0.018, h.p.z - 0.04); gg.v = 0; gg.t = 0; gg.m.visible = true; }
    }
    if (!gocce.some(o => o.m.visible)) return;
    cam.getWorldQuaternion(q); giuC.set(0, -1, 0).applyQuaternion(q.invert());
    gocce.forEach(o => { if (!o.m.visible) return; o.t += dt; o.v += 6 * dt; o.m.position.addScaledVector(giuC, o.v * dt); o.m.scale.set(1, 1 + o.v * 0.6, 1); if (o.t > 0.45 || !mv.visible) o.m.visible = false; });
  }

  /* ---- ogni fotogramma ---- */
  let cerca = 0, vicino = null, primaOk = false;
  const prima = V();
  const liscia = x => x * x * (3 - 2 * x);
  M.riponi = () => {
    clearTimeout(gT); clearTimeout(ditoM?.t); if(tP!=='fatto') clearTimeout(tP);
    gT=null; tP=null; ditoM=null; accendiP(false);
    if(M.chi) molla(false);
    vai('libere'); M.resta=0; M.coda=false; M.scudo=0; M.S=null;
    mv.visible=false; presaEl.style.display='none'; scrivi('');
    if(telefono)tastoP.style.display='none';
    lenteO=0; lente.style.opacity=0; voli.length=0; primaOk=false; vicino=null;
    MANI.forEach(h=>verso(h,'giu',1));
  };
  M.update = (t, dt) => {
    mostraP();
    if (!pronte() || (M.S && A.stanza !== M.S)) {
      if (M.chi) molla(false);
      if (M.stato !== 'libere') vai('libere');
      M.resta = 0; mv.visible = false; presaEl.style.display = 'none'; scrivi(''); M.S = A.stanza; voli.length = 0; primaOk = false;
      if (lenteO) { lenteO = 0; lente.style.opacity = 0; }
      return;
    }
    M.S = A.stanza;
    // quanto corri (dalla camera): serve alla spallata
    cam.getWorldPosition(tmp2);
    if (primaOk && dt > 0.0005) { const v = Math.hypot(tmp2.x - prima.x, tmp2.z - prima.z) / dt; corsa += ((v > 9 ? 0 : v) - corsa) * Math.min(1, dt * 8); }
    prima.copy(tmp2); primaOk = true;
    if (voli.length) aggiornaVoli(Math.min(dt, 0.05));
    M.t += dt; ora += dt;
    const k = 1 - Math.exp(-dt * 22), kV = 1 - Math.exp(-dt * 34);
    // chi c'e' a portata (poche volte al secondo): serve alle scritte
    cerca -= dt;
    if (cerca <= 0 && M.stato === 'libere') { cerca = 0.15; vicino = bersaglio(2.0); }
    // le scritte
    if (M.stato === 'tiene') scrivi(telefono ? 'LANCIA: lancialo (in basso: schiantalo) · tienilo premuto: strappalo' : 'clic · strappalo      G · lancialo      guarda giù + G · schiantalo');
    else if (M.stato === 'libere' && vicino && corsa > 2.05) scrivi(telefono ? 'di corsa: tocca = spallata' : 'di corsa: G = spallata');
    else if (M.stato === 'libere' && vicino && M.usi < 10) scrivi(telefono ? (A.arma ? 'PRESA = afferra' : 'tocca = pugni (il terzo spinge) · PRESA = afferra') : 'G · pugni (il terzo spinge)      tieni premuto G · afferra');
    else if (M.stato !== 'pugno' && M.stato !== 'spinta') scrivi('');
    // la barra della presa
    if (M.stato === 'tiene') {
      const r = Math.max(0, 1 - M.t / M.durata);
      presaEl.style.display = 'block'; presaB.style.transform = 'scaleX(' + r.toFixed(3) + ')';
      presaB.style.background = r < 0.3 ? (Math.sin(t * 22) > 0 ? '#ff4030' : '#8a140c') : r < 0.55 ? '#ffb060' : '#f0ead8';
    } else if (presaEl.style.display !== 'none') presaEl.style.display = 'none';

    if (M.stato === 'libere') {
      if (M.resta > 0) { M.resta -= dt; M.t = 0; mv.visible = true; MANI.forEach(h => verso(h, 'guardiaP', k)); }   // i pugni restano su ancora un attimo
      else { MANI.forEach(h => verso(h, 'giu', k)); if (mv.visible && M.t > 0.22) mv.visible = false; }
    } else mv.visible = true;

    if (M.stato === 'pugno') {
      // sinistro, destro: la spalla carica indietro, il pugno parte dritto girando, supera il bersaglio e torna
      const L = M.lato, h = MANI[L < 0 ? 0 : 1], h2 = MANI[L < 0 ? 1 : 0];
      verso(h2, 'guardiaP', k, 0, 0.015, 0.03);   // l'altra a coprire il mento
      if (M.t < 0.06) { tra(h, 'guardiaP', 'carica', liscia(M.t / 0.06)); corpoT.ry = -L * 0.045; corpoT.z = 0.015; }
      else if (M.t < 0.16) { const e = Math.min(1, (M.t - 0.06) / 0.085); tra(h, 'carica', 'pugno', fuori(e)); corpoT.ry = L * 0.09; corpoT.z = -0.04; corpoT.rz = -L * 0.035; corpoT.y = -0.012; }
      else verso(h, 'guardiaP', 1 - Math.exp(-dt * 16));
      if (M.t > 0.13 && !M.fatto) { M.fatto = true; pugno(L); }
      if (M.coda && M.t > 0.19) { M.coda = false; vai('libere'); M.colpo(); }
      else if (M.t > 0.32) { vai('libere'); M.resta = 0.55; }
    } else if (M.stato === 'spinta') {
      MANI.forEach(h => verso(h, M.t < 0.11 ? 'spinta' : 'guardia', M.t < 0.11 ? kV : k));
      if (M.t < 0.16) { corpoT.z = -0.06; corpoT.y = -0.015; }
      if (M.t > 0.075 && !M.fatto) {
        M.fatto = true; const o = qui(), f = avantiH(); let n = 0;
        for (const P of sistemi()) n += P.spingi(o, f, 1.9, 6.2) || 0;
        if (n) { A.suono('tonfo', 0.9); A.suono('carne', 0.5); st().pitch -= 0.02; ferma(0.06); usato(); }
      }
      if (M.coda && M.t > 0.3) { M.coda = false; vai('libere'); M.colpo(); }
      else if (M.t > 0.42) { vai('libere'); M.resta = 0.3; }
    } else if (M.stato === 'spallata') {
      // l'avambraccio davanti, la spalla avanti, la testa bassa
      MANI.forEach(h => verso(h, M.t < 0.24 ? 'spalla' : 'guardiaP', kV));
      if (M.t < 0.26) { corpoT.ry = -0.22; corpoT.x = 0.04; corpoT.z = -0.07; corpoT.y = -0.03; }
      if (M.t < 0.08) st().pitch -= dt * 0.35;
      if (M.t > 0.07 && !M.fatto) {
        M.fatto = true; const o = qui(), f = avantiH(); let n = 0;
        for (const P of sistemi()) n += P.spingi(o, f, 2.3, 8.6) || 0;
        if (n) { A.suono('tonfo', 1); A.suono('osso', 0.5); ferma(0.07); st().pitch -= 0.025; st().yaw += (Math.random() - 0.5) * 0.02; usato(); }
      }
      if (M.t > 0.08 && M.t < 0.2) st().pitch += dt * 0.25;
      if (M.t > 0.5) { vai('libere'); M.resta = 0.3; }
    } else if (M.stato === 'pestone') {
      // le braccia larghe per l'equilibrio: la gamba sale, poi giu' con tutto il peso
      MANI.forEach(h => verso(h, 'equilibrio', k));
      corpoT.y = M.t < 0.14 ? 0.03 : M.t < 0.3 ? -0.06 : 0;
      if (M.t < 0.12) st().pitch += dt * 0.22; else if (M.t < 0.2) st().pitch -= dt * 0.5;
      if (M.t > 0.16 && !M.fatto) { M.fatto = true; pestone(); }
      if (M.t > 0.46) { vai('libere'); M.resta = 0.2; }
    } else if (M.stato === 'presa') {
      // Leggera anticipazione della destra, poi convergenza al contatto.
      const allungo = liscia(Math.min(1,M.t/.135));
      const ritorno = liscia(Math.min(1,Math.max(0,(M.t-.17)/.19)));
      corpoT.z=-.048*allungo*(1-ritorno); corpoT.ry=.056*Math.sin(Math.PI*allungo);
      for(const h of MANI){
        const fase=liscia(THREE.MathUtils.clamp((M.t-(h.lato<0?.024:0))/.12,0,1));
        const arco=Math.sin(fase*Math.PI);
        verso(h,M.t<.17?'afferra':'guardia',1-Math.exp(-dt*30),h.lato*(.05*arco-.047*fase),.08*arco,.14*(1-fase));
        h.c-=.52*fase*(1-ritorno);
      }
      if (M.t > 0.13 && !M.fatto) {
        M.fatto = true; const b = bersaglio(2.0);
        if (b && b.P.afferra(b.chi)) {
          M.chi = b.chi; M.P = b.P; M.root = b.P.radice(b.chi);
          M.c = M.root.position.clone(); M.c.y += b.P.fianchi(b.chi);
          M.yaw = M.root.rotation.y; M.durata = 5.5 + Math.random() * 2; M.sy = M.root.scale.y;
          vai('tiene'); A.suono('carne', 0.8); ferma(0.04); usato();
        }
      }
      if (M.stato === 'presa' && M.t > 0.36) vai('libere');
    } else if (M.stato === 'tiene' || M.stato === 'strappo' || M.stato === 'lancio' || M.stato === 'schianto') {
      if (M.chi && !M.P.vivo(M.chi)) { molla(false); vai('libere'); return; }
      const scuote = M.stato === 'tiene' ? Math.min(1, M.t / 3 + M.scudo) : 0;
      if (M.scudo > 0) M.scudo = Math.max(0, M.scudo - dt);
      if (M.stato === 'tiene') {
        const stringi=liscia(Math.min(1,M.t/.19)), respiro=Math.sin(t*3.4);
        for(const h of MANI){
          const L=h.lato;
          verso(h,'tiene',1-Math.exp(-dt*21),L*(.012-.024*stringi),.025*L+.009*respiro-M.scudo*.05,.046*stringi+.017*L);
          h.r.z+=L*.045*Math.sin(t*7)*dt*8;
        }
        corpoT.z=.028*Math.sin(Math.PI*stringi)+M.scudo*.045;
        corpoT.rz=.014*scuote*Math.sin(t*8);
        if (M.t > M.durata) {
          // ti scappa, e ti graffia
          molla(true); A.suono('urlo', 0.6); vai('libere');
          if (A.danneggia) danneggia0 ? danneggia0(4) : A.danneggia(4);
          return;
        }
      }
      let roll = 0, lean = -0.32 + Math.sin(t * 9) * 0.06 * (0.5 + scuote), dz = 0, dy = 0, kc = 0, tira = 0;
      if (M.stato === 'strappo') {
        // 1) cambi presa: la destra sul petto, la sinistra sui fianchi. 2) tiri: le braccia tremano, il corpo
        // si allunga e cigola. 3) si spacca: le mani volano via con le due meta'
        const T1 = 0.14, T2 = 0.62;
        if (M.t < T2) {
          const e = M.t < T1 ? 0 : liscia(Math.min(1, (M.t - T1) / (T2 - T1))), tr = M.t < T1 ? 0 : 0.004 + 0.009 * e;
          verso(MANI[1], 'strappoSu', kV, Math.sin(t * 57) * tr, 0.11 * e + Math.sin(t * 49) * tr, 0);
          verso(MANI[0], 'strappoGiu', kV, Math.sin(t * 53 + 2) * tr, -0.1 * e + Math.sin(t * 61 + 1) * tr, 0);
          tira = 0.15 * e * (1 + Math.sin(t * 40) * 0.08); lean = -0.12 + Math.sin(t * 31) * 0.03 * e;
          corpoT.z = 0.025 * e; corpoT.y = -0.01 * e;
          if (M.t > T1) { st().yaw += Math.sin(t * 60) * 0.0022 * e; st().pitch += Math.sin(t * 47) * 0.0012 * e; }
          M.cigola = (M.cigola || 0) - dt; if (M.t > T1 && M.cigola <= 0) { M.cigola = 0.11 + Math.random() * 0.06; A.suono('carne', 0.18 + 0.3 * e); }
        } else {
          if (!M.fatto && M.chi) {
            M.fatto = true;
            M.root.scale.y = M.sy || M.root.scale.y;
            const y = st().yaw, lato = V(-Math.cos(y), 0, Math.sin(y)), av = V(-Math.sin(y), 0, -Math.cos(y));
            M.P.strappa(M.chi, lato, av);
            M.chi = null; M.P = null; M.root = null;
            sangueM.opacity = 0.95; st().pitch += 0.05; st().yaw += (Math.random() - 0.5) * 0.04;
            ferma(0.1); schizza(1); A.suono('osso', 0.8);
          }
          verso(MANI[1], 'strappatoSu', kV); verso(MANI[0], 'strappatoGiu', kV);
          if (M.t < T2 + 0.12) corpoT.z = 0.04;
        }
        if (M.t > 1.0) { vai('libere'); M.resta = 0.2; }
      } else if (M.stato === 'lancio') {
        const carica=liscia(Math.min(1,M.t/.09));
        const spinta=liscia(THREE.MathUtils.clamp((M.t-.09)/.14,0,1));
        dz=.10*carica*(1-spinta);
        corpoT.z=dz*.45-.06*Math.sin(Math.PI*spinta);
        corpoT.ry=.08*Math.sin(Math.PI*spinta);
        MANI.forEach(h => verso(h, M.t < 0.09 ? 'tiene' : 'lancia', kV, 0, 0, dz));
        if (M.t >= 0.09 && !M.fatto && M.chi) {
          M.fatto = true;
          const s = st(), cp = Math.cos(s.pitch * 0.6);
          const v = V(-Math.sin(s.yaw) * cp, Math.sin(s.pitch * 0.6), -Math.cos(s.yaw) * cp).multiplyScalar(9.5); v.y += 2.4;
          M.P.vola(M.chi);
          voli.push({ P: M.P, S: A.stanza, chi: M.chi, root: M.root, c: M.c.clone(), v, w: -7 - Math.random() * 3, yaw: M.yaw, lean: -0.3, roll: 0, t: 0 });
          M.chi = null; M.P = null; M.root = null; A.suono('fendente', 0.9);
        }
        if (M.t > 0.42) vai('libere');
      } else if (M.stato === 'schianto') {
        // su, sopra la testa... e giu', di faccia, a un metro da te
        if (M.t < 0.22) {
          const e = liscia(M.t / 0.22);
          MANI.forEach(h => verso(h, 'alza', k)); lean = -0.32 - 0.55 * e; dy = 0.62 * e;
          if (M.t < 0.12) st().pitch += dt * 0.18;
        } else {
          MANI.forEach(h => verso(h, 'schianta', kV)); lean = 1.25; kc = 40;
          if (!M.imp && M.chi) {
            const o = qui(), f = avantiH(), P = M.P; let d = 1.05;
            if (!P.libero(o.x + f.x * d, o.z + f.z * d)) d = 0.6;
            M.imp = V(o.x + f.x * d, 0, o.z + f.z * d); M.imp.y = P.terra(M.imp.x, M.imp.z);
          }
          if (M.t > 0.31 && !M.fatto && M.chi) { M.fatto = true; schianta(); }
        }
        if (M.t > 0.66) { M.imp = null; vai('libere'); M.resta = 0.25; }
      }
      // il corpo tenuto: i fianchi vanno (presto) dove sono le mani, girato verso di te
      if (M.chi) {
        if (M.stato === 'schianto' && M.imp) tmp.set(M.imp.x, M.imp.y + M.P.fianchi(M.chi) * 0.3, M.imp.z);
        else { presa(tmp); tmp.y += dy; if (dz) { const y = st().yaw; tmp.x += Math.sin(y) * dz; tmp.z += Math.cos(y) * dz; } }
        M.c.lerp(tmp, 1 - Math.exp(-dt * (kc || (M.stato === 'tiene' && M.t < 0.25 ? 12 : 26))));
        M.yaw += giro(st().yaw - M.yaw) * Math.min(1, dt * 14);
        piazza(M.root, M.P, M.chi, M.c, M.yaw, lean, roll);
        if (M.sy) M.root.scale.y = M.sy * (1 + tira);   // tirato: si allunga
        M.P.posa(M.chi, t, dt, scuote);
      }
    }
    if (sangueM.opacity > 0) sangueM.opacity = Math.max(0, sangueM.opacity - dt * 0.035);
    if (lenteO > 0) { lenteO = Math.max(0, lenteO - dt * 0.42); lente.style.opacity = lenteO.toFixed(3); }
    aggiornaGocce(dt);
    applica(dt);
  };
  M.pronte = pronte; Object.defineProperty(M, 'vicino', { get: () => M.stato === 'libere' && !!vicino });
  return M;
}
