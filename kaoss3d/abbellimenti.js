/* =========================================================
   GLI ABBELLIMENTI DI FUORI — l'upscaling curato di tutta la mappa, solo da vedere.
   Nessuna meccanica: niente si rompe, niente si sale, niente quest.
   · le strade della citta' alta come la valle: marciapiedi col cordolo, le targhe delle vie
   · le facciate: i pluviali, i fasci di cavi, le insegne a bandiera al neon (qualcuna
     sfarfalla), le saracinesche coi graffiti
   · i cavi tesi fra i palazzi, i panni stesi che il vento muove
   · i tetti pieni: comignoli, antenne, serbatoi d'acqua, parabole; le luci rosse sui piu' alti
   · lo sporco: le pozze (la pioggia le increspa), le erbacce, le crepe, la carta nel vento
   · il cyberpunk: gli ologrammi (un punto di riferimento per zona), il traliccio del mercato,
     il vapore dai tombini, i droni
   · la luce: le finestre si accendono col tramonto; la nebbia e il colore cambiano piano da zona a zona
   · i passi: su cosa cammini (asfalto, sampietrini, ferro, pozze)
   · il controllo: nessun palazzo sospeso nel vuoto (si contano, e si sistemano con lo zoccolo)
   Tutto fuso a tessere (cantiere) o a istanze: poche chiamate di disegno, nessuna luce vera.
   Tutto col dt dell'update: il menu Esc ferma anche il vento.
   ========================================================= */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SALA } from './edward.js';

