/* =========================================================
   LE COSE — vasi, libri, sedie, barattoli, giocattoli. Hanno un peso.
   Chi ci va contro le sposta, le fa cadere, le fa rotolare: tu, lui, i
   topi. Il vetro si rompe. Quello che lui sfonda (un tavolino, una
   lampada) va in pezzi: i pezzi sono i suoi, uno per uno.
   Finche' nessuno le tocca stanno dentro il disegno della stanza e non
   costano niente; quando si muovono hanno un disegno loro, e quando si
   fermano ci tornano dentro.
   Un corpo: dov'e' (p), come sta girato (q), quanto corre (v), quanto
   gira (w); i punti che toccano (punti) e le scatole che si urtano (box).
   ========================================================= */
import * as T from 'three';
import { guazzo } from './tratto.js?v=2';
import { LX, LZ, ALTO } from './fisica.js?v=2';
const { min, max, abs, hypot, random, sqrt, sign, exp, PI } = Math;
const G = 26, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), GIU = 9e8;
const DIR = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) { const l = hypot(a, b, c); DIR.push([a / l, b / l, c / l]); }

export function creaCose({ S, T: P0, pezzi, cose, mesh, gruppo, luce, evento = () => { } }) {
  const geo = mesh.geometry, POS = geo.attributes.position, NOR = geo.attributes.normal, COL = geo.attributes.color, NUM = geo.attributes.numero, UV = geo.attributes.uv, N0 = Float32Array.from(NOR.array), M1 = guazzo({ luce, mappa: mesh.material.uniforms.map.value, muove: true }), M2 = guazzo({ luce, mappa: mesh.material.uniforms.map.value, muove: true, due: true });
  const corpi = [], schegge = [], rotti = new Set(), a = V(), b_ = V(), c_ = V(), d_ = V(), e_ = V(), n_ = V(), qi = new T.Quaternion(), dq = new T.Quaternion(); let vivi = 0, sporco = 0;
  for (const b of S) b.o = { x: b.x, z: b.z, w: b.w, d: b.d, y0: b.y0, y1: b.y1 };
  const scrivi = (A, da, n) => { A.addUpdateRange ? A.addUpdateRange(da, n) : 0; A.needsUpdate = true; }, scavi = (da, n) => { const p = POS.array; for (let i = da; i < da + n; i += 3) { p[i] = 0; p[i + 1] = -30; p[i + 2] = 0; } scrivi(POS, da, n); };

  /* i punti piu' in fuori, in ventisei direzioni: bastano per appoggiarsi */
  const estremi = L => { const s = new Set(); for (const d of DIR) { let m = -1e9, k = 0; for (let i = 0; i < L.length; i += 3) { const e = L[i] * d[0] + L[i + 1] * d[1] + L[i + 2] * d[2]; if (e > m + 1e-4) { m = e; k = i; } } s.add(k); } return [...s].map(i => V(L[i], L[i + 1], L[i + 2])); };
  const scatolaDi = L => { const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < L.length; i += 3) for (let k = 0; k < 3; k++) { q[k] = min(q[k], L[i + k]); q[k + 3] = max(q[k + 3], L[i + k]); } return q; };
  function corpo(o, L, box) {   // L: i punti attorno al centro di massa
    const q = scatolaDi(L), hx = max(.12, (q[3] - q[0]) / 2), hy = max(.12, (q[4] - q[1]) / 2), hz = max(.12, (q[5] - q[2]) / 2), m = o.peso; return Object.assign(o, { q: new T.Quaternion(), v: V(), w: V(), im: 1 / m, ii: V(3 / (m * (hy * hy + hz * hz)), 3 / (m * (hx * hx + hz * hz)), 3 / (m * (hx * hx + hy * hy))), punti: o.tondo ? [V()] : estremi(L), box, R: hypot(hx, hy, hz) + .05, bb: [0, 0, 0, 0, 0, 0], sveglio: 0, quieto: 0, suono: 0, desto: 0, stretto: 0 });
  }
  for (const k of cose) {
    const L = P0.slice(k.da, k.a), q = scatolaDi(L), c = [(q[0] + q[3]) / 2, q[1] + (q[4] - q[1]) * (k.nome === 'sedia' ? .40 : .46), (q[2] + q[5]) / 2]; for (let i = 0; i < L.length; i += 3) { L[i] -= c[0]; L[i + 1] -= c[1]; L[i + 2] -= c[2]; }
    let bs = S.slice(k.sda, k.sa); if (!bs.length) { const b = { x: (q[0] + q[3]) / 2, z: (q[2] + q[5]) / 2, w: q[3] - q[0], d: q[5] - q[2], y0: q[1], y1: q[4], mob: 1 }; b.o = { ...b }; S.push(b); bs = [b]; }
    const C = corpo({ nome: k.nome, peso: k.peso, vetro: k.vetro, tondo: k.tondo, da: k.da, a: k.a, L, p: V(...c), p0: c, luci: [k.lda, k.la], occhi: [k.gda, k.ga] }, L, bs.map(b => ({ x: b.x - c[0], y: (b.y0 + b.y1) / 2 - c[1], z: b.z - c[2], a: b.w / 2, b: (b.y1 - b.y0) / 2, c: b.d / 2, S: b }))); for (const b of bs) b.cosa = C; corpi.push(C); ingombro(C);
  }
  function ingombro(b) {   // la scatola dritta che lo contiene, e quelle che usano gli altri (fisica.js)
    const q = b.bb; q[0] = q[1] = q[2] = 1e9; q[3] = q[4] = q[5] = -1e9; for (const k of b.box) { a.set(k.x, k.y, k.z).applyQuaternion(b.q).add(b.p); const f = b.q; b_.set(k.a, 0, 0).applyQuaternion(f); c_.set(0, k.b, 0).applyQuaternion(f); d_.set(0, 0, k.c).applyQuaternion(f); const x = abs(b_.x) + abs(c_.x) + abs(d_.x), y = abs(b_.y) + abs(c_.y) + abs(d_.y), z = abs(b_.z) + abs(c_.z) + abs(d_.z); q[0] = min(q[0], a.x - x); q[1] = min(q[1], a.y - y); q[2] = min(q[2], a.z - z); q[3] = max(q[3], a.x + x); q[4] = max(q[4], a.y + y); q[5] = max(q[5], a.z + z); if (k.S) { k.S.x = a.x; k.S.z = a.z; k.S.w = x * 2; k.S.d = z * 2; k.S.y0 = a.y - y; k.S.y1 = a.y + y; } }
  }
  function disegno(b) {   // un disegno suo
    if (b.m) { b.m.visible = true; return; } const n = b.L.length / 3, g = new T.BufferGeometry(), i0 = b.da / 3, da = (A, k) => A.array.slice(i0 * k, (i0 + n) * k); g.setAttribute('position', new T.BufferAttribute(new Float32Array(b.L), 3)); g.setAttribute('normal', new T.BufferAttribute(b.N || N0.slice(b.da, b.a), 3)); g.setAttribute('color', new T.BufferAttribute(b.C || da(COL, 3), 3)); g.setAttribute('numero', new T.BufferAttribute(b.K || da(NUM, 1), 1)); g.setAttribute('uv', new T.BufferAttribute(b.U || da(UV, 2), 2)); b.m = new T.Mesh(g, b.due ? M2 : M1); b.m.raycast = () => { }; b.m.frustumCulled = false; gruppo.add(b.m);
  }
  function sveglia(b) { if (b.via) return; b.quieto = 0; if (b.sveglio) return; b.sveglio = 1; b.desto = 0; vivi++; if (b.da != null) { disegno(b); scavi(b.da, b.a - b.da); if (b.occhi[1] > b.occhi[0]) evento('occhi', b); } for (const o of corpi) if (!o.sveglio && !o.via && o !== b && tocca(o.bb, b.bb, .08) && o.bb[1] > b.bb[1] + .1) sveglia(o); }   // e chi gli sta sopra
  const tocca = (p, q, m) => p[0] - m < q[3] && q[0] - m < p[3] && p[1] - m < q[4] && q[1] - m < p[4] && p[2] - m < q[5] && q[2] - m < p[5];
  function dormi(b) {   // si ferma: torna nel disegno della stanza
    b.sveglio = 0; vivi--; b.v.set(0, 0, 0); b.w.set(0, 0, 0); if (b.da == null) return; ingombro(b); const p = POS.array, m = NOR.array; for (let i = 0; i < b.L.length; i += 3) { a.set(b.L[i], b.L[i + 1], b.L[i + 2]).applyQuaternion(b.q).add(b.p); p[b.da + i] = a.x; p[b.da + i + 1] = a.y; p[b.da + i + 2] = a.z; a.set(N0[b.da + i], N0[b.da + i + 1], N0[b.da + i + 2]).applyQuaternion(b.q); m[b.da + i] = a.x; m[b.da + i + 1] = a.y; m[b.da + i + 2] = a.z; } scrivi(POS, b.da, b.a - b.da); scrivi(NOR, b.da, b.a - b.da); b.m.visible = false; sporco = .6;
  }

  /* ---------- i contatti ---------- */
  const J = []; let nJ = 0; const nuovo = (A, B, x, y, z, nx, ny, nz, pen) => { const j = J[nJ] || (J[nJ] = {}); nJ++; j.A = A; j.B = B; j.x = x; j.y = y; j.z = z; j.nx = nx; j.ny = ny; j.nz = nz; j.pen = pen; j.jn = j.jt = j.ju = 0; };
  function contatti(b) {
    const C = b.vicini || (b.vicini = []); C.length = 0; for (const s of S) if (!s.mob && !s.via && s.x - s.w / 2 < b.p.x + b.R && s.x + s.w / 2 > b.p.x - b.R && s.z - s.d / 2 < b.p.z + b.R && s.z + s.d / 2 > b.p.z - b.R && s.y0 < b.p.y + b.R && s.y1 > b.p.y - b.R) C.push(s);
    if (b.tondo) { const r = b.tondo, p = b.p; if (p.y < r) nuovo(b, null, p.x, 0, p.z, 0, 1, 0, r - p.y); const m = p.y < 1.7 + r ? .46 : .1; for (const [k, l] of [['x', LX], ['z', LZ]]) if (abs(p[k]) > l - m - r) nuovo(b, null, k === 'x' ? p.x + r * sign(p.x) : p.x, p.y, k === 'z' ? p.z + r * sign(p.z) : p.z, k === 'x' ? -sign(p.x) : 0, 0, k === 'z' ? -sign(p.z) : 0, abs(p[k]) - (l - m - r)); for (const s of C) { const x = max(s.x - s.w / 2, min(s.x + s.w / 2, p.x)), y = max(s.y0, min(s.y1, p.y)), z = max(s.z - s.d / 2, min(s.z + s.d / 2, p.z)), d = hypot(p.x - x, p.y - y, p.z - z); if (d < r && d > 1e-4) nuovo(b, null, x, y, z, (p.x - x) / d, (p.y - y) / d, (p.z - z) / d, r - d); } return; }
    for (const u of b.punti) {
      a.copy(u).applyQuaternion(b.q).add(b.p); if (a.y < 0) nuovo(b, null, a.x, a.y, a.z, 0, 1, 0, -a.y); const m = a.y < 1.7 ? .44 : .06; if (abs(a.x) > LX - m) nuovo(b, null, a.x, a.y, a.z, -sign(a.x), 0, 0, abs(a.x) - LX + m); if (abs(a.z) > LZ - m) nuovo(b, null, a.x, a.y, a.z, 0, 0, -sign(a.z), abs(a.z) - LZ + m);
      for (const s of C) { const x = s.w / 2 - abs(a.x - s.x), z = s.d / 2 - abs(a.z - s.z), y1 = s.y1 - a.y, y0 = a.y - s.y0; if (x <= 0 || z <= 0 || y1 <= 0 || y0 <= 0) continue; const k = min(x, z, y1 * .8, y0); if (k === y1 * .8) nuovo(b, null, a.x, a.y, a.z, 0, 1, 0, y1); else if (k === x) nuovo(b, null, a.x, a.y, a.z, sign(a.x - s.x) || 1, 0, 0, x); else if (k === z) nuovo(b, null, a.x, a.y, a.z, 0, 0, sign(a.z - s.z) || 1, z); else nuovo(b, null, a.x, a.y, a.z, 0, -1, 0, y0); }
    }
  }
  /* i punti di A dentro le scatole di B */
  function fraDue(A, B) {
    qi.copy(B.q).conjugate(); const r = A.tondo || 0; for (const u of A.punti) { a.copy(u).applyQuaternion(A.q).add(A.p); b_.copy(a).sub(B.p).applyQuaternion(qi); if (B.tondo) { const l = b_.length(); if (l < B.tondo + r && l > 1e-4) { n_.copy(b_).divideScalar(l).applyQuaternion(B.q); nuovo(A, B, a.x - n_.x * r, a.y - n_.y * r, a.z - n_.z * r, n_.x, n_.y, n_.z, B.tondo + r - l); } continue; }
      for (const k of B.box) { const x = k.a + r - abs(b_.x - k.x), y = k.b + r - abs(b_.y - k.y), z = k.c + r - abs(b_.z - k.z); if (x <= 0 || y <= 0 || z <= 0) continue; const m = min(x, y, z); n_.set(m === x ? sign(b_.x - k.x) || 1 : 0, m === y && m !== x ? sign(b_.y - k.y) || 1 : 0, m === z && m !== x && m !== y ? sign(b_.z - k.z) || 1 : 0).applyQuaternion(B.q); nuovo(A, B, a.x - n_.x * r, a.y - n_.y * r, a.z - n_.z * r, n_.x, n_.y, n_.z, m); break; } }
  }
  /* la velocita' di un punto; quanto e' duro da spostare li'; una spinta */
  const vel = (b, x, y, z, o) => { const rx = x - b.p.x, ry = y - b.p.y, rz = z - b.p.z; return o.set(b.v.x + b.w.y * rz - b.w.z * ry, b.v.y + b.w.z * rx - b.w.x * rz, b.v.z + b.w.x * ry - b.w.y * rx); };
  const inerzia = (b, o) => { qi.copy(b.q).conjugate(); o.applyQuaternion(qi); o.x *= b.ii.x; o.y *= b.ii.y; o.z *= b.ii.z; return o.applyQuaternion(b.q); };
  const duro = (b, x, y, z, nx, ny, nz) => { const rx = x - b.p.x, ry = y - b.p.y, rz = z - b.p.z; c_.set(ry * nz - rz * ny, rz * nx - rx * nz, rx * ny - ry * nx); d_.copy(c_); inerzia(b, d_); return b.im + d_.dot(c_); };
  const spingi = (b, x, y, z, jx, jy, jz) => { b.v.x += jx * b.im; b.v.y += jy * b.im; b.v.z += jz * b.im; const rx = x - b.p.x, ry = y - b.p.y, rz = z - b.p.z; c_.set(ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx); inerzia(b, c_); b.w.add(c_); };
  const u1 = V(), u2 = V();
  function risolvi(dt) {
    for (let k = 0; k < nJ; k++) { const j = J[k], { A, B } = j; j.k = 1 / (duro(A, j.x, j.y, j.z, j.nx, j.ny, j.nz) + (B && B.sveglio ? duro(B, j.x, j.y, j.z, j.nx, j.ny, j.nz) : 0)); vel(A, j.x, j.y, j.z, u1); if (B && B.sveglio) u1.sub(vel(B, j.x, j.y, j.z, u2)); const n = u1.x * j.nx + u1.y * j.ny + u1.z * j.nz; j.e = n < -2.2 ? -n * (A.tondo ? .55 : A.scheggia ? .34 : .16) : 0; j.e += max(0, j.pen - .02) * 5; }
    for (let g = 0; g < 6; g++) for (let k = 0; k < nJ; k++) {
      const j = J[k], { A, B } = j, bb = B && B.sveglio; vel(A, j.x, j.y, j.z, u1); if (bb) u1.sub(vel(B, j.x, j.y, j.z, u2)); const n = u1.x * j.nx + u1.y * j.ny + u1.z * j.nz; let i = (j.e - n) * j.k; const p = j.jn; j.jn = max(0, p + i); i = j.jn - p; if (i) { spingi(A, j.x, j.y, j.z, j.nx * i, j.ny * i, j.nz * i); if (bb) spingi(B, j.x, j.y, j.z, -j.nx * i, -j.ny * i, -j.nz * i); }
      // l'attrito
      vel(A, j.x, j.y, j.z, u1); if (bb) u1.sub(vel(B, j.x, j.y, j.z, u2)); const m = u1.x * j.nx + u1.y * j.ny + u1.z * j.nz; let tx = u1.x - j.nx * m, ty = u1.y - j.ny * m, tz = u1.z - j.nz * m; const l = hypot(tx, ty, tz); if (l > 1e-4) { tx /= l; ty /= l; tz /= l; const f = min(l * j.k * .9, j.jn * .62); spingi(A, j.x, j.y, j.z, -tx * f, -ty * f, -tz * f); if (bb) spingi(B, j.x, j.y, j.z, tx * f, ty * f, tz * f); }
    }
    for (let k = 0; k < nJ; k++) { const j = J[k], { A, B } = j, d = j.jn * A.im; if (d > (A.botta || 0)) { A.botta = d; A.bx = j.x; A.by = j.y; A.bz = j.z; } const c = max(0, j.pen - .015) * .32; A.p.x += j.nx * c; A.p.y += j.ny * c; A.p.z += j.nz * c; if (B && !B.sveglio && j.jn * B.im > 1.1) sveglia(B); A.appoggio = 1; if (B && B.sveglio) B.appoggio = 1; }
  }
  const TUTTI = () => schegge.length ? corpi.concat(schegge) : corpi;
  function passo(dt) {
    if (sporco > 0 && (sporco -= dt) <= 0) evento('fermo'); if (!vivi) return; const L = TUTTI(), W = L.filter(b => b.sveglio && !b.via), h = min(dt, .04) / 2;
    for (let s = 0; s < 2; s++) {
      nJ = 0; for (const b of W) { b.v.y -= G * h; b.appoggio = 0; contatti(b); } for (const b of W) for (const o of L) { if (o === b || o.via || b.scheggia && (o.scheggia || !o.sveglio && o.peso < .3) || !tocca(b.bb, o.bb, .06)) continue; fraDue(b, o); if (!o.sveglio) fraDue(o, b); }
      // chi dorme non spinge: se il contatto e' suo si gira
      for (let k = 0; k < nJ; k++) { const j = J[k]; if (!j.A.sveglio) { const A = j.A; j.A = j.B; j.B = A; j.nx = -j.nx; j.ny = -j.ny; j.nz = -j.nz; } }
      risolvi(h);
      for (const b of W) { const s1 = exp(-h * .25), s2 = exp(-h * (b.appoggio ? 2.2 : .5)), l = b.v.length(); if (l > 40) b.v.multiplyScalar(40 / l); const g = b.w.length(); if (g > 22) b.w.multiplyScalar(22 / g); b.v.multiplyScalar(s1); b.w.multiplyScalar(s2); b.p.addScaledVector(b.v, h); dq.set(b.w.x * h / 2, b.w.y * h / 2, b.w.z * h / 2, 0).multiply(b.q); b.q.set(b.q.x + dq.x, b.q.y + dq.y, b.q.z + dq.z, b.q.w + dq.w).normalize(); }
    }
    for (const b of W) {
      ingombro(b); b.desto += dt; b.suono -= dt; const d = b.botta || 0; b.botta = 0; if (d > 1.7 && b.suono <= 0 && !b.scheggia) { b.suono = .12; evento('botta', b, d, b.bx, b.by, b.bz); } if (b.vetro && d > 6.4) { rompi(b); continue; }
      const fermo = b.appoggio && b.v.lengthSq() < .10 && b.w.lengthSq() < .16; b.quieto = fermo ? b.quieto + dt : 0; if (b.m) { b.m.position.copy(b.p); b.m.quaternion.copy(b.q); }
      if (b.scheggia) { b.vita -= dt; if (b.vita < .22) b.m.scale.setScalar(max(.01, b.vita / .22)); if (b.vita <= 0) { via(b); if (random() < .3) evento('puf', b, 0, b.p.x, b.p.y, b.p.z); } } else if (b.quieto > .3 || b.desto > 7 && b.appoggio && b.v.lengthSq() < 1.2) dormi(b);
    }
    for (let i = schegge.length - 1; i >= 0; i--) if (schegge[i].via) schegge.splice(i, 1);
  }
  function via(b) { if (b.sveglio) { b.sveglio = 0; vivi--; } b.via = 1; if (b.m) { b.m.removeFromParent(); b.m.geometry.dispose(); b.m = null; } for (const k of b.box || []) if (k.S) { k.S.via = 1; k.S.x = GIU; k.S.y0 = k.S.y1 = -50; } }

  /* ---------- in pezzi ---------- */
  function scheggia(tri, src, o) {   // tri: gli indici dei triangoli (in vertici). src: da dove (i punti gia' nel mondo)
    const n = tri.length * 3, L = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), K = new Float32Array(n), U = new Float32Array(n * 2); let x = 0, y = 0, z = 0; tri.forEach((t, i) => { for (let j = 0; j < 3; j++) { const v = t + j, w = i * 3 + j; for (let k = 0; k < 3; k++) { L[w * 3 + k] = src.P[v * 3 + k]; N[w * 3 + k] = src.N[v * 3 + k]; C[w * 3 + k] = src.C[v * 3 + k]; } K[w] = src.K[v]; U[w * 2] = src.U[v * 2]; U[w * 2 + 1] = src.U[v * 2 + 1]; x += L[w * 3]; y += L[w * 3 + 1]; z += L[w * 3 + 2]; } }); x /= n; y /= n; z /= n; for (let i = 0; i < n; i++) { L[i * 3] -= x; L[i * 3 + 1] -= y; L[i * 3 + 2] -= z; }
    const q = scatolaDi(L), b = corpo({ nome: 'pezzo', scheggia: 1, peso: .4, L, N, C, K, U, due: o.due, p: V(x, y, z), vita: 2.2 + random() * 1.5 }, L, [{ x: (q[0] + q[3]) / 2, y: (q[1] + q[4]) / 2, z: (q[2] + q[5]) / 2, a: (q[3] - q[0]) / 2, b: (q[4] - q[1]) / 2, c: (q[5] - q[2]) / 2 }]); disegno(b); b.m.position.copy(b.p); b.sveglio = 1; vivi++; schegge.push(b); ingombro(b);
    a.set(x - o.x, y - o.y, z - o.z); const l = a.length() || 1; b.v.copy(a).multiplyScalar(o.forza / l * (.6 + random() * .7)); b.v.y = abs(b.v.y) * .6 + 2 + random() * 4; if (o.v) b.v.addScaledVector(o.v, .6); b.w.set((random() - .5) * 14, (random() - .5) * 14, (random() - .5) * 14); return b;
  }
  /* una cosa di vetro: a spicchi */
  function rompi(b, forza = 5) {
    if (b.via) return; const n = b.L.length / 3, P = new Float32Array(n * 3), i0 = b.da / 3, g = new Map(); const N = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { a.set(b.L[i], b.L[i + 1], b.L[i + 2]).applyQuaternion(b.q).add(b.p); P[i] = a.x; P[i + 1] = a.y; P[i + 2] = a.z; a.set(N0[b.da + i], N0[b.da + i + 1], N0[b.da + i + 2]).applyQuaternion(b.q); N[i] = a.x; N[i + 1] = a.y; N[i + 2] = a.z; }
    const src = { P, N, C: COL.array.subarray(b.da, b.a), K: NUM.array.subarray(i0, i0 + n), U: UV.array.subarray(i0 * 2, (i0 + n) * 2) }, parti = componenti(P, n); let T1 = parti; if (parti.length < 4) { for (let t = 0; t < n; t += 3) { const x = b.L[t * 3] + b.L[t * 3 + 3] + b.L[t * 3 + 6], y = b.L[t * 3 + 1] + b.L[t * 3 + 4] + b.L[t * 3 + 7], z = b.L[t * 3 + 2] + b.L[t * 3 + 5] + b.L[t * 3 + 8], k = (Math.floor((Math.atan2(z, x) / PI + 1) * 2.49) % 5) + (y > 0 ? 5 : 0); if (!g.has(k)) g.set(k, []); g.get(k).push(t); } T1 = [...g.values()]; }
    if (!b.sveglio) scavi(b.da, b.a - b.da); const v = b.v.clone(); via(b); for (const t of T1.slice(0, 12)) scheggia(t, src, { x: b.p.x, y: b.p.y - .5, z: b.p.z, forza, v, due: 1 }); evento(b.vetro ? 'vetro' : 'rotto', b, 9, b.p.x, b.p.y, b.p.z); for (const o of corpi) if (!o.sveglio && !o.via && tocca(o.bb, b.bb, .15)) sveglia(o); sporco = .5;
  }
  /* i pezzi attaccati fra loro (gambe, piano, schienale) */
  function componenti(P, n) { const m = new Map(), pa = [], di = new Int32Array(n), cerca = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }; for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 50) + '|' + Math.round(P[i * 3 + 1] * 50) + '|' + Math.round(P[i * 3 + 2] * 50); let j = m.get(k); if (j === undefined) { j = pa.length; pa.push(j); m.set(k, j); } di[i] = j; if (i % 3) pa[cerca(j)] = cerca(di[i - 1]); } const g = new Map(); for (let t = 0; t < n; t += 3) { const k = cerca(di[t]); if (!g.has(k)) g.set(k, []); g.get(k).push(t); } return [...g.values()].sort((x, y) => y.length - x.length); }
  /* un mobile intero: lo sfonda lui. da: da che parte arriva il colpo */
  function sfonda(w, da, forza = 8) {
    if (rotti.has(w)) return false; rotti.add(w); const p = pezzi[w], buchi = cose.filter(c => c.da >= p.da && c.a <= p.a), L = []; for (let i = p.da; i < p.a; i += 9) if (!buchi.some(c => i >= c.da && i < c.a)) L.push(i / 3); const n = L.length * 3, src = { P: new Float32Array(n * 3), N: new Float32Array(n * 3), C: new Float32Array(n * 3), K: new Float32Array(n), U: new Float32Array(n * 2) }; L.forEach((t, i) => { for (let j = 0; j < 9; j++) { src.P[i * 9 + j] = P0[t * 3 + j]; src.N[i * 9 + j] = N0[t * 3 + j]; src.C[i * 9 + j] = COL.array[t * 3 + j]; } for (let j = 0; j < 3; j++) src.K[i * 3 + j] = NUM.array[t + j]; for (let j = 0; j < 6; j++) src.U[i * 6 + j] = UV.array[t * 2 + j]; });
    const parti = componenti(src.P, n), T1 = parti.slice(0, 13); parti.slice(13).forEach((q, i) => T1[2 + i % (T1.length - 2)].push(...q)); let x0 = p.da; for (const c of [...buchi].sort((x, y) => x.da - y.da)) { if (c.da > x0) scavi(x0, c.da - x0); x0 = c.a; } if (p.a > x0) scavi(x0, p.a - x0);
    for (let s = p.sda; s < p.sa; s++) if (!S[s].mob) { S[s].via = 1; S[s].x = GIU; S[s].y0 = S[s].y1 = -50; } const v = V(p.x - da.x, 0, p.z - da.z).normalize().multiplyScalar(forza * .8); for (const t of T1) scheggia(t, src, { x: da.x, y: da.y - 1, z: da.z, forza, v }); const q = scatolaDi(src.P); for (const o of corpi) if (!o.sveglio && !o.via && tocca(o.bb, q, .4)) { sveglia(o); o.v.set((random() - .5) * 5, 3 + random() * 3, (random() - .5) * 5); o.w.set((random() - .5) * 9, 0, (random() - .5) * 9); } evento('sfondato', p, 12, p.x, (q[1] + q[4]) / 2, p.z); sporco = .4; return true;
  }

  /* ---------- chi ci va contro ---------- */
  const io = {
    corpi, schegge, rotti, passo, sfonda, rompi, sveglia, get vivi() { return vivi; }, get desti() { return TUTTI().filter(b => b.sveglio); },
    /* una palla (un piede, una mano, tu) in (x, y, z), larga r, che si muove a (vx, vy, vz). forte: 1 = non lo ferma niente (lui). fuori: di quanto deve spostarsi lei. Torna chi ha toccato */
    urta(x, y, z, r, vx, vy, vz, forte, fuori) {
      let chi = null; for (const b of TUTTI()) {
        if (b.via || x + r < b.bb[0] || x - r > b.bb[3] || y + r < b.bb[1] || y - r > b.bb[4] || z + r < b.bb[2] || z - r > b.bb[5]) continue; qi.copy(b.q).conjugate(); b_.set(x - b.p.x, y - b.p.y, z - b.p.z).applyQuaternion(qi); let pen = 0; for (const k of b.box) {
          if (b.tondo) { const l = b_.length(), p = b.tondo + r - l; if (p > 0) { pen = p; n_.copy(b_).divideScalar(l || 1); e_.copy(n_).multiplyScalar(b.tondo); } break; } const X = b_.x - k.x, Y = b_.y - k.y, Z = b_.z - k.z, cx = max(-k.a, min(k.a, X)), cy = max(-k.b, min(k.b, Y)), cz = max(-k.c, min(k.c, Z)), d = hypot(X - cx, Y - cy, Z - cz); let p, nx = 0, ny = 0, nz = 0; if (d > 1e-4) { p = r - d; nx = (X - cx) / d; ny = (Y - cy) / d; nz = (Z - cz) / d; } else { const a = k.a - abs(X), c = k.b - abs(Y), e = k.c - abs(Z), m = min(a, c, e); p = r + m; if (m === a) nx = sign(X) || 1; else if (m === c) ny = sign(Y) || 1; else nz = sign(Z) || 1; } if (p > pen) { pen = p; n_.set(nx, ny, nz); e_.set(k.x + cx, k.y + cy, k.z + cz); }
        }
        if (pen <= .004) continue; n_.applyQuaternion(b.q); e_.applyQuaternion(b.q).add(b.p); if (forte < 1 && n_.y > .62) continue;   // ci stai sopra
        chi = b; const q = forte >= 1 ? 1 : forte / (forte + b.peso * .55), s = -(vx * n_.x + vy * n_.y + vz * n_.z), giu = n_.y > .75 && b.bb[1] < .15; if (giu) continue; const nx = n_.x, ny = n_.y, nz = n_.z, X = e_.x, Y = e_.y, Z = e_.z; if (pen * q > .012 || s > .6) sveglia(b); b.quieto = 0; b.p.x -= nx * pen * q; b.p.y -= ny * pen * q * .6; b.p.z -= nz * pen * q;
        const u = -(vel(b, X, Y, Z, u1).dot(n_)), vo = max(0, s) * (forte >= 1 ? 1.25 : q); if (vo > u) { const J1 = (vo - u) / duro(b, X, Y, Z, nx, ny, nz) * (forte >= 1 ? 1 : .8); spingi(b, X, Y, Z, -nx * J1, -ny * J1 + (forte >= 1 ? J1 * .22 : 0), -nz * J1); } if (forte < 1 && forte > .3 && s > 1.2 + b.peso * 1.1 && !b.tondo && b.sveglio) { const al = b.bb[4] - b.bb[1], la = abs(nx) * (b.bb[3] - b.bb[0]) + abs(nz) * (b.bb[5] - b.bb[2]); if (al > la * 1.25 && b.w.lengthSq() < 9) { const k = min(3.4, .8 + s * .42) * min(1, al / la - .6); b.w.x -= nz * k; b.w.z += nx * k; } }   // le cose alte e strette si ribaltano
        ingombro(b); if (b.m) { b.m.position.copy(b.p); }
        if (fuori) { fuori.x += nx * pen * (1 - q); fuori.z += nz * pen * (1 - q); } if (forte >= 1 && pen > .5 && !b.scheggia) { b.stretto += 1; if (b.stretto > 14) rompi(b, 7); } else b.stretto = max(0, b.stretto - .3);
      } return chi;
    },
    /* dove si appoggiano i piedi: la cima di quello che c'e' sotto (x, z), non oltre y + scalino */
    suolo(x, z, y, scalino) { let q = 0; for (const b of corpi) { if (b.via || x < b.bb[0] - .15 || x > b.bb[3] + .15 || z < b.bb[2] - .15 || z > b.bb[5] + .15 || b.bb[1] > y + scalino) continue; qi.copy(b.q).conjugate(); a.set(x - b.p.x, y + scalino - b.p.y, z - b.p.z).applyQuaternion(qi); b_.set(0, -1, 0).applyQuaternion(qi); if (b.tondo) continue; for (const k of b.box) { let t0 = 0, t1 = 40, n = 0; const f = (o, d, h, i) => { if (abs(d) < 1e-6) return abs(o) <= h; let u = (-h - o) / d, w = (h - o) / d; if (u > w) [u, w] = [w, u]; if (u > t0) { t0 = u; n = i; } if (w < t1) t1 = w; return t0 <= t1; }; if (f(a.x - k.x, b_.x, k.a + .12, 1) && f(a.y - k.y, b_.y, k.b, 2) && f(a.z - k.z, b_.z, k.c + .12, 3) && t0 > 0) { const h = y + scalino - t0, su = abs(n === 1 ? b_.x : n === 2 ? b_.y : b_.z); if (h > q && su > .7) q = h; } } } return q; },
    /* uno strappo (il rampino) */
    tira(b, x, y, z, f) { sveglia(b); b.v.x += x * f; b.v.y += y * f; b.v.z += z * f; b.w.set((random() - .5) * 6, (random() - .5) * 6, (random() - .5) * 6); },
    /* tutto com'era */
    ripara() { for (const s of [...schegge]) via(s); schegge.length = 0; for (const b of corpi) { if (b.sveglio) { b.sveglio = 0; vivi--; } b.via = 0; b.p.set(...b.p0); b.q.set(0, 0, 0, 1); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.stretto = 0; if (b.m) b.m.visible = false; } for (const b of S) { b.via = 0; Object.assign(b, b.o); } POS.array.set(P0); NOR.array.set(N0); POS.clearUpdateRanges && (POS.clearUpdateRanges(), NOR.clearUpdateRanges()); POS.needsUpdate = NOR.needsUpdate = true; for (const b of corpi) ingombro(b); rotti.clear(); vivi = 0; sporco = 0; },
    butta() { for (const b of TUTTI()) if (b.m) { b.m.removeFromParent(); b.m.geometry.dispose(); } M1.dispose(); M2.dispose(); }
  };
  return io;
}
