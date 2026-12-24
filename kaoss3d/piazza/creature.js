/* =========================================================
   CHI ABITA LA PIAZZA
   conigli, gli incappucciati con la testa di coniglio, i ragni e il
   colosso dietro ai palazzi. Le forme le scolpisce scolpisci.mjs e
   stanno in creature.bin; qui si vestono (pelo, carne, osso, occhi,
   con la stessa luce della citta': notte04/luce.js) e si muovono.
   Ogni specie e' un disegno solo: si scrivono pochi numeri a testa,
   le zampe dei ragni e le teste che si girano le piega la scheda video.
   ========================================================= */
import * as T from 'three';

const FILE = new URL('./creature.bin?v=1', import.meta.url).href;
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
    if(m<.5){vec3 osso=mix(vec3(.30,.27,.235),vec3(.46,.43,.38),g);al=mix(osso,vec3(.030,.027,.031),smoothstep(.0,1.,vK.x+(g3-.5)*.9*step(.02,vK.x)*step(vK.x,.98)));al*=.45+.95*ci*mix(.7,1.2,g2);
      float sa=smoothstep(.56,.70,g3+.10*g2);al=mix(al,vec3(.16,.010,.010),sa*.85);li+=sa*.5;}
    else if(m<1.5){al=mix(vec3(.17,.012,.012),vec3(.34,.050,.040),g)*(.5+g2);li=.75;}
    else if(m<2.5){al=mix(vec3(.50,.44,.33),vec3(.22,.15,.09),smoothstep(.35,.7,g))*(.6+.6*g2);li=.4;}
    else if(m<3.5){al=vec3(.02);lu=1.;li=1.;}
    else if(m<4.5){al=mix(vec3(.30,.10,.09),vec3(.17,.035,.035),g)*(1.-.75*vK.x);li=.25;}
    else{al=vec3(.034,.031,.036)*(.45+1.1*g)*(.6+.8*texture2D(uGrana,vec2(atan(l.x,l.z)*1.3,l.y*.12)).r);al=mix(al,vec3(.10,.075,.055),smoothstep(.62,.95,1.-l.y*.9)*g*.8);li=.35;}
    float ombra=mix(.18,1.,ao*ao);vec3 L=neon(vP,n)*(.55+.45*max(0.,n.y+.3))+cielo(n)*1.4;vec3 c=al*L*ombra*2.1;
    vec3 r=reflect(V,n);float fr=pw(1.-max(0.,-dot(V,n)),3.);
    c+=(luceQui(vP.xz+r.xz*4.).rgb*exp(-max(0.,vP.y)*.05)+coloreAria(r))*(li*(.06+.5*fr)+fr*.16)*ombra*(.5+g2);
    EXTRA
    if(lu>.5){float b=.75+.25*sin(uT*1.7+vK.y*40.),am=step(.988,sin(uT*.53+vK.y*70.));vec3 oc=OCCHIO;c+=oc*(.25+2.4*pw(max(0.,-dot(V,n)),1.5))*b*(1.-am)*vK.w;c+=vec3(.9)*pw(max(0.,dot(r,normalize(vec3(-.4,.7,.5)))),40.);}
    gl_FragColor=vec4(aria(c,vP),1.);
  }`;

export async function creaCreature({ g, L, hi, colosso: DOVE }) {
  const Q = apri(await scarica()), U = L.U; U.uTesta = { value: new T.Vector2() }; U.uRespiro = { value: 0 };
  const geo = q => { const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.BufferAttribute(q.P, 3)); G.setAttribute('normal', new T.BufferAttribute(q.N, 4, true)); G.setAttribute('aM', new T.BufferAttribute(q.M, 4)); G.setIndex(new T.BufferAttribute(q.I, 1)); return G; };
  const pelle = (pelo, extra = '', occhio = 'vec3(1.9,.10,.04)') => PELLE.replace('PELO', pelo.toFixed(2)).replace('EXTRA', extra).replace('OCCHIO', occhio);
  const posa = (G, m, max, nomi, rif = true) => { const at = nomi.map(k => { const a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T.DynamicDrawUsage); G.setAttribute(k, a); return a; }); G.instanceCount = 0; const q = new T.Mesh(G, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.raycast = () => { }; if (rif) q.layers.enable(1); g.add(q); return { m: q, max, at, scrivi(i, ...v) { v.forEach((w, k) => at[k].array.set(w, i * 4)); }, invia(n) { G.instanceCount = n; for (const a of at) a.needsUpdate = true; } }; };

  /* ---------------- chi sta in piedi o seduto: conigli e incappucciati ----------------
     iP: dove (xyz) e quanto grande · iR: verso, testa di lato, testa su/giu', inclinazione · iK: tinta, seme, svanire, occhi */
  const pronti = {}, bipede = (nome, q, perno, max, pelo, respiro) => posa(geo(q), pronti[nome] ||= L.mat('creatura-' + nome, /* glsl */`
    attribute vec4 aM,iP,iR,iK; attribute float aW; uniform float uT; varying vec3 vP,vN,vL; varying vec2 vM; flat varying float vMa; varying vec4 vK;
    void main(){
      vec3 p=position,n=normal.xyz;float w=aW;vL=position;vM=vec2(aM.x/255.,0.);vMa=aM.y;vK=iK;
      float ph=uT*(1.3+iK.y)+iK.y*40.;p+=n*(1.-w)*smoothstep(0.,.2,p.y)*sin(ph)*${respiro};
      // le orecchie frullano ogni tanto
      vec3 k=vec3(${perno.slice(0, 3).map(v => v.toFixed(3)).join(',')});float su=max(0.,(p.y-k.y)/${(perno[3]).toFixed(3)}-1.)*w,tr=smoothstep(.93,1.,sin(uT*.8+iK.y*50.));p.x+=su*sin(uT*31.)*.012*tr;p.z-=su*.02*sin(ph*.7);
      float a=iR.y*w,c=cos(a),s=sin(a);p-=k;p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;a=iR.z*w;c=cos(a);s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;p+=k;
      a=iR.w;c=cos(a);s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;
      p*=iP.w;a=iR.x;c=cos(a);s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;p+=iP.xyz;vP=p;vN=n;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`, pelle(pelo)), max, ['iP', 'iR', 'iK']);
  // il quarto numero della normale (quanto segue la testa) three non lo passa: un attributo suo
  const peso = (S, q) => { const w = new Uint8Array(q.P.length / 3); for (let i = 0; i < w.length; i++) w[i] = Math.max(0, q.N[i * 4 + 3]) * 2; S.m.geometry.setAttribute('aW', new T.BufferAttribute(w, 1, true)); };
  const qX = Q[hi ? 'colosso' : 'colosso0'];
  /* due copie di ogni specie: quella fitta per chi ti sta vicino (solo sul computer), quella leggera per gli altri.
     metti(vicino, ...numeri) sceglie da se'; invia() chiude il conto del fotogramma */
  const due = (fa, max, vicini) => {
    const lon = fa(0, max), vic = hi ? fa(1, vicini) : null; let a = 0, b = 0;
    return { max, lon, vic, metti(v, ...n) { if (v && vic && b < vicini) vic.scrivi(b++, ...n); else if (a < max) lon.scrivi(a++, ...n); }, invia() { lon.invia(a); vic && vic.invia(b); a = b = 0; } };
  };
  const conigli = due((f, m) => { const q = Q[f ? 'coniglio' : 'coniglio0'], b = bipede('coniglio', q, [0, .37, .10, .16], m, 9, '.0035'); peso(b, q); return b; }, hi ? 46 : 26, 9);
  const abitanti = due((f, m) => { const q = Q[f ? 'abitante' : 'abitante0'], b = bipede('abitante', q, [0, 1.62, .0, .30], m, 2.2, '.004'); peso(b, q); return b; }, hi ? 14 : 9, 4);

  /* ---------------- il colosso ---------------- */
  const S = DOVE.s, gX = new T.BufferGeometry().copy(geo(qX)), col = { m: new T.Mesh(gX, L.mat('colosso', /* glsl */`
    attribute vec4 aM; attribute float aW; uniform float uT,uRespiro; uniform vec2 uTesta; varying vec3 vP,vN,vL; varying vec2 vM; flat varying float vMa; varying vec4 vK;
    void main(){
      vec3 p=position,n=normal.xyz;vL=position;vM=vec2(aM.x/255.,0.);vMa=aM.y;vK=vec4(.42,.3,0.,1.);
      float b=sin(uT*.55),gab=smoothstep(-.6,.1,p.y)*(1.-smoothstep(.45,.75,p.y))*(1.-smoothstep(.45,.75,abs(p.x)));p+=n*gab*b*.022;p.y+=aW*b*.012;
      vec3 k=vec3(0.,.90,.20);float w=aW,a=uTesta.x*w,c=cos(a),s=sin(a);p-=k;p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;a=uTesta.y*w;c=cos(a);s=sin(a);p.yz=mat2(c,s,-s,c)*p.yz;n.yz=mat2(c,s,-s,c)*n.yz;a=uTesta.x*.35*w;c=cos(a);s=sin(a);p.xy=mat2(c,s,-s,c)*p.xy;n.xy=mat2(c,s,-s,c)*n.xy;p+=k;
      p=p*${S.toFixed(2)}+vec3(${DOVE.x.toFixed(2)},${DOVE.y.toFixed(2)},${DOVE.z.toFixed(2)});vP=p;vN=n;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`, pelle(3.1, /* glsl */`
      // la piazza lo illumina di rosso da sotto; dietro il sole nero gli fa il bordo
      c*=.55;float giu=max(0.,.40-n.y*.75+n.z*.35),kq=exp(-max(0.,vP.y-16.)*.030);c+=al*vec3(2.1,.17,.08)*giu*kq*ombra*(.86+.14*sin(uT*1.3))*2.3;c+=al*vec3(.16,.26,.34)*max(0.,n.y*.6+n.z*.35+.2)*ombra*1.8;
      c+=vec3(1.5,.16,.07)*pw(1.-max(0.,-dot(V,n)),3.2)*smoothstep(-.25,.7,-n.z*.4+.35+n.y*.25)*.30*(.5+g);c+=al*uLampo*vec3(2.,2.4,3.)*max(0.,n.y*.5+.5);`, 'vec3(3.4,.20,.06)'))) }; col.m.matrixAutoUpdate = false; col.m.frustumCulled = false; col.m.raycast = () => { }; col.m.layers.enable(1); g.add(col.m); peso(col, qX);

  /* ---------------- le ali del colosso: ossa e penne nere, spezzate ---------------- */
  {
    const p = [], n = [], w = [], ix = []; let sm = 31; const R = () => ((sm = Math.imul(sm, 1664525) + 1013904223 >>> 0) / 4294967296), v = new T.Vector3();
    const penna = (a, d, u, l, la, buia) => { const N = 5, s = new T.Vector3().crossVectors(d, u).normalize(), b = p.length / 3, cur = (R() - .3) * .25; for (let i = 0; i <= N; i++) { const t = i / N, q = la * Math.pow(Math.sin(Math.PI * Math.min(.96, .10 + t * .82)), .7), c = v.copy(a).addScaledVector(d, l * t).addScaledVector(u, cur * l * t * t); for (const k of [-1, 1]) { p.push(c.x + s.x * q * k, c.y + s.y * q * k, c.z + s.z * q * k); n.push(u.x, u.y, u.z); w.push(t, k, buia); } if (i < N) { const o = b + i * 2; ix.push(o, o + 1, o + 3, o, o + 3, o + 2); } } };
    for (const k of [-1, 1]) {
      // spalla, gomito, polso, punta. L'ala destra e' spezzata al gomito e pende
      const O = k > 0 ? [[.24, .52, -.22], [.86, 1.10, -.46], [1.42, .74, -.50], [1.66, .02, -.44]] : [[-.24, .52, -.22], [-.95, 1.24, -.46], [-1.75, 1.62, -.56], [-2.42, 1.30, -.52]], V3 = O.map(q => new T.Vector3(...q));
      for (let i = 0; i < 3; i++) { const a = V3[i], b = V3[i + 1], d = b.clone().sub(a), L1 = d.length(); d.normalize(); const e = new T.Vector3(0, 1, 0).cross(d).normalize(), f = d.clone().cross(e), r0 = .06 - i * .014, r1 = .046 - i * .014, o = p.length / 3; for (const [c, r] of [[a, r0], [b, r1]]) for (let q = 0; q < 6; q++) { const an = q / 6 * 6.283, x = e.clone().multiplyScalar(Math.cos(an)).addScaledVector(f, Math.sin(an)); p.push(c.x + x.x * r, c.y + x.y * r, c.z + x.z * r); n.push(x.x, x.y, x.z); w.push(0, 0, 2); } for (let q = 0; q < 6; q++) { const h = (q + 1) % 6; ix.push(o + q, o + h, o + 6 + h, o + q, o + 6 + h, o + 6 + q); }
        const N = hi ? [15, 17, 14][i] : [8, 9, 8][i]; for (let q = 0; q < N; q++) for (const fila of [0, 1]) { if (R() < (fila ? .34 : .22)) continue; const t = (q + R() * .5) / N, c = a.clone().lerp(b, t), giu = new T.Vector3(k * (.12 + i * .20 + (i === 2 ? t * .5 : 0)), -1, (R() - .5) * .25).normalize(); penna(c, giu, new T.Vector3((R() - .5) * .5, .1, fila ? 1 : .8).normalize(), (fila ? .42 : .82 + i * .14) * (.6 + R() * .5), fila ? .055 : .062, fila); } }
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G.setAttribute('aW', new T.Float32BufferAttribute(w, 3)); G.setIndex(ix);
    const m = new T.Mesh(G, L.mat('ali', /* glsl */`attribute vec3 aW; uniform float uT; varying vec3 vP,vN,vW; void main(){vec3 p=position;vW=aW;p.z+=sin(uT*.55+abs(p.x)*1.4)*.05*abs(p.x)+aW.x*.02*sin(uT*1.3+p.x*9.);p.y+=sin(uT*.55)*.03*abs(p.x);p=p*${S.toFixed(2)}+vec3(${DOVE.x.toFixed(2)},${DOVE.y.toFixed(2)},${DOVE.z.toFixed(2)});vP=p;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, /* glsl */`
      varying vec3 vP,vN,vW; void main(){vec3 n=normalize(vN),V=normalize(vP-uCam);if(dot(n,V)>0.)n=-n;float g=texture2D(uGrana,vP.xy*.11).r,ba=texture2D(uGrana,vec2(vW.x*2.+vP.x*.3,abs(vW.y)*.6)).g;
        if(vW.z<1.5&&abs(vW.y)>.55&&ba<.40+.2*vW.x)discard;vec3 al=vW.z>1.5?vec3(.34,.29,.22)*(.5+g):vec3(.050,.044,.050)*(.4+1.3*ba);vec3 c=al*(cielo(n)*1.6+vec3(1.5,.12,.06)*max(0.,.55-n.y*.5)*exp(-max(0.,vP.y-16.)*.04)*1.6+uLampo*2.);c+=vec3(1.3,.14,.06)*pw(1.-abs(dot(V,n)),2.5)*.10*(.4+ba);gl_FragColor=vec4(aria(c,vP),1.);}`, { side: T.DoubleSide })); m.matrixAutoUpdate = false; m.frustumCulled = false; m.raycast = () => { }; m.layers.enable(1); g.add(m);
  }

  /* ---------------- i ragni: iP dove e quanto grande · iN il muro (la normale), il seme · iV dove va, la fase del passo · iK come sopra (x tinta) ---------------- */
  const ASSI = /* glsl */`attribute vec4 iP,iN,iV,iK; uniform float uT; varying vec3 vP,vN,vL; varying vec2 vM; flat varying float vMa; varying vec4 vK;
    void fuori(vec3 p,vec3 n){vec3 Y=normalize(iN.xyz),Z=normalize(iV.xyz-Y*dot(iV.xyz,Y)),X=cross(Y,Z);vP=iP.xyz+(X*p.x+Y*p.y+Z*p.z)*iP.w;vN=X*n.x+Y*n.y+Z*n.z;vK=iK;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}
    float ALTO(){return .20+.012*sin(uT*2.1+iN.w*40.);}`;
  const mR = L.mat('ragni', ASSI + 'attribute vec4 aM; void main(){vec3 p=position;vL=position;vM=vec2(aM.x/255.,0.);vMa=aM.y;p.y+=ALTO();fuori(p,normal.xyz);}', pelle(5.2));
  const zampe = (an, la) => {   // otto tubi: aZ = zampa (0-7), quanto lungo la zampa (0-1), angolo
    const G = new T.InstancedBufferGeometry(), z = [], ix = [], p = []; for (let k = 0; k < 8; k++) for (let i = 0; i <= an; i++) for (let j = 0; j <= la; j++) { const b = z.length / 3; z.push(k, i / an, j / la * 6.2832); p.push(0, 0, 0); if (i < an && j < la) ix.push(b, b + 1, b + la + 2, b, b + la + 2, b + la + 1); }
    G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('aZ', new T.Float32BufferAttribute(z, 3)); G.setIndex(ix); return G;
  };
  const mZ = L.mat('zampe', ASSI + /* glsl */`attribute vec3 aZ;
    vec3 cur(vec3 a,vec3 b,vec3 c,vec3 d,float t){return t<.34?mix(a,b,t/.34):t<.74?mix(b,c,(t-.34)/.40):mix(c,d,(t-.74)/.26);}
    void main(){
      float k=mod(aZ.x,2.)*2.-1.,i=floor(aZ.x*.5),y0=ALTO();vec3 h=vec3(k*.085,y0+.02,.215-i*.058);
      vec3 f=i<.5?vec3(k*.36,0.,.86):i<1.5?vec3(k*.70,0.,.42):i<2.5?vec3(k*.74,0.,-.12):vec3(k*.46,0.,-.74);
      float q=fract(iV.w+mod(i+(k>0.?1.:0.),2.)*.5+i*.06),su=q<.4?sin(q/.4*3.14159):0.,av=q<.4?mix(-1.,1.,q/.4):mix(1.,-1.,(q-.4)/.6);f.z+=av*.13*iK.w;f.y+=su*.12*iK.w;f.x+=.03*sin(iN.w*50.+aZ.x*3.);
      f.y+=(1.-iK.w)*step(.985,sin(uT*.9+iN.w*30.+aZ.x*2.1))*.05*sin(uT*30.);                          // fermi: ogni tanto una zampa trema
      vec3 o=f-h;float l=length(o.xz);vec3 d=vec3(o.x/l,0.,o.z/l);vec3 b=h+d*l*.40+vec3(0.,.30+.04*su,0.),c=h+d*l*.86+vec3(0.,-.02+f.y*.5,0.);c.y=max(c.y,f.y+.09);
      float t=aZ.y;vec3 P=cur(h,b,c,f,t),P2=cur(h,b,c,f,min(1.,t+.03))-cur(h,b,c,f,max(0.,t-.03));vec3 D=normalize(P2+vec3(0.,1e-4,0.)),A=normalize(cross(D,vec3(d.z,.02,-d.x))),B=cross(D,A);
      float r=mix(.026,.007,pow(t,.8))*(1.+.45*exp(-pow((t-.34)*16.,2.))+.35*exp(-pow((t-.74)*20.,2.)));vec3 n=A*cos(aZ.z)+B*sin(aZ.z);vL=vec3(t*2.,aZ.x*.7,aZ.z*.1);vM=vec2(.55+.45*smoothstep(0.,.3,t),0.);vMa=0.;fuori(P+n*r,n);
    }`, pelle(5.2));
  const ragni = due((f, m) => { const c = posa(geo(Q[f ? 'ragno' : 'ragno0']), mR, m, ['iP', 'iN', 'iV', 'iK']), G = zampe(f ? 13 : 8, f ? 7 : 4); posa(G, mZ, m, []); for (const k of ['iP', 'iN', 'iV', 'iK']) G.setAttribute(k, c.m.geometry.attributes[k]); return { scrivi: c.scrivi, invia(n) { c.invia(n); G.instanceCount = n; } }; }, hi ? 90 : 46, 12);
  return { conigli, abitanti, ragni, colosso: col.m, U };
}
