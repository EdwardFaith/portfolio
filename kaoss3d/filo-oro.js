// Il Fanciullo — scenografia. Le tele sono indipendenti dall'ordine della cache del museo.
import * as T from 'three';
import { rng } from '../stanza/tex.js';

const tau = Math.PI * 2;
const disegno = (w,h,dipingi) => {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  dipingi(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;
  return t;
};
function sfuma(f,x,y,r,centro,esterno) {
  const gr=f.createRadialGradient(x,y,0,x,y,r);
  gr.addColorStop(0,centro); gr.addColorStop(1,esterno);
  f.fillStyle=gr; f.fillRect(x-r,y-r,2*r,2*r);
}
function trama(f,w,h,seed) {
  const r=rng(seed);
  for(let i=0;i<12000;i++){
    f.fillStyle=i%2?'#00000023':'#fff8cd1c';
    f.fillRect(r()*w,r()*h,1+r()*3,1);
  }
}
function stella(f,x,y,r,col) {
  f.beginPath();
  for(let i=0;i<8;i++){
    const a=i*tau/8,b=i%2?r*.24:r;
    f.lineTo(x+b*Math.cos(a),y+b*Math.sin(a)*1.25);
  }
  f.closePath(); f.fillStyle=col; f.fill();
}
function disco(f,x,y,r,col) {
  f.beginPath(); f.arc(x,y,r,0,tau); f.fillStyle=col; f.fill();
}
function piano(root,w,h,mat,x,y,z,rx=0,ry=0) {
  const o=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  o.position.set(x,y,z); o.rotation.set(rx,ry,0); root.add(o); return o;
}
function bagliore(map,colore,forza) {
  return new T.MeshBasicMaterial({map,color:colore,transparent:true,opacity:forza,depthWrite:false,blending:T.AdditiveBlending});
}
function filo(root,punti,raggio,materiale) {
  const tubo=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(punti),24,raggio,5,false),materiale);
  root.add(tubo);
}
function eclisse(f,w,h) {
  const r=rng(1411);
  const gr=f.createLinearGradient(0,0,0,h);
  ['#040713','#0b2335','#41778a','#e39268','#241621'].forEach((col,i)=>gr.addColorStop([0,.31,.52,.65,1][i],col));
  f.fillStyle=gr; f.fillRect(0,0,w,h);
  const x=w*.515,y=h*.46,R=h*.112;
  for(let i=0;i<800;i++) disco(f,r()*w,r()*h*.56,r()*1.4,'#c7e7ec9e');
  sfuma(f,x,y,R*3.1,'#ffb758fa','#ff976200');
  sfuma(f,x,y,R*1.6,'#fff4b7','#ffd39500');
  for(let i=0;i<350;i++){
    const a=r()*tau;f.strokeStyle='#ffcb8226';f.lineWidth=r()*2;
    f.beginPath();f.moveTo(x+Math.cos(a)*R,y+Math.sin(a)*R);
    const l=R*(1.02+r()**4*.45);
    f.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);f.stroke();
  }
  disco(f,x,y,R,'#fff2c9'); disco(f,x-2,y-3,R*.93,'#140f19');
  sfuma(f,x,y+R*.81,R*1.17,'#d056322e','#d0563200');
  for(let i=0;i<210;i++){
    const a=r()*w,b=h*(.47+r()*.19);
    f.save();f.translate(a,b);f.scale(1,.018+r()*.063);
    sfuma(f,0,0,20+r()*210,i%3?'#1a24364a':'#ffe6c82d','#18243900'); f.restore();
  }
  // Isole e finestre sulla linea del mare.
  for(let i=0;i<480;i++){
    const a=r()*w,b=2+r()**3*29;
    f.fillStyle='#122235';f.fillRect(a,h*.576-b,4+r()*22,b+5);
    if(i%4===0)f.fillStyle='#ffce86',f.fillRect(a+2,h*.58-b,2,2);
  }
  f.fillStyle='#0c2032';f.fillRect(0,h*.58,w,h*.42);
  for(let i=0;i<4000;i++){
    const v=r()**2,a=r()*w;
    f.fillStyle=Math.abs(a-x)<(24+v*130)*r()?'#ffc68b95':'#789baa40';
    f.fillRect(a,h*(.58+.42*v),2+r()*40,1+v*2);
  }
  trama(f,w,h,71);
}
export function teatro(landa,B,hi) {
  const r=rng(453), ombra=new T.MeshBasicMaterial({color:0x100e19});
  const lume=disegno(128,128,(f)=>sfuma(f,64,64,64,'#ffffff','#ffffff00'));
  const alba=disegno(1536,768,eclisse);
  piano(landa,96,48,new T.MeshBasicMaterial({map:alba,fog:false}),0,1.15,-46);
  // Un burattino di profilo. Le zampe si muovono a coppie mentre il mare sale.
  const gigante=new T.Group(); landa.add(gigante);
  const ventre=new T.Mesh(new T.SphereGeometry(1,16,10),ombra);
  ventre.scale.set(2.4,1.42,1.35);gigante.add(ventre);
  const arti=[];
  for(const lato of [-1,1]) for(let i=0;i<4;i++){
    const a=lato*(3+i*1.23);
    const punti=[[0,0,0],[a*.67,1+i*.36,i-2],[a,1.45+i*.36,i-2],[a*1.62,-6.8,i-1]].map(p=>new T.Vector3(...p));
    const gamba=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(punti),16,.105,5,false),ombra);
    gigante.add(gamba);arti.push(gamba);
  }
  const lampo=new T.SpriteMaterial({map:lume,color:0xff9a42,blending:T.AdditiveBlending,opacity:.48,depthWrite:false});
  const rame=new T.MeshStandardMaterial({color:0x462e1c,metalness:.43,roughness:.43});
  const ambra=new T.MeshBasicMaterial({color:new T.Color(3,1.35,.35)});
  const luci=[];
  for(const lato of [-1,1]){
    const punti=[];
    for(let i=0;i<9;i++){
      const v=i/8;
      punti.push(new T.Vector3(lato*(.74+5.9*v),3.42-Math.sin(v*Math.PI)*1.27,-4.25+v*4.85));
    }
    filo(landa,punti,.012,rame);
    for(let i=1;i<8;i++){
      const p=punti[i],altezza=.14+r()*.65;
      const nodo=new T.Group(); nodo.position.copy(p); landa.add(nodo);luci.push(nodo);
      const cavo=new T.Mesh(new T.CylinderGeometry(.009,.009,altezza,5),rame);
      cavo.position.y=-altezza/2; nodo.add(cavo);
      const lamp=new T.Mesh(new T.SphereGeometry(.052,10,8),i%4?ambra:rame);
      lamp.scale.y=1.48;lamp.position.y=-altezza;nodo.add(lamp);
      if(i%4){const alone=new T.Sprite(lampo);alone.position.copy(lamp.position);alone.scale.setScalar(.66);nodo.add(alone);}
    }
  }
  const pozza=bagliore(lume,0xff963a,.37);
  piano(landa,3.8,4.7,pozza,0,.009,-2.16,-Math.PI/2);
  const buio=new T.MeshBasicMaterial({map:lume,color:0x08050b,transparent:true,opacity:.95,depthWrite:false});
  piano(landa,1.8,1.25,buio,0,.012,-2.04,-Math.PI/2);
  const pupazzo=new T.MeshStandardMaterial({color:0xd9be8c,roughness:.95});
  B.con.traverse(o=>{if(o.isMesh)o.material=pupazzo;});
  for(const k of [-1,1]){
    const occhio=new T.Mesh(new T.SphereGeometry(.008,8,6),ombra);
    occhio.position.set(.03*k,.14,.08);B.con.add(occhio);
  }
  const nastro=new T.Mesh(new T.TorusGeometry(.056,.011,7,24),new T.MeshStandardMaterial({color:0xa62220}));
  nastro.position.set(0,.085,.023);nastro.rotation.x=Math.PI/2;B.con.add(nastro);
  B.g.scale.setScalar(1.65);
  return t=>{
    gigante.position.set(-11+Math.sin(t*.09)*6,.05+.25*Math.sin(t*1.8),-32);
    arti.forEach((g,i)=>g.rotation.z=Math.sin(t*1.8+i*2.7)*.09);
    luci.forEach((q,i)=>q.rotation.z=.068*Math.sin(t*1.2+i*.74));
    B.con.rotation.z=.055*Math.sin(t*1.9);
    const chiudi=Math.max(.08,Math.min(1,Math.abs((t%5.3)-2.5)*12));
    B.occhi[0].scale.y=B.occhi[2].scale.y=.7*chiudi;
    pozza.opacity=.36+.065*Math.sin(t*2.1);
  };
}

