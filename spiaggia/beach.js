/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   IL FONDALE DIPINTO — misure del mondo, e il cielo di riserva

   Il cielo, il mare e la sabbia veri li fa lo shader (fondale.js), le
   figure stanno in figure.js. Qui restano le misure che tutti usano e
   la spiaggia dipinta in 2D: si vede solo dove WebGL2 non c'è (o con
   ?vetro=0). Coordinate schermo 1600×900, telecamera in orizzontale.
   ============================================================ */
(function (root) {
  "use strict";

  var SP = root.SPIAGGIA || (root.SPIAGGIA = {});

  var VIEW = { w: 1600, h: 900 };
  var SEA_TOP = 244;     /* dove finisce il cielo */
  var HORIZON = 320;     /* dove il mare tocca la sabbia */

  var WORLD = {
    w: 2600,
    walkTop: 372,        /* il bagnasciuga: oltre non si cammina */
    walkBottom: 866,
    centerX: 1300
  };

  /* un caso deterministico: le conchiglie stanno sempre lì */
  function rnd(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function wrap(v, span) {
    return ((v % span) + span) % span;
  }

  /* ============================================================
     LE COSE SPARSE SULLA SABBIA (costruite una volta sola)
     ============================================================ */
  var props = null;

  function buildProps() {
    props = { shells: [], stones: [], grass: [], drift: [], pits: [] };
    var i;

    for (i = 0; i < 150; i++) {
      props.shells.push({
        x: rnd(i * 3.1) * WORLD.w,
        y: HORIZON + 34 + rnd(i * 5.7 + 11) * (VIEW.h - HORIZON - 44),
        r: 1.8 + rnd(i + 41) * 3.6,
        rot: rnd(i + 77) * Math.PI,
        kind: rnd(i + 91) > 0.72 ? 1 : 0
      });
    }

    for (i = 0; i < 90; i++) {
      props.stones.push({
        x: rnd(i * 2.3 + 201) * WORLD.w,
        y: HORIZON + 22 + rnd(i * 7.1 + 303) * (VIEW.h - HORIZON - 30),
        r: 3 + rnd(i + 511) * 9,
        rot: rnd(i + 611) * 6.28,
        a: 0.1 + rnd(i + 711) * 0.25
      });
    }

    for (i = 0; i < 30; i++) {
      props.grass.push({
        x: rnd(i * 4.7 + 811) * WORLD.w,
        y: HORIZON + 44 + rnd(i * 3.3 + 913) * (VIEW.h - HORIZON - 60),
        h: 16 + rnd(i + 1011) * 34,
        n: 3 + Math.floor(rnd(i + 1111) * 4),
        sway: rnd(i + 1211) * 6.28
      });
    }

    for (i = 0; i < 7; i++) {
      props.drift.push({
        x: 140 + rnd(i * 9.13 + 1301) * (WORLD.w - 280),
        y: HORIZON + 60 + rnd(i * 6.4 + 1409) * 330,
        w: 90 + rnd(i + 1501) * 120,
        rot: (rnd(i + 1601) - 0.5) * 0.5
      });
    }

    for (i = 0; i < 60; i++) {
      props.pits.push({
        x: rnd(i * 5.3 + 1701) * WORLD.w,
        y: HORIZON + 40 + rnd(i * 8.9 + 1801) * (VIEW.h - HORIZON - 50),
        r: 5 + rnd(i + 1901) * 13
      });
    }
  }

  /* ============================================================
     IL CIELO
     ============================================================ */
  function drawSky(ctx, t) {
    var g = ctx.createLinearGradient(0, 0, 0, SEA_TOP);
    g.addColorStop(0, "#04050b");
    g.addColorStop(0.42, "#0a0e1c");
    g.addColorStop(0.76, "#161d33");
    g.addColorStop(1, "#2a3149");
    ctx.fillStyle = g;
    ctx.fillRect(-80, -80, VIEW.w + 160, SEA_TOP + 80);

    /* LA VIA LATTEA: una fascia di polvere chiara che attraversa il
       cielo in diagonale, appena: si vede solo se la si cerca */
    ctx.save();
    ctx.translate(VIEW.w * 0.42, SEA_TOP * 0.42);
    ctx.rotate(-0.32);
    var mw = ctx.createLinearGradient(0, -70, 0, 70);
    mw.addColorStop(0, "rgba(150,140,200,0)");
    mw.addColorStop(0.5, "rgba(170,160,215,0.075)");
    mw.addColorStop(1, "rgba(150,140,200,0)");
    ctx.fillStyle = mw;
    ctx.fillRect(-1100, -70, 2200, 140);
    for (var d = 0; d < 260; d++) {
      var dx = (rnd(d + 1301) - 0.5) * 2100, dy = (rnd(d + 1701) + rnd(d + 1901) - 1) * 52;
      ctx.fillStyle = "rgba(225,220,255," + (0.05 + rnd(d + 2101) * 0.22).toFixed(3) + ")";
      ctx.fillRect(dx, dy, 1, 1);
    }
    ctx.restore();

    /* una stella cadente, ogni tanto: una sola, e veloce */
    var ciclo = t % 13, k0 = Math.floor(t / 13);
    if (ciclo < 0.9) {
      var q = ciclo / 0.9, sx0 = 200 + rnd(k0 + 77) * 900, sy0 = 20 + rnd(k0 + 91) * 90;
      var ex = sx0 + 320 * q, ey = sy0 + 110 * q;
      var sg = ctx.createLinearGradient(ex - 120, ey - 41, ex, ey);
      sg.addColorStop(0, "rgba(230,236,255,0)");
      sg.addColorStop(1, "rgba(240,244,255," + (0.75 * (1 - q)).toFixed(3) + ")");
      ctx.strokeStyle = sg; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(ex - 120, ey - 41); ctx.lineTo(ex, ey); ctx.stroke();
    }

    /* stelle: poche, basse, ognuna col suo respiro */
    for (var i = 0; i < 110; i++) {
      var sx = rnd(i + 7) * VIEW.w;
      var sy = rnd(i + 507) * 232;
      var tw = 0.5 + 0.5 * Math.sin(t * (0.5 + rnd(i + 907) * 1.4) + rnd(i + 3) * 8);
      var a = 0.06 + rnd(i + 207) * 0.55 * tw;
      ctx.fillStyle = "rgba(210,224,255," + a.toFixed(3) + ")";
      var sz = rnd(i + 607) > 0.88 ? 2.2 : 1.4;
      ctx.fillRect(sx, sy, sz, sz);
    }

    /* la luna: un occhio solo, come quello dell'Osservatore */
    var mx = 1216, my = 96, mr = 34;
    var halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, 190);
    halo.addColorStop(0, "rgba(206,216,255,0.34)");
    halo.addColorStop(0.22, "rgba(180,196,255,0.12)");
    halo.addColorStop(1, "rgba(150,170,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 190, 0, 6.2832);
    ctx.fill();

    ctx.fillStyle = "#e2e7fb";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, 6.2832);
    ctx.fill();

    ctx.fillStyle = "rgba(150,160,196,0.22)";
    ctx.beginPath();
    ctx.arc(mx - 10, my - 8, 9, 0, 6.2832);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 11, my + 9, 6, 0, 6.2832);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 2, my - 15, 4, 0, 6.2832);
    ctx.fill();

    /* nuvole lunghe, quasi invisibili */
    ctx.save();
    for (var c = 0; c < 5; c++) {
      var cy = 70 + c * 33 + Math.sin(t * 0.06 + c) * 4;
      var cw = 420 + rnd(c + 61) * 420;
      var cxp = wrap(rnd(c + 21) * 2200 + t * (3 + c), 2200) - 300;
      var cg = ctx.createLinearGradient(cxp, cy, cxp + cw, cy);
      cg.addColorStop(0, "rgba(120,134,168,0)");
      cg.addColorStop(0.5, "rgba(120,134,168," + (0.05 + rnd(c) * 0.05).toFixed(3) + ")");
      cg.addColorStop(1, "rgba(120,134,168,0)");
      ctx.fillStyle = cg;
      ctx.fillRect(cxp, cy, cw, 10 + rnd(c + 5) * 8);
    }
    ctx.restore();
  }

  /* ============================================================
     IL MARE — una striscia fra il cielo e la sabbia
     ============================================================ */
  function drawSea(ctx, t, cam) {
    var g = ctx.createLinearGradient(0, SEA_TOP, 0, HORIZON);
    g.addColorStop(0, "#16213a");
    g.addColorStop(0.45, "#0e172a");
    g.addColorStop(1, "#080e1b");
    ctx.fillStyle = g;
    ctx.fillRect(-80, SEA_TOP, VIEW.w + 160, HORIZON - SEA_TOP + 2);

    /* la strada della luna sull'acqua */
    var px = cam.x * 0.03;
    for (var r = 0; r < 26; r++) {
      var ry = SEA_TOP + 4 + r * 3;
      var w = 46 + Math.sin(t * 1.4 + r * 0.8) * 16 + r * 2.4;
      var a = (1 - r / 26) * 0.16 * (0.6 + 0.4 * Math.sin(t * 2.1 + r));
      ctx.fillStyle = "rgba(196,210,255," + Math.max(0, a).toFixed(3) + ")";
      ctx.fillRect(1216 - px - w / 2 + Math.sin(t * 0.7 + r) * 10, ry, w, 1.6);
    }

    /* le onde: trattini che scorrono piano */
    ctx.save();
    ctx.lineCap = "round";
    for (var i = 0; i < 15; i++) {
      var y = SEA_TOP + 10 + i * 5.2;
      var depth = i / 15;
      var off = (t * (7 + i * 2.6) + cam.x * 0.03 * (1 + depth)) % 120;
      ctx.strokeStyle = "rgba(150,180,220," + (0.05 + depth * 0.10).toFixed(3) + ")";
      ctx.lineWidth = 1 + depth;
      for (var x = -120 - off; x < VIEW.w + 120; x += 120) {
        var len = 18 + rnd(x * 0.13 + i) * 34;
        ctx.beginPath();
        ctx.moveTo(x, y + Math.sin(x * 0.02 + t * 0.8) * 1.2);
        ctx.lineTo(x + len, y + Math.sin(x * 0.02 + t * 0.8) * 1.2);
        ctx.stroke();
      }
    }
    ctx.restore();

    /* la foschia sull'orizzonte: il mare e il cielo non si toccano
       con un taglio, si confondono */
    var fg = ctx.createLinearGradient(0, SEA_TOP - 26, 0, SEA_TOP + 22);
    fg.addColorStop(0, "rgba(120,136,180,0)");
    fg.addColorStop(0.5, "rgba(120,136,180,0.13)");
    fg.addColorStop(1, "rgba(120,136,180,0)");
    ctx.fillStyle = fg;
    ctx.fillRect(-80, SEA_TOP - 26, VIEW.w + 160, 48);
    /* i lampi della luna sulle creste: punti che si accendono e muoiono */
    for (var gl = 0; gl < 34; gl++) {
      var gy = SEA_TOP + 6 + rnd(gl + 401) * (HORIZON - SEA_TOP - 10);
      var spread = 30 + (gy - SEA_TOP) * 1.6;
      var gx = 1216 - px + (rnd(gl + 433) - 0.5) * spread * 2;
      var on = Math.max(0, Math.sin(t * (2 + rnd(gl + 457) * 3) + gl * 1.7));
      if (on < 0.6) continue;
      ctx.fillStyle = "rgba(235,242,255," + ((on - 0.6) * 1.6).toFixed(3) + ")";
      ctx.fillRect(gx, gy, 2.4, 1.2);
    }

    /* la linea d'acqua: un filo chiaro */
    ctx.fillStyle = "rgba(190,210,240,0.28)";
    ctx.fillRect(-80, SEA_TOP - 1, VIEW.w + 160, 1.4);
  }

  /* ============================================================
     LA SABBIA — bagnasciuga, schiuma, relitti
     ============================================================ */
  function drawSand(ctx, t, cam) {
    var i, p, sx, sy;
    var ox = -cam.x;

    var g = ctx.createLinearGradient(0, HORIZON, 0, VIEW.h);
    g.addColorStop(0, "#2c2820");
    g.addColorStop(0.32, "#201d16");
    g.addColorStop(1, "#0a0907");
    ctx.fillStyle = g;
    ctx.fillRect(-80, HORIZON, VIEW.w + 160, VIEW.h - HORIZON + 80);

    /* la luna sulla sabbia: una pozza fredda, larga, che viene dal
       lato della luna e si spegne verso di te */
    var lx = 1216 - cam.x * 0.08;
    var mg = ctx.createRadialGradient(lx, HORIZON + 40, 10, lx, HORIZON + 140, 760);
    mg.addColorStop(0, "rgba(150,166,210,0.16)");
    mg.addColorStop(0.45, "rgba(120,136,180,0.06)");
    mg.addColorStop(1, "rgba(120,136,180,0)");
    ctx.fillStyle = mg;
    ctx.fillRect(-80, HORIZON, VIEW.w + 160, VIEW.h - HORIZON + 80);
    /* il riflesso della luna nella sabbia bagnata: una striscia che trema */
    for (var rr = 0; rr < 10; rr++) {
      var ryy = HORIZON + 6 + rr * 5;
      var rw = 70 + rr * 14 + Math.sin(t * 1.3 + rr) * 12;
      ctx.fillStyle = "rgba(200,214,255," + (0.10 * (1 - rr / 10)).toFixed(3) + ")";
      ctx.fillRect(lx - rw / 2 + Math.sin(t * 0.9 + rr * 1.3) * 6, ryy, rw, 1.4);
    }

    /* la lingua di sabbia bagnata */
    var wg = ctx.createLinearGradient(0, HORIZON, 0, HORIZON + 66);
    wg.addColorStop(0, "rgba(96,126,146,0.30)");
    wg.addColorStop(1, "rgba(56,76,92,0)");
    ctx.fillStyle = wg;
    ctx.fillRect(-80, HORIZON, VIEW.w + 160, 70);

    /* la schiuma: due fili che respirano, e la sabbia che li beve */
    ctx.save();
    ctx.lineCap = "round";
    for (var f = 0; f < 2; f++) {
      ctx.strokeStyle = f === 0 ? "rgba(224,238,255,0.32)" : "rgba(190,214,240,0.16)";
      ctx.lineWidth = f === 0 ? 2.2 : 1.4;
      ctx.beginPath();
      for (var x = -50; x < VIEW.w + 50; x += 12) {
        var wx = x + ox;
        var fy = HORIZON + 4 + f * 9 +
          Math.sin(wx * 0.011 + t * 1.05) * 5 +
          Math.sin(wx * 0.034 - t * 0.8 + f) * 2.4;
        if (x === -50) ctx.moveTo(x, fy);
        else ctx.lineTo(x, fy);
      }
      ctx.stroke();
    }
    ctx.restore();

    /* le buche dei piedi, i sassi, le conchiglie */
    ctx.save();
    for (i = 0; i < props.pits.length; i++) {
      p = props.pits[i];
      sx = p.x + ox;
      if (sx < -60 || sx > VIEW.w + 60) continue;
      ctx.fillStyle = "rgba(0,0,0,0.30)";
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.r, p.r * 0.42, 0, 0, 6.2832);
      ctx.fill();
    }

    for (i = 0; i < props.stones.length; i++) {
      p = props.stones[i];
      sx = p.x + ox;
      if (sx < -40 || sx > VIEW.w + 40) continue;
      ctx.fillStyle = "rgba(140,138,128," + p.a.toFixed(2) + ")";
      ctx.beginPath();
      ctx.ellipse(sx, p.y, p.r, p.r * 0.66, p.rot, 0, 6.2832);
      ctx.fill();
    }

    for (i = 0; i < props.shells.length; i++) {
      p = props.shells[i];
      sx = p.x + ox;
      if (sx < -30 || sx > VIEW.w + 30) continue;
      ctx.save();
      ctx.translate(sx, p.y);
      ctx.rotate(p.rot);
      ctx.strokeStyle = "rgba(214,206,188,0.42)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (p.kind === 1) {
        ctx.arc(0, 0, p.r * 1.8, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-p.r * 1.8, 0);
        ctx.lineTo(p.r * 1.8, 0);
      } else {
        ctx.moveTo(-p.r, 0);
        ctx.quadraticCurveTo(0, -p.r * 1.9, p.r, 0);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -p.r * 1.7);
      }
      ctx.stroke();
      ctx.restore();
    }

    /* ciuffi d'erba secca */
    for (i = 0; i < props.grass.length; i++) {
      p = props.grass[i];
      sx = p.x + ox;
      if (sx < -30 || sx > VIEW.w + 30) continue;
      ctx.strokeStyle = "rgba(120,112,86,0.42)";
      ctx.lineWidth = 1.3;
      for (var b = 0; b < p.n; b++) {
        var sway = Math.sin(t * 0.9 + p.sway + b) * 4;
        ctx.beginPath();
        ctx.moveTo(sx + (b - p.n / 2) * 3, p.y);
        ctx.quadraticCurveTo(sx + (b - p.n / 2) * 6 + sway, p.y - p.h * 0.6,
          sx + (b - p.n / 2) * 9 + sway * 1.6, p.y - p.h);
        ctx.stroke();
      }
    }

    /* i legni portati dal mare */
    for (i = 0; i < props.drift.length; i++) {
      p = props.drift[i];
      sx = p.x + ox;
      if (sx < -160 || sx > VIEW.w + 160) continue;
      ctx.save();
      ctx.translate(sx, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = "rgba(0,0,0,0.42)";
      ctx.beginPath();
      ctx.ellipse(4, 6, p.w * 0.52, 9, 0, 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = "#26221a";
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-p.w / 2, -9, p.w, 17, 8) : ctx.rect(-p.w / 2, -9, p.w, 17);
      ctx.fill();
      ctx.strokeStyle = "rgba(150,140,116,0.22)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-p.w / 2 + 10, -3);
      ctx.lineTo(p.w / 2 - 12, -2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ============================================================
     L'ARIA — sopra a tutto, sotto alla vignetta
     La nebbia bassa che scorre sulla sabbia in tre fasce, e le
     lucciole del mare: punti freddi che salgono piano dalla riva e
     si spengono. Pochi, lenti: è un sogno, non una festa.
     ============================================================ */
  function drawAtmos(ctx, t, cam) {
    var ox = cam ? cam.x : 0, i;
    ctx.save();
    for (i = 0; i < 3; i++) {
      var fy = HORIZON + 120 + i * 170;
      var drift = (t * (9 + i * 5) + ox * (0.25 + i * 0.2)) % 1400;
      for (var k = -1; k < 3; k++) {
        var fx = k * 1400 - drift;
        var g = ctx.createRadialGradient(fx + 700, fy, 20, fx + 700, fy, 760);
        g.addColorStop(0, "rgba(150,164,200," + (0.055 - i * 0.012).toFixed(3) + ")");
        g.addColorStop(1, "rgba(150,164,200,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(fx + 700, fy, 760, 70 + i * 16, 0, 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < 30; i++) {
      var life = (t * (0.05 + rnd(i + 3001) * 0.07) + rnd(i + 3101)) % 1;
      var mx = wrap(rnd(i + 3201) * 2600 - ox + Math.sin(t * 0.4 + i) * 30, 1800) - 100;
      var my = HORIZON + 20 + rnd(i + 3301) * 520 - life * 140;
      var a = Math.sin(life * Math.PI) * (0.35 + 0.3 * Math.sin(t * 3 + i));
      if (a <= 0.02) continue;
      var r = 1.2 + rnd(i + 3401) * 1.8;
      var mg = ctx.createRadialGradient(mx, my, 0, mx, my, r * 3.4);
      mg.addColorStop(0, "rgba(190,220,255," + (a * 0.7).toFixed(3) + ")");
      mg.addColorStop(1, "rgba(190,220,255,0)");
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(mx, my, r * 3.4, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  buildProps();

  SP.Beach = {
    drawAtmos: drawAtmos,
    VIEW: VIEW,
    WORLD: WORLD,
    HORIZON: HORIZON,
    SEA_TOP: SEA_TOP,
    rnd: rnd,
    wrap: wrap,
    init: buildProps,
    drawSky: drawSky,
    drawSea: drawSea,
    drawSand: drawSand
  };
})(window);
