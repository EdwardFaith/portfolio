/* =====================================================================================
   LA VOCE DELLA FACCIA: chi la muove.
   - Webcam (MediaPipe Face Landmarker, tutto nel browser, nessun fotogramma esce dalla macchina):
     52 blendshape ARKit + posa della testa, lisciati col filtro One-Euro; lo zero di ognuno da solo, lo sguardo dalle iridi.
   - Musica / voce registrata: l'audio (Web Audio) apre la bocca e sceglie il visema;
     se c'e' il testo (italiano) i visemi seguono le sillabe, l'audio da' solo quanto si apre.
   Ogni fotogramma: leggi() -> { pesi: {blendshape: 0..1}, visemi: {viseme_X: 0..1}, testa: {yaw, pitch, roll} | null }
   ===================================================================================== */

/* ---------------- il filtro One-Euro (Casiez 2012): poco ritardo quando ci si muove, poco tremolio da fermi ---------------- */
function OneEuro(minCut, beta, dCut) { this.minCut = minCut; this.beta = beta; this.dCut = dCut || 1; this.x = null; this.dx = 0; this.t = 0; }
OneEuro.prototype.alfa = function (cut, dt) { var r = 2 * Math.PI * cut * dt; return r / (r + 1); };
OneEuro.prototype.filtra = function (v, t) {
  if (this.x === null) { this.x = v; this.t = t; return v; }
  var dt = Math.max(1e-3, t - this.t); this.t = t;
  var dv = (v - this.x) / dt; this.dx += this.alfa(this.dCut, dt) * (dv - this.dx);
  var cut = this.minCut + this.beta * Math.abs(this.dx);
  this.x += this.alfa(cut, dt) * (v - this.x); return this.x;
};

/* ======================= WEBCAM =======================
   Cosa si fa a ogni fotogramma (tutto qui, nel browser):
   - lo ZERO di ognuno, da solo: per ogni blendshape un "fondo". Nel primo secondo e mezzo impara in fretta la faccia di chi
     ha appena acceso la webcam; poi si adatta piano (scende in 6 s, risale in 45 s: le espressioni passano, il riposo resta):
     la bocca un po' in giu' o le sopracciglia alte a riposo diventano lo zero senza premere niente; «calibra» rimette lo zero adesso.
   - lo SGUARDO dalle iridi (i landmark 468-477), non dai blendshape eyeLook (lenti e incerti): dove sta l'iride fra i due
     angoli dell'occhio; il centro e' la media lenta (guardare lo schermo = Charles guarda te).
   - il BATTITO piu' deciso (una curva: mezza chiusura = quasi chiuso), le GUANCE e la strizzata che vengono col sorriso
     (il modello le da' deboli), le sopracciglia piu' sensibili.
   - la TESTA: lo zero e' la media del primo secondo (non il primo fotogramma, che trema). */
