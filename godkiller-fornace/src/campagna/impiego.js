// ============================================================
// impiego.js — il CONTRATTO D'IMPIEGO.
// Fuori dalla trama: lavoro a giornata per la Edward Industries.
// Una missione casuale, ogni volta un luogo nuovo (stanze,
// corridoi, porte, arredi, nemici del fronte dove sei arrivato),
// un compito semplice e una paga bassa. Serve a fare soldi per
// l'armeria. Si chiude, se ne prende un altro.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, ST = GK.storia, FX = GK.fx;
  var Mappa = GK.mappe.Mappa;

  // ---------------------------------------------------- cosa c'è in ogni fronte
  var FRONTE = {
    1: { nemici: [['guardia', 5], ['marine', 2], ['priest', 1], ['robot', 1]], bersaglio: 'inquisitor', rinf: ['guardia', 'marine'],
      temi: ['storage', 'storage', 'armory', 'cell', 'office', 'kitchen', 'chapel'], armi: ['pala', 'knife', 'baton', 'silenced', 'pistol'] },
    2: { nemici: [['cultist', 4], ['flagellante', 2], ['margherita', 2], ['priest', 1]], bersaglio: 'inquisitor', rinf: ['cultist', 'flagellante'],
      temi: ['chapel', 'cell', 'cell', 'kitchen', 'storage', 'chapel'], armi: ['axe', 'mace', 'shotgun', 'revolver', 'knife'] },
    3: { nemici: [['crociato', 4], ['drone', 2], ['robot', 1], ['turibolo', 1]], bersaglio: 'crociato', rinf: ['crociato', 'drone'],
      temi: ['armory', 'office', 'storage', 'armory', 'chapel', 'cell'], armi: ['rifle', 'smg', 'katana', 'sledge', 'revolver'] },
    4: { nemici: [['cherubino', 4], ['occhietto', 1], ['salmo', 1]], bersaglio: 'ofanim', rinf: ['cherubino'],
      temi: ['chapel', 'chapel', 'garden', 'office', 'cell'], armi: ['minigun', 'crossbow', 'katana', 'shotgun'] },
    5: { nemici: [['occhietto', 2], ['eco', 2], ['cherubino', 1]], bersaglio: 'forma', rinf: [],
      temi: ['chapel', 'chapel', 'garden', 'cell'], armi: ['minigun', 'crossbow', 'sledge', 'katana'] },
  };
  var PAGA = [0, 900, 1500, 2300, 3200, 4200];

  var TITOLI = {
    ASSASSINIO: ['IL PRIORE', 'IL DIACONO', "L'ESATTORE", 'IL CANONICO', "L'ARCIPRETE", 'IL SAGRESTANO', 'IL PENITENZIERE', 'IL VICARIO'],
    PULIZIA: ['PULIZIA', 'BONIFICA', 'SGOMBERO', 'QUARANTENA'],
    RECUPERO: ['LA RELIQUIA', 'IL DENTE DEL SANTO', 'IL CHIODO', 'LA MANO DI CERA', 'IL SUDARIO'],
  };
  var LUOGHI = ['DELLA PIEVE', 'DEL CHIOSTRO', 'DEL DEPOSITO', 'DEL SEMINARIO', 'DELLA CRIPTA', 'DEL LAZZARETTO', "DELL'ABBAZIA", 'DEL CONVENTO', 'DELLA SAGRESTIA', 'DEL BATTISTERO'];
  var COGNOMI = ['Aldrovandi', 'Malaspina', 'Cervelli', 'Bonatti', 'Ferretti', 'Corvino', 'Serpieri', 'Grimani', 'Lamberti', 'Zaccaria', 'Orsini', 'Tabanelli'];
  var NOTE = [
    'turno di notte: nessuno entra in cappella dopo le campane.',
    'hanno pagato due volte la stessa reliquia. nessuno ha fatto domande.',
    'il priore dorme con la porta aperta. dice che Dio lo guarda.',
    'scorte per tre settimane. poi si vedrà.',
    'non toccare le statue. non è superstizione: sono allarmate.',
    "la Edward paga a giornata. la Chiesa paga all'anno. chi conviene?",
  ];

  function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function pick(r, l) { return l[Math.floor(r() * l.length)]; }
  function pesca(r, l) {
    var t = 0; l.forEach(function (q) { t += q[1]; });
    var v = r() * t;
    for (var i = 0; i < l.length; i++) { v -= l[i][1]; if (v <= 0) return l[i][0]; }
    return l[0][0];
  }

  // ==========================================================
  // il contratto: chi, cosa, quanto
  // ==========================================================
  function contratto(seme, fronte) {
    var r = U.mulberry32(U.hashSeed('imp-k-' + seme));
    var tipo = pick(r, ['ASSASSINIO', 'ASSASSINIO', 'PULIZIA', 'RECUPERO']);
    var luogo = pick(r, LUOGHI);
    var titolo, bersaglio, brief;
    if (tipo === 'ASSASSINIO') {
      var chi = pick(r, TITOLI.ASSASSINIO), cg = pick(r, COGNOMI);
      titolo = chi + ' ' + luogo;
      bersaglio = chi + ' ' + cg.toUpperCase();
      brief = [chi.charAt(0) + chi.slice(1).toLowerCase() + ' ' + cg + ' non paga più la Edward.', 'Sta in cappella, sotto la sua croce.', 'Toglilo di mezzo. Poi la navetta.'];
    } else if (tipo === 'PULIZIA') {
      titolo = pick(r, TITOLI.PULIZIA) + ' ' + luogo;
      bersaglio = 'TUTTI';
      brief = ['Un posto che serve vuoto.', 'Nessuno deve restare in piedi.', 'Le telecamere non contano.'];
    } else {
      titolo = pick(r, TITOLI.RECUPERO) + ' ' + luogo;
      bersaglio = 'IL RELIQUIARIO';
      brief = ['Un cliente vuole una reliquia.', 'È nella cappella più lontana.', 'Prendila e torna alla navetta.'];
    }
    var paga = Math.round(PAGA[fronte] * (tipo === 'PULIZIA' ? 1.2 : 1) * (0.9 + r() * 0.25) / 50) * 50;
    return {
      id: 'imp', impiego: true, seme: seme, fronte: fronte, tipo: tipo, titolo: titolo,
      bersaglio: bersaglio, paga: paga, opz: true, brief: brief,
    };
  }

  // ==========================================================
  // la mappa: dodici celle, una stanza per cella, corridoi fra vicine
  // ==========================================================
  function mappa(K) {
    var r = U.mulberry32(U.hashSeed('imp-m-' + K.seme));
    var F = FRONTE[K.fronte] || FRONTE[1];
    var m = new Mappa({ id: 'imp', palette: ST.FRONTI[K.fronte].palette, musica: r() < 0.6 ? 'stealth' : 'combat', rinfTipi: F.rinf.slice() });
    var COLS = 4, ROWS = 3, CW = 13, CH = 11;
    var celle = [];
    for (var j = 0; j < ROWS; j++) for (var i = 0; i < COLS; i++) {
      var piccola = r() < 0.18;
      var w = piccola ? ri(r, 4, 5) : ri(r, 7, 10), h = piccola ? ri(r, 4, 5) : ri(r, 5, 8);
      var x = 1 + i * CW + 1 + ri(r, 0, CW - 2 - w), y = 1 + j * CH + 1 + ri(r, 0, CH - 2 - h);
      celle.push({ i: i, j: j, x: x, y: y, w: w, h: h, k: j * COLS + i, piccola: piccola });
    }
    // da dove si parte (un angolo) e dove sta il lavoro (il più lontano)
    var angoli = [0, COLS - 1, (ROWS - 1) * COLS, ROWS * COLS - 1];
    var partenza = celle[pick(r, angoli)];
    var meta = celle.slice().sort(function (a, b) {
      return (Math.abs(b.i - partenza.i) + Math.abs(b.j - partenza.j)) - (Math.abs(a.i - partenza.i) + Math.abs(a.j - partenza.j));
    })[0];
    [partenza, meta].forEach(function (c) {
      c.piccola = false;
      c.w = Math.max(c.w, 9); c.h = Math.max(c.h, 7);
      c.x = Math.min(c.x, 1 + c.i * CW + CW - 1 - c.w); c.y = Math.min(c.y, 1 + c.j * CH + CH - 1 - c.h);
      c.x = Math.max(c.x, 1 + c.i * CW + 1); c.y = Math.max(c.y, 1 + c.j * CH + 1);
    });
    // i temi
    celle.forEach(function (c) {
      c.tema = c === meta ? 'chapel' : c === partenza ? 'storage' : (c.piccola ? 'storage' : pick(r, F.temi));
      m.vuoto(c.x, c.y, c.w, c.h, c.tema);
    });

    // un albero che tocca tutte le celle, più qualche anello
    var visti = {}, archi = [];
    function vicini(c) {
      var v = [];
      if (c.i > 0) v.push(celle[c.k - 1]); if (c.i < COLS - 1) v.push(celle[c.k + 1]);
      if (c.j > 0) v.push(celle[c.k - COLS]); if (c.j < ROWS - 1) v.push(celle[c.k + COLS]);
      return v;
    }
    (function giro(c) {
      visti[c.k] = 1;
      var v = vicini(c);
      for (var s = v.length - 1; s > 0; s--) { var q = Math.floor(r() * (s + 1)); var t = v[s]; v[s] = v[q]; v[q] = t; }
      v.forEach(function (n) { if (!visti[n.k]) { archi.push([c, n]); giro(n); } });
    })(partenza);
    var anelli = ri(r, 2, 4);
    for (var a = 0; a < 20 && anelli > 0; a++) {
      var c1 = pick(r, celle), n1 = pick(r, vicini(c1));
      if (archi.some(function (e) { return (e[0] === c1 && e[1] === n1) || (e[0] === n1 && e[1] === c1); })) continue;
      archi.push([c1, n1]); anelli--;
    }
    var porte = [];
    archi.forEach(function (e) { corridoio(m, r, e[0], e[1], porte); });
    // le porte, solo dove stanno bene (muro di qua e di là)
    porte.forEach(function (d) {
      var ok = true;
      for (var k = 0; k < 2; k++) {
        var x = d.vert ? d.x : d.x + k, y = d.vert ? d.y + k : d.y;
        if (m.g[y][x] !== '.') ok = false;
        var l1 = d.vert ? m.g[y][x - 1] : m.g[y - 1][x], l2 = d.vert ? m.g[y][x + 1] : m.g[y + 1][x];
        if (l1 !== '.' || l2 !== '.') ok = false;      // il corridoio continua da tutte e due le parti
        var s1 = d.vert ? m.g[y - (k ? -1 : 1)][x] : m.g[y][x - (k ? -1 : 1)];
        if (s1 !== 'X') ok = false;                     // e ai lati c'è il muro
      }
      if (ok) m.porta(d.x, d.y, 2, d.vert);
    });
    // qualche parete interna sottile che si sfonda
    celle.forEach(function (c) {
      if (c.piccola || c === meta || c === partenza || c.w < 9 || r() > 0.35) return;
      var mx = c.x + ri(r, 3, c.w - 4);
      for (var y = c.y + 1; y < c.y + c.h - 1; y++) if (y !== c.y + Math.floor(c.h / 2) && y !== c.y + Math.floor(c.h / 2) - 1) m.g[y][mx] = '#';
    });

    // si parte qui, si riparte da qui
    var sx = partenza.x + Math.floor(partenza.w / 2), sy = partenza.y + Math.floor(partenza.h / 2);
    m.navetta(sx, sy);
    m.spawn = { x: sx + (sx + 2 < partenza.x + partenza.w ? 2 : -2), y: sy };
    m.o(partenza.x + 1, partenza.y + 1, 'razione');

    // il lavoro
    // l'altare contro il muro in alto della cappella; il bersaglio passeggia davanti
    // (contro il muro in alto o in basso: dove dietro e ai lati non entra nessun corridoio)
    var mx2 = -1, sopra = true;
    for (var tent = 0; tent < 24 && mx2 < 0; tent++) {
      var cx2 = meta.x + 2 + Math.floor(r() * Math.max(1, meta.w - 4)), su = tent % 2 === 0;
      var fuori = su ? meta.y - 1 : meta.y + meta.h, ok2 = true;
      for (var dx2 = -3; dx2 <= 3; dx2++) if (m.g[fuori][cx2 + dx2] !== 'X') ok2 = false;
      if (ok2) { mx2 = cx2; sopra = su; }
    }
    if (mx2 < 0) { mx2 = meta.x + Math.floor(meta.w / 2); sopra = true; }
    var altY = sopra ? meta.y : meta.y + meta.h - 1;
    var my2 = sopra ? meta.y + 2 + Math.floor(r() * 2) : meta.y + meta.h - 3 - Math.floor(r() * 2);
    m.p(mx2, altY + (sopra ? 0.4 : -0.4), 'altar');
    function libero(x, y) {
      if (!m.g[y] || m.g[y][x] !== '.') return false;
      if (Math.abs(y - altY) <= 1 && Math.abs(x - mx2) <= 2) return false;   // l'altare
      if (Math.abs(x - sx) <= 2 && Math.abs(y - sy) <= 2) return false;                                    // la navetta
      return true;
    }
    if (K.tipo === 'ASSASSINIO') {
      m.n(mx2, my2, F.bersaglio, { tag: 'bersaglio', patrol: [[meta.x + 1, my2], [meta.x + meta.w - 2, my2]] });
    } else if (K.tipo === 'RECUPERO') {
      m.o(mx2, sopra ? altY + 2 : altY - 2, 'reliquia');
    }
    // le guardie
    var tot = ri(r, 8, 11) + (K.tipo === 'PULIZIA' ? 0 : 1);
    var camere = 0;
    for (var g = 0; g < tot; g++) {
      var c = pick(r, celle);
      if (c === partenza) continue;
      var ex = c.x + ri(r, 1, Math.max(1, c.w - 2)), ey = c.y + ri(r, 1, Math.max(1, c.h - 2));
      if (!libero(ex, ey)) continue;
      var tipo = pesca(r, F.nemici), opz = {};
      if (r() < 0.6 && !c.piccola && !(c === meta && Math.abs(ey - altY) <= 1)) opz.patrol = [[c.x + 1, ey], [c.x + c.w - 2, ey]];
      else if (r() < 0.3) opz.sleep = true;
      m.n(ex, ey, tipo, opz);
    }
    if (K.fronte <= 3) {
      celle.forEach(function (c) {
        if (camere >= 2 || c === partenza || c.piccola || r() > 0.25) return;
        camere++;
        m.n(c.x, c.y, 'camera', { angle: Math.PI / 4 });
      });
    }
    // armi per terra, razioni, un foglio
    for (var w2 = 0; w2 < ri(r, 2, 3); w2++) {
      var cw = pick(r, celle), wx = cw.x + ri(r, 0, cw.w - 1), wy = cw.y + ri(r, 0, cw.h - 1);
      if (libero(wx, wy)) m.a(wx, wy, pick(r, F.armi));
    }
    var cr = pick(r, celle);
    if (libero(cr.x + cr.w - 1, cr.y + cr.h - 1)) m.o(cr.x + cr.w - 1, cr.y + cr.h - 1, 'razione');
    var cn = pick(r, celle);
    if (libero(cn.x, cn.y + cn.h - 1)) m.o(cn.x, cn.y + cn.h - 1, 'nota', { testo: pick(r, NOTE) });
    // i rinforzi arrivano dalle stanze più lontane
    m.rinforzi = celle.filter(function (c) { return c !== partenza; }).sort(function (a, b) {
      return (Math.abs(b.i - partenza.i) + Math.abs(b.j - partenza.j)) - (Math.abs(a.i - partenza.i) + Math.abs(a.j - partenza.j));
    }).slice(0, 3).map(function (c) { return [c.x + Math.floor(c.w / 2), c.y + Math.floor(c.h / 2)]; });
    // e infine gli arredi, lungo i muri
    GK.arreda.arreda(m, 'imp-' + K.seme, 1.2);
    return m;
  }

  // un corridoio largo due fra due celle vicine (dritto se si può, se no a L)
  function corridoio(m, r, a, b, porte) {
    if (a.k > b.k) { var t = a; a = b; b = t; }
    var oriz = a.j === b.j;
    if (oriz) {
      var lo = Math.max(a.y, b.y), hi = Math.min(a.y + a.h, b.y + b.h) - 2;
      if (hi >= lo) {
        var cy = ri(r, lo, hi);
        m.rect(a.x + a.w, cy, b.x - (a.x + a.w), 2, '.');
        if (r() < 0.65) porte.push({ x: a.x + a.w + (r() < 0.5 ? 0 : b.x - (a.x + a.w) - 1), y: cy, vert: true });
        return;
      }
      var ay = a.y + Math.floor(a.h / 2) - 1, bx = b.x + Math.floor(b.w / 2) - 1;
      m.rect(a.x + a.w, ay, bx + 2 - (a.x + a.w), 2, '.');
      if (ay < b.y) m.rect(bx, ay, 2, b.y - ay, '.'); else m.rect(bx, b.y + b.h, 2, ay + 2 - (b.y + b.h), '.');
    } else {
      var lo2 = Math.max(a.x, b.x), hi2 = Math.min(a.x + a.w, b.x + b.w) - 2;
      if (hi2 >= lo2) {
        var cx = ri(r, lo2, hi2);
        m.rect(cx, a.y + a.h, 2, b.y - (a.y + a.h), '.');
        if (r() < 0.65) porte.push({ x: cx, y: a.y + a.h + (r() < 0.5 ? 0 : b.y - (a.y + a.h) - 1), vert: false });
        return;
      }
      var ax = a.x + Math.floor(a.w / 2) - 1, by = b.y + Math.floor(b.h / 2) - 1;
      m.rect(ax, a.y + a.h, 2, by + 2 - (a.y + a.h), '.');
      if (ax < b.x) m.rect(ax, by, b.x - ax, 2, '.'); else m.rect(b.x + b.w, by, ax + 2 - (b.x + b.w), 2, '.');
    }
  }

  // ==========================================================
  // il copione: semplice, come il lavoro
  // ==========================================================
  function vivi(x) { return x.w.enemies.filter(function (e) { return !e.dead && !(e.dying > 0) && !e.camera && !e.nocount; }); }
  var MISSIONE = {
    init: function (x) {
      x.f.tipo = x.K.tipo;
      if (x.f.tipo === 'ASSASSINIO') x.f.v = x.tag('bersaglio')[0];
      x.dopo(3.2, function () { x.toast("CONTRATTO D'IMPIEGO · " + x.K.paga + ' CR', 2.6); });
    },
    uccisione: function (x, e) {
      if (x.f.fatto) return;
      if (x.f.tipo === 'ASSASSINIO' && e === x.f.v) { x.f.fatto = true; x.banner('BERSAGLIO ELIMINATO', 'torna alla navetta', 2.4); x.vinci(); }
      else if (x.f.tipo === 'PULIZIA' && !vivi(x).length) { x.f.fatto = true; x.banner('PULITO', 'torna alla navetta', 2.4); x.vinci(); }
    },
    preso: function (x, it) {
      if (it.id === 'reliquia' && !x.f.fatto) { x.f.fatto = true; x.banner('RELIQUIA PRESA', 'torna alla navetta', 2.4); x.vinci(); }
    },
    obiettivo: function (x) {
      if (x.f.fatto) return 'torna alla navetta';
      if (x.f.tipo === 'ASSASSINIO') return 'elimina ' + x.K.bersaglio.toLowerCase() + ' · in cappella';
      if (x.f.tipo === 'PULIZIA') return 'nessuno in piedi · ne restano ' + vivi(x).length;
      return 'prendi la reliquia · in cappella';
    },
  };

  // ==========================================================
  // il contratto di adesso: si registra come gli altri ('imp')
  // ==========================================================
  function registra(K) {
    ST.CONTRATTI.imp = K;
    GK.mappe.MAPPE.imp = function () { return mappa(K); };
    GK.missioni.imp = MISSIONE;
    return K;
  }
  // quello offerto adesso (resta lo stesso finché non lo fai o non ne chiedi un altro)
  function attuale(c) {
    var f = ST.fronteAttuale(c.fatti);
    if (!c.impiego || c.impiego.fronte !== f) c.impiego = { seme: String(Date.now() % 1e9) + Math.floor(Math.random() * 1000), fronte: f };
    return registra(contratto(c.impiego.seme, c.impiego.fronte));
  }
  function altro(c) { c.impiego = null; return attuale(c); }

  GK.impiego = { attuale: attuale, altro: altro, contratto: contratto, mappa: mappa, registra: registra, MISSIONE: MISSIONE };
}(window.GK));
