/* =========================================================
   IL MENU ROSSO — lo stesso in tutti i siti.
   Le tre lineette dentro la sfera rossa (quella del sito classico):
   chi entra in un sito qualunque trova sempre lo stesso segno, nello
   stesso angolo, e sa che li' dentro c'e' come muoversi.
   Ogni sito la fa della sua misura e trasparenza:
     · sito 3D:     rossa, piccola, in alto
     · desktop:     rossa piu' trasparente, piu' piccola, in alto a destra
     · sito 2D:     rossa, accanto al punto di domanda (un po' piu' grande)
   Su liminal.exe: piccola, in alto a destra, sempre visibile; un tocco apre la TENDINA
   (sito classico, sito 2D, sito desktop, sito 3D). Negli altri siti apre il menu di quel sito.
   Le prime volte la sfera pulsa piano: dopo il primo tocco smette.

   MenuRosso.sfera({ ..., tendina: { base, qui, menu(), menuNome } })  → sfera con la tendina

   MenuRosso.sfera({ misura, trasparenza, titolo, dove })   → il bottone
   MenuRosso.finestra({ titolo, dove, voci, piede })        → il menu di gioco
   MenuRosso.siti(base, qui)                                 → gli altri siti
   «nome e lingua» (lingua.js) c'e' da solo in ogni menu e nella tendina.
   ========================================================= */
