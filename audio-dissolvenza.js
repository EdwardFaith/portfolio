/* =========================================================
   UNA MUSICA ALLA VOLTA, E SI DANNO IL CAMBIO SFUMANDO.
   Quando parte un audio (una canzone della fila, la radio in
   basso, un file audio del sito desktop) quello che stava suonando
   non si spegne di colpo: scende piano (fade out) e intanto il
   nuovo sale piano (fade in).

   Va caricato subito dopo audio-spento.js, solo nelle pagine che
   lo vogliono (sito.html, desktop/index.html):
     <script src="audio-spento.js"></script>
     <script src="audio-dissolvenza.js"></script>

   Come fa:
   · play() e l'evento «play» (anche quelli dei tasti nativi e di
     autoplay) fanno salire il volume da zero a quello di prima, e
     fanno scendere e poi fermare tutti gli altri che suonano;
   · chi, prima di far partire il nuovo, ferma gli altri con pause()
     (la fila del portfolio, la radio) viene ascoltato un attimo
     dopo: se nel frattempo parte un altro audio, quel pause diventa
     una sfumata; se no, è un pause normale, subito.
   Sui telefoni dove il volume non si può toccare (iPhone) il cambio
   resta netto, ma il resto funziona uguale.
   ========================================================= */
(function () {
  'use strict';
  if (window.__audioDissolvenza) return;
  window.__audioDissolvenza = true;

  var MS_ESCE = 900, MS_ENTRA = 900, PASSO = 30;
  var P = HTMLMediaElement.prototype, playOrig = P.play, pauseOrig = P.pause;
  var tutti = [], sospesi = [], noi = false;

  /* il volume «vero» di ogni lettore: quello che aveva prima che lo toccassimo noi */
  function stato(el) {
    if (!el.__diss) {
      el.__diss = { vol: el.volume, timer: 0, dir: 0 };
      el.addEventListener('volumechange', function () { if (!noi && !el.__diss.timer) el.__diss.vol = el.volume; });   // lo cambia chi ascolta
    }
    if (tutti.indexOf(el) < 0) tutti.push(el);
    return el.__diss;
  }
  function metti(el, v) { noi = true; try { el.volume = Math.max(0, Math.min(1, v)); } catch (e) { } noi = false; }
  function ferma(s) { if (s.timer) { clearInterval(s.timer); s.timer = 0; } s.dir = 0; }

  function sfuma(el, entra) {
    var s = stato(el), da = el.volume, a = entra ? s.vol : 0, ms = entra ? MS_ENTRA : MS_ESCE, t0 = Date.now();
    ferma(s); s.dir = entra ? 1 : -1;
    if (entra && da > s.vol) da = 0;
    s.timer = setInterval(function () {
      var p = Math.min(1, (Date.now() - t0) / ms);
      var k = entra ? Math.sin(p * Math.PI / 2) : Math.cos(p * Math.PI / 2);   // a potenza costante: non c'è il buco a metà
      metti(el, entra ? da + (a - da) * k : da * k);
      if (p < 1) return;
      ferma(s);
      if (!entra) { pauseOrig.call(el); metti(el, s.vol); }   // fermo, e pronto a ripartire al suo volume
    }, PASSO);
  }

  function suona(el) { return !el.paused && !el.ended && !el.muted && el.__diss && el.__diss.dir !== -1; }

  /* parte el: sale lui, scendono gli altri */
  function parte(el) {
    if (el.muted) return;
    var s = stato(el);
    if (s.dir === 1) return;
    if (s.dir === -1) ferma(s);                 // stava sfumando via e lo si richiama: torna su da dov'era
    else metti(el, 0);
    sfuma(el, true);
    var lista = tutti.concat(Array.prototype.slice.call(document.querySelectorAll('audio, video')));
    for (var i = 0; i < lista.length; i++) {
      var o = lista[i];
      if (o === el) continue;
      stato(o);
      if (sospesi.indexOf(o) >= 0) continue;   // ci pensa il giro dei pause, qui sotto
      if (suona(o)) sfuma(o, false);
    }
    // i pause chiesti un attimo prima per fare posto a questo: diventano sfumate
    var q = sospesi; sospesi = [];
    for (var j = 0; j < q.length; j++) if (q[j] !== el && !q[j].paused) sfuma(q[j], false);
  }

  P.play = function () {
    stato(this);
    var i = sospesi.indexOf(this); if (i >= 0) sospesi.splice(i, 1);   // pause() e subito play(): resta acceso
    var r = playOrig.apply(this, arguments);
    if (!document.hidden) parte(this);
    return r;
  };

  P.pause = function () {
    var el = this, s = stato(el);
    if (document.hidden || el.paused) { var era = s.timer; ferma(s); if (era) metti(el, s.vol); return pauseOrig.call(el); }   // pagina nascosta: subito
    if (s.dir === -1) return;                    // sta già sfumando via
    if (sospesi.indexOf(el) < 0) sospesi.push(el);
    // se entro questo stesso giro non parte nessun altro, è un pause normale
    Promise.resolve().then(function () {
      var i = sospesi.indexOf(el); if (i < 0) return;
      sospesi.splice(i, 1); ferma(s); pauseOrig.call(el); metti(el, s.vol);
    });
  };

  /* chi parte da solo: autoplay, il ▶ dei lettori nativi */
  document.addEventListener('play', function (e) {
    var t = e.target;
    if (!t || !/^(AUDIO|VIDEO)$/.test(t.tagName) || document.hidden) return;
    var s = stato(t);
    if (s.dir === 0 && !s.timer) parte(t);
  }, true);
  /* fermato a mano mentre saliva: niente più sfumata, e il volume torna il suo */
  document.addEventListener('pause', function (e) {
    var t = e.target; if (!t || !t.__diss) return;
    var s = t.__diss; if (s.dir === 1) { ferma(s); metti(t, s.vol); }
  }, true);

  window.AudioDissolvenza = { parte: parte, sfuma: sfuma };
})();
