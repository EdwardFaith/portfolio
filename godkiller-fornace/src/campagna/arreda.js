// ============================================================
// arreda.js — le cose sacre e il loro posto.
// Statue di santi, confessionali, organi, leggii, acquasantiere,
// reliquiari, ossari, stendardi e crocifissi appesi. E chi le
// mette: ogni stanza riceve i suoi arredi lungo le pareti, MAI
// davanti a una porta, su una ronda, su un'arma o un oggetto,
// così le mappe si riempiono senza chiudere nessun passaggio.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, TAU = U.TAU, RR = GK.props.roundRect;

  // w, h, hp, solido (come gli arredi dei fronti)
  var SACRI = {
    statua: { w: 28, h: 28, hp: 12, solid: true },
    confessionale: { w: 58, h: 28, hp: 12, solid: true },
    organo: { w: 62, h: 24, hp: 14, solid: true },
    leggio: { w: 20, h: 18, hp: 3, solid: true },
    acquasantiera: { w: 22, h: 22, hp: 8, solid: true },
    reliquiario: { w: 28, h: 22, hp: 4, solid: true },
    ossario: { w: 34, h: 26, hp: 999, solid: false, indistruttibile: true },
    stendardo: { w: 24, h: 34, hp: 999, solid: false, indistruttibile: true },
    crocifisso: { w: 24, h: 36, hp: 999, solid: false, indistruttibile: true },
  };
  for (var k in SACRI) GK.arredi.TIPI[k] = SACRI[k];
  // gli oggetti larghi stanno su due piastrelle lungo il muro
  var LARGHI = { confessionale: 1, organo: 1 };

  function ombra(g, x, y, w, h, a) { GK.props.shadow(g, x, y, w, h, a); }
  function oro(pal) { return pal && pal.id === 'oltre' ? '#e8e8e8' : '#d8a830'; }
  function croce(g, x, y, s, col, lw) {
    g.strokeStyle = col; g.lineWidth = lw || 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y - s); g.lineTo(x, y + s); g.moveTo(x - s * 0.6, y - s * 0.35); g.lineTo(x + s * 0.6, y - s * 0.35); g.stroke();
  }
  function cocci(g, x, y, col, n) {
    var r = U.mulberry32(Math.floor(x * 7 + y * 13));
    g.fillStyle = col;
    for (var i = 0; i < n; i++) { var a = r() * TAU, d = r() * 14; g.fillRect(x + Math.cos(a) * d - 2, y + Math.sin(a) * d - 2, 2 + r() * 4, 2 + r() * 3); }
  }

  var disegnoPrima = GK.arredi.draw;
  GK.arredi.draw = function (g, pr, t, pal) {
    if (!SACRI[pr.type]) return disegnoPrima(g, pr, t, pal);
    var x = pr.x, y = pr.y, O = oro(pal);
    if (pr.shake > 0) { x += (Math.random() - 0.5) * pr.shake * 4; y += (Math.random() - 0.5) * pr.shake * 4; }
    var pietra = (pal && pal.stone) || '#8a8478', legno = (pal && pal.wood) || '#5a3a2a';
    g.save();
    if (pr.dead) {
      cocci(g, x, y, pr.type === 'confessionale' || pr.type === 'organo' || pr.type === 'leggio' ? legno : pietra, 14);
      g.restore(); return;
    }
    // gli arredi larghi messi contro un muro di lato sono girati
    var lw = pr.w, lh = pr.h;
    if (LARGHI[pr.type] && pr.h > pr.w) { g.translate(x, y); g.rotate(Math.PI / 2); g.translate(-x, -y); lw = pr.h; lh = pr.w; }
    switch (pr.type) {
      case 'statua': {
        // un santo visto dall'alto: piedistallo, manto, testa, aureola
        ombra(g, x + 6, y + 10, 40, 22, 0.55);
        g.fillStyle = U.shade(pietra, 0.55); RR(g, x - 14, y - 12, 28, 28, 3); g.fill();
        g.fillStyle = pietra; RR(g, x - 14, y - 14, 28, 26, 3); g.fill();
        var mg = g.createRadialGradient(x - 3, y - 4, 1, x, y, 13);
        mg.addColorStop(0, '#f2ead8'); mg.addColorStop(1, U.shade(pietra, 0.8));
        g.fillStyle = mg; g.beginPath(); g.ellipse(x, y + 1, 10, 9, 0, 0, TAU); g.fill();
        g.fillStyle = '#efe6d2'; g.beginPath(); g.arc(x, y - 5, 4.5, 0, TAU); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = U.rgba(O, 0.55 + 0.2 * Math.sin(t * 2 + x)); g.lineWidth = 2;
        g.beginPath(); g.arc(x, y - 5, 8, 0, TAU); g.stroke();
        g.restore();
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - 6, y + 3, 12, 1.5);
        break;
      }
      case 'confessionale': {
        ombra(g, x + 6, y + 12, 70, 30, 0.55);
        var hw = lw / 2, hh = lh / 2;
        g.fillStyle = U.shade(legno, 0.45); RR(g, x - hw, y - hh + 4, lw, lh, 3); g.fill();
        g.fillStyle = legno; RR(g, x - hw, y - hh, lw, lh - 3, 3); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x - hw / 3, y - hh + 2); g.lineTo(x - hw / 3, y + hh - 4); g.moveTo(x + hw / 3, y - hh + 2); g.lineTo(x + hw / 3, y + hh - 4); g.stroke();
        // la grata
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1;
        for (var gi = -4; gi <= 4; gi += 2.5) { g.beginPath(); g.moveTo(x + gi, y - 6); g.lineTo(x + gi, y + 4); g.stroke(); }
        g.fillStyle = 'rgba(120,10,30,0.55)'; g.fillRect(x - hw + 3, y - hh + 3, hw / 1.6, lh - 9); g.fillRect(x + hw - 3 - hw / 1.6, y - hh + 3, hw / 1.6, lh - 9);
        croce(g, x, y - hh + 1, 4, O, 1.5);
        break;
      }
      case 'organo': {
        ombra(g, x + 6, y + 10, 76, 26, 0.55);
        var ow = lw / 2;
        g.fillStyle = U.shade(legno, 0.4); RR(g, x - ow, y - 6, lw, 18, 2); g.fill();
        for (var c = 0; c < 11; c++) {
          var cx = x - ow + 4 + c * ((lw - 8) / 10), alt = 10 + Math.abs(5 - c) * -1.2 + 6;
          var pg = g.createLinearGradient(cx - 2, 0, cx + 2, 0);
          pg.addColorStop(0, '#6a5020'); pg.addColorStop(0.5, '#ffe6a0'); pg.addColorStop(1, '#6a5020');
          g.fillStyle = pg; RR(g, cx - 2, y - alt, 4, alt + 6, 2); g.fill();
        }
        g.fillStyle = '#efe6d2'; g.fillRect(x - ow + 6, y + 5, lw - 12, 4);
        g.fillStyle = '#111'; for (var kk = 0; kk < 10; kk++) g.fillRect(x - ow + 9 + kk * 5, y + 5, 2, 2.5);
        break;
      }
      case 'leggio': {
        ombra(g, x + 3, y + 6, 24, 14, 0.5);
        g.fillStyle = U.shade(legno, 0.6); g.fillRect(x - 2, y - 2, 4, 10);
        g.save(); g.translate(x, y - 3); g.rotate(-0.08);
        g.fillStyle = legno; RR(g, -10, -7, 20, 13, 2); g.fill();
        g.fillStyle = '#f2ead4'; g.fillRect(-8.5, -6, 8, 11); g.fillRect(0.5, -6, 8, 11);
        g.fillStyle = 'rgba(40,30,20,0.55)'; for (var l = -4; l < 4; l += 2) { g.fillRect(-7.5, l, 6, 0.8); g.fillRect(1.5, l, 6, 0.8); }
        g.fillStyle = '#a01020'; g.fillRect(-0.6, 3, 1.2, 7);
        g.restore();
        break;
      }
      case 'acquasantiera': {
        ombra(g, x + 4, y + 8, 30, 18, 0.5);
        g.fillStyle = U.shade(pietra, 0.55); g.beginPath(); g.arc(x, y + 2, 11, 0, TAU); g.fill();
        g.fillStyle = pietra; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fill();
        var ag = g.createRadialGradient(x - 2, y - 2, 0, x, y, 8);
        ag.addColorStop(0, 'rgba(200,235,255,0.95)'); ag.addColorStop(1, 'rgba(60,110,150,0.9)');
        g.fillStyle = ag; g.beginPath(); g.arc(x, y, 7.5, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(255,255,255,' + (0.25 + 0.2 * Math.sin(t * 3 + x)) + ')'; g.lineWidth = 1;
        g.beginPath(); g.arc(x, y, 3 + (t * 4 % 4), 0, TAU); g.stroke();
        croce(g, x, y + 13, 3, U.rgba(O, 0.8), 1.2);
        break;
      }
      case 'reliquiario': {
        ombra(g, x + 4, y + 8, 36, 18, 0.5);
        g.fillStyle = U.shade(O, 0.5); RR(g, x - 14, y - 9, 28, 20, 2); g.fill();
        g.fillStyle = 'rgba(160,200,220,0.25)'; RR(g, x - 12, y - 10, 24, 17, 2); g.fill();
        g.strokeStyle = O; g.lineWidth = 1.5; RR(g, x - 12, y - 10, 24, 17, 2); g.stroke();
        // il teschio del santo
        g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(x, y - 3, 5, 0, TAU); g.fill(); g.fillRect(x - 3, y, 6, 4);
        g.fillStyle = '#1a1410'; g.beginPath(); g.arc(x - 2, y - 3, 1.3, 0, TAU); g.arc(x + 2, y - 3, 1.3, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 10, y - 9, 3, 13);
        break;
      }
      case 'ossario': {
        // una catasta di teschi contro il muro
        var r = U.mulberry32(Math.floor(x * 3 + y));
        for (var s = 0; s < 14; s++) {
          var sx = x + (r() - 0.5) * pr.w * 0.85, sy = y + (r() - 0.5) * pr.h * 0.7;
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(sx + 1.5, sy + 2, 4.4, 0, TAU); g.fill();
          g.fillStyle = r() < 0.5 ? '#e2d6ba' : '#cfc0a0'; g.beginPath(); g.arc(sx, sy, 4.2, 0, TAU); g.fill();
          g.fillStyle = '#2a2018'; g.beginPath(); g.arc(sx - 1.5, sy - 0.5, 1, 0, TAU); g.arc(sx + 1.5, sy - 0.5, 1, 0, TAU); g.fill();
        }
        break;
      }
      case 'stendardo': {
        // un drappo appeso, che si muove appena
        var sw = Math.sin(t * 1.6 + x * 0.1) * 1.5;
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 10 + 2, y - 16 + 3, 20, 32);
        g.fillStyle = '#3a2a1a'; g.fillRect(x - 13, y - 17, 26, 3);
        var dg = g.createLinearGradient(x - 10, 0, x + 10, 0);
        dg.addColorStop(0, '#5a0a14'); dg.addColorStop(0.5, '#a8182a'); dg.addColorStop(1, '#5a0a14');
        g.fillStyle = dg;
        g.beginPath(); g.moveTo(x - 10, y - 14); g.lineTo(x + 10, y - 14); g.lineTo(x + 10 + sw, y + 12); g.lineTo(x + sw, y + 17); g.lineTo(x - 10 + sw, y + 12); g.closePath(); g.fill();
        g.strokeStyle = U.rgba(O, 0.8); g.lineWidth = 1; g.stroke();
        if (pal && (pal.id === 'cori' || pal.id === 'oltre' || pal.id === 'flotta')) GK.occhio.disegna(g, x + sw * 0.5, y - 1, 5, { apertura: 0.7, t: t, raggi: 0, anello: false });
        else croce(g, x + sw * 0.5, y - 1, 6, O, 2);
        break;
      }
      case 'crocifisso': {
        // la croce grande appesa al muro
        g.fillStyle = 'rgba(0,0,0,0.4)';
        g.fillRect(x - 2 + 3, y - 16 + 3, 5, 34); g.fillRect(x - 11 + 3, y - 8 + 3, 22, 5);
        g.fillStyle = legno; g.fillRect(x - 2.5, y - 17, 5, 34); g.fillRect(x - 11, y - 9, 22, 5);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x - 2.5, y - 17, 1.5, 34);
        g.fillStyle = '#d8c8a8'; g.beginPath(); g.arc(x, y - 3, 2.2, 0, TAU); g.fill(); g.fillRect(x - 1.2, y - 1, 2.4, 9);
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = U.rgba(O, 0.35); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 4, 5, 0, TAU); g.stroke();
        g.restore();
        break;
      }
    }
    g.restore();
  };

  // ==========================================================
  // ARREDARE: riempie le stanze di una mappa (m.temi) lungo le pareti
  // ==========================================================
  var PER_TEMA = {
    chapel: [['statua', 3], ['crocifisso', 3], ['stendardo', 2], ['confessionale', 2], ['leggio', 2], ['acquasantiera', 2], ['organo', 1], ['reliquiario', 1], ['candelabra', 1]],
    cell: [['ossario', 3], ['crocifisso', 2], ['cot', 2], ['stendardo', 1], ['reliquiario', 1]],
    storage: [['crate', 4], ['barrel', 2], ['reliquiario', 2], ['statua', 1], ['stendardo', 1], ['crocifisso', 1]],
    armory: [['rack', 3], ['crate', 2], ['stendardo', 2], ['crocifisso', 1], ['barrel', 1]],
    office: [['locker', 2], ['leggio', 2], ['statua', 1], ['crocifisso', 2], ['stendardo', 1], ['monitor', 1]],
    kitchen: [['table', 2], ['hook', 2], ['acquasantiera', 1], ['crocifisso', 1], ['brazier', 1], ['barrel', 1]],
    garden: [['plant', 4], ['statua', 2], ['acquasantiera', 2], ['crocifisso', 1]],
  };
  var APPESI = { stendardo: 1, crocifisso: 1 };   // appesi al muro: non ingombrano
  // le misure degli arredi di base (come in livello.js)
  var BASE = { crate: [28, 28], barrel: [26, 26], desk: [54, 26], table: [44, 24], locker: [22, 34], monitor: [22, 16], plant: [24, 24],
    rack: [42, 20], cot: [40, 22], hook: [44, 24], brazier: [20, 20], candelabra: [16, 16] };

  function pesca(r, lista) {
    var tot = 0; for (var i = 0; i < lista.length; i++) tot += lista[i][1];
    var v = r() * tot;
    for (var j = 0; j < lista.length; j++) { v -= lista[j][1]; if (v <= 0) return lista[j][0]; }
    return lista[0][0];
  }

  function arreda(m, seme, quanti) {
    var W = m.W, H = m.H, r = U.mulberry32(U.hashSeed('arreda-' + seme));
    var dens = quanti == null ? 1 : quanti;
    function ch(x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 'X' : m.g[y][x]; }
    function pieno(c) { return c === 'X' || c === '#'; }
    // dove NON si mette niente di solido
    var no = new Uint8Array(W * H), niente = new Uint8Array(W * H);
    function segna(arr, x, y, rad) {
      x = Math.round(x); y = Math.round(y);
      for (var yy = y - rad; yy <= y + rad; yy++) for (var xx = x - rad; xx <= x + rad; xx++) {
        if (xx >= 0 && yy >= 0 && xx < W && yy < H) arr[yy * W + xx] = 1;
      }
    }
    function segmento(arr, a, b, rad) {
      var n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) + 1;
      for (var i = 0; i <= n; i++) segna(arr, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, rad);
    }
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var c = ch(x, y);
      if (c !== '.') { no[y * W + x] = 1; niente[y * W + x] = 1; }
      // porte, vetri, cancelli: largo attorno, per nessuno
      if (c === 'D' || c === 'g' || (c >= '1' && c <= '9')) { segna(no, x, y, 2); segna(niente, x, y, 1); }
    }
    // i varchi fra stanza e corridoio: due piastrelle libere attorno
    (m.temi || []).forEach(function (t) {
      for (var yy = t.y - 1; yy <= t.y + t.h; yy++) for (var xx = t.x - 1; xx <= t.x + t.w; xx++) {
        var dentro = xx >= t.x && xx < t.x + t.w && yy >= t.y && yy < t.y + t.h;
        if (dentro || pieno(ch(xx, yy))) continue;
        segna(no, xx, yy, 2);
      }
    });
    m.nemici.forEach(function (n) {
      segna(no, n.x, n.y, 1);
      var pts = (n.patrol || []).concat(n.via || []);
      if (pts.length) segmento(no, [n.x, n.y], pts[0], 1);
      for (var i = 0; i < pts.length; i++) { segna(no, pts[i][0], pts[i][1], 1); if (i) segmento(no, pts[i - 1], pts[i], 1); }
      if (n.patrol && n.patrol.length > 1) segmento(no, n.patrol[n.patrol.length - 1], n.patrol[0], 1);
      if (n.arena) for (var ay = n.arena[1]; ay < n.arena[1] + n.arena[3]; ay++) for (var ax = n.arena[0]; ax < n.arena[0] + n.arena[2]; ax++) if (ax >= 0 && ay >= 0 && ax < W && ay < H) no[ay * W + ax] = 1;
    });
    m.oggetti.concat(m.armi, m.npc || [], m.speciali || []).forEach(function (o) { segna(no, o.x, o.y, 1); segna(niente, o.x, o.y, 0); });
    (m.trigger || []).forEach(function (t) { segna(no, t.x, t.y, 1); });
    (m.rinforzi || []).forEach(function (q) { segna(no, q[0], q[1], 1); });
    m.arredi.forEach(function (a) { segna(no, a.x, a.y, 2); segna(niente, a.x, a.y, 1); });
    segna(no, m.spawn.x, m.spawn.y, 2); segna(niente, m.spawn.x, m.spawn.y, 1);
    if (m.estrazione) { segna(no, m.estrazione.x, m.estrazione.y, 3); segna(niente, m.estrazione.x, m.estrazione.y, 2); }
    (m.vuoti || []).forEach(function (q) { for (var yy = q[1] - 1; yy <= q[1] + q[3]; yy++) for (var xx = q[0] - 1; xx <= q[0] + q[2]; xx++) segna(no, xx, yy, 0), segna(niente, xx, yy, 0); });

    var messi = [];
    (m.temi || []).forEach(function (t) {
      var lista = PER_TEMA[t.tema] || PER_TEMA.storage;
      // le piastrelle lungo le pareti della stanza, col lato del muro
      var posti = [];
      for (var yy = t.y; yy < t.y + t.h; yy++) for (var xx = t.x; xx < t.x + t.w; xx++) {
        if (ch(xx, yy) !== '.') continue;
        var lati = [];
        if (pieno(ch(xx, yy - 1))) lati.push([0, -1]);
        if (pieno(ch(xx, yy + 1))) lati.push([0, 1]);
        if (pieno(ch(xx - 1, yy))) lati.push([-1, 0]);
        if (pieno(ch(xx + 1, yy))) lati.push([1, 0]);
        if (lati.length) posti.push({ x: xx, y: yy, lato: lati[Math.floor(r() * lati.length)] });
      }
      for (var s = posti.length - 1; s > 0; s--) { var j = Math.floor(r() * (s + 1)); var tmp = posti[s]; posti[s] = posti[j]; posti[j] = tmp; }
      var quantiQui = Math.max(1, Math.round(posti.length / 5 * dens));
      var fatti = 0;
      for (var pi = 0; pi < posti.length && fatti < quantiQui; pi++) {
        var p = posti[pi], tipo = pesca(r, lista);
        var dim = SACRI[tipo] ? [SACRI[tipo].w, SACRI[tipo].h] : (BASE[tipo] || [26, 26]);
        var appeso = !!APPESI[tipo], largo = dim[0] > 36;
        var i0 = p.y * W + p.x;
        if (appeso ? niente[i0] : no[i0]) continue;
        // lontano dagli altri arredi messi ora
        var vicino = false;
        for (var q = 0; q < messi.length; q++) if (Math.abs(messi[q].x - p.x) < 2 && Math.abs(messi[q].y - p.y) < 2) { vicino = true; break; }
        if (vicino) continue;
        var px = p.x, py = p.y, extra = {};
        if (largo) {
          // la seconda piastrella, lungo il muro
          var ax2 = p.lato[0] === 0 ? 1 : 0, ay2 = p.lato[0] === 0 ? 0 : 1;
          var x2 = p.x + ax2, y2 = p.y + ay2;
          if (ch(x2, y2) !== '.' || no[y2 * W + x2] || !pieno(ch(x2 + p.lato[0], y2 + p.lato[1]))) continue;
          px += ax2 / 2; py += ay2 / 2;
          if (ay2) { extra.w = dim[1]; extra.h = dim[0]; }   // girato
        }
        // appoggiato al muro
        px += p.lato[0] * (appeso ? 0.38 : 0.12); py += p.lato[1] * (appeso ? 0.38 : 0.12);
        m.arredi.push(Object.assign({ x: px, y: py, tipo: tipo }, extra));
        messi.push({ x: p.x, y: p.y });
        segna(no, p.x, p.y, 1); segna(niente, p.x, p.y, 0);
        fatti++;
      }
    });
    return messi.length;
  }

  GK.arreda = { arreda: arreda, SACRI: SACRI };
}(window.GK));
