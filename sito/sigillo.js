/* sito/sigillo.js — il SIGILLO di Emanuele (il cerchio aperto con le due gambe e l'arco
   che le lega, disegnato a mano sopra il nome) e, dietro a tutto il sito, i SIMBOLI.
   I simboli esoterici rossi cadono piano dall'alto e vanno a posarsi lungo il disegno del
   sigillo, grande, nello sfondo: lo compongono un pezzo alla volta. Quando e' finito resta
   un attimo, poi si sfalda e ricomincia. Sta sopra gli sfondi neri delle sezioni ma in
   «screen», molto tenue: si vede nel nero, non sporca le scritte. Non si tocca.
   window.Sigillo.svg(size) da' il sigillo come SVG (lo usa il nome nell'apertura). */
(function () {
  'use strict';
  /* il sigillo: tre tratti, in coordinate 0..100 (larghezza) x 0..110 */
  var TRATTI = [
    function (u) { var a = 2.05 + u * 5.55; return [50 + Math.cos(a) * 30, 42 + Math.sin(a) * 30]; },   // il cerchio, aperto in basso a sinistra
    function (u) { return [43 + u * 1.5, 46 + u * 46]; },                                              // la gamba sinistra
    function (u) { return [57 + u * 1.2, 50 + u * 50]; },                                              // la gamba destra, piu' lunga
    function (u) { var x = 32 + u * 32; return [x, 62 + Math.sin(u * Math.PI) * 15]; }                 // l'arco che le lega
  ];
  var PESI = [0.5, 0.17, 0.18, 0.15];
  window.Sigillo = {
    svg: function (cls) {
      return '<svg class="' + (cls || '') + '" viewBox="0 0 100 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M 36.3 68.2 A 30 30 0 1 1 63.5 68.8" stroke-width="5.2"/>' +
        '<path d="M 43 46 L 44.5 92" stroke-width="4.2"/>' +
        '<path d="M 57 50 L 58.2 100" stroke-width="4.2"/>' +
        '<path d="M 32 62 Q 48 92 64 62" stroke-width="3.6"/></svg>';
    }
  };

  var GLIFI = '☉☽♁♃♄☿♀♂⊕⍟✠☩ᛟᚦᛉᚱᛞ⛧△▽⊗☍☌⚸∴⌖ᛝᚹ'.split('');
  var piano = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas'); cv.id = 'sigilli';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;mix-blend-mode:screen;opacity:.42';
  var g = cv.getContext('2d'), W = 0, H = 0, dpr = 1, posti = [], cadenti = [], fase = 0, t0 = performance.now();
  function misura() {
    dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* i posti sul sigillo grande, al centro dello schermo */
    var s = Math.min(W, H) * 0.0072, ox = W / 2 - 50 * s, oy = H / 2 - 55 * s, n = Math.round(Math.min(W, H) / 5.5);
    posti = [];
    for (var k = 0; k < TRATTI.length; k++) {
      var m = Math.max(6, Math.round(n * PESI[k]));
      for (var j = 0; j < m; j++) { var p = TRATTI[k](j / (m - 1)); posti.push({ x: ox + p[0] * s, y: oy + p[1] * s, preso: false }); }
    }
    cadenti = []; fase = 0;
  }
  function nuovo() {
    var liberi = posti.filter(function (p) { return !p.preso; });
    if (!liberi.length) return null;
    var dest = liberi[(Math.random() * liberi.length) | 0]; dest.preso = true;
    return { x: dest.x + (Math.random() - 0.5) * W * 0.5, y: -30 - Math.random() * 200, dx: dest.x, dy: dest.y, v: 0, g: GLIFI[(Math.random() * GLIFI.length) | 0], f: 9 + Math.random() * 7, r: Math.random() * 6.28, fermo: false, a: 0.35 + Math.random() * 0.5 };
  }
  var ultimo = performance.now(), nasce = 0, pieno = 0;
  function frame(ora) {
    var dt = Math.min(0.05, (ora - ultimo) / 1000); ultimo = ora;
    g.clearRect(0, 0, W, H);
    if (fase === 0) {   /* si compone */
      nasce -= dt; if (nasce <= 0) { nasce = 0.09; var c = nuovo(); if (c) cadenti.push(c); else { fase = 1; pieno = 0; } }
    } else if (fase === 1) { pieno += dt; if (pieno > 4) fase = 2; }
    else if (fase === 2) { pieno += dt; if (pieno > 7.5) { posti.forEach(function (p) { p.preso = false; }); cadenti = []; fase = 0; } }
    for (var i = 0; i < cadenti.length; i++) {
      var p = cadenti[i];
      if (fase === 2) { p.y += (p.v += 120 * dt) * dt; p.a *= 0.985; }   /* si sfalda: cadono via */
      else if (!p.fermo) {
        var k = Math.min(1, dt * 1.6);
        p.y += (40 + Math.max(0, p.dy - p.y) * 0.9) * dt; p.x += (p.dx - p.x) * k * 0.9;
        if (p.y >= p.dy - 0.5) { p.y = p.dy; p.x = p.dx; p.fermo = true; }
      }
      var luce = p.fermo && fase === 1 ? 0.25 + 0.2 * Math.sin(ora / 300 + i) : 0;
      g.font = p.f + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(210,30,24,' + Math.min(1, p.a + luce).toFixed(3) + ')';
      g.fillText(p.g, p.x, p.y);
    }
    if (!piano) requestAnimationFrame(frame);
  }
  function parti() { document.body.appendChild(cv); misura(); addEventListener('resize', misura); requestAnimationFrame(frame); }
  /* lo sfondo con i simboli che cadono e' spento: resta solo il sigillo sopra il nome */
})();
