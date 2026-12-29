/* =========================================================
   PUNKMAN — UN CARTONE DEGLI ANNI OTTANTA ANDATO A MALE.
   Il sabato mattina visto da chi non ha dormito: i colori piatti e il
   contorno d'inchiostro del cartone, ma stampato come un manifesto
   d'avanguardia (tre inchiostri, fuori registro, ombre incise nel
   legno) e costruito storto come le scene di Caligari. Il labirinto
   sta dentro a una bocca. I muri respirano.
   Niente luci vere: costa meno di prima.
     PAL       nove tavolozze malate, una per livello
     cel()     la materia: un colore (o un disegno), l'ombra tratteggiata, un NUMERO
     STORTO    chi ce l'ha si piega col posto: i nodi della griglia si
               spostano (sempre gli stessi) e in alto di piu'. Fra un nodo
               e l'altro e' una retta, cosi' muri, cornici, manifesti e
               neon restano attaccati. A terra non si muove niente: dove
               si cammina e' quello che si vede
     Pellicola l'ultimo passaggio: dove due numeri si toccano passa
               l'inchiostro; la lontananza cade nel nero a strati; i neon
               sbavano; quando mordi arrivano le linee d'azione. Il tratto
               ondeggia piano, a ogni fotogramma: prima tremava otto volte al
               secondo e la pellicola saltava, e sembrava un gioco lento
   Il numero viaggia nell'alfa: 0 cielo · fino a .07 neon (sbava, niente
   contorno) · da .90 in su le tue mani (nere: il segno e' colorato).
   I colori sono gia' quelli dello schermo: nessuna conversione.
   ========================================================= */
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const INK = '#0e0508';
/* cielo dall'alto in basso · sole · muro chiaro, scuro, particolare · cornici · terra chiara, scura · neon alto, basso · lontananza */
export const PAL = [
  { nome: 'gengiva', c1: '#12030a', c2: '#7a0d22', c3: '#ff5a3c', s1: '#fff1d0', s2: '#ff2a2a', m1: '#e8a79a', m2: '#7c1a2a', m3: '#f7ecd2', b: '#2a0810', t1: '#f3e6c8', t2: '#1a080e', n1: '#ff2f3c', n2: '#d8ff3a', l: '#1c050c' },
  { nome: 'livido', c1: '#07061c', c2: '#3a2a78', c3: '#b8c85a', s1: '#e9f0a0', s2: '#8a3cff', m1: '#9a90d2', m2: '#2c2350', m3: '#e6f06a', b: '#17102c', t1: '#cfc9e6', t2: '#151030', n1: '#e6ff3a', n2: '#ff3f7a', l: '#0e0a24' },
  { nome: 'bile', c1: '#0a1206', c2: '#4c5a10', c3: '#f0d84a', s1: '#fff6b0', s2: '#ff5a1f', m1: '#cfbd3e', m2: '#4a4a12', m3: '#f6efcf', b: '#1c1e0c', t1: '#efe4a8', t2: '#1c1c0a', n1: '#ff4a1f', n2: '#3affd0', l: '#14160a' },
  { nome: 'negativo', c1: '#050405', c2: '#3a3436', c3: '#f2ead8', s1: '#ffffff', s2: '#ff1f2a', m1: '#efe6d2', m2: '#1e1a1b', m3: '#ff2430', b: '#161213', t1: '#efe6d2', t2: '#0d0b0c', n1: '#ff1f2a', n2: '#ffffff', l: '#0b090a' },
  { nome: 'formalina', c1: '#031416', c2: '#0e5a5c', c3: '#bff0d8', s1: '#eafff2', s2: '#2fd0b0', m1: '#86cbbb', m2: '#13474a', m3: '#ffd9c8', b: '#082628', t1: '#d6f2e4', t2: '#06282a', n1: '#ff5f5a', n2: '#d8ffe8', l: '#04191b' },
  { nome: 'caramella marcia', c1: '#180414', c2: '#a01c5a', c3: '#ffc4b0', s1: '#fff0e0', s2: '#ff4f9a', m1: '#f08cae', m2: '#5a1440', m3: '#c8f03a', b: '#2a0a22', t1: '#ffd8dc', t2: '#2a0a20', n1: '#c8ff2a', n2: '#ff4f9a', l: '#1e0618' },
  { nome: 'ruggine', c1: '#0c0604', c2: '#8a2c0c', c3: '#ffb04a', s1: '#ffe6a0', s2: '#ff3c12', m1: '#dd7e40', m2: '#4a1a0c', m3: '#d8e8e0', b: '#26100a', t1: '#f0c890', t2: '#1e0c06', n1: '#3ae0ff', n2: '#ffdf3a', l: '#180804' },
  { nome: 'notte elettrica', c1: '#02030f', c2: '#10309a', c3: '#ff4a6a', s1: '#ffe8e0', s2: '#ff2a4a', m1: '#5072e6', m2: '#0e1648', m3: '#ffd0c0', b: '#0a1030', t1: '#c8d4ff', t2: '#080c28', n1: '#ff3a5a', n2: '#5affea', l: '#060a22' },
  { nome: 'osso', c1: '#14100c', c2: '#5a4a38', c3: '#f4e8cc', s1: '#fffaf0', s2: '#c01424', m1: '#e4d6b8', m2: '#6a5844', m3: '#c01424', b: '#241c14', t1: '#f4e8cc', t2: '#1e1812', n1: '#ff2a2a', n2: '#9affc0', l: '#16120c' }
];
export const raw = (h, v = new T.Vector3()) => { const n = parseInt(h.slice(1), 16); return v.set((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const quadro = (c, ripeti = true) => { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; if (ripeti) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };

const VS = `varying vec2 vU;varying vec3 vN,vW,vC,vP;
#ifdef DENTI
uniform float uT;uniform vec2 uMo[7];mat2 gira(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
#endif
#ifdef PARTI
attribute float parte;flat varying float vQ;
#endif
#ifdef STORTO
uniform float uSt;vec3 nodo(vec2 k){vec3 h=fract(sin(vec3(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3)),dot(k,vec2(419.2,371.9))))*43758.5453);return (h-.5)*vec3(.92,.80,.92)+.075*sin(uSt*.85+h.yzx*6.283)*vec3(1.,.5,1.);}
vec3 storto(vec3 q){vec2 u=q.xz/2.5+.5,i=floor(u+.0001),f=u-i;vec3 d=mix(mix(nodo(i),nodo(i+vec2(1,0)),f.x),mix(nodo(i+vec2(0,1)),nodo(i+1.),f.x),f.y);return q+d*(q.y/3.2);}
#endif
void main(){vU=uv;vec4 p=vec4(position,1.);vec3 n=normal;vC=vec3(1.);vP=position;
#ifdef PARTI
vQ=parte;
#endif
#ifdef DENTI
float fa=instanceMatrix[3].x*1.7+instanceMatrix[3].z;p.xz=gira(uT*1.6+fa)*p.xz;n.xz=gira(uT*1.6+fa)*n.xz;p.y+=.05*sin(uT*2.4+fa);
/* passa un mostro: il dente si fa piccolo e lo lascia passare, poi torna */
float ve=1.;for(int i=0;i<7;i++)ve=min(ve,smoothstep(.42,1.05,distance(instanceMatrix[3].xz,uMo[i])));p.xyz*=ve;
#endif
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
#ifdef USE_INSTANCING_COLOR
vC=instanceColor;
#endif
#ifdef STORTO
p.xyz=storto(p.xyz);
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
/* l'incisione: linee che si ingrossano dove e' piu' buio. d: quanto e' buio (0..1) */
float riga(float x,float d){float w=fwidth(x)*1.2,f=abs(fract(x)-.5)*2.;return (1.-smoothstep(d-w,d+w,f))*smoothstep(.02,.08,d);}
void main(){vec3 c=uC*vC;float id=uId;
#ifdef MAPPA
vec4 q=texture2D(map,vU);if(q.a<.5)discard;c*=q.rgb;
#endif
#ifdef PARTI
int i=int(vQ+.5);c=i==0?uQ[0]:i==1?uQ[1]:i==2?uQ[2]:i==3?uQ[3]:uQ[4];id+=vQ*.010;if(i==1)c*=1.-.93*step(.52,fract(vP.y*8.5));
#endif
#ifdef PIATTO
gl_FragColor=vec4(c,id);
#else
vec3 n=normalize(gl_FrontFacing?vN:-vN);
#ifdef MURO
float z=step(.5,abs(n.z)),al=(z>.5?vP.x:vP.z);c=mix(c,c*uO,z*.55);id+=z*.02;c*=1.-.93*riga((vP.y*1.9+al*(z>.5?1.1:-1.1))*3.6,clamp((.95-vP.y)*.66,0.,.74)+z*.10);
#elif defined(TERRA)
/* la terra: il disegno, l'ombra dei muri, il filo di neon riflesso, e la strisciata lucida dei pavimenti dei cartoni */
vec3 l=texture2D(uL,vec2(vW.x/uN+.5,.5-vW.z/uN)).rgb;c=mix(c,c*uO*.80,smoothstep(.30,.42,l.r));c*=1.-.92*riga((vW.x-vW.z)*3.4,smoothstep(.12,.52,l.r)*.86);c=mix(c,uShin,smoothstep(.45,.75,l.g)*.85);
vec2 e=vW.xz-cameraPosition.xz;float s=fract((e.x+e.y)*.11+(vW.x-vW.z)*.13);c+=.13*(smoothstep(.80,.81,s)-smoothstep(.90,.91,s)+smoothstep(.93,.94,s)-smoothstep(.955,.965,s));
#else
float k=dot(n,normalize(vec3(.42,.80,.40)))*.5+.5,w=fwidth(k)+.004;c=mix(c*uO,c,smoothstep(.44-w,.44+w,k));c=mix(c,min(vec3(1.),c*1.10+.16),smoothstep(.93-w,.93+w,k)*uLu);c*=1.-.92*riga((gl_FragCoord.x+gl_FragCoord.y)*.135,clamp((.50-k)*2.1,0.,.86));
#endif
gl_FragColor=vec4(c,id);
#endif
}`;
/* il respiro dei muri: un orologio solo per tutti (lo muove mondo.js) */
export const tempo = { value: 0 };
/* la materia. colore: '#rrggbb' · numero: chi sei per l'inchiostro · mappa · ombra: di che colore diventa dove non batte la luce */
export function cel({ colore = '#ffffff', numero = .5, mappa = null, ombra = '#a08ae0', luce = 1, lato = T.FrontSide, def = {}, altri = {} } = {}) {
  const d = { ...def }; if (mappa) d.MAPPA = ''; const m = new T.ShaderMaterial({ side: lato, fog: false, defines: d, vertexShader: VS, fragmentShader: FS, uniforms: { uC: { value: raw(colore) }, uO: { value: raw(ombra) }, uId: { value: numero }, uLu: { value: luce }, ...('STORTO' in d ? { uSt: tempo } : {}), ...(mappa ? { map: { value: mappa } } : {}), ...altri } });
  m.tinge = h => { raw(h, m.uniforms.uC.value); return m; }; return m;
}
/* il neon: un colore che gli altri leggono (il quadro, lo schermo) e che sbava */
export function neon(numero = .03) { const m = cel({ numero, def: { PIATTO: '', STORTO: '' } }); m.color = new T.Color(1, 1, 1); const k = new T.Color(); m.sincro = () => { k.copy(m.color).convertLinearToSRGB(); m.uniforms.uC.value.set(k.r, k.g, k.b); }; return m; }

/* ================= LA PELLICOLA ================= */
const V2 = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Pellicola {
  constructor() {
    const v = x => ({ value: x }), mat = (f, uniforms) => new T.ShaderMaterial({ vertexShader: V2, fragmentShader: f, uniforms, depthTest: false, depthWrite: false });
    const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o });
    this.rt = rt({ depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); this.a = rt(); this.b = rt(); this.c = rt(); this.d = rt(); this.w = this.h = 0;
    this.mP = mat('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 s=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 q=texture2D(t,u+(vec2(float(x),float(y))-1.5)*p);s+=q.rgb*step(.008,q.a)*step(q.a,.075);}gl_FragColor=vec4(s/16.*1.5,1.);}', { t: v(null), p: v(new T.Vector2()) });
    this.mB = mat('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 s=texture2D(t,u).rgb*.227;s+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;s+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}', { t: v(null), p: v(new T.Vector2()) });
    this.mF = mat(`varying vec2 u;uniform sampler2D tC,tD,tA,tB;uniform vec2 p;uniform float cn,cf,tt,uFame,sc;uniform vec3 uLon,uInk,uN1,uN2;
      float iz(vec2 q){float d=texture2D(tD,q).x;return (cf-d*(cf-cn))/(cn*cf);}   /* uno su la distanza: su un piano e' una retta, cosi' i muri di sbieco non si sporcano */
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
      void main(){float b=floor(tt*24.),b8=floor(tt*8.);vec2 q=u+p*sc*.95*vec2(sin(u.y*37.+tt*1.7),cos(u.x*41.+tt*1.3));vec4 c=texture2D(tC,q);float i0=iz(q),z=1./max(i0,1e-4);float mano=step(.895,c.a),neo=step(.008,c.a)*step(c.a,.075),cielo=step(c.a,.004);
        /* l'inchiostro: grosso da vicino, sottile lontano */
        float g=sc*mix(2.35,.95,smoothstep(2.,20.,z)),e=0.,ed=0.,m2=0.;for(int k=0;k<8;k++){float a=float(k)*.7854;vec2 o=vec2(cos(a),sin(a))*p*g;vec4 s=texture2D(tC,q+o);float ns=step(.008,s.a)*step(s.a,.075);float di=step(.0035,abs(s.a-c.a))*(1.-ns);e+=di;m2=max(m2,step(.895,s.a));if(k<4){float s1=iz(q+o),s2=iz(q-o);ed=max(ed,smoothstep(.10,.18,abs(s1+s2-2.*i0)/max(i0,1e-4)));}}
        float ink=max(smoothstep(.5,3.2,e),ed*(1.-cielo));ink*=1.-neo;ink*=mix(1.,.35,smoothstep(16.,42.,z)*(1.-cielo));
        /* la lontananza a strati, coi puntini della stampa sul bordo di ogni strato */
        vec2 r=gl_FragCoord.xy/(sc*2.6);r=mat2(.866,-.5,.5,.866)*r;float pu=(sin(r.x*3.1416)*sin(r.y*3.1416)+1.)*.5;float f=clamp((z-4.5)/27.,0.,1.);f=floor(pow(f,.8)*6.+pu*.9)/6.;vec3 o=mix(c.rgb,uLon,min(.93,f*1.05)*(1.-cielo)*(1.-neo*.6)*(1.-mano));
        /* i tuoi guanti neri: il segno fra un dito e l'altro e' colorato, e il bordo prende il neon */
        vec3 ik=mix(uInk,uLon*.35,min(.6,f*.6)*(1.-mano));if(mano>.5){o=vec3(.075,.03,.13)+uN2*.10*smoothstep(.35,.0,u.y);ik=mix(uN1,vec3(1.),.25);ink*=.92;}
        o=mix(o,ik,ink);
        /* il neon acceso da dietro */
        vec3 gl=texture2D(tA,u).rgb*.62+texture2D(tB,u).rgb*.95;o=1.-(1.-o)*(1.-clamp(gl,0.,.92)*(1.-ink*.55));
        /* le linee d'azione: quando il predatore sei tu */
        vec2 d=(u-.5)*vec2(p.y/p.x,1.);float l=length(d),an=atan(d.y,d.x),k=floor(an*26.),t12=floor(tt*20.),lung=.44+.26*h(vec2(k,t12)),li=smoothstep(.62,.70,h(vec2(k,t12+3.)))*smoothstep(lung,lung+.10,l)*smoothstep(.0,.25,.5-abs(fract(an*26.)-.5)-.12*lung/max(l,.01));o=mix(o,mix(uN2,vec3(1.),.45),li*uFame*.9);
        /* il nastro: un'ombra di colore ai lati, la grana, gli angoli */
        {float k=.62*(1.-ink)*(1.-mano)*(1.-f*.7);o.r=mix(o.r,texture2D(tC,q+vec2(2.1,.9)*p*sc).r,k);o.b=mix(o.b,texture2D(tC,q-vec2(1.7,-.8)*p*sc).b,k);}o+=(h(gl_FragCoord.xy+b*13.)-.5)*.055;o*=1.-.62*smoothstep(.40,1.0,length((u-.5)*vec2(1.45,1.25)));{float g=h(vec2(floor(u.x*760.),b8));o=mix(o,vec3(.93,.90,.82),step(.9988,g)*step(h(vec2(g,b8)),u.y)*.55);}gl_FragColor=vec4(o,1.);}`,
      { tC: v(null), tD: v(null), tA: v(null), tB: v(null), p: v(new T.Vector2()), cn: v(.1), cf: v(100), tt: v(0), uFame: v(0), sc: v(1), uLon: v(new T.Vector3()), uInk: v(raw(INK)), uN1: v(new T.Vector3(1, 1, 1)), uN2: v(new T.Vector3(1, 1, 1)) });
    this.fq = new FullScreenQuad(null); this.s = new T.Vector2();
  }
  /* gli shader dei passaggi, prima di cominciare: ognuno per la tela su cui disegna */
  async scalda(R) { this.misura(R); const q = new T.PlaneGeometry(2, 2), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); for (const [L, d] of [[[this.mP, this.mB], this.a], [[this.mF], null]]) { R.setRenderTarget(d); const s = new T.Scene(); L.forEach(m => s.add(new T.Mesh(q, m))); try { await (R.compileAsync ? R.compileAsync(s, c) : R.compile(s, c)); } catch (e) { } } R.setRenderTarget(null); }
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
