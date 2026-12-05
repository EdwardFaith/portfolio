// ============================================================
// arredi.js — le cose dei cinque fronti che il motore non
// conosceva: la navetta dell'estrazione, la capsula del prete,
// i ripetitori della flotta, i sigilli del Serafino, la campana
// della Edward da difendere, schermi, vetrate che sono occhi,
// colonne d'osso, candele, tubi, la stele nera di oltre il cielo.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, TAU = U.TAU, RR = GK.props.roundRect;

  // w, h, hp, solido, luce (raggio), colore della luce
  var TIPI = {
    navetta: { w: 64, h: 64, hp: 999, solid: false, luce: 120, col: '#9aff5a', indistruttibile: true },
    capsula: { w: 40, h: 40, hp: 999, solid: true, luce: 90, col: '#ffb054', indistruttibile: true },
    ripetitore: { w: 50, h: 50, hp: 16, solid: true, luce: 160, col: '#ffe08a', explosive: true },
    sigillo: { w: 30, h: 30, hp: 12, solid: true, luce: 110, col: '#ff8a3a', explosive: true },
    campana: { w: 46, h: 46, hp: 999, solid: true, luce: 140, col: '#9fe8ff', indistruttibile: true },
    schermo: { w: 40, h: 12, hp: 2, solid: true, luce: 100, col: '#9fe8ff' },
    vetrata: { w: 64, h: 64, hp: 999, solid: false, luce: 170, col: '#ffd86a', indistruttibile: true },
    colonna: { w: 30, h: 30, hp: 999, solid: true, indistruttibile: true },
    candele: { w: 20, h: 20, hp: 1, solid: false, luce: 110, col: '#ffb060' },
    tubi: { w: 64, h: 14, hp: 999, solid: false, indistruttibile: true },
    gabbia: { w: 34, h: 34, hp: 6, solid: true },
    stele: { w: 34, h: 34, hp: 999, solid: true, luce: 80, col: '#ff3a2a', indistruttibile: true },
    sodio: { w: 14, h: 14, hp: 999, solid: false, luce: 220, col: '#ff9a2e', indistruttibile: true },
  };

  function ombra(g, x, y, w, h, a) { GK.props.shadow(g, x, y, w, h, a); }

  function draw(g, pr, t, pal) {
    var x = pr.x, y = pr.y, d = TIPI[pr.type];
    if (pr.shake > 0) { x += (Math.random() - 0.5) * pr.shake * 4; y += (Math.random() - 0.5) * pr.shake * 4; }
    var dmg = pr.maxHp ? 1 - U.clamp01(pr.hp / pr.maxHp) : 0;
    g.save();
    switch (pr.type) {
      case 'navetta': {
        // la piattaforma d'estrazione: frecce che salgono quando e attiva
        var on = !!pr.attiva;
        g.fillStyle = '#141618'; RR(g, x - 32, y - 32, 64, 64, 6); g.fill();
        g.strokeStyle = on ? '#9aff5a' : '#5a2020'; g.lineWidth = 3; g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1;
        for (var i = -24; i <= 24; i += 8) { g.beginPath(); g.moveTo(x - 28, y + i); g.lineTo(x + 28, y + i); g.stroke(); }
        // strisce di pericolo
        g.save(); g.beginPath(); g.rect(x - 32, y - 32, 64, 64); g.rect(x - 26, y - 26, 52, 52); g.clip('evenodd');
        g.fillStyle = 'rgba(220,170,30,0.6)';
        for (var s = -64; s < 64; s += 10) { g.beginPath(); g.moveTo(x + s, y - 32); g.lineTo(x + s + 5, y - 32); g.lineTo(x + s - 59, y + 32); g.lineTo(x + s - 64, y + 32); g.fill(); }
        g.restore();
        var col = on ? '#9aff5a' : 'rgba(255,40,40,0.6)';
        for (var k = 0; k < 3; k++) {
          var yy = on ? y + 12 - ((t * 30 + k * 14) % 42) : y + 10 - k * 12;
          g.globalAlpha = on ? 1 - Math.abs(yy - y) / 24 : 0.6;
          g.fillStyle = col;
          g.beginPath(); g.moveTo(x, yy - 8); g.lineTo(x + 10, yy + 2); g.lineTo(x - 10, yy + 2); g.fill();
        }
        g.globalAlpha = 1;
        g.font = 'bold 8px Consolas, monospace'; g.textAlign = 'center'; g.fillStyle = on ? '#cfffb0' : '#8a3030';
        g.fillText(on ? 'ESTRAZIONE' : 'BLOCCATA', x, y + 28);
        break;
      }
      case 'capsula': {
        ombra(g, x + 4, y + 8, 46, 26, 0.5);
        var pg = g.createRadialGradient(x - 6, y - 6, 2, x, y, 22);
        pg.addColorStop(0, '#c8c0b0'); pg.addColorStop(1, '#4a4238');
        g.fillStyle = pg; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.fill();
        g.strokeStyle = '#ffb054'; g.lineWidth = 2; g.stroke();
        g.fillStyle = pr.partita ? '#ff3a2a' : '#1a1410'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill();
        g.fillStyle = (t * 2 % 1) < 0.5 ? '#ffb054' : '#5a3010'; g.fillRect(x - 2, y - 17, 4, 4);
        g.font = 'bold 7px Consolas, monospace'; g.textAlign = 'center'; g.fillStyle = '#ffd29a'; g.fillText('CAPSULA', x, y + 30);
        break;
      }
      case 'ripetitore': {
        ombra(g, x + 6, y + 10, pr.w + 10, pr.h * 0.6, 0.6);
        if (pr.dead) {
          g.fillStyle = '#1a1a16'; RR(g, x - 25, y - 25, 50, 50, 6); g.fill();
          g.fillStyle = 'rgba(255,120,40,' + (0.3 + 0.3 * Math.sin(t * 9)) + ')'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
          break;
        }
        // bianco e oro, con le lettere sacre incise
        var bg = g.createLinearGradient(x - 25, y - 25, x + 25, y + 25);
        bg.addColorStop(0, '#f4f0e4'); bg.addColorStop(1, '#8a8270');
        g.fillStyle = bg; RR(g, x - 25, y - 25, 50, 50, 6); g.fill();
        g.strokeStyle = '#d8a830'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#20281f'; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill();
        g.save(); g.translate(x, y); g.rotate(t * (3 - dmg * 2));
        g.strokeStyle = '#ffe08a'; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke();
        for (var r = 0; r < 4; r++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(4, 0); g.lineTo(11, 0); g.stroke(); }
        g.restore();
        g.font = '6px serif'; g.fillStyle = 'rgba(120,90,30,0.8)'; g.textAlign = 'center';
        g.fillText('ΑΓΙΟΣ', x, y - 18); g.fillText('ΑΓΙΟΣ', x, y + 22);
        if (dmg > 0.3 && Math.random() < dmg * 0.4) { g.fillStyle = '#fff'; g.fillRect(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 50, 2, 2); }
        break;
      }
      case 'sigillo': {
        if (pr.dead) {
          g.fillStyle = '#1a1410'; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,90,30,.5)'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
          break;
        }
        ombra(g, x + 4, y + 8, 34, 18, 0.5);
        // il filo di luce verso il Serafino
        if (pr.verso) {
          g.save(); g.globalCompositeOperation = 'lighter';
          g.strokeStyle = 'rgba(255,170,80,' + (0.35 + 0.25 * Math.sin(t * 6 + x)) + ')'; g.lineWidth = 3;
          g.setLineDash([6, 8]); g.lineDashOffset = -t * 40;
          g.beginPath(); g.moveTo(x, y); g.lineTo(pr.verso.x, pr.verso.y); g.stroke();
          g.restore();
        }
        g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill();
        g.strokeStyle = '#ffb060'; g.lineWidth = 2; g.stroke();
        g.save(); g.translate(x, y); g.rotate(t * 0.8);
        g.strokeStyle = '#ffd86a'; g.lineWidth = 2;
        for (var q = 0; q < 2; q++) {
          g.beginPath();
          for (var v = 0; v < 3; v++) { var va = v / 3 * TAU + q * Math.PI; g[v ? 'lineTo' : 'moveTo'](Math.cos(va) * 10, Math.sin(va) * 10); }
          g.closePath(); g.stroke();
        }
        g.restore();
        break;
      }
      case 'campana': {
        // la campana della Edward: una bomba a forma di campana, con la carica che sale
        ombra(g, x + 5, y + 10, 52, 26, 0.6);
        var cg = g.createRadialGradient(x - 8, y - 8, 2, x, y, 26);
        cg.addColorStop(0, '#e8eef4'); cg.addColorStop(1, '#3a4450');
        g.fillStyle = cg; g.beginPath(); g.arc(x, y, 22, 0, TAU); g.fill();
        g.strokeStyle = pr.colpita > 0 ? '#ff3a2a' : '#9fe8ff'; g.lineWidth = 2.5; g.stroke();
        var car = pr.carica || 0;
        g.strokeStyle = '#9fe8ff'; g.lineWidth = 4;
        g.beginPath(); g.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + TAU * car); g.stroke();
        g.fillStyle = '#c4211c'; g.font = 'bold 8px Consolas, monospace'; g.textAlign = 'center';
        g.fillText('E.I.', x, y + 3);
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x - 24, y - 34, 48, 5);
        var vita = U.clamp01(pr.vita == null ? 1 : pr.vita);
        g.fillStyle = vita > 0.35 ? '#9fe8ff' : '#ff3a2a'; g.fillRect(x - 24, y - 34, 48 * vita, 5);
        break;
      }
      case 'schermo': {
        g.fillStyle = '#1a1c20'; RR(g, x - 20, y - 6, 40, 12, 2); g.fill();
        if (!pr.dead) {
          g.fillStyle = 'rgba(160,232,255,' + (0.5 + 0.3 * Math.sin(t * 5 + x)) + ')';
          g.fillRect(x - 17, y - 4, 34, 8);
          g.fillStyle = 'rgba(0,40,60,0.6)';
          for (var l = 0; l < 4; l++) g.fillRect(x - 15 + ((t * 20 + l * 9) % 30), y - 3, 4, 6);
        } else { g.strokeStyle = '#555'; g.beginPath(); g.moveTo(x - 15, y - 4); g.lineTo(x + 6, y + 4); g.stroke(); }
        break;
      }
      case 'vetrata': {
        // una vetrata a terra, come un rosone: al centro un occhio
        g.save(); g.translate(x, y);
        g.globalAlpha = 0.85;
        var cols = ['#c4211c', '#ffd86a', '#2a6aa8', '#e8e0c0', '#7a3a8a', '#2a8a5a'];
        for (var p = 0; p < 12; p++) {
          g.fillStyle = cols[p % cols.length];
          g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 30, p / 12 * TAU, (p + 1) / 12 * TAU); g.closePath(); g.fill();
        }
        g.strokeStyle = '#1a1410'; g.lineWidth = 2;
        for (var p2 = 0; p2 < 12; p2++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(p2 / 12 * TAU) * 30, Math.sin(p2 / 12 * TAU) * 30); g.stroke(); }
        g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.stroke();
        g.globalAlpha = 1;
        GK.occhio.disegna(g, 0, 0, 10, { apertura: pr.occhio == null ? 0.7 : pr.occhio, t: t, raggi: 0, anello: false, gx: Math.sin(t * 0.5), gy: Math.cos(t * 0.4) });
        g.restore();
        break;
      }
      case 'colonna': {
        ombra(g, x + 6, y + 10, 40, 22, 0.6);
        var og = g.createRadialGradient(x - 6, y - 6, 2, x, y, 18);
        og.addColorStop(0, pal && pal.id === 'oltre' ? '#2a2a2e' : '#fff6e0'); og.addColorStop(1, pal && pal.id === 'oltre' ? '#000' : '#8a7a5a');
        g.fillStyle = og; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill();
        g.strokeStyle = pal && pal.id === 'oltre' ? '#fff' : '#d8a830'; g.lineWidth = 1.5; g.stroke();
        for (var c = 0; c < 8; c++) { var ca = c / 8 * TAU; g.beginPath(); g.moveTo(x + Math.cos(ca) * 9, y + Math.sin(ca) * 9); g.lineTo(x + Math.cos(ca) * 14, y + Math.sin(ca) * 14); g.stroke(); }
        break;
      }
      case 'candele': {
        if (pr.dead) { g.fillStyle = '#d8d0c0'; g.fillRect(x - 6, y, 12, 3); break; }
        for (var n = 0; n < 5; n++) {
          var cx = x + Math.cos(n * 2.4) * 6, cy = y + Math.sin(n * 2.4) * 6;
          g.fillStyle = '#efe6d0'; g.beginPath(); g.arc(cx, cy, 2.4, 0, TAU); g.fill();
          g.save(); g.globalCompositeOperation = 'lighter';
          var f = 0.6 + 0.4 * Math.sin(t * 13 + n * 3);
          var fg = g.createRadialGradient(cx, cy - 1, 0, cx, cy - 1, 6);
          fg.addColorStop(0, 'rgba(255,230,160,' + f + ')'); fg.addColorStop(1, 'rgba(255,140,40,0)');
          g.fillStyle = fg; g.beginPath(); g.arc(cx, cy - 1, 6, 0, TAU); g.fill();
          g.restore();
        }
        break;
      }
      case 'tubi': {
        var vert = pr.h > pr.w;
        for (var tb = 0; tb < 3; tb++) {
          var o = (tb - 1) * 4.5;
          var tg = vert ? g.createLinearGradient(x + o - 2, 0, x + o + 2, 0) : g.createLinearGradient(0, y + o - 2, 0, y + o + 2);
          tg.addColorStop(0, '#8a7a68'); tg.addColorStop(1, '#2a241e');
          g.fillStyle = tg;
          if (vert) g.fillRect(x + o - 2, y - pr.h / 2, 4, pr.h); else g.fillRect(x - pr.w / 2, y + o - 2, pr.w, 4);
        }
        break;
      }
      case 'gabbia': {
        ombra(g, x + 4, y + 8, 40, 20, 0.5);
        if (pr.dead) { g.strokeStyle = '#4a4440'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 14, y - 10); g.lineTo(x + 12, y + 14); g.stroke(); break; }
        g.strokeStyle = '#6a625a'; g.lineWidth = 2;
        g.strokeRect(x - 16, y - 16, 32, 32);
        for (var b = -12; b <= 12; b += 6) { g.beginPath(); g.moveTo(x + b, y - 16); g.lineTo(x + b, y + 16); g.stroke(); }
        g.fillStyle = 'rgba(120,10,20,0.5)'; g.beginPath(); g.arc(x - 3, y + 4, 6, 0, TAU); g.fill();
        break;
      }
      case 'stele': {
        ombra(g, x + 8, y + 14, 44, 24, 0.5);
        g.fillStyle = '#050506'; g.fillRect(x - 15, y - 15, 30, 30);
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.strokeRect(x - 15, y - 15, 30, 30);
        GK.occhio.disegna(g, x, y, 7, { apertura: 0.3 + 0.3 * Math.sin(t * 0.7 + x), t: t, raggi: 0, anello: false });
        break;
      }
      case 'sodio': {
        g.fillStyle = '#2a2420'; g.fillRect(x - 5, y - 5, 10, 10);
        g.save(); g.globalCompositeOperation = 'lighter';
        var on2 = Math.sin(t * 17 + x) > -0.85 || Math.random() < 0.5;
        g.fillStyle = on2 ? 'rgba(255,170,70,0.9)' : 'rgba(80,40,10,0.6)';
        g.fillRect(x - 3, y - 3, 6, 6);
        g.restore();
        break;
      }
    }
    g.restore();
    void d;
  }

  GK.arredi = { TIPI: TIPI, draw: draw };
}(window.GK));
