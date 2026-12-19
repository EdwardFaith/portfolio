/* ============================================================
   SUONA — come suonano i musicisti nuovi. Ogni gesto e' agganciato a un evento della musica
   (il battere, la battuta, la nota, la sezione, la dinamica) o a una scelta di recitazione.
   Tutto dipende dal tempo e dal segnale, col caso preso dal seme (musicista, battuta): rifatto
   fotogramma per fotogramma (l'esportazione) viene uguale.

   Il segnale (dal montatore, come lo da' sala3d.js):
     S.fase   i battiti dall'inizio (frazionari)        S.beat  la durata di un battito (s)
     S.tipo   la sezione: intro strofa build drop break rit fine
     S.Fx     le bande (basso, medi, alti, voce, nota, cassa, rullante, altezza, energia...)
     inv      quanto suona ogni gruppo, 0..1 (basso, medi, acuti, colpi, voce)

   Le parti
     vita()        respiro, peso sulla sedia, palpebre, sguardo, espressione (tutti)
     archi()       l'archettata vera (su/giu' sul battere, lunga o staccata), il cambio di corda, la sinistra sul manico, il vibrato
     direttore()   la bacchetta disegna la battuta (4/4 o 3/4), il battere in basso; la sinistra chiama le entrate e la dinamica
     fiati()       il respiro prima dell'attacco, le dita sui tasti, la campana sugli accenti, la pausa
     colpi()       la precarica, il colpo sul colpo vero, il rimbalzo, lo smorzo
     tastiera(), arpa()
   ============================================================ */
import * as THREE from 'three';
import { Musicista, materiali } from './rig.js';
import { VARIANTI, DIRETTORE, seme } from './corpo.js';
import { strumento, archetto, matStrumenti, TIPI } from './archi.js';

var V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4;
function cl(v, a, b) { return v < (a == null ? 0 : a) ? (a == null ? 0 : a) : v > (b == null ? 1 : b) ? (b == null ? 1 : b) : v; }
function liscio(x) { x = cl(x); return x * x * (3 - 2 * x); }
function mix(a, b, q) { return a + (b - a) * q; }
function h2(a, b) { return seme(a * 12.9898 + b * 78.233); }
// segue un valore con una molla critica (stato: [x, v]); w la rigidezza
function molla(s, x, w, dt) { var e = Math.exp(-w * dt), d = s[0] - x; var v = s[1]; var n = (d + (v + w * d) * dt) * e; s[1] = (v - w * (v + w * d) * dt) * e; s[0] = x + n; return s[0]; }
var _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _f = new V3(), _g = new V3(), _h = new V3(), _p = new V3(), _n = new V3(), _s = new V3(), _w = new V3();
var _q = new Q(), _q2 = new Q(), _q3 = new Q(), _m = new M4(), _m2 = new M4(), _m3 = new M4();
var XA = new V3(1, 0, 0), YA = new V3(0, 1, 0), ZA = new V3(0, 0, 1), UNO = new V3(1, 1, 1);
var SEZ = { violino: 'acuti', viola: 'medi', violoncello: 'basso', contrabbasso: 'basso', corno: 'medi', tromba: 'medi', trombone: 'medi', tuba: 'basso', flauto: 'acuti', clarinetto: 'medi', arpa: 'acuti', piano: 'acuti', direttore: 'medi', timpani: 'colpi', gong: 'colpi', batteria: 'colpi', grancassa: 'colpi', marimba: 'acuti', vibrafono: 'acuti' };
var ARCHI = { violino: 1, viola: 1, violoncello: 1, contrabbasso: 1 };
var FIATI = { tromba: 1, trombone: 1, corno: 1, flauto: 1, clarinetto: 1, tuba: 1 };
var COLPI = { timpani: 1, gong: 1, batteria: 1, grancassa: 1, marimba: 1, vibrafono: 1 };

/* ======================= L'ORCHESTRA ======================= */
// defs: i musicisti di sala.json ({tipo, root, ...}); pezzi(nome) -> [{g, mat}] dal GLB (fiati, percussioni, sedie...);
// opz: { scena, materiale(nome), fermi: sala.json.fermi, conta: {} }
export function Orchestra(defs, opz) {
  var scena = opz.scena, self = this;
  this.M = [];
  var usate = [], VAR = VARIANTI;
  // le corporature: dal seme, ma mai uguale a uno dei due prima di lui (in fila)
  defs.forEach(function (d, n) {
    var root = new M4().fromArray(d.root), V, inpiedi = !!d.piedi;
    if (d.tipo === 'direttore') V = DIRETTORE;
    else {
      var k = Math.floor(h2(n, 3.3) * VAR.length), tent = 0;
      while (tent++ < VAR.length && (usate[n - 1] === k || usate[n - 2] === k)) k = (k + 1) % VAR.length;
      usate[n] = k; V = VAR[k];
    }
    if (inpiedi) V = Object.assign({}, V, { inpiedi: 1 });
    var m = new Musicista(V, root, scena);
    m.d = d; m.tipo = d.tipo; m.n = n; m.sez = SEZ[d.tipo] || 'medi';
    m.ph = h2(n, 1.7) * 6.283; m.ritardo = (0.02 + 0.04 * h2(n, 5.1)) * (h2(n, 7.7) < 0.5 ? -1 : 1);   // 20-60 ms avanti o indietro
    m.batte = h2(n, 9.3) < 0.35;   // batte il piede
    m.sp = { lean: [0, 0], arco: [0.5, 0], corda: [1.5, 0], pos: [0.1, 0], gx: [0, 0], gy: [0, 0], gz: [6, 0], ap: [0.6, 0], riposo: [0, 0], campana: [0, 0], fiato: [0, 0], cap: [0, 0], cap2: [0, 0], coda: [0, 0], sudore: [0, 0], dir: [0, 0] };
    m.guarda = new V3(0, 3, 6); m.guardaS = new V3(0, 3, 6);
    m.attacco = -1e9;
    self.M.push(m);
  });
  this.dir = this.M.filter(function (m) { return m.tipo === 'direttore'; })[0] || null;
  /* ---- gli archi: gli strumenti e gli archetti fatti in codice (istanze: un disegno per tipo) ---- */
  var ms = matStrumenti(), cont = {};
  this.M.forEach(function (m) { if (ARCHI[m.tipo]) cont[m.tipo] = (cont[m.tipo] || 0) + 1; });
  this.ST = {};
  Object.keys(cont).forEach(function (tp) {
    var s = strumento(tp, 1), a = archetto(tp);
    var im = new THREE.InstancedMesh(s.geo, ms, cont[tp]), ia = new THREE.InstancedMesh(a.geo, ms, cont[tp]);
    [im, ia].forEach(function (x) { x.frustumCulled = false; x.castShadow = true; x.receiveShadow = true; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scena.add(x); });
    self.ST[tp] = { s: s, a: a, im: im, ia: ia, n: 0 };
  });
  // i violoncelli e i contrabbassi stanno sul pavimento: la loro posa di sala.json (fermi), il piu' vicino a ogni musicista
  var fermi = opz.fermi || {};
  this.M.forEach(function (m) {
    if (!ARCHI[m.tipo]) return;
    var S = self.ST[m.tipo]; m.st = S; m.si = S.n++;
    if (m.tipo === 'violino' || m.tipo === 'viola') m.strRest = new M4().fromArray(m.d.strumento.m);
    else {
      var lista = fermi[m.tipo] || [], best = null, bd = 1e9, pos = new V3().setFromMatrixPosition(m.root);
      lista.forEach(function (a) { var mm = new M4().fromArray(a), p = new V3().setFromMatrixPosition(mm), dd = p.distanceTo(pos); if (dd < bd) { bd = dd; best = mm; } });
      // nel riferimento del musicista (a riposo)
      m.strRest = best ? new M4().copy(m.root).invert().multiply(best) : new M4().makeTranslation(0, 0.8, 0.35);
    }
  });
  /* ---- gli altri strumenti: i pezzi del GLB, attaccati al musicista ---- */
  this.extra = {};
  var conta = {};
  function vuole(nome) { conta[nome] = (conta[nome] || 0) + 1; }
  this.M.forEach(function (m) {
    var d = m.d;
    if (d.strumento && !ARCHI[m.tipo]) vuole(d.strumento.mesh);
    if (d.bacchetta) vuole(d.bacchetta.mesh);
    if (d.mazza_dx) vuole(d.mazza_dx); if (d.mazza_sx) vuole(d.mazza_sx);
  });
  Object.keys(conta).forEach(function (nome) {
    var pr = opz.pezzi(nome) || [];
    self.extra[nome] = { n: 0, m: pr.map(function (x) { var im = new THREE.InstancedMesh(x.g, opz.materiale(x.mat), conta[nome]); im.frustumCulled = false; im.castShadow = im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scena.add(im); return im; }) };
  });
  function posto(nome) { var E = self.extra[nome]; return { E: E, i: E.n++ }; }
  this.M.forEach(function (m) {
    var d = m.d;
    if (d.strumento && !ARCHI[m.tipo]) { m.pz = posto(d.strumento.mesh); m.pzRest = new M4().fromArray(d.strumento.m); m.perno = new V3().setFromMatrixPosition(m.pzRest); }
    if (d.bacchetta) m.bac = posto(d.bacchetta.mesh);
    if (d.colpi_dx || d.colpi_sx) {
      m.perc = ['dx', 'sx'].map(function (l) {
        var c = d['colpi_' + l]; if (!c || !d['mazza_' + l]) return null;
        return { pz: posto(d['mazza_' + l]), L: d['L_' + l], ultimo: -1e9, colpi: c.map(function (a, i) { return { p: new V3(a[0], a[1], a[2]), d: new V3(a[3], a[4], a[5]).normalize(), tag: (d['tag_' + l] || [])[i] || '' }; }) };
      });
      m.pd = [new V3(0, 1, 0), new V3(0, 1, 0)]; m.botta = 0;
    }
  });
  this.colpito = {}; this.eco = { gong: 0, t: 9 };
  this.stato = { cue: 'acuti', cueT: 0, cueDa: 0, drop: 0, silenzio: 0, sussulto: 0, tipoPrima: '', tipoDa: 0, ultimoColpo: -9, metro: 4 };
  this.SEZIONI = opz.sezioni || { acuti: new V3(-3.6, 1.4, -0.2), medi: new V3(0.5, 2.0, -6.2), basso: new V3(4.8, 1.4, -0.8), colpi: new V3(0, 2.6, -10.6) };
  this.SCHERMO = opz.schermo || new V3(0, 8.3, -12.5);
  this.mat = materiali();
  this.tri = 0;
}

