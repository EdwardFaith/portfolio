/* =========================================================
   CHI ABITA LA PIAZZA
   le sagome nere (l'uomo con la valigia, la donna, il vecchio col bastone,
   la cappa vuota), qualche coniglio seduto, le lumache col berretto. Le
   forme le scolpisce scolpisci.mjs e stanno in creature.bin; qui si
   vestono con la stessa luce della citta' (notte04/luce.js) e si piegano.
   Le sagome camminano con lo scheletro: passo() dice dove vanno i piedi,
   da li' si ricavano anca, ginocchio e caviglia, e il piede che sta a
   terra non scivola. Uccise, si sciolgono in fumo d'inchiostro.
   ========================================================= */
import * as T from 'three';

const FILE = new URL('./creature.bin?v=3', import.meta.url).href;
let dati = null;
export const scarica = () => dati || (dati = fetch(FILE).then(r => { if (!r.ok) throw new Error('creature.bin ' + r.status); return r.arrayBuffer(); }).catch(e => { dati = null; throw e; }));
function apri(b) {
  const h = new DataView(b).getUint32(0, true), Q = {}; let o = 4 + h;
  for (const q of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)))) {
    const A = new Uint16Array(b, o, q.n * 4); o += q.n * 8; const N = new Int8Array(b, o, q.n * 4); o += q.n * 4; const I = new Uint16Array(b, o, q.i); o += Math.ceil(q.i * 2 / 4) * 4;
    const P = new Float32Array(q.n * 3), M = new Uint8Array(q.n * 4); for (let i = 0; i < q.n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = q.lo[k] + A[i * 4 + k] / 65535 * q.gr; M[i * 4] = A[i * 4 + 3] >> 8; M[i * 4 + 1] = (A[i * 4 + 3] & 255) >> 4; }
    Q[q.nome] = { P, N, M, I };
  }
  return Q;
}

/* ================= IL PASSO =================
   f: a che punto e' il passo (0-1) · A: quanto e' lungo mezzo passo · w: quanto cammina (0 fermo, 1 in cammino)
   -> G1, G2: per ogni gamba anca, ginocchio, caviglia; il quarto numero e' quanto scende il bacino (G1) e l'angolo di quello che ha in mano (G2) */
