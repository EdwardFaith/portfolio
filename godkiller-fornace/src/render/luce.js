// ============================================================
// luce.js — la luce vera, in GLSL.
//
// Il gioco continua a disegnare in 2D pavimento e personaggi (tutti a
// luce piena) su una tela; qui quella tela diventa una texture e:
//   DISTANZE  il livello, porte chiuse e arredi alti compresi, diventa
//             una mappa di "quanto manca al muro piu vicino"
//   LUCE      ogni lampada, sparo, torcia e guardia illumina davvero:
//             per ogni punto si cammina verso la luce sulla mappa delle
//             distanze, e se c'e un muro in mezzo e ombra, con l'orlo
//             morbido. Con lo stesso conto si sa cosa vedi e cosa no.
//   SCENA     i muri si alzano (prospettiva dal centro dello schermo,
//             con le facce di mattoni illuminate), il pavimento ha un
//             rilievo, l'umido, la foschia dentro ai fasci
//   VETRO     bagliore, colpi, tempo fermo, glitch, grana
// Senza WebGL2 (o con ?luce=0) GK.luce.ok resta falso e il disegno
// passa per lighting.js e post.js, come prima.
// ============================================================
(function (GK) {
  'use strict';

  var U = GK.util, gl = null, cv = null, P = {}, T = {}, RT = {}, W = 0, H = 0, LW = 480, LH = 270;
  var MAXL = 18, CELLA = 8, TILE = 32;
  var uL = new Float32Array(MAXL * 4), uC = new Float32Array(MAXL * 3), uD = new Float32Array(MAXL * 4);
  var M = GK.luce = { ok: false, lista: [] };

  var VS = '#version 300 es\nin vec2 a; out vec2 vUV; void main(){ vUV=a*.5+.5; gl_Position=vec4(a,0.,1.); }';
  var COM = '#version 300 es\nprecision highp float; in vec2 vUV; uniform vec2 uCam,uVista,uMondo;\n';
  var RUM = 'uniform sampler2D uN;\nfloat vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture(uN,(i+f+.5)/256.).r; }\nfloat fb(vec2 p){ return .5*vn(p)+.27*vn(p*2.03+7.1)+.15*vn(p*4.1+3.7)+.08*vn(p*8.3+1.3); }\nfloat ha(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }\n';

  var LUCE = COM + `
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D uSdf; uniform int uNL; uniform vec4 uL[${MAXL}]; uniform vec3 uC[${MAXL}]; uniform vec4 uD[${MAXL}]; uniform vec3 uTu;
float sd(vec2 w){ return texture(uSdf,w/uMondo).r*255.-127.; }
float ombra(vec2 p, vec2 v, float L, float via, float k){
  float t=2.,r=1.;
  for(int i=0;i<PASSI;i++){ if(t>L-13.) break; float h=sd(p+v*t); if(h<.8){ if(t<via){ t+=5.; continue; } return 0.; } if(t>via) r=min(r,k*h/t); t+=clamp(h*.96,2.5,60.); }
  return smoothstep(0.,1.,r);
}
void main(){
  vec2 p=uCam+vec2(vUV.x,1.-vUV.y)*uVista; float s0=sd(p), via=s0<1.5?44.:0., dentro=s0<0.?exp(s0/15.):1.; vec3 L=vec3(0.); vec2 D=vec2(0.); float I=1e-4;
  for(int i=0;i<uNL;i++){
    vec2 d=uL[i].xy-p; float R=uL[i].z, q=dot(d,d)/(R*R); if(q>=1.) continue;
    float e=max(sqrt(q)*R,.01); vec2 v=d/e; float at=(1.-q)*(1.-q)/(1.+4.5*q)*uL[i].w;
    if(uD[i].z>-1.5) at*=smoothstep(uD[i].z,uD[i].w,dot(-v,uD[i].xy))*(1.-.6*exp(-e/16.));
    if(at<.004) continue;
    at*=ombra(p,v,e,via,13.); L+=uC[i]*at; float w=at*dot(uC[i],vec3(.34)); D+=v*w; I+=w;
  }
  vec2 d=uTu.xy-p; float e=max(length(d),.01); float vis=e>uTu.z?0.:ombra(p,d/e,e,via,15.)*(1.-smoothstep(uTu.z*.82,uTu.z,e)); vis=max(vis,.9*(1.-smoothstep(40.,140.,e)));
  L*=dentro; L/=1.+.36*dot(L,vec3(.3,.5,.2)); o0=vec4(L*.4,vis); o1=vec4(D/I*.5+.5,clamp(I,0.,1.),1.);
}`;

  var SCENA = COM + RUM + `
out vec4 o; uniform sampler2D uFig,uSopra,uMuri,uTil,uLuce,uDir,uSdf; uniform float uT,uAlt,uScuro,uUmido,uNebbia; uniform vec3 uAmb,uTinta; uniform vec2 uPx;
float solido(vec2 c){ vec2 g=uMondo/32.; if(c.x<0.||c.y<0.||c.x>=g.x||c.y>=g.y) return 1.; return step(.5,texelFetch(uTil,ivec2(c),0).r); }
vec4 lu(vec2 w){ vec2 q=(w-uCam)/uVista; vec4 l=texture(uLuce,vec2(q.x,1.-q.y)); l.rgb*=2.5; return l; }
float pz(vec2 w){ return .62*vn(w*.0105+3.)+.28*vn(w*.026+9.)+.10*vn(w*.06+4.); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
void main(){
  vec2 uv=vec2(vUV.x,1.-vUV.y), w=uCam+uv*uVista, c=uCam+uVista*.5, A=c+(w-c)/(1.+uAlt); vec3 col; float vis;
  /* i muri: dalla cima verso terra, una mattonella alla volta */
  vec2 a=A/32., b=w/32., d=b-a, cel=floor(a), st=sign(d), inv=1./max(abs(d),1e-5); vec2 tm=vec2(d.x>0.?cel.x+1.-a.x:a.x-cel.x,d.y>0.?cel.y+1.-a.y:a.y-cel.y)*inv; int colpo=0; float t=0.; vec2 n=vec2(0.);
  if(solido(cel)>.5) colpo=1;
  else for(int i=0;i<6;i++){ if(tm.x<tm.y){ t=tm.x; tm.x+=inv.x; cel.x+=st.x; n=vec2(-st.x,0.); } else { t=tm.y; tm.y+=inv.y; cel.y+=st.y; n=vec2(0.,-st.y); } if(t>=1.) break; if(solido(cel)>.5){ colpo=2; break; } }
  if(colpo==1){
    vec3 m=texture(uMuri,A/uMondo).rgb; vec4 l=lu(A); vis=l.a; float g=vn(A*1.7)*.5+vn(A*4.1)*.5; m*=.90+.20*g;
    float bordo=0.; { vec2 f=fract(a); vec2 k=floor(a); if(f.x<.09&&solido(k-vec2(1.,0.))<.5) bordo=max(bordo,1.-f.x/.09); if(f.x>.91&&solido(k+vec2(1.,0.))<.5) bordo=max(bordo,(f.x-.91)/.09); if(f.y<.09&&solido(k-vec2(0.,1.))<.5) bordo=max(bordo,1.-f.y/.09); if(f.y>.91&&solido(k+vec2(0.,1.))<.5) bordo=max(bordo,(f.y-.91)/.09); }
    col=m*(uAmb*.92+l.rgb*.80)+m*(l.rgb*.9+uAmb*.35)*bordo*bordo*.9; vis=mix(.35,1.,vis);
  } else if(colpo==2){
    vec2 E=A+(w-A)*t; vec4 l=lu(E+n*8.); vis=l.a; vec3 m=texture(uMuri,(E-n*11.)/uMondo).rgb*.55+texture(uMuri,(E-n*20.)/uMondo).rgb*.45;
    float s=abs(n.x)>.5?E.y:E.x, r=floor(t*3.), k=s/13.+mod(r+floor(cel.x+cel.y),2.)*.5; float fu=smoothstep(.0,.10,fract(k))*smoothstep(1.,.90,fract(k))*smoothstep(.0,.16,fract(t*3.))*smoothstep(1.,.84,fract(t*3.));
    vec2 ld=texture(uDir,vec2((E.x+n.x*8.-uCam.x)/uVista.x,1.-(E.y+n.y*8.-uCam.y)/uVista.y)).xy*2.-1.; float fr=.45+.85*max(0.,dot(ld,n));
    m*=mix(.42,1.,fu)*(.80+.34*ha(vec2(floor(k),r+floor(s*.02))))*(.86+.24*vn(vec2(s*.9,t*22.)));
    col=m*(uAmb*.55+l.rgb*fr*1.05)*mix(1.05,.36,t*t); vis=mix(.25,1.,vis);
  } else {
    vec3 f=texture(uFig,uv).rgb; vec4 l=lu(w); vis=l.a; vec3 di=texture(uDir,vec2(uv.x,1.-uv.y)).xyz; di.xy=di.xy*2.-1.;
    /* il rilievo: dalle differenze di chiaro e scuro */
    float hx=lum(texture(uFig,uv+vec2(uPx.x,0.)).rgb)-lum(texture(uFig,uv-vec2(uPx.x,0.)).rgb), hy=lum(texture(uFig,uv+vec2(0.,uPx.y)).rgb)-lum(texture(uFig,uv-vec2(0.,uPx.y)).rgb);
    vec2 nn=-vec2(hx,hy)*2.4+vec2(vn(w*1.3)-.5,vn(w*1.3+40.)-.5)*.16; nn=clamp(nn,-.9,.9); float df=clamp(1.+dot(nn,di.xy)*1.15,.42,1.75);
    f*=.94+.12*vn(w*1.6);
    /* le pozze: acqua ferma, scura, col filo di luce sull'orlo */
    float mu=smoothstep(3.,20.,texture(uSdf,w/uMondo).r*255.-127.)*uUmido; float a0=pz(w), po=smoothstep(.660,.672,a0)*mu; vec2 gp=vec2(pz(w+vec2(1.5,0.))-a0,pz(w+vec2(0.,1.5))-a0)*90.; float orl=smoothstep(.648,.665,a0)*(1.-smoothstep(.674,.694,a0))*mu;
    col=f*(uAmb+l.rgb*mix(df,1.,po))*mix(1.,.40,po*.9);
    float cr=vn(w*.07+vec2(uT*.5,uT*.3))*.6+vn(w*.16-vec2(uT*.4,0.))*.4; float sp=pow(clamp(.5+.5*dot(normalize(nn+1e-4),di.xy),0.,1.),9.);
    col+=l.rgb*(sp*.022*(1.-po)+po*(.035+.07*smoothstep(.45,.85,cr))+orl*max(0.,dot(-gp,di.xy))*.40)+uAmb*po*.08;
    /* il sangue: scuro e bagnato */
    float sg=smoothstep(.12,.34,f.r-max(f.g,f.b)*1.7); col=mix(col,col*vec3(.66,.50,.50)+l.rgb*sp*.20,sg);
    /* il pulviscolo: si vede solo in controluce */
    vec2 pv=w*.42+vec2(sin(uT*.21+w.y*.02)*3.,-uT*1.6); float gr=ha(floor(pv)); col+=l.rgb*step(.9972,gr)*smoothstep(.42,.1,length(fract(pv)-.5))*(.35+.35*sin(uT*2.+gr*4000.));
    col+=f*f*smoothstep(.78,1.,max(f.r,max(f.g,f.b)))*.32;
  }
  /* quello che non vedi: piu scuro, piu freddo */
  float V=mix(uScuro,1.,smoothstep(0.,1.,vis)); float g=lum(col); col=mix(mix(vec3(g),col,.55)*vec3(.86,.94,1.1),col,V)*V;
  /* la foschia: si vede solo dentro alla luce */
  vec4 l=lu(w); float ne=smoothstep(.34,.78,fb(w*.0065+vec2(uT*.030,-uT*.017))); col+=(l.rgb*.115+uTinta*.018)*ne*uNebbia*V;
  vec4 s=texture(uSopra,uv); col=col*(1.-s.a)+s.rgb; o=vec4(col,1.);
}`;

  var CHIARO = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=texture(uTex,vUV+vec2(float(i&1)-.5,float(i>>1)-.5)*uPx*2.).rgb; c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.46,.95,l),1.); }`;
  var SFOCA = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=texture(uTex,vUV).rgb*.2042; c+=(texture(uTex,vUV+uPx*1.407).rgb+texture(uTex,vUV-uPx*1.407).rgb)*.304; c+=(texture(uTex,vUV+uPx*3.294).rgb+texture(uTex,vUV-uPx*3.294).rgb)*.094; o=vec4(c,1.); }`;
  var VETRO = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex,uAl,uAl2; uniform vec2 uRis; uniform float uT,uCroma,uColpo,uGelo,uRabbia,uFermo,uBassa,uGlitch;
