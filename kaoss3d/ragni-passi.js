/* =========================================================
   I PASSI DEI RAGNI — come si muovono nelle stanze giganti.
   Prima i ragni guardavano solo il centro del corpo: le zampe
   entravano nei mobili, si passavano attraverso l'uno con l'altro
   e saltavano sul muro di colpo. Adesso:
   · ogni mobile ha la sua altezza: il ragno che ci va contro
     non lo attraversa, ci si arrampica sopra (gira sullo spigolo
     di sotto, sale la parete, scavalca lo spigolo di sopra),
     cammina sul piano e scende dall'altra parte a testa in giù
   · le cose basse (una moneta, un bottone, la matita) le passa
     sopra alzando il corpo; i pali (le gambe del tavolo, la
     lampada) li gira intorno
   · sui muri della stanza sta lontano dai mobili appoggiati:
     li scavalca salendo e ci scende sopra
   · i ragni si scansano tra loro, non si compenetrano
   · ogni cambio di superficie è un giro animato attorno allo
     spigolo, e il corpo si orienta morbido, mai a scatti
   Tutto è nelle coordinate della stanza (centro = 0, pavimento = 0).
   ========================================================= */
import * as THREE from 'three';

const SU = new THREE.Vector3(0, 1, 0);
const GRADINO = 0.95;        // fino a qui è uno scalino: ci passa sopra senza arrampicarsi