/* ======================= IL FOTOGRAMMA ======================= */
Orchestra.prototype.aggiorna = function (t, dt, S, inv, camera) {
  var st = this.stato, suona = !!S.suona && S.modo !== 'voce', fase = S.fase || 0, Fx = S.Fx || {};
  // la dinamica di tutti: dal pianissimo al fortissimo
  var dyn = suona ? Math.max(inv.basso, inv.medi, inv.acuti, inv.colpi) : 0;
  var tipo = suona ? S.tipo || 'strofa' : 'break';
  if (tipo !== st.tipoPrima) { st.tipoPrima = tipo; st.tipoDa = t; }
  if (S.dropInizia) st.drop = 1.6;
  st.drop = Math.max(0, st.drop - dt);
  // il silenzio: dopo un po' tutti si fermano e guardano la camera
  st.silenzio = suona && dyn > 0.06 ? 0 : st.silenzio + dt;
  // il sussulto collettivo sul colpo forte (cassa alta nel drop o un colpo dopo il silenzio)
  var colpo = suona ? Math.max(Fx.cassa || 0, Fx.rullante || 0) : 0;
  if (colpo > 0.85 && t - st.ultimoColpo > 0.35 && (tipo === 'drop' || dyn > 0.8)) { st.sussulto = 1; st.ultimoColpo = t; }
  st.sussulto = Math.max(0, st.sussulto - dt * 3.2);
  // il direttore chiama la sezione che sta per entrare (quella che cresce di piu')
  var mg = st.cue;
  ['acuti', 'medi', 'basso', 'colpi'].forEach(function (k) { if (inv[k] > inv[mg] + 0.18) mg = k; });
  if (mg !== st.cue && suona && t - st.cueDa > 1.2) { st.cue = mg; st.cueT = 1.2; st.cueDa = t; }
  st.cueT = Math.max(0, st.cueT - dt);
  st.metro = S.metro || 4;
  // la voce (quando canta o parla la bocca di Radio KaOsS): gli occhi vanno allo schermo
  st.voce = Math.max(Fx.voce || 0, S.parla || 0, S.modo === 'voce' ? 0.6 : 0);
  this.mat.U.uSudore.value += ((suona && (tipo === 'drop' || tipo === 'rit') ? 0.25 + 0.6 * dyn : 0) - this.mat.U.uSudore.value) * cl(dt * 0.4);
  var G = { t: t, dt: dt, S: S, inv: inv, suona: suona, fase: fase, Fx: Fx, dyn: dyn, tipo: tipo, cam: camera, st: st, colpo: colpo };
  this.tri = 0;
  for (var i = 0; i < this.M.length; i++) {
    var m = this.M[i];
    this.tri += m.dettaglio(camera, 1);
    m.riposa();
    vita(m, G, this);
    m.fk();
    if (ARCHI[m.tipo]) archi(m, G, this);
    else if (m.tipo === 'direttore') direttore(m, G, this);
    else if (FIATI[m.tipo]) fiati(m, G, this);
    else if (m.perc) colpi(m, G, this);
    else if (m.tipo === 'piano') tastiera(m, G, this);
    else if (m.tipo === 'arpa') arpa(m, G, this);
    gambe(m, G);
    testa(m, G, this);
    m.fk(); m.scrivi();
  }
  for (var k in this.ST) { this.ST[k].im.instanceMatrix.needsUpdate = true; this.ST[k].ia.instanceMatrix.needsUpdate = true; }
  for (var e in this.extra) this.extra[e].m.forEach(function (im) { im.instanceMatrix.needsUpdate = true; });
  // il gong che oscilla e i tamburi che vibrano sotto i colpi
  this.eco.t += dt; this.eco.gong *= Math.pow(0.45, dt);
  for (var tg in this.colpito) this.colpito[tg] *= Math.pow(0.004, dt);
  return this.tri;
};
function mettiExtra(pz, mat) { for (var k = 0; k < pz.E.m.length; k++) pz.E.m[k].setMatrixAt(pz.i, mat); }

