/* ============================================================
   LE TERRE — IL PLATFORM (piattaforme.js)
   Le terre erano una strada piatta: si camminava, e basta. Adesso
   la strada ha un sopra e un sotto. Ogni zona ha il suo pezzo di
   platform, scritto qui in chiaro come una mappa:

     sporgenze   assi, rami, lastre, passerelle, tubi: ci si sale da
                 sotto (si attraversano saltando) e ci si sta sopra
     blocchi     roba piena: un tronco, un muro, una colonna. Non si
                 attraversano: si scavalcano
     casse       come i blocchi, ma si spingono camminandoci contro.
                 Una cassa spinta in una buca la tappa
     buche       il terreno che manca. Chi ci cade perde una vita e
                 riparte dall'ultimo posto sicuro
     spine       ferri arrugginiti, rovi, vetri, cavi: fanno male
     molle       funghi, materassi, valvole: rimbalzano in alto
     mobili      piattaforme che vanno e vengono (di lato o su e giù)
     fragili     lastre che reggono un momento, poi cadono
     lumini      le candele nascoste in alto: chi ne prende una si
                 scalda (una vita, se ne manca una; se no inchiostro)

   IL TUTORIAL è la sabbia, ed è muto, come in certi giochi che
   insegnano senza parlare: il primo tronco si scavalca, la prima
   buca si salta, il primo muro è troppo alto e accanto c'è una
   cassa. Nessuna scritta: solo le orme di cenere di chi è passato
   prima, che fanno vedere la strada. Dentro il tutorial cadere non
   costa niente: si riparte da dove si era.

   La fisica è questa:
     · il salto è alto quanto tieni premuto (spazio, freccia su, W)
     · un attimo dopo il bordo si può ancora saltare (coyote time)
     · un salto premuto un attimo prima di toccare terra parte lo
       stesso quando si tocca (buffer)
   Le misure sono in pixel di mondo; l'altezza è sopra la linea della
   strada (la `fondo` della zona). Un salto pieno arriva a ~165, uno
   di corsa (Shift) copre ~600 di lato, un fungo lancia a ~370.
   ============================================================ */
