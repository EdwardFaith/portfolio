/* =========================================================
   LA SCOMPOSIZIONE. Da una cosa all'altra di liminal.exe non si
   sfuma: quello che hai davanti si stacca a caratteri, i caratteri
   girano in tondo e fanno un'iride (la pupilla e' il buio in mezzo),
   poi ognuno va al suo posto e rimette insieme quello che si apre.

   Scomponi.passa({
     da:     cosa si scompone  (elemento, indirizzo di un'immagine, o funzione(f, w, h) che la disegna piccola)
     a:      cosa si ricompone (uguale). Se si muove (il video) si rilegge mentre arriva
     fuoco:  [x, y] da dove comincia (px)
     copri:  function (pronto) {} — e' tutto coperto: qui si cambia quello che sta sotto, poi si chiama pronto()
     ritardo: ms prima di cominciare
   }) -> false se non si puo' (niente WebGL2, meno movimento): chi chiama fa come prima.

   Per i siti che cambiano pagina: Scomponi.parti({..., verso: 'museo', url}) e, nella pagina d'arrivo,
   questo stesso file in cima con data-arrivo="museo": riprende l'iride da dov'era. Quando la pagina e'
   pronta chiama Scomponi.arrivato(cosa).

   Pesa poco: un solo disegno per tutti i caratteri, i conti li fa la scheda video.
   Se qualcosa va storto ci sono i tempi massimi: non si resta mai chiusi fuori.
   ========================================================= */
