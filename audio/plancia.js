/* ============================================================
   LA PLANCIA: mette in ordine i comandi.
   Ogni pannello (MUSICA, VOCE, VIDEO) diventa una fila di schede:
   un titolo, una riga che dice a cosa serve, i comandi. Le schede
   stanno su piu' colonne, cosi' si vede tutto senza scorrere troppo.
   Gira per ultimo, quando tutti gli altri hanno messo i loro comandi.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE;
  function carta(titolo) { var c = document.createElement('div'); c.className = 'carta'; if (titolo) c.appendChild(titolo); return c; }
  function sola(el) { return el.tagName === 'DETAILS' || el.tagName === 'SECTION' || /(^| )(ripresa|sub-blocco|host|fxlive)( |$)/.test(el.className || ''); }
  // ogni gruppo di comandi: un titolo (h4) e quello che segue, finche' non arriva un altro titolo
  document.querySelectorAll('.pannello:not(.libero)').forEach(function (P) {
    var figli = Array.prototype.slice.call(P.children), ora = null, carte = [];
    figli.forEach(function (el) {
      if (el.classList && el.classList.contains('carta')) { carte.push(el); ora = null; return; }
      if (sola(el)) { var c = carta(); c.appendChild(el); carte.push(c); ora = null; if (el.tagName === 'DETAILS') el.open = true; return; }
      if (el.tagName === 'H4') { ora = carta(el); carte.push(ora); return; }
      if (!ora) { ora = carta(); carte.push(ora); }
      ora.appendChild(el);
    });
    // subito in pagina (in una colonna): i comandi devono esistere sempre, anche nei pannelli nascosti
    P.innerHTML = ''; P._carte = carte; P._n = 0;
    var c0 = document.createElement('div'); c0.className = 'colonna'; P.appendChild(c0); carte.forEach(function (c) { c0.appendChild(c); });
  });
  // le schede in colonne: ognuna va nella colonna piu' corta (in ordine), il pannello scorre in giu'
  var LARGA = 350;
  /* l'ordine delle schede della MUSICA: prima la regia e le sue impostazioni (con l'orchestra: le inquadrature;
     solo visual: i disegni e i simboli), poi lo stile e le canzoni, e solo dopo gli effetti e il resto */
  function titoloCarta(c) { var t = c.querySelector('h4, summary'); return t ? t.textContent.replace(/\s+/g, ' ').trim().toUpperCase() : ''; }
  function regiaOra() { var b = document.querySelector('#regia2 button.on'); return b ? b.dataset.r : 'musica'; }
  var ORDINE = {
    musica: ['LA REGIA', 'DA SCARICARE', 'LE VISUAL (', 'LE INQUADRATURE', 'LO STILE DEL MONTAGGIO', 'LE CANZONI', 'IN CODA', 'GLI EFFETTI DAL VIVO', 'I DISEGNI', 'LE VISUAL IN SIMBOLI', 'GLI EFFETTI AUTOMATICI'],
    video: ['LA REGIA', 'LE VISUAL (', 'DA SCARICARE', 'I DISEGNI', 'LE VISUAL IN SIMBOLI', 'LO STILE DEL MONTAGGIO', 'LE CANZONI', 'IN CODA', 'GLI EFFETTI DAL VIVO', 'GLI EFFETTI AUTOMATICI']
  };
  function ordinate(P) {
    if (P.id !== 'p-musica') return P._carte;
    var L = ORDINE[regiaOra()] || ORDINE.musica;
    var pos = function (c) { var t = titoloCarta(c); for (var i = 0; i < L.length; i++) if (t.indexOf(L[i]) === 0) return i; return L.length; };
    return P._carte.map(function (c, i) { return { c: c, p: pos(c), i: i }; }).sort(function (a, b) { return a.p - b.p || a.i - b.i; }).map(function (x) { return x.c; });
  }
  function impagina(P) {
    if (!P._carte) return;
    var w = P.clientWidth - 32; if (w <= 0) return;
    var n = Math.max(1, Math.min(4, Math.floor((w + 14) / (LARGA + 14)))), chiave = n + (P.id === 'p-musica' ? regiaOra() : '');
    if (P._n === chiave) return;
    P._n = chiave;
    if (P.id === 'p-musica') {   // con l'orchestra le inquadrature si vedono subito; solo visual: la loro scheda sparisce
      var di = document.getElementById('dt-inq'), ca = di && di.closest('.carta');
      if (ca) ca.style.display = regiaOra() === 'musica' ? '' : 'none';
    }
    var col = []; for (var i = 0; i < n; i++) { var c = document.createElement('div'); c.className = 'colonna'; col.push(c); }
    var vecchie = Array.prototype.slice.call(P.children);
    col.forEach(function (c) { P.appendChild(c); });
    ordinate(P).forEach(function (c) {
      var corta = col[0]; col.forEach(function (k) { if (k.offsetHeight < corta.offsetHeight) corta = k; });
      corta.appendChild(c);   // si sposta (non si ricrea): i comandi restano gli stessi
    });
    vecchie.forEach(function (v) { v.remove(); });
  }
  function tutte() { document.querySelectorAll('.pannello.on').forEach(function (P) { P._n = 0; impagina(P); }); }
  addEventListener('resize', function () { document.querySelectorAll('.pannello.on').forEach(impagina); });
  /* LE VISUAL stanno dappertutto (MUSICA e VOCE): e' una scheda sola, che si sposta nel pannello che hai aperto */
  var VIS = (document.getElementById('dt-visual') || {}).closest ? document.getElementById('dt-visual').closest('.carta') : null;
  function visualQui() {
    var P = document.querySelector('.pannello.on'); if (!VIS || !P || (P.id !== 'p-musica' && P.id !== 'p-voce') || VIS._in === P) return;
    ['p-musica', 'p-voce'].forEach(function (id) { var Q = document.getElementById(id); if (Q && Q._carte) Q._carte = Q._carte.filter(function (c) { return c !== VIS; }); });
    var k = P._carte.findIndex(function (c) { return /^LA RIPRESA/.test(titoloCarta(c)); });
    P._carte.splice(k + 1, 0, VIS); VIS._in = P; P._n = 0;
  }
  var primaP = document.getElementById('p-musica'); if (VIS) VIS._in = primaP;
  // quando cambia la sezione il pannello nuovo si impagina appena si vede
  new MutationObserver(function () { visualQui(); document.querySelectorAll('.pannello.on').forEach(function (P) { impagina(P); }); })
    .observe(document.getElementById('ins'), { attributes: true, subtree: true, attributeFilter: ['class'] });
  tutte();
  setTimeout(tutte, 600);   // le schede che si riempiono dopo (le liste) cambiano altezza: si rifa' una volta
  /* LE TENDINE: ogni scheda si apre e si chiude toccando il titolo. Aperte solo quelle che servono subito
     (la regia e le sue impostazioni, le canzoni; la ripresa e la musica per la voce; la scaletta per gli spot).
     Quello che apri o chiudi tu resta cosi' anche la volta dopo. */
  var APERTE = {
    'p-musica': ['LA REGIA', 'LE VISUAL (', 'DA SCARICARE', 'LE INQUADRATURE', 'LE CANZONI', 'IN CODA'].concat(regiaOra() === 'video' ? ['LE VISUAL IN SIMBOLI'] : []),
    'p-voce': ['LA RIPRESA', 'LE VISUAL (', 'GLI EFFETTI DELLA VOCE', 'PREPARA LA MUSICA', 'RADIO KAOSS', 'LA MUSICA DELLA HOST'],
    'p-video': ['LA RIPRESA', 'IN SCALETTA', 'AGGIUNGI']
  };
  var tend = {}; try { tend = JSON.parse(localStorage.getItem('montatore-tendine') || '{}'); } catch (e) { }
  function metti(card, ttl, aperta) {
    card.classList.toggle('chiusa', !aperta); ttl.classList.toggle('ttl-chiuso', !aperta);
    if (ttl.tagName === 'SUMMARY') { ttl.parentElement.open = aperta; return; }
    for (var el = ttl; el && el !== card; el = el.parentElement)
      Array.prototype.forEach.call(el.parentElement.children, function (s) { if (s !== el) s.classList.toggle('via', !aperta); });
  }
  document.querySelectorAll('.pannello:not(.libero)').forEach(function (P) {
    (P._carte || []).forEach(function (card) {
      var ttl = card.querySelector('h4, summary'); if (!ttl) return;
      var t = titoloCarta(card), k = P.id + '|' + t;
      var def = (APERTE[P.id] || []).some(function (x) { return t.indexOf(x) === 0; });
      ttl.classList.add('ttl');
      metti(card, ttl, tend[k] != null ? tend[k] : def);
      ttl.addEventListener('click', function (e) {
        e.preventDefault();
        var ap = card.classList.contains('chiusa');
        metti(card, ttl, ap); tend[k] = ap;
        try { localStorage.setItem('montatore-tendine', JSON.stringify(tend)); } catch (er) { }
        // le schede NON si rimettono in colonna: spostarle accorcia la pagina per un attimo e la riporta in cima.
        // Quello che apri resta dove l'hai toccato.
      });
    });
  });
  tutte();
  // sopra lo schermo: cosa c'e' in onda adesso (sezione, fuori onda, video), sempre in vista
  var scena = document.getElementById('scena');
  if (scena && M) {
    var io = document.createElement('div'); io.id = 'in-onda'; scena.appendChild(io);
    var prima = '';
    setInterval(function () {
      var m = M.modo(), sp = M.spot && M.spot.ora && M.spot.ora(), off = M.fuoriOnda && M.fuoriOnda();
      var parti = [];
      if (off) parti.push(['● FUORI ONDA', 1]);
      else parti.push([m === 'voce' ? 'IN ONDA · VOCE' : m === 'musica' ? 'IN ONDA · MUSICA' : 'IN ONDA · SOLO VISUAL', 1]);
      if (sp) parti.push(['VIDEO: ' + sp.nome.slice(0, 24), 0]);
      var h = parti.map(function (p) { return '<span' + (p[1] ? ' class="rosso"' : '') + '>' + p[0].replace(/</g, '&lt;') + '</span>'; }).join('');
      if (h !== prima) { io.innerHTML = h; prima = h; }
    }, 300);
  }
  // le sezioni anche dalla tastiera: F1 musica, F2 voce, F3 video
  addEventListener('keydown', function (e) {
    var k = { F1: 'musica', F2: 'voce', F3: 'video' }[e.key]; if (!k) return;
    var b = document.querySelector('#modi button[data-p="' + k + '"]'); if (b) { e.preventDefault(); b.click(); }
  });
  var tit = { musica: 'F1', voce: 'F2', video: 'F3' };
  document.querySelectorAll('#modi button').forEach(function (b) { b.title = (b.title ? b.title + ' · ' : '') + 'tasto ' + tit[b.dataset.p]; });
  setTimeout(function () { try { dispatchEvent(new Event('resize')); } catch (e) { } }, 50);
})();