// Tessuti, giocattoli e intarsi condivisi da tutte le visite alla casa.
function ricamo(f,w,h) {
  const oro='#efc58a',r=rng(870);
  f.fillStyle='#193644';f.fillRect(0,0,w,h);
  f.fillStyle='#81313b';f.fillRect(22,22,w-44,h-44);
  f.strokeStyle=oro;
  for(const d of [8,19,32,63,70]){
    f.lineWidth=d===19?5:2;f.strokeRect(d,d,w-2*d,h-2*d);
  }
  for(let i=48;i<w-32;i+=26){
    for(const j of [48,h-48]){stella(f,i,j,11,oro);stella(f,j,i,11,oro);}
  }
  for(let i=0;i<110;i++) stella(f,82+r()*(w-164),82+r()*(h-164),2+r()*8,'#e6aa76');
  f.translate(w/2,h/2);
  for(let i=0;i<16;i++){
    f.rotate(tau/16);f.beginPath();f.moveTo(-25,0);f.lineTo(0,i%2?124:169);
    f.lineTo(25,0);f.fillStyle='#214357';f.fill();f.stroke();
  }
  disco(f,0,0,62,oro);disco(f,0,0,55,'#1b2c40');
  disco(f,0,0,39,oro);disco(f,13,-8,34,'#1b2c40');stella(f,19,-6,16,oro);
  f.resetTransform();trama(f,w,h,4);
}
function venatura(f,w,h) {
  const r=rng(471);f.fillStyle='#a56339';f.fillRect(0,0,w,h);
  for(let i=0;i<720;i++){
    const y=r()*h;f.beginPath();
    for(let x=0;x<=w;x+=4)f.lineTo(x,y+5*Math.sin(x*.022+y*.09)+14*Math.exp(-((x-310)**2+(y-260)**2)/4300));
    f.strokeStyle=i%4?'#37140f39':'#ffd89a45';f.lineWidth=r()*3;f.stroke();
  }
  for(let y=0;y<h;y+=128){f.fillStyle='#2d180fcc';f.fillRect(0,y,w,4);f.fillStyle='#ffdb9988';f.fillRect(0,y+4,w,3);}
  trama(f,w,h,556);
}
function notte(f,w,h) {
  const r=rng(174),g=f.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#0b1638');g.addColorStop(.8,'#54adbe');g.addColorStop(1,'#eeddb7');f.fillStyle=g;f.fillRect(0,0,w,h);
  sfuma(f,132,126,185,'#deffffdd','#5fbfff00');disco(f,132,126,54,'#e8ffff');
  for(let i=0;i<120;i++)stella(f,r()*w,r()*h,r()*4,'#fffae6');
  for(let i=0;i<32;i++){
    const x=r()*w,y=h-r()*152;
    for(let j=0;j<5;j++){
      f.fillStyle='#102236';f.beginPath();f.moveTo(x,y+j*25);f.lineTo(x-15-j*6,y+58+j*25);f.lineTo(x+15+j*6,y+58+j*25);f.fill();
    }
  }
  trama(f,w,h,147);
}
function festone(f,w,h) {
  f.scale(w/1536,h/384);
  const y=x=>22+198*Math.sin(x*Math.PI/1536);
  f.strokeStyle='#402825';f.lineWidth=5;f.beginPath();
  for(let x=0;x<=1536;x+=8)f.lineTo(x,y(x));f.stroke();
  for(let i=1;i<20;i++){
    const x=i*76.8,b=y(x);
    f.save();f.translate(x,b);f.rotate(Math.atan((y(x+2)-y(x-2))/4));
    f.fillStyle=['#a13632','#215466','#d09135'][i%3];f.strokeStyle='#f9cd87';f.lineWidth=2;
    f.beginPath();f.moveTo(-31,0);f.lineTo(0,94);f.lineTo(31,0);f.closePath();f.fill();f.stroke();
    stella(f,0,29,14,'#ffe3b2');f.restore();
    const u=x-38,v=y(u);
    sfuma(f,u,v,38,'#ffb92cbb','#ff853000');disco(f,u,v,6,'#fffada');
  }
}
export function scenografia(M,hi) {
  const legno=disegno(512,512,venatura),tessuto=disegno(512,512,ricamo);
  for(const [k,c] of Object.entries({legno:0xffddbc,armadio:0xc39a8b,piano:0xc79076,mobile:0xffefd6,anta:0xfff9ce})){
    M[k].map=legno;M[k].color.setHex(c);
  }
  for(const k of ['tappeto','coperta','tappetino']){M[k].map=tessuto;M[k].color.setHex(0xffffff);}
  M.stoffa.color.setHex(0x235264);M.stoffaB.color.setHex(0x457786);
  const giocattolo=(map)=>new T.MeshStandardMaterial({map,roughness:.6});
  M.maniglia=new T.MeshStandardMaterial({color:0xe6b574,metalness:.45,roughness:.36});
  for(let i=0;i<5;i++){
    const map=disegno(256,192,(f,w,h)=>{
      const r=rng(273+i);
      f.fillStyle='#dbc59f';f.fillRect(0,0,w,h);
      f.fillStyle=['#354762','#335655','#623341','#2f4562','#446474'][i];f.fillRect(11,11,234,170);
      for(let j=0;j<20;j++)stella(f,22+r()*210,22+r()*130,2+r()*6,'#ebc48e');
      disco(f,128,85,51,'#ffc177');
      if(i%2) disco(f,147,69,44,'#1d3344');
      for(let j=0;j<12;j++){
        const x=12+j*19;
        f.fillStyle='#172334';f.beginPath();f.moveTo(x,181);f.lineTo(x+10,100+r()*60);f.lineTo(x+23,181);f.fill();
      }
      trama(f,w,h,204+i);
    });
    M['disegno'+i]=new T.MeshBasicMaterial({map});
  }
  [...'CASA'].forEach((lettera,i)=>{
    M['cubo'+i]=giocattolo(disegno(256,256,(f,w,h)=>{
      f.fillStyle=['#b94642','#2a6987','#30877b','#d78c37'][i];f.fillRect(0,0,w,h);
      f.lineWidth=18;f.strokeStyle='#f2d5a2';f.strokeRect(9,9,238,238);
      f.lineWidth=3;f.strokeRect(26,26,204,204);f.fillStyle='#ffe9bc';f.font='bold 176px Georgia,serif';f.textAlign='center';f.fillText(lettera,128,187);
      trama(f,w,h,i+32);
    }));
  });
  M.palla=giocattolo(disegno(512,256,(f,w,h)=>{
    for(let i=0;i<8;i++){f.fillStyle=['#b33133','#f6d897','#247588','#eaa544'][i%4];f.fillRect(i*64,0,64,h);}
    for(const y of [0,222]){f.fillStyle='#fff0ce';f.fillRect(0,y,w,34);}
    trama(f,w,h,328);
  }));
  const cielo=new T.MeshBasicMaterial({map:disegno(512,512,notte)});
  const bandiere=new T.MeshBasicMaterial({map:disegno(hi?1536:1024,hi?384:256,festone),transparent:true,side:T.DoubleSide,depthWrite:false});
  const lume=disegno(128,128,f=>sfuma(f,64,64,64,'#ffffff','#ffffff00'));
  const polvere=new T.PointsMaterial({map:lume,color:0xffce73,size:.15,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const buio=new T.MeshBasicMaterial({map:lume,color:0x06030b,transparent:true,depthWrite:false,opacity:.91});
  const raggio=bagliore(disegno(256,256,f=>{
    f.filter='blur(5px)';f.fillStyle='#ffffff';f.transform(.8,.19,0,.8,23,0);
    for(const x of [12,136])for(const y of [12,136])f.fillRect(x,y,108,108);
  }),0x6bbaff,.21);
  const brace=bagliore(lume,0xff6824,.5);
  const scintilla=new T.SpriteMaterial({map:lume,color:0xffac37,transparent:true,opacity:.46,depthWrite:false,blending:T.AdditiveBlending});
  return (root,tipo,col,tx,gemme)=>{
    for(const gemma of gemme){
      const bag=new T.Sprite(scintilla);bag.scale.set(1.7,1.1,1);gemma.add(bag);
    }
    const z=tipo==='salotto'?-6:2;
    const luce=new T.PointLight(0x81ccff,75,32,1.24);luce.position.set(-10,6,z);root.add(luce);
    if(tipo!=='bagno'){
      piano(root,7.6,8.6,cielo,-14.475,8.5,z,0,Math.PI/2);
      piano(root,16,10,raggio,-6,.075,z+2,-Math.PI/2);
    }
    let drappo;
    if(tipo==='camera'||tipo==='salotto')drappo=piano(root,30,7.5,bandiere,0,8.45,-1);
    for(const c of col) piano(root,c.w*1.65+1,c.d*1.65+1,buio,c.x,.069,c.z,-Math.PI/2);
    piano(root,4,5,brace,tx,.023,-16,-Math.PI/2);
    const r=rng(68),geo=new T.BufferGeometry(),p=[];
    for(let i=0;i<(hi?380:148);i++) p.push(r()*28-14,r()*10+.6,r()*30-15);
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    const punti=new T.Points(geo,polvere);root.add(punti);
    return t=>{
      punti.position.set(Math.sin(t*.4)*.5,Math.cos(t*.53)*.32,Math.sin(t*.22)*.5);
      if(drappo) drappo.rotation.x=.034*Math.sin(t*1.7);
      brace.opacity=.49+.09*Math.sin(t*3);
    };
  };
}
