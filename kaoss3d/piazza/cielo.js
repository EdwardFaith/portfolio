/* =========================================================
   IL CIELO DELLA PIAZZA — uno schermo grande come la citta'.
   Dietro ai tetti c'e' Charles, scritto in codice: il volto nel
   cappuccio, col suo rilievo vero (la luce gli gira addosso, i lampi
   lo accendono di lato, la testa ti segue piano). Ogni tanto il cielo
   si corrompe e al suo posto si apre un occhio largo come la piazza,
   o una bocca. Quando partono i video sul muro degli schermi, il
   video si prende anche il cielo (piazza.js decide quando).

   Tutto il cielo sta su una griglia di caselle: ogni casella e' una
   lettera, tanto piu' piena quanta luce c'e' dietro, e dentro alla
   lettera si vede la figura vera.
   · Charles: charles.webp (il colore, le palpebre in fondo; il verde
     sono i bulbi, che si disegnano qui) e charles-rilievo.webp (dove
     guarda la pelle e quanto sporge). Vengono dalla testa 3D di
     audio/faccia, fotografata una volta: tools/cielo-charles.
   · l'occhio e la bocca: formule, niente immagini. Sono quelli di
     liminal.exe, rifatti in grande.
   · i video no: niente lettere. Sono una PROIEZIONE, pulita, sulle
     nuvole, col fascio di luce che sale dai tetti. Quello di liminal e'
     una texture; quelli di YouTube stanno in un riquadro dietro alla
     tela (schermi.js): qui si dipinge il colore-chiave e la scena si buca.
   Sotto, contro la foschia, i grattacieli rimasti: solo solai e pilastri.
   ========================================================= */
import * as T from 'three';

const VOLTO = new URL('./charles.webp?v=1', import.meta.url).href, RILIEVO = new URL('./charles-rilievo.webp?v=1', import.meta.url).href;
export const NIENTE = 0, CHARLES = 1, OCCHIO = 2, BOCCA = 3, SPOT = 4, VIDEO = 5;   // che cosa c'e' nel cielo

