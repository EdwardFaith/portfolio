/* =========================================================
   LA BUCA — il centro della piazza. Un pozzo tondo di pietra tagliata,
   con la ringhiera, che piu' giu' diventa carne; e dentro l'occhio.
   L'occhio e' grande come una casa: da lontano si solleva dall'orlo per
   vedere chi arriva, quando ti avvicini torna giu' e ti guarda dal fondo.
   Ha palpebre vere e ciglia. Se gli spari le chiude, sprofonda, e piu'
   tardi risale. Attorno gira una scala di pietra che non tocca niente e
   sale verso la faccia nel cielo.
   ========================================================= */
import * as T from 'three';

export const BUCA = { x: 0, z: -7, r: 6.3 };
const RO = 5.75;   // il raggio dell'occhio
const TAU = Math.PI * 2;

/* le cose ferme: le lastre dell'orlo, la ringhiera, i gradini attorno. Si fanno con gli attrezzi della citta' */
export function orloBuca(A, hi) {
  const { box, asta, cil, luce, alone, vapore, muro, R, Rr } = A, { x: X, z: Z, r } = BUCA, P = (a, q, y) => [X + Math.cos(a) * q, y, Z + Math.sin(a) * q], FERRO = [30, 27, 29], M0 = { muro: false };
  // la corona: conci tagliati a spicchio, uno per uno. Tre si sono mossi
  const N = 44, S = A.sacco('pezzi'), concio = (a, b, r0, r1, y0, y1, col, sm = .03) => { const q = [[a, r0], [b, r0], [b, r1], [a, r1]], giu = q.map(([w, d]) => P(w, d, y0)), k = (b - a) * .035, su = [[a + k, r0 + sm], [b - k, r0 + sm], [b - k, r1 - sm], [a + k, r1 - sm]].map(([w, d]) => P(w, d, y1)), me = q.map(([w, d]) => P(w, d, y1 - sm)); A.quad(S, su[0], su[1], su[2], su[3], col); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; A.quad(S, giu[i], giu[j], me[j], me[i], col); A.quad(S, me[i], me[j], su[j], su[i], [col[0] + 16, col[1] + 16, col[2] + 16]); } };
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + .982) / N * TAU, mossa = i % 15 === 4, c = 82 + ((i * 37) % 19), col = [c - 8, c - 2, c + 4]; if (mossa) { const p = P((a + b) / 2, r + .75, 0); box(p[0], .10, p[2], .82, .30, 1.05, col, { ...M0, ry: -(a + b) / 2 + 1.35, rx: .12, rz: -.10 }); continue; } concio(a, b, r + .02, r + 1.08, -.4, .30, col); }
  for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, b = (i + .985) / 56 * TAU, c = 58 + ((i * 23) % 13); concio(a, b, r + 1.08, r + 1.72, -.2, .13, [c - 6, c - 1, c + 3], .02); }
  // la ringhiera: colonnine, due correnti, le punte. A sud manca un pezzo, piegato in dentro
  const NR = 40, R1 = r + .62; for (let i = 0; i < NR; i++) { const a = i / NR * TAU, b = (i + 1) / NR * TAU, sud = Math.abs(((a - Math.PI / 2 + Math.PI) % TAU) - Math.PI) < .20, st = sud ? -.65 : 0, al = sud ? .85 : 1.28; asta(P(a, R1, .28), P(a, R1 + st, al), .032, FERRO, 0, .026, false); if (i % 4 === 0 && !sud) { asta(P(a, R1, .28), P(a, R1, 1.40), .055, FERRO, 0, .055, false); const p = P(a, R1, 1.40); box(p[0], p[1], p[2], .13, .13, .13, [120, 92, 58], { ...M0, ry: a, t: .5 }); } if (!sud && Math.abs(((b - Math.PI / 2 + Math.PI) % TAU) - Math.PI) >= .20) { asta(P(a, R1, 1.22), P(b, R1, 1.22), .034, FERRO, 0, .034, false); asta(P(a, R1, .46), P(b, R1, .46), .020, FERRO); if (hi) { const m = (a + b) / 2; asta(P(a, R1, .52), P(m, R1, 1.16), .012, FERRO); asta(P(m, R1, 1.16), P(b, R1, .52), .012, FERRO); } } }
  luce(X, Z, 12, [255, 58, 24], .50); luce(X, Z, 8, [255, 74, 30], .55); alone(X, 1.4, Z, 10, [255, 50, 22], .34); for (let i = 0; i < 5; i++) { const a = i * 1.257; vapore.push(P(a, 4.6, -3)); }
  void cil; void muro; void R; void Rr;
}

