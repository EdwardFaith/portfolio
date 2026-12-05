// ============================================================
// missioni.js — il copione di ogni contratto.
// Ogni missione e un piccolo oggetto con dei ganci:
//   init(x)          appena sbarchi
//   update(x, dt)    ogni passo
//   obiettivo(x)     la riga in alto (corta)
//   trigger(x, id)   quando calpesti un innesco della mappa
//   uccisione(x, e)  quando cade qualcuno
//   bossMorto(x, e)  quando finisce lo spettacolo del boss
//   prop(x, pr)      quando si rompe un arredo
//   preso(x, it)     quando raccogli un oggetto
//   usa(x)/prompt(x) il tasto E e la scritta che lo chiede
//   ripresa(x, ck)   si riparte da un checkpoint
// x e il contesto che main.js prepara: mondo, mappa, aiutanti.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, FX = GK.fx, TAU = U.TAU;

  function vivi(lista) { return lista.filter(function (e) { return !e.dead && !(e.dying > 0); }); }
  function mmss(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  // il boss di una missione: dorme finche non lo svegli
  function bossDormiente(x) {
    var b = x.tag('boss')[0];
    if (b) GK.boss.addormenta(b);
    x.f.boss = b;
    return b;
  }
  function svegliaBoss(x, sotto, scena) {
    if (x.f.sveglio || !x.f.boss) return;
    x.f.sveglio = true;
    x.checkpoint('boss');
    x.svegliaBoss(x.f.boss, sotto);
    if (scena) x.scena(scena);
  }

  var MISSIONI = {
    // ======================================================= I. confine
    c1: {
      init: function (x) {
        x.f.v = x.tag('bersaglio')[0];
        x.f.v.speed = 118;
        x.f.capsula = x.arredi('capsula')[0];
        x.scena('c1_inizio');
      },
      update: function (x) {
        var v = x.f.v;
        if (!v || x.f.fatto) return;
        if (v.scappa && !x.f.avviso) { x.f.avviso = true; x.banner('IL VESCOVO SCAPPA', 'fermalo prima della capsula', 2.4); x.scena('c1_fuga'); }
        if (v.arrivato && !v.dead) {
          x.f.fatto = true;
          v.dead = true; v.nocount = true;
          if (x.f.capsula) x.f.capsula.partita = true;
          FX.flash(x.w, v.x, v.y, 300, '#ffb054', 1.4, 0.4); FX.smoke(x.w, v.x, v.y, 14, '#6a6050', 20);
          x.sfx('boom', 0.8);
          x.fallisci('IL VESCOVO È PARTITO');
        }
      },
      uccisione: function (x, e) {
        if (e === x.f.v && !x.f.fatto) { x.f.fatto = true; x.banner('BERSAGLIO ELIMINATO', 'torna alla navetta', 2.4); x.scena('c1_fatto'); x.vinci(); }
      },
      trigger: function (x, id) { if (id === 'fanciullo') x.scena('c1_fanciullo'); },
      obiettivo: function (x) {
        if (x.f.fatto) return 'torna alla navetta';
        if (x.f.v && x.f.v.scappa) return 'FERMA IL VESCOVO';
        return 'uccidi il vescovo · cappella a nord';
      },
    },

    c2: {
      init: function (x) {
        x.f.difesa = x.tag('difesa');
        bossDormiente(x);
        x.scena('c2_inizio');
      },
      update: function (x) {
        if (x.f.aperto) return;
        if (vivi(x.f.difesa).length === 0) {
          x.f.aperto = true;
          if (x.lv.gates[0]) x.lv.apriCancello(x.lv.gates[0]);
          x.sfx('gate', 1);
          x.banner('IL DEPOSITO SI APRE', '', 2);
          x.scena('c2_cancello');
          x.checkpoint('cancello');
        }
      },
      trigger: function (x, id) {
        if (id === 'boss' && x.f.aperto) svegliaBoss(x, 'il prete fuso nella corazza', 'c2_boss');
      },
      ripresa: function (x, ck) {
        x.ripulisci(function (e) { return !e.boss; });
        x.f.aperto = true;
        if (x.lv.gates[0]) { x.lv.apriCancello(x.lv.gates[0]); x.lv.gates[0].open = 1; }
        x.teletrasporta(28, ck === 'boss' ? 11 : 15);
      },
      obiettivo: function (x) {
        if (!x.f.aperto) return 'spezza la difesa del cortile · ' + vivi(x.f.difesa).length;
        if (!x.f.sveglio) return 'entra nel deposito';
        return 'abbatti il Cappellano di Ferro';
      },
    },

    s1: {
      init: function (x) {
        var v = x.f.v = x.tag('bersaglio')[0];
        v.state = 'chase'; v.alerted = true;
        x.scena('s1_inizio');
      },
      update: function (x) {
        var v = x.f.v;
        if (x.f.fatto || !v) return;
        if (v.arrivato && !v.dead) { x.f.fatto = true; v.dead = true; v.nocount = true; x.arredi('capsula')[0].partita = true; x.fallisci('IL CONFESSORE È SCAPPATO'); }
      },
      uccisione: function (x, e) {
        if (e === x.f.v && !x.f.fatto) { x.f.fatto = true; x.banner('IL CONFESSORE TACE', '', 2.2); x.scena('s1_fatto'); x.vinci({ auto: 2.6 }); }
      },
      obiettivo: function (x) {
        if (x.f.fatto) return 'la navetta ti recupera';
        var v = x.f.v;
        return v ? 'insegui il confessore · ' + Math.round(U.dist(x.w.player.x, x.w.player.y, v.x, v.y) / 32) + ' m' : '';
      },
    },

    // ======================================================= II. culto
    c3: {
      init: function (x) { x.scena('c3_inizio'); },
      preso: function (x, it) {
        if (it.id === 'carta2') { x.f.carta = true; x.scena('c3_carta'); x.vinci(); }
      },
      obiettivo: function (x) {
        if (!x.f.carta) return "prendi la carta all'inquisitore · macello";
        return 'cancello sud · poi la navetta';
      },
    },

    c4: {
      init: function (x) { x.scena('c4_inizio'); },
      trigger: function (x, id) {
        if (id === 'cella' && !x.f.cella) { x.f.cella = true; x.checkpoint('cella'); }
      },
      usa: function (x) {
        var s = x.npc('sette');
        if (!s || x.f.sette || U.dist(x.w.player.x, x.w.player.y, s.x, s.y) > 56) return false;
        x.f.sette = true;
        x.scena('c4_sette', function () { x.potere('blink'); madre(x, s); });
        return true;
      },
      prompt: function (x) {
        var s = x.npc('sette');
        if (s && !x.f.sette && U.dist(x.w.player.x, x.w.player.y, s.x, s.y) < 56) return 'E  PARLA CON SETTE';
        return '';
      },
      ripresa: function (x, ck) {
        x.ripulisci(function (e) { return e.y < x.px(17) || e.x < x.px(29); });
        x.teletrasporta(36, 25);
        if (ck === 'boss') {
          x.f.sette = true;
          x.potere('blink');
          var s = x.npc('sette');
          x.dopo(0.6, function () { madre(x, s || { x: x.px(48), y: x.px(31) }, true); });
        }
      },
      obiettivo: function (x) {
        if (!x.f.sette) return 'trova Sette · cella profonda';
        return 'sopravvivi alla Madre del Coro';
      },
    },

    s2: {
      ONDE: [
        ['cultist', 'cultist', 'cultist', 'cultist', 'cultist'],
        ['flagellante', 'flagellante', 'flagellante', 'cultist', 'cultist'],
        ['margherita', 'margherita', 'margherita', 'margherita', 'priest', 'priest'],
        ['inquisitor', 'flagellante', 'flagellante', 'flagellante', 'flagellante', 'cultist'],
        ['inquisitor', 'inquisitor', 'flagellante', 'flagellante', 'flagellante', 'margherita', 'margherita', 'priest'],
      ],
      init: function (x) { x.f.onda = 0; x.f.pausa = 2.5; x.f.lista = []; x.scena('s2_inizio'); },
      update: function (x, dt) {
        var M = MISSIONI.s2;
        if (x.f.fatto) return;
        if (vivi(x.f.lista).length > 0) return;
        if (x.f.onda >= M.ONDE.length) { x.f.fatto = true; x.banner('PROCESSIONE FINITA', '', 2.4); x.scena('s2_fatto'); x.vinci({ auto: 2.6 }); return; }
        x.f.pausa -= dt;
        if (x.f.pausa > 0) return;
        var tipi = M.ONDE[x.f.onda];
        x.f.onda++;
        if (x.f.onda === 3) x.checkpoint('onda3');
        x.banner('ONDATA ' + x.f.onda, x.f.onda === M.ONDE.length ? "l'ultima" : '', 1.8);
        x.sfx('bell', 0.8);
        x.f.lista = [];
        for (var i = 0; i < tipi.length; i++) {
          var q = x.m.rinforzi[i % x.m.rinforzi.length];
          var e = x.evoca(tipi[i], x.px(q[0]) + (Math.random() - 0.5) * 30, x.px(q[1]) + (Math.random() - 0.5) * 30);
          x.f.lista.push(e);
        }
        x.f.pausa = 3.5;
      },
      ripresa: function (x, ck) { if (ck === 'onda3') { x.f.onda = 2; x.f.pausa = 1.5; } },
      obiettivo: function (x) {
        if (x.f.fatto) return 'resta in piedi';
        if (!x.f.onda) return 'arrivano';
        return 'ondata ' + x.f.onda + ' / 5 · restano ' + vivi(x.f.lista).length;
      },
    },

    // ======================================================= III. flotta
    c5: {
      init: function (x) { x.f.giu = 0; x.scena('c5_inizio'); },
      prop: function (x, pr) {
        if (pr.type !== 'ripetitore') return;
        x.f.giu++;
        x.glitch(0.6);
        if (x.f.giu === 1) { x.toast('RIPETITORE 1 / 3', 2); x.scena('c5_uno'); }
        else if (x.f.giu === 2) { x.toast('RIPETITORE 2 / 3', 2); x.scena('c5_due'); }
        else {
          x.lv.dark = true;
          x.banner('BLACKOUT', 'la flotta è senza luce', 2.6);
          x.allarme();
          x.glitch(1);
          x.scena('c5_tre', function () { x.morto('commesso'); x.vinci(); });
        }
      },
      obiettivo: function (x) {
        if (x.f.giu >= 3) return 'torna al portello · ovest';
        return 'spegni i ripetitori · ' + x.f.giu + ' / 3';
      },
    },

    c6: {
      init: function (x) { bossDormiente(x); x.scena('c6_inizio'); },
      trigger: function (x, id) { if (id === 'boss') svegliaBoss(x, 'ha la messa a metà', 'c6_boss'); },
      ripresa: function (x) { x.ripulisci(function (e) { return !e.boss; }); x.teletrasporta(28, 13); },
      obiettivo: function (x) { return x.f.sveglio ? 'interrompi il Celebrante' : 'sali sul ponte di comando · nord'; },
    },

    s3: {
      init: function (x) { x.lv.dark = true; x.scena('s3_inizio'); },
      preso: function (x, it) {
        if (it.id !== 'scatola' || x.f.presa) return;
        x.f.presa = true; x.f.tempo = 90;
        x.allarme();
        x.w.enemies.forEach(function (e) { if (e.state === 'sleep') { e.state = 'chase'; e.alerted = true; e.lastSeen = { x: x.w.player.x, y: x.w.player.y }; e.lastSeenAge = 0; } });
        if (x.lv.gates[0]) x.lv.apriCancello(x.lv.gates[0]);
        x.banner('LA NAVE SI SVEGLIA', '90 secondi', 2.6);
        x.sfx('alarm', 1);
        x.glitch(0.8);
        x.scena('s3_presa');
        x.vinci();
      },
      update: function (x, dt) {
        if (!x.f.presa || x.f.finito) return;
        x.f.tempo -= dt;
        x.w.alertT = 0;
        if (Math.random() < dt * 0.8) { x.w.shake = Math.min(26, x.w.shake + 4); x.sfx('boom', 0.25); }
        if (x.f.tempo <= 0) {
          x.f.finito = true;
          var p = x.w.player;
          FX.flash(x.w, p.x, p.y, 900, '#ffb45c', 2, 0.6);
          x.sfx('boom', 1);
          x.fallisci('IL RELITTO È ESPLOSO');
        }
      },
      obiettivo: function (x) {
        if (!x.f.presa) return 'trova la scatola nera · nord-est';
        return 'ALLA NAVETTA · ' + mmss(x.f.tempo);
      },
    },

    // ======================================================= IV. cori
    c7: {
      DUR: 75,
      init: function (x) {
        var c = x.f.campana = x.arredi('campana')[0];
        c.vita = 10; c.vitaMax = 10; c.carica = 0; c.colpita = 0;
        c.colpo = function () {
          if (x.f.fatto) return;
          c.vita--; c.colpita = 0.5;
          x.w.shake = Math.min(26, x.w.shake + 6);
          FX.flash(x.w, c.x, c.y, 160, '#9fe8ff', 1, 0.2);
          x.sfx('shatter', 0.7);
          if (c.vita <= 3 && !x.f.avviso) { x.f.avviso = true; x.toast('LA CAMPANA SI CREPA', 2); }
          if (c.vita <= 0) { x.f.fatto = true; x.fallisci('LA CAMPANA È CADUTA'); }
        };
        x.f.tempo = MISSIONI.c7.DUR; x.f.lumeT = 3; x.f.cheT = 6; x.f.dongT = 0;
        x.scena('c7_inizio');
      },
      update: function (x, dt) {
        var c = x.f.campana;
        if (x.f.fatto) return;
        c.colpita = Math.max(0, c.colpita - dt);
        x.f.tempo -= dt;
        var T = MISSIONI.c7.DUR, el = T - x.f.tempo;
        c.carica = U.clamp01(el / T);
        x.f.dongT -= dt;
        if (x.f.dongT <= 0) { x.f.dongT = 3; x.sfx('bell', 0.9); FX.ring(x.w, c.x, c.y, 20, 300, '#9fe8ff', 0.5); }
        var pts = x.m.rinforzi;
        x.f.lumeT -= dt;
        if (x.f.lumeT <= 0) {
          x.f.lumeT = el < 25 ? 2.6 : el < 50 ? 2 : 1.5;
          var q = pts[Math.floor(Math.random() * pts.length)];
          for (var i = 0; i < (el < 40 ? 2 : 3); i++) x.evoca('lume', x.px(q[0]) + (Math.random() - 0.5) * 40, x.px(q[1]) + (Math.random() - 0.5) * 40, { bersaglio: c });
        }
        x.f.cheT -= dt;
        if (x.f.cheT <= 0) {
          x.f.cheT = el < 30 ? 8 : 6;
          var q2 = pts[Math.floor(Math.random() * pts.length)];
          var tipo = el > 50 && Math.random() < 0.4 ? 'ofanim' : el > 25 && Math.random() < 0.35 ? 'salmo' : 'cherubino';
          if (vivi(x.w.enemies).length < 10) x.evoca(tipo, x.px(q2[0]), x.px(q2[1]));
        }
        if (x.f.tempo <= 0) {
          x.f.fatto = true;
          x.w.enemies.forEach(function (e) { if (!e.dead && !(e.dying > 0)) { e.hp = 0; e.dying = 0.1 + Math.random() * 0.5; e.dyingMax = e.dying; e.killHow = 'boom'; e.deathAngle = Math.random() * TAU; e.nocount = true; } });
          FX.ring(x.w, c.x, c.y, 20, 900, '#ffffff', 1);
          x.sfx('choir', 1);
          x.banner('LA CAMPANA HA SUONATO', '', 2.6);
          x.scena('c7_fatto');
          x.vinci({ auto: 3 });
        }
      },
      obiettivo: function (x) {
        if (x.f.fatto) return 'silenzio';
        return 'proteggi la campana · ' + mmss(x.f.tempo) + ' · ' + Math.max(0, x.f.campana.vita) + ' / 10';
      },
    },

    c8: {
      init: function (x) {
        var b = bossDormiente(x);
        x.f.sigilli = x.arredi('sigillo');
        x.f.sigilli.forEach(function (s) { s.verso = { x: b.x, y: b.y }; });
        x.f.rotti = 0;
        x.scena('c8_inizio');
      },
      update: function (x) {
        var r = x.f.sigilli.filter(function (s) { return s.dead; }).length;
        x.w.sigilliRotti = r;
        if (r > x.f.rotti) {
          x.f.rotti = r;
          if (r >= 4) { x.banner('I SIGILLI SONO ROTTI', "colpisci l'occhio", 2.4); x.glitch(0.8); x.sfx('roar', 1); }
          else x.toast('SIGILLO ' + r + ' / 4', 1.8);
        }
      },
      trigger: function (x, id) { if (id === 'boss') svegliaBoss(x, 'il più alto dei cori', 'c8_boss'); },
      ripresa: function (x) { x.ripulisci(function (e) { return !e.boss; }); x.teletrasporta(35, 18); },
      obiettivo: function (x) {
        if (!x.f.sveglio) return 'entra nel santuario · est';
        if (x.f.rotti < 4) return 'spezza i sigilli · ' + x.f.rotti + ' / 4';
        return "colpisci l'occhio del Serafino";
      },
    },

    s4: {
      init: function (x) { x.scena('s4_inizio'); x.vinci(); x.f.muto = true; },
      update: function (x) {
        if (x.w.alert && !x.f.fallito) {
          x.f.fallito = true;
          x.sfx('choir', 1);
          x.glitch(1);
          FX.ring(x.w, x.w.player.x, x.w.player.y, 20, 600, '#ffe0a0', 1);
          x.dopo(0.8, function () { x.fallisci('IL CORO HA CANTATO'); });
        }
      },
      obiettivo: function () { return 'raggiungi la navetta · est · senza farti vedere'; },
    },

    // ======================================================= V. oltre
    c9: {
      init: function (x) { x.f.fronte = 0; x.f.attesa = 3; x.f.passo = 0; x.scena('c9_inizio'); },
      update: function (x, dt) {
        if (x.f.fatto) return;
        x.f.attesa -= dt;
        if (x.f.attesa > 0) return;
        if (!x.f.via) { x.f.via = true; x.banner('IL PAVIMENTO FINISCE', 'corri', 1.8); x.sfx('shatter', 1); }
        x.f.t = (x.f.t || 0) + dt;
        x.f.fronte += dt * (62 + Math.min(30, x.f.t * 0.9));
        // la scia: non lascia che resti troppo indietro (se corri, respira)
        x.f.fronte = Math.max(x.f.fronte, x.w.player.x - 520);
        x.f.passo -= dt;
        if (x.f.passo <= 0) {
          x.f.passo = 0.2;
          var F = x.f.fronte;
          x.lv.crepa(function (cx) { return cx < F; }, 1.1, Infinity);
          if (Math.random() < 0.5) x.sfx('shatter', 0.25);
        }
      },
      trigger: function (x, id) {
        if (id === 'soglia' && !x.f.fatto) { x.f.fatto = true; x.banner('LA SOGLIA', '', 2.2); x.scena('c9_fatto'); x.vinci({ auto: 2.4 }); }
      },
      obiettivo: function (x) { return x.f.fatto ? '' : 'corri verso la soglia · est'; },
    },

    c10: {
      init: function (x) { bossDormiente(x); x.scena('c10_inizio'); },
      trigger: function (x, id) { if (id === 'boss') svegliaBoss(x, 'la guardia di chi ti legge', 'c10_boss'); },
      ripresa: function (x) { x.teletrasporta(21, 18); },
      bossMorto: function (x) { x.finale(); },
      obiettivo: function (x) { return x.f.sveglio ? "abbatti l'Arcangelo dell'Occhio" : 'avanti'; },
    },
  };

  // la Madre esce dal muro e Sette finisce sotto di lei
  function madre(x, s, subito) {
    var w = x.w;
    x.togliNpc('sette');
    var e = x.evoca('madre', s.x - 30, s.y - 30, { boss: true });
    GK.boss.addormenta(e);
    x.f.boss = e;
    GK.combat.hitWall(w, s.x, x.px(17), 30, -Math.PI / 2);
    if (!subito) {
      for (var k = 0; k < 7; k++) GK.sangue.pezzo(w, s.x, s.y, Math.random() * TAU, ['testa', 'braccio', 'gamba', 'budella', 'budella', 'busto', 'braccio'][k], 'guardia', 380);
      FX.blood(w, s.x, s.y, 0, 60, 420);
      if (w.decalCtx) { FX.bakePool(w.decalCtx, s.x, s.y, 40); FX.bakePool(w.decalCtx, s.x + 20, s.y + 8, 24); }
      x.sfx('gore', 1);
    }
    svegliaBoss(x, 'quando canta, ballano', subito ? null : 'c4_madre');
  }

  GK.missioni = MISSIONI;
}(window.GK));
