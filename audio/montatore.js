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
  })();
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
    quieto:   { nome: 'quieto', tagli: [8, 8], radio: 'mai', modi: ['onda', 'pioggia', 'pixel', 'dissolvi', 'specchio'], ev: 0.4, amp: 0.65, discesa: 0.75, cambi: ['pioggia', 'onda', 'dissolvi'], lento: 2, guasto: 0.3, pompa: 0.3, note: 1.4, lampo: 0.35, umori: { calmo: 4, inquieto: 1.5, violento: 0.3 }, fx: { feedback: 1, datamosh: 0.25, slitscan: 0.8, profondita: 0.5 } },
    melodico: { nome: 'melodico', tagli: [4, 8], radio: 'drop', modi: ['onda', 'vortice', 'pioggia', 'dissolvi', 'specchio'], ev: 0.6, amp: 0.75, discesa: 0.55, cambi: ['onda', 'vortice', 'dissolvi', 'specchio'], lento: 1.4, guasto: 0.5, pompa: 0.6, note: 1.6, lampo: 0.6, umori: { calmo: 2.5, inquieto: 2, violento: 0.6 }, fx: { feedback: 0.9, datamosh: 0.35, slitscan: 1, profondita: 0.6 } },
    groove:   { nome: 'groove', tagli: [2, 4], radio: 'tutto', modi: ['fette', 'battuta', 'mosaico', 'blocchi'], ev: 1, amp: 0.9, discesa: 0.4, cambi: ['fette', 'battuta', 'blocchi'], lento: 1, guasto: 0.8, pompa: 1, note: 1, lampo: 0.8, rullante: true, umori: { calmo: 1, inquieto: 2, violento: 1.3 }, fx: { feedback: 0.6, datamosh: 0.9, slitscan: 0.8, profondita: 0.6 } },
    dritto:   { nome: 'dritto', tagli: [2, 4], radio: 'drop', modi: ['mosaico', 'battuta', 'blocchi', 'pixel', 'strisce'], ev: 1.2, amp: 0.8, discesa: 0.35, cambi: ['mosaico', 'strisce', 'battuta'], lento: 1, guasto: 0.8, pompa: 1.5, note: 0.8, lampo: 1, cassa: true, umori: { calmo: 0.7, inquieto: 2, violento: 1.5 }, fx: { feedback: 1, datamosh: 0.5, slitscan: 0.6, profondita: 1 } },
    veloce:   { nome: 'veloce', tagli: [1, 2], radio: 'tutto', modi: ['fette', 'strisce', 'battuta', 'esplodi', 'zoom'], ev: 1.5, amp: 1, discesa: 0.15, cambi: ['fette', 'esplodi', 'zoom', 'strisce'], lento: 0.7, guasto: 1, pompa: 1.1, note: 0.8, lampo: 1, cassa: true, umori: { calmo: 0.5, inquieto: 1.5, violento: 2.5 }, fx: { feedback: 0.5, datamosh: 1, slitscan: 0.7, profondita: 0.8 } },
    pesante:  { nome: 'pesante', tagli: [2, 4], radio: 'tutto', modi: ['esplodi', 'vortice', 'risucchio', 'zoom', 'blocchi', 'fette'], ev: 1, amp: 1.05, discesa: 0.45, cambi: ['esplodi', 'vortice', 'risucchio', 'zoom'], lento: 1, guasto: 1.2, pompa: 1, note: 1, lampo: 1, umori: { calmo: 0.4, inquieto: 1.5, violento: 3 }, fx: { feedback: 0.8, datamosh: 1, slitscan: 0.8, profondita: 1 } }
  };
  var STILE_SCELTO = 'auto';
  try { STILE_SCELTO = localStorage.getItem('montatore-stile') || 'auto'; } catch (e) { }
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
        lista.forEach(function (n) { var w = ST.umori[umoreDi[n]] || 1, c = Math.max(1, Math.round(w)); for (var r = 0; r < c; r++) sacco.push(n); });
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
    segs[segs.length - 1].t1 = A.dur + 5;
    var giroT = giroModi(ST.cambi, 8.1);
    // i cambi: una parte scendendo nella pagina, il resto smontando il disegno e rimontando il nuovo (dipende dallo stile)
    segs.forEach(function (g2, i) {
      var pv = segs[i - 1]; if (!pv) return;
      var forte = g2.tipo === 'drop' || g2.tipo === 'rit' || g2.tipo === 'build';
      g2.tessere = (pv.k !== g2.k) || (forte && ST.nome !== 'quieto') || (g2.k === 'S' && caso(i * 9.7) > ST.discesa);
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
    FW.sort(function (a, b) { return a.t0 - b.t0; });
    return FW;
  }
  var NOMI_FX = ['feedback', 'datamosh', 'slitscan', 'profondita'];
  function forzeEffetti(P, s, t) {
    var R = {}, ST = P.stile || STILI.pesante;
    if (s.fx && s.fx !== 'auto') { if (s.fx !== 'nessuno' && acceso('fx:' + s.fx)) R[s.fx] = 0.75; return R; }   // scelto a mano nella timeline
    (P.fx || []).forEach(function (w) {
      if (t < w.t0 || t >= w.t1 || !acceso('fx:' + w.m)) return;
      var f = (w.f0 + (w.f1 - w.f0) * (t - w.t0) / (w.t1 - w.t0)) * (ST.fx ? ST.fx[w.m] : 1);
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
      var k0 = Math.ceil((s.t0 - A.t0) / beat - 1e-6);
      for (var k = k0; A.t0 + k * beat < s.t1 - 0.05; k++) {
        var tb = A.t0 + k * beat, giu = k % 4 === 0, en = s.energia || 0.5, c = forza(tb), r = rull(tb);
        if (s.tipo === 'drop') {
          if (k === k0) continue;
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
    if (tr.testoGrezzo == null) tr.testoGrezzo = (tr.id3 && tr.id3.testo) || '';
    allineaTesto(tr);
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
    Array.prototype.forEach.call(files, function (fl) {
      if (!/^audio\//.test(fl.type) && !/\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(fl.name)) return;
      var tr = { nome: fl.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(fl), an: null, piano: null };
      tracce.push(tr);
      stato.textContent = 'ascolto ' + tr.nome + '…';
      fl.arrayBuffer().then(function (ab) {
        try { tr.id3 = Parole.leggiID3(ab.slice(0, Math.min(ab.byteLength, 4e6))); } catch (e) { tr.id3 = null; }   // il testo dentro il file
        return new Promise(function (ok, ko) { audioCtx.decodeAudioData(ab, ok, ko); });
      }).then(function (buf) {
        setTimeout(function () { preparaTraccia(tr, buf); lista(); if (ora < 0) scegli(tracce.indexOf(tr), false); else info(); }, 20);
      }).catch(function () { stato.textContent = tr.nome + ': non riesco a leggerla'; tracce.splice(tracce.indexOf(tr), 1); lista(); });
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
    bPlay.disabled = false; bRec.disabled = false; $('vuoto').style.display = 'none';
    if (suona) { avviaAudio(); au.play(); }
  }
  // per chi registra fuori dal browser: una traccia gia' decodificata
  M.carica = function (nome, buf) { var tr = { nome: nome, url: null, an: null, piano: null }; preparaTraccia(tr, buf); tracce.push(tr); scegli(tracce.length - 1, false); return tr; };
  au.addEventListener('play', function () { bPlay.textContent = 'pausa'; });
  au.addEventListener('pause', function () { bPlay.textContent = 'play'; });
  au.addEventListener('ended', function () {
    if (REC) { REC.stop(); return; }
    if (ora + 1 < tracce.length && tracce[ora + 1].an) scegli(ora + 1, true);
  });
  bPlay.onclick = function () { avviaAudio(); if (au.paused) au.play(); else au.pause(); };
  $('file').addEventListener('change', function (e) { aggiungi(e.target.files); e.target.value = ''; });
  addEventListener('dragover', function (e) { e.preventDefault(); });
  addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files) aggiungi(e.dataTransfer.files); });
  $('pieno').onclick = function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  };
  document.addEventListener('fullscreenchange', function () { document.body.classList.toggle('pieno', !!document.fullscreenElement); });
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
    var box = $('lista');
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
    $('disegni').onclick = function () { box.classList.toggle('on'); };
  })();

  /* ---------------- ● rec ---------------- */
  var REC = null, pezzi = [];
  bRec.onclick = function () {
    if (REC) { REC.stop(); return; }
    var tr = tracce[ora]; if (!tr || !window.MediaRecorder) { stato.textContent = 'questo browser non sa registrare'; return; }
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
    au.currentTime = 0; segI = 0; segPrima = -1; costruisci(tr.piano);
    REC.start(1000); au.play();
    bRec.classList.add('on'); bRec.textContent = '■ stop';
  };

  /* ---------------- 3 · il montaggio ---------------- */
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var fr, fx, tin, tx, mezzo, mz, tl, tlx, vec, vx, righe, EF;
  var trans = null, evI = 0, fxI = 0;
  function creaTele() {   // le tele di lavoro, alla grandezza del formato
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
  function resetVolto() { V.trasm.nome = null; V.cam.Z = 1; V.EYE.split = 0; V.EYE.target = 1; V.EYE.tx = V.EYE.ty = V.EYE.px = V.EYE.py = 0; V.salta('canta'); }
  function cueVolto(c) {
    if (c.c === 'fig') { V.passa(V.trasm.nome, c.f, c.eff || 'esplode'); V.fase.dura = 0.6; }
    else if (c.c === 'bocca') { V.passa(V.trasm.nome, null, 'risucchio'); V.fase.dura = 0.8; }
    else if (c.c === 'apre') { if (V.fase.nome === 'canta' || V.fase.nome === 'figura') { V.trasm.nome = null; V.salta('apre'); } }
  }
  function val(arr, fi) { return arr[fi] || 0; }

  function giro() {
    requestAnimationFrame(giro);
    var tr = tracce[ora];
    if (!tr || !tr.piano) { o.fillStyle = '#000'; o.fillRect(0, 0, W, H); o.drawImage(righe, 0, 0); return; }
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
      if (segPrima >= 0 && s.tessere && !s.mosh && segI === segPrima + 1) { vx.drawImage(fr, 0, 0); trans = { t0: t, d: Math.max(0.25, Math.min(A.beat * (s.tipo === 'strofa' || s.tipo === 'break' ? 2 : 1), (s.t1 - s.t0) * 0.45)), m: s.modoT, seme: segI * 7.7 }; }
      else trans = null;
      segPrima = segI;
    }
    gast = 0.08 + 0.5 * Fx.cassa + 0.6 * rotto + 0.4 * Fx.tens + (s.tipo === 'break' ? -0.05 : 0);
    vbox.style.display = s.k === 'V' ? 'block' : 'none';
    L.classList.toggle('lm-fuori', s.k !== 'S');
    if (s.k === 'V') { while (s.fatte < s.cue.length && s.cue[s.fatte].t <= t) cueVolto(s.cue[s.fatte++]); var fn = V.fase.nome; if (fn === 'canta' || fn === 'figura' || fn === 'occhio') V.fase.dura = 999; }
    if (s.k === 'S' && ST) {
      // la pagina: la scena avanza; se prima c'era un altro disegno si scende di uno schermo (piu' svelti nel build e nel drop)
      var svelto = s.tipo === 'build' || s.tipo === 'drop', disc = prev && prev.k === 'S' && !s.tessere ? Math.min(svelto ? A.beat * 0.5 : Math.max(0.35, A.beat), (s.t1 - s.t0) * 0.3) : 0, giroY = HSEZ - H, Y;
      var lento = (s.tipo === 'break' ? 0.5 : 1) / (STL.lento || 1);
      if (t < s.t0 + disc) { var q = (t - s.t0) / disc; q = q * q * (3 - 2 * q); Y = s.top - H * (1 - q); }
      else Y = s.top + cl((t - s.t0 - disc) / Math.max(0.1, s.t1 - s.t0 - disc)) * giroY * lento;
      Y += Fx.cassa * 5;
      pag.style.transform = 'translateY(' + (-Y).toFixed(2) + 'px)';
    }

    /* il fotogramma pulito: lo zoom (la cassa pompa, il basso allarga, il build stringe), la scossa */
    var z = 1 + (0.035 * Fx.cassa + 0.025 * Fx.bassi) * STL.pompa + (s.tipo === 'build' ? 0.18 * Fx.tens : 0) + (t - lampo < 0.5 ? 0.25 * (1 - (t - lampo) / 0.5) : 0);
    var sx = (caso(fi * 1.3) - 0.5) * 14 * Fx.cassa + (caso(fi * 2.1) - 0.5) * 30 * rotto * Fx.rullante, sy = (caso(fi * 3.7) - 0.5) * 10 * Fx.cassa;
    fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over'; if (FILTRO) fx.filter = 'none';
    fx.fillStyle = '#000'; fx.fillRect(0, 0, W, H);
    var src = s.k === 'S' ? stc : s.k === 'V' ? $('rk-volto') : null;
    if (src && src.width) {
      var dw = W * z, dh = H * z, dx = (W - dw) / 2 + sx, dy = (H - dh) / 2 + sy;
      fx.drawImage(src, dx, dy, dw, dh);
      if (s.k === 'V') { fx.globalCompositeOperation = 'screen'; fx.globalAlpha = 0.45; fx.drawImage(src, dx, dy, dw, dh); fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over'; }   // la radio un poco piu' accesa
      if (s.k === 'S' && FILTRO) {   // il bagliore del fosforo, come nel sito
        mz.clearRect(0, 0, W / 2, H / 2); mz.drawImage(src, 0, 0, W / 2, H / 2);
        fx.globalCompositeOperation = 'screen'; fx.globalAlpha = 0.5 + 0.3 * Fx.bassi; fx.filter = 'blur(3px) brightness(1.8) saturate(1.4)';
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
      var FW = forzeEffetti(P, s, t);
      if (FW.profondita) EF.profondita(o, out, FW.profondita, Fx, t);
      if (FW.slitscan) EF.slitscan(o, FW.slitscan * (0.7 + 0.3 * Fx.voce), Fx, t, Math.floor((t - A.t0) / (A.beat * 4)));
      if (FW.datamosh) EF.datamosh(o, FW.datamosh, Fx, t, Math.floor(t * 12));
      if (FW.feedback) EF.feedback(o, FW.feedback * (0.8 + 0.4 * Fx.synth), Fx, t);
      EF.ricorda(out);
    }
    o.drawImage(righe, 0, 0);
    // gli alti: la grana e le righe che sfarfallano
    o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.025 + 0.07 * Fx.alti; o.drawImage(grane[fi % 4], 0, 0, W, H); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
    if (Fx.alti > 0.5) { for (var hl = 0; hl < 3; hl++) { o.fillStyle = 'rgba(255,255,255,' + (0.08 * Fx.alti).toFixed(2) + ')'; o.fillRect(0, caso(fi * 1.7 + hl) * H, W, 1); } }
    barra(t, tr.nome, s.tipo, Fx);
    if (MOSTRA_TESTO && tr.testo && tr.testo.length && window.Parole) Parole.disegna(o, W, H, t, tr.testo);
    var buio = Math.max(t < 0.8 ? 1 - t / 0.8 : 0, t > A.dur - 2 ? (t - (A.dur - 2)) / 2 : 0);
    if (buio > 0) { o.fillStyle = 'rgba(0,0,0,' + Math.min(1, buio) + ')'; o.fillRect(0, 0, W, H); }
    if (M.sopra) M.sopra(o, t, Fx, s);   // chi registra puo' aggiungere il suo (il testo della canzone)
  }
  /* ---------------- per la timeline, i progetti, l'esportazione ---------------- */
  var ascoltatori = [];
  function avvisa() { ascoltatori.forEach(function (f) { try { f(); } catch (e) { } }); }
  M.ascolta = function (f) { ascoltatori.push(f); };
  M.traccia = function () { return tracce[ora] || null; };
  M.tempoOra = function () { return adesso(); };
  M.vai = function (t) { if (!tracce[ora]) return; au.currentTime = Math.max(0, t); segI = 0; segPrima = -1; trans = null; };
  M.ricostruisci = function () { var tr = tracce[ora]; if (!tr) return; costruisci(tr.piano); segI = 0; segPrima = -1; trans = null; info(); avvisa(); };
  M.ripianifica = function () { var tr = tracce[ora]; if (!tr) return; tr.piano = ripianifica(tr); M.ricostruisci(); };
  M.rigeneraTutto = function () { var tr = tracce[ora]; if (!tr) return; tr.piano = pianifica(tr.an, tr); M.ricostruisci(); };
  M.testo = function (grezzo) { var tr = tracce[ora]; if (!tr) return; tr.testoGrezzo = grezzo; allineaTesto(tr); tr.piano = ripianifica(tr); M.ricostruisci(); };
  M.mostraTesto = function (v) { if (v != null) { MOSTRA_TESTO = !!v; try { localStorage.setItem('montatore-testo', v ? 'si' : 'no'); } catch (e) { } } return MOSTRA_TESTO; };
  M.disegni = function () { return DISEGNI; };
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
