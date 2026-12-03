/* =========================================================
   GIOCO 2 — LUCIDUS (bottone 2 dell'ascensore). Un tower defense.

   · IL SUPERMERCATO: si arriva dall'ascensore in un supermercato
     pieno di roba (scaffali, frigoriferi, la cassa). Alla cassa c'e'
     L'UOMO LANTERNA: un uomo lungo e magro col cappotto, al posto
     della testa una lanterna con la fiamma verde. Vende tutto: le
     armi, i sacchi di sabbia, i mattoni, le torrette, le trappole,
     le buche, i robot, i cerotti, l'olio per la lanterna.
   · LA LANTERNA GRANDE, davanti all'uscita: e' quello che difendi.
     Se si spegne, ricominci dalla prima ondata.
   · I CUNICOLI: dall'uscita parte un corridoio che non finisce mai
     (si costruisce mentre cammini). Ogni tanto una stanzetta di lato
     con un sacco di lumi (i soldi). Tutti i muri si rompono a colpi
     d'arma; coi mattoni si rifanno. Piu' vai avanti piu' e' corrotto:
     il cemento si macchia, poi diventa carne, vene, organi che
     pulsano, costole sul soffitto, budella che pendono.
   · LE ONDATE: ogni 2 minuti, sempre di piu'. Nemici di tanti tipi
     (larve, corridori, ragni che camminano sui muri, bruti che
     sfondano le barricate, bocche che sputano, grappoli di organi
     che si aprono in larve). Piu' le ondate vanno avanti, piu' sono
     orribili: la pelle diventa carne viva, piu' occhi, piu' denti.
   · DIFENDERSI: B sceglie cosa costruire, F lo mette (o riprende una
     torretta / dei sacchi che guardi: le torrette sono mobili).
     Sul telefono: i tasti COSTRUISCI e METTI.
   ========================================================= */
import * as THREE from 'three';
import { canvas, toTex, rng, torn } from '../stanza/tex.js';
import { FONT } from '../stanza/graffiti.js';
import { armeria, effetti, COLORI } from './guerra.js';

export const Y = -500;
const tick = () => new Promise(r => setTimeout(r, 0));
const PI = Math.PI;

/* ---- le misure ---- */
const SX = 9, SZ = 7, SH = 4.2;          // il supermercato: x -9..9, z -7..7
const Z0 = -SZ;                           // l'uscita: da qui partono i cunicoli verso -z
const W = 4, TH = 3.2, SL = 2;            // il cunicolo: largo 4, alto 3,2, a pezzi di 2 m
const tierDi = d => d < 30 ? 0 : d < 60 ? 1 : d < 100 ? 2 : 3;

function tela(w, h, fn) { const c = canvas(w, h), f = c.getContext('2d'); fn(f, w, h); return c; }

