/* ============================================================
   MONTATORE.EXE — metti una traccia, e i disegni si montano da soli
   a tempo di musica, come il video di «Grubbed Host».

   1 · L'ASCOLTO. Quando carichi una traccia, il programma la ascolta
       tutta prima di partire: trova il battere (i bpm e dove cade il
       primo colpo), le battute, le frasi (quattro battute), i colpi
       (cassa, attacchi), la voce, e dove il pezzo e' piu' forte.
   2 · IL PIANO. Le frasi piu' forti (i ritornelli) vanno a Radio
       KaOsS live: la bocca di codice che canta, si spalanca, e
       dall'occhio... (RadioKaoSs/volto.js). Le altre sono la discesa
       di liminal.exe: un disegno dopo l'altro (liminal/storia.js), si
       cambia sul battere, e fra uno e l'altro si scende di uno schermo.
       All'inizio la porta, alla fine la bocca.
   3 · IL MONTAGGIO. Mentre suona, ogni fotogramma si compone qui:
       il disegno, il bagliore del fosforo, le righe del monitor, la
       grana, la barra in alto. Sui colpi lo schermo trema e i disegni
       si guastano; fra la discesa e la radio il segnale si strappa.
   ● REC: riparte dall'inizio e registra il video (si scarica a fine pezzo).
   I disegni stanno in disegni.js.
   ============================================================ */
