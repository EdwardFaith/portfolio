/* =========================================================
   LA CASA — costruisce una stanza: i muri storti, la carta da parati, il
   pavimento, i mobili (mobili.js), i ninnoli sparsi, la porta dei grandi
   alle tue spalle, e la TANA dove lui conta. Prova la pianta finche' da
   dove parti si arriva a piedi alla tana, e ci arriva anche lui.
   ========================================================= */
import * as T from 'three';
import { Foglio, guazzo, caso, esa } from './tratto.js?v=2';
import { creaFisica, LX, LZ, ALTO } from './fisica.js?v=2';
import { creaUrti } from './urti.js?v=1';
import { creaSpazio } from './spazio.js?v=1';
import { creaCose } from './cose.js?v=1';
import { M, STANZE, TAVOLE, ROVESCIO, creaBanco, parati, pavimento } from './mobili.js?v=2';
const { PI, sin, cos, min, max, abs, hypot, round } = Math;
export const TIPI = ['camera', 'cucina', 'salotto', 'bagno'];
export const PARTENZA = [0, 14.4], LARGO = 1.5;   // LARGO: quanto spazio vuole lui per passare senza infilarsi da nessuna parte

export function creaCasa(luce) {
  const tinta = c => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };

  /* i muri: quattro, e nessuno e' dritto. Il battiscopa, la cornice, il soffitto che pesa */
  function guscio(r, P, D, n) {
    const m = new Foglio(), p = new Foglio(), z = new Foglio(), st = () => (r() - .5) * 1.5, A = { a: st(), b: st(), c: st(), d: st() }, H = ALTO, U = (x, y) => [x / 8, y / 8];
    // cime: quanto si sposta in alto ogni angolo
    const q = [[-LX, -LZ], [LX, -LZ], [LX, LZ], [-LX, LZ]], su = q.map(([x, y], i) => [x + (.02 + r() * .5) * Math.sign(x), y + (.02 + r() * .5) * Math.sign(y)]);
    for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = su[(i + 1) % 4], d = su[i], L = hypot(b[0] - a[0], b[1] - a[1]), N = 6, id = 20 + i * 17; for (let k = 0; k < N; k++) { const M2 = (s, t, y) => [s[0] + (t[0] - s[0]) * y, s[1] + (t[1] - s[1]) * y], f = [k / N, (k + 1) / N], Q = f.map(e => [M2(a, b, e), M2(d, c, e)]); m.quad([Q[0][0][0], 0, Q[0][0][1]], [Q[1][0][0], 0, Q[1][0][1]], [Q[1][1][0], H, Q[1][1][1]], [Q[0][1][0], H, Q[0][1][1]], P.muro, { id, u: [f[0] * L / 8, 0, f[1] * L / 8, H / 8] }); } }
    p.quad([-LX - .3, 0, LZ + .3], [LX + .3, 0, LZ + .3], [LX + .3, 0, -LZ - .3], [-LX - .3, 0, -LZ - .3], P.terra, { id: 3, u: [0, 0, LX * 2 / 10, LZ * 2 / 10] });
    // il battiscopa: alto quasi come te
    for (const [x, y, w, g] of [[0, -LZ, LX * 2, 0], [LX, 0, LZ * 2, -PI / 2], [0, LZ, LX * 2, PI], [-LX, 0, LZ * 2, PI / 2]]) z.in({ x, z: y, ry: g }, () => { z.scatola(w, 1.5, .26, P.zocc, { z: .1, id: 91 }); z.scatola(w, .2, .42, P.chiaro, { y: 1.5, z: .15, id: 92 }); });
    // la cornice in cima e il soffitto
    for (let i = 0; i < 4; i++) { const a = su[i], b = su[(i + 1) % 4], k = .985; z.asta([a[0] * k, H - .3, a[1] * k], [b[0] * k, H - .3, b[1] * k], .45, .45, P.zocc, { lati: 4, id: 93 }); }
    z.quad([-LX - 2, H - .1, -LZ - 2], [LX + 2, H - .1, -LZ - 2], [LX + 2, H - .1, LZ + 2], [-LX - 2, H - .1, LZ + 2], P.zocc, { id: 94 });
    return { m, p, z };
  }

  /* un arco nel battiscopa: la tana dei topi dei cartoni. Attorno, le lampadine */
  const arco = (w, h, n = 14) => { const L = [[-w, 0], [w, 0]]; for (let i = 0; i <= n; i++) { const a = PI * i / n; L.push([cos(a) * w, h - w + sin(a) * w]); } return L; };
  function faiTana(f, t, P) { f.in({ x: t.x, z: t.z, ry: t.ry }, () => { f.sagoma(arco(1.72, 3.5), .18, P.a, { z: .30, buchi: [arco(1.3, 3.02)] }); f.sagoma(arco(1.3, 3.02), .02, '#070407', { z: .27 }); const u = f.pittura(230, 90, (g, w, h) => { g.fillStyle = P.chiaro; g.beginPath(); g.moveTo(8, 22); g.lineTo(w - 14, 6); g.lineTo(w - 4, h - 20); g.lineTo(18, h - 6); g.fill(); g.fillStyle = '#c9251a'; g.font = '900 66px Boogaloo,Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(w / 2, h / 2 + 2); g.rotate(-.05); g.fillText('TANA', 0, 0); }); f.in({ y: 4.0, z: .3, rz: .06 }, () => f.quadro(4.4, 1.7, u, { z: .05, c: P.chiaro })); }); }

  function stanza(tipo, n, r) {
    const D = STANZE[tipo], rov = n > 1 && n % 4 === 0, P = rov ? ROVESCIO : TAVOLE[tipo][(n > 4 ? 1 : 0) ^ (r() < .35 ? 1 : 0)], B = creaBanco(P, r, n), sp = r() < .5 ? -1 : 1, dis = D.disposizioni[r() * D.disposizioni.length | 0];
    B.f.scatola(.001, .001, .001, P.muro); const G = guscio(r, P, D, n), URTI = creaUrti(); URTI.tieni('muro', G.m.p, 0, G.m.p.length);
    /* mette un pezzo: se tocca qualcuno prova li' accanto, sempre un po' piu' in la'. giri = quanti posti provare. Dentro i muri ci sta sempre */
    const GIRI = [[0, 0]]; for (let q = 1; q <= 7; q++) for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + q * .4; GIRI.push([cos(a) * q * .55, sin(a) * q * .55]); }
    const sovrapposti = (m) => { for (let i = m; i < B.S.length; i++) for (let j = 0; j < m; j++) { const a = B.S[i], b = B.S[j]; if (min(a.y1, b.y1) - max(a.y0, b.y0) > .1 && (a.w + b.w) / 2 - abs(a.x - b.x) > .06 && (a.d + b.d) / 2 - abs(a.z - b.z) > .06) return true; } return false; };
    const metti = (chi, x, z, g, o = {}, giri = GIRI.length) => { for (let k = 0; k < giri; k++) { const m = B.segna(); B.metti(M[chi], x + GIRI[k][0], z + GIRI[k][1], g, o); if (!o.dritto) { const q = URTI.scatola(B.f.p, m[0], B.f.p.length), e = .40; let dx = 0, dz = 0; if (q[0] < -LX + e) dx = -LX + e - q[0]; else if (q[3] > LX - e) dx = LX - e - q[3]; if (q[2] < -LZ + e) dz = -LZ + e - q[2]; else if (q[5] > LZ - e) dz = LZ - e - q[5]; if (dx || dz) B.sposta(m, dx, dz); } if (chi === 'tappeto') return true; if (!sovrapposti(m[3]) && !URTI.prova(chi, B.f.p, m[0], B.f.p.length)) return true; B.torna(m); } return false; };
    // i pezzi grossi; ogni tanto la stanza e' allo specchio
    for (const [chi, x, z, g, o] of dis) if (!metti(chi, x * sp, z, sp < 0 && g % 2 ? 4 - g : g, o || {}, chi === 'specchio' ? 1 : undefined) && chi !== 'specchio') throw Error('non ci sta: ' + chi);
    if (tipo === 'cucina' || tipo === 'bagno') { const x = (tipo === 'cucina' ? dis[3][1] : 1) * sp, z = tipo === 'cucina' ? dis[3][2] : -3, il = B.f.p.length; B.f.asta([x, ALTO, z], [x + .2, 14.6, z], .06, .06, P.scuro); B.f.tornio([[2.1, 0], [.35, 1.7], [.2, 2.0], [0, 2.0]], P.a, { x: x + .2, y: 12.9, z }); B.f.tornio([[2.0, .05], [0, 1.0]], P.chiaro, { x: x + .2, y: 12.9, z }); B.f.palla(.55, .55, .55, '#fff3cf', { x: x + .2, y: 12.9, z }); B.lampade.push([x, 9.6, z, 16.5]); URTI.tieni('lampadario', B.f.p, il, B.f.p.length); B.pezzi.push({ nome: 'lampadario', x, z, g: 0, da: il, a: B.f.p.length, sda: 0, sa: 0 }); }
    if (tipo === 'camera') B.lampade.push([4 * sp, 9, 2, 12]);
    const F = creaFisica(B.S), Gu = () => F.griglia(.5, 1.72, .1), Gl = () => F.griglia(LARGO, 11.9, .3);
    let gu = Gu(), gl = Gl(); if (!F.qui(gu, ...PARTENZA) || !F.qui(gl, PARTENZA[0], PARTENZA[1] - 2)) throw Error('partenza chiusa');
    // la tana: su un muro qualsiasi, lontano da te, dove ci arrivate tutti e due
    let dl = F.onda(gl, PARTENZA[0], PARTENZA[1] - 2); const C = []; for (const [k, m, ry, dx, dz] of [[0, -LZ, 0, 0, 1], [1, LX, -PI / 2, -1, 0], [1, -LX, PI / 2, 1, 0]]) for (let u = -13; u <= 13; u += 1) { const x = k ? m : u, z = k ? u : m; if (k && u > 5) continue; const ax = x + dx * 1.9, az = z + dz * 1.9, e = F.a(dl, ax + dx * .4, az + dz * .4); if (e < 0 || !F.libero(ax, az, 0, 1.3, 5) || !F.libero(ax + dx * 1.6, az + dz * 1.6, 0, 1.1, 5) || B.S.some(b => b.y0 < 6 && abs(b.x - x) < b.w / 2 + (k ? .8 : 2.4) && abs(b.z - z) < b.d / 2 + (k ? 2.4 : .8))) continue; C.push([e, { x, z, ry, dx, dz, ax, az }]); }
    if (!C.length) throw Error('niente tana'); C.sort((a, b) => b[0] - a[0]); const tana = C[r() * min(C.length, 7) | 0][1];
    // i ninnoli: riparano, e si spargono solo se non chiudono niente
    const area = d => d.reduce((s, q) => s + (q >= 0 ? 1 : 0), 0); let a0 = area(F.onda(gl, tana.ax, tana.az)), messi = 0; const quanti = 4 + min(4, n);
    for (let k = 0; k < 90 && messi < quanti; k++) { const chi = D.ninnoli[r() * D.ninnoli.length | 0], x = round((r() - .5) * 25), z = round((r() - .5) * 28), g = r() * 4 | 0; if (hypot(x - PARTENZA[0], z - PARTENZA[1]) < 4.6 || hypot(x - tana.ax, z - tana.az) < 5 || !F.libero(x, z, 0, 1.6, 12)) continue; const m = B.segna(); if (!metti(chi === 'libriP' ? 'libri' : chi, x, z, g, { piedi: chi === 'libriP', k: messi }, 1)) continue; gl = Gl(); const a1 = area(F.onda(gl, tana.ax, tana.az)); if (a0 - a1 > 260) { B.torna(m); if (chi !== 'tappeto') URTI.togli(); continue; } a0 = a1; messi++; }
    gu = Gu(); gl = Gl(); const du = F.onda(gu, ...PARTENZA); if (F.a(du, tana.ax, tana.az) < 0) throw Error('tana chiusa');
    { const i0 = B.f.p.length; faiTana(B.f, tana, P); if (URTI.prova('tana', B.f.p, i0, B.f.p.length)) throw Error('tana coperta'); B.pezzi.push({ nome: 'tana', x: tana.x, z: tana.z, g: 0, da: i0, a: B.f.p.length, sda: 0, sa: 0 }); }
    // sui muri: la porta alle spalle, la finestra, i ritratti
    metti('porta', 0, LZ - .12, 2, { dritto: 1 }, 1); const liberi = []; for (const [k, m, g, U] of [[0, -LZ, 0, [-9.6, -1.4, 6.6]], [1, LX, 3, [-10.5, -1.5, 7.5]], [1, -LX, 1, [-10.5, -1.5, 7.5]], [0, LZ, 2, [-10, 10]]]) for (const u of U) { const x = k ? m : u, z = k ? u : m; if (hypot(x - tana.x, z - tana.z) < 4.6) continue; const co = B.S.some(b => b.y1 > 7.6 && abs(b.x - x) < b.w / 2 + (k ? 2.5 : 3) && abs(b.z - z) < b.d / 2 + (k ? 3 : 2.5)); if (!co) liberi.push([x, z, g]); }
    const cava = () => liberi.splice(r() * liberi.length | 0, 1)[0]; const appendi = (chi, o = {}) => { for (let k = 0; k < 5 && liberi.length; k++) { const w = cava(); if (metti(chi, w[0], w[1], w[2], { dritto: 1, ...o }, 1)) return; liberi.unshift(w); } }; appendi('finestra'); D.muri.forEach((k, i) => appendi(k, { k: i + n }));
    gu = Gu(); gl = Gl(); if (F.a(F.onda(gl, tana.ax, tana.az), PARTENZA[0], PARTENZA[1] - 2) < 0) throw Error('una mensola gli chiude la strada');
    // si disegna: tre pezzi
    const g = new T.Group(), mu = new T.Mesh(G.m.geometria(), guazzo({ luce, mappa: tinta(parati(D.carta, P, r, n)) })), pa = new T.Mesh(G.p.geometria(), guazzo({ luce, mappa: tinta(pavimento(D.terra, P, r)) })), zo = new T.Mesh(G.z.geometria(), guazzo({ luce })), mo = new T.Mesh(B.f.geometria(), guazzo({ luce, mappa: B.f.tinta() })); for (const m of [mu, pa, zo, mo]) { m.raycast = () => { }; g.add(m); }
    const SP = creaSpazio(B.f.p, B.pezzi, B.S, B.cose); { const a = SP.accanto(tana.ax, tana.az, undefined, 4), b = SP.accanto(PARTENZA[0], PARTENZA[1] - 2, undefined, 6); if (a < 0 || b < 0 || SP.onda([a], { sfonda: 0, salta: false })[b] >= 1e9) throw Error('lui non arriva alla tana'); }
    const buone = B.posti.filter(p => SP.d(p.x, p.y + .72, p.z) > .60 && (p.y > .5 || SP.d(p.x, 1.25, p.z) > .12) && abs(p.x) < 14.3 && abs(p.z) < 16.3 && (p.y > .5 ? p.y < 10.5 && F.libero(p.x, p.z, p.y, .42, 2) && abs(F.suolo(p.x, p.z, p.y, .3) - p.y) < .1 : F.a(du, p.x, p.z) >= 0 && F.libero(p.x, p.z, 0, .5, 2)) && hypot(p.x - PARTENZA[0], p.z - PARTENZA[1]) > 6 && hypot(p.x - tana.ax, p.z - tana.az) > 5);
    const io = { tipo, n, nome: D.nome, P, g, F, SP, pezzi: B.pezzi, cose: B.cose, mobili: mo, triangoli: B.f.p, muri: G.m.p, S: B.S, gu, gl, tana, posti: buone, gt: F.griglia(.78, 1.5, .1), rifai() { this.gu = Gu(); this.gl = Gl(); this.gt = F.griglia(.78, 1.5, .1); }, lampade: B.lampade.slice(0, 4), sguardi: B.sguardi, ombrosi: [mo], butta() { io.CO && io.CO.butta(); g.removeFromParent(); g.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); const t = o.material.uniforms && o.material.uniforms.map.value; t && t.dispose(); o.material.dispose(); }); } };
    /* le cose che si muovono: evento(chi, che cosa, quanto, dove) lo sente il gioco */
    io.anima = evento => { io.CO = creaCose({ S: B.S, T: B.f.p, pezzi: B.pezzi, cose: B.cose, mesh: mo, gruppo: g, luce, evento }); return io.CO; };
    /* lui ha sfondato un mobile: si rifa' la mappa. E poi si torna a com'era */
    io.sfonda = (w, da, forza) => { if (!io.CO.sfonda(w, da, forza)) return false; SP.rompi(w); return true; }; io.ripara = () => { io.CO.ripara(); SP.ripara(); io.rifai(); };
    return io;
  }
  return { stanza(tipo, n, r = caso(1 + Math.random() * 2e9 | 0)) { let e = null; for (let k = 0; k < 24; k++) try { const S = stanza(tipo, n, r); if (S.posti.length < 5 && k < 16) throw Error('pochi posti'); return S; } catch (q) { e = q; } throw e; } };
}
