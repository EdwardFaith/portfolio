/* LA EDWARD INDUSTRIES, DENTRO: la fabbrica dei giganti.
   Oltre il piazzale, il capannone grande (la sala dei giganti): le presse che battono, il nastro che porta
   le teste dei giganti mai finiti, le fornaci, il carroponte con un braccio appeso, le passerelle. Il gigante
   dorme davanti alle fornaci: e' il padrone di casa.
   A nord l'ala bassa: gli uffici (la scrivania di Edward, la cassaforte), la sala server dove i robot
   impazziti scrivono sui muri (il covo del capo), il magazzino con le scaffalature.
   Tutto a quota YE (la valle). Le geometrie ferme si fondono (add), le cose che si muovono sono poche
   mesh e due InstancedMesh. Le tele sono document.createElement('canvas'), fatte una volta. */
import * as THREE from 'three';

// la pianta: la stessa per i muri, i collider, la mappa
export const SALA = { x0: -238, x1: -192, z0: -24, z1: 20, h: 18 };
export const ALA = { x0: -238, x1: -192, z0: 20, z1: 38, h: 7 };
export const PORTONE = { z0: -7.5, z1: 2.5 };          // sul muro est della sala, verso il piazzale
export const AREE = [                                   // dove si cammina (si aggiungono a EDWARD)
  [SALA.x0 + 0.3, SALA.x1 - 0.3, SALA.z0 + 0.3, SALA.z1 - 0.3],
  [ALA.x0 + 0.3, ALA.x1 - 0.3, ALA.z0 - 0.3, ALA.z1 - 0.3]
];
export const STANZE = [   // i nomi sulla mappa
  ['SALA DEI GIGANTI', -215, -14], ['uffici', -227, 25.5], ['Edward', -232.5, 35.5], ['il covo', -221.5, 35.5], ['magazzino', -204, 30]
];
export const PB = { x: -221, z: -2.5, ry: Math.PI / 2 };   // dove dorme il gigante: davanti alle fornaci, guarda il portone

// i muri: [x0, z0, x1, z1, altezza, varchi [[a0, a1]...] lungo il muro]
const MURI = [
  [SALA.x1, SALA.z0, SALA.x1, SALA.z1, SALA.h, [[PORTONE.z0, PORTONE.z1]]],   // est, il portone
  [SALA.x0, SALA.z0, SALA.x0, SALA.z1, SALA.h, []],                            // ovest
  [SALA.x0, SALA.z0, SALA.x1, SALA.z0, SALA.h, []],                            // sud
  [SALA.x0, SALA.z1, SALA.x1, SALA.z1, SALA.h, [[-230, -227], [-207, -203]]],  // nord: la porta degli uffici, quella del magazzino
  [ALA.x0, ALA.z1, ALA.x1, ALA.z1, ALA.h, []],
  [ALA.x0, ALA.z0, ALA.x0, ALA.z1, ALA.h, []],
  [ALA.x1, ALA.z0, ALA.x1, ALA.z1, ALA.h, [[28, 32]]],                         // il magazzino da' sulla via nord
  [-216, ALA.z0, -216, ALA.z1, ALA.h, [[26, 29]]],                             // uffici | magazzino
  [ALA.x0, 29, -216, 29, ALA.h, [[-233, -231], [-222, -220]]],                 // l'open space | le due stanze
  [-227, 29, -227, ALA.z1, ALA.h, []]                                          // l'ufficio di Edward | il covo
];

/* ---------------- le tele ---------------- */
const FRASI = ['EDWARD EDWARD EDWARD', '2 + 2 = EDWARD', 'DIO HA PAURA DEL BUIO', 'IL GIGANTE SOGNA DI NOI', 'NON CI SONO PIU ORE', 'L OCCHIO E UNA PORTA', '1 = 0 = 1', 'SIAMO IL SUO SOGNO', 'LA FAME E UN NUMERO', 'NESSUNO HA SPENTO LA FORNACE', 'ABBIAMO VISTO IL CREATORE: ERA STANCO', 'π = 3', 'IO SONO LA FRASE CHE NON SI PUO PENSARE', 'TORNA A CASA EDWARD'];
function tela(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// le scritte dei robot: la stessa frase in mille calligrafie, equazioni sbagliate, il nome ripetuto
const scritteT = () => tela(1024, 512, (f, w, h) => {
  const r = rnd(4471); f.clearRect(0, 0, w, h);
  const fonts = ['Georgia', 'Courier New', 'Impact', 'Times New Roman', 'Consolas', 'Arial Black', 'Brush Script MT', 'Comic Sans MS'];
  for (let k = 0; k < 150; k++) {
    const t = FRASI[(r() * FRASI.length) | 0], sz = 10 + r() * (k < 8 ? 70 : 26);
    f.save(); f.translate(r() * w, r() * h); f.rotate((r() - 0.5) * (k < 8 ? 0.2 : 0.9));
    f.font = `${r() < 0.4 ? 'italic ' : ''}${sz | 0}px "${fonts[(r() * fonts.length) | 0]}"`;
    f.fillStyle = r() < 0.7 ? `rgba(${200 + r() * 55 | 0},${r() < 0.5 ? 30 : 200},${r() * 60 | 0},${0.35 + r() * 0.5})` : `rgba(120,255,160,${0.3 + r() * 0.4})`;
    f.fillText(t, 0, 0); f.restore();
  }
  f.strokeStyle = 'rgba(255,60,40,.5)'; f.lineWidth = 3;   // i cerchi, le frecce
  for (let k = 0; k < 14; k++) { f.beginPath(); f.arc(r() * w, r() * h, 20 + r() * 90, 0, 6.3 * (0.6 + r() * 0.4)); f.stroke(); }
});
// gli schermi: righe verdi, un occhio disegnato, il glitch (la texture scorre: uno schermo diverso per ognuno)
const schermoT = () => tela(256, 512, (f, w, h) => {
  const r = rnd(911); f.fillStyle = '#020604'; f.fillRect(0, 0, w, h);
  for (let q = 0; q < 4; q++) {
    const y0 = q * 128;
    if (q === 1) { f.strokeStyle = '#7affa0'; f.lineWidth = 4; f.beginPath(); f.ellipse(128, y0 + 64, 70, 34, 0, 0, 6.3); f.stroke(); f.fillStyle = '#7affa0'; f.beginPath(); f.arc(128, y0 + 64, 18, 0, 6.3); f.fill(); f.fillStyle = '#020604'; f.beginPath(); f.arc(132, y0 + 60, 7, 0, 6.3); f.fill(); continue; }
    if (q === 3) { for (let k = 0; k < 40; k++) { f.fillStyle = `rgba(${r() < 0.5 ? 255 : 60},${r() * 255 | 0},${r() < 0.5 ? 255 : 80},.7)`; f.fillRect(0, y0 + r() * 128, w, 1 + r() * 5); } f.font = 'bold 22px Consolas'; f.fillStyle = '#ff4a3a'; f.fillText('EDWARD?', 70, y0 + 70); continue; }
    f.font = '12px Consolas,monospace';
    for (let k = 0; k < 9; k++) { f.fillStyle = r() < 0.15 ? '#ff5a4a' : '#5aff8a'; f.fillText(r() < 0.4 ? FRASI[(r() * FRASI.length) | 0].slice(0, 30) : Array.from({ length: 26 }, () => '01∆≠∞#'[(r() * 6) | 0]).join(''), 8, y0 + 16 + k * 13); }
  }
});
// la scritta sul pavimento della sala, a vernice gialla consumata
const pavimentoT = () => tela(1024, 256, (f, w, h) => {
  f.clearRect(0, 0, w, h); f.fillStyle = 'rgba(230,190,40,.75)'; f.font = 'bold 120px "Arial Black",Impact,sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText('REPARTO GIGANTI', w / 2, h / 2);
  f.globalCompositeOperation = 'destination-out'; const r = rnd(77); for (let k = 0; k < 900; k++) { f.fillStyle = `rgba(0,0,0,${r() * 0.8})`; f.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 4); }
});
const strisceT = () => { const t = tela(128, 32, (f, w, h) => { f.fillStyle = '#d0a018'; f.fillRect(0, 0, w, h); f.fillStyle = '#141414'; for (let x = -32; x < 160; x += 32) { f.beginPath(); f.moveTo(x, 32); f.lineTo(x + 16, 32); f.lineTo(x + 32, 0); f.lineTo(x + 16, 0); f.closePath(); f.fill(); } }); t.wrapS = THREE.RepeatWrapping; return t; };
// il ritratto di Edward: una sagoma, l'occhio, la cornice
const ritrattoT = () => tela(256, 320, (f, w, h) => {
  const gr = f.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a2a1a'); gr.addColorStop(1, '#120a06'); f.fillStyle = gr; f.fillRect(0, 0, w, h);
  f.fillStyle = '#0a0604'; f.beginPath(); f.ellipse(128, 130, 56, 70, 0, 0, 6.3); f.fill(); f.fillRect(50, 190, 156, 130);
  f.fillStyle = '#fff0c0'; f.beginPath(); f.ellipse(128, 125, 20, 10, 0, 0, 6.3); f.fill(); f.fillStyle = '#200a00'; f.beginPath(); f.arc(128, 125, 6, 0, 6.3); f.fill();
  f.strokeStyle = '#a08040'; f.lineWidth = 14; f.strokeRect(7, 7, w - 14, h - 14);
  f.fillStyle = 'rgba(255,240,200,.7)'; f.font = 'italic 16px Georgia'; f.textAlign = 'center'; f.fillText('Edward White · fondatore', 128, 296);
});

