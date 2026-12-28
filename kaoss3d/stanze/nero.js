/* =========================================================
   IL NERO — tu sei una sagoma. Mani e corpo hanno questa materia sola:
   nero pieno, e sul bordo un filo di luce sottile che stacca un dito
   dall'altro. Niente lampade da calcolare: costa quasi niente.
     uLuce    quanto si vede il filo (guanto.js, mischia.js lo alzano nelle stanze buie)
     uSangue  dopo una rissa le mani sono sporche: rosso scuro, bagnato
   ========================================================= */
import * as T from 'three';
export const forteP = { value: 1 }, sangueP = { value: 0 }, inchiostroP = { value: 0 };   // inchiostro: nel cartone (cartone/tratto.js) niente volume: nero piatto, e nell'alfa il numero del dito. Il segno lo passa la penna
const FATTI = new Map();
export function nero({ ossa = false, filo = 0xcfc6bd, forza = 1, lato = T.FrontSide } = {}) {
  const k = [ossa, filo, forza, lato].join(); if (FATTI.has(k)) return FATTI.get(k);
  const m = new T.ShaderMaterial({
    side: lato, fog: false, uniforms: { uInk: inchiostroP, uLuce: forteP, uSangue: ossa ? sangueP : { value: 0 }, uFilo: { value: new T.Color(filo) }, uForza: { value: forza } },
    vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN,vV,vL;flat varying float vD;uniform float uInk;
    void main(){
      vD=.982;
      #ifdef USE_SKINNING
      vD=skinIndex.y<1.5?.910:.918+.008*floor((skinIndex.y-2.)/3.);
      #endif
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vN=transformedNormal;vV=-mvPosition.xyz;vL=position;
      if(uInk>.5)gl_Position.z=gl_Position.z*.02-.98*gl_Position.w;   // la mano non entra mai in un mobile
    }`,
    fragmentShader: `#include <common>
    varying vec3 vN,vV,vL;flat varying float vD;uniform float uInk,uLuce,uSangue,uForza;uniform vec3 uFilo;
    float hG(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float nG(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hG(i),hG(i+vec3(1,0,0)),f.x),mix(hG(i+vec3(0,1,0)),hG(i+vec3(1,1,0)),f.x),f.y),mix(mix(hG(i+vec3(0,0,1)),hG(i+vec3(1,0,1)),f.x),mix(hG(i+vec3(0,1,1)),hG(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){
      if(uInk>.5){gl_FragColor=vec4(.043,.031,.047,vD);return;}
      vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.),V=normalize(vV);float f=1.-clamp(dot(N,V),0.,1.);
      float su=.30+.70*smoothstep(-.35,.95,dot(N,vec3(-.42,.82,.39)));          // la luce arriva da in alto, un po' da sinistra
      vec3 c=vec3(.0008,.0006,.0008)+vec3(.0050,.0042,.0050)*su*su*uForza;         // il volume, appena
      c+=uFilo*(smoothstep(.58,.98,f)*su*.085+smoothstep(.86,1.,f)*.05)*uForza*(.55+.45*uLuce);
      if(uSangue>.01){float sg=smoothstep(.62-.40*uSangue,.80-.30*uSangue,nG(vL*46.)*.6+nG(vL*140.)*.4+.25*smoothstep(-.03,-.11,vL.z))*uSangue;c=mix(c,vec3(.13,.004,.004)*(.35+.9*su)+vec3(.35,.08,.06)*pow(max(0.,dot(N,normalize(V+vec3(-.42,.82,.39)))),40.),sg*.9);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  m.userData.opaco = true; FATTI.set(k, m); return m;
}
