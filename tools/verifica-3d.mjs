// Node 22.15+. Carica i GLB con lo stesso decoder del sito, senza una GPU.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';
const root = new URL('../',import.meta.url);
const file = p => new URL(p,root);
const leggi = p => readFileSync(file(p),'utf8');
const map = JSON.parse(leggi('radio-kaoss.html').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
registerHooks({resolve(id,ctx,next) {
  if (id==='three') return next(file(map.three).href,ctx);
  if (id.startsWith('three/addons/')) return next(file(id.replace('three/addons/',map['three/addons/'])).href,ctx);
  return next(id,ctx);
}});
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const dir='kaoss3d/hangar/';
for(const nome of readdirSync(file(dir)).filter(n=>n.endsWith('.glb'))){
  const dati=readFileSync(file(dir+nome));
  const {scene}=await loader.parseAsync(dati.buffer.slice(dati.byteOffset,dati.byteOffset+dati.length),'');
  let mesh=0;
  scene.traverse(n=>{if(n.isMesh){assert(n.geometry.attributes.position.count>0);mesh++}});
  assert(mesh>0);console.log(nome,mesh,'mesh');
}
let prima=0,dopo=0;
for(const nome of readdirSync(file(dir+'mobile/'),{recursive:true}).filter(n=>n.endsWith('.webp'))){
  prima+=statSync(file(dir+nome)).size;
  dopo+=statSync(file(dir+'mobile/'+nome)).size;
}
assert(dopo>0 && dopo<prima);
console.log('Texture sostituite (byte)',prima,dopo);
const main=leggi('kaoss3d/main.js');
const misura=main.slice(main.indexOf('function densita()'),main.indexOf('Q.ppm ='));
for(const [innerWidth,innerHeight,mobile,risparmio,max] of [[390,844,true,false,900000],[844,390,true,false,900000],[1920,1080,false,false,2400000],[3840,2160,false,false,2400000],[1280,720,false,true,550000]]){
  const d=runInNewContext(misura+';densita()',{innerWidth,innerHeight,devicePixelRatio:3,mobile,risparmio,leggero:mobile||risparmio});
  assert(d>0 && innerWidth*innerHeight*d*d<=max+1);
}
for (const valore of [null,'si','scaduto','errore']) {
  const window={}, metas=[];
  const document={currentScript:{src:'https://example.org/preferenze.js',hasAttribute:()=>true},createElement:()=>({}),head:{append:x=>metas.push(x)},addEventListener(){}};
  const quando=valore==='scaduto'?0:Date.now();
  const localStorage={getItem(){if(valore==='errore')throw Error();return valore&&JSON.stringify({youtube:true,telecomando:true,immagini:true,quando})}};
  runInNewContext(leggi('preferenze.js'),{window,document,URL,localStorage,addEventListener(){}});
  assert.equal(window.videoEsterni,valore==='si');
  assert.equal(metas.length,valore==='si'?0:1);
}
// la carta di Lucidus e' finta: nei campi non si deve poter scrivere
assert.equal(leggi('lucidus/index.html').match(/id="card-(number|name|expiry|cvc)" readonly/g).length,4);
console.log('OK');
