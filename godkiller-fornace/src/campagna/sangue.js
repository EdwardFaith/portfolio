// ============================================================
// sangue.js — lo smembramento.
// Quando uno muore male, non muore intero: la testa vola, un
// braccio finisce sotto il tavolo, la meta di sopra striscia
// via lasciando la scia. I pezzi volano, rimbalzano sui muri,
// pisciano sangue mentre girano, e quando si fermano vengono
// cotti nella tela dei decal: restano li fino a fine settore.
// I robot perdono olio, viti e lamiera; le margherite petali.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, FX = GK.fx, TAU = U.TAU;
  var A = GK.actors;
  var MAXG = 90;
  var LUCE = { scheggia: 1, piuma: 1, anello: 1, cenere: 1 };

  function colori(style) {
    var st = A.STYLES[style] || A.STYLES.marine;
    return st;
  }

  function pezzo(world, x, y, ang, kind, style, power) {
    if (!world.gibs) world.gibs = [];
    if (world.gibs.length > MAXG) cuoci(world, world.gibs.shift());
    var a = ang + (Math.random() - 0.5) * 1.6;
    var sp = (power || 320) * (0.5 + Math.random() * 0.8);
    world.gibs.push({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 26,
      kind: kind, style: style, t: 0, drip: 0, seed: Math.random(),
    });
  }

  // il pezzo fermo diventa parte del pavimento
  function cuoci(world, gb) {
    var g = world.decalCtx;
    if (!g) return;
    g.save();
    g.translate(gb.x, gb.y);
    disegnaPezzo(g, gb, true);
    g.restore();
  }

  function disegnaPezzo(g, gb, cotto) {
    var st = colori(gb.style);
    var mech = st.screen, flower = st.flower;
    g.rotate(gb.rot);
    var carne = flower ? '#cfc6b8' : '#b8806a';
    var sangue = mech ? '#17130f' : '#7a0f1e';
    if (gb.kind === 'testa') {
      if (mech) {
        g.fillStyle = U.shade(st.body, 0.8); GK.props.roundRect(g, -6, -7, 12, 14, 2); g.fill();
        g.fillStyle = 'rgba(20,30,25,.9)'; g.fillRect(1, -5, 4, 10);
        g.fillStyle = '#ffd98a'; g.fillRect(-7, -1, 2, 2);
      } else if (flower) {
        for (var i = 0; i < 9; i++) { g.save(); g.rotate(i / 9 * TAU); g.fillStyle = i % 3 ? '#e8e2d2' : '#9a1a24'; g.beginPath(); g.ellipse(5.5, 0, 4, 1.7, 0, 0, TAU); g.fill(); g.restore(); }
        g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, 0, 3.2, 0, TAU); g.fill();
      } else {
        g.fillStyle = st.helmet ? st.head : '#c99a76';
        g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.stroke();
        if (st.helmet) { g.fillStyle = U.rgba(st.visor, 0.8); g.fillRect(2, -2.6, 2.4, 5.2); }
        g.fillStyle = sangue; g.beginPath(); g.arc(-4.4, 0, 3, 0, TAU); g.fill();
        g.fillStyle = '#e8d8c8'; g.beginPath(); g.arc(-4.8, 0, 1.1, 0, TAU); g.fill();   // l'osso del collo
      }
    } else if (gb.kind === 'braccio' || gb.kind === 'gamba') {
      var L = gb.kind === 'gamba' ? 15 : 12;
      A.limb(g, 0, 0, L, 0, gb.kind === 'gamba' ? 5 : 4.4, mech ? U.shade(st.body, 0.9) : U.shade(st.body, 0.85), 'rgba(0,0,0,.5)');
      g.fillStyle = mech ? '#2a2a2a' : carne; g.beginPath(); g.arc(L + 2, 0, 2.3, 0, TAU); g.fill();
      g.fillStyle = sangue; g.beginPath(); g.arc(-1.5, 0, 2.6, 0, TAU); g.fill();
      if (!mech) { g.fillStyle = '#ead8c4'; g.fillRect(-3, -0.8, 3, 1.6); }
    } else if (gb.kind === 'busto') {
      g.fillStyle = U.shade(st.body, 0.75);
      g.beginPath(); g.ellipse(0, 0, 8, 6.5, 0, 0, TAU); g.fill();
      g.fillStyle = sangue; g.beginPath(); g.ellipse(-5, 0, 3.5, 5.5, 0, 0, TAU); g.fill();
      if (!mech) { g.strokeStyle = '#d88a8a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -3); g.quadraticCurveTo(-12, 0, -7, 3); g.stroke(); }
    } else if (gb.kind === 'budella') {
      g.strokeStyle = '#b8505a'; g.lineWidth = 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-8, 0); g.bezierCurveTo(-3, -6, 2, 6, 8, -1); g.stroke();
      g.strokeStyle = 'rgba(255,200,200,.35)'; g.lineWidth = 0.8; g.stroke();
    } else if (gb.kind === 'petalo') {
      g.fillStyle = Math.random() < 0.3 ? '#a01a24' : '#ece6d6';
      g.beginPath(); g.ellipse(0, 0, 3.6, 1.5, 0, 0, TAU); g.fill();
    } else if (gb.kind === 'vite') {
      g.fillStyle = '#9a948a'; g.fillRect(-3, -1, 6, 2); g.fillRect(-3, -2, 1.5, 4);
    } else if (gb.kind === 'scheggia') {
      // vetro di vetrata: un triangolo che prende la luce
      g.fillStyle = gb.seed < 0.5 ? 'rgba(255,236,190,0.85)' : 'rgba(170,220,255,0.7)';
      g.beginPath(); g.moveTo(-4, -3); g.lineTo(5, -1); g.lineTo(-1, 4); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.6; g.stroke();
    } else if (gb.kind === 'piuma') {
      g.strokeStyle = 'rgba(255,248,230,0.9)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke();
      g.fillStyle = 'rgba(250,240,220,0.75)';
      g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(0, -4, 6, 0); g.quadraticCurveTo(0, 2, -5, 0); g.fill();
    } else if (gb.kind === 'anello') {
      g.strokeStyle = '#d8a830'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, 0, 4.5, 0, Math.PI * 1.3); g.stroke();
    } else if (gb.kind === 'cenere') {
      g.fillStyle = 'rgba(70,64,58,0.7)';
      g.beginPath(); g.arc(0, 0, 2.4, 0, TAU); g.arc(3, 1, 1.4, 0, TAU); g.fill();
    } else if (gb.kind === 'lamiera') {
      g.fillStyle = U.shade(st.body, 0.9); g.beginPath(); g.moveTo(-6, -4); g.lineTo(6, -2); g.lineTo(4, 5); g.lineTo(-5, 3); g.fill();
      g.strokeStyle = U.rgba(st.trim, 0.6); g.lineWidth = 1; g.stroke();
    }
  }

  function update(world, dt) {
    var list = world.gibs;
    if (!list || !list.length) return;
    var lv = world.level;
    for (var i = list.length - 1; i >= 0; i--) {
      var gb = list[i];
      gb.t += dt;
      var nx = gb.x + gb.vx * dt, ny = gb.y + gb.vy * dt;
      if (lv.isWall(nx, gb.y)) { gb.vx *= -0.4; nx = gb.x; if (world.decalCtx && !colori(gb.style).screen && world.gore) FX.bakePool(world.decalCtx, gb.x, gb.y, 6); }
      if (lv.isWall(gb.x, ny)) { gb.vy *= -0.4; ny = gb.y; }
      gb.x = nx; gb.y = ny;
      var damp = Math.pow(0.06, dt);
      gb.vx *= damp; gb.vy *= damp;
      gb.rot += gb.spin * dt;
      gb.spin *= Math.pow(0.1, dt);
      var v = Math.hypot(gb.vx, gb.vy);
      // la scia: pisciano sangue mentre volano
      gb.drip -= dt;
      if (gb.drip <= 0 && v > 30 && !LUCE[gb.kind] && gb.kind !== 'petalo' && gb.kind !== 'vite') {
        gb.drip = 0.03;
        var mech = colori(gb.style).screen;
        if (world.decalCtx && world.gore) FX.bakeBlood ? FX.bakeBlood(world.decalCtx, gb.x, gb.y, 2 + Math.random() * 2.5, mech ? '#17130f' : '#6d0f1c') : null;
      }
      if (v < 12 && gb.t > 0.25) { cuoci(world, gb); list.splice(i, 1); }
    }
  }

  function draw(g, world) {
    var list = world.gibs;
    if (!list) return;
    for (var i = 0; i < list.length; i++) {
      g.save();
      g.translate(list[i].x, list[i].y);
      disegnaPezzo(g, list[i], false);
      g.restore();
    }
  }

  // ---------------------------------------------- la morte brutta
  var PESANTI = { shotgun: 1, sledge: 1, axe: 1, mace: 1, pala: 1, katana: 1, revolver: 1, minigun: 1, crossbow: 1 };
  var TAGLIO = { knife: 1, katana: 1, axe: 1 };

  function smembra(world, e, ang, how, armaId) {
    var c = world.corpses[world.corpses.length - 1];
    var mech = e.mech, flower = e.flower;
    var forte = how === 'exec' || how === 'boom' || PESANTI[armaId] || e.boss;
    var testo = null, col = '#ff6f94';
    if (e.celeste) { GK.celesti.muore(world, e, ang, how); return; }
    if (how === 'dance') return;

    if (how === 'boom') {
      // esplosione: a pezzi
      pezzo(world, e.x, e.y, ang, 'testa', e.style, 420);
      pezzo(world, e.x, e.y, ang + 1, 'braccio', e.style, 380);
      pezzo(world, e.x, e.y, ang - 1, 'braccio', e.style, 380);
      pezzo(world, e.x, e.y, ang + 2.4, 'gamba', e.style, 300);
      pezzo(world, e.x, e.y, ang - 2.4, 'gamba', e.style, 300);
      if (!mech) for (var b = 0; b < 3; b++) pezzo(world, e.x, e.y, Math.random() * TAU, 'budella', e.style, 260);
      if (c) c.gone = true;
      testo = mech ? 'IN PEZZI' : 'ESPLOSO';
    } else if (how === 'exec') {
      var tagli = TAGLIO[armaId];
      var r = Math.random();
      if (flower) {
        for (var p = 0; p < 14; p++) pezzo(world, e.x, e.y, Math.random() * TAU, 'petalo', e.style, 220);
        pezzo(world, e.x, e.y, ang, 'testa', e.style, 260);
        if (c) c.headless = true;
        testo = 'SFIORITA';
      } else if (mech) {
        pezzo(world, e.x, e.y, ang, 'testa', e.style, 330);
        for (var s = 0; s < 6; s++) pezzo(world, e.x, e.y, Math.random() * TAU, s % 2 ? 'vite' : 'lamiera', e.style, 260);
        if (c) c.headless = true;
        testo = 'SPENTO';
      } else if ((tagli && r < 0.5) || r < 0.25) {
        // in due
        pezzo(world, e.x, e.y, ang, 'busto', e.style, 240);
        for (var bb = 0; bb < 2; bb++) pezzo(world, e.x, e.y, ang + (Math.random() - 0.5), 'budella', e.style, 200);
        if (c) c.half = true;
        testo = 'TAGLIATO IN DUE';
      } else if (tagli || r < 0.7) {
        pezzo(world, e.x, e.y, ang + (Math.random() - 0.5) * 0.6, 'testa', e.style, 360);
        if (c) c.headless = true;
        testo = 'DECAPITATO';
      } else {
        if (c) { c.crushed = true; }
        pezzo(world, e.x, e.y, ang, 'braccio', e.style, 260);
        testo = armaId === 'fist' ? 'CRANIO SFONDATO' : 'MACELLATO';
      }
      if (world.decalCtx && world.gore && !mech) {
        // lo spruzzo arriva lontano, sul muro
        for (var k = 0; k < 6; k++) {
          var d = 20 + Math.random() * 70;
          FX.bakePool(world.decalCtx, e.x + Math.cos(ang) * d, e.y + Math.sin(ang) * d, 5 + Math.random() * 9);
        }
      }
    } else if (forte) {
      var q = Math.random();
      if (flower) { for (var p2 = 0; p2 < 9; p2++) pezzo(world, e.x, e.y, ang, 'petalo', e.style, 260); if (q < 0.5) { pezzo(world, e.x, e.y, ang, 'testa', e.style, 300); if (c) c.headless = true; } }
      else if (mech) { for (var s2 = 0; s2 < 4; s2++) pezzo(world, e.x, e.y, ang, s2 % 2 ? 'vite' : 'lamiera', e.style, 300); if (q < 0.4) { pezzo(world, e.x, e.y, ang, 'testa', e.style, 360); if (c) c.headless = true; } }
      else if (q < 0.35) { pezzo(world, e.x, e.y, ang, 'testa', e.style, 400); if (c) c.headless = true; testo = 'DECAPITATO'; }
      else if (q < 0.7) { pezzo(world, e.x, e.y, ang + 0.6, 'braccio', e.style, 340); if (c) c.noArm = true; testo = 'MUTILATO'; }
      else { pezzo(world, e.x, e.y, ang, 'budella', e.style, 260); pezzo(world, e.x, e.y, ang, 'gamba', e.style, 300); if (c) c.noLeg = true; testo = 'SVENTRATO'; }
    } else if (flower) {
      for (var p3 = 0; p3 < 5; p3++) pezzo(world, e.x, e.y, ang, 'petalo', e.style, 200);
    }
    if (testo) FX.text(world, e.x, e.y - 30, testo, mech ? '#ffd98a' : col);
    if (forte && GK.main && GK.main.glitch) GK.main.glitch(how === 'exec' ? 0.6 : 0.35);
  }

  // ----------------------------------------------- i cadaveri
  function drawCorpse(g, c, t) {
    if (c.gone) return;
    var st = A.STYLES[c.style] || A.STYLES.marine;
    var s = st.size * (c.scale || 1);
    var mech = st.screen, flower = st.flower;
    g.save();
    g.translate(c.x, c.y);
    g.rotate(c.angle);
    g.scale(s, s);
    if (!mech) {
      g.save(); g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(80,6,16,0.2)'; g.beginPath(); g.ellipse(0, 0, 21, 14, 0, 0, TAU); g.fill();
      g.restore();
    }
    var col = U.shade(st.body, 0.78);
    var edge = 'rgba(0,0,0,0.45)';
    if (!c.half) {
      if (!c.noLeg) A.limb(g, -2, -4, -13, -9, 4.8, U.shade(col, 0.8), edge);
      A.limb(g, -2, 4, -13, 8, 4.8, U.shade(col, 0.8), edge);
    }
    if (!c.noArm) A.limb(g, 2, -5, 12, -10, 4.4, col, edge);
    A.limb(g, 2, 5, 13, 8, 4.4, col, edge);
    g.fillStyle = col;
    if (c.half) {
      g.beginPath(); g.ellipse(2, 0, 7, 8, 0.2, 0, TAU); g.fill();
      g.fillStyle = mech ? '#17130f' : '#7a0f1e'; g.beginPath(); g.ellipse(-4, 0, 3, 7, 0, 0, TAU); g.fill();
      if (!mech) { g.strokeStyle = '#c86a6a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-5, -4); g.bezierCurveTo(-14, -6, -12, 4, -20, 3); g.stroke(); }
    } else {
      g.beginPath(); g.ellipse(0, 0, 9.6, 8, 0.2, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.stroke();
    }
    if (c.headless) {
      g.fillStyle = mech ? '#2a2a2a' : '#7a0f1e'; g.beginPath(); g.arc(8, 1.5, 3.4, 0, TAU); g.fill();
      if (!mech) { g.fillStyle = '#ead8c4'; g.beginPath(); g.arc(8.4, 1.5, 1.1, 0, TAU); g.fill(); }
      else { g.strokeStyle = '#ffd98a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(8, 1); g.lineTo(12 + Math.sin(t * 20) * 2, -1); g.stroke(); }
    } else if (flower) {
      for (var i = 0; i < 9; i++) { g.save(); g.translate(8, 2); g.rotate(i / 9 * TAU); g.fillStyle = '#dcd4c2'; g.beginPath(); g.ellipse(5, 0, 3.6, 1.5, 0, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = '#c8a020'; g.beginPath(); g.arc(8, 2, 3, 0, TAU); g.fill();
    } else if (mech) {
      g.fillStyle = U.shade(st.body, 0.7); g.fillRect(3, -4, 10, 12);
      g.fillStyle = Math.random() < 0.1 ? '#9affc8' : '#111'; g.fillRect(8, -2, 3, 8);
    } else {
      g.fillStyle = c.crushed ? '#5a0a14' : U.shade(st.head, 0.9);
      g.beginPath(); g.arc(7.5, 2.5, c.crushed ? 6.6 : 5.4, 0, TAU); g.fill();
      if (c.crushed) { g.fillStyle = '#d8b8a8'; g.beginPath(); g.arc(9, 1, 1.4, 0, TAU); g.arc(6, 4, 1, 0, TAU); g.fill(); }
      g.fillStyle = 'rgba(130,12,24,0.75)';
      g.beginPath(); g.arc(4, 0, 3.4, 0, TAU); g.fill();
    }
    g.restore();
  }
  A.drawCorpse = drawCorpse;

  GK.sangue = { smembra: smembra, update: update, draw: draw, pezzo: pezzo };
}(window.GK));
