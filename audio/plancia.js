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
  document.querySelectorAll('.pannello').forEach(function (P) {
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
  function impagina(P) {
    if (!P._carte) return;
    var w = P.clientWidth - 32; if (w <= 0) return;
    var n = Math.max(1, Math.min(4, Math.floor((w + 14) / (LARGA + 14))));
    if (P._n === n) return;
    P._n = n;
    var col = []; for (var i = 0; i < n; i++) { var c = document.createElement('div'); c.className = 'colonna'; col.push(c); }
    var vecchie = Array.prototype.slice.call(P.children);
    col.forEach(function (c) { P.appendChild(c); });
    P._carte.forEach(function (c) {
      var corta = col[0]; col.forEach(function (k) { if (k.offsetHeight < corta.offsetHeight) corta = k; });
      corta.appendChild(c);   // si sposta (non si ricrea): i comandi restano gli stessi
    });
    vecchie.forEach(function (v) { v.remove(); });
  }
  function tutte() { document.querySelectorAll('.pannello.on').forEach(function (P) { P._n = 0; impagina(P); }); }
  addEventListener('resize', function () { document.querySelectorAll('.pannello.on').forEach(impagina); });
  // quando cambia la sezione il pannello nuovo si impagina appena si vede
  new MutationObserver(function () { document.querySelectorAll('.pannello.on').forEach(function (P) { impagina(P); }); })
    .observe(document.getElementById('ins'), { attributes: true, subtree: true, attributeFilter: ['class'] });
  tutte();
  setTimeout(tutte, 600);   // le schede che si riempiono dopo (le liste) cambiano altezza: si rifa' una volta
  // le schede pesanti si possono chiudere (restano chiuse quelle che chiudi)
  var chiuse = {}; try { chiuse = JSON.parse(localStorage.getItem('montatore-chiuse') || '{}'); } catch (e) { }
  document.querySelectorAll('.carta > details').forEach(function (d) {
    var k = (d.querySelector('summary') || {}).textContent || ''; if (chiuse[k]) d.open = false;
    d.addEventListener('toggle', function () { chiuse[k] = !d.open; try { localStorage.setItem('montatore-chiuse', JSON.stringify(chiuse)); } catch (e) { } });
  });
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
