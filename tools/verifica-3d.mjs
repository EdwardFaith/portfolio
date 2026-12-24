// Node 22+. Controlli veloci senza una GPU: le creature della piazza, la densita' dello schermo, le preferenze.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';
const root = new URL('../',import.meta.url);
const file = p => new URL(p,root);
const leggi = p => readFileSync(file(p),'utf8');
// le creature della piazza: indici dentro i vertici, file lungo il giusto
{
  const dati=readFileSync(file('kaoss3d/piazza/creature.bin')),b=dati.buffer.slice(dati.byteOffset,dati.byteOffset+dati.length),h=new DataView(b).getUint32(0,true);let o=4+h;
  for(const q of JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h)))){o+=q.n*12;const I=new Uint16Array(b,o,q.i);assert(I.every(i=>i<q.n));o+=Math.ceil(q.i*2/4)*4;console.log(q.nome,q.i/3,'triangoli')}
  assert.equal(o,b.byteLength);
}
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
