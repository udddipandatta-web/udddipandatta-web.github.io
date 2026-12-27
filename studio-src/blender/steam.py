# Steam: thin sheets of vapour, folded by slower air and thinning as they rise. python steam.py name frames n seed fps
import numpy as np, cv2, sys, os
name,T,N,seed,fps=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),float(sys.argv[5]); out=f'/home/user/w/fr/st_{name}'; os.makedirs(out,exist_ok=True)
rng=np.random.default_rng(seed); S=1024
def tex(b):   # smooth tileable noise, 0..1
    k=np.fft.fftfreq(S)*S; r=np.sqrt(k[None]**2+k[:,None]**2); f=np.fft.fft2(rng.normal(0,1,(S,S)))*np.exp(-(r/b)**2); a=np.fft.ifft2(f).real; a=(a-a.mean())/a.std(); return (.5+a*.22).astype(np.float32)
A=[tex(b) for b in(5,5,9,9,16,16,34)]
yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/N; h=1-yy   # h: height, 0 at the bottom
s=lambda t,x,y:cv2.remap(t,(x*S)%S,(y*S)%S,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
sm=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
for f in range(T):
    t=f/fps; k=np.zeros((N,N),np.float32); base=.12
    for L,(sx,sy,sp,off) in enumerate(((.62,.26,.30,.1),(.95,.40,.42,.55),(1.5,.62,.55,.27))):
        y=h*sy-t*sp*sy*1.6; x=(xx-.5)*sx*(1-.35*h)+off
        wx=(s(A[L%2],x*.7+t*.02,y*.7)-.5)*.34*(.3+h)+(s(A[2+L%2],x-t*.03,y)-.5)*.13; wy=(s(A[1-L%2],x*.6,y*.6+.4)-.5)*.16
        n=s(A[2+L%2],x+wx,y+wy)*.55+s(A[4+L%2],x+wx*1.1,y*.8+wy)*.45; r=1-np.abs(2*n-1)*2.1; r=np.clip(r,0,1)**1.9*.62; k+=r*s(A[L%2],x*.8+.3,y*.8)*(1.0,.8,.6)[L]
    top={'burst':base+.95*sm(0,1.5,t)+.05,'lid':base+.9*sm(.15,2.0,t),'soft':base+.85*sm(0,2.4,t),'mark':base+.95*sm(0,2.2,t)}[name]
    wide={'burst':.17,'lid':.19,'soft':.36,'mark':.40}[name]*(1+.7*h); cx=.5+.05*np.sin(h*5+t*1.3)*h
    env=np.exp(-((xx-cx)/wide)**2*1.3)*sm(.06,.17,h)*(1-sm(top*.35,top,h+(s(A[2],xx*.5,yy*.2-t*.1)-.5)*.34*np.minimum(1,h*5)))
    life={'burst':sm(0,.12,t)*(1-sm(.6,2.1,t)),'lid':sm(.1,.5,t)*(1-.72*sm(1.4,2.7,t)),'soft':sm(0,.8,t)*(1-.55*sm(1.6,3.1,t)),'mark':sm(0,1.2,t)}[name]
    d=k*env*life*{'burst':1.5,'lid':1.35,'soft':1.0,'mark':1.15}[name]+env*life*.10
    im=1-np.exp(-1.25*d); cv2.imwrite(f'{out}/{f:03d}.png',np.clip(cv2.GaussianBlur(im,(0,0),2.2)*255+rng.uniform(0,.9,im.shape),0,255).astype(np.uint8))
