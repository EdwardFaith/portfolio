/* ============================================================
   L'INTERFACCIA — tutto quello che sta intorno al monitor:
   le schede (regia, effetti, disegni, live e voce), il trasporto,
   i progetti, l'esportazione, il secondo schermo.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var $ = function (id) { return document.getElementById(id); };
  function di(s) { var st = $('stato'); if (st) st.textContent = s; }
  function tc(t, conFot) { t = Math.max(0, t || 0); var s = Math.floor(t), f = Math.floor((t - s) * 30); function p2(n) { return ('0' + n).slice(-2); } return p2(Math.floor(s / 60)) + ':' + p2(s % 60) + (conFot ? ':' + p2(f) : ''); }
  function salva(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  // ---------------- le schede ----------------
  var schede = document.querySelectorAll('#schede button');
  function apriScheda(n) {
    schede.forEach(function (b) { b.classList.toggle('on', b.dataset.s === n); });
    document.querySelectorAll('.scheda').forEach(function (s) { s.classList.toggle('on', s.id === 's-' + n); });
    salva('montatore-scheda', n);
  }
  schede.forEach(function (b) { b.onclick = function () { apriScheda(b.dataset.s); }; });
  if (leggi('montatore-scheda') && $('s-' + leggi('montatore-scheda'))) apriScheda(leggi('montatore-scheda'));

  // ---------------- caricare: un clic sul vuoto, il trascinamento ----------------
  $('vuoto').onclick = function () { if (!$('vuoto').classList.contains('ascolta')) $('file').click(); };
  var dentro = 0;
  addEventListener('dragenter', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { dentro++; document.body.classList.add('trascina'); } });
  addEventListener('dragleave', function () { dentro = Math.max(0, dentro - 1); if (!dentro) document.body.classList.remove('trascina'); });
  addEventListener('drop', function () { dentro = 0; document.body.classList.remove('trascina'); if (M.inLive()) { M.fermaLive(); aggiornaLive(); } }, true);
  $('file').addEventListener('change', function () { if (M.inLive()) { M.fermaLive(); aggiornaLive(); } }, true);

  // ---------------- lo stile ----------------
  var DESCR = {
    auto: ['automatico', 'lo sceglie l\'ascolto dal tipo di musica'],
    quieto: ['quieto', 'leggero: tagli lunghi, solo un lampo di glitch nei passaggi, effetti solo nei drop'],
    melodico: ['melodico', 'segue la voce, cambi morbidi, radio nei drop'],
    groove: ['groove', 'sul rullante, fette e blocchi, radio ovunque'],
    dritto: ['dritto', 'sulla cassa in quattro, mosaici e strisce'],
    veloce: ['veloce', 'tagli a ogni colpo, esplosioni, tutto acceso'],
    pesante: ['pesante', 'distorsione, risucchi, vortici, il drop che spacca']
  };
  var boxStili = $('stili');
  function stili() {
    var ora = M.stile();
    boxStili.innerHTML = '';
    ['auto'].concat(Object.keys(M.STILI)).forEach(function (k) {
      var b = document.createElement('button'), d = DESCR[k] || [k, ''];
      b.className = (k === 'auto' ? 'auto ' : '') + (k === ora ? 'on' : '');
      b.innerHTML = d[0].toUpperCase() + '<small>' + d[1] + '</small>';
      b.onclick = function () { M.stile(k); stili(); };
      boxStili.appendChild(b);
    });
  }
  stili();
  $('r-rigenera').onclick = function () { if (M.traccia() && !M.inLive()) M.ripianifica(); };
  $('r-tutto').onclick = function () { if (M.traccia() && !M.inLive()) M.rigeneraTutto(); };

  // ---------------- gli effetti ----------------
  var COLFX = { feedback: '#c9a227', datamosh: '#9c27b0', slitscan: '#26a6c9', profondita: '#e6e0d6', quattro: '#ff5a3c', nove: '#ff8a3c', rotazione: '#3cc98a', caleido: '#e04ad0', specchio: '#7a8cff', tunnel: '#3c9cff', onda: '#2ad4c9', negativo: '#ffffff', strobo: '#ffe14a' };
  var tutti = $('fx-tutti'); tutti.value = Math.round(M.intensita('tutti') * 100);
  tutti.oninput = function () { M.intensita('tutti', tutti.value / 100); };
  var lf = $('fx-lista');
  M.NOMI_FX.forEach(function (m) {
    var r = document.createElement('div'); r.className = 'fxr' + (M.acceso('fx:' + m) ? '' : ' spento');
    var id = 'fx-c-' + m;
    r.innerHTML = '<input type="checkbox" id="' + id + '"' + (M.acceso('fx:' + m) ? ' checked' : '') + '>' +
      '<label for="' + id + '"><span class="pallino" style="display:inline-block;background:' + (COLFX[m] || '#888') + ';margin-right:6px"></span>' + m + '<small>' + (M.DESCR_FX[m] || '') + '</small></label>' +
      '<input type="range" min="0" max="150" value="' + Math.round(M.intensita(m) * 100) + '" title="quanto forte">';
    var c = r.querySelector('input[type=checkbox]'), s = r.querySelector('input[type=range]');
    c.onchange = function () { r.classList.toggle('spento', !c.checked); M.accendi('fx:' + m, c.checked); };
    s.oninput = function () { M.intensita(m, s.value / 100); };
    lf.appendChild(r);
  });

  // ---------------- i disegni ----------------
  var gd = $('d-griglia'), bottoni = {};
  function disegni() {
    gd.innerHTML = ''; bottoni = {};
    [{ n: 'radio', nome: '◉ ' + (M.RADIO && M.RADIO.nome || 'Radio KaOsS live') }].concat(M.disegni()).forEach(function (d) {
      var b = document.createElement('button'); b.textContent = d.nome; b.title = d.nome + (d.umore ? ' · ' + d.umore : '');
      b.className = M.acceso(d.n) ? 'on' : '';
      b.onclick = function () { var v = !M.acceso(d.n); M.accendi(d.n, v); b.classList.toggle('on', v); };
      gd.appendChild(b); bottoni[d.n] = b;
    });
  }
  disegni(); window.__ridisegnaDisegni = disegni;
  $('d-tutti').onclick = function () { M.accendiTanti(['radio'].concat(M.disegni().map(function (d) { return d.n; })), true); disegni(); };
  $('d-nessuno').onclick = function () { M.accendiTanti(M.disegni().map(function (d) { return d.n; }), false); disegni(); };

  // ---------------- il live ----------------
  var lIng = $('l-ingresso'), lVia = $('l-via'), lSt = $('l-stato'), lGain = $('l-gain');
  function ingressi() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
    navigator.mediaDevices.enumerateDevices().then(function (ds) {
      var v = lIng.value || leggi('montatore-ingresso') || '';
      lIng.innerHTML = '<option value="">ingresso predefinito</option>';
      ds.filter(function (d) { return d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default'; }).forEach(function (d, i) {
        var o = document.createElement('option'); o.value = d.deviceId; o.textContent = d.label || ('ingresso ' + (i + 1)); lIng.appendChild(o);
      });
      lIng.value = Array.prototype.some.call(lIng.options, function (o) { return o.value === v; }) ? v : '';
    }).catch(function () { });
  }
  ingressi();
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', ingressi);
  lIng.onchange = function () { salva('montatore-ingresso', lIng.value); if (M.inLive()) avviaLive(); };
  lGain.value = Math.round((parseFloat(leggi('montatore-gain')) || 1) * 100);
  lGain.oninput = function () { salva('montatore-gain', lGain.value / 100); M.guadagnoLive(lGain.value / 100); };
  function aggiornaLive() {
    var on = M.inLive();
    lVia.textContent = on ? '■ ferma il live' : '● avvia il live'; lVia.classList.toggle('on', on);
    document.body.classList.toggle('live', on);
  }
  function avviaLive() {
    lSt.textContent = 'apro l\'ingresso…';
    M.live({ dispositivo: lIng.value || null, guadagno: lGain.value / 100 }, function (msg) { lSt.textContent = msg || 'in ascolto'; aggiornaLive(); ingressi(); });
  }
  lVia.onclick = function () { if (M.inLive()) { M.fermaLive(); lSt.textContent = ''; aggiornaLive(); } else avviaLive(); };

  // i sottotitoli (e la traduzione) adesso stanno in pannelli.js, uno per ogni pannello

  // ---------------- il formato ----------------
  var fsel = $('formato');
  fsel.value = M.formatoOra();
  fsel.onchange = function () {
    if (window.Esporta && Esporta.inCorso()) { fsel.value = M.formatoOra(); return; }
    M.formato(fsel.value); uscitaMisura();
  };

  // ---------------- i progetti ----------------
  $('b-salva').onclick = function () { if (window.Progetto && Progetto.salva()) di('progetto salvato (scaricato come .montaggio.json)'); };
  $('f-progetto').onchange = function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; Progetto.apri(f, di); e.target.value = ''; };

  // ---------------- l'esportazione ----------------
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
    var br = Math.round(mis[0] * mis[1] * fps * 0.18 * q), inizio = Date.now();
    $('e-via').disabled = true; barra.style.width = '0';
    Esporta.via({ fps: fps, bitrate: Math.max(2e6, Math.min(40e6, br)), nome: M.formatoOra() }, function (p) {
      barra.style.width = (p * 100).toFixed(1) + '%';
      var pass = (Date.now() - inizio) / 1000, resto = p > 0.02 ? pass / p - pass : 0;
      est.textContent = 'esporto… ' + Math.round(p * 100) + '%' + (resto ? ' · mancano circa ' + (resto > 90 ? Math.round(resto / 60) + ' min' : Math.round(resto) + ' s') : '');
    }, function (msg) { est.textContent = msg; $('e-via').disabled = false; if (/^fatto/.test(msg)) barra.style.width = '100%'; });
  };

  // ---------------- il secondo schermo ----------------
  // una finestra collegata a questa: dentro c'e' solo il video (lo stesso fotogramma, in diretta).
  // La porti sul proiettore o sul monitor grande e la metti a schermo intero; qui restano i comandi.
  var usc = null, uscC = null, uscX = null;
  function uscitaMisura() { if (uscC) { uscC.width = M.tela.width; uscC.height = M.tela.height; } }
  function chiudiUscita() { try { if (usc && !usc.closed) usc.close(); } catch (e) { } usc = uscC = uscX = null; document.body.classList.remove('uscita'); $('b-uscita').classList.remove('on'); }
  $('b-uscita').onclick = function () {
    if (usc && !usc.closed) { chiudiUscita(); return; }
    usc = window.open('', 'montatore-uscita', 'popup=yes,width=1280,height=720');
    if (!usc) { di('il browser ha bloccato la finestra: permetti i popup per questo sito'); return; }
    var d = usc.document;
    d.open(); d.write('<!DOCTYPE html><html><head><title>montatore.exe · uscita</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}' +
      'canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:transparent;z-index:2}' +
      '#aiuto{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#c4211c;font:14px Consolas,monospace;letter-spacing:.2em;text-align:center;transition:opacity 1s;pointer-events:none}' +
      '#link{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;display:none;z-index:3}</style></head>' +
      '<body><canvas id="c"></canvas><iframe id="link" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe><div id="aiuto">SECONDO SCHERMO<br><br>doppio clic: schermo intero</div></body></html>');
    d.close();
    usc.document.body.addEventListener('dblclick', function () { var dd = usc.document, el = dd.documentElement; if (dd.fullscreenElement) dd.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); });
    var nasc = null; usc.document.body.addEventListener('mousemove', function () { usc.document.body.style.cursor = ''; clearTimeout(nasc); nasc = setTimeout(function () { try { usc.document.body.style.cursor = 'none'; } catch (e) { } }, 1500); });
    setTimeout(function () { try { usc.document.getElementById('aiuto').style.opacity = 0; } catch (e) { } }, 2500);
    uscC = usc.document.getElementById('c'); uscX = uscC.getContext('2d'); uscitaMisura();
    document.body.classList.add('uscita'); $('b-uscita').classList.add('on');
  };
  addEventListener('beforeunload', chiudiUscita);
  // ogni fotogramma: lo stesso quadro passa di la' (la finestra e' dello stesso sito: si disegna direttamente)
  function copiaUscita() {
    if (!usc) return;
    if (usc.closed) { chiudiUscita(); return; }
    if (uscC.width !== M.tela.width || uscC.height !== M.tela.height) uscitaMisura();
    uscX.clearRect(0, 0, uscC.width, uscC.height); uscX.drawImage(M.tela, 0, 0);   // pulita: dove la tela e' bucata si vede il video dietro
  }

  // ---------------- il trasporto e le misure, a ogni fotogramma ----------------
  var COLSEZ = { intro: '#3a3a42', strofa: '#6a2a2a', 'break': '#26262c', build: '#9a4a1a', drop: '#c4211c', rit: '#8a1a1a', fine: '#3a3a42' };
  var NOMESEZ = { intro: 'INTRO', strofa: 'STROFA', 'break': 'BREAK', build: 'BUILD', drop: 'DROP', rit: 'RIT.', fine: 'FINE' };
  var tcEl = $('tc'), sezEl = $('ora-sez'), disEl = $('ora-dis'), fxEl = $('ora-fx'), bPlay = $('play'), ultimiFx = '', ultimoDis = null, ultimoTesto = '';
  var m = [$('m0'), $('m1'), $('m2'), $('m3')], liv = $('l-livello');
  function testo(el, s) { if (el._t !== s) { el._t = s; el.textContent = s; } }
  function passo() {
    requestAnimationFrame(passo);
    copiaUscita();
    var tr = M.traccia(), live = M.inLive();
    testo(bPlay, live ? '● live' : M.audio.paused ? '▶ play' : '❚❚ pausa');
    if (liv) liv.style.width = Math.round(M.livello() * 100) + '%';
    if (!tr || !tr.an) { if (ultimoTesto !== '-') { ultimoTesto = '-'; tcEl.innerHTML = '00:00:00 <span>/ 00:00</span>'; sezEl.textContent = '—'; disEl.textContent = ''; fxEl.innerHTML = ''; ultimiFx = ''; } return; }
    var t = M.tempoOra(), A = tr.an;
    var tct = tc(t, true) + ' <span>' + (live ? '· LIVE' : '/ ' + tc(A.dur)) + '</span>';
    if (tct !== ultimoTesto) { ultimoTesto = tct; tcEl.innerHTML = tct; }
    var s = M.segmento();
    if (s) {
      testo(sezEl, live ? 'LIVE · ' + (NOMESEZ[s.tipo] || '') : (NOMESEZ[s.tipo] || '—')); sezEl.style.background = COLSEZ[s.tipo] || '#333';
      var nd = s.k === 'V' ? '◉ Radio KaOsS' : s.k === 'N' ? '■ nero' : M.nomeDisegno(s.n);
      if (s.parola) nd += ' · "' + s.parola + '"';
      testo(disEl, nd);
      var chiave = s.k === 'V' ? 'radio' : s.n;
      if (ultimoDis !== chiave) { if (bottoni[ultimoDis]) bottoni[ultimoDis].classList.remove('ora'); if (bottoni[chiave]) bottoni[chiave].classList.add('ora'); ultimoDis = chiave; }
    }
    var F = M.fx(), chiavi = Object.keys(F).filter(function (k) { return F[k] > 0.05; }).sort(), sig = chiavi.join(',');
    if (sig !== ultimiFx) { ultimiFx = sig; fxEl.innerHTML = chiavi.map(function (k) { return '<i style="color:' + (COLFX[k] || '#888') + ';border-color:' + (COLFX[k] || '#888') + '">' + k + '</i>'; }).join(''); }
    var fi = Math.max(0, Math.min(A.F - 1, Math.floor(t * A.fps))), SR = A.strumenti, zitto = M.audio.paused && !live;
    var vv = SR ? [SR.colpi[fi], SR.basso[fi], SR.voce[fi], SR.synth[fi]] : [A.cassa[fi], A.bassi[fi], A.nota[fi], A.alti[fi]];
    for (var i = 0; i < 4; i++) m[i].style.height = (zitto ? 0 : Math.round((vv[i] || 0) * 100)) + '%';
  }
  requestAnimationFrame(passo);

  // ---------------- quando cambia la traccia ----------------
  function aggiorna() {
    var tr = M.traccia(), ok = !!(tr && tr.an), live = M.inLive();
    $('b-salva').disabled = !ok || live; $('b-esporta').disabled = !ok || live;
    $('d-bpm').textContent = ok ? Math.round(tr.an.bpm) : '—';
    $('d-dur').textContent = ok ? (live ? 'live' : tc(tr.an.dur)) : '—';
    $('d-dis').textContent = ok && tr.piano ? (live ? '∞' : tr.piano.filter(function (s) { return s.k === 'S'; }).length) : '—';
    stili();
  }
  M.ascolta(aggiorna); aggiorna();
  $('b-inizio').onclick = function () { if (!M.inLive()) M.vai(0); };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (!Esporta.inCorso()) fE.classList.remove('on'); if (window.Timeline) Timeline.chiudi(); }
  });

  // ---------------- i tre pannelli: MUSICA, VOCE, VIDEO E SPOT ----------------
  // MUSICA e VOCE cambiano quello che va in onda; VIDEO E SPOT no: e' la scaletta da mandare sopra a quello che c'e'.
  // Dentro MUSICA si sceglie la regia: con l'orchestra (la sala) o solo le visual.
  var bm = document.querySelectorAll('#modi button'), PAN = 'musica';
  var REGIA = leggi('montatore-regia') === 'video' ? 'video' : 'musica';
  function modi() {
    var m = M.modo();
    bm.forEach(function (b) { b.classList.toggle('on', b.dataset.p === PAN); });
    document.querySelectorAll('.pannello').forEach(function (p) { p.classList.toggle('on', p.id === 'p-' + PAN); });
    document.body.dataset.pannello = PAN; document.body.dataset.modo = m;
    document.querySelectorAll('#regia2 button').forEach(function (b) { b.classList.toggle('on', b.dataset.r === REGIA); });
    var di2 = $('dt-inq'); if (di2) di2.style.display = REGIA === 'musica' ? '' : 'none';
    var tr = M.traccia();
    if (m !== 'video' || tr || M.inLive()) $('vuoto').style.display = 'none'; else $('vuoto').style.display = '';
    aggiornaLive();
    setTimeout(function () { try { dispatchEvent(new Event('resize')); } catch (e) { } }, 0);   // la timeline si rimisura
  }
  function vaiModo(m) {
    M.micVoce = true; M.ingresso = lIng.value || null; M.guadagno = lGain.value / 100;
    if (m === 'voce') di('apro la voce…');
    M.modo(m, function (msg) { if (msg) di(msg); modi(); });
  }
  bm.forEach(function (b) {
    b.onclick = function () {
      PAN = b.dataset.p; salva('montatore-pannello', PAN);
      if (PAN === 'musica') { vaiModo(REGIA); setTimeout(function () { var tr = M.traccia(); if (CODA.length && (!tr || tr.live || M.audio.paused)) prossima(); }, 700); }
      else if (PAN === 'voce') vaiModo('voce');
      else if (PAN === 'video' && M.host && M.host.stato().suona) M.host.ferma(1500);   // vai sugli spot: la host si spegne
      modi();
    };
  });
  document.querySelectorAll('#regia2 button').forEach(function (b) {
    b.onclick = function () { REGIA = b.dataset.r; salva('montatore-regia', REGIA); if (PAN === 'musica' || M.modo() !== 'voce') vaiModo(REGIA); modi(); };
  });
  // all'avvio: la musica (la voce si riapre a mano: serve il microfono)
  if (M.modo() !== REGIA) M.modo(REGIA);
  modi();
  // le gif di Radio KaOsS (anche a voce: «Radio KaOsS»)
  document.querySelectorAll('#gif3 button').forEach(function (b) { b.onclick = function () { if (window.GifRadio) GifRadio.prepara(); M.gif(+b.dataset.g); }; });
  (function giroGif() { requestAnimationFrame(giroGif); var n = M.gifOra(); document.querySelectorAll('#gif3 button').forEach(function (b) { b.classList.toggle('on', +b.dataset.g === n); }); })();

  // ---------------- le inquadrature della sala ----------------
  // niente «bocca»: era lo schermo un po' piu' vicino, un doppione di «lo schermo». Solo lo schermo a tutto quadro = SOLO VISUAL. La batteria c'e' solo nella sala 3D
  var gi = $('inq'), tastiInq = {}, ORDINE = ['campo', 'mezzo', 'schermo', 'spalle', 'gru', 'panArchi', 'panFiati', 'solista', 'galleria', 'riflesso', 'violini', 'viole', 'celli', 'bassi', 'ottoni', 'corni', 'legni', 'percussioni', 'batteria', 'gong', 'marimba', 'panPerc', 'arpe', 'piano', 'direttore'];
  var NOMI_INQ = { bocca: 'lo schermo da vicino' };
  var INQ_TUTTE = {}; [M.INQ, window.Sala3D && Sala3D.INQ].forEach(function (Q) { if (Q) for (var q in Q) if (!INQ_TUTTE[q]) INQ_TUTTE[q] = Q[q]; });
  var ba = document.createElement('button'); ba.className = 'auto on'; ba.textContent = 'REGIA AUTOMATICA'; ba.onclick = function () { M.inquadra('auto'); };
  gi.appendChild(ba); tastiInq.auto = ba;
  ORDINE.forEach(function (k, n) {
    if (!INQ_TUTTE[k]) return;
    var b = document.createElement('button'); b.textContent = (n < 9 ? (n + 1) + ' · ' : '') + (NOMI_INQ[k] || INQ_TUTTE[k].nome) + (M.INQ[k] ? '' : ' (solo 3D)');
    b.onclick = function () { M.inquadra(k); }; gi.appendChild(b); tastiInq[k] = b;
  });
  var inqPrima = '';
  function inq() {
    var k = M.inquadratura() || '', auto = M.regiaAutomatica(), sig = k + auto;
    if (sig === inqPrima) return; inqPrima = sig;
    for (var q in tastiInq) tastiInq[q].classList.toggle('on', q === 'auto' ? auto : q === k);
  }
  document.addEventListener('keydown', function (e) {
    if (e.target && /TEXTAREA|INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return;
    if (/^[0-9]$/.test(e.key) && M.modo() !== 'video') { var n = +e.key; M.inquadra(n === 0 ? 'auto' : ORDINE[n - 1]); }
  });


  // ---------------- LE CANZONI DEL SITO ----------------
  var CANZ = (window.MUSEO && MUSEO.FILA) ? MUSEO.FILA.list() : [], caricando = null;
  // la canzone di partenza: c'e' gia' in sala quando apri il montatore (pronta, parte col play)
  var PARTENZA = { title: 'Grubbed Host (mashup)', url: 'canzoni/Grubbed Host Mashup.mp3' };
  CANZ.unshift(PARTENZA);
  /* LA CODA: le canzoni si preparano prima (anche mentre parli, dalla VOCE): si scaricano subito in silenzio,
     e partono solo quando torni sulla MUSICA (o quando finisce quella che suona). */
  var CODA = [];
  function scarica(c) { if (!c.blob) c.prom = c.prom || fetch(c.url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { c.blob = b; codaUI(); return b; }); return c.prom; }
  function inCoda(c) { if (CODA.indexOf(c) < 0) { CODA.push(c); scarica(c).catch(function () { }); } codaUI(); canzoni(); }
  function prossima() { var c = CODA.shift(); codaUI(); canzoni(); if (c) monta(c); return !!c; }
  M.allaFine = function () { prossima(); };
  function codaUI() {
    ['coda-m', 'coda-v'].forEach(function (id) {
      var box = $(id); if (!box) return; box.innerHTML = '';
      CODA.forEach(function (c, n) {
        box.appendChild(riga((n + 1) + '. ' + c.title + (c.blob ? '' : ' …'), [['▶ ora', function () { CODA.splice(n, 1); if (PAN !== 'musica') { PAN = 'musica'; vaiModo(REGIA); modi(); } monta(c); codaUI(); }, 'subito'],
          ['↑', function () { if (n) { CODA.splice(n - 1, 0, CODA.splice(n, 1)[0]); codaUI(); } }, 'su'], ['✕', function () { CODA.splice(n, 1); codaUI(); canzoni(); }, 'togli']]));
      });
      if (!CODA.length) box.innerHTML = '<div class="nota">la coda e\' vuota: aggiungi le canzoni con «+ coda»</div>';
    });
    var sv = $('coda-sel'); if (sv && !sv.options.length) CANZ.forEach(function (c, n) { var o = document.createElement('option'); o.value = n; o.textContent = c.title; sv.appendChild(o); });
  }
  function canzoni() {
    var box = $('canzoni'); box.innerHTML = '';
    var tr = M.traccia(), ora = tr && !tr.live ? tr.nome : '';
    CANZ.forEach(function (c) {
      var nomeFile = decodeURIComponent(c.url.split('/').pop()).replace(/\.[^.]+$/, '');
      var su = ora && (ora === nomeFile || ora === c.title), q = CODA.indexOf(c);
      var d = riga((caricando === c ? '… ' : su ? '● ' : q >= 0 ? (q + 1) + '° ' : '') + c.title, [[su ? 'in sala' : '▶ ora', function () { monta(c); }, 'parte adesso', su], ['+ coda', function () { inCoda(c); }, 'la prepara: parte dopo', q >= 0]], su);
      box.appendChild(d);
    });
    if (!CANZ.length) box.innerHTML = '<div class="nota">le canzoni del sito non si trovano</div>';
  }
  function monta(c, senzaPlay) {
    if (caricando) return;
    caricando = c; canzoni(); di('scarico ' + c.title + '…');
    if (M.inLive()) { M.fermaLive(); aggiornaLive(); }
    scarica(c).then(function (b) {
      var nome = decodeURIComponent(c.url.split('/').pop());
      var f = new File([b], nome, { type: b.type && /^audio\//.test(b.type) ? b.type : 'audio/mpeg' });
      M.aggiungiTraccia([f]);
      var guarda = setInterval(function () { var tr = M.traccia(); if (tr && tr.an && tr.nome === nome.replace(/\.[^.]+$/, '')) { clearInterval(guarda); caricando = null; canzoni(); if (M.audio.paused && !senzaPlay) $('play').click(); } }, 300);
      setTimeout(function () { clearInterval(guarda); caricando = null; canzoni(); }, 60000);
    }).catch(function (e) { caricando = null; canzoni(); di('non riesco a scaricare ' + c.title + ' (' + e.message + ')'); });
  }

  // ---------------- I SUONI (scheda voce) ----------------
  var chiaviS = {};
  $('f-suoni').onchange = function (e) {
    Array.prototype.forEach.call(e.target.files, function (f) {
      var id = M.suoni.aggiungi(f.name, f);
      if (window.Cartella) Cartella.metti('suono', f.name, f).then(function (k) { chiaviS[id] = k; }).catch(function () { });
    });
    e.target.value = ''; pad(true);
  };
  $('s-stop').onclick = function () { M.suoni.ferma(); };
  function riga(nome, tasti, attivo, fatto) {
    var d = document.createElement('div'); d.className = 'voce-o' + (attivo ? ' attivo' : '');
    d.innerHTML = '<b></b><span class="tasti"></span><i></i>'; d.querySelector('b').textContent = nome; d.querySelector('b').title = nome;
    var t = d.querySelector('.tasti'); tasti.forEach(function (x) { var b = document.createElement('button'); b.textContent = x[0]; b.title = x[2] || ''; if (x[3]) b.className = 'on'; b.onclick = function (ev) { ev.stopPropagation(); x[1](); }; t.appendChild(b); });
    if (fatto != null) d.querySelector('i').style.width = Math.round(fatto * 100) + '%';
    return d;
  }
  var firmaPad = '';
  function pad(forza) {
    var S = M.suoni.lista(), sig = JSON.stringify(S.map(function (x) { return [x.id, x.suona, x.ciclo]; }));
    if (sig === firmaPad && !forza) return; firmaPad = sig;
    var box = $('pad'); box.innerHTML = '';
    S.forEach(function (x) {
      var d = riga((x.suona ? '■ ' : '▶ ') + x.nome, [['↻', function () { M.suoni.ciclo(x.id, !x.ciclo); pad(true); }, 'in loop', x.ciclo], ['✕', function () { M.suoni.togli(x.id); if (chiaviS[x.id] && window.Cartella) Cartella.togli(chiaviS[x.id]); }, 'togli']], x.suona);
      d.querySelector('b').onclick = function () { M.suoni.suona(x.id); };
      var r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 150; r.value = Math.round(x.vol * 100); r.title = 'volume';
      r.oninput = function () { M.suoni.volume(x.id, r.value / 100); }; d.appendChild(r); d.dataset.id = x.id;
      box.appendChild(d);
    });
    if (!S.length) box.innerHTML = '<div class="nota">nessun suono: aggiungine dalla tua cartella</div>';
  }

  // ---------------- VIDEO E SPOT: la scaletta ----------------
  // gli spot e le pubblicita' del sito (le stesse del gioco della Lucidus): ci sono gia', si possono togliere e spostare
  var SPOT_SITO = [['pSX-55V5WDs', 'Latte Materno'], ['gooO59AD_rs', 'Purify'], ['JssRfsHdp7E', 'Clinica Uccidi il Ricordo'], ['sTxUuiy72gg', 'Spedizione su Venere'], ['3wkQ1VnV9MQ', 'Bici Interattiva'], ['idShNGihgTo', 'Lucidus'], ['HazCE6VEUZg', 'Lucidus news']];
  var SC = [], nK = 0;
  try { SC = JSON.parse(leggi('montatore-scaletta') || 'null'); } catch (e) { SC = null; }
  if (!Array.isArray(SC)) SC = SPOT_SITO.map(function (s) { return { k: 's' + s[0], tipo: 'yt', yt: s[0], nome: s[1] }; });
  function salvaSC() { salva('montatore-scaletta', JSON.stringify(SC.filter(function (x) { return x.tipo !== 'file' || x.chiave != null; }).map(function (x) { return { k: x.k, tipo: x.tipo, yt: x.yt, url: x.url, nome: x.nome, chiave: x.chiave }; }))); }
  function ytId(u) { var m = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/.exec(u || ''); return m ? m[1] : (/^[\w-]{11}$/.test(u || '') ? u : null); }
  function aggiungiLink(u, n) {
    u = (u || '').trim(); if (!u) return false;
    var id = ytId(u); n = (n || '').trim();
    if (!id && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    SC.push(id ? { k: 'y' + Date.now(), tipo: 'yt', yt: id, nome: n || 'video YouTube ' + id } : { k: 'l' + Date.now(), tipo: 'link', url: u, nome: n || u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40) });
    salvaSC(); scaletta(true); return true;
  }
  function aggiungiFile(f) {
    var it = { k: 'f' + Date.now() + '-' + (nK++), tipo: 'file', nome: f.name.replace(/\.[^.]+$/, ''), id: M.spot.aggiungi(f.name, f), chiave: null };
    SC.push(it);
    if (window.Cartella) Cartella.metti('video', f.name, f).then(function (k) { it.chiave = k; salvaSC(); }).catch(function () { });
  }
  $('o-agg').onclick = function () { if (aggiungiLink($('o-url').value, $('o-nome').value)) { $('o-url').value = ''; $('o-nome').value = ''; } };
  $('o-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('o-agg').click(); });
  $('o-spot').onclick = function () {
    SPOT_SITO.forEach(function (s) { if (!SC.some(function (x) { return x.yt === s[0]; })) SC.push({ k: 's' + s[0], tipo: 'yt', yt: s[0], nome: s[1] }); });
    salvaSC(); scaletta(true);
  };
  $('f-video').onchange = function (e) {
    Array.prototype.forEach.call(e.target.files, aggiungiFile);
    e.target.value = ''; salvaSC(); scaletta(true);
  };
  // dalla VOCE: gli spot da mandare dopo finiscono nella stessa scaletta di VIDEO E SPOT
  if ($('fv-video')) $('fv-video').onchange = function (e) { Array.prototype.forEach.call(e.target.files, aggiungiFile); e.target.value = ''; salvaSC(); scaletta(true); };
  if ($('fv-agg')) {
    $('fv-agg').onclick = function () { if (aggiungiLink($('fv-url').value, '')) $('fv-url').value = ''; };
    $('fv-url').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('fv-agg').click(); });
  }
  // in onda
  var YT = null;   // { it, fr (qui), fr2 (secondo schermo), riprendi }
  function inOnda() { var O = M.spot.ora(); if (YT) return { k: YT.it.k, nome: YT.it.nome, dove: YT.dove }; if (O) { var it = SC.filter(function (x) { return x.id === O.id; })[0]; return { k: it ? it.k : null, nome: O.nome, dove: O.dove }; } return null; }
  function manda(it, dove) {
    if (M.host && M.host.stato().suona) M.host.ferma(800);   // parte uno spot: la musica della host si spegne
    fermaYT(); ytPausa = false; var bp = document.querySelector('#onda-ora [data-p]'); if (bp) bp.textContent = '❚❚ pausa';
    if (it.tipo === 'file') { M.spot.onda(it.id, dove); scaletta(true); return; }
    if (it.tipo === 'link') { apriLink(it); return; }
    M.spot.ferma();
    var riprendi = !M.audio.paused && !M.inLive(); if (riprendi) M.audio.pause();
    var src = 'https://www.youtube.com/embed/' + it.yt + '?autoplay=1&controls=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    var fr = document.createElement('iframe'); fr.allow = 'autoplay; encrypted-media; fullscreen'; fr.className = 'yt-onda';
    fr.style.cssText = 'position:fixed;border:0;z-index:70;background:#000;pointer-events:none';
    fr.src = src;   // il suono viene SEMPRE da qui: e' la finestra dove hai cliccato, il browser lo lascia partire
    document.body.appendChild(fr);
    var fr2 = null;
    if (usc && !usc.closed) { fr2 = usc.document.createElement('iframe'); fr2.allow = 'autoplay; encrypted-media; fullscreen'; fr2.style.cssText = 'position:absolute;border:0;z-index:1;background:#000;pointer-events:none'; fr2.src = src + '&mute=1'; usc.document.body.appendChild(fr2); }
    YT = { it: it, fr: fr, fr2: fr2, dove: dove, riprendi: riprendi, inq: M.regiaAutomatica() ? 'auto' : M.inquadratura() };
    var ascolta = function () { [fr, fr2].forEach(function (f) { try { if (f) f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'onda', channel: 'widget' }), '*'); } catch (e) { } }); };
    fr.addEventListener('load', function () { ascolta(); setTimeout(ascolta, 800); });
    if (fr2) fr2.addEventListener('load', function () { ascolta(); setTimeout(ascolta, 800); });
    scaletta(true); di('in onda: ' + it.nome);
  }
  function fermaYT() {
    if (!YT) return; var Y = YT; YT = null; M.bucoSchermo(false); M.videoInSala(false); M.tela.style.position = ''; M.tela.style.zIndex = '';
    try { Y.fr.remove(); } catch (e) { } try { if (Y.fr2) Y.fr2.remove(); } catch (e) { }
    if (Y.riprendi) M.audio.play();
    scaletta(true);
  }
  addEventListener('message', function (e) {
    if (!YT || typeof e.data !== 'string' || e.data[0] !== '{') return;
    var src = [YT.fr, YT.fr2].filter(Boolean).some(function (f) { return f.contentWindow === e.source; }); if (!src) return;
    try { var d = JSON.parse(e.data), st = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState; if (st === 0) fermaYT(); } catch (er) { }
  });
  // il video di YouTube sta sopra il monitor: o sullo schermo della sala (segue la camera) o su tutto il fotogramma
  function posaYT() {
    if (!YT) return;
    M.videoInSala(YT.dove === 'schermo');
    var out = M.tela, r = out.getBoundingClientRect(), R = YT.dove === 'schermo' ? M.schermoRett() : null;
    if (!R) R = [0, 0, out.width, out.height];
    var kk = Math.min(r.width / out.width, r.height / out.height), sx = kk, sy = kk;   // la tela puo' stare "contenuta" (schermo intero)
    r = { left: r.left + (r.width - out.width * kk) / 2, top: r.top + (r.height - out.height * kk) / 2 }; r.right = r.left + out.width * kk; r.bottom = r.top + out.height * kk;
    var x0 = Math.max(r.left, r.left + R[0] * sx), y0 = Math.max(r.top, r.top + R[1] * sy), x1 = Math.min(r.right, r.left + R[2] * sx), y1 = Math.min(r.bottom, r.top + R[3] * sy);
    var s = YT.fr.style; s.left = x0 + 'px'; s.top = y0 + 'px'; s.width = Math.max(0, x1 - x0) + 'px'; s.height = Math.max(0, y1 - y0) + 'px';
    // sullo schermo della sala il video sta DIETRO la tela, che li' e' bucata: l'orchestra resta davanti, come per tutto il resto
    // FUORI ONDA: il video resta nascosto (e l'uscita mostra solo la scritta)
    var via = M.fuoriOnda() ? 'hidden' : ''; s.visibility = via; if (YT.fr2) YT.fr2.style.visibility = via;
    var dietro = YT.dove === 'schermo' && !!M.schermoRett();
    M.bucoSchermo(dietro); s.clipPath = 'none'; if (YT.fr2) YT.fr2.style.clipPath = 'none';
    s.zIndex = dietro ? '8' : '20'; out.style.position = 'relative'; out.style.zIndex = dietro ? '9' : '';
    if (YT.fr2) YT.fr2.style.zIndex = dietro ? '1' : '3';
    if (YT.fr2 && usc && !usc.closed) {   // lo stesso riquadro sul secondo schermo (dove la tela sta "contenuta")
      var W2 = usc.innerWidth, H2 = usc.innerHeight, k = Math.min(W2 / out.width, H2 / out.height), ox = (W2 - out.width * k) / 2, oy = (H2 - out.height * k) / 2, s2 = YT.fr2.style;
      s2.left = (ox + Math.max(0, R[0]) * k) + 'px'; s2.top = (oy + Math.max(0, R[1]) * k) + 'px'; s2.width = ((Math.min(out.width, R[2]) - Math.max(0, R[0])) * k) + 'px'; s2.height = ((Math.min(out.height, R[3]) - Math.max(0, R[1])) * k) + 'px';
    }
  }
  function apriLink(L) {
    var id = ytId(L.url), url = id ? 'https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0' : L.url;
    if (usc && !usc.closed) { var fr = usc.document.getElementById('link'); fr.src = url; fr.style.display = 'block'; di('link sul secondo schermo: ' + L.nome); }
    else { linkFin = window.open(url, 'montatore-link', 'popup=yes,width=1280,height=720'); if (!linkFin) di('il browser ha bloccato la finestra: permetti i popup per questo sito'); else di('link aperto: ' + L.nome); }
  }
  M.yt = { dove: function (d) { if (!YT) return null; if (d) { YT.dove = d; scaletta(true); } return YT.dove; } };
  var linkFin = null;
  $('o-chiudi').onclick = function () {
    try { if (usc && !usc.closed) { var fr = usc.document.getElementById('link'); fr.src = 'about:blank'; fr.style.display = 'none'; } } catch (e) { }
    try { if (linkFin && !linkFin.closed) linkFin.close(); } catch (e) { }
  };
  var firmaSC = '';
  function scaletta(forza) {
    var O = inOnda(), sig = JSON.stringify([SC.map(function (x) { return x.k + x.nome; }), O && O.k, O && O.dove]);
    if (sig === firmaSC && !forza) return; firmaSC = sig;
    var box = $('scaletta'); box.innerHTML = '';
    var bv = $('fv-lista');   // in VOCE: la scaletta in breve (cosa c'e' pronto per dopo)
    if (bv) {
      bv.innerHTML = '';
      if (!SC.length) bv.innerHTML = '<div class="nota" style="margin:0">la scaletta è vuota</div>';
      SC.forEach(function (it, n) {
        var su = O && O.k === it.k, r = document.createElement('div'); r.className = 'fv-r' + (su ? ' su' : '');
        r.innerHTML = '<span>' + (n + 1) + '</span><b></b><i>' + (su ? '● IN ONDA' : it.tipo === 'yt' ? 'YouTube' : it.tipo === 'link' ? 'link' : 'video') + '</i>';
        r.querySelector('b').textContent = it.nome;
        var x = document.createElement('button'); x.className = 'bt'; x.textContent = '✕'; x.title = 'togli dalla scaletta';
        x.onclick = function () { if (su) { fermaYT(); M.spot.ferma(); } SC.splice(n, 1); if (it.tipo === 'file') { M.spot.togli(it.id); if (it.chiave != null && window.Cartella) Cartella.togli(it.chiave); } salvaSC(); scaletta(true); };
        r.appendChild(x); bv.appendChild(r);
      });
    }
    SC.forEach(function (it, n) {
      var su = O && O.k === it.k, ic = it.tipo === 'yt' ? '▶︎ YT · ' : it.tipo === 'link' ? '↗ ' : '■ ';
      var tasti = it.tipo === 'link' ? [['apri', function () { manda(it); }, it.url]]
        : [['schermo', function () { manda(it, 'schermo'); }, 'sullo schermo della sala', su && O.dove === 'schermo'], ['pieno', function () { manda(it, 'pieno'); }, 'a tutto schermo', su && O.dove === 'pieno']];
      tasti = tasti.concat([['↑', function () { if (n > 0) { SC.splice(n - 1, 0, SC.splice(n, 1)[0]); salvaSC(); scaletta(true); } }, 'su'], ['↓', function () { if (n < SC.length - 1) { SC.splice(n + 1, 0, SC.splice(n, 1)[0]); salvaSC(); scaletta(true); } }, 'giu'],
        ['✎', function () { var nn = prompt('il nome', it.nome); if (nn) { it.nome = nn; salvaSC(); scaletta(true); } }, 'rinomina'],
        ['✕', function () { if (su) { fermaYT(); M.spot.ferma(); } SC.splice(n, 1); if (it.tipo === 'file') { M.spot.togli(it.id); if (it.chiave != null && window.Cartella) Cartella.togli(it.chiave); } salvaSC(); scaletta(true); }, 'togli']]);
      var d = riga(ic + it.nome, tasti, su); d.style.gridTemplateColumns = '1fr'; box.appendChild(d);
    });
    if (!SC.length) box.innerHTML = '<div class="nota">la scaletta e\' vuota</div>';
    var oo = $('onda-ora'); oo.classList.toggle('on', !!O);
    if (O) oo.querySelector('span').textContent = '● IN ONDA · ' + O.nome;
  }
  var ytPausa = false;
  $('onda-ora').onclick = function (e) {
    var d = e.target.dataset;
    if (d.p) {   // la pausa dello spot (e la ripresa)
      if (YT) { ytPausa = !ytPausa; [YT.fr, YT.fr2].forEach(function (f) { try { if (f) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: ytPausa ? 'pauseVideo' : 'playVideo', args: [] }), '*'); } catch (er) { } }); e.target.textContent = ytPausa ? '▶ riprendi' : '❚❚ pausa'; }
      else e.target.textContent = M.spot.pausa() ? '▶ riprendi' : '❚❚ pausa';
    }
    if (d.x) { fermaYT(); M.spot.ferma(); }
    if (d.d) { if (YT) { YT.dove = d.d; scaletta(true); } else M.spot.dove(d.d); }
  };
  M.ascolta(function () { scaletta(); pad(); canzoni(); modi(); });
  // la cartella: i suoni e i video che c'erano l'ultima volta (e i link della versione di prima, che entrano in scaletta)
  if (window.Cartella) Cartella.tutte().then(function (tt) {
    (tt || []).forEach(function (x) {
      if (x.tipo === 'suono') chiaviS[M.suoni.aggiungi(x.nome, x.dato)] = x.chiave;
      else if (x.tipo === 'video') {
        var it = SC.filter(function (s) { return s.tipo === 'file' && s.chiave === x.chiave; })[0];
        if (!it) { it = { k: 'f' + x.chiave, tipo: 'file', nome: x.nome.replace(/\.[^.]+$/, ''), chiave: x.chiave }; SC.push(it); }
        it.id = M.spot.aggiungi(x.nome, x.dato);
      } else if (x.tipo === 'link') {
        if (!SC.some(function (s) { return s.url === x.dato; })) SC.push({ k: 'l' + x.chiave, tipo: 'link', url: x.dato, nome: x.nome });
        Cartella.togli(x.chiave);
      }
    });
    SC = SC.filter(function (s) { return s.tipo !== 'file' || s.id != null; });
    salvaSC(); scaletta(true); pad(true);
  });
  scaletta(true); pad(true); canzoni(); codaUI();
  setTimeout(function () { if (!M.traccia() && !M.inLive()) monta(PARTENZA, true); }, 600);
  // FUORI ONDA: in uscita resta solo il logo di Radio KaOsS (il resto continua dietro, non si vede)
  $('b-off').onclick = function () { var v = M.fuoriOnda(!M.fuoriOnda()); $('b-off').classList.toggle('on', v); $('b-off').textContent = v ? '● TORNA IN ONDA' : '⏻ FUORI ONDA'; };
  $('coda-agg').onclick = function () { var c = CANZ[+$('coda-sel').value]; if (c) inCoda(c); };
  // a ogni fotogramma: il video di YouTube segue lo schermo, le barre di avanzamento, le inquadrature
  (function passoOnda() {
    requestAnimationFrame(passoOnda);
    inq(); posaYT();
    var S = M.suoni.lista(), box = $('pad');
    S.forEach(function (x) { var d = box.querySelector('[data-id="' + x.id + '"] i'); if (d) d.style.width = Math.round(x.fatto * 100) + '%'; });
    var O = M.spot.ora(); if (O) { var at = $('scaletta').querySelector('.attivo i'); if (at) at.style.width = Math.round(O.fatto * 100) + '%'; }
    if (S.some(function (x) { return x.suona; }) !== !!box.querySelector('.attivo')) pad(true);
    scaletta();
  })();
})();