/* i muri dei cunicoli: quattro gradi di corruzione */
function muroTela(tier, seed, S) {
  const r = rng(seed);
  return tela(S, S, (f, w, h) => {
    f.fillStyle = ['#5c5a54', '#4c3c36', '#6e2c2c', '#4e0e12'][tier]; f.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { f.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.12})`; f.beginPath(); f.ellipse(r() * w, r() * h, 5 + r() * w * 0.12, 4 + r() * h * 0.1, r() * 3, 0, 7); f.fill(); }
    if (tier === 0) { f.strokeStyle = 'rgba(0,0,0,.35)'; f.lineWidth = 2; for (let row = 0; row < 6; row++) { const y = row * h / 6; f.beginPath(); f.moveTo(0, y); f.lineTo(w, y); f.stroke(); for (let x = (row % 2) * w / 6; x < w; x += w / 3) { f.beginPath(); f.moveTo(x, y); f.lineTo(x, y + h / 6); f.stroke(); } } }
    if (tier >= 1) for (let i = 0; i < tier * 12; i++) { const x = r() * w, y0 = r() * h * 0.5, L = h * (0.2 + r() * 0.5); f.strokeStyle = `rgba(${90 + r() * 60 | 0},0,0,${0.4 + r() * 0.4})`; f.lineWidth = 1 + r() * 4; f.beginPath(); f.moveTo(x, y0); f.lineTo(x + (r() - 0.5) * 6, y0 + L); f.stroke(); }
    if (tier >= 2) {
      for (let i = 0; i < 16; i++) { f.strokeStyle = `rgba(${40 + r() * 40 | 0},10,${30 + r() * 30 | 0},.75)`; f.lineWidth = 1 + r() * 3; f.beginPath(); let x = r() * w, y = r() * h; f.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * w * 0.2; y += (r() - 0.5) * h * 0.2; f.lineTo(x, y); } f.stroke(); }
      for (let i = 0; i < 30; i++) { f.fillStyle = `rgba(255,${120 + r() * 60 | 0},${120 + r() * 60 | 0},${0.05 + r() * 0.1})`; f.beginPath(); f.arc(r() * w, r() * h, 3 + r() * w * 0.05, 0, 7); f.fill(); }
    }
    if (tier >= 3) for (let i = 0; i < 10; i++) { const cx = r() * w, cy = r() * h, R = w * (0.04 + r() * 0.07); f.strokeStyle = `rgba(${150 + r() * 60 | 0},${40 + r() * 30 | 0},${50 + r() * 30 | 0},.85)`; f.lineWidth = R * 0.55; f.beginPath(); for (let a = 0; a < 12; a += 0.3) { const rr = R * (1 + a * 0.12); f.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } f.stroke(); }
  });
}

export async function buildLucidus(scene, ctx) {
  const { view, say } = ctx;
  const hi = ctx.quality.high, S = hi ? 512 : 256;
  const g = new THREE.Group(); g.position.y = Y; scene.add(g);
  const at = (x, y, z) => [x, Y + y, z];
  const interact = [], nodes = [], colliders = [];
  const ostacoliFissi = [], ostacoli = [];          // ostacoli: quelli vicini, aggiornati mentre cammini (i colpi li cercano qui)
  const A = armeria(ctx), E = effetti(g, hi); E.terra(() => 0);

  /* ===================== I MATERIALI ===================== */
  const muroM = [0, 1, 2, 3].map(t => new THREE.MeshStandardMaterial({ map: toTex(muroTela(t, 7100 + t, S)), roughness: t >= 2 ? 0.38 : 0.92, metalness: t >= 2 ? 0.08 : 0 }));
  const pavM = [0, 1, 2, 3].map(t => new THREE.MeshStandardMaterial({ map: toTex(muroTela(t, 7200 + t, S)), color: 0x8a8a8a, roughness: t >= 2 ? 0.3 : 0.95 }));
  const sofM = muroM.map(m => { const c = m.clone(); c.color = new THREE.Color(0x555555); return c; });
  const mattoniTela = tela(S, S, (f, w, h) => { f.fillStyle = '#3a1c14'; f.fillRect(0, 0, w, h); const r = rng(7301); for (let row = 0; row < 12; row++) for (let col = -1; col < 6; col++) { const x = col * w / 5 + (row % 2) * w / 10, y = row * h / 12; f.fillStyle = `rgb(${120 + r() * 50 | 0},${50 + r() * 20 | 0},${36 + r() * 16 | 0})`; f.fillRect(x + 2, y + 2, w / 5 - 4, h / 12 - 4); } });
  const mattoniM = new THREE.MeshStandardMaterial({ map: toTex(mattoniTela), roughness: 0.9 });
  const sangueTela = tela(256, 256, (f) => { const r = rng(7302); f.fillStyle = '#4a0204'; torn(f, r, 128, 128, 70, 56, 0.6, 40); f.fill(); for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 60 + r() * 60; f.beginPath(); f.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + r() * 7, 0, 7); f.fill(); } });
  const sangueM = new THREE.MeshStandardMaterial({ map: toTex(sangueTela), transparent: true, roughness: 0.15, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const organoM = new THREE.MeshStandardMaterial({ color: 0xa83040, roughness: 0.22, metalness: 0.1, emissive: 0x300008, emissiveIntensity: 0.6 });
  const budellaM = new THREE.MeshStandardMaterial({ color: 0xc86a6a, roughness: 0.25, emissive: 0x200404 });
  const ossoM = new THREE.MeshStandardMaterial({ color: 0xd8c8b0, roughness: 0.6 });
  const rocciaM = new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 1 });
  const verdeLuce = new THREE.MeshBasicMaterial({ color: 0x8aff6a, toneMapped: false });

  /* ===================== IL SUPERMERCATO ===================== */
  const negozio = new THREE.Group(); g.add(negozio);
  const piastrelle = tela(S, S, (f, w, h) => { const r = rng(7401); for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { const v = (x + y) % 2 ? 200 : 168; f.fillStyle = `rgb(${v},${v + 4},${v - 6})`; f.fillRect(x * w / 8, y * h / 8, w / 8, h / 8); } for (let i = 0; i < 40; i++) { f.fillStyle = `rgba(60,50,30,${0.05 + r() * 0.1})`; torn(f, r, r() * w, r() * h, 10 + r() * 40, 8 + r() * 30, 0.6, 16); f.fill(); } f.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i <= 8; i++) { f.beginPath(); f.moveTo(i * w / 8, 0); f.lineTo(i * w / 8, h); f.stroke(); f.beginPath(); f.moveTo(0, i * h / 8); f.lineTo(w, i * h / 8); f.stroke(); } });
  const pt = toTex(piastrelle, true, [SX / 2, SZ / 2]);
  const pavN = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, SZ * 2), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.5 })); pavN.rotation.x = -PI / 2; negozio.add(pavN); ostacoliFissi.push(pavN);
  const sofN = new THREE.Mesh(new THREE.PlaneGeometry(SX * 2, SZ * 2), new THREE.MeshStandardMaterial({ color: 0xb8b8b0, roughness: 0.9 })); sofN.rotation.x = PI / 2; sofN.position.y = SH; negozio.add(sofN);
  const pareteTela = tela(S, S / 2, (f, w, h) => { f.fillStyle = '#9ab8a4'; f.fillRect(0, 0, w, h); f.fillStyle = '#2a6a3a'; f.fillRect(0, h * 0.78, w, h * 0.06); const r = rng(7402); for (let i = 0; i < 30; i++) { f.fillStyle = `rgba(40,30,20,${0.04 + r() * 0.1})`; torn(f, r, r() * w, r() * h, 10 + r() * 50, 10 + r() * 40, 0.6, 16); f.fill(); } });
  const pareteM = new THREE.MeshStandardMaterial({ map: toTex(pareteTela), roughness: 0.85 });
  const parete = (w, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, SH), pareteM); p.position.set(x, SH / 2, z); p.rotation.y = ry; negozio.add(p); ostacoliFissi.push(p); return p; };
  parete(SZ * 2, -SX, 0, PI / 2); parete(SZ * 2, SX, 0, -PI / 2); parete(SX * 2, 0, SZ, PI);
  parete(SX - W / 2, -(SX + W / 2) / 2, Z0, 0); parete(SX - W / 2, (SX + W / 2) / 2, Z0, 0);
  const sopraPorta = new THREE.Mesh(new THREE.PlaneGeometry(W, SH - TH), pareteM); sopraPorta.position.set(0, TH + (SH - TH) / 2, Z0); negozio.add(sopraPorta);
  // l'insegna
  const insegna = (testo, sotto, w, h, col) => { const c = tela(512, 128, (f) => { f.fillStyle = '#0a0f0a'; f.fillRect(0, 0, 512, 128); f.fillStyle = col; f.shadowColor = col; f.shadowBlur = 16; f.font = `bold 54px ${FONT}`; f.textAlign = 'center'; f.fillText(testo, 256, 66); f.shadowBlur = 0; if (sotto) { f.font = `22px ${FONT}`; f.fillStyle = '#d8d0c0'; f.fillText(sotto, 256, 106); } }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: toTex(c), toneMapped: false })); };
  const ins = insegna('LUCIDUS', 'tutto quello che serve per non morire', 4.4, 1.1, '#8aff6a'); ins.position.set(0, 3.5, SZ - 0.02); ins.rotation.y = PI; negozio.add(ins);
  const usc = insegna('USCITA', '→ i cunicoli', 1.8, 0.45, '#ff4a3a'); usc.position.set(0, TH + 0.4, Z0 + 0.02); negozio.add(usc);
  // i neon del soffitto
  const neonM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8fff0, emissiveIntensity: 1.2 });
  for (let x = -6; x <= 6; x += 4) for (let z = -4; z <= 4; z += 4) { const n = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.25), neonM); n.position.set(x, SH - 0.04, z); negozio.add(n); }
  const luciN = [4, 0, -4].map(z => { const l = new THREE.PointLight(0xe8fff0, hi ? 6 : 8, 16, 1.4); l.position.set(0, SH - 0.4, z); negozio.add(l); return l; });
  g.add(new THREE.HemisphereLight(0x8a9a8a, 0x1a1412, 0.35));

  // gli scaffali pieni di roba: i prodotti sono istanze (una sola chiamata di disegno per tutti)
  const scaffM = new THREE.MeshStandardMaterial({ color: 0x3a3e42, metalness: 0.6, roughness: 0.5 });
  const SCAFFALI = [-6.5, -3.5, 3.5, 6.5];
  const NPR = SCAFFALI.length * 2 * 4 * 16;
  const scatole = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), NPR);
  const lattine = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.6 }), NPR);
  { const r = rng(7403), Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); let ns = 0, nl = 0;
    const PAL = [0xd8342a, 0xf0c030, 0x2a6ad8, 0x3aa84a, 0xe8e0d0, 0xd86a1a, 0x8a3ab8, 0x1a1a1a];
    SCAFFALI.forEach(x => {
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.0, 8), scaffM); sc.position.set(x, 1.0, 2); negozio.add(sc); ostacoliFissi.push(sc);
      colliders.push({ x, z: 2, w: 0.8, d: 8.1 });
      for (let lv = 0; lv < 4; lv++) for (const lato of [-1, 1]) for (let k = 0; k < 16; k++) {
        const y = 0.3 + lv * 0.45, z = -1.7 + k * 0.48 + (r() - 0.5) * 0.08, px = x + lato * 0.42;
        if (r() < 0.12) continue;
        if (r() < 0.6) { const w = 0.2 + r() * 0.16, h = 0.22 + r() * 0.16; Mx.compose(new THREE.Vector3(px, y + h / 2, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - 0.5) * 0.3), new THREE.Vector3(0.14, h, w)); scatole.setMatrixAt(ns, Mx); scatole.setColorAt(ns++, col.setHex(PAL[(r() * PAL.length) | 0])); }
        else { const h = 0.14 + r() * 0.08; for (let j = 0; j < 2; j++) { Mx.compose(new THREE.Vector3(px, y + h / 2, z - 0.1 + j * 0.2), q.identity(), new THREE.Vector3(0.11, h, 0.11)); lattine.setMatrixAt(nl, Mx); lattine.setColorAt(nl++, col.setHex(PAL[(r() * PAL.length) | 0])); } }
      }
    });
    scatole.count = ns; lattine.count = nl; negozio.add(scatole); negozio.add(lattine);
  }
  // i frigoriferi sul muro di destra, che ronzano di luce fredda
  { const frM = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, metalness: 0.3, roughness: 0.4 }), vetroM = new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: 0x4a9ad8, emissiveIntensity: 0.7, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 4; i++) { const z = -1.5 + i * 2.1; const fr = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.2, 2), frM); fr.position.set(SX - 0.45, 1.1, z); negozio.add(fr); ostacoliFissi.push(fr); const v = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.7), vetroM); v.position.set(SX - 0.86, 1.2, z); v.rotation.y = -PI / 2; negozio.add(v); }
    colliders.push({ x: SX - 0.45, z: 1.65, w: 0.9, d: 8.4 }); }
  // i carrelli abbandonati
  { const cM = new THREE.MeshStandardMaterial({ color: 0xa8aab0, metalness: 0.9, roughness: 0.3, wireframe: true });
    [[1.5, 4.5, 0.4], [-1.2, -2.5, 2.1], [5.4, -5.6, 1.0]].forEach(([x, z, ry]) => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.85, 2, 2, 3), cM); c.position.set(x, 0.55, z); c.rotation.y = ry; negozio.add(c); colliders.push({ x, z, w: 0.8, d: 0.8 }); }); }
  // la cassa, e dietro l'uomo lanterna
  const cassa = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 0.8), new THREE.MeshStandardMaterial({ color: 0x2a2e2a, roughness: 0.6 })); cassa.position.set(-5.2, 0.5, -3.6); negozio.add(cassa); ostacoliFissi.push(cassa); colliders.push({ x: -5.2, z: -3.6, w: 3.3, d: 0.9 });
  const nastro = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 0.6), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.4 })); nastro.position.set(-4.7, 1.01, -3.6); negozio.add(nastro);
  const cartC = insegna('CASSA', 'l\'uomo lanterna · si compra qui', 1.6, 0.4, '#8aff6a'); cartC.position.set(-5.2, 2.6, -3.6); cartC.rotation.y = 0; negozio.add(cartC);
  // le armi in vetrina, sulla parete dietro la cassa
  { const vM = new THREE.MeshStandardMaterial({ color: 0x1c1d1f, metalness: 0.9, roughness: 0.3 });
    for (let i = 0; i < 5; i++) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.9 - i * 0.08, 0.1, 0.04), vM); a.position.set(-7.6 + i * 0.75, 1.6 + (i % 2) * 0.4, Z0 + 0.06); a.rotation.z = 0.3; negozio.add(a); } }
  // i sacchi e i mattoni ammucchiati (si vendono)
  { const sM = new THREE.MeshStandardMaterial({ color: 0x8a7a52, roughness: 0.95 });
    for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), sM); s.scale.set(1.3, 0.45, 0.8); s.position.set(5.0 + (i % 3) * 0.7, 0.14 + Math.floor(i / 3) * 0.26, -5.6); negozio.add(s); }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.5), mattoniM); m.position.set(7.4, 0.15 + i * 0.3, -5.6); negozio.add(m); }
    colliders.push({ x: 6.2, z: -5.6, w: 3.2, d: 0.9 }); }

  /* ---- l'uomo lanterna: lungo, magro, il cappotto, e al posto della testa una lanterna verde ---- */
  const uomo = new THREE.Group(); uomo.position.set(-5.2, 0, -4.5); negozio.add(uomo);
  { const cappM = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.85 }), ottoneM = new THREE.MeshStandardMaterial({ color: 0xb8902a, metalness: 0.9, roughness: 0.35 });
    const capp = new THREE.Mesh(new THREE.LatheGeometry([[0.36, 0], [0.3, 0.6], [0.24, 1.2], [0.26, 1.55], [0.22, 1.72], [0.08, 1.8], [0, 1.8]].map(([x, y]) => new THREE.Vector2(x, y)), 18), cappM); capp.scale.z = 0.7; uomo.add(capp);
    [-1, 1].forEach(k => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 1.0, 8), cappM); b.position.set(k * 0.27, 1.15, 0.12); b.rotation.x = -0.5; b.rotation.z = k * 0.12; uomo.add(b); const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8d0c0 })); m.scale.set(0.8, 1.6, 0.6); m.position.set(k * 0.3, 0.72, 0.38); uomo.add(m); });
    const testa = new THREE.Group(); testa.position.y = 1.95; uomo.add(testa); uomo.userData.testa = testa;
    const fondo = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.06, 16), ottoneM); testa.add(fondo);
    const tetto = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 16), ottoneM); tetto.position.y = 0.4; testa.add(tetto);
    const anello = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), ottoneM); anello.position.y = 0.52; testa.add(anello);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6), ottoneM); s.position.set(Math.cos(a) * 0.17, 0.18, Math.sin(a) * 0.17); testa.add(s); }
    const vetro = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xaaffaa, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide })); vetro.position.y = 0.18; testa.add(vetro);
    const fiamma = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), verdeLuce); fiamma.scale.y = 1.6; fiamma.position.y = 0.16; testa.add(fiamma); uomo.userData.fiamma = fiamma;
    const luce = new THREE.PointLight(0x6aff5a, 5, 7, 1.6); luce.position.y = 0.2; testa.add(luce); uomo.userData.luce = luce; }
  colliders.push({ x: -5.2, z: -4.5, w: 0.8, d: 0.6 });

  /* ---- la lanterna grande: quello che si difende, davanti all'uscita ---- */
  const LZ = Z0 + 1.3;
  const lanterna = { hp: 1000, max: 1000, g: new THREE.Group() };
  { const L = lanterna.g; L.position.set(0, 0, LZ); negozio.add(L);
    const ferro = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.8, roughness: 0.4 });
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.2, 10), ferro); palo.position.y = 1.1; L.add(palo);
    const gabbia = new THREE.Group(); gabbia.position.y = 2.5; L.add(gabbia);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, s = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), ferro); s.position.set(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); gabbia.add(s); }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 12), ferro); cap.position.y = 0.5; gabbia.add(cap);
    const cuore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), verdeLuce.clone()); cuore.scale.y = 1.5; gabbia.add(cuore); lanterna.cuore = cuore;
    const luce = new THREE.PointLight(0x5aff4a, 6, 11, 1.4); gabbia.add(luce); lanterna.luce = luce; }
  colliders.push({ x: 0, z: LZ, w: 0.5, d: 0.5 });

  /* ---- l'ascensore, sul muro di fondo: da qui si torna su ---- */
  { const acc = new THREE.MeshStandardMaterial({ color: 0x8a8c90, metalness: 0.8, roughness: 0.35 });
    [-1, 1].forEach(k => { const a = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.15, 0.05), acc); a.position.set(k * 0.32, 1.075, SZ - 0.03); negozio.add(a); interact.push({ mesh: a, label: 'l\'ascensore · torna su', view: null, action: () => ctx.entra && ctx.entra('lift') }); });
    const tel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.35, 0.04), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.6 })); tel.position.set(0, 1.17, SZ - 0.01); negozio.add(tel); }

  await tick();

  /* ===================== I CUNICOLI (si costruiscono mentre cammini) ===================== */
  const corridoio = new THREE.Group(); g.add(corridoio);
  const geoMuro = new THREE.BoxGeometry(0.6, TH, SL), geoPav = new THREE.PlaneGeometry(W, SL), geoSfera = new THREE.SphereGeometry(1, 14, 10), geoRoccia = new THREE.BoxGeometry(1.2, TH, SL);
  const segmenti = [], stanzette = [], muri = [], organi = [], lampadine = [], sacchiLumi = [];
  const lampM = [new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffb860, emissiveIntensity: 2 }), new THREE.MeshStandardMaterial({ color: 0xff8080, emissive: 0xff2010, emissiveIntensity: 2.4 })];
  const costolaGeo = new THREE.TorusGeometry(W / 2 + 0.05, 0.09, 6, 18, PI);
  const sacchettoM = new THREE.MeshStandardMaterial({ color: 0x2a5a2a, emissive: 0x3aff3a, emissiveIntensity: 0.6, roughness: 0.7 });
  function nuovoSegmento() {
    const i = segmenti.length, zc = Z0 - i * SL - SL / 2, d = i * SL, tier = tierDi(d), r = rng(9000 + i);
    const sg = new THREE.Group(); sg.position.z = zc; corridoio.add(sg);
    const lato = (i % 7 === 4) ? (((i / 7) | 0) % 2 ? 1 : -1) : 0;   // una stanzetta di lato
    const mesh = [];
    [-1, 1].forEach(k => {
      if (k === lato) return;
      const m = new THREE.Mesh(geoMuro, muroM[tier]); m.position.set(k * (W / 2 + 0.3), TH / 2, 0); sg.add(m); mesh.push(m);
      const roccia = new THREE.Mesh(geoRoccia, rocciaM); roccia.position.set(k * (W / 2 + 1.2), TH / 2, 0); roccia.visible = false; sg.add(roccia);
      const mu = { m, roccia, hp: 120, max: 120, k, z: zc, rotto: false, tier }; m.userData.muro = mu; muri.push(mu);
    });
    const pav = new THREE.Mesh(geoPav, pavM[tier]); pav.rotation.x = -PI / 2; sg.add(pav); mesh.push(pav);
    const sof = new THREE.Mesh(geoPav, sofM[tier]); sof.rotation.x = PI / 2; sof.position.y = TH; sg.add(sof); mesh.push(sof);
    // le lampadine: poche, appese, sempre piu' rosse
    if (i % 4 === 1) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampM[tier >= 2 ? 1 : 0]); b.position.set((r() - 0.5) * 1.2, TH - 0.35, 0); sg.add(b); const filo = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 4), rocciaM); filo.position.set(b.position.x, TH - 0.15, 0); sg.add(filo); lampadine.push({ b, f: r() * 10, sg }); }
    // il sangue per terra e sui muri
    if (tier >= 1 && r() < 0.35 + tier * 0.2) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sangueM); s.rotation.x = -PI / 2; s.rotation.z = r() * 6; s.position.set((r() - 0.5) * 2.4, 0.012, (r() - 0.5) * 1.4); s.scale.setScalar(0.8 + r() * 1.6); sg.add(s); }
    // gli organi che spuntano dai muri e pulsano
    if (tier >= 2) for (let n = 0; n < 1 + r() * (tier + 1); n++) { const k = r() < 0.5 ? -1 : 1; if (k === lato) continue; const o = new THREE.Mesh(geoSfera, organoM); const s = 0.18 + r() * 0.35; o.scale.set(s * 0.7, s, s * (0.8 + r() * 0.6)); o.position.set(k * W / 2, 0.3 + r() * 2.6, (r() - 0.5) * 1.8); sg.add(o); organi.push({ o, s0: o.scale.clone(), f: r() * 10, sg }); }
    // le costole sul soffitto e le budella che pendono
    if (tier >= 3 && i % 2 === 0) { const c = new THREE.Mesh(costolaGeo, ossoM); c.position.y = 1.2; sg.add(c); }
    if (tier >= 3 && r() < 0.55) { const x0 = (r() - 0.5) * 2.6, x1 = (r() - 0.5) * 2.6, sag = 0.8 + r() * 1.3; const cu = new THREE.CatmullRomCurve3([new THREE.Vector3(x0, TH, -0.6), new THREE.Vector3((x0 + x1) / 2, TH - sag, 0), new THREE.Vector3(x1, TH, 0.6)]); sg.add(new THREE.Mesh(new THREE.TubeGeometry(cu, 16, 0.07, 6), budellaM)); }
    if (tier >= 2 && tier < 3 && r() < 0.3) { const cu = new THREE.CatmullRomCurve3([new THREE.Vector3(-W / 2, 2.6, -1), new THREE.Vector3(0, TH - 0.4 - r() * 0.5, 0), new THREE.Vector3(W / 2, 2.4, 1)]); sg.add(new THREE.Mesh(new THREE.TubeGeometry(cu, 14, 0.03, 5), organoM)); }
    // la stanzetta di lato, con un sacco di lumi dentro
    if (lato) {
      const st = new THREE.Group(); st.position.x = lato * (W / 2 + 2.6); sg.add(st);
      const cx = lato * (W / 2 + 2.6);
      const fondo = new THREE.Mesh(new THREE.BoxGeometry(0.4, TH, 4), muroM[tier]); fondo.position.set(lato * 2.2, TH / 2, 0); st.add(fondo); mesh.push(fondo);
      [-1, 1].forEach(s2 => { const lat = new THREE.Mesh(new THREE.BoxGeometry(4.4, TH, 0.4), muroM[tier]); lat.position.set(0, TH / 2, s2 * 2.2); st.add(lat); mesh.push(lat); });
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4), pavM[tier]); pv.rotation.x = -PI / 2; st.add(pv); mesh.push(pv);
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4), sofM[tier]); sf.rotation.x = PI / 2; sf.position.y = TH; st.add(sf);
      // il passaggio: i due stipiti
      [-1, 1].forEach(s2 => { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.6, TH, 0.4), muroM[tier]); sp.position.set(-lato * 1.9, TH / 2, s2 * 1.2); st.add(sp); });
      const sac = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), sacchettoM); sac.scale.y = 1.2; sac.position.set(lato * 0.6, 0.26, 0); st.add(sac);
      sacchiLumi.push({ m: sac, x: cx + lato * 0.6, z: zc, val: 40 + Math.round(d * 0.8), preso: false });
      stanzette.push({ cx, z: zc, lato });
    }
    const seg = { i, zc, sg, mesh, tier };
    segmenti.push(seg);
    return seg;
  }
  for (let i = 0; i < 46; i++) { nuovoSegmento(); if (i % 12 === 11) await tick(); }
  const fondoZ = () => Z0 - segmenti.length * SL;

  /* ===================== DOVE SI PUO' STARE ===================== */
  function libero(x, z) {
    if (z > Z0 + 0.35) {   // il supermercato
      if (Math.abs(x) > SX - 0.4 || z > SZ - 0.4) return false;
      return !colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.3 && Math.abs(z - c.z) < c.d / 2 + 0.3);
    }
    if (z > fondoZ() + 1 && Math.abs(x) <= W / 2 - 0.3) return true;   // il cunicolo
    for (const st of stanzette) {
      if (Math.abs(z - st.z) < 1.65 && Math.abs(x - st.cx) < 1.8) return true;                                   // dentro la stanzetta
      if (Math.abs(z - st.z) < 0.6 && Math.sign(x) === st.lato && Math.abs(x) >= W / 2 - 0.3 && Math.abs(x) < W / 2 + 1.2) return true;   // il passaggio
    }
    return false;
  }

  /* ===================== L'ECONOMIA, L'INVENTARIO ===================== */
  const G = { lumi: 500, onda: 0, prossima: 90, vivi: 0, coda: [], spawnT: 0, inv: { sacchi: 2, mattoni: 0, torretta: 0, trappola: 0, buca: 0, robot: 0 }, costr: null, finito: 0, uccisi: 0 };
  const COSE = ['sacchi', 'mattoni', 'torretta', 'trappola', 'buca', 'robot'];
  const NOMI_COSE = { sacchi: 'sacchi di sabbia', mattoni: 'mattoni', torretta: 'torretta', trappola: 'trappola a punte', buca: 'buca', robot: 'robot' };

  /* ===================== LE COSE CHE SI COSTRUISCONO ===================== */
  const cose = [], robot = [];
  const sacchiM = new THREE.MeshStandardMaterial({ color: 0x8a7a52, roughness: 0.95 });
  const ferroM = new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.85, roughness: 0.35 });
  const puntaM = new THREE.MeshStandardMaterial({ color: 0xb8b8c0, metalness: 0.9, roughness: 0.25 });
  const DIM = { sacchi: { w: 1.0, d: 0.35, h: 0.9, hp: 320 }, mattoni: { w: 1.0, d: 0.25, h: 2.5, hp: 750 }, torretta: { w: 0.35, d: 0.35, h: 1.3, hp: 260 }, trappola: { w: 0.6, d: 0.6, h: 0.05, hp: 1e9 }, buca: { w: 0.6, d: 0.6, h: 0, hp: 1e9 } };
  function modello(tipo) {
    const m = new THREE.Group();
    if (tipo === 'sacchi') { for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), sacchiM); s.scale.set(1.15, 0.48, 0.85); s.position.set(-0.7 + (i % 3) * 0.7 + (Math.floor(i / 3) % 2) * 0.1, 0.15 + Math.floor(i / 3) * 0.28, 0); m.add(s); } }
    else if (tipo === 'mattoni') { const b = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.5), mattoniM); b.position.y = 1.25; m.add(b); }
    else if (tipo === 'torretta') {
      [0, 1, 2].forEach(i => { const z = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), ferroM); const a = i / 3 * PI * 2; z.position.set(Math.cos(a) * 0.22, 0.45, Math.sin(a) * 0.22); z.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); m.add(z); });
      const testa = new THREE.Group(); testa.position.y = 1.0; m.add(testa);
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.46), ferroM); testa.add(corpo);
      const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), ferroM); canna.rotation.x = PI / 2; canna.position.set(0, 0.02, 0.45); testa.add(canna);
      const occhio = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), verdeLuce); occhio.position.set(0, 0.07, 0.24); testa.add(occhio);
      m.userData.testa = testa;
    }
    else if (tipo === 'trappola') { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 1.2), ferroM); b.position.y = 0.02; m.add(b); for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 5), puntaM); p.position.set(-0.45 + (i % 4) * 0.3, 0.15, -0.45 + Math.floor(i / 4) * 0.3); m.add(p); } }
    else if (tipo === 'buca') { const b = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })); b.rotation.x = -PI / 2; b.position.y = 0.015; m.add(b); const bordo = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 6, 20), rocciaM); bordo.rotation.x = PI / 2; bordo.position.y = 0.02; m.add(bordo); }
    else if (tipo === 'robot') {
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.34), ferroM); corpo.position.y = 1.0; m.add(corpo);
      const testa = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.28), ferroM); testa.position.y = 1.45; m.add(testa);
      const occhio = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.02), verdeLuce); occhio.position.set(0, 1.47, 0.15); m.add(occhio);
      const gambe = [-1, 1].map(k => { const p = new THREE.Group(); p.position.set(k * 0.14, 0.7, 0); m.add(p); const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.14), ferroM); l.position.y = -0.35; p.add(l); return p; });
      const arma = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.5), ferroM); arma.position.set(0.32, 1.05, 0.2); m.add(arma);
      m.userData.gambe = gambe;
    }
    return m;
  }
  // il fantasma: dove andra' la cosa che stai per mettere
  const fantasmaM = new THREE.MeshBasicMaterial({ color: 0x5aff4a, transparent: true, opacity: 0.35, depthWrite: false });
  let fantasma = null, fantasmaTipo = null;
  function mostraFantasma(tipo) {
    if (fantasmaTipo === tipo) return;
    if (fantasma) g.remove(fantasma);
    fantasma = null; fantasmaTipo = tipo;
    if (!tipo) return;
    fantasma = modello(tipo); fantasma.traverse(o => { if (o.isMesh) { o.material = fantasmaM; o.raycast = () => { }; } }); g.add(fantasma);
  }
  const cam = new THREE.Vector3(), avanti = new THREE.Vector3();
  function puntoMira() {
    ctx.camera.getWorldPosition(cam); g.worldToLocal(cam); ctx.camera.getWorldDirection(avanti); avanti.y = 0; avanti.normalize();
    return { x: cam.x + avanti.x * 2.6, z: cam.z + avanti.z * 2.6 };
  }
  function murRottoVicino(x, z) { let best = null, bd = 2.6; for (const mu of muri) if (mu.rotto) { const d = Math.hypot(x - mu.k * W / 2, z - mu.z); if (d < bd) { bd = d; best = mu; } } return best; }
  function dovePosso(tipo) {
    const p = puntoMira();
    if (tipo === 'mattoni') { const mu = murRottoVicino(p.x, p.z); if (mu) return { ok: true, muro: mu, x: mu.k * (W / 2 + 0.3), z: mu.z, ry: PI / 2 }; }
    const dm = DIM[tipo] || { w: 0.4, d: 0.4 };
    let x = Math.round(p.x * 2) / 2, z = Math.round(p.z * 2) / 2;
    x = Math.max(-(W / 2 - dm.w - 0.05), Math.min(W / 2 - dm.w - 0.05, x));
    const ok = z < Z0 - 0.8 && z > fondoZ() + 2 && !cose.some(c => Math.abs(c.x - x) < c.w + dm.w && Math.abs(c.z - z) < c.d + dm.d);
    return { ok, x, z, ry: 0 };
  }
  function metti(tipo) {
    if (!G.inv[tipo]) { say('non ne hai: compra dall\'uomo lanterna'); return false; }
    const d = dovePosso(tipo);
    if (!d.ok) { say('qui non ci sta · mettila nei cunicoli, davanti a te'); return false; }
    G.inv[tipo]--;
    if (d.muro) { rifaiMuro(d.muro); A.suono('tonfo', 0.6); say('il muro e\' di nuovo su'); hud(); return true; }
    if (tipo === 'robot') { nuovoRobot(d.x, d.z); hud(); return true; }
    const m = modello(tipo); m.position.set(d.x, 0, d.z); g.add(m);
    const dm = DIM[tipo];
    const c = { tipo, g: m, x: d.x, z: d.z, w: dm.w, d: dm.d, h: dm.h, hp: dm.hp, max: dm.hp, cd: 0, usi: 0 };
    if (tipo === 'sacchi' || tipo === 'mattoni' || tipo === 'torretta') m.traverse(o => { if (o.isMesh) { o.userData.cosa = c; ostacoliFissi.push(o); } });
    cose.push(c);
    A.suono('tonfo', 0.5); hud(); return true;
  }
  function togli(c, rotta) {
    const i = cose.indexOf(c); if (i >= 0) cose.splice(i, 1);
    c.g.traverse(o => { const k = ostacoliFissi.indexOf(o); if (k >= 0) ostacoliFissi.splice(k, 1); });
    if (rotta) { const p = new THREE.Vector3(c.x, 0.6, c.z); E.emetti(p, new THREE.Vector3(0, 1, 0), 30, 3, c.tipo === 'torretta' ? COLORI.SCINTILLA : COLORI.POLVERE, 1.2); A.suono('tonfo', 0.8); }
    g.remove(c.g);
  }
  // riprendere una torretta o dei sacchi: le torrette sono mobili
  function riprendi() {
    const p = puntoMira(); let best = null, bd = 1.6;
    for (const c of cose) { if (c.tipo === 'buca') continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; best = c; } }
    if (!best) return false;
    togli(best, false); G.inv[best.tipo]++; say('ripreso: ' + NOMI_COSE[best.tipo] + ' · rimettilo dove vuoi'); hud(); return true;
  }

  /* ---- i muri: tutti si rompono, coi mattoni si rifanno ---- */
  function rompiMuro(mu) {
    mu.rotto = true; mu.m.visible = false; mu.roccia.visible = true;
    const p = new THREE.Vector3(mu.k * W / 2, 1.4, mu.z);
    E.emetti(p, new THREE.Vector3(-mu.k, 0.4, 0), 50, 4, mu.tier >= 2 ? COLORI.ROSSO : COLORI.POLVERE, 1.3);
    for (let i = 0; i < 4; i++) { const pz = new THREE.Mesh(new THREE.BoxGeometry(0.2 + Math.random() * 0.25, 0.15 + Math.random() * 0.2, 0.2 + Math.random() * 0.2), mu.m.material); pz.position.set(mu.k * (W / 2 - 0.1), 0.5 + Math.random() * 2, mu.z + (Math.random() - 0.5) * 1.5); g.add(pz); E.lancia(pz, new THREE.Vector3(-mu.k * (1 + Math.random() * 2), 1 + Math.random() * 2, (Math.random() - 0.5) * 2), new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6), false); }
    A.suono('tonfo', 0.9);
  }
  function rifaiMuro(mu) { mu.rotto = false; mu.m.visible = true; mu.roccia.visible = false; mu.m.material = mattoniM; mu.hp = mu.max = 300; }

  /* ===================== I NEMICI ===================== */
  const TIPI = {
    larva: { hp: 30, v: 0.9, dmg: 6, lumi: 5, da: 1, peso: 5, alto: 0.5, largo: 0.6 },
    corridore: { hp: 45, v: 2.4, dmg: 8, lumi: 8, da: 2, peso: 4, alto: 1.9, largo: 0.55 },
    ragno: { hp: 40, v: 2.0, dmg: 7, lumi: 10, da: 3, peso: 3, alto: 0.6, largo: 1.1, parete: true },
    bruto: { hp: 320, v: 0.8, dmg: 22, lumi: 40, da: 4, peso: 1.5, alto: 2.2, largo: 1.1, sfonda: 5 },
    bocca: { hp: 120, v: 1.2, dmg: 10, lumi: 25, da: 5, peso: 2, alto: 1.5, largo: 1.0, sputa: true, sale: true },
    grappolo: { hp: 220, v: 1.0, dmg: 12, lumi: 35, da: 7, peso: 1.5, alto: 1.6, largo: 1.2, apre: true }
  };
  const nemici = [];
  const GS = new THREE.SphereGeometry(1, 12, 9), GC = new THREE.CylinderGeometry(1, 1, 1, 7); GC.translate(0, -0.5, 0);
  const GT = new THREE.ConeGeometry(1, 1, 5), hitGeo = new THREE.BoxGeometry(1, 1, 1), hitM = new THREE.MeshBasicMaterial({ visible: false });
  const occhioM = new THREE.MeshBasicMaterial({ color: 0xff2010, toneMapped: false }), dentiM = new THREE.MeshStandardMaterial({ color: 0xe8e0c8, roughness: 0.4 }), boccaM = new THREE.MeshBasicMaterial({ color: 0x080000 });
  const matOnda = {};
  // la pelle: grigia e smorta all'inizio, carne viva alle ondate alte
  function materiali(o) {
    const k = Math.min(9, Math.floor(o * 9)); if (matOnda[k]) return matOnda[k];
    const pelle = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xc8bcae).lerp(new THREE.Color(0x8a1414), k / 9), roughness: 0.55 - k * 0.03, metalness: 0.05, emissive: new THREE.Color(0x200000).multiplyScalar(k / 9) });
    const carne = new THREE.MeshStandardMaterial({ color: 0x9a2a30, roughness: 0.25, emissive: 0x250006 });
    return (matOnda[k] = { pelle, carne });
  }
  function costruisci(tipo, o) {
    const M = materiali(o), radice = new THREE.Group(), g2 = new THREE.Group(); radice.add(g2);
    const S = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, par = g2) => { const s = new THREE.Mesh(GS, m); s.scale.set(r * sx, r * sy, r * sz); s.position.set(x, y, z); par.add(s); return s; };
    const arto = (par, x, y, z, r, L) => { const p = new THREE.Group(); p.position.set(x, y, z); par.add(p); const c = new THREE.Mesh(GC, M.pelle); c.scale.set(r, L, r); p.add(c); return p; };
    const occhi = (n, par, x, y, z, sp, r) => { for (let i = 0; i < n; i++) { const a = (i / Math.max(1, n - 1) - 0.5) * sp; S(r * (0.7 + Math.random() * 0.5), occhioM, x + Math.sin(a) * sp * 0.4 + (i % 2 ? 0.01 : 0), y + (i % 3 - 1) * r * 1.6, z, 1, 1, 0.6, par); } };
    const denti = (n, par, x, y, z, R, verso = 1) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, t = new THREE.Mesh(GT, dentiM); t.scale.set(0.012 + R * 0.06, 0.05 + R * 0.25, 0.012 + R * 0.06); t.position.set(x + Math.cos(a) * R, y + Math.sin(a) * R, z); t.rotation.z = a + PI / 2 * verso; par.add(t); } };
    const an = { parti: [] };
    if (tipo === 'larva') {
      [[0.35, 0.2], [0.13, 0.22], [-0.08, 0.2], [-0.27, 0.16], [-0.42, 0.11]].forEach(([z, r], i) => an.parti.push(S(r, i % 2 ? M.pelle : M.carne, 0, r, z, 1, 0.85, 1)));
      const t = S(0.16, M.pelle, 0, 0.18, 0.5); an.parti.push(t);
      S(0.08, boccaM, 0, 0.18, 0.63, 1, 1, 0.4); denti(6 + Math.round(o * 8), g2, 0, 0.18, 0.64, 0.07);
      occhi(2 + Math.round(o * 6), g2, 0, 0.3, 0.6, 0.25, 0.022);
    } else if (tipo === 'corridore') {
      an.gambe = [-1, 1].map(k => arto(g2, k * 0.1, 0.95, 0, 0.05, 0.95));
      S(0.22, M.pelle, 0, 1.3, 0.05, 1, 1.8, 0.7).rotation.x = 0.3;
      an.testa = new THREE.Group(); an.testa.position.set(0, 1.78, 0.22); g2.add(an.testa);
      S(0.14, M.pelle, 0, 0, 0, 1, 1.4, 1.05, an.testa); S(0.06, boccaM, 0, -0.06, 0.13, 0.6, 1.6, 0.5, an.testa);
      occhi(2 + Math.round(o * 5), an.testa, 0, 0.06, 0.13, 0.2, 0.02);
      if (o > 0.4) denti(10, an.testa, 0, -0.06, 0.15, 0.05);
      an.braccia = [-1, 1].map(k => { const b = arto(g2, k * 0.24, 1.58, 0.1, 0.035, 0.95); const art = new THREE.Mesh(GT, dentiM); art.scale.set(0.03, 0.14, 0.03); art.position.y = -1.0; art.rotation.x = PI; b.add(art); return b; });
      if (o > 0.3) for (let i = 0; i < 4 + o * 4; i++) { const s = new THREE.Mesh(GT, dentiM); s.scale.set(0.03, 0.12, 0.03); s.position.set(0, 1.2 + i * 0.1, -0.12); s.rotation.x = -1.2; g2.add(s); }
    } else if (tipo === 'ragno') {
      S(0.26, M.pelle, 0, 0.35, 0.15, 1, 0.75, 1.1); S(0.34, M.carne, 0, 0.42, -0.35, 1, 0.85, 1.25);
      occhi(6 + Math.round(o * 8), g2, 0, 0.42, 0.42, 0.3, 0.025);
      an.zampe = [];
      for (let i = 0; i < 8; i++) { const k = i < 4 ? -1 : 1, j = i % 4; const p = new THREE.Group(); p.position.set(k * 0.18, 0.38, 0.3 - j * 0.16); g2.add(p); const a = new THREE.Mesh(GC, M.pelle); a.scale.set(0.025, 0.55, 0.025); a.rotation.z = k * -2.2; p.add(a); const ginocchio = new THREE.Group(); ginocchio.position.set(k * 0.45, 0.32, 0); p.add(ginocchio); const b = new THREE.Mesh(GC, M.pelle); b.scale.set(0.02, 0.75, 0.02); b.rotation.z = k * 0.35; ginocchio.add(b); an.zampe.push({ p, k, j }); }
    } else if (tipo === 'bruto') {
      an.gambe = [-1, 1].map(k => arto(g2, k * 0.25, 0.8, 0, 0.14, 0.8));
      S(0.55, M.pelle, 0, 1.3, 0.05, 1, 1.05, 0.85).rotation.x = 0.4;
      an.testa = new THREE.Group(); an.testa.position.set(0, 1.85, 0.35); g2.add(an.testa);
      S(0.18, M.pelle, 0, 0, 0, 1, 0.9, 1, an.testa); S(0.09, boccaM, 0, -0.06, 0.15, 1.2, 0.8, 0.5, an.testa); denti(8 + Math.round(o * 8), an.testa, 0, -0.06, 0.17, 0.08);
      occhi(2 + Math.round(o * 3), an.testa, 0, 0.06, 0.15, 0.2, 0.025);
      an.braccia = [-1, 1].map(k => { const b = arto(g2, k * 0.62, 1.6, 0.1, 0.12, 1.15); S(0.2, M.carne, 0, -1.2, 0, 1, 1, 1, b); return b; });
      for (let i = 0; i < Math.round(o * 8); i++) S(0.08 + Math.random() * 0.12, M.carne, (Math.random() - 0.5) * 0.9, 1.0 + Math.random() * 0.8, (Math.random() - 0.5) * 0.7);   // i tumori
    } else if (tipo === 'bocca') {
      S(0.5, M.pelle, 0, 1.0, -0.1, 1, 0.9, 1);
      an.mascella = new THREE.Group(); an.mascella.position.set(0, 0.85, 0.15); g2.add(an.mascella);
      S(0.42, M.pelle, 0, 0.32, 0.12, 1, 0.38, 0.9); S(0.38, boccaM, 0, 0.12, 0.15, 1, 0.28, 0.85);
      S(0.4, M.pelle, 0, -0.08, 0.12, 1, 0.3, 0.9, an.mascella);
      const lingua = S(0.16, M.carne, 0, 0.0, 0.25, 0.8, 0.35, 1.6, an.mascella); lingua.rotation.x = 0.3;
      for (let i = 0; i < 12 + Math.round(o * 10); i++) { const a = (i / (12 + o * 10)) * PI - PI / 2, t = new THREE.Mesh(GT, dentiM); t.scale.set(0.03, 0.13, 0.03); t.position.set(Math.sin(a) * 0.38, 0.22, 0.12 + Math.cos(a) * 0.32); t.rotation.x = PI; g2.add(t); const t2 = t.clone(); t2.position.y = 0.0; t2.rotation.x = 0; an.mascella.add(t2); }
      occhi(4 + Math.round(o * 10), g2, 0, 1.45, 0.05, 0.6, 0.03);
      an.gambe = [0, 1, 2, 3].map(i => arto(g2, (i % 2 ? 1 : -1) * 0.3, 0.7, i < 2 ? 0.2 : -0.3, 0.04, 0.72));
    } else if (tipo === 'grappolo') {
      S(0.4, M.carne, 0, 1.0, 0);
      an.organi = [];
      for (let i = 0; i < 6 + Math.round(o * 6); i++) { const a = Math.random() * PI * 2, e = (Math.random() - 0.3) * 1.2; const s = S(0.15 + Math.random() * 0.15, i % 2 ? M.pelle : M.carne, Math.cos(a) * 0.4 * Math.cos(e), 1.0 + Math.sin(e) * 0.45, Math.sin(a) * 0.4 * Math.cos(e)); an.organi.push({ s, s0: s.scale.x, f: Math.random() * 9 }); if (i % 2 === 0) S(0.04, occhioM, s.position.x * 1.35, s.position.y + 0.03, s.position.z * 1.35); }
      an.tentacoli = [0, 1, 2, 3, 4].map(i => { const p = arto(g2, Math.cos(i * 1.26) * 0.3, 0.75, Math.sin(i * 1.26) * 0.3, 0.05, 0.8); p.rotation.x = Math.sin(i * 1.26) * 0.4; p.rotation.z = -Math.cos(i * 1.26) * 0.4; return p; });
    }
    return { radice, corpo: g2, an };
  }
  function animaNemico(n, dt) {
    const an = n.mod.an, t = n.t, v = n.fermo ? 0.3 : 1, f = n.def.v * 3.5 * v;
    if (an.parti.length) an.parti.forEach((p, i) => { p.position.y = p.scale.y + Math.max(0, Math.sin(t * f * 1.5 - i * 0.9)) * 0.06; });
    if (an.gambe) an.gambe.forEach((p, i) => { p.rotation.x = Math.sin(t * f * 1.6 + i * PI) * 0.6 * v; });
    if (an.braccia) an.braccia.forEach((p, i) => { p.rotation.x = n.colpo > 0 ? -1.6 * n.colpo : Math.sin(t * f * 1.6 + i * PI + PI) * 0.5 * v - 0.3; });
    if (an.zampe) an.zampe.forEach(z => { z.p.rotation.y = Math.sin(t * f * 2.2 + z.j * 1.3 + (z.k > 0 ? PI : 0)) * 0.35; z.p.rotation.z = Math.max(0, Math.sin(t * f * 2.2 + z.j * 1.3 + (z.k > 0 ? PI : 0))) * 0.2 * z.k; });
    if (an.testa) an.testa.rotation.z = Math.sin(t * 7.3) * 0.12 + (n.o > 0.5 ? Math.sin(t * 23) * 0.08 : 0);
    if (an.mascella) an.mascella.rotation.x = 0.15 + Math.max(0, Math.sin(t * 3)) * 0.5 + (n.colpo > 0 ? 0.6 : 0);
    if (an.organi) an.organi.forEach(q => { q.s.scale.setScalar(q.s0 * (1 + Math.sin(t * 4 + q.f) * 0.12)); });
    if (an.tentacoli) an.tentacoli.forEach((p, i) => { p.rotation.y = Math.sin(t * 2 + i) * 0.5; });
    n.colpo = Math.max(0, n.colpo - dt * 3);
  }
  function nuovoNemico(tipo, x, z) {
    const def = TIPI[tipo], o = Math.min(1, Math.max(0, (G.onda - 1) / 9));
    const mod = costruisci(tipo, o);
    const sc = 1 + G.onda * 0.015;
    mod.radice.scale.setScalar(sc);
    const hit = new THREE.Mesh(hitGeo, hitM); hit.scale.set(def.largo, def.alto, def.largo); hit.position.y = def.alto / 2; mod.corpo.add(hit);
    mod.radice.position.set(x, 0, z); g.add(mod.radice);
    const n = { tipo, def, mod, hit, x, z, y: 0, hp: def.hp * (1 + (G.onda - 1) * 0.13), t: Math.random() * 9, cd: 0, colpo: 0, o, parete: def.parete ? (x > 0 ? 1 : -1) : 0, sputo: 2 + Math.random() * 2, morto: false, cade: 0, fermo: false, scavalca: 0, v: def.v * (1 + G.onda * 0.025) * (0.85 + Math.random() * 0.3) };
    hit.userData.nem = n;
    nemici.push(n); G.vivi++;
    return n;
  }
  const PZ = new THREE.Vector3(), DIR = new THREE.Vector3();
  function muore(n, dir) {
    if (n.morto) return; n.morto = true; G.vivi--; G.uccisi++;
    G.lumi += n.def.lumi;
    PZ.set(n.x, n.y + n.def.alto * 0.5, n.z);
    E.emetti(PZ, DIR.set(0, 1, 0), hi ? 40 : 20, 3.5, COLORI.ROSSO, 1.2);
    E.chiazza(n.x, n.z, 0.5 + n.def.largo * 0.5);
    A.suono('carne', 0.9);
    // si stacca qualche pezzo e vola
    const pezzi = []; n.mod.corpo.traverse(o => { if (o.isMesh && o !== n.hit) pezzi.push(o); });
    for (let i = 0; i < Math.min(4, pezzi.length); i++) { const p = pezzi[(Math.random() * pezzi.length) | 0]; if (p.parent) E.getta(p, dir || DIR.set(0, 0, 1), true); }
    g.remove(n.mod.radice);
    if (n.def.apre) for (let i = 0; i < 3; i++) nuovoNemico('larva', Math.max(-1.5, Math.min(1.5, n.x + (Math.random() - 0.5))), n.z + (Math.random() - 0.5));
    hud();
  }
  function ferisci(n, danno, p, dir) {
    if (n.morto) return;
    n.hp -= danno; n.colpo = 0.4;
    if (p) { const q = p.clone(); g.worldToLocal(q); E.emetti(q, dir ? DIR.copy(dir).multiplyScalar(-0.5).setY(0.5) : DIR.set(0, 0.6, 0), 8, 2.5, COLORI.ROSSO, 0.8); }
    if (n.hp <= 0) muore(n, dir);
  }

  /* ---- gli sputi delle bocche ---- */
  const sputi = [], sputoM = new THREE.MeshBasicMaterial({ color: 0xb8d83a, toneMapped: false });
  function sputa(n) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), sputoM); m.position.set(n.x, 1.0, n.z); g.add(m); const v = new THREE.Vector3(cam.x - n.x, cam.y - 1.0 + 0.3, cam.z - n.z).normalize().multiplyScalar(9); sputi.push({ m, v, t: 3 }); A.suono('urlo', 0.15); }

  /* ===================== LE ONDATE ===================== */
  function preparaOnda() {
    G.onda++;
    const n = 5 + Math.floor(G.onda * 3.5);
    const tipi = Object.keys(TIPI).filter(k => TIPI[k].da <= G.onda);
    const pesoTot = tipi.reduce((s, k) => s + TIPI[k].peso, 0);
    for (let i = 0; i < n; i++) { let r = Math.random() * pesoTot; let scelto = tipi[0]; for (const k of tipi) { r -= TIPI[k].peso; if (r <= 0) { scelto = k; break; } } G.coda.push(scelto); }
    G.prossima = 120;
    annuncio('ONDATA ' + G.onda, G.onda === 1 ? 'arrivano dal fondo dei cunicoli' : (G.onda % 3 === 0 ? 'qualcosa e\' cambiato in loro' : n + ' cose che camminano'));
    A.suono('urlo', 0.5);
    if (G.onda > 1) { G.lumi += 50 + G.onda * 20; }
    hud();
  }
  function fine() {
    // la lanterna si e' spenta: tutto da capo (le difese restano)
    nemici.forEach(n => { if (!n.morto) { n.morto = true; g.remove(n.mod.radice); } }); nemici.length = 0; G.vivi = 0; G.coda.length = 0;
    annuncio('LA LANTERNA SI E\' SPENTA', 'arrivato fino all\'ondata ' + G.onda + ' · si ricomincia');
    G.onda = 0; G.prossima = 90; lanterna.hp = lanterna.max; G.lumi = Math.max(300, Math.floor(G.lumi / 2)); hud();
  }

  /* ===================== L'INTERFACCIA ===================== */
  const telefono = ctx.touch;
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left));top:max(44px,calc(env(safe-area-inset-top) + 44px));z-index:13;display:none;font:13px Consolas,monospace;color:#e8e0cc;background:rgba(0,0,0,.55);border-left:2px solid #5aff4a;padding:8px 12px;pointer-events:none;line-height:1.45;max-width:min(320px,60vw)';
  document.body.appendChild(box);
  const grande = document.createElement('div'); grande.style.cssText = 'position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:13;display:none;text-align:center;font:bold 42px Consolas,monospace;color:#c4211c;letter-spacing:.2em;text-shadow:0 0 18px #000;pointer-events:none;transition:opacity .8s';
  document.body.appendChild(grande);
  function annuncio(t, sotto) { grande.innerHTML = t + (sotto ? `<div style="font:16px Consolas,monospace;letter-spacing:.05em;color:#e8e0cc;margin-top:6px">${sotto}</div>` : ''); grande.style.display = 'block'; grande.style.opacity = 1; clearTimeout(grande._t); grande._t = setTimeout(() => { grande.style.opacity = 0; }, 3200); }
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function hud() {
    const lp = Math.max(0, lanterna.hp / lanterna.max);
    const costr = G.costr ? `<div style="margin-top:6px;color:#9dff3a">costruisci: <b>${NOMI_COSE[G.costr]}</b> ×${G.inv[G.costr]}<br><span style="opacity:.7">${telefono ? 'COSTRUISCI cambia · METTI mette' : 'B cambia · F mette'}</span></div>` : `<div style="opacity:.55;margin-top:4px">${telefono ? 'COSTRUISCI: sacchi, torrette, trappole…' : 'B: costruisci · F: riprendi la torretta che guardi'}</div>`;
    box.innerHTML = `<b style="color:#8aff6a;letter-spacing:.15em">LUCIDUS</b> · ondata ${G.onda}<br>` +
      (G.coda.length || G.vivi ? `<span style="color:#ff5a4a">nemici: ${G.vivi + G.coda.length}</span> · ` : '') + `prossima: ${mmss(G.prossima)}<br>` +
      `lumi: <b style="color:#c8f040">${G.lumi}</b><br>` +
      `<span style="opacity:.7">lanterna</span> <i style="display:inline-block;vertical-align:middle;width:110px;height:6px;background:rgba(255,255,255,.12)"><i style="display:block;height:100%;width:${lp * 100}%;background:${lp > 0.3 ? '#5aff4a' : '#ff3a2a'}"></i></i>` + costr;
  }
  // i tasti del telefono: costruisci e metti (a sinistra, sopra la levetta)
  const tasti = document.createElement('div'); tasti.style.cssText = 'position:fixed;left:max(18px,env(safe-area-inset-left));bottom:max(180px,calc(env(safe-area-inset-bottom) + 180px));z-index:14;display:none;flex-direction:column;gap:10px';
  const tasto = (txt) => { const b = document.createElement('div'); b.textContent = txt; b.style.cssText = 'padding:10px 12px;border-radius:10px;font:600 12px Consolas,monospace;color:#e8ffe0;background:rgba(40,120,30,.3);border:1.5px solid rgba(160,255,140,.55);touch-action:none;user-select:none;-webkit-user-select:none;text-align:center'; tasti.appendChild(b); return b; };
  const tCostr = tasto('COSTRUISCI'), tMetti = tasto('METTI');
  document.body.appendChild(tasti);
  const ciclaCostr = () => {
    const disp = COSE.filter(k => G.inv[k] > 0);
    if (!disp.length) { G.costr = null; mostraFantasma(null); say('non hai niente da costruire: compra dall\'uomo lanterna, alla cassa'); hud(); return; }
    const i = G.costr ? disp.indexOf(G.costr) : -1;
    G.costr = i + 1 < disp.length ? disp[i + 1] : null;
    mostraFantasma(G.costr); hud();
  };
  const azione = () => { if (G.costr) { metti(G.costr); if (!G.inv[G.costr]) { G.costr = null; mostraFantasma(null); hud(); } } else if (!riprendi()) say('guarda una torretta o dei sacchi per riprenderli · B per costruire'); };
  tCostr.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); ciclaCostr(); });
  tMetti.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); azione(); });
  let attivo = false;
  addEventListener('keydown', e => { if (!attivo || negozioAperto) return; if (e.code === 'KeyB') ciclaCostr(); else if (e.code === 'KeyF') azione(); });

  /* ---- il negozio dell'uomo lanterna ---- */
  const NEGOZIO = [
    { cat: 'armi', id: 'pistola', nome: 'pistola', desc: 'otto colpi · tasto 2', prezzo: 120, arma: true },
    { cat: 'armi', id: 'fucile', nome: 'fucile a pompa', desc: 'due colpi, larghi · tasto 1', prezzo: 260, arma: true },
    { cat: 'armi', id: 'katana', nome: 'katana', desc: 'taglia gli arti · tasto 3', prezzo: 180, arma: true },
    { cat: 'armi', id: 'mitra', nome: 'mitra', desc: 'trenta colpi, tieni premuto · tasto 4', prezzo: 480, arma: true },
    { cat: 'armi', id: 'cecchino', nome: 'fucile di precisione', desc: 'cinque colpi enormi · tasto 5', prezzo: 650, arma: true },
    { cat: 'costruire', id: 'sacchi', nome: 'sacchi di sabbia ×3', desc: 'una barricata bassa: i ragni ci passano sopra', prezzo: 45, da: 3 },
    { cat: 'costruire', id: 'mattoni', nome: 'mattoni ×2', desc: 'un muro alto · o rifai un muro rotto dei cunicoli', prezzo: 70, da: 2 },
    { cat: 'difese', id: 'torretta', nome: 'torretta', desc: 'spara da sola · si riprende e si sposta (F)', prezzo: 320 },
    { cat: 'difese', id: 'trappola', nome: 'trappola a punte', desc: 'chi ci passa sopra sanguina', prezzo: 90 },
    { cat: 'difese', id: 'buca', nome: 'buca', desc: 'ci cadono dentro: sei, poi e\' piena', prezzo: 140 },
    { cat: 'difese', id: 'robot', nome: 'robot', desc: 'ti segue e spara a quello che si muove', prezzo: 450 },
    { cat: 'aiuto', id: 'cura', nome: 'cerotti', desc: 'la vita torna piena', prezzo: 60 },
    { cat: 'aiuto', id: 'olio', nome: 'olio per la lanterna', desc: '+400 alla lanterna grande', prezzo: 150 }
  ];
  let negozioAperto = null;
  const BATTUTE = ['«benvenuto. qui dentro si vende tutto quello che serve per non morire. fuori, no.»', '«la luce che porto in testa non e\' mia. me l\'hanno prestata.»', '«quelli dei cunicoli non hanno fame. hanno abitudine.»', '«ogni due minuti. puntuali come le consegne.»', '«piu\' scendi, piu\' i muri si ricordano di essere stati vivi.»'];
  function apriNegozio() {
    if (negozioAperto) return;
    if (document.pointerLockElement) document.exitPointerLock();
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(0,6,0,.55);padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom))';
    const righe = NEGOZIO.map((it, i) => {
      const preso = it.arma && A.armi[it.id] && A.armi[it.id].presa;
      const n = G.inv[it.id];
      return `<button type="button" data-i="${i}" ${preso ? 'disabled' : ''} style="display:grid;grid-template-columns:1fr auto;gap:2px 10px;width:100%;text-align:left;font:inherit;color:#e8e0cc;background:rgba(20,30,20,.7);border:1px solid rgba(140,255,120,.25);padding:8px 10px;cursor:pointer;touch-action:manipulation;${preso ? 'opacity:.4;cursor:default' : ''}"><b>${it.nome}${n != null && n > 0 ? ` <span style="color:#9dff3a">(hai ${n})</span>` : ''}</b><b style="color:#c8f040">${preso ? 'tua' : it.prezzo + ' lumi'}</b><span style="opacity:.65;font-size:12px;grid-column:1/3">${it.desc}</span></button>`;
    });
    let cat = '';
    const html = NEGOZIO.map((it, i) => { const h = (it.cat !== cat ? `<div style="margin:10px 0 4px;color:#8aff6a;letter-spacing:.2em;font-size:11px">${it.cat.toUpperCase()}</div>` : '') + righe[i]; cat = it.cat; return h; }).join('');
    w.innerHTML = `<div style="width:min(560px,100%);max-height:100%;display:flex;flex-direction:column;background:#0a100a;border:1px solid rgba(140,255,120,.35);box-shadow:0 0 40px rgba(90,255,74,.15);font:14px Consolas,monospace;color:#e8e0cc">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid rgba(140,255,120,.2)"><span><b style="color:#8aff6a">L'UOMO LANTERNA</b> · la cassa</span><span>lumi: <b data-lumi style="color:#c8f040">${G.lumi}</b> <button type="button" data-chiudi style="margin-left:10px;font:inherit;color:#e8e0cc;background:none;border:1px solid rgba(235,228,209,.35);padding:3px 12px;cursor:pointer">esci ✕</button></span></div>
      <div style="padding:8px 14px;font-style:italic;opacity:.8">${BATTUTE[(Math.random() * BATTUTE.length) | 0]}</div>
      <div style="overflow-y:auto;padding:0 14px 10px;-webkit-overflow-scrolling:touch">${html}
        <button type="button" data-onda style="margin-top:12px;width:100%;font:inherit;color:#fff;background:rgba(160,20,15,.45);border:1px solid #ff5a3c;padding:10px;cursor:pointer;touch-action:manipulation">fai partire subito la prossima ondata (+${30 + G.onda * 10} lumi)</button>
      </div></div>`;
    document.body.appendChild(w);
    ctx.onWindowOpen && ctx.onWindowOpen();
    const voce = window.Storia ? window.Storia.apri(() => chiudiNegozio(true)) : null;
    const esc = e => { if (e.key === 'Escape') chiudiNegozio(); };
    addEventListener('keydown', esc);
    negozioAperto = { w, voce, esc };
    w.querySelector('[data-chiudi]').addEventListener('click', () => chiudiNegozio());
    w.addEventListener('click', e => { if (e.target === w) chiudiNegozio(); });
    w.querySelector('[data-onda]').addEventListener('click', () => { G.lumi += 30 + G.onda * 10; chiudiNegozio(); preparaOnda(); });
    w.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => compra(NEGOZIO[+b.dataset.i], b)));
  }
  function compra(it, b) {
    if (G.lumi < it.prezzo) { say('«non bastano. torna con piu\' lumi.»'); b.style.borderColor = '#ff3a2a'; setTimeout(() => { b.style.borderColor = 'rgba(140,255,120,.25)'; }, 500); return; }
    G.lumi -= it.prezzo;
    if (it.arma) { A.prendi(it.id); b.disabled = true; b.style.opacity = 0.4; }
    else if (it.id === 'cura') { A.vita = 100; A.hud(); say('la vita e\' piena'); }
    else if (it.id === 'olio') { lanterna.hp = Math.min(lanterna.max, lanterna.hp + 400); say('la lanterna arde di piu\''); }
    else { G.inv[it.id] += it.da || 1; say('preso: ' + it.nome + ' · nei cunicoli, ' + (telefono ? 'COSTRUISCI e METTI' : 'B e F') + ' per metterlo'); }
    A.suono('caricatore', 0.6);
    const l = negozioAperto && negozioAperto.w.querySelector('[data-lumi]'); if (l) l.textContent = G.lumi;
    const n = G.inv[it.id]; if (n != null) { const s = b.querySelector('b'); if (s) s.innerHTML = `${it.nome} <span style="color:#9dff3a">(hai ${n})</span>`; }
    hud();
  }
  function chiudiNegozio(daStoria) {
    if (!negozioAperto) return;
    const { w, voce, esc } = negozioAperto; negozioAperto = null;
    removeEventListener('keydown', esc);
    if (voce && daStoria !== true && window.Storia) window.Storia.chiuso(voce);
    w.remove(); ctx.onWindowClose && ctx.onWindowClose();
  }
  const nUomo = { id: 'cassa', label: 'l\'uomo lanterna', view: view(at(-5.2, 1.6, -1.8), at(-5.2, 1.8, -4.5)) }; nodes.push(nUomo);
  uomo.traverse(o => { if (o.isMesh) interact.push({ mesh: o, label: 'l\'uomo lanterna · compra', view: nUomo.view, action: apriNegozio }); });
  interact.push({ mesh: cassa, label: 'la cassa · compra', view: nUomo.view, action: apriNegozio });

  /* ===================== I ROBOT, LE TORRETTE ===================== */
  function nuovoRobot(x, z) { const m = modello('robot'); m.position.set(x, 0, z); g.add(m); robot.push({ g: m, x, z, hp: 200, cd: 0, t: 0 }); A.suono('carrello', 0.6); say('il robot si accende: ti segue e spara'); }
  const traccianti = [];
  const tracM = new THREE.LineBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 12; i++) { const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]); const l = new THREE.Line(geo, tracM); l.visible = false; l.frustumCulled = false; l.raycast = () => { }; g.add(l); traccianti.push({ l, t: 0 }); }
  let trI = 0;
  function traccia(a, b) { const tr = traccianti[trI]; trI = (trI + 1) % traccianti.length; const p = tr.l.geometry.attributes.position; p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, b.x, b.y, b.z); p.needsUpdate = true; tr.l.visible = true; tr.t = 0.06; }
  function piuVicino(x, z, R) { let best = null, bd = R; for (const n of nemici) { if (n.morto || n.cade) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } } return best; }
  const A3 = new THREE.Vector3(), B3 = new THREE.Vector3();

  /* ===================== LA STANZA PER LE ARMI ===================== */
  const stanza = {
    g, effetti: E, ostacoli,
    bersagli: () => nemici.filter(n => !n.morto).map(n => n.hit),
    colpisci: (m, p, d, forza, taglio) => { const n = m.userData.nem; if (n) ferisci(n, forza * 12 * (taglio ? 1.5 : 1), p, d); },
    impatto: (p, h) => {
      E.emetti(p, new THREE.Vector3(0, 0.5, 0), 5, 1.8, COLORI.SCINTILLA, 1.2);
      const mu = h && h.object && h.object.userData.muro;
      if (mu && !mu.rotto) { mu.hp -= 9; E.emetti(p, new THREE.Vector3(-mu.k, 0.3, 0), 4, 2, mu.tier >= 2 && mu.m.material !== mattoniM ? COLORI.ROSSO : COLORI.POLVERE, 1); if (mu.hp <= 0) rompiMuro(mu); }
    },
    rinasciQui: true,
    rinasci: () => { ctx.viaggio.place(at(0, 1.6, 3.5), 0, 0); say('sei di nuovo nel supermercato. la lanterna e\' ancora accesa?'); }
  };

  /* ===================== IL TEMPO CHE PASSA ===================== */
  const nebbia = new THREE.Fog(0x070303, 3, 26);
  let nebbiaPrima = null, ostT = 0, cullT = 0, hudT = 0, parlaT = 0, battutaI = 0;
  const camL = new THREE.Vector3();
  const torcia = new THREE.PointLight(0xffe0b0, 6, 14, 1.5); g.add(torcia);
  const entry = view(at(0, 1.6, 5.2), at(0, 1.5, 0));
  const nIngresso = { id: 'ingresso', label: 'l\'ascensore', view: entry }; nodes.push(nIngresso);

  window.__lucidus = { G, cose, nemici, robot, muri, preparaOnda, metti, nuovoNemico, lanterna };   // per le prove dalla console
  return {
    Y, group: g, interact, nodes, colliders, entry, libero,
    benvenuto: 'lucidus. il supermercato. l\'uomo lanterna e\' alla cassa: compra, poi difendi la lanterna',
    bounds: { x0: -SX, x1: SX, z0: -1e4, z1: SZ },
    attiva(v) {
      attivo = v;
      if (v) {
        nebbiaPrima = scene.fog; scene.fog = nebbia; A.stanza = stanza; A.mostra(true);
        if (!Object.values(A.armi).some(a => a.presa)) A.prendi('pistola');
        box.style.display = 'block'; tasti.style.display = telefono ? 'flex' : 'none'; hud();
        if (G.onda === 0 && !G.visto) { G.visto = true; setTimeout(() => annuncio('LUCIDUS', 'la prima ondata fra ' + mmss(G.prossima) + ' · compra alla cassa, poi esci nei cunicoli'), 1200); }
      } else {
        scene.fog = nebbiaPrima; if (A.stanza === stanza) A.stanza = null; A.mostra(false);
        box.style.display = 'none'; tasti.style.display = 'none'; grande.style.display = 'none'; chiudiNegozio(); G.costr = null; mostraFantasma(null);
      }
    },
    update(t, dt, camera) {
      if (!g.visible) return;
      camL.copy(camera.position); g.worldToLocal(camL); cam.copy(camL);
      A.update(t, dt); E.update(dt);
      torcia.position.set(camL.x, camL.y + 0.2, camL.z);
      const inCunicolo = camL.z < Z0;
      const prof = Math.max(0, Z0 - camL.z), tier = tierDi(prof);
      // la nebbia: nel negozio si vede lontano, nei cunicoli no; piu' in fondo, piu' rossa
      nebbia.far += ((inCunicolo ? 24 - tier * 2 : 60) - nebbia.far) * Math.min(1, dt * 2);
      nebbia.color.setRGB(0.03 + tier * 0.03, 0.012, 0.012);
      torcia.intensity = inCunicolo ? 7 : 2;

      // i cunicoli si allungano davanti a te
      if (camL.z < fondoZ() + 50) for (let k = 0; k < 3; k++) nuovoSegmento();
      cullT -= dt;
      if (cullT <= 0) { cullT = 0.3; for (const s of segmenti) s.sg.visible = Math.abs(s.zc - camL.z) < 48; }
      ostT -= dt;
      if (ostT <= 0) { ostT = 0.25; ostacoli.length = 0; ostacoliFissi.forEach(o => ostacoli.push(o)); for (const s of segmenti) if (Math.abs(s.zc - camL.z) < 40) s.mesh.forEach(m => { if (m.visible) ostacoli.push(m); }); }

      // il supermercato: i neon, l'uomo lanterna
      luciN[1].intensity = (Math.sin(t * 17) > 0.92 && Math.random() < 0.5) ? 1.5 : (hi ? 6 : 8);
      uomo.userData.fiamma.scale.set(1 + Math.sin(t * 9) * 0.1, 1.6 + Math.sin(t * 13) * 0.2, 1);
      uomo.userData.luce.intensity = 4.5 + Math.sin(t * 11) * 0.8;
      uomo.userData.testa.rotation.y = Math.atan2(camL.x - uomo.position.x, camL.z - uomo.position.z) * 0.6;
      parlaT -= dt;
      if (!inCunicolo && parlaT <= 0 && Math.hypot(camL.x - uomo.position.x, camL.z - uomo.position.z) < 4) { parlaT = 25; say(BATTUTE[battutaI++ % BATTUTE.length]); }
      // la lanterna grande: piu' e' ferita, piu' trema
      const lp = lanterna.hp / lanterna.max;
      lanterna.luce.intensity = 2 + lp * 5 + (lp < 0.3 ? Math.random() * 3 : 0);
      lanterna.cuore.scale.set(0.6 + lp * 0.5, (0.6 + lp * 0.5) * 1.5, 0.6 + lp * 0.5);
      lanterna.cuore.material.color.setRGB(0.5 + (1 - lp) * 0.5, 0.4 + lp * 0.6, 0.3);

      // i cunicoli: le lampadine, gli organi che pulsano
      lampadine.forEach(q => { if (!q.sg.visible) return; q.f -= dt; if (q.f <= 0) { q.on = Math.random() < 0.8; q.f = q.on ? 0.1 + Math.random() * 2 : 0.05 + Math.random() * 0.3; } q.b.material.emissiveIntensity = q.on ? 2.2 : 0.1; });
      organi.forEach(q => { if (!q.sg.visible) return; const k = 1 + Math.sin(t * 2.6 + q.f) * 0.07; q.o.scale.set(q.s0.x * k, q.s0.y * k, q.s0.z * k); });
      // i sacchi di lumi nelle stanzette
      sacchiLumi.forEach(s => { if (s.preso) return; s.m.rotation.y += dt; if (Math.hypot(camL.x - s.x, camL.z - s.z) < 1.1) { s.preso = true; s.m.visible = false; G.lumi += s.val; A.suono('caricatore', 0.8); say('un sacco di lumi: +' + s.val); hud(); } });

      // il fantasma di quello che stai costruendo
      if (fantasma && G.costr) { const d = dovePosso(G.costr); fantasma.position.set(d.x, 0, d.z); fantasma.rotation.y = d.ry || 0; fantasmaM.color.set(d.ok ? 0x5aff4a : 0xff3a2a); }

      // le ondate: il conto alla rovescia, poi escono dal fondo
      G.prossima -= dt; if (G.prossima <= 0) preparaOnda();
      G.spawnT -= dt;
      const maxVivi = hi ? 40 : 24;
      if (G.coda.length && G.spawnT <= 0 && G.vivi < maxVivi) {
        G.spawnT = Math.max(0.35, 2.0 - G.onda * 0.1);
        const zS = Math.max(fondoZ() + 3, Z0 - Math.min(86, 46 + G.onda * 4));
        nuovoNemico(G.coda.shift(), (Math.random() - 0.5) * 2.6, zS + Math.random() * 3);
      }

      /* ---- i nemici ---- */
      for (let i = nemici.length - 1; i >= 0; i--) {
        const n = nemici[i];
        if (n.morto) { nemici.splice(i, 1); continue; }
        n.t += dt;
        // la buca: si cade
        if (n.cade) { n.cade += dt; n.y -= dt * (2 + n.cade * 6); n.mod.radice.position.y = n.y; n.mod.radice.rotation.x += dt * 2; if (n.cade > 1.2) { muore(n); } continue; }
        const dxp = camL.x - n.x, dzp = camL.z - n.z, dp = Math.hypot(dxp, dzp);
        // chi attaccare: tu se sei vicino, un robot vicino, altrimenti la lanterna
        let tx = 0, tz = LZ - 0.6, bersaglio = 'lanterna';
        if (inCunicolo && dp < 10) { tx = camL.x; tz = camL.z; bersaglio = 'te'; }
        else { for (const r of robot) { if (Math.hypot(r.x - n.x, r.z - n.z) < 4) { tx = r.x; tz = r.z; bersaglio = r; break; } } }
        let dx = tx - n.x, dz = tz - n.z; const dd = Math.hypot(dx, dz) || 1;
        n.fermo = false;
        const portata = 0.9 + n.def.largo * 0.5;
        if (bersaglio === 'te' && dp < portata + 0.3) {
          n.fermo = true; n.cd -= dt; if (n.cd <= 0) { n.cd = 1.0; n.colpo = 1; A.danneggia(n.def.dmg * (1 + G.onda * 0.05)); }
        } else if (bersaglio !== 'te' && bersaglio !== 'lanterna' && dd < portata) {
          n.fermo = true; n.cd -= dt; if (n.cd <= 0) { n.cd = 1.0; n.colpo = 1; bersaglio.hp -= n.def.dmg; }
        } else if (bersaglio === 'lanterna' && n.z > Z0 - 0.9) {
          n.fermo = true; n.cd -= dt; if (n.cd <= 0) { n.cd = 1.0; n.colpo = 1; lanterna.hp -= n.def.dmg * 2.5; hud(); if (lanterna.hp <= 0) { fine(); break; } }
        } else {
          dx /= dd; dz /= dd;
          const passo = n.v * dt * (n.trappola ? 0.45 : 1);
          let nx = n.x + dx * passo, nz = n.z + dz * passo;
          if (n.parete) { nx = n.parete * (W / 2 - 0.15); if (bersaglio === 'te' && dp < 2.6) n.parete = 0; }   // i ragni stanno sui muri; vicino a te scendono
          // le barricate: chi sale ci passa sopra, gli altri ci girano intorno o le rompono
          let blocco = null;
          if (!n.parete) for (const c of cose) { if (c.tipo !== 'sacchi' && c.tipo !== 'mattoni' && c.tipo !== 'torretta') continue; if (Math.abs(nx - c.x) < c.w + 0.25 && Math.abs(nz - c.z) < c.d + 0.3) { blocco = c; break; } }
          if (blocco && (n.def.sale || n.def.parete || n.o > 0.6) && blocco.tipo !== 'torretta') { n.scavalca = blocco.h + 0.15; n.x = nx; n.z = nz; }
          else if (blocco) {
            // di lato: c'e' spazio?
            const lato = n.x < blocco.x ? -1 : 1, xl = blocco.x + lato * (blocco.w + 0.45);
            if (Math.abs(xl) < W / 2 - 0.25) { n.x += Math.sign(xl - n.x) * passo; }
            else { const altro = blocco.x - lato * (blocco.w + 0.45); if (Math.abs(altro) < W / 2 - 0.25) n.x += Math.sign(altro - n.x) * passo; else { n.fermo = true; n.cd -= dt; if (n.cd <= 0) { n.cd = 1.0; n.colpo = 1; blocco.hp -= n.def.dmg * (n.def.sfonda || 1) * 2; if (blocco.hp <= 0) togli(blocco, true); } } }
          } else { n.x = nx; n.z = nz; n.scavalca = 0; }
          if (n.z < Z0) n.x = Math.max(-(W / 2 - 0.3), Math.min(W / 2 - 0.3, n.x));
          // la bocca sputa da lontano
          if (n.def.sputa && bersaglio === 'te' && dp < 14 && dp > 2.5) { n.sputo -= dt; if (n.sputo <= 0) { n.sputo = 2.5 + Math.random(); sputa(n); } }
          if (n.def.parete && !n.parete && dp > 4) n.parete = n.x > 0 ? 1 : -1;
        }
        // le trappole e le buche (solo per chi cammina per terra)
        n.trappola = false;
        if (!n.parete && !n.scavalca) for (const c of cose) {
          if (c.tipo === 'trappola' && Math.abs(n.x - c.x) < 0.75 && Math.abs(n.z - c.z) < 0.75) { n.trappola = true; n.hp -= 30 * dt; if (Math.random() < dt * 6) E.emetti(PZ.set(n.x, 0.2, n.z), DIR.set(0, 1, 0), 3, 1.5, COLORI.ROSSO, 1); if (n.hp <= 0) { muore(n); break; } }
          if (c.tipo === 'buca' && c.usi < 6 && Math.hypot(n.x - c.x, n.z - c.z) < 0.6 && n.tipo !== 'bruto') { n.cade = 0.001; c.usi++; if (c.usi >= 6) c.g.children[0].material = rocciaM; A.suono('urlo', 0.25); break; }
        }
        if (n.morto || n.cade) continue;
        // si separano un poco l'uno dall'altro
        for (let j = 0; j < nemici.length; j++) { const m = nemici[j]; if (m === n || m.morto) continue; const ex = n.x - m.x, ez = n.z - m.z, e = Math.hypot(ex, ez); if (e > 0 && e < 0.55) { n.x += ex / e * (0.55 - e) * 0.5; n.z += ez / e * (0.55 - e) * 0.5; } }
        // dove sta il corpo: per terra, sopra una barricata, sul muro
        const R = n.mod.radice;
        const yT = n.parete ? 1.5 : (n.scavalca || 0);
        n.y += (yT - n.y) * Math.min(1, dt * 6);
        R.position.set(n.x, n.y, n.z);
        R.rotation.z += ((n.parete ? n.parete * PI / 2 : 0) - R.rotation.z) * Math.min(1, dt * 8);
        const ang = Math.atan2(dx, dz);
        n.mod.corpo.rotation.y = n.parete ? (dz > 0 ? 0 : PI) : ang;
        animaNemico(n, dt);
      }
      if (G.vivi < 0) G.vivi = 0;

      /* ---- gli sputi ---- */
      for (let i = sputi.length - 1; i >= 0; i--) { const s = sputi[i]; s.t -= dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.distanceTo(camL) < 0.6) { A.danneggia(9); s.t = 0; } if (s.t <= 0 || s.m.position.y < 0) { g.remove(s.m); sputi.splice(i, 1); } }

      /* ---- le torrette ---- */
      for (const c of cose) {
        if (c.tipo !== 'torretta') continue;
        const n = piuVicino(c.x, c.z, 13); c.cd -= dt;
        if (!n) continue;
        const testa = c.g.userData.testa; testa.rotation.y = Math.atan2(n.x - c.x, n.z - c.z);
        if (c.cd <= 0) { c.cd = 0.22; A3.set(c.x, 1.02, c.z); B3.set(n.x, n.y + n.def.alto * 0.55, n.z); traccia(A3, B3); ferisci(n, 9, null, null); if (Math.hypot(camL.x - c.x, camL.z - c.z) < 14) A.suono('pistola', 0.08); }
        // chi gli sta addosso la rompe
        for (const m of nemici) if (!m.morto && Math.hypot(m.x - c.x, m.z - c.z) < 0.9) { c.hp -= m.def.dmg * dt; if (c.hp <= 0) { togli(c, true); say('una torretta e\' stata distrutta'); break; } }
      }
      /* ---- i robot ---- */
      for (let i = robot.length - 1; i >= 0; i--) {
        const r = robot[i]; r.t += dt; r.cd -= dt;
        if (r.hp <= 0) { E.emetti(PZ.set(r.x, 1, r.z), DIR.set(0, 1, 0), 40, 3, COLORI.SCINTILLA, 1.3); A.suono('tonfo', 0.9); g.remove(r.g); robot.splice(i, 1); say('un robot e\' andato'); continue; }
        const n = piuVicino(r.x, r.z, 14);
        let tx, tz, ferma = 2.2;
        if (n) { tx = n.x; tz = n.z; ferma = 5; } else { tx = camL.x; tz = camL.z + 1.6; }
        const dx = tx - r.x, dz = tz - r.z, d = Math.hypot(dx, dz);
        if (d > ferma) { const nx = r.x + dx / d * 1.8 * dt, nz = r.z + dz / d * 1.8 * dt; if (libero(nx, nz)) { r.x = nx; r.z = nz; } r.g.userData.gambe.forEach((p, k) => { p.rotation.x = Math.sin(r.t * 9 + k * PI) * 0.5; }); }
        r.g.position.set(r.x, 0, r.z); r.g.rotation.y = Math.atan2(dx, dz);
        if (n && d < 9 && r.cd <= 0) { r.cd = 0.4; A3.set(r.x, 1.05, r.z); B3.set(n.x, n.y + n.def.alto * 0.55, n.z); traccia(A3, B3); ferisci(n, 7, null, null); if (Math.hypot(camL.x - r.x, camL.z - r.z) < 14) A.suono('pistola', 0.1); }
      }
      traccianti.forEach(tr => { if (tr.t > 0) { tr.t -= dt; if (tr.t <= 0) tr.l.visible = false; } });

      hudT -= dt; if (hudT <= 0) { hudT = 0.5; hud(); }
    }
  };
}
