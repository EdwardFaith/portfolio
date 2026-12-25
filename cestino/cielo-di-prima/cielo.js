/* =========================================================
   IL CIELO DELLA PIAZZA — uno schermo grande come la citta'.
   Dietro alle nuvole c'e' Charles, scritto in codice: segue chi
   cammina, sbatte le palpebre. Ogni tanto si corrompe: la faccia si
   rompe a blocchi e diventa una bocca che si apre, o un occhio solo;
   il cielo si strappa a strisce, salta la corrente, e lui ritorna.

   Tutto il cielo sta su una griglia di caselle: ogni casella e' una
   lettera, col colore di quello che c'e' dietro. Le figure (cinque
   sguardi per tre palpebre, otto aperture della bocca, l'occhio) sono
   in volti.webp, otto per riga: la bocca e l'occhio sono quelli di
   liminal/bocca.js, la testa e' la stessa dei monitor del museo.
   Sotto, contro la foschia, i grattacieli rimasti: solo solai e pilastri.
   ========================================================= */
import * as T from 'three';

const VOLTI = new URL('./volti.webp?v=1', import.meta.url).href;
const BOCCA = 16, OCCHIO = 24;   // dove cominciano le figure

/* le lettere: 16 per riga, 4 righe, dalla piu' leggera alla piu' piena */
function lettere() {
  const S = '.:-\'"^,;~+=<>/\\|?i!lrcvxzsJYLTFCZUX0123456789KDHNPQRSBGMW&%$#@8§', Q = 32, H = 48, c = document.createElement('canvas'); c.width = Q * 16; c.height = H * 4;
  const f = c.getContext('2d'); f.fillStyle = '#000'; f.fillRect(0, 0, c.width, c.height); f.fillStyle = '#fff'; f.font = `bold ${H * .80}px "DejaVu Sans Mono", Consolas, Menlo, monospace`; f.textAlign = 'center'; f.textBaseline = 'middle';
  for (let i = 0; i < 64; i++) { f.save(); f.beginPath(); f.rect((i % 16) * Q, (i >> 4) * H, Q, H); f.clip(); f.fillText(S[i % S.length], (i % 16 + .5) * Q, ((i >> 4) + .54) * H); f.restore(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

export function creaCielo({ g, L, hi }) {
  const U = L.U; U.uLettere = { value: lettere() }; U.uVolti = { value: null }; U.uFig = { value: new T.Vector4(2, 2, 0, 0) }; U.uGli = { value: new T.Vector4(0, 0, 0, 0) }; U.uAlto = { value: .60 };
  new T.TextureLoader().load(VOLTI, t => { t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; U.uVolti.value = t; U.uGli.value.w = 1; });
  const metti = (G, m, ord = 0) => { const q = new T.Mesh(G, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.raycast = () => { }; q.renderOrder = ord; q.layers.enable(1); g.add(q); return q; };

  /* uFig: figura A, figura B, quanto B ha gia' mangiato A, se si rompe solo la meta' di sotto
     uGli: quanto e' rotto il cielo, il seme dello strappo, quanto c'e' Charles, se la figura e' arrivata */
  { const m = new T.ShaderMaterial({ uniforms: U, vertexShader: L.volta.vertexShader, side: T.BackSide, depthWrite: false, fragmentShader: L.COMUNE + /* glsl */`
    varying vec3 vD; uniform sampler2D uLettere,uVolti; uniform vec4 uFig,uGli; uniform float uAlto;
    const vec2 CE=vec2(${hi ? '.0128,.0196' : '.0185,.0280'});const float FA=.345;                    // la casella e mezza faccia, in radianti
    vec3 figura(float n,vec2 q,float l){vec2 u=clamp(q,vec2(.012),vec2(.988));vec3 t=textureLod(uVolti,(vec2(mod(n,8.),3.-floor(n/8.))+u)/vec2(8.,4.),l).rgb;return t*t;}
    // Charles perde il rosa: resta osso, col rosso della bocca e il giallo degli occhi
    vec3 tinge(vec3 c,float n){if(n>15.5)return c*vec3(1.05,.92,.90);float y=dot(c,vec3(.34,.5,.16)),ro=max(0.,c.r-c.g*1.75),gi=max(0.,min(c.r,c.g)-c.b*2.2);return vec3(.70,.84,.80)*pow(y,1.5)*.92+vec3(1.15,.06,.03)*ro*1.25+vec3(1.,.72,.05)*gi*.9+vec3(.0,.12,.12)*max(0.,c.g-c.r)*2.;}
    vec3 guarda(vec2 q,vec2 bl,float gl,float l){float s=h2(bl+floor(uGli.y*7.))*.8+.2*h2(bl.yy+uGli.y)+uFig.w*(q.y-.42)*3.,k=step(s,uFig.z*(1.25+uFig.w*1.2)-.12);float n=mix(uFig.x,uFig.y,k);return tinge(figura(n,q,l),n);}
    void main(){
      vec3 d=normalize(vD);float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.)),G=uGli.x,te=floor(uT*13.);
      // gli strappi: fasce orizzontali che scivolano di lato. Una, piccola, c'e' quasi sempre
      float fa=floor(el/.0405),h0=h1(fa*1.7+te*.31+uGli.y),st=step(1.-G*.55,h0)+step(.992,h1(fa*3.1+floor(uT*5.)*.77))*.35;float az0=az;az+=st*(h1(fa*9.1+te)-.5)*(.10+.42*G);
      vec2 c0=vec2(az,el)/CE,id=floor(c0),f=fract(c0),w=vec2(fwidth(az0),fwidth(el))/CE;float hh=h2(id+3.),lod=max(0.,log2(max(w.x*32.,w.y*48.)));
      // le nuvole: due strati lenti, piu' chiare dove dietro c'e' lui
      vec2 q0=d.xz/(max(d.y,0.)+.26);float n1=texture2D(uGrana,q0*.052+uT*vec2(.0011,.0006)).r,n2=texture2D(uGrana,q0*.17-uT*vec2(.0009,.0016)).g,n3=texture2D(uGrana,q0*.43+uT*.0018).b,nu=n1*.60+n2*.30+n3*.10;
      vec2 cen=vec2(az0,el-uAlto);float R=length(cen*vec2(1.,.94)),vic=exp(-R*R*5.5),alz=smoothstep(-.02,.16,el);
      vec3 c=mix(vec3(.0035,.0080,.0098),vec3(.0012,.0022,.0032),smoothstep(.1,1.1,el));
      c+=vec3(.012,.034,.038)*pw(nu,2.6)*3.2*(1.-.6*smoothstep(.5,1.3,el));
      c+=vec3(.120,.062,.046)*vic*pw(nu,1.8)*1.6*uGli.z;                                                  // la luce di lui dentro alle nuvole
      c+=(vec3(.018,.050,.052)+vec3(.120,.018,.010)*pw(max(0.,cos(az0)),3.))*exp(-max(0.,el)*6.5)*(.55+.9*n1)*smoothstep(-.12,.02,el);       // l'orizzonte: petrolio, e sangue a nord

      // la figura, letta casella per casella
      vec2 pc=((id+.5)*CE-vec2(0.,uAlto))/(2.*FA);pc.x*=mix(1.,cos(el)*1.12,.75);vec2 q=pc+.5,bl=floor(vec2(id.x/6.,id.y/3.));
      float dentro=step(abs(pc.x),.5)*step(abs(pc.y),.5)*uGli.w,ca=0.,forza=0.;vec3 co=vec3(0.),fondo=vec3(0.);
      if(dentro>.5){
        float r2=length(pc*vec2(1.12,.98)),bo=smoothstep(.53,.34,r2+(n2-.5)*.22+(hh-.5)*.10);
        vec2 e=vec2(.010+.03*G,0.);co=guarda(q,bl,G,0.);if(G>.05||st>0.)co=vec3(guarda(q+e,bl,G,0.).r,co.g,guarda(q-e,bl,G,0.).b);
        fondo=guarda(clamp(q+(f-.5)*CE/(2.*FA),0.,1.),bl,G,2.2);float ve=smoothstep(.30,.74,nu)*.72;
        co*=bo*(1.-ve);fondo*=bo*(1.-ve*.7);ca=bo;forza=max(co.r,max(co.g,co.b));
        // ogni tanto qualche riga si sporca di bianco
        co=mix(co,vec3(forza)*vec3(.9,.95,.9),step(.985,h1(id.y+te*.7))*.6);
      }
      // il codice che cola: colonne sparse in tutto il cielo, fitte attorno a lui
      float cx=id.x,hc=h1(cx*.731+4.),ve=.6+2.2*h1(cx*1.93),lu=26.+50.*h1(cx*.37),fas=fract((-id.y*.5-0.)/lu*2.+0.+hc*9.+uT*ve/lu*5.),fitta=mix(.085,.62,exp(-R*R*3.2));
      float pio=step(hc,fitta)*pw(1.-fas,5.)*alz*(1.-smoothstep(.95,1.35,el));vec3 cp=mix(vec3(.10,.42,.40),vec3(.85,.07,.04),step(.80,h1(cx*2.7)))*(.35+.65*uGli.z);cp=mix(cp,vec3(.85,.95,.88),smoothstep(.05,.0,fas));
      float ap=pio*(1.-ca*.94)*(.30+.7*exp(-R*1.8))*(1.-.5*smoothstep(.35,.7,nu));
      // quale lettera: piu' c'e' luce, piu' e' piena; e cambia
      float li=clamp(pw(forza,.55)*1.05,0.,1.),gl=floor(clamp(li*46.+hh*17.,0.,63.));if(ap>forza)gl=floor(12.+h2(id+floor(uT*(1.+3.*hh))*.37)*50.);if(h2(id*1.3+floor(uT*2.3))>.965)gl=floor(hh*63.);
      float in_=textureLod(uLettere,vec2((mod(gl,16.)+f.x)/16.,1.-(floor(gl/16.)+1.-f.y)/4.),lod).r;in_=mix(in_,.34,smoothstep(1.2,3.6,lod));
      c=mix(c,c*.35,ca*.75*uGli.w);c+=fondo*.070+co*in_*1.55+cp*ap*in_*1.1+cp*ap*.05;

      // rotto: blocchi morti, barre di colore, la riga bianca dello strappo
      float b2=h2(floor(vec2(az0/.155,el/.054))+te*.13+uGli.y);if(b2>1.-G*.16){float k=h1(b2*91.);vec3 m=k<.34?vec3(.0):k<.55?vec3(.32,.014,.008):k<.70?vec3(.02,.17,.17):vec3(.42,.40,.34)*in_;c=mix(c,m,.88);}
      c+=vec3(.55,.62,.58)*step(.5,st)*smoothstep(.12,.0,fract(el/.0405))*G*.45;c*=1.-.10*G*step(.5,fract(el*160.));
      c*=1.+.35*G*sin(uT*61.);c+=vec3(.50,.62,.66)*uLampo*smoothstep(.40,.72,nu)*.55;
      gl_FragColor=vec4(max(c,0.),1.);
    }` }); m.toneMapped = false; metti(new T.SphereGeometry(500, 32, 20), m, 2); }

  /* ---------------- i grattacieli rimasti: griglie nere, buchi, cime spezzate ---------------- */
  { let s = 4711; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a), p = [], n = [], u = [], q = [], ix = [];
    const torre = (x, z, w, d, h, vivo = 1) => { const se = R() * 50, a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; for (const [x0, z0, x1, z1, nx, nz, W] of [[a, e, b, e, 0, 1, w], [b, e, b, c, 1, 0, d], [b, c, a, c, 0, -1, w], [a, c, a, e, -1, 0, d]]) { const o = p.length / 3; for (const [X, Y, Z, t, v] of [[x0, -1, z0, 0, 0], [x1, -1, z1, W, 0], [x1, h, z1, W, h], [x0, h, z0, 0, h]]) { p.push(X, Y, Z); n.push(nx, 0, nz); u.push(t, v); q.push(se, W, h, vivo); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
    // a nord: due quinte che lasciano aperto il centro, piu' alte verso fuori
    for (const k of [-1, 1]) { torre(k * 34, -56, 9, 8, 30); torre(k * 44, -50, 11, 9, 44); torre(k * 40, -92, 10, 9, 42); torre(k * 52, -84, 10, 9, 60); torre(k * 60, -70, 14, 11, 66); torre(k * 70, -104, 16, 12, 88); torre(k * 82, -60, 14, 14, 62); torre(k * 98, -120, 18, 14, 96); }
    const N = hi ? 26 : 16; for (let i = 0; i < N; i++) { const a = i / N * 6.283, r = Rr(66, 130), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z < -44) continue; torre(x, z, Rr(9, 17), Rr(9, 15), Rr(26, 62)); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aU', new T.Float32BufferAttribute(u, 2)); G.setAttribute('aS', new T.Float32BufferAttribute(q, 4)); G.setIndex(ix);
    metti(G, L.mat('scheletri', 'attribute vec2 aU; attribute vec4 aS; varying vec3 vP,vN; varying vec2 vU; varying vec4 vS; void main(){vP=position;vN=normal;vU=aU;vS=aS;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      varying vec3 vP,vN; varying vec2 vU; varying vec4 vS;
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

  /* ---------------- quello che fa: guarda, sbatte gli occhi, si corrompe ---------------- */
  const S = { fase: 0, t: 7, sg: 2, sgT: 1, bat: 3, che: 0, gl: 0, v: 0 }; const lim = (v, a, b) => v < a ? a : v > b ? b : v, liscio = k => (k = lim(k, 0, 1), k * k * (3 - 2 * k));
  const occhiate = [];   // chi vuole sapere quando si rompe (le lampade della piazza)
  return {
    get rotto() { return U.uGli.value.x; }, get fase() { return S.fase; },
    corrompi(che = 0) { S.fase = 1; S.t = 0; S.che = che; S.scatto = Math.random() * 90; },
    update(t, dt, cam) {
      const F = U.uFig.value, G = U.uGli.value; S.t += S.fase ? dt : -dt;
      // sta sempre sopra ai tetti: piu' ti avvicini all'hotel, piu' si alza
      if (cam) { const d = Math.max(9, cam.position.z + 35.6), h = Math.atan2(15.2, d); const a = lim(h + .275, .56, 1.0); U.uAlto.value += (a - U.uAlto.value) * Math.min(1, dt * 2.5); }
      // lo sguardo: ti segue, ogni tanto si distrae. Le palpebre
      if ((S.sgT -= dt) < 0) { S.sgT = .5 + Math.random() * 1.6; const mio = cam ? 2 + cam.position.x / 7 : 2; S.sg = Math.round(lim(Math.random() < .28 ? Math.random() * 4 : mio, 0, 4)); }
      let pal = 0; if ((S.bat -= dt) < 0) { const k = -S.bat; pal = k < .06 ? 1 : k < .17 ? 2 : k < .25 ? 1 : 0; if (k > .25) S.bat = Math.random() < .2 ? .12 : 2.2 + Math.random() * 4.5; }
      const io = pal * 5 + S.sg; let gl = 0;
      if (!S.fase) { F.set(io, io, 0, 0); if (S.t < 0) this.corrompi(S.giro = ((S.giro ?? -1) + 1) % 3); }
      else {
        const k = S.t;   // 0: la meta' di sotto diventa bocca · 1: tutto diventa occhio · 2: tutta bocca
        const dura = [6.2, 6.6, 5.4][S.che], entra = liscio((k - .35) / .7), esce = liscio((k - dura) / .6); gl = Math.max(Math.exp(-Math.pow((k - .55) / .42, 2)), Math.exp(-Math.pow((k - dura - .2) / .40, 2))) + (k > 1.2 && k < dura - .6 ? .10 + .55 * Math.pow(Math.max(0, Math.sin(k * 5.1 + S.scatto)), 26) : 0);
        let B; const m = k - 1.0;
        if (S.che === 1) { const ap = m < .5 ? 0 : m < 1.5 ? (m - .5) * 3 : (m > 3.1 && m < 3.35) || (m > 3.5 && m < 3.7) ? 0 : 3; B = ap >= 3 ? OCCHIO + Math.round(lim(2 + 2.2 * Math.sin(m * 1.7), 0, 4)) : OCCHIO + 7 - Math.floor(ap); }
        else { const ap = liscio(m / 1.6) * (.72 + .28 * Math.sin(m * 2.1)) * (1 - liscio((k - dura + 1.1) / .8)) - (m > 2.4 && m < 2.6 ? .8 : 0); B = BOCCA + Math.round(lim(ap, 0, 1) * 7); }
        F.set(io, B, entra * (1 - esce), S.che === 0 ? 1 : 0);
        if (k > dura + .9) { S.fase = 0; S.t = 8 + Math.random() * 9; F.z = 0; }
      }
      S.v += (gl - S.v) * Math.min(1, dt * 22); G.x = lim(S.v, 0, 1); G.y = Math.floor(t * 9) * .37 % 50; G.z = .86 + .14 * Math.sin(t * .7) - .5 * G.x * Math.random(); for (const f of occhiate) f(G.x);
    }
  };
}
