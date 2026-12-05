// ============================================================
// main.js — GODKILLER: LA FORNACE.
// Il ciclo, la camera, il disegno (dal motore di GODKILLER II),
// e la campagna: settori in fila, carte, cancelli, allarme e
// rinforzi, codec, boss, morte e continua, il finale.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, TILE = GK.gen.TILE, W = GK.weapons, E = GK.enemy, FX = GK.fx, ST = GK.storia;
  var VIEW_W = 800, VIEW_H = 450, STEP = 1 / 60;
  var SAVE_KEY = 'godkiller-fornace-v2';
  var dentro = window.self !== window.top;

  var canvas, ctx, stage, input, audio, scene, lights, post, Q = 1;
  var touch = (function () {
    try {
      if (/[?&]touch=1\b/.test(location.search)) return true;
      if (matchMedia('(pointer: fine)').matches) return false;
      if (matchMedia('(pointer: coarse)').matches) return true;
    } catch (e) { }
    return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  })();

  var S = {
    mode: 'titolo', world: null, terrain: null, level: null, mappa: null, camp: null,
    cam: { x: 0, y: 0 }, time: 0, acc: 0, last: 0,
    paused: false, nota: false, transizione: false, coda: [],
    gl: { spike: 0, pow: 0, next: 3 },
    toastT: 0, toast: '', prompt: '', timers: [], prevAlert: false,
    opts: { musica: true, effetti: true, sangue: true },
  };

  // =========================================================== salvataggi
  function leggiSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }
  function scriviSave(o) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (e) { } }
  function nuovoCamp() {
    return {
      crediti: 0, settore: 1, carte: {}, flag: {}, razioni: 1,
      perks: { stop: 0, blink: 0, dance: 0, super: 0 },
      arma: { id: 'knife', ammo: 0 }, giubbotto: false,
      contatti: ['direttore'],
      stats: { uccisi: 0, esecuzioni: 0, allarmi: 0, continua: 0, tempo: 0 },
    };
  }
  var PERSISTE = ['crediti', 'settore', 'carte', 'flag', 'razioni', 'perks', 'arma', 'giubbotto', 'contatti', 'stats'];
  function istantanea(c) { var o = {}; PERSISTE.forEach(function (k) { o[k] = JSON.parse(JSON.stringify(c[k])); }); return o; }
  function salvaCheckpoint() {
    var c = S.camp; c.inizio = istantanea(c);
    var o = istantanea(c); o.opts = S.opts;
    scriviSave(o);
  }

  // =========================================================== avvio
  function boot() {
    canvas = document.getElementById('game');
    stage = document.getElementById('stage');
    ctx = canvas.getContext('2d');
    if (touch) document.body.classList.add('touch');

    input = new GK.Input();
    input.view = { x: 0, y: 0, w: VIEW_W, h: VIEW_H };
    input.attach(canvas);
    audio = new GK.Audio2();
    GK.codec.init(audio);

    var sv = leggiSave();
    if (sv && sv.opts) S.opts = sv.opts;
    applicaOpzioni();

    window.addEventListener('resize', resize);
    resize();
    collegaBottoni();
    aggiornaTitolo();
    mostra('scr-titolo');
    audio.setLayer('title');

    function unlock() { audio.unlock(); applicaOpzioni(); }
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });

    window.__gkCentro = function () {
      var w = S.world; if (!w) return null;
      var p = w.player, r = canvas.getBoundingClientRect();
      return { x: r.left + (p.x - S.cam.x) / VIEW_W * r.width, y: r.top + (p.y - S.cam.y) / VIEW_H * r.height };
    };
    montaTouch();
    if (/[?&]da=museo\b/.test(location.search)) {
      var ts = document.getElementById('tosite');
      ts.href = '../museo.html?stanza=ministero&x=1340';
      ts.innerHTML = '&larr; IL MINISTERO DELLA CARNE';
    }
    document.getElementById('tosite').classList.toggle('on', !dentro);
    document.getElementById('pa-esci').style.display = dentro ? '' : 'none';
    document.getElementById('fi-esci').style.display = dentro ? '' : 'none';

    requestAnimationFrame(frame);
  }

  function resize() {
    var aw = window.innerWidth, ah = window.innerHeight;
    var w = Math.min(aw, ah * (VIEW_W / VIEW_H)), h = w * (VIEW_H / VIEW_W);
    stage.style.width = Math.round(w) + 'px';
    stage.style.height = Math.round(h) + 'px';
    stage.style.setProperty('--u', (w / VIEW_W).toFixed(4) + 'px');
    var dpr = window.devicePixelRatio || 1;
    Q = U.clamp((w * dpr) / VIEW_W, 1, 2);
    canvas.width = Math.round(VIEW_W * Q);
    canvas.height = Math.round(VIEW_H * Q);
    scene = U.layer(canvas.width, canvas.height);
    lights = GK.lighting.create(canvas.width, canvas.height);
    post = GK.post.create(canvas.width, canvas.height);
  }

  function applicaOpzioni() {
    audio.setMusicMuted(S.opts.musica === false);
    audio.setSfxMuted(S.opts.effetti === false);
    if (S.world) S.world.gore = S.opts.sangue !== false;
    var m = document.getElementById('o-musica'), f = document.getElementById('o-effetti'), s = document.getElementById('o-sangue');
    if (m) m.checked = S.opts.musica !== false;
    if (f) f.checked = S.opts.effetti !== false;
    if (s) s.checked = S.opts.sangue !== false;
  }

  // =========================================================== schermi
  var SCHERMI = ['scr-titolo', 'scr-comandi', 'scr-briefing', 'scr-pausa', 'scr-morte', 'scr-nota', 'scr-fine'];
  function mostra(id) { document.getElementById(id).classList.add('on'); }
  function nascondi(id) { document.getElementById(id).classList.remove('on'); }
  function nascondiTutti() { SCHERMI.forEach(nascondi); }
  function visibile(id) { return document.getElementById(id).classList.contains('on'); }

  function aggiornaTitolo() {
    var sv = leggiSave();
    var b = document.getElementById('m-continua');
    var ok = sv && sv.settore && !sv.finito;
    b.disabled = !ok;
    b.textContent = ok ? 'CONTINUA · SETTORE ' + sv.settore : 'CONTINUA';
  }

  function collegaBottoni() {
    document.getElementById('ui').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act]');
      if (!b) return;
      audio.unlock();
      audio.play('ui', { vol: 0.7 });
      var a = b.getAttribute('data-act');
      if (a === 'nuova') apriBriefing();
      else if (a === 'continua') continua();
      else if (a === 'comandi') { S.dalComandi = visibile('scr-pausa') ? 'scr-pausa' : 'scr-titolo'; nascondi(S.dalComandi); mostra('scr-comandi'); }
      else if (a === 'chiudi-comandi') { nascondi('scr-comandi'); mostra(S.dalComandi || 'scr-titolo'); }
      else if (a === 'parti' || a === 'salta') iniziaNuova();
      else if (a === 'riprendi') pausa(false);
      else if (a === 'rifai') { pausa(false); rifaiSettore(false); }
      else if (a === 'titolo') alTitolo();
      else if (a === 'esci') esci();
      else if (a === 'continua-morte') rifaiSettore(true);
      else if (a === 'chiudi-nota') chiudiNota();
    });
    document.getElementById('b-codec').addEventListener('click', function () { apriRubrica(); });
    document.getElementById('b-pausa').addEventListener('click', function () { if (S.mode === 'gioco') pausa(!S.paused); });
    ['o-musica', 'o-effetti', 'o-sangue'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', function (e) {
        var k = id === 'o-musica' ? 'musica' : id === 'o-effetti' ? 'effetti' : 'sangue';
        S.opts[k] = e.target.checked;
        applicaOpzioni();
        var sv = leggiSave(); if (sv) { sv.opts = S.opts; scriviSave(sv); }
      });
    });
  }

  function esci() {
    if (dentro) { try { window.parent.postMessage('gk-fornace-exit', '*'); } catch (e) { } }
    else location.href = document.getElementById('tosite').href;
  }

  function alTitolo() {
    nascondiTutti();
    GK.codec.chiudi();
    S.mode = 'titolo'; S.paused = false; S.world = null; S.coda = []; S.timers = [];
    document.getElementById('hud').classList.remove('on');
    stage.classList.remove('gioca');
    aggiornaTitolo();
    mostra('scr-titolo');
    document.getElementById('tosite').classList.toggle('on', !dentro);
    audio.setLayer('title');
  }

  // ------------------------------------------------- briefing
  function apriBriefing() {
    nascondiTutti();
    mostra('scr-briefing');
    S.mode = 'briefing';
    S.brief = { i: 0, c: 0, t: 0 };
    document.getElementById('br-testo').innerHTML = '';
    audio.play('codec', { vol: 0.8 });
    disegnaMappaBriefing();
  }
  function aggiornaBriefing(dt) {
    var b = S.brief; if (!b) return;
    var righe = ST.BRIEFING;
    b.t += dt;
    var box = document.getElementById('br-testo');
    if (b.i < righe.length) {
      var prima = Math.floor(b.c);
      b.c += dt * 60;
      var r = righe[b.i];
      if (Math.floor(b.c) !== prima && prima % 3 === 0) audio.play('blip', { vol: 0.5 });
      var ps = box.querySelectorAll('p');
      var p = ps[b.i];
      if (!p) { p = document.createElement('p'); box.appendChild(p); }
      p.innerHTML = fmt(r.slice(0, Math.floor(b.c)));
      if (b.c >= r.length + 18) { b.i++; b.c = 0; }
      box.scrollTop = box.scrollHeight;
    }
    var rc = document.getElementById('br-ritratto');
    rc.getContext('2d').drawImage(GK.codec.ritratto('direttore', S.time, Math.random() < 0.03), 0, 0);
  }
  function fmt(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/\[([^\]]+)\]/g, '<b>[$1]</b>'); }
  function disegnaMappaBriefing() {
    var c = document.getElementById('br-mappa'), g = c.getContext('2d');
    g.fillStyle = '#020a06'; g.fillRect(0, 0, 300, 200);
    g.strokeStyle = 'rgba(154,255,200,.15)';
    for (var x = 0; x < 300; x += 15) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 200); g.stroke(); }
    for (var y = 0; y < 200; y += 15) { g.beginPath(); g.moveTo(0, y); g.lineTo(300, y); g.stroke(); }
    var B = [[20, 140, 90, 44, '1 PIAZZALE'], [120, 140, 80, 44, '2 CELLE'], [120, 80, 80, 48, '3 CENTRALE'], [210, 70, 80, 70, '4 FORNACE'], [210, 12, 80, 46, '5 ???']];
    g.font = '11px Consolas, monospace';
    B.forEach(function (b, i) {
      g.strokeStyle = i === 4 ? 'rgba(255,60,60,.8)' : 'rgba(154,255,200,.8)'; g.lineWidth = 1.5;
      g.strokeRect(b[0], b[1], b[2], b[3]);
      g.fillStyle = i === 4 ? '#ff6a6a' : '#9affc8'; g.fillText(b[4], b[0] + 5, b[1] + 15);
    });
    g.fillStyle = '#ff2f6d'; g.beginPath(); g.arc(30, 178, 4, 0, 7); g.fill();
    g.fillText('ENTRATA: FOGNA', 40, 196 - 14);
  }

  // =========================================================== partite
  function iniziaNuova() {
    S.brief = null;
    S.camp = nuovoCamp();
    S.camp.inizio = istantanea(S.camp);
    caricaSettore(1);
  }
  function continua() {
    var sv = leggiSave();
    if (!sv || !sv.settore) return;
    S.camp = nuovoCamp();
    PERSISTE.forEach(function (k) { if (sv[k] != null) S.camp[k] = sv[k]; });
    S.camp.inizio = istantanea(S.camp);
    caricaSettore(S.camp.settore);
  }
  function rifaiSettore(morte) {
    var c = S.camp;
    var base = c.inizio || istantanea(c);
    var cont = c.stats.continua + (morte ? 1 : 0);
    var tempo = c.stats.tempo;
    PERSISTE.forEach(function (k) { c[k] = JSON.parse(JSON.stringify(base[k])); });
    c.stats.continua = cont; c.stats.tempo = tempo;
    caricaSettore(c.settore);
  }

  function px(t) { return t * TILE + TILE / 2; }

  function caricaSettore(n) {
    nascondiTutti();
    GK.codec.chiudi();
    var c = S.camp;
    c.settore = n;
    var m = GK.mappe.SETTORI[n]();
    var level = GK.livello.costruisci(m);
    c.generatori = 0; c.valvole = 0;
    c.fanciulli = []; c.items = []; c.trig = []; c.npc = [];
    c.extra = 0; c.rinfT = 4; c.allarmeTesto = '';
    var gigante = null;
    m.speciali.forEach(function (sp) {
      if (sp.tipo === 'generatore') level.addProp('generatore', px(sp.x), px(sp.y), { w: 52, h: 52, hp: 16, explosive: true, custom: true, sid: sp.id });
      else if (sp.tipo === 'valvola') level.addProp('valvola', px(sp.x), px(sp.y), { w: 30, h: 30, hp: 12, explosive: true, custom: true, sid: sp.id });
      else if (sp.tipo === 'gigante') { gigante = { x: px(sp.x), y: px(sp.y) }; level.enemySpawns.push({ x: gigante.x, y: gigante.y, archetype: 'gigante', angle: Math.PI, patrol: [], boss: true }); }
      else if (sp.tipo === 'fanciullo') c.fanciulli.push({ x: px(sp.x), y: px(sp.y), visibile: true, id: sp.id });
    });
    level.props.forEach(function (p) { if (p.type === 'valvola' && gigante) p.verso = gigante; });
    var terrain = GK.terrain.bake(level);
    var world = GK.combat.createWorld(level, { audio: audio, decalCtx: terrain.decals.ctx, terrain: terrain, gore: S.opts.sangue !== false });
    world.gibs = [];
    world.input = input;
    world.hooks = {
      kill: function (e, a, how) { allaMorte(e, a, how); },
      use: usa,
      dice: function (chi, t) { toast((ST.CONTATTI[chi] || {}).nome + ': ' + t, 4.5); },
      rinforzi: function (k, tipo) { for (var i = 0; i < k; i++) rinforzo(tipo); },
    };
    world.enemies.forEach(function (e) { if (e.archetype === 'gigante') e.invuln = true; });

    // il soldato
    var p = world.player;
    p.maxHp = 6; p.hp = 6;
    p.armorMax = c.giubbotto ? 2 : 0; p.armor = p.armorMax;
    p.weapon = W.makeWeapon(c.arma.id, c.arma.id === 'knife' || c.arma.id === 'fist' ? undefined : c.arma.ammo);
    p.perkLevels = { stop: c.perks.stop, blink: c.perks.blink, dance: c.perks.dance, super: c.perks.super };
    p.perkCd = { stop: 0, blink: 0, dance: 0, super: 0 };
    p.colors = { body: '#2b3a4e', trim: '#4e7fa8', visor: '#7fd4ff' };
    p.invuln = 1.2;

    c.items = m.oggetti.filter(function (o) {
      // le carte gia prese non tornano
      return !(o.id.indexOf('carta') === 0 && c.carte[Number(o.id.slice(-1))]);
    }).map(function (o) { return { x: px(o.x), y: px(o.y), id: o.id, testo: o.testo }; });
    c.trig = m.trigger.map(function (t) { return { x: px(t.x), y: px(t.y), r: t.r, id: t.id, fatto: false }; });
    c.npc = m.npc.map(function (q) { return { id: q.id, x: px(q.x), y: px(q.y) }; });
    c.uscita = m.uscita ? { x: px(m.uscita.x), y: px(m.uscita.y) } : null;
    c.uscitaAttiva = false;
    c.rinforzi = m.rinforzi.map(function (r) { return { x: px(r[0]), y: px(r[1]) }; });
    c.nomeSettore = m.nome;

    S.mappa = m; S.level = level; S.terrain = terrain; S.world = world;
    S.mode = 'gioco'; S.paused = false; S.acc = 0; S.timers = []; S.coda = []; S.prevAlert = false; S.mortoT = 0;
    S.transizione = false;
    input.clearAll();
    snapCam();
    salvaCheckpoint();
    document.getElementById('hud').classList.add('on');
    document.getElementById('tosite').classList.remove('on');
    stage.classList.add('gioca');
    var K = ST.CONTRATTI[n];
    banner('CONTRATTO ' + ['', 'I', 'II', 'III', 'IV', 'V'][n] + ' · ' + K.titolo, 'bersaglio: ' + K.bersaglio + (K.paga ? ' · paga ' + K.paga + ' cr' : ''), 4.5);
    c.penT = 14;
    audio.setLayer(m.musica === 'combat' ? 'combat' : 'stealth');
    velo(false);
    dopo(1.6, function () { scena('inizio' + n); });
  }

  function prossimoSettore() {
    var c = S.camp, p = S.world.player;
    if (S.transizione) return;
    S.transizione = true;
    c.arma = { id: p.weapon.id, ammo: p.weapon.ammo };
    audio.play('gate', { vol: 0.8 });
    velo(true);
    setTimeout(function () { c.settore++; c.inizio = istantanea(c); caricaSettore(c.settore); }, 900);
  }

  function velo(on) { document.getElementById('velo').classList.toggle('on', !!on); }

  // =========================================================== scene e codec
  function scena(id, fatto) {
    var righe = ST.SCENE[id];
    if (!righe) { if (fatto) fatto(); return; }
    if (GK.codec.aperto()) { S.coda.push([id, fatto]); return; }
    righe.forEach(function (r) {
      var chi = r[0];
      if (chi === 'nove' || chi === 'edward') return;
      if (S.camp.contatti.indexOf(chi) < 0 && chi !== 'sette') S.camp.contatti.push(chi);
    });
    input.clearAll();
    GK.codec.apri(righe, function () {
      input.clearAll();
      if (fatto) fatto();
      if (S.coda.length) { var q = S.coda.shift(); setTimeout(function () { scena(q[0], q[1]); }, 250); }
    });
  }
  function apriRubrica() {
    if (S.mode !== 'gioco' || GK.codec.aperto() || S.paused || S.transizione) return;
    var c = S.camp;
    var st = statoStoria();
    var lista = c.contatti.filter(function (k) { return k !== 'sette' || !c.flag.sette; });
    GK.codec.rubrica(lista, st, function () { input.clearAll(); });
  }
  function statoStoria() {
    var c = S.camp, w = S.world;
    return { settore: c.settore, flag: c.flag, carte: c.carte, generatori: c.generatori, valvole: c.valvole, razioni: c.razioni, allarme: w && w.alert };
  }

  function apriNota(testo) {
    S.nota = true;
    document.getElementById('no-testo').textContent = testo;
    mostra('scr-nota');
  }
  function chiudiNota() { S.nota = false; nascondi('scr-nota'); input.clearAll(); }

  function pausa(on) {
    if (S.mode !== 'gioco') return;
    S.paused = on;
    input.clearAll();
    if (on) {
      var c = S.camp;
      document.getElementById('pa-stato').textContent = 'SETTORE ' + c.settore + ' · ' + c.nomeSettore + '\n' + ST.obiettivo(statoStoria());
      mostra('scr-pausa');
    } else { nascondi('scr-pausa'); nascondi('scr-comandi'); }
  }

  function dopo(sec, fn) { S.timers.push({ t: sec, fn: fn }); }
  function toast(t, sec) { S.toast = t; S.toastT = sec || 2.4; }
  function banner(t, s, sec) {
    document.getElementById('ban-t').textContent = t;
    document.getElementById('ban-s').textContent = s || '';
    var b = document.getElementById('banner');
    b.classList.add('on');
    clearTimeout(S.banT);
    S.banT = setTimeout(function () { b.classList.remove('on'); }, (sec || 2.6) * 1000);
  }
  function glitch(p) { S.gl.spike = Math.max(S.gl.spike, 0.08 + p * 0.12); S.gl.pow = Math.max(S.gl.pow, p); }

  // =========================================================== la campagna
  function allaMorte(e, ang, how) {
    var c = S.camp, w = S.world;
    var arma = w.player.weapon ? w.player.weapon.id : 'fist';
    if (w.player.finisher) arma = w.player.weapon.id;
    GK.sangue.smembra(w, e, ang, how, arma);
    if (!e.camera) c.stats.uccisi++;
    if (how === 'exec') c.stats.esecuzioni++;
    if (e.drop) { c.items.push({ x: e.x, y: e.y, id: e.drop }); toast('HA LASCIATO CADERE QUALCOSA', 2); }
    else if (!e.mech && !e.boss && Math.random() < 0.07) c.items.push({ x: e.x + 8, y: e.y, id: 'razione' });
    if (e.boss) bossMorto(e);
  }

  // un contratto chiuso: la paga, e il potere che sblocca (il BLINK lo da' Sette)
  function chiudiContratto(n) {
    var c = S.camp, K = ST.CONTRATTI[n];
    c.crediti = (c.crediti || 0) + K.paga;
    toast('CONTRATTO ' + n + ' CHIUSO · +' + K.paga + ' CR' + (K.potere ? ' · POTERE: ' + GK.loadout.PERKS[K.potere].name : ''), 4);
    if (K.potere && K.potere !== 'blink') prendiPerk(K.potere);
  }

  function bossMorto(e) {
    var c = S.camp, w = S.world;
    glitch(1);
    audio.setLayer('extract');
    if (e.archetype === 'capocantiere') { c.flag.boss1 = true; c.uscitaAttiva = true; banner('IL CAPPELLANO DI FERRO', 'contratto I chiuso', 2.6); chiudiContratto(1); dopo(2, function () { scena('boss1'); }); }
    else if (e.archetype === 'madre') { c.flag.boss2 = true; c.uscitaAttiva = true; banner('LA MADRE DEL CORO', 'contratto II chiuso', 2.6); chiudiContratto(2); dopo(2, function () { scena('boss2'); }); }
    else if (e.archetype === 'celebrante') { c.flag.boss3 = true; c.uscitaAttiva = true; banner('IL CELEBRANTE DELLA FLOTTA', 'contratto III chiuso', 2.6); chiudiContratto(3); dopo(2, function () { scena('boss3'); }); }
    else if (e.archetype === 'gigante') {
      c.flag.boss4 = true;
      banner('IL SERAFINO', 'contratto IV chiuso', 3.5); chiudiContratto(4);
      for (var i = 0; i < 9; i++) (function (k) {
        dopo(0.25 * k, function () {
          var a = Math.random() * U.TAU, d = Math.random() * 40;
          var x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
          FX.flash(w, x, y, 320, '#ffb45c', 1.6, 0.35); FX.ring(w, x, y, 10, 160, '#ffd08a', 0.45);
          FX.spark(w, x, y, 0, 30, '#ffd98a'); FX.smoke(w, x, y, 12, '#4a4238', 22); FX.blood(w, x, y, a, 20, 400);
          for (var g = 0; g < 4; g++) GK.sangue.pezzo(w, x, y, Math.random() * U.TAU, ['lamiera', 'budella', 'vite', 'braccio'][g], g === 3 ? 'guardia' : 'gigante', 480);
          if (w.decalCtx) { FX.bakeScorch(w.decalCtx, x, y, 50); FX.bakePool(w.decalCtx, x, y, 30); }
          audio.play('boom', { vol: 1 }); w.shake = Math.min(26, w.shake + 16); glitch(0.7);
        });
      })(i);
      dopo(3.2, function () { c.uscitaAttiva = true; scena('boss4'); });
    }
    else if (e.archetype === 'edward') {
      c.flag.boss5 = true;
      banner("L'ARCANGELO DELL'OCCHIO", 'contratto V chiuso', 3.5);
      w.enemies.forEach(function (o) { if (!o.dead && o !== e) { o.hp = 0; o.dying = 0.1 + Math.random() * 0.6; o.dyingMax = o.dying; o.deathAngle = Math.random() * 6; o.killHow = 'boom'; } });
      dopo(3, function () {
        var f = { x: px(44), y: px(17), visibile: true, finale: true, alpha: 0 };
        c.fanciulli.push(f);
        audio.play('static', { vol: 1 });
        glitch(1);
      });
      dopo(5, function () { scena('fine', fine); });
    }
  }

  function usa() {
    var c = S.camp, p = S.world.player;
    for (var i = 0; i < c.npc.length; i++) {
      var n = c.npc[i];
      if (U.dist(p.x, p.y, n.x, n.y) < 56) {
        if (n.id === 'sette') {
          c.npc.splice(i, 1);
          var nn = n;
          scena('sette', function () { prendiPerk('blink', true); madreArriva(nn); });
          c.npc.push(nn); nn.parlato = true;
          return true;
        }
      }
    }
    if (c.uscita && U.dist(p.x, p.y, c.uscita.x, c.uscita.y) < 46) {
      if (c.uscitaAttiva) prossimoSettore();
      else { toast('L\'ASCENSORE NON RISPONDE', 1.6); audio.play('deny', { vol: 0.8 }); }
      return true;
    }
    return false;
  }

  function madreArriva(n) {
    var c = S.camp, w = S.world;
    c.npc = c.npc.filter(function (q) { return q !== n; });
    c.flag.sette = true;
    // la Madre esce dal muro e Sette finisce sotto di lei
    var e = GK.boss.evoca(w, 'madre', n.x - 30, n.y - 10);
    e.boss = true; w.boss = e; w.bossMaxHp = e.maxHp; w.bossHp = e.hp; w.bossDead = false;
    GK.combat.hitWall(w, n.x, px(26), 30, -Math.PI / 2);
    for (var k = 0; k < 7; k++) GK.sangue.pezzo(w, n.x, n.y, Math.random() * U.TAU, ['testa', 'braccio', 'gamba', 'budella', 'budella', 'busto', 'braccio'][k], 'guardia', 380);
    FX.blood(w, n.x, n.y, 0, 60, 420);
    if (w.decalCtx) { FX.bakePool(w.decalCtx, n.x, n.y, 40); FX.bakePool(w.decalCtx, n.x + 20, n.y + 8, 24); }
    w.shake = 24; glitch(1);
    audio.play('roar', { vol: 1 }); audio.play('gore', { vol: 1 });
    audio.setLayer('combat');
    banner('LA MADRE DEL CORO', 'quando suona la canzone', 3);
    dopo(0.9, function () { scena('madre'); });
  }

  function prendiPerk(id, zitto) {
    var c = S.camp, p = S.world.player;
    c.perks[id] = Math.min(3, (c.perks[id] || 0) + 1);
    if (id !== 'blink' && c.perks[id] < 2 && c.settore >= 4) c.perks[id] = 2;
    p.perkLevels[id] = c.perks[id];
    var nome = GK.loadout.PERKS[id].name;
    var tasto = GK.loadout.PERKS[id].key;
    audio.play('perk', { vol: 1 });
    toast(nome + ' · premi ' + tasto, 3.5);
  }

  function prendi(it) {
    var c = S.camp, w = S.world, p = w.player;
    it.preso = true;
    var inf = GK.oggetti.INFO[it.id] || {};
    audio.play('item', { vol: 0.9 });
    if (it.id.indexOf('carta') === 0) {
      var n = Number(it.id.slice(-1));
      c.carte[n] = true;
      toast(inf.nome + ' PRESA', 2.4);
      scena('carta' + n);
    } else if (it.id === 'razione') {
      c.razioni = Math.min(5, c.razioni + 1);
      toast('RAZIONE · ' + c.razioni + ' · premi H', 2);
    } else if (inf.perk) {
      prendiPerk(inf.perk);
    } else if (it.id === 'giubbotto') {
      c.giubbotto = true; p.armorMax = 2; p.armor = 2;
      toast('GIUBBOTTO · due colpi in piu', 2.6);
    } else if (it.id === 'nota') {
      apriNota(it.testo || '');
    }
  }

  function mangia() {
    var c = S.camp, p = S.world.player;
    if (c.razioni <= 0) { toast('NIENTE RAZIONI', 1.4); audio.play('deny', { vol: 0.6 }); return; }
    if (p.hp >= p.maxHp) { toast('SEI GIA IN FORZE', 1.4); return; }
    c.razioni--;
    p.hp = Math.min(p.maxHp, p.hp + 3);
    audio.play('item', { vol: 0.8 });
    toast('RAZIONE · LIFE +3', 1.6);
  }

  function rinforzo(tipo) {
    var c = S.camp, w = S.world, p = w.player;
    var pts = c.rinforzi.filter(function (q) { return U.dist(q.x, q.y, p.x, p.y) > 320; });
    if (!pts.length) pts = c.rinforzi;
    if (!pts.length) return;
    var q = pts[Math.floor(Math.random() * pts.length)];
    var tt = tipo || [null, 'guardia', 'cultist', 'guardia', 'robot', 'robot'][c.settore];
    var e = GK.boss.evoca(w, tt, q.x, q.y);
    e.rinforzo = true;
    c.extra++;
  }

  function trigger(id) {
    var c = S.camp, w = S.world;
    if (id === 'fanciullo1') { scena('fanciullo1'); return; }
    if (id === 'arena1') { c.flag.cancello1 = true; banner('IL CAPPELLANO DI FERRO', 'il prete fuso nella corazza', 2.6); audio.setLayer('combat'); scena('arena1'); return; }
    if (id === 'fornace') { c.flag.fornace = true; banner('IL SERAFINO', 'il piu alto dei cori', 3); audio.setLayer('combat'); scena('fornace'); return; }
    if (id === 'rivela3') { scena('rivela3', function () { c.flag.rivela3 = true; c.contatti = c.contatti.filter(function (k) { return k !== 'direttore'; }); glitch(1); }); return; }
    if (id === 'trono') { c.flag.trono = true; banner("L'ARCANGELO DELL'OCCHIO", 'la guardia di chi ti legge', 3); audio.setLayer('combat'); scena('trono'); return; }
    scena(id);
  }

  function generatoreGiu(n) {
    var c = S.camp, w = S.world;
    if (n === 1) scena('gen');
    else if (n === 2) scena('gen2');
    else if (n === 3) {
      c.flag.gen3done = true;
      S.level.dark = true;
      banner('BLACKOUT', 'la flotta e senza luce', 2.6);
      glitch(1);
      scena('gen3', function () {
        scena('boss3intro', function () {
          var e = GK.boss.evoca(w, 'celebrante', px(28), px(18));
          e.boss = true; w.boss = e; w.bossMaxHp = e.maxHp; w.bossHp = e.hp; w.bossDead = false;
          banner('IL CELEBRANTE DELLA FLOTTA', 'ha in mano la testa del commesso', 3);
          audio.setLayer('combat');
        });
      });
    }
  }

  function campagna(dt) {
    var c = S.camp, w = S.world, lv = S.level, p = w.player;
    c.stats.tempo += dt;
    var prompt = '';

    // timer
    for (var ti = S.timers.length - 1; ti >= 0; ti--) {
      S.timers[ti].t -= dt;
      if (S.timers[ti].t <= 0) { var f = S.timers[ti].fn; S.timers.splice(ti, 1); f(); }
    }
    if (p.dead) {
      S.mortoT += dt;
      if (S.mortoT > 2 && !visibile('scr-morte')) {
        audio.play('lose', { vol: 1 });
        document.getElementById('mo-testo').textContent = ['Il segnale si interrompe.', 'Sul codec, solo neve.', 'Qualcuno ti guarda ancora.'][Math.floor(Math.random() * 3)];
        mostra('scr-morte');
        glitch(1);
      }
      return;
    }

    // l'Occhio ti legge la mente: piu' sali, piu' spesso parla
    c.penT = (c.penT == null ? 14 : c.penT) - dt;
    if (c.penT <= 0) {
      c.penT = Math.max(7, 28 - c.settore * 4) + Math.random() * 8;
      var pl = ST.PENSIERI[c.settore];
      if (pl && pl.length && !GK.codec.aperto()) { toast("L'OCCHIO: " + pl[Math.floor(Math.random() * pl.length)], 3.2); glitch(0.2 + c.settore * 0.1); audio.play('static', { vol: 0.35 }); }
    }
    // inneschi
    for (var i = 0; i < c.trig.length; i++) {
      var t = c.trig[i];
      if (!t.fatto && U.dist(p.x, p.y, t.x, t.y) < t.r) { t.fatto = true; trigger(t.id); }
    }
    // il fanciullo: sparisce quando ti avvicini
    for (var fi = 0; fi < c.fanciulli.length; fi++) {
      var fa = c.fanciulli[fi];
      if (fa.finale) { fa.alpha = Math.min(1, (fa.alpha || 0) + dt * 0.6); continue; }
      if (fa.visibile && U.dist(p.x, p.y, fa.x, fa.y) < 120) { fa.visibile = false; glitch(0.8); audio.play('static', { vol: 0.7 }); }
    }
    // oggetti
    for (var k = 0; k < c.items.length; k++) {
      var it = c.items[k];
      if (!it.preso && U.dist(p.x, p.y, it.x, it.y) < 28) prendi(it);
    }
    // cancelli
    for (var gi = 0; gi < lv.gates.length; gi++) {
      var gt = lv.gates[gi];
      gt.negato = Math.max(0, gt.negato - dt);
      if (gt.aperto) { gt.open = Math.min(1, gt.open + dt * 1.6); continue; }
      var dg = U.dist(p.x, p.y, gt.x, gt.y);
      if (dg < 80) {
        if (c.carte[gt.livello]) {
          lv.apriCancello(gt);
          c.flag['cancello' + gt.livello] = true;
          audio.play('gate', { vol: 1 });
          toast('CARTA ' + gt.livello + ' · ACCESSO CONSENTITO', 2);
        } else {
          prompt = 'SERVE LA CARTA ' + gt.livello;
          if (gt.negato <= 0) { gt.negato = 2; audio.play('deny', { vol: 0.7 }); }
        }
      }
    }
    // generatori e valvole
    var giu = 0, rotte = 0;
    for (var pi = 0; pi < lv.props.length; pi++) {
      var pr = lv.props[pi];
      if (pr.type === 'generatore' && pr.dead) giu++;
      if (pr.type === 'valvola' && pr.dead) rotte++;
    }
    if (giu > c.generatori) { c.generatori = giu; generatoreGiu(giu); }
    if (rotte > c.valvole) {
      c.valvole = rotte; w.valvoleRotte = rotte;
      if (rotte >= 4) { banner('I SIGILLI SONO ROTTI', 'colpisci il Serafino', 2.6); glitch(0.8); audio.play('roar', { vol: 1 }); }
      else toast('VALVOLA ' + rotte + ' / 4', 1.6);
    }

    // allarme e rinforzi
    var inseguono = 0;
    for (var ei = 0; ei < w.enemies.length; ei++) {
      var en = w.enemies[ei];
      if (!en.dead && en.dying <= 0 && !en.camera && (en.state === 'chase' || en.state === 'attack')) inseguono++;
    }
    if (w.alert && !S.prevAlert) { c.stats.allarmi++; audio.play('spotted', { vol: 0.9 }); c.rinfT = 3.5; glitch(0.4); }
    S.prevAlert = w.alert;
    var bossVivo = w.boss && !w.boss.dead && U.dist(p.x, p.y, w.boss.x, w.boss.y) < 700;
    if (w.alert) {
      c.allarmeTesto = inseguono ? 'ti cercano: ' + inseguono : 'evasione ' + Math.max(0, 7 - w.alertT).toFixed(1);
      if (!bossVivo) {
        c.rinfT -= dt;
        var vivi = 0;
        w.enemies.forEach(function (q) { if (q.rinforzo && !q.dead) vivi++; });
        if (c.rinfT <= 0 && vivi < 4 && inseguono > 0) { c.rinfT = 6; rinforzo(); }
      }
    } else c.allarmeTesto = '';

    // prompt
    if (!prompt) {
      for (var ni = 0; ni < c.npc.length; ni++) if (U.dist(p.x, p.y, c.npc[ni].x, c.npc[ni].y) < 56) prompt = 'E  PARLA CON SETTE';
      if (c.uscita && U.dist(p.x, p.y, c.uscita.x, c.uscita.y) < 46) prompt = c.uscitaAttiva ? 'E  PRENDI L\'ASCENSORE' : 'ASCENSORE BLOCCATO';
    }
    S.prompt = prompt || w.prompt || '';
  }

  function fine() {
    var c = S.camp;
    S.mode = 'fine';
    document.getElementById('hud').classList.remove('on');
    stage.classList.remove('gioca');
    var s = c.stats;
    var mm = Math.floor(s.tempo / 60), ss = Math.floor(s.tempo % 60);
    var righe = [
      ['CREDITI', (c.crediti || 0)], ['TEMPO', mm + ':' + (ss < 10 ? '0' : '') + ss], ['UCCISI', s.uccisi], ['ESECUZIONI', s.esecuzioni],
      ['ALLARMI', s.allarmi], ['CONTINUA', s.continua],
    ];
    document.getElementById('fi-righe').innerHTML = righe.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>'; }).join('');
    var g = s.allarmi === 0 && s.continua === 0 ? ['IL FANTASMA', "nessuno ti ha visto. nemmeno l'Occhio."]
      : s.esecuzioni >= 30 ? ['IL MACELLAIO', 'li hai finiti tutti a mano.']
      : s.continua === 0 ? ['IL SOLDATO PERFETTO', 'non sei mai caduto.']
      : s.allarmi <= 6 ? ['LA VOLPE', 'ti hanno visto poco, e male.']
      : ['IL CANE DI EDWARD', 'hai obbedito fino in fondo.'];
    document.getElementById('fi-grado').innerHTML = g[0] + '<small>' + g[1] + '</small>';
    var sv = istantanea(c); sv.finito = true; sv.opts = S.opts; scriviSave(sv);
    mostra('scr-fine');
    audio.setLayer('title');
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
    if (S.mode === 'briefing') {
      if (q.Enter || q.Space) { q.Enter = q.Space = false; iniziaNuova(); }
      if (q.Escape) { q.Escape = false; if (dentro) esci(); else alTitolo(); }
      return;
    }
    if (S.mode === 'titolo' || S.mode === 'fine') {
      if (q.Escape) { q.Escape = false; if (visibile('scr-comandi')) { nascondi('scr-comandi'); mostra('scr-titolo'); } else if (dentro) esci(); }
      if (q.Enter && S.mode === 'titolo' && visibile('scr-titolo')) { q.Enter = false; apriBriefing(); }
      return;
    }
    if (S.mode !== 'gioco') return;
    if (visibile('scr-morte')) {
      if (q.Enter || q.Space || q.KeyE) { q.Enter = q.Space = q.KeyE = false; rifaiSettore(true); }
      if (q.Escape) { q.Escape = false; if (dentro) esci(); }
      return;
    }
    if (q.Escape) {
      q.Escape = false;
      if (visibile('scr-comandi')) { nascondi('scr-comandi'); mostra('scr-pausa'); }
      else if (S.paused) { if (dentro) esci(); else pausa(false); }
      else pausa(true);
      return;
    }
    if (q.KeyP) { q.KeyP = false; pausa(!S.paused); return; }
    if (S.paused || S.transizione) return;
    if (q.KeyC) { q.KeyC = false; apriRubrica(); }
    if (q.KeyH) { q.KeyH = false; mangia(); }
    if (q.KeyM) { q.KeyM = false; S.opts.musica = !S.opts.musica; applicaOpzioni(); }
  }

  function inPausa() { return S.paused || GK.codec.aperto() || S.nota || S.transizione || visibile('scr-morte'); }

  // =========================================================== ciclo
  function frame(now) {
    requestAnimationFrame(frame);
    if (!S.last) S.last = now;
    var dt = Math.min(0.1, (now - S.last) / 1000);
    S.last = now;
    S.time += dt;
    audio.update(dt);
    GK.codec.update(dt, S.time);
    tasti();
    if (S.mode === 'briefing') aggiornaBriefing(dt);

    if (S.mode === 'gioco' && S.world) {
      if (!inPausa()) passo(dt);
      else {
        input.endFrame();
        // il mondo resta vivo dietro al codec: fumo, sangue, luci
        if (!S.paused) { FX.update(S.world, dt * 0.25); }
        if (visibile('scr-morte') || S.world.player.dead) { GK.combat.updateWorld(S.world, 0); }
      }
      if (S.world) disegna(dt);
      hud(dt);
    } else if (S.mode === 'fine' && S.world) {
      disegna(dt);
    } else {
      disegnaSfondo();
    }
  }

  function passo(dt) {
    var w = S.world;
    S.acc += dt;
    var guard = 0, ran = false;
    while (S.acc >= STEP && guard++ < 5) {
      w.input = input;
      w.aimX = S.cam.x + input.mouse.x;
      w.aimY = S.cam.y + input.mouse.y;
      GK.combat.updateWorld(w, STEP);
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
  function snapCam() { var g = camGoal(null, null); S.cam.x = g.x; S.cam.y = g.y; }
  function stepCam(dt) {
    var w = S.world;
    var g = camGoal(w.aimX, w.aimY);
    var k = Math.min(1, dt * 7);
    S.cam.x += (g.x - S.cam.x) * k;
    S.cam.y += (g.y - S.cam.y) * k;
  }

  // =========================================================== disegno
  function disegnaSfondo() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#030304';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // le ciminiere della Edward, lontane
    var t = S.time;
    ctx.save();
    ctx.scale(Q, Q);
    var gr = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    gr.addColorStop(0, '#0a0405'); gr.addColorStop(0.7, '#2a0a08'); gr.addColorStop(1, '#050203');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#050303';
    var cx = [90, 170, 610, 700];
    for (var i = 0; i < cx.length; i++) {
      ctx.fillRect(cx[i], 200 + i * 9, 26, 260);
      for (var k = 0; k < 6; k++) {
        var y = 200 + i * 9 - ((t * 14 + k * 40) % 240);
        ctx.fillStyle = 'rgba(40,30,30,' + (0.35 * (1 - (200 - y) / 260)) + ')';
        ctx.beginPath(); ctx.arc(cx[i] + 13 + Math.sin(t + k) * 12, y, 14 + (200 - y) * 0.12, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#050303';
    }
    ctx.fillRect(0, 380, VIEW_W, 70);
    ctx.fillStyle = 'rgba(255,90,40,' + (0.25 + 0.1 * Math.sin(t * 2)) + ')';
    ctx.fillRect(0, 378, VIEW_W, 2);
    ctx.restore();
    applicaGlitch(1 / 60);
  }

  function disegna(dt) {
    var w = S.world, lv = S.level, terrain = S.terrain, c = S.camp;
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

    g.save();
    g.translate(-camX, -camY);
    g.drawImage(terrain.floor.cv, 0, 0);
    g.drawImage(terrain.ao.cv, 0, 0);
    g.drawImage(terrain.decals.cv, 0, 0);

    if (c.uscita) GK.oggetti.drawAscensore(g, c.uscita.x, c.uscita.y, c.uscitaAttiva, t);
    for (var ii = 0; ii < c.items.length; ii++) GK.oggetti.drawItem(g, c.items[ii], t);

    for (var vi = 0; vi < w.enemies.length; vi++) {
      var ve = w.enemies[vi];
      if (ve.boss || ve.dying > 0 || ve.state === 'sleep') continue;
      GK.actors.drawVisionCone(g, ve);
    }
    for (var ci = 0; ci < w.corpses.length; ci++) GK.actors.drawCorpse(g, w.corpses[ci], t);
    for (var pi = 0; pi < w.pickups.length; pi++) GK.actors.drawGroundWeapon(g, w.pickups[pi], t);
    GK.sangue.draw(g, w);
    for (var ri = 0; ri < lv.props.length; ri++) {
      var pr = lv.props[ri];
      if (pr.custom) GK.boss.drawSpeciale(g, pr, t);
      else GK.props.drawProp(g, pr, t, lv.palette);
    }
    for (var ni = 0; ni < c.npc.length; ni++) GK.oggetti.drawSette(g, c.npc[ni], t);
    for (var fi = 0; fi < c.fanciulli.length; fi++) GK.boss.drawFanciullo(g, c.fanciulli[fi], t);

    var cast = [];
    for (var ei = 0; ei < w.enemies.length; ei++) if (!w.enemies[ei].dead) cast.push(w.enemies[ei]);
    if (!w.player.dead) cast.push(w.player);
    cast.sort(function (a, b) { return (a.custom ? 1 : 0) - (b.custom ? 1 : 0) || a.y - b.y; });
    for (var k = 0; k < cast.length; k++) {
      var a = cast[k];
      // chi dorme: le Z sopra la testa
      GK.actors.drawActor(g, a, t, { marks: a.kind === 'enemy' && !a.boss });
      if (a.state === 'sleep') {
        g.save(); g.fillStyle = 'rgba(200,220,255,.75)'; g.font = 'bold 11px Consolas, monospace';
        g.fillText('z', a.x + 10, a.y - 16 - (t * 8 % 8)); g.fillText('Z', a.x + 16, a.y - 24 - (t * 6 % 6)); g.restore();
      }
    }
    for (var ti = 0; ti < w.enemies.length; ti++) {
      var en = w.enemies[ti];
      if (en.dead || !(en.charge > 0) || en.melee) continue;
      var al = U.clamp01(en.charge / Math.max(0.001, en.telegraph));
      g.save(); g.globalAlpha = 0.14 + al * 0.4; g.strokeStyle = '#ff8a5a'; g.lineWidth = 1; g.setLineDash([7, 7]);
      g.beginPath(); g.moveTo(en.x, en.y); g.lineTo(w.player.x, w.player.y); g.stroke(); g.restore();
    }
    var p = w.player;
    if (p.swingFx) {
      var spec = W.wspec(p.weapon.id);
      FX.drawSlash(g, p.x, p.y, p.swingFx.ang, p.swingFx.arc, 1 - p.swingFx.t / p.swingFx.max, p.swingFx.reach, spec.anim === 'blunt' ? '#ffd8a0' : '#dff2ff');
    }
    FX.drawBullets(g, w);
    FX.draw(g, w, t);
    GK.boss.drawOnde(g, w);
    if (p.muzzle) FX.drawMuzzle(g, p.muzzle.x, p.muzzle.y, p.muzzle.ang, p.muzzle.size);
    for (var mi = 0; mi < w.enemies.length; mi++) {
      var me = w.enemies[mi];
      if (me.muzzle) FX.drawMuzzle(g, me.muzzle.x, me.muzzle.y, me.muzzle.ang, me.muzzle.size, '#ffb86b');
    }
    g.drawImage(terrain.walls.cv, 0, 0);
    for (var di = 0; di < lv.doors.length; di++) GK.props.drawDoor(g, lv.doors[di], lv.palette);
    for (var gi = 0; gi < lv.glass.length; gi++) GK.props.drawGlass(g, lv.glass[gi], t);
    for (var ki = 0; ki < lv.gates.length; ki++) if (lv.gates[ki].open < 1) GK.oggetti.drawGate(g, lv.gates[ki], t);
    g.restore();

    GK.lighting.render(lights, lv, w, cam, { w: VIEW_W, h: VIEW_H }, t);
    g.globalCompositeOperation = 'multiply';
    g.drawImage(lights.light.cv, 0, 0, VIEW_W, VIEW_H);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(lights.fog.cv, 0, 0, VIEW_W, VIEW_H);

    // le carte e l'ascensore si vedono anche al buio
    g.save(); g.translate(-camX, -camY);
    for (var ij = 0; ij < c.items.length; ij++) {
      var it = c.items[ij];
      if (it.preso || it.id.indexOf('carta') !== 0) continue;
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = U.rgba(GK.oggetti.INFO[it.id].col, 0.25 + 0.2 * Math.sin(t * 5));
      g.beginPath(); g.arc(it.x, it.y, 12, 0, U.TAU); g.fill();
    }
    g.restore();

    if (S.mode === 'gioco' && !inPausa() && input.mouse.inside && !touch) mirino(g, input.mouse.x, input.mouse.y, w);

    GK.post.apply(ctx, scene, post, {
      bloom: true, hit: w.hitFx || 0,
      chroma: (w.frozen > 0 ? 0.3 : 0) + (w.edwardStop > 0 ? 0.8 : 0),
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
    var tear = false;
    if (gl.next <= 0) { gl.next = 2 + Math.random() * 5; tear = true; gl.pow = Math.max(gl.pow, 0.15); gl.spike = Math.max(gl.spike, 0.05); }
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
    void tear;
  }

  // =========================================================== HUD
  var hudCache = {};
  function setH(id, html) { if (hudCache[id] === html) return; hudCache[id] = html; document.getElementById(id).innerHTML = html; }
  function hud(dt) {
    var w = S.world, c = S.camp, p = w.player;
    var v = '';
    for (var i = 0; i < p.maxHp; i++) v += '<i class="' + (i < p.hp ? 'on' : '') + '"></i>';
    setH('h-vita', v);
    document.getElementById('h-vita').classList.toggle('bassa', p.hp <= 2);
    var ar = '';
    for (var a = 0; a < p.armorMax; a++) ar += a < p.armor ? '<i></i>' : '<i style="opacity:.2"></i>';
    setH('h-armor', ar);
    var inv = '<span>✚ ' + c.razioni + '</span>';
    for (var k = 1; k <= 4; k++) if (c.carte[k]) inv += '<span class="card" style="background:' + GK.oggetti.INFO['carta' + k].col + '">' + k + '</span>';
    setH('h-inv', inv);
    setH('h-obj', fmt(ST.obiettivo(statoStoria())));
    var al = document.getElementById('h-allarme');
    var at = w.alert ? (c.allarmeTesto.indexOf('evasione') === 0 ? 'EVASIONE ' + c.allarmeTesto.slice(9) : '! ALLERTA !') : '';
    setH('h-allarme', at);
    al.classList.toggle('evasione', at.indexOf('EVASIONE') === 0);
    var b = w.boss, hb = document.getElementById('h-boss');
    var bon = b && !b.dead && b.dying <= 0 && (U.dist(p.x, p.y, b.x, b.y) < 620 || b.state === 'chase');
    if (b && b.archetype === 'gigante') bon = bon && b.sveglio;
    hb.classList.toggle('on', !!bon);
    if (bon) {
      setH('h-bossnome', E.ARCHETYPES[b.archetype].name + (b.invuln ? ' · CORAZZATO' : ''));
      document.getElementById('h-bossvita').style.width = Math.max(0, b.hp / b.maxHp * 100) + '%';
    }
    var spec = W.wspec(p.weapon.id);
    setH('h-arma', spec.name + (spec.kind === 'gun' ? '<em class="' + (p.weapon.ammo <= 0 ? 'vuota' : '') + '">' + p.weapon.ammo + ' / ' + spec.ammoMax + '</em>' : ''));
    var po = '', IC = { stop: '⏸', blink: '↯', dance: '✶', super: '⚡' };
    GK.loadout.PERK_ORDER.forEach(function (id, ix) {
      var lvl = p.perkLevels[id] || 0;
      if (!lvl) return;
      var st = GK.combat.perkStatus(w, id);
      var frac = st.total ? st.cd / st.total : 0;
      po += '<div class="' + (st.ready ? 'pronto' : '') + '"><b>' + (ix + 1) + '</b>' + IC[id] + '<i style="height:' + Math.round(frac * 100) + '%"></i></div>';
    });
    setH('h-poteri', po);
    GK.oggetti.drawRadar(document.getElementById('radar'), w, c, S.time);
    var pr = document.getElementById('h-prompt');
    var ptxt = inPausa() ? '' : S.prompt;
    if (touch) ptxt = ptxt.replace(/^E  /, '◦  ').replace(/^SPAZIO  /, '☠  ');
    setH('h-prompt', fmt(ptxt));
    pr.classList.toggle('on', !!ptxt);
    S.toastT -= dt;
    var to = document.getElementById('h-toast');
    var ttxt = S.toastT > 0 ? S.toast : (w.toast ? w.toast.text : '');
    setH('h-toast', fmt(ttxt));
    to.classList.toggle('on', !!ttxt);
  }

  // =========================================================== telefono
  function montaTouch() {
    if (!window.ComandiTouch || !window.ComandiTouch.touch) return;
    var IC = { stop: '⏸', blink: '↯', dance: '✶', super: '⚡' };
    var KEYS = { stop: 'Digit1', blink: 'Digit2', dance: 'Digit3', super: 'Digit4' };
    var NOMI = { stop: 'stop', blink: 'blink', dance: 'danza', super: 'sovracc.' };
    var cur = 0;
    function voci() {
      var p = S.world && S.world.player;
      var out = [];
      GK.loadout.PERK_ORDER.forEach(function (id) { if (p && p.perkLevels[id]) out.push({ nome: NOMI[id], icona: IC[id], tasto: KEYS[id] }); });
      if (!out.length) out.push({ nome: 'nessun potere', icona: '·', tasto: 'F13' });
      return out;
    }
    window.ComandiTouch.monta({
      attivo: function () { return S.mode === 'gioco' && !inPausa(); },
      muovi: { su: 'KeyW', giu: 'KeyS', sinistra: 'KeyA', destra: 'KeyD' },
      mira: { modo: 'puntatore', bersaglio: function () { return canvas; }, centro: window.__gkCentro, raggio: 0.22 },
      armi: {
        voci: voci,
        corrente: function () { return Math.min(cur, voci().length - 1); },
        scegli: function (i) { cur = i; var v = voci()[i]; if (v) window.ComandiTouch.batti(v.tasto); },
        gira: function () { var v = voci()[Math.min(cur, voci().length - 1)]; if (v) window.ComandiTouch.batti(v.tasto); },
      },
      tasti: [
        { icona: '»', nome: 'scatto', tasto: 'ShiftLeft' },
        { icona: '◦', nome: 'usa', tasto: 'KeyE' },
        { icona: '⤴', nome: 'lancia', tasto: 'KeyQ', fn: function (on) {
          if (!on) return;
          var cc = window.__gkCentro && window.__gkCentro(); var r = canvas.getBoundingClientRect();
          var x = cc ? cc.x : r.left + r.width / 2, y = cc ? cc.y : r.top + r.height / 2;
          try { canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, button: 2, bubbles: true })); canvas.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, button: 2, bubbles: true })); } catch (e) { }
        } },
        { icona: '☠', nome: 'esegui', tasto: 'Space' },
        { icona: '✚', nome: 'razione', tasto: 'KeyH' },
      ],
    });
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
    }
  }

  GK.main = { get state() { return S; }, glitch: glitch, scena: scena, toast: toast, avanza: avanza };
}(window.GK));