// i landmark degli occhi: [angolo esterno, angolo interno, iride] (l'occhio destro di chi guarda la camera e' a sinistra nell'immagine)
var OCCHIO = { Right: [33, 133, 468], Left: [263, 362, 473] };
function smt(a, b, x) { var q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); }
export function Webcam(base) {   // base: la cartella di audio/ (dove sta lib/)
  this.base = new URL(base || './', document.baseURI).href; this.pronta = false; this.filtri = {}; this.fondo = {}; this.ultimo = null; this.specchio = false;
  this.sguardo0 = null; this.testa0 = null; this.nTesta = 0; this.tPrima = null; this.nFot = 0;
  // la bocca molto sensibile: anche un movimento piccolo apre e muove di piu'
  this.guadagno = { jawOpen: 2.2, mouthFunnel: 1.8, mouthPucker: 1.7, mouthClose: 1.4, mouthLowerDownLeft: 1.9, mouthLowerDownRight: 1.9, mouthUpperUpLeft: 1.7, mouthUpperUpRight: 1.7, mouthStretchLeft: 1.7, mouthStretchRight: 1.7, mouthRollLower: 1.5, mouthRollUpper: 1.5, mouthSmileLeft: 1.7, mouthSmileRight: 1.7, mouthFrownLeft: 1.5, mouthFrownRight: 1.5, mouthDimpleLeft: 1.5, mouthDimpleRight: 1.5,
    browInnerUp: 1.6, browOuterUpLeft: 1.6, browOuterUpRight: 1.6, browDownLeft: 1.7, browDownRight: 1.7, cheekSquintLeft: 1.6, cheekSquintRight: 1.6, cheekPuff: 1.4, noseSneerLeft: 1.5, noseSneerRight: 1.5, eyeWideLeft: 1.5, eyeWideRight: 1.5, eyeSquintLeft: 1.3, eyeSquintRight: 1.3 };
}
Webcam.prototype.accendi = async function () {
  var mp = await import(this.base + 'lib/mediapipe/vision_bundle.mjs');
  var fs = await mp.FilesetResolver.forVisionTasks(this.base + 'lib/mediapipe/wasm');
  var opz = function (delegate) { return { baseOptions: { modelAssetPath: this.base + 'lib/mediapipe/face_landmarker.task', delegate: delegate }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true }; }.bind(this);
  try { this.lm = await mp.FaceLandmarker.createFromOptions(fs, opz('GPU')); } catch (e) { this.lm = await mp.FaceLandmarker.createFromOptions(fs, opz('CPU')); }
  this.video = document.createElement('video'); this.video.playsInline = true; this.video.muted = true;
  this.flusso = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
  this.video.srcObject = this.flusso; await this.video.play();
  this.pronta = true; return this.video;
};
Webcam.prototype.spegni = function () { if (this.flusso) this.flusso.getTracks().forEach(function (t) { t.stop(); }); this.pronta = false; this.ultimo = null; };
// calibra: la faccia (e lo sguardo) di adesso diventano lo zero
Webcam.prototype.calibra = function () { if (this.grezzo) { this.fondo = Object.assign({}, this.grezzo); this.nFot = 45; if (this.sguardo) this.sguardo0 = this.sguardo.slice(); } };
Webcam.prototype.calibraTesta = function () { this.testa0 = null; this.nTesta = 0; };
// lo sguardo dalle iridi: [orizzontale, verticale] di ogni occhio, in larghezze dell'occhio dal centro fra gli angoli
Webcam.prototype.iridi = function (L) {
  if (!L || L.length < 478) return null;
  var o = {};
  for (var lato in OCCHIO) {
    var a = L[OCCHIO[lato][0]], b = L[OCCHIO[lato][1]], c = L[OCCHIO[lato][2]], dx = b.x - a.x, dy = b.y - a.y, w = Math.hypot(dx, dy) || 1e-6;
    var px = c.x - (a.x + b.x) / 2, py = c.y - (a.y + b.y) / 2;
    o[lato] = [(px * dx + py * dy) / (w * w), py / w];   // [verso l'angolo interno +, in giu' + (nell'immagine)]
  }
  return o;
};
Webcam.prototype.leggi = function (ora) {
  if (!this.pronta || this.video.readyState < 2) return this.ultimo;
  var t = (ora || performance.now()) / 1000, dt = this.tPrima === null ? 0 : Math.min(0.2, t - this.tPrima);
  if (this.video.currentTime === this.tVideo) return this.ultimo;   // nessun fotogramma nuovo
  this.tVideo = this.video.currentTime; this.tPrima = t;
  var r = this.lm.detectForVideo(this.video, ora || performance.now());
  if (!r.faceBlendshapes || !r.faceBlendshapes.length) { this.ultimo = null; return null; }
  var grezzo = {}, v = {}, pesi = {}, self = this, n;
  r.faceBlendshapes[0].categories.forEach(function (c) { if (c.categoryName !== '_neutral') grezzo[c.categoryName] = c.score; });
  this.grezzo = grezzo;
  // lo zero di ognuno: all'inizio impara in fretta, poi scende in fretta e risale piano
  var inizio = this.nFot++ < 45;
  for (n in grezzo) {
    var g0 = grezzo[n], f0 = this.fondo[n];
    f0 = f0 === undefined ? g0 : f0 + (g0 - f0) * Math.min(1, dt / (inizio ? 0.3 : g0 < f0 ? 6 : 45)); this.fondo[n] = f0;
    // la zona morta: il tremolio intorno allo zero non muove la faccia (la bocca trema di piu')
    var dz = /^mouth(Stretch|Frown|Left|Right|Press|Roll|Shrug)/.test(n) ? 0.08 : 0.04;
    v[n] = Math.max(0, Math.min(1, (g0 - f0 - dz) / Math.max(0.25, 1 - f0 - dz) * (this.guadagno[n] || 1)));
  }
  // il battito: una curva (gli occhi socchiusi restano aperti, mezza chiusura e' gia' quasi chiuso), e anche dalle palpebre stesse:
  // quanto si e' chiusa la fessura rispetto all'occhio aperto di questa persona (l'apertura si impara: sale in fretta, scende piano)
  var LM = r.faceLandmarks && r.faceLandmarks[0], FESSURA = { Right: [159, 145, 33, 133], Left: [386, 374, 263, 362] };
  this.aperto = this.aperto || {};
  ['Left', 'Right'].forEach(function (L) {
    var b = smt(0.1, 0.5, v['eyeBlink' + L] || 0);
    if (LM && LM.length > 400) {
      var q = FESSURA[L], d = function (a, c) { return Math.hypot(LM[a].x - LM[c].x, LM[a].y - LM[c].y); }, ear = d(q[0], q[1]) / (d(q[2], q[3]) || 1e-6), ap = self.aperto[L];
      ap = ap === undefined ? ear : ap + (ear - ap) * Math.min(1, dt / (ear > ap ? 0.5 : 30)); self.aperto[L] = ap;
      b = Math.max(b, smt(0.4, 0.75, 1 - ear / Math.max(ap, 1e-6)));
    }
    v['eyeBlink' + L] = b;
  });
  // lo sguardo dalle iridi: il centro e' la media lenta (circa 20 s)
  var ir = this.iridi(r.faceLandmarks && r.faceLandmarks[0]);
  if (ir) {
    var s = [ir.Right[0], ir.Right[1], ir.Left[0], ir.Left[1]]; this.sguardo = s;
    if (!this.sguardo0) this.sguardo0 = s.slice(); else for (var k = 0; k < 4; k++) this.sguardo0[k] += (s[k] - this.sguardo0[k]) * Math.min(1, dt / (inizio ? 0.3 : 20));
    ['Right', 'Left'].forEach(function (L, j) {
      var bl = v['eyeBlink' + L] || 0, h = (s[j * 2] - self.sguardo0[j * 2]) * 4.5, q = (s[j * 2 + 1] - self.sguardo0[j * 2 + 1]) * 9 * (1 - bl);   // a occhio chiuso l'iride non si vede: niente su e giu'
      v['eyeLookIn' + L] = Math.max(0, Math.min(1, h)); v['eyeLookOut' + L] = Math.max(0, Math.min(1, -h));
      v['eyeLookDown' + L] = Math.max(0, Math.min(1, q)); v['eyeLookUp' + L] = Math.max(0, Math.min(1, -q));
    });
  }
  // il sorriso porta su le guance e strizza un poco gli occhi (il modello le da' deboli)
  ['Left', 'Right'].forEach(function (L) {
    var sm0 = v['mouthSmile' + L] || 0;
    v['cheekSquint' + L] = Math.max(v['cheekSquint' + L] || 0, sm0 * 0.75);
    v['eyeSquint' + L] = Math.max(v['eyeSquint' + L] || 0, sm0 * 0.35);
  });
  for (n in v) {
    var nome = self.specchio ? n.replace(/Left|Right/, function (m) { return m === 'Left' ? 'Right' : 'Left'; }) : n;
    if (!self.filtri[nome]) self.filtri[nome] = /^eyeBlink/.test(nome) ? new OneEuro(4, 12) : /^eyeLook/.test(nome) ? new OneEuro(2.2, 10) : new OneEuro(1.6, 8);
    pesi[nome] = self.filtri[nome].filtra(v[n], t);
  }
  var testa = null;
  if (r.facialTransformationMatrixes && r.facialTransformationMatrixes.length) {
    var m = r.facialTransformationMatrixes[0].data;   // colonne: m[0..3] = x, m[4..7] = y, m[8..11] = z
    var yaw = Math.atan2(m[8], m[10]), pitch = Math.asin(Math.max(-1, Math.min(1, -m[9]))), roll = Math.atan2(m[1], m[5]);
    if (!this.fT) this.fT = [new OneEuro(1, 2), new OneEuro(1, 2), new OneEuro(1, 2)];
    testa = { yaw: this.fT[0].filtra(this.specchio ? -yaw : yaw, t), pitch: this.fT[1].filtra(pitch, t), roll: this.fT[2].filtra(this.specchio ? -roll : roll, t) };
    // lo zero della testa: la media del primo secondo (circa 30 fotogrammi), poi resta
    if (this.nTesta < 30) { var w0 = 1 / (this.nTesta + 1); this.testa0 = this.testa0 || { yaw: 0, pitch: 0, roll: 0 }; ['yaw', 'pitch', 'roll'].forEach(function (a) { self.testa0[a] += (testa[a] - self.testa0[a]) * w0; }); this.nTesta++; }
    testa = { yaw: testa.yaw - this.testa0.yaw, pitch: testa.pitch - this.testa0.pitch, roll: testa.roll - this.testa0.roll };
  }
  this.ultimo = { pesi: pesi, visemi: {}, testa: testa }; return this.ultimo;
};

