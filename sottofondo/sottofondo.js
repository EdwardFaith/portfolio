/* =========================================================
   LA MUSICA DI SOTTOFONDO — «Grubbed Host».
   Come la musica di un videogioco: bassa, in giro, sempre lì.
   · in liminal.exe parte dopo il video di presentazione, quando
     arriva «Come vuoi entrare?» (la chiama avvio.js);
   · nel sito classico (sito.html) e nel sito desktop parte da sola.
   Quando suona qualcos'altro (una canzone, la radio, un video di
   YouTube, un file audio del desktop) scende piano e si ferma
   (fade out); quando torna il silenzio riparte piano (fade in) da
   dove era. Passando da una pagina all'altra riprende dal punto in
   cui era arrivata. Se il browser non la lascia partire da sola,
   parte al primo tocco, clic o tasto.

     <script src="sottofondo/sottofondo.js" data-attesa></script>
       (data-attesa: non parte da sola, aspetta Sottofondo.avvia();
        Sottofondo.sblocca() dentro un clic le da' il permesso prima)

   Va dopo audio-spento.js, che la ferma col resto quando la pagina
   si nasconde.
   ========================================================= */
(function () {
  'use strict';
  if (window.Sottofondo) return;

  var VOL = 0.16;                 // bassa: e' un sottofondo
  var MS_SU = 2500, MS_GIU = 1000, SILENZIO = 1500;
  var CHIAVE = 'sottofondo/punto';

  var cs = document.currentScript;
  var attesa = !!(cs && cs.hasAttribute('data-attesa'));
  /* data-silenzio: questa pagina vuole il silenzio (il sito desktop). Se e' aperta dentro liminal.exe la musica di
     fuori sfuma e si ferma finche' la pagina resta aperta, poi riparte dal punto in cui era; da sola non parte. */
  var silenzio = !!(cs && cs.hasAttribute('data-silenzio'));
  if (silenzio) attesa = true;
  var src = (cs && cs.src || '').replace(/sottofondo\.js.*$/, '') + 'grubbed-host.mp3?v=2';

  var el = null, ctx = null, guad = null;
  /* la scelta «suono: no» (liminal.exe, il menu del sito) vale ovunque: si parte gia' muti */
  var mutoSalvato = false; try { mutoSalvato = localStorage.getItem('liminal/suono') === '0'; } catch (e) { }
  var vuole = false, muto = mutoSalvato, bloccato = false, direzione = 0, livello = 0, timer = 0, ultimoRumore = 0;
  var altri = [];                 // gli audio fuori dalla pagina (new Audio(), come la radio)

  /* I VIDEO DI YOUTUBE: dall'iframe non si sente niente, ma con enablejsapi=1 il lettore dice
     se sta andando, in pausa o finito (postMessage). Cosi' la musica si fa da parte mentre il
     video va, e torna quando lo fermi o finisce. Su ogni iframe resta __yt: -1 non partito,
     0 finito, 1 va, 2 pausa, 3 carica, 5 pronto (undefined: non risponde). */
  var poiYT = null;   // chi avvisare quando un video cambia stato
  addEventListener('message', function (e) {
    if (!/^https:\/\/(www\.)?youtube(-nocookie)?\.com$/.test(e.origin || '')) return;
    var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (er) { return; } }
    if (!d || !d.event) return;
    var st;
    if (d.event === 'onStateChange') st = d.info;
    else if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') st = d.info.playerState;
    else if (d.event === 'initialDelivery' && d.info && typeof d.info.playerState === 'number') st = d.info.playerState;
    if (typeof st !== 'number') return;
    var fr = document.querySelectorAll('iframe');
    for (var i = 0; i < fr.length; i++) if (fr[i].contentWindow === e.source) { if (fr[i].__yt !== st) { fr[i].__yt = st; if (poiYT) setTimeout(poiYT, 0); } }
  });
  // si chiede ai lettori di raccontare (una volta che rispondono, raccontano da soli)
  setInterval(function () {
    var fr = document.querySelectorAll('iframe[src*="enablejsapi=1"]');
    for (var i = 0; i < fr.length; i++) {
      if (fr[i].__ytOk > 3) continue;
      fr[i].__ytOk = (fr[i].__ytOk || 0) + (fr[i].__yt !== undefined ? 1 : 0);
      try { fr[i].contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'sottofondo', channel: 'widget' }), '*'); } catch (e) { }
    }
  }, 700);

  /* dentro un'altra pagina che ha gia' la musica (liminal.exe che apre il sito classico o il desktop
     senza cambiare pagina, il sito classico che mostra il desktop in una finestra): qui la musica non
     si crea, continua quella di fuori. Questa pagina dice solo a chi suona se qui c'e' altro audio. */
  var padrone = null;
  try { var T = window.top; if (T !== window && T.Sottofondo && T.Sottofondo.padrone) padrone = T.Sottofondo; } catch (e) { }
  if (padrone) {
    var avvisa = function () { setTimeout(function () { try { padrone.decidi(); } catch (e) { } }, 0); };
    poiYT = avvisa;
    var playO = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (altri.indexOf(this) < 0 && !this.isConnected) altri.push(this);
      var r = playO.apply(this, arguments); avvisa(); return r;
    };
    ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied'].forEach(function (t) { document.addEventListener(t, avvisa, true); });
    window.Sottofondo = {
      ospite: true, suonaQui: silenzio ? function () { return true; } : suonaAltro,
      avvia: function () { }, sblocca: function () { },
      muto: function (m) { try { padrone.muto(m); } catch (e) { } }
    };
    return;
  }

  /* il volume: con WebAudio (cosi' si abbassa anche sugli iPhone), se no col volume del lettore */
  function metti(v) {
    livello = v;
    if (guad) { try { guad.gain.value = v; } catch (e) { } }
    else if (el) { try { el.volume = v; } catch (e) { } }
  }
  function prepara() {
    if (el) return;
    el = document.createElement('audio');
    el.loop = true; el.preload = 'none'; el.src = src;   // si scarica quando parte davvero, non all'apertura della pagina
    el.setAttribute('data-sottofondo', '');
    el.style.display = 'none';
    (document.body || document.documentElement).appendChild(el);   // nella pagina: il 🔊/🔇 del desktop vale anche per lei
    try { var t = parseFloat(sessionStorage.getItem(CHIAVE)); if (t > 0) el.currentTime = t; } catch (e) { }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        ctx = new AC();
        guad = ctx.createGain(); guad.gain.value = 0;
        ctx.createMediaElementSource(el).connect(guad); guad.connect(ctx.destination);
      } catch (e) { ctx = null; guad = null; }
    }
    metti(0);
    el.addEventListener('play', function () { if (zitta()) giu(); });   // ripresa da audio-spento mentre suona altro
  }

  function sfuma(a, ms, poi) {
    clearInterval(timer);
    var da = livello, t0 = Date.now();
    timer = setInterval(function () {
      var p = Math.min(1, (Date.now() - t0) / ms);
      metti(da + (a - da) * (a > da ? Math.sin(p * Math.PI / 2) : 1 - Math.cos(p * Math.PI / 2)));
      if (p >= 1) { clearInterval(timer); timer = 0; if (poi) poi(); }
    }, 30);
  }

  function su() {
    if (!el) return;
    direzione = 1;
    if (ctx && ctx.state !== 'running') {
      try { ctx.resume(); } catch (e) { }
      setTimeout(function () { if (ctx.state !== 'running') aspettaGesto(); }, 600);   // senza un gesto resta muta
    }
    if (el.paused) {
      var p = el.play();
      if (p && p.catch) p.catch(function () { bloccato = true; aspettaGesto(); });
    }
    sfuma(VOL, MS_SU);
  }
  function giu() {
    direzione = -1;
    if (!el || el.paused) { clearInterval(timer); timer = 0; metti(0); return; }
    sfuma(0, MS_GIU, function () { try { el.pause(); } catch (e) { } salva(); });
  }

  /* c'e' qualcos'altro che suona? */
  function suonaAltro() {
    var lista = Array.prototype.slice.call(document.querySelectorAll('audio, video')).concat(altri), i, m;
    for (i = 0; i < lista.length; i++) {
      m = lista[i];
      if (m === el || m.paused || m.ended || m.muted || m.volume === 0) continue;
      return true;
    }
    var fr = document.querySelectorAll('iframe');
    for (i = 0; i < fr.length; i++) {
      // una pagina del sito aperta qui dentro: si chiede a lei (e lei chiede alle sue)
      try {
        var cw = fr[i].contentWindow;
        if (cw && cw.Sottofondo && cw.Sottofondo.suonaQui) { if (cw.Sottofondo.suonaQui()) return true; continue; }
        if (cw && cw.document) {   // una pagina del sito senza questo foglietto (il gioco, il subconscio): si guarda dentro
          var mm = cw.document.querySelectorAll('audio, video');
          for (var j = 0; j < mm.length; j++) if (!mm[j].paused && !mm[j].ended && !mm[j].muted && mm[j].volume > 0) return true;
          continue;
        }
      } catch (e) { }
      // i video di YouTube e le pagine di fuori: se possono suonare e non sono muti, contano
      if (!/autoplay/.test(fr[i].getAttribute('allow') || '')) continue;
      var s = fr[i].getAttribute('src') || '';
      if (!s || s === 'about:blank' || /[?&]mute=1/.test(s)) continue;
      var yt = fr[i].__yt;
      if (yt !== undefined) { if (yt === 1 || yt === 3) return true; continue; }   // il lettore ha detto com'e': conta solo se va
      return true;
    }
    return false;
  }
  function zitta() { return muto || suonaAltro(); }

  function decidi() {
    if (!vuole || !el || document.hidden) return;
    var ora = Date.now();
    if (zitta()) { ultimoRumore = ora; if (!el.paused && direzione !== -1) giu(); return; }
    if (bloccato || ora - ultimoRumore < SILENZIO) return;   // fra una canzone e l'altra della radio non si riaffaccia
    if (direzione !== 1 || el.paused) su();
  }

  /* chi suona fuori dalla pagina (la radio e' un new Audio()): lo si conosce quando parte */
  var playOrig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (this !== el && altri.indexOf(this) < 0 && !this.isConnected) altri.push(this);
    var r = playOrig.apply(this, arguments);
    if (this !== el) setTimeout(decidi, 0);
    return r;
  };
  ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (e.target !== el) setTimeout(decidi, 0); }, true);
  });
  setInterval(decidi, 600);   // le finestre che si chiudono, gli iframe che arrivano
  poiYT = decidi;

  /* il browser non la lascia partire da sola (tornando indietro col browser, o aprendo una pagina
     senza averci cliccato): parte al primo gesto, e intanto un bigliettino discreto lo dice */
  var avviso = null;
  function mostraAvviso() {
    return;   /* niente bigliettino «tocca per la musica»: la musica parte da sola al primo tocco */
    if (avviso || !document.body) return;
    avviso = document.createElement('div');
    avviso.setAttribute('aria-hidden', 'true');
    avviso.textContent = '\u266A tocca per la musica';
    avviso.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--avviso-giu, 14px) + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483600;' +
      'font:10px/1 Consolas,"Lucida Console",monospace;letter-spacing:.24em;text-transform:uppercase;color:#f1ece4;background:rgba(0,0,0,.6);' +
      'border:1px solid rgba(196,33,28,.7);padding:7px 12px;pointer-events:none;opacity:0;transition:opacity .6s;white-space:nowrap';
    document.body.appendChild(avviso);
    requestAnimationFrame(function () { if (avviso) avviso.style.opacity = '.8'; });
  }
  function togliAvviso() { if (!avviso) return; var a = avviso; avviso = null; a.style.opacity = '0'; setTimeout(function () { a.remove(); }, 650); }

  var inAttesaGesto = false;
  function aspettaGesto() {
    if (inAttesaGesto) return; inAttesaGesto = true;
    setTimeout(function () { if (inAttesaGesto && vuole && !muto) mostraAvviso(); }, 1200);
    function via() {
      togliAvviso();
      ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'].forEach(function (t) { removeEventListener(t, gesto, true); });
      inAttesaGesto = false;
    }
    function gesto() {
      via();
      if (ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) { } }
      // un attimo: se il gesto fa partire una canzone, il sottofondo resta zitto
      setTimeout(function () { bloccato = false; ultimoRumore = 0; if (!zitta()) su(); }, 350);
    }
    ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'].forEach(function (t) { addEventListener(t, gesto, true); });
  }

  function salva() { try { if (el && el.currentTime > 0) sessionStorage.setItem(CHIAVE, String(el.currentTime)); } catch (e) { } }
  setInterval(function () { if (el && !el.paused) salva(); }, 2000);
  addEventListener('pagehide', salva);

  function avvia() {
    if (vuole) return;
    vuole = true;
    var vai = function () { prepara(); ultimoRumore = 0; if (!zitta()) su(); };
    if (document.body) vai(); else document.addEventListener('DOMContentLoaded', vai);
  }

  /* da chiamare dentro un clic (l'«Accedi» di liminal.exe): il telefono da' il permesso
     di suonare solo dentro un gesto, e il video dopo dura troppo. Qui la musica si prepara,
     fa un play muto e si ferma subito: quando arriva avvia(), puo' partire senza altri tocchi */
  function sblocca() {
    prepara();
    if (ctx && ctx.state !== 'running') { try { ctx.resume(); } catch (e) { } }
    if (!vuole && el.paused) {
      metti(0);
      var p = el.play();
      if (p && p.then) p.then(function () { if (!vuole) { el.pause(); try { el.currentTime = 0; } catch (e) { } } }, function () { });
    }
  }

  window.Sottofondo = {
    padrone: true, decidi: function () { decidi(); },
    avvia: avvia,
    sblocca: sblocca,
    muto: function (m) { muto = !!m; decidi(); if (!muto && vuole) { ultimoRumore = 0; decidi(); } }
  };
  if (!attesa) avvia();
})();
