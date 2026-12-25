/* =========================================================
   LA VITA DELLA PIAZZA — chi gira, come, e come se ne va.
   Le sagome vanno per la loro strada: corsie fra i manifesti e i muri,
   si scansano, si fermano a guardare gli schermi, o te. Se spari si
   fermano tutte e ti guardano. Uccise, si sciolgono; piu' tardi ne
   arriva un'altra da lontano. I conigli stanno seduti davanti agli
   schermi, le lumache strisciano sui bordi.
   Chi si puo' colpire lo legge ovunque.js: sa (sagome), co, lu.
   ========================================================= */
import { passo, ritmo, NOMI_CORPI } from './creature.js?v=3';

const avv = (a, b, k) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return a + d * k; }, lim = (v, a, b) => v < a ? a : v > b ? b : v, diff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/* come cammina ognuno: velocita', mezzo passo, quanto muove le braccia, quanto pende in avanti, il ginocchio molle, la testa */
const ANDATURA = {
  uomo: { v: .92, A: .30, br: [.42, .05], inc: .035, molle: .004, giu: .06 }, donna: { v: .72, A: .235, br: [.26, .26], inc: .05, molle: .004, giu: .30 },
  vecchio: { v: .46, A: .165, br: [.20, .10], inc: .0, molle: .030, giu: .10 }, cappa: { v: .58, A: .20, br: [.10, .10], inc: .06, molle: .004, giu: .16 }
};

