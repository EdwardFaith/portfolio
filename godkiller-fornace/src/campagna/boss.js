// ============================================================
// boss.js — i cinque bersagli di fine fronte.
//   I   IL CAPPELLANO DI FERRO  carica a testa bassa (linea rossa):
//                               se sbatte nel muro resta scoperto.
//                               A meta la corazza si apre: piu veloce.
//   II  LA MADRE DEL CORO       chiama le margherite. Quando canta si
//                               inginocchia: e il momento di colpirla.
//   III IL CELEBRANTE           sparisce nel fumo; la flotta spara sulle
//                               corsie (strisce rosse). Due turiboli lo
//                               schermano: spegnili e lo scudo cade.
//   IV  IL SERAFINO             sei ali chiuse finche reggono i quattro
//                               sigilli. Onde da saltare, occhi, fiamma.
//   V   L'ARCANGELO DELL'OCCHIO l'Occhio stesso. Raggi che spazzano,
//                               lacrime a corona, poi ti legge (spara
//                               dove andrai), poi il pavimento cede.
// Ogni boss ha un'entrata, cambia fase e muore lentamente.
// Qui stanno anche la telecamera e il fanciullo.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, FX = GK.fx, E = GK.enemy, P = GK.player, A = GK.actors, TAU = U.TAU;
  var CE = function () { return GK.celesti; };
  function sfx(w, n, v) { if (w.audio) w.audio.play(n, { vol: v == null ? 1 : v }); }
  function testo(w, e, s, col) { FX.text(w, e.x, e.y - 46, s, col || '#ff2f6d'); }
  function dice(w, chi, s) { if (w.hooks && w.hooks.dice) w.hooks.dice(chi, s); }
  function fase(w, e, n, nome) { e.fase = n; if (w.hooks && w.hooks.fase) w.hooks.fase(e, n, nome); }

  // ------------------------------------------------- archetipi
  var ARC = {
    cappellano: { style: 'cappellano', hp: 22, speed: 112, weapon: 'shotgun', vision: 620, fov: 2.4, hearing: 900, telegraph: 0.55, armor: 3,
      melee: false, name: 'IL CAPPELLANO DI FERRO', aggression: 0.95, keepAway: 130, boss: true },
    madre: { style: 'madre', hp: 26, speed: 140, weapon: 'mace', vision: 640, fov: 3.4, hearing: 900, telegraph: 0.42,
      melee: true, lunge: 220, name: 'LA MADRE DEL CORO', aggression: 1, boss: true, flower: true },
    celebrante: { style: 'boss', hp: 28, speed: 124, weapon: 'revolver', vision: 700, fov: 2.6, hearing: 900, telegraph: 0.45,
      melee: false, name: 'IL CELEBRANTE DELLA FLOTTA', aggression: 0.92, keepAway: 200, boss: true },
    serafino: { style: 'serafino', hp: 46, speed: 0, weapon: 'fist', vision: 900, fov: 6.3, hearing: 900, telegraph: 1,
      melee: false, name: 'IL SERAFINO', boss: true, custom: true, rad: 46, immobile: true, celeste: true },
    arcangelo: { style: 'arcangelo', hp: 64, speed: 40, weapon: 'fist', vision: 900, fov: 6.3, hearing: 900, telegraph: 1,
      melee: false, name: "L'ARCANGELO DELL'OCCHIO", boss: true, custom: true, rad: 50, immobile: true, celeste: true, vola: true },
  };
  for (var k in ARC) E.ARCHETYPES[k] = ARC[k];
  A.STYLES.cappellano = { size: 1.55, body: '#5a4a3a', trim: '#d8a830', visor: '#ff4a2a', skin: '#b9906f', head: '#2a2420', mitre: true, heavy: true, pauldrons: true, robe: true };
  A.STYLES.boss.halo = true;

  // ------------------------------------------------- risveglio
  // un boss dorme (invulnerabile, fermo) finche la missione non lo sveglia
  function addormenta(e) { e.dormiente = true; e.invuln = true; if (!e.custom) e.state = 'sleep'; }
  function sveglia(w, e) {
    if (!e || !e.dormiente) return;
    e.dormiente = false;
    e.entrata = e.archetype === 'arcangelo' ? 3 : e.archetype === 'serafino' ? 2.4 : 1.6;
    e.entrataMax = e.entrata;
    e.invuln = true;
    if (!e.custom) { e.state = 'chase'; e.alerted = true; e.lastSeen = { x: w.player.x, y: w.player.y }; e.lastSeenAge = 0; }
    w.boss = e; w.bossMaxHp = e.maxHp; w.bossHp = e.hp; w.bossDead = false;
    sfx(w, e.celeste ? 'eye' : 'roar', 1);
    w.shake = Math.min(26, w.shake + 14);
    FX.ring(w, e.x, e.y, 10, 260, e.celeste ? '#ffe08a' : '#ff2f6d', 0.8);
  }

  // ---------------------------------------------------- update
  function update(w, dt) {
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      if (e.dead || e.dying > 0 || !e.boss || e.dormiente) continue;
      if (e.entrata > 0) {
        e.entrata -= dt;
        e.charge = 0; e.fireCd = Math.max(e.fireCd, 0.6);
        if (!e.custom) { e.stun = Math.max(e.stun, 0.05); }
        if (e.entrata <= 0) { e.invuln = false; e.stun = 0; e.state = e.custom ? e.state : 'chase'; }
        continue;
      }
      if (w.frozen > 0) continue;
      var f = COMPORTA[e.archetype];
      if (f) f(w, e, dt);
    }
    // gli spettacoli di morte
    var sp = w.spettacoli;
    if (sp) for (var j = sp.length - 1; j >= 0; j--) {
      var s = sp[j];
      s.t += dt;
      s.next = (s.next || 0) - dt;
      if (s.next <= 0 && s.t < s.dur - 0.6) {
        s.next = s.passo;
        var a = Math.random() * TAU, d = Math.random() * s.r;
        var x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
        if (s.luce) {
          FX.flash(w, x, y, 260, '#fff4d8', 1.4, 0.3); FX.ring(w, x, y, 8, 120, '#ffe08a', 0.4);
          FX.spark(w, x, y, a, 24, '#fff0c0'); FX.shards(w, x, y, a, 10);
          for (var g2 = 0; g2 < 3; g2++) GK.sangue.pezzo(w, x, y, Math.random() * TAU, ['scheggia', 'piuma', 'anello'][g2], 'cherubino', 420);
          sfx(w, 'shatter', 0.9);
        } else {
          FX.flash(w, x, y, 300, '#ffb45c', 1.5, 0.3); FX.ring(w, x, y, 10, 150, '#ffd08a', 0.45);
          FX.spark(w, x, y, 0, 26, '#ffd98a'); FX.smoke(w, x, y, 10, '#4a4238', 20);
          if (w.gore) FX.blood(w, x, y, a, 18, 380);
          for (var g3 = 0; g3 < 3; g3++) GK.sangue.pezzo(w, x, y, Math.random() * TAU, ['lamiera', 'budella', 'braccio'][g3], s.style || 'guardia', 460);
          if (w.decalCtx) { FX.bakeScorch(w.decalCtx, x, y, 40); if (w.gore) FX.bakePool(w.decalCtx, x, y, 22); }
          sfx(w, 'boom', 0.9);
        }
        w.shake = Math.min(26, w.shake + 10);
        if (GK.main && GK.main.glitch) GK.main.glitch(0.5);
      }
      if (s.t >= s.dur) { sp.splice(j, 1); if (s.fatto) s.fatto(); }
    }
  }

  // la morte che dura: lo spettacolo, poi la missione va avanti
  function morte(w, e, fatto) {
    if (!w.spettacoli) w.spettacoli = [];
    var luce = !!e.celeste;
    var dur = e.archetype === 'arcangelo' ? 5.5 : e.archetype === 'serafino' ? 4 : 3;
    var s = { tipo: e.archetype, x: e.x, y: e.y, t: 0, dur: dur, passo: luce ? 0.22 : 0.3, r: (e.rad || 20) + 30, luce: luce, style: e.style, fatto: fatto, e: e };
    w.spettacoli.push(s);
    // sparisce tutto il resto che gli apparteneva
    w.raggi = []; w.onde = [];
    for (var i = 0; i < w.bullets.length; i++) if (w.bullets[i].owner === 'enemy') w.bullets[i].dead = true;
    return s;
  }

  // ---------------------------------------------------- cervelli
  var COMPORTA = {
    // ------------------------------------------- I. il Cappellano di Ferro
    cappellano: function (w, e, dt) {
      var p = w.player;
      e.bt = (e.bt == null ? 3.5 : e.bt) - dt;
      if (e.hp < e.maxHp * 0.5 && !e.aperto) {
        e.aperto = true; e.armor = 0; e.speed *= 1.25;
        fase(w, e, 2, 'LA CORAZZA SI APRE');
        for (var k2 = 0; k2 < 6; k2++) GK.sangue.pezzo(w, e.x, e.y, Math.random() * TAU, 'lamiera', 'cappellano', 360);
        CE().evoca(w, 'guardia', e.x + 60, e.y); CE().evoca(w, 'guardia', e.x - 60, e.y);
        sfx(w, 'wallbreak', 1); w.shake = 18;
      }
      // finche ha la corazza, la ricarica piano: si toglie solo col muro
      if (!e.aperto && e.armor < 1 && !(e.stun > 0)) { e.rigen = (e.rigen || 0) + dt; if (e.rigen > 6) { e.rigen = 0; e.armor = 1; testo(w, e, 'SI RICOMPONE', '#d8a830'); } }
      if (e.carica) {
        var c = e.carica;
        c.t += dt;
        if (c.fase === 'prep') {
          e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * (c.t < c.prep * 0.7 ? 6 : 0.4));
          c.ang = e.aim; e.moving = false; e.custom = true;
          if (c.t >= c.prep) { c.fase = 'via'; c.t = 0; sfx(w, 'whoosh', 1); }
        } else if (c.fase === 'via') {
          var sp = (e.aperto ? 600 : 540) * dt;
          var bx = e.x, by = e.y;
          P.moveActor(e, Math.cos(c.ang) * sp, Math.sin(c.ang) * sp, w.level, 14);
          e.moving = true; e.walk += dt * 22;
          if (Math.random() < 0.6) FX.smoke(w, e.x, e.y, 1, '#6a6050', 7);
          if (U.dist(e.x, e.y, p.x, p.y) < 32 && !c.colpito) { c.colpito = true; CE().colpisci(w, 2, c.ang); GK.combat.knock(w, p, c.ang, 360); }
          var fermo = Math.hypot(e.x - bx, e.y - by) < sp * 0.3;
          if (fermo || c.t > 1.3) {
            e.custom = false; e.carica = null; e.bt = (e.aperto ? 3 : 4.5) + Math.random() * 1.5;
            if (fermo) {
              GK.combat.hitWall(w, e.x + Math.cos(c.ang) * 26, e.y + Math.sin(c.ang) * 26, 8, c.ang);
              e.stun = 2; e.stunMax = 2; e.state = 'stunned'; e.armor = 0; e.rigen = 0;
              testo(w, e, 'SCOPERTO', '#9fd0ff');
              FX.ring(w, e.x, e.y, 6, 80, '#9fd0ff', 0.4);
              w.shake = Math.min(26, w.shake + 14); sfx(w, 'slam', 0.9);
            }
          }
        }
        return;
      }
      if (e.bt <= 0 && (e.state === 'chase' || e.state === 'attack') && !(e.stun > 0) && U.dist(e.x, e.y, p.x, p.y) > 80) {
        e.carica = { fase: 'prep', t: 0, prep: 0.8, ang: e.aim };
        e.custom = true; e.charge = 0;
        testo(w, e, 'CARICA', '#ffd23a');
        sfx(w, 'roar', 0.6);
      }
    },

    // ------------------------------------------- II. la Madre del Coro
    madre: function (w, e, dt) {
      e.bt = (e.bt == null ? 2.5 : e.bt) - dt;
      e.ct = (e.ct == null ? 10 : e.ct) - dt;
      if (e.hp < e.maxHp * 0.5 && e.fase !== 2) { fase(w, e, 2, 'LA CANZONE SALE'); e.speed *= 1.2; }
      var corto = e.fase === 2;
      if (e.canto) {
        var c = e.canto; c.t += dt;
        e.custom = true; e.moving = false; e.charge = 0;
        if (c.t < 1.4) {
          if (Math.random() < 0.3) FX.ring(w, e.x, e.y, 10, 90, '#ffd23a', 0.3);
        } else if (!c.via) {
          c.via = true;
          sfx(w, 'choir', 1);
          testo(w, e, 'CANTA', '#ffd23a');
          for (var i = 0; i < w.enemies.length; i++) {
            var m = w.enemies[i];
            if (m.flower && !m.boss && !m.dead) { m.speed *= 1.6; m.cantaT = 4; m.state = 'chase'; m.alerted = true; m.lastSeen = { x: w.player.x, y: w.player.y }; }
          }
        }
        if (c.t > 1.4 + 4) {
          e.canto = null; e.custom = false; e.ct = corto ? 10 : 14;
          for (var j = 0; j < w.enemies.length; j++) { var q = w.enemies[j]; if (q.cantaT > 0) { q.cantaT = 0; q.speed /= 1.6; } }
        }
        return;
      }
      if (e.ct <= 0) { e.canto = { t: 0 }; testo(w, e, 'LA CANZONE', '#ffd23a'); return; }
      if (e.bt <= 0) {
        e.bt = corto ? 6 : 8;
        var vive = 0;
        for (var k3 = 0; k3 < w.enemies.length; k3++) if (w.enemies[k3].flower && !w.enemies[k3].dead && !w.enemies[k3].boss) vive++;
        if (vive < 6) {
          for (var n = 0; n < (corto ? 3 : 2); n++) { var pt = CE().postoLibero(w, e.x, e.y, 80, 200, 14); if (pt) CE().evoca(w, 'margherita', pt.x, pt.y); }
          sfx(w, 'roar', 0.4);
          FX.ring(w, e.x, e.y, 10, 220, '#ffd23a', 0.5);
        }
      }
    },

    // ------------------------------------------- III. il Celebrante della flotta
    celebrante: function (w, e, dt) {
      var p = w.player, ar = e.arena;
      e.bt = (e.bt == null ? 4 : e.bt) - dt;
      e.lt = (e.lt == null ? 6 : e.lt) - dt;
      // lo scudo dei turiboli
      if (!e.scudo1 && e.hp < e.maxHp * 0.6) { e.scudo1 = true; scudo(w, e); fase(w, e, 2, 'LO SCUDO DEI TURIBOLI'); }
      if (!e.scudo2 && e.hp < e.maxHp * 0.28) { e.scudo2 = true; scudo(w, e); fase(w, e, 3, 'IL SECONDO SCUDO'); }
      if (e.guardie) {
        var vivi = e.guardie.filter(function (q) { return !q.dead && q.dying <= 0; });
        e.invuln = vivi.length > 0;
        if (!vivi.length) { e.guardie = null; testo(w, e, 'SCUDO GIU', '#9fd0ff'); sfx(w, 'shatter', 1); FX.ring(w, e.x, e.y, 6, 120, '#ffd86a', 0.5); }
      }
      // la flotta spara sulle corsie
      if (e.lt <= 0 && ar) {
        e.lt = e.fase >= 2 ? 6.5 : 8.5;
        var vert = Math.random() < 0.5;
        var n = e.fase >= 3 ? 4 : 3;
        for (var i = 0; i < n; i++) {
          var off = (i - (n - 1) / 2) * 110 + (Math.random() - 0.5) * 30;
          if (vert) CE().raggio(w, { x: U.clamp(p.x + off, ar.x0 + 20, ar.x1 - 20), y: ar.y0 + 4, ang: Math.PI / 2, segue: 0, carica: 1.3, durata: 0.45, larg: 20, dmg: 2, col: '#ffd23a', len: ar.y1 - ar.y0 });
          else CE().raggio(w, { x: ar.x0 + 4, y: U.clamp(p.y + off, ar.y0 + 20, ar.y1 - 20), ang: 0, segue: 0, carica: 1.3, durata: 0.45, larg: 20, dmg: 2, col: '#ffd23a', len: ar.x1 - ar.x0 });
        }
        testo(w, e, 'LA FLOTTA SPARA', '#ffd23a');
        sfx(w, 'alarm', 0.6);
      }
      if (e.bt <= 0 && !(e.stun > 0)) {
        e.bt = 3.6 + Math.random() * 1.6;
        var pt = CE().postoLibero(w, p.x, p.y, 150, 300, 14);
        if (pt) {
          FX.smoke(w, e.x, e.y, 14, '#2a1030', 14);
          FX.ring(w, e.x, e.y, 4, 60, '#b98cff', 0.4);
          e.x = pt.x; e.y = pt.y;
          FX.smoke(w, e.x, e.y, 14, '#2a1030', 14);
          sfx(w, 'teleport', 0.8);
          e.fireCd = 0.35;
        }
      }
    },

    // ------------------------------------------- IV. il Serafino
    serafino: function (w, e, dt) {
      var p = w.player;
      e.t += dt;
      e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * 1.2);
      var aperto = (w.sigilliRotti || 0) >= 4;
      e.invuln = !aperto;
      e.apre = U.approach(e.apre || 0, aperto ? 1 : 0, 0.8, dt);
      if (aperto && e.fase !== 2) { fase(w, e, 2, 'LE ALI SI APRONO'); sfx(w, 'choir', 1); }
      var at = e.att;
      if (at) {
        at.t += dt;
        if (at.tipo === 'ali') {
          if (at.t > 1.1 && !at.fatto) {
            at.fatto = true;
            CE().onda(w, e.x, e.y, 560, 330, 2, '#ffb060');
            w.shake = Math.min(26, w.shake + 16);
            FX.flash(w, e.x, e.y, 320, '#ffb060', 1.3, 0.3);
            sfx(w, 'slam', 1);
            if (aperto) at.bis = 0.45;
          }
          if (at.bis > 0) { at.bis -= dt; if (at.bis <= 0) CE().onda(w, e.x, e.y, 560, 330, 2, '#fff0c0'); }
          if (at.t > 1.8) e.att = null;
        } else if (at.tipo === 'occhi') {
          at.cd -= dt;
          if (at.cd <= 0 && at.n > 0) {
            at.n--; at.cd = 0.4;
            var base = Math.atan2(p.y - e.y, p.x - e.x);
            for (var s = -3; s <= 3; s++) CE().sparaLuce(w, e.x + Math.cos(base) * 40, e.y + Math.sin(base) * 40, base + s * 0.16, 210, 1, 5, 'luce', 4);
            FX.flash(w, e.x, e.y, 180, '#ffe08a', 1, 0.12);
            sfx(w, 'chime', 0.8);
          }
          if (at.n <= 0 && at.cd <= 0) e.att = null;
        } else if (at.tipo === 'fiamma') {
          if (!at.r) {
            at.r = CE().raggio(w, { x: e.x, y: e.y, ang: Math.atan2(p.y - e.y, p.x - e.x) + 0.9, segue: 0, carica: 1.1, durata: 3, larg: 12, dmg: 2, col: '#ff8a3a', gira: (Math.random() < 0.5 ? -1 : 1) * 1.1, len: 700 });
            sfx(w, 'beam', 1);
          }
          if (at.t > 4.2) e.att = null;
        }
        return;
      }
      e.bt = (e.bt == null ? 2 : e.bt) - dt;
      if (e.bt <= 0) {
        e.ciclo = (e.ciclo || 0) + 1;
        if (aperto && e.ciclo % 3 === 0) { e.att = { tipo: 'fiamma', t: 0 }; testo(w, e, 'LA FIAMMA', '#ff8a3a'); }
        else if (e.ciclo % 2 === 0) { e.att = { tipo: 'occhi', t: 0, n: aperto ? 4 : 3, cd: 0.6 }; testo(w, e, 'GLI OCCHI', '#ffe08a'); sfx(w, 'eye', 0.5); }
        else { e.att = { tipo: 'ali', t: 0 }; testo(w, e, 'LE ALI', '#ffb060'); sfx(w, 'roar', 0.4); }
        if (e.ciclo % 4 === 0) { var vivi = 0; w.enemies.forEach(function (q) { if (q.ai === 'cherubino' || q.style === 'cherubino') if (!q.dead) vivi++; }); if (vivi < 3) { CE().evoca(w, 'cherubino', e.x - 90, e.y + 90); CE().evoca(w, 'cherubino', e.x + 90, e.y + 90); } }
        e.bt = aperto ? 1.6 : 2.4;
      }
    },

    // ------------------------------------------- V. l'Arcangelo dell'Occhio
    arcangelo: function (w, e, dt) {
      var p = w.player, ar = e.arena;
      e.t += dt;
      e.rot = (e.rot || 0) + dt * (e.fase === 3 ? 0.9 : 0.5);
      // fluttua piano, sempre sopra di te
      if (ar) {
        var tx = U.clamp(p.x, ar.x0 + 140, ar.x1 - 140), ty = ar.y0 + 150 + Math.sin(e.t * 0.4) * 30;
        e.x += (tx - e.x) * Math.min(1, dt * 0.35);
        e.y += (ty - e.y) * Math.min(1, dt * 0.35);
      }
      var gx = p.x - e.x, gy = p.y - e.y, gd = Math.hypot(gx, gy) || 1;
      e.gx = U.lerp(e.gx || 0, gx / gd, Math.min(1, dt * 4)); e.gy = U.lerp(e.gy || 0, gy / gd, Math.min(1, dt * 4));
      // ammicca quando lo colpisci troppo: un secondo di palpebra chiusa
      e.colpi = e.colpi || 0;
      if (e.hp < (e.hpPrima == null ? e.hp : e.hpPrima)) { e.colpi += e.hpPrima - e.hp; e.ferita = Math.min(1, (e.ferita || 0) + 0.25); }
      e.hpPrima = e.hp;
      e.ferita = Math.max(0, (e.ferita || 0) - dt * 0.6);
      if (e.chiuso > 0) { e.chiuso -= dt; e.invuln = true; if (e.chiuso <= 0) { e.invuln = false; sfx(w, 'eye', 0.5); } }
      else if (e.colpi >= 7) { e.colpi = 0; e.chiuso = 1.1; testo(w, e, 'AMMICCA', '#ffe08a'); }
      if (e.hp < e.maxHp * 0.66 && (e.fase || 1) < 2) { fase(w, e, 2, 'TI LEGGE'); dice(w, 'occhio', 'adesso ti leggo. so dove andrai.'); }
      if (e.hp < e.maxHp * 0.33 && e.fase < 3) { fase(w, e, 3, 'IL PAVIMENTO CEDE'); dice(w, 'occhio', 'il pavimento era un favore. lo ritiro.'); }
      var F = e.fase || 1;
      // il pavimento: anelli che si crepano (telegrafo) e poi cadono
      if (F >= 3 && ar && w.level.crepa) {
        e.pt = (e.pt == null ? 2 : e.pt) - dt;
        if (e.pt <= 0) {
          e.pt = 7;
          var schema = (e.schema = ((e.schema || 0) + 1) % 3);
          w.level.crepa(function (cx, cy) {
            var dx = cx - (ar.x0 + ar.x1) / 2, dy = cy - (ar.y0 + ar.y1) / 2;
            if (schema === 0) return Math.floor(Math.hypot(dx, dy) / 70) % 2 === 1;
            if (schema === 1) return (Math.floor(cx / 96) + Math.floor(cy / 96)) % 2 === 0;
            return Math.abs(dx) > 150 && Math.abs(dy) < 220 || Math.abs(dy) > 200;
          }, 1.6, 5);
          testo(w, e, 'IL PAVIMENTO', '#ffffff');
          sfx(w, 'roar', 0.5);
        }
      }
      var at = e.att;
      if (at) {
        at.t += dt;
        if (at.tipo === 'sguardo') {
          if (!at.r) {
            var a0 = Math.atan2(p.y - e.y, p.x - e.x);
            var dir = Math.random() < 0.5 ? -1 : 1;
            at.r = CE().raggio(w, { x: e.x, y: e.y, ang: a0 - dir * 0.7, segue: 0, carica: 1.1, durata: 1.3, larg: 11, dmg: 2, col: '#ff3a2a', gira: dir * 1.1, len: 900 });
            if (F >= 2) CE().raggio(w, { x: e.x, y: e.y, ang: a0 + dir * 0.7 + Math.PI, segue: 0, carica: 1.1, durata: 1.3, larg: 11, dmg: 2, col: '#ff3a2a', gira: -dir * 1.1, len: 900 });
            sfx(w, 'beam', 1);
          }
          if (at.t > 2.6) e.att = null;
        } else if (at.tipo === 'lacrime') {
          at.cd -= dt;
          if (at.cd <= 0 && at.n > 0) {
            at.n--; at.cd = F >= 2 ? 0.55 : 0.7;
            var N = 18, gap = Math.floor(Math.random() * N), off = Math.random() * TAU;
            for (var i = 0; i < N; i++) {
              if (i === gap || i === (gap + 1) % N || i === (gap + 2) % N) continue;
              var ang = off + i / N * TAU;
              CE().sparaLuce(w, e.x + Math.cos(ang) * 50, e.y + Math.sin(ang) * 50, ang, F >= 2 ? 165 : 145, 1, 5, 'lacrima', 5);
            }
            sfx(w, 'chime', 0.8);
            FX.flash(w, e.x, e.y, 200, '#fff4d8', 0.9, 0.15);
          }
          if (at.n <= 0 && at.cd <= 0) e.att = null;
        } else if (at.tipo === 'lettura') {
          // spara dove stai per andare: guarda la tua velocita
          at.cd -= dt;
          if (at.cd <= 0 && at.n > 0) {
            at.n--; at.cd = 0.5;
            var lead = 0.55;
            var fx = p.x + (p.vx || 0) * lead, fy = p.y + (p.vy || 0) * lead;
            var la = Math.atan2(fy - e.y, fx - e.x);
            for (var s = -1; s <= 1; s++) CE().sparaLuce(w, e.x + Math.cos(la) * 50, e.y + Math.sin(la) * 50, la + s * 0.09, 300, 1, 4, 'rosso', 4);
            FX.text(w, fx, fy - 10, '✕', '#ff3a2a');
            sfx(w, 'laser', 0.4);
          }
          if (at.n <= 0 && at.cd <= 0) e.att = null;
        } else if (at.tipo === 'fermo') {
          if (at.t > 1 && !at.fatto) {
            at.fatto = true;
            p.stun = Math.max(p.stun, 1.1);
            w.edwardStop = 1.1;
            FX.ring(w, e.x, e.y, 10, 700, '#ffffff', 0.8);
            sfx(w, 'timestop', 1);
            var off2 = Math.random() * TAU;
            for (var r2 = 0; r2 < 14; r2++) { if (r2 % 4 === 0) continue; var a2 = off2 + r2 / 14 * TAU; CE().sparaLuce(w, e.x, e.y, a2, 120, 1, 6, 'lacrima', 6); }
          }
          if (at.t > 2.2) e.att = null;
        }
        return;
      }
      w.edwardStop = Math.max(0, (w.edwardStop || 0) - dt);
      e.bt = (e.bt == null ? 1.5 : e.bt) - dt;
      if (e.bt <= 0 && !(e.chiuso > 0)) {
        e.ciclo = (e.ciclo || 0) + 1;
        var c = e.ciclo;
        if (F >= 3 && c % 5 === 0) { e.att = { tipo: 'fermo', t: 0 }; testo(w, e, 'FERMO', '#ffffff'); sfx(w, 'eye', 1); }
        else if (c % 2 === 0) { e.att = { tipo: 'sguardo', t: 0 }; testo(w, e, 'LO SGUARDO', '#ff3a2a'); }
        else if (F >= 2 && c % 3 === 0) { e.att = { tipo: 'lettura', t: 0, n: 4, cd: 0.4 }; testo(w, e, 'TI LEGGO', '#ff3a2a'); }
        else { e.att = { tipo: 'lacrime', t: 0, n: F >= 2 ? 4 : 3, cd: 0.4 }; testo(w, e, 'LE LACRIME', '#fff4d8'); }
        if (F >= 2 && c % 4 === 0) {
          var echi = 0; w.enemies.forEach(function (q) { if (q.ai === 'eco' && !q.dead) echi++; });
          if (echi < 2) { var pt = CE().postoLibero(w, p.x, p.y, 120, 220, 14); if (pt) CE().evoca(w, 'eco', pt.x, pt.y); }
          if (w.hooks && w.hooks.finto) w.hooks.finto();
        }
        e.bt = F >= 3 ? 1.5 : F >= 2 ? 1.9 : 2.3;
      }
    },
  };

  function scudo(w, e) {
    var ar = e.arena;
    e.guardie = [];
    var punti = ar ? [[ar.x0 + 60, ar.y0 + 60], [ar.x1 - 60, ar.y1 - 60]] : [[e.x - 150, e.y], [e.x + 150, e.y]];
    for (var i = 0; i < punti.length; i++) e.guardie.push(CE().evoca(w, 'turibolo', punti[i][0], punti[i][1]));
    e.invuln = true;
    sfx(w, 'bell', 1);
    testo(w, e, 'SCHERMATO', '#ffd86a');
  }

  // ---------------------------------------------------- disegno
  function drawCamera(g, a, t) {
    g.save();
    g.translate(a.x, a.y);
    GK.props.shadow(g, 3, 5, 16, 10, 0.4);
    g.fillStyle = '#2a2a28'; g.fillRect(-5, -5, 10, 10);
    g.rotate(a.aim);
    g.fillStyle = a.flash > 0 ? '#fff' : '#5a5a56';
    GK.props.roundRect(g, -4, -5, 16, 10, 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#111'; g.beginPath(); g.arc(12, 0, 3.4, 0, TAU); g.fill();
    g.fillStyle = a.state === 'chase' ? '#ff2a1a' : '#5affb0';
    g.beginPath(); g.arc(12.4, 0, 1.6, 0, TAU); g.fill();
    g.fillStyle = (t * 2 % 1) < 0.5 ? '#ff2a1a' : '#400';
    g.beginPath(); g.arc(-1, -3, 1.2, 0, TAU); g.fill();
    g.restore();
  }

  // la Madre: una veste d'osso, quattro braccia lunghe, una corona di petali
  // e al centro del fiore un occhio, che si apre quando canta
  function drawMadre(g, a, t) {
    var s = 1.75;
    var canto = a.canto ? Math.min(1, a.canto.t / 1.4) : 0;
    var ent = a.entrata > 0 ? 1 - a.entrata / a.entrataMax : 1;
    g.save();
    g.translate(a.x, a.y);
    GK.props.shadow(g, 4, 10, 46 * ent, 22 * ent, 0.5);
    g.scale(s * (0.4 + 0.6 * ent), s * (0.4 + 0.6 * ent));
    g.rotate(a.aim);
    var body = a.flash > 0 ? '#ffffff' : '#d8d0c0';
    // la veste
    var rg = g.createRadialGradient(-4, 0, 2, -4, 0, 18);
    rg.addColorStop(0, body); rg.addColorStop(1, '#7a7060');
    g.fillStyle = rg;
    g.beginPath(); g.ellipse(-5, 0, 14, 16, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.8; g.stroke();
    // quattro braccia
    var reach = a.anim ? Math.sin(Math.min(1, a.anim.t / a.anim.dur) * Math.PI) * 8 : 0;
    for (var i = 0; i < 4; i++) {
      var side = i < 2 ? -1 : 1, lvl = i % 2;
      var sw = Math.sin(t * 3 + i) * 2;
      A.limb(g, 0, side * (6 + lvl * 3), 14 + reach + lvl * 3, side * (10 + lvl * 4) + sw, 2.4, '#e8e0d0', 'rgba(0,0,0,0.4)');
      g.fillStyle = '#b08a7a'; g.beginPath(); g.arc(14 + reach + lvl * 3, side * (10 + lvl * 4) + sw, 1.6, 0, TAU); g.fill();
    }
    g.restore();
    // la corona di petali e l'occhio: non ruota con lei, gira per conto suo
    g.save();
    g.translate(a.x, a.y);
    g.scale(ent, ent);
    for (var ring = 0; ring < 2; ring++) {
      var n = 14, R = ring ? 15 : 24;
      for (var j = 0; j < n; j++) {
        var pa = j / n * TAU + t * (ring ? -0.3 : 0.2) * (1 + canto * 3);
        g.save(); g.rotate(pa);
        g.fillStyle = a.flash > 0 ? '#ffffff' : (ring ? '#f4eedc' : (j % 4 === 0 ? '#9a1a24' : '#e8e2d2'));
        g.beginPath(); g.ellipse(R, 0, ring ? 8 : 11, ring ? 3 : 4, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.6; g.stroke();
        g.restore();
      }
    }
    GK.occhio.disegna(g, 0, 0, 8, { apertura: 0.1 + canto * 0.9, t: t, raggi: canto, anello: false, gx: Math.cos(a.aim) * 0.6, gy: Math.sin(a.aim) * 0.6 });
    if (canto > 0) {
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(255,210,58,' + (0.4 * canto) + ')';
      g.lineWidth = 3;
      for (var r = 0; r < 3; r++) { g.beginPath(); g.arc(0, 0, 30 + ((t * 40 + r * 25) % 75), 0, TAU); g.stroke(); }
    }
    g.restore();
  }

  // un'ala del Serafino: ventaglio di lame, oro che finisce in fiamma, occhi sulle penne
  function alaSerafino(g, len, larg, t, seme, occhi, apre) {
    for (var i = 0; i < 7; i++) {
      var u = i / 6 - 0.5;
      var fa = u * larg;
      var L = len * (0.75 + 0.25 * Math.cos(u * 2.4)) * (1 + Math.sin(t * 2 + seme + i) * 0.03);
      g.save(); g.rotate(fa);
      var fg = g.createLinearGradient(0, 0, L, 0);
      fg.addColorStop(0, '#fff6dc'); fg.addColorStop(0.55, '#f0c860'); fg.addColorStop(0.85, '#ff8a3a'); fg.addColorStop(1, 'rgba(255,80,20,0)');
      g.fillStyle = fg;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -L * 0.09, L, Math.sin(t * 4 + i + seme) * 3); g.quadraticCurveTo(L * 0.5, L * 0.09, 0, 0); g.fill();
      g.strokeStyle = 'rgba(90,50,10,0.45)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(4, 0); g.lineTo(L * 0.8, 0); g.stroke();
      if (occhi && i % 2 === 1) {
        var ap = 0.2 + apre * 0.8;
        g.fillStyle = '#2a1408'; g.beginPath(); g.ellipse(L * 0.55, 0, 4, 2.4 * ap + 0.4, 0, 0, TAU); g.fill();
        if (ap > 0.3) { g.fillStyle = '#c4211c'; g.beginPath(); g.arc(L * 0.55, 0, 1.6 * ap, 0, TAU); g.fill(); }
      }
      g.restore();
    }
  }
  function drawSerafino(g, a, t, morteK) {
    var mk = morteK || 0;
    var apre = a.apre || 0;
    var ent = a.dormiente ? 0 : (a.entrata > 0 ? 1 - a.entrata / a.entrataMax : 1);
    var at = a.att;
    var carica = at && at.tipo === 'ali' && at.t < 1.1 ? at.t / 1.1 : 0;
    g.save();
    g.translate(a.x, a.y);
    // la luce sotto: il pavimento brucia
    g.save(); g.globalCompositeOperation = 'lighter';
    var gl = g.createRadialGradient(0, 0, 10, 0, 0, 170 + carica * 80);
    gl.addColorStop(0, 'rgba(255,210,120,' + (0.35 + apre * 0.3 + carica * 0.3) * (1 - mk) + ')'); gl.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 170 + carica * 80, 0, TAU); g.fill();
    g.restore();
    if (a.flash > 0) g.globalAlpha = 1;
    // sei ali: le due di sopra coprono il volto, le due di mezzo volano, le due di sotto coprono i piedi.
    // da chiuse si stringono sul corpo come una gabbia
    var span = 0.35 + 0.65 * Math.max(apre, ent * 0.3) + carica * 0.3;
    var coppie = [[-Math.PI / 2, 1.0], [0, 1.25], [Math.PI / 2, 0.9]];
    for (var c = 0; c < 3; c++) {
      for (var s = -1; s <= 1; s += 2) {
        g.save();
        var base = coppie[c][0];
        var dirA = base + s * (Math.PI / 2) * (0.25 + 0.75 * span) * (c === 1 ? 1 : 0.8);
        if (c !== 1) dirA = base + s * (0.35 + span * 0.9);
        else dirA = (s < 0 ? Math.PI : 0) + (Math.sin(t * 1.2) * 0.08) * s;
        g.rotate(dirA + mk * s * 0.8);
        g.globalAlpha = 1 - mk * 0.8;
        alaSerafino(g, (95 * coppie[c][1]) * (0.55 + 0.45 * ent) * (1 - mk * 0.5), 0.9 + span * 0.5, t, c * 3 + s, c === 1, apre);
        g.restore();
      }
    }
    // il corpo: una colonna di fuoco bianco
    var core = g.createRadialGradient(0, 0, 2, 0, 0, 40);
    core.addColorStop(0, '#ffffff'); core.addColorStop(0.4, a.flash > 0 ? '#ffffff' : '#ffe6a0'); core.addColorStop(1, 'rgba(255,140,40,0)');
    g.fillStyle = core; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
    // la gabbia dei sigilli: finche regge, l'occhio e coperto
    if (apre < 1) {
      g.save(); g.globalAlpha = (1 - apre) * (1 - mk);
      g.strokeStyle = '#d8a830'; g.lineWidth = 3;
      for (var b = 0; b < 8; b++) { var ba = b / 8 * TAU + t * 0.2; g.beginPath(); g.moveTo(Math.cos(ba) * 12, Math.sin(ba) * 12); g.lineTo(Math.cos(ba) * 30, Math.sin(ba) * 30); g.stroke(); }
      g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke();
      g.restore();
    }
    GK.occhio.disegna(g, 0, 0, 16, { apertura: apre * (1 - mk), t: t, raggi: 0.4 + apre * 0.5, anello: false, gx: Math.cos(a.aim) * 0.7, gy: Math.sin(a.aim) * 0.7, ferita: mk });
    if (a.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a.flash * 0.6; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.fill(); }
    g.restore();
  }

  // l'Arcangelo: l'Occhio grande, due ruote, otto lame di luce
  function drawArcangelo(g, a, t, morteK) {
    var mk = morteK || 0;
    var ent = a.dormiente ? 0 : (a.entrata > 0 ? 1 - a.entrata / a.entrataMax : 1);
    var at = a.att;
    var hot = at && at.tipo === 'sguardo' ? Math.min(1, at.t / 1.1) : at && at.tipo === 'fermo' ? 1 : 0;
    var R = 46;
    var ap = a.dormiente ? 0 : Math.max(0, ent * (a.chiuso > 0 ? 0.08 : 1) * (1 - mk));
    if (at && at.tipo === 'fermo' && at.t < 0.6) ap *= 0.1;
    g.save();
    g.translate(a.x, a.y);
    // ombra a terra, lontana: vola alto
    g.save(); g.globalAlpha = 0.35 * (1 - mk); g.translate(10, 120); g.scale(1, 0.35);
    var sg = g.createRadialGradient(0, 0, 0, 0, 0, 120); sg.addColorStop(0, 'rgba(0,0,0,0.6)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.fill(); g.restore();
    // otto lame di luce, a ventaglio come ali
    for (var i = 0; i < 8; i++) {
      var side = i < 4 ? -1 : 1, j = i % 4;
      var ang = (side < 0 ? Math.PI : 0) + side * (-0.75 + j * 0.42) + Math.sin(t * 0.9 + j) * 0.06 * side + mk * side * (j - 1.5) * 0.6;
      var L = (150 - j * 18) * (0.3 + 0.7 * ent);
      g.save(); g.rotate(ang);
      g.globalAlpha = 1 - mk;
      g.translate(R * 0.9 + mk * 80 * (j + 1), 0);
      var bg = g.createLinearGradient(0, 0, L, 0);
      bg.addColorStop(0, 'rgba(255,255,255,0.95)'); bg.addColorStop(0.7, 'rgba(255,236,190,0.55)'); bg.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = bg;
      g.beginPath(); g.moveTo(0, -9 + j); g.lineTo(L, 0); g.lineTo(0, 9 - j); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(10,6,4,0.8)'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = 'rgba(255,220,140,0.6)'; g.lineWidth = 0.6;
      g.beginPath(); g.moveTo(6, 0); g.lineTo(L * 0.85, 0); g.stroke();
      g.restore();
    }
    // le due ruote (di taglio e di piatto), studded di occhi
    var rot = a.rot || 0;
    g.save(); g.globalAlpha = (1 - mk) * ent;
    g.strokeStyle = '#e8c060'; g.lineWidth = 3;
    g.save(); g.rotate(rot);
    g.beginPath(); g.ellipse(0, 0, R + 30, (R + 30) * 0.32, 0, 0, TAU); g.stroke();
    for (var e1 = 0; e1 < 10; e1++) { var ea = e1 / 10 * TAU + t * 0.4; var ex = Math.cos(ea) * (R + 30), ey = Math.sin(ea) * (R + 30) * 0.32; GK.occhio.disegna(g, ex, ey, 3.2, { apertura: 0.3 + hot * 0.7, t: t, raggi: 0, anello: false }); }
    g.restore();
    g.save(); g.rotate(-rot * 0.7 + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, R + 44, (R + 44) * 0.22, 0, 0, TAU); g.stroke();
    g.restore();
    g.restore();
    // l'Occhio
    GK.occhio.disegna(g, 0, 0, R * (0.5 + 0.5 * ent), {
      apertura: ap, gx: a.gx || 0, gy: a.gy || 0, t: t, raggi: (0.6 + hot * 0.6) * (1 - mk) + mk * 2, anello: 1,
      pupilla: 1 - hot * 0.55, ferita: Math.max(a.ferita || 0, mk), rosso: hot > 0 ? '#ff8a6a' : null,
    });
    if (a.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a.flash * 0.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); }
    g.restore();
  }

  // dormiente: solo un velo, nessun segno di cosa c'e sotto
  function drawDormiente(g, a, t) {
    g.save(); g.globalCompositeOperation = 'lighter';
    var r = 30 + Math.sin(t * 1.5) * 6;
    var gg = g.createRadialGradient(a.x, a.y, 0, a.x, a.y, r * 2);
    gg.addColorStop(0, 'rgba(255,240,200,0.25)'); gg.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gg; g.beginPath(); g.arc(a.x, a.y, r * 2, 0, TAU); g.fill();
    g.restore();
  }

  // gli spettacoli di morte dei celesti grandi: si disegnano finche durano
  function drawSpettacoli(g, w, t) {
    var sp = w.spettacoli;
    if (!sp) return;
    for (var i = 0; i < sp.length; i++) {
      var s = sp[i], k = s.t / s.dur;
      if (s.tipo === 'serafino') drawSerafino(g, s.e, t, Math.min(1, k * 1.2));
      else if (s.tipo === 'arcangelo') {
        var e = s.e;
        e.x += Math.sin(t * 40) * k * 1.5;
        drawArcangelo(g, e, t, Math.min(1, k * 1.1));
      }
      if (s.luce && k > 0.6) {
        g.save(); g.globalCompositeOperation = 'lighter';
        var rr = (k - 0.6) / 0.4 * 600;
        var lg = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, rr + 1);
        lg.addColorStop(0, 'rgba(255,255,255,' + (k - 0.6) * 2 + ')'); lg.addColorStop(1, 'rgba(255,240,200,0)');
        g.fillStyle = lg; g.beginPath(); g.arc(s.x, s.y, rr + 1, 0, TAU); g.fill();
        g.restore();
      }
    }
  }

  // il fanciullo: seduto per terra, col coniglio. Compare e sparisce.
  function drawFanciullo(g, f, t) {
    if (!f.visibile) return;
    var a = f.alpha == null ? 1 : f.alpha;
    g.save();
    g.globalAlpha = a * (Math.random() < 0.08 ? 0.3 : 1);
    g.translate(f.x + (Math.random() < 0.1 ? (Math.random() - 0.5) * 8 : 0), f.y);
    GK.props.shadow(g, 2, 6, 18, 8, 0.4);
    for (var y = -6; y <= 6; y += 3) { g.fillStyle = (y / 3) % 2 ? '#5a5a5a' : '#2a2a2a'; g.fillRect(-7, y, 14, 3); }
    g.fillStyle = '#8a8a86'; g.beginPath(); g.arc(0, -9, 6, 0, TAU); g.fill();
    g.fillStyle = '#000'; g.fillRect(-3, -10, 2, 2); g.fillRect(1, -10, 2, 2);
    g.fillStyle = '#c8c4bc'; g.beginPath(); g.ellipse(9, 3, 4, 3, 0, 0, TAU); g.fill(); g.fillRect(8, -6, 1.5, 6); g.fillRect(10.5, -5, 1.5, 5);
    g.restore();
  }

  A.STYLES.camera.draw = function (g, a, t) { drawCamera(g, a, t); };
  A.STYLES.madre.draw = function (g, a, t) { if (a.dormiente) { drawDormiente(g, a, t); return; } drawMadre(g, a, t); };
  A.STYLES.serafino = { size: 1, body: '#fff0c0', trim: '#ff8a3a', skin: '#fff', head: '#fff', draw: function (g, a, t) { drawSerafino(g, a, t, 0); } };
  A.STYLES.arcangelo = { size: 1, body: '#ffffff', trim: '#c4211c', skin: '#fff', head: '#fff', draw: function (g, a, t) { drawArcangelo(g, a, t, 0); } };

  GK.boss = {
    update: update, morte: morte, addormenta: addormenta, sveglia: sveglia,
    drawSpettacoli: drawSpettacoli, drawFanciullo: drawFanciullo,
    evoca: function (w, tipo, x, y, o) { return CE().evoca(w, tipo, x, y, o); },
  };
}(window.GK));
