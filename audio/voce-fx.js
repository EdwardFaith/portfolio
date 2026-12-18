/* ============================================================
   GLI EFFETTI DELLA VOCE: il microfono passa da qui prima di uscire.
   Megafono, telefono, donna, bimbo, uomo, mostro, robot, alieno, eco, cattedrale,
   e «tono» (alzi o abbassi a mano). Si sente quello che esce (le cuffie!),
   e finisce anche nel rec. La bocca di Radio KaOsS continua a seguire la voce
   vera (prima dell'effetto), cosi' non perde le sillabe.
   Il cambio di tono e' fatto con due linee di ritardo che scorrono (nessuna
   libreria): funziona in ogni browser, la voce arriva con ~60 ms di ritardo.
   ============================================================ */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NOMI = [
    ['normale', 'NORMALE', 'la tua voce, senza effetto'],
    ['megafono', 'MEGAFONO', 'strillata, stretta, sporca'],
    ['telefono', 'TELEFONO', 'una radio vecchia'],
    ['donna', 'DONNA', 'piu\' acuta, piu\' chiara'],
    ['bimbo', 'BIMBO', 'vocina da bambino'],
    ['uomo', 'UOMO', 'voce grossa'],
    ['mostro', 'MOSTRO', 'cupa e rovinata'],
    ['robot', 'ROBOT', 'metallica, a scatti'],
    ['alieno', 'ALIENO', 'acuta e storta'],
    ['eco', 'ECO', 'la voce torna indietro'],
    ['cattedrale', 'CATTEDRALE', 'una chiesa enorme'],
    ['tono', 'TONO', 'scegli tu quanto (barra)']
  ];
  var STATO = { fx: 'normale', ascolta: false, tono: 0, quanto: 1 };
  try { var s0 = JSON.parse(localStorage.getItem('montatore-voce-fx') || '{}'); if (s0 && s0.fx) { STATO.fx = s0.fx; STATO.tono = +s0.tono || 0; STATO.ascolta = !!s0.ascolta; } } catch (e) { }
  var ISTANZA = null;   // la catena viva (c'e' solo mentre il microfono e' aperto)

  function salva() { try { localStorage.setItem('montatore-voce-fx', JSON.stringify({ fx: STATO.fx, tono: STATO.tono, ascolta: STATO.ascolta })); } catch (e) { } }
  function curva(k) {   // distorsione: piu' k e' alto piu' schiaccia
    var n = 2048, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    return c;
  }
  function riverbero(ctx, sec, decadi) {   // una stanza fatta di rumore che si spegne
    var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decadi); }
    return b;
  }

  /* ---- il cambio di tono: due ritardi che scorrono, con una finestra che li dissolve (somma sempre 1) ---- */
  function tono(ctx, rapporto) {
    var T = 0.1, n = Math.floor(ctx.sampleRate * T), i;
    var rampa = ctx.createBuffer(1, n, ctx.sampleRate), fin = ctx.createBuffer(1, n, ctx.sampleRate), rd = rampa.getChannelData(0), fd = fin.getChannelData(0);
    for (i = 0; i < n; i++) { rd[i] = i / n; var s = Math.sin(Math.PI * i / n); fd[i] = s * s; }
    var ing = ctx.createGain(), usc = ctx.createGain(), nodi = [ing, usc], fonti = [];
    var pendenza = (1 - rapporto) * T;   // quanto cambia il ritardo in un giro: negativo = piu' acuto
    var base = Math.max(0.006, -pendenza + 0.006);
    [0, T / 2].forEach(function (off) {
      var d = ctx.createDelay(1); d.delayTime.value = base;
      var mod = ctx.createGain(); mod.gain.value = pendenza;
      var fr = ctx.createBufferSource(); fr.buffer = rampa; fr.loop = true; fr.connect(mod); mod.connect(d.delayTime);
      var vol = ctx.createGain(); vol.gain.value = 0;
      var ff = ctx.createBufferSource(); ff.buffer = fin; ff.loop = true; ff.connect(vol.gain);
      ing.connect(d); d.connect(vol); vol.connect(usc);
      var t0 = ctx.currentTime + 0.02; fr.start(t0, off); ff.start(t0, off);
      nodi.push(d, mod, vol); fonti.push(fr, ff);
    });
    return { i: ing, o: usc, fine: function () { fonti.forEach(function (f) { try { f.stop(); } catch (e) { } }); nodi.forEach(function (x) { try { x.disconnect(); } catch (e) { } }); } };
  }
  function filtro(ctx, tipo, f, q, g) { var x = ctx.createBiquadFilter(); x.type = tipo; x.frequency.value = f; if (q != null) x.Q.value = q; if (g != null) x.gain.value = g; return x; }
  function catena(ctx, lista) {   // collega in fila dei nodi (o delle catene {i,o})
    for (var k = 0; k < lista.length - 1; k++) { var a = lista[k], b = lista[k + 1]; (a.o || a).connect(b.i || b); }
    return { i: lista[0].i || lista[0], o: lista[lista.length - 1].o || lista[lista.length - 1], fine: function () { lista.forEach(function (x) { if (x.fine) x.fine(); else try { x.disconnect(); } catch (e) { } }); } };
  }
  function schiaccia(ctx, k) { var w = ctx.createWaveShaper(); w.curve = curva(k); w.oversample = '2x'; return w; }
  function comp(ctx) { var c = ctx.createDynamicsCompressor(); c.threshold.value = -28; c.ratio.value = 8; c.attack.value = 0.004; c.release.value = 0.15; return c; }
  function gain(ctx, v) { var g = ctx.createGain(); g.gain.value = v; return g; }

  var COSTRUISCI = {
    normale: function (ctx) { var g = gain(ctx, 1); return { i: g, o: g, fine: function () { g.disconnect(); } }; },
    megafono: function (ctx) { return catena(ctx, [filtro(ctx, 'highpass', 650, 0.7), filtro(ctx, 'lowpass', 3300, 0.7), filtro(ctx, 'peaking', 1800, 1.1, 10), schiaccia(ctx, 40), comp(ctx), gain(ctx, 0.8)]); },
    telefono: function (ctx) { return catena(ctx, [filtro(ctx, 'highpass', 420, 0.9), filtro(ctx, 'lowpass', 2700, 0.9), schiaccia(ctx, 8), gain(ctx, 1.1)]); },
    donna: function (ctx) { return catena(ctx, [tono(ctx, 1.27), filtro(ctx, 'peaking', 2600, 0.9, 5), filtro(ctx, 'highshelf', 5000, null, 2), filtro(ctx, 'lowshelf', 200, null, -4)]); },
    bimbo: function (ctx) { return catena(ctx, [tono(ctx, 1.62), filtro(ctx, 'peaking', 3200, 0.9, 5), filtro(ctx, 'lowshelf', 300, null, -8)]); },
    uomo: function (ctx) { return catena(ctx, [tono(ctx, 0.76), filtro(ctx, 'lowshelf', 180, null, 6), filtro(ctx, 'highshelf', 4500, null, -4)]); },
    mostro: function (ctx) { return catena(ctx, [tono(ctx, 0.58), schiaccia(ctx, 18), filtro(ctx, 'lowshelf', 160, null, 8), filtro(ctx, 'lowpass', 2800, 0.8), gain(ctx, 0.9)]); },
    robot: function (ctx) {
      var ing = gain(ctx, 0), osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 55; osc.connect(ing.gain); osc.start();
      var c = catena(ctx, [ing, schiaccia(ctx, 6), filtro(ctx, 'highpass', 150, 0.7), gain(ctx, 1.5)]);
      var fine = c.fine; c.fine = function () { try { osc.stop(); } catch (e) { } fine(); }; return c;
    },
    alieno: function (ctx) {
      var ring = gain(ctx, 0), osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 36; osc.connect(ring.gain); osc.start();
      var lfo = ctx.createOscillator(), lg = gain(ctx, 6); lfo.frequency.value = 5; lfo.connect(lg); lg.connect(osc.frequency); lfo.start();
      var c = catena(ctx, [tono(ctx, 1.35), ring, filtro(ctx, 'highpass', 220, 0.8), gain(ctx, 1.6)]);
      var fine = c.fine; c.fine = function () { try { osc.stop(); lfo.stop(); } catch (e) { } fine(); }; return c;
    },
    eco: function (ctx) {
      var ing = gain(ctx, 1), usc = gain(ctx, 1), d = ctx.createDelay(1), fb = gain(ctx, 0.42), um = gain(ctx, 0.55), lp = filtro(ctx, 'lowpass', 3500, 0.7);
      d.delayTime.value = 0.3; ing.connect(usc); ing.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(um); um.connect(usc);
      return { i: ing, o: usc, fine: function () { [ing, usc, d, fb, um, lp].forEach(function (x) { x.disconnect(); }); } };
    },
    cattedrale: function (ctx) {
      var ing = gain(ctx, 1), usc = gain(ctx, 1), cv = ctx.createConvolver(), sec = gain(ctx, 1), um = gain(ctx, 0.9);
      cv.buffer = riverbero(ctx, 3.2, 2.4); ing.connect(sec); sec.connect(usc); ing.connect(cv); cv.connect(um); um.connect(usc);
      return { i: ing, o: usc, fine: function () { [ing, usc, cv, sec, um].forEach(function (x) { x.disconnect(); }); } };
    },
    tono: function (ctx) { var r = Math.pow(2, STATO.tono / 12); return tono(ctx, Math.max(0.5, Math.min(2, r))); }
  };

  /* ---- la catena viva: microfono -> effetto -> (cuffie / casse) e rec ---- */
  function crea(ctx, src, mediaDest) {
    var ing = ctx.createGain(), usc = ctx.createGain(), ascolto = ctx.createGain(); ascolto.gain.value = STATO.ascolta ? 1 : 0;
    src.connect(ing); usc.connect(ascolto); ascolto.connect(ctx.destination);
    if (mediaDest) usc.connect(mediaDest);   // il rec registra la voce con l'effetto, anche se non la senti
    var I = { ctx: ctx, ing: ing, usc: usc, ascolto: ascolto, ora: null, src: src };
    I.imposta = function () {
      if (I.ora) { try { ing.disconnect(I.ora.i); } catch (e) { } try { I.ora.o.disconnect(usc); } catch (e) { } I.ora.fine(); }
      var b = (COSTRUISCI[STATO.fx] || COSTRUISCI.normale)(ctx);
      ing.connect(b.i); b.o.connect(usc); I.ora = b;
    };
    I.ascoltaOra = function () { ascolto.gain.setTargetAtTime(STATO.ascolta ? 1 : 0, ctx.currentTime, 0.02); };
    I.chiudi = function () { try { src.disconnect(ing); } catch (e) { } try { if (I.ora) I.ora.fine(); } catch (e) { } [ing, usc, ascolto].forEach(function (x) { try { x.disconnect(); } catch (e) { } }); };
    I.imposta(); ISTANZA = I;
    return I;
  }
  function chiudi() { if (ISTANZA) { ISTANZA.chiudi(); ISTANZA = null; } }

  /* ---- i comandi nella scheda VOCE ---- */
  function interfaccia() {
    var L = $('vfx-lista'); if (!L) return;
    L.innerHTML = '';
    NOMI.forEach(function (n) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.f = n[0]; b.title = n[2];
      b.innerHTML = '<b>' + n[1] + '</b><small>' + n[2] + '</small>';
      b.onclick = function () {
        STATO.fx = n[0];
        // scegli un effetto e lo senti: spenta la voce normale non serve ascoltarsi
        if (n[0] !== 'normale') { STATO.ascolta = true; }
        else STATO.ascolta = false;
        salva(); aggiorna(); if (ISTANZA) { ISTANZA.imposta(); ISTANZA.ascoltaOra(); }
      };
      L.appendChild(b);
    });
    var cb = $('vfx-ascolta'), t = $('vfx-tono'), tv = $('vfx-tono-v');
    cb.onchange = function () { STATO.ascolta = cb.checked; salva(); if (ISTANZA) ISTANZA.ascoltaOra(); };
    t.oninput = function () {
      STATO.tono = +t.value; tv.textContent = (STATO.tono > 0 ? '+' : '') + STATO.tono;
      if (STATO.fx !== 'tono') { STATO.fx = 'tono'; STATO.ascolta = true; aggiorna(); }
      salva(); if (ISTANZA) { clearTimeout(t._t); t._t = setTimeout(function () { ISTANZA.imposta(); ISTANZA.ascoltaOra(); }, 90); }
    };
    t.value = STATO.tono; tv.textContent = (STATO.tono > 0 ? '+' : '') + STATO.tono;
    aggiorna();
  }
  function aggiorna() {
    var L = $('vfx-lista'); if (!L) return;
    Array.prototype.forEach.call(L.children, function (b) { b.classList.toggle('on', b.dataset.f === STATO.fx); });
    $('vfx-ascolta').checked = STATO.ascolta;
    var st = $('vfx-stato'); if (st) st.textContent = ISTANZA ? (STATO.fx === 'normale' ? 'voce normale' : 'effetto acceso: ' + STATO.fx.toUpperCase() + (STATO.ascolta ? ' · lo senti dalle casse/cuffie' : ' · non lo senti, va solo nel rec')) : 'si accende quando apri la VOCE o il live';
  }
  setInterval(aggiorna, 800);

  window.VoceFx = { crea: crea, chiudi: chiudi, imposta: function (f) { STATO.fx = f; salva(); aggiorna(); if (ISTANZA) ISTANZA.imposta(); }, nomi: NOMI, stato: STATO };
  interfaccia();
})();
