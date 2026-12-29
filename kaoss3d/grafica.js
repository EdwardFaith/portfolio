/* =========================================================
   LA GRAFICA MIGLIORE — gli shader che ti offre il fattorino (fattorino.js), o si
   accendono dal menu. Un passaggio solo, subito dopo che la stanza e' disegnata:
     · la nebbia bassa: sta per terra, si muove, passa davanti e dietro alle cose e
       prende il colore delle luci che ha vicino
     · gli aloni veri: ogni lampada accesa illumina l'aria che ha intorno, e chi le
       passa davanti li copre
     · la luce che rimbalza: un neon rosso tinge il muro e il pavimento accanto
     · le ombre d'ambiente: gli angoli, sotto i mobili, dove le cose si toccano
       (due raggi: uno corto per i dettagli, uno lungo per la stanza)
     · il pavimento bagnato: riflette davvero quello che ci sta sopra, a pozze
     · i colori da pellicola: neri piu' profondi, luci calde, ombre fredde (TINTE)
   Quando si accende passa una riga luminosa da sinistra a destra (svela): di qua com'e'
   adesso, di la' com'era.
   Livelli: 2 tutto · 1 senza riflessi (telefoni, computer deboli) · 0 senza ombre
   d'ambiente (restano nebbia, aloni, rimbalzo e colori). Se le immagini rallentano
   main.js scende di un livello da solo, ma NON la spegne mai: se l'hai chiesta, si vede.
   Quanto di ogni cosa, stanza per stanza: ZONE.
   Non tocca il Fanciullo, che si disegna da se' (cartone/tratto.js).
   ========================================================= */
import * as T from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/* ombra: quanto scuriscono gli angoli · acqua: quanto riflette per terra · pozze: 0 lucido uguale, 1 solo le pozze · aria: quanto si spande la luce · densa: quanto presto · largo: quanto sono grandi le cose (fuori, le ombre arrivano da piu' lontano) */
const ZONE = {
  corridoio: { ombra: .95, acqua: .85, pozze: .75, aria: .58, densa: .045, largo: 2 }, fuori: { ombra: .9, acqua: .7, pozze: .9, aria: .51, densa: .022, largo: 2.4 }, gioco2: { ombra: 1, acqua: .62, pozze: .30, aria: .65, densa: .085 }, gioco3: { ombra: .8, acqua: .6, pozze: 0, aria: .51, densa: .05 },
  hotel: { ombra: 1, acqua: .55, pozze: 0, aria: .44, densa: .05 }, metro: { ombra: 1, acqua: .75, pozze: .45, aria: .42, densa: .06 }, mostra: { ombra: 1, acqua: .6, pozze: .6, aria: .58, densa: .06 }, cinema: { ombra: 1, acqua: .10, pozze: 0, aria: .45, densa: .06 }, cucina: { ombra: 1, acqua: .32, pozze: .2, aria: .41, densa: .07 },
  cameretta: { ombra: 1, acqua: .06, pozze: 0, aria: .41, densa: .07 }, sala: { ombra: 1, acqua: .22, pozze: 0, aria: .44, densa: .07 }, live: { ombra: 1, acqua: .30, pozze: 0, aria: .58, densa: .07 }, ascensore: { ombra: 1, acqua: .35, pozze: 0, aria: .34, densa: .1 }
};
/* nebbia: quanta · alta: fin dove sale (metri) · alone: quanto si accende l'aria attorno alle lampade · rimb: quanto rimbalza la luce · colore: di che colore e' la nebbia al buio
   freddo / caldo: la tinta delle ombre e quella delle luci · forza: quanto contrasto */
