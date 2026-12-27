/* ============================================================
   LA BOTOLA DEL CORRIDOIO
   Il buco nel pavimento, la targa "NON ENTRARE", la riga che compare
   quando ci si ferma sopra. Quello che c'e' SOTTO e' un gioco suo:
   museo/botola.js (la discesa). I due piani di prima, il vuoto
   corrotto e l'inversione di ruolo, sono in cestino/botola-due-piani.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {});
  var T = M.SOT = {};
  T.depth = 0;            /* il museo e' sempre al piano di sopra */
  var HATCH_W = 210, HATCH_H = 92;
  function say(k, fb) { var s = M.lang && M.lang.t ? M.lang.t(k) : ""; return s || fb || ""; }
  function rgba(hex, a) {
    var h = String(hex || "#000").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  /* il resto del museo chiede ancora "siamo sotto?": la risposta e' no */
  T.on = function () { return false; };
  T.isSpider = function () { return false; };
  T.hud = T.profileId = function () { return null; };
  T.enterRoom = T.update = T.post = T.figures = T.drawActors = T.text = function () { };
  T.descend = function () { return !!(M.BOTOLA && M.BOTOLA.enter()); };

  /* ============================================================
     LA BOTOLA
     Sta sul pavimento, in mezzo al corridoio, e c'è scritto sopra
     quello che c'è scritto sopra: "NON ENTRARE".
     Al piano di sopra una sola, fra la porta di Memorie del Cosmo e
     quella di Visual AI — il tratto dove il muro è rimasto spoglio.
     Al piano di sotto ce n'è una in ogni stanza, perché si scende
     ancora.
     ============================================================ */
  T.hatch = function (room) {
    var h = botolaBase(room);
    if (!h) return null;
    if (!room.loop) return h;
    /* nel giro la botola c'è due volte, una per metà. Qui si restituisce
       quella più vicina a chi cammina, così mirarla e disegnarla
       parlano della stessa buca */
    var p = (M.RABBIT && M.RABBIT.get) ? M.RABBIT.get() : null;
    if (!p || p.x == null) return h;
    var m = room.loop - h.x;
    var d1 = Math.abs(p.x - h.x), d2 = Math.abs(p.x - m);
    d1 = Math.min(d1, room.loop - d1);
    d2 = Math.min(d2, room.loop - d2);
    return d2 < d1 ? { x: m, y: h.y, w: h.w, h: h.h } : h;
  };

  /* tutte le buche del giro: la sua, e la sua specchiata */
  T.hatchCopies = function (room) {
    var h = botolaBase(room);
    if (!h) return [];
    if (!room.loop) return [h];
    return [h, { x: room.loop - h.x, y: h.y, w: h.w, h: h.h }];
  };

  function botolaBase(room) {
    if (!room || !room.floorY) return null;
    if (room.hidden) return null;               /* le stanze fuori elenco non hanno buca */
    if (T.depth >= 2) return null;              /* all'ultimo piano non si scende più */
    if (T.depth === 0 && room.id !== "hub") return null;
    if (room._sotHatch === undefined) {
      var x;
      if (room.id === "hub") {
        /* world.js la mette fra la porta di Memorie del Cosmo (IV) e
           quella di Visual AI (V): è il tratto di muro rimasto
           spoglio, fra la panca di una e quella dell'altra */
        x = room.hatchX || 3470;
      } else {
        var span = (room.maxX || 1000) - (room.minX || 0);
        x = Math.round((room.minX || 0) + span * (0.34 + ((room.seed || 0) % 3) * 0.11));
      }
      room._sotHatch = { x: x, y: room.floorY, w: HATCH_W, h: HATCH_H };
    }
    return room._sotHatch;
  }

  /* la riga che compare quando ci si ferma sopra */
  T.hatchLabel = function () {
    if (T.depth >= 1) return say("sot.descend", "scendere ancora · non tornare su");
    return say("sot.hatch", "non entrare");
  };

  /* ---- quanto è "accesa" la botola --------------------------
     Da lontano il pavimento è solo pavimento: la botola viene fuori
     solo quando ci si passa sopra, come la scritta EXIT da sotto.
     Compare sfarfallando, come un neon che si scalda. */
  function reveal(cx, room, t) {
    var p = (M.RABBIT && M.RABBIT.get) ? M.RABBIT.get() : null;
    if (!p || p.x == null) return 1;
    var d = Math.abs(p.x - cx);
    /* nel corridoio si gira: conta anche l'altra parte del giro */
    if (room && room.loop) d = Math.min(d, Math.abs(room.loop - d));
    if (d <= 150) return 1;
    if (d >= 520) return 0;
    var k = (520 - d) / 370;                     /* 0 → 1 */
    var fl = 0.68 + 0.32 * Math.sin(t * 9.3 + d * 0.06);
    return Math.max(0, Math.min(1, k * k * (0.55 + 0.6 * fl)));
  }

  /* ---- il disegno della botola, in coordinate del mondo ------ */
  function drawHatch(ctx, room, h, t) {
    var cx = h.x, f = h.y, w = h.w || HATCH_W, i;
    var seen = reveal(cx, room, t);
    if (seen <= 0.02) return;
    var pulse = 0.55 + 0.45 * Math.sin(t * 2.3) * (Math.random() > 0.04 ? 1 : 0.15);
    var blood = T.depth >= 1;

    ctx.save();
    ctx.globalAlpha = seen;

    /* ---- la luce che sale dal buco ---- */
    ctx.save();
    var glow = ctx.createRadialGradient(cx, f + 14, 6, cx, f + 14, w * 1.05);
    glow.addColorStop(0, rgba(blood ? "#8e0d14" : "#c4161c", (0.26 + 0.22 * pulse).toFixed(3)));
    glow.addColorStop(0.5, rgba("#5a0a10", 0.13));
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - w * 1.1, f - 90, w * 2.2, 190);

    /* ---- il vano: un buco nel pavimento, in prospettiva ---- */
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.5, f + 1);
    ctx.lineTo(cx + w * 0.5, f + 1);
    ctx.lineTo(cx + w * 0.38, f + 70);
    ctx.lineTo(cx - w * 0.38, f + 70);
    ctx.closePath();
    var pg = ctx.createLinearGradient(0, f, 0, f + 88);
    pg.addColorStop(0, "#0b0405");
    pg.addColorStop(0.45, "#000000");
    pg.addColorStop(1, blood ? "#1a0508" : "#0d0a09");
    ctx.fillStyle = pg;
    ctx.fill();

    /* i pioli dentro: si vede che scende */
    ctx.strokeStyle = rgba("#2a2422", 0.75);
    ctx.lineWidth = 3;
    for (i = 0; i < 3; i++) {
      var yy = f + 14 + i * 17, shrink = 0.5 - i * 0.04;
      ctx.beginPath();
      ctx.moveTo(cx - w * shrink, yy);
      ctx.lineTo(cx + w * shrink, yy);
      ctx.stroke();
    }
    ctx.restore();

    /* ---- la cornice di ferro, con le strisce di avvertenza ---- */
    ctx.save();
    ctx.strokeStyle = rgba("#4a4038", 0.95);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.5, f + 1);
    ctx.lineTo(cx + w * 0.5, f + 1);
    ctx.stroke();
    /* giallo e nero, come i gradini dei cantieri */
    for (i = 0; i < 9; i++) {
      ctx.fillStyle = (i % 2) ? rgba("#c9a227", 0.55) : rgba("#12100e", 0.75);
      ctx.fillRect(cx - w * 0.5 + i * (w / 9), f - 4, w / 9, 6);
    }
    ctx.restore();

    /* ---- la targa incisa: NON ENTRARE ---- */
    ctx.save();
    ctx.translate(cx, f + 54);
    ctx.fillStyle = rgba("#151110", 0.55);
    ctx.beginPath();
    ctx.moveTo(-w * 0.36, -14);
    ctx.lineTo(w * 0.36, -14);
    ctx.lineTo(w * 0.30, 14);
    ctx.lineTo(-w * 0.30, 14);
    ctx.closePath();
    ctx.fill();
    ctx.scale(1, 0.44);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 30px Consolas, Inconsolata, cursive";
    var word = say("sot.engraved", "NON ENTRARE");
    ctx.fillStyle = "rgba(0,0,0,0.9)";
    ctx.fillText(word, 1.6, 1.6);
    ctx.fillStyle = blood ? "#cbb6a4" : "#ded5c6";
    ctx.fillText(word, 0, 0);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.restore();

    /* ---- la catena, rotta ---- */
    ctx.save();
    ctx.strokeStyle = rgba("#5b534a", 0.7);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.44, f + 2);
    ctx.quadraticCurveTo(cx + w * 0.52, f + 26, cx + w * 0.40, f + 40);
    ctx.stroke();
    ctx.restore();

    /* ---- giù nel buio: due occhi rossi che si aprono ---- */
    if (pulse > 0.74) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = rgba("#ff2b2b", (0.5 * pulse).toFixed(3));
      ctx.beginPath(); ctx.arc(cx - 16, f + 30, 2.6, 0, 6.3); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 16, f + 30, 2.6, 0, 6.3); ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
  T.drawHatch = drawHatch;
  T.paintWorld = function (ctx, room, t, cam) {
    if (!room) return;
    /* le buche: quella di questa metà del giro, la sua specchiata, e
       le copie del giro accanto — così la cucitura non si vede */
    var buche = T.hatchCopies(room), shifts = [0], i, k, h, off;
    if (room.loop && M.WORLD && M.WORLD.loopShifts) {
      shifts = M.WORLD.loopShifts(room, cam) || [0];
    }
    for (k = 0; k < shifts.length; k++) {
      off = shifts[k];
      for (i = 0; i < buche.length; i++) {
        h = buche[i];
        var bx = h.x + off;
        if (bx + 320 < cam.x - 200 || bx - 320 > cam.x + cam.w + 200) continue;
        ctx.save();
        ctx.translate(off, 0);
        drawHatch(ctx, room, h, t);
        ctx.restore();
      }
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
