/* ============================================================
   LE TERRE — LA LUCE DI LIMBO (limbo.js)

   Le terre in bianco e nero. Il colore se ne va da tutto quello
   che è mondo; dietro c'è una luce pallida nella nebbia, lontano le
   cose si fanno grigio chiaro, vicino diventano sagome nere, e la
   terra sotto i piedi è inchiostro. Sopra tutto la pellicola: trema
   un poco, ha la polvere, ha i bordi scuri.

   Il coniglio no. Lui si disegna dopo che il mondo ha perso il
   colore, e resta com'è: l'unica cosa viva in un posto spento.

   SPENTO DI SERIE: i colori delle terre sono quelli del sito, e
   vanno bene così. Si accende solo a mano, con ?limbo=1.
   ============================================================ */
(function (root) {
  "use strict";

  var M = root.MUSEO || (root.MUSEO = {});
  var T = M.TERRE;
  if (!T) return;

  var L = T.LIMBO = {};

  /* ogni zona la sua luce: dove sta il sole velato (lx, ly, in
     frazioni dello schermo), quanto è forte, quanta foschia c'è
     all'orizzonte, e quanto si schiacciano i grigi (buio) */
  var TONI = {
    _: { lx: 0.62, ly: 0.26, luce: 0.62, foschia: 0.34, buio: 0.55 },
    spiaggia: { lx: 0.70, ly: 0.30, luce: 0.70, foschia: 0.40, buio: 0.50 },
    stazione: { lx: 0.50, ly: 0.18, luce: 0.45, foschia: 0.22, buio: 0.55 },
    bosco: { lx: 0.50, ly: 0.14, luce: 0.66, foschia: 0.46, buio: 0.62, sole: "rosso" },
    rovine: { lx: 0.30, ly: 0.24, luce: 0.66, foschia: 0.40, buio: 0.50 },
    citta: { lx: 0.66, ly: 0.22, luce: 0.60, foschia: 0.36, buio: 0.55 },
    tempio: { lx: 0.50, ly: 0.20, luce: 0.56, foschia: 0.34, buio: 0.60, sole: "rosso" },
    fabbriche: { lx: 0.40, ly: 0.20, luce: 0.62, foschia: 0.42, buio: 0.58 },
    preingresso: { lx: 0.56, ly: 0.22, luce: 0.56, foschia: 0.34, buio: 0.56 },
    zoan_sottosuolo: { lx: 0.50, ly: 0.12, luce: 0.50, foschia: 0.30, buio: 0.62 },
    zoan_terra: { lx: 0.60, ly: 0.20, luce: 0.60, foschia: 0.36, buio: 0.58 }
  };

  /* I COLORI SONO QUATTRO: bianco, nero, giallo, rosso. Il bianco e il
     nero sono il mondo; il giallo è la luce (il sole, gli aloni, i
     fasci, i lumini); il rosso è il pericolo (le spine, il sole del
     bosco, che è un occhio). Nient altro ha colore */
  L.GIALLO = "255,204,40";
  L.ROSSO = "214,28,22";

  /* le manopole di tutte le zone insieme */
  L.REG = { luce: 0.8, foschia: 0.75, buio: 0.2 };

  function spento() { return !(T.query && T.query("limbo") === "1"); }

  /* vale per questa zona? Solo nel 2D: il 3D ha la sua luce */
  L.on = function (m) {
    if (spento()) return false;
    if (!m) { var z = T.zona && T.zona(); m = z && z.mod; }
    return !!(m && !m.treD && !m.colore);
  };

  /* ---------------- gli strati: tele grandi quanto lo schermo ---------------- */
  var tele = {};
  function tela(nome, cv) {
    var s = tele[nome];
    if (!s) s = tele[nome] = root.document.createElement("canvas");
    if (s.width !== cv.width || s.height !== cv.height) { s.width = cv.width; s.height = cv.height; }
    var c = s.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    if (typeof c.filter === "string") c.filter = "none";
    c.clearRect(0, 0, s.width, s.height);
    return c;
  }

  /* uno strato pulito, con la stessa trasformazione del disegno vero:
     chi ci disegna sopra non si accorge di niente */
  L.strato = function (nome, c) {
    var s = tela(nome, c.canvas);
    if (c.getTransform && s.setTransform) s.setTransform(c.getTransform());
    s.imageSmoothingEnabled = c.imageSmoothingEnabled;
    return s;
  };

  /* il filtro del canvas c'è dappertutto tranne che nei Safari vecchi:
     lì il grigio si fa con le fusioni */
  var filtro = null;
  function haFiltro() {
    if (filtro != null) return filtro;
    filtro = false;
    try {
      var p = root.document.createElement("canvas"); p.width = p.height = 2;
      var pc = p.getContext("2d");
      if (typeof pc.filter === "string") {
        pc.filter = "grayscale(1)"; pc.fillStyle = "#ff0000"; pc.fillRect(0, 0, 2, 2);
        var d = pc.getImageData(0, 0, 1, 1).data;
        filtro = Math.abs(d[0] - d[1]) < 24;
      }
    } catch (e) { filtro = false; }
    return filtro;
  }

  function grigioFuso(sc) {
    var cv = sc.canvas, cp = tela("copia", cv);
    cp.drawImage(cv, 0, 0);
    sc.save();
    sc.setTransform(1, 0, 0, 1, 0, 0);
    sc.globalCompositeOperation = "saturation"; sc.fillStyle = "#808080"; sc.fillRect(0, 0, cv.width, cv.height);
    sc.globalCompositeOperation = "destination-in"; sc.drawImage(cp.canvas, 0, 0);
    sc.restore();
  }

  /* lo strato torna sul disegno vero, senza colore. scuro: 0..1,
     quanto si spegne (le cose davanti sono più nere di quelle dietro) */
  L.posa = function (c, sc, scuro) {
    var cv = sc.canvas;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    if (haFiltro()) {
      c.filter = "grayscale(1)" + (scuro ? " brightness(" + (1 - scuro).toFixed(3) + ")" : "");
      c.drawImage(cv, 0, 0);
      c.filter = "none";
    } else {
      grigioFuso(sc);
      c.drawImage(cv, 0, 0);
      if (scuro) {
        /* senza filtro: si scurisce solo dove c'è qualcosa */
        var sc2 = tela("scuro", cv);
        sc2.drawImage(cv, 0, 0);
        sc2.globalCompositeOperation = "source-in";
        sc2.fillStyle = "rgba(0,0,0," + scuro.toFixed(3) + ")";
        sc2.fillRect(0, 0, cv.width, cv.height);
        c.drawImage(sc2.canvas, 0, 0);
      }
    }
    c.restore();
  };

  /* ---------------- il rosso che resta ----------------
     Gli alberi degli occhi restano rossi. La zona chiama L.mezzo a metà
     del suo disegno: quello che c'è già (il cielo, la terra lontana)
     perde il colore subito, gli alberi si disegnano in uno strato che
     si tinge di rosso, e quello che viene dopo (ragni, corteo) va in
     uno strato grigio. Il mondo, a fine disegno, non rifà il grigio. */
  L.fatto = false;
  L.mezzo = function (c, t) {
    if (L.fatto || !L.on()) return false;
    var z = T.zona && T.zona();
    L.grada(c, z && z.mod, t);
    L.fatto = true;
    return true;
  };
  /* lo strato torna sul disegno vero in rosso e nero: il chiaro resta
     chiaro (gli occhi sono bianchi), lo scuro si fa sangue */
  L.tingi = function (c, sc) {
    var cv = sc.canvas;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    if (haFiltro()) {
      c.filter = "grayscale(1) sepia(1) saturate(9) hue-rotate(-40deg) contrast(1.15)";
      c.drawImage(cv, 0, 0);
      c.filter = "none";
    } else {
      grigioFuso(sc);
      sc.save(); sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.globalCompositeOperation = "source-atop";
      sc.fillStyle = "rgba(" + L.ROSSO + ",0.6)";
      sc.fillRect(0, 0, cv.width, cv.height);
      sc.restore();
      c.drawImage(cv, 0, 0);
    }
    c.restore();
  };

  /* ---------------- 1 · il mondo perde il colore ---------------- */
  L.grada = function (c, m, t) {
    var W = T.W(), H = T.H(), cv = c.canvas, cx = (T.cam && T.cam.x) || 0;
    var z = T.zona && T.zona(), id = z ? z.id : "_";
    var P0 = TONI[id] || TONI._, RG = L.REG;
    var P = { sole: P0.sole === "rosso" ? L.ROSSO : L.GIALLO, lx: P0.lx, ly: P0.ly, luce: P0.luce * RG.luce, foschia: P0.foschia * RG.foschia, buio: Math.min(1, P0.buio + RG.buio) };
    var fondo = m && m.fondo ? m.fondo(t) : H * 0.8;
    if (!isFinite(fondo)) fondo = H * 0.8;
    c.save();
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    c.globalAlpha = 1;

    /* il colore se ne va */
    c.globalCompositeOperation = "saturation";
    c.fillStyle = "#808080";
    c.fillRect(0, 0, W, H);

    /* i grigi si schiacciano verso il nero: il disegno moltiplicato
       per se stesso. Restano chiare solo le cose davvero chiare */
    if (P.buio) {
      c.globalCompositeOperation = "multiply";
      c.globalAlpha = P.buio;
      c.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, W, H);
      c.globalAlpha = 1;
    }

    /* la luce dietro: un sole pallido nella nebbia, che scivola
       appena quando si cammina */
    var lx = W * (P.lx + 0.07 * Math.sin(cx * 0.00035)), ly = H * P.ly;
    var R = Math.max(W, H) * 0.95;
    var g = c.createRadialGradient(lx, ly, 0, lx, ly, R);
    g.addColorStop(0, "rgba(" + P.sole + "," + Math.min(1, P.luce * 1.25).toFixed(3) + ")");
    g.addColorStop(0.07, "rgba(" + P.sole + "," + (P.luce * 0.8).toFixed(3) + ")");
    g.addColorStop(0.18, "rgba(212,212,212," + (P.luce * 0.72).toFixed(3) + ")");
    g.addColorStop(0.5, "rgba(160,160,160," + (P.luce * 0.34).toFixed(3) + ")");
    g.addColorStop(1, "rgba(90,90,90,0)");
    c.globalCompositeOperation = "screen";
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    /* la foschia: verso l'orizzonte tutto si fa grigio chiaro, e
       quello che è lontano sembra lontano */
    var hy = fondo - H * 0.46;
    var gh = c.createLinearGradient(0, hy, 0, fondo + 6);
    gh.addColorStop(0, "rgba(176,176,176,0)");
    gh.addColorStop(0.62, "rgba(176,176,176," + (P.foschia * 0.75).toFixed(3) + ")");
    gh.addColorStop(1, "rgba(166,166,166," + P.foschia.toFixed(3) + ")");
    c.fillStyle = gh;
    c.fillRect(0, hy, W, fondo + 6 - hy);

    /* la terra: dal suolo in giù è inchiostro */
    var gt = c.createLinearGradient(0, fondo - 10, 0, H);
    gt.addColorStop(0, "rgb(255,255,255)");
    gt.addColorStop(0.08, "rgb(72,72,72)");
    gt.addColorStop(1, "rgb(10,10,10)");
    c.globalCompositeOperation = "multiply";
    c.fillStyle = gt;
    c.fillRect(0, fondo - 10, W, H - fondo + 10);

    /* il cielo si chiude in alto */
    var gc = c.createLinearGradient(0, 0, 0, H * 0.42);
    gc.addColorStop(0, "rgb(104,104,104)");
    gc.addColorStop(1, "rgb(255,255,255)");
    c.fillStyle = gc;
    c.fillRect(0, 0, W, H * 0.42);

    c.restore();
  };

  /* ---------------- 2 · la polvere nell'aria ---------------- */
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  L.aria = function (c, t) {
    var W = T.W(), H = T.H(), cx = (T.cam && T.cam.x) || 0;
    c.save();
    c.globalCompositeOperation = "screen";
    for (var i = 0; i < 46; i++) {
      var par = 0.25 + hash(i * 3.3) * 0.9;
      var x = ((hash(i * 1.7) * W * 1.4 - cx * par + Math.sin(t * 0.3 + i) * 30) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
      var y = ((hash(i * 9.1) * H + Math.sin(t * 0.21 + i * 2.1) * 40 - t * (4 + hash(i) * 6)) % H + H) % H;
      var r = 0.6 + hash(i * 4.4) * 1.6 * par;
      c.fillStyle = "rgba(240,240,240," + (0.10 + 0.22 * hash(i * 6.1)).toFixed(3) + ")";
      c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
    }
    c.restore();
  };

  /* ---------------- 3 · la pellicola, sopra a tutto ---------------- */
  var graffi = [];
  L.finale = function (c, m, t, dt) {
    var W = T.W(), H = T.H(), cv = c.canvas;
    c.save();
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";

    /* il proiettore trema: la luce va e viene di poco */
    var fl = 0.03 + 0.025 * Math.sin(t * 23.1) * Math.sin(t * 7.7);
    if (Math.random() < 0.03) fl += 0.06;
    if (fl > 0) { c.fillStyle = "rgba(0,0,0," + fl.toFixed(3) + ")"; c.fillRect(0, 0, W, H); }

    /* la polvere sulla pellicola: un fotogramma e via */
    var n = Math.random() < 0.55 ? 1 + Math.floor(Math.random() * 3) : 0;
    for (var i = 0; i < n; i++) {
      var chiaro = Math.random() < 0.35;
      c.fillStyle = chiaro ? "rgba(240,240,240,0.30)" : "rgba(6,6,6,0.55)";
      c.beginPath();
      c.ellipse(Math.random() * W, Math.random() * H, 0.6 + Math.random() * 1.8, 0.6 + Math.random() * 1.2, Math.random() * 3, 0, 6.3);
      c.fill();
    }
    /* un capello, ogni tanto: resta qualche fotogramma */
    if (Math.random() < 0.012 && graffi.length < 2) {
      graffi.push({ x: Math.random() * W, y: Math.random() * H, l: 14 + Math.random() * 30, a: Math.random() * 6.3, k: Math.random() * 1.2 - 0.6, v: 0.12 + Math.random() * 0.2 });
    }
    c.strokeStyle = "rgba(8,8,8,0.5)";
    c.lineWidth = 0.8;
    for (var g = graffi.length - 1; g >= 0; g--) {
      var gr = graffi[g];
      gr.v -= dt || 0.016;
      if (gr.v <= 0) { graffi.splice(g, 1); continue; }
      var ex = gr.x + Math.cos(gr.a) * gr.l, ey = gr.y + Math.sin(gr.a) * gr.l;
      c.beginPath(); c.moveTo(gr.x, gr.y);
      c.quadraticCurveTo((gr.x + ex) / 2 + gr.k * gr.l, (gr.y + ey) / 2 - gr.k * gr.l, ex, ey);
      c.stroke();
    }
    /* la riga verticale che corre: la pellicola rigata */
    var rx = (Math.sin(t * 0.37) * 0.5 + 0.5) * W + Math.sin(t * 13) * 2;
    c.fillStyle = "rgba(240,240,240," + (0.035 + 0.02 * Math.sin(t * 9)).toFixed(3) + ")";
    c.fillRect(rx, 0, 1, H);

    /* i bordi scuri: si guarda dentro un buco */
    var gv = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.30, W / 2, H * 0.5, Math.max(W, H) * 0.78);
    gv.addColorStop(0, "rgba(0,0,0,0)");
    gv.addColorStop(0.6, "rgba(0,0,0,0.22)");
    gv.addColorStop(1, "rgba(0,0,0,0.78)");
    c.fillStyle = gv;
    c.fillRect(0, 0, W, H);

    c.restore();
  };

  /* il grigio di un colore: serve a chi ha una nebbia colorata */
  L.grigio = function (col) {
    var r, g, b, m;
    if (typeof col !== "string") return col;
    if ((m = /^#([0-9a-f]{6})$/i.exec(col))) {
      var v = parseInt(m[1], 16); r = v >> 16; g = (v >> 8) & 255; b = v & 255;
      var y = Math.round(0.3 * r + 0.59 * g + 0.11 * b);
      return "rgb(" + y + "," + y + "," + y + ")";
    }
    if ((m = /^(\d+)\s*,\s*(\d+)\s*,\s*(\d+)$/.exec(col))) {
      var y2 = Math.round(0.3 * m[1] + 0.59 * m[2] + 0.11 * m[3]);
      return y2 + "," + y2 + "," + y2;
    }
    return col;
  };
})(typeof window !== "undefined" ? window : globalThis);
