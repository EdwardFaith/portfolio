/* ============================================================
   GLI EFFETTI DELLA VOCE: il microfono di VOCE passa da qui prima di uscire.
   Si sentono nell'uscita del microfono (impostazioni: «manda il microfono all'uscita») e nel ● rec;
   la bocca di Radio KaOsS e di Charles ascolta sempre la voce vera (senza effetti).
   Si accendono dai tasti nel pannello VOCE (anche piu' insieme: radio + eco + grave...).

     EffettiVoce.attacca(ctx, sorgente, uscita)   sorgente -> effetti -> uscita; torna { stacca() }
     EffettiVoce.accendi(k, si)                   accende / spegne un effetto (si rifa' subito, anche mentre parli)
     EffettiVoce.accesi()                         { radio: true, ... }
   ============================================================ */
(function () {
  var LISTA = [
    { k: 'radio', nome: 'RADIO', gruppo: 'filtro' }, { k: 'megafono', nome: 'MEGAFONO', gruppo: 'filtro' }, { k: 'robot', nome: 'ROBOT' },
    { k: 'eco', nome: 'ECO' }, { k: 'riverbero', nome: 'RIVERBERO', gruppo: 'spazio' }, { k: 'caverna', nome: 'CAVERNA', gruppo: 'spazio' },
    { k: 'grave', nome: 'GRAVE', gruppo: 'altezza' }, { k: 'acuta', nome: 'ACUTA', gruppo: 'altezza' }, { k: 'demone', nome: 'DEMONE', gruppo: 'altezza' }
  ];
  var CHIAVE = 'effetti-voce';
  var ON = {}; try { ON = JSON.parse(localStorage.getItem(CHIAVE) || '{}') || {}; } catch (e) { ON = {}; }
  function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(ON)); } catch (e) { } }
  var catene = [];

  // l'altezza della voce (grave, acuta, demone): due letture di un nastro che scorrono piu' piano o piu' svelte, incrociate
  var CODICE_ALTEZZA = "class Altezza extends AudioWorkletProcessor{constructor(){super();this.N=16384;this.b=new Float32Array(this.N);this.w=0;this.p=0;this.r=1;this.W=2400;this.port.onmessage=e=>{this.r=e.data};}" +
    "process(I,O){const o=O[0];if(!o||!o[0])return true;const i=I[0]&&I[0][0],n=o[0].length,N=this.N,W=this.W,b=this.b,s=(1-this.r)/W;" +
    "for(let k=0;k<n;k++){b[this.w]=i?i[k]:0;this.p+=s;if(this.p>=1)this.p-=1;if(this.p<0)this.p+=1;const p2=(this.p+0.5)%1;" +
    "const l=(d)=>{let x=this.w-d-1;while(x<0)x+=N;const a=Math.floor(x),f=x-a;return b[a%N]*(1-f)+b[(a+1)%N]*f;};" +
    "const v=l(this.p*W)*Math.sin(Math.PI*this.p)+l(p2*W)*Math.sin(Math.PI*p2);for(let c=0;c<o.length;c++)o[c][k]=v;this.w=(this.w+1)%N;}return true;}}" +
    "registerProcessor('altezza-voce',Altezza);";
  var URL_ALTEZZA = null;
  function prepara(ctx) {
    if (ctx._evAltezza !== undefined) return;
    ctx._evAltezza = false;
    if (!ctx.audioWorklet) return;
    if (!URL_ALTEZZA) URL_ALTEZZA = URL.createObjectURL(new Blob([CODICE_ALTEZZA], { type: 'application/javascript' }));
    ctx.audioWorklet.addModule(URL_ALTEZZA).then(function () { ctx._evAltezza = true; catene.forEach(function (c) { if (c.ctx === ctx) rifai(c); }); }, function () { });
  }
  function curva(k) { var n = 1024, c = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; }
  function stanza(ctx, sec, dec) {
    var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, dec); }
    return b;
  }

  // la catena: un pezzo dopo l'altro, solo quelli accesi (altezza -> robot -> filtro -> eco -> spazio)
  function rifai(c) {
    var ctx = c.ctx;
    try { c.ent.disconnect(); } catch (e) { }
    c.nodi.forEach(function (n) { try { n.disconnect(); } catch (e) { } try { if (n.stop) n.stop(); } catch (e) { } });
    c.nodi = [];
    var ultimo = c.ent, N = function (n) { c.nodi.push(n); return n; };
    var g = function (v) { var x = N(ctx.createGain()); x.gain.value = v; return x; };
    var filtro = function (tipo, f, q, gd) { var x = N(ctx.createBiquadFilter()); x.type = tipo; x.frequency.value = f; if (q) x.Q.value = q; if (gd) x.gain.value = gd; return x; };
    var avanti = function (n) { ultimo.connect(n); ultimo = n; };
    // l'altezza
    var r = ON.grave ? 0.72 : ON.acuta ? 1.45 : ON.demone ? 0.58 : 1;
    if (r !== 1 && ctx._evAltezza) { var a = N(new AudioWorkletNode(ctx, 'altezza-voce')); a.port.postMessage(r); avanti(a); }
    if (ON.demone) { var sd = N(ctx.createWaveShaper()); sd.curve = curva(6); avanti(filtro('lowshelf', 200, 0, 6)); avanti(sd); avanti(g(0.22)); }   // la distorsione alza molto: si riporta al volume della voce
    // il robot: la voce moltiplicata per un'onda (metallica) e un'eco cortissima che risuona
    if (ON.robot) {
      var rm = g(0), os = N(ctx.createOscillator()); os.type = 'sine'; os.frequency.value = 55; os.connect(rm.gain); os.start(); avanti(rm);
      var cd = N(ctx.createDelay(0.05)); cd.delayTime.value = 0.007; var cf = g(0.55), cm = g(1); ultimo.connect(cm); ultimo.connect(cd); cd.connect(cf); cf.connect(cd); cd.connect(cm); ultimo = cm;
    }
    // la radio (stretta, un poco sporca) o il megafono (piu' stretto, distorto)
    if (ON.radio) { var sr = N(ctx.createWaveShaper()); sr.curve = curva(4); avanti(filtro('highpass', 450, 0.8)); avanti(filtro('lowpass', 2900, 0.8)); avanti(sr); avanti(g(0.32)); }
    if (ON.megafono) { var sm = N(ctx.createWaveShaper()); sm.curve = curva(30); avanti(filtro('highpass', 800, 1)); avanti(filtro('peaking', 1800, 1.2, 9)); avanti(filtro('lowpass', 4000, 0.7)); avanti(sm); avanti(g(0.16)); }
    // l'eco: torna tre o quattro volte, sempre piu' scura
    if (ON.eco) {
      var de = N(ctx.createDelay(1.5)); de.delayTime.value = 0.32; var fe = g(0.42), le = filtro('lowpass', 3200), we = g(0.55), me = g(1);
      ultimo.connect(me); ultimo.connect(de); de.connect(le); le.connect(fe); fe.connect(de); le.connect(we); we.connect(me); ultimo = me;
    }
    // lo spazio: una stanza o una caverna
    if (ON.riverbero || ON.caverna) {
      var cv = N(ctx.createConvolver()); cv.buffer = ON.caverna ? (c.cav || (c.cav = stanza(ctx, 5, 2.2))) : (c.riv || (c.riv = stanza(ctx, 1.8, 3)));
      var wr = g(ON.caverna ? 0.7 : 0.6), mr = g(1); ultimo.connect(mr); ultimo.connect(cv); cv.connect(wr); wr.connect(mr); ultimo = mr;
    }
    ultimo.connect(c.usc);
  }

  function attacca(ctx, sorgente, uscita) {
    prepara(ctx);
    var c = { ctx: ctx, src: sorgente, usc: uscita, ent: ctx.createGain(), nodi: [] };
    sorgente.connect(c.ent); catene.push(c); rifai(c);
    return {
      stacca: function () {
        try { sorgente.disconnect(c.ent); } catch (e) { }
        try { c.ent.disconnect(); } catch (e) { }
        c.nodi.forEach(function (n) { try { n.disconnect(); } catch (e) { } try { if (n.stop) n.stop(); } catch (e) { } });
        catene = catene.filter(function (x) { return x !== c; });
      }
    };
  }
  function accendi(k, si) {
    var v = LISTA.filter(function (x) { return x.k === k; })[0]; if (!v) return;
    if (si && v.gruppo) LISTA.forEach(function (x) { if (x.gruppo === v.gruppo) delete ON[x.k]; });   // dello stesso gruppo uno solo (radio o megafono...)
    if (si) ON[k] = true; else delete ON[k];
    salva(); catene.forEach(rifai); tasti();
  }

  // i tasti nel pannello VOCE
  var pad = document.getElementById('ev-pad');
  function tasti() { if (!pad) return; pad.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', !!ON[b.dataset.k]); }); }
  if (pad) {
    LISTA.forEach(function (v) { var b = document.createElement('button'); b.dataset.k = v.k; b.textContent = v.nome; b.onclick = function () { accendi(v.k, !ON[v.k]); }; pad.appendChild(b); });
    tasti();
    var via = document.getElementById('ev-via'); if (via) via.onclick = function () { ON = {}; salva(); catene.forEach(rifai); tasti(); };
    // senti la voce: e' lo stesso tasto delle impostazioni (manda il microfono all'uscita scelta li')
    var senti = document.getElementById('ev-senti'), st = document.getElementById('ev-st');
    if (senti) {
      senti.onclick = function () { var t = document.getElementById('imp-mic'); if (t) t.click(); };
      setInterval(function () {
        var t = document.getElementById('imp-mic'), s = document.getElementById('imp-mic-st'), on = !!(t && t.classList.contains('on'));
        senti.classList.toggle('on', on); senti.textContent = on ? '■ non sentire la voce' : '● senti la voce con gli effetti';
        if (st) st.textContent = s ? s.textContent : '';
      }, 700);
    }
  }

  window.EffettiVoce = { lista: LISTA, attacca: attacca, accendi: accendi, accesi: function () { return Object.assign({}, ON); } };
})();
