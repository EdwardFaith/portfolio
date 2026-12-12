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
  function disegnaNave(g, W, H, t, fronte) {
    var F = ST.FRONTI[fronte] || ST.FRONTI[1];
    g.fillStyle = '#07080a'; g.fillRect(0, 0, W, H);
    // il finestrone a sinistra
    var fx = 24, fy = 52, fw = 330, fh = 250;
    g.save();
    g.beginPath(); g.moveTo(fx + 30, fy); g.lineTo(fx + fw - 30, fy); g.lineTo(fx + fw, fy + fh); g.lineTo(fx, fy + fh); g.closePath(); g.clip();
    cielo(g, W, H, t, '#0a0606');
    // il pianeta del fronte
    var pr = 90 + fronte * 6;
    var pg = g.createRadialGradient(fx + 100, fy + fh + 40, 10, fx + 100, fy + fh + 60, pr * 1.4);
    pg.addColorStop(0, U.rgba(F.col, 0.55)); pg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = pg; g.beginPath(); g.arc(fx + 110, fy + fh + 70, pr * 1.4, 0, TAU); g.fill();
    // l'Occhio: piu avanti vai, piu e grande e aperto
    var R = 18 + fronte * 16, ap = 0.15 + fronte * 0.17;
    if (Math.sin(t * 0.27) > 0.993) ap = 0.03;
    GK.occhio.disegna(g, fx + fw * 0.62, fy + fh * 0.42, R, { apertura: Math.min(1, ap), t: t, raggi: 0.4 + fronte * 0.15, gx: Math.sin(t * 0.3) * 0.5, gy: 0.3 });
    // la flotta, piccola, che passa
    for (var n = 0; n < 4; n++) {
      var sx = ((t * (8 + n * 3) + n * 90) % (fw + 60)) + fx - 30, sy = fy + 40 + n * 38;
      g.fillStyle = 'rgba(230,220,190,.55)'; g.fillRect(sx, sy, 10 - n, 2); g.fillStyle = '#ffd23a'; g.fillRect(sx - 2, sy, 2, 2);
    }
    g.restore();
    // i montanti
    g.strokeStyle = '#1c1f24'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(fx + 30, fy); g.lineTo(fx + fw - 30, fy); g.lineTo(fx + fw, fy + fh); g.lineTo(fx, fy + fh); g.closePath(); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(fx + fw / 2, fy); g.lineTo(fx + fw / 2, fy + fh); g.stroke();
    // il pavimento e la consolle
    var pv = g.createLinearGradient(0, fy + fh, 0, H);
    pv.addColorStop(0, '#121418'); pv.addColorStop(1, '#050506');
    g.fillStyle = pv; g.fillRect(0, fy + fh + 5, W, H);
    g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 1;
    for (var l = 0; l < 8; l++) { g.beginPath(); g.moveTo(0, fy + fh + 12 + l * l * 3); g.lineTo(W * 0.5, fy + fh + 12 + l * l * 3); g.stroke(); }
    // Nove di spalle, davanti al vetro
    var nx = fx + fw * 0.5, ny = fy + fh + 40;
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(nx, ny + 52, 34, 8, 0, 0, TAU); g.fill();
    g.fillStyle = '#1a2230';
    g.beginPath(); g.moveTo(nx - 24, ny + 50); g.quadraticCurveTo(nx - 26, ny + 6, nx, ny); g.quadraticCurveTo(nx + 26, ny + 6, nx + 24, ny + 50); g.fill();
    g.fillStyle = '#2b3a4e'; g.beginPath(); g.arc(nx, ny - 10, 12, 0, TAU); g.fill();
    g.fillStyle = '#4e7fa8'; g.font = 'bold 14px Consolas, monospace'; g.textAlign = 'center'; g.fillText('9', nx, ny + 30);
    // la luce rossa di servizio che gira
    var a = (Math.sin(t * 1.3) + 1) / 2;
    g.fillStyle = 'rgba(255,40,30,' + (0.04 + a * 0.05) + ')'; g.fillRect(0, 0, W, H);
    // la scritta sul vetro
    g.fillStyle = 'rgba(154,255,200,.35)'; g.font = '10px Consolas, monospace'; g.textAlign = 'left';
    g.fillText('EDWARD INDUSTRIES · NAVE DA CONTRATTO 09', fx + 34, fy + 16);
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
