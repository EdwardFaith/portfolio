// ============================================================
// celesti.js — i nemici che smettono di somigliare a persone.
// Fronte per fronte la forma si allontana dall'uomo, ma resta
// leggibile: la sagoma dice cosa fa prima ancora che si muova.
//   FLAGELLANTE  carica (il culto)       CROCIATO  sparatore (flotta)
//   DRONE        sparatore volante       TURIBOLO  benedice: corazza gli altri
//   CHERUBINO    carica volante          OFANIM    ruota di occhi: spirali di luce
//   SALMO        evoca i lumi, sparisce  LUME      piccolo, ti cerca, scoppia
//   OCCHIETTO    raggio telegrafato      ECO       te stesso, si divide
//   FORMA        luce con una forma: pulsa onde, si spezza in tre
// Tutti gli attacchi sono telegrafati: bagliore, linea, suono.
// Qui stanno anche i pericoli condivisi coi boss: onde e raggi.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, FX = GK.fx, E = GK.enemy, P = GK.player, W = GK.weapons, A = GK.actors;
  var TAU = U.TAU;
  function C() { return GK.combat; }
  function sfx(w, n, v) { if (w.audio) w.audio.play(n, { vol: v == null ? 1 : v }); }

  // ----------------------------------------------------- archetipi
  var ARC = {
    // ---- persone (il culto, la flotta): motore classico, disegno nuovo
    flagellante: { style: 'flagellante', hp: 3, speed: 118, weapon: 'fist', vision: 280, fov: 1.7, hearing: 420, telegraph: 0.3,
      melee: true, name: 'Flagellante', ai: 'carica', fronte: 2 },
    fuggiasco: { style: 'fuggiasco', hp: 2, speed: 150, weapon: 'fist', vision: 300, fov: 1.6, hearing: 520, telegraph: 1,
      name: 'Il bersaglio', ai: 'fuga', fronte: 1 },
    crociato: { style: 'crociato', hp: 3, speed: 112, weapon: 'smg', vision: 340, fov: 1.4, hearing: 460, telegraph: 0.48, armor: 1,
      melee: false, name: 'Crociato', aggression: 0.7, keepAway: 190, fronte: 3 },
    // ---- macchine sacre
    drone: { style: 'drone', hp: 2, speed: 150, weapon: 'fist', vision: 320, fov: 2.0, hearing: 380, telegraph: 0.5,
      name: 'Drone della flotta', ai: 'drone', vola: true, mech: true, noExec: true, rad: 9, fronte: 3 },
    turibolo: { style: 'turibolo', hp: 3, speed: 70, weapon: 'fist', vision: 300, fov: 2.4, hearing: 420, telegraph: 1,
      name: 'Turibolo', ai: 'turibolo', vola: true, mech: true, rad: 10, fronte: 3 },
    // ---- i cori
    cherubino: { style: 'cherubino', hp: 2, speed: 120, weapon: 'fist', vision: 300, fov: 2.2, hearing: 420, telegraph: 0.7,
      name: 'Cherubino', ai: 'carica', vola: true, celeste: true, rad: 11, fronte: 4 },
    ofanim: { style: 'ofanim', hp: 5, speed: 60, weapon: 'fist', vision: 360, fov: 6.3, hearing: 400, telegraph: 0.8,
      name: 'Ofanim', ai: 'ruota', vola: true, celeste: true, rad: 16, noExec: true, fronte: 4 },
    salmo: { style: 'salmo', hp: 3, speed: 50, weapon: 'fist', vision: 320, fov: 6.3, hearing: 420, telegraph: 1.1,
      name: 'Salmo', ai: 'salmo', vola: true, celeste: true, rad: 13, fronte: 4 },
    lume: { style: 'lume', hp: 1, speed: 165, weapon: 'fist', vision: 600, fov: 6.3, hearing: 0, telegraph: 0,
      name: 'Lume', ai: 'lume', vola: true, celeste: true, rad: 7, noExec: true, fronte: 4 },
    // ---- oltre il cielo
    occhietto: { style: 'occhietto', hp: 3, speed: 70, weapon: 'fist', vision: 380, fov: 2.6, hearing: 380, telegraph: 0.9,
      name: 'Occhio minore', ai: 'raggio', vola: true, celeste: true, rad: 12, noExec: true, fronte: 5 },
    eco: { style: 'eco', hp: 2, speed: 150, weapon: 'fist', vision: 340, fov: 2.2, hearing: 500, telegraph: 0.28,
      name: 'Eco di Nove', ai: 'eco', celeste: true, fronte: 5 },
    forma: { style: 'forma', hp: 8, speed: 46, weapon: 'fist', vision: 400, fov: 6.3, hearing: 500, telegraph: 0.55,
      name: 'Forma', ai: 'forma', vola: true, celeste: true, rad: 22, noExec: true, fronte: 5 },
  };
  for (var k in ARC) E.ARCHETYPES[k] = ARC[k];

  // corpi umani nuovi: passano dal disegnatore classico
  A.STYLES.flagellante = { size: 1, body: '#d8b49a', trim: '#8a1018', visor: '#ff3a2a', skin: '#d8b49a', head: '#3a0a10', hood: true };
  A.STYLES.fuggiasco = { size: 1, body: '#3a3228', trim: '#e2bf6b', visor: '#fff0c0', skin: '#d7ab86', head: '#17171d', mitre: true, robe: true, halo: true };
  A.STYLES.crociato = { size: 1.08, body: '#e8e2d2', trim: '#d8a830', visor: '#ff3a2a', skin: '#c99a76', head: '#c8c0ac', helmet: true, pauldrons: true, heavy: true, cape: true };

  // ----------------------------------------------------- aiutanti
  function colpisci(w, dmg, ang) {
    var p = w.player;
    if (p.dead) return false;
    if (P.hurtPlayer(p, dmg, ang, w.events)) {
      w.hitFx = 1; w.shake = Math.min(26, w.shake + 9); w.stopT = Math.max(w.stopT, 0.04);
      return true;
    }
    return false;
  }

  function muovi(w, e, ang, sp, dt) {
    var bx = e.x, by = e.y;
    P.moveActor(e, Math.cos(ang) * sp * dt, Math.sin(ang) * sp * dt, w.level, e.rad || 10);
    var m = Math.hypot(e.x - bx, e.y - by);
    e.moving = m > sp * dt * 0.3;
    e.walk += dt * 10 * (m / Math.max(0.001, sp * dt));
    return m < sp * dt * 0.25;
  }

  // verso un punto, girando attorno a cio che blocca
  function vai(w, e, tx, ty, sp, dt) {
    var a = Math.atan2(ty - e.y, tx - e.x);
    if (e.detT > 0) { e.detT -= dt; a += e.detA; }
    if (muovi(w, e, a, sp, dt)) {
      e.stuckT = (e.stuckT || 0) + dt;
      if (e.stuckT > 0.25) { e.stuckT = 0; e.detT = 0.6; e.detA = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.random() * 0.6); }
    } else e.stuckT = 0;
  }

  function percepisci(w, e, dt) {
    var p = w.player;
    e.callT = Math.max(0, (e.callT || 0) - dt);
    e.stateT += dt;
    var vede = E.sees(e, p, w.level);
    if (vede) {
      e.lastSeen = { x: p.x, y: p.y }; e.lastSeenAge = 0;
      e.seeT += dt;
      if (e.state !== 'chase' && e.seeT > (e.state === 'patrol' ? 0.18 : 0)) {
        e.state = 'chase'; e.stateT = 0;
        if (!e.alerted) { e.alerted = true; C().setAlert(w, true); FX.text(w, e.x, e.y - 28, '!', '#ff2f6d'); }
      }
    } else {
      e.seeT = Math.max(0, e.seeT - dt);
      e.lastSeenAge = (e.lastSeenAge || 0) + dt;
      if (e.state === 'chase' && e.lastSeenAge > 3.5) { e.state = 'suspicious'; e.stateT = 0; }
      if (e.state === 'suspicious' && e.stateT > 5) { e.state = 'patrol'; e.stateT = 0; e.alerted = false; }
    }
    if (e.state === 'chase' && e.callT <= 0) { e.callT = 1.6; C().shout(w, e, e.lastSeen || { x: p.x, y: p.y }); }
    return vede;
  }

  // ronda: chi ha dei punti li segue, chi vola fluttua attorno a casa
  function ronda(w, e, dt, sp) {
    if (e.patrol.length) {
      var tg = e.patrol[e.patrolIdx % e.patrol.length];
      if (U.dist(e.x, e.y, tg.x, tg.y) < 20) { e.idleT -= dt; if (e.idleT <= 0) { e.patrolIdx++; e.idleT = 0.8 + Math.random() * 1.4; } e.aim += dt * 0.6; }
      else { vai(w, e, tg.x, tg.y, sp, dt); e.aim = U.turnToward(e.aim, Math.atan2(tg.y - e.y, tg.x - e.x), dt * 3); }
    } else if (e.vola) {
      var s = e.home, ph = (e.home.x + e.home.y) * 0.01;
      vai(w, e, s.x + Math.cos(e.t * 0.35 + ph) * 36, s.y + Math.sin(e.t * 0.5 + ph) * 26, sp * 0.4, dt);
      e.aim = e.homeAim + Math.sin(e.t * 0.6 + ph) * 1.1;
    } else {
      e.aim = e.homeAim + Math.sin(e.t * 0.5) * 0.8;
      e.moving = false;
    }
  }
  function cerca(w, e, dt, sp) {
    if (e.lastSeen && U.dist(e.x, e.y, e.lastSeen.x, e.lastSeen.y) > 24) {
      vai(w, e, e.lastSeen.x, e.lastSeen.y, sp * 0.7, dt);
      e.aim = U.turnToward(e.aim, Math.atan2(e.lastSeen.y - e.y, e.lastSeen.x - e.x), dt * 4);
    } else e.aim += dt * 2;
  }
  function stordito(e, dt) {
    if (e.stun > 0) {
      e.stun -= dt; e.moving = false; e.carica = null; e.att = null;
      if (e.state !== 'stunned') { e.prevState = 'chase'; e.state = 'stunned'; }
      if (e.stun <= 0) { e.state = 'chase'; e.stateT = 0; }
      return true;
    }
    if (e.state === 'stunned') e.state = 'chase';
    return false;
  }

  function sparaLuce(w, x, y, ang, sp, dmg, raggio, kind, vita) {
    var b = W.makeBullet(x, y, ang, sp, dmg, 'enemy', { kind: kind || 'luce', wall: 0, owner: 'enemy', orb: raggio || 4, life: vita || 4 });
    w.bullets.push(b);
    return b;
  }

  function evoca(w, tipo, x, y, opt) {
    var e = E.createEnemy({ x: x, y: y, archetype: tipo, angle: Math.random() * TAU, patrol: [] }, w.level);
    if (!opt || opt.allerta !== false) { E.alertTo(e, w.player.x, w.player.y, true); e.alerted = true; e.state = 'chase'; }
    if (opt) for (var k2 in opt) if (k2 !== 'allerta') e[k2] = opt[k2];
    w.enemies.push(e);
    w.total++;
    FX.ring(w, x, y, 4, 46, e.celeste ? '#ffe08a' : '#ff2f6d', 0.35);
    FX.flash(w, x, y, 90, e.celeste ? '#fff0c0' : '#ff8a6a', 0.7, 0.2);
    return e;
  }
  function postoLibero(w, x, y, min, max, rad) {
    var lv = w.level;
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * TAU, d = min + Math.random() * (max - min);
      var px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (lv.freeSpot(px, py, rad || 16) && !(lv.vuotoAt && lv.vuotoAt(px, py, 14)) && GK.lighting.hasLOS(lv, x, y, px, py)) return { x: px, y: py };
    }
    return null;
  }

  // ======================================================= pericoli
  // onde: anelli che si allargano. Si saltano con lo scatto.
  function onda(w, x, y, max, v, dmg, col) {
    if (!w.onde) w.onde = [];
    w.onde.push({ x: x, y: y, r: 8, max: max || 400, v: v || 300, dmg: dmg || 2, col: col || '#ffd08a', preso: false });
  }
  // raggi: si caricano (linea sottile che ti segue), si bloccano, poi bruciano
  function raggio(w, o) {
    if (!w.raggi) w.raggi = [];
    var r = { da: o.da || null, x: o.x, y: o.y, ang: o.ang, t: 0, segue: o.segue == null ? 0.5 : o.segue, carica: o.carica || 0.9,
      durata: o.durata || 0.3, larg: o.larg || 8, dmg: o.dmg || 2, col: o.col || '#ff3a2a', len: o.len || 900, preso: false, gira: o.gira || 0 };
    w.raggi.push(r);
    return r;
  }
  function lungoRaggio(lv, x, y, ang, max) {
    var d = 0;
    while (d < max) { d += 8; if (lv.isWall(x + Math.cos(ang) * d, y + Math.sin(ang) * d)) break; }
    return d;
  }

  function aggiornaPericoli(w, dt) {
    var p = w.player, i;
    if (w.onde) for (i = w.onde.length - 1; i >= 0; i--) {
      var o = w.onde[i];
      o.r += dt * o.v;
      var d = U.dist(p.x, p.y, o.x, o.y);
      if (!o.preso && Math.abs(d - o.r) < 13 && !p.dead) {
        o.preso = true;
        if (!p.dashing && p.invuln <= 0) colpisci(w, o.dmg, Math.atan2(p.y - o.y, p.x - o.x));
        else FX.text(w, p.x, p.y - 26, 'SALTATA', '#9affc8');
      }
      if (o.r > o.max) w.onde.splice(i, 1);
    }
    if (w.raggi) for (i = w.raggi.length - 1; i >= 0; i--) {
      var r = w.raggi[i];
      if (r.da) {
        if (r.da.dead || r.da.dying > 0 || r.da.stun > 0) { w.raggi.splice(i, 1); continue; }
        r.x = r.da.x; r.y = r.da.y - (r.da.vola ? 10 : 0);
      }
      r.t += dt;
      if (r.t < r.segue) r.ang = U.turnToward(r.ang, Math.atan2(p.y - r.y, p.x - r.x), dt * 3.2);
      if (r.gira && r.t >= r.carica) r.ang += r.gira * dt;
      r.lun = lungoRaggio(w.level, r.x, r.y, r.ang, r.len);
      if (r.t >= r.carica && !r.suonato) { r.suonato = true; sfx(w, 'laser', 0.8); w.shake = Math.min(26, w.shake + 5); }
      if (r.t >= r.carica && r.t < r.carica + r.durata && !p.dead) {
        var bx = r.x + Math.cos(r.ang) * r.lun, by = r.y + Math.sin(r.ang) * r.lun;
        if (!r.preso && U.segmentDist(p.x, p.y, r.x, r.y, bx, by) < r.larg + P.PLAYER_RAD - 3) {
          if (!p.dashing && p.invuln <= 0) { r.preso = !r.gira; colpisci(w, r.dmg, r.ang); }
        }
        if (Math.random() < 0.5) FX.spark(w, bx, by, r.ang + Math.PI, 2, r.col);
        if (w.decalCtx && Math.random() < 0.3) FX.bakeScorch(w.decalCtx, bx, by, 8);
      }
      if (r.t > r.carica + r.durata) w.raggi.splice(i, 1);
    }
  }

  function disegnaPericoli(g, w, t) {
    var i;
    g.save();
    g.globalCompositeOperation = 'lighter';
    if (w.onde) for (i = 0; i < w.onde.length; i++) {
      var o = w.onde[i], k = 1 - o.r / o.max;
      g.strokeStyle = U.rgba(o.col, 0.75 * k);
      g.lineWidth = 12;
      g.beginPath(); g.arc(o.x, o.y, o.r, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(255,250,235,' + (0.8 * k) + ')';
      g.lineWidth = 2.5; g.stroke();
    }
    if (w.raggi) for (i = 0; i < w.raggi.length; i++) {
      var r = w.raggi[i], L = r.lun || 600;
      var bx = r.x + Math.cos(r.ang) * L, by = r.y + Math.sin(r.ang) * L;
      if (r.t < r.carica) {
        // la mira: linea sottile che lampeggia sempre piu veloce
        var kk = r.t / r.carica;
        var lamp = Math.sin(t * (10 + kk * 30)) > 0 ? 1 : 0.45;
        g.strokeStyle = U.rgba(r.col, (0.25 + 0.5 * kk) * lamp);
        g.lineWidth = 1 + kk * 2;
        g.setLineDash([10, 6]);
        g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(bx, by); g.stroke();
        g.setLineDash([]);
        var cg = g.createRadialGradient(r.x, r.y, 0, r.x, r.y, 10 + kk * 22);
        cg.addColorStop(0, U.rgba('#ffffff', 0.8 * kk)); cg.addColorStop(1, U.rgba(r.col, 0));
        g.fillStyle = cg; g.beginPath(); g.arc(r.x, r.y, 10 + kk * 22, 0, TAU); g.fill();
      } else {
        var f = 1 - (r.t - r.carica) / r.durata;
        g.strokeStyle = U.rgba(r.col, 0.55 * f + 0.2);
        g.lineWidth = r.larg * 2.6;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(bx, by); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,' + (0.9 * f + 0.1) + ')';
        g.lineWidth = r.larg * 0.8;
        g.stroke();
      }
    }
    g.restore();
  }

  // ======================================================= cervelli
  var AI = {
    // ---- carica: si ferma, si gonfia di luce rossa, parte dritto. Se sbatte, resta stordito.
    carica: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      var vede = percepisci(w, e, dt);
      var cel = e.celeste;
      if (e.carica) {
        var c = e.carica; c.t += dt;
        if (c.fase === 'prep') {
          e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * (c.t < c.prep * 0.7 ? 6 : 0.5));
          c.ang = e.aim; e.moving = false;
          if (c.t >= c.prep) { c.fase = 'via'; c.t = 0; sfx(w, 'whoosh', 0.8); }
        } else if (c.fase === 'via') {
          var bloccato = muovi(w, e, c.ang, c.vel, dt);
          e.walk += dt * 30;
          if (Math.random() < 0.6) FX.smoke(w, e.x, e.y, 1, cel ? '#fff0c0' : '#6a3030', 6);
          if (!c.colpito && U.dist(e.x, e.y, p.x, p.y) < (e.rad || 10) + 14) { c.colpito = true; colpisci(w, 2, c.ang); C().knock(w, p, c.ang, 260); }
          if (bloccato) {
            e.carica = null; e.cd = 1.4;
            e.stun = 1.5; e.stunMax = 1.5; e.state = 'stunned';
            FX.text(w, e.x, e.y - 26, 'STORDITO', '#9fd0ff');
            FX.ring(w, e.x, e.y, 4, 40, '#9fd0ff', 0.3);
            w.shake = Math.min(26, w.shake + 6); sfx(w, cel ? 'shatter' : 'wall', 0.6);
            return;
          }
          if (c.t > c.dur) { c.fase = 'fine'; c.t = 0; }
        } else if (c.t > 0.45) { e.carica = null; e.cd = 1.3 + Math.random(); }
        return;
      }
      e.cd = (e.cd || 0) - dt;
      if (e.state === 'chase') {
        var d = U.dist(e.x, e.y, p.x, p.y);
        e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * 5);
        if (d > 60) vai(w, e, p.x, p.y, e.speed, dt);
        else e.moving = false;
        if (vede && d < 300 && e.cd <= 0) {
          e.carica = { fase: 'prep', t: 0, prep: cel ? 0.75 : 0.65, vel: cel ? 560 : 500, dur: 0.6, ang: e.aim };
          sfx(w, cel ? 'chime' : 'roar', cel ? 0.8 : 0.35);
        }
      } else if (e.state === 'suspicious') cerca(w, e, dt, e.speed);
      else ronda(w, e, dt, e.speed * 0.5);
    },

    // ---- fuga: il prete bersaglio. Se suona l'allarme scappa verso la sua via d'uscita.
    fuga: function (w, e, dt) {
      if (stordito(e, dt)) return;
      var vede = percepisci(w, e, dt);
      if ((w.alert || vede || e.state === 'chase') && e.via) {
        if (!e.scappa) { e.scappa = true; FX.text(w, e.x, e.y - 28, 'SCAPPA!', '#ffd23a'); sfx(w, 'spotted', 0.6); }
        var tg = e.via[e.viaIdx || 0];
        if (tg) {
          vai(w, e, tg.x, tg.y, e.speed, dt);
          e.aim = U.turnToward(e.aim, Math.atan2(tg.y - e.y, tg.x - e.x), dt * 6);
          if (U.dist(e.x, e.y, tg.x, tg.y) < 22) e.viaIdx = (e.viaIdx || 0) + 1;
          if (e.viaIdx >= e.via.length) e.arrivato = true;
        }
        e.state = 'chase';
        return;
      }
      ronda(w, e, dt, e.speed * 0.4);
    },

    // ---- drone: orbita attorno a te e spara raffiche brevi dopo un bagliore
    drone: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      var vede = percepisci(w, e, dt);
      e.cd = (e.cd == null ? 1 : e.cd) - dt;
      if (e.tiro) {
        var tr = e.tiro; tr.t += dt;
        e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * (tr.t < 0.35 ? 6 : 1));
        if (tr.t >= 0.5 && tr.n > 0 && tr.t >= 0.5 + (3 - tr.n) * 0.11) {
          tr.n--;
          var ang = e.aim + (Math.random() - 0.5) * 0.08;
          w.bullets.push(W.makeBullet(e.x + Math.cos(ang) * 12, e.y - 10 + Math.sin(ang) * 12, ang, 560, 1, 'enemy', { kind: 'rosso', wall: 1, owner: 'enemy' }));
          FX.flash(w, e.x, e.y - 10, 80, '#ff5a3a', 0.6, 0.06);
          sfx(w, 'smg', 0.35);
          C().noise(w, e.x, e.y, 320, true);
        }
        if (tr.n <= 0) { e.tiro = null; e.cd = 1.7 + Math.random() * 0.8; }
        return;
      }
      if (e.state === 'chase') {
        var d = U.dist(e.x, e.y, p.x, p.y), a = Math.atan2(e.y - p.y, e.x - p.x);
        e.orbT = (e.orbT || 0) - dt;
        if (e.orbT <= 0) { e.orbT = 1.5 + Math.random() * 1.5; e.orbDir = Math.random() < 0.5 ? -1 : 1; }
        var a2 = a + (e.orbDir || 1) * 0.6;
        var want = 175;
        var tx = p.x + Math.cos(a2) * want, ty = p.y + Math.sin(a2) * want;
        vai(w, e, tx, ty, d > 260 ? e.speed : e.speed * 0.75, dt);
        e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * 5);
        if (vede && e.cd <= 0 && d < 380) { e.tiro = { t: 0, n: 3 }; sfx(w, 'beam', 0.25); }
      } else if (e.state === 'suspicious') cerca(w, e, dt, e.speed);
      else ronda(w, e, dt, e.speed);
    },

    // ---- turibolo: sta lontano, benedice i suoi (piastra d'oro). Uccidilo per primo.
    turibolo: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      percepisci(w, e, dt);
      e.fumo = (e.fumo || 0) - dt;
      if (e.fumo <= 0) { e.fumo = 0.25; FX.smoke(w, e.x + Math.sin(e.t * 2) * 6, e.y + 6, 1, '#d8c8a0', 9); }
      e.bt = (e.bt == null ? 3 : e.bt) - dt;
      e.benT = Math.max(0, (e.benT || 0) - dt);
      if (e.state === 'chase' || e.alerted || w.alert) {
        var d = U.dist(e.x, e.y, p.x, p.y);
        var away = Math.atan2(e.y - p.y, e.x - p.x);
        if (d < 220) muovi(w, e, away + Math.sin(e.t) * 0.6, e.speed * 1.2, dt);
        else if (d > 340) vai(w, e, p.x, p.y, e.speed, dt);
        else e.moving = false;
        if (e.bt <= 0) {
          e.bt = 6;
          e.benedetti = [];
          for (var i = 0; i < w.enemies.length; i++) {
            var o = w.enemies[i];
            if (o === e || o.dead || o.dying > 0 || o.boss || o.ai === 'turibolo') continue;
            if (U.dist(o.x, o.y, e.x, e.y) > 230) continue;
            o.armor = Math.min(2, (o.armor || 0) + 1);
            o.benedetto = 1.2;
            e.benedetti.push(o);
          }
          if (e.benedetti.length) { e.benT = 1; FX.ring(w, e.x, e.y, 10, 230, '#ffd86a', 0.7); sfx(w, 'bell', 0.5); FX.text(w, e.x, e.y - 30, 'BENEDIZIONE', '#ffd86a'); }
        }
      } else ronda(w, e, dt, e.speed);
    },

    // ---- ofanim: la ruota di occhi. Apre gli occhi (telegrafo), poi spirali di luce lenta.
    ruota: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      var vede = percepisci(w, e, dt);
      e.rot = (e.rot || 0) + dt * (e.att ? 0.5 : 1.4);
      e.cd = (e.cd == null ? 1.2 : e.cd) - dt;
      if (e.att) {
        var a = e.att; a.t += dt;
        if (a.t >= 0.8 && a.n > 0 && a.t >= 0.8 + (2 - a.n) * 0.5) {
          a.n--;
          for (var i = 0; i < 10; i++) {
            var ang = i / 10 * TAU + e.rot + a.n * 0.31;
            sparaLuce(w, e.x + Math.cos(ang) * 16, e.y - 12 + Math.sin(ang) * 16, ang, 150, 1, 4.5, 'luce', 4);
          }
          sfx(w, 'chime', 0.5);
          FX.flash(w, e.x, e.y, 140, '#ffe08a', 0.8, 0.15);
        }
        if (a.n <= 0) { e.att = null; e.cd = 2.6 + Math.random(); }
        return;
      }
      if (e.state === 'chase') {
        var d = U.dist(e.x, e.y, p.x, p.y);
        if (d < 200) muovi(w, e, Math.atan2(e.y - p.y, e.x - p.x), e.speed, dt);
        else if (d > 320) vai(w, e, p.x, p.y, e.speed, dt);
        if (vede && e.cd <= 0) { e.att = { t: 0, n: 2 }; sfx(w, 'eye', 0.35); }
      } else if (e.state === 'suspicious') cerca(w, e, dt, e.speed);
      else ronda(w, e, dt, e.speed);
    },

    // ---- salmo: canta (anello che cresce) e nascono i lumi; ogni tanto sparisce e riappare
    salmo: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      percepisci(w, e, dt);
      e.bt = (e.bt == null ? 2.5 : e.bt) - dt;
      e.tp = (e.tp == null ? 4 : e.tp) - dt;
      if (e.fade > 0) {
        e.fade -= dt;
        if (e.fade <= 0.3 && !e.saltato) {
          e.saltato = true;
          var pt = postoLibero(w, p.x, p.y, 170, 300, 16);
          if (pt) { e.x = pt.x; e.y = pt.y; }
        }
        if (e.fade <= 0) { e.fade = 0; e.saltato = false; }
        return;
      }
      if (e.canto) {
        e.canto.t += dt;
        if (e.canto.t >= 1.1) {
          e.canto = null;
          var vivi = 0;
          for (var i = 0; i < w.enemies.length; i++) if (w.enemies[i].ai === 'lume' && !w.enemies[i].dead) vivi++;
          for (var j = 0; j < 2 && vivi < 6; j++, vivi++) evoca(w, 'lume', e.x + (j ? 18 : -18), e.y, { nocount: true });
          sfx(w, 'choir', 0.6);
        }
        return;
      }
      if (e.state === 'chase') {
        var d = U.dist(e.x, e.y, p.x, p.y);
        if (d < 180) muovi(w, e, Math.atan2(e.y - p.y, e.x - p.x), e.speed * 1.4, dt);
        if (e.bt <= 0) { e.bt = 6.5; e.canto = { t: 0 }; }
        else if (e.tp <= 0) { e.tp = 4.5 + Math.random() * 2; e.fade = 0.6; sfx(w, 'teleport', 0.5); }
      } else if (e.state === 'suspicious') cerca(w, e, dt, e.speed);
      else ronda(w, e, dt, e.speed);
    },

    // ---- lume: ti cerca ondeggiando e scoppia addosso
    lume: function (w, e, dt) {
      var p = w.player;
      e.vita = (e.vita || 0) + dt;
      if (e.stun > 0) { e.stun -= dt; return; }
      e.state = 'chase';
      // un lume con un bersaglio (la campana) va li: se ci arriva, scoppia contro
      var tb = e.bersaglio;
      if (tb && !tb.dead) {
        var ab = Math.atan2(tb.y - e.y, tb.x - e.x) + Math.sin(e.t * 4 + e.x * 0.01) * 0.5;
        vai(w, e, tb.x + Math.cos(ab) * 0, tb.y, e.speed * 0.8 * (w.frozen > 0 ? 0 : 1), dt);
        e.aim = ab;
        if (U.dist(e.x, e.y, tb.x, tb.y) < 34) {
          if (tb.colpo) tb.colpo(e);
          e.hp = 0; e.dying = 0.05; e.dyingMax = 0.05; e.deathAngle = ab; e.killHow = 'boom'; e.nocount = true;
        }
        return;
      }
      var a = Math.atan2(p.y - e.y, p.x - e.x) + Math.sin(e.t * 5 + e.x * 0.01) * 0.7;
      muovi(w, e, a, e.speed * (w.frozen > 0 ? 0 : 1), dt);
      e.aim = a;
      if (U.dist(e.x, e.y, p.x, p.y) < 16 || e.vita > 14) {
        if (e.vita <= 14) colpisci(w, 1, a);
        e.hp = 0; e.dying = 0.05; e.dyingMax = 0.05; e.deathAngle = a; e.killHow = 'boom'; e.nocount = true;
      }
    },

    // ---- occhietto: guarda, carica il raggio (linea rossa che ti segue, poi si ferma), brucia
    raggio: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      var vede = percepisci(w, e, dt);
      e.cd = (e.cd == null ? 1.5 : e.cd) - dt;
      if (e.state === 'chase') {
        var d = U.dist(e.x, e.y, p.x, p.y);
        var a = Math.atan2(e.y - p.y, e.x - p.x) + Math.sin(e.t * 0.7) * 0.8;
        if (!e.raggio || e.raggio.t > e.raggio.carica + e.raggio.durata) {
          e.raggio = null;
          if (d < 220) muovi(w, e, a, e.speed, dt);
          else if (d > 340) vai(w, e, p.x, p.y, e.speed, dt);
          else muovi(w, e, a + Math.PI / 2, e.speed * 0.5, dt);
        }
        e.aim = U.turnToward(e.aim, Math.atan2(p.y - e.y, p.x - e.x), dt * 4);
        if (vede && e.cd <= 0 && !e.raggio) {
          e.raggio = raggio(w, { da: e, x: e.x, y: e.y, ang: e.aim, segue: 0.6, carica: 0.95, durata: 0.32, larg: 6, dmg: 2, col: '#ff3a2a' });
          e.cd = 3.2 + Math.random() * 0.8;
          sfx(w, 'beam', 0.6);
        }
      } else if (e.state === 'suspicious') cerca(w, e, dt, e.speed);
      else ronda(w, e, dt, e.speed);
    },

    // ---- eco: sei tu, al contrario. Quando scatti, scatta anche lui.
    eco: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      var vede = percepisci(w, e, dt);
      e.cd = Math.max(0, (e.cd || 0) - dt);
      e.dcd = Math.max(0, (e.dcd || 0) - dt);
      var d = U.dist(e.x, e.y, p.x, p.y), a = Math.atan2(p.y - e.y, p.x - e.x);
      if (e.dashT > 0) {
        e.dashT -= dt;
        muovi(w, e, e.dashA, 600, dt);
        FX.smoke(w, e.x, e.y, 1, '#111', 6);
        return;
      }
      if (e.colpo) {
        e.colpo.t += dt;
        if (e.colpo.t >= 0.28 && !e.colpo.fatto) {
          e.colpo.fatto = true;
          e.anim = P.makeAnim('slash', 0.25);
          sfx(w, 'knife', 0.5);
          if (d < 44 && Math.abs(U.angleDiff(e.aim, a)) < 1.2) colpisci(w, 2, a);
        }
        if (e.colpo.t > 0.5) { e.colpo = null; e.cd = 0.8; }
        if (e.anim) { P.stepAnim(e.anim, dt); if (e.anim.done) e.anim = null; }
        return;
      }
      if (e.anim) { P.stepAnim(e.anim, dt); if (e.anim.done) e.anim = null; }
      if (e.state === 'chase') {
        e.aim = U.turnToward(e.aim, a, dt * 8);
        if (p.dashing && e.dcd <= 0 && d < 280) { e.dashT = 0.17; e.dashA = a; e.dcd = 1.3; sfx(w, 'dodge', 0.5); return; }
        if (d > 30) vai(w, e, p.x, p.y, e.speed, dt);
        else e.moving = false;
        if (d < 40 && e.cd <= 0 && vede) e.colpo = { t: 0 };
      } else if (e.state === 'suspicious') cerca(w, e, dt, e.speed);
      else ronda(w, e, dt, e.speed * 0.5);
    },

    // ---- forma: pulsa a tempo. Al battito si gonfia (telegrafo) e manda un'onda.
    forma: function (w, e, dt) {
      var p = w.player;
      if (stordito(e, dt)) return;
      percepisci(w, e, dt);
      e.rot = (e.rot || 0) + dt * 0.8;
      e.beat = (e.beat == null ? 1.2 : e.beat) - dt;
      if (e.puls) {
        e.puls.t += dt;
        if (e.puls.t >= 0.55 && !e.puls.fatto) {
          e.puls.fatto = true;
          onda(w, e.x, e.y, e.gen ? 170 : 290, e.gen ? 260 : 230, e.gen ? 1 : 2, '#ffffff');
          sfx(w, 'heart', 0.7);
          w.shake = Math.min(26, w.shake + 3);
        }
        if (e.puls.t > 0.8) e.puls = null;
        return;
      }
      if (e.state === 'chase' || e.state === 'suspicious') {
        vai(w, e, p.x, p.y, e.speed * (e.gen ? 1.8 : 1), dt);
        if (e.beat <= 0) { e.beat = e.gen ? 2.4 : 1.9; e.puls = { t: 0 }; }
      } else ronda(w, e, dt, e.speed);
    },
  };

  function update(w, dt) {
    if (w.frozen > 0) { aggiornaPericoli(w, dt * 0.05); return; }
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      if (!e.ai || e.dead || e.dying > 0 || e.silhouette) continue;
      if (e.benedetto > 0) e.benedetto -= dt;
      var f = AI[e.ai];
      if (f) f(w, e, dt);
    }
    aggiornaPericoli(w, dt);
  }

  // ======================================================= la morte in luce
  // i celesti non sanguinano: si sfaldano in luce, oro, vetro e cenere.
  // Dove cadono resta una macchia d'oro e un cerchio di cenere.
  function muore(w, e, ang, how) {
    var c = w.corpses[w.corpses.length - 1];
    if (c && c.x === e.x && c.y === e.y) c.gone = true;
    var x = e.x, y = e.y - (e.vola ? 10 : 0);
    var big = (e.rad || 10) > 14 || e.boss;
    FX.flash(w, x, y, big ? 300 : 170, '#fff0c0', 1.3, big ? 0.4 : 0.25);
    FX.ring(w, x, y, 6, big ? 140 : 70, '#ffe08a', 0.4);
    FX.spark(w, x, y, ang, big ? 40 : 20, '#ffe8a0');
    FX.shards(w, x, y, ang, big ? 26 : 12);
    FX.smoke(w, x, y, big ? 10 : 4, '#bab0a0', big ? 16 : 10);
    var kinds = ['scheggia', 'piuma', 'scheggia', 'anello', 'cenere'];
    var n = big ? 10 : 5;
    for (var i = 0; i < n; i++) GK.sangue.pezzo(w, x, y, ang + (Math.random() - 0.5) * 2, kinds[i % kinds.length], e.style, big ? 360 : 260);
    if (w.decalCtx && e.ai !== 'lume') {
      var g = w.decalCtx;
      g.save();
      g.globalAlpha = 0.5;
      var rg = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, big ? 46 : 24);
      rg.addColorStop(0, 'rgba(255,220,130,0.75)'); rg.addColorStop(0.6, 'rgba(200,150,60,0.35)'); rg.addColorStop(1, 'rgba(120,90,40,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(e.x, e.y, big ? 46 : 24, 0, TAU); g.fill();
      g.globalAlpha = 0.55;
      g.strokeStyle = 'rgba(40,34,30,0.8)'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(e.x, e.y, (big ? 30 : 15) + Math.random() * 4, 0, TAU); g.stroke();
      // la sagoma della cosa, bruciata nel pavimento
      g.translate(e.x, e.y); g.rotate(ang);
      g.fillStyle = 'rgba(30,24,20,0.35)';
      for (var s = 0; s < 6; s++) { g.save(); g.rotate(s / 6 * TAU); g.fillRect(4, -1.5, (big ? 26 : 12) * (0.6 + Math.random() * 0.4), 3); g.restore(); }
      g.restore();
    }
    sfx(w, 'shatter', big ? 1 : 0.6);
    if (e.ai !== 'lume') FX.text(w, x, y - 24, U.pick(Math.random, ['DISSOLTO', 'IN FRANTUMI', 'CENERE', 'SPENTO', 'LUCE ROTTA']), '#ffe08a');
    // chi si divide
    if (e.ai === 'eco' && !e.gen) {
      for (var j = 0; j < 2; j++) {
        var q = evoca(w, 'eco', e.x + (j ? 14 : -14), e.y, { gen: 1, scale: 0.8, hp: 1, maxHp: 1, speed: 185 });
        C().knock(w, q, ang + (j ? 1.2 : -1.2), 300);
      }
      FX.text(w, x, y - 40, 'SI DIVIDE', '#ffffff');
    }
    if (e.ai === 'forma' && !e.gen) {
      for (var m = 0; m < 3; m++) {
        var fa = ang + m / 3 * TAU;
        evoca(w, 'forma', e.x + Math.cos(fa) * 18, e.y + Math.sin(fa) * 18, { gen: 1, hp: 2, maxHp: 2, rad: 12, beat: 1 + m * 0.4 });
      }
      FX.text(w, x, y - 40, 'SI SPEZZA', '#ffffff');
    }
  }

  // ======================================================= disegno
  function ombra(g, x, y, r, a) {
    g.save(); g.globalAlpha = a == null ? 0.4 : a; g.translate(x + 4, y + 10); g.scale(1, 0.45);
    var sg = g.createRadialGradient(0, 0, 0, 0, 0, r);
    sg.addColorStop(0, 'rgba(0,0,0,0.7)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore();
  }
  function quota(a, t) { return 10 + Math.sin(t * 2.4 + a.x * 0.05) * 3; }
  function bianco(a, col) { return a.flash > 0 ? U.mixHex(col, '#ffffff', Math.min(0.9, a.flash)) : col; }
  function benedizione(g, a, t, R) {
    if (!(a.benedetto > 0) && !(a.armor > 0 && a.ai == null)) return;
    if (!(a.benedetto > 0)) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,216,106,' + (0.5 * Math.min(1, a.benedetto)) + ')'; g.lineWidth = 2;
    g.beginPath(); g.arc(a.x, a.y, R, 0, TAU); g.stroke(); g.restore();
  }

  function drawDrone(g, a, t) {
    var h = quota(a, t);
    ombra(g, a.x, a.y, 14, 0.35);
    g.save();
    g.translate(a.x, a.y - h);
    // rotori
    for (var i = 0; i < 3; i++) {
      var ra = a.aim + i / 3 * TAU + Math.PI / 3;
      var rx = Math.cos(ra) * 11, ry = Math.sin(ra) * 11;
      g.strokeStyle = '#6a6458'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(rx, ry); g.stroke();
      g.fillStyle = 'rgba(220,220,210,0.18)'; g.beginPath(); g.arc(rx, ry, 6, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(rx + Math.cos(t * 50 + i) * 6, ry + Math.sin(t * 50 + i) * 6); g.lineTo(rx - Math.cos(t * 50 + i) * 6, ry - Math.sin(t * 50 + i) * 6); g.stroke();
    }
    // il disco
    var dg = g.createRadialGradient(-3, -3, 1, 0, 0, 10);
    dg.addColorStop(0, bianco(a, '#fbf8ee')); dg.addColorStop(1, bianco(a, '#8a8270'));
    g.fillStyle = dg; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
    g.strokeStyle = '#d8a830'; g.lineWidth = 1.6; g.stroke();
    // la croce incisa
    g.strokeStyle = 'rgba(120,90,30,0.7)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -5); g.lineTo(0, 5); g.stroke();
    // la lente: guarda dove mira
    var lx = Math.cos(a.aim) * 5, ly = Math.sin(a.aim) * 5;
    var hot = a.tiro ? Math.min(1, a.tiro.t / 0.5) : 0;
    var lc = a.state === 'chase' ? '#ff3a2a' : '#9fe8ff';
    g.save(); g.globalCompositeOperation = 'lighter';
    var lg = g.createRadialGradient(lx, ly, 0, lx, ly, 5 + hot * 14);
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.3, lc); lg.addColorStop(1, U.rgba(lc, 0));
    g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, 5 + hot * 14, 0, TAU); g.fill();
    g.restore();
    g.restore();
  }

  function drawTuribolo(g, a, t) {
    var h = quota(a, t) + 6;
    ombra(g, a.x, a.y, 14, 0.35);
    g.save();
    g.translate(a.x, a.y - h);
    // l'aureola-rotore in alto
    g.save(); g.translate(0, -14);
    g.strokeStyle = '#e8c060'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 10, 3.5, 0, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(Math.cos(t * 40) * 10, Math.sin(t * 40) * 3.5); g.lineTo(-Math.cos(t * 40) * 10, -Math.sin(t * 40) * 3.5); g.stroke();
    g.restore();
    // la catena che oscilla
    var sw = Math.sin(t * 2.2) * 0.35;
    g.rotate(sw);
    g.strokeStyle = '#8a7a50'; g.lineWidth = 1.2; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(0, -12); g.lineTo(0, 0); g.stroke(); g.setLineDash([]);
    // il vaso: esagono d'ottone forato, brace dentro
    g.translate(0, 4);
    var bg = g.createLinearGradient(-9, -8, 9, 8);
    bg.addColorStop(0, bianco(a, '#f0d080')); bg.addColorStop(1, bianco(a, '#6a4a18'));
    g.fillStyle = bg;
    g.beginPath();
    for (var i = 0; i < 6; i++) { var ha = i / 6 * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](Math.cos(ha) * 9, Math.sin(ha) * 9); }
    g.closePath(); g.fill();
    g.strokeStyle = '#3a2a10'; g.lineWidth = 1; g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter';
    for (var j = 0; j < 6; j++) {
      var ja = j / 6 * TAU, k = 0.5 + 0.5 * Math.sin(t * 6 + j);
      g.fillStyle = 'rgba(255,140,40,' + (0.4 + 0.5 * k) + ')';
      g.beginPath(); g.arc(Math.cos(ja) * 5, Math.sin(ja) * 5, 1.3, 0, TAU); g.fill();
    }
    g.restore();
    g.restore();
    // i fili d'oro verso chi ha benedetto
    if (a.benT > 0 && a.benedetti) {
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(255,216,106,' + a.benT * 0.7 + ')'; g.lineWidth = 1.5;
      for (var b = 0; b < a.benedetti.length; b++) { var o = a.benedetti[b]; g.beginPath(); g.moveTo(a.x, a.y - h); g.lineTo(o.x, o.y); g.stroke(); }
      g.restore();
    }
  }

  function ala(g, len, apri, col, flap) {
    // un'ala di piume, vista dall'alto: ventaglio di lame chiare
    for (var i = 0; i < 5; i++) {
      var fa = (i - 2) * 0.22 * apri;
      g.save(); g.rotate(fa);
      g.fillStyle = col;
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -3, len * (0.75 + i * 0.06) * flap, 0); g.quadraticCurveTo(len * 0.5, 3, 0, 0); g.fill();
      g.restore();
    }
  }

  function drawCherubino(g, a, t) {
    var h = quota(a, t);
    var prep = a.carica && a.carica.fase === 'prep' ? Math.min(1, a.carica.t / a.carica.prep) : 0;
    var via = a.carica && a.carica.fase === 'via';
    ombra(g, a.x, a.y, 15, 0.35);
    g.save();
    g.translate(a.x + (prep > 0.6 ? (Math.random() - 0.5) * 2 : 0), a.y - h);
    g.rotate(a.aim);
    var flap = via ? 0.6 : 0.75 + 0.25 * Math.abs(Math.sin(t * 13 + a.x));
    var apri = 1 + prep * 0.8;
    var col = bianco(a, prep > 0.3 ? '#ffe0c8' : '#f4ead2');
    // due paia d'ali
    for (var s = -1; s <= 1; s += 2) {
      g.save(); g.rotate(s * (Math.PI / 2 + 0.35)); ala(g, 20 + prep * 6, apri, U.rgba(col, 0.9), flap); g.restore();
      g.save(); g.rotate(s * (Math.PI / 2 + 1.1)); ala(g, 14 + prep * 4, apri, U.rgba('#d8c090', 0.85), flap); g.restore();
    }
    // la testa: maschera di porcellana
    var hg = g.createRadialGradient(-2, -2, 1, 0, 0, 9);
    hg.addColorStop(0, bianco(a, '#fffaf0')); hg.addColorStop(1, bianco(a, '#c8b898'));
    g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, 8, 7.4, 0, 0, TAU); g.fill();
    g.strokeStyle = '#a88a50'; g.lineWidth = 1; g.stroke();
    // il viso guarda avanti
    var ey = prep > 0.2 ? '#ff2a1a' : '#1a1410';
    g.fillStyle = ey;
    g.beginPath(); g.ellipse(4, -2.6, 1.4, 1.1, 0, 0, TAU); g.ellipse(4, 2.6, 1.4, 1.1, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,40,20,0.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(6.5, -1.2); g.lineTo(6.5, 1.2); g.stroke();
    // crepa sulla porcellana quando e ferito
    if (a.hp < a.maxHp) { g.strokeStyle = 'rgba(40,20,10,0.8)'; g.beginPath(); g.moveTo(-4, -5); g.lineTo(-1, -1); g.lineTo(-3, 3); g.stroke(); }
    g.restore();
    // aureola
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,220,120,' + (0.6 + prep * 0.4) + ')'; g.lineWidth = 1.4;
    g.beginPath(); g.ellipse(a.x - 1, a.y - h - 11, 7, 2.4, 0, 0, TAU); g.stroke();
    if (prep > 0) {
      var rg = g.createRadialGradient(a.x, a.y - h, 0, a.x, a.y - h, 14 + prep * 20);
      rg.addColorStop(0, 'rgba(255,90,60,' + prep * 0.6 + ')'); rg.addColorStop(1, 'rgba(255,60,30,0)');
      g.fillStyle = rg; g.beginPath(); g.arc(a.x, a.y - h, 14 + prep * 20, 0, TAU); g.fill();
    }
    g.restore();
  }

  function occhiolino(g, x, y, r, ap, t) {
    g.save(); g.translate(x, y);
    g.fillStyle = '#2a1a08'; g.beginPath(); g.ellipse(0, 0, r * 1.15, r * 0.7 * Math.max(0.2, ap) + 0.6, 0, 0, TAU); g.fill();
    if (ap > 0.15) {
      g.fillStyle = '#f8efdc'; g.beginPath(); g.ellipse(0, 0, r, r * 0.6 * ap, 0, 0, TAU); g.fill();
      g.fillStyle = '#c4211c'; g.beginPath(); g.arc(0, 0, r * 0.5 * Math.min(1, ap + 0.2), 0, TAU); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.arc(0, 0, r * 0.22, 0, TAU); g.fill();
    }
    g.restore();
  }

  function drawOfanim(g, a, t) {
    var h = quota(a, t) + 4;
    var ap = a.att ? Math.min(1, a.att.t / 0.6) : 0.25 + 0.15 * Math.sin(t * 2 + a.x);
    ombra(g, a.x, a.y, 20, 0.35);
    g.save();
    g.translate(a.x, a.y - h);
    g.save(); g.globalCompositeOperation = 'lighter';
    var gl = g.createRadialGradient(0, 0, 2, 0, 0, 30 + ap * 16);
    gl.addColorStop(0, 'rgba(255,230,160,' + (0.5 + ap * 0.4) + ')'); gl.addColorStop(1, 'rgba(255,180,60,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, 30 + ap * 16, 0, TAU); g.fill();
    g.restore();
    var rot = a.rot || 0;
    // ruota esterna, di piatto
    g.save(); g.rotate(rot);
    g.strokeStyle = bianco(a, '#e8c060'); g.lineWidth = 3.4;
    g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.stroke();
    g.strokeStyle = '#7a5a20'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 14.5, 0, TAU); g.stroke();
    for (var i = 0; i < 8; i++) { var ea = i / 8 * TAU; occhiolino(g, Math.cos(ea) * 17, Math.sin(ea) * 17, 3, ap, t); }
    g.restore();
    // ruota interna, di taglio: una ruota dentro la ruota
    g.save(); g.rotate(-rot * 1.7);
    g.strokeStyle = bianco(a, '#fff0c0'); g.lineWidth = 2.4;
    g.beginPath(); g.ellipse(0, 0, 17, 6 + Math.sin(t * 1.3) * 2, 0, 0, TAU); g.stroke();
    for (var j = 0; j < 4; j++) { var ja = j / 4 * TAU + t; occhiolino(g, Math.cos(ja) * 17, Math.sin(ja) * (6 + Math.sin(t * 1.3) * 2), 2.4, ap, t); }
    g.restore();
    // il mozzo
    g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(0, 0, 3.5, 0, TAU); g.fill();
    g.restore();
  }

  function drawSalmo(g, a, t) {
    var h = quota(a, t) + 2;
    var alpha = a.fade > 0 ? Math.abs(a.fade - 0.3) / 0.3 : 1;
    ombra(g, a.x, a.y, 15, 0.3 * alpha);
    g.save();
    g.globalAlpha = alpha;
    g.translate(a.x, a.y - h);
    var canto = a.canto ? a.canto.t / 1.1 : 0;
    g.save(); g.globalCompositeOperation = 'lighter';
    if (canto > 0) {
      for (var r = 0; r < 3; r++) {
        var rr = ((canto + r / 3) % 1) * 60;
        g.strokeStyle = 'rgba(255,230,170,' + (1 - rr / 60) * 0.7 + ')'; g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke();
      }
    }
    var pulse = 0.6 + 0.4 * Math.sin(t * 3 + a.x);
    g.strokeStyle = U.rgba(bianco(a, '#ffe6a0'), 0.9); g.lineWidth = 1.8;
    g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.stroke();
    // il triangolo che gira
    g.rotate(t * 0.9);
    g.strokeStyle = 'rgba(255,250,235,' + (0.7 + 0.3 * pulse) + ')'; g.lineWidth = 2;
    g.beginPath();
    for (var i = 0; i < 3; i++) { var ta = i / 3 * TAU - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(ta) * 15, Math.sin(ta) * 15); }
    g.closePath(); g.stroke();
    g.rotate(-t * 1.8);
    g.strokeStyle = 'rgba(255,200,110,0.6)'; g.lineWidth = 1;
    g.beginPath();
    for (var j = 0; j < 3; j++) { var tb = j / 3 * TAU + Math.PI / 2; g[j ? 'lineTo' : 'moveTo'](Math.cos(tb) * 12, Math.sin(tb) * 12); }
    g.closePath(); g.stroke();
    g.restore();
    // al centro, un occhio piccolo: lo stesso disegno dell'Occhio
    GK.occhio.disegna(g, 0, 0, 5, { apertura: 0.5 + canto * 0.5, t: t, raggi: 0, anello: false });
    g.restore();
  }

  function drawLume(g, a, t) {
    var h = 8 + Math.sin(t * 9 + a.x) * 2;
    g.save(); g.globalCompositeOperation = 'lighter';
    var r = 9 + Math.sin(t * 20 + a.y) * 1.5;
    var lg = g.createRadialGradient(a.x, a.y - h, 0, a.x, a.y - h, r * 1.8);
    lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.3, 'rgba(255,230,150,0.9)'); lg.addColorStop(1, 'rgba(255,190,80,0)');
    g.fillStyle = lg; g.beginPath(); g.arc(a.x, a.y - h, r * 1.8, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,240,200,0.7)'; g.lineWidth = 1;
    var f = Math.sin(t * 30) * 4;
    g.beginPath(); g.moveTo(a.x - 3, a.y - h); g.lineTo(a.x - 9, a.y - h - 3 - f); g.moveTo(a.x + 3, a.y - h); g.lineTo(a.x + 9, a.y - h - 3 - f); g.stroke();
    g.restore();
  }

  function drawOcchietto(g, a, t) {
    var h = quota(a, t) + 6;
    ombra(g, a.x, a.y, 12, 0.3);
    var r = a.raggio;
    var hot = r ? Math.min(1, r.t / r.carica) : 0;
    g.save();
    g.translate(a.x, a.y - h);
    // i filamenti sotto, come una medusa di luce
    g.save(); g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(255,200,180,0.35)'; g.lineWidth = 1;
    for (var i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo((i - 1.5) * 4, 6);
      g.quadraticCurveTo((i - 1.5) * 5 + Math.sin(t * 3 + i) * 4, 14, (i - 1.5) * 3 + Math.sin(t * 2 + i) * 6, 22);
      g.stroke();
    }
    g.restore();
    var dx = Math.cos(a.aim), dy = Math.sin(a.aim);
    GK.occhio.disegna(g, 0, 0, 11, { apertura: 0.55 + hot * 0.45, gx: dx, gy: dy, t: t, raggi: 0.3 + hot, anello: 0.5, pupilla: 1 - hot * 0.5 });
    if (a.flash > 0) { g.globalAlpha = a.flash; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); }
    g.restore();
  }

  var NOVE_NERO = { body: '#0c0c10', trim: '#f4f4f4', visor: '#ff2a1a' };
  function drawEco(g, a, t) {
    var proxy = {
      style: 'player', colors: NOVE_NERO, x: a.x, y: a.y, aim: a.aim, walk: a.walk, moving: a.moving,
      anim: a.anim, flash: a.flash, weapon: { id: 'knife' }, scale: a.scale || 1, id: a.id,
    };
    // le copie fuori fase: rosso e ciano, come un segnale sporco
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25;
    proxy.x = a.x - 3; A.drawActor(g, proxy, t, {});
    proxy.x = a.x + 3; proxy.y = a.y + 1; A.drawActor(g, proxy, t, {});
    g.restore();
    proxy.x = a.x; proxy.y = a.y;
    if (a.colpo && !a.colpo.fatto) proxy.flash = 0.6;
    A.drawActor(g, proxy, t, {});
    if (Math.random() < 0.08) {
      g.save(); g.fillStyle = 'rgba(255,255,255,0.7)';
      g.fillRect(a.x - 12, a.y - 4 + (Math.random() - 0.5) * 10, 24, 1.5); g.restore();
    }
  }

  // un icosaedro di luce: spigoli bianchi, dentro nero
  var ICO = (function () {
    var f = (1 + Math.sqrt(5)) / 2, v = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]];
    var e = [];
    for (var i = 0; i < 12; i++) for (var j = i + 1; j < 12; j++) {
      var d = Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]);
      if (Math.abs(d - 2) < 0.01) e.push([i, j]);
    }
    return { v: v, e: e };
  })();
  function drawForma(g, a, t) {
    var h = quota(a, t) + 8;
    var R = (a.rad || 22) * 0.62;
    var puls = a.puls ? Math.sin(Math.min(1, a.puls.t / 0.55) * Math.PI / 2) : 0;
    var s = R * (1 + puls * 0.35);
    ombra(g, a.x, a.y, R * 1.6, 0.3);
    g.save(); g.translate(a.x, a.y - h);
    var r1 = (a.rot || 0), r2 = (a.rot || 0) * 0.7 + 0.5;
    var c1 = Math.cos(r1), s1 = Math.sin(r1), c2 = Math.cos(r2), s2 = Math.sin(r2);
    var pv = ICO.v.map(function (p) {
      var x = p[0] * c1 - p[2] * s1, z = p[0] * s1 + p[2] * c1, y = p[1];
      var y2 = y * c2 - z * s2, z2 = y * s2 + z * c2;
      return [x * s * 0.55, y2 * s * 0.55, z2];
    });
    g.fillStyle = 'rgba(0,0,0,0.85)';
    g.beginPath(); g.arc(0, 0, s * 0.95, 0, TAU); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter';
    var gl = g.createRadialGradient(0, 0, s * 0.6, 0, 0, s * 2 + puls * 30);
    gl.addColorStop(0, 'rgba(255,255,255,' + (0.15 + puls * 0.4) + ')'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(0, 0, s * 2 + puls * 30, 0, TAU); g.fill();
    for (var i = 0; i < ICO.e.length; i++) {
      var A1 = pv[ICO.e[i][0]], B1 = pv[ICO.e[i][1]];
      var dep = (A1[2] + B1[2]) / 2;
      g.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.3 * (dep + 1.6) / 3.2) + ')';
      g.lineWidth = dep > 0 ? 1.8 : 0.8;
      g.beginPath(); g.moveTo(A1[0], A1[1]); g.lineTo(B1[0], B1[1]); g.stroke();
    }
    g.restore();
    if (a.flash > 0) { g.globalAlpha = a.flash * 0.7; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); }
    g.restore();
  }

  A.STYLES.drone = { size: 1, body: '#f0ece0', trim: '#d8a830', skin: '#888', head: '#888', screen: true, draw: drawDrone };
  A.STYLES.turibolo = { size: 1, body: '#c8a050', trim: '#e8c060', skin: '#888', head: '#888', screen: true, draw: drawTuribolo };
  A.STYLES.cherubino = { size: 1, body: '#f4ead2', trim: '#e8c060', skin: '#fff', head: '#fff', draw: drawCherubino };
  A.STYLES.ofanim = { size: 1, body: '#e8c060', trim: '#fff0c0', skin: '#fff', head: '#fff', draw: drawOfanim };
  A.STYLES.salmo = { size: 1, body: '#ffe6a0', trim: '#fff', skin: '#fff', head: '#fff', draw: drawSalmo };
  A.STYLES.lume = { size: 1, body: '#fff0c0', trim: '#fff', skin: '#fff', head: '#fff', draw: drawLume };
  A.STYLES.occhietto = { size: 1, body: '#f8efdc', trim: '#c4211c', skin: '#fff', head: '#fff', draw: drawOcchietto };
  A.STYLES.eco = { size: 1, body: '#0c0c10', trim: '#f4f4f4', skin: '#111', head: '#0c0c10', draw: drawEco };
  A.STYLES.forma = { size: 1, body: '#ffffff', trim: '#000', skin: '#fff', head: '#fff', draw: drawForma };

  // il telegrafo dei caricatori a terra (flagellante): linea rossa e bagliore
  function drawTelegrafi(g, w, t) {
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      if (e.dead || e.dying > 0) continue;
      if (e.carica && e.carica.fase === 'prep') {
        var k = e.carica.t / e.carica.prep;
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(255,60,40,' + (0.2 + 0.5 * k) * (Math.sin(t * 30) > 0 ? 1 : 0.6) + ')';
        g.lineWidth = 2 + k * 8;
        g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(e.carica.ang) * 300, e.y + Math.sin(e.carica.ang) * 300); g.stroke();
        g.restore();
      }
      if (e.benedetto > 0) {
        g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(255,216,106,' + 0.6 * Math.min(1, e.benedetto) + ')'; g.lineWidth = 2;
        g.beginPath(); g.arc(e.x, e.y, 16, 0, TAU); g.stroke(); g.restore();
      }
    }
  }

  GK.celesti = {
    ARC: ARC, update: update, muore: muore, evoca: evoca, postoLibero: postoLibero,
    onda: onda, raggio: raggio, colpisci: colpisci, sparaLuce: sparaLuce, muovi: muovi, vai: vai,
    disegnaPericoli: disegnaPericoli, drawTelegrafi: drawTelegrafi, percepisci: percepisci,
  };
  void benedizione;
}(window.GK));
