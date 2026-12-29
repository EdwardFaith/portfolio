// ============================================================
// terrain.js — il livello dipinto una volta su tele fuori schermo
// (pavimento, muri estrusi, occlusione ambientale) e ridipinto
// solo nelle piastrelle che cambiano quando un muro cade.
// Niente pixel art: gradienti, bordi morbidi, luce dall'alto.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util;
  var TILE = GK.gen.TILE;
  var FACE = 11;          // spessore apparente del muro
  var clamp = U.clamp;

  // --------------------------------------------- grana riusabile
  var grainCache = null;
  function grain() {
    if (grainCache) return grainCache;
    var L = U.layer(160, 160);
    var img = L.ctx.createImageData(160, 160);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.random();
      var c = v < 0.5 ? 0 : 255;
      img.data[i] = c; img.data[i + 1] = c; img.data[i + 2] = c;
      img.data[i + 3] = Math.floor(Math.abs(v - 0.5) * 60);
    }
    L.ctx.putImageData(img, 0, 0);
    grainCache = L.cv;
    return grainCache;
  }

  // =========================================================
  // MATERIALI — piccole tessere (16..64 px) che si ripetono: ogni
  // stanza ha il suo pavimento, ogni fronte il suo muro. Le tessere
  // sono minuscole, quindi non pesano sulla memoria del telefono.
  // =========================================================
  function hex(h) {
    var c = String(h || '#000').replace('#', '');
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    var n = parseInt(c, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var A = hex(a), B = hex(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }
  function tessera(w, h, seme, fn) {
    var L = U.layer(w, h);
    fn(L.ctx, U.mulberry32(seme), w, h);
    return L.cv;
  }

  // ---- pavimenti
  var PAVIMENTI = {
    // lastre di cemento gettato: fughe, fori dei casseri
    lastre: function (pal) {
      return tessera(64, 64, 11, function (g, r) {
        for (var i = 0; i < 4; i++) {
          var x = (i % 2) * 32, y = (i >> 1) * 32;
          g.fillStyle = mix(pal.floor2, pal.floor3, r() * 0.6);
          g.fillRect(x, y, 32, 32);
          g.fillStyle = 'rgba(0,0,0,0.35)';
          g.fillRect(x + 31, y, 1, 32); g.fillRect(x, y + 31, 32, 1);
          g.fillStyle = 'rgba(255,255,255,0.05)';
          g.fillRect(x, y, 31, 1); g.fillRect(x, y, 1, 31);
        }
        g.fillStyle = 'rgba(0,0,0,0.4)';
        [[16, 16], [48, 16], [16, 48], [48, 48]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 1.6, 0, U.TAU); g.fill(); });
      });
    },
    // lamiera a mandorle (armerie, hangar)
    mandorle: function (pal) {
      return tessera(16, 16, 12, function (g) {
        g.fillStyle = mix(pal.metal, pal.floor, 0.55);
        g.fillRect(0, 0, 16, 16);
        function m(x, y, a) {
          g.save(); g.translate(x, y); g.rotate(a);
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-4, 0, 8, 2);
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(-4, -1, 8, 1);
          g.restore();
        }
        m(4, 4, 0.8); m(12, 12, 0.8); m(12, 4, -0.8); m(4, 12, -0.8);
      });
    },
    // piastrelle piccole (celle, bagni)
    piastrelle: function (pal) {
      return tessera(32, 32, 13, function (g, r) {
        for (var i = 0; i < 4; i++) {
          var x = (i % 2) * 16, y = (i >> 1) * 16;
          g.fillStyle = mix(pal.floor3, pal.floor2, r() * 0.5);
          g.fillRect(x, y, 16, 16);
        }
        g.fillStyle = U.rgba(pal.grout, 0.8);
        g.fillRect(15, 0, 2, 32); g.fillRect(0, 15, 32, 2);
        g.fillRect(31, 0, 1, 32); g.fillRect(0, 31, 32, 1);
        g.fillStyle = 'rgba(255,255,255,0.07)';
        g.fillRect(1, 1, 13, 1); g.fillRect(17, 17, 13, 1); g.fillRect(17, 1, 13, 1); g.fillRect(1, 17, 13, 1);
      });
    },
    // scacchiera (cucine)
    scacchi: function (pal) {
      return tessera(32, 32, 14, function (g) {
        var chiaro = mix(pal.floor3, '#e8e2d4', 0.45), scuro = mix(pal.floor, pal.grout, 0.5);
        g.fillStyle = chiaro; g.fillRect(0, 0, 32, 32);
        g.fillStyle = scuro; g.fillRect(16, 0, 16, 16); g.fillRect(0, 16, 16, 16);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(15, 0, 1, 32); g.fillRect(0, 15, 32, 1);
      });
    },
    // marmo a scacchi con le venature (cappelle)
    marmo: function (pal) {
      return tessera(64, 64, 15, function (g, r) {
        var a = mix(pal.floor3, pal.accent, 0.28), b = mix(pal.floor, pal.grout, 0.35);
        for (var i = 0; i < 4; i++) {
          var x = (i % 2) * 32, y = (i >> 1) * 32;
          g.fillStyle = (i === 0 || i === 3) ? a : b;
          g.fillRect(x, y, 32, 32);
        }
        g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
        for (var v = 0; v < 5; v++) {
          var px = r() * 64, py = r() * 64;
          g.beginPath(); g.moveTo(px, py);
          for (var k = 0; k < 4; k++) { px += (r() - 0.3) * 18; py += (r() - 0.5) * 14; g.lineTo(px, py); }
          g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(31, 0, 1, 64); g.fillRect(0, 31, 64, 1); g.fillRect(63, 0, 1, 64); g.fillRect(0, 63, 64, 1);
      });
    },
    // parquet a listoni (uffici)
    parquet: function (pal) {
      return tessera(64, 64, 16, function (g, r) {
        for (var row = 0; row < 8; row++) {
          var off = (row % 2) * 24 - 24;
          for (var x = off; x < 64; x += 48) {
            g.fillStyle = mix(pal.wood, pal.floor2, 0.15 + r() * 0.35);
            g.fillRect(x, row * 8, 48, 8);
            g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x, row * 8, 1, 8);
            g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 1, row * 8, 46, 1);
            g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + 4 + r() * 36, row * 8 + 3, 6, 1);
          }
          g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, row * 8 + 7, 64, 1);
        }
      });
    },
    // grata di metallo (navi, ponti)
    grata: function (pal) {
      return tessera(32, 32, 17, function (g) {
        g.fillStyle = mix(pal.floor, '#000', 0.55); g.fillRect(0, 0, 32, 32);
        g.fillStyle = mix(pal.metal, pal.floor3, 0.4);
        for (var i = 0; i < 32; i += 8) { g.fillRect(i, 0, 3, 32); }
        g.fillRect(0, 0, 32, 3); g.fillRect(0, 16, 32, 3);
        g.fillStyle = 'rgba(255,255,255,0.15)';
        for (var j = 0; j < 32; j += 8) g.fillRect(j, 0, 1, 32);
        g.fillRect(0, 0, 32, 1); g.fillRect(0, 16, 32, 1);
      });
    },
    // lastroni di pietra sfalsati (chiostri, cori)
    pietre: function (pal) {
      return tessera(64, 64, 18, function (g, r) {
        var rows = [[0, 32, 0], [32, 32, 16]];
        for (var ri = 0; ri < 2; ri++) {
          var y = rows[ri][0], hh = rows[ri][1], off = rows[ri][2];
          for (var x = -off; x < 64; x += 32) {
            g.fillStyle = mix(pal.floor2, pal.floor3, r());
            g.fillRect(x, y, 32, hh);
            g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x + 31, y, 1, hh); g.fillRect(x, y + hh - 1, 32, 1);
            g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 1, y, 30, 1);
          }
        }
      });
    },
    // terra e ciuffi (giardini)
    terra: function (pal) {
      return tessera(64, 64, 19, function (g, r) {
        g.fillStyle = mix(pal.wood, '#2a2014', 0.5); g.fillRect(0, 0, 64, 64);
        for (var i = 0; i < 70; i++) {
          g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,240,200,0.06)';
          g.fillRect(r() * 64, r() * 64, 1 + r() * 3, 1 + r() * 2);
        }
        g.strokeStyle = 'rgba(110,150,70,0.55)'; g.lineWidth = 1;
        for (var k = 0; k < 9; k++) {
          var x = r() * 64, y = r() * 64;
          for (var f = 0; f < 4; f++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y - 3 - r() * 5); g.stroke(); }
        }
      });
    },
  };

  function materialeStanza(theme, pal) {
    if (theme === 'chapel') return 'marmo';
    if (theme === 'armory') return 'mandorle';
    if (theme === 'cell') return 'piastrelle';
    if (theme === 'kitchen') return 'scacchi';
    if (theme === 'office') return 'parquet';
    if (theme === 'garden') return 'terra';
    return { plate: 'lastre', grid: 'grata', tile: 'piastrelle', cross: 'pietre' }[pal.pattern] || 'lastre';
  }

  // ---- muri: la superficie di sopra, per fronte
  var STILE_MURO = {
    confine: 'blocchi', bunker: 'blocchi', culto: 'mattoni', macello: 'mattoni', cattedrale: 'mattoni',
    flotta: 'pannelli', cori: 'pietra', monastero: 'pietra', paradiso: 'pietra', oltre: 'monolito',
  };
  var MURI = {
    blocchi: function () {
      return tessera(64, 32, 21, function (g, r) {
        for (var row = 0; row < 2; row++) for (var x = (row ? -16 : 0); x < 64; x += 32) {
          g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)';
          g.fillRect(x, row * 16, 32, 16);
          g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x, row * 16 + 15, 32, 1); g.fillRect(x + 31, row * 16, 1, 16);
          g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x, row * 16, 31, 1);
        }
      });
    },
    mattoni: function () {
      return tessera(32, 16, 22, function (g, r) {
        for (var row = 0; row < 2; row++) for (var x = (row ? -8 : 0); x < 32; x += 16) {
          g.fillStyle = r() < 0.5 ? 'rgba(120,20,10,0.16)' : 'rgba(0,0,0,0.12)';
          g.fillRect(x, row * 8, 16, 8);
          g.fillStyle = 'rgba(230,210,190,0.22)'; g.fillRect(x, row * 8 + 7, 16, 1); g.fillRect(x + 15, row * 8, 1, 8);
        }
      });
    },
    pannelli: function () {
      return tessera(32, 32, 23, function (g) {
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 31, 32, 1); g.fillRect(31, 0, 1, 32);
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, 31, 1); g.fillRect(0, 0, 1, 31);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        [[4, 4], [27, 4], [4, 27], [27, 27]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 1.5, 0, U.TAU); g.fill(); });
        g.fillStyle = 'rgba(0,0,0,0.12)';
        for (var i = 0; i < 4; i++) g.fillRect(10, 10 + i * 4, 12, 2);
      });
    },
    pietra: function () {
      return tessera(64, 32, 24, function (g, r) {
        for (var row = 0; row < 2; row++) for (var x = (row ? -24 : 0); x < 64; x += 48) {
          g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,240,200,0.06)';
          g.fillRect(x, row * 16, 48, 16);
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, row * 16 + 15, 48, 1); g.fillRect(x + 47, row * 16, 1, 16);
          g.fillStyle = 'rgba(255,240,200,0.14)'; g.fillRect(x + 1, row * 16 + 1, 45, 1);
        }
      });
    },
    monolito: function () {
      return tessera(64, 64, 25, function (g) {
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64);
        g.fillRect(16, 32, 32, 1); g.fillRect(48, 32, 1, 20);
      });
    },
  };
  // cemento armato: lastre d'acciaio con la croce e i bulloni. Si
  // vede subito che li non si scava.
  function tesseraArmato() {
    return tessera(32, 32, 26, function (g) {
      g.fillStyle = 'rgba(14,16,22,0.62)'; g.fillRect(0, 0, 32, 32);
      g.strokeStyle = 'rgba(170,180,200,0.22)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(3, 3); g.lineTo(29, 29); g.moveTo(29, 3); g.lineTo(3, 29); g.stroke();
      g.strokeStyle = 'rgba(170,180,200,0.3)'; g.lineWidth = 1; g.strokeRect(1.5, 1.5, 29, 29);
      g.fillStyle = 'rgba(200,210,225,0.45)';
      [[5, 5], [27, 5], [5, 27], [27, 27]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 1.6, 0, U.TAU); g.fill(); });
    });
  }

  // =========================================================
  function bake(level) {
    var pal = level.palette;
    var W = level.W, H = level.H;
    var pw = level.pw, ph = level.ph;

    level.muroTessera = MURI[STILE_MURO[pal.id] || 'blocchi']();
    level.armatoTessera = tesseraArmato();
    level.stileMuro = STILE_MURO[pal.id] || 'blocchi';

    var floor = U.layer(pw, ph);
    var walls = U.layer(pw, ph);
    var ao = U.layer(pw, ph);
    var decals = U.layer(pw, ph);

    paintFloor(floor.ctx, level);
    paintWallRegion(walls.ctx, level, 0, 0, W - 1, H - 1);
    paintAO(ao.ctx, level, 0, 0, W - 1, H - 1);

    var T = {
      floor: floor, walls: walls, ao: ao, decals: decals,
      level: level,
      // ridipinge le piastrelle toccate dai colpi
      flush: function () {
        var list = level.wallDirty;
        if (!list.length) return;
        var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
        for (var i = 0; i < list.length; i++) {
          var d = list[i];
          if (d.tx < minx) minx = d.tx;
          if (d.tx > maxx) maxx = d.tx;
          if (d.ty < miny) miny = d.ty;
          if (d.ty > maxy) maxy = d.ty;
        }
        level.wallDirty = [];
        T.toccati = true;   // luce.js deve ricaricare i muri
        paintWallRegion(walls.ctx, level, minx - 1, miny - 1, maxx + 1, maxy + 1);
        paintAO(ao.ctx, level, minx - 2, miny - 2, maxx + 2, maxy + 2);
      },
      rubble: function (tx, ty) {
        rubbleDecal(decals.ctx, level, tx, ty);
      },
    };
    return T;
  }

  // ------------------------------------------------- pavimento
  function paintFloor(g, level) {
    var pal = level.palette;
    var pw = level.pw, ph = level.ph;
    var seed = U.hashSeed(level.seedText);

    g.fillStyle = pal.floor;
    g.fillRect(0, 0, pw, ph);

    // variazione a chiazze larghe
    for (var i = 0; i < 180; i++) {
      var rr = U.mulberry32(seed + i * 7)();
      var x = U.mulberry32(seed + i * 13)() * pw;
      var y = U.mulberry32(seed + i * 29)() * ph;
      var r = 60 + rr * 190;
      var grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, U.rgba(rr < 0.5 ? pal.floor2 : pal.floor3, 0.5));
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, U.TAU);
      g.fill();
    }

    // fughe fra le piastrelle
    g.strokeStyle = U.rgba(pal.grout, 0.55);
    g.lineWidth = 1;
    g.beginPath();
    for (var tx = 0; tx <= level.W; tx++) {
      g.moveTo(tx * TILE + 0.5, 0);
      g.lineTo(tx * TILE + 0.5, ph);
    }
    for (var ty = 0; ty <= level.H; ty++) {
      g.moveTo(0, ty * TILE + 0.5);
      g.lineTo(pw, ty * TILE + 0.5);
    }
    g.stroke();

    // dettaglio per stanza
    for (var ri = 0; ri < level.rooms.length; ri++) {
      paintRoomFloor(g, level, level.rooms[ri], U.mulberry32(seed + ri * 977));
    }

    // grana finale
    g.save();
    g.globalAlpha = 0.5;
    g.globalCompositeOperation = 'overlay';
    var pat = g.createPattern(grain(), 'repeat');
    g.fillStyle = pat;
    g.fillRect(0, 0, pw, ph);
    g.restore();

    // bordi scuri sul perimetro del livello
    var vg = g.createLinearGradient(0, 0, 0, ph);
    vg.addColorStop(0, 'rgba(0,0,0,0.35)');
    vg.addColorStop(0.5, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = vg;
    g.fillRect(0, 0, pw, ph);
  }

  function paintRoomFloor(g, level, r, rng) {
    var pal = level.palette;
    var x = r.x * TILE, y = r.y * TILE, w = r.w * TILE, h = r.h * TILE;

    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();

    // base piu chiara al centro della stanza
    var cx = x + w / 2, cy = y + h / 2;
    var grd = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
    grd.addColorStop(0, U.rgba(pal.floor3, 0.75));
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(x, y, w, h);

    // il pavimento della stanza: il suo materiale
    var nomeMat = materialeStanza(r.theme, pal);
    var cache = level._pav || (level._pav = {});
    if (!cache[nomeMat]) cache[nomeMat] = g.createPattern(PAVIMENTI[nomeMat](pal), 'repeat');
    g.globalAlpha = 0.9;
    g.fillStyle = cache[nomeMat];
    g.fillRect(x, y, w, h);
    g.globalAlpha = 1;
    // luce al centro, buio negli angoli: la stanza ha un volume
    var vol = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.75);
    vol.addColorStop(0, 'rgba(255,255,255,0.07)');
    vol.addColorStop(0.6, 'rgba(0,0,0,0)');
    vol.addColorStop(1, 'rgba(0,0,0,0.32)');
    g.fillStyle = vol;
    g.fillRect(x, y, w, h);

    decoraStanza(g, level, r, rng, x, y, w, h, cx, cy);
    sacri(g, level, r, rng, x, y, w, h, cx, cy);

    // macchie e crepe
    var stains = 3 + Math.floor(rng() * 5);
    for (var si = 0; si < stains; si++) {
      var sx = x + rng() * w, sy = y + rng() * h;
      var sr = 14 + rng() * 46;
      var sg = g.createRadialGradient(sx, sy, 0, sx, sy, sr);
      sg.addColorStop(0, 'rgba(0,0,0,0.3)');
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sg;
      g.beginPath(); g.arc(sx, sy, sr, 0, U.TAU); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.lineWidth = 1;
    for (var ci = 0; ci < 3; ci++) {
      var ax = x + rng() * w, ay = y + rng() * h;
      g.beginPath();
      g.moveTo(ax, ay);
      for (var sg2 = 0; sg2 < 4; sg2++) {
        ax += (rng() - 0.5) * 50;
        ay += (rng() - 0.5) * 50;
        g.lineTo(ax, ay);
      }
      g.stroke();
    }

    g.restore();
  }

  // segni dipinti, scoli, tappeti: ogni stanza racconta cosa e
  function strisce(g, x, y, w, h, giallo) {
    // la fascia gialla e nera di sicurezza lungo il bordo
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.rect(x + 7, y + 7, w - 14, h - 14);
    g.clip('evenodd');
    g.fillStyle = U.rgba(giallo, 0.4);
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,0.42)';
    g.beginPath();
    for (var k = -h; k < w + h; k += 14) { g.moveTo(x + k, y); g.lineTo(x + k + 7, y); g.lineTo(x + k + 7 - h, y + h); g.lineTo(x + k - h, y + h); }
    g.fill();
    g.restore();
  }
  function scolo(g, x, y, s) {
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.fillRect(x - s, y - s, s * 2, s * 2);
    g.fillStyle = 'rgba(160,160,170,0.35)';
    for (var i = -s + 2; i < s; i += 4) g.fillRect(x - s + 1, y + i, s * 2 - 2, 1.5);
    g.strokeStyle = 'rgba(200,200,210,0.25)'; g.lineWidth = 1;
    g.strokeRect(x - s + 0.5, y - s + 0.5, s * 2 - 1, s * 2 - 1);
  }
  function pozza(g, x, y, rx, ry, colore) {
    g.save();
    g.translate(x, y); g.scale(1, ry / rx);
    var pg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    pg.addColorStop(0, U.rgba(colore, 0.5));
    pg.addColorStop(0.8, U.rgba(colore, 0.35));
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = pg;
    g.beginPath(); g.arc(0, 0, rx, 0, U.TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.1)';
    g.beginPath(); g.ellipse(-rx * 0.3, -rx * 0.3, rx * 0.35, rx * 0.12, -0.4, 0, U.TAU); g.fill();
    g.restore();
  }
  // ---- i simboli sacri dipinti o intarsiati nel pavimento
  var MOTTI = ['AD MAIOREM DEI GLORIAM', 'MEMENTO MORI', 'DEUS VULT', 'SANCTUS SANCTUS SANCTUS', 'NON NOBIS DOMINE',
    'IN HOC SIGNO VINCES', 'FIAT VOLUNTAS TUA', 'DOMINUS VOBISCUM', 'REQUIESCAT IN PACE', 'EXTRA ECCLESIAM NULLA SALUS',
    'AGNUS DEI', 'DIES IRAE', 'LUX IN TENEBRIS', 'ORA PRO NOBIS', 'SIC TRANSIT GLORIA MUNDI'];
  function simbolo(g, tipo, x, y, s, col) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1.5, s * 0.08); g.lineCap = 'round';
    g.beginPath();
    if (tipo === 'croce') {
      g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s * 0.55, -s * 0.35); g.lineTo(s * 0.55, -s * 0.35);
      g.stroke();
    } else if (tipo === 'chirho') {
      g.moveTo(0, -s); g.lineTo(0, s); g.stroke();
      g.beginPath(); g.arc(s * 0.22, -s * 0.62, s * 0.3, -Math.PI / 2, Math.PI / 2); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.6, -s * 0.2); g.lineTo(s * 0.6, s * 0.7); g.moveTo(s * 0.6, -s * 0.2); g.lineTo(-s * 0.6, s * 0.7); g.stroke();
      g.beginPath(); g.arc(0, 0, s * 1.15, 0, U.TAU); g.stroke();
    } else if (tipo === 'ihs') {
      g.font = 'bold ' + Math.round(s) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('IHS', 0, s * 0.1);
      g.beginPath(); g.moveTo(0, -s * 0.95); g.lineTo(0, -s * 0.45); g.moveTo(-s * 0.2, -s * 0.75); g.lineTo(s * 0.2, -s * 0.75); g.stroke();
      for (var k = 0; k < 16; k++) { var a = k / 16 * U.TAU; g.beginPath(); g.moveTo(Math.cos(a) * s * 1.0, Math.sin(a) * s * 1.0); g.lineTo(Math.cos(a) * s * 1.3, Math.sin(a) * s * 1.3); g.stroke(); }
    } else if (tipo === 'chiavi') {
      for (var c = -1; c <= 1; c += 2) {
        g.save(); g.rotate(c * 0.7);
        g.beginPath(); g.moveTo(0, -s * 0.9); g.lineTo(0, s * 0.7); g.stroke();
        g.beginPath(); g.arc(0, s * 0.85, s * 0.2, 0, U.TAU); g.stroke();
        g.fillRect(0, -s * 0.9, s * 0.25, s * 0.1); g.fillRect(0, -s * 0.7, s * 0.2, s * 0.1);
        g.restore();
      }
    } else if (tipo === 'occhio') {
      g.moveTo(0, -s); g.lineTo(s * 0.95, s * 0.65); g.lineTo(-s * 0.95, s * 0.65); g.closePath(); g.stroke();
      g.beginPath(); g.ellipse(0, s * 0.15, s * 0.38, s * 0.2, 0, 0, U.TAU); g.stroke();
      g.beginPath(); g.arc(0, s * 0.15, s * 0.09, 0, U.TAU); g.fill();
      for (var q = 0; q < 12; q++) { var b = q / 12 * U.TAU; g.beginPath(); g.moveTo(Math.cos(b) * s * 1.15, Math.sin(b) * s * 1.15); g.lineTo(Math.cos(b) * s * 1.45, Math.sin(b) * s * 1.45); g.stroke(); }
    } else if (tipo === 'cuore') {
      g.moveTo(0, s * 0.7);
      g.bezierCurveTo(-s, 0, -s * 0.6, -s * 0.8, 0, -s * 0.3);
      g.bezierCurveTo(s * 0.6, -s * 0.8, s, 0, 0, s * 0.7);
      g.stroke();
      g.beginPath(); g.moveTo(0, -s * 0.35); g.lineTo(0, -s * 1.05); g.moveTo(-s * 0.2, -s * 0.8); g.lineTo(s * 0.2, -s * 0.8); g.stroke();
    }
    g.restore();
  }
  // il rosone intarsiato al centro della navata
  function rosone(g, x, y, s, pal, rng) {
    var cols = [pal.neon, pal.accent, pal.neon2, pal.wallEdge];
    g.save(); g.translate(x, y);
    var petali = 8 + Math.floor(rng() * 3) * 4;
    for (var i = 0; i < petali; i++) {
      g.fillStyle = U.rgba(cols[i % cols.length], 0.16);
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s, i / petali * U.TAU, (i + 1) / petali * U.TAU); g.closePath(); g.fill();
    }
    g.strokeStyle = U.rgba(pal.accent, 0.3); g.lineWidth = 2;
    [1, 0.66, 0.33].forEach(function (k) { g.beginPath(); g.arc(0, 0, s * k, 0, U.TAU); g.stroke(); });
    g.lineWidth = 1;
    for (var j = 0; j < petali; j++) { var a = j / petali * U.TAU; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.33, Math.sin(a) * s * 0.33); g.lineTo(Math.cos(a) * s, Math.sin(a) * s); g.stroke(); }
    simbolo(g, pal.id === 'cori' || pal.id === 'oltre' || pal.id === 'flotta' ? 'occhio' : 'croce', 0, 0, s * 0.22, U.rgba(pal.accent, 0.5));
    g.restore();
  }
  // la lapide nel pavimento: HIC IACET
  function lapide(g, x, y, vert, rng, pal) {
    var lw = vert ? 26 : 50, lh = vert ? 50 : 26;
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - lw / 2 + 2, y - lh / 2 + 2, lw, lh);
    g.fillStyle = U.rgba(pal.stone, 0.75); g.fillRect(x - lw / 2, y - lh / 2, lw, lh);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.strokeRect(x - lw / 2 + 2.5, y - lh / 2 + 2.5, lw - 5, lh - 5);
    g.translate(x, y); if (vert) g.rotate(-Math.PI / 2);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.font = 'bold 7px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('HIC IACET', 4, -4);
    g.fillText(['FR. ', 'D. ', 'S. ', 'P. '][Math.floor(rng() * 4)] + ['ANSELMVS', 'BENEDICTVS', 'CLEMENS', 'IGNATIVS', 'LEO', 'MAVRVS'][Math.floor(rng() * 6)], 4, 5);
    simbolo(g, 'croce', -17, 0, 6, 'rgba(0,0,0,0.45)');
    g.restore();
  }
  // la scritta in latino lungo il bordo della stanza
  function motto(g, x, y, w, testo, col) {
    g.save();
    g.font = 'bold 11px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = col;
    var t = testo.split('').join(String.fromCharCode(8202));
    g.fillText('✠ ' + t + ' ✠', x + w / 2, y, w - 16);
    g.restore();
  }
  function sacri(g, level, r, rng, x, y, w, h, cx, cy) {
    var pal = level.palette, T = TILE;
    var celeste = pal.id === 'cori' || pal.id === 'oltre' || pal.id === 'flotta';
    var colS = U.rgba(pal.accent, 0.16);
    if (r.theme === 'chapel') {
      // il tappeto rosso lungo la navata
      if (r.area > 40) {
        g.fillStyle = 'rgba(96,16,32,0.34)'; g.strokeStyle = U.rgba(pal.accent, 0.14); g.lineWidth = 2;
        if (w > h) { g.fillRect(x + T, cy - T * 0.9, w - T * 2, T * 1.8); g.strokeRect(x + T + 3, cy - T * 0.9 + 3, w - T * 2 - 6, T * 1.8 - 6); }
        else { g.fillRect(cx - T * 0.9, y + T, T * 1.8, h - T * 2); g.strokeRect(cx - T * 0.9 + 3, y + T + 3, T * 1.8 - 6, h - T * 2 - 6); }
      }
      if (r.area > 40 && w > T * 5 && h > T * 5) rosone(g, cx, cy, Math.min(w, h) * 0.28, pal, rng);
      // le lapidi in fila nella navata
      var vert = h > w, n = Math.min(4, Math.floor((vert ? h : w) / (T * 3)));
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n;
        var lx = vert ? x + T * 1.2 : x + T + t * (w - T * 2), ly = vert ? y + T + t * (h - T * 2) : y + h - T * 1.2;
        if (rng() < 0.75) lapide(g, lx, ly, vert, rng, pal);
      }
      if (w > T * 6) motto(g, x, y + T * 0.6, w, MOTTI[Math.floor(rng() * MOTTI.length)], U.rgba(pal.accent, 0.3));
    } else {
      // in ogni altra stanza un segno, intarsiato o dipinto alla buona
      var tipi = celeste ? ['occhio', 'occhio', 'croce', 'ihs', 'cuore'] : ['croce', 'chirho', 'ihs', 'chiavi', 'cuore', 'croce'];
      if (r.area > 16 && rng() < 0.85) {
        var sx = x + w * (0.25 + rng() * 0.5), sy = y + h * (0.25 + rng() * 0.5);
        simbolo(g, tipi[Math.floor(rng() * tipi.length)], sx, sy, Math.min(T * 1.3, Math.min(w, h) * 0.22), colS);
      }
      if (r.area > 50 && w > T * 7 && rng() < 0.55) motto(g, x, y + h - T * 0.55, w, MOTTI[Math.floor(rng() * MOTTI.length)], U.rgba(pal.accent, 0.16));
      if (r.theme === 'cell' && rng() < 0.7) {
        // graffiato nel muro dal prigioniero
        g.save(); g.font = '9px monospace'; g.fillStyle = 'rgba(255,255,255,0.14)'; g.textAlign = 'right';
        g.fillText(['MEMENTO MORI', 'MISERERE', 'LIBERA ME', 'DOVE SEI'][Math.floor(rng() * 4)], x + w - T * 0.4, y + T * 0.55);
        g.restore();
      }
    }
    // nei corridoi lunghi, croci intarsiate a intervalli
    if ((w <= T * 3 && h > T * 6) || (h <= T * 3 && w > T * 6)) {
      var lungo = h > w;
      for (var k = T * 2.5; k < (lungo ? h : w) - T; k += T * 4) {
        simbolo(g, celeste ? 'occhio' : 'croce', lungo ? cx : x + k, lungo ? y + k : cy, T * 0.35, U.rgba(pal.accent, 0.13));
      }
    }
  }

  function decoraStanza(g, level, r, rng, x, y, w, h, cx, cy) {
    var pal = level.palette;
    var T = TILE;
    if (r.theme === 'storage') {
      if (r.area > 40 && w > T * 4 && h > T * 4) strisce(g, x + T * 0.5, y + T * 0.5, w - T, h - T, pal.neon);
      // il numero del settore dipinto a terra
      if (r.area > 30) {
        g.save();
        g.globalAlpha = 0.13;
        g.fillStyle = pal.accent;
        g.font = 'bold ' + Math.round(T * 2.2) + 'px monospace';
        g.textAlign = 'left'; g.textBaseline = 'top';
        var lett = 'ABCDEFGHKLMNPRS'[Math.floor(rng() * 15)] + Math.floor(1 + rng() * 9);
        g.fillText(lett, x + T * 1.2, y + T * 1.1);
        g.restore();
      }
      // corsia di carico
      if (w > T * 6 && rng() < 0.6) {
        g.fillStyle = U.rgba(pal.accent, 0.08);
        var ly = cy - T * 0.15;
        for (var lx = x + T * 2; lx < x + w - T * 2; lx += T * 1.5) g.fillRect(lx, ly, T * 0.8, T * 0.3);
      }
      for (var o = 0; o < 2; o++) pozza(g, x + rng() * w, y + rng() * h, 10 + rng() * 20, 6 + rng() * 10, '#0a0806');
    } else if (r.theme === 'armory') {
      if (w > T * 3 && h > T * 3) strisce(g, x + T * 0.4, y + T * 0.4, w - T * 0.8, h - T * 0.8, pal.neon);
      // la zona di carico tratteggiata
      g.strokeStyle = U.rgba(pal.neon, 0.3); g.lineWidth = 2; g.setLineDash([8, 6]);
      g.strokeRect(cx - T * 1.5, cy - T * 1.5, T * 3, T * 3);
      g.setLineDash([]);
    } else if (r.theme === 'cell') {
      scolo(g, cx, cy, 7);
      pozza(g, cx + (rng() - 0.5) * w * 0.5, cy + (rng() - 0.5) * h * 0.5, 16 + rng() * 16, 9 + rng() * 6, '#1a2224');
      // i segni delle giornate sul pavimento
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
      var tx0 = x + T * 0.6 + rng() * T, ty0 = y + h - T * 0.8;
      for (var n = 0; n < 12; n++) {
        var bx = tx0 + n * 4 + Math.floor(n / 5) * 4;
        g.beginPath();
        if (n % 5 === 4) { g.moveTo(bx - 18, ty0 + 2); g.lineTo(bx, ty0 - 8); } else { g.moveTo(bx, ty0 - 8); g.lineTo(bx, ty0 + 2); }
        g.stroke();
      }
    } else if (r.theme === 'kitchen') {
      scolo(g, cx, cy, 6);
      for (var u = 0; u < 3; u++) pozza(g, x + rng() * w, y + rng() * h, 8 + rng() * 12, 6 + rng() * 6, '#3a2a10');
    } else if (r.theme === 'office') {
      // il tappeto
      var tw = Math.min(w - T * 2, T * 5), th = Math.min(h - T * 2, T * 3);
      if (tw > T && th > T) {
        g.fillStyle = U.rgba(pal.accent === '#ffffff' ? '#5a1010' : mix(pal.neon, '#301018', 0.7), 0.5);
        g.fillRect(cx - tw / 2, cy - th / 2, tw, th);
        g.strokeStyle = U.rgba(pal.accent, 0.22); g.lineWidth = 2;
        g.strokeRect(cx - tw / 2 + 5, cy - th / 2 + 5, tw - 10, th - 10);
        g.strokeRect(cx - tw / 2 + 9, cy - th / 2 + 9, tw - 18, th - 18);
      }
    } else if (r.theme === 'chapel') {
      // cera colata delle candele
      g.fillStyle = 'rgba(240,230,200,0.18)';
      for (var c = 0; c < 18; c++) { g.beginPath(); g.arc(x + rng() * w, y + rng() * h, 1 + rng() * 2.5, 0, U.TAU); g.fill(); }
    }
  }

  // ------------------------------------------------------ muri
  function wallShade(level, tx, ty) {
    var pal = level.palette;
    var n = U.vnoise(tx * 0.42, ty * 0.42, 99);
    return U.mixHex(pal.wallTop2, pal.wallTop, n);
  }

  function paintWallRegion(g, level, tx0, ty0, tx1, ty1) {
    var pal = level.palette;
    var W = level.W, H = level.H;
    tx0 = clamp(tx0, 0, W - 1); ty0 = clamp(ty0, 0, H - 1);
    tx1 = clamp(tx1, 0, W - 1); ty1 = clamp(ty1, 0, H - 1);

    g.save();
    g.beginPath();
    g.rect(tx0 * TILE, ty0 * TILE, (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE);
    g.clip();
    g.clearRect(tx0 * TILE, ty0 * TILE, (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE);

    function solid(tx, ty) {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return true;
      return level.tiles[ty * W + tx] === 1;
    }

    // 1. superficie superiore
    for (var ty = ty0; ty <= ty1; ty++) {
      for (var tx = tx0; tx <= tx1; tx++) {
        if (!solid(tx, ty)) continue;
        var x = tx * TILE, y = ty * TILE;
        g.fillStyle = wallShade(level, tx, ty);
        g.fillRect(x, y, TILE, TILE);
      }
    }

    // 2. grana sulla superficie
    g.save();
    g.globalAlpha = 0.45;
    g.globalCompositeOperation = 'overlay';
    g.fillStyle = g.createPattern(grain(), 'repeat');
    g.fillRect(tx0 * TILE, ty0 * TILE, (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE);
    g.restore();

    // 2b. il disegno del muro (blocchi, mattoni, pannelli...) e, sopra
    //     al cemento armato che non si rompe, le lastre d'acciaio
    if (level.muroTessera) {
      g.save();
      g.beginPath();
      for (var ty4 = ty0; ty4 <= ty1; ty4++) for (var tx4 = tx0; tx4 <= tx1; tx4++) {
        if (solid(tx4, ty4)) g.rect(tx4 * TILE, ty4 * TILE, TILE, TILE);
      }
      g.clip();
      g.fillStyle = g.createPattern(level.muroTessera, 'repeat');
      g.fillRect(tx0 * TILE, ty0 * TILE, (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE);
      g.restore();
    }
    if (level.armatoTessera && level.wallHp) {
      g.save();
      g.beginPath();
      var duri = 0;
      for (var ty5 = ty0; ty5 <= ty1; ty5++) for (var tx5 = tx0; tx5 <= tx1; tx5++) {
        if (!solid(tx5, ty5) || level.wallHp[ty5 * W + tx5] >= 0) continue;
        // il bordo esterno del mondo resta buio: si arma solo quello che si vede
        if (tx5 === 0 || ty5 === 0 || tx5 === W - 1 || ty5 === H - 1) continue;
        g.rect(tx5 * TILE, ty5 * TILE, TILE, TILE); duri++;
      }
      if (duri) {
        g.clip();
        g.fillStyle = g.createPattern(level.armatoTessera, 'repeat');
        g.fillRect(tx0 * TILE, ty0 * TILE, (tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE);
      }
      g.restore();
    }

    // 3. bordi: luce in alto, faccia in basso, ombra ai lati
    for (var ty2 = ty0; ty2 <= ty1; ty2++) {
      for (var tx2 = tx0; tx2 <= tx1; tx2++) {
        if (!solid(tx2, ty2)) continue;
        var x2 = tx2 * TILE, y2 = ty2 * TILE;

        if (!solid(tx2, ty2 - 1)) {
          var lg = g.createLinearGradient(0, y2, 0, y2 + 7);
          lg.addColorStop(0, U.rgba(pal.wallEdge, 0.85));
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = lg;
          g.fillRect(x2, y2, TILE, 7);
        }
        if (!solid(tx2 - 1, ty2)) {
          var lg2 = g.createLinearGradient(x2, 0, x2 + 5, 0);
          lg2.addColorStop(0, U.rgba(pal.wallEdge, 0.4));
          lg2.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = lg2;
          g.fillRect(x2, y2, 5, TILE);
        }
        if (!solid(tx2 + 1, ty2)) {
          var lg3 = g.createLinearGradient(x2 + TILE - 5, 0, x2 + TILE, 0);
          lg3.addColorStop(0, 'rgba(0,0,0,0)');
          lg3.addColorStop(1, 'rgba(0,0,0,0.45)');
          g.fillStyle = lg3;
          g.fillRect(x2 + TILE - 5, y2, 5, TILE);
        }
        // faccia frontale: lo spessore del muro
        // (con la luce vera i muri si alzano da soli: luce.js)
        if (!level.pareti3d && !solid(tx2, ty2 + 1)) {
          var fy = y2 + TILE - FACE;
          var fg = g.createLinearGradient(0, fy, 0, y2 + TILE);
          fg.addColorStop(0, U.rgba(pal.wallFace, 0.4));
          fg.addColorStop(0.35, U.rgba(pal.wallFace, 0.95));
          fg.addColorStop(1, 'rgba(0,0,0,0.98)');
          g.fillStyle = fg;
          g.fillRect(x2, fy, TILE, FACE);
          g.fillStyle = 'rgba(255,255,255,0.05)';
          g.fillRect(x2, fy, TILE, 1);
          // le fughe verticali sulla faccia: si vede di cosa e fatto
          if (level.stileMuro === 'mattoni' || level.stileMuro === 'blocchi' || level.stileMuro === 'pietra') {
            var passo = level.stileMuro === 'mattoni' ? 16 : 32, sf = level.stileMuro === 'mattoni' ? 8 : 0;
            g.fillStyle = 'rgba(0,0,0,0.45)';
            for (var fx = x2 - (x2 % passo) + sf; fx < x2 + TILE; fx += passo) if (fx >= x2) g.fillRect(fx, fy + 2, 1, FACE - 2);
            if (level.stileMuro === 'mattoni') g.fillRect(x2, fy + 5, TILE, 1);
          } else if (level.stileMuro === 'pannelli') {
            g.fillStyle = U.rgba(pal.neon, 0.35);
            g.fillRect(x2, fy + 3, TILE, 1);
          }
        }
      }
    }

    // 4. crepe secondo i punti vita rimasti
    for (var ty3 = ty0; ty3 <= ty1; ty3++) {
      for (var tx3 = tx0; tx3 <= tx1; tx3++) {
        if (!solid(tx3, ty3)) continue;
        var i3 = ty3 * W + tx3;
        var hp = level.wallHp[i3], mx = level.wallMax[i3];
        if (hp < 0 || mx <= 0 || hp >= mx) continue;
        drawCracks(g, tx3, ty3, 1 - hp / mx);
      }
    }

    g.restore();
  }

  function drawCracks(g, tx, ty, dmg) {
    var rng = U.mulberry32(U.hashSeed(tx + ':' + ty));
    var x = tx * TILE + TILE / 2, y = ty * TILE + TILE / 2;
    var n = 2 + Math.floor(dmg * 5);
    g.save();
    g.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var a = rng() * U.TAU;
      var len = (4 + rng() * 11) * (0.5 + dmg);
      var px = x + Math.cos(a) * 2, py = y + Math.sin(a) * 2;
      g.strokeStyle = 'rgba(0,0,0,' + (0.3 + dmg * 0.5) + ')';
      g.lineWidth = 1 + dmg * 1.4;
      g.beginPath();
      g.moveTo(px, py);
      for (var s = 0; s < 3; s++) {
        a += (rng() - 0.5) * 1.1;
        px += Math.cos(a) * len / 3;
        py += Math.sin(a) * len / 3;
        g.lineTo(px, py);
      }
      g.stroke();
    }
    if (dmg > 0.55) {
      g.fillStyle = 'rgba(0,0,0,' + ((dmg - 0.55) * 0.5) + ')';
      g.beginPath();
      g.arc(x, y, 5 + dmg * 7, 0, U.TAU);
      g.fill();
    }
    g.restore();
  }

  // --------------------------------------- occlusione ambientale
  function paintAO(g, level, tx0, ty0, tx1, ty1) {
    var W = level.W, H = level.H;
    tx0 = clamp(tx0, 0, W - 1); ty0 = clamp(ty0, 0, H - 1);
    tx1 = clamp(tx1, 0, W - 1); ty1 = clamp(ty1, 0, H - 1);
    var rx = tx0 * TILE, ry = ty0 * TILE;
    var rw = (tx1 - tx0 + 1) * TILE, rh = (ty1 - ty0 + 1) * TILE;

    g.save();
    g.beginPath();
    g.rect(rx, ry, rw, rh);
    g.clip();
    g.clearRect(rx, ry, rw, rh);

    var pad = 3;
    // tutti i blocchi in un solo tracciato e UNA sola sfocatura: una
    // sfocatura per blocco (centinaia, su una tela enorme) faceva finire
    // la memoria a Safari sul telefono appena partiva la missione
    function blocchi(c) {
      c.beginPath();
      for (var ty = ty0 - pad; ty <= ty1 + pad; ty++) {
        for (var tx = tx0 - pad; tx <= tx1 + pad; tx++) {
          if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
          if (level.tiles[ty * W + tx] !== 1) continue;
          c.rect(tx * TILE - 2, ty * TILE - 2, TILE + 4, TILE + 7);
        }
      }
      c.fillStyle = 'rgba(0,0,0,0.78)';
      c.fill();
    }
    if (GK.leggero) {
      // sul telefono nessun filtro: l'ombra si disegna su una tela otto
      // volte piu piccola e si ingrandisce, e l'ingrandimento la sfuma
      var k = 1 / 8, m = pad * TILE;
      var ex = rx - m, ey = ry - m, ew = rw + 2 * m, eh = rh + 2 * m;
      var tmp = U.layer(ew * k, eh * k);
      tmp.ctx.scale(k, k);
      tmp.ctx.translate(-ex, -ey);
      blocchi(tmp.ctx);
      g.imageSmoothingEnabled = true;
      g.drawImage(tmp.cv, ex, ey, tmp.w / k, tmp.h / k);
      U.libera(tmp);
    } else {
      g.filter = 'blur(9px)';
      blocchi(g);
      g.filter = 'none';
    }

    // l'ombra non deve coprire il muro stesso
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    for (var ty2 = ty0 - pad; ty2 <= ty1 + pad; ty2++) {
      for (var tx2 = tx0 - pad; tx2 <= tx1 + pad; tx2++) {
        if (tx2 < 0 || ty2 < 0 || tx2 >= W || ty2 >= H) continue;
        if (level.tiles[ty2 * W + tx2] !== 1) continue;
        g.fillRect(tx2 * TILE, ty2 * TILE, TILE, TILE);
      }
    }
    g.restore();
  }

  function rubbleDecal(g, level, tx, ty) {
    var pal = level.palette;
    var rng = U.mulberry32(U.hashSeed('rub' + tx + ty));
    var cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
    g.save();
    for (var i = 0; i < 16; i++) {
      var a = rng() * U.TAU, d = rng() * 20;
      var x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      var s = 2 + rng() * 5;
      g.fillStyle = U.rgba(rng() < 0.5 ? pal.wallTop : pal.wallFace, 0.75);
      g.beginPath();
      g.moveTo(x, y - s);
      g.lineTo(x + s, y);
      g.lineTo(x, y + s * 0.8);
      g.lineTo(x - s * 0.9, y);
      g.closePath();
      g.fill();
    }
    var dust = g.createRadialGradient(cx, cy, 0, cx, cy, 26);
    dust.addColorStop(0, 'rgba(0,0,0,0.3)');
    dust.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = dust;
    g.beginPath(); g.arc(cx, cy, 26, 0, U.TAU); g.fill();
    g.restore();
  }

  GK.terrain = { bake: bake, FACE: FACE, drawCracks: drawCracks, grain: grain };
}(window.GK));
