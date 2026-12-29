/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   IL FONDALE — cielo, luna, mare, sabbia e luce, tutto in GLSL

   Il canvas 2D (#cv) disegna solo le figure, su un foglio trasparente.
   Qui sotto c'è uno shader che fa il resto, e sopra ci incolla il foglio:

     SABBIA    una volta sola: le increspature del vento, le dune, una fila
               di impronte che viene dal mare. Resta in una texture di
               normali, così a ogni fotogramma costa una lettura.
     SCENA     cielo con la luna e le nuvole, mare con la scia della luna,
               battigia che va e viene, sabbia illuminata davvero (fino a
               dodici luci: le lanterne, la donna, la tua), nebbia bassa.
     ALONE     il chiarore attorno alle cose accese: un quarto di schermo.
     VETRO     l'ultima mano: alone, grana, vignetta, un filo di tubo.

   Coordinate: sempre 1600×900, la telecamera scorre in orizzontale. Sul
   telefono se ne vede una finestra (s.fin), anche più alta del mondo.
   Senza WebGL2 SP.Fondale.ok resta falso e beach.js dipinge come prima.
   ============================================================ */
(function (root) {
  "use strict";

  var SP = root.SPIAGGIA || (root.SPIAGGIA = {});
  var F = SP.Fondale = { ok: false, luci: [], orizzonte: 244 };
  var gl = null, cv = null, P = {}, T = {}, RT = {}, W = 0, H = 0, quad = null;
  var MAXL = 12, lp = new Float32Array(MAXL * 4), lc = new Float32Array(MAXL * 3);

  var VS = "#version 300 es\nin vec2 a; out vec2 vUV; void main(){ vUV = a*.5+.5; gl_Position = vec4(a,0.,1.); }";

  var RUMORE = `
uniform sampler2D uN;
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return texture(uN,(i+f+.5)/256.).r; }
float fb(vec2 p){ return .5*vn(p)+.25*vn(p*2.03+7.1)+.125*vn(p*4.1+3.7)+.0625*vn(p*8.3+1.3); }
float ha(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }`;

  /* ── LA SABBIA, una volta sola ─────────────────────────────── */
  var SABBIA = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; ${RUMORE}
uniform vec4 uOrme[48]; uniform int uNO;
float alt(vec2 w){
  float ly=log(max(w.y-200.,20.));
  vec2 q=vec2(w.x*.0052,ly*3.2);
  float piega=fb(q)*2.6+.5*vn(vec2(w.x*.03,ly*14.));
  float fase=6.2832*(ly*19.+piega+w.x*.0011);
  float s=sin(fase); s=.5+.5*s; s=pow(s,1.5);
  float pezze=smoothstep(.36,.62,fb(vec2(w.x*.0026+9.,ly*2.1+4.)));
  float asciutta=smoothstep(330.,420.,w.y);
  float h=s*pezze*asciutta*.62;
  h+=fb(vec2(w.x*.0042+31.,ly*3.6))*2.2;
  h+=(vn(w*vec2(.32,.5))*.10+vn(w*vec2(.75,1.1))*.06)*(.4+.6*asciutta);
  for(int i=0;i<uNO;i++){ vec2 d=w-uOrme[i].xy; d=mat2(cos(uOrme[i].z),-sin(uOrme[i].z),sin(uOrme[i].z),cos(uOrme[i].z))*(d*vec2(1.,1.9));
    float e=length(d/vec2(5.2,9.4)); h-=.85*(1.-smoothstep(.55,1.,e)); h+=.28*smoothstep(.85,1.1,e)*(1.-smoothstep(1.1,1.5,e)); }
  return h;
}
void main(){
  vec2 w=vec2(vUV.x*2600.,300.+vUV.y*600.);
  float a=alt(w), dx=alt(w+vec2(1.4,0.))-a, dy=alt(w+vec2(0.,1.1))-a;
  float mac=fb(vec2(w.x*.003,w.y*.007)+50.);
  o=vec4(clamp(-dx*1.5+.5,0.,1.),clamp(-dy*1.5+.5,0.,1.),mac,clamp(a*.32,0.,1.));
}`;

  /* ── LA SCENA ──────────────────────────────────────────────── */
  var SCENA = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; ${RUMORE}
uniform sampler2D uSab,uDec,uFig;
uniform float uT,uMare,uCam,uFase,uCasa; uniform vec4 uUmore,uFin; uniform float uLunaY; uniform vec3 uTinta;
uniform int uNL; uniform vec4 uL[${MAXL}]; uniform vec3 uLC[${MAXL}];
const float OR=244.;
/* uUmore: x tempo  y salto  z amore  w scudo   ·  uCasa: il tavolo della donna */
vec2 luna(){ return vec2(1236.-uCam*.035,uLunaY); }
vec3 colLuna(){ return mix(mix(vec3(.93,.95,1.),vec3(1.,.62,.72),uUmore.z*.8),vec3(1.,.20,.12),uCasa); }

vec3 disco(vec2 p, vec2 c, float R, out float m){
  vec2 d=(p-c)/R; float r=length(d); m=1.-smoothstep(1.-1.6/R,1.,r); if(r>1.) return vec3(0.);
  vec3 n=vec3(d.x,-d.y,sqrt(max(0.,1.-r*r)));
  vec2 s=d*(1.+.35*r*r);
  float mari=smoothstep(.42,.66,fb(s*2.3+11.)); float cr=vn(s*9.+3.)*.6+vn(s*19.)*.4;
  float al=.98-.42*mari-.20*(cr-.5)*1.6; al*=.62+.38*n.z;
  float a=uFase*3.1416; vec3 L=vec3(sin(a),.12*sin(a),cos(a));
  float lit=smoothstep(-.06,.16,dot(n,L)); vec3 col=colLuna()*al*(.035+lit*1.18);
  /* il quadrante: al tavolo del secondo morto la luna segna le ore, e non ha lancette */
  if(uUmore.x>.01){ float an=atan(d.x,-d.y)/6.2832*12.; float tk=abs(fract(an+.5)-.5); float tacca=(1.-smoothstep(.03,.05,tk*r))*smoothstep(.72,.74,r)*(1.-smoothstep(.88,.9,r)); col*=1.-.85*tacca*uUmore.x; }
  /* il tavolo della donna: la luna la guarda */
  if(uCasa>.01){ vec2 e=d+vec2(.04*sin(uT*.4),0.); float ir=length(e); float pal=abs(d.y)-(.74*sqrt(max(0.,1.-d.x*d.x*.92)))*(.96-.9*pow(max(0.,sin(uT*.31)),60.));
    vec3 oc=mix(vec3(.9,.72,.66),vec3(.62,.05,.02),smoothstep(.62,.56,ir)); oc*=.72+.5*fb(vec2(atan(e.y,e.x)*5.,ir*3.)); oc=mix(vec3(.01),oc,smoothstep(.2,.24,ir)); oc=mix(oc,vec3(.05,.004,.004),smoothstep(-.02,.03,pal)); col=mix(col,oc*1.05,uCasa); }
  return col;
}
vec3 cielo(vec2 p, bool pieno){
  float h=clamp(p.y/OR,0.,1.);
  vec3 c=mix(vec3(.007,.009,.022),vec3(.034,.050,.092),h*h);
  vec3 cl=colLuna(); vec2 lu=luna();
  float buio=1.-.72*uFase*(1.-uCasa);
  c+=(vec3(.055,.075,.12)*pow(h,7.)+uTinta*.085*pow(h,3.5));
  c=mix(c,vec3(.085,.012,.014)*(.25+h*h*1.3),uCasa*.75);
  vec2 dl=(p-lu)*vec2(1.,1.12); float r=length(dl);
  c+=cl*buio*(.20*exp(-r/90.)+.075*exp(-r/330.)+.018*exp(-pow((r-168.)/7.,2.)));
  if(pieno){
    /* le stelle e la via lattea: tremano, e vicino alla luna spariscono */
    vec2 sp=p+vec2(uCam*.012,0.); vec2 g=floor(sp/3.); float s=ha(g); vec2 of=fract(sp/3.)-.5;
    float br=smoothstep(.9925,1.,s); float tw=.6+.4*sin(uT*(1.+3.*ha(g+3.))+s*90.);
    vec2 v=mat2(.95,.31,-.31,.95)*(sp-vec2(560.,96.)); float via=exp(-pow(v.y/54.,2.))*(.35+.9*fb(v*vec2(.006,.016)+2.));
    float lont=smoothstep(60.,330.,r)*(1.-h*.55);
    c+=vec3(.80,.87,1.)*br*tw*lont*(1.-smoothstep(.12,.5,length(of)))*1.1;
    c+=vec3(.105,.10,.15)*via*lont*.62; c+=vec3(.8,.85,1.)*step(.985,ha(floor(sp/1.6)+9.))*via*lont*.22;
    float m; vec3 d=disco(p,lu,62.,m); c=mix(c,d,m);
    if(uUmore.y>.01){ for(int i=1;i<4;i++){ float f=float(i); vec2 l2=lu+vec2(-172.*f,26.*sin(f*2.1+uT*.2)); vec3 d2=disco(p,l2,62.-13.*f,m); c=mix(c,d2*(.62-.13*f)*vec3(.82,.72,1.15),m*uUmore.y); } }
    /* l'aurora dello scudo */
    if(uUmore.w>.01){ float x=p.x*.0031+uCam*.0001; float cu=fb(vec2(x*2.+uT*.03,uT*.05)); float b=p.y/OR; float ten=.32+cu*.52; float a=smoothstep(ten,ten-.42,b)*smoothstep(ten-.62,ten-.12,b); a*=.45+.75*vn(vec2(p.x*.045+cu*22.,uT*.35)); c+=vec3(.10,.62,.36)*a*.55*uUmore.w; }
    /* le nuvole: un piano sopra la testa, con l'orlo d'argento */
    float z=1./(OR+34.-p.y); vec2 q=vec2((p.x-800.+uCam*.05)*z*1.05,150.*z)+vec2(uT*.006,uT*.0035);
    float n=fb(q*2.2), n2=fb(q*2.2+vec2((lu.x-p.x)*z*.16,.12)); float de=smoothstep(.44,.72,n);
    float orlo=clamp((n-n2)*3.2+.32,0.,1.); vec3 nu=mix(vec3(.010,.013,.026),cl*buio*vec3(.36,.41,.54),orlo*(.16+1.25*exp(-r/190.)));
    c=mix(c,nu+c*.10,de*.86*(1.-smoothstep(.93,1.,h)*.5));
    /* una stella cadente, ogni tanto */
    float k0=floor(uT/13.), k=fract(uT/13.)*13.; if(k<.8){ vec2 a=vec2(220.+ha(vec2(k0,1.))*900.,20.+ha(vec2(k0,2.))*90.)+vec2(k*520.,k*150.); vec2 di=normalize(vec2(520.,150.)); vec2 w=p-a; float s2=dot(w,-di); float l=length(w+di*s2); c+=vec3(.9,.95,1.)*exp(-l*l*.6)*smoothstep(150.,0.,s2)*step(0.,s2)*(1.-k/.8); }
  }
  return c;
}
/* fin dove arriva l'acqua, adesso */
float riva(float x){ float on=sin(uMare*.46+vn(vec2(x*.0016,3.))*5.5); return 330.+13.*on+9.*(vn(vec2(x*.011,uMare*.10))-.5)*2.+5.*(vn(vec2(x*.034,uMare*.2+5.))-.5)*2.; }

vec3 mare(vec2 p){
  float dy=p.y-OR; float z=1./(dy+3.5); float x=p.x-800.+uCam*.10;
  vec2 w=vec2(x*z*1.15,58.*z); float cre=smoothstep(0.,60.,dy);
  float a=vn(w*vec2(2.2,5.)+vec2(uMare*.22,uMare*.9)), b=vn(w*vec2(5.6,13.)+vec2(-uMare*.3,uMare*1.5)), c1=vn(vec2(x*.05,dy*.55)+vec2(uMare*.5,uMare*.9));
  float s=(a-.5)*1.1+(b-.5)*.7+(c1-.5)*.55*cre;
  vec2 r=vec2(p.x+s*(16.+dy*.5),OR-dy*1.25-s*34.-6.); vec3 c=cielo(vec2(r.x,clamp(r.y,0.,OR)),false)*.62;
  c+=vec3(.004,.016,.026)*(.5+cre); c*=.70+.55*smoothstep(-.5,.6,s);
  /* la scia della luna, a schegge */
  vec2 lu=luna(); float largo=26.+dy*1.15+20.*vn(vec2(dy*.2,uMare*.3)); float g=exp(-pow((p.x-lu.x)/largo,2.));
  float sch=smoothstep(.56,.80,vn(vec2(x*(.045+.5*z),dy*(.42+3.*z))+vec2(uMare*.35,uMare*1.1))*.6+vn(vec2(x*.13,dy*.9-uMare*2.2))*.4);
  float buio=1.-.85*uFase*(1.-uCasa);
  c+=colLuna()*buio*(g*sch*1.35+g*.075+exp(-pow((p.x-lu.x)/430.,2.))*sch*.055);
  /* le onde lunghe che arrivano */
  float on=log(dy+7.)*4.6-uMare*.17+vn(vec2(x*.004,1.))*1.1; float cr=pow(.5+.5*sin(on*6.2832),9.); c+=vec3(.12,.16,.21)*cr*cre*(.25+.75*vn(vec2(x*.05,dy*.2-uMare)))*(.35+.65*(1.-uCasa));
  float fo=fract(on); c-=vec3(.012,.014,.016)*smoothstep(.18,.0,abs(fo-.62))*cre;
  return max(c,0.);
}
vec3 luci(vec2 w, vec3 n, float lucido, inout float sp){
  vec3 c=vec3(0.);
  for(int i=0;i<uNL;i++){ vec2 d=vec2(uL[i].x-w.x,(uL[i].y-w.y)*1.95); float r2=dot(d,d)/(uL[i].w*uL[i].w); if(r2>9.) continue;
    float at=1./(1.+r2*5.); at*=at*smoothstep(9.,2.,r2)*2.6; vec3 L=normalize(vec3(d.x,d.y/1.95*1.4,uL[i].z)); float nl=max(dot(n,L),0.); c+=uLC[i]*at*(.22+.95*nl);
    vec3 hh=normalize(L+vec3(0.,.55,.83)); sp+=pow(max(dot(n,hh),0.),42.)*at*lucido*dot(uLC[i],vec3(.4)); }
  return c;
}
vec3 sabbia(vec2 p, float rv){
  vec2 w=vec2(p.x+uCam,p.y); vec4 s=texture(uSab,vec2(w.x/2600.,(p.y-300.)/600.));
  float gr=vn(w*vec2(.9,1.3)), g2=ha(floor(w*1.1));
  vec3 n=normalize(vec3((s.xy-.5)*vec2(3.0,3.4)+(gr-.5)*.22,.62));
  vec3 al=mix(vec3(.128,.108,.092),vec3(.30,.262,.215),clamp(s.z*1.25+s.w*.35-.12,0.,1.))*(.82+.24*gr+.12*(g2-.5));
  /* bagnata dove il mare è appena passato */
  float ba=1.-smoothstep(rv-2.,rv+46.,p.y); al*=mix(1.,.44,ba); n=normalize(mix(n,vec3(0.,0.,1.),ba*.72));
  vec2 lu=luna(); float buio=1.-.80*uFase*(1.-uCasa); vec3 L=normalize(vec3((lu.x-p.x)*.00075,-1.,.46)); float nl=max(dot(n,L),0.);
  float lon=smoothstep(960.,330.,p.y);
  vec3 cl=colLuna(); vec3 amb=vec3(.115,.14,.21)+uTinta*.075; amb=mix(amb,vec3(.17,.055,.06),uCasa*.7);
  float sp=0.; vec3 Lu=luci(w,n,.5+ba*2.,sp);
  vec3 dec=al*(amb*(.98+.55*lon)+cl*vec3(.66,.76,1.)*nl*buio*(.62+.66*lon)+Lu);
  vec4 d=texture(uDec,vec2(w.x/2600.,(p.y-300.)/600.)); d.a*=step(p.y,898.); float q=0.; if(d.a>.003) dec=mix(dec,d.rgb*(amb*1.05+cl*buio*vec3(.5,.58,.76)*(.5+.5*lon)+luci(w,vec3(0.,0.,1.),0.,q)*1.25),d.a);
  /* i granelli che brillano */
  float ce=ha(floor(w*.62)); float br=step(.9965,ce)*pow(.5+.5*sin(uT*.7+ce*9000.+uCam*.05),6.); dec+=(cl*buio*.30*(.35+lon)+Lu*.55)*br*(1.-ba);
  dec+=(cl*sp*.0+Lu*0.)+Lu*sp*.16;
  /* lo specchio della battigia */
  if(ba>.003){ vec2 r=vec2(p.x+(gr-.5)*7.,OR-(p.y-OR)*1.12); vec3 ri=cielo(vec2(r.x,clamp(r.y,0.,OR)),false); float g=exp(-pow((p.x-lu.x)/(74.+30.*vn(vec2(p.y*.4,uMare*.4))),2.)); ri+=cl*buio*g*(.20+.34*smoothstep(.45,.8,vn(vec2(w.x*.12,p.y*.6-uMare*.5)))); dec+=ri*ba*.72; }
  return dec;
}
void main(){
  /* la finestra: tutto il mondo al computer, un pezzo sul telefono */
  vec2 p=uFin.xy+vec2(vUV.x,1.-vUV.y)*uFin.zw; vec3 c;
  if(p.y<OR) c=cielo(p,true);
  else{
    float x=p.x+uCam; float rv=riva(x);
    if(p.y<rv+3.){ vec3 m=mare(p); float vel=smoothstep(rv-26.,rv,p.y); vec3 s=vel>0.?sabbia(p,rv+30.):m; c=mix(m,s*.86+m*.22,vel*.86); }
    else c=sabbia(p,rv);
    /* il pizzo della schiuma */
    vec3 sc=colLuna()*vec3(.60,.68,.80)*(1.-.62*uFase*(1.-uCasa)); float e=p.y-rv; float n=vn(vec2(x*.075,p.y*.17+uMare*.22)), n2=vn(vec2(x*.21,p.y*.42-uMare*.3));
    float orlo=exp(-pow(e/2.1,2.)); float pizzo=smoothstep(.10,.0,abs(n-.5)-.012)*smoothstep(-44.,-6.,e)*smoothstep(2.,-3.,e); pizzo=max(pizzo*.65,smoothstep(.62,.72,n2)*smoothstep(-15.,-2.,e)*smoothstep(1.,-1.,e)*.8);
    c+=sc*(orlo*(.42+.5*n2)+pizzo*.42);
    float r2=riva(x+40.)-26.-9.*sin(uMare*.3+x*.003); c+=sc*exp(-pow((p.y-r2)/1.5,2.))*.22*n2;
    /* l'orizzonte: foschia */
    float fo=exp(-abs(p.y-OR)/11.); c=mix(c,vec3(.075,.098,.15)*(1.-.55*uFase)+uTinta*.07+colLuna()*.12*exp(-pow((p.x-luna().x)/280.,2.)),fo*.55*(1.-uCasa*.5));
  }
  float neb=0.; vec3 nc=vec3(0.);
  if(p.y>OR-60.){ vec2 w=vec2(p.x+uCam,p.y); float f=fb(vec2(w.x*.0030+uT*.020,p.y*.0105-uT*.012)); neb=smoothstep(.40,.78,f)*smoothstep(OR-60.,350.,p.y)*(1.-.55*smoothstep(520.,900.,p.y)); float q=0.; nc=vec3(.095,.115,.165)*(1.-.5*uFase)+uTinta*.055+luci(w,vec3(0.,0.,1.),0.,q)*.13; nc=mix(nc,nc*vec3(1.4,.5,.5),uCasa*.6); }
  c=mix(c,nc,neb*.34);
  c*=1.-.90*smoothstep(872.,1150.,p.y);   /* oltre il mondo la sabbia finisce nel buio */
  vec4 fg=texture(uFig,vec2(vUV.x,1.-vUV.y)); c=c*(1.-fg.a)+fg.rgb;
  c=mix(c,nc*1.15,neb*.16*smoothstep(300.,420.,p.y));
  o=vec4(c,1.);
}`;

  var CHIARO = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(float(i&1)-.5,float(i>>1)-.5)*uPx*2.; c+=texture(uTex,vUV+d).rgb; } c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.34,.86,l),1.); }`;
  var SFOCA = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c=texture(uTex,vUV).rgb*.2042; c+=(texture(uTex,vUV+uPx*1.407).rgb+texture(uTex,vUV-uPx*1.407).rgb)*.304; c+=(texture(uTex,vUV+uPx*3.294).rgb+texture(uTex,vUV-uPx*3.294).rgb)*.094; o=vec4(c,1.); }`;
  var VETRO = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex,uAl,uAl2; uniform vec2 uRis; uniform float uT,uGelo,uSalto,uFerita,uBuio; uniform vec2 uCentro;
