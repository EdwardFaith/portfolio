/* =========================================================
   IL CABINATO DI GODKILLER, nella hall dell'hotel (hotel.js).
   Prima stava nel bunker. Si tocca lo schermo e ci si entra dentro
   (cabinato.js): GODKILLER — LA FORNACE, godkiller-fornace/.
   Esc nel gioco mette in pausa, Esc di nuovo (o «esci ✕») e si torna qui.
   Lo schermo guarda verso +z; il gruppo poggia per terra.
   Le tele sono CanvasTexture semplici, NON toTex: cosi' non spostano
   il conto delle immagini cotte dell'hotel (stanza/tex.js).
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from '../stanza/tex.js';
import { FONT } from '../stanza/graffiti.js';
import { entraNelCabinato } from './cabinato.js?v=2';

const tela = (w, h, fai) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const f = c.getContext('2d'); fai && fai(f); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, f, t }; };

/* il fianco del mobile e la sua grafica: la fornace, le ciminiere, l'occhio */
function fianco() {
  return tela(256, 640, f => {
    const r = rng(7710), g = f.createLinearGradient(0, 0, 0, 640); g.addColorStop(0, '#12030a'); g.addColorStop(0.5, '#4a0807'); g.addColorStop(1, '#c4211c'); f.fillStyle = g; f.fillRect(0, 0, 256, 640);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; f.fillStyle = 'rgba(255,110,50,.12)'; f.beginPath(); f.moveTo(128, 210); f.arc(128, 210, 420, a, a + 0.18); f.fill(); }
    f.fillStyle = '#f1e6d4'; f.beginPath(); f.moveTo(40, 210); f.quadraticCurveTo(128, 130, 216, 210); f.quadraticCurveTo(128, 290, 40, 210); f.fill();
    f.fillStyle = '#c4211c'; f.beginPath(); f.arc(128, 210, 34, 0, 7); f.fill(); f.fillStyle = '#080203'; f.beginPath(); f.arc(128, 210, 15, 0, 7); f.fill();
    f.fillStyle = '#080203'; for (let x = 0; x < 256; x += 34) { const h = 90 + r() * 130; f.fillRect(x, 640 - h, 24, h); f.fillRect(x + 7, 640 - h - 40 * r(), 9, 60); }
    f.save(); f.translate(128, 400); f.rotate(-0.1); f.textAlign = 'center'; f.font = `bold 40px ${FONT}`; f.lineWidth = 8; f.strokeStyle = '#080203'; f.strokeText('GODKILLER', 0, 0); f.fillStyle = '#ffe2b0'; f.fillText('GODKILLER', 0, 0); f.restore();
    for (let i = 0; i < 70; i++) { f.fillStyle = `rgba(0,0,0,${0.1 + r() * 0.3})`; f.fillRect(r() * 256, r() * 640, 1 + r() * 26, 1 + r() * 2); }   // i graffi
  });
}

