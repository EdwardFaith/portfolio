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
    citta: ["#121216", "#45433c", "#5c584c"],
    fabbriche: ["#181812", "#5c5a40", "#7a744c"],
    piana: ["#241e14", "#7c6a44", "#a08454"]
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
        var bw = passo * (0.6 + h * 0.35), bh = (100 + h2 * 260) * k;
        c.fillRect(x, base - bh, bw, bh);
        if (liv > 0 && h < 0.4) { c.beginPath(); c.moveTo(x - 4, base - bh); c.lineTo(x + bw / 2, base - bh - 28); c.lineTo(x + bw + 4, base - bh); c.fill(); }
        /* le finestre accese: poche */
        c.save(); c.globalCompositeOperation = "source-over";
        c.fillStyle = "rgba(255,206,140," + (0.35 * (1 - liv * 0.3)) + ")";
        for (var r2 = 0; r2 < bh / 22 - 1; r2++) for (var q2 = 0; q2 < bw / 14 - 1; q2++) if (u.hash(i * 17 + r2 * 5 + q2 * 3) < 0.07) c.fillRect(x + 5 + q2 * 14, base - bh + 8 + r2 * 22, 5, 9);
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
    }
  }

  /* la lumaca e il carro armato, sulla piana: lontanissimi, enormi */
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
    var sotto = u.fra((cy - sup) / (TS * 30), 0, 1);

    var ca = cieloCol(bk.a, notte, alba), cb = cieloCol(bk.b, notte, alba);
    var k = bk.k;
    var top = u.mix(ca[0], cb[0], k), mid = u.mix(ca[1], cb[1], k), bas = u.mix(ca[2], cb[2], k);
    top = u.mix(top, "#050406", sotto); mid = u.mix(mid, "#0b090a", sotto); bas = u.mix(bas, "#100c0c", sotto);
    var g = c.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, top); g.addColorStop(0.62, mid); g.addColorStop(1, bas);
    c.fillStyle = g; c.fillRect(0, 0, vw, vh);

    /* la linea dell'orizzonte: segue la superficie, con parallasse */
    var orizz = (sup - camY) * zoom * 0.35 + vh * 0.42;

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
      if (e < 0.25) luna(c, lx, ly, 18);
      c.restore();

      var dark = u.mix(mid, "#000000", 0.55);
      var cols = [u.mix(mid, "#000", 0.3), u.mix(mid, "#000", 0.55), u.mix(bas, "#000", 0.78)];
      var basi = [orizz + 30, orizz + 90 + (sup - camY) * zoom * 0.12, orizz + 170 + (sup - camY) * zoom * 0.25];
      for (var liv = 0; liv < 3; liv++) {
        if (bk.a === "piana" && liv === 0) lumacaECarro(c, camX, basi[0] - 6, vw, t, cols[0], (1 - k) * (1 - sotto));
        if (bk.b === "piana" && liv === 0 && k > 0) lumacaECarro(c, camX, basi[0] - 6, vw, t, cols[0], k * (1 - sotto));
        if (liv === 0 && ragnoVivo && (bk.a === "bosco" || bk.b === "bosco")) ragnoNelCielo(c, vw, vh, t, cols[0], (bk.a === "bosco" ? 1 - k : k) * (1 - sotto));
        if (1 - k > 0.01) fila(c, bk.a, liv, camX * zoom, basi[liv], vw, vh, t, cols[liv], (1 - k) * (1 - sotto));
        if (k > 0.01) fila(c, bk.b, liv, camX * zoom, basi[liv], vw, vh, t, cols[liv], k * (1 - sotto));
        c.fillStyle = cols[liv];
        c.globalAlpha = 1 - sotto;
        c.fillRect(0, basi[liv] - 1, vw, vh);
        c.globalAlpha = 1;
      }
      void dark;
    }
    if (sotto > 0.02) {
      /* sotto terra: la roccia lontana, a strati */
      c.save(); c.globalAlpha = sotto;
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
      c.restore();
    }
    CI.notteK = notte;
    CI.sotto = sotto;
  };

  /* la cenere che scende sempre, davanti a tutto (pixel di schermo) */
  CI.cenere = function (c, vw, vh, dt, bio, sotto, vento) {
    if (sotto > 0.8) return;
    var col = bio === "bosco" ? "rgba(200,60,50," : bio === "fabbriche" ? "rgba(235,230,214," : "rgba(210,205,195,";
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