float ha(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 q=vUV*2.-1.; vec2 uv=(q*(1.+.010*dot(q.yx,q.yx)))*.5+.5; vec2 am=step(vec2(0.),uv)*step(uv,vec2(1.));
  /* il salto: per dieci secondi l'aria attorno a te fa le onde */
  if(uSalto>.005){ vec2 d=(uv-uCentro)*vec2(uRis.x/uRis.y,1.); float r=length(d); uv+=normalize(d+1e-4)*sin(r*46.-uT*7.)*.0032*uSalto*exp(-r*3.2); }
  float ab=.0003+.0009*dot(q,q)*.5+.0035*uSalto*dot(q,q)+.004*uFerita; vec2 dir=q*ab;
  vec3 c=vec3(texture(uTex,uv+dir).r,texture(uTex,uv).g,texture(uTex,uv-dir).b);
  c+=texture(uAl,uv).rgb*.55+texture(uAl2,uv).rgb*.62;
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(l),vec3(.62,.86,1.15)*l,.75),uGelo*.62); c=mix(c,c*vec3(1.5,.42,.38)+vec3(.05,0.,0.),uFerita*.55);
  c=c*1.16; c=c/(1.+max(c-.72,0.)*.55); c=mix(c,c*c*(3.-2.*c),.22);
  float vg=1.-.52*pow(clamp(length(q*vec2(.80,.92)),0.,1.6),3.2); c*=max(vg,0.);
  c*=.985+.015*sin(vUV.y*uRis.y*3.14159); c+=(ha(gl_FragCoord.xy+fract(uT)*61.)-.5)*.020; c*=1.-uBuio;
  o=vec4(c*am.x*am.y,1.);
}`;

  function sh(tipo, src) {
    var s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("fondale: " + gl.getShaderInfoLog(s));
    return s;
  }
  function prog(fs) {
    var p = gl.createProgram(), u = {}, i, n, k;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("fondale: " + gl.getProgramInfoLog(p));
    n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (i = 0; i < n; i++) { k = gl.getActiveUniform(p, i).name; u[k.replace("[0]", "")] = gl.getUniformLocation(p, k); }
    return { p: p, u: u };
  }
  function tex(w, h, dati, filtro, avvolge) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, dati || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, avvolge ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, avvolge ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return t;
  }
  function tela(w, h) {
    var t = tex(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t: t, f: f, w: w, h: h };
  }
  function via(r) { if (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); } }
  function lega(n, t, dove) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); if (dove) gl.uniform1i(dove, n); }
  function passa(pr, dest) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.f : null); gl.viewport(0, 0, dest ? dest.w : W, dest ? dest.h : H); gl.useProgram(pr.p);
  }
  function tira() { gl.drawArrays(gl.TRIANGLES, 0, 3); }

  function inforna() {
    var n = new Uint8Array(256 * 256 * 4), i, s = 1234567, orme = new Float32Array(48 * 4), k = 0, x, y, a;
    for (i = 0; i < n.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; n[i] = (s >> 16) & 255; }
    T.rum = tex(256, 256, n, gl.LINEAR, true);
    /* le impronte: qualcuno è uscito dal mare, ha camminato, e a un certo punto basta */
    x = 1108; y = 352; a = .30;
    for (i = 0; i < 27; i++) { orme[k++] = x + (i % 2 ? 7 : -7); orme[k++] = y + (i % 2 ? 2 : -2); orme[k++] = a; orme[k++] = 1; x -= Math.sin(a) * (13 + i * .55); y += 9 + i * .52; a += Math.sin(i * .5) * .07; }
    for (i = 0; i < 14; i++) { orme[k++] = 2096 + i * 21; orme[k++] = 640 + (i % 2 ? 7 : -4) + i * 4; orme[k++] = -1.32; orme[k++] = 1; }
    var r = tela(2600, 600); passa(P.sab, r); lega(0, T.rum, P.sab.u.uN); gl.uniform4fv(P.sab.u.uOrme, orme); gl.uniform1i(P.sab.u.uNO, k / 4); tira();
    T.sab = r.t; gl.bindTexture(gl.TEXTURE_2D, T.sab); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  }

  /* i relitti sulla sabbia: un foglio 2600×600 disegnato da beach.js */
  F.relitti = function (foglio) {
    if (!gl) return;
    T.dec = T.dec || tex(); gl.bindTexture(gl.TEXTURE_2D, T.dec); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, foglio);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  };

  F.init = function (canvas, foglio) {
    if (F.ok) return true;
    if (!canvas || !canvas.getContext || /[?&]vetro=0/.test(String((root.location && root.location.search) || ""))) return false;
    try {
      cv = canvas; gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
      if (!gl) return false;
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      P = { sab: prog(SABBIA), sce: prog(SCENA), chi: prog(CHIARO), sfo: prog(SFOCA), vet: prog(VETRO) };
      inforna(); T.fig = tex(); F.relitti(foglio);
      canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); F.ok = false; if (root.document.body) root.document.body.classList.remove("vetro"); if (F.perso) F.perso(); });
      F.ok = true;
    } catch (e) { gl = null; F.ok = false; if (root.console) console.warn(e.message || e); }
    return F.ok;
  };

  F.misura = function (w, h) {
    if (!F.ok || (w === W && h === H)) return;
    W = w; H = h; cv.width = w; cv.height = h; via(RT.a); via(RT.b); via(RT.c); via(RT.d); via(RT.e);
    var q = Math.max(2, w >> 2), r = Math.max(2, h >> 2);
    RT.a = tela(w, h); RT.b = tela(q, r); RT.c = tela(q, r); RT.d = tela(q >> 2 || 1, r >> 2 || 1); RT.e = tela(q >> 2 || 1, r >> 2 || 1);
  };

  function sfuma(da, a, b, px) {
    passa(P.sfo, b); lega(0, da.t, P.sfo.u.uTex); gl.uniform2f(P.sfo.u.uPx, px / da.w, 0); tira();
    passa(P.sfo, a); lega(0, b.t, P.sfo.u.uTex); gl.uniform2f(P.sfo.u.uPx, 0, px / b.h); tira();
  }

  /* s: { t, mare, cam, fase, umore:[tempo,salto,amore,scudo], casa, tinta:[r,g,b],
          gelo, salto, ferita, buio, centro:[x,y] } */
  F.disegna = function (s, figure) {
    if (!F.ok) return;
    F.misura(figure.width, figure.height);
    var i, l, n = Math.min(MAXL, F.luci.length), u = P.sce.u;
    for (i = 0; i < n; i++) { l = F.luci[i]; lp[i * 4] = l.x; lp[i * 4 + 1] = l.y; lp[i * 4 + 2] = l.h || 60; lp[i * 4 + 3] = l.r; lc[i * 3] = l.c[0] * l.f; lc[i * 3 + 1] = l.c[1] * l.f; lc[i * 3 + 2] = l.c[2] * l.f; }
    gl.bindTexture(gl.TEXTURE_2D, T.fig); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, figure);
    passa(P.sce, RT.a); lega(0, T.rum, u.uN); lega(1, T.sab, u.uSab); lega(2, T.dec, u.uDec); lega(3, T.fig, u.uFig);
    gl.uniform1f(u.uT, s.t % 3600); gl.uniform1f(u.uMare, s.mare % 3600); gl.uniform1f(u.uCam, s.cam); gl.uniform1f(u.uFase, s.fase || 0); gl.uniform1f(u.uCasa, s.casa || 0);
    gl.uniform4f(u.uUmore, s.umore[0], s.umore[1], s.umore[2], s.umore[3]); gl.uniform3f(u.uTinta, s.tinta[0], s.tinta[1], s.tinta[2]);
    var W0 = s.fin || { x: 0, y: 0, w: 1600, h: 900 }; gl.uniform4f(u.uFin, W0.x, W0.y, W0.w, W0.h);
    gl.uniform1f(u.uLunaY, W0.h > 900 ? 172 : 112);   /* in verticale sta bassa sul mare: in alto c'è il tempo */
    gl.uniform1i(u.uNL, n); gl.uniform4fv(u.uL, lp); gl.uniform3fv(u.uLC, lc); tira();
    gl.activeTexture(gl.TEXTURE0);
    passa(P.chi, RT.b); lega(0, RT.a.t, P.chi.u.uTex); gl.uniform2f(P.chi.u.uPx, 1 / W, 1 / H); tira();
    sfuma(RT.b, RT.b, RT.c, 1); passa(P.sfo, RT.d); lega(0, RT.b.t, P.sfo.u.uTex); gl.uniform2f(P.sfo.u.uPx, 1.5 / RT.b.w, 1.5 / RT.b.h); tira(); sfuma(RT.d, RT.d, RT.e, 1.3);
    u = P.vet.u; passa(P.vet, null); lega(0, RT.a.t, u.uTex); lega(1, RT.b.t, u.uAl); lega(2, RT.d.t, u.uAl2);
    gl.uniform2f(u.uRis, W, H); gl.uniform1f(u.uT, s.t % 600); gl.uniform1f(u.uGelo, s.gelo || 0); gl.uniform1f(u.uSalto, s.salto || 0); gl.uniform1f(u.uFerita, s.ferita || 0); gl.uniform1f(u.uBuio, s.buio || 0);
    gl.uniform2f(u.uCentro, s.centro ? (s.centro[0] - W0.x) / W0.w : .5, s.centro ? 1 - (s.centro[1] - W0.y) / W0.h : .5); tira(); gl.activeTexture(gl.TEXTURE0);
  };
})(window);