/* ======================= LA VITA: respiro, peso, palpebre, sguardo, espressione ======================= */
function vita(m, G, O) {
  var t = G.t, dt = G.dt, I = m.I, q = m.q, n = m.n, st = G.st, sp = m.sp;
  var Isez = G.suona ? G.inv[m.sez] : 0;
  // il respiro: sempre (piu' lento quando e' calmo); i fiati respirano a tempo (vedi fiati)
  var resp = Math.sin(t * (1.6 + 0.4 * h2(n, 2)) + m.ph), ampio = 0.012 + 0.01 * G.dyn;
  // il peso che si sposta sulla sedia: ogni tanto (dal seme), lento
  var spost = Math.sin(t * 0.13 + m.ph * 2) * 0.6 + Math.sin(t * 0.071 + m.ph) * 0.4;
  // la dinamica: piano = raccolto, forte = il busto in avanti
  var avanti = G.suona ? mix(-0.02, 0.12, liscio(Isez)) + (G.tipo === 'drop' ? 0.05 : 0) : -0.03;
  if (st.silenzio > 1.5) avanti = -0.04;
  var lean = molla(sp.lean, avanti, 3, dt);
  var sus = st.sussulto * (0.6 + 0.4 * h2(n, 4));
  q[I.bacino].setFromAxisAngle(ZA, spost * 0.025).multiply(_q.setFromAxisAngle(XA, lean * 0.3));
  q[I.sp1].setFromAxisAngle(XA, lean * 0.3 + resp * ampio * 0.3 - sus * 0.05);
  q[I.sp2].setFromAxisAngle(XA, lean * 0.25 - resp * ampio * 0.5 + sus * 0.03).multiply(_q.setFromAxisAngle(ZA, -spost * 0.015));
  q[I.petto].setFromAxisAngle(XA, lean * 0.2 - resp * ampio * 0.8 - sus * 0.08);
  m.t[I.petto].set(0, resp * ampio * 0.25 + sus * 0.01, 0);
  // le spalle salgono col respiro
  q[I.cla_d].setFromAxisAngle(ZA, resp * ampio * 0.5 + sus * 0.08); q[I.cla_s].setFromAxisAngle(ZA, -resp * ampio * 0.5 - sus * 0.08);
  // le falde del frac e i capelli: inseguono (moto secondario)
  var cx = molla(sp.coda, lean, 4, dt);
  q[I.coda].setFromAxisAngle(XA, (cx - lean) * 2.5);
  // le palpebre: sbatte a intervalli irregolari (dal seme), mai due volte nello stesso mezzo secondo
  var b = Math.floor((t + m.ph) / 0.5), ch = 0;
  for (var k = 0; k < 2; k++) {
    var bb = b - k, p = h2(bb, n * 1.3 + 0.7);
    if (p < 0.11 + 0.08 * (st.drop > 0 ? 0 : 1)) { var t0 = bb * 0.5 + h2(bb, n + 3.1) * 0.3 - m.ph, d = (t - t0) / 0.16; if (d > 0 && d < 1) ch = Math.max(ch, Math.sin(Math.PI * d)); }
  }
  // l'apertura: socchiusi nel piano, spalancati nel forte e nel drop, fissi nel break
  var ap = G.suona ? mix(0.35, 1.0, liscio(Isez * 1.2)) : 0.55;
  if (G.tipo === 'break' && G.suona) ap = 0.85;
  if (st.drop > 0) ap = 1.15;
  if (st.silenzio > 1.5) ap = 1.0;
  if (st.sussulto > 0.3) ap = 1.2;
  ap = molla(sp.ap, ap, 6, dt) * (1 - ch);
  m.apertura = ap; m.chiude = ch;
}
// lo sguardo e la testa (dopo le braccia: lo strumento puo' tirare la testa)
function testa(m, G, O) {
  var t = G.t, dt = G.dt, I = m.I, q = m.q, n = m.n, st = G.st;
  // dove guarda: ogni qualche battuta cambia (dal seme): il direttore, lo spartito, la camera, un vicino, lo schermo
  var dur = m.tipo === 'direttore' ? 1 : 2 + 4 * h2(n, 8), k = Math.floor((t + m.ph * 3) / dur), r = h2(k, n * 0.71 + 0.3), mira;
  var calmo = !G.suona || G.tipo === 'break' || G.tipo === 'intro' || G.tipo === 'strofa';
  mira = calmo ? (r < 0.4 ? 'spartito' : r < 0.65 ? 'direttore' : r < 0.8 ? 'camera' : r < 0.9 ? 'vicino' : 'schermo') : (r < 0.55 ? 'spartito' : r < 0.88 ? 'direttore' : 'camera');
  if (st.voce > 0.35 && h2(n, 11) < 0.8) mira = 'schermo';
  if (st.drop > 0) mira = 'camera';
  if (!G.suona && st.silenzio > 1.5) mira = 'camera';
  if (m.tipo === 'direttore') mira = 'sezione';
  var tg = _a, P0 = m.Pw[I.testa];
  if (mira === 'camera') tg.copy(G.cam.position);
  else if (mira === 'direttore' && O.dir) tg.copy(O.dir.Pw[O.dir.I.testa]);
  else if (mira === 'schermo') tg.copy(O.SCHERMO);
  else if (mira === 'vicino') { var v = O.M[(n + 1) % O.M.length]; tg.copy(v.Pw[v.I.testa]); }
  else if (mira === 'sezione') { tg.copy(O.SEZIONI[st.cue]); tg.y += 0.6 - (G.suona ? 0.5 * Math.exp(-(G.fase % 1) * 5) : 0); }
  else { tg.set(0, 0.95, 0.75).applyMatrix4(m.root); }   // lo spartito: il leggio davanti
  if (m.mira && m.mira !== mira) m.saccade = 0.12;
  m.mira = mira;
  m.guarda.lerp(tg, cl(dt * (m.saccade > 0 ? 14 : 4)));   // gli occhi scattano (saccade), la testa segue piu' piano
  m.saccade = (m.saccade || 0) - dt;
  m.guardaS.lerp(tg, cl(dt * 1.8));
  // la testa: verso la mira lenta, con un limite; il collo prende un terzo
  m.fk(I.collo);
  _b.subVectors(m.guardaS, m.Pw[I.testa]).normalize();
  _c.copy(_b).applyQuaternion(_q.copy(m.Qw[I.collo]).invert());   // nel riferimento del collo
  var yaw = Math.atan2(_c.x, _c.z), pitch = Math.atan2(-_c.y, Math.hypot(_c.x, _c.z));
  yaw = cl(yaw, -0.9, 0.9); pitch = cl(pitch, -0.45, 0.55);
  var annuisce = G.suona ? Math.exp(-((G.fase + m.ritardo) % 1) * 6) * 0.06 * (0.3 + G.inv[m.sez]) : 0;
  var incl = (m.inclina || 0) + Math.sin(t * 0.37 + m.ph) * 0.04;
  q[I.collo].setFromAxisAngle(YA, yaw * 0.3).multiply(_q.setFromAxisAngle(XA, pitch * 0.3));
  q[I.testa].setFromAxisAngle(YA, yaw * 0.45).multiply(_q.setFromAxisAngle(XA, pitch * 0.4 + annuisce)).multiply(_q2.setFromAxisAngle(ZA, incl));
  m.fk(I.collo);
  // l'occhio: il resto, dentro la testa
  _b.subVectors(m.guarda, m.Pw[I.occhio]).normalize().applyQuaternion(_q.copy(m.Qw[I.testa]).invert());
  var ey = cl(Math.atan2(_b.x, _b.z), -0.55, 0.55), ep = cl(Math.atan2(-_b.y, Math.hypot(_b.x, _b.z)), -0.4, 0.45);
  q[I.occhio].setFromAxisAngle(YA, ey).multiply(_q.setFromAxisAngle(XA, ep));
  // le palpebre seguono l'occhio in su e in giu'; si chiudono con l'apertura; il sopracciglio sale nel forte
  var ap = m.apertura, ch = m.chiude;
  var su = mix(-0.62, 0.0, cl(ap)) + (ap > 1 ? (ap - 1) * 0.6 : 0) + ep * 0.6, giu = mix(0.42, 0.0, cl(ap)) + (ap > 1 ? -(ap - 1) * 0.3 : 0) + ep * 0.25;
  if (ch > 0) { su = mix(su, -0.62, ch); giu = mix(giu, 0.36, ch); }
  // l'espressione: la tristezza alza l'angolo interno, la rabbia abbassa il sopracciglio
  var tri = m.tristezza || 0, rab = m.rabbia || 0;
  q[I.palpS].setFromAxisAngle(XA, -su).multiply(_q.setFromAxisAngle(ZA, tri * 0.12));
  q[I.palpI].setFromAxisAngle(XA, -giu);
  q[I.ciglio].setFromAxisAngle(XA, -(ap - 0.6) * 0.18 + rab * 0.18 - ep * 0.1).multiply(_q.setFromAxisAngle(ZA, (tri - rab) * 0.1));
  // i capelli: inseguono la testa
  var cx = molla(m.sp.cap, yaw, 5, G.dt), cz = molla(m.sp.cap2, pitch, 5, G.dt);
  q[I.capelli].setFromAxisAngle(YA, (cx - yaw) * 1.4).multiply(_q.setFromAxisAngle(XA, (cz - pitch) * 1.4 + (m.tipo === 'direttore' ? 0.05 * Math.sin(G.t * 3.1) * G.dyn : 0)));
}

