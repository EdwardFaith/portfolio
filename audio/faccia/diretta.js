/* =====================================================================================
   LA FACCIA IN DIRETTA nel montatore: la faccia 3D (il bimbo clown, Madama Morte) disegnata
   sopra l'uscita, a tutto schermo o in un riquadro. Va anche sul secondo schermo e nella registrazione.
   Chi la muove: la canzone (la voce separata dall'ascolto), la webcam (window.MorphFaccia),
   il microfono (canti tu), o niente (solo la vita: respiro, ciglia, sguardo).
   Si carica solo quando si sceglie una faccia. Nessun fotogramma esce dalla macchina.
   ===================================================================================== */
import { crea, animaScansione, Palco, NOMI } from './faccia.js';
import { Musica } from './voce.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

var base = new URL('./', import.meta.url).href;   // .../audio/faccia/
function prendi(nome) {   // prima dal Cache Storage (se scaricata dalle impostazioni), se no dalla rete
  var u = new URL('modelli/' + nome, base).href;
  return caches.open('faccia-3d-v1').then(function (c) { return c.match(u); }).catch(function () { return null; }).then(function (r) { return r || fetch(u); });
}
var VERE = {};
async function vera(nome) {
  if (!VERE[nome]) VERE[nome] = (async function () {
    var d = await (await prendi(nome + '_viso.json')).json(), b = atob(d.pos), u8 = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
    var res = await Promise.all([prendi(nome + '_scan.glb').then(function (r) { return r.arrayBuffer(); }).then(function (ab) { return new GLTFLoader().parseAsync(ab, ''); }),
      prendi(nome + '_forme.bin').then(function (r) { return r.arrayBuffer(); })]);
    return { dati: { pos: new Float32Array(u8.buffer), occhi: d.occhi, kOcchi: d.kOcchi, kO: d.kO, palpebre: d.palpebre, forme: d.forme, q: d.q }, scena: res[0].scene, bin: res[1] };
  })();
  return VERE[nome];
}
function hh(a) { var v = Math.sin(a * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }

export function Diretta() {
  this.tela = document.createElement('canvas'); this.tela.width = 1280; this.tela.height = 720;
  this.palco = new Palco(1280, 720, this.tela);
  this.f = null; this.stile = null; this.caricando = null;
  this.dove = 'pieno'; this.guida = 'musica'; this.mus = null; this.t = 0; this.ultimo = performance.now();
  this.tutti = {}; var self = this; NOMI.forEach(function (n) { self.tutti[n] = 0; });
  this.ap = 0; this.vis = 'aa'; this.visT = 0;
}
Diretta.prototype.vhs = function (on) { this.palco.filtro(!!on); };
Diretta.prototype.metti = async function (nome) {
  if (nome === this.stile && this.f) return;
  this.stile = nome; var mio = this.caricando = nome;
  var v = await vera(nome);
  if (this.caricando !== mio) return;   // nel frattempo ne hai scelta un'altra
  var f = crea(nome); animaScansione(f, v.dati, v.scena, v.bin);
  this.palco.metti(f); this.f = f;
};
Diretta.prototype.muovi = async function (guida) {
  this.guida = guida;
  if (guida === 'microfono') { if (!this.mus) { this.mus = new Musica(); await this.mus.collega('microfono'); } }
  else if (this.mus) { this.mus.spegni(); this.mus = null; }
};
// i pesi di questo fotogramma: info = { Fx } dal montatore
Diretta.prototype.aggiorna = function (info) {
  var f = this.f, T = this.tutti, t = this.t, n;
  for (n in T) T[n] = 0;
  var m = window.MorphFaccia, cam = this.guida === 'webcam' && m && performance.now() - m.t < 400 ? m : null, r = null;
  if (!cam) {   // la vita: ciglia e sguardo
    var k = Math.floor(t / 3.1), tb = t - k * 3.1 - hh(k) * 1.8, bl = tb > 0 && tb < 0.16 ? Math.sin(tb / 0.16 * Math.PI) : 0;
    T.eyeBlinkLeft = T.eyeBlinkRight = bl;
    var ks = Math.floor(t / 1.7), sx = (hh(ks + 9) - 0.5) * 0.5, sy = (hh(ks + 3) - 0.5) * 0.3;
    if (sx > 0) { T.eyeLookOutLeft = sx; T.eyeLookInRight = sx; } else { T.eyeLookInLeft = -sx; T.eyeLookOutRight = -sx; }
    if (sy > 0) { T.eyeLookUpLeft = sy; T.eyeLookUpRight = sy; } else { T.eyeLookDownLeft = -sy; T.eyeLookDownRight = -sy; }
  }
  if (cam) r = { pesi: cam.pesi || {}, visemi: cam.visemi || {}, testa: cam.testa };
  else if (this.guida === 'microfono' && this.mus) r = this.mus.leggi(performance.now());
  else if (this.guida === 'musica' && info && info.Fx && info.suona) {
    // la canzone: la voce separata apre la bocca; la vocale cambia a tempo (una sillaba ogni ~0.16 s)
    var Fx = info.Fx, voce = Math.max(Fx.voce || 0, (Fx.nota || 0) * 0.6);
    this.ap += (Math.max(0, Math.min(1, (voce - 0.05) * 2.4)) - this.ap) * 0.5;
    if (t - this.visT > 0.12 + hh(Math.floor(t * 7)) * 0.1) { this.visT = t; var V = ['aa', 'O', 'E', 'I', 'U', 'aa', 'E', 'O', 'nn', 'PP']; this.vis = V[Math.floor(hh(t * 13.7) * V.length)]; }
    var vv = {}; if (this.ap > 0.03) vv['viseme_' + this.vis] = Math.min(1, 0.35 + this.ap * 1.5);
    r = { pesi: { jawOpen: Math.min(1, this.ap * 0.7), browInnerUp: (Fx.tens || 0) * 0.3 }, visemi: vv, testa: { yaw: 0, pitch: -(Fx.cassa || 0) * 0.03, roll: 0 } };
  }
  if (r) for (n in r.pesi) T[n] = cam ? r.pesi[n] : Math.max(T[n] || 0, r.pesi[n]);
  var vis = Object.assign({}, T);
  for (var kk in f.indice) if (kk.indexOf('viseme_') === 0 || kk.indexOf('x_') === 0) vis[kk] = r && r.visemi && r.visemi[kk] || 0;
  f.metti(vis);
  var rr = cam ? 0 : 1, th = r && r.testa || { yaw: 0, pitch: 0, roll: 0 };
  f.perno.rotation.set(0.03 * Math.sin(t * 0.7) * rr - th.pitch, 0.05 * Math.sin(t * 0.43) * rr + th.yaw, 0.02 * Math.sin(t * 0.31) * rr + th.roll);
};
// disegna sopra il quadro del montatore (o: il contesto 2d dell'uscita)
Diretta.prototype.disegna = function (o, W, H, info) {
  if (!this.f) return;
  var a = performance.now(); this.t += Math.min(0.05, (a - this.ultimo) / 1000); this.ultimo = a;
  var pieno = this.dove === 'pieno';
  var w = pieno ? W : Math.round(Math.min(W, H) * 0.42 * 16 / 12), h = pieno ? H : Math.round(Math.min(W, H) * 0.42);
  if (this.tela.width !== w || this.tela.height !== h) { this.tela.width = w; this.tela.height = h; this.palco.misura(w, h); }
  var cm = this.palco.cam, d = pieno ? (W < H ? 0.95 : 0.62) : 0.6;
  cm.position.set(0, -0.015, d); cm.lookAt(0, -0.015, 0);
  this.aggiorna(info);
  this.palco.disegna(this.t);
  o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.filter = 'none';
  if (pieno) o.drawImage(this.tela, 0, 0, W, H);
  else {
    var m = Math.round(H * 0.035), x = W - w - m, y = H - h - m;
    o.fillStyle = '#000'; o.fillRect(x - 3, y - 3, w + 6, h + 6);
    o.drawImage(this.tela, x, y, w, h);
    o.strokeStyle = '#c4211c'; o.lineWidth = 2; o.strokeRect(x - 2, y - 2, w + 4, h + 4);
  }
  o.restore();
};