/* ======================= MUSICA / VOCE REGISTRATA ======================= */
// le lettere dell'italiano -> visemi (Oculus): vocali, labiali, labiodentali, sibilanti...
var LETTERE = { a: 'aa', e: 'E', i: 'I', o: 'O', u: 'U', m: 'PP', b: 'PP', p: 'PP', f: 'FF', v: 'FF', s: 'SS', z: 'SS', t: 'DD', d: 'DD',
  c: 'kk', g: 'kk', k: 'kk', q: 'kk', l: 'nn', n: 'nn', r: 'RR', h: null, j: 'I', y: 'I', w: 'U', x: 'kk' };
// il testo diventa una fila di sillabe; ogni sillaba e' una fila di visemi, la vocale pesa di piu'
export function sillabe(testo) {
  var t = (testo || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z\s]/g, ' ');
  var out = [];
  t.split(/\s+/).filter(Boolean).forEach(function (par) {
    var cur = [];
    for (var i = 0; i < par.length; i++) {
      var ch = par[i], nx = par[i + 1];
      if ((ch === 'c' || ch === 'g') && (nx === 'i' || nx === 'e')) { cur.push(['CH', 0.6]); continue; }   // ci, ce, gi, ge
      if (ch === 'g' && nx === 'n') { cur.push(['nn', 0.6]); i++; continue; }
      if (ch === 's' && nx === 'c' && (par[i + 2] === 'i' || par[i + 2] === 'e')) { cur.push(['CH', 0.7]); i++; continue; }
      var v = LETTERE[ch]; if (!v) continue;
      var voc = 'aeiou'.indexOf(ch) >= 0; cur.push([v, voc ? 1.6 : 0.6]);
      if (voc && !('aeiou'.indexOf(nx) >= 0)) { out.push(cur); cur = []; }
    }
    if (cur.length) out.push(cur);
    out.push([['sil', 0.5]]);   // fra le parole la bocca si riposa un attimo
  });
  return out;
}

