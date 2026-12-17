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

  /* ---- IL MONDO GRANDE: le terre delle regioni nuove ------------
     fango   la palude delle bambole: nero, bagnato, si scava in fretta
     neve    la valle del latte ghiacciato: bianca, a granelli
     smalto  le montagne dei denti: avorio, duro come il marmo */
  blocco(57, "fango", { dur: 0.35, c1: "#2c2620", c2: "#1a1612", cima: "#4a4034", stile: "terra", fondo: 1 });
  blocco(58, "neve di latte", { dur: 0.3, c1: "#d9d4c6", c2: "#b4ae9e", cima: "#f2eee2", stile: "granelli", fondo: 1 });
  blocco(59, "smalto", { dur: 1.1, c1: "#d8cfb0", c2: "#a89c78", cima: "#efe8d0", stile: "marmo", fondo: 1 });

  /* ---- LE CASE DI LUCIDUS CITY (citta.js) ----------------------
     Dentro i palazzi si vive: letti, armadi, tavoli, lampade che si
     accendono solo se in casa c'è qualcuno sveglio (gente.js: la luce
     la porta chi abita lì, il blocco da solo non fa luce). Le cose fatte
     di due pezzi (il letto, l'armadio, la barca) hanno due blocchi. */
  var MOB = { s: 0, opaco: false, appoggio: 1 };
  function mobile(id, nome, o) { var k; var q = {}; for (k in MOB) q[k] = MOB[k]; for (k in o) q[k] = o[k]; blocco(id, nome, q); }
  mobile(60, "letto", { dur: 0.4, stile: "letto", parte: 0, drop: "legno", usa: "letto" });
  mobile(61, "piedi del letto", { dur: 0.4, stile: "letto", parte: 1, drop: "legno", usa: "letto" });
  mobile(62, "armadio", { dur: 0.5, stile: "armadio", parte: 0, drop: "legno", usa: "armadio" });
  mobile(63, "cima dell'armadio", { dur: 0.5, stile: "armadio", parte: 1, drop: "legno", usa: "armadio" });
  mobile(64, "tavolo", { dur: 0.4, stile: "tavolo", drop: "legno" });
  mobile(65, "sedia", { dur: 0.3, stile: "sedia", drop: "legno" });
  mobile(66, "lampadario", { dur: 0.2, stile: "lampadario", drop: "lampada", appoggio: 0 });
  mobile(67, "quadro", { dur: 0.2, stile: "quadro", drop: null, appoggio: 0 });
  mobile(68, "tenda", { dur: 0.1, stile: "tenda", drop: "seta", appoggio: 0 });
  mobile(69, "libreria", { dur: 0.5, stile: "libreria", drop: "legno" });
  mobile(70, "fornello", { dur: 0.6, stile: "fornello", drop: "ferro" });
  mobile(71, "vasca", { dur: 0.7, stile: "vasca", drop: "marmo" });
  /* le carte da parati: muri di fondo di casa, a righe e a fiori */
  blocco(72, "tappezzeria", { dur: 0.4, c1: "#3a4436", c2: "#2a3228", stile: "tappezzeria", drop: "legno", fondo: 1 });
  blocco(73, "tappezzeria rossa", { dur: 0.4, c1: "#4a2422", c2: "#341614", stile: "tappezzeria", drop: "legno", fondo: 1 });
  blocco(74, "tappezzeria gialla", { dur: 0.4, c1: "#5a4c2c", c2: "#40361c", stile: "tappezzeria", drop: "legno", fondo: 1 });
  /* i luoghi della città */
  mobile(75, "sipario", { dur: 0.1, stile: "sipario", drop: "seta", appoggio: 0 });
  mobile(76, "poltroncina", { dur: 0.3, stile: "poltroncina", drop: "legno" });
  mobile(77, "schermo", { dur: 0.3, stile: "schermo", drop: "vetro", appoggio: 0, luce: 0.4, lrgb: "190,210,255" });
  mobile(78, "lettino", { dur: 0.4, stile: "lettino", drop: "ferro" });
  mobile(79, "lastra", { dur: 0.8, stile: "lastra", drop: "marmo" });
  mobile(80, "banco di scuola", { dur: 0.4, stile: "banco", drop: "legno" });
  mobile(81, "lavagna", { dur: 0.3, stile: "lavagna", drop: "legno", appoggio: 0 });
  mobile(82, "busto", { dur: 0.6, stile: "busto", drop: "marmo" });
  mobile(83, "piedistallo", { dur: 0.8, stile: "piedistallo", drop: "marmo" });
  /* il mercato: il tendone a strisce ci si sale sopra */
  blocco(84, "tendone", { s: 1, plat: true, dur: 0.2, stile: "tendone", drop: "seta", opaco: false });
  mobile(85, "bancone", { dur: 0.5, stile: "bancone", drop: "legno" });
  /* l'ascensore: una porta per piano, E e si sceglie dove andare */
  mobile(86, "ascensore", { dur: 99, liv: 99, stile: "ascensore", drop: null, usa: "ascensore", appoggio: 0 });
  mobile(87, "macchina da cucire", { dur: 0.6, stile: "cucito", drop: "ferro" });
  mobile(88, "panni stesi", { dur: 0.05, stile: "panni", drop: "seta", appoggio: 0 });
  mobile(89, "antenna", { dur: 0.2, stile: "antenna", drop: "ferro", appoggio: 0 });
  blocco(90, "comignolo", { dur: 0.9, c1: "#5e4a3e", c2: "#2e241f", cima: "#7d6656", stile: "comignolo", drop: "mattoni" });
  mobile(91, "barca", { dur: 0.5, stile: "barca", parte: 0, drop: "legno", appoggio: 0 });
  mobile(92, "prua", { dur: 0.5, stile: "barca", parte: 1, drop: "legno", appoggio: 0 });
  mobile(93, "bitta", { dur: 0.8, stile: "bitta", drop: "ferro" });
  /* il lampione di città: la lanterna non fa luce da sola. La accende
     il lampionaio al tramonto, una dopo l'altra (gente.js) */
  mobile(94, "lanterna", { dur: 0.3, stile: "lanterna", drop: "lampada", appoggio: 0 });
  /* le insegne dei luoghi e delle botteghe: figure, mai parole */
  var FIG = [
    [95, "maschera", "255,96,96"], [96, "croce", "120,255,170"], [97, "campanella", "255,220,120"],
    [98, "culla", "255,170,210"], [99, "pellicola", "170,200,255"], [100, "libro", "255,200,140"],
    [101, "goccia", "120,210,255"], [102, "candela", "235,235,255"], [103, "colonna", "255,236,190"],
    [104, "forbici", "255,120,190"], [105, "pane", "255,190,110"], [106, "pesce", "140,230,255"],
    [107, "tazza", "255,160,90"], [108, "bottiglia", "245,245,235"], [109, "pettine", "180,255,220"],
    [110, "fiore", "255,110,150"], [111, "chiave", "255,214,130"], [112, "nota", "200,150,255"]
  ];
  FIG.forEach(function (f, k) {
    blocco(f[0], "insegna " + f[1], { s: 0, dur: 0.3, stile: "insegna", fig: 3 + k, figura: f[1], drop: "lampada", luce: 0.8, lrgb: f[2], opaco: false });
  });
  /* la botola: si apre nel pavimento, sotto c'è il buio (la settimana) */
  blocco(113, "botola", { s: 1, dur: 0.5, c1: "#4f3826", c2: "#2f2016", cima: "#6e5136", stile: "botola", drop: "legno", usa: "botola" });

  /* ---- LE REGIONI DEL MONDO GRANDE (regioni.js) ----------------
     Ogni regione ha le sue cose: il luna park le rotaie e le lucine,
     il deserto i televisori, il cimitero i tralicci, la balena la sua
     pelle, la palude le bambole, la foresta le ciocche (ci si
     arrampica), il grano gli spaventapasseri, la valle il ghiaccio di
     latte, le montagne le carie. Le cose che si accendono di notte
     (lucine, televisori, luci rosse) le anima regioni.js. */
  var R0 = { s: 0, opaco: false };
  function cosaR(id, nome, o) { var k, q = {}; for (k in R0) q[k] = R0[k]; for (k in o) q[k] = o[k]; blocco(id, nome, q); }
  /* il luna park spento */
  blocco(114, "rotaia", { s: 1, plat: true, dur: 0.7, c1: "#7a2a22", c2: "#2a1210", stile: "rotaia", drop: "ferro", opaco: false });
  cosaR(115, "traliccio", { dur: 0.6, c1: "#6a2620", c2: "#2a100e", stile: "traliccio", drop: "ferro" });
  cosaR(116, "lucine", { dur: 0.1, c1: "#e8c870", stile: "lucine", drop: "lumino" });
  cosaR(117, "cavallo della giostra", { dur: 0.5, c1: "#d8cfc0", stile: "cavallo", drop: "legno", appoggio: 1 });
  blocco(118, "specchio", { dur: 0.4, c1: "#9aa8b0", c2: "#5a6870", stile: "specchio", drop: "vetro", fondo: 1 });
  blocco(119, "tela del circo", { dur: 0.25, c1: "#8a1a18", c2: "#e0d4b8", stile: "circo", drop: "seta", fondo: 1 });
  /* il deserto dei televisori */
  blocco(120, "televisore", { dur: 0.6, c1: "#3a342c", c2: "#1a1814", stile: "tv", drop: "vetro" });
  blocco(121, "televisore acceso", { dur: 0.6, c1: "#3a342c", c2: "#1a1814", stile: "tv", acceso: 1, drop: "vetro", luce: 0.45, lrgb: "150,200,255" });
  cosaR(122, "telecamera", { dur: 0.5, c1: "#1a1a1c", stile: "telecamera", drop: "ferro", appoggio: 1 });
  cosaR(123, "riflettore", { dur: 0.4, c1: "#2a2a2c", stile: "riflettore", drop: "lampada", appoggio: 1, luce: 0.9, lrgb: "255,240,210" });
  /* il cimitero delle antenne */
  cosaR(124, "pilone", { dur: 0.6, c1: "#4a4e56", c2: "#1c1e22", stile: "traliccio", drop: "ferro" });
  cosaR(125, "parabola", { dur: 0.4, c1: "#c8c8c0", stile: "parabola", drop: "lamiera" });
  cosaR(126, "luce rossa", { dur: 0.2, c1: "#ff3020", stile: "lucerossa", drop: "lampada", luce: 0.5, lrgb: "255,60,40" });
  cosaR(127, "trasmettitore", { dur: 99, liv: 99, c1: "#3a3430", stile: "trasmettitore", drop: null, usa: "radio", appoggio: 1, luce: 0.35, lrgb: "255,120,80" });
  /* la balena spiaggiata e la città allagata */
  blocco(128, "pelle di balena", { dur: 0.7, c1: "#3a4048", c2: "#22262c", cima: "#5a626c", stile: "balena", drop: "carne", fondo: 1 });
  cosaR(129, "fanoni", { dur: 0.3, c1: "#2a2620", stile: "fanoni", drop: "osso" });
  cosaR(130, "campana", { dur: 99, liv: 99, c1: "#9a7a3a", stile: "campana", drop: null, usa: "campana" });
  blocco(131, "tegole", { dur: 0.6, c1: "#7a3a28", c2: "#3a1a10", cima: "#9a5038", stile: "tegole", drop: "mattoni", fondo: 1 });
  cosaR(132, "alghe", { dur: 0.05, c1: "#2a4a3a", stile: "alghe", drop: null });
  /* la palude delle bambole */
  cosaR(133, "bambola appesa", { dur: 0.1, c1: "#e8d8c8", stile: "bambola", parte: 0, drop: "seta" });
  cosaR(134, "bambola seduta", { dur: 0.1, c1: "#e8d8c8", stile: "bambola", parte: 1, drop: "seta", appoggio: 1 });
  cosaR(135, "canne", { dur: 0.05, c1: "#5a5a3a", stile: "canne", drop: null, appoggio: 1 });
  /* la foresta di capelli: le ciocche si salgono come scale */
  cosaR(136, "ciocca", { dur: 0.1, c1: "#2a1a14", stile: "ciocca", drop: "seta", scala: 1 });
  cosaR(137, "treccia", { dur: 0.6, c1: "#3a2418", c2: "#1a0e08", stile: "treccia", drop: "seta", albero: 1 });
  cosaR(138, "groviglio", { dur: 0.15, c1: "#2a1a12", c2: "#140a06", stile: "groviglio", drop: "seta", albero: 1, tela: 1 });
  blocco(139, "pettine", { s: 1, plat: true, dur: 0.6, c1: "#c8b890", c2: "#6a5a3a", stile: "pettine", drop: "osso", opaco: false });
  blocco(140, "pelle", { dur: 0.5, c1: "#b89080", c2: "#8a6458", cima: "#d4b0a0", stile: "pelle", drop: "carne", fondo: 1 });
  /* i campi di grano bianco */
  cosaR(141, "spaventapasseri", { dur: 0.3, c1: "#8a7a4a", stile: "spaventa", drop: "legno", appoggio: 1 });
  blocco(142, "fieno", { dur: 0.2, c1: "#cfc6a0", c2: "#9a9070", cima: "#e8e0c0", stile: "fieno", drop: "cenere", fondo: 1 });
  /* la valle del latte ghiacciato */
  blocco(143, "ghiaccio di latte", { dur: 0.6, c1: "#dfe6ea", c2: "#aab8c0", cima: "#f6faff", stile: "ghiaccio", drop: "neve di latte", opaco: false, fondo: 1 });
  cosaR(144, "stalattite", { dur: 0.1, c1: "#e8eef0", stile: "stalattite", drop: "neve di latte", spine: 1 });
  /* le montagne dei denti */
  blocco(145, "carie", { dur: 0.35, c1: "#3a2a1a", c2: "#1a120a", cima: "#5a4026", stile: "carie", drop: "smalto", fondo: 1 });
  blocco(146, "apparecchio", { s: 1, plat: true, dur: 0.8, c1: "#b8c0c8", c2: "#5a6068", stile: "apparecchio", drop: "ferro", opaco: false });
  blocco(147, "otturazione", { dur: 1.2, liv: 2, c1: "#a8acb0", c2: "#6a6e72", cima: "#d0d4d8", stile: "otturazione", drop: "ferro", fondo: 1 });
  cosaR(148, "poltrona del dentista", { dur: 0.6, c1: "#4a8a8a", stile: "dentista", drop: "ferro", appoggio: 1 });
  /* la piana e la spiaggia */
  blocco(149, "sacchi di sabbia", { dur: 0.4, c1: "#8a7a5a", c2: "#5a4e38", cima: "#a8987a", stile: "sacchi", drop: "cenere", fondo: 1 });
  blocco(150, "ombrellone", { s: 1, plat: true, dur: 0.2, c1: "#8a2a22", c2: "#d8ccb0", stile: "ombrellone", drop: "seta", opaco: false });
  blocco(151, "assi a righe", { dur: 0.5, c1: "#c8c0a8", c2: "#4a6a7a", stile: "cabina", drop: "legno", fondo: 1 });

  /* ---- LA NATURA (regioni.js): gli alberi di ogni regione, l'erba,
     i fiori, i funghi che fanno luce sotto terra, le radici e il
     muschio che pendono (ci si arrampica) ---------------------------- */
  cosaR(152, "gengiva", { dur: 0.6, c1: "#c8707a", c2: "#7a3440", stile: "gengiva", drop: "carne", albero: 1 });
  cosaR(153, "corona di dente", { dur: 0.5, c1: "#efe8d4", c2: "#b8ae94", stile: "corona", drop: "smalto", albero: 1 });
  cosaR(154, "erba alta", { dur: 0.02, c1: "#8a8270", c2: "#4a4438", stile: "erba", drop: null });
  cosaR(155, "fiore d'occhio", { dur: 0.02, c1: "#e8e2d2", c2: "#3d6a48", stile: "fiore", drop: null });
  cosaR(156, "cespuglio", { dur: 0.1, c1: "#6a1a1e", c2: "#2e0a0c", stile: "cespuglio", drop: null });
  cosaR(157, "radici", { dur: 0.1, c1: "#5a3a2a", c2: "#2a1a10", stile: "radici", drop: null, scala: 1 });
  cosaR(158, "fungo che fa luce", { dur: 0.05, c1: "#8affc8", c2: "#2a6a5a", stile: "fungoluce", drop: "fungo", luce: 0.45, lrgb: "120,255,190", appoggio: 1 });
  cosaR(159, "palma", { dur: 0.6, c1: "#6a5a48", c2: "#3a3026", stile: "palma", drop: "legno", albero: 1 });
  cosaR(160, "fronda", { dur: 0.1, c1: "#4a4a3a", c2: "#22221a", stile: "fronda", drop: null, albero: 1 });
  cosaR(161, "zucchero filato", { dur: 0.05, c1: "#e8a8c8", c2: "#a86888", stile: "zucchero", drop: null, albero: 1 });
  cosaR(162, "aghi di ghiaccio", { dur: 0.2, c1: "#d8e4ea", c2: "#8aa0b0", stile: "aghi", drop: "neve di latte", albero: 1 });
  cosaR(163, "spighe", { dur: 0.02, c1: "#e0d8c0", c2: "#8a7e60", stile: "spighe", drop: null });
  cosaR(164, "muschio", { dur: 0.05, c1: "#4a5a3a", c2: "#1e2618", stile: "muschio", drop: "seta", scala: 1 });
  /* ---- I BANCHI DA LAVORO (il crafting, gioco.js): sul tavolo si fa
     il legno e l'osso, nella fornace il ferro, il vetro e le armi ---- */
  cosaR(165, "tavolo da lavoro", { dur: 0.6, c1: "#7a5a3a", c2: "#3a2616", stile: "banco", drop: "tavolo da lavoro", appoggio: 1, usa: "lavoro" });
  cosaR(166, "fornace", { dur: 1, c1: "#5a524a", c2: "#2a2622", stile: "fornace", drop: "fornace", appoggio: 1, usa: "fornace", luce: 0.6, lrgb: "255,150,80" });
  /* la ghiaia: come la cenere, se le togli il sotto cade (terra.js) */
  blocco(167, "ghiaia", { dur: 0.5, c1: "#6a6460", c2: "#3a3634", cima: "#8a847e", stile: "ghiaia", cade: 1 });
  /* ---- LE ALTRE TRE CITTÀ (citta.js) ---------------------------
     BIBLOS, la città di carta: muri di pagine a righe, carte da parati
       scritte fitte, tetti di copertina, lastre di pergamena.
     NUOVA PARTITA, la città che si crede un videogioco: blocchi a
       pixel lucidi, e il cristallo dove (dicono) ci si salva.
     VEGLIA, la città che non spegne mai la luce: intonaco bianco e
       finestre sempre accese, per tenere lontano il bambino ombra. */
  blocco(168, "carta", { dur: 0.3, c1: "#e6dcc2", c2: "#b8ac8c", cima: "#f6f0de", stile: "carta", drop: "legno", fondo: 1 });
  blocco(169, "pagina scritta", { dur: 0.3, c1: "#d8ccac", c2: "#2a2430", stile: "scritta", drop: "legno", fondo: 1 });
  blocco(170, "copertina", { dur: 0.5, c1: "#5a1c1a", c2: "#c8a050", cima: "#7a2a24", stile: "copertina", drop: "legno", fondo: 1 });
  blocco(171, "pergamena", { dur: 0.6, c1: "#cfc09a", c2: "#a89470", cima: "#e8dcbc", stile: "lastre", drop: "legno", fondo: 1 });
  blocco(172, "pixel blu", { dur: 0.5, c1: "#3a6ad8", c2: "#16245a", cima: "#8ab4ff", stile: "pixel", drop: "vetro", fondo: 1 });
  blocco(173, "pixel rosso", { dur: 0.5, c1: "#d24a36", c2: "#5a1610", cima: "#ff9a7a", stile: "pixel", drop: "vetro", fondo: 1 });
  blocco(174, "pixel di fondo", { dur: 0.4, c1: "#2a2a44", c2: "#14141e", cima: "#4a4a74", stile: "pixel", drop: "vetro", fondo: 1 });
  blocco(175, "cristallo di salvataggio", { s: 0, dur: 0.8, c1: "#7affd0", c2: "#1a7a6a", stile: "salva", drop: "vetro", luce: 0.7, lrgb: "120,255,210", opaco: false, appoggio: 1 });
  blocco(176, "intonaco bianco", { dur: 0.6, c1: "#d8d2c0", c2: "#a8a08c", cima: "#efe9da", stile: "intonaco", drop: "marmo lavorato", fondo: 1 });
  blocco(177, "finestra accesa", { dur: 0.25, c1: "#ffd890", c2: "#3a2a1a", stile: "finestra", drop: "vetro", luce: 0.55, lrgb: "255,210,130", opaco: false, fondo: 1 });
  /* LA GRAVITÀ: cenere, neve di latte, ghiaia e fieno cadono se sotto
     non c'è niente (terra.js) */
  [1, 58, 142].forEach(function (k) { D[k].cade = 1; });
  /* questi non sono quadretti: fanno parte di un albero disegnato intero */
  [152, 153, 159, 160, 161, 162].forEach(function (k) { D[k].intero = 1; });
  B.N = D.length;
  /* quale insegna per una figura (citta.js) */
  B.insegna = function (figura) {
    for (var k = 0; k < FIG.length; k++) if (FIG[k][1] === figura) return FIG[k][0];
    return 53;
  };

  /* ---- I BORDI CHE SI MANGIANO --------------------------------
     I materiali della terra non finiscono con una riga dritta: dove
     due si toccano, quello che sta "sopra" (la cenere sulla terra,
     la terra sulla pietra) sbava nell'altro con un orlo frastagliato,
     e dove toccano l'aria l'orlo sporge un poco, con l'inchiostro che
     ne segue il profilo. Le cose costruite (marmo lavorato, mattoni,
     cemento, piastrelle...) restano dritte: sono fatte da qualcuno.
     orlo = chi copre chi: il numero più alto sbava sul più basso */
  var ORLO = { 58: 8, 1: 7, 2: 6, 41: 6, 57: 6, 3: 5, 4: 4, 18: 4, 140: 4, 59: 3, 145: 3, 5: 2, 15: 2, 16: 2, 40: 2, 17: 1, 6: 1 };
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

  /* LE FIGURE AL NEON delle insegne di città: un tracciato solo, che
     cuoci() ripassa tre volte (l'alone, il tubo, l'anima bianca) */
  function figuraNeon(c, f, X, Y, R) {
    switch (f) {
      case "maschera":
        c.moveTo(X - R, Y - R * 0.6); c.quadraticCurveTo(X, Y - R * 0.9, X + R, Y - R * 0.6);
        c.quadraticCurveTo(X + R * 0.9, Y + R, X, Y + R); c.quadraticCurveTo(X - R * 0.9, Y + R, X - R, Y - R * 0.6);
        c.moveTo(X - R * 0.62, Y - R * 0.15); c.lineTo(X - R * 0.18, Y - R * 0.15);
        c.moveTo(X + R * 0.18, Y - R * 0.15); c.lineTo(X + R * 0.62, Y - R * 0.15);
        c.moveTo(X - R * 0.4, Y + R * 0.5); c.quadraticCurveTo(X, Y + R * 0.2, X + R * 0.4, Y + R * 0.5);
        break;
      case "croce":
        c.rect(X - R * 0.3, Y - R, R * 0.6, R * 2); c.rect(X - R, Y - R * 0.3, R * 2, R * 0.6);
        break;
      case "campanella":
        c.moveTo(X - R * 0.8, Y + R * 0.6); c.quadraticCurveTo(X - R * 0.7, Y - R, X, Y - R);
        c.quadraticCurveTo(X + R * 0.7, Y - R, X + R * 0.8, Y + R * 0.6); c.closePath();
        c.moveTo(X + R * 0.18, Y + R * 0.85); c.arc(X, Y + R * 0.85, R * 0.18, 0, 6.3);
        break;
      case "culla":
        c.arc(X, Y, R * 0.85, 0.1, Math.PI - 0.1); c.closePath();
        c.moveTo(X - R * 0.85, Y); c.quadraticCurveTo(X - R * 0.6, Y - R * 1.1, X + R * 0.1, Y - R * 0.9);
        c.moveTo(X - R * 0.7, Y + R); c.quadraticCurveTo(X, Y + R * 1.2, X + R * 0.7, Y + R);
        break;
      case "pellicola":
        c.rect(X - R * 0.7, Y - R, R * 1.4, R * 2);
        for (var p = -2; p <= 1; p++) { c.rect(X - R * 0.55, Y + p * R * 0.45 + R * 0.08, R * 0.18, R * 0.2); c.rect(X + R * 0.37, Y + p * R * 0.45 + R * 0.08, R * 0.18, R * 0.2); }
        c.moveTo(X - R * 0.25, Y); c.lineTo(X + R * 0.25, Y);
        break;
      case "libro":
        c.moveTo(X, Y - R * 0.6); c.quadraticCurveTo(X - R * 0.5, Y - R * 0.9, X - R, Y - R * 0.6); c.lineTo(X - R, Y + R * 0.7);
        c.quadraticCurveTo(X - R * 0.5, Y + R * 0.4, X, Y + R * 0.7); c.lineTo(X, Y - R * 0.6);
        c.quadraticCurveTo(X + R * 0.5, Y - R * 0.9, X + R, Y - R * 0.6); c.lineTo(X + R, Y + R * 0.7);
        c.quadraticCurveTo(X + R * 0.5, Y + R * 0.4, X, Y + R * 0.7);
        break;
      case "goccia":
        c.moveTo(X, Y - R); c.quadraticCurveTo(X + R * 0.9, Y + R * 0.2, X, Y + R);
        c.quadraticCurveTo(X - R * 0.9, Y + R * 0.2, X, Y - R);
        break;
      case "candela":
        c.rect(X - R * 0.3, Y - R * 0.2, R * 0.6, R * 1.2);
        c.moveTo(X, Y - R * 0.35); c.quadraticCurveTo(X + R * 0.35, Y - R * 0.7, X, Y - R * 1.05);
        c.quadraticCurveTo(X - R * 0.35, Y - R * 0.7, X, Y - R * 0.35);
        break;
      case "colonna":
        c.rect(X - R * 0.8, Y - R, R * 1.6, R * 0.25); c.rect(X - R * 0.45, Y - R * 0.75, R * 0.9, R * 1.5); c.rect(X - R * 0.8, Y + R * 0.75, R * 1.6, R * 0.25);
        break;
      case "forbici":
        c.moveTo(X - R * 0.9, Y - R * 0.9); c.lineTo(X + R * 0.4, Y + R * 0.3);
        c.moveTo(X + R * 0.9, Y - R * 0.9); c.lineTo(X - R * 0.4, Y + R * 0.3);
        c.moveTo(X - R * 0.2, Y + R * 0.65); c.arc(X - R * 0.5, Y + R * 0.65, R * 0.3, 0, 6.3);
        c.moveTo(X + R * 0.8, Y + R * 0.65); c.arc(X + R * 0.5, Y + R * 0.65, R * 0.3, 0, 6.3);
        break;
      case "pane":
        c.ellipse(X, Y, R, R * 0.55, 0, 0, 6.3);
        for (var k = -1; k <= 1; k++) { c.moveTo(X + k * R * 0.45 - R * 0.15, Y - R * 0.25); c.lineTo(X + k * R * 0.45 + R * 0.15, Y + R * 0.25); }
        break;
      case "pesce":
        c.moveTo(X + R * 0.6, Y); c.quadraticCurveTo(X, Y - R * 0.75, X - R * 0.6, Y);
        c.quadraticCurveTo(X, Y + R * 0.75, X + R * 0.6, Y);
        c.moveTo(X + R * 0.6, Y); c.lineTo(X + R, Y - R * 0.45); c.lineTo(X + R, Y + R * 0.45); c.closePath();
        c.moveTo(X - R * 0.25, Y - R * 0.1); c.arc(X - R * 0.3, Y - R * 0.1, R * 0.06, 0, 6.3);
        break;
      case "tazza":
        c.moveTo(X - R * 0.7, Y - R * 0.3); c.lineTo(X - R * 0.55, Y + R * 0.7); c.lineTo(X + R * 0.4, Y + R * 0.7); c.lineTo(X + R * 0.55, Y - R * 0.3); c.closePath();
        c.moveTo(X + R * 0.5, Y - R * 0.05); c.quadraticCurveTo(X + R * 1.05, Y, X + R * 0.47, Y + R * 0.4);
        c.moveTo(X - R * 0.25, Y - R * 0.55); c.quadraticCurveTo(X - R * 0.05, Y - R * 0.8, X - R * 0.25, Y - R * 1.05);
        c.moveTo(X + R * 0.15, Y - R * 0.55); c.quadraticCurveTo(X + R * 0.35, Y - R * 0.8, X + R * 0.15, Y - R * 1.05);
        break;
      case "bottiglia":
        c.moveTo(X - R * 0.15, Y - R); c.lineTo(X + R * 0.15, Y - R); c.lineTo(X + R * 0.15, Y - R * 0.5);
        c.quadraticCurveTo(X + R * 0.5, Y - R * 0.35, X + R * 0.5, Y); c.lineTo(X + R * 0.5, Y + R); c.lineTo(X - R * 0.5, Y + R);
        c.lineTo(X - R * 0.5, Y); c.quadraticCurveTo(X - R * 0.5, Y - R * 0.35, X - R * 0.15, Y - R * 0.5); c.closePath();
        c.moveTo(X - R * 0.5, Y + R * 0.2); c.lineTo(X + R * 0.5, Y + R * 0.2);
        break;
      case "pettine":
        c.rect(X - R, Y - R * 0.5, R * 2, R * 0.35);
        for (var q = 0; q < 7; q++) { var xq = X - R * 0.85 + q * R * 0.28; c.moveTo(xq, Y - R * 0.15); c.lineTo(xq, Y + R * 0.75); }
        break;
      case "fiore":
        for (var a = 0; a < 5; a++) { var an = a / 5 * 6.283; c.moveTo(X + Math.cos(an) * R * 0.45 + R * 0.3, Y - R * 0.25 + Math.sin(an) * R * 0.45); c.arc(X + Math.cos(an) * R * 0.45, Y - R * 0.25 + Math.sin(an) * R * 0.45, R * 0.3, 0, 6.3); }
        c.moveTo(X, Y + R * 0.2); c.lineTo(X, Y + R); c.moveTo(X, Y + R * 0.6); c.quadraticCurveTo(X + R * 0.4, Y + R * 0.3, X + R * 0.6, Y + R * 0.5);
        break;
      case "chiave":
        c.moveTo(X - R * 0.2, Y - R * 0.5); c.arc(X - R * 0.55, Y - R * 0.5, R * 0.35, 0, 6.3);
        c.moveTo(X - R * 0.2, Y - R * 0.5); c.lineTo(X + R, Y - R * 0.5);
        c.moveTo(X + R * 0.7, Y - R * 0.5); c.lineTo(X + R * 0.7, Y - R * 0.1); c.moveTo(X + R * 0.45, Y - R * 0.5); c.lineTo(X + R * 0.45, Y - R * 0.2);
        break;
      case "nota":
        c.moveTo(X - R * 0.2, Y + R * 0.65); c.arc(X - R * 0.45, Y + R * 0.65, R * 0.25, 0, 6.3);
        c.moveTo(X - R * 0.2, Y + R * 0.65); c.lineTo(X - R * 0.2, Y - R * 0.8); c.lineTo(X + R * 0.7, Y - R * 0.5); c.lineTo(X + R * 0.7, Y + R * 0.4);
        c.moveTo(X + R * 0.95, Y + R * 0.4); c.arc(X + R * 0.45, Y + R * 0.4, R * 0.25, 0, 6.3);
        break;
    }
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
        } else if (d.fig === 2) {
          c.ellipse(X0, Y0, R0, R0 * 0.52, 0, 0, 6.3);
          c.moveTo(X0 + R0 * 0.24, Y0); c.arc(X0, Y0, R0 * 0.24, 0, 6.3);
        } else figuraNeon(c, d.figura, X0, Y0, R0);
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
    } else if (st === "letto") {
      /* il letto: la testiera a sinistra, il cuscino, la coperta scura */
      var LE = "#2e2016";
      c.fillStyle = LE;
      if (d.parte === 0) { c.fillRect(2, SP * 0.2, 5, SP * 0.8); c.fillRect(2, SP * 0.18, 9, 3); }
      else { c.fillRect(SP - 7, SP * 0.42, 5, SP * 0.58); }
      c.fillRect(d.parte === 0 ? 7 : 0, SP * 0.76, d.parte === 0 ? SP - 7 : SP - 7, 4);
      c.fillRect(d.parte === 0 ? 9 : SP - 14, SP * 0.8, 3, SP * 0.2);
      c.fillStyle = "#d8d0bd"; c.fillRect(d.parte === 0 ? 7 : 0, SP * 0.56, d.parte === 0 ? SP - 7 : SP - 7, SP * 0.2);
      if (d.parte === 0) {
        c.fillStyle = "#efe8d6"; c.beginPath(); c.ellipse(15, SP * 0.53, 8, 4, 0, 0, 6.3); c.fill();
        c.fillStyle = "#4a1614"; c.fillRect(22, SP * 0.54, SP - 22, SP * 0.22);
      } else {
        c.fillStyle = "#4a1614"; c.fillRect(0, SP * 0.54, SP - 9, SP * 0.22);
        c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(SP - 12, SP * 0.54, 3, SP * 0.28);
      }
      c.fillStyle = "rgba(255,240,220,0.08)"; c.fillRect(0, SP * 0.54, SP, 2);
    } else if (st === "armadio") {
      /* l'armadio: due ante e le maniglie; ci si nasconde (più avanti) */
      c.fillStyle = "#2c1e14"; c.fillRect(3, d.parte ? 5 : 0, SP - 6, d.parte ? SP - 5 : SP - 3);
      c.fillStyle = "#3e2b1c"; c.fillRect(6, d.parte ? 8 : 0, SP / 2 - 7, d.parte ? SP - 8 : SP - 6); c.fillRect(SP / 2 + 1, d.parte ? 8 : 0, SP / 2 - 7, d.parte ? SP - 8 : SP - 6);
      c.fillStyle = "#170f0a"; c.fillRect(SP / 2 - 1, d.parte ? 8 : 0, 2, d.parte ? SP - 8 : SP - 6);
      if (d.parte) { c.fillStyle = "#1c130c"; c.fillRect(1, 2, SP - 2, 5); }
      else { c.fillStyle = "#c9a560"; c.fillRect(SP / 2 - 5, 6, 2, 4); c.fillRect(SP / 2 + 3, 6, 2, 4); c.fillStyle = "#170f0a"; c.fillRect(5, SP - 3, 4, 3); c.fillRect(SP - 9, SP - 3, 4, 3); }
    } else if (st === "tavolo") {
      c.fillStyle = "#3a2818"; c.fillRect(1, SP * 0.5, SP - 2, 4);
      c.fillStyle = "#2a1c12"; c.fillRect(4, SP * 0.5 + 4, 3, SP * 0.5 - 4); c.fillRect(SP - 7, SP * 0.5 + 4, 3, SP * 0.5 - 4);
      c.fillStyle = "rgba(220,210,190,0.55)"; c.fillRect(2, SP * 0.5 - 1, SP - 4, 2);
      if (v === 0) { c.fillStyle = "#e8e0c8"; c.fillRect(SP * 0.45, SP * 0.36, 3, 7); c.fillStyle = "#ffcf70"; c.fillRect(SP * 0.45, SP * 0.31, 3, 3); }
      else if (v === 1) { c.fillStyle = "#d8d2c4"; c.beginPath(); c.ellipse(SP * 0.4, SP * 0.48, 7, 2, 0, 0, 6.3); c.fill(); }
      else if (v === 2) { c.fillStyle = "#2a3a2a"; c.fillRect(SP * 0.6, SP * 0.3, 4, 11); c.fillRect(SP * 0.6 + 1, SP * 0.24, 2, 3); }
    } else if (st === "sedia") {
      c.fillStyle = "#2e2016";
      c.fillRect(SP * 0.3, SP * 0.62, SP * 0.42, 3);
      c.fillRect(SP * 0.3, SP * 0.22, 3, SP * 0.78); c.fillRect(SP * 0.72 - 3, SP * 0.62, 3, SP * 0.38);
      c.fillRect(SP * 0.3, SP * 0.3, SP * 0.18, 2); c.fillRect(SP * 0.3, SP * 0.42, SP * 0.18, 2);
    } else if (st === "lampadario") {
      c.fillStyle = "#151313"; c.fillRect(SP / 2 - 1, 0, 2, SP * 0.32);
      c.fillStyle = "#3a2a22"; c.beginPath(); c.moveTo(SP * 0.3, SP * 0.5); c.lineTo(SP * 0.4, SP * 0.3); c.lineTo(SP * 0.6, SP * 0.3); c.lineTo(SP * 0.7, SP * 0.5); c.fill();
      c.fillStyle = "#e8dcc0"; c.beginPath(); c.arc(SP / 2, SP * 0.53, 3, 0, 6.3); c.fill();
    } else if (st === "quadro") {
      /* i quadri di casa: il coniglio, l'occhio, qualcuno senza faccia, il mare */
      c.fillStyle = "#2a1c10"; c.fillRect(6, 5, SP - 12, SP - 14);
      c.fillStyle = "#8a6a3a"; c.fillRect(7, 6, SP - 14, 2);
      var qc = ["#2a2a30", "#3a2c24", "#30282a", "#1c242a"][v];
      c.fillStyle = qc; c.fillRect(9, 8, SP - 18, SP - 18);
      c.fillStyle = "#d8d0bc";
      if (v === 0) { c.beginPath(); c.ellipse(SP / 2, SP * 0.55, 5, 6, 0, 0, 6.3); c.fill(); c.fillRect(SP / 2 - 3, SP * 0.25, 2, 8); c.fillRect(SP / 2 + 1, SP * 0.25, 2, 8); }
      else if (v === 1) { c.beginPath(); c.ellipse(SP / 2, SP * 0.42, 9, 5, 0, 0, 6.3); c.fill(); c.fillStyle = "#5a7a4a"; c.beginPath(); c.arc(SP / 2, SP * 0.42, 3, 0, 6.3); c.fill(); c.fillStyle = "#050404"; c.fillRect(SP / 2 - 1, SP * 0.42 - 1, 2, 2); }
      else if (v === 2) { c.fillStyle = "#c8bca4"; c.beginPath(); c.ellipse(SP / 2, SP * 0.38, 5, 6.5, 0, 0, 6.3); c.fill(); c.fillStyle = "#14100e"; c.fillRect(SP / 2 - 7, SP * 0.5, 14, 9); }
      else { c.fillStyle = "#0a0c10"; c.fillRect(9, SP * 0.45, SP - 18, SP * 0.2); c.fillStyle = "#c4211c"; c.fillRect(SP / 2 - 3, SP * 0.4, 6, 3); }
    } else if (st === "tenda") {
      c.fillStyle = "#151313"; c.fillRect(0, 1, SP, 2);
      for (var tn = 0; tn < 4; tn++) { c.fillStyle = tn % 2 ? "#4a1012" : "#6a1a1a"; c.fillRect(tn * 5, 3, 5, SP - 3); }
      c.fillStyle = "rgba(0,0,0,0.35)"; c.fillRect(19, 3, 2, SP - 3);
    } else if (st === "libreria") {
      c.fillStyle = "#24180f"; c.fillRect(2, 0, SP - 4, SP);
      var LIB = ["#5a1a18", "#2a3a4a", "#4a4a2a", "#3a2a3a", "#6a5a3a", "#1e2a22", "#c8bca4"];
      for (var sh = 0; sh < 3; sh++) {
        var yb = 3 + sh * 12, xb = 4;
        while (xb < SP - 6) { var bw2 = 2 + Math.floor(r() * 3), bh2 = 6 + Math.floor(r() * 4); c.fillStyle = LIB[Math.floor(r() * LIB.length)]; c.fillRect(xb, yb + 10 - bh2, bw2, bh2); xb += bw2 + (r() < 0.15 ? 2 : 0.6); }
        c.fillStyle = "#3a2818"; c.fillRect(2, yb + 10, SP - 4, 2);
      }
    } else if (st === "fornello") {
      c.fillStyle = "#1e1c1c"; c.fillRect(4, SP * 0.45, SP - 8, SP * 0.55);
      c.fillStyle = "#2e2c2a"; c.fillRect(3, SP * 0.42, SP - 6, 4);
      c.fillStyle = "#0a0808"; c.fillRect(10, SP * 0.62, SP - 20, 8);
      c.fillStyle = "rgba(255,90,40,0.45)"; c.fillRect(12, SP * 0.66, SP - 24, 3);
      c.fillStyle = "#4a4a4c"; c.fillRect(SP * 0.25, SP * 0.26, SP * 0.4, SP * 0.16); c.fillRect(SP * 0.22, SP * 0.24, SP * 0.46, 3);
    } else if (st === "vasca") {
      c.fillStyle = "#d8d2c2"; c.beginPath(); c.moveTo(2, SP * 0.48); c.lineTo(SP - 2, SP * 0.48); c.quadraticCurveTo(SP - 4, SP * 0.86, SP * 0.7, SP * 0.86); c.lineTo(SP * 0.3, SP * 0.86); c.quadraticCurveTo(4, SP * 0.86, 2, SP * 0.48); c.fill();
      c.fillStyle = "#8a8474"; c.fillRect(2, SP * 0.48, SP - 4, 2);
      c.fillStyle = "#b8a060"; c.fillRect(SP * 0.22, SP * 0.86, 3, SP * 0.14); c.fillRect(SP * 0.72, SP * 0.86, 3, SP * 0.14);
    } else if (st === "tappezzeria") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      c.fillStyle = d.c2; for (var ts = 0; ts < SP; ts += 10) c.fillRect(ts + 7, 0, 3, SP);
      c.fillStyle = u.rgba("#d8c8a0", 0.18);
      for (var tf = 0; tf < 4; tf++) { var fx = 2 + tf * 10, fy = (tf % 2) * 20 + 8; c.beginPath(); c.moveTo(fx + 2, fy - 3); c.lineTo(fx + 5, fy); c.lineTo(fx + 2, fy + 3); c.lineTo(fx - 1, fy); c.fill(); }
      if (r() < 0.4) { c.fillStyle = "rgba(20,14,10,0.3)"; c.fillRect(r() * SP, 0, 3 + r() * 6, SP * (0.3 + r() * 0.7)); }
    } else if (st === "sipario") {
      for (var sp2 = 0; sp2 < 5; sp2++) {
        var sg = c.createLinearGradient(sp2 * 8, 0, sp2 * 8 + 8, 0);
        sg.addColorStop(0, "#3a0606"); sg.addColorStop(0.5, "#8a1414"); sg.addColorStop(1, "#3a0606");
        c.fillStyle = sg; c.fillRect(sp2 * 8, 0, 8, SP);
      }
      if (v === 0) { c.fillStyle = "#b8903a"; c.fillRect(0, SP - 4, SP, 4); }
    } else if (st === "poltroncina") {
      c.fillStyle = "#5a1012"; c.fillRect(SP * 0.18, SP * 0.25, SP * 0.2, SP * 0.5); c.fillRect(SP * 0.18, SP * 0.55, SP * 0.62, SP * 0.18);
      c.fillStyle = "#7a1a1a"; c.fillRect(SP * 0.2, SP * 0.27, SP * 0.06, SP * 0.44);
      c.fillStyle = "#1a1212"; c.fillRect(SP * 0.22, SP * 0.73, 3, SP * 0.27); c.fillRect(SP * 0.72, SP * 0.73, 3, SP * 0.27); c.fillRect(SP * 0.7, SP * 0.45, 4, SP * 0.12);
    } else if (st === "schermo") {
      var sc = c.createLinearGradient(0, 0, 0, SP);
      sc.addColorStop(0, "#c8d4e8"); sc.addColorStop(1, "#8a9ab4");
      c.fillStyle = sc; c.fillRect(0, 0, SP, SP);
      c.fillStyle = "rgba(20,24,40,0.18)"; for (var sl = 0; sl < SP; sl += 4) c.fillRect(0, sl, SP, 1);
      if (v === 1) { c.fillStyle = "rgba(10,10,20,0.55)"; c.beginPath(); c.ellipse(SP * 0.5, SP * 0.6, 6, 12, 0, 0, 6.3); c.fill(); }
    } else if (st === "lettino") {
      c.fillStyle = "#c8c4ba"; c.fillRect(2, SP * 0.3, 2, SP * 0.7); c.fillRect(SP - 4, SP * 0.5, 2, SP * 0.5); c.fillRect(2, SP * 0.3, 7, 2);
      c.fillStyle = "#efebe0"; c.fillRect(3, SP * 0.58, SP - 6, SP * 0.14);
      c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(10, SP * 0.56, 5, 3, 0, 0, 6.3); c.fill();
      c.fillStyle = "#8a8678"; c.fillRect(3, SP * 0.72, SP - 6, 2);
    } else if (st === "lastra") {
      c.fillStyle = "#8a8478"; c.fillRect(SP * 0.4, SP * 0.64, SP * 0.2, SP * 0.36);
      c.fillStyle = "#c9c1b1"; c.fillRect(1, SP * 0.56, SP - 2, 5);
      c.fillStyle = "#e9e5da"; c.beginPath(); c.moveTo(2, SP * 0.56); c.quadraticCurveTo(SP * 0.2, SP * 0.36, SP * 0.45, SP * 0.46); c.quadraticCurveTo(SP * 0.7, SP * 0.4, SP - 3, SP * 0.5); c.lineTo(SP - 3, SP * 0.56); c.fill();
      if (v < 2) { c.fillStyle = "#cfc4b0"; c.fillRect(SP - 5, SP * 0.48, 4, 4); c.fillStyle = "#e8dcc0"; c.fillRect(SP - 3, SP * 0.58, 3, 6); c.strokeStyle = "#5a4a3a"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(SP - 2, SP * 0.53); c.lineTo(SP - 1, SP * 0.58); c.stroke(); }
    } else if (st === "banco") {
      c.fillStyle = "#3a2a1a"; c.beginPath(); c.moveTo(SP * 0.35, SP * 0.42); c.lineTo(SP - 3, SP * 0.48); c.lineTo(SP - 3, SP * 0.53); c.lineTo(SP * 0.35, SP * 0.5); c.fill();
      c.fillStyle = "#2a1c12"; c.fillRect(SP * 0.4, SP * 0.5, 3, SP * 0.5); c.fillRect(SP - 7, SP * 0.53, 3, SP * 0.47);
      c.fillRect(3, SP * 0.66, SP * 0.3, 3); c.fillRect(4, SP * 0.69, 2, SP * 0.31); c.fillRect(SP * 0.3, SP * 0.69, 2, SP * 0.31);
      c.fillStyle = "#1a1612"; c.fillRect(SP * 0.6, SP * 0.4, 3, 3);
    } else if (st === "lavagna") {
      c.fillStyle = "#3a2818"; c.fillRect(1, 3, SP - 2, SP - 8);
      c.fillStyle = "#141a16"; c.fillRect(3, 5, SP - 6, SP - 12);
      c.strokeStyle = "rgba(230,226,210,0.6)"; c.lineWidth = 1;
      c.beginPath();
      if (v === 0) { c.ellipse(SP / 2, SP * 0.42, 8, 4, 0, 0, 6.3); c.moveTo(SP / 2 + 2, SP * 0.42); c.arc(SP / 2, SP * 0.42, 2, 0, 6.3); }
      else if (v === 1) { c.arc(SP * 0.4, SP * 0.5, 5, 0, 6.3); c.moveTo(SP * 0.36, SP * 0.4); c.lineTo(SP * 0.34, SP * 0.22); c.moveTo(SP * 0.44, SP * 0.4); c.lineTo(SP * 0.46, SP * 0.22); }
      else { for (var lw = 0; lw < 3; lw++) { c.moveTo(7, 11 + lw * 6); c.lineTo(10 + r() * 20, 11 + lw * 6); } }
      c.stroke();
      c.fillStyle = "#e8e2d0"; c.fillRect(SP * 0.7, SP - 6, 5, 2);
    } else if (st === "busto") {
      c.fillStyle = "#cfc6b4"; c.beginPath(); c.moveTo(SP * 0.22, SP); c.quadraticCurveTo(SP * 0.25, SP * 0.62, SP / 2, SP * 0.6); c.quadraticCurveTo(SP * 0.75, SP * 0.62, SP * 0.78, SP); c.fill();
      c.beginPath(); c.ellipse(SP / 2, SP * 0.38, 7, 9, 0, 0, 6.3); c.fill();
      c.fillStyle = "rgba(60,50,40,0.45)"; c.fillRect(SP / 2 - 4, SP * 0.35, 2.5, 2); c.fillRect(SP / 2 + 1.5, SP * 0.35, 2.5, 2);
      if (v === 1) crepa(c, r, "rgba(40,34,28,0.5)", 1);
      if (v === 2) { c.fillStyle = "rgba(140,20,20,0.6)"; c.fillRect(SP / 2 - 3, SP * 0.37, 1, 5); }
    } else if (st === "botola") {
      c.fillStyle = "#3a2a1c"; c.fillRect(0, 0, SP, SP);
      c.fillStyle = "#5e4430"; c.fillRect(2, 2, SP - 4, SP - 4);
      c.fillStyle = "rgba(8,6,6,0.55)"; for (var bo = 1; bo < 4; bo++) c.fillRect(2, 2 + bo * (SP - 4) / 4, SP - 4, 1.5);
      c.strokeStyle = "#8a8478"; c.lineWidth = 2; c.beginPath(); c.arc(SP / 2, SP * 0.5, 4, 0, 6.3); c.stroke();
      c.fillStyle = "#1a1210"; c.fillRect(0, 0, SP, 2); c.fillRect(0, SP - 2, SP, 2);
    } else if (st === "piedistallo") {
      c.fillStyle = "#b9b1a1"; c.fillRect(SP * 0.22, 0, SP * 0.56, SP);
      c.fillStyle = "#ddd6c6"; c.fillRect(SP * 0.16, 0, SP * 0.68, 4); c.fillRect(SP * 0.16, SP - 4, SP * 0.68, 4);
      c.fillStyle = "rgba(8,6,6,0.5)"; c.fillRect(SP * 0.22, 4, 1.5, SP - 8); c.fillRect(SP * 0.78 - 1.5, 4, 1.5, SP - 8);
    } else if (st === "tendone") {
      for (var tt = 0; tt < 4; tt++) { c.fillStyle = tt % 2 ? "#e8dcc0" : "#9a1a18"; c.fillRect(tt * 10, 0, 10, SP * 0.42); }
      for (var sc2 = 0; sc2 < 4; sc2++) { c.fillStyle = sc2 % 2 ? "#e8dcc0" : "#9a1a18"; c.beginPath(); c.arc(sc2 * 10 + 5, SP * 0.42, 5, 0, Math.PI); c.fill(); }
      c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(0, 0, SP, 2);
    } else if (st === "bancone") {
      c.fillStyle = "#3a2818"; c.fillRect(0, SP * 0.5, SP, SP * 0.5);
      c.fillStyle = "#4e3622"; c.fillRect(0, SP * 0.46, SP, 4);
      c.fillStyle = "#24180f"; c.fillRect(0, SP * 0.75, SP, 2);
      var MER = [["#c89a50", "#a87a38"], ["#8aa0a8", "#5a7078"], ["#2a3a2a", "#e8e0c8"], ["#6a2a4a", "#3a4a6a"]][v];
      for (var mm = 0; mm < 3; mm++) { c.fillStyle = MER[mm % 2]; if (v === 2) c.fillRect(6 + mm * 11, SP * 0.26, 4, 9); else { c.beginPath(); c.ellipse(9 + mm * 11, SP * 0.4, 5, 3.5, 0, 0, 6.3); c.fill(); } }
    } else if (st === "ascensore") {
      /* le porte d'ottone, chiuse, e la lucina del piano */
      c.fillStyle = "#151313"; c.fillRect(1, 0, SP - 2, SP);
      var og = c.createLinearGradient(3, 0, SP - 3, 0);
      og.addColorStop(0, "#6a5428"); og.addColorStop(0.45, "#b8963e"); og.addColorStop(0.55, "#8a6e2e"); og.addColorStop(1, "#5a4622");
      c.fillStyle = og; c.fillRect(4, 2, SP - 8, SP - 2);
      c.fillStyle = "#151313"; c.fillRect(SP / 2 - 0.8, 2, 1.6, SP - 2);
      c.strokeStyle = "rgba(30,22,10,0.6)"; c.lineWidth = 1; c.strokeRect(7, 6, SP / 2 - 10, SP - 12); c.strokeRect(SP / 2 + 3, 6, SP / 2 - 10, SP - 12);
      c.fillStyle = "#ff6a3a"; c.fillRect(SP / 2 - 2, 3, 4, 2);
    } else if (st === "cucito") {
      c.fillStyle = "#3a2818"; c.fillRect(1, SP * 0.62, SP - 2, 4);
      c.fillStyle = "#2a1c12"; c.fillRect(4, SP * 0.62, 3, SP * 0.38); c.fillRect(SP - 7, SP * 0.62, 3, SP * 0.38);
      c.fillStyle = "#121012"; c.fillRect(SP * 0.2, SP * 0.5, SP * 0.6, SP * 0.12); c.fillRect(SP * 0.2, SP * 0.26, SP * 0.14, SP * 0.26); c.fillRect(SP * 0.2, SP * 0.26, SP * 0.55, SP * 0.1);
      c.fillStyle = "#c9a560"; c.fillRect(SP * 0.36, SP * 0.29, SP * 0.3, 1.5); c.fillRect(SP * 0.7, SP * 0.36, 2, SP * 0.14);
      c.fillStyle = "#a83030"; c.fillRect(SP * 0.4, SP * 0.18, 4, 6);
    } else if (st === "panni") {
      c.strokeStyle = "#0d0d10"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(SP / 2, 9, SP, 6); c.stroke();
      var PA = ["#c8bca4", "#6a2a2a", "#3a4a5a", "#e8e2d4", "#4a4a2a"];
      var xp = 2 + r() * 4;
      while (xp < SP - 6) {
        var pw = 6 + Math.floor(r() * 8), ph = 8 + Math.floor(r() * 12);
        c.fillStyle = PA[Math.floor(r() * PA.length)];
        if (r() < 0.4) { c.fillRect(xp, 7, pw, ph); c.fillRect(xp - 2, 7, pw + 4, 4); }
        else c.fillRect(xp, 7, pw, ph);
        c.fillStyle = "#151313"; c.fillRect(xp + 1, 5, 1.5, 3); c.fillRect(xp + pw - 2, 5, 1.5, 3);
        xp += pw + 3 + r() * 5;
      }
    } else if (st === "antenna") {
      c.fillStyle = "#1a1a1e"; c.fillRect(SP / 2 - 1, SP * 0.2, 2, SP * 0.8);
      for (var an2 = 0; an2 < 3; an2++) c.fillRect(SP * (0.25 + an2 * 0.05), SP * (0.2 + an2 * 0.14), SP * (0.5 - an2 * 0.1), 2);
    } else if (st === "comignolo") {
      c.fillStyle = d.c1; c.fillRect(SP * 0.18, 0, SP * 0.64, SP);
      c.fillStyle = d.c2; for (var cm = 0; cm < SP; cm += 8) c.fillRect(SP * 0.18, cm, SP * 0.64, 1.5);
      c.fillStyle = "#1a1412"; c.fillRect(SP * 0.12, 0, SP * 0.76, 5);
      c.fillStyle = "rgba(8,6,6,0.88)"; c.fillRect(SP * 0.18, 0, 1.6, SP); c.fillRect(SP * 0.82 - 1.6, 0, 1.6, SP);
    } else if (st === "barca") {
      c.fillStyle = "#24180f";
      c.beginPath();
      if (d.parte === 0) { c.moveTo(2, SP * 0.42); c.lineTo(SP, SP * 0.42); c.lineTo(SP, SP * 0.85); c.lineTo(8, SP * 0.85); c.closePath(); }
      else { c.moveTo(0, SP * 0.42); c.lineTo(SP - 2, SP * 0.3); c.lineTo(SP * 0.7, SP * 0.85); c.lineTo(0, SP * 0.85); c.closePath(); }
      c.fill();
      c.fillStyle = "#8a1a18"; c.fillRect(d.parte ? 0 : 4, SP * 0.5, d.parte ? SP * 0.82 : SP - 4, 3);
      c.fillStyle = "#3a2818"; c.fillRect(d.parte ? 0 : 3, SP * 0.42, d.parte ? SP * 0.9 : SP - 3, 2);
    } else if (st === "bitta") {
      c.fillStyle = "#1a1a1c"; c.fillRect(SP * 0.32, SP * 0.5, SP * 0.36, SP * 0.5);
      c.fillRect(SP * 0.24, SP * 0.46, SP * 0.52, 5);
      c.fillStyle = "#4a3a2a"; c.fillRect(SP * 0.3, SP * 0.62, SP * 0.4, 3);
    } else if (st === "lanterna") {
      c.fillStyle = "#151313"; c.fillRect(SP / 2 - 1, SP * 0.7, 2, SP * 0.3);
      c.beginPath(); c.moveTo(SP * 0.3, SP * 0.3); c.lineTo(SP * 0.7, SP * 0.3); c.lineTo(SP / 2, SP * 0.14); c.fill();
      c.fillStyle = "#2a2622"; c.fillRect(SP * 0.33, SP * 0.3, SP * 0.34, SP * 0.4);
      c.fillStyle = "rgba(220,200,150,0.35)"; c.fillRect(SP * 0.37, SP * 0.34, SP * 0.26, SP * 0.32);
      c.fillStyle = "#151313"; c.fillRect(SP * 0.3, SP * 0.68, SP * 0.4, 3);
    } else cuociRegione(c, d, v, r, st);
    c.restore();
  }

  /* ---- i blocchi delle regioni del mondo grande ---------------- */
  /* LA NATURA E I BANCHI (id 152-167). Ritorna true se ha disegnato */
  /* ---- i materiali delle tre città nuove ---- */
  function cuociCitte(c, d, v, r, st) {
    var i, y;
    switch (st) {
      case "carta": {
        /* un foglio a righe: il margine rosso, qualche parola */
        c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
        c.fillStyle = "rgba(255,255,255,0.18)"; c.fillRect(0, 0, SP, 3);
        c.fillStyle = "rgba(90,120,170,0.35)";
        for (y = 7; y < SP; y += 8) c.fillRect(0, y, SP, 1);
        if (v % 2 === 0) { c.fillStyle = "rgba(190,60,60,0.45)"; c.fillRect(8, 0, 1.2, SP); }
        c.strokeStyle = "rgba(30,24,40,0.55)"; c.lineWidth = 1;
        for (y = 6; y < SP; y += 8) {
          if (r() < 0.45) continue;
          var x = 11 + r() * 6, fine = x + 6 + r() * 20;
          c.beginPath(); c.moveTo(x, y);
          while (x < fine) { x += 2 + r() * 2; c.lineTo(x, y - 1 - r() * 3); x += 1 + r(); c.lineTo(x, y); }
          c.stroke();
        }
        c.fillStyle = "rgba(120,100,70,0.25)"; c.fillRect(SP - 2, 0, 2, SP); c.fillRect(0, SP - 2, SP, 2);
        return true;
      }
      case "scritta": {
        /* la carta da parati di Biblos: scritta fitta fitta, in ogni verso */
        c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
        c.strokeStyle = u.rgba(d.c2, 0.6); c.lineWidth = 0.9;
        for (y = 4; y < SP; y += 5) {
          var xx = 1 + r() * 3;
          c.beginPath(); c.moveTo(xx, y);
          while (xx < SP - 2) { xx += 1.5 + r() * 2; c.lineTo(xx, y - r() * 2.5); if (r() < 0.12) { xx += 3; c.moveTo(xx, y); } }
          c.stroke();
        }
        if (r() < 0.5) { c.fillStyle = "rgba(20,14,30,0.5)"; c.beginPath(); c.arc(r() * SP, r() * SP, 2 + r() * 3, 0, 6.3); c.fill(); }
        return true;
      }
      case "copertina": {
        /* il dorso di un libro: pelle, le nervature, il titolo in oro */
        c.fillStyle = v % 2 ? d.c1 : u.mix(d.c1, "#1a2a4a", 0.5); c.fillRect(0, 0, SP, SP);
        c.fillStyle = "rgba(255,255,255,0.08)"; c.fillRect(0, 0, SP, 4);
        c.fillStyle = d.c2;
        c.fillRect(0, 6, SP, 2); c.fillRect(0, SP - 8, SP, 2);
        for (i = 0; i < 5; i++) if (r() < 0.8) c.fillRect(6 + i * 6, 15, 3, 9);
        c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(0, SP - 3, SP, 3);
        return true;
      }
      case "pixel": {
        /* quattro pixel grandi, lucidi, col bordo: come dentro uno schermo */
        var n = 2, q = SP / n;
        for (i = 0; i < n * n; i++) {
          var px = (i % n) * q, py = Math.floor(i / n) * q, k = (i + v) % 3;
          c.fillStyle = k === 0 ? d.c1 : k === 1 ? u.mix(d.c1, d.cima, 0.25) : u.mix(d.c1, d.c2, 0.25);
          c.fillRect(px, py, q, q);
          c.fillStyle = u.rgba(d.cima, 0.7); c.fillRect(px, py, q, 3); c.fillRect(px, py, 3, q);
          c.fillStyle = u.rgba(d.c2, 0.85); c.fillRect(px, py + q - 3, q, 3); c.fillRect(px + q - 3, py, 3, q);
        }
        if (v === 3) { c.fillStyle = "rgba(255,255,255,0.7)"; c.fillRect(6, 6, 4, 4); }
        return true;
      }
      case "salva": {
        /* il cristallo: un rombo che gira, la luce dentro */
        var cx = SP / 2, cy = SP / 2 - 2, w = 8 + v, h2 = 15;
        var g = c.createLinearGradient(cx - w, cy - h2, cx + w, cy + h2);
        g.addColorStop(0, "#e8fff6"); g.addColorStop(0.5, d.c1); g.addColorStop(1, d.c2);
        c.fillStyle = "#0d0b0b"; c.beginPath(); c.moveTo(cx, cy - h2 - 2); c.lineTo(cx + w + 2, cy); c.lineTo(cx, cy + h2 + 2); c.lineTo(cx - w - 2, cy); c.fill();
        c.fillStyle = g; c.beginPath(); c.moveTo(cx, cy - h2); c.lineTo(cx + w, cy); c.lineTo(cx, cy + h2); c.lineTo(cx - w, cy); c.fill();
        c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.moveTo(cx, cy - h2 + 3); c.lineTo(cx - w + 4, cy); c.lineTo(cx - 2, cy); c.fill();
        c.fillStyle = "#2a2a34"; c.fillRect(cx - 9, SP - 4, 18, 4);
        return true;
      }
      case "intonaco": {
        c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
        for (i = 0; i < 5; i++) { c.fillStyle = u.rgba(r() < 0.5 ? d.c2 : d.cima, 0.3); c.beginPath(); c.arc(r() * SP, r() * SP, 4 + r() * 8, 0, 6.3); c.fill(); }
        c.strokeStyle = "rgba(80,70,60,0.4)"; c.lineWidth = 0.8;
        if (r() < 0.6) { c.beginPath(); var sx = r() * SP; c.moveTo(sx, 0); c.lineTo(sx + (r() - 0.5) * 10, SP * 0.4); c.lineTo(sx + (r() - 0.5) * 14, SP * 0.7); c.stroke(); }
        c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(0, SP - 2, SP, 2);
        return true;
      }
      case "finestra": {
        /* una finestra sempre accesa: la croce, la tenda, la luce */
        c.fillStyle = d.c2; c.fillRect(0, 0, SP, SP);
        var gl = c.createRadialGradient(SP / 2, SP / 2, 2, SP / 2, SP / 2, SP * 0.6);
        gl.addColorStop(0, "#fff2c8"); gl.addColorStop(1, d.c1);
        c.fillStyle = gl; c.fillRect(4, 4, SP - 8, SP - 8);
        c.fillStyle = d.c2; c.fillRect(SP / 2 - 1.5, 4, 3, SP - 8); c.fillRect(4, SP / 2 - 1.5, SP - 8, 3);
        if (v % 2) { c.fillStyle = "rgba(160,60,40,0.55)"; c.fillRect(4, 4, 7, SP - 8); c.fillRect(SP - 11, 4, 7, SP - 8); }
        if (v === 2) { c.fillStyle = "rgba(30,20,14,0.75)"; c.beginPath(); c.arc(SP * 0.68, SP * 0.7, 4, 0, 6.3); c.fill(); c.fillRect(SP * 0.68 - 4, SP * 0.7, 8, 8); }
        return true;
      }
    }
    return false;
  }
  function cuociNatura(c, d, v, r, st) {
    var i, x, y, a;
    switch (st) {
      case "gengiva": {
        /* il tronco dell'albero-dente: rosa, lucido, con le venette */
        var tw = SP * 0.56, tx = (SP - tw) / 2;
        c.fillStyle = d.c1; c.fillRect(tx, 0, tw, SP);
        c.fillStyle = d.c2; c.fillRect(tx, 0, 3, SP); c.fillRect(tx + tw - 3, 0, 3, SP);
        c.fillStyle = "rgba(255,220,225,0.35)"; c.fillRect(tx + 5, 0, 3, SP);
        c.strokeStyle = "rgba(150,30,50,0.5)"; c.lineWidth = 1;
        for (i = 0; i < 2; i++) { x = tx + 6 + r() * (tw - 12); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x - 3, SP * 0.4, x + 4, SP * 0.6, x, SP); c.stroke(); }
        return true;
      }
      case "corona": {
        /* lo smalto della chioma: un molare, con la cuspide e la crepa */
        c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
        c.fillStyle = "rgba(255,255,250,0.45)"; c.fillRect(4, 3, 5, SP - 8);
        c.fillStyle = d.c2; c.fillRect(0, SP - 3, SP, 3);
        if (v === 1) { c.fillStyle = d.c2; c.beginPath(); c.ellipse(SP / 2, 6, 7, 4, 0, 0, 6.3); c.fill(); }
        if (v === 2) { c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(SP * 0.6, SP * 0.55, 5, 0, 6.3); c.fill(); c.fillStyle = "#1a120a"; c.beginPath(); c.arc(SP * 0.6, SP * 0.55, 2.4, 0, 6.3); c.fill(); }
        if (v === 3) crepa(c, r, "rgba(120,100,70,0.6)", 1);
        return true;
      }
      case "erba": {
        /* l'erba alta, color cenere, che si piega */
        for (i = 0; i < 9; i++) {
          x = 2 + r() * (SP - 4); a = (r() - 0.5) * 10; y = SP * (0.15 + r() * 0.45);
          c.strokeStyle = u.mix(d.c1, d.c2, r() * 0.7); c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(x, SP); c.quadraticCurveTo(x + a * 0.3, (SP + y) / 2, x + a, y); c.stroke();
        }
        return true;
      }
      case "fiore": {
        /* il fiore che ti guarda: il gambo, due foglie, l'occhio */
        c.strokeStyle = "#3a4a2a"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(SP / 2, SP); c.quadraticCurveTo(SP / 2 - 3, SP * 0.6, SP / 2, SP * 0.35); c.stroke();
        c.fillStyle = "#4a5a34"; c.beginPath(); c.ellipse(SP / 2 + 5, SP * 0.72, 5, 2, -0.5, 0, 6.3); c.fill();
        for (i = 0; i < 6; i++) { a = i / 6 * 6.28; c.fillStyle = ["#8a1a2a", "#c8b8a0", "#6a4a8a", "#c88a2a"][v]; c.beginPath(); c.arc(SP / 2 + Math.cos(a) * 6, SP * 0.3 + Math.sin(a) * 6, 4, 0, 6.3); c.fill(); }
        occhietto(c, SP / 2, SP * 0.3, 4.5, d.c2);
        return true;
      }
      case "cespuglio": {
        for (i = 0; i < 9; i++) {
          c.fillStyle = u.mix(d.c1, i % 2 ? "#a82a2a" : d.c2, r() * 0.7);
          c.beginPath(); c.arc(SP * (0.12 + r() * 0.76), SP * (0.35 + r() * 0.55), SP * (0.16 + r() * 0.14), 0, 6.3); c.fill();
        }
        if (r() < 0.35) { c.fillStyle = "#e8d8c8"; for (i = 0; i < 3; i++) c.fillRect(4 + r() * (SP - 8), SP * 0.4 + r() * SP * 0.5, 2.5, 2.5); }
        return true;
      }
      case "radici": case "muschio": {
        /* quello che pende dal soffitto: fili che ondeggiano */
        var mu = st === "muschio";
        for (i = 0; i < (mu ? 7 : 5); i++) {
          x = 3 + r() * (SP - 6);
          c.strokeStyle = u.mix(d.c1, d.c2, r() * 0.6); c.lineWidth = mu ? 2.2 : 2.6;
          c.beginPath(); c.moveTo(x, 0);
          c.bezierCurveTo(x + (r() - 0.5) * 10, SP * 0.3, x + (r() - 0.5) * 10, SP * 0.7, x + (r() - 0.5) * 6, SP * (0.75 + r() * 0.25));
          c.stroke();
        }
        if (mu && r() < 0.5) { c.fillStyle = "rgba(160,200,120,0.6)"; c.fillRect(r() * SP, r() * SP, 2, 2); }
        return true;
      }
      case "fungoluce": {
        /* due o tre funghi, i cappelli che fanno luce verde */
        var nf = 2 + (v % 2);
        for (i = 0; i < nf; i++) {
          x = SP * (0.2 + i * 0.3 + r() * 0.1); var hf = SP * (0.3 + r() * 0.3), rf = 5 + r() * 4;
          c.fillStyle = "#d8d0c0"; c.fillRect(x - 1.5, SP - hf, 3, hf);
          c.fillStyle = d.c2; c.beginPath(); c.ellipse(x, SP - hf, rf, rf * 0.6, 0, Math.PI, 0); c.fill();
          c.fillStyle = d.c1; c.beginPath(); c.ellipse(x, SP - hf - 1, rf * 0.8, rf * 0.45, 0, Math.PI, 0); c.fill();
          c.fillStyle = "rgba(255,255,255,0.6)"; c.fillRect(x - 2, SP - hf - rf * 0.4, 2, 2);
        }
        return true;
      }
      case "palma": {
        /* il tronco a scaglie della palma di cenere, un po' storto */
        var off = (v - 1.5) * 2;
        c.fillStyle = d.c1; c.fillRect(SP * 0.3 + off, 0, SP * 0.4, SP);
        for (y = 0; y < SP; y += 6) {
          c.fillStyle = d.c2; c.beginPath(); c.moveTo(SP * 0.28 + off, y + 6); c.lineTo(SP * 0.5 + off, y + 2); c.lineTo(SP * 0.72 + off, y + 6); c.lineTo(SP * 0.72 + off, y + 7); c.lineTo(SP * 0.28 + off, y + 7); c.fill();
        }
        return true;
      }
      case "fronda": {
        /* le foglie lunghe che pendono */
        for (i = 0; i < 5; i++) {
          var x0 = r() * SP, y0 = r() * SP * 0.4, dx = (r() < 0.5 ? -1 : 1) * (10 + r() * 14);
          c.strokeStyle = u.mix(d.c1, d.c2, r() * 0.6); c.lineWidth = 3;
          c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + dx * 0.5, y0 - 6, x0 + dx, y0 + 10 + r() * 10); c.stroke();
          c.lineWidth = 1; c.strokeStyle = d.c2;
          for (var k = 0.2; k < 1; k += 0.2) { var px = x0 + dx * k, py = y0 + (k * k * 14) - 4 * Math.sin(k * 3.14); c.beginPath(); c.moveTo(px, py); c.lineTo(px + 2, py + 5); c.stroke(); }
        }
        return true;
      }
      case "zucchero": {
        /* lo zucchero filato del luna park, gonfio, rosa e azzurro */
        for (i = 0; i < 8; i++) {
          c.fillStyle = u.mix(i % 3 ? d.c1 : "#a8c8e8", d.c2, r() * 0.35);
          c.beginPath(); c.arc(SP * (0.1 + r() * 0.8), SP * (0.1 + r() * 0.8), SP * (0.2 + r() * 0.16), 0, 6.3); c.fill();
        }
        c.fillStyle = "rgba(255,255,255,0.3)"; c.beginPath(); c.arc(SP * 0.35, SP * 0.3, 5, 0, 6.3); c.fill();
        return true;
      }
      case "aghi": {
        /* l'abete di ghiaccio: punte a dente di sega, trasparenti */
        for (y = 0; y < SP; y += 10) {
          c.fillStyle = u.mix(d.c1, d.c2, (y / SP) * 0.6);
          c.beginPath(); c.moveTo(0, y + 10); c.lineTo(SP / 2, y - 4); c.lineTo(SP, y + 10); c.fill();
        }
        c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(SP / 2 - 1, 0, 2, SP);
        return true;
      }
      case "spighe": {
        for (i = 0; i < 6; i++) {
          x = 3 + r() * (SP - 6); y = SP * (0.05 + r() * 0.3);
          c.strokeStyle = d.c2; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, SP); c.lineTo(x + (r() - 0.5) * 4, y + 8); c.stroke();
          c.fillStyle = d.c1; for (var q = 0; q < 4; q++) { c.beginPath(); c.ellipse(x + (q % 2 ? 1.5 : -1.5), y + q * 3, 1.6, 2.6, q % 2 ? 0.4 : -0.4, 0, 6.3); c.fill(); }
        }
        return true;
      }
      case "banco": {
        /* il tavolo da lavoro: il piano, le gambe, gli attrezzi sopra */
        c.fillStyle = d.c1; c.fillRect(0, SP * 0.35, SP, 7);
        c.fillStyle = "rgba(255,220,180,0.25)"; c.fillRect(0, SP * 0.35, SP, 2);
        c.fillStyle = d.c2; c.fillRect(3, SP * 0.35 + 7, 5, SP * 0.65 - 7); c.fillRect(SP - 8, SP * 0.35 + 7, 5, SP * 0.65 - 7);
        c.fillRect(3, SP - 10, SP - 6, 3);
        c.fillStyle = "#9a948a"; c.fillRect(8, SP * 0.35 - 8, 10, 3); c.fillStyle = "#4a3020"; c.fillRect(17, SP * 0.35 - 9, 6, 5);
        c.fillStyle = "#c8c0b0"; c.beginPath(); c.moveTo(26, SP * 0.35); c.lineTo(34, SP * 0.35 - 10); c.lineTo(36, SP * 0.35 - 9); c.lineTo(29, SP * 0.35); c.fill();
        return true;
      }
      case "fornace": {
        /* la fornace di pietra: la bocca col fuoco dentro, il camino */
        c.fillStyle = d.c1; c.fillRect(2, 6, SP - 4, SP - 6);
        c.fillStyle = d.c2; for (y = 10; y < SP; y += 8) c.fillRect(2, y, SP - 4, 1);
        c.fillStyle = "#1a0e08"; c.beginPath(); c.moveTo(10, SP - 2); c.lineTo(10, 22); c.quadraticCurveTo(SP / 2, 12, SP - 10, 22); c.lineTo(SP - 10, SP - 2); c.fill();
        c.fillStyle = "#ff8a3a"; c.beginPath(); c.ellipse(SP / 2, SP - 6, 8, 5, 0, 0, 6.3); c.fill();
        c.fillStyle = "#ffd890"; c.beginPath(); c.ellipse(SP / 2, SP - 6, 4, 3, 0, 0, 6.3); c.fill();
        c.fillStyle = d.c2; c.fillRect(SP - 12, 0, 7, 8);
        return true;
      }
      case "ghiaia": {
        c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
        for (i = 0; i < 14; i++) {
          c.fillStyle = u.mix(d.c2, d.cima, r());
          c.beginPath(); c.ellipse(r() * SP, r() * SP, 2.5 + r() * 3, 2 + r() * 2.5, r() * 3, 0, 6.3); c.fill();
        }
        return true;
      }
    }
    return false;
  }

  function cuociRegione(c, d, v, r, st) {
    var i, x, y;
    if (st === "rotaia") {
      /* la rotaia delle montagne russe: due ferri lucidi e la traversina */
      c.fillStyle = d.c2; c.fillRect(0, 7, SP, 5);
      c.fillStyle = d.c1; c.fillRect(0, 2, SP, 5);
      c.fillStyle = "rgba(255,220,200,0.35)"; c.fillRect(0, 2, SP, 1.5);
      c.fillStyle = "#1a0e0c"; for (x = 3; x < SP; x += 13) c.fillRect(x, 12, 4, 5);
      c.strokeStyle = d.c1; c.lineWidth = 2;
      c.beginPath(); c.moveTo(4, 12); c.lineTo(SP / 2, SP); c.moveTo(SP - 4, 12); c.lineTo(SP / 2, SP); c.stroke();
    } else if (st === "traliccio") {
      /* il traliccio: due montanti e la croce di ferro, coi bulloni */
      c.strokeStyle = d.c1; c.lineWidth = 3;
      c.strokeRect(5, -2, SP - 10, SP + 4);
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(5, 0); c.lineTo(SP - 5, SP); c.moveTo(SP - 5, 0); c.lineTo(5, SP); c.stroke();
      c.fillStyle = d.c2; c.fillRect(3, SP / 2 - 2, SP - 6, 4);
      c.fillStyle = "rgba(120,60,30,0.5)"; c.fillRect(SP * r(), SP * r(), 3, 6);
    } else if (st === "lucine") {
      /* un filo di lampadine colorate, spente di giorno */
      c.strokeStyle = "#141012"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(SP / 2, 16, SP, 8); c.stroke();
      var LC = ["#e8c870", "#d85a4a", "#6ab0d8", "#8ad870"];
      for (i = 0; i < 4; i++) {
        x = 5 + i * 10; y = 8 + Math.sin((i + 0.5) / 4 * Math.PI) * 6;
        c.fillStyle = "#141012"; c.fillRect(x - 1, y, 2, 2);
        c.fillStyle = u.mix(LC[(i + v) % 4], "#000", 0.35); c.beginPath(); c.ellipse(x, y + 5, 2.6, 3.6, 0, 0, 6.3); c.fill();
      }
    } else if (st === "cavallo") {
      /* il cavallo della giostra, infilzato sul suo palo d'ottone */
      c.fillStyle = "#b8963e"; c.fillRect(SP / 2 - 1.5, 0, 3, SP);
      c.fillStyle = d.c1;
      c.beginPath(); c.ellipse(SP / 2, SP * 0.55, 12, 6, 0, 0, 6.3); c.fill();
      c.beginPath(); c.moveTo(SP / 2 + 8, SP * 0.5); c.lineTo(SP / 2 + 14, SP * 0.22); c.lineTo(SP / 2 + 19, SP * 0.3); c.lineTo(SP / 2 + 12, SP * 0.55); c.fill();
      c.fillRect(SP / 2 - 10, SP * 0.6, 3, 12); c.fillRect(SP / 2 + 6, SP * 0.6, 3, 10);
      c.fillStyle = "#8a1a18"; c.fillRect(SP / 2 - 6, SP * 0.44, 10, 4);
      c.fillStyle = "#141012"; c.fillRect(SP / 2 + 15, SP * 0.26, 2, 2);
      c.strokeStyle = "#3a2a1a"; c.lineWidth = 2; c.beginPath(); c.moveTo(SP / 2 - 12, SP * 0.52); c.quadraticCurveTo(SP / 2 - 18, SP * 0.6, SP / 2 - 16, SP * 0.75); c.stroke();
    } else if (st === "specchio") {
      /* lo specchio deformante: il riflesso storto di chi non c'è */
      var sg = c.createLinearGradient(0, 0, SP, SP);
      sg.addColorStop(0, "#cfd8dc"); sg.addColorStop(0.5, d.c1); sg.addColorStop(1, d.c2);
      c.fillStyle = sg; c.fillRect(0, 0, SP, SP);
      c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(SP * 0.15, SP * 0.9); c.quadraticCurveTo(SP * 0.45, SP * 0.4, SP * 0.3, SP * 0.1); c.stroke();
      if (v === 1) { c.fillStyle = "rgba(20,20,24,0.35)"; c.beginPath(); c.ellipse(SP * 0.6, SP * 0.5, 5, 14, 0.3, 0, 6.3); c.fill(); }
      c.fillStyle = "#b8963e"; c.fillRect(0, 0, SP, 2); c.fillRect(0, SP - 2, SP, 2);
    } else if (st === "circo") {
      for (i = 0; i < 4; i++) { c.fillStyle = i % 2 ? d.c2 : d.c1; c.fillRect(i * 10, 0, 10, SP); }
      c.fillStyle = "rgba(10,6,6,0.3)"; c.fillRect(0, 0, SP, SP);
      c.fillStyle = "rgba(0,0,0,0.25)"; for (i = 0; i < 4; i++) c.fillRect(i * 10, 0, 1.5, SP);
      if (r() < 0.4) { c.fillStyle = "rgba(20,10,8,0.6)"; c.beginPath(); c.arc(r() * SP, r() * SP, 3 + r() * 3, 0, 6.3); c.fill(); }
    } else if (st === "tv") {
      /* il televisore a tubo: la scatola di bachelite, il vetro bombato */
      c.fillStyle = d.c2; c.fillRect(0, 0, SP, SP);
      c.fillStyle = d.c1; c.fillRect(1, 1, SP - 2, SP - 2);
      c.fillStyle = "#0a0c0e"; c.beginPath(); c.moveTo(5, 6); c.quadraticCurveTo(SP * 0.4, 3, SP - 12, 6); c.quadraticCurveTo(SP - 9, SP / 2, SP - 12, SP - 7); c.quadraticCurveTo(SP * 0.4, SP - 4, 5, SP - 7); c.quadraticCurveTo(3, SP / 2, 5, 6); c.fill();
      if (d.acceso) {
        var tg = c.createRadialGradient(SP * 0.4, SP / 2, 2, SP * 0.4, SP / 2, 18);
        tg.addColorStop(0, "#c8e0ff"); tg.addColorStop(1, "#3a5a8a");
        c.fillStyle = tg; c.fillRect(6, 7, SP - 19, SP - 15);
        c.fillStyle = "rgba(0,0,0,0.25)"; for (y = 7; y < SP - 8; y += 3) c.fillRect(6, y, SP - 19, 1);
      } else if (v === 2) crepa(c, r, "rgba(200,210,220,0.5)", 1);
      c.fillStyle = "#8a8478"; c.beginPath(); c.arc(SP - 6, 12, 2.4, 0, 6.3); c.arc(SP - 6, 20, 2.4, 0, 6.3); c.fill();
      c.fillStyle = "#141210"; c.fillRect(SP - 8, 27, 4, 8);
    } else if (st === "telecamera") {
      c.strokeStyle = "#141210"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(SP / 2, SP * 0.45); c.lineTo(SP * 0.25, SP); c.moveTo(SP / 2, SP * 0.45); c.lineTo(SP * 0.75, SP); c.moveTo(SP / 2, SP * 0.45); c.lineTo(SP / 2, SP); c.stroke();
      c.fillStyle = d.c1; c.fillRect(SP * 0.2, SP * 0.2, SP * 0.5, SP * 0.25);
      c.fillStyle = "#2a2a2c"; c.fillRect(SP * 0.7, SP * 0.24, SP * 0.18, SP * 0.17);
      c.fillStyle = "#c01c18"; c.fillRect(SP * 0.24, SP * 0.23, 3, 3);
      c.fillStyle = "#3a3a3c"; c.beginPath(); c.arc(SP * 0.3, SP * 0.14, 5, 0, 6.3); c.arc(SP * 0.55, SP * 0.14, 5, 0, 6.3); c.fill();
    } else if (st === "riflettore") {
      c.strokeStyle = "#141210"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(SP / 2, SP * 0.5); c.lineTo(SP * 0.3, SP); c.moveTo(SP / 2, SP * 0.5); c.lineTo(SP * 0.7, SP); c.stroke();
      c.fillStyle = d.c1; c.beginPath(); c.moveTo(SP * 0.25, SP * 0.2); c.lineTo(SP * 0.65, SP * 0.12); c.lineTo(SP * 0.65, SP * 0.5); c.lineTo(SP * 0.25, SP * 0.42); c.fill();
      c.fillStyle = "#fff6e0"; c.fillRect(SP * 0.64, SP * 0.14, 3, SP * 0.34);
    } else if (st === "parabola") {
      /* la parabola: un piatto bianco storto, il braccio, il becco */
      c.fillStyle = "#1a1a1e"; c.fillRect(SP * 0.45, SP * 0.5, 3, SP * 0.5);
      c.fillStyle = d.c1; c.beginPath(); c.ellipse(SP * 0.45, SP * 0.4, SP * 0.4, SP * 0.18, -0.6, 0, 6.3); c.fill();
      c.fillStyle = "rgba(0,0,0,0.25)"; c.beginPath(); c.ellipse(SP * 0.48, SP * 0.42, SP * 0.3, SP * 0.11, -0.6, 0, 6.3); c.fill();
      c.strokeStyle = "#2a2a2e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(SP * 0.45, SP * 0.4); c.lineTo(SP * 0.72, SP * 0.12); c.stroke();
      c.fillStyle = "#2a2a2e"; c.fillRect(SP * 0.7, SP * 0.08, 5, 5);
      if (v === 3) { c.fillStyle = "rgba(120,60,30,0.6)"; c.fillRect(SP * 0.3, SP * 0.35, 8, 3); }
    } else if (st === "lucerossa") {
      c.fillStyle = "#141012"; c.fillRect(SP / 2 - 2, SP * 0.5, 4, SP * 0.5);
      c.fillStyle = "#5a1410"; c.beginPath(); c.arc(SP / 2, SP * 0.4, 7, 0, 6.3); c.fill();
      c.fillStyle = d.c1; c.beginPath(); c.arc(SP / 2, SP * 0.4, 4, 0, 6.3); c.fill();
    } else if (st === "trasmettitore") {
      /* il trasmettitore di Radio KaOsS: la consolle, le manopole, il microfono */
      c.fillStyle = "#1a1614"; c.fillRect(2, SP * 0.35, SP - 4, SP * 0.65);
      c.fillStyle = d.c1; c.fillRect(4, SP * 0.38, SP - 8, SP * 0.3);
      c.fillStyle = "#e8c870"; c.fillRect(7, SP * 0.42, SP * 0.35, 6);
      c.fillStyle = "#ff6a3a"; c.fillRect(7 + (v * 5) % 12, SP * 0.42, 2, 6);
      c.fillStyle = "#8a8478"; for (i = 0; i < 3; i++) { c.beginPath(); c.arc(SP * 0.62 + i * 5, SP * 0.5, 2, 0, 6.3); c.fill(); }
      c.fillStyle = "#141210"; c.fillRect(SP * 0.2, SP * 0.08, 2, SP * 0.28);
      c.beginPath(); c.ellipse(SP * 0.2 + 1, SP * 0.08, 4, 5, 0, 0, 6.3); c.fill();
    } else if (st === "balena") {
      /* la pelle della balena: liscia, a righe, coi denti di mare attaccati */
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      c.strokeStyle = "rgba(10,12,16,0.45)"; c.lineWidth = 1.5;
      for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 6 + i * 10 + (v % 2) * 3); c.quadraticCurveTo(SP / 2, 3 + i * 10, SP, 6 + i * 10); c.stroke(); }
      c.fillStyle = "rgba(200,200,190,0.45)";
      for (i = 0; i < 3; i++) if (r() < 0.6) { c.beginPath(); c.arc(r() * SP, r() * SP, 1.5 + r() * 2, 0, 6.3); c.fill(); }
    } else if (st === "fanoni") {
      /* i fanoni: un pettine nero che pende dalla bocca */
      c.fillStyle = d.c1;
      for (x = 1; x < SP; x += 4) c.fillRect(x, 0, 2.5, SP * (0.6 + ((x * 7 + v * 3) % 10) / 25));
      c.fillStyle = "rgba(200,190,160,0.2)"; c.fillRect(0, 0, SP, 3);
    } else if (st === "campana") {
      c.fillStyle = "#141012"; c.fillRect(SP / 2 - 1, 0, 2, SP * 0.15);
      var cg = c.createLinearGradient(SP * 0.2, 0, SP * 0.8, 0);
      cg.addColorStop(0, "#5a4220"); cg.addColorStop(0.4, "#c8a050"); cg.addColorStop(1, "#4a3418");
      c.fillStyle = cg; c.beginPath(); c.moveTo(SP * 0.1, SP * 0.85); c.quadraticCurveTo(SP * 0.2, SP * 0.15, SP / 2, SP * 0.14); c.quadraticCurveTo(SP * 0.8, SP * 0.15, SP * 0.9, SP * 0.85); c.fill();
      c.fillStyle = "#2a1e10"; c.beginPath(); c.arc(SP / 2, SP * 0.88, 4, 0, 6.3); c.fill();
      c.fillStyle = "rgba(60,110,90,0.5)"; c.fillRect(SP * 0.3, SP * 0.5, 3, 8);
    } else if (st === "tegole") {
      c.fillStyle = d.c2; c.fillRect(0, 0, SP, SP);
      for (y = 0; y < 4; y++) for (x = -1; x < 4; x++) {
        var ox = x * 12 + (y % 2) * 6;
        c.fillStyle = u.mix(d.c1, "#1a0a06", r() * 0.35);
        c.beginPath(); c.moveTo(ox, y * 10); c.lineTo(ox + 12, y * 10); c.lineTo(ox + 12, y * 10 + 7); c.quadraticCurveTo(ox + 6, y * 10 + 11, ox, y * 10 + 7); c.fill();
      }
      if (r() < 0.3) { c.fillStyle = "rgba(60,90,60,0.4)"; c.fillRect(r() * SP, r() * SP, 6, 3); }
    } else if (st === "alghe") {
      c.strokeStyle = d.c1; c.lineWidth = 2.5;
      for (i = 0; i < 3; i++) {
        x = 6 + i * 13 + r() * 4;
        c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 6, SP * 0.3, x - 6, SP * 0.6, x + 2, SP * (0.7 + r() * 0.3)); c.stroke();
      }
      c.strokeStyle = "rgba(120,160,120,0.35)"; c.lineWidth = 1; c.beginPath(); c.moveTo(8, 0); c.lineTo(9, SP * 0.6); c.stroke();
    } else if (st === "bambola") {
      /* la bambola: la testa di porcellana, gli occhi che non si chiudono */
      var hy = d.parte ? SP * 0.42 : SP * 0.5;
      if (!d.parte) { c.strokeStyle = "#141012"; c.lineWidth = 1; c.beginPath(); c.moveTo(SP / 2, 0); c.lineTo(SP / 2, hy - 8); c.stroke(); }
      c.fillStyle = ["#6a2a3a", "#3a4a6a", "#e0d4b8", "#2a2a2a"][v];
      c.beginPath(); c.moveTo(SP / 2 - 7, hy + 4); c.lineTo(SP / 2 + 7, hy + 4); c.lineTo(SP / 2 + 10, hy + 17); c.lineTo(SP / 2 - 10, hy + 17); c.fill();
      c.fillStyle = d.c1;
      if (d.parte) { c.fillRect(SP / 2 - 8, SP - 4, 5, 4); c.fillRect(SP / 2 + 3, SP - 4, 5, 4); }
      else { c.fillRect(SP / 2 - 6, hy + 17, 3, 6); c.fillRect(SP / 2 + 3, hy + 17, 3, 6); }
      c.beginPath(); c.arc(SP / 2, hy - 2, 7, 0, 6.3); c.fill();
      c.fillStyle = "#3a2010"; c.beginPath(); c.arc(SP / 2, hy - 5, 7.5, Math.PI, 0); c.fill();
      c.fillStyle = "#141012"; c.fillRect(SP / 2 - 4, hy - 2, 2.5, 2.5); c.fillRect(SP / 2 + 1.5, hy - 2, 2.5, 2.5);
      if (v === 1 || v === 3) { c.strokeStyle = "rgba(40,30,30,0.7)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(SP / 2 + 2, hy - 8); c.lineTo(SP / 2 - 1, hy); c.lineTo(SP / 2 + 3, hy + 3); c.stroke(); }
      if (v === 2) { c.fillStyle = "#141012"; c.fillRect(SP / 2 + 1.5, hy - 2, 2.5, 2.5); c.fillStyle = "#e0d4c4"; c.fillRect(SP / 2 + 1.5, hy - 1, 2.5, 1); }
      c.fillStyle = "#a82a2a"; c.fillRect(SP / 2 - 1, hy + 2, 2, 1);
    } else if (st === "canne") {
      c.strokeStyle = d.c1; c.lineWidth = 1.6;
      for (i = 0; i < 5; i++) {
        x = 3 + i * 8 + r() * 3;
        var top = SP * (0.05 + r() * 0.35);
        c.beginPath(); c.moveTo(x, SP); c.quadraticCurveTo(x + (r() - 0.5) * 6, SP * 0.5, x + (r() - 0.5) * 4, top); c.stroke();
        if (r() < 0.5) { c.fillStyle = "#3a2a18"; c.fillRect(x - 1.5, top, 3, 8); }
      }
    } else if (st === "ciocca") {
      /* la ciocca: capelli lunghi che pendono dal groviglio. Ci si sale */
      for (i = 0; i < 7; i++) {
        x = 8 + i * 4 + r() * 2;
        c.strokeStyle = u.mix(d.c1, i % 2 ? "#5a3a22" : "#0a0604", r() * 0.6); c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 3, SP * 0.3, x - 3, SP * 0.7, x + 1, SP); c.stroke();
      }
    } else if (st === "treccia") {
      /* la treccia: il tronco della foresta, tre ciocche intrecciate */
      c.fillStyle = d.c2; c.fillRect(SP * 0.22, 0, SP * 0.56, SP);
      for (y = -10; y < SP; y += 10) {
        c.fillStyle = u.mix(d.c1, "#5a3a22", ((y / 10 + v) & 1) * 0.3);
        c.beginPath(); c.ellipse(SP * 0.38, y + 5, 7, 6, 0.6, 0, 6.3); c.fill();
        c.beginPath(); c.ellipse(SP * 0.62, y + 10, 7, 6, -0.6, 0, 6.3); c.fill();
      }
      c.strokeStyle = "rgba(10,6,4,0.6)"; c.lineWidth = 1;
      for (y = 0; y < SP; y += 5) { c.beginPath(); c.moveTo(SP * 0.24, y); c.lineTo(SP * 0.76, y + 3); c.stroke(); }
    } else if (st === "groviglio") {
      c.strokeStyle = d.c1; c.lineWidth = 1.2;
      for (i = 0; i < 14; i++) {
        c.strokeStyle = u.mix(d.c1, r() < 0.5 ? "#5a3a22" : d.c2, r());
        c.beginPath(); c.moveTo(r() * SP, r() * SP); c.bezierCurveTo(r() * SP, r() * SP, r() * SP, r() * SP, r() * SP, r() * SP); c.stroke();
      }
      if (r() < 0.12) occhietto(c, SP * (0.3 + r() * 0.4), SP * (0.3 + r() * 0.4), 4, "#5a3a22");
    } else if (st === "pettine") {
      /* il pettine gigante: il dorso si cammina, i denti pendono */
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, 8);
      c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(0, 1, SP, 2);
      c.fillStyle = d.c1; for (x = 1; x < SP; x += 5) c.fillRect(x, 8, 3, SP * 0.6);
      c.fillStyle = d.c2; c.fillRect(0, 7, SP, 2);
      if (v === 2) { c.fillStyle = "rgba(0,0,0,0)"; c.clearRect(21, 8, 6, SP); }
    } else if (st === "pelle") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      for (i = 0; i < 3; i++) { c.fillStyle = u.rgba(r() < 0.5 ? d.c2 : d.cima, 0.3); c.beginPath(); c.arc(r() * SP, r() * SP, SP * (0.15 + r() * 0.2), 0, 6.3); c.fill(); }
      puntini(c, r, 18, "#5a3a32", 0.45);
      if (r() < 0.35) { c.strokeStyle = "rgba(90,40,40,0.4)"; c.lineWidth = 1; c.beginPath(); c.moveTo(r() * SP, 0); c.quadraticCurveTo(r() * SP, SP / 2, r() * SP, SP); c.stroke(); }
      if (r() < 0.25) { c.strokeStyle = "#1a0e08"; c.lineWidth = 1; for (i = 0; i < 4; i++) { x = r() * SP; c.beginPath(); c.moveTo(x, SP * 0.4); c.lineTo(x + 2, SP * 0.1); c.stroke(); } }
    } else if (st === "spaventa") {
      /* lo spaventapasseri: il palo a croce, la giacca, la testa di sacco */
      c.fillStyle = "#3a2818"; c.fillRect(SP / 2 - 2, SP * 0.15, 4, SP * 0.85); c.fillRect(SP * 0.08, SP * 0.42, SP * 0.84, 3);
      c.fillStyle = ["#3a3a2a", "#4a2a22", "#2a3240", "#3a2a3a"][v];
      c.beginPath(); c.moveTo(SP * 0.2, SP * 0.4); c.lineTo(SP * 0.8, SP * 0.4); c.lineTo(SP * 0.7, SP * 0.78); c.lineTo(SP * 0.3, SP * 0.78); c.fill();
      c.fillStyle = "#cfc6a0"; for (i = 0; i < 4; i++) c.fillRect(SP * 0.08 + i * 2, SP * 0.44, 1.5, 4 + i);
      c.fillStyle = "#b8a878"; c.beginPath(); c.arc(SP / 2, SP * 0.26, 7, 0, 6.3); c.fill();
      c.fillStyle = "#141012"; c.beginPath(); c.moveTo(SP / 2 - 9, SP * 0.2); c.lineTo(SP / 2 + 9, SP * 0.2); c.lineTo(SP / 2, SP * 0.02); c.fill();
      c.fillStyle = "#141012"; c.fillRect(SP / 2 - 4, SP * 0.24, 2.5, 2.5); c.fillRect(SP / 2 + 1.5, SP * 0.24, 2.5, 2.5);
      c.strokeStyle = "#141012"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(SP / 2 - 3, SP * 0.33); for (i = 0; i < 4; i++) c.lineTo(SP / 2 - 3 + i * 2, SP * 0.33 + (i % 2) * 2); c.stroke();
    } else if (st === "fieno") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      c.strokeStyle = "rgba(120,110,70,0.55)"; c.lineWidth = 1;
      for (i = 0; i < 18; i++) { x = r() * SP; y = r() * SP; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 14, y + (r() - 0.5) * 6); c.stroke(); }
      c.fillStyle = "#5a4a2a"; c.fillRect(0, SP * 0.3, SP, 2); c.fillRect(0, SP * 0.7, SP, 2);
    } else if (st === "ghiaccio") {
      /* il ghiaccio di latte: bianco, opalino, con le bolle dentro */
      c.fillStyle = u.rgba(d.c1, 0.82); c.fillRect(0, 0, SP, SP);
      c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(SP * 0.6, 0); c.lineTo(0, SP * 0.6); c.fill();
      c.strokeStyle = "rgba(120,140,160,0.5)"; c.lineWidth = 1; crepa(c, r, "rgba(140,160,180,0.55)", 1);
      c.fillStyle = "rgba(255,255,255,0.6)"; for (i = 0; i < 4; i++) { c.beginPath(); c.arc(r() * SP, r() * SP, 1 + r() * 1.5, 0, 6.3); c.fill(); }
    } else if (st === "stalattite") {
      c.fillStyle = d.c1;
      c.beginPath(); c.moveTo(SP * 0.15, 0); c.lineTo(SP * 0.85, 0); c.lineTo(SP * (0.45 + r() * 0.1), SP * (0.7 + r() * 0.3)); c.fill();
      c.fillStyle = "rgba(160,180,200,0.6)"; c.beginPath(); c.moveTo(SP * 0.55, 0); c.lineTo(SP * 0.85, 0); c.lineTo(SP * 0.5, SP * 0.7); c.fill();
      if (v % 2) { c.fillStyle = d.c1; c.beginPath(); c.moveTo(0, 0); c.lineTo(SP * 0.2, 0); c.lineTo(SP * 0.1, SP * 0.35); c.fill(); }
    } else if (st === "carie") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      for (i = 0; i < 4; i++) { c.fillStyle = u.rgba(d.c2, 0.6); c.beginPath(); c.arc(r() * SP, r() * SP, 3 + r() * 6, 0, 6.3); c.fill(); }
      puntini(c, r, 20, "#6a5030", 0.4);
      c.fillStyle = "rgba(140,170,60,0.25)"; c.beginPath(); c.arc(r() * SP, r() * SP, 4, 0, 6.3); c.fill();
    } else if (st === "apparecchio") {
      /* il filo dell'apparecchio: un ponte d'acciaio coi suoi attacchi */
      c.fillStyle = d.c1; c.fillRect(0, 3, SP, 4);
      c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(0, 3, SP, 1);
      c.fillStyle = d.c2; c.fillRect(SP / 2 - 6, 0, 12, 10);
      c.fillStyle = d.c1; c.fillRect(SP / 2 - 5, 1, 10, 8);
      c.fillStyle = "#f0f4f8"; c.fillRect(SP / 2 - 3, 2, 3, 2);
    } else if (st === "otturazione") {
      c.fillStyle = d.c1; c.fillRect(0, 0, SP, SP);
      var ag = c.createLinearGradient(0, 0, SP, SP);
      ag.addColorStop(0, "rgba(255,255,255,0.35)"); ag.addColorStop(0.5, "rgba(255,255,255,0)"); ag.addColorStop(1, "rgba(0,0,0,0.3)");
      c.fillStyle = ag; c.fillRect(0, 0, SP, SP);
      c.strokeStyle = "rgba(60,60,70,0.5)"; c.lineWidth = 1; crepa(c, r, "rgba(60,60,70,0.5)", 1);
      puntini(c, r, 10, "#f0f0f4", 0.5);
    } else if (st === "dentista") {
      /* la poltrona del dentista, e la lampada che ti guarda in bocca */
      c.fillStyle = "#c8c4ba"; c.fillRect(SP * 0.45, SP * 0.72, 4, SP * 0.28); c.fillRect(SP * 0.25, SP - 3, SP * 0.5, 3);
      c.fillStyle = d.c1; c.fillRect(SP * 0.15, SP * 0.6, SP * 0.7, SP * 0.13);
      c.save(); c.translate(SP * 0.18, SP * 0.62); c.rotate(-0.9); c.fillRect(0, -4, SP * 0.42, 9); c.restore();
      c.fillStyle = "#c8c4ba"; c.fillRect(SP * 0.8, SP * 0.1, 2, SP * 0.5); c.fillRect(SP * 0.55, SP * 0.1, SP * 0.27, 2);
      c.fillStyle = "#fff6e0"; c.beginPath(); c.arc(SP * 0.55, SP * 0.16, 4, 0, 6.3); c.fill();
    } else if (st === "sacchi") {
      c.fillStyle = d.c2; c.fillRect(0, 0, SP, SP);
      for (y = 0; y < 3; y++) for (x = -1; x < 2; x++) {
        var sx = x * 22 + (y % 2) * 11;
        c.fillStyle = u.mix(d.c1, "#3a3020", r() * 0.3);
        c.beginPath(); c.ellipse(sx + 11, y * 13 + 7, 11, 6.5, 0, 0, 6.3); c.fill();
        c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(sx + 4, y * 13 + 3, 12, 2);
      }
    } else if (st === "ombrellone") {
      /* l'ombrellone bruciato: a spicchi, coi buchi */
      for (i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? d.c2 : d.c1;
        c.beginPath(); c.moveTo(i * 10, 0); c.lineTo(i * 10 + 10, 0); c.lineTo(i * 10 + 10, 9); c.quadraticCurveTo(i * 10 + 5, 13, i * 10, 9); c.fill();
      }
      c.fillStyle = "rgba(20,12,8,0.55)"; c.fillRect(0, 0, SP, 2);
      if (v > 0) { c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(8 + v * 7, 5, 3 + v, 0, 6.3); c.fill(); c.globalCompositeOperation = "source-over"; }
    } else if (cuociCitte(c, d, v, r, st)) {
      /* le tre città nuove: sotto */
    } else if (cuociNatura(c, d, v, r, st)) {
      /* la natura e i banchi: sotto */
    } else if (st === "cabina") {
      for (i = 0; i < 4; i++) { c.fillStyle = i % 2 ? d.c2 : d.c1; c.fillRect(i * 10, 0, 10, SP); }
      c.fillStyle = "rgba(20,14,10,0.35)"; c.fillRect(0, 0, SP, SP);
      c.fillStyle = "rgba(0,0,0,0.35)"; for (i = 0; i < 4; i++) c.fillRect(i * 10, 0, 1, SP);
      if (r() < 0.5) { c.fillStyle = "rgba(10,8,6,0.4)"; c.fillRect(r() * SP, 0, 3, SP * r()); }
    }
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
  /* una regione appena nata (terra.js): i riquadri già dipinti sopra
     quelle colonne (vuoti, o con l'orlo del vicino) si ridipingono */
  B.sporcaColonne = function (tx0, tx1) {
    var CPX = CH;
    for (var k in cache) {
      if (!cache.hasOwnProperty(k)) continue;
      var cx = +k.split(",")[0], a = cx * CPX, b = a + CPX - 1;
      /* sul giro: si prova anche spostati di un giro intero */
      for (var s = -1; s <= 1; s++) {
        if (b + s * LW >= tx0 - 1 && a + s * LW <= tx1 + 1) { cache[k].sporco = true; break; }
      }
    }
  };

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
        /* gli alberi interi si disegnano dopo, tutti d'un pezzo */
        if (d.intero) continue;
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

  /* ============================================================
     GLI ALBERI INTERI
     Come nei giochi di esplorazione l'albero non è una pila di
     quadretti: i blocchi restano (si tagliano, si raccolgono, hanno
     il nome), ma si disegna sopra un albero solo, d'un pezzo: il
     tronco che si stringe, la chioma tonda, le foglie che si muovono
     col vento. Ogni gruppo di blocchi-albero attaccati è un albero.
     ============================================================ */
  var TRONCHI = { 152: 1, 159: 1 };
  function contorno(c, w) { c.lineWidth = w || 1.6; c.strokeStyle = "rgba(14,8,8,0.85)"; c.stroke(); }
  function gruppo(W0, sx, sy, visti) {
    var fila = [[sx, sy]], celle = [], n = 0;
    visti[sx + "," + sy] = 1;
    while (fila.length && n < 260) {
      var q = fila.pop(), id = W0.fg(q[0], q[1]);
      celle.push([q[0], q[1], id]); n++;
      for (var k = 0; k < 9; k++) {
        if (k === 4) continue;
        var nx = q[0] + (k % 3) - 1, ny = q[1] + Math.floor(k / 3) - 1;
        var kk = nx + "," + ny;
        if (visti[kk]) continue;
        var j = W0.fg(nx, ny);
        if (j && D[j] && D[j].intero) { visti[kk] = 1; fila.push([nx, ny]); }
      }
    }
    return celle;
  }
  function scatola(celle, filtro) {
    var o = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, n: 0, celle: [] };
    celle.forEach(function (q) {
      if (filtro && !filtro[q[2]]) return;
      o.n++; o.celle.push(q);
      if (q[0] < o.x0) o.x0 = q[0]; if (q[0] > o.x1) o.x1 = q[0];
      if (q[1] < o.y0) o.y0 = q[1]; if (q[1] > o.y1) o.y1 = q[1];
    });
    return o;
  }
  B.disegnaAlberi = function (c, camX, camY, vw, vh) {
    var W0 = P.W;
    if (!W0) return;
    var t = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1000;
    var tx0 = Math.floor(camX / TS) - 6, tx1 = Math.floor((camX + vw) / TS) + 6;
    var ty0 = Math.max(0, Math.floor(camY / TS) - 4), ty1 = Math.min(P.LH - 1, Math.floor((camY + vh) / TS) + 4);
    var visti = {};
    c.save();
    c.lineJoin = "round"; c.lineCap = "round";
    for (var tx = tx0; tx <= tx1; tx++) for (var ty = ty0; ty <= ty1; ty++) {
      var id = W0.fg(tx, ty);
      if (!id || !D[id] || !D[id].intero || visti[tx + "," + ty]) continue;
      var celle = gruppo(W0, tx, ty, visti);
      var tipi = {};
      celle.forEach(function (q) { tipi[q[2]] = 1; });
      var R = u.mulberry(Math.abs(celle[0][0] * 7919 + celle[0][1] * 31) % 2147483647 + 1);
      c.save();
      c.translate(-camX, -camY);
      if (tipi[152] || tipi[153]) alberoDente(c, celle, R);
      else if (tipi[159] || tipi[160]) alberoPalma(c, celle, R, t);
      else if (tipi[162]) alberoAbete(c, celle, R, t);
      else if (tipi[161]) alberoZucchero(c, celle, R, t);
      c.restore();
    }
    c.restore();
  };

  /* L'ALBERO-DENTE: un molare grande così, con le radici d'avorio
     che entrano in una gengiva rosa piantata nella terra */
  function alberoDente(c, celle, R) {
    var g = scatola(celle, { 152: 1 }), k = scatola(celle, { 153: 1 });
    var haGeng = g.n > 0, haCor = k.n > 0;
    var tc = haGeng ? (g.celle.filter(function (q) { return q[1] === g.y0; })[0][0] + 0.5) * TS : (k.x0 + k.x1 + 1) / 2 * TS;
    var terra = haGeng ? (g.y1 + 1) * TS : (k.y1 + 1) * TS;
    var L = haCor ? k.x0 * TS - 2 : tc - 40, Rr = haCor ? (k.x1 + 1) * TS + 2 : tc + 40;
    var T = haCor ? k.y0 * TS - 2 : terra - 60, Bc = haCor ? (k.y1 + 1) * TS : terra - TS * 3;
    var cw = Rr - L, cx = (L + Rr) / 2;
    /* le radici: due, storte, che si stringono andando giù */
    if (haGeng) {
      [-1, 1].forEach(function (s) {
        var ax = cx + s * cw * 0.22, bx = tc + s * 5 + (R() - 0.5) * 4, wt = Math.max(7, cw * 0.17);
        var gr = c.createLinearGradient(0, Bc, 0, terra);
        gr.addColorStop(0, "#e6dcc2"); gr.addColorStop(1, "#b39c72");
        c.fillStyle = gr;
        c.beginPath();
        c.moveTo(ax - wt, Bc - 4);
        c.bezierCurveTo(ax - wt + s * 2, (Bc + terra) / 2, bx - 4 - s * 6, terra - 18, bx - 3, terra);
        c.lineTo(bx + 3, terra);
        c.bezierCurveTo(bx + 4 - s * 6, terra - 18, ax + wt + s * 2, (Bc + terra) / 2, ax + wt, Bc - 4);
        c.closePath(); c.fill(); contorno(c, 1.4);
        c.strokeStyle = "rgba(255,250,235,0.45)"; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(ax - wt * 0.45, Bc); c.quadraticCurveTo(ax - wt * 0.3, (Bc + terra) / 2, bx - 1, terra - 10); c.stroke();
      });
      /* la gengiva: un monticello rosa, lucido */
      var gw = Math.max(26, cw * 0.55), gh = 16;
      var gg = c.createLinearGradient(0, terra - gh, 0, terra);
      gg.addColorStop(0, "#d8808c"); gg.addColorStop(1, "#8a3a48");
      c.fillStyle = gg;
      c.beginPath();
      c.moveTo(tc - gw / 2 - 6, terra + 2);
      c.bezierCurveTo(tc - gw / 2, terra - gh * 0.6, tc - gw * 0.2, terra - gh, tc, terra - gh * 0.8);
      c.bezierCurveTo(tc + gw * 0.2, terra - gh, tc + gw / 2, terra - gh * 0.6, tc + gw / 2 + 6, terra + 2);
      c.closePath(); c.fill(); contorno(c, 1.4);
      c.fillStyle = "rgba(255,225,230,0.5)";
      c.beginPath(); c.ellipse(tc - gw * 0.18, terra - gh * 0.62, gw * 0.16, 2.2, -0.2, 0, 6.3); c.fill();
    }
    if (!haCor) return;
    /* il molare: i fianchi gonfi, sopra due o tre cuspidi */
    var nc = cw > 90 ? 3 : 2, punte = [];
    for (var i = 0; i <= nc; i++) punte.push(L + cw * i / nc);
    var gr2 = c.createLinearGradient(0, T, 0, Bc);
    gr2.addColorStop(0, "#fffaf0"); gr2.addColorStop(0.6, "#efe6cf"); gr2.addColorStop(1, "#cdbf9c");
    c.fillStyle = gr2;
    c.beginPath();
    c.moveTo(L + cw * 0.12, Bc);
    c.bezierCurveTo(L - cw * 0.04, Bc - (Bc - T) * 0.35, L - cw * 0.02, T + 14, L + 4, T + 10);
    for (i = 0; i < nc; i++) {
      var a = punte[i], b = punte[i + 1], m = (a + b) / 2, alt = T - 4 - R() * 5;
      c.bezierCurveTo(a + (b - a) * 0.15, alt, m - (b - a) * 0.2, alt, m, alt + 2);
      if (i < nc - 1) c.bezierCurveTo(m + (b - a) * 0.25, alt, b - 4, T + 2, b, T + 9);
      else c.bezierCurveTo(m + (b - a) * 0.2, alt, Rr - 4, T + 2, Rr - 4, T + 10);
    }
    c.bezierCurveTo(Rr + cw * 0.02, T + 14, Rr + cw * 0.04, Bc - (Bc - T) * 0.35, Rr - cw * 0.12, Bc);
    c.quadraticCurveTo(cx, Bc + 8, L + cw * 0.12, Bc);
    c.closePath(); c.fill(); contorno(c, 2);
    /* la luce sullo smalto, i solchi fra le cuspidi */
    c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(L + cw * 0.16, T + 16); c.quadraticCurveTo(L + cw * 0.1, (T + Bc) / 2, L + cw * 0.18, Bc - 8); c.stroke();
    c.strokeStyle = "rgba(150,130,90,0.55)"; c.lineWidth = 1.4;
    for (i = 1; i < nc; i++) { c.beginPath(); c.moveTo(punte[i], T + 9); c.quadraticCurveTo(punte[i] + 3, T + 20, punte[i] - 2, T + 28); c.stroke(); }
    /* una carie, ogni tanto, o una crepa */
    if (R() < 0.45) {
      var px = L + cw * (0.35 + R() * 0.35), py = T + (Bc - T) * (0.35 + R() * 0.3);
      c.fillStyle = "#4a3418"; c.beginPath(); c.ellipse(px, py, 5 + R() * 3, 4 + R() * 2, R(), 0, 6.3); c.fill();
      c.fillStyle = "#1e1208"; c.beginPath(); c.ellipse(px, py, 2.4, 2, 0, 0, 6.3); c.fill();
    } else {
      c.strokeStyle = "rgba(110,90,60,0.6)"; c.lineWidth = 1;
      var qx = L + cw * (0.5 + R() * 0.3), qy = T + 12;
      c.beginPath(); c.moveTo(qx, qy); c.lineTo(qx - 4, qy + 9); c.lineTo(qx + 2, qy + 15); c.lineTo(qx - 1, qy + 24); c.stroke();
    }
  }

  /* LA PALMA DI CENERE: il tronco curvo ad anelli che si stringe, in
     cima un ciuffo di foglie lunghe che pendono e ondeggiano */
  function alberoPalma(c, celle, R, t) {
    var tr = scatola(celle, { 159: 1 }), fr = scatola(celle, { 160: 1 });
    var col = tr.celle.slice().sort(function (a, b) { return b[1] - a[1]; });
    var top;
    if (col.length) {
      var p0 = { x: (col[0][0] + 0.5) * TS, y: (col[0][1] + 1) * TS };
      var p2 = { x: (col[col.length - 1][0] + 0.5) * TS, y: col[col.length - 1][1] * TS + 4 };
      var p1 = { x: (col[Math.floor(col.length / 2)][0] + 0.5) * TS + (p2.x - p0.x) * 0.35, y: (p0.y + p2.y) / 2 };
      /* il tronco: la sagoma che si stringe, poi gli anelli */
      var N = 18, sx = [], dx = [], k;
      for (k = 0; k <= N; k++) {
        var s = k / N, x = (1 - s) * (1 - s) * p0.x + 2 * s * (1 - s) * p1.x + s * s * p2.x, y = (1 - s) * (1 - s) * p0.y + 2 * s * (1 - s) * p1.y + s * s * p2.y;
        var w = 7 - 3 * s + (s < 0.08 ? (0.08 - s) * 40 : 0);
        sx.push([x - w, y]); dx.push([x + w, y]);
      }
      var gr = c.createLinearGradient(p0.x - 8, 0, p0.x + 8, 0);
      gr.addColorStop(0, "#9a8a6c"); gr.addColorStop(0.55, "#7a6a52"); gr.addColorStop(1, "#4e4232");
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(sx[0][0], sx[0][1]);
      for (k = 1; k <= N; k++) c.lineTo(sx[k][0], sx[k][1]);
      for (k = N; k >= 0; k--) c.lineTo(dx[k][0], dx[k][1]);
      c.closePath(); c.fill(); contorno(c, 1.5);
      c.strokeStyle = "rgba(40,30,20,0.55)"; c.lineWidth = 1.2;
      for (k = 1; k < N; k++) {
        c.beginPath(); c.moveTo(sx[k][0] + 1, sx[k][1]); c.quadraticCurveTo((sx[k][0] + dx[k][0]) / 2, sx[k][1] + 3, dx[k][0] - 1, dx[k][1]); c.stroke();
      }
      top = p2;
    } else top = { x: (fr.x0 + fr.x1 + 1) / 2 * TS, y: (fr.y0 + 1) * TS };
    if (!fr.n) return;
    /* le noci di cenere */
    for (var n = 0; n < 3; n++) {
      c.fillStyle = n % 2 ? "#3a3228" : "#4a4034";
      c.beginPath(); c.arc(top.x - 5 + n * 5, top.y + 4 + (n % 2) * 3, 4, 0, 6.3); c.fill(); contorno(c, 1);
    }
    /* le foglie: una spina curva e le foglioline lungo i lati */
    var nf = 7, vento = Math.sin(t * 1.3 + top.x * 0.01) * 0.06;
    var lung = Math.max(52, (fr.x1 - fr.x0 + 1) * TS * 0.62);
    for (var f = 0; f < nf; f++) {
      var ang = -Math.PI / 2 + (f - (nf - 1) / 2) * 0.48 + (R() - 0.5) * 0.15 + vento;
      var L = lung * (0.8 + R() * 0.3), dir = Math.cos(ang) >= 0 ? 1 : -1;
      var pts = [];
      for (k = 0; k <= 10; k++) {
        var q = k / 10, a2 = ang + dir * q * q * 1.6 * Math.abs(Math.cos(ang) + 0.35);
        var px = top.x + Math.cos(ang) * L * q + Math.cos(a2) * 0, py = top.y + Math.sin(ang) * L * q * (1 - q * 0.6) + q * q * L * 0.55;
        pts.push([px, py]);
      }
      var gcol = f % 2 ? "#6e7d52" : "#5a6a42";
      c.fillStyle = gcol;
      for (k = 1; k < 10; k++) {
        var ax = pts[k][0], ay = pts[k][1], bx = pts[k + 1][0] - ax, by = pts[k + 1][1] - ay, ll = Math.sqrt(bx * bx + by * by) || 1;
        var nx = -by / ll, ny = bx / ll, fl = 11 * (1 - k / 12);
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + nx * fl + bx * 0.9, ay + ny * fl + by * 0.9 + 4); c.lineTo(ax + bx * 0.6, ay + by * 0.6); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - nx * fl + bx * 0.9, ay - ny * fl + by * 0.9 + 4); c.lineTo(ax + bx * 0.6, ay + by * 0.6); c.closePath(); c.fill();
      }
      c.strokeStyle = "#3a4428"; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (k = 1; k <= 10; k++) c.lineTo(pts[k][0], pts[k][1]);
      c.stroke();
    }
  }

  /* L'ABETE DI GHIACCIO: rami a piani, scuri e blu, con la neve di
     latte sopra e i ghiaccioli che pendono */
  function alberoAbete(c, celle, R, t) {
    var a = scatola(celle, { 162: 1 });
    var cima = a.celle.filter(function (q) { return q[1] === a.y0; });
    var cx = (cima.reduce(function (s, q) { return s + q[0]; }, 0) / cima.length + 0.5) * TS;
    var T = a.y0 * TS - 6, Bt = (a.y1 + 1) * TS + 4, H = Bt - T;
    var piani = Math.max(3, Math.min(6, Math.round(H / 46))), larg = Math.max(30, (a.x1 - a.x0 + 1) * TS / 2 + 8);
    var vento = Math.sin(t * 0.9 + cx * 0.02) * 1.5;
    for (var i = 0; i < piani; i++) {
      var s = i / piani, yb = Bt - H * s * 0.92, w = larg * (1 - s * 0.72), alto = H / piani * 1.55;
      var yt = yb - alto, sw = vento * s;
      /* il ramo: un triangolo con il bordo di sotto a festoni */
      var gr = c.createLinearGradient(0, yt, 0, yb);
      gr.addColorStop(0, "#3e6070"); gr.addColorStop(1, "#1c3240");
      c.fillStyle = gr;
      c.beginPath(); c.moveTo(cx + sw, yt);
      c.quadraticCurveTo(cx - w * 0.4 + sw, yt + alto * 0.5, cx - w, yb);
      var fes = Math.max(3, Math.round(w / 12));
      for (var f = 0; f < fes; f++) {
        var xa = cx - w + 2 * w * f / fes, xb = cx - w + 2 * w * (f + 1) / fes;
        c.quadraticCurveTo((xa + xb) / 2, yb - 7, xb, yb);
      }
      c.quadraticCurveTo(cx + w * 0.4 + sw, yt + alto * 0.5, cx + sw, yt);
      c.closePath(); c.fill(); contorno(c, 1.6);
      /* la neve sul ramo: una striscia ondulata sul lato di sopra */
      c.fillStyle = "#eef4f6";
      c.beginPath(); c.moveTo(cx + sw, yt - 1);
      c.quadraticCurveTo(cx - w * 0.35 + sw, yt + alto * 0.45, cx - w * 0.78, yb - alto * 0.12);
      c.quadraticCurveTo(cx - w * 0.5, yb - alto * 0.32, cx - w * 0.25 + sw, yt + alto * 0.55);
      c.quadraticCurveTo(cx + sw, yt + alto * 0.42, cx + w * 0.25 + sw, yt + alto * 0.6);
      c.quadraticCurveTo(cx + w * 0.55, yb - alto * 0.3, cx + w * 0.78, yb - alto * 0.12);
      c.quadraticCurveTo(cx + w * 0.35 + sw, yt + alto * 0.45, cx + sw, yt - 1);
      c.fill();
      c.fillStyle = "rgba(170,200,215,0.7)"; c.fillRect(cx - w * 0.3, yt + alto * 0.52, w * 0.6, 1.2);
      /* i ghiaccioli */
      c.fillStyle = "rgba(220,240,250,0.9)";
      for (f = 0; f < fes; f++) {
        if (R() < 0.45) continue;
        var gx = cx - w + 2 * w * (f + 0.5) / fes, gl = 4 + R() * 7;
        c.beginPath(); c.moveTo(gx - 2, yb - 3); c.lineTo(gx, yb + gl); c.lineTo(gx + 2, yb - 3); c.fill();
      }
    }
    /* la punta: un cristallo che luccica */
    c.fillStyle = "#f4fbff";
    c.beginPath(); c.moveTo(cx + vento, T - 10); c.lineTo(cx + 4 + vento, T); c.lineTo(cx + vento, T + 6); c.lineTo(cx - 4 + vento, T); c.closePath(); c.fill(); contorno(c, 1);
  }

  /* LO ZUCCHERO FILATO: una nuvola sola, gonfia, rosa e azzurra */
  function alberoZucchero(c, celle, R, t) {
    var z = scatola(celle, { 161: 1 });
    var L = z.x0 * TS, Rr = (z.x1 + 1) * TS, T = z.y0 * TS, Bz = (z.y1 + 1) * TS;
    var cx = (L + Rr) / 2, cy = (T + Bz) / 2, rx = (Rr - L) / 2 + 4, ry = (Bz - T) / 2 + 4;
    var palle = [], n = 11 + Math.floor(R() * 4), k;
    for (k = 0; k < n; k++) {
      var a = k / n * 6.283 + R() * 0.3, d = 0.55 + R() * 0.25;
      palle.push([cx + Math.cos(a) * rx * d * 0.8, cy + Math.sin(a) * ry * d * 0.75, Math.min(rx, ry) * (0.42 + R() * 0.18)]);
    }
    palle.push([cx, cy, Math.min(rx, ry) * 0.7]);
    var resp = 1 + Math.sin(t * 1.7 + cx) * 0.015;
    /* il bordo scuro, poi il rosa, poi la luce: come una nuvola di fumetto */
    c.fillStyle = "#8a4466";
    palle.forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], p[2] * resp + 2, 0, 6.3); c.fill(); });
    palle.forEach(function (p, i) {
      var g = c.createRadialGradient(p[0] - p[2] * 0.3, p[1] - p[2] * 0.4, 1, p[0], p[1], p[2] * resp);
      g.addColorStop(0, i % 4 === 0 ? "#d8ecff" : "#ffe2f0"); g.addColorStop(1, i % 4 === 0 ? "#8ab8e0" : "#e290b8");
      c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], p[2] * resp, 0, 6.3); c.fill();
    });
    c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 1.2;
    for (k = 0; k < 4; k++) {
      var sx = cx + (R() - 0.5) * rx, sy = cy + (R() - 0.5) * ry;
      c.beginPath(); c.arc(sx, sy, 4 + R() * 5, R() * 3, R() * 3 + 3); c.stroke();
    }
  }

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
