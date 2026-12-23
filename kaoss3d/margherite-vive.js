/* =========================================================
   LE MARGHERITE NUOVE, DENTRO LE STANZE.
   La stessa margherita della citta' (notte04/gente.js): un corpo nero e
   sottile, il fiore grande, il puntino rosso in mezzo che ti guarda. In
   citta' la disegna lo shader della citta'; qui prende le luci vere della
   stanza. Tutte insieme sono un disegno solo: le ossa (camminata, testa
   che si gira) le muove la scheda video.
     const M = schiera(12); g.add(M.mesh);
     M.azzera(); M.metti({ x, y, z, yaw, fase, corsa, testa, sc, seme }); M.invia();
   testa: di quanto gira la testa rispetto al corpo (radianti)
   ========================================================= */
import * as T from 'three';
import { fMargherita } from './notte04/gente.js?v=4';

export function schiera(max, { hi = true, luce = 1 } = {}) {
  const geo = fMargherita(hi), at = {}; for (const k of ['aP', 'aQ']) { at[k] = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); at[k].setUsage(T.DynamicDrawUsage); geo.setAttribute(k, at[k]); }
  geo.instanceCount = 0; const uT = { value: 0 };
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: .72, metalness: 0, side: T.DoubleSide });
  mat.onBeforeCompile = s => {
    s.uniforms.uTm = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aC,aP,aQ; attribute float aO; uniform float uTm; varying vec4 vCm;
      void gx(inout vec3 p,inout vec3 n,float a,vec3 k){float c=cos(a),s=sin(a);p-=k;p.yz=mat2(c,s,-s,c)*p.yz;p+=k;n.yz=mat2(c,s,-s,c)*n.yz;}
      void gz(inout vec3 p,inout vec3 n,float a,vec3 k){float c=cos(a),s=sin(a);p-=k;p.xy=mat2(c,s,-s,c)*p.xy;p+=k;n.xy=mat2(c,s,-s,c)*n.xy;}
      void gy(inout vec3 p,inout vec3 n,float a){float c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;n.xz=mat2(c,-s,s,c)*n.xz;}
      void ossa(inout vec3 p,inout vec3 n){
        float seme=fract(aQ.w),sc=floor(aQ.w)*.001,f=aQ.x,v=aQ.y,o=floor(aO+.01),k=(o==3.||o==5.||o==7.||o==9.)?1.:-1.,s=sin(f)*k,c=cos(f)*k;
        if(o==1.||o>11.5){gx(p,n,.10*sin(f*2.+1.)*v+.05*sin(uTm*.8+seme*9.),vec3(0.,1.52,0.));gz(p,n,.11*sin(uTm*1.1+seme*30.),vec3(0.,1.52,0.));gy(p,n,aQ.z);}
        if(o==8.||o==9.)gx(p,n,.10+max(0.,-c)*1.15*v,vec3(0.,.5,0.));
        if(o>=6.&&o<=9.)gx(p,n,-s*.75*min(v,1.3),vec3(0.,.95,0.));
        if(o==4.||o==5.)gx(p,n,-(.30+.55*v),vec3(0.,1.08,0.));
        if(o>=2.&&o<=5.){gz(p,n,k*.10,vec3(k*.25,1.46,0.));gx(p,n,s*.8*v+.05*sin(uTm*.9+seme*20.+k),vec3(0.,1.46,0.));}
        if(o<6.||o>9.5){gx(p,n,.05+.17*v,vec3(0.,.95,0.));if(o<6.||o>11.5)gy(p,n,.12*sin(f)*v);}
        p.y+=abs(cos(f))*.045*v-.03*v+.006*sin(uTm*1.6+seme*12.);
        p*=sc;gy(p,n,aP.w);p+=aP.xyz;}`)
      .replace('#include <beginnormal_vertex>', 'vec3 pO=position,nO=normal;ossa(pO,nO);vCm=aC;vec3 objectNormal=nO;')
      .replace('#include <begin_vertex>', 'vec3 transformed=pO;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCm;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vCm.rgb*(vCm.a>.6?.2:1.);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vCm.rgb*vCm.a*(vCm.a>.6?1.1:vCm.a>.2?1.5:2.6)*${luce.toFixed(2)};`);
  };
  const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.raycast = () => { }; mesh.castShadow = false; mesh.userData.persona = true; let n = 0;   // persona: nelle stanze corrotte non ci sono (main.js)
  return {
    mesh, mat, azzera(t) { n = 0; uT.value = t; },
    metti(q) { if (n >= max) return; const i = n++ * 4; at.aP.array.set([q.x, q.y || 0, q.z, q.yaw || 0], i); at.aQ.array.set([q.fase || 0, q.corsa || 0, q.testa || 0, Math.round((q.sc || 1) * 1000) + (q.seme || 0) * .98], i); },
    invia() { geo.instanceCount = n; mesh.visible = n > 0; at.aP.needsUpdate = at.aQ.needsUpdate = true; }
  };
}

/* chi cammina da solo: la fase del passo e la testa che cerca qualcuno. q ha x, z, yaw, vel; guarda: { x, z } o null */
export function passo(q, dt, vel, guarda) {
  q.fase = (q.fase || 0) + dt * (vel > .05 ? 3.2 + vel * 2.2 : .6); q.corsa = (q.corsa || 0) + (Math.min(1, vel / 1.7) - (q.corsa || 0)) * Math.min(1, dt * 5);
  let v = 0; if (guarda) { v = Math.atan2(guarda.x - q.x, guarda.z - q.z) - q.yaw; v = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(v), Math.cos(v)))); }
  q.testa = (q.testa || 0) + (v - (q.testa || 0)) * Math.min(1, dt * 1.7);
}
