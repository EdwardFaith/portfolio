/* =====================================================================================
   LA VOCE DELLA FACCIA: chi la muove.
   - Webcam (MediaPipe Face Landmarker, tutto nel browser, nessun fotogramma esce dalla macchina):
     52 blendshape ARKit + posa della testa, lisciati col filtro One-Euro, con la calibrazione della faccia neutra.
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

/* ======================= WEBCAM ======================= */
export function Webcam(base) {   // base: la cartella di audio/ (dove sta lib/)
  this.base = new URL(base || './', document.baseURI).href; this.pronta = false; this.filtri = {}; this.neutro = null; this.ultimo = null; this.specchio = false;
  // la bocca molto sensibile: anche un movimento piccolo apre e muove di piu'
  this.guadagno = { jawOpen: 2.2, mouthFunnel: 1.8, mouthPucker: 1.7, mouthClose: 1.4, mouthLowerDownLeft: 1.9, mouthLowerDownRight: 1.9, mouthUpperUpLeft: 1.7, mouthUpperUpRight: 1.7, mouthStretchLeft: 1.7, mouthStretchRight: 1.7, mouthRollLower: 1.5, mouthRollUpper: 1.5, mouthSmileLeft: 1.6, mouthSmileRight: 1.6, mouthFrownLeft: 1.5, mouthFrownRight: 1.5, eyeBlinkLeft: 1.15, eyeBlinkRight: 1.15, browInnerUp: 1.3 };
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
// calibra: la faccia che si ha adesso diventa lo zero (chi ha la bocca un po' aperta o le sopracciglia alte a riposo)
Webcam.prototype.calibra = function () { if (this.grezzo) this.neutro = Object.assign({}, this.grezzo); };
Webcam.prototype.leggi = function (ora) {
  if (!this.pronta || this.video.readyState < 2) return this.ultimo;
  var t = (ora || performance.now()) / 1000;
  if (this.video.currentTime === this.tVideo) return this.ultimo;   // nessun fotogramma nuovo
  this.tVideo = this.video.currentTime;
  var r = this.lm.detectForVideo(this.video, ora || performance.now());
  if (!r.faceBlendshapes || !r.faceBlendshapes.length) { this.ultimo = null; return null; }
  var grezzo = {}, pesi = {}, self = this;
  r.faceBlendshapes[0].categories.forEach(function (c) { if (c.categoryName !== '_neutral') grezzo[c.categoryName] = c.score; });
  this.grezzo = grezzo;
  Object.keys(grezzo).forEach(function (n) {
    var v = grezzo[n], b = self.neutro ? self.neutro[n] || 0 : 0;
    v = Math.max(0, Math.min(1, (v - b) / Math.max(0.2, 1 - b) * (self.guadagno[n] || 1)));
    var nome = self.specchio ? n.replace(/Left|Right/, function (m) { return m === 'Left' ? 'Right' : 'Left'; }) : n;
    if (!self.filtri[nome]) self.filtri[nome] = new OneEuro(/^eyeBlink/.test(nome) ? 3 : 1.6, 8);
    pesi[nome] = self.filtri[nome].filtra(v, t);
  });
  var testa = null;
  if (r.facialTransformationMatrixes && r.facialTransformationMatrixes.length) {
    var m = r.facialTransformationMatrixes[0].data;   // colonne: m[0..3] = x, m[4..7] = y, m[8..11] = z
    var yaw = -Math.atan2(m[8], m[10]), pitch = -Math.asin(Math.max(-1, Math.min(1, -m[9]))), roll = Math.atan2(m[1], m[5]);   // su e giu', destra e sinistra: invertiti rispetto alla faccia
    if (!this.fT) this.fT = [new OneEuro(1, 2), new OneEuro(1, 2), new OneEuro(1, 2)];
    testa = { yaw: this.fT[0].filtra(this.specchio ? -yaw : yaw, t), pitch: this.fT[1].filtra(pitch, t), roll: this.fT[2].filtra(this.specchio ? -roll : roll, t) };
    if (this.neutroT === undefined || this.neutroCal) { this.neutroT = { yaw: testa.yaw, pitch: testa.pitch, roll: testa.roll }; this.neutroCal = false; }
    testa = { yaw: testa.yaw - this.neutroT.yaw, pitch: testa.pitch - this.neutroT.pitch, roll: testa.roll - this.neutroT.roll };
  }
  this.ultimo = { pesi: pesi, visemi: {}, testa: testa }; return this.ultimo;
};
Webcam.prototype.calibraTesta = function () { this.neutroCal = true; };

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
