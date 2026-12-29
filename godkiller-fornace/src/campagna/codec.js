// ============================================================
// codec.js — la radio da campo. Due ritratti (chi chiama e
// Nove), la frequenza in mezzo, il testo che si scrive da solo.
// I ritratti sono disegnati a mano a bassa risoluzione e
// ingranditi senza sfumare: la pixel art di GODKILLER I dentro
// la luce di GODKILLER II.
// ============================================================

(function (GK) {
  'use strict';

  var S = GK.storia;
  var el = null, audio = null;
  var stato = null;          // { righe, i, shown, t, fatto }
  var ritratti = {};

  // ------------------------------------------------ i ritratti
  var PW = 44, PH = 52;
  function tela() { var c = document.createElement('canvas'); c.width = PW; c.height = PH; return c; }
  function sfondo(g, a, b) {
    var gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
  }
  function busto(g, col, w) {
    g.fillStyle = col;
    g.beginPath(); g.moveTo(22 - w, PH); g.quadraticCurveTo(22 - w, 38, 22, 37); g.quadraticCurveTo(22 + w, 38, 22 + w, PH); g.fill();
  }
  var DISEGNA = {
    direttore: function (g, t) {
      sfondo(g, '#0c1a12', '#02060a');
      busto(g, '#14201a', 19);
      g.fillStyle = '#2a3a30'; g.beginPath(); g.moveTo(18, 38); g.lineTo(22, 47); g.lineTo(26, 38); g.fill();   // camicia
      g.fillStyle = '#5a1010'; g.fillRect(21, 40, 2, 8);                                                       // cravatta
      g.fillStyle = '#1e2c24'; g.beginPath(); g.ellipse(22, 24, 9, 11, 0, 0, 7); g.fill();                     // testa in ombra
      g.fillStyle = '#0a120e'; g.beginPath(); g.ellipse(22, 15, 10, 5, 0, 0, 7); g.fill();                     // capelli
      g.fillStyle = '#9affb0'; g.fillRect(17, 23, 3, 1); g.fillRect(25, 23, 3, 1);                             // il riflesso degli occhiali
      g.fillStyle = '#ff8a3a'; g.fillRect(29, 31, 2, 1);                                                       // la sigaretta
      g.fillStyle = 'rgba(160,200,170,.25)';
      for (var i = 0; i < 4; i++) { g.beginPath(); g.arc(31 + Math.sin(t * 1.5 + i) * 2, 28 - i * 4 - (t * 3 % 4), 1.6 + i * 0.4, 0, 7); g.fill(); }
    },
    edward: function (g, t) {
      sfondo(g, '#2a0606', '#060000');
      busto(g, '#e8e4dc', 19);
      g.fillStyle = '#c4211c'; g.fillRect(21, 40, 2, 9);
      g.fillStyle = '#d9b08c'; g.beginPath(); g.ellipse(22, 25, 8.5, 11, 0, 0, 7); g.fill();
      g.fillStyle = '#f4f2ee'; g.beginPath(); g.ellipse(22, 16, 10, 6, 0, 0, 7); g.fill(); g.fillRect(12, 16, 3, 10); g.fillRect(29, 16, 3, 10);
      g.fillStyle = '#ff2a1a'; g.fillRect(18, 24, 2, 2); g.fillRect(24, 24, 2, 2);
      g.fillStyle = '#7a3a2a'; g.fillRect(19, 32, 6, 1);
      if (Math.sin(t * 7) > 0.6) { g.fillStyle = 'rgba(255,40,30,.4)'; g.fillRect(0, (t * 40 | 0) % PH, PW, 3); }
    },
    commesso: function (g, t) {
      sfondo(g, '#061a08', '#010603');
      busto(g, '#2a3a2a', 17);
      g.fillStyle = '#4a7a3a'; g.fillRect(14, 40, 16, 12);                                                    // il grembiule
      g.fillStyle = '#6a6458'; g.fillRect(18, 30, 8, 6);                                                      // la ghiera
      g.fillStyle = '#3a362e'; for (var r = 0; r < 3; r++) g.fillRect(18, 31 + r * 2, 8, 1);
      var gl = g.createRadialGradient(22, 20, 1, 22, 20, 14);
      gl.addColorStop(0, '#f4ffd8'); gl.addColorStop(0.4, '#9aff5a'); gl.addColorStop(1, 'rgba(60,160,40,0)');
      g.fillStyle = gl; g.beginPath(); g.arc(22, 20, 14, 0, 7); g.fill();
      g.fillStyle = 'rgba(220,255,200,.9)'; g.beginPath(); g.ellipse(22, 20, 7, 9, 0, 0, 7); g.fill();
      g.strokeStyle = '#3a8a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(19, 24); g.lineTo(21, 16); g.lineTo(23, 22); g.lineTo(25, 15); g.stroke();
      if (Math.random() < 0.06) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, PW, PH); }
    },
    sette: function (g) {
      sfondo(g, '#141008', '#050302');
      busto(g, '#3a3a2a', 18);
      g.fillStyle = '#b08a6a'; g.beginPath(); g.ellipse(22, 25, 8, 10.5, 0, 0, 7); g.fill();
      g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(22, 16, 9, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#e8e0d0'; g.save(); g.translate(22, 22); g.rotate(-0.35); g.fillRect(-11, -2, 22, 4); g.restore();   // la benda
      g.fillStyle = '#8a1018'; g.fillRect(17, 21, 4, 3); g.fillRect(24, 33, 3, 6); g.fillRect(13, 42, 5, 3);
      g.fillStyle = '#1a1410'; g.fillRect(25, 25, 2, 1);
    },
    fanciullo: function (g, t) {
      sfondo(g, '#101010', '#000');
      for (var y = 38; y < PH; y += 4) { g.fillStyle = (y / 4) % 2 ? '#5a5a5a' : '#2a2a2a'; g.fillRect(8, y, 28, 2); g.fillStyle = '#3a3a3a'; g.fillRect(8, y + 2, 28, 2); }
      g.fillStyle = '#8a8a86'; g.beginPath(); g.ellipse(22, 24, 9, 11, 0, 0, 7); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(18.5, 24, 2, 2.8, 0, 0, 7); g.ellipse(25.5, 24, 2, 2.8, 0, 0, 7); g.fill();
      // il coniglio in braccio
      g.fillStyle = '#c8c4bc'; g.beginPath(); g.ellipse(31, 43, 6, 5, 0, 0, 7); g.fill();
      g.fillRect(31, 30, 2, 9); g.fillRect(35, 31, 2, 8);
      g.fillStyle = '#300'; g.fillRect(32, 42, 1, 1);
      if (Math.sin(t * 2.3) > 0.97) { g.fillStyle = '#fff'; g.fillRect(18, 23, 1, 1); g.fillRect(25, 23, 1, 1); }
    },
    occhio: function (g, t) {
      sfondo(g, '#1a0a02', '#000');
      GK.occhio.disegna(g, 22, 26, 15, { apertura: 0.75 + 0.25 * Math.sin(t * 0.8), t: t, raggi: 0.8, gx: Math.sin(t * 0.9) * 0.5, gy: Math.cos(t * 0.7) * 0.3 });
    },
    nave: function (g, t) {
      sfondo(g, '#02140a', '#000');
      g.strokeStyle = '#1f6a3a'; g.lineWidth = 2; g.strokeRect(6, 8, 32, 26);
      g.fillStyle = '#5affb0';
      for (var r = 0; r < 4; r++) g.fillRect(9, 12 + r * 5, 6 + ((r * 7 + Math.floor(t * 2)) % 18), 2);
      if ((t * 2 % 1) < 0.5) g.fillRect(9, 32, 3, 1);
      g.fillStyle = '#0a2a16'; g.fillRect(14, 36, 16, 4); g.fillRect(8, 40, 28, 12);
      g.fillStyle = '#5affb0'; g.fillRect(32, 44, 2, 2);
    },
    nove: function (g) {
      sfondo(g, '#061018', '#01040a');
      busto(g, '#2b3a4e', 19);
      g.fillStyle = '#4e7fa8'; g.fillRect(14, 42, 4, 10); g.fillRect(26, 42, 4, 10);
      g.fillStyle = '#2b3a4e'; g.beginPath(); g.ellipse(22, 23, 10, 12, 0, 0, 7); g.fill();
      g.fillStyle = '#7fd4ff'; g.beginPath(); g.moveTo(13, 22); g.quadraticCurveTo(22, 17, 31, 22); g.lineTo(30, 27); g.quadraticCurveTo(22, 24, 14, 27); g.fill();
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(16, 21, 6, 1);
      g.fillStyle = '#6d0f1c'; g.fillRect(26, 31, 2, 2); g.fillRect(17, 36, 1, 2);
    },
  };

  function ritratto(id) {
    if (!ritratti[id]) ritratti[id] = tela();
    return ritratti[id];
  }
  function disegnaRitratto(id, t, glitch) {
    var c = ritratto(id), g = c.getContext('2d');
    (DISEGNA[id] || DISEGNA.direttore)(g, t);
    // righe del tubo
    g.fillStyle = 'rgba(0,0,0,.28)';
    for (var y = 0; y < PH; y += 2) g.fillRect(0, y, PW, 1);
    if (glitch) {
      for (var k = 0; k < 3; k++) {
        var yy = Math.random() * PH | 0, hh = 2 + Math.random() * 5 | 0;
        g.drawImage(c, 0, yy, PW, hh, (Math.random() - 0.5) * 10, yy, PW, hh);
      }
    }
    return c;
  }

  // ------------------------------------------------ la finestra
  function costruisci() {
    el = document.createElement('div');
    el.id = 'codec';
    el.innerHTML =
      '<div class="cd-box">' +
      '  <div class="cd-top">' +
      '    <div class="cd-ritr cd-sx"><canvas></canvas><b class="cd-nome"></b></div>' +
      '    <div class="cd-mid"><div class="cd-ptt">PTT</div><div class="cd-freq">140.66</div><div class="cd-barre"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="cd-mem">MEMORY</div></div>' +
      '    <div class="cd-ritr cd-dx"><canvas></canvas><b>NOVE</b></div>' +
      '  </div>' +
      '  <div class="cd-testo"><span class="cd-chi"></span><span class="cd-riga"></span></div>' +
      '  <div class="cd-rubrica"></div>' +
      '  <div class="cd-piede">tocca · E · INVIO: avanti &nbsp;·&nbsp; ESC: chiudi</div>' +
      '</div><div class="cd-neve"></div>';
    document.getElementById('ui').appendChild(el);
    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('button')) return;
      e.preventDefault();
      avanti();
    });
  }

  function init(a) { audio = a; if (!el) costruisci(); }

  function aperto() { return !!stato; }

  function mostraRiga() {
    var r = stato.righe[stato.i];
    var chi = r[0];
    var C = S.CONTATTI[chi] || S.CONTATTI.direttore;
    var parla = chi === 'nove' ? 'dx' : 'sx';
    if (chi !== 'nove') { stato.sx = chi; }
    el.querySelector('.cd-chi').textContent = C.nome + ':';
    el.querySelector('.cd-nome').textContent = (S.CONTATTI[stato.sx] || {}).nome || '';
    el.querySelector('.cd-freq').textContent = (S.CONTATTI[stato.sx] || {}).freq || '---.--';
    el.classList.toggle('parla-dx', parla === 'dx');
    el.classList.toggle('parla-sx', parla === 'sx');
    el.classList.toggle('rosso', (stato.sx === 'edward' || stato.sx === 'occhio'));
    stato.shown = 0; stato.t = 0;
    stato.fx = r[2] || null;
    stato.auto = stato.fx === 'taglia' ? 0.35 : 0;
    if (stato.fx === 'static') { el.classList.remove('neve'); void el.offsetWidth; el.classList.add('neve'); if (audio) audio.play('static', { vol: 0.8 }); }
    if (stato.fx === 'glitch') { stato.glitchT = 1.2; if (GK.main && GK.main.glitch) GK.main.glitch(0.9); }
    el.querySelector('.cd-riga').innerHTML = '';
  }

  function formatta(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/\[([^\]]+)\]/g, '<b>[$1]</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>');
  }

  // apri una conversazione: righe = [[chi, testo, fx], ...]
  function apri(righe, fatto, opt) {
    if (!el) costruisci();
    if (!righe || !righe.length) { if (fatto) fatto(); return; }
    stato = { righe: righe, i: 0, shown: 0, t: 0, fatto: fatto || null, sx: 'direttore', ring: (opt && opt.subito) ? 0 : 0.75, glitchT: 0 };
    for (var i = 0; i < righe.length; i++) if (righe[i][0] !== 'nove') { stato.sx = righe[i][0]; break; }
    el.querySelector('.cd-rubrica').innerHTML = '';
    el.classList.remove('rubrica');
    el.classList.add('on');
    el.classList.toggle('squilla', stato.ring > 0);
    el.querySelector('.cd-chi').textContent = '';
    el.querySelector('.cd-riga').textContent = stato.ring > 0 ? '· · · chiamata in arrivo · · ·' : '';
    el.querySelector('.cd-freq').textContent = (S.CONTATTI[stato.sx] || {}).freq || '---.--';
    el.querySelector('.cd-nome').textContent = (S.CONTATTI[stato.sx] || {}).nome || '';
    if (audio) audio.play('codec', { vol: 0.9 });
    if (stato.ring <= 0) mostraRiga();
  }

  function chiudi() {
    if (!stato) return;
    var f = stato.fatto;
    stato = null;
    el.classList.remove('on', 'neve', 'rubrica', 'squilla');
    if (f) f();
  }

  function avanti() {
    if (!stato) return;
    if (stato.rubrica) return;
    if (stato.ring > 0) { stato.ring = 0; el.classList.remove('squilla'); mostraRiga(); return; }
    var r = stato.righe[stato.i];
    if (stato.shown < detto(r).length) { stato.shown = detto(r).length; scrivi(); return; }
    stato.i++;
    if (stato.i >= stato.righe.length) { chiudi(); return; }
    mostraRiga();
  }

  // la rubrica: chi chiamare
  function rubrica(conosciuti, st, fatto) {
    if (!el) costruisci();
    stato = { righe: [], i: 0, rubrica: true, fatto: fatto, sx: conosciuti[0] || 'direttore', glitchT: 0, ring: 0 };
    el.classList.add('on', 'rubrica');
    el.classList.remove('parla-dx', 'squilla', 'rosso');
    el.querySelector('.cd-chi').textContent = 'CODEC';
    el.querySelector('.cd-riga').textContent = 'chi vuoi chiamare?';
    var box = el.querySelector('.cd-rubrica');
    box.innerHTML = '';
    conosciuti.forEach(function (id) {
      var C = S.CONTATTI[id];
      var b = document.createElement('button');
      b.className = 'btn small';
      b.innerHTML = '<em>' + C.freq + '</em> ' + C.nome;
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var righe = S.consiglio(id, st);
        stato.rubrica = false;
        stato.fatto = null;
        el.classList.remove('rubrica');
        apri(righe, fatto, { subito: true });
      });
      box.appendChild(b);
    });
    var x = document.createElement('button');
    x.className = 'btn small ghost'; x.textContent = 'CHIUDI';
    x.addEventListener('click', function (e) { e.stopPropagation(); stato.rubrica = false; chiudi(); });
    box.appendChild(x);
    if (audio) audio.play('ui', { vol: 0.8 });
  }

  /* la riga intera, nella lingua scelta (lingua.js): qui si scrive una lettera alla volta */
  function detto(r) { return window.tr ? window.tr(r[1]) : r[1]; }
  function scrivi() {
    var r = stato.righe[stato.i];
    el.querySelector('.cd-riga').innerHTML = formatta(detto(r).slice(0, Math.floor(stato.shown)));
  }

  function update(dt, t) {
    if (!stato || !el) return;
    if (stato.ring > 0) {
      stato.ring -= dt;
      if (stato.ring <= 0) { el.classList.remove('squilla'); mostraRiga(); }
    } else if (!stato.rubrica && stato.righe[stato.i]) {
      var r = stato.righe[stato.i];
      if (stato.shown < detto(r).length) {
        var prima = Math.floor(stato.shown);
        stato.shown = Math.min(detto(r).length, stato.shown + dt * 52);
        if (Math.floor(stato.shown) !== prima) {
          scrivi();
          if (audio && prima % 3 === 0 && r[0] !== 'nove') audio.play('blip', { vol: 0.6 });
        }
      } else if (stato.auto > 0) {
        stato.auto -= dt;
        if (stato.auto <= 0) { if (GK.main && GK.main.glitch) GK.main.glitch(0.8); if (audio) audio.play('static', { vol: 0.7 }); avanti(); if (!stato) return; }
      }
    }
    stato.glitchT = Math.max(0, (stato.glitchT || 0) - dt);
    var sxId = stato.sx;
    // il Direttore, verso la fine, a volte ha un'altra faccia
    if (sxId === 'direttore' && GK.main && GK.main.state && GK.main.state.camp && (GK.main.state.camp.fronte || 1) >= 3 && Math.random() < 0.02 * ((GK.main.state.camp.fronte || 1) - 2)) sxId = 'occhio';
    var cs = el.querySelector('.cd-sx canvas'), cd = el.querySelector('.cd-dx canvas');
    var a = disegnaRitratto(sxId, t, stato.glitchT > 0 || (sxId === 'fanciullo' && Math.random() < 0.1));
    var b = disegnaRitratto('nove', t, false);
    if (cs.width !== PW) { cs.width = PW; cs.height = PH; cd.width = PW; cd.height = PH; }
    cs.getContext('2d').drawImage(a, 0, 0);
    cd.getContext('2d').drawImage(b, 0, 0);
    var barre = el.querySelectorAll('.cd-barre i');
    for (var i = 0; i < barre.length; i++) barre[i].style.opacity = (i < 3 + Math.round(Math.random() * 5)) ? '1' : '.2';
  }

  GK.codec = { init: init, apri: apri, chiudi: chiudi, avanti: avanti, rubrica: rubrica, aperto: aperto, update: update, ritratto: disegnaRitratto };
}(window.GK));
