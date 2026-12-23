/* ============================================================
   MONTATORE.EXE — metti una traccia, e i disegni si montano da soli
   seguendo la drammaturgia del pezzo.

   1 · L'ASCOLTO (ascolto.js): lo spettro a bande, gli attacchi (cassa,
       rullante, hi-hat, note e la loro altezza), i bassi, lo sporco
       (la distorsione), il tempo; e le sezioni: intro, strofa, break,
       build, drop, ritornello, fine.
   2 · IL PIANO: ogni sezione ha il suo modo di montare.
       intro    la porta, lenta
       strofa   la discesa di liminal.exe, un disegno ogni due battute
       break    il vuoto: un disegno solo, lento, quasi spento
       build    la salita: i tagli accelerano (una battuta, mezza, un
                colpo), lo zoom stringe, il guasto sale; l'ultimo colpo
                prima del drop e' nero
       drop     il lampo, tutto esplode: Radio KaOsS live (la bocca, le
                figure, l'occhio) e i disegni che passano a colpi
       rit.     Radio KaOsS live: la bocca canta, si spalanca, l'occhio
       fine     la bocca di liminal.exe che si chiude
   3 · IL MONTAGGIO, fotogramma per fotogramma, sopra qualunque disegno:
       la cassa   pompa lo zoom e scuote lo schermo
       il basso   respira, allarga
       lo sporco  (la distorsione) SCOMPONE: fette che scorrono, blocchi
                  che saltano, i colori che si separano
       il rullante strappa una banda
       gli alti   la grana, le righe che sfarfallano
       le note    una banda di luce all'altezza della nota
       il drop    il lampo bianco e l'esplosione
   4 · LA SCOMPOSIZIONE E LA RICOMPOSIZIONE, come i visual dal vivo:
       il disegno si rompe in tessere che volano via e tornano al loro
       posto, a tempo. Sette modi: esplodi, vortice, fette, onda, pioggia,
       mosaico, pixel. Nel drop un modo diverso a ogni battuta e piccole
       scomposizioni sui colpi di cassa; nel ritornello piu' piano; nella
       strofa ogni tanto un'onda; il break si apre sgranato e si risolve;
       nel build le tessere si allontanano sempre di piu' e sul drop si
       rimettono insieme dal caos. Nei cambi di disegno il vecchio si
       smonta e il nuovo arriva a pezzi e si rimonta.
   ● REC: riparte dall'inizio e registra il video (si scarica a fine pezzo).
   ============================================================ */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var out = $('out'), vbox = $('vhs-container'), L = $('liminal'), pag = L.querySelector('.pagina');
  // i formati: 720p (regge dal vivo), 1080p, verticale 9:16 (per i social), quadrato. Si cambia al volo.
  var FORMATI = { '720': [1280, 720], '1080': [1920, 1080], 'verticale': [1080, 1920], 'quadrato': [1080, 1080] };
  var FORMATO = /[?&]hd\b/.test(location.search) ? '1080' : (function () { try { return localStorage.getItem('montatore-formato') || '720'; } catch (e) { return '720'; } })();
  if (!FORMATI[FORMATO]) FORMATO = '720';
  var W = FORMATI[FORMATO][0], H = FORMATI[FORMATO][1], HSEZ = H * 3;
  function misuraFormato() {
    out.width = W; out.height = H;
    [vbox, L, pag].forEach(function (e) { e.style.width = W + 'px'; if (e !== pag) e.style.height = H + 'px'; });
    if (window.__voltoMisura) window.__voltoMisura();
  }
  misuraFormato();
  var o = out.getContext('2d'), V = window.__volto, LS = window.LiminalStoria;
  var FILTRO = typeof o.filter === 'string';
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
  // i disegni: TUTTE le scene di liminal.exe (storia.js le elenca da sola); disegni.js da' i nomi e gli umori.
  // Una scena nuova in storia.js entra nel montatore da sola, anche se disegni.js non la conosce ancora.
  (function () {
    var tutte = (window.LiminalStoria && LiminalStoria.scene) || [], noti = {};
    DISEGNI.forEach(function (d) { noti[d.n] = 1; });
    tutte.forEach(function (n) { if (!noti[n]) DISEGNI.push({ n: n, nome: 'scena ' + n, umore: 'inquieto' }); });
    if (tutte.length) window.DISEGNI = DISEGNI.filter(function (d) { return tutte.indexOf(d.n) >= 0; });
    // le visual in simboli (audio/visual, fatte da tools/visual-ascii/converti.py): entrano nel sacchetto come i disegni
    if (window.VisualAscii) VisualAscii.lista.forEach(function (v) { DISEGNI.push({ n: v.n, nome: '\u25c6 ' + v.nome, umore: v.umore || 'inquieto', ascii: true }); });
  })();
  function asc(n) { return !!(window.VisualAscii && VisualAscii.e(n)); }
  var FIGURE = ['ragno', 'teschio', 'coniglio', 'lumaca', 'occhio', 'falena', 'cuore'].filter(function (f) { return window.RKFigure && RKFigure[f]; });

  /* ---------------- l'audio ---------------- */
  var au = new Audio(); au.preload = 'auto';
  guiElements.audioElement = au;
  var mediaDest = null;
  var M = window.MONTATORE = { tempo: null };   // il tempo lo puo' dare chi registra fuori dal browser (M.tempo = function)
  function adesso() { return M.tempo ? M.tempo() : au.currentTime; }
  function fermo() { return M.tempo ? false : au.paused; }
  function avviaAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    var src = audioCtx.createMediaElementSource(au);
    var cmp = audioCtx.createDynamicsCompressor();
    cmp.threshold.value = -24; cmp.knee.value = 10; cmp.ratio.value = 4; cmp.attack.value = 0.003; cmp.release.value = 0.25;
    gainNode = audioCtx.createGain(); gainNode.gain.value = 0.9;
    src.connect(cmp); cmp.connect(gainNode);
    analyser = audioCtx.createAnalyser(); analyser.fftSize = 512; dataArray = new Uint8Array(analyser.frequencyBinCount);
    gainNode.connect(analyser); analyser.connect(audioCtx.destination);
    mediaDest = audioCtx.createMediaStreamDestination(); gainNode.connect(mediaDest);
  }

  /* ---------------- 2 · il piano ---------------- */
  var SCELTI = {};
  try { SCELTI = JSON.parse(localStorage.getItem('montatore-disegni') || '{}'); } catch (e) { SCELTI = {}; }
  function acceso(k) { return SCELTI[k] !== false; }
  /* ---------------- gli stili: come si monta, secondo che musica e' ----------------
     L'ascolto dice che musica e' (ascolto.js, il carattere); lo stile decide:
       tagli      ogni quante battute cambia disegno nella strofa e nel break
       radio      dove entra Radio KaOsS: 'tutto' (ritornelli e drop), 'drop', 'mai'
       modi       i modi di scomporre che preferisce (escono piu' spesso; gli altri passano comunque tutti),
                  quanto spesso (ev) e quanto forte (amp)
       cambi      come si passa da un disegno all'altro: quanta discesa e quante tessere, e i modi preferiti
       guasto, pompa, note, lampo   quanto pesano la distorsione, la cassa, le note, il lampo del drop
       umori      quali disegni preferisce: calmi, inquieti, violenti
       fx         quanto pesano gli effetti dei visual: feedback, datamosh, slitscan, profondita */
  var STILI = {
    // QUIETO, il montaggio leggero (si parte sempre da qui): tagli lunghi, quasi niente glitch. Il glitch c'e' solo
    // nel passaggio da un disegno all'altro, cortissimo; gli effetti grossi solo nei momenti importanti (il build, il drop)
    quieto:   { nome: 'quieto', leggero: true, tagli: [8, 8], radio: 'mai', modi: ['onda', 'dissolvi', 'specchio'], ev: 0.3, amp: 0.55, discesa: 0, cambi: ['strisce', 'pixel', 'blocchi', 'fette'], lento: 2, guasto: 0.06, pompa: 0.25, note: 1.2, lampo: 0.35, umori: { calmo: 4, inquieto: 1.5, violento: 0.3 }, fx: { feedback: 0.6, datamosh: 0, slitscan: 0.4, profondita: 0.6, quattro: 0.7, nove: 0.4, rotazione: 0.5, caleido: 0.8, specchio: 0.7, tunnel: 0.8, onda: 0.5, negativo: 0, strobo: 0 } },
    melodico: { nome: 'melodico', tagli: [4, 8], radio: 'drop', modi: ['onda', 'vortice', 'pioggia', 'dissolvi', 'specchio'], ev: 0.6, amp: 0.75, discesa: 0.55, cambi: ['onda', 'vortice', 'dissolvi', 'specchio'], lento: 1.4, guasto: 0.5, pompa: 0.6, note: 1.6, lampo: 0.6, umori: { calmo: 2.5, inquieto: 2, violento: 0.6 }, fx: { feedback: 0.9, datamosh: 0.35, slitscan: 1, profondita: 0.6, quattro: 0.8, nove: 0.5, rotazione: 0.8, caleido: 1, specchio: 1, tunnel: 0.9, onda: 1, negativo: 0.3, strobo: 0.3 } },
    groove:   { nome: 'groove', tagli: [2, 4], radio: 'tutto', modi: ['fette', 'battuta', 'mosaico', 'blocchi'], ev: 1, amp: 0.9, discesa: 0.4, cambi: ['fette', 'battuta', 'blocchi'], lento: 1, guasto: 0.8, pompa: 1, note: 1, lampo: 0.8, rullante: true, umori: { calmo: 1, inquieto: 2, violento: 1.3 }, fx: { feedback: 0.6, datamosh: 0.9, slitscan: 0.8, profondita: 0.6 } },
    dritto:   { nome: 'dritto', tagli: [2, 4], radio: 'drop', modi: ['mosaico', 'battuta', 'blocchi', 'pixel', 'strisce'], ev: 1.2, amp: 0.8, discesa: 0.35, cambi: ['mosaico', 'strisce', 'battuta'], lento: 1, guasto: 0.8, pompa: 1.5, note: 0.8, lampo: 1, cassa: true, umori: { calmo: 0.7, inquieto: 2, violento: 1.5 }, fx: { feedback: 1, datamosh: 0.5, slitscan: 0.6, profondita: 1 } },
    veloce:   { nome: 'veloce', tagli: [1, 2], radio: 'tutto', modi: ['fette', 'strisce', 'battuta', 'esplodi', 'zoom'], ev: 1.5, amp: 1, discesa: 0.15, cambi: ['fette', 'esplodi', 'zoom', 'strisce'], lento: 0.7, guasto: 1, pompa: 1.1, note: 0.8, lampo: 1, cassa: true, umori: { calmo: 0.5, inquieto: 1.5, violento: 2.5 }, fx: { feedback: 0.5, datamosh: 1, slitscan: 0.7, profondita: 0.8 } },
    pesante:  { nome: 'pesante', tagli: [2, 4], radio: 'tutto', modi: ['esplodi', 'vortice', 'risucchio', 'zoom', 'blocchi', 'fette'], ev: 1, amp: 1.05, discesa: 0.45, cambi: ['esplodi', 'vortice', 'risucchio', 'zoom'], lento: 1, guasto: 1.2, pompa: 1, note: 1, lampo: 1, umori: { calmo: 0.4, inquieto: 1.5, violento: 3 }, fx: { feedback: 0.8, datamosh: 1, slitscan: 0.8, profondita: 1 } }
  };
  var STILE_SCELTO = 'quieto';   // si parte sempre col montaggio leggero; lo cambi tu se serve
  function stileDi(A) { return STILI[STILE_SCELTO !== 'auto' && STILI[STILE_SCELTO] ? STILE_SCELTO : (A.carattere && STILI[A.carattere.stile] ? A.carattere.stile : 'pesante')]; }
  // il colpo vero piu' vicino: i tagli si agganciano alla cassa (se il tempo del pezzo scivola, i tagli no)
  function aggancia(A, t) {
    var a = Math.max(0, Math.floor((t - A.beat * 0.2) * A.fps)), b = Math.min(A.F - 1, Math.ceil((t + A.beat * 0.2) * A.fps)), bi = -1, bv = 0.5;
    for (var f = a; f <= b; f++) if (A.cassa[f] > bv && (f === 0 || A.cassa[f] > A.cassa[f - 1])) { bv = A.cassa[f]; bi = f; }
    return bi >= 0 && (A.cassa[bi - 1] || 0) < A.cassa[bi] * 0.6 ? bi / A.fps : t;
  }

  function pianifica(A, tr) {
    var beat = A.beat, bar = beat * 4, segs = [], ST = stileDi(A);
    var umoreDi = {}; DISEGNI.forEach(function (d) { umoreDi[d.n] = d.umore || 'inquieto'; });
    var lista = DISEGNI.filter(function (d) { return !d.ruolo && acceso(d.n); }).map(function (d) { return d.n; });
    var inizio = DISEGNI.filter(function (d) { return d.ruolo === 'inizio' && acceso(d.n); })[0];
    var fine = DISEGNI.filter(function (d) { return d.ruolo === 'fine' && acceso(d.n); })[0];
    var radioDrop = acceso('radio') && ST.radio !== 'mai', radioRit = acceso('radio') && ST.radio === 'tutto';
    if (!lista.length) lista = DISEGNI.filter(function (d) { return acceso(d.n); }).map(function (d) { return d.n; });
    if (!lista.length) lista = ['27'];
    // il sacchetto, pesato sugli umori dello stile: i disegni che stanno bene con questa musica escono piu' spesso
    var sacco = [], prima = null;
    function pesca() {
      if (!sacco.length) {
        // disegni e visual in simboli insieme, meta' e meta': i simboli sono tanti pezzi, quindi ognuno pesa meno
        var nA = lista.filter(asc).length, nD = lista.length - nA, kA = nA && nD ? nD / nA : 1;
        var giro = [];
        lista.forEach(function (n) { var w = (ST.umori[umoreDi[n]] || 1) * (asc(n) ? kA : 1); giro.push({ n: n, w: w }); });
        // per ogni giro del sacchetto si pescano i pezzi secondo il peso (cosi' anche un peso sotto 1 esce, ma meno spesso)
        giro.forEach(function (g, gi) { var c = Math.floor(g.w) + (caso(gi * 3.3 + segs.length * 0.7) < g.w - Math.floor(g.w) ? 1 : 0); for (var r = 0; r < c; r++) sacco.push(g.n); });
        if (!sacco.length) sacco = lista.slice();
        for (var i = sacco.length - 1; i > 0; i--) { var j = Math.floor(caso(i * 7.1 + segs.length) * (i + 1)), x = sacco[i]; sacco[i] = sacco[j]; sacco[j] = x; }
      }
      var k = sacco.length - 1; while (k > 0 && sacco[k] === prima) k--;
      return (prima = sacco.splice(k, 1)[0]);
    }
    function S(t0, t1, n, tipo) { segs.push({ t0: t0, t1: t1, k: 'S', n: n, tipo: tipo }); }
    function tagli(s, passo, tipo) { for (var t = s.t0; t < s.t1 - 0.05; t += passo) S(t, Math.min(s.t1, t + passo), pesca(), tipo); }
    var nFig = 0;
    A.sezioni.forEach(function (s, i) {
      var dur = s.t1 - s.t0;
      if (s.tipo === 'intro') { S(s.t0, s.t1, inizio ? inizio.n : pesca(), 'intro'); return; }
      if (s.tipo === 'fine') { S(s.t0, s.t1, fine ? fine.n : pesca(), 'fine'); return; }
      if (s.tipo === 'break') { tagli(s, Math.min(dur, bar * ST.tagli[1]), 'break'); return; }
      if (s.tipo === 'strofa') { tagli(s, bar * ST.tagli[0] * (beat > 0.6 ? 2 : 1), 'strofa'); return; }
      if (s.tipo === 'build') {
        // i tagli accelerano verso il drop; l'ultimo colpo e' nero (il silenzio prima della caduta)
        var t = s.t0, fineB = s.t1 - beat, primo = Math.min(bar * ST.tagli[0], bar * 2);
        while (t < fineB - 0.05) { var resta = (fineB - t) / Math.max(0.1, fineB - s.t0), passo = resta > 0.5 ? primo : resta > 0.25 ? bar / 2 : beat; S(t, Math.min(fineB, t + passo), pesca(), 'build'); t += passo; }
        if (ST.nome !== 'quieto') segs.push({ t0: fineB, t1: s.t1, k: 'N', tipo: 'build' }); else segs[segs.length - 1].t1 = s.t1;
        return;
      }
      if (s.tipo === 'drop') {
        if (!radioDrop) { tagli(s, ST.nome === 'quieto' ? bar * 2 : beat * Math.max(1, ST.tagli[0]), 'drop'); return; }
        var cue = [{ t: s.t0, c: 'fig', f: FIGURE[nFig % FIGURE.length], eff: EFF_RADIO[nFig % EFF_RADIO.length] }]; nFig++;
        if (dur > bar * 2.5) cue.push({ t: s.t0 + bar * 2, c: 'bocca' });
        if (dur > bar * 4.5) cue.push({ t: s.t0 + bar * 4, c: 'apre' });
        var v = { t0: s.t0, t1: s.t1, k: 'V', tipo: 'drop', cue: cue };
        segs.push(v);
        var ogni = ST.nome === 'veloce' ? 2 : 4;
        for (var b = ogni - 1; b * bar < dur - bar; b += ogni) {   // gli inserti: un disegno per due colpi, poi si torna alla radio
          var ti = s.t0 + b * bar + bar / 2;
          v.t1 = ti; S(ti, ti + beat * 2, pesca(), 'drop');
          v = { t0: ti + beat * 2, t1: s.t1, k: 'V', tipo: 'drop', cue: [], continua: true }; segs.push(v);
        }
        return;
      }
      if (!radioRit) { tagli(s, bar * Math.max(1, ST.tagli[0] / 2), 'rit'); return; }
      segs.push({ t0: s.t0, t1: s.t1, k: 'V', tipo: 'rit', cue: dur > bar * 3.5 ? [{ t: s.t0 + bar * 2, c: 'apre' }] : [] });
    });
    segs.sort(function (a, b) { return a.t0 - b.t0; });
    // i tagli sul colpo vero
    for (var g = 1; g < segs.length; g++) { var ta = aggancia(A, segs[g].t0); if (ta > segs[g - 1].t0 + 0.1 && ta < segs[g].t1 - 0.1) { segs[g].t0 = ta; segs[g - 1].t1 = ta; } }
    // nessuna inquadratura troppo lunga: anche nelle parti lente ogni disegno deve fare tutta la sua animazione.
    // Un pezzo lungo diventa piu' disegni, ognuno animato da capo a fondo (al massimo un poco piu' svelto)
    var MAXS = Math.max(4.5, Math.min(9, bar * 4)), spezzati = [];
    segs.forEach(function (g) {
      var d = Math.min(g.t1, A.dur) - g.t0;
      if (g.k !== 'S' || d <= MAXS * 1.3) { spezzati.push(g); return; }
      var n = Math.ceil(d / MAXS), passo = d / n, prima = null;
      for (var k = 0; k < n; k++) {
        var c = {}; for (var q in g) c[q] = g[q];
        c.t0 = k ? aggancia(A, g.t0 + k * passo) : g.t0; c.t1 = k === n - 1 ? g.t1 : g.t0 + (k + 1) * passo;
        if (prima) prima.t1 = c.t0;
        if (g.tipo === 'fine') { if (k < n - 1) c.n = pesca(); }
        else if (k > 0) c.n = pesca();
        spezzati.push(c); prima = c;
      }
    });
    segs = spezzati;
    segs[segs.length - 1].t1 = A.dur + 5;
    var giroT = giroModi(ST.cambi, 8.1);
    // i cambi: una parte scendendo nella pagina, il resto smontando il disegno e rimontando il nuovo (dipende dallo stile)
    segs.forEach(function (g2, i) {
      var pv = segs[i - 1]; if (!pv) return;
      var forte = g2.tipo === 'drop' || g2.tipo === 'rit' || g2.tipo === 'build';
      g2.tessere = ST.leggero ? true : (pv.k !== g2.k) || (forte && ST.nome !== 'quieto') || (g2.k === 'S' && caso(i * 9.7) > ST.discesa);
      g2.modoT = giroT[i % giroT.length];
    });
    // le parole chiamano i disegni: dove una riga del testo nomina qualcosa, esce la scena che lo mostra
    if (tr && tr.testo && tr.testo.length && window.Parole) {
      var ok = {}; DISEGNI.forEach(function (d) { if (acceso(d.n) && !d.ruolo) ok[d.n] = 1; });
      segs.forEach(function (g, i) {
        var righeQui = tr.testo.filter(function (r) { return r.t >= g.t0 - 0.25 && r.t < g.t1 - 0.25; });
        if (!righeQui.length) return;
        var K = Parole.chiavi(righeQui.map(function (r) { return r.r; }).join(' '));
        if (g.k === 'S' && g.tipo !== 'intro' && g.tipo !== 'fine') {
          var prima2 = segs[i - 1] && segs[i - 1].n, sc = K.scene.filter(function (n) { return ok[n] && n !== prima2; })[0];
          if (sc) { g.n = sc; g.parola = K.parole[0]; }
        } else if (g.k === 'V' && g.cue && g.cue[0] && g.cue[0].c === 'fig' && K.figura && FIGURE.indexOf(K.figura) >= 0) { g.cue[0].f = K.figura; g.parola = K.parole[0]; }
      });
    }
    segs.fx = regiaEffetti(A, segs, ST);
    segs.ev = eventi(A, ST);
    segs.stile = ST;
    return segs;
  }

  /* ---------------- la regia degli effetti dei visual (effetti.js) ----------------
     Finestre di tempo con un effetto e una forza che va da f0 a f1:
       intro, fine   il feedback (le scie, il tunnel) che si apre / si chiude
       break         il feedback lento, o lo slitscan (il tempo che si piega)
       build         la profondita' sale (si entra) col feedback
       drop          la spinta della profondita' sulla prima battuta; ogni 8 battute lo slitscan
       rit., strofa  lo slitscan sulle frasi, poco feedback
     e alcuni tagli non si smontano a tessere ma si impastano: il datamosh. */
  function regiaEffetti(A, segs, ST) {
    var FW = [], beat = A.beat, bar = beat * 4;
    function w(t0, t1, m, f0, f1) { if (t1 > t0) FW.push({ t0: t0, t1: t1, m: m, f0: f0, f1: f1 == null ? f0 : f1 }); }
    A.sezioni.forEach(function (s, i) {
      var d = s.t1 - s.t0, b;
      if (ST.leggero && s.tipo !== 'build' && s.tipo !== 'drop') return;
      if (s.tipo === 'intro') w(s.t0, s.t1, 'feedback', 0.55, 0.3);
      else if (s.tipo === 'fine') w(s.t0, Math.min(s.t1, A.dur), 'feedback', 0.4, 0.85);
      else if (s.tipo === 'break') { if (i % 2) w(s.t0, s.t1, 'feedback', 0.7, 0.5); else w(s.t0, s.t1, 'slitscan', 0.55, 0.2); }
      else if (s.tipo === 'build') { w(s.t0, s.t1, 'profondita', 0.15, 1); w(s.t0, s.t1, 'feedback', 0.2, 0.7); }
      else if (s.tipo === 'drop') { w(s.t0, s.t0 + bar, 'profondita', 1, 0); for (b = 6; b * bar < d - bar; b += 8) w(s.t0 + b * bar, s.t0 + b * bar + beat * 2, 'slitscan', 0.85, 0.3); w(s.t0, s.t1, 'feedback', 0.3); }
      else if (s.tipo === 'rit') { for (b = 4; b * bar < d; b += 8) w(s.t0 + b * bar, Math.min(s.t1, s.t0 + (b + 2) * bar), 'slitscan', 0.6, 0.2); w(s.t0, s.t1, 'feedback', 0.22); }
      else if (s.tipo === 'strofa') { for (b = 8; b * bar < d; b += 16) w(s.t0 + b * bar, Math.min(s.t1, s.t0 + (b + 1) * bar), 'slitscan', 0.45, 0.1); }
    });
    segs.forEach(function (g, i) {
      if (!i) return; var forte = g.tipo === 'drop' || g.tipo === 'build' || g.tipo === 'rit';
      if (caso(i * 4.1 + 0.7) < ST.fx.datamosh * (forte ? 0.35 : 0.15)) { g.mosh = true; g.tessere = false; w(g.t0, g.t0 + Math.min(beat * 1.5, (g.t1 - g.t0) * 0.8), 'datamosh', 0.95, 0); }
    });
    // gli effetti di spazio: gli schermi, la rotazione, il caleidoscopio... a battute, mai lo stesso due volte di fila
    var giro = ['quattro', 'rotazione', 'caleido', 'nove', 'tunnel', 'specchio', 'onda'], gi = 0, ultimo = '';
    function prossimo(lista, seme) {
      for (var p = 0; p < 12; p++) { var m = lista[Math.floor(caso(seme + p * 1.7) * lista.length)]; if (m !== ultimo && (!ST.fx || ST.fx[m] == null || ST.fx[m] > 0.15)) { ultimo = m; return m; } }
      ultimo = lista[gi++ % lista.length]; return ultimo;
    }
    A.sezioni.forEach(function (s, i) {
      var d = s.t1 - s.t0, b, nb = Math.max(1, Math.floor(d / bar)), sm = i * 13.1;
      if (ST.leggero && s.tipo !== 'build' && s.tipo !== 'drop') return;   // leggero: gli effetti grossi solo nei momenti importanti
      if (ST.leggero && s.tipo === 'drop') { for (b = 4; b < nb; b += 8) w(s.t0 + b * bar, Math.min(s.t1, s.t0 + (b + 2) * bar), prossimo(['quattro', 'caleido', 'tunnel', 'nove'], sm + b), 0.85, 0.6); return; }
      if (s.tipo === 'drop') {
        for (b = 1; b < nb; b += 2) if (caso(sm + b) < 0.75) w(s.t0 + b * bar, Math.min(s.t1, s.t0 + (b + 1) * bar), prossimo(['quattro', 'nove', 'rotazione', 'caleido', 'tunnel', 'specchio'], sm + b), 0.95, 0.8);
        if (nb > 4) w(s.t1 - bar, s.t1, 'quattro', 1, 1);
      } else if (s.tipo === 'build') {
        w(s.t0, s.t1, 'rotazione', 0.15, 1);
        if (d > bar * 2) w(s.t1 - Math.min(d / 2, bar * 4), s.t1 - bar, 'tunnel', 0.2, 0.9);
        w(Math.max(s.t0, s.t1 - bar), s.t1 - beat, 'strobo', 0.4, 0.9);
      } else if (s.tipo === 'rit') {
        for (b = 0; b < nb; b += 4) w(s.t0 + b * bar, Math.min(s.t1, s.t0 + (b + 2) * bar), prossimo(['quattro', 'caleido', 'specchio', 'nove'], sm + b), 0.85, 0.7);
      } else if (s.tipo === 'strofa') {
        for (b = 2; b < nb; b += 4) w(s.t0 + b * bar, Math.min(s.t1, s.t0 + (b + 1) * bar), prossimo(['specchio', 'onda', 'quattro', 'rotazione', 'caleido'], sm + b), 0.75, 0.5);
      } else if (s.tipo === 'break') {
        w(s.t0, s.t1, prossimo(['caleido', 'onda', 'tunnel', 'quattro'], sm), 0.55, 0.35);
      } else if (s.tipo === 'intro') {
        w(s.t0 + Math.min(d * 0.5, bar * 2), s.t1, 'onda', 0.15, 0.45);
      } else if (s.tipo === 'fine') {
        w(s.t0, s.t1, 'rotazione', 0.2, 0.6); w(s.t0 + d * 0.4, s.t1, 'tunnel', 0.2, 0.8);
      }
    });
    FW.sort(function (a, b) { return a.t0 - b.t0; });
    return FW;
  }
  var NOMI_FX = (window.Effetti && Effetti.MODI) || ['feedback', 'datamosh', 'slitscan', 'profondita'];
  var DESCR_FX = { feedback: 'le scie, il tunnel di luce', datamosh: 'i pixel che colano', slitscan: 'il tempo che si piega', profondita: 'la camera che entra',
    quattro: '4 schermi (uguali, specchiati, in ritardo)', nove: '9 schermi, la griglia del drop', rotazione: 'l\'inquadratura gira', caleido: 'il caleidoscopio',
    specchio: 'la meta\' specchiata', tunnel: 'il disegno dentro se stesso', onda: 'lo schermo che ondeggia', negativo: 'il colpo in negativo', strobo: 'il lampeggio del build' };
  var INT = {};   // quanto pesa ogni effetto (0..1.5), e 'tutti' per tutti
  try { INT = JSON.parse(localStorage.getItem('montatore-intensita') || '{}'); } catch (e) { INT = {}; }
  function intensita(m) { var a = INT[m] == null ? 1 : INT[m], b = INT.tutti == null ? 1 : INT.tutti; return a * b; }
  /* GLI EFFETTI DAL VIVO: quelli che accendi adesso dai pad (sopra a quelli del montaggio automatico).
     LIVEFX[m] = quanto (0..1.5); AUTO_SPENTO: il montaggio automatico non mette piu' effetti (restano solo i tuoi) */
  var LIVEFX = {}, AUTO_SPENTO = false;
  function forzeEffetti(P, s, t) {
    var R = forzeAuto(P, s, t);
    for (var m in LIVEFX) if (LIVEFX[m] > 0) R[m] = Math.max(AUTO_SPENTO ? 0 : (R[m] || 0), LIVEFX[m] * (INT.tutti == null ? 1 : INT.tutti));
    return R;
  }
  function forzeAuto(P, s, t) {
    var R = {}, ST = P.stile || STILI.pesante;
    if (AUTO_SPENTO) return R;
    if (s.fx && s.fx !== 'auto') { if (s.fx !== 'nessuno' && acceso('fx:' + s.fx)) R[s.fx] = 0.85 * intensita(s.fx); return R; }   // scelto a mano nella timeline
    (P.fx || []).forEach(function (w) {
      if (t < w.t0 || t >= w.t1 || !acceso('fx:' + w.m)) return;
      var pe = ST.fx && ST.fx[w.m] != null ? ST.fx[w.m] : 1;
      var f = (w.f0 + (w.f1 - w.f0) * (t - w.t0) / (w.t1 - w.t0)) * pe * intensita(w.m);
      R[w.m] = Math.max(R[w.m] || 0, f);
    });
    return R;
  }
  // rifare il piano tenendo i pezzi bloccati a mano nella timeline
  function ripianifica(tr) {
    var vecchio = tr.piano || [], nuovo = pianifica(tr.an, tr), fxN = nuovo.fx, evN = nuovo.ev, stN = nuovo.stile;
    vecchio.filter(function (g) { return g.bloccato; }).forEach(function (b) {
      var c = JSON.parse(JSON.stringify(b));
      nuovo = nuovo.filter(function (g) { return !(g.t0 >= c.t0 - 0.01 && g.t1 <= c.t1 + 0.01); });
      nuovo.forEach(function (g) { if (g.t0 < c.t0 && g.t1 > c.t0) g.t1 = c.t0; if (g.t0 < c.t1 && g.t1 > c.t1) g.t0 = c.t1; });
      nuovo.push(c); nuovo.sort(function (x, y) { return x.t0 - y.t0; });
    });
    nuovo.fx = fxN; nuovo.ev = evN; nuovo.stile = stN;
    return nuovo;
  }

  /* ---------------- la scomposizione e la ricomposizione, a tempo ----------------
     Come i visual dal vivo: il disegno si rompe in tessere che volano via e tornano al loro posto.
     Gli eventi sono scritti prima, sul battere: ognuno dura uno o due colpi, una battuta; dentro c'e'
     l'andata (si scompone) e il ritorno (si ricompone). Le tessere partono un poco dopo l'una l'altra:
     dal centro verso fuori, per colonne, a caso. */
  /* tutti i modi di scomporre e ricomporre: quelli delle tessere, quelli di Radio KaOsS (volto.js: blocchi,
     specchio, risucchio, zoom, battuta, dissolvi) e le strisce di codice di liminal.exe (storia.js, la scena
     che arriva a pezzi). Ogni stile li usa SEMPRE TUTTI: ne preferisce alcuni (escono piu' spesso), ma in
     ogni giro passano tutti. */
  var MODI = ['esplodi', 'vortice', 'fette', 'onda', 'pioggia', 'mosaico', 'pixel', 'blocchi', 'specchio', 'risucchio', 'zoom', 'battuta', 'dissolvi', 'strisce'];
  var EFF_RADIO = ['esplode', 'fette', 'pioggia', 'vortice', 'blocchi', 'specchio', 'risucchio', 'zoom', 'onda', 'battuta', 'dissolvi'];
  // il giro dei modi: ognuno compare almeno una volta, i preferiti dello stile tre volte; l'ordine e' mescolato (sempre uguale per lo stesso pezzo)
  function giroModi(preferiti, seme) {
    var g = [];
    MODI.forEach(function (m) { var c = preferiti.indexOf(m) >= 0 ? 3 : 1; for (var i = 0; i < c; i++) g.push(m); });
    for (var i = g.length - 1; i > 0; i--) { var j = Math.floor(caso(i * 5.9 + seme) * (i + 1)), x = g[i]; g[i] = g[j]; g[j] = x; }
    for (i = 1; i < g.length; i++) if (g[i] === g[i - 1]) { var k = (i + 2) % g.length, y = g[i]; g[i] = g[k]; g[k] = y; }
    return g;
  }
  function eventi(A, ST) {
    var EV = [], beat = A.beat, bar = beat * 4, n = 0, MO = giroModi(ST.modi, 3.7), am = ST.amp, fq = ST.ev;
    function forza(t) { var a = Math.max(0, Math.floor((t - 0.05) * A.fps)), b = Math.min(A.F, Math.ceil((t + 0.08) * A.fps)), m = 0; for (var f = a; f < b; f++) m = Math.max(m, A.cassa[f]); return m; }
    function rull(t) { var a = Math.max(0, Math.floor((t - 0.05) * A.fps)), b = Math.min(A.F, Math.ceil((t + 0.08) * A.fps)), m = 0; for (var f = a; f < b; f++) m = Math.max(m, A.rullante[f]); return m; }
    function E(t, d, m, a, x) { var e = { t: aggancia(A, t), d: d, m: m, a: Math.min(1, a * am) }; if (x) for (var k in x) e[k] = x[k]; EV.push(e); }
    var ogniBattuta = fq >= 1.4 ? 1 : fq >= 1 ? 2 : fq >= 0.6 ? 4 : 8;   // nel drop e nel ritornello: un evento grande ogni tante battute
    A.sezioni.forEach(function (s, si) {
      if (s.tipo === 'drop' && (si === 0 || A.sezioni[si - 1].tipo !== 'drop')) E(s.t0, beat * 2, ST.nome === 'quieto' ? 'pixel' : 'esplodi', 1, ST.nome === 'quieto' ? { risolve: true } : { implodi: true });
      if (ST.leggero && s.tipo !== 'drop') return;   // leggero: le scomposizioni solo nei drop
      var k0 = Math.ceil((s.t0 - A.t0) / beat - 1e-6);
      for (var k = k0; A.t0 + k * beat < s.t1 - 0.05; k++) {
        var tb = A.t0 + k * beat, giu = k % 4 === 0, en = s.energia || 0.5, c = forza(tb), r = rull(tb);
        if (s.tipo === 'drop') {
          if (k === k0) continue;
          if (ST.leggero) { if (k % 16 === 0) E(tb, beat * 2, MO[n++ % MO.length], 0.6); continue; }
          if (giu && (k / 4) % (ogniBattuta > 2 ? 2 : 1) === 0) E(tb, beat * (k % 8 === 0 ? 2 : 1), MO[n++ % MO.length], 0.55 + 0.45 * Math.min(1, en * 1.2));
          else if (ST.cassa && c > 0.5) E(tb, beat * 0.5, 'mosaico', 0.18 + 0.25 * c);
          else if (ST.rullante && r > 0.5) E(tb, beat * 0.5, 'fette', 0.2 + 0.3 * r);
          else if (fq >= 1 && c > 0.55) E(tb, beat * 0.5, k % 2 ? 'mosaico' : 'fette', 0.18 + 0.25 * c);
        } else if (s.tipo === 'rit') {
          if (k % (4 * ogniBattuta * 2) === 0) E(tb, beat * 2, MO[n++ % MO.length], 0.5);
          else if (giu && fq >= 0.6) E(tb, beat, ['onda', 'battuta', 'strisce', 'dissolvi'][(k / 4) % 4], 0.3);
          else if (ST.rullante && r > 0.6) E(tb, beat * 0.5, 'fette', 0.15);
          else if (ST.cassa && c > 0.6) E(tb, beat * 0.5, 'mosaico', 0.12);
        } else if (s.tipo === 'strofa') {
          var ogni = Math.round(16 / fq);
          if (k % ogni === Math.floor(ogni / 2)) E(tb, bar * (ST.lento || 1), MO[n++ % MO.length], 0.35);
          else if (ST.cassa && giu && c > 0.7) E(tb, beat * 0.5, 'mosaico', 0.12);
          else if (ST.rullante && r > 0.7) E(tb, beat * 0.5, 'fette', 0.12);
        } else if (s.tipo === 'break') {
          if (k === k0) E(tb, bar * 2 * (ST.lento || 1), 'pixel', 0.8, { risolve: true });   // il break si apre sgranato e si risolve piano
        } else if (s.tipo === 'build') {
          var q = (tb - s.t0) / Math.max(0.1, s.t1 - s.t0);
          if (q > 0.5 && c > 0.4 && fq >= 0.6) E(tb, beat * 0.5, 'mosaico', 0.2 + 0.3 * q);
        }
      }
    });
    EV.sort(function (a, b) { return a.t - b.t; });
    return EV;
  }
  function liscio(x) { return x * x * (3 - 2 * x); }
  // disegna src a tessere; e = 0 composto, 1 tutto scomposto
  function tessere(ctx, src, modo, e, seme) {
    var GR = { fette: [1, 18], blocchi: [6, 4], battuta: [1, 12], dissolvi: [32, 18], strisce: [1, 45] }[modo] || [24, 14];
    var cols = GR[0], rows = GR[1], tw = W / cols, th = H / rows, cx = W / 2, cy = H / 2, r, c;
    for (r = 0; r < rows; r++) for (c = 0; c < cols; c++) {
      var i = r * cols + c, r1 = caso(i * 1.31 + seme), r2 = caso(i * 2.77 + seme), r3 = caso(i * 3.93 + seme);
      var px = c * tw + tw / 2, py = r * th + th / 2, dx = px - cx, dy = py - cy, dist = Math.sqrt(dx * dx + dy * dy) / (W * 0.58);
      var del = modo === 'pioggia' ? c / cols : modo === 'onda' ? dist : modo === 'vortice' || modo === 'risucchio' ? 1 - dist : modo === 'battuta' || modo === 'dissolvi' ? 0 : r1;
      var k = liscio(cl(e * 1.6 - del * 0.6));
      if (k < 0.002) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(src, c * tw, r * th, tw, th, c * tw, r * th, tw, th); continue; }
      var ox = 0, oy = 0, rot = 0, sx = 1, sy = 1, al = 1;
      if (modo === 'esplodi') { ox = dx * (0.8 + r2 * 1.6) * k + (r3 - 0.5) * W * 0.15 * k; oy = dy * (0.8 + r3 * 1.6) * k + (r1 - 0.5) * H * 0.15 * k; rot = (r2 - 0.5) * 4 * k; sx = sy = 1 - 0.45 * k * r3; al = 1 - 0.5 * k * k; }
      else if (modo === 'vortice') { var an = k * (1.4 + r1 * 1.6), ca = Math.cos(an), sa = Math.sin(an), rr = 1 + 0.45 * k; ox = (dx * ca - dy * sa) * rr - dx; oy = (dx * sa + dy * ca) * rr - dy; rot = an; sx = sy = 1 - 0.3 * k; }
      else if (modo === 'fette') { ox = (r % 2 ? 1 : -1) * W * (0.5 + r1 * 0.7) * k; sx = 1 + 0.3 * k; }
      else if (modo === 'pioggia') { oy = H * (0.35 + r2 * 1.1) * k; ox = (r1 - 0.5) * tw * 3 * k; rot = (r3 - 0.5) * 2 * k; al = 1 - 0.7 * k; }
      else if (modo === 'onda') { sx = Math.cos(k * Math.PI) * (1 - 0.35 * k); sy = 1 - 0.35 * k; oy = -Math.sin(k * Math.PI) * th * 0.6; }
      else if (modo === 'blocchi') { var kq = Math.round(k * 4) / 4, dir = Math.floor(r1 * 4); if (dir < 2) ox = (dir ? 1 : -1) * W * (0.15 + 0.3 * r2) * kq; else oy = (dir === 2 ? 1 : -1) * H * (0.15 + 0.3 * r2) * kq; }   // blocchi grossi che scattano a gradini
      else if (modo === 'risucchio') { var ar = k * (2 + r1), cr = Math.cos(ar), sr = Math.sin(ar), rr2 = 1 - 0.95 * k; ox = (dx * cr - dy * sr) * rr2 - dx; oy = (dx * sr + dy * cr) * rr2 - dy; rot = ar; sx = sy = 1 - 0.85 * k; }   // tirate dentro, al centro, girando
      else if (modo === 'zoom') { sx = sy = 1 + 2.4 * k * (0.4 + r1); ox = dx * k * 0.7; oy = dy * k * 0.7; al = 1 - k; }   // vengono addosso e spariscono
      else if (modo === 'battuta') { var kb = Math.round(k * 3) / 3; ox = (Math.floor(r / 2) % 2 ? 1 : -1) * W / 8 * Math.round(kb * 3) * (1 + (r % 2)); }   // la balbuzie: righe che scattano a tempo
      else if (modo === 'dissolvi') { var soglia = r1 * 0.85; al = k > soglia ? Math.max(0, 1 - (k - soglia) * 5) : 1; sx = sy = 0.7 + 0.3 * al; }   // si spengono a quadretti
      else if (modo === 'strisce') { ox = (r % 2 ? 1 : -1) * W * (0.35 + r2 * 0.9) * k; al = 1 - 0.4 * k; }   // le strisce di codice di liminal.exe: arrivano di lato, una dopo l'altra
      else { ox = (r1 - 0.5) * tw * 1.4 * k; oy = (r2 - 0.5) * th * 1.4 * k; sx = sy = 1 - 0.55 * k; }   // mosaico: le tessere si stringono e tremano, si vede la griglia
      var co = Math.cos(rot), si = Math.sin(rot);
      ctx.globalAlpha = al; ctx.setTransform(co * sx, si * sx, -si * sy, co * sy, px + ox, py + oy);
      ctx.drawImage(src, c * tw, r * th, tw, th, -tw / 2 - 0.5, -th / 2 - 0.5, tw + 1, th + 1);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
  function specchio(ctx, src, e) {   // il caleidoscopio: la meta' destra diventa lo specchio della sinistra, poi anche il sotto del sopra
    ctx.drawImage(src, 0, 0);
    var wv = W / 2 * cl(e * 2), hv = H / 2 * cl(e * 2 - 1);
    if (wv > 1) { ctx.save(); ctx.beginPath(); ctx.rect(W - wv, 0, wv, H); ctx.clip(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(src, 0, 0); ctx.restore(); }
    if (hv > 1) { ctx.save(); ctx.beginPath(); ctx.rect(0, H - hv, W, hv); ctx.clip(); ctx.translate(0, H); ctx.scale(1, -1); ctx.drawImage(ctx.canvas, 0, 0); ctx.restore(); }
  }
  function scomponi(ctx, src, modo, e, seme) {
    if (modo === 'pixel') pixel(ctx, src, e); else if (modo === 'specchio') specchio(ctx, src, e); else tessere(ctx, src, modo, e, seme);
  }
  var picc = null, pc = null;
  function pixel(ctx, src, e) {   // si sgrana a quadrati grossi e si risolve
    var f = 1 + Math.floor(e * 48); if (f < 2) { ctx.drawImage(src, 0, 0); return; }
    if (!picc) { picc = document.createElement('canvas'); pc = picc.getContext('2d'); }
    var w = Math.max(2, Math.round(W / f)), h = Math.max(2, Math.round(H / f)); picc.width = w; picc.height = h;
    pc.imageSmoothingEnabled = true; pc.drawImage(src, 0, 0, w, h);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(picc, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
  }

  /* ---------------- la pagina di liminal.exe che si scende ---------------- */
  var ST = null, gast = 0, stc = null;
  function costruisci(piano) {
    if (ST) { ST.ferma(); ST = null; }
    pag.innerHTML = '';
    var sez = [];
    piano.forEach(function (s) {
      if (s.k !== 'S') return;
      if (asc(s.n)) { VisualAscii.prepara(s.n); return; }   // le visual in simboli non stanno nella pagina: si disegnano da sole
      var d = document.createElement('section'); d.dataset.n = s.n; d.style.cssText = 'display:block;height:' + HSEZ + 'px';
      pag.appendChild(d); s.top = sez.length * HSEZ; sez.push(d);
    });
    if (sez.length) { ST = LS.avvia({ L: L, sezioni: sez, guasto: function () { return gast; } }); stc = L.querySelector('canvas.storia'); }
  }

  /* ---------------- le tracce ---------------- */
  var tracce = [], ora = -1;
  var stato = $('stato'), bPlay = $('play'), bRec = $('rec');
  function lista() {
    var c = $('tracce'); c.innerHTML = '';
    tracce.forEach(function (tr, i) {
      var e = document.createElement('i'); e.textContent = tr.nome + (tr.an ? '' : ' …'); if (i === ora) e.className = 'ora';
      e.onclick = function () { scegli(i, true); }; c.appendChild(e);
    });
  }
  function preparaTraccia(tr, buf) {
    tr.buf = buf; tr.an = Ascolto.ascolta(buf);
    tr.testoGrezzo = ''; tr.testo = tr.testo || [];   // niente testo delle canzoni: la riga VOCE si riempie di quello che dici
    tr.piano = pianifica(tr.an, tr);
    if (window.Progetto) Progetto.riprendi(tr);   // se c'era un progetto salvato per questa traccia, rimette le modifiche
  }
  function allineaTesto(tr) {
    var R = window.Parole ? Parole.righe(tr.testoGrezzo) : [];
    tr.testo = R.length ? Parole.allinea(R, tr.an.strumenti ? tr.an.strumenti.frasi : null, tr.an.dur) : [];
  }
  var MOSTRA_TESTO = true;
  try { MOSTRA_TESTO = localStorage.getItem('montatore-testo') !== 'no'; } catch (e) { }
  function aggiungi(files) {
    avviaAudio();
    var buoni = Array.prototype.filter.call(files, function (fl) { return /^audio\//.test(fl.type) || /\.(mp3|mpeg|mpga|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(fl.name); });
    if (!buoni.length) { stato.textContent = 'non e\' un file audio'; return; }
    // una canzone nuova prende il posto di quella di prima: via la traccia, il montaggio, la pagina
    au.pause(); tracce.forEach(function (x) { if (x.url) URL.revokeObjectURL(x.url); }); tracce = []; ora = -1;
    if (ST) { ST.ferma(); ST = null; } pag.innerHTML = ''; segI = 0; segPrima = -1; trans = null; if (EF) EF.dimentica();
    bPlay.disabled = true; bRec.disabled = true; avvisa();
    var vu = $('vuoto'); if (vu) { vu.style.display = ''; vu.classList.add('ascolta'); }
    buoni.forEach(function (fl) {
      var tr = { nome: fl.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(fl), an: null, piano: null };
      tracce.push(tr);
      stato.textContent = 'ascolto ' + tr.nome + '…';
      fl.arrayBuffer().then(function (ab) {
        try { tr.id3 = Parole.leggiID3(ab.slice(0, Math.min(ab.byteLength, 4e6))); } catch (e) { tr.id3 = null; }   // il testo dentro il file
        return new Promise(function (ok, ko) { audioCtx.decodeAudioData(ab, ok, ko); });
      }).then(function (buf) {
        setTimeout(function () {
          if (tracce.indexOf(tr) < 0) return;   // nel frattempo e' arrivata un'altra canzone
          preparaTraccia(tr, buf); lista(); if (ora < 0) scegli(tracce.indexOf(tr), false); else info();
        }, 30);
      }).catch(function () { stato.textContent = tr.nome + ': non riesco a leggerla'; if (tracce.indexOf(tr) >= 0) tracce.splice(tracce.indexOf(tr), 1); lista(); var vu2 = $('vuoto'); if (vu2) vu2.classList.remove('ascolta'); });
    });
    lista();
  }
  function info() {
    var tr = tracce[ora]; if (!tr || !tr.an) return;
    var c = {}; tr.an.sezioni.forEach(function (s) { c[s.tipo] = (c[s.tipo] || 0) + 1; });
    var K = tr.an.carattere || {}; stato.textContent = (tr.piano.stile ? tr.piano.stile.nome.toUpperCase() + (STILE_SCELTO === 'auto' ? ' (sentito)' : ' (scelto)') + ' · ' : '') + Math.round(tr.an.bpm) + ' bpm · ' + (c.drop || 0) + ' drop · ' + (c.build || 0) + ' build · ' + (c['break'] || 0) + ' break · ' + tr.piano.filter(function (s) { return s.k === 'S'; }).length + ' disegni';
  }
  var segI = 0, segPrima = -1, cambio = -9, lampo = -9;
  function scegli(i, suona) {
    var tr = tracce[i]; if (!tr || !tr.an) return;
    ora = i; if (tr.url) au.src = tr.url; au.currentTime = 0; segI = 0; segPrima = -1;
    costruisci(tr.piano); lista(); info(); avvisa();
    bPlay.disabled = false; bRec.disabled = false; $('vuoto').style.display = 'none'; $('vuoto').classList.remove('ascolta');
    if (suona) { avviaAudio(); suonaTraccia(); }
  }
  // per chi registra fuori dal browser: una traccia gia' decodificata
  M.carica = function (nome, buf) { var tr = { nome: nome, url: null, an: null, piano: null }; preparaTraccia(tr, buf); tracce.push(tr); scegli(tracce.length - 1, false); return tr; };
  au.addEventListener('play', function () { bPlay.textContent = 'pausa'; });
  au.addEventListener('pause', function () { bPlay.textContent = 'play'; });
  au.addEventListener('ended', function () {
    if (REC) { REC.stop(); return; }
    if (ora + 1 < tracce.length && tracce[ora + 1].an) scegli(ora + 1, true);
    else if (M.allaFine) M.allaFine();   // la coda delle canzoni (interfaccia.js): parte la prossima
  });
  // il browser puo' dire di no (pagina mai toccata, comando dal telefono): telefono.js chiede un clic
  function suonaTraccia() { var p = au.play(); if (p && p.catch) p.catch(function () { }); }
  bPlay.onclick = function () { avviaAudio(); if (au.paused) suonaTraccia(); else au.pause(); };
  $('file').addEventListener('change', function (e) { aggiungi(e.target.files); e.target.value = ''; });
  addEventListener('dragover', function (e) { e.preventDefault(); });
  addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files) aggiungi(e.dataTransfer.files); });
  // lo schermo intero: col browser se si puo' (anche Safari), se no il monitor copre la pagina e basta (iPhone)
  $('pieno').onclick = function () {
    var d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    if (d.body.classList.contains('pieno')) { d.body.classList.remove('pieno'); return; }
    var rf = el.requestFullscreen || el.webkitRequestFullscreen, pr = null;
    if (navigator.userActivation && !navigator.userActivation.isActive) rf = null;   // premuto dal telefono: il browser non lo permette, il monitor copre la pagina
    try { pr = rf ? rf.call(el) : null; } catch (e) { pr = null; }
    d.body.classList.add('pieno');
    if (pr && pr.catch) pr.catch(function () { });
  };
  function cambioPieno() { var f = !!(document.fullscreenElement || document.webkitFullscreenElement); if (f) document.body.classList.add('pieno'); else document.body.classList.remove('pieno'); }
  document.addEventListener('fullscreenchange', cambioPieno); document.addEventListener('webkitfullscreenchange', cambioPieno);
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('pieno') && !document.fullscreenElement) document.body.classList.remove('pieno'); });
  addEventListener('keydown', function (e) { if (e.code === 'Space' && !bPlay.disabled) { e.preventDefault(); bPlay.onclick(); } });

  (function () {   // lo stile: automatico (lo sceglie l'ascolto) o forzato a mano
    var sel = $('stile'); if (!sel) return;
    sel.innerHTML = '<option value="auto">stile: automatico</option>' + Object.keys(STILI).map(function (k) { return '<option value="' + k + '">stile: ' + k + '</option>'; }).join('');
    sel.value = STILE_SCELTO;
    sel.onchange = function () {
      STILE_SCELTO = sel.value; try { localStorage.setItem('montatore-stile', STILE_SCELTO); } catch (e) { }
      tracce.forEach(function (tr) { if (tr.an) tr.piano = ripianifica(tr); });
      if (tracce[ora]) { costruisci(tracce[ora].piano); segI = 0; segPrima = -1; info(); }
    };
  })();
  (function () {   // i disegni: quali entrano nel montaggio
    var box = $('lista'); if (!box) return;
    box.innerHTML = '';
    var voci = [{ h: 'GLI EFFETTI DEI VISUAL' }].concat(NOMI_FX.map(function (m) { return { n: 'fx:' + m, nome: { feedback: 'feedback (le scie, il tunnel)', datamosh: 'datamosh (i pixel che colano)', slitscan: 'slitscan (il tempo che si piega)', profondita: 'profondita\' (la camera che entra)' }[m] }; }))
      .concat([{ h: 'I DISEGNI' }, { n: 'radio', nome: RADIO.nome }]).concat(DISEGNI);
    voci.forEach(function (d) {
      if (d.h) { var h4 = document.createElement('h4'); h4.textContent = d.h; box.appendChild(h4); return; }
      var l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.checked = acceso(d.n);
      c.onchange = function () {
        SCELTI[d.n] = c.checked; try { localStorage.setItem('montatore-disegni', JSON.stringify(SCELTI)); } catch (e) { }
        tracce.forEach(function (tr) { if (tr.an) tr.piano = ripianifica(tr); });
        if (tracce[ora]) { costruisci(tracce[ora].piano); segI = 0; segPrima = -1; info(); }
      };
      l.appendChild(c); l.appendChild(document.createTextNode(' ' + d.nome)); box.appendChild(l);
    });
    if ($('disegni')) $('disegni').onclick = function () { box.classList.toggle('on'); };
  })();

  /* ---------------- ● rec ---------------- */
  var REC = null, pezzi = [];
  bRec.onclick = function () {
    if (REC) { REC.stop(); return; }
    var tr = M.traccia(); if (!tr || !window.MediaRecorder) { stato.textContent = tr ? 'questo browser non sa registrare' : 'carica una traccia o avvia il live'; return; }
    avviaAudio();
    var vs = out.captureStream(30), st = new MediaStream(vs.getVideoTracks().concat(mediaDest.stream.getAudioTracks()));
    var tipi = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'], tipo = tipi.filter(function (x) { return MediaRecorder.isTypeSupported(x); })[0];
    pezzi = [];
    REC = new MediaRecorder(st, tipo ? { mimeType: tipo, videoBitsPerSecond: 12e6 } : undefined);
    REC.ondataavailable = function (e) { if (e.data && e.data.size) pezzi.push(e.data); };
    REC.onstop = function () {
      var bl = new Blob(pezzi, { type: REC.mimeType || 'video/webm' }), a = document.createElement('a');
      a.href = URL.createObjectURL(bl); a.download = tr.nome + (/mp4/.test(bl.type) ? '.mp4' : '.webm'); document.body.appendChild(a); a.click(); a.remove();
      REC = null; bRec.classList.remove('on'); bRec.textContent = '● rec'; au.pause();
    };
    if (!LIVE) { au.currentTime = 0; segI = 0; segPrima = -1; costruisci(tr.piano); }
    REC.start(1000); if (!LIVE) au.play();
    bRec.classList.add('on'); bRec.textContent = '■ stop';
  };

  /* ---------------- 3 · il montaggio ---------------- */
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var fr, fx, tin, tx, mezzo, mz, tl, tlx, vec, vx, righe, EF;
  var trans = null, evI = 0, fxI = 0;
  var scr = null, scx = null;
  function creaTele() {   // le tele di lavoro, alla grandezza del formato
    scr = tela(W, H); scx = scr.getContext('2d');               // quello che va sullo schermo grande della sala
    fr = tela(W, H); fx = fr.getContext('2d');                 // il fotogramma pulito (zoom e scossa)
    tin = tela(W, H); tx = tin.getContext('2d');               // per separare i colori
    mezzo = tela(W / 2, H / 2); mz = mezzo.getContext('2d');
    tl = tela(W, H); tlx = tl.getContext('2d'); vec = tela(W, H); vx = vec.getContext('2d');   // le tessere; il fotogramma di prima (per i cambi)
    righe = tela(W, H);
    var x = righe.getContext('2d'); x.fillStyle = 'rgba(0,0,0,0.22)'; for (var y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
    var g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.85)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    EF = window.Effetti ? Effetti.crea(W, H) : null;
    picc = null;
  }
  creaTele();
  M.formato = function (nome) {
    if (!FORMATI[nome]) return;
    FORMATO = nome; W = FORMATI[nome][0]; H = FORMATI[nome][1]; HSEZ = H * 3;
    try { localStorage.setItem('montatore-formato', nome); } catch (e) { }
    misuraFormato(); creaTele();
    var tr = tracce[ora]; if (tr && tr.piano) { costruisci(tr.piano); segI = 0; segPrima = -1; trans = null; }
  };
  M.formatoOra = function () { return FORMATO; };
  var grane = [];
  for (var gk = 0; gk < 4; gk++) {
    var gc = tela(320, 180), gx = gc.getContext('2d'), id = gx.createImageData(320, 180);
    for (var p = 0; p < id.data.length; p += 4) { var v = caso(p * 0.37 + gk * 911) * 255; id.data[p] = id.data[p + 1] = id.data[p + 2] = v; id.data[p + 3] = 255; }
    gx.putImageData(id, 0, 0); grane.push(gc);
  }
  var FONT = 'Consolas,"Lucida Console","DejaVu Sans Mono",monospace';
  function tc(t) { var s = Math.floor(t), f = Math.floor((t - s) * 30); function p2(n) { return ('0' + n).slice(-2); } return p2(Math.floor(s / 60)) + ':' + p2(s % 60) + ':' + p2(f); }
  var NOMI = { intro: 'INTRO', strofa: 'STROFA', 'break': 'BREAK', build: 'BUILD', drop: 'DROP', rit: 'RIT.', fine: 'FINE' };
  function barra(t, nome, tipo, Fx) {
    o.save(); o.scale(W / 1280, W / 1280); var W0 = W; W = 1280;
    try { barra0(t, nome, tipo, Fx); } finally { W = W0; o.restore(); }
  }
  function barra0(t, nome, tipo, Fx) {
    o.font = '400 13px ' + FONT; o.textBaseline = 'alphabetic';
    o.fillStyle = 'rgba(8,8,9,0.7)'; o.fillRect(0, 0, W, 36); o.fillStyle = 'rgba(196,33,28,.45)'; o.fillRect(0, 36, W, 1);
    var a = 'EDWARD_INDUSTRIES://'; o.fillStyle = '#9a948a'; o.fillText(a, 26, 23);
    o.fillStyle = '#c4211c'; o.fillText(nome.toUpperCase().replace(/\s+/g, '_').slice(0, 40), 26 + o.measureText(a).width, 23);
    var d = '[' + (NOMI[tipo] || '') + ']  LIMINAL.EXE  ·  RADIO KAOSS LIVE  ·  ' + tc(t); o.fillStyle = '#9a948a'; o.fillText(d, W - 50 - o.measureText(d).width, 23);
    // il misuratore: i quattro strumenti, quattro barrette rosse
    var mv = [Fx.batteria || 0, Fx.basso || 0, Fx.voce || 0, Fx.synth || 0];   // batteria, basso, voce, synth
    for (var i = 0; i < 4; i++) { o.fillStyle = 'rgba(196,33,28,' + (0.25 + 0.75 * mv[i]).toFixed(2) + ')'; o.fillRect(W - 44 - (3 - i) * 0 + i * 5, 26 - 16 * mv[i], 3, 16 * mv[i] + 1); }
    if (REC || Math.floor(t * 1.5) % 2 === 0) { o.fillStyle = '#c4211c'; o.beginPath(); o.arc(W - 14, 19, 4, 0, 7); o.fill(); }
  }
  // la bocca di Radio KaOsS, o al suo posto la faccia 3D scelta sotto lo schermo (audio/faccia-diretta.js)
  function voltoOra(W2, H2, Fx2, suona2) {
    var FD = window.FacciaDiretta;
    if (FD) { try { var c = FD.fotogramma(W2, H2, { Fx: Fx2, suona: suona2 }); if (c) return c; } catch (e) { console.warn('faccia', e); window.FacciaDiretta = null; } }
    return $('rk-volto');
  }
  function resetVolto() { V.trasm.nome = null; V.cam.Z = 1; V.EYE.split = 0; V.EYE.target = 1; V.EYE.tx = V.EYE.ty = V.EYE.px = V.EYE.py = 0; V.salta('canta'); }
  function cueVolto(c) {
    if (c.c === 'fig') { V.passa(V.trasm.nome, c.f, c.eff || 'esplode'); V.fase.dura = 0.6; }
    else if (c.c === 'bocca') { V.passa(V.trasm.nome, null, 'risucchio'); V.fase.dura = 0.8; }
    else if (c.c === 'apre') { if (V.fase.nome === 'canta' || V.fase.nome === 'figura') { V.trasm.nome = null; V.salta('apre'); } }
  }
  function val(arr, fi) { return arr[fi] || 0; }

  function giro() {
    requestAnimationFrame(giro);
    if (LIVE) ascoltaLive();
    var tr = LIVE ? LIVE.tr : tracce[ora];
    if (!tr || !tr.piano) { o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.drawImage(righe, 0, 0); finale(null, null, null, false); return; }
    var A = tr.an, P = tr.piano, t = adesso(), fi = Math.max(0, Math.min(A.F - 1, Math.floor(t * A.fps))), zitto = fermo();
    var Fx = {
      cassa: zitto ? 0 : val(A.cassa, fi), rullante: zitto ? 0 : val(A.rullante, fi), alti: zitto ? 0 : val(A.alti, fi), nota: zitto ? 0 : val(A.nota, fi),
      altezza: val(A.altezza, fi), bassi: val(A.bassi, fi), energia: val(A.energia, fi), sporco: val(A.sporco, fi), tens: val(A.tensione, fi)
    };
    // gli strumenti separati (batteria, basso, voce, synth): la voce apre le bocche, il basso muove, la batteria colpisce
    var SR = A.strumenti;
    if (SR) { Fx.batteria = zitto ? 0 : val(SR.colpi, fi); Fx.basso = val(SR.basso, fi); Fx.voce = val(SR.voce, fi); Fx.synth = val(SR.synth, fi); }
    else { Fx.batteria = Fx.cassa; Fx.basso = Fx.bassi; Fx.voce = Fx.nota; Fx.synth = Fx.alti; }
    window.STORIA_AUDIO = { voce: Math.max(Fx.voce, Fx.nota * 0.6), colpo: Math.max(Fx.cassa, Fx.rullante, Fx.batteria), bassi: Math.max(Fx.bassi * 0.6, Fx.basso), lampo: Fx.rullante > 0.8 ? 1 : 0 };
    var STL = P.stile || STILI.pesante;
    var rotto = cl((Fx.sporco - 0.3) / 0.55) * STL.guasto;   // quanto si scompone (lo stile decide quanto pesa la distorsione)
    // i segmenti del piano
    if (segI >= P.length || P[segI].t0 > t) segI = 0;
    while (segI + 1 < P.length && P[segI + 1].t0 <= t) segI++;
    var s = P[segI], prev = P[segI - 1];
    if (segI !== segPrima) {
      if (segPrima >= 0 && P[segPrima].k !== s.k) cambio = t;
      if (s.tipo === 'drop' && (!prev || prev.tipo !== 'drop')) lampo = t;
      if (s.k === 'V' && !s.continua) resetVolto();
      if (s.k === 'V') s.fatte = 0;
      if (segPrima >= 0 && s.tessere && !s.mosh && segI === segPrima + 1) { vx.drawImage(fr, 0, 0); trans = { t0: t, d: STL.leggero ? Math.min(0.22, A.beat * 0.5) : Math.max(0.25, Math.min(A.beat * (s.tipo === 'strofa' || s.tipo === 'break' ? 2 : 1), (s.t1 - s.t0) * 0.45)), m: s.modoT, seme: segI * 7.7 }; }
      else trans = null;
      segPrima = segI;
    }
    gast = 0.08 + 0.5 * Fx.cassa + 0.6 * rotto + 0.4 * Fx.tens + (s.tipo === 'break' ? -0.05 : 0);
    vbox.style.display = s.k === 'V' ? 'block' : 'none';
    var sA = s.k === 'S' && asc(s.n);
    L.classList.toggle('lm-fuori', s.k !== 'S' || sA);
    if (s.k === 'V') { while (s.fatte < s.cue.length && s.cue[s.fatte].t <= t) cueVolto(s.cue[s.fatte++]); var fn = V.fase.nome; if (fn === 'canta' || fn === 'figura' || fn === 'occhio') V.fase.dura = 999; }
    if (s.k === 'S' && ST && !sA) {
      // la pagina: la scena avanza; se prima c'era un altro disegno si scende di uno schermo (piu' svelti nel build e nel drop)
      var svelto = s.tipo === 'build' || s.tipo === 'drop', disc = prev && prev.k === 'S' && !s.tessere ? Math.min(svelto ? A.beat * 0.5 : Math.max(0.35, A.beat), (s.t1 - s.t0) * 0.3) : 0, giroY = HSEZ - H, Y;
      // la scena fa SEMPRE tutta la sua animazione dentro l'inquadratura: se il pezzo e' corto va piu' svelta
      var fineS = s.atteso ? s.t0 + s.atteso : Math.min(s.t1, A.dur), durS = Math.max(0.1, fineS - s.t0 - disc);
      if (t < s.t0 + disc) { var q = (t - s.t0) / disc; q = q * q * (3 - 2 * q); Y = s.top - H * (1 - q); }
      else {
        var xS = (t - s.t0 - disc) / durS, pS = s.atteso ? (xS % 2 <= 1 ? xS % 2 : 2 - xS % 2) : cl(xS);   // dal vivo non si sa quanto dura: arrivata in fondo, torna indietro
        Y = s.top + (0.04 + 0.92 * pS) * giroY;
      }
      Y += Fx.cassa * 5;
      pag.style.transform = 'translateY(' + (-Y).toFixed(2) + 'px)';
    }

    /* il fotogramma pulito: lo zoom (la cassa pompa, il basso allarga, il build stringe), la scossa */
    var z = 1 + (0.035 * Fx.cassa + 0.025 * Fx.bassi) * STL.pompa + (s.tipo === 'build' ? 0.18 * Fx.tens : 0) + (t - lampo < 0.5 ? 0.25 * (1 - (t - lampo) / 0.5) : 0);
    var sx = (caso(fi * 1.3) - 0.5) * 14 * Fx.cassa + (caso(fi * 2.1) - 0.5) * 30 * rotto * Fx.rullante, sy = (caso(fi * 3.7) - 0.5) * 10 * Fx.cassa;
    fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over'; if (FILTRO) fx.filter = 'none';
    fx.fillStyle = '#000'; fx.fillRect(0, 0, W, H);
    var src = sA ? VisualAscii.tela(s.n, t - s.t0, W, H, caso(s.t0 * 3.1 + 0.7)) : s.k === 'S' ? stc : s.k === 'V' ? voltoOra(W, H, Fx, !zitto) : null;
    if (src && src.width) {
      var dw = W * z, dh = H * z, dx = (W - dw) / 2 + sx, dy = (H - dh) / 2 + sy;
      fx.drawImage(src, dx, dy, dw, dh);
      if (s.k === 'V' && !window.FacciaDiretta) { fx.globalCompositeOperation = 'screen'; fx.globalAlpha = 0.45; fx.drawImage(src, dx, dy, dw, dh); fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over'; }   // la radio un poco piu' accesa
      if (s.k === 'S' && FILTRO) {   // il bagliore del fosforo, come nel sito
        mz.clearRect(0, 0, W / 2, H / 2); mz.drawImage(src, 0, 0, W / 2, H / 2);
        fx.globalCompositeOperation = 'screen'; fx.globalAlpha = sA ? 0.18 + 0.12 * Fx.bassi : 0.5 + 0.3 * Fx.bassi; fx.filter = sA ? 'blur(2px) brightness(1.4)' : 'blur(3px) brightness(1.8) saturate(1.4)';   // i simboli: bagliore leggero, se no si impastano
        fx.drawImage(mezzo, dx, dy, dw, dh); fx.filter = 'none'; fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
      }
    }
    if (s.k === 'N') {   // il nero prima del drop: restano due righe di codice rosso
      fx.fillStyle = '#000'; fx.fillRect(0, 0, W, H);
      fx.fillStyle = '#c4211c'; fx.font = '14px ' + FONT; for (var r = 0; r < 3; r++) fx.fillText('0x' + (Math.floor(caso(fi + r) * 1e8)).toString(16) + ' > ' + '█'.repeat(1 + Math.floor(caso(fi * 3 + r) * 30)), 40 + caso(r * 9) * W * 0.5, H * (0.3 + r * 0.18));
    }

    /* la scomposizione e la ricomposizione */
    var base = fr, EV = P.ev || [];
    if (evI >= EV.length || (EV[evI] && EV[evI].t > t)) evI = 0;
    while (evI + 1 < EV.length && EV[evI + 1].t <= t) evI++;
    var ev = EV[evI] && t >= EV[evI].t && t < EV[evI].t + EV[evI].d ? EV[evI] : null;
    if (trans && t - trans.t0 < trans.d) {
      // il cambio: il disegno di prima si smonta, il nuovo arriva a pezzi e si rimonta
      var qt = (t - trans.t0) / trans.d;
      tlx.fillStyle = '#000'; tlx.fillRect(0, 0, W, H);
      if (trans.m === 'pixel' || trans.m === 'specchio') {   // questi non volano: il vecchio si sgrana (o si specchia) e sfuma, il nuovo arriva sgranato e si risolve
        tlx.globalAlpha = 1 - liscio(qt); scomponi(tlx, vec, trans.m, liscio(cl(qt * 1.5)), trans.seme);
        tlx.globalAlpha = liscio(qt); scomponi(tlx, fr, trans.m, 1 - liscio(qt), trans.seme); tlx.globalAlpha = 1;
      } else {
        tessere(tlx, vec, trans.m, liscio(cl(qt * 1.6)), trans.seme);
        tessere(tlx, fr, trans.m, 1 - liscio(cl(qt * 1.4 - 0.25)), trans.seme + 3.1);
      }
      base = tl;
    } else {
      var eE = 0, mE = null, seE = 0;
      if (ev) {
        var qe = (t - ev.t) / ev.d;
        eE = ev.implodi ? ev.a * Math.pow(1 - qe, 2) : ev.risolve ? ev.a * Math.pow(1 - qe, 1.5) : ev.a * Math.pow(Math.sin(Math.PI * qe), 0.8);   // andata e ritorno
        mE = ev.m; seE = evI * 5.3;
      }
      if (s.tipo === 'build' && Fx.tens > 0.05) {   // il build: le tessere si allontanano piano, sempre di piu', e tremano sul battere
        var eb = Fx.tens * 0.5 * (0.85 + 0.15 * Fx.cassa);
        if (eb > eE) { eE = eb; mE = 'esplodi'; seE = 17.7; }
      }
      if (eE > 0.01) {
        tlx.fillStyle = '#000'; tlx.fillRect(0, 0, W, H);
        scomponi(tlx, fr, mE, eE, seE);
        base = tl;
      }
    }

    /* 3 · gli effetti */
    o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; if (FILTRO) o.filter = 'none';
    var seme = Math.floor(t * (8 + 16 * rotto));
    if (rotto > 0.03) {
      // la scomposizione: fette che scorrono, blocchi che saltano
      o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
      var nf = 6 + Math.floor(rotto * 22), hf = H / nf;
      for (var i = 0; i < nf; i++) {
        var c1 = caso(i * 3.1 + seme * 0.7), sh = c1 < 0.25 + rotto * 0.6 ? (caso(i * 7.3 + seme) - 0.5) * W * 0.35 * rotto * (0.5 + Fx.cassa) : 0;
        o.drawImage(base, 0, i * hf, W, hf + 1, sh, i * hf, W, hf + 1);
      }
      var nb = Math.floor(rotto * 16 * (0.4 + Fx.rullante + Fx.cassa));
      for (i = 0; i < nb; i++) {
        var bw = W * (0.04 + caso(i * 5.5 + seme) * 0.22), bh = H * (0.02 + caso(i * 2.3 + seme) * 0.12), bx = caso(i * 1.7 + seme * 1.3) * (W - bw), by = caso(i * 9.1 + seme * 0.9) * (H - bh);
        o.drawImage(base, bx, by, bw, bh, bx + (caso(i * 4.4 + seme) - 0.5) * W * 0.3 * rotto, by + (caso(i * 6.6 + seme) - 0.5) * H * 0.15 * rotto, bw, bh);
      }
      // i colori che si separano: il rosso da una parte, il ciano dall'altra
      if (rotto > 0.25) {
        var sep = 4 + 22 * rotto * (0.5 + Fx.cassa);
        tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, W, H); tx.drawImage(out, 0, 0);
        tx.globalCompositeOperation = 'multiply'; tx.fillStyle = '#ff2a20'; tx.fillRect(0, 0, W, H);
        o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.55 * rotto; o.drawImage(tin, sep, 0);
        tx.globalCompositeOperation = 'source-over'; tx.drawImage(out, 0, 0); tx.globalCompositeOperation = 'multiply'; tx.fillStyle = '#20e6ff'; tx.fillRect(0, 0, W, H);
        o.globalAlpha = 0.35 * rotto; o.drawImage(tin, -sep, 0);
        o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
      }
    } else o.drawImage(base, 0, 0);
    // il rullante: una banda strappata
    if (Fx.rullante > 0.4) { var yb = caso(seme * 3.3 + 1) * H, hb = 20 + 90 * Fx.rullante; o.drawImage(base, 0, yb, W, hb, (caso(seme * 5.1) - 0.5) * 120 * Fx.rullante, yb, W, hb); }
    // le note: una banda di luce all'altezza della nota (gravi in basso, acute in alto)
    if (Fx.nota > 0.15) {
      var yn = (0.9 - 0.8 * Fx.altezza) * H, hn = H * (0.03 + 0.05 * Fx.nota);
      o.globalCompositeOperation = 'lighter'; o.globalAlpha = Math.min(1, 0.5 * Fx.nota * STL.note); o.drawImage(base, 0, yn - hn / 2, W, hn, 0, yn - hn / 2, W, hn);
      o.globalAlpha = 0.18 * Fx.nota; o.fillStyle = '#c4211c'; o.fillRect(0, yn - 1, W, 2);
      o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
    }
    // il passaggio fra la discesa e la radio: il segnale si strappa
    var dc = t - cambio;
    if (dc >= 0 && dc < 0.3) { var e = 1 - dc / 0.3; for (var b2 = 0; b2 < 7; b2++) { var y0 = caso(b2 * 3 + fi) * H, h2 = 14 + caso(b2 * 7 + fi) * 80; o.drawImage(out, 0, y0, W, h2, (caso(b2 * 5 + fi) - 0.5) * 180 * e, y0, W, h2); } o.fillStyle = 'rgba(196,33,28,' + (0.3 * e).toFixed(2) + ')'; o.fillRect(0, 0, W, H); }
    // il drop: il lampo bianco
    var dl = t - lampo;
    if (dl >= 0 && dl < 0.45) { o.fillStyle = 'rgba(255,250,245,' + (0.85 * STL.lampo * Math.pow(1 - dl / 0.45, 2)).toFixed(3) + ')'; o.fillRect(0, 0, W, H); }
    // il build: il buio stringe dai bordi, il rosso sale, e alla fine lampeggia a sedicesimi
    if (s.tipo === 'build' && Fx.tens > 0.02) {
      var g = o.createRadialGradient(W / 2, H / 2, H * (0.7 - 0.45 * Fx.tens), W / 2, H / 2, H * 0.95);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (0.9 * Fx.tens).toFixed(2) + ')'); o.fillStyle = g; o.fillRect(0, 0, W, H);
      o.fillStyle = 'rgba(196,33,28,' + (0.18 * Fx.tens).toFixed(2) + ')'; o.fillRect(0, 0, W, H);
      if (Fx.tens > 0.7 && Math.floor(t / (A.beat / 4)) % 2) { o.fillStyle = 'rgba(255,255,255,' + (0.12 * Fx.tens).toFixed(2) + ')'; o.fillRect(0, 0, W, H); }
    }
    // il break: tutto si spegne un poco
    if (s.tipo === 'break') { o.fillStyle = 'rgba(0,0,0,0.25)'; o.fillRect(0, 0, W, H); }
    // gli effetti dei visual dal vivo: la profondita', lo slitscan, il datamosh, il feedback
    if (EF) {
      EF.pulito(out);
      var FW = forzeEffetti(P, s, t), fase = ((t - A.t0) / A.beat % 4 + 4) % 4, semeFx = Math.floor((t - A.t0) / (A.beat * 8)) + segI * 0.37;
      var STf = STL.fx || {};
      // i colpi in negativo: il rullante nel drop e nel ritornello
      if (!AUTO_SPENTO && (s.tipo === 'drop' || s.tipo === 'rit') && acceso('fx:negativo') && Fx.rullante > 0.72 && !(s.fx && s.fx !== 'auto')) FW.negativo = Math.max(FW.negativo || 0, (Fx.rullante - 0.6) * 1.6 * (STf.negativo != null ? STf.negativo : 1) * intensita('negativo'));
      // lo spazio: l'inquadratura gira, si specchia, si moltiplica
      if (FW.rotazione) EF.rotazione(o, out, FW.rotazione, Fx, t, semeFx, fase);
      if (FW.caleido) EF.caleido(o, out, FW.caleido, Fx, t, semeFx);
      if (FW.specchio) EF.specchio(o, out, FW.specchio, Fx, t, semeFx);
      if (FW.onda) EF.onda(o, out, FW.onda, Fx, t, semeFx);
      if (FW.tunnel) EF.tunnel(o, out, FW.tunnel, Fx, t, semeFx);
      if (FW.nove) EF.nove(o, out, FW.nove, Fx, t, semeFx);
      else if (FW.quattro) EF.quattro(o, out, FW.quattro, Fx, t, semeFx);
      if (FW.profondita) EF.profondita(o, out, FW.profondita, Fx, t);
      if (FW.slitscan) EF.slitscan(o, FW.slitscan * (0.7 + 0.3 * Fx.voce), Fx, t, Math.floor((t - A.t0) / (A.beat * 4)));
      if (FW.datamosh) EF.datamosh(o, FW.datamosh, Fx, t, Math.floor(t * 12));
      if (FW.feedback) EF.feedback(o, FW.feedback * (0.8 + 0.4 * Fx.synth), Fx, t);
      if (FW.negativo) EF.negativo(o, FW.negativo);
      if (FW.strobo) EF.strobo(o, FW.strobo, fase);
      EF.ricorda(out);
    }
    o.drawImage(righe, 0, 0);
    // gli alti: la grana e le righe che sfarfallano
    o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.025 + 0.07 * Fx.alti; o.drawImage(grane[fi % 4], 0, 0, W, H); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
    if (Fx.alti > 0.5) { for (var hl = 0; hl < 3; hl++) { o.fillStyle = 'rgba(255,255,255,' + (0.08 * Fx.alti).toFixed(2) + ')'; o.fillRect(0, caso(fi * 1.7 + hl) * H, W, 1); } }
    if (MODO === 'video') barra(t, tr.nome, s.tipo, Fx);
    var buio = LIVE ? 0 : Math.max(t < 0.8 ? 1 - t / 0.8 : 0, t > A.dur - 2 ? (t - (A.dur - 2)) / 2 : 0);
    if (buio > 0) { o.fillStyle = 'rgba(0,0,0,' + Math.min(1, buio) + ')'; o.fillRect(0, 0, W, H); }
    finale(A, Fx, s, !zitto);
    if (M.sopra) M.sopra(o, t, Fx, s);   // chi registra puo' aggiungere il suo
  }

  /* ================================================================
     I TRE MODI
       video    il montaggio a tutto schermo (le visual e basta)
       musica   la sala con l'orchestra: le visual vanno sullo schermo grande, l'orchestra suona, la regia taglia
       voce     la sala, l'orchestra ferma: sullo schermo la bocca di Radio KaOsS che parla con te;
                quando parli la camera entra fino alla bocca
     Sopra tutto: gli spot (un video in onda, sullo schermo o a tutto schermo) e i sottotitoli.
     ================================================================ */
  var MODO = 'video';
  try { MODO = localStorage.getItem('montatore-modo') || 'video'; } catch (e) { }
  if (['video', 'musica', 'voce'].indexOf(MODO) < 0 || MODO === 'voce') MODO = MODO === 'voce' ? 'musica' : 'video';   // la voce si riaccende a mano (serve il microfono)
  var SALA = null, salaSeg = -1, salaLampo = -9;
  var tSpot = null;   // la sala com'era, per rimettere pulito lo spot sullo schermo quando la sala e' a codice
  // la sala 3D (se scaricata e scelta nella scheda LA SALA 3D) o quella disegnata
  function sala() {
    if (!SALA) {
      if (window.Sala3D && Sala3D.attiva()) SALA = Sala3D.crea();
      else if (window.Sala) SALA = Sala.crea();
      if (SALA && ripCtx) SALA.inquadra(RIPRESA[ripCtx] || 'auto');
    }
    return SALA;
  }
  M.cambiaSala = function () { var k = SALA ? (SALA.automatica() ? 'auto' : SALA.inquadraturaOra()) : 'auto'; if (SALA && SALA.libera) SALA.libera(); SALA = null; if (sala()) SALA.inquadra(k); };
  function contieni(c, src, sw, sh) {   // un video dentro una tela, senza deformarlo
    var r = Math.min(c.canvas.width / sw, c.canvas.height / sh), w = sw * r, hh = sh * r;
    c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.drawImage(src, (c.canvas.width - w) / 2, (c.canvas.height - hh) / 2, w, hh);
  }
  function finale(A, Fx, s, suona) {
    var sp = SPOT && SPOT.el && SPOT.el.readyState >= 2 ? SPOT.el : null;
    var gq = gifOra();   // la gif di Radio KaOsS chiamata a voce: copre tutto il resto
    o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; if (FILTRO) o.filter = 'none';
    if (gq && MODO === 'video') {
      o.globalAlpha = gq.a; contieni(o, gq.c, gq.c.width, gq.c.height); o.globalAlpha = 1;
    } else if (sp && (SPOT.dove === 'pieno' || MODO === 'video' || soloSchermo())) {
      contieni(o, sp, sp.videoWidth || 16, sp.videoHeight || 9);
      if (window.EffettoCodice && EffettoCodice.su('video')) o.drawImage(EffettoCodice.applica(o.canvas, o.canvas.width, o.canvas.height, 'video'), 0, 0);   // l'effetto codice anche sul video / spot
    } else if (MODO !== 'video' && !soloSchermo() && sala()) {
      scx.setTransform(1, 0, 0, 1, 0, 0); scx.globalAlpha = 1;
      if (sp) { contieni(scx, sp, sp.videoWidth || 16, sp.videoHeight || 9); if (window.EffettoCodice && EffettoCodice.su('video') && !EffettoCodice.su('orchestra')) scx.drawImage(EffettoCodice.applica(scr, scr.width, scr.height, 'video'), 0, 0); }   // lo spot sullo schermo della sala, a codice (se la sala e' a codice lo fa lei con tutto)
      else { scx.globalCompositeOperation = 'copy'; scx.drawImage(out, 0, 0); scx.globalCompositeOperation = 'source-over'; }
      if (gq) {   // la gif sullo schermo della sala: entra con uno strappo, poi si vede pulita
        var gw = gq.c.width, gh = gq.c.height, rr = Math.min(W / gw, H / gh), dw = gw * rr, dh = gh * rr;
        scx.globalAlpha = gq.a; scx.fillStyle = '#000'; scx.fillRect(0, 0, W, H);
        scx.drawImage(gq.c, (W - dw) / 2, (H - dh) / 2, dw, dh);
        if (gq.strappo > 0) { for (var b = 0; b < 6; b++) { var yb = Math.random() * H, hb = H * (0.03 + Math.random() * 0.08); scx.drawImage(scr, 0, yb, W, hb, (Math.random() - 0.5) * W * 0.3 * gq.strappo, yb, W, hb); } }
        scx.globalAlpha = 1;
      }
      var t = adesso(), taglio = segI !== salaSeg; salaSeg = segI;
      var Fz = Fx || {}, A2 = A || { beat: 0.5, t0: 0 };
      var inizioDrop = lampo !== salaLampo && Math.abs(t - lampo) < 0.1; salaLampo = lampo;
      guardaRipresa();
      SALA.disegna(o, scr, { buco: BUCO, t: performance.now() / 1000, beat: A2.beat, fase: (t - (A2.t0 || 0)) / A2.beat, Fx: Fz, tipo: s ? s.tipo : 'break', modo: MODO, ripresa: ripCtx === 'video' ? 'video' : null, suona: !!suona, parla: Math.max(Fz.voce || 0, Fz.nota || 0) * (suona ? 1 : 0), taglio: taglio, dropInizia: inizioDrop });
      window.SALA_IN_VISTA = performance.now();
      if (window.EffettoCodice && EffettoCodice.su('orchestra')) {
        // la sala a codice; lo spot sullo schermo resta pulito se «video e spot» non e' a codice (si rimette com'era dentro lo schermo)
        var spotPulito = sp && !EffettoCodice.su('video');
        if (spotPulito) { if (!tSpot || tSpot.width !== W || tSpot.height !== H) { tSpot = document.createElement('canvas'); tSpot.width = W; tSpot.height = H; } tSpot.getContext('2d').drawImage(o.canvas, 0, 0); }
        o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = BUCO ? 'source-atop' : 'source-over'; o.drawImage(EffettoCodice.applica(o.canvas, o.canvas.width, o.canvas.height, 'sala'), 0, 0); o.restore();
        if (spotPulito) {
          var Q = SALA.quadSchermo ? SALA.quadSchermo() : null, R = SALA.rettSchermo ? SALA.rettSchermo() : null;
          if (!Q && R) Q = [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]];
          if (Q) {
            var mx = 0, my = 0; Q.forEach(function (p) { mx += p[0] / Q.length; my += p[1] / Q.length; });
            Q = Q.slice().sort(function (p, q) { return Math.atan2(p[1] - my, p[0] - mx) - Math.atan2(q[1] - my, q[0] - mx); });
            o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
            o.beginPath(); Q.forEach(function (p, k) { if (k) o.lineTo(p[0], p[1]); else o.moveTo(p[0], p[1]); }); o.closePath(); o.clip();
            o.drawImage(tSpot, 0, 0); o.restore();
          }
        }
      }
    }
    // FUORI ONDA: solo il logo, sul nero, con un filo di neve
    if (OFF) {
      o.globalAlpha = 1; o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
      o.globalAlpha = 0.07; o.drawImage(grane[(Math.random() * 4) | 0], 0, 0, W, H); o.globalAlpha = 1;
      var lgo = logoRK();
      if (lgo) { var lw2 = Math.min(W * 0.6, H * 1.1), lh2 = lw2 * lgo.height / lgo.width, resp2 = 1 + Math.sin(performance.now() / 900) * 0.015; o.save(); o.translate(W / 2, H / 2); o.scale(resp2, resp2); o.globalAlpha = 0.9 + 0.1 * Math.random(); o.drawImage(lgo, -lw2 / 2, -lh2 / 2, lw2, lh2); o.restore(); o.globalAlpha = 1; }
    }
    // LO STACCO fra la voce e la musica: il rumore del segnale e il logo di Radio KaOsS che trema
    if (STACCO) {
      var qs = (performance.now() - STACCO.t0) / STACCO.d;
      if (qs >= 1) STACCO = null;
      else {
        var picco = Math.sin(Math.PI * Math.min(1, qs * 1.15));
        if (qs < 0.5) { o.globalAlpha = 1 - qs * 2; o.drawImage(dissTela, 0, 0, W, H); o.globalAlpha = 1; }
        o.globalAlpha = 0.25 + 0.75 * picco; o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
        for (var gn = 0; gn < 3; gn++) { o.globalAlpha = (0.35 + 0.5 * picco) * (gn ? 0.5 : 1); o.drawImage(grane[(Math.random() * 4) | 0], Math.random() * 40 - 20, Math.random() * 30 - 15, W + 40, H + 30); }
        o.globalAlpha = 1;
        for (var rb = 0; rb < 5; rb++) { o.fillStyle = 'rgba(255,255,255,' + (0.1 * picco).toFixed(2) + ')'; o.fillRect(0, Math.random() * H, W, 1 + Math.random() * 4); }
        var lg = logoRK();
        if (lg && qs > 0.12 && qs < 0.9) {
          var lw = Math.min(W * 0.72, H * 1.3), lh = lw * lg.height / lg.width, lx = (W - lw) / 2, ly = (H - lh) / 2, sc = (1 - picco) * 18;
          o.globalCompositeOperation = 'lighter';
          o.globalAlpha = 0.6 * picco; o.drawImage(lg, lx + sc + 6, ly, lw, lh);
          o.globalAlpha = 0.5 * picco; o.drawImage(lg, lx - sc - 6, ly + 2, lw, lh);
          o.globalCompositeOperation = 'source-over'; o.globalAlpha = picco;
          for (var fs = 0; fs < 10; fs++) { var fy = fs * lh / 10; o.drawImage(lg, 0, fy / lh * lg.height, lg.width, lg.height / 10, lx + (Math.random() - 0.5) * 30 * (1 - picco + 0.3), ly + fy, lw, lh / 10 + 1); }
          o.globalAlpha = 1;
        }
      }
    }
    // la dissolvenza fra un modo e l'altro
    if (DISS) {
      var qd = (performance.now() - DISS.t0) / DISS.d;
      if (qd >= 1) DISS = null;
      else {
        o.globalAlpha = Math.pow(1 - qd, 1.3); o.drawImage(dissTela, 0, 0, W, H);
        o.globalAlpha = 0.55 * Math.sin(Math.PI * qd); o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.globalAlpha = 1;
      }
    }
    o.restore();
    if (!OFF) sottotitoli(o);
    else { STACCO = null; DISS = null; }   // fuori onda nessun passaggio resta in coda per quando torni
  }
  var OFF = false;
  M.fuoriOnda = function (v) { if (v != null && !!v !== OFF) { stacco(); OFF = !!v; } return OFF; };

  /* ---------------- LE GIF DI RADIO KAOSS: «Radio KaOsS» detto a voce le chiama ---------------- */
  var GIFO = null, gifProssima = 0, gifInq = null;
  function gifOra() {
    if (!GIFO || !window.GifRadio) return null;
    var t = (performance.now() - GIFO.t0) / 1000, g = GifRadio.lista[GIFO.n - 1];
    if (t > GIFO.dur) { GIFO = null; if (gifInq != null && SALA) SALA.inquadra(gifInq); gifInq = null; avvisa(); return null; }
    var c = g.a(t); if (!c) return null;
    var a = Math.min(1, t / 0.12, (GIFO.dur - t) / 0.35);
    return { c: c, a: Math.max(0, a), strappo: t < 0.25 ? 1 - t / 0.25 : 0 };
  }
  M.gif = function (n, durata) {
    if (!window.GifRadio) return;
    if (!n) { n = gifProssima % 3 + 1; } gifProssima = n;
    var g = GifRadio.lista[n - 1]; if (!g) return;
    var parti = function () {
      if (MODO !== 'video' && SALA && gifInq == null) { gifInq = SALA.automatica() ? 'auto' : SALA.inquadraturaOra(); SALA.inquadra('schermo'); }
      GIFO = { n: n, t0: performance.now(), dur: durata || 2 }; avvisa();
    };
    if (g.pronta) parti(); else g.carica().then(parti);
  };
  M.gifOra = function () { return GIFO ? GIFO.n : 0; };
  var RADIO_RE = /radio\s*-?\s*(k|c|ch|q)\s*h?\s*[aà]\s*[oò0]\s*s+/i, gifUltima = 0;
  function cercaRadio(testo) {
    if (!RADIO_RE.test(testo)) return;
    var ora2 = performance.now(); if (ora2 - gifUltima < 3500) return; gifUltima = ora2;
    var dopo = testo.split(RADIO_RE).pop() || '', n = /\b(uno|1|primo|prima)\b/i.test(dopo) ? 1 : /\b(due|2|secondo|seconda)\b/i.test(dopo) ? 2 : /\b(tre|3|terzo|terza)\b/i.test(dopo) ? 3 : 0;
    M.gif(n);
  }
  /* il passaggio da un modo all'altro: l'immagine di prima si dissolve nella nuova (con un respiro di buio),
     e la musica scende piano prima di fermarsi, e risale piano quando riparte */
  var DISS = null, dissTela = null, riprendiCanzone = false;
  function dissolvi() {
    if (!dissTela || dissTela.width !== W || dissTela.height !== H) dissTela = tela(W, H);
    var c = dissTela.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(out, 0, 0); c.globalCompositeOperation = 'source-over';
    DISS = { t0: performance.now(), d: 900 };
  }
  /* lo stacco voce <-> musica: niente jingle, solo il rumore (il segnale che salta) e il logo */
  var STACCO = null, LOGO = null, logoImg = null;
  function logoRK() {
    if (LOGO) return LOGO;
    if (!logoImg) { logoImg = new Image(); logoImg.src = '../RadioKaoSs/giff/scritta.jpeg'; logoImg.onload = function () {
      var c = tela(1024, 518), x = c.getContext('2d'); x.drawImage(logoImg, 0, 0, 1024, 518);
      var d = x.getImageData(0, 0, 1024, 518), p = d.data;
      // il fondo verde se ne va del tutto: resta solo quanto e' "rosso" un pixel (rosso meno verde), e il colore diventa un rosso solo
      for (var i = 0; i < p.length; i += 4) { var r = p[i], g = p[i + 1]; var a = (r - g - 30) / 150; a = a < 0 ? 0 : a > 1 ? 1 : a; p[i] = 236; p[i + 1] = 22; p[i + 2] = 16; p[i + 3] = Math.round(255 * a * a * (3 - 2 * a)); }
      x.putImageData(d, 0, 0); LOGO = c;
    }; }
    return null;
  }
  logoRK();
  var rumoreBuf = null;
  function stacco() {
    dissolvi(); DISS = null; STACCO = { t0: performance.now(), d: 1300 };
    try {
      avviaAudio(); var AC = audioCtx; if (!AC) return;
      if (!rumoreBuf) { rumoreBuf = AC.createBuffer(1, AC.sampleRate * 1.4, AC.sampleRate); var dd = rumoreBuf.getChannelData(0); for (var i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; }
      var s = AC.createBufferSource(); s.buffer = rumoreBuf;
      // il fruscio dello stacco: basso, morbido (entra e esce piano), senza gli acuti che pungono
      var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(2200, AC.currentTime); f.frequency.exponentialRampToValueAtTime(600, AC.currentTime + 1.2);
      var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; f.connect(lp);
      var VS = M.volumeStacco == null ? 0.05 : M.volumeStacco;
      var g = AC.createGain(), t0 = AC.currentTime; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, VS), t0 + 0.25); g.gain.setValueAtTime(Math.max(0.0002, VS), t0 + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
      s.connect(f); lp.connect(g); g.connect(AC.destination); if (mediaDest) g.connect(mediaDest);
      s.start(t0); s.stop(t0 + 1.35);
    } catch (e) { }
  }
  function sfumaCanzone(su, ms, poi) {
    if (!gainNode || !audioCtx) { poi && poi(); return; }
    var g = gainNode.gain, t0 = audioCtx.currentTime;
    try { g.cancelScheduledValues(t0); g.setValueAtTime(g.value, t0); g.linearRampToValueAtTime(su ? 0.9 : 0.0001, t0 + ms / 1000); } catch (e) { g.value = su ? 0.9 : 0; }
    if (poi) setTimeout(poi, ms);
  }
  M.modo = function (k, fatto) {
    if (k == null) return MODO;
    if (['video', 'musica', 'voce'].indexOf(k) < 0 || k === MODO) { fatto && fatto(''); return MODO; }
    var era = MODO;
    // FUORI ONDA: puoi cambiare sezione e preparare tutto, l'uscita resta sulla scritta (niente stacco, ne' visto ne' sentito)
    if (!OFF) { if (era === 'voce' || k === 'voce') stacco(); else dissolvi(); }
    MODO = k;
    try { localStorage.setItem('montatore-modo', k); } catch (e) { }
    // la musica della host parte SOLO col tuo play. Se sta suonando e cambi sezione, resta ancora un poco e poi si dissolve
    if (HOST.on) hostDopo();
    if (k === 'voce') {
      if (window.GifRadio) GifRadio.prepara();   // le gif di Radio KaOsS pronte prima che tu le chiami
      M.parole(true);                           // la voce ascolta le parole (anche senza sottotitoli a schermo)
      var vai = function () { if (!LIVE || !LIVE.soloRadio) M.live({ soloRadio: true, microfono: M.micVoce, dispositivo: M.ingresso, guadagno: M.guadagno }, fatto); else fatto && fatto(''); };
      riprendiCanzone = !au.paused && !LIVE;
      if (riprendiCanzone) sfumaCanzone(false, 600, function () { au.pause(); sfumaCanzone(true, 10); vai(); }); else vai();
    } else {
      if (era === 'voce') { if (!SUB.mostra) M.parole(false); }
      if (era === 'voce' && LIVE && LIVE.soloRadio) {
        M.fermaLive();
        if (riprendiCanzone && tracce[ora]) { riprendiCanzone = false; sfumaCanzone(false, 10); avviaAudio(); au.play(); sfumaCanzone(true, 900); }
      }
      fatto && fatto('');
    }
    avvisa();
    return MODO;
  };
  /* LA RIPRESA: ognuno la sua. MUSICA (la regia dell'orchestra o un'inquadratura fissa), VOCE (la regia della voce,
     con la bocca principale) e VIDEO (un video in onda sullo schermo della sala). Si passa dall'uno all'altro e
     ognuno torna come l'avevi lasciato. */
  var RIPRESA = { musica: 'auto', voce: 'auto', video: 'auto' }, ripCtx = null;
  try { var rp = JSON.parse(localStorage.getItem('montatore-ripresa') || '{}'); for (var rk in RIPRESA) if (rp[rk]) RIPRESA[rk] = rp[rk] === 'bocca' && rk !== 'musica' ? 'auto' : rp[rk]; } catch (e) { }
  // un video sullo schermo della sala (un file o YouTube), anche in pausa: comanda la ripresa VIDEO, in qualunque sezione
  var VSALA = false;
  M.videoInSala = function (v) { if (v != null) VSALA = !!v; return VSALA; };
  function ctxRipresa() { if (VSALA || (SPOT && SPOT.el && SPOT.dove !== 'pieno')) return 'video'; return MODO === 'voce' ? 'voce' : 'musica'; }
  function guardaRipresa() {
    var c = ctxRipresa(); if (c === ripCtx || !SALA) return; ripCtx = c;
    SALA.inquadra(RIPRESA[c] || 'auto'); avvisa();
  }
  // SOLO LO SCHERMO: niente sala ne' orchestra, a tutto quadro c'e' solo quello che va sullo schermo (la bocca, il video, le visual)
  function soloSchermo() { return RIPRESA[ctxRipresa()] === 'solo'; }
  M.inquadra = function (k, ctx) {
    var c = ctx || ctxRipresa(); RIPRESA[c] = k || 'auto';
    try { localStorage.setItem('montatore-ripresa', JSON.stringify(RIPRESA)); } catch (e) { }
    if (sala() && c === ctxRipresa()) { ripCtx = c; SALA.inquadra(k); }
    avvisa();
  };
  var BUCO = false;   // un video di YouTube sullo schermo della sala: la tela si buca li', e il video si vede dietro l'orchestra
  M.bucoSchermo = function (v) { if (v != null) BUCO = !!v; return BUCO; };
  M.ripresa = function (ctx) { return ctx ? RIPRESA[ctx] : { ctx: ctxRipresa(), k: RIPRESA[ctxRipresa()] }; };
  M.inquadratura = function () { return SALA ? SALA.inquadraturaOra() : null; };
  M.schermoRett = function () { return MODO !== 'video' && !soloSchermo() && SALA && !(SPOT && SPOT.dove === 'pieno') ? SALA.rettSchermo() : null; };
  M.aggiungiTraccia = function (files) { aggiungi(files); };
  M.regiaAutomatica = function () { return SALA ? SALA.automatica() : true; };
  M.INQ = window.Sala ? Sala.INQ : {};
  M.micVoce = true; M.ingresso = null; M.guadagno = 1;

  /* ---------------- i suoni (la cartella di fianco): sottofondi, jingle, effetti ----------------
     Suonano nelle casse e, quando c'e' il live o la voce, entrano anche nell'ascolto: muovono la bocca */
  var SUONI = [], idS = 0, padBus = null;
  function bus() {
    avviaAudio();
    if (!padBus) { padBus = audioCtx.createGain(); padBus.gain.value = 1; padBus.connect(audioCtx.destination); if (mediaDest) padBus.connect(mediaDest); }
    return padBus;
  }
  M.suoni = {
    aggiungi: function (nome, blob) {
      var el = new Audio(); el.preload = 'auto'; el.src = URL.createObjectURL(blob);
      var S = { id: ++idS, nome: nome.replace(/\.[^.]+$/, ''), el: el, g: null, ciclo: false, vol: 1, blob: blob };
      el.addEventListener('ended', function () { avvisa(); });
      SUONI.push(S); avvisa(); return S.id;
    },
    suona: function (id) {
      var S = SUONI.filter(function (x) { return x.id === id; })[0]; if (!S) return;
      var b = bus();
      if (!S.g) { var src = audioCtx.createMediaElementSource(S.el); S.g = audioCtx.createGain(); S.g.gain.value = S.vol; src.connect(S.g); S.g.connect(b); }
      if (!S.el.paused) { S.el.pause(); S.el.currentTime = 0; avvisa(); return; }
      S.el.loop = S.ciclo; S.el.currentTime = 0; S.el.play(); avvisa();
    },
    ferma: function (id) { SUONI.forEach(function (S) { if (id == null || S.id === id) { S.el.pause(); S.el.currentTime = 0; } }); avvisa(); },
    ciclo: function (id, v) { SUONI.forEach(function (S) { if (S.id === id) { S.ciclo = !!v; S.el.loop = !!v; } }); },
    volume: function (id, v) { SUONI.forEach(function (S) { if (S.id === id) { S.vol = v; if (S.g) S.g.gain.value = v; } }); },
    togli: function (id) { SUONI = SUONI.filter(function (S) { if (S.id === id) { S.el.pause(); URL.revokeObjectURL(S.el.src); return false; } return true; }); avvisa(); },
    lista: function () { return SUONI.map(function (S) { return { id: S.id, nome: S.nome, suona: !S.el.paused, ciclo: S.ciclo, vol: S.vol, fatto: S.el.duration ? S.el.currentTime / S.el.duration : 0 }; }); }
  };

  /* ---------------- LA MUSICA DELLA HOST: il sottofondo della VOCE ----------------
     E' gia' caricata (canzoni/Radio KaOsS host 1.mp3): parte piano quando entri nella VOCE, gira in loop
     sotto quello che dici, si abbassa da sola quando parli (se vuoi) e quando va in onda un video,
     e quando passi alla MUSICA si dissolve. Non entra nell'ascolto: la bocca segue solo la tua voce. */
  var HOST = { el: null, g: null, vol: 0.55, auto: true, abbassa: true, on: false, nome: 'Radio KaOsS host 1', url: 'canzoni/Radio%20KaOsS%20host%201.mp3', livello: 1, mira: 0, uscita: null };
  try { var hs = JSON.parse(localStorage.getItem('montatore-host') || '{}'); if (hs.vol != null) HOST.vol = hs.vol; if (hs.auto != null) HOST.auto = hs.auto; if (hs.abbassa != null) HOST.abbassa = hs.abbassa; } catch (e) { }
  function salvaHost() { try { localStorage.setItem('montatore-host', JSON.stringify({ vol: HOST.vol, auto: HOST.auto, abbassa: HOST.abbassa })); } catch (e) { } }
  function hostEl() {
    if (HOST.el) return HOST.el;
    var el = new Audio(); el.preload = 'auto'; el.loop = true; el.src = HOST.url; HOST.el = el;
    el.addEventListener('ended', function () { avvisa(); });
    return el;
  }
  hostEl();   // si scarica subito, cosi' quando apri la voce e' gia' pronta
  function hostNodo() {
    avviaAudio(); if (HOST.g) return HOST.g;
    var src = audioCtx.createMediaElementSource(hostEl()); HOST.g = audioCtx.createGain(); HOST.g.gain.value = 0.0001;
    src.connect(HOST.g); HOST.g.connect(audioCtx.destination); if (mediaDest) HOST.g.connect(mediaDest);
    return HOST.g;
  }
  // il volume vero: quello scelto, per l'abbassamento (parli / c'e' un video), per la dissolvenza
  function hostGiro() {
    requestAnimationFrame(hostGiro);
    if (!HOST.g || !audioCtx) return;
    var parla = window.__voltoParla && window.__voltoParla(), giu = 1;
    if (HOST.abbassa && parla && parla.o > 0.12) HOST.parlaDa = performance.now();
    if (HOST.abbassa && performance.now() - (HOST.parlaDa || -1e9) < 700) giu = 0.4;
    if (SPOT && !SPOT.el.paused) giu = Math.min(giu, 0.12);
    HOST.livello += (giu - HOST.livello) * (giu < HOST.livello ? 0.18 : 0.04);
    var v = HOST.mira * HOST.vol * HOST.livello;
    HOST.g.gain.setTargetAtTime(Math.max(0.0001, v), audioCtx.currentTime, 0.05);
  }
  requestAnimationFrame(hostGiro);
  var HOST_TIENI = 4000, HOST_SFUMA = 3500;   // cambiata la sezione: quanto resta ancora, e quanto ci mette a dissolversi
  function hostDopo() {
    clearTimeout(HOST.dopo);
    HOST.dopo = setTimeout(function () { HOST.dopo = null; if (HOST.on) M.host.ferma(HOST_SFUMA); }, HOST_TIENI);
  }
  function hostSfuma(su, ms, poi) {
    clearInterval(HOST.uscita); var da = HOST.mira, a = su ? 1 : 0, t0 = performance.now();
    HOST.uscita = setInterval(function () {
      var q = Math.min(1, (performance.now() - t0) / ms); HOST.mira = da + (a - da) * (q * q * (3 - 2 * q));
      if (q >= 1) { clearInterval(HOST.uscita); HOST.uscita = null; if (poi) poi(); }
    }, 30);
  }
  M.host = {
    suona: function (ms) { clearTimeout(HOST.dopo); HOST.dopo = null; hostNodo(); var el = hostEl(); HOST.on = true; var p = el.play(); if (p && p.catch) p.catch(function () { }); hostSfuma(true, ms == null ? 1500 : ms); avvisa(); },
    ferma: function (ms) { clearTimeout(HOST.dopo); HOST.dopo = null; if (!HOST.el) return; HOST.on = false; hostSfuma(false, ms == null ? 2500 : ms, function () { if (!HOST.on) HOST.el.pause(); avvisa(); }); avvisa(); },
    alterna: function () { if (HOST.on) M.host.ferma(800); else M.host.suona(800); },
    volume: function (v) { if (v != null) { HOST.vol = Math.max(0, Math.min(1.5, v)); salvaHost(); } return HOST.vol; },
    auto: function (v) { if (v != null) { HOST.auto = !!v; salvaHost(); } return HOST.auto; },
    abbassa: function (v) { if (v != null) { HOST.abbassa = !!v; salvaHost(); } return HOST.abbassa; },
    carica: function (nome, blob) { var era = HOST.on; if (HOST.el) HOST.el.pause(); if (HOST.url.indexOf('blob:') === 0) URL.revokeObjectURL(HOST.url); HOST.url = URL.createObjectURL(blob); HOST.nome = nome.replace(/\.[^.]+$/, ''); HOST.el.src = HOST.url; HOST.el.load(); if (era) M.host.suona(600); avvisa(); },
    vai: function (q) { if (HOST.el && HOST.el.duration) HOST.el.currentTime = q * HOST.el.duration; },
    stato: function () { var el = HOST.el; return { sfuma: !!HOST.dopo, nome: HOST.nome, suona: HOST.on, vol: HOST.vol, auto: HOST.auto, abbassa: HOST.abbassa, fatto: el && el.duration ? el.currentTime / el.duration : 0, pronta: !!(el && el.readyState >= 2), livello: HOST.mira * HOST.livello }; }
  };

  // la musica della host si spegne quando parte qualcos'altro: una canzone, uno spot
  au.addEventListener('play', function () { if (HOST.on) M.host.ferma(1200); });
  /* ---------------- gli spot: i video caricati per lo spettacolo ---------------- */
  var VIDEO = [], idV = 0, SPOT = null, riprendi = false;
  M.spot = {
    aggiungi: function (nome, blob) {
      var el = document.createElement('video'); el.preload = 'auto'; el.playsInline = true; el.src = URL.createObjectURL(blob);
      var V2 = { id: ++idV, nome: nome.replace(/\.[^.]+$/, ''), el: el, g: null, blob: blob };
      el.addEventListener('ended', function () { if (SPOT === V2) M.spot.ferma(); });
      VIDEO.push(V2); avvisa(); return V2.id;
    },
    onda: function (id, dove) {
      var V2 = VIDEO.filter(function (x) { return x.id === id; })[0]; if (!V2) return;
      if (SPOT && SPOT !== V2) SPOT.el.pause();
      var b = bus();
      if (!V2.g) { try { var src = audioCtx.createMediaElementSource(V2.el); V2.g = audioCtx.createGain(); src.connect(V2.g); V2.g.connect(b); } catch (e) { } }
      if (!SPOT) riprendi = !au.paused && !LIVE;
      if (riprendi) au.pause();
      if (HOST.on) M.host.ferma(800);
      SPOT = V2; SPOT.dove = dove || 'schermo';
      V2.el.currentTime = 0; V2.el.play(); avvisa();
    },
    dove: function (d) { if (SPOT) { SPOT.dove = d; avvisa(); } },
    pausa: function () { if (!SPOT) return false; if (SPOT.el.paused) SPOT.el.play(); else SPOT.el.pause(); avvisa(); return SPOT.el.paused; },
    inPausa: function () { return !!(SPOT && SPOT.el.paused); },
    ferma: function () {
      if (!SPOT) return; SPOT.el.pause(); SPOT = null;
      if (riprendi) { riprendi = false; au.play(); }
      avvisa();
    },
    togli: function (id) { VIDEO = VIDEO.filter(function (V2) { if (V2.id === id) { if (SPOT === V2) M.spot.ferma(); URL.revokeObjectURL(V2.el.src); return false; } return true; }); avvisa(); },
    ora: function () { return SPOT ? { id: SPOT.id, nome: SPOT.nome, dove: SPOT.dove, fatto: SPOT.el.duration ? SPOT.el.currentTime / SPOT.el.duration : 0 } : null; },
    lista: function () { return VIDEO.map(function (V2) { return { id: V2.id, nome: V2.nome, inOnda: SPOT === V2 }; }); }
  };

  /* ================================================================
     IL LIVE: il microfono (o l'ingresso della scheda audio, il mixer, le casse)
     Non c'e' un piano scritto prima: si ascolta adesso e si monta adesso.
       - la cassa e i colpi tagliano, l'energia decide se e' un break, una strofa, un drop
       - quando parli o canti entra Radio KaOsS: la bocca parla con la tua voce
       - le parole che dici (i sottotitoli) chiamano i loro disegni
     ================================================================ */
  var LIVE = null;
  function liveA() {
    var fps = 30, F = fps * 3600 * 2; function a() { return new Float32Array(F); }
    var A = { fps: fps, F: F, dur: 1e9, bpm: 120, beat: 0.5, t0: 0, sezioni: [], carattere: { stile: 'pesante' },
      cassa: a(), rullante: a(), alti: a(), nota: a(), altezza: a(), bassi: a(), energia: a(), sporco: a(), tensione: a() };
    A.strumenti = { colpi: a(), basso: a(), voce: a(), synth: a(), batteria: a(), frasi: [] };
    return A;
  }
  function Agc() { return { m: 1e-6 }; }
  function norma(g, v, cala) { g.m = Math.max(v, g.m * (cala || 0.9993), 1e-7); return Math.min(1, v / g.m); }
  function Colpo() { return { st: [], u: -9, env: 0 }; }
  function colpo(c, flux, t, minimo) {   // un colpo: il flusso sale sopra la media recente
    var st = c.st; st.push(flux); if (st.length > 45) st.shift();
    var m = 0, i; for (i = 0; i < st.length; i++) m += st[i]; m /= st.length;
    var v = 0; for (i = 0; i < st.length; i++) v += (st[i] - m) * (st[i] - m); v = Math.sqrt(v / st.length);
    c.env *= 0.82;
    if (flux > m + 1.6 * v + 1e-6 && flux > minimo && t - c.u > 0.16) { c.u = t; c.env = 1; return true; }
    return false;
  }
  M.live = function (opz, fatto) {
    opz = opz || {};
    if (LIVE) { M.fermaLive(true); }
    var conMic = opz.microfono !== false;
    if (conMic && (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)) { fatto && fatto('questo browser non da\' il microfono'); conMic = false; if (!opz.soloRadio) return; }
    avviaAudio(); au.pause();
    var vincoli = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (opz.dispositivo) vincoli.deviceId = { exact: opz.dispositivo };
    var chiedi = conMic ? navigator.mediaDevices.getUserMedia({ audio: vincoli }) : Promise.resolve(null);
    chiedi.catch(function (e) { if (!opz.soloRadio) throw e; fatto && fatto('il microfono non si apre: la bocca segue solo i suoni'); return null; }).then(function (flusso) {
      // il bus: tutto quello che deve essere ascoltato (il microfono, i suoni della cartella)
      var guad = audioCtx.createGain(); guad.gain.value = opz.guadagno || 1;
      var src = flusso ? audioCtx.createMediaStreamSource(flusso) : null; if (src) src.connect(guad);
      var anL = audioCtx.createAnalyser(); anL.fftSize = 2048; anL.smoothingTimeConstant = 0; guad.connect(anL);
      var anV = audioCtx.createAnalyser(); anV.fftSize = 512; anV.smoothingTimeConstant = opz.soloRadio ? 0.35 : 0.6; guad.connect(anV);   // per la bocca di Radio KaOsS (con la voce, piu' svelta)
      if (padBus) padBus.connect(guad);
      var A = liveA(), ST0 = STILI[STILE_SCELTO !== 'auto' && STILI[STILE_SCELTO] ? STILE_SCELTO : 'pesante'];
      var P = opz.soloRadio ? [{ t0: 0, t1: 1e7, k: 'V', tipo: 'rit', cue: [] }]
        : [{ t0: 0, t1: 3600, k: 'S', n: (DISEGNI.filter(function (d) { return d.ruolo === 'inizio'; })[0] || DISEGNI[0]).n, tipo: 'intro', atteso: 8 }];
      P.fx = []; P.ev = []; P.stile = ST0;
      LIVE = {
        flusso: flusso, src: src, guad: guad, anL: anL, anV: anV, A: A, t0: performance.now(), soloRadio: !!opz.soloRadio,
        tr: { nome: opz.soloRadio ? 'VOCE' : 'LIVE', live: true, an: A, piano: P, testo: [] },
        spec: new Float32Array(1024), prima: new Float32Array(1024), ultimoF: -1,
        g: { low: Agc(), mid: Agc(), hi: Agc(), voc: Agc(), tot: Agc(), fl: Agc(), fm: Agc() },
        kick: Colpo(), snare: Colpo(), ioi: [], lento: 0, veloce: 0, tipo: 'intro', tipoDa: 0, voceDa: -1, zittoDa: 0, chiamata: null, livello: 0,
        vecchio: { an: analyser, da: dataArray }
      };
      analyser = anV; dataArray = new Uint8Array(anV.frequencyBinCount);
      if (mediaDest && src) { var gm = audioCtx.createGain(); src.connect(gm); if (window.EffettiVoce) LIVE.ev = EffettiVoce.attacca(audioCtx, gm, mediaDest); else gm.connect(mediaDest); LIVE.gm = gm; }   // il rec registra anche il microfono (con gli effetti della voce)
      M.tempo = function () { return (performance.now() - LIVE.t0) / 1000; };
      costruisci(P); segI = 0; segPrima = -1; trans = null; lampo = -9; cambio = -9; evI = 0; if (EF) EF.dimentica();
      $('vuoto').style.display = 'none'; bPlay.disabled = true; bRec.disabled = false;
      stato.textContent = opz.soloRadio ? 'VOCE · la bocca ascolta' + (flusso ? ' il microfono e i suoni' : ' i suoni') : 'LIVE · ascolto l\'ingresso'; avvisa();
      fatto && fatto(conMic && !flusso ? 'il microfono non si apre: la bocca segue solo i suoni' : '');
    }).catch(function (e) { fatto && fatto('il microfono non si apre: ' + (e && e.message || e)); });
  };
  M.fermaLive = function (subito) {
    if (!LIVE) return;
    try { if (LIVE.flusso) LIVE.flusso.getTracks().forEach(function (x) { x.stop(); }); if (LIVE.src) LIVE.src.disconnect(); if (padBus) padBus.disconnect(LIVE.guad); if (LIVE.ev) LIVE.ev.stacca(); if (LIVE.gm) LIVE.gm.disconnect(); } catch (e) { }
    analyser = LIVE.vecchio.an; dataArray = LIVE.vecchio.da;
    LIVE = null; M.tempo = null;
    if (subito) return;
    var tr = tracce[ora];
    if (tr && tr.piano) { costruisci(tr.piano); segI = 0; segPrima = -1; trans = null; bPlay.disabled = false; info(); }
    else { if (ST) { ST.ferma(); ST = null; } pag.innerHTML = ''; if (MODO === 'video') $('vuoto').style.display = ''; stato.textContent = 'nessuna traccia'; bRec.disabled = true; }
    avvisa();
  };
  M.inLive = function () { return !!LIVE; };
  M.guadagnoLive = function (v) { if (LIVE) LIVE.guad.gain.value = v; };
  M.livello = function () { return LIVE ? LIVE.livello : 0; };

  function ascoltaLive() {
    var Lv = LIVE, A = Lv.A, t = adesso(), fi = Math.min(A.F - 1, Math.floor(t * A.fps));
    Lv.anL.getFloatFrequencyData(Lv.spec);
    var sp = Lv.spec, pr = Lv.prima, hz = audioCtx.sampleRate / 2048, n = sp.length;
    var eLow = 0, eMid = 0, eHi = 0, eVoc = 0, eTot = 0, fLow = 0, fMid = 0, lg = 0, ar = 0, cnt = 0, cen = 0, cenV = 0, i;
    for (i = 1; i < n; i++) {
      var f = i * hz, m = sp[i] > -140 ? Math.pow(10, sp[i] / 20) : 0, d = m - pr[i]; pr[i] = m;
      var e = m * m; eTot += e; cen += e * f;
      if (f < 150) { eLow += e; if (d > 0) fLow += d; }
      else if (f < 5000) { eMid += e; if (d > 0 && f > 1000) fMid += d; }
      else if (f < 16000) eHi += e;
      if (f > 250 && f < 3500) { eVoc += e; cenV += e * f; }
      if (f > 200 && f < 8000) { lg += Math.log(m + 1e-9); ar += m; cnt++; }
    }
    var g = Lv.g, piatto = cnt ? Math.exp(lg / cnt) / (ar / cnt + 1e-9) : 0;
    var vLow = norma(g.low, Math.sqrt(eLow)), vMid = norma(g.mid, Math.sqrt(eMid)), vHi = norma(g.hi, Math.sqrt(eHi)), vVoc = norma(g.voc, Math.sqrt(eVoc)), vTot = norma(g.tot, Math.sqrt(eTot), 0.9997);
    var forte = Math.sqrt(eTot) > 1e-4;   // sotto, e' silenzio (il rumore della stanza)
    var kick = colpo(Lv.kick, norma(g.fl, fLow), t, 0.25) && forte, snare = colpo(Lv.snare, norma(g.fm, fMid), t, 0.3) && forte;
    if (kick) { if (Lv.ultimoKick) { var d2 = t - Lv.ultimoKick; if (d2 > 0.28 && d2 < 1.1) { Lv.ioi.push(d2); if (Lv.ioi.length > 16) Lv.ioi.shift(); var s2 = Lv.ioi.slice().sort(); A.beat = s2[Math.floor(s2.length / 2)]; A.bpm = 60 / A.beat; } } Lv.ultimoKick = t; }
    Lv.lento += ((forte ? vTot : 0) - Lv.lento) * 0.01; Lv.veloce += ((forte ? vTot : 0) - Lv.veloce) * 0.12;
    Lv.livello = forte ? vTot : 0;
    // la voce: tanta energia fra 250 e 3500 Hz, intonata (poco piatta), e piu' della cassa
    var voce = forte ? vVoc * Math.max(0, 1 - piatto * 2.2) * (eVoc > eLow * 0.8 ? 1 : 0.4) : 0;
    var val = { cassa: Lv.kick.env, rullante: Lv.snare.env, alti: forte ? vHi : 0, bassi: forte ? vLow : 0, energia: Lv.veloce, sporco: forte ? Math.min(1, piatto * 1.6) : 0,
      tensione: Math.max(0, Math.min(1, (Lv.veloce - Lv.lento) * 3)), nota: voce, altezza: Math.min(1, Math.max(0, Math.log2((cen / (eTot + 1e-12)) / 200 + 1) / 5)) };
    var f0 = Lv.ultimoF < 0 ? fi : Math.min(fi, Lv.ultimoF + 1);
    for (var k = f0; k <= fi; k++) {
      for (var nm in val) A[nm][k] = val[nm];
      A.strumenti.colpi[k] = Math.max(Lv.kick.env, Lv.snare.env); A.strumenti.batteria[k] = A.strumenti.colpi[k]; A.strumenti.basso[k] = val.bassi; A.strumenti.voce[k] = voce; A.strumenti.synth[k] = val.alti;
    }
    Lv.ultimoF = fi;
    labbra(Lv, Math.sqrt(eVoc), cenV / (eVoc + 1e-12));
    regiaLive(t, val, voce, kick, snare);
  }
  /* LE LABBRA: nel modo voce la bocca segue chi parla, sillaba per sillaba.
     La busta della voce (250-3500 Hz) sale su ogni sillaba e scende fra una e l'altra: la bocca si apre e si chiude
     con lei. Il rumore della stanza (il pavimento) si toglie da solo; il massimo si adatta a quanto forte parli.
     La forma: le vocali chiare (i, e) allargano la bocca, le scure (o, u) la stringono. */
  function labbra(Lv, e, cen) {
    var L = Lv.lab || (Lv.lab = { pav: e || 1e-6, max: 1e-4, env: 0, o: 0.03, k: 1.1 });
    L.pav = e < L.pav ? L.pav + (e - L.pav) * 0.3 : L.pav * 1.0015;   // il pavimento: scende subito, sale piano
    L.max = Math.max(e, L.max * 0.9985, L.pav * 3, 1e-5);
    var n = cl((e - L.pav * 1.35) / Math.max(1e-6, L.max - L.pav * 1.35));
    L.env += (n - L.env) * (n > L.env ? 0.75 : 0.55);                    // apre svelto, chiude svelto: si vede ogni sillaba
    var aperta = L.env < 0.06 ? 0.02 : 0.04 + 0.92 * Math.pow(L.env, 1.15);
    var chiaro = cl((cen - 700) / 1500);                                 // centro del suono alto = vocale chiara
    L.o = aperta; L.k = L.env < 0.06 ? 1.1 : 0.75 + 0.85 * chiaro;
  }
  window.__voltoParla = function () { return LIVE && LIVE.soloRadio && MODO === 'voce' && LIVE.lab ? { o: LIVE.lab.o, k: LIVE.lab.k } : null; };

  // la regia dal vivo: decide adesso il prossimo taglio
  var sacchettoLive = [];
  function pescaLive(prima) {
    if (TIENI && TIENI !== 'radio') { if (asc(TIENI)) VisualAscii.prepara(TIENI); return TIENI; }
    var ok = DISEGNI.filter(function (d) { return !d.ruolo && acceso(d.n) && d.n !== prima; }).map(function (d) { return d.n; });
    if (!ok.length) ok = DISEGNI.map(function (d) { return d.n; });
    if (!sacchettoLive.length) {
      // dal vivo come col disco: disegni e simboli meta' e meta'
      var oA = ok.filter(asc), oD = ok.filter(function (n) { return !asc(n); });
      sacchettoLive = oA.length && oD.length ? oD.concat(oA.sort(function () { return Math.random() - 0.5; }).slice(0, Math.max(oD.length, 1))) : ok.slice();
      sacchettoLive.sort(function () { return Math.random() - 0.5; });
    }
    // si pesca dal sacchetto saltando quella in onda (o una spenta): prima si ripiegava sempre sulla prima della lista, e tornava sempre la stessa
    var n = null;
    for (var g = 0; g < 2 && n === null; g++) {
      while (sacchettoLive.length) { var q = sacchettoLive.pop(); if (ok.indexOf(q) >= 0) { n = q; break; } }
      if (n === null && g === 0) { sacchettoLive = ok.slice().sort(function () { return Math.random() - 0.5; }); }
    }
    if (n === null) n = ok[Math.floor(Math.random() * ok.length)];
    if (asc(n)) VisualAscii.prepara(n);
    // dal vivo si pesca il prossimo gia' adesso: cosi' la visual in simboli e' scaricata quando arriva il suo turno
    if (sacchettoLive.length && asc(sacchettoLive[sacchettoLive.length - 1])) VisualAscii.prepara(sacchettoLive[sacchettoLive.length - 1]);
    return n;
  }
  function regiaLive(t, v, voce, kick, snare) {
    var Lv = LIVE, A = Lv.A, P = Lv.tr.piano, g = P[P.length - 1], dur = t - g.t0, beat = A.beat, ST = P.stile;
    if (Lv.soloRadio) return;   // la voce: resta la bocca, niente tagli
    // la sezione: dall'energia, con un poco di inerzia
    var tipo = Lv.lento < 0.06 && Lv.veloce < 0.1 ? 'break' : v.tensione > 0.35 ? 'build' : Lv.veloce > 0.55 && Lv.kick.env > 0.1 ? 'drop' : Lv.veloce > 0.22 ? 'strofa' : 'break';
    if (tipo !== Lv.tipo && t - Lv.tipoDa > 1.5) { Lv.tipo = tipo; Lv.tipoDa = t; }
    tipo = Lv.tipo;
    // chi parla: la voce che dura
    if (voce > 0.32) { if (Lv.voceDa < 0) Lv.voceDa = t; Lv.zittoDa = t; } else if (t - Lv.zittoDa > 0.35) Lv.voceDa = -1;
    var parla = Lv.voceDa >= 0 && t - Lv.voceDa > 0.3, zitto = t - Lv.zittoDa;
    var radioOk = acceso('radio') && ST.radio !== 'mai';
    // gli eventi: le scomposizioni sui colpi forti
    if ((kick || snare) && tipo !== 'break' && (!ST.leggero || tipo === 'drop') && Math.random() < (tipo === 'drop' ? (ST.leggero ? 0.08 : 0.45) : 0.18) * ST.ev) {
      var MO = giroModi(ST.modi, t); P.ev.push({ t: t, d: beat * (tipo === 'drop' ? 1 : 2), m: MO[Math.floor(Math.random() * MO.length)], a: Math.min(1, (0.45 + 0.4 * Math.random()) * ST.amp) });
      if (P.ev.length > 40) P.ev.splice(0, P.ev.length - 40);
    }
    // i tagli
    var minD = tipo === 'drop' ? beat * 2 : tipo === 'build' ? beat * 2 : tipo === 'strofa' ? beat * 4 : beat * 6;
    var maxD = tipo === 'drop' ? beat * 8 : tipo === 'build' ? beat * 4 : 8;
    if (TIENI && g.k === (TIENI === 'radio' ? 'V' : 'S') && (TIENI === 'radio' || g.n === TIENI)) return;   // tenuta a mano: niente tagli
    if (Lv.chiamata && dur > 0.5) { var c = Lv.chiamata; Lv.chiamata = null; taglioLive(t, 'S', c.n, tipo, c.parola); return; }
    if (!TIENI && radioOk && parla && g.k !== 'V' && dur > 0.4 && t - (Lv.fineV || -99) > 4) { taglioLive(t, 'V', null, tipo === 'break' ? 'rit' : tipo); return; }
    if (g.k === 'V') {
      if (TIENI === 'radio') return;   // tenuta a mano: resta la bocca
      // la radio parla finche' parli; ma non per sempre: dopo un poco tornano i disegni, e la radio rientra dopo
      var maxV = tipo === 'drop' ? Math.max(5, beat * 16) : 7;
      if ((zitto > 1.6 && dur > 1) || dur > maxV) { Lv.fineV = t; taglioLive(t, 'S', pescaLive(), tipo); }
      else if (snare && tipo === 'drop' && Math.random() < 0.15) cueVolto({ c: 'fig', f: FIGURE[Math.floor(Math.random() * FIGURE.length)], eff: EFF_RADIO[Math.floor(Math.random() * EFF_RADIO.length)] });
      return;
    }
    if ((kick && dur >= minD) || dur >= maxD) taglioLive(t, 'S', pescaLive(g.n), tipo);
  }
  function taglioLive(t, k, n, tipo, parola) {
    var Lv = LIVE, A = Lv.A, P = Lv.tr.piano, g = P[P.length - 1], ST = P.stile, beat = A.beat;
    g.t1 = t;
    var nuovo = { t0: t, t1: t + 3600, k: k, tipo: tipo, cue: [], atteso: tipo === 'drop' ? Math.max(2.5, beat * 6) : tipo === 'build' ? Math.max(2, beat * 4) : tipo === 'strofa' ? 6 : 8 };
    if (k === 'S') nuovo.n = n;
    if (parola) nuovo.parola = parola;
    var forte = tipo === 'drop' || tipo === 'build';
    nuovo.tessere = ST.leggero ? true : g.k !== k || (forte && ST.nome !== 'quieto') || Math.random() > ST.discesa;
    var giroT = giroModi(ST.cambi, t); nuovo.modoT = giroT[Math.floor(Math.random() * giroT.length)];
    if (forte && Math.random() < 0.25 * (ST.fx.datamosh || 0.5)) { nuovo.mosh = true; nuovo.tessere = false; P.fx.push({ t0: t, t1: t + beat * 1.5, m: 'datamosh', f0: 0.95, f1: 0 }); }
    if (tipo === 'drop' && !Lv.eraDrop) lampo = t;
    Lv.eraDrop = tipo === 'drop';
    // gli effetti: a ogni taglio, secondo la sezione
    var scelta = { drop: ['quattro', 'nove', 'rotazione', 'caleido', 'tunnel', 'specchio'], build: ['rotazione', 'tunnel', 'strobo'], strofa: ['specchio', 'onda', 'quattro', 'rotazione', 'feedback', 'slitscan'], rit: ['quattro', 'caleido', 'feedback'], 'break': ['caleido', 'onda', 'tunnel', 'feedback', 'slitscan'] }[tipo] || ['feedback'];
    var prob = tipo === 'drop' ? 0.6 : tipo === 'build' ? 0.8 : tipo === 'break' ? 0.5 : 0.35;
    if (Math.random() < prob) { var m = scelta[Math.floor(Math.random() * scelta.length)]; P.fx.push({ t0: t, t1: t + Math.max(beat * 4, 2), m: m, f0: 0.9, f1: 0.6 }); }
    if (tipo === 'drop') P.fx.push({ t0: t, t1: t + beat * 2, m: 'profondita', f0: 0.8, f1: 0 });
    P.fx = P.fx.filter(function (w) { return w.t1 > t - 1; }); var fxV = P.fx, evV = P.ev, stV = P.stile;
    // si tengono solo le ultime inquadrature: la pagina di liminal si rifa' piccola
    P.push(nuovo);
    while (P.length > 3) P.shift();
    P.fx = fxV; P.ev = evV; P.stile = stV;
    costruisci(P);
    segI = P.length - 2; segPrima = segI;   // il giro vede il cambio e fa la transizione
    avvisa();
  }

  /* ---------------- I SOTTOTITOLI: in basso, in ogni modo, e tradotti in tempo reale ----------------
     Ogni pannello ha i suoi: MUSICA, VOCE, VIDEO. Valgono quelli di cio' che e' in onda adesso
     (un video in onda vince; poi la voce; poi la musica).
       on        si vedono o no
       lingua    la lingua di chi parla / canta (per trascrivere)
       trad      la traduzione in tempo reale ('' = nessuna): sotto c'e' la traduzione grande, sopra l'originale piccolo
       testo     (musica) se la canzone ha il testo dentro il file, si usa quello, a tempo, invece di ascoltarla
     Da dove si ascolta: la VOCE dal microfono; la MUSICA e il VIDEO dal loro audio (il browser che lo sa fare
     trascrive direttamente il suono che esce; gli altri ascoltano dal microfono, cioe' dalle casse). */
  var SUB = { testo: '', trad: '', fino: 0, ric: null, chiave: '', lingua: 'it-IT', stato: '', seg: null, rigaOra: null };
  var CFG = { musica: { on: false, lingua: 'en-US', trad: '', testo: true }, voce: { on: false, lingua: 'it-IT', trad: '' }, video: { on: false, lingua: 'it-IT', trad: '' } };
  try { var cs = JSON.parse(localStorage.getItem('montatore-sottotitoli') || 'null'); if (cs) for (var kc in CFG) if (cs[kc]) for (var kk in cs[kc]) CFG[kc][kk] = cs[kc][kk]; } catch (e) { }
  (function () { try { if (localStorage.getItem('montatore-sub') === 'si') CFG.voce.on = true; var lv = localStorage.getItem('montatore-lingua'); if (lv && !localStorage.getItem('montatore-sottotitoli')) CFG.voce.lingua = lv; } catch (e) { } })();
  function salvaSub() { try { localStorage.setItem('montatore-sottotitoli', JSON.stringify(CFG)); } catch (e) { } }
  function subCtx() { if (SPOT && !SPOT.el.paused) return 'video'; return MODO === 'voce' ? 'voce' : 'musica'; }
  function liriche() {   // il testo della canzone, a tempo (se c'e' nel file)
    var tr = tracce[ora]; if (!tr || LIVE || !tr.an) return null;
    if (tr.liriche === undefined) {
      var R = window.Parole && tr.id3 && tr.id3.testo ? Parole.righe(tr.id3.testo) : [];
      tr.liriche = R.length ? Parole.allinea(R, tr.an.strumenti ? tr.an.strumenti.frasi : null, tr.an.dur) : null;
    }
    return tr.liriche;
  }
  // il suono da trascrivere: per la musica quello della canzone, per il video quello del video
  var destMusica = null, destVideo = null, videoCollegato = null;
  function tracciaAudio(ctx) {
    if (!audioCtx || !window.MediaStreamTrack) return null;
    try {
      if (ctx === 'musica') { if (!destMusica) { destMusica = audioCtx.createMediaStreamDestination(); gainNode.connect(destMusica); } return destMusica.stream.getAudioTracks()[0]; }
      if (ctx === 'video' && SPOT && SPOT.g) {
        if (!destVideo) destVideo = audioCtx.createMediaStreamDestination();
        if (videoCollegato !== SPOT) { if (videoCollegato && videoCollegato.g) try { videoCollegato.g.disconnect(destVideo); } catch (e) { } SPOT.g.connect(destVideo); videoCollegato = SPOT; }
        return destVideo.stream.getAudioTracks()[0];
      }
    } catch (e) { }
    return null;
  }
  var segui = window.Traduci ? new Traduci.Seguace() : null;
  function traduciOra(testo, C) {
    if (!C.trad || !segui || Traduci.breve(C.trad) === Traduci.breve(C.lingua)) { SUB.trad = ''; return; }
    var per = testo;
    segui.traduci(testo, C.lingua, C.trad, function (x, err) {
      if (err) { SUB.stato = 'la traduzione non risponde (serve internet, o Chrome con il traduttore)'; return; }
      if (SUB.testo === per || SUB.rigaOra === per) SUB.trad = x || '';
    });
  }
  function sottotitoli(o) {
    var ctx = subCtx(), C = CFG[ctx], ora2 = performance.now();
    if (!C.on) return;
    // la musica col testo nel file: la riga di adesso
    var Lr = ctx === 'musica' && C.testo !== false ? liriche() : null;
    if (Lr) {
      var t = adesso(), riga = null;
      for (var i = 0; i < Lr.length; i++) if (Lr[i].t <= t && t < Lr[i].t1 + 0.6) riga = Lr[i];
      if (!riga) return;
      if (SUB.rigaOra !== riga.r) { SUB.rigaOra = riga.r; SUB.trad = ''; traduciOra(riga.r, C); }
      return scriviSub(o, riga.r, C.trad ? SUB.trad : '', 1);
    }
    if (!SUB.testo || ora2 > SUB.fino || SUB.ctx !== ctx) return;
    scriviSub(o, SUB.testo, C.trad ? SUB.trad : '', Math.min(1, (SUB.fino - ora2) / 500));
  }
  function aCapo(o, testo, maxW, n) {
    var parole = testo.split(/\s+/), R = [], r = '';
    parole.forEach(function (p) { var prova = r ? r + ' ' + p : p; if (o.measureText(prova).width > maxW && r) { R.push(r); r = p; } else r = prova; });
    if (r) R.push(r);
    return R.slice(-n);
  }
  function scriviSub(o, orig, trad, a) {
    var k = Math.min(W, H) / 1080, maxW = W * 0.84, yb = H - (H > W ? 220 : 64) * k;
    o.save(); o.textBaseline = 'alphabetic';
    var grande = trad || orig, size = Math.round(40 * k), lh = size * 1.3;
    o.font = '400 ' + size + 'px ' + FONT;
    var R = aCapo(o, grande, maxW, 2), piccole = [];
    var sizeP = Math.round(25 * k), lhP = sizeP * 1.3;
    if (trad) { o.font = '400 ' + sizeP + 'px ' + FONT; piccole = aCapo(o, orig, maxW, 2); }
    // il fondo: un solo riquadro per tutte le righe
    o.font = '400 ' + size + 'px ' + FONT; var larga = 0; R.forEach(function (r) { larga = Math.max(larga, o.measureText(r).width); });
    o.font = '400 ' + sizeP + 'px ' + FONT; piccole.forEach(function (r) { larga = Math.max(larga, o.measureText(r).width); });
    var alto = R.length * lh + piccole.length * lhP + (piccole.length ? 6 * k : 0), y0 = yb - alto + lh * 0.25;
    o.globalAlpha = 0.72 * a; o.fillStyle = '#000'; o.fillRect((W - larga) / 2 - 16 * k, y0 - size * 0.35, larga + 32 * k, alto + size * 0.2);
    if (trad) { o.globalAlpha = 0.9 * a; o.fillStyle = '#c4211c'; o.fillRect((W - larga) / 2 - 16 * k, y0 - size * 0.35, 3 * k, alto + size * 0.2); }
    var y = y0 + sizeP * 0.6;
    o.globalAlpha = 0.75 * a; o.font = 'italic 400 ' + sizeP + 'px ' + FONT; o.fillStyle = '#aaa398';
    piccole.forEach(function (r) { o.fillText(r, (W - o.measureText(r).width) / 2, y); y += lhP; });
    if (piccole.length) y += 6 * k;
    y = y - sizeP * 0.6 + size * 0.95;
    o.globalAlpha = a; o.font = '400 ' + size + 'px ' + FONT;
    R.forEach(function (r) {
      var xx = (W - o.measureText(r).width) / 2;
      r.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        var chiave = !trad && window.Parole && Parole.chiavi(p).scene.length;
        o.fillStyle = chiave ? '#ff3b2b' : '#f4efe6'; o.fillText(p, xx, y); xx += o.measureText(p).width;
      });
      y += lh;
    });
    o.restore();
  }
  function chiamaScena(testo) {
    if (!window.Parole) return;
    var K = Parole.chiavi(testo); if (!K.scene.length) return;
    var adesso2 = M.segmento(), ok = K.scene.filter(function (n) { return acceso(n) && !(adesso2 && adesso2.n === n); }); if (!ok.length) return;
    var n = ok[Math.floor(Math.random() * Math.min(ok.length, 3))];   // le prime: quelle della parola detta
    if (LIVE) { LIVE.chiamata = { n: n, parola: K.parole[0] }; return; }
    // con una canzone: il prossimo disegno diventa quello che hai nominato
    var tr = tracce[ora]; if (!tr || !tr.piano) return;
    var P = tr.piano;
    for (var i = segI + 1; i < P.length; i++) if (P[i].k === 'S') {
      if (P[i].bloccato) return;
      P[i].n = n; P[i].parola = K.parole[0];
      if (asc(n) || asc(P[i].n)) { VisualAscii && asc(n) && VisualAscii.prepara(n); P[i].n = n; P[i].parola = K.parole[0]; avvisa(); return; }
      var kk = 0; for (var j = 0; j < i; j++) if (P[j].k === 'S' && !asc(P[j].n)) kk++;
      var sezEl = pag.children[kk]; if (sezEl) sezEl.dataset.n = n;
      avvisa(); return;
    }
  }
  M.dici = function (testo, finale) {   // quello che arriva dalla trascrizione (o da chi prova): sottotitolo + parole chiave
    var ctx = subCtx(), C = CFG[ctx];
    if (ctx === 'voce') cercaRadio(testo);
    SUB.ctx = ctx; SUB.testo = testo; SUB.fino = performance.now() + 3500;
    traduciOra(testo, C);
    if (ctx === 'video') return;   // il video parla da solo: niente disegni chiamati
    if (finale) { var trq = M.traccia(); if (trq) { trq.testo = trq.testo || []; trq.testo.push({ t: adesso(), r: testo }); } }
    chiamaScena(finale ? testo : (testo.split(/\s+/).slice(-1)[0] || ''));
  };
  // le impostazioni di un pannello: M.sub('musica') le legge, M.sub('musica', {on: true, trad: 'it'}) le cambia
  M.sub = function (ctx, v) {
    var C = CFG[ctx]; if (!C) return null;
    if (v) { for (var q in v) C[q] = v[q]; salvaSub(); if (C.trad && window.Traduci) Traduci.prepara(C.lingua, C.trad); SUB.trad = ''; SUB.rigaOra = null; controllaAscolto(); }
    return C;
  };
  M.subStato = function () {
    var ctx = subCtx(), C = CFG[ctx], Lr = ctx === 'musica' && C.testo !== false ? liriche() : null;
    return { ctx: ctx, on: C.on, ascolta: !!SUB.ric, fonte: Lr ? 'testo' : SUB.fonte || '', stato: SUB.stato, testo: SUB.testo, trad: SUB.trad };
  };
  // compatibilita': la vecchia casella dei sottotitoli della voce
  M.sottotitoli = function (on, lingua) { M.sub('voce', { on: !!on, lingua: lingua || CFG.voce.lingua }); return true; };
  M.parole = function () { controllaAscolto(); return true; };
  /* chi ascolta: un solo riconoscimento alla volta. Si (ri)accende quando serve, con la lingua e il suono giusti:
     nella VOCE sempre (le parole chiamano i disegni e le gif), altrove solo coi sottotitoli accesi */
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  function controllaAscolto() {
    var ctx = subCtx(), C = CFG[ctx], serve = C.on || MODO === 'voce';
    if (ctx === 'musica' && C.on && C.testo !== false && liriche() && MODO !== 'voce') serve = false;   // c'e' il testo nel file
    if (ctx === 'musica' && MODO !== 'voce' && !LIVE && au.paused) serve = false;   // la canzone e' ferma: niente da ascoltare
    if (!Rec) { if (serve) SUB.stato = 'questo browser non sa trascrivere: usa Chrome o Edge'; return; }
    var lingua = C.lingua || 'it-IT', chiave = serve ? ctx + '|' + lingua + '|' + (ctx === 'video' && SPOT ? SPOT.id : '') : '';
    if (chiave === SUB.chiave && (!serve || SUB.ric)) return;
    SUB.chiave = chiave;
    if (SUB.ric) { var vec = SUB.ric; SUB.ric = null; vec.onend = null; vec.onresult = null; try { vec.abort(); } catch (e) { } }
    if (!serve) { SUB.fonte = ''; return; }
    var ric = new Rec(); ric.continuous = true; ric.interimResults = true; ric.lang = lingua;
    ric.onresult = function (e) {
      if (SUB.ric !== ric) return;
      var testo = '', fin = '';
      for (var i = e.resultIndex; i < e.results.length; i++) { var x = e.results[i][0].transcript; testo += x; if (e.results[i].isFinal) fin += x; }
      testo = testo.trim(); if (!testo) return;
      M.dici(fin.trim() ? fin.trim() : testo, !!fin.trim());
    };
    ric.onerror = function (e) {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') SUB.stato = 'il browser non mi lascia ascoltare (permesso del microfono)';
      else if (e.error === 'network') SUB.stato = 'la trascrizione ha bisogno di internet';
    };
    ric.onend = function () { if (SUB.ric === ric) setTimeout(function () { if (SUB.ric !== ric) return; try { avvia(); } catch (er) { } }, 250); };   // Chrome si ferma dopo un silenzio: si riparte
    function avvia() {
      var tr = ctx === 'voce' ? null : tracciaAudio(ctx);
      if (tr) { try { ric.start(tr); SUB.fonte = ctx === 'video' ? 'l\'audio del video' : 'l\'audio della canzone'; return; } catch (er) { } }
      ric.start(); SUB.fonte = ctx === 'voce' ? 'il microfono' : 'il microfono (le casse)';
    }
    SUB.ric = ric; SUB.stato = '';
    try { avvia(); } catch (e) { }
  }
  setInterval(controllaAscolto, 600);

  /* ---------------- per la timeline, i progetti, l'esportazione ---------------- */
  var ascoltatori = [];
  function avvisa() { ascoltatori.forEach(function (f) { try { f(); } catch (e) { } }); }
  M.ascolta = function (f) { ascoltatori.push(f); };
  M.traccia = function () { return LIVE ? LIVE.tr : (tracce[ora] || null); };
  M.tempoOra = function () { return adesso(); };
  M.vai = function (t) { if (!tracce[ora]) return; au.currentTime = Math.max(0, t); segI = 0; segPrima = -1; trans = null; };
  M.ricostruisci = function () { var tr = tracce[ora]; if (!tr) return; costruisci(tr.piano); segI = 0; segPrima = -1; trans = null; info(); avvisa(); };
  M.ripianifica = function () { var tr = tracce[ora]; if (!tr) return; tr.piano = ripianifica(tr); M.ricostruisci(); };
  M.rigeneraTutto = function () { var tr = tracce[ora]; if (!tr) return; tr.piano = pianifica(tr.an, tr); M.ricostruisci(); };
  M.testo = function (grezzo) { var tr = tracce[ora]; if (!tr) return; tr.testoGrezzo = grezzo; allineaTesto(tr); tr.piano = ripianifica(tr); M.ricostruisci(); };
  M.mostraTesto = function (v) { if (v != null) { MOSTRA_TESTO = !!v; try { localStorage.setItem('montatore-testo', v ? 'si' : 'no'); } catch (e) { } } return MOSTRA_TESTO; };

  /* ---------------- IN DIRETTA: una visual scelta a mano va in onda adesso ----------------
     mandaInOnda(n): taglia subito su quella visual (n = 'radio' per la bocca di Radio KaOsS).
     Con una canzone il taglio entra nel montaggio (si vede nella timeline); dal vivo e in VOCE taglia la regia live.
     tieni(n): la tiene in onda finche' non la liberi (la regia non taglia piu' su altre visual). tieni(null): torna alla regia. */
  var TIENI = null;
  function pianoOra() { var tr = M.traccia(); return tr && tr.piano ? tr.piano : null; }
  M.visualOra = function () { var P = pianoOra(); if (!P || !P.length) return null; var s = P[Math.min(segI, P.length - 1)]; return !s ? null : s.k === 'S' ? s.n : s.k === 'V' ? 'radio' : null; };
  M.mandaInOnda = function (n) {
    if (!n) return false;
    var k = n === 'radio' ? 'V' : 'S';
    if (k === 'S' && asc(n)) VisualAscii.prepara(n);
    if (LIVE) {
      var PL = LIVE.tr.piano, g = PL[PL.length - 1], tl = adesso();
      if (g && g.k === k && g.n === n) return true;
      taglioLive(tl, k, k === 'S' ? n : null, LIVE.tipo || (LIVE.soloRadio ? 'rit' : 'strofa'));
      return true;
    }
    var P = pianoOra(); if (!P || !P.length) return false;
    var t = adesso(), i = 0;
    while (i + 1 < P.length && P[i + 1].t0 <= t) i++;
    var s = P[i];
    if (s.k === k && s.n === n) return true;
    if (t - s.t0 < 0.15) { s.k = k; if (k === 'S') s.n = n; else delete s.n; s.cue = s.cue || []; s.manuale = true; }
    else {
      var nuovo = {}; for (var q in s) if (q !== 'top' && q !== 'fatte') nuovo[q] = s[q];
      nuovo.t0 = t; nuovo.k = k; if (k === 'S') nuovo.n = n; else delete nuovo.n;
      nuovo.cue = []; nuovo.tessere = true; nuovo.mosh = false; nuovo.manuale = true;
      s.t1 = t; P.splice(i + 1, 0, nuovo);
      i++;
    }
    // quella scelta a mano resta in onda almeno un poco (8 secondi, o fino alla fine dell'inquadratura se e' piu' lunga):
    // le inquadrature che cadevano in mezzo si accorciano o spariscono
    var sc = P[i], fino = Math.max(sc.t1, t + 8);
    while (P[i + 1] && P[i + 1].t1 <= fino) P.splice(i + 1, 1);
    if (P[i + 1] && P[i + 1].t0 < fino) P[i + 1].t0 = fino;
    sc.t1 = P[i + 1] ? P[i + 1].t0 : Math.max(sc.t1, fino);
    if (sc.atteso) sc.atteso = Math.min(sc.atteso, sc.t1 - sc.t0);
    if (TIENI) tieniAvanti(P, t);
    costruisci(P); segI = 0; segPrima = -1; trans = null; avvisa();
    return true;
  };
  function tieniAvanti(P, t) {   // con una canzone: le inquadrature che vengono dopo diventano tutte quella tenuta
    P.forEach(function (x) {
      if (x.t0 <= t + 0.05 || (x.k !== 'S' && x.k !== 'V')) return;
      if (x.tenuta == null) x.tenuta = { k: x.k, n: x.n };
      x.k = TIENI === 'radio' ? 'V' : 'S'; if (x.k === 'S') x.n = TIENI; else delete x.n; x.cue = x.cue || [];
    });
  }
  M.tieni = function (n) {
    if (n === undefined) return TIENI;
    TIENI = n || null;
    var P = pianoOra();
    if (TIENI) { M.mandaInOnda(TIENI); return TIENI; }
    // liberata: con una canzone tornano le visual che aveva scelto la regia
    if (P && !LIVE) {
      var t = adesso(), cambiate = false;
      P.forEach(function (x) { if (x.tenuta) { if (x.t0 > t + 0.05) { x.k = x.tenuta.k; if (x.tenuta.n != null) x.n = x.tenuta.n; else delete x.n; cambiate = true; } delete x.tenuta; } });
      if (cambiate) { costruisci(P); segI = 0; segPrima = -1; trans = null; }
    } else if (LIVE && LIVE.soloRadio) taglioLive(adesso(), 'V', null, 'rit');   // in VOCE: torna la bocca
    avvisa();
    return null;
  };
  M.disegni = function () { return DISEGNI; };
  function rifai() { tracce.forEach(function (tr) { if (tr.an) tr.piano = ripianifica(tr); }); if (tracce[ora]) { costruisci(tracce[ora].piano); segI = 0; segPrima = -1; info(); avvisa(); } }
  M.acceso = acceso;
  M.accendi = function (k, v) { SCELTI[k] = !!v; try { localStorage.setItem('montatore-disegni', JSON.stringify(SCELTI)); } catch (e) { } rifai(); };
  M.accendiTanti = function (chiavi, v) { chiavi.forEach(function (k) { SCELTI[k] = !!v; }); try { localStorage.setItem('montatore-disegni', JSON.stringify(SCELTI)); } catch (e) { } rifai(); };
  M.intensita = function (m, v) { if (v != null) { INT[m] = v; try { localStorage.setItem('montatore-intensita', JSON.stringify(INT)); } catch (e) { } } return INT[m] == null ? 1 : INT[m]; };
  M.DESCR_FX = DESCR_FX; M.RADIO = RADIO;
  M.fxLive = function (m, v) { if (m == null) return LIVEFX; if (v != null) { if (v <= 0) delete LIVEFX[m]; else LIVEFX[m] = Math.min(1.5, v); } return LIVEFX[m] || 0; };
  M.fxLiveSpegni = function () { LIVEFX = {}; };
  M.fxAutoSpento = function (v) { if (v != null) AUTO_SPENTO = !!v; return AUTO_SPENTO; };
  M.segmento = function () { var tr = M.traccia(); return tr && tr.piano ? tr.piano[Math.min(segI, tr.piano.length - 1)] : null; };
  M.fx = function () { var tr = M.traccia(); return tr && tr.piano && tr.piano[segI] ? forzeEffetti(tr.piano, tr.piano[segI], adesso()) : {}; };
  M.FIGURE = FIGURE; M.NOMI_FX = NOMI_FX; M.MODI = MODI; M.STILI = STILI;
  M.nomeDisegno = function (n) { var d = DISEGNI.filter(function (x) { return x.n === n; })[0]; return d ? d.nome : n; };
  M.stile = function (k) { if (k != null) { var sel = $('stile'); if (sel) { sel.value = k; sel.onchange(); } } return STILE_SCELTO; };
  M.tela = out;
  M.audio = au;
  M.esportazione = {   // l'esportazione ripara il montaggio dall'inizio, come se il pezzo partisse adesso
    riparti: function () { var tr = tracce[ora]; if (!tr) return; costruisci(tr.piano); segI = 0; segPrima = -1; trans = null; lampo = -9; cambio = -9; evI = 0; if (EF) EF.dimentica(); },
    misure: function () { return [W, H]; }
  };
  M.prova = function (modo, e) { tlx.fillStyle = '#000'; tlx.fillRect(0, 0, W, H); scomponi(tlx, fr, modo, e, 1.3); o.drawImage(tl, 0, 0); };   // per guardare un modo da solo
  requestAnimationFrame(giro);
})();
