/* =========================================================
   L'INTRO A CODICE — prima di un gioco, il terminale.
   Una fila di righe che si scrivono da sole, come l'accensione di
   liminal.exe: cosa è il gioco, cosa devi fare, come si comanda
   (tastiera o telefono, secondo dove sei). Poi «premi per entrare».

     <script src="../intro-codice.js"
             data-id="godkiller" data-titolo="OPERATION GODKILLER"></script>
     IntroCodice.mostra({ id, titolo, righe: [...], tastiera: [...], telefono: [...] }, fatto)

   Le righe sono testo: [x] diventa rosso, *x* diventa chiaro.
   Si salta con un tocco o un tasto qualsiasi. La pagina sotto resta
   ferma (i tasti non passano al gioco) finché l'intro non si chiude.
   ========================================================= */
(function () {
  'use strict';
  if (window.IntroCodice) return;
  var touch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window) || /[?&]touch=1\b/.test(location.search);

  var CSS = '' +
    '#ic{position:fixed;inset:0;z-index:2147483600;background:#050506;color:#7d8590;display:flex;align-items:center;justify-content:center;overflow:hidden;font:13px/1.65 Consolas,"Lucida Console",Inconsolata,ui-monospace,monospace;cursor:pointer;-webkit-user-select:none;user-select:none;transition:opacity .5s,filter .5s}' +
    '#ic.via{opacity:0;filter:blur(8px) brightness(2);pointer-events:none}' +
    '#ic::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px);pointer-events:none;z-index:3}' +
    '#ic::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,.85) 100%);pointer-events:none;z-index:3}' +
    '#ic .gr{position:absolute;inset:-50%;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27160%27 height=%27160%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence baseFrequency=%27.9%27/%3E%3C/filter%3E%3Crect width=%27160%27 height=%27160%27 filter=%27url(%23n)%27 opacity=%27.5%27/%3E%3C/svg%3E");opacity:.07;animation:icG 1s steps(4) infinite;pointer-events:none}' +
    '@keyframes icG{25%{transform:translate(-5%,3%)}50%{transform:translate(4%,-4%)}75%{transform:translate(-2%,5%)}}' +
    '#ic .sc{position:relative;z-index:2;width:min(720px,92vw);max-height:88vh;overflow:hidden;display:flex;flex-direction:column}' +
    '#ic .tt{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid rgba(196,33,28,.45);padding-bottom:8px;margin-bottom:14px;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#9a948a}' +
    '#ic .tt b{color:#c4211c;font-weight:400}' +
    '#ic .lg{white-space:pre-wrap;min-height:14em}' +
    '#ic .lg b{font-weight:400;color:#c4211c;text-shadow:0 0 8px rgba(196,33,28,.6)}' +
    '#ic .lg i{font-style:normal;color:#e6e0d6}' +
    '#ic .lg .k{color:#5b6370}' +
    '#ic .lg .h{display:block;margin:12px 0 2px;font-size:20px;letter-spacing:.14em;color:#f1ece4;text-shadow:3px 0 rgba(255,0,40,.55),-3px 0 rgba(0,220,255,.45)}' +
    '#ic .lg u{text-decoration:none;display:inline-block;width:.6em;background:#c4211c;animation:icC 1s steps(1) infinite}' +
    '@keyframes icC{50%{opacity:0}}' +
    '#ic .va{margin-top:18px;align-self:center;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:#f1ece4;border:1px solid #c4211c;padding:10px 26px;background:rgba(196,33,28,.12);opacity:0;transition:opacity .4s;animation:icP 1.6s ease-in-out infinite}' +
    '#ic .va.on{opacity:1}' +
    '@keyframes icP{50%{background:rgba(196,33,28,.32);box-shadow:0 0 24px rgba(196,33,28,.45)}}' +
    '#ic .sa{position:absolute;right:18px;bottom:14px;z-index:4;font-size:10px;letter-spacing:.2em;opacity:.45;text-transform:uppercase}' +
    '#ic .nl{all:unset;position:absolute;left:16px;bottom:10px;z-index:5;padding:7px 11px;font-size:11px;letter-spacing:.16em;color:#cfc8bd;border:1px solid rgba(196,33,28,.6);cursor:pointer}#ic .nl:hover,#ic .nl:focus-visible{color:#fff;border-color:#ff5a48}' +
    '#ic.scatto .sc{animation:icS .16s steps(2) 1}' +
    '@keyframes icS{0%{transform:translate(-6px,0) skewX(4deg);filter:hue-rotate(90deg)}50%{transform:translate(5px,1px);clip-path:inset(20% 0 35% 0)}100%{transform:none}}' +
    '@media (max-width:560px){#ic{font-size:11.5px}#ic .lg .h{font-size:16px}}';

  function fmt(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/\[([^\]]+)\]/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  }

  var IC = window.IntroCodice = { aperta: false };

  IC.mostra = function (o, fatto) {
    o = o || {};
    var chiave = 'ic-visto-' + (o.id || location.pathname);
    var rapido = false;
    try { rapido = sessionStorage.getItem(chiave) === '1'; } catch (e) { }
    if (!document.getElementById('ic-css')) {
      var st = document.createElement('style'); st.id = 'ic-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    var r = document.createElement('div'); r.id = 'ic';
    r.innerHTML = '<div class="gr"></div><div class="sc"><div class="tt"><span>edward_industries://<b>' + fmt(o.titolo || 'gioco') + '</b></span><span>' + (touch ? 'telefono' : 'tastiera') + '</span></div><div class="lg"></div><div class="va">' + (touch ? '[ tocca per entrare ]' : '[ premi un tasto per entrare ]') + '</div></div><div class="sa">' + (touch ? 'tocca' : 'un tasto') + ' per saltare</div>' + (window.Profilo ? '<button type="button" class="nl" data-profilo>nome e lingua</button>' : '');
    document.body.appendChild(r);
    IC.aperta = true;
    var lg = r.querySelector('.lg'), va = r.querySelector('.va');

    var tr = window.tr || function (s) { return s; };   // le righe si scrivono a macchina: si traducono intere, prima (lingua.js)
    var righe = (o.righe || []).slice();
    var com = touch ? (o.telefono || []) : (o.tastiera || []);
    if (com.length) { righe.push(''); righe.push('> comandi --' + (touch ? 'telefono' : 'tastiera')); righe = righe.concat(com); }
    righe.push(''); righe.push('> pronto.'); righe = righe.map(function (s) { return tr(s); });

    var html = [], i = 0, c = 0, finito = false, tmr = 0;
    function disegna(parz) { lg.innerHTML = html.join('\n') + (parz != null ? (html.length ? '\n' : '') + parz : '') + '<u>&nbsp;</u>'; }
    function riga(s) {
      if (s.indexOf('# ') === 0) return '<span class="h">' + fmt(s.slice(2)) + '</span>';
      if (s.indexOf('> ') === 0) return '<span class="k">' + fmt(s) + '</span>';
      return fmt(s);
    }
    function passo() {
      if (finito) return;
      if (i >= righe.length) return fine();
      var s = righe[i];
      if (c === 0 && (s.indexOf('# ') === 0 || !s)) { html.push(riga(s)); i++; disegna(); if (s) { r.classList.add('scatto'); setTimeout(function () { r.classList.remove('scatto'); }, 170); } tmr = setTimeout(passo, s ? 260 : 120); return; }
      c += 2 + (Math.random() * 3 | 0);
      if (c >= s.length) { html.push(riga(s)); i++; c = 0; disegna(); tmr = setTimeout(passo, 70 + Math.random() * 90); }
      else { disegna(riga(s.slice(0, c))); tmr = setTimeout(passo, 14); }
    }
    function fine() {
      finito = true; clearTimeout(tmr);
      html = righe.map(riga); disegna(); va.classList.add('on');
    }
    function chiudi() {
      if (!IC.aperta) return;
      IC.aperta = false;
      try { sessionStorage.setItem(chiave, '1'); } catch (e) { }
      window.removeEventListener('keydown', tasto, true);
      r.classList.add('via');
      setTimeout(function () { r.remove(); }, 520);
      if (fatto) fatto();
    }
    function avanti() { if (!finito) fine(); else chiudi(); }
    function tasto(e) {
      var tn = (e.target && e.target.tagName) || '';
      if (window.Profilo && window.Profilo.aperto) return;
      if (tn === 'INPUT' || tn === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;   // chi scrive (a Charles) scrive
      e.stopPropagation(); e.preventDefault();
      if (e.key === 'F11') return;
      avanti();
    }
    window.addEventListener('keydown', tasto, true);
    r.addEventListener('pointerdown', function (e) { e.stopPropagation(); if (e.target.closest('.nl')) return; e.preventDefault(); avanti(); });
    ['pointerup', 'click', 'mousedown', 'touchstart'].forEach(function (t) { r.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    if (rapido) fine(); else passo();
  };
})();
