/* ============================================================
   IL CORRIDOIO — lo sfondo di tutto liminal.exe (accensione, accesso, scelta).
   Un corridoio che non finisce, coi disegni appesi ai muri, in cui si
   cammina senza fermarsi mai. E' un filmato gia' disegnato (16 secondi
   che si richiudono su se stessi): il dispositivo non calcola niente.
   Lo disegna tools/corridoio-forgia/ (lo shader sta li').

   LiminalCorridoio.monta(genitore) -> { el, corri(s), luce(k) }
     c.corri(s)  di corsa per s secondi (quando si entra in un sito)
     c.luce(k)   quanta luce (0..1)
   Con «riduci movimento», o se il filmato non parte, resta la prima immagine.
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalCorridoio) return;
  var BASE = (document.currentScript && document.currentScript.src || '').replace(/liminal\/corridoio\.js.*$/, ''), V = '?v=1';
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches), uno = null;
  function crea() {
    var el = document.createElement('div'), v = document.createElement('video'), alto = null, corsa = 0, visto = true;
    el.className = 'lm-corr'; el.setAttribute('aria-hidden', 'true'); el.appendChild(v);
    v.muted = v.defaultMuted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('disablepictureinpicture', ''); v.tabIndex = -1;
    v.preload = calmo ? 'none' : 'auto';
    // in piedi o sdraiato: due filmati, ognuno il suo
    function verso() {
      var a = innerHeight > innerWidth; if (a === alto) return; alto = a; var n = BASE + 'liminal/corridoio-' + (a ? 'alto' : 'largo');
      v.poster = n + '.webp' + V; el.style.backgroundImage = 'url("' + n + '.webp' + V + '")'; if (!calmo) { v.src = n + '.mp4' + V; vai(); }
    }
    function vai() { if (calmo || !visto || document.hidden || !el.isConnected) return; var p = v.play(); if (p && p.catch) p.catch(function () { /* resta la prima immagine: riparte al primo tocco */ }); }
    addEventListener('resize', verso); addEventListener('pointerdown', vai, { passive: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) v.pause(); else vai(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { visto = e[e.length - 1].isIntersecting; if (visto) vai(); else v.pause(); }).observe(el);
    // chi guarda in giro sposta appena lo sguardo (solo col mouse)
    if (!calmo && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', function (e) { if (visto && !corsa) v.style.transform = 'scale(1.05) translate(' + ((0.5 - e.clientX / innerWidth) * 3).toFixed(2) + '%,' + ((0.5 - e.clientY / innerHeight) * 2).toFixed(2) + '%)'; }, { passive: true });
    verso();
    return { el: el, vai: vai, luce: function (k) { el.style.opacity = k; },
      corri: function (s) {
        if (calmo) return; clearTimeout(corsa); v.playbackRate = 4; v.classList.add('corre');
        corsa = setTimeout(function () { corsa = 0; v.playbackRate = 1; v.classList.remove('corre'); }, (s || 1) * 1000 + 400);
      } };
  }
  window.LiminalCorridoio = { monta: function (genitore) { if (!uno) uno = crea(); if (uno.el.parentNode !== genitore || genitore.firstChild !== uno.el) genitore.insertBefore(uno.el, genitore.firstChild); uno.vai(); return uno; } };
})();