/* ======================= LE GAMBE: i piedi a terra, qualcuno batte il tempo ======================= */
function gambe(m, G) {
  var I = m.I;
  m.fk(I.bacino);
  ['d', 's'].forEach(function (l, j) {
    var A = m.O[I['pie_' + l]].p, Tt = m.O[I['pun_' + l]].punta;
    var tap = 0;
    if (m.batte && G.suona && j === 0 && G.dyn > 0.25) { var f = (G.fase + m.ritardo) % 1; tap = Math.exp(-Math.pow((f - 0.85) / 0.12, 2)) + Math.exp(-Math.pow((f + 0.15) / 0.12, 2)); }   // il tallone sale prima del battere e cade sul battere
    _a.copy(A); _a.y += tap * 0.035; _a.applyMatrix4(m.root);
    _b.set(Tt.x - A.x, 0, Tt.z - A.z).normalize().transformDirection(m.root);
    _c.set(0, 1, 0);
    if (tap) { _q.setFromAxisAngle(_d.crossVectors(_b, _c).normalize(), tap * 0.3); _b.applyQuaternion(_q); _c.applyQuaternion(_q); }
    // la rotazione del piede: avanti e su come a riposo
    _d.set(Tt.x - A.x, 0, Tt.z - A.z).normalize(); _e.set(0, 1, 0);
    daRif(_q2, _d, _e, _b, _c, m.rootQ);
    _f.set(m.O[I['tib_' + l]].p.x * 1.1, 0.6, 1.5).applyMatrix4(m.root);   // il ginocchio esce in avanti
    if (m.d.piedi) _f.set(m.O[I['tib_' + l]].p.x * 1.3, 0.5, 1.2).applyMatrix4(m.root);
    m.ik2(I['cos_' + l], I['tib_' + l], I['pie_' + l], _a, _f, _q2, 0);
  });
}
import { daRiferimenti } from './rig.js';
function daRif(out, a0, b0, a1, b1, rootQ) {   // a0, b0 nel riferimento del musicista; a1, b1 nel mondo
  _g.copy(a0).applyQuaternion(rootQ); _h.copy(b0).applyQuaternion(rootQ);
  return daRiferimenti(out, _g, _h, a1, b1).multiply(rootQ);
}

