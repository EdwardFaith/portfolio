/* =========================================================
   NOTTE 04 · LA ROVINA
   Ogni ripetitore che prendi, l'occhio perde un pezzo di citta' e la
   citta' perde se stessa: la luce salta a quartieri, la muffa nera sale
   sui palazzi, le radici spaccano l'asfalto (tutto in luce.js, uRov).
   Qui ci sono le cose che crescono:
   · le margherite grandi: rompono la strada, alte come un lampione, con
     un occhio al posto del cuore. Ti seguono. Un disegno solo per tutte;
     crescono nella scheda video, ognuna alla sua ora
   · il nastro della Edward Industries: le teste appese che sfilano
   ========================================================= */
import * as T from 'three';
import { NODI } from './citta.js?v=10';

export function creaRovina({ g, L, C, hi }) {
  const U = L.U; let s = 5077; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296), nascita = { value: 0 };

  /* ---- la geometria: gambo, petali, occhio. aO.x dice cosa e', aO.y a che petalo appartiene ---- */
  function fiore(gambo) {
    const p = [], o = [], ix = [], v = (x, y, z, a, b, c = 0) => { p.push(x, y, z); o.push(a, b, c); return p.length / 3 - 1; };
    if (gambo) { const n = 5, h = hi ? 9 : 6; for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, r = .11 - .055 * j / h; v(Math.cos(a) * r, j / h, Math.sin(a) * r, 0, 0); } for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      for (let k = 0; k < 4; k++) { const y = .22 + k * .15, a = k * 2.4, d = .30 - k * .03, c = Math.cos(a), q = Math.sin(a), A = v(0, y, 0, 0, 0), B = v(c * d * .5 - q * .07, y + .06, q * d * .5 + c * .07, 0, 0), D = v(c * d * .5 + q * .07, y + .06, q * d * .5 - c * .07, 0, 0), E = v(c * d, y - .01, q * d, 0, 0); ix.push(A, B, D, D, B, E); } }
    const N = hi ? 17 : 13; for (let k = 0; k < N; k++) { const w = .19, b = [v(0, 0, 0, 1, k / N, 0)]; for (let j = 1; j <= 3; j++) { const t = j / 3, l = w * Math.sin(Math.PI * (.18 + t * .66)); b.push(v(-l, t, 0, 1, k / N, t), v(l, t, 0, 1, k / N, t)); } ix.push(b[0], b[2], b[1]); for (let j = 0; j < 2; j++) ix.push(b[1 + j * 2], b[2 + j * 2], b[3 + j * 2], b[2 + j * 2], b[4 + j * 2], b[3 + j * 2]); }
    const m = hi ? 12 : 9, q = 5; for (let j = 0; j <= q; j++) for (let i = 0; i <= m; i++) { const a = i / m * 6.2832, e = j / q * 1.62; v(Math.cos(a) * Math.sin(e), Math.sin(a) * Math.sin(e), Math.cos(e), 2, 0); } const z0 = p.length / 3 - (q + 1) * (m + 1); for (let j = 0; j < q; j++) for (let i = 0; i < m; i++) { const a = z0 + j * (m + 1) + i, b = a + m + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const G = new T.InstancedBufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('aO', new T.Float32BufferAttribute(o, 3)); G.setIndex(ix); return G;
  }
  const FS = /* glsl */`
    varying vec3 vP,vN,vQ; varying vec2 vO; varying float vS;
    void main(){
      vec3 V=normalize(vP-uCam),n=normalize(vN);if(dot(n,V)>0.)n=-n;vec3 lu=neon(vP,n)*(.6+.4*max(0.,n.y+.3))+cielo(n)*1.5,c;float gr=texture2D(uGrana,vP.xy*.31+vS).r;
      if(vO.x<.5)c=mix(vec3(.030,.040,.016),vec3(.075,.018,.020),smoothstep(.2,.9,gr))*(.5+gr)*lu*2.2;
      else if(vO.x<1.5){c=mix(vec3(.86,.81,.72),vec3(.30,.035,.03),smoothstep(.45,.0,vO.y)+smoothstep(.55,.75,gr)*.5)*(.55+.6*gr)*lu*1.9;c+=vec3(.9,.8,.7)*pw(1.-max(0.,-dot(V,n)),3.)*.05;}
      else{                                                                                       // l'occhio al posto del cuore
        vec2 q=vQ.xy;float r=length(q),a=atan(q.y,q.x),f=texture2D(uGrana,vec2(a*.9,r*.8)).r;float lid=step(.985,sin(uT*.7+vS*40.));
        vec3 bi=vec3(.62,.50,.40)*lu*1.6+vec3(.5,.03,.02)*smoothstep(.45,.95,r)*f;vec3 ir=mix(vec3(1.9,.75,.14),vec3(1.2,.10,.03),smoothstep(.18,.5,r))*(.35+f);
        c=mix(ir,bi,smoothstep(.50,.56,r));c*=1.-smoothstep(.24,.20,r);c+=vec3(1.2)*smoothstep(.10,.06,length(q-vec2(.16,.18)));c=mix(c,vec3(.10,.03,.03)*lu,lid);}
      gl_FragColor=vec4(aria(c,vP),1.);}`;

  /* ---- le margherite grandi ---- */
  const MAX = hi ? 118 : 52, GF = fiore(true), aP = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), aV = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); GF.setAttribute('aP', aP); GF.setAttribute('aV', aV); GF.instanceCount = 0; U.uNascita = nascita;
  const mF = new T.Mesh(GF, L.mat('fiori', /* glsl */`
    attribute vec3 aO; attribute vec4 aP,aV; uniform float uT,uRov,uNascita; uniform vec3 uCam; varying vec3 vP,vN,vQ; varying vec2 vO; varying float vS;
    void main(){
      float q=clamp((uRov*uNascita-aV.x)/.11,0.,1.),k=q*q*(3.-2.*q);k*=1.+.10*sin(q*3.1416);if(k<.01){gl_Position=vec4(2.,2.,2.,1.);return;}
      float H=aP.w*k,ve=sin(uT*.9+aP.x*.3+aP.z*.2)*.6+.4*sin(uT*2.1+aV.y*9.);vec2 d=vec2(cos(aV.z),sin(aV.z));
      vO=vec2(aO.x,aO.z);vS=aV.y;vQ=vec3(0.);
      // il gambo si piega, e in cima si china
      vec3 cima=vec3(d.x*(aV.w+ve*.05)*H*.42,H,d.y*(aV.w+ve*.05)*H*.42);
      if(aO.x<.5){float y=position.y,b=y*y;vec3 c=vec3(cima.x*b,y*H,cima.z*b);vP=aP.xyz+c+vec3(position.x,0.,position.z)*(.55+H*.16)*vec3(1.,0.,1.);vN=vec3(position.x,.1,position.z);}
      else{
        // la testa: guarda te, con calma
        vec3 F=normalize(uCam-aP.xyz-cima);F=normalize(mix(vec3(d.x*.5,.75,d.y*.5),F,.35+.62*smoothstep(46.,14.,distance(uCam,aP.xyz))));vec3 X=normalize(cross(vec3(0.,1.,.001),F)),Y=cross(F,X);
        float S=H*.155+.12;vec3 l;
        if(aO.x<1.5){float a=aO.y*6.2832,t=position.y,ap=mix(.12,1.,smoothstep(.55,1.,q)),cad=.10+.30*fract(aO.y*7.7+aV.y);vec3 r=vec3(cos(a),sin(a),0.),s2=vec3(-sin(a),cos(a),0.);
          l=r*(.42+t*1.75*ap)+s2*position.x*2.1+vec3(0.,0.,.25+t*(1.6*(1.-ap))-t*t*cad*1.3*ap-.10*mod(floor(aO.y*${(hi ? 17 : 13).toFixed(1)}+.5),2.));vN=normalize(X*r.x*.35+Y*r.y*.35+F);}
        else{l=position*vec3(.64,.64,.46);vQ=position;vN=normalize(X*position.x+Y*position.y+F*position.z);}
        vP=aP.xyz+cima+(X*l.x+Y*l.y+F*l.z)*S;}
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, FS, { side: T.DoubleSide })); mF.frustumCulled = false; mF.matrixAutoUpdate = false; mF.raycast = () => { }; mF.visible = false; mF.layers.enable(1); g.add(mF);

  let posate = null, r = 0;
  function posa() {
    posate = []; const { VX, VZ } = C;
    for (let k = 0; k < 4000 && posate.length < MAX; k++) {
      const v = R() < .55, [c, w] = (v ? VX : VZ)[(R() * 5) | 0], q = -104 + R() * 236, lato = (R() < .5 ? -1 : 1) * (w / 2 + (R() < .55 ? .9 : -1.6 - R() * 1.6)), x = v ? c + lato : q, z = v ? q : c + lato; let cx = x, cz = z;
      if (R() < .16) { cx = -46 + R() * 90; cz = -48 + R() * 62; }   // qualcuna in piazza
      if (Math.hypot(cx, cz - 147) < 16 || NODI.some(n => Math.hypot(n.x - cx, n.z - cz) < 8.5) || Math.abs(cx) > 143 || cz < -108 || posate.some(o => Math.hypot(o.x - cx, o.z - cz) < 5.2)) continue;
      const y = C.altezza(cx, cz, .5, .5, .05); if (C.ostacolo(cx, cz, y, 3.2, .55, .3)) continue;
      posate.push({ x: cx, y, z: cz, h: 3.2 + R() * R() * 6.4, da: .10 + .80 * Math.pow(posate.length / MAX, .92), muro: null });
    }
    posate.forEach((q, i) => { aP.array.set([q.x, q.y - .05, q.z, q.h], i * 4); aV.array.set([q.da, R(), R() * 6.283, .5 + R() * .9], i * 4); }); aP.needsUpdate = aV.needsUpdate = true; GF.instanceCount = posate.length;
  }

  /* ---- il nastro delle teste: appese a testa in giu', girano per la fabbrica ---- */
  const GN = fiore(false), nT = hi ? 34 : 18, aI = new T.InstancedBufferAttribute(new Float32Array(nT * 4), 4); for (let i = 0; i < nT; i++) aI.array.set([i / nT, R(), i % 2, R()], i * 4); GN.setAttribute('aP', aI); GN.instanceCount = nT;
  const mN = new T.Mesh(GN, L.mat('nastro', /* glsl */`
    attribute vec3 aO; attribute vec4 aP; uniform float uT; varying vec3 vP,vN,vQ; varying vec2 vO; varying float vS;
    void main(){vO=vec2(aO.x,aO.z);vS=aP.y;vQ=vec3(0.);float t=fract(aP.x+uT*.012),lato=aP.z*2.-1.;float x=mix(-55.,52.,t);vec3 c=vec3(x,13.2+sin(uT*1.7+aP.y*20.)*.12,lato>0.?-128.:-156.);float a0=sin(uT*1.1+aP.y*30.)*.22+aP.w*6.28;
      vec3 l;if(aO.x<1.5){float a=aO.y*6.2832,q=position.y;vec3 r=vec3(cos(a),0.,sin(a)),s=vec3(-sin(a),0.,cos(a));l=r*(.42+q*1.5)+s*position.x*2.+vec3(0.,-.2-q*q*.9,0.);vN=r*.5+vec3(0.,1.,0.);}else{l=vec3(position.x*.64,-position.z*.46,position.y*.64);vQ=position;vN=l;}
      float k=cos(a0),j=sin(a0);l.xz=mat2(k,j,-j,k)*l.xz;vP=c+l*1.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);}`, FS, { side: T.DoubleSide })); mN.frustumCulled = false; mN.matrixAutoUpdate = false; mN.raycast = () => { }; mN.visible = false; mN.layers.enable(1); g.add(mN);

  return {
    /* meta: quanto deve essere rovinata (0…1). Ci arriva piano: si vede succedere */
    update(dt, meta, z) {
      r += Math.max(-dt * .05, Math.min(dt * .07, meta - r)); U.uRov.value = r; mN.visible = z < -96;
      if (!posate && C.pronta && r > .02) posa(); if (!posate) return; nascita.value = Math.min(1, nascita.value + dt * .22); mF.visible = r * nascita.value > .09;
      for (const q of posate) if (!q.muro && r * nascita.value > q.da + .06) q.muro = C.muro(q.x - .26, q.z - .26, q.x + .26, q.z + .26, q.y, q.y + q.h * .9, 'fiore');   // cresciute, si sentono
    },
    subito(v) { r = v; }, get quanto() { return r; }
  };
}
