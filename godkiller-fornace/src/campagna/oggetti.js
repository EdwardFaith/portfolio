// ============================================================
// oggetti.js — le cose per terra (carte, razioni, fiale, note,
// il giubbotto), i cancelli a carta, l'ascensore, Sette steso
// nella cella, e il radar in alto a destra.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, TAU = U.TAU, TILE = GK.gen.TILE;

  var INFO = {
    carta1: { nome: 'CARTA 1', col: '#38e8ff' }, carta2: { nome: 'CARTA 2', col: '#ffd23a' },
    carta3: { nome: 'CARTA 3', col: '#9aff5a' }, carta4: { nome: 'CARTA 4', col: '#ff6f94' },
    razione: { nome: 'RAZIONE', col: '#e8c890' },
    fiala_blink: { nome: 'FIALA · BLINK', col: '#b98cff', perk: 'blink' },
    fiala_stop: { nome: 'FIALA · STOP TEMPO', col: '#9fd0ff', perk: 'stop' },
    fiala_danza: { nome: 'FIALA · DANZA MACABRA', col: '#c8ff4d', perk: 'dance' },
    fiala_super: { nome: 'FIALA · SOVRACCARICO', col: '#ff8a2b', perk: 'super' },
    nota: { nome: 'UN FOGLIO', col: '#f1ead6' },
    giubbotto: { nome: 'GIUBBOTTO ANTIPROIETTILE', col: '#9cafc6' },
    scatola: { nome: 'SCATOLA NERA', col: '#ff8a3a' },
    reliquia: { nome: 'LA RELIQUIA', col: '#ffd86a' },
  };

  function drawItem(g, it, t) {
    if (it.preso) return;
    var inf = INFO[it.id] || INFO.nota;
    var bob = Math.sin(t * 3 + it.x * 0.05) * 2;
    g.save();
    g.translate(it.x, it.y + bob);
    // alone
    g.save(); g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, 24);
    gr.addColorStop(0, U.rgba(inf.col, 0.35 + 0.15 * Math.sin(t * 4))); gr.addColorStop(1, U.rgba(inf.col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.restore();
    if (it.id.indexOf('carta') === 0) {
      g.rotate(-0.2);
      g.fillStyle = '#e8e8e0'; GK.props.roundRect(g, -9, -6, 18, 12, 2); g.fill();
      g.fillStyle = inf.col; g.fillRect(-9, -3, 18, 3);
      g.fillStyle = '#111'; g.font = 'bold 8px Consolas, monospace'; g.textAlign = 'center'; g.fillText(it.id.slice(-1), 4, 5);
    } else if (it.id === 'razione') {
      g.fillStyle = '#6a5a3a'; GK.props.roundRect(g, -9, -6, 18, 12, 2); g.fill();
      g.fillStyle = '#e8c890'; g.fillRect(-9, -1, 18, 2);
      g.fillStyle = '#c4211c'; g.fillRect(-2, -5, 4, 3);
    } else if (it.id.indexOf('fiala') === 0) {
      g.fillStyle = '#ddd'; g.fillRect(-2, -10, 4, 3);
      g.fillStyle = U.rgba(inf.col, 0.9); GK.props.roundRect(g, -4, -7, 8, 15, 3); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke();
    } else if (it.id === 'scatola') {
      g.fillStyle = '#1a1410'; GK.props.roundRect(g, -11, -8, 22, 16, 2); g.fill();
      g.strokeStyle = '#ff8a3a'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = (t * 3 % 1) < 0.5 ? '#ff3a2a' : '#401010'; g.fillRect(-7, -4, 3, 3);
    } else if (it.id === 'reliquia') {
      // un piccolo reliquiario d'oro con la croce
      g.fillStyle = '#6a4a10'; GK.props.roundRect(g, -9, -7, 18, 15, 2); g.fill();
      g.fillStyle = '#ffd86a'; GK.props.roundRect(g, -8, -8, 16, 13, 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-5, -6, 3, 8);
      g.strokeStyle = '#7a1010'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, -6); g.lineTo(1, 3); g.moveTo(-2, -3); g.lineTo(4, -3); g.stroke();
    } else if (it.id === 'giubbotto') {
      g.fillStyle = '#4a5a6a'; GK.props.roundRect(g, -9, -9, 18, 18, 4); g.fill();
      g.fillStyle = '#2a3440'; g.fillRect(-3, -9, 6, 18);
    } else {
      g.rotate(0.3);
      g.fillStyle = '#f1ead6'; g.fillRect(-7, -9, 14, 18);
      g.fillStyle = 'rgba(30,30,30,.6)'; for (var l = -6; l < 8; l += 3) g.fillRect(-5, l, 10, 1);
    }
    g.restore();
  }

  // ---------------------------------------------------- cancelli
  function drawGate(g, gt, t) {
    var x = gt.tx * TILE, y = gt.ty * TILE, w = gt.tw * TILE, h = gt.th * TILE;
    var col = (INFO['carta' + gt.livello] || {}).col || '#ff2f6d';
    var k = gt.open;
    g.save();
    // il vano
    g.fillStyle = '#0a0a0c'; g.fillRect(x, y, w, h);
    // le due ante che scorrono dentro il muro
    var lato = gt.vert ? h : w;
    var aperta = lato / 2 * k;
    for (var s = -1; s <= 1; s += 2) {
      g.save();
      if (gt.vert) {
        var yy = s < 0 ? y - aperta : y + h / 2 + aperta;
        g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.fillStyle = '#3a3a3e'; g.fillRect(x + 2, yy, w - 4, h / 2);
        drawStrisce(g, x + 2, yy, w - 4, h / 2);
      } else {
        var xx = s < 0 ? x - aperta : x + w / 2 + aperta;
        g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.fillStyle = '#3a3a3e'; g.fillRect(xx, y + 2, w / 2, h - 4);
        drawStrisce(g, xx, y + 2, w / 2, h - 4);
      }
      g.restore();
    }
    if (k < 0.5) {
      // il numero e la spia
      g.fillStyle = 'rgba(0,0,0,.7)'; g.beginPath(); g.arc(x + w / 2, y + h / 2, 11, 0, TAU); g.fill();
      g.strokeStyle = col; g.lineWidth = 2; g.stroke();
      g.fillStyle = col; g.font = 'bold 13px Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(gt.livello), x + w / 2, y + h / 2 + 1);
      g.textBaseline = 'alphabetic';
    }
    g.restore();
  }
  function drawStrisce(g, x, y, w, h) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = 'rgba(200,160,24,.55)';
    for (var i = -h; i < w + h; i += 12) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + 6, y); g.lineTo(x + i + 6 - h, y + h); g.lineTo(x + i - h, y + h); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.strokeRect(x, y, w, h);
    g.restore();
  }

  // -------------------------------------------------- ascensore
  function drawAscensore(g, x, y, attivo, t) {
    g.save();
    g.translate(x, y);
    g.fillStyle = '#1a1a1e'; g.fillRect(-26, -26, 52, 52);
    g.strokeStyle = attivo ? '#9aff5a' : '#5a2020'; g.lineWidth = 3; g.strokeRect(-26, -26, 52, 52);
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1;
    for (var i = -20; i <= 20; i += 8) { g.beginPath(); g.moveTo(-24, i); g.lineTo(24, i); g.stroke(); }
    var col = attivo ? 'rgba(154,255,90,' + (0.5 + 0.5 * Math.sin(t * 5)) + ')' : 'rgba(255,40,40,.6)';
    g.fillStyle = col;
    g.beginPath(); g.moveTo(0, -12); g.lineTo(10, 2); g.lineTo(-10, 2); g.fill();
    g.beginPath(); g.moveTo(0, 14); g.lineTo(10, 0 + 6); g.lineTo(-10, 6); g.fill();
    g.restore();
  }

  // ------------------------------------------- Sette nella cella
  function drawSette(g, n, t) {
    g.save();
    g.translate(n.x, n.y);
    GK.props.shadow(g, 3, 6, 30, 12, 0.5);
    g.rotate(-0.4);
    var A = GK.actors;
    A.limb(g, -2, -4, -14, -8, 4.8, '#3a3a2a', 'rgba(0,0,0,.5)');
    A.limb(g, -2, 4, -14, 6, 4.8, '#3a3a2a', 'rgba(0,0,0,.5)');
    A.limb(g, 2, 5, 12, 10, 4.4, '#4a4a3a', 'rgba(0,0,0,.5)');
    g.fillStyle = '#4a4a3a'; g.beginPath(); g.ellipse(0, 0, 9, 8, 0, 0, TAU); g.fill();
    g.fillStyle = '#b08a6a'; g.beginPath(); g.arc(8, 0, 5, 0, TAU); g.fill();
    g.fillStyle = '#e8e0d0'; g.fillRect(6, -2, 6, 2);
    g.fillStyle = 'rgba(120,10,20,.8)'; g.beginPath(); g.arc(-2, 2, 4, 0, TAU); g.fill();
    // respira
    g.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2);
    g.strokeStyle = '#9affc8'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 18 + Math.sin(t * 2) * 2, 0, TAU); g.stroke();
    g.restore();
  }

  // ------------------------------------------------------- radar
  var radarCache = { level: null, broken: -1, cv: null };
  function bakeRadar(level) {
    var c = radarCache.cv || document.createElement('canvas');
    c.width = level.W * 4; c.height = level.H * 4;
    var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    for (var y = 0; y < level.H; y++) for (var x = 0; x < level.W; x++) {
      var i = y * level.W + x;
      if (level.tiles[i] === 1) {
        g.fillStyle = level.hard[i] ? 'rgba(120,200,160,.55)' : 'rgba(120,200,160,.32)';
        g.fillRect(x * 4, y * 4, 4, 4);
      }
    }
    radarCache.cv = c; radarCache.level = level; radarCache.broken = level.wallBroken; radarCache.gates = level.gates.map(function (q) { return q.aperto; }).join();
  }
  function drawRadar(cv, world, camp, t) {
    var level = world.level;
    var g = cv.getContext('2d');
    var Wc = cv.width, Hc = cv.height;
    var gatesNow = level.gates.map(function (q) { return q.aperto; }).join();
    if (radarCache.level !== level || radarCache.broken !== level.wallBroken || radarCache.gates !== gatesNow) bakeRadar(level);
    g.clearRect(0, 0, Wc, Hc);
    g.fillStyle = 'rgba(4,18,12,.82)'; g.fillRect(0, 0, Wc, Hc);
    var p = world.player;
    // jamming durante l'allarme: il radar non serve a niente
    if (world.alert) {
      for (var n = 0; n < 900; n++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(120,255,170,.25)' : 'rgba(0,0,0,.4)'; g.fillRect(Math.random() * Wc, Math.random() * Hc, 2, 2); }
      g.fillStyle = (t * 2 % 1) < 0.6 ? '#ff2f6d' : '#7a1020';
      g.font = 'bold 22px Consolas, monospace'; g.textAlign = 'center';
      g.fillText('ALLERTA', Wc / 2, Hc / 2 - 4);
      g.font = '15px Consolas, monospace'; g.fillStyle = '#ffb0c0';
      g.fillText(camp.allarmeTesto || '', Wc / 2, Hc / 2 + 18);
      return;
    }
    var S = 0.28;              // px di radar per px di mondo
    var ox = Wc / 2 - p.x * S, oy = Hc / 2 - p.y * S;
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(radarCache.cv, ox, oy, level.W * TILE * S, level.H * TILE * S);
    // cancelli
    for (var gi = 0; gi < level.gates.length; gi++) {
      var gt = level.gates[gi];
      if (gt.aperto) continue;
      g.fillStyle = (INFO['carta' + gt.livello] || {}).col || '#ff2f6d';
      g.fillRect(ox + gt.tx * TILE * S, oy + gt.ty * TILE * S, gt.tw * TILE * S, gt.th * TILE * S);
    }
    // nemici e coni
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead || e.dying > 0) continue;
      var ex = ox + e.x * S, ey = oy + e.y * S;
      if (ex < -20 || ey < -20 || ex > Wc + 20 || ey > Hc + 20) continue;
      if (!e.custom) {
        g.fillStyle = e.state === 'chase' ? 'rgba(255,60,60,.3)' : 'rgba(120,255,170,.18)';
        g.beginPath(); g.moveTo(ex, ey); g.arc(ex, ey, Math.min(e.vision, 340) * S, e.aim - e.fov / 2, e.aim + e.fov / 2); g.closePath(); g.fill();
      }
      g.fillStyle = e.boss ? '#ff2f6d' : e.state === 'sleep' ? '#6a8a7a' : '#ff5a5a';
      g.fillRect(ex - 2.5, ey - 2.5, 5, 5);
    }
    // oggetti
    for (var k = 0; k < camp.items.length; k++) {
      var it = camp.items[k];
      if (it.preso) continue;
      g.fillStyle = (INFO[it.id] || INFO.nota).col;
      g.fillRect(ox + it.x * S - 2, oy + it.y * S - 2, 4, 4);
    }
    // ascensore
    if (camp.uscita) {
      g.strokeStyle = camp.uscitaAttiva ? '#9aff5a' : '#5a2020'; g.lineWidth = 2;
      g.strokeRect(ox + camp.uscita.x * S - 6, oy + camp.uscita.y * S - 6, 12, 12);
    }
    g.restore();
    // tu, al centro
    g.save(); g.translate(Wc / 2, Hc / 2); g.rotate(p.aim);
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, -5); g.lineTo(-3, 0); g.lineTo(-5, 5); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(120,255,170,.35)'; g.lineWidth = 2; g.strokeRect(1, 1, Wc - 2, Hc - 2);
    g.fillStyle = 'rgba(120,255,170,.06)'; g.fillRect(0, (t * 60) % Hc, Wc, 3);
  }

  GK.oggetti = { INFO: INFO, drawItem: drawItem, drawGate: drawGate, drawAscensore: drawAscensore, drawSette: drawSette, drawRadar: drawRadar };
}(window.GK));