/* ======================= GLI ARCHI ======================= */
// la lunghezza dell'arcata (in battiti) dalla sezione e dalla dinamica: lunghe nel lento, staccate nel ritmico
function arcata(G, I) {
  var tp = G.tipo;
  if (!G.suona) return 4;
  if (tp === 'break' || tp === 'intro' || tp === 'fine') return I > 0.5 ? 2 : 4;
  if (tp === 'drop' || tp === 'rit') return G.inv.colpi > 0.55 ? 0.5 : 1;
  if (tp === 'build') return G.inv.colpi > 0.5 ? 0.5 : 1;
  return I > 0.6 ? 1 : 2;
}
var Mi = new M4(), Xi = new V3(), Yi = new V3(), Zi = new V3(), Oi = new V3();
function archi(m, G, O) {
  var t = G.t, dt = G.dt, I = m.I, S = m.st, info = S.s.info, BO = S.a, n = m.n, sp = m.sp;
  var Isez = G.suona ? G.inv[m.sez] : 0, sopra = m.tipo === 'violino' || m.tipo === 'viola';
  /* ---- lo strumento: violino e viola alla spalla (seguono il petto), cello e basso a terra (oscillano col busto) ---- */
  if (sopra) { m.fk(I.petto); m.mondo(I.petto, _m); Mi.multiplyMatrices(_m, m.strRest); }
  else {
    Mi.multiplyMatrices(m.root, m.strRest);
    // il puntale resta a terra; lo strumento si inclina un poco col musicista
    var lean = m.sp.lean[0];
    _m.makeRotationX(-lean * 0.25); _m2.makeRotationZ(Math.sin(t * 0.13 + m.ph) * 0.015); Mi.multiply(_m).multiply(_m2);
  }
  Xi.setFromMatrixColumn(Mi, 0); Yi.setFromMatrixColumn(Mi, 1); Zi.setFromMatrixColumn(Mi, 2); Oi.setFromMatrixPosition(Mi);
  S.im.setMatrixAt(m.si, Mi);
  /* ---- la nota: l'altezza sceglie la corda e la posizione; cambia sulle suddivisioni (non a ogni fotogramma) ---- */
  var fz = (G.fase || 0) + m.ritardo / Math.max(0.2, G.S.beat || 0.5);
  var Lb = arcata(G, Isez), kk = Math.floor(fz / Lb), qq = fz / Lb - kk;
  var alt = cl(G.Fx.altezza != null ? G.Fx.altezza : 0.5);
  var nota = h2(kk, n * 0.37 + 1.1);   // la nota di questa arcata (con l'altezza del pezzo come centro)
  var corda = cl(Math.floor(alt * 3.2 + (nota - 0.5) * 1.6 + (m.tipo === 'violino' ? 0.5 : 0)), 0, 3);
  if (!G.suona) corda = 1.5;
  var cs = molla(sp.corda, corda, 10, dt);   // il cambio di corda: il braccio si alza o si abbassa
  /* ---- l'archettata: giu' sul battere pari, su sul dispari; lunga o staccata; poca arcata nel piano, tutta nel forte ---- */
  var giu = (kk & 1) === 0, usa = G.suona ? mix(0.28, 0.92, liscio(Isez)) : 0.1;
  var stac = Lb <= 0.5 && G.tipo !== 'break';
  var corsa = stac ? liscio(qq / 0.45) : (qq < 0.08 ? qq / 0.08 * 0.06 : 0.06 + 0.94 * liscio((qq - 0.08) / 0.92)) * 0.9 + qq * 0.1;
  var u = 0.5 + (giu ? corsa - 0.5 : 0.5 - corsa) * usa;   // u = 0 al nasetto, 1 alla punta
  if (!G.suona) u = 0.45 + 0.04 * Math.sin(t * 0.4 + m.ph);
  u = molla(sp.arco, u, stac ? 40 : 22, dt);
  // fuori servizio (silenzio lungo, o nel break il gruppo che tace): l'arco si stacca dalla corda
  var stacca = (!G.suona || Isez < 0.06) ? 0.03 : 0;
  /* ---- l'archetto sul punto di contatto della corda giusta ---- */
  var s0 = Math.floor(cs), s1 = Math.min(3, s0 + 1), fr = cs - s0;
  info.contatto(s0, _a); info.contatto(s1, _b); _a.lerp(_b, fr);
  info.normale(s0, _c); info.normale(s1, _d); _c.lerp(_d, fr).normalize();
  var C = _a.applyMatrix4(Mi), Nn = _c.transformDirection(Mi);
  _d.subVectors(info.CN[1], info.CB[1]).transformDirection(Mi);   // la direzione delle corde
  var ax = _e.crossVectors(Nn, _d).normalize();
  _f.copy(Xi).multiplyScalar(-info.ac); if (ax.dot(_f) < 0) ax.negate();   // dal nasetto alla punta: dalla corda acuta alla grave
  // il punto di contatto sul crine; l'arco un po' inclinato verso la tastiera (il crine piatto sulla corda)
  var xh = BO.crine[0] + (BO.crine[1] - BO.crine[0]) * u;
  C.addScaledVector(Nn, stacca + info.CB[0].z * 0 + 0.0009 * info.k);
  _p.copy(C).addScaledVector(ax, -xh);   // l'origine dell'arco (il nasetto)
  _g.crossVectors(ax, Nn);
  _m.makeBasis(ax, Nn, _g).setPosition(_p);
  S.ia.setMatrixAt(m.si, _m);
  /* ---- la destra: tiene l'arco al nasetto; il polso cede (piegato in su al tallone, in giu' alla punta) ---- */
  m.fk(I.petto);
  _h.copy(m.Pw[I.ome_d]);
  _s.copy(_p).addScaledVector(ax, BO.presa).addScaledVector(Nn, BO.alto(BO.presa) + 0.006);   // la presa, sopra la bacchetta
  // le dita scendono sopra la bacchetta, dalla parte lontana dal corpo
  _w.subVectors(_s, _h); var lato = _g.dot(_w) > 0 ? 1 : -1;
  var polso = (u - 0.45) * (sopra ? 0.9 : 0.6);
  _f.copy(_g).multiplyScalar(lato * 0.75).addScaledVector(Nn, -0.6).addScaledVector(ax, -0.15).normalize();   // le dita
  _q.setFromAxisAngle(ax, -polso * lato); _f.applyQuaternion(_q);
  _n.copy(Nn).negate().addScaledVector(_g, lato * 0.35).normalize();   // il palmo verso la bacchetta
  _q.setFromAxisAngle(ax, -polso * lato); _n.applyQuaternion(_q);
  m.manoVerso('d', _f, _n, _q3);
  _w.copy(_s).addScaledVector(_f, -0.098).addScaledVector(_n, -0.028);   // il polso
  // il gomito: piu' alto sulle corde gravi (violino), largo verso fuori
  if (sopra) _c.set(-0.55, 0.75 + (3 - cs) * 0.1 - 0.35, -0.15);
  else _c.set(-0.7, 0.55 + cs * 0.05, 0.1);
  _c.applyMatrix4(m.root);
  m.ik2(I.ome_d, I.ava_d, I.man_d, _w, _c, _q3, 0.5);
  m.dita('d', [0.55, 0.42, 0.55, 0.6, 0.28], 0.2, 0.7);
  /* ---- la sinistra: sul manico; la posizione segue l'altezza, le dita premono, il vibrato sulle note lunghe ---- */
  var posT = cl(0.06 + 0.5 * Math.pow(alt, 1.6) + (nota - 0.5) * 0.12 * (G.suona ? 1 : 0), 0.04, 0.62);
  var pos = molla(sp.pos, G.suona ? posT : 0.08, 7, dt);
  var lunga = !stac && Lb >= 1 && G.suona && Isez > 0.15;
  var vib = lunga ? 0.008 * liscio((qq * Lb * (G.S.beat || 0.5) - 0.15) * 3) * Math.sin(t * Math.PI * 2 * (5.2 + h2(n, 9) * 1.2)) : 0;
  var kSide = info.ac > 0 ? 3 : 0, oth = 3 - kSide;   // le nocche sul lato della corda kSide, le dita verso l'altro
  info.tasto(kSide, cl(pos + vib), _a).applyMatrix4(Mi);
  info.tasto(oth, cl(pos + vib), _b).applyMatrix4(Mi);
  _c.subVectors(_b, _a).normalize();   // attraverso la tastiera
  // la mano: sotto il manico dal lato della corda kSide; il palmo guarda il manico; le dita salgono e si piegano sulle corde
  var hs = sopra ? 1 : 1.0;
  _p.copy(_a).addScaledVector(_c, -0.018 * hs).addScaledVector(Zi, -0.024 * hs);   // le nocche
  _f.copy(Zi).multiplyScalar(0.9).addScaledVector(_c, 0.25).addScaledVector(Yi, -0.12).normalize();   // dal polso alle nocche: in su verso la tastiera
  _n.copy(_c).multiplyScalar(1).addScaledVector(Yi, 0.15).normalize();   // il palmo verso il manico
  m.manoVerso('s', _f, _n, _q3);
  _w.copy(_p).addScaledVector(_f, -0.088);
  if (sopra) _d.set(-0.15, 0.55, 0.45); else _d.set(0.55, 0.85, -0.1);   // il gomito: sotto il violino; largo per il cello
  _d.applyMatrix4(m.root);
  m.ik2(I.ome_s, I.ava_s, I.man_s, _w, _d, _q3, 0.6);
  // le dita: premute fino al dito della nota (le piu' basse restano giu'), le altre alzate sopra le corde
  var dito = G.suona ? Math.floor(h2(Math.floor(fz * (stac ? 2 : 1)), n * 2.1) * 5) : 0;
  var cP = sopra ? 0.62 : 0.55, cA = 0.34;
  m.dita('s', [0.55, dito >= 1 ? cP : cA, dito >= 2 ? cP + 0.04 : cA, dito >= 3 ? cP + 0.06 : cA - 0.04, dito >= 4 ? cP + 0.1 : cA - 0.08], 0.35, 0.9);
  // la testa si appoggia al violino (inclina a sinistra)
  m.inclina = sopra ? 0.18 : 0;
}

