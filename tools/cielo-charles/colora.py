# 2 · I COLORI: dagli strati di fotografa.cjs alle due immagini di kaoss3d/piazza (charles.webp e charles-rilievo.webp).
# La pelle diventa osso, il rosso sangue, il blu petrolio; i buchi della scansione si riempiono; i bulbi restano verdi (li disegna cielo.js).
# Alla fine scrive dove stanno i due occhi (x, y, larghezza, altezza): sono OC1 e OC2 in piazza/cielo.js.
# python3 tools/cielo-charles/colora.py CARTELLA   (servono numpy e opencv-python-headless)
import sys
import numpy as np, cv2
D=(sys.argv[1] if len(sys.argv)>1 else '.').rstrip('/')+'/'; I=lambda n: cv2.imread(D+n+'.png')[:,:,:3]
W,H=768,896
c=[I('c%d'%i) for i in range(4)]; m=[(lambda q: np.clip(q[:,:,1].astype(int)-np.maximum(q[:,:,0],q[:,:,2]),0,255).astype(np.uint8))(I('m%d'%i)) for i in range(4)]; m=[np.where(x>90,255,0).astype(np.uint8) for x in m]; m=[cv2.GaussianBlur(x,(0,0),1.) for x in m]; n=I('n'); d=I('d')[:,:,0]
sil=(d>4).astype(np.uint8)
# i buchi della scansione: si trovano (salti di profondita', puntini) e si riempiono
pieno=cv2.morphologyEx(sil,cv2.MORPH_CLOSE,np.ones((25,25),np.uint8)); dm=cv2.medianBlur(d,21); buchi=((dm.astype(int)-d>7)|((sil==0)&(pieno==1)))
g=cv2.cvtColor(c[0],cv2.COLOR_BGR2GRAY).astype(int); gm=cv2.medianBlur(c[0],13); gmg=cv2.cvtColor(gm,cv2.COLOR_BGR2GRAY).astype(int)
zona=np.zeros_like(sil); zona[60:300]=1; yy,xx=np.mgrid[0:H*2,0:W*2][:, :c[0].shape[0], :c[0].shape[1]]
capelli=((np.abs(g-gmg)>26)&(yy<250))      # i triangoli mancanti fra i capelli
bu=cv2.dilate(((buchi|capelli)&(pieno==1)).astype(np.uint8),np.ones((5,5),np.uint8))
occhi=cv2.dilate((m[0]>40).astype(np.uint8),np.ones((9,9),np.uint8)); bu[occhi>0]=0
bu[(yy>330)&(yy<720)&(xx>190)&(xx<770)]=0
n2=cv2.inpaint(n,bu,7,cv2.INPAINT_TELEA); d2=cv2.inpaint(d,bu,7,cv2.INPAINT_TELEA); d2=cv2.GaussianBlur(d2,(0,0),2.2); n2=cv2.bilateralFilter(n2,9,30,5)
def colora(im,mm):
    im=cv2.inpaint(im,bu,5,cv2.INPAINT_TELEA).astype(np.float32)/255; b,gg,r=im[...,0],im[...,1],im[...,2]
    lin=lambda x: x**2.2
    r,gg,b=lin(r),lin(gg),lin(b); y=.30*r+.56*gg+.14*b
    ro=np.clip((r-1.95*np.maximum(gg,b))*3.6,0,1); bl=np.clip((b*1.05-r)*7.,0,1)*(y>.012)
    # osso: la pelle perde il calore, la biacca resta bianca; il nero scende
    k=np.clip(y*1.28,0,1); k=k**1.12
    o=np.stack([k*.90,k*.98,k*.94],-1)                       # R G B
    R=np.stack([.62+.0*r,.022+.0*r,.016+.0*r],-1)*np.clip(y*4.2,.18,1.15)[...,None]; o=o*(1-ro[...,None])+R*ro[...,None]
    B=np.stack([.015+.0*r,.20+.0*r,.235+.0*r],-1)*np.clip(y*7,.35,1.2)[...,None]; o=o*(1-bl[...,None])+B*bl[...,None]
    pal=np.clip(m[0].astype(np.float32)-mm.astype(np.float32),0,255)/255; o=o*(1-.62*cv2.GaussianBlur(pal,(0,0),2)[...,None])   # le palpebre chiuse: in ombra
    v=(mm.astype(np.float32)/255)[...,None]; o=o*(1-v)+np.array([0,.9,0],np.float32)*v
    o=np.clip(o,0,1)**(1/2.2); return (o[...,::-1]*255).astype(np.uint8)
fuori=cv2.GaussianBlur(cv2.erode(pieno,np.ones((9,9),np.uint8)).astype(np.float32),(0,0),4)[...,None]
C=[ (colora(c[i],m[i])*fuori).astype(np.uint8) for i in range(4)]
rid=lambda im,w,h: cv2.resize(im,(w,h),interpolation=cv2.INTER_AREA)
# la fascia degli occhi (in quote della figura): x .10-.86  y .36-.52
X0,X1,Y0,Y1=.10,.86,.36,.50; hh,ww=C[0].shape[:2]; cut=lambda im: im[int(Y0*hh):int(Y1*hh),int(X0*ww):int(X1*ww)]
T=np.zeros((1024,768,3),np.uint8); T[:H]=rid(C[0],W,H); T[H:H+128,:384]=rid(cut(C[1]),384,128); T[H:H+128,384:]=rid(cut(C[3]),384,128)
cv2.imwrite(D+'charles.webp',T,[cv2.IMWRITE_WEBP_QUALITY,84])
nn=n2.astype(np.float32); N=np.zeros((512,448,3),np.uint8); N=np.dstack([rid(d2,384,448),rid(n2[...,1],384,448),rid(n2[...,2],384,448)])   # B=profondita', G=ny, R=nx
f2=rid((fuori[...,0]*255).astype(np.uint8),384,448).astype(np.float32)/255
for k in (1,2): N[...,k]=(N[...,k]*f2+128*(1-f2)).astype(np.uint8)
N[...,0]=(N[...,0]*f2).astype(np.uint8)
cv2.imwrite(D+'charles-rilievo.webp',N,[cv2.IMWRITE_WEBP_QUALITY,90])
ce=[]; 
for lato in (m[0][:, :480],m[0][:,480:]):
    ys,xs=np.nonzero(lato>128); ce.append([round(float(v),3) for v in (xs.mean()/960+(.5 if len(ce) else 0),1-ys.mean()/1120,(xs.max()-xs.min())/960,(ys.max()-ys.min())/1120)])
print(c[0].shape, ce)