export function creaGodkiller(ctx, { hi = true } = {}) {
  const g = new THREE.Group(), std = o => new THREE.MeshStandardMaterial(o), M = (geo, m, x = 0, y = 0, z = 0, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
  const nero = std({ color: 0x120809, roughness: 0.42, metalness: 0.35 }), bordo = std({ color: 0xc4211c, emissive: 0xc4211c, emissiveIntensity: 0.28, roughness: 0.4 });
  // i fianchi sagomati, con la grafica; il bordo e' un profilo rosso
  const P = [[0, 0], [0.82, 0], [0.82, 0.92], [0.98, 1.0], [0.96, 1.12], [0.6, 1.24], [0.52, 1.72], [0.78, 1.84], [0.78, 2.08], [0.06, 2.12], [0, 2.06]];
  const sh = new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b)));
  const lato = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); { const uv = lato.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.98, uv.getY(i) / 2.12); }
  const latoM = std({ map: fianco().t, roughness: 0.5 });
  [-0.4, 0.37].forEach(x => { const s = M(lato, [latoM, bordo], x + 0.03, 0, -0.42); s.rotation.y = -Math.PI / 2; });
  const L = 0.74;
  M(new THREE.BoxGeometry(L, 0.94, 0.76), nero, 0, 0.47, -0.02);                                                  // il corpo
  M(new THREE.BoxGeometry(L, 1.2, 0.3), nero, 0, 1.5, -0.26);                                                     // il retro dello schermo
  M(new THREE.BoxGeometry(L, 0.24, 0.72), nero, 0, 1.96, -0.03);                                                  // la testata
  const plancia = new THREE.Group(); plancia.position.set(0, 1.07, 0.36); plancia.rotation.x = 0.3; g.add(plancia);
  M(new THREE.BoxGeometry(L, 0.07, 0.42), std({ color: 0x260b0b, roughness: 0.55 }), 0, 0, 0, plancia);
  // due posti: la leva e sei bottoni ciascuno, col bordo cromato
  const cromo = std({ color: 0xb8b0a8, metalness: 0.95, roughness: 0.2 }), bot = [0xff2a1a, 0xf1e6d4, 0xffb020].map(c => std({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.3 }));
  [-0.19, 0.19].forEach((x, k) => {
    M(new THREE.CylinderGeometry(0.03, 0.035, 0.015, 16), cromo, x - 0.09, 0.04, 0.02, plancia); M(new THREE.CylinderGeometry(0.007, 0.007, 0.09, 8), cromo, x - 0.09, 0.08, 0.02, plancia);
    M(new THREE.SphereGeometry(0.024, 14, 10), k ? bot[1] : bot[0], x - 0.09, 0.135, 0.02, plancia);
    for (let i = 0; i < 6; i++) { const bx = x + 0.0 + (i % 3) * 0.05, bz = 0.05 - (i / 3 | 0) * 0.06 - (i % 3) * 0.008; M(new THREE.CylinderGeometry(0.021, 0.021, 0.012, 16), cromo, bx, 0.038, bz, plancia); M(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16), bot[(i + k) % 3], bx, 0.043, bz, plancia); }
  });
  // la cornice dello schermo, inclinata, e lo schermo
  const sc = tela(320, 240), quadro = new THREE.Group(); quadro.position.set(0, 1.49, 0.0); quadro.rotation.x = -0.16; g.add(quadro);
  M(new RoundedBoxGeometry(L, 0.56, 0.06, 3, 0.02), std({ color: 0x060405, roughness: 0.25 }), 0, 0, 0, quadro);
  const schermo = M(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshBasicMaterial({ map: sc.t, toneMapped: false }), 0, 0, 0.034, quadro);
  // l'insegna accesa in testa
  const ins = tela(512, 128, f => {
    const r = rng(7711), q = f.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#2a0405'); q.addColorStop(1, '#7a0d0a'); f.fillStyle = q; f.fillRect(0, 0, 512, 128);
    f.textAlign = 'center'; f.font = `bold 72px ${FONT}`; f.shadowColor = '#ff5a2a'; f.shadowBlur = 20; f.fillStyle = '#ffe2b0'; f.fillText('GODKILLER', 256, 76); f.shadowBlur = 0; f.font = `bold 24px ${FONT}`; f.fillStyle = '#ff8a5a'; f.fillText('L A   F O R N A C E', 256, 112);
    for (let i = 0; i < 9; i++) { f.fillStyle = 'rgba(8,0,0,.8)'; f.fillRect(20 + r() * 470, 0, 2 + r() * 3, 8 + r() * 24); }
  });
  const insM = new THREE.MeshBasicMaterial({ map: ins.t, toneMapped: false }); const marq = M(new THREE.PlaneGeometry(L, 0.2), insM, 0, 1.965, 0.335);
  M(new THREE.BoxGeometry(0.8, 0.02, 0.04), bordo, 0, 2.08, 0.34); M(new THREE.BoxGeometry(0.8, 0.02, 0.04), bordo, 0, 1.85, 0.34);
  // lo sportello delle monete, con le due fessure accese
  M(new RoundedBoxGeometry(0.34, 0.42, 0.03, 2, 0.01), std({ color: 0x2a2627, metalness: 0.8, roughness: 0.4 }), 0, 0.46, 0.37);
  [-0.08, 0.08].forEach(x => { M(new THREE.BoxGeometry(0.075, 0.1, 0.012), new THREE.MeshBasicMaterial({ color: 0xff3a22, toneMapped: false }), x, 0.54, 0.388); M(new THREE.BoxGeometry(0.008, 0.05, 0.004), std({ color: 0x080203 }), x, 0.54, 0.396); });
  // lo sgabello, fuori asse: qualcuno si e' appena alzato
  const sg = new THREE.Group(); sg.position.set(-0.42, 0, 1.02); g.add(sg);
  M(new THREE.CylinderGeometry(0.19, 0.18, 0.08, 28), std({ color: 0x7a1412, roughness: 0.45 }), 0, 0.66, 0, sg); M(new THREE.TorusGeometry(0.19, 0.012, 8, 32), cromo, 0, 0.63, 0, sg).rotation.x = Math.PI / 2;
  M(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 12), cromo, 0, 0.32, 0, sg); M(new THREE.CylinderGeometry(0.17, 0.2, 0.03, 28), cromo, 0, 0.015, 0, sg);
  const luce = new THREE.PointLight(0xff3a22, 5, 4.2, 1.7); luce.position.set(0, 1.5, 0.95); luce.userData.prio = 1; g.add(luce);
  g.traverse(o => { if (o.isMesh && hi) { o.castShadow = true; o.receiveShadow = true; } });

  const gioca = () => entraNelCabinato(ctx, { schermo, url: 'godkiller-fornace/fornace.html', titolo: 'godkiller · la fornace', vicino: 0.55, onMessaggio: (d, chiudi) => { if (d === 'gk-fornace-exit') chiudi(); } });
  let ultimo = -1;
  /* la schermata d'attesa del gioco: le ciminiere, il fumo, l'occhio che si apre, INSERT COIN */
  function disegna(t) {
    if (t - ultimo < 0.08 && t >= ultimo) return; ultimo = t;
    const f = sc.f, W = 320, H = 240, q = f.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#070203'); q.addColorStop(0.62, '#4a0a08'); q.addColorStop(0.76, '#e0441c'); q.addColorStop(0.77, '#160405'); q.addColorStop(1, '#070203'); f.fillStyle = q; f.fillRect(0, 0, W, H);
    const ap = Math.max(0.06, Math.min(1, 1.6 * Math.sin(t * 0.7) + 0.7)); f.fillStyle = '#f1e6d4'; f.beginPath(); f.ellipse(160, 118, 48, 21 * ap, 0, 0, 7); f.fill(); f.save(); f.clip(); f.fillStyle = '#c4211c'; f.beginPath(); f.arc(160 + Math.sin(t) * 14, 118, 15, 0, 7); f.fill(); f.fillStyle = '#080203'; f.beginPath(); f.arc(160 + Math.sin(t) * 14, 118, 7, 0, 7); f.fill(); f.restore();
    [18, 58, 232, 276].forEach((x, i) => { f.fillStyle = '#0b0304'; f.fillRect(x, 120 + i % 2 * 14, 20, 90); for (let k = 0; k < 4; k++) { const u = (t * 0.25 + i * 0.3 + k / 4) % 1; f.fillStyle = `rgba(60,24,22,${0.6 * (1 - u)})`; f.beginPath(); f.arc(x + 10 + Math.sin(t + k) * 6 * u, 118 + i % 2 * 14 - u * 80, 6 + u * 14, 0, 7); f.fill(); } });
    f.fillStyle = '#0b0304'; f.fillRect(0, 186, W, 54);
    f.textAlign = 'center'; const gx = Math.random() < 0.06 ? (Math.random() - 0.5) * 18 : 0; f.font = `bold 50px ${FONT}`; f.fillStyle = '#5a0a08'; f.fillText('GODKILLER', 163 + gx, 61); f.fillStyle = '#ff4a2a'; f.fillText('GODKILLER', 160 + gx, 58);
    f.font = `bold 18px ${FONT}`; f.fillStyle = '#ffe2b0'; f.fillText('LA FORNACE', 160, 84); if (Math.floor(t * 1.5) % 2) { f.fillStyle = '#ffd24a'; f.fillText('INSERT COIN', 160, 220); }
    f.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 3) f.fillRect(0, y, W, 1); sc.t.needsUpdate = true;
  }
  disegna(1);
  return { g, gioca, tocca: () => { const v = []; g.traverse(o => { if (o.isMesh && !sg.children.includes(o)) v.push(o); }); return v; },
    update(t, vicino) { if (vicino) disegna(t); insM.color.setScalar(Math.random() < 0.02 ? 0.45 : 1); luce.intensity = 5 + Math.sin(t * 5) * 0.6; } };
}
