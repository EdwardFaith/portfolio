/* =========================================================
   IL CORPO — chi cammina nel sito 3D, visto da dentro.
   Guardando giu' ci sei: una SAGOMA NERA, con le mani fatte di una sfera
   e cinque dita (stanze/sagome.js). Prima avevi il cappotto, la camicia
   rossa e gli scarponi: cestino/corpo-cappotto.
   · camminando le gambe fanno il passo vero (anca, ginocchio,
     caviglia), le gambe si girano verso dove vai (di lato, all'indietro il passo si
     inverte); correndo il passo si allunga
   · fermo: respira; se ti giri molto, i piedi si rimettono a posto
     con due passetti
   · nel salto le gambe si raccolgono; atterrando si piegano
   · la VISUALE: la testa ondeggia col passo (si spegne nel menu:
     "il passo muove la visuale"), si abbassa atterrando
   Niente texture del registro (tex.js): non sposta la cottura.
   Il corpo e' figlio della telecamera ma annulla il suo beccheggio:
   sta dritto anche quando guardi in basso.
   ========================================================= */
import * as THREE from 'three';
import { nero } from './stanze/nero.js?v=1';

const OCCHI = 1.6;   // gli occhi sopra i piedi, come in tutte le stanze

export function creaCorpo(camera, { ombre = false, opz = () => ({}) } = {}) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  const M = nero({ forza: 1.15 });   // una materia sola: nero pieno, un filo di luce sul bordo (stanze/nero.js)
  const radice = new THREE.Group(); camera.add(radice);          // annulla il beccheggio della telecamera
  const corpo = new THREE.Group(); radice.add(corpo);            // i piedi per terra, un po' dietro gli occhi
  const busto = new THREE.Group(); corpo.add(busto);
  corpo.position.set(0, -OCCHI, 0.1);   // gia' al suo posto: se si parte in pausa (i cartelli) il primo conto non arriva, e gli scarponi restavano davanti agli occhi
  const bacino = new THREE.Group(); bacino.position.y = 0.98; corpo.add(bacino);
  const m = (geo, mat, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); par.add(o); return o; };

  /* ---------------- la sagoma: tutto tondo e pieno, come ritagliato nell'ombra ---------------- */
  const tornio = (p, n = 20) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
  // il busto: la vita stretta, il petto che si allarga. Solo fino allo stomaco: piu' su starebbe davanti agli occhi
  const ventre = m(tornio([[0, -.10], [.085, -.095], [.132, -.05], [.138, .02], [.122, .10], [.118, .16], [.132, .22], [.120, .262], [.07, .285], [0, .29]]), M, busto, 0, .985, 0); ventre.scale.z = .72;
  /* ---------------- le gambe: coscia, ginocchio, stinco, piede ---------------- */
  const gambe = new THREE.Group(); gambe.position.y = 0.98; corpo.add(gambe);
  function gamba(l) {
    const anca = new THREE.Group(); anca.position.set(l * 0.078, -0.03, 0); gambe.add(anca);
    m(tornio([[0, .06], [.055, .045], [.078, 0], [.079, -.08], [.068, -.22], [.054, -.36], [.050, -.44], [.046, -.475], [.028, -.492], [0, -.495]], 16), M, anca);
    const ginocchio = new THREE.Group(); ginocchio.position.y = -0.44; anca.add(ginocchio);
    m(tornio([[0, .05], [.030, .045], [.049, .015], [.050, -.03], [.055, -.10], [.050, -.19], [.036, -.31], [.033, -.40], [.030, -.44], [0, -.46]], 16), M, ginocchio);
    const caviglia = new THREE.Group(); caviglia.position.y = -0.42; ginocchio.add(caviglia);
    const piede = m(new THREE.SphereGeometry(1, 18, 12), M, caviglia, 0, -.045, -.075); piede.scale.set(.052, .040, .135);
    m(new THREE.SphereGeometry(.046, 14, 10), M, caviglia, 0, -.028, .012);   // il tallone
    return { anca, ginocchio, caviglia, l };
  }
  const G = [gamba(-1), gamba(1)];
  const tutti = []; corpo.traverse(o => { if (o.isMesh) { tutti.push(o); o.castShadow = !!ombre; o.receiveShadow = false; o.raycast = () => { }; } });

  /* ---------------- il movimento ---------------- */
  let piega=0, frenata=0, lunghezza=0;
  const S = { fase: 0, v: 0, vs: 0, avanti: 1, yawGambe: null, giro: 0, aria: 0, vy: 0, atterra: 0, dip: 0, dipV: 0, bobX: 0, bobY: 0, roll: 0, ampiezza: 0, yPrima: null, pPrima: V(), primo: true, resp: 0 };
  const off = V(), dx = V();
  const qRad = new THREE.Quaternion(), eP = new THREE.Euler();
  const ang = a => Math.atan2(Math.sin(a), Math.cos(a));

  // all'inizio del fotogramma: la telecamera torna dov'e' davvero (si toglie l'ondeggiamento di prima)
  function prima() {
    if (!S.applicato) return;
    camera.position.sub(off); S.applicato = false;
  }

  // alla fine: si guarda come ti sei mosso, si anima il corpo, si mette l'ondeggiamento
  function dopo(t, dt, { yaw, pitch, esterno=false, mira=0, attivo = true, viaggio = false } = {}) {
    const p = camera.position;
    if (S.primo || viaggio || !(dt > 1e-4)) { S.pPrima.copy(p); S.yPrima = p.y; S.primo = false; S.yawGambe = yaw; S.v = 0; corpo.visible = !viaggio; return; }   // il primo fotogramma (dt nullo) e il teletrasporto: niente conti
    if (!Number.isFinite(S.v + S.fase + S.dip + S.dipV + S.vy + S.ampiezza)) Object.assign(S, { fase: 0, v: 0, vy: 0, dip: 0, dipV: 0, ampiezza: 0, aria: 0, vyMin: 0, atterra: 0 });   // per sicurezza: mai un NaN nella telecamera
    corpo.visible = attivo;
    dx.subVectors(p, S.pPrima); S.pPrima.copy(p);
    const dy = p.y - S.yPrima; S.yPrima = p.y;
    let vel = Math.hypot(dx.x, dx.z) / dt;
    if (vel > 9) { vel = 0; S.yawGambe = yaw; }   // un salto di posto (una porta, la metro): niente passo
    // la velocita' ammorbidita, e verso dove (nel riferimento di dove guardi)
    S.v += (vel - S.v) * Math.min(1, dt * 10);
    const dirMondo = Math.atan2(-dx.x, -dx.z), rel = vel > 0.15 ? ang(dirMondo - yaw) : 0;
    const indietro = Math.abs(rel) > Math.PI * 0.62;
    S.avanti += ((indietro ? -1 : 1) - S.avanti) * Math.min(1, dt * 8);
    // il salto e la caduta (la y che cambia, non la terra che sale piano)
    const vy = dy / dt; S.vy += (vy - S.vy) * Math.min(1, dt * 12);
    const inAria = Math.abs(S.vy) > 1.6;
    if (S.aria > 0.3 && !inAria && S.vyMin < -3) { S.dipV -= Math.min(0.9, -S.vyMin * 0.12); S.atterra = 0.35; }
    S.aria = inAria ? Math.min(1, S.aria + dt * 6) : Math.max(0, S.aria - dt * 8);
    S.vyMin = inAria ? Math.min(S.vyMin || 0, S.vy) : 0;
    S.atterra = Math.max(0, S.atterra - dt);

    // le gambe si girano verso dove vai (fino a 70 gradi); all'indietro si gira la parte opposta
    let yawG = S.yawGambe ?? yaw;
    if (S.v > 0.25) {
      let r2 = indietro ? ang(rel - Math.PI) : rel; r2 = THREE.MathUtils.clamp(r2, -1.2, 1.2);
      const vuole = yaw + r2; yawG += ang(vuole - yawG) * Math.min(1, dt * 9); S.giro = 0;
    } else {
      // fermo: i piedi restano dove sono finche' non ti giri troppo, poi due passetti per rimettersi dritti
      const d = ang(yaw - yawG);
      if (Math.abs(d) > 0.8 || S.giro > 0) { if (S.giro <= 0) S.giro = 0.45; yawG += d * Math.min(1, dt * 9); S.giro -= dt; }
    }
    S.yawGambe = yawG;

    // la fase del passo: un passo e' circa 0,7 metri camminando, 0,95 correndo
    const corre = S.v > 2.1, passo = esterno ? Math.max(0.72, S.v * 0.34) : corre ? 0.95 : 0.7;   // fuori si corre a sette metri al secondo: il passo si allunga
    const passetti = S.giro > 0 ? 6 : 0;
    S.fase += (S.v / passo * Math.PI + passetti) * dt * (S.avanti < 0 ? -1 : 1);
    const amp = THREE.MathUtils.clamp(S.v / 1.5, 0, corre ? 1.5 : 1) + (S.giro > 0 ? 0.35 : 0);
    S.ampiezza += (amp - S.ampiezza) * Math.min(1, dt * 8);
    const A = S.ampiezza;

    G.forEach((gm, i) => {
      const f = S.fase + i * Math.PI, s = Math.sin(f), c = Math.cos(f) * (S.avanti < 0 ? -1 : 1);
      let anca = s * 0.42 * A, gin = -(Math.max(0, c) * (0.75 + (corre ? 0.5 : 0)) * A + 0.04), cav = 0;
      cav = -anca * 0.55 - gin * 0.6 + (Math.max(0, -c) * 0.25 * A);
      // nel salto le gambe si raccolgono; atterrando si piegano un attimo
      const ar = S.aria, at = S.atterra / 0.35;
      anca = anca * (1 - ar) + (i ? 0.55 : 0.25) * ar + 0.35 * at;
      gin = gin * (1 - ar) - (i ? 1.0 : 0.6) * ar - 0.6 * at;
      cav = cav * (1 - ar) + 0.35 * ar + 0.25 * at;
      gm.anca.rotation.x = anca; gm.ginocchio.rotation.x = gin; gm.caviglia.rotation.x = cav;
      gm.anca.rotation.z = gm.l * (0.03 + Math.max(0, s) * 0.02 * A);
      gm.anca.position.y = -0.03 + 0.05 * at * 0.5;
    });
    // il busto: il respiro, il peso che passa da una gamba all'altra, un filo di torsione nel passo
    S.resp += dt;
    const resp = Math.sin(S.resp * 1.7) * 0.006;
    busto.scale.set(1 + resp * 0.6, 1 + resp, 1 + resp * 1.4);
    busto.rotation.y = Math.sin(S.fase) * 0.06 * A;
    busto.rotation.z = Math.sin(S.fase) * 0.015 * A;
    gambe.rotation.y = ang(yawG - yaw);
    const affonda = Math.abs(Math.sin(S.fase)) * 0.025 * A + S.atterra * 0.12;   // il bacino scende fra un passo e l'altro
    gambe.position.y = 0.98 - affonda; busto.position.y = -affonda; bacino.position.y = 0.98 - affonda;

    // LA VISUALE: l'ondeggiamento del passo e la molla dell'atterraggio
    const ondeggia = opz().ondeggia !== false;
    const kb = ondeggia ? (esterno?1-.83*mira:1) : 0, am = A * (corre ? 1.25 : 1);
    const bY = (Math.cos(S.fase * 2) * -0.5 - 0.5) * 0.034 * am * kb + Math.sin(S.resp * 1.7) * 0.0025 * kb;
    const bX = Math.sin(S.fase) * 0.016 * am * kb;
    S.dipV += (-S.dip * 140 - S.dipV * 16) * dt; S.dip += S.dipV * dt;   // una molla smorzata
    const dip = ondeggia ? S.dip * 0.16 : 0;
    S.roll = Math.sin(S.fase) * 0.0045 * am * kb;
    // l'offset nel riferimento della telecamera girata solo di yaw: a destra (bX) e in alto (bY + dip)
    off.set(Math.cos(yaw) * bX, bY + dip, -Math.sin(yaw) * bX);
    // la scossa (un'esplosione, il passo di un gigante): un tremito che si spegne da solo
    if (S.scossa > 0.002) { const k = S.scossa * S.scossa * (ondeggia ? 1 : 0.4); off.x += (Math.random() - 0.5) * 0.09 * k; off.y += (Math.random() - 0.5) * 0.11 * k; off.z += (Math.random() - 0.5) * 0.09 * k; S.roll += (Math.random() - 0.5) * 0.03 * k; S.scossa = Math.max(0, S.scossa - dt * 1.6); }
    if(esterno && kb && vel>0 && dt<.12){
      const vx=(dx.x*Math.cos(yaw)-dx.z*Math.sin(yaw))/dt;
      const vz=(-dx.x*Math.sin(yaw)-dx.z*Math.cos(yaw))/dt;
      const k=1-Math.exp(-dt*9);
      piega+=(-THREE.MathUtils.clamp(vx,-5,5)*.004-piega)*k;
      frenata+=(THREE.MathUtils.clamp(vz-lunghezza,-3,3)*.008-frenata)*k;
      lunghezza+=(vz-lunghezza)*k;
    }else{
      const k=esterno?Math.exp(-dt*10):0;
      piega*=k;frenata*=k;lunghezza*=k;
    }
    S.roll+=piega*kb;
    off.y-=frenata*kb;
    camera.position.add(off); S.applicato = true;
    camera.rotation.z = S.roll;

    // il corpo: i piedi restano per terra (non segue l'ondeggiamento), dritto anche se guardi in basso
    eP.set(pitch, 0, S.roll, 'XYZ'); qRad.setFromEuler(eP).invert(); radice.quaternion.copy(qRad);
    // guardando giu' la testa si sporge in avanti (il collo fa perno): il corpo scivola un po' indietro
    corpo.position.set(-bX, -OCCHI - (bY + dip), 0.1 + Math.max(0, -pitch - 0.3) * 0.16);
  }

  return { prima, dopo, gruppo: corpo, mostra(v) { corpo.visible = v; }, scuoti(k) { S.scossa = Math.min(1.2, Math.max(S.scossa || 0, k)); } };
}
