/* =========================================================
   IL CORPO — chi cammina nel sito 3D, visto da dentro.
   Guardando giu' ci sei: il cappotto lungo, la camicia rossa, la
   cintura con le cartucce del fucile, i pantaloni, gli scarponi.
   · camminando le gambe fanno il passo vero (anca, ginocchio,
     caviglia), i lembi del cappotto seguono le gambe, le gambe si
     girano verso dove vai (di lato, all'indietro il passo si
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
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const OCCHI = 1.6;   // gli occhi sopra i piedi, come in tutte le stanze

export function creaCorpo(camera, { ombre = false, opz = () => ({}) } = {}) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  /* ---------------- i materiali: stoffa, cuoio, metallo ---------------- */
  // la trama della stoffa: un rumore fine fatto qui (un canvas suo, fuori dal registro delle texture cotte)
  const trama = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const f = c.getContext('2d'), im = f.createImageData(128, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const i = (y * 128 + x) * 4, v = 128 + ((x * 7 + y * 13) % 5 - 2) * 9 + (Math.random() - 0.5) * 60 + ((x + y) % 4 < 2 ? 10 : -10); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    f.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
  })();
  const M = {
    cappotto: new THREE.MeshStandardMaterial({ color: 0x221d18, roughness: 0.93, bumpMap: trama, bumpScale: 0.6, side: THREE.DoubleSide }),
    fodera: new THREE.MeshStandardMaterial({ color: 0x3a0c0c, roughness: 0.8, side: THREE.BackSide }),   // dentro il cappotto, rosso scuro
    camicia: new THREE.MeshStandardMaterial({ color: 0x5a1512, roughness: 0.88, bumpMap: trama, bumpScale: 0.4 }),
    pantaloni: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.9, bumpMap: trama, bumpScale: 0.5 }),
    cuoio: new THREE.MeshStandardMaterial({ color: 0x120e0b, roughness: 0.48, metalness: 0.05 }),
    suola: new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.85 }),
    cinta: new THREE.MeshStandardMaterial({ color: 0x2c1d12, roughness: 0.55 }),
    metallo: new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: 0.32, metalness: 0.9 }),
    cartuccia: new THREE.MeshStandardMaterial({ color: 0x9a1410, roughness: 0.45 }),
    ottone: new THREE.MeshStandardMaterial({ color: 0xb08a3a, roughness: 0.3, metalness: 0.95 }),
    laccio: new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.9 })
  };
  /* il controluce: le stanze sono buie, e un corpo scuro al buio sparisce. Un filo di luce sui bordi
     (dove la superficie gira via dallo sguardo) lo disegna senza schiarirlo: come nei film di notte */
  const bordo = (mat, col, k) => {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uBordo = { value: new THREE.Color(col).multiplyScalar(k) };
      sh.fragmentShader = 'uniform vec3 uBordo;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n{ float fr = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0); totalEmissiveRadiance += uBordo * (0.18 + pow(fr, 2.2)); }');
    };
    mat.customProgramCacheKey = () => 'bordo' + col + k;
  };
  bordo(M.cappotto, 0x7a6048, 0.26); bordo(M.fodera, 0x9a2a20, 0.3); bordo(M.camicia, 0xa83a2c, 0.3); bordo(M.pantaloni, 0x6a6a78, 0.3);
  bordo(M.cuoio, 0x8a6a4a, 0.36); bordo(M.suola, 0x3a3a3a, 0.2); bordo(M.cinta, 0x8a6040, 0.3);

  const radice = new THREE.Group(); camera.add(radice);          // annulla il beccheggio della telecamera
  const corpo = new THREE.Group(); radice.add(corpo);            // i piedi per terra, un po' dietro gli occhi
  const busto = new THREE.Group(); corpo.add(busto);
  corpo.position.set(0, -OCCHI, 0.1);   // gia' al suo posto: se si parte in pausa (i cartelli) il primo conto non arriva, e gli scarponi restavano davanti agli occhi
  const bacino = new THREE.Group(); bacino.position.y = 0.98; corpo.add(bacino);
  const m = (geo, mat, par, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); par.add(o); return o; };

  /* ---------------- il busto (dalla vita al petto: le spalle non si vedrebbero) ---------------- */
  // solo fino allo stomaco: piu' su non lo vedresti, e starebbe davanti agli occhi a coprire le gambe
  const ventre = m(new THREE.CapsuleGeometry(0.15, 0.08, 6, 16), M.camicia, busto, 0, 1.1, 0); ventre.scale.set(1.12, 1, 0.68);
  // i bottoni della camicia
  for (let i = 0; i < 3; i++) m(new THREE.SphereGeometry(0.008, 8, 6), M.ottone, busto, 0, 1.04 + i * 0.07, -0.112);
  // il cappotto aperto davanti (nel cilindro l'angolo 0 e' dietro, PI e' davanti): lascia vedere la camicia
  const APERTO = 0.62;
  const giacca = new THREE.CylinderGeometry(0.178, 0.2, 0.3, 18, 2, true, Math.PI + APERTO, Math.PI * 2 - APERTO * 2); giacca.translate(0, 0.15, 0);
  const gc = m(giacca, M.cappotto, busto, 0, 0.96, 0.01); gc.scale.z = 0.8;
  const gf = m(giacca, M.fodera, busto, 0, 0.96, 0.01); gf.scale.set(0.985, 1, 0.79);
  // il bavero della falda: una riga piu' chiara dove il cappotto si piega
  const risvolto = new THREE.MeshStandardMaterial({ color: 0x2e2720, roughness: 0.9 });
  [-1, 1].forEach(l => { const r = m(new THREE.BoxGeometry(0.035, 0.29, 0.012), risvolto, busto, l * 0.11, 1.11, -0.124); r.rotation.z = l * -0.08; r.rotation.y = l * 0.55; });
  // la cintura, la fibbia, e le cartucce del fucile nei passanti
  const cintura = m(new THREE.TorusGeometry(0.17, 0.026, 6, 28), M.cinta, busto, 0, 0.99, 0); cintura.rotation.x = Math.PI / 2; cintura.scale.set(1.08, 0.76, 1);
  m(new RoundedBoxGeometry(0.06, 0.05, 0.016, 2, 0.006), M.metallo, busto, 0, 0.99, -0.132);
  m(new THREE.BoxGeometry(0.004, 0.034, 0.018), M.cinta, busto, 0.006, 0.99, -0.138);
  const cartucce = new THREE.Group(); busto.add(cartucce);
  const cartG = new THREE.CylinderGeometry(0.0095, 0.0095, 0.05, 10), capG = new THREE.CylinderGeometry(0.0102, 0.0102, 0.012, 10);
  for (let i = 0; i < 7; i++) {
    const a = -0.35 - i * 0.2, x = Math.sin(a) * 0.185, z = -Math.cos(a) * 0.14;
    const c = m(cartG, M.cartuccia, cartucce, x, 1.0, z); c.rotation.y = -a; const k = m(capG, M.ottone, cartucce, x, 0.97, z); k.rotation.y = -a;
  }
  // il cappotto sotto la vita: quattro lembi che seguono le gambe (davanti e dietro, a destra e a sinistra)
  const lembi = [];
  // x = r·sin(theta), z = r·cos(theta): dietro-destra [0, PI/2], davanti-destra [PI/2, PI], davanti-sinistra [PI, 3PI/2], dietro-sinistra [3PI/2, 2PI]
  const FALDA = 0.66;   // davanti il cappotto e' aperto (un spolverino): le falde stanno ai fianchi, guardando giu' si vedono le gambe
  [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([l, dietro]) => {
    const t0 = dietro ? (l > 0 ? 0 : Math.PI * 1.5) : (l > 0 ? Math.PI * 0.5 : Math.PI * 1.5 - FALDA);
    const tl = dietro ? Math.PI * 0.5 : FALDA;
    const ge = new THREE.CylinderGeometry(0.2, 0.27, 0.62, 8, 4, true, t0, tl); ge.translate(0, -0.31, 0);
    const piv = new THREE.Group(); piv.position.set(0, 1.0, 0); busto.add(piv);
    const s = m(ge, M.cappotto, piv); s.scale.z = 0.8; const fo = m(ge, M.fodera, piv); fo.scale.set(0.98, 0.995, 0.79);
    lembi.push({ piv, l, dietro });
  });

  /* ---------------- le gambe: coscia, ginocchio, stinco, scarpone ---------------- */
  const gambe = new THREE.Group(); gambe.position.y = 0.98; corpo.add(gambe);
  m(new RoundedBoxGeometry(0.3, 0.16, 0.19, 3, 0.06), M.pantaloni, gambe, 0, 0.0, 0.005);
  function gamba(l) {
    const anca = new THREE.Group(); anca.position.set(l * 0.095, -0.03, 0); gambe.add(anca);
    // i pantaloni larghi da lavoro: la coscia piena, lo stinco dritto fino allo scarpone
    const cosciaG = new THREE.CylinderGeometry(0.094, 0.072, 0.44, 14); cosciaG.translate(0, -0.22, 0);
    m(cosciaG, M.pantaloni, anca);
    const ginocchio = new THREE.Group(); ginocchio.position.y = -0.44; anca.add(ginocchio);
    m(new THREE.SphereGeometry(0.073, 14, 10), M.pantaloni, ginocchio, 0, 0, -0.004);
    const stincoG = new THREE.CylinderGeometry(0.069, 0.064, 0.3, 14); stincoG.translate(0, -0.15, 0);
    m(stincoG, M.pantaloni, ginocchio);
    // lo scarpone: il gambale alto, la punta tonda, la suola spessa coi tacchetti, i lacci incrociati
    const gambale = new THREE.CylinderGeometry(0.074, 0.068, 0.17, 14); gambale.translate(0, -0.3 - 0.06, 0);   // i pantaloni dentro lo scarpone
    m(gambale, M.cuoio, ginocchio);
    m(new THREE.TorusGeometry(0.074, 0.009, 5, 16), M.cuoio, ginocchio, 0, -0.275, 0).rotation.x = Math.PI / 2;   // l'orlo del gambale
    const caviglia = new THREE.Group(); caviglia.position.y = -0.42; ginocchio.add(caviglia);
    const piede = m(new RoundedBoxGeometry(0.13, 0.09, 0.27, 3, 0.042), M.cuoio, caviglia, 0, -0.025, -0.055);
    m(new RoundedBoxGeometry(0.14, 0.028, 0.29, 2, 0.011), M.suola, caviglia, 0, -0.07, -0.058);
    m(new THREE.BoxGeometry(0.12, 0.012, 0.05), M.suola, caviglia, 0, -0.06, 0.055);                 // il tacco
    const punta = m(new THREE.SphereGeometry(0.064, 12, 8), M.cuoio, caviglia, 0, -0.03, -0.165); punta.scale.set(1, 0.7, 0.85);
    for (let i = 0; i < 4; i++) { const x = m(new THREE.BoxGeometry(0.07, 0.006, 0.008), M.laccio, caviglia, 0, 0.02 - i * 0.012 + (i > 1 ? 0.0 : 0), -0.06 - i * 0.028); x.rotation.set(-0.45, 0, (i % 2 ? 1 : -1) * 0.35); }
    piede.castShadow = true;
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
    // i lembi del cappotto: seguono la coscia dalla loro parte, il dietro sventola un po' camminando
    lembi.forEach(L => {
      const gm = G[L.l < 0 ? 0 : 1], a = gm.anca.rotation.x;
      const vento = Math.sin(t * 3.1 + L.l) * 0.03 + Math.sin(t * 7.3 + L.l * 2) * 0.015 * (S.v > 0.3 ? 1 : 0.3);
      L.piv.rotation.x += ((L.dietro ? Math.min(0, a) * 0.55 - 0.06 - S.v * 0.05 : Math.max(0, a) * 0.7 + 0.02) + vento - L.piv.rotation.x) * Math.min(1, dt * 12);
      L.piv.rotation.z = L.l * (0.04 + S.aria * 0.08);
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
