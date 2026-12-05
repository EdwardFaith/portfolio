// ============================================================
// occhio.js — L'OCCHIO NEL CIELO.
// Un solo disegno, usato dappertutto: il ritratto del codec,
// la finestra della nave, l'icona dell'HUD, il fondale delle
// missioni e il boss finale. Iride rossa a raggiera, pupilla
// nera, palpebra a mandorla con le ciglia a tacche, raggi d'oro
// e un anello graduato che gira piano.
// Qui sta anche la sua presenza: legge quello che fai e lo dice.
// ============================================================

(function (GK) {
  'use strict';

  var TAU = Math.PI * 2;

  // la mandorla: apertura 0 = chiuso, 1 = spalancato
  function mandorla(g, R, ap) {
    var h = R * 0.92 * ap;
    g.beginPath();
    g.moveTo(-R, 0);
    g.bezierCurveTo(-R * 0.45, -h * 1.25, R * 0.45, -h * 1.25, R, 0);
    g.bezierCurveTo(R * 0.45, h * 1.25, -R * 0.45, h * 1.25, -R, 0);
    g.closePath();
  }

  // o: { apertura, gx, gy, t, raggi, alpha, ferita, pupilla, anello, rosso }
  function disegna(g, x, y, R, o) {
    o = o || {};
    var t = o.t || 0, ap = o.apertura == null ? 1 : Math.max(0, Math.min(1, o.apertura));
    var raggi = o.raggi == null ? 1 : o.raggi;
    g.save();
    g.translate(x, y);
    if (o.alpha != null) g.globalAlpha *= o.alpha;

    // ---- la luce dietro
    if (raggi > 0) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      var gl = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 2.4);
      gl.addColorStop(0, 'rgba(255,214,130,' + (0.45 * raggi) + ')');
      gl.addColorStop(0.5, 'rgba(200,90,30,' + (0.16 * raggi) + ')');
      gl.addColorStop(1, 'rgba(120,20,0,0)');
      g.fillStyle = gl;
      g.beginPath(); g.arc(0, 0, R * 2.4, 0, TAU); g.fill();
      // i raggi: lame sottili che respirano
      var n = 18;
      for (var i = 0; i < n; i++) {
        var a = i / n * TAU + t * 0.05;
        var L = R * (1.55 + 0.35 * Math.sin(t * 1.3 + i * 1.7)) * (i % 2 ? 0.8 : 1);
        g.save();
        g.rotate(a);
        var rg = g.createLinearGradient(R * 1.05, 0, L + R * 0.3, 0);
        rg.addColorStop(0, 'rgba(255,226,150,' + (0.5 * raggi) + ')');
        rg.addColorStop(1, 'rgba(255,160,60,0)');
        g.fillStyle = rg;
        g.beginPath();
        g.moveTo(R * 1.05, -R * 0.05);
        g.lineTo(L + R * 0.3, 0);
        g.lineTo(R * 1.05, R * 0.05);
        g.closePath();
        g.fill();
        g.restore();
      }
      g.restore();
    }

    // ---- l'anello graduato
    if (o.anello !== false) {
      g.save();
      g.rotate(t * 0.12);
      g.strokeStyle = 'rgba(255,214,140,' + (0.55 * (o.anello == null ? 1 : o.anello)) + ')';
      g.lineWidth = Math.max(1, R * 0.025);
      g.beginPath(); g.arc(0, 0, R * 1.32, 0, TAU); g.stroke();
      for (var k = 0; k < 36; k++) {
        var ka = k / 36 * TAU, l2 = k % 3 ? R * 0.05 : R * 0.12;
        g.beginPath();
        g.moveTo(Math.cos(ka) * R * 1.32, Math.sin(ka) * R * 1.32);
        g.lineTo(Math.cos(ka) * (R * 1.32 + l2), Math.sin(ka) * (R * 1.32 + l2));
        g.stroke();
      }
      g.restore();
    }

    // ---- la palpebra: pelle scura, bordo d'oro
    g.save();
    mandorla(g, R * 1.08, Math.max(ap, 0.06) + 0.05);
    g.fillStyle = '#1a0e08';
    g.fill();
    g.strokeStyle = '#c89a4a';
    g.lineWidth = Math.max(1, R * 0.05);
    g.stroke();
    g.restore();

    if (ap > 0.04) {
      // ---- il bianco, con le vene
      g.save();
      mandorla(g, R, ap);
      g.clip();
      var sc = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
      sc.addColorStop(0, '#fbf4e2'); sc.addColorStop(0.8, '#e6d6b8'); sc.addColorStop(1, '#a8805a');
      g.fillStyle = sc;
      g.fillRect(-R, -R, R * 2, R * 2);
      g.strokeStyle = 'rgba(170,20,20,0.45)';
      g.lineWidth = Math.max(0.6, R * 0.012);
      for (var v = 0; v < 7; v++) {
        var va = v / 7 * TAU + 0.4, vx = Math.cos(va) * R, vy = Math.sin(va) * R;
        g.beginPath(); g.moveTo(vx, vy);
        g.quadraticCurveTo(vx * 0.6 + Math.sin(v * 3) * R * 0.1, vy * 0.6, vx * 0.5, vy * 0.45);
        g.stroke();
      }
      // ---- l'iride
      var gx = (o.gx || 0) * R * 0.38, gy = (o.gy || 0) * R * 0.18 * ap;
      var ir = R * 0.5;
      var ig = g.createRadialGradient(gx, gy, ir * 0.15, gx, gy, ir);
      ig.addColorStop(0, o.rosso || '#ff5a2a');
      ig.addColorStop(0.55, '#c4211c');
      ig.addColorStop(1, '#3a0404');
      g.fillStyle = ig;
      g.beginPath(); g.arc(gx, gy, ir, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(40,0,0,0.55)';
      g.lineWidth = Math.max(0.5, R * 0.012);
      for (var s = 0; s < 22; s++) {
        var sa = s / 22 * TAU + t * 0.02;
        g.beginPath();
        g.moveTo(gx + Math.cos(sa) * ir * 0.3, gy + Math.sin(sa) * ir * 0.3);
        g.lineTo(gx + Math.cos(sa) * ir * 0.95, gy + Math.sin(sa) * ir * 0.95);
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,200,110,0.8)';
      g.lineWidth = Math.max(0.8, R * 0.03);
      g.beginPath(); g.arc(gx, gy, ir, 0, TAU); g.stroke();
      // ---- la pupilla
      var pr = ir * 0.42 * (o.pupilla == null ? 1 : o.pupilla);
      g.fillStyle = '#050000';
      g.beginPath(); g.arc(gx, gy, pr, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.arc(gx - ir * 0.32, gy - ir * 0.34, Math.max(0.8, ir * 0.13), 0, TAU); g.fill();
      // ---- crepe (quando lo ferisci)
      if (o.ferita > 0) {
        g.strokeStyle = 'rgba(255,240,200,' + Math.min(1, o.ferita) + ')';
        g.lineWidth = Math.max(0.8, R * 0.02);
        for (var c = 0; c < 5; c++) {
          var ca = c * 1.3 + 0.2, len = R * (0.4 + 0.5 * o.ferita);
          g.beginPath(); g.moveTo(gx, gy);
          g.lineTo(gx + Math.cos(ca) * len * 0.5 + Math.sin(c) * R * 0.08, gy + Math.sin(ca) * len * 0.5);
          g.lineTo(gx + Math.cos(ca + 0.2) * len, gy + Math.sin(ca + 0.2) * len);
          g.stroke();
        }
      }
      // ombra della palpebra sopra l'occhio
      var sh = g.createLinearGradient(0, -R * ap, 0, 0);
      sh.addColorStop(0, 'rgba(20,6,0,0.6)'); sh.addColorStop(1, 'rgba(20,6,0,0)');
      g.fillStyle = sh; g.fillRect(-R, -R, R * 2, R);
      g.restore();
    }

    // ---- le ciglia a tacche, sulla palpebra di sopra
    g.save();
    g.strokeStyle = '#c89a4a';
    g.lineWidth = Math.max(1, R * 0.035);
    var hh = R * 1.08 * 0.92 * (Math.max(ap, 0.06) + 0.05);
    for (var cl = 1; cl < 8; cl++) {
      var u = cl / 8, bx = -R * 1.08 + u * R * 2.16;
      var by = -hh * 1.25 * 3 * u * (1 - u) * 0.98;
      var nx = (u - 0.5) * 0.9, ny = -1;
      var ln = R * (0.12 + 0.08 * Math.sin(u * Math.PI));
      g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + nx * ln, by + ny * ln); g.stroke();
    }
    g.restore();
    g.restore();
  }

  // l'icona dell'HUD: piccola, si apre col fronte, guarda il giocatore
  function icona(cv, livello, t, gx, gy, glitch) {
    var g = cv.getContext('2d'), w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    var ap = Math.min(1, 0.12 + livello * 0.18) * (Math.sin(t * 0.37) > 0.985 ? 0.1 : 1);
    disegna(g, w / 2 + (glitch ? (Math.random() - 0.5) * 4 : 0), h / 2, h * 0.3, { apertura: ap, gx: gx, gy: gy, t: t, raggi: 0.35 + livello * 0.1, anello: 0.6 });
  }

  // il fondale: l'Occhio dietro al mondo, enorme, quasi trasparente
  function fondale(g, W, H, t, livello, gx, gy, forza) {
    if (livello < 2) return;
    var a = (forza == null ? 1 : forza) * (0.025 + (livello - 2) * 0.022);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = a;
    var ap = 0.35 + 0.15 * livello + 0.05 * Math.sin(t * 0.4);
    if (Math.sin(t * 0.23) > 0.992) ap = 0.05;   // ammicca
    disegna(g, W / 2 + gx * 30, H * 0.48 + gy * 20, H * 0.62, { apertura: ap, gx: gx, gy: gy, t: t, raggi: 0.8 });
    g.restore();
  }

  GK.occhio = { disegna: disegna, icona: icona, fondale: fondale };
}(window.GK));
