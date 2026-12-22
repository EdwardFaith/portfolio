/* =========================================================
   NOTTE 04 · LA LUCE E L'ARIA
   La citta' non ha luci vere: tutto il neon e' disegnato una volta
   in una mappa vista dall'alto (citta.js) e ogni materiale la legge
   da li'. Cosi' cento insegne costano come una.
   Qui: i pezzi di shader in comune (aria, nebbia, contagio) e i
   materiali: facciate con le stanze dentro, strada bagnata, pezzi,
   insegne, aloni, cielo con l'occhio, pioggia, vapore, fasci.
   Le coordinate sono quelle della citta' (y=0 la strada).
   ========================================================= */
import * as T from 'three';

export const MAPPA = { x: -160, z: -175, w: 320, d: 350 };
export const NN = 5;   // i ripetitori

export function creaLuce(hi) {
  const U = {
    uT: { value: 0 }, uCam: { value: new T.Vector3() }, uLampo: { value: 0 }, uPioggia: { value: 1 },
    uLuce: { value: null }, uGrana: { value: grana() }, uAtl: { value: null },
    uNodi: { value: Array.from({ length: NN }, () => new T.Vector4(0, 0, 1, 1)) },
    uFesta: { value: 0 }, uOnda: { value: new T.Vector4(0, 0, -1, 0) },
    uRif: { value: null }, uRifM: { value: new T.Matrix4() }, uRifOk: { value: 0 },
    uOcchio: { value: new T.Vector4(0, 0, 0, 1) },   // dove guarda (x,y), la palpebra (z: 0 aperto, 1 chiuso), quanto e' rosso (w)
    uAlba: { value: 0 }
  };

  const COMUNE = /* glsl */`
    uniform float uT,uLampo,uFesta,uAlba; uniform vec3 uCam; uniform sampler2D uLuce,uGrana; uniform vec4 uNodi[${NN}],uOnda;
    float h1(float n){return fract(sin(n*127.13)*43758.5453);}
    float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec4 luceQui(vec2 p){return texture2D(uLuce,(p-vec2(${MAPPA.x}.,${MAPPA.z}.))/vec2(${MAPPA.w}.,${MAPPA.d}.));}
    // il contagio dell'occhio: attorno ai ripetitori non presi la luce e' rossa e malata
    float malato(vec2 p){float m=0.;for(int i=0;i<${NN};i++){vec4 n=uNodi[i];m=max(m,(1.-n.w)*(1.-smoothstep(n.z*.45,n.z,distance(p,n.xy))));}return m;}
    vec3 contagia(vec3 c,float m){float y=dot(c,vec3(.4,.4,.2));return mix(c,vec3(1.25,.07,.045)*y*(.8+.2*sin(uT*3.1)),m);}
    vec3 coloreAria(vec3 d){
      float nord=pow(max(0.,-d.z),3.),ov=max(0.,-d.x),es=max(0.,d.x),a=max(0.,d.y);
      vec3 b=vec3(.012,.026,.045)+vec3(.075,.014,.022)*nord+vec3(.045,.010,.062)*ov*.8+vec3(.006,.034,.044)*es;
      b=mix(b*1.35,vec3(.005,.009,.019),smoothstep(0.,.55,a));
      b=mix(b,vec3(.10,.13,.17)*(1.2-a)+vec3(.16,.07,.03)*nord,uAlba*.8);
      return b+vec3(.14,.17,.24)*uLampo*(.4+.6*(1.-a));
    }
    vec3 aria(vec3 c,vec3 p){
      vec3 v=p-uCam;float d=length(v);v/=d;
      float f=(1.-exp(-pow(d*.0072,1.4)))*mix(.95,.68,smoothstep(0.,90.,p.y));
      vec3 a=coloreAria(v);
      // il neon che si scioglie nella pioggia: si legge a meta' strada
      vec4 m=luceQui(mix(uCam.xz,p.xz,.6));
      a+=m.rgb*.16*exp(-max(0.,mix(uCam.y,p.y,.6))*.07)*(1.-exp(-d*.018));
      return mix(c,a,f)+m.rgb*.03*(1.-exp(-d*.05))*exp(-max(0.,p.y)*.1);
    }
    vec3 cielo(vec3 n){return mix(vec3(.020,.014,.026),vec3(.030,.044,.070),n.y*.5+.5)*(1.+uAlba*2.2)+uLampo*vec3(.12,.15,.2)*(n.y*.5+.5);}
    vec3 neon(vec3 p,vec3 n){
      vec4 l=luceQui(p.xz+n.xz*1.3);
      vec3 c=contagia(l.rgb*2.4,malato(p.xz)*.8);
      float o=uOnda.z<0.?0.:exp(-pow((distance(p.xz,uOnda.xy)-uOnda.z)*.35,2.));   // l'onda di luce quando un ripetitore e' tuo
      return c*exp(-max(0.,p.y)*.105)*(.72+.28*n.y*.5+.14)+o*vec3(.4,1.5,1.4);
    }`;
  const mat = (nome, vertexShader, fragmentShader, opt = {}) => {
    const m = new T.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader: COMUNE + fragmentShader, ...opt });
    m.name = nome; m.toneMapped = false; return m;
  };

  /* ---------- LE FACCIATE: ogni finestra ha una stanza vera dietro (interior mapping), senza geometria ---------- */
  const facciata = mat('facciata', /* glsl */`
    attribute vec4 aS; attribute vec3 aA,aB; attribute vec2 aU;
    varying vec3 vP,vN,vA,vB; varying vec2 vU; varying vec4 vS;
    void main(){vP=position;vN=normal;vA=aA*aA;vB=aB*aB;vU=aU;vS=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    varying vec3 vP,vN,vA,vB; varying vec2 vU; varying vec4 vS;
    vec3 tinta(float h){return h<.42?vec3(1.,.58,.24):h<.6?vec3(1.,.82,.55):h<.74?vec3(.32,.78,1.):h<.87?vec3(1.,.28,.55):vec3(.55,1.,.72);}
    vec3 stanza(vec2 f,vec3 D,vec3 r,float id,vec3 lu,float negozio){
      vec3 p=vec3(f*D.xy,0.);
      vec3 t=vec3((r.x>0.?D.x-p.x:p.x)/max(abs(r.x),1e-4),(r.y>0.?D.y-p.y:p.y)/max(abs(r.y),1e-4),D.z/max(r.z,1e-4));
      float k=min(t.x,min(t.y,t.z));vec3 q=p+r*k;
      vec3 lam=vec3(D.x*.5,D.y*.93,D.z*.5);
      float L=1.5/(.5+dot(q-lam,q-lam)*.34);
      vec3 c;
      if(k==t.z){                                            // il muro in fondo: scaffali, quadri, una porta
        vec2 w=q.xy/D.xy;float h=h1(id+3.);
        c=vec3(.42);
        if(negozio>.5||h<.35){vec2 s=vec2(w.x*7.,w.y*4.);float b=h2(floor(s)+id);c=mix(vec3(.10),.25+.75*tinta(h2(floor(s*vec2(1.,1.))+id*1.7)),step(.16,fract(s.x))*step(.22,fract(s.y))*step(.25,b));}
        else if(h<.7){float a=step(abs(w.x-.32),.13)*step(abs(w.y-.62),.17);c=mix(c,tinta(h1(id+9.))*.9,a);c*=1.-.75*step(abs(w.x-.74),.12)*step(w.y,.68);}
        else{c=mix(c,vec3(.9,.95,1.)*(1.2+.8*sin(uT*7.+id)*h1(floor(uT*5.)+id)),step(abs(w.x-.5),.24)*step(abs(w.y-.45),.16));}   // un televisore acceso
      }else if(k==t.y)c=r.y>0.?vec3(.55)+2.6*exp(-dot(q.xz-lam.xz,q.xz-lam.xz)*7.):vec3(.16,.13,.11);
      else c=vec3(.33)*(.75+.25*step(.12,fract(q.z*1.2)));
      // qualcuno in piedi, ogni tanto
      float chi=h1(id+21.);if(chi>.8){float z=D.z*.45,kk=z/max(r.z,1e-4);if(kk<k){vec2 w=(p+r*kk).xy-vec2(D.x*(.3+.4*h1(id+5.))+.12*sin(uT*.3+id),0.);
        float s=max(step(length((w-vec2(0.,1.55))*vec2(1.,.85)),.15),step(abs(w.x),.24-.05*w.y)*step(w.y,1.42));c=mix(c,vec3(.015),s);}}
      return c*lu*L;
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(vP-uCam),t=normalize(cross(vec3(0.,1.,0.),n));float dist=distance(vP,uCam);
      float seed=vS.x,st=vS.y,W=vS.z,H=vS.w,m=malato(vP.xz);
      float cw=st<.5?3.1:st<1.5?2.1:st<2.5?4.4:3.6,ch=st<1.5?3.3:3.7,T0=4.4;
      cw=W/max(1.,floor(W/cw));
      bool giu=vU.y<T0;float vet=W/max(1.,floor(W/5.2));
      vec2 D=giu?vec2(vet,T0):vec2(cw,ch),g=giu?vU/D:vec2(vU.x,vU.y-T0)/D,id=floor(g),f=fract(g),w=fwidth(g);
      float cod=h2(id+vec2(seed*37.,giu?91.:0.)+floor(n.xz*3.)*7.);
      vec4 R=giu?vec4(.07,.12,.93,.80):st<.5?vec4(.22,.26,.78,.84):st<1.5?vec4(.05,.14,.95,.96):st<2.5?vec4(.08,.36,.92,.80):vec4(.30,.16,.62,.90);
      vec2 aa=max(w,vec2(.002));
      float win=smoothstep(R.x-aa.x,R.x+aa.x,f.x)*smoothstep(R.z+aa.x,R.z-aa.x,f.x)*smoothstep(R.y-aa.y,R.y+aa.y,f.y)*smoothstep(R.w+aa.y,R.w-aa.y,f.y);
      if(vU.y>H-1.2)win=0.;
      vec2 fi=(f-R.xy)/(R.zw-R.xy);
      // il muro: cemento o lamiera, colature, giunti
      float g1=texture2D(uGrana,vU*vec2(.13,.13)).r,g2=texture2D(uGrana,vec2(vU.x*.21+seed,vU.y*.018)).g,g3=texture2D(uGrana,vU*.9).b;
      vec3 al=vB*(.45+.75*g1)*(.55+.6*g2)*(.8+.4*g3);
      float gi=min(abs(f.y-.02),abs(f.x-.01));al*=.55+.45*smoothstep(0.,.03,gi);
      if(st>2.5)al*=.7+.3*step(.5,fract(vU.x*1.6));                                   // lamiera grecata
      float bordo=win*(1.-win)*4.;
      float base=smoothstep(0.,2.6,vU.y)*.5+.5;
      vec3 lu=neon(vP,n)+cielo(n);
      vec3 c=al*lu*base*1.35;
      c+=al*vA*.55*exp(-abs(vU.y-4.4)*.9);                                              // la vetrina che rischiara il muro sopra
      // il cornicione della finestra prende luce dall'interno
      float accesa=giu?step(.18,cod):step(st<1.5?.62:.70,cod);
      if(fract(cod*57.)>.93)accesa*=step(.35,h1(floor(uT*9.)+cod*99.));                   // tubi stanchi
      accesa*=1.-m*.65*step(.4,fract(cod*13.));
      vec3 lc=giu?mix(tinta(fract(cod*17.)),vA*1.5+.08,.7):tinta(fract(cod*17.+seed));
      lc=contagia(lc,m*.75);
      float lon=smoothstep(.22,.6,max(w.x,w.y));
      vec3 vetro=vec3(0.);
      if(win>.001){
        vec3 r=vec3(dot(V,t),V.y,-dot(V,n));
        vec3 rf=reflect(V,n);float fr=.05+.6*pow(1.-max(0.,-dot(V,n)),4.);
        vetro=(coloreAria(rf)*1.6+luceQui(vP.xz+rf.xz*9.).rgb*.5*exp(-vP.y*.05))*(fr+.06)+vec3(.003,.005,.008);
        if(accesa>.5){
          vec3 s=dist<${hi ? '75.' : '38.'}?stanza(clamp(fi,0.,1.),vec3(D.x*.86,D.y*.8,giu?5.:3.6),r,cod*311.,lc,giu?1.:0.):lc*(.30+.35*fi.y);
          float ten=fract(cod*29.);
          if(!giu&&ten<.38){float a=ten*2.2,k=step(abs(fi.x-.5),.5-a*.5);s=mix(lc*(.20+.10*sin(fi.x*60.)),s,k);}               // tende
          if(!giu&&ten>.8)s*=.45+.55*step(.45,fract(fi.y*11.));                                                             // veneziane
          vetro+=s*(giu?1.35:1.05)*(1.-fr);
        }else if(giu){float b=fract(vU.y*5.);vetro=al*lu*(.5+.6*b);vetro+=vA*.05*step(.9,fract(cod*7.));}                      // saracinesca
        float tel=giu?step(.02,abs(fi.x-.5)):step(.028,abs(fi.x-.5));vetro*=mix(1.,.25,(1.-tel)*step(st,1.5));
      }
      vec3 media=lc*accesa*.17+al*lu*.8;
      c=mix(c,vetro,win);c=mix(c,media,lon*.75);
      c+=lc*accesa*bordo*.10;
      // tubi al neon sugli spigoli e fasce ai piani: solo alcuni palazzi
      float q=fract(seed*7.31);
      float tubo=0.;
      if(q>.52){float x=min(vU.x,W-vU.x);tubo+=exp(-pow((x-.22)*13.,2.))*step(T0,vU.y)*step(vU.y,H-.6);tubo+=.09*exp(-abs(x-.22)*1.4)*step(T0,vU.y);}
      if(q<.30||q>.86){float y=abs(mod(vU.y-T0,ch*5.)-.06);tubo+=exp(-pow(y*14.,2.))*step(T0-.3,vU.y);tubo+=.08*exp(-y*1.6)*step(T0-.3,vU.y);}
      float vivo=step(.06,h1(floor(uT*11.)+seed*77.))*(.88+.12*sin(uT*2.+seed*9.));
      c+=contagia(vA,m)*tubo*vivo*2.3;
      gl_FragColor=vec4(aria(c,vP),1.);
    }`);

  /* ---------- LA STRADA BAGNATA: il riflesso della citta', tirato dall'asfalto ruvido, netto nelle pozze ---------- */
  const TAP = hi ? 7 : 3;
  const strada = mat('strada', /* glsl */`
    attribute vec4 aS; attribute vec2 aU; uniform mat4 uRifM; varying vec3 vP; varying vec4 vR,vS; varying vec2 vU;
    void main(){vP=position;vU=aU;vS=aS;vR=uRifM*vec4(position.x,0.,position.z,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    uniform sampler2D uRif; uniform float uRifOk,uPioggia; varying vec3 vP; varying vec4 vR,vS; varying vec2 vU;
    vec2 gocce(vec2 p){vec2 r=vec2(0.);for(int k=0;k<${hi ? 2 : 1};k++){vec2 q=p*(k==0?1.7:2.9)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float h=h2(i),a=fract(uT*(.8+h*.5)+h*9.);
      vec2 o=f-(vec2(h2(i+3.),h2(i+8.))-.5)*.5;float d=length(o),w=sin((d-a*.45)*48.)*smoothstep(.07,0.,abs(d-a*.45))*(1.-a);r+=o/max(d,.01)*w;}return r;}
    void main(){
      vec2 p=vP.xz;vec3 v=vP-uCam;float dist=length(v);v/=dist;float tipo=vS.x;
      float g1=texture2D(uGrana,p*.021).r,g2=texture2D(uGrana,p*.17).g,g3=texture2D(uGrana,p*.83).b,g4=texture2D(uGrana,p*2.7).r;
      float mar=0.;vec3 al;float ruv=1.;
      float poz=smoothstep(.50,.60,g1*.72+g2*.36);
      vec2 fw=fwidth(p);float fine=1.-smoothstep(.02,.16,max(fw.x,fw.y));
      if(tipo<.5){                                                                          // asfalto: corsie, strisce
        al=vec3(.055,.057,.062)*(.55+.55*g3+.5*(g4-.5)*fine);
        float W=vS.y,L=vS.z,u=vU.x,z=vU.y,cons=smoothstep(.32,.62,g2+.35*g3);
        float e=max(fwidth(u),.01);
        mar+=smoothstep(.09+e,.09,abs(abs(u)-(W*.5-.55)));
        if(W>12.)mar+=smoothstep(.07+e,.07,abs(abs(u)-.16));
        else mar+=smoothstep(.07+e,.07,abs(u))*step(.5,fract(z*.16));
        if(L>20.){float zz=min(z,L-z);if(zz>1.&&zz<4.2)mar=max(step(.45,fract(u*.85))*step(abs(u),W*.5-.4),0.);else if(zz<=1.)mar=0.;}
        al=mix(al,vec3(.36,.35,.32),clamp(mar,0.,1.)*cons*.75);
        float tom=length(p-floor(p/vec2(23.,31.)+.5)*vec2(23.,31.)-vec2(2.,3.));               // tombini
        if(tom<.45&&W<16.&&abs(u)<W*.5){al=vec3(.03)*(.6+.8*step(.5,fract(p.x*9.))*step(.5,fract(p.y*9.)));poz*=.3;}
      }else if(tipo<1.5){                                                                      // marciapiede: lastre
        vec2 q=p*vec2(.83,.83);float gi=min(min(fract(q.x),1.-fract(q.x)),min(fract(q.y),1.-fract(q.y)));
        al=vec3(.105,.102,.10)*(.6+.4*h2(floor(q)))*(.6+.6*g3);al*=mix(1.,.45+.55*smoothstep(0.,.05,gi),fine);poz*=.55;
      }else if(tipo<2.5){                                                                      // la piazza: un occhio inciso nella pietra
        vec2 q=p-vS.zw;float r=length(q),a=atan(q.y,q.x);
        al=vec3(.075,.078,.09)*(.6+.55*g3);
        float rg=abs(fract(r*.25)-.5);al*=mix(1.,.55+.45*smoothstep(.0,.04,rg),fine);
        float ra=abs(fract(a*7.6394)-.5)*r;if(r>6.&&r<30.)al*=.5+.5*smoothstep(.0,.12,ra);
        float ner=smoothstep(.12,.0,abs(r-30.))+smoothstep(.1,0.,abs(r-6.));
        al+=contagia(vec3(.2,1.1,1.2),malato(p))*ner*(1.2+.5*sin(uT*1.4-r*.2));poz*=.55;
      }else{al=vec3(.004,.010,.014);poz=1.;}
      float acqua=step(2.5,tipo);
      vec4 L=luceQui(p);float m=malato(p);
      vec3 lu=neon(vP,vec3(0.,1.,0.))*(.35+.65*L.a)+cielo(vec3(0.,1.,0.))*L.a;
      vec3 c=al*lu*2.;
      vec2 rn=vec2(0.);
      if(dist<26.)rn=gocce(p)*uPioggia*(.35+.65*poz)*(1.-dist/26.);
      if(acqua>.5){rn+=vec2(sin(p.x*.8+uT*1.1+g1*9.),sin(p.y*1.3-uT*.9+g2*7.))*.35+vec2(g3-.5,g4-.5)*.6;}
      float ng=(g3-.5)*(1.-poz)*.6;
      float fr=.04+.96*pow(1.-max(0.,-v.y),5.);
      float for0=mix(.36,.95,poz)*mix(.32+.68*fr*1.2,1.,.25)*L.a;
      vec3 rif;
      if(uRifOk>.5){
        vec2 uv=vR.xy/vR.w+rn*.018+vec2(ng*.02,0.);rif=vec3(0.);float k=0.,st=mix(.085,.006,poz)*min(1.,9./max(dist,3.)+.25),j=h2(gl_FragCoord.xy+fract(uT)*60.);
        for(int i=0;i<${TAP};i++){float a=(float(i)+j)/${TAP}.;float w=1.-a*.7;rif+=min(texture2D(uRif,uv+vec2((a-.5)*st*.16*(1.-poz),(a-.38)*st)).rgb,vec3(5.))*w;k+=w;}
        rif/=k;
      }else{vec3 r=reflect(v,normalize(vec3(rn.x*.3,1.,rn.y*.3)));rif=coloreAria(r)+contagia(luceQui(p+r.xz*(6.+3.*g3)).rgb*1.6,m);}
      c+=rif*for0*mix(1.05,1.25,poz)*(tipo>.5&&tipo<1.5?.62:1.);
      c+=length(rn)*lu*.10;
      gl_FragColor=vec4(aria(c,vP),1.);
    }`);

  /* ---------- I PEZZI: tutto il resto della citta', colore sul vertice ---------- */
  const pezzi = mat('pezzi', /* glsl */`
    attribute vec4 aC; varying vec3 vP,vN; varying vec4 vC;
    void main(){vP=position;vN=normal;vC=vec4(aC.rgb*aC.rgb,aC.a);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    varying vec3 vP,vN; varying vec4 vC;
    void main(){
      vec3 n=normalize(vN),V=normalize(vP-uCam);float m=malato(vP.xz),em=vC.a*4.;
      vec2 q=abs(n.y)>.6?vP.xz:abs(n.x)>.6?vP.zy:vP.xy;
      float g=texture2D(uGrana,q*.31).r*.6+texture2D(uGrana,q*vec2(.9,.12)).g*.6;
      vec3 al=vC.rgb*(.35+.95*g);
      vec3 lu=neon(vP,n)*(.55+.45*max(0.,n.y+.4))+cielo(n);
      vec3 c=al*lu*1.5;
      vec3 r=reflect(V,n);float fr=pow(1.-max(0.,-dot(V,n)),4.);                    // bagnato: i bordi e le cose piatte prendono il neon
      c+=(contagia(luceQui(vP.xz+r.xz*5.).rgb,m)*exp(-vP.y*.08)+coloreAria(r)*.8)*(fr*.55+.10*max(0.,n.y))*g;
      c+=contagia(vC.rgb,m*.85)*em*(.92+.08*sin(uT*2.3+vP.x+vP.z));
      gl_FragColor=vec4(aria(c,vP),1.);
    }`);

  /* ---------- LE INSEGNE (l'atlante), i manifesti (di carta) e gli schermi ---------- */
  const insegna = mat('insegna', /* glsl */`
    attribute vec4 aC; attribute vec2 aU; attribute vec2 aF; varying vec2 vU,vF; varying vec3 vP,vN; varying vec4 vC;
    void main(){vP=position;vN=normal;vU=aU;vC=aC;vF=aF;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    uniform sampler2D uAtl; varying vec2 vU,vF; varying vec3 vP,vN; varying vec4 vC;
    void main(){
      vec4 t=texture2D(uAtl,vU);float m=malato(vP.xz);vec3 c;
      if(vF.y>.5){c=t.rgb*t.rgb*(neon(vP,vN)*1.6+cielo(vN)*2.)*.75;}                      // carta
      else{
        if(t.a<.02)discard;
        float k=h1(floor(uT*13.)+vF.x*71.),g=fract(vF.x*13.7);
        float f=g>.86?step(.3,k):g>.7?.8+.2*step(.12,k):1.;
        vec3 col=contagia(vC.rgb*vC.rgb,m*.9);
        float nuc=t.r;                                                                    // r: il tubo, g: il pannello, b: la seconda tinta
        c=(col*(nuc*2.6)+vec3(1.)*pow(nuc,4.)*.55+col*t.g*.16+mix(col.gbr,vec3(1.),.3)*t.b*1.5)*f*vC.a*2.;
        c+=.012;
      }
      gl_FragColor=vec4(aria(c,vP),1.);
    }`, { side: T.DoubleSide });

  /* ---------- GLI ALONI: la luce che si vede nell'aria ---------- */
  const alone = mat('alone', /* glsl */`
    attribute vec4 aP; attribute vec4 aC; varying vec2 vQ; varying vec4 vC; varying float vK;
    uniform vec3 uCam; uniform float uT; uniform vec4 uNodi[${NN}];
    void main(){
      vQ=position.xy;vec3 p=aP.xyz;vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;
      mv.xy+=position.xy*aP.w;vC=aC;
      vK=smoothstep(1.5,7.,d)*exp(-d*.0085)*(.93+.07*sin(uT*3.+p.x*5.));
      float m=0.;for(int i=0;i<${NN};i++)m=max(m,(1.-uNodi[i].w)*(1.-smoothstep(uNodi[i].z*.45,uNodi[i].z,distance(p.xz,uNodi[i].xy))));
      float y=dot(vC.rgb,vec3(.4,.4,.2));vC.rgb=mix(vC.rgb,vec3(1.25,.07,.045)*y,m*.85);
      gl_Position=projectionMatrix*mv;if(vK*aC.a<.006)gl_Position=vec4(2.,2.,2.,1.);
    }`, /* glsl */`
    varying vec2 vQ; varying vec4 vC; varying float vK;
    void main(){float r=length(vQ);if(r>1.)discard;float a=pow(1.-r,2.6);gl_FragColor=vec4(vC.rgb*(a*.55+.5*pow(1.-r,12.))*vK*vC.a,1.);}`,
    { transparent: true, blending: T.AdditiveBlending, depthWrite: false });

  /* ---------- IL CIELO: nuvole basse illuminate dalla citta', e a nord l'occhio ---------- */
  const volta = mat('volta', /* glsl */`
    varying vec3 vD; void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`, /* glsl */`
    varying vec3 vD; uniform vec4 uOcchio;
    float nuv(vec2 p){return texture2D(uGrana,p).r*.55+texture2D(uGrana,p*2.3+.31).g*.3+texture2D(uGrana,p*5.1).b*.15;}
    void main(){
      vec3 d=normalize(vD);vec3 c=coloreAria(d);float a=max(d.y,.02);
      vec2 q=d.xz/(a+.16);
      float n1=nuv(q*.045+uT*vec2(.0011,.0006)),n2=nuv(q*.09-uT*vec2(.0014,-.0009)+n1*.22);
      float nu=smoothstep(.36,.74,n1*.55+n2*.55);
      vec3 sotto=mix(vec3(.050,.020,.062),vec3(.012,.052,.066),smoothstep(-.6,.6,d.x+n1-.5))+vec3(.10,.016,.014)*pow(max(0.,-d.z),2.);
      sotto=mix(sotto,vec3(.17,.17,.20)+vec3(.35,.16,.06)*max(0.,-d.z),uAlba*.7);
      c=mix(c,sotto*(.25+1.2*nu*n2),smoothstep(.0,.3,d.y)*.85);
      c+=vec3(.5,.6,.9)*uLampo*nu*smoothstep(.75,.95,nuv(q*.02+7.*floor(uT*.3)))*3.;
      // L'OCCHIO
      vec3 C=normalize(vec3(0.,.60,-1.)),X=vec3(1.,0.,0.),Y=cross(X,-C);Y=normalize(cross(C,X))*-1.;Y*=sign(Y.y);
      float z=dot(d,C);
      if(z>.6){
        vec2 e=vec2(dot(d,X),dot(d,Y))/z;
        float ap=1.-uOcchio.z,w=.50,hh=.235*ap,l=1.-pow(abs(e.x)/w,2.);
        float al=hh*max(0.,l),lid=l>0.?smoothstep(al+.012,al-.012,abs(e.y)*(1.+.18*sign(e.y))):0.;
        vec2 i=e-uOcchio.xy*vec2(.13,.07);float r=length(i),an=atan(i.y,i.x);
        float fib=texture2D(uGrana,vec2(an*.95,r*.7)).r*.7+texture2D(uGrana,vec2(an*2.6,r*.35+uT*.004)).g*.5;
        float iri=smoothstep(.178,.166,r),pup=smoothstep(.058+.008*sin(uT*.9),.050,r);
        vec3 bi=vec3(.17,.085,.085)*(.6+.6*n2),sang=vec3(.8,.05,.03)*pow(fib,3.)*smoothstep(.15,.5,length(e));
        vec3 ir=mix(vec3(1.7,.10,.03),vec3(1.9,.75,.16),smoothstep(.15,.06,r))*(.30+1.1*fib*fib);
        ir=mix(ir,ir.bgr*vec3(.7,1.1,1.),1.-uOcchio.w);
        vec3 oc=mix(bi+sang,ir,iri);oc*=1.-pup;oc*=.55+.45*smoothstep(al,al*.2,abs(e.y));
        oc+=vec3(1.)*smoothstep(.022,.008,length(i-vec2(.045,.055)));
        float velo=.34+.66*smoothstep(.75,.25,n2+.18);
        c=mix(c,oc*.62,lid*velo);
        float orlo=exp(-abs(abs(e.y)-al)*26.)*step(0.,l)+.35*exp(-length(e)*3.2);
        c+=mix(vec3(.05,.35,.38),vec3(.75,.06,.03),uOcchio.w)*orlo*.5*(1.-uAlba*.6);
      }
      gl_FragColor=vec4(c,1.);
    }`, { side: T.BackSide, depthWrite: false });

  /* ---------- LA PIOGGIA: tutta nella scheda video ---------- */
  const pioggia = mat('pioggia', /* glsl */`
    attribute vec4 aP; uniform float uT,uPioggia; uniform vec3 uCam; varying float vA;
    void main(){
      vec3 b=vec3(26.,16.,26.);vec3 p=aP.xyz*b;p.y-=uT*(13.+aP.w*7.);p.x+=uT*1.6;
      p=mod(p-uCam,b)-b*.5+uCam;
      vec3 v=normalize(p-uCam),l=normalize(cross(v,vec3(.11,-1.,0.)));float d=distance(p,uCam);
      p+=l*position.x*(.0035+d*.0009)+vec3(-.06,.5,0.)*position.y*(.6+aP.w*.8);
      vA=smoothstep(.6,2.,d)*(1.-smoothstep(8.,13.,d))*step(aP.w,uPioggia)*step(0.,p.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`, /* glsl */`
    varying float vA; void main(){vec3 l=luceQui(uCam.xz).rgb;gl_FragColor=vec4((vec3(.10,.13,.17)+l*.45+uLampo*.4)*vA*.55,1.);}`,
    { transparent: true, blending: T.AdditiveBlending, depthWrite: false });

  /* ---------- IL VAPORE dai tombini ---------- */
  const vapore = mat('vapore', /* glsl */`
    attribute vec4 aP; uniform float uT; uniform vec3 uCam; varying vec2 vQ; varying float vA,vS; varying vec3 vW;
    void main(){
      float a=fract(uT*.13+aP.w);vec3 p=aP.xyz+vec3(a*1.6+.4*sin(uT*.6+aP.w*20.),a*4.6,.3*cos(uT*.5+aP.w*9.)*a);
      vec4 mv=modelViewMatrix*vec4(p,1.);float s=.5+a*2.5;mv.xy+=position.xy*s;vQ=position.xy;vS=aP.w;vW=p;
      float d=-mv.z;vA=sin(3.1416*a)*smoothstep(1.,5.,d)*(1.-smoothstep(45.,70.,d));
      gl_Position=projectionMatrix*mv;if(vA<.01)gl_Position=vec4(2.,2.,2.,1.);
    }`, /* glsl */`
    varying vec2 vQ; varying float vA,vS; varying vec3 vW;
    void main(){float r=length(vQ);if(r>1.)discard;float g=texture2D(uGrana,vQ*.22+vS+uT*vec2(.004,-.03)).r;
      float a=(1.-r)*smoothstep(.3,.75,g)*vA*.42;gl_FragColor=vec4((neon(vW,vec3(0.,1.,0.))*.8+.018)*a,a*.55);}`,
    { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false });

  /* ---------- I FASCI sotto i lampioni e le ologrammi (petali, pesci) ---------- */
  const fascio = mat('fascio', /* glsl */`
    attribute vec4 aC; varying vec4 vC; varying vec3 vP,vN; void main(){vC=aC;vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    varying vec4 vC; varying vec3 vP,vN;
    void main(){vec3 V=normalize(vP-uCam);float d=distance(vP,uCam),f=pow(abs(dot(V,normalize(vN))),1.6);
      gl_FragColor=vec4(contagia(vC.rgb,malato(vP.xz)*.9)*vC.a*vC.a*f*.24*smoothstep(1.,6.,d)*exp(-d*.012),1.);}`,
    { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });

  return { U, COMUNE, mat, facciata, strada, pezzi, insegna, alone, volta, pioggia, vapore, fascio };
}

