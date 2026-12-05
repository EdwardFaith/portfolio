// ============================================================
// mappe.js — i cinque settori della Edward Industries.
// Disegnati a mano, uno per uno: niente generatore. Ogni
// settore e una griglia 56 x 36 (piastrelle da 32 px) costruita
// con poche parole:
//   vuoto  = stanza (pavimento)      muro = parete che si rompe
//   duro   = cemento armato          porta / vetro / cancello
// Il cemento armato (X) circonda tutto quello che e chiuso da una
// carta: i cancelli non si aggirano a martellate.
// ============================================================

(function (GK) {
  'use strict';

  var W = 56, H = 36;

  function Mappa(def) {
    this.W = W; this.H = H;
    this.g = [];
    for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push('X'); this.g.push(r); }
    this.nemici = []; this.oggetti = []; this.armi = []; this.arredi = [];
    this.trigger = []; this.rinforzi = []; this.npc = []; this.speciali = [];
    this.spawn = { x: 2, y: 2 }; this.uscita = null; this.temi = [];
    for (var k in def) this[k] = def[k];
  }
  var M = Mappa.prototype;
  M.rect = function (x, y, w, h, ch) {
    for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++) {
      if (i > 0 && j > 0 && i < W - 1 && j < H - 1) this.g[j][i] = ch;
    }
    return this;
  };
  M.vuoto = function (x, y, w, h, tema) { this.rect(x, y, w, h, '.'); if (tema) this.temi.push({ x: x, y: y, w: w, h: h, tema: tema }); return this; };
  M.muro = function (x, y, w, h) { return this.rect(x, y, w, h, '#'); };
  M.c = function (x, y, ch) { this.g[y][x] = ch; return this; };
  // porta: n caselle in fila (o in colonna se vert)
  M.porta = function (x, y, n, vert) { for (var i = 0; i < (n || 2); i++) this.c(vert ? x : x + i, vert ? y + i : y, 'D'); return this; };
  M.vetro = function (x, y, n, vert) { for (var i = 0; i < n; i++) this.c(vert ? x : x + i, vert ? y + i : y, 'g'); return this; };
  M.cancello = function (x, y, w, h, liv) { return this.rect(x, y, w, h, String(liv)); };
  M.n = function (x, y, tipo, o) { var e = { x: x, y: y, tipo: tipo }; for (var k in (o || {})) e[k] = o[k]; this.nemici.push(e); return this; };
  M.o = function (x, y, id, o) { var e = { x: x, y: y, id: id }; for (var k in (o || {})) e[k] = o[k]; this.oggetti.push(e); return this; };
  M.a = function (x, y, id) { this.armi.push({ x: x, y: y, id: id }); return this; };
  M.p = function (x, y, tipo, o) { var e = { x: x, y: y, tipo: tipo }; for (var k in (o || {})) e[k] = o[k]; this.arredi.push(e); return this; };
  M.t = function (x, y, r, id) { this.trigger.push({ x: x, y: y, r: r, id: id }); return this; };
  M.ps = function (lista, tipo, o) { for (var i = 0; i < lista.length; i++) this.p(lista[i][0], lista[i][1], tipo, o); return this; };

  // ==========================================================
  //  SETTORE 1 — IL PIAZZALE
  // ==========================================================
  function settore1() {
    var m = new Mappa({
      id: 1, nome: 'IL PIAZZALE', sotto: 'contratto I · i preti in fuga',
      palette: 'bunker', musica: 'stealth',
    });
    m.vuoto(2, 28, 12, 5, 'storage');            // la fogna
    m.vuoto(2, 9, 25, 17, 'storage');            // il piazzale
    m.vuoto(2, 1, 12, 6, 'cell');                // le baracche
    m.vuoto(16, 1, 11, 6, 'office');             // l'ufficio del capoturno
    m.vuoto(16, 28, 11, 5, 'armory');            // la garitta
    m.vuoto(29, 1, 25, 22, 'storage');           // il deposito dei camion
    m.vuoto(29, 24, 25, 10, 'storage');          // il magazzino
    // passaggi
    m.vuoto(7, 26, 2, 1).porta(7, 27, 2);
    m.vuoto(7, 7, 2, 1).porta(7, 8, 2);
    m.vuoto(20, 7, 2, 1).porta(20, 8, 2);
    m.vuoto(20, 26, 2, 1).porta(20, 27, 2);
    m.vuoto(27, 24, 1, 2).porta(28, 24, 2, true);
    m.muro(14, 1, 2, 6);                          // baracche | ufficio: lamiera
    m.muro(14, 28, 2, 5);                         // fogna | garitta: mattoni marci
    m.cancello(27, 14, 2, 2, 1);                  // il cancello del deposito
    m.spawn = { x: 4, y: 30 };
    m.uscita = { x: 51, y: 3 };

    // piazzale: casse, barili, ronde, telecamere
    m.ps([[6, 12], [7, 12], [6, 13], [12, 18], [13, 18], [18, 11], [19, 11], [18, 12], [22, 20], [23, 20], [10, 22], [4, 18], [16, 15]], 'crate');
    m.ps([[13, 19], [24, 16], [9, 10]], 'barrel');
    m.n(10, 15, 'guardia', { patrol: [[4, 15], [20, 15]] });
    m.n(20, 22, 'guardia', { patrol: [[20, 22], [24, 11]] });
    m.n(4, 23, 'marine', { patrol: [[4, 23], [14, 23]] });
    m.n(25, 9, 'camera', { angle: 2.36 });
    m.n(2, 9, 'camera', { angle: 0.6 });
    m.t(7, 25, 80, 'piazzale');
    // fogna
    m.o(11, 31, 'razione');
    m.t(9, 30, 60, 'fanciullo1');
    m.speciali.push({ tipo: 'fanciullo', x: 12, y: 29, id: 'f1' });
    // baracche
    m.ps([[3, 2], [3, 5], [6, 2], [6, 5], [9, 2], [9, 5]], 'cot');
    m.n(12, 2, 'marine', { sleep: true, angle: 3.1 });
    m.n(12, 4, 'marine', { sleep: true, angle: 3.1 });
    m.n(4, 6, 'marine', { patrol: [[3, 6], [11, 6]] });
    m.a(11, 6, 'pala');
    m.o(2, 1, 'nota', { testo: 'turno di notte. il robot del deposito parla da solo. dice «capocantiere, capocantiere». nessuno gli ha dato quel nome. — R.' });
    // ufficio
    m.p(19, 3, 'desk').p(24, 3, 'desk').p(17, 1, 'locker').p(26, 1, 'locker').p(22, 1, 'monitor');
    m.o(25, 5, 'carta1');
    m.n(21, 5, 'guardia', { patrol: [[17, 5], [25, 5]], tag: 'capoturno' });
    // garitta
    m.p(18, 29, 'rack').p(24, 29, 'rack');
    m.a(21, 31, 'silenced');
    m.o(25, 31, 'razione');
    m.n(17, 31, 'guardia', { sleep: true, angle: 0 });
    m.n(26, 28, 'camera', { angle: 2.5 });
    // magazzino
    m.ps([[33, 26], [34, 26], [33, 27], [42, 30], [43, 30], [47, 26], [48, 26], [36, 32]], 'crate');
    m.ps([[37, 26], [38, 26], [52, 32]], 'barrel');
    m.n(40, 28, 'robot', { patrol: [[31, 28], [51, 28]] });
    m.n(45, 32, 'guardia', { patrol: [[45, 32], [31, 32]] });
    m.a(51, 25, 'smg');
    m.o(30, 33, 'razione');
    // deposito: l'arena del capocantiere
    m.ps([[34, 6], [34, 17], [48, 6], [48, 17]], 'pillar');
    m.ps([[38, 10], [39, 10], [44, 13], [45, 13], [31, 20], [40, 3]], 'crate');
    m.ps([[31, 3], [52, 20], [44, 21]], 'barrel');
    m.n(41, 11, 'capocantiere', { angle: Math.PI, boss: true });
    m.t(31, 14, 90, 'arena1');
    m.rinforzi = [[3, 10], [25, 24], [52, 33]];
    return m;
  }

  // ==========================================================
  //  SETTORE 2 — LE CELLE
  // ==========================================================
  function settore2() {
    var m = new Mappa({
      id: 2, nome: 'LE CELLE', sotto: 'contratto II · il culto nascosto',
      palette: 'macello', musica: 'stealth',
    });
    m.vuoto(2, 2, 8, 6, 'cell');                  // l'ascensore
    m.vuoto(11, 2, 40, 5, 'cell');                // il corridoio delle celle
    m.vuoto(2, 9, 8, 22, 'storage');              // il corridoio ovest
    m.vuoto(11, 15, 40, 10, 'kitchen');           // il macello
    m.vuoto(11, 27, 40, 7, 'chapel');             // la cella profonda
    m.porta(10, 3, 2, true);
    m.porta(5, 8, 2);
    m.porta(10, 19, 2, true);
    // le sei celle, con la vetrata sul corridoio
    for (var k = 0; k < 6; k++) {
      var cx = 12 + k * 6;
      m.vuoto(cx, 8, 5, 5, 'cell');
      if (k === 1 || k === 4) { m.c(cx + 2, 7, 'D'); }
      else m.vetro(cx + 1, 7, 3);
    }
    m.muro(31, 13, 3, 2);                         // dietro la cella 4: mattoni crepati
    m.muro(43, 13, 3, 2);
    m.cancello(29, 25, 2, 2, 2);
    m.spawn = { x: 5, y: 4 };
    m.uscita = { x: 13, y: 28 };

    // celle
    m.n(14, 10, 'margherita', { angle: -1.5 });
    m.n(26, 10, 'margherita', { angle: -1.5 });
    m.n(32, 10, 'margherita', { angle: -1.5 });
    m.n(33, 11, 'margherita', { angle: -1.5 });
    m.n(44, 10, 'margherita', { angle: -1.5 });
    m.o(20, 11, 'nota', { testo: 'giorno 4. mi hanno preso alla seconda ronda. sapevano da dove entravo. lo sapeva solo il Direttore. — 7' });
    m.p(21, 9, 'cot');
    m.o(38, 11, 'razione');
    m.p(39, 9, 'cot');
    // corridoio delle celle
    m.n(30, 4, 'cultist', { patrol: [[13, 4], [48, 4]] });
    m.n(48, 3, 'guardia', { patrol: [[48, 3], [36, 5]] });
    m.t(16, 4, 70, 'celle');
    // corridoio ovest
    m.n(9, 9, 'camera', { angle: 2.2 });
    m.n(5, 24, 'guardia', { patrol: [[5, 12], [5, 29]] });
    m.o(3, 29, 'razione');
    // il macello
    m.ps([[15, 17], [19, 17], [23, 17], [27, 17], [31, 17], [15, 22], [23, 22]], 'hook');
    m.p(37, 20, 'table').p(42, 20, 'table');
    m.ps([[49, 16], [49, 23], [12, 24]], 'barrel');
    m.p(46, 16, 'brazier').p(34, 23, 'brazier');
    m.n(20, 20, 'cultist', { patrol: [[13, 20], [33, 20]] });
    m.n(34, 22, 'cultist', { patrol: [[34, 22], [48, 18]] });
    m.n(45, 18, 'priest', { patrol: [[45, 18], [45, 23]] });
    m.n(28, 21, 'inquisitor', { patrol: [[13, 21], [47, 21]], drop: 'carta2' });
    m.n(40, 23, 'margherita', { patrol: [[40, 23], [30, 24]] });
    m.n(17, 23, 'guardia', { patrol: [[17, 23], [17, 16]] });
    m.a(38, 22, 'shotgun');
    m.t(13, 19, 70, 'macello');
    // la cella profonda
    m.ps([[20, 30], [30, 30], [40, 30]], 'pillar');
    m.p(46, 28, 'cot').p(13, 31, 'candelabra').p(49, 33, 'candelabra');
    m.npc.push({ id: 'sette', x: 46, y: 30 });
    m.t(30, 28, 70, 'profonda');
    m.rinforzi = [[3, 30], [49, 3], [49, 18], [14, 33], [48, 28], [25, 28]];
    return m;
  }

  // ==========================================================
  //  SETTORE 3 — LA CENTRALE LUCIDUS
  // ==========================================================
  function settore3() {
    var m = new Mappa({
      id: 3, nome: 'IL NODO DELLA FLOTTA', sotto: 'contratto III · la flotta di Dio',
      palette: 'monastero', musica: 'stealth',
    });
    m.vuoto(22, 29, 12, 5, 'storage');            // arrivo
    m.vuoto(16, 12, 24, 14, 'office');            // la sala di controllo
    m.vuoto(2, 6, 11, 24, 'office');              // ala ovest: gli uffici
    m.vuoto(43, 6, 11, 24, 'armory');             // ala est: le turbine
    m.vuoto(16, 2, 24, 7, 'storage');             // ala nord
    m.vuoto(27, 26, 2, 2).porta(27, 28, 2);
    m.vuoto(13, 17, 2, 2).porta(15, 17, 2, true);
    m.muro(40, 15, 3, 6);                         // il cartongesso del commesso
    m.cancello(27, 9, 2, 3, 3);
    m.spawn = { x: 27, y: 31 };
    m.uscita = { x: 18, y: 3 };

    m.speciali.push({ tipo: 'generatore', x: 5, y: 9, id: 'g1' });
    m.speciali.push({ tipo: 'generatore', x: 50, y: 9, id: 'g2' });
    m.speciali.push({ tipo: 'generatore', x: 36, y: 4, id: 'g3' });
    // arrivo
    m.o(23, 33, 'razione');
    m.ps([[24, 30], [32, 30]], 'crate');
    // ala ovest
    m.ps([[4, 15], [8, 15], [4, 19], [8, 19]], 'desk');
    m.ps([[11, 25], [12, 22], [2, 22]], 'locker');
    m.p(6, 13, 'monitor').p(10, 13, 'monitor');
    m.o(11, 27, 'carta3');
    m.o(3, 7, 'nota', { testo: 'ordine di servizio n. 4471: la fornace va alimentata senza interruzioni. la Lucidus Company fattura alla Edward Industries. firma: E.W.' });
    m.n(6, 17, 'guardia', { patrol: [[3, 17], [11, 17]] });
    m.n(9, 22, 'guardia', { patrol: [[9, 21], [9, 28]] });
    m.n(4, 26, 'robot', { patrol: [[4, 26], [4, 21]] });
    m.n(12, 6, 'camera', { angle: 2.3 });
    m.n(8, 8, 'priest', { patrol: [[8, 8], [3, 11]] });
    // sala di controllo
    m.ps([[19, 15], [36, 15], [19, 22], [36, 22]], 'pillar');
    m.ps([[24, 13], [26, 13], [30, 13], [32, 13]], 'monitor');
    m.ps([[25, 19], [31, 19]], 'desk');
    m.n(28, 14, 'robot', { patrol: [[18, 14], [38, 14]] });
    m.n(22, 24, 'guardia', { patrol: [[17, 24], [27, 24]] });
    m.n(34, 20, 'guardia', { patrol: [[38, 20], [34, 24]] });
    m.t(28, 25, 80, 'sala');
    // ala est
    m.ps([[44, 7], [53, 28], [44, 28]], 'barrel');
    m.ps([[47, 18], [48, 18], [52, 14]], 'crate');
    m.n(48, 14, 'robot', { patrol: [[45, 14], [52, 20]] });
    m.n(46, 24, 'robot', { patrol: [[46, 24], [52, 24]] });
    m.n(51, 20, 'cultist', { patrol: [[51, 20], [44, 20]] });
    m.o(45, 12, 'giubbotto');
    // ala nord
    m.p(30, 3, 'rack').p(22, 7, 'rack');
    m.n(24, 5, 'inquisitor', { patrol: [[18, 5], [38, 5]] });
    m.n(33, 7, 'guardia', { patrol: [[33, 7], [38, 3]] });
    m.a(31, 7, 'rifle');
    m.rinforzi = [[3, 29], [53, 29], [17, 13], [39, 3]];
    return m;
  }

  // ==========================================================
  //  SETTORE 4 — LA SALA DEI GIGANTI
  // ==========================================================
  function settore4() {
    var m = new Mappa({
      id: 4, nome: 'IL SANTUARIO', sotto: 'contratto IV · i cori celesti',
      palette: 'cattedrale', musica: 'stealth',
    });
    m.vuoto(2, 15, 7, 6, 'storage');
    m.vuoto(10, 2, 23, 9, 'chapel');              // navata nord
    m.vuoto(10, 14, 23, 8, 'armory');             // la linea di montaggio
    m.vuoto(10, 25, 23, 9, 'garden');             // navata sud: le margherite
    m.vuoto(36, 1, 18, 34, 'chapel');             // la fornace
    m.porta(9, 17, 2, true);
    m.vuoto(20, 11, 2, 2).porta(20, 13, 2);
    m.muro(12, 11, 4, 3);
    m.vuoto(20, 23, 2, 2).porta(20, 22, 2);
    m.cancello(33, 17, 3, 2, 4);
    m.spawn = { x: 4, y: 17 };
    m.uscita = { x: 51, y: 33 };

    // navata nord
    for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) m.p(13 + c * 5, 4 + r * 2, 'pew');
    m.ps([[11, 3], [31, 3], [11, 9], [31, 9]], 'candelabra');
    m.p(22, 9, 'altar');
    m.n(14, 3, 'cultist', { patrol: [[11, 7], [31, 7]] });
    m.n(28, 9, 'cultist', { patrol: [[28, 9], [12, 9]] });
    m.n(24, 3, 'priest', { patrol: [[12, 3], [30, 3]], drop: 'carta4' });
    m.n(16, 9, 'priest', { patrol: [[16, 9], [16, 5]] });
    m.n(30, 6, 'inquisitor', { patrol: [[30, 6], [30, 9]] });
    // linea di montaggio
    m.ps([[14, 18], [18, 18], [22, 18], [26, 18], [30, 18]], 'pillar');
    m.n(15, 16, 'robot', { patrol: [[11, 16], [31, 16]] });
    m.n(25, 20, 'robot', { patrol: [[31, 20], [11, 20]] });
    m.n(32, 14, 'camera', { angle: 2.6 });
    m.ps([[11, 15], [11, 21]], 'barrel');
    m.t(12, 17, 60, 'linea');
    // navata sud: il giardino delle margherite
    m.ps([[13, 27], [16, 31], [24, 27], [28, 31], [20, 29]], 'plant');
    m.n(14, 30, 'margherita', { patrol: [[14, 30], [22, 26]] });
    m.n(18, 28, 'margherita', {});
    m.n(26, 31, 'margherita', { patrol: [[26, 31], [31, 26]] });
    m.n(30, 27, 'margherita', {});
    m.n(22, 32, 'guardia', { patrol: [[12, 32], [30, 32]] });
    m.o(11, 33, 'razione');
    m.a(12, 26, 'axe');
    // la fornace
    m.speciali.push({ tipo: 'gigante', x: 45, y: 17 });
    m.speciali.push({ tipo: 'valvola', x: 40, y: 10, id: 'v1' });
    m.speciali.push({ tipo: 'valvola', x: 50, y: 10, id: 'v2' });
    m.speciali.push({ tipo: 'valvola', x: 40, y: 25, id: 'v3' });
    m.speciali.push({ tipo: 'valvola', x: 50, y: 25, id: 'v4' });
    m.o(37, 2, 'razione').o(52, 2, 'razione');
    m.t(37, 17, 80, 'fornace');
    m.rinforzi = [[11, 3], [11, 33], [31, 15], [37, 33], [52, 6]];
    return m;
  }

  // ==========================================================
  //  SETTORE 5 — LA STANZA DI DIO
  // ==========================================================
  function settore5() {
    var m = new Mappa({
      id: 5, nome: 'OLTRE IL CIELO', sotto: "contratto V · l'Occhio",
      palette: 'paradiso', musica: 'combat',
    });
    m.vuoto(2, 15, 6, 6, 'chapel');
    m.vuoto(9, 16, 24, 4, 'chapel');              // il corridoio dei televisori
    m.vuoto(10, 10, 22, 5, 'garden');             // galleria nord
    m.vuoto(10, 21, 22, 5, 'garden');             // galleria sud
    m.vetro(11, 15, 20);
    m.vetro(11, 20, 20);
    m.vuoto(35, 4, 19, 28, 'chapel');             // la stanza vuota
    m.porta(8, 17, 2, true);
    m.vuoto(33, 17, 1, 2).porta(34, 17, 2, true);
    m.spawn = { x: 4, y: 17 };
    m.uscita = null;

    m.o(3, 20, 'razione');
    m.o(36, 5, 'razione').o(52, 30, 'razione');
    m.ps([[12, 11], [17, 11], [22, 11], [27, 11], [12, 25], [17, 25], [22, 25], [27, 25]], 'monitor');
    for (var i = 0; i < 4; i++) {
      m.n(13 + i * 5, 13, 'margherita', { angle: 1.57 });
      m.n(14 + i * 5, 23, 'margherita', { angle: -1.57 });
    }
    m.n(24, 18, 'robot', { patrol: [[16, 18], [31, 18]] });
    m.n(30, 17, 'inquisitor', { patrol: [[30, 17], [30, 19]] });
    m.n(20, 17, 'guardia', { patrol: [[12, 17], [26, 17]] });
    m.t(11, 18, 60, 'rivela1');
    m.t(20, 18, 60, 'rivela2');
    m.t(29, 18, 60, 'rivela3');
    m.ps([[38, 8], [50, 8], [38, 27], [50, 27]], 'pillar');
    m.ps([[41, 6], [47, 6], [41, 29], [47, 29]], 'candelabra');
    m.p(51, 17, 'altar');
    m.n(47, 17, 'edward', { angle: Math.PI, boss: true });
    m.t(37, 17, 90, 'trono');
    m.rinforzi = [[36, 30], [52, 5], [36, 5], [52, 30]];
    return m;
  }

  GK.mappe = {
    W: W, H: H,
    SETTORI: [null, settore1, settore2, settore3, settore4, settore5],
    TOTALE: 5,
  };
}(window.GK));
