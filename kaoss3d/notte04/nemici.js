/* =========================================================
   NOTTE 04 · CHI TI CERCA
   · la margherita: corre, graffia, si arrampica se stai sui tetti
   · la guardia Edward: sta lontana, si accende l'occhio, spara
   · il drone: un occhio che vola, vede oltre i ripari
   · il petalo rosso: ti corre addosso e scoppia (anche in mezzo ai suoi)
   · il bruto: prende la rincorsa; spostati e sbatte
   · Edward, il gigante: in fondo alla valle
   Nessuno e' un oggetto della scena: sono numeri, li disegna gente.js.
   ========================================================= */
import * as T from 'three';
import { COLORI } from '../guerra.js';

export const TIPI = {
  margherita: { hp: 3, vel: 5.3, scala: 1, danno: 13, teste: 1, r: .34, alto: 1.95 }, rossa: { hp: 2.4, vel: 6.7, scala: .9, danno: 36, teste: 1, r: .32, alto: 1.75 },
  guardia: { hp: 9, vel: 3.4, scala: 1.04, danno: 10, teste: 2, r: .4, alto: 2 }, drone: { hp: 4.5, vel: 6, scala: 1, danno: 8, teste: 1, r: .5, alto: .6 }, bruto: { hp: 44, vel: 3.5, scala: 1.75, danno: 30, teste: 6, r: .75, alto: 3.4 }
};
export function creaNemici({ C, E, F, A, g, Y, ctx, hi, P, suona, su }) {
  const lista = [], colpi = [], torrette = [], MAX = hi ? 30 : 17, v = new T.Vector3(), v2 = new T.Vector3(), o = new T.Vector3(), fr = { x: 0, z: 0 }; let turno = 0, seme = 0, campoT = 0, gx = 0, gz = 0; const ROSSO = [1.6, .16, .1], ACCESO = [.3, 1.5, 1.6];
  const dist = n => Math.hypot(n.x - P.x, n.z - P.z), forte = (n, k = 1) => k * Math.max(0, 1 - Math.hypot(n.x - P.x, n.z - P.z) / 42);

  /* ---- i bersagli per le armi del sito: oggetti vuoti che sanno rispondere a un raggio ---- */
  function bersaglio(n, parte, forma) {
    const b = new T.Object3D(); b.userData.nem = n; b.userData.parte = parte; g.add(b);
    b.raycast = (rc, hits) => {
      const R = rc.ray, q = forma(); let t;
      const ox = R.origin.x - q.x, oy = R.origin.y - Y - q.y, oz = R.origin.z - q.z, d = R.direction;
      if (q.h) { const a = d.x * d.x + d.z * d.z, bb = ox * d.x + oz * d.z, c = ox * ox + oz * oz - q.r * q.r; if (a < 1e-6) return; const D = bb * bb - a * c; if (D < 0) return; t = (-bb - Math.sqrt(D)) / a; if (t < 0) t = c < 0 ? 0 : -1; if (t < 0) return; const y = oy + d.y * t; if (y < 0 || y > q.h) return; }
      else { const bb = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - q.r * q.r, D = bb * bb - c; if (D < 0) return; t = -bb - Math.sqrt(D); if (t < 0) return; }
      if (t < rc.near || t > rc.far) return; hits.push({ distance: t, point: R.origin.clone().addScaledVector(d, t), object: b });
    }; return b;
  }
  const liv = () => su.livello ? su.livello() : 0;   // quanti ripetitori hai: piu' ne hai, piu' sono duri e svelti
  function nuovo(tipo, x, y, z, opt = {}) {
    if (lista.length >= MAX + 6) return null; const D = TIPI[tipo], n = { tipo, D, x, y, z, yaw: Math.random() * 6.28, vx: 0, vz: 0, vy: 0, hp: D.hp * (opt.duro || 1) * (1 + .13 * liv()), vk: 1 + .045 * liv(), fase: Math.random() * 6, corsa: 0, att: 0, cade: 0, lampo: 0, testa: 1, seme: Math.random(), stato: opt.caccia ? 'caccia' : 'gira', t: 0, cool: .6 + Math.random(), mira: 0, onda: !!opt.onda, casa: { x, z }, k: { x: 0, z: 0 }, ira: 0, id: seme++, dt: Math.random() * .2 };
    const s = D.scala; n.b = tipo === 'drone' ? [bersaglio(n, 'testa', () => ({ x: n.x, y: n.y, z: n.z, r: .58 }))] : [bersaglio(n, 'corpo', () => ({ x: n.x, y: n.y, z: n.z, r: D.r * 1.12, h: 1.6 * s })), bersaglio(n, 'testa', () => ({ x: n.x + Math.sin(n.yaw) * .12, y: n.y + 1.86 * s, z: n.z + Math.cos(n.yaw) * .12, r: (tipo === 'guardia' ? .24 : .33) * s }))];
    if (tipo === 'drone') n.y = y + 4.5; lista.push(n); return n;
  }
  const bers = []; function bersagli() { bers.length = 0; for (const n of lista) if (!n.morto) for (const b of n.b) { b.position.set(n.x, n.y + (b.userData.parte === 'testa' && n.tipo !== 'drone' ? 1.86 * n.D.scala : n.tipo === 'drone' ? 0 : 1), n.z); bers.push(b); } if (boss.vivo) for (const b of boss.b) { const q = b.userData.forma(); b.position.set(q.x, q.y + (q.h || 0) / 2, q.z); bers.push(b); } return bers; }

  function ferisci(n, d, dir, parte, punto, taglio) {
    if (n.morto) return; const testa = parte === 'testa', p = punto || v.set(n.x, n.y + 1.2 * n.D.scala, n.z); n.hp -= d * (testa && n.tipo !== 'drone' ? 2 : 1); n.lampo = 1; if (n.stato === 'gira') allerta(n);
    const macchina = n.tipo === 'guardia' || n.tipo === 'drone'; E.emetti(p, v2.copy(dir).multiplyScalar(.6).setY(.5), macchina ? 9 : 12, macchina ? 5 : 4, macchina ? COLORI.SCINTILLA : COLORI.ROSSO, 1); if (!macchina && testa) E.petali(p, dir, 5);
    const sp = Math.min(9, d * .9) / (n.D.scala * n.D.scala); n.k.x += dir.x * sp; n.k.z += dir.z * sp; if (d > 5 && n.tipo !== 'bruto') { n.att = 0; n.cool = Math.max(n.cool, .5); }
    if (n.hp <= 0) muori(n, dir, testa || taglio, d);
  }
  function muori(n, dir, testa, d = 1) {
    n.morto = true; n.t = 0; const h = 1.86 * n.D.scala; for (const b of n.b) b.removeFromParent();
    if (n.tipo === 'drone' || n.tipo === 'guardia') { suona('bum', forte(n, .3)); E.lampo(n.x, n.y + (n.tipo === 'drone' ? 0 : 1.2), n.z, 1.9, .32, [1.4, .7, .3]); E.emetti(v.set(n.x, n.y + 1, n.z), v2.set(0, 1, 0), 16, 6, COLORI.SCINTILLA, 1.8); }
    if (n.tipo === 'rossa') scoppia(n.x, n.y + 1, n.z, 4.2, 26, 9);
    if (testa && n.tipo !== 'guardia' && n.tipo !== 'drone') { n.testa = 0; E.petali(v.set(n.x, n.y + h, n.z), dir, hi ? 22 : 14); E.emetti(v, v2.set(dir.x * .5, 1.2, dir.z * .5), 26, 4.5, COLORI.ROSSO, 1); }
    if (n.tipo !== 'guardia' && n.tipo !== 'drone') E.chiazza(n.x + dir.x * .7, n.z + dir.z * .7, .7 + Math.random() * .6 * n.D.scala, n.y); n.k.x += dir.x * 3; n.k.z += dir.z * 3; su.morto(n, testa);
  }
  function scoppia(x, y, z, R, dG, dN) {
    suona('bum', Math.max(0, 1 - Math.hypot(x - P.x, z - P.z) / 60)); E.lampo(x, y, z, R * 1.1, .5, [2, .8, .25]); E.lampo(x, y - .8, z, R * 1.5, .45, [1.6, .5, .2], 1); E.emetti(v.set(x, y, z), v2.set(0, 1, 0), 34, 9, COLORI.SCINTILLA, 2.4); E.chiazza(x, z, R * .42, undefined, 1);
    const d = Math.hypot(x - P.x, y - P.y - 1, z - P.z); if (d < R) { su.danno(dG * (1 - d / R * .7), x, z); P.colpisci((P.x - x) / (d || 1), (P.z - z) / (d || 1), 6 * (1 - d / R)); } if (d < R * 3) ctx.corpo?.scuoti?.(.8 * (1 - d / (R * 3)));
    for (const n of [...lista]) if (!n.morto) { const q = Math.hypot(n.x - x, n.y + 1 - y, n.z - z); if (q < R) ferisci(n, dN * (1 - q / R * .6), v2.clone().set((n.x - x) / (q || 1), 0, (n.z - z) / (q || 1)), 'corpo'); }
    if (boss.vivo) { const q = Math.hypot(boss.x - x, boss.z - z); if (q < R + 2) boss.ferisci(dN * .5, 'corpo'); }
  }
  function allerta(n) { if (n.stato !== 'gira') return; n.stato = 'caccia'; n.cool = Math.max(n.cool, .35); suona('urlo', forte(n, .9)); for (const m of lista) if (m.stato === 'gira' && !m.morto && Math.hypot(m.x - n.x, m.z - n.z) < 13) { m.stato = 'caccia'; } }
  const rumore = r => { for (const n of lista) if (n.stato === 'gira' && dist(n) < r) allerta(n); };

  function spara(n, x, y, z, vel, danno, disp = .03) { v.set(P.x + P.vx * .18 - x, P.y + 1.15 - y, P.z + P.vz * .18 - z).normalize(); v.x += (Math.random() - .5) * disp * 2; v.y += (Math.random() - .5) * disp; v.z += (Math.random() - .5) * disp * 2; v.normalize(); colpi.push({ x, y, z, dx: v.x, dy: v.y, dz: v.z, vel, danno, t: 0 }); E.lampo(x, y, z, .45, .12, ROSSO); suona('laser', forte(n, 1)); }

  function muovi(n, dt, dx, dz, vel) {
    vel *= n.stato === 'gira' ? 1 : n.vk || 1; const D = n.D, k = 1 - Math.exp(-dt * 7); n.vx += (dx * vel - n.vx) * k; n.vz += (dz * vel - n.vz) * k; const d6 = Math.exp(-dt * 5); n.k.x *= d6; n.k.z *= d6;
    let sx = 0, sz = 0; for (const m of lista) { if (m === n || m.morto || m.tipo === 'drone') continue; const ax = n.x - m.x, az = n.z - m.z, q = ax * ax + az * az, R = D.r + m.D.r + .35; if (q < R * R && q > 1e-4) { const l = Math.sqrt(q); sx += ax / l * (R - l) * 5; sz += az / l * (R - l) * 5; } }
    const nx = n.x + (n.vx + n.k.x + sx) * dt, nz = n.z + (n.vz + n.k.z + sz) * dt, r = Math.min(.42, D.r); let bloc = null;
    if (!C.ostacolo(nx, nz, n.y, 1.6, r)) { n.x = nx; n.z = nz; } else { bloc = C.ostacolo(nx, nz, n.y, 1.6, r); if (!C.ostacolo(nx, n.z, n.y, 1.6, r)) n.x = nx; else if (!C.ostacolo(n.x, nz, n.y, 1.6, r)) n.z = nz; else if (C.ostacolo(n.x, n.z, n.y, 1.6, r * .6)) { n.x = nx; n.z = nz; } }
    // ti stanno addosso, non dentro: a meno di un braccio non si arriva
    { const ax = n.x - P.x, az = n.z - P.z, R = D.r + .66, q = Math.hypot(ax, az); if (q < R && Math.abs(P.y - n.y) < 1.6) { const l = q || .01, x = P.x + ax / l * R, z = P.z + az / l * R; if (!C.ostacolo(x, z, n.y, 1.6, r)) { n.x = x; n.z = z; } } }
    // sui tetti ci si arrampica: nessuno sta al sicuro per sempre
    n.scala = 0; if (bloc && bloc.y1 < 60 && P.y > n.y + 1.1 && (n.tipo === 'margherita' || n.tipo === 'rossa') && dist(n) < 26 && bloc.y1 < P.y + 4) { n.y += 4.4 * dt; n.vy = 0; n.scala = 1; n.att = .5 + .5 * Math.sin(n.fase * 2); n.fase += dt * 9; if (n.y > bloc.y1 - .5) { n.y = bloc.y1; n.x += dx * .5; n.z += dz * .5; } }
    else { const h = C.altezza(n.x, n.z, n.y, .6, .2); if (n.y > h + .02) { n.vy -= 19 * dt; n.y = Math.max(h, n.y + n.vy * dt); } else { n.y += Math.min(h - n.y, dt * 6); n.vy = 0; } }
    const c = Math.hypot(n.vx, n.vz); n.corsa += (Math.min(1.35, c / 4.4) - n.corsa) * Math.min(1, dt * 8); n.fase += dt * (c > .2 ? 3.4 + c * 1.55 : 1.2) / Math.sqrt(D.scala); return c;
  }
  const gira = (n, dx, dz, dt, k = 8) => { const a = Math.atan2(dx, dz); n.yaw += Math.atan2(Math.sin(a - n.yaw), Math.cos(a - n.yaw)) * Math.min(1, dt * k); };

  function pensa(n, dt) {
    const D = n.D, dx = P.x - n.x, dz = P.z - n.z, d = Math.hypot(dx, dz) || 1e-3, dy = P.y - n.y; n.t += dt; n.cool -= dt; n.lampo = Math.max(0, n.lampo - dt * 7); n.dt -= dt;
    if (n.dt <= 0) { n.dt = .22 + Math.random() * .12; const y = n.y + (n.tipo === 'drone' ? 0 : 1.7 * D.scala); n.vede = d < 60 && C.vede(o.set(n.x, y, n.z), v.set(P.x, P.y + 1.45, P.z)); if (n.stato === 'gira' && !A.morto && n.vede && d < 24) { const davanti = Math.sin(n.yaw) * dx / d + Math.cos(n.yaw) * dz / d; if (davanti > .25 || d < 7 || n.tipo === 'drone' && d < 18) allerta(n); } }
    if (n.stato === 'gira') { n.ira = Math.max(0, n.ira - dt); if (!n.meta || n.t > 6) { n.t = 0; const a = Math.random() * 6.28, r = Math.random() * 8; n.meta = { x: n.casa.x + Math.cos(a) * r, z: n.casa.z + Math.sin(a) * r, fermo: Math.random() < .4 }; } const mx = n.meta.x - n.x, mz = n.meta.z - n.z, l = Math.hypot(mx, mz); const va = l > .6 && !n.meta.fermo; if (n.tipo === 'drone') { vola(n, dt, va ? mx / l : 0, va ? mz / l : 0, 1.4, C.altezza(n.x, n.z, 3, 1) + 4 + Math.sin(n.fase) * .4); if (va) gira(n, mx, mz, dt, 2); return; } muovi(n, dt, va ? mx / l : 0, va ? mz / l : 0, 1); if (va) gira(n, mx, mz, dt, 3); return; }
    n.ira = Math.min(1, n.ira + dt * 2);
    if (A.morto) { muovi(n, dt, 0, 0, 0); return; }
    if (n.tipo === 'drone') {
      const lato = Math.sin(n.seme * 40 + n.fase * .23) > 0 ? 1 : -1, vuole = d > 12 ? 1 : d < 7 ? -1 : 0; vola(n, dt, dx / d * vuole - dz / d * lato * .6, dz / d * vuole + dx / d * lato * .6, D.vel, P.y + 4.6 + Math.sin(n.fase * 1.3) * .8); gira(n, dx, dz, dt, 7);
      if (n.vede && n.cool < 0 && d < 30) { n.mira += dt; n.att = n.mira; if (n.mira > .55) { n.mira = 0; n.cool = 1.7 + Math.random(); spara(n, n.x + dx / d * .45, n.y, n.z + dz / d * .45, 24, D.danno); } } else n.mira = Math.max(0, n.mira - dt); return;
    }
    // la strada: dritto se ti vede ed e' al tuo piano, se no le frecce
    let mx = dx / d, mz = dz / d; const q = C.passi(n.x, n.z); if (!(n.vede && Math.abs(dy) < 1.2 && d < 18) && q > 0 && q < 60000) { C.freccia(n.x, n.z, fr); if (fr.x || fr.z) { mx = fr.x; mz = fr.z; } } else if (q >= 60000 && !n.vede && n.y < 1) { mx = mz = 0; if (n.onda || n.t > 14) { n.persa = (n.persa || 0) + dt; if (n.persa > 5) { const s = postoNascosto(P.x, P.z, 16, 30); if (s) { n.x = s.x; n.z = s.z; n.y = .16; n.persa = 0; } } } }
    if (n.tipo === 'guardia') {
      const lato = Math.sin(n.seme * 50 + Math.floor(n.t * .45) * 2.4) > 0 ? 1 : -1; if (n.vede) { const va = d > 17 ? 1 : d < 8 ? -1 : 0; mx = dx / d * va - dz / d * lato * .8; mz = dz / d * va + dx / d * lato * .8; }
      const spa = n.mira > 0; muovi(n, dt, mx, mz, spa ? .5 : n.vede ? D.vel * .7 : D.vel * 1.35); gira(n, n.vede ? dx : mx, n.vede ? dz : mz, dt);
      if (n.vede && n.cool < 0 && d < 38) { n.mira += dt; n.att += (.95 - n.att) * Math.min(1, dt * 9); n.ira = 1 + n.mira * 3; if (n.mira > .6 + (n.raff || 0) * .14) { n.raff = (n.raff || 0) + 1; const s = Math.sin(n.yaw), c = Math.cos(n.yaw); spara(n, n.x + s * .8 + c * .35, n.y + 1.45, n.z + c * .8 - s * .35, 27, D.danno); if (n.raff >= 3) { n.raff = 0; n.mira = 0; n.cool = 1.3 + Math.random() * 1.2; } } } else { n.mira = 0; n.raff = 0; n.att = Math.max(0, n.att - dt * 3); } return;
    }
    if (n.tipo === 'bruto') {
      if (n.carica > 0) { n.carica -= dt; if (n.carica < 1.05) { const x0 = n.x, z0 = n.z; n.vx = n.cx * 12.5; n.vz = n.cz * 12.5; muovi(n, dt, n.cx, n.cz, 12.5); n.att = .7; if (d < 2 && Math.abs(dy) < 2 && !n.preso) { n.preso = 1; su.danno(D.danno, n.x, n.z); P.colpisci(n.cx, n.cz, 11); ctx.corpo?.scuoti?.(1); } if (Math.hypot(n.x - x0, n.z - z0) < dt * 4 && n.carica < .95) { n.carica = 0; n.cool = 2.8; n.att = 0; n.stordito = 1.5; suona('pesta', forte(n, .8)); E.lampo(n.x, n.y + .2, n.z, 4, .4, [.9, .8, .6], 1); E.emetti(v.set(n.x, n.y + 1.5, n.z), v2.set(0, 1, 0), 22, 5, COLORI.POLVERE, 1.4); } } else { muovi(n, dt, 0, 0, 0); gira(n, dx, dz, dt, 5); n.cx = dx / d; n.cz = dz / d; n.ira = 3; } if (n.carica <= 0) { n.cool = 2.4; n.att = 0; } return; }
      if (n.stordito > 0) { n.stordito -= dt; muovi(n, dt, 0, 0, 0); n.cade = .16 * Math.min(1, n.stordito * 3); return; } n.cade = 0;
      if (n.vede && n.cool < 0 && d > 5 && d < 20 && Math.abs(dy) < 1.5) { n.carica = 1.75; n.preso = 0; suona('carica', forte(n, 1.4)); return; }
    }
    const vicino = n.tipo === 'bruto' ? 2.5 : 1.55, fermo = n.att > .05 && n.colpo; muovi(n, dt, fermo ? mx * .3 : mx, fermo ? mz * .3 : mz, D.vel * (d < 2 ? .5 : .85 + n.seme * .3)); gira(n, d < 3 ? dx : mx, d < 3 ? dz : mz, dt, 9);
    if (n.tipo === 'rossa') { n.ira = 1.5 + Math.sin(n.t * (d < 7 ? 30 : 12)); if (n.colpo) { n.colpo -= dt; n.lampo = Math.sin(n.colpo * 60) > 0 ? 1 : 0; if (n.colpo <= 0) { n.hp = 0; muori(n, v2.set(0, 0, 0).clone(), true); } } else if (d < 2.1 && Math.abs(dy) < 1.8) { n.colpo = .42; suona('mira', 1); } return; }
    if (n.scala) return;
    if (n.colpo) { n.colpo -= dt; const k = 1 - n.colpo / .42; n.att = k < .7 ? k / .7 : 1 - (k - .7) / .3; if (k > .62 && !n.dato) { n.dato = 1; suona('graffio', forte(n)); if (d < vicino + .55 && Math.abs(dy) < 1.7) su.danno(D.danno, n.x, n.z); } if (n.colpo <= 0) { n.colpo = 0; n.att = 0; n.cool = .65 + Math.random() * .6; } }
    else if (d < vicino && n.cool < 0 && Math.abs(dy) < 1.6 && turno <= 0) { n.colpo = .42; n.dato = 0; turno = .34; } else n.att *= .85;
  }
  function vola(n, dt, dx, dz, vel, y) { const k = 1 - Math.exp(-dt * 2.6); n.vx += (dx * vel - n.vx) * k; n.vz += (dz * vel - n.vz) * k; n.k.x *= .93; n.k.z *= .93; const nx = n.x + (n.vx + n.k.x) * dt, nz = n.z + (n.vz + n.k.z) * dt; const b = C.ostacolo(nx, nz, n.y - .5, 1, .6, 0); if (!b) { n.x = nx; n.z = nz; } else { y = Math.max(y, Math.min(b.y1 + 1, n.y + 4)); n.vx *= .6; n.vz *= .6; if (b.y1 > n.y + 9) { const t = n.vx; n.vx = -n.vz; n.vz = t; } } n.y += (y - n.y) * Math.min(1, dt * 1.8); n.fase += dt; }

  /* ---- Edward ---- */
  const boss = { vivo: false, x: 0, y: .16, z: -150, yaw: 0, hp: 0, max: 540, fase: 0, corsa: 0, att: 0, cade: 0, lampo: 0, t: 0, cool: 3, atto: null, S: 7.2, b: [], onde: [], razzi: [], raggio: null };
  { const S = boss.S, loc = (dx, y, dz) => ({ x: boss.x + Math.cos(boss.yaw) * dx * S + Math.sin(boss.yaw) * dz * S, y: boss.y + y * S, z: boss.z - Math.sin(boss.yaw) * dx * S + Math.cos(boss.yaw) * dz * S }); boss.loc = loc; const add = (parte, f) => { const b = bersaglio(boss, parte, f); b.userData.boss = parte; b.userData.forma = f; b.removeFromParent(); boss.b.push(b); };
    add('occhio', () => ({ ...loc(0, 1.78, .22), r: 1.25 })); add('cuore', () => ({ ...loc(0, 1.42, .3), r: 1.05 })); add('ginocchio', () => ({ ...loc(-.16, .5, .06), r: .95 })); add('ginocchio', () => ({ ...loc(.16, .5, .06), r: .95 })); add('corpo', () => ({ ...loc(0, .9, 0), r: 2.2, h: 5.9 })); add('corpo', () => ({ ...loc(-.16, 0, 0), r: .8, h: 6.4 })); add('corpo', () => ({ ...loc(.16, 0, 0), r: .8, h: 6.4 })); }
  boss.nasci = () => { Object.assign(boss, { vivo: true, x: 0, z: -150, yaw: 0, hp: boss.max, cade: 0, t: 0, cool: 3.2, atto: null, y: -14, att: 0 }); boss.b.forEach(b => g.add(b)); suona('allarme'); };
  boss.via = () => { boss.vivo = false; boss.morente = 0; boss.onde.length = boss.razzi.length = 0; boss.raggio = null; boss.b.forEach(b => b.removeFromParent()); };
  boss.ferisci = (d, parte) => { if (!boss.vivo) return; const k = { occhio: 2.2, cuore: 1.8, ginocchio: 1.2, corpo: .4 }[parte]; boss.hp -= d * k; if (k > 1) boss.lampo = 1; else boss.lampo = Math.max(boss.lampo, .25); if (boss.hp <= 0) { boss.vivo = false; boss.morente = .001; boss.b.forEach(b => b.removeFromParent()); boss.onde.length = boss.razzi.length = 0; boss.raggio = null; for (const n of [...lista]) if (!n.morto) { n.hp = 0; muori(n, v2.set(0, 0, 1).clone(), true); } } };
  function capo(dt) {
    const B = boss, S = B.S; B.lampo = Math.max(0, B.lampo - dt * 6);
    if (B.morente) { B.morente += dt; const m = B.morente; if (m < 3.6 && Math.random() < dt * 7) { const q = B.loc((Math.random() - .5) * .8, .5 + Math.random() * 1.4, .2); E.lampo(q.x, q.y, q.z, 4, .5, [2, .8, .3]); suona('bum', .5); ctx.corpo?.scuoti?.(.4); } B.att = Math.max(0, B.att - dt); if (m > 3) B.cade = Math.min(1, Math.pow((m - 3) / 1.5, 2)); if (m > 4.5 && !B.steso) { B.steso = 1; suona('pesta', 1.5); suona('bum', 1); ctx.corpo?.scuoti?.(1.2); E.lampo(B.x, 1, B.z, 30, 1.1, [1.6, 1.2, .8], 1); su.capoMorto(); } return; }
    if (!B.vivo) return; const dx = P.x - B.x, dz = P.z - B.z, d = Math.hypot(dx, dz) || 1, rab = B.hp < B.max * .5 ? 1 : 0; B.t += dt;
    if (B.t < 3.2) { B.y = -14 + 14.16 * Math.min(1, B.t / 2.8); if (Math.random() < dt * 10) { suona('pesta', .25); ctx.corpo?.scuoti?.(.35); E.emetti(v.set((Math.random() - .5) * 9, .3, -150 + (Math.random() - .5) * 9), v2.set(0, 1, 0), 8, 6, COLORI.POLVERE, 1); } return; } B.y = .16; B.cool -= dt * (1 + rab * .45);
    const a = Math.atan2(dx, dz); B.yaw += Math.atan2(Math.sin(a - B.yaw), Math.cos(a - B.yaw)) * Math.min(1, dt * 1.3); const va = d > 13 && !B.atto ? 2.9 + rab : 0; B.x = Math.max(-40, Math.min(38, B.x + Math.sin(B.yaw) * va * dt)); B.z = Math.max(-158, Math.min(-126, B.z + Math.cos(B.yaw) * va * dt)); B.corsa += ((va ? .75 : 0) - B.corsa) * Math.min(1, dt * 3); const f0 = Math.floor(B.fase / Math.PI); B.fase += dt * (va ? 2.3 : .5); if (va && Math.floor(B.fase / Math.PI) !== f0) { suona('pesta', .45); ctx.corpo?.scuoti?.(.28); }
    if (B.cool < 0 && !B.atto) { const r = Math.random(); B.atto = d < 15 && r < .5 ? 'pesta' : r < .38 ? 'razzi' : r < .72 ? 'raggio' : lista.length < 7 ? 'chiama' : 'razzi'; B.ta = 0; B.fatto = 0; if (B.atto === 'pesta') suona('carica', 1.6); if (B.atto === 'raggio') { suona('mira', 1.6); B.raggio = { x: B.x + dx * .5, z: B.z + dz * .5, y: P.y }; } }
    if (B.atto) {
      B.ta += dt; const t = B.ta;
      if (B.atto === 'pesta') { B.att = t < .95 ? t / .95 : Math.max(0, 1 - (t - .95) * 5); if (t > .95 && !B.fatto) { B.fatto = 1; suona('pesta', 1.4); ctx.corpo?.scuoti?.(1); E.lampo(B.x, .4, B.z, 36, 2.2, [2.2, .5, .2], 1); B.onde.push({ x: B.x, z: B.z, r: 2, preso: 0 }); if (rab) B.onde.push({ x: B.x, z: B.z, r: -9, preso: 0, due: 1 }); } if (t > 1.5) fine(1.9); }
      if (B.atto === 'razzi') { B.att = Math.min(.6, t); const n = 7 + rab * 4; while (B.fatto < n && t > .5 + B.fatto * .16) { B.fatto++; const q = B.fatto === 1 ? { x: P.x + P.vx * .9, z: P.z + P.vz * .9 } : { x: P.x + (Math.random() - .5) * 17, z: P.z + (Math.random() - .5) * 17 }; const y = C.altezza(q.x, q.z, P.y + 1, 1); B.razzi.push({ ...q, y, t: 1.35 }); E.lampo(q.x, y + .1, q.z, 3.6, 1.35, [2, .2, .12], 1); const s = B.loc(0, 2, -.1); E.tratto(s, { x: s.x + (Math.random() - .5) * 8, y: 23.4, z: s.z }, .3, ROSSO, .4); suona('laser', .8); } if (t > 2.6) { B.att = 0; fine(1.6); } }
      if (B.atto === 'raggio') { const R = B.raggio, k = t < 1 ? .6 : 2.6 + rab; R.x += (P.x - R.x) * Math.min(1, dt * k * .8); R.z += (P.z - R.z) * Math.min(1, dt * k * .8); R.y += (P.y + .9 - R.y) * Math.min(1, dt * 3); const s = B.loc(0, 1.8, .26); v.set(R.x - s.x, R.y - s.y, R.z - s.z); const L = v.length(); v.divideScalar(L); const m = C.raggio(s.x, s.y, s.z, v.x, v.y, v.z, L + 14), e = v2.copy(v).multiplyScalar(m).add(o.set(s.x, s.y, s.z)); E.tratto(s, e, t < 1 ? .05 : .55 + Math.sin(t * 40) * .12, t < 1 ? [.9, .1, .06] : [2.6, .42, .22], .05); if (t > 1) { if (Math.random() < dt * 30) { E.lampo(e.x, e.y, e.z, 1.3, .25, [2, .6, .3]); E.emetti(e, o.set(0, 1, 0), 3, 5, COLORI.SCINTILLA, 1.4); } const t2 = Math.max(0, Math.min(m, (P.x - s.x) * v.x + (P.y + 1 - s.y) * v.y + (P.z - s.z) * v.z)), q = Math.hypot(s.x + v.x * t2 - P.x, s.y + v.y * t2 - P.y - 1, s.z + v.z * t2 - P.z); if (q < .95) { B.brucia = (B.brucia || 0) + dt; if (B.brucia > .16) { B.brucia = 0; su.danno(9, B.x, B.z); } } if (Math.random() < dt * 14) suona('laser', .5); } if (t > 3.9 + rab) { B.raggio = null; fine(1.8); } }
      if (B.atto === 'chiama') { B.att = Math.min(1, t * 1.4); if (t > .9 && !B.fatto) { B.fatto = 1; suona('allarme', .8); for (let i = 0; i < 5 + rab * 2; i++) { const s = postoNascosto(P.x, P.z, 9, 26, true); if (s) nasce(['margherita', 'margherita', 'rossa', 'guardia', 'drone'][i % 5], s, 1); } } if (t > 1.5) { B.att = 0; fine(2.2); } }
    }
    function fine(c) { B.atto = null; B.cool = c; B.att = 0; }
    for (let i = B.onde.length - 1; i >= 0; i--) { const w = B.onde[i], r0 = w.r; w.r += dt * 15; if (w.due && r0 < 0 && w.r >= 0) E.lampo(w.x, .5, w.z, 36, 2.2, [2.2, .5, .2], 1); const q = Math.hypot(P.x - w.x, P.z - w.z); if (!w.preso && w.r > 0 && Math.abs(q - w.r) < 1 && P.y < .95) { w.preso = 1; su.danno(26, w.x, w.z); P.colpisci((P.x - w.x) / (q || 1), (P.z - w.z) / (q || 1), 9); } if (w.r > 35) B.onde.splice(i, 1); }
    for (let i = B.razzi.length - 1; i >= 0; i--) { const r = B.razzi[i]; r.t -= dt; if (r.t < .16 && !r.f) { r.f = 1; E.tratto({ x: r.x, y: 23.4, z: r.z }, { x: r.x, y: r.y, z: r.z }, .4, [2, .7, .3], .2); } if (r.t <= 0) { scoppia(r.x, r.y + .5, r.z, 3.7, 40, 6); B.razzi.splice(i, 1); } }
  }

  function strada(q) { if (Math.hypot(P.x - gx, P.z - gz) > q) { gx = P.x; gz = P.z; C.campo(P.x, P.z, 64); } }
  function postoNascosto(x, z, da, a, anche = false) { strada(5); for (let i = 0; i < 40; i++) { const an = Math.random() * 6.283, r = da + Math.random() * (a - da), X = x + Math.cos(an) * r, Z = z + Math.sin(an) * r; if (!C.aperto(X, Z)) continue; const p = C.passi(X, Z); if (p > 44) continue; if (!anche && i < 26 && C.vede(o.set(P.x, P.y + 1.6, P.z), v.set(X, 1.5, Z))) continue; return { x: X, z: Z }; } return null; }
  function nasce(tipo, s, duro = 1) { const n = nuovo(tipo, s.x, C.altezza(s.x, s.z, 1.2), s.z, { caccia: true, onda: true, duro }); if (n) { E.lampo(s.x, 1.2, s.z, 1.7, .6, [1.6, .2, .12]); E.lampo(s.x, .3, s.z, 2.4, .6, [1.6, .2, .12], 1); } return n; }

  /* ---- LA PRESA (mischia.js): qui i nemici sono numeri, non oggetti; chi viene preso ha un manico invisibile che le mani
     spostano, e il suo posto si legge da li'. Si prendono margherite e petali rossi (che lanciati scoppiano dove cadono);
     la guardia e il bruto si spingono e basta ---- */
  const pezzi = [], PRENDE = { margherita: 1, rossa: 1 }, terra = (x, z) => C.altezza(x, z, P.y + 1.1, .3, .1), SU = new T.Vector3(0, 1, 0);
  const libera = n => n && !n.morto && !n.inMano && !n.volo && lista.includes(n);
  function giu(n, t) { n.giu = Math.max(n.giu || 0, t); n.colpo = 0; n.att = 0; n.mira = 0; if (n.stato === 'gira') n.stato = 'caccia'; }
  const prese = {
    libero: (x, z) => !C.ostacolo(x, z, P.y + .1, 1.5, .28), terra, vivo: n => !n.morto && lista.includes(n), radice: n => n.manico, fianchi: n => .95 * n.D.scala,
    cerca(q, f, R) { let best = null, bd = R + .25; for (const n of lista) { if (!PRENDE[n.tipo] || !libera(n) || Math.abs(n.y - P.y) > 1.3) continue; const dx = n.x - q.x, dz = n.z - q.z, d = Math.hypot(dx, dz); if (d > bd || d > .5 && (dx * f.x + dz * f.z) / d < .42) continue; best = n; bd = d; } return best && { chi: best, d: bd }; },
    afferra(n) { if (!n.manico) n.manico = new T.Object3D(); if (!n.manico.parent) g.add(n.manico); n.manico.position.set(n.x, n.y, n.z); n.manico.rotation.set(0, n.yaw, 0); n.inMano = true; n.colpo = 0; n.att = 0; n.giu = 0; n.cade = 0; n.scala = 0; n.k.x = n.k.z = n.vx = n.vz = 0; if (n.stato === 'gira') allerta(n); suona('urlo', .8); return true; },
    posa(n, t, dt, k) { n.fase += dt * (15 + k * 9); n.corsa = 1.15; n.att = .45 + .4 * Math.sin(t * 11 + n.seme * 9); n.ira = 1.4 + k; },
    lascia(n, scappa) { molla(n); if (!n.morto) { n.y = Math.max(terra(n.x, n.z), n.y - .3); n.cool = scappa ? .25 : .9; } },
    strappa(n, lato, av) {
      const h = 1 * n.D.scala, q = v.set(n.x, n.y + h, n.z).clone(); molla(n); n.testa = 1; suona('strappo', 1);
      for (const [m, s] of [[2, 1], [3, -1]]) pezzi.push({ x: n.x, y: n.y + (m === 2 ? .25 : 0), z: n.z, vx: lato.x * 3.2 * s + av.x * 1.4, vy: m === 2 ? 3.4 : 2.2, vz: lato.z * 3.2 * s + av.z * 1.4, yaw: n.yaw, lean: -.2, w: -s * 6, m, seme: n.seme, sc: n.D.scala, rossa: n.tipo === 'rossa', t: 0 });
      E.emetti(q, SU, hi ? 90 : 50, 5, COLORI.ROSSO, 1.7); E.emetti(q, av, hi ? 40 : 22, 3.6, COLORI.ROSSO, 1.2); E.petali(q, SU, hi ? 26 : 16); for (let i = 0; i < 4; i++) E.chiazza(n.x + (Math.random() - .5) * 2, n.z + (Math.random() - .5) * 2, .5 + Math.random() * .9, n.y);
      n.morto = true; n.t = 99; for (const b of n.b) b.removeFromParent(); lista.splice(lista.indexOf(n), 1); su.morto(n, true); if (n.tipo === 'rossa') scoppia(q.x + av.x * 3, q.y, q.z + av.z * 3, 3.4, 8, 8);
    },
    vola(n) { n.inMano = false; n.volo = true; },
    atterra(n, vel, dir, muro) {
      molla(n); n.y = terra(n.x, n.z); if (n.tipo === 'rossa') { n.hp = 0; return muori(n, v2.copy(dir).clone(), true); }
      suona('pesta', .35); E.emetti(v.set(n.x, n.y + .3, n.z), SU, 14 + vel * 2 | 0, 2.6, COLORI.ROSSO, 1.2); E.chiazza(n.x, n.z, .7 + Math.random() * .5, n.y); n.hp -= muro ? 2.4 + vel * .4 : vel * .24; if (n.hp <= 0) muori(n, v2.copy(dir).clone(), muro); else giu(n, 1.7);
    },
    spingi(q, f, R, forza) {
      let quanti = 0; for (const n of lista) { if (n.tipo === 'drone' || !libera(n) || Math.abs(n.y - P.y) > 1.5) continue; const dx = n.x - q.x, dz = n.z - q.z, d = Math.hypot(dx, dz) || .01; if (d > R + .3 || d > .5 && (dx * f.x + dz * f.z) / d < .35) continue; const peso = n.tipo === 'bruto' ? .18 : n.tipo === 'guardia' ? .6 : 1, k = forza * (1.25 - .45 * d / R) * peso * 1.5; n.k.x += (dx / d * .5 + f.x * .5) * k; n.k.z += (dz / d * .5 + f.z * .5) * k; if (peso === 1 && (Math.random() < .6 || d < 1)) giu(n, 1.25); else { n.colpo = 0; n.att = 0; n.cool = Math.max(n.cool, .6); } if (n.stato === 'gira') allerta(n); quanti++; }
      if (quanti) E.emetti(v.set(q.x + f.x * 1.1, P.y + 1.1, q.z + f.z * 1.1), v2.set(f.x, .3, f.z), 8, 2, COLORI.ROSSO, .8); return quanti;
    },
    urta(x, z, r, dir, forza, escl) { let si = false; for (const n of [...lista]) { if (n === escl || n.tipo === 'drone' || !libera(n) || n.giu > 0 || Math.hypot(n.x - x, n.z - z) > r + n.D.r + .15) continue; n.k.x += dir.x * forza * .8; n.k.z += dir.z * forza * .8; ferisci(n, n.tipo === 'bruto' ? 4 : 1.6, v2.copy(dir).clone(), 'corpo'); if (!n.morto && n.tipo !== 'bruto') giu(n, 1.4); si = true; if (escl && escl.tipo === 'rossa') { escl.volo = false; molla(escl); escl.hp = 0; muori(escl, dir.clone(), true); break; } } return si; }
  };
  function molla(n) { n.inMano = n.volo = false; n.piega = 0; n.corsa = 0; n.att = 0; n.manico && n.manico.removeFromParent(); }
  function segue(n) { const m = n.manico; n.x = m.position.x; n.y = m.position.y; n.z = m.position.z; n.yaw = m.rotation.y; n.piega = m.rotation.x; }
  function volanti(dt) { for (let i = pezzi.length - 1; i >= 0; i--) { const q = pezzi[i]; q.t += dt; if (!q.fermo) { q.vy -= 17 * dt; const nx = q.x + q.vx * dt, nz = q.z + q.vz * dt; if (!C.ostacolo(nx, nz, q.y + .2, .6, .2)) { q.x = nx; q.z = nz; } else q.vx = q.vz = 0; q.y += q.vy * dt; q.lean += q.w * dt; const h = C.altezza(q.x, q.z, q.y + .8, .2) + .1 - (q.m === 2 ? .15 : 0); if (q.y <= h && q.vy < 0) { q.y = h; q.fermo = 1; q.lean = Math.sin(q.lean) > 0 ? 1.5 : -1.5; E.chiazza(q.x, q.z, .8, h); suona('pesta', .2); } } if (q.t > 7) q.y -= dt * .3; if (q.t > (hi ? 10 : 6)) pezzi.splice(i, 1); } }

  function update(dt) {
    volanti(dt); turno -= dt;   // le margherite graffiano una alla volta: si legge, e ci si salva
    if ((campoT -= dt) <= 0 && lista.length) { campoT = .3; strada(.9); }
    for (let i = lista.length - 1; i >= 0; i--) { const n = lista[i]; if (n.morto) { n.t += dt; n.lampo = Math.max(0, n.lampo - dt * 7); n.k.x *= .9; n.k.z *= .9; if (n.tipo === 'drone') { n.vy -= 14 * dt; n.y = Math.max(C.altezza(n.x, n.z, n.y), n.y + n.vy * dt); n.yaw += dt * 9; } else { n.cade = Math.min(1, n.cade + dt * (1.4 + n.cade * 5)); if (!C.ostacolo(n.x + n.k.x * dt, n.z + n.k.z * dt, n.y, 1.2, .3)) { n.x += n.k.x * dt; n.z += n.k.z * dt; } n.corsa *= .9; } if (n.t > (n.tipo === 'rossa' || n.tipo === 'drone' ? 1.2 : hi ? 9 : 4)) { if (n.tipo !== 'rossa' && n.t < 11) n.y -= dt * .35; if (n.tipo === 'rossa' || n.t > 10.5 || !hi || n.tipo === 'drone') lista.splice(i, 1); } continue; }
      if (n.inMano || n.volo) { segue(n); n.lampo = Math.max(0, n.lampo - dt * 7); continue; }
      if (n.giu > 0) { n.giu -= dt; n.lampo = Math.max(0, n.lampo - dt * 7); muovi(n, dt, 0, 0, 0); n.cade += ((n.giu > .45 ? .97 : 0) - n.cade) * Math.min(1, dt * (n.giu > .45 ? 9 : 6)); if (n.giu <= 0) { n.cade = 0; n.cool = Math.max(n.cool, .3); } continue; }
      pensa(n, dt); if (!n.onda && dist(n) > 95) { for (const b of n.b) b.removeFromParent(); lista.splice(i, 1); } }
    capo(dt);
    for (let i = colpi.length - 1; i >= 0; i--) { const c = colpi[i], s = c.vel * dt; c.t += dt; const m = C.raggio(c.x, c.y, c.z, c.dx, c.dy, c.dz, s); v.set(c.x, c.y, c.z); c.x += c.dx * m; c.y += c.dy * m; c.z += c.dz * m; E.tratto({ x: c.x - c.dx * .9, y: c.y - c.dy * .9, z: c.z - c.dz * .9 }, c, .075, ROSSO, .045); const t2 = Math.max(0, Math.min(m, (P.x - v.x) * c.dx + (P.z - v.z) * c.dz)), hx = v.x + c.dx * t2 - P.x, hz = v.z + c.dz * t2 - P.z, hy = v.y + c.dy * t2 - P.y; if (hx * hx + hz * hz < .17 && hy > 0 && hy < 1.8) { su.danno(c.danno, c.x - c.dx * 8, c.z - c.dz * 8); colpi.splice(i, 1); continue; } if (m < s - .001 || c.t > 3) { if (m < s) { E.lampo(c.x, c.y, c.z, .5, .18, ROSSO); E.emetti(c, o.set(-c.dx, .5, -c.dz), 4, 3, COLORI.SCINTILLA, 1); } colpi.splice(i, 1); } }
    for (const q of torrette) { q.t -= dt; if (q.t > 0) { if (q.n && !q.n.morto) q.yaw += Math.atan2(Math.sin(Math.atan2(q.n.x - q.x, q.n.z - q.z) - q.yaw), Math.cos(Math.atan2(q.n.x - q.x, q.n.z - q.z) - q.yaw)) * Math.min(1, dt * 12); else q.yaw += dt * .4; continue; } q.t = .24; if (!q.n || q.n.morto || Math.hypot(q.n.x - q.x, q.n.z - q.z) > 26 || Math.random() < .1) { q.n = null; let best = 24; for (const n of lista) if (!n.morto && n.stato !== 'gira') { const d = Math.hypot(n.x - q.x, n.z - q.z); if (d < best && C.vede(o.set(q.x, q.y + 1.1, q.z), v.set(n.x, n.y + (n.tipo === 'drone' ? 0 : 1.3), n.z))) { best = d; q.n = n; } } } if (q.n) { const n = q.n, y = n.y + (n.tipo === 'drone' ? 0 : 1.25 * n.D.scala), l = Math.hypot(n.x - q.x, n.z - q.z) || 1; E.tratto({ x: q.x + (n.x - q.x) / l * .9, y: q.y + .85, z: q.z + (n.z - q.z) / l * .9 }, { x: n.x, y, z: n.z }, .04, ACCESO, .07); suona('torretta', Math.max(0, 1 - Math.hypot(q.x - P.x, q.z - P.z) / 40)); ferisci(n, 1.15, v2.clone().set((n.x - q.x) / l, 0, (n.z - q.z) / l), 'corpo'); } }
    // si consegna tutto alla scheda video
    for (const k of ['margherite', 'guardie', 'droni', 'torrette', 'gigante']) F[k].azzera();
    for (const n of lista) { const D = n.D; if (n.tipo === 'drone') { F.droni.metti(n.x, n.y, n.z, n.yaw, 0, 0, 0, 0, 1 + n.mira * .15, n.lampo, 1, n.seme, 1, 1, 1, n.ira + n.mira * 3); } else if (n.tipo === 'guardia') F.guardie.metti(n.x, n.y, n.z, n.yaw, n.fase, n.corsa, n.att, n.cade, D.scala, n.lampo, 1, n.seme, 1, 1, 1, n.ira); else { const r = n.tipo === 'rossa'; F.margherite.metti(n.x, n.y, n.z, n.yaw, n.fase, n.corsa, n.att, n.cade, D.scala * (.95 + n.seme * .1), n.lampo, n.testa, n.seme, r ? 2.6 : 1, r ? .12 : 1, r ? .1 : 1, r ? 1.4 + n.ira : n.ira * .9, 0, 0, 0, n.piega || 0); } }
    for (const q of pezzi) F.margherite.metti(q.x, q.y, q.z, q.yaw, 0, 0, q.m === 2 ? .3 : 0, 0, q.sc, 0, 1, q.seme, q.rossa ? 2.6 : 1, q.rossa ? .12 : 1, q.rossa ? .1 : 1, 0, 0, 0, q.m, q.lean);
    for (const q of torrette) F.torrette.metti(q.x, q.y, q.z, q.yaw, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0); if (boss.vivo || boss.morente) F.gigante.metti(boss.x, boss.y, boss.z, boss.yaw, boss.fase, boss.corsa, boss.att, boss.cade, boss.S, boss.lampo * .5, 1, .2, 1, 1, 1, boss.atto === 'raggio' ? 2 : .6);
    for (const k of ['margherite', 'guardie', 'droni', 'torrette', 'gigante']) F[k].invia();
  }
  gz = 1e9;
  const pulisci = soloOnde => { for (let i = lista.length - 1; i >= 0; i--) { const n = lista[i]; if (soloOnde && !n.onda) continue; for (const b of n.b) b.removeFromParent(); n.manico && n.manico.removeFromParent(); lista.splice(i, 1); } colpi.length = 0; };
  return { prese, lista, torrette, boss, MAX, nuovo, nasce, postoNascosto, ferisci, muori, scoppia, rumore, bersagli, update, pulisci, get vivi() { let k = 0; for (const n of lista) if (!n.morto) k++; return k; }, get inCaccia() { let k = 0; for (const n of lista) if (!n.morto && n.stato !== 'gira') k++; return k; } };
}