// le scritte e gli schermi dei robot: una tela sola, la usano anche i covi nelle case (fuori.js)
let TR0 = null;
export const teleRobot = () => TR0 || (TR0 = { scritte: scritteT(), schermo: schermoT() });

export function fabbricaEdward(o) {
  const { g, add, scatola, cilindro, MAT, colliders, YE, hi, telefono, interact, say, A, E, COLORI, aloneT, premio } = o;
  const addP = (geo, m) => add(o.pulisci(geo), m);
  const pianta = [];   // per la mappa: {m:[x0,z0,x1,z1]} muri, {b:[x,z,w,d,colore]} blocchi
  const blocco = (x, z, w, d, col, solido = true) => { pianta.push({ b: [x, z, w, d, col] }); if (solido) colliders.push({ x, z, w, d }); };
  const TR = teleRobot(), T = { scritte: TR.scritte, schermo: TR.schermo, pav: pavimentoT(), strisce: strisceT(), ritratto: ritrattoT() };
  const M = {
    scritte: new THREE.MeshBasicMaterial({ map: T.scritte, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    schermo: new THREE.MeshBasicMaterial({ map: T.schermo, toneMapped: false }),
    pav: new THREE.MeshStandardMaterial({ map: T.pav, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }),
    strisce: new THREE.MeshStandardMaterial({ map: T.strisce, roughness: 0.7, metalness: 0.2 }),
    ritratto: new THREE.MeshStandardMaterial({ map: T.ritratto, roughness: 0.8 }),
    bocca: new THREE.MeshBasicMaterial({ color: 0xff7a24, toneMapped: false }),
    lampada: new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false }),
    lucernario: new THREE.MeshBasicMaterial({ color: 0x3a4250, toneMapped: false }),
    led: new THREE.MeshBasicMaterial({ color: 0x5aff8a, toneMapped: false }),
    ledR: new THREE.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false }),
    cassa: new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.85 }),
    testa: new THREE.MeshStandardMaterial({ color: 0x5a4434, roughness: 0.5, metalness: 0.7 }),
    occhio: new THREE.MeshBasicMaterial({ color: 0xffe8a0, toneMapped: false })
  };
  T.strisce.repeat.set(4, 1);

  /* ---- i muri, il pavimento, il tetto ---- */
  MURI.forEach(([x0, z0, x1, z1, h, varchi]) => {
    const lungoX = z0 === z1, a0 = lungoX ? x0 : z0, a1 = lungoX ? x1 : z1, tagli = [a0];
    varchi.forEach(([v0, v1]) => { tagli.push(v0, v1); }); tagli.push(a1);
    for (let k = 0; k < tagli.length; k += 2) {
      const s0 = tagli[k], s1 = tagli[k + 1], L = s1 - s0; if (L < 0.05) continue;
      const cx = lungoX ? (s0 + s1) / 2 : x0, cz = lungoX ? z0 : (s0 + s1) / 2, w = lungoX ? L : 0.6, d = lungoX ? 0.6 : L;
      add(scatola(w, h, d, cx, h / 2, cz, 0, 0, 0, 1 / 6), MAT.fabbrica); colliders.push({ x: cx, z: cz, w, d });
      pianta.push({ m: lungoX ? [s0, z0, s1, z0] : [x0, s0, x0, s1] });
    }
    varchi.forEach(([v0, v1]) => {   // sopra le porte, l'architrave
      const top = h > 10 ? 12.5 : 2.6, L = v1 - v0, cx = lungoX ? (v0 + v1) / 2 : x0, cz = lungoX ? z0 : (v0 + v1) / 2;
      add(scatola(lungoX ? L : 0.6, h - top, lungoX ? 0.6 : L, cx, top + (h - top) / 2, cz, 0, 0, 0, 1 / 6), MAT.fabbrica);
      add(scatola(lungoX ? L + 0.3 : 0.8, 0.3, lungoX ? 0.8 : L + 0.3, cx, top, cz), M.strisce);
    });
  });
  // il portone: la serranda arrotolata in alto, i fari, l'insegna
  add(cilindro(0.9, 0.9, PORTONE.z1 - PORTONE.z0 + 0.6, SALA.x1 + 0.6, 13.3, (PORTONE.z0 + PORTONE.z1) / 2, 14, Math.PI / 2), MAT.ferroR);
  for (const z of [PORTONE.z0 - 0.4, PORTONE.z1 + 0.4]) add(scatola(0.5, 12.5, 0.5, SALA.x1 + 0.45, 6.25, z, 0, 0, 0, 1 / 4), M.strisce);
  addP(new THREE.PlaneGeometry(18, 8).rotateY(Math.PI / 2).translate(SALA.x1 + 0.34, 15.2, (PORTONE.z0 + PORTONE.z1) / 2), MAT.edward);
  // i pavimenti: cemento della sala, linoleum negli uffici; il tetto a shed con le strisce dei lucernari
  add(scatola(SALA.x1 - SALA.x0, 0.1, SALA.z1 - SALA.z0, (SALA.x0 + SALA.x1) / 2, 0.0, (SALA.z0 + SALA.z1) / 2, 0, 0, 0, 1 / 6), MAT.cem2);
  add(scatola(ALA.x1 - ALA.x0, 0.1, ALA.z1 - ALA.z0, (ALA.x0 + ALA.x1) / 2, 0.0, (ALA.z0 + ALA.z1) / 2, 0, 0, 0, 1 / 4), MAT.cem);
  add(scatola(SALA.x1 - SALA.x0 + 0.6, 0.5, SALA.z1 - SALA.z0 + 0.6, (SALA.x0 + SALA.x1) / 2, SALA.h + 0.25, (SALA.z0 + SALA.z1) / 2, 0, 0, 0, 1 / 6), MAT.cem2);
  add(scatola(ALA.x1 - ALA.x0 + 0.6, 0.4, ALA.z1 - ALA.z0 + 0.6, (ALA.x0 + ALA.x1) / 2, ALA.h + 0.2, (ALA.z0 + ALA.z1) / 2, 0, 0, 0, 1 / 6), MAT.cem2);
  for (let x = SALA.x0 + 4; x < SALA.x1 - 2; x += 7) {   // i denti del tetto e i lucernari (dentro: strisce di luce fredda)
    const s = new THREE.Shape(); s.moveTo(-3.5, 0); s.lineTo(-3.5, 3.4); s.lineTo(3.5, 0); s.lineTo(-3.5, 0);
    const ge = new THREE.ExtrudeGeometry(s, { depth: SALA.z1 - SALA.z0, bevelEnabled: false }); ge.translate(x, SALA.h + 0.5, SALA.z0); add(o.uvMondo(o.pulisci(ge), 1 / 6), MAT.cem2);
    addP(new THREE.PlaneGeometry(0.9, SALA.z1 - SALA.z0 - 2).rotateX(Math.PI / 2).translate(x - 2.6, SALA.h - 0.02, (SALA.z0 + SALA.z1) / 2), M.lucernario);
  }
  // le travi del tetto e i pilastri lungo i muri lunghi
  for (let x = SALA.x0 + 4; x < SALA.x1; x += 7) { add(scatola(0.5, 1.2, SALA.z1 - SALA.z0, x, SALA.h - 0.8, (SALA.z0 + SALA.z1) / 2), MAT.ferroR); for (const z of [SALA.z0 + 0.6, SALA.z1 - 0.6]) add(scatola(0.7, SALA.h, 0.7, x, SALA.h / 2, z, 0, 0, 0, 1 / 4), MAT.ferroR); }
  // la scritta sul pavimento
  addP(new THREE.PlaneGeometry(16, 4).rotateX(-Math.PI / 2).translate(-205, 0.07, -2.5), M.pav);
  // le linee gialle e nere dei percorsi
  for (const z of [-12.5, 9.5]) addP(new THREE.PlaneGeometry(SALA.x1 - SALA.x0 - 4, 0.35).rotateX(-Math.PI / 2).translate((SALA.x0 + SALA.x1) / 2 + 1, 0.06, z), M.strisce);

  /* ---- le presse: quattro, lungo il muro sud; il maglio sale piano e cade di colpo ---- */
  const presse = [];
  const magloG = new THREE.BoxGeometry(2.6, 1.4, 2.6);
  [-231, -221, -211, -201].forEach((x, i) => {
    const z = -18.5;
    add(scatola(3.8, 0.9, 3.6, x, 0.45, z, 0, 0, 0, 1 / 4), MAT.ferroR);
    for (const s of [-1, 1]) add(scatola(0.7, 10, 0.9, x + s * 1.6, 5, z, 0, 0, 0, 1 / 4), MAT.ferro);
    add(scatola(4.2, 1.8, 1.6, x, 10.6, z, 0, 0, 0, 1 / 4), MAT.ferroR);
    add(cilindro(0.5, 0.5, 2.8, x, 8.6, z, 12), MAT.ferro);
    add(scatola(2.8, 0.5, 2.8, x, 1.15, z), MAT.ferro);
    addP(new THREE.PlaneGeometry(4.6, 4.4).rotateX(-Math.PI / 2).translate(x, 0.065, z), M.strisce);
    const maglio = new THREE.Mesh(magloG, MAT.ferroR); maglio.position.set(x, YE + 6.5, z); maglio.castShadow = !!hi; maglio.raycast = () => { }; g.add(maglio);
    presse.push({ m: maglio, x, z, ph: i * 0.7, y: 6.5, giu: false });
    blocco(x, z, 4.2, 3.8, '#7a5a3a');
  });

  /* ---- il nastro: dalla fornace ovest al magazzino; porta teste di gigante e casse ---- */
  const NZ = 14.5, NX0 = -234, NX1 = -196;
  add(scatola(NX1 - NX0, 0.2, 1.5, (NX0 + NX1) / 2, 1.05, NZ), MAT.buio);
  for (const s of [-1, 1]) add(scatola(NX1 - NX0, 0.35, 0.12, (NX0 + NX1) / 2, 1.15, NZ + s * 0.78), M.strisce);
  for (let x = NX0 + 1; x < NX1; x += 3) for (const s of [-1, 1]) add(scatola(0.15, 1, 0.15, x, 0.5, NZ + s * 0.7), MAT.ferro);
  blocco((NX0 + NX1) / 2, NZ, NX1 - NX0, 1.7, '#5a4a3a');
  const NC = telefono ? 8 : 14, casseI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), M.cassa, NC);
  const testeI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.55, 12, 8), M.testa, NC), occhiI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), M.occhio, NC);
  [casseI, testeI, occhiI].forEach(m => { m.raycast = () => { }; m.frustumCulled = false; g.add(m); });
  const DUMMY = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  /* ---- le fornaci: due bocche sul muro ovest, il bagliore sul pavimento ---- */
  const fornaci = [];
  const bagliore = new THREE.MeshBasicMaterial({ map: aloneT, color: 0xff6a20, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  [-13, 8].forEach(z => {
    const x = SALA.x0 + 2.6;
    add(scatola(4.4, 9, 6, x, 4.5, z, 0, 0, 0, 1 / 4), MAT.blocco);
    add(scatola(4.8, 0.8, 6.4, x, 9.2, z), MAT.buio);
    add(cilindro(1.1, 1.4, 12, x - 0.8, 15, z, 12), MAT.cem);   // la canna fumaria fuori dal tetto
    const bocca = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2).rotateY(Math.PI / 2), M.bocca); bocca.position.set(SALA.x0 + 4.82, YE + 1.9, z); bocca.raycast = () => { }; g.add(bocca);
    const pav = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), bagliore); pav.position.set(SALA.x0 + 7.5, YE + 0.08, z); pav.raycast = () => { }; g.add(pav);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xff7a2a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.set(6, 5, 1); sp.position.set(SALA.x0 + 5.4, YE + 2, z); g.add(sp);
    fornaci.push({ x: SALA.x0 + 5, z, bocca, sp });
    blocco(x, z, 4.6, 6.2, '#a04a1a');
  });
  { const l = new THREE.PointLight(0xff6a24, telefono ? 26 : 40, 26, 1.6); l.position.set(SALA.x0 + 7, YE + 3, -2.5); g.add(l); }
  // la culla del gigante: due torri d'impalcatura e le catene, dietro dove dorme
  for (const s of [-1, 1]) {
    const z = PB.z + s * 4.2;
    for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) add(scatola(0.18, 15, 0.18, PB.x - 3.2 + dx, 7.5, z + dz), MAT.ferroR);
    for (let y = 2; y < 15; y += 3) add(scatola(1.8, 0.14, 1.8, PB.x - 3.2, y, z), MAT.ferro);
    blocco(PB.x - 3.2, z, 1.8, 1.8, '#6a6a6a');
  }
  for (let k = 0; k < 4; k++) add(cilindro(0.05, 0.05, 6, PB.x - 2 + k * 0.4, 12, PB.z + (k % 2 ? 1 : -1) * 2.4, 4), MAT.buio);

  /* ---- il carroponte: le vie di corsa, il ponte, il braccio di gigante appeso ---- */
  for (const z of [SALA.z0 + 1.2, SALA.z1 - 1.2]) add(scatola(SALA.x1 - SALA.x0 - 1, 0.8, 0.6, (SALA.x0 + SALA.x1) / 2, 14, z), M.strisce);
  const ponte = new THREE.Group(); ponte.position.set(-206, YE, 0); g.add(ponte);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, SALA.z1 - SALA.z0 - 2), MAT.ferroR); b.position.set(0, 14.6, (SALA.z0 + SALA.z1) / 2); ponte.add(b);
    const cv = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 4), MAT.buio); cv.position.set(0, 11, 4); ponte.add(cv);
    const br = new THREE.Group(); br.position.set(0, 7.5, 4); ponte.add(br);   // il braccio: omero, gomito, la mano aperta
    const om = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 3.4, 10), M.testa); om.position.y = 0.2; br.add(om);
    const go = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), MAT.ferro); go.position.y = -1.6; br.add(go);
    const av = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 3, 10), M.testa); av.position.set(0, -3, 0.5); av.rotation.x = 0.35; br.add(av);
    const ma = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.5), MAT.ferroR); ma.position.set(0, -4.6, 1.0); br.add(ma);
    ponte.traverse(m => { m.raycast = () => { }; }); ponte.userData.br = br; }

  /* ---- le passerelle in alto, lungo i muri lunghi, con le scale (si vedono dal basso) ---- */
  for (const z of [SALA.z0 + 1.4, SALA.z1 - 2.4]) {
    add(scatola(SALA.x1 - SALA.x0 - 3, 0.15, 1.6, (SALA.x0 + SALA.x1) / 2 + 1, 7, z), MAT.ferro);
    for (let x = SALA.x0 + 2; x < SALA.x1 - 1; x += 2.5) add(scatola(0.06, 1.1, 0.06, x, 7.6, z + 0.75), MAT.ferro);
    add(scatola(SALA.x1 - SALA.x0 - 3, 0.06, 0.06, (SALA.x0 + SALA.x1) / 2 + 1, 8.1, z + 0.75), MAT.ferro);
  }
  // le lampade appese: file di plafoniere industriali
  const lampade = [];
  for (let x = SALA.x0 + 7.5; x < SALA.x1 - 2; x += 7) for (const z of [-11, 6]) {
    add(cilindro(0.02, 0.02, 4, x, 14, z, 4), MAT.buio); add(cilindro(0.2, 0.9, 0.5, x, 11.8, z, 12), MAT.ferro);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xfff0c8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.setScalar(2.6); s.position.set(x, YE + 11.4, z); g.add(s); lampade.push(s);
    const pz = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: aloneT, color: 0xffe0b0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); pz.position.set(x, YE + 0.075, z); g.add(pz);
  }
  if (!telefono) { const l = new THREE.PointLight(0xd8e0ff, 22, 34, 1.4); l.position.set(-206, YE + 11, -2); g.add(l); }

  /* ---- l'ala nord: gli uffici, l'ufficio di Edward, il covo, il magazzino ---- */
  // l'open space: scrivanie a isole, gli schermi accesi, i cavi, le lattine
  const schermi = [];
  const scrivania = (x, z, ry, grande) => {
    const w = grande ? 3 : 1.8, d = grande ? 1.4 : 0.9;
    add(scatola(w, 0.06, d, x, 0.76, z, ry), MAT.legno);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(scatola(0.06, 0.74, 0.06, x + Math.cos(ry) * sx * (w / 2 - 0.08) + Math.sin(ry) * sz * (d / 2 - 0.08), 0.37, z - Math.sin(ry) * sx * (w / 2 - 0.08) + Math.cos(ry) * sz * (d / 2 - 0.08)), MAT.ferro);
    const n = grande ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const off = (k - (n - 1) / 2) * 0.62, px = x + Math.cos(ry) * off - Math.sin(ry) * (d * 0.25), pz = z - Math.sin(ry) * off - Math.cos(ry) * (d * 0.25);
      add(scatola(0.56, 0.4, 0.06, px, 1.1, pz, ry), MAT.buio);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34), M.schermo.clone()); sc.material.map = T.schermo.clone(); sc.material.map.repeat.set(1, 0.25); sc.material.map.offset.set(0, ((schermi.length * 7) % 4) * 0.25); sc.material.map.needsUpdate = true;
      sc.position.set(px + Math.sin(ry) * 0.035, YE + 1.1, pz + Math.cos(ry) * 0.035); sc.rotation.y = ry; sc.raycast = () => { }; g.add(sc); schermi.push(sc);
    }
    for (let k = 0; k < 3; k++) add(cilindro(0.035, 0.035, 0.12, x + (Math.random() - 0.5) * w * 0.8, 0.85, z + (Math.random() - 0.5) * d * 0.6, 6), k ? MAT.rug : MAT.ferroR);   // le lattine
    blocco(x, z, Math.abs(Math.cos(ry)) > 0.5 ? w : d, Math.abs(Math.cos(ry)) > 0.5 ? d : w, '#5a3a2a');
  };
  [[-234, 22.6], [-229, 22.6], [-221, 22.6], [-234, 26.4], [-229, 26.4], [-221, 26.4]].forEach(([x, z], i) => scrivania(x, z, i < 3 ? Math.PI : 0, false));
  // i cavi per terra, a fasci
  for (let k = 0; k < 10; k++) { const x = -237 + Math.random() * 20, z = 20.6 + Math.random() * 8; add(scatola(4 + Math.random() * 6, 0.05, 0.08, x, 0.04, z, Math.random() * 3), MAT.buio); }
  // le scritte dei robot sui muri degli uffici e del covo
  const scritta = (w, h, x, y, z, ry) => addP(new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y, z), M.scritte);
  scritta(21, 5.4, -227, 3.3, ALA.z0 + 0.32, 0);
  scritta(8.4, 5.4, -221.5, 3.3, ALA.z1 - 0.32, Math.PI);
  scritta(8.4, 5.4, -216.32, 3.3, 33.5, -Math.PI / 2);
  scritta(8.4, 5.4, -226.68, 3.3, 33.5, Math.PI / 2);
  scritta(26, 9, SALA.x0 + 0.32, 9, -2.5, Math.PI / 2);   // sulla sala, sopra le fornaci: il nome ripetuto
  // l'ufficio di Edward: la scrivania grande, il ritratto, la poltrona, la cassaforte
  scrivania(-232.5, 33.2, 0, true);
  add(scatola(0.8, 1.3, 0.8, -232.5, 0.65, 35, 0), MAT.legno);
  addP(new THREE.PlaneGeometry(1.6, 2).translate(-232.5, 2.6, ALA.z1 - 0.32).rotateY(0), M.ritratto);
  const cassaforte = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 0.9), MAT.ferro); cassaforte.position.set(ALA.x0 + 0.9, YE + 0.6, 36.6); g.add(cassaforte);
  const sport = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12).rotateZ(Math.PI / 2), MAT.ferroR); sport.position.set(ALA.x0 + 1.42, YE + 0.7, 36.6); sport.raycast = () => { }; g.add(sport);
  blocco(ALA.x0 + 0.9, 36.6, 1, 0.9, '#8a8a8a');
  let aperta = false;
  interact.push({ mesh: cassaforte, label: 'la cassaforte di Edward', view: null, action: () => {
    if (aperta) { say('vuota. dentro c\'era solo un biglietto: «il gigante dorme finché la fornace è accesa»'); return; }
    aperta = true; sport.rotation.x = 1.2; A.suono('carrello', 0.7); premio(ALA.x0 + 2.2, 36, 15); say('la cassaforte di Edward: quindici teste di margherita e un biglietto. «il gigante dorme finché la fornace è accesa»');
  } });
  // il covo dei robot: gli armadi dei server coi led, il trono di monitor
  const leds = [];
  for (let k = 0; k < 4; k++) {
    const x = -225.6 + k * 2.4, z = 37;
    add(scatola(1.2, 2.2, 0.9, x, 1.1, z, 0, 0, 0, 1 / 2), MAT.buio);
    blocco(x, z, 1.2, 0.9, '#2a3a2a');
    for (let q = 0; q < 6; q++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.06), Math.random() < 0.3 ? M.ledR : M.led); l.position.set(x - 0.4 + (q % 3) * 0.2, YE + 0.6 + Math.floor(q / 3) * 0.7 + Math.random() * 0.3, z - 0.46); l.rotation.y = Math.PI; l.raycast = () => { }; g.add(l); leds.push(l); }
  }
  // il trono: una pila di monitor accesi in mezzo alla stanza
  for (let k = 0; k < 7; k++) {
    const x = -221.5 + (k % 3 - 1) * 0.62, y = 0.3 + Math.floor(k / 3) * 0.44, z = 31.8;
    add(scatola(0.56, 0.42, 0.42, x, y, z), MAT.buio);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.34), M.schermo.clone()); sc.material.map = T.schermo.clone(); sc.material.map.repeat.set(1, 0.25); sc.material.map.offset.set(0, (k % 4) * 0.25); sc.material.map.needsUpdate = true;
    sc.position.set(x, YE + y, z - 0.215); sc.rotation.y = Math.PI; sc.raycast = () => { }; g.add(sc); schermi.push(sc);
  }
  blocco(-221.5, 31.8, 2, 0.6, '#2a3a2a');
  // il magazzino: due scaffalature lunghe, i bancali, il muletto
  for (const z of [24.6, 33.4]) {
    const x0 = -213.5, x1 = -195;
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 6) for (const dz of [-0.55, 0.55]) add(scatola(0.1, 5.2, 0.1, x, 2.6, z + dz), M.strisce);
    for (const y of [0.15, 1.7, 3.3, 4.9]) add(scatola(x1 - x0 + 0.2, 0.1, 1.2, (x0 + x1) / 2, y, z), MAT.ferroR);
    for (let k = 0; k < 18; k++) { const y = [0.2, 1.75, 3.35][k % 3], x = x0 + 0.8 + ((k * 7) % 17); add(scatola(0.9 + (k % 2) * 0.3, 0.7 + (k % 3) * 0.2, 0.9, x, y + 0.42, z, (k % 4) * 0.1), MAT.legno); }
    blocco((x0 + x1) / 2, z, x1 - x0 + 0.3, 1.3, '#6a5a3a');
  }
  add(scatola(1.2, 1.4, 2.2, -199, 0.9, 29.5, 0, 0, 0, 1 / 2), M.strisce); add(scatola(0.1, 3, 1.2, -199, 1.5, 28.1), MAT.ferro);   // il muletto
  blocco(-199, 29.3, 1.3, 2.6, '#c8a018');

  /* ---- le luci dell'ala: neon al soffitto (pannelli accesi) e la loro pozza sul pavimento; nel covo verdi ---- */
  const neonM = new THREE.MeshBasicMaterial({ color: 0xe8f0ff, toneMapped: false }), neonV = new THREE.MeshBasicMaterial({ color: 0x7aff9a, toneMapped: false });
  const pozzaM = new THREE.MeshBasicMaterial({ map: aloneT, color: 0xd8e0ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pozzaV = new THREE.MeshBasicMaterial({ map: aloneT, color: 0x5aff7a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const neonAla = [];
  [[-234, 24.5], [-227, 24.5], [-220, 24.5], [-232.5, 33.5], [-221.5, 33.5, 1], [-210, 22.4], [-210, 29.5], [-201, 29.5], [-201, 36.6]].forEach(([x, z, verde]) => {
    addP(new THREE.PlaneGeometry(1.4, 0.4).rotateX(Math.PI / 2).translate(x, ALA.h - 0.03, z), verde ? neonV : neonM);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), verde ? pozzaV : pozzaM); p.position.set(x, YE + 0.07, z); p.raycast = () => { }; g.add(p); neonAla.push(p);
  });
  if (hi) { const l = new THREE.PointLight(0x7aff9a, 10, 12, 1.6); l.position.set(-221.5, YE + 3, 33); g.add(l); const l2 = new THREE.PointLight(0xd8e0ff, 10, 16, 1.6); l2.position.set(-227, YE + 5, 24.5); g.add(l2); }

  /* ======================= LA RIFINITURA: come una fabbrica vera, usata, abbandonata a meta' =======================
     La luce che entra dai lucernari a lame (con la polvere che ci galleggia dentro), lo sporco alla base dei muri,
     le macchie d'olio, i tubi coi giunti e le valvole, i cavi che pendono dalle travi, le catene coi ganci, i cartelli,
     i bidoni, i pezzi di gigante scartati per terra. Tutto fuso nel cantiere (add): poche chiamate di disegno. */
  const rnd2 = rnd(5151);
  const raggioT = tela(64, 256, (f, w, h) => { const gr = f.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,250,235,.9)'); gr.addColorStop(0.55, 'rgba(255,240,215,.35)'); gr.addColorStop(1, 'rgba(255,230,200,0)'); f.fillStyle = gr; f.fillRect(0, 0, w, h); const g2 = f.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.25, 'rgba(0,0,0,0)'); g2.addColorStop(0.75, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); f.globalCompositeOperation = 'destination-out'; f.fillStyle = g2; f.fillRect(0, 0, w, h); });
  const raggioM = new THREE.MeshBasicMaterial({ map: raggioT, color: 0xbfd0ff, transparent: true, opacity: telefono ? 0.1 : 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (let x = SALA.x0 + 4; x < SALA.x1 - 2; x += 7) for (let z = SALA.z0 + 3; z < SALA.z1 - 2; z += 5.5) {
    // la lama di luce: dal lucernario giu' in diagonale (il sole basso), due piani incrociati
    for (const a of [0, Math.PI / 2]) addP(new THREE.PlaneGeometry(1.6, 17).rotateY(a).rotateZ(0.32).translate(x - 2.6 + 2.7, SALA.h / 2 - 0.4, z + (rnd2() - 0.5)), raggioM);
  }
  // la polvere che galleggia nella luce
  const NP = telefono ? 160 : 420, pp = new Float32Array(NP * 3);
  for (let i = 0; i < NP; i++) { pp[i * 3] = SALA.x0 + 2 + rnd2() * (SALA.x1 - SALA.x0 - 4); pp[i * 3 + 1] = YE + 0.5 + rnd2() * 14; pp[i * 3 + 2] = SALA.z0 + 2 + rnd2() * (SALA.z1 - SALA.z0 - 4); }
  const polvG = new THREE.BufferGeometry(); polvG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const polvere = new THREE.Points(polvG, new THREE.PointsMaterial({ color: 0xfff0d8, size: 0.06, map: aloneT, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  polvere.raycast = () => { }; polvere.frustumCulled = false; g.add(polvere);
  // lo sporco alla base dei muri: una fascia scura che sale a chiazze (anche dentro l'ala)
  const sporcoT = tela(256, 64, (f, w, h) => { const r = rnd(5152); const gr = f.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(12,8,4,.85)'); gr.addColorStop(0.5, 'rgba(20,14,8,.35)'); gr.addColorStop(1, 'rgba(20,14,8,0)'); f.fillStyle = gr; f.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { f.fillStyle = `rgba(10,6,2,${0.1 + r() * 0.3})`; const x = r() * w; f.fillRect(x, h * (0.2 + r() * 0.5), 1 + r() * 3, h); } });
  sporcoT.wrapS = THREE.RepeatWrapping;
  const sporcoM = new THREE.MeshBasicMaterial({ map: sporcoT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  MURI.forEach(([x0, z0, x1, z1, h]) => {
    const lungoX = z0 === z1, L = lungoX ? x1 - x0 : z1 - z0, hh = h > 10 ? 2.6 : 1.2;
    for (const s of [-1, 1]) {   // tutte e due le facce del muro
      const ge = new THREE.PlaneGeometry(L, hh); const uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 6);
      if (lungoX) ge.rotateY(s > 0 ? 0 : Math.PI).translate((x0 + x1) / 2, hh / 2 + 0.06, z0 + s * 0.31); else ge.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).translate(x0 + s * 0.31, hh / 2 + 0.06, (z0 + z1) / 2);
      addP(ge, sporcoM);
    }
  });
  // le macchie d'olio per terra, lucide
  const oliT = tela(256, 256, (f, w, h) => { const r = rnd(5153); for (let k = 0; k < 7; k++) { const x = 40 + r() * 176, y = 40 + r() * 176, rr = 14 + r() * 44, gr = f.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(6,4,2,.95)'); gr.addColorStop(0.7, 'rgba(10,6,2,.7)'); gr.addColorStop(1, 'rgba(10,6,2,0)'); f.fillStyle = gr; f.beginPath(); f.ellipse(x, y, rr, rr * (0.5 + r() * 0.5), r() * 3, 0, 7); f.fill(); } });
  const olioM = new THREE.MeshStandardMaterial({ map: oliT, transparent: true, roughness: 0.08, metalness: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  for (let k = 0; k < 18; k++) { const s = 2 + rnd2() * 4; addP(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).rotateY(rnd2() * 6).translate(SALA.x0 + 6 + rnd2() * 38, 0.072 + k * 0.0004, SALA.z0 + 3 + rnd2() * 38), olioM); }
  // i tubi lungo il muro sud e il muro ovest: tre in fila, coi giunti ogni tre metri, le calate con la valvola rossa
  const tuboM = MAT.ferroR, giuntoM = MAT.ferro, valvolaM = new THREE.MeshStandardMaterial({ color: 0xa01810, roughness: 0.5, metalness: 0.3 });
  [[9.6, 0.22], [10.2, 0.16], [10.7, 0.12]].forEach(([y, r0], i) => {
    const z = SALA.z0 + 0.6 + i * 0.05 + r0;
    add(cilindro(r0, r0, SALA.x1 - SALA.x0 - 1.4, (SALA.x0 + SALA.x1) / 2, y, z, 10, 0, 0, Math.PI / 2), tuboM);
    for (let x = SALA.x0 + 2; x < SALA.x1 - 1; x += 3) add(cilindro(r0 + 0.05, r0 + 0.05, 0.16, x, y, z, 10, 0, 0, Math.PI / 2), giuntoM);
    const xw = SALA.x0 + 0.6 + i * 0.05 + r0;
    add(cilindro(r0, r0, SALA.z1 - SALA.z0 - 1.4, xw, y + 1.4, (SALA.z0 + SALA.z1) / 2, 10, Math.PI / 2), tuboM);
    for (let zz = SALA.z0 + 2; zz < SALA.z1 - 1; zz += 3) add(cilindro(r0 + 0.05, r0 + 0.05, 0.16, xw, y + 1.4, zz, 10, Math.PI / 2), giuntoM);
  });
  for (const x of [-226, -216, -206, -196.5]) {   // le calate: il tubo scende, la valvola a volantino, il manometro
    const z = SALA.z0 + 0.85; add(cilindro(0.12, 0.12, 8.2, x, 5.5, z, 8), tuboM); add(cilindro(0.17, 0.17, 0.14, x, 1.6, z, 8), giuntoM);
    addP(new THREE.TorusGeometry(0.32, 0.04, 6, 16).translate(x, 1.9, z + 0.3), valvolaM); addP(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 4).rotateX(Math.PI / 2).translate(x, 1.9, z + 0.15), giuntoM);
    addP(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 12).rotateX(Math.PI / 2).translate(x + 0.3, 2.6, z + 0.16), MAT.buio);
  }
  // i cavi che pendono fra le travi: catenarie
  const cavoM = MAT.buio;
  for (let k = 0; k < (telefono ? 8 : 16); k++) {
    const x0 = SALA.x0 + 4 + Math.floor(rnd2() * 5) * 7, z0 = SALA.z0 + 2 + rnd2() * 40, x1 = x0 + 7, z1 = z0 + (rnd2() - 0.5) * 6, giu = 1.5 + rnd2() * 3.5;
    const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, SALA.h - 1.4, z0), new THREE.Vector3((x0 + x1) / 2, SALA.h - 1.4 - giu * 2, (z0 + z1) / 2), new THREE.Vector3(x1, SALA.h - 1.4, z1));
    addP(new THREE.TubeGeometry(c, 14, 0.03 + rnd2() * 0.03, 4, false), cavoM);
  }
  // le catene coi ganci, appese alle vie di corsa del carroponte
  for (let k = 0; k < 6; k++) {
    const x = SALA.x0 + 6 + k * 6.5 + rnd2() * 2, z = k % 2 ? SALA.z1 - 1.2 : SALA.z0 + 1.2, L = 3 + rnd2() * 6;
    for (let q = 0; q < L / 0.18; q++) addP(new THREE.TorusGeometry(0.07, 0.02, 4, 8).rotateY(q % 2 ? Math.PI / 2 : 0).translate(x, 13.6 - q * 0.18, z), giuntoM);
    addP(new THREE.TorusGeometry(0.22, 0.06, 6, 12, Math.PI * 1.4).rotateZ(-0.6).translate(x, 13.4 - L - 0.2, z), MAT.ferroR);
  }
  // i cartelli: quattro su una tela sola
  const cartT = tela(512, 256, (f, w, h) => {
    const C = [['PERICOLO', 'GIGANTI CHE SOGNANO', '#e8c010', '#111'], ['VIETATO', 'SVEGLIARE IL GIGANTE', '#c81810', '#fff'], ['ATTENZIONE', 'LA PRESSA NON PERDONA', '#e8c010', '#111'], ['REPARTO 9', 'TESTE NON CONFORMI', '#2a5aa8', '#fff']];
    C.forEach(([a, b, fondo, ink], i) => { const x = (i % 2) * 256, y = Math.floor(i / 2) * 128; f.fillStyle = fondo; f.fillRect(x + 6, y + 6, 244, 116); f.strokeStyle = ink; f.lineWidth = 5; f.strokeRect(x + 14, y + 14, 228, 100); f.fillStyle = ink; f.textAlign = 'center'; f.font = 'bold 36px "Arial Black",Impact,sans-serif'; f.fillText(a, x + 128, y + 58); f.font = 'bold 17px Arial,sans-serif'; f.fillText(b, x + 128, y + 92); const r = rnd(5160 + i); f.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 60; k++) { f.fillStyle = `rgba(0,0,0,${r() * 0.6})`; f.fillRect(x + r() * 256, y + r() * 128, 2 + r() * 10, 1 + r() * 4); } f.globalCompositeOperation = 'source-over'; f.fillStyle = 'rgba(80,40,10,.25)'; f.fillRect(x + 6, y + 100 + r() * 10, 244, 22); });
  });
  const cartM = [0, 1, 2, 3].map(i => { const t = cartT.clone(); t.repeat.set(0.5, 0.5); t.offset.set((i % 2) * 0.5, i < 2 ? 0.5 : 0); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 }); });
  [[0, -218, 4.2, SALA.z0 + 0.32, 0], [1, PB.x - 6, 4.2, SALA.z1 - 0.32, Math.PI], [2, -206, 4.2, SALA.z0 + 0.32, 0], [3, -230, 4.2, SALA.z1 - 0.32, Math.PI], [1, SALA.x1 - 0.32, 4.2, 9, -Math.PI / 2], [0, SALA.x1 - 0.32, 4.2, -14, -Math.PI / 2]].forEach(([i, x, y, z, ry]) => addP(new THREE.PlaneGeometry(2, 1).rotateY(ry).translate(x, y, z), cartM[i]));
  // i bidoni, a gruppi negli angoli; i bancali con le casse
  const bidoneM = [MAT.rug, valvolaM, new THREE.MeshStandardMaterial({ color: 0x2a4a6a, roughness: 0.6, metalness: 0.3 })];
  [[SALA.x1 - 2.2, SALA.z0 + 2.4], [SALA.x1 - 2.2, SALA.z1 - 3.4], [SALA.x0 + 7.5, SALA.z0 + 2.2], [-214, SALA.z1 - 3.4]].forEach(([cx, cz], gI) => {
    for (let k = 0; k < 6; k++) { const x = cx + (k % 3 - 1) * 0.66, z = cz + (Math.floor(k / 3) - 0.5) * 0.66; if (k === 5 && gI % 2) { addP(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12).rotateZ(Math.PI / 2).translate(x + 0.3, 0.32, z + 0.5), bidoneM[k % 3]); continue; } add(cilindro(0.3, 0.3, 0.9, x, 0.45, z, 12), bidoneM[(k + gI) % 3]); add(cilindro(0.31, 0.31, 0.04, x, 0.6, z, 12), MAT.buio); }
    blocco(cx, cz, 2.1, 1.5, '#5a4a3a');
  });
  // i pezzi di gigante scartati: una testa rovesciata con l'occhio spento, una mano aperta, un piede
  { const hx = -199, hz = -11; addP(new THREE.SphereGeometry(1.4, 16, 12).scale(1, 0.9, 1).translate(hx, 1.1, hz), M.testa); addP(new THREE.CircleGeometry(0.38, 14).rotateY(Math.PI / 2).rotateZ(0.5).translate(hx + 1.33, 1.5, hz + 0.1), MAT.buio); addP(new THREE.TorusGeometry(1.1, 0.12, 6, 20).rotateX(Math.PI / 2).translate(hx, 0.5, hz), MAT.ferroR); blocco(hx, hz, 2.8, 2.8, '#5a4434');
    const mx = -229, mz = 11.6; add(scatola(2.2, 0.7, 1.8, mx, 0.35, mz, 0.4), M.testa); for (let k = 0; k < 4; k++) addP(new THREE.CylinderGeometry(0.2, 0.18, 1.6, 8).rotateZ(Math.PI / 2 - 0.2 + k * 0.05).translate(mx + 1.8, 0.35 + (k % 2) * 0.1, mz - 0.6 + k * 0.4), M.testa); blocco(mx + 0.6, mz, 3.6, 2, '#5a4434');
    add(scatola(1.4, 1.2, 2.6, -200, 0.6, 5.5, -0.3), M.testa); add(cilindro(0.55, 0.6, 1.6, -200.2, 1.9, 4.8, 10), MAT.ferroR); blocco(-200, 5.3, 1.8, 2.8, '#5a4434'); }
  // i paletti gialli e neri davanti alle presse
  for (const x of [-231, -221, -211, -201]) for (const s of [-1, 1]) add(cilindro(0.09, 0.09, 1.1, x + s * 2.3, 0.55, -15.6, 8), M.strisce);

  /* ---- la facciata, da fuori: la ruggine che cola, i fari sul portone, le ventole, la scala di ferro, i tubi, la banchina ---- */
  {
    const X = SALA.x1 + 0.31;   // la faccia esterna del muro est
    const colaT = tela(512, 256, (f, w, h) => { const r = rnd(5170); for (let k = 0; k < 70; k++) { const x = r() * w, y0 = r() * h * 0.4, L = 30 + r() * 200, wd = 1 + r() * 5, gr = f.createLinearGradient(0, y0, 0, y0 + L); gr.addColorStop(0, `rgba(${90 + r() * 50 | 0},${36 + r() * 20 | 0},10,${0.3 + r() * 0.4})`); gr.addColorStop(1, 'rgba(70,30,10,0)'); f.fillStyle = gr; f.fillRect(x, y0, wd, L); } const g2 = f.createLinearGradient(0, h, 0, h * 0.6); g2.addColorStop(0, 'rgba(14,10,6,.8)'); g2.addColorStop(1, 'rgba(14,10,6,0)'); f.fillStyle = g2; f.fillRect(0, h * 0.6, w, h * 0.4); });
    const colaM = new THREE.MeshBasicMaterial({ map: colaT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [z0, z1, h] of [[SALA.z0, PORTONE.z0 - 0.7, SALA.h], [PORTONE.z1 + 0.7, SALA.z1, SALA.h], [ALA.z0, ALA.z1, ALA.h]]) addP(new THREE.PlaneGeometry(z1 - z0, h - 0.4).rotateY(Math.PI / 2).translate(X + 0.01, (h - 0.4) / 2, (z0 + z1) / 2), colaM);
    // i fari sopra il portone: la scatola, il vetro acceso, il cono di luce e la pozza per terra
    const fascioT = tela(64, 128, (f, w, h) => { const gr = f.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,210,.8)'); gr.addColorStop(1, 'rgba(255,230,190,0)'); f.fillStyle = gr; f.beginPath(); f.moveTo(w * 0.42, 0); f.lineTo(w * 0.58, 0); f.lineTo(w, h); f.lineTo(0, h); f.fill(); });
    const fascioM = new THREE.MeshBasicMaterial({ map: fascioT, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const pozzaF = new THREE.MeshBasicMaterial({ map: aloneT, color: 0xffe0b0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    for (const z of [PORTONE.z0 - 1.6, PORTONE.z1 + 1.6]) {
      add(scatola(0.7, 0.5, 0.9, X + 0.5, 12.6, z, 0, 0, 0.5), MAT.buio); addP(new THREE.PlaneGeometry(0.7, 0.4).rotateX(Math.PI / 2 + 0.5).rotateY(Math.PI / 2).translate(X + 0.8, 12.35, z), M.lampada);
      for (const a of [0, Math.PI / 2]) addP(new THREE.PlaneGeometry(6, 12.4).rotateY(a).rotateZ(0.45).translate(X + 3.2, 6.3, z), fascioM);
      addP(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(X + 5.6, 0.09, z), pozzaF);
    }
    // le ventole alte, coi raggi
    for (const z of [-18, -12, 12]) { addP(new THREE.CylinderGeometry(1.2, 1.2, 0.4, 20).rotateZ(Math.PI / 2).translate(X + 0.2, 14.5, z), MAT.ferroR); addP(new THREE.CircleGeometry(1.05, 20).rotateY(Math.PI / 2).translate(X + 0.41, 14.5, z), MAT.buio); for (let k = 0; k < 4; k++) addP(new THREE.BoxGeometry(0.06, 2.0, 0.22).rotateX(k * Math.PI / 4 + 0.3).translate(X + 0.44, 14.5, z), MAT.ferro); }
    // la scala di ferro: due rampe fino alla porticina della passerella
    const zS = 12.5;
    for (let k = 0; k < 14; k++) add(scatola(1.1, 0.06, 0.32, X + 0.75, 0.25 + k * 0.25, zS - 3.6 + k * 0.28), MAT.ferro);
    add(scatola(1.3, 0.12, 1.6, X + 0.75, 3.65, zS + 0.9), MAT.ferro);
    for (let k = 0; k < 14; k++) add(scatola(1.1, 0.06, 0.32, X + 0.75, 3.9 + k * 0.25, zS + 0.6 - k * 0.28 + 0.3), MAT.ferro);
    add(scatola(1.3, 0.12, 1.6, X + 0.75, 7.4, zS - 3.6), MAT.ferro);
    add(scatola(0.05, 1, 4.6, X + 1.3, 2.4, zS - 1.6, 0, 0.56), MAT.ferroR); add(scatola(0.05, 1, 4.6, X + 1.3, 6.1, zS - 1.2, 0, -0.56), MAT.ferroR);
    for (const z of [zS - 3.9, zS + 1.6]) add(scatola(0.08, 7.5, 0.08, X + 1.32, 3.75, z), MAT.ferro);
    addP(new THREE.PlaneGeometry(1.1, 2.1).rotateY(Math.PI / 2).translate(X + 0.02, 8.5, zS - 3.6), MAT.buio);   // la porticina
    blocco(X + 0.75, zS - 1.2, 1.4, 6, '#6a6a6a');
    // i tubi che escono dal muro e scendono a terra, con la flangia
    for (const [z, r0] of [[-20.5, 0.35], [-19.6, 0.25], [-21.4, 0.2]]) { add(cilindro(r0, r0, 1.6, X + 0.8, 9, z, 10, 0, 0, Math.PI / 2), MAT.rug); add(cilindro(r0, r0, 9, X + 1.6, 4.5, z, 10), MAT.rug); add(cilindro(r0 + 0.08, r0 + 0.08, 0.2, X + 1.6, 0.5, z, 10), MAT.ferro); }
    blocco(X + 1.6, -20.5, 1, 2.4, '#6a4a3a');
    // la banchina di carico, a sud del portone: il bordo con le strisce, la serranda piccola abbassata, i paraurti di gomma
    add(scatola(3, 1.2, 7, X + 1.5, 0.6, -13.5, 0, 0, 0, 1 / 4), MAT.cem2); add(scatola(0.12, 0.2, 7, X + 3, 1.1, -13.5), M.strisce);
    addP(new THREE.PlaneGeometry(4.5, 3.4).rotateY(Math.PI / 2).translate(X + 0.03, 2.9, -13.5), MAT.ferroR);
    for (const z of [-16.2, -10.8]) add(scatola(0.25, 0.5, 0.5, X + 3.1, 0.7, z), MAT.buio);
    blocco(X + 1.5, -13.5, 3, 7, '#6a6a6a');
  }

  /* ---- il movimento: solo quando sei vicino ---- */
  let fase = 0, ledT = 0;
  function update(t, dt, cam) {
    if (cam.x > -160 || cam.z < -40 || cam.z > 50) return;
    const dentroSala = cam.x < SALA.x1 + 2;
    // le presse: 3 s di ciclo; sale in 2.2, cade in 0.15, resta giu' un attimo
    presse.forEach(p => {
      const c = ((t + p.ph) % 3) / 3, y = c < 0.73 ? 1.95 + (c / 0.73) * 4.8 : c < 0.78 ? 6.75 - ((c - 0.73) / 0.05) * 4.8 : 1.95;
      p.m.position.y = YE + y;
      const giu = c >= 0.78;
      if (giu && !p.giu) {
        const d = Math.hypot(cam.x - p.x, cam.z - p.z);
        if (d < 40) { A.suono('tonfo', Math.max(0.12, 0.7 - d / 50)); if (E && dentroSala) E.emetti(new THREE.Vector3(p.x, YE + 1.3, p.z), new THREE.Vector3(0, 0.4, 0), telefono ? 4 : 9, 1.4, COLORI.SCINTILLA, 1.2); }
      }
      p.giu = giu;
    });
    // il nastro: le casse e le teste scorrono verso est
    fase += dt * 0.9; const L = NX1 - NX0 - 1.4;
    for (let k = 0; k < NC; k++) {
      const x = NX0 + 0.7 + ((k / NC) * L + fase) % L, testa = k % 3 === 0;
      DUMMY.position.set(x, YE + (testa ? 1.72 : 1.5), NZ); DUMMY.rotation.set(0, k * 1.3, 0); DUMMY.scale.setScalar(1); DUMMY.updateMatrix();
      if (testa) { testeI.setMatrixAt(k, DUMMY.matrix); casseI.setMatrixAt(k, ZERO); DUMMY.position.x += 0.5; DUMMY.position.y += 0.05; DUMMY.updateMatrix(); occhiI.setMatrixAt(k, DUMMY.matrix); }
      else { casseI.setMatrixAt(k, DUMMY.matrix); testeI.setMatrixAt(k, ZERO); occhiI.setMatrixAt(k, ZERO); }
    }
    casseI.instanceMatrix.needsUpdate = testeI.instanceMatrix.needsUpdate = occhiI.instanceMatrix.needsUpdate = true;
    // le fornaci respirano
    fornaci.forEach((f, i) => { const k = 0.75 + 0.25 * Math.sin(t * 3.1 + i * 2) + (Math.random() < 0.05 ? 0.2 : 0); f.sp.material.opacity = 0.45 * k; f.bocca.material.color.setRGB(1, 0.42 * k + 0.05, 0.1 * k); if (E && dentroSala && Math.random() < dt * (telefono ? 1.5 : 4)) E.emetti(new THREE.Vector3(f.x + 0.5, YE + 2.6, f.z), new THREE.Vector3(0.6, 1, 0), 2, 1.2, COLORI.SCINTILLA, 0.8); });
    polvere.position.set(Math.sin(t * 0.07) * 0.6, Math.sin(t * 0.11) * 0.4, Math.cos(t * 0.05) * 0.6);   // la polvere galleggia
    // il carroponte va avanti e indietro, il braccio dondola
    ponte.position.x = -212 + Math.sin(t * 0.08) * 12; ponte.userData.br.rotation.z = Math.sin(t * 0.7) * 0.05; ponte.userData.br.rotation.x = Math.sin(t * 0.43) * 0.04;
    // gli schermi scorrono, i led lampeggiano, una lampada trema
    schermi.forEach((s, i) => { if (Math.random() < dt * 0.6) s.material.map.offset.y = ((Math.random() * 4) | 0) * 0.25; });
    ledT -= dt; if (ledT <= 0) { ledT = 0.12; leds.forEach(l => { if (Math.random() < 0.2) l.visible = !l.visible; }); }
    lampade.forEach((s, i) => { s.material.opacity = i === 3 && Math.random() < 0.12 ? 0.1 : 0.55; });
  }
  const dentro = (x, z) => x > SALA.x0 && x < SALA.x1 && z > SALA.z0 && z < ALA.z1;
  return { update, pianta, dentro };
}
