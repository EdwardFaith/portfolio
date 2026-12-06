// ============================================================
// enemy.js — cinque archetipi piu il bersaglio.
// Vista a cono con controllo della linea di tiro, udito, un
// telegrafo prima di sparare, uso grezzo delle coperture e
// memoria dell'ultima posizione vista.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util;
  var TAU = U.TAU;
  var ENEMY_RAD = 10;
  var moveActor = GK.player.moveActor;
  var makeAnim = GK.player.makeAnim;
  var stepAnim = GK.player.stepAnim;

  var ARCHETYPES = {
    marine: {
      style: 'marine', hp: 2, speed: 132, weapon: 'baton',
      vision: 300, fov: 1.55, hearing: 420, telegraph: 0.26,
      melee: true, name: 'Marinaio', aggression: 0.75,
    },
    cultist: {
      style: 'cultist', hp: 2, speed: 182, weapon: 'knife',
      vision: 264, fov: 1.95, hearing: 340, telegraph: 0.2,
      melee: true, lunge: 170, name: 'Seguace', aggression: 0.98,
    },
    priest: {
      style: 'priest', hp: 2, speed: 108, weapon: 'silenced',
      vision: 390, fov: 1.35, hearing: 500, telegraph: 0.5,
      melee: false, name: 'Sacerdote', aggression: 0.55, keepAway: 190,
    },
    inquisitor: {
      style: 'inquisitor', hp: 4, speed: 120, weapon: 'mace',
      vision: 336, fov: 1.5, hearing: 460, telegraph: 0.4,
      melee: true, armor: 1, name: 'Inquisitore', aggression: 0.82,
    },
    boss: {
      style: 'boss', hp: 16, speed: 128, weapon: 'revolver',
      vision: 520, fov: 1.75, hearing: 800, telegraph: 0.4,
      melee: false, name: 'BERSAGLIO', aggression: 0.92, keepAway: 160, boss: true,
    },
    // ---- LA FORNACE: la gente della Edward Industries
    guardia: {
      style: 'guardia', hp: 2, speed: 126, weapon: 'pistol',
      vision: 320, fov: 1.4, hearing: 430, telegraph: 0.42,
      melee: false, name: 'Guardia', aggression: 0.62, keepAway: 170,
    },
    robot: {
      style: 'robot', hp: 3, speed: 96, weapon: 'smg',
      vision: 300, fov: 1.2, hearing: 320, telegraph: 0.55, armor: 1,
      melee: false, name: 'Robot impazzito', aggression: 0.7, keepAway: 150, mech: true,
    },
    margherita: {
      style: 'margherita', hp: 1, speed: 168, weapon: 'fist',
      vision: 250, fov: 2.6, hearing: 520, telegraph: 0.22,
      melee: true, lunge: 150, name: 'Margherita', aggression: 1, flower: true,
    },
    camera: {
      style: 'camera', hp: 1, speed: 0, weapon: 'fist',
      vision: 330, fov: 0.85, hearing: 0, telegraph: 1,
      melee: false, name: 'Telecamera', camera: true, mech: true,
    },
    capocantiere: {
      style: 'capocantiere', hp: 18, speed: 112, weapon: 'shotgun',
      vision: 560, fov: 2.2, hearing: 900, telegraph: 0.5, armor: 2,
      melee: false, name: 'IL CAPPELLANO DI FERRO', aggression: 0.95, keepAway: 120, boss: true, mech: true,
    },
    madre: {
      style: 'madre', hp: 22, speed: 150, weapon: 'mace',
      vision: 640, fov: 3.4, hearing: 900, telegraph: 0.38,
      melee: true, lunge: 230, name: 'LA MADRE DEL CORO', aggression: 1, boss: true, flower: true,
    },
    celebrante: {
      style: 'boss', hp: 22, speed: 124, weapon: 'revolver',
      vision: 620, fov: 2.4, hearing: 900, telegraph: 0.4,
      melee: false, name: 'IL CELEBRANTE DELLA FLOTTA', aggression: 0.92, keepAway: 190, boss: true,
    },
    gigante: {
      style: 'gigante', hp: 40, speed: 0, weapon: 'fist',
      vision: 900, fov: 6.3, hearing: 900, telegraph: 1,
      melee: false, name: 'IL SERAFINO', boss: true, custom: true, rad: 44, immobile: true, mech: true,
    },
    edward: {
      style: 'edward', hp: 34, speed: 158, weapon: 'revolver',
      vision: 900, fov: 6.3, hearing: 900, telegraph: 0.34,
      melee: false, name: "L'ARCANGELO DELL'OCCHIO", aggression: 1, keepAway: 175, boss: true,
    },
  };

  var UID = 1;

  function createEnemy(spawn, level) {
    var ap = ARCHETYPES[spawn.archetype] || ARCHETYPES.marine;
    var rng = U.mulberry32(U.hashSeed(spawn.x + ':' + spawn.y + ':' + spawn.archetype));
    var jitter = 0.92 + rng() * 0.16;
    var hpBonus = ap.boss ? 0 : (level.enemyHpBonus || 0);
    var bossMul = ap.boss ? Math.max(1, level.bossHpMul || 1) : 1;
    var hp = Math.max(1, (ap.hp + hpBonus) * bossMul);

    var o = {
      id: 'e' + (UID++), kind: 'enemy',
      archetype: spawn.archetype || 'marine',
      boss: !!ap.boss || !!spawn.boss,
      bossName: spawn.bossName || ap.name,
      style: ap.style, name: ap.name,
      x: spawn.x, y: spawn.y, vx: 0, vy: 0,
      aim: spawn.angle == null ? rng() * TAU : spawn.angle,
      walk: rng() * TAU, moving: false,
      speed: ap.speed * jitter * (level.enemySpeedMul || 1),
      maxHp: hp, hp: hp,
      armor: ap.armor || 0,
      weapon: GK.weapons.makeWeapon(ap.weapon),
      vision: ap.vision * (level.enemyVisionMul || 1),
      fov: ap.fov, hearing: ap.hearing, telegraph: ap.telegraph,
      aggression: ap.aggression || 0.7, keepAway: ap.keepAway || 0,
      lunge: ap.lunge || 0, melee: !!ap.melee,
      room: spawn.room,
      home: { x: spawn.x, y: spawn.y },
      patrol: (spawn.patrol || []).map(function (p) { return { x: p.x, y: p.y }; }),
      patrolIdx: 0, idleT: 0.3 + rng() * 1.4,
      state: spawn.sleep ? 'sleep' : 'patrol', stateT: 0,
      seeT: 0, lastSeen: null, lastSeenAge: 99,
      fireCd: 0.4 + rng() * 0.8, burst: 0, charge: 0,
      strafeDir: rng() < 0.5 ? -1 : 1, strafeT: 0,
      stuckT: 0, detourT: 0, detourA: 0,
      lastX: spawn.x, lastY: spawn.y,
      stun: 0, stunMax: 0, dying: 0, dyingMax: 0,
      silhouette: false, danceT: 0, danceThenDie: false,
      dead: false, deadT: 0, hurtT: 0, flash: 0, gore: 0,
      anim: null, t: rng() * 10, callT: 0, bossPhase: 0,
      alerted: false,
      // la fornace
      camera: !!ap.camera, mech: !!ap.mech, flower: !!ap.flower,
      custom: !!ap.custom, immobile: !!ap.immobile, rad: ap.rad || 0,
      homeAim: spawn.angle == null ? 0 : spawn.angle,
      drop: spawn.drop || null, tag: spawn.tag || null,
      scale: spawn.scale || 1,
      ai: ap.ai || null, vola: !!ap.vola, celeste: !!ap.celeste, noExec: !!ap.noExec,
      fronte: ap.fronte || 0,
    };
    if (spawn.extra) for (var xk in spawn.extra) o[xk] = spawn.extra[xk];
    return o;
  }

  function wake(e) {
    if (e.state === 'sleep') { e.state = 'suspicious'; e.stateT = 0; }
  }

  // ------------------------------------------------- percezione
  function sees(e, p, level) {
    if (p.dead || e.state === 'sleep' || p.hidden || p.occhioT > 0) return false;
    // col cyber sei dentro un loro compagno: finche' non ti tradisci non ti vedono
    if (p.cyber && !p.cyber.smascherato) return false;
    return vede(e, p.x, p.y, p.visibleMul || 1, level);
  }
  // il cono puro: serve anche per i cadaveri e per chi assiste a un colpo
  function vede(e, x, y, mul, level) {
    if (e.state === 'sleep' || e.dead || e.dying > 0) return false;
    var p = { x: x, y: y };
    var dx = p.x - e.x, dy = p.y - e.y;
    var d = Math.hypot(dx, dy);
    var range = e.vision * (mul || 1);
    if (d > range) return false;
    var a = Math.atan2(dy, dx);
    var half = e.fov / 2 + (e.state === 'chase' ? 0.3 : 0);
    if (Math.abs(U.angleDiff(e.aim, a)) > half) return false;
    return GK.lighting.hasLOS(level, e.x, e.y, p.x, p.y);
  }

  function alertTo(e, x, y, hard) {
    if (e.dead || e.dying > 0 || e.silhouette) return;
    if (e.state === 'chase' || e.state === 'attack') {
      e.lastSeen = { x: x, y: y };
      e.lastSeenAge = 0;
      return;
    }
    e.state = hard ? 'chase' : 'suspicious';
    e.stateT = 0;
    e.lastSeen = { x: x, y: y };
    e.lastSeenAge = 0;
    e.alerted = true;
  }

  // ------------------------------------------------- percorsi
  // Un campo di distanze (BFS a 8 direzioni) verso la casella-meta:
  // chi insegue scende il campo e gira attorno ai muri invece di
  // sbatterci contro. I campi si tengono in cache per qualche istante
  // e si rifanno quando un muro cade.
  function passabile(level) {
    var W = level.W, H = level.H, T = level.TILE;
    var m = new Uint8Array(W * H);
    for (var i = 0; i < W * H; i++) m[i] = level.tiles[i] === 1 ? 0 : 1;
    for (var g = 0; g < level.glass.length; g++) {
      var gm = level.glass[g];
      if (gm.broken) continue;
      var n = Math.max(1, Math.ceil(Math.hypot(gm.bx - gm.ax, gm.by - gm.ay) / 8));
      for (var k = 0; k <= n; k++) {
        var x = gm.ax + (gm.bx - gm.ax) * k / n, y = gm.ay + (gm.by - gm.ay) * k / n;
        var tx = Math.floor(x / T), ty = Math.floor(y / T);
        if (tx >= 0 && ty >= 0 && tx < W && ty < H) m[ty * W + tx] = 0;
      }
    }
    return m;
  }
  function firma(level) {
    var f = level.wallBroken || 0;
    for (var g = 0; g < level.glass.length; g++) if (level.glass[g].broken) f += 1000;
    for (var c = 0; c < level.gates.length; c++) if (level.gates[c].aperto) f += 100000;
    return f;
  }
  var N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function campo(level, gi) {
    if (!level.tiles || !level.W) return null;
    var fm = firma(level);
    if (!level._vie || level._vie.f !== fm) level._vie = { f: fm, pass: passabile(level), campi: {}, n: 0 };
    var V = level._vie;
    if (V.campi[gi]) return V.campi[gi];
    if (V.n > 40) { V.campi = {}; V.n = 0; }
    var W = level.W, H = level.H, pass = V.pass;
    var d = new Int16Array(W * H).fill(-1);
    if (!pass[gi]) { V.campi[gi] = d; return d; }
    var q = new Int32Array(W * H), qa = 0, qb = 0;
    d[gi] = 0; q[qb++] = gi;
    while (qa < qb) {
      var c = q[qa++], cx = c % W, cy = (c / W) | 0;
      for (var k = 0; k < 8; k++) {
        var nx = cx + N8[k][0], ny = cy + N8[k][1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        var ni = ny * W + nx;
        if (!pass[ni] || d[ni] >= 0) continue;
        // niente tagli d'angolo
        if (k >= 4 && (!pass[cy * W + nx] || !pass[ny * W + cx])) continue;
        d[ni] = d[c] + 1;
        q[qb++] = ni;
      }
    }
    V.campi[gi] = d; V.n++;
    return d;
  }
  function libero(level, ax, ay, bx, by) {
    var dd = Math.hypot(bx - ax, by - ay);
    var n = Math.ceil(dd / 10);
    for (var i = 1; i <= n; i++) {
      var x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n;
      if (level.blockedAt(x, y, ENEMY_RAD - 3)) return false;
    }
    return true;
  }
  // il prossimo punto verso cui camminare per arrivare a goal
  function via(e, goal, level, dt) {
    if (!level.tiles || e.vola) return goal;
    e.viaT = (e.viaT || 0) - dt;
    var gk = Math.floor(goal.x / 32) + ':' + Math.floor(goal.y / 32);
    if (e.viaT > 0 && e.viaP && e.viaK === gk && U.dist(e.x, e.y, e.viaP.x, e.viaP.y) > 8) return e.viaP;
    e.viaT = 0.22 + Math.random() * 0.08;
    e.viaK = gk;
    var T = level.TILE, W = level.W;
    if (U.dist(e.x, e.y, goal.x, goal.y) < 48 || libero(level, e.x, e.y, goal.x, goal.y)) { e.viaP = goal; return goal; }
    var gx = Math.floor(goal.x / T), gy = Math.floor(goal.y / T);
    var sx = Math.floor(e.x / T), sy = Math.floor(e.y / T);
    var C = campo(level, gy * W + gx);
    if (!C || C[sy * W + sx] < 0) { e.viaP = goal; return goal; }
    var cur = sy * W + sx, best = null;
    for (var k = 0; k < 6; k++) {
      var cx = cur % W, cy = (cur / W) | 0, nb = -1, nd = C[cur];
      for (var j = 0; j < 8; j++) {
        var ni = (cy + N8[j][1]) * W + cx + N8[j][0];
        if (ni >= 0 && ni < C.length && C[ni] >= 0 && C[ni] < nd) { nd = C[ni]; nb = ni; }
      }
      if (nb < 0) break;
      cur = nb;
      var px = (cur % W) * T + T / 2, py = ((cur / W) | 0) * T + T / 2;
      if (k === 0 || libero(level, e.x, e.y, px, py)) best = { x: px, y: py };
      else break;
      if (C[cur] === 0) break;
    }
    e.viaP = best || goal;
    return e.viaP;
  }

  // ------------------------------------------------------ danni
  function hurtEnemy(e, dmg, angle, opt) {
    var o = opt || {};
    if (e.dead) return { killed: false };
    if (e.invuln) { e.flash = 0.5; return { killed: false, blocked: true }; }
    if (e.boss && o.stun) o.stun = Math.min(o.stun, 0.35);
    if (e.armor > 0 && !o.pierce) {
      e.armor -= 1;
      e.flash = 1;
      e.hurtT = 0.2;
      return { killed: false, blocked: true };
    }
    e.hp -= dmg;
    e.flash = 1;
    e.hurtT = 0.28;
    e.killHow = o.how || 'melee';
    e.gore = Math.min(1, (e.gore || 0) + 0.3);
    e.anim = makeAnim('hurt', 0.3);
    alertTo(e, o.fromX == null ? e.x : o.fromX, o.fromY == null ? e.y : o.fromY, true);
    if (e.hp <= 0) {
      e.hp = 0;
      e.dying = 0.14;
      e.dyingMax = 0.14;
      e.deathAngle = angle || 0;
      return { killed: true };
    }
    if (o.stun) {
      e.stun = Math.max(e.stun, o.stun);
      e.stunMax = Math.max(e.stunMax, o.stun);
      e.state = 'stunned';
    }
    return { killed: false };
  }

  function stunEnemy(e, secs) {
    if (e.dead || e.dying > 0) return;
    if (e.camera || e.custom) return;
    if (e.boss) secs = Math.min(secs * 0.3, 0.8);
    e.stun = Math.max(e.stun, secs);
    e.stunMax = Math.max(e.stunMax, secs);
    e.state = 'stunned';
    e.charge = 0;
  }

  function danceEnemy(e, secs) {
    if (e.dead || e.dying > 0) return;
    e.silhouette = true;
    e.danceT = secs;
    e.danceThenDie = true;
    e.killHow = 'dance';
    e.state = 'dancing';
    e.charge = 0;
    e.stun = 0;
  }

  // =========================================================
  function updateEnemy(e, dt, ctx) {
    var p = ctx.player;
    var level = ctx.level;
    e.t += dt;
    e.flash = Math.max(0, e.flash - dt * 3.2);
    e.hurtT = Math.max(0, e.hurtT - dt);

    if (e.dead) { e.deadT += dt; return; }

    if (e.dying > 0) {
      e.dying -= dt;
      if (e.dying <= 0) {
        e.dead = true;
        e.deadT = 0;
        ctx.onDeath(e, e.deathAngle || 0);
      }
      return;
    }

    if (e.silhouette) {
      e.danceT -= dt;
      e.walk += dt * 11;
      e.aim += dt * 2.4;
      if (e.danceT <= 0) {
        if (e.danceThenDie) {
          e.hp = 0;
          e.dying = 0.1;
          e.dyingMax = 0.1;
          e.deathAngle = e.aim;
          e.silhouette = false;
        } else {
          e.silhouette = false;
          e.state = 'suspicious';
        }
      }
      return;
    }

    if (e.custom || e.ai) return;
    if (e.state === 'sleep') { e.moving = false; e.walk += dt * 0.6; return; }
    if (e.camera) { updateCamera(e, dt, ctx); return; }
    if (e.anim) { stepAnim(e.anim, dt); if (e.anim.done) e.anim = null; }
    e.lastSeenAge += dt;
    e.stateT += dt;
    e.fireCd = Math.max(0, e.fireCd - dt);
    e.callT = Math.max(0, e.callT - dt);

    if (e.stun > 0) {
      e.stun -= dt;
      e.moving = false;
      if (e.stun <= 0) {
        e.state = sees(e, p, level) ? 'chase' : 'suspicious';
        e.stateT = 0;
      }
      return;
    }

    var seen = sees(e, p, level);
    if (seen) {
      // ti nota a poco a poco: lontano e fermo ci mette di piu
      var dvis = U.dist(e.x, e.y, p.x, p.y), rvis = e.vision * (p.visibleMul || 1);
      var need = 0;
      if (e.state === 'patrol') need = 0.3 + 0.95 * (dvis / rvis);
      else if (e.state === 'suspicious') need = 0.14 + 0.4 * (dvis / rvis);
      if (need && !p.moving) need *= 1.4;
      if (need && e.inquieto) need *= 0.6;
      if (dvis < 64) need = Math.min(need, 0.1);
      e.seeT += dt;
      e.sospetto = need ? Math.min(1, e.seeT / need) : 1;
      e.lastSeen = { x: p.x, y: p.y };
      e.lastSeenAge = 0;
      if (e.seeT >= need) {
        if (e.state === 'patrol' || e.state === 'suspicious') {
          e.state = 'chase';
          e.stateT = 0;
          e.cerca = null;
          if (!e.alerted) {
            e.alerted = true;
            ctx.onSpot(e);
          }
        }
      } else if (e.state === 'patrol' && e.seeT > need * 0.35) {
        // qualcosa si e' mosso: si gira e guarda
        e.state = 'suspicious'; e.stateT = 0; e.cerca = null;
      }
    } else {
      e.seeT = Math.max(0, e.seeT - dt * 0.6);
      if (e.state === 'chase' || e.state === 'attack') e.sospetto = 1;
      else e.sospetto = Math.max(0, (e.sospetto || 0) - dt * 0.5);
      // da vicino ti sente anche dietro l'angolo: non lo semini girando un muro
      if ((e.state === 'chase' || e.state === 'attack') && !(p.cyber && !p.cyber.smascherato) && !p.dead &&
          U.dist(e.x, e.y, p.x, p.y) < 150 && e.lastSeenAge < 2.5) {
        e.lastSeen = { x: p.x, y: p.y };
      }
    }

    // chiama i compagni quando ti vede
    if ((e.state === 'chase' || e.state === 'attack') && e.callT <= 0) {
      e.callT = 1.6;
      ctx.shout(e, e.lastSeen || { x: p.x, y: p.y });
    }

    var goal = null;
    var speed = e.speed;
    var wantFace = null;

    if (e.state === 'patrol') {
      speed *= 0.52;
      if (e.patrol.length) {
        var tgt = e.patrol[e.patrolIdx % e.patrol.length];
        if (U.dist(e.x, e.y, tgt.x, tgt.y) < 22) {
          e.idleT -= dt;
          if (e.idleT <= 0) {
            e.patrolIdx++;
            e.idleT = 0.6 + Math.random() * 1.8;
          }
          wantFace = e.aim + dt * 0.8;
        } else {
          goal = tgt;
        }
      } else {
        e.idleT -= dt;
        if (e.idleT <= 0) {
          e.idleT = 1.4 + Math.random() * 2.4;
          e.aimGoal = Math.random() * TAU;
        }
        if (e.aimGoal != null) wantFace = U.turnToward(e.aim, e.aimGoal, dt * 1.6);
      }
    } else if (e.state === 'suspicious') {
      speed *= 0.8;
      if (seen) {
        // ti sta mettendo a fuoco: si ferma e guarda
        wantFace = Math.atan2(p.y - e.y, p.x - e.x);
        speed *= 0.4;
        goal = e.lastSeen;
      } else if (e.cerca && e.cerca.length) {
        // perlustra attorno all'ultimo punto
        var cp = e.cerca[0];
        if (U.dist(e.x, e.y, cp.x, cp.y) > 24 && e.stateT < 5) goal = cp;
        else {
          wantFace = e.aim + dt * 2.6;
          e.cercaT = (e.cercaT || 0) + dt;
          if (e.cercaT > 1.1 || e.stateT >= 5) { e.cerca.shift(); e.cercaT = 0; e.stateT = 0; }
        }
        if (!e.cerca.length) { e.state = 'patrol'; e.stateT = 0; e.lastSeen = null; e.alerted = false; e.cerca = null; }
      } else if (e.lastSeen) {
        if (U.dist(e.x, e.y, e.lastSeen.x, e.lastSeen.y) > 26 && e.stateT < 9) goal = e.lastSeen;
        else {
          wantFace = e.aim + dt * 2.4;
          if (e.stateT > 1.4 || e.stateT >= 9) {
            // non c'e' piu': gira un po' li' intorno
            e.cerca = [];
            for (var ci = 0; ci < 12 && e.cerca.length < 3; ci++) {
              var ca = Math.random() * TAU, cr = 70 + Math.random() * 120;
              var cx = e.lastSeen.x + Math.cos(ca) * cr, cy = e.lastSeen.y + Math.sin(ca) * cr;
              if (level.freeSpot && level.freeSpot(cx, cy, ENEMY_RAD) && GK.lighting.hasLOS(level, e.lastSeen.x, e.lastSeen.y, cx, cy)) e.cerca.push({ x: cx, y: cy });
            }
            e.cercaT = 0; e.stateT = 0;
            if (!e.cerca.length) { e.cerca = null; e.state = 'patrol'; e.lastSeen = null; e.alerted = false; }
          }
        }
      } else if (e.stateT > 3) { e.state = 'patrol'; e.stateT = 0; }
    } else if (e.state === 'chase' || e.state === 'attack') {
      var d = U.dist(e.x, e.y, p.x, p.y);
      // insegue dove ti ha visto l'ultima volta, non dove sei davvero
      var tp = seen || !e.lastSeen ? p : e.lastSeen;
      wantFace = Math.atan2(tp.y - e.y, tp.x - e.x);

      if (!seen && e.lastSeenAge > 3.2) {
        e.state = 'suspicious';
        e.stateT = 0;
        e.cerca = null;
      } else {
        var spec = GK.weapons.wspec(e.weapon.id);
        if (e.melee) {
          // addosso, e il seguace scatta
          goal = { x: tp.x, y: tp.y };
          if (d < spec.range + 6 && seen) {
            if (e.charge <= 0 && e.fireCd <= 0) e.charge = 0.0001;
          }
          if (e.lunge && d < e.lunge && d > spec.range && seen && e.fireCd <= 0 && Math.random() < dt * 1.6) {
            e.lungeT = 0.22;
            e.fireCd = 1.3;
          }
          if (e.lungeT > 0) {
            e.lungeT -= dt;
            speed = e.speed * 3.1;
          }
        } else {
          // tiratori: distanza di sicurezza e strafe
          if (d < e.keepAway * 0.7) {
            goal = { x: e.x - (p.x - e.x), y: e.y - (p.y - e.y) };
            speed *= 0.9;
          } else if (d > e.keepAway * 1.5 || !seen) {
            goal = { x: tp.x, y: tp.y };
          } else {
            e.strafeT -= dt;
            if (e.strafeT <= 0) { e.strafeT = 0.9 + Math.random() * 1.2; e.strafeDir *= -1; }
            var pa = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / 2 * e.strafeDir;
            goal = { x: e.x + Math.cos(pa) * 60, y: e.y + Math.sin(pa) * 60 };
            speed *= 0.72;
          }
          if (seen && e.fireCd <= 0 && e.charge <= 0 && d < e.vision) {
            e.charge = 0.0001;
          }
        }
      }
    }

    // ------------- telegrafo e colpo -------------
    if (e.charge > 0) {
      e.charge += dt;
      speed *= 0.3;
      if (e.charge >= e.telegraph) {
        e.charge = 0;
        var spec2 = GK.weapons.wspec(e.weapon.id);
        if (e.melee) {
          ctx.enemyMelee(e);
          e.fireCd = spec2.rate + 0.4 + Math.random() * 0.3;
        } else {
          var shots = e.boss ? (e.hp < e.maxHp * 0.4 ? 3 : 2) : 1;
          ctx.enemyFire(e, shots);
          e.fireCd = spec2.rate + (e.boss ? 0.5 : 0.9) + Math.random() * 0.5;
        }
      }
    }

    // ------------- spostamento -------------
    if (goal) {
      var wp = via(e, goal, level, dt);
      var ga = Math.atan2(wp.y - e.y, wp.x - e.x);
      if (e.detourT > 0) {
        e.detourT -= dt;
        ga += e.detourA;
      }
      var ux = Math.cos(ga), uy = Math.sin(ga);
      // non si pestano i piedi: si scostano da chi hanno accanto
      var altri = ctx.enemies || [];
      var rx = 0, ry = 0;
      for (var oi = 0; oi < altri.length; oi++) {
        var o = altri[oi];
        if (o === e || o.dead || o.dying > 0 || o.camera || o.vola) continue;
        var ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        var lim = (e.rad || ENEMY_RAD) + (o.rad || ENEMY_RAD) + 12;
        if (od > lim || od < 0.01) continue;
        var wgt = (lim - od) / lim;
        rx += ox / od * wgt; ry += oy / od * wgt;
      }
      // e non ti entrano dentro
      if (!p.dead) {
        var qx = e.x - p.x, qy = e.y - p.y, qd = Math.hypot(qx, qy), ql = ENEMY_RAD + 11 + 6;
        if (qd < ql && qd > 0.01) { rx += qx / qd * (ql - qd) / ql * 1.5; ry += qy / qd * (ql - qd) / ql * 1.5; }
      }
      ux += rx * 1.1; uy += ry * 1.1;
      var ul = Math.hypot(ux, uy) || 1;
      var mvx = ux / ul * speed * dt;
      var mvy = uy / ul * speed * dt;
      var bx = e.x, by = e.y;
      moveActor(e, mvx, mvy, level, ENEMY_RAD);
      // separazione: non si sovrappongono
      e.vx = (e.x - bx) / Math.max(dt, 0.001);
      e.vy = (e.y - by) / Math.max(dt, 0.001);
      var moved = Math.hypot(e.x - bx, e.y - by);
      e.moving = moved > speed * dt * 0.25;
      if (!e.moving) {
        e.stuckT += dt;
        if (e.stuckT > 0.35 && e.detourT <= 0) {
          e.detourT = 0.7;
          e.detourA = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.7);
          e.stuckT = 0;
        }
      } else e.stuckT = 0;
      e.walk += dt * 12 * (speed / Math.max(1, e.speed));
    } else {
      e.moving = false;
      e.walk += dt * 1.6;
    }

    // mira
    if (wantFace != null) {
      var rate = (e.state === 'chase' || e.state === 'attack') ? 7.5 : 2.4;
      e.aim = U.turnToward(e.aim, wantFace, dt * rate);
    } else if (goal) {
      e.aim = U.turnToward(e.aim, Math.atan2(goal.y - e.y, goal.x - e.x), dt * 4.5);
    }

    e.gore = Math.max(0, e.gore - dt * 0.03);
  }

  // la telecamera: gira avanti e indietro, e se ti vede chiama tutti
  function updateCamera(e, dt, ctx) {
    var p = ctx.player;
    e.aim = e.homeAim + Math.sin(e.t * 0.55) * 0.95;
    e.callT = Math.max(0, e.callT - dt);
    if (sees(e, p, ctx.level)) {
      e.state = 'chase';
      e.seeT += dt;
      if (e.seeT > 0.25 && e.callT <= 0) {
        e.callT = 1.4;
        ctx.onSpot(e);
        ctx.shout(e, { x: p.x, y: p.y }, 900);
      }
    } else { e.seeT = 0; if (e.state === 'chase') e.state = 'patrol'; }
  }

  GK.enemy = {
    ARCHETYPES: ARCHETYPES, ENEMY_RAD: ENEMY_RAD,
    createEnemy: createEnemy, updateEnemy: updateEnemy,
    hurtEnemy: hurtEnemy, stunEnemy: stunEnemy, danceEnemy: danceEnemy,
    alertTo: alertTo, sees: sees, vede: vede, wake: wake, via: via,
  };
}(window.GK));