/* ======================= IL DIRETTORE ======================= */
// i punti della battuta (nel piano davanti al petto, in m): il battere in basso, poi dentro, fuori, su
var DISEGNO = { 4: [[0, -0.3], [-0.2, -0.12], [0.26, -0.08], [0.03, 0.18]], 3: [[0, -0.3], [0.24, -0.1], [0.04, 0.18]], 2: [[0, -0.3], [0.02, 0.16]] };
var AMPIO = { intro: 0.45, strofa: 0.7, build: 0.9, drop: 1.3, 'break': 0.35, rit: 1.1, fine: 0.4 };
function direttore(m, G, O) {
  var t = G.t, dt = G.dt, I = m.I, st = G.st, metro = st.metro || 4, D = DISEGNO[metro] || DISEGNO[4];
  var A = G.suona ? (AMPIO[G.tipo] || 0.7) * (0.6 + 0.6 * G.dyn) : 0.1;
  var f = G.fase || 0, b = ((f % metro) + metro) % metro, i = Math.floor(b), q = b - i, a0 = D[i], a1 = D[(i + 1) % metro];
  // il gesto: rimbalza sul punto (l'ictus), poi viaggia al prossimo con un arco
  var e = q < 0.18 ? 0 : liscio((q - 0.18) / 0.82), rimb = Math.sin(Math.min(1, q / 0.25) * Math.PI) * 0.07 * (i === 0 ? 1.3 : 1);
  var x = mix(a0[0], a1[0], e) + Math.sin(e * Math.PI) * 0.04 * (i % 2 ? -1 : 1), y = mix(a0[1], a1[1], e) + rimb;
  if (!G.suona) { x = 0.03 * Math.sin(t * 0.6); y = -0.05 + 0.02 * Math.sin(t * 0.8); }
  // il corpo: si piega sul crescendo, si raddrizza nel piano; ruota verso la sezione chiamata
  _a.copy(O.SEZIONI[st.cue]).applyMatrix4(_m.copy(m.root).invert());
  var giro = cl(Math.atan2(_a.x, _a.z) * 0.4, -0.35, 0.35);
  var g = molla(m.sp.dir, giro, 2.5, dt);
  m.q[I.sp2].multiply(_q.setFromAxisAngle(YA, g * 0.5));
  m.q[I.petto].multiply(_q.setFromAxisAngle(YA, g * 0.5)).multiply(_q2.setFromAxisAngle(XA, (G.tipo === 'build' ? 0.08 * G.dyn : 0) + (i === 0 ? 0.04 * Math.exp(-q * 6) * A : 0)));
  m.fk(I.bacino);
  // la destra: la bacchetta
  _b.set(-0.26 + x * A, 1.5 + y * A, 0.42 + 0.05 * A).applyMatrix4(m.root);
  m.fk(I.petto); _c.copy(m.Pw[I.petto]);
  _d.subVectors(_b, _c).normalize(); _e.set(0, 1, 0);
  _f.copy(_d).addScaledVector(_e, 0.3 - y * 0.6).normalize();   // le dita in avanti; il polso guida (la bacchetta in ritardo)
  _n.set(0.3, -1, 0).transformDirection(m.root).addScaledVector(_f, -0.2).normalize();
  m.manoVerso('d', _f, _n, _q3);
  _c.set(-0.7, 0.9, -0.3).applyMatrix4(m.root);
  m.ik2(I.ome_d, I.ava_d, I.man_d, _b, _c, _q3, 0.5);
  m.dita('d', [0.6, 0.55, 0.7, 0.8, 0.85], 0, 0.8);
  // la bacchetta: tra pollice e indice, prolunga il braccio (un po' in alto)
  if (m.bac) {
    m.fk(I.man_d); m.mondo(I.man_d, _m);
    var W = m.Pw[I.man_d], f2 = m.mani.d.f;
    _p.copy(m.O[I.man_d].p).addScaledVector(f2, 0.075).add(_e.copy(m.mani.d.n).multiplyScalar(0.015)).applyMatrix4(_m);
    _d.copy(f2).applyQuaternion(m.Qw[I.man_d]).addScaledVector(_a.set(0, 1, 0), 0.25).normalize();
    orienta(_m2, _p, _d); mettiExtra(m.bac, _m2);
  }
  // la sinistra: la dinamica (palmo giu' nel piano, su nel crescendo), l'entrata (indica la sezione prima che attacchi), lo specchio nel forte
  var lx, ly, lz, palmoSu = 0;
  if (!G.suona) { lx = 0.3; ly = 1.12; lz = 0.18; }
  else if (st.cueT > 0) { var c = Math.sin(Math.PI * cl(1 - st.cueT / 1.2)); _a.normalize(); lx = 0.25 + _a.x * 0.35 * c; ly = 1.4 + 0.15 * c; lz = 0.3 + _a.z * 0.25 * c; }
  else if (G.tipo === 'drop' || G.tipo === 'rit') { lx = 0.26 - x * A * 0.9; ly = 1.5 + y * A * 0.9; lz = 0.42; }
  else if (G.tipo === 'build') { lx = 0.25; ly = 1.3 + 0.35 * G.dyn; lz = 0.35; palmoSu = 1; }
  else if (G.tipo === 'break' || G.tipo === 'intro') { lx = 0.22; ly = 1.25 - 0.04 * Math.sin(t * 1.2); lz = 0.36; }
  else { lx = 0.3; ly = 1.18; lz = 0.2; }
  _b.set(lx, ly, lz).applyMatrix4(m.root);
  _f.set(0, 0, 1).transformDirection(m.root); if (st.cueT > 0) _f.copy(_a.set(_a.x, 0, _a.z).normalize().transformDirection(m.root));
  _n.set(0, palmoSu ? 1 : -1, 0);
  m.manoVerso('s', _f, _n, _q3);
  _c.set(0.7, 0.9, -0.3).applyMatrix4(m.root);
  m.ik2(I.ome_s, I.ava_s, I.man_s, _b, _c, _q3, 0.5);
  m.dita('s', st.cueT > 0 ? [0.3, 0.0, 0.7, 0.8, 0.85] : [0.25, 0.12, 0.1, 0.12, 0.18], 0.5, 0.4);
  m.rabbia = G.tipo === 'drop' ? 0.6 : 0; m.tristezza = G.tipo === 'break' ? 0.5 : 0;
}
function orienta(out, pos, d) {   // l'asse y del pezzo lungo d
  _g.copy(d).normalize(); _h.set(0, 1, 0); if (Math.abs(_g.y) > 0.9) _h.set(0, 0, -1);
  _h.addScaledVector(_g, -_h.dot(_g)).normalize(); _s.crossVectors(_h, _g);
  out.makeBasis(_s, _g, _w.copy(_h).negate()); out.setPosition(pos); return out;
}

