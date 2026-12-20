/* =====================================================================================
   LA FACCIA AL POSTO DELLA BOCCA: Charles, la faccia 3D, prende il posto della bocca 2D
   di Radio KaOsS sullo schermo (la sala, gli effetti, il secondo schermo, la registrazione: tutto come la bocca).
   La muove solo la webcam (window.MorphFaccia, accesa col tasto ◉ webcam); senza webcam respira e sbatte le ciglia.
   Si carica solo quando si sceglie la faccia. Nessun fotogramma esce dalla macchina.
   ===================================================================================== */
import { crea, animaScansione, Palco, NOMI, stileGiusto } from './faccia.js?v=13';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

var base = new URL('./', import.meta.url).href;   // .../audio/faccia/
export var CACHE = 'faccia-3d-v4';
function prendi(nome) {   // prima dal Cache Storage (se scaricata dalle impostazioni), se no dalla rete
  var u = new URL('modelli/' + nome, base).href;
  return caches.open(CACHE).then(function (c) { return c.match(u); }).catch(function () { return null; }).then(function (r) { return r || fetch(u); });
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
  this.chi = ''; this.t = 0; this.dt = 0; this.ultimo = performance.now();
  this.tutti = {}; var self = this; NOMI.forEach(function (n) { self.tutti[n] = 0; });
}
Diretta.prototype.vhs = function (on) { this.palco.filtro(!!on, on === 'c'); };   // on: false, true (bianco e nero col rosso) o 'c' (a colori)
Diretta.prototype.metti = async function (nome) {
  nome = stileGiusto(nome);
  if (nome === this.stile && this.f) return;
  this.stile = nome; var mio = this.caricando = nome;
  var v = await vera(nome);
  if (this.caricando !== mio) return;   // nel frattempo ne hai scelta un'altra
  var f = crea(nome); animaScansione(f, v.dati, v.scena, v.bin);
  this.palco.metti(f); this.f = f;
};
// i pesi di questo fotogramma: info = { Fx } dal montatore
Diretta.prototype.aggiorna = function (info) {
  var f = this.f, T = this.tutti, t = this.t, n;
  for (n in T) T[n] = 0;
  var m = window.MorphFaccia, cam = m && performance.now() - m.t < 400 ? m : null, r = null;
  if (!cam) {   // la vita: ciglia e sguardo
    var k = Math.floor(t / 3.1), tb = t - k * 3.1 - hh(k) * 1.8, bl = tb > 0 && tb < 0.16 ? Math.sin(tb / 0.16 * Math.PI) : 0;
    T.eyeBlinkLeft = T.eyeBlinkRight = bl;
    var ks = Math.floor(t / 1.7), sx = (hh(ks + 9) - 0.5) * 0.5, sy = (hh(ks + 3) - 0.5) * 0.3;
    if (sx > 0) { T.eyeLookOutLeft = sx; T.eyeLookInRight = sx; } else { T.eyeLookInLeft = -sx; T.eyeLookOutRight = -sx; }
    if (sy > 0) { T.eyeLookUpLeft = sy; T.eyeLookUpRight = sy; } else { T.eyeLookDownLeft = -sy; T.eyeLookDownRight = -sy; }
  }
  // la muove solo la webcam; senza webcam respira e sbatte le ciglia
  if (cam) { r = { pesi: cam.pesi || {}, visemi: cam.visemi || {}, testa: cam.testa }; this.chi = 'webcam'; } else this.chi = '';
  if (r) for (n in r.pesi) T[n] = r.pesi[n];
  var vis = Object.assign({}, T);
  for (var kk in f.indice) if (kk.indexOf('viseme_') === 0 || kk.indexOf('x_') === 0) vis[kk] = r && r.visemi && r.visemi[kk] || 0;
  f.metti(vis); this.palco.mani(cam && cam.mani);
  var rr = cam ? 0 : 1, th = r && r.testa || { yaw: 0, pitch: 0, roll: 0 };
  f.gira(0.03 * Math.sin(t * 0.7) * rr - th.pitch, 0.05 * Math.sin(t * 0.43) * rr + th.yaw, 0.02 * Math.sin(t * 0.31) * rr + th.roll, this.dt);
};
// il fotogramma della faccia, grande come il quadro: il montatore lo usa al posto della bocca 2D (stessi effetti, stesso schermo della sala)
Diretta.prototype.fotogramma = function (W, H, info) {
  if (!this.f) return null;
  var a = performance.now(); this.dt = Math.min(0.05, (a - this.ultimo) / 1000); this.t += this.dt; this.ultimo = a;
  var kq = Math.min(1, 960 / Math.max(W, H)); W = Math.round(W * kq); H = Math.round(H * kq);   // si disegna al massimo a 960: il montatore la allarga (e col VHS non si vede), e resta fluida
  if (this.tela.width !== W || this.tela.height !== H) { this.tela.width = W; this.tela.height = H; this.palco.misura(W, H); }
  var cm = this.palco.cam, d = W < H ? 0.95 : W === H ? 0.75 : 0.62;
  cm.position.set(0, -0.015, d); cm.lookAt(0, -0.015, 0);
  this.aggiorna(info);
  this.palco.disegna(this.t);
  // l'effetto codice su Charles (effetto-codice.js); se la sala e' in vista e anche lei e' a codice, lo fa la sala (una volta sola)
  var EC = window.EffettoCodice;
  if (EC && EC.su('charles') && !(EC.su('orchestra') && performance.now() - (window.SALA_IN_VISTA || 0) < 300)) return EC.applica(this.tela, this.tela.width, this.tela.height, 'charles');
  return this.tela;
};
