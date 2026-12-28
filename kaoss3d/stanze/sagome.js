// Mesh indicizzate condivise. Unita' in metri, palmo destro rivolto verso -Y.
import * as T from 'three';
const v=(...a)=>new T.Vector3(...a), tau=2*Math.PI;
function disegno(skin=false){
 const positions=[], colors=[], ids=[], weights=[], types=[], indices=[], am=[];
 function tube(rows,n,tint,kind,transform=null){
   const start=positions.length/3, base=new T.Color(tint);
   rows.forEach(([x,y,z,rx,ry,b=0,c=b,w=0,light=1],i)=>{
     for(let j=0;j<n;j++){
       const a=tau*j/n, X=Math.cos(a), Y=Math.sin(a);
       const p=v(x+rx*X,y+ry*Y,z);
       if(transform)transform(p,i,a);
       positions.push(p.x,p.y,p.z);
       if(skin){
         colors.push(base.r*light,base.g*light,base.b*light);
         ids.push(b,c,0,0); weights.push(1-w,w,0,0); types.push(kind);
       }else am.push(kind,light);
       if(i){
         const u=start+(i-1)*n+j,k=start+(i-1)*n+(j+1)%n;
         indices.push(u,u+n,k,k,u+n,k+n);
       }
     }
   });
   const last=start+(rows.length-1)*n;
   for(let j=1;j<n-1;j++)indices.push(start,start+j,start+j+1,last,last+j+1,last+j);
 }
 function oval(x,y,z,rx,ry,rz,kind,tilt=0,roll=0,n=10){
   const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,0,roll)), at=v(x,y,z);
   const rows=[];
   for(let i=0;i<=6;i++){
     const a=.04+(Math.PI-.08)*i/6;
     rows.push([0,0,rz*Math.cos(a),rx*Math.sin(a),ry*Math.sin(a),0,0,0,.7+.3*Math.sin(a)]);
   }
   tube(rows,n,0,kind,p=>p.applyQuaternion(q).add(at));
 }
 function finish(){
   const G=new T.BufferGeometry(), add=(key,a,n)=>G.setAttribute(key,new T.Float32BufferAttribute(a,n));
   add('position',positions,3); G.setIndex(indices); G.computeVertexNormals();
   if(skin){
     add('color',colors,3); add('tipo',types,1);
     G.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4)); add('skinWeight',weights,4);
   }else add('aM',am,2);
   G.computeBoundingSphere(); return G;
 }
 return {tube,oval,finish};
}
let hand;
export function braccio(){
 if(hand)return hand;
 const {tube,finish}=disegno(true), carn=0xc28b6e;
 const dito=(x,y,z,a,b,c,r)=>({k:[x,y,z],l:[a,b,c],y:0,r});
 const dita=[dito(-.029,0,-.083,.038,.023,.018,.0102),dito(-.009,.002,-.087,.041,.026,.019,.0104),
             dito(.011,.001,-.082,.038,.024,.018,.0096),dito(.029,-.002,-.073,.031,.019,.016,.0085)];
 // Manica scura, orlo doppio, fasciatura e raccordo morbido con il polso
 const cerchi=arr=>arr.map(([z,r,k=1])=>[0,0,z,r,.89*r,0,0,0,k]);
 tube(cerchi([[.36,.059],[.235,.06],[.173,.05],[.144,.053,.68],[.129,.047],[.092,.043],[.069,.041,.55]]),12,0x443335,0);
 tube(cerchi([[.105,.046,.64],[.102,.047],[.072,.043],[.065,.044,.78],[.062,.044],[.056,.039,.6]]),12,0x633f36,0);
 for(let i=0;i<3;i++){
   const h=.077-i*.019, r=.038-i*.002;
   tube(cerchi([[h,r,.6],[h-.004,r],[h-.022,r-.002]]),12,0xd3be97,.32,(p,j,t)=>p.z+=.004*Math.sin(t+i));
 }
 tube([[0,0,.051,.030,.023],[0,0,.02,.031,.024,0,1,.09],[0,0,0,.03,.021,0,1,.48],
       [0,0,-.019,.034,.021,0,1,.9],[-.002,-.002,-.04,.041,.023,1],[0,0,-.063,.041,.020,1],
       [-.002,0,-.079,.037,.014,1],[-.01,0,-.088,.023,.009,1]],14,carn,.72);
 function finger(P,q,r,id,parent){
   const R=[];
   for(let j=0;j<3;j++){
     const bone=id+j, next=bone+(j<2?1:0), prev=j?bone-1:parent;
     const at=(t,s,l,a=bone,b=a,w=0)=>{
       const p=P[j].clone().lerp(P[j+1],t);
       R.push([p.x,p.y,p.z,s*r,s*r*1.04,a,b,w,l]);
     };
     at(0,1-j*.07,.78,prev,bone,.55);
     at(.25,1.02-j*.07,1);
     at(.74,.91-j*.06,.95);
     if(j===2){at(.94,.56,.91);at(1,.17,.8);}
     else at(.94,.97-j*.06,.89,bone,next,.24);
   }
   const C=R.map(row=>v(...row.slice(0,3)));
   tube(R,8,carn,.72,(p,i)=>p.sub(C[i]).applyQuaternion(q).add(C[i]));
   const t=P[2].clone().lerp(P[3],.53);
   tube([[0,.69*r,.64*r,.32*r,.11*r,id+2],[0,.78*r,0,.56*r,.095*r,id+2],[0,.70*r,-.5*r,.45*r,.075*r,id+2]],7,0xdba48a,.99,p=>p.applyQuaternion(q).add(t));
 }
 dita.forEach((D,i)=>{
   const p=[v(...D.k)];
   D.l.forEach(l=>p.push(p[p.length-1].clone().add(v(0,0,-l))));
   finger(p,new T.Quaternion(),D.r,5+i*3,1);
 });
 const P=[v(-.018,-.004,-.016)], z=v(.64,.53,.56).normalize(), x=v().crossVectors(v(-1,.35,0),z).normalize(), y=v().crossVectors(z,x);
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
 for(const l of [.034,.026,.022]) P.push(P[P.length-1].clone().addScaledVector(z,-l));
 finger(P,q,.013,2,1);
 const pollice={p:P.map(p=>p.toArray()),su:[y.toArray(),y.toArray(),y.toArray()]};
 return hand={G:finish(),Q:{dita,pollice,piega:[0,0,0]}};
}