(function () {
  'use strict';
  var qui = document.currentScript, CHIAVE = 'liminal/scomposto';
  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var VIA = 820, GIRO = 420, TORNA = 1300;   // ms: si stacca, gira almeno tanto, si rimette insieme
  var SEGNI = '.\u00b7:;+=xoE%#@B8LIMN', viva = null;

  var COMUNE = '#version 300 es\nprecision highp float;uniform vec2 uG,uR,uF;uniform float uK,uT,uL;\n' +
    'float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n' +
    /* quando tocca a questa cella: dal fuoco verso fuori, a chiazze, non a cerchio perfetto */
    'float turno(vec2 c,float k,vec2 f){vec2 p=(c+.5)/uG;float d=length((p-f)*uR)/length(uR);' +
    'float m=h1(floor(c/5.)+7.)*.5+h1(floor(c/2.)+3.)*.3+h1(c)*.2;return clamp((k*1.42-clamp(d*.95+(m-.5)*.36,0.,1.)*1.)/.42,0.,1.);}\n';
  // il buio: cella per cella copre quello che c'e' sotto, e cella per cella lo riscopre
  var VF = COMUNE + 'void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}';
  var FF = COMUNE + 'out vec4 o;void main(){vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uR;vec2 c=floor(p*uG);' +
    'float a=smoothstep(0.,.16,turno(c,uK,uF))*(1.-smoothstep(.80,1.,turno(c,uL,vec2(.5))));o=vec4(vec3(.012,.008,.008)*a,a);}';
  var VC = COMUNE + 'uniform sampler2D uA,uB;uniform float uN;out vec2 v;out vec4 t;flat out float s;\n' +
    'void main(){float i=float(gl_InstanceID);vec2 c=vec2(mod(i,uG.x),floor(i/uG.x));vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);' +
    'vec2 cl=uR/uG,casa=(c+.5)*cl;float a=h1(c+1.3),b=h1(c+9.1),d=h1(c+4.7);' +
    'float x=turno(c,uK,uF),y=turno(c,uL,vec2(.5));' +
    'float xx=clamp((x-.16)/.84,0.,1.);float su=xx*xx*(3.-2.*xx),giu=1.-pow(1.-min(1.,y/.62),3.);float f=su*(1.-giu);' +
    // l'iride: raggi, un bordo piu' fitto, e qualcuno che resta fuori
    'float R=min(uR.x*.42,uR.y*.36);float pup=.37+.035*sin(uT*1.7)+.02*sin(uT*5.3);float r=pup+(1.-pup)*pow(b,.75);' +
    'if(a<.10)r=1.05+b*b*1.1;float g=(floor(d*72.)+a*.42)/72.*6.2832+uT*.55/max(r,.4)+(1.-f)*1.7;' +
    'vec2 nube=uR*.5+vec2(cos(g),sin(g))*R*(r+.02*sin(uT*3.+d*40.));' +
    'vec2 via=nube-casa;vec2 p=mix(casa,nube,f)+vec2(-via.y,via.x)*sin(3.1416*f)*(.16+.22*(a-.5));' +
    'vec3 A=texture(uA,(c+.5)/uG).rgb,B=texture(uB,(c+.5)/uG).rgb;vec3 im=uL>0.&&y>0.?mix(A,B,smoothstep(0.,.45,y)):A;' +
    'float l=max(im.r,max(im.g,im.b));im=im*(1.25+.5*(1.-l));' +
    // in volo i colori di liminal: osso, grigio, e un po' di rosso verso la pupilla
    'float vic=1.-smoothstep(pup,pup+.34,r);vec3 iri=mix(vec3(.80,.76,.70)*(.35+.65*a),vec3(.77,.13,.11)*(.6+.6*a),step(1.-vic*.85-.07,d));' +
    't.rgb=mix(im,iri,smoothstep(.12,.8,f));' +
    't.a=smoothstep(0.,.12,x)*(1.-smoothstep(.84,1.,y))*mix(1.,.35+.65*step(.35,b*.6+d*.4),f);' +
    'float n=floor(clamp(l*1.15,0.,.999)*11.);s=mix(n,floor(h1(c+floor(uT*3.+a*9.))*uN),step(.3,f));s=min(s,uN-1.);' +
    'float gr=mix(1.12,.62+.5*a,f);v=q;vec2 z=p+(q-.5)*cl*gr;gl_Position=vec4(z.x/uR.x*2.-1.,1.-z.y/uR.y*2.,0.,1.);}';
  var FC = '#version 300 es\nprecision highp float;uniform sampler2D uS;uniform float uN;in vec2 v;in vec4 t;flat in float s;out vec4 o;' +
    'void main(){float a=texture(uS,vec2((s+v.x)/uN,v.y)).a*t.a;o=vec4(min(t.rgb,1.)*a,a);}';

  function motore() {
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.id = 'lm-scomposto';
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100%;z-index:2147483600;margin:0;border:0;background:none;touch-action:none;display:block';
    var gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return null;
    var W = innerWidth || 1, H = innerHeight || 1, d = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.25);
    var lato = Math.max(8, Math.min(15, Math.sqrt(W * H / 5200))), cols = Math.ceil(W / lato), rows = Math.ceil(H / (lato * 1.45));
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    function prog(a, b) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('scomponi: ' + (gl.getProgramInfoLog(p) || ''));
      var u = {}; ['uG', 'uR', 'uF', 'uK', 'uT', 'uL', 'uA', 'uB', 'uN', 'uS'].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return { p: p, u: u };
    }
    var fondo, segni; try { fondo = prog(VF, FF); segni = prog(VC, FC); } catch (e) { if (window.console) console.warn(e.message); return null; }
    gl.bindVertexArray(gl.createVertexArray());
    function trama(n, sorgente, liscia) {
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t);
      [[gl.TEXTURE_MIN_FILTER, liscia], [gl.TEXTURE_MAG_FILTER, liscia], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
      if (sorgente) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorgente);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([90, 84, 78, 255]));
    }
    trama(0, null, gl.NEAREST); trama(1, null, gl.NEAREST);
    var gw = Math.ceil(lato * 1.1 * d), gh = Math.ceil(lato * 1.6 * d), at = document.createElement('canvas'); at.width = gw * SEGNI.length; at.height = gh;
    var f = at.getContext('2d'); f.font = '700 ' + Math.round(gh * 0.86) + 'px Consolas,Menlo,"Lucida Console",monospace'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.fillStyle = '#fff';
    for (var i = 0; i < SEGNI.length; i++) f.fillText(SEGNI[i], gw * (i + 0.5), gh * 0.53);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); trama(2, at, gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.viewport(0, 0, cv.width, cv.height);
    var pic = document.createElement('canvas'); pic.width = cols; pic.height = rows; var pf = pic.getContext('2d', { willReadFrequently: true });
    return {
      el: cv, cols: cols, rows: rows,
      /* legge una cosa in piccolo, un colore per carattere. false: era vuota (una tela gia' passata allo schermo) */
      leggi: function (n, cosa) {
        try {
          pf.globalCompositeOperation = 'source-over'; pf.fillStyle = '#000'; pf.fillRect(0, 0, cols, rows);
          if (typeof cosa === 'function') cosa(pf, cols, rows); else copre(pf, cosa, cols, rows);
          var px = pf.getImageData(0, 0, cols, rows).data, s = 0; for (var i = 0; i < px.length; i += 28) s += px[i] + px[i + 1] + px[i + 2];
          if (s < px.length / 28 * 6) return false;
          gl.activeTexture(gl.TEXTURE0 + n); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); return true;
        } catch (e) { return false; }
      },
      disegna: function (k, l, t, fuoco) {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        [fondo, segni].forEach(function (p) {
          gl.useProgram(p.p); var u = p.u; gl.uniform2f(u.uG, cols, rows); gl.uniform2f(u.uR, cv.width, cv.height); gl.uniform2f(u.uF, fuoco[0], fuoco[1]);
          gl.uniform1f(u.uK, k); gl.uniform1f(u.uL, l); gl.uniform1f(u.uT, t);
          if (p === fondo) { gl.drawArrays(gl.TRIANGLES, 0, 3); return; }
          gl.uniform1i(u.uA, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uS, 2); gl.uniform1f(u.uN, SEGNI.length);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cols * rows);
        });
      },
      via: function () { cv.remove(); var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
  }
  /* riempie il rettangolo senza deformare, come object-fit: cover (o contain, per il video) */
  function copre(f, q, w, h, intera, x, y) {
    var a = q.videoWidth || q.naturalWidth || q.width, b = q.videoHeight || q.naturalHeight || q.height; if (!a || !b) return;
    // le celle non sono quadrate: si ragiona in proporzioni di schermo
    var W = w * (innerWidth / f.canvas.width), H = h * (innerHeight / f.canvas.height), s = Math[intera ? 'min' : 'max'](W / a, H / b), lw = a * s / W * w, lh = b * s / H * h;
    f.imageSmoothingQuality = 'high'; f.save(); f.beginPath(); f.rect(x || 0, y || 0, w, h); f.clip(); f.drawImage(q, (x || 0) + (w - lw) / 2, (y || 0) + (h - lh) / 2, lw, lh); f.restore();
  }
  function immagine(s) { if (typeof s !== 'string') return s; var i = new Image(); i.src = s; return i; }
  function ora() { return (Date.now() % 1e6) / 1000; }   // l'ora di tutti: di la' l'iride riprende dallo stesso punto

  function passa(o) {
    if (calmo || viva) return false;
    var m = motore(); if (!m) return false;
    var da = immagine(o.da), a = immagine(o.a), letta = !da, prove = 0, fuoco = o.fuoco ? [o.fuoco[0] / innerWidth, o.fuoco[1] / innerHeight] : [0.5, 0.5];
    var fase = o.coperto ? 1 : 0, k = o.coperto ? 1 : 0, l = 0, prima = 0, gira = 0, pronto = false, chiesto = !!o.coperto, attesa = o.ritardo || 0, finito = false, quando = 0, tempi = [];
    var io = viva = {
      motore: m, pronto: function (cosa) { if (cosa) a = immagine(cosa); pronto = true; }, via: fine
    };
    function fine() { if (finito) return; finito = true; tempi.forEach(clearTimeout); if (viva === io) viva = null; m.via(); if (o.fine) o.fine(); }
    function copri() {
      if (chiesto) return; chiesto = true;
      try { if (o.copri) o.copri(io.pronto); if (!o.copri || !o.copri.length) pronto = true; } catch (e) { pronto = true; if (window.console) console.error(e); }
    }
    (document.body || document.documentElement).appendChild(m.el);
    // scheda nascosta o computer in affanno: si passa lo stesso
    tempi.push(setTimeout(copri, attesa + (window.__lento || 3200))); tempi.push(setTimeout(function () { pronto = true; tempi.push(setTimeout(fine, 6000)); }, o.massimo || 15000));
    function passo(t) {
      if (finito) return; requestAnimationFrame(passo);
      var dt = prima ? Math.min(60, t - prima) : 0; prima = t;   // se la pagina s'inceppa si rallenta, non si salta
      if (attesa > 0) { attesa -= dt; if (!letta) letta = m.leggi(0, da); return; }
      if (fase === 0) {
        // la tela dell'occhio si legge solo subito dopo che ha disegnato: qualche tentativo, poi si va coi grigi
        if (!letta && prove++ < 8) { letta = m.leggi(0, da); if (!letta) return; }
        k = Math.min(1, k + dt / VIA); if (k >= 1) { fase = 1; copri(); }
      } else if (fase === 1) {
        gira += dt; if (o.coperto && !letta) letta = m.leggi(0, da);
        if (pronto && gira >= GIRO) { fase = 2; if (!m.leggi(1, a) && o.riserva) m.leggi(1, da); quando = t; }
      } else {
        if (o.vivo && t - quando > 90) { quando = t; m.leggi(1, a); }
        l = Math.min(1, l + dt / TORNA); if (l > 0.55) m.el.style.pointerEvents = 'none';
        if (l >= 1) { fine(); return; }
      }
      m.disegna(k, l, ora(), fuoco);
    }
    if (o.coperto) m.disegna(1, 0, ora(), fuoco);
    requestAnimationFrame(passo); return true;
  }

  /* si cambia pagina: di qua ci si scompone, di la' ci si ricompone */
  function parti(o) {
    var fatto = passa({ da: o.da, a: o.a, fuoco: o.fuoco, ritardo: o.ritardo, massimo: 60000, copri: function (pronto) {
      try { sessionStorage.setItem(CHIAVE, JSON.stringify({ v: o.verso, t: Date.now() })); } catch (e) { /* niente */ }
      o.vai();
      setTimeout(pronto, 12000);   // la pagina non e' arrivata: si torna a vedere dov'eri
    } });
    return fatto;
  }
  // tornando indietro il browser ripesca la pagina com'era: tutta coperta. Si scopre subito
  addEventListener('pageshow', function (e) { if (e.persisted && viva) viva.via(); });

  var api = window.Scomponi = { passa: passa, parti: parti, copre: copre, arrivato: function () { }, inArrivo: false, attiva: function () { return !!viva; }, basta: function () { if (viva) viva.via(); } };

  var arrivo = qui && qui.getAttribute('data-arrivo');
  if (arrivo) {
    var s = null; try { s = JSON.parse(sessionStorage.getItem(CHIAVE) || 'null'); sessionStorage.removeItem(CHIAVE); } catch (e) { /* niente */ }
    if (s && s.v === arrivo && Date.now() - s.t < 15000) {
      var foto = qui.getAttribute('data-foto');
      if (passa({ coperto: true, da: foto, a: foto, riserva: true, massimo: 14000 })) { api.inArrivo = true; api.arrivato = function (cosa) { if (viva) viva.pronto(cosa); }; }
    }
  }
})();
