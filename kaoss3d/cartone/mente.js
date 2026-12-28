/* =========================================================
   LA MENTE — che cosa fa il bambino, e perche'.
     conta      alla tana, con la faccia nelle mani
     gira       va in giro in punta di piedi. Sotto i tavoli ci passa gattonando
     guarda     si ferma, si guarda attorno, la mano sugli occhi
     spia       si china e guarda sotto un mobile
     sente      ha sentito un rumore: ci va
     insegue    ti ha visto. Corre; se la strada e' bassa gattona, se sei
                sopra un mobile ci salta, se c'e' qualcosa in mezzo la sfonda
     afferra    alza il braccio (si vede: e' il momento di scappare) e da' una
                manata. Se ti prende ti prende, se no picchia per terra
     infila     sei sotto un mobile basso: infila il braccio e ti cerca
     martella   sei troppo in alto: prende a pugni il mobile finche' cadi
     salta, sfonda, ahi, cade, mangia, rabbia: quello che dicono
   Il corpo e' lui.js, la mappa spazio.js, le cose che volano cose.js.
   ========================================================= */
import { NUMERI } from './frasi.js?v=2';
const { PI, sin, cos, min, max, abs, hypot, atan2, random, sign } = Math, cl = (x, a, b) => max(a, min(b, x)), giro = (a, b) => atan2(sin(a - b), cos(a - b)), caso1 = L => L[random() * L.length | 0];

