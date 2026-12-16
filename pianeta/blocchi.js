/* ============================================================
   IL PIANETA — I BLOCCHI (blocchi.js)
   Di cosa è fatto il pianeta: cenere, terra rossa, carne, pietra,
   marmo, lamiera, mattoni, e le cose che ci stanno sopra (tronchi,
   chiome con gli occhi, lumini, lampioni a croce, ragnatele).

   Ogni blocco ha un numero (quello che il mondo tiene in memoria) e
   un foglio di proprietà:
     s      solido (1) o no (0)
     plat   si attraversa da sotto, ci si sta sopra
     dur    quanti secondi ci vuole per scavarlo col piccone base
     liv    che piccone serve (1 base, 2 ferro, 3 occhio; 99 mai)
     drop   cosa lascia (un oggetto di oggetti.js)
     luce   quanta luce fa (0..1), e di che colore (lrgb)
     appoggio  ha bisogno di qualcosa sotto (o accanto) per stare su
     fondo  si può mettere anche come muro di fondo

   Il disegno: ogni blocco è cotto una volta sola in quattro varianti,
   e il mondo si disegna a riquadri (20×20 blocchi) che si ricuociono
   solo quando cambia qualcosa dentro. L'inchiostro dei bordi — la riga
   scura dove un blocco tocca l'aria — è quello che dà al pianeta l'aria
   delle terre: disegnato, non stampato.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, TS = P.TS, LW = P.LW, LH = P.LH;
  var doc = root.document;

  var B = P.B = {};
  var D = B.def = [];
  var NOMI = B.id = {};

  function blocco(id, nome, o) {
    o.id = id; o.nome = nome;
    if (o.s == null) o.s = 1;
    if (o.dur == null) o.dur = 0.5;
    if (o.liv == null) o.liv = 1;
    if (o.drop === undefined) o.drop = nome;
    o.luce = o.luce || 0;
    o.lrgb = o.lrgb || "255,200,140";
    /* lo stesso colore in tre numeri da 0 a 1: la luce colorata (terra.js) */
    o.rgb = o.lrgb.split(",").map(function (n) { return (+n) / 255; });
    /* la luce del sole passa attraverso chi non è solido (e il vetro) */
    o.opaco = o.opaco == null ? (o.s === 1 && !o.plat) : o.opaco;
    D[id] = o;
    NOMI[nome] = id;
  }

  blocco(0, "aria", { s: 0, dur: 0, drop: null, opaco: false });
  blocco(1, "cenere", { dur: 0.32, c1: "#6f6b64", c2: "#55524c", cima: "#9a958a", stile: "granelli", fondo: 1 });
  blocco(2, "cenere scura", { dur: 0.45, c1: "#4d4a46", c2: "#3a3835", cima: "#6d6a63", stile: "granelli", drop: "cenere", fondo: 1 });
  blocco(3, "terra rossa", { dur: 0.4, c1: "#5c1a17", c2: "#3e100e", cima: "#9b2420", stile: "terra", fondo: 1 });
  blocco(4, "carne", { dur: 0.55, c1: "#5a2226", c2: "#3a1216", cima: "#8a3a3a", stile: "carne", fondo: 1 });
  blocco(5, "pietra", { dur: 0.85, c1: "#4b4946", c2: "#383633", cima: "#6a6762", stile: "pietra", fondo: 1 });
  blocco(6, "pietra nera", { dur: 1.15, c1: "#302e30", c2: "#222024", cima: "#4a474a", stile: "pietra", fondo: 1 });
  blocco(7, "marmo", { dur: 1.0, c1: "#c9c1b1", c2: "#a79f8f", cima: "#e6dfd0", stile: "marmo", fondo: 1 });
  blocco(8, "marmo lavorato", { dur: 1.0, c1: "#b9b1a1", c2: "#958d7d", cima: "#ddd6c6", stile: "lastre", fondo: 1 });
  blocco(9, "mattoni", { dur: 0.9, c1: "#5e4a3e", c2: "#2e241f", cima: "#7d6656", stile: "mattoni", fondo: 1 });
  blocco(10, "lamiera", { dur: 1.1, c1: "#4a4f50", c2: "#2c3031", cima: "#717878", stile: "lamiera", fondo: 1 });
  blocco(11, "grata", { s: 1, plat: true, dur: 0.6, c1: "#3d4243", c2: "#1d2021", stile: "grata", opaco: false });
  blocco(12, "legno", { dur: 0.5, c1: "#4f3826", c2: "#2f2016", cima: "#6e5136", stile: "assi", fondo: 1 });
  blocco(13, "asse", { s: 1, plat: true, dur: 0.3, c1: "#5a4029", c2: "#2f2016", stile: "passerella", opaco: false });
  blocco(14, "vetro", { dur: 0.25, c1: "#9fb8b4", c2: "#5d7470", stile: "vetro", opaco: false, fondo: 1 });
  blocco(15, "vena d'ossa", { dur: 1.0, c1: "#4b4946", c2: "#383633", cima: "#6a6762", stile: "pietra", minerale: "osso", drop: "osso" });
  blocco(16, "vena di ferro", { dur: 1.3, c1: "#4b4946", c2: "#383633", cima: "#6a6762", stile: "pietra", minerale: "ferro", drop: "ferro" });
  blocco(17, "vena d'occhi", { dur: 1.7, liv: 2, c1: "#302e30", c2: "#222024", cima: "#4a474a", stile: "pietra", minerale: "occhi", drop: "occhio", luce: 0.35, lrgb: "120,220,150" });
  blocco(18, "carne viva", { dur: 1.4, liv: 2, c1: "#6b1a20", c2: "#3e0a10", cima: "#a8303a", stile: "carne", vivo: 1, luce: 0.22, lrgb: "220,40,40", drop: "carne", fondo: 1 });
  blocco(19, "inchiostro", { dur: 99, liv: 99, c1: "#0c0b0e", c2: "#050407", cima: "#1c1922", stile: "inchiostro", drop: null });
  blocco(20, "piastrelle", { dur: 0.9, c1: "#2c4436", c2: "#1a2a20", cima: "#4c6a58", stile: "piastrelle", fondo: 1 });
  blocco(21, "cemento", { dur: 1.0, c1: "#4a4c4e", c2: "#323436", cima: "#66696b", stile: "cemento", fondo: 1 });
  blocco(22, "tronco", { s: 0, dur: 0.7, c1: "#5b2421", c2: "#2e0f0e", stile: "tronco", drop: "legno", albero: 1, opaco: false });
  blocco(23, "chioma", { s: 0, dur: 0.15, c1: "#8a1a1a", c2: "#4e0c0c", stile: "chioma", drop: null, albero: 1, opaco: false });
  blocco(24, "lumino", { s: 0, dur: 0.05, stile: "lumino", luce: 0.85, lrgb: "255,190,110", appoggio: 1, opaco: false });
  blocco(25, "lampada", { s: 0, dur: 0.3, stile: "lampada", luce: 1, lrgb: "255,214,150", opaco: false });
  blocco(26, "fungo", { s: 0, dur: 0.05, stile: "fungo", appoggio: 1, molla: 1, opaco: false });
  blocco(27, "cassa", { s: 0, dur: 0.6, stile: "cassa", appoggio: 1, opaco: false, usa: "cassa" });
  blocco(28, "porta", { s: 1, dur: 0.5, stile: "porta", opaco: true, usa: "porta" });
  blocco(29, "porta aperta", { s: 0, dur: 0.5, stile: "portaperta", drop: "porta", opaco: false, usa: "porta" });
  blocco(30, "ragnatela", { s: 0, dur: 0.05, stile: "ragnatela", drop: "seta", tela: 1, opaco: false });
  blocco(31, "rovi", { s: 0, dur: 0.1, stile: "rovi", drop: null, spine: 1, opaco: false, appoggio: 1 });
  blocco(32, "tubo", { dur: 1.0, c1: "#5a5f60", c2: "#2a2e2f", stile: "tubo", drop: "lamiera" });
  blocco(33, "ciuffo", { s: 0, dur: 0.01, stile: "ciuffo", drop: null, appoggio: 1, opaco: false });
  blocco(34, "altare", { dur: 99, liv: 99, c1: "#3a3634", c2: "#1e1b1a", stile: "altare", drop: null, usa: "altare" });
  blocco(35, "scala", { s: 0, dur: 0.3, stile: "scala", scala: 1, opaco: false });
  /* il cartello della metro: adesso è solo un cartello. La stazione è
     sotto i piedi, e ci si scende a piedi (metro.js) */
  blocco(36, "metro", { s: 0, dur: 99, liv: 99, stile: "metro", drop: null, luce: 0.45, lrgb: "150,230,190", opaco: false });
  blocco(37, "palo", { s: 0, dur: 0.3, stile: "palo", drop: null, opaco: false });
  blocco(38, "latta", { dur: 1.0, c1: "#bdb6a4", c2: "#8b8473", cima: "#d8d1bf", stile: "latta", drop: "lamiera", fondo: 1 });
  blocco(39, "ossa", { dur: 0.6, c1: "#cfc6b0", c2: "#8d8573", cima: "#e9e1cc", stile: "ossario", drop: "osso", fondo: 1 });
  blocco(40, "fossile", { dur: 0.6, c1: "#4b4946", c2: "#383633", cima: "#6a6762", stile: "pietra", minerale: "fossile", drop: "osso" });
  blocco(41, "cenere bagnata", { dur: 0.4, c1: "#3f3d3a", c2: "#2c2a28", cima: "#5c5953", stile: "granelli", drop: "cenere", fondo: 1 });

  /* ---- LA STAZIONE (metro.js) ---------------------------------
     galleria   il fondo della fossa dei binari: un muro che non si
                vede (lo dipinge metro.js, col treno davanti) ma che
                ferma il sole come un muro vero. Non si scava.
     banchina   il bordo dove si aspetta: cemento con la riga gialla
     maiolica   le piastrelle bianche sporche delle stazioni del museo
     colonna    tre pezzi che si incastrano (capitello, fusto, base):
                stanno davanti al treno e dietro al coniglio
     neon       il tubo sul soffitto; uno su sette sfarfalla
     panca, orologio, biglietteria: le cose di ogni stazione */
  blocco(42, "galleria", { dur: 99, liv: 99, c1: "#07080a", c2: "#030405", stile: "galleria", drop: null, invisibile: 1, fondo: 1 });
  blocco(43, "banchina", { dur: 1.0, c1: "#4a4c4e", c2: "#323436", cima: "#c9a83e", stile: "banchina", drop: "cemento" });
  blocco(44, "maiolica", { dur: 0.8, c1: "#b9b6a6", c2: "#7d7a6c", cima: "#d6d2c0", stile: "maiolica", drop: "piastrelle", fondo: 1 });
  blocco(45, "capitello", { s: 0, dur: 0.9, c1: "#5a5d5f", c2: "#2e3133", stile: "capitello", drop: "cemento", opaco: false });
  blocco(46, "colonna", { s: 0, dur: 0.9, c1: "#5a5d5f", c2: "#2e3133", stile: "colonna", drop: "cemento", opaco: false });
  blocco(47, "base", { s: 0, dur: 0.9, c1: "#5a5d5f", c2: "#2e3133", stile: "basecol", drop: "cemento", opaco: false });
  blocco(48, "neon", { s: 0, dur: 0.3, stile: "neon", drop: "lampada", luce: 0.95, lrgb: "206,238,224", opaco: false });
  blocco(49, "panca", { s: 0, dur: 0.4, stile: "panca", drop: "legno", appoggio: 1, opaco: false });
  blocco(50, "orologio", { s: 0, dur: 0.4, stile: "orologio", drop: "vetro", luce: 0.3, lrgb: "255,90,70", opaco: false });
  blocco(51, "biglietteria", { s: 0, dur: 0.8, stile: "biglietteria", drop: "lamiera", luce: 0.35, lrgb: "140,220,200", opaco: false });
  blocco(52, "biglietteria bassa", { s: 0, dur: 0.8, stile: "biglietteria2", drop: "lamiera", appoggio: 1, opaco: false });

  /* ---- LUCIDUS CITY (la città del pianeta) ---------------------
     A Lucidus City nessuno legge: le insegne sono figure al neon —
     un dente, un bulbo, un occhio — appese ai palazzi con un braccio
     di ferro. Fra un palazzo e l'altro passano i cavi. */
  blocco(53, "insegna dente", { s: 0, dur: 0.3, stile: "insegna", fig: 0, drop: "lampada", luce: 0.8, lrgb: "255,214,130", opaco: false });
  blocco(54, "insegna bulbo", { s: 0, dur: 0.3, stile: "insegna", fig: 1, drop: "lampada", luce: 0.8, lrgb: "255,150,90", opaco: false });
  blocco(55, "insegna occhio", { s: 0, dur: 0.3, stile: "insegna", fig: 2, drop: "lampada", luce: 0.8, lrgb: "255,110,170", opaco: false });
  blocco(56, "cavi", { s: 0, dur: 0.1, stile: "cavi", drop: null, opaco: false });
  B.N = D.length;

  /* ---- I BORDI CHE SI MANGIANO --------------------------------
     I materiali della terra non finiscono con una riga dritta: dove
     due si toccano, quello che sta "sopra" (la cenere sulla terra,
     la terra sulla pietra) sbava nell'altro con un orlo frastagliato,
     e dove toccano l'aria l'orlo sporge un poco, con l'inchiostro che
     ne segue il profilo. Le cose costruite (marmo lavorato, mattoni,
     cemento, piastrelle...) restano dritte: sono fatte da qualcuno.
     orlo = chi copre chi: il numero più alto sbava sul più basso */
  var ORLO = { 1: 7, 2: 6, 41: 6, 3: 5, 4: 4, 18: 4, 5: 2, 15: 2, 16: 2, 40: 2, 17: 1, 6: 1 };
  for (var oid in ORLO) if (ORLO.hasOwnProperty(oid)) D[oid].orlo = ORLO[oid];

  B.solido = function (id) { var d = D[id]; return !!(d && d.s === 1 && !d.plat); };
  B.piatto = function (id) { var d = D[id]; return !!(d && d.plat); };
  B.vuoto = function (id) { var d = D[id]; return !d || d.s === 0; };

  /* ============================================================
     LA COTTURA — ogni blocco in quattro varianti, una volta sola
     La cottura è a 2× (40 px per blocco): poi si rimpicciolisce.
     ============================================================ */
  var K = 2, SP = TS * K, VAR = 4;
  var atlas = null, atlasFondo = null;

  function tela(w, h) {
    var c = doc.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function puntini(c, r, n, col, a, dim) {
    c.fillStyle = col;
    for (var i = 0; i < n; i++) {
      c.globalAlpha = a * (0.4 + r() * 0.6);
      var s = (dim || 1) * (1 + Math.floor(r() * 2));
      c.fillRect(Math.floor(r() * SP), Math.floor(r() * SP), s, s);
    }
    c.globalAlpha = 1;
  }
  function crepa(c, r, col, w) {
    c.strokeStyle = col; c.lineWidth = w || 1.2;
    c.beginPath();
    var x = r() * SP, y = r() * SP;
    c.moveTo(x, y);
    for (var i = 0; i < 3; i++) { x += (r() - 0.5) * SP * 0.6; y += (r() - 0.3) * SP * 0.5; c.lineTo(x, y); }
    c.stroke();
  }
  function occhietto(c, x, y, r0, irideCol) {
    c.fillStyle = "#e8e2d2";
    c.beginPath(); c.ellipse(x, y, r0, r0 * 0.8, 0, 0, 6.3); c.fill();
    c.fillStyle = irideCol || "#3d6a48";
    c.beginPath(); c.arc(x + r0 * 0.15, y, r0 * 0.5, 0, 6.3); c.fill();
    c.fillStyle = "#050404";
    c.beginPath(); c.arc(x + r0 * 0.15, y, r0 * 0.24, 0, 6.3); c.fill();
    c.fillStyle = "rgba(255,255,255,0.8)";
    c.fillRect(x - r0 * 0.2, y - r0 * 0.35, Math.max(1, r0 * 0.2), Math.max(1, r0 * 0.2));
  }

  function cuoci(c, d, v) {
    var r = u.mulberry(d.id * 977 + v * 131 + 7);
    var st = d.stile;
    c.save();
    if (st === "granelli" || st === "terra" || st === "carne" || st === "pietra" || st === "inchiostro" || st === "cemento") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      /* chiazze: il colore non è mai uno solo */
      for (var b = 0; b < 4; b++) {
        c.fillStyle = u.rgba(r() < 0.5 ? d.c2 : d.cima, 0.25);
        c.beginPath(); c.arc(r() * SP, r() * SP, SP * (0.15 + r() * 0.25), 0, 6.3); c.fill();
      }
      if (st === "granelli") {
        puntini(c, r, 30, "#cfc9bb", 0.28);
        puntini(c, r, 34, "#1e1d1b", 0.4);
      } else if (st === "terra") {
        puntini(c, r, 30, "#200606", 0.5, 2);
        puntini(c, r, 16, "#b23a30", 0.35);
        c.strokeStyle = "rgba(20,4,4,0.55)"; c.lineWidth = 1;
        for (var q = 0; q < 2; q++) {
          c.beginPath(); var rx = r() * SP; c.moveTo(rx, 0);
          c.quadraticCurveTo(rx + (r() - 0.5) * 20, SP * 0.5, rx + (r() - 0.5) * 16, SP * (0.5 + r() * 0.5)); c.stroke();
        }
      } else if (st === "carne") {
        c.strokeStyle = d.vivo ? "rgba(255,90,90,0.55)" : "rgba(170,60,60,0.5)";
        c.lineWidth = d.vivo ? 2 : 1.5;
        for (var vq = 0; vq < 3; vq++) {
          c.beginPath(); c.moveTo(r() * SP, r() * SP);
          c.bezierCurveTo(r() * SP, r() * SP, r() * SP, r() * SP, r() * SP, r() * SP); c.stroke();
        }
        puntini(c, r, 14, "#160406", 0.7, 2);
        if (d.vivo && r() < 0.5) occhietto(c, SP * (0.3 + r() * 0.4), SP * (0.3 + r() * 0.4), 4, "#7a1010");
      } else if (st === "pietra") {
        /* la pietra è a scaglie: una luce in alto a sinistra */
        c.fillStyle = "rgba(255,255,255,0.05)"; c.fillRect(0, 0, SP, SP * 0.4);
        crepa(c, r, "rgba(10,10,10,0.55)", 1.4);
        if (r() < 0.5) crepa(c, r, "rgba(10,10,10,0.35)", 1);
        puntini(c, r, 20, "#8a867e", 0.3);
        puntini(c, r, 20, "#121110", 0.45);
        if (d.minerale === "osso") {
          for (var o = 0; o < 3; o++) {
            var ox = SP * (0.15 + r() * 0.7), oy = SP * (0.15 + r() * 0.7), an = r() * 3;
            c.save(); c.translate(ox, oy); c.rotate(an);
            c.fillStyle = "#e6ddc6";
            c.fillRect(-7, -1.6, 14, 3.2);
            c.beginPath(); c.arc(-7, -1.6, 2.4, 0, 6.3); c.arc(-7, 1.6, 2.4, 0, 6.3); c.arc(7, -1.6, 2.4, 0, 6.3); c.arc(7, 1.6, 2.4, 0, 6.3); c.fill();
            c.restore();
          }
        } else if (d.minerale === "ferro") {
          for (var f = 0; f < 5; f++) {
            c.fillStyle = r() < 0.5 ? "#9a4a22" : "#c46a2e";
            c.beginPath(); c.arc(SP * (0.1 + r() * 0.8), SP * (0.1 + r() * 0.8), 2 + r() * 3.5, 0, 6.3); c.fill();
          }
          c.fillStyle = "rgba(160,70,30,0.35)"; c.fillRect(0, SP * 0.6, SP, 3);
        } else if (d.minerale === "occhi") {
          occhietto(c, SP * (0.25 + r() * 0.2), SP * (0.3 + r() * 0.2), 5.5, "#4f9a66");
          if (r() < 0.7) occhietto(c, SP * (0.6 + r() * 0.2), SP * (0.6 + r() * 0.2), 4, "#4f9a66");
        } else if (d.minerale === "fossile") {
          c.strokeStyle = "#d8cfb8"; c.lineWidth = 2;
          c.beginPath(); c.arc(SP * 0.5, SP * 0.5, SP * 0.28, 0.4, 5.2); c.stroke();
          for (var cs = 0; cs < 5; cs++) {
            var a2 = 0.6 + cs * 0.9;
            c.beginPath(); c.moveTo(SP * 0.5 + Math.cos(a2) * SP * 0.12, SP * 0.5 + Math.sin(a2) * SP * 0.12);
            c.lineTo(SP * 0.5 + Math.cos(a2) * SP * 0.36, SP * 0.5 + Math.sin(a2) * SP * 0.36); c.stroke();
          }
        }
      } else if (st === "inchiostro") {
        c.strokeStyle = "rgba(90,60,120,0.25)"; c.lineWidth = 1.5;
        c.beginPath(); c.arc(r() * SP, r() * SP, SP * 0.3, r() * 6, r() * 6 + 3); c.stroke();
        puntini(c, r, 10, "#3a2c48", 0.4);
      } else if (st === "cemento") {
        puntini(c, r, 30, "#7e8183", 0.25);
        c.fillStyle = "rgba(20,18,16,0.35)";
        c.fillRect(r() * SP, 0, 2, SP);
        if (r() < 0.4) { c.fillStyle = "rgba(90,30,20,0.35)"; c.fillRect(r() * SP, 0, 3, SP * r()); }
      }
    } else if (st === "marmo" || st === "lastre" || st === "latta" || st === "ossario") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      var lg = c.createLinearGradient(0, 0, SP, SP);
      lg.addColorStop(0, "rgba(255,255,255,0.10)"); lg.addColorStop(1, "rgba(0,0,0,0.12)");
      c.fillStyle = lg; c.fillRect(0, 0, SP, SP);
      if (st === "marmo") {
        c.strokeStyle = "rgba(90,84,72,0.45)"; c.lineWidth = 1;
        for (var mv = 0; mv < 2; mv++) {
          c.beginPath(); c.moveTo(0, r() * SP);
          c.bezierCurveTo(SP * 0.3, r() * SP, SP * 0.6, r() * SP, SP, r() * SP); c.stroke();
        }
        if (r() < 0.3) { c.fillStyle = "rgba(140,20,20,0.6)"; var dx = r() * SP; c.fillRect(dx, 0, 1.5, SP * (0.3 + r() * 0.6)); }
      } else if (st === "lastre") {
        c.strokeStyle = "rgba(60,56,48,0.55)"; c.lineWidth = 1.5;
        c.strokeRect(1, 1, SP - 2, SP / 2 - 1); c.strokeRect(1, SP / 2, SP - 2, SP / 2 - 1);
        puntini(c, r, 12, "#6d665a", 0.3);
      } else if (st === "latta") {
        c.fillStyle = "rgba(60,56,48,0.35)"; c.fillRect(0, SP * 0.15, SP, 3); c.fillRect(0, SP * 0.8, SP, 3);
        c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(SP * 0.2, 0, 4, SP);
        if (r() < 0.4) { c.fillStyle = "rgba(120,80,40,0.35)"; c.fillRect(r() * SP, SP * 0.2, 2, SP * 0.6); }
      } else {
        /* l'ossario: ossa impastate, e qualche teschio */
        for (var ob = 0; ob < 5; ob++) {
          c.save(); c.translate(r() * SP, r() * SP); c.rotate(r() * 3);
          c.fillStyle = "#efe6d0"; c.fillRect(-8, -2, 16, 4);
          c.beginPath(); c.arc(-8, 0, 3, 0, 6.3); c.arc(8, 0, 3, 0, 6.3); c.fill();
          c.restore();
        }
        if (r() < 0.4) {
          c.fillStyle = "#efe6d0"; c.beginPath(); c.arc(SP * 0.5, SP * 0.45, 9, 0, 6.3); c.fill();
          c.fillStyle = "#1c1a16"; c.fillRect(SP * 0.5 - 6, SP * 0.42, 4, 4); c.fillRect(SP * 0.5 + 2, SP * 0.42, 4, 4);
        }
        puntini(c, r, 18, "#5d564a", 0.5, 2);
      }
    } else if (st === "mattoni") {
      c.fillStyle = d.c2; c.fillRect(0, 0, SP, SP);
      var hh = SP / 4;
      for (var row = 0; row < 4; row++) {
        var off = (row + v) % 2 ? SP / 4 : 0;
        for (var col = -1; col < 3; col++) {
          var bx = col * SP / 2 + off;
          c.fillStyle = u.mix(d.c1, "#2a1a14", r() * 0.35);
          c.fillRect(bx + 1, row * hh + 1, SP / 2 - 2, hh - 2);
        }
      }
      puntini(c, r, 14, "#0e0a08", 0.4);
    } else if (st === "lamiera" || st === "tubo") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      if (st === "lamiera") {
        c.fillStyle = "rgba(255,255,255,0.07)"; c.fillRect(0, 0, SP, SP / 2);
        c.fillStyle = "#1b1d1e";
        [[4, 4], [SP - 6, 4], [4, SP - 6], [SP - 6, SP - 6]].forEach(function (p) { c.fillRect(p[0], p[1], 3, 3); });
        c.fillStyle = "rgba(140,70,30," + (0.2 + r() * 0.3) + ")";
        c.fillRect(SP * r(), SP * 0.3, 3, SP * 0.7);
      } else {
        var tg = c.createLinearGradient(0, 0, 0, SP);
        tg.addColorStop(0, "#2a2e2f"); tg.addColorStop(0.3, "#8a9192"); tg.addColorStop(0.55, "#5a5f60"); tg.addColorStop(1, "#1a1c1d");
        c.fillStyle = tg; c.fillRect(0, 2, SP, SP - 4);
        c.fillStyle = "#1a1c1d"; c.fillRect(SP * 0.45, 0, 4, SP);
      }
    } else if (st === "grata") {
      c.strokeStyle = d.c1; c.lineWidth = 3;
      c.strokeRect(1.5, 1.5, SP - 3, 6);
      for (var gx = 0; gx < SP; gx += 8) { c.beginPath(); c.moveTo(gx, 2); c.lineTo(gx + 4, 7); c.stroke(); }
    } else if (st === "assi") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      c.fillStyle = d.c2;
      c.fillRect(0, SP / 2 - 1, SP, 2); c.fillRect(0, SP - 2, SP, 2);
      c.fillRect(((v * 13) % SP), 0, 2, SP / 2); c.fillRect(((v * 29 + 17) % SP), SP / 2, 2, SP / 2);
      c.strokeStyle = "rgba(20,12,6,0.4)"; c.lineWidth = 1;
      for (var gr = 0; gr < 4; gr++) { var gy = r() * SP; c.beginPath(); c.moveTo(0, gy); c.lineTo(SP, gy + (r() - 0.5) * 4); c.stroke(); }
    } else if (st === "passerella") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, 9);
      c.fillStyle = d.c2; c.fillRect(0, 8, SP, 2);
      c.fillStyle = u.rgba(d.c1, 0.8);
      c.fillRect(SP * 0.2, 9, 3, SP * 0.35); c.fillRect(SP * 0.75, 9, 3, SP * 0.35);
    } else if (st === "vetro") {
      c.fillStyle = "rgba(150,180,176,0.18)"; c.fillRect(0, 0, SP, SP);
      c.strokeStyle = "rgba(220,240,235,0.35)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(SP * 0.2, SP * 0.9); c.lineTo(SP * 0.7, SP * 0.2); c.stroke();
      c.strokeStyle = "rgba(30,40,40,0.7)"; c.lineWidth = 2; c.strokeRect(1, 1, SP - 2, SP - 2);
      if (r() < 0.3) { c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(r() * SP, r() * SP, 6, 2); }
    } else if (st === "piastrelle") {
      c.fillStyle = "#121a15"; c.fillRect(0, 0, SP, SP);
      for (var px = 0; px < 2; px++) for (var py = 0; py < 2; py++) {
        c.fillStyle = u.mix(d.c1, "#0e1612", r() * 0.4);
        c.fillRect(px * SP / 2 + 1, py * SP / 2 + 1, SP / 2 - 2, SP / 2 - 2);
      }
      c.fillStyle = "rgba(255,255,255,0.06)"; c.fillRect(2, 2, SP - 4, 3);
      puntini(c, r, 10, "#05080a", 0.5, 2);
    } else if (st === "tronco") {
      var tw = SP * 0.62, tx = (SP - tw) / 2;
      c.fillStyle = d.c1; c.fillRect(tx, 0, tw, SP);
      c.fillStyle = d.c2; c.fillRect(tx, 0, 3, SP); c.fillRect(tx + tw - 4, 0, 4, SP);
      c.strokeStyle = "rgba(160,60,55,0.5)"; c.lineWidth = 1.2;
      for (var tl = 0; tl < 3; tl++) {
        var lx = tx + 4 + r() * (tw - 8);
        c.beginPath(); c.moveTo(lx, 0); c.bezierCurveTo(lx + 3, SP * 0.3, lx - 3, SP * 0.6, lx + 1, SP); c.stroke();
      }
      if (r() < 0.25) occhietto(c, SP / 2, SP * (0.3 + r() * 0.4), 4.5, "#5a1010");
    } else if (st === "chioma") {
      for (var lf = 0; lf < 7; lf++) {
        c.fillStyle = u.mix(d.c1, r() < 0.5 ? "#c42a22" : d.c2, r() * 0.7);
        c.beginPath(); c.arc(SP * (0.1 + r() * 0.8), SP * (0.1 + r() * 0.8), SP * (0.18 + r() * 0.2), 0, 6.3); c.fill();
      }
      if (r() < 0.2) occhietto(c, SP * (0.3 + r() * 0.4), SP * (0.3 + r() * 0.4), 4 + r() * 3, "#3a2410");
    } else if (st === "lumino") {
      c.fillStyle = "#e9e2cf"; c.fillRect(SP * 0.42, SP * 0.5, SP * 0.16, SP * 0.5);
      c.fillStyle = "#b9b09a"; c.fillRect(SP * 0.42, SP * 0.5, SP * 0.05, SP * 0.5);
      c.fillStyle = "#3a1010"; c.fillRect(SP * 0.36, SP - 4, SP * 0.28, 4);
      var fg = c.createRadialGradient(SP / 2, SP * 0.4, 1, SP / 2, SP * 0.4, 7);
      fg.addColorStop(0, "#fff6d8"); fg.addColorStop(0.5, "#ffb050"); fg.addColorStop(1, "rgba(255,120,40,0)");
      c.fillStyle = fg; c.beginPath(); c.ellipse(SP / 2, SP * 0.38, 5, 9, 0, 0, 6.3); c.fill();
    } else if (st === "lampada") {
      /* il lampione a croce delle terre: un braccio, e la lampadina appesa */
      c.fillStyle = "#151313"; c.fillRect(SP * 0.45, 0, SP * 0.1, SP * 0.55);
      c.fillRect(SP * 0.15, SP * 0.18, SP * 0.7, SP * 0.08);
      c.strokeStyle = "#7a1010"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(SP * 0.5, SP * 0.55); c.lineTo(SP * 0.5, SP * 0.68); c.stroke();
      var lg2 = c.createRadialGradient(SP / 2, SP * 0.78, 1, SP / 2, SP * 0.78, 10);
      lg2.addColorStop(0, "#fffbe8"); lg2.addColorStop(0.45, "#ffd890"); lg2.addColorStop(1, "rgba(255,200,120,0)");
      c.fillStyle = lg2; c.beginPath(); c.arc(SP / 2, SP * 0.78, 10, 0, 6.3); c.fill();
    } else if (st === "palo") {
      c.fillStyle = "#151313"; c.fillRect(SP * 0.45, 0, SP * 0.1, SP);
      c.fillStyle = "rgba(120,20,20,0.6)"; c.fillRect(SP * 0.47, r() * SP, 2, SP * 0.3);
    } else if (st === "fungo") {
      c.fillStyle = "#e8dfcc"; c.fillRect(SP * 0.42, SP * 0.45, SP * 0.16, SP * 0.55);
      c.fillStyle = "#b51e1a";
      c.beginPath(); c.ellipse(SP / 2, SP * 0.5, SP * 0.42, SP * 0.28, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#f3ead8";
      for (var fd = 0; fd < 5; fd++) { c.beginPath(); c.arc(SP * (0.25 + r() * 0.5), SP * (0.3 + r() * 0.15), 2, 0, 6.3); c.fill(); }
    } else if (st === "cassa") {
      c.fillStyle = "#3b2618"; c.fillRect(2, SP * 0.3, SP - 4, SP * 0.7);
      c.fillStyle = "#4f3422"; c.fillRect(2, SP * 0.3, SP - 4, SP * 0.2);
      c.fillStyle = "#1c1612"; c.fillRect(2, SP * 0.48, SP - 4, 3); c.fillRect(SP * 0.2, SP * 0.3, 3, SP * 0.7); c.fillRect(SP * 0.75, SP * 0.3, 3, SP * 0.7);
      c.fillStyle = "#a3201a"; c.fillRect(SP / 2 - 3, SP * 0.44, 6, 7);
    } else if (st === "porta") {
      c.fillStyle = "#2a1c14"; c.fillRect(SP * 0.15, 0, SP * 0.7, SP);
      c.fillStyle = "#3d291c"; c.fillRect(SP * 0.2, 2, SP * 0.6, SP - 4);
      c.fillStyle = "#c9a560"; if (v % 2 === 0) c.fillRect(SP * 0.68, SP * 0.5, 3, 3);
    } else if (st === "portaperta") {
      c.fillStyle = "#2a1c14"; c.fillRect(SP * 0.1, 0, SP * 0.12, SP);
      c.fillStyle = "rgba(255,220,160,0.04)"; c.fillRect(SP * 0.22, 0, SP * 0.6, SP);
    } else if (st === "ragnatela") {
      c.strokeStyle = "rgba(230,226,215,0.55)"; c.lineWidth = 1;
      var cx = SP * (0.3 + r() * 0.4), cy = SP * (0.3 + r() * 0.4);
      for (var rg = 0; rg < 7; rg++) {
        var aa = rg / 7 * 6.28 + r() * 0.3;
        c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(aa) * SP, cy + Math.sin(aa) * SP); c.stroke();
      }
      for (var rr2 = 6; rr2 < SP; rr2 += 7) { c.beginPath(); c.arc(cx, cy, rr2, 0, 6.3); c.stroke(); }
    } else if (st === "rovi") {
      c.strokeStyle = "#1a0e0c"; c.lineWidth = 2;
      for (var rv = 0; rv < 4; rv++) {
        c.beginPath(); c.moveTo(r() * SP, SP);
        c.quadraticCurveTo(r() * SP, SP * 0.4, r() * SP, SP * (0.1 + r() * 0.3)); c.stroke();
      }
      c.fillStyle = "#b0201a";
      for (var sp = 0; sp < 8; sp++) c.fillRect(r() * SP, SP * (0.2 + r() * 0.7), 2, 2);
    } else if (st === "ciuffo") {
      c.strokeStyle = v % 2 ? "#9c978b" : "#6e6a62"; c.lineWidth = 1.5;
      for (var cf = 0; cf < 6; cf++) {
        var cx2 = SP * (0.1 + r() * 0.8);
        c.beginPath(); c.moveTo(cx2, SP); c.quadraticCurveTo(cx2 + (r() - 0.5) * 8, SP * 0.75, cx2 + (r() - 0.5) * 12, SP * (0.45 + r() * 0.3)); c.stroke();
      }
    } else if (st === "altare") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      c.fillStyle = d.c2; c.fillRect(0, 0, SP, 4);
      c.strokeStyle = "#b01c18"; c.lineWidth = 2;
      c.beginPath(); c.arc(SP / 2, SP / 2, 5, 0, 6.3); c.stroke();
      for (var lg3 = 0; lg3 < 4; lg3++) {
        c.beginPath(); c.moveTo(SP / 2 - 4, SP / 2 - 4 + lg3 * 3); c.lineTo(SP * 0.12, SP * 0.2 + lg3 * 8);
        c.moveTo(SP / 2 + 4, SP / 2 - 4 + lg3 * 3); c.lineTo(SP * 0.88, SP * 0.2 + lg3 * 8); c.stroke();
      }
    } else if (st === "scala") {
      c.fillStyle = "#3d2a1a";
      c.fillRect(SP * 0.18, 0, 4, SP); c.fillRect(SP * 0.78, 0, 4, SP);
      c.fillRect(SP * 0.18, SP * 0.2, SP * 0.64, 4); c.fillRect(SP * 0.18, SP * 0.7, SP * 0.64, 4);
    } else if (st === "metro") {
      /* il cartello della metro, come quello della spiaggia delle terre */
      c.fillStyle = "#16241c"; c.fillRect(0, 0, SP, SP);
      c.strokeStyle = "#a9d6bc"; c.lineWidth = 2; c.strokeRect(3, 3, SP - 6, SP - 6);
      c.lineWidth = 3; c.beginPath();
      c.moveTo(SP * 0.22, SP * 0.72); c.lineTo(SP * 0.22, SP * 0.3); c.lineTo(SP * 0.5, SP * 0.58);
      c.lineTo(SP * 0.78, SP * 0.3); c.lineTo(SP * 0.78, SP * 0.72); c.stroke();
    } else if (st === "galleria") {
      /* non si vede mai nel mondo (lo dipinge metro.js): qui è solo
         l'icona, un pezzo di buio con un binario */
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      c.fillStyle = "#3a3c3a"; c.fillRect(0, SP * 0.78, SP, 3);
    } else if (st === "banchina") {
      /* cemento, e la riga gialla consumata sul bordo */
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      puntini(c, r, 30, "#7e8183", 0.22);
      puntini(c, r, 16, "#17181a", 0.45, 2);
      c.fillStyle = "#b8962f"; c.fillRect(0, 4, SP, 7);
      c.fillStyle = "rgba(255,240,170,0.25)"; c.fillRect(0, 4, SP, 2);
      /* i bollini antiscivolo, e dove la vernice se n'è andata */
      c.fillStyle = "rgba(60,48,16,0.55)";
      for (var bo = 0; bo < 5; bo++) c.fillRect(3 + bo * 8, 6.5, 2, 2);
      if (r() < 0.6) { c.fillStyle = d.c1; c.fillRect(r() * SP, 4, 4 + r() * 9, 7); }
      c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(0, 11, SP, 2);
    } else if (st === "maiolica") {
      /* le piastrelle bianche sporche: quattro per blocco, fughe nere,
         qualche crepa e la ruggine che cola da sopra */
      c.fillStyle = "#2a2924"; c.fillRect(0, 0, SP, SP);
      for (var mx = 0; mx < 2; mx++) for (var my = 0; my < 2; my++) {
        c.fillStyle = u.mix(d.c1, "#6f6a58", r() * 0.45);
        c.fillRect(mx * SP / 2 + 1, my * SP / 2 + 1, SP / 2 - 2, SP / 2 - 2);
        c.fillStyle = "rgba(255,255,245,0.16)";
        c.fillRect(mx * SP / 2 + 2, my * SP / 2 + 2, SP / 2 - 6, 2);
      }
      if (r() < 0.45) crepa(c, r, "rgba(30,28,22,0.55)", 1);
      if (r() < 0.35) {
        var rx2 = r() * SP;
        var rg2 = c.createLinearGradient(0, 0, 0, SP);
        rg2.addColorStop(0, "rgba(110,60,26,0.45)"); rg2.addColorStop(1, "rgba(110,60,26,0)");
        c.fillStyle = rg2; c.fillRect(rx2, 0, 3 + r() * 4, SP);
      }
      puntini(c, r, 14, "#3a3628", 0.35);
    } else if (st === "capitello" || st === "colonna" || st === "basecol") {
      /* la colonna è fatta di tre pezzi che si incastrano: il fusto
         si ripete quanto serve, il capitello e la base la chiudono */
      var cw = SP * 0.5, cx0 = (SP - cw) / 2;
      var cg = c.createLinearGradient(cx0, 0, cx0 + cw, 0);
      cg.addColorStop(0, d.c2); cg.addColorStop(0.35, d.c1); cg.addColorStop(0.6, "#6b6f71"); cg.addColorStop(1, d.c2);
      c.fillStyle = cg; c.fillRect(cx0, 0, cw, SP);
      c.fillStyle = "rgba(8,6,6,0.85)"; c.fillRect(cx0, 0, 1.6, SP); c.fillRect(cx0 + cw - 1.6, 0, 1.6, SP);
      puntini(c, r, 8, "#1a1b1c", 0.4);
      if (st === "colonna") {
        /* la vernice verde a metà altezza, scrostata */
        if (r() < 0.5) { c.fillStyle = "rgba(60,100,80,0.45)"; c.fillRect(cx0 + 2, SP * 0.3, cw - 4, SP * 0.4); }
        if (r() < 0.3) { c.fillStyle = "rgba(110,60,26,0.4)"; c.fillRect(cx0 + cw * r(), 0, 2, SP * 0.7); }
      } else if (st === "capitello") {
        c.fillStyle = d.c1; c.fillRect(SP * 0.08, 0, SP * 0.84, SP * 0.32);
        c.fillStyle = "#6e7274"; c.fillRect(SP * 0.08, 0, SP * 0.84, 3);
        c.fillStyle = "rgba(8,6,6,0.85)"; c.fillRect(SP * 0.08, SP * 0.32, SP * 0.84, 2);
        c.fillStyle = d.c2;
        c.beginPath(); c.moveTo(SP * 0.12, SP * 0.34); c.lineTo(cx0, SP * 0.6); c.lineTo(cx0 + cw, SP * 0.6); c.lineTo(SP * 0.88, SP * 0.34); c.fill();
      } else {
        c.fillStyle = d.c2; c.fillRect(SP * 0.14, SP * 0.62, SP * 0.72, SP * 0.38);
        c.fillStyle = "#6e7274"; c.fillRect(SP * 0.14, SP * 0.62, SP * 0.72, 2);
        c.fillStyle = "rgba(8,6,6,0.85)"; c.fillRect(SP * 0.14, SP * 0.62, 1.6, SP * 0.38); c.fillRect(SP * 0.86 - 1.6, SP * 0.62, 1.6, SP * 0.38);
      }
    } else if (st === "neon") {
      /* il tubo sotto il soffitto: due staffe e la luce fredda */
      c.fillStyle = "#151616"; c.fillRect(SP * 0.2, 0, 3, SP * 0.3); c.fillRect(SP * 0.8 - 3, 0, 3, SP * 0.3);
      c.fillStyle = "#2a2d2d"; c.fillRect(0, SP * 0.26, SP, 6);
      var ng = c.createLinearGradient(0, SP * 0.4, 0, SP * 0.58);
      ng.addColorStop(0, "#f4fff9"); ng.addColorStop(1, "#9fd8c4");
      c.fillStyle = ng; c.fillRect(1, SP * 0.4, SP - 2, 6);
      c.fillStyle = "rgba(200,255,235,0.25)"; c.fillRect(0, SP * 0.36, SP, 14);
    } else if (st === "insegna") {
      /* la figura al neon: il tubo chiaro, e intorno il suo colore */
      var col = "rgba(" + d.lrgb + ",";
      c.fillStyle = "#1b1b1f"; c.fillRect(0, SP * 0.08, SP * 0.18, 3); c.fillRect(SP * 0.14, SP * 0.08, 3, SP * 0.2);
      c.lineJoin = "round"; c.lineCap = "round";
      var X0 = SP * 0.56, Y0 = SP * 0.56, R0 = SP * 0.34;
      var figura = function () {
        c.beginPath();
        if (d.fig === 0) {
          c.moveTo(X0 - R0, Y0 - R0 * 0.5); c.quadraticCurveTo(X0, Y0 - R0 * 1.15, X0 + R0, Y0 - R0 * 0.5);
          c.lineTo(X0 + R0 * 0.7, Y0 + R0); c.lineTo(X0 + R0 * 0.2, Y0 + R0 * 0.25); c.lineTo(X0 - R0 * 0.2, Y0 + R0 * 0.25);
          c.lineTo(X0 - R0 * 0.7, Y0 + R0); c.closePath();
        } else if (d.fig === 1) {
          c.arc(X0, Y0 - R0 * 0.2, R0 * 0.72, Math.PI * 0.78, Math.PI * 2.22);
          c.lineTo(X0 + R0 * 0.3, Y0 + R0 * 0.95); c.lineTo(X0 - R0 * 0.3, Y0 + R0 * 0.95); c.closePath();
          c.moveTo(X0 - R0 * 0.3, Y0 + R0 * 0.7); c.lineTo(X0 + R0 * 0.3, Y0 + R0 * 0.7);
        } else {
          c.ellipse(X0, Y0, R0, R0 * 0.52, 0, 0, 6.3);
          c.moveTo(X0 + R0 * 0.24, Y0); c.arc(X0, Y0, R0 * 0.24, 0, 6.3);
        }
      };
      figura(); c.strokeStyle = col + "0.25)"; c.lineWidth = 9; c.stroke();
      figura(); c.strokeStyle = col + "0.95)"; c.lineWidth = 3.4; c.stroke();
      figura(); c.strokeStyle = "rgba(255,250,240,0.9)"; c.lineWidth = 1.2; c.stroke();
    } else if (st === "cavi") {
      /* due o tre cavi che pendono, fra un palazzo e l'altro */
      c.strokeStyle = "#0d0d10"; c.lineWidth = 1.6;
      for (var cv = 0; cv < 2 + (r() < 0.5 ? 1 : 0); cv++) {
        var cy = SP * (0.15 + cv * 0.22 + r() * 0.08), sg = 2 + r() * 4;
        c.beginPath(); c.moveTo(0, cy); c.quadraticCurveTo(SP / 2, cy + sg, SP, cy); c.stroke();
      }
    } else if (st === "panca") {
      /* la panca di legno verde consumato, sui piedi di ferro */
      c.fillStyle = "#151313";
      c.fillRect(SP * 0.12, SP * 0.62, 3, SP * 0.38); c.fillRect(SP * 0.88 - 3, SP * 0.62, 3, SP * 0.38);
      c.fillStyle = "#2f4a3a"; c.fillRect(0, SP * 0.52, SP, 7);
      c.fillStyle = "#3e5f4b"; c.fillRect(0, SP * 0.52, SP, 2);
      c.fillStyle = "#2f4a3a"; c.fillRect(0, SP * 0.18, SP, 6); c.fillRect(0, SP * 0.32, SP, 6);
      c.fillStyle = "#151313"; c.fillRect(SP * 0.12, SP * 0.15, 3, SP * 0.4); c.fillRect(SP * 0.88 - 3, SP * 0.15, 3, SP * 0.4);
      if (r() < 0.5) { c.fillStyle = "rgba(8,6,6,0.6)"; c.fillRect(r() * SP * 0.8, SP * 0.53, 6, 2); }
    } else if (st === "orologio") {
      /* la cassa nera dell'orologio a segmenti: le cifre le accende metro.js */
      c.fillStyle = "#151616"; c.fillRect(0, SP * 0.2, SP, SP * 0.6);
      c.fillStyle = "#050505"; c.fillRect(3, SP * 0.2 + 3, SP - 6, SP * 0.6 - 6);
      c.strokeStyle = "#3a3c3c"; c.lineWidth = 2; c.strokeRect(1, SP * 0.2 + 1, SP - 2, SP * 0.6 - 2);
      c.fillStyle = "#151616"; c.fillRect(SP * 0.45, 0, 4, SP * 0.2);
    } else if (st === "biglietteria" || st === "biglietteria2") {
      /* la macchina dei biglietti: due blocchi, lo schermo in alto */
      c.fillStyle = "#2e3a36"; c.fillRect(SP * 0.08, 0, SP * 0.84, SP);
      c.fillStyle = "rgba(8,6,6,0.85)"; c.fillRect(SP * 0.08, 0, 1.6, SP); c.fillRect(SP * 0.92 - 1.6, 0, 1.6, SP);
      if (st === "biglietteria") {
        c.fillStyle = "rgba(8,6,6,0.85)"; c.fillRect(SP * 0.08, 0, SP * 0.84, 1.6);
        c.fillStyle = "#0b1412"; c.fillRect(SP * 0.2, SP * 0.18, SP * 0.6, SP * 0.42);
        c.fillStyle = "#7fd6c0"; c.fillRect(SP * 0.24, SP * 0.24, SP * 0.3, 2); c.fillRect(SP * 0.24, SP * 0.32, SP * 0.44, 2); c.fillRect(SP * 0.24, SP * 0.4, SP * 0.2, 2);
        c.fillStyle = "#151616"; c.fillRect(SP * 0.2, SP * 0.7, SP * 0.6, SP * 0.16);
        for (var tb = 0; tb < 4; tb++) { c.fillStyle = tb === 3 ? "#a8302a" : "#6b6f71"; c.fillRect(SP * 0.24 + tb * 6, SP * 0.74, 4, 3); }
      } else {
        c.fillStyle = "#050505"; c.fillRect(SP * 0.3, SP * 0.2, SP * 0.4, 4);
        c.fillStyle = "#e9e2cf"; c.fillRect(SP * 0.42, SP * 0.2 + 3, 6, 8);
        c.fillStyle = "rgba(255,255,255,0.06)"; c.fillRect(SP * 0.12, SP * 0.5, SP * 0.76, SP * 0.3);
        c.fillStyle = "#151616"; c.fillRect(SP * 0.08, SP - 4, SP * 0.84, 4);
      }
    }
    c.restore();
  }

  function cuociTutto() {
    atlas = tela(SP * VAR, SP * B.N);
    atlasFondo = tela(SP * VAR, SP * B.N);
    var a = atlas.getContext("2d"), f = atlasFondo.getContext("2d");
    for (var id = 1; id < B.N; id++) {
      var d = D[id];
      if (!d) continue;
      for (var v = 0; v < VAR; v++) {
        a.save(); a.translate(v * SP, id * SP);
        a.beginPath(); a.rect(0, 0, SP, SP); a.clip();
        cuoci(a, d, v);
        a.restore();
      }
    }
    /* il muro di fondo: lo stesso blocco, nel buio, un po' slavato */
    f.drawImage(atlas, 0, 0);
    f.globalCompositeOperation = "source-atop";
    f.fillStyle = "rgba(8,6,8,0.62)";
    f.fillRect(0, 0, atlasFondo.width, atlasFondo.height);
    f.globalCompositeOperation = "source-over";
    cuociOrli();
    cuociOmbre();
  }
  B.cuoci = cuociTutto;

  /* ---- gli orli: per ogni materiale naturale, una striscia
     frastagliata alta E (a 2×) col suo stesso disegno dentro. Due
     profili diversi, e due modi: verso l'aria (con la cima chiara e
     l'inchiostro sul profilo) e dentro un altro materiale (solo
     un'ombra leggera). Si disegna ruotata per i quattro lati. */
  var E = 10, orli = null;
  function profilo(r) {
    var pts = [], n = SP / 4;
    for (var i = 0; i <= n; i++) {
      var h = 3 + r() * (E - 4);
      if (i === 0 || i === n) h = E * 0.45;
      pts.push(h);
    }
    return pts;
  }
  function cuociOrli() {
    orli = tela(SP * 4, E * B.N);
    var c = orli.getContext("2d");
    for (var id = 1; id < B.N; id++) {
      var d = D[id];
      if (!d || !d.orlo) continue;
      for (var modo = 0; modo < 2; modo++) {
        for (var v = 0; v < 2; v++) {
          var r = u.mulberry(id * 313 + v * 71 + 5);
          var pts = profilo(r);
          var x0 = (modo * 2 + v) * SP, y0 = id * E;
          c.save();
          c.translate(x0, y0);
          c.beginPath(); c.moveTo(0, E);
          for (var k = 0; k < pts.length; k++) c.lineTo(k * 4, E - pts[k]);
          c.lineTo(SP, E); c.closePath();
          c.save(); c.clip();
          /* il disegno del blocco: le sue prime righe, così l'orlo è
             fatto della stessa materia */
          c.drawImage(atlas, v * SP, id * SP + SP - E, SP, E, 0, 0, SP, E);
          c.restore();
          c.beginPath();
          for (k = 0; k < pts.length; k++) { if (k) c.lineTo(k * 4, E - pts[k]); else c.moveTo(0, E - pts[0]); }
          c.lineJoin = "round";
          if (modo === 0) {
            /* verso l'aria: la cima chiara e l'inchiostro sopra */
            c.save(); c.beginPath(); c.rect(0, 0, SP, E); c.clip();
            c.beginPath();
            for (k = 0; k < pts.length; k++) { if (k) c.lineTo(k * 4, E - pts[k] + 2.5); else c.moveTo(0, E - pts[0] + 2.5); }
            c.strokeStyle = d.cima || d.c1; c.lineWidth = 4; c.stroke();
            c.restore();
            c.beginPath();
            for (k = 0; k < pts.length; k++) { if (k) c.lineTo(k * 4, E - pts[k]); else c.moveTo(0, E - pts[0]); }
            c.strokeStyle = INCH; c.lineWidth = 3.2; c.stroke();
          } else {
            /* dentro un altro materiale: un filo d'ombra, niente inchiostro */
            c.strokeStyle = "rgba(0,0,0,0.38)"; c.lineWidth = 2.4; c.stroke();
          }
          c.restore();
        }
      }
    }
  }
  /* l'orlo di (tx,ty) verso dir (0 su, 1 destra, 2 giù, 3 sinistra);
     X,Y è l'angolo in alto a sinistra del blocco che sbava */
  function orlo(c, id, modo, v, dir, X, Y) {
    var e = E / K;
    c.save();
    if (dir === 0) c.translate(X, Y);
    else if (dir === 1) { c.translate(X + TS, Y); c.rotate(Math.PI / 2); }
    else if (dir === 2) { c.translate(X + TS, Y + TS); c.rotate(Math.PI); }
    else { c.translate(X, Y + TS); c.rotate(-Math.PI / 2); }
    c.drawImage(orli, (modo * 2 + v) * SP, id * E, SP, E, 0, -e, TS, e);
    c.restore();
  }

  /* ---- le ombre morbide: quello che sta davanti fa ombra sul muro
     di fondo, e l'ombra sfuma (non è più un rettangolo). Quattro
     pezzi cotti una volta: dall'alto, da destra, dal basso, da sinistra */
  var ombre = null;
  function cuociOmbre() {
    ombre = tela(SP * 4, SP);
    var c = ombre.getContext("2d");
    var forza = [0.55, 0.42, 0.22, 0.42];
    for (var dir = 0; dir < 4; dir++) {
      var x0 = dir * SP, g;
      if (dir === 0) g = c.createLinearGradient(0, 0, 0, SP * 0.75);
      else if (dir === 1) g = c.createLinearGradient(x0 + SP, 0, x0 + SP * 0.3, 0);
      else if (dir === 2) g = c.createLinearGradient(0, SP, 0, SP * 0.6);
      else g = c.createLinearGradient(x0, 0, x0 + SP * 0.7, 0);
      g.addColorStop(0, "rgba(0,0,0," + forza[dir] + ")");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(x0, 0, SP, SP);
    }
  }

  /* l'icona per lo zaino: il blocco cotto, variante 0 */
  B.icona = function (c, id, x, y, s) {
    if (!atlas) cuociTutto();
    c.drawImage(atlas, 0, id * SP, SP, SP, x, y, s, s);
  };

  /* ============================================================
     I RIQUADRI — il mondo si disegna a pezzi di 20×20 blocchi
     ============================================================ */
  var CH = B.CH = 20;
  var NCX = LW / CH, NCY = LH / CH;
  var cache = {};
  var ordine = [];
  var MAXC = 44;
  var bk = 1;

  B.scala = function (v) {
    var n = v > 1.2 ? 1.5 : 1;
    if (n !== bk) { bk = n; cache = {}; ordine = []; }
  };
  B.svuota = function () { cache = {}; ordine = []; };

  /* chi cambia un blocco sporca il suo riquadro, e i vicini se sta
     sul bordo (l'inchiostro dei bordi guarda i vicini) */
  B.sporca = function (tx, ty) {
    tx = u.giraT(tx);
    var cx = Math.floor(tx / CH), cy = Math.floor(ty / CH);
    segna(cx, cy);
    var lx = tx - cx * CH, ly = ty - cy * CH;
    if (lx === 0) segna(cx - 1, cy);
    if (lx === CH - 1) segna(cx + 1, cy);
    if (ly === 0) segna(cx, cy - 1);
    if (ly === CH - 1) segna(cx, cy + 1);
  };
  function segna(cx, cy) {
    cx = ((cx % NCX) + NCX) % NCX;
    var k = cx + "," + cy;
    if (cache[k]) cache[k].sporco = true;
  }

  function riquadro(cx, cy) {
    var k = cx + "," + cy;
    var r = cache[k];
    if (!r) {
      if (ordine.length >= MAXC) {
        var via = ordine.shift();
        var vr = cache[via];
        delete cache[via];
        if (vr) { r = vr; r.sporco = true; }
      }
      if (!r) {
        var px = Math.round(CH * TS * bk);
        r = { cv: tela(px, px), sporco: true };
      }
      cache[k] = r;
      ordine.push(k);
    } else {
      /* il più usato va in fondo alla fila: è l'ultimo a sparire */
      var i = ordine.indexOf(k);
      if (i >= 0 && i < ordine.length - 8) { ordine.splice(i, 1); ordine.push(k); }
    }
    if (r.sporco) { dipingi(r, cx, cy); r.sporco = false; }
    return r;
  }

  var INCH = "rgba(8,6,6,0.88)";
  function dipingi(r, cx, cy) {
    if (!atlas) cuociTutto();
    var W0 = P.W;
    var c = r.cv.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, r.cv.width, r.cv.height);
    c.setTransform(bk, 0, 0, bk, 0, 0);
    c.imageSmoothingEnabled = true;
    var x0 = cx * CH, y0 = cy * CH;
    var i, j, tx, ty, id, b, d, v;
    /* 1. i muri di fondo, dove davanti non c'è un blocco pieno */
    for (j = 0; j < CH; j++) {
      ty = y0 + j;
      for (i = 0; i < CH; i++) {
        tx = x0 + i;
        id = W0.fg(tx, ty);
        if (B.solido(id) && D[id].opaco) continue;
        b = W0.bg(tx, ty);
        if (!b || D[b].invisibile) continue;
        v = (tx * 7 + ty * 13) & 3;
        c.drawImage(atlasFondo, v * SP, b * SP, SP, SP, i * TS, j * TS, TS, TS);
      }
    }
    /* l'ombra che i muri di fondo prendono dai blocchi davanti:
       sfumata, da tutti i lati (dal basso appena) */
    for (j = 0; j < CH; j++) {
      ty = y0 + j;
      for (i = 0; i < CH; i++) {
        tx = x0 + i;
        b = W0.bg(tx, ty);
        if (!b || D[b].invisibile || B.solido(W0.fg(tx, ty))) continue;
        if (B.solido(W0.fg(tx, ty - 1))) c.drawImage(ombre, 0, 0, SP, SP, i * TS, j * TS, TS, TS);
        if (B.solido(W0.fg(tx + 1, ty))) c.drawImage(ombre, SP, 0, SP, SP, i * TS, j * TS, TS, TS);
        if (B.solido(W0.fg(tx, ty + 1))) c.drawImage(ombre, SP * 2, 0, SP, SP, i * TS, j * TS, TS, TS);
        if (B.solido(W0.fg(tx - 1, ty))) c.drawImage(ombre, SP * 3, 0, SP, SP, i * TS, j * TS, TS, TS);
      }
    }
    /* 2. i blocchi davanti */
    for (j = 0; j < CH; j++) {
      ty = y0 + j;
      for (i = 0; i < CH; i++) {
        tx = x0 + i;
        id = W0.fg(tx, ty);
        if (!id) continue;
        d = D[id];
        v = (tx * 7 + ty * 13 + (tx >> 2)) & 3;
        c.drawImage(atlas, v * SP, id * SP, SP, SP, i * TS, j * TS, TS, TS);
        if (d.s !== 1 || d.plat) continue;
        /* l'inchiostro: dove il blocco tocca il vuoto */
        var su = !B.solido(W0.fg(tx, ty - 1)), giu = !B.solido(W0.fg(tx, ty + 1));
        var sx = !B.solido(W0.fg(tx - 1, ty)), dx = !B.solido(W0.fg(tx + 1, ty));
        if (!(su || giu || sx || dx)) continue;
        var X = i * TS, Y = j * TS;
        /* i materiali naturali non hanno righe dritte: ci pensano gli
           orli, più sotto. Resta solo l'erba sulla terra rossa */
        if (d.orlo) {
          if (su && id === 3 && ((tx * 31 + ty) & 3) === 0) {
            c.fillStyle = "#b42a22";
            c.fillRect(X + 4, Y - 6, 1.5, 4); c.fillRect(X + 11, Y - 7, 1.5, 5); c.fillRect(X + 16, Y - 5, 1.5, 3);
          }
          continue;
        }
        if (su) {
          c.fillStyle = d.cima || "#777";
          c.fillRect(X, Y + 1.5, TS, 2.5);
          c.fillStyle = INCH; c.fillRect(X, Y, TS, 1.6);
          /* qualche filo d'erba sulla terra rossa, cenere che si alza */
          if (id === 3 && ((tx * 31 + ty) & 3) === 0) {
            c.fillStyle = "#b42a22";
            c.fillRect(X + 4, Y - 3, 1.5, 3); c.fillRect(X + 11, Y - 4, 1.5, 4); c.fillRect(X + 16, Y - 2, 1.5, 2);
          }
        }
        c.fillStyle = INCH;
        if (giu) c.fillRect(X, Y + TS - 2, TS, 2);
        if (sx) c.fillRect(X, Y, 1.8, TS);
        if (dx) c.fillRect(X + TS - 1.8, Y, 1.8, TS);
        /* gli angoli si smussano: un triangolo di vuoto */
        if (su && sx) { c.clearRect(X, Y, 3, 3); c.fillRect(X + 1, Y + 1, 3, 2); }
        if (su && dx) { c.clearRect(X + TS - 3, Y, 3, 3); c.fillRect(X + TS - 4, Y + 1, 3, 2); }
        /* il bordo di sotto ha un'ombra dentro: il blocco ha spessore */
        if (giu) { c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(X, Y + TS - 6, TS, 4); }
      }
    }
    /* 3. gli orli: anche dai blocchi appena fuori dal riquadro, perché
       sbavano dentro. Prima quelli verso l'aria, poi quelli fra
       materiali (che stanno sopra: la terra copre l'inchiostro) */
    var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
    for (var passata = 0; passata < 2; passata++) {
      for (j = -1; j <= CH; j++) {
        ty = y0 + j;
        for (i = -1; i <= CH; i++) {
          tx = x0 + i;
          id = W0.fg(tx, ty);
          d = D[id];
          if (!d || !d.orlo) continue;
          for (var dir = 0; dir < 4; dir++) {
            var ni = i + DX[dir], nj = j + DY[dir];
            if (ni < 0 || nj < 0 || ni >= CH || nj >= CH) continue;
            var n = W0.fg(tx + DX[dir], ty + DY[dir]);
            var dn = D[n];
            var modo;
            if (!B.solido(n)) modo = 0;
            else if (dn && dn.orlo && dn.orlo < d.orlo) modo = 1;
            else continue;
            if (modo !== passata) continue;
            v = (tx * 5 + ty * 3 + dir) & 1;
            orlo(c, id, modo, v, dir, i * TS, j * TS);
          }
        }
      }
    }
  }

  /* disegna il mondo visibile. Il ctx è già scalato dallo zoom e
     traslato: qui si lavora in pixel di mondo, con camX/camY a sinistra
     e in alto. vw/vh = quanto mondo si vede */
  B.disegna = function (c, camX, camY, vw, vh) {
    var CPX = CH * TS;
    var ci0 = Math.floor(camX / CPX), ci1 = Math.floor((camX + vw) / CPX);
    var cj0 = Math.max(0, Math.floor(camY / CPX)), cj1 = Math.min(NCY - 1, Math.floor((camY + vh) / CPX));
    for (var cj = cj0; cj <= cj1; cj++) {
      for (var ci = ci0; ci <= ci1; ci++) {
        var cx = ((ci % NCX) + NCX) % NCX;
        var r = riquadro(cx, cj);
        c.drawImage(r.cv, ci * CPX - camX, cj * CPX - camY, CPX + 0.5, CPX + 0.5);
      }
    }
  };

  /* la crepa sul blocco che si sta scavando: 0..1 */
  B.crepa = function (c, X, Y, k) {
    c.save();
    c.strokeStyle = "rgba(10,8,8,0.85)";
    c.lineWidth = 1.6;
    var n = Math.ceil(k * 5);
    var r = u.mulberry(Math.floor(X * 3 + Y * 7));
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var x = X + TS / 2, y = Y + TS / 2;
      c.moveTo(x, y);
      for (var s = 0; s < 3; s++) { x += (r() - 0.5) * TS * 0.7; y += (r() - 0.5) * TS * 0.7; c.lineTo(x, y); }
    }
    c.stroke();
    c.fillStyle = "rgba(255,255,255," + (0.08 * k) + ")";
    c.fillRect(X, Y, TS, TS);
    c.restore();
  };
})(typeof window !== "undefined" ? window : globalThis);
