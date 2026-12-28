/* ============================================================
   LA DISCESA — quello che c'e' sotto la botola del corridoio
   Un pozzo che non finisce. Il coniglio scende appeso a un filo di
   ragno: il filo e' del ragno, e il ragno scende dietro.
     A D / frecce   dondola (e si spinge via dai muri)
     S / giu'       si lascia andare
     W / su / spazio  frena: ma il ragno no
     Esc            si torna su, sempre
   Cinque piani, ognuno con la sua regola, e ogni piano e' un punto di
   ripresa. In fondo il filo si rovescia: il ragno sei tu, e il coniglio
   va preso. I denti da latte si raccolgono (ogni 40 una vita in piu'),
   i fiammiferi fanno luce. Il pozzo e' generato da un seme: ogni
   discesa e' diversa, ma due ostacoli vicini si possono sempre passare
   (il varco dopo sta dove si fa in tempo ad arrivare).
   main.js: enter / isOn / update / draw / key / dito / exit.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {}), B = M.BOTOLA = {}, TAU = Math.PI * 2;
  var W = 380, R = 24, LUNGO = 8600, LONTANO = 480, PRESO = 110, KEY = "botola-record";      /* mezza larghezza del pozzo, il coniglio, un piano */
  var S = null, k = {}, dx = 0, dy = 0, AC = null, G = null;
  function en() { return M.lang && M.lang.l === "en"; }
  function T(it, e) { return en() ? e : it; }
  function fra(v, a, b) { return v < a ? a : v > b ? b : v; }
  function li(a, b, v) { v = fra((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function h(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function caso(seme) { var a = seme >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var tocca = false;   /* si chiede quando si scende: i comandi del telefono si caricano dopo */

  var PIANI = [
    { n: ["I MATTONI", "THE BRICKS"], c: ["passa nei varchi", "go through the gaps"], v: 360, a: "#573026", b: "#1a0d0c", l: "#ffb27a" },
    { n: ["LE BOCCHE", "THE MOUTHS"], c: ["frena e aspetta che si aprano", "brake and wait for them to open"], v: 380, a: "#7a242c", b: "#340b0f", l: "#ff8f86" },
    { n: ["LE MANI", "THE HANDS"], c: ["dalla parte dove il muro non si muove", "stay on the side where the wall is still"], v: 410, a: "#664c3c", b: "#241813", l: "#ffd0a0" },
    { n: ["GLI OCCHI", "THE EYES"], c: ["quando ti guardano, lascia i comandi", "when they look at you, let go of the controls"], v: 410, a: "#643640", b: "#2a1219", l: "#ffc2b4" },
    { n: ["LA TELA", "THE WEB"], c: ["i piccoli dondolano. la seta rallenta", "the little ones swing. silk slows you down"], v: 440, a: "#443e52", b: "#1a1724", l: "#dcd6ff" },
    { n: ["L'INVERSIONE", "THE REVERSAL"], c: ["ora il ragno sei tu. mettiti sul filo: quando è rosso lo stai tirando su", "now you are the spider. get on the thread: when it is red you are pulling it up"], v: 520, a: "#560d12", b: "#1c0305", l: "#ff5a50" }
  ];

  /* ---- il pozzo di un piano ------------------------------------- */
  function scava(p, seme) {
    var r = caso(seme * 977 + p * 131 + 7), o = [], d = [], y = 900, c = 0, i, n, f = p === 5 ? 2600 * 6 : LUNGO;
    function varco(sp, lar) { var m = Math.min(W - lar / 2 - 20, 1e9), nc = c + (r() < .5 ? -1 : 1) * (120 + r() * sp); if (nc > m) nc = c - (120 + r() * sp); if (nc < -m) nc = c + (120 + r() * sp); return fra(nc, -m, m); }
    function denti(x, yy, q) { for (var j = 0; j < q; j++) d.push({ t: "d", x: fra(x + Math.sin(j * .7) * 40, -W + 40, W - 40), y: yy + j * 54 }); }
    while (y < f - 500) {
      var pr = y / f;
      if (p === 0) { c = varco(230, 250); o.push({ t: "m", y: y, c: c, g: 250 - pr * 30, am: pr > .55 && r() < .5 ? 60 : 0, w: 1.3, s: r() }); denti(c, y - 60, 3); y += 520 - pr * 90; }
      else if (p === 1) { c = varco(150, 330); if (r() < .72) o.push({ t: "b", y: y, c: c, g: 300, f: r() * TAU, w: TAU / (2.7 - pr * .5), s: r() }); else o.push({ t: "m", y: y, c: c, g: 240, am: 0, w: 1, s: r() }); denti(c, y + 70, 3); y += 610 - pr * 90; }
      else if (p === 2) { var l = r() < .5 ? -1 : 1; if (r() < .3 + pr * .2) { c = varco(200, 260); o.push({ t: "h", y: y, l: -1, a: c - 130 + W, e: 0, s: r() }, { t: "h", y: y + 20, l: 1, a: W - c - 130, e: 0, s: r() }); denti(c, y - 20, 3); } else { o.push({ t: "h", y: y, l: l, a: 410 + r() * 80, e: 0, s: r() }); c = -l * 250; denti(c, y - 40, 4); } y += 500 - pr * 100; }
      else if (p === 3) { if (o.length && o[o.length - 1].t !== "o" && r() < .55) { o.push({ t: "o", y: y + 260, x: (r() - .5) * 200, st: 0, q: 0, s: r() }); y += 900; } else { c = varco(210, 250); o.push({ t: "m", y: y, c: c, g: 245, am: 0, w: 1, s: r() }); denti(c, y - 60, 3); y += 510; } }
      else if (p === 4) { if (r() < .3) { c = varco(200, 240); o.push({ t: "w", y: y, c: c, g: 230, s: r() }); denti(c, y - 50, 4); y += 400; } else { n = r() < .45 + pr * .4 ? 2 : 1; for (i = 0; i < n; i++) o.push({ t: "k", y: y + i * 210, x: (i ? -1 : 1) * r() * 90, am: 95 + r() * 85, w: 1.5 + r() * .7, f: r() * TAU, s: r() }); denti((r() - .5) * 400, y - 60, 3); y += 330 + n * 85; } }
      else { c = (c > 0 ? -1 : 1) * (110 + r() * 70); o.push({ t: "m", y: y, c: c, g: 360, am: 0, w: 1, s: r() }); y += 1350; }
      if (r() < .13) d.push({ t: "f", x: fra(c + (r() - .5) * 160, -W + 50, W - 50), y: y - 200 });
    }
    return { o: o, d: d, f: f };
  }

  /* ---- entrare e uscire ------------------------------------------ */
  function piano(p, tieni) {
    S.p = p; S.y = 0; S.x = 0; S.vx = 0; S.vy = PIANI[p].v * .6; S.livello = scava(p, S.seme + (S.tenta || 0) * 17); S.ry = -620; S.ferito = 1.6; S.luce = Math.max(S.luce, .8); S.titolo = 4.2; S.rit = 0;
    if (!tieni) S.vite = Math.max(3, S.vite); if (p === 5) { S.px = 0; S.pd = LONTANO; S.pt = 0; S.rosso = 0; S.sopra = false; S.mosso = 0; S.vite = Math.max(1, S.vite); }
    nota(p === 5 ? 55 : 82 - p * 5, 2.4, .25, "sawtooth"); S.scossa = 14;
  }
  B.enter = function () {
    if (S) return false; tocca = !!(root.ComandiTouch && root.ComandiTouch.touch);
    S = { p: 0, t: 0, x: 0, vx: 0, y: 0, vy: 0, vite: 3, denti: 0, luce: 1, seme: (Date.now() / 1000 | 0) % 99991, tenta: 0, ferito: 0, colla: 0, scossa: 0, lampo: 0, titolo: 0, nero: 1, morto: 0, fine: 0, tempo: 0, polvere: [], cuore: 0, prese: 0 };
    k = {}; dx = dy = 0; suono(); piano(0); document.body.classList.add("in-botola"); bottone(true);
    if (M.SOUND && M.SOUND.duck) M.SOUND.duck(true); return true;
  };
  B.isOn = function () { return !!S; };
  B.exit = function () {   /* in qualunque momento: si torna sull'orlo della botola */
    if (!S) return; var finito = S.fine > 0; S = null; k = {}; dx = dy = 0; document.body.classList.remove("in-botola"); bottone(false); zitto();
    if (M.SOUND && M.SOUND.duck) M.SOUND.duck(false);
    if (finito && M.BAR && M.BAR.afterHatch) M.BAR.afterHatch();
  };
  var X = null;
  function bottone(si) { if (!X) { X = document.createElement("button"); X.type = "button"; X.id = "botolaEsci"; X.onclick = function (e) { e.stopPropagation(); X.blur(); B.exit(); }; X.addEventListener("pointerdown", function (e) { e.stopPropagation(); }); document.body.appendChild(X); } X.textContent = T("✕ torna su", "✕ go back up"); X.style.display = si ? "block" : "none"; }
  B.key = function (e, giu) {
    if (!S) return false; var c = e.key, q = c === "ArrowLeft" || c === "a" || c === "A" ? "l" : c === "ArrowRight" || c === "d" || c === "D" ? "r" : c === "ArrowDown" || c === "s" || c === "S" ? "g" : c === "ArrowUp" || c === "w" || c === "W" || c === " " ? "u" : "";
    if (c === "Escape") { if (giu) B.exit(); e.preventDefault(); return true; }
    if (q) { k[q] = giu; e.preventDefault(); } if (giu && !e.repeat && (q || c === "Enter" || c === "e" || c === "E")) avanti(); return true;
  };
  B.dito = function (x, y, m) { dx = Math.abs(x) > .18 ? fra(x * 1.25, -1, 1) : 0; dy = Math.abs(y) > .45 ? y : 0; if (m > .3) avanti(); };
  B.tocco = function () { avanti(); };
  function avanti() { if (!S) return; if (S.fine > 2.2) B.exit(); else if (S.morto > 1.1) { S.morto = 0; S.tenta++; S.vite = 3; S.nero = 1; piano(S.p); } }

  /* ---- il suono: tutto sintetizzato ------------------------------- */
  var drone = null;
  function suono() { if (M.SOUND && M.SOUND.ready && !M.SOUND.on) { G = null; return; } try { if (!AC) AC = new (root.AudioContext || root.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); G = AC.createGain(); G.gain.value = 0; G.gain.linearRampToValueAtTime(.55, AC.currentTime + 1.2); G.connect(AC.destination); drone = [41.2, 43.6, 61.9].map(function (f, i) { var o = AC.createOscillator(), g = AC.createGain(), fl = AC.createBiquadFilter(); o.type = i ? "sawtooth" : "sine"; o.frequency.value = f; fl.type = "lowpass"; fl.frequency.value = 170; g.gain.value = i ? .10 : .34; o.connect(fl); fl.connect(g); g.connect(G); o.start(); return { o: o, f: fl, b: f }; }); } catch (e) { G = null; } }
  function zitto() { if (!G) return; var g = G, d = drone; G = null; drone = null; try { g.gain.cancelScheduledValues(AC.currentTime); g.gain.setValueAtTime(g.gain.value, AC.currentTime); g.gain.linearRampToValueAtTime(0, AC.currentTime + .7); setTimeout(function () { try { d.forEach(function (x) { x.o.stop(); }); g.disconnect(); AC.suspend(); } catch (e) { } }, 900); } catch (e) { } }
  function nota(f, du, v, tipo, f2) { if (!G) return; var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = tipo || "triangle"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + du); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + du); o.connect(g); g.connect(G); o.start(t); o.stop(t + du + .05); }
  function fruscio(du, v, fq) { if (!G) return; var n = AC.sampleRate * du | 0, b = AC.createBuffer(1, n, AC.sampleRate), a = b.getChannelData(0); for (var i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = "bandpass"; f.frequency.value = fq; g.gain.value = v; s.connect(f); f.connect(g); g.connect(G); s.start(); }

  /* ---- la regola ---------------------------------------------------- */
  function apre(o, t) { return li(.02, .46, .5 + .5 * Math.sin(t * o.w + o.f)); }
  function centro(o, t) { return o.c + (o.am ? Math.sin(t * o.w + o.s * 6) * o.am : 0); }
  B.apre = apre; B.centro = centro;
  function male(perche) {
    if (S.ferito > 0 || S.fine || S.morto) return; S.vite--; S.ferito = 1.7; S.scossa = 26; S.lampo = 1; S.vy *= .3; S.prese = 0; S.perche = perche; nota(190, .5, .5, "sawtooth", 48); fruscio(.35, .7, 900); S.ry -= 260;
    for (var i = 0; i < 12; i++) S.polvere.push({ x: S.x, y: S.y, vx: (Math.random() - .5) * 500, vy: (Math.random() - .7) * 500, v: 1, c: "#c81a20" });
    if (S.vite <= 0) muori();
  }
  function muori() { S.morto = .01; S.lampo = 1; nota(70, 1.6, .6, "sawtooth", 30); }
  B.update = function (dt) {
    if (!S) return; dt = Math.min(dt, .05); S.t += dt; S.nero = Math.max(0, S.nero - dt * 1.3); S.scossa = Math.max(0, S.scossa - dt * 40); S.lampo = Math.max(0, S.lampo - dt * 2.4); S.titolo = Math.max(0, S.titolo - dt);
    var i, o, P = PIANI[S.p], L = S.livello; for (i = S.polvere.length - 1; i >= 0; i--) { o = S.polvere[i]; o.v -= dt * 1.4; o.vy += 700 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.v <= 0) S.polvere.splice(i, 1); }
    if (S.fine) { S.fine += dt; return; } if (S.morto) { S.morto += dt; return; }
    S.tempo += dt; S.ferito = Math.max(0, S.ferito - dt); S.colla = Math.max(0, S.colla - dt); S.luce = Math.max(.42, S.luce - dt * .021);
    var ix = fra((k.r ? 1 : 0) - (k.l ? 1 : 0) + dx, -1, 1), giu = k.g || dy > 0, su = k.u || dy < 0, guarda = null;
    /* il coniglio */
    S.vx += ix * 2900 * dt; S.vx -= S.x * .9 * dt; S.vx *= Math.exp(-dt * (ix ? 2.6 : 3.8)); S.vx = fra(S.vx, -760, 760); S.x += S.vx * dt;
    if (Math.abs(S.x) > W - R) { var sg = S.x > 0 ? 1 : -1; S.x = sg * (W - R); if (S.vx * sg > 120) { fruscio(.12, .25, 420); for (i = 0; i < 4; i++) S.polvere.push({ x: S.x, y: S.y, vx: -sg * Math.random() * 200, vy: -Math.random() * 200, v: .7, c: "#8a7464" }); } S.vx = -sg * (Math.abs(S.vx) * .34 + (ix * sg < 0 ? 170 : 0)); }
    if (S.p === 5) return caccia(dt, giu, su, P, L);
    var vuole = P.v * (su ? .34 : giu ? 1.55 : 1) * (S.colla > 0 ? .25 : 1);
    /* gli occhi: chi si muove si fa trovare */
    for (i = 0; i < L.o.length; i++) { o = L.o[i]; if (o.t !== "o" || o.st === 3) continue; var di = o.y - S.y; if (o.st === 0 && di < 330 && di > -60) { o.st = 1; o.q = 0; nota(330, .5, .22, "sine", 250); } if (o.st === 1) { o.q += dt; vuole = Math.min(vuole, P.v * .42); if (o.q > .95) { o.st = 2; o.q = 0; nota(620, .7, .28, "square", 590); } } else if (o.st === 2) { o.q += dt; guarda = o; vuole = 26; if (o.q > .16 && (ix || giu || su)) { male("occhi"); o.st = 3; o.preso = 1; } else if (o.q > 1.7) { o.st = 3; S.denti += 3; S.bravo = 1; nota(520, .3, .2); nota(780, .4, .2); } } }
    S.guarda = guarda; S.vy += (vuole - S.vy) * Math.min(1, dt * (su || guarda ? 7 : 4.2)); S.y += S.vy * dt;
    /* il ragno: va sempre uguale. Non corre, non si ferma — tranne quando gli occhi guardano anche lui */
    S.ry += dt * P.v * (guarda ? 0 : .86) ; if (S.y - S.ry > 940) S.ry = S.y - 940; var gap = S.y - S.ry; S.vicino = 1 - li(130, 720, gap); if (gap < 74 && !S.morto) { S.vite = 0; S.perche = "ragno"; muori(); return; }
    S.cuore -= dt; if (S.cuore <= 0) { S.cuore = 1.15 - S.vicino * .78; nota(58, .16, .30 + S.vicino * .5, "sine", 40); setTimeout(function () { if (S) nota(50, .16, .2 + (S.vicino || 0) * .35, "sine", 36); }, 130); } if (drone && G) drone.forEach(function (d) { d.f.frequency.value = 150 + S.vicino * 520; });
    /* gli ostacoli */
    var t = S.t, a, b, dyo; S.luceO = null;
    for (i = 0; i < L.o.length; i++) {
      o = L.o[i]; dyo = o.y - S.y; if (o.t === "h") { if (dyo < 470) o.e = Math.min(1, o.e + dt * 1.9); else o.e = 0; }
      if (dyo > 330 || dyo < -330) continue;
      if (o.t === "m" || o.t === "b" || o.t === "w") {
        a = o.t === "b" ? o.g * apre(o, t) : o.g; b = centro(o, t); var alt = o.t === "w" ? 12 : o.t === "b" ? 44 : 26, fuori = S.x < b - a / 2 + R * .55 || S.x > b + a / 2 - R * .55;
        if (Math.abs(dyo) < alt + R * .6 && fuori) { if (o.t === "w") { if (!o.rotta) { o.rotta = 1; S.colla = 1.15; fruscio(.5, .4, 2200); S.prese = 0; } } else male(o.t === "b" ? "bocca" : "muro"); }
        if (!o.fatto && dyo < -alt - R) { o.fatto = 1; var filo = Math.min(Math.abs(S.x - (b - a / 2)), Math.abs(S.x - (b + a / 2))); if (!fuori && filo < 46 && S.ferito <= 0) { S.pelo = 1; S.denti += 1; nota(1180, .12, .14); } }
      } else if (o.t === "h") { var px = o.l * (W - o.a * li(0, 1, o.e)); if (Math.abs(dyo) < 34 + R * .5 && (o.l < 0 ? S.x < px + 26 : S.x > px - 26)) male("mano"); }
      else if (o.t === "k") { px = o.x + Math.sin(t * o.w + o.f) * o.am; if (Math.abs(px) > W - 30) px = (px > 0 ? 1 : -1) * (W - 30); o.px = px; if ((px - S.x) * (px - S.x) + dyo * dyo < 48 * 48) male("piccolo"); }
    }
    S.pelo = Math.max(0, (S.pelo || 0) - dt); S.bravo = Math.max(0, (S.bravo || 0) - dt);
    for (i = L.d.length - 1; i >= 0; i--) { o = L.d[i]; a = o.x - S.x; b = o.y - S.y; if (Math.abs(b) > 300) continue; if (a * a + b * b < 120 * 120) { o.x -= a * dt * 7; o.y -= b * dt * 7; } if (a * a + b * b < 46 * 46) { L.d.splice(i, 1); if (o.t === "f") { S.luce = 1.25; fruscio(.4, .5, 3000); nota(440, .3, .2, "triangle", 880); } else { S.prese++; S.denti++; nota([523, 587, 659, 784, 880, 1046][Math.min(5, S.prese / 2 | 0)], .16, .16); if (S.denti >= (S.prossima || 40)) { S.prossima = (S.prossima || 40) + 40; if (S.vite < 5) { S.vite++; S.vita = 1.6; nota(523, .5, .22); nota(784, .6, .22); } } } } }
    S.vita = Math.max(0, (S.vita || 0) - dt);
    if (S.y > L.f) { S.nero = .8; piano(S.p + 1, true); }
  };
  /* l'inversione: sul filo del coniglio lo si tira su. Il filo diventa rosso subito, e da rosso in due secondi e mezzo e' preso
     (S giu': meno). Se scappa di lato non si ricomincia da capo: si perde pochissimo. SULFILO = quanto si puo' stare larghi */
  var SULFILO = 118;
  function caccia(dt, giu, su, P, L) {
    S.pt += dt; S.vicino = 1 - li(PRESO, LONTANO, S.pd); var y = S.y + S.pd, i, o, c = null; for (i = 0; i < L.o.length; i++) { o = L.o[i]; if (o.y > y - 30) { c = o; break; } }
    /* il coniglio dondola piano, e da quando e' agganciato e' stanco: si muove la meta' */
    var meta = c ? c.c + Math.sin(S.pt * 1.5) * 60 : Math.sin(S.pt * 1.2) * 150; S.px += fra(meta - S.px, -1, 1) * Math.min(Math.abs(meta - S.px) * 2.6, S.sopra ? 110 : 230) * dt; S.colla = Math.max(0, S.colla - dt);
    S.mosso = Math.max(0, S.mosso - dt); if (k.l || k.r || dx || giu) S.mosso = .7;   /* sul filo ci si va: stando fermi ad aspettare non si aggancia */
    var in_ = Math.abs(S.x - S.px) < SULFILO * (S.sopra ? 1.35 : 1) && (S.sopra || S.mosso > 0), v = P.v * (S.colla > 0 ? .7 : 1); S.vy += (v - S.vy) * Math.min(1, dt * 5); S.y += S.vy * dt;
    if (in_ && !S.sopra) { fruscio(.12, .3, 1500); nota(196, .18, .22, "triangle", 262); } S.sopra = in_; S.rosso = fra((S.rosso || 0) + (in_ ? dt * 5 : -dt * 3), 0, 1);
    /* vicino al filo la mano (la zampa) ci va da sola: basta avviarsi dalla parte giusta */
    if (Math.abs(S.x - S.px) < 230 && Math.abs(S.vx) > 30) S.vx += (S.px - S.x) * 5.5 * dt;
    S.pd += (in_ ? (giu ? -215 : -150) : S.colla > 0 ? 26 : 12) * dt; S.pd = Math.min(S.pd, LONTANO + 40);
    for (i = 0; i < L.o.length; i++) { o = L.o[i]; if (Math.abs(o.y - S.y) < 40 && !o.fatto) { o.fatto = 1; if (S.x < o.c - o.g / 2 + 10 || S.x > o.c + o.g / 2 - 10) { S.colla = .35; S.scossa = 12; o.rotto = 1; fruscio(.3, .6, 500); nota(110, .3, .4, "square", 60); } } }
    S.cuore -= dt; if (S.cuore <= 0) { S.cuore = .9 - S.vicino * .6; nota(62, .16, .5, "sine", 42); }
    if (S.pd < PRESO) { S.fine = .01; S.lampo = 1.4; S.scossa = 40; nota(880, 1.8, .4, "sawtooth", 60); fruscio(1, .7, 700); var r = {}; try { r = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { } S.nuovo = !r.denti || S.denti > r.denti; S.rec = Math.max(r.denti || 0, S.denti); try { localStorage.setItem(KEY, JSON.stringify({ denti: S.rec, tempo: Math.min(r.tempo || 1e9, S.tempo) })); } catch (e) { } }
    else if (S.y > L.f - 300) { S.tenta++; S.nero = 1; piano(5, true); }
  }

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  var muri = {};
  function muro(p, s) {   /* un pezzo di pozzo alto 1200, che si ripete: fondo piu' le due sponde */
    var kk = p + ":" + s; if (muri[kk]) return muri[kk]; for (var z in muri) { if (Object.keys(muri).length > 3) { muri[z].width = 0; delete muri[z]; } }
    var c = document.createElement("canvas"), A = 1200, LL = 1000, P = PIANI[p], g, i, j, x, y, r = caso(p * 77 + 5); c.width = Math.round(LL * 2 * s); c.height = Math.round(A * s); g = c.getContext("2d"); g.scale(s, s); g.translate(LL, 0); g.fillStyle = P.b; g.fillRect(-LL, 0, LL * 2, A);
    var gr = g.createLinearGradient(-W, 0, W, 0); gr.addColorStop(0, "rgba(0,0,0,.6)"); gr.addColorStop(.3, "rgba(255,190,150,.05)"); gr.addColorStop(.7, "rgba(255,190,150,.05)"); gr.addColorStop(1, "rgba(0,0,0,.6)");
    if (p === 0 || p === 5) { for (j = 0; j < 30; j++) for (i = -8; i < 9; i++) { x = i * 98 + (j % 2) * 49; y = j * 40; var q = r(); g.globalAlpha = .45 + q * .5; g.fillStyle = q > .93 ? "#0a0404" : P.a; g.fillRect(x + 2, y + 2, 94, 36); g.globalAlpha = .10; g.fillStyle = "#fff"; g.fillRect(x + 2, y + 2, 94, 2); g.globalAlpha = 1; } }
    else if (p === 1) { for (j = 0; j < 24; j++) { g.strokeStyle = j % 2 ? "rgba(255,120,120,.12)" : "rgba(0,0,0,.35)"; g.lineWidth = 16; g.beginPath(); for (x = -LL; x <= LL; x += 40) g.lineTo(x, j * 50 + Math.sin(x * .012 + j * 0) * 22 + 25); g.stroke(); } for (i = 0; i < 46; i++) { g.fillStyle = "rgba(255,150,140,.10)"; g.beginPath(); g.ellipse((r() - .5) * 760, r() * A, 8 + r() * 22, 6 + r() * 14, r(), 0, TAU); g.fill(); } }
    else if (p === 2) { for (i = -9; i < 9; i++) { g.fillStyle = i % 2 ? P.a : "#3d2c24"; g.fillRect(i * 84, 0, 84, A); for (j = 0; j < 10; j++) { g.save(); g.translate(i * 84 + 42, j * 120 + (i % 2 ? 60 : 0) + 40); g.fillStyle = "rgba(210,160,120,.13)"; g.beginPath(); g.ellipse(0, 10, 13, 16, 0, 0, TAU); g.fill(); for (var f = -2; f <= 2; f++) { g.save(); g.rotate(f * .28); g.beginPath(); g.ellipse(0, -16, 3.6, 15, 0, 0, TAU); g.fill(); g.restore(); } g.restore(); } } for (i = 0; i < 9; i++) { gr2(g, (r() - .5) * 700, r() * A, 90, "rgba(6,2,1,.6)"); } }
    else if (p === 3) { for (i = 0; i < 9; i++) gr2(g, (r() - .5) * 700, r() * A, 200, "rgba(120,60,66,.24)"); for (j = 0; j < 12; j++) for (i = -5; i < 6; i++) { x = i * 86 + (j % 2) * 43; y = j * 100 + 40; g.strokeStyle = "rgba(240,170,150,.26)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 24, y); g.quadraticCurveTo(x, y + 18, x + 24, y); g.stroke(); for (f = -2; f <= 2; f++) { g.beginPath(); g.moveTo(x + f * 9, y + 9 - f * f * 1.4); g.lineTo(x + f * 11, y + 18 - f * f * 1.2); g.stroke(); } } }
    else { for (i = 0; i < 9; i++) gr2(g, (r() - .5) * 760, r() * A, 220, "rgba(120,116,150,.12)"); g.lineWidth = 1.1; for (i = 0; i < 16; i++) { x = (r() - .5) * 760; y = 100 + r() * (A - 200); var rr = 60 + r() * 130; g.strokeStyle = "rgba(226,222,255,.17)"; for (j = 0; j < 9; j++) { var a = j / 9 * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); g.stroke(); } for (f = 1; f < 6; f++) { g.beginPath(); for (j = 0; j <= 9; j++) { a = j / 9 * TAU; g.lineTo(x + Math.cos(a) * rr * f / 6, y + Math.sin(a) * rr * f / 6); } g.stroke(); } } for (i = 0; i < 9; i++) { x = (r() - .5) * 640; y = 80 + r() * (A - 260); g.fillStyle = "rgba(214,208,226,.20)"; g.beginPath(); g.ellipse(x, y, 20, 58, (r() - .5) * .3, 0, TAU); g.fill(); g.fillStyle = "rgba(6,4,10,.5)"; g.beginPath(); g.arc(x - 6, y - 30, 3, 0, TAU); g.arc(x + 6, y - 30, 3, 0, TAU); g.fill(); } }
    g.fillStyle = gr; g.fillRect(-W, 0, W * 2, A);
    /* le sponde, tagliate: dentro il muro c'e' qualcuno */
    [-1, 1].forEach(function (l) { g.save(); g.scale(l, 1); var g2 = g.createLinearGradient(W, 0, W + 260, 0); g2.addColorStop(0, P.a); g2.addColorStop(.16, P.b); g2.addColorStop(1, "#020101"); g.fillStyle = g2; g.beginPath(); g.moveTo(LL, 0); g.lineTo(W, 0); for (y = 0; y <= A; y += 30) g.lineTo(W + (y % A === 0 ? 0 : (h(y * 3.1 + p + l) - .3) * 15), y); g.lineTo(LL, A); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,190,160,.30)"; g.lineWidth = 3; g.beginPath(); for (y = 0; y <= A; y += 30) g.lineTo(W + (y % A === 0 ? 0 : (h(y * 3.1 + p + l) - .3) * 15), y); g.stroke();
      for (i = 0; i < 26; i++) { x = W + 34 + h(i * 3.7 + l + p) * 520; y = 40 + h(i * 5.3 + l) * (A - 80); var al = 1 - (x - W) / 640; g.save(); g.translate(x, y); g.rotate((h(i) - .5) * 1.6); g.globalAlpha = .34 * al; g.fillStyle = "#cdb79e"; g.beginPath(); g.ellipse(0, 0, 21, 27, 0, 0, TAU); g.fill(); g.fillRect(-11, 18, 22, 16); g.globalAlpha = .8 * al; g.fillStyle = "#050202"; g.beginPath(); g.ellipse(-8, -2, 6, 7, 0, 0, TAU); g.ellipse(8, -2, 6, 7, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(0, 6); g.lineTo(-3, 13); g.lineTo(3, 13); g.fill(); for (j = -3; j < 4; j++) g.fillRect(j * 3 - .6, 20, 1.3, 11); g.restore(); } g.restore(); });
    muri[kk] = c; return c;
  }
  function gr2(g, x, y, r, c) { var a = g.createRadialGradient(x, y, 0, x, y, r); a.addColorStop(0, c); a.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = a; g.fillRect(x - r, y - r, r * 2, r * 2); }

  function dente(g, x, y, s, giu) { g.beginPath(); g.moveTo(x - s * .5, y); g.quadraticCurveTo(x - s * .46, y + giu * s * 1.1, x, y + giu * s * 1.7); g.quadraticCurveTo(x + s * .46, y + giu * s * 1.1, x + s * .5, y); g.closePath(); g.fill(); g.stroke(); }
  function latte(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(r); gr2(g, 0, 0, 30, "rgba(255,240,206,.34)"); g.fillStyle = "#fff6e2"; g.strokeStyle = "#8a6a4a"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-10, -9); g.bezierCurveTo(-4, -14, 4, -14, 10, -9); g.bezierCurveTo(14, 0, 9, 6, 7, 14); g.quadraticCurveTo(4, 14, 2, 5); g.quadraticCurveTo(0, 3, -2, 5); g.quadraticCurveTo(-4, 14, -7, 14); g.bezierCurveTo(-9, 6, -14, 0, -10, -9); g.closePath(); g.fill(); g.stroke(); g.restore(); }

  function sporgenza(g, o, P, t, a, b) {   /* da un muro fino al varco */
    [-1, 1].forEach(function (l) {
      var bx = l < 0 ? a : b, mx = l * (W + 14), larg = Math.abs(bx - mx); if (larg < 8) return; g.save(); if (l < 0) { g.translate(mx, o.y); } else { g.translate(mx, o.y); g.scale(-1, 1); }
      if (o.t === "b") {   /* mezza bocca: gengiva, denti e lingua */
        var gg = g.createLinearGradient(0, -52, 0, 52); gg.addColorStop(0, "#e0606a"); gg.addColorStop(.5, "#5c1018"); gg.addColorStop(1, "#b83a46"); g.fillStyle = gg; g.beginPath(); g.moveTo(0, -56); g.lineTo(larg - 34, -46); g.quadraticCurveTo(larg + 4, -38, larg, 0); g.quadraticCurveTo(larg + 4, 38, larg - 34, 46); g.lineTo(0, 56); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,190,186,.55)"; g.lineWidth = 3; g.stroke();
        g.fillStyle = "#f1e6cc"; g.strokeStyle = "#5a3a26"; g.lineWidth = 1.6; for (var q = 0; q < 4; q++) { g.save(); g.translate(larg - 5, -36 + q * 24); g.rotate(-Math.PI / 2); dente(g, 0, 0, 23 + h(o.s * 9 + q) * 6, 1); g.restore(); } g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.ellipse(larg * .5, -34, larg * .36, 6, 0, 0, TAU); g.fill();
      } else {
        var c1 = P.a, i, n = Math.max(1, Math.round(larg / 62)), bw = larg / n; g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, 10, larg, 42); for (var ri = 0; ri < 2; ri++) for (i = 0; i <= n; i++) { var x0 = Math.max(0, (i - (ri ? .5 : 0)) * bw), x1 = Math.min(larg - (ri && o.s > .5 ? 9 : 0), (i + 1 - (ri ? .5 : 0)) * bw); if (x1 - x0 < 5) continue; var gb = g.createLinearGradient(0, -28 + ri * 28, 0, ri * 28); gb.addColorStop(0, S.p === 5 ? "#8e2226" : S.p === 3 ? "#9a5a5c" : "#8a4c3a"); gb.addColorStop(1, c1); g.fillStyle = gb; g.fillRect(x0 + 1, -28 + ri * 28, x1 - x0 - 2, 26); }
        g.fillStyle = "rgba(255,206,170,.60)"; g.fillRect(0, -29, larg, 3); g.fillStyle = "rgba(255,214,180,.5)"; g.fillRect(larg - 3, -28, 3, 54);
      }
      g.restore();
    });
  }
  function mano(g, o, t, P) {
    var e = li(0, 1, o.e), x = o.l * (W - o.a * e), m = o.l * (W + 20), y = o.y, tr = o.e < 1 ? Math.sin(t * 40) * 3 : Math.sin(t * 5 + o.s * 9) * 5; if (o.e <= 0) { x = o.l * (W - 24); if (o.y - S.y > 900) return; tr = Math.sin(t * 22) * 2; }
    g.save(); g.lineCap = "round"; g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 46; g.beginPath(); g.moveTo(m, y + 14); g.quadraticCurveTo((m + x) / 2, y + 40, x, y + 10); g.stroke(); g.strokeStyle = "#b08f78"; g.lineWidth = 34; g.beginPath(); g.moveTo(m, y); g.quadraticCurveTo((m + x) / 2, y + 24, x, y + tr * .3); g.stroke(); g.strokeStyle = "rgba(255,226,200,.35)"; g.lineWidth = 7; g.beginPath(); g.moveTo(m, y - 10); g.quadraticCurveTo((m + x) / 2, y + 13, x, y - 9); g.stroke();
    g.translate(x, y + tr * .3); g.scale(-o.l, 1); g.fillStyle = "#c2a288"; g.beginPath(); g.ellipse(4, 0, 26, 24, 0, 0, TAU); g.fill(); for (var f = -2; f <= 2; f++) { var an = f * .36 + Math.sin(t * 6 + f + o.s * 9) * .10, l = f === 2 ? 34 : 50 - Math.abs(f) * 5; g.save(); g.rotate(an); g.strokeStyle = "#4a3026"; g.lineWidth = 14; g.beginPath(); g.moveTo(14, 0); g.lineTo(14 + l, 0); g.stroke(); g.strokeStyle = "#c2a288"; g.lineWidth = 11; g.beginPath(); g.moveTo(14, 0); g.lineTo(14 + l, 0); g.stroke(); g.fillStyle = "#5a1414"; g.beginPath(); g.ellipse(16 + l, -1, 6, 3.6, 0, 0, TAU); g.fill(); g.restore(); } g.restore();
  }
  function occhio(g, o, t) {
    var ap = o.st === 0 ? .04 : o.st === 1 ? .10 + .22 * li(0, .9, o.q) : o.st === 2 ? 1 : .04, x = o.x, y = o.y, L = 250, A = 120 * ap; o.ap = (o.ap || 0) + (ap - (o.ap || 0)) * .25; A = 120 * o.ap; if (o.st === 2) gr2(g, x, y, 520, "rgba(255,40,30,.34)"); g.save(); g.fillStyle = "#3a1318"; g.beginPath(); g.ellipse(x, y, L + 26, A + 34, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - L, y); g.quadraticCurveTo(x, y - A * 2, x + L, y); g.quadraticCurveTo(x, y + A * 2, x - L, y); g.closePath(); g.save(); g.clip(); var gr = g.createRadialGradient(x, y, 20, x, y, L); gr.addColorStop(0, "#fff4e2"); gr.addColorStop(1, "#a86a5c"); g.fillStyle = gr; g.fillRect(x - L, y - 240, L * 2, 480); g.strokeStyle = "rgba(170,20,20,.5)"; g.lineWidth = 2; for (var i = 0; i < 22; i++) { var a = i / 22 * TAU; g.beginPath(); g.moveTo(x + Math.cos(a) * 240, y + Math.sin(a) * 150); g.quadraticCurveTo(x + Math.cos(a + .1) * 170, y + Math.sin(a + .1) * 120, x + Math.cos(a) * 110, y + Math.sin(a) * 90); g.stroke(); }
    var d = Math.max(1, Math.sqrt((S.x - x) * (S.x - x) + (S.y - y) * (S.y - y))), ix = x + (S.x - x) / d * 52, iy = y + (S.y - y) / d * 38; gr = g.createRadialGradient(ix, iy, 14, ix, iy, 84); gr.addColorStop(0, "#ff5a30"); gr.addColorStop(.6, "#a00e10"); gr.addColorStop(1, "#2a0204"); g.fillStyle = gr; g.beginPath(); g.arc(ix, iy, 84, 0, TAU); g.fill(); g.fillStyle = "#050001"; g.beginPath(); g.arc(ix, iy, o.st === 2 ? 26 + Math.sin(t * 9) * 3 : 44, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(ix - 26, iy - 28, 9, 0, TAU); g.fill(); g.restore(); g.strokeStyle = "#f0b0a0"; g.lineWidth = 5; g.stroke(); g.restore();
  }
  function tela(g, o, a, b) {
    g.strokeStyle = o.rotta ? "rgba(230,228,255,.18)" : "rgba(238,236,255,.72)"; g.lineWidth = 2.2; [-1, 1].forEach(function (l) { var x0 = l * W, x1 = l < 0 ? a : b, j; for (j = -2; j <= 2; j++) { g.beginPath(); g.moveTo(x0, o.y + j * 26); g.quadraticCurveTo((x0 + x1) / 2, o.y + j * 9 + 16, x1, o.y + j * 3); g.stroke(); } for (j = 1; j < 7; j++) { var u = j / 7, x = x0 + (x1 - x0) * u, al = 52 * (1 - u) + 6; g.beginPath(); g.moveTo(x, o.y - al + 10 * u); g.quadraticCurveTo(x - l * 9, o.y + 10, x, o.y + al + 10 * u); g.stroke(); } g.fillStyle = "#fff"; g.beginPath(); g.arc(x1, o.y, 4, 0, TAU); g.fill(); });
  }
  /* il ragno: zampe lunghe che spingono sui muri, e una faccia che non e' da ragno */
  function ragno(g, x, y, s, t, vicino, su) {
    g.save(); g.translate(x, y); g.lineCap = "round"; g.lineJoin = "round"; var i, l; for (l = -1; l <= 1; l += 2) for (i = 0; i < 4; i++) { var ph = t * (4 + vicino * 5) + i * 1.7 + (l > 0 ? 1.1 : 0), st = Math.max(0, Math.sin(ph)), px = l * (W - 6) - x, py = -150 + i * 105 + Math.cos(ph) * 34 * (st > 0 ? 1 : .3), kx = l * (110 + i * 20), ky = -120 + i * 44 - st * 40; [["#000", 17], ["#2c1a18", 11], ["#6a3a32", 3]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = q[1] * s; g.beginPath(); g.moveTo(l * 30 * s, i * 12 - 18); g.quadraticCurveTo(kx, ky - 40, kx * 1.25, ky); g.lineTo(px, py); g.stroke(); }); }
    g.scale(s, s); var gr = g.createRadialGradient(-24, -110, 10, 0, -80, 120); gr.addColorStop(0, "#5a302c"); gr.addColorStop(1, "#0c0404"); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -86, 84, 100, 0, 0, TAU); g.fill(); g.strokeStyle = "rgba(200,40,40,.6)"; g.lineWidth = 5; g.beginPath(); g.moveTo(-26, -130); g.lineTo(26, -60); g.moveTo(26, -130); g.lineTo(-26, -60); g.stroke();
    gr = g.createRadialGradient(-12, 2, 6, 0, 14, 62); gr.addColorStop(0, "#efe0cc"); gr.addColorStop(.7, "#b49a84"); gr.addColorStop(1, "#4a322a"); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 12, 47, 55, 0, 0, TAU); g.fill(); var oc = [[-19, 2, 12], [19, 2, 12], [-34, -18, 5], [34, -18, 5], [-12, -26, 4], [12, -26, 4]]; oc.forEach(function (e, j) { g.fillStyle = "#070102"; g.beginPath(); g.ellipse(e[0], e[1], e[2], e[2] * 1.25, 0, 0, TAU); g.fill(); g.fillStyle = j < 2 ? "#ff3a2a" : "#ffb0a0"; g.beginPath(); g.arc(e[0] + fra(((su ? 0 : S.x) - x) / 90, -3, 3), e[1] + 3, e[2] * .32, 0, TAU); g.fill(); });
    var ap = 5 + vicino * 25; g.fillStyle = "#1a0203"; g.beginPath(); g.ellipse(0, 40, 23, ap, 0, 0, TAU); g.fill(); g.fillStyle = "#f4ead2"; g.strokeStyle = "#5a3a26"; g.lineWidth = 1; for (i = -2; i <= 2; i++) { dente(g, i * 8, 40 - ap * (1 - i * i * .09), 7, 1); dente(g, i * 8, 40 + ap * (1 - i * i * .09), 7, -1); } g.restore();
  }
  function coniglio(g, x, y, t, vx, vy, paura, filo) {
    g.save(); g.translate(x, y); g.rotate(fra(vx / 1500, -.5, .5)); g.scale(1.22, 1.22); if (filo) { g.strokeStyle = "rgba(240,236,226,.85)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, -34); g.stroke(); }
    gr2(g, 0, 0, 74, "rgba(255,240,220,.22)"); var u = fra(vy / 600, .1, 1.2), w = Math.sin(t * 13) * 5; g.fillStyle = "#f3ece0"; g.strokeStyle = "#5a4a42"; g.lineWidth = 2; g.lineJoin = "round"; [-1, 1].forEach(function (l) { g.beginPath(); g.moveTo(l * 5, -22); g.bezierCurveTo(l * 22 + w, -40 - 22 * u, l * 15 - w, -54 - 24 * u, l * 8 + w, -58 - 26 * u); g.bezierCurveTo(l * 2, -50 - 12 * u, l * 1, -36, l * 1, -22); g.closePath(); g.fill(); g.stroke(); });
    g.beginPath(); g.ellipse(0, 8, 17, 21, 0, 0, TAU); g.fill(); g.stroke(); [-1, 1].forEach(function (l) { g.beginPath(); g.ellipse(l * 15, 24 + Math.sin(t * 8 + l) * 4, 6, 13, l * -.5, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(l * 19, 2 - 10 * u, 5, 11, l * .9, 0, TAU); g.fill(); g.stroke(); }); g.beginPath(); g.ellipse(0, -13, 17, 15, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = "#14090a"; g.beginPath(); g.arc(-6, -14, 3 + paura * 2, 0, TAU); g.arc(6, -14, 3 + paura * 2, 0, TAU); g.fill(); g.fillStyle = "#c8323a"; g.beginPath(); g.arc(0, -8, 2.4, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.fillRect(-3.4, -4, 3, 5); g.fillRect(.4, -4, 3, 5); g.restore();
  }
  function scritta(g, s, x, y, px, col, al, max) { g.font = "700 " + px + "px Consolas, Inconsolata, monospace"; if (max) { var w = g.measureText(s).width; if (w > max) g.font = "700 " + px * max / w + "px Consolas, Inconsolata, monospace"; } g.textAlign = al || "center"; g.lineWidth = Math.max(3, px * .2); g.strokeStyle = "rgba(4,0,1,.9)"; g.lineJoin = "round"; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); }

  B.draw = function (g, cw, ch) {
    if (!S) return; var s = Math.min(ch / 1000, cw / 840), VH = ch / s, VW = cw / s, t = S.t, P = PIANI[S.p], L = S.livello, i, o, q = S.p === 5, cy = S.y - VH * (q ? .27 : .40), sx = S.scossa ? (Math.random() - .5) * S.scossa : 0, sy = S.scossa ? (Math.random() - .5) * S.scossa : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#020101"; g.fillRect(0, 0, cw, ch); g.setTransform(s, 0, 0, s, cw / 2 + sx * s, -cy * s + sy * s); g.textBaseline = "alphabetic";
    var c = muro(S.p, Math.min(1, Math.ceil(s * 4) / 4)), A = 1200; for (i = Math.floor(cy / A); i <= Math.floor((cy + VH) / A); i++) g.drawImage(c, -1000, i * A, 2000, A + 1);
    var y0 = cy - 200, y1 = cy + VH + 200, a, b;
    for (i = 0; i < L.o.length; i++) { o = L.o[i]; if (o.t === "o" && o.y > y0 - 200 && o.y < y1 + 200) occhio(g, o, t); }
    /* il filo: torna su fino al ragno */
    if (!q) { g.strokeStyle = "rgba(236,232,222,.62)"; g.lineWidth = 2; g.beginPath(); var su = Math.max(S.ry, y0); g.moveTo(S.x, S.y - 30); g.quadraticCurveTo(S.x - S.vx * .10, (S.y + su) / 2, S.x * .3, su); g.stroke(); }
    for (i = 0; i < L.d.length; i++) { o = L.d[i]; if (o.y < y0 || o.y > y1) continue; if (o.t === "d") latte(g, o.x, o.y + Math.sin(t * 3 + i) * 4, Math.sin(t * 2 + i) * .4); else { gr2(g, o.x, o.y, 90, "rgba(255,170,60,.5)"); g.fillStyle = "#c79a66"; g.fillRect(o.x - 2.5, o.y - 10, 5, 34); g.fillStyle = "#ffe0a0"; g.beginPath(); g.ellipse(o.x, o.y - 17, 7, 13 + Math.sin(t * 20) * 2, 0, 0, TAU); g.fill(); } }
    for (i = 0; i < L.o.length; i++) {
      o = L.o[i]; if (o.y < y0 || o.y > y1) continue;
      if (o.t === "m" || o.t === "b" || o.t === "w") { a = o.t === "b" ? o.g * apre(o, t) : o.g; b = centro(o, t); if (o.t === "w") tela(g, o, b - a / 2, b + a / 2); else sporgenza(g, o, P, t, b - a / 2, b + a / 2); }
      else if (o.t === "h") mano(g, o, t, P);
      else if (o.t === "k") { var px = fra(o.x + Math.sin(t * o.w + o.f) * o.am, 30 - W, W - 30); g.strokeStyle = "rgba(236,232,255,.6)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(o.x, o.y - 330); g.lineTo(px, o.y - 20); g.stroke(); g.strokeStyle = "#0a0608"; g.lineWidth = 5; g.lineCap = "round"; for (var j = 0; j < 8; j++) { var l = j < 4 ? -1 : 1, z = j % 4; g.beginPath(); g.moveTo(px, o.y); g.lineTo(px + l * (26 + z * 3), o.y - 24 + z * 13 + Math.sin(t * 9 + j) * 3); g.lineTo(px + l * (38 + z * 2), o.y - 4 + z * 15); g.stroke(); } g.fillStyle = "#2a1418"; g.beginPath(); g.arc(px, o.y - 8, 22, 0, TAU); g.fill(); g.strokeStyle = "rgba(255,150,140,.5)"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#d8c4b0"; g.beginPath(); g.ellipse(px, o.y + 4, 14, 14, 0, 0, TAU); g.fill(); g.fillStyle = "#160204"; g.beginPath(); g.arc(px - 5, o.y + 2, 3.6, 0, TAU); g.arc(px + 5, o.y + 2, 3.6, 0, TAU); g.ellipse(px, o.y + 11, 4, 3, 0, 0, TAU); g.fill(); }
    }
    if (q) {
      var ry = S.y + S.pd; var ro = S.rosso || 0, tr = ro * Math.sin(t * 60) * 2.5, filoG = function (c, w) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(S.x, S.y + 60); g.quadraticCurveTo(S.px + (S.x - S.px) * .5 * ro + tr, (S.y + ry) / 2, S.px, ry - 34); g.stroke(); };
      /* dove si deve stare: due fili sottili ai lati, spariscono quando ci sei */
      if (ro < 1 && !S.fine) { g.globalAlpha = .30 * (1 - ro); g.fillStyle = "#ff3a30"; g.fillRect(S.px - SULFILO, S.y - 40, 3, 150); g.fillRect(S.px + SULFILO - 3, S.y - 40, 3, 150); g.globalAlpha = 1; }
      if (ro > .02) filoG("rgba(255,40,30," + (.30 * ro) + ")", 16); filoG(ro > .5 ? "rgba(255,70,58,.98)" : "rgba(236,232,222,.6)", 2 + 4 * ro); if (!S.fine) coniglio(g, S.px, ry, t, Math.sin(S.pt * 2.3) * 300, 600, 1, true); ragno(g, S.x, S.y, .8, t, S.fine ? 1 : S.vicino, true);
    } else if (!(S.ferito > 0 && Math.sin(t * 34) > .2) || S.morto) coniglio(g, S.x, S.y, t, S.vx, S.vy, S.vicino || 0, true);
    for (i = 0; i < S.polvere.length; i++) { o = S.polvere[i]; g.globalAlpha = fra(o.v, 0, 1); g.fillStyle = o.c; g.fillRect(o.x - 3, o.y - 3, 7, 7); } g.globalAlpha = 1;
    /* il buio: la luce e' una candela, e finisce */
    var lu = q ? 900 : (330 + 330 * S.luce) * (1 + Math.sin(t * 11) * .012 + Math.sin(t * 5.3) * .015), ly = S.y + (q ? 260 : 130), gr = g.createRadialGradient(S.x, ly, lu * .30, S.x, ly, lu * 1.25); gr.addColorStop(0, "rgba(3,0,1,0)"); gr.addColorStop(.6, "rgba(3,0,1,.26)"); gr.addColorStop(1, "rgba(2,0,1,.84)"); g.fillStyle = gr; g.fillRect(-VW, cy - 100, VW * 2, VH + 200);
    /* il ragno sta sopra al buio: di lui si vede sempre qualcosa */
    if (!q) { var gy = S.morto ? S.ry + (S.y - 70 - S.ry) * li(0, .35, S.morto) : S.ry; if (gy > cy - 210) { g.globalAlpha = li(cy - 210, cy + 40, gy) * .96 + .04; ragno(g, S.x * .3, gy, 1, t, S.morto ? 1 : S.vicino || 0); g.globalAlpha = 1; } else { a = .35 + .4 * (S.vicino || 0); g.fillStyle = "rgba(255,50,40," + a + ")"; [-19, 19].forEach(function (e) { g.beginPath(); g.ellipse(S.x * .3 + e, cy + 26, 6, 8 * (Math.sin(t * .9) > .97 ? .1 : 1), 0, 0, TAU); g.fill(); }); } }
    /* ---- sopra a tutto: le scritte ---- */
    g.setTransform(s, 0, 0, s, cw / 2, 0); var mx = Math.min(VW - 60, 1100), sin_ = -Math.min(VW / 2 - 34, 860), i2 = en() ? 1 : 0;
    if (S.vicino > .3 && !q) { gr = g.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, "rgba(200,10,16," + (S.vicino * .5 * (.7 + .3 * Math.sin(t * 9))).toFixed(3) + ")"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(-VW / 2, 0, VW, 260); }
    if (!S.fine) { for (i = 0; i < Math.max(3, S.vite); i++) { g.globalAlpha = i < S.vite ? 1 : .2; g.save(); g.translate(sin_ + 18 + i * 38, 58); g.scale(.62, .62); g.fillStyle = "#f3ece0"; g.beginPath(); g.ellipse(-8, -22, 6, 20, -.2, 0, TAU); g.ellipse(8, -22, 6, 20, .2, 0, TAU); g.ellipse(0, 4, 18, 17, 0, 0, TAU); g.fill(); g.fillStyle = "#14090a"; g.beginPath(); g.arc(-6, 2, 3, 0, TAU); g.arc(6, 2, 3, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = 1; latte(g, sin_ + 18, 112, 0); scritta(g, String(S.denti), sin_ + 42, 122, 30, "#fff0d8", "left"); g.fillStyle = "rgba(255,240,220,.18)"; g.fillRect(sin_, 146, 170, 6); g.fillStyle = q ? "#ff4a40" : "#ffd9a6"; g.fillRect(sin_, 146, 170 * (q ? 1 - fra((S.pd - PRESO) / (LONTANO - PRESO), 0, 1) : fra(S.y / L.f, 0, 1)), 6); }
    if (S.titolo > 0) { g.globalAlpha = li(0, .7, S.titolo); scritta(g, (S.p < 5 ? "−" + (S.p + 1) + " · " : "") + P.n[i2], 0, VH * .20, 62, P.l, "center", mx); scritta(g, P.c[i2], 0, VH * .20 + 52, tocca ? 40 : 31, "#f6e8d6", "center", mx); if (S.p === 0) scritta(g, tocca ? T("levetta: dondola · su frena · giù lasciati andare", "stick: swing · up brakes · down lets go") : T("A D dondola · W frena · S lasciati andare · Esc torna su", "A D swing · W brake · S let go · Esc back up"), 0, VH * .20 + 100, tocca ? 36 : 28, "#e0c4ae", "center", mx); g.globalAlpha = 1; }
    if (q && !S.fine) scritta(g, S.sopra ? T("LO TIRI SU", "PULLING IT UP") : T(S.px > S.x ? "vai sul filo →" : "← vai sul filo", S.px > S.x ? "get on the thread →" : "← get on the thread"), 0, VH * .90, S.sopra ? 44 : 32, S.sopra ? "#ff5a4c" : "#f0dcc8", "center", mx);
    if (S.guarda) scritta(g, T("FERMO", "DON'T MOVE"), 0, VH * .74, 74, "#ff4038", "center", mx); if (S.pelo > 0) scritta(g, T("per un pelo +1", "close one +1"), 0, VH * .56 - (1 - S.pelo) * 40, 27, "#ffe2b0"); if (S.bravo > 0) scritta(g, T("non ti ha visto +3", "it did not see you +3"), 0, VH * .56 - (1 - S.bravo) * 40, 30, "#ffe2b0"); if (S.vita > 0) scritta(g, T("una vita in più", "one more life"), 0, VH * .62, 36, "#fff");
    if (S.morto > .6) { g.fillStyle = "rgba(6,0,1," + .74 * li(.6, 1.2, S.morto) + ")"; g.fillRect(-VW / 2, 0, VW, VH); scritta(g, S.perche === "ragno" ? T("TI HA PRESO", "IT GOT YOU") : T("IL FILO S'È ROTTO", "THE THREAD SNAPPED"), 0, VH * .44, 78, "#ff4a40", "center", mx); if (S.morto > 1.1) scritta(g, (tocca ? T("tocca", "tap") : T("premi un tasto", "press a key")) + T(": si riparte dal piano −", ": start again from floor −") + (S.p + 1), 0, VH * .44 + 62, 29, "#f6e8d6", "center", mx); }
    if (S.fine) { g.fillStyle = "rgba(6,0,1," + .82 * li(.5, 1.3, S.fine) + ")"; g.fillRect(-VW / 2, 0, VW, VH); if (S.fine > 1) { scritta(g, T("L'HAI PRESO. ERI TU.", "YOU CAUGHT IT. IT WAS YOU."), 0, VH * .38, 70, "#ff4a40", "center", mx); var m = Math.floor(S.tempo / 60), se = Math.floor(S.tempo % 60); scritta(g, T("denti ", "teeth ") + S.denti + T(" · tempo ", " · time ") + m + ":" + (se < 10 ? "0" : "") + se + (S.nuovo ? T(" · RECORD", " · RECORD") : " · record " + S.rec), 0, VH * .38 + 64, 34, "#fff0d8", "center", mx); if (S.fine > 2.2) scritta(g, tocca ? T("tocca per tornare al banco", "tap to go back to the bar") : T("premi un tasto per tornare al banco", "press a key to go back to the bar"), 0, VH * .38 + 116, 27, "#cfae98", "center", mx); } }
    if (S.lampo > 0) { g.fillStyle = "rgba(255,226,210," + S.lampo * .5 + ")"; g.fillRect(-VW / 2, 0, VW, VH); } if (S.nero > 0) { g.fillStyle = "rgba(0,0,0," + Math.min(1, S.nero) + ")"; g.fillRect(-VW / 2, 0, VW, VH); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  /* per le prove: node tools/prova-botola.mjs */
  B.stato = function () { return S; }; B.vai = function (p) { if (S) { S.nero = 0; piano(p); } }; B.tasti = function (o) { k = o; }; B.piani = PIANI; B.scava = scava;
})(typeof window !== "undefined" ? window : globalThis);