export function animaPiazza({ K, hi, P, suolo, bordi, fuoco, seduti, grande }) {
  let s = 1234; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a);
  /* le corsie: una griglia di incroci, si va da uno all'altro */
  const GX = [-12.4, -9.2, -3.4, 0, 3.4, 9.2, 12.4], GZ = [12.0, 3.7, -3.8, -11.3, -18.8, -26.2, -31.2], ok = GX.map(x => GZ.map(z => suolo(x, z, .4)));
  const via = (i, j, a, b) => { if (!ok[a]?.[b]) return false; for (let k = 1; k < 6; k++) { const t = k / 6; if (!suolo(GX[i] + (GX[a] - GX[i]) * t, GZ[j] + (GZ[b] - GZ[j]) * t, .42)) return false; } return true; };
  const VIE = GX.map((_, i) => GZ.map((_, j) => ok[i][j] ? [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => via(i, j, i + a, j + b)) : []));
  const nodo = lon => { let m = null, dm = -1; for (let k = 0; k < 24; k++) { const i = R() * GX.length | 0, j = R() * GZ.length | 0; if (!VIE[i][j].length) continue; const d = Math.hypot(GX[i] - P.x, GZ[j] - P.z), vic = sa.some(c => !c.morto && Math.hypot(c.x - GX[i], c.z - GZ[j]) < 1.6); if (d > lon && !vic) return [i, j]; if (d > dm) { dm = d; m = [i, j]; } } return m; };
  function scegli(c) { const V = VIE[c.i][c.j]; if (!V.length) return; const dritto = V.find(v => c.dir && v[0] === c.dir[0] && v[1] === c.dir[1]), altre = V.filter(v => !c.dir || v[0] !== -c.dir[0] || v[1] !== -c.dir[1]); const v = dritto && R() < .66 ? dritto : altre.length ? altre[R() * altre.length | 0] : V[0]; c.dir = v; c.i += v[0]; c.j += v[1]; c.tx = GX[c.i] + Rr(-.45, .45); c.tz = GZ[c.j] + Rr(-.5, .5); }

  const sa = [], N = hi ? 13 : 9;
  const nasce = c => { const n = nodo(13) || [0, 0]; c.i = n[0]; c.j = n[1]; c.x = GX[c.i] + Rr(-.4, .4); c.z = GZ[c.j] + Rr(-.4, .4); c.dir = null; c.sosta = 0; scegli(c); c.a = Math.atan2(c.tx - c.x, c.tz - c.z); };
  for (let k = 0; k < N; k++) {
    const corpo = ['uomo', 'cappa', 'donna', 'vecchio', 'uomo', 'donna', 'cappa'][k % 7], D = ANDATURA[corpo], c = { corpo, D, y: 0, s: { uomo: Rr(1.0, 1.10), donna: Rr(.95, 1.03), vecchio: Rr(.94, 1.0), cappa: Rr(1.06, 1.20) }[corpo], e: R(), f: R(), v: 0, h: 0, p: 0, a: 0, vm: D.v * Rr(.88, 1.14), sosta: 0, guarda: 0, ferma: 0, sc: 0, morto: 0, vx: 0, vz: 0, G: [0, 0, 0, 0], H: [0, 0, 0, 0], col: 0 };
    const f = fuoco && k > N - 3; if (f) { const a = k === N - 1 ? .5 : 2.5; c.fisso = [fuoco[0] + Math.sin(a) * 1.15, 0, fuoco[1] + Math.cos(a) * 1.15, a + Math.PI]; } sa.push(c); if (c.fisso) [c.x, c.y, c.z, c.a] = c.fisso; else { nasce(c); }
  }
  // le prime si mettono dove si vedono arrivando: qualcuna che attraversa, una che viene verso di te
  [[2, 2, 0, 1], [5, 1, -1, 0], [3, 4, 0, 1], [1, 3, 1, 0], [4, 5, 0, -1]].forEach(([i, j, a, b], k) => { const c = sa[k]; if (!c || c.fisso || !VIE[i][j].length) return; c.i = i; c.j = j; c.x = GX[i]; c.z = GZ[j]; c.dir = [a, b]; if (VIE[i][j].some(v => v[0] === a && v[1] === b)) { c.i += a; c.j += b; c.tx = GX[c.i]; c.tz = GZ[c.j]; } else scegli(c); c.a = Math.atan2(c.tx - c.x, c.tz - c.z); });

  /* i conigli: seduti in fila, guardano lo schermo */
  const co = seduti.map((q, i) => ({ x: q[0], y: q[1], z: q[2], a: q[3], s: q[4] || Rr(.62, .84), H: [0, 0, 0, 0], umore: 0, tu: Rr(1, 6), k: [.80, 1, .62][i % 3], e: R(), h: 0, p: 0, morto: 0, t: 0 }));
  /* le lumache */
  const lu = [{ grande: 1, x: grande[0], y: 0, z: grande[1], n: [0, 1, 0], v: [0, 0, 1], a: grande[2], s: grande[3], f0: .31, f: 0, r: 0, vel: 1, lena: .085, ritmo: .16, scia: 0, h: 0, morto: 0, z0: grande[1] }], NL = hi ? 8 : 6;
  for (let i = 1; i < NL; i++) { const m = bordi[i - 1]; lu.push({ casa: m, x: m[0], y: 0, z: m[1], n: [0, 1, 0], v: [0, 0, 1], a: Rr(-3, 3), s: i % 3 === 1 ? Rr(1.0, 1.3) : Rr(.55, .8), f0: R(), f: R(), r: 0, vel: 1, lena: Rr(.05, .08), ritmo: Rr(.35, .5), scia: 0, h: 0, morto: 0 }); }

  const B = [0, 0, 0, 0]; let extra = null;
  return {
    sa, co, lu, K, /* l'omino sul filo, o altri messi da fuori */ aggiungi(f) { extra = f; },
    spavento() { for (const c of sa) if (!c.morto) { c.ferma = Rr(2.2, 4.2); c.guarda = 1; } for (const c of co) c.tu = Math.min(c.tu, Math.random() * .3), c.umore = -1; },
    update(t, dt) {
      sa.forEach((c, i) => {
        const D = c.D; if (c.morto) { c.morto += dt; c.sc = Math.min(1, c.morto / 1.7); if (c.morto > 24) { c.morto = 0; c.danno = 0; if (c.fisso) [c.x, c.y, c.z, c.a] = c.fisso; else nasce(c); c.sc = 1; c.v = 0; } else if (c.sc >= 1) return; }
        else if (c.sc > 0) c.sc = Math.max(0, c.sc - dt / 2.2);
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), te = Math.atan2(dx, dz); c.male = Math.max(0, (c.male || 0) - dt); c.ferma = Math.max(0, c.ferma - dt); let fermo = c.morto || c.ferma > 0 || c.sosta > 0 || c.sc > .6 || c.fisso;
        if (c.sosta > 0) c.sosta -= dt; if (c.ferma <= 0 && c.sosta <= 0) c.guarda = 0;
        let vx = 0, vz = 0; if (!fermo) {
          let ox = c.tx - c.x, oz = c.tz - c.z; const l = Math.hypot(ox, oz); if (l < .35) { if (R() < .26) { c.sosta = Rr(2, 6.5); c.guarda = R() < .45 && d < 16 ? 1 : c.j > 3 ? 2 : 0; } scegli(c); }
          ox /= l || 1; oz /= l || 1;
          // ci si scansa: dagli altri, da te, sempre dalla stessa parte
          for (const q of sa) { if (q === c || q.morto) continue; const X = c.x - q.x, Z = c.z - q.z, D2 = Math.hypot(X, Z); if (D2 < 1.5 && D2 > .01) { const k = (1.5 - D2) * 1.1 / D2; ox += (X + Z * .7) * k; oz += (Z - X * .7) * k; } }
          if (d < 2.1) { const k = (2.1 - d) * 1.5 / Math.max(.2, d); ox += (-dx - dz * .8) * k; oz += (-dz + dx * .8) * k; }
          const m = Math.hypot(ox, oz) || 1; vx = ox / m; vz = oz / m; const a1 = Math.atan2(vx, vz), gi = diff(c.a, a1); c.a += lim(gi, -1.9 * dt, 1.9 * dt); fermo = Math.abs(gi) > 1.2;
        }
        const vv = fermo ? 0 : c.vm; c.v += (vv - c.v) * Math.min(1, dt * (fermo ? 4.5 : 1.8)); if (c.v > .01) { const nx = c.x + Math.sin(c.a) * c.v * dt, nz = c.z + Math.cos(c.a) * c.v * dt; if (suolo(nx, nz, .26)) { c.x = nx; c.z = nz; c.col = 0; } else if ((c.col += dt) > .7) { c.col = 0; c.dir = [-c.dir[0], -c.dir[1]]; let m = 1e9; for (let a = 0; a < GX.length; a++) for (let b = 0; b < GZ.length; b++) if (VIE[a][b].length) { const q = Math.hypot(GX[a] - c.x, GZ[b] - c.z); if (q < m) { m = q; c.i = a; c.j = b; c.tx = GX[a]; c.tz = GZ[b]; } } } }
        if (c.guarda === 1 && fermo && !c.fisso && Math.abs(diff(c.a, te)) > .8) c.a += lim(diff(c.a, te), -1.3 * dt, 1.3 * dt); if (c.guarda === 2 && fermo) c.a += lim(diff(c.a, Math.PI), -1.2 * dt, 1.2 * dt);
        // il passo: la gamba segue la velocita', cosi' il piede a terra non scivola
        const w = lim(c.v / (c.vm * .55), 0, 1), A = D.A * (.45 + .55 * lim(c.v / c.vm, 0, 1.2)); c.f += ritmo(Math.max(c.v, 1e-6), A) / c.s * dt; passo(c.f, A, w, c.G, c.H, D.molle);
        const on = Math.sin(c.f * 6.28318 + .5), re = Math.sin(t * 1.1 + i * 2.3), m = c.male > 0 ? Math.min(1, c.male) : 0;
        // le braccia vanno al contrario delle gambe; chi porta qualcosa ne muove uno solo
        B[0] = D.br[0] * on * w + .02 * re - .5 * m; B[1] = -.10 - .28 * w * Math.max(0, -on) - .4 * m; B[2] = -D.br[1] * on * w - .02 * re - (c.corpo === 'uomo' ? .1 : .5) * m; B[3] = c.corpo === 'uomo' ? -.04 : -.08 - .20 * w * Math.max(0, on); if (c.fisso) { B[0] = -.55 + .05 * re; B[1] = -1.05; B[2] = c.corpo === 'uomo' || c.corpo === 'vecchio' ? 0 : -.60 - .05 * re; B[3] = c.corpo === 'uomo' || c.corpo === 'vecchio' ? 0 : -1.0; }
        c.H[3] = c.corpo === 'uomo' ? .10 * Math.sin(c.f * 6.28318 - .5) * w + .02 * re : c.corpo === 'vecchio' ? .20 * Math.sin(c.f * 6.28318 + .3) * w : 0;
        const g0 = diff(c.a, te), vede = d < (c.guarda === 1 ? 40 : 7) && Math.abs(g0) < 2.0 && !(c.fisso && d > 4 && c.guarda !== 1); c.h = avv(c.h, vede ? lim(g0, -1.15, 1.15) : .22 * Math.sin(t * .37 + i * 1.9), Math.min(1, dt * (vede ? 3.2 : 1.2))); c.p += ((c.fisso && !vede ? .34 : vede ? -.02 : c.guarda === 2 && fermo ? -.28 : D.giu) - c.p) * Math.min(1, dt * 2.5);
        K.sagome[c.corpo].metti(d < 9, [c.x, c.y, c.z, c.s], [c.a, c.h, c.p, D.inc * w + .012 * re - .30 * m], c.G, c.H, B, [c.sc, c.e, 0, .03 + .02 * re + .25 * m]); K.ombre.scrivi(i, [c.x, c.z, .62 * c.s, 1 - c.sc]);
      });
      for (let i = sa.length; i < 2; i++) K.ombre.scrivi(i, [0, 0, 0, 0]);
      sa.forEach((c, i) => { if (c.morto && c.sc >= 1) K.ombre.scrivi(i, [0, 0, 0, 0]); }); K.ombre.invia(sa.length);
      if (extra) { const o = extra(t, dt); o && K.sagome.uomo.metti(0, o.P, o.R, o.G, o.H, o.B, o.K); } for (const k of NOMI_CORPI) K.sagome[k].invia();

      co.forEach((c, i) => {
        if (c.morto) { c.morto += dt; c.H[3] += (-1 - c.H[3]) * Math.min(1, dt * 9); if (c.morto < 5) K.conigli.metti(0, [c.x, c.y, c.z, c.s], [c.a, c.h, .3, 0], [c.k, c.e, Math.max(0, c.morto - 3) / 2, 0], c.H); else if (c.morto > 26 && Math.hypot(P.x - c.x, P.z - c.z) > 5) { c.morto = 0; c.H = [0, 0, 0, 0]; } return; }
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), H = c.H; if ((c.tu -= dt) < 0) { c.umore = R() < .55 ? 0 : 1 + (R() * 3 | 0); c.tu = Rr(2.2, 7); }
        // seduto · in piedi a fare la guardia · annusa · si lava il muso con le zampe
        const u = c.umore, r = Math.sin(t * 15 + i) * (Math.sin(t * 1.7 + i) > -.3 ? 1 : 0), V = u === 1 || u < 0 ? [.10, -.75, 0, .92] : u === 2 ? [.35, .12, 0, 0] : u === 3 ? [-.35, -1.55 + r * .22, 0, .55] : [-.15, 0, 0, 0]; for (let k = 0; k < 4; k++) H[k] += (V[k] - H[k]) * Math.min(1, dt * (k === 1 && u === 3 ? 22 : 6));
        const g0 = diff(c.a, Math.atan2(dx, dz)), guarda = d < 6 && Math.abs(g0) < 2.1 && u < 2; c.h = avv(c.h, guarda ? lim(g0, -1.25, 1.25) : .16 * Math.sin(t * .4 + i), Math.min(1, dt * 5)); c.p += ((guarda ? -lim(Math.atan2(1.62 - c.y - .45 * c.s, d), -.3, .5) : u === 2 ? .7 : -.22) - c.p) * Math.min(1, dt * 5);
        K.conigli.metti(d < 8, [c.x, c.y, c.z, c.s], [c.a, c.h, c.p, 0], [c.k, c.e, 0, guarda ? 1 : .55], H);
      }); K.conigli.invia();

      /* le lumache: vanno piano, a onde. Se ti avvicini si ritirano nel guscio e aspettano */
      lu.forEach((c, i) => {
        if (c.morto) { c.morto += dt; if (c.morto < 2.2) K.lumache.metti(0, [c.x, c.y, c.z, c.s], [...c.n, c.f0], [...c.v, c.f % 64], [0, c.f0, Math.min(1, c.morto / 1.8), 0], [0, .5, 1, 0]); else if (c.morto > 26) { c.morto = 0; c.r = 1; } return; }
        const dx = P.x - c.x, dz = P.z - c.z, d = Math.hypot(dx, dz), paura = d < .9 + c.s * .5 && !c.grande || c.male > 0 ? 1 : 0; c.male = Math.max(0, (c.male || 0) - dt); c.r += (paura * (c.grande ? .5 : 1) - c.r) * Math.min(1, dt * (paura ? 7 : .9)); c.vel += ((paura || c.r > .4 ? 0 : 1) - c.vel) * Math.min(1, dt * 2.5);
        const l = c.vel * c.lena * (.55 + .45 * Math.sin(c.f * 6.283 + .6)) * dt; c.f += c.vel * dt * c.ritmo;
        if (c.grande) { c.a += Math.sin(t * .05) * dt * .012; const x = c.x + Math.sin(c.a) * l, z = c.z + Math.cos(c.a) * l; if (Math.abs(z - c.z0) < 1.6) { c.x = x; c.z = z; } else c.vel = 0; }
        else {   // ognuna gira nel suo pezzo di muro, e non se ne va
          const X = c.casa[0] - c.x, Z = c.casa[1] - c.z, lon = Math.hypot(X, Z) / c.casa[2]; c.a += Math.sin(t * .11 + i * 2) * dt * .10; if (lon > .7) c.a += lim(diff(c.a, Math.atan2(X, Z)), -.25, .25) * dt * 1.4; const x = c.x + Math.sin(c.a) * l, z = c.z + Math.cos(c.a) * l; if (suolo(c.x + Math.sin(c.a) * c.s * .6, c.z + Math.cos(c.a) * c.s * .6, .12) || !suolo(c.x, c.z, .1)) { c.x = x; c.z = z; } else c.a += dt * .5; }
        c.v = [Math.sin(c.a), 0, Math.cos(c.a)]; if ((c.scia += l) > c.s * .22) { c.scia = 0; K.bava(c.x - c.v[0] * c.s * .5, c.z - c.v[2] * c.s * .5, c.a, c.s * .13, c.s * .19); }
        const g0 = diff(c.a, Math.atan2(dx, dz)); c.h += ((d < 12 && Math.abs(g0) < 1.9 ? lim(g0, -.8, .8) : .4 * Math.sin(t * .3 + i)) - c.h) * Math.min(1, dt * 1.2);
        K.lumache.metti(d < 5 + c.s * 3, [c.x, c.y, c.z, c.s], [...c.n, c.f0], [...c.v, c.f % 64], [0, c.f0, 0, 1], [c.h, -.10, c.r, c.vel]);
      }); K.lumache.invia();
    }
  };
}
