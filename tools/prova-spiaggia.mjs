/* prova-spiaggia.mjs [partite] : quanto e' difficile la Spiaggia Onirica?
   Un giocatore finto gioca ogni tavolo tante volte, con i riflessi pronti (.22 s), normali (.35) e lenti (.5), e sbaglia un po' la mira.
   L'equilibrio di adesso: pronti 100%, normali 90-95%, lenti 50-60%. Se i lenti scendono sotto il 40% e' troppo difficile, se salgono sopra
   l'80% e' troppo facile. I numeri da toccare stanno in cima a spiaggia/arena.js (KINDS, TU, PASSO, AFFONDI, BRANCHI). */
import fs from 'fs'; import vm from 'vm';
const N=+process.argv[2]||40, chi=['nuovo'];
function mondo(R){ const w={Math,Date,console,document:{createElement:()=>({getContext:()=>null})}}; w.window=w; vm.createContext(w); for(const f of ['powers','beach','figure','arena']) vm.runInContext(fs.readFileSync(R+'/spiaggia/'+f+'.js','utf8'),w); return w.SPIAGGIA; }
const V={nuovo:mondo(new URL('..',import.meta.url).pathname)};
function gioca(SP,id,re,umano,passo){ const A=SP.Arena.create(id),P=SP.Powers.create(); const ord=['time','warp','love','shield']; if(id==='infinito') ord.forEach(q=>P.unlock(q)); else P.unlock(id); let dt=1/60,t=0,react=0,inp={},ptr={inside:true,x:0,y:0},preso={};
  while(t<(id==='infinito'?900:220)){ t+=dt; P.update(dt); const p=A.player; react-=dt; const h0=p.hp;
    if(react<=0){ react=re*(.7+Math.random()*.6); let best=1e9,b=null,fx=0,fy=0,n=0,peric=false; for(const e of A.enemies){ const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1; if(d<best){best=d;b=e;} if(d<150){ fx+=dx/d*(150-d); fy+=dy/d*(150-d); if(d<90) n++; } if((e.mira>0||e.prep>0||e.affondo>0||e.dashing>0)&&d<230) peric=true; }
      const lontano=b&&best>150&&!peric; if(lontano&&umano){ fx=(b.x-p.x); fy=(b.y-p.y); } else { fx+=(800-p.x)*.12; fy+=(660-p.y)*.2; }
      const tol=8; inp={left:fx<-tol,right:fx>tol,up:fy<-tol,down:fy>tol,pointer:ptr}; if(b){const er=umano?26:0; ptr.x=b.x+(Math.random()-.5)*er*2;ptr.y=b.y-34+(Math.random()-.5)*er*2; A._m=best<115+b.k.r;} else A._m=false;
      if((n>=3||peric&&Math.random()<.55)&&A.scatta) A.scatta(inp); if(n>=3||A.boss||p.hp<=2) (id==='infinito'?ord:[id]).forEach(q=>{ if(!P.isFrozen()&&!P.isCharmed()&&!P.isShielded()) P.use(q); }); }
    if(A._m) A.attack(ptr,P); let near=null,nd=1e9; const r=A.update(dt,inp,P); if(p.hp<h0){ for(const e of A.enemies){const d=Math.hypot(e.x-p.x,e.y-p.y); if(d<nd){nd=d;near=e.k.sigla||e.kind;}} preso[near]=(preso[near]||0)+h0-p.hp; } if(r) return {r,t,hp:p.hp,k:A.kills,t0:A.t,w:A.wave,preso}; } return {r:'tempo',t,hp:A.player.hp,k:A.kills,t0:A.t,w:A.wave,preso}; }
for(const v of chi) for(const re of [.22,.35,.5]) { const o=[]; for(const id of ['time','warp','love','shield','infinito']){ let w=0,T=0,H=0,O=0,PR={}; for(let i=0;i<N;i++){ const r=gioca(V[v],id,re,true); if(r.r==='won'){w++;H+=r.hp;} T+=r.t; O+=r.w; for(const k in r.preso) PR[k]=(PR[k]||0)+r.preso[k]; } o.push(id==='infinito'?`ondata ${(O/N).toFixed(1)}`:`${id} ${Math.round(w/N*100)}% ${(T/N).toFixed(0)}s ♥${w?(H/w).toFixed(1):'-'}`+(process.argv[3]?' '+JSON.stringify(PR):'')); } console.log('riflessi',re,' ',o.join('  |  ')); }
