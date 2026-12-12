/* ============================================================
   Radio KaOsS live — I TELEVISORI. Le immagini della radio (le foto,
   i video, le gif, lo sfondo della canzone: quelle che app.js mette nel
   montaggio) non stanno piu' sullo sfondo: vanno in onda su una parete
   di vecchi televisori a tubo catodico, ammucchiati uno sull'altro.
   Sono loro la cosa piu' presente.
   · Ogni televisore ha il suo canale; sul battere qualcuno cambia
     canale (un lampo di neve), sui bassi gli schermi pulsano, le righe
     scorrono, ogni tanto un televisore perde il segnale.
   · La bocca, l'occhio e tutte le figure (volto.js) vanno in onda dentro
     un televisore, e a tempo saltano in un altro (ogni due o quattro
     battute, con un lampo di neve).
   · Raramente escono dal televisore: si allargano fino a tutto lo schermo
     e stanno in sovrimpressione per qualche battuta; poi, sul battere,
     rientrano in un televisore.
   Tutto a tempo: usa il battito di volto.js (window.__volto).
   ============================================================ */
(function () {
  'use strict';
  var box = document.getElementById('vhs-container');
  if (!box) return;
  window.RK_TV = true;   // volto.js: niente piu' lampi delle immagini a tutto schermo

  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var cv = document.createElement('canvas');
  cv.id = 'rk-tv'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:7;pointer-events:none';
  box.appendChild(cv);
  var c = cv.getContext('2d');
  var mobili = document.createElement('canvas'), mc = mobili.getContext('2d');   // i mobili dei televisori: si disegnano una volta

  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function hs(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  /* ---- la neve: quattro fotogrammi di rumore, piccoli, si stirano sugli schermi ---- */
  var NEVE = [];
  for (var n = 0; n < 4; n++) {
    var nc = document.createElement('canvas'); nc.width = 160; nc.height = 120;
    var nx = nc.getContext('2d'), id = nx.createImageData(160, 120);
    for (var i = 0; i < id.data.length; i += 4) { var v = Math.random() * 255 | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
    nx.putImageData(id, 0, 0); NEVE.push(nc);
  }
  // le righe del tubo
  var RIGHE = document.createElement('canvas'); RIGHE.width = 4; RIGHE.height = 3;
  (function () { var g = RIGHE.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 0, 4, 1); })();

  /* ---- la parete: dove stanno i televisori (frazioni dello schermo); il primo e' quello grande ---- */
  var LARGO = [
    { x: 0.3, y: 0.15, w: 0.4, h: 0.52, tipo: 0 },
    { x: 0.05, y: 0.33, w: 0.24, h: 0.34, tipo: 1 }, { x: 0.71, y: 0.3, w: 0.25, h: 0.37, tipo: 2 },
    { x: 0.09, y: 0.04, w: 0.19, h: 0.28, tipo: 2 }, { x: 0.72, y: 0.02, w: 0.18, h: 0.27, tipo: 1 },
    { x: 0.01, y: 0.68, w: 0.25, h: 0.31, tipo: 0 }, { x: 0.27, y: 0.68, w: 0.23, h: 0.31, tipo: 2 },
    { x: 0.51, y: 0.69, w: 0.21, h: 0.3, tipo: 1 }, { x: 0.73, y: 0.68, w: 0.26, h: 0.31, tipo: 0 },
    { x: 0.32, y: 0.0, w: 0.15, h: 0.15, tipo: 1 }, { x: 0.52, y: 0.01, w: 0.17, h: 0.14, tipo: 0 }
  ];
  var ALTO = [
    { x: 0.05, y: 0.27, w: 0.9, h: 0.32, tipo: 0 },
    { x: 0.03, y: 0.04, w: 0.46, h: 0.21, tipo: 1 }, { x: 0.52, y: 0.05, w: 0.45, h: 0.2, tipo: 2 },
    { x: 0.02, y: 0.61, w: 0.48, h: 0.19, tipo: 2 }, { x: 0.51, y: 0.6, w: 0.47, h: 0.2, tipo: 0 },
    { x: 0.05, y: 0.81, w: 0.43, h: 0.18, tipo: 0 }, { x: 0.5, y: 0.82, w: 0.46, h: 0.17, tipo: 1 }
  ];
  var W = 0, H = 0, dpr = 1, TV = [];
  function misura() {
    W = box.clientWidth || innerWidth; H = box.clientHeight || innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = mobili.width = Math.round(W * dpr); cv.height = mobili.height = Math.round(H * dpr);
    var L = W >= H ? LARGO : ALTO;
    TV = L.map(function (q, k) {
      var x = q.x * W, y = q.y * H, w = q.w * W, h = q.h * H, s = Math.min(w, h);
      var pan = q.tipo === 1 ? w * 0.24 : 0, base = q.tipo === 2 ? h * 0.16 : h * 0.07;   // tipo 1: le manopole di lato; tipo 2: sotto
      var sx = x + s * 0.07, sy = y + s * 0.08, sw = w - pan - s * 0.14, sh = h - base - s * 0.15;
      var vecchio = TV[k] || {};
      return { x: x, y: y, w: w, h: h, tipo: q.tipo, rot: (hs(k * 3.3) - 0.5) * 0.04, sx: sx, sy: sy, sw: sw, sh: sh, r: Math.min(sw, sh) * 0.12,
        src: vecchio.src || 0, neve: 0, morto: 0, rollo: hs(k * 9.1), seme: hs(k * 1.7) };
    });
    disegnaMobili();
  }
  function disegnaMobili() {
    var g = mc; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // il fondo: una stanza buia, la luce dei tubi la riempie
    g.fillStyle = '#050404'; g.fillRect(0, 0, W, H);
    TV.forEach(function (t, k) {
      g.save(); g.translate(t.x + t.w / 2, t.y + t.h / 2); g.rotate(t.rot); g.translate(-t.x - t.w / 2, -t.y - t.h / 2);
      // il mobile: plastica scura o finto legno, con lo spigolo lucido
      var legno = k % 3 === 1;
      var gr = g.createLinearGradient(t.x, t.y, t.x, t.y + t.h);
      gr.addColorStop(0, legno ? '#3a2618' : '#24221f'); gr.addColorStop(1, legno ? '#1a0f08' : '#0c0b0a');
      g.fillStyle = gr; rr(g, t.x, t.y, t.w, t.h, Math.min(t.w, t.h) * 0.06); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1.5; g.stroke();
      if (legno) { g.globalAlpha = 0.18; for (var v = 0; v < 14; v++) { g.strokeStyle = v % 2 ? '#5a3a22' : '#120a05'; g.beginPath(); g.moveTo(t.x, t.y + t.h * v / 14 + Math.sin(v) * 3); g.bezierCurveTo(t.x + t.w * 0.3, t.y + t.h * v / 14 - 4, t.x + t.w * 0.7, t.y + t.h * v / 14 + 5, t.x + t.w, t.y + t.h * v / 14); g.stroke(); } g.globalAlpha = 1; }
      // la cornice dello schermo, incassata
      rr(g, t.sx - 6, t.sy - 6, t.sw + 12, t.sh + 12, t.r + 4); g.fillStyle = '#020202'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.stroke();
      // le manopole, la griglia dell'altoparlante
      var s = Math.min(t.w, t.h);
      if (t.tipo === 1) {
        var px = t.sx + t.sw + s * 0.06, pw = t.x + t.w - px - s * 0.05;
        for (var m = 0; m < 2; m++) { var my = t.sy + s * 0.1 + m * s * 0.2; g.fillStyle = '#3c3a36'; g.beginPath(); g.arc(px + pw / 2, my, pw * 0.32, 0, 6.283); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + pw / 2, my); g.lineTo(px + pw / 2 + pw * 0.25, my - pw * 0.15); g.stroke(); }
        g.fillStyle = 'rgba(0,0,0,.6)'; for (var gy = 0; gy < 8; gy++) g.fillRect(px + pw * 0.12, t.sy + s * 0.52 + gy * s * 0.035, pw * 0.76, s * 0.012);
      } else if (t.tipo === 2) {
        var by = t.sy + t.sh + s * 0.05;
        for (var b2 = 0; b2 < 5; b2++) { g.fillStyle = b2 < 2 ? '#3c3a36' : '#1a1918'; rr(g, t.x + t.w * 0.55 + b2 * s * 0.07, by, s * 0.05, s * 0.05, 3); g.fill(); }
        g.fillStyle = '#7a1510'; g.beginPath(); g.arc(t.x + t.w * 0.12, by + s * 0.025, s * 0.012, 0, 6.283); g.fill();
      }
      // le antenne, su qualcuno
      if (k % 4 === 2) { g.strokeStyle = '#8a8680'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(t.x + t.w * 0.5, t.y); g.lineTo(t.x + t.w * 0.2, t.y - s * 0.3); g.moveTo(t.x + t.w * 0.5, t.y); g.lineTo(t.x + t.w * 0.85, t.y - s * 0.26); g.stroke(); }
      g.restore();
    });
  }
  misura();
  var tR = 0; addEventListener('resize', function () { clearTimeout(tR); tR = setTimeout(misura, 150); });

  /* ---- i canali: tutto quello che app.js ha in onda ---- */
  var CANALI = [], ultimaRaccolta = 0, sfondo = { url: '', img: null };
  function pronto(el) {
    if (!el) return false;
    if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0;
    if (el.tagName === 'VIDEO') return el.readyState >= 2 && el.videoWidth > 0;
    if (el.tagName === 'CANVAS') return el.width > 2;
    return false;
  }
  function raccogli(t) {
    if (t - ultimaRaccolta < 0.5 && CANALI.length) return;
    ultimaRaccolta = t;
    var L = [];
    document.querySelectorAll('#montage-container img, #montage-container video, #montage-container canvas').forEach(function (el) { if (pronto(el)) L.push(el); });
    ['persistent-tg-video', 'persistent-giff-video', 'fixed-glitch-video'].forEach(function (idn) { var el = document.getElementById(idn); if (el && el.style.display !== 'none' && pronto(el)) L.push(el); });
    var sb = document.getElementById('song-bg');
    if (sb) {
      var m = /url\(["']?([^"')]+)["']?\)/.exec(sb.style.backgroundImage || '');
      if (m && m[1] !== sfondo.url) { sfondo.url = m[1]; sfondo.img = new Image(); sfondo.img.src = m[1]; }
      if (sfondo.img && pronto(sfondo.img)) L.push(sfondo.img);
    }
    // e sempre le foto della radio (config.js): cosi' nessun televisore resta senza immagini
    if (!RISERVA.length && typeof PERSONAL_IMAGES !== 'undefined' && PERSONAL_IMAGES.length) {
      var pool = PERSONAL_IMAGES.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 14);
      pool.forEach(function (u) { var im = new Image(); im.src = u; RISERVA.push(im); });
    }
    RISERVA.forEach(function (im) { if (pronto(im)) L.push(im); });
    CANALI = L;
  }
  var RISERVA = [];
  function misure(el) { return el.tagName === 'VIDEO' ? [el.videoWidth, el.videoHeight] : el.tagName === 'IMG' ? [el.naturalWidth, el.naturalHeight] : [el.width, el.height]; }

  /* ---- il volto nel televisore grande, e quando esce ---- */
  var volto = null, fuori = false, ultCambio = 0, dentro = 0, transiz = 0.6, battute = 0;
  function piazzaVolto(t, P) {
    volto = volto || document.getElementById('rk-volto');
    if (!volto) return;
    var tv = TV[dentro] || TV[0];
    if (!volto.dataset.tv) { volto.dataset.tv = '1'; volto.style.transformOrigin = '50% 50%'; volto.style.willChange = 'transform,clip-path'; }
    volto.style.transition = 'opacity .6s linear,transform ' + transiz.toFixed(2) + 's cubic-bezier(.7,0,.3,1),clip-path ' + transiz.toFixed(2) + 's cubic-bezier(.7,0,.3,1),border-radius .3s';
    if (fuori) { volto.style.transform = 'none'; volto.style.clipPath = 'inset(0 round 0px)'; return; }
    var s = Math.max(tv.sw / W, tv.sh / H), cx = tv.sx + tv.sw / 2, cy = tv.sy + tv.sh / 2;
    var ix = Math.max(0, (W - tv.sw / s) / 2), iy = Math.max(0, (H - tv.sh / s) / 2);
    // il centro del rettangolo ruotato del televisore
    var ox = tv.x + tv.w / 2, oy = tv.y + tv.h / 2, dx = cx - ox, dy = cy - oy, cr = Math.cos(tv.rot), sr = Math.sin(tv.rot);
    var rx = ox + dx * cr - dy * sr, ry = oy + dx * sr + dy * cr;
    volto.style.transform = 'translate(' + (rx - W / 2).toFixed(1) + 'px,' + (ry - H / 2).toFixed(1) + 'px) rotate(' + tv.rot.toFixed(4) + 'rad) scale(' + s.toFixed(4) + ')';
    volto.style.clipPath = 'inset(' + iy.toFixed(1) + 'px ' + ix.toFixed(1) + 'px round ' + (tv.r / s).toFixed(1) + 'px)';
  }

  /* ---- il giro ---- */
  var t0 = performance.now(), ultimo = 0, colpoPrima = 0, onda = 0;
  function giro(now) {
    requestAnimationFrame(giro);
    if (box.style.display === 'none' || document.hidden) return;
    if (now - ultimo < (calmo ? 66 : 33)) return;
    ultimo = now;
    var t = (now - t0) / 1000, V = window.__volto, M = V ? V.M : {}, P = V && V.BEAT ? V.BEAT.P : 0.5;
    var colpo = (M.colpo || 0) > 0.95 && t - colpoPrima > 0.2, bassi = M.bassi || 0, nota = M.nota || 0;
    if (colpo) colpoPrima = t;
    raccogli(t);
    var nc = CANALI.length;
    // sul battere: qualcuno cambia canale; ogni tanto uno perde il segnale
    if (colpo && nc) {
      var quanti = 1 + (Math.random() < 0.35 ? 1 : 0) + (M.drop ? 3 : 0);
      for (var q = 0; q < quanti; q++) { var k = 1 + (Math.random() * (TV.length - 1) | 0); TV[k].src = (Math.random() * 999) | 0; TV[k].neve = 1; }
      if (Math.random() < 0.08) { var km = 1 + (Math.random() * (TV.length - 1) | 0); TV[km].morto = 1; }
      if (Math.random() < 0.3) TV[0].src = (Math.random() * 999) | 0;
    }
    /* il volto (la bocca, l'occhio, le figure) sta dentro un televisore e, a tempo, salta in un altro:
       ogni due o quattro battute (piu' spesso quando il pezzo tira); dove arriva e da dove parte, un lampo di neve.
       Raramente esce dal televisore e sta in sovrimpressione per qualche battuta, poi rientra */
    var dur = t - ultCambio;
    if (colpo) battute++;
    var foga = V && V.foga != null ? V.foga : 0.5, ogni = foga > 0.6 ? 2 : 4;
    if (colpo && !fuori && t > 30 && ((M.drop && dur > 20) || (dur > 40 + hs(Math.floor(t)) * 30 && battute % ogni === 0))) {
      fuori = true; ultCambio = t; transiz = Math.max(0.35, Math.min(1.2, P * 2)); battute = 0;
    } else if (colpo && fuori && dur > P * 8 + hs(Math.floor(t) + 3) * 4) {
      fuori = false; ultCambio = t; transiz = Math.max(0.3, Math.min(0.9, P)); battute = 0;
      dentro = (Math.random() * TV.length) | 0; TV[dentro].neve = 1;
    } else if (colpo && !fuori && battute >= ogni) {
      battute = 0;
      var prima = dentro, prova = 0;
      while (dentro === prima && prova++ < 10) dentro = (Math.random() * TV.length) | 0;
      TV[prima].neve = 1; TV[dentro].neve = 1;
      transiz = Math.max(0.12, Math.min(0.35, P * 0.5));   // uno scatto, a tempo
    }
    piazzaVolto(t, P);
    onda += ((colpo ? 1 : 0) - onda) * (colpo ? 0.9 : 0.15);

    // 1 · i mobili
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(mobili, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 2 · gli schermi
    var vc = volto || document.getElementById('rk-volto');
    TV.forEach(function (tv, k) {
      tv.neve *= 0.72; if (tv.morto) tv.morto = Math.max(0, tv.morto - 0.012);
      c.save();
      c.translate(tv.x + tv.w / 2, tv.y + tv.h / 2); c.rotate(tv.rot); c.translate(-tv.x - tv.w / 2, -tv.y - tv.h / 2);
      // sul colpo il tubo da' uno scossone
      var sc = 1 + 0.012 * bassi + 0.02 * onda * (hs(k + Math.floor(t * 8)) - 0.3);
      c.translate(tv.sx + tv.sw / 2, tv.sy + tv.sh / 2); c.scale(sc, sc); c.translate(-tv.sx - tv.sw / 2, -tv.sy - tv.sh / 2);
      rr(c, tv.sx, tv.sy, tv.sw, tv.sh, tv.r); c.clip();
      c.fillStyle = '#060807'; c.fillRect(tv.sx, tv.sy, tv.sw, tv.sh);
      if (k === dentro && !fuori) tv.morto = 0;
      var morto = tv.morto > 0.02, colVolto = k === dentro && !fuori;
      if (!morto && nc) {
        var el = CANALI[(tv.src + k * 7) % nc], dm = misure(el);
        if (dm[0] && dm[1]) {
          // copre lo schermo, con una lenta carrellata; le righe che slittano sul colpo
          var sca = Math.max(tv.sw / dm[0], tv.sh / dm[1]) * (1.08 + 0.05 * Math.sin(t * 0.2 + k)), dw = dm[0] * sca, dh = dm[1] * sca;
          var dx0 = tv.sx + (tv.sw - dw) / 2 + Math.sin(t * 0.13 + k * 2) * (dw - tv.sw) * 0.4, dy0 = tv.sy + (tv.sh - dh) / 2 + Math.cos(t * 0.11 + k) * (dh - tv.sh) * 0.4;
          try {
            c.filter = 'grayscale(1) contrast(1.35) brightness(' + ((colVolto ? 0.45 : 0.85) + 0.35 * bassi + 0.25 * onda).toFixed(2) + ')';
            c.drawImage(el, dx0, dy0, dw, dh);
            if (onda > 0.3) {   // lo strappo: una fascia che scivola di lato
              var fy = tv.sy + hs(k * 5 + Math.floor(t * 12)) * tv.sh, fh = tv.sh * 0.12;
              c.save(); c.beginPath(); c.rect(tv.sx, fy, tv.sw, fh); c.clip(); c.drawImage(el, dx0 + (hs(k + t) - 0.5) * tv.sw * 0.2 * onda, dy0, dw, dh); c.restore();
            }
            c.filter = 'none';
          } catch (e) { c.filter = 'none'; }
        }
      }
      // il volto in onda anche qui (sul grande e' il canvas di volto.js stesso, trasformato: non si ridisegna)
      if (false) {
        c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.85;
        var s2 = Math.max(tv.sw / W, tv.sh / H);
        c.drawImage(vc, tv.sx + tv.sw / 2 - W * s2 / 2, tv.sy + tv.sh / 2 - H * s2 / 2, W * s2, H * s2);
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      }
      // la neve: quando cambia canale, quando non c'e' segnale, e un filo sempre, piu' forte sulle note
      var nv = morto ? 0.9 : Math.min(1, tv.neve + 0.05 + 0.1 * nota);
      if (nv > 0.02) { c.globalAlpha = nv; c.drawImage(NEVE[(Math.floor(t * 30) + k) % 4], tv.sx, tv.sy, tv.sw, tv.sh); c.globalAlpha = 1; }
      // la barra che scorre in su, le righe, il bordo scuro del tubo, il riflesso sul vetro
      var by = tv.sy + ((tv.rollo + t * 0.12) % 1.2 - 0.1) * tv.sh;
      var gb = c.createLinearGradient(0, by - tv.sh * 0.1, 0, by + tv.sh * 0.1); gb.addColorStop(0, 'rgba(255,255,255,0)'); gb.addColorStop(0.5, 'rgba(255,255,255,.07)'); gb.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gb; c.fillRect(tv.sx, by - tv.sh * 0.1, tv.sw, tv.sh * 0.2);
      c.fillStyle = c.createPattern(RIGHE, 'repeat'); c.fillRect(tv.sx, tv.sy, tv.sw, tv.sh);
      var vg = c.createRadialGradient(tv.sx + tv.sw / 2, tv.sy + tv.sh / 2, Math.min(tv.sw, tv.sh) * 0.35, tv.sx + tv.sw / 2, tv.sy + tv.sh / 2, Math.max(tv.sw, tv.sh) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); c.fillStyle = vg; c.fillRect(tv.sx, tv.sy, tv.sw, tv.sh);
      var gv = c.createLinearGradient(tv.sx, tv.sy, tv.sx + tv.sw * 0.6, tv.sy + tv.sh * 0.6); gv.addColorStop(0, 'rgba(255,255,255,.1)'); gv.addColorStop(0.5, 'rgba(255,255,255,0)');
      c.fillStyle = gv; c.fillRect(tv.sx, tv.sy, tv.sw, tv.sh);
      c.restore();
      // la luce del tubo che esce e bagna il mobile intorno
      var lum = 0.06 + 0.1 * bassi + 0.1 * onda;
      var gl = c.createRadialGradient(tv.sx + tv.sw / 2, tv.sy + tv.sh / 2, 0, tv.sx + tv.sw / 2, tv.sy + tv.sh / 2, Math.max(tv.sw, tv.sh) * 0.9);
      gl.addColorStop(0, 'rgba(200,215,230,' + lum.toFixed(3) + ')'); gl.addColorStop(1, 'rgba(200,215,230,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = gl; c.fillRect(tv.x - tv.w * 0.2, tv.y - tv.h * 0.2, tv.w * 1.4, tv.h * 1.4); c.globalCompositeOperation = 'source-over';
    });
  }
  requestAnimationFrame(giro);
  window.__tv = { get TV() { return TV; }, get fuori() { return fuori; }, esci: function () { fuori = !fuori; ultCambio = (performance.now() - t0) / 1000; } };
})();