export function abbellisci(D) {
  const { g, hi, impronte, dentro, libero, terra, quotaSuolo, colliders, ostacoli, vista, CITTA, MERCATO, EDWARD, YE, TOMBINI, FX, PX, cantiere, scatola, cilindro, sposta, pulisci, MAT, T, nebbia, scene, porte } = D;
  const telefono = !hi;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  let seme = 5517; const r = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
  const tela = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const nulla = () => { };
  const C = cantiere(96);   // tessere grandi: tante cose piccole, poche chiamate di disegno
  const DUM = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), colT = new THREE.Color();

  /* ---------------- dove: le strade, le facciate che danno su una strada ---------------- */
  const OSSA = [-58.2, -20, -3.2, 3.2], CORTILE = [-7.5, 7.5, 43, 57], MANIFESTI = [-2.2, 2.2, 19, 43.5], PIAZZA = [-20, 20, -14, 20];
  const VIE_ALTE = [...CITTA, ...MERCATO, OSSA, CORTILE, MANIFESTI];
  const VIE_VALLE = EDWARD.slice(0, 7);
  const VIE = [...VIE_ALTE, PIAZZA, ...VIE_VALLE];
  const occupato = [];   // i punti gia' presi (niente si compenetra)
  const vicinoPorta = (x, z, R) => (porte || []).some(p => Math.hypot(p.porta.x - x, p.porta.z - z) < R);
  const lontanoDa = (x, z, R) => !occupato.some(o => Math.hypot(o[0] - x, o[1] - z) < R + o[2]) && !TOMBINI.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2) && !vicinoPorta(x, z, 2.6);
  const facce = [];
  impronte.forEach(k => {
    if (!k.h) return;
    [[0, 1, k.w], [0, -1, k.w], [1, 0, k.d], [-1, 0, k.d]].forEach(([nx, nz, L]) => {
      const lx = nx * k.w / 2, lz = nz * k.d / 2, wnx = k.c * nx + k.s * nz, wnz = -k.s * nx + k.c * nz;
      const px = k.x + k.c * lx + k.s * lz, pz = k.z - k.s * lx + k.c * lz;
      if (!dentro(px + wnx * 1.6, pz + wnz * 1.6) || Math.abs(terra(px + wnx * 1.6, pz + wnz * 1.6) - k.y0) > 0.4) return;
      if (!dentro(px + wnx * 3.2, pz + wnz * 3.2)) return;   // la strada davanti: almeno tre metri
      facce.push({ k, wnx, wnz, px, pz, L, ry: Math.atan2(wnx, wnz), tx: -wnz, tz: wnx, y: k.y0 });
    });
  });
  const suFaccia = (f, u, sp) => [f.px + f.tx * u + f.wnx * sp, f.pz + f.tz * u + f.wnz * sp];
  const mescola = a => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- i marciapiedi col cordolo (quartiere dei neon, mercato): solo lungo i muri ---------------- */
  const marc = (x0, x1, z0, z1, lungoX, lato) => {
    const L = lungoX ? x1 - x0 : z1 - z0; let inizio = null;
    const chiudi = fine => { if (inizio == null || fine - inizio < 1.5) { inizio = null; return; } const m = (inizio + fine) / 2, len = fine - inizio;
      if (lungoX) { const z = lato < 0 ? z0 + 0.55 : z1 - 0.55; C.add(scatola(len, 0.1, 1.1, x0 + m, 0.05, z, 0, 0, 0, 1 / 2), MAT.cem2); C.add(scatola(len, 0.14, 0.16, x0 + m, 0.07, lato < 0 ? z0 + 1.1 : z1 - 1.1), MAT.cem); }
      else { const x = lato < 0 ? x0 + 0.55 : x1 - 0.55; C.add(scatola(1.1, 0.1, len, x, 0.05, z0 + m, 0, 0, 0, 1 / 2), MAT.cem2); C.add(scatola(0.16, 0.14, len, lato < 0 ? x0 + 1.1 : x1 - 1.1, 0.07, z0 + m), MAT.cem); }
      inizio = null; };
    for (let u = 0.5; u < L - 0.5; u += 0.5) {
      const x = lungoX ? x0 + u : (lato < 0 ? x0 - 0.6 : x1 + 0.6), z = lungoX ? (lato < 0 ? z0 - 0.6 : z1 + 0.6) : z0 + u;
      const sx = lungoX ? x : (lato < 0 ? x0 + 0.5 : x1 - 0.5), sz = lungoX ? (lato < 0 ? z0 + 0.5 : z1 - 0.5) : z;
      const muro = !dentro(x, z) && !TOMBINI.some(([tx, tz]) => Math.hypot(tx - sx, tz - sz) < 1.2) && !vicinoPorta(sx, sz, 1.4);
      if (muro && inizio == null) inizio = u; else if (!muro && inizio != null) chiudi(u);
    }
    chiudi(L - 0.5);
  };
  [...CITTA, ...MERCATO].forEach(([a, b, c, e]) => { const lungoX = b - a > e - c; if (Math.min(b - a, e - c) < 4.5) return; marc(a, b, c, e, lungoX, -1); marc(a, b, c, e, lungoX, 1); });

  /* ---------------- le targhe delle vie: il palo, la targa smaltata blu (due facce) ---------------- */
  const NOMI_VIE = [['VIA DEI MANIFESTI', 1.85, 42.6, 0], ['VIA DELLE OSSA', -21.2, 2.75, Math.PI / 2], ['VIA DEL CORTILE', 8.6, 52.55, 0], ['VIA BASSA', 16.2, 32.55, 0], ['VIALE OVEST', 36.45, 34.5, Math.PI / 2], ['VIALE EST', 61.55, 34.5, Math.PI / 2], ['VIA ALTA', 42.5, 74.55, 0], ['STRADA A', -35.95, 4.2, Math.PI / 2], ['STRADA B', -49.95, 4.2, Math.PI / 2], ['LA TRAVERSA', -31.45, 26.55, Math.PI / 2], ['VICOLO DEI NEON', 19.05, 12.5, Math.PI / 2], ['PIAZZETTA DEL MERCATO', -31.45, 47.5, Math.PI / 2], ['VIALE EDWARD', -101, 5.0, 0], ['VIA DELLE PRESSE', -121.6, -1.4, Math.PI / 2], ['VIA DEI FORNI', -146.6, 5.8, Math.PI / 2]];
  const NT = NOMI_VIE.length;
  const targaT = tela(512, 64 * NT, (f) => { NOMI_VIE.forEach(([n], i) => { const y = i * 64; f.fillStyle = '#e8e2d0'; f.fillRect(0, y, 512, 64); f.fillStyle = '#1a3a6a'; f.fillRect(6, y + 6, 500, 52); f.strokeStyle = '#e8e2d0'; f.lineWidth = 3; f.strokeRect(12, y + 12, 488, 40); f.fillStyle = '#f4efe0'; f.font = `700 ${n.length > 16 ? 24 : 30}px Georgia, serif`; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillText(n, 256, y + 33); for (let k = 0; k < 30; k++) { f.fillStyle = `rgba(90,50,20,${Math.random() * 0.4})`; f.fillRect(Math.random() * 512, y + Math.random() * 64, 2 + Math.random() * 10, 2 + Math.random() * 4); } }); });
  const targaM = new THREE.MeshStandardMaterial({ map: targaT, roughness: 0.5, metalness: 0.2 });
  NOMI_VIE.forEach(([n, x, z, ry], i) => {
    if (!libero(x, z)) return; const y0 = terra(x, z);
    C.add(cilindro(0.045, 0.05, 3.0, x, y0 + 1.5, z, 6), MAT.ferro);
    for (const s of [0, Math.PI]) { const pl = new THREE.PlaneGeometry(1.5, 0.19); const uv = pl.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setY(j, 1 - (i + 1 - uv.getY(j)) / NT); C.add(pulisci(sposta(pl, x + Math.sin(ry + s) * 0.03 + Math.cos(ry) * 0.75, y0 + 2.75, z + Math.cos(ry + s) * 0.03 - Math.sin(ry) * 0.75, 0, ry + s)), targaM); }
    colliders.push({ x, z, w: 0.3, d: 0.3 }); occupato.push([x, z, 0.5]);
  });

  /* ---------------- le facciate: pluviali e fasci di cavi ---------------- */
  const tubiM = new THREE.MeshStandardMaterial({ map: T.met, color: 0x7a7e78, metalness: 0.6, roughness: 0.5 });
  facce.forEach(f => {
    if (r() < 0.45) return; const k = f.k;
    const u = (r() - 0.5) * (f.L - 1.2), [x, z] = suFaccia(f, u, 0.12); C.add(cilindro(0.07, 0.07, k.h - 0.3, x, k.y0 + (k.h - 0.3) / 2, z, 7), tubiM);
    for (let y = 2.4; y < k.h - 1; y += 2.6) { const [fx, fz] = suFaccia(f, u, 0.06); C.add(scatola(0.22, 0.05, 0.14, fx, k.y0 + y, fz, f.ry), MAT.ferro); }
    if (r() < 0.6) { const y = k.y0 + 2.7 + r() * Math.max(0.5, k.h - 5), [cx, cz] = suFaccia(f, 0, 0.08); for (let n = 0; n < 3; n++) C.add(pulisci(sposta(new THREE.CylinderGeometry(0.018, 0.018, f.L - 0.4, 4), cx, y + n * 0.05, cz, 0, f.ry + Math.PI / 2, Math.PI / 2)), MAT.buio); }
  });

  /* ---------------- le insegne a bandiera al neon: un atlante, due materiali (fisse e che sfarfallano) ---------------- */
  const PAROLE = ['HOTEL', 'BAR', 'RAMEN', 'KARAOKE', 'FARMACIA', 'PACHINKO', 'CAMERE', 'OFFICINA', '夢', 'GIOCHI', 'LAVANDERIA', 'TATTOO', 'DISCO', 'CAFFÈ', 'EDWARD', 'APERTO'];
  const NEONC = ['#ff3ad0', '#3affe8', '#ffb02a', '#ff4a3a', '#9a7aff', '#5aff7a'];
  const insegneT = tela(512, 512, (f) => {
    PAROLE.forEach((p, i) => {
      const cx = (i % 8) * 64, cy = ((i / 8) | 0) * 256, col = NEONC[i % NEONC.length];
      f.fillStyle = '#0b0709'; f.fillRect(cx, cy, 64, 256); f.strokeStyle = col; f.lineWidth = 3; f.shadowColor = col; f.shadowBlur = 8; f.strokeRect(cx + 5, cy + 5, 54, 246);
      f.fillStyle = col; f.textAlign = 'center'; f.textBaseline = 'middle'; const lettere = [...p], n = lettere.length, hL = Math.min(36, 228 / n);
      f.font = `900 ${Math.round(hL * 0.92)}px Arial`; lettere.forEach((l, j) => f.fillText(l, cx + 32, cy + 14 + hL * (j + 0.5) + (228 - hL * n) / 2));
      f.shadowBlur = 0;
    });
    f.fillStyle = '#0b0709'; f.fillRect(0, 0, 4, 4);
  });
  const insegnaM = new THREE.MeshBasicMaterial({ map: insegneT, toneMapped: false, color: 0xd8d8d8 });
  const insegnaF = new THREE.MeshBasicMaterial({ map: insegneT, toneMapped: false, color: 0xd8d8d8 });
  let nInsegne = 0;
  const insegna = (f, u, y, cel, m) => {
    const geo = new THREE.BoxGeometry(0.12, 2.4, 0.7), uv = geo.attributes.uv, cx = (cel % 8) / 8, cy = ((cel / 8) | 0) / 2;
    for (let i = 0; i < uv.count; i++) { if (i < 8) uv.setXY(i, cx + (0.02 + uv.getX(i) * 0.96) / 8, 1 - cy - (1 - uv.getY(i)) / 2); else uv.setXY(i, 0.002, 0.998); }
    const [x, z] = suFaccia(f, u, 0.62); C.add(pulisci(sposta(geo, x, y, z, 0, f.ry)), m);
    const [bx, bz] = suFaccia(f, u, 0.14); C.add(scatola(0.06, 0.06, 0.28, bx, y + 0.9, bz, f.ry), MAT.ferro); C.add(scatola(0.06, 0.06, 0.28, bx, y - 0.9, bz, f.ry), MAT.ferro);
  };
  {
    const NI = telefono ? 24 : 44; let fatte = 0; nInsegne = 0;
    for (const f of mescola(facce.slice())) {
      if (fatte >= NI) break; if (f.k.h < 6 || f.L < 4) continue;
      const u = (r() - 0.5) * (f.L - 2), [x, z] = suFaccia(f, u, 0.6); if (!lontanoDa(x, z, 2.4)) continue;
      const cel = f.y < -1 ? [14, 7, 0, 15, 1][(r() * 5) | 0] : (r() * PAROLE.length) | 0;
      insegna(f, u, f.y + 3.6 + r() * Math.min(2.5, f.k.h - 6.5), cel, r() < 0.25 ? insegnaF : insegnaM); occupato.push([x, z, 1.2]); fatte++; nInsegne++;
    }
  }

  /* ---------------- le saracinesche coi graffiti: un atlante di quattro ---------------- */
  const TAG = ['KAOSS', 'DIO È MORTO', 'EDW', 'NO FUTURE', 'SVEGLIA', 'CHI GUARDA?', 'LUCI SPENTE', 'ED. WHITE'];
  const sarT = tela(512, 512, (f) => {
    for (let q = 0; q < 4; q++) {
      const ox = (q % 2) * 256, oy = ((q / 2) | 0) * 256;
      const base = ['#5a5a58', '#6a4a36', '#4a5258', '#5e5446'][q]; f.fillStyle = base; f.fillRect(ox, oy, 256, 256);
      for (let y = 0; y < 256; y += 9) { f.fillStyle = 'rgba(0,0,0,.35)'; f.fillRect(ox, oy + y, 256, 2); f.fillStyle = 'rgba(255,255,255,.08)'; f.fillRect(ox, oy + y + 2, 256, 2); }
      for (let k = 0; k < 90; k++) { f.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${40 + Math.random() * 30 | 0},20,${Math.random() * 0.35})`; f.fillRect(ox + Math.random() * 256, oy + Math.random() * 256, 2 + Math.random() * 14, 1 + Math.random() * 5); }
      for (let n = 0; n < 2; n++) {
        const t = TAG[(q * 2 + n) % TAG.length], col = ['#ff3ad0', '#3affe8', '#ffd02a', '#ff4a3a', '#f4f0e8', '#7aff5a'][(q + n * 3) % 6];
        f.save(); f.translate(ox + 128, oy + 80 + n * 100); f.rotate((Math.random() - 0.5) * 0.3); f.font = `900 ${t.length > 8 ? 26 : 40}px Impact, Arial Black, sans-serif`; f.textAlign = 'center'; f.textBaseline = 'middle';
        f.lineWidth = 7; f.strokeStyle = '#111'; f.strokeText(t, 0, 0); f.fillStyle = col; f.fillText(t, 0, 0);
        for (let d = 0; d < 6; d++) { f.fillStyle = col; f.fillRect((Math.random() - 0.5) * 120, 12, 2, 10 + Math.random() * 30); }
        f.restore();
      }
    }
  });
  const sarM = new THREE.MeshStandardMaterial({ map: sarT, roughness: 0.7, metalness: 0.35 });
  {
    const NS = telefono ? 16 : 32; let fatte = 0;
    for (const f of mescola(facce.slice())) {
      if (fatte >= NS) break; if (f.L < 4.5) continue;
      const u = (r() - 0.5) * (f.L - 3.4), [x, z] = suFaccia(f, u, 0.14); if (!lontanoDa(x, z, 1.8)) continue;
      const q = (r() * 4) | 0, pl = new THREE.PlaneGeometry(2.8, 2.4), uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((q % 2) + uv.getX(i)) / 2, 1 - (((q / 2) | 0) + 1 - uv.getY(i)) / 2);
      C.add(pulisci(sposta(pl, x, f.y + 1.2, z, 0, f.ry)), sarM); const [bx, bz] = suFaccia(f, u, 0.2); C.add(scatola(2.9, 0.22, 0.14, bx, f.y + 2.5, bz, f.ry), MAT.ferroR);
      occupato.push([x, z, 1.4]); fatte++;
    }
  }

  /* ---------------- i cavi tesi fra i palazzi, e i panni stesi ---------------- */
  const panniL = [], lampadineL = [], lanterneL = [];
  {
    const NC2 = telefono ? 30 : 56; let fatti = 0;
    const muroA = (x, z, dx, dz) => { for (let s = 0.5; s < 14; s += 0.5) if (!dentro(x + dx * s, z + dz * s)) return s; return null; };
    for (let tent = 0; tent < NC2 * 4 && fatti < NC2; tent++) {
      const [a, b, c, e] = VIE[(r() * VIE.length) | 0], lungoX = b - a > e - c; if (Math.min(b - a, e - c) > 13) continue;
      const x = a + 1 + r() * (b - a - 2), z = c + 1 + r() * (e - c - 2); if (!dentro(x, z)) continue;
      const dx = lungoX ? 0 : 1, dz = lungoX ? 1 : 0, s1 = muroA(x, z, dx, dz), s2 = muroA(x, z, -dx, -dz); if (s1 == null || s2 == null) continue;
      const y0 = terra(x, z), h = y0 + 5 + r() * 4, A = V3(x + dx * (s1 - 0.3), h, z + dz * (s1 - 0.3)), B = V3(x - dx * (s2 - 0.3), h + (r() - 0.5) * 0.8, z - dz * (s2 - 0.3));
      const L = A.distanceTo(B), sag = 0.25 + L * 0.05, NSEG = 8, pts = [];
      for (let i = 0; i <= NSEG; i++) { const t = i / NSEG; pts.push(V3().lerpVectors(A, B, t).add(V3(0, -sag * 4 * t * (1 - t), 0))); }
      const nfili = 1 + (r() * 2 | 0);
      for (let n = 0; n < nfili; n++) for (let i = 0; i < NSEG; i++) { const p = pts[i].clone().add(V3(0, -n * 0.12, 0)), q = pts[i + 1].clone().add(V3(0, -n * 0.12, 0)), l = p.distanceTo(q), m = p.clone().add(q).multiplyScalar(0.5); const geo = new THREE.CylinderGeometry(0.014, 0.014, l, 4), o = new THREE.Object3D(); o.position.copy(m); o.lookAt(q); o.rotateX(Math.PI / 2); o.updateMatrix(); geo.applyMatrix4(o.matrix); C.add(pulisci(geo), MAT.buio); }
      // sui cavi: le lanterne di carta sopra il mercato, le lampadine altrove
      const inMerc = MERCATO.some(([a2, b2, c2, e2]) => x > a2 && x < b2 && z > c2 && z < e2), lungo = (passo, fn) => { let acc = 0; for (let i = 0; i < NSEG; i++) { const p = pts[i], q = pts[i + 1], l = p.distanceTo(q); while (acc < l) { fn(V3().lerpVectors(p, q, acc / l)); acc += passo; } acc -= l; } };
      if (inMerc && r() < 0.85) lungo(1.4, p => lanterneL.push([p.x, p.y - 0.28, p.z, [0xff3a1a, 0xff7a1a, 0xffb02a, 0xd81a3a][(r() * 4) | 0]]));
      else if (r() < 0.5) { const neon = x > 14 && z > 10, cols = neon ? [0xff5ad0, 0x5ae0ff, 0xffd47a] : [0xffc47a, 0xffb060, 0xffd8a0]; lungo(0.75, p => lampadineL.push([p.x, p.y - 0.07, p.z, cols[(r() * cols.length) | 0]])); }
      // i panni: nelle strade strette, quasi sempre
      if (!inMerc && L < 9 && r() < 0.75) for (let i = 1; i < NSEG; i++) { if (r() < 0.3) continue; const p = pts[i]; panniL.push({ x: p.x, y: p.y, z: p.z, ry: Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2, w: 0.35 + r() * 0.4, h: 0.45 + r() * 0.5, f: r() * 6, c: [0xd8d0c0, 0x8a2a24, 0x2a4a7a, 0xc8b020, 0x3a6a3a, 0xe8e8e8, 0x6a3a6a][(r() * 7) | 0] }); }
      fatti++;
    }
  }
  const panniM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide });
  const panni = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0), panniM, Math.max(1, panniL.length)); panni.count = panniL.length; panni.raycast = nulla; g.add(panni);
  panniL.forEach((p, i) => panni.setColorAt(i, colT.setHex(p.c))); if (panni.instanceColor) panni.instanceColor.needsUpdate = true;
  // le lampadine e le lanterne: due InstancedMesh, colori per istanza, piu' forti di 1 (il bagliore le prende)
  const fila = (lista, geo, forza) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, lista.length)); im.count = lista.length; im.raycast = nulla; lista.forEach(([x, y, z, c], i) => { DUM.position.set(x, y, z); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(1); DUM.updateMatrix(); im.setMatrixAt(i, DUM.matrix); im.setColorAt(i, colT.setHex(c).multiplyScalar(forza)); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); g.add(im); return im; };
  fila(lampadineL, new THREE.SphereGeometry(0.055, 6, 4), 2.2);
  fila(lanterneL, new THREE.CylinderGeometry(0.17, 0.15, 0.34, 10), 1.5);

  /* ---------------- la chiesa: i ceri lungo i muri della navata, i raggi dalle finestre, la polvere ---------------- */
  const fiammaT = tela(32, 64, (f) => { const gr = f.createRadialGradient(16, 44, 1, 16, 40, 22); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.35, 'rgba(255,170,60,.9)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); f.fillStyle = gr; f.beginPath(); f.moveTo(16, 2); f.quadraticCurveTo(30, 40, 16, 62); f.quadraticCurveTo(2, 40, 16, 2); f.fill(); });
  const ceraM = new THREE.MeshStandardMaterial({ color: 0xe6dcc4, roughness: 0.8, emissive: 0x2a1a08 });
  const fiamme = [];
  { const ceri = (x, z, n) => { for (let i = 0; i < n; i++) { const cx = x + (r() - 0.5) * 0.7, cz = z + (r() - 0.5) * 0.7, h = 0.12 + r() * 0.34, y = terra(cx, cz); C.add(cilindro(0.035, 0.04, h, cx, y + h / 2, cz, 8), ceraM); fiamme.push([cx, y + h + 0.05, cz, r() * 6]); } };
    for (let z = -19; z > -36; z -= 2.4) for (const sx of [-1, 1]) if (r() < 0.75) ceri(sx * 5.05, z, 2 + ((r() * 3) | 0));
    ceri(-1.6, -36.6, 6); ceri(1.6, -36.6, 6); ceri(0, -37.4, 5);
    for (const [x, z] of [[-3, 14], [6, -12], [-9, -6]]) if (dentro(x, z)) ceri(x, z, 4);   // e in piazza, per i morti
  }
  const fiammeI = new THREE.InstancedMesh(mergeGeometries([new THREE.PlaneGeometry(0.09, 0.18), new THREE.PlaneGeometry(0.09, 0.18).rotateY(Math.PI / 2)]), new THREE.MeshBasicMaterial({ map: fiammaT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, color: 0xffffff }), Math.max(1, fiamme.length));
  fiammeI.count = fiamme.length; fiammeI.raycast = nulla; g.add(fiammeI);
  const raggioT = tela(64, 256, (f) => { const gr = f.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = gr; f.fillRect(0, 0, 64, 256); const g2 = f.createLinearGradient(0, 0, 64, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(0.3, 'rgba(0,0,0,0)'); g2.addColorStop(0.7, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); f.globalCompositeOperation = 'destination-out'; f.fillStyle = g2; f.fillRect(0, 0, 64, 256); });
  const raggi = [];
  const raggio = (x, y, z, w, h, ry, tilt, col, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, -h / 2, 0), new THREE.MeshBasicMaterial({ map: raggioT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); m.position.set(x, y, z); m.rotation.set(0, ry, tilt, 'YXZ'); m.raycast = nulla; g.add(m); raggi.push({ m, op, f: r() * 6 }); };
  for (let z = -20; z > -36; z -= 5) raggio(4.2, 9, z, 1.6, 10, Math.PI / 2, -0.5, 0xffc890, 0.16);
  // la sala dei giganti: i lucernari, la polvere che ci gira dentro
  for (let x = SALA.x0 + 6; x < SALA.x1 - 4; x += 9) raggio(x, YE + SALA.h - 0.5, (SALA.z0 + SALA.z1) / 2 + (r() - 0.5) * 10, 3.2, 16, 0.2, 0.32, 0xffb070, 0.12);
  const polvere = (x0, x1, y0, y1, z0, z1, n) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = x0 + r() * (x1 - x0); p[i * 3 + 1] = y0 + r() * (y1 - y0); p[i * 3 + 2] = z0 + r() * (z1 - z0); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const pt = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd8a8, size: 0.05, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); pt.raycast = nulla; g.add(pt); return pt; };
  const polveri = [polvere(-5, 5, 0.3, 8, -37, -18, telefono ? 120 : 260), polvere(SALA.x0 + 1, SALA.x1 - 1, YE + 0.5, YE + 12, SALA.z0 + 1, SALA.z1 - 1, telefono ? 220 : 520)];

  /* ---------------- i tetti pieni (solo da vedere): comignoli, antenne, serbatoi, parabole, le luci rosse ---------------- */
  const tettiAlti = [];
  impronte.forEach(k => {
    if (!k.h || k.rotto || k.w < 4 || k.d < 4) return;
    const y = k.y0 + k.h + 0.33, n = 2 + ((r() * 3) | 0), lib = (lx, lz, R) => !(k.blocchi || []).some(([bx, bz, bw, bd]) => { const dx = k.x + k.c * lx + k.s * lz - bx, dz = k.z - k.s * lx + k.c * lz - bz; return Math.abs(dx) < bw / 2 + R && Math.abs(dz) < bd / 2 + R; });
    const P = (lx, lz) => [k.x + k.c * lx + k.s * lz, k.z - k.s * lx + k.c * lz];
    for (let i = 0; i < n; i++) {
      const lx = (r() - 0.5) * (k.w - 1.6), lz = (r() - 0.5) * (k.d - 1.6); if (!lib(lx, lz, 0.9)) continue; const [x, z] = P(lx, lz), tipo = r();
      if (tipo < 0.4) { const hh = 0.9 + r() * 0.8; C.add(scatola(0.5, hh, 0.5, x, y + hh / 2, z, k.ry, 0, 0, 1 / 4), MAT.cem2); C.add(scatola(0.68, 0.07, 0.68, x, y + hh + 0.12, z, k.ry), MAT.ferro); C.add(cilindro(0.04, 0.04, 0.18, x, y + hh + 0.04, z, 4), MAT.ferro); }   // il comignolo
      else if (tipo < 0.7) { const hh = 2.2 + r() * 1.6; C.add(cilindro(0.025, 0.03, hh, x, y + hh / 2, z, 5), MAT.ferro); for (let b = 0; b < 3; b++) C.add(scatola(1.1 - b * 0.25, 0.025, 0.025, x, y + hh - 0.2 - b * 0.35, z, k.ry + r() * 0.3), MAT.ferro); }   // l'antenna
      else if (tipo < 0.85) { C.add(cilindro(0.75, 0.75, 1.5, x, y + 1.35, z, 14), MAT.ferroR); C.add(cilindro(0.08, 0.8, 0.35, x, y + 2.27, z, 14), MAT.ferroR); for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) C.add(cilindro(0.04, 0.04, 0.6, x + a, y + 0.3, z + b, 4), MAT.ferro); }   // il serbatoio dell'acqua
      else { C.add(pulisci(sposta(new THREE.CylinderGeometry(0.5, 0.12, 0.16, 14, 1, true), x, y + 1.0, z, 0.9, k.ry + r() * 3)), MAT.ferro); C.add(cilindro(0.03, 0.03, 0.9, x, y + 0.45, z, 4), MAT.ferro); }   // la parabola
    }
    if (k.h > 17) tettiAlti.push({ k, y });
  });
  tettiAlti.sort((a, b) => b.k.h - a.k.h);
  const faroM = new THREE.SpriteMaterial({ map: T.alone, color: 0xff2a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const fari = tettiAlti.slice(0, telefono ? 6 : 12).map((o, i) => { const s = new THREE.Sprite(faroM.clone()); s.scale.setScalar(1.4); s.position.set(o.k.x, o.y + 1.2, o.k.z); s.raycast = nulla; g.add(s); C.add(cilindro(0.04, 0.04, 1.1, o.k.x, o.y + 0.55, o.k.z, 4), MAT.ferro); return { s, f: i * 0.7 }; });
  // il traliccio radio sul tetto piu' alto del mercato: il riferimento a ovest
  { const T2 = tettiAlti.filter(o => o.k.x < -28 && o.k.x > -70 && o.k.z > 8 && o.k.z < 55)[0] || impronte.filter(k => k.h && k.x < -28 && k.x > -70 && k.z > 8 && k.z < 55).map(k => ({ k, y: k.y0 + k.h + 0.33 })).sort((a, b) => b.k.h - a.k.h)[0];
    if (T2) { const x = T2.k.x, z = T2.k.z, y = T2.y, H = 20; for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + 0.78; C.add(pulisci(sposta(new THREE.CylinderGeometry(0.06, 0.09, H, 5), x + Math.cos(a) * 0.45, y + H / 2, z + Math.sin(a) * 0.45, Math.sin(a) * 0.035, 0, -Math.cos(a) * 0.035)), MAT.ferro); } for (let h = 1; h < H; h += 1.6) for (const a of [0.78, 0.78 + Math.PI / 2]) C.add(pulisci(sposta(new THREE.BoxGeometry(1.2 * (1 - h / H * 0.5), 0.04, 0.04), x, y + h, z, 0, a, 0.55)), MAT.ferro); for (const h of [H * 0.5, H + 0.3]) { const s = new THREE.Sprite(faroM.clone()); s.scale.setScalar(2.4); s.position.set(x, y + h, z); s.raycast = nulla; g.add(s); fari.push({ s, f: h }); } } }

  /* ---------------- lo sporco: le pozze (e la pioggia che le increspa), le erbacce, le crepe, la carta ---------------- */
  const pozze = [];
  for (let k = 0; k < (telefono ? 26 : 50); k++) { const [a, b, c, e] = VIE[(r() * VIE.length) | 0], x = a + 1 + r() * (b - a - 2), z = c + 1 + r() * (e - c - 2); if (!libero(x, z) || !lontanoDa(x, z, 1)) continue; const s2 = 0.6 + r() * 1.2; C.add(pulisci(sposta(new THREE.CircleGeometry(s2 * 1.3, 20), x, terra(x, z) + 0.03, z, -Math.PI / 2, 0, 0, 1 + r() * 0.6, 1, 1)), MAT.pozza); pozze.push([x, z, s2 * 1.1, terra(x, z)]); }
  const cerchiM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const NCER = telefono ? 24 : 60, cerchi = new THREE.InstancedMesh(new THREE.RingGeometry(0.9, 1, 20).rotateX(-Math.PI / 2), cerchiM, NCER); cerchi.raycast = nulla; cerchi.frustumCulled = false; g.add(cerchi);
  const cerS = Array.from({ length: NCER }, () => ({ t: 1 + Math.random(), x: 0, y: 0, z: 0, s: 0.2 }));
  for (let i = 0; i < NCER; i++) { cerchi.setMatrixAt(i, ZERO); cerchi.setColorAt(i, colT.setRGB(0, 0, 0)); }
  const erbaT = tela(64, 64, (f) => { for (let i = 0; i < 14; i++) { f.strokeStyle = `rgb(${60 + Math.random() * 50 | 0},${80 + Math.random() * 50 | 0},${30 + Math.random() * 20 | 0})`; f.lineWidth = 2; f.beginPath(); const x = 20 + Math.random() * 24; f.moveTo(x, 64); f.quadraticCurveTo(x + (Math.random() - 0.5) * 30, 30, x + (Math.random() - 0.5) * 40, 8 + Math.random() * 20); f.stroke(); } });
  const erbaM = new THREE.MeshStandardMaterial({ map: erbaT, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1 });
  const erbaG = mergeGeometries([new THREE.PlaneGeometry(0.5, 0.45).translate(0, 0.22, 0), new THREE.PlaneGeometry(0.5, 0.45).rotateY(Math.PI / 2).translate(0, 0.22, 0)]);
  const NE = telefono ? 160 : 380, erbe = new THREE.InstancedMesh(erbaG, erbaM, NE); erbe.count = 0; erbe.raycast = nulla; g.add(erbe);
  for (let t = 0; t < NE * 4 && erbe.count < NE; t++) { const [a, b, c, e] = VIE[(r() * VIE.length) | 0], lx = b - a > e - c, x = lx ? a + r() * (b - a) : (r() < 0.5 ? a + 0.2 : b - 0.2), z = lx ? (r() < 0.5 ? c + 0.2 : e - 0.2) : c + r() * (e - c); if (!dentro(x, z)) continue; DUM.position.set(x, terra(x, z), z); DUM.rotation.set(0, r() * 3, 0); DUM.scale.setScalar(0.6 + r() * 0.9); DUM.updateMatrix(); erbe.setMatrixAt(erbe.count++, DUM.matrix); }
  const crepaT = tela(128, 128, (f) => { f.strokeStyle = 'rgba(8,6,4,.85)'; f.lineCap = 'round'; const ramo = (x, y, a, l, w) => { if (l < 6 || w < 0.4) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; f.lineWidth = w; f.beginPath(); f.moveTo(x, y); f.lineTo(x2, y2); f.stroke(); ramo(x2, y2, a + (Math.random() - 0.5) * 0.9, l * 0.75, w * 0.75); if (Math.random() < 0.45) ramo(x2, y2, a + (Math.random() < 0.5 ? 1 : -1) * (0.5 + Math.random()), l * 0.55, w * 0.6); }; ramo(10, 64, 0, 30, 3.2); ramo(118, 60, Math.PI, 26, 2.6); });
  const crepaM = new THREE.MeshStandardMaterial({ map: crepaT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 1 });
  const NK = telefono ? 60 : 130, crepe = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2), crepaM, NK); crepe.count = 0; crepe.raycast = nulla; crepe.receiveShadow = true; g.add(crepe);
  for (let t = 0; t < NK * 4 && crepe.count < NK; t++) { const [a, b, c, e] = VIE[(r() * VIE.length) | 0], x = a + r() * (b - a), z = c + r() * (e - c); if (!dentro(x, z)) continue; DUM.position.set(x, terra(x, z) + 0.02, z); DUM.rotation.set(0, r() * 6, 0); DUM.scale.setScalar(0.7 + r() * 1.2); DUM.updateMatrix(); crepe.setMatrixAt(crepe.count++, DUM.matrix); }
  const cartaM = new THREE.MeshStandardMaterial({ color: 0xd8d0b8, side: THREE.DoubleSide, roughness: 1 });
  const NCa = telefono ? 14 : 30, carte = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.28, 0.36), cartaM, NCa); carte.raycast = nulla; carte.frustumCulled = false; g.add(carte);
  const cartaS = Array.from({ length: NCa }, () => ({ x: 1e5, z: 0, y: 0, vy: 0, a: Math.random() * 6, s: Math.random() * 6 }));

  /* ---------------- il vapore dai tombini (e da qualche grata nella valle) ---------------- */
  const sbuffoT = tela(64, 64, (f) => { const gr = f.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); f.fillStyle = gr; f.fillRect(0, 0, 64, 64); });
  const sfiati = [...TOMBINI.map(([x, z]) => [x, z]), [-112, 2.4], [-125, -18], [-125, 22], [-150, -20], [-150, 16], [-140, -30], [-168, -6], [-180, 30]].filter(([x, z]) => dentro(x, z));
  const vapori = [];
  sfiati.slice(0, telefono ? 10 : 18).forEach(([x, z], i) => { const y = terra(x, z); for (let k = 0; k < 3; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sbuffoT, color: 0xb8b0a8, transparent: true, opacity: 0, depthWrite: false })); s.raycast = nulla; s.position.set(x, y, z); g.add(s); vapori.push({ s, x, y, z, t: k / 3 + i * 0.13 }); } });

  /* ---------------- il cyberpunk: gli ologrammi, i droni ---------------- */
  const olo = [];
  const oloT = [
    tela(256, 512, (f) => { f.strokeStyle = '#5affe8'; f.lineWidth = 4; f.shadowColor = '#5affe8'; f.shadowBlur = 12; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; f.beginPath(); f.ellipse(128 + Math.cos(a) * 60, 170 + Math.sin(a) * 60, 18, 52, a + Math.PI / 2, 0, 7); f.stroke(); } f.beginPath(); f.arc(128, 170, 34, 0, 7); f.stroke(); f.beginPath(); f.moveTo(128, 236); f.quadraticCurveTo(110, 360, 128, 500); f.stroke(); f.font = '900 40px Arial'; f.fillStyle = '#5affe8'; f.textAlign = 'center'; f.fillText('KAOSS', 128, 470); }),
    tela(256, 512, (f) => { f.fillStyle = '#ff3ad0'; f.shadowColor = '#ff3ad0'; f.shadowBlur = 16; f.font = '900 120px Arial'; f.textAlign = 'center'; f.fillText('夢', 128, 170); f.fillText('死', 128, 320); f.font = '700 30px Arial'; f.fillText('SOGNA ANCORA', 128, 440); }),
    tela(256, 512, (f) => { f.strokeStyle = '#ffb02a'; f.lineWidth = 5; f.shadowColor = '#ffb02a'; f.shadowBlur = 14; f.font = '900 54px Arial'; f.fillStyle = '#ffb02a'; f.textAlign = 'center'; f.fillText('EDWARD', 128, 120); f.fillText('INDUSTRIES', 128, 180); f.beginPath(); f.arc(128, 330, 90, 0, 7); f.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; f.beginPath(); f.moveTo(128 + Math.cos(a) * 50, 330 + Math.sin(a) * 50); f.lineTo(128 + Math.cos(a) * 110, 330 + Math.sin(a) * 110); f.stroke(); } })
  ];
  const scanT = tela(4, 64, (f) => { for (let y = 0; y < 64; y += 4) { f.fillStyle = 'rgba(255,255,255,.9)'; f.fillRect(0, y, 4, 2); f.fillStyle = 'rgba(255,255,255,.4)'; f.fillRect(0, y + 2, 4, 2); } });
  scanT.wrapS = scanT.wrapT = THREE.RepeatWrapping; scanT.repeat.set(1, 30);
  const ologramma = (x, z, alto, tex, colore) => {
    if (!libero(x, z)) return;
    const y = terra(x, z), gr = new THREE.Group(); gr.position.set(x, y, z); g.add(gr);
    const m = new THREE.MeshBasicMaterial({ map: tex, alphaMap: scanT, color: colore, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const piani = new THREE.Group(); piani.position.y = alto / 2 + 0.4; gr.add(piani);
    for (const a of [0, Math.PI / 2]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(alto / 2, alto), m); p.rotation.y = a; p.raycast = nulla; piani.add(p); }
    C.add(cilindro(0.6, 0.8, 0.4, x, y + 0.2, z, 16), MAT.ferro); C.add(cilindro(0.5, 0.5, 0.05, x, y + 0.42, z, 16), MAT.buio);
    const al = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.alone, color: colore, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); al.scale.setScalar(4); al.position.y = 0.6; al.raycast = nulla; gr.add(al);
    colliders.push({ x, z, w: 1.4, d: 1.4 }); occupato.push([x, z, 1.2]);
    olo.push({ gr, piani, m, f: Math.random() * 6 });
  };
  ologramma(54.5, 66, 11, oloT[0], 0x9affff);        // il quartiere dei neon: il punto di riferimento (accanto alla fontana)
  ologramma(-44.5, 44, 6, oloT[1], 0xffaaff);        // la piazzetta del mercato
  ologramma(-176, -3, 12, oloT[2], 0xffd08a);        // il piazzale della Edward
  ologramma(27, 30.6, 5, oloT[1], 0xffaaff);         // via bassa
  const droneG = mergeGeometries([new THREE.BoxGeometry(0.5, 0.14, 0.5), ...[0, 1, 2, 3].map(i => new THREE.BoxGeometry(0.62, 0.04, 0.06).rotateY(i * Math.PI / 2 + Math.PI / 4).translate(Math.cos(i * Math.PI / 2 + Math.PI / 4) * 0.36, 0.04, -Math.sin(i * Math.PI / 2 + Math.PI / 4) * 0.36))].map(q => q.toNonIndexed()));
  const CENTRI = [[0, 6], [45, 50], [-42, 30], [-140, 0]];
  const droni = Array.from({ length: telefono ? 4 : 8 }, (_, i) => { const m = new THREE.Mesh(droneG, MAT.ferro); m.raycast = nulla; g.add(m); const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.alone, color: i % 2 ? 0xff3a2a : 0x3aff8a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); l.scale.setScalar(1.2); l.raycast = nulla; m.add(l); const [cx, cz] = CENTRI[i % CENTRI.length]; return { m, l, a: Math.random() * 6, R: 14 + Math.random() * 22, h: (cx < -90 ? YE : 0) + 16 + Math.random() * 14, v: (0.08 + Math.random() * 0.1) * (i % 2 ? 1 : -1), cx, cz }; });

  /* ---------------- il controllo dei palazzi: nessuno sospeso nel vuoto ---------------- */
  const controllo = { palazzi: 0, sospesi: 0, sistemati: 0 };
  impronte.forEach(k => {
    if (k.base == null) return; controllo.palazzi++;
    const fondo = k.y0 + k.base; let minQ = Infinity;
    for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) for (const b of [-0.5, -0.25, 0, 0.25, 0.5]) { const lx = a * k.w, lz = b * k.d; minQ = Math.min(minQ, quotaSuolo(k.x + k.c * lx + k.s * lz, k.z - k.s * lx + k.c * lz)); }
    if (minQ < fondo - 0.05) { controllo.sospesi++; const h2 = fondo - minQ + 1.5; C.add(scatola(k.w + 0.2, h2, k.d + 0.2, k.x, fondo - h2 / 2 + 0.3, k.z, k.ry || 0, 0, 0, 1 / 6), MAT.cem2); controllo.sistemati++; }
  });

  /* ---------------- fine: si fonde il cantiere ---------------- */
  const nuove = C.chiudi(g, hi); nuove.forEach(m => { ostacoli.push(m); if (!m.material.transparent) vista.push(m); });
  const conta = { insegne: nInsegne, facce: facce.length, panni: panniL.length, tetti: tettiAlti.length, pozze: pozze.length, erbe: erbe.count, crepe: crepe.count, vapori: vapori.length, ologrammi: olo.length, droni: droni.length, controllo, mesh: nuove.length };

  /* ---------------- la nebbia e il colore per zona: si passa piano dall'una all'altra ---------------- */
  const ZONE = {
    valle: { c: new THREE.Color(0.62, 0.38, 0.22), k: 0.32, d: 1.3 },     // la valle della Edward: ocra, il fumo delle fabbriche
    neon: { c: new THREE.Color(0.34, 0.12, 0.42), k: 0.3, d: 0.9 },       // il quartiere dei neon: viola
    mercato: { c: new THREE.Color(0.55, 0.32, 0.18), k: 0.18, d: 1.05 },  // il mercato: ambra
    chiesa: { c: new THREE.Color(0.28, 0.3, 0.38), k: 0.25, d: 1.15 },    // la chiesa: fredda
    centro: { c: new THREE.Color(0.4, 0.3, 0.3), k: 0, d: 1 }
  };
  const peso = { valle: 0, neon: 0, mercato: 0, chiesa: 0, centro: 1 };
  const zonaDi = (x, z) => x < -78 ? 'valle' : (x > 14 && z > 10) ? 'neon' : (x < -20 && z > 3) ? 'mercato' : z < -15 ? 'chiesa' : 'centro';
  const densBase = nebbia.density;

  /* ---------------- su cosa cammini ---------------- */
  function pavimento(x, z) {
    if (x > FX - 100) return 'acqua';
    if (x < PX + 200) return 'legno';
    if (pozze.some(([px, pz, R]) => Math.hypot(px - x, pz - z) < R)) return 'acqua';
    if (x > -106 && x < -100 && z > -44 && z < 44) return 'metallo';   // i binari
    if ((z > -15.2 && x * x + z * z < 25 * 25) || (Math.abs(x) < 5.6 && z < -15)) return 'pietra';   // i sampietrini della piazza, la navata
    return 'asfalto';
  }

  /* ---------------- ogni fotogramma ---------------- */
  const vento = V3(1, 0, 0.3).normalize(); let ventoF = 0.6, cerT = 0, finT = 0;
  const facciate = [MAT.vicolo, MAT.blocco, MAT.cyber].filter(Boolean), basiF = facciate.map(m => m.emissiveIntensity);
  function update(t, dt, cam, buio) {
    // il vento: cambia piano direzione e forza
    ventoF = 0.55 + 0.45 * Math.sin(t * 0.13) * Math.sin(t * 0.07 + 1); vento.set(Math.cos(t * 0.02), 0, Math.sin(t * 0.02 + 0.6)).normalize();
    // le finestre: col buio si accendono (e il tramonto dura dieci minuti)
    finT -= dt; if (finT <= 0) { finT = 0.25; facciate.forEach((m, i) => { m.emissiveIntensity = basiF[i] * (0.55 + 0.85 * buio); }); }
    // la nebbia per zona
    if (scene.fog === nebbia) {
      const z0 = zonaDi(cam.x, cam.z); for (const k in peso) peso[k] += ((k === z0 ? 1 : 0) - peso[k]) * Math.min(1, dt * 0.6);
      let dens = 0; for (const k in peso) { const Z = ZONE[k]; if (Z.k) nebbia.color.lerp(Z.c, Z.k * peso[k]); dens += Z.d * peso[k]; }
      nebbia.density = densBase * dens;
    }
    // le insegne che sfarfallano
    const fl = Math.sin(t * 23) > 0.6 || (Math.sin(t * 1.3) > 0.95) ? 0.25 : 1; insegnaF.color.setScalar(0.85 * fl);
    // i panni nel vento
    for (let i = 0; i < panniL.length; i++) { const p = panniL[i], o = Math.sin(t * (2.1 + (i % 5) * 0.2) + p.f) * 0.3 * ventoF + 0.25 * ventoF; DUM.position.set(p.x, p.y, p.z); DUM.rotation.set(o, p.ry, Math.sin(t * 1.3 + p.f) * 0.05, 'YXZ'); DUM.scale.set(p.w, p.h, 1); DUM.updateMatrix(); panni.setMatrixAt(i, DUM.matrix); }
    panni.instanceMatrix.needsUpdate = true;
    // la pioggia sulle pozze vicine
    cerT -= dt; const vicine = pozze.filter(([x, z]) => Math.abs(x - cam.x) < 30 && Math.abs(z - cam.z) < 30);
    for (let i = 0; i < NCER; i++) {
      const s = cerS[i]; s.t += dt * 1.6;
      if (s.t >= 1) { if (!vicine.length || cerT > 0) { cerchi.setMatrixAt(i, ZERO); continue; } cerT = 0.02; const [x, z, R, y] = vicine[(Math.random() * vicine.length) | 0], a = Math.random() * 6, d = Math.random() * R * 0.85; s.x = x + Math.cos(a) * d; s.z = z + Math.sin(a) * d; s.y = y + 0.045; s.t = 0; s.s = 0.12 + Math.random() * 0.18; }
      DUM.position.set(s.x, s.y, s.z); DUM.rotation.set(0, 0, 0); DUM.scale.setScalar(0.02 + s.s * s.t); DUM.updateMatrix(); cerchi.setMatrixAt(i, DUM.matrix); cerchi.setColorAt(i, colT.setScalar(0.45 * (1 - s.t)));
    }
    cerchi.instanceMatrix.needsUpdate = true; if (cerchi.instanceColor) cerchi.instanceColor.needsUpdate = true;
    // la carta nel vento: vola vicino a te, rotola, si posa, riparte
    for (let i = 0; i < NCa; i++) {
      const s = cartaS[i];
      if (Math.hypot(s.x - cam.x, s.z - cam.z) > 26) { for (let k = 0; k < 6; k++) { const a = Math.random() * 6, d = 8 + Math.random() * 16, x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d; if (dentro(x, z)) { s.x = x; s.z = z; s.y = terra(x, z) + 0.02; s.vy = 0; break; } } }
      const raffica = Math.max(0, Math.sin(t * 0.9 + s.s * 2)) * ventoF;
      const nx = s.x + vento.x * raffica * dt * 3.2, nz = s.z + vento.z * raffica * dt * 3.2; if (dentro(nx, nz)) { s.x = nx; s.z = nz; } else s.x = 1e5;
      const suolo = terra(s.x, s.z) + 0.02; s.vy += (raffica > 0.5 ? 4 : -5) * dt; s.y = Math.max(suolo, Math.min(suolo + 1.6, s.y + s.vy * dt)); if (s.y <= suolo) s.vy = 0; s.a += dt * raffica * 6;
      DUM.position.set(s.x, s.y + 0.01, s.z); DUM.rotation.set(s.y > suolo + 0.05 ? s.a : -Math.PI / 2, s.a * 0.7, s.y > suolo + 0.05 ? s.a * 0.5 : 0); DUM.scale.setScalar(1); DUM.updateMatrix(); carte.setMatrixAt(i, DUM.matrix);
    }
    carte.instanceMatrix.needsUpdate = true;
    // il vapore: sale, si allarga, si piega col vento, sparisce
    for (const v of vapori) { v.t += dt * 0.32; if (v.t > 1) v.t -= 1; const k = v.t; v.s.position.set(v.x + vento.x * k * 1.6 * ventoF, v.y + 0.2 + k * 3.6, v.z + vento.z * k * 1.6 * ventoF); v.s.scale.setScalar(0.6 + k * 2.6); v.s.material.opacity = Math.sin(k * Math.PI) * 0.32; }
    // gli ologrammi: girano piano, le righe scorrono, ogni tanto un salto
    for (const o of olo) { o.piani.rotation.y += dt * 0.3; o.m.alphaMap.offset.y = (t * 0.4) % 1; o.m.opacity = (Math.sin(t * 13 + o.f) > 0.93 ? 0.25 : 0.62) + 0.08 * Math.sin(t * 2 + o.f); }
    // i fari rossi dei tetti
    for (const f of fari) f.s.material.opacity = Math.sin(t * 1.7 + f.f) > 0.35 ? 0.95 : 0.06;
    // i ceri: tremano; i raggi respirano; la polvere gira piano
    for (let i = 0; i < fiamme.length; i++) { const [x, y, z, f] = fiamme[i], k = 0.8 + 0.25 * Math.sin(t * 11 + f) + 0.12 * Math.sin(t * 23 + f * 3); DUM.position.set(x, y + 0.05 * k, z); DUM.rotation.set(Math.sin(t * 3 + f) * 0.08 * ventoF, f, 0); DUM.scale.set(1, k, 1); DUM.updateMatrix(); fiammeI.setMatrixAt(i, DUM.matrix); }
    fiammeI.instanceMatrix.needsUpdate = true;
    for (const q of raggi) q.m.material.opacity = q.op * (0.75 + 0.25 * Math.sin(t * 0.4 + q.f));
    for (let i = 0; i < polveri.length; i++) { const p = polveri[i]; p.position.set(Math.sin(t * 0.07 + i) * 0.4, Math.sin(t * 0.21 + i) * 0.25, Math.cos(t * 0.05 + i) * 0.4); }
    // i droni
    for (const d of droni) { d.a += d.v * dt; d.m.position.set(d.cx + Math.cos(d.a) * d.R, d.h + Math.sin(d.a * 3) * 0.8, d.cz + Math.sin(d.a) * d.R); d.m.rotation.y = -d.a; d.l.material.opacity = Math.sin(t * 6 + d.R) > 0 ? 1 : 0.15; }
  }
  window.__abbellimenti = conta;
  try { console.info('[abbellimenti] palazzi controllati', controllo.palazzi, '· sospesi', controllo.sospesi, '· sistemati con lo zoccolo', controllo.sistemati); } catch (e) { }
  return { update, pavimento, conta };
}
