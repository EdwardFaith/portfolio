// ============================================================
// nave.js — la nave della Edward Industries, fra un contratto e
// l'altro. Il computer di bordo: CONTRATTI, ARMERIA, CODEC.
// Qui stanno anche gli schermi "da manifesto": il titolo, il
// contratto prima di partire, il debriefing, il cambio di
// fronte e il finale. Il disegno (canvas) e il DOM (terminale)
// vivono insieme: il canvas fa il fondale, il DOM i bottoni.
// ============================================================

(function (GK) {
  'use strict';

  var U = GK.util, ST = GK.storia, L = GK.loadout, TAU = U.TAU;
  var ROMANI = ['', 'I', 'II', 'III', 'IV', 'V'];
  var api = null, audio = null;
  var tab = 'contratti', sub = 'armi';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function cr(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function sfx(n, v) { if (audio) audio.play(n, { vol: v == null ? 0.7 : v }); }

  function init(a, x) { audio = a; api = x; }

  // =========================================================== terminale
  function apri(t) {
    if (t) tab = t;
    $('scr-nave').classList.add('on');
    rendi();
  }
  function rendi() {
    var c = api.camp();
    var f = ST.fronteAttuale(c.fatti);
    var F = ST.FRONTI[f];
    $('nv-fronte').innerHTML = 'FRONTE ' + ROMANI[f] + ' · <b style="color:' + F.col + '">' + F.nome + '</b>';
    document.querySelectorAll('#scr-nave .nv-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    var box = $('nv-corpo');
    if (tab === 'contratti') box.innerHTML = htmlContratti(c);
    else if (tab === 'armeria') box.innerHTML = htmlArmeria(c);
    else if (tab === 'codec') box.innerHTML = htmlCodec(c);
    else box.innerHTML = htmlSistema();
  }

  function stato(id, c) {
    if (c.fatti[id]) return 'fatto';
    if (!ST.aperto(id, c.fatti)) return 'chiuso';
    return 'nuovo';
  }

  function htmlContratti(c) {
    var f = ST.fronteAttuale(c.fatti), out = '';
    // il lavoro a giornata: sempre disponibile, sempre diverso, paga poco
    var KI = GK.impiego.attuale(c);
    out += '<div class="nv-gruppo"><div class="nv-gt" style="--c:#9affc8">CONTRATTO D\'IMPIEGO <i>lavoro a giornata · ogni volta un posto nuovo' + (c.impieghi ? ' · fatti ' + c.impieghi : '') + '</i></div>' +
      '<button class="nv-k nuovo opz" data-act="impiego">' +
      '<span class="k-t">◇ ' + esc(KI.titolo) + '</span>' +
      '<span class="k-tipo">' + KI.tipo + '</span>' +
      '<span class="k-paga">' + cr(KI.paga) + ' CR</span>' +
      '<span class="k-s">CASUALE</span></button>' +
      '<button class="nv-k nuovo opz" data-act="impiego-altro"><span class="k-t">↻ CHIEDINE UN ALTRO</span><span class="k-tipo"></span><span class="k-paga"></span><span class="k-s">CAMBIA</span></button>' +
      '</div>';
    for (var n = f; n >= 1; n--) {
      var F = ST.FRONTI[n];
      out += '<div class="nv-gruppo"><div class="nv-gt" style="--c:' + F.col + '">' + ROMANI[n] + ' · ' + F.nome + ' <i>' + F.sotto + '</i></div>';
      ST.ORDINE.forEach(function (id) {
        var K = ST.CONTRATTI[id];
        if (K.fronte !== n) return;
        var s = stato(id, c);
        var voto = c.fatti[id] ? '<em class="voto v' + c.fatti[id].voto + '">' + c.fatti[id].voto + '</em>' : '';
        out += '<button class="nv-k ' + s + (K.opz ? ' opz' : '') + '" data-act="contratto" data-id="' + id + '"' + (s === 'chiuso' ? ' disabled' : '') + '>' +
          '<span class="k-t">' + (K.opz ? '◇ ' : '◆ ') + K.titolo + '</span>' +
          '<span class="k-tipo">' + K.tipo + '</span>' +
          '<span class="k-paga">' + (K.paga ? cr(K.paga) + ' CR' : '—') + '</span>' +
          '<span class="k-s">' + (s === 'fatto' ? voto + 'CHIUSO' : s === 'nuovo' ? (K.opz ? 'EXTRA' : 'NUOVO') : 'BLOCCATO') + '</span></button>';
      });
      out += '</div>';
    }
    return out;
  }

  // ------------------------------------------------------------ armeria
  function htmlArmeria(c) {
    var out = '<div class="nv-sub">';
    [['armi', 'ARMI'], ['tute', 'TUTE'], ['poteri', 'POTERI'], ['scorte', 'SCORTE']].forEach(function (s) {
      out += '<button class="nv-st' + (sub === s[0] ? ' on' : '') + '" data-act="sub" data-id="' + s[0] + '">' + s[1] + '</button>';
    });
    out += '</div><div class="nv-lista">';
    if (sub === 'armi') {
      L.WEAPON_SHOP.forEach(function (it) {
        var sp = GK.weapons.wspec(it.id), mia = !!c.armi[it.id], su = c.arma === it.id;
        var info = (sp.kind === 'gun' ? 'fuoco · ' + sp.ammoMax + ' colpi' : 'mischia') + ' · danno ' + sp.dmg;
        out += voce(sp.name, info, mia ? (su ? 'IN MANO' : 'PRENDI') : cr(it.price) + ' CR', su ? 'su' : mia ? 'mia' : (c.crediti >= it.price ? 'compra' : 'cara'), 'arma', it.id);
      });
    } else if (sub === 'tute') {
      L.SUIT_ORDER.forEach(function (id) {
        var s = L.SUITS[id], mia = !!c.tute[id], su = c.tuta === id;
        out += voce(s.name, s.desc + ' · vita ' + s.hp + (s.armor ? ' · piastre ' + s.armor : ''), mia ? (su ? 'INDOSSATA' : 'INDOSSA') : cr(s.price) + ' CR', su ? 'su' : mia ? 'mia' : (c.crediti >= s.price ? 'compra' : 'cara'), 'tuta', id, s.trim);
      });
    } else if (sub === 'poteri') {
      L.PERK_ORDER.forEach(function (id) {
        var d = L.PERKS[id], lv = c.perks[id] || 0;
        var tacche = '<span class="tacche">' + d.prezzi.map(function (q, k) { return '<i class="' + (k < lv ? 'on' : '') + '"></i>'; }).join('') + '</span>';
        var testo, cls;
        if (!lv) { testo = 'DA SBLOCCARE'; cls = 'cara'; }
        else if (lv >= d.maxLevel) { testo = 'AL MASSIMO'; cls = 'su'; }
        else { var p = d.prezzi[lv]; testo = 'LIV ' + (lv + 1) + ' · ' + cr(p) + ' CR'; cls = c.crediti >= p ? 'compra' : 'cara'; }
        out += voce(d.icon + ' ' + d.name + ' [' + d.key + ']', (lv ? d.desc : 'si sblocca con un contratto') + ' ' + tacche, testo, cls, 'potere', id);
      });
    } else {
      L.SCORTE_ORDER.forEach(function (id) {
        var d = L.SCORTE[id], lv = c.scorte[id] || 0;
        var tacche = '<span class="tacche">' + d.prezzi.map(function (q, k) { return '<i class="' + (k < lv ? 'on' : '') + '"></i>'; }).join('') + '</span>';
        var testo, cls;
        if (lv >= d.max) { testo = 'AL MASSIMO'; cls = 'su'; }
        else { var pz = d.prezzi[lv]; testo = cr(pz) + ' CR'; cls = c.crediti >= pz ? 'compra' : 'cara'; }
        out += voce(d.name, d.desc + ' ' + tacche, testo, cls, 'scorta', id);
      });
    }
    return out + '</div>';
  }
  function voce(nome, info, bott, cls, act, id, col) {
    return '<div class="nv-v ' + cls + '">' +
      (col ? '<i class="sw" style="background:' + col + '"></i>' : '') +
      '<div class="v-n"><b>' + esc(nome) + '</b><small>' + info + '</small></div>' +
      '<button class="btn small" data-act="' + act + '" data-id="' + id + '"' + (cls === 'cara' || cls === 'su' ? ' disabled' : '') + '>' + bott + '</button></div>';
  }

  function compra(act, id) {
    var c = api.camp(), ok = false, msg = '';
    if (act === 'arma') {
      var it = L.WEAPON_SHOP.filter(function (q) { return q.id === id; })[0];
      if (c.armi[id]) { c.arma = id; ok = true; msg = 'IN MANO: ' + GK.weapons.wspec(id).name; }
      else if (c.crediti >= it.price) { c.crediti -= it.price; c.armi[id] = true; c.arma = id; ok = true; msg = 'COMPRATA'; }
    } else if (act === 'tuta') {
      var s = L.SUITS[id];
      if (c.tute[id]) { c.tuta = id; ok = true; msg = 'INDOSSATA'; }
      else if (c.crediti >= s.price) { c.crediti -= s.price; c.tute[id] = true; c.tuta = id; ok = true; msg = 'COMPRATA'; }
    } else if (act === 'potere') {
      var d = L.PERKS[id], lv = c.perks[id] || 0;
      if (lv >= 1 && lv < d.maxLevel && c.crediti >= d.prezzi[lv]) { c.crediti -= d.prezzi[lv]; c.perks[id] = lv + 1; ok = true; msg = d.name + ' · LIVELLO ' + (lv + 1); }
    } else if (act === 'scorta') {
      var q = L.SCORTE[id], l2 = c.scorte[id] || 0;
      if (l2 < q.max && c.crediti >= q.prezzi[l2]) { c.crediti -= q.prezzi[l2]; c.scorte[id] = l2 + 1; ok = true; msg = q.name + ' +1'; }
    }
    if (ok) { sfx(msg === 'COMPRATA' || act === 'potere' || act === 'scorta' ? 'credit' : 'ui', 0.9); api.salva(); avviso(msg); }
    else sfx('deny', 0.6);
    rendi();
  }
  function avviso(t) {
    var a = $('nv-avviso');
    a.textContent = t; a.classList.remove('on'); void a.offsetWidth; a.classList.add('on');
  }

  // ------------------------------------------------------------ codec
  function htmlCodec(c) {
    var out = '<div class="nv-lista">';
    c.contatti.forEach(function (id) {
      var C = ST.CONTATTI[id];
      if (!C || id === 'nove') return;
      out += '<button class="nv-k nuovo" data-act="chiama" data-id="' + id + '"><span class="k-t">' + C.nome + '</span><span class="k-tipo">' + C.freq + '</span><span class="k-paga"></span><span class="k-s">CHIAMA</span></button>';
    });
    out += '<button class="nv-k nuovo" data-act="rivedi"><span class="k-t">ULTIMA TRASMISSIONE</span><span class="k-tipo">memoria</span><span class="k-paga"></span><span class="k-s">RIASCOLTA</span></button>';
    return out + '</div>';
  }
  function htmlSistema() {
    return '<div class="nv-lista">' +
      '<button class="nv-k nuovo" data-act="comandi"><span class="k-t">COMANDI</span><span class="k-tipo"></span><span class="k-paga"></span><span class="k-s">APRI</span></button>' +
      '<div class="opzioni sx"><label><input type="checkbox" data-opt="musica"' + (api.opts().musica !== false ? ' checked' : '') + '> musica</label>' +
      '<label><input type="checkbox" data-opt="effetti"' + (api.opts().effetti !== false ? ' checked' : '') + '> effetti</label>' +
      '<label><input type="checkbox" data-opt="sangue"' + (api.opts().sangue !== false ? ' checked' : '') + '> sangue</label></div>' +
      '<button class="nv-k nuovo" data-act="titolo"><span class="k-t">TORNA AL TITOLO</span><span class="k-tipo">salvato</span><span class="k-paga"></span><span class="k-s">ESCI</span></button>' +
      (api.dentro() ? '<button class="nv-k nuovo danger" data-act="esci"><span class="k-t">ESCI DAL CABINATO</span><span class="k-tipo"></span><span class="k-paga"></span><span class="k-s">ESCI</span></button>' : '') +
      '</div>';
  }

  // il click su un bottone del terminale: torna true se l'ha gestito
  function click(act, id) {
    if (act === 'tab') { tab = id; sfx('ui', 0.6); rendi(); return true; }
    if (act === 'sub') { sub = id; sfx('ui', 0.6); rendi(); return true; }
    if (act === 'arma' || act === 'tuta' || act === 'potere' || act === 'scorta') { compra(act, id); return true; }
    if (act === 'contratto') { poster(id); return true; }
    if (act === 'impiego') { GK.impiego.attuale(api.camp()); poster('imp'); return true; }
    if (act === 'impiego-altro') { GK.impiego.altro(api.camp()); api.salva(); sfx('ui', 0.7); rendi(); return true; }
    if (act === 'chiama') { api.chiama(id); return true; }
    if (act === 'rivedi') { api.rivedi(); return true; }
    return false;
  }

  // ========================================================= il manifesto
  var posterT = null;
  function poster(id) {
    var K = ST.CONTRATTI[id], F = ST.FRONTI[K.fronte];
    var c = api.camp();
    $('scr-nave').classList.remove('on');
    var el = $('scr-contratto');
    el.style.setProperty('--c', F.col);
    $('ko-fronte').textContent = 'FRONTE ' + ROMANI[K.fronte] + ' · ' + F.nome;
    $('ko-tipo').textContent = K.tipo + (K.impiego ? " · D'IMPIEGO" : K.opz ? ' · EXTRA' : '');
    $('ko-titolo').textContent = K.titolo;
    $('ko-bersaglio').textContent = K.bersaglio;
    $('ko-paga').innerHTML = K.paga ? cr(K.paga) + ' <small>CR</small>' : '<small>NESSUNA PAGA</small>';
    var pw = K.potere && !(c.perks[K.potere] > 0) ? L.PERKS[K.potere] : null;
    $('ko-potere').innerHTML = pw ? '<i>' + pw.icon + '</i> sblocca ' + pw.name : '';
    $('ko-potere').style.display = pw ? '' : 'none';
    $('ko-voto').innerHTML = c.fatti[id] ? 'già chiuso · voto <b>' + c.fatti[id].voto + '</b>' : '';
    var br = $('ko-brief');
    br.innerHTML = '';
    el.setAttribute('data-id', id);
    el.classList.add('on');
    mappina($('ko-mappa'), id);
    // le righe del briefing si scrivono da sole, una per volta
    clearInterval(posterT);
    var i = 0, ch = 0;
    var righe = K.brief;
    posterT = setInterval(function () {
      if (!el.classList.contains('on') || i >= righe.length) { clearInterval(posterT); return; }
      var ps = br.querySelectorAll('p');
      var p = ps[i] || br.appendChild(document.createElement('p'));
      ch += 2;
      p.textContent = righe[i].slice(0, ch);
      if (ch % 6 === 0) sfx('blip', 0.35);
      if (ch >= righe[i].length + 10) { i++; ch = 0; }
    }, 22);
    sfx('stamp', 0.8);
  }
  function chiudiPoster() { clearInterval(posterT); $('scr-contratto').classList.remove('on'); }

  // la mappa del contratto, vista dal satellite
  function mappina(cv, id) {
    var m = GK.mappe.MAPPE[id]();
    var g = cv.getContext('2d'), s = 4;
    cv.width = m.W * s; cv.height = m.H * s;
    g.fillStyle = '#04070a'; g.fillRect(0, 0, cv.width, cv.height);
    var F = ST.FRONTI[ST.CONTRATTI[id].fronte];
    for (var y = 0; y < m.H; y++) for (var x = 0; x < m.W; x++) {
      var ch = m.g[y][x];
      if (ch === 'X') continue;
      g.fillStyle = ch === '#' ? 'rgba(200,220,210,.45)' : ch === 'D' ? '#9affc8' : ch === 'g' ? '#38e8ff' : (ch >= '1' && ch <= '9') ? '#ffd23a' : 'rgba(154,255,200,.14)';
      g.fillRect(x * s, y * s, s, s);
    }
    (m.vuoti || []).forEach(function (r) { g.fillStyle = '#000'; g.fillRect(r[0] * s, r[1] * s, r[2] * s, r[3] * s); });
    // i bordi delle stanze
    g.fillStyle = 'rgba(154,255,200,.5)';
    for (var yy = 1; yy < m.H - 1; yy++) for (var xx = 1; xx < m.W - 1; xx++) {
      if (m.g[yy][xx] !== 'X') continue;
      if (m.g[yy][xx + 1] === '.' || m.g[yy][xx - 1] === '.' || m.g[yy + 1][xx] === '.' || m.g[yy - 1][xx] === '.') g.fillRect(xx * s + 1, yy * s + 1, s - 2, s - 2);
    }
    // tu, il bersaglio, la navetta
    g.fillStyle = '#9aff5a'; g.beginPath(); g.arc(m.spawn.x * s + s / 2, m.spawn.y * s + s / 2, 4, 0, TAU); g.fill();
    m.nemici.forEach(function (n) {
      if (n.tag === 'boss' || n.tag === 'bersaglio' || n.tag === 'inquisitore') {
        g.strokeStyle = F.col; g.lineWidth = 2;
        g.beginPath(); g.arc(n.x * s + s / 2, n.y * s + s / 2, 7, 0, TAU); g.stroke();
        g.beginPath(); g.moveTo(n.x * s - 6, n.y * s + s / 2); g.lineTo(n.x * s + s + 6, n.y * s + s / 2); g.moveTo(n.x * s + s / 2, n.y * s - 6); g.lineTo(n.x * s + s / 2, n.y * s + s + 6); g.stroke();
      }
    });
    if (m.estrazione) { g.strokeStyle = '#9aff5a'; g.lineWidth = 1.5; g.strokeRect(m.estrazione.x * s - 4, m.estrazione.y * s - 4, s + 8, s + 8); }
  }

  // ========================================================= debriefing
  var debT = null;
  function debrief(r, fatto) {
    var el = $('scr-debrief');
    var K = ST.CONTRATTI[r.id];
    $('db-titolo').textContent = K.titolo;
    $('db-timbro').textContent = r.timbro || 'ELIMINATO';
    var righe = [
      ['PAGA', r.base, 0],
      ['FURTIVITÀ', r.furtivo, r.allarmi ? 'allarme suonato' : 'nessun allarme · +25%'],
      ['ESECUZIONI', r.esec, r.nEsec + ' × ' + (r.nEsec ? Math.round(r.esec / r.nEsec) : 150)],
    ];
    var box = $('db-righe');
    box.innerHTML = righe.map(function (q) {
      return '<div class="db-r"><span>' + q[0] + (q[2] ? '<small>' + q[2] + '</small>' : '') + '</span><b data-v="' + q[1] + '">0</b><i class="bar"><i></i></i></div>';
    }).join('') + '<div class="db-r tot"><span>TOTALE</span><b id="db-tot" data-v="' + r.totale + '">0</b></div>';
    $('db-info').textContent = 'tempo ' + r.tempo + ' · uccisi ' + r.uccisi + ' · cadute ' + r.morti;
    $('db-voto').textContent = r.voto;
    $('db-voto').className = 'db-voto v' + r.voto;
    var pw = r.potere ? L.PERKS[r.potere] : null;
    $('db-potere').innerHTML = pw ? '<i>' + pw.icon + '</i><b>' + pw.name + '</b><small>tasto ' + pw.key + '</small>' : '';
    $('db-potere').classList.toggle('on', !!pw);
    el.classList.remove('fine-on');
    el.classList.add('on');
    // le cifre salgono una riga per volta, poi il totale, poi il timbro
    var bs = box.querySelectorAll('b'), k = 0, t0 = performance.now();
    var max = Math.max.apply(null, righe.map(function (q) { return q[1]; }).concat([1]));
    clearInterval(debT);
    debT = setInterval(function () {
      var dt = (performance.now() - t0) / 1000;
      var b = bs[k];
      if (!b) { clearInterval(debT); el.classList.add('fine-on'); sfx('stamp', 1); if (fatto) fatto(); return; }
      var v = Number(b.getAttribute('data-v')), q = Math.min(1, dt / 0.6);
      b.textContent = cr(v * q);
      var bar = b.parentNode.querySelector('.bar i');
      if (bar) bar.style.width = (v / max * 100 * q) + '%';
      if (Math.random() < 0.5) sfx('credit', 0.25);
      if (q >= 1) { k++; t0 = performance.now(); }
    }, 30);
    sfx('ui', 0.8);
  }
  function saltaDebrief() {
    clearInterval(debT);
    var bs = $('db-righe').querySelectorAll('b');
    for (var i = 0; i < bs.length; i++) { bs[i].textContent = cr(Number(bs[i].getAttribute('data-v'))); var bar = bs[i].parentNode.querySelector('.bar i'); if (bar) bar.style.width = '100%'; }
    $('scr-debrief').classList.add('fine-on');
  }

  // ========================================================= i fondali
  var stelle = null;
  function cielo(g, W, H, t, col) {
    if (!stelle) { stelle = []; for (var i = 0; i < 160; i++) stelle.push([Math.random(), Math.random(), Math.random()]); }
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#020205'); gr.addColorStop(1, col || '#0a0406');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (var k = 0; k < stelle.length; k++) {
      var s = stelle[k];
      var x = (s[0] * W - t * (4 + s[2] * 12)) % W; if (x < 0) x += W;
      g.fillStyle = 'rgba(255,255,255,' + (0.2 + s[2] * 0.6) + ')';
      g.fillRect(x, s[1] * H, s[2] > 0.8 ? 2 : 1, 1);
    }
  }

  // il titolo: il manifesto. L'Occhio enorme, socchiuso, dietro la scritta.
  function disegnaTitolo(g, W, H, t) {
    cielo(g, W, H, t, '#1a0406');
    var ap = 0.16 + 0.05 * Math.sin(t * 0.5);
    if (Math.sin(t * 0.31) > 0.995) ap = 0.02;
    // l'Occhio, grande, a destra: guarda la pagina (il titolo sta a sinistra)
    var ox = W * 0.72, oy = H * 0.42, oR = H * 0.3;
    var ag = g.createRadialGradient(ox, oy, oR * 0.2, ox, oy, oR * 2.2);
    ag.addColorStop(0, 'rgba(196,33,28,' + (0.22 + 0.06 * Math.sin(t * 0.8)) + ')'); ag.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ag; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = 0.85;
    GK.occhio.disegna(g, ox, oy, oR, { apertura: Math.min(1, ap * 2.2 + 0.18), t: t, raggi: 0.8, gx: -0.55 + Math.sin(t * 0.21) * 0.25, gy: 0.15 });
    g.restore();
    // la cenere che cade
    for (var c = 0; c < 40; c++) {
      var cx0 = (c * 97.3 + t * (6 + c % 5)) % W, cy0 = (c * 53.1 + t * (14 + c % 7) * 1.4) % H;
      g.fillStyle = 'rgba(200,180,160,' + (0.12 + (c % 4) * 0.05) + ')'; g.fillRect(cx0, cy0, 1.5, 1.5);
    }
    // la terra della guerra, in basso: fumi e ciminiere
    g.fillStyle = '#050303';
    g.fillRect(0, H * 0.84, W, H * 0.16);
    var cx = [40, 120];   // le ciminiere solo a sinistra: a destra c'e' l'Occhio
    for (var i = 0; i < cx.length; i++) {
      g.fillStyle = '#050303'; g.fillRect(cx[i], H * 0.55 + i * 9, 22, H);
      for (var k = 0; k < 5; k++) {
        var y = H * 0.55 + i * 9 - ((t * 14 + k * 40) % 200);
        g.fillStyle = 'rgba(40,24,24,' + (0.3 * (1 - (H * 0.55 - y) / 220)) + ')';
        g.beginPath(); g.arc(cx[i] + 11 + Math.sin(t + k) * 10, y, 12 + (H * 0.55 - y) * 0.1, 0, TAU); g.fill();
      }
    }
    g.fillStyle = 'rgba(255,90,40,' + (0.22 + 0.08 * Math.sin(t * 2)) + ')';
    g.fillRect(0, H * 0.84, W, 2);
  }

  // la nave: un ponte buio, il finestrone, l'Occhio che cresce col fronte
  // le navi di Dio: cattedrali con i motori
  function cattedrale(g, x, y, s, col, t) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col;
    g.beginPath(); g.moveTo(-34, 5); g.lineTo(-30, -4); g.lineTo(-22, -5); g.lineTo(-19, -20); g.lineTo(-16, -5); g.lineTo(-6, -6); g.lineTo(-2, -34); g.lineTo(2, -6); g.lineTo(10, -6); g.lineTo(13, -18); g.lineTo(16, -5); g.lineTo(30, -3); g.lineTo(44, 1); g.lineTo(30, 6); g.lineTo(4, 9); g.lineTo(-26, 9); g.closePath(); g.fill();
    g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(-2, -34); g.lineTo(-2, -41); g.moveTo(-4.5, -38.5); g.lineTo(0.5, -38.5); g.stroke();
    g.fillStyle = 'rgba(255,206,110,.9)'; for (var i = 0; i < 9; i++) if (Math.sin(i * 7.3 + t * 0.6 + x) > -0.5) g.fillRect(-24 + i * 6, i % 2 ? 0 : 3, 1.6, 2.4);
    var f = 0.7 + 0.3 * Math.sin(t * 17 + x), gg = g.createRadialGradient(-35, 3, 0, -35, 3, 13); gg.addColorStop(0, 'rgba(255,190,110,' + 0.9 * f + ')'); gg.addColorStop(1, 'rgba(255,110,40,0)'); g.fillStyle = gg; g.beginPath(); g.arc(-35, 3, 13, 0, TAU); g.fill();
    g.restore();
  }
  // una forma controluce: prima l'orlo acceso, poi il nero spostato di un pelo
  function controluce(g, orlo, ink, dx, dy, fn) { g.fillStyle = orlo; g.beginPath(); fn(); g.fill(); g.save(); g.translate(dx, dy); g.fillStyle = ink; g.beginPath(); fn(); g.fill(); g.restore(); }
  // Nove, di spalle, col fucile a tracolla
  function nove(g, x, y, s, t, orlo) {
    var r = Math.sin(t * 1.1) * 0.7, ink = '#090b10'; g.save(); g.translate(x, y); g.scale(s, s);
    var om = g.createRadialGradient(0, 0, 2, 0, 0, 40); om.addColorStop(0, 'rgba(0,0,0,.8)'); om.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = om; g.save(); g.scale(1, 0.22); g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.restore();
    [-1, 1].forEach(function (k) { controluce(g, orlo, ink, -k * 0.8, 1, function () { g.moveTo(k * 2, -62); g.lineTo(k * 15, -60); g.lineTo(k * 14, -34); g.lineTo(k * 15.5, -8); g.lineTo(k * 18, 0); g.lineTo(k * 6, 0); g.lineTo(k * 5, -30); }); });
    [-1, 1].forEach(function (k) { controluce(g, orlo, ink, -k * 0.9, 1.1, function () { g.moveTo(k * 17, -112 + r); g.quadraticCurveTo(k * 29, -108 + r, k * 27, -84); g.lineTo(k * 26, -60); g.quadraticCurveTo(k * 24, -50, k * 19, -54); g.lineTo(k * 18, -80); }); });
    controluce(g, orlo, ink, 0, 1.5, function () { g.moveTo(-19, -114 + r); g.quadraticCurveTo(0, -121 + r, 19, -114 + r); g.quadraticCurveTo(20, -88, 15, -58); g.lineTo(-15, -58); g.quadraticCurveTo(-20, -88, -19, -114 + r); });
    /* lo zaino, le cinghie, il numero */
    controluce(g, '#2c3646', '#12161e', 0, 1.2, function () { g.rect(-11, -108 + r, 22, 32); }); g.fillStyle = '#1c2430'; g.fillRect(-8, -80 + r, 16, 3); g.fillStyle = 'rgba(120,190,240,.85)'; g.font = 'bold 15px Consolas, monospace'; g.textAlign = 'center'; g.fillText('9', 0, -88 + r); g.fillStyle = Math.sin(t * 3) > 0 ? '#ff3a28' : '#3a0c08'; g.fillRect(6.5, -105 + r, 2.4, 2.4);
    [-1, 1].forEach(function (k) { controluce(g, orlo, '#10141b', -k * 0.8, 1.2, function () { g.ellipse(k * 21, -109 + r, 9, 7, k * 0.35, 0, TAU); }); });
    /* il fucile, di traverso */
    g.save(); g.translate(-1, -70 + r); g.rotate(-0.62); g.fillStyle = '#2f3846'; g.fillRect(-34, -2.6, 72, 1); g.fillStyle = '#0b0d12'; g.fillRect(-34, -2, 72, 4); g.fillRect(-34, -3, 16, 8); g.fillRect(4, 1, 5, 11); g.fillRect(-4, -6, 14, 3); g.restore();
    /* il casco */
    controluce(g, orlo, ink, 0, 1, function () { g.rect(-5, -123 + r, 10, 10); }); controluce(g, orlo, ink, 0, 1.4, function () { g.moveTo(-11, -120 + r); g.bezierCurveTo(-14, -146 + r, 14, -146 + r, 11, -120 + r); g.quadraticCurveTo(0, -115 + r, -11, -120 + r); }); g.strokeStyle = 'rgba(120,150,190,.25)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -139 + r); g.lineTo(0, -120 + r); g.moveTo(-10, -126 + r); g.quadraticCurveTo(0, -122 + r, 10, -126 + r); g.stroke();
    g.restore();
  }
  function disegnaNave(g, W, H, t, fronte) {
    var F = ST.FRONTI[fronte] || ST.FRONTI[1], i, k, fx = 20, fy = 40, fw = 338, fh = 262, by = fy + fh, or = U.rgba(F.col, 0.75);
    g.fillStyle = '#050608'; g.fillRect(0, 0, W, H);
    function vetro() { g.beginPath(); g.moveTo(fx + 34, fy); g.lineTo(fx + fw - 34, fy); g.lineTo(fx + fw, fy + fh * 0.55); g.lineTo(fx + fw - 10, by); g.lineTo(fx + 10, by); g.lineTo(fx, fy + fh * 0.55); g.closePath(); }
    function fuori() {
      cielo(g, W, H, t, '#080507');
      /* la nebulosa, del colore del fronte */
      for (i = 0; i < 5; i++) { var nx = fx + 40 + i * 74 + Math.sin(t * 0.05 + i) * 8, ny = fy + 50 + (i * 53) % 110, nr = 70 + (i * 37) % 50, ng = g.createRadialGradient(nx, ny, 2, nx, ny, nr); ng.addColorStop(0, U.rgba(i % 2 ? F.col : '#5a2a6a', 0.13)); ng.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = ng; g.fillRect(nx - nr, ny - nr, nr * 2, nr * 2); }
      /* l'Occhio: piu avanti vai, piu e grande e aperto */
      var R = 20 + fronte * 16, ap = 0.15 + fronte * 0.17; if (Math.sin(t * 0.27) > 0.993) ap = 0.03;
      GK.occhio.disegna(g, fx + fw * 0.66, fy + fh * 0.36, R, { apertura: Math.min(1, ap), t: t, raggi: 0.4 + fronte * 0.15, gx: Math.sin(t * 0.3) * 0.5, gy: 0.3 });
      /* il pianeta, in fiamme lungo le coste */
      var px = fx + 96, py = by + 118, pr = 190; g.save(); g.beginPath(); g.arc(px, py, pr, 0, TAU); g.clip(); var pg = g.createRadialGradient(px + 70, py - 150, 10, px, py, pr); pg.addColorStop(0, U.shade(F.col, 0.62)); pg.addColorStop(0.35, U.shade(F.col, 0.26)); pg.addColorStop(1, '#060406'); g.fillStyle = pg; g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      for (i = 0; i < 26; i++) { var a = -2.6 + i * 0.085 + Math.sin(i * 9.1) * 0.05, d = pr * (0.80 + 0.17 * Math.sin(i * 5.7)), q = 0.5 + 0.5 * Math.sin(t * (1 + i % 3) + i * 3), cx = px + Math.cos(a) * d, cy = py + Math.sin(a) * d; g.fillStyle = U.rgba(i % 4 ? '#ffb060' : '#ff5a30', 0.25 + 0.5 * q); g.beginPath(); g.ellipse(cx, cy, 1.4 + (i % 5) * 0.6, 0.8 + (i % 3) * 0.3, a + 1.57, 0, TAU); g.fill(); } g.restore();
      g.strokeStyle = U.rgba(F.col, 0.55); g.lineWidth = 1.6; g.beginPath(); g.arc(px, py, pr, -2.7, -0.4); g.stroke(); g.strokeStyle = U.rgba(F.col, 0.16); g.lineWidth = 7; g.beginPath(); g.arc(px, py, pr + 3, -2.7, -0.4); g.stroke();
      /* la flotta di Dio, e ogni tanto qualcuno che le spara */
      for (i = 0; i < 4; i++) { var sx = ((t * (5 + i * 2.4) + i * 121) % (fw + 160)) + fx - 80, sy = fy + 66 + i * 34 + Math.sin(t * 0.3 + i) * 3; cattedrale(g, sx, sy, 0.44 + i * 0.13, ['#241a22', '#1c141b', '#150f15', '#0d090d'][i], t + i * 9); }
      k = t % 7; if (k < 0.5) { var ly = fy + 90 + (Math.floor(t / 7) * 37) % 70; g.strokeStyle = 'rgba(255,120,90,' + (0.9 - k * 1.8) + ')'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(fx, ly + 60); g.lineTo(fx + fw, ly); g.stroke(); }
    }
    g.save(); vetro(); g.clip(); fuori();
    /* il vetro: due riflessi larghi */
    g.fillStyle = 'rgba(200,220,255,.030)'; g.beginPath(); g.moveTo(fx + 60, fy); g.lineTo(fx + 120, fy); g.lineTo(fx + 40, by); g.lineTo(fx - 20, by); g.closePath(); g.fill(); g.beginPath(); g.moveTo(fx + 140, fy); g.lineTo(fx + 154, fy); g.lineTo(fx + 74, by); g.lineTo(fx + 60, by); g.closePath(); g.fill(); g.restore();
    /* il pavimento: lucido, con dentro la finestra */
    var pv = g.createLinearGradient(0, by, 0, H); pv.addColorStop(0, '#14161c'); pv.addColorStop(1, '#050608'); g.fillStyle = pv; g.fillRect(0, by, W, H - by);
    g.save(); g.beginPath(); g.rect(0, by + 4, 372, H - by); g.clip(); var lu = g.createRadialGradient(fx + fw * 0.5, by - 10, 10, fx + fw * 0.5, by + 10, 250); lu.addColorStop(0, U.rgba(F.col, 0.34)); lu.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lu; g.save(); g.translate(0, by); g.scale(1, 0.62); g.translate(0, -by); g.fillRect(0, by, 380, 300); g.restore();
    g.fillStyle = 'rgba(210,70,50,.20)'; g.beginPath(); g.ellipse(fx + fw * 0.66, by + 58, 20 + fronte * 9, 26 + fronte * 6, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.4; g.beginPath(); for (i = -7; i < 8; i++) { g.moveTo(fx + fw / 2 + i * 32, by); g.lineTo(fx + fw / 2 + i * 82, H); } for (i = 0; i < 7; i++) { k = by + 8 + i * i * 3.6; g.moveTo(0, k); g.lineTo(372, k); } g.stroke(); g.strokeStyle = 'rgba(190,205,235,.05)'; g.lineWidth = 1; g.beginPath(); for (i = 0; i < 7; i++) { k = by + 9.4 + i * i * 3.6; g.moveTo(0, k); g.lineTo(372, k); } g.stroke(); g.restore();
    /* il telaio, coi bulloni */
    g.lineJoin = 'round'; g.strokeStyle = '#0b0d11'; g.lineWidth = 17; vetro(); g.stroke(); g.strokeStyle = '#1c212a'; g.lineWidth = 11; vetro(); g.stroke(); g.strokeStyle = U.rgba(F.col, 0.32); g.lineWidth = 1.3; g.save(); vetro(); g.clip(); g.lineWidth = 13.4; vetro(); g.stroke(); g.strokeStyle = '#141820'; g.lineWidth = 11; vetro(); g.stroke(); g.restore();
    g.fillStyle = '#14181f'; g.fillRect(fx + fw * 0.335 - 4, fy, 8, fh); g.fillStyle = U.rgba(F.col, 0.35); g.fillRect(fx + fw * 0.335 + 3, fy, 1, fh);
    g.fillStyle = '#39424f'; for (i = 0; i < 9; i++) { g.beginPath(); g.arc(fx + 44 + i * 31.2, fy, 1.6, 0, TAU); g.arc(fx + 24 + i * 36, by, 1.6, 0, TAU); g.fill(); }
    /* i cavi e i tubi in alto */
    g.fillStyle = '#0a0c10'; g.fillRect(0, 0, 372, 26); g.strokeStyle = '#171c24'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 12); g.lineTo(372, 12); g.stroke(); g.strokeStyle = '#0f1319'; g.lineWidth = 3; for (i = 0; i < 4; i++) { g.beginPath(); g.moveTo(20 + i * 92, 20); g.bezierCurveTo(44 + i * 92, 44 + 6 * Math.sin(i), 84 + i * 92, 42, 112 + i * 92, 20); g.stroke(); }
    /* la consolle, con le spie */
    g.fillStyle = '#0c0f14'; g.beginPath(); g.moveTo(0, by + 20); g.lineTo(74, by + 26); g.lineTo(92, by + 62); g.lineTo(84, H); g.lineTo(0, H); g.closePath(); g.fill(); g.strokeStyle = '#28313e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, by + 20); g.lineTo(74, by + 26); g.lineTo(92, by + 62); g.stroke();
    for (i = 0; i < 30; i++) { k = Math.sin(t * (0.7 + (i % 5) * 0.5) + i * 4.7) > 0.1; g.fillStyle = k ? ['#9affc8', '#ff5a40', '#ffcf5c', '#7fd4ff'][i % 4] : '#1a2028'; g.fillRect(9 + (i % 6) * 12, by + 36 + Math.floor(i / 6) * 9 + (i % 6) * 1.1, 6, 2.6); }
    g.fillStyle = 'rgba(154,255,200,.10)'; g.fillRect(10, by + 88, 58, 36); g.strokeStyle = 'rgba(154,255,200,.55)'; g.lineWidth = 1; g.strokeRect(10, by + 88, 58, 36); g.beginPath(); for (i = 0; i < 56; i++) { k = by + 106 + Math.sin(i * 0.35 + t * 4) * 7 * Math.sin(i * 0.09 + t) - (i % 19 === 0 ? 8 : 0); g[i ? 'lineTo' : 'moveTo'](11 + i, k); } g.stroke();
    nove(g, fx + fw * 0.53, H - 14, 1.32, t, or);
    /* la luce rossa di servizio che gira */
    var a = Math.max(0, Math.sin(t * 1.3)); g.save(); g.globalCompositeOperation = 'lighter'; var rl = g.createRadialGradient(330, 14, 2, 330, 14, 240); rl.addColorStop(0, 'rgba(255,40,26,' + (0.10 + a * 0.38) + ')'); rl.addColorStop(1, 'rgba(255,30,20,0)'); g.fillStyle = rl; g.fillRect(0, 0, W, H); g.restore(); g.fillStyle = a > 0.3 ? '#ff6a50' : '#5a1610'; g.beginPath(); g.arc(330, 17, 4, 0, TAU); g.fill();
    /* il buio attorno, e la targa sul telaio */
    var vg = g.createRadialGradient(fx + fw * 0.5, H * 0.5, 120, fx + fw * 0.5, H * 0.5, 330); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.62)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(154,255,200,.55)'; g.font = '8.5px Consolas, monospace'; g.textAlign = 'left'; g.fillText('EDWARD INDUSTRIES · NAVE DA CONTRATTO 09', fx + 46, fy + 19);
  }

  // il cambio di fronte: il numero romano enorme, l'Occhio un poco piu aperto
  function disegnaFronte(g, W, H, t, fronte, k) {
    var F = ST.FRONTI[fronte];
    cielo(g, W, H, t, '#050506');
    g.save();
    g.globalAlpha = Math.min(1, k * 2);
    GK.occhio.disegna(g, W / 2, H / 2, 60 + fronte * 30, { apertura: Math.min(1, 0.1 + fronte * 0.18) * Math.min(1, k * 1.5), t: t, raggi: 0.3 + fronte * 0.15, alpha: 0.5 });
    g.restore();
    g.fillStyle = U.rgba(F.col, 0.08); g.fillRect(0, 0, W, H);
  }

  // il finale: una scala di luce, una figura che sale. Ci si ferma sulla soglia.
  function disegnaFinale(g, W, H, t, k) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    var cx = W / 2, top = H * 0.16;
    // la soglia: una porta di luce bianca
    var ap = U.clamp01(k * 1.4);
    var glw = g.createRadialGradient(cx, top + 30, 4, cx, top + 30, 220);
    glw.addColorStop(0, 'rgba(255,255,255,' + (0.7 * ap) + ')'); glw.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glw; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,' + (0.9 * ap) + ')'; g.fillRect(cx - 22, top, 44, 64);
    // i gradini
    for (var i = 0; i < 14; i++) {
      var y = H - 30 - i * ((H - top - 100) / 14), w = 260 - i * 14;
      g.fillStyle = 'rgba(220,220,220,' + (0.05 + i * 0.03) + ')';
      g.fillRect(cx - w / 2, y, w, 3);
    }
    // Edward sale. Si ferma un passo prima.
    var q = U.clamp01((k - 0.1) / 0.75);
    var ey = (H - 40) - q * (H - top - 140);
    g.fillStyle = '#e8e4dc';
    g.beginPath(); g.moveTo(cx - 7, ey); g.lineTo(cx + 7, ey); g.lineTo(cx + 5, ey - 22); g.lineTo(cx - 5, ey - 22); g.fill();
    g.beginPath(); g.arc(cx, ey - 27, 5, 0, TAU); g.fill();
    g.fillStyle = '#c4211c'; g.fillRect(cx - 1, ey - 20, 2, 10);
    // in basso, piccolo, Nove resta giu
    g.fillStyle = '#2b3a4e'; g.beginPath(); g.arc(cx - 120, H - 52, 6, 0, TAU); g.fill(); g.fillRect(cx - 126, H - 46, 12, 18);
  }

  GK.nave = {
    init: init, apri: apri, rendi: rendi, click: click, poster: poster, chiudiPoster: chiudiPoster,
    debrief: debrief, saltaDebrief: saltaDebrief,
    disegnaTitolo: disegnaTitolo, disegnaNave: disegnaNave, disegnaFronte: disegnaFronte, disegnaFinale: disegnaFinale,
    cr: cr, ROMANI: ROMANI,
  };
}(window.GK));
