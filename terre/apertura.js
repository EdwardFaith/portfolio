/* ============================================================
   L'APERTURA — come si entra nelle terre.
   Prima c'era il disegno, subito: adesso si entra come in un film.
   Il tubo si accende (una riga di luce che si apre), scendono le
   bande nere, il titolo arriva sdoppiato in rosso e in ciano come
   su un nastro consumato, sotto si scrive il nome del posto, e una
   lama di luce passa sul vetro. Poi le bande si ritirano e si gioca.

   Ogni zona nuova ha il suo cartello, più corto. La prima volta
   della visita c'è tutta l'accensione; dopo, solo il cartello.

   E sempre, sopra a tutto, LA CENERE: pochi fiocchi che scendono
   piano e si spostano con la camera, più vicini e più lontani.
   Non sono un effetto: sono l'aria del posto. Pochi, lenti, e non
   coprono mai niente.

   Niente ferma il gioco: si può camminare mentre il titolo si
   scrive, e un tasto o un tocco lo fanno sparire prima.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || {}, T = M.TERRE, doc = root.document;
  if (!T || !doc) return;

  var NOMI = {
    spiaggia:    ["LA SPIAGGIA DI CENERE", "il mare nero fa rumore di televisore"],
    stazione:    ["LA STAZIONE", "il treno passa quando passa"],
    bosco:       ["IL BOSCO ROSSO", "sopra gli alberi, un ragno grande come il sole"],
    rovine:      ["LE ROVINE", "quello che resta quando si smette di ricordare"],
    citta:       ["LA CITTÀ DI MARMO", "case murate, insegne senza parole"],
    scalinata:   ["LA SCALINATA", "le lampade piantate nei gradini"],
    preingresso: ["IL PREINGRESSO", "gli agenti aspettano chi sale"],
    casa:        ["DENTRO", "una parete, un pavimento, una lampada"],
    tempio:      ["IL TEMPIO", "non è la fine: è dove si finisce"],
    fabbriche:   ["LATTE MATERNO", "le fabbriche non dormono"]
  };
  function nomeDi(id) {
    if (NOMI[id]) return NOMI[id];
    if (/^zoan|lucidus|fogn|reparto|uffic|scalata|strada|tana/i.test(id)) return ["LUCIDUS CITY", "chi è nato qui non ha mai imparato a leggere"];
    return [String(id || "").toUpperCase(), ""];
  }

  var CSS = '' +
    '#ap{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;font-family:Inconsolata,Consolas,ui-monospace,monospace}' +
    '#ap .bn{position:absolute;left:0;right:0;height:0;background:#000;transition:height 1.1s cubic-bezier(.7,0,.2,1)}' +
    '#ap .bn.a{top:0}#ap .bn.b{bottom:0}' +
    '#ap.su .bn{height:11vh}' +
    '#ap .nero{position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.4s ease}' +
    '#ap.tubo .nero{opacity:1;transition:none}' +
    '#ap .riga{position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:#fff;box-shadow:0 0 30px 6px rgba(255,240,220,.8),0 0 120px 30px rgba(196,33,28,.35);transform:scaleX(0);opacity:0}' +
    '#ap.tubo .riga{animation:apRiga 1.15s cubic-bezier(.6,0,.2,1) forwards}' +
    '@keyframes apRiga{0%{transform:scaleX(0);opacity:1}35%{transform:scaleX(1);opacity:1;height:2px}70%{transform:scaleX(1) scaleY(1);opacity:1}100%{transform:scaleX(1) scaleY(260);opacity:0}}' +
    '#ap .ti{position:absolute;left:0;right:0;top:50%;transform:translateY(-58%);text-align:center;opacity:0;transition:opacity .9s ease,filter .9s ease;filter:blur(10px)}' +
    '#ap.ti-on .ti{opacity:1;filter:blur(0)}' +
    '#ap.ti-via .ti{opacity:0;filter:blur(6px);transition-duration:1.2s}' +
    '#ap .ti .so{font-size:clamp(9px,1.1vw,12px);letter-spacing:.6em;color:rgba(232,220,192,.55);text-transform:uppercase;margin-bottom:1.6vh}' +
    '#ap .ti h1{margin:0;font-weight:700;font-size:clamp(30px,7.4vw,96px);letter-spacing:.16em;line-height:1;color:#efe6d2;text-shadow:4px 0 rgba(255,0,40,.55),-4px 0 rgba(0,220,255,.42),0 0 40px rgba(255,240,215,.25);animation:apTrema 3.2s steps(1) infinite}' +
    '@keyframes apTrema{0%,91%,100%{transform:none;clip-path:none}92%{transform:translate(-6px,1px) skewX(6deg);clip-path:inset(12% 0 48% 0)}94%{transform:translate(5px,-1px);clip-path:inset(55% 0 8% 0)}96%{transform:none}}' +
    '#ap .ti .li{width:0;height:1px;margin:2.4vh auto 1.6vh;background:linear-gradient(90deg,transparent,#c4211c,transparent);transition:width 1.4s cubic-bezier(.2,.8,.2,1) .4s}' +
    '#ap.ti-on .ti .li{width:min(460px,60vw)}' +
    '#ap .ti .nz{font-size:clamp(12px,1.7vw,19px);letter-spacing:.42em;color:#e9dcc0;min-height:1.4em}' +
    '#ap .ti .nz b{font-weight:400;color:#c4211c}' +
    '#ap .ti .sb{margin-top:1vh;font-size:clamp(10px,1.2vw,13px);letter-spacing:.14em;color:rgba(232,220,192,.5);font-style:italic;min-height:1.4em}' +
    '#ap .lama{position:absolute;top:-20%;bottom:-20%;width:22vw;left:-30vw;background:linear-gradient(100deg,transparent,rgba(255,245,225,.10) 45%,rgba(255,245,225,.22) 50%,rgba(255,245,225,.10) 55%,transparent);transform:skewX(-14deg);mix-blend-mode:screen;opacity:0}' +
    '#ap.lama-on .lama{animation:apLama 2.4s cubic-bezier(.4,0,.2,1) forwards}' +
    '@keyframes apLama{0%{left:-30vw;opacity:0}15%{opacity:1}100%{left:120vw;opacity:0}}' +
    /* il cartello corto di zona: in basso a sinistra, sopra la banda */
    '#ap .cz{position:absolute;left:0;right:0;text-align:center;top:calc(9vh + 28px + env(safe-area-inset-top,0px));opacity:0;transform:translateY(-8px);transition:opacity .8s,transform .8s cubic-bezier(.2,.8,.2,1);text-shadow:0 0 18px rgba(0,0,0,.9)}' +
    '#ap.cz-on .cz{opacity:1;transform:none}' +
    '#ap .cz i{display:block;font-style:normal;font-size:10px;letter-spacing:.5em;color:#c4211c;margin-bottom:6px}' +
    '#ap .cz b{display:block;font-weight:700;font-size:clamp(18px,3vw,34px);letter-spacing:.18em;color:#efe6d2;text-shadow:3px 0 rgba(255,0,40,.45),-3px 0 rgba(0,220,255,.35)}' +
    '#ap .cz em{display:block;margin-top:6px;font-size:12px;letter-spacing:.1em;color:rgba(232,220,192,.55)}' +
    '#cenere{position:fixed;inset:0;z-index:25;pointer-events:none}' +
    '@media (prefers-reduced-motion:reduce){#ap .ti h1{animation:none}#cenere{display:none}}';

  var st = doc.createElement("style"); st.textContent = CSS; doc.head.appendChild(st);
  var ap = doc.createElement("div"); ap.id = "ap";
  ap.innerHTML = '<div class="nero"></div><div class="riga"></div><div class="lama"></div>' +
    '<div class="bn a"></div><div class="bn b"></div>' +
    '<div class="ti"><div class="so">emanuele baccigalupi · presenta</div><h1>LE TERRE</h1><div class="li"></div><div class="nz"></div><div class="sb"></div></div>' +
    '<div class="cz"><i>▍ zona</i><b></b><em></em></div>';
  (doc.getElementById("sala") || doc.body).appendChild(ap);

  var timers = [];
  function dopo(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function pulisci() { while (timers.length) clearTimeout(timers.pop()); }
  function scrivi(el, testo, vel, fine) {
    var i = 0;
    (function passo() {
      i += 1;
      el.textContent = testo.slice(0, i);
      if (i < testo.length) timers.push(setTimeout(passo, vel));
      else if (fine) fine();
    })();
  }

  var inCorso = false;
  function chiudi() {
    if (!inCorso) return;
    inCorso = false;
    pulisci();
    ap.classList.remove("tubo");
    ap.classList.add("ti-via");
    setTimeout(function () { ap.classList.remove("su", "ti-on", "ti-via", "lama-on"); }, 900);
  }

  /* LA PRIMA VOLTA: il tubo si accende */
  function grande(id) {
    var n = nomeDi(id);
    inCorso = true;
    pulisci();
    ap.className = "tubo";
    ap.querySelector(".nz").textContent = "";
    ap.querySelector(".sb").textContent = "";
    if (T.suono && T.suono.ronzio) { try { T.suono.ronzio(); } catch (e) { } }
    dopo(900, function () { ap.classList.remove("tubo"); ap.classList.add("su"); });
    dopo(1300, function () { ap.classList.add("ti-on"); });
    dopo(2100, function () {
      scrivi(ap.querySelector(".nz"), n[0], 55, function () {
        dopo(250, function () { scrivi(ap.querySelector(".sb"), n[1], 28); });
      });
      ap.classList.add("lama-on");
    });
    dopo(6400, chiudi);
  }

  /* LE ALTRE VOLTE: il nome del posto, in alto, e basta */
  var czT = 0;
  function piccolo(id) {
    var n = nomeDi(id);
    if (inCorso) return;
    ap.querySelector(".cz b").textContent = n[0];
    ap.querySelector(".cz em").textContent = n[1];
    /* niente bande: il gioco è già in corso, e le bande coprivano il
       pavimento e chi ci cammina sopra. Solo il nome, in alto */
    ap.classList.add("cz-on", "lama-on");
    clearTimeout(czT);
    czT = setTimeout(function () { ap.classList.remove("cz-on", "lama-on"); }, 3200);
  }

  /* chi tocca o preme qualcosa durante il titolo lo manda via */
  ["keydown", "pointerdown"].forEach(function (t) {
    root.addEventListener(t, function () { if (inCorso && performance.now() - partito > 1400) chiudi(); }, true);
  });

  var CHIAVE = "terre-apertura", partito = 0, ultima = null, primo = true;
  function guarda() {
    var z = T.zona ? T.zona() : null, id = z && z.id;
    if (id && id !== ultima) {
      var prima = ultima;
      ultima = id;
      var vista = false;
      try { vista = sessionStorage.getItem(CHIAVE) === "1"; } catch (e) { }
      if (primo && !vista) {
        partito = performance.now();
        grande(id);
        try { sessionStorage.setItem(CHIAVE, "1"); } catch (e) { }
      } else if (prima !== null || primo) {
        piccolo(id);
      }
      primo = false;
    }
  }

  /* ---------------- LA CENERE ---------------- */
  var cv = doc.createElement("canvas"); cv.id = "cenere";
  (doc.getElementById("sala") || doc.body).appendChild(cv);
  var cx = cv.getContext("2d"), W = 0, H = 0, dpr = 1, fiocchi = [];
  function misura() {
    dpr = Math.min(2, root.devicePixelRatio || 1);
    W = root.innerWidth || 800; H = root.innerHeight || 450;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    var n = Math.round(Math.min(90, (W * H) / 16000));
    while (fiocchi.length < n) fiocchi.push(nuovo(true));
    fiocchi.length = n;
  }
  function nuovo(ovunque) {
    var z = Math.random();               /* 0 lontano, 1 vicino */
    return {
      x: Math.random() * (W || 800), y: ovunque ? Math.random() * (H || 450) : -10,
      z: z, r: 0.5 + z * z * 2.2, v: 6 + z * 22, f: Math.random() * 6.3,
      a: 0.12 + z * 0.35, caldo: Math.random() < 0.12
    };
  }
  root.addEventListener("resize", misura);
  misura();

  var camPrima = null, tPrima = 0;
  function ciclo(t) {
    var dt = Math.min(0.05, (t - tPrima) / 1000 || 0.016); tPrima = t;
    guarda();
    var camX = T.cam ? T.cam.x : 0, d = camPrima == null ? 0 : camX - camPrima;
    camPrima = camX;
    var treD = T.treD && T.treD();
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    if (!treD && !doc.hidden) {
      var sc = W / ((T.cam && T.cam.w) || W);
      for (var i = 0; i < fiocchi.length; i++) {
        var p = fiocchi[i];
        p.f += dt * (0.6 + p.z);
        p.y += p.v * dt;
        p.x += Math.sin(p.f) * 6 * dt - d * sc * (0.25 + p.z * 0.9);
        if (p.y > H + 10) { fiocchi[i] = nuovo(false); continue; }
        if (p.x < -20) p.x += W + 40; else if (p.x > W + 20) p.x -= W + 40;
        cx.globalAlpha = p.a;
        cx.fillStyle = p.caldo ? "#ffb48a" : "#e8dfcf";
        cx.beginPath();
        cx.ellipse(p.x, p.y, p.r * 1.3, p.r, p.f, 0, 6.3);
        cx.fill();
      }
      cx.globalAlpha = 1;
    }
    root.requestAnimationFrame(ciclo);
  }
  root.requestAnimationFrame(ciclo);

  T.apertura = { grande: function () { grande(ultima || "spiaggia"); }, piccolo: function () { piccolo(ultima || "spiaggia"); } };
})(typeof window !== "undefined" ? window : globalThis);