(function () {
  'use strict';
  var W = 1280, H = 720, HSEZ = H * 3;
  var V = window.__volto, LS = window.LiminalStoria;
  var $ = function (id) { return document.getElementById(id); };
  var out = $('out'), o = out.getContext('2d'), vbox = $('vhs-container'), L = $('liminal'), pag = L.querySelector('.pagina');
  var FILTRO = typeof o.filter === 'string';
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }

  /* ---------------- l'audio ---------------- */
  var au = new Audio(); au.preload = 'auto';
  guiElements.audioElement = au;
  var mediaDest = null;
  function avviaAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    var src = audioCtx.createMediaElementSource(au);
    var cmp = audioCtx.createDynamicsCompressor();
    cmp.threshold.value = -24; cmp.knee.value = 10; cmp.ratio.value = 4; cmp.attack.value = 0.003; cmp.release.value = 0.25;
    gainNode = audioCtx.createGain(); gainNode.gain.value = 0.9;
    src.connect(cmp); cmp.connect(gainNode);
    analyser = audioCtx.createAnalyser(); analyser.fftSize = 512; dataArray = new Uint8Array(analyser.frequencyBinCount);
    gainNode.connect(analyser); analyser.connect(audioCtx.destination);
    mediaDest = audioCtx.createMediaStreamDestination(); gainNode.connect(mediaDest);
  }

  /* ---------------- 1 · l'ascolto ---------------- */
  function percentile(a, q) { var s = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(q * s.length))] || 1e-6; }
  function analizza(buf) {
    var sr = buf.sampleRate, n = buf.length, d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0;
    var FPS = 100, hop = Math.round(sr / FPS), F = Math.floor(n / hop), i, f;
    var loud = new Float32Array(F), low = new Float32Array(F), mid = new Float32Array(F);
    var aL = 1 - Math.exp(-2 * Math.PI * 150 / sr), a1 = 1 - Math.exp(-2 * Math.PI * 300 / sr), a2 = 1 - Math.exp(-2 * Math.PI * 3000 / sr);
    var yl = 0, y1 = 0, y2 = 0;
    for (f = 0; f < F; f++) {
      var sL = 0, sA = 0, sM = 0;
      for (i = f * hop; i < (f + 1) * hop; i++) {
        var x = (d0[i] + d1[i]) * 0.5;
        yl += aL * (x - yl); y1 += a1 * (x - y1); y2 += a2 * (x - y2);
        var m = y2 - y1; sA += x * x; sL += yl * yl; sM += m * m;
      }
      loud[f] = Math.sqrt(sA / hop); low[f] = Math.sqrt(sL / hop); mid[f] = Math.sqrt(sM / hop);
    }
    // l'attacco: quanto sale (in log) la cassa e il tutto da un istante all'altro
    var on = new Float32Array(F);
    for (f = 1; f < F; f++) on[f] = Math.max(0, Math.log(low[f] + 1e-4) - Math.log(low[f - 1] + 1e-4)) + 0.6 * Math.max(0, Math.log(loud[f] + 1e-4) - Math.log(loud[f - 1] + 1e-4));
    var mm = new Float32Array(F), acc = 0, w = 50;
    for (f = 0; f < F; f++) { acc += on[f]; if (f >= w) acc -= on[f - w]; mm[f] = acc / Math.min(f + 1, w); }
    var od = new Float32Array(F); for (f = 0; f < F; f++) od[f] = Math.max(0, on[f] - mm[f]);
    // il tempo: l'autocorrelazione degli attacchi (fra 70 e 180 bpm)
    var best = 0, lagB = 50, lag;
    for (lag = 33; lag <= 86; lag++) { var s = 0; for (f = lag; f < F; f++) s += od[f] * od[f - lag]; s /= (F - lag); if (s > best) { best = s; lagB = lag; } }
    var bpm = 60 * FPS / lagB; while (bpm < 85) bpm *= 2; while (bpm > 170) bpm /= 2;
    var bf = 60 * FPS / bpm, ph = 0, bp = -1;
    for (var p0 = 0; p0 < bf; p0++) { var sp = 0; for (var g = p0; g < F; g += bf) sp += od[Math.round(g)] || 0; if (sp > bp) { bp = sp; ph = p0; } }
    // i colpi: i picchi sopra la media del momento
    var colpo = new Float32Array(F), sd = percentile(od, 0.9), ult = -99;
    for (f = 1; f < F - 1; f++) if (od[f] > sd && od[f] >= od[f - 1] && od[f] >= od[f + 1] && f - ult > 12) { ult = f; for (var k = 0; k < 30 && f + k < F; k++) colpo[f + k] = Math.max(colpo[f + k], Math.exp(-k / 8)); }
    var pB = percentile(low, 0.97), pM = percentile(mid, 0.95), pE = percentile(loud, 0.97);
    var bassi = new Float32Array(F), voce = new Float32Array(F), en = new Float32Array(F), lento = 0;
    for (f = 0; f < F; f++) { bassi[f] = cl(low[f] / pB); en[f] = cl(loud[f] / pE); lento += (mid[f] - lento) * 0.01; voce[f] = cl((mid[f] - lento * 0.7) / (pM * 0.6)); }
    return { fps: FPS, F: F, dur: n / sr, bpm: bpm, beat: 60 / bpm, t0: ph / FPS, bassi: bassi, voce: voce, colpo: colpo, en: en };
  }

  /* ---------------- 2 · il piano ---------------- */
  var SCELTI = {};
  try { SCELTI = JSON.parse(localStorage.getItem('montatore-disegni') || '{}'); } catch (e) { SCELTI = {}; }
  function acceso(k) { return SCELTI[k] !== false; }
  function pianifica(A) {
    var bar = A.beat * 4, frase = bar * 4, segs = [], k;
    var lista = DISEGNI.filter(function (d) { return !d.ruolo && acceso(d.n); }).map(function (d) { return d.n; });
    var inizio = DISEGNI.filter(function (d) { return d.ruolo === 'inizio' && acceso(d.n); })[0];
    var fine = DISEGNI.filter(function (d) { return d.ruolo === 'fine' && acceso(d.n); })[0];
    var radio = acceso('radio');
    if (!lista.length) lista = DISEGNI.filter(function (d) { return acceso(d.n); }).map(function (d) { return d.n; });
    if (!lista.length && !radio) lista = ['27'];
    // il sacchetto: un disegno alla volta, a caso, senza ripetere finche' non li hai visti tutti
    var sacco = [], prima = null;
    function pesca() {
      if (!lista.length) return null;
      if (!sacco.length) { sacco = lista.slice(); for (var i = sacco.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = sacco[i]; sacco[i] = sacco[j]; sacco[j] = x; } if (sacco.length > 1 && sacco[sacco.length - 1] === prima) sacco.unshift(sacco.pop()); }
      return (prima = sacco.pop());
    }
    // le frasi e quanto sono forti
    var fr = [];
    for (var t = A.t0; t < A.dur; t += frase) {
      var a = Math.floor(t * A.fps), b = Math.min(A.F, Math.floor((t + frase) * A.fps)), s = 0;
      for (var f = a; f < b; f++) s += A.en[f];
      fr.push({ t0: t, t1: Math.min(A.dur, t + frase), e: b > a ? s / (b - a) : 0 });
    }
    if (!fr.length) fr.push({ t0: 0, t1: A.dur, e: 0 });
    fr[0].t0 = 0;
    var soglia = percentile(fr.map(function (x) { return x.e; }), 0.62), corsa = 0;
    fr.forEach(function (x, i) {
      var ultimo = i === fr.length - 1;
      x.v = radio && lista.length ? (i > 0 && !ultimo && x.e >= soglia && corsa < 3) : radio;
      corsa = x.v ? corsa + 1 : 0;
    });
    fr.forEach(function (x, i) {
      if (i === 0 && inizio && !x.v) { segs.push({ t0: x.t0, t1: x.t1, k: 'S', n: inizio.n }); return; }
      if (i === fr.length - 1 && fine && fr.length > 2) { segs.push({ t0: x.t0, t1: x.t1, k: 'S', n: fine.n }); return; }
      if (x.v) {
        var u = segs[segs.length - 1];
        if (u && u.k === 'V') { u.t1 = x.t1; u.cue.push({ t: x.t0, c: 'apre' }); }
        else segs.push({ t0: x.t0, t1: x.t1, k: 'V', cue: [] });
        return;
      }
      // la discesa: due disegni per frase (uno solo quando il pezzo e' lento e piano)
      var pezzi = A.beat > 0.55 && x.e < soglia * 0.7 ? 1 : 2, d = (x.t1 - x.t0) / pezzi;
      for (k = 0; k < pezzi; k++) segs.push({ t0: x.t0 + k * d, t1: x.t0 + (k + 1) * d, k: 'S', n: pesca() });
    });
    segs[segs.length - 1].t1 = A.dur + 5;
    return segs;
  }

  /* ---------------- la pagina di liminal.exe che si scende ---------------- */
  var ST = null, gast = 0, stc = null;
  function costruisci(piano) {
    if (ST) { ST.ferma(); ST = null; }
    pag.innerHTML = '';
    var sez = [];
    piano.forEach(function (s) {
      if (s.k !== 'S') return;
      var d = document.createElement('section'); d.dataset.n = s.n; d.style.cssText = 'display:block;height:' + HSEZ + 'px';
      pag.appendChild(d); s.top = sez.length * HSEZ; sez.push(d);
    });
    if (sez.length) { ST = LS.avvia({ L: L, sezioni: sez, guasto: function () { return gast; } }); stc = L.querySelector('canvas.storia'); }
  }

  /* ---------------- le tracce ---------------- */
  var tracce = [], ora = -1;
  var stato = $('stato'), bPlay = $('play'), bRec = $('rec');
  function lista() {
    var c = $('tracce'); c.innerHTML = '';
    tracce.forEach(function (tr, i) {
      var e = document.createElement('i'); e.textContent = tr.nome + (tr.an ? '' : ' …'); if (i === ora) e.className = 'ora';
      e.onclick = function () { scegli(i, true); }; c.appendChild(e);
    });
  }
  function aggiungi(files) {
    avviaAudio();
    Array.prototype.forEach.call(files, function (fl) {
      if (!/^audio\//.test(fl.type) && !/\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(fl.name)) return;
      var tr = { nome: fl.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(fl), an: null, piano: null };
      tracce.push(tr);
      stato.textContent = 'ascolto ' + tr.nome + '…';
      fl.arrayBuffer().then(function (ab) { return new Promise(function (ok, ko) { audioCtx.decodeAudioData(ab, ok, ko); }); }).then(function (buf) {
        tr.an = analizza(buf); tr.piano = pianifica(tr.an);
        lista(); if (ora < 0) scegli(tracce.indexOf(tr), false); else info();
      }).catch(function () { stato.textContent = tr.nome + ': non riesco a leggerla'; tracce.splice(tracce.indexOf(tr), 1); lista(); });
    });
    lista();
  }
  function info() { var tr = tracce[ora]; if (tr && tr.an) stato.textContent = Math.round(tr.an.bpm) + ' bpm · ' + tr.piano.filter(function (s) { return s.k === 'S'; }).length + ' disegni · ' + tr.piano.filter(function (s) { return s.k === 'V'; }).length + ' ritornelli'; }
  var segI = 0, segPrima = -1, cambio = -9;
  function scegli(i, suona) {
    var tr = tracce[i]; if (!tr || !tr.an) return;
    ora = i; au.src = tr.url; au.currentTime = 0; segI = 0; segPrima = -1;
    costruisci(tr.piano); lista(); info();
    bPlay.disabled = false; bRec.disabled = false; $('vuoto').style.display = 'none';
    if (suona) { avviaAudio(); au.play(); }
  }
  au.addEventListener('play', function () { bPlay.textContent = 'pausa'; });
  au.addEventListener('pause', function () { bPlay.textContent = 'play'; });
  au.addEventListener('ended', function () {
    if (REC) { REC.stop(); return; }
    if (ora + 1 < tracce.length && tracce[ora + 1].an) scegli(ora + 1, true);
  });
  bPlay.onclick = function () { avviaAudio(); if (au.paused) au.play(); else au.pause(); };
  $('file').addEventListener('change', function (e) { aggiungi(e.target.files); e.target.value = ''; });
  addEventListener('dragover', function (e) { e.preventDefault(); });
  addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files) aggiungi(e.dataTransfer.files); });
  $('pieno').onclick = function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  };
  document.addEventListener('fullscreenchange', function () { document.body.classList.toggle('pieno', !!document.fullscreenElement); });
  addEventListener('keydown', function (e) { if (e.code === 'Space' && !bPlay.disabled) { e.preventDefault(); bPlay.onclick(); } });

  // i disegni: quali entrano nel montaggio
  (function () {
    var box = $('lista');
    box.innerHTML = '<h4>I DISEGNI</h4>';
    var voci = [{ n: 'radio', nome: RADIO.nome }].concat(DISEGNI);
    voci.forEach(function (d) {
      var l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = acceso(d.n);
      c.onchange = function () {
        SCELTI[d.n] = c.checked; try { localStorage.setItem('montatore-disegni', JSON.stringify(SCELTI)); } catch (e) { }
        tracce.forEach(function (tr) { if (tr.an) tr.piano = pianifica(tr.an); });
        if (tracce[ora]) { costruisci(tracce[ora].piano); segI = 0; segPrima = -1; info(); }
      };
      l.appendChild(c); l.appendChild(document.createTextNode(' ' + d.nome)); box.appendChild(l);
    });
    $('disegni').onclick = function () { box.classList.toggle('on'); };
  })();

  /* ---------------- ● rec ---------------- */
  var REC = null, pezzi = [];
  bRec.onclick = function () {
    if (REC) { REC.stop(); return; }
    var tr = tracce[ora]; if (!tr || !window.MediaRecorder) { stato.textContent = 'questo browser non sa registrare'; return; }
    avviaAudio();
    var vs = out.captureStream(30), st = new MediaStream(vs.getVideoTracks().concat(mediaDest.stream.getAudioTracks()));
    var tipi = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'], tipo = tipi.filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0];
    pezzi = [];
    REC = new MediaRecorder(st, tipo ? { mimeType: tipo, videoBitsPerSecond: 12e6 } : undefined);
    REC.ondataavailable = function (e) { if (e.data && e.data.size) pezzi.push(e.data); };
    REC.onstop = function () {
      var bl = new Blob(pezzi, { type: REC.mimeType || 'video/webm' }), a = document.createElement('a');
      a.href = URL.createObjectURL(bl); a.download = tr.nome + (/mp4/.test(bl.type) ? '.mp4' : '.webm'); document.body.appendChild(a); a.click(); a.remove();
      REC = null; bRec.classList.remove('on'); bRec.textContent = '● rec'; au.pause();
    };
    au.currentTime = 0; segI = 0; segPrima = -1; costruisci(tr.piano);
    REC.start(1000); au.play();
    bRec.classList.add('on'); bRec.textContent = '■ stop';
  };

  /* ---------------- 3 · il montaggio, fotogramma per fotogramma ---------------- */
  var righe = document.createElement('canvas'); righe.width = W; righe.height = H;
  (function () {
    var x = righe.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0.22)'; for (var y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
    var g = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  })();
  var grane = [];
  for (var gk = 0; gk < 4; gk++) {
    var gc = document.createElement('canvas'); gc.width = 320; gc.height = 180; var gx = gc.getContext('2d'), id = gx.createImageData(320, 180);
    for (var p = 0; p < id.data.length; p += 4) { var v = Math.random() * 255; id.data[p] = id.data[p + 1] = id.data[p + 2] = v; id.data[p + 3] = 12; }
    gx.putImageData(id, 0, 0); grane.push(gc);
  }
  var mezzo = document.createElement('canvas'); mezzo.width = W / 2; mezzo.height = H / 2; var mz = mezzo.getContext('2d');
  var FONT = 'Consolas,"Lucida Console","DejaVu Sans Mono",monospace';
  function tc(t) { var s = Math.floor(t), f = Math.floor((t - s) * 30); function p2(n) { return ('0' + n).slice(-2); } return p2(Math.floor(s / 60)) + ':' + p2(s % 60) + ':' + p2(f); }
  function barra(t, nome) {
    o.font = '400 13px ' + FONT; o.textBaseline = 'alphabetic';
    o.fillStyle = 'rgba(8,8,9,0.7)'; o.fillRect(0, 0, W, 36); o.fillStyle = 'rgba(196,33,28,.45)'; o.fillRect(0, 36, W, 1);
    var a = 'EDWARD_INDUSTRIES://'; o.fillStyle = '#9a948a'; o.fillText(a, 26, 23);
    o.fillStyle = '#c4211c'; o.fillText(nome.toUpperCase().replace(/\s+/g, '_').slice(0, 48), 26 + o.measureText(a).width, 23);
    var d = 'LIMINAL.EXE  ·  RADIO KAOSS LIVE  ·  ' + tc(t); o.fillStyle = '#9a948a'; o.fillText(d, W - 50 - o.measureText(d).width, 23);
    if (REC || Math.floor(t * 1.5) % 2 === 0) { o.fillStyle = '#c4211c'; o.beginPath(); o.arc(W - 30, 19, 5, 0, 7); o.fill(); }
  }
  function resetVolto() {
    V.trasm.nome = null; V.cam.Z = 1; V.EYE.split = 0; V.EYE.target = 1; V.EYE.tx = V.EYE.ty = V.EYE.px = V.EYE.py = 0;
    V.salta('canta');
  }
  function giro() {
    requestAnimationFrame(giro);
    var tr = tracce[ora];
    if (!tr || !tr.piano) { o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.drawImage(righe, 0, 0); return; }
    var A = tr.an, P = tr.piano, t = au.currentTime, fi = Math.max(0, Math.min(A.F - 1, Math.floor(t * A.fps)));
    var AU = { voce: A.voce[fi], colpo: au.paused ? 0 : A.colpo[fi], bassi: A.bassi[fi], lampo: 0 };
    window.STORIA_AUDIO = AU;
    gast = 0.12 + 0.55 * AU.colpo + 0.1 * AU.bassi;
    if (segI >= P.length || P[segI].t0 > t) segI = 0;
    while (segI + 1 < P.length && P[segI + 1].t0 <= t) segI++;
    var s = P[segI];
    if (segI !== segPrima) {
      if (segPrima >= 0 && P[segPrima].k !== s.k) cambio = t;
      if (s.k === 'V') { resetVolto(); s.fatte = 0; }
      segPrima = segI;
    }
    vbox.style.display = s.k === 'V' ? 'block' : 'none';
    L.classList.toggle('lm-fuori', s.k !== 'S');
    if (s.k === 'V') { while (s.fatte < s.cue.length && s.cue[s.fatte].t <= t) { var c = s.cue[s.fatte++]; if (c.c === 'apre' && (V.fase.nome === 'canta' || V.fase.nome === 'figura')) { V.trasm.nome = null; V.salta('apre'); } } }
    if (s.k === 'S' && ST) {
      // la pagina: la scena avanza; all'inizio, se prima c'era un altro disegno, si scende di uno schermo
      var prev = P[segI - 1], disc = prev && prev.k === 'S' ? Math.min(Math.max(0.35, A.beat), (s.t1 - s.t0) * 0.25) : 0, giroY = HSEZ - H, Y;
      if (t < s.t0 + disc) { var q = (t - s.t0) / disc; q = q * q * (3 - 2 * q); Y = s.top - H * (1 - q); }
      else Y = s.top + cl((t - s.t0 - disc) / Math.max(0.1, s.t1 - s.t0 - disc)) * giroY;
      Y += AU.colpo * 4;
      pag.style.transform = 'translateY(' + (-Y).toFixed(2) + 'px)';
    }
    // il fotogramma
    o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; if (FILTRO) o.filter = 'none';
    o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
    var sx = AU.colpo > 0.9 ? (Math.random() - 0.5) * 9 : 0;
    var srcC = s.k === 'S' ? stc : document.getElementById('rk-volto');
    if (srcC && srcC.width) o.drawImage(srcC, sx, 0, W, H);
    if (s.k === 'S' && stc && FILTRO) {   // il bagliore del fosforo, come nel sito
      mz.clearRect(0, 0, W / 2, H / 2); mz.drawImage(stc, 0, 0, W / 2, H / 2);
      o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.6; o.filter = 'blur(3px) brightness(1.8) saturate(1.4)';
      o.drawImage(mezzo, sx, 0, W, H); o.filter = 'none'; o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
    }
    var dc = t - cambio;
    if (dc >= 0 && dc < 0.35) {   // fra la discesa e la radio il segnale si strappa
      var e = 1 - dc / 0.35;
      for (var b = 0; b < 8; b++) { var y0 = Math.random() * H, hb = 14 + Math.random() * 80; o.drawImage(out, 0, y0, W, hb, (Math.random() - 0.5) * 180 * e, y0, W, hb); }
      o.fillStyle = 'rgba(196,33,28,' + (0.35 * e).toFixed(2) + ')'; o.fillRect(0, 0, W, H);
    }
    o.drawImage(righe, 0, 0);
    o.drawImage(grane[Math.floor(t * 30) % 4], 0, 0, W, H);
    barra(t, tr.nome);
    var buio = Math.max(t < 0.8 ? 1 - t / 0.8 : 0, t > A.dur - 2 ? (t - (A.dur - 2)) / 2 : 0);
    if (buio > 0) { o.fillStyle = 'rgba(0,0,0,' + Math.min(1, buio) + ')'; o.fillRect(0, 0, W, H); }
  }
  requestAnimationFrame(giro);
})();
