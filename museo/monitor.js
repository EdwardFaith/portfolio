/* ============================================================
   I MONITOR DI CHARLES, E DEI DISEGNI
   Tubi catodici appesi, impilati, attaccati al muro. Un po' c'è la
   faccia di Charles — la stessa testa 3D di montatore.exe — che
   guarda il coniglio e sbatte le palpebre; un po' ci sono i disegni
   animati: chi corre, la lumaca che striscia, il ragno e il carro
   armato che avanzano, la fuga. Ogni monitor cambia canale per conto
   suo, e tutto è fatto di caratteri.

   Come mai non pesa: la testa 3D non si carica. È stata fotografata
   una volta sola (9 sguardi per 3 altezze per 3 palpebre) e sta tutta
   in volti-charles.webp. Lo shader FX.codice prende il fotogramma
   giusto e lo riscrive in lettere sulla scheda video: un monitor costa
   un rettangolo. I disegni sono un atlante anche loro (disegni.webp,
   lo fa tools/disegni-animati.py): 5 righe da 16 fotogrammi.

   Dove stanno lo dice M.MONITOR.metti(room), una volta per sala:
     room.volti = [{ x, y, w, h, tipo, seme, zoom, ox, oy }]
   (x, y, w, h) è il VETRO, in coordinate del mondo. La cassa intorno
   la dipinge paint(), il vetro lo riempie main.js al passo 7.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {});
  var V = M.MONITOR = {};

  var NX = 9, NY = 3, NP = 3;
  V.griglia = { nx: NX, ny: NY, np: NP };
  var CICLI = 5, FOTO = 16;   /* i disegni: 0 chi corre, 1 la lumaca, 2 il ragno, 3 il carro armato, 4 la fuga */

  function hash(n) { var v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }
  function fra(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---- l'atlante: si chiede la prima volta che serve ----------- */
  var img = null, pronta = false, tex = null, font = null, dis = null, disPronti = false, texDis = null;
  function chiedi() {
    if (img) return;
    img = new Image();
    img.onload = function () { pronta = true; };
    img.src = "museo/volti-charles.webp?v=2";
    dis = new Image();
    dis.onload = function () { disPronti = true; };
    dis.src = "museo/disegni.webp?v=1";
  }
  V.pronta = function () { return pronta; };

  /* i caratteri, dal più vuoto al più pieno: la rampa di
     effetto-codice.js, ordinata per quanto inchiostro ha ognuno */
  var RAMPA = " .'`,:;!i?I1l7)(/\\|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  var FONT = '"DejaVu Sans Mono", Consolas, Menlo, monospace';
  var GLIFI = 32, GW = 20, GH = 32, ord = null;
  function ordina() {
    if (ord) return ord;
    var c = document.createElement("canvas"); c.width = 24; c.height = 32;
    var x = c.getContext("2d", { willReadFrequently: true }), d = {};
    x.font = "700 28px " + FONT; x.textBaseline = "top"; x.fillStyle = "#fff";
    var tutti = RAMPA.split("");
    tutti.forEach(function (ch) {
      x.clearRect(0, 0, 24, 32); x.fillText(ch, 2, 1);
      var p = x.getImageData(0, 0, 24, 32).data, s = 0;
      for (var i = 3; i < p.length; i += 4) s += p[i];
      d[ch] = s;
    });
    tutti.sort(function (a, b) { return d[a] - d[b]; });
    ord = [];
    for (var i = 0; i < GLIFI; i++) ord.push(tutti[Math.round(i * (tutti.length - 1) / (GLIFI - 1))]);
    return ord;
  }
  function strisciaCaratteri() {
    var o = ordina(), c = document.createElement("canvas");
    c.width = GLIFI * GW; c.height = GH;
    var x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height);
    x.font = "700 " + Math.round(GW / 0.6) + "px " + FONT;
    x.textBaseline = "middle"; x.textAlign = "center"; x.fillStyle = "#fff";
    for (var i = 0; i < GLIFI; i++) {
      x.save(); x.beginPath(); x.rect(i * GW, 0, GW, GH); x.clip();
      x.fillText(o[i], (i + 0.5) * GW, GH * 0.54); x.restore();
    }
    return c;
  }
  V.texture = function () {
    if (!pronta || !M.GL || !M.GL.ok) return null;
    if (!tex) { tex = M.GL.mip ? M.GL.mip(M.GL.fromCanvas(img)) : M.GL.fromCanvas(img); font = M.GL.mip(M.GL.fromCanvas(strisciaCaratteri())); }
    if (!texDis && disPronti) texDis = M.GL.fromCanvas(dis);
    return { volti: tex, disegni: texDis, font: font, glifi: GLIFI };
  };

  /* ============================================================
     DOVE STANNO
     ============================================================ */
  function un(x, y, w, h, tipo, seme, piu) {
    var o = { x: x, y: y, w: w, h: h, tipo: tipo, seme: seme, zoom: 1.24, ox: 0, oy: 0.0, u: 0, v: 0, lid: 0, col: seme % 3 };
    if (piu) for (var k in piu) o[k] = piu[k];
    return o;
  }
  /* i primi piani: un occhio solo, o tutti e due */
  var OCCHI = { zoom: 2.0, oy: -0.08 }, OCCHIO = { zoom: 3.6, ox: -0.17, oy: -0.075 };

  V.metti = function (room) {
    var f = room.floorY, L = [], i, k;
    if (room.id === "bio") {
      /* la parete dietro la scrivania: uno grande e gli altri intorno */
      L.push(un(860, 206, 350, 264, "muro", 1));
      L.push(un(640, 250, 172, 130, "muro", 2, OCCHI));
      L.push(un(612, 440, 200, 150, "muro", 3));
      L.push(un(700, 118, 112, 84, "muro", 4, OCCHIO));
      L.push(un(1262, 130, 190, 142, "muro", 5));
      L.push(un(1262, 330, 150, 112, "muro", 6, OCCHI));
      L.push(un(1456, 322, 104, 78, "muro", 7, OCCHIO));
      /* quello sulla scrivania, e i due che pendono sui tavoli vuoti */
      L.push(un(1168, 640, 146, 110, "tavolo", 8));
      L.push(un(1880, 250, 230, 172, "appeso", 9));
      L.push(un(2290, 330, 176, 132, "appeso", 10, OCCHI));
      L.push(un(1960, f - 118 - 142, 150, 112, "tavolo", 11));
      /* la pila per terra, dopo i tavoli */
      if (room.maxX > 2760) L.push(un(2508, 344, 100, 75, "muro", 12, OCCHIO));
    } else if (room.id === "interattivo" || room.arch === "board") {
      /* il codice: pendono dal soffitto in fila, a quote diverse, e
         guardano giù. Quello grande sta sopra il rack del ragno. */
      L.push(un(1010, 150, 250, 188, "appeso", 21));
      L.push(un(620, 250, 150, 112, "appeso", 22, OCCHI));
      var fine = (room.doorR ? room.doorR.x : room.maxX) - 260;
      for (i = 0, k = 1420; k < fine; k += 430, i++) {
        var gr = i % 3 === 0 ? 196 : (i % 3 === 1 ? 128 : 160);
        L.push(un(k + (hash(i + 40) - 0.5) * 60, 96 + hash(i + 7) * 60, gr, gr * 0.75, "appeso", 23 + i,
          i % 3 === 1 ? OCCHIO : (i % 3 === 2 ? OCCHI : null)));
      }
    } else if (room.id === "hub") {
      var d0 = M.WORLD.hubDoorX, mir = M.WORLD.hubMirror;
      var tratto = [
        /* accanto alla porta di «Chi sono» ce n'è un grappolo */
        [d0(0) - 232, 392, 168, 126, "muro", 51],
        [d0(0) + 330, 470, 210, 158, "muro", 52],
        [d0(0) + 236, 396, 84, 63, "muro", 53, OCCHIO],
        [d0(1) + 360, 236, 190, 142, "appeso", 54],
        [d0(2) + 340, 560, 150, 112, "muro", 55, OCCHI],
        [d0(3) + 236, 250, 168, 126, "appeso", 56],
        [d0(4) + 330, 480, 196, 147, "muro", 57],
        [d0(4) + 246, 420, 72, 54, "muro", 58, OCCHIO],
        [d0(5) + 350, 240, 210, 158, "appeso", 59],
        [d0(6) + 330, 540, 140, 105, "muro", 60, OCCHI],
        [d0(7) + 300, 380, 180, 135, "muro", 61]
      ];
      for (i = 0; i < tratto.length; i++) {
        var q = tratto[i];
        L.push(un(q[0], q[1], q[2], q[3], q[4], q[5], q[6]));
        L.push(un(mir(q[0], q[2]), q[1], q[2], q[3], q[4], q[5] + 100, q[6]));
      }
    }
    /* Radio KaOsS: il vetro «IN ONDA» e' tutto suo. Niente cassa (il telaio lo dipinge pozzo.js),
       niente cambio di canale: solo Charles, e guarda il cursore */
    if (room.id === "kaoss" && M.BELLE && M.BELLE.vetroRadio) {
      var vr = M.BELLE.vetroRadio;
      L.push(un(vr.x, vr.y, vr.w, vr.h, "vetro", 71, { zoom: 1.16, solo: true, cursore: true }));
    }
    for (i = 0; i < L.length; i++) {
      L[i].batti = 1 + hash(L[i].seme) * 5;
      /* uno sì e uno no: Charles, un disegno, Charles... (nel corridoio il gemello di là fa il contrario) */
      var n = room.id === "hub" ? (i >> 1) + (i & 1) : i;
      L[i].giro = n >> 1; L[i].dis = n % 2 ? L[i].giro++ % CICLI : -1;
    }
    room.volti = L;
    return L;
  };

  /* ============================================================
     LA CASSA — si dipinge una volta su una tela sua, poi si incolla
     ============================================================ */
  var casse = {}, SC = 1.8;
  var STILI = [
    { a: "#34383c", b: "#1b1e21", c: "#0c0e10", l: "rgba(214,226,236,0.30)" },   /* antracite */
    { a: "#a2947a", b: "#6c6250", c: "#332d24", l: "rgba(255,244,214,0.42)" },   /* beige ingiallito */
    { a: "#54605f", b: "#2d3636", c: "#131819", l: "rgba(214,240,236,0.30)" }    /* verde da ospedale */
  ];
  function tondo(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function cassa(m) {
    var kk = m.w + "x" + m.h + "/" + m.seme % 3 + "/" + m.seme % 7;
    if (casse[kk]) return casse[kk];
    var s = STILI[m.seme % 3], b = Math.max(9, m.w * 0.075), pie = Math.max(16, m.h * 0.17), gx = 18, gy = 18;
    var W = m.w + b * 2, H = m.h + b + pie, c = document.createElement("canvas");
    c.width = Math.ceil((W + gx * 2) * SC); c.height = Math.ceil((H + gy * 2) * SC);
    var g = c.getContext("2d"), i; g.scale(SC, SC); g.translate(gx, gy);
    /* l'ombra che butta sul muro */
    g.save(); g.shadowColor = "rgba(0,0,0,0.75)"; g.shadowBlur = 16 * SC; g.shadowOffsetX = 5 * SC; g.shadowOffsetY = 9 * SC;
    g.fillStyle = s.c; tondo(g, 0, 0, W, H, 10); g.fill(); g.restore();
    /* il corpo: luce dall'alto, spigolo chiaro, fianchi scuri */
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, s.a); gr.addColorStop(0.16, s.b); gr.addColorStop(0.8, s.b); gr.addColorStop(1, s.c);
    g.fillStyle = gr; tondo(g, 0, 0, W, H, 10); g.fill();
    var gl = g.createLinearGradient(0, 0, W, 0);
    gl.addColorStop(0, "rgba(255,255,255,0.10)"); gl.addColorStop(0.08, "rgba(255,255,255,0)"); gl.addColorStop(0.9, "rgba(0,0,0,0)"); gl.addColorStop(1, "rgba(0,0,0,0.45)");
    g.fillStyle = gl; tondo(g, 0, 0, W, H, 10); g.fill();
    g.strokeStyle = s.l; g.lineWidth = 1.6; g.beginPath(); g.moveTo(9, 1.2); g.lineTo(W - 9, 1.2); g.stroke();
    /* la sporcizia: aloni, graffi, la plastica che ha preso il sole */
    g.save(); tondo(g, 0, 0, W, H, 10); g.clip();
    for (i = 0; i < 9; i++) {
      g.fillStyle = "rgba(8,6,4," + (0.05 + hash(m.seme * 9 + i) * 0.12) + ")";
      g.beginPath(); g.ellipse(hash(m.seme + i * 3.1) * W, H - hash(i * 2.3 + m.seme) * pie * 1.2, 6 + hash(i + 5) * 26, 3 + hash(i + 9) * 8, 0, 0, 6.3); g.fill();
    }
    g.strokeStyle = "rgba(255,255,255,0.07)"; g.lineWidth = 0.8;
    for (i = 0; i < 6; i++) { var sx = hash(m.seme * 3 + i) * W, sy = hash(m.seme * 5 + i) * H; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 8 + hash(i) * 20, sy + (hash(i + 2) - 0.5) * 8); g.stroke(); }
    g.restore();
    /* la cornice che scende verso il vetro */
    var r = Math.min(m.w, m.h) * 0.13, bb = b * 0.62;
    g.fillStyle = "#0a0b0c"; tondo(g, b - bb, b - bb, m.w + bb * 2, m.h + bb * 2, r + bb); g.fill();
    var gc = g.createLinearGradient(0, b - bb, 0, b + m.h + bb);
    gc.addColorStop(0, "rgba(0,0,0,0.9)"); gc.addColorStop(0.75, "rgba(70,74,78,0.35)"); gc.addColorStop(1, "rgba(190,200,206,0.34)");
    g.strokeStyle = gc; g.lineWidth = bb * 0.8; tondo(g, b - bb * 0.5, b - bb * 0.5, m.w + bb, m.h + bb, r + bb * 0.5); g.stroke();
    g.fillStyle = "#020303"; tondo(g, b, b, m.w, m.h, r); g.fill();
    /* sotto: griglia, manopole, targhetta */
    var py = b + m.h + bb + (H - b - m.h - bb) * 0.5;
    g.fillStyle = "rgba(0,0,0,0.55)";
    for (i = 0; i < Math.floor(m.w * 0.34 / 6); i++) g.fillRect(b + i * 6, py - pie * 0.2, 2.6, pie * 0.4);
    for (i = 0; i < 2; i++) {
      var kx = W - b - 12 - i * Math.max(16, m.w * 0.1), kr = Math.max(4, pie * 0.21);
      g.fillStyle = "#070808"; g.beginPath(); g.arc(kx, py, kr + 1.6, 0, 6.3); g.fill();
      var gk = g.createLinearGradient(kx, py - kr, kx, py + kr); gk.addColorStop(0, s.a); gk.addColorStop(1, s.c);
      g.fillStyle = gk; g.beginPath(); g.arc(kx, py, kr, 0, 6.3); g.fill();
      g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(kx, py);
      var an = -1.57 + (hash(m.seme + i * 7) - 0.5) * 3; g.lineTo(kx + Math.cos(an) * kr * 0.86, py + Math.sin(an) * kr * 0.86); g.stroke();
    }
    /* le viti agli angoli */
    [[7, 7], [W - 7, 7], [7, H - 7], [W - 7, H - 7]].forEach(function (p) {
      g.fillStyle = "rgba(0,0,0,0.6)"; g.beginPath(); g.arc(p[0], p[1], 2.2, 0, 6.3); g.fill();
      g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(p[0] - 1.4, p[1] - 0.4, 2.8, 0.8);
    });
    c._b = b; c._gx = gx; c._gy = gy; c._W = W; c._H = H; c._pie = pie;
    c._led = [W - b - 12 - 2 * Math.max(16, m.w * 0.1), py];
    casse[kk] = c;
    return c;
  }

  /* l'alone sul muro: uno solo per tutti, stirato */
  var alone = null;
  function luce() {
    if (alone) return alone;
    alone = document.createElement("canvas"); alone.width = alone.height = 128;
    var g = alone.getContext("2d"), r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    r.addColorStop(0, "rgba(255,236,226,0.42)"); r.addColorStop(0.35, "rgba(214,120,108,0.17)"); r.addColorStop(1, "rgba(120,20,20,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return alone;
  }

  function dondolo(m, t) { return m.tipo === "appeso" ? Math.sin(t * 0.7 + m.seme * 1.9) * 2.6 : 0; }

  function unaCassa(ctx, room, m, t) {
    var c = cassa(m), dx = dondolo(m, t), x = m.x - c._b + dx, y = m.y - c._b, i;
    var cima = room.ceilY || 40;
    /* la luce del tubo sul muro: respira, e cala quando chiude gli occhi */
    if (acceso(m) > 0.2) {
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = (0.34 + 0.07 * Math.sin(t * 9 + m.seme) * Math.sin(t * 2.3 + m.seme)) * (m.lid === 2 ? 0.72 : 1);
      var aw = m.w * 2.5, ah = m.h * 2.6;
      ctx.drawImage(luce(), m.x + dx + m.w / 2 - aw / 2, m.y + m.h / 2 - ah / 2, aw, ah);
      ctx.restore();
    }
    ctx.lineCap = "round";
    if (m.tipo === "appeso") {
      /* due catene fino al soffitto, e il cavo che scende molle */
      ctx.strokeStyle = "rgba(9,10,11,0.95)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(m.x + m.w * 0.16, cima - 30); ctx.lineTo(x + c._W * 0.18, y + 4);
      ctx.moveTo(m.x + m.w * 0.84, cima - 30); ctx.lineTo(x + c._W * 0.82, y + 4); ctx.stroke();
      ctx.strokeStyle = "rgba(150,160,166,0.28)"; ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(m.x + m.w * 0.16 - 1, cima - 30); ctx.lineTo(x + c._W * 0.18 - 1, y + 4);
      ctx.moveTo(m.x + m.w * 0.84 - 1, cima - 30); ctx.lineTo(x + c._W * 0.82 - 1, y + 4); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(6,6,7,0.95)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(m.x + m.w * 0.62, cima - 30);
      ctx.bezierCurveTo(m.x + m.w * 1.3, cima + 40, m.x + m.w * 0.2, y - 30, x + c._W * 0.5, y + 4); ctx.stroke();
    } else if (m.tipo === "muro") {
      /* i cavi: escono da sotto e si perdono lungo il muro */
      for (i = 0; i < 2; i++) {
        var h1 = hash(m.seme * 3.7 + i), giu = 50 + h1 * 120, sx = x + c._W * (0.3 + 0.4 * i);
        var ey = Math.min((room.floorY || 900) - 30, y + c._H + giu);
        ctx.strokeStyle = i ? "rgba(74,14,14,0.9)" : "rgba(8,8,9,0.95)"; ctx.lineWidth = i ? 3 : 4.5;
        ctx.beginPath(); ctx.moveTo(sx, y + c._H - 6);
        ctx.bezierCurveTo(sx + (h1 - 0.5) * 60, ey + 30, sx + (h1 - 0.5) * 220, ey + 40, sx + (h1 - 0.5) * 260, ey - 60); ctx.stroke();
      }
    }
    ctx.drawImage(c, x - c._gx, y - c._gy, c.width / SC, c.height / SC);
    /* la spia rossa, che batte */
    var on = Math.sin(t * 3 + m.seme * 2) > -0.4;
    ctx.fillStyle = on ? "#ff3a26" : "#4a0c08";
    ctx.beginPath(); ctx.arc(x + c._led[0], y + c._led[1], 2.4, 0, 6.3); ctx.fill();
  }

  /* un giro solo, o tre se il corridoio si ripete */
  function perOgni(room, cam, fn) {
    var L = room.volti; if (!L || !L.length) return;
    var giri = room.loop && M.WORLD.loopShifts ? M.WORLD.loopShifts(room, cam) : [0];
    for (var g = 0; g < giri.length; g++) for (var i = 0; i < L.length; i++) {
      var m = L[i];
      if (m.x + giri[g] + m.w < cam.x - 260 || m.x + giri[g] > cam.x + cam.w + 260) continue;
      fn(m, giri[g]);
    }
  }
  function spento() { return !!(M.SOT && M.SOT.on && M.SOT.on()); }

  V.paint = function (ctx, room, t, cam) {
    vista = cam;
    if (!room.volti) return;
    perOgni(room, cam, function (m, off) {
      if (m.tipo === "vetro") return;
      ctx.save(); ctx.translate(off, 0);
      unaCassa(ctx, room, m, t);
      ctx.restore();
    });
  };

  /* ============================================================
     LO SGUARDO E LE PALPEBRE
     ============================================================ */
  function acceso(m) { return m.on == null ? 0 : m.on; }
  function canale(m) { return disPronti && m.dis != null ? m.dis : -1; }   /* -1 è Charles */
  function fotogramma(m, t) { return Math.floor(t * 12 + m.seme * 3) % FOTO; }
  var ultimo = 0, chiama = 0;   /* ogni tanto li sbattono tutti insieme */

  /* dov'e' il cursore, nel mondo. Col dito vale finche' tocchi e un attimo dopo, poi si torna al coniglio */
  var vista = null, punta = null;
  if (root.addEventListener) ["pointermove", "pointerdown"].forEach(function (n) {
    root.addEventListener(n, function (e) { punta = { x: e.clientX, y: e.clientY, dito: e.pointerType === "touch", quando: Date.now() }; }, { passive: true, capture: true });
  });
  function cursore() {
    if (!punta || !vista || (punta.dito && Date.now() - punta.quando > 2500)) return null;
    var k = vista.w / Math.max(1, root.innerWidth);
    return { x: vista.x + punta.x * k, y: punta.y * k };
  }

  V.passo = function (room, t, coniglio) {
    var L = room.volti; if (!L) return;
    var dt = fra(t - ultimo, 0, 0.1); ultimo = t;
    chiedi();
    if (t > chiama) { chiama = t + 14 + hash(Math.floor(t)) * 16; V.tutti = t + 0.4; }
    for (var i = 0; i < L.length; i++) {
      var m = L[i], cx = m.x + m.w / 2, cy = m.y + m.h * 0.45;
      var dx = (coniglio ? coniglio.x : cx) - cx, dy = (coniglio ? (coniglio.y || room.floorY) - 60 : cy) - cy;
      var cu = m.cursore ? cursore() : null;
      if (cu) { dx = (cu.x - cx) * 1.15; dy = (cu.y - cy) * 1.5; }
      if (room.loop) { dx = dx % room.loop; if (dx > room.loop / 2) dx -= room.loop; if (dx < -room.loop / 2) dx += room.loop; }
      /* l'occhio arriva a scatti, la testa lo segue: ognuno con il suo ritardo */
      var tu = fra(dx / 560, -1, 1), tv = fra(dy / (430 + Math.abs(dx) * 0.5), -1, 1);
      if (m.mira == null) { m.mira = tu; m.mirav = tv; m.u = tu; m.v = tv; m.on = 0; }
      if (Math.abs(tu - m.mira) > 0.07 || Math.abs(tv - m.mirav) > 0.12) {
        m.att = (m.att || 0) + dt;
        if (m.cursore || m.att > 0.07 + hash(m.seme) * 0.22) { m.mira = tu; m.mirav = tv; m.att = 0; }
      }
      var vel = 1 - Math.exp(-dt * 13);
      m.u += (m.mira - m.u) * vel; m.v += (m.mirav - m.v) * vel;
      if (pronta) m.on = Math.min(1, m.on + dt * (0.9 + hash(m.seme + 3)));
      /* le palpebre: 0 aperte, 1 a metà, 2 chiuse */
      var insieme = V.tutti && t > V.tutti && t < V.tutti + 0.2 ? (t - V.tutti) / 0.2 : -1;
      if (t > m.batti + 0.2) { m.batti = t + (hash(m.seme + Math.floor(t * 3)) < 0.18 ? 0.12 : 1.6 + hash(m.seme * 7 + Math.floor(t)) * 4.6); }
      var b = insieme >= 0 ? insieme : (t - m.batti) / 0.2;
      m.lid = b >= 0 && b < 1 ? (b < 0.22 || b > 0.78 ? 1 : 2) : 0;
      /* il canale: Charles, un disegno, Charles, il disegno dopo. Si spegne e si riaccende dalla riga */
      if (!m.solo && m.cambia == null) m.cambia = t + 5 + hash(m.seme * 11) * 12;
      if (!m.solo && t > m.cambia && disPronti) {
        m.cambia = t + 9 + hash(m.seme * 5 + Math.floor(t)) * 9;
        m.dis = m.dis < 0 ? m.giro++ % CICLI : -1;
        m.on = 0.02;
      }
      if (canale(m) >= 0) m.lid = 0;
    }
  };

  /* i vetri che si vedono adesso, in pixel dello schermo */
  var OUT = [];
  V.vetri = function (room, cam, k, t) {
    OUT.length = 0;
    if (!room.volti || spento()) return OUT;
    perOgni(room, cam, function (m, off) {
      if (acceso(m) <= 0) return;
      OUT.push({
        x: (m.x + off + dondolo(m, t) - cam.x) * k, y: (m.y - cam.y) * k, w: m.w * k, h: m.h * k,
        u: m.u, v: m.v, lid: m.lid, on: m.on, seme: m.seme, zoom: m.zoom, ox: m.ox, oy: m.oy,
        dis: canale(m), foto: fotogramma(m, t)
      });
    });
    return OUT;
  };

  /* le luci che i monitor fanno nella stanza (i due più grossi in vista) */
  V.luci = function (room, cam) {
    var L = [];
    if (!room.volti || spento()) return L;
    perOgni(room, cam, function (m, off) {
      if (m.w < 160 || acceso(m) < 0.3) return;
      L.push({ x: m.x + off + m.w / 2, y: m.y + m.h / 2, r: m.w * 1.5, c: "#ffd2c4", i: 0.15 * m.on * (m.lid === 2 ? 0.6 : 1), a: m.w });
    });
    L.sort(function (a, b) { return b.a - a.a; });
    return L.slice(0, 3);
  };

  /* ---- senza WebGL: gli stessi caratteri, scritti a mano ------- */
  var pic = null, px = null;
  V.vetri2D = function (ctx, room, cam, k, t) {
    if (!pronta) return;
    var L = V.vetri(room, cam, k, t), o = ordina();
    if (!pic) { pic = document.createElement("canvas"); px = pic.getContext("2d", { willReadFrequently: true }); }
    for (var i = 0; i < L.length; i++) {
      var s = L[i], cols = Math.round(fra(s.w / 5, 28, s.w > 260 ? 96 : 60)), cw = s.w / cols, ch = cw / 0.6, rows = Math.max(6, Math.floor(s.h / ch));
      var F = img.width / NX, col = Math.round((s.u * 0.5 + 0.5) * (NX - 1)), rig = Math.round((s.v * 0.5 + 0.5) * (NY - 1)) * NP + s.lid;
      var lw = F / s.zoom, lh = lw * (s.h / s.w); if (lh > F) { lw *= F / lh; lh = F; }
      pic.width = cols; pic.height = rows;
      if (s.dis >= 0) px.drawImage(dis, s.foto * dis.width / FOTO, s.dis * dis.height / CICLI, dis.width / FOTO, dis.height / CICLI, 0, 0, cols, rows);
      else px.drawImage(img, fra(F * (0.5 + s.ox) - lw / 2, 0, F - lw) + col * F, fra(F * (0.5 + s.oy) - lh / 2, 0, F - lh) + rig * F, lw, lh, 0, 0, cols, rows);
      var D = px.getImageData(0, 0, cols, rows).data;
      ctx.fillStyle = "#050303"; ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.font = "700 " + ch.toFixed(1) + "px " + FONT; ctx.textBaseline = "top"; ctx.textAlign = "left";
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        var a = (r * cols + q) * 4, l = (D[a] * 0.3 + D[a + 1] * 0.59 + D[a + 2] * 0.11) / 255, n = Math.round(Math.max(0, l * 1.2 - 0.12) * (GLIFI - 1));
        if (n <= 0) continue;
        var ros = D[a] - Math.max(D[a + 1], D[a + 2]) > D[a] * 0.36 && D[a] > 26, gri = Math.round(70 + 185 * l);   /* bianco, nero e rosso */
        ctx.fillStyle = ros ? "rgb(" + Math.max(120, D[a]) + ",24,18)" : "rgb(" + gri + "," + gri + "," + Math.round(gri * 0.96) + ")";
        ctx.fillText(o[Math.min(GLIFI - 1, n)], s.x + q * cw, s.y + r * ch);
      }
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
