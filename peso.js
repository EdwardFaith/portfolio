/* =========================================================
   IL PESO — quanto puo' reggere questo computer. Uno solo per tutto il sito,
   in cima al <head>, prima di ogni altra cosa.

   Un fisso con una scheda da gioco e un portatile con la grafica integrata sono
   due mondi: prima il sito dava a tutti e due la versione piu' pesante, e solo
   dopo provava a scendere. Qui si guarda la scheda video e si parte giusti:
     forte    scheda dedicata (GeForce, Radeon RX, Arc, Apple M)
     debole   grafica integrata (Intel, Radeon dentro al processore) o sconosciuta
     senza    niente scheda: i conti li fa il processore (accelerazione spenta)
     tel      telefoni e tablet: decide ogni pagina, come ha sempre fatto

   Peso.classe                 una di queste quattro
   Peso.densita(w, h, max, q)  quanti pixel veri per ogni punto, senza passare il tetto (q: moltiplica il tetto)
   Peso.passo()                { k } un regolatore: si chiama giro(ora) a ogni disegno, torna true quando k cambia
   html.peso-debole / .peso-senza  per i fogli di stile
   ?peso=forte|debole|senza    per provare

   E gli schermi veloci: a 144 o 240 Hz il sito faceva i conti 144 o 240 volte al
   secondo per far vedere le stesse cose. Qui ogni animazione gira a circa 60.
   ========================================================= */
(function () {
  'use strict';
  if (window.Peso) return;
  var h = document.documentElement, CHIAVE = 'eb.peso.v1', tel = false, classe = '', nome = '';
  try { tel = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(hover: none) and (pointer: coarse)').matches; } catch (e) { /* niente */ }

  function scheda() {   // il nome della scheda: si chiede una volta, poi si ricorda
    try { var r = JSON.parse(localStorage.getItem(CHIAVE) || 'null'); if (r && r.ua === navigator.userAgent && Date.now() - r.t < 6048e5) return r.n; } catch (e) { /* niente */ }
    var n = '';
    try {
      var g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' });
      if (!g) n = 'nessuna';
      else { var x = g.getExtension('WEBGL_debug_renderer_info'); n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ''); var l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); }
    } catch (e) { n = ''; }
    try { localStorage.setItem(CHIAVE, JSON.stringify({ ua: navigator.userAgent, t: Date.now(), n: n })); } catch (e) { /* niente */ }
    return n;
  }
  if (tel) classe = 'tel';
  else {
    nome = scheda();
    classe = /swiftshader|llvmpipe|softpipe|basic render|software|nessuna/i.test(nome) ? 'senza'
      : /RTX|GTX\s*(9[6-9]\d|1\d{3})|Quadro (RTX|P[2-9])|Radeon.*(RX\s*[5-9]|Pro [5-9W]|VII)|\bArc\b.*[AB]\d{3}|Apple M\d/i.test(nome) ? 'forte' : 'debole';
  }
  var q = (location.search.match(/[?&]peso=(forte|debole|senza)\b/) || [])[1];
  try { if (q) sessionStorage.setItem('eb.peso.prova', q); q = q || sessionStorage.getItem('eb.peso.prova'); } catch (e) { /* niente */ }
  if (q) classe = q;
  if (classe === 'debole' || classe === 'senza') h.classList.add('peso-' + classe, 'peso-leggero');

  var TETTO = { forte: 2100000, debole: 1050000, senza: 360000, tel: 2600000 }[classe];

  /* ---- gli schermi veloci: si passa un fotogramma ogni tanti ---- */
  var nat = window.requestAnimationFrame.bind(window), natVia = window.cancelAnimationFrame.bind(window), ogni = 1, coda = [], gira = false, n = 0, id = 1e9;
  function pompa(t) {
    if (!coda.length) { gira = false; return; }
    nat(pompa); if (++n % ogni) return;
    var c = coda; coda = [];
    for (var i = 0; i < c.length; i++) if (c[i].f) try { c[i].f(t); } catch (e) { (window.reportError || function (x) { setTimeout(function () { throw x; }); })(e); }
  }
  window.requestAnimationFrame = function (f) {
    if (ogni === 1) return nat(f);
    coda.push({ f: f, id: ++id }); if (!gira) { gira = true; nat(pompa); } return id;
  };
  window.cancelAnimationFrame = function (k) { if (k > 1e9) { for (var i = 0; i < coda.length; i++) if (coda[i].id === k) coda[i].f = null; } else natVia(k); };
  // quanto va veloce lo schermo: conta il ritmo dei fotogrammi piu' corti (quelli lunghi sono colpa del disegno)
  (function () {
    var P = [], u = 0, giri = 0;
    function conta(t) {
      if (u && t - u > 1) P.push(t - u); u = t;
      if (P.length < 50) { nat(conta); return; }
      P.sort(function (a, b) { return a - b; }); var hz = 1000 / P[8]; P = []; u = 0;
      if (hz > 95 && hz < 500) { ogni = Math.max(1, Math.round(hz / 60)); Peso.schermo = Math.round(hz); }
      else if (++giri < 6) setTimeout(function () { nat(conta); }, 2500);
    }
    nat(conta);
  })();

  var Peso = window.Peso = {
    classe: classe, scheda: nome, tel: classe === 'tel', forte: classe === 'forte', leggero: classe === 'debole' || classe === 'senza', senza: classe === 'senza', schermo: 60,
    densita: function (w, h, max, quota) { return Math.max(0.3, Math.min(window.devicePixelRatio || 1, max || 2, Math.sqrt(TETTO * (quota || 1) / Math.max(1, w * h)))); },
    /* il regolatore: se i fotogrammi arrivano tardi scende in fretta, se va liscio risale piano (due volte al massimo) */
    passo: function (o) {
      o = o || {}; var min = o.min || 0.5, k = 1, somma = 0, conto = 0, u = 0, lisci = 0, salite = 0, da = performance.now() + (o.aspetta || 2500), io;
      try { k = Math.max(min, Math.min(1, +sessionStorage.getItem('eb.peso.' + o.nome) || 1)); } catch (e) { /* niente */ }
      return io = {
        k: k, giro: function (t) {
          var d = t - u; u = t; if (d > 400 || d <= 0 || performance.now() < da) return false;   // scheda nascosta, o si sta ancora caricando
          somma += d; if (++conto < 40 && somma < 1400) return false;
          var m = somma / conto, v = io.k; somma = conto = 0;
          if (m > 21) { io.k = Math.max(min, v * (m > 45 ? 0.66 : m > 28 ? 0.8 : 0.9)); lisci = 0; if (salite) salite = 2; }
          else if (m < 17.6 && v < 1 && salite < 2 && ++lisci > 7) { io.k = Math.min(1, v * 1.12); salite++; lisci = 0; }
          if (Math.abs(io.k - v) < 0.01) return false;
          try { if (o.nome) sessionStorage.setItem('eb.peso.' + o.nome, io.k.toFixed(3)); } catch (e) { /* niente */ }
          return true;
        }
      };
    }
  };

  /* la memoria: quello che non cambia (i file con ?v=, le librerie) si tiene sul computer. La seconda visita non riscarica niente */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) addEventListener('load', function () {
    var io = document.querySelector('script[src*="peso.js"]'); if (!io) return;
    setTimeout(function () { navigator.serviceWorker.register(new URL('memoria.js', io.src).href).catch(function () { /* senza, va come prima */ }); }, 4000);
  });
})();
