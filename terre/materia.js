/* ============================================================
   LE TERRE — LA MATERIA (materia.js)
   Le zone erano disegnate a campiture: un muro era un grigio, un
   pavimento una sfumatura. Adesso hanno una pelle.

   1 · LE TEXTURE. Tutte fatte qui, a mano, una volta sola (niente
       file da scaricare): grana, pietra, mattoni, marmo, cemento,
       piastrelle, corteccia, cenere, metallo, intonaco, fumo.
       Sono grigie intorno al grigio medio: si stendono in «overlay»
       sopra il colore che la zona ha gia' messo, e lo lasciano com'e'
       dove la texture e' neutra. Il nero resta nero, la luce resta luce.
   2 · LE ZONE LE USANO. Due chiamate:
         T.materia.stendi(c, "pietra", x, y, w, h, { cx, par, a })
             una superficie verticale (un muro, una colonna, una
             facciata), attaccata al mondo: scorre con la camera.
         T.materia.pavimento(c, "marmo", orizzonte, y0, y1, cx, { a })
             un pavimento in prospettiva vera: le righe si stringono
             verso l'orizzonte, vicino si vede la grana, lontano sfuma.
   3 · L'ARIA (post). Alla fine del fotogramma, uguale per tutte le zone
       ma col profilo della zona: il colore (le ombre e le luci virate),
       la nebbia bassa che scorre, il bagliore delle luci (le lampade,
       gli occhi, le insegne fanno alone), il pavimento bagnato che
       specchia, la grana della materia e la vignetta.
   Sul telefono meno righe e niente riflesso: il gioco prima di tutto.
   ============================================================ */
