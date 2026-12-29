/* =========================================================
   PUNKMAN — IL CARTONE DEGLI ANNI OTTANTA. Quello del sabato mattina:
   colori piatti e accesi, contorno d'inchiostro grosso, due toni e
   basta, il cielo dipinto con l'aerografo, i neon «accesi da dietro».
   Niente luci vere: costa meno di prima.
     PAL       nove tavolozze, una per livello
     cel()     la materia: un colore (o un disegno), l'ombra netta, un NUMERO
     Pellicola l'ultimo passaggio: dove due numeri si toccano passa
               l'inchiostro; la lontananza e' a strati, come i fondali;
               i neon sbavano; quando mordi arrivano le linee d'azione
   Il numero viaggia nell'alfa: 0 cielo · fino a .07 neon (sbava, niente
   contorno) · da .90 in su le tue mani (nere: il segno e' colorato).
   I colori sono gia' quelli dello schermo: nessuna conversione.
   ========================================================= */
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const INK = '#1a0833';
/* cielo dall'alto in basso · sole · muro chiaro, scuro, particolare · cornici · terra chiara, scura · neon alto, basso · lontananza */
export const PAL = [
  { nome: 'tramonto', c1: '#26105e', c2: '#d4259a', c3: '#ff9d3f', s1: '#ffe94a', s2: '#ff3d8b', m1: '#ff62b2', m2: '#8b2fe0', m3: '#ffe14d', b: '#5b22c4', t1: '#ff9fd8', t2: '#6a24c8', n1: '#27f4ff', n2: '#fff04a', l: '#c02a98' },
  { nome: 'laguna', c1: '#0a2a7a', c2: '#12b0cf', c3: '#ffe9a0', s1: '#fff36a', s2: '#ff7a3c', m1: '#25d3bd', m2: '#0c7ea6', m3: '#ff5fa2', b: '#134a9c', t1: '#ffe27a', t2: '#14a3b8', n1: '#ff3fa8', n2: '#fff04a', l: '#1690b8' },
  { nome: 'sala giochi', c1: '#0d0742', c2: '#4a22c8', c3: '#ff46a8', s1: '#6bfff0', s2: '#8a3cff', m1: '#4f3df0', m2: '#26129a', m3: '#ff4a6e', b: '#ff3f9c', t1: '#3e22b4', t2: '#1c0d6e', n1: '#74ff5c', n2: '#ff4fb4', l: '#4a1fb0' },
  { nome: 'melma', c1: '#2a0a4c', c2: '#7a2fc0', c3: '#b4ff4e', s1: '#e6ff5a', s2: '#46d84a', m1: '#9a52e6', m2: '#5a22a4', m3: '#a4ff3e', b: '#2f9a4c', t1: '#6fd64a', t2: '#3b2a92', n1: '#b2ff3a', n2: '#ff7ae0', l: '#6b2aa8' },
  { nome: 'deserto', c1: '#1f4aa8', c2: '#48c8d8', c3: '#ffd07a', s1: '#fff08a', s2: '#ff6a2a', m1: '#ff9a3c', m2: '#d8482e', m3: '#28d2c8', b: '#8a2a6a', t1: '#ffc56a', t2: '#e2703a', n1: '#2ff0e4', n2: '#ff3f7a', l: '#e8864c' },
  { nome: 'gelato', c1: '#5a3cc8', c2: '#ff8fd8', c3: '#fff0b4', s1: '#ffffff', s2: '#ff86c4', m1: '#ffb3dc', m2: '#8fb8ff', m3: '#fff07a', b: '#ff6aa8', t1: '#fff2c8', t2: '#9adcf4', n1: '#ff3f9c', n2: '#35c8ff', l: '#d886e0' },
  { nome: 'robot', c1: '#14104a', c2: '#c4242e', c3: '#ffb02e', s1: '#ffe24a', s2: '#ff3a24', m1: '#f0463a', m2: '#2a4ad0', m3: '#ffdc3a', b: '#1c2f9a', t1: '#6a86f0', t2: '#24308c', n1: '#ffe63a', n2: '#3ae8ff', l: '#8a2456' },
  { nome: 'giungla', c1: '#07304a', c2: '#149a72', c3: '#f4ff8a', s1: '#fff25a', s2: '#ff8f2a', m1: '#3ecf6a', m2: '#127a5a', m3: '#ff5a8a', b: '#7a3a1c', t1: '#a4e25a', t2: '#1f8a5c', n1: '#ff4fc4', n2: '#ffe23a', l: '#128a74' },
  { nome: 'spazio', c1: '#090530', c2: '#2a3cc8', c3: '#c45cff', s1: '#ff9cf0', s2: '#6a3cff', m1: '#5fa4ff', m2: '#3038b8', m3: '#ffd84a', b: '#b43cd8', t1: '#8a6cff', t2: '#26208a', n1: '#ff5ad0', n2: '#5cffe4', l: '#3a30b4' }
];
export const raw = (h, v = new T.Vector3()) => { const n = parseInt(h.slice(1), 16); return v.set((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const quadro = (c, ripeti = true) => { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; if (ripeti) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };

const VS = `varying vec2 vU;varying vec3 vN,vW,vC,vP;
#ifdef DENTI
uniform float uT;mat2 gira(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
#endif
#ifdef PARTI
attribute float parte;flat varying float vQ;
#endif
void main(){vU=uv;vec4 p=vec4(position,1.);vec3 n=normal;vC=vec3(1.);vP=position;
#ifdef PARTI
vQ=parte;
#endif
#ifdef DENTI
float fa=instanceMatrix[3].x*1.7+instanceMatrix[3].z;p.xz=gira(uT*1.6+fa)*p.xz;n.xz=gira(uT*1.6+fa)*n.xz;p.y+=.05*sin(uT*2.4+fa);
#endif
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
vec4 w=modelMatrix*p;vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `varying vec2 vU;varying vec3 vN,vW,vC,vP;uniform vec3 uC,uO;uniform float uId,uLu;
#ifdef MAPPA
uniform sampler2D map;
#endif
#ifdef PARTI
flat varying float vQ;uniform vec3 uQ[5];
#endif
#ifdef TERRA
uniform sampler2D uL;uniform float uN;uniform vec3 uShin;
#endif
void main(){vec3 c=uC*vC;float id=uId;
#ifdef MAPPA
vec4 q=texture2D(map,vU);if(q.a<.5)discard;c*=q.rgb;
#endif
#ifdef PARTI
int i=int(vQ+.5);c=i==0?uQ[0]:i==1?uQ[1]:i==2?uQ[2]:i==3?uQ[3]:uQ[4];id+=vQ*.010;
#endif
#ifdef PIATTO
gl_FragColor=vec4(c,id);
#else
vec3 n=normalize(gl_FrontFacing?vN:-vN);
#ifdef MURO
float z=step(.5,abs(n.z));c=mix(c,c*uO,z*.62);id+=z*.02;
#elif defined(TERRA)
/* la terra: il disegno, l'ombra dei muri, il filo di neon riflesso, e la strisciata lucida dei pavimenti dei cartoni */
vec3 l=texture2D(uL,vec2(vW.x/uN+.5,.5-vW.z/uN)).rgb;c=mix(c,c*uO*.80,smoothstep(.30,.42,l.r));c=mix(c,uShin,smoothstep(.45,.75,l.g)*.85);
vec2 e=vW.xz-cameraPosition.xz;float s=fract((e.x+e.y)*.11+(vW.x-vW.z)*.13);c+=.13*(smoothstep(.80,.81,s)-smoothstep(.90,.91,s)+smoothstep(.93,.94,s)-smoothstep(.955,.965,s));
#else
float k=dot(n,normalize(vec3(.42,.80,.40)))*.5+.5,w=fwidth(k)+.004;c=mix(c*uO,c,smoothstep(.44-w,.44+w,k));c=mix(c,min(vec3(1.),c*1.10+.16),smoothstep(.93-w,.93+w,k)*uLu);
#endif
gl_FragColor=vec4(c,id);
#endif
}`;
/* la materia. colore: '#rrggbb' · numero: chi sei per l'inchiostro · mappa · ombra: di che colore diventa dove non batte la luce */
export function cel({ colore = '#ffffff', numero = .5, mappa = null, ombra = '#a08ae0', luce = 1, lato = T.FrontSide, def = {}, altri = {} } = {}) {
  const d = { ...def }; if (mappa) d.MAPPA = ''; const m = new T.ShaderMaterial({ side: lato, fog: false, defines: d, vertexShader: VS, fragmentShader: FS, uniforms: { uC: { value: raw(colore) }, uO: { value: raw(ombra) }, uId: { value: numero }, uLu: { value: luce }, ...(mappa ? { map: { value: mappa } } : {}), ...altri } });
  m.tinge = h => { raw(h, m.uniforms.uC.value); return m; }; return m;
}
/* il neon: un colore che gli altri leggono (il quadro, lo schermo) e che sbava */
export function neon(numero = .03) { const m = cel({ numero, def: { PIATTO: '' } }); m.color = new T.Color(1, 1, 1); const k = new T.Color(); m.sincro = () => { k.copy(m.color).convertLinearToSRGB(); m.uniforms.uC.value.set(k.r, k.g, k.b); }; return m; }

/* ================= LA PELLICOLA ================= */
const V2 = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Pellicola {
  constructor() {
    const v = x => ({ value: x }), mat = (f, uniforms) => new T.ShaderMaterial({ vertexShader: V2, fragmentShader: f, uniforms, depthTest: false, depthWrite: false });
    const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    this.rt = rt({ depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.a = rt(); this.b = rt(); this.c = rt(); this.d = rt(); this.w = this.h = 0;
    this.mP = mat('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 s=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 q=texture2D(t,u+(vec2(float(x),float(y))-1.5)*p);s+=q.rgb*step(.008,q.a)*step(q.a,.075);}gl_FragColor=vec4(s/16.*1.5,1.);}', { t: v(null), p: v(new T.Vector2()) });
    this.mB = mat('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 s=texture2D(t,u).rgb*.227;s+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;s+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}', { t: v(null), p: v(new T.Vector2()) });
    this.mF = mat(`varying vec2 u;uniform sampler2D tC,tD,tA,tB;uniform vec2 p;uniform float cn,cf,tt,uFame,uTrema,sc;uniform vec3 uLon,uInk,uN1,uN2;
      float iz(vec2 q){float d=texture2D(tD,q).x;return (cf-d*(cf-cn))/(cn*cf);}   /* uno su la distanza: su un piano e' una retta, cosi' i muri di sbieco non si sporcano */
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){float b=floor(tt*8.);vec2 q=u+p*sc*.55*vec2(sin(u.y*37.+b*2.1),cos(u.x*41.+b*1.7));vec4 c=texture2D(tC,q);float i0=iz(q),z=1./max(i0,1e-4);float mano=step(.895,c.a),neo=step(.008,c.a)*step(c.a,.075),cielo=step(c.a,.004);
        /* l'inchiostro: grosso da vicino, sottile lontano */
        float g=sc*mix(2.35,.95,smoothstep(2.,20.,z)),e=0.,ed=0.,m2=0.;for(int k=0;k<8;k++){float a=float(k)*.7854;vec2 o=vec2(cos(a),sin(a))*p*g;vec4 s=texture2D(tC,q+o);float ns=step(.008,s.a)*step(s.a,.075);float di=step(.0035,abs(s.a-c.a))*(1.-ns);e+=di;m2=max(m2,step(.895,s.a));if(k<4){float s1=iz(q+o),s2=iz(q-o);ed=max(ed,smoothstep(.10,.18,abs(s1+s2-2.*i0)/max(i0,1e-4)));}}
        float ink=max(smoothstep(.5,3.2,e),ed*(1.-cielo));ink*=1.-neo;ink*=mix(1.,.35,smoothstep(16.,42.,z)*(1.-cielo));
        /* la lontananza a strati, coi puntini della stampa sul bordo di ogni strato */
        vec2 r=gl_FragCoord.xy/(sc*2.6);r=mat2(.866,-.5,.5,.866)*r;float pu=(sin(r.x*3.1416)*sin(r.y*3.1416)+1.)*.5;float f=clamp((z-5.5)/34.,0.,1.);f=floor(pow(f,.8)*6.+pu*.9)/6.;vec3 o=mix(c.rgb,uLon,min(.86,f*.95)*(1.-cielo)*(1.-neo*.6)*(1.-mano));
        /* i tuoi guanti neri: il segno fra un dito e l'altro e' colorato, e il bordo prende il neon */
        vec3 ik=mix(uInk,uLon*.35,min(.6,f*.6)*(1.-mano));if(mano>.5){o=vec3(.075,.03,.13)+uN2*.10*smoothstep(.35,.0,u.y);ik=mix(uN1,vec3(1.),.25);ink*=.92;}
        o=mix(o,ik,ink);
        /* il neon acceso da dietro */
        vec3 gl=texture2D(tA,u).rgb*.62+texture2D(tB,u).rgb*.95;o=1.-(1.-o)*(1.-clamp(gl,0.,.92)*(1.-ink*.55));
        /* le linee d'azione: quando il predatore sei tu */
        vec2 d=(u-.5)*vec2(p.y/p.x,1.);float l=length(d),an=atan(d.y,d.x),k=floor(an*26.),t12=floor(tt*12.),lung=.44+.26*h(vec2(k,t12)),li=smoothstep(.62,.70,h(vec2(k,t12+3.)))*smoothstep(lung,lung+.10,l)*smoothstep(.0,.25,.5-abs(fract(an*26.)-.5)-.12*lung/max(l,.01));o=mix(o,mix(uN2,vec3(1.),.45),li*uFame*.9);
        /* il nastro: un'ombra di colore ai lati, la grana, gli angoli */
        o.r=mix(o.r,texture2D(tC,q+vec2(p.x*sc*1.1,0.)).r,.16*(1.-ink)*(1.-mano));o+=(h(gl_FragCoord.xy+b*13.)-.5)*.028;o*=1.-.30*smoothstep(.45,1.05,length((u-.5)*vec2(1.5,1.2)));gl_FragColor=vec4(o,1.);}`,
      { tC: v(null), tD: v(null), tA: v(null), tB: v(null), p: v(new T.Vector2()), cn: v(.1), cf: v(100), tt: v(0), uFame: v(0), uTrema: v(0), sc: v(1), uLon: v(new T.Vector3()), uInk: v(raw(INK)), uN1: v(new T.Vector3(1, 1, 1)), uN2: v(new T.Vector3(1, 1, 1)) });
    this.fq = new FullScreenQuad(null); this.s = new T.Vector2();
  }
  misura(R) { R.getDrawingBufferSize(this.s); const w = Math.max(8, this.s.x), h = Math.max(8, this.s.y); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.rt.setSize(w, h); const q = Math.ceil(w / 4), k = Math.ceil(h / 4); this.a.setSize(q, k); this.b.setSize(q, k); this.c.setSize(Math.ceil(q / 4), Math.ceil(k / 4)); this.d.setSize(Math.ceil(q / 4), Math.ceil(k / 4)); }
  passa(R, m, dove) { this.fq.material = m; R.setRenderTarget(dove); this.fq.render(R); }
  disegna(R, scena, cam, t, fame) {
    this.misura(R); const auto = R.autoClear, cc = this.cc || (this.cc = new T.Color()), ca = R.getClearAlpha(); R.getClearColor(cc); const omb = R.shadowMap.enabled; R.shadowMap.enabled = false; R.autoClear = true; R.setClearColor(0x000000, 0);
    try {
      R.setRenderTarget(this.rt); R.clear(); R.render(scena, cam); const { mP, mB, mF } = this, B = (da, a, x, y) => { mB.uniforms.t.value = da.texture; mB.uniforms.p.value.set(x / da.width, y / da.height); this.passa(R, mB, a); };
      mP.uniforms.t.value = this.rt.texture; mP.uniforms.p.value.set(1 / this.w, 1 / this.h); this.passa(R, mP, this.a); B(this.a, this.b, 1, 0); B(this.b, this.a, 0, 1); B(this.a, this.c, 2, 0); B(this.c, this.d, 0, 1); B(this.d, this.c, 1.6, 0); B(this.c, this.d, 0, 1.6);
      const u = mF.uniforms; u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture; u.tA.value = this.a.texture; u.tB.value = this.d.texture; u.p.value.set(1 / this.w, 1 / this.h); u.cn.value = cam.near; u.cf.value = cam.far; u.tt.value = t; u.uFame.value = fame; u.sc.value = Math.max(.75, Math.min(this.h, this.w * 1.15) / 620); this.passa(R, mF, null);
    } finally { R.setRenderTarget(null); R.setClearColor(cc, ca); R.autoClear = auto; R.shadowMap.enabled = omb; }
  }
  tavolozza(P) { const u = this.mF.uniforms; raw(P.l, u.uLon.value); raw(P.n1, u.uN1.value); raw(P.n2, u.uN2.value); }
}
