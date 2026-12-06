// ============================================================
// livello.js — dalla mappa disegnata a mano al livello che il
// motore conosce (lo stesso formato del generatore di
// GODKILLER II): piastrelle con punti vita, porte, vetrate,
// arredi, luci, sirene, nemici con le loro ronde.
// In piu: i CANCELLI a carta, che finche sono chiusi sono
// cemento armato (bloccano passi, colpi e sguardi).
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util;
  var TILE = GK.gen.TILE;
  var clamp = U.clamp;

  var SIZE = {
    crate: [28, 28, 5], barrel: [26, 26, 3], desk: [54, 26, 6], table: [44, 24, 5],
    locker: [22, 34, 7], monitor: [22, 16, 2], plant: [24, 24, 3], rack: [42, 20, 5],
    cot: [40, 22, 4], hook: [44, 24, 5], pillar: [26, 26, 40], candelabra: [16, 16, 3],
    brazier: [20, 20, 3], altar: [62, 34, 14], pew: [56, 18, 6],
  };

  function px(t) { return t * TILE + TILE / 2; }

  /* Ogni missione ha la sua aria: lo stesso fronte, ma un'altra ora,
     un'altra ruggine, un'altra luce. [colore verso cui tirare, quanto,
     motivo del pavimento dei corridoi] */
  var VARIANTI = {
    c1: null,                                  // il tramonto al confine
    c2: ['#6a3a22', 0.3, 'plate'],             // ruggine del deposito
    s1: ['#22303e', 0.4, 'grid'],              // la notte fredda
    c3: null,                                  // il macello
    c4: ['#8fa898', 0.3, 'tile'],              // le piastrelle verdi dell'ospedale
    s2: ['#3a1414', 0.45, 'cross'],            // la cripta
    c5: null,                                  // la flotta
    c6: ['#5a7aa8', 0.3, 'grid'],              // il ponte blu
    s3: ['#2a3038', 0.45, 'plate'],            // la stiva al buio
    c7: null,                                  // i cori d'oro
    c8: ['#a87080', 0.3, 'cross'],             // il coro rosa
    s4: ['#262c58', 0.4, 'tile'],              // il coro di notte
    c9: null,                                  // oltre il cielo
    c10: ['#8a2018', 0.25, 'grid'],            // la fine
  };
  function hexMix(a, b, t) {
    function h(x) { var c = String(x).replace('#', ''); var n = parseInt(c, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    var A = h(a), B = h(b), o = '#';
    for (var i = 0; i < 3; i++) o += ('0' + Math.round(A[i] + (B[i] - A[i]) * t).toString(16)).slice(-2);
    return o;
  }
  function variante(pal, id) {
    var v = VARIANTI[id];
    if (!v) return pal;
    var o = {};
    for (var k in pal) o[k] = pal[k];
    ['floor', 'floor2', 'floor3', 'grout', 'wallTop', 'wallTop2', 'wallFace'].forEach(function (k) { o[k] = hexMix(pal[k], v[0], v[1]); });
    o.ambient = hexMix(pal.ambient, v[0], v[1] * 0.5);
    if (v[2]) o.pattern = v[2];
    return o;
  }

  function costruisci(m) {
    var W = m.W, H = m.H;
    var tiles = new Uint8Array(W * H);
    var palette = GK.gen.PALETTES[0];
    for (var pi = 0; pi < GK.gen.PALETTES.length; pi++) if (GK.gen.PALETTES[pi].id === m.palette) palette = GK.gen.PALETTES[pi];
    palette = variante(palette, m.id);
    var rng = U.mulberry32(U.hashSeed('fornace-' + m.id));

    var level = {
      seedText: 'fornace-' + m.id, W: W, H: H, TILE: TILE, tiles: tiles,
      palette: palette, tier: m.id - 1, slot: 0, mods: [], dark: false,
      enemyHpBonus: 0, enemySpeedMul: 1, enemyVisionMul: 1, bossHpMul: 1,
      wallDirty: [], wallBroken: 0,
      rooms: [], doors: [], glass: [], props: [], lights: [], alarms: [],
      enemySpawns: [], groundWeapons: [],
      spawn: { x: px(m.spawn.x), y: px(m.spawn.y) },
      extract: { x: -9999, y: -9999 }, bossSpawn: { x: 0, y: 0 }, bossRoom: 0,
      pw: W * TILE, ph: H * TILE,
      gates: [], hard: new Uint8Array(W * H),
      mappa: m,
    };

    var cell = function (x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 'X' : m.g[y][x]; };
    var solidCh = function (ch) { return ch === 'X' || ch === '#' || (ch >= '1' && ch <= '9'); };

    // ---------------- piastrelle ----------------
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var ch = m.g[y][x];
      var i = y * W + x;
      tiles[i] = solidCh(ch) ? 1 : 0;
      if (ch === 'X' || (ch >= '1' && ch <= '9')) level.hard[i] = 1;
    }

    // ---------------- porte, vetrate, cancelli (a gruppi) ----------------
    var seen = new Uint8Array(W * H);
    for (var gy = 0; gy < H; gy++) for (var gx = 0; gx < W; gx++) {
      var c0 = m.g[gy][gx];
      if (seen[gy * W + gx]) continue;
      if (c0 !== 'D' && c0 !== 'g' && !(c0 >= '1' && c0 <= '9')) continue;
      if (c0 >= '1' && c0 <= '9') {
        // cancello: rettangolo di caselle uguali
        var gw = 0, gh = 0;
        while (cell(gx + gw, gy) === c0) gw++;
        while (cell(gx, gy + gh) === c0) gh++;
        var cells = [];
        for (var yy = gy; yy < gy + gh; yy++) for (var xx = gx; xx < gx + gw; xx++) { seen[yy * W + xx] = 1; cells.push(yy * W + xx); }
        level.gates.push({
          livello: Number(c0), cells: cells, tx: gx, ty: gy, tw: gw, th: gh,
          x: (gx + gw / 2) * TILE, y: (gy + gh / 2) * TILE,
          vert: gh > gw, open: 0, aperto: false, negato: 0,
        });
        continue;
      }
      // fila orizzontale o colonna verticale?
      var horiz = cell(gx + 1, gy) === c0 || (cell(gx, gy + 1) !== c0 && solidCh(cell(gx - 1, gy)) && solidCh(cell(gx + 1, gy)));
      var n = 0;
      while (cell(horiz ? gx + n : gx, horiz ? gy : gy + n) === c0) { seen[(horiz ? gy : gy + n) * W + (horiz ? gx + n : gx)] = 1; n++; }
      if (c0 === 'D') {
        var d = {
          hx: horiz ? gx * TILE : px(gx), hy: horiz ? px(gy) : gy * TILE,
          len: n * TILE - 2, base: horiz ? 0 : Math.PI / 2,
          swing: (rng() < 0.5 ? 1 : -1) * (Math.PI / 2 + 0.25),
          open: 0, target: 0, hp: 5, broken: false, room: 0, t: rng() * 6,
        };
        level.doors.push(d);
      } else {
        level.glass.push({
          ax: horiz ? gx * TILE : px(gx), ay: horiz ? px(gy) : gy * TILE,
          bx: horiz ? (gx + n) * TILE : px(gx), by: horiz ? px(gy) : (gy + n) * TILE,
          hp: 3, broken: false, room: 0, shards: null,
        });
      }
    }

    // ---------------- stanze: regioni di pavimento ----------------
    var region = new Int16Array(W * H).fill(-1);
    var rid = 0;
    for (var ry = 0; ry < H; ry++) for (var rx = 0; rx < W; rx++) {
      var ri = ry * W + rx;
      if (tiles[ri] || region[ri] >= 0 || m.g[ry][rx] === 'D' || m.g[ry][rx] === 'g') continue;
      var stack = [ri], minx = rx, maxx = rx, miny = ry, maxy = ry, area = 0;
      region[ri] = rid;
      while (stack.length) {
        var q = stack.pop(); area++;
        var qx = q % W, qy = (q / W) | 0;
        if (qx < minx) minx = qx; if (qx > maxx) maxx = qx;
        if (qy < miny) miny = qy; if (qy > maxy) maxy = qy;
        var nb = [q - 1, q + 1, q - W, q + W];
        for (var k = 0; k < 4; k++) {
          var nq = nb[k];
          if (nq < 0 || nq >= W * H || tiles[nq] || region[nq] >= 0) continue;
          var nch = m.g[(nq / W) | 0][nq % W];
          if (nch === 'D' || nch === 'g') continue;
          region[nq] = rid; stack.push(nq);
        }
      }
      var room = {
        id: rid, x: minx, y: miny, w: maxx - minx + 1, h: maxy - miny + 1,
        cx: Math.floor((minx + maxx) / 2), cy: Math.floor((miny + maxy) / 2),
        area: area, theme: 'storage',
      };
      for (var ti = 0; ti < m.temi.length; ti++) {
        var tm = m.temi[ti];
        if (room.cx >= tm.x && room.cx < tm.x + tm.w && room.cy >= tm.y && room.cy < tm.y + tm.h) room.theme = tm.tema;
      }
      level.rooms.push(room);
      rid++;
    }
    level.region = region;

    // ---------------- arredi ----------------
    function addProp(type, x, y, extra) {
      var sz = SIZE[type] || [24, 24, 4];
      var w = sz[0], h = sz[1];
      if (extra && extra.w) { w = extra.w; h = extra.h; }
      var prop = {
        type: type, x: x, y: y, w: w, h: h, solid: true,
        hp: sz[2], maxHp: sz[2], dead: false, shake: 0, angle: 0,
        seed: Math.floor(rng() * 1000),
      };
      if (type === 'barrel') prop.explosive = true;
      if (type === 'candelabra') prop.lightR = 140;
      if (type === 'brazier') prop.lightR = 170;
      if (type === 'monitor') { prop.lightR = 90; prop.lightColor = palette.neon2; }
      if (extra) for (var k2 in extra) prop[k2] = extra[k2];
      prop.maxHp = prop.hp;
      level.props.push(prop);
      return prop;
    }
    for (var ai = 0; ai < m.arredi.length; ai++) {
      var ar = m.arredi[ai];
      var T = GK.arredi && GK.arredi.TIPI[ar.tipo];
      if (T) {
        var ex = { w: T.w, h: T.h, hp: T.hp, solid: T.solid, custom: true, explosive: !!T.explosive, indistruttibile: !!T.indistruttibile };
        if (T.luce) { ex.lightR = T.luce; ex.lightColor = T.col; }
        for (var ak in ar) if (ak !== 'x' && ak !== 'y' && ak !== 'tipo') ex[ak] = ar[ak];
        addProp(ar.tipo, px(ar.x), px(ar.y), ex);
      } else addProp(ar.tipo, px(ar.x), px(ar.y), null);
    }
    level.addProp = addProp;

    // ---------------- luci e sirene ----------------
    for (var li = 0; li < level.rooms.length; li++) {
      var r = level.rooms[li];
      // una luce ogni 9 piastrelle, nei punti di pavimento
      var stepX = Math.max(1, Math.ceil(r.w / 9)), stepY = Math.max(1, Math.ceil(r.h / 9));
      for (var sy = 0; sy < stepY; sy++) for (var sx = 0; sx < stepX; sx++) {
        var lx = r.x + Math.floor((sx + 0.5) * r.w / stepX);
        var ly = r.y + Math.floor((sy + 0.5) * r.h / stepY);
        if (region[ly * W + lx] !== r.id) continue;
        level.lights.push({
          x: px(lx), y: px(ly), r: 210 + Math.min(10, Math.max(r.w / stepX, r.h / stepY)) * 14,
          color: rng() < 0.25 ? palette.neon2 : palette.light,
          power: 0.7 + rng() * 0.3, flicker: rng() < 0.3 ? 0.4 : 0.07, kind: 'room',
        });
      }
      level.alarms.push({ x: px(r.x + 1), y: px(r.y + 1), phase: rng() * U.TAU, room: r.id });
      if (r.area > 90) level.alarms.push({ x: px(r.x + r.w - 2), y: px(r.y + r.h - 2), phase: rng() * U.TAU, room: r.id });
      if (rng() < 0.5) {
        level.lights.push({ x: r.x * TILE + 4, y: px(r.y + Math.floor(r.h / 2)), r: 90, color: palette.neon, power: 0.8, flicker: 0.5, kind: 'neon' });
      }
    }
    for (var pl = 0; pl < level.props.length; pl++) {
      var pr = level.props[pl];
      if (!pr.lightR) continue;
      pr.light = { x: pr.x, y: pr.y, r: pr.lightR, color: pr.lightColor || palette.light, power: 0.75, flicker: 0.35, kind: 'prop', prop: pr };
      level.lights.push(pr.light);
    }

    // ---------------- muri che si rompono ----------------
    /* Anche il cemento (X) ora si rompe: la mappa si scava. Restano
       di cemento armato solo il bordo, i cancelli a carta e le pareti
       delle zone che all'inizio non si raggiungono (dietro un cancello
       o aperte dal copione): se no le si aggirerebbe scavando. Le
       pareti '#' disegnate apposta si rompono sempre, come prima. */
    var raggiunto = new Uint8Array(W * H);
    var coda = [clamp(m.spawn.y, 0, H - 1) * W + clamp(m.spawn.x, 0, W - 1)];
    raggiunto[coda[0]] = 1;
    while (coda.length) {
      var cq = coda.pop(), cqx = cq % W;
      var vic = [cqx > 0 ? cq - 1 : -1, cqx < W - 1 ? cq + 1 : -1, cq - W, cq + W];
      for (var cv = 0; cv < 4; cv++) {
        var nv = vic[cv];
        if (nv < 0 || nv >= W * H || raggiunto[nv] || tiles[nv]) continue;
        raggiunto[nv] = 1; coda.push(nv);
      }
    }
    var chiuso = new Uint8Array(W * H);   // pavimento che non si raggiunge
    for (var ci = 0; ci < W * H; ci++) if (!tiles[ci] && !raggiunto[ci]) chiuso[ci] = 1;
    var cancello = new Uint8Array(W * H);
    level.gates.forEach(function (gt) { gt.cells.forEach(function (c) { cancello[c] = 1; }); });
    function vicino(arr, x0, y0, r) {
      for (var yy = y0 - r; yy <= y0 + r; yy++) for (var xx = x0 - r; xx <= x0 + r; xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        if (arr[yy * W + xx]) return true;
      }
      return false;
    }
    var wallHp = new Int16Array(W * H), wallMax = new Int16Array(W * H);
    level.armato = new Uint8Array(W * H);
    for (var wy = 0; wy < H; wy++) for (var wx = 0; wx < W; wx++) {
      var wi = wy * W + wx;
      if (tiles[wi] !== 1) continue;
      var bordo = wx === 0 || wy === 0 || wx === W - 1 || wy === H - 1;
      if (bordo || cancello[wi] || (m.g[wy][wx] !== '#' && (vicino(cancello, wx, wy, 2) || vicino(chiuso, wx, wy, 2)))) {
        wallHp[wi] = -1; wallMax[wi] = -1;
        if (!bordo && !cancello[wi]) level.armato[wi] = 1;
        continue;
      }
      // la parete sottile cede prima del cemento pieno
      var hpW = m.g[wy][wx] === '#' ? 6 : vicino(raggiunto, wx, wy, 1) ? 8 : 10;
      wallHp[wi] = hpW; wallMax[wi] = hpW;
    }
    level.wallHp = wallHp; level.wallMax = wallMax; level.border = 1;

    level.wallAt = function (x, y) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return null;
      var i2 = ty * W + tx;
      if (tiles[i2] !== 1) return null;
      return { tx: tx, ty: ty, i: i2, hp: wallHp[i2], max: wallMax[i2], hard: wallHp[i2] < 0, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
    };
    level.damageWall = function (x, y, dmg) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return { hit: false };
      var i2 = ty * W + tx;
      if (tiles[i2] !== 1) return { hit: false };
      var cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
      if (wallHp[i2] < 0) return { hit: true, hard: true, tx: tx, ty: ty, x: cx, y: cy };
      var next = wallHp[i2] - Math.max(0, dmg || 0);
      wallHp[i2] = next;
      if (next <= 0) {
        tiles[i2] = 0; wallHp[i2] = 0; level.wallBroken++;
        level.wallDirty.push({ tx: tx, ty: ty });
        return { hit: true, broke: true, tx: tx, ty: ty, x: cx, y: cy, max: wallMax[i2] };
      }
      level.wallDirty.push({ tx: tx, ty: ty, crackOnly: true });
      return { hit: true, tx: tx, ty: ty, x: cx, y: cy, hp: next, max: wallMax[i2] };
    };
    level.tileAt = function (x, y) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return 1;
      return tiles[ty * W + tx];
    };
    level.isWall = function (x, y) { return level.tileAt(x, y) === 1; };
    level.roomAt = function (x, y) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return null;
      var rr = region[ty * W + tx];
      return rr >= 0 ? level.rooms[rr] : null;
    };
    level.blockedAt = function (x, y, rad0) {
      var rad = rad0 == null ? 10 : rad0;
      var tx0 = Math.floor((x - rad) / TILE), tx1 = Math.floor((x + rad) / TILE);
      var ty0 = Math.floor((y - rad) / TILE), ty1 = Math.floor((y + rad) / TILE);
      for (var ty = ty0; ty <= ty1; ty++) for (var tx = tx0; tx <= tx1; tx++) {
        if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true;
        if (tiles[ty * W + tx] !== 1) continue;
        var nx = clamp(x, tx * TILE, (tx + 1) * TILE), ny = clamp(y, ty * TILE, (ty + 1) * TILE);
        if ((nx - x) * (nx - x) + (ny - y) * (ny - y) < rad * rad) return true;
      }
      for (var i3 = 0; i3 < level.props.length; i3++) {
        var p = level.props[i3];
        if (!p.solid || p.dead) continue;
        var cx2 = clamp(x, p.x - p.w / 2, p.x + p.w / 2), cy2 = clamp(y, p.y - p.h / 2, p.y + p.h / 2);
        if ((cx2 - x) * (cx2 - x) + (cy2 - y) * (cy2 - y) < rad * rad) return true;
      }
      for (var j = 0; j < level.doors.length; j++) {
        var dd = level.doors[j];
        if (dd.broken || dd.open > 0.45) continue;
        var seg = GK.gen.doorSegment(dd);
        if (U.segmentDist(x, y, seg.ax, seg.ay, seg.bx, seg.by) < rad + 3) return true;
      }
      for (var k3 = 0; k3 < level.glass.length; k3++) {
        var gm = level.glass[k3];
        if (gm.broken) continue;
        if (U.segmentDist(x, y, gm.ax, gm.ay, gm.bx, gm.by) < rad + 2) return true;
      }
      return false;
    };
    level.freeSpot = function (x, y, rad) {
      if (level.isWall(x, y)) return false;
      return !level.blockedAt(x, y, rad == null ? 12 : rad);
    };
    level.apriCancello = function (gt) {
      if (gt.aperto) return;
      gt.aperto = true;
      for (var c = 0; c < gt.cells.length; c++) {
        var ci2 = gt.cells[c];
        tiles[ci2] = 0; wallHp[ci2] = 0;
        level.wallDirty.push({ tx: ci2 % W, ty: (ci2 / W) | 0 });
      }
    };

    // ---------------- il vuoto: oltre il cielo il pavimento cede ----------------
    // 0 pavimento, 2 crepato (avviso), 1 vuoto. vT = tempo che manca al prossimo stato.
    var vuoto = new Uint8Array(W * H), vT = new Float32Array(W * H), vD = new Float32Array(W * H);
    level.vuoto = vuoto;
    level.vuotiAttivi = false;
    (m.vuoti || []).forEach(function (r) {
      for (var yy = r[1]; yy < r[1] + r[3]; yy++) for (var xx = r[0]; xx < r[0] + r[2]; xx++) {
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        vuoto[yy * W + xx] = 1; vT[yy * W + xx] = -1;
      }
    });
    function vuotoTile(x, y) {
      var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return false;
      return vuoto[ty * W + tx] === 1;
    }
    level.vuotoAt = function (x, y, r) {
      r = r || 0;
      return vuotoTile(x, y) || vuotoTile(x - r, y) || vuotoTile(x + r, y) || vuotoTile(x, y - r) || vuotoTile(x, y + r);
    };
    // crepa: fn(cx, cy) sceglie le piastrelle; pre = secondi di avviso; dur = quanto resta vuoto (Infinity = per sempre)
    level.crepa = function (fn, pre, dur) {
      for (var i = 0; i < W * H; i++) {
        if (tiles[i] || vuoto[i] || region[i] < 0) continue;
        var cx = (i % W) * TILE + TILE / 2, cy = ((i / W) | 0) * TILE + TILE / 2;
        if (!fn(cx, cy, i % W, (i / W) | 0)) continue;
        vuoto[i] = 2; vT[i] = pre; vD[i] = dur;
        level.vuotiAttivi = true;
      }
    };
    function salvo(x, y) {
      for (var rr = 1; rr < 12; rr++) for (var k = 0; k < 16; k++) {
        var a = k / 16 * U.TAU, nx = x + Math.cos(a) * rr * TILE * 0.7, ny = y + Math.sin(a) * rr * TILE * 0.7;
        var tx = Math.floor(nx / TILE), ty = Math.floor(ny / TILE);
        if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) continue;
        var i2 = ty * W + tx;
        if (!tiles[i2] && vuoto[i2] === 0 && !level.blockedAt(nx, ny, 12)) return { x: nx, y: ny };
      }
      return null;
    }
    level.aggiornaVuoti = function (dt, world) {
      if (!level.vuotiAttivi) return;
      var ancora = false;
      for (var i = 0; i < W * H; i++) {
        var v = vuoto[i];
        if (!v || vT[i] < 0) continue;
        ancora = true;
        vT[i] -= dt;
        if (vT[i] > 0) continue;
        var cx = (i % W) * TILE + TILE / 2, cy = ((i / W) | 0) * TILE + TILE / 2;
        if (v === 2) {
          vuoto[i] = 1; vT[i] = vD[i] === Infinity ? -1 : vD[i];
          if (world) {
            var p = world.player;
            if (!p.dead && level.vuotoAt(p.x, p.y, 6)) {
              GK.player.hurtPlayer(p, 2, 0, world.events);
              world.hitFx = 1; world.shake = Math.min(26, world.shake + 10);
              GK.fx.text(world, p.x, p.y - 24, 'CADI', '#ffffff');
              var s = salvo(p.x, p.y); if (s) { p.x = s.x; p.y = s.y; }
              p.invuln = Math.max(p.invuln, 1);
            }
            for (var ei = 0; ei < world.enemies.length; ei++) {
              var en = world.enemies[ei];
              if (en.dead || en.dying > 0 || en.vola || en.boss) continue;
              if (level.vuotoAt(en.x, en.y, 4)) { en.hp = 0; en.dying = 0.2; en.dyingMax = 0.2; en.killHow = 'boom'; en.deathAngle = 0; }
            }
            if (Math.random() < 0.15) GK.fx.debris(world, cx, cy, Math.random() * 6, 3, '#ffffff');
          }
        } else { vuoto[i] = 0; vT[i] = 0; }
      }
      level.vuotiAttivi = ancora;
    };
    level.disegnaVuoti = function (g, t, cam, vw, vh) {
      var tx0 = Math.max(0, Math.floor(cam.x / TILE)), ty0 = Math.max(0, Math.floor(cam.y / TILE));
      var tx1 = Math.min(W - 1, Math.ceil((cam.x + vw) / TILE)), ty1 = Math.min(H - 1, Math.ceil((cam.y + vh) / TILE));
      for (var ty = ty0; ty <= ty1; ty++) for (var tx = tx0; tx <= tx1; tx++) {
        var i = ty * W + tx, v = vuoto[i];
        if (!v) continue;
        var x = tx * TILE, y = ty * TILE;
        if (v === 1) {
          // il nero dietro al pavimento: puntini fermi, e ogni tanto un occhio
          g.fillStyle = '#000';
          g.fillRect(x, y, TILE + 0.5, TILE + 0.5);
          var h = (tx * 73856093) ^ (ty * 19349663);
          g.fillStyle = 'rgba(255,255,255,0.5)';
          g.fillRect(x + (h & 31), y + ((h >> 5) & 31), 1, 1);
          g.fillRect(x + ((h >> 10) & 31), y + ((h >> 15) & 31), 1, 1);
          if ((h & 255) < 6) GK.occhio.disegna(g, x + TILE / 2, y + TILE / 2, 6, { apertura: 0.4 + 0.4 * Math.sin(t + h), t: t, raggi: 0, anello: false });
        } else {
          var k = 1 - Math.max(0, vT[i]) / 1.6;
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.fillStyle = 'rgba(255,60,40,' + (0.08 + 0.25 * k * (0.6 + 0.4 * Math.sin(t * 20))) + ')';
          g.fillRect(x, y, TILE, TILE);
          g.strokeStyle = 'rgba(255,255,255,' + (0.3 + 0.6 * k) + ')';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x + 4, y + 6); g.lineTo(x + 14, y + 15); g.lineTo(x + 11, y + 27);
          g.moveTo(x + 14, y + 15); g.lineTo(x + 28, y + 11);
          g.stroke();
          g.restore();
        }
      }
    };

    // ---------------- nemici ----------------
    for (var ni = 0; ni < m.nemici.length; ni++) {
      var ne = m.nemici[ni];
      var patrol = (ne.patrol || []).map(function (pt) { return { x: px(pt[0]), y: px(pt[1]) }; });
      // tutto il resto passa al nemico cosi com'e (via e arena in piastrelle diventano pixel)
      var extra = null;
      for (var nk in ne) {
        if (/^(x|y|tipo|patrol|angle|sleep|drop|tag|boss)$/.test(nk)) continue;
        extra = extra || {};
        if (nk === 'via') extra.via = ne.via.map(function (pt) { return { x: px(pt[0]), y: px(pt[1]) }; });
        else if (nk === 'arena') extra.arena = { x0: ne.arena[0] * TILE, y0: ne.arena[1] * TILE, x1: (ne.arena[0] + ne.arena[2]) * TILE, y1: (ne.arena[1] + ne.arena[3]) * TILE };
        else extra[nk] = ne[nk];
      }
      level.enemySpawns.push({
        extra: extra,
        x: px(ne.x), y: px(ne.y), archetype: ne.tipo,
        angle: ne.angle != null ? ne.angle : rng() * U.TAU,
        patrol: patrol, sleep: !!ne.sleep, drop: ne.drop || null, tag: ne.tag || null,
        boss: !!ne.boss,
      });
    }
    for (var gwi = 0; gwi < m.armi.length; gwi++) {
      level.groundWeapons.push({ id: m.armi[gwi].id, x: px(m.armi[gwi].x), y: px(m.armi[gwi].y) });
    }
    level.enemyCount = level.enemySpawns.length;
    return level;
  }

  GK.livello = { costruisci: costruisci, px: px };
}(window.GK));
