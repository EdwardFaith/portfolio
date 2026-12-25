/* ============================================================
   liminal.exe — l'inferno dietro lo schermo.
   La pagina delle scelte e' un monitor acceso, in fondo a una cattedrale
   di server. Se stai fermo la camera si allontana e la si vede.
   E' la stessa interfaccia della pagina, non un altro sito: il nome,
   l'ora, il suono e il tasto coi quattro siti restano ESATTAMENTE dove
   sono (sono sul vetro), e dietro il mondo si allontana. Si sceglie
   subito anche da qui. Nel monitor resta solo l'occhio.
   Tutto sta su un asse: rosone, monitor, NON USCIRE, i quattro siti,
   «Torna alla pagina».
   La stanza e' costruita in Blender (liminal/stanza3d/cattedrale.py) e
   arriva a strati: navata, cavi, torri, altare, neon, cornice. Qui si
   muove solo la luce, e lo sguardo. Nei televisori delle torri girano i
   disegni animati (museo/disegni.webp) scritti in lettere (codice.js).
   Il suono e' fatto a mano col WebAudio.
   Lo usa avvio.js:  LiminalInferno.avvia({ L, sezione, base, daCapo })
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalInferno) return;

  var CSS = '' +
    '#liminal canvas.inferno{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;visibility:hidden}' +
    /* il vetro: quello che resta fermo mentre il mondo si allontana */
    '#liminal .inf-vetro{position:fixed;inset:0;z-index:45;pointer-events:none;visibility:hidden}#liminal .inf-vetro>*{position:absolute;box-sizing:border-box;margin:0}#liminal .inf-vetro button{pointer-events:auto}' +
    '#liminal.lm-fuori{overflow:hidden!important;touch-action:none;cursor:default}#liminal.lm-fuori .inf-vetro{visibility:visible}#liminal.lm-fuori.sul-monitor{cursor:pointer}' +
    '#liminal.lm-fuori .lm-prima .lm-testata,#liminal.lm-fuori .lm-prima .lm-quattro{visibility:hidden}' +
    '#liminal .inf-vetro .lm-quattro{background:rgba(5,2,2,.90);border-color:rgba(255,232,210,.46)}#liminal .inf-vetro .lm-quattro .scelta{border-color:rgba(255,232,210,.26)}#liminal .inf-vetro .lm-quattro .scelta:first-child{border-left-color:transparent}' +
    '#liminal .inf-torna{display:flex;align-items:center;justify-content:center;gap:12px;min-height:44px;padding:0 18px;background:none;border:0;color:#fff4e4;font:300 clamp(18px,1.5vw,27px)/1 "Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;cursor:pointer;text-shadow:0 0 12px #000,0 0 4px #000;transform:translateX(-50%);opacity:0;transition:color .2s}' +
    '#liminal .inf-torna svg{width:1.05em;height:1.05em;color:#ff4a38;transition:transform .3s cubic-bezier(.2,.8,.2,1)}#liminal .inf-torna:hover svg,#liminal .inf-torna:focus-visible svg{transform:scale(1.25)}' +
    '#liminal .inf-torna span{padding-bottom:5px;margin-top:5px;background:linear-gradient(#ff4a38,#ff4a38) 0 100%/100% 1px no-repeat;transition:background-size .3s}#liminal .inf-torna:hover span,#liminal .inf-torna:focus-visible span{background-size:100% 3px}#liminal .inf-torna:focus-visible{outline:2px solid #fff4e4;outline-offset:-2px;border-radius:4px}' +
    /* il suono: nella testata, e nella storia in basso a sinistra (li' non c'e' niente da coprire) */
    '#liminal .inf-suono{width:34px;height:34px;padding:0;display:flex;align-items:center;justify-content:center;color:#f1ece4;background:rgba(8,3,3,.6);border:1px solid rgba(255,232,210,.5);border-radius:50%;cursor:pointer;transition:border-color .2s,background .2s,opacity .3s,visibility .3s}' +
    '#liminal .inf-suono::before{content:"";position:absolute;width:46px;height:46px}' +
    '#liminal .inf-suono svg{position:relative;width:17px;height:17px;display:block}#liminal .inf-suono[aria-pressed="false"] svg{opacity:.6}' +
    '#liminal .inf-suono:hover,#liminal .inf-suono:focus-visible{border-color:#fff;background:#c4211c;outline:none}' +
    '#liminal .inf-suono.basso{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:46;width:42px;height:42px;opacity:0;visibility:hidden}#liminal .inf-suono.basso.si{opacity:1;visibility:visible}' +
    '@media (max-width:600px){#liminal .inf-torna{font-size:clamp(17px,4.9vw,22px)}}';

  function rng(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeQ(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

  /* ---------------- le immagini di Blender ----------------
     FORMATI: quanto si vede intorno al centro del rosone, in raggi del rosone (sinistra, destra, sopra, sotto).
     ALTARE: larghezza dell'inquadratura, quanto sta sopra e sotto il centro dell'insegna, larghezza dell'insegna.
     TORRE: larga 1, alta 2.6; i due schermi (centro x, centro y dall'alto, larghezza). Sono i numeri di cattedrale.py */
  var FORMATI = { largo: [3.1, 3.1, 1.02, 1.85], alto: [1.35, 1.35, 1.75, 3.25] }, ALTARE = [3.3, 0.5, 1.55, 1.46];
  var TORRE = { h: 2.6, s: [[0.52, 0.67, 0.60], [0.50, 1.62, 0.52]] }, CORNICE = 0.115, foto = {};
  function nomi(fmt) { return [fmt + '-lontano', fmt + '-cavi', 'altare', 'altare-neon', 'cornice', 'torre']; }
  function carica(base, fmt, fatto) { nomi(fmt).forEach(function (n) { if (foto[n]) return; var im = foto[n] = new Image(); im.onload = fatto; im.src = base + 'liminal/stanza3d/' + n + '.webp?v=3'; }); }
  function pronta(fmt) { return nomi(fmt).every(function (n) { return foto[n] && foto[n].complete && foto[n].naturalWidth; }); }

  /* ---------------- dove sta ogni cosa ----------------
     B e' il tasto coi quattro siti, misurato sulla pagina: resta dov'e'. Il monitor e l'insegna si prendono lo spazio
     che c'e' fra la testata e il tasto; il rosone sta dietro al monitor, con lo stesso centro */
  function geometria(sez) {
    var W = innerWidth, H = innerHeight, G = { W: W, H: H }, b = dove(sez.querySelector('.lm-quattro'), sez), t = dove(sez.querySelector('.lm-testata'), sez);
    G.B = b; G.T = t; G.alto = W / H < 0.95; G.fmt = G.alto ? 'alto' : 'largo'; G.basso = H < 480;
    var su = G.alto ? t.y + t.h + H * 0.022 : G.basso ? 14 : Math.max(24, H * 0.045), giu = b.y - (G.basso ? 12 : H * 0.034), spazio = giu - su;
    G.iw = Math.min(W * (G.alto ? 0.84 : 0.42), spazio * (G.alto ? 1.05 : 1.02), 860);          // l'insegna: larga
    var ih = G.iw * 0.25 / ALTARE[3], collo = Math.max(10, G.iw * 0.055);
    var hm = spazio - ih - collo;                                                                 // quello che resta e' il monitor, con la cornice
    G.f = Math.min(hm / (H + 2 * 0.075 * Math.min(W, H)), G.alto ? 0.62 : G.basso ? 0.5 : 0.41); G.bordo = 0.075 * Math.min(W, H) * G.f;
    G.sw = W * G.f; G.sh = H * G.f; G.cx1 = W / 2; G.cy1 = giu - ih - collo - G.bordo - G.sh / 2; G.x0 = G.cx1 - G.sw / 2; G.y0 = G.cy1 - G.sh / 2;
    G.iy = giu - ih / 2;
    G.gx = W / 2; G.gy = G.cy1; G.R = G.alto ? Math.max(W * 0.46, G.sh * 0.62) : Math.max(H * 0.53, G.sw * 0.72);
    var k = FORMATI[G.fmt]; G.R = Math.max(G.R, (W / 2 * 1.05) / k[0], (H - G.gy) * 1.04 / k[3], G.gy * 1.04 / k[2]);   // la navata riempie sempre tutto
    G.tw = G.alto ? 0 : Math.min(H / TORRE.h * 1.06, W * 0.235);                                  // le torri: solo se c'e' posto ai lati
    G.th = Math.max(H * 1.06, G.tw * TORRE.h); G.tw = G.tw ? G.th / TORRE.h : 0; G.tx = Math.min(0, W * 0.185 - G.tw);
    G.pareti = [];
    if (G.tw) [0, 1].forEach(function (lato) { TORRE.s.forEach(function (q) { var w = q[2] * G.tw, x = G.tx + (q[0] - q[2] / 2) * G.tw; G.pareti.push([lato ? W - x - w : x, -H * 0.03 + (q[1] - q[2] * 0.375) * G.tw, w]); }); });
    return G;
  }
  // la posizione vera nella pagina, anche mentre la sezione e' rimpicciolita
  function dove(el, sez) { var x = 0, y = 0, w = el.offsetWidth, h = el.offsetHeight; while (el && el !== sez) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x: x, y: y, w: w, h: h }; }

  /* ---------------- il suono ---------------- */
  function creaSuono() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ac; try { ac = new AC(); } catch (e) { return null; }
    var out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    var comp = ac.createDynamicsCompressor(); comp.connect(out);
    var buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    function rumore(filtro, f, q, g) { var s = ac.createBufferSource(); s.buffer = buf; s.loop = true; var b = ac.createBiquadFilter(); b.type = filtro; b.frequency.value = f; b.Q.value = q; var gg = ac.createGain(); gg.gain.value = g; s.connect(b); b.connect(gg); gg.connect(comp); s.start(); return gg; }
    // il ronzio basso: tre seghe stonate sotto un passa-basso che respira
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 6; var gD = ac.createGain(); gD.gain.value = 0.2; lp.connect(gD); gD.connect(comp);
    [36.7, 37.3, 55.1].forEach(function (fq) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.connect(lp); o.start(); });
    var lfo = ac.createOscillator(); lfo.frequency.value = 0.06; var lg = ac.createGain(); lg.gain.value = 45; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    // la corrente: i 50 Hz e le armoniche
    var h = ac.createOscillator(); h.type = 'square'; h.frequency.value = 50; var hf = ac.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 150; hf.Q.value = 3; var hg = ac.createGain(); hg.gain.value = 0.025; h.connect(hf); hf.connect(hg); hg.connect(comp); h.start();
    var fuoco = rumore('bandpass', 1400, 0.8, 0), lava = rumore('lowpass', 90, 0.7, 0.35), neve = rumore('highpass', 3500, 0.7, 0.012);
    var vivo = true;
    var tm = setInterval(function () {   // il fuoco crepita: piccoli scoppi sparsi
      if (!vivo) return; var t0 = ac.currentTime;
      for (var k = 0; k < 3; k++) if (Math.random() < 0.55) { var tt = t0 + Math.random() * 0.12; fuoco.gain.setValueAtTime(0.04 + Math.random() * 0.16, tt); fuoco.gain.exponentialRampToValueAtTime(0.0008, tt + 0.02 + Math.random() * 0.05); }
    }, 120);
    function ringhio() {   // le tre gole, una dopo l'altra: seghe che scendono, distorte; le tv gracchiano
      if (!vivo) return; var t = ac.currentTime + 0.05;
      var ws = ac.createWaveShaper(), cu = new Float32Array(256); for (var j = 0; j < 256; j++) cu[j] = Math.tanh((j / 128 - 1) * 4); ws.curve = cu;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; var g = ac.createGain(); g.gain.value = 0; ws.connect(f); f.connect(g); g.connect(comp);
      [0, 0.35, 0.8].forEach(function (dt, k) {
        var o = ac.createOscillator(), b = 58 + k * 9; o.type = 'sawtooth'; o.frequency.setValueAtTime(b * 1.4, t + dt); o.frequency.exponentialRampToValueAtTime(b * 0.8, t + dt + 1.8);
        var am = ac.createOscillator(), amg = ac.createGain(); am.frequency.value = 23 + k * 4; amg.gain.value = b * 0.15; am.connect(amg); amg.connect(o.frequency);
        o.connect(ws); o.start(t + dt); am.start(t + dt); o.stop(t + dt + 2.2); am.stop(t + dt + 2.2);
      });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.3); g.gain.setValueAtTime(0.3, t + 2.2); g.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
      neve.gain.setValueAtTime(0.06, t + 0.1); neve.gain.exponentialRampToValueAtTime(0.012, t + 1.5);
      setTimeout(function () { try { ws.disconnect(); g.disconnect(); } catch (e) { } }, 4000);
    }
    var ultimo = -1;
    return {
      volume: function (v) { if (Math.abs(v - ultimo) < 0.01) return; ultimo = v; try { out.gain.setTargetAtTime(v, ac.currentTime, 0.3); } catch (e) { } },
      sveglia: function () { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(function () { }); },
      ringhio: ringhio,
      ferma: function () { vivo = false; clearInterval(tm); try { out.gain.setTargetAtTime(0, ac.currentTime, 0.06); } catch (e) { } setTimeout(function () { try { ac.close(); } catch (e) { } }, 500); }
    };
  }

  /* ---------------- tutto insieme ---------------- */
  function avvia(o) {
    var L = o.L, sez = o.sezione, BASE = o.base || '';
    if (!L || !sez) return null;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var cv = document.createElement('canvas'); cv.className = 'inferno'; cv.setAttribute('aria-hidden', 'true');
    L.insertBefore(cv, L.firstChild);
    var X = cv.getContext('2d', { alpha: false });
    var touch = matchMedia('(pointer:coarse)').matches, pagina = sez.parentNode;
    var cima = sez.querySelector('.lm-cima'), prima = sez.querySelector('.lm-prima'), descr = sez.querySelector('.descr'), filo = sez.querySelector('.lm-filo');

    /* il suono: lo stesso tasto in tre posti (la testata della pagina, il vetro, in basso nella storia) */
    var CHIAVE = 'liminal/suono', suonoSi = true, bts = [];
    try { suonoSi = localStorage.getItem(CHIAVE) !== '0'; } catch (e) { }
    var CASSA = '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>';
    var ONDE = '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    var MUTO = '<path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    function scriviBt() {
      bts.forEach(function (b) {
        b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + CASSA + (suonoSi ? ONDE : MUTO) + '</svg>';
        b.setAttribute('aria-pressed', suonoSi ? 'true' : 'false');
        b.setAttribute('aria-label', suonoSi ? 'suono acceso: clicca per spegnere' : 'suono spento: clicca per accendere'); b.title = suonoSi ? 'suono acceso' : 'suono spento';
      });
    }
    function tastoSuono(dentro, cl) { var b = document.createElement('button'); b.type = 'button'; b.className = 'inf-suono' + (cl || ''); dentro.appendChild(b); bts.push(b); return b; }

    /* IL VETRO: le copie della testata e del tasto coi quattro siti, nello stesso identico posto, e «Torna alla pagina» */
    var vetro = document.createElement('div'); vetro.className = 'inf-vetro';
    var vTesta = sez.querySelector('.lm-testata').cloneNode(true), vBarra = sez.querySelector('.lm-quattro').cloneNode(true), torna = document.createElement('button');
    torna.type = 'button'; torna.className = 'inf-torna';
    torna.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg><span>Torna alla pagina</span>';
    vetro.appendChild(vTesta); vetro.appendChild(vBarra); vetro.appendChild(torna); L.appendChild(vetro);
    tastoSuono(sez.querySelector('.lm-suono-posto')); tastoSuono(vTesta.querySelector('.lm-suono-posto')); var btBasso = tastoSuono(L, ' basso'); scriviBt();

    var G, strati = {}, DPR = 1;
    /* I DISEGNI ANIMATI nei televisori delle torri (tools/disegni-animati.py): cinque cicli di 16 fotogrammi, una riga per ciclo */
    var disegni = new Image(); disegni.src = BASE + 'museo/disegni.webp?v=1';
    var CICLI = 5, FOTO = 16, FW = 160, FH = 120;
    var schermi = [0, 2, 4, 3].map(function (q, i) { var c = tela(FW, FH); return { c: c, x: c.getContext('2d'), im: null, quale: q, cambio: -[0, 5, 2.5, 7][i] }; });
    /* scritti in codice: i quattro schermi stanno su un foglio, due per due, e codice.js lo riscrive in lettere. Senza WebGL2 restano i disegni */
    var COD = null, foglio = tela(FW * 2, FH * 2), fx = foglio.getContext('2d');
    try { COD = window.LiminalCodice ? LiminalCodice.crea(foglio, [geometria, avvia, creaSuono].map(String).join(' ')) : null; } catch (e) { COD = null; }
    function misuraLettere() {
      if (!COD || !G.pareti.length) return;
      var w = G.pareti[0][2], d = Math.min(window.devicePixelRatio || 1, 2), col = Math.round(Math.max(40, Math.min(56, w / 5))), rig = Math.round(col * 0.75 / 1.7), cw = Math.max(5, Math.round(w * d / col));
      COD.misura(cw * col * 2, Math.round(cw * 1.7) * rig * 2, col * 2, rig * 2);
    }
    var viva3 = false, calda = false;   // viva3: la stanza e' arrivata tutta. calda: gia' disegnata una volta di nascosto, cosi' la partenza non scatta
    function arrivata() { if (viva3 || !G || !pronta(G.fmt)) return; prepara(); if (z > 0) ultimoDisegno = 0; else scalda(); }
    function scalda() { if (calda) return; calda = true; disegna(0, performance.now()); cv.style.visibility = 'visible'; setTimeout(function () { if (z <= 0.0005) cv.style.visibility = ''; }, 400); }
    function strato(k, sc) { var c = strati[k] || (strati[k] = tela(1, 1)); c.width = Math.round(G.W * sc); c.height = Math.round(G.H * sc); var x = c.getContext('2d'); x.setTransform(c.width / G.W, 0, 0, c.height / G.H, 0, 0); x.clearRect(0, 0, G.W, G.H); return x; }

    function prepara() {
      G = geometria(sez); viva3 = pronta(G.fmt);
      DPR = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 1.5, Math.sqrt(3400000 / (G.W * G.H)));
      misuraLettere();
      cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
      if (!viva3) carica(BASE, G.fmt, arrivata);
      var W = G.W, H = G.H, sc = Math.min(DPR, Math.sqrt(2600000 / (W * H))), x, q, R = G.R;
      // la navata, e i cavi
      x = strato('fondo', Math.min(sc, 1.25)); x.fillStyle = '#050101'; x.fillRect(0, 0, W, H); q = FORMATI[G.fmt];
      if (viva3) x.drawImage(foto[G.fmt + '-lontano'], G.gx - q[0] * R, G.gy - q[2] * R, (q[0] + q[1]) * R, (q[2] + q[3]) * R);
      else { var g0 = x.createRadialGradient(G.gx, G.gy, R * 0.2, G.gx, G.gy, R * 2.4); g0.addColorStop(0, '#b01a12'); g0.addColorStop(0.45, '#3a0705'); g0.addColorStop(1, '#050101'); x.fillStyle = g0; x.fillRect(0, 0, W, H); }
      x = strato('cavi', sc); if (viva3) x.drawImage(foto[G.fmt + '-cavi'], G.gx - q[0] * R, G.gy - q[2] * R, (q[0] + q[1]) * R, (q[2] + q[3]) * R);
      // le torri, una per lato (quella a destra e' allo specchio)
      x = strato('torri', sc);
      if (viva3 && G.tw) { x.drawImage(foto.torre, G.tx, -H * 0.03, G.tw, G.th); x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(foto.torre, G.tx, -H * 0.03, G.tw, G.th); x.restore(); }
      // l'altare e la luce dell'insegna
      var u = G.iw / ALTARE[3], ax = W / 2 - ALTARE[0] / 2 * u, ay = G.iy - ALTARE[1] * u, aw = ALTARE[0] * u, ah = (ALTARE[1] + ALTARE[2]) * u;
      x = strato('altare', sc); if (viva3) x.drawImage(foto.altare, ax, ay, aw, ah);
      x = strato('neon', sc); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); if (viva3) x.drawImage(foto['altare-neon'], ax, ay, aw, ah);
      // il monitor: la luce che fa intorno, poi la cornice (gli angoli restano, i lati si allungano)
      x = strato('monitor', sc); var gl = x.createRadialGradient(G.cx1, G.cy1, Math.min(G.sw, G.sh) * 0.4, G.cx1, G.cy1, Math.max(G.sw, G.sh) * 0.85); gl.addColorStop(0, 'rgba(10,3,2,.75)'); gl.addColorStop(0.55, 'rgba(10,3,2,.42)'); gl.addColorStop(1, 'rgba(10,3,2,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
      var b = G.bordo; x.fillStyle = '#020101'; x.fillRect(G.x0 - b * 0.4, G.y0 - b * 0.4, G.sw + b * 0.8, G.sh + b * 0.8);
      if (viva3) {
        var fc = foto.cornice, uu = fc.naturalWidth / 2, a = CORNICE * uu, an = 0.36 * uu, k = b / a, An = an * k, fw = fc.naturalWidth, fh = fc.naturalHeight, X0 = G.x0 - b, Y0 = G.y0 - b, FW2 = G.sw + 2 * b, FH2 = G.sh + 2 * b;
        [[0, 0, 0, 0], [fw - an, 0, FW2 - An, 0], [0, fh - an, 0, FH2 - An], [fw - an, fh - an, FW2 - An, FH2 - An]].forEach(function (p) { x.drawImage(fc, p[0], p[1], an, an, X0 + p[2], Y0 + p[3], An, An); });
        [[0], [fh - a]].forEach(function (p, i) { x.drawImage(fc, an, p[0], fw - 2 * an, a, X0 + An - 0.5, Y0 + (i ? FH2 - b : 0), FW2 - 2 * An + 1, b); });
        [[0], [fw - a]].forEach(function (p, i) { x.drawImage(fc, p[0], an, a, fh - 2 * an, X0 + (i ? FW2 - b : 0), Y0 + An - 0.5, b, FH2 - 2 * An + 1); });
      } else { x.strokeStyle = '#3a0d0a'; x.lineWidth = b * 0.7; x.strokeRect(G.x0 - b * 0.45, G.y0 - b * 0.45, G.sw + b * 0.9, G.sh + b * 0.9); }
      // il buio: gli angoli, la testata, e sotto ai tasti, dove si legge
      x = strato('buio', 0.5); var gv = x.createRadialGradient(W / 2, G.cy1, Math.min(W, H) * 0.36, W / 2, G.cy1, Math.hypot(W, H) * 0.62); gv.addColorStop(0, 'rgba(3,1,1,0)'); gv.addColorStop(0.62, 'rgba(3,1,1,.46)'); gv.addColorStop(1, 'rgba(2,0,0,.90)'); x.fillStyle = gv; x.fillRect(0, 0, W, H);
      var gt = x.createLinearGradient(0, 0, 0, G.T.y + G.T.h * 1.9); gt.addColorStop(0, 'rgba(3,1,1,' + (G.alto ? '.92' : '.88') + ')'); gt.addColorStop(0.5, 'rgba(3,1,1,' + (G.alto ? '.72' : '.62') + ')'); gt.addColorStop(1, 'rgba(3,1,1,0)'); x.fillStyle = gt; x.fillRect(0, 0, W, G.T.y + G.T.h * 1.9);
      [[G.T.x, W * (G.alto ? 0.42 : 0.17)], [W - G.T.x, W * (G.alto ? 0.36 : 0.15)]].forEach(function (q, i) {   // dietro al nome e all'ora: niente lucine che ci si confondono
        var lx = q[0] + (i ? -1 : 1) * q[1] * 0.42, ly = G.T.y + G.T.h / 2; x.save(); x.translate(lx, ly); x.scale(q[1] * 0.85, G.T.h * 1.25); var gn = x.createRadialGradient(0, 0, 0.35, 0, 0, 1); gn.addColorStop(0, 'rgba(5,1,1,.90)'); gn.addColorStop(1, 'rgba(5,1,1,0)'); x.fillStyle = gn; x.fillRect(-1, -1, 2, 2); x.restore(); });
      var yb = G.iy + G.iw * 0.09, gb = x.createLinearGradient(0, yb, 0, H); gb.addColorStop(0, 'rgba(3,1,1,0)'); gb.addColorStop(0.42, 'rgba(3,1,1,.62)'); gb.addColorStop(1, 'rgba(3,1,1,.94)'); x.fillStyle = gb; x.fillRect(0, yb, W, H - yb);
      // il vetro: ogni cosa dove sta nella pagina
      posa(vTesta, G.T); posa(vBarra, G.B); torna.style.left = W / 2 + 'px'; torna.style.top = Math.min(H - 50, G.B.y + G.B.h + Math.max(4, (H - G.B.y - G.B.h - 44) * 0.42)) + 'px';
      // l'occhio, nel monitor: al centro e un po' piu' grande
      cima.style.transform = ''; var c = dove(cima, sez), oc = Math.min(1.5, W * 0.96 / Math.max(1, dove(sez.querySelector('.lm-schermo,.lm-posto') || cima, sez).w * 0.80)); G.occhio = { x: W / 2 - (c.x + c.w / 2), y: H * 0.5 - (c.y + c.h / 2), s: Math.max(1, oc) };
      var r = rng(3); braci = []; for (var i = 0; i < (touch ? 26 : 46); i++) braci.push({ x: r() * W, y: r() * H, v: 6 + r() * 20, w: 2 + r() * 6, f: r() * 6, d: r() < 0.25 ? 2 : 1.2 });
    }
    function posa(el, b) { el.style.left = b.x + 'px'; el.style.top = b.y + 'px'; el.style.width = b.w + 'px'; el.style.height = b.h + 'px'; }
    var braci = [];

    /* gli schermi: un disegno che si muove; ogni tanto si rompe e diventa il prossimo */
    var rabbia = 0;
    function neve(t) {
      if (!G.pareti.length) return;
      var ok = disegni.complete && disegni.naturalWidth;
      schermi.forEach(function (s, i) {
        var c = s.x;
        if (t - s.cambio > 9 + i * 1.7) { s.cambio = t; s.quale = (s.quale + 1 + i % 2) % CICLI; }
        if (t - s.cambio < 0.3 || rabbia > 0.6 && Math.random() < 0.35 || !ok) {
          if (!s.im) s.im = c.createImageData(FW, FH);
          var d = s.im.data; for (var k = 0; k < d.length; k += 4) { var v = Math.random() * 230 | 0; d[k] = v; d[k + 1] = v * 0.86; d[k + 2] = v * 0.80; d[k + 3] = 255; }
          c.putImageData(s.im, 0, 0);
        } else {
          c.drawImage(disegni, (Math.floor(t * 11 + i * 5) % FOTO) * FW, s.quale * FH, FW, FH, 0, 0, FW, FH);
          for (var j = 0; j < 2; j++) if (Math.random() < 0.10 + rabbia * 0.6) { var y0 = Math.random() * FH | 0, hh = 2 + Math.random() * 8 | 0; c.drawImage(s.c, 0, y0, FW, hh, (Math.random() - 0.5) * 18, y0, FW, hh); }
        }
        if (COD && COD.vivo) fx.drawImage(s.c, (i % 2) * FW, (i / 2 | 0) * FH);
        else { c.fillStyle = 'rgba(0,0,0,.3)'; for (var yy = 0; yy < FH; yy += 3) c.fillRect(0, yy, FW, 1); }
      });
      if (COD) COD.stampa(t);
    }

    /* ---------------- la camera ---------------- */
    var z = 0, zDa = 0, zA = 0, zT0 = 0, zDur = 1, zCurva = easeQ, anim = false;
    var S = 1, cx = 0, cy = 0, sgX = 0, sgY = 0, mirX = 0, mirY = 0;   // sg: dove guarda, mir: dove sta il cursore (-1..1)
    function camera() {
      S = Math.pow(G.f, z);
      var u = G.f < 1 ? (1 - S) / (1 - G.f) : 0;
      cx = G.W / 2 + (G.cx1 - G.W / 2) * u; cy = G.H / 2 + (G.cy1 - G.H / 2) * u;
    }
    // k e' quanto la cosa e' vicina: 1 e' il monitor (e la pagina che ci sta dentro), 0 l'infinito. Chi e' lontano segue lo sguardo
    function piano(k, piu) {
      var Lk = Math.pow(S / G.f, k) * (piu || 1), a = (1 - k) * 30 * z * (G.alto ? 0.5 : 1);
      X.setTransform(Lk * DPR, 0, 0, Lk * DPR, (cx - G.cx1 * Lk - sgX * a) * DPR, (cy - G.cy1 * Lk - sgY * a * 0.6) * DPR);
    }
    var fuori = false;
    function applica() {
      camera();
      if (z <= 0.0005) {
        if (fuori) {
          fuori = false; pagina.inert = false; var ix = [].indexOf.call(vBarra.children, document.activeElement);
          ['transform', 'transformOrigin', 'clipPath', 'backgroundColor', 'willChange'].forEach(function (p) { sez.style[p] = ''; }); cima.style.transform = descr.style.opacity = filo.style.opacity = ''; prima.style.removeProperty('--z');
          cv.style.visibility = ''; L.classList.remove('lm-fuori', 'sul-monitor'); if (ix >= 0) sez.querySelectorAll('.lm-quattro .scelta')[ix].focus({ preventScroll: true });
        }
      } else {
        if (!fuori) {   // si parte: il vetro prende il posto della testata e del tasto, uguali identici
          fuori = true; var iy = [].indexOf.call(sez.querySelectorAll('.lm-quattro .scelta'), document.activeElement);
          prima.classList.remove('nasce'); cv.style.visibility = 'visible'; L.classList.add('lm-fuori'); pagina.inert = true; if (iy >= 0) vBarra.children[iy].focus({ preventScroll: true });
          sez.style.transformOrigin = '0 0'; sez.style.backgroundColor = '#060505'; sez.style.willChange = 'transform'; var extra = Math.max(0, sez.offsetHeight - G.H); sez.style.clipPath = extra ? 'inset(0 0 ' + extra + 'px 0)' : '';
        }
        sez.style.transform = 'translate(' + (cx - S * G.W / 2).toFixed(2) + 'px,' + (cy - S * G.H / 2).toFixed(2) + 'px) scale(' + S.toFixed(5) + ')';
        var e = easeQ(lim(z * 1.25)); prima.style.setProperty('--z', e.toFixed(3)); descr.style.opacity = filo.style.opacity = lim(1 - z * 2.6).toFixed(3);
        cima.style.transform = 'translate(' + (G.occhio.x * e).toFixed(2) + 'px,' + (G.occhio.y * e).toFixed(2) + 'px) scale(' + (1 + (G.occhio.s - 1) * e).toFixed(4) + ')';
        var vt = lim((z - 0.55) / 0.35); torna.style.opacity = vt.toFixed(3); torna.style.visibility = vt > 0.05 ? '' : 'hidden';
      }
      if (suono) suono.volume(suonoSi ? 0.09 * (0.3 + 0.7 * z) * (1 - 0.75 * Cora) : 0);   // un fondo appena sentito: l'ambiente non deve coprire niente
    }
    var vista = false;   // l'inferno si e' gia' visto almeno una volta
    function vaiA(t, ms, curva) { if (calmo) return; if (t === 1) vista = true; zDa = z; zA = t; zT0 = performance.now(); zDur = ms; zCurva = curva || easeQ; anim = true; giro(); }

    var tAvvio = performance.now(), ultimoDisegno = 0, ultimaNeve = 0, prossimoRingh = 9 + Math.random() * 8, inGiro = false;
    function giro() { if (!inGiro) { inGiro = true; requestAnimationFrame(passo); } }
    function passo(ora) {
      inGiro = false;
      if (!document.body.contains(L)) { chiudi(); return; }
      if (anim) { var p = lim((ora - zT0) / zDur); z = zDa + (zA - zDa) * zCurva(p); if (p >= 1) { z = zA; anim = false; } applica(); }
      if (z > 0) {
        if (anim || ora - ultimoDisegno > (touch ? 31 : 15)) { ultimoDisegno = ora; disegna((ora - tAvvio) / 1000, ora); }
        giro();
      } else if (anim) giro();   // il primo fotogramma puo' cadere esattamente a zero
    }
    /* il neon: acceso quasi sempre. Ogni tanto cede, due o tre colpi, e riparte */
    var neonDa = 0, neonA = 0, neonPross = 3;
    function luceNeon(t) {
      if (t > neonPross) { neonDa = t; neonA = t + 0.25 + Math.random() * 0.7; neonPross = t + 5 + Math.random() * 9; }
      if (t < neonA) return Math.sin((t - neonDa) * 61) + Math.sin((t - neonDa) * 37 + 1) > 0.1 ? 0.95 : 0.16;
      return 0.93 + 0.05 * Math.sin(t * 40) * Math.sin(t * 7);
    }
    function disegna(t, ora) {
      if (ora - ultimaNeve > 85) { ultimaNeve = ora; neve(t); }
      if (t > prossimoRingh) { prossimoRingh = t + 15 + Math.random() * 15; rabbia = 1; if (suono && suonoSi) suono.ringhio(); }
      rabbia = Math.max(0, rabbia - 0.008);
      if (touch) { mirX = Math.sin(t * 0.23) * 0.9; mirY = Math.sin(t * 0.17 + 1) * 0.7; }
      sgX += (mirX - sgX) * 0.045; sgY += (mirY - sgY) * 0.045;
      var W = G.W, H = G.H, i;
      X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#040101'; X.fillRect(0, 0, cv.width, cv.height);
      piano(0.22, 1.05); X.drawImage(strati.fondo, 0, 0, W, H);
      // il rosone respira; quando la stanza ringhia, avvampa
      X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.10 + 0.07 * Math.sin(t * 0.9) + rabbia * 0.35 * (0.6 + 0.4 * Math.sin(t * 31));
      var gf = X.createRadialGradient(G.gx, G.gy, G.R * 0.3, G.gx, G.gy, G.R * 1.9); gf.addColorStop(0, '#ff2a16'); gf.addColorStop(1, 'rgba(255,24,14,0)'); X.fillStyle = gf; X.fillRect(0, 0, W, H);
      X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      piano(0.5, 1.04); X.drawImage(strati.cavi, 0, 0, W, H);
      if (G.tw) {
        piano(0.72, 1.02); X.drawImage(strati.torri, 0, 0, W, H);
        for (i = 0; i < G.pareti.length; i++) schermo(G.pareti[i], i);
      }
      // la polvere accesa che sale
      piano(0.85); X.fillStyle = '#ff5a3c';
      for (i = 0; i < braci.length; i++) { var b = braci[i], y = b.y - (b.v * t) % (H * 1.1); if (y < -H * 0.05) y += H * 1.1; X.globalAlpha = 0.12 + 0.42 * Math.abs(Math.sin(t * 1.3 + b.f)); X.fillRect(b.x + Math.sin(t * 0.6 + b.f) * b.w * 4, y, b.d, b.d); }
      X.globalAlpha = 1;
      piano(1); X.drawImage(strati.altare, 0, 0, W, H);
      X.drawImage(strati.monitor, 0, 0, W, H);
      if (sopraMonitor) { X.strokeStyle = 'rgba(255,74,56,.95)'; X.lineWidth = 2; X.strokeRect(G.x0 - G.bordo - 3, G.y0 - G.bordo - 3, G.sw + 2 * G.bordo + 6, G.sh + 2 * G.bordo + 6); }
      X.setTransform(DPR, 0, 0, DPR, 0, 0); X.globalAlpha = lim(z * 1.5); X.drawImage(strati.buio, 0, 0, W, H);
      piano(1); X.globalCompositeOperation = 'lighter'; var ac = lim((z - 0.84) / 0.15); X.globalAlpha = luceNeon(t) * (ac < 1 && Math.sin(ora * 0.045) < 0.2 ? ac * 0.25 : ac); X.drawImage(strati.neon, 0, 0, W, H); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';   // il neon buca anche il buio. Si accende quando la camera arriva
    }
    function schermo(p, i) {   // il televisore: il disegno scritto in lettere, appena rosso, e la luce che fa
      var x = p[0], y = p[1], w = p[2], h = w * 0.75, m = w * 0.03, cod = COD && COD.vivo;
      if (cod) { var cw = COD.tela.width / 2, ch = COD.tela.height / 2; X.drawImage(COD.tela, (i % 2) * cw, (i / 2 | 0) * ch, cw, ch, x + m, y + m, w - 2 * m, h - 2 * m); } else X.drawImage(schermi[i].c, x + m, y + m, w - 2 * m, h - 2 * m);
      X.globalCompositeOperation = 'multiply'; X.fillStyle = '#d63a20'; X.fillRect(x, y, w, h);
      X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.10 + rabbia * 0.2; var g = X.createRadialGradient(x + w / 2, y + h / 2, w * 0.2, x + w / 2, y + h / 2, w); g.addColorStop(0, '#ff7a5c'); g.addColorStop(1, 'rgba(255,90,60,0)'); X.fillStyle = g; X.fillRect(x - w / 2, y - w / 2, w * 2, h + w); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    }

    /* ---------------- chi guarda, chi tocca ---------------- */
    var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var Cora = 0, ultimaAzione = 0, ultimoMoto = performance.now(), sopraMonitor = false;
    var suono = calmo ? null : creaSuono();
    prepara(); if (viva3) scalda();
    function sveglia() { if (suono) suono.sveglia(); }
    function rientra(ms) { if ((z > 0 || anim) && !(anim && zA === 0)) vaiA(0, ms || (z > 0.5 ? 1150 : 650), easeQ); }
    function azione() { ultimaAzione = ultimoMoto = performance.now(); sveglia(); }
    function sulVetro(e) { return e.target.closest && e.target.closest('.inf-vetro button,.inf-suono'); }
    var su = [];
    function ascolta(el, tipo, fn, opz) { el.addEventListener(tipo, fn, opz); su.push([el, tipo, fn, opz]); }
    // da lontano: i tasti sul vetro funzionano (i siti li apre avvio.js); il monitor e tutto il resto riportano alla pagina
    ascolta(L, 'click', function (e) {
      if (torna.contains(e.target)) { e.stopPropagation(); rientra(); return; }
      if (sulVetro(e)) return;
      if (fuori) { e.preventDefault(); e.stopPropagation(); rientra(); }
    }, true);
    ascolta(L, 'pointerdown', function (e) { azione(); if (!sulVetro(e) && anim && zA === 1 && z < 0.3) rientra(); }, true);
    /* IL GESTO DELLO ZOOM, preso direttamente: non si aspetta che il browser cambi le misure della pagina.
       Rimpicciolire (Ctrl -, Ctrl + rotella giu', la pizzicata che si stringe): si torna in cima alla pagina e la camera
       si allontana, si vede l'inferno. Ingrandire o rimettere a posto (Ctrl +, Ctrl 0, rotella su, dita che si aprono):
       si rientra nello schermo. */
    function indietro() {
      if (L.querySelector('.crollo')) return;   // durante il crollo niente inferno
      // chi era sceso nel guasto torna in cima: le finestre d'errore e le scie si puliscono, non restano fuori dallo schermo
      if (L.scrollTop > 4) { L.scrollTop = 0; if (o.daCapo) o.daCapo(); }
      if (!(anim && zA === 1) && z < 0.98) vaiA(1, 2600, easeIO);
    }
    function avanti() { if (z > 0.5 || (anim && zA === 1)) rientra(); }
    ascolta(window, 'keydown', function (e) {
      if (e.ctrlKey || e.metaKey) {
        var k = e.key, cd = e.code;
        if (k === '-' || k === '_' || cd === 'Minus' || cd === 'NumpadSubtract') { indietro(); return; }
        if (k === '+' || k === '=' || k === '0' || cd === 'Equal' || cd === 'NumpadAdd' || cd === 'Digit0' || cd === 'Numpad0') { avanti(); return; }
      }
      // le altre scorciatoie del browser (Ctrl R...) e i tasti da soli non contano: l'inferno resta
      if (e.ctrlKey || e.metaKey || e.altKey || /^(Control|Meta|Alt|Shift|CapsLock|F\d+)$/.test(e.key)) return;
      azione();
      if (!fuori) return;
      if (e.key === 'Tab' || (/^(Enter| )$/.test(e.key) && vetro.contains(document.activeElement))) return;   // dalla tastiera si sceglie anche da qui
      if (/^(Enter| |Escape|Arrow|Page|Home|End)/.test(e.key)) e.preventDefault(); rientra();
    }, true);
    ascolta(window, 'wheel', function (e) { if (!e.ctrlKey) return; if (e.deltaY > 0) indietro(); else if (e.deltaY < 0) avanti(); }, { capture: true, passive: true });   // Ctrl + rotella, e la pizzicata del trackpad (che arriva cosi')
    var pinza = null, dito = null;
    function dita(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
    ascolta(window, 'touchstart', function (e) { pinza = e.touches.length === 2 ? { d: dita(e.touches), fatto: false } : null; dito = e.touches.length === 1 ? e.touches[0].clientY : null; }, { capture: true, passive: true });
    ascolta(window, 'touchmove', function (e) {
      if (fuori && dito !== null && e.touches.length === 1 && Math.abs(e.touches[0].clientY - dito) > 34) { dito = null; rientra(); return; }   // chi prova a scorrere torna alla pagina
      if (!pinza || pinza.fatto || e.touches.length !== 2) return;
      var r = dita(e.touches) / Math.max(1, pinza.d);
      if (r < 0.85) { pinza.fatto = true; indietro(); } else if (r > 1.18) { pinza.fatto = true; avanti(); }   // le dita si stringono: si rimpicciolisce
    }, { capture: true, passive: true });
    ascolta(window, 'touchend', function () { pinza = null; }, { capture: true, passive: true });
    ascolta(L, 'wheel', function (e) { if (e.ctrlKey) return; azione(); if (fuori) { e.preventDefault(); rientra(); } }, { passive: false });   // Ctrl + rotella (o la pizzicata sul trackpad) e' lo zoom del browser
    ascolta(L, 'pointermove', function (e) {
      ultimoMoto = performance.now(); if (touch || !G) return;
      mirX = e.clientX / G.W * 2 - 1; mirY = e.clientY / G.H * 2 - 1;
      sopraMonitor = fuori && z > 0.9 && !sulVetro(e) && Math.abs(e.clientX - G.cx1) < G.sw / 2 + G.bordo && Math.abs(e.clientY - G.cy1) < G.sh / 2 + G.bordo; L.classList.toggle('sul-monitor', sopraMonitor);
    });
    bts.forEach(function (b) {
      ascolta(b, 'click', function (e) {
        e.stopPropagation(); suonoSi = !suonoSi; scriviBt();
        if (window.Sottofondo) window.Sottofondo.muto(!suonoSi);   // anche la musica di sottofondo
        try { localStorage.setItem(CHIAVE, suonoSi ? '1' : '0'); } catch (er) { }
        sveglia(); applica();
      });
    });
    // la finestra si allarga o si stringe (o il browser ingrandisce): si ridisegna subito alla misura nuova, e l'inferno resta
    var tR = 0, ridim = 0;
    /* LO ZOOM DEL BROWSER (Ctrl -, la pizzicata, Ctrl + rotella) e il ridimensionamento della finestra comandano la camera:
       rimpicciolisci la pagina e lo schermo si allontana, e si vede l'inferno intorno; la rimetti com'era e si rientra.
       Il rapporto dei pixel (devicePixelRatio) cambia solo con lo zoom, non con la finestra: cosi' i due si distinguono. */
    var baseD = window.devicePixelRatio || 1, lastD = baseD, ultW = innerWidth;
    function decidiZoom() {   // il rinforzo: se il gesto non e' passato di qui, lo si vede dalla misura che cambia
      var d = window.devicePixelRatio || 1, zoomCambiato = Math.abs(d - lastD) > 0.02, w = innerWidth;
      lastD = d;
      if (zoomCambiato && d < baseD * 0.93) indietro();                                  // rimpicciolito
      else if (zoomCambiato && d >= baseD * 0.97) avanti();                              // tornato com'era
      else if (!zoomCambiato && L.scrollTop <= 4 && Math.abs(w / ultW - 1) > 0.08) indietro();   // la finestra cambia misura
      ultW = w;
    }
    var tZoom = setInterval(decidiZoom, 300);   // anche senza l'evento di ridimensionamento
    function rifai() { tR = 0; decidiZoom(); prepara(); applica(); if (z > 0 || anim) { ultimoDisegno = 0; giro(); } }
    ascolta(window, 'resize', function () { ridim = performance.now(); if (!tR) tR = requestAnimationFrame(rifai); });

    /* LA CAMERA SI ALLONTANA DA SOLA, quando sei in cima alla pagina. La prima volta dopo un momento: se nel frattempo
       hai cliccato o scorso si rimanda di poco, non si rinuncia. Poi ogni volta che resti fermo un po' */
    var tOzio = setInterval(function () {
      if (anim || z > 0 || document.hidden || L.scrollTop > 4 || L.querySelector('.crollo,.lm-schermo.grande')) return;   // ne' durante il crollo, ne' mentre va lo spot
      var ora = performance.now();
      if (vista) { if (ora - Math.max(ultimaAzione, ultimoMoto) > 20000) vaiA(1, 6000, easeIO); return; }
      if (ora - tAvvio < 1700 || (!viva3 && ora - tAvvio < 7000)) return;   // prima arriva la stanza (al massimo sette secondi)
      if (ora - Math.max(ultimaAzione, tAvvio, ultimoMoto || 0) > 15000) vaiA(1, 5400, easeIO);   // davanti ci sono i quattro siti: si lascia il tempo di scegliere
    }, 300);
    applica();

    function chiudi() {
      clearInterval(tOzio); clearInterval(tZoom); if (tR) cancelAnimationFrame(tR);
      su.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); }); su = [];
      if (suono) { suono.ferma(); suono = null; }
    }
    return {
      // lo scorrimento della pagina (avvio.js): scendendo si rientra subito nello schermo, e il suono cala col guasto
      scorri: function (top, C) {
        Cora = C || 0;
        // ridimensionando, il browser sposta da solo lo scorrimento: non e' chi scorre, si torna in cima e l'inferno resta
        if (top > 4 && (z > 0 || anim) && performance.now() - ridim < 800) { L.scrollTop = 0; applica(); return; }
        if (top > 4) { ultimaAzione = performance.now(); if (z > 0 || anim) { anim = false; z = 0; } }
        btBasso.classList.toggle('si', top > sez.offsetHeight + (sez.nextElementSibling ? sez.nextElementSibling.offsetHeight : 0) - G.H * 0.45);   // il suono in basso: solo nella storia, dove non copre niente
        applica();
      },
      // si sceglie da qui: la camera si tuffa nel monitor (avvio.js intanto fa buio)
      tuffo: function () { if (!fuori) return false; vaiA(0, 820, function (p) { return p * p * p; }); return true; },
      ferma: chiudi
    };
  }

  window.LiminalInferno = { avvia: avvia };
})();