(function (root) {
  "use strict";

  var M = root.MUSEO || (root.MUSEO = {});
  var T = M.TERRE;
  if (!T) return;

  var u = T.u;
  var hash = u.hash, fra = u.fra, t2 = u.t2;
  var doc = root.document;

  /* ---- i numeri della fisica ---------------------------------- */
  var PW = 17;              /* mezza larghezza dei piedi */
  var GRAV = 1900;          /* la gravità del mondo (mondo.js) */
  var SALTO = 790;          /* la spinta del salto (mondo.js) */
  var MOLLA = 1180;         /* il rimbalzo di un fungo */
  var COYOTE = 0.11;        /* quanto dopo il bordo si salta ancora */
  var BUFFER = 0.14;        /* quanto prima di toccare terra vale il salto */
  var TIENI_MIN = 0.16;     /* un tocco solo vale comunque un salto medio */
  var SPINTA = 175;         /* quanto si va piano spingendo una cassa */
  var GRADINO = 15;         /* un gradino così basso si sale camminando */

  /* ============================================================
     LE MAPPE — una per zona. x è il bordo sinistro, w la larghezza,
     h l'altezza della cima sopra la strada (disegnata per uno schermo
     alto 720: su uno più basso le altezze si stringono, vedi P.entra).

     Ogni mappa ha una strada per terra, che si fa sempre, e una strada
     di sopra: più difficile, e in cima c'è qualcosa (i lumini, e le
     COSE — oggetti persi che raccontano un pezzetto delle terre).
     Le QUINTE sono il disegno a cui le piattaforme si attaccano: il
     relitto, i tronchi, i muri, i tralicci. Non si toccano.

     Mai niente per terra davanti a una porta, a chi parla, o
     all'ingresso di una zona: lì si cammina e basta.
     ============================================================ */
  var LIVELLI = {

    /* ---- LA SABBIA: il tutorial, poi il relitto ---------------- */
    spiaggia: {
      stile: "spiaggia",
      tutorial: [620, 2960],
      orme: [
        /* il tronco: le orme saltano */
        { x0: 650, x1: 880, h: 120, tipo: "salto" },
        /* la prima buca */
        { x0: 905, x1: 1265, h: 150, tipo: "salto" },
        /* la cassa: si spinge fino al muro (orme e strisce per terra) */
        { x0: 1300, x1: 1545, h: 0, tipo: "spinta" },
        /* dalla cassa sul muro */
        { x0: 1500, x1: 1700, h: 250, tipo: "salto", da: 92, arrivo: 196 },
        /* le spine: si passa di sopra */
        { x0: 1850, x1: 1960, h: 140, tipo: "salto", arrivo: 96 },
        /* la buca larga: la zattera che va e viene */
        { x0: 2380, x1: 2560, h: 110, tipo: "salto", arrivo: 22 }
      ],
      quinte: [
        /* il relitto: la barca grande, arenata, con l'albero ancora su */
        { x: 3330, w: 600, h: 250, forma: "relitto" },
        /* lontano, un'altra, mezza sepolta */
        { x: 2200, w: 420, h: 150, forma: "relitto", par: 0.7 }
      ],
      blocchi: [
        { x: 740, w: 84, h: 52, forma: "tronco" },
        /* il gradino di macerie: si scavalca camminando, ma ferma la
           cassa — così non finisce nella prima buca */
        { x: 1250, w: 46, h: 14, forma: "maceria" },
        { x: 1640, w: 132, h: 196, forma: "lastrone" },
        /* il relitto comincia con la scialuppa rovesciata: il primo gradino */
        { x: 3040, w: 170, h: 80, forma: "barca" }
      ],
      casse: [
        { x: 1360, w: 92, h: 92 }
      ],
      buche: [
        { x: 1000, w: 170 },
        { x: 2460, w: 420 }
      ],
      spine: [
        { x: 1965, w: 255 },
        /* il ferro del relitto, sotto il ponte basso: chi cade dal ponte
           ci cade sopra, chi passa per terra lo salta */
        { x: 3250, w: 160 }
      ],
      sporgenze: [
        /* sopra il muro, un'asse che nel tutorial non serve: chi guarda
           in alto la trova */
        { x: 1500, w: 100, h: 330, forma: "asse" },
        { x: 1790, w: 124, h: 110, forma: "asse" },
        { x: 1895, w: 126, h: 96, forma: "asse" },
        { x: 2075, w: 116, h: 150, forma: "asse" },
        { x: 2235, w: 116, h: 100, forma: "asse" },
        /* IL RELITTO, che si legge da sinistra a destra come una scala:
           la scialuppa (80), il ponte di poppa (200), il ponte di mezzo
           (250), la crocetta (340), la coffa (440). Ogni gradino è un
           pezzo della barca, e niente si accavalla */
        { x: 3230, w: 200, h: 200, forma: "asse" },
        { x: 3470, w: 230, h: 250, forma: "asse" },
        { x: 3600, w: 90, h: 340, forma: "asse" },
        { x: 3700, w: 130, h: 440, forma: "albero" }
      ],
      mobili: [
        { x: 2605, w: 130, h: 22, ax: 145, ay: 0, per: 4.6, fase: 0, forma: "zattera" }
      ],
      molle: [
        /* il materasso buttato giù dalla barca: rimanda in alto */
        { x: 3880, w: 76, forma: "materasso" }
      ],
      lumini: [
        { x: 1706, h: 250 },
        { x: 2133, h: 205 },
        { x: 3110, h: 200 },
        { x: 3330, h: 300 },
        { x: 3585, h: 330 },
        { x: 3765, h: 520 },
        { x: 3918, h: 390 }
      ],
      cose: [
        { x: 1545, h: 330, tipo: "foto", testo: ["una foto di questa spiaggia. Il mare è blu, e c'è gente che ride.", "a photo of this beach. The sea is blue, and people are laughing."] },
        { x: 3780, h: 440, tipo: "conchiglia", testo: ["una conchiglia. Dentro, invece del mare, c'è il rumore della metro.", "a shell. Inside, instead of the sea, there is the sound of the metro."] }
      ]
    },

    /* ---- IL BOSCO ROSSO: i rami, i funghi, e la strada fra le chiome */
    bosco: {
      stile: "bosco",
      quinte: [
        { x: 1040, w: 120, forma: "tronco", par: 0.82, seme: 1 },
        { x: 1720, w: 150, forma: "tronco", par: 0.76, seme: 2 },
        { x: 2900, w: 130, forma: "tronco", par: 0.8, seme: 3 }
      ],
      sporgenze: [
        { x: 360, w: 210, h: 300, forma: "ramo", lato: -1 },
        { x: 640, w: 112, h: 100, forma: "ramo", lato: -1 },
        { x: 800, w: 124, h: 152, forma: "ramo", lato: 1 },
        { x: 1180, w: 140, h: 64, forma: "ramo", lato: 1 },
        { x: 1450, w: 140, h: 122, forma: "ramo", lato: -1 },
        { x: 1640, w: 142, h: 232, forma: "ramo", lato: -1 },
        /* le chiome: da qui si va in alto, ramo dopo ramo */
        { x: 1830, w: 164, h: 324, forma: "ramo", lato: -1 },
        { x: 2030, w: 150, h: 410, forma: "ramo", lato: -1 },
        { x: 2250, w: 140, h: 452, forma: "ramo", lato: 1 },
        { x: 2440, w: 150, h: 360, forma: "ramo", lato: 1 },
        { x: 2650, w: 150, h: 300, forma: "ramo", lato: 1 }
      ],
      molle: [
        { x: 430, w: 70, forma: "fungo" },
        { x: 2236, w: 64, forma: "fungo" },
        { x: 2660, w: 70, forma: "fungo" }
      ],
      spine: [
        { x: 700, w: 160 },
        { x: 1720, w: 90 },
        { x: 2310, w: 220 }
      ],
      buche: [
        { x: 1150, w: 200 }
      ],
      blocchi: [
        { x: 1010, w: 90, h: 58, forma: "ceppo" },
        { x: 2860, w: 100, h: 70, forma: "ceppo" }
      ],
      lumini: [
        { x: 470, h: 360 },
        { x: 1240, h: 170 },
        { x: 1910, h: 384 },
        { x: 2410, h: 120 },
        { x: 2515, h: 450 },
        { x: 2725, h: 392 }
      ],
      cose: [
        { x: 2320, h: 452, tipo: "dente", testo: ["un dente da latte, legato a un filo rosso. Qualcuno l'ha appeso perché lo trovassi.", "a baby tooth, tied to a red thread. Someone hung it here for you to find."] },
        { x: 2910, h: 70, tipo: "scarpa", testo: ["una scarpa da bambino, piena di muschio rosso. L'altra non c'è.", "a child's shoe, full of red moss. The other one is missing."] }
      ]
    },

    /* ---- LE ROVINE: colonne, architravi, lastre che cedono ----- */
    rovine: {
      stile: "rovine",
      quinte: [
        /* il muro del tempio, con gli archi: le lastre ci stanno appoggiate */
        { x: 1150, w: 560, h: 300, forma: "muro" },
        { x: 380, w: 300, h: 380, forma: "muro", par: 0.78 }
      ],
      blocchi: [
        { x: 420, w: 92, h: 118, forma: "colonna" },
        { x: 560, w: 80, h: 64, forma: "colonna" },
        { x: 1120, w: 84, h: 100, forma: "colonna" }
      ],
      buche: [
        { x: 760, w: 300 }
      ],
      fragili: [
        /* per terra: le lastre sulla buca */
        { x: 790, w: 88, h: 40 },
        { x: 905, w: 88, h: 72 },
        /* di sopra: le lastre del soffitto crollato, che reggono poco */
        { x: 650, w: 84, h: 290 },
        { x: 790, w: 84, h: 330 }
      ],
      sporgenze: [
        { x: 470, w: 90, h: 230, forma: "lastra" },
        { x: 960, w: 90, h: 300, forma: "lastra" },
        { x: 1180, w: 210, h: 186, forma: "architrave" },
        { x: 1380, w: 120, h: 140, forma: "lastra" },
        { x: 1470, w: 130, h: 254, forma: "lastra" },
        { x: 1580, w: 110, h: 370, forma: "architrave" }
      ],
      lumini: [
        { x: 466, h: 180 },
        { x: 830, h: 410 },
        { x: 1005, h: 370 },
        { x: 1286, h: 246 },
        { x: 1532, h: 314 }
      ],
      cose: [
        { x: 1250, h: 186, tipo: "occhio", testo: ["un occhio di vetro, di statua. Ti guarda anche da per terra.", "a glass eye from a statue. It looks at you even from the ground."] },
        { x: 1635, h: 370, tipo: "moneta", testo: ["una moneta con una faccia che non è di nessuno.", "a coin with a face that belongs to no one."] }
      ]
    },

    /* ---- LA CITTÀ: ponteggi, balconi, i panni stesi ------------- */
    citta: {
      stile: "citta",
      quinte: [
        /* i fili coi panni, da un balcone all'altro */
        { x: 1040, w: 270, h: 410, forma: "filo" },
        { x: 2420, w: 300, h: 430, forma: "filo" },
        { x: 4600, w: 420, h: 455, forma: "filo" }
      ],
      sporgenze: [
        { x: 900, w: 124, h: 112, forma: "ponteggio" },
        { x: 1040, w: 136, h: 222, forma: "ponteggio" },
        { x: 1180, w: 120, h: 330, forma: "balcone" },
        { x: 2010, w: 110, h: 300, forma: "ponteggio" },
        /* sopra la buca: dal ponteggio ai balconi */
        { x: 2300, w: 120, h: 130, forma: "ponteggio" },
        { x: 2470, w: 130, h: 240, forma: "balcone" },
        { x: 2650, w: 140, h: 330, forma: "balcone" },
        { x: 2830, w: 100, h: 170, forma: "ponteggio" },
        { x: 3420, w: 146, h: 262, forma: "balcone" },
        { x: 3600, w: 120, h: 380, forma: "balcone" },
        /* i ferri: un ponteggio sopra l'altro */
        { x: 3890, w: 90, h: 110, forma: "ponteggio" },
        { x: 4060, w: 110, h: 150, forma: "ponteggio" },
        { x: 4190, w: 110, h: 240, forma: "balcone" },
        /* in fondo, prima della scalinata: tre balconi in fila */
        { x: 4600, w: 120, h: 140, forma: "balcone" },
        { x: 4760, w: 120, h: 260, forma: "balcone" },
        { x: 4910, w: 110, h: 380, forma: "balcone" }
      ],
      blocchi: [
        { x: 1860, w: 112, h: 182, forma: "muretto" }
      ],
      casse: [
        { x: 1690, w: 86, h: 86 }
      ],
      buche: [
        { x: 2480, w: 180 }
      ],
      mobili: [
        { x: 3260, w: 120, h: 124, ax: 0, ay: 112, per: 5.2, fase: 1.1, forma: "montacarichi" }
      ],
      spine: [
        { x: 3960, w: 180 }
      ],
      lumini: [
        { x: 1106, h: 282 },
        { x: 1915, h: 242 },
        { x: 2065, h: 380 },
        { x: 2570, h: 150 },
        { x: 3492, h: 322 },
        { x: 4245, h: 320 },
        { x: 4820, h: 340 }
      ],
      cose: [
        { x: 1240, h: 330, tipo: "foto", testo: ["una foto di questa strada, piena di gente. Nessuno ha la lampadina al posto della testa.", "a photo of this street, full of people. Nobody has a light bulb for a head."] },
        { x: 2720, h: 330, tipo: "chiave", testo: ["una chiave piccola. In questa città non c'è una porta così piccola.", "a small key. There is no door this small in this city."] },
        { x: 3660, h: 380, tipo: "orologio", testo: ["un orologio da polso. Le lancette vanno all'indietro, piano.", "a wristwatch. The hands go backwards, slowly."] },
        { x: 4960, h: 380, tipo: "biglietto", testo: ["un biglietto per un treno che non passa più. È timbrato con la data di domani.", "a ticket for a train that no longer runs. It is stamped with tomorrow's date."] }
      ]
    },

    /* ---- IL PREINGRESSO: i tubi, prima della linea ------------- */
    preingresso: {
      stile: "fabbrica",
      quinte: [
        { x: 700, w: 200, h: 430, forma: "traliccio" },
        { x: 1000, w: 380, h: 380, forma: "tubi", par: 0.84 }
      ],
      sporgenze: [
        { x: 380, w: 150, h: 122, forma: "tubo" },
        { x: 560, w: 160, h: 232, forma: "tubo" },
        { x: 760, w: 120, h: 340, forma: "griglia" },
        { x: 960, w: 180, h: 150, forma: "griglia" },
        { x: 1170, w: 150, h: 262, forma: "griglia" }
      ],
      casse: [
        { x: 860, w: 84, h: 84 }
      ],
      spine: [
        { x: 1190, w: 120, forma: "ferro" }
      ],
      lumini: [
        { x: 640, h: 292 },
        { x: 1050, h: 210 },
        { x: 1245, h: 350 }
      ],
      cose: [
        { x: 820, h: 340, tipo: "divisa", testo: ["una divisa da agente, piccola come per un bambino. Il distintivo è senza numero.", "a guard's uniform, as small as a child's. The badge has no number."] }
      ]
    },

    /* ---- LE FABBRICHE: passerelle, ganci, latte che bolle ------ */
    fabbriche: {
      stile: "fabbrica",
      quinte: [
        { x: 1900, w: 200, h: 470, forma: "traliccio", par: 0.84 },
        { x: 3420, w: 680, h: 300, forma: "traliccio" },
        { x: 4900, w: 180, h: 440, forma: "traliccio", par: 0.84 }
      ],
      /* IL REPARTO È UN'ARENA. Le guardie sparano a raffiche e tengono
         la distanza; il caporeparto corre e mena. Si passa in tre modi,
         e il livello li offre tutti:
           · RIPARARSI — le casse e il cassone fermano le pallottole
           · STARE SOPRA — al centro di una passerella piena il colpo
             da sotto sbatte sulla grata; sul bordo no
           · PESTARE — dalle passerelle alte si cade in testa a chi sta
             sotto (una guardia è più alta di un salto da terra: bisogna
             essere saliti)
         Ogni posto di guardia ha la sua cassa davanti e la sua
         passerella sopra. */
      sporgenze: [
        /* il reparto delle balie: nessuno spara, si impara a salire */
        { x: 500, w: 260, h: 140, forma: "griglia" },
        { x: 820, w: 220, h: 262, forma: "griglia" },
        /* primo posto di guardia (2360, 2452, 2720): la passerella sopra
           la vasca di latte, dalla cassa; poi la seconda, da cui si pesta */
        { x: 2130, w: 340, h: 190, forma: "griglia" },
        { x: 2560, w: 260, h: 230, forma: "griglia" },
        /* secondo: dal cassone si sale a mezz'aria */
        { x: 3020, w: 260, h: 180, forma: "griglia" },
        /* la passerella alta: le guardie (3610, 3900) di sotto */
        { x: 3400, w: 340, h: 300, forma: "griglia" },
        { x: 3800, w: 300, h: 300, forma: "griglia" },
        { x: 4160, w: 180, h: 200, forma: "griglia" },
        /* l'ultimo: il secondo latte, e il trespolo sopra il caporeparto
           — il manganello arriva fin lì sotto, non più su */
        { x: 4460, w: 100, h: 150, forma: "griglia" },
        { x: 4650, w: 110, h: 160, forma: "griglia" },
        { x: 4800, w: 170, h: 250, forma: "griglia" }
      ],
      casse: [
        /* i ripari: una prima della vasca, una prima dell'ultimo posto */
        { x: 1990, w: 90, h: 90 },
        { x: 4250, w: 84, h: 84 }
      ],
      blocchi: [
        { x: 2900, w: 100, h: 120, forma: "cassone" }
      ],
      mobili: [
        { x: 1080, w: 110, h: 340, ax: 0, ay: 50, per: 5.0, fase: 0.6, forma: "gancio" },
        { x: 1500, w: 120, h: 140, ax: 0, ay: 120, per: 4.4, fase: 0, forma: "gancio" },
        { x: 1700, w: 120, h: 240, ax: 120, ay: 0, per: 5.0, fase: 2, forma: "gancio" }
      ],
      spine: [
        { x: 2200, w: 230, forma: "latte" },
        { x: 4570, w: 140, forma: "latte" }
      ],
      lumini: [
        { x: 925, h: 322 },
        { x: 1135, h: 440 },
        { x: 1760, h: 300 },
        { x: 2300, h: 290 },
        { x: 2690, h: 330 },
        { x: 3560, h: 390 },
        { x: 3950, h: 400 },
        { x: 4700, h: 240 },
        { x: 4880, h: 340 }
      ],
      cose: [
        { x: 900, h: 262, tipo: "guanto", testo: ["un guanto di gomma rosa, con sei dita.", "a pink rubber glove, with six fingers."] },
        { x: 3700, h: 300, tipo: "cartolina", testo: ["una cartolina delle fabbriche. Dietro c'è scritto: «qui si sta bene».", "a postcard of the factories. On the back: «it's nice here»."] }
      ]
    },

    /* ---- LUCIDUS CITY, LE FOGNE --------------------------------- */
    zoan_sottosuolo: {
      stile: "zoan",
      quinte: [
        { x: 760, w: 520, h: 420, forma: "tubi", par: 0.84 },
        { x: 3360, w: 620, h: 440, forma: "tubi", par: 0.84 }
      ],
      sporgenze: [
        { x: 600, w: 220, h: 120, forma: "tubo" },
        { x: 880, w: 180, h: 232, forma: "tubo" },
        { x: 1100, w: 140, h: 330, forma: "tubo" },
        /* un tubo attraversa la buca, basso */
        { x: 1540, w: 120, h: 96, forma: "tubo" },
        /* i posti alti sopra le lampadine (1980, 2980): da qui l'acqua
           scende loro addosso, e il vetro non arriva */
        { x: 1860, w: 160, h: 150, forma: "tubo" },
        { x: 2380, w: 160, h: 262, forma: "tubo" },
        { x: 2840, w: 180, h: 150, forma: "tubo" },
        { x: 2560, w: 140, h: 380, forma: "tubo" },
        { x: 3040, w: 270, h: 112, forma: "tubo" },
        /* la scala di tubi, in fondo */
        { x: 3420, w: 130, h: 180, forma: "tubo" },
        { x: 3600, w: 150, h: 300, forma: "tubo" },
        { x: 3800, w: 140, h: 400, forma: "tubo" }
      ],
      buche: [
        { x: 1500, w: 200 }
      ],
      mobili: [
        { x: 2200, w: 120, h: 130, ax: 0, ay: 100, per: 4.8, fase: 0.5, forma: "gabbia" }
      ],
      spine: [
        { x: 3100, w: 170, forma: "cavi" }
      ],
      lumini: [
        { x: 960, h: 292 },
        { x: 1600, h: 140 },
        { x: 2450, h: 322 },
        { x: 2630, h: 470 },
        { x: 3180, h: 172 },
        { x: 3675, h: 380 }
      ],
      cose: [
        { x: 1170, h: 330, tipo: "radio", testo: ["una radio accesa. Trasmette il rumore del mare, da molto lontano.", "a radio, switched on. It plays the sound of the sea, from far away."] },
        { x: 3870, h: 400, tipo: "lampadina", testo: ["una lampadina spenta. È ancora calda.", "a light bulb, switched off. It is still warm."] }
      ]
    },

    /* ---- LUCIDUS CITY, LA CITTÀ: dodicimila passi di tetti ----- */
    zoan_terra: {
      stile: "zoan",
      quinte: [
        { x: 3050, w: 560, h: 440, forma: "facciata", par: 0.86 },
        { x: 6600, w: 460, h: 420, forma: "facciata", par: 0.86 },
        { x: 11450, w: 560, h: 460, forma: "facciata", par: 0.86 }
      ],
      sporgenze: [
        { x: 900, w: 300, h: 150, forma: "passerella" },
        { x: 1150, w: 140, h: 272, forma: "passerella" },
        { x: 2400, w: 160, h: 302, forma: "passerella" },
        /* sopra la ronda del primo ragno meccanico: lui sta per terra,
           e da qui lo si pesta o lo si bagna */
        { x: 2620, w: 200, h: 200, forma: "passerella" },
        { x: 3000, w: 200, h: 140, forma: "passerella" },
        { x: 3260, w: 180, h: 260, forma: "passerella" },
        { x: 3500, w: 200, h: 360, forma: "passerella" },
        { x: 4980, w: 200, h: 140, forma: "passerella" },
        { x: 5400, w: 160, h: 122, forma: "passerella" },
        { x: 5620, w: 160, h: 232, forma: "passerella" },
        { x: 5860, w: 200, h: 332, forma: "passerella" },
        { x: 6100, w: 160, h: 222, forma: "passerella" },
        { x: 6500, w: 160, h: 150, forma: "tubo" },
        { x: 6720, w: 180, h: 270, forma: "passerella" },
        { x: 6960, w: 200, h: 380, forma: "passerella" },
        { x: 7460, w: 104, h: 112, forma: "tubo" },
        { x: 7640, w: 120, h: 142, forma: "tubo" },
        { x: 9450, w: 180, h: 200, forma: "passerella" },
        { x: 9700, w: 200, h: 300, forma: "passerella" },
        { x: 10480, w: 180, h: 322, forma: "passerella" },
        { x: 11000, w: 170, h: 332, forma: "passerella" },
        { x: 11300, w: 180, h: 260, forma: "passerella" },
        { x: 11560, w: 200, h: 360, forma: "passerella" },
        { x: 11820, w: 160, h: 150, forma: "passerella" }
      ],
      blocchi: [
        { x: 2100, w: 120, h: 120, forma: "cassone" },
        { x: 2220, w: 120, h: 222, forma: "cassone" }
      ],
      buche: [
        { x: 4100, w: 220 }
      ],
      mobili: [
        { x: 4150, w: 120, h: 160, ax: 100, ay: 0, per: 4.2, fase: 0, forma: "gabbia" },
        { x: 8300, w: 120, h: 140, ax: 160, ay: 0, per: 5.0, fase: 0.8, forma: "gabbia" },
        { x: 10300, w: 120, h: 150, ax: 0, ay: 130, per: 5.0, fase: 0, forma: "gabbia" }
      ],
      fragili: [
        { x: 8800, w: 100, h: 100 },
        { x: 8950, w: 100, h: 182 },
        { x: 9100, w: 100, h: 262 }
      ],
      spine: [
        { x: 7500, w: 200, forma: "cavi" }
      ],
      molle: [
        { x: 10940, w: 70, forma: "valvola" }
      ],
      lumini: [
        { x: 1220, h: 332 },
        { x: 2480, h: 362 },
        { x: 3380, h: 340 },
        { x: 4210, h: 240 },
        { x: 5960, h: 392 },
        { x: 7060, h: 470 },
        { x: 7700, h: 222 },
        { x: 8420, h: 250 },
        { x: 9150, h: 322 },
        { x: 10570, h: 382 },
        { x: 11085, h: 400 },
        { x: 11900, h: 230 }
      ],
      cose: [
        { x: 3600, h: 360, tipo: "occhiali", testo: ["un paio d'occhiali. Le lenti sono dipinte di nero.", "a pair of glasses. The lenses are painted black."] },
        { x: 9800, h: 300, tipo: "scarpa", testo: ["una scarpa rossa col tacco, lasciata sul bordo in punta di piedi, come per saltare.", "a red high-heeled shoe, left on the edge on its toe, as if about to jump."] },
        { x: 11660, h: 360, tipo: "lettera", testo: ["una lettera senza francobollo. C'è scritto solo: «torna».", "a letter with no stamp. It only says: «come back»."] }
      ]
    }
  };

  /* ============================================================
     GLI STILI — di che cosa è fatto il platform, zona per zona
     ============================================================ */
  var STILI = {
    spiaggia: {
      legno: ["#5a4634", "#3a2b1f", "#18110c"], pietra: ["#5c5650", "#3a3632", "#161412"],
      cima: "rgba(226,214,192,0.85)", tex: "cenere", luce: "255,186,120", buca: "6,5,5",
      spina: "ferro", raggio: "255,214,170", raggioA: 0.050,
      sporco: "sale", cola: "30,26,22", muro: "70,64,58"
    },
    bosco: {
      legno: ["#4a1a16", "#2a0d0c", "#0e0404"], pietra: ["#3a1e1a", "#241010", "#0c0505"],
      cima: "rgba(255,150,130,0.80)", tex: "corteccia", luce: "255,120,90", buca: "8,2,2",
      spina: "rovi", raggio: "255,140,110", raggioA: 0.055,
      sporco: "muschio", cola: "40,4,6", muro: "50,20,18"
    },
    rovine: {
      legno: ["#9a948a", "#6a655c", "#2a2724"], pietra: ["#a49e92", "#6e695f", "#2c2a26"],
      cima: "rgba(244,240,228,0.85)", tex: "marmo", luce: "255,206,150", buca: "6,6,6",
      spina: "vetri", raggio: "240,226,200", raggioA: 0.045,
      sporco: "polvere", cola: "40,36,30", muro: "120,112,100"
    },
    citta: {
      legno: ["#6a5038", "#463424", "#1c140c"], pietra: ["#7a5e48", "#4e3a2c", "#1e1610"],
      cima: "rgba(236,214,180,0.80)", tex: "mattoni", luce: "255,196,124", buca: "5,4,4",
      spina: "vetri", raggio: "255,210,160", raggioA: 0.045,
      sporco: "sangue", cola: "30,12,10", muro: "150,140,120", muroTex: "marmo"
    },
    fabbrica: {
      legno: ["#5a564c", "#3a3832", "#141410"], pietra: ["#5a5448", "#3a3630", "#14120e"],
      cima: "rgba(240,232,210,0.75)", tex: "metallo", luce: "255,226,170", buca: "4,4,4",
      spina: "latte", raggio: "255,240,210", raggioA: 0.050,
      sporco: "ruggine", cola: "50,24,10", muro: "60,56,48"
    },
    zoan: {
      legno: ["#3e4a52", "#262e34", "#0a0e10"], pietra: ["#3a4048", "#22282e", "#0a0c0e"],
      cima: "rgba(170,230,255,0.75)", tex: "metallo", luce: "140,220,255", buca: "2,4,4",
      spina: "cavi", raggio: "160,220,255", raggioA: 0.040,
      sporco: "neon", cola: "8,14,18", muro: "40,46,54"
    }
  };

  /* IN LIMBO (limbo.js) le cose su cui si salta sono sagome: quasi
     nere, con solo il filo di luce sul bordo di sopra, che è quello
     che fa capire dove si mettono i piedi */
  function limbo() { return !!(T.LIMBO && T.LIMBO.on()); }
  function inLimbo(st) {
    var o = {}, k;
    for (k in st) if (st.hasOwnProperty(k)) o[k] = st[k];
    o.legno = ["#2c2b29", "#151413", "#050505"];
    o.pietra = ["#302f2c", "#171615", "#060606"];
    o.cima = "rgba(214,212,202,0.62)";
    o.luce = "236,232,220";
    o.buca = "2,2,2";
    o.raggio = "236,234,226";
    o.raggioA = (st.raggioA || 0.05) * 1.6;
    return o;
  }

  /* ============================================================
     LO STATO — quello della zona in cui si è, e basta
     ============================================================ */
  var S = {
    id: null, liv: null, stile: null,
    sporgenze: [], blocchi: [], casse: [], buche: [], spine: [],
    molle: [], mobili: [], fragili: [], lumini: [], orme: [],
    quinte: [], cose: [], k: 1,
    su: null,           /* la superficie su cui si sta (o null: per aria) */
    buf: 0, coy: 0, tieni: 0,
    sicuro: 0,          /* l'ultimo posto dove si stava bene coi piedi */
    nero: 0,            /* il buio del ritorno, dopo una caduta */
    svT: 0,             /* un attimo fra una sventura e l'altra */
    lumT: 0, lumN: 0,   /* il segno dei lumini, in alto */
    briciole: [],
    tempo: 0,
    impatto: 0,
    pianoT: 0
  };

  /* i lumini presi si ricordano: sono pochi, e trovarli è il gioco */
  var CHIAVE = "terre_lumini";
  var presi = {};
  try { presi = JSON.parse(root.localStorage.getItem(CHIAVE) || "{}") || {}; } catch (e) { presi = {}; }
  function salvaPresi() { try { root.localStorage.setItem(CHIAVE, JSON.stringify(presi)); } catch (e) { } }
  var TOTALE = 0;
  (function () { for (var k in LIVELLI) if (LIVELLI.hasOwnProperty(k)) TOTALE += (LIVELLI[k].lumini || []).length; })();

  /* LE COSE: gli oggetti persi. Anche loro si ricordano */
  var CHIAVE_COSE = "terre_cose";
  var trovate = {};
  try { trovate = JSON.parse(root.localStorage.getItem(CHIAVE_COSE) || "{}") || {}; } catch (e) { trovate = {}; }
  function salvaTrovate() { try { root.localStorage.setItem(CHIAVE_COSE, JSON.stringify(trovate)); } catch (e) { } }
  var TOTALE_COSE = 0;
  (function () { for (var k in LIVELLI) if (LIVELLI.hasOwnProperty(k)) TOTALE_COSE += (LIVELLI[k].cose || []).length; })();
  function contaPresi() { var n = 0; for (var k in presi) if (presi.hasOwnProperty(k) && presi[k]) n++; return n; }
  function contaTrovate() { var n = 0; for (var k in trovate) if (trovate.hasOwnProperty(k) && trovate[k]) n++; return n; }

  function copia(a) {
    var out = [], i, k, o;
    for (i = 0; i < (a || []).length; i++) {
      o = {};
      for (k in a[i]) if (a[i].hasOwnProperty(k)) o[k] = a[i][k];
      out.push(o);
    }
    return out;
  }

  var P = T.PIATTA = {};
  P.LIVELLI = LIVELLI;
  P.STILI = STILI;

  P.attivo = function () { return S.liv ? P : null; };

  /* LE ALTEZZE SI STRINGONO. La camera non sale col coniglio: le mappe
     sono disegnate per uno schermo alto 720, e su uno più basso la
     strada di sopra finirebbe fuori dallo schermo. Allora si abbassa
     tutto insieme (mai i salti: diventa solo più facile). Le casse e i
     funghi restano come sono: sono cose, non posti. */
  function altezze(id) {
    var H = T.H(), m = T.zona && T.zona() && T.zona().mod;
    var fondo = (m && m.fondo) ? m.fondo(0) : H * 0.86;
    if (!isFinite(fondo)) fondo = H * 0.86;
    var k = fra((fondo - 140) / 470, 0.45, 1);
    S.k = k;
    if (k >= 0.999) return;
    var liste = [S.sporgenze, S.blocchi, S.mobili, S.fragili, S.lumini, S.cose], i, j;
    for (i = 0; i < liste.length; i++) {
      for (j = 0; j < liste[i].length; j++) {
        var o = liste[i][j];
        if (o.h != null) o.h = Math.round(o.h * k);
        if (o.ay) o.ay = Math.round(o.ay * k);
      }
    }
    for (j = 0; j < S.orme.length; j++) {
      var om = S.orme[j];
      om.h = Math.round(om.h * k);
      if (om.arrivo != null) om.arrivo = Math.round(om.arrivo * k);
      if (om.da != null) om.da = Math.round(om.da * k);
    }
    for (j = 0; j < S.quinte.length; j++) if (S.quinte[j].h) S.quinte[j].h = Math.round(S.quinte[j].h * k);
    void id;
  }

  /* entrare in una zona: si rifà tutto com'era (le casse tornano al
     loro posto, le lastre cadute tornano su) */
  P.entra = function (id) {
    var L = LIVELLI[id] || null;
    S.id = id; S.liv = L;
    S.stile = L ? (STILI[L.stile] || STILI.spiaggia) : null;
    S.stileL = S.stile ? inLimbo(S.stile) : null;
    S.su = null; S.buf = 0; S.coy = 0; S.tieni = 0;
    S.nero = 0; S.svT = 0; S.briciole.length = 0; S.impatto = 0;
    if (!L) return;
    S.sporgenze = copia(L.sporgenze);
    S.blocchi = copia(L.blocchi);
    S.casse = copia(L.casse);
    S.buche = copia(L.buche);
    S.spine = copia(L.spine);
    S.molle = copia(L.molle);
    S.mobili = copia(L.mobili);
    S.fragili = copia(L.fragili);
    S.orme = copia(L.orme);
    S.lumini = copia(L.lumini);
    S.quinte = copia(L.quinte);
    S.cose = copia(L.cose);
    altezze(id);
    var i;
    for (i = 0; i < S.casse.length; i++) { S.casse[i].alt = 0; S.casse[i].vy = 0; }
    for (i = 0; i < S.mobili.length; i++) { var mb = S.mobili[i]; mb.x0 = mb.x; mb.h0 = mb.h; mb.dx = 0; }
    for (i = 0; i < S.fragili.length; i++) { S.fragili[i].t = 0; S.fragili[i].via = false; S.fragili[i].giu = 0; S.fragili[i].ritorno = 0; }
    for (i = 0; i < S.molle.length; i++) { S.molle[i].h = S.molle[i].h || 30; S.molle[i].sch = 0; }
    for (i = 0; i < S.lumini.length; i++) {
      S.lumini[i].k = id + ":" + i;
      S.lumini[i].preso = !!presi[S.lumini[i].k];
      S.lumini[i].via = 0;
    }
    for (i = 0; i < S.cose.length; i++) {
      S.cose[i].k = id + ":" + S.cose[i].tipo + ":" + i;
      S.cose[i].presa = !!trovate[S.cose[i].k];
      S.cose[i].via = 0;
    }
    S.sicuro = T.g.x; S.sicuroAlt = 0;
    /* si entra coi piedi per terra: se l'ingresso cadesse in una buca
       (non succede, ma una mappa si cambia) ci si sposta al bordo */
    for (i = 0; i < S.buche.length; i++) {
      var b = S.buche[i];
      if (T.g.x > b.x - PW && T.g.x < b.x + b.w + PW) T.g.x = (T.g.x < b.x + b.w / 2) ? b.x - PW - 4 : b.x + b.w + PW + 4;
    }
  };

  /* ============================================================
     LE SUPERFICI
     ============================================================ */
  function copre(s, x, m) { return x + m > s.x && x - m < s.x + s.w; }

  /* il terreno manca? Ai bordi della buca i piedi tengono ancora un
     po' (i talloni sul bordo), e una cassa caduta dentro fa da ponte */
  function inBuca(x) {
    for (var i = 0; i < S.buche.length; i++) {
      var b = S.buche[i];
      if (x > b.x + PW * 0.6 && x < b.x + b.w - PW * 0.6) {
        for (var j = 0; j < S.casse.length; j++) {
          var c = S.casse[j];
          if (c.alt < -1 && copre(c, x, PW * 0.6)) return false;
        }
        return true;
      }
    }
    return false;
  }
  P.inBuca = inBuca;

  function cimaMobile(mb) { return mb.h; }

  /* tutte le superfici che stanno sotto i piedi in x, con la loro cima */
  function superfici(x, fn) {
    var i, s;
    if (!inBuca(x)) fn({ tipo: "terra" }, 0);
    for (i = 0; i < S.sporgenze.length; i++) { s = S.sporgenze[i]; if (copre(s, x, PW * 0.55)) fn(s, s.h); }
    for (i = 0; i < S.blocchi.length; i++) { s = S.blocchi[i]; if (copre(s, x, PW * 0.45)) fn(s, s.h); }
    for (i = 0; i < S.casse.length; i++) { s = S.casse[i]; if (copre(s, x, PW * 0.45)) fn(s, s.alt + s.h); }
    for (i = 0; i < S.mobili.length; i++) { s = S.mobili[i]; if (copre(s, x, PW * 0.55)) fn(s, cimaMobile(s)); }
    for (i = 0; i < S.fragili.length; i++) { s = S.fragili[i]; if (!s.via && copre(s, x, PW * 0.55)) fn(s, s.h); }
    for (i = 0; i < S.molle.length; i++) { s = S.molle[i]; if (copre(s, x, PW * 0.3)) fn(s, s.h); }
  }

  /* l'atterraggio: la cima più alta fra quelle che i piedi hanno
     attraversato scendendo (si passa da sotto, si sta sopra) */
  function sostegno(x, prima, dopo) {
    var best = null, bt = -1e9;
    superfici(x, function (s, top) {
      if (prima >= top - 3 && dopo <= top + 0.01 && top > bt) { bt = top; best = s; }
    });
    return best ? { s: best, top: bt } : null;
  }

  /* da fermi: c'è ancora qualcosa sotto i piedi? */
  function sotto(x, alt) {
    var best = null, bt = -1e9;
    superfici(x, function (s, top) {
      if (top <= alt + 4 && top >= alt - 10 && top > bt) { bt = top; best = s; }
    });
    return best ? { s: best, top: bt } : null;
  }

  /* IL RIPARO: un colpo all'altezza `h` (da terra) in `x` sbatte contro
     qualcosa? Blocchi e casse sono pieni; un'asse è piena solo nel suo
     spessore — sotto un'asse ci si ripara dai colpi che cadono, dietro
     una cassa da quelli che arrivano dritti (mondo.js, i proiettili) */
  P.riparo = function (x, h) {
    var i, s, top;
    if (!S.liv) return false;
    for (i = 0; i < S.blocchi.length; i++) {
      s = S.blocchi[i];
      if (x > s.x && x < s.x + s.w && h > 0 && h < s.h) return true;
    }
    for (i = 0; i < S.casse.length; i++) {
      s = S.casse[i];
      if (x > s.x && x < s.x + s.w && h > s.alt && h < s.alt + s.h) return true;
    }
    for (i = 0; i < S.sporgenze.length; i++) {
      s = S.sporgenze[i];
      if (x > s.x && x < s.x + s.w && h < s.h + 2 && h > s.h - 14) return true;
    }
    return false;
  };

  function solidi() { return S.blocchi.concat(S.casse); }
  function cimaSolido(s) { return s.alt != null ? s.alt + s.h : s.h; }

  /* ============================================================
     LE CASSE — si spingono, cadono, tappano le buche
     ============================================================ */
  function spingi(c, d) {
    if (!d) return 0;
    var nx = c.x + d, i, o;
    var m = (T.zona() && T.zona().mod) || {};
    var min = (m.minX != null ? m.minX : 60) + 4, max = (m.maxX != null ? m.maxX : ((m.lungo || 4000) - 60)) - 4;
    if (nx < min) nx = min;
    if (nx + c.w > max) nx = max - c.w;
    var tutti = solidi();
    for (i = 0; i < tutti.length; i++) {
      o = tutti[i];
      if (o === c) continue;
      var ob = o.alt != null ? o.alt : 0;
      /* solo chi sta alla stessa quota: una cassa caduta in buca non
         ferma niente, ci si passa sopra */
      if (ob + o.h <= c.alt + 2 || ob >= c.alt + c.h - 2) continue;
      if (d > 0 && c.x + c.w <= o.x + 1 && nx + c.w > o.x) nx = o.x - c.w;
      if (d < 0 && c.x >= o.x + o.w - 1 && nx < o.x + o.w) nx = o.x + o.w;
    }
    var mosso = nx - c.x;
    c.x = nx;
    if (Math.abs(mosso) > 0.5) c.striscia = (c.striscia || 0) + Math.abs(mosso);
    return mosso;
  }

  function passoCasse(dt) {
    for (var i = 0; i < S.casse.length; i++) {
      var c = S.casse[i];
      var centro = c.x + c.w / 2;
      /* sta su una buca? se la buca è abbastanza larga, ci cade dentro */
      var buca = null;
      for (var j = 0; j < S.buche.length; j++) {
        var b = S.buche[j];
        if (centro > b.x && centro < b.x + b.w && b.w >= c.w * 0.62) { buca = b; break; }
      }
      if (buca && c.alt > -c.h) {
        c.vy -= GRAV * dt;
        c.alt = Math.max(-c.h, c.alt + c.vy * dt);
        /* scivola dentro: il centro si mette nella buca */
        var bx = fra(c.x, buca.x - 2, buca.x + buca.w - c.w + 2);
        c.x += (bx - c.x) * Math.min(1, dt * 10);
        if (c.alt <= -c.h) {
          c.alt = -c.h; c.vy = 0;
          if (!c.tappa) { c.tappa = true; T.suono("atterra", 1); scuoti(0.5); polvere(centro, 0, 14); }
        }
      }
    }
  }

  /* ============================================================
     IL PASSO — chiamato da mondo.js
     ============================================================ */
  function aggiorna(dt) {
    var i, t = (S.tempo += dt);
    for (i = 0; i < S.mobili.length; i++) {
      var mb = S.mobili[i];
      var k = Math.sin(t * 6.2832 / (mb.per || 4) + (mb.fase || 0));
      var nx = mb.x0 + (mb.ax || 0) * k;
      mb.dx = nx - mb.x;
      mb.x = nx;
      mb.h = mb.h0 + (mb.ay || 0) * k;
    }
    for (i = 0; i < S.fragili.length; i++) {
      var f = S.fragili[i];
      if (f.via) {
        f.giu += dt * 520 + f.giu * dt * 2;
        f.ritorno -= dt;
        if (f.ritorno <= 0) { f.via = false; f.t = 0; f.giu = 0; }
      } else if (S.su === f) {
        f.t += dt;
        if (f.t > 0.62) {
          f.via = true; f.ritorno = 3.6; f.giu = 0;
          T.suono("atterra", 0.4);
          polvere(f.x + f.w / 2, f.h, 10);
        }
      } else if (f.t > 0) {
        f.t = Math.max(0, f.t - dt * 0.5);
      }
    }
    for (i = 0; i < S.molle.length; i++) if (S.molle[i].sch > 0) S.molle[i].sch = Math.max(0, S.molle[i].sch - dt * 3.2);
    passoCasse(dt);
    for (i = S.briciole.length - 1; i >= 0; i--) {
      var b = S.briciole[i];
      b.t += dt; b.x += b.vx * dt; b.h += b.vh * dt; b.vh -= 700 * dt;
      if (b.t > b.dur) S.briciole.splice(i, 1);
    }
    if (S.svT > 0) S.svT -= dt;
    if (S.nero > 0) S.nero = Math.max(0, S.nero - dt * 1.6);
    if (S.lumT > 0) S.lumT -= dt;
    if (S.coseT > 0) S.coseT -= dt;
    if (S.impatto > 0) S.impatto = Math.max(0, S.impatto - dt * 3);
  }

  P.orizzontale = function (G, xPrima, dt) {
    aggiorna(dt);
    /* chi sta su una piattaforma che va, va con lei */
    if (S.su && S.su.dx && !G.aria) G.x += S.su.dx;

    var tutti = solidi(), i, s, top, sinistra;
    S.spinge = null;
    for (i = 0; i < tutti.length; i++) {
      s = tutti[i];
      top = cimaSolido(s);
      if (G.alt >= top - 3) continue;                   /* gli si sta sopra */
      var fondoS = s.alt != null ? s.alt : 0;
      if (G.alt + 60 < fondoS) continue;                /* sta più su: ci si passa sotto */
      if (!(G.x + PW > s.x && G.x - PW < s.x + s.w)) continue;
      /* un gradino basso si sale camminando */
      if (!G.aria && top - G.alt <= GRADINO) { G.alt = top; S.su = s; continue; }
      sinistra = xPrima <= s.x + s.w / 2;
      var cassa = s.alt != null && s.alt > -1;
      if (cassa && !G.aria && Math.abs(G.vx) > 10) {
        /* spingere: la cassa va, il coniglio rallenta */
        if (sinistra && G.vx > 0) spingi(s, (G.x + PW) - s.x);
        if (!sinistra && G.vx < 0) spingi(s, (G.x - PW) - (s.x + s.w));
        S.spinge = s;
      }
      if (sinistra) G.x = Math.min(G.x, s.x - PW);
      else G.x = Math.max(G.x, s.x + s.w + PW);
      if (cassa) G.vx = fra(G.vx, -SPINTA, SPINTA);
      else G.vx = 0;
    }
  };

  P.chiediSalto = function () {
    S.buf = BUFFER;
  };

  P.verticale = function (G, dt) {
    S.buf -= dt; S.coy -= dt; S.tieni -= dt;
    var tasti = T.tasti || {};

    /* il salto: da terra, o un attimo dopo il bordo */
    if (S.buf > 0 && (!G.aria || S.coy > 0)) {
      G.vy = SALTO;
      G.aria = true;
      S.buf = 0; S.coy = 0;
      S.tieni = TIENI_MIN;
      S.su = null;
      T.suono("salto");
    }

    if (!G.aria) {
      /* coi piedi su qualcosa: lo si segue (le piattaforme che salgono
         e scendono, le lastre che tremano) */
      var su = sotto(G.x, G.alt);
      if (su) {
        G.alt = su.top;
        S.su = su.s;
        /* il posto sicuro: per terra lontano dai bordi, o su una cosa
           che sta ferma (un'asse, un muro) — non su quello che si
           muove, cade o rimbalza */
        if (su.s.tipo === "terra") {
          if (!vicinoPericolo(G.x)) { S.sicuro = G.x; S.sicuroAlt = 0; }
        } else if ((S.sporgenze.indexOf(su.s) >= 0 || S.blocchi.indexOf(su.s) >= 0) &&
          G.x > su.s.x + PW && G.x < su.s.x + su.s.w - PW) {
          S.sicuro = G.x; S.sicuroAlt = su.top;
        }
        if (S.molle.indexOf(su.s) >= 0) rimbalza(G, su.s);
      } else {
        /* sotto non c'è più niente: si cade, ma per un attimo si salta ancora */
        G.aria = true;
        G.vy = 0;
        S.coy = COYOTE;
        S.su = null;
      }
    }

    if (G.aria) {
      var g = GRAV;
      /* il salto lungo quanto il tasto: lasciato presto, si scende prima */
      if (G.vy > 0 && !tasti.salto && S.tieni <= 0) g *= 2.5;
      /* e si scende un filo più svelti di come si sale: pesa */
      if (G.vy < 0) g *= 1.15;
      G.vy = Math.max(-1500, G.vy - g * dt);
      var nuovo = G.alt + G.vy * dt;
      var sup = (G.vy <= 0) ? sostegno(G.x, G.alt, nuovo) : null;
      if (sup) {
        var forza = Math.min(1, Math.abs(G.vy) / 900);
        G.alt = sup.top;
        G.vy = 0;
        G.aria = false;
        S.su = sup.s;
        T.suono("atterra", forza);
        if (forza > 0.55) { polvere(G.x, sup.top, 6); S.impatto = forza; }
        if (S.molle.indexOf(sup.s) >= 0) rimbalza(G, sup.s);
      } else {
        G.alt = nuovo;
      }
    }

    /* il vuoto */
    if (G.alt < -Math.max(160, T.H() * 0.22)) sventura(G, "vuoto");

    /* le spine: fanno male se ci si passa coi piedi */
    if (G.alt < 26 && G.alt > -20) {
      for (var i = 0; i < S.spine.length; i++) {
        var sp = S.spine[i];
        if (G.x > sp.x + 8 && G.x < sp.x + sp.w - 8) { sventura(G, "spine", sp); break; }
      }
    }

    prendiLumini(G);
    trovaCose(G);
    segnaOrme(G);
  };

  function vicinoPericolo(x) {
    var i;
    for (i = 0; i < S.buche.length; i++) if (x > S.buche[i].x - 90 && x < S.buche[i].x + S.buche[i].w + 90) return true;
    for (i = 0; i < S.spine.length; i++) if (x > S.spine[i].x - 90 && x < S.spine[i].x + S.spine[i].w + 90) return true;
    return false;
  }

  function rimbalza(G, m) {
    G.vy = MOLLA;
    G.aria = true;
    S.su = null;
    S.tieni = 0.5;
    m.sch = 1;
    T.suono("salto");
    T.suono("atterra", 0.3);
  }

  function nelTutorial(x) {
    var tu = S.liv && S.liv.tutorial;
    return !!(tu && x >= tu[0] && x <= tu[1]);
  }

  /* cadere nel vuoto, o sulle spine */
  function sventura(G, tipo, sp) {
    if (S.svT > 0) return;
    if (T.morendo && T.morendo()) return;
    S.svT = 0.5;
    var tut = nelTutorial(G.x);
    if (tipo === "spine") {
      polvere(G.x, Math.max(0, G.alt), 8, "160,40,30");
      if (tut) {
        /* nel tutorial le spine non costano: si riparte da prima */
        riparti(G);
        T.suono("grido");
        return;
      }
      T.ferisci && T.ferisci(t2("le spine", "the thorns"));
      /* e si salta via, all'indietro */
      G.vy = 560; G.aria = true; S.su = null; S.tieni = 0.2;
      G.vx = (G.x < sp.x + sp.w / 2 ? -1 : 1) * 300;
      return;
    }
    /* il vuoto */
    if (!tut) T.ferisci && T.ferisci(t2("il vuoto", "the void"));
    else T.suono("grido");
    riparti(G);
  }

  function riparti(G) {
    S.nero = 1;
    G.x = S.sicuro;
    G.alt = S.sicuroAlt || 0; G.vy = 0; G.vx = 0; G.aria = false;
    S.su = null; S.buf = 0; S.coy = 0;
    /* se il posto sicuro era addosso a una cassa che nel frattempo è
       andata via, va bene lo stesso: è terra */
    if (!G.alt && inBuca(G.x)) {
      for (var i = 0; i < S.buche.length; i++) {
        var b = S.buche[i];
        if (G.x > b.x && G.x < b.x + b.w) G.x = b.x - PW - 6;
      }
    }
  }

  /* ---- i lumini ---- */
  function prendiLumini(G) {
    for (var i = 0; i < S.lumini.length; i++) {
      var l = S.lumini[i];
      if (l.preso) continue;
      if (Math.abs(G.x - l.x) < 32 && Math.abs(G.alt + 40 - l.h) < 56) {
        l.preso = true; l.via = 1;
        presi[l.k] = 1; salvaPresi();
        S.lumN = contaPresi(); S.lumT = 3.2;
        var curato = T.cura ? T.cura() : false;
        if (!curato && M.STATO && M.STATO.daiInchiostro) M.STATO.daiInchiostro(1);
        S.lumCura = curato;
        T.suono("presa");
        polvere(l.x, l.h, 16, "255,206,140");
      }
    }
  }

  /* ---- le cose: ci si arriva sopra, e si legge cos'è ---- */
  function trovaCose(G) {
    for (var i = 0; i < S.cose.length; i++) {
      var o = S.cose[i];
      if (o.presa) continue;
      if (Math.abs(G.x - o.x) < 36 && Math.abs(G.alt - o.h) < 34) {
        o.presa = true; o.via = 1;
        trovate[o.k] = 1; salvaTrovate();
        S.coseN = contaTrovate(); S.coseT = 4.2;
        var tt = o.testo || ["", ""];
        if (T.parla) T.parla(t2(tt[0], tt[1]), 4.2, o.x);
        T.suono("presa");
        polvere(o.x, o.h + 10, 10, S.stile ? S.stile.luce : "255,220,170");
      }
    }
  }

  /* ---- le orme: si spengono dopo che ci si è passati ---- */
  function segnaOrme(G) {
    for (var i = 0; i < S.orme.length; i++) {
      var o = S.orme[i];
      if (!o.fatto && G.x > o.x1 + 20) o.fatto = true;
      if (o.fatto) o.a = Math.max(0, (o.a == null ? 1 : o.a) - 0.02);
    }
  }

  function polvere(x, h, n, col) {
    for (var i = 0; i < n; i++) {
      S.briciole.push({
        x: x + (Math.random() - 0.5) * 30, h: h + Math.random() * 10,
        vx: (Math.random() - 0.5) * 220, vh: 80 + Math.random() * 220,
        t: 0, dur: 0.5 + Math.random() * 0.5, r: 1.2 + Math.random() * 2.2,
        col: col || "200,190,170"
      });
    }
  }
  var scossa = 0;
  function scuoti(k) { scossa = Math.max(scossa, k); }

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  function base() {
    var m = T.zona() && T.zona().mod;
    return (m && m.fondo) ? m.fondo(S.tempo) : T.H() * 0.86;
  }

  function grad(c, y0, y1, cols) {
    var g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, cols[0]);
    g.addColorStop(0.55, cols[1]);
    g.addColorStop(1, cols[2]);
    return g;
  }

  /* l'ombra che una cosa sospesa lascia per terra */
  function ombra(c, sx, w, b, h) {
    if (h <= 4) return;
    var a = Math.max(0.05, 0.34 - h / 1400);
    var r = w * 0.55 + h * 0.06;
    var g = c.createRadialGradient(sx + w / 2, b + 2, 2, sx + w / 2, b + 2, r);
    g.addColorStop(0, "rgba(0,0,0," + a.toFixed(3) + ")");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(sx + w / 2, b + 2, r, 8 + h * 0.012, 0, 0, 6.3);
    c.fill();
  }

  /* la luce di taglio sul bordo di sopra: è quello che fa leggere una
     piattaforma al primo sguardo, anche al buio */
  function filo(c, x, y, w, st) {
    /* sotto il filo, una riga d'ombra: stacca la cima dal fondale */
    c.fillStyle = "rgba(0,0,0,0.55)";
    c.fillRect(x, y + 2.5, w, 2);
    c.fillStyle = st.cima;
    c.fillRect(x, y, w, 2.5);
    c.save();
    c.globalCompositeOperation = "lighter";
    var g = c.createLinearGradient(0, y - 14, 0, y + 2);
    g.addColorStop(0, "rgba(" + st.luce + ",0)");
    g.addColorStop(1, "rgba(" + st.luce + ",0.20)");
    c.fillStyle = g;
    c.fillRect(x, y - 14, w, 16);
    c.fillStyle = "rgba(" + st.luce + ",0.45)";
    c.fillRect(x + 2, y, w - 4, 1);
    c.restore();
  }

  function texture(c, nome, x, y, w, h, a) {
    if (!T.materia || !T.materia.stendi) return;
    T.materia.stendi(c, nome, x, y, w, h, { cx: T.cam.x, a: a == null ? 0.5 : a, sc: 0.5 });
  }

  /* ---- una corda o una catena dall'alto ---- */
  function corda(c, x, y, catena, t, seme) {
    var sw = Math.sin(t * 0.8 + seme) * 2;
    if (catena) {
      c.strokeStyle = "rgba(30,28,26,0.95)";
      c.lineWidth = 2.2;
      for (var yy = y; yy > -20; yy -= 12) {
        c.beginPath();
        c.ellipse(x + sw * (1 - yy / y), yy - 6, 2.6, 6, 0, 0, 6.3);
        c.stroke();
      }
    } else {
      c.strokeStyle = "rgba(48,36,26,0.9)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + sw, y * 0.5, x + sw * 2, -10);
      c.stroke();
    }
  }

  function palo(c, x, y0, y1, col, w) {
    c.fillStyle = col;
    c.fillRect(x - (w || 4) / 2, y0, w || 4, y1 - y0);
  }

  /* ============================================================
     LA RIFINITURA — quello che fa sembrare una cosa vera
     Ogni pezzo del platform, dopo il suo disegno, passa di qui: il
     contorno scuro che lo stacca dal fondale, l'ombra sotto, le
     colature dall'alto, le schegge sul bordo, e lo sporco della sua
     zona (il sale della spiaggia, il muschio rosso del bosco, la
     polvere delle rovine, il sangue della città, la ruggine delle
     fabbriche, il neon di Lucidus City). La luce viene da sinistra,
     dall'alto: il lato destro sta sempre un po' più al buio.
     ============================================================ */
  function rifinisci(c, x, y, w, h, st, seme, o) {
    o = o || {};
    if (w < 4 || h < 2) return;
    var i, k;
    c.save();
    /* il lato in ombra e il fondo che si scurisce */
    var lg = c.createLinearGradient(x, 0, x + w, 0);
    lg.addColorStop(0, "rgba(255,255,255,0.06)");
    lg.addColorStop(0.55, "rgba(0,0,0,0)");
    lg.addColorStop(1, "rgba(0,0,0,0.38)");
    c.fillStyle = lg;
    c.fillRect(x, y, w, h);
    var vg = c.createLinearGradient(0, y, 0, y + h);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(0.7, "rgba(0,0,0,0.05)");
    vg.addColorStop(1, "rgba(0,0,0,0.42)");
    c.fillStyle = vg;
    c.fillRect(x, y, w, h);
    /* le colature: righe scure che scendono dal bordo, irregolari */
    var nc = Math.max(1, Math.floor(w / 34));
    for (i = 0; i < nc; i++) {
      var cx0 = x + 4 + hash(seme + i * 3.7) * (w - 8);
      var lung = h * (0.25 + hash(seme + i * 1.9) * 0.7);
      var cg = c.createLinearGradient(0, y, 0, y + lung);
      cg.addColorStop(0, "rgba(" + (st.cola || "10,8,6") + ",0.38)");
      cg.addColorStop(1, "rgba(" + (st.cola || "10,8,6") + ",0)");
      c.fillStyle = cg;
      c.fillRect(cx0, y + 2, 1 + hash(seme + i) * 2.4, lung);
    }
    /* le schegge sul bordo di sopra: piccoli morsi scuri */
    if (!o.liscio) {
      c.fillStyle = "rgba(0,0,0,0.55)";
      var ns = Math.floor(w / 26);
      for (i = 0; i < ns; i++) {
        var px = x + 3 + hash(seme * 1.3 + i * 5.1) * (w - 6);
        var pw = 2 + hash(seme + i * 2.2) * 6;
        c.beginPath(); c.moveTo(px, y); c.lineTo(px + pw, y); c.lineTo(px + pw * 0.4, y + 2 + hash(i + seme) * 4); c.closePath(); c.fill();
      }
    }
    /* lo sporco della zona */
    var sp = st.sporco;
    if (sp === "muschio" || sp === "sale") {
      /* in cima: cuscinetti che debordano e pendono */
      var col = sp === "muschio" ? "120,14,18" : "214,206,190";
      for (i = 0; i < Math.floor(w / 9); i++) {
        k = hash(seme + i * 7.7);
        if (k < 0.35) continue;
        var mx = x + (i + hash(i + seme)) * 9;
        c.fillStyle = "rgba(" + col + "," + (0.35 + k * 0.4).toFixed(2) + ")";
        c.beginPath(); c.ellipse(mx, y + 1.5, 3 + k * 4, 1.6 + k * 1.6, 0, 0, 6.3); c.fill();
        if (sp === "muschio" && k > 0.8) {
          c.strokeStyle = "rgba(" + col + ",0.55)"; c.lineWidth = 1;
          c.beginPath(); c.moveTo(mx, y + 2); c.quadraticCurveTo(mx + 2, y + 10, mx - 1, y + 8 + k * 16); c.stroke();
        }
      }
    } else if (sp === "sangue") {
      for (i = 0; i < 2; i++) {
        if (hash(seme + i * 9.3) < 0.5) continue;
        var bx = x + 6 + hash(seme + i * 4.4) * (w - 12);
        var bl = 6 + hash(seme + i) * Math.min(40, h * 0.8);
        c.strokeStyle = "rgba(112,10,14,0.75)"; c.lineWidth = 1.6 + hash(i + seme) * 1.6;
        c.beginPath(); c.moveTo(bx, y + 1); c.lineTo(bx, y + bl); c.stroke();
        c.fillStyle = "rgba(112,10,14,0.85)";
        c.beginPath(); c.arc(bx, y + bl, 1.8, 0, 6.3); c.fill();
      }
    } else if (sp === "ruggine") {
      for (i = 0; i < Math.max(1, Math.floor(w / 50)); i++) {
        var rx = x + hash(seme + i * 6.1) * w;
        var rg = c.createLinearGradient(0, y, 0, y + h);
        rg.addColorStop(0, "rgba(150,64,24,0.45)"); rg.addColorStop(1, "rgba(150,64,24,0)");
        c.fillStyle = rg;
        c.fillRect(rx, y, 3 + hash(i + seme) * 6, h);
      }
    } else if (sp === "polvere") {
      c.fillStyle = "rgba(230,222,206,0.18)";
      c.fillRect(x + 2, y + 1, w - 4, 2.5);
    } else if (sp === "neon") {
      /* sotto, la luce di Lucidus City che sbatte sul metallo */
      c.globalCompositeOperation = "lighter";
      var ng = c.createLinearGradient(0, y + h - 4, 0, y + h + 2);
      ng.addColorStop(0, "rgba(" + st.luce + ",0)"); ng.addColorStop(1, "rgba(" + st.luce + ",0.30)");
      c.fillStyle = ng;
      c.fillRect(x, y + h - 4, w, 6);
      c.globalCompositeOperation = "source-over";
    }
    /* il contorno: una riga scura, che stacca la sagoma dal fondale */
    c.strokeStyle = "rgba(0,0,0,0.6)";
    c.lineWidth = 1.2;
    c.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
    c.restore();
  }

  /* L'OMBRA DI CONTATTO: dove una cosa tocca terra il buio si stringe */
  function contatto(c, x, w, b) {
    var g = c.createLinearGradient(0, b - 10, 0, b + 4);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.55)");
    c.fillStyle = g;
    c.fillRect(x - 3, b - 10, w + 6, 14);
    var r = c.createRadialGradient(x + w / 2, b + 1, 2, x + w / 2, b + 1, w * 0.7 + 10);
    r.addColorStop(0, "rgba(0,0,0,0.35)"); r.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = r;
    c.beginPath(); c.ellipse(x + w / 2, b + 1, w * 0.7 + 10, 7, 0, 0, 6.3); c.fill();
  }

  /* I SOSTEGNI. Niente sta su per magia: un'asse ha i suoi pali
     piantati per terra (o dentro la buca, giù nel buio), una
     passerella le sue colonne di ferro coi tiranti in croce. Prima
     molte cose pendevano da corde che salivano nel nulla */
  function puntelli(c, sx, w, y, b, st, ferro, seme) {
    if (b - y < 18) return;
    var xs = w > 150 ? [sx + 12, sx + w * 0.5, sx + w - 12] : [sx + 12, sx + w - 12];
    var i, x;
    var pw = ferro ? 9 : 7;
    for (i = 0; i < xs.length; i++) {
      x = xs[i] + (hash(seme + i) - 0.5) * 4;
      var g = c.createLinearGradient(x - pw / 2, 0, x + pw / 2, 0);
      g.addColorStop(0, ferro ? st.pietra[0] : st.legno[0]);
      g.addColorStop(0.5, ferro ? st.pietra[1] : st.legno[1]);
      g.addColorStop(1, ferro ? st.pietra[2] : st.legno[2]);
      c.fillStyle = g;
      c.fillRect(x - pw / 2, y + 4, pw, b - y - 2);
      if (ferro) {
        /* la trave a doppia T: le ali, e i bulloni ogni tanto */
        c.fillStyle = "rgba(0,0,0,0.5)";
        c.fillRect(x - 1, y + 4, 2, b - y - 2);
        c.fillStyle = "rgba(220,220,210,0.22)";
        for (var r = y + 16; r < b - 6; r += 38) { c.fillRect(x - pw / 2 + 1, r, 2, 2); c.fillRect(x + pw / 2 - 3, r, 2, 2); }
      } else {
        c.fillStyle = "rgba(0,0,0,0.35)";
        for (var n = y + 20; n < b - 8; n += 24 + hash(seme + n) * 20) c.fillRect(x - pw / 2, n, pw, 1);
      }
      /* il piede: un sasso, o la piastra */
      c.fillStyle = ferro ? "rgba(30,30,28,0.95)" : "rgba(40,34,28,0.95)";
      c.fillRect(x - pw, b - 4, pw * 2, 5);
    }
    /* le croci fra un palo e l'altro, se è alto abbastanza */
    if (b - y > 80) {
      c.strokeStyle = ferro ? "rgba(36,36,34,0.9)" : "rgba(44,32,22,0.9)";
      c.lineWidth = ferro ? 2.2 : 3;
      for (i = 0; i < xs.length - 1; i++) {
        var a = xs[i], z = xs[i + 1], h0 = y + 10, h1 = Math.min(b - 6, y + 10 + (z - a) * 1.1);
        c.beginPath();
        c.moveTo(a, h0); c.lineTo(z, h1);
        if (ferro) { c.moveTo(z, h0); c.lineTo(a, h1); }
        c.stroke();
        if (b - h1 > 90) {
          c.beginPath();
          c.moveTo(a, h1); c.lineTo(z, Math.min(b - 6, h1 + (z - a) * 1.1));
          if (ferro) { c.moveTo(z, h1); c.lineTo(a, Math.min(b - 6, h1 + (z - a) * 1.1)); }
          c.stroke();
        }
      }
    }
    contatto(c, sx + 4, w - 8, b);
  }

  /* il pezzo di muro dietro un balcone: un balcone senza casa non c'è */
  function muroDietro(c, sx, w, y, b, st, seme) {
    var x0 = sx - 18, ww = w + 36, top = y - 70;
    var g = c.createLinearGradient(0, top, 0, b);
    g.addColorStop(0, "rgba(" + (st.muro || "70,56,44") + ",0.0)");
    g.addColorStop(0.18, "rgba(" + (st.muro || "70,56,44") + ",0.92)");
    g.addColorStop(1, "rgba(" + (st.muro || "70,56,44") + ",0.96)");
    c.fillStyle = g;
    c.fillRect(x0, top, ww, b - top);
    texture(c, st.muroTex || "intonaco", x0, top + 10, ww, b - top - 10, 0.7);
    if (st.muroTex) texture(c, "intonaco", x0, b - (b - top) * 0.35, ww, (b - top) * 0.35, 0.45);
    /* la porta-finestra da cui si esce sul balcone, buia */
    var fw = Math.min(54, w * 0.42), fx = sx + w / 2 - fw / 2;
    c.fillStyle = "rgba(6,5,6,0.92)";
    c.fillRect(fx, y - 62, fw, 60);
    if (hash(seme) > 0.55) {
      c.fillStyle = "rgba(236,180,110,0.16)";
      c.fillRect(fx + 3, y - 58, fw - 6, 54);
    }
    c.strokeStyle = "rgba(200,190,170,0.25)"; c.lineWidth = 2;
    c.strokeRect(fx, y - 62, fw, 60);
    /* i piani sotto: una finestra murata, un tubo che scende */
    if (b - y > 120) {
      c.fillStyle = "rgba(0,0,0,0.45)";
      c.fillRect(fx + 4, y + 50, fw - 8, Math.min(60, b - y - 70));
    }
    c.fillStyle = "rgba(30,26,22,0.8)";
    c.fillRect(x0 + 6, top + 20, 4, b - top - 20);
    rifinisci(c, x0, top + 14, ww, b - top - 14, st, seme + 5, { liscio: true });
    contatto(c, x0, ww, b);
  }

  /* ---- le sporgenze ---- */
  function disegnaSporgenza(c, s, sx, b, t, st, cimaY, mobile) {
    var y = cimaY, w = s.w, forma = s.forma || "asse", i;
    var spess = 14;
    switch (forma) {
      case "ramo": {
        /* il ramo esce da un tronco: il tronco sta dal lato `lato` */
        var lato = s.lato || 1;
        var tx = lato > 0 ? sx + w + 18 : sx - 18;
        var tg = c.createLinearGradient(tx - 26, 0, tx + 26, 0);
        tg.addColorStop(0, "#0c0303"); tg.addColorStop(0.5, st.legno[1]); tg.addColorStop(1, "#0c0303");
        c.fillStyle = tg;
        c.beginPath();
        c.moveTo(tx - 22, b + 4); c.lineTo(tx - 16, -10); c.lineTo(tx + 16, -10); c.lineTo(tx + 24, b + 4);
        c.closePath(); c.fill();
        texture(c, "corteccia", tx - 22, 0, 46, b, 0.55);
        /* il ramo: spesso al tronco, sottile in punta */
        var x0 = lato > 0 ? sx + w + 6 : sx - 6, x1 = lato > 0 ? sx - 6 : sx + w + 6;
        c.fillStyle = grad(c, y - 4, y + 22, st.legno);
        c.beginPath();
        c.moveTo(x0, y - 2);
        c.quadraticCurveTo((x0 + x1) / 2, y - 4, x1, y);
        c.quadraticCurveTo((x0 + x1) / 2, y + 8, x0, y + 24);
        c.closePath(); c.fill();
        texture(c, "corteccia", Math.min(x0, x1), y - 4, w + 12, 28, 0.45);
        filo(c, sx, y - 2, w, st);
        /* le foglie rosse e i rametti */
        for (i = 0; i < 6; i++) {
          var fx = sx + hash(s.x + i) * w, fy = y + 6 + hash(s.x * 2 + i) * 14;
          c.strokeStyle = "rgba(20,6,6,0.9)"; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + (hash(i + s.x) - 0.5) * 30, fy + 18 + hash(i) * 20); c.stroke();
          c.fillStyle = "rgba(" + (120 + Math.floor(hash(i * 3 + s.x) * 80)) + ",18,20,0.85)";
          c.beginPath(); c.ellipse(fx + (hash(i + s.x) - 0.5) * 30, fy + 20 + hash(i) * 20, 5, 3, hash(i) * 3, 0, 6.3); c.fill();
        }
        return;
      }
      case "architrave":
      case "lastra": {
        spess = forma === "architrave" ? 30 : 18;
        /* la colonna spezzata che la regge */
        if (b - y > 30) {
          var cw = forma === "architrave" ? 34 : 26;
          var cxs = [sx + w * 0.18, sx + w * 0.82];
          for (i = 0; i < (forma === "architrave" ? 2 : 1); i++) {
            var px = forma === "architrave" ? cxs[i] : sx + w * 0.5;
            c.fillStyle = grad(c, y, b, st.pietra);
            c.fillRect(px - cw / 2, y + spess - 2, cw, b - y - spess + 2);
            texture(c, "marmo", px - cw / 2, y + spess, cw, b - y - spess, 0.5);
            c.fillStyle = "rgba(0,0,0,0.25)";
            for (var sc = 0; sc < 4; sc++) c.fillRect(px - cw / 2 + 4 + sc * (cw - 8) / 3, y + spess, 2, b - y - spess);
            rifinisci(c, px - cw / 2, y + spess, cw, b - y - spess, st, s.x + i * 7, { liscio: true });
            contatto(c, px - cw / 2, cw, b);
          }
        }
        c.fillStyle = grad(c, y, y + spess, st.pietra);
        c.beginPath();
        c.moveTo(sx + 4, y); c.lineTo(sx + w - 6, y); c.lineTo(sx + w, y + 6);
        c.lineTo(sx + w - 3, y + spess); c.lineTo(sx + 2, y + spess); c.lineTo(sx, y + 5);
        c.closePath(); c.fill();
        texture(c, "marmo", sx, y, w, spess, 0.6);
        rifinisci(c, sx, y, w, spess, st, s.x);
        filo(c, sx + 3, y, w - 8, st);
        return;
      }
      case "tubo": {
        var r = 11;
        /* le selle di ferro che lo tengono, piantate per terra */
        if (!mobile) puntelli(c, sx + 10, w - 20, y + 2 * r - 2, b, st, true, s.x + 4);
        var pg = c.createLinearGradient(0, y - 1, 0, y + 2 * r);
        pg.addColorStop(0, st.legno[0]); pg.addColorStop(0.35, "rgba(200,210,214,0.55)");
        pg.addColorStop(0.5, st.legno[1]); pg.addColorStop(1, st.legno[2]);
        c.fillStyle = pg;
        c.fillRect(sx, y, w, 2 * r);
        texture(c, "metallo", sx, y, w, 2 * r, 0.5);
        /* le flange e i bulloni */
        for (i = 0; i <= Math.floor(w / 70); i++) {
          var fx2 = sx + 6 + i * 70;
          if (fx2 > sx + w - 6) fx2 = sx + w - 8;
          c.fillStyle = st.legno[2];
          c.fillRect(fx2 - 3, y - 3, 7, 2 * r + 6);
          c.fillStyle = "rgba(220,226,230,0.25)";
          c.fillRect(fx2 - 3, y - 3, 7, 2);
        }
        /* il gomito che piega giù da un capo e va sotto terra */
        var up = sx + w - 14;
        c.fillStyle = grad(c, y, b, [st.legno[1], st.legno[0], st.legno[2]]);
        c.fillRect(up - 8, y + r, 16, b - y - r);
        c.fillStyle = "rgba(0,0,0,0.35)";
        c.fillRect(up + 3, y + r, 5, b - y - r);
        rifinisci(c, sx, y, w, 2 * r, st, s.x, { liscio: true });
        /* la goccia che cade */
        var gk = (t * 0.6 + hash(s.x)) % 1;
        c.fillStyle = "rgba(160,200,210,0.5)";
        c.beginPath(); c.arc(sx + w * 0.4, y + 2 * r + gk * (b - y - 2 * r), 1.8, 0, 6.3); c.fill();
        filo(c, sx, y, w, st);
        return;
      }
      case "griglia":
      case "passerella": {
        spess = 10;
        /* le colonne di ferro coi tiranti in croce: la passerella sta in
           piedi da sé, come quelle vere dei reparti */
        if (!mobile) puntelli(c, sx, w, y + spess, b, st, true, s.x);
        /* il parapetto */
        c.strokeStyle = "rgba(40,40,36,0.95)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(sx, y - 26); c.lineTo(sx + w, y - 26); c.stroke();
        for (i = 0; i <= w; i += 26) { c.beginPath(); c.moveTo(sx + i, y); c.lineTo(sx + i, y - 26); c.stroke(); }
        c.fillStyle = grad(c, y, y + spess, st.legno);
        c.fillRect(sx, y, w, spess);
        /* la grata: si vede attraverso */
        c.fillStyle = "rgba(0,0,0,0.45)";
        for (i = 4; i < w - 4; i += 8) c.fillRect(sx + i, y + 2, 4, spess - 4);
        texture(c, "metallo", sx, y, w, spess, 0.55);
        rifinisci(c, sx, y, w, spess, st, s.x, { liscio: true });
        if (forma === "passerella") {
          /* le luci sotto: è Lucidus City, e le luci sono le sue */
          for (i = 30; i < w; i += 90) {
            c.fillStyle = "rgba(" + st.luce + ",0.75)";
            c.fillRect(sx + i, y + spess, 10, 3);
            if (T.luce) T.luce(c, sx + i + 5, y + spess + 2, 60, st.luce, 0.08, 0.3);
          }
        }
        filo(c, sx, y, w, st);
        return;
      }
      case "ponteggio":
      case "balcone": {
        spess = forma === "balcone" ? 20 : 12;
        if (forma === "ponteggio") {
          c.strokeStyle = "rgba(60,58,52,0.95)"; c.lineWidth = 4;
          c.beginPath();
          c.moveTo(sx + 8, y); c.lineTo(sx + 8, b);
          c.moveTo(sx + w - 8, y); c.lineTo(sx + w - 8, b);
          c.moveTo(sx + 8, y + 10); c.lineTo(sx + w - 8, b - 4);
          c.stroke();
          c.fillStyle = grad(c, y, y + spess, st.legno);
          c.fillRect(sx, y, w, spess);
          c.fillStyle = "rgba(0,0,0,0.35)";
          for (i = 30; i < w; i += 30) c.fillRect(sx + i, y, 1.5, spess);
          texture(c, "legno", sx, y, w, spess, 0.5);
          rifinisci(c, sx, y, w, spess, st, s.x);
          contatto(c, sx + 2, w - 4, b);
        } else {
          /* il balcone: sta attaccato alla sua casa (il muro dietro,
             con la porta-finestra), mensole di pietra e la ringhiera storta */
          if (!mobile) muroDietro(c, sx, w, y, b, st, s.x);
          c.fillStyle = grad(c, y, y + spess, st.pietra);
          c.fillRect(sx, y, w, spess);
          texture(c, "intonaco", sx, y, w, spess, 0.5);
          rifinisci(c, sx, y, w, spess, st, s.x);
          c.fillStyle = st.pietra[2];
          for (i = 0; i < 3; i++) {
            var mx = sx + 14 + i * (w - 28) / 2;
            c.beginPath(); c.moveTo(mx - 8, y + spess); c.lineTo(mx + 8, y + spess); c.lineTo(mx, y + spess + 22); c.closePath(); c.fill();
          }
          c.strokeStyle = "rgba(20,18,16,0.9)"; c.lineWidth = 1.6;
          c.beginPath(); c.moveTo(sx + 2, y - 30); c.lineTo(sx + w - 2, y - 28); c.stroke();
          for (i = 6; i < w; i += 12) { c.beginPath(); c.moveTo(sx + i, y); c.lineTo(sx + i + Math.sin(i) * 1.5, y - 29); c.stroke(); }
        }
        filo(c, sx, y, w, st);
        return;
      }
      case "albero": {
        /* l'albero di una barca: la crocetta, e le sartie che pendono */
        c.fillStyle = grad(c, y, b, st.legno);
        c.fillRect(sx + w / 2 - 6, y, 12, b - y);
        c.strokeStyle = "rgba(40,30,22,0.7)"; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(sx, y + 6); c.lineTo(sx + w / 2 - 40, b - 20); c.moveTo(sx + w, y + 6); c.lineTo(sx + w / 2 + 50, b - 10); c.stroke();
        c.fillStyle = grad(c, y, y + 12, st.legno);
        c.fillRect(sx, y, w, 12);
        texture(c, "grana", sx, y, w, 12, 0.4);
        filo(c, sx, y, w, st);
        return;
      }
      case "zattera":
      case "gancio":
      case "gabbia":
      case "montacarichi": {
        spess = 12;
        var metallo = forma !== "zattera";
        if (metallo) {
          corda(c, sx + w / 2 - 20, y, true, t, s.x);
          corda(c, sx + w / 2 + 20, y, true, t, s.x + 1);
        } else {
          /* la zattera: due bidoni sotto le assi */
          c.fillStyle = "rgba(40,30,24,0.95)";
          c.beginPath(); c.ellipse(sx + w * 0.28, y + 16, 22, 10, 0, 0, 6.3); c.ellipse(sx + w * 0.72, y + 16, 22, 10, 0, 0, 6.3); c.fill();
        }
        c.fillStyle = grad(c, y, y + spess, metallo ? st.pietra : st.legno);
        c.fillRect(sx, y, w, spess);
        texture(c, metallo ? "metallo" : "grana", sx, y, w, spess, 0.5);
        if (forma === "gabbia" || forma === "montacarichi") {
          c.strokeStyle = "rgba(30,34,36,0.9)"; c.lineWidth = 2;
          c.strokeRect(sx + 2, y - 46, w - 4, 46);
          for (i = 14; i < w - 6; i += 14) { c.beginPath(); c.moveTo(sx + i, y - 46); c.lineTo(sx + i, y); c.stroke(); }
        }
        filo(c, sx, y, w, st);
        return;
      }
      default: {
        /* l'asse: legno vecchio, su due o tre pali piantati per terra
           (un pontile, un'impalcatura di fortuna). Solo quelle che
           dicono `appesa` pendono, e allora da una trave che si vede */
        if (s.appesa && !mobile) {
          c.fillStyle = grad(c, -10, 18, st.legno);
          c.fillRect(sx - 30, -10, w + 60, 22);
          rifinisci(c, sx - 30, -10, w + 60, 22, st, s.x + 9);
          corda(c, sx + 12, y, false, t, s.x);
          corda(c, sx + w - 12, y, false, t, s.x + 2);
        } else if (!mobile) {
          puntelli(c, sx, w, y + spess, b, st, false, s.x);
        }
        /* due tavole affiancate, non una: si vede la fuga */
        c.fillStyle = grad(c, y, y + spess, st.legno);
        c.beginPath();
        c.moveTo(sx, y + 1); c.lineTo(sx + w, y); c.lineTo(sx + w - 2, y + spess); c.lineTo(sx + 2, y + spess + 1);
        c.closePath(); c.fill();
        texture(c, "legno", sx, y, w, spess, 0.6);
        c.fillStyle = "rgba(0,0,0,0.45)";
        c.fillRect(sx, y + spess * 0.5, w, 1.2);
        for (i = 40 + hash(s.x) * 30; i < w - 10; i += 60 + hash(s.x + i) * 40) c.fillRect(sx + i, y, 1.2, spess);
        /* i chiodi, con la ruggine che cola */
        c.fillStyle = "rgba(190,160,120,0.7)";
        c.fillRect(sx + 6, y + 3, 2, 2); c.fillRect(sx + w - 8, y + 3, 2, 2);
        c.fillRect(sx + 6, y + spess - 5, 2, 2); c.fillRect(sx + w - 8, y + spess - 5, 2, 2);
        rifinisci(c, sx, y, w, spess, st, s.x);
        filo(c, sx, y, w, st);
      }
    }
  }

  /* ---- i blocchi ---- */
  function disegnaBlocco(c, s, sx, b, st, t) {
    var y = b - s.h, w = s.w, forma = s.forma || "blocco", i;
    switch (forma) {
      case "tronco":
      case "ceppo": {
        var lg = c.createLinearGradient(0, y, 0, b);
        lg.addColorStop(0, st.legno[0]); lg.addColorStop(0.5, st.legno[1]); lg.addColorStop(1, st.legno[2]);
        c.fillStyle = lg;
        if (forma === "tronco") {
          c.beginPath();
          c.moveTo(sx + 8, y + 4); c.lineTo(sx + w - 4, y); c.quadraticCurveTo(sx + w + 8, y + s.h / 2, sx + w - 2, b);
          c.lineTo(sx + 4, b); c.quadraticCurveTo(sx - 8, y + s.h / 2, sx + 8, y + 4);
          c.fill();
          /* l'anello del taglio */
          c.fillStyle = "rgba(120,96,70,0.7)";
          c.beginPath(); c.ellipse(sx + w - 2, y + s.h / 2, 7, s.h / 2 - 2, 0, 0, 6.3); c.fill();
          c.strokeStyle = "rgba(40,28,20,0.7)"; c.lineWidth = 1;
          c.beginPath(); c.ellipse(sx + w - 2, y + s.h / 2, 3.5, s.h / 4, 0, 0, 6.3); c.stroke();
        } else {
          c.beginPath();
          c.moveTo(sx, b); c.lineTo(sx + 6, y + 6); c.lineTo(sx + w * 0.3, y); c.lineTo(sx + w * 0.6, y + 8);
          c.lineTo(sx + w - 4, y + 2); c.lineTo(sx + w, b); c.closePath(); c.fill();
        }
        texture(c, "corteccia", sx, y, w, s.h, 0.55);
        filo(c, sx + 6, y + 1, w - 12, st);
        return;
      }
      case "colonna": {
        c.fillStyle = grad(c, y, b, st.pietra);
        c.fillRect(sx, y + 8, w, s.h - 8);
        texture(c, "marmo", sx, y, w, s.h, 0.6);
        c.fillStyle = "rgba(0,0,0,0.22)";
        for (i = 1; i < 5; i++) c.fillRect(sx + i * w / 5, y + 10, 2, s.h - 10);
        /* la rottura in cima: frastagliata */
        c.fillStyle = st.pietra[0];
        c.beginPath(); c.moveTo(sx, y + 10);
        for (i = 0; i <= 6; i++) c.lineTo(sx + i * w / 6, y + 2 + hash(s.x + i) * 10);
        c.lineTo(sx + w, y + 10); c.closePath(); c.fill();
        rifinisci(c, sx, y + 8, w, s.h - 8, st, s.x, { liscio: true });
        contatto(c, sx, w, b);
        filo(c, sx, y + 4, w, st);
        return;
      }
      case "barca": {
        /* la barca rovesciata: lo scafo in su */
        c.fillStyle = grad(c, y, b, st.legno);
        c.beginPath();
        c.moveTo(sx, b); c.quadraticCurveTo(sx + 10, y - 4, sx + w * 0.5, y); c.quadraticCurveTo(sx + w - 10, y - 4, sx + w, b);
        c.closePath(); c.fill();
        c.strokeStyle = "rgba(0,0,0,0.35)"; c.lineWidth = 1.4;
        for (i = 1; i < 4; i++) { c.beginPath(); c.moveTo(sx + 6 * i, b - i * 12); c.quadraticCurveTo(sx + w / 2, y + i * 12, sx + w - 6 * i, b - i * 12); c.stroke(); }
        texture(c, "grana", sx, y, w, s.h, 0.45);
        filo(c, sx + w * 0.2, y + 1, w * 0.6, st);
        return;
      }
      default: {
        /* il lastrone, il muretto, la maceria, il cassone: roba piena */
        var pi = forma === "cassone" ? st.legno : st.pietra;
        c.fillStyle = grad(c, y, b, pi);
        c.beginPath();
        c.moveTo(sx, b); c.lineTo(sx + 2, y + 4); c.lineTo(sx + 6, y); c.lineTo(sx + w - 5, y + 1); c.lineTo(sx + w, y + 6); c.lineTo(sx + w - 1, b);
        c.closePath(); c.fill();
        texture(c, forma === "muretto" ? "mattoni" : (forma === "cassone" ? "metallo" : st.tex === "cenere" ? "cemento" : st.tex), sx, y, w, s.h, 0.6);
        /* il lato in ombra: dà volume */
        var lg2 = c.createLinearGradient(sx, 0, sx + w, 0);
        lg2.addColorStop(0, "rgba(255,255,255,0.05)"); lg2.addColorStop(0.7, "rgba(0,0,0,0)"); lg2.addColorStop(1, "rgba(0,0,0,0.35)");
        c.fillStyle = lg2; c.fillRect(sx, y, w, s.h);
        if (forma === "lastrone") {
          /* i ferri che escono dal cemento, e una crepa */
          c.strokeStyle = "rgba(90,50,30,0.9)"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(sx + w * 0.3, y); c.lineTo(sx + w * 0.26, y - 16); c.moveTo(sx + w * 0.7, y); c.lineTo(sx + w * 0.76, y - 12); c.stroke();
          c.strokeStyle = "rgba(0,0,0,0.5)"; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(sx + w * 0.5, y + 4); c.lineTo(sx + w * 0.44, y + s.h * 0.4); c.lineTo(sx + w * 0.52, y + s.h * 0.7); c.stroke();
        }
        if (forma === "cassone") {
          c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 2;
          for (i = 10; i < w; i += 20) { c.beginPath(); c.moveTo(sx + i, y + 4); c.lineTo(sx + i, b - 2); c.stroke(); }
        }
        /* i corsi: un blocco pieno è fatto di pezzi, e le fughe si vedono */
        if (forma !== "cassone" && s.h > 60) {
          c.strokeStyle = "rgba(0,0,0,0.32)"; c.lineWidth = 1.2;
          for (var cy = y + 26 + hash(s.x) * 14; cy < b - 10; cy += 28 + hash(s.x + cy) * 16) {
            c.beginPath(); c.moveTo(sx + 2, cy); c.lineTo(sx + w - 2, cy + (hash(cy) - 0.5) * 3); c.stroke();
            var gx = sx + 10 + hash(cy + s.x) * (w - 20);
            c.beginPath(); c.moveTo(gx, cy); c.lineTo(gx + (hash(cy * 2) - 0.5) * 4, Math.min(b - 4, cy + 28)); c.stroke();
          }
        }
        rifinisci(c, sx, y, w, s.h, st, s.x);
        contatto(c, sx, w, b);
        filo(c, sx + 4, y, w - 8, st);
      }
    }
  }

  /* la cassa: tavole vere (una diversa dall'altra), la cornice, la
     croce, gli angolari di ferro coi bulloni, una scritta stampata a
     mascherina che non si legge più, e l'ombra dove tocca */
  function disegnaCassa(c, s, sx, b, st) {
    var y = b - s.alt - s.h, w = s.w, h = s.h, i, seme = s.seme || (s.seme = Math.round(s.x));
    if (s.alt < 2) contatto(c, sx, w, b);
    var tav = 4, th = h / tav;
    for (i = 0; i < tav; i++) {
      var tono = 0.85 + hash(seme + i * 3.3) * 0.3;
      c.fillStyle = grad(c, y + i * th, y + (i + 1) * th, [
        "rgb(" + Math.round(112 * tono) + "," + Math.round(86 * tono) + "," + Math.round(60 * tono) + ")",
        "rgb(" + Math.round(78 * tono) + "," + Math.round(58 * tono) + "," + Math.round(38 * tono) + ")",
        "rgb(" + Math.round(40 * tono) + "," + Math.round(28 * tono) + "," + Math.round(18 * tono) + ")"]);
      c.fillRect(sx, y + i * th, w, th);
      c.fillStyle = "rgba(0,0,0,0.55)";
      c.fillRect(sx, y + (i + 1) * th - 1.2, w, 1.2);
    }
    texture(c, "legno", sx, y, w, h, 0.55);
    /* la scritta a mascherina, sbiadita */
    c.fillStyle = "rgba(20,14,10,0.32)";
    c.font = "700 " + Math.round(h * 0.16) + "px Consolas, monospace";
    c.textAlign = "center";
    c.fillText(hash(seme) > 0.5 ? "FRAGILE" : "N° 7", sx + w / 2, y + h * 0.62);
    c.textAlign = "left";
    /* la cornice e la croce */
    c.strokeStyle = "rgba(30,20,12,0.95)"; c.lineWidth = 6;
    c.strokeRect(sx + 3, y + 3, w - 6, h - 6);
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(sx + 7, y + h - 7); c.lineTo(sx + w - 7, y + 7); c.stroke();
    c.strokeStyle = "rgba(150,118,82,0.35)"; c.lineWidth = 1;
    c.strokeRect(sx + 1.5, y + 1.5, w - 3, h - 3);
    c.beginPath(); c.moveTo(sx + 6, y + h - 9); c.lineTo(sx + w - 9, y + 6); c.stroke();
    /* gli angolari di ferro */
    var ang = Math.min(16, w * 0.2);
    var cs = [[sx, y, 1, 1], [sx + w, y, -1, 1], [sx, y + h, 1, -1], [sx + w, y + h, -1, -1]];
    for (i = 0; i < 4; i++) {
      var a = cs[i];
      c.fillStyle = "rgba(46,44,40,0.95)";
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + a[2] * ang, a[1]); c.lineTo(a[0], a[1] + a[3] * ang); c.closePath(); c.fill();
      c.fillStyle = "rgba(200,190,170,0.6)";
      c.fillRect(a[0] + a[2] * 4 - 1, a[1] + a[3] * 4 - 1, 2, 2);
    }
    rifinisci(c, sx, y, w, h, st, seme);
    filo(c, sx + 2, y, w - 4, st);
  }

  /* la buca: la terra che manca. Un taglio nero col bordo che si
     sbriciola, e dal fondo non torna niente */
  function disegnaBuca(c, s, sx, b, st, t) {
    var H = T.H(), w = s.w, i;
    var top = b - 10;
    c.save();
    var g = c.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, "rgba(" + st.buca + ",0.96)");
    g.addColorStop(0.25, "rgba(" + st.buca + ",1)");
    g.addColorStop(1, "rgba(0,0,0,1)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(sx + 6, top);
    for (i = 1; i < 8; i++) c.lineTo(sx + 6 + (w - 12) * i / 8, top + (hash(s.x + i) - 0.5) * 5);
    c.lineTo(sx + w - 6, top);
    c.lineTo(sx + w + 8, H + 2);
    c.lineTo(sx - 8, H + 2);
    c.closePath();
    c.fill();
    /* le pareti: la terra tagliata, più chiara sul bordo */
    c.fillStyle = "rgba(0,0,0,0.0)";
    var pl = c.createLinearGradient(sx - 8, 0, sx + 26, 0);
    pl.addColorStop(0, "rgba(90,80,70,0.30)"); pl.addColorStop(1, "rgba(90,80,70,0)");
    c.fillStyle = pl;
    c.beginPath(); c.moveTo(sx + 6, top); c.lineTo(sx + 26, top); c.lineTo(sx + 12, H); c.lineTo(sx - 8, H); c.closePath(); c.fill();
    var pr = c.createLinearGradient(sx + w - 26, 0, sx + w + 8, 0);
    pr.addColorStop(0, "rgba(0,0,0,0)"); pr.addColorStop(1, "rgba(60,54,48,0.28)");
    c.fillStyle = pr;
    c.beginPath(); c.moveTo(sx + w - 26, top); c.lineTo(sx + w - 6, top); c.lineTo(sx + w + 8, H); c.lineTo(sx + w - 12, H); c.closePath(); c.fill();
    /* il bordo che si sbriciola: due labbra chiare */
    c.fillStyle = st.cima;
    c.fillRect(sx - 4, top - 1, 14, 2);
    c.fillRect(sx + w - 10, top - 1, 14, 2);
    /* la polvere che ci cade dentro, piano */
    for (i = 0; i < 5; i++) {
      var k = (t * (0.3 + hash(s.x + i) * 0.3) + hash(i * 7 + s.x)) % 1;
      c.fillStyle = "rgba(200,190,170," + (0.25 * (1 - k)).toFixed(3) + ")";
      c.fillRect(sx + 10 + hash(s.x * 3 + i) * (w - 20), top + k * (H - top), 1.5, 1.5);
    }
    c.restore();
  }

  function disegnaSpine(c, s, sx, b, st, t) {
    var tipo = s.forma || st.spina, w = s.w, i, n;
    if (tipo === "rovi") {
      c.strokeStyle = "rgba(40,6,8,0.95)"; c.lineWidth = 2.4;
      for (i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(sx, b - 6 - i * 4);
        for (var k = 0; k <= 10; k++) c.lineTo(sx + k * w / 10, b - 8 - i * 5 - Math.sin(k * 1.7 + i) * 10 - hash(s.x + i * 10 + k) * 12);
        c.stroke();
      }
      c.fillStyle = "rgba(110,10,14,0.9)";
      for (i = 0; i < w / 9; i++) {
        var rx = sx + hash(s.x + i * 3) * w, ry = b - 8 - hash(i * 7 + s.x) * 36;
        c.beginPath(); c.moveTo(rx, ry - 6); c.lineTo(rx + 3, ry); c.lineTo(rx - 3, ry); c.closePath(); c.fill();
      }
      return;
    }
    if (tipo === "latte") {
      /* il latte che bolle in una vasca: bianco, e scotta */
      c.fillStyle = "rgba(30,28,24,0.95)";
      c.fillRect(sx - 6, b - 14, w + 12, 16);
      c.fillStyle = "rgba(236,232,220,0.92)";
      c.fillRect(sx, b - 11, w, 9);
      for (i = 0; i < 6; i++) {
        var bk = (t * 0.9 + hash(s.x + i)) % 1;
        c.fillStyle = "rgba(255,255,250," + (0.6 * (1 - bk)).toFixed(3) + ")";
        c.beginPath(); c.arc(sx + hash(i * 5 + s.x) * w, b - 11 - bk * 26, 3 + bk * 5, 0, 6.3); c.fill();
      }
      if (T.luce) T.luce(c, sx + w / 2, b - 10, w * 0.7, "255,250,235", 0.07, 0.3);
      return;
    }
    if (tipo === "cavi") {
      /* i cavi scoperti nell'acqua: scintillano */
      c.fillStyle = "rgba(20,40,46,0.85)";
      c.fillRect(sx - 4, b - 5, w + 8, 7);
      c.strokeStyle = "rgba(10,12,12,0.95)"; c.lineWidth = 3;
      c.beginPath();
      for (i = 0; i <= 8; i++) c.lineTo(sx + i * w / 8, b - 4 - Math.abs(Math.sin(i * 1.9 + s.x)) * 12);
      c.stroke();
      if (Math.sin(t * 23 + s.x) > 0.4) {
        var zx = sx + hash(Math.floor(t * 12) + s.x) * w;
        c.strokeStyle = "rgba(170,230,255,0.9)"; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(zx, b - 4); c.lineTo(zx + 6, b - 18); c.lineTo(zx - 4, b - 24); c.lineTo(zx + 5, b - 38); c.stroke();
        if (T.luce) T.luce(c, zx, b - 20, 90, "160,220,255", 0.16, 0.1);
      }
      return;
    }
    /* i ferri arrugginiti o i vetri: punte */
    n = Math.floor(w / 13);
    for (i = 0; i < n; i++) {
      var px = sx + 6 + i * (w - 12) / Math.max(1, n - 1);
      var ph = 18 + hash(s.x + i) * 22;
      var inc = (hash(i * 3 + s.x) - 0.5) * 8;
      if (tipo === "vetri") {
        c.fillStyle = "rgba(170,200,196," + (0.35 + hash(i) * 0.3).toFixed(2) + ")";
        c.beginPath(); c.moveTo(px - 5, b); c.lineTo(px + inc, b - ph); c.lineTo(px + 6, b); c.closePath(); c.fill();
        c.fillStyle = "rgba(255,255,255,0.35)";
        c.fillRect(px + inc * 0.6, b - ph * 0.8, 1, ph * 0.5);
      } else {
        c.strokeStyle = "rgba(70,36,22,0.98)"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(px, b + 2); c.lineTo(px + inc, b - ph); c.stroke();
        c.strokeStyle = "rgba(150,80,40,0.5)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(px - 1, b); c.lineTo(px + inc - 1, b - ph + 3); c.stroke();
      }
    }
  }

  function disegnaMolla(c, s, sx, b, st, t) {
    var w = s.w, sch = s.sch || 0, forma = s.forma || "materasso";
    var hh = s.h * (1 - sch * 0.35) + Math.sin(t * 3 + s.x) * 1;
    var y = b - hh;
    if (forma === "fungo") {
      c.fillStyle = "rgba(220,206,190,0.95)";
      c.fillRect(sx + w / 2 - 8, y + 10, 16, hh - 10);
      var fg = c.createRadialGradient(sx + w / 2, y + 4, 4, sx + w / 2, y + 10, w * 0.7);
      fg.addColorStop(0, "#d0262a"); fg.addColorStop(1, "#5a080c");
      c.fillStyle = fg;
      c.beginPath();
      c.ellipse(sx + w / 2, y + 12, w * 0.62 * (1 + sch * 0.15), 18 * (1 - sch * 0.3), 0, Math.PI, 0);
      c.fill();
      c.fillStyle = "rgba(255,240,230,0.85)";
      for (var i = 0; i < 5; i++) { c.beginPath(); c.arc(sx + w / 2 + (i - 2) * w * 0.2, y + 4 + Math.abs(i - 2) * 3, 2.6, 0, 6.3); c.fill(); }
      if (T.luce) T.luce(c, sx + w / 2, y + 6, w, "255,90,80", 0.08, 0.3);
      return;
    }
    if (forma === "valvola") {
      c.fillStyle = grad(c, y, b, st.pietra);
      c.fillRect(sx + 8, y + 6, w - 16, hh - 6);
      c.fillStyle = "rgba(200,40,30,0.9)";
      c.fillRect(sx, y, w, 8);
      var vk = (t * 1.4) % 1;
      c.fillStyle = "rgba(230,236,240," + (0.3 * (1 - vk)).toFixed(3) + ")";
      c.beginPath(); c.ellipse(sx + w / 2, y - vk * 60, 10 + vk * 20, 8 + vk * 10, 0, 0, 6.3); c.fill();
      return;
    }
    /* il materasso vecchio: le molle si vedono */
    c.fillStyle = grad(c, y, b, ["#8a7a66", "#5a4c3e", "#2a221a"]);
    c.fillRect(sx, y, w, hh);
    c.strokeStyle = "rgba(40,30,22,0.7)"; c.lineWidth = 1;
    for (var k = 6; k < w; k += 12) { c.beginPath(); c.moveTo(sx + k, y + 3); c.lineTo(sx + k, b - 3); c.stroke(); }
    c.strokeStyle = "rgba(160,160,150,0.8)"; c.lineWidth = 1.4;
    c.beginPath(); c.arc(sx + w * 0.7, y, 5, Math.PI, 0); c.arc(sx + w * 0.7 + 10, y, 5, Math.PI, 0); c.stroke();
    filo(c, sx, y, w, st);
  }

  function disegnaFragile(c, s, sx, b, st, t) {
    var y = b - s.h + (s.via ? s.giu : 0);
    var trema = (!s.via && s.t > 0) ? Math.sin(t * 70) * 2.2 * Math.min(1, s.t * 2) : 0;
    var a = s.via ? Math.max(0, 1 - s.giu / 400) : 1;
    if (a <= 0) {
      /* il posto vuoto: un segno chiaro dove tornerà */
      c.strokeStyle = "rgba(220,214,200,0.10)"; c.setLineDash([4, 6]); c.lineWidth = 1;
      c.strokeRect(sx, b - s.h, s.w, 14); c.setLineDash([]);
      return;
    }
    c.save();
    c.globalAlpha = a;
    c.translate(trema, 0);
    c.fillStyle = grad(c, y, y + 16, st.pietra);
    c.fillRect(sx, y, s.w, 16);
    texture(c, st.tex === "metallo" ? "metallo" : "marmo", sx, y, s.w, 16, 0.55);
    c.strokeStyle = "rgba(0,0,0,0.6)"; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(sx + s.w * 0.3, y); c.lineTo(sx + s.w * 0.38, y + 8); c.lineTo(sx + s.w * 0.33, y + 16);
    c.moveTo(sx + s.w * 0.7, y); c.lineTo(sx + s.w * 0.64, y + 10); c.stroke();
    filo(c, sx, y, s.w, st);
    c.restore();
  }

  function disegnaLumino(c, l, sx, b, t) {
    var y = b - l.h + Math.sin(t * 2 + l.x) * 3;
    if (l.preso) {
      if (!(l.via > 0)) return;
      l.via = Math.max(0, l.via - 0.02);
      if (T.luce) T.luce(c, sx, y, 160 * (1 - l.via) + 30, limbo() ? T.LIMBO.GIALLO : "255,210,150", 0.35 * l.via, 0.2);
      return;
    }
    /* il vasetto di vetro rosso, e la fiamma */
    var LBm = limbo();   /* in Limbo: vetro rosso, fiamma gialla, e basta */
    if (T.luce) T.luce(c, sx, y - 6, 120, LBm ? T.LIMBO.GIALLO : "255,170,90", LBm ? 0.3 : 0.22, 0.12);
    c.fillStyle = LBm ? "rgba(" + T.LIMBO.ROSSO + ",0.85)" : "rgba(120,20,16,0.78)";
    c.beginPath();
    c.moveTo(sx - 7, y - 10); c.lineTo(sx + 7, y - 10); c.lineTo(sx + 6, y + 6); c.lineTo(sx - 6, y + 6); c.closePath();
    c.fill();
    c.fillStyle = "rgba(255,220,200,0.25)";
    c.fillRect(sx - 5, y - 8, 2, 12);
    var fl = 1 + Math.sin(t * 13 + l.x) * 0.15 + Math.sin(t * 7.3) * 0.1;
    var fg = c.createRadialGradient(sx, y - 13, 0.5, sx, y - 13, 8 * fl);
    fg.addColorStop(0, "rgba(255,250,220,1)");
    fg.addColorStop(0.4, LBm ? "rgba(" + T.LIMBO.GIALLO + ",0.95)" : "rgba(255,190,90,0.9)");
    fg.addColorStop(1, LBm ? "rgba(" + T.LIMBO.GIALLO + ",0)" : "rgba(255,120,40,0)");
    c.fillStyle = fg;
    c.beginPath(); c.ellipse(sx, y - 14, 4 * fl, 8 * fl, 0, 0, 6.3); c.fill();
  }

  /* le orme di cenere: chi è passato prima ha fatto così. Non c'è una
     scritta da leggere: c'è una strada da guardare */
  function disegnaOrme(c, o, b, t) {
    var a = o.a == null ? 1 : o.a;
    if (a <= 0.01) return;
    var cx = T.cam.x, i, n;
    var puls = 0.55 + 0.45 * Math.sin(t * 2.2);
    if (o.tipo === "spinta") {
      /* due strisce per terra, come chi ha trascinato qualcosa */
      c.strokeStyle = "rgba(230,214,180," + (0.16 * a * puls + 0.06 * a).toFixed(3) + ")";
      c.lineWidth = 2;
      c.setLineDash([10, 8]);
      c.beginPath();
      c.moveTo(o.x0 - cx, b + 3); c.lineTo(o.x1 - cx, b + 3);
      c.moveTo(o.x0 - cx, b + 9); c.lineTo(o.x1 - cx, b + 9);
      c.stroke();
      c.setLineDash([]);
      n = Math.floor((o.x1 - o.x0) / 44);
      for (i = 0; i < n; i++) zampa(c, o.x0 + 22 + i * 44 - cx, b - 1, a * 0.8, puls, i);
      return;
    }
    /* il salto: un arco di zampe, dalla partenza (da) all'arrivo */
    var hA = o.da || 0, hB = o.arrivo || 0;
    n = 9;
    for (i = 0; i <= n; i++) {
      var k = i / n;
      var x = o.x0 + (o.x1 - o.x0) * k;
      var h0 = hA + (hB - hA) * k;
      var arco = 4 * k * (1 - k) * Math.max(0, o.h - (hA + hB) / 2);
      var y = b - h0 - arco;
      var onda = 0.5 + 0.5 * Math.sin(t * 3.4 - k * 4);
      zampa(c, x - cx, y, a * (0.35 + 0.65 * onda), 1, i);
    }
  }
  function zampa(c, x, y, a, puls, i) {
    c.fillStyle = "rgba(240,226,196," + (0.62 * a * puls).toFixed(3) + ")";
    c.beginPath(); c.ellipse(x, y, 4.2, 3, 0, 0, 6.3); c.fill();
    c.beginPath(); c.arc(x - 4, y - 4.5, 1.5, 0, 6.3); c.arc(x, y - 6, 1.5, 0, 6.3); c.arc(x + 4, y - 4.5, 1.5, 0, 6.3); c.fill();
    void i;
  }

  /* ============================================================
     LE QUINTE — il disegno a cui le piattaforme si attaccano
     Il relitto con l'albero ancora su, i tronchi con gli occhi, il
     muro del tempio con gli archi, i tralicci, i fasci di tubi, le
     facciate, i fili coi panni. Non si toccano: ci si sta davanti.
     Quelle con par < 1 stanno più indietro (scorrono più piano e
     sono velate): sono il fondale che si arricchisce.
     ============================================================ */
  function occhioAlbero(c, x, y, r, t, seme) {
    /* un occhio nella corteccia: si chiude ogni tanto, e guarda il coniglio */
    var ciclo = (t * 0.23 + hash(seme) * 7) % 1;
    var ap = ciclo > 0.94 ? Math.abs(ciclo - 0.97) / 0.03 : 1;
    var dir = fra((T.g.x - T.cam.x - x) / 400, -1, 1);
    c.save();
    c.fillStyle = "rgba(14,3,3,0.95)";
    c.beginPath(); c.ellipse(x, y, r * 1.35, r * 0.82, 0, 0, 6.3); c.fill();
    c.fillStyle = "rgba(232,214,196,0.92)";
    c.beginPath(); c.ellipse(x, y, r, r * 0.6 * ap + 0.5, 0, 0, 6.3); c.fill();
    if (ap > 0.3) {
      c.fillStyle = "rgba(150,16,18,0.95)";
      c.beginPath(); c.arc(x + dir * r * 0.35, y, r * 0.42 * Math.min(1, ap), 0, 6.3); c.fill();
      c.fillStyle = "#050202";
      c.beginPath(); c.arc(x + dir * r * 0.4, y, r * 0.18 * Math.min(1, ap), 0, 6.3); c.fill();
    }
    c.restore();
  }

  function disegnaQuinta(c, q, b, t, st) {
    var par = q.par == null ? 1 : q.par;
    var sx = q.x - T.cam.x * par, w = q.w, h = q.h || 0, i, y;
    var W = T.W();
    if (sx + w < -260 || sx > W + 260) return;
    c.save();
    if (par < 1) c.globalAlpha = 0.42 + par * 0.25;
    var bb = b + (par < 1 ? -(1 - par) * 60 : 0);   /* più lontana, poggia più in alto */
    switch (q.forma) {
      case "relitto": {
        /* lo scafo, coricato: la prua in basso a sinistra, la poppa alta */
        var y0 = bb - h * 0.55, y1 = bb - h * 0.8;
        c.fillStyle = grad(c, y1, bb + 20, st.legno);
        c.beginPath();
        c.moveTo(sx, y0);
        c.lineTo(sx + w * 0.9, y1);
        c.lineTo(sx + w, y1 - 18);
        c.quadraticCurveTo(sx + w * 0.98, bb - h * 0.2, sx + w * 0.78, bb + 14);
        c.lineTo(sx + w * 0.16, bb + 14);
        c.quadraticCurveTo(sx + 10, bb - h * 0.2, sx, y0);
        c.closePath(); c.fill();
        texture(c, "grana", sx, y1 - 18, w, bb - y1 + 32, 0.5);
        /* il fasciame: righe che seguono lo scafo */
        c.strokeStyle = "rgba(0,0,0,0.38)"; c.lineWidth = 1.4;
        for (i = 1; i < 7; i++) {
          var k = i / 7;
          c.beginPath();
          c.moveTo(sx + 8 + k * 6, y0 + (bb - y0) * k);
          c.quadraticCurveTo(sx + w * 0.5, y0 + (bb - y0) * k + (y1 - y0) * (1 - k) * 0.5, sx + w * 0.97 - k * w * 0.18, y1 + (bb - y1) * k);
          c.stroke();
        }
        /* lo squarcio: le costole nere dentro */
        var hx = sx + w * 0.42, hy = bb - h * 0.32;
        c.fillStyle = "rgba(4,3,2,0.92)";
        c.beginPath();
        c.moveTo(hx - 50, hy - 20); c.lineTo(hx + 20, hy - 34); c.lineTo(hx + 70, hy - 10);
        c.lineTo(hx + 40, hy + 30); c.lineTo(hx - 20, hy + 36); c.lineTo(hx - 60, hy + 8);
        c.closePath(); c.fill();
        c.strokeStyle = st.legno[1]; c.lineWidth = 5;
        for (i = 0; i < 4; i++) {
          c.beginPath(); c.moveTo(hx - 40 + i * 30, hy - 26 + i * 2); c.quadraticCurveTo(hx - 30 + i * 30, hy + 4, hx - 36 + i * 30, hy + 32); c.stroke();
        }
        /* il nome, scrostato */
        c.fillStyle = "rgba(220,204,170,0.22)";
        c.font = "700 " + Math.round(h * 0.09) + "px Georgia, serif";
        c.fillText("SPERANZA", sx + w * 0.62, y1 + h * 0.2);
        /* il parapetto rotto */
        c.strokeStyle = st.legno[2]; c.lineWidth = 3;
        for (i = 0; i < 9; i++) {
          if (hash(i * 3.1 + q.x) < 0.3) continue;
          var px = sx + w * 0.08 + i * w * 0.1, py = y0 + (y1 - y0) * (i / 9) * 1.05;
          c.beginPath(); c.moveTo(px, py); c.lineTo(px + 2, py - 22); c.stroke();
        }
        if (par < 1) {
          /* lontano: l'albero spezzato */
          c.fillStyle = st.legno[2];
          c.fillRect(sx + w * 0.5, y1 - h * 0.9, 9, h * 0.9);
        }
        break;
      }
      case "tronco": {
        /* un albero grande, più indietro: la corteccia come carne, e gli occhi */
        var cx0 = sx + w / 2, seme = q.seme || 1;
        var tg = c.createLinearGradient(sx, 0, sx + w, 0);
        tg.addColorStop(0, "#0a0202"); tg.addColorStop(0.45, st.legno[0]); tg.addColorStop(0.7, st.legno[1]); tg.addColorStop(1, "#080202");
        c.fillStyle = tg;
        c.beginPath();
        c.moveTo(sx - w * 0.7, bb + 8);
        c.quadraticCurveTo(sx, bb - 30, sx + w * 0.1, bb - 120);
        for (y = bb - 120; y > -40; y -= 80) c.lineTo(sx + w * 0.08 + Math.sin(y * 0.01 + seme) * 8, y);
        c.lineTo(sx + w * 0.92 + Math.sin(seme) * 8, -40);
        for (y = -40; y < bb - 120; y += 80) c.lineTo(sx + w * 0.92 + Math.sin(y * 0.012 + seme * 2) * 8, y);
        c.quadraticCurveTo(sx + w, bb - 30, sx + w * 1.7, bb + 8);
        c.closePath(); c.fill();
        texture(c, "corteccia", sx - w * 0.2, 0, w * 1.4, bb + 8, 0.6);
        /* i solchi della corteccia */
        c.strokeStyle = "rgba(0,0,0,0.4)"; c.lineWidth = 2;
        for (i = 0; i < 5; i++) {
          var lx = sx + w * (0.2 + i * 0.15);
          c.beginPath(); c.moveTo(lx, -10);
          c.quadraticCurveTo(lx + Math.sin(i + seme) * 14, bb * 0.5, lx + Math.sin(i * 2 + seme) * 6, bb - 60);
          c.stroke();
        }
        /* la ferita che cola */
        c.fillStyle = "rgba(120,8,12,0.75)";
        c.beginPath(); c.ellipse(cx0 + w * 0.12, bb * 0.62, 6, 16, 0.2, 0, 6.3); c.fill();
        c.fillRect(cx0 + w * 0.12 - 1.5, bb * 0.62, 3, 40 + Math.sin(t + seme) * 6);
        /* gli occhi */
        for (i = 0; i < 3; i++) {
          var ey = bb * (0.18 + i * 0.22 + hash(seme + i) * 0.06);
          occhioAlbero(c, cx0 + (hash(seme * 3 + i) - 0.5) * w * 0.4, ey, 8 + hash(seme + i * 2) * 6, t, seme * 10 + i);
        }
        break;
      }
      case "muro": {
        /* il muro del tempio: pietra a corsi, la cima spezzata, gli archi */
        y = bb - h;
        c.fillStyle = grad(c, y, bb, st.pietra);
        c.beginPath();
        c.moveTo(sx, bb);
        c.lineTo(sx, y + 30);
        var passi = Math.max(3, Math.floor(w / 46));
        for (i = 0; i <= passi; i++) {
          var tx = sx + i * w / passi, ty = y + hash(q.x + i * 1.7) * 70 + (i === 0 || i === passi ? 40 : 0);
          c.lineTo(tx, ty);
          if (i < passi) c.lineTo(tx + w / passi * 0.5, ty + (hash(i + q.x) - 0.5) * 24);
        }
        c.lineTo(sx + w, bb);
        c.closePath(); c.fill();
        texture(c, st.tex || "marmo", sx, y, w, h, 0.55);
        /* i corsi di pietra */
        c.fillStyle = "rgba(0,0,0,0.28)";
        for (var cy = bb - 28, r = 0; cy > y + 40; cy -= 28, r++) {
          c.fillRect(sx, cy, w, 1.6);
          for (var jx = (r % 2) * 30; jx < w; jx += 60) c.fillRect(sx + jx, cy - 28, 1.6, 28);
        }
        /* gli archi: dentro è buio, e in fondo un po' di cielo */
        var na = Math.max(1, Math.floor(w / 220));
        for (i = 0; i < na; i++) {
          var ax = sx + (i + 0.5) * w / na, aw = Math.min(90, w / na * 0.42), ah = Math.min(h * 0.62, 190);
          c.fillStyle = "rgba(6,5,5,0.94)";
          c.beginPath();
          c.moveTo(ax - aw / 2, bb); c.lineTo(ax - aw / 2, bb - ah + aw / 2);
          c.arc(ax, bb - ah + aw / 2, aw / 2, Math.PI, 0);
          c.lineTo(ax + aw / 2, bb); c.closePath(); c.fill();
          var ag = c.createLinearGradient(0, bb - ah, 0, bb);
          ag.addColorStop(0, "rgba(" + st.luce + ",0.0)"); ag.addColorStop(1, "rgba(" + st.luce + ",0.16)");
          c.fillStyle = ag; c.fill();
          /* la chiave di volta */
          c.fillStyle = st.pietra[0];
          c.fillRect(ax - 7, bb - ah - 8, 14, 16);
        }
        /* l'edera secca che pende */
        c.strokeStyle = "rgba(30,26,18,0.8)"; c.lineWidth = 1.2;
        for (i = 0; i < w / 40; i++) {
          var vx = sx + hash(i * 5.3 + q.x) * w, vy = y + 40 + hash(i * 2.2) * 40;
          c.beginPath(); c.moveTo(vx, vy); c.quadraticCurveTo(vx + Math.sin(t * 0.7 + i) * 4, vy + 40, vx + 2, vy + 60 + hash(i) * 70); c.stroke();
        }
        break;
      }
      case "facciata": {
        /* una facciata di Lucidus City: finestre accese, e un'insegna */
        y = bb - h;
        c.fillStyle = grad(c, y, bb, st.pietra);
        c.fillRect(sx, y, w, h);
        texture(c, "intonaco", sx, y, w, h, 0.45);
        c.fillStyle = st.pietra[2];
        c.fillRect(sx - 8, y, w + 16, 14);
        var cols = Math.max(2, Math.floor(w / 80)), rows = Math.max(2, Math.floor(h / 90));
        for (var rr = 0; rr < rows; rr++) {
          for (var cc = 0; cc < cols; cc++) {
            var wx = sx + 26 + cc * (w - 52) / cols, wy = y + 40 + rr * (h - 80) / rows;
            var acc = hash(q.x + rr * 7 + cc * 3) > 0.55;
            c.fillStyle = acc ? "rgba(" + st.luce + "," + (0.5 + 0.2 * Math.sin(t * 0.5 + rr + cc)).toFixed(3) + ")" : "rgba(6,8,10,0.85)";
            c.fillRect(wx, wy, 26, 38);
            c.fillStyle = "rgba(0,0,0,0.5)";
            c.fillRect(wx + 12, wy, 2, 38);
          }
        }
        /* l'insegna in verticale, che si accende e si spegne */
        var on = Math.sin(t * 3.1 + q.x) > -0.6 ? 1 : 0.25;
        c.fillStyle = "rgba(10,12,14,0.95)";
        c.fillRect(sx + w - 40, y + 30, 26, h * 0.5);
        c.fillStyle = "rgba(" + st.luce + "," + (0.85 * on).toFixed(3) + ")";
        for (i = 0; i < 5; i++) c.fillRect(sx + w - 34, y + 42 + i * h * 0.09, 14, h * 0.05);
        if (T.luce && on > 0.5) T.luce(c, sx + w - 27, y + 30 + h * 0.25, 90, st.luce, 0.08, 0.3);
        break;
      }
      case "traliccio": {
        /* il traliccio d'acciaio: due gambe, le croci, la lampada rossa in cima */
        y = bb - h;
        c.strokeStyle = st.legno[2]; c.lineWidth = 5;
        c.beginPath();
        c.moveTo(sx + 10, bb); c.lineTo(sx + 18, y);
        c.moveTo(sx + w - 10, bb); c.lineTo(sx + w - 18, y);
        c.stroke();
        c.lineWidth = 2.2; c.strokeStyle = st.legno[1];
        var passo = 64;
        for (var yy = bb; yy > y + 10; yy -= passo) {
          c.beginPath();
          c.moveTo(sx + 12, yy); c.lineTo(sx + w - 12, yy - passo);
          c.moveTo(sx + w - 12, yy); c.lineTo(sx + 12, yy - passo);
          c.moveTo(sx + 12, yy); c.lineTo(sx + w - 12, yy);
          c.stroke();
        }
        c.fillStyle = st.legno[2];
        c.fillRect(sx, y - 8, w, 10);
        var lamp = (Math.sin(t * 2.4 + q.x) > 0.2) ? 1 : 0.2;
        c.fillStyle = "rgba(220,30,24," + (0.9 * lamp).toFixed(3) + ")";
        c.beginPath(); c.arc(sx + w / 2, y - 14, 4, 0, 6.3); c.fill();
        if (T.luce && lamp > 0.5) T.luce(c, sx + w / 2, y - 14, 50, "220,40,30", 0.12, 0.2);
        break;
      }
      case "tubi": {
        /* il muro dei tubi: grossi, sudati, con le valvole */
        y = bb - h;
        c.fillStyle = st.pietra[2];
        c.fillRect(sx, y, w, h);
        texture(c, "metallo", sx, y, w, h, 0.4);
        for (i = 0; i < 5; i++) {
          var py2 = y + 30 + i * (h - 60) / 5, pr = 8 + hash(i + q.x) * 8;
          var pg = c.createLinearGradient(0, py2 - pr, 0, py2 + pr);
          pg.addColorStop(0, st.legno[0]); pg.addColorStop(0.4, "rgba(190,200,204,0.45)"); pg.addColorStop(1, st.legno[2]);
          c.fillStyle = pg;
          c.fillRect(sx, py2 - pr, w, pr * 2);
          for (var fx = sx + 30 + hash(i * 3) * 40; fx < sx + w; fx += 120) {
            c.fillStyle = st.legno[2]; c.fillRect(fx, py2 - pr - 3, 6, pr * 2 + 6);
          }
        }
        for (i = 0; i < 3; i++) {
          var vx2 = sx + w * (0.2 + i * 0.3);
          c.fillStyle = grad(c, y, bb, [st.legno[1], st.legno[0], st.legno[2]]);
          c.fillRect(vx2 - 9, y, 18, h);
          /* la valvola: una ruota */
          c.strokeStyle = "rgba(150,30,26,0.9)"; c.lineWidth = 3;
          c.beginPath(); c.arc(vx2, y + h * 0.55, 13, 0, 6.3); c.stroke();
          c.beginPath(); c.moveTo(vx2 - 13, y + h * 0.55); c.lineTo(vx2 + 13, y + h * 0.55); c.moveTo(vx2, y + h * 0.55 - 13); c.lineTo(vx2, y + h * 0.55 + 13); c.stroke();
        }
        break;
      }
      case "filo": {
        /* il filo dei panni, da una parte all'altra della strada */
        y = bb - h;
        var sag = 34;
        c.strokeStyle = "rgba(30,26,22,0.9)"; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(sx, y); c.quadraticCurveTo(sx + w / 2, y + sag * 2, sx + w, y + 4); c.stroke();
        var n = Math.floor(w / 46);
        for (i = 1; i < n; i++) {
          var k2 = i / n, px2 = sx + w * k2;
          var py3 = y + (1 - (2 * k2 - 1) * (2 * k2 - 1)) * sag + 4 * k2;
          var sw2 = Math.sin(t * 1.4 + i * 1.3) * 3;
          var tipo = Math.floor(hash(q.x + i * 2.3) * 4);
          var col = ["rgba(214,206,190,0.92)", "rgba(150,32,30,0.9)", "rgba(120,116,108,0.9)", "rgba(196,170,120,0.9)"][tipo];
          c.fillStyle = col;
          c.save(); c.translate(px2, py3); c.rotate(sw2 * 0.03);
          if (tipo === 0) { c.fillRect(-12, 0, 24, 30); c.fillRect(-17, 0, 6, 12); c.fillRect(11, 0, 6, 12); }   /* camicia */
          else if (tipo === 1) { c.fillRect(-4, 0, 8, 18); c.fillRect(-4, 14, 13, 6); }                         /* calzino */
          else if (tipo === 2) { c.fillRect(-14, 0, 28, 22); }                                                   /* straccio */
          else { c.fillRect(-10, 0, 9, 34); c.fillRect(1, 0, 9, 34); c.fillRect(-10, 0, 20, 8); }               /* pantaloni */
          c.fillStyle = "rgba(20,16,12,0.9)"; c.fillRect(-2, -2, 4, 4);
          c.restore();
        }
        break;
      }
    }
    c.restore();
  }

  /* ============================================================
     LE COSE — piccole, sopra una piattaforma, con un filo di luce
     intorno perché si vedano anche da lontano
     ============================================================ */
  function disegnaCosa(c, o, sx, b, t, st) {
    if (o.presa) {
      if (!(o.via > 0)) return;
      o.via = Math.max(0, o.via - 0.025);
      if (T.luce) T.luce(c, sx, b - o.h - 12, 140 * (1 - o.via) + 20, st.luce, 0.3 * o.via, 0.2);
      return;
    }
    var y = b - o.h, bob = Math.sin(t * 2.2 + o.x) * 1.5;
    /* la luce che la fa vedere */
    var pul = 0.5 + 0.5 * Math.sin(t * 2.6 + o.x);
    if (T.luce) T.luce(c, sx, y - 12, 70, st.luce, 0.07 + 0.05 * pul, 0.15);
    c.save();
    c.translate(sx, y - 2 + bob);
    c.lineWidth = 1.4;
    switch (o.tipo) {
      case "foto": case "cartolina":
        c.rotate(-0.25);
        c.fillStyle = "rgba(232,226,210,0.95)"; c.fillRect(-11, -16, 22, 16);
        c.fillStyle = o.tipo === "foto" ? "rgba(60,80,96,0.95)" : "rgba(120,90,60,0.9)"; c.fillRect(-8, -13, 16, 10);
        if (o.tipo === "cartolina") { c.fillStyle = "rgba(170,30,26,0.9)"; c.fillRect(4, -15, 5, 5); }
        break;
      case "conchiglia":
        c.fillStyle = "rgba(226,206,190,0.95)";
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 12, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill();
        c.strokeStyle = "rgba(120,90,80,0.7)";
        for (var i = 0; i < 5; i++) { var a = Math.PI * (1.12 + i * 0.17); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11); c.stroke(); }
        break;
      case "dente":
        c.strokeStyle = "rgba(170,20,22,0.9)"; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -60); c.stroke();
        c.fillStyle = "rgba(240,236,224,0.98)";
        c.beginPath(); c.moveTo(-5, -10); c.lineTo(5, -10); c.lineTo(4, -2); c.lineTo(1, 0); c.lineTo(0, -4); c.lineTo(-1, 0); c.lineTo(-4, -2); c.closePath(); c.fill();
        break;
      case "scarpa":
        c.fillStyle = st.raggio === "160,220,255" ? "rgba(190,20,30,0.95)" : "rgba(70,40,30,0.95)";
        c.beginPath(); c.moveTo(-12, 0); c.lineTo(-12, -9); c.lineTo(-3, -9); c.lineTo(4, -4); c.lineTo(12, -3); c.lineTo(12, 0); c.closePath(); c.fill();
        c.fillStyle = "rgba(150,20,20,0.85)";
        for (i = 0; i < 4; i++) { c.beginPath(); c.arc(-8 + i * 5, -9, 1.8, 0, 6.3); c.fill(); }
        break;
      case "occhio":
        c.fillStyle = "rgba(236,232,222,0.97)"; c.beginPath(); c.arc(0, -7, 7, 0, 6.3); c.fill();
        c.fillStyle = "rgba(60,110,140,0.95)"; c.beginPath(); c.arc(fra(T.g.x - T.cam.x - sx, -2, 2), -7, 3.4, 0, 6.3); c.fill();
        c.fillStyle = "#050505"; c.beginPath(); c.arc(fra(T.g.x - T.cam.x - sx, -2, 2), -7, 1.6, 0, 6.3); c.fill();
        break;
      case "moneta":
        c.fillStyle = "rgba(214,176,80,0.97)"; c.beginPath(); c.ellipse(0, -4, 8, 4, 0, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(120,90,30,0.9)"; c.beginPath(); c.ellipse(0, -4, 5, 2.4, 0, 0, 6.3); c.stroke();
        break;
      case "chiave":
        c.strokeStyle = "rgba(200,170,100,0.97)"; c.lineWidth = 2.2;
        c.beginPath(); c.arc(-7, -4, 4, 0, 6.3); c.moveTo(-3, -4); c.lineTo(10, -4); c.lineTo(10, 0); c.moveTo(6, -4); c.lineTo(6, -1); c.stroke();
        break;
      case "orologio":
        c.fillStyle = "rgba(60,44,30,0.95)"; c.fillRect(-12, -5, 24, 4);
        c.fillStyle = "rgba(220,214,196,0.97)"; c.beginPath(); c.arc(0, -4, 6, 0, 6.3); c.fill();
        c.strokeStyle = "#111"; c.lineWidth = 1;
        var an = -t * 1.3;
        c.beginPath(); c.moveTo(0, -4); c.lineTo(Math.cos(an) * 4.5, -4 + Math.sin(an) * 4.5); c.stroke();
        break;
      case "biglietto":
        c.rotate(0.15);
        c.fillStyle = "rgba(226,210,170,0.97)"; c.fillRect(-12, -8, 24, 10);
        c.fillStyle = "rgba(170,30,26,0.9)"; c.fillRect(4, -8, 2, 10);
        c.fillStyle = "rgba(40,30,20,0.6)"; c.fillRect(-9, -5, 10, 1.4); c.fillRect(-9, -2.5, 7, 1.4);
        break;
      case "divisa":
        c.fillStyle = "rgba(30,40,62,0.97)"; c.fillRect(-13, -9, 26, 9);
        c.fillStyle = "rgba(214,180,90,0.95)"; c.beginPath(); c.arc(-5, -5, 2.6, 0, 6.3); c.fill();
        break;
      case "guanto":
        c.fillStyle = "rgba(226,140,160,0.97)";
        c.fillRect(-8, -9, 14, 9);
        for (i = 0; i < 6; i++) c.fillRect(-8 + i * 2.6, -16 + Math.abs(i - 2.5) * 1.2, 2, 8);
        break;
      case "radio":
        c.fillStyle = "rgba(90,64,44,0.97)"; c.fillRect(-11, -14, 22, 14);
        c.fillStyle = "rgba(200,190,160,0.9)"; c.beginPath(); c.arc(-4, -7, 4, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(30,30,30,0.9)"; c.beginPath(); c.moveTo(6, -14); c.lineTo(12, -26); c.stroke();
        c.strokeStyle = "rgba(" + st.luce + "," + (0.6 * pul).toFixed(3) + ")";
        for (i = 1; i < 3; i++) { c.beginPath(); c.arc(0, -7, 12 + i * 6 + pul * 4, -0.6, 0.6); c.stroke(); }
        break;
      case "lampadina":
        c.fillStyle = "rgba(236,230,210,0.85)"; c.beginPath(); c.arc(0, -11, 6.5, 0, 6.3); c.fill();
        c.fillStyle = "rgba(130,130,126,0.95)"; c.fillRect(-3.5, -5, 7, 5);
        break;
      case "occhiali":
        c.strokeStyle = "rgba(200,190,170,0.95)"; c.lineWidth = 1.6;
        c.fillStyle = "#020202";
        c.beginPath(); c.arc(-6, -5, 4.5, 0, 6.3); c.fill(); c.stroke();
        c.beginPath(); c.arc(6, -5, 4.5, 0, 6.3); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-1.5, -6); c.lineTo(1.5, -6); c.stroke();
        break;
      case "lettera":
        c.fillStyle = "rgba(230,222,204,0.97)"; c.fillRect(-12, -10, 24, 10);
        c.strokeStyle = "rgba(120,100,80,0.8)"; c.beginPath(); c.moveTo(-12, -10); c.lineTo(0, -4); c.lineTo(12, -10); c.stroke();
        c.fillStyle = "rgba(170,30,26,0.95)"; c.beginPath(); c.arc(0, -4, 2.2, 0, 6.3); c.fill();
        break;
      default:
        c.fillStyle = "rgba(220,210,190,0.95)"; c.fillRect(-7, -10, 14, 10);
    }
    c.restore();
    /* un luccichio, ogni tanto: c'è qualcosa, lassù */
    var sc = (t * 0.5 + hash(o.x)) % 1;
    if (sc < 0.12) {
      var k3 = Math.sin(sc / 0.12 * Math.PI);
      c.save();
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = "rgba(" + st.luce + "," + (0.9 * k3).toFixed(3) + ")";
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(sx + 8 - 7 * k3, y - 20); c.lineTo(sx + 8 + 7 * k3, y - 20);
      c.moveTo(sx + 8, y - 20 - 7 * k3); c.lineTo(sx + 8, y - 20 + 7 * k3);
      c.stroke();
      c.restore();
    }
  }

  P.disegna = function (t) {
    if (!S.liv) return;
    var c = T.ctx(), W = T.W(), cx = T.cam.x, b = base(), st = limbo() ? S.stileL : S.stile, i, s, sx;
    var fuori = function (x, w) { return x + w < -80 || x > W + 80; };
    c.save();
    if (scossa > 0) { c.translate((Math.random() - 0.5) * 6 * scossa, (Math.random() - 0.5) * 4 * scossa); scossa = Math.max(0, scossa - 0.04); }

    /* le quinte: prima quelle lontane, poi quelle a cui ci si attacca */
    for (i = 0; i < S.quinte.length; i++) if ((S.quinte[i].par || 1) < 1) disegnaQuinta(c, S.quinte[i], b, t, st);
    for (i = 0; i < S.quinte.length; i++) if (!((S.quinte[i].par || 1) < 1)) disegnaQuinta(c, S.quinte[i], b, t, st);
    for (i = 0; i < S.buche.length; i++) { s = S.buche[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaBuca(c, s, sx, b, st, t); }
    /* le ombre per terra di quello che sta sospeso */
    for (i = 0; i < S.sporgenze.length; i++) { s = S.sporgenze[i]; sx = s.x - cx; if (!fuori(sx, s.w)) ombra(c, sx, s.w, b, s.h); }
    for (i = 0; i < S.mobili.length; i++) { s = S.mobili[i]; sx = s.x - cx; if (!fuori(sx, s.w)) ombra(c, sx, s.w, b, s.h); }
    var lb = limbo();   /* in Limbo spine e lumini hanno colore: li disegna P.accenti */
    if (!lb) for (i = 0; i < S.spine.length; i++) { s = S.spine[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaSpine(c, s, sx, b, st, t); }
    for (i = 0; i < S.sporgenze.length; i++) { s = S.sporgenze[i]; sx = s.x - cx; if (!fuori(sx, s.w + 60)) disegnaSporgenza(c, s, sx, b, t, st, b - s.h, false); }
    for (i = 0; i < S.mobili.length; i++) { s = S.mobili[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaSporgenza(c, s, sx, b, t, st, b - s.h, true); }
    for (i = 0; i < S.fragili.length; i++) { s = S.fragili[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaFragile(c, s, sx, b, st, t); }
    for (i = 0; i < S.blocchi.length; i++) { s = S.blocchi[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaBlocco(c, s, sx, b, st, t); }
    for (i = 0; i < S.casse.length; i++) { s = S.casse[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaCassa(c, s, sx, b, st); }
    for (i = 0; i < S.molle.length; i++) { s = S.molle[i]; sx = s.x - cx; if (!fuori(sx, s.w)) disegnaMolla(c, s, sx, b, st, t); }
    for (i = 0; i < S.orme.length; i++) disegnaOrme(c, S.orme[i], b, t);
    if (!lb) for (i = 0; i < S.lumini.length; i++) { s = S.lumini[i]; sx = s.x - cx; if (sx > -60 && sx < W + 60) disegnaLumino(c, s, sx, b, t); }
    for (i = 0; i < S.cose.length; i++) { s = S.cose[i]; sx = s.x - cx; if (sx > -60 && sx < W + 60) disegnaCosa(c, s, sx, b, t, st); }
    for (i = 0; i < S.briciole.length; i++) {
      var br = S.briciole[i], k = 1 - br.t / br.dur;
      c.fillStyle = "rgba(" + br.col + "," + (0.8 * k).toFixed(3) + ")";
      c.beginPath(); c.arc(br.x - cx, b - br.h, br.r * k + 0.4, 0, 6.3); c.fill();
    }
    c.restore();
  };

  /* IN LIMBO, I DUE COLORI. Il mondo è già grigio: qui si disegna
     sopra quello che ha colore. Le spine sono rosse (rosso vuol dire
     che fa male), i lumini hanno il vetro rosso e la fiamma gialla.
     Le spine si fanno in uno strato a parte e si tingono tutte di
     rosso, così la forma resta quella di ogni zona (rovi, vetri,
     cavi) */
  P.accenti = function (t) {
    if (!S.liv || !limbo()) return;
    var c = T.ctx(), W = T.W(), cx = T.cam.x, b = base(), st = S.stileL || S.stile, i, s, sx, ci = false;
    var R = T.LIMBO.ROSSO;
    for (i = 0; i < S.spine.length; i++) {
      s = S.spine[i]; sx = s.x - cx;
      if (sx + s.w < -80 || sx > W + 80) continue;
      if (!ci) { ci = true; var sc = T.LIMBO.strato("spine", c); }
      disegnaSpine(sc, s, sx, b, st, t);
    }
    if (ci) {
      var cv = sc.canvas;
      sc.save();
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = "source-atop";
      sc.fillStyle = "rgba(" + R + ",0.92)";
      sc.fillRect(0, 0, cv.width, cv.height);
      sc.restore();
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(cv, 0, 0);
      c.restore();
      /* e un riverbero rosso per terra, che si vede anche da lontano */
      c.save();
      c.globalCompositeOperation = "lighter";
      for (i = 0; i < S.spine.length; i++) {
        s = S.spine[i]; sx = s.x - cx;
        if (sx + s.w < -80 || sx > W + 80) continue;
        var g = c.createLinearGradient(0, b - 70, 0, b + 4);
        g.addColorStop(0, "rgba(" + R + ",0)");
        g.addColorStop(1, "rgba(" + R + ",0.22)");
        c.fillStyle = g;
        c.fillRect(sx - 10, b - 70, s.w + 20, 74);
      }
      c.restore();
    }
    for (i = 0; i < S.lumini.length; i++) { s = S.lumini[i]; sx = s.x - cx; if (sx > -60 && sx < W + 60) disegnaLumino(c, s, sx, b, t); }
  };

  /* ============================================================
     IL PRIMO PIANO E LA LUCE — l'estetica di tutte le zone
     Il fondale di ogni zona è dipinto in profondità; mancava quello
     che sta più vicino di chi guarda. Adesso davanti passano sagome
     nere sfocate (erba, pali, rovi, catene, tubi), a una velocità
     più alta della camera: lo spazio si apre. E dall'alto scende una
     luce di taglio, a fasci, che si muove piano. Il coniglio no: lui
     resta com'è.
     ============================================================ */
  var PRIMO = {
    spiaggia: "erba", stazione: null, bosco: "felci", rovine: "pietre", citta: "pali",
    scalinata: "pietre", preingresso: "tubi", fabbriche: "catene", tempio: null, casa: null,
    zoan_sottosuolo: "tubi", zoan_scala: null, zoan_terra: "cavi", zoan_tane: "pietre",
    zoan_polizia: null, zoan_stanza: null, zoan_scalata: "cavi", zoan_apice: null, zoan_bosco: "felci"
  };
  var RAGGI = {
    spiaggia: ["255,214,170", 0.05], bosco: ["255,140,110", 0.06], rovine: ["240,226,200", 0.05],
    citta: ["255,210,160", 0.045], preingresso: ["200,220,255", 0.035], fabbriche: ["255,240,210", 0.05],
    scalinata: ["220,226,255", 0.04], zoan_sottosuolo: ["140,230,200", 0.035], zoan_terra: ["200,160,255", 0.04],
    zoan_tane: ["255,190,120", 0.05], zoan_bosco: ["255,226,150", 0.07], zoan_scalata: ["200,210,255", 0.04]
  };

  function sagomaPrimo(c, tipo, x, H, k, t, alto) {
    var i;
    c.fillStyle = "rgba(4,3,3,0.94)";
    c.strokeStyle = "rgba(4,3,3,0.94)";
    switch (tipo) {
      case "erba":
      case "felci": {
        var n = 7 + Math.floor(k * 6);
        c.lineWidth = tipo === "felci" ? 3 : 2;
        for (i = 0; i < n; i++) {
          var bx = x + (i - n / 2) * 7, hh = 40 + hash(k * 9 + i) * (tipo === "felci" ? 90 : 60);
          var sw = Math.sin(t * 1.3 + bx * 0.02) * 8;
          c.beginPath(); c.moveTo(bx, H + 4); c.quadraticCurveTo(bx + sw * 0.5, H - hh * 0.6, bx + sw + (i - n / 2) * 4, H - hh); c.stroke();
        }
        if (alto) {
          /* un tronco che passa davanti, dal basso al bordo di sopra */
          c.beginPath(); c.moveTo(x - 30, H + 4); c.lineTo(x - 18, -10); c.lineTo(x + 20, -10); c.lineTo(x + 34, H + 4); c.closePath(); c.fill();
        }
        return;
      }
      case "pietre": {
        c.beginPath(); c.moveTo(x - 60, H + 4); c.lineTo(x - 44, H - 26 - k * 20); c.lineTo(x + 10, H - 40 - k * 26); c.lineTo(x + 56, H - 18); c.lineTo(x + 66, H + 4); c.closePath(); c.fill();
        if (alto) { c.fillRect(x - 22, -10, 44, H + 14); }
        return;
      }
      case "pali": {
        c.fillRect(x - 5, H - 150 - k * 80, 10, 160 + k * 80);
        c.fillRect(x - 26, H - 150 - k * 80, 52, 6);
        if (alto) { c.lineWidth = 2; c.beginPath(); c.moveTo(x, H - 150 - k * 80); c.quadraticCurveTo(x + 200, H - 100, x + 420, H - 170); c.stroke(); }
        return;
      }
      case "tubi": {
        c.fillRect(x - 200, H - 34 - k * 20, 400, 22);
        c.fillRect(x - 210, H - 40 - k * 20, 14, 34);
        c.fillRect(x + 196, H - 40 - k * 20, 14, 34);
        if (alto) c.fillRect(x - 14, -10, 28, H);
        return;
      }
      case "catene":
      case "cavi": {
        c.lineWidth = tipo === "catene" ? 5 : 3;
        var y0 = -10, y1 = H * (0.25 + k * 0.4);
        var sw2 = Math.sin(t * 0.7 + x * 0.01) * 10;
        c.beginPath(); c.moveTo(x, y0); c.quadraticCurveTo(x + sw2, y1 * 0.6, x + sw2 * 1.4, y1); c.stroke();
        if (tipo === "catene") { c.beginPath(); c.arc(x + sw2 * 1.4, y1 + 10, 10, 0, 6.3); c.stroke(); }
        else { c.beginPath(); c.moveTo(x - 300, -10); c.quadraticCurveTo(x, H * 0.18 + k * 30, x + 300, -10); c.stroke(); }
        if (alto) c.fillRect(x - 16, -10, 32, H + 20);
        return;
      }
    }
  }

  P.primoPiano = function (t) {
    var z = T.zona && T.zona();
    if (!z || !z.mod || z.mod.treD || z.mod.senzaConiglio) return;
    var c = T.ctx(), W = T.W(), H = T.H(), cx = T.cam.x;
    var id = z.id;

    /* la luce di taglio: tre fasci, che si spostano piano */
    var rg = RAGGI[id];
    /* in Limbo la luce non ha colore, e si vede di più */
    if (limbo()) rg = [T.LIMBO.GIALLO, (rg ? rg[1] : 0.04) * 1.5];
    if (rg) {
      c.save();
      c.globalCompositeOperation = "lighter";
      for (var r = 0; r < 3; r++) {
        var rx = ((r * 0.37 + 0.12) * W * 1.6 - cx * 0.12 + Math.sin(t * 0.05 + r) * 60) % (W * 1.6);
        var larg = W * (0.08 + r * 0.035);
        var g = c.createLinearGradient(rx, 0, rx + H * 0.45, H);
        var al = rg[1] * (0.7 + 0.3 * Math.sin(t * 0.4 + r * 2));
        g.addColorStop(0, "rgba(" + rg[0] + "," + al.toFixed(3) + ")");
        g.addColorStop(0.7, "rgba(" + rg[0] + "," + (al * 0.35).toFixed(3) + ")");
        g.addColorStop(1, "rgba(" + rg[0] + ",0)");
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(rx, -10); c.lineTo(rx + larg, -10);
        c.lineTo(rx + larg + H * 0.45, H); c.lineTo(rx + H * 0.45 - larg * 0.4, H);
        c.closePath(); c.fill();
      }
      c.restore();
    }

    /* il primo piano: sagome che passano svelte, in basso */
    var tipo = PRIMO[id];
    if (tipo) {
      var PAR = 1.45, PASSO = 460;
      var px0 = cx * PAR;
      var k0 = Math.floor((px0 - 200) / PASSO), k1 = Math.ceil((px0 + W + 200) / PASSO);
      c.save();
      for (var k = k0; k <= k1; k++) {
        var hk = hash(k * 3.17 + 11);
        if (hk < 0.42) continue;                /* non tutte: è un primo piano, non un muro */
        var x = k * PASSO + hash(k * 7.7) * PASSO * 0.6 - px0;
        var alto = hash(k * 1.91 + 5) > 0.86;   /* ogni tanto qualcosa attraversa tutto lo schermo */
        c.globalAlpha = alto ? 0.72 : 0.9;
        sagomaPrimo(c, tipo, x, H, hk, t, alto);
      }
      c.restore();
    }
  };

  /* ============================================================
     IL SEGNO IN ALTO — i lumini, quando se ne prende uno; e il buio
     breve di quando si riparte dopo una caduta
     ============================================================ */
  P.hud = function () {
    var c = T.ctx(), W = T.W(), H = T.H();
    if (S.nero > 0) {
      c.fillStyle = "rgba(3,2,2," + Math.min(1, S.nero * 1.4).toFixed(3) + ")";
      c.fillRect(0, 0, W, H);
    }
    if (S.lumT > 0 && S.liv) {
      var a = Math.min(1, S.lumT / 0.6, (3.2 - S.lumT) / 0.3);
      c.save();
      c.globalAlpha = Math.max(0, a);
      c.textAlign = "center";
      c.textBaseline = "middle";
      var fs = Math.round(Math.max(13, Math.min(19, W / 70)));
      c.font = "700 " + fs + "px Inconsolata, Consolas, monospace";
      var txt = "✦ " + S.lumN + " / " + TOTALE;
      c.fillStyle = "rgba(10,6,4,0.55)";
      var tw = c.measureText(txt).width + 30;
      c.fillRect(W / 2 - tw / 2, 18, tw, fs + 14);
      c.fillStyle = "rgba(255,214,160,0.95)";
      c.fillText(txt, W / 2, 18 + (fs + 14) / 2);
      if (S.lumCura) {
        c.font = "500 " + Math.round(fs * 0.7) + "px Inconsolata, Consolas, monospace";
        c.fillStyle = "rgba(255,190,170,0.85)";
        c.fillText("+ ♥", W / 2, 18 + fs + 26);
      }
      c.restore();
    }
    /* le cose trovate: il conto, sotto */
    if (S.coseT > 0 && S.liv) {
      var a2 = Math.min(1, S.coseT / 0.6, (4.2 - S.coseT) / 0.3);
      c.save();
      c.globalAlpha = Math.max(0, a2);
      c.textAlign = "center";
      c.textBaseline = "middle";
      var fs2 = Math.round(Math.max(13, Math.min(19, W / 70)));
      c.font = "700 " + fs2 + "px Inconsolata, Consolas, monospace";
      var txt2 = "◆ " + S.coseN + " / " + TOTALE_COSE;
      var tw2 = c.measureText(txt2).width + 30;
      var y2 = S.lumT > 0 ? 18 + fs2 + 22 : 18;
      c.fillStyle = "rgba(10,6,4,0.55)";
      c.fillRect(W / 2 - tw2 / 2, y2, tw2, fs2 + 14);
      c.fillStyle = "rgba(236,232,220,0.95)";
      c.fillText(txt2, W / 2, y2 + (fs2 + 14) / 2);
      c.restore();
    }
  };

  /* PER LE PROVE: si arriva dappertutto? Una visita in larghezza fra
     le superfici della mappa (terra fra le buche, assi, blocchi, lastre,
     le piattaforme che vanno ai loro estremi, i funghi) con i salti
     che il coniglio sa fare davvero: sale di 150 (dai funghi di 350),
     e salta più lontano se scende. Dice quali lumini e quali cose
     restano dove non si arriva. Non cambia niente. */
  P.verifica = function (id, k) {
    var L = LIVELLI[id];
    if (!L) return null;
    k = k || 1;
    var sup = [], i, s, lungo = (T.zona && T.zona() && T.zona().mod && T.zona().id === id) ? T.zona().mod.lungo : 13000;
    var buche = (L.buche || []).slice().sort(function (a, b) { return a.x - b.x; });
    var x0 = 0;
    for (i = 0; i < buche.length; i++) { sup.push({ x0: x0, x1: buche[i].x, h: 0, n: "terra" }); x0 = buche[i].x + buche[i].w; }
    sup.push({ x0: x0, x1: lungo, h: 0, n: "terra" });
    function add(a, n, hh) { for (var j = 0; j < (a || []).length; j++) { s = a[j]; sup.push({ x0: s.x, x1: s.x + s.w, h: (hh ? hh(s) : s.h) * k, n: n + j, molla: n === "molla" }); } }
    add(L.sporgenze, "sporgenza"); add(L.blocchi, "blocco"); add(L.fragili, "fragile");
    add(L.casse, "cassa"); add(L.molle, "molla", function () { return 30; });
    (L.mobili || []).forEach(function (m, j) {
      /* chi ci sale sopra in basso, viene portato in alto */
      sup.push({ x0: m.x - Math.abs(m.ax || 0), x1: m.x + m.w + Math.abs(m.ax || 0), h: Math.max(0, m.h - Math.abs(m.ay || 0)) * k, alto: (m.h + Math.abs(m.ay || 0)) * k, n: "mobile" + j });
    });
    var visto = [], coda = [];
    for (i = 0; i < sup.length; i++) if (sup[i].n === "terra" && sup[i].x0 <= 300 && sup[i].x1 >= 200) { visto[i] = true; coda.push(i); }
    while (coda.length) {
      var a = sup[coda.shift()];
      for (i = 0; i < sup.length; i++) {
        if (visto[i]) continue;
        var bS = sup[i], dh = bS.h - (a.alto != null ? a.alto : a.h);
        if (a.alto != null && bS.h >= a.h && bS.h <= a.alto) dh = 0;
        var su = a.molla ? 350 : 150;
        if (dh > su) continue;
        var gap = Math.max(0, bS.x0 - a.x1, a.x0 - bS.x1);
        var max = dh > 0 ? (a.molla ? 260 : 200) : 280 + Math.min(220, -dh * 0.6);
        if (gap > max) continue;
        visto[i] = true; coda.push(i);
      }
    }
    var no = [];
    (L.lumini || []).forEach(function (l, j) {
      var ok = sup.some(function (s2, q) { return visto[q] && l.x >= s2.x0 - 20 && l.x <= s2.x1 + 20 && l.h * k - s2.h >= -16 && l.h * k - s2.h <= (s2.molla ? 380 : 240); });
      if (!ok) no.push("lumino " + j + " (" + l.x + ")");
    });
    (L.cose || []).forEach(function (o, j) {
      var ok = sup.some(function (s2, q) { return visto[q] && o.x >= s2.x0 && o.x <= s2.x1 && Math.abs(o.h * k - s2.h) < 30; });
      if (!ok) no.push("cosa " + j + " " + o.tipo + " (" + o.x + ")");
    });
    var mai = sup.filter(function (s2, q) { return !visto[q]; }).map(function (s2) { return s2.n + "@" + Math.round(s2.x0); });
    return { zona: id, irraggiungibili: no, superficiMai: mai };
  };

  /* per le prove: dove sta il coniglio, su cosa, e quanti lumini */
  P.stato = function () {
    return {
      zona: S.id, attivo: !!S.liv, su: S.su ? (S.su.tipo || S.su.forma || "?") : null,
      lumini: contaPresi(), totale: TOTALE, sicuro: Math.round(S.sicuro),
      casse: S.casse.map(function (c) { return { x: Math.round(c.x), alt: Math.round(c.alt) }; })
    };
  };
  P.azzeraLumini = function () { presi = {}; salvaPresi(); };
})(typeof window !== "undefined" ? window : globalThis);
