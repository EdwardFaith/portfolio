import * as T from 'three';

// Ingombri prima della fusione per materiale, nello spazio locale della casa.
export function ingombri(gruppo){
  gruppo.updateMatrixWorld(true);
  const lista=[], b=new T.Box3();
  gruppo.traverse(o=>{
    if(!o.isMesh)return;
    const geo=o.geometry;
    if(!geo.boundingBox)geo.computeBoundingBox();
    b.copy(geo.boundingBox).applyMatrix4(o.matrixWorld);
    if(b.max.y<.2||b.min.y>1.92||b.min.y< -4)return;
    if(o.userData.matita){
      // Segui la diagonale invece di chiudere tutto il rettangolo.
      for(let d=-6;d<=7.6;d+=.4)lista.push({x:o.position.x+Math.sin(.6)*d,z:o.position.z+Math.cos(.6)*d,w:.91,d:.91});
      return;
    }
    lista.push({x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,w:b.max.x-b.min.x,d:b.max.z-b.min.z});
  });
  return lista;
}

/* LA PIANTA DI UNA STANZA: dove si passa, dov'e' l'uscita, dove sono i buchi finti.
   L'uscita puo' stare su tutti e quattro i muri: si sceglie fra i punti dove si arriva
   davvero a piedi, e piu' «quanto» e' alto piu' la strada per arrivarci e' lunga.
   uscita, finte[i] = { x, z: sul muro · ry: da che parte guarda · dx, dz: verso la stanza · ax, az: dove ti fermi davanti } */
const passo=59, N=passo*67, X=i=>(i%passo-29)*.5, Z=i=>(Math.floor(i/passo)-33)*.5;
const indice=(a,b)=>Math.max(0,Math.min(58,Math.round(a*2)+29))+passo*Math.max(0,Math.min(66,Math.round(b*2)+33));
export const liberoIn=col=>(x,z,m=.42)=>Math.abs(x)<=14.5&&Math.abs(z)<=16.5&&!col.some(c=>Math.abs(x-c.x)<c.w*.5+m&&Math.abs(z-c.z)<c.d*.5+m);
export function visita(libero,origine){
  const prec=new Int32Array(N).fill(-1), dist=new Int16Array(N).fill(-1), coda=[origine];
  prec[origine]=origine;dist[origine]=0;
  for(let k=0;k<coda.length;k++){
    const i=coda[k];
    // Solo passi ortogonali, senza tagliare gli spigoli.
    for(const j of [i-passo,i+1,i-1,i+passo]){
      if(j<0||j>=N||prec[j]!==-1||Math.abs(X(i)-X(j))>1||!libero(X(j),Z(j),.55))continue;
      prec[j]=i;dist[j]=dist[i]+1;coda.push(j);
    }
  }
  return {prec,coda,dist};
}
export const partenza=indice(0,14.5);

export function pianta(col,{quanto=.7,finte=0,vieta=()=>false,r=Math.random}={}){
  const libero=liberoIn(col);
  const linea=(x,z,u,v,m=.07)=>{
    const n=Math.ceil(Math.hypot(u-x,v-z)/.2);
    for(let i=1;i<n;i++)if(!libero(x+(u-x)*i/n,z+(v-z)*i/n,m))return false;
    return true;
  };
  if(!libero(0,14.5))throw Error('Percorso della casa interrotto');
  const {coda,prec,dist}=visita(libero,partenza);
  // i muri: [asse fisso, valore sulla griglia, muro, da che parte guarda, dx, dz]
  const buchi=[];
  for(const [lato,g,muro,ry,dx,dz] of [[0,-16,-17,0,0,1],[0,16,17,Math.PI,0,-1],[1,-14,-15,Math.PI/2,1,0],[1,14,15,-Math.PI/2,-1,0]])
    for(let u=-(lato?14.5:12.5);u<=(lato?14.5:12.5);u+=.5){
      const x=lato?g:u,z=lato?u:g,i=indice(x,z);
      if(prec[i]<0||(lato===0&&g>0&&Math.abs(u)<6)||(lato===1&&u>11)||vieta(lato?muro:u,lato?u:muro))continue;
      if(!libero(x+dx*.5,z+dz*.5,1.05)||!linea(x,z,x+dx*2.5,z+dz*2.5,.85))continue;
      buchi.push({x:lato?muro:u,z:lato?u:muro,ry,dx,dz,ax:x,az:z,i,d:dist[i]});
    }
  if(!buchi.length)throw Error('Percorso della casa interrotto');
  const lontano=buchi.reduce((m,b)=>Math.max(m,b.d),0), buoni=buchi.filter(b=>b.d>=lontano*quanto&&b.d<=lontano*Math.min(1,quanto+.35));
  const uscita=(buoni.length?buoni:buchi)[Math.floor(r()*(buoni.length||buchi.length))], messe=[];
  for(let k=0;k<400&&messe.length<finte;k++){
    const b=buchi[Math.floor(r()*buchi.length)];
    if([uscita,...messe].every(q=>Math.hypot(q.x-b.x,q.z-b.z)>5.5)&&b.d>12)messe.push(b);
  }
  const fine=uscita.i, strada=[];
  for(let i=fine;i!==partenza;i=prec[i])strada.unshift([X(i),Z(i)]);
  const V=visita(libero,fine), verso=V.prec;
  const cella=(a,b)=>{
    const i=indice(a,b);if(verso[i]>=0)return i;
    let m=-1,md=Infinity;
    for(const j of V.coda){const d=(a-X(j))**2+(b-Z(j))**2;if(d<md&&linea(a,b,X(j),Z(j),.29)){m=j;md=d}}
    return m;
  };
  function direzione(a,b){
    let i=cella(a,b);
    if(i<0)return [X(fine),Z(fine)];
    for(let k=0;k<11&&i!==fine;k++){
      const j=verso[i];if(!linea(a,b,X(j),Z(j),.36))break;i=j;
    }
    return [X(i),Z(i)];
  }
  /* quanti passi mancano all'uscita, a piedi */
  const mancano=(a,b)=>{const i=cella(a,b);return i<0?99:V.dist[i]*.5};
  /* i vicoli ciechi: i punti piu' lontani dalla strada giusta */
  const vicoli=()=>coda.filter(i=>libero(X(i),Z(i),.8)&&strada.every(([a,b])=>Math.hypot(a-X(i),b-Z(i))>4)).map(i=>[X(i),Z(i)]);
  return {strada,uscita,finte:messe,libero,linea,direzione,mancano,vicoli};
}
