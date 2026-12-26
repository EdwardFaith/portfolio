/* =========================================================
   IL BAMBINO OMBRA — la stessa sagoma nera che tiene il sole, ma qui sei
   tu ad essere piccolo: lui e' un bambino vero, alto piu' del tavolo.
   Dalla quarta stanza gira per casa e ti cerca. Non si ammazza. Mangia
   tutto quello che cammina o vola, e mangia te.
   Il corpo e' quello di rovina.js (fanciullo.bin gia' scaricato), che e'
   una statua: qui la scheda video gli piega le gambe mentre cammina, la
   schiena e le ginocchia quando si china, le braccia quando prende.
   piega() fa in JavaScript gli stessi conti, per sapere dove finisce la
   testa. Il cervello sta in abitanti.js (bambino()).
   ========================================================= */
import * as T from 'three';
const { sin, cos, min, max, PI, atan2, hypot, random } = Math, liscia = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ANCA = .46, S0 = 9.4;

export function creaBambino(corpoG, testaG) {
  const U = { uT: { value: 0 }, uColpo: { value: 0 }, uB: { value: 0 }, uC: { value: 0 }, uF: { value: 0 }, uA: { value: 0 }, uM: { value: 0 }, uTesta: { value: 0 } }, nebbia = () => ({ fogColor: { value: new T.Color() }, fogDensity: { value: 0 } });
  /* nero pieno. Un filo rosso sul bordo lo stacca dal buio della stanza */
  const nero = testa => new T.ShaderMaterial({ fog: true, uniforms: { ...nebbia(), ...U }, vertexShader: `#include <fog_pars_vertex>
    varying vec3 n,v;varying float al;uniform float uT,uColpo,uC,uF,uA,uM;
    void main(){vec3 p=position;p+=normal*sin(p.y*46.+uT*3.)*sin(p.x*61.-uT*3.9+p.z*52.)*(.0016+uColpo*.030);
    ${testa ? '' : `
      float la=smoothstep(-.030,.030,p.x),gam=step(p.y,.46)*step(abs(p.x),.105)*step(p.z,.115)*step(-.056,p.z)*(1.-step(.30,p.y)*step(.056,p.z));   // la: gamba destra o sinistra; in mezzo si mescola, se no le due si tirano dietro delle strisce
      float a=uA*mix(sin(uF),sin(uF+3.14159),la),g=uA*1.25*mix(max(0.,cos(uF)),max(0.,cos(uF+3.14159)),la);                                    // la gamba avanti e indietro; il ginocchio si piega mentre il piede e' in aria
      if(gam>.5){float k=smoothstep(.29,.22,p.y);float y=p.y-.25,z=p.z;if(k>0.){float c=cos(g*k),s=sin(g*k);p.y=.25+y*c+z*s;p.z=z*c+y*s;}float d=p.y-${ANCA};float c=cos(a),s=sin(a);float q=p.z;p.z=q*c-d*s;p.y=${ANCA}+d*c+q*s;}
      else{float o=smoothstep(.60,.30,p.y);p.z+=o*uA*.20*mix(sin(uF),sin(uF+3.14159),smoothstep(-.07,.07,p.x));p.x+=o*.010*sin(uF*2.+p.z*9.);}
      float br=smoothstep(.07,.15,position.z)*step(.58,position.y)*step(position.y,.87);p.y-=br*uM*.26*(position.z-.05)/.2;p.z+=br*uM*.10;                // le braccia giu', verso il pavimento
      p.z+=uC*.115*sin(3.14159*clamp(p.y/${ANCA},0.,1.));p.y-=uC*.17*smoothstep(0.,${ANCA},p.y);
      {float w=smoothstep(.34,.62,position.y)*uC*1.12,h=${ANCA}-.17*uC,d=p.y-h,q=p.z,c=cos(w),s=sin(w);p.y=h+d*c-q*s;p.z=q*c+d*s;}`}
    n=normalize(normalMatrix*normal);vec4 mvPosition=modelViewMatrix*vec4(p,1.);v=-mvPosition.xyz;al=(modelMatrix*vec4(p,1.)).y;gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
    }`, fragmentShader: `#include <fog_pars_fragment>
    varying vec3 n,v;varying float al;uniform float uColpo;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));vec3 c=vec3(.0006,.0003,.0004)+vec3(.50,.020,.010)*pow(f,5.)*.55+vec3(.5,.05,.03)*uColpo*f;gl_FragColor=vec4(c,1.);}` });
  const g = new T.Group(), collo = new T.Group(), corpo = new T.Mesh(corpoG, nero(false)), testa = new T.Mesh(testaG, nero(true)); g.name = 'il bambino ombra'; collo.add(testa); g.add(corpo, collo); for (const m of [corpo, testa]) { m.raycast = () => { }; m.frustumCulled = false; } g.visible = false;
  const rosso = new T.MeshBasicMaterial({ color: 0xff1c0c, toneMapped: false, fog: false }), occhi = [-1, 1].map(k => { const o = new T.Mesh(new T.SphereGeometry(.0115, 14, 10), rosso); o.position.set(k * .036, .106, .102); o.raycast = () => { }; testa.add(o); return o; });
  const alT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const f = c.getContext('2d'), q = f.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,60,34,.8)'); q.addColorStop(.3, 'rgba(255,20,8,.26)'); q.addColorStop(1, 'rgba(255,0,0,0)'); f.fillStyle = q; f.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const aloni = occhi.map(o => { const s = new T.Sprite(new T.SpriteMaterial({ map: alT, blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); s.position.copy(o.position); s.position.z += .012; s.raycast = () => { }; testa.add(s); return s; });
  /* la bocca: non c'e', finche' non si apre */
  const bocca = new T.Mesh(new T.PlaneGeometry(.092, .100, 10, 1), new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec3 p=position;p.z-=p.x*p.x*9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: `varying vec2 u;uniform float uB;
    void main(){float a=max(.001,uB);vec2 p=vec2(u.x/(.62+.12*a),u.y/a);float r=length(p);if(r>1.||uB<.05)discard;float d=abs(fract(u.x*4.2+.5)-.5)*2.,bo=a*sqrt(max(0.,1.-p.x*p.x)),su=smoothstep(.03,.0,(bo-u.y)-(.20*a+.05)*(1.-d*d*.55)),giu=smoothstep(.03,.0,(u.y+bo)-(.15*a+.05)*(.45+.55*d*d));
    vec3 c=mix(vec3(.26,.006,.004),vec3(.010,0.,0.),smoothstep(1.,.45,r));c=mix(c,vec3(.40,.34,.26)*(1.-.8*smoothstep(.72,1.,d))*(.55+.45*smoothstep(.9,.2,abs(p.x))),max(su,giu)*smoothstep(.86,.62,abs(p.x)));gl_FragColor=vec4(c,1.);}` })); bocca.position.set(0, .046, .110); bocca.raycast = () => { }; bocca.renderOrder = 3; testa.add(bocca);
  const v = new T.Vector3(), q = new T.Vector3();
  const io = {
    g, corpo, testa, U, s: S0, colpo: 0, bagnato: 0, vel: 0, dir: 0, apre: 0, china: 0, mastica: 0, falcata: 2.6, guarda: new T.Vector2(), sg: new T.Vector2(), t0: 0,
    riparti() { io.apre = io.china = io.colpo = io.mastica = io.vel = 0; for (const k in U) U[k].value = 0; io.guarda.set(0, .3); io.sg.set(0, .3); },
    /* dove finisce un punto della statua, con la schiena com'e' piegata adesso */
    piega(p) { const c = U.uC.value, w = liscia(.34, .62, p.y) * c * 1.12, h = ANCA - .17 * c; p.y -= c * .17 * liscia(0, ANCA, p.y); const d = p.y - h, z = p.z; p.y = h + d * cos(w) - z * sin(w); p.z = z * cos(w) + d * sin(w); return p; },
    /* dove sono le mani; k: quanto le ha gia' portate alla bocca */
    mani(o, k) { o.set(0, .72 - .26 * U.uM.value, .27 + .08 * U.uM.value); io.piega(o); v.set(0, 1.0, .17); io.piega(v); return o.lerp(v, k); },
    miraA(p, x, y, z) { let k = atan2(x - p.x, z - p.z) - io.dir; k = atan2(sin(k), cos(k)); io.guarda.set(max(-1.1, min(1.1, k)), max(-.5, min(1.05, atan2(1.05 * io.s - io.china * 4.5 - y, hypot(x - p.x, z - p.z)) - U.uC.value * .75))); },
    disegna(t, dt, p) {
      const V = (u, a, k) => { u.value += (a - u.value) * min(1, dt * k); }, cam = min(1, io.vel / 1.2); U.uT.value = t; U.uColpo.value = io.colpo; V(U.uB, io.apre, 9); V(U.uC, io.china, 4.2); V(U.uM, io.china, 5); V(U.uA, cam * .50, 6); U.uF.value += dt * io.vel / io.falcata * PI;
      const ap = t % 4.7 < .13 ? .1 : 1; occhi.forEach(o => o.scale.set(1.35, (.72 + io.apre * .4) * ap, .7)); aloni.forEach(o => o.scale.setScalar((.036 + .022 * io.apre) * ap * (.92 + .08 * sin(t * 13))));
      const F = U.uF.value, A = U.uA.value; g.position.set(p.x, -(1 - cos(A)) * ANCA * io.s * .5 + Math.abs(cos(F)) * A * .22, p.z); g.scale.setScalar(io.s); g.rotation.set(.05 * cam, io.dir, sin(F) * A * .085);
      io.sg.lerp(io.guarda, min(1, dt * 4)); if (random() < dt * .35) io.tic = .16; io.tic = max(0, (io.tic || 0) - dt); q.set(0, .957, .016); io.piega(q); collo.position.copy(q); collo.rotation.set(U.uC.value * .75 + io.sg.y + (io.mastica ? sin(t * 16) * .05 : 0), io.sg.x + (io.tic > 0 ? .25 : 0), sin(t * .7) * .07 + (io.tic > 0 ? .30 : 0), 'YXZ'); g.updateMatrixWorld(true);
    }
  };
  return io;
}
