/* liminal.exe — quello che si vede dietro le quattro porte: quattro stanze scritte in caratteri.
   LiminalPorte.dipingi(tela, 'classico' | 'gioco' | 'desktop' | 'tre')  e, passandoci sopra, .viva(si) */
(function () {
  'use strict';
  if (window.LiminalPorte) return;
  var GL = '01EBKAOSS<>/\\|=+*#%&$?333', OSSO = [233, 224, 208], ROSSO = [255, 46, 34], VERDE = [120, 255, 130], C = 44, R = 60;
  function no(x, y) { var v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }
  function m(c, k) { return [c[0], c[1], c[2], k]; }
  function occhio(x, y, rx, ry, t) {   // mandorla, iride, pupilla
    var d = Math.abs(y) / ry + Math.pow(Math.abs(x) / rx, 1.8); if (d > 1) return d < 1.22 ? m(ROSSO, 0.7) : null;
    var gx = Math.sin(t * 0.7) * rx * 0.22, r = Math.hypot(x - gx, y) / ry; return r < 0.34 ? m(OSSO, 0) : r < 0.82 ? m(VERDE, 0.95 - 0.5 * Math.abs(r - 0.6)) : m(OSSO, 0.85);
  }
  // u: -1..1 da sinistra a destra, v: 0 in cima .. 1 in fondo
  var SCENE = {
    classico: function (u, v, t) {   // la pagina, con un occhio al posto della foto
      if (Math.abs(u) > 0.8 || v < 0.1 || v > 0.93) return m(OSSO, 0.05);
      if (v < 0.15) return m(ROSSO, 0.85);
      if (v < 0.47) { var o = occhio(u, v - 0.31, 0.62, 0.11, t); return o || m(OSSO, 0.16); }
      var r = Math.floor((v - 0.5) * 22), l = 0.35 + 0.4 * no(r, 3); if (r < 0) return m(OSSO, 0.08);
      return r % 2 ? m(OSSO, 0.07) : (u + 0.72) / 1.44 < l + 0.2 && u > -0.7 ? m(r === 0 ? ROSSO : OSSO, r === 0 ? 1 : 0.75) : m(OSSO, 0.07);
    },
    gioco: function (u, v, t) {   // il museo: i quadri, il pavimento, l'omino a quadretti che cammina
      var x = Math.round(u * 11), y = Math.round(v * 30);
      if (y > 23) return m(ROSSO, (x + y) % 2 ? 0.55 : 0.2);
      var ox = Math.round(Math.sin(t * 0.5) * 5), px = x - ox, py = y - 23, p = Math.floor(t * 5) % 2;
      if (py > -9 && py <= 0) { if (py <= -6 && Math.abs(px) <= 1) return py === -7 && px !== 0 ? m(ROSSO, 1) : m(OSSO, 1); if (py > -6 && py <= -2 && Math.abs(px) <= 1 + (py === -4)) return m(OSSO, 0.85); if (py > -2 && Math.abs(px) === (p && py === 0 ? 2 : 1)) return m(OSSO, 0.85); }
      var q = [[-6, 8, 3, 3], [4, 7, 4, 2], [0, 14, 2, 2]]; for (var i = 0; i < 3; i++) { var dx = Math.abs(x - q[i][0]), dy = Math.abs(y - q[i][1]); if (dx <= q[i][2] && dy <= q[i][3]) return dx === q[i][2] || dy === q[i][3] ? m(OSSO, 0.9) : m(i === 1 ? VERDE : ROSSO, 0.35 + 0.6 * no(x * 3 + i, y)); }
      return m(ROSSO, 0.12 + 0.12 * (1 - v));
    },
    desktop: function (u, v, t) {   // la collina, e la collina guarda
      var h = 0.6 + 0.1 * Math.sin(u * 2.2 + 0.6);
      if (v > 0.92) return u < -0.55 ? m(ROSSO, 1) : m(OSSO, 0.3);
      if (v > h) { var o = occhio(u + 0.05, v - 0.76, 0.5, 0.065, t); return o || m(VERDE, 0.6 - 0.45 * (v - h) / 0.35); }
      if (u < -0.6 && v < 0.5 && (v * 8) % 1 < 0.55 && v > 0.08) return m(OSSO, 0.95);
      var s = Math.hypot(u - 0.45, (v - 0.2) * 1.4); if (s < 0.2) return m(ROSSO, 1);
      return m(OSSO, 0.1 + 0.22 * v + (no(Math.floor(u * 5 + t * 0.2), Math.floor(v * 16)) > 0.8 ? 0.18 : 0));
    },
    tre: function (u, v, t) {   // il corridoio, una porta dentro l'altra, e in fondo qualcuno
      var y = (v - 0.46) * 1.55, d = Math.max(Math.abs(u), Math.abs(y)); if (d < 0.17) { var te = Math.hypot(u, (y + 0.07) * 1), co = Math.abs(u) < 0.055 && y > -0.03; return te < 0.05 || co ? m(ROSSO, 0) : m(ROSSO, 1); }
      var z = 1 / d + t * 0.5, a = z % 1, muro = Math.abs(u) > Math.abs(y); if (a < 0.16) return m(Math.floor(z) % 3 ? OSSO : ROSSO, 1.05 - 0.3 / d * 0.4);
      return m(muro ? ROSSO : OSSO, muro ? 0.14 + 0.3 * d : y > 0 ? (Math.floor(z * 2) + Math.floor(u / d * 3)) % 2 ? 0.4 * d : 0.08 : 0.1);
    }
  };
  window.LiminalPorte = { dipingi: function (cv, tipo) {
    var x = cv.getContext('2d'), k = 8; cv.width = C * k; cv.height = R * 11; var t0 = Math.random() * 20, su = false, ult = 0;
    function giro(t) {
      x.fillStyle = '#050202'; x.fillRect(0, 0, cv.width, cv.height); x.font = '700 12px Consolas,"Lucida Console",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
        var p = SCENE[tipo]((c + 0.5) / C * 2 - 1, (r + 0.5) / R, t); if (p[3] <= 0.03) continue; var f = Math.min(1, p[3]) * (0.75 + 0.25 * no(c, r + Math.floor(t * 6)));
        x.fillStyle = 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + (f * 0.32).toFixed(2) + ')'; x.fillRect(c * k, r * 11, k, 11);
        x.fillStyle = 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + f.toFixed(2) + ')'; x.fillText(GL.charAt(no(c * 1.3, r * 2.1 + Math.floor(t * 2 * no(c, r))) * GL.length | 0), c * k + k / 2, r * 11 + 6);
      }
    }
    giro(t0);
    function anima(ora) { if (!su || !cv.isConnected) return; requestAnimationFrame(anima); if (ora - ult < 70) return; t0 += Math.min(0.2, (ora - ult) / 1000); ult = ora; giro(t0); }
    return { viva: function (si) { if (si === su) return; su = si; if (si) { ult = performance.now(); requestAnimationFrame(anima); } } };
  } };
})();
