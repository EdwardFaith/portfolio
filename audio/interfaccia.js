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
    quieto: ['quieto', 'tagli lunghi, scie e onde, niente radio'],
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
  disegni();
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

  // ---------------- i sottotitoli ----------------
  var vSub = $('v-sub'), vLin = $('v-lingua'), vSt = $('v-stato');
  vLin.value = leggi('montatore-lingua') || 'it-IT';
  vSub.checked = leggi('montatore-sub') === 'si';
  function sub() {
    vSt.textContent = '';
    var ok = M.sottotitoli(vSub.checked, vLin.value, function (m) { vSt.textContent = m; vSub.checked = false; salva('montatore-sub', 'no'); });
    if (vSub.checked && ok) vSt.textContent = 'ascolto la voce (' + vLin.options[vLin.selectedIndex].text + ')';
    salva('montatore-sub', vSub.checked && ok ? 'si' : 'no');
  }
  vSub.onchange = sub;
  vLin.onchange = function () { salva('montatore-lingua', vLin.value); if (vSub.checked) sub(); };
  if (vSub.checked) sub();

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
      'canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}' +
      '#aiuto{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#c4211c;font:14px Consolas,monospace;letter-spacing:.2em;text-align:center;transition:opacity 1s;pointer-events:none}' +
      '#link{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;display:none}</style></head>' +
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
    uscX.drawImage(M.tela, 0, 0);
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

  // ---------------- i tre modi: VIDEO, MUSICA, VOCE ----------------
  var bm = document.querySelectorAll('#modi button');
  function modi() {
    var m = M.modo(); bm.forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); });
    document.body.dataset.modo = m;
    var tr = M.traccia();
    if (m !== 'video') $('vuoto').style.display = 'none';
    else if (!tr && !M.inLive()) $('vuoto').style.display = '';
    aggiornaLive();
  }
  bm.forEach(function (b) {
    b.onclick = function () {
      M.micVoce = true; M.ingresso = lIng.value || null; M.guadagno = lGain.value / 100;
      di(b.dataset.m === 'voce' ? 'apro la voce…' : '');
      M.modo(b.dataset.m, function (msg) { if (msg) di(msg); modi(); });
      modi();
    };
  });
  modi();

  // ---------------- le inquadrature della sala ----------------
  var gi = $('inq'), tastiInq = {}, ORDINE = ['campo', 'mezzo', 'schermo', 'bocca', 'violini', 'celli', 'bassi', 'ottoni', 'corni', 'legni', 'percussioni', 'gong', 'arpe', 'piano', 'direttore'];
  var ba = document.createElement('button'); ba.className = 'auto on'; ba.textContent = 'REGIA AUTOMATICA'; ba.onclick = function () { M.inquadra('auto'); };
  gi.appendChild(ba); tastiInq.auto = ba;
  ORDINE.forEach(function (k, n) {
    if (!M.INQ[k]) return;
    var b = document.createElement('button'); b.textContent = (n < 9 ? (n + 1) + ' · ' : '') + M.INQ[k].nome;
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

  // ---------------- ONDA: i suoni, gli spot, i link ----------------
  var chiavi = { suono: {}, video: {} };   // id del montatore -> chiave nella cartella
  function caricaFile(files, tipo) {
    Array.prototype.forEach.call(files, function (f) {
      var id = tipo === 'suono' ? M.suoni.aggiungi(f.name, f) : M.spot.aggiungi(f.name, f);
      if (window.Cartella) Cartella.metti(tipo, f.name, f).then(function (k) { chiavi[tipo][id] = k; }).catch(function () { });
    });
    onda();
  }
  $('f-suoni').onchange = function (e) { caricaFile(e.target.files, 'suono'); e.target.value = ''; };
  $('f-video').onchange = function (e) { caricaFile(e.target.files, 'video'); e.target.value = ''; };
  $('s-stop').onclick = function () { M.suoni.ferma(); };
  var LINK = [];
  function youtube(u) {
    var m = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/.exec(u);
    return m ? 'https://www.youtube.com/embed/' + m[1] + '?autoplay=1&rel=0' : null;
  }
  var linkFin = null;
  function apriLink(L) {
    var yt = youtube(L.url);
    if (usc && !usc.closed) {
      var fr = usc.document.getElementById('link'); fr.src = yt || L.url; fr.style.display = 'block';
      di('link sul secondo schermo: ' + L.nome);
    } else {
      linkFin = window.open(yt || L.url, 'montatore-link', 'popup=yes,width=1280,height=720');
      if (!linkFin) di('il browser ha bloccato la finestra: permetti i popup per questo sito');
    }
  }
  $('l-chiudi').onclick = function () {
    try { if (usc && !usc.closed) { var fr = usc.document.getElementById('link'); fr.src = 'about:blank'; fr.style.display = 'none'; } } catch (e) { }
    try { if (linkFin && !linkFin.closed) linkFin.close(); } catch (e) { }
  };
  $('l-agg').onclick = function () {
    var u = $('l-url').value.trim(); if (!u) return; if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    var n = $('l-nome').value.trim() || u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40);
    var L = { nome: n, url: u, chiave: null }; LINK.push(L);
    if (window.Cartella) Cartella.metti('link', n, u).then(function (k) { L.chiave = k; }).catch(function () { });
    $('l-url').value = ''; $('l-nome').value = ''; onda();
  };
  function riga(nome, tasti, attivo, fatto) {
    var d = document.createElement('div'); d.className = 'voce-o' + (attivo ? ' attivo' : '');
    d.innerHTML = '<b></b><span class="tasti"></span><i></i>'; d.querySelector('b').textContent = nome; d.querySelector('b').title = nome;
    var t = d.querySelector('.tasti'); tasti.forEach(function (x) { var b = document.createElement('button'); b.textContent = x[0]; b.title = x[2] || ''; if (x[3]) b.className = 'on'; b.onclick = x[1]; t.appendChild(b); });
    if (fatto != null) d.querySelector('i').style.width = Math.round(fatto * 100) + '%';
    return d;
  }
  var firmaOnda = '';
  function onda(forza) {
    var S = M.suoni.lista(), V = M.spot.lista(), O = M.spot.ora();
    var sig = JSON.stringify([S.map(function (x) { return [x.id, x.suona, x.ciclo]; }), V.map(function (x) { return [x.id, x.inOnda]; }), O && O.dove, LINK.length]);
    if (sig === firmaOnda && !forza) return; firmaOnda = sig;
    var pad = $('pad'); pad.innerHTML = '';
    S.forEach(function (x) {
      var d = riga(x.nome, [['↻', function () { M.suoni.ciclo(x.id, !x.ciclo); onda(true); }, 'in loop', x.ciclo], ['✕', function () { M.suoni.togli(x.id); if (chiavi.suono[x.id] && window.Cartella) Cartella.togli(chiavi.suono[x.id]); }, 'togli']], x.suona);
      d.querySelector('b').onclick = function () { M.suoni.suona(x.id); };
      d.querySelector('b').textContent = (x.suona ? '■ ' : '▶ ') + x.nome;
      var r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 150; r.value = Math.round(x.vol * 100); r.title = 'volume';
      r.oninput = function () { M.suoni.volume(x.id, r.value / 100); }; d.appendChild(r); d.dataset.id = x.id;
      pad.appendChild(d);
    });
    if (!S.length) pad.innerHTML = '<div class="nota">nessun suono: aggiungine dalla tua cartella</div>';
    var vv = $('videi'); vv.innerHTML = '';
    V.forEach(function (x) {
      vv.appendChild(riga(x.nome, [['schermo', function () { M.spot.onda(x.id, 'schermo'); }, 'sullo schermo della sala', x.inOnda && O && O.dove === 'schermo'], ['pieno', function () { M.spot.onda(x.id, 'pieno'); }, 'a tutto schermo', x.inOnda && O && O.dove === 'pieno'],
        ['✕', function () { M.spot.togli(x.id); if (chiavi.video[x.id] && window.Cartella) Cartella.togli(chiavi.video[x.id]); }, 'togli']], x.inOnda));
    });
    if (!V.length) vv.innerHTML = '<div class="nota">nessun video</div>';
    var ll = $('linki'); ll.innerHTML = '';
    LINK.forEach(function (L) {
      ll.appendChild(riga(L.nome, [['apri', function () { apriLink(L); }, L.url], ['✕', function () { LINK.splice(LINK.indexOf(L), 1); if (L.chiave && window.Cartella) Cartella.togli(L.chiave); onda(true); }, 'togli']]));
    });
    var oo = $('onda-ora');
    oo.classList.toggle('on', !!O);
    if (O) { oo.querySelector('span').textContent = '● IN ONDA · ' + O.nome; }
  }
  $('onda-ora').onclick = function (e) { var d = e.target.dataset; if (d.d) M.spot.dove(d.d); if (d.x) M.spot.ferma(); };
  M.ascolta(function () { onda(); modi(); });
  // la cartella: quello che c'era l'ultima volta
  if (window.Cartella) Cartella.tutte().then(function (tt) {
    (tt || []).forEach(function (x) {
      if (x.tipo === 'suono') chiavi.suono[M.suoni.aggiungi(x.nome, x.dato)] = x.chiave;
      else if (x.tipo === 'video') chiavi.video[M.spot.aggiungi(x.nome, x.dato)] = x.chiave;
      else if (x.tipo === 'link') LINK.push({ nome: x.nome, url: x.dato, chiave: x.chiave });
    });
    onda(true);
  });
  onda(true);
  // a ogni fotogramma: le barre di avanzamento dei suoni e dello spot, le inquadrature
  (function passoOnda() {
    requestAnimationFrame(passoOnda);
    inq();
    var S = M.suoni.lista(), pad = $('pad');
    S.forEach(function (x) { var d = pad.querySelector('[data-id="' + x.id + '"] i'); if (d) d.style.width = Math.round(x.fatto * 100) + '%'; });
    var O = M.spot.ora(); if (O) { var at = $('videi').querySelector('.attivo i'); if (at) at.style.width = Math.round(O.fatto * 100) + '%'; }
    if (S.some(function (x) { return x.suona; }) !== !!pad.querySelector('.attivo')) onda(true);
  })();
})();
