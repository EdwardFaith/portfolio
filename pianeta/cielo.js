/* ============================================================
   IL PIANETA — IL CIELO (cielo.js)
   Il giorno e la notte, e quello che si vede lontano.

   Il giorno dura dodici minuti. Il sole è un occhio — come nel
   viaggio in metro — e ogni tanto si chiude. Di notte c'è una falce
   di luna, le stelle, e la luce scende quasi a niente: le lampade e i
   lumini diventano l'unica cosa.

   Dietro, tre file di sagome che scorrono più piano del coniglio, una
   per bioma: i grattacieli affondati del mare, i tronchi enormi del
   bosco rosso (e il ragno grande come il sole che attraversa il
   cielo, finché è vivo), le colonne delle rovine, i palazzi di marmo,
   i camini delle fabbriche, e sulla piana la lumaca e il carro armato
   che si inseguono sull'orizzonte senza raggiungersi mai.
   Sotto terra il cielo non c'è più: c'è la roccia lontana, e il buio.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, W = P.W, TS = P.TS;

  var CI = P.CI = {};
  var GIORNO = CI.GIORNO = 720;

  /* ora: 0 mezzanotte, 0.25 alba, 0.5 mezzogiorno, 0.75 tramonto */
  CI.elevazione = function (ora) { return Math.sin((ora - 0.25) * Math.PI * 2); };
  CI.sole = function (ora) {
    var e = CI.elevazione(ora);
    return 0.3 + 0.7 * u.liscio(u.fra((e + 0.15) / 0.45, 0, 1));
  };
  CI.notte = function (ora) { return CI.elevazione(ora) < -0.06; };

  var COL = {
    mare: ["#141a20", "#4a5258", "#5a6466"],
    spiaggia: ["#1c1f24", "#5e5a50", "#7a7060"],
    bosco: ["#170607", "#4e1110", "#6e1a16"],
    rovine: ["#221c14", "#7a6a4c", "#9a8458"],
    /* Lucidus City: il cielo è il fumo della città, controluce */
    citta: ["#0c0b14", "#3a3346", "#5e4c5a"],
    /* le altre tre città: la carta ingiallita, lo schermo, la luce che non si spegne */
    biblos: ["#1a1612", "#6a5c44", "#a8987a"],
    partita: ["#0a0c22", "#2a3a8a", "#5a7ad8"],
    veglia: ["#1a140a", "#6a5430", "#c8a868"],
    fabbriche: ["#181812", "#5c5a40", "#7a744c"],
    piana: ["#241e14", "#7c6a44", "#a08454"],
    /* le regioni del mondo grande: ognuna col suo cielo */
    palude: ["#0e100c", "#3a3a2c", "#55523e"],
    capelli: ["#120a0c", "#3a2226", "#4e2c2c"],
    grano: ["#2a2824", "#9a968a", "#c8c2b0"],
    allagata: ["#0c1218", "#34424c", "#4a5a62"],
    lunapark: ["#120814", "#3e2240", "#6a3450"],
    ghiaccio: ["#2a2c30", "#a8aab0", "#dcdad4"],
    televisori: ["#0e1416", "#3c5054", "#5a7478"],
    balena: ["#161012", "#4a3a3c", "#6a5452"],
    antenne: ["#0a0c14", "#2c3040", "#464a5c"],
    denti: ["#26221a", "#8a8068", "#bcb08c"]
  };
  var NOTTE = ["#030306", "#0c0e16", "#12141c"];

  function cieloCol(id, notte, alba) {
    var c = COL[id] || COL.spiaggia;
    if (alba > 0) c = [u.mix(c[0], "#2a1418", alba * 0.5), u.mix(c[1], "#a04a2a", alba * 0.6), u.mix(c[2], "#d07a3a", alba * 0.7)];
    return [u.mix(c[0], NOTTE[0], notte), u.mix(c[1], NOTTE[1], notte), u.mix(c[2], NOTTE[2], notte)];
  }

  var stelle = [];
  for (var i = 0; i < 140; i++) stelle.push({ x: Math.random(), y: Math.random() * 0.7, s: Math.random() < 0.15 ? 2 : 1, f: Math.random() * 6 });
  var cenere = [];
  for (i = 0; i < 70; i++) cenere.push({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, s: 1 + Math.random() * 2 });

  /* ============================================================
     LE SAGOME LONTANE — tre file per bioma
     ============================================================ */
  function fila(c, id, liv, camX, base, vw, vh, t, col, alfa) {
    var f = [0.06, 0.16, 0.32][liv];
    var off = camX * f;
    var passo = [150, 110, 80][liv];
    var i0 = Math.floor(off / passo) - 1, i1 = Math.floor((off + vw) / passo) + 1;
    c.save();
    c.globalAlpha = alfa;
    c.fillStyle = col;
    c.strokeStyle = col;
    for (var i = i0; i <= i1; i++) {
      var x = i * passo - off;
      var h = u.hash(i * 7.31 + liv * 91 + id.length * 13);
      var h2 = u.hash(i * 3.17 + liv * 37);
      sagoma(c, id, liv, x, base, passo, h, h2, t, i);
    }
    c.restore();
  }

  var SAGOME = { mare: 1, spiaggia: 1, bosco: 1, rovine: 1, citta: 1, fabbriche: 1, piana: 1, lunapark: 1, televisori: 1, antenne: 1, balena: 1, allagata: 1, palude: 1, capelli: 1, grano: 1, ghiaccio: 1, denti: 1 };
  function sagoma(c, id, liv, x, base, passo, h, h2, t, i) {
    var k = 1 - liv * 0.25;
    switch (id) {
      case "mare": case "spiaggia": {
        if (liv === 0 || (liv === 1 && h < 0.5)) {
          /* un grattacielo affondato, storto, con le finestre vuote */
          var w = 40 + h * 60, alt = (120 + h2 * 220) * k;
          c.save(); c.translate(x + passo / 2, base); c.rotate((h - 0.5) * 0.18);
          c.fillRect(-w / 2, -alt, w, alt + 40);
          c.globalCompositeOperation = "destination-out";
          for (var r = 0; r < alt / 18 - 1; r++) for (var q = 0; q < w / 12 - 1; q++) if (u.hash(i * 31 + r * 7 + q) < 0.4) c.fillRect(-w / 2 + 5 + q * 12, -alt + 8 + r * 18, 5, 8);
          c.restore();
        } else if (liv === 2 && h < 0.4) {
          /* un lampione a croce */
          c.fillRect(x, base - 90, 3, 90); c.fillRect(x - 12, base - 80, 27, 3);
        }
        break;
      }
      case "bosco": {
        var tw = (liv === 0 ? 30 : liv === 1 ? 22 : 14) + h * 16;
        c.fillRect(x + h2 * passo * 0.5, base - 900, tw, 960);
        if (liv > 0) {
          c.beginPath(); c.arc(x + h2 * passo * 0.5 + tw / 2, base - 200 - h * 160, 40 + h * 50, 0, 6.3); c.fill();
        }
        break;
      }
      case "rovine": {
        if (liv === 0) {
          c.beginPath(); c.moveTo(x - 40, base); c.lineTo(x + passo / 2, base - 120 - h * 160); c.lineTo(x + passo + 40, base); c.fill();
        } else {
          var ch = (60 + h * 140) * k;
          c.fillRect(x + 10, base - ch, 14, ch);
          c.fillRect(x + 4, base - ch - 6, 26, 6);
          if (h2 < 0.35) { c.beginPath(); c.arc(x + 50, base - ch * 0.8, 30, Math.PI, 0); c.lineWidth = 8; c.stroke(); }
        }
        break;
      }
      case "citta": {
        /* LUCIDUS CITY da lontano: torri strette e altissime, antenne,
           le finestre accese a file, e sui tetti i cartelloni che sono
           figure. Nella fila più lontana, ogni tanto, il megapalazzo
           della Lucidus col suo lume in cima */
        if (liv === 0 && ((i % 9) + 9) % 9 === 4) { megapalazzo(c, x, base, passo, t); break; }
        var bw = passo * (0.42 + h * 0.4), bh = (160 + h2 * 340) * k;
        c.fillRect(x, base - bh, bw, bh);
        /* il coronamento: a gradoni, o una guglia, o un'antenna */
        if (h < 0.33) { c.fillRect(x + bw * 0.15, base - bh - 14, bw * 0.7, 14); c.fillRect(x + bw * 0.3, base - bh - 26, bw * 0.4, 12); }
        else if (h < 0.6) { c.fillRect(x + bw / 2 - 1, base - bh - 50, 2, 50); }
        else { c.beginPath(); c.moveTo(x, base - bh); c.lineTo(x + bw / 2, base - bh - 34); c.lineTo(x + bw, base - bh); c.fill(); }
        c.save(); c.globalCompositeOperation = "source-over";
        /* le finestre accese a file: qualcuno lavora sempre */
        c.fillStyle = "rgba(255,214,150," + (0.42 * (1 - liv * 0.25)) + ")";
        for (var r2 = 0; r2 < bh / 16 - 1; r2++) {
          if (u.hash(i * 3 + r2 * 1.7) < 0.55) continue;
          for (var q2 = 0; q2 < bw / 9 - 1; q2++) if (u.hash(i * 17 + r2 * 5 + q2 * 3) < 0.5) c.fillRect(x + 4 + q2 * 9, base - bh + 8 + r2 * 16, 4, 6);
        }
        /* il cartellone sul tetto: una figura al neon */
        if (liv > 0 && h2 > 0.62) cartellone(c, x + bw / 2, base - bh - 34, 30 + h * 16, i, t, liv);
        c.restore();
        break;
      }
      case "fabbriche": {
        if (h < 0.55) {
          var cw = 14 + h * 12, cht = (160 + h2 * 200) * k;
          c.fillRect(x, base - cht, cw, cht);
          /* il fumo bianco del latte */
          c.save(); c.globalAlpha *= 0.25; c.fillStyle = "#d8d2c0";
          for (var s = 0; s < 5; s++) { var sy = ((t * 12 + s * 30 + i * 11) % 150); c.beginPath(); c.arc(x + cw / 2 + sy * 0.4, base - cht - sy, 8 + sy * 0.15, 0, 6.3); c.fill(); }
          c.restore();
        } else {
          var tw2 = passo * 0.7, th = (50 + h2 * 60) * k;
          c.fillRect(x, base - th, tw2, th);
          c.beginPath(); c.ellipse(x + tw2 / 2, base - th, tw2 / 2, 10, 0, Math.PI, 0); c.fill();
        }
        break;
      }
      case "piana": {
        c.beginPath(); c.moveTo(x - 20, base);
        c.quadraticCurveTo(x + passo * 0.5, base - (30 + h * 70) * k, x + passo + 20, base);
        c.fill();
        if (liv === 2 && h2 < 0.2) {
          /* una costola che esce dalla cenere */
          c.lineWidth = 5; c.beginPath(); c.moveTo(x + 20, base); c.quadraticCurveTo(x + 40, base - 70, x + 70, base - 60); c.stroke();
        }
        break;
      }
      /* ---- LE REGIONI DEL MONDO GRANDE (regioni.js) ---- */
      case "lunapark": {
        if (liv === 0 && ((i % 5) + 5) % 5 === 2) {
          /* la ruota panoramica lontana: gira anche lei */
          var cxr = x + passo / 2, rr = 70 + h * 30, cyr = base - rr - 30;
          c.lineWidth = 4; c.beginPath(); c.arc(cxr, cyr, rr, 0, 6.3); c.stroke();
          c.lineWidth = 2;
          for (var sp = 0; sp < 12; sp++) { var as = t * 0.05 + sp / 12 * 6.283; c.beginPath(); c.moveTo(cxr, cyr); c.lineTo(cxr + Math.cos(as) * rr, cyr + Math.sin(as) * rr); c.stroke(); c.fillRect(cxr + Math.cos(as) * rr - 5, cyr + Math.sin(as) * rr, 10, 9); }
          c.lineWidth = 5; c.beginPath(); c.moveTo(cxr - 40, base); c.lineTo(cxr, cyr); c.lineTo(cxr + 40, base); c.stroke();
        } else if (liv === 1 && h < 0.55) {
          /* le montagne russe: una curva su pali */
          c.lineWidth = 4; c.beginPath(); c.moveTo(x - 20, base - 30);
          c.bezierCurveTo(x + 20, base - 150 * k - h * 60, x + passo * 0.6, base - 20, x + passo + 20, base - 70 * k);
          c.stroke();
          c.lineWidth = 2; for (var pq = 0; pq < 4; pq++) c.fillRect(x + pq * passo / 4, base - 60 * k, 2, 60 * k);
        } else if (h < 0.45) {
          /* un tendone a punta */
          var tw3 = 40 + h2 * 40, th3 = (50 + h * 50) * k;
          c.beginPath(); c.moveTo(x, base); c.lineTo(x + tw3 * 0.15, base - th3 * 0.6); c.lineTo(x + tw3 / 2, base - th3); c.lineTo(x + tw3 * 0.85, base - th3 * 0.6); c.lineTo(x + tw3, base); c.fill();
          c.fillRect(x + tw3 / 2 - 1, base - th3 - 14, 2, 14);
        }
        break;
      }
      case "televisori": {
        /* i mucchi di televisori: gobbe fatte di scatole */
        var mw = passo * (0.6 + h * 0.5), mh = (30 + h2 * 70) * k;
        for (var tv = 0; tv < 7; tv++) {
          var fx = tv / 6, bxh = mh * Math.sin(fx * Math.PI) + 10;
          c.fillRect(x + fx * mw - 10, base - bxh, 22, bxh + 4);
        }
        if (liv === 2 && h < 0.4) {
          c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(140,180,255," + (0.15 + 0.1 * Math.sin(t * 9 + i)) + ")";
          c.fillRect(x + mw * 0.45, base - mh * 0.9, 12, 9); c.restore();
        }
        break;
      }
      case "antenne": {
        /* i tralicci, coi cavi che pendono fino al prossimo */
        var ph = (140 + h * 160) * k, px0 = x + passo * 0.3;
        c.lineWidth = 2.5;
        c.beginPath(); c.moveTo(px0 - 18, base); c.lineTo(px0, base - ph); c.lineTo(px0 + 18, base); c.stroke();
        c.lineWidth = 1;
        for (var cr = 1; cr < 6; cr++) { var yc = base - ph * cr / 6, wc = 18 * (1 - cr / 6); c.beginPath(); c.moveTo(px0 - wc, yc); c.lineTo(px0 + wc, yc - ph / 6); c.stroke(); }
        c.beginPath(); c.moveTo(px0, base - ph * 0.9); c.quadraticCurveTo(px0 + passo / 2, base - ph * 0.6, px0 + passo, base - ph * 0.9); c.stroke();
        if (Math.sin(t * 3 + i * 1.7) > 0.3) {
          c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,60,40,0.5)"; c.beginPath(); c.arc(px0, base - ph - 3, 4, 0, 6.3); c.fill(); c.restore();
        }
        break;
      }
      case "balena": {
        if (liv === 0 && ((i % 6) + 6) % 6 === 3) {
          /* la balena, lontana, sdraiata sull'orizzonte */
          c.beginPath(); c.moveTo(x - 80, base);
          c.bezierCurveTo(x - 60, base - 110, x + 160, base - 120, x + 260, base - 20);
          c.lineTo(x + 300, base - 70); c.lineTo(x + 290, base); c.fill();
        } else {
          /* le costole spiaggiate */
          c.lineWidth = 5 - liv;
          var rh = (50 + h * 80) * k;
          if (h2 < 0.6) for (var cb = 0; cb < 3; cb++) { c.beginPath(); c.moveTo(x + cb * 18, base); c.quadraticCurveTo(x + cb * 18 + 10, base - rh, x + cb * 18 + 40, base - rh * 0.8); c.stroke(); }
        }
        break;
      }
      case "allagata": {
        /* le case che escono dall'acqua: tetti, e un campanile */
        if (liv === 0 && h < 0.3) {
          c.fillRect(x + 20, base - 220 * k, 26, 220 * k + 10);
          c.beginPath(); c.moveTo(x + 16, base - 220 * k); c.lineTo(x + 33, base - 260 * k); c.lineTo(x + 50, base - 220 * k); c.fill();
        } else {
          var hw = 40 + h * 40, hh2 = (20 + h2 * 60) * k;
          c.fillRect(x, base - hh2, hw, hh2 + 4);
          c.beginPath(); c.moveTo(x - 4, base - hh2); c.lineTo(x + hw / 2, base - hh2 - hw * 0.45); c.lineTo(x + hw + 4, base - hh2); c.fill();
        }
        break;
      }
      case "palude": {
        /* gli alberi morti, e ogni tanto qualcosa appeso */
        var ah = (120 + h * 160) * k, ax = x + h2 * passo * 0.5;
        c.lineWidth = 6 - liv * 1.5;
        c.beginPath(); c.moveTo(ax, base); c.lineTo(ax + 4, base - ah);
        c.moveTo(ax + 2, base - ah * 0.6); c.lineTo(ax + 30, base - ah * 0.8);
        c.moveTo(ax + 3, base - ah * 0.75); c.lineTo(ax - 24, base - ah * 0.95);
        c.stroke();
        if (h < 0.5) { c.lineWidth = 1; c.beginPath(); c.moveTo(ax + 24, base - ah * 0.78); c.lineTo(ax + 24, base - ah * 0.7); c.stroke(); c.beginPath(); c.arc(ax + 24, base - ah * 0.66, 4, 0, 6.3); c.fill(); c.fillRect(ax + 21, base - ah * 0.64, 6, 10); }
        break;
      }
      case "capelli": {
        /* le trecce altissime, e le ciocche che ondeggiano */
        var cxh = x + h2 * passo * 0.6, chh = (200 + h * 260) * k;
        c.lineWidth = 8 - liv * 2;
        c.beginPath(); c.moveTo(cxh, base);
        for (var sg = 1; sg <= 8; sg++) c.lineTo(cxh + (sg % 2 ? 6 : -6), base - chh * sg / 8);
        c.stroke();
        c.lineWidth = 2;
        for (var cc = 0; cc < 5; cc++) {
          var ox = cxh + (cc - 2) * 10, sw4 = Math.sin(t * 0.8 + cc + i) * 12;
          c.beginPath(); c.moveTo(cxh, base - chh); c.quadraticCurveTo(ox + sw4, base - chh + 40, ox + sw4 * 1.5, base - chh + 90 + cc * 10); c.stroke();
        }
        break;
      }
      case "grano": {
        /* le colline basse, i silos, gli spaventapasseri */
        c.beginPath(); c.moveTo(x - 20, base); c.quadraticCurveTo(x + passo * 0.5, base - (20 + h * 40) * k, x + passo + 20, base); c.fill();
        if (liv === 0 && h2 < 0.3) {
          c.fillRect(x + 40, base - 140, 34, 140); c.beginPath(); c.ellipse(x + 57, base - 140, 17, 12, 0, Math.PI, 0); c.fill();
          c.fillRect(x + 80, base - 70, 60, 70); c.beginPath(); c.moveTo(x + 76, base - 70); c.lineTo(x + 110, base - 100); c.lineTo(x + 144, base - 70); c.fill();
        } else if (liv === 2 && h2 < 0.45) {
          c.fillRect(x + 30, base - 50, 3, 50); c.fillRect(x + 18, base - 42, 27, 3);
          c.beginPath(); c.arc(x + 31.5, base - 54, 6, 0, 6.3); c.fill();
        }
        break;
      }
      case "ghiaccio": {
        /* le guglie di latte gelato, aguzze */
        var gh = (80 + h * 200) * k, gw = 30 + h2 * 50;
        c.beginPath(); c.moveTo(x, base); c.lineTo(x + gw * 0.35, base - gh * 0.6); c.lineTo(x + gw * 0.5, base - gh); c.lineTo(x + gw * 0.62, base - gh * 0.55); c.lineTo(x + gw, base); c.fill();
        if (h < 0.4) { c.beginPath(); c.moveTo(x + gw, base); c.lineTo(x + gw * 1.3, base - gh * 0.4); c.lineTo(x + gw * 1.5, base); c.fill(); }
        break;
      }
      case "denti": {
        /* i molari: due cuspidi e le radici che non si vedono */
        var dw = passo * (0.5 + h * 0.5), dh = (90 + h2 * 180) * k;
        c.beginPath(); c.moveTo(x, base);
        c.lineTo(x + dw * 0.05, base - dh * 0.8);
        c.quadraticCurveTo(x + dw * 0.2, base - dh * 1.08, x + dw * 0.38, base - dh * 0.88);
        c.quadraticCurveTo(x + dw * 0.5, base - dh * 0.75, x + dw * 0.62, base - dh * 0.88);
        c.quadraticCurveTo(x + dw * 0.8, base - dh * 1.08, x + dw * 0.95, base - dh * 0.8);
        c.lineTo(x + dw, base); c.fill();
        if (liv === 1 && h < 0.4) { c.lineWidth = 2; c.beginPath(); c.moveTo(x + dw * 0.9, base - dh * 0.6); c.lineTo(x + dw + passo * 0.6, base - dh * 0.5); c.stroke(); }
        break;
      }
    }
  }

  /* il megapalazzo della Lucidus: più alto di tutto, a gradoni, e in
     cima un lume che non ha bisogno di nessuno per farsi vedere */
  function megapalazzo(c, x, base, passo, t) {
    var w = passo * 1.3, cx = x + passo / 2;
    c.fillRect(cx - w / 2, base - 420, w, 420);
    c.fillRect(cx - w * 0.36, base - 500, w * 0.72, 80);
    c.fillRect(cx - w * 0.2, base - 560, w * 0.4, 60);
    c.fillRect(cx - 2, base - 640, 4, 80);
    c.save();
    c.globalCompositeOperation = "lighter";
    var p = 0.75 + 0.25 * Math.sin(t * 0.8);
    var g = c.createRadialGradient(cx, base - 570, 2, cx, base - 570, 90);
    g.addColorStop(0, "rgba(255,226,160," + (0.55 * p) + ")"); g.addColorStop(1, "rgba(255,200,120,0)");
    c.fillStyle = g; c.fillRect(cx - 90, base - 660, 180, 180);
    c.fillStyle = "rgba(255,236,190," + (0.8 * p) + ")"; c.fillRect(cx - w * 0.16, base - 540, w * 0.32, 6);
    c.restore();
  }
  /* i cartelloni sui tetti: figure al neon (un dente, un bulbo, un
     occhio), perché a Lucidus City nessuno legge */
  var NEON = ["255,214,130", "255,110,170", "140,220,255", "180,255,200"];
  function cartellone(c, x, y, s, i, t, liv) {
    var col = NEON[((i % 4) + 4) % 4];
    var acceso = Math.sin(t * (2 + u.hash(i) * 3)) > -0.92;
    c.fillRect(x - 1, y + s * 0.5, 2, 34 - s * 0.5 + s * 0.5);
    if (!acceso) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha = 1 - liv * 0.2;
    c.strokeStyle = "rgba(" + col + ",0.85)"; c.lineWidth = 2;
    c.shadowColor = "rgba(" + col + ",0.9)"; c.shadowBlur = 10;
    var tipo = ((i * 7) % 3 + 3) % 3, r = s * 0.42;
    c.beginPath();
    if (tipo === 0) {
      /* il dente */
      c.moveTo(x - r, y - r * 0.6); c.quadraticCurveTo(x, y - r * 1.1, x + r, y - r * 0.6);
      c.lineTo(x + r * 0.7, y + r); c.lineTo(x + r * 0.2, y + r * 0.2); c.lineTo(x - r * 0.2, y + r * 0.2);
      c.lineTo(x - r * 0.7, y + r); c.closePath();
    } else if (tipo === 1) {
      /* il bulbo */
      c.arc(x, y - r * 0.2, r * 0.75, Math.PI * 0.8, Math.PI * 2.2);
      c.lineTo(x + r * 0.3, y + r); c.lineTo(x - r * 0.3, y + r); c.closePath();
    } else {
      /* l'occhio */
      c.ellipse(x, y, r, r * 0.5, 0, 0, 6.3);
      c.moveTo(x + r * 0.22, y); c.arc(x, y, r * 0.22, 0, 6.3);
    }
    c.stroke();
    c.restore();
  }

  /* la lumaca e il carro armato, sulla piana: lontanissimi, enormi */
  /* IL TRAM della Lucidus: nella fila di mezzo, sui suoi binari alti,
     va avanti e indietro con le finestre accese e la presa sul filo */
  function tram(c, camX, base, vw, t, col, alfa) {
    var giro = 2600, f = 0.16;
    var x = ((t * 22 - camX * f) % giro + giro) % giro - 400;
    var y = base - 46;
    c.save(); c.globalAlpha = alfa;
    c.strokeStyle = col; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, y - 26); c.lineTo(vw, y - 26); c.stroke();
    c.fillStyle = col;
    c.fillRect(0, y + 18, vw, 3);
    for (var p = -((camX * f) % 60 + 60) % 60; p < vw; p += 60) c.fillRect(p, y + 18, 4, 46);
    for (var k = 0; k < 2; k++) {
      var cx = x + k * 96;
      c.fillStyle = col;
      c.beginPath(); c.moveTo(cx, y + 16); c.lineTo(cx, y - 6); c.quadraticCurveTo(cx, y - 14, cx + 10, y - 14); c.lineTo(cx + 82, y - 14); c.quadraticCurveTo(cx + 92, y - 14, cx + 92, y - 6); c.lineTo(cx + 92, y + 16); c.closePath(); c.fill();
      c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx + 46, y - 14); c.lineTo(cx + 58, y - 26); c.stroke();
      c.fillStyle = "rgba(255,214,140," + (0.5 + 0.08 * Math.sin(t * 3 + k)) + ")";
      for (var w = 0; w < 6; w++) c.fillRect(cx + 8 + w * 13, y - 8, 9, 9);
      c.fillStyle = "rgba(255,90,70,0.8)"; c.fillRect(cx + (k ? 88 : 2), y + 6, 2, 3);
    }
    c.restore();
  }

  /* LA PIOGGIA: ogni giorno ha il suo tempo, deciso dal numero del
     giorno. Viene, dura qualche ora, se ne va. CI.piove va da 0 a 1 */
  CI.piove = 0;
  CI.meteo = function (ora, giorno, seme) {
    var h = ora * 24, v = 0;
    for (var d = -1; d <= 0; d++) {
      var gg = giorno + d, r = u.hash(gg * 13.7 + (seme || 0) * 0.001);
      if (r > 0.6) continue;
      var da = u.hash(gg * 5.1 + 2) * 24, dura = 2 + u.hash(gg * 9.3 + 1) * 4;
      var hh = h - da + (d === -1 ? 24 : 0);
      if (hh > 0 && hh < dura) v = Math.max(v, Math.min(1, hh / 0.6, (dura - hh) / 0.6) * (0.5 + r));
    }
    CI.piove = Math.min(1, v);
    return CI.piove;
  };
  var gocce = [];
  for (i = 0; i < 260; i++) gocce.push({ x: Math.random(), y: Math.random(), v: 0.9 + Math.random() * 0.5, l: 8 + Math.random() * 10 });
  /* le gocce cadono nel mondo: dove c'è un tetto sopra, non piove.
     tetto(px) dà la riga del primo riparo, in pixel di mondo */
  CI.pioggia = function (c, camX, camY, vw, vh, dt, tetto) {
    var n = Math.floor(gocce.length * CI.piove);
    if (n < 2) return;
    c.save();
    c.strokeStyle = "rgba(190,200,215,0.42)"; c.lineWidth = 1;
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var g = gocce[i];
      g.y += g.v * dt * 1.6;
      if (g.y > 1) { g.y -= 1; g.x = Math.random(); }
      var X = g.x * vw, Y = g.y * vh;
      if (Y + camY > tetto(camX + X)) continue;
      c.moveTo(X, Y); c.lineTo(X - 2, Y + g.l);
    }
    c.stroke();
    c.restore();
  };

  function lumacaECarro(c, camX, base, vw, t, col, alfa) {
    var giro = 5200;
    var x = ((t * 14 - camX * 0.04) % giro + giro) % giro - 600;
    c.save(); c.globalAlpha = alfa; c.fillStyle = col; c.strokeStyle = col;
    /* la lumaca */
    var lx = x, ly = base;
    c.beginPath(); c.ellipse(lx, ly - 20, 90, 22, 0, 0, 6.3); c.fill();
    c.beginPath(); c.arc(lx - 10, ly - 80, 70, 0, 6.3); c.fill();
    c.lineWidth = 6; c.beginPath(); c.moveTo(lx + 70, ly - 30); c.lineTo(lx + 95, ly - 90); c.moveTo(lx + 82, ly - 30); c.lineTo(lx + 115, ly - 82); c.stroke();
    c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 4;
    c.beginPath(); for (var a = 0; a < 12; a += 0.2) { var r = 6 + a * 5; c.lineTo(lx - 10 + Math.cos(a) * r, ly - 80 + Math.sin(a) * r); } c.stroke();
    c.restore();
    /* il carro, dietro, alla stessa distanza da sempre */
    var cx = lx - 360;
    c.fillRect(cx - 110, ly - 50, 220, 50);
    c.fillRect(cx - 60, ly - 90, 110, 42);
    c.fillRect(cx + 40, ly - 76, 150, 12);
    c.restore();
  }

  /* il ragno grande come il sole, nel cielo del bosco, finché vive */
  function ragnoNelCielo(c, vw, vh, t, col, alfa) {
    var x = ((t * 9) % (vw + 800)) - 400, y = vh * 0.18;
    c.save(); c.globalAlpha = alfa * 0.8; c.strokeStyle = col; c.fillStyle = col;
    c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, -10); c.stroke();
    for (var g = 0; g < 4; g++) for (var l = -1; l <= 1; l += 2) {
      c.lineWidth = 4; c.beginPath(); c.moveTo(x, y);
      var a = Math.sin(t * 1.2 + g) * 0.15;
      c.lineTo(x + l * (60 + g * 16), y - 40 + g * 10 + a * 40);
      c.lineTo(x + l * (90 + g * 22), y + 40 + g * 18); c.stroke();
    }
    c.beginPath(); c.ellipse(x, y, 46, 38, 0, 0, 6.3); c.fill();
    c.restore();
  }

  /* l'occhio al posto del sole */
  function sole(c, X, Y, r, t, notte) {
    var chiuso = (Math.sin(t * 0.37) > 0.985) ? 1 : 0;
    var g = c.createRadialGradient(X, Y, r * 0.3, X, Y, r * 4);
    g.addColorStop(0, "rgba(255,230,180,0.45)"); g.addColorStop(1, "rgba(255,200,120,0)");
    c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 4, 0, 6.3); c.fill();
    c.save();
    c.beginPath(); c.ellipse(X, Y, r * 1.3, r * (chiuso ? 0.06 : 0.8), 0, 0, 6.3); c.clip();
    c.fillStyle = "#efe6d0"; c.fillRect(X - r * 2, Y - r, r * 4, r * 2);
    c.fillStyle = "#5a7a4a"; c.beginPath(); c.arc(X + Math.sin(t * 0.2) * r * 0.3, Y, r * 0.55, 0, 6.3); c.fill();
    c.fillStyle = "#070505"; c.beginPath(); c.arc(X + Math.sin(t * 0.2) * r * 0.3, Y, r * 0.26, 0, 6.3); c.fill();
    c.restore();
    c.strokeStyle = "rgba(30,20,16,0.7)"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(X, Y, r * 1.3, r * (chiuso ? 0.06 : 0.8), 0, 0, 6.3); c.stroke();
  }
  /* la notte delle porte, al posto della luna: l'occhio. Si chiude
     quando lui è vicino (settimana.js) */
  function occhio(c, X, Y, r, t, k) {
    var ap = r * 0.75 * Math.max(0.03, 1 - k);
    var g = c.createRadialGradient(X, Y, r * 0.3, X, Y, r * 4);
    g.addColorStop(0, "rgba(220,200,180," + (0.25 * (1 - k)) + ")"); g.addColorStop(1, "rgba(220,200,180,0)");
    c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 4, 0, 6.3); c.fill();
    c.save();
    c.beginPath(); c.ellipse(X, Y, r * 1.3, ap, 0, 0, 6.3); c.clip();
    c.fillStyle = "#d8cfbb"; c.fillRect(X - r * 2, Y - r, r * 4, r * 2);
    var px = X + Math.sin(t * 0.3) * r * 0.25;
    c.fillStyle = "#6a2a24"; c.beginPath(); c.arc(px, Y, r * 0.55, 0, 6.3); c.fill();
    c.fillStyle = "#070505"; c.beginPath(); c.arc(px, Y, r * 0.3, 0, 6.3); c.fill();
    c.restore();
    c.strokeStyle = "rgba(30,20,16,0.8)"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(X, Y, r * 1.3, ap, 0, 0, 6.3); c.stroke();
  }
  function luna(c, X, Y, r) {
    c.fillStyle = "rgba(230,225,210,0.9)";
    c.beginPath(); c.arc(X, Y, r, 0, 6.3); c.fill();
    c.save(); c.globalCompositeOperation = "destination-out";
    c.beginPath(); c.arc(X + r * 0.45, Y - r * 0.2, r * 0.92, 0, 6.3); c.fill();
    c.restore();
    var g = c.createRadialGradient(X, Y, r, X, Y, r * 5);
    g.addColorStop(0, "rgba(200,210,230,0.12)"); g.addColorStop(1, "rgba(200,210,230,0)");
    c.fillStyle = g; c.beginPath(); c.arc(X, Y, r * 5, 0, 6.3); c.fill();
  }

  /* ============================================================
     IL DISEGNO: tutto in pixel di schermo (prima dello zoom)
     ============================================================ */
  CI.disegna = function (c, camX, camY, vw, vh, ora, t, zoom, ragnoVivo) {
    var cx = camX + vw / 2 / zoom, cy = camY + vh / 2 / zoom;
    var tx = Math.floor(cx / TS);
    var bk = W.biomaK(tx);
    var e = CI.elevazione(ora);
    var notte = 1 - u.liscio(u.fra((e + 0.2) / 0.4, 0, 1));
    var alba = Math.max(0, 1 - Math.abs(e) / 0.25) * (1 - notte * 0.5);
    /* quanto si è sotto terra: oltre trenta blocchi sotto la superficie
       il cielo sparisce */
    var sup = W.alto[u.giraT(tx)] * TS;
    /* quanto si è sotto: piano piano, senza scatti a ogni gradino */
    var sottoV = u.fra((cy - sup) / (TS * 30), 0, 1);
    CI.sottoK = CI.sottoK == null ? sottoV : CI.sottoK + (sottoV - CI.sottoK) * 0.08;
    var sotto = CI.sottoK;
    /* come in Starbound: lo sfondo è fermo nel mondo. L'orizzonte sta a
       un'altezza fissa (poco sopra il mare) e si muove solo con la
       parallasse: se sali su una montagna scende, se scendi sale */
    var rif = (W.MARE - 4) * TS;

    var ca = cieloCol(bk.a, notte, alba), cb = cieloCol(bk.b, notte, alba);
    var k = bk.k;
    var top = u.mix(ca[0], cb[0], k), mid = u.mix(ca[1], cb[1], k), bas = u.mix(ca[2], cb[2], k);
    top = u.mix(top, "#050406", sotto); mid = u.mix(mid, "#0b090a", sotto); bas = u.mix(bas, "#100c0c", sotto);
    var g = c.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, bas);
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);

    /* la linea dell'orizzonte: segue la superficie, con parallasse */
    var orizz = (rif - camY) * zoom * 0.2 + vh * 0.42;

    if (sotto < 0.98) {
      c.save(); c.globalAlpha = 1 - sotto;
      if (notte > 0.2) {
        for (var i = 0; i < stelle.length; i++) {
          var s = stelle[i];
          c.fillStyle = "rgba(230,225,210," + (notte * (0.4 + 0.4 * Math.sin(t * 1.5 + s.f))) + ")";
          c.fillRect(s.x * vw, s.y * vh, s.s, s.s);
        }
      }
      /* il sole e la luna girano in cerchio sopra l'orizzonte */
      var ang = (ora - 0.25) * Math.PI * 2;
      var R = Math.min(vw, vh * 1.6) * 0.48;
      var sx = vw / 2 - Math.cos(ang) * R, sy = orizz - Math.sin(ang) * R * 0.9;
      if (e > -0.25) sole(c, sx, sy, 26, t, notte);
      var lx = vw / 2 + Math.cos(ang) * R, ly = orizz + Math.sin(ang) * R * 0.9;
      if (e < 0.25) { var oc = P.SE && P.SE.occhio ? P.SE.occhio() : 0; if (oc > 0) occhio(c, lx, ly, 20, t, oc); else luna(c, lx, ly, 18); }
      c.restore();

      var dark = u.mix(mid, "#000000", 0.55);
      var cols = [u.mix(mid, "#000", 0.3), u.mix(mid, "#000", 0.55), u.mix(bas, "#000", 0.78)];
      /* le tre file: più sono vicine, più si muovono quando sali o scendi */
      var basi = [orizz + 30, orizz + 90 + (rif - camY) * zoom * 0.14, orizz + 170 + (rif - camY) * zoom * 0.3];
      CI.basi = basi;
      /* le sagome lontane: ogni regione ha le sue (regioni.js);
         quelle che non le hanno usano la famiglia a cui somigliano */
      var fa = SAGOME[bk.a] ? bk.a : W.fam(bk.a), fb = SAGOME[bk.b] ? bk.b : W.fam(bk.b);
      for (var liv = 0; liv < 3; liv++) {
        if (bk.a === "piana" && liv === 0) lumacaECarro(c, camX, basi[0] - 6, vw, t, cols[0], (1 - k) * (1 - sotto));
        if (bk.b === "piana" && liv === 0 && k > 0) lumacaECarro(c, camX, basi[0] - 6, vw, t, cols[0], k * (1 - sotto));
        if (liv === 0 && ragnoVivo && (bk.a === "bosco" || bk.b === "bosco")) ragnoNelCielo(c, vw, vh, t, cols[0], (bk.a === "bosco" ? 1 - k : k) * (1 - sotto));
        if (1 - k > 0.01) fila(c, fa, liv, camX * zoom, basi[liv], vw, vh, t, cols[liv], (1 - k) * (1 - sotto));
        if (liv === 1 && (bk.a === "citta" || bk.b === "citta")) tram(c, camX * zoom, basi[1], vw, t, cols[1], (bk.a === "citta" ? 1 - k : k) * (1 - sotto));
        if (k > 0.01) fila(c, fb, liv, camX * zoom, basi[liv], vw, vh, t, cols[liv], k * (1 - sotto));
        c.fillStyle = cols[liv];
        c.globalAlpha = 1 - sotto;
        c.fillRect(0, basi[liv] - 1, vw, vh);
        c.globalAlpha = 1;
        /* sulla fila più lontana camminano le lumache giganti (assedio.js) */
        if (liv === 0 && CI.sullaFila0) CI.sullaFila0(c, basi[0], cols[0], 1 - sotto, notte);
      }
      /* in alto, fra le nuvole: sono ferme nel mondo, ci si passa in mezzo salendo */
      nuvole(c, camX, camY, vw, vh, zoom, rif, notte, mid, 1 - sotto);
      void dark;
    }
    if (sotto > 0.02) {
      /* sotto terra: la roccia lontana, a strati */
      c.save(); c.globalAlpha = sotto;
      sfondoStrato(c, camX, camY, vw, vh, zoom, cy, t, sotto);
      for (var r = 0; r < 3; r++) {
        var f = 0.1 + r * 0.12, off = camX * zoom * f, offY = camY * zoom * f;
        c.fillStyle = ["#0d0b0b", "#120e0e", "#171212"][r];
        var p = 140 - r * 30;
        for (var q = Math.floor(off / p) - 1; q <= Math.floor((off + vw) / p) + 1; q++) {
          var hh = u.hash(q * 5.3 + r * 77);
          var x = q * p - off;
          var y = ((hh * 900 - offY) % 600 + 600) % 600 - 100;
          c.beginPath(); c.ellipse(x, y, p * 0.8, 60 + hh * 90, 0, 0, 6.3); c.fill();
          c.beginPath(); c.ellipse(x + p / 2, y + 300, p * 0.7, 50 + hh * 70, 0, 0, 6.3); c.fill();
        }
      }
      /* gli strati della roccia lontana: righe storte, più chiare in
         cima, che scorrono piano (si capisce quanto si è scesi) */
      var offS = camY * zoom * 0.18, offSX = camX * zoom * 0.18;
      for (var st = -1; st < vh / 70 + 2; st++) {
        var yy = st * 70 - (((offS % 70) + 70) % 70);
        var kk = Math.floor((offS) / 70) + st;
        c.strokeStyle = "rgba(60,48,44," + (0.18 + u.hash(kk * 3.7) * 0.14) + ")";
        c.lineWidth = 2 + u.hash(kk) * 3;
        c.beginPath();
        for (var sx2 = -20; sx2 <= vw + 40; sx2 += 40) {
          var ox = sx2 + offSX;
          c.lineTo(sx2 - (((offSX % 40) + 40) % 40), yy + (u.rumore1(Math.floor(ox / 40) * 40, 160, kk * 13) - 0.5) * 30);
        }
        c.stroke();
      }
      /* i tubi vecchi e le travi di chi ha scavato prima: lontani,
         ogni tanto, dritti nel buio */
      var offT = camX * zoom * 0.28, pT = 420;
      for (var qt = Math.floor(offT / pT) - 1; qt <= Math.floor((offT + vw) / pT) + 1; qt++) {
        var ht = u.hash(qt * 9.1 + 3);
        if (ht > 0.45) continue;
        var xt = qt * pT - offT + ht * 200;
        c.fillStyle = "rgba(22,18,18,0.9)";
        c.fillRect(xt, 0, 10, vh);
        c.fillStyle = "rgba(70,58,52,0.25)"; c.fillRect(xt + 2, 0, 2, vh);
        /* le fascette */
        c.fillStyle = "rgba(30,24,22,0.95)";
        var offY2 = ((camY * zoom * 0.28) % 90 + 90) % 90;
        for (var fy = -offY2; fy < vh; fy += 90) c.fillRect(xt - 3, fy, 16, 5);
      }
      c.restore();
    }
    CI.notteK = notte;
    CI.sotto = sotto;
  };

  /* LE NUVOLE: due file ferme nel mondo, a 40 e 70 blocchi sopra il
     mare. Da terra si vedono in alto; salendo sui palazzi, sulle
     montagne dei denti, ci si passa in mezzo e poi si vedono sotto */
  function nuvole(c, camX, camY, vw, vh, zoom, rif, notte, mid, alfa) {
    if (alfa < 0.02) return;
    [[46, 0.55, 260, 0.5], [78, 0.75, 340, 0.6]].forEach(function (L, j) {
      var yW = rif - L[0] * TS, pv = L[1];
      var Y = (yW - camY) * zoom * pv + vh * 0.5 * (1 - pv);
      if (Y < -160 || Y > vh + 160) return;
      var off = camX * zoom * pv * 0.5, p = L[2];
      c.save(); c.globalAlpha = alfa * L[3];
      c.fillStyle = u.mix(u.mix(mid, "#e8e2d4", 0.45), "#1a1c24", notte);
      for (var q = Math.floor(off / p) - 1; q <= Math.floor((off + vw) / p) + 1; q++) {
        var h = u.hash(q * 4.7 + j * 31);
        if (h < 0.25) continue;
        var x = q * p - off, y = Y + (h - 0.5) * 50, w = p * (0.5 + h * 0.5);
        c.beginPath();
        c.ellipse(x, y, w * 0.5, 22 + h * 14, 0, 0, 6.3);
        c.ellipse(x - w * 0.22, y + 6, w * 0.3, 16 + h * 8, 0, 0, 6.3);
        c.ellipse(x + w * 0.25, y - 4, w * 0.28, 18 + h * 10, 0, 0, 6.3);
        c.fill();
      }
      c.restore();
    });
  }

  /* SOTTO TERRA: ogni strato ha il suo sfondo lontano. Le cantine coi
     mattoni, le fogne con gli archi e l'acqua verde, le miniere con le
     travi, la città sepolta coi palazzi storti, il lago coi riflessi,
     lo stomaco che pulsa, e in fondo la cameretta coi giocattoli enormi */
  var STRATO_COL = {
    cantine: "#1a1410", fogne: "#0e1410", miniere: "#16120c", sepolta: "#14121a",
    lago: "#0a1018", stomaco: "#200a0c", cameretta: "#1a1420"
  };
  function sfondoStrato(c, camX, camY, vw, vh, zoom, cy, t, sotto) {
    var ty = cy / TS, st = W.strato(ty);
    if (!st) return;
    /* vicino al confine fra due strati, uno sfuma nell'altro */
    var k = u.fra(Math.min(ty - st.y0, st.y1 - ty) / 8, 0, 1);
    c.save();
    c.globalAlpha = sotto * 0.9;
    c.fillStyle = STRATO_COL[st.id] || "#100c0c"; c.fillRect(0, 0, vw, vh);
    c.globalAlpha = sotto * k;
    var f = 0.22, ox = camX * zoom * f, oy = camY * zoom * f, i, x, y, q, h;
    switch (st.id) {
      case "cantine": {
        /* un muro di mattoni lontano, e le porte delle cantine */
        c.fillStyle = "rgba(60,40,30,0.35)";
        for (y = -((oy % 26) + 26) % 26; y < vh; y += 26) for (x = -((ox % 52) + 52) % 52 - (Math.floor((y + oy) / 26) % 2 ? 26 : 0); x < vw; x += 52) c.fillRect(x + 2, y + 2, 48, 22);
        for (q = Math.floor(ox / 300) - 1; q <= Math.floor((ox + vw) / 300) + 1; q++) { h = u.hash(q * 3.3); if (h < 0.5) continue; x = q * 300 - ox; c.fillStyle = "rgba(8,6,6,0.8)"; c.fillRect(x, vh * 0.35 - (oy % 400), 60, 110); }
        break;
      }
      case "fogne": {
        /* gli archi grandi, l'acqua verde che luccica sotto */
        for (q = Math.floor(ox / 220) - 1; q <= Math.floor((ox + vw) / 220) + 1; q++) {
          x = q * 220 - ox; y = vh * 0.55 - (((oy % 500) + 500) % 500) + 250;
          c.strokeStyle = "rgba(70,80,60,0.45)"; c.lineWidth = 14;
          c.beginPath(); c.arc(x, y, 90, Math.PI, 0); c.stroke();
          c.fillStyle = "rgba(60,110,60," + (0.18 + Math.sin(t * 2 + q) * 0.06) + ")"; c.fillRect(x - 110, y + 20, 220, 8);
        }
        break;
      }
      case "miniere": {
        /* le travi di legno a portale, le lanterne lontane */
        for (q = Math.floor(ox / 180) - 1; q <= Math.floor((ox + vw) / 180) + 1; q++) {
          x = q * 180 - ox; y = ((-oy % 300) + 300) % 300;
          c.fillStyle = "rgba(70,50,30,0.5)"; c.fillRect(x, 0, 12, vh); c.fillRect(x + 100, 0, 12, vh);
          for (var yy = y - 300; yy < vh; yy += 300) { c.fillRect(x - 6, yy, 124, 12); c.fillStyle = "rgba(255,190,110,0.35)"; c.beginPath(); c.arc(x + 56, yy + 26, 5, 0, 6.3); c.fill(); c.fillStyle = "rgba(70,50,30,0.5)"; }
        }
        break;
      }
      case "sepolta": {
        /* i palazzi della città di prima, storti, sepolti */
        for (q = Math.floor(ox / 160) - 1; q <= Math.floor((ox + vw) / 160) + 1; q++) {
          h = u.hash(q * 6.1); x = q * 160 - ox; y = vh - (((oy * 0.5) % 200) + 200) % 200 + 100;
          c.save(); c.translate(x, y); c.rotate((h - 0.5) * 0.3);
          c.fillStyle = "rgba(50,46,60,0.55)"; c.fillRect(-35, -260 - h * 200, 70, 400);
          c.fillStyle = "rgba(10,8,14,0.7)"; for (i = 0; i < 8; i++) c.fillRect(-25 + (i % 2) * 30, -240 - h * 200 + Math.floor(i / 2) * 50, 14, 22);
          c.restore();
        }
        break;
      }
      case "lago": {
        /* l'acqua nera lontana, i riflessi che tremano */
        for (i = 0; i < 18; i++) {
          x = ((u.hash(i * 2.1) * vw * 1.5 - ox * 0.5) % vw + vw) % vw; y = vh * (0.3 + u.hash(i * 7.7) * 0.6);
          c.fillStyle = "rgba(120,160,200," + (0.12 + Math.sin(t * 1.5 + i) * 0.06) + ")"; c.fillRect(x, y, 30 + u.hash(i) * 50, 2);
        }
        break;
      }
      case "stomaco": {
        /* le pieghe rosse che respirano */
        var pul = 1 + Math.sin(t * 1.2) * 0.04;
        for (q = Math.floor(ox / 140) - 1; q <= Math.floor((ox + vw) / 140) + 1; q++) {
          x = q * 140 - ox; h = u.hash(q * 2.9);
          c.fillStyle = "rgba(110,30,34,0.4)";
          c.beginPath(); c.ellipse(x, vh * 0.5 + (h - 0.5) * 200 - (oy % 200), 50 * pul, 160 * pul, 0, 0, 6.3); c.fill();
        }
        break;
      }
      case "cameretta": {
        /* la carta da parati a stelle, e un cubo coi numeri, enorme */
        c.fillStyle = "rgba(160,140,190,0.25)";
        for (y = -((oy % 60) + 60) % 60; y < vh; y += 60) for (x = -((ox % 60) + 60) % 60; x < vw; x += 60) { c.beginPath(); c.arc(x + 30, y + 30, 3, 0, 6.3); c.fill(); }
        for (q = Math.floor(ox / 500) - 1; q <= Math.floor((ox + vw) / 500) + 1; q++) {
          x = q * 500 - ox + 120; y = vh * 0.6 - (oy % 600);
          c.fillStyle = "rgba(120,60,60,0.45)"; c.fillRect(x, y, 140, 140);
          c.fillStyle = "rgba(230,210,180,0.35)"; c.font = "bold 90px monospace"; c.fillText(String.fromCharCode(65 + (Math.abs(q) % 26)), x + 40, y + 105);
        }
        break;
      }
    }
    c.restore();
  }

  /* la cenere che scende sempre, davanti a tutto (pixel di schermo) */
  CI.cenere = function (c, vw, vh, dt, bio, sotto, vento) {
    if (sotto > 0.8) return;
    var col = bio === "bosco" ? "rgba(200,60,50," : (bio === "fabbriche" || bio === "ghiaccio" || bio === "grano") ? "rgba(235,230,214," : "rgba(210,205,195,";
    c.save();
    for (var i = 0; i < cenere.length; i++) {
      var f = cenere[i];
      f.y += f.v * dt; f.x += (vento || 0.004) * dt + Math.sin(f.y * 20 + i) * 0.0004;
      if (f.y > 1) { f.y = 0; f.x = Math.random(); }
      if (f.x > 1) f.x -= 1; if (f.x < 0) f.x += 1;
      c.fillStyle = col + (0.35 * (1 - sotto)) + ")";
      c.fillRect(f.x * vw, f.y * vh, f.s, f.s);
    }
    c.restore();
  };
})(typeof window !== "undefined" ? window : globalThis);