/* ======================= I FIATI ======================= */
function fiati(m, G, O) {
  var t = G.t, dt = G.dt, I = m.I, sp = m.sp, n = m.n, Isez = G.suona ? G.inv[m.sez] : 0;
  // suona o aspetta: se la sua sezione tace lo strumento scende in grembo; prima dell'attacco inspira
  var vuole = G.suona && Isez > 0.12 ? 1 : 0;
  if (vuole && !m.suonava) m.attacco = t; m.suonava = vuole;
  var su = molla(sp.riposo, vuole, vuole ? 3 : 1.2, dt);
  var inspira = vuole ? Math.exp(-Math.pow((t - m.attacco - 0.25) / 0.2, 2)) : 0;   // il respiro dell'attacco: busto e spalle su
  // la frase: un respiro ogni due battute (prima del battere)
  var fz = (G.fase || 0) + m.ritardo * 2, fr = ((fz % 2) + 2) % 2, prende = G.suona && vuole ? Math.exp(-Math.pow((fr - 1.85) / 0.12, 2)) : 0;
  m.q[I.petto].multiply(_q.setFromAxisAngle(XA, -(inspira + prende) * 0.06));
  m.t[I.petto].y += (inspira + prende) * 0.012;
  m.q[I.cla_d].multiply(_q.setFromAxisAngle(ZA, (inspira + prende) * 0.06)); m.q[I.cla_s].multiply(_q.setFromAxisAngle(ZA, -(inspira + prende) * 0.06));
  // in pausa lunga: si asciuga la fronte (ogni tanto, dal seme)
  var asciuga = !vuole && su < 0.2 && h2(Math.floor(t / 7), n) < 0.25 ? Math.sin(Math.PI * cl(((t % 7) - 1) / 2.5)) : 0;
  m.fk(I.collo);
  // lo strumento: segue il collo (la bocca e' li'); la campana si alza sugli accenti
  var acc = G.suona ? Math.exp(-(fz % 1) * 5) * (((Math.floor(fz) % 4) + 4) % 4 === 0 ? 1 : 0.5) * Isez : 0;
  var cam = molla(sp.campana, acc * 0.12 + Isez * 0.05, 9, dt), giu = 1 - su;
  m.mondo(I.collo, _m);
  _m2.makeTranslation(m.perno.x, m.perno.y, m.perno.z).multiply(_m3.makeRotationX(-cam + giu * 0.95)).multiply(_m3.makeTranslation(-m.perno.x, -m.perno.y, -m.perno.z));
  _m2.premultiply(_m3.makeTranslation(0, -0.2 * giu, 0.1 * giu));
  var Mstr = _m.multiply(_m2).multiply(m.pzRest);
  mettiExtra(m.pz, Mstr);
  // le mani sullo strumento (dove stavano in sala.json, portate con lo strumento)
  _m3.copy(Mstr).multiply(_m2.copy(m.pzRest).invert());
  var mani = m.d.mano;
  ['d', 's'].forEach(function (l, j) {
    _a.fromArray(mani[j]).applyMatrix4(_m3);
    if (j === 0 && asciuga > 0) { _a.lerp(_b.copy(m.Pw[I.testa]).add(_c.set(0, 0.17, 0)), asciuga); }
    _f.set(0, 0, 1).transformDirection(_m3); _n.set(0, -1, 0).transformDirection(_m3);
    if (m.tipo === 'flauto' || m.tipo === 'clarinetto') { _f.set(0, 1, 0).transformDirection(_m3).negate(); _n.set(0, 0, -1).transformDirection(_m3); }
    if (m.tipo === 'tromba') { _f.set(j ? 1 : -1, 0, 0).transformDirection(_m3); _n.set(0, -1, 0).transformDirection(_m3); }
    m.manoVerso(l, _f, _n, _q3);
    _w.copy(_a).addScaledVector(_f, -0.07);
    _c.set(j ? 0.6 : -0.6, 0.5, -0.2).applyMatrix4(m.root);
    m.ik2(I['ome_' + l], I['ava_' + l], I['man_' + l], _w, _c, _q3, 0.5);
    // le dita sui tasti/pistoni: seguono le note (dal seme, a ottavi quando e' forte)
    var k = Math.floor(fz * (Isez > 0.6 ? 2 : 1)), c = [0.5, 0.4, 0.4, 0.45, 0.5];
    for (var d = 1; d < 4; d++) c[d] = vuole ? (h2(k, n * 3 + d + j * 5) < 0.5 ? 0.62 : 0.42) : 0.25;
    m.dita(l, c, 0.15, 0.6);
  });
  m.rabbia = 0; m.tristezza = 0;
}

