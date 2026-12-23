/* ============================================================
   liminal.exe — GLI SCHERMI DELL'INFERNO SCRITTI IN CODICE
   La stanza resta pulita, com'e' uscita da Blender. In lettere sono
   solo i disegni animati nei televisori: inferno.js li mette tutti
   su un foglio, qui la scheda video lo riscrive, e inferno.js ne
   incolla un pezzo dentro ogni schermo.

   Come mai si vedono i dettagli: ogni casella non guarda solo quanto
   e' chiaro il disegno, ma DOVE e' chiaro dentro la casella (sei punti:
   due per tre). Ogni lettera ha la sua forma misurata negli stessi sei
   punti, e si sceglie quella che ci somiglia di piu': una zampa in
   diagonale diventa una fila di \ e di /, un bordo dritto di | e di _.
   Dove invece il disegno e' liscio scorre il codice vero di questa
   pagina, riga per riga, col colore che c'e' li'.

   Due passate: la prima lavora sulle caselle (una tela minuscola, un
   pixel per lettera), la seconda le stampa.

   LiminalCodice.crea(foglio, testo) -> { tela, vivo, misura(w, h, colonne, righe), stampa(t) } o null
   w, h: la tela scritta, in pixel; colonne e righe: quante lettere in tutto il foglio
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalCodice) return;

  var FONT = '"DejaVu Sans Mono", Consolas, Menlo, "Courier New", monospace';
  var SEGNI = [], i; for (i = 32; i < 127; i++) SEGNI.push(String.fromCharCode(i));
  var N = SEGNI.length;

  var VS = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';

  /* prima passata: un pixel per casella. o0 = colore della lettera e quale; */
  var CASELLE = '#version 300 es\nprecision highp float;precision highp sampler2D;in vec2 u;out vec4 o;' +
    'uniform sampler2D uS,uForma,uTesto;uniform vec2 uGr;uniform float uT;' +
    'float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}' +
    'const vec3 K=vec3(.34,.50,.16);' +
    'void main(){' +
    'vec2 id=floor(gl_FragCoord.xy);vec2 c=1./uGr;vec2 o0=id*c;' +
    'float s[6];vec3 col=vec3(0.),chiaro=vec3(0.);float mx=0.,mn=9.,me=0.;' +
    // sei punti: due colonne, tre righe (dall'alto), ognuno e' la media di quattro letture
    'for(int j=0;j<6;j++){vec2 q=vec2(mod(float(j),2.),2.-floor(float(j)*.5));vec2 b=o0+(q+.5)/vec2(2.,3.)*c;vec2 d=c/vec2(8.,12.);' +
    'vec3 a=(texture(uS,b+d).rgb+texture(uS,b-d).rgb+texture(uS,b+vec2(d.x,-d.y)).rgb+texture(uS,b+vec2(-d.x,d.y)).rgb)*.25;' +
    'float l=dot(a,K);s[j]=l;col+=a;me+=l;if(l>mx){mx=l;chiaro=a;}mn=min(mn,l);}' +
    'col/=6.;me/=6.;' +
    // il contorno: quanto cambia la luce dentro la casella, rispetto a quanta ce n'e'
    'float con=(mx-mn)/(mx+.040);float g;vec3 inch;' +
    'if(con>.17){' +
    '  float k=1./max(mx,.02);float best=9.;g=0.;' +
    '  for(int j=0;j<' + N + ';j++){vec4 A=texelFetch(uForma,ivec2(j,0),0),B=texelFetch(uForma,ivec2(j,1),0);float e=0.,x;' +
    '    x=pow(s[0]*k,1.7)-A.x;e+=x*x;x=pow(s[1]*k,1.7)-A.y;e+=x*x;x=pow(s[2]*k,1.7)-A.z;e+=x*x;x=pow(s[3]*k,1.7)-A.w;e+=x*x;x=pow(s[4]*k,1.7)-B.x;e+=x*x;x=pow(s[5]*k,1.7)-B.y;e+=x*x;' +
    '    if(e<best){best=e;g=float(j);}}' +
    '  inch=mix(col,chiaro,.9)*(1.0+.35*con);' +
    '}else{' +
    // liscio: il codice vero. Ogni fascia di colonne scorre per conto suo, piano
    '  vec2 tq=vec2(textureSize(uTesto,0));float riga=uGr.y-1.-id.y;float col2=floor(id.x/tq.x*1.0);' +
    '  float v=.35+.8*h(vec2(floor(id.x/57.),3.));vec2 z=vec2(mod(id.x+floor(id.x/57.)*19.,tq.x),mod(riga+floor(uT*v)+floor(id.x/57.)*37.,tq.y));' +
    '  g=floor(texelFetch(uTesto,ivec2(z),0).r*255.+.5);' +
    '  float n=h(id+floor(uT*(1.5+3.*h(id*1.3)))*.17);if(n>.985)g=floor(16.+h(id+uT)*70.);' +
    // la luminosita' la fa il colore; ogni tanto passa un impulso lungo la riga
    '  float imp=smoothstep(.94,1.,sin(id.x*.045-uT*(1.2+2.*h(vec2(riga,1.)))+h(vec2(riga,7.))*40.));' +
    '  inch=col*(1.18+.8*imp)+vec3(.020,.004,.010)*(1.+4.*imp);' +
    '}' +
    'o=vec4(min(inch,vec3(1.)),g/255.);}';

  /* seconda passata: si stampa. Sotto le lettere resta il disegno, scuro, cosi' le figure tengono */
  var STAMPA = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;' +
    'uniform sampler2D uS,uC,uF;uniform vec2 uGr;uniform float uLod,uNg;' +
    'void main(){' +
    'vec2 g=u*uGr,id=floor(g),f=fract(g);vec4 c=texelFetch(uC,ivec2(id),0);float q=floor(c.a*255.+.5);' +
    'vec2 a=vec2((q+.04+f.x*.92)/uNg,f.y);float ink=clamp(textureLod(uF,a,uLod).r*(1.25+.30*uLod),0.,1.);' +
    'vec3 sotto=texture(uS,u).rgb;' +
    'o=vec4(mix(sotto*.38,sotto*.55+c.rgb*.80,ink),1.);}';

  function crea(sorgente, testo) {
    var tela = document.createElement('canvas');
    var gl = null; try { gl = tela.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return null;
    function pro(fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('codice: ' + gl.getShaderInfoLog(s)); } gl.attachShader(p, s); });
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      var U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var k = 0; k < n; k++) { var a = gl.getActiveUniform(p, k); U[a.name] = gl.getUniformLocation(p, a.name); }
      return { p: p, U: U };
    }
    var P1 = null, P2 = null, tS, tF, tG, tT, tC, fb, GW = 0, GH = 0, LOD = 0, vivo = true;

    function tex(filtro) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    }
    /* le lettere in fila, e la forma di ognuna nei sei punti */
    function lettere() {
      var cw = 20, ch = 36, c = document.createElement('canvas'); c.width = cw * N; c.height = ch;
      var x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, ch); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = '700 ' + Math.round(cw / 0.602) + 'px ' + FONT;
      for (var k = 0; k < N; k++) { x.save(); x.beginPath(); x.rect(k * cw, 0, cw, ch); x.clip(); x.fillText(SEGNI[k], (k + 0.5) * cw, ch * 0.74); x.restore(); }
      var d = x.getImageData(0, 0, c.width, ch).data, F = new Float32Array(N * 6), M = [0, 0, 0, 0, 0, 0], j, a, b;
      for (k = 0; k < N; k++) for (j = 0; j < 6; j++) {
        var x0 = k * cw + (j % 2) * cw / 2, y0 = Math.floor(j / 2) * ch / 3, s = 0;
        for (b = 0; b < ch / 3; b++) for (a = 0; a < cw / 2; a++) s += d[((y0 + b) * c.width + x0 + a) * 4];
        F[k * 6 + j] = s / (255 * cw / 2 * ch / 3); M[j] = Math.max(M[j], F[k * 6 + j]);
      }
      var mm = Math.max.apply(null, M), T = new Uint8Array(N * 2 * 4);
      for (k = 0; k < N; k++) for (j = 0; j < 6; j++) T[(j < 4 ? 0 : N * 4) + k * 4 + (j < 4 ? j : j - 4)] = Math.round(255 * Math.min(1, F[k * 6 + j] / (mm * 0.92)));
      tF = tex(gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      tG = tex(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, T);
    }
    /* il codice che scorre dove il disegno e' liscio: le righe vere, una dietro l'altra */
    function righe() {
      var W = 256, H = 256, D = new Uint8Array(W * H).fill(0), t = String(testo || '').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s*\n\s*/g, ' ').replace(/ {2,}/g, ' ').replace(/[^\x20-\x7e]/g, '*'), n = 0;
      if (t.length < 400) t = 'function inferno(){while(sveglio){brucia(coniglio);}}';
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) D[y * W + x] = t.charCodeAt(n++ % t.length) - 32;
      tT = tex(gl.NEAREST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, H, 0, gl.RED, gl.UNSIGNED_BYTE, D); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    function monta() {
      P1 = pro(CASELLE); P2 = pro(STAMPA); if (!P1 || !P2) return false;
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      lettere(); righe(); tS = tex(gl.LINEAR); tC = tex(gl.NEAREST); fb = gl.createFramebuffer(); return gl.getError() === 0;
    }
    if (!monta()) return null;
    tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); vivo = false; });
    tela.addEventListener('webglcontextrestored', function () { vivo = monta(); if (GW) O.misura(tela.width, tela.height, GW, GH); });

    var O = {
      tela: tela,
      get vivo() { return vivo; },
      misura: function (w, h, colonne, righe) {
        tela.width = w; tela.height = h; GW = colonne; GH = righe; LOD = Math.max(0, Math.log(36 * righe / h) / Math.LN2);
        if (!vivo) return;
        gl.bindTexture(gl.TEXTURE_2D, tC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tC, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },
      stampa: function (t) {
        if (!vivo || !GW) return;
        gl.disable(gl.BLEND);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tS); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorgente); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tG); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, GW, GH); gl.useProgram(P1.p);
        gl.uniform1i(P1.U.uS, 0); gl.uniform1i(P1.U.uForma, 1); gl.uniform1i(P1.U.uTesto, 2); gl.uniform2f(P1.U.uGr, GW, GH); gl.uniform1f(P1.U.uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height); gl.useProgram(P2.p);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tC); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tF);
        gl.uniform1i(P2.U.uS, 0); gl.uniform1i(P2.U.uC, 1); gl.uniform1i(P2.U.uF, 2); gl.uniform2f(P2.U.uGr, GW, GH); gl.uniform1f(P2.U.uNg, N); gl.uniform1f(P2.U.uLod, LOD); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
    return O;
  }

  window.LiminalCodice = { crea: crea };
})();
