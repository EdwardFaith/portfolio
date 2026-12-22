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

export function pianta(col,preferita){
  const libero=(x,z,m=.42)=>Math.abs(x)<=14.5&&Math.abs(z)<=16.5&&!col.some(c=>Math.abs(x-c.x)<c.w*.5+m&&Math.abs(z-c.z)<c.d*.5+m);
  const linea=(x,z,u,v,m=.07)=>{
    const n=Math.ceil(Math.hypot(u-x,v-z)/.2);
    for(let i=1;i<n;i++)if(!libero(x+(u-x)*i/n,z+(v-z)*i/n,m))return false;
    return true;
  };
  // Griglia da mezzo metro. Solo passi ortogonali, senza tagliare gli spigoli.
  const passo=59, N=passo*67, x=i=>(i%passo-29)*.5,z=i=>(Math.floor(i/passo)-33)*.5;
  const indice=(a,b)=>Math.round(a*2)+29+passo*(Math.round(b*2)+33);
  const visita=origine=>{
    const prec=new Int32Array(N).fill(-1), coda=[origine];
    prec[origine]=origine;
    for(let k=0;k<coda.length;k++){
      const i=coda[k];
      for(const j of [i-passo,i+1,i-1,i+passo]){
        if(j<0||j>=N||prec[j]!==-1||Math.abs(x(i)-x(j))>1||!libero(x(j),z(j),.55))continue;
        prec[j]=i;coda.push(j);
      }
    }
    return {prec,coda};
  };
  const inizio=indice(0,14.5),{coda,prec}=visita(inizio);
  const uscite=coda.filter(i=>z(i)===-16&&Math.abs(x(i))<=13.5&&libero(x(i),-15.5,1.05)&&linea(x(i),-16,x(i),-13.5,.85));
  uscite.sort((a,b)=>Math.abs(x(a)-preferita)-Math.abs(x(b)-preferita));
  if(!uscite.length||!libero(0,14.5))throw Error('Percorso della casa interrotto');
  const fine=uscite[0], strada=[];
  for(let i=fine;i!==inizio;i=prec[i])strada.unshift([x(i),z(i)]);
  const verso=visita(fine).prec;
  function direzione(a,b){
    let i=indice(a,b);
    if(verso[i]<0){
      let dist=Infinity;
      for(const j of coda){const d=(a-x(j))**2+(b-z(j))**2;if(d<dist&&linea(a,b,x(j),z(j),.29)){i=j;dist=d}}
    }
    if(verso[i]<0)return [x(fine),-16];
    for(let k=0;k<11&&i!==fine;k++){
      const j=verso[i];if(!linea(a,b,x(j),z(j),.36))break;i=j;
    }
    return [x(i),z(i)];
  }
  return {strada,tx:x(fine),libero,linea,direzione};
}