const L1 = .43, L2 = .452, ANCA = .95, CAV = .07, ST = .62;
const lim = (v, a, b) => v < a ? a : v > b ? b : v, sm = u => u * u * (3 - 2 * u);
function piede(f, A) {
  f -= Math.floor(f);
  if (f < ST) { const u = f / ST, s = lim((u - .56) / .44, 0, 1), t = lim(1 - u / .16, 0, 1); return [A * (1 - 2 * u), CAV + .085 * s * s, .78 * s * s - .26 * t]; }
  const u = (f - ST) / (1 - ST), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); return [A * (2 * e - 1), CAV + .085 * (1 - u) * (1 - u) + .062 * Math.sin(Math.PI * u), .78 * (1 - sm(u)) - .26 * sm(u)];
}
export function passo(f, A, w, G1, G2, molle = 0) {
  const giu = -(.012 + molle) - w * (.022 + .020 * Math.cos(12.566 * f)) * (A / .3);
  for (const k of [0, 1]) {
    const [z, y, pi] = piede(f + k * .5, A), Z = z * w - .006, Y = CAV + (y - CAV) * w - ANCA - giu, d = Math.min(L1 + L2 - .0015, Math.hypot(Z, Y)), gi = Math.PI - Math.acos(lim((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)), an = Math.atan2(-Z, -Y) - Math.acos(lim((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), G = k ? G2 : G1;
    G[0] = an; G[1] = gi; G[2] = pi * w - an - gi;
  }
  G1[3] = giu; return giu;
}
/* quanti passi al secondo per andare a v senza scivolare */
export const ritmo = (v, A) => v * ST / (2 * A);

/* la pelle: comune a tutti. vM.x = quanta luce ci arriva, vM.y = la materia */
const PELLE = /* glsl */`
  varying vec3 vP,vN,vL; varying vec2 vM; flat varying float vMa; varying vec4 vK;                              // vK: tinta (0 osso, 1 nero), seme, quanto svanisce, quanto e' sveglio
  float gr3(vec3 p,vec3 n,float s){vec3 w=abs(n);w/=w.x+w.y+w.z;return texture2D(uGrana,p.zy*s).r*w.x+texture2D(uGrana,p.xz*s).g*w.y+texture2D(uGrana,p.xy*s).r*w.z;}
  void main(){
    float PS=PELO;vec3 n=normalize(vN),V=normalize(vP-uCam),l=vL*PS;float m=floor(vMa+.5),ao=vM.x;
    float g=gr3(l,n,1.7),g2=gr3(l+3.,n,6.1),g3=gr3(l+7.,n,.55);
    if(vK.z>.001&&gr3(vP,n,.9)*.7+g2*.5<vK.z*1.25)discard;
    // il pelo: ciocche che scendono
    float ci=texture2D(uGrana,vec2(atan(l.x,l.z)*2.1,l.y*.55)).g;
    vec3 al,em=vec3(0.);float lu=0.,li=.18;
    if(m<.5){vec3 osso=mix(vec3(.15,.135,.12),vec3(.25,.23,.20),g);al=mix(osso,vec3(.030,.027,.031),smoothstep(.0,1.,vK.x+(g3-.5)*.9*step(.02,vK.x)*step(vK.x,.98)));al*=.45+.95*ci*mix(.7,1.2,g2);
      float co=texture2D(uGrana,vec2(atan(l.x,l.z)*.9,l.y*.10+l.z*.05)).b,sa=smoothstep(.60,.74,co*.75+g3*.30+g2*.12);al=mix(al,vec3(.085,.006,.007),sa*.9);al*=.55+.75*smoothstep(.0,.5,g2+.25*ci);li+=sa*.6;}
    else if(m<1.5){al=mix(vec3(.17,.012,.012),vec3(.34,.050,.040),g)*(.5+g2);li=.75;}
    else if(m<2.5){al=mix(vec3(.50,.44,.33),vec3(.22,.15,.09),smoothstep(.35,.7,g))*(.6+.6*g2);li=.4;}
    else if(m<3.5){al=vec3(.02);lu=1.;li=1.;}
    else if(m<4.5){al=mix(vec3(.30,.10,.09),vec3(.17,.035,.035),g)*(1.-.75*vK.x);li=.25;}
    else if(m>5.5&&m<6.5){float ru=texture2D(uGrana,l.zy*vec2(2.6,1.3)).g;al=mix(vec3(.030,.105,.070),vec3(.26,.27,.12),smoothstep(.35,.85,g*.6+n.y*.35+(vL.z-.2)*.5))*(.35+1.2*ru);al=mix(al,vec3(.20,.045,.030),smoothstep(.62,.8,g3)*.5);al*=.35+.65*smoothstep(.0,.05,vL.y);li=1.9;}
    else if(m>6.5&&m<7.5){float an=atan(vL.z+.135,vL.y-.262),sg=length(vL.yz-vec2(.262,-.135)),q=fract(an*4.62+sg*7.+g*.5),ri=smoothstep(.10,.0,min(q,1.-q))*smoothstep(.35,.6,g2+.25);al=mix(vec3(.40,.042,.030),vec3(.17,.012,.014),smoothstep(.25,.75,g))*(.35+.95*ao);al=mix(al,vec3(.012,.006,.007),ri*.92);al*=mix(.35,1.,smoothstep(.0,.55,ao));li=.85;}   // rosso corallo e le righe di china, come nel disegno
    else if(m>7.5){vec2 q=vL.xz*150.;float sp=abs(fract((q.x+abs(fract(q.y*.12)-.5)*9.)*.5)-.5);al=mix(vec3(.050,.045,.040),vec3(.155,.135,.105),smoothstep(.12,.34,sp))*(.55+.7*g2);li=.12;}
    else{al=vec3(.034,.031,.036)*(.45+1.1*g)*(.6+.8*texture2D(uGrana,vec2(atan(l.x,l.z)*1.3,l.y*.12)).r);al=mix(al,vec3(.10,.075,.055),smoothstep(.62,.95,1.-l.y*.9)*g*.8);li=.35;}
    float ombra=mix(.18,1.,ao*ao);vec3 L=neon(vP,n)*(.55+.45*max(0.,n.y+.3))+cielo(n)*1.4;vec3 c=al*L*ombra*2.1;
    vec3 r=reflect(V,n);float fr=pw(1.-max(0.,-dot(V,n)),3.);
    c+=(luceQui(vP.xz+r.xz*4.).rgb*exp(-max(0.,vP.y)*.05)+coloreAria(r))*(li*(.06+.5*fr)+fr*.16)*ombra*(.5+g2);
    EXTRA
    if(lu>.5){float b=.75+.25*sin(uT*1.7+vK.y*40.),am=step(.988,sin(uT*.53+vK.y*70.));vec3 oc=OCCHIO;c+=oc*(.25+2.4*pw(max(0.,-dot(V,n)),1.5))*b*(1.-am)*vK.w;c+=vec3(.9)*pw(max(0.,dot(r,normalize(vec3(-.4,.7,.5)))),40.);}
    gl_FragColor=vec4(aria(c,vP),1.);
  }`;

/* i corpi: spalla e gomito (sinistra e destra), il collo, e cosa portano in mano (dove lo tengono) */
export const CORPI = {
  uomo: { sp: [.195, 1.44, -.015], go: [[.262, 1.155, -.03], [.262, 1.155, -.03]], collo: [1.50, -.01], mano: [.300, .735, .024], coda: 1 },
  donna: { sp: [.165, 1.425, -.015], go: [[.250, 1.150, -.045], [.250, 1.150, -.045]], collo: [1.48, -.01], mano: [0, 0, 0], coda: .8 },
  vecchio: { sp: [.190, 1.345, .085], go: [[.265, 1.075, .050], [.285, 1.085, .080]], collo: [1.40, .10], mano: [.276, .885, .300], coda: 1 },
  cappa: { sp: [.185, 1.455, -.015], go: [[.268, 1.140, -.01], [.268, 1.140, -.01]], collo: [1.50, -.02], mano: [0, 0, 0], coda: 1.15 }
};
export const NOMI_CORPI = Object.keys(CORPI);

export async function creaCreature({ g, L, hi }) {
  const Q = apri(await scarica()), U = L.U;
  const geo = q => { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.BufferAttribute(q.P, 3)); G.setAttribute('normal', new T.BufferAttribute(q.N, 4, true)); G.setAttribute('aM', new T.BufferAttribute(q.M, 4)); G.setIndex(new T.BufferAttribute(q.I, 1)); return G; };
  const pelle = (pelo, extra = '', occhio = 'vec3(1.9,.10,.04)') => PELLE.replace('PELO', pelo.toFixed(2)).replace('EXTRA', extra).replace('OCCHIO', occhio);
  const posa = (G, m, max, nomi, rif = true) => { const at = nomi.map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); G.setAttribute(k, a); return a; }); G.instanceCount = 0; const q = new T.Mesh(G, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.raycast = () => { }; if (rif) q.layers.enable(1); g.add(q); return { m: q, max, at, scrivi(i, ...v) { v.forEach((w, k) => at[k].array.set(w, i * 4)); }, invia(n) { G.instanceCount = n; q.visible = n > 0; for (const a of at) a.needsUpdate = true; } }; };
  // il quarto numero della normale (quanto segue la testa) three non lo passa: un attributo suo
  const peso = (S, q) => { const w = new Uint8Array(q.P.length / 3); for (let i = 0; i < w.length; i++) w[i] = Math.max(0, q.N[i * 4 + 3]) * 2; S.m.geometry.setAttribute('aW', new T.BufferAttribute(w, 1, true)); return S; };
  /* due copie di ogni specie: quella fitta per chi ti sta vicino (solo sul computer), quella leggera per gli altri.
     metti(vicino, ...numeri) sceglie da se'; invia() chiude il conto del fotogramma */
  const due = (fa, max, vicini) => {
    const lon = fa(0, max), vic = hi ? fa(1, vicini) : null; let a = 0, b = 0;
    return { max, lon, vic, metti(v, ...n) { if (v && vic && b < vicini) vic.scrivi(b++, ...n); else if (a < max) lon.scrivi(a++, ...n); }, invia() { lon.invia(a); vic && vic.invia(b); a = b = 0; } };
  };

  /* ---------------- LE SAGOME ----------------
     iP: dove e quanto grande · iR: verso, testa di lato, testa su/giu', quanto e' piegato in avanti · iG iH: le gambe (vedi passo) ·
     iB: braccio sinistro, gomito, braccio destro, gomito · iK: quanto si e' sciolto, seme, quanto e' bianco (l'omino sul filo), braccia aperte */
  const n3 = (x, y, z) => `vec3(${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)})`, n2 = (x, y) => `vec2(${x.toFixed(4)},${y.toFixed(4)})`;
  const SCHELETRO = (nome, D) => /* glsl */`
    attribute vec4 aM,iP,iR,iG,iH,iB,iK; attribute float aW; uniform float uT; uniform sampler2D uGrana; varying vec3 vP,vN,vL; varying vec4 vK; varying float vO;
    void giraX(inout vec3 p,inout vec3 n,vec2 k,float a){float c=cos(a),s=sin(a);p.yz-=k;p.yz=mat2(c,s,-s,c)*p.yz+k;n.yz=mat2(c,s,-s,c)*n.yz;}
    void giraY(inout vec3 p,inout vec3 n,vec2 k,float a){float c=cos(a),s=sin(a);p.xz-=k;p.xz=mat2(c,-s,s,c)*p.xz+k;n.xz=mat2(c,-s,s,c)*n.xz;}
    void giraZ(inout vec3 p,inout vec3 n,vec2 k,float a){float c=cos(a),s=sin(a);p.xy-=k;p.xy=mat2(c,s,-s,c)*p.xy+k;n.xy=mat2(c,s,-s,c)*n.xy;}
    void braccio(inout vec3 p,inout vec3 n,float k,float w){
      vec2 a=k<0.?iB.xy:iB.zw;vec3 sp=${n3(...D.sp)}*vec3(k,1.,1.),go=(k<0.?${n3(...D.go[0])}:${n3(...D.go[1])})*vec3(k,1.,1.);
      giraX(p,n,go.yz,a.y*smoothstep(go.y+.07,go.y-.05,p.y)*w);giraX(p,n,sp.yz,a.x*w);giraZ(p,n,sp.xy,k*iK.w*w);
    }
    void main(){
      vec3 p=position,n=normal.xyz;vL=position;float m=aM.y,w=aW,sc=iK.x,ph=uT*(.9+.4*iK.y)+iK.y*40.,k=p.x<0.?-1.:1.,sopra=smoothstep(.92,1.16,p.y);vO=aM.x/255.;
      // il respiro: il petto si alza, le spalle con lui
      float re=sin(ph)*(1.-w);p+=n*re*.0045*smoothstep(1.0,1.2,p.y)*smoothstep(1.55,1.35,p.y);
      if(m>2.5&&m<3.5){vec3 g=k<0.?iG.xyz:iH.xyz;giraX(p,n,vec2(.07,-.012),g.z*smoothstep(.135,.075,p.y));giraX(p,n,vec2(.52,.008),g.y*smoothstep(.585,.455,p.y));giraX(p,n,vec2(.95,0.),g.x*smoothstep(1.02,.90,p.y));sopra=0.;}
      else if(m>1.5&&m<2.5){braccio(p,n,k,smoothstep(1.52,1.40,p.y));sopra=1.;}
      else if(m>4.5){vec3 h=${n3(...D.mano)},h2=h,q=n;braccio(h2,q,1.,1.);giraX(p,n,h.yz,iH.w);p+=h2-h;sopra=1.;}
      else if(m<.5){
        // la stoffa: segue la gamba che va avanti, resta indietro quando torna, e l'orlo ondeggia
        float giu=smoothstep(.98,.30,p.y),l=mix(iG.x,iH.x,smoothstep(-.13,.13,p.x)),r=max(0.,.98-p.y);float av=-l*r*mix(.42,.80,smoothstep(-.10,.14,p.z*sign(-l)));
        p.z+=av*${D.coda.toFixed(2)}*giu;p.y+=abs(av)*.16*giu;float on=sin(ph*1.7+p.y*7.+atan(p.x,p.z)*2.);p.xz+=n.xz*on*.012*giu;p.z-=giu*giu*.030*length(iG.xy)*.6;
      }
      if(w>.001){vec2 c=${n2(...D.collo)};giraX(p,n,c,iR.z*w);giraY(p,n,vec2(0.,c.y),iR.y*w);giraZ(p,n,vec2(0.,c.x),.045*sin(uT*.41+iK.y*30.)*w);}
      // il busto gira contro il bacino, e pende un poco dalla parte del piede che porta
      float tw=(iG.x-iH.x);giraY(p,n,vec2(0.),(sopra*.20-(1.-sopra)*.05*smoothstep(.3,.9,p.y))*tw);giraX(p,n,vec2(.98,0.),iR.w*sopra);p.x+=sopra*.0;p.x+=(iH.y-iG.y)*-.020*smoothstep(.0,.9,p.y);
      p.y+=iG.w*(m>2.5&&m<3.5?1.:mix(.55,1.,smoothstep(.1,.9,p.y)));
      // si scioglie: sale, si torce, si sfilaccia
      if(sc>0.){vec2 u=vec2(position.x*1.3+iK.y*7.,position.y*.55);vec3 f=texture2D(uGrana,u+uT*.03).rgb-.5,f2=texture2D(uGrana,u*2.7+position.z-uT*.05).rgb-.5;float q=clamp(sc*1.5-(1.-position.y/1.8)*.4,0.,1.);q*=q;p+=vec3(f.r+f2.g*.7,.35+f.g+f2.r*.5,f.b+f2.b)*q*1.15+n*q*.10;giraY(p,n,vec2(0.),q*(position.y-.4)*1.5);}
      p*=iP.w;giraY(p,n,vec2(0.),iR.x);p+=iP.xyz;vP=p;vN=n;vK=iK;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`;
  const NERA = /* glsl */`
    varying vec3 vP,vN,vL; varying vec4 vK; varying float vO;
    void main(){
      vec3 n=normalize(vN),V=normalize(vP-uCam);float g=texture2D(uGrana,vL.xy*1.9+vL.z).r,g2=texture2D(uGrana,vec2(atan(vL.x,vL.z)*.9,vL.y*.35)).g,sc=vK.x,bo=0.;
      if(sc>0.){float q=g*.55+texture2D(uGrana,vL.xy*5.3+vL.z*3.).b*.30+(vL.y/1.8)*.25-.06,t=sc*1.12;if(q<t)discard;bo=smoothstep(.10,.0,q-t)*step(.02,sc);}
      // nera e basta: la luce la prende solo il contorno, bagnato di pioggia
      float fr=pw(1.-abs(dot(V,n)),4.5);vec3 r=reflect(V,n);vec3 c=vec3(.0040,.0034,.0038)*(.5+g2);
      c+=(luceQui(vP.xz+n.xz*2.5).rgb*exp(-max(0.,vP.y)*.05)*.50*tremi(vP.xz)+coloreAria(r)*.55)*fr*(.25+.75*vO)*(.35+.9*g2);
      vec3 osso=vec3(.86,.80,.70)*(.30+.70*smoothstep(-.4,.7,n.x*.4+n.y*.7+.3))*(.75+.4*g);
      if(vK.z>.5){gl_FragColor=vec4(osso*.80,1.);return;}
      c+=vec3(.75,.05,.02)*bo*.55;c=mix(aria(c,vP),aria(c,vP)*.72,1.);gl_FragColor=vec4(c,1.);
    }`;
  const sagome = {};
  for (const nome of NOMI_CORPI) { const m = L.mat('sagoma-' + nome, SCHELETRO(nome, CORPI[nome]), NERA, { side: T.DoubleSide }); sagome[nome] = due((f, n) => { const q = Q[f ? nome : nome + '0']; return peso(posa(geo(q), m, n, ['iP', 'iR', 'iG', 'iH', 'iB', 'iK']), q); }, 6, 3); }
  /* l'ombra sotto i piedi: una macchia che le tiene a terra */
  const oG = new T.InstancedBufferGeometry(); oG.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); oG.setIndex([0, 2, 1, 0, 3, 2]);
  const ombre = posa(oG, L.mat('ombre', 'attribute vec4 iP; varying vec2 vQ; varying float vF; void main(){vQ=position.xz;vF=iP.w;vec3 p=vec3(iP.x+position.x*iP.z,.014,iP.y+position.z*iP.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', 'varying vec2 vQ; varying float vF; void main(){float r=length(vQ);if(r>1.)discard;gl_FragColor=vec4(0.,0.,0.,pw(1.-r,1.4)*vF*.85);}', { transparent: true, depthWrite: false }), 40, ['iP'], false); ombre.m.renderOrder = 2;

  /* ---------------- I CONIGLI, seduti ----------------
     iP: dove (xyz) e quanto grande · iR: verso, testa di lato, testa su/giu', inclinazione · iK: tinta, seme, svanire, occhi */
  const pronti = {}, bipede = (nome, q, perno, max, pelo, respiro, piega = '') => posa(geo(q), pronti[nome] ||= L.mat('creatura-' + nome, /* glsl */`
    attribute vec4 aM,iP,iR,iK,iH; attribute float aW; uniform float uT; varying vec3 vP,vN,vL; varying vec2 vM; flat varying float vMa; varying vec4 vK;
    void giraX(inout vec3 p,inout vec3 n,vec2 k,float a){float c=cos(a),s=sin(a);p.yz-=k;p.yz=mat2(c,s,-s,c)*p.yz+k;n.yz=mat2(c,s,-s,c)*n.yz;}
    void main(){
      vec3 p=position,n=normal.xyz;float w=aW;vL=position;vM=vec2(aM.x/255.,0.);vMa=aM.y;vK=iK;
      float ph=uT*(1.3+iK.y)+iK.y*40.;p+=n*(1.-w)*smoothstep(0.,.2,p.y)*sin(ph)*${respiro};
      ${piega}
      // le orecchie frullano ogni tanto
      vec3 k=vec3(${perno.slice(0, 3).map(v => v.toFixed(3)).join(',')});float su=max(0.,(p.y-k.y)/${(perno[3]).toFixed(3)}-1.)*w,tr=smoothstep(.93,1.,sin(uT*.8+iK.y*50.));p.x+=su*sin(uT*31.)*.012*tr;p.z-=su*.02*sin(ph*.7);
      float a=iR.y*w,c=cos(a),s=sin(a);p-=k;p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;a=iR.z*w;c=cos(a);s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;p+=k;
      a=iR.w;c=cos(a);s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;
      p*=iP.w;a=iR.x;c=cos(a);s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;p+=iP.xyz;vP=p;vN=n;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`, pelle(pelo)), max, ['iP', 'iR', 'iK', 'iH']);
  const PIEGA = /* glsl */`{
      float die=smoothstep(.0,-.14,p.z)*(1.-w),dav=smoothstep(.0,.085,p.z)*(1.-w),alt=smoothstep(.03,.20,p.y);
      giraX(p,n,vec2(.225,.055),iH.y*dav*smoothstep(.27,.12,p.y));giraX(p,n,vec2(.150,-.125),iH.z*die*smoothstep(.24,.07,p.y));
      p.z+=(p.z+.06)*iH.x*.26*(1.-.5*w);p.y+=-iH.x*.075*exp(-pow((p.z+.07)*6.5,2.))*alt-iH.x*.02*alt;
      p.xz+=vec2(sin(uT*17.+iK.y*60.),0.)*.0022*w*smoothstep(.20,.27,p.z)*step(.2,sin(uT*1.3+iK.y*30.));   // il naso
      float su=max(0.,iH.w)*.82,cs=cos(su),sn=-sin(su);vec2 co=vec2(.07,-.17)+vec2(cs*.30-sn*.27,sn*.30+cs*.27);giraX(p,n,vec2(.07,-.17),-su*max(w,smoothstep(-.24,-.05,p.z+p.y*.35)));giraX(p,n,co,su*.92*w);
      float ca=max(0.,-iH.w)*1.5;if(ca>0.){float c=cos(ca),q=sin(ca);p.xy=mat2(c,q,-q,c)*p.xy;n.xy=mat2(c,q,-q,c)*n.xy;p.y+=.115*sin(ca);}
    }`;
  const conigli = due((f, m) => { const q = Q[f ? 'coniglio' : 'coniglio0'], b = bipede('coniglio', q, [0, .37, .10, .16], m, 9, '.0035', PIEGA); peso(b, q); return b; }, 12, 4);

  /* ---------------- LE LUMACHE COL BERRETTO ----------------
     iP dove e quanto grande · iN il muro (la normale), il seme · iV dove va, la fase del passo · iT: la testa di lato e su/giu', quanto si ritira, quanto cammina */
  const ASSI = /* glsl */`attribute vec4 iP,iN,iV,iK; uniform float uT; varying vec3 vP,vN,vL; varying vec2 vM; flat varying float vMa; varying vec4 vK;
    void fuori(vec3 p,vec3 n){vec3 Y=normalize(iN.xyz),Z=normalize(iV.xyz-Y*dot(iV.xyz,Y)),X=cross(Y,Z);vP=iP.xyz+(X*p.x+Y*p.y+Z*p.z)*iP.w;vN=X*n.x+Y*n.y+Z*n.z;vK=iK;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}
    float ALTO(){return .20+.012*sin(uT*2.1+iN.w*40.);}`;
  const mL = L.mat('lumache', ASSI + /* glsl */`attribute vec4 aM,iT; attribute float aW;
    void giraX(inout vec3 p,inout vec3 n,vec2 k,float a){float c=cos(a),s=sin(a);p.yz-=k;p.yz=mat2(c,s,-s,c)*p.yz+k;n.yz=mat2(c,s,-s,c)*n.yz;}
    void main(){
      vec3 p=position,n=normal.xyz;vL=p;vM=vec2(aM.x/255.,0.);vMa=aM.y;float w=aW,ph=iV.w*6.28319,x=sign(p.x+1e-5),rit=iT.z;
      float gu=smoothstep(.40,.22,length(p.yz-vec2(.262,-.135)))*smoothstep(.06,.24,p.y)*(1.-w)*smoothstep(.20,.02,p.z),pi=smoothstep(.10,.0,p.y);
      // l'onda che corre sotto il piede; il corpo si allunga e si raccoglie, il guscio arriva dopo
      float on=sin(p.z*24.+ph*2.);p.y+=pi*max(0.,on)*.014*iT.w;p.x*=1.+pi*.05*sin(p.z*24.+ph*2.+1.)*iT.w;
      float al=sin(ph);p.z+=p.z*(.085*al*iT.w-.20*rit)*(1.-gu)+gu*(-.020*sin(ph-1.1)*iT.w);giraX(p,n,vec2(.08,-.12),gu*(.045*sin(ph-.7)*iT.w+.014*sin(uT*1.1+iN.w*30.)));p.y-=.02*rit*gu;
      // gli occhi in cima ai peduncoli: ondeggiano da soli, e rientrano
      float pd=smoothstep(.385,.60,p.y)*step(.030,abs(p.x))*w*(1.-step(7.5,aM.y)),fr=iN.w*37.+x*1.3;
      p.x+=pd*(.038*sin(uT*.9+fr)+iT.x*.05);p.z+=pd*(.045*sin(uT*.7+fr*1.7)+.03);p.y+=pd*.014*sin(uT*1.6+fr);
      vec3 b=vec3(x*.046,.375,.435);p=mix(p,b+(p-b)*vec3(.9,.12,.4),rit*smoothstep(.38,.44,p.y)*step(.030,abs(p.x))*w*(1.-step(7.5,aM.y)));
      // la testa: ti cerca, sale e scende
      float a=iT.x*w,c=cos(a),s=sin(a);p.z-=.30;p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;p.z+=.30;giraX(p,n,vec2(.18,.28),(iT.y+.05*sin(uT*.6+iN.w*20.)+.35*rit)*w);p.yz-=vec2(.05,.10)*rit*w;
      p.y*=1.-.55*iK.z;p.xz*=1.+.35*iK.z;fuori(p,n);
    }`, pelle(4.2, '', 'vec3(1.25,.95,.38)'));
  const lumache = due((f, m) => { const q = Q[f ? 'lumaca' : 'lumaca0'], b = posa(geo(q), mL, m, ['iP', 'iN', 'iV', 'iK', 'iT']); peso(b, q); return b; }, 8, 3);
  /* la bava: una striscia lucida che resta per terra e si asciuga */
  const NB = hi ? 260 : 110, gB = new T.InstancedBufferGeometry(); gB.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); gB.setIndex([0, 2, 1, 0, 3, 2]); const aB = new T.InstancedBufferAttribute(new Float32Array(NB * 4).fill(-99), 4), aB2 = new T.InstancedBufferAttribute(new Float32Array(NB * 2), 2); gB.setAttribute('iB', aB); gB.setAttribute('iC', aB2); gB.instanceCount = NB;
  const mB = L.mat('bava', `attribute vec4 iB; attribute vec2 iC; varying vec3 vP; varying vec3 vQ; uniform float uT; void main(){float c=cos(iB.z),s=sin(iB.z);vec2 q=position.xz*iC;vQ=vec3(position.xz,(uT-iB.w)/46.);vP=vec3(iB.x+c*q.x+s*q.y,.012,iB.y-s*q.x+c*q.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
    varying vec3 vP,vQ; void main(){float a=(1.-smoothstep(0.,1.,vQ.z))*smoothstep(1.,.45,abs(vQ.x))*smoothstep(1.,.7,abs(vQ.y))*step(0.,vQ.z);if(a<.01)discard;float g=texture2D(uGrana,vP.xz*2.3).r,g2=texture2D(uGrana,vP.xz*.9).g;vec3 V=normalize(vP-uCam),n=normalize(vec3((g-.5)*.7,1.,(g2-.5)*.7)),r=reflect(V,n);
      vec3 c=(luceQui(vP.xz+r.xz*3.).rgb*.55+coloreAria(r)*1.6)*(.25+1.4*smoothstep(.45,.75,g))*a;gl_FragColor=vec4(c,1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false }), meB = new T.Mesh(gB, mB); meB.frustumCulled = false; meB.matrixAutoUpdate = false; meB.raycast = () => { }; meB.renderOrder = 3; g.add(meB);
  let iB = 0; const bava = (x, z, a, la, lu) => { aB.setXYZW(iB, x, z, a, U.uT.value); aB2.setXY(iB, la, lu); iB = (iB + 1) % NB; aB.needsUpdate = aB2.needsUpdate = true; };

  /* ---------------- LA MANO GIGANTE: solo la forma, la veste il cielo (cielo.js) ---------------- */
  const qM = Q[hi ? 'mano' : 'mano0'], mano = new T.BufferGeometry(); mano.setAttribute('position', new T.BufferAttribute(qM.P, 3)); mano.setAttribute('normal', new T.BufferAttribute(qM.N, 4, true)); mano.setAttribute('aM', new T.BufferAttribute(qM.M, 4)); mano.setIndex(new T.BufferAttribute(qM.I, 1));
  return { sagome, ombre, conigli, lumache, bava, mano, U };
}
