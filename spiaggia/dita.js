/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   LE DITA — i comandi del telefono, fatti per questo gioco

     pollice SINISTRO   la levetta. Sta sempre in basso a sinistra; se
                        appoggi il dito altrove, viene lei da te. Più la
                        spingi e più cammini svelto, in ogni direzione.
     pollice DESTRO     la SPADA, il tasto grande. Tienilo premuto: mena da
                        solo verso il nemico più vicino. Se da lì trascini,
                        colpisce dove trascini tu.
                        Attorno, ad arco: lo SCATTO e i poteri che hai
                        già imparato (gli altri non si vedono nemmeno).
     sulla sabbia       niente spada, niente scatto. Vicino a un tavolo o a
                        la donna compare un tasto solo: siediti, parla. Oppure
                        si tocca la cosa: se è lontana, ci va lui da solo.
     in alto            si esce: «soffitta» sulla sabbia, «alzati» ai tavoli.

   Non usa ../comandi-touch.js, che serve ai giochi dove si mira: qui
   gli chiede solo se questo è un telefono.
   ============================================================ */
(function (root) {
  "use strict";
  var SP = root.SPIAGGIA || (root.SPIAGGIA = {}), doc = root.document;

  function svg(d, pieno) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" ' + (pieno ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"') + '/></svg>'; }
  var ICO = {
    spada: svg("M20.5 3.5 9.2 14.8M20.5 3.5l-1 5L11 17M20.5 3.5l-5 1L7 13M5.6 13.4l5 5M8 16l-4.4 4.4"),
    scatto: svg("M4 6l6 6-6 6M12 6l6 6-6 6"),
    time: svg("M6.5 3.5h11M6.5 20.5h11M8 3.5c0 5 8 6 8 8.500s-8 3.500-8 8.500M16 3.500c0 5-8 6-8 8.500s8 3.500 8 8.500"),
    warp: svg("M12 12c0-1.600 2.400-1.600 2.400.3 0 2.600-4.900 2.700-4.900-.4 0-3.900 7.400-4 7.400.6 0 5.300-9.900 5.200-9.900-.8C7 5 19.500 5 19.500 12.500"),
    love: svg("M12 20C5 15 3.500 11.500 3.500 8.600 3.500 5.900 5.500 4 7.900 4c1.700 0 3.200.9 4.100 2.500C12.900 4.900 14.400 4 16.100 4c2.400 0 4.400 1.900 4.400 4.600 0 2.900-1.500 6.400-8.500 11.400z"),
    shield: svg("M12 3l7.500 2.500v5.500c0 5-3.200 8.200-7.500 10-4.300-1.800-7.500-5-7.500-10V5.500z"),
    tocca: svg("M9 11V5.500a1.800 1.800 0 013.600 0V11M12.600 10.500V9.300a1.700 1.700 0 013.400 0V12M16 11.300a1.600 1.600 0 013.200 0v3.200c0 3.800-2.600 6.500-6.400 6.500-3 0-4.600-1.300-6-3.900L4.600 13.500c-.9-1.700 1.400-3 2.600-1.500L9 14V8"),
    siediti: svg("M7 3v18M7 12h10v9M7 12V7"),
    parla: svg("M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9a3 3 0 100 6 3 3 0 000-6z")
  };

  var CSS =
    "#dita{position:fixed;inset:0;z-index:47;pointer-events:none;display:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:Inconsolata,ui-monospace,Menlo,monospace;--sx:env(safe-area-inset-left,0px);--dx:env(safe-area-inset-right,0px);--giu:env(safe-area-inset-bottom,0px)}" +
    "#dita.vivo{display:block}" +
    "#dita .zona{position:absolute;top:22%;bottom:0;width:50%;pointer-events:auto;touch-action:none}#dita .zona.s{left:0}#dita .zona.d{right:0}" +
    /* la levetta */
    "#dita .leva{position:absolute;width:124px;height:124px;margin:-62px 0 0 -62px;border-radius:50%;border:2px solid rgba(214,226,255,.26);background:radial-gradient(circle,rgba(8,10,18,.10) 35%,rgba(8,10,18,.42) 100%);opacity:.62;transition:opacity .2s}" +
    "#dita .leva.on{opacity:1;border-color:rgba(214,226,255,.5)}" +
    "#dita .leva i{position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:radial-gradient(circle at 36% 30%,#dfe8ff,#8593b8 58%,#3d4763);box-shadow:0 4px 14px rgba(0,0,0,.6)}" +
    /* i tasti tondi */
    "#dita button{position:absolute;pointer-events:auto;touch-action:none;margin:0;padding:0;border-radius:50%;border:2px solid var(--c,#c9d6f2);color:var(--c,#dfe8ff);background:rgba(8,10,18,.62);display:flex;align-items:center;justify-content:center;box-shadow:0 3px 14px rgba(0,0,0,.55);overflow:hidden;font:700 10px/1 inherit;transition:transform .08s,opacity .2s}" +
    "#dita button svg{width:50%;height:50%;position:relative;z-index:1}" +
    "#dita button.giu{transform:scale(.92);background:var(--c,#c9d6f2);color:#0a0c14}" +
    "#dita button[hidden]{display:none}" +
    "#dita .spada{width:92px;height:92px;--c:#f1ead8;border-width:2.5px;background:radial-gradient(circle at 40% 32%,rgba(196,60,46,.72),rgba(80,14,12,.80))}" +
    "#dita .spada.giu{background:radial-gradient(circle at 40% 32%,#ff7a5e,#a3231a);color:#fff}" +
    "#dita .mira{position:absolute;width:0;height:0;opacity:0;transition:opacity .1s}#dita .mira.on{opacity:1}#dita .mira::after{content:'';position:absolute;left:50px;top:-11px;border:11px solid transparent;border-left:17px solid #ffd2b8;filter:drop-shadow(0 0 5px #ff5a3c)}" +
    "#dita .scatto{width:62px;height:62px}" +
    "#dita .potere{width:50px;height:50px}" +
    /* quanto manca: il velo scende mentre si ricarica; acceso, brilla */
    "#dita button::before{content:'';position:absolute;left:0;right:0;top:0;height:calc(var(--m,0) * 100%);background:rgba(3,4,9,.74);z-index:1}" +
    "#dita .potere.attesa,#dita .scatto.attesa{border-color:rgba(150,160,185,.45);color:rgba(190,200,225,.6)}" +
    "#dita .potere.acceso{background:var(--c);color:#0a0c14;box-shadow:0 0 22px var(--c)}" +
    "#dita .potere b{position:absolute;z-index:2;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;color:#fff;text-shadow:0 1px 3px #000}" +
    "#dita .potere.conta svg{opacity:.25}" +
    /* siediti, parla */
    "#dita .usa{width:104px;height:104px;--c:#ffd9a0;flex-direction:column;gap:7px;background:rgba(40,24,10,.78);animation:dita-batte 1.6s ease-in-out infinite}" +
    "#dita .usa svg{width:36px;height:36px}#dita .usa span{font-size:12px;letter-spacing:.06em;position:relative;z-index:1}" +
    "@keyframes dita-batte{50%{box-shadow:0 0 0 9px rgba(255,217,160,.13),0 3px 14px rgba(0,0,0,.55)}}" +
    "@media (prefers-reduced-motion:reduce){#dita .usa{animation:none}}" +
    /* alzarsi: in alto a sinistra, lontano dai pollici */
    "#dita .alzati{left:calc(12px + var(--sx));top:calc(12px + env(safe-area-inset-top,0px));width:auto;height:40px;padding:0 15px;border-radius:20px;border-width:1px;--c:rgba(232,226,214,.72);font-size:13px;letter-spacing:.04em}";

  SP.dita = function (opz) {
    var CT = root.ComandiTouch;
    if (!CT || !CT.touch || doc.getElementById("dita")) return null;
    doc.body.classList.add("telefono");
    var st = doc.createElement("style"); st.textContent = CSS; doc.head.appendChild(st);
    var R = doc.createElement("div"); R.id = "dita"; doc.body.appendChild(R);
    function el(tag, cls, html) { var e = doc.createElement(tag); e.className = cls; if (html) e.innerHTML = html; if (tag === "button") e.type = "button"; R.appendChild(e); return e; }
    var zs = el("div", "zona s"), zd = el("div", "zona d"), leva = el("div", "leva", "<i></i>"), pomo = leva.firstChild, mira = el("div", "mira");
    var bSpada = el("button", "spada", ICO.spada), bScatto = el("button", "scatto", ICO.scatto), bUsa = el("button", "usa", ICO.siediti + "<span>siediti</span>"), bAlzati = el("button", "alzati", "alzati");
    bSpada.setAttribute("aria-label", "spada"); bScatto.setAttribute("aria-label", "scatto");
    var POT = {};
    SP.stato().powers.slots.forEach(function (s) { var b = el("button", "potere", ICO[s.id] + "<b></b>"); b.style.setProperty("--c", s.color); b.setAttribute("aria-label", s.name); b.hidden = true; POT[s.id] = b; });

    /* ---- dove stanno: tutto gira attorno al centro della spada ---- */
    var CS = { x: 0, y: 0 }, CL = { x: 0, y: 0 };
    function metti(b, x, y) { b.style.left = (x - b._r) + "px"; b.style.top = (y - b._r) + "px"; }
    function disponi() {
      var W = root.innerWidth, H = root.innerHeight, alto = H > W, cs = root.getComputedStyle(R), dx = parseFloat(cs.getPropertyValue("--dx")) || 0;
      CS.x = W - (alto ? 72 : 82) - dx; CS.y = H - (alto ? 116 : 84);
      CL.x = alto ? Math.min(98, W * 0.25) : 112; CL.y = H - (alto ? 112 : 92);
      bSpada._r = 46; bScatto._r = 31; bUsa._r = 52; metti(bSpada, CS.x, CS.y); metti(bUsa, CS.x - 4, CS.y);
      function arco(b, gradi, r) { var a = gradi * Math.PI / 180; metti(b, CS.x + Math.cos(a) * r, CS.y - Math.sin(a) * r); }
      arco(bScatto, 203, 96);
      ["time", "warp", "love", "shield"].forEach(function (id, i) { POT[id]._r = 25; arco(POT[id], 167 - i * 30, 105); });
      if (!dito.s) posaLeva(CL.x, CL.y, 0, 0);
      mira.style.left = CS.x + "px"; mira.style.top = CS.y + "px";
    }

    /* ---- la levetta ---- */
    var dito = { s: null, d: null }, CORSA = 48;
    function posaLeva(x, y, dx, dy) { leva.style.left = x + "px"; leva.style.top = y + "px"; pomo.style.transform = "translate(" + dx + "px," + dy + "px)"; }
    function cammina(dx, dy) {
      var m = Math.sqrt(dx * dx + dy * dy), v = m < 7 ? 0 : 0.42 + 0.58 * Math.min(1, (m - 7) / (CORSA * 0.62));
      SP.leva = v ? { x: dx / m * v, y: dy / m * v } : null;
    }
    function giuS(e) { if (dito.s) return; e.preventDefault(); var vicino = Math.hypot(e.clientX - CL.x, e.clientY - CL.y) < 74; dito.s = { id: e.pointerId, x: vicino ? CL.x : e.clientX, y: vicino ? CL.y : e.clientY }; try { zs.setPointerCapture(e.pointerId); } catch (er) { } leva.classList.add("on"); muoviS(e); }
    function muoviS(e) {
      var d = dito.s; if (!d || d.id !== e.pointerId) return; e.preventDefault();
      var dx = e.clientX - d.x, dy = e.clientY - d.y, m = Math.hypot(dx, dy);
      if (m > CORSA * 1.5) { d.x += dx * (1 - CORSA * 1.5 / m); d.y += dy * (1 - CORSA * 1.5 / m); dx = e.clientX - d.x; dy = e.clientY - d.y; m = CORSA * 1.5; }
      cammina(dx, dy); var k = m > CORSA ? CORSA / m : 1; posaLeva(d.x, d.y, dx * k, dy * k);
    }
    function suS(e) { if (!dito.s || (e && dito.s.id !== e.pointerId)) return; if (e && e.type === "pointerup") tocco(e); dito.s = null; SP.leva = null; leva.classList.remove("on"); posaLeva(CL.x, CL.y, 0, 0); }

    /* ---- un tocco breve sulla spiaggia: la cosa toccata funziona, la sabbia è una strada ---- */
    var T0 = {};
    function segna(e) { T0[e.pointerId] = { x: e.clientX, y: e.clientY, t: performance.now() }; }
    function tocco(e) { var a = T0[e.pointerId]; delete T0[e.pointerId]; if (a && !inPartita() && performance.now() - a.t < 350 && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 12) SP.tocca(e.clientX, e.clientY); }
    zs.addEventListener("pointerdown", segna, true); zd.addEventListener("pointerdown", segna, true); zd.addEventListener("pointerup", tocco);

    /* ---- la spada: tenuta premuta mena, trascinata mira ---- */
    function giuD(e) { if (dito.d || !inPartita()) return; e.preventDefault(); dito.d = { id: e.pointerId, x: e.clientX, y: e.clientY, z: e.currentTarget }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) { } bSpada.classList.add("giu"); SP.punta = null; SP.mena(true); }
    function muoviD(e) { var d = dito.d; if (!d || d.id !== e.pointerId) return; e.preventDefault(); var dx = e.clientX - d.x, dy = e.clientY - d.y, m = Math.hypot(dx, dy); if (m > 22) { SP.punta = { x: dx / m, y: dy / m }; mira.style.transform = "rotate(" + Math.atan2(dy, dx) + "rad)"; mira.classList.add("on"); } else { SP.punta = null; mira.classList.remove("on"); } }
    function suD(e) { if (!dito.d || (e && dito.d.id !== e.pointerId)) return; dito.d = null; SP.punta = null; SP.mena(false); bSpada.classList.remove("giu"); mira.classList.remove("on"); }
    [[zs, giuS, muoviS, suS], [zd, giuD, muoviD, suD], [bSpada, giuD, muoviD, suD]].forEach(function (q) { q[0].addEventListener("pointerdown", q[1]); q[0].addEventListener("pointermove", q[2]); q[0].addEventListener("pointerup", q[3]); q[0].addEventListener("pointercancel", q[3]); });

    function tasto(b, fn) {
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); b.classList.add("giu"); fn(); });
      ["pointerup", "pointercancel", "pointerleave", "lostpointercapture"].forEach(function (t) { b.addEventListener(t, function () { b.classList.remove("giu"); }); });
    }
    tasto(bScatto, function () { SP.fai("scatto"); });
    /* sedersi e alzarsi: al rilascio, così il dito non preme anche quello che compare dopo */
    [[bUsa, "usa"], [bAlzati, "alzati"]].forEach(function (q) { tasto(q[0], function () { }); q[0].addEventListener("click", function () { SP.fai(q[1]); }); });
    Object.keys(POT).forEach(function (id) { tasto(POT[id], function () { SP.fai(id); }); });
    R.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    /* ---- cosa si vede adesso ---- */
    function inPartita() { return SP.modo() === "arena"; }
    var vivo = null, prima = "";
    function guarda() {
      var att = !!opz.attivo(), S = SP.stato(), gioco = inPartita(), vicino = gioco ? "" : SP.vicino();
      if (att !== vivo) { vivo = att; R.classList.toggle("vivo", att); if (!att) { suS(); suD(); } else disponi(); }
      if (att) {
        var f = gioco + vicino;
        if (f !== prima) {
          prima = f; doc.body.classList.toggle("al-tavolo", gioco);
          bSpada.hidden = bScatto.hidden = bAlzati.hidden = !gioco; bUsa.hidden = gioco || !vicino; if (!gioco) suD();
          if (vicino) { bUsa.innerHTML = (ICO[vicino] || (vicino === "riposa" ? ICO.siediti : ICO.tocca)) + "<span></span>"; bUsa.lastChild.textContent = vicino; }
        }
        S.powers.slots.forEach(function (s) {
          var b = POT[s.id]; b.hidden = !gioco || !s.unlocked; if (b.hidden) return;
          var acceso = s.active > 0, attesa = !acceso && s.cd > 0; b.classList.toggle("acceso", acceso); b.classList.toggle("attesa", attesa); b.classList.toggle("conta", acceso || attesa);
          b.style.setProperty("--m", attesa ? (s.cd / SP.Powers.COOLDOWN).toFixed(3) : 0); var n = acceso ? Math.ceil(s.active) : attesa ? Math.ceil(s.cd) : ""; if (b.lastChild.textContent !== String(n)) b.lastChild.textContent = n;
        });
        if (gioco && S.arena) { var q = S.arena.player.scCd / 0.8; bScatto.classList.toggle("attesa", q > 0.02); bScatto.style.setProperty("--m", Math.max(0, q).toFixed(3)); }
      }
      root.requestAnimationFrame(guarda);
    }
    root.addEventListener("resize", disponi); root.addEventListener("orientationchange", function () { root.setTimeout(disponi, 250); });
    root.addEventListener("blur", function () { suS(); suD(); });
    bUsa.hidden = bSpada.hidden = bScatto.hidden = bAlzati.hidden = true; disponi(); guarda();
    return R;
  };
})(window);
