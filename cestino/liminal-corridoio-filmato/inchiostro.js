/* L'inchiostro di codice (fili neri e sagoma impiccata sotto l'occhio): stava in liminal/avvio.js, tolto quando il nervo dell'occhio ha preso il suo posto (liminal/viaggio.js) */
  /* ============================================================
     L'INCHIOSTRO DI CODICE. Una cosa piccola, quasi non si vede:
     da sotto l'occhio (non dall'occhio: dal buio appena sotto) scendono pochi fili sottili di codice nero, lenti, fino
     in fondo alla pagina. Ogni filo e' una colonna di simboli neri
     con appena un orlo grigio, come inchiostro: dentro il codice
     scorre piano. In fondo alla pagina il codice si raccoglie in una
     sagoma impiccata, piccola e nera anche lei, che cala con uno
     strattone e dondola. Dopo un po' il filo si svuota dall'alto e la
     sagoma si sfalda; poi ne scende un altro. Sta dietro a tutto: lo schermo lo
     copre, le scritte e le porte ci stanno sopra.
     ============================================================ */
  function inchiostro(sez, scr) {
    if (!sez || !scr || calmo) return;
    var cv = document.createElement('canvas');
    cv.className = 'lm-inchiostro'; cv.setAttribute('aria-hidden', 'true');
    sez.insertBefore(cv, sez.firstChild);
    var x = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, fili = [], nati = 0;
    var FONT = 'Consolas,"Lucida Console","Courier New",monospace';
    var GLIFI = '0100110101101010011101ABCDEF0123456789<>/\\|=+*#%{}[]:;$&';
    var vY0 = 0, vY1 = 1e9, T = 0;
    var tel = !matchMedia('(pointer:fine)').matches || innerWidth < 700;
    var MAXV = tel ? 3 : 6;   // pochi: e' un dettaglio, non una pioggia
    function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
    function glifo(n) { return GLIFI.charAt(Math.floor(caso(n) * GLIFI.length)); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    // ogni simbolo si scrive una volta in un francobollo (nero, con l'orlo grigio) e poi si stampa
    var SPR = {}, sprDpr = 0, nSPR = 0;
    function francobollo(ch, fs, orlo) {
      var key = orlo + '|' + fs + ch, s = SPR[key], k = dpr;
      if (!s) {
        if (++nSPR > 3000) { SPR = {}; nSPR = 0; }
        var w = Math.ceil(fs * 0.8 * k) + 4, h = Math.ceil(fs * 1.25 * k) + 4;
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var g = c.getContext('2d');
        g.font = '700 ' + (fs * k).toFixed(2) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineJoin = 'round'; g.lineWidth = 1.6 * k; g.strokeStyle = orlo; g.strokeText(ch, w / 2, h / 2);
        g.fillStyle = '#000'; g.fillText(ch, w / 2, h / 2);
        s = SPR[key] = { c: c, w: w / k, h: h / k };
      }
      return s;
    }
    function misura() {
      var w = sez.offsetWidth, h = sez.offsetHeight;
      if (w === W && h === H) return;
      W = w; H = h;
      dpr = Math.min(window.devicePixelRatio || 1, W * H > 1500000 ? 1.25 : 1.75);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (dpr !== sprDpr) { SPR = {}; nSPR = 0; sprDpr = dpr; }
    }
    // dove sta lo schermo dentro la sezione, in misure di pagina
    function dove(el) {
      var l = 0, t = 0;
      while (el && el !== sez) { l += el.offsetLeft; t += el.offsetTop; el = el.offsetParent; }
      return el === sez ? { x: l, y: t } : null;
    }
    /* l'occhio, in misure di pagina: il centro, le due mezze larghezze della mandorla, il bordo di sotto
       (le stesse misure di liminal/bocca.js, la bocca piccola: A = min(52% della larghezza, 60% dell'altezza)) */
    function occhioGeo() {
      var p = dove(scr); if (!p) return null;
      var w = scr.offsetWidth, h = scr.offsetHeight, A = Math.min(w * 0.52, h * 0.6);
      return { cx: p.x + w / 2, cy: p.y + h * 0.56, a: 0.9 * A * 0.93, b: 0.42 * A, giu: p.y + h * 0.56 + 0.56 * A, A: A };
    }
    var OX = 0, OY = 0;   // quanto ondeggia adesso l'occhio, appeso
    function nasci() {
      if (scr.classList.contains('grande')) return;
      var G = occhioGeo(); if (!G) return;
      var bordo = G.giu + 6;
      // da sotto l'occhio (non dall'occhio): un punto vicino al centro della mandorla, i fili si aprono un poco a ventaglio
      var u = (nati * 0.618034 + 0.21) % 1; nati++;
      var bx = G.cx + OX + (u - 0.5) * G.a * 0.55 + (Math.random() - 0.5) * 8;
      var fs = Math.round((tel ? 6 + Math.random() * 2 : 7 + Math.random() * 3) * 2) / 2;
      var sc = tel ? 0.38 + Math.random() * 0.12 : 0.45 + Math.random() * 0.2;   // le sagome: piccole (alte 40-75 px)
      fili.push({
        bx: bx, bordo: bordo, top: bordo, y: bordo,
        fine: H - 14 - (18 + 112) * sc - Math.random() * 30,     // fino in fondo alla pagina: sotto, appesa, la sagoma
        sc: sc, img: null, secca: 0, sfalda: 0,
        slope: (u - 0.5) * 0.1 + (Math.random() - 0.5) * 0.03,   // quasi dritti, appena a ventaglio
        amp: 1 + Math.random() * 3, freq: 0.003 + Math.random() * 0.004, ph: Math.random() * 6.28,
        v: 14 + Math.random() * 12,                               // lenti
        fs: fs, passo: fs * 1.1, vel: 1.2 + Math.random() * 1.6, seme: Math.random() * 1000,
        fase: 0, sosta: 0
      });
    }
    function xDi(f, y) { var d = Math.max(0, y - f.bordo); return f.bx + d * f.slope + Math.sin(d * f.freq + f.ph) * f.amp * Math.min(1, d / 200); }

    // il filo: una colonna di simboli neri dalla coda alla punta; ai due capi sfuma
    function disegnaFilo(f) {
      var a = Math.max(f.top, vY0 - 20), b = Math.min(f.y, vY1 + 20);
      if (b <= a) return;
      var passo = f.passo, flusso = Math.floor(T * f.vel);
      var k0 = Math.ceil((a - f.bordo) / passo), k1 = Math.floor((b - f.bordo) / passo);
      for (var k = k0; k <= k1; k++) {
        var yy = f.bordo + k * passo, n = k - flusso;
        var dPunta = (f.y - yy) / passo, dCoda = (yy - f.top) / passo;
        var al = cl(dPunta / 3) * cl(dCoda / 10) * (0.7 + 0.3 * Math.sin(T * 0.8 + k * 0.5 + f.ph));
        if (al <= 0.02) continue;
        var orlo = dPunta < 1.5 ? 'rgba(120,112,106,.75)' : 'rgba(78,72,68,.6)';   // la punta ha l'orlo un filo piu' chiaro
        var s = francobollo(glifo(f.seme * 1.3 + n * 2.71), f.fs, orlo);
        x.globalAlpha = al;
        x.drawImage(s.c, xDi(f, yy) - s.w / 2, yy - s.h / 2, s.w, s.h);
      }
    }

    /* ---- LA SAGOMA: un impiccato disegnato una volta sola in una maschera, poi letto a caselle.
       Ogni casella piena diventa un simbolo; quelle sul contorno si accendono di piu'.
       Unita': l'origine e' in cima al cappio, y in giu'; e' alta ~110 ---- */
    var SAG = null, CEL = 3.2, CEL2 = 2.2;   // la casella di dentro, e quella piu' fitta del contorno
    function sagoma() {
      if (SAG) return SAG;
      var X0 = -22, Y0 = -2, LW = 44, LH = 112, U = 6;
      var m = document.createElement('canvas'); m.width = LW * U; m.height = LH * U;
      var c = m.getContext('2d');
      c.setTransform(U, 0, 0, U, -X0 * U, -Y0 * U);
      c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
      // la corda che scende dal filo fino al nodo, dietro l'orecchio, e il cappio stretto al collo
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(-1.6, 6, -5.6, 12.6); c.stroke();
      c.beginPath(); c.ellipse(-5.4, 13.6, 1.9, 2.5, 0.3, 0, Math.PI * 2); c.fill();   // il nodo
      // la testa, piegata via dal nodo, il mento sul petto
      c.save(); c.translate(2.2, 10.4); c.rotate(0.46);
      c.beginPath(); c.ellipse(0, 0, 6.4, 7.8, 0, 0, Math.PI * 2); c.fill(); c.restore();
      // il collo, lungo e tirato, col cappio
      c.beginPath(); c.moveTo(-1.9, 16.5); c.lineTo(3.1, 17.4); c.lineTo(2.9, 24); c.lineTo(-2.3, 24); c.closePath(); c.fill();
      c.lineWidth = 1.5;
      c.beginPath(); c.ellipse(0.4, 19.4, 4.6, 1.7, -0.3, 0, Math.PI * 2); c.stroke();
      // il busto e le gambe, in un pezzo: le spalle cadenti, i fianchi, le gambe a penzoloni, i piedi a punta
      c.beginPath();
      c.moveTo(-2.4, 22.6);
      c.quadraticCurveTo(-9.6, 23.4, -12.6, 27);
      c.quadraticCurveTo(-13.6, 30, -12.6, 34);
      c.quadraticCurveTo(-10.6, 45, -9.2, 54);
      c.quadraticCurveTo(-10.4, 59, -9.8, 63);
      c.quadraticCurveTo(-8.8, 79, -7.6, 93);
      c.quadraticCurveTo(-8.2, 99, -6.6, 106.5);
      c.quadraticCurveTo(-5.4, 108.2, -4.1, 106);
      c.quadraticCurveTo(-3.4, 99.5, -3.2, 93.5);
      c.quadraticCurveTo(-1.8, 79, -1.2, 66.5);
      c.quadraticCurveTo(0, 64.8, 1.2, 66.5);
      c.quadraticCurveTo(2.2, 78.5, 3.6, 92);
      c.quadraticCurveTo(3.9, 98, 4.6, 104.5);
      c.quadraticCurveTo(5.9, 106.2, 7.1, 104);
      c.quadraticCurveTo(8.4, 98, 7.9, 92);
      c.quadraticCurveTo(9, 78.5, 9.9, 63);
      c.quadraticCurveTo(10.6, 59, 9.5, 54);
      c.quadraticCurveTo(11.2, 45, 12.9, 34);
      c.quadraticCurveTo(13.8, 30, 12.8, 27);
      c.quadraticCurveTo(9.8, 23.4, 2.9, 22.6);
      c.closePath(); c.fill();
      // le braccia lungo i fianchi, staccate dal busto (si vede il buio in mezzo), e le mani a penzoloni
      c.beginPath(); c.moveTo(-13.4, 27.5); c.quadraticCurveTo(-18.6, 41, -17.6, 55); c.quadraticCurveTo(-17.5, 61, -17, 64.5);
      c.lineTo(-14.6, 64.5); c.quadraticCurveTo(-14.9, 57, -15, 51); c.quadraticCurveTo(-15, 41, -12.4, 33); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(-15.9, 67.4, 2.1, 3.6, 0.08, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(13.6, 27.5); c.quadraticCurveTo(18.4, 41, 17.8, 55); c.quadraticCurveTo(18, 61, 17.4, 64);
      c.lineTo(15, 64); c.quadraticCurveTo(15.2, 57, 15.2, 51); c.quadraticCurveTo(15.1, 41, 12.6, 33); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(16.3, 67, 2.1, 3.6, -0.1, 0, Math.PI * 2); c.fill();
      // la lettura a caselle: quanto e' piena ognuna
      var d = c.getImageData(0, 0, m.width, m.height).data;
      function griglia(cel) {
        var nq = Math.floor(LW / cel), nr = Math.floor(LH / cel), cov = new Float32Array(nq * nr), lato = cel * U;
        for (var r = 0; r < nr; r++) for (var q = 0; q < nq; q++) {
          var s = 0, n = 0;
          for (var yy = Math.floor(r * lato); yy < Math.floor((r + 1) * lato); yy++) for (var xx = Math.floor(q * lato); xx < Math.floor((q + 1) * lato); xx++) { s += d[(yy * m.width + xx) * 4 + 3]; n++; }
          cov[r * nq + q] = s / (n * 255);
        }
        return { nq: nq, nr: nr, cov: cov, v: function (q, r) { return q < 0 || r < 0 || q >= nq || r >= nr ? 0 : cov[r * nq + q]; } };
      }
      // dentro: le caselle ben piene, un simbolo ciascuna, fioco
      var g1 = griglia(CEL), celle = [], q, r;
      for (r = 0; r < g1.nr; r++) for (q = 0; q < g1.nq; q++) {
        var c1 = g1.v(q, r); if (c1 < 0.55) continue;
        celle.push({ x: X0 + (q + 0.5) * CEL, y: Y0 + (r + 0.5) * CEL, c: c1, r: r, h: caso(q * 31.7 + r * 7.3), h2: caso(q * 3.1 + r * 17.9 + 5) });
      }
      // il contorno: caselle piccole a cavallo del bordo, simboli fitti e accesi: e' lui che disegna la figura
      var g2 = griglia(CEL2), orlo = [];
      for (r = 0; r < g2.nr; r++) for (q = 0; q < g2.nq; q++) {
        var c2 = g2.v(q, r); if (c2 < 0.12) continue;
        var vuoto = Math.min(g2.v(q - 1, r), g2.v(q + 1, r), g2.v(q, r - 1), g2.v(q, r + 1));
        if (c2 > 0.88 && vuoto > 0.12) continue;
        var cx0 = X0 + (q + 0.5) * CEL2;
        // da che parte guarda il bordo: a destra prende il rosso dello schermo
        var dx = g2.v(q + 1, r) - g2.v(q - 1, r);
        orlo.push({ x: cx0, y: Y0 + (r + 0.5) * CEL2, c: Math.min(1, c2 * 1.6), r: r, destra: dx < -0.1 || (dx < 0.1 && cx0 > 2), h: caso(q * 13.1 + r * 3.7 + 2), h2: caso(q * 7.7 + r * 11.3 + 9) });
      }
      SAG = { celle: celle, orlo: orlo, X0: X0, Y0: Y0, LW: LW, LH: LH };
      return SAG;
    }
    /* la sagoma di un filo, scritta una volta sola in un suo foglio: nera, il codice dentro appena
       grigio, il contorno di simboli neri con l'orlo grigio (come i fili). La si stampa piccola */
    function scriviSagoma(f) {
      var S = sagoma(), pr = Math.max(1.5, dpr) * 1.6, i, e, sp;
      f.img = document.createElement('canvas');
      f.img.width = Math.ceil(S.LW * pr); f.img.height = Math.ceil(S.LH * pr);
      var c = f.img.getContext('2d');
      c.fillStyle = '#000';
      for (i = 0; i < S.celle.length; i++) { e = S.celle[i]; c.fillRect((e.x - S.X0 - CEL * 0.55) * pr, (e.y - S.Y0 - CEL * 0.55) * pr, CEL * 1.1 * pr, CEL * 1.1 * pr); }
      c.font = '700 ' + (CEL * 1.1 * pr).toFixed(1) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (i = 0; i < S.celle.length; i++) {   // dentro: il codice, appena si vede
        e = S.celle[i]; c.globalAlpha = 0.35 + e.h * 0.35; c.fillStyle = '#26221f';
        c.fillText(glifo(f.seme * 3.7 + i * 1.91), (e.x - S.X0) * pr, (e.y - S.Y0) * pr);
      }
      c.globalAlpha = 1; c.font = '700 ' + (CEL2 * 1.3 * pr).toFixed(1) + 'px ' + FONT; c.lineJoin = 'round'; c.lineWidth = Math.max(1, pr * 0.9);
      for (i = 0; i < S.orlo.length; i++) {    // il contorno: e' lui che disegna la figura
        e = S.orlo[i]; var X = (e.x - S.X0) * pr, Y = (e.y - S.Y0) * pr, ch = glifo(f.seme * 5.3 + i * 2.37);
        c.globalAlpha = Math.min(1, e.c) * (0.6 + 0.4 * e.h2);
        c.strokeStyle = e.destra && e.h < 0.25 ? 'rgba(110,40,38,.8)' : 'rgba(92,86,80,.75)'; c.strokeText(ch, X, Y);
        c.fillStyle = '#000'; c.fillText(ch, X, Y);
      }
      c.globalAlpha = 1;
    }
    // LA SAGOMA IMPICCATA in fondo al filo: arriva il filo, lei cala con uno strattone e dondola; alla fine si sfalda
    function impiccata(f) {
      var S = sagoma(), s = f.sc, t = f.secca;
      if (!f.img) scriviSagoma(f);
      var tira = 1 - Math.pow(1 - cl(t / 0.9), 3);
      var rimb = t > 0.9 ? Math.sin((t - 0.9) * 10) * Math.exp(-(t - 0.9) * 2.4) * 3 * s : 0;
      var corda = (8 + 10 * s) * tira + rimb;
      var ang = Math.sin(T * 1.1 + f.ph) * 0.06 + Math.sin(T * 0.37 + f.ph * 2) * 0.03 + Math.sin(t * 2.4) * Math.exp(-t * 0.5) * 0.16;
      var giro = 0.8 + 0.2 * Math.cos(T * 0.45 + f.ph);
      var al = cl(t / 1.2) * (1 - f.sfalda);
      if (al <= 0) return;
      x.save();
      x.translate(xDi(f, f.y), f.y); x.rotate(ang);
      var passo = f.passo, nc = Math.floor(corda / passo);   // la corda: il filo che continua
      for (var k = 1; k <= nc; k++) { var sp = francobollo(glifo(f.seme + (k - Math.floor(T * f.vel)) * 2.71), f.fs, 'rgba(78,72,68,.6)'); x.globalAlpha = al * 0.8; x.drawImage(sp.c, -sp.w / 2, k * passo - sp.h / 2, sp.w, sp.h); }
      x.translate(0, corda); x.scale(giro, 1);
      x.globalAlpha = al;
      x.drawImage(f.img, S.X0 * s, S.Y0 * s, S.LW * s, S.LH * s);
      x.restore();
      x.globalAlpha = 1;
    }

    /* ---- I FILI CHE TENGONO SU L'OCCHIO: come un virus attaccato al buio. Dal bordo della mandorla
       partono radici nere con l'orlo grigio (come l'inchiostro), si allungano fino ai bordi e si
       ramificano; vicino all'occhio, peli corti e storti. Ogni tanto una goccia rossa corre lungo
       un filo verso l'occhio. L'occhio ci pende in mezzo e ondeggia appena ---- */
    var RETE = null, reteChiave = '';
    function semi(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
    function aBordo(px, py, dx, dy, R) {   // da (px,py) lungo (dx,dy) fino al rettangolo R
      var t = 1e9;
      if (dx > 1e-4) t = Math.min(t, (R.x1 - px) / dx); else if (dx < -1e-4) t = Math.min(t, (R.x0 - px) / dx);
      if (dy > 1e-4) t = Math.min(t, (R.y1 - py) / dy); else if (dy < -1e-4) t = Math.min(t, (R.y0 - py) / dy);
      return { x: px + dx * t, y: py + dy * t, L: t };
    }
    function bez(f, t, out) {
      var m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
      out.x = a * f.p[0] + b * f.p[2] + c * f.p[4] + d * f.p[6];
      out.y = a * f.p[1] + b * f.p[3] + c * f.p[5] + d * f.p[7];
      return out;
    }
    function filo(x0, y0, x1, y1, w0, w1, r, piega) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      var o1 = (r() - 0.5) * L * piega, o2 = (r() - 0.5) * L * piega, sag = L * 0.05;
      return {
        p: [x0, y0, x0 + dx * 0.33 + nx * o1, y0 + dy * 0.33 + ny * o1 + sag, x0 + dx * 0.66 + nx * o2, y0 + dy * 0.66 + ny * o2 + sag, x1, y1],
        nx: nx, ny: ny, w0: w0, w1: w1, L: L, ph: r() * 6.28, n: Math.max(6, Math.min(30, Math.round(L / 26)))
      };
    }
    function costruisciRete(G) {
      var r = semi(4417), sc = tel ? 0.75 : 1, vh = innerHeight;
      var R = { x0: 0, x1: W, y0: 0, y1: Math.min(H, G.cy + vh * 0.5) };   // fino ai bordi del primo schermo: di li' l'inferno li continua
      var radici = [], rami = [], peli = [], n = tel ? 10 : 16;
      for (var k = 0; k < n; k++) {
        var phi = (k + 0.5) / n * Math.PI * 2 - Math.PI / 2 + (r() - 0.5) * 0.3;
        var sb = Math.sin(phi);
        if (sb > 0.82 && r() < 0.8) continue;   // sotto, al centro, i fili quasi non ci sono: di li' cola l'inchiostro
        var ax = G.cx + Math.cos(phi) * G.a, ay = G.cy + sb * G.b * (sb < 0 ? 1.02 : 0.98);
        var dx = Math.cos(phi) + (r() - 0.5) * 0.5, dy = sb * 0.85 - 0.3 + (r() - 0.5) * 0.4;   // tirano un po' in su: lo tengono appeso
        var dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
        var E = aBordo(ax, ay, dx, dy, R);
        var f = filo(ax, ay, E.x, E.y, (3.4 + r() * 1.6) * sc, 0.7 * sc, r, 0.32);
        f.va = 0.09 + r() * 0.08; f.vp = r() * 3;   // la goccia rossa
        radici.push(f);
        // i rami: si staccano a meta' strada e vanno a prendersi un altro pezzo di bordo
        var nr = 1 + Math.floor(r() * 3);
        for (var j = 0; j < nr; j++) {
          var t0 = 0.3 + r() * 0.5, P = bez(f, t0, {}), q = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.6);
          var bx = dx * Math.cos(q) - dy * Math.sin(q), by = dx * Math.sin(q) + dy * Math.cos(q);
          var E2 = aBordo(P.x, P.y, bx, by, R);
          var w0 = (f.w0 + (f.w1 - f.w0) * t0) * 0.75;
          var g = filo(P.x, P.y, E2.x, E2.y, w0, 0.5 * sc, r, 0.4); g.da = f; g.t0 = t0;
          rami.push(g);
          // e qualche rametto piu' piccolo
          if (r() < 0.45) {
            var t1 = 0.35 + r() * 0.4, P2 = bez(g, t1, {}), q2 = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7);
            var cx2 = bx * Math.cos(q2) - by * Math.sin(q2), cy2 = bx * Math.sin(q2) + by * Math.cos(q2);
            var lun = Math.min(aBordo(P2.x, P2.y, cx2, cy2, R).L, 40 + r() * 140);
            var h2 = filo(P2.x, P2.y, P2.x + cx2 * lun, P2.y + cy2 * lun, w0 * 0.6, 0.3 * sc, r, 0.5); h2.da = g; h2.t0 = t1; h2.libero = true;
            rami.push(h2);
          }
        }
      }
      // i peli: corti, storti, tutto intorno alla mandorla (anche sotto)
      var np = tel ? 26 : 44;
      for (k = 0; k < np; k++) {
        var ph2 = r() * Math.PI * 2, s2 = Math.sin(ph2);
        var px = G.cx + Math.cos(ph2) * G.a * 0.97, py = G.cy + s2 * G.b * 0.97;
        var d2x = Math.cos(ph2) + (r() - 0.5) * 1.2, d2y = s2 + (r() - 0.5) * 1.2, l2 = (8 + r() * 26) * sc, d2 = Math.hypot(d2x, d2y) || 1;
        var pe = filo(px, py, px + d2x / d2 * l2, py + d2y / d2 * l2, 1.1 * sc, 0.25 * sc, r, 0.9); pe.pelo = true;
        peli.push(pe);
      }
      // i capi sul bordo, con la direzione: liminal/inferno.js li prolunga nella cattedrale
      var capi = [];
      radici.concat(rami).forEach(function (f) {
        if (f.libero) return;
        var ex = f.p[6], ey = f.p[7], dx = ex - f.p[4], dy = ey - f.p[5], dl = Math.hypot(dx, dy) || 1;
        // solo quelli che escono dal primo schermo (sul telefono i fili di sotto finiscono a mezz'aria, dietro le porte)
        var fuori = ex < 1 || ex > W - 1 || ey < 1 || (Math.abs(ey - R.y1) < 1 && Math.abs(R.y1 - vh) < 40);
        if (fuori) capi.push({ x: ex, y: ey, dx: dx / dl, dy: dy / dl, w: f.w1, ph: f.ph });
      });
      return { radici: radici, rami: rami, peli: peli, capi: capi };
    }
    var Pt = { x: 0, y: 0 }, Pp = { x: 0, y: 0 };
    // quanto l'attacco di un filo segue l'occhio (1 = attaccato all'occhio), e di quanto il filo da cui nasce si e' spostato li'
    function pesoAttacco(f) { return f.pelo ? 1 : f.da ? pesoAttacco(f.da) * (1 - f.t0) : 1; }
    function spinta(f, t, out) {   // lo spostamento di un punto del filo: l'occhio che ondeggia, e il filo che respira
      var pa = pesoAttacco(f), peso = f.pelo ? 1 : pa * (1 - t);
      var sw = Math.sin(T * 0.7 + f.ph) * (f.pelo ? 1.5 : 4) * Math.sin(t * Math.PI);
      out.x = OX * peso + f.nx * sw; out.y = OY * peso + f.ny * sw;
      if (f.da && !f.pelo) { var q = {}; spinta(f.da, f.t0, q); out.x += q.x * (1 - t) - OX * pa * (1 - t); out.y += q.y * (1 - t) - OY * pa * (1 - t); }
      return out;
    }
    var Sp = { x: 0, y: 0 };
    // un filo disegnato a tratti: piu' spesso dalla parte dell'occhio
    function tratti(f, orlo, nucleo) {
      var n = f.pelo ? 5 : f.n;
      for (var k = 0; k <= n; k++) {
        var t = k / n;
        bez(f, t, Pt); spinta(f, t, Sp); Pt.x += Sp.x; Pt.y += Sp.y;
        if (k) {
          var w = f.w0 + (f.w1 - f.w0) * t;
          x.beginPath(); x.moveTo(Pp.x, Pp.y); x.lineTo(Pt.x, Pt.y);
          if (orlo) { x.lineWidth = w + 1.6; x.strokeStyle = orlo; } else { x.lineWidth = w; x.strokeStyle = nucleo; }
          x.stroke();
        }
        Pp.x = Pt.x; Pp.y = Pt.y;
      }
    }
    function disegnaRete(G) {
      var chiave = W + 'x' + H + '|' + Math.round(G.cx) + ',' + Math.round(G.cy) + ',' + Math.round(G.A);
      if (chiave !== reteChiave) { RETE = costruisciRete(G); reteChiave = chiave; }
      var tutti = RETE.rami.concat(RETE.radici), i, f;   // niente peli intorno alla mandorla: sembravano ciglia
      x.globalAlpha = 1; x.lineCap = 'round';
      for (i = 0; i < tutti.length; i++) tratti(tutti[i], 'rgba(128,116,108,.62)', null);   // prima l'orlo grigio di tutti...
      for (i = 0; i < tutti.length; i++) tratti(tutti[i], null, '#040203');             // ...poi il nero
      // i nodi, dove un ramo si stacca
      for (i = 0; i < RETE.rami.length; i++) {
        f = RETE.rami[i]; var rr = f.w0 * 0.9 + 0.8; spinta(f, 0, Sp);
        x.beginPath(); x.arc(f.p[0] + Sp.x, f.p[1] + Sp.y, rr + 0.8, 0, 6.283); x.fillStyle = 'rgba(128,116,108,.62)'; x.fill();
        x.beginPath(); x.arc(f.p[0] + Sp.x, f.p[1] + Sp.y, rr, 0, 6.283); x.fillStyle = '#040203'; x.fill();
      }
      // le gocce rosse: dal bordo verso l'occhio, lungo le radici
      for (i = 0; i < RETE.radici.length; i++) {
        f = RETE.radici[i];
        var c = (T * f.va + f.vp) % 2.2; if (c > 1) continue;
        var t = 1 - c; bez(f, t, Pt); spinta(f, t, Sp);
        var gx = Pt.x + Sp.x, gy = Pt.y + Sp.y;
        var al = Math.sin(c * Math.PI);
        x.globalAlpha = al * 0.35; x.fillStyle = '#c4211c';
        x.beginPath(); x.arc(gx, gy, 5, 0, 6.283); x.fill();
        x.globalAlpha = al * 0.9; x.fillStyle = '#ff3b2b';
        x.beginPath(); x.arc(gx, gy, 1.6, 0, 6.283); x.fill();
      }
      x.globalAlpha = 1;
    }

    window.LiminalFili = function () { return null; };   // niente fili da prolungare
    var prima = 0, prossima = 0;
    function giro(ora) {
      if (!document.body.contains(sez)) return;
      requestAnimationFrame(giro);
      if (prima && ora - prima < 33) return;                 // trenta volte al secondo bastano
      var dt = Math.min(0.07, (ora - (prima || ora)) / 1000); prima = ora;
      if (document.hidden) return;
      var vis = sez.getBoundingClientRect(); if (vis.bottom < 0 || vis.top > innerHeight) return;   // fuori vista: si ferma
      misura();
      if (!W || !H) return;
      vY0 = -vis.top; vY1 = vY0 + innerHeight; T = ora / 1000;
      // ogni tanto ne scende uno nuovo
      if (ora > prossima) {
        prossima = ora + 2200 + Math.random() * 3800;
        if (fili.length < MAXV) nasci();
      }
      for (var i = fili.length - 1; i >= 0; i--) {
        var f = fili[i];
        if (f.fase === 0) {
          // scende piano; ogni tanto si ferma un attimo, come l'inchiostro che trova un ostacolo
          if (f.sosta > 0) f.sosta -= dt; else { f.y += f.v * dt; if (Math.random() < dt * 0.08) f.sosta = 0.6 + Math.random() * 1.4; }
          if (f.y >= f.fine) { f.y = f.fine; f.fase = 1; f.secca = 0; }   // in fondo: il codice si raccoglie nella sagoma
        } else {
          f.secca += dt;
          if (f.secca > 30) f.top += f.v * 1.4 * dt;           // dopo un po' il filo si svuota dall'alto...
          if (f.top >= f.y) f.sfalda = cl(f.sfalda + dt / 4);  // ...e la sagoma si sfalda
          if (f.sfalda >= 1) { fili.splice(i, 1); continue; }
        }
      }
      // si ridisegna solo la fascia che si vede (fuori non si disegna: quando ci si arriva si pulisce)
      x.globalAlpha = 1;
      x.clearRect(0, Math.max(0, vY0 - 30), W, innerHeight + 60);
      // l'occhio appeso: ondeggia appena, e i fili lo seguono
      var G = occhioGeo();
      if (G && !scr.classList.contains('grande')) {
        OX = Math.sin(T * 0.53) * 3 + Math.sin(T * 1.31) * 1.2; OY = Math.sin(T * 0.79 + 1) * 4;
        scr.style.transform = 'translate(' + OX.toFixed(2) + 'px,' + OY.toFixed(2) + 'px) rotate(' + (Math.sin(T * 0.41) * 0.5).toFixed(3) + 'deg)';
        // niente fili: l'occhio sta da solo nel buio, scendono solo le lacrime
      }
      for (i = 0; i < fili.length; i++) {
        disegnaFilo(fili[i]);
        if (fili[i].fase === 1 && fili[i].y < vY1 + 20 && fili[i].y > vY0 - 120) impiccata(fili[i]);
      }
      x.globalAlpha = 1;
    }
    misura();
    prossima = performance.now() + 1500;
    requestAnimationFrame(giro);
  }

