/* =========================================================
   IL CIELO DELLA PIAZZA — il disegno del vortice (opere/14):
   pennellate rosse, nere e d'osso che girano attorno a un buco, le due
   mani che tengono il filo, l'omino con la valigia che ci cammina sopra.
   Sotto, contro la foschia, i grattacieli rimasti in piedi: solo solai
   e pilastri. Il vortice non e' dipinto sul fondo: sta sempre dietro
   all'omino, da qualunque punto della piazza si guardi.
   ========================================================= */
import * as T from 'three';

const PIZZICO = new T.Vector3(.352, -.222, .060);   // dove le dita tengono il filo (scolpisci.mjs)
const FILO = { y: 47.2, z: -75 };

export function creaCielo({ g, L, hi, K, area }) {
  const U = L.U; U.uCentro = { value: new T.Vector3(0, .52, -.85) }; U.uA = { value: new T.Vector3() }; U.uB = { value: new T.Vector3() }; U.uOmino = { value: new T.Vector4(.5, 0, 0, 0) };
  const metti = (G, m, ord = 0, rif = true) => { const q = new T.Mesh(G, m); q.frustumCulled = false; q.matrixAutoUpdate = false; q.raycast = () => { }; q.renderOrder = ord; if (rif) q.layers.enable(1); g.add(q); return q; };

  /* ---------------- il vortice ---------------- */
  { const m = new T.ShaderMaterial({ uniforms: U, vertexShader: L.volta.vertexShader, side: T.BackSide, depthWrite: false, fragmentShader: L.COMUNE + /* glsl */`
    varying vec3 vD; uniform vec3 uCentro;
    void main(){
      vec3 d=normalize(vD),C=normalize(uCentro),X=normalize(cross(vec3(0.,1.,0.),-C)),Y=cross(-C,X);X=-X;Y*=sign(Y.y);
      vec3 c=coloreAria(d);float buco=0.,z=dot(d,C),basso=1.-smoothstep(.02,.42,d.y);
      // le nuvole di fuliggine, dappertutto
      vec2 q=d.xz/(max(d.y,.02)+.22);float n0=texture2D(uGrana,q*.05+uT*vec2(.0009,.0005)).r,nb=texture2D(uGrana,q*.13-uT*.0012).g;c=mix(c,vec3(.018,.007,.007)*(.4+1.6*n0*nb),smoothstep(.02,.30,d.y)*.9);
      if(z>.05){
        vec2 e=vec2(dot(d,X),dot(d,Y))/z;float r=length(e),sp=atan(e.y,e.x)/6.283185,lr=log(r+.012);
        // le pennellate seguono la spirale: lunghe nel verso del giro, strette di traverso
        float tw=sp+lr*.34-uT*.0042,n1=texture2D(uGrana,vec2(tw,lr*.42+uT*.004)).r,n2=texture2D(uGrana,vec2(tw*2.,lr*1.35-uT*.006)).g,n3=texture2D(uGrana,vec2(tw*3.,lr*4.6)).b;
        float s1=sin(lr*7.5-sp*12.5664+n1*6.-uT*.045),s2=sin(lr*12.-sp*18.8496+n2*5.+n1*4.-uT*.06),setole=.45+.75*n3;
        float ro=smoothstep(-.25,.55,s1+(n2-.5)*1.8)*setole,os=smoothstep(.35,.85,s2+(n2-.5)*1.4+(n1-.5)*.8)*smoothstep(.25,.6,n3);
        float forza=exp(-r*1.55)*smoothstep(.0,.10,d.y+.02),vicino=exp(-max(0.,r-.07)*5.);
        vec3 v=mix(vec3(.010,.004,.004),mix(vec3(.30,.016,.010),vec3(.60,.050,.022),vicino),ro);
        v=mix(v,mix(vec3(.30,.255,.21),vec3(.78,.70,.60),vicino),os*(.30+.70*exp(-r*2.)));
        v*=mix(1.,.30+1.0*n1,.55);
        c=mix(c,v,clamp(forza*1.55,0.,1.));
        // il buco
        float bo=.060+.006*sin(sp*37.7+n1*9.)+.004*sin(uT*.7),k=smoothstep(bo+.010,bo-.004,r);buco=k;c=mix(c,vec3(.0012,.0008,.0010),k);c+=vec3(1.1,.80,.62)*exp(-abs(r-bo-.006)*150.)*(.25+.9*n2)*(1.-k)*.55;
      }
      // la foschia dietro ai palazzi: ci si stagliano contro
      float nord=max(0.,-d.z),al=smoothstep(-.10,.03,d.y);c+=(vec3(.27,.085,.058)*nord*nord*exp(-max(0.,d.y-.16)*4.2)+vec3(.050,.016,.012)*basso)*(.45+.9*n0)*al*(1.-buco);
      c+=vec3(.55,.60,.75)*uLampo*smoothstep(.35,.7,nb+n0*.4)*.5;
      gl_FragColor=vec4(pellicola(c),1.);
    }` }); m.toneMapped = false; metti(new T.SphereGeometry(500, 24, 16), m, 2); }

  /* ---------------- i grattacieli rimasti: griglie nere, buchi, cime spezzate ---------------- */
  { let s = 4711; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), Rr = (a, b) => a + R() * (b - a), p = [], n = [], u = [], q = [], ix = [];
    const torre = (x, z, w, d, h, vivo = 1) => { const se = R() * 50, a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; for (const [x0, z0, x1, z1, nx, nz, W] of [[a, e, b, e, 0, 1, w], [b, e, b, c, 1, 0, d], [b, c, a, c, 0, -1, w], [a, c, a, e, -1, 0, d]]) { const o = p.length / 3; for (const [X, Y, Z, t, v] of [[x0, -1, z0, 0, 0], [x1, -1, z1, W, 0], [x1, h, z1, W, h], [x0, h, z0, 0, h]]) { p.push(X, Y, Z); n.push(nx, 0, nz); u.push(t, v); q.push(se, W, h, vivo); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
    // a nord: due quinte che lasciano aperto il centro, piu' alte verso fuori
    for (const k of [-1, 1]) { torre(k * 27, -54, 9, 8, 33); torre(k * 38, -50, 11, 9, 45); torre(k * 21, -92, 10, 9, 30); torre(k * 33, -86, 9, 9, 50); torre(k * 48, -72, 14, 11, 62); torre(k * 13, -116, 9, 8, 25); torre(k * 58, -104, 16, 12, 80); torre(k * 74, -60, 14, 14, 58); torre(k * 30, -130, 12, 10, 44); torre(k * 86, -120, 18, 14, 92); }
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
        // le finestre bucate: ci si vede il cielo attraverso (la faccia di dietro fa lo stesso)
        if(str<.5&&muro<.5&&max(w.x,w.y)<.42)discard;
        float g1=texture2D(uGrana,vU*.045+se).r;vec3 c=vec3(.0055,.0045,.005)*(.5+g1);
        float ac=step(.9915,h2(id+se*3.))*(1.-str)*vS.w*step(.25,h1(floor(uT*(2.+6.*h))+h*91.));c+=vec3(.95,.30,.10)*ac*.8;
        gl_FragColor=vec4(aria(c,vP),1.);
      }`, { side: T.DoubleSide })); }

  /* ---------------- le mani: osso e inchiostro ---------------- */
  const mM = L.mat('mani', /* glsl */`
    attribute vec4 aM; uniform float uT; varying vec3 vP,vN,vL; varying vec2 vM;
    void main(){vec3 p=position;vL=p;vM=aM.xy;float d=smoothstep(-.35,.35,p.x+p.y*.5+.2),pz=smoothstep(.05,.40,distance(p,vec3(.352,-.222,.06)));
      // le dita aperte tremano, quelle che pizzicano no
      p+=vec3(.012*sin(uT*1.1+p.y*5.),.010*sin(uT*.9+p.x*6.),.03*sin(uT*.8+p.x*4.+p.y*3.))*d*pz*pz;p.xy+=vec2(.0035*sin(uT*9.+p.y*14.),.003*cos(uT*8.+p.x*11.))*d*pz;
      vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz-vec3(0.,${(area || 0).toFixed(1)},0.);vN=mat3(modelMatrix)*normal.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, /* glsl */`
    varying vec3 vP,vN,vL; varying vec2 vM;
    void main(){
      vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;float ao=vM.x/255.,k=vP.x>0.?-1.:1.;
      // la luce viene dal vortice, fra le due mani; il resto e' tratteggio
      float l=dot(n,normalize(vec3(k*.62,.50,.60)))*.62+.42;l*=.30+.85*ao;float g=texture2D(uGrana,vL.xy*1.7).r,g2=texture2D(uGrana,vL.xy*vec2(5.,5.)+vL.z*3.).b;
      float a=(vL.x-vL.y)*.7071,b=(vL.x+vL.y)*.7071;                                       // di traverso all'avambraccio, e lungo
      float t1=abs(fract(b*17.+a*3.+g*.9+n.z*.8)-.5)*2.,t2=abs(fract(b*13.-a*11.+g*.7)-.5)*2.,t3=abs(fract(a*21.+g*1.2)-.5)*2.;
      float in1=smoothstep(.10,.55,(.70-l)*1.7+.10-t1*.62),in2=smoothstep(.10,.50,(.46-l)*2.1-t2*.6),in3=smoothstep(.0,.35,(.26-l)*2.6-t3*.5);
      float fr=1.-abs(dot(V,n)),orlo=smoothstep(.66,.86,fr);
      float ink=clamp(max(max(in1*.80,in2),in3)+orlo,0.,1.)*(.86+.14*g2);if(vM.y>1.5)ink=max(ink,.35+.5*smoothstep(.4,.7,g));
      vec3 c=mix(vec3(.80,.73,.63)*(.42+.62*l)*(.80+.35*g),vec3(.012,.007,.007),ink);
      c=mix(c,vec3(.36,.022,.014)*(.5+g),smoothstep(.55,.72,g*.6+g2*.4)*.35*(1.-ink));                   // il rosso che cola, come nel disegno
      c*=.70;c+=uLampo*vec3(.20,.22,.26)*(1.-ink);
      c=mix(coloreAria(V)*1.6,c,smoothstep(4.,26.,vP.y));gl_FragColor=vec4(pellicola(c),1.);
    }`, { side: T.DoubleSide });
  const mani = [-1, 1].map(k => { const m = new T.Mesh(K.mano, mM); m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); m.userData.k = k; g.add(m); return m; });

  /* ---------------- il filo: teso fra le dita, si piega dove sta l'omino, e pende dalle due parti ---------------- */
  const NF = 96, fG = new T.BufferGeometry(); { const a = [], ix = []; for (const quale of [0, 1, 2]) { const o = a.length / 3; for (let i = 0; i <= NF; i++) { a.push(i / NF, -1, quale, i / NF, 1, quale); if (i < NF) { const b = o + i * 2; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } } } fG.setAttribute('position', new T.Float32BufferAttribute(a, 3)); fG.setIndex(ix); }
  metti(fG, L.mat('filo', /* glsl */`
    uniform float uT; uniform vec3 uA,uB; uniform vec4 uOmino; uniform vec3 uCam; varying float vE;
    vec3 curva(float t,float q){
      if(q<.5){float m=uOmino.x,s=uOmino.y;vec3 p=mix(uA,uB,t);float a=t<m?t/m:(1.-t)/(1.-m);p.y-=s*(a*.86+.14*sin(a*1.5708));p.y+=.10*sin(uT*11.)*sin(t*25.13)*(1.-a)*uOmino.z;p.z+=.12*sin(uT*2.1+t*9.)*sin(t*3.1416);return p;}
      vec3 o=q<1.5?uA:uB;float k=q<1.5?-1.:1.,l=15.;vec3 p=o+vec3(k*(.9*sin(t*2.4)+t*t*(1.6+.9*sin(uT*.55+q*2.))+.35*sin(t*9.+uT*.9)*t),-l*t+1.2*sin(t*3.1416),.5*sin(uT*.6+t*3.)*t);return p;}
    void main(){float t=position.x;vec3 p=curva(t,position.z),d=normalize(curva(min(1.,t+.01),position.z)-curva(max(0.,t-.01),position.z)),v=normalize(p-uCam),l=normalize(cross(d,v));vE=position.y;
      float r=max(.085,distance(p,uCam)*${hi ? '.0011' : '.0020'})*(position.z<.5?1.:mix(1.,.45,t));p+=l*position.y*r;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, 'varying float vE; void main(){gl_FragColor=vec4(mix(vec3(.78,.71,.62),vec3(.20,.15,.13),smoothstep(.2,1.,abs(vE)))*.85,1.);}', { side: T.DoubleSide }), 1);

  /* ---------------- quello che si muove ---------------- */
  const O = { t: .5, verso: 1, v: 0, f: 0, sosta: 0, a: 1.5708 }, pA = new T.Vector3(), tmp = new T.Vector3();
  return {
    /* passo: la funzione del cammino di creature.js. Restituisce i numeri dell'omino, che si disegna con le altre sagome */
    update(t, dt, cam, passo, ritmo) {
      const as = cam ? cam.aspect : 1.7, q = Math.max(0, Math.min(1, (as - .5) / .85)), px = 11 + 9.5 * q, S = 14.5 + 8.5 * q;
      mani.forEach(m => { const k = m.userData.k, r = .016 * Math.sin(t * .37 + k) + .010 * Math.sin(t * .83 + k * 2); m.scale.set(k < 0 ? S : -S, S, S); m.rotation.set(0, 0, r); tmp.copy(PIZZICO); tmp.x *= k < 0 ? S : -S; tmp.y *= S; tmp.z *= S; const c = Math.cos(r), s = Math.sin(r); const X = k * px + .5 * Math.sin(t * .29 + k * 1.3), Y = FILO.y + .55 * Math.sin(t * .41 + k * 2.1); m.position.set(X - (tmp.x * c - tmp.y * s), Y - (tmp.x * s + tmp.y * c), FILO.z - tmp.z); (k < 0 ? U.uA : U.uB).value.set(X, Y, FILO.z); });
      // l'omino: va avanti e indietro, si ferma, ritrova l'equilibrio
      const A = U.uA.value, B = U.uB.value, l = B.x - A.x, s = 1.55 + 1.35 * q; if ((O.sosta -= dt) < 0 && O.sosta > -9) { if (O.fermo) { O.fermo = 0; O.sosta = 7 + Math.random() * 10; } else { O.fermo = 1; O.sosta = 1.6 + Math.random() * 2.6; } }
      const meta = O.verso > 0 ? 1.5708 : -1.5708; O.a += Math.max(-dt * 1.7, Math.min(dt * 1.7, meta - O.a)); const gira = Math.abs(meta - O.a) > .3; O.v += ((O.fermo || gira ? 0 : .34) - O.v) * Math.min(1, dt * 2.5); O.t += O.verso * O.v * s * dt / l; if (O.t > .80) O.verso = -1; if (O.t < .20) O.verso = 1; O.f += ritmo(O.v || 1e-6, .17) * dt;
      const m = O.t, giu = s * .42 * 4 * m * (1 - m) + .02; U.uOmino.value.set(m, giu, .5 + .5 * Math.sin(t * .7), 0); pA.lerpVectors(A, B, m); pA.y -= giu; if (cam) U.uCentro.value.set(pA.x * .6, pA.y + s * 1.05, pA.z).sub(U.uCam.value).normalize();
      const G = O.G ||= [0, 0, 0, 0], H = O.H ||= [0, 0, 0, 0], w = Math.min(1, O.v / .2), eq = Math.sin(t * 1.7) * .5 + Math.sin(t * 2.9 + 1) * .3; passo(O.f, .17, w, G, H); H[3] = -.1 * eq;
      return { P: [pA.x, pA.y + .04, pA.z, s], R: [O.a, .25 * Math.sin(t * .5), .10, .05 + .05 * eq], G, H, B: [.10 * eq, -.25, -.10 * eq, -.12], K: [0, .37, 1, .85 + .25 * eq] };
    }
  };
}
