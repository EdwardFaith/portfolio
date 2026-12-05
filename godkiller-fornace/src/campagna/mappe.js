// ============================================================
// mappe.js — i luoghi dei contratti, disegnati a mano.
// Griglia 56 x 36 (piastrelle da 32 px), costruita con poche
// parole:
//   vuoto = stanza   muro = parete che si rompe   X = cemento
//   porta / vetro / cancello (si apre con la carta o dal copione)
//   n = nemico   o = oggetto   a = arma per terra   p = arredo
//   t = innesco  vuoti = buchi nel pavimento (oltre il cielo)
// Ogni mappa dice anche dove sta la navetta d'estrazione.
// ============================================================

(function (GK) {
  'use strict';

  var W = 56, H = 36;

  function Mappa(def) {
    this.W = W; this.H = H;
    this.g = [];
    for (var y = 0; y < H; y++) { var r = []; for (var x = 0; x < W; x++) r.push('X'); this.g.push(r); }
    this.nemici = []; this.oggetti = []; this.armi = []; this.arredi = [];
    this.trigger = []; this.rinforzi = []; this.npc = []; this.speciali = []; this.vuoti = [];
    this.spawn = { x: 2, y: 2 }; this.estrazione = null; this.temi = [];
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
  M.porta = function (x, y, n, vert) { for (var i = 0; i < (n || 2); i++) this.c(vert ? x : x + i, vert ? y + i : y, 'D'); return this; };
  M.vetro = function (x, y, n, vert) { for (var i = 0; i < n; i++) this.c(vert ? x : x + i, vert ? y + i : y, 'g'); return this; };
  M.cancello = function (x, y, w, h, liv) { return this.rect(x, y, w, h, String(liv)); };
  M.n = function (x, y, tipo, o) { var e = { x: x, y: y, tipo: tipo }; for (var k in (o || {})) e[k] = o[k]; this.nemici.push(e); return this; };
  M.o = function (x, y, id, o) { var e = { x: x, y: y, id: id }; for (var k in (o || {})) e[k] = o[k]; this.oggetti.push(e); return this; };
  M.a = function (x, y, id) { this.armi.push({ x: x, y: y, id: id }); return this; };
  M.p = function (x, y, tipo, o) { var e = { x: x, y: y, tipo: tipo }; for (var k in (o || {})) e[k] = o[k]; this.arredi.push(e); return this; };
  M.t = function (x, y, r, id) { this.trigger.push({ x: x, y: y, r: r, id: id }); return this; };
  M.ps = function (lista, tipo, o) { for (var i = 0; i < lista.length; i++) this.p(lista[i][0], lista[i][1], tipo, o); return this; };
  // la navetta: si scende qui e (quasi sempre) si riparte da qui
  M.navetta = function (x, y) { this.estrazione = { x: x, y: y }; return this.p(x, y, 'navetta'); };

  // ==========================================================
  //  I. IL CONFINE
  // ==========================================================
  // c1 — il vescovo in fuga: infiltrazione. Se suona l'allarme corre alla capsula.
  function c1() {
    var m = new Mappa({ id: 'c1', palette: 'confine', musica: 'stealth', rinfTipi: ['guardia', 'marine'] });
    m.vuoto(2, 27, 10, 7, 'storage');                 // la piazzola
    m.vuoto(2, 12, 26, 13, 'storage');                // il cortile
    m.vuoto(5, 25, 3, 2);
    m.vuoto(2, 2, 12, 8, 'cell');                     // le baracche
    m.vuoto(6, 10, 2, 2).porta(6, 11, 2);
    m.vuoto(16, 2, 12, 8, 'chapel');                  // la cappella del vescovo
    m.vuoto(21, 10, 2, 2).porta(21, 11, 2);
    m.vuoto(30, 2, 4, 30, 'storage');                 // il corridoio est
    m.vuoto(28, 17, 2, 2).porta(28, 17, 2, true);
    m.vuoto(36, 16, 18, 17, 'storage');               // il magazzino
    m.vuoto(34, 24, 2, 2).porta(34, 24, 2, true);
    m.vuoto(36, 2, 18, 11, 'armory');                 // la piazzola della capsula
    m.vuoto(34, 6, 2, 2).porta(34, 6, 2, true);
    m.muro(14, 2, 2, 8);
    m.spawn = { x: 7, y: 31 };
    m.navetta(4, 30);
    m.p(50, 6, 'capsula');
    m.ps([[3, 13], [26, 13], [3, 23], [26, 23], [31, 4], [31, 30], [40, 30], [52, 18]], 'sodio');

    // il vescovo: la sua via di fuga, piastrella per piastrella
    m.n(22, 5, 'fuggiasco', { tag: 'bersaglio', patrol: [[18, 4], [26, 4], [26, 8], [18, 8]],
      via: [[22, 9], [22, 14], [26, 17], [30, 17.5], [31.5, 10], [31.5, 7], [36, 7], [48, 6.5]] });
    m.n(18, 7, 'priest', { patrol: [[17, 7], [26, 7]] });
    m.n(26, 3, 'priest', {});
    // cortile
    m.ps([[6, 15], [7, 15], [6, 16], [12, 19], [13, 19], [18, 14], [19, 14], [22, 21], [23, 21], [10, 22]], 'crate');
    m.ps([[13, 20], [24, 17], [4, 19]], 'barrel');
    m.n(10, 17, 'guardia', { patrol: [[4, 17], [20, 17]] });
    m.n(20, 22, 'guardia', { patrol: [[20, 22], [25, 14]] });
    m.n(15, 13, 'marine', { patrol: [[15, 13], [15, 23]] });
    m.n(27, 12, 'camera', { angle: 2.36 });
    m.n(2, 12, 'camera', { angle: 0.7 });
    // baracche
    m.ps([[3, 3], [3, 6], [7, 3], [7, 6], [11, 3]], 'cot');
    m.n(11, 6, 'marine', { sleep: true, angle: 3.1 });
    m.n(4, 8, 'guardia', { patrol: [[3, 8], [12, 8]] });
    m.a(12, 8, 'pala');
    m.o(2, 2, 'nota', { testo: 'il vescovo dorme vestito. dice che deve essere pronto a salire.' });
    m.speciali.push({ tipo: 'fanciullo', x: 12, y: 3 });
    m.t(9, 5, 70, 'fanciullo');
    // corridoio e magazzino
    m.n(31, 22, 'guardia', { patrol: [[31, 31], [31, 13]] });
    m.ps([[38, 18], [39, 18], [44, 22], [45, 22], [50, 28], [38, 31]], 'crate');
    m.ps([[47, 18], [52, 31]], 'barrel');
    m.n(44, 26, 'robot', { patrol: [[37, 26], [52, 26]] });
    m.n(48, 31, 'guardia', { patrol: [[48, 31], [37, 31]] });
    m.a(52, 20, 'silenced');
    m.o(37, 32, 'razione');
    // piazzola
    m.ps([[39, 4], [39, 10], [46, 4], [46, 10]], 'crate');
    m.n(44, 7, 'guardia', { patrol: [[38, 7], [52, 7]] });
    m.n(52, 11, 'camera', { angle: -2.4 });
    m.rinforzi = [[3, 13], [52, 32], [31, 3]];
    return m;
  }

  // c2 — il deposito di ferro: il cortile difeso, poi il Cappellano
  function c2() {
    var m = new Mappa({ id: 'c2', palette: 'confine', musica: 'combat', rinfTipi: ['guardia', 'marine'] });
    m.vuoto(22, 29, 12, 5, 'storage');                // la piazzola
    m.vuoto(26, 27, 4, 2);
    m.vuoto(4, 14, 48, 13, 'storage');                // il cortile
    m.vuoto(2, 4, 10, 8, 'armory');                   // bunker ovest
    m.vuoto(6, 12, 2, 2).porta(6, 13, 2);
    m.vuoto(44, 4, 10, 8, 'armory');                  // bunker est
    m.vuoto(48, 12, 2, 2).porta(48, 13, 2);
    m.vuoto(16, 2, 24, 10, 'storage');                // il deposito
    m.cancello(26, 12, 4, 2, 1);
    m.spawn = { x: 28, y: 31 };
    m.navetta(24, 31);
    m.ps([[5, 15], [50, 15], [5, 25], [50, 25], [18, 3], [38, 3], [18, 10], [38, 10]], 'sodio');
    // le barricate
    m.ps([[10, 19], [11, 19], [12, 19], [20, 22], [21, 22], [34, 22], [35, 22], [44, 19], [45, 19], [46, 19], [27, 18], [28, 18]], 'crate');
    m.ps([[13, 20], [22, 23], [33, 23], [43, 20], [16, 16], [40, 16], [26, 24]], 'barrel');
    var d = { tag: 'difesa' };
    m.n(11, 17, 'guardia', d).n(20, 20, 'marine', d).n(28, 16, 'guardia', d).n(35, 20, 'marine', d).n(45, 17, 'guardia', d);
    m.n(16, 24, 'guardia', { tag: 'difesa', patrol: [[8, 24], [24, 24]] });
    m.n(40, 24, 'guardia', { tag: 'difesa', patrol: [[32, 24], [48, 24]] });
    m.n(5, 6, 'marine', d).n(9, 9, 'guardia', d).n(47, 6, 'marine', d).n(51, 9, 'guardia', d);
    m.a(3, 5, 'shotgun');
    m.o(52, 5, 'razione').o(3, 10, 'razione');
    // il deposito
    m.ps([[20, 5], [36, 5], [20, 9], [36, 9]], 'pillar');
    m.ps([[24, 3], [32, 3]], 'barrel');
    m.n(28, 5, 'cappellano', { tag: 'boss', angle: Math.PI / 2, arena: [16, 2, 24, 10] });
    m.t(28, 10, 80, 'boss');
    m.rinforzi = [[4, 26], [51, 26], [28, 26]];
    return m;
  }

  // s1 — il confessore: scappa appena ti vede, lungo un giro lungo
  function s1() {
    var m = new Mappa({ id: 's1', palette: 'confine', musica: 'combat', rinfTipi: ['guardia'] });
    m.vuoto(2, 2, 10, 8, 'storage');                  // partenza
    m.vuoto(12, 4, 30, 4, 'storage');                 // corridoio A
    m.vuoto(42, 2, 12, 12, 'storage');                // deposito B
    m.vuoto(46, 14, 4, 10);                            // scala C
    m.vuoto(28, 24, 26, 10, 'kitchen');               // mensa D
    m.vuoto(8, 27, 20, 4, 'storage');                 // corridoio E
    m.vuoto(2, 18, 10, 16, 'storage');                // il molo
    m.spawn = { x: 4, y: 7 };
    m.navetta(4, 4);
    m.p(4, 31, 'capsula');
    m.ps([[13, 5], [41, 5], [44, 3], [52, 12], [30, 32], [52, 26], [10, 28], [3, 19]], 'sodio');
    m.n(10, 6, 'fuggiasco', { tag: 'bersaglio', angle: Math.PI, sleep: false,
      via: [[13, 5.5], [24, 5.5], [41, 5.5], [47.5, 9], [47.5, 15], [47.5, 23], [44, 28], [30, 28.5], [18, 28.5], [9, 28.5], [5, 30]] });
    m.ps([[18, 4], [19, 7], [27, 4], [33, 7], [36, 5]], 'crate');
    m.n(30, 5, 'guardia', { patrol: [[22, 5], [38, 5]] });
    m.n(48, 5, 'robot', { patrol: [[44, 5], [52, 10]] });
    m.n(44, 11, 'guardia', {});
    m.ps([[33, 27], [37, 27], [41, 27], [33, 31], [37, 31], [41, 31]], 'table');
    m.n(36, 29, 'marine', { patrol: [[30, 29], [50, 29]] });
    m.n(50, 32, 'guardia', {});
    m.n(20, 29, 'guardia', { patrol: [[10, 29], [26, 29]] });
    m.n(8, 22, 'marine', {});
    m.o(52, 3, 'razione');
    m.rinforzi = [[52, 33], [26, 5]];
    return m;
  }

  // ==========================================================
  //  II. IL CULTO
  // ==========================================================
  // c3 — il macello: la carta dell'inquisitore, il cancello, l'uscita
  function c3() {
    var m = new Mappa({ id: 'c3', palette: 'culto', musica: 'stealth', rinfTipi: ['cultist', 'flagellante'] });
    m.vuoto(2, 2, 8, 6, 'cell');                      // l'arrivo
    m.vuoto(11, 2, 40, 5, 'cell');                    // il corridoio delle celle
    m.vuoto(2, 9, 8, 22, 'storage');                  // il corridoio ovest
    m.vuoto(11, 15, 40, 10, 'kitchen');               // il macello
    m.vuoto(11, 27, 40, 7, 'chapel');                 // la cripta d'uscita
    m.porta(10, 3, 2, true);
    m.porta(5, 8, 2);
    m.porta(10, 19, 2, true);
    for (var k = 0; k < 6; k++) {
      var cx = 12 + k * 6;
      m.vuoto(cx, 8, 5, 5, 'cell');
      if (k === 1 || k === 4) m.c(cx + 2, 7, 'D');
      else m.vetro(cx + 1, 7, 3);
    }
    m.muro(31, 13, 3, 2);
    m.muro(43, 13, 3, 2);
    m.cancello(29, 25, 2, 2, 2);
    m.spawn = { x: 5, y: 4 };
    m.p(3, 3, 'capsula');
    m.navetta(46, 31);
    m.ps([[14, 10], [26, 10], [33, 11], [44, 10]], 'candele');
    m.n(14, 10, 'margherita', { angle: -1.5 });
    m.n(32, 10, 'margherita', { angle: -1.5 });
    m.n(44, 10, 'margherita', { angle: -1.5 });
    m.o(20, 11, 'nota', { testo: 'giorno 4. sapevano da dove entravo. lo sapeva solo il Direttore. — 7' });
    m.p(21, 9, 'cot').p(39, 9, 'cot');
    m.o(38, 11, 'razione');
    m.n(30, 4, 'cultist', { patrol: [[13, 4], [48, 4]] });
    m.n(48, 3, 'flagellante', { patrol: [[48, 3], [36, 5]] });
    m.n(9, 10, 'camera', { angle: 2.2 });
    m.n(5, 24, 'cultist', { patrol: [[5, 12], [5, 29]] });
    m.o(3, 29, 'razione');
    m.ps([[15, 17], [19, 17], [23, 17], [27, 17], [31, 17], [15, 22], [23, 22]], 'hook');
    m.p(37, 20, 'table').p(42, 20, 'table');
    m.ps([[49, 16], [49, 23], [12, 24]], 'barrel');
    m.p(46, 16, 'brazier').p(34, 23, 'brazier');
    m.n(20, 20, 'cultist', { patrol: [[13, 20], [33, 20]] });
    m.n(34, 22, 'flagellante', { patrol: [[34, 22], [48, 18]] });
    m.n(45, 18, 'priest', { patrol: [[45, 18], [45, 23]] });
    m.n(28, 21, 'inquisitor', { tag: 'inquisitore', patrol: [[13, 21], [47, 21]], drop: 'carta2' });
    m.n(40, 23, 'margherita', { patrol: [[40, 23], [30, 24]] });
    m.a(38, 22, 'shotgun');
    m.ps([[20, 30], [30, 30], [40, 30]], 'pillar');
    m.n(36, 29, 'cultist', { patrol: [[14, 29], [48, 29]] });
    m.p(13, 31, 'candelabra').p(49, 33, 'candelabra');
    m.rinforzi = [[3, 30], [49, 3], [49, 18]];
    return m;
  }

  // c4 — la cella profonda: Sette, poi la Madre
  function c4() {
    var m = new Mappa({ id: 'c4', palette: 'culto', musica: 'stealth', rinfTipi: ['cultist', 'flagellante'] });
    m.vuoto(2, 2, 10, 7, 'cell');                     // l'arrivo
    m.vuoto(4, 9, 3, 14);                              // la scala
    m.vuoto(2, 23, 20, 11, 'chapel');                 // l'ossario
    m.vuoto(22, 27, 8, 3);
    m.porta(22, 27, 3, true);
    m.vuoto(14, 2, 40, 12, 'kitchen');                // la cucina del culto
    m.vuoto(12, 4, 2, 2).porta(12, 4, 2, true);
    m.vuoto(30, 18, 24, 16, 'chapel');                // la cella profonda
    m.vuoto(40, 14, 2, 4).porta(40, 16, 2);
    m.spawn = { x: 5, y: 4 };
    m.p(8, 3, 'capsula');
    m.ps([[3, 24], [20, 24], [3, 33], [20, 33], [16, 3], [52, 3], [31, 19], [52, 19]], 'candele');
    // ossario
    m.ps([[7, 26], [12, 26], [17, 26], [7, 31], [12, 31], [17, 31]], 'pillar');
    m.n(10, 28, 'flagellante', { patrol: [[3, 28], [20, 28]] });
    m.n(15, 32, 'cultist', {});
    m.n(4, 15, 'cultist', { patrol: [[5, 10], [5, 21]] });
    m.o(3, 32, 'razione');
    // cucina
    m.ps([[18, 5], [22, 5], [26, 5], [18, 10], [22, 10], [26, 10]], 'hook');
    m.ps([[34, 6], [40, 6], [46, 6]], 'table');
    m.p(50, 11, 'brazier').p(30, 3, 'brazier');
    m.n(22, 8, 'cultist', { patrol: [[16, 8], [36, 8]] });
    m.n(40, 9, 'flagellante', { patrol: [[34, 9], [52, 9]] });
    m.n(46, 4, 'priest', {});
    m.n(30, 12, 'margherita', { patrol: [[30, 12], [38, 12]] });
    m.n(53, 13, 'camera', { angle: -2.6 });
    m.a(52, 4, 'axe');
    // la cella
    m.ps([[35, 22], [48, 22], [35, 30], [48, 30]], 'pillar');
    m.p(50, 32, 'cot').p(32, 32, 'candelabra').p(52, 21, 'candelabra');
    m.n(42, 25, 'margherita', {});
    m.n(36, 28, 'margherita', {});
    m.npc.push({ id: 'sette', x: 48, y: 31 });
    m.t(36, 25, 90, 'cella');
    m.rinforzi = [[3, 33], [53, 3]];
    return m;
  }

  // s2 — la processione: cinque ondate nella navata
  function s2() {
    var m = new Mappa({ id: 's2', palette: 'culto', musica: 'combat', rinfTipi: [] });
    m.vuoto(6, 4, 44, 28, 'chapel');
    m.vuoto(26, 32, 4, 2);                              // la piazzola
    m.vuoto(2, 16, 4, 4).vuoto(50, 16, 4, 4).vuoto(26, 1, 4, 3);
    m.spawn = { x: 28, y: 28 };
    m.navetta(28, 30);
    m.ps([[14, 10], [42, 10], [14, 24], [42, 24], [22, 16], [34, 16]], 'pillar');
    m.ps([[9, 6], [47, 6], [9, 29], [47, 29]], 'candelabra');
    for (var r = 0; r < 3; r++) { m.p(18 + r * 0, 8 + r * 3, 'pew'); m.p(38, 8 + r * 3, 'pew'); }
    m.p(28, 7, 'altar');
    m.ps([[8, 18], [48, 18]], 'barrel');
    m.a(28, 25, 'smg');
    m.speciali.push({ tipo: 'porta', x: 3, y: 18 }, { tipo: 'porta', x: 52, y: 18 }, { tipo: 'porta', x: 28, y: 2 });
    m.rinforzi = [[3, 18], [52, 18], [28, 2], [7, 5], [48, 5]];
    return m;
  }

  // ==========================================================
  //  III. LA FLOTTA
  // ==========================================================
  // c5 — l'abbordaggio: tre ripetitori
  function c5() {
    var m = new Mappa({ id: 'c5', palette: 'flotta', musica: 'stealth', rinfTipi: ['crociato', 'drone'] });
    m.vuoto(2, 14, 8, 8, 'storage');                  // il portello
    m.vuoto(10, 17, 1, 2).porta(10, 17, 2, true);
    m.vuoto(11, 16, 43, 4, 'office');                 // la spina dorsale
    m.vuoto(12, 3, 12, 10, 'armory').vuoto(27, 3, 12, 10, 'office').vuoto(42, 3, 12, 10, 'armory');
    m.vuoto(17, 13, 2, 3).porta(17, 14, 2);
    m.vuoto(32, 13, 2, 3).porta(32, 14, 2);
    m.vuoto(47, 13, 2, 3).porta(47, 14, 2);
    m.vuoto(12, 23, 12, 11, 'storage').vuoto(27, 23, 12, 11, 'office').vuoto(42, 23, 12, 11, 'armory');
    m.vuoto(17, 20, 2, 3).porta(17, 21, 2);
    m.vuoto(32, 20, 2, 3).porta(32, 21, 2);
    m.vuoto(47, 20, 2, 3).porta(47, 21, 2);
    m.spawn = { x: 7, y: 18 };
    m.navetta(4, 17);
    m.p(18, 7, 'ripetitore', { tag: 'rip' }).p(33, 29, 'ripetitore', { tag: 'rip' }).p(48, 7, 'ripetitore', { tag: 'rip' });
    m.ps([[14, 16], [24, 19], [36, 16], [44, 19], [52, 16]], 'tubi');
    m.ps([[29, 4], [36, 4], [29, 11]], 'schermo');
    // spina dorsale
    m.n(26, 18, 'crociato', { patrol: [[12, 18], [52, 18]] });
    m.n(40, 17, 'drone', {});
    m.n(53, 18, 'camera', { angle: Math.PI });
    // nord
    m.n(15, 6, 'crociato', { patrol: [[13, 5], [22, 11]] });
    m.n(22, 10, 'robot', {});
    m.n(33, 8, 'turibolo', {});
    m.n(30, 6, 'crociato', { patrol: [[28, 6], [38, 6]] });
    m.n(45, 5, 'crociato', { patrol: [[43, 11], [53, 4]] });
    m.n(51, 10, 'drone', {});
    m.o(37, 11, 'razione');
    // sud
    m.ps([[14, 25], [15, 25], [21, 31], [22, 31]], 'crate');
    m.n(18, 28, 'crociato', { patrol: [[13, 28], [23, 28]] });
    m.n(30, 26, 'drone', {});
    m.n(36, 31, 'crociato', { patrol: [[28, 31], [38, 25]] });
    m.n(46, 28, 'robot', { patrol: [[43, 28], [53, 28]] });
    m.a(52, 32, 'rifle');
    m.o(13, 32, 'razione');
    m.rinforzi = [[53, 17], [13, 4], [53, 32]];
    return m;
  }

  // c6 — il ponte di comando: il Celebrante
  function c6() {
    var m = new Mappa({ id: 'c6', palette: 'flotta', musica: 'stealth', rinfTipi: ['crociato', 'drone'] });
    m.vuoto(14, 26, 28, 8, 'storage');                // l'hangar
    m.vuoto(26, 18, 4, 8);                             // l'ascensore
    m.vuoto(4, 12, 48, 6, 'office');                  // il ponte di mezzo
    m.vuoto(4, 19, 14, 6, 'armory').vuoto(10, 18, 2, 1).porta(10, 18, 2);
    m.vuoto(38, 19, 14, 6, 'armory').vuoto(44, 18, 2, 1).porta(44, 18, 2);
    m.vuoto(14, 2, 28, 8, 'chapel');                  // il ponte di comando
    m.vuoto(27, 10, 2, 2).porta(27, 11, 2);
    m.spawn = { x: 20, y: 30 };
    m.p(17, 30, 'capsula');
    m.ps([[16, 27], [40, 27], [5, 13], [50, 13], [5, 23], [50, 23]], 'tubi');
    m.ps([[18, 3], [24, 3], [32, 3], [38, 3]], 'schermo');
    // hangar
    m.ps([[22, 28], [23, 28], [34, 31], [35, 31], [38, 28]], 'crate');
    m.n(30, 30, 'crociato', { patrol: [[16, 30], [40, 30]] });
    m.n(37, 27, 'drone', {});
    m.n(28, 20, 'camera', { angle: Math.PI / 2 });
    // ponte di mezzo
    m.n(14, 14, 'crociato', { patrol: [[5, 14], [24, 14]] });
    m.n(42, 15, 'crociato', { patrol: [[32, 15], [51, 15]] });
    m.n(22, 16, 'turibolo', {});
    m.n(8, 22, 'robot', {});
    m.n(46, 22, 'drone', {});
    m.o(5, 23, 'razione').o(51, 20, 'razione');
    m.a(16, 20, 'revolver');
    // il ponte
    m.ps([[18, 6], [38, 6]], 'pillar');
    m.n(28, 4, 'celebrante', { tag: 'boss', angle: Math.PI / 2, arena: [14, 2, 28, 8] });
    m.t(28, 9, 70, 'boss');
    m.rinforzi = [[5, 13], [51, 13], [15, 32]];
    return m;
  }

  // s3 — la scatola nera: un relitto buio. Prendi e scappa.
  function s3() {
    var m = new Mappa({ id: 's3', palette: 'flotta', musica: 'stealth', buio: true, rinfTipi: ['drone', 'crociato'] });
    m.vuoto(2, 26, 10, 8, 'storage');                 // il portello
    m.vuoto(2, 14, 14, 10, 'storage').vuoto(6, 24, 2, 2).porta(6, 25, 2);
    m.vuoto(18, 14, 16, 10, 'office').vuoto(16, 18, 2, 2).porta(16, 18, 2, true);
    m.vuoto(18, 2, 16, 10, 'armory').vuoto(25, 12, 2, 2).porta(25, 12, 2);
    m.vuoto(36, 2, 18, 12, 'office').vuoto(34, 6, 2, 2).porta(34, 6, 2, true);
    m.vuoto(36, 16, 18, 18, 'storage').vuoto(44, 14, 2, 2).porta(44, 14, 2);
    m.vuoto(12, 28, 22, 4, 'storage');                // la scorciatoia (chiusa)
    m.cancello(34, 28, 2, 4, 3);
    m.spawn = { x: 8, y: 30 };
    m.navetta(4, 30);
    m.p(49, 4, 'schermo');
    m.o(49, 6, 'scatola');
    m.ps([[4, 15], [14, 22], [20, 15], [32, 22], [38, 3], [52, 12], [38, 32], [52, 17]], 'tubi');
    m.ps([[6, 18], [7, 18], [24, 19], [25, 19], [28, 5], [29, 5], [42, 24], [43, 24], [48, 30]], 'crate');
    m.n(10, 18, 'crociato', { sleep: true });
    m.n(26, 16, 'drone', { sleep: true });
    m.n(22, 6, 'crociato', { sleep: true });
    m.n(30, 9, 'robot', { sleep: true });
    m.n(42, 8, 'crociato', { sleep: true });
    m.n(50, 10, 'turibolo', { sleep: true });
    m.n(44, 22, 'crociato', { sleep: true });
    m.n(50, 28, 'drone', { sleep: true });
    m.o(16, 20, 'razione').o(52, 33, 'razione');
    m.rinforzi = [[38, 4], [52, 32], [20, 4], [30, 22]];
    return m;
  }

  // ==========================================================
  //  IV. I CORI
  // ==========================================================
  // c7 — la navata di vetro: la campana deve suonare
  function c7() {
    var m = new Mappa({ id: 'c7', palette: 'cori', musica: 'combat', rinfTipi: [] });
    m.vuoto(4, 4, 48, 28, 'chapel');
    m.spawn = { x: 28, y: 24 };
    m.p(28, 27, 'capsula');
    m.p(28, 18, 'campana', { tag: 'campana' });
    m.ps([[12, 10], [44, 10], [12, 26], [44, 26], [20, 6], [36, 6], [20, 30], [36, 30]], 'colonna');
    m.ps([[8, 7], [48, 7], [8, 29], [48, 29], [28, 6]], 'vetrata');
    m.ps([[6, 18], [50, 18]], 'candele');
    m.speciali.push({ tipo: 'porta', x: 5, y: 5 }, { tipo: 'porta', x: 50, y: 5 }, { tipo: 'porta', x: 5, y: 30 }, { tipo: 'porta', x: 50, y: 30 });
    m.rinforzi = [[5, 5], [50, 5], [5, 30], [50, 30], [28, 5]];
    return m;
  }

  // c8 — il santuario: il Serafino e i quattro sigilli
  function c8() {
    var m = new Mappa({ id: 'c8', palette: 'cori', musica: 'stealth', rinfTipi: ['cherubino'] });
    m.vuoto(2, 14, 10, 8, 'chapel');
    m.vuoto(12, 16, 10, 4, 'chapel');
    m.vuoto(22, 8, 10, 20, 'chapel');                 // l'anticamera
    m.vuoto(32, 17, 2, 2).porta(32, 17, 2, true);
    m.vuoto(34, 2, 20, 32, 'chapel');                 // il santuario
    m.spawn = { x: 5, y: 17 };
    m.p(4, 20, 'capsula');
    m.ps([[24, 10], [30, 10], [24, 25], [30, 25]], 'colonna');
    m.ps([[27, 9], [27, 26]], 'vetrata');
    m.ps([[3, 15], [11, 20], [14, 17], [20, 18]], 'candele');
    m.n(16, 18, 'cherubino', { patrol: [[13, 18], [21, 18]] });
    m.n(25, 14, 'cherubino', { patrol: [[23, 12], [31, 24]] });
    m.n(29, 20, 'ofanim', {});
    m.n(24, 23, 'salmo', {});
    m.o(31, 9, 'razione').o(23, 27, 'razione');
    // il santuario
    var S = { x: 44, y: 18 };
    m.n(S.x, S.y, 'serafino', { tag: 'boss', angle: Math.PI, arena: [34, 2, 20, 32] });
    m.p(38, 6, 'sigillo', { verso: S }).p(50, 6, 'sigillo', { verso: S }).p(38, 30, 'sigillo', { verso: S }).p(50, 30, 'sigillo', { verso: S });
    m.ps([[36, 3], [52, 3], [36, 32], [52, 32]], 'colonna');
    m.t(36, 18, 80, 'boss');
    m.rinforzi = [[36, 18], [52, 18]];
    return m;
  }

  // s4 — il coro muto: furtiva. Se ti vedono, cantano.
  function s4() {
    var m = new Mappa({ id: 's4', palette: 'cori', musica: 'stealth', rinfTipi: [] });
    m.vuoto(2, 2, 8, 8, 'chapel');                    // l'arrivo
    m.vuoto(2, 10, 6, 24, 'chapel');                  // il colonnato ovest
    m.vuoto(8, 28, 20, 6, 'chapel');                  // la sala sud
    m.vuoto(10, 2, 30, 6, 'chapel');                  // la galleria nord
    m.vuoto(14, 12, 26, 12, 'garden');                // il giardino
    m.vuoto(20, 8, 2, 4).porta(20, 9, 2);
    m.vuoto(22, 24, 2, 4).porta(22, 25, 2);
    m.vuoto(42, 2, 12, 32, 'chapel');                 // la sala del coro
    m.vuoto(40, 16, 2, 2).porta(40, 16, 2, true);
    m.vuoto(40, 3, 2, 2).porta(40, 3, 2, true);
    m.spawn = { x: 4, y: 4 };
    m.p(7, 3, 'capsula');
    m.navetta(50, 31);
    m.ps([[18, 15], [24, 15], [30, 15], [36, 15], [18, 21], [24, 21], [30, 21], [36, 21]], 'colonna');
    m.ps([[3, 14], [3, 20], [3, 26], [6, 32], [14, 31], [26, 33]], 'colonna');
    m.ps([[45, 8], [51, 8], [45, 16], [51, 16], [45, 24], [51, 24]], 'colonna');
    m.ps([[12, 3], [38, 3], [43, 3], [52, 33]], 'candele');
    m.p(48, 4, 'vetrata');
    m.n(5, 18, 'cherubino', { patrol: [[5, 12], [5, 31]] });
    m.n(18, 31, 'cherubino', { patrol: [[10, 31], [26, 31]] });
    m.n(25, 5, 'cherubino', { patrol: [[12, 5], [38, 5]] });
    m.n(27, 18, 'occhietto', { angle: 0 });
    m.n(15, 13, 'camera', { angle: 0.8 });
    m.n(38, 22, 'camera', { angle: -2.4 });
    m.n(47, 12, 'cherubino', { patrol: [[44, 12], [52, 12]] });
    m.n(48, 20, 'occhietto', { angle: Math.PI / 2 });
    m.n(49, 27, 'cherubino', { patrol: [[44, 27], [52, 27]] });
    m.o(9, 32, 'razione');
    m.rinforzi = [];
    return m;
  }

  // ==========================================================
  //  V. OLTRE
  // ==========================================================
  // c9 — il corridoio degli occhi: il pavimento finisce dietro di te
  function c9() {
    var m = new Mappa({ id: 'c9', palette: 'oltre', musica: 'combat', rinfTipi: [] });
    m.vuoto(2, 14, 52, 8, 'chapel');
    m.vuoto(10, 8, 8, 6).vuoto(26, 22, 8, 6).vuoto(40, 8, 8, 6);
    m.vuoti = [[14, 15, 2, 3], [20, 18, 3, 3], [30, 14, 2, 4], [36, 17, 3, 4], [44, 14, 3, 3], [48, 19, 2, 3]];
    m.spawn = { x: 4, y: 17 };
    m.ps([[8, 14], [24, 21], [34, 14], [42, 21], [52, 14]], 'stele');
    m.n(18, 16, 'occhietto', {});
    m.n(28, 20, 'eco', {});
    m.n(33, 15, 'occhietto', {});
    m.n(42, 18, 'forma', {});
    m.n(46, 10, 'occhietto', {});
    m.n(50, 17, 'eco', {});
    m.o(13, 10, 'razione').o(30, 26, 'razione');
    m.t(52, 17, 60, 'soglia');
    m.rinforzi = [];
    return m;
  }

  // c10 — l'Occhio: l'Arcangelo
  function c10() {
    var m = new Mappa({ id: 'c10', palette: 'oltre', musica: 'combat', rinfTipi: [] });
    m.vuoto(2, 15, 12, 6, 'chapel');
    m.vuoto(14, 17, 6, 2);
    m.vuoto(20, 2, 34, 32, 'chapel');
    m.spawn = { x: 4, y: 18 };
    m.ps([[6, 15], [12, 20]], 'stele');
    m.ps([[23, 5], [51, 5], [23, 31], [51, 31]], 'stele');
    m.o(3, 16, 'razione');
    m.n(37, 17, 'arcangelo', { tag: 'boss', angle: Math.PI, arena: [20, 2, 34, 32] });
    m.t(22, 18, 70, 'boss');
    m.rinforzi = [];
    return m;
  }

  GK.mappe = {
    W: W, H: H, Mappa: Mappa,
    MAPPE: { c1: c1, c2: c2, s1: s1, c3: c3, c4: c4, s2: s2, c5: c5, c6: c6, s3: s3, c7: c7, c8: c8, s4: s4, c9: c9, c10: c10 },
  };
}(window.GK));
