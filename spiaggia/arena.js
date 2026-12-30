/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   IL MINIGIOCO: LE SAGOME

   Si gioca sulla stessa sabbia, ma con la visuale chiusa addosso:
   dal buio arriva di tutto — ombre, ragni, lumache, occhi — e in mano
   hai una spada. Non devi solo resistere: devi tagliarli.

   Quattro famiglie, quattro modi di muoversi:
     ombra   ti segue, si ferma un attimo, si tira indietro e AFFONDA
     ragno   zigzag, velocissimo, e da vicino salta; due colpi e cade
     lumaca  lenta e durissima, lascia la bava che ti rallenta
     occhio  fluttua a mezza distanza, poi piomba addosso

   I quattro poteri agiscono qui, tutti con le stesse regole:
   dieci secondi accesi, venti secondi di ricarica.

   Ogni tanto una creatura, cadendo, lascia un cuore: raccoglierlo
   cura di un punto. Arriva più spesso quando la vita è agli
   sgoccioli, mai a vita piena.

   Chi muore resta morto. Ogni tavolo ha un numero chiuso di creature,
   divise in tre branchi: il prossimo arriva quando hai steso quello che
   c'è, o quando è passato troppo tempo. Stesi tutti, le candele si
   spengono in fretta e il guardiano arriva prima.
   In fondo a ogni tavolo c'è un GUARDIANO: al massimo quarantadue
   secondi di sagome, poi il boss del tavolo. Il tavolo si chiude quando cade
   lui, non quando scade il tempo.
   Nel tavolo della donna (la partita infinita) si gioca a ondate:
   ognuna ha un conto chiuso di creature più il suo guardiano. Stesa
   l'ultima, l'ondata è finita, la sabbia tira il fiato e ne arriva
   una più dura.
   ============================================================ */
