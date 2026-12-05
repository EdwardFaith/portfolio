/* ======================= I GIGANTI E I RAMPICANTI =======================
   Fuori, oltre al gigante della Edward e al capocantiere:
   · LA MADRE DELLE MARGHERITE: un seme nero alto venti metri su quattro zampe da insetto, il fiore in cima
     che ti guarda. Il disco giallo e' il punto debole, i petali lo coprono (si buttano giu' a colpi).
     Attacchi: i semi (cadono dove vedi i cerchi rossi, e a volte ne nasce una margherita), il salto
     (si accuccia, salta, l'onda corre per terra: salta anche tu). A meta' vita chiama le figlie.
   · IL RAGNO DI FERRO: sei zampe, sei occhi rossi, tre serbatoi arancioni sulla schiena. Rotti i serbatoi
     la corazza si apre. Attacchi: il laser (prima la riga sottile che ti cerca, poi il raggio), il pestone.
     A meta' vita dalla pancia escono i rampicanti.
   Arrivano con le ondate (la terza, la sesta, ...), si vedono da lontano (i fari rossi, la sagoma sopra i
   tetti), camminano davvero: le zampe hanno i piedi piantati per terra e fanno il passo (IK a due ossa).
   · I RAMPICANTI: creature nere e magre, la testa un fiorellino pallido con la bocca rossa. Stanno sui muri
     dei palazzi, scendono a testa in giu' quando ti vedono, saltano in strada e corrono a quattro zampe.
     Ci sono anche fra un'ondata e l'altra.
   La navigazione: un campo di direzioni (BFS) sulle strade, ricalcolato intorno a te ogni tanto; lo usano i
   giganti, i rampicanti e (da fuori.js) i robot che ti cercano: girano agli incroci, non si incastrano.
   Tutto col dt (Esc ferma tutto). Pochi materiali condivisi, nessuna luce nuova. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORI } from './guerra.js';

export function giganti(D) {
  const { g, A, E, O, ctx, say, hi, terra, libero, dentro, colliders, impronte, stanza, MV, T, telefono, salto } = D;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), SU = V3(0, 1, 0), tmp = V3(), tmp2 = V3(), tmp3 = V3();
  const r = Math.random, nulla = () => { }, clamp = THREE.MathUtils.clamp;
  const scuoti = v => { if (ctx.corpo && ctx.corpo.scuoti) ctx.corpo.scuoti(Math.min(1.2, v)); };
  const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const tela = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const NERO = [[0.04, 0.03, 0.03], [0.1, 0.02, 0.02]];
  const versoDi = (c, x, z) => ['a nord', 'a nord-est', 'a est', 'a sud-est', 'a sud', 'a sud-ovest', 'a ovest', 'a nord-ovest'][(Math.round(Math.atan2(x - c.x, -(z - c.z)) / (Math.PI / 4)) + 8) % 8];
  function ruggito(vol, dur, basso) {
    try {
      const AC = ctx.listener.context; if (AC.state !== 'running') return;
      const t0 = AC.currentTime, o = AC.createOscillator(), o2 = AC.createOscillator(), lp = AC.createBiquadFilter(), gn = AC.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(basso ? 55 : 130, t0); o.frequency.linearRampToValueAtTime(basso ? 36 : 70, t0 + dur); o2.frequency.value = basso ? 41 : 97;
      lp.type = 'lowpass'; lp.frequency.value = basso ? 420 : 900; gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol * 0.3, t0 + 0.15); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(ctx.listener.getInput ? ctx.listener.getInput() : AC.destination); o.start(t0); o2.start(t0); o.stop(t0 + dur + 0.1); o2.stop(t0 + dur + 0.1);
    } catch (e) { }
  }
  function sibilo(vol) {
    try {
      const AC = ctx.listener.context; if (AC.state !== 'running') return;
      const t0 = AC.currentTime, n = Math.floor(AC.sampleRate * 0.5), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
      const s = AC.createBufferSource(), bp = AC.createBiquadFilter(), gn = AC.createGain(); s.buffer = buf; bp.type = 'bandpass'; bp.frequency.setValueAtTime(3800, t0); bp.frequency.linearRampToValueAtTime(1800, t0 + 0.45); bp.Q.value = 3;
      gn.gain.value = vol * 0.25; s.connect(bp).connect(gn).connect(ctx.listener.getInput ? ctx.listener.getInput() : AC.destination); s.start(t0);
    } catch (e) { }
  }

  /* ======================= LA NAVIGAZIONE: un campo di direzioni sulle strade ======================= */
  const NX0 = -241, NZ0 = -50, NW = 307, NH = 130, NN = NW * NH;
  const pass = new Uint8Array(NN), dist = new Uint16Array(NN), coda = new Int32Array(NN);
  let navOk = false, navT = 0, maskT = 0;
  function maschera() {
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { const x = NX0 + i + 0.5, z = NZ0 + j + 0.5; pass[j * NW + i] = dentro(x, z) && !(z < -15 && Math.abs(x) < 8) ? 1 : 0; }   /* la chiesa no */
    for (const c of colliders) {
      if (c.w > 30 || c.d > 30) continue;
      const i0 = Math.max(0, Math.floor(c.x - c.w / 2 - 0.3 - NX0)), i1 = Math.min(NW - 1, Math.floor(c.x + c.w / 2 + 0.3 - NX0)), j0 = Math.max(0, Math.floor(c.z - c.d / 2 - 0.3 - NZ0)), j1 = Math.min(NH - 1, Math.floor(c.z + c.d / 2 + 0.3 - NZ0));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const cx = NX0 + i + 0.5, cz = NZ0 + j + 0.5; if (Math.abs(cx - c.x) < c.w / 2 + 0.2 && Math.abs(cz - c.z) < c.d / 2 + 0.2) pass[j * NW + i] = 0; }
    }
  }
  function campo(px, pz) {
    let si = Math.floor(px - NX0), sj = Math.floor(pz - NZ0); dist.fill(65535);
    if (si < 0 || sj < 0 || si >= NW || sj >= NH) { navOk = false; return; }
    if (!pass[sj * NW + si]) { let best = -1, bd = 99; for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) { const i = si + di, j = sj + dj; if (i < 0 || j < 0 || i >= NW || j >= NH || !pass[j * NW + i]) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = j * NW + i; } } if (best < 0) { navOk = false; return; } si = best % NW; sj = (best / NW) | 0; }
    let h = 0, t = 0; const s0 = sj * NW + si; dist[s0] = 0; coda[t++] = s0;
    while (h < t) {
      const c = coda[h++], i = c % NW, j = (c / NW) | 0, dn = dist[c] + 1;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NW || nj >= NH) continue;
        const n = nj * NW + ni; if (!pass[n] || dist[n] <= dn) continue; if (di && dj && (!pass[j * NW + ni] || !pass[nj * NW + i])) continue;
        dist[n] = dn; coda[t++] = n;
      }
    }
    navOk = true;
  }
  /* la direzione per raggiungerti da (x, z): verso la cella vicina piu' vicina a te, guardando due celle avanti */
  function dir(x, z) {
    if (!navOk) return null;
    const i = Math.floor(x - NX0), j = Math.floor(z - NZ0); if (i < 1 || j < 1 || i >= NW - 1 || j >= NH - 1) return null;
    let c = j * NW + i;
    if (dist[c] === 65535) { let b = -1, bd = 65535; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const n = (j + dj) * NW + i + di; if (dist[n] < bd) { bd = dist[n]; b = n; } } if (b < 0) return null; c = b; }
    let tgt = c;
    for (let passo = 0; passo < 2; passo++) { const ti = tgt % NW, tj = (tgt / NW) | 0; let b = tgt, bd = dist[tgt]; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ni = ti + di, nj = tj + dj; if (ni < 0 || nj < 0 || ni >= NW || nj >= NH) continue; const n = nj * NW + ni; if (dist[n] < bd) { bd = dist[n]; b = n; } } tgt = b; }
    const tx = NX0 + (tgt % NW) + 0.5 - x, tz = NZ0 + ((tgt / NW) | 0) + 0.5 - z, L = Math.hypot(tx, tz); if (L < 0.05) return null;
    return { x: tx / L, z: tz / L, d: dist[c] };
  }

  /* ======================= I MATERIALI, la barra ======================= */
  const GBM = {
    nero: new THREE.MeshStandardMaterial({ color: 0x0e0b0b, roughness: 0.42, metalness: 0.15 }),
    costola: new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.6, emissive: 0x2a0402, emissiveIntensity: 0.6 }),
    stelo: new THREE.MeshStandardMaterial({ color: 0x1a2412, roughness: 0.7 }),
    foglia: new THREE.MeshStandardMaterial({ color: 0x223a18, roughness: 0.8, side: THREE.DoubleSide }),
    petalo: new THREE.MeshStandardMaterial({ color: 0xf2eee2, roughness: 0.7, emissive: 0x2a261c, side: THREE.DoubleSide }),
    disco: new THREE.MeshStandardMaterial({
      color: 0x2a1a00, emissive: 0xffb81a, emissiveIntensity: 0.9, toneMapped: false, map: tela(256, 256, (f) => {
        f.fillStyle = '#ffd040'; f.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 500; i++) { f.fillStyle = `rgba(120,60,0,${Math.random() * 0.45})`; f.beginPath(); f.arc(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 0, 7); f.fill(); }
        f.fillStyle = '#100800'; for (const x of [84, 172]) { f.beginPath(); f.ellipse(x, 100, 22, 30, 0, 0, 7); f.fill(); }
        f.fillStyle = '#ff2a10'; for (const x of [84, 172]) { f.beginPath(); f.arc(x + 4, 104, 7, 0, 7); f.fill(); }
        f.fillStyle = '#100800'; f.beginPath(); f.moveTo(56, 166); f.quadraticCurveTo(128, 236, 200, 166); f.quadraticCurveTo(128, 196, 56, 166); f.fill();
        f.fillStyle = '#f4f0e0'; for (let x = 66; x < 194; x += 13) { f.beginPath(); f.moveTo(x, 174); f.lineTo(x + 6, 194); f.lineTo(x + 12, 176); f.fill(); }
      })
    }),
    ferro: new THREE.MeshStandardMaterial({ map: T.metR || null, color: 0x8a7a6a, metalness: 0.7, roughness: 0.45 }),
    ferroS: new THREE.MeshStandardMaterial({ map: T.metR || null, color: 0x4a423a, metalness: 0.75, roughness: 0.5 }),
    serb: new THREE.MeshStandardMaterial({ color: 0x401000, emissive: 0xff7a1a, emissiveIntensity: 2.4, toneMapped: false }),
    occhi: new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false }),
    rotto: new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.9 }),
    faro: new THREE.SpriteMaterial({ map: T.alone, color: 0xff3a2a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }),
    laser: new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    avviso: new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    onda: new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  };
  GBM.disco.emissiveMap = GBM.disco.map; GBM.disco.emissive.setHex(0xffffff);   // la faccia resta leggibile: brilla solo il giallo
  const bossBar = document.createElement('div'); bossBar.className = 'kl-boss';
  bossBar.innerHTML = '<b></b><div class="kl-barra"><div class="kl-ombra"></div><div class="kl-vita"></div><div class="kl-tacche"></div></div><small></small>'; document.body.appendChild(bossBar);
  const $b = s => bossBar.querySelector(s);
  const barra = B => { const k = Math.max(0, B.vita / B.vita0); $b('.kl-vita').style.transform = `scaleX(${k})`; $b('.kl-ombra').style.transform = `scaleX(${k})`; };
  let boss = null, bossConto = 0;

  /* ======================= I GIGANTI: le parti, le zampe (IK a due ossa, piedi piantati) ======================= */
  const parte = (B, geo, mat, par, x, y, z, punto = 'corpo') => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = !!hi; o.userData.gig = B; o.userData.punto = punto; par.add(o); B.parti.push(o); return o; };
  const osso = (a, b) => new THREE.CylinderGeometry(b, a, 1, 8).translate(0, 0.5, 0);   /* la base (raggio a) all'origine, la punta (raggio b) a y = 1 */
  function gamba(B, hip, rest, L1, L2, r1, mat, gruppo) {
    const L = { hip: V3(...hip), rest: V3(...rest), L1, L2, gruppo, piede: V3(), da: V3(), a: V3(), t: 1 };
    L.fem = parte(B, osso(r1, r1 * 0.72), mat, B.G, 0, 0, 0);
    L.tib = parte(B, osso(r1 * 0.72, r1 * 0.22), mat, B.G, 0, 0, 0);
    L.gin = parte(B, new THREE.SphereGeometry(r1 * 1.25, 8, 6), mat, B.G, 0, 0, 0);
    if (B.tipo === 'madre') { for (let k = 0; k < 2; k++) { const sp = parte(B, new THREE.ConeGeometry(r1 * 0.45, r1 * 3.2, 5), mat, L.gin, 0, r1 * 1.6, (k ? 1 : -1) * r1 * 0.5); sp.rotation.x = (k ? 1 : -1) * 0.35; } }   /* le spine sul ginocchio */
    return L;
  }
  const des = V3(), ginP = V3(), piP = V3(), bend = V3(), dn = V3(), loc = V3();
  const aLocale = (B, p, out) => { const dx = p.x - B.x, dz = p.z - B.z, c = Math.cos(B.ry), s = Math.sin(B.ry); return out.set(c * dx - s * dz, p.y - B.G.position.y, s * dx + c * dz); };
  function posaGamba(L, f) {
    const h = L.hip; dn.subVectors(f, h); let len = dn.length(); dn.multiplyScalar(1 / (len || 1));
    len = clamp(len, Math.abs(L.L1 - L.L2) + 0.05, (L.L1 + L.L2) * 0.995);
    bend.set(h.x, 0, h.z); if (bend.lengthSq() > 0.0001) bend.normalize().multiplyScalar(0.5); bend.add(SU); bend.addScaledVector(dn, -bend.dot(dn)).normalize();
    const a = (L.L1 * L.L1 - L.L2 * L.L2 + len * len) / (2 * len), hh = Math.sqrt(Math.max(0, L.L1 * L.L1 - a * a));
    ginP.copy(h).addScaledVector(dn, a).addScaledVector(bend, hh); piP.copy(h).addScaledVector(dn, len);
    tmp.subVectors(ginP, h); L.fem.position.copy(h); L.fem.scale.set(1, tmp.length(), 1); L.fem.quaternion.setFromUnitVectors(SU, tmp.normalize());
    tmp.subVectors(piP, ginP); L.tib.position.copy(ginP); L.tib.scale.set(1, tmp.length(), 1); L.tib.quaternion.setFromUnitVectors(SU, tmp.normalize());
    L.gin.position.copy(ginP);
  }
  function piantaPiedi(B) { const c = Math.cos(B.ry), s = Math.sin(B.ry); B.gambe.forEach(L => { L.piede.set(B.x + c * L.rest.x + s * L.rest.z, 0, B.z - s * L.rest.x + c * L.rest.z); L.piede.y = terra(L.piede.x, L.piede.z); L.t = 1; }); }
  /* il passo: un piede si alza quando resta troppo indietro, e solo se quelli dell'altro gruppo sono a terra */
  function passi(B, dt, dCam) {
    const c = Math.cos(B.ry), s = Math.sin(B.ry), lead = B.durPasso * 0.6;
    for (const L of B.gambe) {
      des.set(B.x + c * L.rest.x + s * L.rest.z + B.vx * lead, 0, B.z - s * L.rest.x + c * L.rest.z + B.vz * lead); des.y = terra(des.x, des.z);
      if (L.t < 1) {
        L.t = Math.min(1, L.t + dt / B.durPasso); const e = L.t * L.t * (3 - 2 * L.t);
        L.piede.lerpVectors(L.da, L.a, e); L.piede.y += Math.sin(Math.PI * L.t) * B.alzaPasso;
        if (L.t >= 1) { const v = Math.max(0, 1 - dCam / 70); if (v > 0.05) { A.suono('tonfo', 0.12 + v * 0.5); scuoti(v * B.scossaPasso); } E.emetti(tmp.copy(L.piede).setY(L.piede.y + 0.2), SU, hi ? 8 : 4, 1.6, COLORI.POLVERE, 2); }
      } else if (L.piede.distanceTo(des) > B.lungPasso && !B.gambe.some(o => o.gruppo !== L.gruppo && o.t < 1)) { L.da.copy(L.piede); L.a.copy(des); L.t = 0; }
    }
    B.gambe.forEach(L => posaGamba(L, aLocale(B, L.piede, loc)));
  }

  /* ---------------- la Madre delle margherite ---------------- */
  const fogliaG = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(1.4, 0.9, 3.4, 0.2); sh.quadraticCurveTo(1.6, -0.5, 0, 0); return new THREE.ShapeGeometry(sh, 8); })();
  function madre(B, G) {
    B.nome = 'LA MADRE DELLE MARGHERITE'; B.vita0 = B.vita = hi ? 190 : 160; B.alto = 19; B.vel = 2.2; B.ferma = 15; B.yb = 4.4;
    B.durPasso = 0.75; B.lungPasso = 3.2; B.alzaPasso = 2.2; B.scossaPasso = 0.35;
    B.aiuto = 'il disco giallo è il punto debole: butta giù i petali · i semi cadono nei cerchi rossi · quando salta, salta l’onda';
    const bulbo = parte(B, new THREE.SphereGeometry(1.9, 20, 14), GBM.nero, G, 0, 4.4, 0); bulbo.scale.set(1, 0.85, 1.3);
    for (let i = 0; i < 5; i++) { const zz = -1.8 + i * 0.9, k = Math.sqrt(Math.max(0.15, 1 - (zz / 2.47) ** 2)); const cg = new THREE.TorusGeometry(1.0, 0.06, 6, 24, Math.PI); const cs = parte(B, cg, GBM.costola, G, 0, 4.4, zz); cs.scale.set(1.92 * k, 1.64 * k, 1); }
    const curva = new THREE.CatmullRomCurve3([V3(0, 5.6, 0.9), V3(0.3, 9, 2.0), V3(-0.4, 13, 1.2), V3(0, 16.2, 1.8), V3(0, 17.4, 2.3)]);
    parte(B, new THREE.TubeGeometry(curva, 28, 0.42, 8, false), GBM.stelo, G, 0, 0, 0);
    B.foglie = [[V3(0.25, 9.2, 2.0), 0.4], [V3(-0.35, 12.4, 1.3), Math.PI + 0.3]].map(([p, a]) => { const fg = new THREE.Group(); fg.position.copy(p); fg.rotation.set(0, a, -0.5); G.add(fg); const m = parte(B, fogliaG, GBM.foglia, fg, 0, 0, 0); m.scale.setScalar(1.2); return fg; });
    const testa = new THREE.Group(); testa.position.set(0, 17.6, 2.4); G.add(testa); B.testa = testa;
    const dg = new THREE.CylinderGeometry(2.1, 2.1, 0.55, 28); dg.rotateX(Math.PI / 2); B.disco = parte(B, dg, GBM.disco, testa, 0, 0, 0.12, 'disco');
    const cal = new THREE.ConeGeometry(1.6, 1.4, 14); cal.rotateX(-Math.PI / 2); parte(B, cal, GBM.stelo, testa, 0, 0, -0.75);
    B.petali = [];
    const NP = hi ? [16, 12] : [12, 0];
    NP.forEach((n, giro) => { for (let i = 0; i < n; i++) { const a = (i + giro * 0.5) / n * Math.PI * 2, pg = new THREE.SphereGeometry(1, 10, 6); const p = parte(B, pg, GBM.petalo, testa, Math.cos(a) * (3.9 - giro * 0.7), Math.sin(a) * (3.9 - giro * 0.7), -0.08 - giro * 0.12, 'petalo'); p.scale.set(0.78 - giro * 0.12, 2.6 - giro * 0.6, 0.14); p.rotation.z = a - Math.PI / 2; p.userData.hp = 5; B.petali.push(p); } });
    B.nPetali = B.petali.length;
    B.gambe = [[1, 1, 0], [-1, -1, 0], [-1, 1, 1], [1, -1, 1]].map(([sx, sz, gr]) => gamba(B, [sx * 1.2, 4.0, sz * 1.5], [sx * 5.2, 0, sz * 5.6], 5.2, 5.6, 0.3, GBM.nero, gr));
  }
  /* ---------------- il Ragno di ferro ---------------- */
  function ragno(B, G) {
    B.nome = 'IL RAGNO DI FERRO'; B.vita0 = B.vita = hi ? 230 : 200; B.alto = 9; B.vel = 2.9; B.ferma = 12; B.yb = 4.6;
    B.durPasso = 0.42; B.lungPasso = 2.4; B.alzaPasso = 1.3; B.scossaPasso = 0.16;
    B.aiuto = 'i serbatoi arancioni sulla schiena e gli occhi rossi sono i punti deboli · la riga rossa ti cerca: poi spara, scansati';
    const corpo = parte(B, new THREE.SphereGeometry(1, 18, 12), GBM.ferro, G, 0, 4.7, -0.4); corpo.scale.set(2.3, 1.2, 3.0);
    for (let i = 0; i < 4; i++) { const pl = parte(B, new THREE.BoxGeometry(3.6 - i * 0.4, 0.14, 0.8), GBM.ferroS, G, 0, 5.85 - Math.abs(i - 1.5) * 0.12, -2.0 + i * 0.95); pl.rotation.x = -0.12 + i * 0.08; }
    parte(B, new THREE.SphereGeometry(1, 14, 10), GBM.ferro, G, 0, 4.5, 2.8).scale.set(1.35, 0.95, 1.15);
    B.occhi = []; for (let i = 0; i < 6; i++) B.occhi.push(parte(B, new THREE.SphereGeometry(0.21, 10, 8), GBM.occhi, G, (i % 3 - 1) * 0.48, 4.62 + (i < 3 ? 0.3 : -0.12), 3.86 - Math.abs(i % 3 - 1) * 0.12, 'occhio'));
    for (const s of [-1, 1]) { const ch = parte(B, new THREE.ConeGeometry(0.16, 1.1, 6), GBM.ferroS, G, s * 0.42, 3.9, 3.7); ch.rotation.x = 2.3; }   /* le chele */
    B.serbatoi = [[-0.95, 6.1, -0.5], [0.95, 6.1, -0.5], [0, 6.2, -1.9]].map(([a, b, c]) => { const s2 = parte(B, new THREE.SphereGeometry(0.6, 14, 10), GBM.serb.clone(), G, a, b, c, 'serbatoio'); s2.userData.hp = 22; return s2; });
    B.scarichi = [-1, 1].map(s => { const tb = parte(B, new THREE.CylinderGeometry(0.13, 0.16, 1.2, 8), GBM.ferroS, G, s * 1.25, 5.9, -2.6); tb.rotation.x = -0.5; return tb; });
    B.gambe = [-1, 1].flatMap(sx => [-1, 0, 1].map(k => gamba(B, [sx * 1.5, 4.5, k * 1.4 - 0.3], [sx * 5.4, 0, k * 3.6 - 0.3], 4.3, 4.9, 0.22, GBM.ferro, (k + 1 + (sx > 0 ? 1 : 0)) % 2)));
    const lz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6, 1, true), GBM.laser); lz.visible = false; lz.raycast = nulla; g.add(lz); B.laser = lz;
  }
  function nuovoBoss(tipo, x, z) {
    const B = { tipo, gig: 'boss', parti: [], x, z, ry: 0, t: 0, cd: 3.5, att: 0, tA: 0, stato: 'cammina', palle: [], vx: 0, vz: 0, lampo: 0, rabbia: false };
    const G = new THREE.Group(); g.add(G); B.G = G;
    if (tipo === 'madre') madre(B, G); else ragno(B, G);
    B.fari = [0, 1].map(i => { const s2 = new THREE.Sprite(GBM.faro); s2.scale.setScalar(4.5); s2.position.set(i ? 1.2 : -1.2, B.alto + 1.2, tipo === 'madre' ? 1.5 : 0); s2.raycast = nulla; G.add(s2); return s2; });
    B.y = terra(x, z); G.position.set(x, B.y + B.yb - 4.4, z); piantaPiedi(B);
    $b('b').textContent = B.nome; $b('small').textContent = B.aiuto; bossBar.style.display = 'block'; barra(B);
    return B;
  }
  function chiama(tipo, c) {
    if (boss) return null;
    if (maskT <= 0) { maschera(); maskT = 30; } campo(c.x, c.z); if (!navOk) return null;
    const q0 = terra(c.x, c.z); let best = null;
    for (const [lo, hi2] of [[55, 95], [35, 130]]) {
      for (let t = 0; t < 600 && !best; t++) { const i = (r() * NW) | 0, j = (r() * NH) | 0, d = dist[j * NW + i]; if (d >= lo && d <= hi2) { const x = NX0 + i + 0.5, z = NZ0 + j + 0.5; if (Math.abs(terra(x, z) - q0) < 1) best = [x, z]; } }
      if (best) break;
    }
    if (!best) return null;
    boss = nuovoBoss(tipo || (bossConto++ % 2 ? 'ragno' : 'madre'), best[0], best[1]); boss.ry = Math.atan2(c.x - best[0], c.z - best[1]); piantaPiedi(boss);
    ruggito(0.9, 3, true); scuoti(0.3);
    say(`la terra trema: ${boss.nome.toLowerCase()} cammina fra i palazzi, ${versoDi(c, best[0], best[1])}. guarda i fari rossi`);
    return boss;
  }
  /* gli avvisi per terra: i cerchi rossi dove cadono i semi, l'anello del salto, l'onda */
  const anelloG = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), discoG = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  const avvisi = [];
  const avviso = (x, z, R, dur, pieno) => { const m = new THREE.Mesh(pieno ? discoG : anelloG, GBM.avviso.clone()); m.position.set(x, terra(x, z) + 0.06, z); m.scale.setScalar(R); m.raycast = nulla; m.renderOrder = 2; g.add(m); const a = { m, t: 0, dur }; avvisi.push(a); return a; };
  const onda = new THREE.Mesh(anelloG, GBM.onda); onda.visible = false; onda.raycast = nulla; g.add(onda);
  const ond = { on: false, r: 0, x: 0, z: 0, preso: false, max: 20 };
  const semeM = new THREE.SpriteMaterial({ map: T.fiore, transparent: true, depthWrite: false });
  function colpisciBoss(B, m, p, d, f) {
    if (B.stato !== 'cammina') return;
    const pu = m.userData.punto; tmp.copy(p); g.worldToLocal(tmp);
    let k = 0.3;
    if (pu === 'petalo') {
      m.userData.hp -= f; k = 0.08; E.emetti(tmp.clone(), SU, 6, 2, COLORI.PETALO, 0.8);
      if (m.userData.hp <= 0 && m.parent) { const w = m.getWorldPosition(V3()); g.worldToLocal(w); m.parent.remove(m); m.position.copy(w); m.userData.gig = null; g.add(m); E.lancia(m, V3((r() - 0.5) * 4, 2, (r() - 0.5) * 4), V3(2, 3, 2), false); B.petali = B.petali.filter(q => q !== m); B.parti = B.parti.filter(q => q !== m); A.suono('vuoto', 0.3); if (!B.petali.length) say('la Madre ha perso tutti i petali: il disco è scoperto'); }
    } else if (pu === 'disco') { k = 0.5 + (1 - B.petali.length / B.nPetali) * 1.6; E.emetti(tmp.clone(), d.clone().negate(), 10, 3, COLORI.GIALLO, 1); }
    else if (pu === 'serbatoio') {
      m.userData.hp -= f; k = 1.3; E.emetti(tmp.clone(), d.clone().negate(), 10, 3, COLORI.SCINTILLA, 1);
      if (m.userData.hp <= 0 && m.material !== GBM.rotto) { m.material = GBM.rotto; scoppio(tmp.clone(), 3.5, 1); B.vita -= B.vita0 * 0.08; say(B.serbatoi.every(s2 => s2.material === GBM.rotto) ? 'saltato l’ultimo serbatoio: il ragno è senza corazza' : 'un serbatoio salta: la corazza si apre'); }
    } else if (pu === 'occhio') { k = 1.4; E.emetti(tmp.clone(), d.clone().negate(), 8, 2.4, COLORI.SCINTILLA, 0.8); }
    else E.emetti(tmp.clone(), d.clone().negate(), 4, 2, B.tipo === 'madre' ? NERO : COLORI.SCINTILLA, 0.6);
    if (B.serbatoi && B.serbatoi.every(s2 => s2.material === GBM.rotto)) k *= 1.6;
    B.vita -= f * k; barra(B); B.lampo = 0.08;
    if (B.vita <= 0) cadeBoss(B);
  }
  function scoppio(p, R, forza) {
    E.emetti(p, SU, hi ? 50 : 26, 5, COLORI.SCINTILLA, 2.2); E.emetti(p, SU, hi ? 30 : 14, 2.4, COLORI.FUMO, 2.4); A.suono('esplosione', 0.7);
    const c = qui; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < R && !A.morto) A.danneggia(Math.round(18 * forza * (1 - d / R))); scuoti(Math.max(0.15, 0.8 - d / 30));
  }
  function cadeBoss(B) {
    B.stato = 'cade'; B.t = 0; bossBar.style.display = 'none'; ruggito(1, 3.4, true); if (B.laser) B.laser.visible = false; B.att = 0;
    const premio = B.tipo === 'madre' ? 18 : 20; if (MV) { MV.stato.teste += premio; MV.premio && MV.premio(B.nome + (B.tipo === 'madre' ? ' È CADUTA' : ' È CADUTO'), '+' + premio + ' teste di margherita'); }
    if (B.tipo === 'madre') { /* i petali volano via tutti, la testa si stacca e cade */
      B.petali.forEach(p => { const w = p.getWorldPosition(V3()); g.worldToLocal(w); p.parent.remove(p); p.position.copy(w); g.add(p); E.lancia(p, V3((r() - 0.5) * 9, 3 + r() * 4, (r() - 0.5) * 9), V3(4, 4, 4), false); });
      B.petali = []; const w = B.testa.getWorldPosition(V3()); g.worldToLocal(w); E.petali && E.petali(w, SU, hi ? 40 : 20);
    }
  }
  function togliBoss(B) {
    if (B.laser) { g.remove(B.laser); B.laser.geometry.dispose(); }
    B.palle.forEach(P => { g.remove(P.s); if (P.av) g.remove(P.av.m); });
    g.remove(B.G); B.G.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); if (B.serbatoi) B.serbatoi.forEach(s2 => { if (s2.material !== GBM.rotto) s2.material.dispose(); });
    if (boss === B) boss = null; bossBar.style.display = 'none';
  }
  function aggiornaBoss(dt, t, c) {
    const B = boss; if (!B) return;
    B.t += dt; const G = B.G, qY = terra(B.x, B.z);
    const dx = c.x - B.x, dz = c.z - B.z, d = Math.hypot(dx, dz);
    if (B.stato === 'cade') {
      /* barcolla, esplode a pezzi, le zampe cedono, crolla */
      const k = Math.min(1, B.t / 3.2); B.vx = B.vz = 0;
      G.position.y = qY + B.yb - 4.4 - k * k * (B.tipo === 'madre' ? 3.2 : 3.6); G.rotation.z = Math.sin(B.t * 3) * 0.06 * (1 - k) + k * k * 0.35; G.rotation.x = k * k * (B.tipo === 'madre' ? 0.9 : 0.25);
      if (B.testa && B.tipo === 'madre') { B.testa.rotation.x = k * 1.4; B.testa.position.y = 17.6 - k * k * 4; }
      B.gambe.forEach(L => { L.piede.x += (L.piede.x - B.x) * dt * 0.25 * k; L.piede.z += (L.piede.z - B.z) * dt * 0.25 * k; posaGamba(L, aLocale(B, L.piede, loc)); });
      B.sc = (B.sc || 0) - dt;
      if (B.sc <= 0) { B.sc = 0.22 + r() * 0.2; const pp = B.parti[(r() * B.parti.length) | 0].getWorldPosition(V3()); g.worldToLocal(pp); E.emetti(pp, SU, hi ? 34 : 16, 4.5, B.tipo === 'madre' ? COLORI.ROSSO : COLORI.SCINTILLA, 2); E.emetti(pp, SU, 10, 2, COLORI.FUMO, 2); A.suono(r() < 0.5 ? 'esplosione' : 'tonfo', 0.4 + r() * 0.3); scuoti(Math.max(0.1, 0.5 - d / 60)); }
      if (k >= 1) {
        B.stato = 'relitto'; B.t = 0; scuoti(Math.max(0.3, 1.2 - d / 40)); A.suono('esplosione', 1); ruggito(0.6, 1.6, true);
        tmp.set(B.x, qY + 0.5, B.z); E.emetti(tmp, SU, hi ? 140 : 70, 6, COLORI.POLVERE, 3.5); E.emetti(tmp, SU, hi ? 60 : 30, 7, COLORI.SCINTILLA, 2.5);
        if (MV && MV.lasciaTesta) MV.lasciaTesta(B.x + Math.sin(B.ry) * 3, B.z + Math.cos(B.ry) * 3, 6);
        B.fari.forEach(s2 => { s2.visible = false; });
      }
      return;
    }
    if (B.stato === 'relitto') { if (B.t > 40) { G.position.y -= dt * 0.4; if (B.t > 52) togliBoss(B); } else if (r() < dt * 2) { tmp.set(B.x + (r() - 0.5) * 4, qY + 1.5, B.z + (r() - 0.5) * 4); E.emetti(tmp, SU, 2, 1.2, COLORI.FUMO, 0.6); } return; }
    if (A.morto && B.t > 3) { togliBoss(B); return; }
    if (d > 260) { togliBoss(B); return; }   /* l'hai seminato: torna da dove e' venuto */
    B.fari.forEach((s2, i) => { s2.material.opacity = Math.sin(t * 3 + i * 3) > 0 ? 1 : 0.15; });
    const rabbia = B.vita < B.vita0 / 2;
    if (rabbia && !B.rabbia) {
      B.rabbia = true; ruggito(0.9, 2.2, false);
      if (B.tipo === 'madre') { say('la Madre si infuria: chiama le figlie'); for (let k = 0; k < (hi ? 5 : 3); k++) { const a = r() * 6.28, x = B.x + Math.cos(a) * 7, z = B.z + Math.sin(a) * 7; if (libero(x, z)) O.nuova(9900 + ((r() * 90000) | 0), { x, z }, 'insegue'); } }
      else { say('il ragno si infuria: dalla pancia escono i rampicanti'); for (let k = 0; k < (hi ? 3 : 2); k++) inTerra(B.x + (r() - 0.5) * 3, B.z + (r() - 0.5) * 3, 0.4 + k * 0.3); }
    }
    B.cd -= dt;
    /* dove va: verso di te lungo le strade; da vicino si gira a guardarti */
    let vuole = Math.atan2(dx, dz), sp = 0;
    if (!B.att) {
      if (d > B.ferma) { const v = dir(B.x, B.z); if (v) vuole = Math.atan2(v.x, v.z); sp = B.vel * (rabbia ? 1.3 : 1); }
      if (B.cd <= 0 && d < 70) { B.att = B.tipo === 'madre' ? (d < 14 ? 'salto' : 'semi') : (d < 10 ? 'salto' : 'laser'); B.tA = 0; B.tirato = false; }
    } else B.tA += dt;
    const da = angolo(vuole - B.ry); B.ry += clamp(da, -1, 1) * dt * (B.att ? 1.6 : 1.0);
    const allineato = Math.abs(da) < 0.9 ? 1 : 0.3;
    B.vx = Math.sin(B.ry) * sp * allineato; B.vz = Math.cos(B.ry) * sp * allineato;
    B.x += B.vx * dt; B.z += B.vz * dt;
    /* gli attacchi: prima si vede che arriva (l'avviso), poi arriva */
    let alzo = 0;
    if (B.att === 'semi') {
      B.testa.rotation.x = B.tA < 0.9 ? -0.35 * (B.tA / 0.9) : -0.35 + Math.min(1, (B.tA - 0.9) * 5) * 0.65;
      if (B.tA > 0.9 && !B.tirato) {
        B.tirato = true; ruggito(0.45, 0.7, false); const w = B.disco.getWorldPosition(V3()); g.worldToLocal(w);
        for (let k = 0; k < (rabbia ? 5 : 3); k++) {
          const mx = c.x + (k ? (r() - 0.5) * 9 : 0), mz = c.z + (k ? (r() - 0.5) * 9 : 0), my = terra(mx, mz), dd = V3(mx - w.x, my - w.y, mz - w.z), T2 = Math.max(1.6, dd.length() / 14);
          const s2 = new THREE.Sprite(semeM); s2.scale.setScalar(1.3); s2.position.copy(w); s2.raycast = nulla; g.add(s2);
          B.palle.push({ s: s2, v: V3(dd.x / T2, (dd.y + 0.5 * 9.8 * T2 * T2) / T2, dd.z / T2), av: avviso(mx, mz, 2.6, T2, true) });
        }
      }
      if (B.tA > 1.9) { B.att = 0; B.cd = rabbia ? 2.6 : 3.8; }
    } else if (B.att === 'salto') {
      /* si accuccia (l'anello rosso: e' il raggio), salta, ricade: l'onda */
      if (!B.avS) B.avS = avviso(B.x, B.z, ond.max, 1.2, false);
      if (B.tA < 0.7) alzo = -1.4 * Math.sin(B.tA / 0.7 * Math.PI / 2);
      else if (B.tA < 1.25) { const k = (B.tA - 0.7) / 0.55; alzo = -1.4 + Math.sin(k * Math.PI) * (B.tipo === 'madre' ? 5 : 3) + 1.4 * k; }
      if (B.tA > 1.25 && !B.tirato) {
        B.tirato = true; ond.on = true; ond.preso = false; ond.r = 1; ond.x = B.x; ond.z = B.z; onda.visible = true; A.suono('esplosione', 0.9); scuoti(Math.max(0.3, 1 - d / 25));
        tmp.set(B.x, qY + 0.3, B.z); E.emetti(tmp, SU, hi ? 80 : 40, 5, COLORI.POLVERE, 3); piantaPiedi(B);
      }
      if (B.tA > 1.9) { B.att = 0; B.cd = 2.6; B.avS = null; }
    } else if (B.att === 'laser') {
      const occ = B.occhi[1].getWorldPosition(V3()); g.worldToLocal(occ);
      if (!B.mira) B.mira = V3(c.x, terra(c.x, c.z), c.z);
      const segue = B.tA < 1.3 ? 3 : 0.8; B.mira.x += (c.x - B.mira.x) * Math.min(1, dt * segue); B.mira.z += (c.z - B.mira.z) * Math.min(1, dt * segue); B.mira.y = terra(B.mira.x, B.mira.z) + 0.1;
      const L = occ.distanceTo(B.mira); B.laser.visible = true; B.laser.position.copy(occ).add(B.mira).multiplyScalar(0.5); B.laser.quaternion.setFromUnitVectors(SU, tmp.copy(B.mira).sub(occ).normalize());
      const fuoco = B.tA > 1.3; B.laser.scale.set(fuoco ? 4.5 : 0.5, L, fuoco ? 4.5 : 0.5); GBM.laser.opacity = fuoco ? 0.9 : 0.35 + Math.sin(t * 40) * 0.2;
      B.occhi.forEach(o => o.scale.setScalar(fuoco ? 1.5 : 1 + Math.sin(t * 30) * 0.2));
      if (fuoco) { if (r() < dt * 30) E.emetti(B.mira.clone(), SU, 3, 2.6, COLORI.SCINTILLA, 0.6); if (Math.hypot(c.x - B.mira.x, c.z - B.mira.z) < 1.5 && !A.morto) { B.bruciaT = (B.bruciaT || 0) - dt; if (B.bruciaT <= 0) { B.bruciaT = 0.25; A.danneggia(9); } } }
      if (B.tA > 2.3) { B.att = 0; B.cd = rabbia ? 2.4 : 3.6; B.laser.visible = false; B.mira = null; B.occhi.forEach(o => o.scale.setScalar(1)); }
    }
    /* i semi in volo: dove cadono scoppiano, e a volte ne nasce una margherita */
    for (let i = B.palle.length - 1; i >= 0; i--) {
      const P = B.palle[i]; P.v.y -= 9.8 * dt; P.s.position.addScaledVector(P.v, dt); P.s.material.rotation += dt * 6; const p = P.s.position;
      if (p.y <= terra(p.x, p.z) + 0.2) {
        g.remove(P.s); B.palle.splice(i, 1); if (P.av) P.av.t = P.av.dur;
        E.emetti(p.clone(), SU, 18, 3, COLORI.PETALO, 1.2); E.emetti(p.clone(), SU, 8, 2, COLORI.ROSSO, 1); A.suono('tonfo', 0.5);
        const dd = Math.hypot(c.x - p.x, c.z - p.z); if (dd < 2.6 && !A.morto) A.danneggia(Math.round(14 * (1 - dd / 2.6) + 4));
        if (r() < 0.45 && libero(p.x, p.z)) O.nuova(9900 + ((r() * 90000) | 0), { x: p.x, z: p.z }, 'insegue');
      }
    }
    /* il corpo: la quota, il respiro, il passo; la testa ti segue */
    G.position.set(B.x, qY + B.yb - 4.4 + alzo + Math.sin(t * 1.3) * 0.12, B.z); G.rotation.y = B.ry;
    passi(B, dt, d);
    if (B.testa && B.att !== 'semi') { const ht = G.position.y + 17.6; B.testa.rotation.x += (clamp(Math.atan2(ht - c.y, Math.max(4, d)), 0, 0.75) - B.testa.rotation.x) * Math.min(1, dt * 2); B.testa.rotation.z = Math.sin(t * 0.7) * 0.08; }
    if (B.foglie) B.foglie.forEach((fg, i) => { fg.rotation.z = -0.5 + Math.sin(t * 1.4 + i * 2) * 0.12; });
    if (B.disco) GBM.disco.emissiveIntensity = 0.75 + Math.sin(t * 5) * 0.2 + (B.lampo > 0 ? 2 : 0);
    if (B.scarichi && r() < dt * (rabbia ? 12 : 5)) { const s2 = B.scarichi[r() < 0.5 ? 0 : 1]; s2.getWorldPosition(tmp); g.worldToLocal(tmp); tmp.y += 0.6; E.emetti(tmp, SU, 2, 1.4, rabbia ? COLORI.SCINTILLA : COLORI.FUMO, 0.5); }
    if (B.lampo > 0) B.lampo -= dt;
  }
  function aggiornaOnda(dt, c) {
    if (!ond.on) return;
    ond.r += dt * 14; onda.scale.setScalar(ond.r); onda.position.set(ond.x, terra(ond.x, ond.z) + 0.08, ond.z); GBM.onda.opacity = Math.max(0, 0.9 * (1 - ond.r / ond.max));
    const dp = Math.hypot(c.x - ond.x, c.z - ond.z);
    if (!ond.preso && Math.abs(dp - ond.r) < 0.9) { ond.preso = true; if ((salto ? salto() : 0) < 0.35 && !A.morto) { A.danneggia(18); scuoti(0.8); say('l’onda ti prende: quando salta, salta anche tu'); } }
    if (ond.r > ond.max) { ond.on = false; onda.visible = false; }
  }
  function aggiornaAvvisi(dt, t) {
    for (let i = avvisi.length - 1; i >= 0; i--) {
      const a = avvisi[i]; a.t += dt; const k = a.t / a.dur;
      a.m.material.opacity = (0.25 + 0.35 * k) * (0.7 + 0.3 * Math.sin(t * 18));
      if (k >= 1) { g.remove(a.m); a.m.material.dispose(); avvisi.splice(i, 1); }
    }
  }

  /* ======================= I RAMPICANTI ======================= */
  /* le facce dei palazzi che danno su una strada: ci si arrampicano */
  const facce = [];
  impronte.forEach(k => {
    if (!k.h || k.h < 6) return;
    const L = (lx, lz) => [k.x + k.c * lx + k.s * lz, k.z - k.s * lx + k.c * lz];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([sx, sz]) => {
      const [cx, cz] = L(sx * k.w / 2, sz * k.d / 2), nx = sx ? sx * k.c : sz * k.s, nz = sx ? -sx * k.s : sz * k.c, tx = -nz, tz = nx, lung = sx ? k.d : k.w;
      if (lung < 4) return;
      if (!dentro(cx + nx * 1.6, cz + nz * 1.6) || !dentro(cx + nx * 1.6 + tx * lung * 0.3, cz + nz * 1.6 + tz * lung * 0.3) || !dentro(cx + nx * 1.6 - tx * lung * 0.3, cz + nz * 1.6 - tz * lung * 0.3)) return;
      facce.push({ cx, cz, nx, nz, tx, tz, mezza: lung / 2 - 0.6, y0: k.y0, h: k.h - 0.6 });
    });
  });
  const RG = (() => {
    const corpo = new THREE.SphereGeometry(0.2, 12, 8); corpo.scale(0.9, 0.62, 2.4);
    const anca = new THREE.SphereGeometry(0.15, 10, 6); anca.scale(1.1, 0.7, 1.2); anca.translate(0, 0, -0.42);
    const collo = new THREE.CylinderGeometry(0.05, 0.07, 0.28, 6); collo.rotateX(Math.PI / 2 - 0.4); collo.translate(0, 0.06, 0.52);
    const sup = new THREE.CylinderGeometry(0.03, 0.045, 0.62, 6); sup.rotateZ(-Math.PI / 2); sup.translate(0.31, 0, 0);
    const inf = new THREE.CylinderGeometry(0.035, 0.016, 0.72, 6); inf.translate(0, -0.36, 0);
    const artiglio = new THREE.ConeGeometry(0.03, 0.14, 5); artiglio.rotateX(Math.PI); artiglio.translate(0, -0.78, 0.03);
    const petali = mergeGeometries(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2, p = new THREE.SphereGeometry(1, 6, 4); p.scale(0.055, 0.17, 0.016); p.rotateZ(a - Math.PI / 2); p.translate(Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.01); return p; }));
    const viso = new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14); viso.rotateX(Math.PI / 2);
    const bocca = new THREE.SphereGeometry(0.05, 8, 6); bocca.scale(1.3, 0.7, 0.5); bocca.translate(0, -0.03, 0.035);
    return { corpo: mergeGeometries([corpo, anca, collo]), sup, inf: mergeGeometries([inf, artiglio]), petali, viso, bocca };
  })();
  const RM = {
    pelle: new THREE.MeshStandardMaterial({ color: 0x0a0807, roughness: 0.38, metalness: 0.2 }),
    petalo: new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.8, emissive: 0x1a1612 }),
    viso: new THREE.MeshStandardMaterial({ color: 0x3a2a08, roughness: 0.6, emissive: 0x2a1a00 }),
    bocca: new THREE.MeshBasicMaterial({ color: 0xff1a10, toneMapped: false })
  };
  const rampicanti = [], MAXR = () => (ass().attiva ? (hi ? 6 : 3) : (hi ? 4 : 2));
  let rampT = 18, rampDetto = false;
  const ass = () => (D.assedio ? D.assedio() : { attiva: false });
  function nuovoRampicante() {
    const R = { gig: 'ramp', stato: 'muro', hp: 5, t: r() * 9, parti: [], cd: 0, x: 0, y: 0, z: 0, ry: 0, u: 0, h: 0, mu: 0, mh: 0, F: null, vel: V3(), fwd: V3(0, 0, 1), up: V3(0, 1, 0), corsa: 0, morso: 0, via: 0 };
    const G = new THREE.Group(); g.add(G); R.G = G; const C = new THREE.Group(); C.position.y = 0.36; G.add(C); R.C = C;
    const m = (geo, mat, par, punto) => { const o = new THREE.Mesh(geo, mat); o.userData.gig = R; o.userData.punto = punto || 'corpo'; o.castShadow = !!hi; par.add(o); R.parti.push(o); return o; };
    m(RG.corpo, RM.pelle, C);
    const testa = new THREE.Group(); testa.position.set(0, 0.12, 0.68); C.add(testa); R.testa = testa;
    m(RG.viso, RM.viso, testa, 'testa'); m(RG.petali, RM.petalo, testa, 'testa'); m(RG.bocca, RM.bocca, testa, 'testa');
    R.arti = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz], i) => {
      const sp = new THREE.Group(); sp.position.set(sx * 0.12, 0.02, sz * 0.32); sp.scale.x = sx; C.add(sp);
      m(RG.sup, RM.pelle, sp); const go = new THREE.Group(); go.position.x = 0.6; sp.add(go); m(RG.inf, RM.pelle, go);
      return { sp, go, sx, sz, f: i === 0 || i === 3 ? 0 : Math.PI };
    });
    rampicanti.push(R); return R;
  }
  const bas = new THREE.Matrix4(), xa = V3(), qa = new THREE.Quaternion();
  function orienta(R, up, fwd, k) {
    xa.crossVectors(up, fwd); if (xa.lengthSq() < 1e-4) return; xa.normalize(); tmp3.crossVectors(xa, up).normalize();
    bas.makeBasis(xa, up, tmp3); qa.setFromRotationMatrix(bas); R.G.quaternion.slerp(qa, k);
  }
  function sulMuro(c) {
    const ok = facce.filter(F => { const d = Math.hypot(F.cx - c.x, F.cz - c.z); return d > 12 && d < 34 && Math.abs(F.y0 - terra(c.x, c.z)) < 2 && (c.x - F.cx) * F.nx + (c.z - F.cz) * F.nz > 3; });
    if (!ok.length) return null;
    const F = ok[(r() * ok.length) | 0], R = nuovoRampicante(); R.F = F; R.u = (r() - 0.5) * 2 * F.mezza; R.h = Math.min(F.h, 3 + r() * (F.h - 3)); R.mu = R.u; R.mh = R.h; R.fwd.set(0, 1, 0);
    posaMuro(R, 1); return R;
  }
  function inTerra(x, z, ritardo) {
    const R = nuovoRampicante(); R.stato = 'terra'; R.x = x; R.z = z; R.y = terra(x, z); R.cd = ritardo || 0; R.G.position.set(x, R.y, z); orienta(R, SU, V3(r() - 0.5, 0, r() - 0.5).normalize(), 1); return R;
  }
  function posaMuro(R, k) {
    const F = R.F; R.x = F.cx + F.tx * R.u + F.nx * 0.05; R.z = F.cz + F.tz * R.u + F.nz * 0.05; R.y = F.y0 + R.h;
    R.G.position.set(R.x, R.y, R.z); tmp2.set(F.nx, 0, F.nz);
    if (R.vel.lengthSq() > 0.01) R.fwd.set(F.tx * R.vel.x, R.vel.y, F.tz * R.vel.x).normalize();
    orienta(R, tmp2, R.fwd, k);
  }
  function muoviArti(R, dt, vel, rear) {
    R.corsa += dt * (2 + vel * 4.2);
    R.arti.forEach(a => {
      const f = R.corsa + a.f, sw = vel > 0.05 ? Math.sin(f) : Math.sin(R.t * 1.3 + a.f) * 0.08;
      a.sp.rotation.y = -a.sz * 0.35 + sw * 0.55 * Math.min(1, vel / 2 + 0.2);
      a.sp.rotation.z = 0.22 + Math.max(0, Math.cos(f)) * 0.4 * Math.min(1, vel / 2) + (rear && a.sz > 0 ? 0.9 : 0);
      a.go.rotation.z = -0.15 - (rear && a.sz > 0 ? 0.6 : 0);
    });
    R.testa.rotation.y = Math.sin(R.t * 2.3) * 0.25; R.testa.rotation.z = Math.sin(R.t * 5.1) * 0.15;
  }
  function colpisciRamp(R, m, p, d, f) {
    if (R.stato === 'morto' || R.stato === 'cade') return;
    const testa = m.userData.punto === 'testa'; tmp.copy(p); g.worldToLocal(tmp);
    R.hp -= f * (testa ? 2.2 : 1); E.emetti(tmp.clone(), d.clone().negate(), testa ? 10 : 6, 2.2, testa ? COLORI.PETALO : COLORI.ROSSO, 0.8);
    sibilo(0.5);
    if (R.hp <= 0) { muoreRamp(R, d); return; }
    if (R.stato === 'muro' && r() < 0.5) R.salta = true;
    if (R.stato === 'terra') { R.spinta = 0.25; R.dirSp = V3(d.x, 0, d.z).normalize(); }
  }
  function muoreRamp(R, d) {
    sibilo(0.8); E.emetti(R.G.position.clone().setY(R.y + 0.4), SU, hi ? 24 : 12, 2.6, COLORI.ROSSO, 1.4); E.chiazza && E.chiazza(R.x, R.z, 0.8);
    if (R.stato === 'muro' || R.stato === 'salto') { R.stato = 'cade'; R.vel.set(R.F ? R.F.nx * 2.5 : 0, 0, R.F ? R.F.nz * 2.5 : 0); R.spin = V3((r() - 0.5) * 8, (r() - 0.5) * 8, (r() - 0.5) * 8); }
    else { R.stato = 'morto'; R.via = 6; }
    if (MV && MV.lasciaTesta && r() < 0.5) MV.lasciaTesta(R.x, R.z, 1);
  }
  function togliRamp(R) { g.remove(R.G); const i = rampicanti.indexOf(R); if (i >= 0) rampicanti.splice(i, 1); }
  const vaR = (x, z, q) => libero(x, z) && Math.abs(terra(x, z) - q) < 0.6;
  function aggiornaRamp(R, dt, c, qCam) {
    R.t += dt;
    const dx = c.x - R.x, dz = c.z - R.z, d = Math.hypot(dx, dz);
    if (R.stato === 'morto') { R.via -= dt; R.C.rotation.z += (Math.PI * 0.9 - R.C.rotation.z) * Math.min(1, dt * 6); R.arti.forEach(a => { a.go.rotation.z += (-1.6 - a.go.rotation.z) * Math.min(1, dt * 4); }); if (R.via < 1) R.G.position.y = R.y - (1 - R.via) * 0.4; if (R.via <= 0) togliRamp(R); return; }
    if (R.stato === 'cade') {
      R.vel.y -= 9.8 * dt; R.x += R.vel.x * dt; R.z += R.vel.z * dt; R.y += R.vel.y * dt; R.G.position.set(R.x, R.y, R.z); R.G.rotation.x += R.spin.x * dt; R.G.rotation.z += R.spin.z * dt;
      const q = terra(R.x, R.z); if (R.y <= q) { R.y = q; R.stato = 'morto'; R.via = 6; A.suono('tonfo', 0.4); E.emetti(tmp.set(R.x, q + 0.2, R.z), SU, 10, 2, COLORI.ROSSO, 1.2); orienta(R, SU, V3(Math.sin(R.ry), 0, Math.cos(R.ry)), 1); }
      return;
    }
    if (d > 75) { togliRamp(R); return; }
    if (R.stato === 'muro') {
      const F = R.F, davanti = (c.x - F.cx) * F.nx + (c.z - F.cz) * F.nz > 0;
      if (davanti && d < 32 && Math.abs(qCam - F.y0) < 2) {
        /* ti ha visto: scende a testa in giu' verso di te */
        if (!R.visto) { R.visto = true; sibilo(0.6); if (!rampDetto) { rampDetto = true; say('qualcosa si arrampica sui muri: i rampicanti. scendono a testa in giù e saltano in strada'); } }
        R.mu = clamp((c.x - F.cx) * F.tx + (c.z - F.cz) * F.tz, -F.mezza, F.mezza); R.mh = 1.2;
      } else if (Math.hypot(R.mu - R.u, R.mh - R.h) < 0.3) { R.mu = (r() - 0.5) * 2 * F.mezza; R.mh = Math.min(F.h, 1.5 + r() * (F.h - 1.5)); }
      const du = R.mu - R.u, dh = R.mh - R.h, L = Math.hypot(du, dh), v = R.visto ? 3.4 : 1.3;
      if (L > 0.05) { const s = Math.min(L, v * dt) / L; R.u += du * s; R.h += dh * s; R.vel.set(du / L, dh / L, 0); } else R.vel.set(0, 0, 0);
      posaMuro(R, Math.min(1, dt * 6)); muoviArti(R, dt, L > 0.05 ? v : 0, false);
      if ((R.visto && R.h < 3) || R.salta) {
        /* il salto in strada: verso di te, ma non addosso */
        let lx = c.x - dx / (d || 1) * 1.6, lz = c.z - dz / (d || 1) * 1.6;
        if (d > 11 || !vaR(lx, lz, qCam)) { lx = R.x + F.nx * 2.2; lz = R.z + F.nz * 2.2; }
        if (vaR(lx, lz, F.y0)) { R.stato = 'salto'; R.sa = { x0: R.x, y0: R.y, z0: R.z, x1: lx, z1: lz, y1: terra(lx, lz), t: 0, T: 0.55 + Math.min(0.35, Math.hypot(lx - R.x, lz - R.z) * 0.04) }; sibilo(0.7); }
        R.salta = false;
      }
      return;
    }
    if (R.stato === 'salto') {
      const S = R.sa; S.t += dt; const k = Math.min(1, S.t / S.T);
      R.x = S.x0 + (S.x1 - S.x0) * k; R.z = S.z0 + (S.z1 - S.z0) * k; R.y = S.y0 + (S.y1 - S.y0) * k + Math.sin(k * Math.PI) * 1.4; R.G.position.set(R.x, R.y, R.z);
      tmp2.set(S.x1 - S.x0, 0, S.z1 - S.z0).normalize(); orienta(R, SU, tmp2, Math.min(1, dt * 7)); muoviArti(R, dt, 0, true);
      if (k >= 1) { R.stato = 'terra'; R.ry = Math.atan2(tmp2.x, tmp2.z); A.suono('tonfo', 0.35); E.emetti(tmp.set(R.x, R.y + 0.1, R.z), SU, 8, 1.6, COLORI.POLVERE, 1.4); R.cd = 0.35; }
      return;
    }
    /* a terra: corre a quattro zampe lungo le strade; da vicino si alza e morde */
    if (A.morto) return;
    R.cd -= dt;
    if (R.spinta > 0) { R.spinta -= dt; const nx = R.x + R.dirSp.x * dt * 4, nz = R.z + R.dirSp.z * dt * 4; if (vaR(nx, nz, R.y)) { R.x = nx; R.z = nz; } }
    let vx = dx / (d || 1), vz = dz / (d || 1), vel = 0;
    if (R.morso > 0) {
      R.morso += dt; const rear = R.morso < 0.32;
      if (!rear && !R.morsoFatto) { R.morsoFatto = true; const sl = Math.min(0.9, Math.max(0, d - 1.15)), nx = R.x + vx * sl, nz = R.z + vz * sl; if (vaR(nx, nz, R.y)) { R.x = nx; R.z = nz; } if (Math.hypot(c.x - R.x, c.z - R.z) < 2.1 && Math.abs(qCam - R.y) < 1.2) { A.danneggia(8); A.suono('tonfo', 0.4); scuoti(0.25); } }
      R.C.rotation.x = rear ? -0.7 * (R.morso / 0.32) : -0.7 + Math.min(1, (R.morso - 0.32) * 5) * 0.9;
      muoviArti(R, dt, 0, rear);
      if (R.morso > 0.75) { R.morso = 0; R.cd = 1.1; R.C.rotation.x = 0; }
    } else if (d > 1.5 && R.cd < 0.2) {
      const v = d > 3 ? dir(R.x, R.z) : null; if (v) { vx = v.x; vz = v.z; }
      const sp = 4.4 * dt, q = R.y; let nx = R.x + vx * sp, nz = R.z + vz * sp;
      if (!vaR(nx, nz, q)) {   // bloccato: prova di lato, a 40 e a 80 gradi
        let ok = false;
        for (const a of [0.7, -0.7, 1.4, -1.4]) { const ca = Math.cos(a), sa = Math.sin(a), ux = vx * ca - vz * sa, uz = vx * sa + vz * ca, tx = R.x + ux * sp, tz = R.z + uz * sp; if (vaR(tx, tz, q)) { nx = tx; nz = tz; ok = true; break; } }
        if (!ok) { nx = R.x; nz = R.z; }
      }
      vel = Math.hypot(nx - R.x, nz - R.z) / dt; R.x = nx; R.z = nz;
      muoviArti(R, dt, vel, false); R.C.rotation.x = 0;
    } else {
      muoviArti(R, dt, 0, false);
      if (d <= 1.9 && R.cd <= 0 && Math.abs(qCam - R.y) < 1.2) { R.morso = 0.001; R.morsoFatto = false; sibilo(0.5); }
    }
    R.y = terra(R.x, R.z); R.G.position.set(R.x, R.y + Math.abs(Math.sin(R.corsa)) * 0.05 * Math.min(1, vel / 3), R.z);
    const ry = Math.atan2(vel > 0.1 ? vx : dx, vel > 0.1 ? vz : dz); R.ry += angolo(ry - R.ry) * Math.min(1, dt * 9);
    orienta(R, SU, tmp2.set(Math.sin(R.ry), 0, Math.cos(R.ry)), Math.min(1, dt * 10));
  }

  /* ======================= le armi li colpiscono ======================= */
  const qui = V3();
  const bersagliPrima = stanza.bersagli, colpisciPrima = stanza.colpisci;
  stanza.bersagli = () => {
    const l = bersagliPrima();
    if (boss && boss.stato === 'cammina' && Math.hypot(boss.x - qui.x, boss.z - qui.z) < 110) l.push(...boss.parti);
    for (const R of rampicanti) if (R.stato !== 'morto' && R.stato !== 'cade' && Math.abs(R.x - qui.x) < 60 && Math.abs(R.z - qui.z) < 60) l.push(...R.parti);
    return l;
  };
  stanza.colpisci = (m, p, d, f, t2) => {
    const R = m.userData.gig;
    if (!R) { colpisciPrima(m, p, d, f, t2); return; }
    if (R.gig === 'boss') colpisciBoss(R, m, p, d, f); else colpisciRamp(R, m, p, d, f);
  };

  /* ======================= l'aggiornamento ======================= */
  function update(t, dt, cam, fuoriOK) {
    qui.copy(cam);
    if (A.morto) { rampicanti.slice().forEach(R => { if (R.stato !== 'morto') togliRamp(R); }); }
    const serve = fuoriOK && (boss || rampicanti.length || (D.robotCercano && D.robotCercano()));
    if (maskT > 0) maskT -= dt;
    if (serve) { navT -= dt; if (navT <= 0) { navT = 0.7; if (maskT <= 0) { maschera(); maskT = 30; } campo(cam.x, cam.z); } } else navOk = false;
    aggiornaBoss(dt, t, cam); aggiornaOnda(dt, cam); aggiornaAvvisi(dt, t);
    const qCam = terra(cam.x, cam.z);
    for (let i = rampicanti.length - 1; i >= 0; i--) aggiornaRamp(rampicanti[i], dt, cam, qCam);
    /* la vita fra le ondate: ogni tanto un rampicante su un muro intorno a te */
    if (fuoriOK && !A.morto) { rampT -= dt; if (rampT <= 0) { rampT = 20 + r() * 18; if (rampicanti.filter(R => R.stato !== 'morto').length < MAXR()) sulMuro(cam); } }
  }
  function ondata(n, cam) {
    for (let k = 0; k < (hi ? 2 : 1) + (n > 4 ? 1 : 0); k++) sulMuro(cam);
    if (n % 3 === 0 && n % 5 !== 0 && !boss) chiama(null, cam);
  }
  const api = {
    update, ondata, dir, chiama: (tipo) => chiama(tipo, qui), rampicante: () => sulMuro(qui), inTerra: (x, z) => inTerra(x, z, 0),
    colpisci: (m, p, d, f) => stanza.colpisci(m, p, d, f), bersagli: () => stanza.bersagli(),
    metti: (x, z, ry) => { if (!boss) return; boss.x = x; boss.z = z; if (ry != null) boss.ry = ry; boss.G.position.set(x, terra(x, z), z); boss.G.rotation.y = boss.ry; piantaPiedi(boss); },
    get boss() { return boss; }, get rampicanti() { return rampicanti; }, get navOk() { return navOk; }, facce: facce.length
  };
  window.__giganti = api;
  return api;
}