const ARIA = {
  corridoio: { nebbia: .19, alta: .62, alone: 1.2, rimb: 1.0, colore: 0x4a2c38, freddo: 0xd0d6ff, caldo: 0xffd2a0, forza: 1.26 }, fuori: { nebbia: .11, alta: .95, alone: 1.2, rimb: 1.1, colore: 0x2a3a50, freddo: 0xb0ccff, caldo: 0xffd0a0, forza: 1.24 },
  gioco2: { nebbia: .16, alta: .55, alone: 1.0, rimb: 1.0, colore: 0x2c5a48, freddo: 0xb8f0dc, caldo: 0xfff0c4, forza: 1.12 }, gioco3: { nebbia: .15, alta: .55, alone: .8, rimb: .8, colore: 0x3a1f48, freddo: 0xa0a0ff, caldo: 0xffd0e0, forza: 1.20 },
  hotel: { nebbia: .08, alta: .8, alone: .95, rimb: .9, colore: 0x3a1a18, freddo: 0x9ab0ff, caldo: 0xffd0a0, forza: 1.22 }, metro: { nebbia: .17, alta: .55, alone: .42, rimb: .7, colore: 0x24343a, freddo: 0x90d0ff, caldo: 0xffe6b8, forza: 1.14 },
  mostra: { nebbia: .17, alta: .65, alone: 1.1, rimb: .8, colore: 0x484438, freddo: 0x9cc4ff, caldo: 0xffdcb0, forza: 1.12 }, cinema: { nebbia: .09, alta: .7, alone: .9, rimb: 1.5, colore: 0x2c1418, freddo: 0x98a8ff, caldo: 0xffc890, forza: 1.02 },
  cucina: { nebbia: .025, alta: .7, alone: .9, rimb: .7, colore: 0x2c2620, freddo: 0xa8c4ff, caldo: 0xffdcae, forza: 1.12 }, cameretta: { nebbia: .035, alta: .6, alone: 1.0, rimb: .9, colore: 0x20243c, freddo: 0x98a8ff, caldo: 0xffd8b0, forza: 1.12 },
  sala: { nebbia: .035, alta: .8, alone: 1.0, rimb: .9, colore: 0x2c1616, freddo: 0x9cacff, caldo: 0xffcf98, forza: 1.12 }, live: { nebbia: .12, alta: .5, alone: 1.0, rimb: .8, colore: 0x24281e, freddo: 0x9cd0ff, caldo: 0xffe0a8, forza: 1.12 }, ascensore: { nebbia: .03, alta: .6, alone: .8, rimb: .7, colore: 0x24221c, freddo: 0xa0c0ff, caldo: 0xffe0b0, forza: 1.12 }
};
const NL = 10, QV = new T.Vector3(), lineare = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); };   // quante lampade per volta
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COMUNE = `precision highp float;varying vec2 u;uniform sampler2D tC,tD;uniform vec4 cam;uniform vec2 px;uniform float t;
  float lin(float d){return cam.x*cam.y/(cam.y-d*(cam.y-cam.x));}
  float zz(vec2 p){return lin(texture2D(tD,p).r);}
  vec3 pos(vec2 p,float z){return vec3((p*2.-1.)*cam.zw*z,-z);}
  vec3 pos(vec2 p){return pos(p,zz(p));}
  vec2 schermo(vec3 v){return v.xy/(-v.z*cam.zw)*.5+.5;}
  vec2 cen(vec2 p){return (floor(p/px)+.5)*px;}   /* al centro del pixel vero: le immagini piccole cadono a cavallo di due, e uscivano righe */
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 nor(vec2 p,vec3 P){vec3 a=pos(p+vec2(px.x,0.))-P,b=P-pos(p-vec2(px.x,0.)),c=pos(p+vec2(0.,px.y))-P,d=P-pos(p-vec2(0.,px.y));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}`;
const mat = (fs, un, def = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: COMUNE + fs, uniforms: un, defines: def, depthTest: false, depthWrite: false, toneMapped: false });
const v = x => ({ value: x });

