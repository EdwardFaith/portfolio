/* ============================================================
   IL PIANETA — IL BOSCO DELLA RINCARNAZIONE (bosco.js)
   Da morti non ci si sveglia subito sulla spiaggia. Prima c'è il
   bosco rosso delle terre: rosso non per le foglie, per la luce. In
   mezzo agli alberi, ferma, c'è la donna nera con gli occhi rossi.

   Le si va vicino e si preme E: chiede una cosa sola, «vuoi
   rincarnarti?». Se si dice no, si resta — il bosco è grande, e lei
   non insiste. Se si dice sì, il rosso sale, lei si fa grande e dice
   una riga sola. Poi ci si sveglia sul pianeta.

   La donna è la stessa delle terre (terre/tempio.js, lei()): stesso
   vestito, stessi capelli, stessi occhi. Qui è ridisegnata in un file
   suo perché il pianeta non carica le terre.

   Mentre si è nel bosco il pianeta è fermo: gioco.js chiede a
   BOSCO.attivo se disegnare il mondo o il bosco.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u;
  var BO = P.BOSCO = { attivo: false };

  var LUNGO = 1900, LEI = 1050;
  var FONT = "Inconsolata, Consolas, monospace";
  var g = { x: 260, vx: 0, dir: 1 };
  var cam = 0;
  var dopo = null;
  var domanda = 0, scelta = 0, rifiuti = 0;
  var presaT = 0, uscitaT = 0, entraT = 0;
  var PRESA = 1.15, USCITA = 3.6;
  var fumetti = [];
  var vicino = false;
  var zone = [];

  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  BO.entra = function (fatto) {
    BO.attivo = true;
    dopo = fatto;
    g.x = 260; g.vx = 0; g.dir = 1; cam = 0;
    domanda = 0; scelta = 0; presaT = 0; uscitaT = 0; entraT = 0;
    fumetti = [];
    dice("«te la sei cercata.» dice il coniglio.", 3.6, null);
    P.snd && P.snd("muore", 0.4);
  };

  function dice(testo, dur, chi) { fumetti.push({ testo: testo, t: 0, dur: dur, chi: chi }); if (fumetti.length > 2) fumetti.shift(); }

  /* ============================================================
     IL PASSO
     ============================================================ */
  BO.passo = function (dt, VW, VH) {
    if (!BO.attivo) return;
    var giu = P.giu, pr = P.premuto, m = P.mouse;
    entraT += dt;
    for (var i = fumetti.length - 1; i >= 0; i--) { fumetti[i].t += dt; if (fumetti[i].t > fumetti[i].dur) fumetti.splice(i, 1); }

    if (uscitaT > 0) {
      uscitaT -= dt;
      if (uscitaT <= 0) {
        BO.attivo = false;
        var f = dopo; dopo = null;
        if (f) f();
      }
      return;
    }
    if (presaT > 0) {
      presaT -= dt;
      if (presaT <= 0) uscitaT = USCITA;
      return;
    }

    /* il clic sulle zone (sì / no / parla) */
    var clic = null;
    if (m.sinP) {
      for (var z = 0; z < zone.length; z++) {
        var q = zone[z];
        if (m.x >= q.x && m.x <= q.x + q.w && m.y >= q.y && m.y <= q.y + q.h) { clic = q.cosa; break; }
      }
    }

    if (domanda) {
      if (pr.sx || pr.su) scelta = 0;
      if (pr.dx || pr.giu) scelta = 1;
      if (clic === "si") scelta = 0;
      if (clic === "no") scelta = 1;
      if (pr.usa || pr.invio || pr.salto || clic === "si" || clic === "no") rispondi();
      return;
    }

    /* il coniglio cammina: sinistra, destra, e basta */
    var want = (giu.dx ? 1 : 0) - (giu.sx ? 1 : 0);
    var max = giu.corsa ? 260 : 150;
    if (want) { g.vx += want * 900 * dt; if (Math.abs(g.vx) > max) g.vx = want * max; g.dir = want; }
    else g.vx *= Math.max(0, 1 - dt * 10);
    g.x += g.vx * dt;
    if (g.x < 80) { g.x = 80; g.vx = 0; }
    if (g.x > LUNGO - 80) { g.x = LUNGO - 80; g.vx = 0; }
    cam += ((g.x - VW * 0.42) - cam) * Math.min(1, dt * 4);
    cam = Math.max(0, Math.min(LUNGO - VW, cam));
    if (LUNGO < VW) cam = (LUNGO - VW) / 2;

    vicino = Math.abs(g.x - LEI) < 190;
    if (vicino && (pr.usa || pr.invio || clic === "parla")) {
      domanda = 1; scelta = 0;
      P.snd && P.snd("inchiostro", 0.6);
    }
  };

  function rispondi() {
    domanda = 0;
    if (scelta === 0) {
      presaT = PRESA;
      dice("«allora vieni.»", 1.2, "lei");
      P.snd && P.snd("cura", 0.8);
    } else {
      rifiuti++;
      if (rifiuti % 3 === 0) dice("«il bosco è grande. puoi restare quanto vuoi.» dice la donna.", 4, "lei");
      else dice("«allora resta.» dice la donna, e non insiste.", 3, "lei");
    }
  }

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  function giro(i, cx, prof, passo, W) {
    var L = W + passo * 3;
    var x = (i * passo - cx * prof) % L;
    if (x < 0) x += L;
    return x - passo * 1.5;
  }

  function cielo(c, W, H, t) {
    var gr = c.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#150305"); gr.addColorStop(0.30, "#3b0709");
    gr.addColorStop(0.58, "#75130d"); gr.addColorStop(0.80, "#4a0b08"); gr.addColorStop(1, "#100203");
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    var lx = W * 0.5 + Math.sin(t * 0.09) * W * 0.07, ly = H * 0.34 + Math.cos(t * 0.13) * H * 0.02;
    var respiro = 0.34 + 0.06 * Math.sin(t * 0.6);
    var lg = c.createRadialGradient(lx, ly, 8, lx, ly, Math.max(W, H) * 0.62);
    lg.addColorStop(0, "rgba(255,138,86," + respiro.toFixed(3) + ")");
    lg.addColorStop(0.35, "rgba(220,60,30," + (respiro * 0.45).toFixed(3) + ")");
    lg.addColorStop(1, "rgba(120,10,8,0)");
    c.fillStyle = lg; c.fillRect(0, 0, W, H);
  }

  /* i tronchi: tre file, più vicini più neri e più grossi */
  function tronchi(c, W, H, base, cx, t, prof, lontano) {
    var passo = lontano ? 70 : 150, n = Math.ceil((W + passo * 3) / passo);
    for (var i = 0; i < n; i++) {
      var x = giro(i, cx, prof, passo, W) + hash(i * 3.1 + prof) * passo * 0.6;
      var w = lontano ? 8 + hash(i * 1.7) * 10 : 18 + hash(i * 2.9) * 26;
      var a = lontano ? 0.35 + prof * 0.4 : 0.95;
      c.fillStyle = lontano ? "rgba(40,6,6," + a.toFixed(2) + ")" : "#0a0202";
      c.fillRect(x - w / 2, 0, w, base + 4);
      if (!lontano) {
        /* i rami, e qualche occhio nelle chiome */
        c.strokeStyle = "#0a0202"; c.lineWidth = 4;
        var ry = base * (0.25 + hash(i * 5.3) * 0.3), lato = hash(i * 7.7) < 0.5 ? -1 : 1;
        c.beginPath(); c.moveTo(x, ry + 40); c.quadraticCurveTo(x + lato * 30, ry + 10, x + lato * 70, ry - 10); c.stroke();
        c.fillStyle = "rgba(10,2,2,0.9)";
        c.beginPath(); c.ellipse(x + lato * 70, ry - 16, 34, 20, 0, 0, 6.3); c.fill();
        if (hash(i * 11.3) < 0.5) {
          var ap = ((t * 0.19 + hash(i)) % 1) > 0.96 ? 0.15 : 1;
          c.fillStyle = "rgba(255,70,40,0.85)";
          c.beginPath(); c.ellipse(x + lato * 64, ry - 18, 3.2, 2 * ap, 0, 0, 6.3); c.fill();
          c.beginPath(); c.ellipse(x + lato * 76, ry - 18, 3.2, 2 * ap, 0, 0, 6.3); c.fill();
        }
      }
    }
  }

  function nebbia(c, W, base, t, k) {
    for (var i = 0; i < 6; i++) {
      var y = base - 30 - i * 26, x = ((t * (8 + i * 3) + i * 300) % (W + 600)) - 300;
      var gr = c.createRadialGradient(x, y, 10, x, y, 260);
      gr.addColorStop(0, "rgba(160,40,24," + (0.10 * k).toFixed(3) + ")"); gr.addColorStop(1, "rgba(160,40,24,0)");
      c.fillStyle = gr; c.fillRect(x - 260, y - 260, 520, 520);
    }
  }

  function terra(c, W, H, base, cx, t) {
    c.fillStyle = "#120304"; c.fillRect(0, base, W, H - base);
    c.fillStyle = "rgba(196,58,32,0.18)"; c.fillRect(0, base, W, 1.5);
    c.strokeStyle = "rgba(120,20,14,0.7)"; c.lineWidth = 1;
    for (var i = 0; i < 90; i++) {
      var x = giro(i, cx, 1, 26, W) + hash(i * 2.3) * 20;
      var hh = 5 + hash(i * 4.1) * 10, sw = Math.sin(t * 1.3 + i) * 2;
      c.beginPath(); c.moveTo(x, base + 1); c.quadraticCurveTo(x + sw, base - hh * 0.5, x + sw * 1.6, base - hh); c.stroke();
    }
  }

  function polvere(c, W, H, t) {
    for (var i = 0; i < 46; i++) {
      var x = (hash(i * 4.4) * W + Math.sin(t * 0.18 + i) * 26 + W) % W;
      var y = (H - ((t * (6 + hash(i) * 16) + i * 57) % (H + 120)));
      c.fillStyle = "rgba(255,132,86," + (0.06 + hash(i * 2.2) * 0.14).toFixed(3) + ")";
      c.fillRect(x, y, 1.4 + hash(i * 9.3) * 1.6, 1.4 + hash(i * 3.3) * 1.6);
    }
  }

  /* LEI — la stessa donna delle terre */
  function lei(c, x, base, s, t, dx, acceso) {
    var alt = 330 * s;
    var fl = Math.sin(t * 0.9) * 2.6 * s;
    var y = base + fl;
    var testa = y - alt;
    var spalle = testa + 52 * s;
    var vita = spalle + alt * 0.24;
    var i, px, py;
    c.fillStyle = "rgba(0,0,0,0.55)";
    c.beginPath(); c.ellipse(x, base + 2 * s, 92 * s, 14 * s, 0, 0, 6.3); c.fill();
    var batte = acceso ? (0.55 + 0.45 * Math.sin(t * 3.4)) : (0.35 + 0.10 * Math.sin(t * 0.8));
    var al = c.createRadialGradient(x, testa + 120 * s, 10, x, testa + 120 * s, 300 * s);
    al.addColorStop(0, "rgba(255,90,54," + (0.16 * batte).toFixed(3) + ")");
    al.addColorStop(0.5, "rgba(216,48,26," + (0.07 * batte).toFixed(3) + ")");
    al.addColorStop(1, "rgba(190,20,14,0)");
    c.fillStyle = al; c.beginPath(); c.arc(x, testa + 120 * s, 300 * s, 0, 6.3); c.fill();
    /* il vestito */
    c.beginPath();
    c.moveTo(x - 31 * s, spalle);
    c.quadraticCurveTo(x - 46 * s, vita, x - 68 * s, y - 5 * s);
    for (i = 0; i <= 8; i++) {
      px = x - 68 * s + (136 * s) * (i / 8);
      py = y - 5 * s + Math.sin(t * 1.1 + i * 1.35) * 4.5 * s;
      c.lineTo(px, py);
    }
    c.lineTo(x + 68 * s, y - 5 * s);
    c.quadraticCurveTo(x + 46 * s, vita, x + 31 * s, spalle);
    c.quadraticCurveTo(x, spalle - 12 * s, x - 31 * s, spalle);
    c.closePath();
    c.fillStyle = "#050101"; c.fill();
    c.strokeStyle = "rgba(255,86,50,0.26)"; c.lineWidth = 1.5 * s; c.stroke();
    /* le braccia */
    c.strokeStyle = "#050101"; c.lineWidth = 11 * s; c.lineCap = "round";
    for (i = 0; i < 2; i++) {
      var lato = i ? 1 : -1, ox = x + lato * 28 * s;
      c.beginPath(); c.moveTo(ox, spalle + 6 * s);
      c.quadraticCurveTo(ox + lato * 16 * s, vita, ox + lato * 10 * s, vita + 96 * s); c.stroke();
      c.fillStyle = "#050101";
      c.beginPath(); c.ellipse(ox + lato * 10 * s, vita + 100 * s, 7 * s, 11 * s, 0, 0, 6.3); c.fill();
    }
    c.lineCap = "butt";
    /* la testa, i capelli, le due ciocche */
    c.fillStyle = "#040101";
    c.beginPath(); c.ellipse(x, testa + 30 * s, 21 * s, 26 * s, 0, 0, 6.3); c.fill();
    c.beginPath();
    c.moveTo(x - 26 * s, spalle + 4 * s);
    c.quadraticCurveTo(x - 30 * s, testa - 4 * s, x, testa - 6 * s);
    c.quadraticCurveTo(x + 30 * s, testa - 4 * s, x + 26 * s, spalle + 4 * s);
    c.quadraticCurveTo(x + 16 * s, spalle + 10 * s, x + 12 * s, spalle - 2 * s);
    c.lineTo(x - 12 * s, spalle - 2 * s);
    c.quadraticCurveTo(x - 16 * s, spalle + 10 * s, x - 26 * s, spalle + 4 * s);
    c.closePath(); c.fill();
    for (i = 0; i < 2; i++) {
      var cl = i ? 1 : -1;
      c.beginPath();
      c.moveTo(x + cl * 16 * s, testa + 28 * s);
      c.quadraticCurveTo(x + cl * 30 * s, spalle + 20 * s, x + cl * 22 * s, spalle + 88 * s + Math.sin(t * 1.4 + i) * 3 * s);
      c.quadraticCurveTo(x + cl * 16 * s, spalle + 40 * s, x + cl * 8 * s, testa + 34 * s);
      c.closePath(); c.fill();
    }
    /* gli occhi: rossi, e seguono il coniglio */
    var salta = ((t * 0.17 + 0.3) % 1) > 0.972 ? 1 : 0;
    var oc = Math.max(-1, Math.min(1, dx * 0.004));
    for (i = 0; i < 2; i++) {
      var ex = x + (i ? 8.5 : -8.5) * s, ey = testa + 27 * s;
      if (salta) {
        c.strokeStyle = "rgba(255,64,40,0.55)"; c.lineWidth = 1.4 * s;
        c.beginPath(); c.moveTo(ex - 4 * s, ey); c.lineTo(ex + 4 * s, ey); c.stroke();
        continue;
      }
      var ol = c.createRadialGradient(ex, ey, 0.5, ex, ey, 16 * s);
      ol.addColorStop(0, "rgba(255,86,54,0.55)"); ol.addColorStop(1, "rgba(255,60,30,0)");
      c.fillStyle = ol; c.beginPath(); c.arc(ex, ey, 16 * s, 0, 6.3); c.fill();
      c.fillStyle = "rgba(255,52,32,0.96)";
      c.beginPath(); c.ellipse(ex + oc * 2 * s, ey, 4.6 * s, 2.9 * s, 0, 0, 6.3); c.fill();
      c.fillStyle = "rgba(255,224,206,0.95)";
      c.beginPath(); c.arc(ex + oc * 2 * s, ey, 1.2 * s, 0, 6.3); c.fill();
    }
  }

  function arrotonda(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  /* il fumetto: carta chiara, la coda verso chi parla */
  function fumetto(c, testo, x, y, s, a) {
    c.save();
    c.globalAlpha = a;
    c.font = "italic " + Math.round(15 * s) + "px " + FONT;
    var w = Math.min(c.measureText(testo).width + 28 * s, 560 * s), h = 34 * s;
    var bx = Math.max(10, Math.min(x - w / 2, c.canvas.width / (root.devicePixelRatio || 1) - w - 10));
    c.fillStyle = "rgba(0,0,0,0.5)"; arrotonda(c, bx + 3, y - h + 4, w, h, 8 * s); c.fill();
    c.fillStyle = "#f4edda"; arrotonda(c, bx, y - h, w, h, 8 * s); c.fill();
    c.strokeStyle = "rgba(30,10,8,0.9)"; c.lineWidth = 1.4; c.stroke();
    c.beginPath(); c.moveTo(x - 6 * s, y - 1); c.lineTo(x, y + 9 * s); c.lineTo(x + 6 * s, y - 1); c.fillStyle = "#f4edda"; c.fill();
    c.fillStyle = "#2a0a06"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(testo, bx + w / 2, y - h / 2 + 1);
    c.restore();
  }

  function domandaDisegno(c, W, H, t, s) {
    var w = Math.min(W - 36, 460 * s), h = 138 * s;
    var x = (W - w) / 2;
    var y = Math.max(20 * s, H * 0.09) + Math.sin(t * 1.2) * 1.5 * s;
    c.save();
    c.strokeStyle = "rgba(120,26,18,0.75)"; c.lineWidth = 1.4 * s;
    c.beginPath();
    c.moveTo(x + 16 * s, y); c.quadraticCurveTo(x + 6 * s, y - 40 * s, x + 22 * s, y - 92 * s);
    c.moveTo(x + w - 16 * s, y); c.quadraticCurveTo(x + w - 4 * s, y - 40 * s, x + w - 26 * s, y - 92 * s);
    c.stroke();
    c.fillStyle = "rgba(0,0,0,0.55)"; arrotonda(c, x + 3 * s, y + 5 * s, w, h, 8 * s); c.fill();
    var pg = c.createLinearGradient(x, y, x, y + h);
    pg.addColorStop(0, "#f6efdb"); pg.addColorStop(1, "#e2d7ba");
    c.fillStyle = pg; arrotonda(c, x, y, w, h, 8 * s); c.fill();
    c.strokeStyle = "rgba(40,12,8,0.9)"; c.lineWidth = 1.6 * s; c.stroke();
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.fillStyle = "rgba(70,18,12,0.62)";
    c.font = "italic " + Math.round(11 * s) + "px " + FONT;
    c.fillText("LA DONNA DEL BOSCO", W / 2, y + 26 * s);
    c.fillStyle = "#2a0a06";
    c.font = "italic " + Math.round(27 * s) + "px " + FONT;
    c.fillText("«vuoi rincarnarti?»", W / 2, y + 62 * s);
    var opz = ["sì", "no"], bw = 96 * s, bh = 34 * s, gap = 26 * s, totL = bw * 2 + gap;
    for (var i = 0; i < 2; i++) {
      var bx = W / 2 - totL / 2 + i * (bw + gap), by = y + 80 * s;
      var su = scelta === i;
      c.fillStyle = su ? "#7a1410" : "rgba(60,20,14,0.08)";
      arrotonda(c, bx, by, bw, bh, 6 * s); c.fill();
      c.strokeStyle = su ? "#2a0a06" : "rgba(60,20,14,0.45)"; c.lineWidth = 1.4 * s; c.stroke();
      c.fillStyle = su ? "#f6efdb" : "#2a0a06";
      c.font = (su ? "bold " : "") + Math.round(17 * s) + "px " + FONT;
      c.fillText(opz[i], bx + bw / 2, by + bh / 2 + 6 * s);
      zone.push({ x: bx, y: by, w: bw, h: bh, cosa: i ? "no" : "si" });
    }
    c.fillStyle = "rgba(70,18,12,0.55)";
    c.font = Math.round(10 * s) + "px " + FONT;
    c.fillText(P.TOCCO_ATTIVO ? "tocca una risposta" : "A D per scegliere · E per rispondere", W / 2, y + h - 8 * s);
    c.restore();
  }

  BO.disegna = function (c, W, H, t, dt) {
    if (!BO.attivo) return;
    zone.length = 0;
    var s = Math.max(0.62, Math.min(1.25, H / 760));
    var base = H * 0.86;

    if (uscitaT > 0) { scenaLei(c, W, H, t, s); return; }

    cielo(c, W, H, t);
    tronchi(c, W, H, base, cam, t, 0.3, true);
    nebbia(c, W, base, t, 0.6);
    tronchi(c, W, H, base, cam, t, 0.55, true);
    terra(c, W, H, base, cam, t);
    /* lei, al suo posto */
    var lx = LEI - cam;
    if (lx > -400 && lx < W + 400) lei(c, lx, base, s, t, g.x - LEI, domanda);
    /* il coniglio */
    var sc = 0.56 * Math.max(1.1, Math.min(1.8, H / 520));
    P.C.disegnaConiglio(c, g.x - cam, base, g.dir, g.vx, dt, t, sc);
    tronchi(c, W, H, base + 40, cam, t, 1.25, false);
    nebbia(c, W, base, t, 1);
    polvere(c, W, H, t);

    /* E · parla */
    if (vicino && !domanda && presaT <= 0) {
      var tx0 = g.x - cam, ty0 = base - 150 * s;
      var testo = P.TOCCO_ATTIVO ? "tocca · parla" : "E · parla";
      c.font = Math.round(13 * s) + "px " + FONT;
      var tw = c.measureText(testo).width + 20;
      c.fillStyle = "rgba(244,237,218,0.92)"; c.fillRect(tx0 - tw / 2, ty0 - 18, tw, 24);
      c.fillStyle = "#2a0a06"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(testo, tx0, ty0 - 6);
      zone.push({ x: tx0 - tw / 2, y: ty0 - 18, w: tw, h: 24, cosa: "parla" });
      zone.push({ x: lx - 80, y: base - 330 * s, w: 160, h: 330 * s, cosa: "parla" });
    }

    /* i fumetti */
    for (var i = 0; i < fumetti.length; i++) {
      var f = fumetti[i], a = Math.min(1, f.t * 4, (f.dur - f.t) * 3);
      if (f.chi === "lei") fumetto(c, f.testo, lx, base - 350 * s, s, a);
      else fumetto(c, f.testo, g.x - cam, base - 90 * s * (H / 520), s, a);
    }

    if (domanda) domandaDisegno(c, W, H, t, s);

    /* in alto, piccolo: dove si è */
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.font = Math.round(12 * s) + "px " + FONT;
    c.fillStyle = "rgba(255,190,160," + Math.min(0.7, entraT * 0.5).toFixed(2) + ")";
    if (!domanda) {
      c.fillText("I L   B O S C O   D E L L A   R I N C A R N A Z I O N E", W / 2, 34 * s);
      if (entraT < 9 && !vicino) {
        c.fillStyle = "rgba(255,190,160," + Math.min(0.5, (9 - entraT) * 0.3).toFixed(2) + ")";
        c.fillText(P.TOCCO_ATTIVO ? "vai verso di lei" : "sei morto. cammina verso di lei (A D), e premi E", W / 2, 56 * s);
      }
    }

    /* il rosso che sale, dopo il sì */
    if (presaT > 0) {
      var k = 1 - presaT / PRESA;
      c.fillStyle = "rgba(150,16,10," + (k * 0.9).toFixed(3) + ")"; c.fillRect(0, 0, W, H);
    }
    /* l'entrata: dal nero */
    if (entraT < 1.4) { c.fillStyle = "rgba(4,1,1," + (1 - entraT / 1.4).toFixed(3) + ")"; c.fillRect(0, 0, W, H); }
  };

  function scenaLei(c, W, H, t, s) {
    var passato = USCITA - uscitaT;
    var base = H * 0.96;
    c.fillStyle = "#0e0202"; c.fillRect(0, 0, W, H);
    var al = c.createRadialGradient(W / 2, base - 190 * s, 16, W / 2, base - 190 * s, Math.max(W, H) * 0.66);
    al.addColorStop(0, "rgba(210,60,30," + (0.30 + 0.05 * Math.sin(t * 1.7)).toFixed(3) + ")");
    al.addColorStop(0.45, "rgba(150,26,16,0.12)"); al.addColorStop(1, "rgba(90,10,8,0)");
    c.fillStyle = al; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(30,8,7,0.55)"; c.fillRect(0, base, W, H - base);
    lei(c, W / 2, base, s * 1.62 * Math.min(1, H / 600), t, 0, true);
    if (passato > 0.7) {
      var frase = "«va'. e non tornare presto.»";
      var n = Math.floor(Math.min(frase.length, (passato - 0.7) * 26));
      fumetto(c, frase.slice(0, n), W / 2, Math.max(80 * s, H * 0.16), s * 1.2, 1);
    }
    /* la fine: il nero, e poi il pianeta */
    if (uscitaT < 0.8) { c.fillStyle = "rgba(4,1,1," + (1 - uscitaT / 0.8).toFixed(3) + ")"; c.fillRect(0, 0, W, H); }
    else if (passato < 0.5) { c.fillStyle = "rgba(150,16,10," + (0.9 * (1 - passato / 0.5)).toFixed(3) + ")"; c.fillRect(0, 0, W, H); }
  }
})(typeof window !== "undefined" ? window : this);