export function creaBuca({ g, L, hi }) {
  const U = L.U, { x: X, z: Z, r: RB } = BUCA, FONDO = -9.5;
  const O = { yc: -4.2, a: Math.PI / 2, el: 1.0, ap: .9, gx: 0, gy: 0, tx: 0, ty: 0, sg: 1, bat: 3, male: 0, giu: 0, colpi: 0 };
  Object.assign(U, { uOC: { value: new T.Vector3(X, O.yc, Z) }, uOR: { value: new T.Vector3(1, 0, 0) }, uOU: { value: new T.Vector3(0, 1, 0) }, uOF: { value: new T.Vector3(0, 0, 1) }, uOI: { value: new T.Vector4(0, 0, .9, 0) } });
  const PALPEBRE = /* glsl */`
    const float LW=1.06;
    float larg(float h){float q=1.-h*h/(LW*LW);return q>0.?q:0.;}
    float su(float h,float a){return .66*a*pow(larg(h)+1e-5,.72)+.03*h;}
    float giu(float h,float a){return .56*a*pow(larg(h)+1e-5,.86)-.03*h;}`;

  /* ---------------- le pareti ---------------- */
  {
    const N = hi ? 88 : 52, J = hi ? 16 : 10, p = [], ix = []; for (let j = 0; j <= J; j++) for (let i = 0; i <= N; i++) { const t = j / J, a = i / N * TAU, y = .1 + (FONDO - .1) * t, d = -y, ca = Math.max(0, Math.min(1, (d - 1.6) / 2.6)), r = RB + (ca * (.55 * Math.sin(a * 5 + d * .8) * Math.sin(d * 1.1 + a * 2) + .22 * Math.sin(a * 13 - d * 2) - .30)) + .8 * Math.max(0, t - .4); p.push(X + Math.cos(a) * r, y, Z + Math.sin(a) * r); if (j < J && i < N) { const o = j * (N + 1) + i; ix.push(o, o + 1, o + N + 2, o, o + N + 2, o + N + 1); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setIndex(ix); G.computeVertexNormals(); { const n = G.attributes.normal, Q = G.attributes.position; let q = 0; for (let i = 0; i < n.count; i += 37) q += n.getX(i) * (X - Q.getX(i)) + n.getZ(i) * (Z - Q.getZ(i)); if (q < 0) for (let i = 0; i < n.array.length; i++) n.array[i] *= -1; }
    const m = new T.Mesh(G, L.mat('buca', 'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', /* glsl */`
      varying vec3 vP,vN; void main(){
        vec3 n=normalize(vN),V=normalize(vP-uCam);float a=atan(vP.z-(${Z.toFixed(1)}),vP.x),y=-vP.y;vec2 u=vec2(a*1.9099,y*.21);float g=texture2D(uGrana,u).r,g2=texture2D(uGrana,u*vec2(3.,2.3)).g,ca=smoothstep(1.2,3.4,y+(g-.5)*3.0);
        // sopra, i conci in corsi sfalsati; sotto la pietra si gonfia e diventa carne
        float co=y/.62,fi=floor(co),cx=a*7.0028+.5*mod(fi,2.);vec2 f=vec2(fract(cx),fract(co)),b=min(f,1.-f)*vec2(.9,.62);float fu=1.-smoothstep(.012,.035,min(b.x,b.y)),h=h2(vec2(floor(cx),fi));
        vec3 al=vec3(.105,.098,.092)*(.55+.6*h)*(.5+.8*g2)*(1.-.75*fu);
        float ve=smoothstep(.040,.0,abs(texture2D(uGrana,u*1.7+.2).r-.5));vec3 car=mix(vec3(.20,.020,.016),vec3(.080,.010,.013),g2)+vec3(.22,.02,.02)*ve;al=mix(al,car,ca);
        vec3 lu=vec3(1.35,.20,.08)*(.12+1.35*smoothstep(0.,6.,y))*(.86+.14*sin(uT*1.4))+neon(vec3(vP.x,0.,vP.z),vec3(0.,1.,0.))*exp(-y*.8)*.35+cielo(vec3(0.,1.,0.))*exp(-y*.4)*1.4;
        vec3 c=al*lu*1.9;float fr=pw(1.-abs(dot(V,n)),3.);c+=vec3(1.,.16,.07)*ca*(pw(g2,5.)*2.2+fr*.30)*.45;gl_FragColor=vec4(aria(c,vP),1.);}`, { side: T.DoubleSide })); m.matrixAutoUpdate = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
  }

  /* ---------------- l'occhio: una sfera sola, le palpebre sono la stessa sfera che si gonfia ---------------- */
  {
    const E = new T.SphereGeometry(1, hi ? 96 : 56, hi ? 64 : 36); const m = new T.Mesh(E, L.mat('occhio', /* glsl */`
      uniform vec3 uOC,uOR,uOU,uOF; uniform vec4 uOI; uniform float uT; varying vec3 vP,vQ,vN;` + PALPEBRE + /* glsl */`
      float gonfio(vec3 p){float h=atan(p.x,p.z),v=asin(clamp(p.y,-1.,1.)),e=abs(h)<LW?max(v-su(h,uOI.z),-giu(h,uOI.z)-v):.25;vec2 i=vec2(h-uOI.x,v-uOI.y);
        return smoothstep(-.012,.055,e)*.060+.050*exp(-pow((e-.15)/.10,2.))+.022*sin(e*34.)*smoothstep(.05,.2,e)*exp(-e*1.6)+.035*smoothstep(.40,.16,length(i))*smoothstep(.02,-.05,e);}
      void main(){vec3 p=normalize(vec3(position.x,-position.z,position.y));vQ=p;float r=1.+gonfio(p);vec3 t=normalize(cross(abs(p.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),p)),b=cross(p,t);float k=.03;vec3 p1=normalize(p+t*k),p2=normalize(p+b*k);vec3 o=p*r,a1=p1*(1.+gonfio(p1))-o,a2=p2*(1.+gonfio(p2))-o,n=normalize(cross(a1,a2));
        vN=uOR*n.x+uOU*n.y+uOF*n.z;vP=uOC+(uOR*o.x+uOU*o.y+uOF*o.z)*${RO.toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
      uniform vec4 uOI; varying vec3 vP,vQ,vN;` + PALPEBRE + /* glsl */`
      void main(){
        vec3 V=normalize(vP-uCam),n=normalize(vN),p=normalize(vQ);float h=atan(p.x,p.z),v=asin(clamp(p.y,-1.,1.)),e=abs(h)<LW?max(v-su(h,uOI.z),-giu(h,uOI.z)-v):.3;
        vec2 i=vec2(h-uOI.x,(v-uOI.y));float r=length(i),a=atan(i.y,i.x),g=texture2D(uGrana,p.xy*.55+p.z*.2).r,g2=texture2D(uGrana,p.xy*2.1+p.z).g,RI=.445,R1=length(vec2(h,v*1.25));
        // il bianco: osso, e le vene che entrano dagli angoli
        float a0=atan(v,h),v1=abs(texture2D(uGrana,vec2(a0*.9549,R1*.34)).r-.5),v2=abs(texture2D(uGrana,vec2(a0*2.2282+.3,R1*.62)).g-.5);
        vec3 bi=mix(vec3(.62,.56,.47),vec3(.40,.13,.09),smoothstep(.45,1.05,R1))*(.70+.4*g);bi=mix(bi,vec3(.44,.016,.012),clamp(smoothstep(.030,.0,v1)*smoothstep(.42,.90,R1)+smoothstep(.016,.0,v2)*smoothstep(.55,1.,R1)*.8,0.,1.));
        // l'iride: fibre che si aprono dal centro, un anello scuro, ambra dentro e petrolio fuori come quello di liminal.exe
        float f1=texture2D(uGrana,vec2(a*1.5915,r*.62-uT*.0016)).r,f2=texture2D(uGrana,vec2(a*3.8197+.4,r*1.1)).g,f3=pw(.5+.5*sin(a*61.+f1*9.),2.),cor=.255+.05*(f1-.5)*2.+.02*sin(a*17.);
        vec3 ir=mix(vec3(1.35,.56,.09),vec3(.10,.36,.24),smoothstep(cor-.05,cor+.055,r));ir*=.22+1.15*f1*f1+.55*f2*f2+.30*f3;ir=mix(ir,vec3(.010,.020,.016),smoothstep(RI-.075,RI-.005,r)*.92);
        float iri=smoothstep(RI+.012,RI-.012,r),pu=.150+.016*sin(uT*.8)+.05*uOI.w+.010*(f1-.5)*4.;
        vec3 lz=vec3(.60,.34,.24)*.55+cielo(n)*7.+neon(vec3(vP.x,.2,vP.z),n)*.20;float om=smoothstep(-.002,-.26,e);
        vec3 c=mix(bi*lz,ir*.80,iri);c*=mix(.20,1.,om);c*=1.-smoothstep(pu+.012,pu-.012,r);
        // il lustro: il cielo dentro alla cornea, e la finestra bianca
        vec3 rf=reflect(V,n);c+=(pw(max(0.,dot(rf,normalize(vec3(-.30,.80,-.35)))),240.)*vec3(1.5,1.45,1.35)+coloreAria(rf)*(.6+3.*pw(1.-max(0.,-dot(V,n)),3.)))*step(e,0.);
        // la palpebra: pelle tirata, pieghe che seguono il taglio, il bordo umido
        float pi=.5+.5*sin(e*58.+g*3.),po=texture2D(uGrana,vec2(h*1.4,e*2.4)).b;vec3 ca=mix(vec3(.105,.026,.024),vec3(.30,.105,.080),pi*.45+po*.55)*(.55+.6*g2);
        vec3 lc=neon(vec3(vP.x,.2,vP.z),n)*.45+cielo(n)*4.+vec3(.45,.10,.05)*(.35+.65*max(0.,-n.y+.3));vec3 k=ca*lc*1.7;k+=vec3(.95,.20,.12)*exp(-max(0.,e)*34.)*.42;float fr=pw(1.-max(0.,-dot(V,n)),3.);k+=(coloreAria(rf)*2.+vec3(.05,.10,.10))*fr*.55+pw(max(0.,dot(rf,normalize(vec3(-.3,.8,-.35)))),18.)*vec3(.35,.30,.28)*(.4+po);
        c=mix(c,k,smoothstep(-.004,.006,e));c*=mix(.40,1.,smoothstep(-3.4,.4,vP.y));
        gl_FragColor=vec4(aria(c,vP),1.);}`)); m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
    // le ciglia: spine lunghe, piantate sul bordo delle palpebre
    const nS = hi ? 40 : 24, nG = hi ? 26 : 15, S = hi ? 6 : 4, p = [], ix = [], al = (sopra, i, n) => { const b = p.length / 4 / 1; for (let k = 0; k <= S; k++) for (let j = 0; j < 3; j++) p.push(((i + .5) / n * 2 - 1) * .97, k / S, j * 2.0944, sopra * (.75 + .5 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1))); for (let k = 0; k < S; k++) for (let j = 0; j < 3; j++) { const q = b + k * 3 + j, w = b + k * 3 + (j + 1) % 3; ix.push(q, w, w + 3, q, w + 3, q + 3); } };
    for (let i = 0; i < nS; i++) al(1, i, nS); for (let i = 0; i < nG; i++) al(-1, i, nG);
    const G = new T.BufferGeometry(), v = new Float32Array(p.length / 4 * 3); for (let i = 0; i < v.length / 3; i++) { v[i * 3] = p[i * 4]; v[i * 3 + 1] = p[i * 4 + 1]; v[i * 3 + 2] = p[i * 4 + 2]; } G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setAttribute('aQ', new T.Float32BufferAttribute(p.filter((_, i) => i % 4 === 3), 1)); G.setIndex(ix);
    const c = new T.Mesh(G, L.mat('ciglia', /* glsl */`
      attribute float aQ; uniform vec3 uOC,uOR,uOU,uOF; uniform vec4 uOI; uniform float uT; varying vec3 vP,vN; varying float vK;` + PALPEBRE + /* glsl */`
      vec3 dir(float h,float v){return vec3(sin(h)*cos(v),sin(v),cos(h)*cos(v));}
      void main(){float s=sign(aQ),h=position.x*LW,v=s>0.?su(h,uOI.z)+.035:-giu(h,uOI.z)-.035,k=position.y,l=abs(aQ)*(s>0.?.27:.15)*(1.-.45*position.x*position.x);
        vec3 d=dir(h,v),t=normalize(vec3(cos(h),0.,-sin(h))),u=normalize(cross(d,t)*-1.)*s*sign(dot(cross(d,t)*-1.,vec3(0.,1.,0.))+1e-4);
        vec3 q=d*(1.055+l*k*.62)+u*(l*(k*k*1.25-.10*k))+t*position.x*l*k*.75;q+=u*.006*sin(uT*1.2+h*4.)*k;float ra=.0135*(1.-k*.93);vec3 b=normalize(cross(t,d));vec3 o=t*cos(position.z)+b*sin(position.z);q+=o*ra;
        vN=uOR*o.x+uOU*o.y+uOF*o.z;vK=k;vP=uOC+(uOR*q.x+uOU*q.y+uOF*q.z)*${RO.toFixed(2)};gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
      varying vec3 vP,vN; varying float vK; void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);vec3 c=vec3(.020,.014,.014)*(neon(vP,n)+cielo(n)*2.+.3);c+=(vec3(.05,.12,.12)+vec3(.30,.05,.03)*(1.-vK))*pw(1.-abs(dot(V,n)),2.)*.55;gl_FragColor=vec4(aria(c,vP),1.);}`, { side: T.DoubleSide })); c.matrixAutoUpdate = false; c.frustumCulled = false; c.raycast = () => { }; c.layers.enable(1); g.add(c);
  }

  /* ---------------- la scala che non tocca niente: gira attorno alla buca e sale ---------------- */
  {
    const N = 44, G = new T.InstancedBufferGeometry(), B = new T.BoxGeometry(1, 1, 1); G.setIndex(B.index); G.setAttribute('position', B.attributes.position); G.setAttribute('normal', B.attributes.normal); const a = new Float32Array(N * 4); for (let i = 0; i < N; i++) { a[i * 4] = i / (N - 1); a[i * 4 + 1] = i; a[i * 4 + 2] = (i * .61803) % 1; a[i * 4 + 3] = (i * .37 + .2) % 1; } G.setAttribute('aS', new T.InstancedBufferAttribute(a, 4)); G.instanceCount = N;
    const m = new T.Mesh(G, L.mat('scala', /* glsl */`attribute vec4 aS; uniform float uT; varying vec3 vP,vN,vL; varying float vS;
      void main(){float t=aS.x,an=2.35+t*7.4,ra=mix(7.9,4.3,t*t*.6+t*.4),y=1.15+t*8.4+.16*sin(uT*.55+aS.y*.45)*(.3+t);float st=smoothstep(.42,1.,t);
        vec3 d=mix(vec3(2.10,.20,.92),vec3(1.05,.17,.62),t)*(aS.y>41.5?.6:1.);vec3 p=position*d,n=normal;
        // in alto i gradini si staccano: si inclinano e scappano
        float a=st*(aS.z-.5)*1.5+st*.25*sin(uT*.3+aS.y),b=st*(aS.w-.5)*1.3+st*.2*sin(uT*.23+aS.y*2.);mat2 A=mat2(cos(a),sin(a),-sin(a),cos(a)),C=mat2(cos(b),sin(b),-sin(b),cos(b));p.xy=A*p.xy;n.xy=A*n.xy;p.yz=C*p.yz;n.yz=C*n.yz;
        ra+=st*(aS.w-.5)*1.8;y+=st*(aS.z-.3)*1.6;vec2 e=vec2(cos(an),sin(an)),f=vec2(-e.y,e.x);vP=vec3(${X.toFixed(1)}+e.x*(ra+p.x)+f.x*p.z,y+p.y,${Z.toFixed(1)}+e.y*(ra+p.x)+f.y*p.z);vN=vec3(e.x*n.x+f.x*n.z,n.y,e.y*n.x+f.y*n.z);vL=position*d+aS.y*3.1;vS=aS.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, /* glsl */`
      varying vec3 vP,vN,vL; varying float vS;
      void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);float g=texture2D(uGrana,vL.xz*.33+vL.y).r,g2=texture2D(uGrana,vL.xz*1.3+vL.y*2.).g;vec3 al=vec3(.150,.140,.130)*(.45+.45*vS)*(.35+1.1*g*g2*2.);
        vec3 lz=neon(vec3(vP.x,max(1.,vP.y*.6),vP.z),n)*.85+cielo(n)*2.6+vec3(1.10,.19,.07)*max(0.,-n.y)*exp(-vP.y*.13)*1.1;vec3 c=al*lz*1.9;c+=vec3(.05,.12,.125)*pw(1.-abs(dot(V,n)),3.)*(.5+g);gl_FragColor=vec4(aria(c,vP),1.);}`)); m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m); B.dispose();
  }

  /* ---------------- come si muove ---------------- */
  const lim = (v, a, b) => v < a ? a : v > b ? b : v, c0 = U.uOC.value, f = U.uOF.value, r = U.uOR.value, u = U.uOU.value;
  const bersaglio = { nome: 'l\'occhio', get morta() { return O.giu > 0; }, sangue: 'ROSSO', vita: 4, r: RO * 1.02, dove: p => { if (O.giu > 0) return false; p.set(X, (O.base || 0) + O.yc, Z); return true; }, colpito() { O.male = 1; if (++O.colpi >= 4) { O.colpi = 0; O.giu = 15; O.fatto && O.fatto(); } else O.chiudi = 1.1; } };
  return {
    O, bersaglio, alla(q) { O.base = q; },
    update(t, dt, P, rotto = 0) {
      const dx = P.x - X, dz = P.z - Z, d = Math.hypot(dx, dz), vic = lim((d - 8.2) / 6.5, 0, 1), v2 = vic * vic * (3 - 2 * vic); O.giu = Math.max(0, O.giu - dt); O.chiudi = Math.max(0, (O.chiudi || 0) - dt); O.male = Math.max(0, O.male - dt * .5);
      const yc = O.giu > 0 ? -13.5 : -7.3 + 3.55 * v2 + .10 * Math.sin(t * .7); O.yc += (yc - O.yc) * Math.min(1, dt * (O.giu > 0 ? 1.6 : .9));
      if (d > .5) { const a1 = Math.atan2(dz, dx); let q = (a1 - O.a) % TAU; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; O.a += q * Math.min(1, dt * 1.7); }
      const vero = Math.atan2(1.5 - O.yc, d), el = Math.max(vero, .86 - .0 * v2); O.el += (el - O.el) * Math.min(1, dt * 2.2);
      // lo sguardo: guarda te; ogni tanto scatta altrove
      if ((O.sg -= dt) < 0) { O.sg = .35 + Math.random() * 1.9; const via = Math.random() < .3; O.tx = via ? (Math.random() - .5) * .5 : 0; O.ty = (via ? (Math.random() - .5) * .26 : 0); }
      const gy = lim(vero - O.el, -.30, .05); O.gx += (O.tx - O.gx) * Math.min(1, dt * 16); O.gy += (O.ty + gy - O.gy) * Math.min(1, dt * 16);
      if ((O.bat -= dt) < -.34) O.bat = Math.random() < .2 ? .16 : 2.4 + Math.random() * 5; const bt = O.bat < 0 ? Math.abs(Math.cos((O.bat / .34) * Math.PI)) : 1; let ap = (.94 + .05 * Math.sin(t * .5)) * bt; if (O.chiudi > 0 || O.giu > 0) ap = .02; O.ap += (ap - O.ap) * Math.min(1, dt * 22);
      const ce = Math.cos(O.el), se = Math.sin(O.el), ca = Math.cos(O.a), sa = Math.sin(O.a); f.set(ca * ce, se, sa * ce); r.set(sa, 0, -ca); u.crossVectors(f, r); c0.set(X, O.yc, Z); U.uOI.value.set(O.gx, O.gy, Math.max(.02, O.ap), rotto * .8 + O.male * .4);
    }
  };
}