/* una grana sola per tutto: tre rumori diversi nei tre canali, ripetibile */
function grana() {
  const N = 256, d = new Uint8Array(N * N * 4);
  let s = 77; const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  const rumore = passi => {
    const o = new Float32Array(N * N); let amp = 1, tot = 0;
    for (const c of passi) {
      const g = Float32Array.from({ length: c * c }, rnd), k = c / N;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x * k, fy = y * k, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
        const x1 = (x0 + 1) % c, y1 = (y0 + 1) % c;
        o[y * N + x] += amp * ((g[y0 * c + x0] * (1 - u) + g[y0 * c + x1] * u) * (1 - v) + (g[y1 * c + x0] * (1 - u) + g[y1 * c + x1] * u) * v);
      }
      tot += amp; amp *= 0.55;
    }
    let a = 9, b = -9; for (const q of o) { a = Math.min(a, q); b = Math.max(b, q); }
    return o.map(q => (q - a) / (b - a));
  };
  const R = rumore([4, 8, 16, 32, 64]), G = rumore([8, 16, 32, 128]), B = rumore([32, 64, 128]);
  for (let i = 0; i < N * N; i++) { d[i * 4] = R[i] * 255; d[i * 4 + 1] = G[i] * 255; d[i * 4 + 2] = B[i] * 255; d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