export function creaMente(G) {   // G: il gioco (gioco1.js): V sei tu; S, D, nascosto, bloccato()… cambiano mentre si gioca
  const { lui, luiG, V, BU, BA, CA, FR, mondo, fascio, om } = G, o = lui.o;
  const LU = { x: 0, y: 0, z: 0, dir: 0, stato: 'conta', t: 0, v: 0, modo: 0, D: null, nodo: null, n: 0, nT: 0, perso: 0, offeso: 0, giri: 0, ult: [0, 0, 0], sospetto: 0, mano: { x: 0, y: 0, z: 0 }, passi: 0, bestia: 0, sg: 0, cadeY: 0 };
  const urla = (k, dim = 1.1) => CA.grida(FR.grida(k), { dove: mondo(LU.x, LU.y + lui.testaQui.y + 2.2 - LU.y, LU.z), dim, ms: 1500 }), va = s => { LU.stato = s; LU.t = 0; }, dist = () => hypot(V.x - LU.x, V.z - LU.z), verso = (x, z) => atan2(x - LU.x, z - LU.z), gira = (a, dt, k = 7) => { const g = giro(a, LU.dir); LU.dir += g * min(1, dt * k); return abs(g); };

  /* ---------- la strada ---------- */
  function rotta(x, z, y = 0, caccia = false) {   // verso (x, y, z): da quali posti ti arriva
    const { SP } = G.S, da = [], { modo, NX, RIGA } = SP; LU.meta = [x, z, y]; LU.caccia = caccia;
    if (y > 1.2) { for (const p of SP.piani) if (abs(p.y - y) < 1.8 && hypot(p.x - x, p.z - z) < 3.4) da.push(p.n); if (y < 9.6) for (let c = 0; c < RIGA; c++) if (modo[c] === 1) { const p = SP.punto(c), d = hypot(p.x - x, p.z - z); if (d < 4.1 && d > 1.2 && SP.libera({ x: p.x, y: 7.0, z: p.z }, { x, y: y + 1.1, z }, .36)) da.push(c); } if (!da.length) { let b = 1e9, q = -1; for (let c = 0; c < RIGA; c++) if (modo[c] === 1) { const p = SP.punto(c), d = hypot(p.x - x, p.z - z); if (d < b) { b = d; q = c; } } if (q >= 0) da.push(q); } }
    else { const c = SP.accanto(x, z); if (c >= 0) { const p = SP.punto(c), d0 = hypot(p.x - x, p.z - z); da.push(c); if (d0 > .8) for (let k = 0; k < RIGA; k++) if (modo[k] === 1 || modo[k] === 2) { const q = SP.punto(k); if (hypot(q.x - x, q.z - z) < d0 + .7) da.push(k); } } }
    const come = { sfonda: caccia ? G.D.sfonda : 0, salta: caccia || random() < G.D.salta }; LU.D = SP.onda(da, come, LU.D); let io = dove(); if (io < RIGA && modo[io] !== 1 && modo[io] !== 2) io = SP.accanto(LU.x, LU.z);
    if (io >= 0 && LU.D[io] >= 1e9) { const W = SP.onda([io], come); let q = -1, qd = 1e9; for (let c = 0; c < RIGA; c++) if (W[c] < 1e9 && modo[c] !== 3) { const p = SP.punto(c), d = hypot(p.x - x, p.z - z); if (d < qd) { qd = d; q = c; } } if (q >= 0) LU.D = SP.onda([q], come, LU.D); }   // li' non ci arriva: il piu' vicino possibile
    return LU.D;
  }
  const dove = () => LU.nodo != null ? LU.nodo : G.S.SP.nodo(LU.x, LU.z), lontano = () => { for (let i = 0; i < 40; i++) { const p = caso1(G.S.posti); if (hypot(p.x - LU.x, p.z - LU.z) > 9) return [p.x, p.z]; } return [0, 0]; }, vicino = () => [cl(V.x + (random() - .5) * 11, -13, 13), cl(V.z + (random() - .5) * 11, -15, 15)];
  /* un passo sulla strada, a velocita' v. Torna: 'va', 'qui' (arrivato), 'no' (non c'e' strada), o niente se ha cambiato stato */
  function cammina(v, dt) {
    const { SP } = G.S; if (!LU.D) return 'no'; const c = dove(), p = SP.passo(LU.D, LU.x, LU.z, LU.nodo); if (!p) { LU.v = 0; return 'no'; } const mio = LU.nodo != null ? 2 : SP.qui(LU.x, LU.z);
    if (p.fine) { const d = hypot(p.x - LU.x, p.z - LU.z); if (d < .35 || LU.nodo != null) { LU.v = 0; return 'qui'; } }
    if (p.salto) { const q = SP.punto(c), d = hypot(q.x - LU.x, q.z - LU.z); if (LU.nodo == null && d > .4) return muovi(q.x, q.z, v, dt, mio, mio), 'va'; LU.v = 0; if (mio === 2 && LU.nodo == null) { LU.modo = 1; } if (gira(verso(p.a.x, p.a.z), dt, 10) < .35) salta(p); return 'va'; }
    if (p.rompi != null) { const b = SP.box[p.rompi], dx = max(b[0] - LU.x, 0, LU.x - b[3]), dz = max(b[2] - LU.z, 0, LU.z - b[5]); if (hypot(dx, dz) < 2.9) { LU.w = p.rompi; LU.poi = LU.stato; va('sfonda'); LU.v = 0; BA.suona('carica'); return ''; } return muovi(p.x, p.z, v, dt, mio, 1), 'va'; }
    /* se il filo dritto taglia uno spigolo si va di casella in casella, finche' non si e' passati */
    LU.stretto = max(0, (LU.stretto || 0) - dt); const s = LU.stretto > 0 && p.px != null; if (!muovi(s ? p.px : p.x, s ? p.pz : p.z, v, dt, mio, p.modo, p.basso) && !s && p.px != null) { LU.stretto = .5; muovi(p.px, p.pz, v, dt, mio, p.modo, p.basso); } return 'va';
  }
  function muovi(x, z, v, dt, mio, modo, basso = 99) {
    const { SP } = G.S, dx = x - LU.x, dz = z - LU.z, d = hypot(dx, dz), g = giro(atan2(dx, dz), LU.dir), giu = mio === 2 || modo === 2 || basso < 4 || LU.bestia || lui.s.w4 > .5 && SP.qui(lui.bacino.x, lui.bacino.z) === 2; LU.modo = giu ? 1 : 0; if (giu) v *= .92; if (d > .02) LU.dir += g * min(1, dt * (giu ? 6 : 7.5)); if (modo === 2 && lui.s.w4 < .75 && mio === 1) v *= basso < 2 ? .12 : .5; if (mio === 1 && modo === 1 && lui.s.w4 > .3 && !giu) v *= .75;
    LU.v += (v * max(.12, cos(min(1.5, abs(g)))) - LU.v) * min(1, dt * 7); const s = min(d, LU.v * dt); if (d < .01) return true; let nx = LU.x + dx / d * s, nz = LU.z + dz / d * s; const ok = (a, b) => { const m = SP.qui(a, b); return m === 1 || m === 2; }; if (!ok(nx, nz) && ok(LU.x, LU.z)) return false; LU.x = nx; LU.z = nz; return true;
  }
  function salta(p) { const { SP } = G.S, A = { x: LU.x, y: LU.y, z: LU.z }, B = { x: p.a.x, y: p.a.y, z: p.a.z }, d = hypot(B.x - A.x, B.z - A.z); LU.salto = { A, B, d, h: p.h || SP.alzata([0, A.y, 0], [0, B.y, 0]), pre: .30, dur: .40 + d * .045, n: p.n, poi: LU.stato, su: 0 }; va('salta'); LU.v = 0; }

  /* ---------- ti vede? 0 = no. Il cono, la distanza, quello che c'e' in mezzo ---------- */
  function tiVede() {
    const D = G.D, T = lui.testaQui, dx = V.x - T.x, dz = V.z - T.z, d = hypot(dx, dz), caccia = LU.stato === 'insegue' || LU.stato === 'afferra', a = abs(giro(atan2(dx, dz), atan2(lui.sguardo.x, lui.sguardo.z))); if (d > D.vista * (caccia ? 1.4 : 1)) return 0; if (a > (caccia ? 1.8 : .85) && d > 2.4) return 0; if (G.nascosto && T.y > 5.2) return 0;
    const O = { x: T.x + lui.sguardo.x * 1.2, y: T.y, z: T.z + lui.sguardo.z * 1.2 }; if (!G.F.vede(O, { x: V.x, y: V.y + 1.4, z: V.z }) && !G.F.vede(O, { x: V.x, y: V.y + .4, z: V.z })) return 0; return (1.25 - d / D.vista) * (V.vel > 4.5 ? 1.7 : V.vel < .4 ? .7 : 1) * D.pronto;
  }
  /* la mano ti arriva? */
  function arriva(l = 4.9) { const y = V.y + .95, d = dist(), sy = LU.y + (LU.modo ? 3.4 : V.y - LU.y > 2.6 ? 7.0 : 4.0); if (hypot(d - .6, y - sy) > l + (V.y - LU.y > 2.6 ? .6 : 0) || d < .3) return false; const a = verso(V.x, V.z), S = { x: LU.x + sin(a) * 1.0, y: sy, z: LU.z + cos(a) * 1.0 }; return G.S.SP.libera(S, { x: V.x, y, z: V.z }, .34); }
  const prendi = come => G.preso(come), manoTocca = r => { const m = lui.mani[1].q; return hypot(m.x - V.x, m.z - V.z) < r && m.y > V.y - .5 && m.y < V.y + 2.3; };

  /* ---------- da capo: alla tana ---------- */
  function faiContare() { const t = G.S.tana; Object.assign(LU, { x: t.ax, y: 0, z: t.az, dir: atan2(-t.dx, -t.dz), n: 0, nT: 1.1, v: 0, modo: 0, nodo: null, offeso: 0, giri: 0, sospetto: 0, bestia: 0, cadeY: 0, D: null, fermo: 0, dubbio: 0 }); va('conta'); luiG.position.y = 0; Object.assign(o, { x: LU.x, y: 0, z: LU.z, dir: LU.dir, vel: 0, modo: 0, acc: 0, aria: 0, gesto: 'conta', tieni: 0, testaA: null, mira: null, apre: 0, rabbia: 0, svelto: 0, furtivo: 0, storta: 0 }); lui.spazio = G.S.SP; lui.riparti(); lui.s.groppa = 1; for (let i = 0; i < 30; i++) lui.muovi(i / 30, 1 / 30); BA.umore = 'conta'; }

  /* ===================== OGNI FOTOGRAMMA ===================== */
  function passo(t, dt) {
    const D = G.D, d = dist(); LU.t += dt; Object.assign(o, { gesto: '', k: 0, acc: 0, aria: 0, apre: 0, testaA: null, mira: null, sg: 0, su: -.12, storta: 0, furtivo: 0, svelto: 0, rabbia: 0, tieni: 1, chiudi: 0, lesto: 8 }); let v = 0; const S0 = LU.stato;
    if (S0 === 'conta') {
      o.gesto = 'conta'; o.tieni = 0; o.su = -.1; o.chiudi = 1; if ((LU.nT -= dt) < 0 && !G.passaggio) { const tot = min(10, D.conta); if (LU.n >= tot || LU.n > 3 && random() < D.bara / 3) { const bara = LU.n < tot; urla(bara ? 'bara' : 'arrivo', 1.6); BA.suona('arrivo'); va('guarda'); LU.gira = 1; BA.umore = 'cerca'; } else { const k = 10 - tot + LU.n; CA.grida(NUMERI[tot === 10 ? LU.n : k], { dove: mondo(LU.x, 12.4, LU.z), dim: 1.7, ms: D.ritmo * 1000 + 250 }); BA.suona('numero', LU.n); LU.n++; LU.nT = D.ritmo; } }
    } else if (S0 === 'mangia') { mangia(dt); return; }
    else if (S0 === 'rabbia') { o.gesto = 'rabbia'; o.rabbia = 1; o.apre = .9; o.su = .3; LU.modo = 0; }
    else if (S0 === 'cade') cade(dt);
    else if (S0 === 'ahi') { o.gesto = 'ahi'; o.apre = .8; LU.modo = 0; if (G.S.SP.qui(LU.x, LU.z) === 2) LU.modo = 1; o.mira = { ...xyz(lui.mani[1].q) }; if (LU.t > 1.15) { va('guarda'); LU.gira = .8; } }
    else if (S0 === 'salta') salto(dt);
    else if (S0 === 'sfonda') {
      const k = LU.t / .42, b = G.S.SP.box[LU.w], X = (b[0] + b[3]) / 2, Z = (b[2] + b[5]) / 2; o.gesto = 'sfonda'; o.k = min(1, k); o.apre = .7; o.mira = { x: X, y: 3, z: Z }; o.svelto = 1; LU.modo = 0; gira(verso(X, Z), dt, 12); if (k > .62 && !LU.fatto) { LU.fatto = 1; if (G.S.sfonda(LU.w, { x: LU.x + sin(LU.dir), y: 4, z: LU.z + cos(LU.dir) }, 9)) { CA.grida(caso1(['CRASH!', 'SBAM!', 'CRAC!']), { dove: mondo(X, 5, Z), dim: 2, ms: 900, colore: '#ffb03a' }); G.trema(max(.3, 1.3 - d / 16)); G.rotto(LU.w); } } if (k > 1.15) { LU.fatto = 0; LU.stato = LU.poi; LU.t = .6; if (LU.meta) rotta(...LU.meta, LU.caccia); }
    } else {
      /* quello che vede */
      const ve = LU.offeso > 0 && (d > 3.2 || G.nascosto) ? 0 : tiVede(); LU.offeso = max(0, LU.offeso - dt); const caccia = S0 === 'insegue' || S0 === 'afferra' || S0 === 'martella'; if (!G.passaggio) LU.sospetto = cl(LU.sospetto + (ve > 0 ? ve * dt * (d < 6 ? 2.6 : 1) : -dt * .38), 0, caccia ? 1 : 1.01); if (ve > 0) { LU.ult = [V.x, V.z, V.y]; LU.perso = 0; } else LU.perso += dt;
      if (!caccia && LU.sospetto >= 1 && S0 !== 'infila') { va('insegue'); LU.perso = 0; LU.nT = 0; LU.bestia = random() < D.bestia ? 1 : 0; urla('visto', 1.9); BA.suona('visto'); BA.umore = 'insegue'; G.trema(.8); try { navigator.vibrate && navigator.vibrate([60, 40, 120]); } catch (e) { } }
      else if (!caccia && S0 !== 'infila' && ve > 0 && LU.sospetto > .35) { if (!LU.dubbio) { LU.dubbio = 1; BA.suona('sospetto'); CA.grida('?', { dove: mondo(lui.testaQui.x, lui.testaQui.y + 2.4, lui.testaQui.z), dim: 2, ms: 700 }); } gira(verso(V.x, V.z), dt, 3); o.mira = tu(); LU.v = 0; o.storta = .3; corpo(t, dt); return; } if (LU.sospetto < .1) LU.dubbio = 0;
      if (LU.stato === 'insegue') {
        o.svelto = 1; o.apre = .5; o.mira = tu(); o.gesto = LU.modo ? '' : d < 9 ? 'caccia' : ''; if ((LU.nT -= dt) < 0) { LU.nT = .28; rotta(LU.ult[0], LU.ult[1], LU.ult[2], true); if (random() < .30 * D.sfonda && inMezzo()) { corpo(t, dt); return; } } v = D.corsa * (LU.t < .7 ? .1 : 1); const e = cammina(v, dt); if (LU.stato !== 'insegue') { corpo(t, dt); return; }
        if (LU.perso < .5 && !G.bloccato() && !G.volo && LU.t > .5 && arriva(e === 'qui' ? 5.2 : 4.0)) { va('afferra'); LU.preso = 0; LU.v = 0; BA.suona('carica'); }
        else if (e === 'qui' && LU.perso < 1.6 && V.y > 1.2 && LU.t > .4) { va('martella'); LU.colpi = 0; }
        else if (e === 'qui' && d < 9 && G.nascosto && LU.perso < 2.2) { const w = pezzoDi(G.nascosto); if (w >= 0 && G.S.SP.fragile[w] && !G.S.SP.rotti.has(w) && random() < D.sfonda * .75 && d < 6.5) spacca(w); else infila(); }
        else if (LU.perso > 3.2 || e !== 'va' && LU.perso > 1.0) { va('guarda'); LU.gira = 2; LU.bestia = 0; BA.umore = 'cerca'; BA.suona('perduto'); urla('perso', .8); LU.sospetto = .4; }
      } else if (S0 === 'afferra') afferra(dt);
      else if (S0 === 'infila') cercaSotto(t, dt, ve);
      else if (S0 === 'martella') martella(dt);
      else if (S0 === 'sente') { o.gesto = LU.modo ? '' : 'zampe'; o.furtivo = .5; const e = cammina(D.passo * 1.4, dt); if (LU.stato === 'sente' && e !== 'va') { va('guarda'); LU.gira = 1.4; } }
      else if (S0 === 'guarda') {
        LU.v = 0; o.sg = sin(LU.t * 1.9) * 1.0; if (LU.nodo == null) LU.modo = G.S.SP.qui(LU.x, LU.z) === 1 ? 0 : 1; if (!LU.modo && LU.giri % 2) o.gesto = 'visiera'; if (LU.gira) LU.dir += dt * 1.3 * (LU.giri % 2 ? 1 : -1); if (random() < dt * .55 && LU.t > .5 && LU.nodo == null && !LU.spiato) { LU.spiato = 1; spia(); }
        if (LU.stato === 'guarda' && LU.t > (LU.gira || 1.1)) { LU.gira = 0; LU.giri++; LU.spiato = 0; va('gira'); const k = random(); rotta(...(k < D.guardia ? [G.S.tana.ax, G.S.tana.az] : k < D.guardia + D.fiuto ? vicino() : lontano())); }
      } else if (S0 === 'spia') { LU.v = 0; o.acc = 1; o.storta = 1.15 * LU.lato; const e = cl(LU.t / .5, 0, 1) * cl((2.3 - LU.t) / .4, 0, 1); o.testaA = { x: LU.x + sin(LU.dir) * 2.5, y: LU.y + 1.7, z: LU.z + cos(LU.dir) * 2.5, k: e }; o.sg = sin(LU.t * 2.4) * .5; o.su = -.02; if (LU.t > 2.4) { va('guarda'); LU.t = .7; } if (G.nascosto && LU.sospetto > .8 && d < 9) { LU.ult = [V.x, V.z, V.y]; infila(); } }
      else { o.furtivo = 1; o.gesto = LU.modo ? '' : 'zampe'; o.sg = sin(t * 1.1) * .6; const e = cammina(D.passo, dt); if (LU.stato === 'gira' && (e !== 'va' || LU.t > 16)) va('guarda'); }
      if (!G.bloccato() && BU.qui && BU.t > .35 && LU.y < .5 && LU.stato !== 'salta' && hypot(LU.x - BU.x, LU.z - BU.z) < 1.7) { va('cade'); LU.piove = 0; LU.x = BU.x; LU.z = BU.z; LU.v = 0; LU.nodo = null; G.dopo(.8, () => { BU.qui = false; }); LU.sospetto = 0; BA.suona('cade'); BA.umore = 'cerca'; urla('cade', 2.2); }
    }
    corpo(t, dt);
  }
  const xyz = p => ({ x: p.x, y: p.y, z: p.z }), tu = () => ({ x: V.x, y: V.y + 1.1, z: V.z });

  function afferra(dt) {
    const c = G.D.carica, m = lui.mani[1]; o.mira = tu(); o.lesto = 14; o.acc = V.y - LU.y > 2.6 ? 0 : LU.modo ? 0 : .72; if (LU.t < c) { gira(verso(V.x, V.z), dt, 9); o.gesto = 'carica'; o.k = LU.t / c; o.apre = .5 + .4 * o.k; if (LU.t < c - .07) LU.mano = { x: V.x + V.vx * .05, y: max(LU.y + .5, V.y + .8), z: V.z + V.vz * .05 }; return; }
    const k = (LU.t - c) / .17; o.gesto = 'colpo'; o.k = min(1, k); o.presa = LU.mano; o.apre = .9; if (LU.preso < 1) { LU.preso = .5; BA.suona && !LU.fischio && (LU.fischio = 1, BA.suona('zampata')); if (!G.bloccato() && manoTocca(.92)) { LU.fischio = 0; prendi(V.y > 1.2 ? 'sopra' : V.vel > 4 ? 'corri' : 'fermo'); return; } if (k > 1.3) { LU.preso = 1; LU.fischio = 0; BA.suona('tonfo'); G.trema(max(.3, 1.2 - dist() / 12)); CA.grida('PAM!', { dove: mondo(m.q.x, m.q.y + 1.2, m.q.z), dim: 1.5, ms: 700 }); } } if (LU.t > c + .95) { va('insegue'); LU.t = .5; LU.perso = min(LU.perso, .5); }
  }
  const spacca = w => { LU.w = w; LU.poi = 'insegue'; LU.fatto = 0; va('sfonda'); LU.v = 0; BA.suona('carica'); return true; }, pezzoDi = b => { const i = G.S.S.indexOf(b); return G.S.pezzi.findIndex(p => i >= p.sda && i < p.sa); };
  /* c'e' qualcosa di fragile fra lui e te? non ci gira attorno */
  function inMezzo() { const { SP } = G.S, a = verso(V.x, V.z), d = dist(); if (LU.nodo != null || LU.modo) return false; for (let w = 0; w < SP.pezzi.length; w++) { if (!SP.fragile[w] || SP.rotti.has(w) || SP.pezzi[w].nome === 'tavolo') continue; const b = SP.box[w], X = (b[0] + b[3]) / 2, Z = (b[2] + b[5]) / 2, l = hypot(max(b[0] - LU.x, 0, LU.x - b[3]), max(b[2] - LU.z, 0, LU.z - b[5])); if (l < 2.6 && hypot(X - LU.x, Z - LU.z) < d + 1 && abs(giro(verso(X, Z), a)) < .75) return spacca(w); } return false; }
  function infila() { va('infila'); LU.v = 0; LU.modo = 0; LU.bestia = 0; const a = verso(LU.ult[0], LU.ult[1]); LU.dir += giro(a, LU.dir) * .3; LU.mano = { x: LU.x + sin(a) * 2.2, y: .75, z: LU.z + cos(a) * 2.2 }; LU.lato = random() < .5 ? -1 : 1; urla('fruga', .9); BA.umore = 'cerca'; LU.dura = 3.0 + min(2.2, G.livello * .25); }
  /* il braccio sotto il mobile: va dove ti ha visto, e se non ti vede cerca a tentoni */
  function cercaSotto(t, dt, ve) {
    const { SP } = G.S, M = LU.mano, via = LU.t > LU.dura; o.acc = 1; o.gesto = 'infila'; o.presa = M; o.apre = .3; const a = verso(M.x, M.z); gira(verso(LU.ult[0], LU.ult[1]), dt, 3); o.testaA = { x: LU.x + sin(LU.dir) * 2.4, y: 1.7, z: LU.z + cos(LU.dir) * 2.4, k: cl(LU.t / .5, 0, 1) }; o.storta = 1.1 * LU.lato; o.mira = LU.perso < .8 ? tu() : M; if (G.nascosto || dist() < 6) if (ve > 0) LU.ult = [V.x, V.z, V.y];
    if (LU.t > .55) { let X, Z, Y = max(.55, min(1.2, LU.ult[2] + .75)); if (via) { X = LU.x + sin(LU.dir) * 1.6; Z = LU.z + cos(LU.dir) * 1.6; } else if (LU.perso < .7) { X = LU.ult[0]; Z = LU.ult[1]; } else { X = LU.ult[0] + sin(t * 2.1) * 2.2; Z = LU.ult[1] + cos(t * 1.7) * 2.2; } const dx = X - M.x, dy = Y - M.y, dz = Z - M.z, l = hypot(dx, dy, dz) || 1, s = min(l, (via ? 7 : G.D.manina) * dt); M.x += dx / l * s; M.y += dy / l * s; M.z += dz / l * s; SP.spingi(M, .5, 3); const N = lui.petto, e = hypot(M.x - N.x, M.y - N.y, M.z - N.z), R = 7.6; if (e > R) { M.x = N.x + (M.x - N.x) * R / e; M.y = N.y + (M.y - N.y) * R / e; M.z = N.z + (M.z - N.z) * R / e; } if (!via && !G.bloccato() && !G.volo && manoTocca(.95)) { prendi('sotto'); return; } }
    if (LU.t > LU.dura + .5) { va('gira'); LU.offeso = 5; LU.sospetto = 0; BA.suona('perduto'); urla('perso', .8); rotta(...lontano()); } else if (LU.t > 1 && !G.nascosto && LU.perso < .3 && dist() < 14 && LU.sospetto > .6) { va('insegue'); LU.t = .3; BA.umore = 'insegue'; }
  }
  function martella(dt) {
    const k = LU.t / .62, { SP } = G.S; o.gesto = 'martella'; o.k = min(1, k); o.apre = .8; o.mira = tu(); LU.modo = LU.nodo != null || SP.qui(LU.x, LU.z) === 2 ? 1 : 0; gira(verso(V.x, V.z), dt, 8); if (!LU.fatto) { let l = .8; const y = cl(V.y - .7, 1.5, 6.4), a = LU.dir; while (l < 3.4 && SP.d(LU.x + sin(a) * l, y, LU.z + cos(a) * l) > .62) l += .15; LU.mano = { x: LU.x + sin(a) * l, y, z: LU.z + cos(a) * l }; } o.presa = LU.mano;
    if (k > .68 && !LU.fatto) { LU.fatto = 1; LU.colpi++; BA.suona('tonfo'); BA.suona('bussa'); G.trema(1.1); CA.grida(caso1(['BUM!', 'TUM!', 'BAM!']), { dove: mondo(LU.mano.x, LU.mano.y + 1, LU.mano.z), dim: 1.6, ms: 600 }); G.scuoti(LU.mano, LU.colpi >= 3); } if (k >= 1) { LU.fatto = 0; LU.t = 0; if (LU.colpi >= 3 || V.y < 1.2 || LU.perso > 1.5) { va('insegue'); LU.t = .5; } }
  }
  function spia() {   // c'e' un mobile basso qui davanti? ci guarda sotto
    const { SP } = G.S; let q = null, b = 0; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, X = LU.x + sin(a) * 3.4, Z = LU.z + cos(a) * 3.4, basso = SP.d(X, .9, Z), su = SP.d(X, 3.2, Z), qui = SP.d(LU.x + sin(a) * 2.2, 1.7, LU.z + cos(a) * 2.2); if (abs(X) > 14 || abs(Z) > 16 || qui < 1.35) continue; const p = (basso > .75 && su < .8 ? 3 : 0) + random(); if (p > b) { b = p; q = a; } } if (q == null) return; LU.gA = q; LU.dir += giro(q, LU.dir); LU.lato = random() < .5 ? -1 : 1; LU.modo = 0; va('spia');
  }
  function salto(dt) {
    const J = LU.salto, u = (LU.t - J.pre) / J.dur; gira(atan2(J.B.x - J.A.x, J.B.z - J.A.z), dt, 14); o.svelto = 1; o.mira = J.poi === 'insegue' ? tu() : null; if (u < 0) { o.gesto = 'rincorsa'; o.acc = .8; LU.modo = LU.nodo != null || G.S.SP.qui(LU.x, LU.z) === 2 ? 1 : 0; return; }
    if (!J.su) { J.su = 1; BA.suona('boing'); LU.nodo = null; } if (u < 1) { o.gesto = 'volo'; o.k = u; o.aria = 1; o.apre = .6; LU.modo = 1; LU.x = J.A.x + (J.B.x - J.A.x) * u; LU.z = J.A.z + (J.B.z - J.A.z) * u; LU.y = J.A.y + (J.B.y - J.A.y) * u + 4 * J.h * u * (1 - u); return; }
    if (J.su === 1) { J.su = 2; LU.x = J.B.x; LU.y = J.B.y; LU.z = J.B.z; const d = dist(), { SP } = G.S; BA.suona('tonfo'); G.trema(max(.2, 1.5 - d / 11)); CA.grida('TUMP!', { dove: mondo(LU.x, LU.y + 2, LU.z), dim: 1.4, ms: 700 }); G.atterra(LU, d); if (J.n >= SP.RIGA) { const p = SP.punto(J.n), w = p.w; LU.nodo = J.n; if (SP.fragile[w] && (SP.pezzi[w].nome !== 'tavolo' || random() < G.D.tavolo)) { LU.nodo = null; if (G.S.sfonda(w, { x: LU.x, y: LU.y, z: LU.z }, 10)) { CA.grida('CRASH!', { dove: mondo(LU.x, LU.y + 1, LU.z), dim: 2.3, ms: 1000, colore: '#ffb03a' }); G.trema(1.4); G.rotto(w); } J.crolla = 1; } } }
    o.acc = 1; o.apre = .5; LU.modo = 1; if (J.crolla && LU.y > 0) LU.y = max(0, LU.y - dt * 22); if (LU.t > J.pre + J.dur + .34) { LU.y = LU.nodo != null ? LU.y : 0; LU.stato = J.poi; LU.t = .6; LU.nT = 0; if (LU.meta) rotta(...LU.meta, LU.caccia); }
  }
  function cade(dt) {   // nel buco, e poi dal soffitto
    const k = LU.t, S = G.S, B = G.bucoSu; o.gesto = 'cade'; o.apre = .9; o.aria = k > .1 && LU.cadeY !== 0 ? .6 : 0; LU.modo = 0; o.su = k < 5 ? .5 : -.6; if (k < .28) LU.cadeY = -.01; else if (k < 1) LU.cadeY = -(((k - .28) / .72) ** 2) * 16; else if (k < 6.2) { LU.cadeY = -60; if (k > 5.4 && LU.piove) { const q = min(1, (k - 5.4) * 3); B.visible = true; B.position.set(LU.x, 15.85, LU.z); B.scale.set(1.5 * q, 1, 1.5 * q); } }
    if (k > 5.3 && !LU.piove) { LU.piove = 1; let q = null; for (let i = 0; i < 120 && !q; i++) { const p = [(random() - .5) * 25, (random() - .5) * 29]; if (S.SP.qui(...p) === 1 && hypot(p[0] - V.x, p[1] - V.z) > 8 && S.SP.d(p[0], 12, p[1]) > 1.6) q = p; } if (q) [LU.x, LU.z] = q; o.x = LU.x; o.z = LU.z; o.y = 0; lui.riparti(); }
    if (k >= 6.2) { LU.cadeY = max(0, 17 - (k - 6.2) ** 2 * 30); if (k > 6.9) B.visible = false; if (LU.cadeY <= 0) { BA.suona('tonfo'); G.trema(1.2); CA.grida('PATAPUM!', { dove: mondo(LU.x, 7, LU.z), dim: 1.9, ms: 1000 }); va('guarda'); LU.gira = 1.6; LU.offeso = 2; LU.cadeY = 0; G.dopo(.3, () => { B.visible = false; }); } }
  }
  /* ti ha preso: ti tira fuori, ti alza davanti alla faccia, apre la bocca */
  const PZ = { x: 0, y: 0, z: 0 };
  function mangia(dt) {
    const P = G.presa, { SP } = G.S, k = P.t, su = SP.qui(LU.x, LU.z) === 1 && LU.nodo == null; LU.v = 0; LU.modo = su ? 0 : 1; gira(atan2(P.da.x - LU.x, P.da.z - LU.z), dt, 7); o.gesto = 'mangia'; o.lesto = 14; o.apre = k < 1.15 ? .35 : k < 1.35 ? .35 + (k - 1.15) * 3.2 : 1; o.acc = su ? cl(1 - k * 1.6, 0, .72) : 0;
    const T = lui.testaQui, g = lui.sguardo, F = { x: sin(LU.dir), z: cos(LU.dir) }; if (!P.p) P.p = { ...P.da }; const fuori = { x: LU.x + F.x * 2.7, y: max(1.2, P.da.y), z: LU.z + F.z * 2.7 }, faccia = { x: T.x + F.x * 2.75, y: T.y - .75, z: T.z + F.z * 2.75 }, bocca = { x: T.x + g.x * 1.5, y: T.y - .62, z: T.z + g.z * 1.5 };
    const M = k < .16 ? P.da : k < .5 ? fuori : k < 1.45 ? faccia : bocca, r = k < .5 ? 11 : k < 1.45 ? 7 : 6; for (const a of ['x', 'y', 'z']) P.p[a] += (M[a] - P.p[a]) * (1 - Math.exp(-dt * r)); if (k < 1.45) SP.spingi(P.p, .5, 3); PZ.x = P.p.x; PZ.y = P.p.y - .55; PZ.z = P.p.z; o.presa = PZ; o.mira = { x: P.p.x, y: P.p.y + .3, z: P.p.z }; corpo(G.tempo, dt);
  }

  /* ---------- il corpo: gli si dice dove sta e che cosa fa; poi quello che tocca vola via ---------- */
  function corpo(t, dt) {
    if (LU.nodo != null) { const p = G.S.SP.punto(LU.nodo); if (!p || G.S.SP.rotti.has(p.w)) { LU.nodo = null; } else LU.y = p.y; } else if (LU.stato !== 'salta' && LU.y > 0) LU.y = max(0, LU.y - dt * 20); if (LU.nodo != null) LU.modo = 1;
    o.x = LU.x; o.y = LU.y; o.z = LU.z; o.dir = LU.dir; o.vel = LU.v; o.modo = LU.modo; luiG.position.y = LU.cadeY; lui.muovi(t, dt); const vivo = LU.cadeY === 0, CO = G.S.CO;
    if (vivo && CO) for (const s of lui.sfere) if (s.y - s.r < 12) CO.urta(s.x, s.y, s.z, s.r, s.vx, s.vy, s.vz, 1, null);
    if (vivo) passi(); om.position.set((lui.petto.x + lui.bacino.x) / 2, LU.y + .05, (lui.petto.z + lui.bacino.z) / 2); const w = lui.s.w4; om.scale.set(1.35 + .1 * w, 1, 1.35 + 1.3 * w); om.rotation.y = atan2(lui.petto.x - lui.bacino.x, lui.petto.z - lui.bacino.z) * (w > .1 ? 1 : 0); om.visible = LU.stato !== 'cade';
    const si = LU.stato !== 'conta' && LU.stato !== 'cade' && LU.stato !== 'mangia' && !G.passaggio; fascio.visible = si; if (si) { const T = lui.testaQui, giu = cl(1 - (T.y - 2) / 6, 0, 1), c = LU.stato === 'insegue' || LU.stato === 'afferra'; fascio.position.set(T.x, .09, T.z); fascio.rotation.y = atan2(lui.sguardo.x, lui.sguardo.z); fascio.scale.set(G.D.vista * (c ? .62 : 1) * 1.25 * (1 - giu * .4), 1, G.D.vista * (1 - giu * .35)); fascio.material.uniforms.t.value = t; fascio.material.uniforms.f.value = c ? 1.5 : .55 + LU.sospetto * .8; }
  }
  /* i piedi pesano: rumore, tremito, e chi ci sta sotto si schiaccia */
  function passi() {
    const w = lui.s.w4 > .5; for (const f of w ? [...lui.mani, ...lui.ginocchia] : lui.piedi) { if (!f.giu) continue; f.giu = 0; const l = hypot(f.p.x - V.x, f.p.z - V.z); if (l < 21) { BA.suona(w ? 'zampetta' : LU.stato === 'gira' ? 'punta' : 'bussa'); if (!w) G.trema((1 - l / 21) * (LU.stato === 'gira' ? .18 : .5), 1); } for (const q of G.bestie) if ((q.e.tipo === 'topo' || q.e.tipo === 'blatta') && q.e.piatto <= 0 && hypot(q.e.x - f.p.x, q.e.z - f.p.z) < 1.15 && LU.y < 1) { q.e.schiaccia(6); q.colpito && q.colpito(); CA.grida('SPLAT', { dove: mondo(q.e.x, 1.6, q.e.z), dim: 1, ms: 700 }); BA.suona('piatto'); } }
  }
  return {
    LU, passo, faiContare, corpo, rotta, arriva,
    /* ha sentito qualcosa in (x, z), forte r */
    sente(x, z, r) { if ((LU.stato === 'gira' || LU.stato === 'guarda' || LU.stato === 'spia') && LU.offeso <= 0 && hypot(x - LU.x, z - LU.z) < r * 1.25) { va('sente'); rotta(x, z); urla('sente', .7); } },
    /* l'hai punto */
    punto() { if (LU.stato === 'cade' || LU.stato === 'conta' || LU.stato === 'mangia' || LU.stato === 'salta' || LU.stato === 'ahi') return false; const sotto = LU.stato === 'infila'; va('ahi'); LU.v = 0; LU.bestia = 0; LU.fatto = 0; LU.offeso = sotto ? 5 : 2.2; LU.sospetto = .5; urla('ahi', 1.5); BA.suona('colpito'); BA.umore = 'cerca'; return true; },
    mangia() { va('mangia'); LU.v = 0; fascio.visible = false; }, rabbia() { va('rabbia'); LU.v = 0; fascio.visible = false; }
  };
}
