/* =========================================================
   LA GRAFICA MIGLIORE — gli shader che ti offre il fattorino (fattorino.js), o si
   accendono dal menu. Un passaggio solo, subito dopo che la stanza e' disegnata:
     · le ombre d'ambiente: gli angoli, sotto i mobili, dove le cose si toccano
       (due raggi: uno corto per i dettagli, uno lungo per la stanza)
     · il pavimento bagnato: riflette davvero quello che ci sta sopra, a pozze
     · l'aria: la luce delle lampade si spande nella polvere, di piu' lontano
     · un filo di nitidezza
   Livelli: 2 tutto · 1 senza riflessi (telefoni, computer deboli) · 0 spenta. Se le
   immagini rallentano main.js scende di un livello da solo.
   Quanto di ogni cosa, stanza per stanza: ZONE.
   Non tocca il Fanciullo, che si disegna da se' (cartone/tratto.js).
   ========================================================= */
import * as T from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/* ombra: quanto scuriscono gli angoli · acqua: quanto riflette per terra · pozze: 0 lucido uguale, 1 solo le pozze · aria: quanto si spande la luce · densa: quanto presto · largo: quanto sono grandi le cose (fuori, le ombre arrivano da piu' lontano) */
const ZONE = {
  corridoio: { ombra: .95, acqua: .85, pozze: .75, aria: .58, densa: .045, largo: 2 }, fuori: { ombra: .9, acqua: .7, pozze: .9, aria: .51, densa: .022, largo: 2.4 }, gioco2: { ombra: 1, acqua: .62, pozze: .30, aria: .65, densa: .085 }, gioco3: { ombra: .8, acqua: .6, pozze: 0, aria: .51, densa: .05 },
  hotel: { ombra: 1, acqua: .55, pozze: 0, aria: .44, densa: .05 }, metro: { ombra: 1, acqua: .65, pozze: .55, aria: .61, densa: .06 }, mostra: { ombra: 1, acqua: .6, pozze: .6, aria: .58, densa: .06 }, cinema: { ombra: 1, acqua: .10, pozze: 0, aria: .68, densa: .06 }, cucina: { ombra: 1, acqua: .32, pozze: .2, aria: .41, densa: .07 },
  cameretta: { ombra: 1, acqua: .06, pozze: 0, aria: .41, densa: .07 }, sala: { ombra: 1, acqua: .22, pozze: 0, aria: .44, densa: .07 }, live: { ombra: 1, acqua: .30, pozze: 0, aria: .58, densa: .07 }, ascensore: { ombra: 1, acqua: .35, pozze: 0, aria: .34, densa: .1 }
};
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
  constructor(camera, { debole = false } = {}) {
    super(); this.camera = camera; this.debole = debole; this.liv = debole ? 1 : 2; this.needsSwap = true; this.chiave = 0; this.Z = { ...ZONE.sala, largo: 1 };
    const H = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, rt = () => new T.WebGLRenderTarget(1, 1, H);
    this.ao = [rt(), rt()]; this.ri = rt(); this.lu = [rt(), rt(), rt(), rt()]; this.su = [rt(), rt(), rt()];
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
    this.mGiu = mat('uniform sampler2D tA;uniform vec2 pa;uniform float primo;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,i==1||i==3?-1.:1.);vec3 c=min(max(texture2D(tA,u+o*pa).rgb,0.),vec3(24.));if(primo>.5){c=min(c.r,c.b)-c.g>.25&&c.g<.5*min(c.r,c.b)?vec3(0.):c;}float k=(i==0?4.:1.)/(1.+(primo>.5?max(c.r,max(c.g,c.b)):0.));s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}', { ...U, tA: v(null), pa: v(new T.Vector2()), primo: v(0) });
    this.mSu = mat('uniform sampler2D tA,tB;uniform vec2 pa;uniform float k;void main(){vec3 s=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;s+=texture2D(tA,u+vec2(cos(a),sin(a))*pa).rgb*(i%2==0?1.:2.);}gl_FragColor=vec4(mix(texture2D(tB,u).rgb,s/12.,k),1.);}', { ...U, tA: v(null), tB: v(null), pa: v(new T.Vector2()), k: v(.68) });
    this.mFin = mat(`uniform sampler2D tA,tR,tL,tN;uniform vec4 q;uniform float chiave,rifl;uniform vec2 pr;void main(){vec4 p=texture2D(tC,u);vec3 c=max(p.rgb,0.);if(any(isnan(p))||any(isinf(p)))c=vec3(0.);float m=min(c.r,c.b);if(chiave>.5&&m-c.g>.2&&c.g<.6*m){gl_FragColor=p;return;}
      float z=zz(u),y=dot(c,vec3(.2126,.7152,.0722)),vic=smoothstep(.45,1.1,z);
      /* le ombre: non spengono le lampade; e in ombra resta un po' del colore della stanza */
      vec3 L=texture2D(tL,u).rgb,l1=texture2D(tN,u).rgb;float ao=mix(1.,texture2D(tA,u).r,q.x*vic*(1.-smoothstep(.9,2.6,y)));vec3 al=clamp(c/(y+.06)*.35,0.,.9),a3=max(vec3(ao),((ao*(2.04*al-.332)+(-4.795*al+.642))*ao+(2.755*al+.690))*ao);vec3 b=c*a3;
      if(rifl>.5){vec4 r=texture2D(tR,u);vec4 r2=(texture2D(tR,u+vec2(pr.x,0.))+texture2D(tR,u-vec2(pr.x,0.))+texture2D(tR,u+vec2(0.,pr.y*2.))+texture2D(tR,u-vec2(0.,pr.y*2.)))*.25;r=mix(r,r2,.6);b=b*(1.-r.a*.55)+r.rgb*r.a;}
      b+=(c-l1)*.14*vic*smoothstep(0.,.05,y);b=max(b,c*.10);
      float n=(1.-exp(-z*q.w))*vic*mix(1.,.30,smoothstep(70.,260.,z));   /* il cielo resta nitido */b=b*(1.-.16*n)+L*q.z*n;
      gl_FragColor=vec4(b,p.a);}`, { ...U, tA: v(null), tR: v(null), tL: v(null), tN: v(null), q: v(new T.Vector4()), chiave: v(0), rifl: v(1), pr: v(new T.Vector2()) });
    this.fq = new FullScreenQuad(this.mFin); this.W = this.H = 1;
  }
  zona(z) { this.meta = ZONE[z] || ZONE.sala; }
  /* il composer deve tenere anche la profondita': si attacca ai suoi due bersagli */
  attacca(composer) { for (const r of [composer.renderTarget1, composer.renderTarget2]) if (!r.depthTexture) { const d = new T.DepthTexture(r.width, r.height); d.type = T.UnsignedIntType; d.minFilter = d.magFilter = T.NearestFilter; r.dispose(); r.depthTexture = d; } }
  stacca(composer) { for (const r of [composer.renderTarget1, composer.renderTarget2]) if (r.depthTexture) { r.depthTexture.dispose(); r.depthTexture = null; r.dispose(); } }
  setSize(w, h) { this.W = w; this.H = h; const a = this.debole ? .5 : .6, S = (r, k) => r.setSize(Math.max(2, Math.ceil(w * k)), Math.max(2, Math.ceil(h * k))); this.ao.forEach(r => S(r, a)); S(this.ri, .5); this.lu.forEach((r, i) => S(r, .25 / 2 ** i)); this.su.forEach((r, i) => S(r, .25 / 2 ** i)); }
  passa(R, m, dove) { this.fq.material = m; R.setRenderTarget(dove); this.fq.render(R); }
  render(R, write, read, dt = .016) {
    const U = this.U, c = this.camera, Z = this.Z, k = Math.min(1, .06), auto = R.autoClear; if (this.meta) { for (const n in this.meta) if (n !== 'largo') Z[n] += (this.meta[n] - Z[n]) * k; Z.largo = this.meta.largo || 1; } R.autoClear = false;
    U.tC.value = read.texture; U.tD.value = read.depthTexture; const f = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1); U.cam.value.set(c.near, c.far, f * c.aspect, f); U.px.value.set(1 / this.W, 1 / this.H); U.t.value = (U.t.value + dt) % 600;
    /* la luce che si spande: quattro volte piu' piccola, e risale */
    let da = read; this.lu.forEach((r, i) => { const m = this.mGiu.uniforms; m.tA.value = da.texture; m.pa.value.set(1 / da.width, 1 / da.height); m.primo.value = i ? 0 : 1; this.passa(R, this.mGiu, r); da = r; });
    for (let i = 2; i >= 0; i--) { const m = this.mSu.uniforms; m.tA.value = da.texture; m.tB.value = this.lu[i].texture; m.pa.value.set(1.2 / da.width, 1.2 / da.height); this.passa(R, this.mSu, this.su[i]); da = this.su[i]; }
    /* le ombre d'ambiente, poi lisciate senza passare i bordi */
    this.mAO.uniforms.largo.value = Z.largo || 1; this.passa(R, this.mAO, this.ao[0]); const s = this.mSf.uniforms; s.tA.value = this.ao[0].texture; s.dir.value.set(1 / this.ao[0].width, 0); this.passa(R, this.mSf, this.ao[1]); s.tA.value = this.ao[1].texture; s.dir.value.set(0, 1 / this.ao[0].height); this.passa(R, this.mSf, this.ao[0]);
    const rif = this.liv > 1 && Z.acqua > .03; if (rif) { this.mRi.uniforms.forza.value.set(Z.acqua, Z.pozze); this.mRi.uniforms.tL.value = this.su[0].texture; this.passa(R, this.mRi, this.ri); }
    const u = this.mFin.uniforms; u.tA.value = this.ao[0].texture; u.tR.value = this.ri.texture; u.tL.value = this.su[0].texture; u.tN.value = this.lu[0].texture; u.q.value.set(Z.ombra, 0, Z.aria, Z.densa); u.chiave.value = this.chiave; u.rifl.value = rif ? 1 : 0; u.pr.value.set(1 / this.ri.width, 1 / this.ri.height);
    this.passa(R, this.mFin, this.renderToScreen ? null : write); R.autoClear = auto;
  }
  dispose() { [...this.ao, this.ri, ...this.lu, ...this.su].forEach(r => r.dispose()); [this.mAO, this.mSf, this.mRi, this.mGiu, this.mSu, this.mFin].forEach(m => m.dispose()); this.fq.dispose(); }
}
