/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   IL MOTORE

   Due modi di stare al mondo:
     hub    — si cammina sulla spiaggia, si parla con i tavoli
     arena  — si è dentro un minigioco, con i quattro poteri

   Il cielo, il mare e la sabbia stanno in fondale.js (uno shader),
   tutte le figure in figure.js, i poteri in powers.js, il
   combattimento in arena.js, i rumori in sound.js, le misure (e la
   spiaggia dipinta di riserva) in beach.js. Qui c'è solo il filo che
   li tiene insieme.
   ============================================================ */
(function (root) {
  "use strict";

  var SP = root.SPIAGGIA || (root.SPIAGGIA = {});
  var B = SP.Beach;
  var VIEW = B.VIEW;

  var canvas = document.getElementById("cv");
  var dpr = 1;
  var F = SP.Figure, FO = SP.Fondale;

  /* ============================================================
     IL FONDALE — fondale.js, su #vetro
     Se WebGL2 c'è, #cv è un foglio trasparente con le sole figure e lo
     shader ci mette sotto la spiaggia e sopra il vetro. Se non c'è (o
     con ?vetro=0) #cv dipinge tutto da solo, con beach.js e #crt.
     ============================================================ */
  var vetroCv = document.getElementById("vetro");
  var VETRO = !!(FO && F.relitti && vetroCv && FO.init(vetroCv, F.relitti()));
  var ctx = canvas.getContext("2d", { alpha: VETRO });
  if (VETRO) {
    document.body.classList.add("vetro");
    FO.perso = function () { VETRO = false; };
  }
  /* quello che lo shader deve sapere, e che cambia piano */
  var aria = { t: 0, mare: 0, cam: 0, fase: 0, umore: [0, 0, 0, 0], casa: 0, tinta: [0.10, 0.16, 0.32], gelo: 0, salto: 0, ferita: 0, buio: 1, centro: null };
  var TINTE = { hub: [0.10, 0.16, 0.32], time: [0.20, 0.50, 1.0], warp: [0.52, 0.30, 1.0], love: [1.0, 0.26, 0.48], shield: [0.18, 0.80, 0.52], infinito: [1.0, 0.16, 0.08] };
  var ORLI = { hub: "#7d93c4", time: "#7fb2ea", warp: "#a48ae0", love: "#d98ab0", shield: "#86c6a8", infinito: "#c4665a" };

  var mode = "intro";              /* intro | hub | arena */
  var powers = SP.Powers.create();
  var arena = null;
  var time = 0;
  var last = 0;

  var keys = Object.create(null);
  var pointer = { x: 800, y: 600, inside: false };

  /* ------------------------------------------------------------
     I QUATTRO TAVOLI, sparsi sulla sabbia
     ------------------------------------------------------------ */
  var TABLE_DEFS = [
    { power: "time", x: 452, y: 764, seed: 0.3 },
    { power: "warp", x: 862, y: 662, seed: 1.7 },
    { power: "love", x: 1744, y: 694, seed: 3.1 },
    { power: "shield", x: 2176, y: 758, seed: 4.6 }
  ];

  var CLOTHS = ["#3f5878", "#4a3f7c", "#7c2f4c", "#3c6656"];

  var tables = TABLE_DEFS.map(function (d, i) {
    var slot = powers.slot(d.power);
    return {
      power: d.power,
      x: d.x, y: d.y, seed: d.seed,
      color: slot.color,
      panno: CLOTHS[i],
      open: false,
      ghost: { x: d.x, y: d.y - 58, seed: d.seed + 0.9, color: slot.color }
    };
  });

  /* ------------------------------------------------------------
     IL QUINTO TAVOLO — quello della donna dagli occhi rossi
     Non è un potere in più: è una PARTITA in più. Resta nascosto
     sulla sabbia finché lei non lo apre, e lì dentro i quattro
     poteri sono tutti tuoi.
     ------------------------------------------------------------ */
  var INFINITE_ID = "infinito";
  var DONNA = { x: 1300, y: 846, seed: 5.9, color: "#ff5a3c", cloth: "#7c1c14" };

  tables.push({
    power: INFINITE_ID,
    x: DONNA.x, y: DONNA.y, seed: DONNA.seed,
    color: DONNA.color,
    panno: DONNA.cloth,
    open: false,
    hidden: true,
    donna: true,
    ghost: { x: DONNA.x, y: DONNA.y - 58, seed: DONNA.seed + 0.9, color: DONNA.color }
  });

  var hub = {
    x: 720, y: 782, face: 1, walk: 0, moving: false,
    cam: { x: 0, y: 0 },
    near: null,
    nearWoman: false,
    nearD: 1e9,
    womanD: 1e9,
    observer: { x: 1300, y: 700, h: 224 }
  };

  /* ------------------------------------------------------------
     I LUOGHI — le cose piantate in fondo alla sabbia, contro il mare.
     Come i tavoli e la donna, non ci si passa attraverso: `r` è quanto
     occupano per terra (mezza larghezza, mezza profondità).
     ------------------------------------------------------------ */
  var LUOGHI = [
    { nome: "testa", x: 300, y: 436, s: 1.05, r: [168, 20] },
    { nome: "lampione", x: 640, y: 410, s: 0.95, r: [12, 6] },
    { nome: "cabine", x: 1040, y: 414, s: 0.8, r: [148, 14] },
    { nome: "porta", x: 1560, y: 432, s: 0.86, r: [42, 9] },
    { nome: "ombrellone", x: 1960, y: 452, s: 1, r: [84, 14] },
    { nome: "mano", x: 2360, y: 478, s: 1, r: [56, 13] }
  ];
  function ostacoli() {
    var o = LUOGHI.map(function (l) { return [l.x, l.y - 4, l.r[0], l.r[1]]; });
    o.push([hub.observer.x, hub.observer.y + 2, 64, 17]);
    tables.forEach(function (t) { if (!t.hidden) o.push([t.x, t.y - 6, 66, 24], [t.x - 88, t.y + 5, 17, 9], [t.x, t.y - 44, 34, 12]); });
    return o;
  }
  /* fuori dagli ostacoli: si scivola lungo il bordo, non ci si blocca */
  function fuori(p) {
    var o = ostacoli(), i, k, dx, dy, d, a, b;
    for (k = 0; k < 2; k++) for (i = 0; i < o.length; i++) {
      a = o[i][2] + 12; b = o[i][3] + 7; dx = (p.x - o[i][0]) / a; dy = (p.y - o[i][1]) / b; d = dx * dx + dy * dy;
      if (d < 1) { d = Math.sqrt(d) || 0.001; p.x = o[i][0] + dx / d * a; p.y = o[i][1] + dy / d * b; }
    }
  }

  /* ------------------------------------------------------------
     IL CANVAS: sempre 1600×900, scalato a stare nello schermo
     ------------------------------------------------------------ */
  var fino = 1;   /* scende da solo se lo schermo non ce la fa */
  function resize() {
    var scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h) || 1;
    /* tanti punti quanti ne ha davvero lo schermo, non di più: sul
       telefono prima si disegnava il doppio di quello che si vedeva */
    dpr = clamp(scale * (window.devicePixelRatio || 1), 0.55, 1.6) * fino;
    canvas.width = Math.round(VIEW.w * dpr);
    canvas.height = Math.round(VIEW.h * dpr);
    [canvas, vetroCv].forEach(function (c) {
      if (!c) return;
      c.style.width = Math.round(VIEW.w * scale) + "px";
      c.style.height = Math.round(VIEW.h * scale) + "px";
    });
  }
  /* se per due secondi i fotogrammi arrivano tardi, si scende di un
     gradino. Se scendere non serve (uno schermo bloccato a trenta, per
     esempio) si torna su e non ci si prova più. */
  var lento = 0, passoM = 16, prima = 0;
  function misuraPasso(ms) {
    if (ms > 200 || document.hidden || prima < 0) return;
    passoM += (ms - passoM) * 0.03;
    lento += ms > 24 ? 1 : -0.6;
    if (lento < 0) lento = 0;
    if (lento < 100 || fino <= 0.5) return;
    lento = 0;
    if (prima && passoM > prima * 0.88) { fino = Math.min(1, fino / 0.8); prima = -1; }
    else { prima = passoM; fino = Math.max(0.5, fino * 0.8); }
    resize();
  }
  window.addEventListener("resize", resize);
  resize();

  function clamp(v, a, b) {
    return v < a ? a : (v > b ? b : v);
  }

  function dist(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /* il suono è un di più: se manca, si gioca lo stesso */
  function sfx(name) {
    if (SP.Sound) SP.Sound.play(name);
  }

  /* ============================================================
     L'HUD
     ============================================================ */
  var elPowers = document.getElementById("powers");
  var elPrompt = document.getElementById("prompt");
  var elToast = document.getElementById("toast");
  var elMode = document.getElementById("hud-mode");
  var elObj = document.getElementById("hud-obj");
  var elObjLabel = document.getElementById("hud-obj-label");
  var elObjVal = document.getElementById("hud-obj-val");
  var elIntro = document.getElementById("intro");
  var elStart = document.getElementById("btn-start");

  var promptT = 0;   /* il promemoria dei tasti, dentro ai tavoli, dopo un po' se ne va */
  var slotEls = [];
  var toastT = 0;

  function buildPowerHud() {
    elPowers.innerHTML = "";
    slotEls = powers.slots.map(function (s, i) {
      var el = document.createElement("div");
      el.className = "pw is-locked";
      el.style.setProperty("--c", s.color);
      el.style.setProperty("--i", i);
      el.title = s.desc;

      var top = document.createElement("div");
      top.className = "pw-top";
      var key = document.createElement("span");
      key.className = "pw-key";
      key.textContent = s.key;
      var emo = document.createElement("span");
      emo.className = "pw-emoji";
      emo.textContent = s.emoji;
      top.appendChild(key);
      top.appendChild(emo);

      var name = document.createElement("div");
      name.className = "pw-name";
      name.textContent = s.short;

      var bar = document.createElement("div");
      bar.className = "pw-bar";
      var fill = document.createElement("div");
      fill.className = "pw-fill";
      bar.appendChild(fill);

      var flag = document.createElement("div");
      flag.className = "pw-flag";

      el.appendChild(top);
      el.appendChild(name);
      el.appendChild(bar);
      el.appendChild(flag);
      elPowers.appendChild(el);

      return { root: el, fill: fill, flag: flag, flagText: "" };
    });
  }

  function updatePowerHud() {
    for (var i = 0; i < powers.slots.length; i++) {
      var s = powers.slots[i];
      var ui = slotEls[i];
      if (!ui) continue;

      var cls = "pw";
      var flag;
      var pct;

      if (!s.unlocked) {
        cls += " is-locked";
        flag = "SIGILLATO";
        pct = 0;
      } else if (s.active > 0) {
        cls += " is-active";
        flag = s.active.toFixed(1) + "s";
        pct = s.active / SP.Powers.DURATION;
      } else if (s.cd > 0) {
        cls += " is-cd";
        flag = Math.ceil(s.cd) + "s";
        pct = 1 - s.cd / SP.Powers.COOLDOWN;
      } else {
        cls += " is-ready";
        flag = "PRONTO";
        pct = 1;
      }

      if (ui.root.className !== cls) ui.root.className = cls;
      if (ui.flagText !== flag) {
        ui.flag.textContent = flag;
        ui.flagText = flag;
      }
      ui.fill.style.width = (pct * 100).toFixed(1) + "%";
    }
  }

  function toast(msg, dur) {
    elToast.textContent = msg;
    elToast.classList.add("is-on");
    toastT = dur || 3.6;
  }

  /* sul telefono i tasti non ci sono: le scritte non li nominano */
  function telefono() { return !!(document.body && document.body.classList && document.body.classList.contains("telefono")); }
  function setPrompt(text) {
    if (text && telefono()) text = text.indexOf("SPAZIO") === 0 ? "" : text.replace(/^E — /, "");
    if (!text) {
      if (elPrompt.classList.contains("is-on")) elPrompt.classList.remove("is-on");
      return;
    }
    if (elPrompt.textContent !== text) elPrompt.textContent = text;
    elPrompt.classList.add("is-on");
  }

  function setScene(name) {
    if (elMode.textContent !== name) elMode.textContent = name;
  }

  function setObjective(label, val) {
    if (elObjLabel.textContent !== label) elObjLabel.textContent = label;
    if (elObjVal.textContent !== val) elObjVal.textContent = val;
  }

  /* ============================================================
     I TASTI
     ============================================================ */
  var MOVE = {
    w: 1, a: 1, s: 1, d: 1,
    arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1,
    " ": 1
  };

  /* chi scrive (a Charles, in un campo di testo) scrive: spazio e lettere non sono del gioco */
  function staScrivendo(e) {
    var tg = e.target, tn = (tg && tg.tagName) || "";
    return tn === "INPUT" || tn === "TEXTAREA" || !!(tg && tg.isContentEditable);
  }

  function onKeyDown(e) {
    if (staScrivendo(e)) return;
    var k = (e.key || "").toLowerCase();
    if (MOVE[k]) e.preventDefault();
    var wasDown = !!keys[k];
    keys[k] = true;
    if (wasDown) return;
    handleKey(k);
  }

  function onKeyUp(e) {
    keys[(e.key || "").toLowerCase()] = false;   // anche scrivendo: un tasto rilasciato non resta premuto
  }

  function handleKey(k) {
    if (k === " " || k === "spacebar" || k === "j" || k === "k") {
      attack();
      return;
    }
    if (k === "e" || k === "enter") {
      interact();
      return;
    }
    if (k === "shift") {
      if (mode === "arena" && arena) arena.scatta(readInput());
      return;
    }
    if (k === "escape") {
      if (mode === "arena") leaveArena("escape");
      return;
    }
    if (mode === "arena") {
      if (k === "1") usePower("time");
      else if (k === "2") usePower("warp");
      else if (k === "3") usePower("love");
      else if (k === "4") usePower("shield");
    }
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", function () {
    for (var k in keys) keys[k] = false;
  });

  canvas.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width * VIEW.w;
    pointer.y = (e.clientY - r.top) / r.height * VIEW.h;
    pointer.inside = true;
  });

  canvas.addEventListener("pointerleave", function () {
    pointer.inside = false;
  });

  canvas.addEventListener("pointerdown", function (e) {
    var r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width * VIEW.w;
    pointer.y = (e.clientY - r.top) / r.height * VIEW.h;
    pointer.inside = true;
    /* il clic è il fendente, verso il punto che hai toccato */
    if (mode === "arena") {
      if (e.button === 2) { if (arena) arena.scatta(readInput()); }
      else { attack(); premuto = true; }
    }
  });
  /* tenendo premuto si continua a menare; col destro si scatta */
  var premuto = false;
  window.addEventListener("pointerup", function () { premuto = false; });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  function readInput() {
    return {
      left: !!(keys["a"] || keys["arrowleft"]),
      right: !!(keys["d"] || keys["arrowright"]),
      up: !!(keys["w"] || keys["arrowup"]),
      down: !!(keys["s"] || keys["arrowdown"]),
      pointer: pointer
    };
  }

  /* ============================================================
     I TAVOLI: entrare, uscire, combattere
     ============================================================ */
  function syncTables() {
    for (var i = 0; i < tables.length; i++) {
      var t = tables[i];

      /* il tavolo della donna non sta nella catena: o c'è o non c'è */
      if (t.power === INFINITE_ID) {
        t.hidden = !powers.infinite;
        t.open = powers.infinite;
        continue;
      }

      /* aperto = ci si può sedere adesso: la catena decide */
      t.open = !!(powers.slot(t.power) && powers.isOpen(t.power));
    }
  }

  function enterArena(powerId) {
    /* il quinto tavolo non è un potere: è la partita della donna */
    if (powerId === INFINITE_ID) { enterInfinite(); return; }

    var slot = powers.slot(powerId);
    if (!slot) return;

    /* la catena: nessuno salta il tavolo prima */
    if (!powers.isOpen(powerId)) {
      var prev = powers.whyClosed(powerId);
      toast("Il " + slot.table.toLowerCase() + " è sigillato: prima va chiuso " +
        (prev ? "il " + prev.table.toLowerCase() : "il tavolo precedente") + ".", 4.6);
      sfx("locked");
      return;
    }

    var first = !slot.unlocked;
    powers.unlock(powerId);

    arena = SP.Arena.create(powerId);
    mode = "arena";
    aria.buio = 1; F.orme.length = 0;
    setScene("tavolo · " + slot.short.toLowerCase());
    setObjective("SOPRAVVIVI", "42 s");
    elObj.classList.add("is-fight");
    setPrompt("SPAZIO / clic — spada · MAIUSC — scatto · ESC — alzati");
    promptT = 7;
    elPowers.classList.add("is-on");
    sfx("table");

    if (first) toast("Hai imparato " + slot.name + " — tasto " + slot.key + ". Dieci secondi, poi venti di attesa.", 5.2);
    else toast(slot.table + ". Arrivano da tutti i lati: mena la spada.", 4);

    /* il vento si mette sotto: qui si sente il respiro, non l'aria */
    if (SP.Sound && SP.Sound.duck) { try { SP.Sound.duck(true); } catch (e) { } }

    syncTables();
    updatePowerHud();
  }

  /* ------------------------------------------------------------
     LA PARTITA INFINITA
     Stesso gioco degli altri tavoli, con due differenze: i quattro
     poteri sono tutti disponibili (uno alla volta, dieci secondi
     accesi e venti di ricarica, come sempre) e si gioca a ondate:
     ogni ondata ha un conto chiuso di creature e il suo guardiano.
     Stesa l'ultima, l'ondata è finita e ne arriva una più dura.
     ------------------------------------------------------------ */
  function enterInfinite() {
    if (!powers.infinite) {
      toast("Il tavolo della donna è ancora solo sabbia. Prima vanno chiusi tutti e quattro i minigiochi.", 5);
      sfx("locked");
      return;
    }

    powers.unlockAll();
    arena = SP.Arena.create(INFINITE_ID, { endless: true });
    mode = "arena";
    aria.buio = 1; F.orme.length = 0;
    setScene("tavolo · la donna");
    setObjective("ONDATA 1", arena.waveTotal + " da stendere");
    elObj.classList.add("is-fight");
    setPrompt("SPAZIO / clic — spada · MAIUSC — scatto · ESC — alzati");
    promptT = 7;
    elPowers.classList.add("is-on");
    sfx("table");
    if (SP.Sound && SP.Sound.duck) { try { SP.Sound.duck(true); } catch (e) { } }
    syncTables();
    updatePowerHud();
  }

  function leaveArena(reason) {
    var wasInfinite = !!(arena && arena.endless);
    var waves = wasInfinite ? arena.wave : 0;
    var bosses = wasInfinite ? arena.bossKills : 0;
    var slain = arena ? arena.kills : 0;

    var slot = arena ? powers.slot(arena.powerId) : null;
    arena = null;
    mode = "hub";
    aria.buio = 1; F.orme.length = 0;
    setScene("hub");
    setPrompt("");
    setObjective("MINIGIOCHI CHIUSI", powers.wonCount() + " / 4");
    elObj.classList.remove("is-fight");
    /* I QUATTRO TASTI TORNANO A CASA. I poteri si usano solo seduti a
       un tavolo: alzandosi, la fila di riquadri in basso a sinistra
       resta lì a dire «1 2 3 4» per niente, sopra la sabbia. Si
       spengono, e si riaccendono al tavolo dopo. */
    elPowers.classList.remove("is-on");
    /* si è alzati: il vento torna su */
    if (SP.Sound && SP.Sound.duck) { try { SP.Sound.duck(false); } catch (e) { } }

    /* il tavolo della donna non chiude niente: si può solo smettere */
    if (wasInfinite) {
      if (reason === "lost") {
        toast("Il tavolo della donna ti rimette giù all'ondata " + waves + ": " + bosses +
          " guardiani abbattuti, " + slain + " uccisi.", 7);
        sfx("lose");
      } else {
        toast("Ti alzi dal tavolo della donna: ondata " + waves + " · " + bosses +
          " guardiani · " + slain + " uccisi.", 5);
        sfx("ui");
      }
      syncTables();
      updatePowerHud();
      return;
    }

    if (reason === "won" && slot) {
      var newly = powers.markWon(slot.id);
      saveGame();
      var nextIdx = powers.nextIndex();
      if (newly && nextIdx < 0) {
        toast("Quarto tavolo chiuso. La donna dagli occhi rossi, al centro della riva, adesso ti aspetta.", 6.5);
        sfx("win");
      } else if (newly) {
        toast("Tavolo chiuso: " + powers.wonCount() + " di 4. Adesso si apre " +
          powers.slots[nextIdx].table.toLowerCase() + ".", 5.4);
        sfx("win");
      } else {
        toast("Il tavolo si spegne: sei ancora in piedi.", 4);
        sfx("ui");
      }
    } else if (reason === "lost") {
      toast("Le creature ti hanno preso. Ti rialzi, la spada è ancora in mano.", 4.4);
      sfx("lose");
    } else if (slot) {
      toast("Ti alzi dal " + slot.table.toLowerCase() + ".", 3);
      sfx("ui");
    }

    syncTables();
    updatePowerHud();
  }

  function interact() {
    if (mode === "intro") {
      startGame();
      return;
    }
    if (mode === "arena") {
      if (arena && (!arena.live() || arena.endless)) leaveArena("leave");
      return;
    }
    if (mode === "hub") {
      /* se la donna e il suo tavolo si contendono il posto, vince il più vicino */
      var woman = hub.nearWoman && hub.womanD <= hub.nearD;
      if (woman) talkToWoman();
      else if (hub.near) enterArena(hub.near.power);
    }
  }

  /* ------------------------------------------------------------
     LA SPADA — un fendente verso il punto che guardi
     ------------------------------------------------------------ */
  function attack() {
    if (mode === "intro") { startGame(); return; }
    if (mode !== "arena" || !arena) return;
    arena.attack(pointer, powers);
  }

  /* ------------------------------------------------------------
     LA DONNA DAGLI OCCHI ROSSI
     Parla solo quando i quattro minigiochi sono chiusi. E non
     fonde niente: apre un quinto tavolo sulla sabbia, con dentro
     tutti e quattro i poteri, da usare uno alla volta.
     ------------------------------------------------------------ */
  function talkToWoman() {
    if (powers.infinite) {
      toast("La donna dagli occhi rossi tiene gli occhi chiusi. Il suo tavolo è lì ai suoi piedi: siediti quando vuoi.", 5.4);
      return;
    }
    var won = powers.wonCount();
    if (won < 4) {
      toast("Ti guarda e non parla. Minigiochi chiusi: " + won + " di 4.", 4.4);
      return;
    }
    powers.grantInfinite();
    saveGame();
    syncTables();
    updatePowerHud();
    sfx("win");
    toast("La donna apre gli occhi e indica la sabbia ai suoi piedi: un quinto tavolo. Dentro non c'è un potere fuso — " +
      "ci sono tutti e quattro, e scegli tu quale accendere, uno alla volta. Le ondate, lì, non finiscono.", 9);
  }

  /* ------------------------------------------------------------
     IL SALVATAGGIO: i minigiochi chiusi e la modalità infinita
     restano anche se chiudi il browser.
     ------------------------------------------------------------ */
  var SAVE_KEY = "spiaggia.save.v1";

  function loadSave() {
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s && s.won) {
        for (var i = 0; i < s.won.length; i++) {
          var sl = powers.slot(s.won[i]);
          if (sl) { sl.unlocked = true; sl.won = true; }
        }
      }
      if (s && s.infinite) powers.grantInfinite();
    } catch (err) { /* niente memoria: si ricomincia */ }
  }

  function saveGame() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify({
        won: powers.wonIds(),
        infinite: powers.infinite
      }));
    } catch (err) { /* pazienza */ }
  }

  function usePower(id) {
    if (mode !== "arena" || !arena || !arena.live()) {
      if (mode === "hub") toast("I poteri si accendono solo seduti a un tavolo.", 2.6);
      return;
    }
    var slot = powers.slot(id);
    if (!slot) return;

    var res = powers.use(id);
    if (res === "locked") {
      toast("Sigillato: il " + slot.table.toLowerCase() + " non è ancora aperto.", 3.4);
      sfx("locked");
    } else if (res === "cd") {
      toast("In ricarica: " + Math.ceil(slot.cd) + " secondi.", 2);
    } else if (res === "ok") {
      toast(slot.name + " — " + SP.Powers.DURATION + " secondi.", 2.4);
      sfx("power");
    }
    updatePowerHud();
  }

  function startGame() {
    if (mode !== "intro") return;
    mode = "hub";
    elIntro.classList.add("is-off");
    window.setTimeout(function () { elIntro.style.display = "none"; }, 900);
    if (elStart.blur) elStart.blur();
    setScene("hub");
    setObjective("MINIGIOCHI CHIUSI", powers.wonCount() + " / 4");
    if (SP.Sound) SP.Sound.unlock();
    windOn();
    sfx("ui");
    /* una riga sola, e corta: chi ha bisogno del resto lo chiede a
       Charles (il «?» in basso a destra). Prima qui si leggeva un
       manuale — WASD, spada, tavoli, poteri, e perfino da quale tavolo
       cominciare — e i quattro riquadri dei poteri si accendevano
       subito, su una sabbia dove non servono a niente. */
    if (!telefono()) toast("WASD — muoversi · E — tavoli · SPAZIO — spada", 6);
  }

  elStart.addEventListener("click", startGame);

  /* per chi sta fuori (l'intro a codice, le levette del telefono) */
  SP.start = startGame;
  SP.modo = function () { return mode; };
  /* per le prove: dove sei, che partita è, sedersi a un tavolo */
  SP.stato = function () { return { hub: hub, arena: arena, powers: powers, aria: aria, vetro: VETRO, fino: fino }; };
  SP.siediti = enterArena;
  SP.poteri = function () {
    var out = [], ids = ["time", "warp", "love", "shield"], i, sl;
    for (i = 0; i < ids.length; i++) { sl = powers.slot(ids[i]); if (sl && sl.unlocked) out.push({ id: ids[i], nome: String(sl.short || sl.name || ids[i]).toLowerCase(), tasto: "Digit" + (i + 1) }); }
    return out;
  };
  SP.centro = function () {
    if (mode !== "arena" || !arena || !arena.player) return null;
    var r = canvas.getBoundingClientRect();
    return { x: r.left + arena.player.x / VIEW.w * r.width, y: r.top + arena.player.y / VIEW.h * r.height };
  };

  /* ------------------------------------------------------------
     IL VENTO
     Il suono non ha più un bottone: si accende col primo gesto e
     resta. Il vento è il fondo della spiaggia, e sotto le mani che
     menano si abbassa da solo (SP.Sound.duck).
     ------------------------------------------------------------ */
  function windOn() {
    if (SP.Sound && SP.Sound.wind) { try { SP.Sound.wind(true); } catch (e) { } }
  }

  /* ============================================================
     L'HUB: camminare, guardare, avvicinarsi ai tavoli
     ============================================================ */
  function updateHub(dt) {
    var p = hub;
    var mx = ((keys["d"] || keys["arrowright"]) ? 1 : 0) - ((keys["a"] || keys["arrowleft"]) ? 1 : 0);
    var my = ((keys["s"] || keys["arrowdown"]) ? 1 : 0) - ((keys["w"] || keys["arrowup"]) ? 1 : 0);

    p.moving = !!(mx || my);
    if (p.moving) {
      var inv = 1 / Math.sqrt(mx * mx + my * my);
      p.v = Math.min(1, (p.v || 0) + dt * 6);
      p.x += mx * inv * 252 * p.v * dt;
      p.y += my * inv * 214 * p.v * dt;
      p.walk += dt * 9.4 * (0.4 + 0.6 * p.v);
      if (mx) p.face = mx > 0 ? 1 : -1;
    } else p.v = 0;
    fuori(p);

    p.x = clamp(p.x, 46, B.WORLD.w - 46);
    p.y = clamp(p.y, B.WORLD.walkTop, B.WORLD.walkBottom);

    var camTarget = clamp(p.x - VIEW.w / 2, 0, B.WORLD.w - VIEW.w);
    hub.cam.x += (camTarget - hub.cam.x) * Math.min(1, dt * 5.5);

    var near = null;
    var best = 132;
    for (var i = 0; i < tables.length; i++) {
      if (tables[i].hidden) continue;
      var d = dist(p.x, p.y, tables[i].x, tables[i].y);
      if (d < best) {
        best = d;
        near = tables[i];
      }
    }
    hub.near = near;
    hub.nearD = near ? best : 1e9;

    /* la donna dagli occhi rossi, al centro della riva */
    var dw = dist(p.x, p.y, hub.observer.x, hub.observer.y - 60);
    hub.womanD = dw;
    hub.nearWoman = dw < 180;

    /* il suo tavolo è ai suoi piedi: vince chi è più vicino */
    var woman = hub.nearWoman && hub.womanD <= hub.nearD;

    if (woman) {
      if (powers.infinite) setPrompt("la donna dagli occhi rossi — E per parlarle · il suo tavolo è lì ai suoi piedi");
      else if (powers.allWon()) setPrompt("E — la donna dagli occhi rossi ti aspetta");
      else setPrompt("E — la donna dagli occhi rossi (" + powers.wonCount() + " / 4 minigiochi)");
    } else if (near && near.power === INFINITE_ID) {
      setPrompt(near.open
        ? "E — il tavolo della donna: tutti e quattro i poteri, ondate senza fine"
        : "il tavolo della donna — ancora sabbia");
    } else if (near) {
      var s = powers.slot(near.power);
      if (!near.open) setPrompt(s.table.toLowerCase() + " — sigillato");
      else if (s.won) setPrompt("E — torna al " + s.table.toLowerCase());
      else setPrompt("E — siediti al " + s.table.toLowerCase());
    } else {
      setPrompt("");
    }
  }

  /* ============================================================
     L'ARIA — le cose che cambiano piano: il colore del tavolo, la luna
     che si spegne col tempo, il mare che si ferma quando fermi il tempo
     ============================================================ */
  function verso(v, a, k) { return v + (a - v) * k; }
  function respira(dt) {
    var chi = mode === "arena" && arena ? arena.powerId : "hub", k = Math.min(1, dt * 1.8), ids = ["time", "warp", "love", "shield"], i, fase = 0;
    var gelo = mode === "arena" && powers.isFrozen(), T = TINTE[chi] || TINTE.hub;
    aria.t = time; aria.cam = mode === "arena" ? 300 : hub.cam.x;
    if (!gelo) aria.mare += dt;
    for (i = 0; i < 4; i++) aria.umore[i] = verso(aria.umore[i], chi === ids[i] ? 1 : 0, aria.buio > 0.9 ? 1 : k);
    for (i = 0; i < 3; i++) aria.tinta[i] = verso(aria.tinta[i], T[i], aria.buio > 0.9 ? 1 : k);
    aria.casa = verso(aria.casa, chi === INFINITE_ID ? 1 : 0, aria.buio > 0.9 ? 1 : k);
    /* la luna è l'orologio: quando è tutta nera arriva il guardiano */
    if (mode === "arena" && arena && !arena.endless) fase = arena.phase === "fight" ? Math.min(1, arena.t / arena.goal) : arena.phase === "won" ? 0 : 1;
    aria.fase = verso(aria.fase, fase, aria.buio > 0.9 ? 1 : k);
    aria.gelo = verso(aria.gelo, gelo ? 1 : 0, Math.min(1, dt * 6));
    aria.salto = verso(aria.salto, mode === "arena" && powers.isPhased() ? 1 : 0, Math.min(1, dt * 6));
    aria.ferita = mode === "arena" && arena ? (arena.phase === "lost" ? Math.max(aria.ferita, 0.55) : arena.flash) : 0;
    aria.buio = Math.max(0, aria.buio - dt * 1.5);
    aria.centro = mode === "arena" && arena ? [arena.player.x, arena.player.y - 36] : [800, 450];
    F.orlo = ORLI[chi] || ORLI.hub;
  }

  /* ============================================================
     DISEGNO
     ============================================================ */
  function sfondo(t, cam) {
    if (VETRO) { F.lontani(ctx, t, cam.x); return; }
    B.drawSky(ctx, t);
    B.drawSea(ctx, t, cam);
    F.lontani(ctx, t, cam.x);
    B.drawSand(ctx, t, cam);
  }
  function luce(x, y, h, r, c, f) { FO.luci.push({ x: x, y: y, h: h, r: r, c: c, f: f }); }
  function luceColore(hex) { var q = F.rgb(hex); return [q[0] / 255, q[1] / 255, q[2] / 255]; }
  function luciFisse(t, cam) {
    luce(668, 416, 150, 250, [1, 0.74, 0.42], 0.95 + 0.04 * Math.sin(t * 13));
    luce(1538, 444, 44, 120, [1, 0.78, 0.48], 0.9);
    /* il faro della lumaca, quando gira verso la riva */
    if (F.faro && F.faro.f > 0.02) luce(cam + F.faro.x - 60, 470, 300, 900, [1, 0.94, 0.8], 0.34 * F.faro.f);
  }

  function drawHub(t) {
    var cam = hub.cam.x, i, it, tb;
    F.lunaX = 1236 - cam * 0.035 + cam;
    sfondo(t, hub.cam);
    if (FO) {
      FO.luci.length = 0;
      luce(hub.x - hub.face * 16, hub.y + 4, 46, 150, [1, 0.74, 0.44], 0.95);
      for (i = 0; i < tables.length; i++) { tb = tables[i]; if (tb.hidden || Math.abs(tb.x - cam - 800) > 1150) continue; luce(tb.x, tb.y + 4, 74, 175, luceColore(tb.color), tb.open ? 1.05 : 0.10); }
      if (Math.abs(hub.observer.x - cam - 800) < 1100) luce(hub.observer.x, hub.observer.y + 10, 90, 190, [1, 0.13, 0.08], 0.62 + 0.08 * Math.sin(t * 1.7));
      luciFisse(t, cam);
    }

    ctx.save();
    ctx.translate(-cam, 0);
    F.disegnaOrme(ctx, t);

    var list = [{ y: hub.observer.y, k: 0 }, { y: hub.y, k: 1 }];
    for (i = 0; i < LUOGHI.length; i++) list.push({ y: LUOGHI[i].y, k: 2, r: LUOGHI[i] });
    for (i = 0; i < tables.length; i++) {
      if (tables[i].hidden) continue;
      list.push({ y: tables[i].ghost.y + 14, k: 3, r: tables[i] });
      list.push({ y: tables[i].y, k: 4, r: tables[i] });
    }
    list.sort(function (a, b) { return a.y - b.y; });

    for (i = 0; i < list.length; i++) {
      it = list[i];
      if (it.r && Math.abs(it.r.x - cam - 800) > 1060) continue;
      if (it.k === 0) F.donna(ctx, t, hub.observer, hub, powers.infinite ? "chiusi" : powers.allWon() ? "attesa" : "");
      else if (it.k === 2) F.luogo(ctx, it.r.nome, it.r.x, it.r.y, it.r.s, t);
      else if (it.k === 3) F.ospite(ctx, it.r.ghost, t, it.r.power);
      else if (it.k === 4) F.tavolo(ctx, it.r, t, hub.near === it.r);
      else F.camminatore(ctx, hub.x, hub.y, t, {
        face: hub.face, walk: hub.walk, moving: hub.moving,
        spada: { ang: hub.face > 0 ? 0.94 : Math.PI - 0.94 }
      });
    }
    ctx.restore();
    lucciole(t, cam);

    if (!VETRO) {
      if (B.drawAtmos) B.drawAtmos(ctx, t, hub.cam);
      /* il buio ai bordi: la spiaggia non finisce, si scurisce */
      var vg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h * 0.56, 250, VIEW.w / 2, VIEW.h * 0.56, 980);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,0.78)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    }
  }

  /* le lucciole del mare: punti freddi che salgono dalla riva */
  function lucciole(t, cam) {
    if (!VETRO) return;
    for (var i = 0; i < 26; i++) {
      var r = B.rnd, vita = (t * (0.04 + r(i + 3001) * 0.06) + r(i + 3101)) % 1, k = 0.5 + r(i + 3401);
      var x = B.wrap(r(i + 3201) * 2600 - cam * (0.7 + k * 0.4) + Math.sin(t * 0.4 + i) * 34, 1800) - 100, y = 380 + r(i + 3301) * 500 - vita * 160;
      var a = Math.sin(vita * Math.PI) * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.7));
      if (a < 0.04) continue;
      ctx.fillStyle = "rgba(196,222,255," + (a * 0.85).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(x, y, 0.9 + k * 0.9, 0, 6.2832); ctx.fill();
    }
  }

  function drawArena(t) {
    var cam = { x: 300, y: 0 }, i;
    F.lunaX = 1225;
    sfondo(t, cam);
    if (FO) { FO.luci.length = 0; arena.luci(FO.luci, powers); luciFisse(t, cam.x); }
    ctx.save();
    ctx.translate(-cam.x, 0);
    F.lunaX += 300;
    for (i = 0; i < LUOGHI.length; i++) if (Math.abs(LUOGHI[i].x - 1100) < 1000) F.luogo(ctx, LUOGHI[i].nome, LUOGHI[i].x, LUOGHI[i].y, LUOGHI[i].s, t);
    ctx.restore();
    F.lunaX = 1225;
    /* lei guarda, da lontano, contro il mare */
    ctx.save(); ctx.translate(985, 402); ctx.scale(0.52, 0.52);
    F.lunaX = 1900; F.donna(ctx, t, { x: 0, y: 0 }, { x: (arena.player.x - 985), y: 0 }, arena.endless ? "attesa" : ""); F.lunaX = 1225;
    ctx.restore();
    arena.draw(ctx, t, powers);
    if (VETRO) lucciole(t, cam.x); else if (B.drawAtmos) B.drawAtmos(ctx, t, cam);
  }

  /* ============================================================
     IL CICLO
     ============================================================ */
  var hudT = 0;

  function frame(now) {
    if (last) misuraPasso(now - last);
    var dt = last ? (now - last) / 1000 : 0.016;
    last = now;
    if (dt > 0.05) dt = 0.05;

    /* LA PAUSA — Charles o la radio aperti (museo/sosta.js): la
       spiaggia sotto non si muove, le ombre non arrivano, il tempo
       dell'arena non scende, e la musica del tavolo resta dov'è. Il
       fotogramma si richiede lo stesso: l'ultimo disegno resta a
       schermo, invece di un canvas fermo che nessuno ridisegna. `last`
       è già aggiornato: quando si chiude, il primo dt è normale. */
    if (root.MUSEO && root.MUSEO.SOSTA && root.MUSEO.SOSTA.fermo()) {
      requestAnimationFrame(frame);
      return;
    }

    time += dt;

    if (mode !== "intro") {
      powers.update(dt);

      hudT += dt;
      if (hudT > 0.08) {
        hudT = 0;
        updatePowerHud();
      }

      if (toastT > 0) {
        toastT -= dt;
        if (toastT <= 0) elToast.classList.remove("is-on");
      }
    }

    /* spada tenuta premuta, promemoria che se ne va, aria che cambia */
    if (premuto && mode === "arena") attack();
    if (mode === "arena" && promptT > 0 && (promptT -= dt) <= 0) setPrompt("");
    respira(dt);

    if (mode === "hub") {
      updateHub(dt);
      setObjective("MINIGIOCHI CHIUSI", powers.wonCount() + " / 4");
    } else if (mode === "arena" && arena) {
      var res = arena.update(dt, readInput(), powers);
      if (res) {
        leaveArena(res);
      } else if (arena.endless) {
        /* il tavolo della donna: l'obiettivo sono le ondate, e ogni
           ondata si chiude quando il conto è saldato */
        if (arena.waveGap > 0) {
          setObjective("ONDATA " + arena.wave, "chiusa · arriva la " + (arena.wave + 1));
        } else if (arena.boss) {
          setObjective("GUARDIANO · ONDATA " + arena.wave,
            arena.boss.k.nome.toLowerCase() + " · ne restano " + arena.waveLeft);
        } else {
          setObjective("ONDATA " + arena.wave,
            arena.waveLeft + " di " + arena.waveTotal + " · " + arena.kills + " uccisi");
        }
      } else if (arena.phase === "boss") {
        setObjective("GUARDIANO", arena.boss
          ? arena.boss.k.nome.toLowerCase() + " · " + Math.max(0, arena.boss.hp) + " colpi"
          : "—");
      } else if (arena.phase === "won" || arena.phase === "lost") {
        setObjective("SOPRAVVIVI", arena.kills + " uccisi");
      } else {
        setObjective("SOPRAVVIVI",
          Math.ceil(Math.max(0, arena.goal - arena.t)) + " s · " + arena.kills + " uccisi");
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, VIEW.w, VIEW.h);

    if (mode === "arena" && arena) drawArena(time);
    else drawHub(time);

    /* per ultimo lo shader: sotto la spiaggia, sopra il vetro */
    if (VETRO) {
      try { FO.disegna(aria, canvas); }
      catch (e) { VETRO = false; document.body.classList.remove("vetro"); if (root.console && console.warn) console.warn("[fondale]", e); }
    }

    requestAnimationFrame(frame);
  }

  /* ============================================================
     L'AVVIO
     ============================================================ */
  powers.onTeleport = function () {
    if (mode === "arena" && arena && arena.live()) arena.teleport(pointer);
  };

  powers.onUse = function () {
    updatePowerHud();
  };

  loadSave();
  buildPowerHud();
  updatePowerHud();
  syncTables();
  setScene("hub");
  setObjective("MINIGIOCHI CHIUSI", powers.wonCount() + " / 4");

  requestAnimationFrame(frame);
})(window);
