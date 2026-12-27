# Thin wisps of steam off the wet stone at the feet of the mark. Millions of specks are carried by a rising, folding 3D flow that
# repeats every 4 seconds, so the clip has no seam. python wisps.py part parts n   then   python wisps.py join parts
import sys,numpy as np,cv2,os
W='/home/user/w/fr/wsp/'; FPS=30; T=4.0; NF=120; SUB=2; LIFE=3.7; H=380.; FLOOR=494.; w,h=1296,594; S=2   # px; the picture is counted at half size
# feet: x, half width, depth, share, goes in front
SRC=[(262,38,.10,.80,0),(548,44,.12,1.10,0),(690,30,.14,.60,0),(836,36,.12,.85,0),(772,18,-.16,.20,1)]
rs=np.random.default_rng(11); C=.36   # the folds rise with the air, C mark heights a second
M=[]
for lam,amp,num in((1.15,.105,5),(.62,.105,7),(.36,.085,9),(.21,.05,10)):
    for _ in range(num):
        ky=2*np.pi*round(C*T/lam*rs.uniform(.55,1.25)+.5)/(C*T); kk=2*np.pi/lam; q=np.sqrt(max(kk*kk-ky*ky,(.45*kk)**2)); th=rs.uniform(0,2*np.pi); k=np.array([q*np.cos(th),ky,q*np.sin(th)]); a=rs.normal(size=3); a=np.cross(k,a); a/=np.linalg.norm(a); M.append((k,a*amp*1.41/np.sqrt(num)*1.7,-ky*C+2*np.pi/T*rs.integers(-1,2),rs.uniform(0,6.283),lam))
def flow(x,y,z,t):
    u=np.zeros((3,x.size),np.float32); g=np.clip((y-.02)/.55,0,1.25)
    for k,a,om,ph,lam in M:
        s=np.cos((k[0]*x+k[1]*y+k[2]*z+np.float32((om*t+ph)%(2*np.pi))).astype(np.float32)); r=np.clip(y/(lam*.55),0,1)*(.35+.65*g)
        s*=r
        for d in range(3): u[d]+=np.float32(a[d])*s
    u[1]+=.24+.24*np.clip(y/.30,0,1); return u
if sys.argv[1]!='join':
    p,P,n=map(int,sys.argv[1:4]); r=np.random.default_rng(100+p); sh=np.array([s[3] for s in SRC]); who=r.choice(len(SRC),n,p=sh/sh.sum()); I=np.array([s[:3]+(s[4],) for s in SRC],np.float32)[who]
    born=r.uniform(0,T,n).astype(np.float32); x0=((I[:,0]+I[:,1]*.62*np.clip(r.normal(size=n),-2.4,2.4))/H).astype(np.float32); z0=(I[:,2]+.012*r.normal(size=n)+.05*np.sin(x0*31+I[:,0])).astype(np.float32); y0=(.004*r.uniform(0,1,n)).astype(np.float32); front=I[:,3]>0
    ph=np.random.default_rng(5).uniform(0,6.283,(len(SRC),2)); pulse=(.55+.30*np.sin(2*np.pi*born/T+ph[who,0])+.15*np.sin(4*np.pi*born/T+ph[who,1])).astype(np.float32)
    pos=np.stack([x0,y0,z0]); dt=1/FPS/SUB; out=np.zeros((NF,2,h//S,w//S),np.float32); eps=np.sqrt(2*3.2e-5*dt)
    for j in range(-NF*SUB,NF*SUB):
        t=j*dt; age=(t-born)%T; new=age<dt; pos[0][new]=x0[new]; pos[1][new]=y0[new]; pos[2][new]=z0[new]; on=age<LIFE
        if j>=0 and j%SUB==0:
            f=j//SUB; a=age[on]/LIFE; wt=pulse[on]*np.clip(pos[1][on]/.16,0,1)**1.4*(1-a)**1.7; X=pos[0][on]*H/S-.5; Y=(FLOOR-pos[1][on]*H)/S-.5; fr=front[on]
            ix=np.floor(X).astype(np.int32); iy=np.floor(Y).astype(np.int32); fx=X-ix; fy=Y-iy
            for L in(0,1):
                q=(fr==bool(L))&(ix>=0)&(iy>=0)&(ix<w//S-1)&(iy<h//S-1); b=np.zeros((h//S)*(w//S))
                for dx,dy,v in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)): b+=np.bincount((iy[q]+dy)*(w//S)+ix[q]+dx,(v*wt)[q],b.size)
                out[f,L]=b.reshape(h//S,w//S)
        i=np.nonzero(on)[0]; q=pos[:,i]; u=flow(*q,t); m=q+u*dt*.5; u=flow(*m,t+dt*.5); pos[:,i]=q+u*dt+(r.normal(size=(3,i.size)).astype(np.float32)*eps*(.35+1.25*age[i]))
    np.save(W+f'p{p}.npy',out/n); print(p,'done',flush=True)
else:
    P=int(sys.argv[2]); A=sum(np.load(W+f'p{p}.npy') for p in range(P))/P; q=np.percentile(A[:,0][A[:,0]>1e-9],97); print('p97',q); A/=q; np.save(W+'all.npy',A.astype(np.float32)); print(A.shape,A.max())