export function Musica() { this.ctx = null; this.testo = null; this.f = { ap: new OneEuro(4, 10), lo: 0, mi: 0, hi: 0 }; }
// sorgente: un <audio>/<video> (la canzone) oppure 'microfono'
Musica.prototype.collega = async function (sorgente) {
  this.ctx = this.ctx || new AudioContext(); if (this.ctx.state === 'suspended') await this.ctx.resume();
  if (this.src) try { this.src.disconnect(); } catch (e) {}
  if (sorgente === 'microfono') { this.flusso = await navigator.mediaDevices.getUserMedia({ audio: true }); this.src = this.ctx.createMediaStreamSource(this.flusso); this.el = null; }
  else { this.el = sorgente; this.src = this.el._sorgente || (this.el._sorgente = this.ctx.createMediaElementSource(this.el)); }
  this.an = this.ctx.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = 0.5;
  this.src.connect(this.an); if (this.el) this.an.connect(this.ctx.destination);
  this.fd = new Float32Array(this.an.frequencyBinCount); this.td = new Float32Array(this.an.fftSize);
};
Musica.prototype.metti_testo = function (testo) { this.sil = sillabe(testo); };
Musica.prototype.leggi = function (ora) {
  if (!this.an) return null;
  var t = (ora || performance.now()) / 1000;
  this.an.getFloatTimeDomainData(this.td); this.an.getFloatFrequencyData(this.fd);
  var rms = 0; for (var i = 0; i < this.td.length; i++) rms += this.td[i] * this.td[i]; rms = Math.sqrt(rms / this.td.length);
  var hz = this.ctx.sampleRate / this.an.fftSize, banda = function (a, b, fd) { var s = 0, n = 0; for (var k = Math.floor(a / hz); k < Math.min(fd.length, b / hz); k++) { s += Math.pow(10, fd[k] / 10); n++; } return s / Math.max(1, n); };
  var lo = banda(150, 900, this.fd), mi = banda(900, 2600, this.fd), hi = banda(3500, 9000, this.fd), tot = lo + mi + hi + 1e-12;
  var ap = this.f.ap.filtra(Math.max(0, Math.min(1, (rms - 0.006) * 14)), t);
  var vis = {};
  if (this.sil && this.el && this.el.duration) {   // col testo: la sillaba giusta per il punto della canzone
    var pos = this.el.currentTime / this.el.duration, tot2 = 0; this.sil.forEach(function (s) { s.forEach(function (v) { tot2 += v[1]; }); });
    var acc = 0, cerca = pos * tot2, vv = 'sil';
    outer: for (var a = 0; a < this.sil.length; a++) for (var b = 0; b < this.sil[a].length; b++) { acc += this.sil[a][b][1]; if (acc >= cerca) { vv = this.sil[a][b][0]; break outer; } }
    if (vv !== 'sil') vis['viseme_' + vv] = Math.min(1, 0.45 + ap * 1.4);
  } else {   // senza testo: l'audio sceglie la forma (piu' acuti = sibilanti, piu' medi = E/I, piu' bassi = O/U)
    if (ap > 0.02) {
      var rh = hi / tot, rm = mi / tot;
      var v = rh > 0.42 ? 'SS' : rm > 0.5 ? 'E' : rm > 0.35 ? 'aa' : rm > 0.2 ? 'O' : 'U';
      if (v === 'E' && rh > 0.25) v = 'I';
      vis['viseme_' + v] = Math.min(1, 0.35 + ap * 1.6);
    }
  }
  return { pesi: { jawOpen: Math.min(1, ap * 0.7) }, visemi: vis, testa: { yaw: 0, pitch: -ap * 0.04, roll: 0 } };
};
Musica.prototype.spegni = function () { if (this.flusso) this.flusso.getTracks().forEach(function (t) { t.stop(); }); if (this.src) try { this.src.disconnect(); } catch (e) {} this.an = null; };
