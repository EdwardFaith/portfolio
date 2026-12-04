/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   IL SUONO

   Niente file da scaricare: ogni rumore nasce al volo da un
   oscillatore e da un pezzo di rumore bianco. Le regole sono tre,
   e vengono prima della bravura:

     · PIANO       il volume massimo sta in MASTER: la spiaggia
                   mormora, non grida
     · POCHI       sei voci insieme al massimo; la settima si perde
     · DISTANZIATI fra due colpi uguali passa un tempo minimo (GAP),
                   così quaranta creature che cadono non diventano
                   una mitragliatrice

   Il silenzio si ricorda: chi spegne il suono lo trova spento anche
   dopo aver chiuso il browser (localStorage, chiave spiaggia.audio.v1).
   ============================================================ */
(function (root) {
  "use strict";

  var SP = root.SPIAGGIA || (root.SPIAGGIA = {});

  var STORE = "spiaggia.audio.v1";
  var MASTER = 0.16;      /* il tetto di tutto */
  var POLYPHONY = 6;      /* quante voci insieme */

  /* il tempo minimo fra due suoni con lo stesso nome, in secondi */
  var GAP = {
    swing: 0.075,
    hit: 0.055,
    kill: 0.07,
    hurt: 0.4,
    block: 0.24,
    heart: 0.14,
    power: 0.3,
    locked: 0.35,
    table: 0.5,
    win: 1.2,
    lose: 1.2,
    ui: 0.12
  };

  var ac = null;              /* l'AudioContext, creato al primo gesto */
  var master = null;          /* il guadagno che passa tutto */
  var noise = null;           /* il rumore bianco, riusato sempre */
  var wet = null;             /* l'ingresso del riverbero */
  var muted = false;
  var lastAt = Object.create(null);
  var ends = [];              /* quando finirà ogni voce accesa */
  var onChange = null;

  function load() {
    try {
      muted = root.localStorage.getItem(STORE) === "off";
    } catch (err) {
      muted = false;
    }
  }

  function save() {
    try {
      root.localStorage.setItem(STORE, muted ? "off" : "on");
    } catch (err) { /* niente memoria: il silenzio vale per questa visita */ }
    if (typeof onChange === "function") onChange(muted);
  }

  /* ------------------------------------------------------------
     IL CONTESTO: pigro, e sempre ripreso dopo un gesto
     ------------------------------------------------------------ */
  function context() {
    if (!ac) {
      try {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = MASTER;
        master.connect(ac.destination);
        noise = makeNoise(ac);
        /* LA STANZA DEL SOGNO: un riverbero lungo e scuro, fatto in casa
           (rumore che si spegne in 3,2 secondi). Ogni suono ne manda un
           po' qui dentro: la spiaggia è grande e vuota, e deve sentirsi */
        try {
          var len = Math.floor(ac.sampleRate * 3.2), ir = ac.createBuffer(2, len, ac.sampleRate);
          for (var ch = 0; ch < 2; ch++) {
            var dd = ir.getChannelData(ch);
            for (var j = 0; j < len; j++) dd[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 2.6);
          }
          var conv = ac.createConvolver(); conv.buffer = ir;
          var tono = ac.createBiquadFilter(); tono.type = "lowpass"; tono.frequency.value = 3200;
          wet = ac.createGain(); wet.gain.value = 0.9;
          wet.connect(conv); conv.connect(tono); tono.connect(master);
        } catch (e) { wet = null; }
      } catch (err) {
        ac = null;
        master = null;
        return null;
      }
    }
    if (ac.state === "suspended" && ac.resume) {
      try { ac.resume(); } catch (err) { /* il browser deciderà */ }
    }
    return ac;
  }

  /* mezzo secondo di rumore bianco, uguale per tutti i soffi */
  function makeNoise(a) {
    try {
      var n = Math.floor(a.sampleRate * 0.5) || 22050;
      var buf = a.createBuffer(1, n, a.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    } catch (err) {
      return null;
    }
  }

  /* ------------------------------------------------------------
     IL BUDGET DELLE VOCI
     ------------------------------------------------------------ */
  function budget(at, dur) {
    for (var i = ends.length - 1; i >= 0; i--) {
      if (ends[i] <= at) ends.splice(i, 1);
    }
    if (ends.length >= POLYPHONY) return false;
    ends.push(at + dur);
    return true;
  }


  /* una nota: attacco corto, coda che si spegne */
  function tone(o) {
    var a = context();
    if (!a || !master) return;
    var t0 = a.currentTime + (o.delay || 0);
    var dur = o.dur || 0.15;
    if (!budget(t0, dur)) return;

    var osc = a.createOscillator();
    var g = a.createGain();
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(Math.max(20, o.f), t0);
    if (o.f2) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(o.g, t0 + Math.min(0.02, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    mandaRiverbero(a, g, o.rev == null ? 0.35 : o.rev);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function mandaRiverbero(a, nodo, quanto) {
    if (!wet || !quanto) return;
    try { var sg = a.createGain(); sg.gain.value = quanto; nodo.connect(sg); sg.connect(wet); } catch (e) { }
  }

  /* un soffio: la spada, la sabbia, il colpo che passa vicino */
  function hiss(o) {
    var a = context();
    if (!a || !master) return;
    if (!noise) {
      tone({ type: "triangle", f: o.f || 1400, f2: (o.f || 1400) * 0.4, dur: o.dur, g: o.g });
      return;
    }

    var t0 = a.currentTime + (o.delay || 0);
    var dur = o.dur || 0.12;
    if (!budget(t0, dur)) return;

    var src = a.createBufferSource();
    src.buffer = noise;
    var g = a.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(o.g, t0 + (o.att || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (o.bp) {
      /* il fruscio passa in un filtro che si sposta: è questo che
         fa sembrare una lama che taglia l'aria, invece di una radio */
      var bp = a.createBiquadFilter();
      bp.type = "bandpass"; bp.Q.value = o.q || 1.6;
      bp.frequency.setValueAtTime(o.bp[0], t0);
      bp.frequency.exponentialRampToValueAtTime(o.bp[1], t0 + dur);
      src.connect(bp); bp.connect(g);
    } else src.connect(g);
    g.connect(master);
    mandaRiverbero(a, g, o.rev == null ? 0.2 : o.rev);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  /* ------------------------------------------------------------
     IL CATALOGO — tutto quello che la spiaggia dice
     ------------------------------------------------------------ */
  var SOUNDS = {
    /* la spada taglia l'aria: solo aria, nessun metallo */
    swing: function () {
      var su = Math.random() < 0.5;
      hiss({ dur: 0.17, g: 0.085, bp: su ? [700, 3400] : [3000, 800], q: 2.2, att: 0.03, rev: 0.15 });
    },

    /* un colpo a segno, sordo */
    hit: function () {
      tone({ type: "sine", f: 150, f2: 58, dur: 0.14, g: 0.2, rev: 0.12 });
      tone({ type: "triangle", f: 420, f2: 210, dur: 0.06, g: 0.06, rev: 0.1 });
      hiss({ dur: 0.07, g: 0.05, bp: [2400, 900], q: 0.9, rev: 0.1 });
    },

    /* la creatura cade */
    kill: function () {
      /* un tonfo, e una scia di vetro che sale e si perde nel riverbero */
      tone({ type: "sine", f: 240, f2: 70, dur: 0.24, g: 0.12, rev: 0.2 });
      tone({ type: "sine", f: [1047, 1319, 1568][(Math.random() * 3) | 0], dur: 0.5, g: 0.022, delay: 0.04, rev: 0.9 });
      hiss({ dur: 0.18, g: 0.03, bp: [5000, 1200], rev: 0.5 });
    },

    /* ti hanno preso: basso, corto, e basta */
    hurt: function () { tone({ type: "sawtooth", f: 148, f2: 62, dur: 0.24, g: 0.12 }); },

    /* lo scudo tiene: un ping di vetro */
    block: function () { tone({ type: "sine", f: 940, f2: 660, dur: 0.15, g: 0.07 }); },

    /* un cuore raccolto: due note che salgono */
    heart: function () {
      tone({ type: "triangle", f: 560, dur: 0.1, g: 0.1 });
      tone({ type: "triangle", f: 840, dur: 0.14, g: 0.08, delay: 0.09 });
    },

    /* un potere che si accende */
    power: function () {
      tone({ type: "sine", f: 300, f2: 960, dur: 0.42, g: 0.08, rev: 0.7 });
      tone({ type: "triangle", f: 600, f2: 1920, dur: 0.42, g: 0.025, delay: 0.03, rev: 0.8 });
    },

    /* il tavolo è sigillato */
    locked: function () {
      tone({ type: "square", f: 96, dur: 0.09, g: 0.05 });
      tone({ type: "square", f: 76, dur: 0.12, g: 0.045, delay: 0.1 });
    },

    /* ti siedi, o ti alzi */
    table: function () { tone({ type: "sine", f: 190, f2: 122, dur: 0.2, g: 0.07 }); },

    /* il tavolo si chiude: tre note che salgono */
    win: function () {
      tone({ type: "sine", f: 392, dur: 0.45, g: 0.08 });
      tone({ type: "sine", f: 523, dur: 0.45, g: 0.075, delay: 0.16 });
      tone({ type: "sine", f: 659, dur: 0.9, g: 0.07, delay: 0.32, rev: 0.8 });
      tone({ type: "sine", f: 988, dur: 1.4, g: 0.03, delay: 0.5, rev: 1 });
    },

    /* ti hanno steso: due note che scendono */
    lose: function () {
      tone({ type: "sine", f: 196, dur: 0.5, g: 0.09 });
      tone({ type: "sine", f: 131, dur: 0.8, g: 0.08, delay: 0.2 });
    },

    /* un tocco, niente di più */
    ui: function () { tone({ type: "sine", f: 720, dur: 0.07, g: 0.045 }); }
  };

  /* ============================================================
     IL VENTO — il fondo della spiaggia
     Non è un effetto: è l'aria. Un soffio filtrato che si apre e si
     chiude lentissimo (un LFO da sette centesimi di hertz), e due
     droni bassi sotto: la nota che non si sente, ma se manca si
     sente. Quando si mena le mani il vento si abbassa, perché il
     tavolo deve avere il suo silenzio.
     ============================================================ */
  var WIND_MASTER = 0.34;
  var WIND_DUCK = 0.09;
  var wind = null;

  function startWind() {
    if (wind) return true;
    if (muted) return false;
    var a = context();
    if (!a) return false;
    try {
      var g = a.createGain();
      g.gain.value = 0.0001;
      g.connect(master);

      var src = a.createBufferSource();
      src.buffer = noise || makeNoise(a);
      if (!src.buffer) return false;
      src.loop = true;

      var lp = a.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 440;
      lp.Q.value = 0.8;

      var corpo = a.createGain();
      corpo.gain.value = 0.55;

      src.connect(lp);
      lp.connect(corpo);
      corpo.connect(g);
      src.start();

      /* il respiro: il filtro si apre e si chiude, e il vento gira */
      var lfo = a.createOscillator(), lfoG = a.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.07;
      lfoG.gain.value = 240;
      lfo.connect(lfoG);
      lfoG.connect(lp.frequency);
      lfo.start();

      /* due droni: 49 Hz e una quinta sopra, appena percettibili */
      var droni = [];
      var note = [[49, "sine", 0.020], [73.5, "triangle", 0.012]];
      for (var i = 0; i < note.length; i++) {
        var o = a.createOscillator(), og = a.createGain();
        o.type = note[i][1];
        o.frequency.value = note[i][0];
        og.gain.value = note[i][2];
        o.connect(og);
        og.connect(g);
        o.start();
        droni.push(o);
      }

      /* LE ONDE: ogni otto secondi una risacca che sale e si ritira
         (rumore scuro con una busta lenta), a destra o a sinistra */
      var risacca = function () {
        if (!wind || !noise) return;
        try {
          var t0 = a.currentTime, d = 3.6 + Math.random() * 2;
          var s2 = a.createBufferSource(); s2.buffer = noise; s2.loop = true;
          var f2 = a.createBiquadFilter(); f2.type = "lowpass";
          f2.frequency.setValueAtTime(300, t0);
          f2.frequency.linearRampToValueAtTime(1300, t0 + d * 0.4);
          f2.frequency.linearRampToValueAtTime(260, t0 + d);
          var g2 = a.createGain();
          g2.gain.setValueAtTime(0.0001, t0);
          g2.gain.linearRampToValueAtTime(0.32, t0 + d * 0.4);
          g2.gain.linearRampToValueAtTime(0.0001, t0 + d);
          var pan = a.createStereoPanner ? a.createStereoPanner() : null;
          s2.connect(f2); f2.connect(g2);
          if (pan) { pan.pan.value = Math.random() * 1.2 - 0.6; g2.connect(pan); pan.connect(g); } else g2.connect(g);
          mandaRiverbero(a, g2, 0.25);
          s2.start(t0); s2.stop(t0 + d + 0.1);
        } catch (e) { }
      };
      /* IL SOGNO: un accordo che respira (re minore con la nona),
         sinusoidi un filo stonate fra loro, e ogni tanto una nota di
         carillon che cade nel riverbero. Sotto a tutto, mai sopra */
      var pad = a.createGain(); pad.gain.value = 0.0001; pad.connect(g);
      var padLp = a.createBiquadFilter(); padLp.type = "lowpass"; padLp.frequency.value = 900;
      padLp.connect(pad); mandaRiverbero(a, pad, 0.9);
      var accordi = [[146.8, 174.6, 220, 329.6], [130.8, 164.8, 196, 293.7], [116.5, 146.8, 174.6, 261.6], [130.8, 155.6, 196, 293.7]];
      var voci = [];
      for (var v = 0; v < 4; v++) {
        for (var dt2 = -1; dt2 <= 1; dt2 += 2) {
          var ov = a.createOscillator(), ovg = a.createGain();
          ov.type = "sine"; ov.frequency.value = accordi[0][v]; ov.detune.value = dt2 * 6;
          ovg.gain.value = 0.05 / (v + 1);
          ov.connect(ovg); ovg.connect(padLp); ov.start();
          voci.push(ov);
        }
      }
      pad.gain.linearRampToValueAtTime(0.5, a.currentTime + 8);
      var quale = 0;
      var cambia = function () {
        if (!wind) return;
        quale = (quale + 1) % accordi.length;
        var t0 = a.currentTime;
        for (var i2 = 0; i2 < voci.length; i2++) {
          voci[i2].frequency.cancelScheduledValues(t0);
          voci[i2].frequency.setValueAtTime(voci[i2].frequency.value, t0);
          voci[i2].frequency.linearRampToValueAtTime(accordi[quale][i2 >> 1], t0 + 3);
        }
      };
      var PENTA = [587.3, 659.3, 784, 880, 1046.5, 1174.7];
      var carillon = function () {
        if (!wind || Math.random() < 0.35) return;
        var f0 = PENTA[(Math.random() * PENTA.length) | 0];
        tone({ type: "sine", f: f0, dur: 1.6, g: 0.018, rev: 1.4 });
        if (Math.random() < 0.4) tone({ type: "sine", f: f0 * 1.5, dur: 1.4, g: 0.01, delay: 0.35, rev: 1.4 });
      };
      var timers = [root.setInterval(risacca, 8200), root.setInterval(cambia, 14000), root.setInterval(carillon, 3100)];
      root.setTimeout(risacca, 1500);

      /* si accende in quattro secondi: chi entra non sente uno stacco */
      g.gain.linearRampToValueAtTime(WIND_MASTER, a.currentTime + 4);

      wind = { g: g, src: src, lfo: lfo, droni: droni.concat(voci), filtro: lp, timers: timers };
      return true;
    } catch (err) {
      return false;
    }
  }

  function stopWind() {
    if (!wind) return;
    var a = ac, w = wind;
    wind = null;
    if (w.timers) for (var ti = 0; ti < w.timers.length; ti++) root.clearInterval(w.timers[ti]);
    try {
      var t = a.currentTime;
      w.g.gain.cancelScheduledValues(t);
      w.g.gain.setValueAtTime(w.g.gain.value || 0.0001, t);
      w.g.gain.linearRampToValueAtTime(0.0001, t + 0.9);
    } catch (err) { /* se non si può spegnere piano, si spegne dopo */ }
    root.setTimeout(function () {
      try { w.src.stop(); } catch (e) { }
      try { w.lfo.stop(); } catch (e) { }
      for (var i = 0; i < w.droni.length; i++) { try { w.droni[i].stop(); } catch (e) { } }
    }, 1000);
  }

  /* abbassare il vento quando si combatte: on = true lo mette sotto */
  function duckWind(on) {
    if (!wind || !ac) return false;
    try {
      var t = ac.currentTime;
      wind.g.gain.cancelScheduledValues(t);
      wind.g.gain.setValueAtTime(wind.g.gain.value || 0.0001, t);
      wind.g.gain.linearRampToValueAtTime(on ? WIND_DUCK : WIND_MASTER, t + 0.7);
      return true;
    } catch (err) {
      return false;
    }
  }


  /* ------------------------------------------------------------
     SUONARE
     Ritorna true se il suono è davvero partito.
     ------------------------------------------------------------ */
  function play(name) {
    if (muted) return false;
    var fn = SOUNDS[name];
    if (!fn) return false;

    var a = context();
    if (!a) return false;

    var now = a.currentTime;
    var gap = GAP[name] == null ? 0.1 : GAP[name];
    if (lastAt[name] != null && now - lastAt[name] < gap) return false;
    lastAt[name] = now;

    try {
      fn();
    } catch (err) {
      return false;
    }
    return true;
  }

  /* il primo gesto dell'utente: qui il contesto può nascere */
  function unlock() {
    var a = context();
    if (!a) return false;
    if (a.state === "suspended" && a.resume) {
      try { a.resume(); } catch (err) { /* niente */ }
    }
    return true;
  }

  function setMuted(v) {
    muted = !!v;
    if (muted) { ends.length = 0; stopWind(); }
    else startWind();
    save();
    return muted;
  }

  /* chi lascia la pagina (un'altra scheda, il telefono in tasca) non
     deve sentire la spiaggia che continua: il contesto si sospende */
  if (root.document) {
    root.document.addEventListener("visibilitychange", function () {
      if (!ac) return;
      try { if (root.document.hidden) ac.suspend(); else if (!muted) ac.resume(); } catch (e) { }
    });
    root.addEventListener("pagehide", function () { try { if (ac) ac.suspend(); } catch (e) { } });
  }

  load();

  SP.Sound = {
    play: play,
    unlock: unlock,
    isMuted: function () { return muted; },
    setMuted: setMuted,
    toggle: function () { return setMuted(!muted); },
    onChange: function (fn) { onChange = fn; },
    /* il vento della spiaggia: si accende una volta e resta acceso */
    wind: function (on) {
      if (on) return startWind();
      stopWind();
      return false;
    },
    /* il vento si abbassa quando si mena le mani */
    duck: duckWind,
    isWindOn: function () { return !!wind; },
    MASTER: MASTER
  };
})(window);