export class Grafica extends Pass {
  constructor(camera, { debole = false, scena = null } = {}) {
    super(); this.camera = camera; this.debole = debole; this.liv = debole ? 1 : 2; this.needsSwap = true; this.chiave = 0; this.Z = { ...ZONE.sala, largo: 1 }; this.scena = scena; this.lampade = []; this.lampT = 0; this.suoloY = 0; this.tira = 2; this.subito = true;
    const H = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, rt = () => new T.WebGLRenderTarget(1, 1, H);
    this.ao = [rt(), rt()]; this.ri = rt(); this.ar = rt(); this.lu = [rt(), rt(), rt(), rt(), rt()]; this.su = [rt(), rt(), rt(), rt()];
    const U = this.U = { tC: v(null), tD: v(null), cam: v(new T.Vector4()), px: v(new T.Vector2()), t: v(0) };
    this.mAO = mat(`uniform float lungo,largo;void main(){vec2 c0=cen(u);float z=zz(c0);if(z>90.){gl_FragColor=vec4(1.,z,0.,1.);return;}vec3 P=pos(c0,z),N=nor(c0,P);float g=ign(gl_FragCoord.xy+5.588*mod(floor(t*60.),64.)*0.),so=0.,sw=0.;
      for(int k=0;k<GIRI;k++){float R=(k==0?.42:1.7)*largo,rs=min(R/(z*cam.w)*.5,.22),s=0.;for(int i=0;i<N_;i++){float f=(float(i)+.5+.5*g)/float(N_),a=(float(i)*2.399963+g*6.2832+float(k)*1.1);vec2 q=u+vec2(cos(a)*cam.w/cam.z,sin(a))*rs*sqrt(f)*f;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;vec3 V=pos(q)-P;float l2=dot(V,V),h=dot(V,N)/sqrt(l2+1e-5);s+=max(0.,h-.10)*max(0.,1.-l2/(R*R));}
        so+=s/float(N_)*(k==0?3.4:lungo);}
      gl_FragColor=vec4(pow(clamp(1.-so,0.,1.),1.25),z,0.,1.);}`, { ...U, lungo: v(3.3), largo: v(1) }, { N_: debole ? 7 : 10, GIRI: debole ? 1 : 2 });
    this.mSf = mat(`uniform sampler2D tA;uniform vec2 dir;void main(){vec2 c=texture2D(tA,u).rg;float s=c.r*.30,w=.30;for(int i=1;i<4;i++){float p=.26-.055*float(i);for(int k=-1;k<2;k+=2){vec2 q=texture2D(tA,u+dir*float(i*k)*1.35).rg;float e=p*exp(-abs(q.g-c.g)/(.05+c.g*.03)*1.6);s+=q.r*e;w+=e;}}gl_FragColor=vec4(s/w,c.g,0.,1.);}`, { ...U, tA: v(null), dir: v(new T.Vector2()) });
    /* i riflessi: solo su quello che guarda in su. Il raggio cammina nell'immagine e si ferma dove trova qualcosa */
    this.mRi = mat(`uniform mat4 vm,wm;uniform vec2 forza;uniform sampler2D tL;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){gl_FragColor=vec4(0.);vec2 c0=cen(u);float z=zz(c0);if(z>32.||z<.75)return;vec3 P=pos(c0,z),N=nor(c0,P),su=normalize((vm*vec4(0.,1.,0.,0.)).xyz);float pi=dot(N,su);if(pi<.93)return;
        vec3 W=(wm*vec4(P,1.)).xyz;float po=smoothstep(.44,.60,vn(W.xz*.42)*.65+vn(W.xz*1.3)*.35),bagna=mix(1.,.10+.90*po,forza.y);vec3 V=normalize(P);
        vec2 on=vec2(vn(W.xz*7.+t*.12),vn(W.xz*7.+9.-t*.1))-.5;vec3 M=normalize(su+(vm*vec4(on.x,0.,on.y,0.)).xyz*mix(.030,.012,po)),D=reflect(V,M);float F=.17+.83*pow(1.-max(0.,dot(-V,M)),3.2);
        float g=ign(gl_FragCoord.xy),l=.10+.12*g*z*.1,passo=.10+z*.018;vec3 Q;vec2 q;float hit=0.,pr=0.;for(int i=0;i<26;i++){Q=P+D*l;if(Q.z>-.05)break;q=schermo(Q);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;float s=zz(q),d=-Q.z-s;if(d>0.&&d<passo*1.6+.10&&s>.8){hit=1.;break;}pr=l;l+=passo;passo*=1.17;}
        vec3 c;float a;vec2 b=vec2(u.x,min(.98,u.y));if(hit>.5){float A=pr,B=l;for(int i=0;i<5;i++){float m=(A+B)*.5;Q=P+D*m;q=schermo(Q);if(-Q.z>zz(q))B=m;else A=m;}q=schermo(P+D*B);vec2 e=smoothstep(vec2(0.),vec2(.09),q)*(1.-smoothstep(vec2(.91),vec2(1.),q));c=mix(texture2D(tC,q).rgb,texture2D(tL,q).rgb,clamp(B*.10,.10,.75));a=e.x*e.y*(1.-smoothstep(5.,16.,B)*.7);}
        else{q=clamp(schermo(P+D*max(pr,.5)),.02,.98);c=texture2D(tL,q).rgb*.55;a=.55;}
        gl_FragColor=vec4(min(c,vec3(6.)),a*F*bagna*forza.x*smoothstep(32.,18.,z)*smoothstep(.93,.985,pi));}`, { ...U, vm: v(camera.matrixWorldInverse), wm: v(camera.matrixWorld), forza: v(new T.Vector2()), tL: v(null) });
    /* l'aria: la nebbia per terra (il raggio la attraversa a passi, fino a quello che c'e' davvero) e l'alone di ogni lampada (un integrale, senza passi) */
    this.A = { nebbia: 0, alta: 1, alone: 0, rimb: 0, forza: 1, colore: new T.Vector3(), freddo: new T.Vector3(1, 1, 1), caldo: new T.Vector3(1, 1, 1) };
    this.mAr = mat(`uniform mat4 wm;uniform sampler2D tW;uniform float suolo,nebbia,alta,alone,lim;uniform vec3 colore;uniform vec4 lp[NL];uniform vec3 lc[NL];uniform int nl;
      float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float tm=t;vec2 c0=cen(u);float z=zz(c0),D=min(z,lim);vec3 v=pos(u,1.);float len=length(v);vec3 rd=v/len,o=wm[3].xyz,di=mat3(wm)*v;float g=ign(gl_FragCoord.xy),Tr=1.,t0=.35;vec3 S=vec3(0.),am=texture2D(tW,u).rgb;
        for(int i=0;i<PASSI;i++){float t1=.35+(D-.35)*pow((float(i)+1.)/float(PASSI),1.7),tq=mix(t0,t1,g);if(t1<=t0)break;vec3 w=o+di*tq;float h=w.y-suolo,d=0.;if(h<alta*4.5){float n=vn(vec3(w.xz*.42+vec2(tm*.10,tm*.06),h*.6+tm*.05).xzy)*.65+vn(vec3(w.xz*1.25-vec2(tm*.17,-tm*.08),h*1.3).xzy)*.35;d=nebbia*exp(-max(h,0.)/alta)*smoothstep(1.,.45,tq/lim)*smoothstep(.34,.72,n)*2.4;}
          float a=1.-exp(-d*(t1-t0)*len);S+=Tr*a*(colore*1.15+min(am,vec3(1.2))*1.05);Tr*=1.-a;t0=t1;}
        float L=D*len;for(int i=0;i<NL;i++){if(i>=nl)break;vec3 q=-lp[i].xyz;float b=dot(rd,q),c=dot(q,q),s=1./sqrt(max(c-b*b,.012));float h2=max(c-b*b,0.);S+=lc[i]*s*(atan((L+b)*s)-atan(b*s))*alone*(exp(-h2*lp[i].w)+.16*exp(-h2*lp[i].w*.12));}
        if(any(isnan(S))||any(isinf(S)))S=vec3(0.);gl_FragColor=vec4(min(S,vec3(8.)),Tr);}`, { ...U, wm: v(camera.matrixWorld), tW: v(null), suolo: v(0), nebbia: v(0), alta: v(1), alone: v(0), lim: v(14), colore: v(this.A.colore), lp: v(Array.from({ length: NL }, () => new T.Vector4())), lc: v(Array.from({ length: NL }, () => new T.Vector3())), nl: v(0) }, { NL, PASSI: debole ? 7 : 12 });
    this.mGiu = mat('uniform sampler2D tA;uniform vec2 pa;uniform float primo;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,i==1||i==3?-1.:1.);vec3 c=min(max(texture2D(tA,u+o*pa).rgb,0.),vec3(24.));if(primo>.5){c=min(c.r,c.b)-c.g>.25&&c.g<.5*min(c.r,c.b)?vec3(0.):c;}float k=(i==0?4.:1.)/(1.+(primo>.5?max(c.r,max(c.g,c.b)):0.));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}', { ...U, tA: v(null), pa: v(new T.Vector2()), primo: v(0) });
    this.mSu = mat('uniform sampler2D tA,tB;uniform vec2 pa;uniform float k;void main(){vec3 s=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;s+=texture2D(tA,u+vec2(cos(a),sin(a))*pa).rgb*(i%2==0?1.:2.);}gl_FragColor=vec4(mix(texture2D(tB,u).rgb,s/12.,k),1.);}', { ...U, tA: v(null), tB: v(null), pa: v(new T.Vector2()), k: v(.68) });
    this.mFin = mat(`uniform sampler2D tA,tR,tL,tN,tW,tM;uniform vec4 q;uniform float chiave,rifl,ombre,rimb,forza,tira;uniform vec2 pr,pm;uniform vec3 freddo,caldo;void main(){vec4 p=texture2D(tC,u);vec3 c=max(p.rgb,0.);if(any(isnan(p))||any(isinf(p)))c=vec3(0.);float m=min(c.r,c.b);if(chiave>.5&&m-c.g>.2&&c.g<.6*m){gl_FragColor=p;return;}
      float riga=u.x+.05*(u.y-.5)-tira;if(riga>0.){gl_FragColor=vec4(p.rgb+vec3(.55,1.,.8)*exp(-riga*90.)*.8,p.a);return;}   /* la riga che svela: di la' com'era prima */
      float z=zz(u),y=dot(c,vec3(.2126,.7152,.0722)),vic=smoothstep(.45,1.1,z),lont=smoothstep(70.,260.,z);
      /* le ombre: non spengono le lampade; e in ombra resta un po' del colore della stanza */
      vec3 L=texture2D(tL,u).rgb,l1=texture2D(tN,u).rgb,W=texture2D(tW,u).rgb;float ao=ombre>.5?mix(1.,texture2D(tA,u).r,q.x*vic*(1.-smoothstep(.9,2.6,y))):1.;vec3 al=clamp(c/(y+.06)*.35,0.,.9),a3=max(vec3(ao),((ao*(2.04*al-.332)+(-4.795*al+.642))*ao+(2.755*al+.690))*ao);vec3 b=c*a3;
      /* la luce che rimbalza: quella che c'e' intorno, col colore della cosa su cui cade */
      b+=(al*1.1+.015)*min(W*.45+L*.55,vec3(1.4))*rimb*ao*vic*(1.-lont)*(1.-smoothstep(.4,1.4,y));
      if(rifl>.5){vec4 r=texture2D(tR,u);vec4 r2=(texture2D(tR,u+vec2(pr.x,0.))+texture2D(tR,u-vec2(pr.x,0.))+texture2D(tR,u+vec2(0.,pr.y*2.))+texture2D(tR,u-vec2(0.,pr.y*2.)))*.25;r=mix(r,r2,.6);b=b*(1.-r.a*.55)+r.rgb*r.a;}
      b+=(c-l1)*.18*vic*smoothstep(0.,.05,y);b=max(b,c*.10);
      float n=(1.-exp(-z*q.w))*vic*mix(1.,.30,lont);   /* il cielo resta nitido */b=b*(1.-.16*n)+L*L/(L+.35)*q.z*n;
      /* i colori da pellicola: contrasto attorno al grigio, le ombre verso il freddo, le luci verso il caldo */
      float yy=max(1e-4,dot(b,vec3(.2126,.7152,.0722))),y2=.16*pow(yy/.16,forza);b*=mix(1.,y2/yy,vic);b=max(vec3(0.),mix(vec3(dot(b,vec3(.2126,.7152,.0722))),b,1.24));float lu=smoothstep(.015,.55,yy);b*=mix(vec3(1.),mix(freddo,caldo,lu)/dot(mix(freddo,caldo,lu),vec3(.2126,.7152,.0722)),.32*vic);
      /* la nebbia e gli aloni stanno davanti a tutto quello che c'e' dietro */
      vec4 a=(texture2D(tM,u+pm*vec2(.5,.5))+texture2D(tM,u+pm*vec2(-1.,.5))+texture2D(tM,u+pm*vec2(.5,-1.))+texture2D(tM,u+pm*vec2(-1.,-1.)))*.25;b=b*mix(1.,a.a,vic)+a.rgb*vic;
      vec2 e=u-.5;b*=1.-dot(e,e)*.62;gl_FragColor=vec4(b,p.a);}`, { ...U, tA: v(null), tR: v(null), tL: v(null), tN: v(null), tW: v(null), tM: v(null), q: v(new T.Vector4()), chiave: v(0), rifl: v(1), ombre: v(1), rimb: v(0), forza: v(1), tira: v(2), pr: v(new T.Vector2()), pm: v(new T.Vector2()), freddo: v(this.A.freddo), caldo: v(this.A.caldo) });
    this.fq = new FullScreenQuad(this.mFin); this.W = this.H = 1;
  }
  zona(z, suolo, aloni) { this.aloni = aloni || null; this.meta = ZONE[z] || ZONE.sala; const a = ARIA[z] || ARIA.sala; this.metaA = { ...a, colore: lineare(a.colore), freddo: lineare(a.freddo), caldo: lineare(a.caldo) }; if (suolo != null) this.suoloY = suolo; this.lampT = 0; }
  /* la riga che passa sullo schermo: a sinistra la grafica nuova, a destra com'era. Se no non ci si accorge */
  svela(secondi = 2.6) { this.tira = -.08; this.tiraV = 1.2 / secondi; }
  /* le lampade vicine: quelle vere della stanza (non quelle attaccate a te). Ogni tanto si rifa' l'elenco, a ogni fotogramma si scelgono */
  accendi() {
    const c = this.camera, U = this.mAr.uniforms; if ((this.lampT -= 1) < 0 && this.scena) { this.lampT = 40; const L = this.lampade = [], p = c.position; if (this.aloni) { for (const a of this.aloni) { const d = Math.hypot(a.x - p.x, a.y + this.suoloY - p.y, a.z - p.z); if (d < 48) L.push(a); } return this.scegli(); } const giro = o => { if (!o.visible || o === c) return; if ((o.isPointLight || o.isSpotLight) && o.intensity > 0) L.push(o); for (const k of o.children) giro(k); }; giro(this.scena); }
    this.scegli();
  }
  scegli() {
    const c = this.camera, U = this.mAr.uniforms;
    const Q = []; for (const l of this.lampade) {
      let x, y, z, f, w, r, g, b; if (l.isObject3D) { if (l.intensity <= 0) continue; const m = l.matrixWorld.elements; x = m[12]; y = m[13]; z = m[14]; f = Math.min(1, Math.sqrt(l.intensity) * .16) * .040 * (l.isSpotLight ? .6 : 1); w = .85; r = l.color.r; g = l.color.g; b = l.color.b; }
      else { x = l.x; y = l.y + this.suoloY; z = l.z; f = .085 * l.k; w = 2.6 / (l.r * l.r); r = (l.c[0] / 255) ** 2; g = (l.c[1] / 255) ** 2; b = (l.c[2] / 255) ** 2; }
      const d = Math.hypot(x - c.position.x, y - c.position.y, z - c.position.z), lon = l.isObject3D ? 34 : 46; if (l.isObject3D) f *= Math.min(1, Math.max(0, (d - 1.2) / 2.6)); /* quella che ti porti addosso no: imbiancava tutto */ if (d < lon) Q.push([x, y, z, f * (1 - Math.min(1, Math.max(0, (d - lon + 14) / 14))), w, r, g, b, f / (d * d + 30)]); }
    Q.sort((a, b) => b[8] - a[8]); let n = 0; for (const q of Q.slice(0, NL)) { QV.set(q[0], q[1], q[2]).applyMatrix4(c.matrixWorldInverse); U.lp.value[n].set(QV.x, QV.y, QV.z, q[4]); U.lc.value[n].set(q[5], q[6], q[7]).multiplyScalar(q[3]); n++; } U.nl.value = n;
  }
  /* il composer deve tenere anche la profondita': si attacca ai suoi due bersagli */
  attacca(composer) { for (const r of [composer.renderTarget1, composer.renderTarget2]) if (!r.depthTexture) { const d = new T.DepthTexture(r.width, r.height); d.type = T.UnsignedIntType; d.minFilter = d.magFilter = T.NearestFilter; r.dispose(); r.depthTexture = d; } }
  stacca(composer) { for (const r of [composer.renderTarget1, composer.renderTarget2]) if (r.depthTexture) { r.depthTexture.dispose(); r.depthTexture = null; r.dispose(); } }
  setSize(w, h) { this.W = w; this.H = h; const a = this.debole ? .5 : .6, S = (r, k) => r.setSize(Math.max(2, Math.ceil(w * k)), Math.max(2, Math.ceil(h * k))); this.ao.forEach(r => S(r, a)); S(this.ri, .5); S(this.ar, this.debole ? .34 : .5); this.lu.forEach((r, i) => S(r, .25 / 2 ** i)); this.su.forEach((r, i) => S(r, .25 / 2 ** i)); }
  passa(R, m, dove) { this.fq.material = m; R.setRenderTarget(dove); this.fq.render(R); }
  render(R, write, read, dt = .016) {
    const U = this.U, c = this.camera, Z = this.Z, k = this.subito ? 1 : 1 - Math.exp(-Math.min(.25, dt) * 4), auto = R.autoClear; if (this.meta) { for (const n in this.meta) if (n !== 'largo') Z[n] += (this.meta[n] - Z[n]) * k; Z.largo = this.meta.largo || 1; } R.autoClear = false;
    U.tC.value = read.texture; U.tD.value = read.depthTexture; const f = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1); U.cam.value.set(c.near, c.far, f * c.aspect, f); U.px.value.set(1 / this.W, 1 / this.H); U.t.value = (U.t.value + dt) % 600;
    /* la luce che si spande: quattro volte piu' piccola, e risale */
    let da = read; this.lu.forEach((r, i) => { const m = this.mGiu.uniforms; m.tA.value = da.texture; m.pa.value.set(1 / da.width, 1 / da.height); m.primo.value = i ? 0 : 1; this.passa(R, this.mGiu, r); da = r; });
    for (let i = this.su.length - 1; i >= 0; i--) { const m = this.mSu.uniforms; m.tA.value = da.texture; m.tB.value = this.lu[i].texture; m.pa.value.set(1.65 / da.width, 1.65 / da.height); this.passa(R, this.mSu, this.su[i]); da = this.su[i]; }
    const A = this.A, B = this.metaA; if (B) { for (const n of ['nebbia', 'alta', 'alone', 'rimb', 'forza']) A[n] += (B[n] - A[n]) * k; for (const n of ['colore', 'freddo', 'caldo']) A[n].lerp(B[n], k); this.subito = false; } if (this.tira < 1.5) { this.tira += dt * this.tiraV; if (this.tira > 1.12) this.tira = 2; }
    { this.accendi(); const m = this.mAr.uniforms; m.tW.value = this.su[2].texture; m.suolo.value = this.suoloY; m.nebbia.value = A.nebbia; m.alta.value = A.alta; m.alone.value = A.alone; m.lim.value = this.aloni ? 70 : 15; /* al chiuso la nebbia non va oltre: nel buio di una porta faceva una lastra */ this.passa(R, this.mAr, this.ar); }
    /* le ombre d'ambiente, poi lisciate senza passare i bordi */
    if (this.liv > 0) { this.mAO.uniforms.largo.value = Z.largo || 1; this.passa(R, this.mAO, this.ao[0]); const s = this.mSf.uniforms; s.tA.value = this.ao[0].texture; s.dir.value.set(1 / this.ao[0].width, 0); this.passa(R, this.mSf, this.ao[1]); s.tA.value = this.ao[1].texture; s.dir.value.set(0, 1 / this.ao[0].height); this.passa(R, this.mSf, this.ao[0]); }
    const rif = this.liv > 1 && Z.acqua > .03; if (rif) { this.mRi.uniforms.forza.value.set(Z.acqua, Z.pozze); this.mRi.uniforms.tL.value = this.su[0].texture; this.passa(R, this.mRi, this.ri); }
    const u = this.mFin.uniforms; u.tA.value = this.ao[0].texture; u.tR.value = this.ri.texture; u.tL.value = this.su[0].texture; u.tN.value = this.lu[0].texture; u.q.value.set(Z.ombra, 0, Z.aria, Z.densa); u.chiave.value = this.chiave; u.rifl.value = rif ? 1 : 0; u.ombre.value = this.liv > 0 ? 1 : 0; u.tW.value = this.su[2].texture; u.tM.value = this.ar.texture; u.pm.value.set(1 / this.ar.width, 1 / this.ar.height); u.rimb.value = A.rimb; u.forza.value = A.forza; u.tira.value = this.tira; u.pr.value.set(1 / this.ri.width, 1 / this.ri.height);
    this.passa(R, this.mFin, this.renderToScreen ? null : write); R.autoClear = auto;
  }
  dispose() { [...this.ao, this.ri, this.ar, ...this.lu, ...this.su].forEach(r => r.dispose()); [this.mAO, this.mSf, this.mRi, this.mAr, this.mGiu, this.mSu, this.mFin].forEach(m => m.dispose()); this.fq.dispose(); }
}
