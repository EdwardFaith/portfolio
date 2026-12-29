// ============================================================
// main.js — GODKILLER: LA FORNACE.
// Il ciclo, la camera, il disegno (dal motore di GODKILLER II),
// e la guerra a contratto: la nave, i contratti, la missione,
// il debriefing, i fronti, il finale. E l'Occhio, che guarda.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, TILE = GK.gen.TILE, W = GK.weapons, E = GK.enemy, FX = GK.fx, ST = GK.storia, L = GK.loadout, NV = GK.nave;
  var VIEW_W = 800, VIEW_H = 450, STEP = 1 / 60;
  var SAVE_KEY = 'godkiller-fornace-v3';
  var dentro = window.self !== window.top;

  var canvas, ctx, stage, input, audio, scene, sopra, lights, post, Q = 1;
  var LUCE = GK.luce;   // la luce vera (luce.js); se non parte, si torna a lighting.js + post.js
  var touch = (function () {
    try {
      if (/[?&]touch=1\b/.test(location.search)) return true;
      if (matchMedia('(pointer: fine)').matches) return false;
      if (matchMedia('(pointer: coarse)').matches) return true;
    } catch (e) { }
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  })();
  // sul telefono il disegno si alleggerisce (niente sfocature a ogni fotogramma)
  GK.leggero = touch;

  // ------------------------------------------------ diagnosi
  // si segna in che punto è il gioco; se la pagina si chiude da sola
  // (crash) il segno resta, e al rientro si legge dove si era fermato.
  // Uscendo normalmente (pagehide) il segno si cancella.
  var DIAG = 'gk_diag';
  function diag(s) { try { sessionStorage.setItem(DIAG, s); } catch (e) { } }
  function avviso(t) {
    var d = document.getElementById('gk-diag');
    if (!d) {
      d = document.createElement('div');
      d.id = 'gk-diag';
      d.style.cssText = 'position:fixed;left:6px;right:6px;top:6px;z-index:99999;padding:8px 10px;' +
        'background:rgba(20,0,0,.92);border:1px solid #c4211c;color:#ffd0c8;font:12px/1.35 monospace;' +
        'white-space:pre-wrap;word-break:break-word;';
      d.title = 'tocca per chiudere';
      d.addEventListener('click', function () { d.remove(); });
      document.body.appendChild(d);
    }
    d.textContent = t + '\n(tocca per chiudere)';
  }
  (function () {
    var prima = null;
    try { prima = sessionStorage.getItem(DIAG); } catch (e) { }
    if (prima && prima !== 'ok') {
      window.addEventListener('load', function () {
        avviso('L\'ULTIMA VOLTA IL GIOCO SI È CHIUSO QUI: ' + prima +
          '\n' + (touch ? 'telefono/tablet' : 'computer') + ' · ' + navigator.userAgent);
      });
    }
    diag('ok');
    window.addEventListener('pagehide', function () { diag('ok'); });
    window.addEventListener('error', function (e) {
      var m = 'ERRORE: ' + (e && e.message) + (e && e.filename ? ' · ' + e.filename.split('/').pop() + ':' + e.lineno : '');
      diag(m);
      avviso(m);
    });
    window.addEventListener('unhandledrejection', function (e) {
      var r = e && e.reason;
      if (r && r.name === 'NotAllowedError') return;   // l'audio che aspetta un tocco: normale
      var m = 'ERRORE: ' + (r && r.message ? r.message : String(r));
      diag(m);
    });
  })();
  var diagFr = 0;

  var S = {
    mode: 'titolo', world: null, terrain: null, level: null, camp: null, run: null,
    cam: { x: 0, y: 0 }, time: 0, acc: 0, last: 0,
    paused: false, nota: false, coda: [], timers: [],
    gl: { spike: 0, pow: 0, next: 3 },
    toastT: 0, toast: '', prompt: '', prevAlert: false, slow: 0,
    opts: { musica: true, effetti: true, sangue: true },
    fronteT: 0, fineT: 0,
  };

  // =========================================================== salvataggi
  function leggiSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
  function scriviSave(o) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (e) { } }
  function leggiOpts() { try { var o = JSON.parse(localStorage.getItem(SAVE_KEY + '-opts') || 'null'); if (o) S.opts = o; } catch (e) { } }
  function scriviOpts() { try { localStorage.setItem(SAVE_KEY + '-opts', JSON.stringify(S.opts)); } catch (e) { } }
  function nuovoCamp() {
    return {
      v: 3, crediti: 0, fatti: {},
      perks: { cyber: 1, stop: 0, blink: 0, dance: 0, occhio: 0, super: 0 },
      armi: { knife: true }, arma: 'knife', tute: { standard: true }, tuta: 'standard',
      scorte: { razioni: 0, piastre: 0, cuore: 0, caricatore: 0 },
      contatti: ['direttore', 'nave'], visti: {}, morti: {}, ultima: null, fronteVisto: 0,
      stats: { uccisi: 0, esecuzioni: 0, allarmi: 0, cadute: 0, tempo: 0 },
      finito: false, impieghi: 0, impiego: null,
    };
  }
  // un salvataggio vecchio o rotto non deve rompere il gioco: si riempiono i buchi
  function sistema(sv) {
    var c = nuovoCamp();
    if (!sv || sv.v !== 3) return null;
    for (var k in c) if (sv[k] != null && typeof sv[k] === typeof c[k]) c[k] = sv[k];
    ['perks', 'scorte', 'stats'].forEach(function (k) { var base = nuovoCamp()[k]; for (var q in base) if (typeof c[k][q] !== 'number') c[k][q] = base[q]; });
    if (!c.armi[c.arma]) c.arma = 'knife';
    if (!c.tute[c.tuta] || !L.SUITS[c.tuta]) c.tuta = 'standard';
    return c;
  }
  function salva() { if (!S.camp) return; S.camp.fronte = ST.fronteAttuale(S.camp.fatti); scriviSave(S.camp); }

  // =========================================================== avvio
  function boot() {
    canvas = document.getElementById('game');
    stage = document.getElementById('stage');
    ctx = canvas.getContext('2d');
    if (touch) document.body.classList.add('touch');
    if (LUCE) LUCE.init(document.getElementById('luce'));

    input = new GK.Input();
    input.view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
    input.attach(canvas);
    audio = new GK.Audio2();
    GK.codec.init(audio);
    NV.init(audio, {
      camp: function () { return S.camp; }, salva: salva, opts: function () { return S.opts; }, dentro: function () { return dentro; },
      chiama: function (id) { chiamaNave(id); }, rivedi: function () { if (S.camp.ultima) scena(S.camp.ultima); else scena('benvenuto'); },
    });

    leggiOpts();
    applicaOpzioni();
    window.addEventListener('resize', resize);
    resize();
    collegaBottoni();
    alTitolo();

    function unlock() { audio.unlock(); applicaOpzioni(); }
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    // per le prove: lo stato, e partire dritti in un contratto
    GK.stato = function () { return S; };
    GK.parti = function (id) { if (!S.camp) S.camp = nuovoCamp(); parti(id); };
    window.__gkCentro = function () {
      var w = S.world; if (!w || S.mode !== 'gioco') return null;
      var p = w.player, r = canvas.getBoundingClientRect();
      return { x: r.left + (p.x - S.cam.x) / VIEW_W * r.width, y: r.top + (p.y - S.cam.y) / VIEW_H * r.height };
    };
    montaTouch();
    if (/[?&]da=museo\b/.test(location.search)) {
      var ts = document.getElementById('tosite');
      ts.href = '../museo.html?stanza=ministero&x=1340';
      ts.innerHTML = '&larr; IL MINISTERO DELLA CARNE';
    }
    document.getElementById('pa-esci').style.display = dentro ? '' : 'none';
    document.getElementById('fi-esci').style.display = dentro ? '' : 'none';
    requestAnimationFrame(frame);
  }

  /* se la macchina non ce la fa si scende di un gradino; se scendere non
     serve (uno schermo bloccato a trenta) si torna su e basta */
  var fino = 1, lento = 0, passoM = 16, primaM = 0;
  function misuraPasso(ms) {
    if (ms > 200 || document.hidden || primaM < 0 || S.mode !== 'gioco') return;
    passoM += (ms - passoM) * 0.03;
    lento = Math.max(0, lento + (ms > 24 ? 1 : -0.6));
    if (lento < 100 || fino <= 0.62) return;
    lento = 0;
    if (primaM && passoM > primaM * 0.88) { fino = Math.min(1, fino / 0.8); primaM = -1; }
    else { primaM = passoM; fino = Math.max(0.6, fino * 0.8); }
    resize();
  }
  function resize() {
    var aw = window.innerWidth, ah = window.innerHeight;
    var w = Math.min(aw, ah * (VIEW_W / VIEW_H)), h = w * (VIEW_H / VIEW_W);
    stage.style.width = Math.round(w) + 'px';
    stage.style.height = Math.round(h) + 'px';
    stage.style.setProperty('--u', (w / VIEW_W).toFixed(4) + 'px');
    var dpr = window.devicePixelRatio || 1;
    // sul telefono la risoluzione resta 1x: a 2x le tele (scena, luci,
    // nebbia, bagliore) pesano troppo e Safari chiude la pagina
    Q = U.clamp((w * dpr) / VIEW_W, 1, touch ? 1 : 2) * fino;
    var cw = Math.round(VIEW_W * Q), chh = Math.round(VIEW_H * Q);
    // si ricrea tutto solo se la misura in pixel è cambiata davvero
    // (su iOS il resize scatta spesso: barra degli indirizzi, rotazione)
    if (!scene || canvas.width !== cw || canvas.height !== chh) {
      if (scene) U.libera(scene);
      if (sopra) U.libera(sopra);
      if (lights) { U.libera(lights.light); U.libera(lights.fog); U.libera(lights.glow); }
      if (post) U.libera(post.glow);
      canvas.width = cw;
      canvas.height = chh;
      scene = U.layer(cw, chh);
      sopra = LUCE && LUCE.ok ? U.layer(cw, chh) : null;
      lights = GK.lighting.create(cw, chh);
      post = GK.post.create(cw, chh);
    }
    // telefono girato in verticale durante la missione: si mette in pausa
    // (sopra c'è il «gira il telefono»), così nessuno ti spara mentre lo giri
    if (touch && ah > aw && S.mode === 'gioco' && !S.paused) pausa(true);
  }

  function applicaOpzioni() {
    audio.setMusicMuted(S.opts.musica === false);
    audio.setSfxMuted(S.opts.effetti === false);
    if (S.world) S.world.gore = S.opts.sangue !== false;
    document.querySelectorAll('input[data-opt]').forEach(function (el) { el.checked = S.opts[el.getAttribute('data-opt')] !== false; });
  }

  // =========================================================== schermi
  var SCHERMI = ['scr-titolo', 'scr-comandi', 'scr-nave', 'scr-contratto', 'scr-pausa', 'scr-morte', 'scr-fallito', 'scr-nota', 'scr-debrief', 'scr-fronte', 'scr-fine'];
  function mostra(id) { document.getElementById(id).classList.add('on'); }
  function nascondi(id) { document.getElementById(id).classList.remove('on'); }
  function nascondiTutti() { SCHERMI.forEach(nascondi); }
  function visibile(id) { return document.getElementById(id).classList.contains('on'); }

  function aggiornaTitolo() {
    var sv = sistema(leggiSave());
    var b = document.getElementById('m-continua');
    b.disabled = !sv;
    var n = sv ? Object.keys(sv.fatti).length : 0;
    // il numero della voce (<em>) resta; accanto, piccolo, dove eri arrivato
    b.innerHTML = '<em>01</em>CONTINUA' + (sv ? '<small class="dove">' + (sv.finito ? 'guerra finita' : 'fronte ' + NV.ROMANI[ST.fronteAttuale(sv.fatti)] + ' · ' + n + ' contratti') + '</small>' : '');
    var nb = document.getElementById('m-nuova');
    nb.innerHTML = '<em>02</em>NUOVA GUERRA'; nb.classList.remove('conferma');
  }

  function collegaBottoni() {
    document.getElementById('ui').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      audio.unlock();
      var a = b.getAttribute('data-act'), id = b.getAttribute('data-id');
      if (NV.click(a, id)) return;
      audio.play('ui', { vol: 0.7 });
      if (a === 'nuova') {
        if (leggiSave() && !b.classList.contains('conferma')) { b.classList.add('conferma'); b.innerHTML = '<em>02</em>SICURO? IL SALVATAGGIO SPARISCE'; return; }
        nuovaGuerra();
      }
      else if (a === 'continua') continua();
      else if (a === 'comandi') { S.dalComandi = ['scr-pausa', 'scr-nave', 'scr-titolo'].filter(visibile)[0] || 'scr-titolo'; nascondi(S.dalComandi); mostra('scr-comandi'); }
      else if (a === 'chiudi-comandi') { nascondi('scr-comandi'); mostra(S.dalComandi || 'scr-titolo'); }
      else if (a === 'parti') { var k = document.getElementById('scr-contratto').getAttribute('data-id'); NV.chiudiPoster(); parti(k); }
      else if (a === 'poster-via') { NV.chiudiPoster(); NV.apri(); }
      else if (a === 'riprendi') pausa(false);
      else if (a === 'rifai') { pausa(false); riprova(false); }
      else if (a === 'abbandona') { pausa(false); allaNave(); }
      else if (a === 'titolo') alTitolo();
      else if (a === 'esci') esci();
      else if (a === 'riprova') riprova(true);
      else if (a === 'riprova-inizio') riprova(false);
      else if (a === 'nave') allaNave();
      else if (a === 'debrief-via') { if (!document.getElementById('scr-debrief').classList.contains('fine-on')) NV.saltaDebrief(); else allaNave(); }
      else if (a === 'chiudi-nota') chiudiNota();
      else if (a === 'fronte-via') S.fronteT = 99;
    });
    document.getElementById('ui').addEventListener('change', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-opt');
      if (!k) return;
      S.opts[k] = e.target.checked;
      applicaOpzioni(); scriviOpts();
    });
    document.getElementById('b-codec').addEventListener('click', function () { apriRubrica(); });
    document.getElementById('b-pausa').addEventListener('click', function () { if (S.mode === 'gioco') pausa(!S.paused); });
  }

  function esci() {
    if (dentro) { try { window.parent.postMessage('gk-fornace-exit', '*'); } catch (e) { } }
    else location.href = document.getElementById('tosite').href;
  }

  function stacca() {
    GK.codec.chiudi();
    S.world = null; S.run = null; S.coda = []; S.timers = []; S.paused = false;
    document.getElementById('hud').classList.remove('on');
    stage.classList.remove('gioca');
    velo(false);
  }

  function alTitolo() {
    nascondiTutti(); stacca();
    S.mode = 'titolo';
    aggiornaTitolo();
    mostra('scr-titolo');
    document.getElementById('tosite').classList.toggle('on', !dentro);
    audio.setLayer('title'); audio.setDrone(0);
  }

  function nuovaGuerra() {
    S.camp = nuovoCamp();
    salva();
    allaNave();
  }
  function continua() {
    var sv = sistema(leggiSave());
    if (!sv) return;
    S.camp = sv;
    allaNave();
  }

  // =========================================================== la nave
  function allaNave() {
    nascondiTutti(); stacca();
    var c = S.camp;
    c.fronte = ST.fronteAttuale(c.fatti);
    S.mode = 'nave';
    document.getElementById('tosite').classList.remove('on');
    audio.setLayer('hub'); audio.setDrone(c.fronte, 0.025);
    // un fronte nuovo: prima il cartello, poi la trasmissione
    if (c.fronte > (c.fronteVisto || 0)) {
      var primo = !c.fronteVisto;
      c.fronteVisto = c.fronte; salva();
      if (primo) { NV.apri('contratti'); setTimeout(function () { scena('benvenuto'); }, 500); return; }
      cartelloFronte(c.fronte, function () { NV.apri('contratti'); scena('fronte' + c.fronte); });
      return;
    }
    NV.apri();
    var crd = document.getElementById('nv-cr');
    crd.setAttribute('data-v', c.crediti);
  }
  function cartelloFronte(n, fatto) {
    var F = ST.FRONTI[n];
    S.mode = 'fronte'; S.fronteT = 0; S.fronteN = n; S.fronteFatto = fatto;
    document.getElementById('fr-num').textContent = NV.ROMANI[n];
    document.getElementById('fr-nome').textContent = F.nome;
    document.getElementById('fr-sotto').textContent = F.sotto;
    document.getElementById('scr-fronte').style.setProperty('--c', F.col);
    mostra('scr-fronte');
    audio.play('eye', { vol: 0.9 }); audio.play('choir', { vol: 0.4 + n * 0.1 });
    glitch(0.6);
  }
  function chiamaNave(id) {
    var c = S.camp;
    var dove = 'Scegli un contratto dal terminale';
    GK.codec.apri(ST.consiglio(id, { fronte: c.fronte, obiettivo: dove, razioni: 1 + c.scorte.razioni, commessoMorto: !!c.morti.commesso }), null, { subito: true });
  }

  // =========================================================== la missione
  function parti(id) {
    var c = S.camp, K = ST.CONTRATTI[id];
    nascondiTutti();
    velo(true);
    audio.play('whoosh', { vol: 0.9 });
    S.mode = 'partenza';
    setTimeout(function () {
      S.run = { id: id, K: K, ck: null, morti: 0, tempo: 0, uccisi: 0, esec: 0, allarmi: 0 };
      carica(null);
    }, 650);
  }

  function px(t) { return t * TILE + TILE / 2; }

  function carica(ck) {
    var c = S.camp, run = S.run, K = run.K;
    nascondiTutti();
    GK.codec.chiudi();
    diag('avvio missione ' + run.id + ' · costruzione livello');
    var m = GK.mappe.MAPPE[run.id]();
    // le mappe della trama si arredano qui (quelle d'impiego nascono arredate)
    if (run.id !== 'imp') GK.arreda.arreda(m, run.id);
    var level = GK.livello.costruisci(m);
    level.dark = !!m.buio;
    // le quattro tele del livello di prima si liberano subito, prima di
    // farne altre quattro: sul telefono la memoria non basta per otto
    if (S.terrain) {
      U.libera(S.terrain.floor); U.libera(S.terrain.walls);
      U.libera(S.terrain.ao); U.libera(S.terrain.decals);
    }
    diag('avvio missione ' + run.id + ' · disegno della mappa');
    if (LUCE && LUCE.ok) LUCE.livello(level);
    var terrain = GK.terrain.bake(level);
    if (LUCE && LUCE.ok) LUCE.muri(level, terrain);
    diag('avvio missione ' + run.id + ' · creazione del mondo');
    var world = GK.combat.createWorld(level, { audio: audio, decalCtx: terrain.decals.ctx, terrain: terrain, gore: S.opts.sangue !== false });
    world.gibs = [];
    world.input = input;
    S.level = level; S.terrain = terrain; S.world = world; S.mappa = m;
    diag('avvio missione ' + run.id + ' · primo fotogramma'); diagFr = 0;
    run.vinto = false; run.finito = false; run.ck = ck; run.vivoT = 0; run.mortoT = 0;
    run.items = m.oggetti.map(function (o) { return { x: px(o.x), y: px(o.y), id: o.id, testo: o.testo }; });
    run.trig = m.trigger.map(function (t) { return { x: px(t.x), y: px(t.y), r: t.r, id: t.id, fatto: false }; });
    run.npc = m.npc.map(function (q) { return { id: q.id, x: px(q.x), y: px(q.y) }; });
    run.fanciulli = m.speciali.filter(function (s) { return s.tipo === 'fanciullo'; }).map(function (s) { return { x: px(s.x), y: px(s.y), visibile: true }; });
    run.rinfPunti = m.rinforzi.map(function (r) { return { x: px(r[0]), y: px(r[1]) }; });
    run.rinfTipi = m.rinfTipi || [];
    run.navetta = level.props.filter(function (p) { return p.type === 'navetta'; })[0] || null;
    run.rinfT = 4; run.allarmeTesto = '';
    run.occhioT = 10 + Math.random() * 6; run.fintoT = 30 + Math.random() * 20;
    run.propsMorti = 0;

    world.hooks = {
      kill: allaMorte,
      use: usa,
      dice: function (chi, t) { toast((ST.CONTATTI[chi] || {}).nome + ': ' + t, 3.6); if (chi === 'occhio') glitch(0.4); },
      fase: function (e, n, nome) { banner(nome, e.name || '', 2.2); glitch(0.7); audio.play('roar', { vol: 0.8 }); },
      finto: inputFinto,
      rinforzi: function (k, tipo) { for (var i = 0; i < k; i++) rinforzo(tipo); },
    };

    // il soldato: tuta, scorte, arma, poteri
    var p = world.player, suit = L.SUITS[c.tuta] || L.SUITS.standard;
    p.maxHp = suit.hp + (c.scorte.cuore || 0); p.hp = p.maxHp;
    p.armorMax = suit.armor + (c.scorte.piastre || 0); p.armor = p.armorMax;
    p.speedMul = suit.speed; p.noiseMul = suit.stealth; p.visibleMul = suit.visible; p.dashMul = suit.dash;
    p.colors = { body: suit.body, trim: suit.trim, visor: suit.visor };
    var spec = W.wspec(c.arma);
    var ammo = spec.kind === 'gun' ? Math.round(spec.ammoMax * (1 + 0.5 * (c.scorte.caricatore || 0))) : undefined;
    p.weapon = W.makeWeapon(c.arma, ammo);
    p.perkLevels = {}; p.perkCd = {};
    L.PERK_ORDER.forEach(function (k) { p.perkLevels[k] = c.perks[k] || 0; p.perkCd[k] = 0; });
    p.invuln = 1.2;
    run.razioni = 1 + (c.scorte.razioni || 0);

    run.x = contesto();
    var M = GK.missioni[run.id];
    run.M = M;
    run.x.silenzio = !!ck;
    if (M.init) M.init(run.x);
    run.x.silenzio = false;
    if (ck && M.ripresa) M.ripresa(run.x, ck);

    S.mode = 'gioco'; S.paused = false; S.acc = 0; S.timers = S.timers || []; S.prevAlert = false; S.slow = 0;
    input.clearAll();
    snapCam();
    document.getElementById('hud').classList.add('on');
    document.getElementById('tosite').classList.remove('on');
    stage.classList.add('gioca');
    var F = ST.FRONTI[K.fronte];
    banner(K.titolo, ck ? '◆ checkpoint' : 'fronte ' + NV.ROMANI[K.fronte] + ' · ' + F.nome.toLowerCase(), 3);
    audio.setLayer(m.musica === 'combat' ? 'combat' : 'stealth');
    audio.setDrone(K.fronte, 0.04 + K.fronte * 0.01);
    audio.play('codec', { vol: 0.4 });
    velo(false);
  }

  // il contesto che i copioni delle missioni usano
  function contesto() {
    var run = S.run, w = S.world, lv = S.level;
    var x = {
      w: w, lv: lv, m: S.mappa, K: run.K, camp: S.camp, f: {}, carte: {}, px: px,
      tag: function (n) { return w.enemies.filter(function (e) { return e.tag === n; }); },
      arredi: function (t) { return lv.props.filter(function (p) { return p.type === t; }); },
      npc: function (id) { return run.npc.filter(function (q) { return q.id === id; })[0]; },
      togliNpc: function (id) { run.npc = run.npc.filter(function (q) { return q.id !== id; }); },
      scena: function (id, fn) { if (x.silenzio) { if (fn) fn(); return; } scena(id, fn); },
      banner: banner, toast: toast, dopo: dopo, glitch: glitch,
      sfx: function (n, v) { audio.play(n, { vol: v == null ? 1 : v }); },
      allarme: function () { GK.combat.setAlert(w, true); },
      vinci: function (o) {
        if (run.vinto || run.finito) return;
        run.vinto = true;
        audio.setLayer('extract');
        if ((o && o.auto) || !run.navetta) { dopo(o && o.auto ? o.auto : 2, estrai); return; }
        run.navetta.attiva = true;
        dopo(1.2, function () { toast('NAVETTA ATTIVA', 2); });
      },
      fallisci: function (motivo) { fallito(motivo); },
      checkpoint: function (id) { if (run.ck === id) return; run.ck = id; dopo(0.4, function () { toast('◆ CHECKPOINT', 1.6); }); },
      svegliaBoss: function (e, sotto) {
        GK.boss.sveglia(w, e);
        banner(e.name, sotto || '', 3);
        audio.setLayer('combat');
        glitch(0.6);
      },
      evoca: function (tipo, ex, ey, opt) { return GK.celesti.evoca(w, tipo, ex, ey, opt); },
      ripulisci: function (fn) {
        w.enemies = w.enemies.filter(function (e) { return !(fn(e) && !e.dead); });
        w.total = w.enemies.length;
        w.alert = false;
      },
      teletrasporta: function (tx, ty) { w.player.x = px(tx); w.player.y = px(ty); snapCam(); },
      potere: function (id) {
        var p = w.player;
        p.perkLevels[id] = Math.max(1, S.camp.perks[id] || 0);
        run.potereDato = id;
        var d = L.PERKS[id];
        audio.play('perk', { vol: 1 });
        toast(d.icon + ' ' + d.name + ' · tasto ' + d.key, 3.4);
      },
      morto: function (chi) { S.camp.morti[chi] = true; },
      finale: function () { finale(); },
    };
    return x;
  }

  // la navetta ti riporta su: il debriefing
  function estrai() {
    var run = S.run, c = S.camp;
    if (!run || run.finito) return;
    run.finito = true;
    audio.play('win', { vol: 0.8 });
    velo(true);
    setTimeout(function () { chiudiContratto(); }, 700);
  }

  function voto(run) {
    var punti = 0;
    if (!run.allarmi) punti += 2;
    if (!run.morti) punti += 2;
    if (run.esec >= 3) punti += 1;
    if (run.tempo < 240) punti += 1;
    return punti >= 6 ? 'S' : punti >= 4 ? 'A' : punti >= 2 ? 'B' : 'C';
  }

  function chiudiContratto() {
    var run = S.run, c = S.camp, K = run.K;
    var impiego = !!K.impiego;
    var ripetuto = !impiego && !!c.fatti[run.id];
    var base = Math.round(K.paga * (ripetuto ? 0.25 : 1));
    var furtivo = run.allarmi ? 0 : Math.round(base * 0.25);
    var nEsec = Math.min(10, run.esec);
    var esec = nEsec * (impiego ? 60 : 150);
    var tot = base + furtivo + esec;
    var v = voto(run);
    c.crediti += tot;
    if (impiego) {
      // il lavoro a giornata non conta per la guerra: si segna e se ne offre un altro
      c.impieghi = (c.impieghi || 0) + 1;
      c.impiego = null;
    } else {
      var prima = c.fatti[run.id];
      c.fatti[run.id] = { voto: prima && 'SABC'.indexOf(prima.voto) < 'SABC'.indexOf(v) ? prima.voto : v };
    }
    var nuovoPotere = null;
    if (K.potere && !(c.perks[K.potere] > 0)) { c.perks[K.potere] = 1; nuovoPotere = K.potere; }
    if (K.fronte >= 1 && c.contatti.indexOf('commesso') < 0 && run.id === 'c2') c.contatti.push('commesso');
    c.stats.uccisi += run.uccisi; c.stats.esecuzioni += run.esec; c.stats.allarmi += run.allarmi; c.stats.tempo += run.tempo;
    salva();
    stacca();
    S.mode = 'debrief';
    var mm = Math.floor(run.tempo / 60), ss = Math.floor(run.tempo % 60);
    NV.debrief({
      id: run.id, timbro: K.boss ? 'ABBATTUTO' : ({ CORSA: 'PASSATO', DIFESA: 'TENUTO', FUGA: 'ESTRATTO', FURTIVA: 'INVISIBILE', SABOTAGGIO: 'SABOTATO', RECUPERO: 'RECUPERATO', ARENA: 'SOPRAVVISSUTO' })[K.tipo] || (K.opz ? 'ESEGUITO' : 'ELIMINATO'),
      base: base, furtivo: furtivo, allarmi: run.allarmi, esec: esec, nEsec: nEsec, totale: tot,
      tempo: mm + ':' + ('0' + ss).slice(-2), uccisi: run.uccisi, morti: run.morti, voto: v,
      potere: nuovoPotere,
    });
    document.getElementById('db-paga').textContent = impiego ? "contratto d'impiego n. " + c.impieghi : ripetuto ? 'contratto ripetuto · paga ridotta' : '';
    audio.setLayer('hub');
  }

  function fallito(motivo) {
    var run = S.run;
    if (!run || run.finito) return;
    run.finito = true;
    glitch(1);
    audio.play('lose', { vol: 0.9 });
    dopo(1.2, function () {
      document.getElementById('fa-motivo').textContent = motivo;
      document.getElementById('fa-ck').style.display = run.ck ? '' : 'none';
      mostra('scr-fallito');
    });
  }

  function riprova(daCk) {
    var run = S.run;
    if (!run) return;
    nascondiTutti();
    var ck = daCk ? run.ck : null;
    if (!ck) { run.allarmi = 0; run.uccisi = 0; run.esec = 0; run.tempo = 0; }
    S.timers = []; S.coda = [];
    run.finito = true;   // il vecchio mondo si ferma: niente seconda schermata di morte
    velo(true);
    setTimeout(function () { carica(ck); }, 350);
  }

  // =========================================================== scene e codec
  function scena(id, fatto) {
    var righe = ST.SCENE[id];
    if (!righe) { if (fatto) fatto(); return; }
    if (GK.codec.aperto()) { S.coda.push([id, fatto]); return; }
    var c = S.camp;
    righe.forEach(function (r) {
      var chi = r[0];
      if (chi === 'nove' || chi === 'edward' || chi === 'sette') return;
      if (c && c.contatti.indexOf(chi) < 0) c.contatti.push(chi);
    });
    if (c) c.ultima = id;
    input.clearAll();
    GK.codec.apri(righe, function () {
      input.clearAll();
      if (fatto) fatto();
      if (S.coda.length) { var q = S.coda.shift(); setTimeout(function () { scena(q[0], q[1]); }, 250); }
    });
  }
  function apriRubrica() {
    if (S.mode !== 'gioco' || GK.codec.aperto() || S.paused || !S.run || S.run.finito) return;
    var c = S.camp;
    var lista = c.contatti.filter(function (k) { return k !== 'nave' && !(k === 'commesso' && c.morti.commesso && Math.random() < 0.5); });
    GK.codec.rubrica(lista, statoStoria(), function () { input.clearAll(); });
  }
  function statoStoria() {
    var c = S.camp, run = S.run, w = S.world;
    return { fronte: run ? run.K.fronte : c.fronte, obiettivo: run && run.M.obiettivo ? run.M.obiettivo(run.x) : '', razioni: run ? run.razioni : 0, allarme: w && w.alert, commessoMorto: !!c.morti.commesso };
  }

  function apriNota(testo) { S.nota = true; document.getElementById('no-testo').textContent = testo; mostra('scr-nota'); }
  function chiudiNota() { S.nota = false; nascondi('scr-nota'); input.clearAll(); }

  function pausa(on) {
    if (S.mode !== 'gioco' || !S.run) return;
    S.paused = on;
    input.clearAll();
    if (on) {
      var run = S.run;
      document.getElementById('pa-stato').textContent = run.K.titolo + '\n' + (run.M.obiettivo ? run.M.obiettivo(run.x) : '');
      mostra('scr-pausa');
    } else { nascondi('scr-pausa'); nascondi('scr-comandi'); }
  }

  function dopo(sec, fn) { S.timers.push({ t: sec, fn: fn }); }
  function toast(t, sec) { S.toast = t; S.toastT = sec || 2.4; }
  function banner(t, s, sec) {
    document.getElementById('ban-t').textContent = t;
    document.getElementById('ban-s').textContent = s || '';
    var b = document.getElementById('banner');
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    clearTimeout(S.banT);
    S.banT = setTimeout(function () { b.classList.remove('on'); }, (sec || 2.6) * 1000);
  }
  function glitch(p) { S.gl.spike = Math.max(S.gl.spike, 0.08 + p * 0.12); S.gl.pow = Math.max(S.gl.pow, p); }
  function velo(on) { document.getElementById('velo').classList.toggle('on', !!on); }

  // =========================================================== in missione
  function allaMorte(e, ang, how) {
    var run = S.run, w = S.world;
    if (!run) return;
    var arma = w.player.weapon ? w.player.weapon.id : 'fist';
    GK.sangue.smembra(w, e, ang, how, arma);
    if (!e.camera && !e.nocount) run.uccisi++;
    if (how === 'exec' && !e.nocount) run.esec++;
    if (e.drop) { run.items.push({ x: e.x, y: e.y, id: e.drop }); toast('HA LASCIATO CADERE QUALCOSA', 2); }
    else if (!e.mech && !e.boss && !e.celeste && !e.nocount && Math.random() < 0.06) run.items.push({ x: e.x + 8, y: e.y, id: 'razione' });
    if (run.M.uccisione) run.M.uccisione(run.x, e, how);
    if (e.boss) {
      // il colpo di grazia al rallentatore, poi lo spettacolo
      S.slow = 1.4;
      glitch(1);
      audio.setLayer('extract');
      w.enemies.forEach(function (o) { if (!o.dead && o !== e && !(o.dying > 0)) { o.hp = 0; o.dying = 0.3 + Math.random() * 1.2; o.dyingMax = o.dying; o.deathAngle = Math.random() * 6; o.killHow = 'boom'; o.nocount = true; } });
      GK.boss.morte(w, e, function () {
        if (run.M.bossMorto) run.M.bossMorto(run.x, e);
        else { banner(e.name, 'abbattuto', 2.4); scena(run.id + '_fatto'); run.x.vinci({ auto: 2.4 }); }
      });
    }
  }

  function usa() {
    var run = S.run, p = S.world.player;
    if (!run || run.finito) return false;
    if (p.cyber) return false;
    if (run.M.usa && run.M.usa(run.x)) return true;
    if (run.navetta && U.dist(p.x, p.y, run.navetta.x, run.navetta.y) < 50) {
      if (run.navetta.attiva) estrai();
      else { toast('LA NAVETTA NON PARTE · prima il contratto', 1.8); audio.play('deny', { vol: 0.8 }); }
      return true;
    }
    return false;
  }

  function prendi(it) {
    var run = S.run, p = S.world.player;
    it.preso = true;
    var inf = GK.oggetti.INFO[it.id] || {};
    audio.play('item', { vol: 0.9 });
    if (it.id.indexOf('carta') === 0) {
      run.x.carte[Number(it.id.slice(-1))] = true;
      toast(inf.nome + ' PRESA', 2.2);
    } else if (it.id === 'razione') {
      run.razioni = Math.min(6, run.razioni + 1);
      toast('RAZIONE · ' + run.razioni + (touch ? '' : ' · premi H'), 2);
    } else if (it.id === 'nota') {
      apriNota(it.testo || '');
    } else if (it.id === 'scatola') {
      toast('LA SCATOLA NERA', 2);
    }
    if (run.M.preso) run.M.preso(run.x, it);
  }

  function mangia() {
    var run = S.run, p = S.world.player;
    if (run.razioni <= 0) { toast('NIENTE RAZIONI', 1.4); audio.play('deny', { vol: 0.6 }); return; }
    if (p.hp >= p.maxHp) { toast('SEI GIÀ IN FORZE', 1.4); return; }
    run.razioni--;
    p.hp = Math.min(p.maxHp, p.hp + 3);
    audio.play('item', { vol: 0.8 });
    toast('RAZIONE · VITA +3', 1.6);
  }

  function rinforzo(tipo) {
    var run = S.run, w = S.world, p = w.player;
    var pts = run.rinfPunti.filter(function (q) { return U.dist(q.x, q.y, p.x, p.y) > 320; });
    if (!pts.length) pts = run.rinfPunti;
    var tt = tipo || run.rinfTipi[Math.floor(Math.random() * run.rinfTipi.length)];
    if (!pts.length || !tt) return;
    var q = pts[Math.floor(Math.random() * pts.length)];
    var e = GK.celesti.evoca(w, tt, q.x, q.y);
    e.rinforzo = true;
  }

  // ------------------------------------------------- l'Occhio
  // legge quello che fai e te lo dice. Piu sali, piu e preciso.
  function lettura() {
    var w = S.world, p = w.player, f = S.run.K.fronte, mv = input.moveVector();
    var r = [];
    if (p.hp <= 2) r.push('ti resta poco. lo sento.');
    if (mv.m > 0.1) {
      var d = Math.abs(mv.x) > Math.abs(mv.y) ? (mv.x > 0 ? 'destra' : 'sinistra') : (mv.y > 0 ? 'giù' : 'su');
      r.push('vai a ' + d + '. lo sapevo.');
    } else r.push('stai fermo. aspetti. lo so.');
    if (w.alert) r.push('ti cercano. io ti ho già trovato.');
    L.PERK_ORDER.forEach(function (id) { if (p.perkLevels[id] && GK.combat.perkStatus(w, id).ready && f >= 3) r.push('vuoi usare ' + L.PERKS[id].name.toLowerCase() + '. aspetta.'); });
    if (S.run.uccisi > 5) r.push(S.run.uccisi + '. li conto anche io.');
    return r[Math.floor(Math.random() * r.length)];
  }
  function occhioParla(dt) {
    var run = S.run, f = run.K.fronte;
    run.occhioT -= dt;
    if (run.occhioT > 0) return;
    run.occhioT = Math.max(9, 34 - f * 5) + Math.random() * 10;
    if (GK.codec.aperto()) return;
    var pl = ST.PENSIERI[f] || [];
    var t = (f >= 2 && Math.random() < 0.55) || !pl.length ? lettura() : pl[Math.floor(Math.random() * pl.length)];
    toast("L'OCCHIO: " + t, 3.2);
    glitch(0.15 + f * 0.1);
    audio.play('static', { vol: 0.3 });
    S.occhioFlash = 1;
  }
  // dal quarto fronte finge i tuoi comandi
  function inputFinto() {
    var w = S.world; if (!w) return;
    var p = w.player, k = Math.floor(Math.random() * 3);
    if (k === 0) { p.aim += (Math.random() < 0.5 ? -1 : 1) * 0.9; toast('◉ NON SEI TU A MIRARE', 1.4); }
    else if (k === 1) { var a = Math.random() * U.TAU; GK.player.moveActor(p, Math.cos(a) * 18, Math.sin(a) * 18, w.level, GK.player.PLAYER_RAD); toast('◉ UN PASSO CHE NON HAI FATTO', 1.4); }
    else { var ids = L.PERK_ORDER.filter(function (q) { return p.perkLevels[q]; }); toast('[' + (ids.length ? L.PERKS[ids[0]].key : '1') + '] ' + (ids.length ? L.PERKS[ids[0]].name : 'STOP DEL TEMPO'), 1.2); }
    glitch(0.7);
    audio.play('static', { vol: 0.5 });
  }

  function campagna(dt) {
    var run = S.run, w = S.world, lv = S.level, p = w.player;
    if (!run) return;
    var prompt = '';
    for (var ti = S.timers.length - 1; ti >= 0; ti--) {
      S.timers[ti].t -= dt;
      if (S.timers[ti].t <= 0) { var f = S.timers[ti].fn; S.timers.splice(ti, 1); f(); if (S.world !== w) return; }
    }
    if (run.finito) return;
    run.tempo += dt;
    if (p.dead) {
      run.mortoT += dt;
      if (run.mortoT > 1.8 && !visibile('scr-morte')) {
        run.morti++; S.camp.stats.cadute++;
        audio.play('lose', { vol: 1 });
        document.getElementById('mo-testo').textContent = ['Il segnale si interrompe.', 'Sul codec, solo neve.', "L'Occhio guarda ancora."][Math.floor(Math.random() * 3)];
        document.getElementById('mo-ck').textContent = run.ck ? 'RIPROVA DAL CHECKPOINT' : 'RIPROVA';
        document.getElementById('mo-inizio').style.display = run.ck ? '' : 'none';
        mostra('scr-morte');
        glitch(1);
      }
      return;
    }
    if (lv.aggiornaVuoti) lv.aggiornaVuoti(dt, w);
    if (run.M.update) run.M.update(run.x, dt);
    if (S.world !== w || run.finito) return;

    occhioParla(dt);
    if (run.K.fronte >= 4) { run.fintoT -= dt; if (run.fintoT <= 0) { run.fintoT = 35 + Math.random() * 25; if (!GK.codec.aperto()) inputFinto(); } }

    var altrui = !!p.cyber;
    for (var i = 0; i < run.trig.length && !altrui; i++) {
      var t = run.trig[i];
      if (!t.fatto && U.dist(p.x, p.y, t.x, t.y) < t.r) { t.fatto = true; if (run.M.trigger) run.M.trigger(run.x, t.id); }
    }
    for (var fi = 0; fi < run.fanciulli.length; fi++) {
      var fa = run.fanciulli[fi];
      if (fa.visibile && U.dist(p.x, p.y, fa.x, fa.y) < 110) { fa.visibile = false; glitch(0.8); audio.play('static', { vol: 0.7 }); }
    }
    for (var k = 0; k < run.items.length && !altrui; k++) {
      var it = run.items[k];
      if (!it.preso && U.dist(p.x, p.y, it.x, it.y) < 28) prendi(it);
    }
    // arredi che cadono (ripetitori, sigilli...)
    var morti = 0;
    for (var pi = 0; pi < lv.props.length; pi++) {
      var pr = lv.props[pi];
      if (pr.dead && !pr.notato) { pr.notato = true; if (run.M.prop) run.M.prop(run.x, pr); }
    }
    void morti;
    // cancelli a carta
    for (var gi = 0; gi < lv.gates.length; gi++) {
      var gt = lv.gates[gi];
      gt.negato = Math.max(0, gt.negato - dt);
      if (gt.aperto) { gt.open = Math.min(1, gt.open + dt * 1.6); continue; }
      if (U.dist(p.x, p.y, gt.x, gt.y) < 80) {
        if (run.x.carte[gt.livello]) {
          lv.apriCancello(gt);
          audio.play('gate', { vol: 1 });
          toast('ACCESSO CONSENTITO', 2);
        } else {
          prompt = run.id === 'c2' ? 'IL DEPOSITO È SIGILLATO' : run.id === 's3' ? 'BLOCCATO DALL\'INTERNO' : 'SERVE LA CARTA ' + gt.livello;
          if (gt.negato <= 0) { gt.negato = 2; audio.play('deny', { vol: 0.7 }); }
        }
      }
    }
    // la navetta: ci sali e parti
    if (!altrui && run.navetta && run.navetta.attiva && U.dist(p.x, p.y, run.navetta.x, run.navetta.y) < 34) { estrai(); return; }

    // allarme e rinforzi
    var inseguono = 0;
    for (var ei = 0; ei < w.enemies.length; ei++) {
      var en = w.enemies[ei];
      if (!en.dead && en.dying <= 0 && !en.camera && (en.state === 'chase' || en.state === 'attack')) inseguono++;
    }
    if (w.alert && !S.prevAlert) { run.allarmi++; audio.play('spotted', { vol: 0.9 }); run.rinfT = 3.5; glitch(0.4); }
    S.prevAlert = w.alert;
    var bossVivo = w.boss && !w.boss.dead && !w.boss.dormiente;
    if (w.alert) {
      run.allarmeTesto = inseguono ? 'ti cercano: ' + inseguono : 'evasione ' + Math.max(0, 7 - w.alertT).toFixed(1);
      if (!bossVivo && run.rinfTipi.length) {
        run.rinfT -= dt;
        var vivi = 0;
        w.enemies.forEach(function (q) { if (q.rinforzo && !q.dead) vivi++; });
        if (run.rinfT <= 0 && vivi < 4 && inseguono > 0) { run.rinfT = 6; rinforzo(); }
      }
    } else run.allarmeTesto = '';

    if (!prompt && run.M.prompt) prompt = run.M.prompt(run.x);
    if (!prompt && run.navetta && U.dist(p.x, p.y, run.navetta.x, run.navetta.y) < 60) prompt = run.navetta.attiva ? 'SALI SULLA NAVETTA' : 'NAVETTA BLOCCATA';
    S.prompt = prompt || w.prompt || '';
  }

  // =========================================================== il finale
  function finale() {
    var run = S.run;
    run.finito = true;
    var c = S.camp;
    c.fatti.c10 = { voto: voto(run) };
    c.finito = true;
    c.stats.uccisi += run.uccisi; c.stats.esecuzioni += run.esec; c.stats.allarmi += run.allarmi; c.stats.tempo += run.tempo;
    salva();
    dopo(1, function () {
      scena('c10_fatto', function () {
        GK.codec.apri(ST.FINALE, function () {
          velo(true);
          setTimeout(function () {
            stacca();
            S.mode = 'fine'; S.fineT = 0; S.fineFase = 0;
            document.getElementById('fi-testo').innerHTML = '';
            mostra('scr-fine');
            document.getElementById('scr-fine').classList.remove('chiuso');
            audio.setLayer('title'); audio.setDrone(5, 0.03);
          }, 900);
        });
      });
    });
  }
  var FINE_RIGHE = [
    [1.5, 'Edward White sale da solo.'],
    [5.5, 'Nessuno lo segue.'],
    [9.5, 'Sulla soglia, si ferma.'],
    [13.5, 'domani qualcuno ucciderà Dio.'],
  ];
  function aggiornaFine(dt) {
    S.fineT += dt;
    var box = document.getElementById('fi-testo');
    while (S.fineFase < FINE_RIGHE.length && S.fineT >= FINE_RIGHE[S.fineFase][0]) {
      var p = document.createElement('p');
      p.textContent = FINE_RIGHE[S.fineFase][1];
      if (S.fineFase === FINE_RIGHE.length - 1) { p.className = 'ultima'; glitch(1); audio.play('static', { vol: 0.8 }); }
      box.appendChild(p);
      S.fineFase++;
    }
    if (S.fineT > 17 && !document.getElementById('scr-fine').classList.contains('chiuso')) {
      document.getElementById('scr-fine').classList.add('chiuso');
      var s = S.camp.stats, mm = Math.floor(s.tempo / 60);
      var voti = Object.keys(S.camp.fatti).map(function (k) { return S.camp.fatti[k].voto; });
      var esse = voti.filter(function (v) { return v === 'S'; }).length;
      document.getElementById('fi-righe').innerHTML = [
        ['CONTRATTI', voti.length + ' / ' + ST.ORDINE.length], ['VOTI S', esse], ['CREDITI', NV.cr(S.camp.crediti)], ['TEMPO', mm + ' min'],
        ['UCCISI', s.uccisi], ['ESECUZIONI', s.esecuzioni], ['ALLARMI', s.allarmi], ['CADUTE', s.cadute],
      ].map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
      var g = s.allarmi <= 3 && s.cadute <= 3 ? ['IL FANTASMA', "nemmeno l'Occhio ti ha visto bene."]
        : s.esecuzioni >= 40 ? ['IL MACELLAIO', 'li hai finiti a mano.']
        : s.cadute === 0 ? ['IL SOLDATO PERFETTO', 'non sei mai caduto.']
        : ['IL CANE DI EDWARD', 'hai obbedito fino in fondo.'];
      document.getElementById('fi-grado').innerHTML = g[0] + '<small>' + g[1] + '</small>';
    }
  }

  // =========================================================== tasti
  function tasti() {
    var q = input.queue;
    if (GK.codec.aperto()) {
      if (q.KeyE || q.Enter || q.Space || q.NumpadEnter) { q.KeyE = q.Enter = q.Space = q.NumpadEnter = false; GK.codec.avanti(); }
      if (q.Escape) { q.Escape = false; GK.codec.chiudi(); }
      return;
    }
    if (S.nota) {
      if (q.KeyE || q.Enter || q.Space || q.Escape) { q.KeyE = q.Enter = q.Space = q.Escape = false; chiudiNota(); }
      return;
    }
    if (q.Escape && visibile('scr-comandi')) { q.Escape = false; nascondi('scr-comandi'); mostra(S.dalComandi || 'scr-titolo'); return; }
    if (S.mode === 'titolo' || S.mode === 'fine') {
      if (q.Escape) { q.Escape = false; if (dentro) esci(); else if (S.mode === 'fine') alTitolo(); }
      if (q.Enter && S.mode === 'titolo') { q.Enter = false; if (!document.getElementById('m-continua').disabled) continua(); else nuovaGuerra(); }
      return;
    }
    if (S.mode === 'fronte') { if (q.Enter || q.Space || q.Escape || q.KeyE) { q.Enter = q.Space = q.Escape = q.KeyE = false; S.fronteT = 99; } return; }
    if (S.mode === 'debrief') {
      if (q.Enter || q.Space || q.KeyE || q.Escape) { q.Enter = q.Space = q.KeyE = q.Escape = false; if (!document.getElementById('scr-debrief').classList.contains('fine-on')) NV.saltaDebrief(); else allaNave(); }
      return;
    }
    if (S.mode === 'nave') {
      if (visibile('scr-contratto')) {
        if (q.Enter) { q.Enter = false; var k = document.getElementById('scr-contratto').getAttribute('data-id'); NV.chiudiPoster(); parti(k); }
        if (q.Escape) { q.Escape = false; NV.chiudiPoster(); NV.apri(); }
        return;
      }
      if (q.Escape) { q.Escape = false; if (dentro) esci(); else alTitolo(); }
      return;
    }
    if (S.mode !== 'gioco') return;
    if (visibile('scr-morte') || visibile('scr-fallito')) {
      if (q.Enter || q.Space || q.KeyE) { q.Enter = q.Space = q.KeyE = false; riprova(true); }
      if (q.Escape) { q.Escape = false; allaNave(); }
      return;
    }
    if (q.Escape) {
      q.Escape = false;
      if (S.paused) { if (dentro) esci(); else pausa(false); }
      else pausa(true);
      return;
    }
    if (q.KeyP) { q.KeyP = false; pausa(!S.paused); return; }
    if (S.paused || !S.run || S.run.finito) return;
    if (q.KeyC) { q.KeyC = false; apriRubrica(); }
    if (q.KeyH) { q.KeyH = false; mangia(); }
    if (q.KeyM) { q.KeyM = false; S.opts.musica = !S.opts.musica; applicaOpzioni(); scriviOpts(); }
  }

  function inPausa() { return S.paused || GK.codec.aperto() || S.nota || visibile('scr-morte') || visibile('scr-fallito'); }

  // =========================================================== ciclo
  function frame(now) {
    requestAnimationFrame(frame);
    if (!S.last) S.last = now;
    misuraPasso(now - S.last);
    var dt = Math.min(0.1, (now - S.last) / 1000);
    S.last = now;
    S.time += dt;
    audio.update(dt);
    GK.codec.update(dt, S.time);
    tasti();

    if (LUCE) LUCE.accesa(S.mode === 'gioco' && !!S.world);
    if (S.mode === 'gioco' && S.world) {
      if (touch) comandiDita();
      if (!inPausa()) passo(dt);
      else {
        input.endFrame();
        if (!S.paused) FX.update(S.world, dt * 0.25);
        if (S.world && S.world.player.dead) GK.combat.updateWorld(S.world, 0);
        // i timer del copione vanno avanti anche col codec aperto? no: aspettano
      }
      if (S.world) disegna(dt);
      if (S.world) hud(dt);
      if (diagFr < 601) {
        diagFr++;
        if (diagFr === 2) diag('missione ' + (S.run && S.run.id) + ' · in gioco (primi secondi)');
        else if (diagFr === 600) diag('missione ' + (S.run && S.run.id) + ' · in gioco (dopo ~10 secondi)');
      }
    } else if (S.mode === 'fronte') {
      S.fronteT += dt;
      sfondo(function (g) { NV.disegnaFronte(g, VIEW_W, VIEW_H, S.time, S.fronteN, Math.min(1, S.fronteT / 2)); });
      if (S.fronteT > 4.2) { nascondi('scr-fronte'); S.mode = 'nave'; var f = S.fronteFatto; S.fronteFatto = null; if (f) f(); }
    } else if (S.mode === 'fine') {
      aggiornaFine(dt);
      sfondo(function (g) { NV.disegnaFinale(g, VIEW_W, VIEW_H, S.time, Math.min(1, S.fineT / 14)); });
    } else if (S.mode === 'nave' || S.mode === 'debrief' || S.mode === 'partenza') {
      var fr = S.camp ? ST.fronteAttuale(S.camp.fatti) : 1;
      sfondo(function (g) { NV.disegnaNave(g, VIEW_W, VIEW_H, S.time, fr); });
      aggiornaCrediti(dt);
    } else {
      sfondo(function (g) { NV.disegnaTitolo(g, VIEW_W, VIEW_H, S.time); });
    }
  }
  function sfondo(fn) {
    ctx.setTransform(Q, 0, 0, Q, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    fn(ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    applicaGlitch(1 / 60);
  }
  var crVisti = -1;
  function aggiornaCrediti(dt) {
    if (!S.camp) return;
    var v = S.camp.crediti;
    if (crVisti < 0) crVisti = v;
    if (crVisti !== v) { var d = v - crVisti; crVisti += Math.sign(d) * Math.max(1, Math.min(Math.abs(d), Math.abs(d) * dt * 5)); if (Math.abs(v - crVisti) < 1) crVisti = v; }
    var el = document.getElementById('nv-cr'), s = NV.cr(crVisti) + ' CR';
    if (el.textContent !== s) el.textContent = s;
  }

  function passo(dt) {
    var w = S.world;
    if (S.slow > 0) { S.slow -= dt; dt *= 0.3; }
    S.acc += dt;
    var guard = 0, ran = false;
    while (S.acc >= STEP && guard++ < 5) {
      w.input = input;
      w.aimX = S.cam.x + input.mouse.x;
      w.aimY = S.cam.y + input.mouse.y;
      GK.combat.updateWorld(w, STEP);
      GK.celesti.update(w, STEP);
      GK.boss.update(w, STEP);
      GK.sangue.update(w, STEP);
      if (S.world !== w) return;
      campagna(STEP);
      if (S.world !== w) return;
      S.acc -= STEP;
      ran = true;
    }
    if (S.acc < 0) S.acc = 0;
    if (ran) input.endFrame();
    if (S.terrain) S.terrain.flush();
    stepCam(dt);
  }

  // =========================================================== camera
  function camGoal(aimX, aimY) {
    var lv = S.level, p = S.world.player;
    var ox = 0, oy = 0;
    if (aimX != null) {
      ox = (aimX - p.x) * 0.2; oy = (aimY - p.y) * 0.2;
      var m = Math.hypot(ox, oy);
      if (m > 90) { ox = ox / m * 90; oy = oy / m * 90; }
    }
    var maxX = lv.pw - VIEW_W, maxY = lv.ph - VIEW_H;
    return { x: U.clamp(p.x + ox - VIEW_W / 2, 0, maxX), y: U.clamp(p.y + oy - VIEW_H / 2, 0, maxY) };
  }
  // il corpo tenuto davanti: dietro di te se guardi in su, davanti se guardi in giu
  function disegnaScudo(g, p, t, dietro) {
    var su = Math.sin(p.aim) < 0;
    if (su !== dietro) return;
    var sc = p.scudo, c = sc.c;
    var ox = Math.cos(p.aim) * 15, oy = Math.sin(p.aim) * 15;
    var trema = sc.colpoT > 0 ? (Math.random() - 0.5) * 4 : 0;
    var pr = { x: p.x + ox + trema, y: p.y + oy + trema, angle: p.aim + Math.PI / 2, style: c.style, scale: (c.scale || 1) * 1.05, t: c.t };
    GK.actors.drawCorpse(g, pr, t);
    // quanto regge ancora
    g.save();
    g.globalAlpha = 0.85;
    for (var i = 0; i < 7; i++) {
      g.fillStyle = i < sc.hp ? '#ff6f94' : 'rgba(255,255,255,.15)';
      g.fillRect(p.x - 17 + i * 5, p.y - 34, 4, 3);
    }
    g.restore();
  }
  function disegnaCyber(g, p, cy, t) {
    var c = cy.corpo;
    g.save();
    // il filo fra il tuo corpo e quello che guidi
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(56,232,255,' + (0.18 + 0.12 * Math.sin(t * 20)) + ')';
    g.lineWidth = 1.5; g.setLineDash([3, 6]); g.lineDashOffset = -t * 40;
    g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(p.x, p.y); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(56,232,255,' + (0.5 + 0.3 * Math.sin(t * 9)) + ')';
    g.lineWidth = 2;
    g.beginPath(); g.arc(p.x, p.y, 17 + Math.sin(t * 12) * 1.5, 0, U.TAU); g.stroke();
    g.strokeStyle = 'rgba(56,232,255,.35)';
    g.beginPath(); g.arc(c.x, c.y, 15, 0, U.TAU); g.stroke();
    g.globalCompositeOperation = 'source-over';
    // il tempo che resta e la vita del corpo preso
    var tot = L.perkDuration('cyber', p.perkLevels.cyber || 1), f = Math.max(0, cy.t / tot);
    g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(p.x - 23, p.y - 40, 46, 7);
    g.fillStyle = '#38e8ff'; g.fillRect(p.x - 22, p.y - 39, 44 * f, 5);
    for (var i = 0; i < cy.e.maxHp; i++) {
      g.fillStyle = i < cy.hp ? '#9fffea' : 'rgba(255,255,255,.15)';
      g.fillRect(p.x - 22 + i * 6, p.y - 31, 5, 3);
    }
    if (cy.smascherato) { g.fillStyle = '#ff2f6d'; g.font = 'bold 10px Consolas, monospace'; g.textAlign = 'center'; g.fillText('SCOPERTO', p.x, p.y - 42); }
    g.fillStyle = 'rgba(56,232,255,.8)'; g.font = 'bold 9px Consolas, monospace'; g.textAlign = 'center';
    g.fillText('TU', c.x, c.y - 22);
    g.restore();
  }

  function snapCam() { var g = camGoal(null, null); S.cam.x = g.x; S.cam.y = g.y; }
  function stepCam(dt) {
    var w = S.world;
    var g = camGoal(w.aimX, w.aimY);
    var k = Math.min(1, dt * 7);
    S.cam.x += (g.x - S.cam.x) * k;
    S.cam.y += (g.y - S.cam.y) * k;
  }

  // =========================================================== disegno
  // di una tela grande quanto la mappa si disegna solo il pezzo che si
  // vede (piu un margine per lo scuotimento): ridisegnarla tutta a ogni
  // fotogramma era lavoro buttato, e sui telefoni pesa
  function pezzo(g, L, cx, cy) {
    var sx = U.clamp(cx - 16, 0, L.w), sy = U.clamp(cy - 16, 0, L.h);
    var sw = Math.min(VIEW_W + 32, L.w - sx), sh = Math.min(VIEW_H + 32, L.h - sy);
    if (sw > 0 && sh > 0) g.drawImage(L.cv, sx, sy, sw, sh, sx, sy, sw, sh);
  }

  function disegna(dt) {
    var w = S.world, lv = S.level, terrain = S.terrain, run = S.run;
    var g = scene.ctx;
    g.setTransform(Q, 0, 0, Q, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = '#05060a';
    g.fillRect(0, 0, VIEW_W, VIEW_H);

    var sh = w.shake || 0;
    var camX = Math.round(S.cam.x + (sh > 0 ? Math.sin(S.time * 142) * sh * 0.6 : 0));
    var camY = Math.round(S.cam.y + (sh > 0 ? Math.cos(S.time * 118) * sh * 0.5 : 0));
    var cam = { x: camX, y: camY };
    var t = w.time || S.time;
    /* con la luce vera: `g` porta le cose illuminate, `a2` (la tela di
       sopra) quelle che fanno luce da sole e i segni, che il buio non tocca */
    var vera = !!(LUCE && LUCE.ok && sopra), a2 = g;
    if (vera) {
      a2 = sopra.ctx;
      a2.setTransform(1, 0, 0, 1, 0, 0); a2.globalCompositeOperation = 'source-over'; a2.globalAlpha = 1;
      a2.clearRect(0, 0, sopra.w, sopra.h);
      a2.setTransform(Q, 0, 0, Q, 0, 0); a2.save(); a2.translate(-camX, -camY);
      LUCE.raccogli(lv, w, cam, { w: VIEW_W, h: VIEW_H }, t);
      if (terrain.toccati) { terrain.toccati = false; LUCE.muri(lv, terrain); }
    }

    g.save();
    g.translate(-camX, -camY);
    pezzo(g, terrain.floor, camX, camY);
    pezzo(g, terrain.ao, camX, camY);
    pezzo(g, terrain.decals, camX, camY);
    if (lv.disegnaVuoti) lv.disegnaVuoti(g, t, cam, VIEW_W, VIEW_H);

    for (var ii = 0; ii < run.items.length; ii++) GK.oggetti.drawItem(g, run.items[ii], t);
    for (var vi = 0; vi < w.enemies.length; vi++) {
      var ve = w.enemies[vi];
      if (ve.boss || ve.custom || ve.ai || ve.dying > 0 || ve.state === 'sleep' || ve.dead) continue;
      if (ve.x < cam.x - ve.vision || ve.x > cam.x + VIEW_W + ve.vision || ve.y < cam.y - ve.vision || ve.y > cam.y + VIEW_H + ve.vision) continue;
      GK.actors.drawVisionCone(g, ve, lv);
    }
    for (var ci = 0; ci < w.corpses.length; ci++) if (!w.corpses[ci].gone && !w.corpses[ci].inMano) GK.actors.drawCorpse(g, w.corpses[ci], t);
    for (var pi = 0; pi < w.pickups.length; pi++) GK.actors.drawGroundWeapon(g, w.pickups[pi], t);
    GK.sangue.draw(g, w);
    for (var ri = 0; ri < lv.props.length; ri++) {
      var pr = lv.props[ri];
      // fuori dallo schermo non si disegna (le mappe ora sono piene di cose)
      if (pr.x < cam.x - 90 || pr.x > cam.x + VIEW_W + 90 || pr.y < cam.y - 90 || pr.y > cam.y + VIEW_H + 90) continue;
      if (pr.custom && GK.arredi.TIPI[pr.type]) GK.arredi.draw(g, pr, t, lv.palette);
      else GK.props.drawProp(g, pr, t, lv.palette);
    }
    for (var ni = 0; ni < run.npc.length; ni++) GK.oggetti.drawSette(g, run.npc[ni], t);
    for (var fi = 0; fi < run.fanciulli.length; fi++) GK.boss.drawFanciullo(g, run.fanciulli[fi], t);
    GK.celesti.drawTelegrafi(g, w, t);

    var cast = [];
    for (var ei = 0; ei < w.enemies.length; ei++) if (!w.enemies[ei].dead) cast.push(w.enemies[ei]);
    var cyb = w.player.cyber;
    if (cyb) {
      // il tuo corpo resta li', in trance; tu sei dentro di lui
      cyb.corpo.t = w.player.t; cyb.corpo.walk = 0;
      cast.push(cyb.corpo);
      cast.push(cyb.e);
    } else if (!w.player.dead) cast.push(w.player);
    cast.sort(function (a, b) { return (a.vola ? 1 : 0) - (b.vola ? 1 : 0) || (a.custom ? 1 : 0) - (b.custom ? 1 : 0) || a.y - b.y; });
    if (vera) LUCE.ombre(g, cast);
    for (var k = 0; k < cast.length; k++) {
      var a = cast[k], segni = a.kind === 'enemy' && !a.boss && !(cyb && a === cyb.e);
      if (a === w.player && a.scudo) disegnaScudo(g, a, t, true);
      GK.actors.drawActor(g, a, t, { marks: segni && !vera });
      if (vera && segni) GK.actors.drawMarks(a2, a, t);
      if (a === w.player && a.scudo) disegnaScudo(g, a, t, false);
      if (a.state === 'sleep' && !a.dormiente) {
        g.save(); g.fillStyle = 'rgba(200,220,255,.75)'; g.font = 'bold 11px Consolas, monospace';
        g.fillText('z', a.x + 10, a.y - 16 - (t * 8 % 8)); g.fillText('Z', a.x + 16, a.y - 24 - (t * 6 % 6)); g.restore();
      }
    }
    for (var ti = 0; ti < w.enemies.length; ti++) {
      var en = w.enemies[ti];
      if (en.dead || !(en.charge > 0) || en.melee || en.ai) continue;
      var al = U.clamp01(en.charge / Math.max(0.001, en.telegraph));
      g.save(); g.globalAlpha = 0.14 + al * 0.4; g.strokeStyle = '#ff8a5a'; g.lineWidth = 1; g.setLineDash([7, 7]);
      g.beginPath(); g.moveTo(en.x, en.y); g.lineTo(w.player.x, w.player.y); g.stroke(); g.restore();
    }
    var p = w.player;
    if (cyb) disegnaCyber(g, p, cyb, t);
    if (p.swingFx) {
      var spec = W.wspec(p.weapon.id);
      FX.drawSlash(g, p.x, p.y, p.swingFx.ang, p.swingFx.arc, 1 - p.swingFx.t / p.swingFx.max, p.swingFx.reach, spec.anim === 'blunt' ? '#ffd8a0' : '#dff2ff');
    }
    FX.drawBullets(a2, w);
    FX.draw(g, w, t);
    GK.celesti.disegnaPericoli(a2, w, t);
    GK.boss.drawSpettacoli(g, w, t);
    if (p.muzzle) FX.drawMuzzle(a2, p.muzzle.x, p.muzzle.y, p.muzzle.ang, p.muzzle.size);
    for (var mi = 0; mi < w.enemies.length; mi++) {
      var me = w.enemies[mi];
      if (me.muzzle) FX.drawMuzzle(a2, me.muzzle.x, me.muzzle.y, me.muzzle.ang, me.muzzle.size, '#ffb86b');
    }
    if (!vera) pezzo(g, terrain.walls, camX, camY);
    for (var di = 0; di < lv.doors.length; di++) GK.props.drawDoor(g, lv.doors[di], lv.palette);
    for (var gi = 0; gi < lv.glass.length; gi++) GK.props.drawGlass(g, lv.glass[gi], t);
    for (var ki = 0; ki < lv.gates.length; ki++) if (lv.gates[ki].open < 1) GK.oggetti.drawGate(g, lv.gates[ki], t);
    g.restore();

    if (vera) { a2.restore(); g = a2; }   // da qui in poi si disegna sulla tela di sopra
    else {
      GK.lighting.render(lights, lv, w, cam, { w: VIEW_W, h: VIEW_H }, t);
      g.globalCompositeOperation = 'multiply';
      g.drawImage(lights.light.cv, 0, 0, VIEW_W, VIEW_H);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(lights.fog.cv, 0, 0, VIEW_W, VIEW_H);
    }

    // quello che si vede anche al buio: carte, navetta attiva, e col Terzo Occhio tutti
    g.save(); g.translate(-camX, -camY);
    g.globalCompositeOperation = 'lighter';
    for (var ij = 0; ij < run.items.length; ij++) {
      var it = run.items[ij];
      if (it.preso || (it.id.indexOf('carta') !== 0 && it.id !== 'scatola')) continue;
      g.fillStyle = U.rgba((GK.oggetti.INFO[it.id] || {}).col || '#fff', 0.25 + 0.2 * Math.sin(t * 5));
      g.beginPath(); g.arc(it.x, it.y, 12, 0, U.TAU); g.fill();
    }
    if (run.navetta && run.navetta.attiva) {
      g.strokeStyle = 'rgba(154,255,90,' + (0.4 + 0.3 * Math.sin(t * 4)) + ')'; g.lineWidth = 2;
      g.beginPath(); g.arc(run.navetta.x, run.navetta.y, 40 + Math.sin(t * 3) * 4, 0, U.TAU); g.stroke();
    }
    if (p.occhioT > 0) {
      for (var oi = 0; oi < w.enemies.length; oi++) {
        var oe = w.enemies[oi];
        if (oe.dead || oe.dying > 0) continue;
        g.strokeStyle = oe.boss ? 'rgba(255,60,40,.8)' : 'rgba(255,210,110,.75)'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(oe.x, oe.y - (oe.vola ? 10 : 0), (oe.rad || 12) + 6, 0, U.TAU); g.stroke();
        g.fillStyle = 'rgba(255,200,90,.25)'; g.beginPath(); g.arc(oe.x, oe.y - (oe.vola ? 10 : 0), (oe.rad || 12) + 2, 0, U.TAU); g.fill();
      }
    }
    g.restore();

    // l'Occhio dietro a tutto: piu sali, piu si vede
    var fr = run.K.fronte;
    if (fr >= 2) {
      var aimA = p.aim;
      GK.occhio.fondale(g, VIEW_W, VIEW_H, S.time, fr, Math.cos(aimA), Math.sin(aimA), ((run.id === 'c10' ? 1.6 : 1) + (S.occhioFlash || 0) * 2) * (vera ? 0.42 : 1));
    }
    S.occhioFlash = Math.max(0, (S.occhioFlash || 0) - dt * 0.8);
    if (p.occhioT > 0) {
      var ov = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
      ov.addColorStop(0, 'rgba(255,200,80,0)'); ov.addColorStop(1, 'rgba(255,170,40,.28)');
      g.fillStyle = ov; g.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    if (S.mode === 'gioco' && !inPausa() && input.mouse.inside && !touch) mirino(g, input.mouse.x, input.mouse.y, w);

    if (vera) { luceVera(dt, w, lv, p, cam, t); return; }
    GK.post.apply(ctx, scene, post, {
      bloom: !touch, hit: w.hitFx || 0,
      chroma: (w.frozen > 0 ? 0.3 : 0) + (w.edwardStop > 0 ? 0.8 : 0) + (S.slow > 0 ? 0.5 : 0),
      frozen: w.frozenMax > 0 ? U.clamp01(w.frozen / 0.6) : 0,
      rage: w.rage || 0, time: S.time,
    });
    if (w.edwardStop > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(255,120,110,.6)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
    }
    if (p.hp <= 2 && !p.dead) {
      ctx.save(); ctx.globalAlpha = 0.18 + 0.12 * Math.sin(S.time * 6);
      var vg = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.3, canvas.width / 2, canvas.height / 2, canvas.width * 0.6);
      vg.addColorStop(0, 'rgba(120,0,10,0)'); vg.addColorStop(1, 'rgba(160,0,16,1)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
    }
    applicaGlitch(dt);
  }

  // tutto allo shader: luci, muri, umido, colpi, tempo fermo, glitch
  function luceVera(dt, w, lv, p, cam, t) {
    var c = U.hex2rgb(lv.palette.ambient), n = U.hex2rgb(lv.palette.neon || '#88aaff'), b = (lv.dark ? 0.44 : 1) * (w.alert ? 0.82 : 1), gl = S.gl, k = S.palluce || (S.palluce = {});
    // il glitch va da solo, ogni tanto, come prima
    gl.next -= dt;
    if (gl.next <= 0) { gl.next = 2 + Math.random() * 5; gl.pow = Math.max(gl.pow, 0.15); gl.spike = Math.max(gl.spike, 0.05); }
    if (gl.spike > 0) { gl.spike -= dt; if (gl.spike <= 0) gl.pow = 0; }
    k.cam = cam; k.vista = k.vista || { w: VIEW_W, h: VIEW_H }; k.t = S.time; k.tu = p;
    k.ambiente = [(c.r * 0.00300 + 0.030) * b, (c.g * 0.00300 + 0.034) * b, (c.b * 0.00340 + 0.048) * b];
    k.tinta = [n.r / 255, n.g / 255, n.b / 255];
    k.scuro = lv.dark ? 0.34 : 0.46; k.umido = lv.umido == null ? 0.62 : lv.umido; k.nebbia = lv.dark ? 1.25 : 1; k.alt = 0.066;
    k.croma = (w.frozen > 0 ? 0.3 : 0) + (w.edwardStop > 0 ? 0.8 : 0) + (S.slow > 0 ? 0.6 : 0);
    k.colpo = U.clamp01(w.hitFx || 0); k.gelo = w.frozenMax > 0 ? U.clamp01(w.frozen / 0.6) : 0; k.rabbia = U.clamp01(w.rage || 0);
    k.fermo = w.edwardStop > 0 ? 1 : 0; k.bassa = p.hp <= 2 && !p.dead ? 1 : 0; k.glitch = gl.spike > 0 ? gl.pow : 0;
    LUCE.disegna(lv, scene, sopra, k);
  }

  function mirino(g, x, y, w) {
    var p = w.player, spec = W.wspec(p.weapon.id);
    var dead = spec.kind === 'gun' && p.weapon.ammo <= 0;
    g.save(); g.translate(x, y);
    g.strokeStyle = dead ? 'rgba(255,47,109,0.9)' : 'rgba(255,226,122,0.9)';
    g.lineWidth = 1.4;
    var r = spec.kind === 'gun' ? 5 + spec.spread * 90 : 8;
    g.beginPath();
    g.moveTo(-r - 5, 0); g.lineTo(-r, 0); g.moveTo(r, 0); g.lineTo(r + 5, 0);
    g.moveTo(0, -r - 5); g.lineTo(0, -r); g.moveTo(0, r); g.lineTo(0, r + 5);
    g.stroke();
    g.globalAlpha = 0.5; g.beginPath(); g.arc(0, 0, r, 0, U.TAU); g.stroke();
    g.restore();
  }

  // il glitch di GODKILLER I: tagli orizzontali e un colore che scappa
  function applicaGlitch(dt) {
    var gl = S.gl;
    gl.next -= dt;
    if (gl.next <= 0) { gl.next = 2 + Math.random() * 5; gl.pow = Math.max(gl.pow, 0.15); gl.spike = Math.max(gl.spike, 0.05); }
    if (gl.spike <= 0) return;
    gl.spike -= dt;
    var Wc = canvas.width, Hc = canvas.height;
    var n = 2 + Math.floor(gl.pow * 6);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (var i = 0; i < n; i++) {
      var y = Math.random() * Hc, h = 3 + Math.random() * (10 + gl.pow * 40);
      var dx = (Math.random() - 0.5) * (14 + gl.pow * 70) * Q;
      ctx.drawImage(canvas, 0, y, Wc, h, dx, y, Wc, h);
    }
    if (gl.pow > 0.3) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.18 * gl.pow;
      ctx.drawImage(canvas, (4 + gl.pow * 6) * Q, 0);
    }
    ctx.restore();
    if (gl.spike <= 0) gl.pow = 0;
  }

  // =========================================================== HUD
  var hudCache = {};
  function setH(id, html) { if (hudCache[id] === html) return; hudCache[id] = html; document.getElementById(id).innerHTML = html; }
  function fmt(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/\[([^\]]+)\]/g, '<b>[$1]</b>'); }
  function hud(dt) {
    var w = S.world, run = S.run, p = w.player;
    if (!run) return;
    var v = '';
    for (var i = 0; i < p.maxHp; i++) v += '<i class="' + (i < p.hp ? 'on' : '') + '"></i>';
    setH('h-vita', v);
    document.getElementById('h-vita').classList.toggle('bassa', p.hp <= 2);
    var ar = '';
    for (var a = 0; a < p.armorMax; a++) ar += a < p.armor ? '<i></i>' : '<i style="opacity:.2"></i>';
    setH('h-armor', ar);
    var inv = '<span>✚ ' + run.razioni + '</span>';
    for (var k = 1; k <= 4; k++) if (run.x.carte[k]) inv += '<span class="card" style="background:' + GK.oggetti.INFO['carta' + k].col + '">' + k + '</span>';
    setH('h-inv', inv);
    setH('h-obj', fmt(run.M.obiettivo ? run.M.obiettivo(run.x) : ''));
    var al = document.getElementById('h-allarme');
    var at = w.alert && !run.finito ? (run.allarmeTesto.indexOf('evasione') === 0 ? 'EVASIONE ' + run.allarmeTesto.slice(9) : '! ALLERTA !') : '';
    setH('h-allarme', at);
    al.classList.toggle('evasione', at.indexOf('EVASIONE') === 0);
    var b = w.boss, hb = document.getElementById('h-boss');
    var bon = b && !b.dead && !(b.dying > 0) && !b.dormiente;
    hb.classList.toggle('on', !!bon);
    if (bon) {
      setH('h-bossnome', (b.name || '') + (b.invuln && !(b.entrata > 0) ? ' · SCHERMATO' : '') + (b.fase > 1 ? ' · ' + NV.ROMANI[b.fase] : ''));
      document.getElementById('h-bossvita').style.width = Math.max(0, b.hp / b.maxHp * 100) + '%';
    }
    var spec = W.wspec(p.weapon.id);
    setH('h-arma', spec.name + (spec.kind === 'gun' ? '<em class="' + (p.weapon.ammo <= 0 ? 'vuota' : '') + '">' + p.weapon.ammo + ' / ' + spec.ammoMax + '</em>' : ''));
    var po = '';
    L.PERK_ORDER.forEach(function (id) {
      var lvl = p.perkLevels[id] || 0;
      if (!lvl) return;
      var st = GK.combat.perkStatus(w, id);
      var frac = st.total ? st.cd / st.total : 0;
      po += '<div class="' + (st.ready ? 'pronto' : '') + '"><b>' + L.PERKS[id].key + '</b>' + L.PERKS[id].icon + '<i style="height:' + Math.round(frac * 100) + '%"></i></div>';
    });
    setH('h-poteri', po);
    GK.oggetti.drawRadar(document.getElementById('radar'), w, { items: run.items, uscita: run.navetta, uscitaAttiva: run.navetta && run.navetta.attiva, allarmeTesto: run.allarmeTesto }, S.time);
    // l'icona dell'Occhio: guarda dove guardi tu
    var fr = run.K.fronte;
    GK.occhio.icona(document.getElementById('h-occhio'), fr, S.time, Math.cos(p.aim) * 0.8, Math.sin(p.aim) * 0.8, S.occhioFlash > 0.5);
    document.getElementById('hud').classList.toggle('sporco', fr >= 4);
    var pr = document.getElementById('h-prompt');
    var ptxt = inPausa() ? '' : S.prompt;
    if (touch) ptxt = ptxt.replace(/^E  /, '☝  ').replace(/^SPAZIO  /, '☝  ').replace(/^CLIC SUL CORPO  /, '☝ IL CORPO  ').replace(/^CLIC  LANCIA IL CORPO · E  POSALO/, 'TOCCA  LANCIA IL CORPO');
    setH('h-prompt', fmt(ptxt));
    pr.classList.toggle('on', !!ptxt);
    S.toastT -= dt;
    var to = document.getElementById('h-toast');
    var ttxt = S.toastT > 0 ? S.toast : (w.toast ? w.toast.text : '');
    setH('h-toast', fmt(ttxt));
    to.classList.toggle('on', !!ttxt);
    to.classList.toggle('occhio', ttxt.indexOf("L'OCCHIO") === 0 || ttxt.indexOf('◉') === 0);
  }

  // =========================================================== telefono
  /* ---- I COMANDI DEL TELEFONO ----
     Un dito a sinistra: ci si muove. Il secondo dito, a destra:
       · tenuto premuto = attacca (trascinandolo si mira; le armi da
         fuoco sparano finché lo tieni, quelle bianche menano a ripetizione)
       · tocco veloce = lancia l'arma verso dove hai toccato (a mani
         nude è un pugno)
       · tocco vicino al coniglio (o sulla scritta «☝ …») quando c'è
         qualcosa da usare: un'arma per terra, una porta, una carta, la
         navetta = lo prendi / lo usi
     A mani vuote l'arma che hai sotto i piedi si prende da sola.
     Restano tre tastini: scatto, esecuzione, razione. */
  var dita = { x: 0, y: 0, m: 0, destro: null, attacca: false, attaccato: false };
  var TIENI_MS = 300;   // più lungo del tocco breve dei comandi (280 ms): un tocco non diventa mai un attacco
  function montaTouch() {
    if (!window.ComandiTouch || !window.ComandiTouch.touch) return;
    /* i tasti stanno tutti in basso a destra, attorno al pollice:
       al centro lo scatto (il più usato), sull'arco la razione e i
       poteri, uno per tasto, con l'attesa che si riempie. */
    var C0 = 44;   // centro dello scatto, dal bordo in basso a destra
    function slot(k) {
      // primo giro: tre posti (a sinistra, in diagonale, sopra); il
      // secondo giro, più largo, altri tre in mezzo
      var giro = k < 3 ? 0 : 1, n = giro ? k - 3 : k;
      var R = giro ? 152 : 88, a = giro ? (0.3 + n * 0.48) : n * Math.PI / 4;
      return [C0 + Math.cos(a) * R - 23, C0 + Math.sin(a) * R - 23];
    }
    function poteriAvuti() {
      var p = S.world && S.world.player;
      return p ? L.PERK_ORDER.filter(function (id) { return p.perkLevels[id] > 0; }) : [];
    }
    var tasti = [
      { icona: '»', nome: 'scatto', tasto: 'ShiftLeft', classe: 'grande', pos: [C0 - 30, C0 - 30] },
      { icona: '✚', nome: 'razione', tasto: 'KeyH', pos: slot(0), mostra: function () { return !!(S.run && S.run.razioni > 0); } },
    ];
    L.PERK_ORDER.forEach(function (id) {
      var d = L.PERKS[id];
      tasti.push({
        icona: d.icon, nome: d.name.toLowerCase().split(' ')[0].slice(0, 7), tasto: L.perkCodice(id),
        mostra: function () { return poteriAvuti().indexOf(id) >= 0; },
        pos: function () { return slot(1 + poteriAvuti().indexOf(id)); },
        carica: function () {
          var st = S.world && GK.combat.perkStatus(S.world, id);
          return st && st.total ? st.cd / st.total : 0;
        },
      });
    });
    window.ComandiTouch.monta({
      piccoli: true,
      arco: true,
      attivo: function () { return S.mode === 'gioco' && !inPausa(); },
      muovi: { su: 'KeyW', giu: 'KeyS', sinistra: 'KeyA', destra: 'KeyD' },
      mira: {
        modo: 'funzione',
        fn: function (x, y, spara, m) { dita.x = x; dita.y = y; dita.m = m || 0; },
        tap: toccoBreve
      },
      tocco: function (x, y) { toccoBreve(x, y, true); },
      tasti: tasti,
    });
    /* il dito destro appoggiato: lo si guarda prima dei comandi (in
       cattura), che poi se lo tengono per la levetta */
    var destra = function (e) { return e.clientX >= (window.innerWidth || screen.width) * 0.46; };
    window.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || dita.destro || !destra(e)) return;
      if (e.target && e.target.closest && e.target.closest('.ru, .tz button')) return;
      if (S.mode !== 'gioco' || inPausa()) return;
      dita.destro = { id: e.pointerId, t0: performance.now() };
      dita.attaccato = false;
    }, true);
    var alzato = function (e) { if (dita.destro && e.pointerId === dita.destro.id) dita.destro = null; };
    window.addEventListener('pointerup', alzato, true);
    window.addEventListener('pointercancel', alzato, true);
  }

  /* dal tocco sullo schermo al punto del mondo */
  function puntoDa(x, y) {
    var r = canvas.getBoundingClientRect();
    var vx = (x - r.left) / r.width * VIEW_W, vy = (y - r.top) / r.height * VIEW_H;
    return { vx: vx, vy: vy, x: vx + S.cam.x, y: vy + S.cam.y };
  }

  /* sinistra: il tocco è caduto sulla metà della levetta del passo
     (il coniglio e chi gli sta accanto spesso stanno lì): vale solo per
     la presa e per prendere/usare, mai per lanciare */
  function toccoBreve(x, y, sinistra) {
    var w = S.world;
    if (!w || S.mode !== 'gioco' || inPausa()) return;
    if (!sinistra && dita.attaccato) { dita.attaccato = false; return; }
    if (sinistra) {
      var fatto = toccoVicino(x, y);
      if (fatto) { input.mouse.leftQueue = false; input.mouse.left = false; }
      return;
    }
    if (toccoVicino(x, y)) return;
    var p = w.player, q = puntoDa(x, y);
    /* se no si punta dove hai toccato, e si lancia (a mani nude: pugno) */
    input.mouse.x = q.vx; input.mouse.y = q.vy;
    p.aim = Math.atan2(q.y - p.y, q.x - p.x);
    if (W.wspec(p.weapon.id).id !== 'fist') input.mouse.rightQueue = true;
    else input.mouse.leftQueue = true;
  }

  /* il tocco su qualcosa che hai accanto: la scritta, l'arma, il nemico.
     true se è servito a qualcosa */
  function toccoVicino(x, y) {
    var w = S.world;
    var p = w.player, q = puntoDa(x, y);
    /* sulla cosa da usare, vicino: si prende / si usa */
    var scritta = document.getElementById('h-prompt').getBoundingClientRect();
    var suScritta = x >= scritta.left - 20 && x <= scritta.right + 20 && y >= scritta.top - 20 && y <= scritta.bottom + 20;
    if (suScritta && /^SPAZIO  /.test(S.prompt || '')) { window.ComandiTouch.batti('Space'); return true; }
    if (/^E  /.test(S.prompt || '') && (suScritta || U.dist(q.x, q.y, p.x, p.y) < 110)) { window.ComandiTouch.batti('KeyE'); return true; }
    if (/^SPAZIO  /.test(S.prompt || '') === false && /^CLIC SUL CORPO/.test(S.prompt || '') && suScritta) {
      var cv = GK.combat.corpoA(w, p.x, p.y, 40);
      if (cv && GK.combat.prendiScudo(w, cv)) return true;
    }
    var preso = null, pd = 48;
    for (var i = 0; i < w.enemies.length; i++) {
      var e = w.enemies[i];
      if (e.dead || e.dying > 0 || e.camera) continue;
      var de = U.dist(q.x, q.y, e.x, e.y);
      if (de < pd) { pd = de; preso = e; }
    }
    if (preso) {
      var r = GK.combat.playerPresa(w, preso);
      if (r === true) return true;
      if (r === 'stordisci') { toast('STORDISCILO PRIMA · lanciagli addosso qualcosa', 1.8); audio.play('deny', { vol: 0.6 }); return true; }
    }
    /* hai toccato un nemico a terra: te lo tiri su come scudo */
    var corpo = GK.combat.corpoA(w, q.x, q.y, 40);
    if (corpo && !p.cyber && GK.combat.prendiScudo(w, corpo)) return true;
    return false;
  }

  /* a ogni fotogramma: il dito tenuto attacca, e a mani vuote si raccoglie */
  function comandiDita() {
    var w = S.world;
    if (!w || S.mode !== 'gioco' || inPausa()) {
      if (dita.attacca) { input.mouse.left = false; dita.attacca = false; }
      return;
    }
    var p = w.player;
    var tiene = dita.destro && (dita.m > 0.25 || performance.now() - dita.destro.t0 > TIENI_MS);
    if (tiene && !p.dead) {
      var ang = dita.m > 0.25 ? Math.atan2(dita.y, dita.x) : p.aim;
      input.mouse.x = p.x - S.cam.x + Math.cos(ang) * 140;
      input.mouse.y = p.y - S.cam.y + Math.sin(ang) * 140;
      if (W.wspec(p.weapon.id).kind === 'gun') input.mouse.left = true;
      else if (p.cd <= 0) input.mouse.leftQueue = true;
      dita.attacca = true;
      dita.attaccato = true;
    } else if (dita.attacca) {
      input.mouse.left = false;
      dita.attacca = false;
    }
    /* a mani vuote: l'arma sotto i piedi si prende da sola */
    if (!p.dead && W.wspec(p.weapon.id).id === 'fist') {
      for (var i = 0; i < w.pickups.length; i++) {
        var pk = w.pickups[i];
        if (pk.settled && U.dist2(p.x, p.y, pk.x, pk.y) < 46 * 46) { GK.combat.playerPickup(w); break; }
      }
    }
  }

  // =========================================================== via
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // per le prove: fa correre il gioco di 'sec' secondi senza aspettare i fotogrammi
  function avanza(sec) {
    var n = Math.round(sec / STEP);
    for (var i = 0; i < n; i++) {
      S.time += STEP;
      GK.codec.update(STEP, S.time);
      if (S.mode === 'gioco' && S.world && !inPausa()) passo(STEP);
      else if (S.mode === 'fronte') { S.fronteT += STEP; if (S.fronteT > 4.2) { nascondi('scr-fronte'); S.mode = 'nave'; var f = S.fronteFatto; S.fronteFatto = null; if (f) f(); } }
      else if (S.mode === 'fine') aggiornaFine(STEP);
    }
  }

  GK.main = {
    get state() { return S; }, glitch: glitch, scena: scena, toast: toast, avanza: avanza,
    parti: parti, allaNave: allaNave, nuovaGuerra: nuovaGuerra,
  };
}(window.GK));
