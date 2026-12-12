/* orizzontale.js — all'apertura del sito 2D e del sito 3D, dal telefono tenuto in verticale:
   un avviso piccolo, «meglio in orizzontale», con il telefono che gira. Sparisce con un tocco
   o appena si gira il telefono. Una volta per pagina, per sessione. */
(function () {
  'use strict';
  var tocco = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var verticale = function () { return window.matchMedia ? matchMedia('(orientation: portrait)').matches : innerHeight > innerWidth; };
  if (!tocco || !verticale()) return;
  var chiave = 'orizzontale/' + location.pathname;
  try { if (sessionStorage.getItem(chiave)) return; sessionStorage.setItem(chiave, '1'); } catch (e) { /* niente */ }
  function mostra() {
    var st = document.createElement('style');
    st.textContent =
      '#orizz{position:fixed;inset:0;z-index:2147483646;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;' +
        'background:rgba(0,0,0,.88);color:#f1ece4;font:12px/1.4 Consolas,"Lucida Console",monospace;letter-spacing:.22em;text-transform:uppercase;' +
        'opacity:0;transition:opacity .35s;-webkit-tap-highlight-color:transparent}' +
      '#orizz.su{opacity:1}' +
      '#orizz i{width:34px;height:58px;border:2px solid #f1ece4;border-radius:7px;position:relative;animation:orizzGira 2.2s ease-in-out infinite}' +
      '#orizz i::after{content:"";position:absolute;left:50%;bottom:4px;width:6px;height:2px;margin-left:-3px;background:#ff3b2b}' +
      '#orizz small{font-size:9px;opacity:.45;letter-spacing:.3em}' +
      '@keyframes orizzGira{0%,25%{transform:rotate(0)}55%,85%{transform:rotate(-90deg)}100%{transform:rotate(0)}}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'orizz';
    d.innerHTML = '<i></i><span>meglio in orizzontale</span><small>tocca per continuare</small>';
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add('su'); });
    var via = function () { if (!d.isConnected) return; d.classList.remove('su'); setTimeout(function () { d.remove(); }, 400); };
    d.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); via(); });
    var guarda = function () { if (!verticale()) via(); };
    addEventListener('orientationchange', function () { setTimeout(guarda, 300); });
    addEventListener('resize', guarda);
    setTimeout(via, 6000);
  }
  if (document.body) mostra(); else document.addEventListener('DOMContentLoaded', mostra);
})();
