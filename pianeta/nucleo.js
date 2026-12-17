/* ============================================================
   IL PIANETA — IL NUCLEO (nucleo.js)
   Dopo la stazione non ci sono più le stanze: c'è un pianeta intero,
   fatto a blocchi, che si scava e si costruisce, e che gira su sé
   stesso — chi cammina sempre dritto torna da dove è partito, come nel
   giro del corridoio del museo.

   Qui stanno le cose che servono a tutti gli altri fogli:
     · le misure del mondo (il blocco, la larghezza, l'altezza)
     · i numeri a caso che non sono a caso (hash, seme, rumore)
     · i tasti e il mouse
     · il suono: un sintetizzatore piccolo, niente file

   Tutti gli altri fogli si appendono a window.PIANETA (qui: P).
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA = root.PIANETA || {};
  var doc = root.document;

  /* ---- le misure ---------------------------------------------
     TS  il lato di un blocco, in pixel di mondo
     LW  quanti blocchi fa il giro del pianeta (si richiude su sé stesso)
     LH  quanti blocchi dal cielo al fondo d'inchiostro
     IL MONDO GRANDE: 8000 × 720 (prima era 1400 × 360). Non nasce
     tutto insieme: nasce a regioni, vicino a chi lo guarda (terra.js),
     e si disegna a riquadri (blocchi.js). Per le prove si può chiedere
     un'altra misura: ?lw=4000&lh=540 (multipli di 20).
     Il rumore si richiude da solo su qualunque giro: la cella vera è
     il giro diviso un numero intero di celle (rumore1, rumore2). */
  function misuraChiesta(k, def, min, max) {
    try {
      var m = new RegExp("[?&]" + k + "=(\\d+)").exec(String((root.location && root.location.search) || ""));
      if (!m) return def;
      var v = Math.round(+m[1] / 20) * 20;
      return v < min ? min : v > max ? max : v;
    } catch (e) { return def; }
  }
  var TS = P.TS = 20;
  var LW = P.LW = misuraChiesta("lw", 8000, 1400, 16000);
  var LH = P.LH = misuraChiesta("lh", 720, 360, 1000);
  var WPX = P.WPX = LW * TS;
  P.HPX = LH * TS;

  /* ============================================================
     I NUMERI
     ============================================================ */
  function hash(n) {
    var v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  }
  /* un hash intero, per le celle: veloce e senza seni */
  function ih(x, y, s) {
    var h = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 1442695041;
    h = (h ^ (h >>> 13)) * 1274126177;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }
  function mulberry(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fra(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function liscio(k) { return k * k * (3 - 2 * k); }
  function rgba(hex, a) {
    var p = parseInt(hex.slice(1), 16);
    return "rgba(" + ((p >> 16) & 255) + "," + ((p >> 8) & 255) + "," + (p & 255) + "," + a + ")";
  }
  function mix(h1, h2, k) {
    var a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
    var r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, k));
    var g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, k));
    var bl = Math.round(lerp(a & 255, b & 255, k));
    return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }

  /* il giro: un blocco a x = -1 è il blocco a x = LW-1 */
  function giraT(x) { x = x % LW; return x < 0 ? x + LW : x; }
  function giraPx(x) { x = x % WPX; return x < 0 ? x + WPX : x; }
  /* la distanza più corta fra due x sul giro (b - a) */
  function dxPx(a, b) {
    var d = (b - a) % WPX;
    if (d > WPX / 2) d -= WPX;
    if (d < -WPX / 2) d += WPX;
    return d;
  }
  function dxT(a, b) {
    var d = (b - a) % LW;
    if (d > LW / 2) d -= LW;
    if (d < -LW / 2) d += LW;
    return d;
  }

  /* ---- il rumore che si richiude -----------------------------
     Valore su un reticolo di celle; il reticolo sulle x ha periodo
     LW/cella, quindi il rumore all'ultimo blocco combacia col primo. */
  function rumore1(x, cella, seme) {
    var per = Math.max(1, Math.round(LW / cella));
    cella = LW / per;
    var fx = x / cella, i = Math.floor(fx), k = liscio(fx - i);
    var a = ih(((i % per) + per) % per, 0, seme), b = ih((((i + 1) % per) + per) % per, 0, seme);
    return a + (b - a) * k;
  }
  function rumore2(x, y, cx, cy, seme) {
    var per = Math.max(1, Math.round(LW / cx));
    cx = LW / per;
    var fx = x / cx, fy = y / cy;
    var ix = Math.floor(fx), iy = Math.floor(fy);
    var kx = liscio(fx - ix), ky = liscio(fy - iy);
    var x0 = ((ix % per) + per) % per, x1 = (x0 + 1) % per;
    var a = ih(x0, iy, seme), b = ih(x1, iy, seme);
    var c = ih(x0, iy + 1, seme), d = ih(x1, iy + 1, seme);
    var ab = a + (b - a) * kx, cd = c + (d - c) * kx;
    return ab + (cd - ab) * ky;
  }
  /* tre ottave: celle sempre divisori del giro */
  function fbm2(x, y, cx, cy, seme) {
    return rumore2(x, y, cx, cy, seme) * 0.55 +
      rumore2(x, y, cx / 2, cy / 2, seme + 7) * 0.3 +
      rumore2(x, y, cx / 5, cy / 5, seme + 13) * 0.15;
  }

  P.u = {
    hash: hash, ih: ih, mulberry: mulberry, fra: fra, lerp: lerp, liscio: liscio,
    rgba: rgba, mix: mix, giraT: giraT, giraPx: giraPx, dxPx: dxPx, dxT: dxT,
    rumore1: rumore1, rumore2: rumore2, fbm2: fbm2
  };

  /* ============================================================
     I TASTI E IL MOUSE
     `giu` è quello che è tenuto; `premuto` è quello che è stato
     premuto in questo fotogramma (si svuota a fine ciclo).
     ============================================================ */
  var giu = P.giu = {};
  var premuto = P.premuto = {};
  var MAPPA = {
    KeyA: "sx", ArrowLeft: "sx", KeyD: "dx", ArrowRight: "dx",
    KeyW: "su", ArrowUp: "su", KeyS: "giu", ArrowDown: "giu",
    Space: "salto", ShiftLeft: "corsa", ShiftRight: "corsa",
    KeyE: "usa", KeyI: "zaino", Tab: "zaino", KeyQ: "butta",
    KeyM: "mappa", KeyZ: "strato", KeyF: "colpo", KeyG: "rampino",
    KeyH: "aiuto", KeyC: "lavoro",
    Digit1: "s1", Digit2: "s2", Digit3: "s3", Digit4: "s4", Digit5: "s5",
    Digit6: "s6", Digit7: "s7", Digit8: "s8", Digit9: "s9", Digit0: "s10"
  };
  P.fermo = function () { return !!(P.inPausa && P.inPausa()); };

  function tastoDi(e) {
    var c = e.code;
    if (!c && e.key) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === " ") c = "Space";
      else if (/^[a-z]$/.test(k)) c = "Key" + k.toUpperCase();
      else if (/^[0-9]$/.test(k)) c = "Digit" + k;
      else c = k;
    }
    return MAPPA[c] || null;
  }
  if (root.addEventListener) {
    root.addEventListener("keydown", function (e) {
      var n = tastoDi(e);
      if (!n) return;
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (n === "zaino" || n === "salto" || n === "su" || n === "giu") e.preventDefault();
      if (!giu[n]) premuto[n] = true;
      giu[n] = true;
      P.accendiSuono();
    });
    root.addEventListener("keyup", function (e) {
      var n = tastoDi(e);
      if (n) giu[n] = false;
    });
    root.addEventListener("blur", function () {
      for (var k in giu) if (giu.hasOwnProperty(k)) giu[k] = false;
      mouse.sin = mouse.des = false;
    });
  }

  /* il mouse: x,y in pixel di schermo (CSS). sin/des tenuti,
     sinP/desP premuti in questo fotogramma, rotella sommata */
  var mouse = P.mouse = { x: 0, y: 0, sin: false, des: false, sinP: false, desP: false, rot: 0, mosso: false, su: false };
  P.azzeraFotogramma = function () {
    for (var k in premuto) if (premuto.hasOwnProperty(k)) delete premuto[k];
    mouse.sinP = mouse.desP = false;
    mouse.rot = 0;
  };

  P.montaMouse = function (el) {
    el.addEventListener("mousemove", function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.mosso = true;
    });
    el.addEventListener("mousedown", function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      if (e.button === 0) { mouse.sin = true; mouse.sinP = true; }
      if (e.button === 2) { mouse.des = true; mouse.desP = true; }
      P.accendiSuono();
      e.preventDefault();
    });
    root.addEventListener("mouseup", function (e) {
      if (e.button === 0) mouse.sin = false;
      if (e.button === 2) mouse.des = false;
    });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    el.addEventListener("wheel", function (e) {
      mouse.rot += e.deltaY > 0 ? 1 : (e.deltaY < 0 ? -1 : 0);
      e.preventDefault();
    }, { passive: false });
  };

  /* ============================================================
     IL SUONO — un sintetizzatore piccolo
     Niente file: rumore filtrato e oscillatori. Si accende col primo
     gesto (il browser non lascia prima). Il fondo è un ronzio basso
     che cambia con il bioma e con la notte.
     ============================================================ */
  var A = null, master = null, fondo = null, suonoOn = false;
  var SPENTO = "pianeta:suono";
  function spentoSalvato() {
    try { return root.localStorage && root.localStorage.getItem(SPENTO) === "0"; } catch (e) { return false; }
  }
  var buffRumore = null;
  function rumoreBuf() {
    if (buffRumore) return buffRumore;
    var n = A.sampleRate * 1.2, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    buffRumore = b;
    return b;
  }
  P.accendiSuono = function () {
    if (suonoOn || spentoSalvato()) return;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    try {
      if (!A) {
        A = new AC();
        master = A.createGain();
        master.gain.value = 0.55;
        master.connect(A.destination);
        fondoAvvia();
      }
      if (A.state === "suspended") A.resume();
      suonoOn = true;
      master.gain.setTargetAtTime(0.55, A.currentTime, 0.2);
    } catch (e) { A = null; }
  };
  P.spegniSuono = function () {
    suonoOn = false;
    if (master) master.gain.setTargetAtTime(0, A.currentTime, 0.1);
  };
  P.suonoAcceso = function () { return suonoOn; };
  P.suonoInterruttore = function () {
    if (suonoOn) {
      P.spegniSuono();
      try { root.localStorage.setItem(SPENTO, "0"); } catch (e) { }
    } else {
      try { root.localStorage.removeItem(SPENTO); } catch (e) { }
      P.accendiSuono();
    }
    return suonoOn;
  };

  function fondoAvvia() {
    /* due oscillatori bassi e un vento di rumore: il pianeta respira */
    var g = A.createGain(); g.gain.value = 0.0; g.connect(master);
    var o1 = A.createOscillator(), o2 = A.createOscillator();
    o1.type = "sine"; o2.type = "triangle";
    o1.frequency.value = 55; o2.frequency.value = 82.4;
    var go1 = A.createGain(), go2 = A.createGain();
    go1.gain.value = 0.10; go2.gain.value = 0.035;
    o1.connect(go1); o2.connect(go2); go1.connect(g); go2.connect(g);
    var n = A.createBufferSource(); n.buffer = rumoreBuf(); n.loop = true;
    var f = A.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 380; f.Q.value = 0.4;
    var gn = A.createGain(); gn.gain.value = 0.09;
    n.connect(f); f.connect(gn); gn.connect(g);
    o1.start(); o2.start(); n.start();
    fondo = { g: g, o1: o1, o2: o2, f: f, gn: gn };
  }
  var NOTE = { mare: [49, 73.4], spiaggia: [55, 82.4], bosco: [46.2, 69.3], rovine: [51.9, 77.8],
    citta: [58.3, 87.3], fabbriche: [41.2, 61.7], piana: [43.7, 65.4], sotto: [36.7, 55],
    /* le regioni del mondo grande: ognuna il suo accordo di fondo */
    palude: [43.7, 61.7], capelli: [49, 69.3], grano: [55, 77.8], allagata: [46.2, 61.7],
    lunapark: [61.7, 92.5], ghiaccio: [65.4, 98], televisori: [51.9, 73.4], balena: [36.7, 49],
    antenne: [58.3, 82.4], denti: [41.2, 55] };
  P.ambiente = function (bioma, notte, sotto) {
    if (!A || !fondo) return;
    var t = A.currentTime;
    var n = NOTE[sotto ? "sotto" : bioma] || NOTE.spiaggia;
    fondo.o1.frequency.setTargetAtTime(n[0], t, 1.5);
    fondo.o2.frequency.setTargetAtTime(n[1] * (notte ? 0.944 : 1), t, 1.5);
    fondo.f.frequency.setTargetAtTime(sotto ? 180 : (bioma === "mare" ? 700 : 380), t, 1.2);
    fondo.gn.gain.setTargetAtTime(sotto ? 0.05 : (bioma === "mare" ? 0.16 : 0.09), t, 1.2);
    fondo.g.gain.setTargetAtTime(suonoOn ? (notte ? 0.8 : 0.6) * P.quiete : 0, t, 0.8);
  };

  /* un colpo di rumore filtrato */
  function soffio(dur, freq, q, vol, tipo, scendi) {
    var t = A.currentTime;
    var s = A.createBufferSource(); s.buffer = rumoreBuf();
    var f = A.createBiquadFilter(); f.type = tipo || "bandpass"; f.frequency.value = freq; f.Q.value = q || 1;
    if (scendi) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * scendi), t + dur);
    var g = A.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02);
  }
  /* una nota che scivola */
  function nota(dur, f0, f1, vol, tipo) {
    var t = A.currentTime;
    var o = A.createOscillator(); o.type = tipo || "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = A.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  /* ---- per la settimana (settimana.js): note e soffi a comando ----
     P.quiete abbassa il respiro del pianeta: il silenzio, usato apposta */
  P.quiete = 1;
  P.nota = function (f0, f1, dur, vol, tipo, dopo, att) {
    if (!suonoOn || !A) return;
    var t = A.currentTime + (dopo || 0);
    var o = A.createOscillator(); o.type = tipo || "sine";
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    var g = A.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t + (att || 0.012));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  };
  P.soffio = function (dur, freq, q, vol, tipo, scendi) { if (suonoOn && A) soffio(dur, freq, q, vol, tipo, scendi); };
  var ultimo = {};
  P.snd = function (nome, v) {
    if (!suonoOn || !A) return;
    var t = A.currentTime;
    /* lo stesso suono non si accavalla più di tanto */
    if (ultimo[nome] && t - ultimo[nome] < 0.035) return;
    ultimo[nome] = t;
    v = v == null ? 1 : v;
    try {
      switch (nome) {
        case "scava": soffio(0.09, 300 + Math.random() * 200, 2, 0.20 * v, "bandpass"); break;
        case "rompi": soffio(0.22, 500, 0.8, 0.32 * v, "lowpass", 0.3); nota(0.12, 180, 70, 0.12 * v, "triangle"); break;
        case "posa": nota(0.07, 220, 140, 0.18 * v, "triangle"); soffio(0.05, 900, 1, 0.08 * v); break;
        case "passo": soffio(0.05, 700 + Math.random() * 300, 3, 0.05 * v, "bandpass"); break;
        case "salto": nota(0.12, 260, 420, 0.06 * v, "sine"); break;
        case "atterra": soffio(0.08, 260, 1, 0.12 * v, "lowpass"); break;
        case "fendente": soffio(0.14, 2200, 1.4, 0.12 * v, "bandpass", 0.35); break;
        case "pesante": soffio(0.25, 700, 1, 0.2 * v, "bandpass", 0.3); break;
        case "colpito": nota(0.09, 160, 60, 0.2 * v, "square"); soffio(0.06, 1200, 2, 0.1 * v); break;
        case "ferito": nota(0.25, 330, 120, 0.18 * v, "sawtooth"); break;
        case "muore": nota(0.5, 220, 40, 0.2 * v, "sawtooth"); soffio(0.4, 400, 0.7, 0.15 * v, "lowpass", 0.2); break;
        case "acqua": soffio(0.06, 1800, 3, 0.07 * v, "bandpass"); break;
        case "fionda": nota(0.08, 600, 240, 0.1 * v, "triangle"); break;
        case "sparo": soffio(0.12, 1400, 0.7, 0.28 * v, "bandpass", 0.25); nota(0.06, 300, 80, 0.12 * v, "square"); break;
        case "arco": nota(0.15, 140, 520, 0.08 * v, "triangle"); break;
        case "boom": soffio(0.7, 260, 0.6, 0.5 * v, "lowpass", 0.15); nota(0.5, 90, 30, 0.3 * v, "sine"); break;
        case "fulmine": soffio(0.3, 3200, 0.5, 0.2 * v, "highpass"); nota(0.2, 900, 300, 0.08 * v, "sawtooth"); break;
        case "fuoco": soffio(0.1, 600, 0.5, 0.06 * v, "lowpass"); break;
        case "tela": nota(0.12, 700, 300, 0.07 * v, "sine"); break;
        case "rampino": nota(0.12, 900, 1500, 0.06 * v, "square"); break;
        case "aggancia": nota(0.05, 400, 300, 0.12 * v, "square"); break;
        case "raccogli": nota(0.08, 660, 990, 0.07 * v, "sine"); break;
        case "cassa": nota(0.2, 180, 260, 0.12 * v, "triangle"); soffio(0.15, 500, 1, 0.08 * v); break;
        case "porta": nota(0.18, 120, 90, 0.14 * v, "triangle"); break;
        case "compra": nota(0.1, 520, 520, 0.08 * v, "sine"); nota(0.18, 780, 780, 0.06 * v, "sine"); break;
        /* la campana del campanile allagato: un colpo lungo e i suoi armonici */
        case "campana": nota(3.2, 196, 194, 0.16 * v, "sine"); nota(2.4, 466, 463, 0.07 * v, "sine"); nota(1.6, 784, 780, 0.05 * v, "triangle"); nota(0.9, 1240, 1236, 0.03 * v, "sine"); break;
        case "no": nota(0.14, 140, 110, 0.12 * v, "square"); break;
        case "cura": nota(0.3, 330, 660, 0.08 * v, "sine"); break;
        case "nuoto": soffio(0.18, 500, 1, 0.08 * v, "lowpass"); break;
        case "ragno": nota(0.6, 70, 45, 0.25 * v, "sawtooth"); soffio(0.5, 300, 1, 0.12 * v, "bandpass"); break;
        case "grido": nota(0.4, 500, 900, 0.07 * v, "sawtooth"); break;
        case "inchiostro": soffio(0.5, 200, 0.5, 0.18 * v, "lowpass", 2); break;
        /* la metro (metro.js): il rombo, il freno, le porte, i giunti */
        case "treno": soffio(2.2, 140, 0.6, 0.34 * v, "lowpass", 0.5); nota(1.8, 62, 41, 0.12 * v, "sawtooth"); break;
        case "freno": nota(1.5, 2100, 1350, 0.035 * v, "sawtooth"); soffio(1.4, 2600, 5, 0.07 * v, "bandpass", 0.6); break;
        case "porte": soffio(0.55, 1500, 0.7, 0.13 * v, "highpass", 0.4); nota(0.22, 784, 784, 0.05 * v, "sine"); nota(0.4, 622, 622, 0.04 * v, "sine"); break;
        case "rotaia": nota(0.05, 170, 90, 0.09 * v, "square"); soffio(0.14, 150, 1, 0.12 * v, "lowpass"); break;
        default: nota(0.08, 440, 440, 0.05 * v, "sine");
      }
    } catch (e) { }
  };
})(typeof window !== "undefined" ? window : globalThis);