let figura;
export function bambino(){
 if(figura)return figura;
 const B=disegno(), H=disegno(), R=disegno();
 // Camicia da notte: sezione ellittica, orlo irregolare e pieghe longitudinali.
 const profilo=[[.98,.061,.061],[.927,.082,.070],[.894,.163,.085],[.811,.171,.112],[.698,.144,.101],[.54,.168,.126],[.34,.213,.156],[.31,.217,.158]];
 B.tube(profilo.map(([h,a,b])=>[0,0,-h,a,b]),36,0,1,(p,i,t)=>{
    const f=i/7, k=1+f*(.041*Math.sin(10*t+.28*i)+.023*Math.cos(17*t));
    p.x*=k; p.y*=k; p.z+=f*f*(.012*Math.cos(4*t)+.006*Math.sin(9*t)); p.applyAxisAngle(v(1,0,0),Math.PI/2);
 });
 for(const s of [-1,1]){
    B.oval(s*.081,.25,0,.052,.218,.048,1,.04,s*.035);
    B.oval(s*.085,.054,.042,.063,.052,.122,1);
    B.oval(s*.171,.78,.045,.066,.148,.073,1,-.38,s*.12);
    B.oval(s*.135,.703,.147,.058,.066,.132,1,-.14,s*.65);
    B.oval(s*.087,.711,.223,.045,.046,.069,1,.1,s*.31);
    H.oval(s*.122,.103,.005,.021,.036,.023,1);
    R.oval(s*.031,.153,-.004,.022,.097,.019,1,.15,-s*.2);
    R.oval(s*.055,.006,.02,.025,.060,.025,1,.21,s*.18);
    R.oval(s*.035,-.068,.021,.033,.036,.05,1);
    R.oval(s*.026,.084,.048,.009,.009,.008,3,0,0,7);
 }
 H.oval(0,.110,0,.123,.150,.107,1,0,0,20);
 H.oval(0,.022,0,.055,.078,.051,1);
 H.oval(0,.165,-.019,.136,.123,.128,2,0,0,18);
 for(let i=0;i<22;i++){
    const t=tau*i/22,h=.075+.022*Math.sin(7*t)+.023*(1-Math.cos(t));
    H.oval(.115*Math.sin(t),.189-.017*Math.sin(9*t),.096*Math.cos(t),.037,h,.039,2,.19*Math.cos(t),-.19*Math.sin(t)+.15,7);
 }
 R.oval(0,0,0,.059,.085,.055,1);
 R.oval(0,.081,0,.069,.061,.062,1);
 R.oval(0,.066,.059,.010,.008,.008,3);
 R.oval(0,.035,.01,.062,.012,.055,4);
 return figura={corpo:B.finish(),testa:H.finish(),coniglio:R.finish()};
}