(function () {
  'use strict';
  if (window.MenuRosso) return;
  var VISTO = 'menu-rosso/visto';

  var css = document.createElement('style');
  css.textContent = [
    /* la sfera */
    '.mr-sfera { --mr: 40px; position: relative; width: var(--mr); height: var(--mr); flex: none; padding: 0; margin: 0; border-radius: 50%; cursor: pointer;',
    '  display: inline-grid; place-items: center; color: #ffe9e6; border: 1px solid rgba(255,60,50,.6); -webkit-tap-highlight-color: transparent;',
    '  background: radial-gradient(circle at 32% 28%, rgba(235,50,40,.92), rgba(150,14,18,.88) 55%, rgba(60,4,8,.92) 100%);',
    '  box-shadow: 0 8px 20px rgba(0,0,0,.5), 0 0 16px rgba(255,30,40,.4), inset 0 1px 0 rgba(255,200,190,.25), inset 0 -5px 10px rgba(40,0,0,.5);',
    '  transition: transform .15s, opacity .2s, box-shadow .2s; }',
    '.mr-sfera:hover, .mr-sfera:focus-visible { transform: scale(1.07); outline: none; box-shadow: 0 8px 20px rgba(0,0,0,.5), 0 0 26px rgba(255,40,40,.7), inset 0 1px 0 rgba(255,200,190,.3); }',
    '.mr-sfera svg { width: 46%; height: 46%; display: block; pointer-events: none; }',
    '.mr-sfera::before { content: ""; position: absolute; inset: -5px; border-radius: 50%; border: 1px dashed rgba(255,60,50,.55); animation: mrGira 18s linear infinite; pointer-events: none; }',
    '@keyframes mrGira { to { transform: rotate(360deg); } }',
    '.mr-sfera.mr-fisso { position: fixed; z-index: 2147483000; top: max(12px, env(safe-area-inset-top)); right: max(12px, env(safe-area-inset-right)); }',
    '.mr-sfera.mr-sveglio { transition: opacity .35s, transform .15s, box-shadow .2s; } .mr-sfera.mr-sveglio:not(.mr-desta) { opacity: 0 !important; pointer-events: none; }',
    '.mr-sfera.mr-tenue { opacity: .5; } .mr-sfera.mr-tenue:hover, .mr-sfera.mr-tenue:focus-visible { opacity: 1; }',
    /* le prime volte: pulsa e dice «menu» */
    '.mr-sfera.mr-nuova { animation: mrPulsa 1.8s ease-in-out infinite; opacity: 1; }',
    '@keyframes mrPulsa { 0%,100% { box-shadow: 0 0 0 0 rgba(255,40,40,.55), 0 0 16px rgba(255,30,40,.4); } 50% { box-shadow: 0 0 0 10px rgba(255,40,40,0), 0 0 26px rgba(255,30,40,.7); } }',
    '  font: 11px/1 Consolas, Inconsolata, monospace; letter-spacing: .22em; text-transform: uppercase; color: #fff; background: rgba(150,14,18,.9); padding: 6px 9px; border-radius: 3px; }',
    '@media (prefers-reduced-motion: reduce) { .mr-sfera::before, .mr-sfera.mr-nuova { animation: none; } }',

    /* la tendina */
    '#mrTendina { position: fixed; z-index: 2147483002; min-width: 210px; padding: 6px 0; font: 14px/1.2 Inconsolata, Consolas, monospace; color: #ebe4d1;',
    '  background: rgba(14,4,5,.94); border: 1px solid rgba(255,60,50,.45); border-radius: 6px; box-shadow: 0 14px 34px rgba(0,0,0,.6), 0 0 18px rgba(255,30,40,.18);',
    '  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); opacity: 0; transform: translateY(-6px); transform-origin: top right; transition: opacity .15s, transform .15s; }',
    '#mrTendina[hidden] { display: none !important; }',
    '#mrTendina.on { opacity: 1; transform: none; }',
    '#mrTendina .mt-voce { all: unset; box-sizing: border-box; display: flex; align-items: baseline; gap: 10px; width: 100%; padding: 9px 16px 9px 14px; cursor: pointer; border-left: 2px solid transparent; color: rgba(235,228,209,.9); transition: background .12s, border-color .12s, padding .12s; }',
    '#mrTendina .mt-voce small { margin-left: auto; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; opacity: .5; }',
    '#mrTendina .mt-voce:hover, #mrTendina .mt-voce:focus-visible { border-left-color: #c4211c; padding-left: 20px; background: linear-gradient(90deg, rgba(196,33,28,.28), rgba(196,33,28,0)); color: #fff; outline: none; }',
    '#mrTendina .mt-voce.qui { cursor: default; color: #ff6a52; pointer-events: none; }',
    '#mrTendina .mt-sep { height: 1px; margin: 5px 12px; background: rgba(235,228,209,.14); }',

    /* il menu di gioco (lo stesso aspetto del menu del sito 3D) */
    '#menuR { position: fixed; inset: 0; z-index: 2147483001; display: flex; color: #ebe4d1; font-family: Inconsolata, Consolas, monospace;',
    '  background: radial-gradient(ellipse at 22% 45%, rgba(46,8,8,.66), rgba(4,2,2,.92) 70%); backdrop-filter: blur(4px) saturate(.6); -webkit-backdrop-filter: blur(4px) saturate(.6);',
    '  opacity: 0; transition: opacity .2s; user-select: none; -webkit-user-select: none; }',
    '#menuR[hidden] { display: none !important; }',
    '#menuR.on { opacity: 1; }',
    '#menuR::before { content: ""; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(to bottom, rgba(0,0,0,.22) 0 1px, transparent 1px 3px); }',
    '#menuR .mr-col { position: relative; z-index: 1; flex: none; width: min(440px, 42vw); padding: max(7vh, env(safe-area-inset-top)) 0 5vh max(6vw, env(safe-area-inset-left)); display: flex; flex-direction: column; transform: translateX(-14px); transition: transform .25s cubic-bezier(.2,.8,.2,1); overflow-y: auto; }',
    '#menuR.on .mr-col { transform: none; }',
    '#menuR .mr-titolo { font: 400 clamp(42px, 5vw, 78px)/.86 "Arial Black", "Helvetica Neue", Arial, sans-serif; letter-spacing: -.03em; color: #c4211c; text-shadow: 3px 0 rgba(0,190,255,.28), -3px 0 rgba(255,0,90,.42); margin: 0; }',
    '#menuR .mr-dove { margin: 12px 0 26px; font-size: 13px; letter-spacing: .26em; text-transform: uppercase; opacity: .62; }',
    '#menuR .mr-dove b { color: #ff6a52; font-weight: 400; }',
    '#menuR .mr-voce { all: unset; box-sizing: border-box; width: 100%; cursor: pointer; display: flex; align-items: center; gap: 12px; font-size: 22px; line-height: 1.15; padding: 8px 14px 8px 18px; border-left: 2px solid transparent; color: rgba(235,228,209,.86); transition: padding .14s, color .14s, background .14s, border-color .14s; }',
    '#menuR .mr-voce small { font-size: 13px; opacity: .5; letter-spacing: .08em; margin-left: auto; }',
    '#menuR .mr-voce:hover, #menuR .mr-voce:focus-visible, #menuR .mr-voce.on { border-left-color: #c4211c; padding-left: 28px; color: #fff; background: linear-gradient(90deg, rgba(196,33,28,.22), rgba(196,33,28,0) 85%); outline: none; }',
    '#menuR .mr-sep { height: 1px; margin: 14px 18px; background: linear-gradient(90deg, rgba(235,228,209,.22), transparent); }',
    '#menuR .mr-piede { margin-top: auto; padding: 22px 18px 0; font-size: 13px; opacity: .45; letter-spacing: .06em; line-height: 1.5; }',
    '#menuR .mr-pann { position: relative; z-index: 1; flex: 1; min-width: 0; padding: max(9vh, env(safe-area-inset-top)) max(6vw, env(safe-area-inset-right)) 6vh 3vw; overflow-y: auto; opacity: 0; transform: translateY(8px); transition: opacity .2s .05s, transform .25s .05s; user-select: text; -webkit-user-select: text; }',
    '#menuR.on .mr-pann { opacity: 1; transform: none; }',
    '#menuR .mr-pann h2 { margin: 0 0 6px; font: 400 30px/1.1 "Arial Black", Arial, sans-serif; letter-spacing: -.01em; color: #f4ecd8; }',
    '#menuR .mr-pann h3 { margin: 28px 0 10px; font-size: 12px; font-weight: 400; letter-spacing: .32em; text-transform: uppercase; color: #ff6a52; opacity: .85; }',
    '#menuR .mr-pann p { font-size: 17px; line-height: 1.55; opacity: .8; max-width: 620px; margin: 8px 0; }',
    '#menuR .mr-tasti { display: grid; grid-template-columns: minmax(120px, max-content) 1fr; gap: 9px 22px; max-width: 640px; font-size: 17px; align-items: baseline; }',
    '#menuR .mr-tasti kbd { font: inherit; font-size: 14px; padding: 2px 8px; border: 1px solid rgba(235,228,209,.35); border-bottom-width: 3px; border-radius: 4px; background: rgba(255,255,255,.04); white-space: nowrap; color: #fff; }',
    '#menuR .mr-tasti span { opacity: .78; }',
    '#menuR .mr-mete { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; max-width: 640px; }',
    '#menuR .mr-meta { all: unset; box-sizing: border-box; width: 100%; cursor: pointer; display: flex; align-items: baseline; gap: 12px; padding: 9px 14px; border-left: 2px solid rgba(235,228,209,.12); color: rgba(235,228,209,.86); font-size: 18px; transition: padding .14s, color .14s, background .14s, border-color .14s; }',
    '#menuR .mr-meta small { margin-left: auto; font-size: 12px; letter-spacing: .1em; text-transform: uppercase; opacity: .5; text-align: right; }',
    '#menuR .mr-meta b { font-weight: 400; color: #c4211c; min-width: 2.2em; font-size: 14px; letter-spacing: .08em; }',
    '#menuR .mr-meta.mr-sotto { padding-left: 34px; font-size: 16px; }',
    '#menuR .mr-meta:hover, #menuR .mr-meta:focus-visible { border-left-color: #c4211c; padding-left: 22px; color: #fff; background: linear-gradient(90deg, rgba(196,33,28,.22), rgba(196,33,28,0) 85%); outline: none; }',
    '#menuR .mr-meta.qui { opacity: .45; cursor: default; pointer-events: none; }',
    '#menuR .mr-x { position: absolute; z-index: 2; top: max(14px, env(safe-area-inset-top)); right: max(16px, env(safe-area-inset-right)); all: unset; cursor: pointer; }',
    '@media (max-width: 760px) {',
    '  #menuR { flex-direction: column; overflow-y: auto; }',
    '  #menuR .mr-col { width: auto; padding: max(18px, env(safe-area-inset-top)) 18px 6px max(18px, env(safe-area-inset-left)); overflow: visible; }',
    '  #menuR .mr-titolo { font-size: 44px; } #menuR .mr-dove { margin: 6px 0 12px; }',
    '  #menuR .mr-voce { font-size: 19px; padding: 6px 10px 6px 14px; }',
    '  #menuR .mr-piede { display: none; } #menuR .mr-sep { margin: 8px 14px; }',
    '  #menuR .mr-pann { padding: 8px 18px max(24px, env(safe-area-inset-bottom)); overflow: visible; }',
    '  #menuR .mr-pann.vuoto { display: none; }',
    '}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);

  var LINEE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function visto() { try { return localStorage.getItem(VISTO) === '1'; } catch (e) { return true; } }
  function segnaVisto() { try { localStorage.setItem(VISTO, '1'); } catch (e) { } document.querySelectorAll('.mr-sfera.mr-nuova').forEach(function (b) { b.classList.remove('mr-nuova'); var d = b.querySelector('.mr-dice'); if (d) d.remove(); }); }

  /* la sfera: o:{ misura (px), tenue (trasparente finche' non ci passi sopra), fisso (in alto a destra), titolo, dentro (dove metterla) } */
  function sfera(o) {
    o = o || {};
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'mr-sfera' + (o.fisso ? ' mr-fisso' : '') + (o.tenue ? ' mr-tenue' : '');
    b.style.setProperty('--mr', (o.misura || 40) + 'px');
    if (o.alto != null) b.style.top = o.alto;
    if (o.destra != null) b.style.right = o.destra;
    b.title = o.titolo || 'menu';
    b.setAttribute('aria-label', o.titolo || 'menu');
    b.innerHTML = LINEE;
    if (!visto()) b.classList.add('mr-nuova');   // le prime volte pulsa piano, nient'altro
    b.addEventListener('click', function () { segnaVisto(); });
    (o.dentro || document.body).appendChild(b);
    if (o.tendina) tendina(b, o.tendina);
    if (o.sveglio) {   // compare solo mentre muovi il cursore o il dito; da fermo sparisce, con la rotellina sparisce subito
      b.classList.add('mr-sveglio'); var spegni = 0, sopra = false;
      var aperta = function () { var t = document.getElementById('mrTendina'), m = document.getElementById('menuR'); return (t && t.classList.contains('on')) || (m && m.classList.contains('on')); };
      var giu = function () { if (sopra || aperta()) { spegni = setTimeout(giu, 600); return; } b.classList.remove('mr-desta'); };
      var su = function () { b.classList.add('mr-desta'); clearTimeout(spegni); spegni = setTimeout(giu, 1800); };
      addEventListener('pointermove', function (e) { if (e.movementX || e.movementY || e.pointerType === 'touch') su(); }, { passive: true });
      addEventListener('touchstart', su, { passive: true }); addEventListener('touchmove', su, { passive: true });
      addEventListener('wheel', function () { if (sopra || aperta()) return; clearTimeout(spegni); b.classList.remove('mr-desta'); }, { passive: true });
      b.addEventListener('pointerenter', function () { sopra = true; }); b.addEventListener('pointerleave', function () { sopra = false; });
      b.addEventListener('focus', su);
    }
    return b;
  }

  /* LA TENDINA: i quattro siti, sotto la sfera. t: { base, qui, menu: funzione che apre il menu del sito, menuNome } */
  var QUATTRO = [
    { id: 'sito', nome: 'sito classico', href: 'sito.html' },
    { id: '2d', nome: 'sito 2D', href: 'museo.html' },
    { id: 'desktop', nome: 'sito desktop', href: 'desktop/index.html' },
    { id: '3d', nome: 'sito 3D', href: 'radio-kaoss.html' }
  ];
  var $t = null, tSfera = null;
  function chiudiTendina() {
    if (!$t || $t.hidden) return;
    $t.classList.remove('on');
    setTimeout(function () { if ($t && !$t.classList.contains('on')) $t.hidden = true; }, 160);
  }
  function posTendina() {
    if (!$t || $t.hidden || !tSfera) return;
    var r = tSfera.getBoundingClientRect();
    $t.style.top = Math.round(r.bottom + 8) + 'px';
    $t.style.right = Math.max(6, Math.round(innerWidth - r.right)) + 'px';
  }
  function tendina(b, t) {
    t = t || {};
    var base = t.base || '';
    b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      if ($t && !$t.hidden && tSfera === b) { chiudiTendina(); return; }
      apriTendina(b, base, t);
    });
  }
  function apriTendina(b, base, t) {
    if (!$t) {
      $t = document.createElement('div'); $t.id = 'mrTendina'; $t.hidden = true; $t.setAttribute('role', 'menu');
      document.body.appendChild($t);
      ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) { $t.addEventListener(ev, function (e) { if (e.key !== 'Escape') e.stopPropagation(); }, { passive: ev === 'wheel' || ev === 'touchstart' }); });
      document.addEventListener('pointerdown', function (e) { if ($t && !$t.hidden && !$t.contains(e.target) && e.target !== tSfera) chiudiTendina(); }, true);
      addEventListener('keydown', function (e) { if (e.key === 'Escape' && $t && !$t.hidden) { e.preventDefault(); e.stopImmediatePropagation(); chiudiTendina(); } }, true);
      addEventListener('resize', posTendina);   // non chiude: certe pagine mandano resize da sole, la si rimette sotto la sfera
    }
    tSfera = b;
    var h = QUATTRO.map(function (s) {
      var qui = s.id === t.qui;
      return '<button class="mt-voce' + (qui ? ' qui' : '') + '" role="menuitem" data-href="' + esc(base + s.href) + '">' + esc(s.nome) + (qui ? '<small>sei qui</small>' : '') + '</button>';
    }).join('');
    var extra = '';
    if (t.menu) extra += '<button class="mt-voce" role="menuitem" data-menu="1">' + esc(t.menuNome || 'menu') + '<small>' + esc(t.menuTasto || 'Esc') + '</small></button>';
    if (t.qui !== 'liminal') extra += '<button class="mt-voce" role="menuitem" data-href="' + esc(base + 'index.html') + '">\u2190 liminal.exe</button>';
    if (window.Profilo) extra += '<button class="mt-voce" role="menuitem" data-profilo="1">nome e lingua</button>';
    if (window.Consenso) extra += '<button class="mt-voce" role="menuitem" data-consenso="1">schermi e cookie</button>';
    $t.innerHTML = h + (extra ? '<div class="mt-sep"></div>' + extra : '');
    $t.querySelectorAll('.mt-voce').forEach(function (v) {
      v.addEventListener('click', function (e) {
        e.stopPropagation(); chiudiTendina();
        if (v.dataset.profilo) { window.Profilo.apri(); return; }
        if (v.dataset.consenso) { window.Consenso.apri(); return; }
        if (v.dataset.menu) { if (t.menu) t.menu(); return; }
        var href = v.dataset.href;
        if (t.vai) t.vai(href); else location.href = href;
      });
    });
    $t.hidden = false; posTendina();
    requestAnimationFrame(function () { $t.classList.add('on'); var f = $t.querySelector('.mt-voce:not(.qui)'); if (f) f.focus({ preventScroll: true }); });
  }

  /* gli altri siti: base = la strada fino alla cartella del sito ('' o '../'), qui = quale sei */
  function siti(base, qui) {
    base = base || '';
    return [
      { id: 'liminal', nome: 'liminal.exe', sub: 'l\'inizio: il computer, la scelta', href: base + 'index.html' },
      { id: 'sito', nome: 'il sito', sub: 'tutto in una pagina', href: base + 'sito.html' },
      { id: '2d', nome: 'il sito 2D', sub: 'il gioco: il museo da camminare', href: base + 'museo.html' },
      { id: '3d', nome: 'il sito 3D', sub: 'Radio KaOsS, le stanze', href: base + 'radio-kaoss.html' },
      { id: 'desktop', nome: 'il desktop', sub: 'le interfacce per i live', href: base + 'desktop/index.html' }
    ].map(function (s) { s.qui = s.id === qui; return s; });
  }
  function htmlSiti(base, qui) {
    return '<div class="mr-mete">' + siti(base, qui).map(function (s) {
      return '<button class="mr-meta' + (s.qui ? ' qui' : '') + '" data-href="' + esc(s.href) + '">' + esc(s.nome) + '<small>' + (s.qui ? 'sei qui' : esc(s.sub)) + '</small></button>';
    }).join('') + '</div>';
  }

  /* il menu di gioco.
     o: { titolo: 'PAUSA', dove: () => html, piede, voci: [{ id, nome, tasto, pagina(el) | azione() } | 'sep'],
          apre(), chiude(), prima: id della pagina che si apre }  */
  function finestra(o) {
    var el = document.createElement('div'); el.id = 'menuR'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'menu');
    el.innerHTML = '<div class="mr-col"><h1 class="mr-titolo"></h1><div class="mr-dove"></div><nav class="mr-voci"></nav><div class="mr-piede"></div></div><section class="mr-pann"></section>';
    document.body.appendChild(el);
    var $t = el.querySelector('.mr-titolo'), $d = el.querySelector('.mr-dove'), $v = el.querySelector('.mr-voci'), $p = el.querySelector('.mr-pann'), $f = el.querySelector('.mr-piede');
    var aperto = false, pagina = null;
    // i tasti e i tocchi dentro al menu non arrivano al gioco sotto
    el.addEventListener('keydown', function (e) { if (e.key !== 'Escape') e.stopPropagation(); });
    ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    // un clic sul fondo vuoto chiude
    el.addEventListener('click', function (e) { if (e.target === el) chiudi(); });

    /* «nome e lingua» sta in ogni menu, subito prima della riga che separa gli altri siti */
    function voci() {
      var L = (typeof o.voci === 'function' ? o.voci() : o.voci).slice(); if (!window.Profilo) return L;
      var i = L.lastIndexOf('sep'); L.splice(i < 0 ? L.length : i, 0, { id: 'profilo', nome: 'nome e lingua', pagina: function (el) { window.Profilo.riempi(el, { ricarica: o.ricarica }); } }); return L;
    }
    function disegnaVoci() {
      $v.innerHTML = voci().map(function (v) {
        if (v === 'sep') return '<div class="mr-sep"></div>';
        return '<button class="mr-voce' + (pagina === v.id ? ' on' : '') + '" data-v="' + esc(v.id) + '">' + esc(v.nome) + (v.tasto ? '<small>' + esc(v.tasto) + '</small>' : '') + '</button>';
      }).join('');
      $v.querySelectorAll('.mr-voce').forEach(function (b) {
        b.addEventListener('click', function () {
          var v = voci().filter(function (x) { return x.id === b.dataset.v; })[0]; if (!v) return;
          if (v.azione) { v.azione(); return; }
          mostra(v.id);
        });
        b.addEventListener('mouseenter', function () { b.focus({ preventScroll: true }); });
      });
    }
    function mostra(id) {
      var v = voci().filter(function (x) { return x.id === id; })[0];
      pagina = id; disegnaVoci();
      $p.innerHTML = ''; $p.classList.remove('vuoto');
      if (v && v.pagina) v.pagina($p); else $p.classList.add('vuoto');
      // i collegamenti agli altri siti, ovunque compaiano
      $p.querySelectorAll('[data-href]').forEach(function (b) { b.addEventListener('click', function () { vai(b.dataset.href); }); });
    }
    function vai(href) { chiudi(); if (o.vai) o.vai(href); else location.href = href; }
    function testata() { $t.textContent = o.titolo || 'MENU'; $d.innerHTML = o.dove ? o.dove() : ''; $f.textContent = o.piede || 'Esc · chiude'; }
    addEventListener('profilo', function () { if (aperto) { testata(); disegnaVoci(); } });   // cambiati il nome o la lingua: il menu si riscrive
    function apri(pg) {
      if (aperto) { if (pg) mostra(pg); return; }
      aperto = true; segnaVisto();
      testata();
      el.hidden = false; mostra(pg || o.prima || (voci()[0] && voci()[0].id));
      requestAnimationFrame(function () { el.classList.add('on'); });
      var b = $v.querySelector('.mr-voce'); if (b) b.focus({ preventScroll: true });
      if (o.apre) o.apre();
    }
    function chiudi() {
      if (!aperto) return;
      aperto = false; el.classList.remove('on');
      setTimeout(function () { if (!aperto) el.hidden = true; }, 220);
      if (o.chiude) o.chiude();
    }
    addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !aperto) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var prima = o.prima || (voci()[0] && voci()[0].id);
      if (pagina !== prima && innerWidth > 760) mostra(prima); else chiudi();
    }, true);
    return { apri: apri, chiudi: chiudi, mostra: mostra, vai: vai, get aperto() { return aperto; }, el: el };
  }

  window.MenuRosso = { sfera: sfera, tendina: tendina, chiudiTendina: chiudiTendina, finestra: finestra, siti: siti, htmlSiti: htmlSiti, esc: esc };
})();
