/* ============================================================
   MUSEO — il questionario.
   Solo tre impostazioni essenziali: Nome, Lingua e Colore.
   Il nome viene salvato e il sito e i personaggi ti chiameranno così.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {});
  var Q = {};

  var veil, body, answers = {}, step = 0, done = false;
  var onChange = null, onDone = null, esc = null;

  function txt(o, key) { return M.lang ? M.lang.x(o, key) : ""; }

  function steps() {
    return (M.DATA && M.DATA.questions) ? M.DATA.questions.slice() : [];
  }

  Q.init = function () {
    veil = document.getElementById("quiz");
    body = document.getElementById("quizBody");
    esc = M.PANEL ? M.PANEL.esc : function (s) { return String(s == null ? "" : s); };
    if (veil) {
      veil.addEventListener("click", function (e) {
        if (e.target === veil) Q.close();
      });
    }
  };

  Q.isOpen = function () { return veil && veil.classList.contains("on"); };

  Q.open = function (opts) {
    opts = opts || {};
    answers = {};
    var src = opts.answers || {};
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) answers[k] = src[k];
    if (M.DATA && M.DATA.look && M.DATA.look.name) {
      answers.name = M.DATA.look.name;
    }
    onChange = opts.onChange || null;
    onDone = opts.onDone || null;
    step = 0;
    done = false;
    if (veil) veil.classList.add("on");
    Q.render();
  };

  Q.close = function () {
    if (veil) veil.classList.remove("on");
  };

  Q.render = function () {
    var list = steps(), lang = M.lang;

    if (done || step >= list.length) {
      Q.finish();
      return;
    }

    var q = list[step];
    var h = [];
    var fixed = list.length;
    var shown = step + 1;

    h.push('<div class="q-top"><span class="q-num">' +
      esc(lang.t("quiz.counter", { n: shown, t: fixed })) + "</span>");
    h.push('<button type="button" class="q-x" data-close aria-label="' + esc(lang.t("panel.close") || "chiudi") + '">✕</button></div>');

    h.push('<h2 class="q-text">' + esc(txt(q.q, "q." + q.id)) + "</h2>");
    if (q.hint) h.push('<p class="q-hint">' + esc(txt(q.hint, "h." + q.id)) + "</p>");

    if (q.k === "firma") {
      var curName = answers.name || (M.DATA && M.DATA.look && M.DATA.look.name) || "";
      h.push('<div class="q-firma">');
      h.push('<label class="q-field"><span>' + esc(lang.t("quiz.name") || "nome") + "</span>" +
        '<input type="text" id="qName" maxlength="28" placeholder="' + esc(lang.t("quiz.name.ph") || "come ti chiami") +
        '" value="' + esc(curName) + '" autocomplete="name"></label>');
      h.push("</div>");
      h.push('<div class="q-nav"><button type="button" class="q-btn go" data-firma>' +
        esc(lang.t("quiz.next") || "avanti") + "</button></div>");
    } else {
      h.push('<div class="q-opts' + (lang.silent() ? " mute" : "") + '">');
      for (var i = 0; i < (q.o || []).length; i++) {
        var o = q.o[i];
        var curVal = answers[q.id] || (M.DATA && M.DATA.look && M.DATA.look[q.id]);
        var on = curVal === o.v;
        h.push('<button type="button" class="q-opt' + (on ? " on" : "") + '" data-v="' + esc(o.v) + '">');
        if (o.sw) h.push('<span class="q-sw" style="background:' + esc(o.sw) + '"></span>');
        else if (o.gl) h.push('<span class="q-gl">' + esc(o.gl) + "</span>");
        var label = txt(o.label, "o." + q.id + "." + i);
        if (label) h.push('<span class="q-lb">' + esc(label) + "</span>");
        h.push("</button>");
      }
      h.push("</div>");
      h.push('<div class="q-nav"><button type="button" class="q-btn skip" data-skip>' +
        esc(lang.t("quiz.skip") || "salta") + "</button></div>");
    }

    body.innerHTML = h.join("");
    var x = body.querySelector("[data-close]");
    if (x) x.addEventListener("click", function () { Q.close(); });

    var opts = body.querySelectorAll(".q-opt");
    Array.prototype.forEach.call(opts, function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-v");
        answers[q.id] = v;
        if (q.id === "lang") {
          if (M.lang && M.lang.set) M.lang.set(v);
          try { root.localStorage.setItem("cosmo_lang", v); } catch (e) { }
        }
        if (onChange) onChange(q.id, v);
        step += 1;
        Q.render();
      });
    });

    var skip = body.querySelector("[data-skip]");
    if (skip) skip.addEventListener("click", function () { step += 1; Q.render(); });

    var fm = body.querySelector("[data-firma]");
    function submitName() {
      var n = document.getElementById("qName");
      var val = n ? n.value.trim() : "";
      answers.name = val;
      if (M.DATA && M.DATA.look) M.DATA.look.name = val;
      if (onChange) onChange("name", val);
      step += 1;
      Q.render();
    }
    if (fm) fm.addEventListener("click", submitName);

    var nameInput = document.getElementById("qName");
    if (nameInput) {
      nameInput.focus();
      nameInput.addEventListener("keydown", function (e) {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          submitName();
        }
      });
      nameInput.addEventListener("keyup", function (e) {
        e.stopPropagation();
      });
    }
  };

  Q.finish = function () {
    done = true;
    var lang = M.lang, h = [];
    var curName = answers.name || (M.DATA && M.DATA.look && M.DATA.look.name) || "";
    var isEn = (lang && lang.l === "en");
    h.push('<div class="q-done">');
    h.push('<p class="q-kick">' + esc(lang.t("boot.sub") || "il museo") + "</p>");
    h.push('<h2 class="q-big">' + (curName ? ((isEn ? "WELCOME, " : "BENVENUTO, ") + esc(curName.toUpperCase())) : esc(lang.t("quiz.done.title") || "il museo è tuo")) + "</h2>");
    h.push('<div class="q-nav"><button type="button" class="q-btn go" data-end>' +
      esc(lang.t("quiz.enter") || "entra") + "</button></div>");
    h.push("</div>");
    body.innerHTML = h.join("");
    var b = body.querySelector("[data-end]");
    if (b) b.addEventListener("click", function () {
      Q.close();
      if (onDone) onDone(answers);
    });
  };

  M.QUIZ = Q;
})(typeof window !== "undefined" ? window : globalThis);
