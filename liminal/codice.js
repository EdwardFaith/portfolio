/* ============================================================
   liminal.exe — L'INFERNO SCRITTO IN CODICE
   La scena di inferno.js si disegna su una tela che non si vede;
   qui la scheda video la riscrive tutta in lettere, piccole e fitte
   (sul computer trenta o quarantamila alla volta).

   Come mai si vedono i dettagli: ogni casella non guarda solo quanto
   e' chiara la scena, ma DOVE e' chiara dentro la casella (sei punti:
   due per tre). Ogni lettera ha la sua forma misurata negli stessi sei
   punti, e si sceglie quella che ci somiglia di piu': un cavo in
   diagonale diventa una fila di \ e di /, un bordo dritto di | e di _.
   Dove invece la scena e' liscia (i muri, il buio) scorre il codice
   vero di questa pagina, riga per riga, col colore che c'e' li'.

   Dentro i televisori (la faccia di Charles) le caselle sono piu'
   fitte, e la lettera la sceglie solo la luce, dalla piu' vuota alla
   piu' piena: cosi' la faccia si riconosce anche piccola.

   Due passate: la prima lavora sulle caselle (una tela minuscola, un
   pixel per lettera), la seconda le stampa. Costa meno del disegno.

   LiminalCodice.crea(tela, testo) -> { tela, misura(), stampa(t, tv) } o null
   tv: [{ x, y, w, h, a }] centro, mezze misure e angolo, in pixel della tela di partenza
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
    'uniform sampler2D uS,uForma,uTesto;uniform vec2 uGr;uniform float uT,uDenso;' +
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
    // i televisori: la rampa. La luce sceglie la lettera, il trucco resta colorato
    'if(uDenso>.5){float v=pow(clamp((me-.05)/.72,0.,1.),.85);float q=floor(v*31.+.5);q+=step(.96,h(id+floor(uT*6.)*.31))*2.;' +
    '  vec4 R=texelFetch(uForma,ivec2(int(clamp(q,0.,31.)),2),0);float m=max(max(col.r,col.g),max(col.b,.01));vec3 t=col/m*(.30+.70*v);t=max(mix(vec3(dot(t,K)),t,1.35),0.);o=vec4(min(t*step(.012,me),vec3(1.)),R.x);return;}' +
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

  /* seconda passata: si stampa. Sotto le lettere resta la scena, scura, cosi' le forme tengono */
  var STAMPA = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;' +
    'uniform sampler2D uS,uC,uF,uD;uniform vec2 uGr,uTela;uniform float uLod,uNg,uFitto;uniform vec4 uTv[6];uniform float uTa[6];' +
    'void main(){' +
    'vec2 pp=vec2(u.x,1.-u.y)*uTela;bool tv=false;for(int i=0;i<6;i++){if(uTv[i].z<=0.)continue;vec2 d=pp-uTv[i].xy;float s=sin(uTa[i]),k=cos(uTa[i]);d=abs(vec2(d.x*k+d.y*s,d.y*k-d.x*s));if(d.x<uTv[i].z&&d.y<uTv[i].w)tv=true;}' +
    'if(tv){vec2 g=u*uGr*uFitto,id=floor(g),f=fract(g);vec4 c=texelFetch(uD,ivec2(id),0);float q=floor(c.a*255.+.5);' +
    '  float ink=clamp(textureLod(uF,vec2((q+.04+f.x*.92)/uNg,f.y),uLod+log2(uFitto)).r*(1.3+.35*uLod),0.,1.);vec3 b=texture(uS,u).rgb;' +
    '  o=vec4(c.rgb*ink*.76+b*b*.30+b*.12,1.);return;}' +
    'vec2 g=u*uGr,id=floor(g),f=fract(g);vec4 c=texelFetch(uC,ivec2(id),0);float q=floor(c.a*255.+.5);' +
    'vec2 a=vec2((q+.04+f.x*.92)/uNg,f.y);float ink=clamp(textureLod(uF,a,uLod).r*(1.18+.30*uLod),0.,1.);' +
    // la scena sotto, resa piu' incisa: le linee sottili (il rosone, gli archi, i cavi) restano anche fra le lettere
    'vec2 e=vec2(3.4)/uTela;vec3 sotto=texture(uS,u).rgb,mm=(texture(uS,u+vec2(e.x,0.)).rgb+texture(uS,u-vec2(e.x,0.)).rgb+texture(uS,u+vec2(0.,e.y)).rgb+texture(uS,u-vec2(0.,e.y)).rgb)*.25;' +
    'sotto=max(sotto+(sotto-mm)*1.5,sotto*.25);' +
    'vec3 k=mix(sotto*.46,sotto*1.55+c.rgb*.26,ink);' +
    // le luci vere (le lampadine, il rosone, le pozze) bruciano un po' anche fra una lettera e l'altra
    'float l=dot(sotto,vec3(.3,.55,.15));k+=sotto*smoothstep(.40,.95,l)*.22;' +
    'o=vec4(k,1.);}';

  function crea(sorgente, testo) {
    var tela = document.createElement('canvas');
    var gl = null; try { gl = tela.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) return null;
    function pro(fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('codice: ' + gl.getShaderInfoLog(s)); } gl.attachShader(p, s); });
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      var U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var k = 0; k < n; k++) { var a = gl.getActiveUniform(p, k); U[a.name] = gl.getUniformLocation(p, a.name); }
      return { p: p, U: U };
    }
    var FITTO = 1.4;   // quanto sono piu' fitte le caselle nei televisori (misura() lo decide sullo schermo)
    var P1 = null, P2 = null, tS, tF, tG, tT, tC, tD, fb, fb2, TV = new Float32Array(24), TA = new Float32Array(6), GW = 0, GH = 0, vivo = true, uso = false;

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
      var mm = Math.max.apply(null, M), T = new Uint8Array(N * 3 * 4), INK = [];
      for (k = 0; k < N; k++) for (j = 0; j < 6; j++) T[(j < 4 ? 0 : N * 4) + k * 4 + (j < 4 ? j : j - 4)] = Math.round(255 * Math.min(1, F[k * 6 + j] / (mm * 0.92)));
      // la rampa dei televisori: 32 lettere, dalla piu' vuota alla piu' piena (terza riga della tabella)
      for (k = 0; k < N; k++) { for (a = 0, j = 0; j < 6; j++) a += F[k * 6 + j]; INK.push([a, k]); }
      INK.sort(function (p, q) { return p[0] - q[0]; });
      for (k = 0; k < 32; k++) T[N * 8 + k * 4] = INK[Math.round(k * (N - 1) / 31)][1];
      tF = tex(gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      tG = tex(gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, T);
    }
    /* il codice che scorre sui muri: le righe vere, una dietro l'altra */
    function righe() {
      var W = 256, H = 256, D = new Uint8Array(W * H).fill(0), t = String(testo || '').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s*\n\s*/g, ' ').replace(/ {2,}/g, ' ').replace(/[^\x20-\x7e]/g, '*'), n = 0;
      if (t.length < 400) t = 'function inferno(){while(sveglio){brucia(coniglio);}}';
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) D[y * W + x] = t.charCodeAt(n++ % t.length) - 32;
      tT = tex(gl.NEAREST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, H, 0, gl.RED, gl.UNSIGNED_BYTE, D); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    function monta() {
      P1 = pro(CASELLE); P2 = pro(STAMPA); if (!P1 || !P2) return false;
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      lettere(); righe(); tS = tex(gl.LINEAR); tC = tex(gl.NEAREST); tD = tex(gl.NEAREST); fb = gl.createFramebuffer(); fb2 = gl.createFramebuffer(); GW = GH = 0; uso = false; return gl.getError() === 0;
    }
    if (!monta()) return null;
    tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); vivo = false; });
    tela.addEventListener('webglcontextrestored', function () { vivo = monta(); O.misura(); });

    var O = {
      tela: tela,
      get vivo() { return vivo; },
      /* la casella: sui telefoni e gli schermi fitti e' piu' piccola in pixel di pagina, e resta nitida */
      misura: function () {
        var D = Math.min(window.devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
        var cw = D >= 1.5 ? Math.round(3.6 * D) : 5, ch = Math.round(cw * 1.7); FITTO = D >= 1.5 ? cw / 4 : 1.4;
        tela.width = Math.round(W * D); tela.height = Math.round(H * D);
        GW = Math.ceil(tela.width / cw); GH = Math.ceil(tela.height / ch); O.cw = cw / D; O.ch = ch / D;
        O.gx = tela.width / cw; O.gy = tela.height / ch; O.lod = Math.max(0, Math.log(36 / ch) / Math.LN2);
        if (!vivo) return;
        gl.bindTexture(gl.TEXTURE_2D, tC); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tC, 0);
        gl.bindTexture(gl.TEXTURE_2D, tD); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Math.ceil(O.gx * FITTO), Math.ceil(O.gy * FITTO), 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tD, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },
      stampa: function (t, tv) {
        if (!vivo || !GW) return;
        gl.disable(gl.BLEND);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tS); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sorgente); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tG); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, GW, GH); gl.useProgram(P1.p);
        gl.uniform1i(P1.U.uS, 0); gl.uniform1i(P1.U.uForma, 1); gl.uniform1i(P1.U.uTesto, 2); gl.uniform2f(P1.U.uGr, O.gx, O.gy); gl.uniform1f(P1.U.uT, t); gl.uniform1f(P1.U.uDenso, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        var n = Math.min(6, tv ? tv.length : 0), sx = GW && O.gx * FITTO / sorgente.width, sy = O.gy * FITTO / sorgente.height, fw = Math.ceil(O.gx * FITTO), fh = Math.ceil(O.gy * FITTO); TV.fill(0);
        if (n) {   // solo dove ci sono i televisori
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb2); gl.viewport(0, 0, fw, fh); gl.uniform1f(P1.U.uDenso, 1); gl.uniform2f(P1.U.uGr, O.gx * FITTO, O.gy * FITTO); gl.enable(gl.SCISSOR_TEST);
          for (var j = 0; j < n; j++) {
            var q = tv[j], r = Math.hypot(q.w, q.h) + 6; TV[j * 4] = q.x; TV[j * 4 + 1] = q.y; TV[j * 4 + 2] = q.w; TV[j * 4 + 3] = q.h; TA[j] = q.a;
            var x0 = Math.floor((q.x - r) * sx), y0 = Math.floor(fh - (q.y + r) * sy); gl.scissor(Math.max(0, x0), Math.max(0, y0), Math.ceil(2 * r * sx) + 2, Math.ceil(2 * r * sy) + 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
          }
          gl.disable(gl.SCISSOR_TEST);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height); gl.useProgram(P2.p);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tC); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tF);
        gl.uniform1i(P2.U.uS, 0); gl.uniform1i(P2.U.uC, 1); gl.uniform1i(P2.U.uF, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tD); gl.uniform1i(P2.U.uD, 3); gl.uniform2f(P2.U.uTela, sorgente.width, sorgente.height); gl.uniform1f(P2.U.uFitto, FITTO); gl.uniform4fv(P2.U['uTv[0]'], TV); gl.uniform1fv(P2.U['uTa[0]'], TA); gl.uniform2f(P2.U.uGr, O.gx, O.gy); gl.uniform1f(P2.U.uNg, N); gl.uniform1f(P2.U.uLod, O.lod); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
    O.misura();
    return O;
  }

  window.LiminalCodice = { crea: crea };
})();
