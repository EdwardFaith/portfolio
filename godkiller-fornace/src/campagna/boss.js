// ============================================================
// boss.js — chi sta in fondo a ogni settore, e come si muove.
//   IL CAPOCANTIERE   carica a testa bassa; se sbatte, resta stordito
//   LA MADRE          chiama le margherite, e piu e ferita piu corre
//   IL CELEBRANTE     sparisce nel fumo e riappare alle tue spalle
//   IL GIGANTE ZERO   martello (l'onda si salta con lo scatto), occhio,
//                     quattro valvole che lo tengono corazzato
//   EDWARD WHITE      balza, chiama i robot, e alla fine ferma il tempo
// Qui stanno anche la telecamera, il fanciullo che compare e
// sparisce, i generatori e le valvole.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, FX = GK.fx, E = GK.enemy, P = GK.player, W = GK.weapons, TAU = U.TAU;
  var A = GK.actors;

  function sfx(world, n, v) { if (world.audio) world.audio.play(n, { vol: v == null ? 1 : v }); }
  function testo(world, e, s, col) { FX.text(world, e.x, e.y - 40, s, col || '#ff2f6d'); }

  // un posto libero vicino a (x, y), lontano almeno min
  function postoLibero(world, x, y, min, max, rad) {
    var lv = world.level;
    for (var k = 0; k < 40; k++) {
      var a = Math.random() * TAU, d = min + Math.random() * (max - min);
      var px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (lv.freeSpot(px, py, rad || 16) && GK.lighting.hasLOS(lv, x, y, px, py)) return { x: px, y: py };
    }
    return null;
  }

  function evoca(world, tipo, x, y, opts) {
    var e = E.createEnemy({ x: x, y: y, archetype: tipo, angle: Math.random() * TAU, patrol: [] }, world.level);
    E.alertTo(e, world.player.x, world.player.y, true);
    e.alerted = true;
    world.enemies.push(e);
    world.total++;
    FX.smoke(world, x, y, 10, '#3a3a3a', 12);
    FX.ring(world, x, y, 4, 40, '#ff2f6d', 0.3);
    return e;
  }
  function evocaVicino(world, tipo, cx, cy, n) {
    for (var i = 0; i < n; i++) {
      var pt = postoLibero(world, cx, cy, 90, 240, 14);
      if (pt) evoca(world, tipo, pt.x, pt.y);
    }
  }

  // ---------------------------------------------------- update
  function update(world, dt) {
    if (world.frozen > 0) return;
    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (e.dead || e.dying > 0 || !e.boss) continue;
      var f = COMPORTA[e.archetype];
      if (f) f(world, e, dt);
    }
    // l'onda del martello
    var w = world.onde;
    if (w) for (var k = w.length - 1; k >= 0; k--) {
      var o = w[k];
      o.r += dt * 360;
      var p = world.player;
      var d = U.dist(p.x, p.y, o.x, o.y);
      if (!o.preso && Math.abs(d - o.r) < 16 && !p.dead) {
        o.preso = true;
        if (!p.dashing && p.invuln <= 0) {
          if (P.hurtPlayer(p, 2, Math.atan2(p.y - o.y, p.x - o.x), world.events)) { world.hitFx = 1; world.shake = Math.min(26, world.shake + 10); }
        } else FX.text(world, p.x, p.y - 26, 'SALTATA', '#9affc8');
      }
      if (o.r > o.max) w.splice(k, 1);
    }
  }

  var COMPORTA = {
    capocantiere: function (world, e, dt) {
      var p = world.player;
      e.bt = (e.bt == null ? 4 : e.bt) - dt;
      if (e.hp < e.maxHp * 0.5 && !e.chiamato) {
        e.chiamato = true;
        testo(world, e, 'RINFORZI!', '#ffd23a');
        evocaVicino(world, 'robot', e.x, e.y, 2);
      }
      if (e.carica) {
        var c = e.carica;
        c.t += dt;
        if (c.t < 0.6) {          // abbassa la testa
          e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * 6);
          c.ang = e.aim;
        } else {                  // e parte
          var sp = 540 * dt;
          var bx = e.x, by = e.y;
          P.moveActor(e, Math.cos(c.ang) * sp, Math.sin(c.ang) * sp, world.level, 14);
          e.moving = true; e.walk += dt * 20;
          if (Math.random() < 0.5) FX.smoke(world, e.x, e.y, 1, '#6a6050', 6);
          if (U.dist(e.x, e.y, p.x, p.y) < 30 && !c.colpito) {
            c.colpito = true;
            if (P.hurtPlayer(p, 2, c.ang, world.events)) { world.hitFx = 1; world.shake += 12; }
          }
          var fermo = Math.hypot(e.x - bx, e.y - by) < sp * 0.3;
          if (fermo || c.t > 1.5) {
            e.custom = false; e.carica = null; e.bt = 5 + Math.random() * 2;
            if (fermo) {   // contro il muro: stordito e scoperto
              GK.combat.hitWall(world, e.x + Math.cos(c.ang) * 26, e.y + Math.sin(c.ang) * 26, 8, c.ang);
              e.stun = 1.6; e.stunMax = 1.6; e.state = 'stunned'; e.armor = 0;
              testo(world, e, 'STORDITO', '#9fd0ff');
              world.shake += 10; sfx(world, 'wallbreak', 1);
            }
          }
        }
        return;
      }
      if (e.bt <= 0 && (e.state === 'chase' || e.state === 'attack') && e.stun <= 0 && U.dist(e.x, e.y, p.x, p.y) > 90) {
        e.carica = { t: 0, ang: e.aim };
        e.custom = true; e.charge = 0;
        testo(world, e, 'CARICA!', '#ffd23a');
        sfx(world, 'alarm', 0.6);
      }
    },
    madre: function (world, e, dt) {
      e.bt = (e.bt == null ? 3 : e.bt) - dt;
      if (e.hp < e.maxHp * 0.4 && !e.furia) { e.furia = true; e.speed *= 1.35; testo(world, e, 'LA CANZONE', '#ffd23a'); }
      if (e.bt <= 0) {
        e.bt = e.furia ? 5 : 7;
        var vive = 0;
        for (var i = 0; i < world.enemies.length; i++) if (world.enemies[i].flower && !world.enemies[i].dead && !world.enemies[i].boss) vive++;
        if (vive < 8) {
          evocaVicino(world, 'margherita', e.x, e.y, e.furia ? 4 : 3);
          sfx(world, 'roar', 0.5);
          FX.ring(world, e.x, e.y, 10, 260, '#ffd23a', 0.5);
        }
      }
    },
    celebrante: function (world, e, dt) {
      var p = world.player;
      e.bt = (e.bt == null ? 4 : e.bt) - dt;
      if (e.hp < e.maxHp * 0.5 && !e.chiamato) { e.chiamato = true; testo(world, e, 'FRATELLI!'); evocaVicino(world, 'cultist', e.x, e.y, 3); }
      if (e.bt <= 0 && e.stun <= 0) {
        e.bt = 3.4 + Math.random() * 1.6;
        var pt = postoLibero(world, p.x, p.y, 140, 300, 14);
        if (pt) {
          FX.smoke(world, e.x, e.y, 14, '#2a1030', 14);
          FX.ring(world, e.x, e.y, 4, 60, '#b98cff', 0.4);
          e.x = pt.x; e.y = pt.y;
          FX.smoke(world, e.x, e.y, 14, '#2a1030', 14);
          sfx(world, 'teleport', 0.8);
          e.fireCd = 0.15;
        }
      }
    },
    edward: function (world, e, dt) {
      var p = world.player;
      e.bt = (e.bt == null ? 3 : e.bt) - dt;
      e.st = (e.st == null ? 9 : e.st) - dt;
      if (e.hp < e.maxHp * 0.66 && !e.fase2) {
        e.fase2 = true;
        testo(world, e, 'VENITE', '#ff2a1a');
        evocaVicino(world, 'robot', e.x, e.y, 3);
        if (world.hooks && world.hooks.dice) world.hooks.dice('edward', 'I miei robot non sono impazziti, Nove. Obbediscono. Come te.');
      }
      if (e.hp < e.maxHp * 0.33 && e.st <= 0) {
        // ferma il tempo: tu resti immobile, lui spara a corona
        e.st = 8;
        p.stun = Math.max(p.stun, 1.3);
        world.edwardStop = 1.3;
        FX.ring(world, e.x, e.y, 10, 600, '#ff2a1a', 0.8);
        sfx(world, 'timestop', 1);
        for (var k = 0; k < 18; k++) {
          var a = k / 18 * TAU;
          world.bullets.push(W.makeBullet(e.x + Math.cos(a) * 20, e.y + Math.sin(a) * 20, a, 520, 2, 'enemy', { kind: 'big', wall: 2, owner: 'enemy' }));
        }
        if (!e.dettoStop && world.hooks && world.hooks.dice) { e.dettoStop = true; world.hooks.dice('edward', 'Fermo. Ti sto guardando.'); }
      }
      if (e.bt <= 0 && e.stun <= 0) {
        e.bt = 2.6 + Math.random() * 1.4;
        var pt = postoLibero(world, p.x, p.y, 160, 320, 14);
        if (pt) {
          FX.ring(world, e.x, e.y, 4, 50, '#ffffff', 0.3);
          FX.smoke(world, e.x, e.y, 8, '#e8e4dc', 9);
          e.x = pt.x; e.y = pt.y;
          FX.ring(world, e.x, e.y, 4, 50, '#ff2a1a', 0.3);
          sfx(world, 'teleport', 0.7);
          e.fireCd = 0.1;
        }
      }
      world.edwardStop = Math.max(0, (world.edwardStop || 0) - dt);
    },
    gigante: function (world, e, dt) {
      var p = world.player;
      if (!e.sveglio) {
        if (U.dist(e.x, e.y, p.x, p.y) < 520) { e.sveglio = true; e.bt = 2.5; sfx(world, 'roar', 1); world.shake += 14; }
        return;
      }
      e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * 1.2);
      e.t += dt;
      e.invuln = (world.valvoleRotte || 0) < 4;
      var at = e.att;
      if (at) {
        at.t += dt;
        if (at.tipo === 'martello') {
          if (at.t > 1.15 && !at.fatto) {
            at.fatto = true;
            if (!world.onde) world.onde = [];
            world.onde.push({ x: at.x, y: at.y, r: 10, max: 520, preso: false });
            world.shake = Math.min(26, world.shake + 22);
            FX.flash(world, at.x, at.y, 260, '#ff8a3a', 1.2, 0.3);
            FX.debris(world, at.x, at.y, 0, 30, '#5a4a3a');
            FX.smoke(world, at.x, at.y, 14, '#4a4038', 18);
            if (world.decalCtx) FX.bakeScorch(world.decalCtx, at.x, at.y, 60);
            sfx(world, 'slam', 1);
            if (U.dist(p.x, p.y, at.x, at.y) < 60 && P.hurtPlayer(p, 3, 0, world.events)) world.hitFx = 1;
          }
          if (at.t > 1.8) e.att = null;
        } else if (at.tipo === 'occhio') {
          at.cd -= dt;
          if (at.cd <= 0 && at.n > 0) {
            at.n--; at.cd = 0.32;
            var ex = e.x + Math.cos(e.aim) * 36, ey = e.y + Math.sin(e.aim) * 36;
            var base = Math.atan2(p.y - ey, p.x - ex);
            for (var s = -3; s <= 3; s++) {
              world.bullets.push(W.makeBullet(ex, ey, base + s * 0.12, 600, 2, 'enemy', { kind: 'big', wall: 3, owner: 'enemy' }));
            }
            FX.flash(world, ex, ey, 160, '#ff2a1a', 1, 0.1);
            sfx(world, 'shotgun', 0.6);
          }
          if (at.n <= 0 && at.cd <= 0) e.att = null;
        }
        return;
      }
      e.bt -= dt;
      if (e.bt <= 0) {
        e.ciclo = (e.ciclo || 0) + 1;
        if (e.ciclo % 3 === 0) {
          e.att = { tipo: 'occhio', t: 0, n: 3, cd: 0.5 };
          FX.text(world, e.x, e.y - 70, 'L\'OCCHIO', '#ff2a1a');
        } else {
          e.att = { tipo: 'martello', t: 0, x: p.x, y: p.y };
          FX.text(world, e.x, e.y - 70, 'IL MARTELLO', '#ffd23a');
          sfx(world, 'roar', 0.5);
        }
        if (e.ciclo % 4 === 0 && world.hooks && world.hooks.rinforzi) world.hooks.rinforzi(2, 'robot');
        e.bt = e.invuln ? 2.6 : 1.9;
      }
    },
  };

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

  function drawGigante(g, e, t) {
    var att = e.att;
    var alza = att && att.tipo === 'martello' ? (att.t < 1.15 ? U.clamp01(att.t / 1.0) : Math.max(0, 1 - (att.t - 1.15) * 3)) : 0;
    var aperto = !e.invuln;
    g.save();
    g.translate(e.x, e.y);
    // ombra enorme
    g.save(); g.globalAlpha = 0.55; g.translate(10, 18); g.scale(1, 0.5);
    var sg = g.createRadialGradient(0, 0, 0, 0, 0, 110); sg.addColorStop(0, 'rgba(0,0,0,.8)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, 110, 0, TAU); g.fill(); g.restore();
    g.rotate(e.aim);
    var pulse = 0.5 + 0.5 * Math.sin(t * 4);
    // gambe e piedi
    g.fillStyle = '#3a3028';
    GK.props.roundRect(g, -40, -46, 26, 24, 6); g.fill();
    GK.props.roundRect(g, -40, 22, 26, 24, 6); g.fill();
    // il braccio col martello (si alza verso la camera: cresce e si scurisce)
    g.save();
    g.translate(0, 44);
    g.rotate(-0.3 - alza * 0.9);
    var lungo = 54 + alza * 26;
    g.fillStyle = '#4a3e32'; GK.props.roundRect(g, -8, -9, lungo, 18, 8); g.fill();
    g.fillStyle = '#2a2420'; GK.props.roundRect(g, lungo - 14, -22 - alza * 6, 30 + alza * 8, 44 + alza * 12, 5); g.fill();
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 2; g.stroke();
    g.restore();
    // l'altro braccio
    g.fillStyle = '#4a3e32'; GK.props.roundRect(g, -6, -58, 50, 16, 7); g.fill();
    g.fillStyle = '#5a4a3a'; g.beginPath(); g.arc(44, -50, 10, 0, TAU); g.fill();
    // il corpo: lamiera, rivetti, carne fra le piastre
    var bg = g.createLinearGradient(-50, -50, 50, 50);
    bg.addColorStop(0, '#6a5a48'); bg.addColorStop(1, '#2a221c');
    g.fillStyle = bg;
    g.beginPath(); g.ellipse(0, 0, 44, 52, 0, 0, TAU); g.fill();
    g.strokeStyle = '#1a1410'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#7a2a2a';
    for (var i = 0; i < 6; i++) { var a2 = i / 6 * TAU + 0.3; g.beginPath(); g.ellipse(Math.cos(a2) * 30, Math.sin(a2) * 36, 6, 3, a2, 0, TAU); g.fill(); }
    g.fillStyle = '#a89878';
    for (var r = 0; r < 14; r++) { var a3 = r / 14 * TAU; g.beginPath(); g.arc(Math.cos(a3) * 38, Math.sin(a3) * 45, 1.8, 0, TAU); g.fill(); }
    // la fornace nel petto: chiusa da una grata finche le valvole tengono
    var fg = g.createRadialGradient(-6, 0, 2, -6, 0, 26);
    fg.addColorStop(0, aperto ? '#fff2c0' : '#ffb060'); fg.addColorStop(0.5, aperto ? '#ff6a1a' : '#8a3a10'); fg.addColorStop(1, 'rgba(60,10,0,0)');
    g.fillStyle = fg; g.beginPath(); g.arc(-6, 0, 26, 0, TAU); g.fill();
    if (!aperto) {
      g.strokeStyle = '#1a1410'; g.lineWidth = 3;
      for (var gx = -22; gx <= 10; gx += 8) { g.beginPath(); g.moveTo(gx, -20); g.lineTo(gx, 20); g.stroke(); }
    }
    // la testa e l'occhio
    g.fillStyle = '#3a3028'; g.beginPath(); g.arc(30, 0, 16, 0, TAU); g.fill();
    g.strokeStyle = '#1a1410'; g.lineWidth = 2; g.stroke();
    var eyeCol = att && att.tipo === 'occhio' ? '#ffffff' : '#ff2a1a';
    var og = g.createRadialGradient(38, 0, 0, 38, 0, 16 + pulse * 6);
    og.addColorStop(0, eyeCol); og.addColorStop(0.3, '#ff2a1a'); og.addColorStop(1, 'rgba(255,40,20,0)');
    g.fillStyle = og; g.beginPath(); g.arc(38, 0, 16 + pulse * 6, 0, TAU); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(40, 0, 2.5, 5, 0, 0, TAU); g.fill();
    if (e.flash > 0) { g.globalAlpha = e.flash * 0.6; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 44, 52, 0, 0, TAU); g.fill(); }
    g.restore();
    // il bersaglio del martello
    if (att && att.tipo === 'martello' && att.t < 1.15) {
      g.save();
      g.strokeStyle = 'rgba(255,60,40,' + (0.4 + 0.5 * Math.sin(t * 20)) + ')';
      g.lineWidth = 3;
      g.beginPath(); g.arc(att.x, att.y, 60 * (1.15 - att.t) + 20, 0, TAU); g.stroke();
      g.restore();
    }
  }

  function drawOnde(g, world) {
    var w = world.onde;
    if (!w) return;
    g.save();
    for (var i = 0; i < w.length; i++) {
      var o = w[i];
      var k = 1 - o.r / o.max;
      g.strokeStyle = 'rgba(255,150,60,' + (0.8 * k) + ')';
      g.lineWidth = 10;
      g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,240,200,' + (0.6 * k) + ')';
      g.lineWidth = 3;
      g.stroke();
    }
    g.restore();
  }

  // generatori e valvole: arredi speciali
  function drawSpeciale(g, pr, t) {
    var x = pr.x, y = pr.y;
    if (pr.shake > 0) { x += (Math.random() - 0.5) * pr.shake * 4; y += (Math.random() - 0.5) * pr.shake * 4; }
    var dmg = 1 - U.clamp01(pr.hp / pr.maxHp);
    if (pr.type === 'generatore') {
      GK.props.shadow(g, x + 6, y + 10, pr.w + 10, pr.h * 0.6, 0.6);
      if (pr.dead) {
        g.fillStyle = '#1a1a16'; GK.props.roundRect(g, x - pr.w / 2, y - pr.h / 2, pr.w, pr.h, 6); g.fill();
        g.fillStyle = 'rgba(255,120,40,' + (0.3 + 0.3 * Math.sin(t * 9)) + ')'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
        return;
      }
      g.fillStyle = '#3a4a3a'; GK.props.roundRect(g, x - pr.w / 2, y - pr.h / 2, pr.w, pr.h, 6); g.fill();
      g.strokeStyle = '#9affc8'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#20281f'; g.beginPath(); g.arc(x, y, pr.w * 0.32, 0, TAU); g.fill();
      g.save(); g.translate(x, y); g.rotate(t * (6 - dmg * 4));
      g.strokeStyle = '#7aff4a'; g.lineWidth = 3;
      for (var k = 0; k < 3; k++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(pr.w * 0.28, 0); g.stroke(); }
      g.restore();
      g.fillStyle = Math.sin(t * 8) > 0 ? '#c8ff9a' : '#3a8a2a';
      g.fillRect(x - pr.w / 2 + 5, y - pr.h / 2 + 5, 6, 6);
      if (dmg > 0.3 && Math.random() < dmg * 0.3) g.fillStyle = '#fff', g.fillRect(x + (Math.random() - 0.5) * pr.w, y + (Math.random() - 0.5) * pr.h, 2, 2);
    } else if (pr.type === 'valvola') {
      if (pr.dead) {
        g.fillStyle = '#1a1410'; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,90,30,.5)'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill();
        return;
      }
      GK.props.shadow(g, x + 4, y + 8, 34, 18, 0.5);
      g.fillStyle = '#5a4a3a'; g.beginPath(); g.arc(x, y, 15, 0, TAU); g.fill();
      g.strokeStyle = '#ff6a1a'; g.lineWidth = 2; g.stroke();
      g.save(); g.translate(x, y); g.rotate(t * 0.8);
      g.strokeStyle = '#c4211c'; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke();
      g.restore();
      // il tubo verso il gigante
      if (pr.verso) {
        g.strokeStyle = 'rgba(90,74,58,.9)'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (pr.verso.x - x) * 0.55, y + (pr.verso.y - y) * 0.55); g.stroke();
      }
    }
  }

  // il fanciullo che compare e sparisce
  function drawFanciullo(g, f, t) {
    if (!f.visibile) return;
    var a = f.alpha == null ? 1 : f.alpha;
    g.save();
    g.globalAlpha = a * (Math.random() < 0.08 ? 0.3 : 1);
    g.translate(f.x + (Math.random() < 0.1 ? (Math.random() - 0.5) * 8 : 0), f.y);
    GK.props.shadow(g, 2, 6, 18, 8, 0.4);
    // seduto per terra a gambe incrociate, visto da sopra
    for (var y = -6; y <= 6; y += 3) { g.fillStyle = (y / 3) % 2 ? '#5a5a5a' : '#2a2a2a'; g.fillRect(-7, y, 14, 3); }
    g.fillStyle = '#8a8a86'; g.beginPath(); g.arc(0, -9, 6, 0, TAU); g.fill();
    g.fillStyle = '#000'; g.fillRect(-3, -10, 2, 2); g.fillRect(1, -10, 2, 2);
    g.fillStyle = '#c8c4bc'; g.beginPath(); g.ellipse(9, 3, 4, 3, 0, 0, TAU); g.fill(); g.fillRect(8, -6, 1.5, 6); g.fillRect(10.5, -5, 1.5, 5);
    g.restore();
  }

  A.STYLES.camera.draw = function (g, a, t) { drawCamera(g, a, t); };
  A.STYLES.gigante.draw = function (g, a, t) { drawGigante(g, a, t); };

  GK.boss = {
    update: update, drawOnde: drawOnde, drawSpeciale: drawSpeciale, drawFanciullo: drawFanciullo,
    evoca: evoca, evocaVicino: evocaVicino, postoLibero: postoLibero,
  };
}(window.GK));
