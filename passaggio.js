/* =========================================================
   IL PASSAGGIO — da una pagina del sito all'altra non si taglia.
   · la musica e i suoni sfumano (radio, giochi, YouTube), e di la'
     risalgono piano;
   · l'occhio si chiude: due palpebre nere col bordo rosso. La pagina
     nuova comincia a occhio chiuso e lo riapre quando e' pronta.

     <script src="passaggio.js?v=1"></script>
       nel <head>, subito dopo audio-spento.js (prima di chi fa suoni)

   Fa da solo: link e location.href passano di qui (Navigation API; dove
   manca, solo i link). Niente per le nuove schede, i download, le ancore,
   «indietro». Dove c'e' gia' la scomposizione a caratteri di liminal.exe
   (scomponi.js) le palpebre non servono: chi la usa chiama solo sfuma().

     Passaggio.sfuma(ms)     spegne piano tutto l'audio della pagina
     Passaggio.riaccendi()   lo riporta com'era
     Passaggio.vai(url)      chiude l'occhio e va
     Passaggio.batti(fn, suona)  un battito: chiude, chiama fn, riapre (suona: la musica continua)

   Tempi massimi ovunque: non si resta mai a occhio chiuso.
   ========================================================= */
(function () {
  'use strict';
  if (window.Passaggio) return;
  var CHIUDE = 560, APRE = 820, CHIAVE = 'eb.passaggio';
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var arrivo = false;
  try { var s = +sessionStorage.getItem(CHIAVE); sessionStorage.removeItem(CHIAVE); arrivo = s > 0 && Date.now() - s < 12000; } catch (e) { }

  /* ---------- l'audio: un volume solo davanti a ogni uscita ---------- */
  var capi = [], AN = window.AudioNode, AD = window.AudioDestinationNode, OF = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  function capo(ctx) {
    for (var i = 0; i < capi.length; i++) if (capi[i].ctx === ctx) return capi[i].g;
    var g = ctx.createGain(); collega.call(g, ctx.destination); capi.push({ ctx: ctx, g: g });
    if (arrivo) {   // appena arrivati: il suono sale piano, da quando il contesto comincia ad andare
      g.gain.value = 0;
      var su = function () { if (ctx.state !== 'running') return; ctx.removeEventListener('statechange', su); rampa(g, ctx, 1, 1400); };
      ctx.addEventListener('statechange', su); su();
    }
    return g;
  }
  function rampa(g, ctx, a, ms) {
    try { var t = ctx.currentTime, p = g.gain; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(a, t + ms / 1000); } catch (e) { try { g.gain.value = a; } catch (er) { } }
  }
  var collega = AN && AN.prototype.connect, stacca = AN && AN.prototype.disconnect;
  if (collega && AD) {
    var uscita = function (d) { return d instanceof AD && !(OF && d.context instanceof OF); };
    AN.prototype.connect = function (d) {
      if (!uscita(d)) return collega.apply(this, arguments);
      var a = [].slice.call(arguments); a[0] = capo(d.context); collega.apply(this, a); return d;
    };
    AN.prototype.disconnect = function (d) {
      if (!uscita(d)) return stacca.apply(this, arguments);
      var a = [].slice.call(arguments); a[0] = capo(d.context); return stacca.apply(this, a);
    };
  }
  var giu = null;   // { timer, L: [[elemento, volume di prima]] }
  function youtube(v) {
    var f = document.querySelectorAll('iframe[src*="enablejsapi=1"]');
    for (var i = 0; i < f.length; i++) try { f[i].contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [Math.round(v * 100)] }), '*'); } catch (e) { }
  }
  function sfuma(ms) {
    if (giu) return; ms = ms || CHIUDE;
    capi.forEach(function (c) { rampa(c.g, c.ctx, 0, ms); });
    var L = [], A = window.AudioSpento, tutti = [].slice.call(document.querySelectorAll('audio,video')).concat(A && A.sciolti || []);
    tutti.forEach(function (m) { if (!m.paused && !m.muted && m.volume > 0 && !L.some(function (q) { return q[0] === m; })) L.push([m, m.volume]); });
    var t0 = performance.now(), n = 0;
    giu = { L: L, timer: setInterval(function () {
      var k = Math.max(0, 1 - (performance.now() - t0) / ms); k *= k;
      L.forEach(function (q) { try { q[0].volume = q[1] * k; } catch (e) { } }); if (!(n++ % 4) || !k) youtube(k);
      if (!k) clearInterval(giu.timer);
    }, 30) };
  }
  function riaccendi() {
    if (!giu) return; clearInterval(giu.timer);
    giu.L.forEach(function (q) { try { q[0].volume = q[1]; } catch (e) { } }); giu = null; youtube(1);
    capi.forEach(function (c) { rampa(c.g, c.ctx, 1, 700); });
  }

  /* ---------- le palpebre ---------- */
  var el = null, buco = null;
  function monta(chiuso) {
    if (el) return; el = document.createElement('div'); el.id = 'eb-palpebre'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483500;overflow:hidden;contain:strict;' + (calmo ? 'background:#000;opacity:' + (chiuso ? 1 : 0) : '');
    if (!calmo) {
      // un'ellisse vuota con un'ombra nera enorme attorno: schiacciandola l'occhio si chiude. Lo muove la scheda video
      buco = document.createElement('div');
      buco.style.cssText = 'position:absolute;left:-30vw;top:-30vh;width:160vw;height:160vh;border-radius:50%;will-change:transform;box-shadow:0 0 0 3px #c4211c,0 0 0 200vmax #000,inset 0 0 90px 30px #000;transform:scaleY(' + (chiuso ? 0 : 1) + ')';
      el.appendChild(buco);
      if (chiuso) el.style.background = '#000';
    }
    (document.body || document.documentElement).appendChild(el);
  }
  function muovi(da, a, ms, curva, poi) {
    var fatto = false, fine = function () { if (fatto) return; fatto = true; poi && poi(); }, chi = calmo ? el : buco, q = calmo ? 'opacity' : 'transform', f = function (v) { return calmo ? 1 - v : 'scaleY(' + v + ')'; }, k = {};
    k[q] = [f(da), f(a)]; chi.style[q] = f(a);
    try { chi.animate(k, { duration: ms, easing: curva }).onfinish = fine; } catch (e) { }
    setTimeout(fine, ms + 120);
  }
  function chiudi(poi) { if (el) { poi && poi(); return; } monta(false); muovi(1, 0, CHIUDE, 'cubic-bezier(.6,0,.8,.5)', function () { if (el) el.style.background = '#000'; poi && poi(); }); }
  function apri() {
    if (!el) return; var io = el; if (!calmo) io.style.background = 'none'; io.style.pointerEvents = 'none';
    muovi(0, 1, APRE, 'cubic-bezier(.2,.7,.2,1)', function () { io.remove(); if (el === io) el = buco = null; });
  }
  function batti(fn, suona) { if (!suona) sfuma(); chiudi(function () { try { fn && fn(); } finally { setTimeout(function () { apri(); riaccendi(); }, 90); } }); }

  /* ---------- andare ---------- */
  var via = false, lascia = false;
  function vai(url, cambia) {
    if (via) return; via = true; sfuma(CHIUDE);
    chiudi(function () {
      try { sessionStorage.setItem(CHIAVE, String(Date.now())); } catch (e) { }
      lascia = true; if (cambia) location.replace(url); else location.assign(url);
      setTimeout(function () { lascia = false; }, 0);
      setTimeout(torna, 9000);   // la pagina non e' arrivata: si riapre gli occhi dov'eri
    });
  }
  function torna() { if (!via) return; via = lascia = false; try { sessionStorage.removeItem(CHIAVE); } catch (e) { } apri(); riaccendi(); }
  var tocca = function () { return !lascia && !(window.Scomponi && Scomponi.attiva && Scomponi.attiva()); };
  if (window.navigation && navigation.addEventListener) {
    navigation.addEventListener('navigate', function (e) {
      if (!tocca() || e.defaultPrevented || !e.cancelable || e.hashChange || e.formData || e.downloadRequest != null || !/^(push|replace)$/.test(e.navigationType) || e.destination.sameDocument || !/^(https?|file):/.test(e.destination.url)) return;
      e.preventDefault(); vai(e.destination.url, e.navigationType === 'replace');
    });
  } else addEventListener('click', function (e) {
    var a = !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.target.closest && e.target.closest('a[href]');
    if (!a || !tocca() || a.target && a.target !== '_self' || a.hasAttribute('download') || !/^https?:/.test(a.href) || a.href.split('#')[0] === location.href.split('#')[0]) return;
    e.preventDefault(); vai(a.href);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) { if (via) torna(); else riaccendi(); } });

  if (arrivo) {
    monta(true);
    var aperto = false, su = function () { if (aperto) return; aperto = true; requestAnimationFrame(function () { setTimeout(apri, 60); }); };
    if (document.readyState !== 'loading') su(); else document.addEventListener('DOMContentLoaded', su);
    setTimeout(su, 2200); setTimeout(function () { if (el && aperto && !via) { el.remove(); el = buco = null; } }, 5000);
  }
  window.Passaggio = { sfuma: sfuma, riaccendi: riaccendi, vai: vai, batti: batti, get inCorso() { return via; } };
})();