(function (root) {
  "use strict";

  var M = root.MUSEO || (root.MUSEO = {});
  var T = M.TERRE;
  if (!T) return;
  var doc = root.document;

  var debole = !!(root.matchMedia && (root.matchMedia("(pointer: coarse)").matches || root.matchMedia("(max-width: 760px)").matches));
  var S = debole ? 256 : 512;   // il lato di una texture

  /* ---------------- il rumore: value noise che si ripete ---------------- */
  function hash2(x, y, s) { var v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }
  function liscio(t) { return t * t * (3 - 2 * t); }
  function vnoise(x, y, p, s) {   // p: il periodo (celle), x e y in celle
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = liscio(x - x0), fy = liscio(y - y0);
    var a = hash2(((x0 % p) + p) % p, ((y0 % p) + p) % p, s), b = hash2((((x0 + 1) % p) + p) % p, ((y0 % p) + p) % p, s);
    var c = hash2(((x0 % p) + p) % p, (((y0 + 1) % p) + p) % p, s), d = hash2((((x0 + 1) % p) + p) % p, (((y0 + 1) % p) + p) % p, s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y, p, s, ott) { var v = 0, amp = 0.5, tot = 0; for (var o = 0; o < ott; o++) { v += vnoise(x, y, p, s + o * 13) * amp; tot += amp; x *= 2; y *= 2; p *= 2; amp *= 0.5; } return v / tot; }
  function rnd(seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function tela(w, h) { var c = doc.createElement("canvas"); c.width = w; c.height = h || w; return c; }
  /* la base: grigio medio + macchie morbide (fbm) + grana fine. kx, ky: lo stiramento (la corteccia, la fibra) */
  function base(c, amp, celle, seed, kx, ky, fine) {
    var f = c.getContext("2d"), im = f.createImageData(S, S), d = im.data, r = rnd(seed);
    kx = kx || 1; ky = ky || 1;
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var n = fbm(x / S * celle * kx, y / S * celle * ky, celle * kx, seed, 4) - 0.5;
      var v = 128 + n * amp * 2 + (r() - 0.5) * (fine || 18);
      var i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    f.putImageData(im, 0, 0);
    return f;
  }
  /* disegna fn nove volte (al centro e sui bordi): cosi' la texture si ripete senza cuciture */
  function avvolto(fn) { for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) fn(i * S, j * S); }

  var FAB = {
    grana: function (c) { base(c, 34, 6, 11, 1, 1, 26); },
    pietra: function (c) {
      var f = base(c, 28, 8, 21), r = rnd(22), y = 0;
      while (y < S) {
        var h = Math.round(S * (0.09 + r() * 0.07)); if (y + h > S - S * 0.06) h = S - y;
        var x = -r() * S * 0.2;
        while (x < S) {
          var w = S * (0.14 + r() * 0.16), tono = Math.round((r() - 0.5) * 34);
          (function (x, y, w, h, tono) { avvolto(function (ox, oy) {
            f.fillStyle = "rgba(" + (128 + tono) + "," + (128 + tono) + "," + (128 + tono) + ",0.35)"; f.fillRect(x + ox + 3, y + oy + 3, w - 6, h - 6);
            f.strokeStyle = "rgba(40,40,40,0.85)"; f.lineWidth = 3; f.strokeRect(x + ox + 1.5, y + oy + 1.5, w - 3, h - 3);
            f.strokeStyle = "rgba(210,210,210,0.35)"; f.lineWidth = 1.2; f.beginPath(); f.moveTo(x + ox + 4, y + oy + h - 4); f.lineTo(x + ox + 4, y + oy + 4); f.lineTo(x + ox + w - 4, y + oy + 4); f.stroke();
          }); })(x, y, w, h, tono);
          x += w;
        }
        y += h;
      }
      for (var i = 0; i < 260; i++) { f.fillStyle = r() < 0.5 ? "rgba(30,30,30,0.5)" : "rgba(220,220,220,0.3)"; f.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
    },
    mattoni: function (c) {
      var f = base(c, 22, 10, 31), r = rnd(32), bw = S / 8, bh = S / 21;
      f.fillStyle = "rgb(92,92,92)"; f.globalAlpha = 0.9;
      for (var j = 0; j < 21; j++) for (var i = -1; i < 9; i++) {
        var x = i * bw + (j % 2 ? bw / 2 : 0), y = j * bh, t = Math.round((r() - 0.5) * 40);
        f.fillStyle = "rgb(" + (138 + t) + "," + (138 + t) + "," + (138 + t) + ")"; f.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        f.fillStyle = "rgba(200,200,200,0.25)"; f.fillRect(x + 2, y + 2, bw - 4, 2);
      }
      f.globalAlpha = 1;
      var g = base(tela(S), 26, 9, 33); f.globalCompositeOperation = "overlay"; f.drawImage(g.canvas, 0, 0); f.globalCompositeOperation = "source-over";
    },
    marmo: function (c) {
      var f = base(c, 14, 5, 41, 1, 1, 8), r = rnd(42);
      for (var v = 0; v < 10; v++) {
        var x = r() * S, y = r() * S, a = r() * 6.28, lw = 0.6 + r() * 2.2, scuro = r() < 0.75;
        f.strokeStyle = scuro ? "rgba(60,60,60," + (0.3 + r() * 0.4) + ")" : "rgba(230,230,230,0.4)"; f.lineWidth = lw;
        var pts = []; for (var k = 0; k < 90; k++) { a += (r() - 0.5) * 0.5 + Math.sin(k * 0.2) * 0.05; x += Math.cos(a) * 7; y += Math.sin(a) * 7; pts.push([x, y]); }
        avvolto(function (ox, oy) { f.beginPath(); pts.forEach(function (p, i) { if (i) f.lineTo(p[0] + ox, p[1] + oy); else f.moveTo(p[0] + ox, p[1] + oy); }); f.stroke(); });
      }
    },
    cemento: function (c) {
      var f = base(c, 30, 7, 51, 1, 1, 22), r = rnd(52), i;
      for (i = 0; i < 700; i++) { f.fillStyle = "rgba(40,40,40," + (0.3 + r() * 0.4) + ")"; f.beginPath(); f.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, 6.3); f.fill(); }   // i pori
      f.fillStyle = "rgba(60,60,60,0.35)"; for (i = 1; i < 4; i++) f.fillRect(0, i * S / 4, S, 2);   // le riprese del getto
      for (i = 0; i < 26; i++) { var x = r() * S, len = S * (0.2 + r() * 0.6), w = 2 + r() * 8; var g = f.createLinearGradient(0, 0, 0, len); g.addColorStop(0, "rgba(50,50,50,0.4)"); g.addColorStop(1, "rgba(50,50,50,0)"); f.fillStyle = g; f.fillRect(x, r() * S * 0.4, w, len); }   // le colature
    },
    piastrelle: function (c) {
      var f = base(c, 14, 6, 61, 1, 1, 10), r = rnd(62), n = 8, q = S / n;
      for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
        var t = Math.round((r() - 0.5) * 22), x = i * q, y = j * q;
        f.fillStyle = "rgba(" + (138 + t) + "," + (138 + t) + "," + (138 + t) + ",0.55)"; f.fillRect(x + 3, y + 3, q - 6, q - 6);
        f.fillStyle = "rgba(220,220,220,0.3)"; f.fillRect(x + 3, y + 3, q - 6, 2); f.fillRect(x + 3, y + 3, 2, q - 6);
        if (r() < 0.08) { f.strokeStyle = "rgba(40,40,40,0.7)"; f.lineWidth = 1; f.beginPath(); f.moveTo(x + r() * q, y + 3); f.lineTo(x + r() * q, y + q - 3); f.stroke(); }
      }
      f.strokeStyle = "rgba(50,50,50,0.9)"; f.lineWidth = 3;
      for (var k = 0; k <= n; k++) { f.beginPath(); f.moveTo(k * q, 0); f.lineTo(k * q, S); f.stroke(); f.beginPath(); f.moveTo(0, k * q); f.lineTo(S, k * q); f.stroke(); }
    },
    corteccia: function (c) {
      var f = base(c, 46, 6, 71, 6, 0.7, 20), r = rnd(72);
      for (var i = 0; i < 40; i++) {
        var x = r() * S, y = r() * S, len = S * (0.2 + r() * 0.5); f.strokeStyle = "rgba(20,20,20," + (0.4 + r() * 0.4) + ")"; f.lineWidth = 1 + r() * 3;
        (function (x, y, len) { avvolto(function (ox, oy) { f.beginPath(); f.moveTo(x + ox, y + oy); var xx = x; for (var k = 0; k < len; k += 8) { xx += (r() - 0.5) * 4; f.lineTo(xx + ox, y + k + oy); } f.stroke(); }); })(x, y, len);
      }
    },
    cenere: function (c) {
      var f = c.getContext("2d"), im = f.createImageData(S, S), d = im.data, r = rnd(81);
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var n = fbm(x / S * 4, y / S * 4, 4, 81, 3);
        var onde = Math.sin((y / S) * 6.283 * 9 + n * 6 + Math.sin(x / S * 6.283 * 2) * 1.5);
        var v = 128 + onde * 16 + (n - 0.5) * 50 + (r() - 0.5) * 30;
        var i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
      f.putImageData(im, 0, 0);
    },
    metallo: function (c) {
      var f = base(c, 20, 5, 91, 0.3, 4, 10), r = rnd(92), i;
      for (i = 0; i < S; i += 2) { f.fillStyle = "rgba(" + (r() < 0.5 ? "40,40,40" : "220,220,220") + "," + (r() * 0.12) + ")"; f.fillRect(0, i, S, 1); }   // la spazzolatura
      for (i = 0; i < 18; i++) { f.fillStyle = "rgba(50,50,50," + (0.15 + r() * 0.3) + ")"; f.beginPath(); f.ellipse(r() * S, r() * S, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 6.3); f.fill(); }   // la ruggine
      for (var y = S / 16; y < S; y += S / 4) for (var x = S / 16; x < S; x += S / 8) { f.fillStyle = "rgba(40,40,40,0.8)"; f.beginPath(); f.arc(x, y, 3, 0, 6.3); f.fill(); f.fillStyle = "rgba(230,230,230,0.6)"; f.beginPath(); f.arc(x - 1, y - 1, 1.3, 0, 6.3); f.fill(); }   // i rivetti
    },
    intonaco: function (c) {
      var f = base(c, 26, 6, 101, 1, 1, 16), r = rnd(102), i;
      for (i = 0; i < 12; i++) { f.fillStyle = "rgba(200,200,200," + (0.15 + r() * 0.2) + ")"; f.beginPath(); f.ellipse(r() * S, r() * S, 10 + r() * 40, 8 + r() * 26, r() * 3, 0, 6.3); f.fill(); }   // dove l'intonaco e' caduto
      for (i = 0; i < 7; i++) {
        var x = r() * S, y = r() * S, a = r() * 6.28, pts = [];
        for (var k = 0; k < 40; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 6; y += Math.sin(a) * 6; pts.push([x, y]); }
        f.strokeStyle = "rgba(30,30,30,0.6)"; f.lineWidth = 1;
        avvolto(function (ox, oy) { f.beginPath(); pts.forEach(function (p, j) { if (j) f.lineTo(p[0] + ox, p[1] + oy); else f.moveTo(p[0] + ox, p[1] + oy); }); f.stroke(); });
      }
    },
    ghiaia: function (c) {
      var f = base(c, 20, 8, 121, 1, 1, 30), r = rnd(122);
      for (var i = 0; i < S * S / 90; i++) {
        var x = r() * S, y = r() * S, rr = 2 + r() * 5, v = 70 + r() * 120 | 0;
        f.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; f.beginPath(); f.moveTo(x - rr, y); f.lineTo(x - rr * 0.2, y - rr * 0.8); f.lineTo(x + rr, y - rr * 0.1); f.lineTo(x + rr * 0.3, y + rr * 0.8); f.closePath(); f.fill();
        f.fillStyle = "rgba(30,30,30,0.5)"; f.fillRect(x - rr * 0.6, y + rr * 0.6, rr * 1.4, 1.5);
      }
    },
    legno: function (c) {
      var f = base(c, 20, 4, 131, 0.4, 5, 14), r = rnd(132), q = S / 6;
      for (var j = 0; j < 6; j++) {
        var t = Math.round((r() - 0.5) * 36); f.fillStyle = "rgba(" + (128 + t) + "," + (128 + t) + "," + (128 + t) + ",0.4)"; f.fillRect(0, j * q, S, q);
        for (var k = 0; k < 14; k++) { f.strokeStyle = "rgba(60,60,60," + (0.15 + r() * 0.25) + ")"; f.lineWidth = 0.8; f.beginPath(); var yy = j * q + r() * q; f.moveTo(0, yy); for (var x = 0; x <= S; x += 32) f.lineTo(x, yy + Math.sin(x * 0.02 + k) * 3); f.stroke(); }
        f.fillStyle = "rgba(30,30,30,0.85)"; f.fillRect(0, j * q, S, 3);   // la fuga fra due assi
        var tx = r() * S; f.fillRect(tx, j * q, 3, q);   // la testa dell'asse
        f.fillStyle = "rgba(40,40,40,0.6)"; f.beginPath(); f.ellipse(r() * S, j * q + q / 2, 6 + r() * 8, 3 + r() * 4, 0, 0, 6.3); f.fill();   // un nodo
      }
    },
    fumo: function (c) {   // bianco con l'alfa: per la nebbia che scorre
      var f = c.getContext("2d"), im = f.createImageData(S, S), d = im.data;
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) { var n = fbm(x / S * 3, y / S * 3, 3, 111, 4); var a = Math.max(0, n - 0.38) * 2.2; var i = (y * S + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.min(255, a * 255); }
      f.putImageData(im, 0, 0);
    }
  };

  var CACHE = {}, MOT = {};
  var CONTRASTO = { grana: 1.5, marmo: 1.6, cenere: 1.7 };
  function trama(nome) {
    if (!CACHE[nome]) {
      var c = tela(S); (FAB[nome] || FAB.grana)(c);
      // piu' contrasto: le terre sono buie, e in overlay su un colore scuro una texture tenue sparisce
      if (nome !== "fumo") {
        var f = c.getContext("2d"), im = f.getImageData(0, 0, S, S), d = im.data, K = CONTRASTO[nome] || 1.9;
        for (var i = 0; i < d.length; i += 4) { var v = 128 + (d[i] - 128) * K; d[i] = d[i + 1] = d[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v; }
        f.putImageData(im, 0, 0);
      }
      CACHE[nome] = c;
    }
    return CACHE[nome];
  }
  function motivo(c, nome) {
    var k = nome; if (!MOT[k]) MOT[k] = c.createPattern(trama(nome), "repeat");
    return MOT[k];
  }
  var DM = root.DOMMatrix ? new root.DOMMatrix() : null;
  function trasla(p, sx, sy, tx, ty) {
    if (!p.setTransform || !DM) return false;
    DM.a = sx; DM.b = 0; DM.c = 0; DM.d = sy; DM.e = tx; DM.f = ty; p.setTransform(DM); return true;
  }

  /* ---------------- 2 · le zone le usano ---------------- */
  // una superficie verticale, attaccata al mondo. o: { cx (camera), par (parallasse, 1 = primo piano), a (forza), sc (scala), op }
  function stendi(c, nome, x, y, w, h, o) {
    o = o || {};
    var p = motivo(c, nome), sc = o.sc || 1, par = o.par == null ? 1 : o.par, cx = o.cx || 0;
    if (!trasla(p, sc, sc, -cx * par, o.oy || 0)) return;
    c.save();
    c.globalCompositeOperation = o.op || "overlay"; c.globalAlpha = o.a == null ? 0.55 : o.a;
    c.fillStyle = p; c.fillRect(x, y, w, h);
    c.restore();
  }
  // la stessa, dentro una forma (fn disegna il path)
  function stendiForma(c, nome, forma, o) {
    o = o || {};
    var p = motivo(c, nome), sc = o.sc || 1, par = o.par == null ? 1 : o.par, cx = o.cx || 0;
    if (!trasla(p, sc, sc, -cx * par, o.oy || 0)) return;
    c.save(); c.beginPath(); forma(c);
    c.globalCompositeOperation = o.op || "overlay"; c.globalAlpha = o.a == null ? 0.55 : o.a;
    c.fillStyle = p; c.fill();
    c.restore();
  }
  // un pavimento in prospettiva: dall'orizzonte (dove le righe si toccano) al bordo dello schermo
  function pavimento(c, nome, yOr, y0, y1, cx, o) {
    o = o || {};
    var p = motivo(c, nome), W = T.W(), a = o.a == null ? 0.6 : o.a, dens = o.dens || 1, step = debole ? 5 : 3;
    var vicino = y1 - yOr, f = o.f || vicino * 1.1;   // f: quanto e' alta la camera (piu' alta, piu' piatto)
    var cxw = cx * (o.par == null ? 1 : o.par) + W / 2;   // il centro della vista, nel mondo
    c.save();
    c.globalCompositeOperation = o.op || "overlay";
    c.fillStyle = p;
    for (var y = Math.max(y0, yOr + 2); y < y1; y += step) {
      var dy = y - yOr, k = Math.min(1, dy / vicino);   // 0 all'orizzonte, 1 vicino
      if (k < 0.04) continue;
      var sx = dy / (f * dens);                        // pixel di schermo per pixel di texture, su questa riga
      var v = ((f * f / dy) * dens) % S;               // la profondita' della riga: quale riga della texture
      // X = u*sx + (W/2 - cxw*dy/f): vicino scorre col primo piano, lontano piu' piano (la prospettiva)
      if (!trasla(p, sx, 1, W / 2 - cxw * dy / f, y - v)) break;
      c.globalAlpha = a * Math.min(1, Math.pow(k, 0.8) * 1.5);   // lontano sfuma: niente sfarfallio all'orizzonte
      c.fillRect(0, y, W, step + 0.5);
    }
    c.restore();
  }

  /* ---------------- 3 · l'aria: il profilo di ogni zona ---------------- */
  // tinta: il colore che vira le ombre (soft-light) · nebbia: la nebbia bassa · riflesso: il pavimento bagnato (0..1)
  // bagliore: l'alone delle luci (0..1) · grana: la materia su tutto (0..1) · vento: la nebbia che scorre
  var PROFILI = {
    spiaggia: { tinta: "#1e4a5a", nebbia: "#9aa4ac", nebA: 0.22, bagliore: 0.5, grana: 0.2, vento: 14 },
    stazione: { tinta: "#4a3418", nebbia: "#6a5a42", nebA: 0.16, riflesso: 0.28, bagliore: 0.75, grana: 0.22 },
    bosco: { tinta: "#7a0a14", nebbia: "#6a1218", nebA: 0.3, bagliore: 0.8, grana: 0.18, vento: 8 },
    rovine: { tinta: "#4a3a2e", nebbia: "#8a8478", nebA: 0.3, riflesso: 0.14, bagliore: 0.5, grana: 0.22, vento: 10 },
    citta: { tinta: "#5a3a22", nebbia: "#a89a88", nebA: 0.18, riflesso: 0.22, bagliore: 0.55, grana: 0.2, vento: 6 },
    tempio: { tinta: "#8a0a08", nebbia: "#9a1a10", nebA: 0.3, bagliore: 0.7, grana: 0.18, vento: 12 },
    casa: { tinta: "#5a3e22", bagliore: 0.6, grana: 0.2 },
    preingresso: { tinta: "#2a3340", nebbia: "#5a6470", nebA: 0.2, riflesso: 0.2, bagliore: 0.6, grana: 0.22, vento: 5 },
    scalinata: { tinta: "#2a3340", nebbia: "#6a7480", nebA: 0.22, bagliore: 0.6, grana: 0.2, vento: 9 },
    fabbriche: { tinta: "#3e3020", nebbia: "#7a6a52", nebA: 0.2, riflesso: 0.16, bagliore: 0.7, grana: 0.22, vento: 4 },
    zoan_sottosuolo: { tinta: "#1a3a2a", nebbia: "#2a4a3a", nebA: 0.24, riflesso: 0.3, bagliore: 0.9, grana: 0.22, vento: 3 },
    zoan_scala: { tinta: "#2a2a3a", bagliore: 0.8, grana: 0.2 },
    zoan_terra: { tinta: "#3a1a4a", nebbia: "#5a3a6a", nebA: 0.16, riflesso: 0.3, bagliore: 0.95, grana: 0.18, vento: 6 },
    zoan_tane: { tinta: "#4a3018", bagliore: 0.7, grana: 0.22 },
    zoan_polizia: { tinta: "#1a3040", riflesso: 0.24, bagliore: 0.6, grana: 0.2 },
    zoan_scalata: { tinta: "#2a2a40", nebbia: "#7a7aa0", nebA: 0.2, bagliore: 0.7, grana: 0.18, vento: 14 },
    zoan_apice: { tinta: "#3a3050", nebbia: "#c8c0d8", nebA: 0.24, riflesso: 0.2, bagliore: 0.8, grana: 0.16, vento: 18 },
    zoan_bosco: { tinta: "#6a3a08", nebbia: "#8a5a18", nebA: 0.24, bagliore: 0.85, grana: 0.18, vento: 8 },
    zoan_stanza: { tinta: "#3a2a18", bagliore: 0.6, grana: 0.2 }
  };
  var BASE = { tinta: null, nebbia: null, nebA: 0, riflesso: 0, bagliore: 0.55, grana: 0.18, vento: 6 };

  var bl1 = null, bl2 = null, rf = null, filtroOk = null;
  function offscreen(o, w, h) { if (!o || o.width !== w || o.height !== h) { o = tela(w, h); } return o; }

  function post(c, m, t, dt) {
    if (!m || m.treD || m.senzaMateria) return;
    var id = T.zona ? T.zona().id : null;
    var P = PROFILI[id] || BASE, W = T.W(), H = T.H(), cv = c.canvas, cx = (T.cam && T.cam.x) || 0;
    /* in Limbo (limbo.js) la zona non ha colore: la nebbia è grigia,
       e le ombre non virano */
    if (T.LIMBO && T.LIMBO.on(m)) {
      var PL = {}, kk;
      for (kk in P) if (P.hasOwnProperty(kk)) PL[kk] = P[kk];
      PL.tinta = null;
      PL.nebbia = PL.nebbia ? T.LIMBO.grigio(PL.nebbia) : "rgb(150,150,146)";
      PL.nebA = Math.max(PL.nebA || 0, 0.24);
      PL.riflesso = (PL.riflesso || 0) * 0.6;
      PL.giallo = "rgb(" + T.LIMBO.GIALLO + ")";   /* le luci fanno alone giallo (solo quello stretto: il largo resta bianco, se no tutto si fa color oliva) */
      P = PL;
    }
    var fondo = m.fondo ? m.fondo(t) : H * 0.8;
    c.save();
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);

    // il pavimento bagnato: quello che sta sopra il suolo, capovolto, sotto il suolo (solo dove il suolo e' piano)
    if (P.riflesso && !debole && !m.pendenza && fondo < H - 8) {
      var R = Math.min(fondo * 0.7, H * 0.42), hh = Math.max(4, Math.min(H - fondo, R * 0.6));
      var w2 = Math.max(2, (W / 2) | 0), h2 = Math.max(2, (hh / 2) | 0);
      rf = offscreen(rf, w2, h2); var rc = rf.getContext("2d");
      rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = "source-over"; rc.clearRect(0, 0, w2, h2);
      rc.imageSmoothingEnabled = true;
      rc.setTransform(1, 0, 0, -1, 0, h2);
      rc.drawImage(cv, 0, (fondo - R) * cv.height / H, cv.width, R * cv.height / H, 0, 0, w2, h2);
      rc.setTransform(1, 0, 0, 1, 0, 0);
      rc.globalCompositeOperation = "destination-in";
      var gm = rc.createLinearGradient(0, 0, 0, h2); gm.addColorStop(0, "rgba(0,0,0,1)"); gm.addColorStop(1, "rgba(0,0,0,0)");
      rc.fillStyle = gm; rc.fillRect(0, 0, w2, h2);
      c.imageSmoothingEnabled = true;
      c.globalCompositeOperation = "screen"; c.globalAlpha = P.riflesso;
      var fette = 10, fh = hh / fette;
      for (var i = 0; i < fette; i++) {   // un'increspatura leggera, come l'acqua sul selciato
        var ox = Math.sin(t * 1.3 + i * 0.9) * (1 + i * 0.25);
        c.drawImage(rf, 0, i * h2 / fette, w2, h2 / fette, ox, fondo + i * fh, W, fh + 0.5);
      }
    }

    // il bagliore: le cose chiare fanno alone (lampade, occhi, insegne, la luna)
    if (P.bagliore) {
      var w4 = Math.max(2, (W / 4) | 0), h4 = Math.max(2, (H / 4) | 0), w8 = Math.max(2, (W / 10) | 0), h8 = Math.max(2, (H / 10) | 0);
      bl1 = offscreen(bl1, w4, h4); bl2 = offscreen(bl2, w8, h8);
      var b1 = bl1.getContext("2d"), b2 = bl2.getContext("2d");
      b1.globalCompositeOperation = "source-over"; b1.imageSmoothingEnabled = true; b1.drawImage(cv, 0, 0, w4, h4);
      b1.globalCompositeOperation = "multiply"; b1.drawImage(bl1, 0, 0); b1.drawImage(bl1, 0, 0);   // alla quarta: restano solo le luci
      b2.globalCompositeOperation = "source-over"; b2.imageSmoothingEnabled = true; b2.clearRect(0, 0, w8, h8);
      if (filtroOk == null) filtroOk = ("filter" in b2);
      if (filtroOk) b2.filter = "blur(2px)";
      b2.drawImage(bl1, 0, 0, w8, h8);
      if (filtroOk) b2.filter = "none";
      if (P.giallo) {
        b1.globalCompositeOperation = "multiply"; b1.fillStyle = P.giallo; b1.fillRect(0, 0, w4, h4);
      }
      c.imageSmoothingEnabled = true;
      c.globalCompositeOperation = "lighter"; c.globalAlpha = P.bagliore * 0.55;
      c.drawImage(bl2, 0, 0, W, H);
      c.globalAlpha = P.bagliore * 0.35; c.drawImage(bl1, 0, 0, W, H);
    }

    // la nebbia bassa: una fascia che sale dal suolo, e il fumo che scorre col vento
    if (P.nebbia) {
      c.globalCompositeOperation = "screen";
      var ny0 = fondo - H * 0.32, gN = c.createLinearGradient(0, ny0, 0, fondo + 30);
      gN.addColorStop(0, "rgba(0,0,0,0)"); gN.addColorStop(1, P.nebbia);
      c.globalAlpha = P.nebA * 0.55; c.fillStyle = gN; c.fillRect(0, ny0, W, fondo + 30 - ny0);
      var pf = motivo(c, "fumo"), sc = (H / S) * 1.1;
      if (trasla(pf, sc * 1.6, sc * 0.5, -cx * 0.55 - t * (P.vento || 6), fondo - H * 0.25)) {
        c.globalAlpha = P.nebA * 0.6; c.fillStyle = pf; c.fillRect(0, fondo - H * 0.3, W, H * 0.4);
      }
      if (trasla(pf, sc * 2.4, sc * 0.7, -cx * 0.3 + t * (P.vento || 6) * 0.6 + 300, fondo - H * 0.45)) {
        c.globalAlpha = P.nebA * 0.35; c.fillRect(0, fondo - H * 0.45, W, H * 0.45);
      }
    }

    // il colore della zona: le ombre virate verso la sua tinta
    if (P.tinta) {
      c.globalCompositeOperation = "soft-light"; c.globalAlpha = 0.42; c.fillStyle = P.tinta; c.fillRect(0, 0, W, H);
    }

    // la materia: una grana attaccata al mondo, cosi' anche quello che e' rimasto liscio ha una superficie
    if (P.grana) {
      var pg = motivo(c, "grana");
      if (trasla(pg, 1.4, 1.4, -cx, 0)) { c.globalCompositeOperation = "overlay"; c.globalAlpha = P.grana; c.fillStyle = pg; c.fillRect(0, 0, W, H); }
    }

    // la vignetta: gli angoli scuri, come dentro un obiettivo vecchio
    var gv = c.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    gv.addColorStop(0, "rgba(0,0,0,0)"); gv.addColorStop(1, "rgba(0,0,0,0.55)");
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.fillStyle = gv; c.fillRect(0, 0, W, H);

    c.restore();
    c.imageSmoothingEnabled = false;
  }

  T.materia = { stendi: stendi, stendiForma: stendiForma, pavimento: pavimento, post: post, trama: trama, PROFILI: PROFILI, debole: debole };
})(typeof window !== "undefined" ? window : globalThis);