float ha(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 uv=vUV,q=uv*2.-1.; float se=floor(uT*24.);
  if(uGlitch>.001){ float r=floor(uv.y*(14.+ha(vec2(se,1.))*30.)); float h=ha(vec2(r,se)); if(h>1.-.12-uGlitch*.45) uv.x+=(ha(vec2(r,se+3.))-.5)*(.02+uGlitch*.13); }
  float ab=.0005+uCroma*.0030+uColpo*.0085+uGlitch*.006*step(.5,ha(vec2(se,7.))); vec2 dir=q*ab*(.35+dot(q,q));
  vec3 c=vec3(texture(uTex,uv+dir).r,texture(uTex,uv).g,texture(uTex,uv-dir).b); c+=texture(uAl,uv).rgb*.42+texture(uAl2,uv).rgb*.40;
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(l)*vec3(.80,.95,1.18),uGelo*.82); c*=mix(vec3(1.),vec3(1.,.47,.43),uFermo*.6);
  float bo=smoothstep(.25,1.35,length(q)); c+=vec3(.95,.34,.08)*bo*uRabbia*.30; c=mix(c,vec3(.9,.03,.12),bo*uColpo*.72); c=mix(c,vec3(.52,0.,.05),bo*bo*uBassa*(.30+.22*sin(uT*6.)));
  c=max(c,0.)*1.12; { float m=max(c.r,max(c.g,c.b)); float k=m>.55?(.55+(1.-exp(-(m-.55)*1.45))*.42)/m:1.; c*=k; } c=mix(c,c*c*(3.-2.*c),.30);
  c*=1.-.34*pow(clamp(length(q*vec2(.82,.90)),0.,1.6),3.); c+=(ha(gl_FragCoord.xy+fract(uT)*57.)-.5)*.026; o=vec4(c,1.);
}`;

  function sh(tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('luce: ' + gl.getShaderInfoLog(s));
    return s;
  }
  function prog(fs) {
    var p = gl.createProgram(), u = {}, i, k;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('luce: ' + gl.getProgramInfoLog(p));
    for (i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); }
    return { p: p, u: u };
  }
  function tex(filtro, giro) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, giro ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, giro ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return t;
  }
  function tela(w, h, due) {
    var f = gl.createFramebuffer(), t = [], i; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    for (i = 0; i < (due ? 2 : 1); i++) { t[i] = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t[i], 0); }
    if (due) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    return { t: t[0], t2: t[1], f: f, w: w, h: h };
  }
  function via(r) { if (r) { gl.deleteTexture(r.t); if (r.t2) gl.deleteTexture(r.t2); gl.deleteFramebuffer(r.f); } }
  function lega(n, t, u) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }
  function passa(p, d) { gl.bindFramebuffer(gl.FRAMEBUFFER, d ? d.f : null); gl.viewport(0, 0, d ? d.w : W, d ? d.h : H); gl.useProgram(p.p); }
  function tira() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function carica(t, tela2) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tela2); }

  M.init = function (canvas) {
    if (M.ok) return true;
    if (!canvas || /[?&]luce=0/.test(location.search)) return false;
    try {
      cv = canvas; gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
      if (!gl) return false;
      if (GK.leggero) { LW = 320; LH = 180; }
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      P = { luce: prog(LUCE.replace(/PASSI/g, GK.leggero ? '12' : '20')), sce: prog(SCENA), chi: prog(CHIARO), sfo: prog(SFOCA), vet: prog(VETRO) };
      var n = new Uint8Array(256 * 256 * 4), i, s = 424242; for (i = 0; i < n.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; n[i] = (s >> 16) & 255; }
      T.rum = tex(gl.LINEAR, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, n);
      T.fig = tex(); T.sop = tex(); T.mur = tex(); T.til = tex(gl.NEAREST); T.sdf = tex(); RT.l = tela(LW, LH, true);
      canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); M.ok = false; M.accesa(false); });
      M.ok = true;
    } catch (e) { M.ok = false; gl = null; if (window.console) console.warn(e.message || e); }
    return M.ok;
  };
  M.accesa = function (si) { if (cv) cv.style.display = si && M.ok ? 'block' : 'none'; };
  M.misura = function (w, h) {
    if (!M.ok || (w === W && h === H)) return;
    W = w; H = h; cv.width = w; cv.height = h; ['a', 'b', 'c', 'd', 'e'].forEach(function (k) { via(RT[k]); });
    var q = Math.max(2, w >> 2), r = Math.max(2, h >> 2); RT.a = tela(w, h); RT.b = tela(q, r); RT.c = tela(q, r); RT.d = tela(q >> 2, r >> 2); RT.e = tela(q >> 2, r >> 2);
  };

  // ----------------------------------------- il livello
  var firma = null, LV = null;
  M.livello = function (level) { LV = level; firma = null; level.pareti3d = M.ok; };
  // i muri si ricaricano solo quando si rompono
  M.muri = function (level, terrain) {
    if (!M.ok) return;
    carica(T.mur, terrain.walls.cv);
    var n = level.W * level.H, d = new Uint8Array(n), i; for (i = 0; i < n; i++) d[i] = level.tiles[i] === 1 ? 255 : 0;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, T.til); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, level.W, level.H, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); firma = null;
  };
  // quanto manca al muro piu vicino: due passate, avanti e indietro
  function distanze(level) {
    var k = '', i, j, d = level.doors, p = level.props, x, y;
    for (i = 0; i < d.length; i++) k += d[i].broken || d[i].open > .5 ? 0 : 1;
    for (i = 0; i < p.length; i++) if (p[i].tall) k += p[i].dead ? 0 : 1;
    if (k === firma) return; firma = k;
    var m = TILE / CELLA, w = level.W * m, h = level.H * m, n = w * h, X = new Int16Array(n), Y = new Int16Array(n), out = new Uint8Array(n), LON = 999;
    function pieno(x0, y0, x1, y1) { x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1); for (var b = y0; b <= y1; b++) for (var a = x0; a <= x1; a++) occ[b * w + a] = 1; }
    var occ = new Uint8Array(n), F = [0, 1].map(function () { return new Float32Array(n); });
    for (y = 0; y < level.H; y++) for (x = 0; x < level.W; x++) if (level.tiles[y * level.W + x] === 1) pieno(x * m, y * m, x * m + m - 1, y * m + m - 1);
    for (i = 0; i < d.length; i++) { if (d[i].broken || d[i].open > .5) continue; var s = GK.gen.doorSegment(d[i]), L = Math.max(1, Math.hypot(s.bx - s.ax, s.by - s.ay) / 4); for (j = 0; j <= L; j++) { x = Math.floor((s.ax + (s.bx - s.ax) * j / L) / CELLA); y = Math.floor((s.ay + (s.by - s.ay) * j / L) / CELLA); pieno(x, y, x, y); } }
    for (i = 0; i < p.length; i++) if (p[i].tall && !p[i].dead) pieno((p[i].x - p[i].w / 2) / CELLA + .4, (p[i].y - p[i].h / 2) / CELLA + .4, Math.floor((p[i].x + p[i].w / 2) / CELLA - .4), Math.floor((p[i].y + p[i].h / 2) / CELLA - .4));
    // due volte: quanto manca al muro (da fuori), e quanto manca al vuoto (da dentro)
    [1, 0].forEach(function (cerca, f) {
      for (i = 0; i < n; i++) { X[i] = Y[i] = occ[i] === cerca ? 0 : LON; }
      for (y = 0; y < h; y++) { for (x = 0; x < w; x++) { i = y * w + x; vedi(i, x - 1, y, 1, 0); vedi(i, x, y - 1, 0, 1); vedi(i, x - 1, y - 1, 1, 1); vedi(i, x + 1, y - 1, 1, 1); } for (x = w - 2; x >= 0; x--) vedi(y * w + x, x + 1, y, 1, 0); }
      for (y = h - 1; y >= 0; y--) { for (x = w - 1; x >= 0; x--) { i = y * w + x; vedi(i, x + 1, y, 1, 0); vedi(i, x, y + 1, 0, 1); vedi(i, x + 1, y + 1, 1, 1); vedi(i, x - 1, y + 1, 1, 1); } for (x = 1; x < w; x++) vedi(y * w + x, x - 1, y, 1, 0); }
      for (i = 0; i < n; i++) F[f][i] = Math.sqrt(X[i] * X[i] + Y[i] * Y[i]) * CELLA;
    });
    function vedi(q, a, b, ox, oy) { if (a < 0 || b < 0 || a >= w || b >= h) return; var r = b * w + a, nx = X[r] + ox, ny = Y[r] + oy; if (nx * nx + ny * ny < X[q] * X[q] + Y[q] * Y[q]) { X[q] = nx; Y[q] = ny; } }
    for (i = 0; i < n; i++) out[i] = Math.max(0, Math.min(255, Math.round((occ[i] ? CELLA / 2 - F[1][i] : F[0][i] - CELLA / 2) + 127)));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.sdf); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, out); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }

  // ----------------------------------------- le luci di questo istante
  function metti(x, y, r, col, f, dir, mezzo, sempre) {
    if (f <= .01) return; M.lista.push({ x: x, y: y, r: r, c: typeof col === 'string' ? U.hex2rgb(col) : col, f: f, d: dir, m: mezzo, v: sempre ? 9 : 0 });
  }
  M.raccogli = function (level, world, cam, vista, t) {
    var L = M.lista, i, l, k, p = world.player, buio = level.dark ? .62 : 1; L.length = 0;
    function dentro(x, y, r) { return x > cam.x - r && x < cam.x + vista.w + r && y > cam.y - r && y < cam.y + vista.h + r; }
    if (p && !p.dead) { metti(p.x, p.y, 170, '#cfe4ff', .34, null, 0, true); metti(p.x + Math.cos(p.aim) * 8, p.y + Math.sin(p.aim) * 8, 480, '#dcebff', .86, p.aim, .46, true); }
    for (i = 0; i < world.flashes.length; i++) { l = world.flashes[i]; k = Math.max(0, l.life / l.max); if (dentro(l.x, l.y, l.r)) metti(l.x, l.y, l.r * (1.1 + .5 * k), l.color, k * l.power * 1.7, null, 0, true); }
    if (world.alert && level.alarms) for (i = 0; i < level.alarms.length; i++) { l = level.alarms[i]; if (!dentro(l.x, l.y, 260)) continue; k = t * 3.6 + l.phase; metti(l.x, l.y, 340, '#ff1c30', .55 + .5 * Math.max(0, Math.sin(k)), k * 1.1, .55); metti(l.x, l.y, 110, '#ff2335', .7); }
    /* le guardie hanno la torcia: il fascio e quello che vedono */
    for (i = 0; i < world.enemies.length; i++) { l = world.enemies[i]; if (l.dead || l.dying > 0 || l.boss || l.custom || l.ai || l.vola || l.state === 'sleep' || l.stun > 0 || !l.vision || !dentro(l.x, l.y, l.vision)) continue; k = l.state === 'chase' || l.state === 'attack' ? '#ff5a48' : l.state === 'suspicious' ? '#ffd070' : '#bcd6ff'; metti(l.x + Math.cos(l.aim) * 9, l.y + Math.sin(l.aim) * 9, l.vision * 1.15, k, .62, l.aim, Math.min(1.3, (l.fov || 1) / 2)); }
    for (i = 0; i < level.lights.length; i++) { l = level.lights[i]; if (l.prop && l.prop.dead || !dentro(l.x, l.y, l.r)) continue; k = l.flicker ? 1 - l.flicker * .5 + l.flicker * .5 * (Math.sin(t * 9.1 + l.x * .1) * .5 + Math.sin(t * 23.3 + l.y * .17) * .5) : 1; metti(l.x, l.y, l.r * 1.12, l.color, l.power * k * 1.12 * buio); }
    var cx = cam.x + vista.w / 2, cy = cam.y + vista.h / 2; for (i = 0; i < L.length; i++) { l = L[i]; l.v += l.f * l.r / 300 - Math.max(0, Math.hypot(l.x - cx, l.y - cy) - l.r * .5) / 420; }
    L.sort(function (a, b) { return b.v - a.v; }); var tetto = GK.leggero ? 10 : MAXL; if (L.length > tetto) L.length = tetto;
    return L;
  };

  // le ombre dei corpi: lunghe, lontano dalle due luci piu forti
  M.ombre = function (g, cast) {
    var L = M.lista, i, j, a, l, d, k, m1, m2; g.save();
    for (i = 0; i < cast.length; i++) {
      a = cast[i]; if (a.vola || a.alpha != null && a.alpha < .4) continue; m1 = m2 = null;
      for (j = 0; j < L.length; j++) { l = L[j]; if (l.d != null) continue; d = Math.hypot(l.x - a.x, l.y - a.y); if (d < 14 || d > l.r) continue; k = l.f * (1 - d / l.r); if (!m1 || k > m1.k) { m2 = m1; m1 = { k: k, l: l, d: d }; } else if (!m2 || k > m2.k) m2 = { k: k, l: l, d: d }; }
      [m1, m2].forEach(function (m) {
        if (!m || m.k < .08) return; var an = Math.atan2(a.y - m.l.y, a.x - m.l.x), lu = 26 + m.d / m.l.r * 56, R = Math.min(17, (a.rad || 12) * .86), f = Math.min(.62, m.k * .85);
        g.save(); g.translate(a.x, a.y); g.rotate(an); var gr = g.createLinearGradient(0, 0, lu + R, 0); gr.addColorStop(0, 'rgba(0,0,0,' + f.toFixed(3) + ')'); gr.addColorStop(.3, 'rgba(0,0,0,' + (f * .66).toFixed(3) + ')'); gr.addColorStop(.65, 'rgba(0,0,0,' + (f * .2).toFixed(3) + ')'); gr.addColorStop(.86, 'rgba(0,0,0,' + (f * .03).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(0, -R); g.lineTo(lu, -R * 1.28); g.quadraticCurveTo(lu + R, 0, lu, R * 1.28); g.lineTo(0, R); g.arc(0, 0, R, Math.PI / 2, -Math.PI / 2); g.closePath(); g.fill(); g.restore();
      });
    }
    g.restore();
  };

  // s: { cam, vista, t, ambiente, tinta, tu, scuro, umido, nebbia, alt, croma, colpo, gelo, rabbia, fermo, bassa, glitch }
  M.disegna = function (level, scena, sopra, s) {
    var i, l, u, L = M.lista; M.misura(scena.cv.width, scena.cv.height); distanze(level);
    for (i = 0; i < L.length; i++) { l = L[i]; uL[i * 4] = l.x; uL[i * 4 + 1] = l.y; uL[i * 4 + 2] = l.r; uL[i * 4 + 3] = l.f; uC[i * 3] = l.c.r / 255; uC[i * 3 + 1] = l.c.g / 255; uC[i * 3 + 2] = l.c.b / 255; if (l.d != null) { uD[i * 4] = Math.cos(l.d); uD[i * 4 + 1] = Math.sin(l.d); uD[i * 4 + 2] = Math.cos(Math.min(3, l.m * 1.22)); uD[i * 4 + 3] = Math.cos(l.m * .70); } else uD[i * 4 + 2] = -2; }
    function vista(u2) { gl.uniform2f(u2.uCam, s.cam.x, s.cam.y); gl.uniform2f(u2.uVista, s.vista.w, s.vista.h); gl.uniform2f(u2.uMondo, level.pw, level.ph); }
    u = P.luce.u; passa(P.luce, RT.l); lega(0, T.sdf, u.uSdf); vista(u); gl.uniform1i(u.uNL, L.length); gl.uniform4fv(u.uL, uL); gl.uniform3fv(u.uC, uC); gl.uniform4fv(u.uD, uD); gl.uniform3f(u.uTu, s.tu.x, s.tu.y, 640); tira();
    carica(T.fig, scena.cv); carica(T.sop, sopra.cv);
    u = P.sce.u; passa(P.sce, RT.a); lega(0, T.fig, u.uFig); lega(1, T.sop, u.uSopra); lega(2, T.mur, u.uMuri); lega(3, T.til, u.uTil); lega(4, RT.l.t, u.uLuce); lega(5, RT.l.t2, u.uDir); lega(6, T.rum, u.uN); lega(7, T.sdf, u.uSdf); vista(u);
    gl.uniform1f(u.uT, s.t % 600); gl.uniform1f(u.uAlt, s.alt); gl.uniform1f(u.uScuro, s.scuro); gl.uniform1f(u.uUmido, s.umido); gl.uniform1f(u.uNebbia, s.nebbia); gl.uniform3f(u.uAmb, s.ambiente[0], s.ambiente[1], s.ambiente[2]); gl.uniform3f(u.uTinta, s.tinta[0], s.tinta[1], s.tinta[2]); gl.uniform2f(u.uPx, 1 / W, 1 / H); tira();
    function sfuma(a, b) { passa(P.sfo, b); lega(0, a.t, P.sfo.u.uTex); gl.uniform2f(P.sfo.u.uPx, 1.2 / a.w, 0); tira(); passa(P.sfo, a); lega(0, b.t, P.sfo.u.uTex); gl.uniform2f(P.sfo.u.uPx, 0, 1.2 / b.h); tira(); }
    passa(P.chi, RT.b); lega(0, RT.a.t, P.chi.u.uTex); gl.uniform2f(P.chi.u.uPx, 1 / W, 1 / H); tira(); sfuma(RT.b, RT.c);
    passa(P.sfo, RT.d); lega(0, RT.b.t, P.sfo.u.uTex); gl.uniform2f(P.sfo.u.uPx, 1.5 / RT.b.w, 1.5 / RT.b.h); tira(); sfuma(RT.d, RT.e);
    u = P.vet.u; passa(P.vet, null); lega(0, RT.a.t, u.uTex); lega(1, RT.b.t, u.uAl); lega(2, RT.d.t, u.uAl2); gl.uniform2f(u.uRis, W, H); gl.uniform1f(u.uT, s.t % 600);
    gl.uniform1f(u.uCroma, s.croma); gl.uniform1f(u.uColpo, s.colpo); gl.uniform1f(u.uGelo, s.gelo); gl.uniform1f(u.uRabbia, s.rabbia); gl.uniform1f(u.uFermo, s.fermo); gl.uniform1f(u.uBassa, s.bassa); gl.uniform1f(u.uGlitch, s.glitch); tira(); gl.activeTexture(gl.TEXTURE0);
  };
}(window.GK));
