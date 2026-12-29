/* =========================================================
   LUCIDUS VESTITO — le superfici vere del labirinto, per chi ha scaricato tutto dal
   fattorino (pacco.js). Senza, il gioco resta com'era: tinte unite.
   Un'immagine sola da 512 pixel, fatta dal codice, passata sopra ai materiali che ci
   sono gia' (mai sulle luci, i vetri e gli schermi). Ogni canale e' un segno:
     r macchie larghe · g grana fine · b graffi · a scrostature
   e ogni tipo di materia le usa a modo suo:
     metallo   vernice graffiata, ruggine che esce dalle scrostature, colature
     plastica  segni di sfregamento, ditate, polvere sopra
     carta     (tutto quello che ha gia' il suo disegno) sporco, pieghe, grana
     muro      intonaco macchiato, crepe
     parete / pavimento   (sopra la vernice e i disegni che ci sono gia': lucidus-luce.js)
               intonaco che si stacca a scaglie, crepe, terra e graffi di chi ci e' passato
   Oltre al colore cambiano il rilievo e il lucido: dove e' graffiato brilla, dove e'
   arrugginito no. Si guarda la forma del pezzo, non le sue coordinate: niente stiramenti.
   ========================================================= */
import * as T from 'three';

let foglio = null;
function segni() {
  if (foglio) return foglio; const n = 512, d = new Uint8Array(n * n * 4), h = (x, y, s) => { const a = Math.imul(x * 374761393 ^ y * 668265263 ^ s * 91138233, 1274126177); return ((a ^ a >>> 15) >>> 0) / 4294967296; };
  const k = (x, y, p, s) => { x = x / n * p; y = y / n * p; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => h((i + p) % p, (j + p) % p, s); return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  /* i graffi si tirano a mano, uno per uno, e girano attorno al foglio */
  const G = new Float32Array(n * n); let s = 7; const R = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let i = 0; i < 420; i++) { let x = R() * n, y = R() * n, a = (R() < .7 ? 0 : Math.PI / 2) + (R() - .5) * (R() < .3 ? 2.4 : .5); const l = 14 + R() * R() * 190, f = .25 + R() * .75, c = (R() - .5) * .012; for (let j = 0; j < l; j++) { x += Math.cos(a); y += Math.sin(a); a += c; const o = ((Math.floor(y) % n + n) % n) * n + (Math.floor(x) % n + n) % n; G[o] = Math.max(G[o], f * Math.min(1, j / 6, (l - j) / 10)); } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4, m = k(x, y, 4, 1) * .5 + k(x, y, 9, 2) * .28 + k(x, y, 21, 3) * .22, f = k(x, y, 64, 4) * .5 + k(x, y, 128, 5) * .3 + h(x, y, 6) * .2, sc = k(x, y, 7, 7) * .45 + k(x, y, 17, 8) * .30 + k(x, y, 43, 9) * .17 + k(x, y, 96, 10) * .08;
    d[o] = 255 * m; d[o + 1] = 255 * f; d[o + 2] = 255 * Math.min(1, G[y * n + x]); d[o + 3] = 255 * sc;
  }
  foglio = new T.DataTexture(d, n, n); foglio.wrapS = foglio.wrapT = T.RepeatWrapping; foglio.minFilter = T.LinearMipmapLinearFilter; foglio.magFilter = T.LinearFilter; foglio.generateMipmaps = true; foglio.anisotropy = 8; foglio.needsUpdate = true; return foglio;
}

