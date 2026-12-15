/* ============================================================
   L'ESPORTAZIONE — il video vero, in .mp4, a qualita' piena.
   Non registra lo schermo mentre suona: rifa' il montaggio da capo,
   un fotogramma alla volta, col tempo finto (il computer puo' metterci
   anche piu' della durata del pezzo, ma nessun fotogramma si perde).
   Ogni fotogramma va al codificatore H.264 del browser (WebCodecs), l'audio
   della traccia all'AAC, e mp4mux.js li mette nel file.
   Mentre esporta:
     - il tempo (performance.now, requestAnimationFrame) e' finto: lo spinge l'esportazione
     - Radio KaOsS "sente" la traccia lo stesso: gli analizzatori leggono lo spettro
       calcolato qui dalla traccia, al punto giusto
   Serve un browser con WebCodecs (Chrome, Edge). Se l'AAC non c'e', il video esce muto
   e l'audio si rimette in montaggio (e' lo stesso file che hai caricato).
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  function fftTab(N) {
    var rev = new Uint32Array(N), lg = Math.log2(N), i, j, co = new Float32Array(N / 2), si = new Float32Array(N / 2);
    for (i = 0; i < N; i++) { var r = 0; for (j = 0; j < lg; j++) r |= ((i >> j) & 1) << (lg - 1 - j); rev[i] = r; }
    for (i = 0; i < N / 2; i++) { co[i] = Math.cos(-2 * Math.PI * i / N); si[i] = Math.sin(-2 * Math.PI * i / N); }
    var win = new Float32Array(N); for (i = 0; i < N; i++) { var a = i / N; win[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * a) + 0.08 * Math.cos(4 * Math.PI * a); }
    return { rev: rev, co: co, si: si, N: N, win: win, re: new Float32Array(N), im: new Float32Array(N), mag: new Float32Array(N / 2) };
  }
  function fft(T) {
    var N = T.N, re = T.re, im = T.im, i, j, k, l;
    for (i = 0; i < N; i++) { j = T.rev[i]; if (j > i) { var a = re[i]; re[i] = re[j]; re[j] = a; a = im[i]; im[i] = im[j]; im[j] = a; } }
    for (l = 2; l <= N; l <<= 1) { var h = l >> 1, st = N / l; for (i = 0; i < N; i += l) for (k = 0; k < h; k++) { var wr = T.co[k * st], wi = T.si[k * st], xr = re[i + k + h] * wr - im[i + k + h] * wi, xi = re[i + k + h] * wi + im[i + k + h] * wr; re[i + k + h] = re[i + k] - xr; im[i + k + h] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi; } }
  }
  // gli analizzatori finti: lo spettro della traccia al tempo t, come lo darebbe getByteFrequencyData
  function ascoltoFinto(buf, tempo) {
    var tabs = {}, stato = new WeakMap(), d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0, sr = buf.sampleRate;
    return function (arr) {
      var N = this.fftSize || 2048; if (!tabs[N]) tabs[N] = fftTab(N); var T = tabs[N];
      var fine = Math.floor(tempo() * sr), i;
      for (i = 0; i < N; i++) { var j = fine - N + i, x = j >= 0 && j < d0.length ? (d0[j] + d1[j]) * 0.5 * 0.7 : 0; T.re[i] = x * T.win[i]; T.im[i] = 0; }
      fft(T);
      var S = stato.get(this); if (!S || S.length !== N / 2) { S = new Float32Array(N / 2); stato.set(this, S); }
      var tau = this.smoothingTimeConstant, lo = this.minDecibels, rg = this.maxDecibels - lo;
      for (i = 0; i < arr.length; i++) {
        if (i >= N / 2) { arr[i] = 0; continue; }
        var m = Math.sqrt(T.re[i] * T.re[i] + T.im[i] * T.im[i]) / N; S[i] = tau * S[i] + (1 - tau) * m;
        var db = S[i] > 0 ? 20 * Math.log10(S[i]) : -1000, v = 255 * (db - lo) / rg; arr[i] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
    };
  }

  var corre = null;
  function esporta(opz, avanza, finito) {
    if (corre) return;
    var tr = M.traccia(); if (!tr || !tr.buf) { finito('carica prima una traccia'); return; }
    if (!window.VideoEncoder) { finito('questo browser non ha WebCodecs: usa Chrome o Edge (oppure ● rec)'); return; }
    var fps = opz.fps || 30, mis = M.esportazione.misure(), Wv = mis[0], Hv = mis[1], dur = tr.an.dur, NF = Math.ceil(dur * fps);
    var buf = tr.buf, frq = buf.sampleRate, ch = Math.min(2, buf.numberOfChannels);
    var mux = new Mp4Mux({ larghezza: Wv, altezza: Hv, fps: fps, audio: { canali: ch, frequenza: frq } });
    var errore = null;
    var venc = new VideoEncoder({ output: function (c, m) { mux.video(c, m); }, error: function (e) { errore = e; } });
    var livello = Wv * Hv > 1920 * 1088 ? '640033' : Wv * Hv > 1280 * 720 || fps > 30 ? '64002A' : '64001F';
    var cfg = { codec: 'avc1.' + livello, width: Wv, height: Hv, bitrate: opz.bitrate || (Wv * Hv > 1e6 ? 16e6 : 9e6), framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' };
    // il tempo finto
    var VT = 0, coda = [], veroNow = performance.now, veroRaf = window.requestAnimationFrame, veroAudio = guiElements.audioElement;
    var t0 = 0, veroGet = window.AnalyserNode ? AnalyserNode.prototype.getByteFrequencyData : null, fermato = false;
    function rimetti() {
      performance.now = veroNow; window.requestAnimationFrame = veroRaf; guiElements.audioElement = veroAudio; M.tempo = null;
      if (veroGet) AnalyserNode.prototype.getByteFrequencyData = veroGet;
      var q = coda; coda = []; q.forEach(function (f) { veroRaf(f); });   // i giri ripartono col tempo vero
      corre = null;
    }
    corre = { ferma: function () { fermato = true; } };
    VideoEncoder.isConfigSupported(cfg).then(function (r) {
      if (!r.supported) { cfg.codec = 'avc1.42E01F'; delete cfg.latencyMode; }
      venc.configure(cfg);
      M.audio.pause();
      t0 = veroNow.call(performance);
      performance.now = function () { return t0 + VT; };
      window.requestAnimationFrame = function (f) { coda.push(f); return coda.length; };
      // aspetta un giro vero: tutti i giri (montatore, liminal, radio) passano sul tempo finto
      return new Promise(function (ok) { veroRaf(function () { veroRaf(ok); }); });
    }).then(function () {
      var k = 0;
      M.tempo = function () { return k / fps; };
      guiElements.audioElement = { paused: false };
      if (veroGet) AnalyserNode.prototype.getByteFrequencyData = ascoltoFinto(buf, function () { return k / fps; });
      M.esportazione.riparti();
      return new Promise(function (ok, ko) {
        function passo() {
          if (fermato) { ko(new Error('fermata')); return; }
          if (errore) { ko(errore); return; }
          var lotto = 0;
          while (k < NF && lotto < 3) {
            VT = k * 1000 / fps;
            var q = coda; coda = []; for (var i = 0; i < q.length; i++) q[i](t0 + VT);
            var vf = new VideoFrame(M.tela, { timestamp: Math.round(k * 1e6 / fps), duration: Math.round(1e6 / fps) });
            venc.encode(vf, { keyFrame: k % (fps * 2) === 0 }); vf.close();
            k++; lotto++;
          }
          avanza(k / NF);
          if (k >= NF) { ok(); return; }
          if (venc.encodeQueueSize > 6) setTimeout(passo, 20); else setTimeout(passo, 0);
        }
        passo();
      });
    }).then(function () { return venc.flush(); }).then(function () {
      venc.close();
      rimetti();
      // l'audio: la traccia intera in AAC
      if (!window.AudioEncoder) return 'muto';
      var acfg = { codec: 'mp4a.40.2', sampleRate: frq, numberOfChannels: ch, bitrate: 256000 };
      return AudioEncoder.isConfigSupported(acfg).then(function (r) {
        if (!r.supported) return 'muto';
        var aerr = null, aenc = new AudioEncoder({ output: function (c, m) { mux.audio(c, m); }, error: function (e) { aerr = e; } });
        aenc.configure(acfg);
        var L = buf.length, passo = 1024 * 8;
        for (var p = 0; p < L; p += passo) {
          var n = Math.min(passo, L - p), dati = new Float32Array(n * ch);
          for (var c = 0; c < ch; c++) dati.set(buf.getChannelData(c).subarray(p, p + n), c * n);
          var ad = new AudioData({ format: 'f32-planar', sampleRate: frq, numberOfFrames: n, numberOfChannels: ch, timestamp: Math.round(p / frq * 1e6), data: dati });
          aenc.encode(ad); ad.close();
        }
        return aenc.flush().then(function () { aenc.close(); return aerr ? 'muto' : 'ok'; });
      }).catch(function () { return 'muto'; });
    }).then(function (audio) {
      var blob = mux.fine(), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = tr.nome.replace(/[^\w\s.-]+/g, '').trim() + ' ' + (opz.nome || (Wv + 'x' + Hv)) + '.mp4';
      document.body.appendChild(a); a.click(); a.remove();
      finito(audio === 'ok' ? 'fatto: ' + a.download : 'fatto (senza audio: questo browser non codifica l\'AAC; rimetti la traccia in montaggio): ' + a.download);
    }).catch(function (e) {
      if (corre) rimetti();
      try { venc.close(); } catch (x) { }
      finito(e && e.message === 'fermata' ? 'esportazione fermata' : 'errore: ' + (e && e.message || e));
    });
  }
  window.Esporta = { via: esporta, ferma: function () { if (corre) corre.ferma(); }, inCorso: function () { return !!corre; } };
})();
