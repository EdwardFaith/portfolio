/* =========================================================
   QUANDO IL SITO SI SPEGNE, SI SPEGNE ANCHE IL SUONO.
   Si chiude il telefono, si cambia scheda, si riduce la finestra:
   la radio, la pioggia, i giochi non devono continuare a suonare
   in tasca. Questo foglietto, caricato per primo nella pagina:
   · mette in pausa ogni <audio> e <video> che stava suonando;
   · sospende ogni AudioContext (i suoni fatti a mano dei giochi);
   · quando si torna, riprende solo quello che suonava prima.

     <script src="audio-spento.js"></script>   (nel <head>, prima di tutto)
   ========================================================= */
(function () {
  'use strict';
  if (window.__audioSpento) return;
  window.__audioSpento = true;

  /* tutti i contesti audio che la pagina crea, per poterli fermare */
  var contesti = [];
  ['AudioContext', 'webkitAudioContext'].forEach(function (nome) {
    var Orig = window[nome];
    if (!Orig || Orig.__spia) return;
    var Spia = function (opt) {
      var c = opt === undefined ? new Orig() : new Orig(opt);
      contesti.push(c);
      return c;
    };
    Spia.prototype = Orig.prototype;
    Spia.__spia = true;
    try { Object.setPrototypeOf(Spia, Orig); } catch (e) { }
    window[nome] = Spia;
  });

  var fermati = [], ctxFermati = [], spento = false;

  function spegni() {
    if (spento) return;
    spento = true;
    fermati = [];
    ctxFermati = [];
    var media = document.querySelectorAll('audio, video');
    for (var i = 0; i < media.length; i++) {
      var m = media[i];
      if (!m.paused && !m.ended) { fermati.push(m); try { m.pause(); } catch (e) { } }
    }
    /* anche gli <audio> creati con new Audio() e mai messi nella pagina */
    for (var j = 0; j < sciolti.length; j++) {
      var a = sciolti[j];
      if (a && !a.paused && !a.ended && fermati.indexOf(a) < 0) { fermati.push(a); try { a.pause(); } catch (e) { } }
    }
    for (var k = 0; k < contesti.length; k++) {
      var c = contesti[k];
      if (c.state === 'running') { ctxFermati.push(c); try { c.suspend(); } catch (e) { } }
    }
  }

  function riaccendi() {
    if (!spento) return;
    spento = false;
    for (var k = 0; k < ctxFermati.length; k++) { try { ctxFermati[k].resume(); } catch (e) { } }
    for (var i = 0; i < fermati.length; i++) {
      try { var p = fermati[i].play(); if (p && p.catch) p.catch(function () { }); } catch (e) { }
    }
    fermati = []; ctxFermati = [];
  }

  /* gli Audio() fuori dalla pagina: si tengono a mente quando partono */
  var sciolti = [];
  document.addEventListener('play', function (e) {
    var t = e.target;
    if (t && /^(AUDIO|VIDEO)$/.test(t.tagName) && sciolti.indexOf(t) < 0) sciolti.push(t);
    /* se qualcosa prova a suonare mentre il sito è spento, si ferma */
    if (spento && t && t.pause) { try { t.pause(); } catch (er) { } if (fermati.indexOf(t) < 0) fermati.push(t); }
  }, true);
  var playOrig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (sciolti.indexOf(this) < 0) sciolti.push(this);
    if (spento) { if (fermati.indexOf(this) < 0) fermati.push(this); return Promise.resolve(); }
    return playOrig.apply(this, arguments);
  };

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) spegni(); else riaccendi();
  });
  window.addEventListener('pagehide', spegni);
  window.addEventListener('pageshow', function (e) { if (e.persisted && !document.hidden) riaccendi(); });

  window.AudioSpento = { spegni: spegni, riaccendi: riaccendi, contesti: contesti, sciolti: sciolti };
})();
