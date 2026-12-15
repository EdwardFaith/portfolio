/* ============================================================
   L'INTERFACCIA — i comandi intorno al montatore:
   formato, testo della canzone, progetti (salva / apri), esportazione mp4.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var $ = function (id) { return document.getElementById(id); };
  function di(s) { var st = $('stato'); if (st) st.textContent = s; }

  // ---- il formato ----
  var fsel = $('formato');
  if (fsel) {
    try { var f0 = localStorage.getItem('montatore-formato'); if (f0) fsel.value = f0; } catch (e) { }
    fsel.onchange = function () {
      if (window.Esporta && Esporta.inCorso()) { fsel.value = M.formatoOra(); return; }
      M.formato(fsel.value); try { localStorage.setItem('montatore-formato', fsel.value); } catch (e) { }
    };
    if (fsel.value !== M.formatoOra()) M.formato(fsel.value);
  }

  // ---- il testo ----
  var fT = $('f-testo'), ta = $('t-testo'), cm = $('t-mostra');
  if (cm) { cm.checked = M.mostraTesto(); cm.onchange = function () { M.mostraTesto(cm.checked); }; }
  $('b-testo').onclick = function () {
    var tr = M.traccia(); ta.value = tr ? (tr.testoGrezzo || '') : '';
    ta.placeholder = tr ? 'incolla qui il testo della canzone' : 'carica prima una traccia';
    fT.classList.toggle('on');
  };
  $('t-chiudi').onclick = function () { fT.classList.remove('on'); };
  $('t-allinea').onclick = function () {
    var tr = M.traccia(); if (!tr || !tr.an) { di('carica prima una traccia'); return; }
    M.testo(ta.value);
    var n = tr.testo ? tr.testo.length : 0;
    di(n ? n + ' righe messe a tempo sulla voce' : 'nessuna riga');
    if (n && cm && !cm.checked) { cm.checked = true; M.mostraTesto(true); }
  };

  // ---- i progetti ----
  $('b-salva').onclick = function () { if (window.Progetto && Progetto.salva()) di('progetto salvato (e scaricato come .montaggio.json)'); };
  $('f-progetto').onchange = function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    Progetto.apri(f, di); e.target.value = '';
  };

  // ---- l'esportazione ----
  var fE = $('f-esporta'), barra = $('barra-esp').firstElementChild, est = $('e-stato');
  $('b-esporta').onclick = function () {
    var mis = M.esportazione.misure();
    est.textContent = window.VideoEncoder ? 'formato ' + mis[0] + '×' + mis[1] + ' · H.264' : 'questo browser non puo\' esportare: serve Chrome o Edge (oppure usa ● rec)';
    fE.classList.add('on');
  };
  $('e-chiudi').onclick = function () { if (!Esporta.inCorso()) fE.classList.remove('on'); };
  $('e-ferma').onclick = function () { Esporta.ferma(); };
  $('e-via').onclick = function () {
    if (Esporta.inCorso()) return;
    var mis = M.esportazione.misure(), q = +$('e-q').value, fps = +$('e-fps').value;
    var br = Math.round(mis[0] * mis[1] * fps * 0.18 * q);   // ~ 10 Mbit a 1080p30 "alta"
    var inizio = Date.now();
    $('e-via').disabled = true; barra.style.width = '0';
    Esporta.via({ fps: fps, bitrate: Math.max(2e6, Math.min(40e6, br)), nome: M.formatoOra() }, function (p) {
      barra.style.width = (p * 100).toFixed(1) + '%';
      var pass = (Date.now() - inizio) / 1000, resto = p > 0.02 ? pass / p - pass : 0;
      est.textContent = 'esporto… ' + Math.round(p * 100) + '%' + (resto ? ' · mancano circa ' + (resto > 90 ? Math.round(resto / 60) + ' min' : Math.round(resto) + ' s') : '');
    }, function (msg) { est.textContent = msg; $('e-via').disabled = false; if (/^fatto/.test(msg)) barra.style.width = '100%'; });
  };

  // i bottoni che servono una traccia
  function aggiorna() { var tr = M.traccia(), ok = !!(tr && tr.an); $('b-salva').disabled = !ok; $('b-esporta').disabled = !ok; }
  M.ascolta(aggiorna); aggiorna();
  document.addEventListener('keydown', function (e) {
    if (e.target && /TEXTAREA|INPUT|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Escape') { fT.classList.remove('on'); if (!Esporta.inCorso()) fE.classList.remove('on'); if (window.Timeline) Timeline.chiudi(); }
  });
})();
