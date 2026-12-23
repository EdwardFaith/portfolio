/* ============================================================
   LA TIMELINE DEL MONTATORE — il piano del montaggio, visibile e da toccare.
   Dall'alto:
     righello   i secondi e le battute
     sezioni    intro, strofa, break, build, drop, rit., fine (colori)
     strumenti  batteria (rosso), basso (rosso scuro), voce (bianco), synth (grigio)
     disegni    i pezzi del montaggio: i disegni di liminal.exe, RADIO (Radio KaOsS), il nero
     effetti    feedback, datamosh, slitscan, profondita' (quando e quanto)
     testo      le righe della canzone, a tempo
   Cosa si fa:
     clic                 si va a quel punto
     clic su un pezzo     si apre la scheda: il disegno, l'effetto, come entra, bloccarlo, dividerlo...
     trascinare un taglio lo si sposta (si aggancia al battere; con Alt si muove libero)
     trascinare una riga  la si sposta nel tempo
     rotellina            zoom; trascinare il vuoto: scorrere
   Quello che tocchi si blocca (il lucchetto): "rigenera" rifa' il resto e lo tiene.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var box = document.getElementById('timeline'), cv = document.getElementById('tl'), pop = document.getElementById('tlpop');
  if (!box || !cv) return;
  var c = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  var v0 = 0, v1 = 60, sel = null, trascina = null, giaVisto = null;
  var Y = { righello: [0, 16], sezioni: [16, 34], strumenti: [34, 64], disegni: [64, 104], effetti: [104, 136], testo: [136, 168] };
  var COL = { intro: '#3a3a42', strofa: '#4a2424', 'break': '#26262c', build: '#7a3a1a', drop: '#c4211c', rit: '#8a1a1a', fine: '#3a3a42' };
  var COLFX = { feedback: '#c9a227', datamosh: '#9c27b0', slitscan: '#26a6c9', profondita: '#e6e0d6', quattro: '#ff5a3c', nove: '#ff8a3c', rotazione: '#3cc98a', caleido: '#e04ad0', specchio: '#7a8cff', tunnel: '#3c9cff', onda: '#2ad4c9', negativo: '#ffffff', strobo: '#ffe14a' };
  var CORSIA = { feedback: 0, datamosh: 0, slitscan: 0, profondita: 0, rotazione: 1, caleido: 1, specchio: 1, tunnel: 1, onda: 1, quattro: 2, nove: 2, negativo: 3, strobo: 3 };
  var FONT = '10px Consolas,"Lucida Console","DejaVu Sans Mono",monospace';
  function misura() { var w = cv.parentNode.clientWidth, h = 168; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  addEventListener('resize', misura); misura();
  function X(t) { return (t - v0) / (v1 - v0) * cv.width / dpr; }
  function T(x) { return v0 + x / (cv.width / dpr) * (v1 - v0); }
  function aggancia(t, A, libero) { if (libero || !A) return t; var b = A.beat, k = Math.round((t - A.t0) / b); return Math.max(0, A.t0 + k * b); }

  function disegna() {
    requestAnimationFrame(disegna);
    if (box.offsetParent === null) return;
    var w = cv.width / dpr, h = cv.height / dpr, tr = M.traccia();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#050506'; c.fillRect(0, 0, w, h); c.font = FONT; c.textBaseline = 'middle';
    if (!tr || !tr.an) { c.fillStyle = '#5b6370'; c.fillText('la timeline apparira\' qui quando carichi una traccia', 10, h / 2); return; }
    var A = tr.an, P = tr.piano || [], t = M.tempoOra(), i, k;
    if (giaVisto !== tr) { giaVisto = tr; v0 = 0; v1 = Math.min(A.dur, 60); sel = null; chiudi(); }
    if (tr.live) { v1 = t + 4; v0 = Math.max(0, v1 - 34); }   // dal vivo: la finestra scorre con il tempo
    // segue la testina quando suona
    if (!M.audio.paused && !trascina && (t > v1 - (v1 - v0) * 0.1 || t < v0)) { var d = v1 - v0; v0 = Math.max(0, t - d * 0.2); v1 = v0 + d; }
    // il righello: secondi e battute
    var bar = A.beat * 4, pxBar = X(bar) - X(0), passoB = pxBar > 40 ? 1 : pxBar > 12 ? 4 : 16;
    for (k = Math.max(0, Math.floor((v0 - A.t0) / bar)); A.t0 + k * bar < v1; k++) {
      if (k % passoB) continue; var x = X(A.t0 + k * bar);
      c.fillStyle = '#1b1b20'; c.fillRect(x, Y.righello[1], 1, h - Y.righello[1]);
      c.fillStyle = '#5b6370'; c.fillText(String(k + 1), x + 2, 7);
    }
    // le sezioni
    A.sezioni.forEach(function (s) { var a = X(s.t0), b = X(Math.min(s.t1, A.dur)); if (b < 0 || a > w) return; c.fillStyle = COL[s.tipo] || '#333'; c.fillRect(a, Y.sezioni[0] + 1, b - a - 1, 14); if (b - a > 34) { c.fillStyle = '#f1ece4'; c.fillText(s.tipo.toUpperCase(), a + 3, Y.sezioni[0] + 8); } });
    // gli strumenti
    var SR = A.strumenti, y0 = Y.strumenti[0], hh = Y.strumenti[1] - Y.strumenti[0] - 2;
    var linee = SR ? [[SR.batteria, '#c4211c'], [SR.basso, '#6b1410'], [SR.voce, '#e6e0d6'], [SR.synth, '#5b6370']] : [[A.energia, '#9a948a']];
    linee.forEach(function (L) {
      c.strokeStyle = L[1]; c.lineWidth = 1; c.beginPath();
      for (var x = 0; x < w; x += 2) { var f = Math.floor(T(x) * A.fps), v = L[0][f] || 0; if (x === 0) c.moveTo(x, y0 + hh - v * hh); else c.lineTo(x, y0 + hh - v * hh); }
      c.stroke();
    });
    // i disegni (i pezzi del montaggio)
    var yd = Y.disegni[0], hd = Y.disegni[1] - Y.disegni[0] - 2;
    for (i = 0; i < P.length; i++) {
      var g = P[i], a2 = X(g.t0), b2 = X(Math.min(g.t1, A.dur)); if (b2 < 0 || a2 > w) continue;
      c.fillStyle = g.k === 'V' ? '#5a0f0c' : g.k === 'N' ? '#000' : '#1e1e24'; c.fillRect(a2, yd, Math.max(1, b2 - a2 - 1), hd);
      if (g === sel) { c.strokeStyle = '#f1ece4'; c.lineWidth = 2; c.strokeRect(a2 + 1, yd + 1, b2 - a2 - 3, hd - 2); }
      c.fillStyle = '#c4211c'; c.fillRect(a2, yd, 1, hd);
      if (b2 - a2 > 20) {
        c.save(); c.beginPath(); c.rect(a2, yd, b2 - a2 - 2, hd); c.clip();
        c.fillStyle = g.k === 'V' ? '#f1ece4' : '#c9c2b6';
        var nome = g.k === 'V' ? 'RADIO' + (g.cue && g.cue[0] && g.cue[0].f ? ' · ' + g.cue[0].f : '') : g.k === 'N' ? 'nero' : M.nomeDisegno(g.n);
        c.fillText((g.bloccato ? '■ ' : '') + nome, a2 + 4, yd + 10);
        c.fillStyle = '#7d8590'; c.fillText((g.mosh ? 'datamosh' : g.tessere ? (g.modoT || '') : 'discesa') + (g.fx && g.fx !== 'auto' ? ' · fx ' + g.fx : '') + (g.parola ? ' · "' + g.parola + '"' : ''), a2 + 4, yd + 25);
        c.restore();
      }
    }
    // gli effetti
    (P.fx || []).forEach(function (q) {
      var a3 = X(q.t0), b3 = X(q.t1); if (b3 < 0 || a3 > w) return;
      var r = CORSIA[q.m] || 0, y3 = Y.effetti[0] + 2 + r * 7.5;
      c.globalAlpha = 0.3 + 0.6 * Math.max(q.f0, q.f1); c.fillStyle = COLFX[q.m] || '#888'; c.fillRect(a3, y3, Math.max(2, b3 - a3), 6); c.globalAlpha = 1;
      if (r > 0 && b3 - a3 > 44) { c.fillStyle = '#000'; c.font = '9px monospace'; c.fillText(q.m, a3 + 2, y3 + 3.5); c.font = FONT; }
    });
    // il testo
    (tr.testo || []).forEach(function (r) {
      var x = X(r.t); if (x < -200 || x > w) return;
      c.fillStyle = '#c4211c'; c.fillRect(x, Y.testo[0], 2, Y.testo[1] - Y.testo[0]);
      c.fillStyle = r === (trascina && trascina.riga) ? '#fff' : '#c9c2b6'; var ii = tr.testo.indexOf(r), nx = tr.testo[ii + 2], spazio = (nx ? X(nx.t) : cv.width / dpr) - x - 8, s = r.r;
      while (s.length > 1 && c.measureText(s).width > spazio) s = s.slice(0, -2);
      if (s !== r.r) s = s.slice(0, -1) + '…';
      if (spazio > 12) c.fillText(s, x + 4, Y.testo[0] + 9 + (ii % 2) * 13);
    });
    // la testina
    var xt = X(t); c.fillStyle = '#ff3b2b'; c.fillRect(xt, 0, 2, h);
  }
  requestAnimationFrame(disegna);

  // ---------- il mouse ----------
  function dove(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function riga(y) { for (var k in Y) if (y >= Y[k][0] && y < Y[k][1]) return k; return null; }
  cv.addEventListener('wheel', function (e) {
    e.preventDefault(); var tr = M.traccia(); if (!tr) return;
    var p = dove(e), tm = T(p.x), f = e.deltaY > 0 ? 1.2 : 1 / 1.2, d = Math.max(2, Math.min(tr.an.dur, (v1 - v0) * f));
    v0 = Math.max(0, tm - (tm - v0) * d / (v1 - v0)); v1 = v0 + d;
  }, { passive: false });
  cv.addEventListener('mousedown', function (e) {
    var tr = M.traccia(); if (!tr || tr.live) return; var p = dove(e), rg = riga(p.y), P = tr.piano, i;
    trascina = { x0: p.x, v0: v0, v1: v1, mosso: false, rg: rg };
    if (rg === 'disegni') {
      for (i = 1; i < P.length; i++) if (Math.abs(X(P[i].t0) - p.x) < 5) { trascina.taglio = i; break; }
      if (trascina.taglio == null) for (i = 0; i < P.length; i++) if (T(p.x) >= P[i].t0 && T(p.x) < P[i].t1) { trascina.pezzo = P[i]; break; }
    } else if (rg === 'testo' && tr.testo) {
      var vic = null, dm = 8; tr.testo.forEach(function (r) { var dd = Math.abs(X(r.t) - p.x); if (dd < dm) { dm = dd; vic = r; } });
      trascina.riga = vic;
    }
  });
  addEventListener('mousemove', function (e) {
    if (!trascina) return; var tr = M.traccia(); if (!tr) return;
    var p = dove(e); if (Math.abs(p.x - trascina.x0) > 3) trascina.mosso = true; if (!trascina.mosso) return;
    var A = tr.an, P = tr.piano, tt = aggancia(T(p.x), A, e.altKey);
    if (trascina.taglio != null) {
      var i = trascina.taglio, a = P[i - 1], b = P[i]; tt = Math.max(a.t0 + 0.1, Math.min(b.t1 - 0.1, tt));
      a.t1 = tt; b.t0 = tt; a.bloccato = b.bloccato = true; trascina.cambiato = true;
    } else if (trascina.riga) { trascina.riga.t = Math.max(0, tt); trascina.cambiato = true; }
    else { var dx = (p.x - trascina.x0) / (cv.width / dpr) * (trascina.v1 - trascina.v0); v0 = Math.max(0, trascina.v0 - dx); v1 = v0 + (trascina.v1 - trascina.v0); }
  });
  addEventListener('mouseup', function (e) {
    if (!trascina) return; var tr = M.traccia(), tz = trascina; trascina = null; if (!tr) return;
    if (tz.cambiato) { if (tz.riga) tr.testo.sort(function (a, b) { return a.t - b.t; }); M.ricostruisci(); return; }
    if (tz.mosso) return;
    var p = dove(e);
    if (tz.pezzo) { sel = tz.pezzo; apri(sel, p.x); }
    else { M.vai(T(p.x)); chiudi(); }
  });

  // ---------- la scheda del pezzo ----------
  function chiudi() { if (pop) pop.style.display = 'none'; sel = null; }
  function opzioni(lista, val) { return lista.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === val ? ' selected' : '') + '>' + x[1] + '</option>'; }).join(''); }
  function apri(g, x) {
    if (!pop) return; var tr = M.traccia(), A = tr.an, P = tr.piano, i = P.indexOf(g);
    var dis = [['V', '◉ Radio KaOsS live'], ['N', '■ nero']].concat(M.disegni().map(function (d) { return [d.n, d.nome]; }));
    var fx = [['auto', 'automatico'], ['nessuno', 'nessuno']].concat(M.NOMI_FX.map(function (m) { return [m, m]; }));
    var en = [['discesa', 'scende nella pagina'], ['datamosh', 'datamosh']].concat(M.MODI.map(function (m) { return [m, 'a tessere: ' + m]; }));
    var fig = M.FIGURE.map(function (f) { return [f, f]; });
    var entra = g.mosh ? 'datamosh' : g.tessere ? (g.modoT || 'esplodi') : 'discesa';
    pop.innerHTML = '<b>' + g.t0.toFixed(2) + 's → ' + Math.min(g.t1, A.dur).toFixed(2) + 's · ' + (g.tipo || '').toUpperCase() + '</b>' +
      '<label>disegno <select data-k="n">' + opzioni(dis, g.k === 'S' ? g.n : g.k) + '</select></label>' +
      (g.k === 'V' ? '<label>figura <select data-k="fig">' + opzioni(fig, g.cue && g.cue[0] && g.cue[0].c === 'fig' ? g.cue[0].f : '') + '<option value="">(nessuna)</option></select></label>' : '') +
      '<label>effetto <select data-k="fx">' + opzioni(fx, g.fx || 'auto') + '</select></label>' +
      '<label>entra con <select data-k="entra">' + opzioni(en, entra) + '</select></label>' +
      '<label><input type="checkbox" data-k="blocco"' + (g.bloccato ? ' checked' : '') + '> bloccato (rigenera non lo tocca)</label>' +
      '<div><button data-a="dividi">dividi sul battere</button><button data-a="unisci">unisci al dopo</button><button data-a="vai">vai qui</button><button data-a="chiudi">chiudi</button></div>';
    pop.style.display = 'block'; pop.style.left = Math.max(0, Math.min(box.clientWidth - 280, x - 140)) + 'px';
    pop.onchange = function (e) {
      var k = e.target.dataset.k, v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (k === 'n') {
        if (v === 'V') { g.k = 'V'; g.cue = g.cue || [{ t: g.t0, c: 'fig', f: M.FIGURE[0], eff: 'esplode' }]; delete g.n; }
        else if (v === 'N') { g.k = 'N'; delete g.n; }
        else { g.k = 'S'; g.n = v; }
      } else if (k === 'fig') { g.cue = (g.cue || []).filter(function (q) { return q.c !== 'fig'; }); if (v) g.cue.unshift({ t: g.t0, c: 'fig', f: v, eff: 'esplode' }); }
      else if (k === 'fx') g.fx = v;
      else if (k === 'entra') { g.mosh = v === 'datamosh'; g.tessere = v !== 'discesa' && v !== 'datamosh'; if (g.tessere) g.modoT = v; if (g.mosh) (P.fx = P.fx || []).push({ t0: g.t0, t1: g.t0 + A.beat * 1.5, m: 'datamosh', f0: 0.95, f1: 0 }); }
      if (k !== 'blocco') g.bloccato = true; else g.bloccato = v;
      M.ricostruisci(); apri(g, x);
    };
    pop.onclick = function (e) {
      var a = e.target.dataset.a; if (!a) return;
      if (a === 'chiudi') { chiudi(); return; }
      if (a === 'vai') { M.vai(g.t0); return; }
      if (a === 'dividi') {
        var m = aggancia((g.t0 + g.t1) / 2, A); if (m <= g.t0 + 0.1 || m >= g.t1 - 0.1) return;
        var n = JSON.parse(JSON.stringify(g)); n.t0 = m; g.t1 = m; if (n.cue) n.cue = []; n.tessere = true; n.modoT = n.modoT || 'esplodi'; g.bloccato = n.bloccato = true;
        P.splice(i + 1, 0, n); M.ricostruisci(); apri(g, x);
      }
      if (a === 'unisci' && P[i + 1]) { g.t1 = P[i + 1].t1; P.splice(i + 1, 1); g.bloccato = true; M.ricostruisci(); apri(g, x); }
    };
  }
  // ---------- i bottoni sopra ----------
  function bt(id, f) { var b = document.getElementById(id); if (b) b.onclick = f; }
  bt('tl-rigenera', function () { M.ripianifica(); });
  bt('tl-tutto', function () { if (confirm('Rifare tutto il montaggio da capo? Le modifiche bloccate si perdono.')) M.rigeneraTutto(); });
  bt('tl-piu', function () { var m = (v0 + v1) / 2, d = Math.max(2, (v1 - v0) / 1.5); v0 = Math.max(0, m - d / 2); v1 = v0 + d; });
  bt('tl-meno', function () { var tr = M.traccia(), m = (v0 + v1) / 2, d = Math.min(tr ? tr.an.dur : 600, (v1 - v0) * 1.5); v0 = Math.max(0, m - d / 2); v1 = v0 + d; });
  bt('tl-tutta', function () { var tr = M.traccia(); if (tr) { v0 = 0; v1 = tr.an.dur; } });
  // dal telefono: la scheda del pezzo che sta suonando (li' non c'e' la riga da toccare)
  function apriOra() {
    var tr = M.traccia(); if (!tr || !tr.an || tr.live) return false;
    var t = M.tempoOra(), g = (tr.piano || []).filter(function (p) { return t >= p.t0 && t < p.t1; })[0]; if (!g) return false;
    sel = g; apri(g, X(t)); return true;
  }
  window.Timeline = { chiudi: chiudi, apriOra: apriOra };
})();