/* ======================= LE PERCUSSIONI ======================= */
function ritmo(tp, j, tipo, w) {
  var forte = tipo === 'drop' || tipo === 'rit', build = tipo === 'build', piano = tipo === 'break' || tipo === 'intro' || tipo === 'fine';
  if (tp === 'timpani') return { r: build ? 2 : forte ? 1 : 0.5, off: j ? 0.5 : 0, dens: build ? 0.9 : forte ? 0.6 + 0.4 * w : piano ? 0.2 * w : 0.3 + 0.4 * w, A: 0.8 + 0.4 * w };
  if (tp === 'marimba' || tp === 'vibrafono') return { r: forte || build ? 2 : 1, off: j ? 0.5 : 0, dens: piano ? 0.25 + 0.4 * w : 0.45 + 0.55 * w, A: 0.55 + 0.35 * w };
  if (tp === 'batteria') return j === 0 ? { r: piano ? 1 : 2, off: 0, dens: piano ? 0.5 * w : 0.97, A: 0.55 + 0.5 * w } : { r: 2, off: 0, dens: piano ? 0 : 1, A: 0.9 + 0.4 * w };
  if (tp === 'gong') return j === 0 ? { r: 0.25, off: 0, dens: forte ? 0.15 : 0.6, A: 0.7 } : { r: 0.125, off: 0, dens: forte || build ? 1 : 0, A: 1.7 };
  if (tp === 'grancassa') return { r: 1, off: 0, dens: piano ? 0 : 1, ogni: forte ? 2 : 4, A: 0.9 + 0.4 * w };
  return { r: 1, off: 0, dens: 0, A: 0.5 };
}
function riempi(k, tipo) { return (tipo === 'drop' || tipo === 'build' || tipo === 'rit') && (((Math.floor(k / 2) % 16) + 16) % 16) === 15; }
function batte(m, j, k, R, tipo) {
  var c = h2(k * 1.731 + j * 17.3, m.n * 3.7);
  if (R.dens <= 0) return false;
  if (m.tipo === 'batteria') return j === 0 ? c < R.dens : ((((k % 4) + 4) % 4) === 2 || riempi(k, tipo));
  if (m.tipo === 'grancassa') return (((k % R.ogni) + R.ogni) % R.ogni) === 0;
  if (m.tipo === 'gong' && j === 1) return true;
  return c < R.dens;
}
function bersaglio(m, j, k, tipo) {
  var nn = m.perc[j].colpi.length;
  if (m.tipo === 'batteria') { if (j === 0) return riempi(k, tipo) ? 2 : ((tipo === 'drop' || tipo === 'rit') && (((k % 8) + 8) % 8) === 0) ? 1 : 0; return riempi(k, tipo) ? 1 + (((k % 2) + 2) % 2) : 0; }
  return Math.min(nn - 1, Math.floor(h2(k * 2.17 + j * 5.1, m.n * 1.3) * nn));
}
function colpi(m, G, O) {
  var t = G.t, I = m.I, tipo = G.tipo, w = liscio(cl((G.suona ? G.inv[m.sez] : 0) * 1.4)), suona = G.suona, fase = (G.fase || 0) + m.ritardo * 0.5;
  m.botta *= Math.pow(0.02, G.dt);
  m.q[I.petto].multiply(_q.setFromAxisAngle(XA, m.botta * 0.06 + w * 0.04));
  m.fk(I.bacino);
  for (var j = 0; j < 2; j++) {
    var Pm = m.perc[j], l = j ? 's' : 'd';
    if (!Pm) { _a.fromArray(m.d.mano[j]).applyMatrix4(m.root); _f.set(0, 0, 1).transformDirection(m.root); _n.set(0, -1, 0); m.manoVerso(l, _f, _n, _q3); _w.copy(_a).addScaledVector(_f, -0.07); _c.set(j ? 0.6 : -0.6, 0.9, -0.3).applyMatrix4(m.root); m.ik2(I['ome_' + l], I['ava_' + l], I['man_' + l], _w, _c, _q3, 0.5); m.dita(l, [0.3, 0.3, 0.35, 0.4, 0.45], 0.2, 0.5); continue; }
    var R = ritmo(m.tipo, j, tipo, w), sub = fase * R.r + R.off, k = Math.floor(sub), q = sub - k, Sb = 1 / R.r, cs = Math.min(Sb, 1);
    var hN = suona && batte(m, j, k, R, tipo), hX = suona && batte(m, j, k + 1, R, tipo);
    var dopo = q * Sb, prima = (1 - q) * Sb;
    // la precarica (la bacchetta sale prima del colpo), l'impatto, il rimbalzo
    var su = hN ? liscio(cl(dopo / (0.32 * cs))) : 1, giu = hX ? Math.pow(cl(prima / (0.2 * cs)), 0.7) : 1;
    var attesa = cl(Math.min(dopo - 0.5, prima - 1) / 0.5);
    var h = suona ? R.A * Math.min(su, giu) * (1 - 0.6 * attesa) : 0.22 + 0.03 * Math.sin(t * 0.9 + m.ph);
    var a = suona ? bersaglio(m, j, k, tipo) : 0, b = hX ? bersaglio(m, j, k + 1, tipo) : a, e = hX ? liscio(cl((q - 0.25) / 0.5)) : 0;
    var Ca = Pm.colpi[a], Cb = Pm.colpi[b];
    _a.lerpVectors(Ca.p, Cb.p, e); _b.lerpVectors(Ca.d, Cb.d, e).normalize();
    // la punta della bacchetta va sul punto; la mano sta a L dalla punta, piu' indietro e su quando carica
    _p.copy(_a).addScaledVector(_b, -Pm.L - 0.18 * h).addScaledVector(YA, 0.26 * h).applyMatrix4(m.root);
    m.pd[j].copy(_b).addScaledVector(YA, 1.7 * h).normalize();
    _d.copy(m.pd[j]).transformDirection(m.root);   // la direzione della bacchetta
    _f.copy(_d).addScaledVector(YA, -0.2).normalize(); _n.set(0, -1, 0).addScaledVector(_f, 0.3).normalize();
    m.manoVerso(l, _f, _n, _q3);
    _w.copy(_p).addScaledVector(_f, -0.075).addScaledVector(_n, -0.015);
    _c.set(j ? 0.7 : -0.7, 0.9, -0.4).applyMatrix4(m.root);
    m.ik2(I['ome_' + l], I['ava_' + l], I['man_' + l], _w, _c, _q3, 0.5);
    m.dita(l, [0.55, 0.5, 0.65, 0.75, 0.8], 0, 0.8);
    orienta(_m2, _p, _d); mettiExtra(Pm.pz, _m2);
    if (hN && Pm.ultimo !== k && dopo < 0.1) {
      Pm.ultimo = k; m.botta = Math.max(m.botta, 0.5 + 0.5 * w);
      if (Ca.tag === 'gong_disco') { O.eco.gong = 1; O.eco.t = 0; } else if (Ca.tag) O.colpito[Ca.tag] = Math.max(O.colpito[Ca.tag] || 0, 0.6 + 0.4 * w);
    }
  }
}

/* ======================= IL PIANOFORTE E L'ARPA ======================= */
function tastiera(m, G, O) {
  var t = G.t, I = m.I, n = m.n, Isez = G.suona ? G.inv[m.sez] : 0, fase = G.fase || 0, wp = G.suona ? 0.3 + Isez : 0.08;
  m.fk(I.bacino);
  ['d', 's'].forEach(function (l, j) {
    var r = j ? 1 : 2, k = Math.floor(fase * r), q = fase * r - k;
    var dx = (h2(k, n + j * 7) - 0.5) * 0.3 * wp, scende = G.suona ? Math.exp(-q * 8) : 0;
    _a.fromArray(m.d.mano[j]); _a.x += dx + (j ? 0.04 : -0.04); _a.y += 0.035 * wp * (1 - scende) - 0.005; _a.applyMatrix4(m.root);
    _f.set(0, -0.35, 1).normalize().transformDirection(m.root); _n.set(0, -1, 0.2).normalize().transformDirection(m.root);
    m.manoVerso(l, _f, _n, _q3);
    _w.copy(_a).addScaledVector(_f, -0.07);
    _c.set(j ? 0.6 : -0.6, 0.6, -0.2).applyMatrix4(m.root);
    m.ik2(I['ome_' + l], I['ava_' + l], I['man_' + l], _w, _c, _q3, 0.5);
    var c = [0.35, 0.4, 0.4, 0.42, 0.45];
    for (var d = 0; d < 5; d++) { var on = G.suona && h2(k * 5 + d, n + j) < 0.45; c[d] = on ? 0.55 + 0.15 * scende : 0.32; }
    m.dita(l, c, 0.4, 0.3);
  });
  // la testa segue la mano destra
  m.inclina = 0.08 * Math.sin(fase * Math.PI * 0.25);
}
function arpa(m, G, O) {
  var t = G.t, I = m.I, n = m.n, Isez = G.suona ? G.inv[m.sez] : 0, fase = G.fase || 0, w2 = G.suona ? 0.25 + Isez : 0.12;
  m.fk(I.bacino);
  ['d', 's'].forEach(function (l, j) {
    var kk = Math.floor(fase * 2 + j * 0.5), qh = fase * 2 + j * 0.5 - kk, tira = G.suona ? Math.exp(-qh * 7) * (0.3 + Isez) : 0;
    _a.fromArray(m.d.mano[j]); _a.y += (h2(kk, n + j * 9) - 0.5) * 0.4 * w2; _a.z -= tira * 0.04; _a.applyMatrix4(m.root);
    _f.set(j ? -0.6 : 0.6, 0.2, 0.7).normalize().transformDirection(m.root); _n.set(j ? 1 : -1, 0, 0).transformDirection(m.root);
    m.manoVerso(l, _f, _n, _q3);
    _w.copy(_a).addScaledVector(_f, -0.08);
    _c.set(j ? 0.6 : -0.6, 0.5, -0.2).applyMatrix4(m.root);
    m.ik2(I['ome_' + l], I['ava_' + l], I['man_' + l], _w, _c, _q3, 0.5);
    var c = 0.3 + 0.5 * tira; m.dita(l, [0.3, c, c * 0.9, c * 0.8, 0.6], 0.3, 0.5);
  });
}