/* le lettere: 16 per riga, 4 righe, dalla piu' leggera alla piu' piena */
function lettere() {
  const S = '.:-\'"^,;~+=<>/\\|?i!lrcvxzsJYLTFCZUX0123456789KDHNPQRSBGMW&%$#@8§', Q = 32, H = 48, c = document.createElement('canvas'); c.width = Q * 16; c.height = H * 4;
  const f = c.getContext('2d'); f.fillStyle = '#000'; f.fillRect(0, 0, c.width, c.height); f.fillStyle = '#fff'; f.font = `bold ${H * .80}px "DejaVu Sans Mono", Consolas, Menlo, monospace`; f.textAlign = 'center'; f.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) { f.save(); f.beginPath(); f.rect((i % 16) * Q, (i >> 4) * H, Q, H); f.clip(); f.fillText(S[i % S.length], (i % 16 + .5) * Q, ((i >> 4) + .54) * H); f.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

export function creaCielo({ g, L, hi }) {
  const U = L.U, V4 = (...a) => ({ value: new T.Vector4(...a) }), nero = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); nero.needsUpdate = true;
  Object.assign(U, { uLettere: { value: lettere() }, uVolto: { value: nero }, uRil: { value: nero }, uSpot: { value: nero },
    uFig: V4(CHARLES, CHARLES, 0, 0),       // figura A, figura B, quanto B ha gia' preso il posto di A, se si sta disegnando il riflesso per terra
    uGli: V4(0, 0, 0, 0),                   // quanto e' rotto il cielo, il seme dello strappo, quanto c'e' la figura, se Charles e' arrivato
    uCen: V4(.72, .60, 1.1, .95),           // l'altezza del centro, mezzo Charles, mezzo occhio (e bocca), mezzo video
    uTesta: V4(0, 0, 0, 0),                 // quanto e' girata la testa, dove guardano gli occhi
    uPal: V4(0, .34, 0, 0),                 // le palpebre di Charles, la pupilla, quanto e' aperto l'occhio, quanto la bocca
    uSca: { value: new T.Vector2(1, 1) }, uCc: { value: new T.Vector2(.75, .66) } });
  const carica = (k, u, fatto) => new T.TextureLoader().load(u, t => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; U[k].value = t; fatto && fatto(); });
  let arrivati = 0; const conta = () => { if (++arrivati === 2) U.uGli.value.w = 1; }; carica('uVolto', VOLTO, conta); carica('uRil', RILIEVO, conta);
  const metti = (G, m, ord = 0) => { const q = new T.Mesh(G, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.raycast = () => { }; q.renderOrder = ord; q.layers.enable(1); g.add(q); return q; };

  { const m = new T.ShaderMaterial({ uniforms: U, vertexShader: L.volta.vertexShader, side: T.BackSide, depthWrite: false, fragmentShader: L.COMUNE + /* glsl */`
    varying vec3 vD; uniform sampler2D uLettere,uVolto,uRil,uSpot; uniform vec4 uFig,uGli,uCen,uTesta,uPal; uniform vec2 uSca,uCc;
    const vec2 CE=vec2(${hi ? '.0112,.0176' : '.0215,.0335'});                                          // la casella, in radianti
    vec4 gr(vec2 p,float l){return textureLod(uGrana,p,l);}
    float lg(float k){return max(0.,log2(k*256.));}                                                      // che dettaglio serve per una grana di passo k

    /* ---------- CHARLES. p: dove siamo nella figura (0 al centro), px: quanto e' grande un punto dello schermo ---------- */
    const vec2 OC1=vec2(.345,.557),OC2=vec2(.658,.566);const float IR=.0275;
    vec4 charles(vec2 p,float px,out float luce){
      vec2 q0=p/(uCen.y*vec2(.857,1.))*.5+.5;luce=0.;if(min(q0.x,q0.y)<.004||max(q0.x,q0.y)>.996)return vec4(0.);
      float l=max(0.,log2(px*448./uCen.y)),lr=max(0.,l-1.);
      // la testa gira: quello che sporge si sposta di piu'
      vec3 r=textureLod(uRil,q0,lr).rgb;vec2 q=q0-uTesta.xy*(r.b-.60);r=textureLod(uRil,q,lr).rgb;q=q0-uTesta.xy*(r.b-.60);r=textureLod(uRil,q,lr).rgb;
      vec3 c=textureLod(uVolto,vec2(q.x,.125+q.y*.875),l).rgb;
      if(uPal.x>.2&&q.x>.105&&q.x<.855&&q.y>.502&&q.y<.638)c=textureLod(uVolto,vec2(clamp((q.x-.10)/.76,.004,.996)*.5+(uPal.x>.7?.5:0.),(q.y-.50)*.8929),max(0.,l-.5)).rgb;
      c*=c;
      // i bulbi: accesi, gialli, che ti seguono
      vec2 oc=q.x<.5?OC1:OC2,e=(q-oc)*vec2(.857,1.)/IR,v=e-uTesta.zw*vec2(.62,.30);float me=smoothstep(.10,.34,c.g-max(c.r,c.b)*1.2),d=length(v),a=atan(v.y,v.x);c.g=min(c.g,max(c.r,c.b)*1.09);
      vec3 n=vec3(r.xy*2.-1.,0.);n.xy=vec2(r.r,r.g)*2.-1.;n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));float al=smoothstep(.03,.16,r.b);
      // la luce: una luna fredda di tre quarti che gira piano, la citta' rossa da sotto, il petrolio sul bordo
      float w=uT*.11;vec3 K=normalize(vec3(-.55+.30*sin(w),.42,.62));float k1=max(0.,dot(n,K)),bordo=pw(1.-n.z,1.6);
      float k2=pw(max(0.,dot(n,normalize(vec3(.96,.20,.10)))),1.7),k3=pw(max(0.,dot(n,normalize(vec3(-.35,-.92,.22)))),1.5),k4=pw(max(0.,dot(n,normalize(vec3(-.95,.25,.0)))),2.2);
      vec3 o=c*(vec3(.93,1.,.97)*k1*1.35+vec3(.055,.085,.090))+(c*.9+.075)*(vec3(.05,.62,.62)*k2*1.25+vec3(1.10,.075,.035)*k3*1.05)+(c*.5+.055)*vec3(1.05,.09,.05)*k4*.9;
      o+=(c+.05)*vec3(.85,.98,1.05)*uLampo*max(0.,dot(n,normalize(vec3(sin(floor(uGli.y*3.)),.35,.35))))*3.4;
      vec3 iri=mix(vec3(1.,.80,.10),vec3(1.,.40,.015),smoothstep(.25,1.,d))*(.72+.5*gr(vec2(a*.9549,d*.16),1.).r)*(1.-.75*smoothstep(.80,1.02,d))*smoothstep(uPal.y*.9,uPal.y*1.25,d);
      vec3 bul=mix(iri*1.75,vec3(.20,.20,.18)*(1.-.35*length(e*vec2(.5,.9))),smoothstep(.97,1.06,d));bul+=vec3(.9)*smoothstep(.20,.10,length(v-vec2(-.34,.36)));bul*=1.-.55*smoothstep(.10,.75,e.y);
      o=mix(o,max(bul,0.),me);
      // gli occhi fanno luce sulla pelle attorno
      float al1=length((q-OC1)*vec2(.857,1.)),al2=length((q-OC2)*vec2(.857,1.)),gi=(exp(-al1*26.)+exp(-al2*26.))*(1.-uPal.x*.85);o+=(c*.8+.02)*vec3(1.,.62,.08)*gi*.75;
      luce=al*smoothstep(.02,.20,q.y);return vec4(o,al*smoothstep(.0,.17,q.y)*smoothstep(1.,.93,q.y));
    }

    /* ---------- L'OCCHIO: largo come la piazza. Le palpebre sono carne e nuvole, le ciglia fili di codice ---------- */
    float gAp;                                                                                             // quanto e' aperto
    vec4 occhio(vec2 p,float px,out float luce){
      float W=uCen.z;vec2 u=p/W;float pu=px/W,ax=abs(u.x),qq=max(0.,1.-u.x*u.x),ap=gAp;luce=0.;
      float su=.60*pw(qq,.78)*ap+.05*u.x,giu=-.45*pw(qq,1.02)*ap+.035*u.x,ds=u.y-su,dg=giu-u.y;
      vec3 K=normalize(vec3(-.45,.62,.64));
      if(ds<0.&&dg<0.&&qq>0.){
        // il bulbo: una sfera bagnata
        vec2 b=u/1.16;float z=sqrt(max(.03,1.-dot(b,b)));vec3 n=vec3(b,z);
        vec2 ic=uTesta.zw*vec2(.17,.10)+vec2(0.,.03),v=u-ic;float Ri=.415,d=length(v)/Ri,a=atan(v.y,v.x),t=a/6.28318;vec3 c;
        float ombra=mix(.22,1.,smoothstep(0.,.20,-ds))*mix(.55,1.,smoothstep(0.,.09,-dg))*(1.-.55*pw(ax,3.));
        float rp=uPal.y+(gr(vec2(t*5.,.37),0.).r-.5)*.05;
        if(d<1.04){
          float l=lg(pu*3.);
          float f1=gr(vec2(t*9.+.02*sin(d*9.),d*.10+.2),min(l,3.)).g,f2=gr(vec2(t*23.,d*.17),min(l,3.)).b,f3=gr(vec2(t*3.,d*.55+.6),min(l,2.)).r,f=f1*.55+f2*.45;
          float st=.60+(f1-.5)*.34;                                                                          // la stella attorno alla pupilla
          vec3 fuo=mix(vec3(.030,.105,.080),vec3(.26,.52,.34),smoothstep(.34,.72,f))*(.7+.7*f3),den=mix(vec3(.30,.070,.012),vec3(1.10,.52,.07),smoothstep(.30,.70,f))*(.75+.5*f3);
          c=mix(den,fuo,smoothstep(st-.13,st+.13,d));c+=vec3(.75,.80,.50)*pw(smoothstep(.60,.86,f1),2.)*.55*smoothstep(1.,.6,d);
          c*=.42+1.25*smoothstep(-.9,.95,dot(v/Ri,vec2(.45,-.80)));                                            // la luce che attraversa la cornea e si raccoglie dall'altra parte
          c*=smoothstep(1.03,.84,d);c=mix(c,vec3(.018,.030,.026),smoothstep(.86,.97,d)*.8);
          c*=smoothstep(rp*.96,rp*1.22,d);
          // in fondo alla pupilla c'e' Charles che guarda
          if(d<rp*1.05){vec2 q=v/(Ri*rp)*vec2(.56,.50)+vec2(.5,.545);vec3 r=textureLod(uRil,q,1.).rgb,h=textureLod(uVolto,vec2(q.x,.125+q.y*.875),max(0.,log2(pu*380./(Ri*rp)))).rgb;h*=h;float me=smoothstep(.10,.34,h.g-max(h.r,h.b)*1.2);h.g=min(h.g,max(h.r,h.b)*1.05);
            c+=(h*vec3(.55,.66,.62)*(.25+.9*max(0.,r.g*2.-1.+.35))+vec3(1.3,.72,.05)*me)*smoothstep(rp,rp*.62,d)*.62*uGli.w;}
          c=mix(c,vec3(.34,.33,.30)*ombra,smoothstep(.985,1.04,d));
        }else{
          // il bianco: avorio sporco, con le vene che vengono dagli angoli
          vec2 vq=u*1.35+(gr(u*.42,2.).rg-.5)*.34;float v1=abs(gr(vq*vec2(.55,1.15),1.).r-.5),v2=abs(gr(vq*vec2(1.3,2.4)+.3,1.).g-.5),ang=smoothstep(.30,.95,ax);
          float v3=abs(gr(vq*vec2(2.6,4.2)+.7,1.).b-.5),ve=smoothstep(.034+.022*ang,.0,v1)*(.40+.60*ang)+smoothstep(.030,.0,v2)*.55*(.25+.75*ang)+smoothstep(.022,.0,v3)*.30*ang;
          c=mix(vec3(.56,.54,.46),vec3(.36,.13,.095),ang*.72)*(.18+1.02*pw(dot(n,K),1.35))*(.62+.36*gr(u*1.1,1.).r);c=mix(c,vec3(.46,.022,.014),min(1.,ve)*.85);
          c=mix(c,vec3(.36,.055,.040),smoothstep(-.86,-.97,u.x));c*=mix(.50,1.,smoothstep(1.02,1.30,d));
        }
        c*=ombra;
        // il muro degli schermi si specchia sulla cornea
        vec2 h=(v-Ri*vec2(-.40,.42))/Ri*vec2(1.,1.25)+vec2(v.y*.22,0.);vec2 hc=h/vec2(.155,.115),hi_=floor(hc),hf=abs(fract(hc)-.5);float sp=smoothstep(.31,.20,abs(h.x))*smoothstep(.23,.13,abs(h.y))*smoothstep(.44,.36,hf.x)*smoothstep(.42,.32,hf.y);
        c+=vec3(.62,.92,.96)*sp*(.35+.65*h1(hi_.x*3.1+hi_.y*7.7+floor(uT*9.)))*.85;c+=vec3(.9,.95,.9)*smoothstep(.055,.02,length((v-Ri*vec2(.34,-.46))/Ri))*.8;
        c+=vec3(.75,.80,.76)*smoothstep(.020,.004,abs(dg+.014))*(.35+.65*gr(vec2(u.x*2.2,uT*.01),1.).r)*.55*step(.05,ap);             // la lacrima sul bordo
        luce=1.;return vec4(max(c,0.),1.);
      }
      // fuori: le palpebre. La carne si piega seguendo il taglio, e si perde nella notte
      bool sop=ds>=0.&&(qq<=0.||ds>0.);float s=max(0.,sop?ds:dg)+max(0.,ax-1.)*.8,lar=sop?.46:.26,k=s/lar;if(k>1.)return vec4(0.);
      vec2 w=vec2(u.x*(1.-.35*s)*1.1,s);float n1=gr(vec2(w.x*.55,w.y*1.9+.1),lg(pu*1.9)).r,n2=gr(vec2(w.x*1.7,w.y*5.2),lg(pu*5.2)).g,n3=gr(vec2(w.x*1.7,w.y*5.2+.035),lg(pu*5.2)).g;
      float pie=s/lar*4.2+n1*1.5,on=.5+.5*cos(pie*6.2832*.5),rug=clamp(.5+(n2-n3)*3.2,0.,1.);
      vec3 c=mix(vec3(.030,.0065,.0060),vec3(.30,.055,.034),on*.55+rug*.45)*(.35+.9*exp(-s*5.));
      c+=vec3(.95,.20,.10)*exp(-s*s/.00040)*(.30+.5*rug);                                                      // il bordo bagnato
      c+=vec3(.10,.30,.29)*pw(max(0.,n2-.52)*2.4,2.)*(sop?.5:.2);
      float fa=(1.-smoothstep(.30,1.,k+(n1-.5)*.35))*(1.-smoothstep(1.02,1.22,ax));
      // le ciglia
      float xb=u.x-s*u.x*(sop?.95:.5)-s*s*u.x*1.2,nc=sop?17.:13.,ci=floor(xb*nc),cf=fract(xb*nc)-.5,lu=(sop?.34:.13)*(.62+.5*h1(ci*3.3+7.))*step(abs(ci+.5)/nc,.93),sot=smoothstep(.17,.05,abs(cf+(h1(ci)-.5)*.4)/(1.05-min(1.,s/lu)*.92))*step(s,lu)*step(.12,ap);
      c=mix(c,vec3(.002,.003,.003),sot);c+=vec3(.55,.10,.05)*sot*smoothstep(.03,.0,s)*.4;fa=max(fa,sot*.92);
      luce=fa;return vec4(c,fa);
    }

    /* ---------- LA BOCCA: le labbra rosse di liminal, i denti d'osso, in gola il codice che cade ---------- */
    vec3 dente(float a,float b,float dep,float seme){
      float s=h1(seme*2.7+1.),t=pw(cos(a*1.36),.62),x=smoothstep(1.,.80,abs(a)),l=(.16+.84*t)*(.40+.60*smoothstep(0.,.42,b));float m=gr(vec2(seme*.37+a*.05,b*.16),0.).r,r=gr(vec2(seme*.21+a*.30,b*.030),0.).g,cr=abs(gr(vec2(seme*.53+a*.10,b*.07),0.).b-.5);
      vec3 c=mix(vec3(.30,.235,.110),vec3(.66,.665,.545),smoothstep(.02,.62,b+(m-.5)*.7))*l*(.55+.75*m)*(.62+.60*r)*(.74+.36*s);
      c*=mix(.42,1.,smoothstep(.0,.022,cr));c=mix(c,vec3(.075,.040,.018),smoothstep(.34,.02,b)*.72*(.4+m));c=mix(c,c*vec3(.62,.74,.76),smoothstep(.78,1.,b)*.7);
      c+=vec3(.72,.90,.90)*exp(-pw(abs(a+.36+(r-.5)*.12)/.065,2.))*smoothstep(.05,.3,b)*smoothstep(.98,.45,b)*.55+vec3(.75,.07,.03)*exp(-pw(abs(a-.62)/.18,2.))*.13;return c*x*(.10+.90*pw(dep,1.9));
    }
    vec4 bocca(vec2 p,float px,out float luce){
      float W=uCen.z*.94;vec2 u=vec2(p.x,-p.y)/W;float pu=px/W,x=u.x,y=u.y-.04,ax=abs(x),o=uPal.w;luce=0.;float qo=1.-pw(ax,2.4);
      float g0=exp(-dot(u*vec2(.8,1.),u*vec2(.8,1.))*2.6);
      float yc=-.15*x*x*(1.-.45*o)+.02,so=pw(qo,.5),Wi=.865-.05*o,xi=x/Wi,qi=1.-pw(abs(xi),2.5),si=pw(qi,.55),arco=.055*exp(-x*x/.022)*(1.-.4*o);
      float yOT=yc-(.27+.48*o)*so+arco,yOB=yc+(.31+.56*o)*so,yIT=yc-(.075+.47*o)*si,yIB=yc+(.070+.52*o)*si;
      if(qo<=0.||y<yOT||y>yOB){                                                                              // attorno: il fiato rosso, la pelle che si tira
        float s=qo<=0.?.3+ax-1.:max(yOT-y,y-yOB),n1=gr(vec2(x*.8,s*1.6),lg(pu*1.6)).r,f=exp(-s*5.5)*g0*(.4+1.1*n1);luce=0.;return vec4(vec3(.20,.022,.014)*f*(.7+.9*o),min(.75,f*1.6));}
      if(qi<=0.||y<yIT||y>yIB){
        // le labbra: un tubo bagnato, con le pieghe
        bool sopra=y<yc;float tt=qi<=0.?clamp(abs(y-yc)/max(.01,sopra?yc-yOT:yOB-yc),0.,1.):sopra?(yIT-y)/max(.01,yIT-yOT):(y-yIB)/max(.01,yOB-yIB);tt=clamp(tt,0.,1.);
        float l=lg(pu*3.),pi1=gr(vec2(x*2.7+(tt-.5)*x*.35,tt*.05+(sopra?.2:.7)),min(l,3.)).g,pi2=gr(vec2(x*6.5,tt*.09+.4),min(l+1.,4.)).b,pieg=pi1*.6+pi2*.4,an=(tt-.42+(pieg-.5)*.16)*3.1416;
        vec3 n=normalize(vec3((pieg-.5)*2.4,sopra?sin(an):-sin(an),max(.05,cos(an)))),K=normalize(vec3(-.35,.72,.60)),H=normalize(K+vec3(0.,0.,1.));
        float di=max(0.,dot(n,K)),sp=pw(max(0.,dot(n,H)),26.),sp2=pw(max(0.,dot(n,normalize(vec3(.55,-.5,.75)))),18.);
        vec3 c=vec3(.33,.0062,.0052)*(.035+1.15*pw(di,2.6))*(.20+1.30*smoothstep(.22,.74,pieg));c+=vec3(.62,.80,.80)*pw(sp,2.2)*smoothstep(.44,.70,pieg)*1.1+vec3(.05,.42,.42)*sp2*.55+vec3(.60,.035,.018)*pw(1.-n.z,3.)*.30;
        c*=smoothstep(0.,.13,tt)*.85+.15;float bo=smoothstep(1.,.90,tt);c*=.35+.65*bo;luce=1.;return vec4(c,smoothstep(1.,.965,tt)*smoothstep(1.,.985,ax));
      }
      float th=asin(clamp(x/(Wi*.985),-1.,1.)),dep=cos(th),ombra=smoothstep(0.,.10,y-yIT)*.7+.3;
      float sU=th/1.5708*4.7,iU=floor(sU),aU=(sU-iU)*2.-1.,k=abs(iU+.5);float canU=step(2.,k)*step(k,3.);float al=k<1.?1.:k<2.?.86:k<3.?1.02:.70;
      float gU=.03+.07*aU*aU,tU=yIT+gU*(.5+.5*o),HU=(.23+.10*o)*pw(dep,.55)*al*smoothstep(0.,.10,yIB-yIT+.06),bU=canU>.5?tU+HU*(.72+(.28+.55*o)*(1.-abs(aU))):tU+HU*(1.-.24*pw(abs(aU),2.5)-.05*h1(iU*5.3));
      float sL=th/1.5708*5.3,iL=floor(sL),aL=(sL-iL)*2.-1.,kL=abs(iL+.5),canL=step(2.,kL)*step(kL,3.);float gL=.025+.06*aL*aL,oL=yIB-gL*(.5+.5*o),HL=(.16+.07*o)*pw(dep,.6)*(canL>.5?1.05:1.),cL=canL>.5?oL-HL*(.7+(.3+.6*o)*(1.-abs(aL))):oL-HL*(1.-.24*pw(abs(aL),2.5));
      luce=1.;
      if(y<tU){float q=.35+.65*cos(aU*1.35);return vec4(vec3(.24,.013,.010)*q*(.3+.9*dep)*ombra+vec3(.5,.65,.65)*pw(q,18.)*.07*dep,1.);}
      if(y<bU)return vec4(dente(aU,(y-tU)/max(.01,bU-tU),dep,iU)*ombra*1.05,1.);
      if(y>oL){float q=.35+.65*cos(aL*1.35);return vec4(vec3(.19,.010,.008)*q*(.2+.8*dep),1.);}
      if(y>cL)return vec4(dente(aL,(oL-y)/max(.01,oL-cL),dep,iL+31.)*.78*smoothstep(-.02,.20,y-bU),1.);
      // dentro: la gola che si stringe ad anelli, la lingua, il codice che cade nel buio
      vec2 gq=vec2(x/.62,(y-(yIT+yIB)*.5+.02)/max(.05,(yIB-yIT)*.46));float gr_=length(gq),pr=1./(gr_+.16),an=atan(gq.y,gq.x)/6.2832,ane=.5+.5*sin(pr*5.5-uT*1.3+gr(vec2(an*3.,pr*.05),1.).r*5.);
      vec3 c=mix(vec3(.0015,.0004,.0004),vec3(.200,.0085,.0050),pw(ane,2.2)*smoothstep(.22,1.10,gr_))*smoothstep(.10,1.05,gr_);
      // in fondo alla gola, l'occhio: quello di liminal
      gAp=smoothstep(.55,.95,o);if(gAp>.02){float l0,ks=3.5;vec2 pe=(vec2(p.x,p.y)-vec2(0.,-.075*uCen.z))*ks;vec4 e=occhio(pe,px*ks,l0);c=mix(c,e.rgb*.80,e.a*gAp);}
      float lt=yIB-(.15+.25*o)*pw(max(0.,1.-pw(ax/.56,2.)),.5)*smoothstep(.12,.55,o),tl=(y-lt)/max(.02,yIB-lt);
      if(y>lt&&ax<.56){float b=gr(vec2(x*4.6,tl*1.1),0.).g,b2=gr(vec2(x*9.,tl*2.6),0.).b,so2=1.-.60*exp(-x*x/.0009),di=clamp(1.05-tl*.85-ax*.75,0.,1.);c=vec3(.25,.0100,.0080)*(.10+1.05*di*di)*(.45+.75*b+.35*b2)*so2+vec3(.50,.72,.72)*pw(max(0.,1.-abs(tl-.15-.12*b)*5.),4.)*smoothstep(.45,.8,b)*.34*step(.03,ax);}
      // i fili di bava, fatti di codice
      float cg=floor(x*30.),ch=h1(cg*1.7+3.),kd=(y-bU)/max(.01,(.22+.60*ch)*o),fx=abs(fract(x*30.)-.5-(h1(cg)-.5)*.5+.06*sin(y*9.+uT*.7+cg));if(ch>.62&&kd<1.&&kd>0.)c+=vec3(.20,.62,.58)*smoothstep(.13+.10*(1.-kd),.02,fx)*(.18+.82*pw(1.-kd,2.)+.7*smoothstep(.10,.0,abs(kd-.94)))*(.5+.5*sin(y*30.-uT*4.+cg*2.))*.42;
      return vec4(c,1.);
    }

    /* il bordo di una proiezione: non c'e' cornice, la luce finisce piano */
    float sfuma(vec2 q){vec2 b=smoothstep(vec2(1.),vec2(.80,.72),abs(q));return b.x*b.y;}
    /* che cosa c'e' in quel punto */
    vec4 figura(float t,vec2 p,float px,out float luce){luce=0.;if(t<.5||t>4.5)return vec4(0.);if(t<1.5)return charles(p,px,luce)*uGli.w;if(t<2.5){gAp=uPal.z;return occhio(p,px,luce);}if(t<3.5)return bocca(p,px,luce);
      vec2 q=p/vec2(uCen.w,uCen.w*.5625);if(max(abs(q.x),abs(q.y))>1.)return vec4(0.);luce=1.;vec3 c=textureLod(uSpot,q*.5+.5,0.).rgb;return vec4(c*c,sfuma(q));}

    void main(){
      vec3 d=normalize(vD);float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),G=uGli.x,te=floor(uT*13.);
      // gli strappi: fasce orizzontali che scivolano di lato. Una, piccola, c'e' quasi sempre
      float fa=floor(el/.0405),h0=h1(fa*1.7+te*.31+uGli.y),st=step(1.-G*.55,h0)+step(.994,h1(fa*3.1+floor(uT*5.)*.77))*.25;float az0=az;if(uFig.y>3.5)st=0.;az+=st*(h1(fa*9.1+te)-.5)*(.06+.42*G);
      // la figura sta su un piano, davanti a chi guarda: si legge in ogni punto (dettaglio) e in ogni casella (quale lettera)
      vec3 D1=vec3(d.xy,-d.z);if(st>0.)D1.xz=length(d.xz)*vec2(sin(az),cos(az));
      float z1=D1.y*uCc.y+D1.z*uCc.x;vec2 P=vec2(D1.x,D1.y*uCc.x-D1.z*uCc.y)/max(z1,.05),Q=P;float dav=step(.12,z1),R=z1>.05?length(P):9.;
      // le caselle. Salendo le colonne si stringono e ogni tanto se ne fondono due; dentro alla figura restano tutte uguali
      float su=1./max(.12,cos((floor(el/CE.y)+.5)*CE.y)),ty=uFig.y;bool den=dav>.5&&(ty<1.5?R<uCen.y*.84:ty<4.?abs(P.x)<uCen.z*.94&&abs(P.y)<uCen.z*.62:max(abs(P.x),abs(P.y)*1.7778)<uCen.w);
      vec2 CC=CE*vec2(den?su:su<1.45?1.:su<2.9?2.:su<5.8?4.:8.,1.);
      vec2 c0=vec2(az,el)/CC,id=floor(c0),f=fract(c0),w=vec2(fwidth(el)/CE.y);float hh=h2(id+3.),lod=max(0.,log2(max(w.x*32.,w.y*48.))),px=w.y*CE.y/max(z1*z1,.1);
      // le nuvole: due strati lenti
      vec2 q0=d.xz/(max(d.y,0.)+.26);float n1=texture2D(uGrana,q0*.052+uT*vec2(.0011,.0006)).r,n2=texture2D(uGrana,q0*.17-uT*vec2(.0009,.0016)).g,nu=n1*.65+n2*.35;
      // quale figura: il cambio parte dal centro e mangia casella dopo casella
      float k=step(h2(floor(id/vec2(5.,3.))+floor(uGli.y*5.))*.45+hh*.15+min(R,1.6)*.28,uFig.z*1.12-.04),tp=mix(uFig.x,uFig.y,k),sc=mix(uSca.x,uSca.y,k);
      if(R<1.9&&(tp<1.5||tp>4.5)){vec2 e=(id+.5)*CC;vec3 D=vec3(cos(e.y)*sin(e.x),sin(e.y),cos(e.y)*cos(e.x));Q=vec2(D.x,D.y*uCc.x-D.z*uCc.y)/max(D.y*uCc.y+D.z*uCc.x,.05)/sc;}P/=sc;px/=sc;
      float vic=exp(-R*R*2.6),alz=smoothstep(-.02,.16,el);
      vec3 ti=tp<1.5?vec3(.46,.62,.60):tp<2.5?vec3(.34,.42,.20):tp<3.5?vec3(.95,.085,.045):vec3(.36,.46,.52);                              // di che colore e' la luce che fa
      vec3 c=mix(vec3(.0030,.0072,.0088),vec3(.0010,.0020,.0030),smoothstep(.1,1.1,el));
      c+=vec3(.010,.030,.034)*pw(nu,2.6)*3.0*(1.-.6*smoothstep(.5,1.3,el));
      float rg=0.;if(R<2.4){float an=atan(P.x,P.y+.001);rg=gr(vec2(an*.4775+uT*.003,uT*.006),1.).r*gr(vec2(an*1.2732-uT*.004,.5),1.).g;}
      c+=ti*(vic*pw(nu,1.8)*.20+pw(rg*2.1,3.)*exp(-R*1.5)*.115*(.5+nu))*uGli.z;                                                             // la sua luce nelle nuvole, e i raggi
      c+=(vec3(.018,.050,.052)+vec3(.120,.018,.010)*pw(max(0.,cos(az0)),3.))*exp(-max(0.,el)*6.5)*(.55+.9*n1)*smoothstep(-.12,.02,el);       // l'orizzonte: petrolio, e sangue a nord

      float ca=0.,forza=0.,lu1=0.,ve=smoothstep(.34,.80,nu)*(tp<1.5?.62:.40);vec3 co=vec3(0.);
      if(dav>.5&&tp<4.5&&R<(tp<1.5?uCen.y*1.36:uCen.z*1.30)){
        vec4 F=figura(tp,P,px,lu1);co=F.rgb;ca=F.a;
        if(G>.08||st>0.){float l0;vec2 e=vec2(.012+.05*G,0.);co.r=figura(tp,P+e,px,l0).r;}
        // la lettera della casella: per Charles segue il suo volto, per gli altri basta che sia piena
        forza=.45*ca;if(tp<1.5){vec2 qc=clamp(Q/(uCen.y*vec2(.857,1.))*.5+.5,0.,1.);vec3 m=textureLod(uVolto,vec2(qc.x,.125+qc.y*.875),max(3.,log2(CE.y*448./uCen.y)-1.)).rgb;forza=max(m.r,max(m.g,m.b));forza*=forza*ca;}
        co*=(1.-ve*(tp>3.5?.40:.85))*uGli.z;if(tp<3.5)co=mix(co,vec3(max(co.r,max(co.g,co.b)))*vec3(.9,.95,.9),step(.988,h1(id.y+te*.7))*.5);
      }
      // il codice che cola: colonne sparse in tutto il cielo, fitte attorno alla figura
      float cx=id.x,hc=h1(cx*.731+4.),vv=.6+2.2*h1(cx*1.93),lu=26.+50.*h1(cx*.37),fas=fract((-id.y*.5)/lu*2.+hc*9.+uT*vv/lu*5.),fitta=mix(.085,.60,exp(-R*R*1.5));
      float pio=step(hc,fitta)*pw(1.-fas,5.)*alz*(1.-smoothstep(.95,1.35,el));vec3 cp=mix(vec3(.10,.42,.40),vec3(.85,.07,.04),step(tp>2.5&&tp<3.5?.35:.80,h1(cx*2.7)))*(.35+.65*uGli.z);cp=mix(cp,vec3(.85,.95,.88),smoothstep(.05,.0,fas));
      float ap=pio*(1.-ca*(tp>3.5?1.:.93))*(.30+.7*exp(-R*1.2))*(1.-.5*smoothstep(.35,.7,nu));
      // quale lettera: piu' c'e' luce, piu' e' piena; e ogni tanto cambia
      float li=clamp(pw(forza,.50)*1.08,0.,1.),gl=floor(clamp(li*48.+hh*15.,0.,63.));if(ap>forza)gl=floor(12.+h2(id+floor(uT*(1.+3.*hh))*.37)*50.);if(h2(id*1.3+floor(uT*2.3))>.97)gl=floor(hh*63.);
      float in_=textureLod(uLettere,vec2((mod(gl,16.)+f.x)/16.,1.-(floor(gl/16.)+1.-f.y)/4.),max(0.,lod-${hi ? '.45' : '.75'})).r;in_=mix(in_,.36,smoothstep(2.3,4.2,lod));
      c=mix(c,c*.22,ca);c+=co*ca*(tp>3.5?1.25:${hi ? '.36+1.22' : '.50+1.02'}*in_)+cp*ap*in_*1.1+cp*ap*.05;

      // rotto: blocchi morti, barre di colore, la riga bianca dello strappo
      float b2=h2(floor(vec2(az0/.155,el/.054))+te*.13+uGli.y),morto=step(1.-G*.15,b2);if(morto>.5){float q=h1(b2*91.);vec3 m=q<.34?vec3(.0):q<.55?vec3(.32,.014,.008):q<.70?vec3(.02,.17,.17):vec3(.42,.40,.34)*in_;c=mix(c,m,.88);}
      c+=vec3(.55,.62,.58)*step(.5,st)*smoothstep(.12,.0,fract(el/.0405))*G*.45;c*=1.-.10*G*step(.5,fract(el*160.));
      c*=1.+.35*G*sin(uT*61.);c+=vec3(.50,.62,.66)*uLampo*smoothstep(.40,.72,nu)*.55*(1.-ca*.8);
      c=max(c,0.);

      // il fascio: dai tetti fino al video, un poco di polvere dentro la luce
      if(uFig.y>3.5&&dav>.5&&morto<.5){float hv=uCen.w*.5625,giu=clamp((-P.y-hv*.7)/.75,0.,1.),la=mix(uCen.w*.92,.10,giu),bx=abs(P.x)/la;
        c+=vec3(.36,.46,.52)*smoothstep(1.,.55,bx)*smoothstep(0.,.10,giu)*(.030+.050*giu)*(.45+.9*nu)*uFig.z;}
      // il video di YouTube: sta dietro alla tela. Qui si dipinge il colore-chiave: pieno, e al bordo sempre meno
      if(tp>4.5&&dav>.5&&morto<.5){
        vec2 q=abs(P)/vec2(uCen.w,uCen.w*.5625);float K=sfuma(q);
        if(K>.002){
          if(uFig.w>.5)c+=vec3(.30,.36,.40)*K*(.85+.15*sin(uT*3.));                                  // nel riflesso per terra: solo la sua luce
          else{K*=1.-ve*.30;c=c*(1.-K)*.6+vec3(K,0.,K);}
        }
      }
      gl_FragColor=vec4(c,1.);
    }` }); m.toneMapped = false; metti(new T.SphereGeometry(500, 32, 20), m, 2); }

  /* ---------------- i grattacieli rimasti: griglie nere, buchi, cime spezzate ---------------- */
  { let s = 4711; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a), p = [], n = [], u = [], q = [], ix = [];
    const torre = (x, z, w, d, h, vivo = 1) => { const se = R() * 50, a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; for (const [x0, z0, x1, z1, nx, nz, W] of [[a, e, b, e, 0, 1, w], [b, e, b, c, 1, 0, d], [b, c, a, c, 0, -1, w], [a, c, a, e, -1, 0, d]]) { const o = p.length / 3; for (const [X, Y, Z, t, v] of [[x0, -1, z0, 0, 0], [x1, -1, z1, W, 0], [x1, h, z1, W, h], [x0, h, z0, 0, h]]) { p.push(X, Y, Z); n.push(nx, 0, nz); u.push(t, v); q.push(se, W, h, vivo); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
    // a nord: due quinte che lasciano aperto il centro, piu' alte verso fuori
    for (const k of [-1, 1]) { torre(k * 34, -56, 9, 8, 30); torre(k * 44, -50, 11, 9, 44); torre(k * 40, -92, 10, 9, 42); torre(k * 52, -84, 10, 9, 60); torre(k * 60, -70, 14, 11, 66); torre(k * 70, -104, 16, 12, 88); torre(k * 82, -60, 14, 14, 62); torre(k * 98, -120, 18, 14, 96); }
    const N = hi ? 26 : 16; for (let i = 0; i < N; i++) { const a = i / N * 6.283, r = Rr(66, 130), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -44) continue; torre(x, z, Rr(9, 17), Rr(9, 15), Rr(26, 62)); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aU', new T.Float32BufferAttribute(u, 2)); G.setAttribute('aS', new T.Float32BufferAttribute(q, 4)); G.setIndex(ix);
    metti(G, L.mat('scheletri', 'attribute vec2 aU; attribute vec4 aS; varying vec3 vP,vN; varying vec2 vU; flat varying vec4 vS; void main(){vP=position;vN=normal;vU=aU;vS=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      varying vec3 vP,vN; varying vec2 vU; flat varying vec4 vS;
      void main(){
        float W=vS.y,H=vS.z,cw=W/floor(W/2.3),ch=3.4;vec2 g=vU/vec2(cw,ch),id=floor(g),f=fract(g),w=fwidth(g);float se=vS.x;
        // la cima: ogni campata si e' spezzata a un'altezza sua
        float col=floor(vU.x/cw),cr=H-(2.+15.*pw(h1(col*3.1+se),2.2)+6.*h1(floor(col*.5)+se*2.));if(vU.y>cr+1.6*h1(floor(vU.y*1.7)+col*7.+se)*step(fract(vU.x/cw),.35))discard;
        float pil=smoothstep(.13+w.x,.13-w.x,min(f.x,1.-f.x)),sol=smoothstep(.10+w.y,.10-w.y,min(f.y,1.-f.y)),str=max(pil,sol),h=h2(id+floor(se*9.));
        float muro=step(h2(floor(id*vec2(.5,.34))+se),.60)*step(.16,h);
        if(str<.5&&muro<.5&&max(w.x,w.y)<.42)discard;                       // le finestre bucate: ci si vede il cielo attraverso
        float g1=texture2D(uGrana,vU*.045+se).r;vec3 c=vec3(.0045,.0060,.0068)*(.5+g1);
        float ac=step(.9915,h2(id+se*3.))*(1.-str)*vS.w*step(.25,h1(floor(uT*(2.+6.*h))+h*91.));c+=vec3(.95,.42,.14)*ac*.8;
        gl_FragColor=vec4(aria(c,vP),1.);
      }`, { side: T.DoubleSide })); }

  /* ---------------- il riquadro del video di YouTube: sta dietro alla tela, grande come il cielo (schermi.js lo tiene al suo posto) ---------------- */
  const LONTANO = 300, riquadro = new T.Mesh(new T.PlaneGeometry(1, .5625), new T.MeshBasicMaterial()); riquadro.layers.disableAll(); riquadro.raycast = () => { }; riquadro.visible = false; g.add(riquadro);

  /* ---------------- quello che fa: guarda, sbatte gli occhi, si corrompe, lascia il posto al video ---------------- */
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, liscio = k => (k = lim(k, 0, 1), k * k * (3 - 2 * k)), verso = (o, k, a, v) => { o[k] += (a - o[k]) * Math.min(1, v); };
  const S = { base: CHARLES, ora: CHARLES, cambio: null, visione: null, prossima: 8, quale: 0, gl: 0, bat: 3, sg: 0, sgT: 1, gx: 0, gy: 0, cx: 0, cy: 0, el: .72, forma: 0 };
  const DURA = { [OCCHIO]: 8.2, [BOCCA]: 7.6 }, TINTA = { [CHARLES]: [.004, .007, .007], [OCCHIO]: [.030, .042, .016], [BOCCA]: [.120, .009, .005], [SPOT]: [.034, .044, .052], [VIDEO]: [.034, .044, .052] };
  const cie = U.uCie.value;
  return {
    get rotto() { return U.uGli.value.x; }, get fase() { return S.visione ? 1 : 0; }, get ora() { return S.ora; }, riquadro,
    /* che: 0 la bocca, 1 l'occhio */
    corrompi(che = 0) { S.visione = { che: che ? OCCHIO : BOCCA, t: 0, scatto: Math.random() * 90 }; },
    /* cosa c'e' di solito nel cielo: Charles, o il video che passa sul muro (SPOT con la sua texture, VIDEO) */
    mostra(cosa, tex) { U.uSpot.value = tex || nero; if (cosa === S.base) return; S.base = cosa; S.visione = null; S.prossima = cosa === CHARLES ? 10 + Math.random() * 6 : 38 + Math.random() * 22; },
    update(t, dt, cam) {
      const F = U.uFig.value, G = U.uGli.value, C = U.uCen.value, H = U.uTesta.value, P = U.uPal.value, X = U.uSca.value, V = S.visione;
      /* la misura: riempie il cielo, ma sul telefono dritto resta dentro allo schermo. Sta sempre sopra ai tetti: piu' ti avvicini all'hotel, piu' si alza */
      if (cam) {
        const th = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, kc = lim(th / .53, .64, 1), kv = lim(th / .98, .42, 1); C.y = .60 * kc; C.z = .90 * lim(th / 1.08, .40, 1); C.w = .92 * kv;
        const h = Math.atan2(15.2, Math.max(9, cam.position.z + 35.6)), a = lim(h + .06 + .31 * kc, .54, 1.04); if (!S.forma) { S.forma = 1; S.el = a; } verso(S, 'el', a, dt * 2.5); C.x = S.el; U.uCc.value.set(Math.cos(S.el), Math.sin(S.el));
        // la testa ti segue: gira piano, con un'incertezza sua
        verso(S, 'cx', lim(cam.position.x / 17, -1, 1), dt * .9); S.vz = cam.position.z;
        riquadro.position.set(cam.position.x, cam.position.y - g.position.y + Math.sin(S.el) * LONTANO, cam.position.z - Math.cos(S.el) * LONTANO); riquadro.rotation.x = S.el; riquadro.scale.setScalar(2 * C.w * LONTANO);
      }
      H.x = S.cx * .16 + .030 * Math.sin(t * .23) + .012 * Math.sin(t * .71); H.y = .022 * Math.sin(t * .31 + 1) - .012;
      // lo sguardo: ti segue, ogni tanto si distrae. Le palpebre
      if ((S.sgT -= dt) < 0) { S.sgT = .5 + Math.random() * 1.8; const via = Math.random() < .26; S.gx = via ? Math.random() * 2 - 1 : lim(S.cx * 1.2, -1, 1); S.gy = via ? Math.random() * 1.2 - .7 : -.35 - .25 * Math.random(); }
      H.z += (S.gx - H.z) * Math.min(1, dt * 14); H.w += (S.gy - H.w) * Math.min(1, dt * 14);
      let pal = 0; if ((S.bat -= dt) < 0) { const k = -S.bat; pal = k < .05 ? .5 : k < .16 ? 1 : k < .23 ? .5 : 0; if (k > .23) S.bat = Math.random() < .2 ? .12 : 2.2 + Math.random() * 4.5; }

      /* LE VISIONI: ogni tanto si apre l'occhio, o la bocca. Quando c'e' il video capita di rado */
      let gl = 0, vuole = S.base, op = 0, bo = 0, pu = .30 + .045 * Math.sin(t * .8);
      if (V) {
        V.t += dt; const k = V.t, D = DURA[V.che]; vuole = k < D ? V.che : S.base;
        if (V.che === OCCHIO) {
          op = liscio((k - .75) / .75) * (1 - liscio((k - D + .75) / .55)); op *= 1 + .06 * Math.exp(-Math.pow((k - 1.55) / .16, 2));
          for (const b of [3.5, 5.35, 5.72]) op *= 1 - Math.exp(-Math.pow((k - b) / .085, 2)); pu = .30 + .30 * Math.exp(-Math.max(0, k - .9) * 1.5) + .13 * liscio((k - 4) / 2.5);
        } else {
          bo = liscio((k - .8) / 1.5) * (.80 + .07 * Math.sin(k * 9) * Math.sin(k * 2.3)); if (k > 4.1) bo *= k < 4.22 ? 1 - (k - 4.1) / .12 : k < 4.55 ? 0 : liscio((k - 4.55) / .35); bo *= 1 - liscio((k - D + .85) / .6);
          if (k > 4.18 && !V.morso) { V.morso = 1; gl = .8; U.uLampo.value = Math.max(U.uLampo.value, .5); }
        }
        if (k > 1.4 && k < D - .6) gl = Math.max(gl, .05 + .5 * Math.pow(Math.max(0, Math.sin(k * 5.1 + V.scatto)), 30));
        if (k > D + 1) { S.visione = null; S.prossima = S.base === CHARLES ? 11 + Math.random() * 8 : 42 + Math.random() * 25; }
      } else if ((S.prossima -= dt) < 0) this.corrompi(S.quale = 1 - S.quale);
      P.set(pal, pu, op, bo);

      /* il cambio: quella nuova mangia la vecchia casella dopo casella, e intanto cresce */
      if (!S.cambio && vuole !== S.ora) S.cambio = { da: S.ora, a: vuole, k: 0 };
      const Q = S.cambio;
      if (Q) { Q.k += dt / .85; const k = liscio(Q.k); F.x = Q.da; F.y = Q.a; F.z = k; X.set(1 + .28 * k, .86 + .14 * k); gl = Math.max(gl, .95 * Math.sin(Math.min(1, Q.k) * Math.PI)); if (Q.k >= 1) { S.ora = Q.a; S.cambio = null; } }
      if (!S.cambio) { F.x = F.y = S.ora; F.z = 0; X.set(1, 1); }
      S.gl += (gl - S.gl) * Math.min(1, dt * 20); G.x = lim(S.gl, 0, 1); G.y = Math.floor(t * 9) * .37 % 50; G.z = .92 + .08 * Math.sin(t * .7) - .4 * G.x * Math.random();
      // la luce che il cielo butta sulla piazza
      const T1 = TINTA[S.cambio ? S.cambio.a : S.ora], m = S.ora === BOCCA ? .25 + .75 * bo : S.ora === OCCHIO ? .2 + .8 * op : S.ora >= SPOT ? .55 + .45 * Math.sin(t * 5.3) * Math.sin(t * 1.9 + 1) + .25 * Math.sin(t * 13) : 1; cie.x += (T1[0] * m - cie.x) * Math.min(1, dt * 7); cie.y += (T1[1] * m - cie.y) * Math.min(1, dt * 7); cie.z += (T1[2] * m - cie.z) * Math.min(1, dt * 7);
    }
  };
}
