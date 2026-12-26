/* =========================================================
   NOTTE 04 · LA LUCE E L'ARIA
   La citta' non ha luci vere: tutto il neon e' disegnato una volta
   in una mappa vista dall'alto (citta.js) e ogni materiale la legge
   da li'. Cosi' cento insegne costano come una.
   Di giorno c'e' un sole solo, basso e polveroso. Le ombre lunghe non
   costano: citta.js calcola una volta fino a che altezza arriva l'ombra
   in ogni punto (uOmbra) e qui si confronta con la quota.
   uNotte: 0 il tramonto dopo la bomba, 1 la notte del gioco.
   Qui: i pezzi di shader in comune (aria, nebbia, contagio) e i
   materiali: facciate con le stanze dentro, strada bagnata, pezzi,
   insegne, aloni, cielo con l'occhio, pioggia, vapore, fasci.
   Le coordinate sono quelle della citta' (y=0 la strada).
   ========================================================= */
import * as T from 'three';

export const MAPPA = { x: -160, z: -175, w: 320, d: 350 };
export const NN = 5;   // i ripetitori
export const NT = 9;   // le luci della piazza che sfarfallano, ognuna per conto suo

/* orrore: la piazza (piazza.js) usa la stessa luce ma piu' nera, col rosso che resta rosso e le insegne tutte accese */
export function creaLuce(hi, { orrore = 0 } = {}) {
  const OR = (a, b) => orrore ? a : b;
  const U = {
    uT: { value: 0 }, uCam: { value: new T.Vector3() }, uLampo: { value: 0 }, uPioggia: { value: 1 },
    uLuce: { value: null }, uGrana: { value: grana() }, uAtl: { value: null },
    uNodi: { value: Array.from({ length: NN }, () => new T.Vector4(0, 0, 1, 1)) },
    uFesta: { value: 0 }, uOnda: { value: new T.Vector4(0, 0, -1, 0) },
    uRif: { value: null }, uRifM: { value: new T.Matrix4() }, uRifOk: { value: 0 },
    uOcchio: { value: new T.Vector4(0, 0, 0, 0) },   // dove guarda (x,y), la palpebra (z: 0 aperto, 1 chiuso), quanto e' rosso (w)
    uAlba: { value: 0 }, uNotte: { value: 0 }, uRov: { value: 0 },   // quanto e' andata a male la citta': 0 com'era, 1 presi tutti i ripetitori
    uTremi: { value: Array.from({ length: NT }, () => new T.Vector4(0, 0, 1, 1)) },   // x, z, raggio, quanto e' accesa (piazza)
    uCie: { value: new T.Vector3() },   // la luce che il cielo butta sulla piazza (piazza/cielo.js)
    uBat: { value: 0 }, uCorr: { value: 0 }, uOmbra: { value: null }, uVerde: { value: verde() }
  };

  const COMUNE = /* glsl */`
    uniform float uT,uLampo,uFesta,uAlba,uNotte,uRov; uniform vec3 uCam; uniform sampler2D uLuce,uGrana,uOmbra; uniform vec4 uNodi[${NN}],uOnda;
    const vec3 SOLE=vec3(-.640,.424,.640);const vec3 COLSOLE=vec3(4.6,2.35,.95);
    float pw(float a,float b){return pow(max(a,0.),b);}   // mai un numero negativo dentro pow: basta un pixel guasto e il bagliore annerisce tutto lo schermo
    float h1(float n){return fract(sin(n*127.13)*43758.5453);}
    float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 tinta(float h){h=fract(h);return h<.40?vec3(1.15,.09,.05):h<.74?vec3(1.10,.60,.20):vec3(.14,.80,.76);}   // le luci della festa: rosso, ambra, petrolio
    vec4 luceQui(vec2 p){return texture2D(uLuce,(p-vec2(${MAPPA.x}.,${MAPPA.z}.))/vec2(${MAPPA.w}.,${MAPPA.d}.));}
    // il contagio dell'occhio: attorno ai ripetitori non presi la luce e' rossa e malata
    ${OR(`uniform vec4 uTremi[${NT}];uniform vec3 uCie;float malato(vec2 p){return 0.;}
    // le luci sono poche e sfarfallano: ogni zona segue la sua lampada
    float tremi(vec2 p){float k=0.,a=0.;for(int i=0;i<${NT};i++){vec4 n=uTremi[i];float w=1.-smoothstep(n.z*.35,n.z,distance(p,n.xy));w*=w;k+=w;a+=w*n.w;}return (a+.0001)/(k+.0001)*min(1.,k*4.)+(1.-min(1.,k*4.));}`, `float malato(vec2 p){float m=0.;for(int i=0;i<${NN};i++){vec4 n=uNodi[i];m=max(m,(1.-n.w)*(1.-smoothstep(n.z*.45,n.z,distance(p,n.xy))));}return m;}
    // la corrente va e viene: ogni pezzo di citta' ha il suo contatto lento
    float lampo1(float i){float b=step(.62,h1(floor(uT*.33+i*.37)+i*5.1));return 1.-b*.82*step(.42,h1(floor(uT*12.)+i*17.));}
    float tremi(vec2 p){float k=texture2D(uGrana,p*.0093+.4).r*14.,i=floor(k);return mix(lampo1(i),lampo1(i+1.),smoothstep(.3,.7,k-i));}`)}
    // i pezzi di citta' rimasti senza corrente: sempre di piu', e tremano prima di spegnersi
    float spento(vec2 p){if(uRov<.01)return 0.;float g=texture2D(uGrana,p*.0067+.21).g,s=smoothstep(g-.05,g+.05,mix(.24,.66,uRov));return s*(.86+.14*step(.55,h1(floor(uT*8.)+floor(g*30.))));}
    vec3 contagia(vec3 c,float m){float y=dot(c,vec3(.4,.4,.2));return mix(c,vec3(1.25,.07,.045)*y*(.8+.2*sin(uT*3.1)),m);}
    // sole o ombra: la mappa dice fin dove sale l'ombra dei palazzi in quel punto
    float sole(vec3 p,vec3 n){vec2 q=p.xz+n.xz*1.5+SOLE.xz*.9;float h=texture2D(uOmbra,(q-vec2(${MAPPA.x}.,${MAPPA.z}.))/vec2(${MAPPA.w}.,${MAPPA.d}.)).r*120.;return smoothstep(-1.3,-.2,p.y-h);}
    vec3 coloreAria(vec3 d){
      float nord=pow(max(0.,-d.z),3.),ov=max(0.,-d.x),es=max(0.,d.x),a=max(0.,d.y);
      vec3 b=${OR('vec3(.017,.012,.013)+vec3(.085,.014,.010)*nord+vec3(.030,.006,.005)*ov+vec3(.003,.016,.018)*es', 'vec3(.010,.022,.026)+vec3(.085,.012,.009)*nord+vec3(.006,.020,.022)*ov+vec3(.004,.024,.026)*es')};
      b=mix(b*1.35,${OR('vec3(.006,.004,.005)', 'vec3(.003,.007,.009)')},smoothstep(0.,.55,a));
      float s=max(0.,dot(d,SOLE));
      vec3 g=mix(vec3(.46,.27,.155),vec3(.115,.135,.155),smoothstep(-.02,.52,a));                    // la polvere: sabbia in basso, piombo in alto
      g=mix(g,vec3(.30,.215,.20),nord*.55*(1.-a));g+=vec3(.95,.46,.15)*(pow(s,5.)*.42+pow(s,40.)*.8);
      b=mix(b,b*vec3(.95,.34,.30)+vec3(.022,.004,.003)*(1.-a),uRov*.9);
      b+=${OR('vec3(.030,.010,.012)', 'vec3(.050,.085,.090)')}*(1.-uRov*.6)*(pow(s,6.)*.55+pow(s,60.)*.9);                                              // la luna nella polvere
      b=mix(g,b,uNotte);
      return b+vec3(.13,.18,.20)*uLampo*(.4+.6*(1.-a));
    }
    // la grana del film: colori trattenuti (tranne alla festa), ombre fredde, luci appena calde
    ${OR('vec3 pellicola(vec3 c){float g=dot(c,vec3(.30,.59,.11)),ro=max(0.,c.r-max(c.g,c.b));c.gb*=1.-.62*ro/(c.r+.001);c=max(vec3(0.),mix(vec3(g),c,1.06));return c*mix(.42,1.,smoothstep(.0,.085,g));}\n    vec3 pellicolaCitta', 'vec3 pellicola')}(vec3 c){float g=dot(c,vec3(.30,.59,.11));float ro=max(0.,c.r-max(c.g,c.b));vec3 q=c;q.gb*=1.-.40*ro/(c.r+.001)*uNotte;q=max(vec3(0.),mix(vec3(g),q,1.08));q*=mix(vec3(.90,1.02,1.03),vec3(1.05,1.,.92),smoothstep(.03,.4,g));return q*mix(1.,mix(.50,1.,smoothstep(0.,.075,g)),uNotte);}
    ${OR('vec3 aria0(vec3 c,vec3 p,float ch)', 'vec3 aria(vec3 c,vec3 p)')}{
      vec3 v=p-uCam;float d=length(v);v/=d;
      float f=(1.-exp(-pow(d*mix(.0056,.0072,uNotte)*(1.+.75*uRov),1.4)))*mix(.95,mix(.80,.68,uNotte),smoothstep(0.,90.,p.y));
      vec3 a=coloreAria(v);
      // il neon che si scioglie nella pioggia: si legge a meta' strada
      vec4 m=luceQui(mix(uCam.xz,p.xz,.6));
      a+=m.rgb*.11*uNotte*exp(-max(0.,mix(uCam.y,p.y,.6))*.07)*(1.-exp(-d*.018));
      ${OR('{float bn=texture2D(uGrana,p.xz*.021+uT*vec2(.0021,.0012)).r,k=(1.-exp(-pow(max(0.,d-3.)*.034,1.5)))*exp(-max(0.,p.y)*.30)*(.45+.85*bn);a=mix(a,vec3(.110,.046,.036)+vec3(.055,.030,.024)*max(0.,-v.z)+m.rgb*.22,min(1.,k*1.6));f=max(f,min(.80,k*.95));}', '')}return pellicola(mix(c,a,f)+m.rgb*.03*uNotte*(1.-exp(-d*.05))*exp(-max(0.,p.y)*.1));
    }
    ${OR('vec3 aria(vec3 c,vec3 p){return aria0(c,p,1.);}\n    vec3 limpida(vec3 c,vec3 p){return aria0(c,p,0.);}   // senza tratteggio: carta, scritte, schermi\n    vec3 cielo(vec3 n){return mix(vec3(.026,.015,.013),vec3(.046,.034,.033),n.y*.5+.5)+vec3(.115,.020,.012)*max(0.,-n.z)+uCie*(n.y*.6+.5-n.z*.3)+uLampo*vec3(.12,.14,.18)*(n.y*.5+.5);}\n    vec3 cieloCitta', 'vec3 cielo')}(vec3 n){vec3 g=mix(vec3(.205,.135,.09),vec3(.235,.26,.30),n.y*.5+.5)+vec3(.16,.09,.04)*max(0.,dot(n,normalize(vec3(-.7,.1,.7))));return mix(g,mix(vec3(.016,.018,.020),vec3(.024,.042,.046),n.y*.5+.5),uNotte)+uLampo*vec3(.12,.15,.2)*(n.y*.5+.5);}
    vec3 neon(vec3 p,vec3 n){
      vec4 l=luceQui(p.xz+n.xz*1.3);
      vec3 c=contagia(l.rgb*${OR('2.4', '1.95')},malato(p.xz)*.8)*(1.-.80*spento(p.xz))*tremi(p.xz);
      float o=uOnda.z<0.?0.:exp(-pow((distance(p.xz,uOnda.xy)-uOnda.z)*.35,2.));   // l'onda di luce quando un ripetitore e' tuo
      vec3 z=c*mix(.42,1.,uNotte)*exp(-max(0.,p.y)*.105)*(.72+.28*n.y*.5+.14)+o*vec3(.4,1.5,1.4);
      z+=mix(COLSOLE,${OR('vec3(.20,.13,.12)', 'vec3(.150,.225,.235)*(1.-uAlba*.4)')},uNotte)*(max(0.,dot(n,SOLE))*.9+.10)*sole(p,n);                      // di giorno il sole, di notte la luna: stesse ombre
      if(uFesta>.01){                                                                                  // le macchie di luce della palla: girano su tutta la citta'
        vec2 q=p.xz+vec2(p.y*.55,-p.y*.35)-vec2(0.,-18.);float w=uT*.22,k=cos(w),j=sin(w);q=mat2(k,j,-j,k)*q*.27;vec2 i=floor(q),f=fract(q)-.5;float h=h2(i+7.);
        z+=tinta(h*3.+uT*.24)*smoothstep(.36,.24,length(f-(vec2(h2(i),h2(i+3.))-.5)*.25))*step(.3,h)*2.3*uFesta;}
      return z;
    }`;
  const mat = (nome, vertexShader, fragmentShader, opt = {}) => {
    const m = new T.ShaderMaterial({ uniforms: U, vertexShader: /pw\(/.test(vertexShader) ? 'float pw(float a,float b){return pow(max(a,0.),b);}\n' + vertexShader : vertexShader, fragmentShader: COMUNE + fragmentShader, ...opt });
    m.name = nome; m.toneMapped = false; return m;
  };

  /* ---------- LE FACCIATE: intonaco che si stacca, mattoni, edera, finestre rotte o sprangate; dietro ognuna c'e' una
     stanza (interior mapping, senza geometria). Lo stile 5 e' la SEZIONE: il palazzo tagliato, con le stanze aperte ---------- */
  const facciata = mat('facciata', /* glsl */`
    attribute vec4 aS; attribute vec3 aA,aB; attribute vec2 aU;
    varying vec3 vP,vN,vA,vB; varying vec2 vU; flat varying vec4 vS;
    void main(){vP=position;vN=normal;vA=aA*aA;vB=aB*aB;vU=aU;vS=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    varying vec3 vP,vN,vA,vB; varying vec2 vU; flat varying vec4 vS;
    /* vS (il seme della casa, lo stile, le misure) e' «flat»: uguale identico in ogni pixel. Sfumato fra i vertici arrivava con
       un errore di un milionesimo, e le formule del caso (h1, h2) lo trasformavano in puntini neri che frizzavano sul legno */
    /* LE RIGHE CHE NON FRIZZANO. Una riga (asse, mattone, doga) piu' sottile di un pixel, muovendosi, lampeggia. riga() e' 1 dentro
       la fessura larga l (parte di 1), coi bordi morbidi quanto un pixel (w); lungi() dice quanto il disegno e' ormai troppo fitto
       per vedersi: li' si passa al suo colore medio, e il legno resta unito */
    float riga(float f,float l,float w){f=abs(f-.5);return smoothstep(.5-l*.5-w,.5-l*.5+w,f);}
    float lungi(float w){return smoothstep(.12,.42,w);}
    float gDet;
    vec3 carta(float h){return h<.2?vec3(.42,.20,.14):h<.4?vec3(.17,.30,.27):h<.6?vec3(.46,.36,.19):h<.8?vec3(.40,.25,.27):vec3(.24,.28,.36);}
    // la stanza: pareti con la carta da parati, scaffali, un letto, il buio in fondo
    vec3 stanza(vec2 f,vec3 D,vec3 r,float id,vec3 fuori,vec3 lampada,float negozio){
      vec3 p=vec3(f*D.xy,0.);
      vec3 t=vec3((r.x>0.?D.x-p.x:p.x)/max(abs(r.x),1e-4),(r.y>0.?D.y-p.y:p.y)/max(abs(r.y),1e-4),D.z/max(r.z,1e-4));
      float k=min(t.x,min(t.y,t.z));vec3 q=p+r*k,c,pap=carta(h1(id+2.));vec2 w=q.xy/D.xy;
      float sp=texture2D(uGrana,(k==t.x?q.zy:q.xy)*.23+id).r;
      if(k==t.z){
        c=pap*(.75+.25*mix(.5,step(.5,fract(w.x*14.)),gDet));float h=h1(id+3.);
        if(negozio>.5||h<.3){vec2 s=vec2(w.x*7.,w.y*4.);float b=h2(floor(s)+id);c=mix(vec3(.05,.04,.035),carta(b)*1.1,step(.14,fract(s.x))*step(.24,fract(s.y))*step(.45,b));}
        else if(h<.6)c*=1.-.8*step(abs(w.x-.7),.13)*step(w.y,.7);
        else c=mix(c,vec3(.30,.27,.2),step(abs(w.x-.35),.12)*step(abs(w.y-.62),.13));
      }else if(k==t.y)c=r.y>0.?vec3(.26,.24,.21):vec3(.15,.10,.07)*(.7+.5*mix(.9,step(.1,fract(q.x*3.)),gDet));
      else c=pap*(.8+.2*mix(.5,step(.5,fract(q.z*3.)),gDet));
      c=mix(c,vec3(.20,.18,.16),smoothstep(.45,.6,sp));                                              // intonaco caduto anche dentro
      float z0=D.z*.62,kk=z0/max(r.z,1e-4);vec2 o=(p+r*min(kk,k)).xy;                                 // un mobile in controluce
      if(kk<k){float mo=step(abs(o.x-D.x*(.25+.5*h1(id+5.))),.55+.4*h1(id+6.))*step(o.y,.55+.8*h1(id+7.));c=mix(c,vec3(.07,.05,.04),mo);}
      float gi=exp(-q.z*.55)*(.35+.65*smoothstep(0.,.5,w.y+.3));
      return c*(fuori*gi*1.15+lampada*1.7/(.5+dot(q-vec3(D.x*.5,D.y*.8,D.z*.5),q-vec3(D.x*.5,D.y*.8,D.z*.5))*.3));
    }
    void main(){
      vec3 n=normalize(vN),V=normalize(vP-uCam),t=normalize(cross(vec3(0.,1.,0.),n));float dist=distance(vP,uCam);
      float seed=vS.x,st=vS.y,W=vS.z,H=vS.w,m=malato(vP.xz),sez=step(4.5,st);
      float cw=sez>.5?4.2:st<.5?3.1:st<1.5?2.5:st<2.5?4.4:3.6,ch=st<1.5||sez>.5?3.3:3.7,T0=sez>.5?1.1:4.4;
      cw=W/max(1.,floor(W/cw));
      bool giu=vU.y<T0;float vet=W/max(1.,floor(W/5.2));
      vec2 D=giu?vec2(vet,T0):vec2(cw,ch),g=giu?vU/D:vec2(vU.x,vU.y-T0)/D,id=floor(g),f=fract(g),w=fwidth(g);
      float cod=h2(id+vec2(seed*37.,giu?91.:0.)+floor(n.xz*3.+.5)*7.),c2=fract(cod*57.31),c3=fract(cod*13.7);
      vec4 R=sez>.5?vec4(.035,.10,.965,.99):giu?vec4(.07,.12,.93,.80):st<.5?vec4(.24,.24,.76,.84):st<1.5?vec4(.16,.20,.84,.86):st<2.5?vec4(.08,.36,.92,.80):vec4(.30,.16,.62,.90);
      vec2 aa=max(w,vec2(.002));
      float win=smoothstep(R.x-aa.x,R.x+aa.x,f.x)*smoothstep(R.z+aa.x,R.z-aa.x,f.x)*smoothstep(R.y-aa.y,R.y+aa.y,f.y)*smoothstep(R.w+aa.y,R.w-aa.y,f.y);
      if(vU.y>H-.9&&sez<.5)win=0.;
      vec2 fi=(f-R.xy)/(R.zw-R.xy);
      vec2 vh=vU+vec2(seed*41.,seed*17.);
      float g1=texture2D(uGrana,vh*.13).r,g2=texture2D(uGrana,vec2(vh.x*.21,vh.y*.018)).g,g3=texture2D(uGrana,vh*.9).b,g4=texture2D(uGrana,vh*.041).r;
      float fine=1.-smoothstep(.03,.22,max(fwidth(vU.x),fwidth(vU.y)));
      // l'intonaco: macchie, colature nere, crepe
      vec3 into=vB*(.62+.55*g1)*(.72+.4*g3);into*=.45+.55*smoothstep(.22,.62,g2);
      float cre=abs(texture2D(uGrana,vh*.075).g-.5);into*=mix(1.,smoothstep(.0,.014,cre)*.6+.4,fine);
      // sotto: mattoni
      vec2 bq=vec2(vU.x*3.6,vU.y*10.);bq.x+=.5*mod(floor(bq.y),2.);vec2 bf=fract(bq);float bh=h2(floor(bq));
      vec2 bw=fwidth(vec2(vU.x*3.6,vU.y*10.));float bl=lungi(max(bw.x,bw.y)),malta=1.-max(riga(bf.x,.08,bw.x),riga(bf.y,.16,bw.y));bh=mix(bh,.5,bl);malta=mix(malta,.77,bl);vec3 matt=mix(vec3(.17,.15,.13),mix(vec3(.23,.085,.05),vec3(.33,.15,.09),bh)*(.7+.5*g3),mix(.8,malta,fine));
      float rov=.35+.65*fract(seed*5.71),sc=g4*.62+g1*.30+g3*.10,lim=.66-.17*rov-.10*exp(-vU.y*.35),pel=smoothstep(lim-.012,lim+.012,sc);
      if(st>2.5&&sez<.5){into=mix(vec3(.21,.09,.045),vB*.8,smoothstep(.4,.62,g1))*(.6+.6*g2);
        // le doghe: ognuna appena di un altro colore, e fra l'una e l'altra una fessura sottile. Da lontano e' una parete sola
        float dw=fwidth(vU.x*2.2),dl=lungi(dw);into*=mix(.90+.20*h1(floor(vU.x*2.2)+seed*13.),1.,dl)*(1.-.55*riga(fract(vU.x*2.2),.07,dw)*(1.-dl));pel=0.;}
      vec3 al=mix(into,matt,pel);al*=1.-.55*smoothstep(.05,.0,abs(sc-lim))*(1.-pel)*fine;                 // lo spessore dell'intonaco
      if(sez>.5)al=vec3(.25,.235,.21)*(.55+.7*g1)*${OR('.35', '1.')};
      float gi=min(abs(f.y-.015),1.);al*=.7+.3*smoothstep(0.,.03,gi);
      if(sez<.5)al*=1.-.5*smoothstep(.5,0.,fi.y-1.)*step(1.,fi.y)*step(abs(fi.x-.5),.5)*step(.45,c2);        // la fuliggine sopra le finestre bruciate
      // l'edera: sale da terra, o cola dal tetto
      float fo=texture2D(uGrana,vU*.62).r*.55+texture2D(uGrana,vU*1.9+.3).g*.45,ce=texture2D(uGrana,vec2(vh.x*.052,seed*3.)).r;
      float al1=(ce-.47)*60.*step(.35,fract(seed*9.1)),al2=(texture2D(uGrana,vec2(vh.x*.061,seed*7.+.4)).g-.56)*46.;
      float ed=max(smoothstep(-.6,.8,al1-vU.y+(fo-.5)*7.),smoothstep(-.6,.8,al2-(H-vU.y)+(fo-.5)*7.))*step(.40,fo);
      ${OR('ed=0.;', '')}vec3 foglia=mix(vec3(.012,.018,.010),vec3(.045,.060,.030),smoothstep(.4,.75,fo))*mix(1.,.7,pel);
      foglia=mix(foglia,vec3(.105,.016,.018)*(.4+fo),uRov*.8);
      if(uRov>.01){float mu=smoothstep(0.,.35,uRov*2.1*(texture2D(uGrana,vec2(vh.x*.043,vh.y*.010)).r*1.8-.34)-vU.y*.040*(1.6-uRov));al=mix(al,vec3(.022,.013,.016)*(.4+g3),mu*.88);}   // la muffa nera sale da terra
      vec3 lu=neon(vP,n)+cielo(n);float base=smoothstep(0.,2.6,vU.y)*.35+.65;
      // l'ombra del davanzale e della cornice, dal lato del sole
      float inc=sez>.5?1.:1.-.45*(smoothstep(0.,-.10,fi.y)*smoothstep(-.42,-.1,fi.y)*step(abs(fi.x-.5),.56));
      vec3 c=al*lu*base*1.35*inc;
      // chi ci abita ancora: poche luci calde
      float accesa=giu?step(.86,cod):step(mix(.93,.86,uNotte),cod);accesa*=1.-m*.65*step(.4,c3);if(sez>.5)accesa=step(.95,cod);
      ${OR('accesa*=step(.45,c3)*(1.-.85*step(.55,h1(floor(uT*.4+cod*9.)+cod*31.))*step(.4,h1(floor(uT*11.)+cod*99.)));al*=.42;', 'accesa*=1.-.9*step(.30,c2)*step(.5,h1(floor(uT*.35+cod*9.)+cod*31.))*step(.4,h1(floor(uT*11.)+cod*99.));accesa*=mix(1.,step(.30,fract(cod*7.7)),uNotte);al*=mix(1.,.55,uNotte);')}
      vec3 lc=contagia(giu?mix(vec3(1.,.62,.28),vA*1.3,.35):mix(vec3(1.,.55,.22),vec3(1.,.8,.5),c3),m*.75)*mix(1.5,1.,uNotte);
      accesa*=1.-.85*spento(vP.xz);
      if(uRov>.05&&!giu&&sez<.5){float oc=step(1.-.13*uRov,fract(cod*31.7));accesa=max(accesa,oc*(.55+.45*sin(uT*1.1+cod*40.)));lc=mix(lc,vec3(1.9,.10,.05),oc);}   // dietro alcune finestre c'e' qualcuno, e guarda
      float lon=smoothstep(.22,.6,max(w.x,w.y));
      gDet=1.-smoothstep(9.,26.,dist);vec3 vetro=vec3(0.),giorno=cielo(n)*${OR('.6', '1.5')}+vec3(.9,.5,.24)*max(0.,dot(n,SOLE))*sole(vP,n)*(1.-uNotte);
      if(win>.001){
        vec3 r=vec3(dot(V,t),V.y,-dot(V,n));
        vec3 rf=reflect(V,n);float fr=.07+.65*pw(1.-max(0.,-dot(V,n)),4.);
        vec3 spec=(coloreAria(rf)*1.3+luceQui(vP.xz+rf.xz*9.).rgb*.5*uNotte*exp(-vP.y*.05))*(.55+.45*g3);
        float asse=sez>.5?0.:step(cod,giu?.30:.22);                                                     // sprangata con le assi
        vec3 dentro=dist<${hi ? '80.' : '40.'}?stanza(clamp(fi,0.,1.),vec3(D.x*(sez>.5?.93:.86),D.y*(sez>.5?.9:.8),giu?5.:4.),r,cod*311.,giorno*(sez>.5?1.25:.8),lc*accesa*1.6,giu?1.:0.):giorno*.075+lc*accesa*.4*(.6+fi.y);
        // il vetro rotto: restano le schegge attaccate alla cornice
        vec2 ce2=fi-vec2(.35+.3*c2,.4+.2*c3);float an=atan(ce2.y,ce2.x),ro=.20+.26*texture2D(uGrana,vec2(an*.9+cod*9.,cod)).b+.10*c2;
        float sch=smoothstep(ro-.01,ro+.01,length(ce2*vec2(1.,1.1))),int0=step(.62,c2)*step(.5,1.-accesa*.5),v0=sez>.5?0.:max(int0,sch*step(.18,c3));
        vetro=dentro;vetro=mix(vetro,vetro*.45+spec*(fr+.16)+vec3(.05,.045,.035)*lu*(.3+.7*g1),v0);
        float te=step(.55,c3)*step(c2,.5)*step(fi.y,1.)*step(.25+.5*g2+.2*sin(fi.x*13.+cod*20.),fi.y)*(giu||sez>.5?0.:1.);vetro=mix(vetro,mix(vec3(.28,.23,.17),vB,.4)*lu*.6*(.6+.4*sin(fi.x*44.)),te*.9);   // una tenda strappata
        if(asse>.5){float y=fi.y*4.6+.35*sin(fi.x*2.+cod*30.)*(c2-.5)*3.,k=floor(y),q=fract(y),aw=w.y*4.6/(R.w-R.y)+w.x*.6,al2=lungi(aw);vec3 le=mix(vec3(.19,.128,.080),vec3(.23,.166,.110),mix(h1(k+cod*40.),.5,al2))*(.6+.7*texture2D(uGrana,vec2(vU.x*.35,vU.y*3.+k)).g);vetro=mix(dentro*.4,le*lu*1.3,mix((1.-riga(q,.09,aw))*step(h1(k*3.+cod*7.),.88),.84,al2));}
        if(giu&&cod>.30&&cod<.62){float b=mix(fract(vU.y*5.),.5,lungi(fwidth(vU.y*5.)));vec3 sa=mix(vec3(.24,.10,.05),mix(vB,vA,.25)*.5,smoothstep(.36,.58,g1));sa=mix(sa,vA*.55,smoothstep(.55,.57,texture2D(uGrana,vU*.17+cod).g)*.7);vetro=sa*lu*(.62+.55*b)*(.7+.5*g3);}   // la saracinesca scritta
        else if(giu)vetro=mix(vetro,vetro*.3,1.-step(.015,abs(fi.x-.5)));
        else if(sez<.5&&asse<.5){float tel=min(step(.03,abs(fi.x-.5)),step(.022,abs(fi.y-.62)));vetro=mix(mix(vec3(.10,.085,.07),vec3(.20,.19,.17),c3)*lu,vetro,max(tel,step(.8,c2)));}
        if(sez<.5){float bo=min(min(fi.x,1.-fi.x)*(R.z-R.x)*D.x,min(fi.y,1.-fi.y)*(R.w-R.y)*D.y);vetro*=.45+.55*smoothstep(.0,.16,bo);}
      }
      vec3 media=mix(al*lu*.55,lc*.2,accesa*.6);
      c=mix(c,vetro,win);c=mix(c,media,lon*.7*win);
      if(sez<.5)c=mix(c,foglia*lu*1.7*(.5+.9*fo),ed*mix(1.,.75,win));
      // i ferri nel cemento tagliato
      if(sez>.5)c=mix(c,vec3(.16,.06,.03)*lu,(1.-win)*step(.86,fract(vU.x*2.7))*step(f.y,.1)*fine);
      // i tubi al neon rimasti: pochi, malati, si vedono di notte
      float q=fract(seed*7.31),tubo=0.;
      if(${OR('false', 'q>.80&&sez<.5')}){float x=min(vU.x,W-vU.x);tubo+=exp(-pow((x-.22)*13.,2.))*step(T0,vU.y)*step(vU.y,H-2.)*step(.3,h1(floor(vU.y*.4)+seed*31.));tubo+=.06*exp(-abs(x-.22)*1.4)*step(T0,vU.y);}
      c+=contagia(vA,m)*tubo*step(.16,h1(floor(uT*11.)+seed*77.))*2.*uNotte*(1.-spento(vP.xz));
      gl_FragColor=vec4(aria(c,vP),1.);
    }`);

  /* ---------- LA STRADA BAGNATA: il riflesso della citta', tirato dall'asfalto ruvido, netto nelle pozze ---------- */
  const TAP = hi ? 7 : 3;
  const strada = mat('strada', /* glsl */`
    attribute vec4 aS; attribute vec2 aU; uniform mat4 uRifM; varying vec3 vP; varying vec4 vR,vS; varying vec2 vU;
    void main(){vP=position;vU=aU;vS=aS;vR=uRifM*vec4(position.x,0.,position.z,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, /* glsl */`
    uniform sampler2D uRif; uniform float uRifOk,uPioggia,uBat; varying vec3 vP; varying vec4 vR,vS; varying vec2 vU;
    vec2 gocce(vec2 p){vec2 r=vec2(0.);for(int k=0;k<${hi ? 2 : 1};k++){vec2 q=p*(k==0?1.7:2.9)+float(k)*7.3,i=floor(q),f=fract(q)-.5;float h=h2(i),a=fract(uT*(.8+h*.5)+h*9.);
      vec2 o=f-(vec2(h2(i+3.),h2(i+8.))-.5)*.5;float d=length(o),w=sin((d-a*.45)*48.)*smoothstep(.07,0.,abs(d-a*.45))*(1.-a);r+=o/max(d,.01)*w;}return r;}
    void main(){
      vec2 p=vP.xz;vec3 v=vP-uCam;float dist=length(v);v/=dist;float tipo=vS.x;
      float g1=texture2D(uGrana,p*.021).r,g2=texture2D(uGrana,p*.17).g,g3=texture2D(uGrana,p*.83).b,g4=texture2D(uGrana,p*2.7).r;
      float mar=0.;vec3 al;float ruv=1.;
      // le pozze: poche, larghe, coi bordi morbidi; nella strada stanno dove l'acqua si ferma davvero, lungo i marciapiedi e nei solchi delle ruote
      float bag=texture2D(uGrana,p*.0135+.3).r*.62+texture2D(uGrana,p*.057).g*.38,poz=smoothstep(mix(.70,.56,uPioggia),mix(.80,.72,uPioggia),bag);
      vec2 fw=fwidth(p);float fine=1.-smoothstep(.02,.16,max(fw.x,fw.y));
      if(tipo<.5){                                                                          // asfalto: nero, bagnato, uguale dappertutto. A disegnarlo sono le strisce e i riflessi
        al=mix(vec3(.105,.096,.084),vec3(.040,.043,.044),uNotte)*(.74+.34*g3+.40*(g4-.5)*fine);
        float W=vS.y,L=vS.z,u=vU.x,z=vU.y,cons=smoothstep(.22,.50,g2*.6+g3*.4)*(.62+.38*g4);
        float e=max(fwidth(u),.01),lato=W*.5-abs(u),solco=exp(-pow((abs(abs(u)-W*.25)-.85)*2.4,2.));
        poz=max(poz*.85,smoothstep(mix(.92,.62,uPioggia),1.15,smoothstep(1.5,.0,lato)*.85+solco*.30+bag*.42));
        mar+=smoothstep(.07+e,.07,abs(abs(u)-(W*.5-.55)));
        if(W>12.)mar+=smoothstep(.06+e,.06,abs(abs(u)-.16));
        else mar+=smoothstep(.06+e,.06,abs(u))*step(.5,fract(z*.16));
        if(L>20.){float zz=min(z,L-z);if(zz>1.&&zz<4.2)mar=max(step(.45,fract(u*.85))*step(abs(u),W*.5-.4),0.);else if(zz<=1.)mar=0.;}
        al=mix(al,vec3(.30,.27,.21),clamp(mar,0.,1.)*cons*.62);
        vec2 rq=vec2(floor(p.x/11.),floor(p.y/17.)),rp=vec2(fract(p.x/11.)*11.,fract(p.y/17.)*17.);float rh=h2(rq+5.);vec2 rm=vec2(1.2+rh*1.4,1.6+3.*fract(rh*7.)),rc=abs(rp-vec2(5.5,8.5));   // rattoppi: rettangoli di bitume col bordo, non macchie
        if(rh>.62&&rc.x<rm.x&&rc.y<rm.y){float bo=min(rm.x-rc.x,rm.y-rc.y);al*=.70;al*=mix(1.,.45,smoothstep(.07,.03,abs(bo-.05))*fine);}
        float fr1=abs(texture2D(uGrana,p*.043).g-.5);float cre=smoothstep(.0085,.001,fr1)*smoothstep(.42,.56,g1);al*=1.-.75*cre*max(fine,.2);   // le crepe: sottili, nere
        al=mix(al,vec3(.060,.052,.042)*(.6+.6*g3),smoothstep(.55,.0,lato)*.55);                       // la fanghiglia, solo contro il cordolo
        float tom=length(p-floor(p/vec2(23.,31.)+.5)*vec2(23.,31.)-vec2(2.,3.));               // tombini
        if(tom<.45&&W<16.&&abs(u)<W*.5){al=vec3(.03)*(.6+.8*step(.5,fract(p.x*9.))*step(.5,fract(p.y*9.)));poz*=.3;}
      }else if(tipo<1.5){                                                                      // marciapiede: lastre
        vec2 q=p*vec2(.83,.83);float gi=min(min(fract(q.x),1.-fract(q.x)),min(fract(q.y),1.-fract(q.y)));
        float ro=h2(floor(q)+3.);al=mix(vec3(.150,.136,.118),vec3(.046,.047,.046),uNotte)*(.72+.28*ro)*(.70+.5*g3);al*=mix(1.,.34+.66*smoothstep(0.,.05,gi),fine);al*=1.-.55*step(.93,ro);poz*=.45;
      }else if(tipo<2.5){                                                                      // la piazza: un occhio inciso nella pietra
        vec2 q=p-vS.zw;float r=length(q),a=atan(q.y,q.x);
        al=mix(vec3(.17,.15,.125),vec3(.040,.043,.045),uNotte)*(.70+.45*g3);
        float rg=abs(fract(r*.25)-.5);al*=mix(1.,.55+.45*smoothstep(.0,.04,rg),fine);
        float ra=abs(fract(a*7.6394)-.5)*r;if(r>6.&&r<30.)al*=.5+.5*smoothstep(.0,.12,ra);
        float ner=smoothstep(.12,.0,abs(r-30.))+smoothstep(.1,0.,abs(r-6.));al*=p.y<-117.?.62:1.;
        al+=contagia(vec3(.2,1.1,1.2),max(malato(p),step(p.y,-113.)*.9))*ner*(1.2+.5*sin(uT*1.4-r*.2))*max(uNotte,uFesta);poz*=.55;
        if(uFesta>.01&&r<30.){vec2 t=floor(p/2.),tf=abs(fract(p/2.)-.5);float b=floor(uBat),h=h2(t+floor(b*.5)*3.7);                                     // la pista: le lastre si accendono a tempo
          al+=tinta(h*2.)*step(.45,h)*smoothstep(.49,.44,max(tf.x,tf.y))*(.12+.55*pw(1.-fract(uBat),2.))*uFesta*smoothstep(30.,16.,r)*1.4;}
      }else if(tipo<3.5){al=vec3(.004,.010,.014);poz=1.;}
      else if(tipo<4.5){al=mix(vec3(.17,.13,.09),vec3(.052,.046,.036),uNotte)*(.55+.55*g3+.30*g2);poz*=.5;}       // terra e sterpaglia
      else{al=vec3(.02,.05,.01);poz=1.;}
      float acqua=step(2.5,tipo)*step(tipo,3.5);
      if(uRov>.01&&acqua<.5&&tipo<4.5){                                                             // le radici nere sotto l'asfalto, e i petali
        float ve=abs(texture2D(uGrana,p*.021+.7).g-.5)-.004,v2=abs(texture2D(uGrana,p*.063+.2).r-.5);al=mix(al,vec3(.012,.007,.009),clamp(smoothstep(.030*uRov,.0,ve)+smoothstep(.016*uRov,.0,v2)*.8,0.,1.)*min(1.,uRov*1.4));
        if(${OR('false', 'dist<70.&&p.y>-117.')}){vec2 q=p*2.9,i=floor(q);float h=h2(i),an=h*6.283,k=cos(an),j=sin(an);vec2 o=mat2(k,-j,j,k)*(fract(q)-.5-(vec2(h2(i+3.),h2(i+8.))-.5)*.4);float pe=smoothstep(.30,.22,length(o*vec2(1.,3.1+1.6*o.x)))*step(h,uRov*.95)*smoothstep(.70-.42*uRov,.80-.42*uRov,texture2D(uGrana,p*.031).b+.2);
          al=mix(al,mix(vec3(.60,.56,.50),vec3(.36,.05,.045),step(.78,fract(h*7.3)))*(.55+.6*g3),pe*fine);poz*=1.-pe*.8;}
      }
      vec4 L=luceQui(p);float m=malato(p);
      vec3 lu=neon(vP,vec3(0.,1.,0.))*(.35+.65*L.a)+cielo(vec3(0.,1.,0.))*L.a;
      vec3 c=al*lu*2.;
      vec2 rn=vec2(0.);
      if(dist<26.)rn=gocce(p)*uPioggia*(.35+.65*poz)*(1.-dist/26.);
      if(acqua>.5){rn+=vec2(sin(p.x*.8+uT*1.1+g1*9.),sin(p.y*1.3-uT*.9+g2*7.))*.35+vec2(g3-.5,g4-.5)*.6;}
      float ng=(g3-.5)*(1.-poz)*.6;
      float fr=.04+.96*pw(1.-max(0.,-v.y),5.);
      float for0=mix(.36*max(uPioggia,${OR('.12', '.62*uNotte')}),.95,poz)*mix(.32+.68*fr*1.2,1.,.25*uNotte)*L.a;if(uNotte<1.)for0*=mix(.75,1.,uNotte);
      vec3 rif;
      if(uRifOk>.5){
        vec2 uv=vR.xy/vR.w+rn*.018+vec2(ng*.02,0.);rif=vec3(0.);float k=0.,st=mix(.085,.006,poz)*min(1.,9./max(dist,3.)+.25),j=h2(gl_FragCoord.xy+fract(uT)*60.);
        for(int i=0;i<${TAP};i++){float a=(float(i)+j)/${TAP}.;float w=1.-a*.7;rif+=min(texture2D(uRif,uv+vec2((a-.5)*st*.16*(1.-poz),(a-.38)*st)).rgb,vec3(5.))*w;k+=w;}
        rif/=k;
      }else{vec3 r=reflect(v,normalize(vec3(rn.x*.3,1.,rn.y*.3)));rif=coloreAria(r)+contagia(luceQui(p+r.xz*(6.+3.*g3)).rgb*1.6,m);}
      c+=rif*for0*mix(1.05,1.25,poz)*(tipo>.5&&tipo<1.5?.62:1.);
      c+=length(rn)*lu*.10;
      if(tipo>4.5){float on=texture2D(uGrana,p*.06+uT*.01).r;c=c*.4+vec3(.25,1.5,.16)*(.35+.9*smoothstep(.35,.7,on))*(.8+.2*sin(uT*1.3));}                         // la pozza che brilla, nel cratere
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
      float g=texture2D(uGrana,q*.31).r*.6+texture2D(uGrana,q*${OR('(abs(n.y)>.6?vec2(1.7):vec2(.9,.22))', 'vec2(.9,.12)')}).g*.6;
      vec3 al=vC.rgb*(.35+.95*g);
      float gm=texture2D(uGrana,vP.xz*.09+vP.y*.05).g,fe=step(max(max(vC.r,vC.g),vC.b)-min(min(vC.r,vC.g),vC.b),.022);
      al=mix(al,vec3(.19,.075,.035)*(.4+.9*g),fe*smoothstep(.52,.66,texture2D(uGrana,q*.17+.2).r)*step(em,.1)*${OR('.22', '.8')});                          // ruggine e sporco
      ${OR('al=mix(al,vec3(.085,.078,.074)*(.4+.8*g),smoothstep(.55,.9,n.y)*smoothstep(.40,.62,g*.6+gm*.45)*step(em,.1)*.5);', 'al*=mix(1.,.62,uNotte*step(em,.1));al=mix(al,vec3(.070,.064,.056)*(.4+.8*g),smoothstep(.55,.9,n.y)*smoothstep(.40,.62,g*.6+gm*.45)*step(em,.1)*.5);')}   // polvere e muschio sopra
      vec3 lu=neon(vP,n)*(.75+.25*max(0.,n.y+.4))+cielo(n);
      vec3 c=al*lu*1.5;
      vec3 r=reflect(V,n);float fr=pw(1.-max(0.,-dot(V,n)),4.);                    // bagnato: i bordi e le cose piatte prendono il neon
      c+=(contagia(luceQui(vP.xz+r.xz*5.).rgb,m)*exp(-vP.y*.08)+coloreAria(r)*.8)*(fr*.55+.10*max(0.,n.y))*g*mix(.28,1.,uNotte);
      c+=contagia(vC.rgb,m*.85)*em*mix(.8,1.,uNotte)*(.92+.08*sin(uT*2.3+vP.x+vP.z))*tremi(vP.xz);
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
        float f=${OR('tremi(vP.xz)', 'tremi(vP.xz)*(g>.86?step(.3,k):1.)')};
        vec3 col=contagia(vC.rgb*vC.rgb,m*.9);
        float nuc=t.r;                                                                    // r: il tubo, g: il pannello, b: la seconda tinta
        c=(col*(nuc*2.6)+vec3(1.)*pow(nuc,4.)*${OR('.10', '.55')}+col*t.g*.16+mix(col.gbr,vec3(1.),.3)*t.b*1.5)*f*vC.a*2.;
        if(!gl_FrontFacing&&vF.y<.5)c*=.12;
        f*=mix(1.,step(.35+.3*uRov,h1(floor(uT*7.)+vF.x*31.)),uRov*${OR('.25', '.7')});float morta=${OR('0.', 'step(mix(.42,.14,uRov),fract(vF.x*29.3))')};vec3 lu=neon(vP,vN)+cielo(vN);float gr=texture2D(uGrana,vP.xz*.2+vP.y*.23).r;
        vec3 ver=mix(vec3(.10,.085,.07),mix(vC.rgb*vC.rgb,vec3(.42,.38,.3),.45),clamp(nuc+t.b*.6,0.,1.))*(.45+.8*gr);ver=mix(ver,vec3(.17,.07,.035),smoothstep(.5,.62,gr));
        c=c*mix(.55,1.,uNotte)*(1.-morta)+ver*lu;
      }
      gl_FragColor=vec4(aria(c,vP),1.);
    }`, { side: T.DoubleSide });

  /* ---------- GLI ALONI: la luce che si vede nell'aria ---------- */
  const alone = mat('alone', /* glsl */`
    attribute vec4 aP; attribute vec4 aC; varying vec2 vQ,vZ; varying vec4 vC; varying float vK;
    uniform vec3 uCam; uniform float uT,uNotte; uniform vec4 uNodi[${NN}];${OR(`uniform vec4 uTremi[${NT}];`, `uniform sampler2D uGrana;float h1(float n){return fract(sin(n*127.13)*43758.5453);}
    float lampo1(float i){float b=step(.62,h1(floor(uT*.33+i*.37)+i*5.1));return 1.-b*.82*step(.42,h1(floor(uT*12.)+i*17.));}
    float tremi(vec2 p){float k=textureLod(uGrana,p*.0093+.4,0.).r*14.,i=floor(k);return mix(lampo1(i),lampo1(i+1.),smoothstep(.3,.7,k-i));}`)}
    void main(){
      vQ=position.xy;vec3 p=aP.xyz;vZ=p.xz;vec4 mv=modelViewMatrix*vec4(p,1.);float d=-mv.z;
      mv.xy+=position.xy*aP.w;vC=aC;
      vK=smoothstep(1.5,7.,d)*exp(-d*.0085)*(.93+.07*sin(uT*3.+p.x*5.))*mix(.45,1.,uNotte);
      ${OR(`{float k=0.,a=0.;for(int i=0;i<${NT};i++){float w=1.-smoothstep(uTremi[i].z*.35,uTremi[i].z,distance(p.xz,uTremi[i].xy));w*=w;k+=w;a+=w*uTremi[i].w;}vK*=mix(1.,a/max(k,.0001),min(1.,k*4.));}`, 'vK*=tremi(p.xz);')}
      float m=0.;for(int i=0;i<${NN};i++)m=max(m,(1.-uNodi[i].w)*(1.-smoothstep(uNodi[i].z*.45,uNodi[i].z,distance(p.xz,uNodi[i].xy))));
      float y=dot(vC.rgb,vec3(.4,.4,.2));vC.rgb=mix(vC.rgb,vec3(1.25,.07,.045)*y,m*.85);
      gl_Position=projectionMatrix*mv;if(vK*aC.a<.006)gl_Position=vec4(2.,2.,2.,1.);
    }`, /* glsl */`
    varying vec2 vQ,vZ; varying vec4 vC; varying float vK;
    void main(){float r=length(vQ);if(r>1.)discard;float a=pw(1.-r,2.6);gl_FragColor=vec4(vC.rgb*(a*.55+.5*pw(1.-r,12.))*vK*vC.a*(1.-.85*spento(vZ)),1.);}`,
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
      vec3 sotto=mix(vec3(.016,.026,.028),vec3(.012,.044,.048),smoothstep(-.6,.6,d.x+n1-.5))+vec3(.150,.018,.012)*pow(max(0.,-d.z),2.);
      sotto+=vec3(.085,.010,.008)*uRov*(.5+n1);
      sotto=mix(sotto,vec3(.17,.17,.20)+vec3(.35,.16,.06)*max(0.,-d.z),uAlba*.7);
      vec3 notte=mix(c,sotto*(.25+1.2*nu*n2),smoothstep(.0,.3,d.y)*.85);
      float so=max(0.,dot(d,SOLE));notte+=vec3(.08,.13,.14)*nu*n2*pow(so,5.)*1.6;float lu0=smoothstep(.9986,.9990,so);notte=mix(notte,vec3(1.45,1.40,1.25)*(.55+.6*nuv(d.xy*3.1)),lu0*(1.-nu*.55))+vec3(.14,.20,.21)*pow(so,220.)*(1.-nu*.4);vec3 nub=mix(vec3(.13,.115,.12),mix(vec3(.62,.36,.21),vec3(1.5,.78,.32),so*so),smoothstep(.62,.30,n2+n1*.25));   // nuvole di cenere, accese di sotto
      vec3 gio=mix(coloreAria(d),nub,smoothstep(.03,.24,d.y)*nu*.82);gio+=vec3(2.6,1.5,.7)*smoothstep(.9955,.9975,so)*(1.-nu*.75);
      c=mix(gio,notte,uNotte);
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
        float iri=smoothstep(.178,.166,r),pr=.058+.008*sin(uT*.9)-.022*uRov,pup=smoothstep(pr,pr-.008,r);
        vec3 bi=vec3(.050,.040,.036)*(.6+.6*n2),sang=vec3(.8,.05,.03)*pow(fib,3.-1.6*uRov)*smoothstep(.15,.5,length(e))*(1.+1.2*uRov);
        vec3 ir=mix(vec3(1.7,.10,.03),vec3(1.9,.75,.16),smoothstep(.15,.06,r))*(.30+1.1*fib*fib);
        ir=mix(ir,vec3(dot(ir,vec3(.45,.35,.2)))*vec3(.10,.38,.36)+vec3(.36,.24,.09)*smoothstep(.095,.062,r)*fib,1.-uOcchio.w);   // in pace e' color petrolio; quando si sveglia diventa rosso
        vec3 oc=mix(bi+sang,ir,iri);oc*=1.-pup;oc*=.55+.45*smoothstep(al,al*.2,abs(e.y));
        oc+=vec3(.55)*smoothstep(.022,.008,length(i-vec2(.045,.055)));
        float velo=.34+.66*smoothstep(.75,.25,n2+.18);
        oc=mix(oc,oc*.7+coloreAria(d)*.75,1.-uNotte);
        c=mix(c,oc*.62,lid*velo*mix(1.,.0,uFesta)*mix(.72,1.,uNotte));
        float orlo=exp(-abs(abs(e.y)-al)*34.)*smoothstep(0.,.30,l)+.35*exp(-length(e)*3.2)*smoothstep(.6,.82,z);
        c+=mix(vec3(.04,.20,.20),vec3(.75,.06,.03),uOcchio.w)*orlo*.5*(1.-uAlba*.6)*(1.-uFesta)*mix(.3,1.,uNotte);
        // LA PALLA DA DISCOTECA: l'occhio si specchia in mille quadretti
        if(uFesta>.001){float br=.27*smoothstep(0.,.7,uFesta),rr=length(e)/max(br,.001);
          if(rr<1.){float zz=sqrt(1.-rr*rr);vec3 N=vec3(e/br,zz);float la=asin(clamp(N.y,-1.,1.)),lo=atan(N.x,N.z)+uT*.5;float righe=floor(la*7.),nc=max(4.,floor(cos((righe+.5)/7.)*26.));vec2 ti=vec2(lo/6.2832*nc,la*7.),tf=fract(ti);vec2 tid=vec2(mod(floor(ti.x),nc),righe);
            float h=h2(tid+3.),bo=step(.07,tf.x)*step(.07,tf.y);float la2=pow(max(0.,sin(h*40.+uT*(1.5+h*3.))),14.);vec3 col=tinta(h*2.+uT*.16);
            c=mix(vec3(.012,.014,.02),(vec3(.16,.19,.25)*(.35+h)*(.4+.9*max(0.,dot(N,normalize(vec3(-.5,.6,.6)))))+col*(.18+la2*4.)),bo);}
          else{float an=atan(e.y,e.x),rag=pow(max(0.,sin(an*7.+uT*.5)),10.)+pow(max(0.,sin(an*11.-uT*.7)),18.);c+=mix(vec3(1.1,.12,.06),vec3(1.,.62,.24),.5+.5*sin(an*3.+uT))*(rag*.5*exp(-(rr-1.)*.7)+.5*exp(-(rr-1.)*5.))*uFesta;}
          if(abs(e.x)<.0035&&e.y>br)c=mix(c,vec3(.02),uFesta);}
      }
      gl_FragColor=vec4(pellicola(c),1.);
    }`, { side: T.BackSide, depthWrite: false });

  /* ---------- LA PIOGGIA di notte, la cenere di giorno: le stesse righe, tutte nella scheda video ---------- */
  const pioggia = mat('pioggia', /* glsl */`
    attribute vec4 aP; uniform float uT,uPioggia; uniform vec3 uCam; varying float vA,vC; varying vec2 vQ;
    void main(){
      float ce=1.-step(.5,uPioggia);vec3 b=vec3(26.,16.,26.);vec3 p=aP.xyz*b;
      if(ce>.5){p.y-=uT*(.18+aP.w*.35);p.x+=uT*(.5+aP.w*.5)+sin(uT*.6+aP.w*40.)*.5;p.z+=cos(uT*.5+aP.w*31.)*.5;}else{p.y-=uT*(13.+aP.w*7.);p.x+=uT*1.6;}
      p=mod(p-uCam,b)-b*.5+uCam;vec3 v=normalize(p-uCam);float d=distance(p,uCam);
      if(ce>.5){vec3 l=normalize(cross(v,vec3(0.,1.,0.))),u=cross(l,v);float s=(.006+.012*aP.w*aP.w)*(1.+d*.05),a=uT*(1.+aP.w*2.)+aP.w*50.;p+=(l*(position.x*cos(a)-position.y*2.*sin(a))+u*(position.x*sin(a)+position.y*2.*cos(a))*.7)*s;vA=smoothstep(.5,2.,d)*(1.-smoothstep(9.,13.,d));}
      else{vec3 l=normalize(cross(v,vec3(.11,-1.,0.)));p+=l*position.x*(.0035+d*.0009)+vec3(-.06,.5,0.)*position.y*(.6+aP.w*.8);vA=smoothstep(${OR('2.2,4.5', '.6,2.')},d)*(1.-smoothstep(8.,13.,d))*step(aP.w,uPioggia)*${OR('.55', '1.')};}
      vA*=step(0.,p.y);vC=ce;vQ=p.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`, /* glsl */`
    varying float vA,vC; varying vec2 vQ; void main(){if(vC>.5){float s=sole(vec3(vQ.x,uCam.y,vQ.y),vec3(0.));gl_FragColor=vec4((vec3(.10,.085,.07)+vec3(.8,.42,.16)*s)*vA,1.);}
      else{vec3 l=luceQui(uCam.xz).rgb;gl_FragColor=vec4((mix(${OR('vec3(.115,.10,.10)', 'vec3(.070,.105,.110)')},vec3(.20,.055,.045),uRov*.8)+l*.45+uLampo*.4)*vA*.55,1.);}}`,
    { transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });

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

  /* ---------- IL VERDE E LE CARTACCE: ciuffi, cespugli, rampicanti, chiome, fogli. Quadri incrociati, mossi dal vento ---------- */
  const piante = mat('piante', /* glsl */`
    attribute vec4 aP,aV; uniform float uT; varying vec2 vU,vL; varying vec3 vP; varying float vH,vS;
    void main(){float cel=aV.x,sc=aV.w;vec3 p=position;float giu=step(2.5,cel)*step(cel,3.5),steso=step(4.5,cel)*step(cel,5.5);
      if(steso>.5)p=vec3(p.x,0.,(p.y-.5)*step(abs(p.z),.001));
      p.y-=giu;float alt=giu>.5?-p.y:p.y;p*=vec3(aV.z,aP.w,aV.z);if(steso>.5)p.y=.02+.02*sc;
      float c=cos(aV.y),s=sin(aV.y);p.xz=mat2(c,-s,s,c)*p.xz;p+=aP.xyz;
      float ve=sin(uT*1.3+p.x*.5+p.z*.4)+.5*sin(uT*3.1+p.x*1.7+sc*9.);p.xz+=vec2(.07,.045)*ve*alt*alt*(1.-steso)*min(1.2,aP.w);
      vL=vec2(mod(cel,4.),floor(cel/4.));vU=(vL+vec2(uv.x*.98+.01,1.-(uv.y*.98+.01)))/vec2(4.,2.);vP=p;vH=alt;vS=sc;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
    uniform sampler2D uVerde; varying vec2 vU,vL; varying vec3 vP; varying float vH,vS;
    void main(){vec4 t=texture2D(uVerde,vU);if(t.a<.42)discard;vec3 V=normalize(vP-uCam);
      vec3 al=t.rgb*t.rgb*mix(vec3(1.1,.95,.7),vec3(.8,1.,.75),vS);${OR('al=mix(vec3(dot(al,vec3(.33))),al,.35)*vec3(.55,.48,.44);', 'al=mix(al,vec3(dot(al,vec3(.33)))*vec3(.62,.66,.50)+al*.18,uNotte);')}vec3 lu=neon(vP,vec3(0.,1.,0.))*.8+cielo(vec3(0.,1.,0.));
      lu+=COLSOLE*.55*pow(max(0.,dot(V,SOLE)),3.)*sole(vP,vec3(0.))*(1.-uNotte);                      // il sole attraverso le foglie
      gl_FragColor=vec4(aria(al*lu*1.5*(.45+.55*vH),vP),1.);}`, { side: T.DoubleSide });
  const fuoco = mat('fuoco', /* glsl */`
    attribute vec4 aP; uniform float uT; varying vec2 vQ; varying float vS;
    void main(){vec4 mv=modelViewMatrix*vec4(aP.xyz,1.);mv.xy+=vec2(position.x*aP.w*.62,(position.y*.5+.5)*aP.w*1.9);vQ=position.xy;vS=aP.x*3.7+aP.z;gl_Position=projectionMatrix*mv;}`, /* glsl */`
    varying vec2 vQ; varying float vS;
    void main(){float y=vQ.y*.5+.5;float g=texture2D(uGrana,vec2(vQ.x*.16+vS,y*.22-uT*.42+vS)).r*.6+texture2D(uGrana,vec2(vQ.x*.35-vS,y*.4-uT*.8)).g*.5;
      float f=g*1.25-y*.95-abs(vQ.x)*(.45+.7*y)+.12;f*=smoothstep(0.,.1,y);float a=smoothstep(.0,.28,f);if(a<.01)discard;
      gl_FragColor=vec4((mix(vec3(1.4,.20,.03),vec3(2.4,1.5,.55),smoothstep(.12,.5,f)))*a,1.);}`, { transparent: true, blending: T.AdditiveBlending, depthWrite: false });

  return { piante, fuoco, U, COMUNE, mat, facciata, strada, pezzi, insegna, alone, volta, pioggia, vapore, fascio };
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
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

/* l'atlante del verde (4x2): 0 erba · 1 erba secca · 2 cespuglio · 3 rampicante che pende · 4 chioma · 5 cartaccia · 6 margheritine · 7 rami secchi */
function verde() {
  const N = 256, c = document.createElement('canvas'); c.width = N * 4; c.height = N * 2; const f = c.getContext('2d'); let s = 5; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), cel = (i, fn) => { f.save(); f.translate((i % 4) * N, (i >> 2) * N); f.beginPath(); f.rect(2, 2, N - 4, N - 4); f.clip(); fn(); f.restore(); };
  const filo = (x, h, piega, col, w) => { f.fillStyle = col; f.beginPath(); f.moveTo(x - w, N); f.quadraticCurveTo(x - w * .6 + piega * .3, N - h * .6, x + piega, N - h); f.quadraticCurveTo(x + w * .8 + piega * .3, N - h * .5, x + w, N); f.fill(); };
  const fg = (x, y, r, a, col) => { f.save(); f.translate(x, y); f.rotate(a); f.fillStyle = col; f.beginPath(); f.moveTo(-r, 0); f.quadraticCurveTo(0, -r * .75, r, 0); f.quadraticCurveTo(0, r * .75, -r, 0); f.fill(); f.restore(); }, v = (h, l, sat = 34) => `hsl(${h + R() * 24},${sat + R() * 16}%,${l + R() * 18}%)`;
  cel(0, () => { for (let i = 0; i < 70; i++) filo(N * (.2 + R() * .6), 90 + R() * 150, (R() - .5) * 130, v(62, 24), 2.4 + R() * 3); });
  cel(1, () => { for (let i = 0; i < 60; i++) filo(N * (.25 + R() * .5), 110 + R() * 140, (R() - .5) * 110, v(36, 42), 1.6 + R() * 2.2); for (let i = 0; i < 16; i++) fg(N * (.2 + R() * .6), 20 + R() * 70, 8, R() * 3, v(34, 50)); });
  const massa = (n, rr, h, l) => { for (let i = 0; i < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * rr; fg(N / 2 + Math.cos(a) * r * 1.1, N * .56 + Math.sin(a) * r * .9, 9 + R() * 11, R() * 6.28, v(h, l + (1 - i / n) * -10 + 10 * i / n)); } };
  cel(2, () => { for (let i = 0; i < 14; i++) filo(N * .5 + (R() - .5) * 40, 140 + R() * 60, (R() - .5) * 190, '#3a2c1c', 2); massa(330, 108, 66, 17); for (let i = 0; i < 70; i++) fg(N * (.12 + R() * .76), N * (.75 + R() * .22), 9 + R() * 8, R() * 6, v(66, 18)); });
  cel(3, () => { for (let k = 0; k < 9; k++) { const x0 = N * (.1 + k * .1), L = 90 + R() * 160; f.strokeStyle = '#4a3a22'; f.lineWidth = 2; f.beginPath(); f.moveTo(x0, 0); for (let y = 0; y < L; y += 8) f.lineTo(x0 + Math.sin(y * .05 + k) * 7, y); f.stroke(); for (let y = 0; y < L; y += 6) fg(x0 + Math.sin(y * .05 + k) * 7 + (R() - .5) * 20, y, 8 + R() * 8, R() * 6, v(70, 20)); } });
  cel(4, () => massa(360, 112, 40, 26));
  cel(5, () => { f.translate(N / 2, N / 2); f.rotate(.2); f.fillStyle = '#c9bda0'; f.fillRect(-86, -110, 172, 220); f.fillStyle = '#3b352c'; f.fillRect(-72, -96, 144, 22); for (let i = 0; i < 13; i++) { f.fillRect(-72, -62 + i * 12, 62 - R() * 14, 4); f.fillRect(8, -62 + i * 12, 62 - R() * 14, 4); } });
  cel(6, () => { for (let i = 0; i < 50; i++) filo(N * (.15 + R() * .7), 60 + R() * 100, (R() - .5) * 70, v(66, 24), 2.4); for (let i = 0; i < 10; i++) { const x = N * (.15 + R() * .7), y = N * (.3 + R() * .4); f.strokeStyle = '#4c5a24'; f.lineWidth = 2.5; f.beginPath(); f.moveTo(x, y); f.lineTo(x + (R() - .5) * 20, N); f.stroke(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28; fg(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8, a, '#efe8d8'); } f.fillStyle = '#e0a020'; f.beginPath(); f.arc(x, y, 5, 0, 7); f.fill(); } });
  cel(7, () => { const ramo = (x, y, a, l, w) => { if (l < 9) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; f.strokeStyle = '#5a4633'; f.lineWidth = w; f.beginPath(); f.moveTo(x, y); f.lineTo(X, Y); f.stroke(); ramo(X, Y, a - .3 - R() * .4, l * .74, w * .7); ramo(X, Y, a + .3 + R() * .4, l * .72, w * .7); }; ramo(N / 2, N, -1.57, 62, 7); ramo(N / 2 - 10, N, -1.9, 46, 5); ramo(N / 2 + 12, N, -1.2, 46, 5); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}