const TIPI = {
  metallo: `float ch=smoothstep(.545,.60,s2.a*.80+s1.r*.22),or=smoothstep(.49,.545,s2.a*.80+s1.r*.22)*(1.-ch);vec3 rug=mix(vec3(.050,.018,.008),vec3(.26,.095,.028),s3.g*s1.g*1.7);float cola=(1.-pia)*smoothstep(.50,.80,texture2D(uVe,vec2(q.x*1.7,q.y*.10)).r)*smoothstep(.35,.7,s1.r+.12);
    vec3 v=diffuseColor.rgb*(.66+.40*s1.r+.26*s3.g);v=mix(v,v*vec3(.60,.42,.30),cola*.75);v=mix(v,v*.45,or);v=mix(v,rug,ch*.92);float gr=max(s2.b,s3.b*.6)*(1.-ch);v=mix(v,v*1.7+.045,gr*.75);diffuseColor.rgb=v;veR=ch*.45+cola*.2-gr*.18+(s3.g-.5)*.16;veM=1.-ch*.85-cola*.3;veH=-ch*.9+or*.35-gr*.5+s3.g*.10+s1.g*.12*ch;`,
  plastica: `float po=pia*step(0.,Nn.y)*smoothstep(.30,.75,s1.r+.2*s2.g);float gr=max(s2.b*.8,s3.b*.5);float un=smoothstep(.52,.70,s1.a);vec3 v=diffuseColor.rgb*(.74+.30*s1.r+.18*s3.g);v=mix(v,v*vec3(.62,.55,.46),un*.6);v=mix(v,v*1.45+.030,gr*.6);v=mix(v,vec3(.20,.185,.16),po*.38);diffuseColor.rgb=v;veR=po*.35+un*.18-gr*.10+(s1.g-.5)*.22;veM=1.;veH=-gr*.45+s3.g*.12;`,
  carta: `float un=smoothstep(.50,.72,s1.a*.7+s1.r*.35);vec3 v=diffuseColor.rgb*(.80+.18*s1.r+.16*s3.g);v=mix(v,v*vec3(.60,.50,.38),un*.55);v=mix(v,v*1.25+.02,s2.b*.45);diffuseColor.rgb=v;veR=(s1.g-.5)*.20+un*.12;veM=1.;veH=s3.g*.22-s2.b*.40-un*.10;`,
  muro: `float un=smoothstep(.48,.70,s1.a*.6+s1.r*.45),ch=smoothstep(.60,.64,s1.a*.85+s2.r*.18);vec3 v=diffuseColor.rgb*(.72+.32*s1.r+.22*s3.g);v=mix(v,v*vec3(.52,.45,.36),un*.65);v=mix(v,v*1.35+vec3(.03,.028,.024),ch*.8);diffuseColor.rgb=v;veR=ch*.1+(s1.g-.5)*.1;veM=1.;veH=-ch*1.2+s3.g*.35;`,
  parete: `float sq=s1.a*.78+s2.a*.26,ch=smoothstep(.585,.600,sq),or=smoothstep(.560,.585,sq)*(1.-ch),cre=(1.-smoothstep(.0,.030,abs(s1.r-.5)*(1.4+s2.g)))*smoothstep(.42,.58,s2.r);vec3 v=diffuseColor.rgb*(.74+.24*s1.r+.26*s3.g);v=mix(v,vec3(.150,.128,.104)*(.55+.9*s3.g)*(.7+.6*s2.g),ch*.88);v*=1.-.50*or;v*=1.-.60*cre;diffuseColor.rgb=v;veR=ch*.4+(s2.g-.5)*.25;veM=1.;veH=-ch*2.2+s3.g*.45+s2.g*.35-cre*1.3;`,
  pavimento: `float un=smoothstep(.46,.72,s1.r*.75+s2.a*.30),gr=max(s2.b,s3.b*.6);vec3 v=diffuseColor.rgb*(.80+.18*s1.r+.18*s3.g);v=mix(v,v*vec3(.46,.39,.30),un*.70);v=mix(v,v*1.35+.02,gr*.45);diffuseColor.rgb=v;veR=un*.42-(1.-un)*.10+(s2.g-.5)*.18;veM=1.;veH=-gr*.45+s3.g*.14*un;`
};
const liscio = T.Material.prototype.onBeforeCompile, fatti = new WeakSet();
const tipoDi = m => m.map ? 'carta' : m.metalness >= .4 ? 'metallo' : m.roughness >= .88 ? 'muro' : 'plastica';
/* veste i materiali: L e' una lista di materiali o di gruppi. Quelli accesi, trasparenti o gia' lavorati restano come sono.
   sopra: 'parete' o 'pavimento', per i materiali che hanno gia' la loro vernice. hi false (telefoni): senza rilievo */
export function vesti(L, sopra = '', hi = true) {
  let n = 0; const uno = m => {
    if (!m || !m.isMeshStandardMaterial || fatti.has(m) || m.transparent || m.wireframe || m.emissiveMap || !sopra && m.onBeforeCompile !== liscio || m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * m.emissiveIntensity > .2) return; fatti.add(m); n++;
    const tipo = sopra || tipoDi(m), prima = m.onBeforeCompile, chiave = m.customProgramCacheKey; m.onBeforeCompile = (s, R) => {
      if (sopra) prima.call(m, s, R);   // quello che c'era gia' (la vernice, l'umido, i buchi) resta sotto
      s.uniforms.uVe = { value: segni() };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVe;').replace('#include <project_vertex>', `#include <project_vertex>
  { mat4 M=modelMatrix;vec3 so=vec3(0.);
  #ifdef USE_INSTANCING
    M=modelMatrix*instanceMatrix;${sopra ? '' : 'so=fract(instanceMatrix[3].xyz*vec3(.73,.51,.87))*3.;'}
  #endif
    vVe=${sopra ? '(M*vec4(transformed,1.)).xyz' : 'transformed*vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz))+so'}; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVe;uniform sampler2D uVe;float veR,veM,veH;')
        .replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 Nn=normalize(cross(dFdx(vVe),dFdy(vVe))),A=abs(Nn);float pia=step(.72,A.y);vec2 q=(pia>.5?vVe.xz:A.x>A.z?vVe.zy:vVe.xy);vec4 s1=texture2D(uVe,q*.31),s2=texture2D(uVe,q*.92+.37),s3=texture2D(uVe,q*2.9+.11);
    ${TIPI[tipo]} }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+veR,.06,1.);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=veM;')
        .replace('#include <normal_fragment_maps>', !hi ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
  { vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),g=cross(Y,normal),h=cross(normal,X);float de=dot(X,g),lo=smoothstep(9.,2.5,length(vViewPosition));vec3 gr=sign(de)*(dFdx(veH)*g+dFdy(veH)*h)*${sopra ? '.007' : '.0045'}*lo;normal=normalize(abs(de)*normal-gr); }`);
    };
    m.customProgramCacheKey = () => 'veste-' + tipo + (hi ? 1 : 0) + (sopra ? chiave.call(m) : ''); m.needsUpdate = true;
  };
  for (const x of L) if (x && x.isObject3D) x.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) [].concat(o.material).forEach(uno); }); else [].concat(x).forEach(uno);
  return n;
}