(function (root) {
  "use strict";

  var SP = root.SPIAGGIA || (root.SPIAGGIA = {});

  var BOUNDS = { x0: 212, y0: 478, x1: 1388, y1: 846 };
  var PLAYER_R = 15;

  /* w/h = ingombro, r = raggio dei colpi, top = quanto è alta la figura
     (per la barra dei colpi e gli schizzi), hp = quanti colpi regge */
  var KINDS = {
    /* ── le ombre: le sagome di sempre ────────────────────────── */
    tall: { fam: "ombra", w: 30, h: 66, top: 70, spd: 104, r: 16, hp: 3, dmg: 1, eye: "#dfe9ff" },
    wide: { fam: "ombra", w: 46, h: 44, top: 54, spd: 84, r: 20, hp: 4, dmg: 1, eye: "#ffd9c0" },
    small: { fam: "ombra", w: 20, h: 38, top: 46, spd: 138, r: 11, hp: 2, dmg: 1, eye: "#c9f2ff" },
    /* ── i ragni ─────────────────────────────────────────────── */
    spider: { fam: "ragno", w: 34, h: 22, top: 42, spd: 172, r: 15, hp: 2, dmg: 1, eye: "#ff6a4a" },
    /* ── le lumache ──────────────────────────────────────────── */
    snail: { fam: "lumaca", w: 54, h: 32, top: 70, spd: 54, r: 22, hp: 6, dmg: 1, eye: "#b6f0a8" },
    /* ── gli occhi ───────────────────────────────────────────── */
    eye: { fam: "occhio", w: 40, h: 40, top: 86, spd: 92, r: 19, hp: 5, dmg: 1, eye: "#ff3a2a" }
  };

  /* ogni tavolo ha la sua mescolanza: nessun tipo manca mai del tutto,
     ma il tavolo dell'occhio è pieno di occhi, quello dello scudo di
     lumache, e così via */
  var MIXES = {
    time: ["tall", "small", "wide", "spider", "small", "snail", "eye"],
    warp: ["spider", "spider", "small", "eye", "tall", "wide", "snail"],
    love: ["eye", "eye", "tall", "small", "spider", "wide", "snail"],
    shield: ["snail", "snail", "wide", "tall", "spider", "eye", "small"]
  };

  var MIX_DEFAULT = ["tall", "small", "wide", "spider", "snail", "eye"];

  /* ============================================================
     I GUARDIANI — quattro boss, uno per tavolo
     Sono creature normali con k.boss: più grandi (k.s, il disegno
     scala tutto attorno ai piedi), più dure (k.hp), più pesanti
     (k.dmg) e con un gesto loro (k.skill) ogni k.skillEvery secondi.
     Sotto metà vita si arrabbiano: il gesto torna più spesso.
     ============================================================ */
  var BOSSES = {
    custode: {
      boss: true, nome: "IL CUSTODE DEL TAVOLO", sigla: "custode",
      fam: "ombra", s: 2.5, w: 30, h: 66, top: 70,
      spd: 80, r: 36, hp: 38, dmg: 2, eye: "#ffe9c4",
      skill: "blink", skillEvery: 4.8, adds: "tall", addMax: 2
    },
    tessitore: {
      boss: true, nome: "IL TESSITORE", sigla: "tessitore",
      fam: "ragno", s: 2.3, w: 34, h: 22, top: 42,
      spd: 156, r: 32, hp: 46, dmg: 2, eye: "#ff6a4a",
      skill: "spawn", skillEvery: 3.4, adds: "spider", addMax: 4
    },
    occhione: {
      boss: true, nome: "L'OCCHIO CHE NON DORME", sigla: "occhione",
      fam: "occhio", s: 2.4, w: 40, h: 40, top: 86,
      spd: 80, r: 36, hp: 40, dmg: 2, eye: "#ff3a2a",
      skill: "charge", skillEvery: 4.2, adds: "eye", addMax: 2
    },
    madre: {
      boss: true, nome: "LA MADRE DELLE LUMACHE", sigla: "madre",
      fam: "lumaca", s: 2.6, w: 54, h: 32, top: 70,
      spd: 78, r: 44, hp: 66, dmg: 2, eye: "#b6f0a8",
      skill: "web", skillEvery: 3.0, adds: "snail", addMax: 2
    }
  };

  /* il guardiano di ogni tavolo... */
  var TABLE_BOSS = { time: "custode", warp: "tessitore", love: "occhione", shield: "madre" };
  /* ...e l'ordine in cui si presentano nel tavolo della donna */
  var BOSS_CYCLE = ["custode", "tessitore", "occhione", "madre"];

  /* i branchi di ogni tavolo: quante creature arrivano, e in quante volte */
  var BRANCHI = { time: [3, 3, 4], warp: [4, 4, 4], love: [4, 4, 5], shield: [5, 5, 5] };
  var BRANCO_OGNI = 8;   /* secondi: oltre questi il branco dopo arriva comunque */

  /* LA VELOCITÀ. Tu cammini a TU pixel al secondo; le creature vanno da un
     quarto a tre quarti di te (spd qui sopra), quindi camminando si scappa ma
     non basta girare in tondo: da vicino affondano. Ogni tavolo è un po' più
     svelto di quello prima (PASSO), e verso la fine tutti accelerano (furia).
     Per rendere il gioco più facile o più difficile si toccano questi numeri
     e si riprova con node tools/prova-spiaggia.mjs. */
  var TU = 230;
  var PASSO = { time: 0.96, warp: 1.08, love: 1.15, shield: 1.30 };
  /* l'affondo: da quanto lontano, quanto ci pensa, quanto dura, a che velocità,
     e quanto resta senza fiato dopo (è il momento di colpire) */
  var AFFONDI = {
    tall: { da: 158, mira: 0.46, dura: 0.27, v: 440, fiato: 0.6 },
    wide: { da: 140, mira: 0.56, dura: 0.32, v: 380, fiato: 0.75 },
    small: { da: 150, mira: 0.34, dura: 0.24, v: 470, fiato: 0.5 },
    spider: { da: 172, mira: 0.30, dura: 0.27, v: 530, fiato: 0.5 },
    custode: { da: 220, mira: 0.62, dura: 0.32, v: 480, fiato: 1.0 },
    tessitore: { da: 240, mira: 0.40, dura: 0.34, v: 560, fiato: 0.7 }
  };
  var PRESA_BOSS = 4;   /* secondi: tanto regge un guardiano al tempo fermo o all'amore, poi si libera */

  var INFINITE = "infinito";

  function rnd(n) {
    return SP.Beach && SP.Beach.rnd ? SP.Beach.rnd(n) : Math.random();
  }

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  /* il suono è un di più: se manca, il gioco funziona lo stesso */
  function sfx(name) {
    if (SP.Sound) SP.Sound.play(name);
  }

  function dist(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /* ============================================================
     L'ARENA
     ============================================================ */
  function Arena(powerId, opts) {
    this.reset(powerId, opts);
  }

  Arena.prototype.reset = function (powerId, opts) {
    this.powerId = powerId || "time";
    /* il tavolo della donna: ondate senza fine, un guardiano per ondata */
    this.endless = !!(opts && opts.endless) || this.powerId === INFINITE;
    this.player = {
      x: 800, y: 700, hp: 6, maxHp: 6,
      invuln: 0, face: 1, walk: 0, moving: false,
      hurt: 0, boost: 0,
      /* la spada: atkCd = quando puoi menare di nuovo,
         swing = quanto resta del fendente in corso */
      atkCd: 0, swing: 0, swingA: 0, swingD: 0.2, verso: 1, giro: false,
      /* la catena: tre colpi di fila, il terzo gira tutto attorno */
      catena: 0, catenaT: 0,
      /* lo scatto: un passo lungo, e mentre lo fai non ti prendono */
      scatto: 0, scCd: 0, sx: 1, sy: 0, scia: []
    };
    this.enemies = [];
    this.t = 0;
    this.spawnT = 0.35;
    this.goal = 42;
    this.phase = "fight";
    this.endT = 0;
    this.rings = [];
    this.hearts = [];
    this.bits = [];
    this.macchie = [];
    this.anime = [];
    this.fermo = 0;      /* il colpo pesa: un attimo in cui tutto si blocca */
    this.candele = [];
    this.slime = [];
    /* i cuori veri, quelli che curano: uno ogni tanto, e solo
       quando la vita non è piena */
    this.drops = [];
    this.dropChance = 0.18;
    this.flash = 0;
    this.shake = 0;
    this.kills = 0;
    this.survived = false;

    /* il guardiano del tavolo, e le ondate del tavolo della donna */
    this.boss = null;
    this.bossT = 0;
    this.bossDone = false;
    this.bossSeen = false;
    this.wave = 0;
    this.bossKills = 0;

    /* l'ondata: un conto chiuso di creature, più il suo guardiano.
       totale = quante ne vanno stese, restano = quante mancano,
       gia = quante ne sono già arrivate, gap = la pausa fra due */
    this.waveTotal = 0;
    this.waveLeft = 0;
    this.waveForth = 0;
    this.waveGap = 0;

    /* non si comincia in due: la spiaggia è già piena */
    if (this.endless) {
      this.startWave(1);
    } else {
      this.branchi = (BRANCHI[this.powerId] || BRANCHI.time).slice();
      this.totale = this.branchi.reduce(function (a, b) { return a + b; }, 0);
      this.stesi = 0;
      this.brancoT = 0;
      this.branco();
      this.piantaCandele(Math.round(this.goal));
    }
  };

  /* ------------------------------------------------------------
     LE CANDELE — il cerchio attorno al tavolo è anche il tempo:
     se ne spegne una al secondo, e al buio arriva il guardiano. Da
     lì in poi le candele accese sono i colpi che gli restano. Al
     tavolo della donna ogni candela è una creatura dell'ondata.
     ------------------------------------------------------------ */
  Arena.prototype.piantaCandele = function (n) {
    this.candele = [];
    for (var i = 0; i < n; i++) {
      var a = -1.5708 + (i + 0.5) / n * 6.2832, c = Math.cos(a), s = Math.sin(a);
      this.candele.push({
        x: 800 + 636 * (c < 0 ? -1 : 1) * Math.pow(Math.abs(c), 0.62),
        y: 656 + 214 * (s < 0 ? -1 : 1) * Math.pow(Math.abs(s), 0.62),
        h: 7 + rnd(i * 7 + 3) * 9, on: 1, spenta: 9, seed: rnd(i + 9) * 9
      });
    }
  };

  Arena.prototype.stepCandele = function (dt) {
    var n = this.candele.length, vive, i, c, on;
    if (!n) return;
    if (this.endless) vive = this.waveGap > 0 ? n : this.waveLeft + (this.bossDone ? 0 : 1);
    else if (this.phase === "boss") vive = this.boss ? Math.ceil(n * this.boss.hp / this.boss.maxHp) : 0;
    else if (this.phase === "won") vive = n;
    else vive = Math.ceil(this.goal - this.t);
    for (i = 0; i < n; i++) {
      c = this.candele[i]; on = i < vive ? 1 : 0;
      if (c.on > 0.5 && !on) c.spenta = 0;
      c.on += (on - c.on) * Math.min(1, dt * 9); c.spenta += dt;
    }
  };

  /* il branco dopo: arrivano insieme, e quando sono morti sono morti */
  Arena.prototype.branco = function () {
    var n = this.branchi.shift() || 0;
    for (var i = 0; i < n; i++) this.spawn().spawnT = 0.7 + i * 0.35;
    this.brancoT = 0;
    return n;
  };
  Arena.prototype.stepBranchi = function (dt) {
    var vivi = 0, i;
    for (i = 0; i < this.enemies.length; i++) if (!this.enemies[i].addOf && !this.enemies[i].boss) vivi++;
    this.brancoT += dt;
    if (this.branchi.length) {
      if ((vivi <= 0 && this.brancoT > 1.2) || (vivi <= 1 && this.brancoT > 2.6) || this.brancoT > BRANCO_OGNI) this.branco();
    } else if (vivi === 0 && this.phase === "fight" && this.brancoT > 0.8) {
      /* non c'è più nessuno: il tempo corre, le candele cadono una dopo l'altra */
      this.t = Math.min(this.goal, this.t + dt * 11);
    }
  };

  /* ============================================================
     CHI ARRIVA — la mescolanza dipende dal tavolo
     ============================================================ */
  Arena.prototype.mix = function () {
    return MIXES[this.powerId] || MIX_DEFAULT;
  };

  Arena.prototype.pickKind = function () {
    var mix = this.mix();
    return mix[Math.floor(Math.random() * mix.length)];
  };

  /* ============================================================
     LA SPADA
     Un fendente ad arco verso il punto che guardi (il mouse, o la
     faccia se giochi coi soli tasti). Colpisce tutto quello che
     passa nell'arco, non solo il primo.
     ============================================================ */
  /* si combatte nel tempo regolare e anche quando è arrivato il guardiano:
     la partita è "viva" in tutti e due i casi (nell'infinito la fase resta
     sempre "fight", a cambiare è solo l'ondata) */
  Arena.prototype.live = function () {
    return this.phase === "fight" || this.phase === "boss";
  };

  Arena.prototype.attack = function (point, powers) {
    var p = this.player;
    if (!this.live()) return;
    /* se premi un attimo prima, il colpo parte appena può */
    if (p.atkCd > 0) { if (p.atkCd < 0.14) p.prenota = true; return; }
    p.prenota = false;

    var shielded = !!(powers && powers.isShielded && powers.isShielded());
    var aim;

    if (point && point.inside) {
      aim = Math.atan2(point.y - (p.y - 34), point.x - p.x);
    } else {
      aim = p.face > 0 ? 0.28 : Math.PI - 0.28;
    }

    p.catena = p.catenaT > 0 ? (p.catena + 1) % 3 : 0;
    p.catenaT = 0.62;
    p.giro = p.catena === 2;
    p.swingD = p.giro ? 0.3 : 0.2;
    p.atkCd = p.giro ? 0.48 : (shielded ? 0.24 : 0.29);
    p.swing = p.swingD;
    p.swingA = aim;
    p.verso = p.catena === 1 ? -1 : 1;
    p.face = Math.cos(aim) >= 0 ? 1 : -1;

    /* il fendente: solo aria, e solo se il colpo parte davvero */
    sfx("swing");

    var reach = p.giro ? 126 : 104;
    var arc = p.giro ? 3.1416 : 1.24;
    var dmg = shielded ? 3 : 2;
    var i, e, d, a, diff, hit = 0, spinta = p.giro ? 1.9 : 1;

    for (i = this.enemies.length - 1; i >= 0; i--) {
      e = this.enemies[i];
      /* l'ondata può chiudersi a metà fendente e spazzare via il
         resto: quello che non c'è più si salta */
      if (!e) continue;
      d = dist(e.x, e.y, p.x, p.y);
      if (d > reach + e.k.r) continue;
      a = Math.atan2(e.y - p.y, e.x - p.x);
      diff = a - aim;
      while (diff > 3.1416) diff -= 6.2832;
      while (diff < -3.1416) diff += 6.2832;
      if (Math.abs(diff) > arc) continue;

      hit++;
      this.scintille(e.x, e.y - Math.min(60, e.k.top * 0.5 * ((e.k.boss && e.k.s) || 1)), a, p.giro ? 7 : 5);
      if (this.hitEnemy(e, dmg)) {
        if (this.enemies[i] === e) this.enemies.splice(i, 1);
      } else {
        /* la botta li manda indietro scivolando, non di scatto */
        var peso = e.k.boss ? 0.18 : 1;
        e.bx = (e.bx || 0) + Math.cos(a) * 250 * spinta * peso;
        e.by = (e.by || 0) + Math.sin(a) * 180 * spinta * peso;
        e.hitCd = Math.max(e.hitCd, 0.4);
        /* colpito mentre prende la mira: ci deve ripensare (i guardiani no) */
        if (!e.k.boss && e.mira > 0) { e.mira = 0; e.affonda = 0.9; }
      }
    }

    if (hit) { this.shake = Math.max(this.shake, p.giro ? 0.6 : 0.35); this.fermo = p.giro ? 0.05 : 0.03; }
  };

  Arena.prototype.scintille = function (x, y, a, n) {
    for (var i = 0; i < n; i++) {
      var v = 180 + Math.random() * 320, b = a + (Math.random() - 0.5) * 1.5;
      this.bits.push({ tipo: 1, x: x, y: y, vx: Math.cos(b) * v, vy: Math.sin(b) * v - 60, life: 0.16 + Math.random() * 0.16, max: 0.3, col: "#e6f0ff" });
    }
  };

  /* ------------------------------------------------------------
     LO SCATTO — maiusc (o il tasto del telefono): un passo lungo
     dove stai andando. Finché dura non ti prende nessuno.
     ------------------------------------------------------------ */
  Arena.prototype.scatta = function (input) {
    var p = this.player;
    if (!this.live() || p.scCd > 0) return false;
    var mx = input.ax || (input.right ? 1 : 0) - (input.left ? 1 : 0), my = input.ay || (input.down ? 1 : 0) - (input.up ? 1 : 0);
    if (!mx && !my) mx = p.face;
    var n = Math.sqrt(mx * mx + my * my);
    p.sx = mx / n; p.sy = my / n; p.scatto = 0.18; p.scCd = 0.8;
    p.invuln = Math.max(p.invuln, 0.24); p.scia = [];
    if (mx) p.face = mx > 0 ? 1 : -1;
    this.sbuffo(p.x, p.y, 9);
    sfx("swing");
    return true;
  };

  /* la sabbia che si alza */
  Arena.prototype.sbuffo = function (x, y, n) {
    for (var i = 0; i < n; i++) this.bits.push({ tipo: 2, x: x + (Math.random() - 0.5) * 16, y: y - 2, vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 60, life: 0.35 + Math.random() * 0.35, max: 0.7, r: 3 + Math.random() * 5 });
  };

  /* un colpo andato a segno: ritorna true se la creatura cade */
  Arena.prototype.hitEnemy = function (e, dmg) {
    e.hp -= dmg;
    e.hitT = 0.16;
    if (e.hp > 0) {
      sfx("hit");
      return false;
    }
    this.kills++;
    this.killFx(e);
    if (e.k.boss) {
      this.bossDown(e);
    } else {
      /* il conto dell'ondata: solo le creature chiamate dall'ondata,
         non quelle al seguito di un guardiano */
      if (this.endless && !e.addOf && this.waveLeft > 0) this.waveLeft--;
      if (!e.addOf) this.stesi = (this.stesi || 0) + 1;
      this.dropHeart(e);
      this.checkWave();
    }
    sfx("kill");
    return true;
  };

  /* ------------------------------------------------------------
     I CUORI CHE RESTANO
     Ogni tanto una creatura, cadendo, lascia un cuore. Non succede
     quasi mai a vita piena, succede più spesso quando sei agli
     sgoccioli: la spiaggia è gentile solo con chi sta perdendo.
     ------------------------------------------------------------ */
  Arena.prototype.dropHeart = function (e) {
    var p = this.player;
    if (p.hp >= p.maxHp) return null;
    if (this.drops.length >= 3) return null;

    var chance = p.hp <= 2 ? this.dropChance * 1.9 : this.dropChance;
    if (Math.random() > chance) return null;

    var d = {
      x: e.x,
      y: e.y - e.k.top * 0.5,
      vx: (Math.random() - 0.5) * 34,
      vy: -64,
      seed: Math.random() * 6.2832,
      life: 13,
      max: 13,
      t: 0
    };
    this.drops.push(d);
    return d;
  };

  Arena.prototype.killFx = function (e) {
    var S = (e.k.boss && e.k.s) || 1;
    var col = e.k.fam === "occhio" ? "#ff7a62"
      : e.k.fam === "ragno" ? "#cdd8e6"
      : e.k.fam === "lumaca" ? "#a8e08c" : "#9fb4d6";
    var y = e.y - e.k.top * 0.5 * S, i, n = e.k.boss ? 46 : 15;
    this.rings.push({ x: e.x, y: e.y - 4, r: 6, life: 0.42, max: 0.42, col: col });
    /* si disfa in inchiostro: le gocce cadono, e la sabbia le beve */
    for (i = 0; i < n; i++) {
      this.bits.push({
        tipo: 0, x: e.x + (Math.random() - 0.5) * e.k.w * S * 0.8, y: y + (Math.random() - 0.5) * e.k.top * S * 0.7,
        vx: (Math.random() - 0.5) * 260,
        vy: -60 - Math.random() * 230,
        terra: e.y + (Math.random() - 0.5) * 18,
        r: 1.6 + Math.random() * 4.2 * Math.sqrt(S),
        life: 0.6 + Math.random() * 0.5,
        max: 1.1,
        col: i % 5 === 0 ? col : "#08080e"
      });
    }
    this.macchie.push({ x: e.x, y: e.y, r: e.k.w * 0.55 * S, life: 10, max: 10, seed: e.seed || 0 });
    if (this.macchie.length > 40) this.macchie.shift();
    /* e qualcosa di chiaro se ne va in alto */
    this.anime.push({ x: e.x, y: y, life: 1.5, max: 1.5, s: S, seed: e.seed || 0 });
  };

  Arena.prototype.inside = function (x, y, pad) {
    pad = pad || 0;
    return x >= BOUNDS.x0 + pad && x <= BOUNDS.x1 - pad &&
      y >= BOUNDS.y0 + pad && y <= BOUNDS.y1 - pad;
  };

  Arena.prototype.safeSpot = function () {
    var p = this.player, tries = 0;
    while (tries++ < 40) {
      var x = BOUNDS.x0 + 70 + Math.random() * (BOUNDS.x1 - BOUNDS.x0 - 140);
      var y = BOUNDS.y0 + 70 + Math.random() * (BOUNDS.y1 - BOUNDS.y0 - 140);
      var ok = true;
      for (var i = 0; i < this.enemies.length; i++) {
        if (dist(x, y, this.enemies[i].x, this.enemies[i].y) < 210) { ok = false; break; }
      }
      if (ok) return { x: x, y: y };
    }
    return { x: 800, y: 700 };
  };

  /* ============================================================
     IL SALTO — lo chiama il sistema dei poteri
     ============================================================ */
  Arena.prototype.teleport = function (point) {
    var p = this.player;
    var tx, ty;

    if (point && point.inside && this.inside(point.x, point.y, 40)) {
      tx = point.x;
      ty = point.y;
    } else {
      var spot = this.safeSpot();
      tx = spot.x;
      ty = spot.y;
    }

    /* non atterrare dentro una sagoma */
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      var d = dist(tx, ty, e.x, e.y);
      if (d < 70) {
        var a = Math.atan2(ty - e.y, tx - e.x) || 0.7;
        tx += Math.cos(a) * (72 - d);
        ty += Math.sin(a) * (72 - d);
      }
    }

    tx = clamp(tx, BOUNDS.x0 + 30, BOUNDS.x1 - 30);
    ty = clamp(ty, BOUNDS.y0 + 30, BOUNDS.y1 - 30);

    this.rings.push({ x: p.x, y: p.y - 16, r: 8, life: 0.55, max: 0.55, col: "#b48cff" });
    p.x = tx;
    p.y = ty;
    this.rings.push({ x: tx, y: ty - 16, r: 10, life: 0.5, max: 0.5, col: "#d9c2ff" });
    p.invuln = Math.max(p.invuln, 0.45);
  };

  /* ============================================================
     LE SAGOME ARRIVANO DAL BORDO DEL BUIO
     ============================================================ */
  Arena.prototype.spawn = function () {
    return this.spawnKind(this.pickKind());
  };

  /* una sola creatura di un tipo deciso: serve al caso normale e ai
     guardiani, che si chiamano dietro qualcuno */
  Arena.prototype.spawnKind = function (key) {
    var k = KINDS[key] || KINDS.tall;
    var side = Math.floor(Math.random() * 4);
    var m = 30;
    var x, y;

    if (side === 0) {
      x = BOUNDS.x0 - m;
      y = BOUNDS.y0 + Math.random() * (BOUNDS.y1 - BOUNDS.y0);
    } else if (side === 1) {
      x = BOUNDS.x1 + m;
      y = BOUNDS.y0 + Math.random() * (BOUNDS.y1 - BOUNDS.y0);
    } else if (side === 2) {
      x = BOUNDS.x0 + Math.random() * (BOUNDS.x1 - BOUNDS.x0);
      y = BOUNDS.y0 - m;
    } else {
      x = BOUNDS.x0 + Math.random() * (BOUNDS.x1 - BOUNDS.x0);
      y = BOUNDS.y1 + m;
    }

    var e = {
      x: x, y: y, kind: key, k: k,
      hp: k.hp, maxHp: k.hp,
      seed: Math.random() * 6.2832,
      hitCd: 0.6,
      orbit: Math.random() * 6.2832,
      orbitDir: Math.random() < 0.5 ? -1 : 1,
      spawnT: 0.7,
      hitT: 0, fly: 0,
      dashT: 1.2 + Math.random() * 2,
      dashing: 0,
      slimeT: 0.2 + Math.random() * 0.4,
      frozen: false
    };
    this.enemies.push(e);
    return e;
  };

  /* ============================================================
     I GUARDIANI
     Arrivano dal bordo del buio, grossi, e non se ne vanno da soli.
     ============================================================ */
  Arena.prototype.bossKey = function () {
    if (this.endless) return BOSS_CYCLE[(this.wave - 1) % BOSS_CYCLE.length];
    return TABLE_BOSS[this.powerId] || "custode";
  };

  Arena.prototype.spawnBoss = function (key) {
    key = key || this.bossKey();
    var k = BOSSES[key];
    if (!k) return null;

    var p = this.player;
    var fromLeft = p.x > (BOUNDS.x0 + BOUNDS.x1) / 2;
    /* nell'infinito ogni ondata lo fa più duro */
    var hp = k.hp + (this.endless ? (this.wave - 1) * 4 : 0);

    var e = {
      x: fromLeft ? BOUNDS.x0 - 40 : BOUNDS.x1 + 40,
      y: BOUNDS.y0 + 100 + Math.random() * (BOUNDS.y1 - BOUNDS.y0 - 160),
      kind: key, k: k, boss: true,
      hp: hp, maxHp: hp,
      seed: Math.random() * 6.2832,
      hitCd: 1.4,
      orbit: Math.random() * 6.2832,
      orbitDir: Math.random() < 0.5 ? -1 : 1,
      spawnT: 1.1,
      hitT: 0, fly: 0,
      dashT: 1.4 + Math.random(),
      dashing: 0,
      slimeT: 0.5,
      frozen: false,
      skillT: k.skillEvery * (this.endless
        ? Math.max(0.55, 1 - (this.wave - 1) * 0.05)
        : 1),
      enraged: false,
      roar: 1.4
    };

    this.enemies.push(e);
    this.boss = e;
    this.bossT = 0;
    if (this.endless) this.bossSeen = true;
    this.shake = Math.max(this.shake, 0.9);
    this.flash = Math.max(this.flash, 0.4);
    this.rings.push({ x: e.x, y: e.y - 20, r: 30, life: 0.9, max: 0.9, col: "#ffd166" });
    sfx("power");
    return e;
  };

  /* il gesto del guardiano, ogni k.skillEvery secondi */
  Arena.prototype.bossSkill = function (e) {
    var k = e.k;
    var p = this.player;
    var i, a;

    if (k.skill === "blink") {
      /* il custode non corre: si scioglie e riappare addosso */
      a = Math.random() * 6.2832;
      var tx = clamp(p.x + Math.cos(a) * 132, BOUNDS.x0 + 70, BOUNDS.x1 - 70);
      var ty = clamp(p.y + Math.sin(a) * 104, BOUNDS.y0 + 70, BOUNDS.y1 - 70);
      this.rings.push({ x: e.x, y: e.y - 24, r: 18, life: 0.6, max: 0.6, col: "#c9d6ee" });
      this.sbuffo(e.x, e.y, 14);
      e.x = tx;
      e.y = ty;
      e.hitCd = Math.max(e.hitCd, 0.9);   /* arriva, e un attimo ti lascia */
      this.sbuffo(e.x, e.y, 14);
      this.rings.push({ x: e.x, y: e.y - 24, r: 24, life: 0.6, max: 0.6, col: "#ffffff" });
      sfx("power");
    } else if (k.skill === "charge") {
      /* l'occhio chiude la palpebra e piomba */
      e.dashT = 0.6;
      e.lungo = 1.15;
      this.shake = Math.max(this.shake, 0.4);
      sfx("swing");
    } else if (k.skill === "web") {
      /* la madre fila una ragnatela di bava tutto attorno */
      for (i = 0; i < 7; i++) {
        a = (i / 7) * 6.2832 + Math.random() * 0.35;
        this.slime.push({
          x: clamp(e.x + Math.cos(a) * (74 + Math.random() * 92), BOUNDS.x0 + 12, BOUNDS.x1 - 12),
          y: clamp(e.y + Math.sin(a) * (54 + Math.random() * 62), BOUNDS.y0 + 12, BOUNDS.y1 - 12),
          r: 17 + Math.random() * 11,
          life: 9, max: 9
        });
      }
      sfx("block");
    }

    /* e comunque chiama qualcuno: un guardiano non è mai solo */
    this.bossAdds(e);
  };

  Arena.prototype.bossAdds = function (e) {
    var k = e.k;
    var i;
    /* ne chiama al massimo addMax in tutta la partita: chi muore non torna */
    if ((e.chiamati || 0) >= k.addMax) return;
    for (i = 0; i < 1; i++) {
      e.chiamati = (e.chiamati || 0) + 1;
      var child = this.spawnKind(k.adds);
      if (!child) continue;
      child.x = clamp(e.x + (Math.random() - 0.5) * 150, BOUNDS.x0 + 24, BOUNDS.x1 - 24);
      child.y = clamp(e.y + (Math.random() - 0.5) * 110, BOUNDS.y0 + 24, BOUNDS.y1 - 24);
      child.spawnT = 0.5;
      child.addOf = e;
    }
    sfx("ui");
  };

  /* il guardiano cade: nel tavolo si chiude il conto; nell'infinito
     è l'ultimo ostacolo dell'ondata, e se il conto è già chiuso
     l'ondata finisce qui */
  Arena.prototype.bossDown = function (e) {
    if (this.boss === e) this.boss = null;
    this.bossKills++;
    this.shake = 1;
    this.flash = Math.max(this.flash, 0.7);

    var col = e.k.fam === "occhio" ? "#ff7a62"
      : e.k.fam === "ragno" ? "#cdd8e6"
        : e.k.fam === "lumaca" ? "#a8e08c" : "#9fb4d6";
    this.rings.push({ x: e.x, y: e.y - 24, r: 20, life: 1, max: 1, col: "#ffe9c4" });
    for (var i = 0; i < 26; i++) {
      this.bits.push({
        x: e.x + (Math.random() - 0.5) * 50,
        y: e.y - 30 - Math.random() * 50,
        vx: (Math.random() - 0.5) * 420,
        vy: -120 - Math.random() * 320,
        r: 2 + Math.random() * 4, terra: e.y + (Math.random() - 0.5) * 30,
        life: 0.6 + Math.random() * 0.7,
        max: 1.3,
        col: Math.random() < 0.4 ? "#ffe9c4" : col
      });
    }

    sfx("win");

    if (this.endless) {
      /* un'ondata vinta restituisce un cuore: si resta in piedi */
      if (this.player.hp < this.player.maxHp) this.player.hp++;
      /* il guardiano dell'ondata è caduto: non ne arrivano altri
         finché l'ondata non si chiude */
      this.bossDone = true;
      this.checkWave();
    } else {
      /* caduto lui, gli altri si disfano dove sono */
      for (i = 0; i < this.enemies.length; i++) if (this.enemies[i] !== e) this.killFx(this.enemies[i]);
      this.enemies.length = 0;
      this.phase = "won";
      this.endT = 2.6;
    }
  };

  /* ============================================================
     LE ONDATE DEL TAVOLO DELLA DONNA
     Un'ondata non è un cronometro: è un conto chiuso. Arrivano tot
     creature, una alla volta, e il guardiano dell'ondata. Stesa
     l'ultima — guardiano compreso — l'ondata è finita: la sabbia si
     svuota, tira il fiato tre secondi, e ne arriva una più dura.
     Più creature, guardiano più grosso, mano più veloce.
     ============================================================ */
  Arena.prototype.waveQuota = function (w) {
    return Math.min(24, 3 + w * 2);   /* 5, 7, 9, 11 … e mai più di 24 */
  };

  Arena.prototype.waveCap = function () {
    return Math.min(12, 4 + this.wave);   /* quante in campo insieme */
  };

  Arena.prototype.waveBossDelay = function (w) {
    return Math.max(7, 12 - (w - 1) * 0.5);
  };

  Arena.prototype.waveSpawnT = function (w) {
    return Math.max(0.45, 1.3 - (w - 1) * 0.07);
  };

  /* una creatura dell'ondata: si conta, e la prossima arriva prima */
  Arena.prototype.spawnWaveOne = function () {
    var e = this.spawn();
    if (!e) return null;
    this.waveForth++;
    this.spawnT = this.waveSpawnT(this.wave);
    return e;
  };

  Arena.prototype.startWave = function (w) {
    this.wave = w;
    this.waveTotal = this.waveQuota(w);
    this.waveLeft = this.waveTotal;
    this.waveForth = 0;
    this.waveGap = 0;
    this.boss = null;
    this.bossDone = false;
    this.bossSeen = false;
    this.bossT = this.waveBossDelay(w);
    this.spawnT = 0.2;

    /* se ne vedono tre, gli altri arrivano uno alla volta */
    var apri = Math.min(3, this.waveTotal);
    for (var i = 0; i < apri; i++) this.spawnWaveOne();
    this.piantaCandele(this.waveTotal + 1);

    if (w > 1) {
      this.flash = Math.max(this.flash, 0.35);
      this.rings.push({ x: 800, y: 636, r: 60, life: 1, max: 1, col: "#ffd166" });
      sfx("power");
    }
    return this.waveTotal;
  };

  /* il conto è chiuso? allora l'ondata è finita */
  Arena.prototype.checkWave = function () {
    if (!this.endless) return false;
    if (this.waveGap > 0) return false;
    if (this.waveLeft > 0) return false;
    if (this.boss) return false;
    /* e senza il guardiano dell'ondata l'ondata non si chiude:
       se non è ancora arrivato, si aspetta lui */
    if (!this.bossSeen) return false;

    /* quello che resta in piedi (le creature al seguito del
       guardiano) si scioglie con la sabbia */
    for (var i = this.enemies.length - 1; i >= 0; i--) {
      var e = this.enemies[i];
      this.rings.push({ x: e.x, y: e.y - 20, r: 12, life: 0.7, max: 0.7, col: "#ffd166" });
      this.killFx(e);
      this.enemies.splice(i, 1);
    }

    this.waveGap = 3.2;
    this.bossT = 0;
    this.spawnT = 0.2;
    /* la sabbia si ricompone: anche la bava se ne va */
    this.slime.length = 0;
    this.shake = Math.max(this.shake, 0.5);
    this.flash = Math.max(this.flash, 0.4);
    if (this.player.hp < this.player.maxHp) this.player.hp++;
    sfx("win");
    return true;
  };

  /* un passo delle ondate: la pausa, oppure il richiamo */
  Arena.prototype.stepWaves = function (dt) {
    if (this.waveGap > 0) {
      this.waveGap -= dt;
      if (this.waveGap <= 0) this.startWave(this.wave + 1);
      return;
    }

    this.spawnT -= dt;

    /* le creature del conto, finché ce ne sono da chiamare */
    if (this.waveForth < this.waveTotal &&
      this.enemies.length < this.waveCap() &&
      this.spawnT <= 0) {
      this.spawnWaveOne();
    }

    /* e il guardiano dell'ondata: uno solo, e sempre più in fretta */
    if (!this.boss && !this.bossDone) {
      this.bossT -= dt;
      /* il guardiano aspetta che la sabbia sia quasi vuota */
      if (this.bossT <= 0 || this.waveLeft <= 1) this.spawnBoss();
    }
  };

  /* un passo del guardiano: la rabbia, e il gesto che torna */
  Arena.prototype.bossTick = function (e, dt) {
    var k = e.k;
    e.roar = Math.max(0, (e.roar || 0) - dt);

    if (!e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      e.roar = 1.2;
      this.shake = Math.max(this.shake, 0.9);
      this.rings.push({ x: e.x, y: e.y - 30, r: 24, life: 0.8, max: 0.8, col: "#ff5c3c" });
      sfx("power");
    }

    e.skillT -= dt * (e.enraged ? 1.45 : 1);
    if (e.skillT <= 0) {
      e.skillT = k.skillEvery;
      this.bossSkill(e);
    }
  };

  /* nessuno passa attraverso nessuno: le creature si fanno largo a
     gomitate, e non entrano nemmeno addosso a te */
  Arena.prototype.scosta = function (dt, p) {
    var E = this.enemies, n = E.length, i, j, a, b, dx, dy, d, r, q, w;
    for (i = 0; i < n; i++) {
      a = E[i];
      if (a.spawnT > 0.35) continue;
      for (j = i + 1; j < n; j++) {
        b = E[j];
        if (b.spawnT > 0.35) continue;
        if ((a.k.fam === "occhio") !== (b.k.fam === "occhio")) continue;   /* chi vola sta più su */
        dx = b.x - a.x; dy = (b.y - a.y) * 1.9; r = (a.k.r + b.k.r) * 1.12; d = dx * dx + dy * dy;
        if (d >= r * r) continue;
        d = Math.sqrt(d) || 0.01; q = (r - d) * Math.min(1, dt * 12); w = a.k.boss ? 0.06 : b.k.boss ? 0.94 : 0.5;
        dx /= d; dy /= d * 1.9;
        if (!a.frozen || !b.frozen) { a.x -= dx * q * w; a.y -= dy * q * w; b.x += dx * q * (1 - w); b.y += dy * q * (1 - w); }
      }
      dx = a.x - p.x; dy = (a.y - p.y) * 1.7; r = a.k.r * 0.8 + 11; d = Math.sqrt(dx * dx + dy * dy) || 0.01;
      if (d < r && a.k.fam !== "occhio") { q = (r - d) * Math.min(1, dt * 16); if (!a.frozen) { a.x += dx / d * q; a.y += dy / d / 1.7 * q; } }
    }
  };

  /* ============================================================
     EFFETTI MINORI: anelli del salto, cuori dell'innamoramento
     ============================================================ */
  Arena.prototype.stepFx = function (dt) {
    var i;
    for (i = this.rings.length - 1; i >= 0; i--) {
      var r = this.rings[i];
      r.life -= dt;
      r.r += dt * 190;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (i = this.hearts.length - 1; i >= 0; i--) {
      var h = this.hearts[i];
      h.life -= dt;
      h.y -= dt * 34;
      h.x += Math.sin(h.life * 4 + h.seed) * dt * 16;
      if (h.life <= 0) this.hearts.splice(i, 1);
    }
    /* le schegge di chi cade sotto la spada */
    for (i = this.bits.length - 1; i >= 0; i--) {
      var b = this.bits[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.tipo === 2) { b.vx *= 0.94; b.vy *= 0.92; b.r += dt * 16; }
      else if (b.tipo === 1) { b.vy += 300 * dt; }
      else { b.vy += 760 * dt; b.vx *= 0.985; if (b.terra != null && b.y > b.terra && b.vy > 0) { b.y = b.terra; b.vy = 0; b.vx = 0; b.giu = true; } }
      if (b.life <= 0) this.bits.splice(i, 1);
    }
    for (i = this.macchie.length - 1; i >= 0; i--) if ((this.macchie[i].life -= dt) <= 0) this.macchie.splice(i, 1);
    for (i = this.anime.length - 1; i >= 0; i--) { var an = this.anime[i]; an.life -= dt; an.y -= dt * (46 + 26 * (1 - an.life / an.max)); an.x += Math.sin(an.life * 5 + an.seed) * dt * 22; if (an.life <= 0) this.anime.splice(i, 1); }
    this.stepCandele(dt);
    /* la bava delle lumache si asciuga, piano */
    for (i = this.slime.length - 1; i >= 0; i--) {
      var s = this.slime[i];
      s.life -= dt;
      if (s.life <= 0) this.slime.splice(i, 1);
    }
    /* i cuori caduti: prima cadono, poi galleggiano, poi spariscono */
    for (i = this.drops.length - 1; i >= 0; i--) {
      var dr = this.drops[i];
      dr.t += dt;
      dr.life -= dt;
      if (dr.t < 0.55) {
        dr.vy += 210 * dt;
        dr.y += dr.vy * dt;
        dr.x += dr.vx * dt;
      } else {
        dr.y += Math.sin(this.t * 2.2 + dr.seed) * 7 * dt;
        dr.x += Math.cos(this.t * 1.7 + dr.seed) * 5 * dt;
      }
      dr.x = clamp(dr.x, BOUNDS.x0 + 18, BOUNDS.x1 - 18);
      dr.y = clamp(dr.y, BOUNDS.y0 + 24, BOUNDS.y1 - 10);
      if (dr.life <= 0) this.drops.splice(i, 1);
    }
  };

  /* ============================================================
     UN PASSO DI GIOCO
     Ritorna "won" / "lost" una volta sola, quando il round chiude.
     ============================================================ */
  Arena.prototype.update = function (dt, input, powers) {
    var p = this.player;
    var i, e;

    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.shake = Math.max(0, this.shake - dt * 5);
 
    /* il colpo pesa: per un paio di fotogrammi non si muove nessuno */
    if (this.fermo > 0) { this.fermo -= dt; return null; }
    this.stepFx(dt);

    if (this.phase === "won" || this.phase === "lost") {
      this.endT -= dt;
      if (this.endT <= 0) return this.phase;
      return null;
    }

    this.t += dt;

    /* --- il giocatore --- */
    /* i tasti dicono solo da che parte, la levetta del telefono anche quanto */
    var mx = input.ax || (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var my = input.ay || (input.down ? 1 : 0) - (input.up ? 1 : 0);
    /* la bava delle lumache rallenta il passo */
    var slow = 1;
    for (i = 0; i < this.slime.length; i++) {
      var sl = this.slime[i];
      if (dist(sl.x, sl.y, p.x, p.y) < sl.r + 10) { slow = 0.62; break; }
    }

    var spd = TU * slow;
    p.moving = !!(mx || my);
    if (p.scatto > 0) {
      p.scatto -= dt;
      p.scia.push({ x: p.x, y: p.y, t: 0.22 });
      p.x = clamp(p.x + p.sx * 760 * dt, BOUNDS.x0 + 26, BOUNDS.x1 - 26);
      p.y = clamp(p.y + p.sy * 600 * dt, BOUNDS.y0 + 26, BOUNDS.y1 - 18);
      p.walk += dt * 14;
    } else if (p.moving) {
      var inv = 1 / Math.max(1, Math.sqrt(mx * mx + my * my));
      p.x = clamp(p.x + mx * inv * spd * dt, BOUNDS.x0 + 26, BOUNDS.x1 - 26);
      p.y = clamp(p.y + my * inv * spd * dt, BOUNDS.y0 + 26, BOUNDS.y1 - 18);
      p.walk += dt * (slow < 1 ? 5.6 : 8.5);
      if (mx) p.face = mx > 0 ? 1 : -1;
    }
    p.invuln = Math.max(0, p.invuln - dt);
    p.hurt = Math.max(0, p.hurt - dt);
    p.atkCd = Math.max(0, p.atkCd - dt);
    p.swing = Math.max(0, p.swing - dt);
    p.catenaT = Math.max(0, p.catenaT - dt);
    p.scCd = Math.max(0, p.scCd - dt);
    for (i = p.scia.length - 1; i >= 0; i--) if ((p.scia[i].t -= dt) <= 0) p.scia.splice(i, 1);
    if (p.prenota && p.atkCd <= 0) this.attack(input.pointer, powers);

    /* --- i cuori caduti: raccoglierne uno cura di uno --- */
    for (i = this.drops.length - 1; i >= 0; i--) {
      var drop = this.drops[i];
      if (dist(drop.x, drop.y, p.x, p.y - 18) > 44) continue;
      p.hp = Math.min(p.maxHp, p.hp + 1);
      this.rings.push({ x: drop.x, y: drop.y, r: 8, life: 0.5, max: 0.5, col: "#ff5c4a" });
      this.drops.splice(i, 1);
      sfx("heart");
    }

    /* --- le creature --- */
    var frozen = powers.isFrozen();
    var charmed = powers.isCharmed();
    var phased = powers.isPhased();
    var shielded = powers.isShielded();
    /* adesso hai lo scatto e il colpo che gira: loro si fanno più svelti */
    var furia = this.endless ? 0.96 + Math.min(0.45, (this.wave - 1) * 0.04) : (PASSO[this.powerId] || 1) * (1 + 0.10 * Math.min(1, this.t / this.goal));

    /* pochi alla volta, e chi cade non torna.
       Nel tavolo della donna comanda l'ondata, non il cronometro. */
    if (this.endless) {
      this.stepWaves(dt);
    } else {
      if (this.phase === "fight") this.stepBranchi(dt);

      /* il guardiano del tavolo arriva quando il tempo è scaduto */
      if (this.phase === "fight" && this.t >= this.goal) {
        this.phase = "boss";
        this.spawnBoss();
      }
    }

    /* non si buttano tutti insieme: due alla volta, al primo tavolo uno, all'ultimo tre */
    var inAria = 0, posti = this.powerId === "time" ? 1 : this.powerId === "shield" ? 3 : this.endless ? 2 + Math.floor(this.wave / 6) : 2;
    for (i = 0; i < this.enemies.length; i++) if (this.enemies[i].mira > 0 || this.enemies[i].affondo > 0) inAria++;

    for (i = this.enemies.length - 1; i >= 0; i--) {
      e = this.enemies[i];
      var k = e.k;
      e.spawnT = Math.max(0, e.spawnT - dt);
      e.hitCd = Math.max(0, e.hitCd - dt);
      e.hitT = Math.max(0, e.hitT - dt);
      /* il guardiano non resta fermo (o innamorato) dieci secondi: dopo quattro si libera */
      if (k.boss) {
        if (!frozen && !charmed) { e.presa = 0; e.sciolto = false; }
        else if (!e.sciolto && (e.presa = (e.presa || 0) + dt) > PRESA_BOSS) {
          e.sciolto = true; e.roar = 1.2; this.shake = Math.max(this.shake, 0.8);
          this.rings.push({ x: e.x, y: e.y - 30, r: 24, life: 0.8, max: 0.8, col: "#ffffff" }); this.sbuffo(e.x, e.y, 16); sfx("power");
        }
        if (e.sciolto || !frozen && !charmed) this.bossTick(e, dt);
      }
      if (e.bx || e.by) { e.x += e.bx * dt; e.y += e.by * dt; var fr = Math.pow(0.0009, dt); e.bx *= fr; e.by *= fr; if (Math.abs(e.bx) + Math.abs(e.by) < 4) e.bx = e.by = 0; }

      if (frozen && !e.sciolto) {
        /* ferme dove sono: il tempo non passa per loro */
        e.frozen = true;
      } else if (charmed && !e.sciolto) {
        e.mira = e.affondo = 0;
        e.frozen = false;
        e.orbit += dt * 0.95 * e.orbitDir;
        var rad = 118 + 26 * Math.sin(this.t * 0.9 + e.seed);
        var tx = p.x + Math.cos(e.orbit) * rad;
        var ty = p.y + Math.sin(e.orbit) * rad * 0.62 - 6;
        e.x += (tx - e.x) * Math.min(1, dt * 2.8);
        e.y += (ty - e.y) * Math.min(1, dt * 2.8);
        if (Math.random() < dt * 0.85) {
          this.hearts.push({
            x: e.x + (Math.random() - 0.5) * 18,
            y: e.y - k.top - 8,
            life: 1.4, max: 1.4,
            seed: Math.random() * 6.2832
          });
        }
      } else {
        e.frozen = false;
        var ang = Math.atan2(p.y - e.y, p.x - e.x);
        var es = k.spd * (e.spawnT > 0 ? 0.35 : 1) * furia;
        var fam = k.fam;

        var AF = AFFONDI[k.sigla || e.kind], dv = AF ? dist(e.x, e.y, p.x, p.y) : 0;
        if (AF && e.affonda == null) e.affonda = 0.5 + Math.random() * 1.1;

        if (AF && e.affondo > 0) {
          /* l'affondo: dritto sulla riga scelta. Se ti sei spostato, ti passa accanto */
          e.affondo -= dt;
          e.x += Math.cos(e.dashA) * AF.v * dt; e.y += Math.sin(e.dashA) * AF.v * 0.84 * dt;
          if (e.affondo <= 0) { e.affondo = 0; e.fiato = AF.fiato; e.affonda = 1.1 + Math.random() * 1.3; }
        } else if (AF && e.mira > 0) {
          /* si tira indietro e ti guarda: la riga rossa dice dove andrà */
          e.mira -= dt; if (e.mira > 0.12) e.dashA = ang;
          e.x -= Math.cos(ang) * 26 * dt; e.y -= Math.sin(ang) * 20 * dt;
          if (e.mira <= 0) { e.mira = 0; e.affondo = AF.dura; this.sbuffo(e.x, e.y, 5); }
        } else if (AF && e.fiato > 0) {
          e.fiato -= dt; e.x += Math.cos(ang) * es * 0.2 * dt; e.y += Math.sin(ang) * es * 0.16 * dt;
        } else if (AF && (e.affonda -= dt) <= 0 && dv < AF.da && dv > k.r + 30 && e.spawnT <= 0 && inAria < posti) {
          e.mira = AF.mira; e.dashA = ang; inAria++;
        } else if (fam === "ragno") {
          /* zigzag: ti punta, ma corre di lato */
          var zig = Math.sin(this.t * 6.4 + e.seed) * 1.02;
          e.x += Math.cos(ang + zig) * es * dt;
          e.y += Math.sin(ang + zig) * es * 0.86 * dt;
        } else if (fam === "lumaca") {
          /* dritta, lenta, e dietro lascia la bava */
          e.x += Math.cos(ang) * es * dt;
          e.y += Math.sin(ang) * es * 0.8 * dt;
          e.slimeT -= dt;
          if (e.slimeT <= 0 && this.slime.length < 80) {
            this.slime.push({
              x: e.x, y: e.y + 3,
              r: 13 + Math.random() * 9,
              life: 7, max: 7
            });
            e.slimeT = 0.55;
          }
        } else if (fam === "occhio") {
          /* resta a mezza distanza, e ogni tanto piomba */
          var d0 = dist(e.x, e.y, p.x, p.y);
          e.dashT -= dt;
          /* prima di piombare si ferma, stringe la pupilla e sceglie una
             riga: se ti sposti da quella riga, ti manca */
          if (e.dashing <= 0 && e.dashT < 0.55 && e.dashT > 0) { e.prep = e.dashT; if (e.dashT > 0.16) e.dashA = Math.atan2(p.y - e.y, p.x - e.x); }
          else e.prep = 0;
          if (e.dashT <= 0) { e.dashT = 2.4 + Math.random() * 1.8; e.dashing = e.lungo || 0.6; e.lungo = 0; if (e.dashA == null) e.dashA = ang; }
          e.dashing = Math.max(0, e.dashing - dt);
          if (e.dashing > 0) {
            e.x += Math.cos(e.dashA) * es * 4 * dt;
            e.y += Math.sin(e.dashA) * es * 3.4 * dt;
          } else if (e.prep > 0) {
            e.x -= Math.cos(e.dashA) * es * 0.35 * dt;
            e.y -= Math.sin(e.dashA) * es * 0.3 * dt;
          } else if (d0 > 220) {
            e.x += Math.cos(ang) * es * dt;
            e.y += Math.sin(ang) * es * 0.8 * dt;
          } else if (d0 < 132) {
            e.x -= Math.cos(ang) * es * 0.85 * dt;
            e.y -= Math.sin(ang) * es * 0.7 * dt;
          } else {
            e.orbit += dt * 0.6 * e.orbitDir;
            e.x += Math.cos(e.orbit) * es * 0.55 * dt;
            e.y += Math.sin(e.orbit) * es * 0.42 * dt;
          }
          e.fly = 24 + Math.sin(this.t * 2.2 + e.seed) * 7;
        } else {
          /* ombre: ti seguono, esitando */
          var wob = Math.sin(this.t * 2.2 + e.seed) * 0.55;
          e.x += Math.cos(ang + wob) * es * dt;
          e.y += Math.sin(ang + wob) * es * 0.82 * dt;
        }

        var d = dist(e.x, e.y, p.x, p.y);
        if (d < k.r + PLAYER_R && e.hitCd <= 0 && p.invuln <= 0) {
          if (phased || shielded) {
            /* non fanno male: la pelle è altrove, o è dura */
            if (shielded) sfx("block");
            e.hitCd = 1.1;
            var push = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(push) * 34;
            e.y += Math.sin(push) * 25;
          } else {
            p.hp -= k.dmg;
            if (e.affondo > 0) { e.affondo = 0; e.fiato = AF ? AF.fiato : 0.5; e.affonda = 1.4; }   /* arrivato: si ferma, non ti passa dentro */
            p.invuln = 1.25;
            p.hurt = 0.55;
            this.flash = 1;
            this.shake = 1;
            e.hitCd = 1.7;
            sfx("hurt");
            var back = Math.atan2(e.y - p.y, e.x - p.x);
            e.x += Math.cos(back) * 52;
            e.y += Math.sin(back) * 38;
          }
        }
      }

      e.x = clamp(e.x, BOUNDS.x0 - 44, BOUNDS.x1 + 44);
      e.y = clamp(e.y, BOUNDS.y0 - 44, BOUNDS.y1 + 44);
    }

    this.scosta(dt, p);

    if (p.hp <= 0) {
      p.hp = 0;
      this.phase = "lost";
      this.endT = this.endless ? 2.8 : 2.3;
    }
    return null;
  };

  /* ============================================================
     DISEGNO DEL COMBATTIMENTO
     Le figure stanno in figure.js; qui c'è l'ordine: prima la sabbia
     (macchie, bava, anelli), poi tutti in piedi in ordine di
     profondità, candele comprese, poi quello che vola.
     ============================================================ */
  function candela(ctx, c, t, col) {
    var x = c.x, y = c.y, h = c.h;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(x, y, 7, 2.4, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "#4c463f";
    ctx.fillRect(x - 2.6, y - h, 5.2, h);
    ctx.fillStyle = "#8f877b";
    ctx.fillRect(x + 0.6, y - h, 2, h);
    ctx.fillRect(x - 3.8, y - h * 0.5, 1.8, h * 0.5);
    if (c.on > 0.04) {
      var f = c.on * (0.86 + 0.14 * Math.sin(t * 11 + c.seed * 7)), dx = Math.sin(t * 5 + c.seed * 3) * 0.9;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      var g = ctx.createRadialGradient(x, y - h - 4, 0, x, y - h - 4, 26);
      g.addColorStop(0, "rgba(" + col + "," + (0.34 * f).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - h - 4, 26, 0, 6.2832); ctx.fill();
      g = ctx.createRadialGradient(x, y + 1, 0, x, y + 1, 34);
      g.addColorStop(0, "rgba(" + col + "," + (0.16 * f).toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + col + ",0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y + 1, 34, 11, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#fff6e2";
      ctx.beginPath();
      ctx.moveTo(x + dx, y - h - 11 * f);
      ctx.quadraticCurveTo(x + 2.8, y - h - 3, x, y - h);
      ctx.quadraticCurveTo(x - 2.8, y - h - 3, x + dx, y - h - 11 * f);
      ctx.fill();
    } else if (c.spenta < 2.4) {
      /* il filo di fumo di quando si spegne */
      var k = c.spenta / 2.4;
      ctx.strokeStyle = "rgba(170,182,210," + (0.34 * (1 - k)).toFixed(3) + ")";
      ctx.lineWidth = 1 + k * 2;
      ctx.beginPath();
      ctx.moveTo(x, y - h);
      ctx.bezierCurveTo(x + 5 * Math.sin(t * 2 + c.seed), y - h - 14, x - 7 * Math.sin(t * 1.6 + c.seed), y - h - 26 - k * 12, x + 6 * Math.sin(t + c.seed), y - h - 34 - k * 30);
      ctx.stroke();
    }
  }

  /* le barre dei colpi, sopra le creature (il guardiano ha la sua,
     grande, nell'HUD) */
  Arena.prototype.drawBars = function (ctx) {
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.k.boss || e.spawnT > 0) continue;
      if (e.hp >= e.k.hp) continue;
      var w = Math.max(18, e.k.w * 0.8);
      var y = e.y - e.k.top - 14 - (e.k.fam === "occhio" ? 6 : 0);
      var f = Math.max(0, e.hp / e.k.hp);
      ctx.fillStyle = "rgba(2,3,8,0.75)";
      ctx.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 4);
      ctx.fillStyle = f > 0.5 ? "#d9dfee" : "#ff6a50";
      ctx.fillRect(e.x - w / 2, y, w * f, 2);
    }
  };

  Arena.prototype.draw = function (ctx, t, powers) {
    var p = this.player, F = SP.Figure, i, k;
    var gelo = powers.isFrozen(), amore = powers.isCharmed(), scudo = powers.isShielded(), salto = powers.isPhased();
    var st = { p: p, gelo: gelo, amore: amore };

    ctx.save();
    if (this.shake > 0.01) {
      var sh = this.shake * 7;
      ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    }

    /* le macchie: dove è caduto qualcuno la sabbia resta nera */
    for (i = 0; i < this.macchie.length; i++) {
      var m = this.macchie[i]; k = Math.min(1, m.life / 3) * Math.min(1, (m.max - m.life) * 4);
      ctx.fillStyle = "rgba(2,2,6," + (0.62 * k).toFixed(3) + ")";
      ctx.beginPath();
      for (var j = 0; j <= 22; j++) {
        var an = j / 22 * 6.2832, rr = m.r * (0.82 + 0.24 * Math.sin(an * 3 + m.seed) + 0.14 * Math.sin(an * 7 + m.seed * 3));
        ctx[j ? "lineTo" : "moveTo"](m.x + Math.cos(an) * rr, m.y + Math.sin(an) * rr * 0.4);
      }
      ctx.fill();
    }

    /* la bava delle lumache: lucida */
    for (i = 0; i < this.slime.length; i++) {
      var sm = this.slime[i], sa = Math.min(1, sm.life / 2.4);
      ctx.fillStyle = "rgba(34,50,30," + (0.62 * sa).toFixed(3) + ")";
      ctx.beginPath(); ctx.ellipse(sm.x, sm.y, sm.r, sm.r * 0.42, 0, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = "rgba(186,240,176," + (0.34 * sa).toFixed(3) + ")";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(sm.x, sm.y - 0.5, sm.r * 0.74, sm.r * 0.28, 0, 3.5, 5.2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(sm.x + sm.r * 0.2, sm.y + sm.r * 0.1, sm.r * 0.3, sm.r * 0.1, 0, 0.3, 2.6); ctx.stroke();
    }

    F.disegnaOrme(ctx, t);

    /* gli anelli lasciati dai salti e dai colpi */
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < this.rings.length; i++) {
      var r = this.rings[i];
      ctx.globalAlpha = Math.max(0, r.life / r.max) * 0.8;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = 1 + 5 * Math.max(0, r.life / r.max);
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.36, 0, 0, 6.2832); ctx.stroke();
    }
    ctx.restore();

    /* la riga dell'occhio che sta per piombare */
    for (i = 0; i < this.enemies.length; i++) {
      var q = this.enemies[i];
      if (!(q.prep > 0) || q.frozen || amore) continue;
      var lu = 330 * (q.k.boss ? 1.6 : 1), cx = Math.cos(q.dashA), sy = Math.sin(q.dashA) * 0.85, pr = 1 - q.prep / 0.55;
      var lg = ctx.createLinearGradient(q.x, q.y, q.x + cx * lu, q.y + sy * lu);
      lg.addColorStop(0, "rgba(255,52,34," + (0.2 + 0.4 * pr).toFixed(3) + ")");
      lg.addColorStop(1, "rgba(255,52,34,0)");
      ctx.strokeStyle = lg; ctx.lineWidth = 3 + 9 * (1 - pr); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + cx * lu, q.y + sy * lu); ctx.stroke();
    }

    /* e quella, più corta, di chi sta per affondare */
    for (i = 0; i < this.enemies.length; i++) {
      var qa = this.enemies[i], ad = AFFONDI[qa.k.sigla || qa.kind];
      if (!ad || !(qa.mira > 0) || qa.frozen) continue;
      var pa = 1 - qa.mira / ad.mira, la = (ad.v * ad.dura + 26) * Math.min(1, pa * 3), xa = qa.x + Math.cos(qa.dashA) * la, ya = qa.y + Math.sin(qa.dashA) * la * 0.84;
      var ga = ctx.createLinearGradient(qa.x, qa.y, xa, ya);
      ga.addColorStop(0, "rgba(255,70,44," + (0.16 + 0.5 * pa).toFixed(3) + ")"); ga.addColorStop(1, "rgba(255,70,44,0)");
      ctx.strokeStyle = ga; ctx.lineWidth = 2 + 7 * (1 - pa); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(qa.x, qa.y); ctx.lineTo(xa, ya); ctx.stroke();
    }

    /* tutti quelli che stanno in piedi, in ordine di profondità */
    var list = [];
    for (i = 0; i < this.enemies.length; i++) list.push({ y: this.enemies[i].y, e: this.enemies[i] });
    for (i = 0; i < this.candele.length; i++) list.push({ y: this.candele[i].y, c: this.candele[i] });
    for (i = 0; i < this.drops.length; i++) list.push({ y: this.drops[i].y + 12, d: this.drops[i] });
    list.push({ y: p.y, p: true });
    list.sort(function (a, b) { return a.y - b.y; });
    var ccol = this.phase === "boss" ? "255,70,44" : this.endless ? "255,120,70" : "255,190,110";

    for (i = 0; i < list.length; i++) {
      var it = list[i];
      if (it.e) F.creatura(ctx, it.e, t, st);
      else if (it.c) candela(ctx, it.c, t, ccol);
      else if (it.d) {
        var dr = it.d, fade = Math.min(1, dr.life / 2.2), beat = 1 + 0.14 * Math.pow(Math.abs(Math.sin(t * 3.4 + dr.seed)), 6);
        ctx.save();
        ctx.globalAlpha = fade;
        F.ombra(ctx, dr.x, dr.y + 12, 8, 20, 0.7);
        ctx.fillStyle = "#c81f2c"; F.cuore(ctx, dr.x, dr.y - 2, 7.4 * beat); ctx.fill();
        ctx.fillStyle = "rgba(255,190,170,0.85)"; ctx.beginPath(); ctx.ellipse(dr.x - 4, dr.y - 7, 2.6, 1.5, -0.6, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = "#6d0d18"; ctx.lineWidth = 2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(dr.x + 1, dr.y - 7); ctx.quadraticCurveTo(dr.x + 2, dr.y - 14, dr.x + 7, dr.y - 15); ctx.moveTo(dr.x - 1, dr.y - 7); ctx.lineTo(dr.x - 3, dr.y - 14); ctx.stroke();
        ctx.restore();
      } else {
        for (k = 0; k < p.scia.length; k += 2) F.camminatore(ctx, p.scia[k].x, p.scia[k].y, t, { face: p.face, walk: p.walk, moving: true, fantasma: true, scatto: 1, alpha: p.scia[k].t * 1.5 });
        if (salto) for (k = 2; k >= 1; k--) F.camminatore(ctx, p.x - p.face * k * 16 + Math.sin(t * 9 + k) * 4, p.y, t, { face: p.face, walk: p.walk, moving: p.moving, fantasma: true, alpha: 0.24, orlo: "#b48cff" });
        var blink = p.invuln > 0 && p.scatto <= 0 && p.hurt <= 0 && p.scCd < 0.5 ? (0.42 + 0.58 * Math.abs(Math.sin(t * 20))) : 1;
        var sw = p.swing > 0 ? 1 - p.swing / p.swingD : 0, scol = scudo ? "160,255,206" : salto ? "206,176,255" : amore ? "255,176,206" : null;
        var spada = { ang: p.swing > 0 ? p.swingA : (p.face > 0 ? 0.62 : Math.PI - 0.62), prog: sw, verso: p.verso, meta: p.giro ? 3.1 : 1.24, giro: p.giro, lungo: p.giro ? 126 : 104, col: scol };
        if (p.swing > 0) F.fendente(ctx, p, sw, spada);
        if (this.phase !== "lost") F.camminatore(ctx, p.x, p.y, t, { face: p.face, walk: p.walk, moving: p.moving || p.scatto > 0, scatto: p.scatto > 0 ? 1 : 0, hurt: p.hurt > 0, alpha: blink, orlo: scol ? "rgb(" + scol + ")" : null, spada: spada });
        else { /* caduto: la sabbia ti tira giù */
          var gi = Math.min(1, ((this.endless ? 2.8 : 2.3) - this.endT) * 0.8);
          ctx.save(); ctx.beginPath(); ctx.rect(p.x - 120, p.y - 200, 240, 202); ctx.clip();
          F.camminatore(ctx, p.x, p.y + gi * 92, t, { face: p.face, walk: 0, moving: false, hurt: true }); ctx.restore();
        }
        /* lo scatto che torna: un filo d'arco ai piedi */
        if (p.scCd > 0 && this.live()) { ctx.strokeStyle = "rgba(214,226,255,0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, 24, 8, 0, 0.3, 0.3 + (1 - p.scCd / 0.8) * 2.54); ctx.stroke(); }
        if (scudo) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (k = 0; k < 9; k++) { var va = k / 9 * 6.2832 + t * 0.8, vx = p.x + Math.cos(va) * 44, vy = p.y - 36 + Math.sin(va) * 14; ctx.strokeStyle = "rgba(140,255,200," + (0.3 + 0.3 * Math.sin(va)).toFixed(3) + ")"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(vx, vy - 26); ctx.lineTo(vx + 9 * Math.abs(Math.sin(va)) + 2, vy - 12); ctx.lineTo(vx + 9 * Math.abs(Math.sin(va)) + 2, vy + 12); ctx.lineTo(vx, vy + 26); ctx.lineTo(vx - 9 * Math.abs(Math.sin(va)) - 2, vy + 12); ctx.lineTo(vx - 9 * Math.abs(Math.sin(va)) - 2, vy - 12); ctx.closePath(); ctx.stroke(); }
          ctx.restore();
        }
      }
    }

    this.drawBars(ctx);

    /* i cuori che salgono dalle creature innamorate */
    for (i = 0; i < this.hearts.length; i++) {
      var hs = this.hearts[i];
      ctx.globalAlpha = Math.max(0, hs.life / hs.max) * 0.9;
      ctx.fillStyle = "#ff6f9f";
      F.cuore(ctx, hs.x, hs.y, 4.4); ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* le anime: due occhi e niente altro */
    for (i = 0; i < this.anime.length; i++) {
      var a = this.anime[i]; k = a.life / a.max; var as = 7 * Math.sqrt(a.s) * (1.5 - k * 0.5);
      ctx.fillStyle = "rgba(206,220,250," + (0.34 * k).toFixed(3) + ")";
      ctx.beginPath(); ctx.moveTo(a.x - as, a.y); ctx.bezierCurveTo(a.x - as, a.y - as * 1.9, a.x + as, a.y - as * 1.9, a.x + as, a.y); ctx.quadraticCurveTo(a.x + as * 0.5, a.y + as * 1.6, a.x + Math.sin(a.life * 9) * as, a.y + as * 3.2); ctx.quadraticCurveTo(a.x - as * 0.6, a.y + as * 1.6, a.x - as, a.y); ctx.fill();
      ctx.fillStyle = "rgba(6,8,16," + (0.8 * k).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(a.x - as * 0.36, a.y - as * 0.45, as * 0.18, 0, 6.2832); ctx.arc(a.x + as * 0.36, a.y - as * 0.45, as * 0.18, 0, 6.2832); ctx.fill();
    }

    /* inchiostro, scintille, sabbia */
    for (i = 0; i < this.bits.length; i++) {
      var bb = this.bits[i]; k = Math.max(0, bb.life / bb.max);
      if (bb.tipo === 1) { ctx.strokeStyle = "rgba(230,240,255," + Math.min(1, k * 1.6).toFixed(3) + ")"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(bb.x, bb.y); ctx.lineTo(bb.x - bb.vx * 0.035, bb.y - bb.vy * 0.035); ctx.stroke(); }
      else if (bb.tipo === 2) { ctx.fillStyle = "rgba(126,116,108," + (0.2 * k).toFixed(3) + ")"; ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r, 0, 6.2832); ctx.fill(); }
      else { ctx.globalAlpha = Math.min(1, k * 2.2); ctx.fillStyle = bb.col; ctx.beginPath(); if (bb.giu) ctx.ellipse(bb.x, bb.y, bb.r * 1.5, bb.r * 0.6, 0, 0, 6.2832); else ctx.ellipse(bb.x, bb.y, bb.r, bb.r * 1.25, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1; }
    }

    ctx.restore();
    this.drawHud(ctx, t, powers);
  };

  /* le luci che questa scena manda al fondale (x del mondo = x + 300) */
  Arena.prototype.luci = function (L, powers) {
    var p = this.player, i, e, n = 0, s = powers.isShielded() ? [0.55, 1, 0.78] : powers.isPhased() ? [0.75, 0.55, 1] : [1, 0.74, 0.44];
    L.push({ x: p.x + 300 - p.face * 15, y: p.y + 4, h: 46, r: 150, c: s, f: 0.95 });
    if (p.swing > 0) L.push({ x: p.x + 300 + Math.cos(p.swingA) * 40, y: p.y + Math.sin(p.swingA) * 30, h: 50, r: 150, c: [0.72, 0.84, 1], f: 1.5 * p.swing / p.swingD });
    if (this.boss) { e = this.boss; L.push({ x: e.x + 300, y: e.y + 6, h: 80, r: 200, c: e.enraged ? [1, 0.2, 0.1] : [1, 0.66, 0.38], f: 0.8 }); }
    /* le candele accese, a gruppi */
    var C = this.candele, g = 6, m = C.length;
    for (i = 0; i < g && m; i++) { var x = 0, y = 0, on = 0, q = 0; for (n = Math.floor(i * m / g); n < Math.floor((i + 1) * m / g); n++) { x += C[n].x; y += C[n].y; on += C[n].on; q++; } if (q && on > 0.1) L.push({ x: x / q + 300, y: y / q, h: 40, r: 230, c: this.phase === "boss" ? [1, 0.22, 0.12] : [1, 0.62, 0.3], f: 0.5 * on / q }); }
    for (i = 0; i < this.drops.length && L.length < 12; i++) L.push({ x: this.drops[i].x + 300, y: this.drops[i].y + 10, h: 20, r: 60, c: [1, 0.16, 0.14], f: 0.9 });
  };

  /* ============================================================
     L'HUD DEL TAVOLO: ondate, cuori, guardiano
     Sta in alto, nel cielo: si legge mentre si mena.
     ============================================================ */
  Arena.prototype.drawHud = function (ctx, t, powers) {
    var p = this.player, F = SP.Figure;
    var left = Math.max(0, this.goal - this.t);
    var mm = Math.floor(left / 60);
    var ss = Math.floor(left % 60);
    var label = mm + ":" + (ss < 10 ? "0" + ss : ss);
    var slot = powers.slot(this.powerId);
    var boss = this.boss, font = "Inconsolata, Consolas, ui-monospace, monospace";
    var cx = 800, i, W = SP.finestra || { x: 0, y: 0, w: 1600, h: 900, k: 1, alto: 0 };

    ctx.save();
    ctx.save();
    /* in cima a quello che si vede, e sul telefono più grande */
    ctx.translate(W.x + W.w / 2, W.y + W.alto); ctx.scale(W.k, W.k); ctx.translate(-800, -20 * (W.k > 1 ? 1 : 0));
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,0.9)";
    ctx.shadowBlur = 8;

    ctx.font = "700 13px " + font;
    ctx.fillStyle = "rgba(226,236,248,0.62)";
    ctx.fillText(slot ? slot.table : "IL TAVOLO DELLA DONNA", cx, 38);

    ctx.font = "400 58px " + font;
    if (this.endless) {
      /* il tavolo della donna non ha un cronometro: ha le ondate */
      ctx.font = "400 46px " + font;
      if (this.waveGap > 0) {
        /* l'ondata è chiusa: si vede subito, e si legge l'arrivo */
        ctx.fillStyle = "rgba(255,209,102," + (0.55 + 0.45 * Math.abs(Math.sin(t * 3))).toFixed(3) + ")";
        ctx.fillText("ONDATA " + this.wave + " CHIUSA", cx, 86);
      } else {
        ctx.fillStyle = boss ? "#ffd166" : "#e9f1ff";
        ctx.fillText("ONDATA " + this.wave, cx, 86);
      }
    } else if (this.phase === "boss" || this.phase === "won") {
      /* scaduto il tempo non si vince: arriva il guardiano */
      ctx.font = "400 42px " + font;
      ctx.fillStyle = this.phase === "won" ? "#e9f1ff" : "#ffb08a";
      ctx.fillText("IL GUARDIANO", cx, 84);
    } else {
      ctx.fillStyle = left <= 6 ? "#ff8a66" : "#eef3ff";
      ctx.fillText(label, cx, 90);
    }

    /* i cuori: quando ne resta poco, battono */
    var n = p.maxHp, batte = p.hp <= 2 ? 1 + 0.22 * Math.pow(Math.abs(Math.sin(t * 4.2)), 5) : 1;
    ctx.shadowBlur = 0;
    for (i = 0; i < n; i++) {
      var hx = cx - (n - 1) * 14 + i * 28, pieno = i < p.hp;
      F.cuore(ctx, hx, 117, 7 * (pieno ? batte : 1));
      ctx.fillStyle = pieno ? "#d8232e" : "rgba(8,6,12,0.7)"; ctx.fill();
      ctx.strokeStyle = pieno ? "rgba(255,190,176,0.75)" : "rgba(216,120,112,0.45)"; ctx.lineWidth = 1.2; ctx.stroke();
      if (pieno) { ctx.fillStyle = "rgba(255,226,216,0.8)"; ctx.beginPath(); ctx.ellipse(hx - 4.4, 111.5, 2.4, 1.4, -0.6, 0, 6.2832); ctx.fill(); }
    }

    /* il conto dell'ondata (o quanti ne hai stesi) e i guardiani */
    ctx.shadowBlur = 8;
    ctx.font = "700 12px " + font;
    var riga;
    if (this.endless) {
      riga = this.waveGap > 0
        ? "LA SABBIA SI RICOMPONE · ARRIVA LA ONDATA " + (this.wave + 1)
        : "NE RESTANO " + this.waveLeft + " DI " + this.waveTotal +
        " · UCCISI " + this.kills;
      ctx.fillStyle = this.waveGap > 0 ? "rgba(255,209,102,0.85)" : "rgba(226,236,248,0.6)";
    } else {
      riga = this.phase === "fight" ? "NE RESTANO " + Math.max(0, this.totale - this.stesi) + " DI " + this.totale
        : "UCCISI " + this.kills + (this.bossKills ? " · GUARDIANI " + this.bossKills : "");
      ctx.fillStyle = "rgba(226,236,248,0.55)";
    }
    ctx.fillText(riga, cx, 148);

    /* la vita del guardiano: larga, sotto i cuori */
    if (boss) {
      var bw = 520, bx = cx - bw / 2, by = 186;
      var frac = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
      this.bossV = this.bossV == null || this.bossV < frac ? frac : this.bossV + (frac - this.bossV) * 0.06;

      ctx.font = "700 14px " + font;
      ctx.fillStyle = boss.enraged ? "#ff9a7c" : "#ffe6c4";
      ctx.fillText(boss.k.nome + (boss.enraged ? " · FURIOSO" : ""), cx, by - 9);
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(3,3,8,0.8)";
      ctx.beginPath(); ctx.moveTo(bx - 12, by + 4); ctx.lineTo(bx, by - 2); ctx.lineTo(bx + bw, by - 2); ctx.lineTo(bx + bw + 12, by + 4); ctx.lineTo(bx + bw, by + 10); ctx.lineTo(bx, by + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,214,170,0.4)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(255,240,220,0.55)";
      ctx.fillRect(bx, by, bw * this.bossV, 8);
      ctx.fillStyle = boss.enraged ? "#e8331c" : "#d98a3c";
      ctx.fillRect(bx, by, bw * frac, 8);
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.fillRect(bx, by, bw * frac, 2);
      ctx.fillStyle = "rgba(3,3,8,0.6)";
      for (i = 1; i < 10; i++) ctx.fillRect(bx + bw * i / 10, by, 1.4, 8);
    } else this.bossV = null;
    ctx.restore();

    /* sul telefono non si vede tutto il cerchio: una freccia al bordo per
       ogni creatura che sta fuori, più grande se è vicina */
    if (W.w < 1590 && this.live()) {
      for (i = 0; i < this.enemies.length; i++) {
        var en = this.enemies[i], sx = en.x < W.x - 12 ? -1 : en.x > W.x + W.w + 12 ? 1 : 0;
        if (!sx) continue;
        var lon = sx < 0 ? W.x - en.x : en.x - W.x - W.w, r = (11 - Math.min(5, lon / 80)) * W.k * (en.boss ? 1.6 : 1), ax = sx < 0 ? W.x + 8 : W.x + W.w - 8, ay = Math.max(W.y + 260, en.y - 24);
        ctx.fillStyle = en.boss ? "#ffb060" : "#ff6a50";
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - sx * r * 1.5, ay - r); ctx.lineTo(ax - sx * r * 1.1, ay); ctx.lineTo(ax - sx * r * 1.5, ay + r); ctx.closePath(); ctx.fill();
      }
    }

    if (this.phase === "won" || this.phase === "lost") {
      var k = Math.max(0, Math.min(1, (2.8 - this.endT) * 1.6 - 0.2));
      var vg = ctx.createLinearGradient(0, 330, 0, 580);
      vg.addColorStop(0, "rgba(4,5,10,0)"); vg.addColorStop(0.3, "rgba(4,5,10," + (0.82 * k).toFixed(3) + ")"); vg.addColorStop(0.7, "rgba(4,5,10," + (0.82 * k).toFixed(3) + ")"); vg.addColorStop(1, "rgba(4,5,10,0)");
      ctx.fillStyle = vg;
      ctx.textAlign = "center"; ctx.shadowColor = "rgba(0,0,0,0.9)"; ctx.shadowBlur = 8;
      /* nel mezzo di quello che si vede, e mai più largo dello schermo */
      var q = Math.min(1.25, W.w / 900) * (W.k > 1 ? 1 : 0) || 1;
      ctx.translate(W.x + W.w / 2, W.k > 1 ? W.y + Math.min(W.h, 1000) * 0.46 : 455); ctx.scale(q, q); ctx.translate(-800, -455);
      ctx.fillRect(-400, 330, 2400, 250);

      var won = this.phase === "won";
      ctx.font = "700 14px " + font;
      ctx.fillStyle = "rgba(220,230,245," + (0.65 * k).toFixed(3) + ")";
      ctx.fillText(won ? "IL TAVOLO SI SPEGNE"
        : (this.endless ? "IL TAVOLO DELLA DONNA TI RIMETTE GIÙ" : "LA SABBIA TI HA PRESO"), 800, 408);

      ctx.font = "400 50px " + font;
      ctx.fillStyle = won ? "rgba(232,246,255," + k.toFixed(3) + ")" : "rgba(255,126,100," + k.toFixed(3) + ")";
      ctx.fillText(won ? "SEI ANCORA IN PIEDI"
        : (this.endless ? "ONDATA " + this.wave : "ERANO TROPPI, ANCHE PER LA SPADA"), 800, 466);

      ctx.font = "400 16px " + font;
      ctx.fillStyle = "rgba(220,230,245," + (0.75 * k).toFixed(3) + ")";
      ctx.fillText(won ? "il tavolo resta aperto"
        : (this.endless
          ? this.bossKills + " guardiani abbattuti · " + this.kills + " uccisi"
          : "ti rialzi comunque, il potere è tuo"), 800, 502);
    }

    ctx.restore();
  };

  SP.Arena = {
    BOUNDS: BOUNDS,
    KINDS: KINDS,
    BOSSES: BOSSES,
    TABLE_BOSS: TABLE_BOSS,
    BOSS_CYCLE: BOSS_CYCLE,
    INFINITE: INFINITE,
    create: function (powerId, opts) { return new Arena(powerId, opts); }
  };
})(window);