export function creaPassi({ solidi, W, D, H }) {
  const hw = W / 2, hd = D / 2;
  // un mobile troppo stretto per arrampicarcisi (una gamba, un vaso sottile) è un palo: ci si gira intorno
  const S = solidi.map(o => ({ ...o, palo: o.palo || (o.h > GRADINO && Math.min(o.w, o.d) < 2), x0: o.x - o.w / 2, x1: o.x + o.w / 2, z0: o.z - o.d / 2, z1: o.z + o.d / 2 }));
  const alti = S.filter(o => !o.palo && o.h > GRADINO), bassi = S.filter(o => !o.palo && o.h <= GRADINO), pali = S.filter(o => o.palo);
  // i muri della stanza: normale verso dentro, tangente, mezza lunghezza
  const MURI = [
    { n: new THREE.Vector3(0, 0, 1), t: new THREE.Vector3(1, 0, 0), b: new THREE.Vector3(0, 0, -hd), L: hw },
    { n: new THREE.Vector3(0, 0, -1), t: new THREE.Vector3(-1, 0, 0), b: new THREE.Vector3(0, 0, hd), L: hw },
    { n: new THREE.Vector3(1, 0, 0), t: new THREE.Vector3(0, 0, -1), b: new THREE.Vector3(-hw, 0, 0), L: hd },
    { n: new THREE.Vector3(-1, 0, 0), t: new THREE.Vector3(0, 0, 1), b: new THREE.Vector3(hw, 0, 0), L: hd }
  ];
  const dentro = (o, x, z, m = 0) => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m;
  // l'altezza del piano su cui si cammina in (x, z): il pavimento o il mobile più alto lì sotto
  function terra(x, z) { let h = 0; for (const o of alti) if (o.h > h && dentro(o, x, z)) h = o.h; return h; }
  // quanto un punto è dentro la forma (allargata di m): >0 dentro
  const pen = (o, x, z, m) => Math.min(x - o.x0 + m, o.x1 + m - x, z - o.z0 + m, o.z1 + m - z);
  // il mobile su cui sta, a quell'altezza
  function appoggio(x, z, y0, m = 0) { if (y0 < 0.01) return null; return alti.find(o => Math.abs(o.h - y0) < 0.05 && dentro(o, x, z, m)) || null; }
  // quanto alzare il corpo per le cose basse sotto le zampe
  function scalino(x, z, m) { let h = 0; for (const o of bassi) if (o.h > h && dentro(o, x, z, m)) h = o.h; return h; }
  // il profilo di un muro: sotto questa altezza ci sono mobili appoggiati
  function profilo(w, u, R) {
    let h = 0;
    for (const o of alti) {
      const ox = o.x - w.b.x, oz = o.z - w.b.z;
      const dn = ox * w.n.x + oz * w.n.z, mezzaN = Math.abs(w.n.x) ? o.w / 2 : o.d / 2;
      const du = ox * w.t.x + oz * w.t.z, mezzaU = Math.abs(w.t.x) ? o.w / 2 : o.d / 2;
      if (dn - mezzaN < R && Math.abs(du - u) < mezzaU + R * 0.8 && o.h > h) h = o.h;
    }
    return h;
  }
  // la rotazione di un ragno con la pancia verso -normale e la testa verso fwd
  const _m = new THREE.Matrix4(), _x = new THREE.Vector3();
  function orienta(normale, fwd, out = new THREE.Quaternion()) {
    _x.crossVectors(normale, fwd).normalize();
    return out.setFromRotationMatrix(_m.makeBasis(_x, normale, fwd));
  }
  const giro = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + THREE.MathUtils.clamp(d, -k, k); };

  /* --------- un ragno nuovo, per terra --------- */
  function nuovo(s, x, z, dir) {
    const r = s.s;
    const m = {
      s, R: r * 1.75, d: r * 1.35,         // R: dove arrivano le zampe · d: quanto lontano dallo spigolo gira
      modo: 'piano', y0: terra(x, z), dir,  // piano: cammina su un piano orizzontale alto y0
      pos: new THREE.Vector3(x, 0, z), alzo: 0, alza: 0,
      faccia: null, muro: -1, u: 0, v: 0, psi: 0,   // sulle pareti
      tr: null,                                 // il giro attorno a uno spigolo
      q: new THREE.Quaternion(), qT: new THREE.Quaternion(), mov: 0
    };
    m.pos.y = m.y0; m.sup = appoggio(x, z, m.y0);
    orienta(SU, new THREE.Vector3(Math.sin(dir), 0, Math.cos(dir)), m.q); m.qT.copy(m.q);
    applica(m, 0, 0);
    return m;
  }
  // c'è posto qui per un ragno? (per farli nascere)
  function libero(x, z, R) {
    if (x < -hw + R || x > hw - R || z < -hd + R || z > hd - R) return false;
    return !S.some(o => o.h > GRADINO && dentro(o, x, z, R));
  }

  /* --------- le facce: la parete di un mobile, o un muro della stanza --------- */
  function facciaDi(o, lato) {
    // lato: 0 = -x, 1 = +x, 2 = -z, 3 = +z ; n esce dal mobile
    const n = new THREE.Vector3(lato === 0 ? -1 : lato === 1 ? 1 : 0, 0, lato === 2 ? -1 : lato === 3 ? 1 : 0);
    const b = new THREE.Vector3(lato === 0 ? o.x0 : lato === 1 ? o.x1 : o.x, 0, lato === 2 ? o.z0 : lato === 3 ? o.z1 : o.z);
    const t = new THREE.Vector3(-n.z, 0, n.x), L = (lato < 2 ? o.d : o.w) / 2;
    return { o, n, b, t, L };
  }
  const puntoFaccia = (f, u, v, out = new THREE.Vector3()) => out.copy(f.b).addScaledVector(f.t, u).setY(v);
  const uDi = (f, x, z) => (x - f.b.x) * f.t.x + (z - f.b.z) * f.t.z;

  // quanto è profondo il piano partendo dallo spigolo, nella direzione (ux, uz), prima che cambi altezza
  function bordo(x, z, ux, uz, y, max) {
    for (let k = 0.02; k <= max; k += 0.02) if (Math.abs(terra(x + ux * k, z + uz * k) - y) > 0.05) return k - 0.02;
    return max;
  }
  /* --------- il giro attorno a uno spigolo: dalla posa di adesso a quella dopo --------- */
  function gira(m, E, P1, n1, f1, dur, poi) {
    const P0 = m.pos.clone(), q0 = m.q.clone(), q1 = orienta(n1, f1);
    // a metà giro il corpo resta fuori dallo spigolo (se è sporgente lo scavalca, se è rientrante non ci sbatte)
    const nMid = new THREE.Vector3(0, 1, 0).applyQuaternion(q0.clone().slerp(q1, 0.5));
    const mid = P0.clone().add(P1).multiplyScalar(0.5).sub(E);
    const e = Math.max(0, -mid.dot(nMid)) + m.s.s * 0.18;
    m.tr = { k: 0, dur, E: E.clone(), P0, P1: P1.clone(), q0, q1, nMid, e, poi };
  }
  function passaGiro(m, dt) {
    const T = m.tr; T.k = Math.min(1, T.k + dt / T.dur);
    const k = THREE.MathUtils.smoothstep(T.k, 0, 1);
    m.q.copy(T.q0).slerp(T.q1, k); m.qT.copy(m.q);
    m.pos.lerpVectors(T.P0, T.P1, k).addScaledVector(T.nMid, T.e * Math.sin(Math.PI * k));
    m.mov = 1.1;
    if (T.k >= 1) { m.tr = null; T.poi(); }
  }

  /* ---- da terra a una parete (sale): lo spigolo rientrante in basso ---- */
  function dentroStanza(f, u, R) {
    // la parete di un mobile può arrivare fino al muro della stanza: le zampe non ci entrano
    const p = f.b.clone().addScaledVector(f.t, u);
    p.x = THREE.MathUtils.clamp(p.x, -hw + R, hw - R); p.z = THREE.MathUtils.clamp(p.z, -hd + R, hd - R);
    return uDi(f, p.x, p.z);
  }
  function salePanca(m, f, u) {
    const u2 = dentroStanza(f, THREE.MathUtils.clamp(u, -f.L + m.s.s * 0.9, f.L - m.s.s * 0.9), m.R);
    const E = puntoFaccia(f, u2, m.y0).addScaledVector(f.n, 0.02), dv = Math.min(m.d, (f.o.h - m.y0) / 2);
    const P1 = E.clone().addScaledVector(SU, dv);
    gira(m, E, P1, f.n, SU, 0.38, () => { m.modo = 'faccia'; m.faccia = f; m.u = u2; m.v = m.y0 + dv; m.su = 1; m.base = m.y0; m.cima = f.o.h; });
  }
  /* ---- dal piano di un mobile giù per la sua parete: lo spigolo sporgente in cima ---- */
  function scendePanca(m, f, u, sotto) {
    const u2 = dentroStanza(f, THREE.MathUtils.clamp(u, -f.L + m.s.s * 0.9, f.L - m.s.s * 0.9), m.R);
    const E = puntoFaccia(f, u2, m.y0).addScaledVector(f.n, 0.02), dv = Math.min(m.d, (m.y0 - sotto) / 2);
    const P1 = E.clone().addScaledVector(SU, -dv);
    gira(m, E, P1, f.n, SU.clone().negate(), 0.42, () => { m.modo = 'faccia'; m.faccia = f; m.u = u2; m.v = m.y0 - dv; m.su = -1; m.base = sotto; m.cima = m.y0; m.sup = null; });
  }
  /* ---- su un muro della stanza ---- */
  function salMuro(m, wi, u) {
    const w = MURI[wi], R = m.R;
    const u2 = THREE.MathUtils.clamp(u, -w.L + R, w.L - R);
    const E = puntoFaccia(w, u2, m.y0).addScaledVector(w.n, 0.02);
    const P1 = E.clone().addScaledVector(SU, m.d);
    gira(m, E, P1, w.n, SU, 0.4, () => { m.modo = 'muro'; m.muro = wi; m.u = u2; m.v = m.y0 + m.d; m.psi = 0; });
  }
  function scendiMuro(m) {
    const w = MURI[m.muro], piede = puntoFaccia(w, m.u, 0).addScaledVector(w.n, m.d), h = terra(piede.x, piede.z);
    const E = puntoFaccia(w, m.u, h).addScaledVector(w.n, 0.02);
    const P1 = E.clone().addScaledVector(w.n, m.d);
    const dirN = Math.atan2(w.n.x, w.n.z);
    gira(m, E, P1, SU, w.n, 0.4, () => { m.modo = 'piano'; m.muro = -1; m.y0 = h; m.sup = appoggio(P1.x, P1.z, h, 0.1); m.pos.y = m.y0; m.dir = dirN; });
  }

  /* --------- camminare su un piano orizzontale, verso (tx, tz) --------- */
  function sulPiano(m, tx, tz, vel, dt, opt) {
    const dx = tx - m.pos.x, dz = tz - m.pos.z, dist = Math.hypot(dx, dz);
    const arrivo = opt.arrivo ?? 0.5;
    if (dist < arrivo) { m.mov = 0; return true; }
    m.dir = giro(m.dir, Math.atan2(dx, dz), dt * (opt.sterza ?? 4.5));
    const fx = Math.sin(m.dir), fz = Math.cos(m.dir), st = Math.min(dist, vel * dt);
    m.mov = vel;
    const nx = m.pos.x + fx * st, nz = m.pos.z + fz * st, R = m.R, s = m.s.s;
    // 1) un mobile più alto davanti: se ci va contro ci si arrampica, se lo sfiora ci scivola lungo
    let px = nx, pz = nz;
    for (const o of alti) {
      if (o.h <= m.y0 + 0.3 || !dentro(o, px, pz, s * 1.5)) continue;
      // da che lato lo tocca
      const fuori = [o.x0 - m.pos.x, m.pos.x - o.x1, o.z0 - m.pos.z, m.pos.z - o.z1];
      let lato = 0; for (let i = 1; i < 4; i++) if (fuori[i] > fuori[lato]) lato = i;
      const f = facciaDi(o, lato);
      if (f.n.x * fx + f.n.z * fz < -0.3) { salePanca(m, f, uDi(f, m.pos.x, m.pos.z)); return false; }
    }
    // 2) il bordo del mobile su cui sta: se sotto è più basso, scende dalla parete
    const ora = m.sup;
    if (ora && !dentro(ora, px, pz, -s * 0.5)) {
      const bx = px + fx * R, bz = pz + fz * R, oltre = terra(bx, bz);
      if (oltre < m.y0 - 0.3) {
        const fuori = [ora.x0 - px, px - ora.x1, ora.z0 - pz, pz - ora.z1];
        let lato = 0; for (let i = 1; i < 4; i++) if (fuori[i] > fuori[lato]) lato = i;
        const f = facciaDi(ora, lato), u = uDi(f, px, pz);
        const piede = f.b.clone().addScaledVector(f.t, u).addScaledVector(f.n, R), sotto = f.b.clone().addScaledVector(f.t, u).addScaledVector(f.n, 0.06);
        // la parete dà su un muro della stanza (non c'è spazio per scendere): resta sopra
        if (Math.abs(piede.x) < hw - R * 0.6 && Math.abs(piede.z) < hd - R * 0.6) { scendePanca(m, f, u, terra(sotto.x, sotto.z)); return false; }
      }
    }
    // 3) i muri della stanza: se ci vuole salire, sale; se no scivola lungo
    const fuoriMuro = px < -hw + R ? 2 : px > hw - R ? 3 : pz < -hd + R ? 0 : pz > hd - R ? 1 : -1;
    if (fuoriMuro >= 0 && opt.muro === fuoriMuro) { const w = MURI[fuoriMuro]; salMuro(m, fuoriMuro, uDi(w, m.pos.x, m.pos.z)); return false; }
    px = THREE.MathUtils.clamp(px, -hw + R, hw - R); pz = THREE.MathUtils.clamp(pz, -hd + R, hd - R);
    // 4) i mobili sfiorati e i pali: non ci entra (ma se ci è già vicino, può sempre allontanarsi); i pali li gira intorno
    const ox = m.pos.x, oz = m.pos.z;
    const peggio = (x, z) => {
      for (const o of alti) if (o.h > m.y0 + 0.3 && dentro(o, x, z, s * 1.5) && pen(o, x, z, s * 1.5) > Math.max(0, pen(o, ox, oz, s * 1.5)) + 1e-6) return o;
      for (const o of pali) if (o.h > m.y0 && dentro(o, x, z, R * 0.75) && pen(o, x, z, R * 0.75) > Math.max(0, pen(o, ox, oz, R * 0.75)) + 1e-6) return o;
      return null;
    };
    const urto = peggio(px, pz);
    if (urto) {
      if (!peggio(px, oz)) pz = oz; else if (!peggio(ox, pz)) px = ox; else { px = ox; pz = oz; }
      if (urto.palo) { const ax = urto.x - ox, az = urto.z - oz, lato = ax * fz - az * fx > 0 ? -1 : 1; m.dir += lato * dt * 3; }
    }
    // 5) sul mobile: non cammina nel vuoto (passa da un mobile all'altro solo se sono alti uguali)
    if (m.y0 > 0.01) {
      const su = appoggio(px, pz, m.y0, s * 0.2);
      if (su) m.sup = su; else { px = m.pos.x; pz = m.pos.z; }
    }
    if (px === m.pos.x && pz === m.pos.z) { m.dir += dt * 3; m.mov = vel * 0.5; }
    m.pos.x = px; m.pos.z = pz;
    return false;
  }

  /* --------- sulla parete di un mobile: sale o scende dritto --------- */
  function sullaFaccia(m, vel, dt) {
    const f = m.faccia, s = m.s.s;
    m.mov = vel;
    m.v += m.su * vel * 0.85 * dt;
    const dv = Math.min(m.d, (m.cima - m.base) / 2);
    if (m.su > 0 && m.v >= m.cima - dv) {
      // in cima: scavalca lo spigolo e va sul piano
      m.v = m.cima - dv;
      const E = puntoFaccia(f, m.u, m.cima).addScaledVector(f.n, 0.02);
      // il piano di sopra può essere solo un gradino stretto (il bordo del letto sotto il materasso): ci si appoggia lì
      const prof = Math.max(0.06, Math.min(m.d, bordo(E.x - f.n.x * 0.04, E.z - f.n.z * 0.04, -f.n.x, -f.n.z, m.cima, m.d + 0.1) - 0.04));
      const P1 = E.clone().addScaledVector(f.n, -(prof + 0.02)); P1.y = m.cima;
      const nf = f.n.clone().negate();
      gira(m, E, P1, SU, nf, 0.42, () => { m.modo = 'piano'; m.faccia = null; m.y0 = m.cima; m.sup = appoggio(P1.x, P1.z, m.cima, 0.05) || f.o; m.dir = Math.atan2(nf.x, nf.z); m.pos.y = m.y0; });
      return;
    }
    if (m.su < 0 && m.v <= m.base + dv) {
      m.v = m.base + dv;
      const E = puntoFaccia(f, m.u, m.base).addScaledVector(f.n, 0.02);
      const prof = Math.max(0.06, Math.min(m.d, bordo(E.x, E.z, f.n.x, f.n.z, m.base, m.d + 0.1) - 0.04));
      const P1 = E.clone().addScaledVector(f.n, prof);
      gira(m, E, P1, SU, f.n, 0.38, () => { m.modo = 'piano'; m.faccia = null; m.y0 = m.base; m.sup = appoggio(P1.x, P1.z, m.base, 0.1); m.pos.y = m.y0; m.dir = Math.atan2(f.n.x, f.n.z); });
      return;
    }
    // un poco di ondeggiare, come chi si arrampica davvero
    m.uOnda = (m.uOnda || 0) + dt * 3;
    const u = m.u + Math.sin(m.uOnda) * s * 0.05;
    puntoFaccia(f, u, m.v, m.pos).addScaledVector(f.n, 0.02);
    orienta(f.n, m.su > 0 ? SU : SU.clone().negate(), m.qT);
  }

  /* --------- sul muro della stanza: va dove vuole in (u, v) --------- */
  function sulMuro(m, tu, tv, vel, dt, giu) {
    const w = MURI[m.muro], R = m.R, s = m.s.s;
    const du = tu - m.u, dv = tv - m.v, dist = Math.hypot(du, dv);
    const pr = profilo(w, m.u, R);
    if (giu && m.v <= pr + m.d + 0.05 && Math.abs(du) < 0.6) { scendiMuro(m); return false; }
    if (dist < 0.3) { m.mov = 0; orienta(w.n, new THREE.Vector3().addScaledVector(SU, Math.cos(m.psi)).addScaledVector(w.t, Math.sin(m.psi)).normalize(), m.qT); return true; }
    m.psi = giro(m.psi, Math.atan2(du, dv), dt * 5);
    const st = Math.min(dist, vel * dt), Lm = w.L - R;
    let u = THREE.MathUtils.clamp(m.u + Math.sin(m.psi) * st, -Lm, Lm), v = m.v + Math.cos(m.psi) * st;
    // un mobile appoggiato al muro: non ci entra, ci passa sopra
    const pu = profilo(w, u, R);
    if (v < pu + m.d) {
      if (pu + m.d > m.v + 0.01) { u = m.u; v = m.v + st; m.psi = giro(m.psi, 0, dt * 6); }
      else v = pu + m.d;
    }
    m.u = u; m.v = THREE.MathUtils.clamp(v, 0, H - 1.4); m.mov = vel;
    puntoFaccia(w, m.u, m.v, m.pos).addScaledVector(w.n, 0.02);
    orienta(w.n, new THREE.Vector3().addScaledVector(SU, Math.cos(m.psi)).addScaledVector(w.t, Math.sin(m.psi)).normalize(), m.qT);
    return false;
  }

  /* =========== quello che usa il gioco =========== */
  // va verso un punto della stanza: T = {x, y, z}; opt.muro: sale su quel muro; opt.uv: un punto sul muro dove sta
  function verso(m, T, vel, dt, opt = {}) {
    if (m.tr) { passaGiro(m, dt); return false; }
    if (m.modo === 'faccia') { sullaFaccia(m, vel, dt); return false; }
    if (m.modo === 'muro') {
      if (opt.uv) return sulMuro(m, opt.uv[0], opt.uv[1], vel, dt, false);
      // il punto da raggiungere è in giro per la stanza: scende verso di lui
      const w = MURI[m.muro], tu = THREE.MathUtils.clamp((T.x - w.b.x) * w.t.x + (T.z - w.b.z) * w.t.z, -w.L + m.R, w.L - m.R);
      return sulMuro(m, tu, profilo(w, tu, m.R) + m.d, vel, dt, true);
    }
    // bloccato (un palo, un angolo): per un poco prova un'altra strada, poi torna a puntare
    let tx = T.x, tz = T.z;
    if (m.devia) { m.devia.t -= dt; tx = m.pos.x + Math.sin(m.devia.a) * 5; tz = m.pos.z + Math.cos(m.devia.a) * 5; if (m.devia.t <= 0) m.devia = null; }
    const x0 = m.pos.x, z0 = m.pos.z;
    const r = sulPiano(m, tx, tz, vel, dt, m.devia ? { ...opt, arrivo: 0 } : opt);
    if (m.modo === 'piano' && !m.tr) {
      orienta(SU, new THREE.Vector3(Math.sin(m.dir), 0, Math.cos(m.dir)), m.qT);
      if (!r && Math.hypot(m.pos.x - x0, m.pos.z - z0) < vel * dt * 0.3) m.lento = (m.lento || 0) + dt; else m.lento = 0;
      if (m.lento > 0.6 && !m.devia) { m.lento = 0; m.devia = { a: m.dir + (Math.random() < 0.5 ? 1 : -1) * (1.3 + Math.random() * 1.2), t: 0.9 + Math.random() * 0.9 }; }
    } else m.devia = null;
    return m.devia ? false : r;
  }
  // fermo, magari girandosi verso un punto
  function fermo(m, dt, T) {
    if (m.tr) { passaGiro(m, dt); return; }
    m.mov = 0;
    if (T && m.modo === 'piano') {
      const a = Math.atan2(T.x - m.pos.x, T.z - m.pos.z), prima = m.dir;
      m.dir = giro(m.dir, a, dt * 6); if (Math.abs(m.dir - prima) > 0.002) m.mov = 0.35;
      orienta(SU, new THREE.Vector3(Math.sin(m.dir), 0, Math.cos(m.dir)), m.qT);
    }
  }
  // scappa da un punto (l'acqua)
  function scappa(m, da, vel, dt) {
    if (m.modo === 'muro') return verso(m, null, vel, dt, { uv: [m.u, H - 1.6] });
    if (m.modo === 'faccia' || m.tr) return verso(m, null, vel, dt);
    const ax = m.pos.x - da.x, az = m.pos.z - da.z, l = Math.hypot(ax, az) || 1;
    return verso(m, { x: m.pos.x + ax / l * 4, z: m.pos.z + az / l * 4 }, vel, dt, { sterza: 8, arrivo: 0.1 });
  }
  // il centro del corpo (per la vista, l'acqua, le tele)
  function centro(m, out = new THREE.Vector3()) {
    return out.set(0, m.s.s * 1.05, 0).applyQuaternion(m.q).add(m.pos);
  }
  // i ragni non si passano attraverso: si spingono via, piano
  function separa(lista, dt) {
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i], b = lista[j];
      if (a.tr || b.tr) continue;
      const min = (a.R + b.R) * 0.7;
      if (a.modo === 'piano' && b.modo === 'piano' && Math.abs(a.y0 - b.y0) < 0.3) {
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz);
        if (d >= min) continue;
        const k = d > 1e-3 ? 1 / d : 0, ux = d > 1e-3 ? dx * k : Math.random() - 0.5, uz = d > 1e-3 ? dz * k : Math.random() - 0.5;
        const sp = Math.min((min - d) * 0.5, dt * 7);
        spingi(a, -ux * sp, -uz * sp); spingi(b, ux * sp, uz * sp);
      } else if (a.modo === 'muro' && b.modo === 'muro' && a.muro === b.muro) {
        const du = b.u - a.u, dv = b.v - a.v, d = Math.hypot(du, dv);
        if (d >= min) continue;
        const k = d > 1e-3 ? 1 / d : 0, sp = Math.min((min - d) * 0.5, dt * 7), uu = d > 1e-3 ? du * k : 1, vv = d > 1e-3 ? dv * k : 0;
        const L = MURI[a.muro].L - a.R;
        a.u = THREE.MathUtils.clamp(a.u - uu * sp, -L, L); b.u = THREE.MathUtils.clamp(b.u + uu * sp, -L, L);
        a.v = Math.max(profilo(MURI[a.muro], a.u, a.R) + a.d, a.v - vv * sp); b.v = Math.max(profilo(MURI[b.muro], b.u, b.R) + b.d, b.v + vv * sp);
        [a, b].forEach(q => puntoFaccia(MURI[q.muro], q.u, q.v, q.pos).addScaledVector(MURI[q.muro].n, 0.02));
      }
    }
  }
  function spingi(m, ex, ez) {
    const x = m.pos.x + ex, z = m.pos.z + ez, R = m.R;
    if (x < -hw + R || x > hw - R || z < -hd + R || z > hd - R) return;
    if (pali.some(o => dentro(o, x, z, R * 0.75))) return;
    if (alti.some(o => o.h > m.y0 + 0.3 && dentro(o, x, z, m.s.s * 1.5))) return;
    if (m.y0 > 0.01 && terra(x, z) < m.y0 - 0.05) return;   // non lo butta giù dal mobile
    m.pos.x = x; m.pos.z = z;
  }
  // scrive la posa nel modello: posizione, rotazione morbida, il corpo che si alza, le zampe
  const _q = new THREE.Quaternion(), _ax = new THREE.Vector3(1, 0, 0);
  function applica(m, dt, t) {
    const g = m.s.g;
    if (!m.tr) m.q.slerp(m.qT, 1 - Math.exp(-dt * 12));
    // le cose basse sotto le zampe: il corpo si alza piano
    let alzo = 0;
    if (m.modo === 'piano' && !m.tr && m.y0 < 0.01) alzo = scalino(m.pos.x, m.pos.z, m.s.s * 0.9);
    m.alzo += (alzo - m.alzo) * (1 - Math.exp(-dt * 10));
    g.position.copy(m.pos); if (m.modo === 'piano' && !m.tr) g.position.y = m.y0 + m.alzo;
    m.alzaV = (m.alzaV || 0) + ((m.alza || 0) - (m.alzaV || 0)) * (1 - Math.exp(-dt * 10));
    g.quaternion.copy(m.q); if (m.alzaV > 0.002) g.quaternion.multiply(_q.setFromAxisAngle(_ax, -m.alzaV));
    m.s.dir.rotation.set(0, 0, 0);
    m.s.update(dt, Math.min(1.7, m.mov / 1.2), t);
  }
  const sopra = (m) => m.modo !== 'piano' || m.y0 > 0.01 || !!m.tr;
  return { nuovo, libero, verso, fermo, scappa, centro, separa, applica, terra, sopra, MURI, alti };
}
