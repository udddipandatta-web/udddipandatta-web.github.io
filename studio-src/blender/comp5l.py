# Daylight versions of the clips: the pan, the cloche, the mark, the scenes. python comp5l.py cloche|ft|scenes|pan|big|stills|clicks [test]
import sys; sys.path.insert(0,'/home/user/w/b'); A=sys.argv[1]; T=len(sys.argv)>2; sys.argv=['x','none']
import comp,cv2,numpy as np,os,subprocess,glob
from comp5 import enc,wisp,fine
from comp4 import w8,R,enc as encI
W='/home/user/w/'; BG=np.array([198,218,228],np.float32)
def day(im):
    """warm the paper a touch, keep the whites white, a soft filmic shoulder"""
    x=im.astype(np.float32)/255; x=np.where(x<1,x*x*(3-2*x)*.18+x*.82,1); x=x*np.array([.985,1.0,1.028],np.float32); return np.clip(x,0,1)*255
_m={}
def side(o,x0=.10,x1=.46,k=.8):
    """the side where the words stand melts into the page"""
    h,w=o.shape[:2]
    if (w,x0,x1,k) not in _m: t=np.clip((np.arange(w,dtype=np.float32)/w-x0)/(x1-x0),0,1); _m[w,x0,x1,k]=(k*(1-t*t*(3-2*t)))[None,:,None]
    m=_m[w,x0,x1,k]; return o*(1-m)+BG*m
def lift(im,k):
    """soft daylight fill: the darkest steel is never black on beige"""
    x=im/255; return 255*np.clip(x**k,0,1)
VAP=(250,251,252)
def cloche(f):
    im=comp.load('cloche',f); rgb,a=comp.shade(im,.42,comp.fade(.5,.70,.62,.60)); o=lift(rgb,.80)*a+BG*(1-a); return comp.steam(o,'lid',f-8,.66,.80,.62,VAP,.42).clip(0,255).astype(np.uint8)
def mark(i):
    j=min(i,180); im=comp.load('ft360',j); a=im[...,3:]/255; m=cv2.imread(W+f'fr/ftm/{j:03d}.png',0).astype(np.float32)/255; m=cv2.GaussianBlur(m,(0,0),.7)[...,None]; rgb=im[...,:3]
    # the black stone becomes polished pale stone: it keeps the reflections and gives back a little shade
    fl=BG*(1-.07*a)+rgb*a*.34; con=cv2.GaussianBlur(m[...,0],(0,0),26)[...,None]; fl=fl*(1-.20*con*a); o=fl*(1-m)+lift(rgb,.86)*m
    st=lambda o,k,s,y:(wisp(o,'mark',i-181,120,.5,y,s,k,VAP) if i>=181 else comp.steam(o,'mark',i-31,.5,y,s,VAP,k) if i>31 else o); return fine(st(o,.34,1.25,.90),i)
plate=None
def load(k,f):
    global plate
    if plate is None: plate=cv2.imread(W+'fr/platel/A000.png'); w=plate.shape[1]; load.m=np.clip((np.arange(w,dtype=np.float32)/w-.425)/.045,0,1)[None,:,None]
    a=cv2.imread(W+f'fr/lpl/{k}{f:03d}.png'); return plate*(1-load.m)+a*load.m
def panf(im,k,t): 
    from comp5 import PX,PY
    o=side(day(im),.12,.52,.85); 
    for a,q,s in ((22,.34,.46),(94,.62,.60)) if k=='A' else ((24,.42,.52),(107,.78,.72),(214,.34,.46),(286,.62,.60)):
        f=t-a
        if 0<f<98: o=comp.steam(o,'burst',f,PX,PY,s,VAP,.5*q*min(1,(98-f)/22))
    return fine(o,t//2)
if __name__=='__main__':
    if A=='scenes':
        for p in sorted(glob.glob(W+'fr/csl/*.png')):
            k=os.path.basename(p)[:-4]; o=side(day(cv2.imread(p))).astype(np.uint8); w8(f'media/s-{k}-l.webp',o,82); w8(f'media/s-{k}-l-960.webp',cv2.resize(o,(960,540),interpolation=cv2.INTER_AREA),80)
    if A=='cloche':
        F=[cloche(f) for f in range(88)]; encI(F,'art/cloche-l.mp4',1200,23,30); encI(F,'art/cloche-l-m.mp4',760,25,30); w8('art/cloche-l.webp',F[0],84); w8('art/cloche-open-l.webp',F[-1],84)
    if A=='ft':
        s=(1296,594); enc((mark(i) for i in range(0,181)),s,'art/ft-l',(('',1296,20),('-m',820,23)),30,60); enc((mark(i) for i in range(181,301)),s,'art/ft-steam-l',(('',1296,20),('-m',820,23)),30,60); w8('art/ft-l.webp',mark(181),86)
    if A in('pan','big'):
        Q=[('A',f,'A',f) for f in range(0,192,2)] if A=='pan' else [('B',f,'B',f) for f in range(0,192,2)]+[('C' if f<62 else 'A',f,'B',f+192) for f in range(0,192,2)]
        enc((panf(load(k,f),tl,t) for k,f,tl,t in Q),(1280,720),'art/pan-l' if A=='pan' else 'art/pan-big-l',(('',1280,18),('-m',900,22)),24,48)
    if A=='stills':
        for f,n in((0,'hero'),(62,'hero-air')):
            o=panf(cv2.imread(W+f'fr/lpSl/A{f:03d}.png'),'A',f); w8(f'art/{n}-l.webp',o,84); w8(f'art/{n}-l-1120.webp',cv2.resize(o,(1120,630),interpolation=cv2.INTER_AREA),80)
    if A=='hob':
        from PIL import Image
        im=cv2.imread(W+'pa/ml.png',-1)
        # the inside is where the words lie, so it is bright and calm
        H,Wd=im.shape[:2]; y,x=np.mgrid[0:H,0:Wd].astype(np.float32); r=np.hypot(x-.409*Wd,y-.34*H)/(Wd/1.252/2); t=np.clip((.86-r)/.10,0,1); t=(t*t*(3-2*t))[...,None]; c=im[...,:3].astype(np.float32)/255; soft=cv2.GaussianBlur(c,(0,0),14); q=(.735+(soft-.60)*.75+(c-soft)*.62)*np.array([.945,.98,1.0],np.float32); c=np.clip(c*1.10,0,1); im[...,:3]=(np.clip(c*(1-t)+q*t,0,1)*255).astype(np.uint8)
        for w,n in((1500,'hob-l'),(800,'hob-l-800')):
            a=im[...,3:].astype(np.float32)/255; c=im[...,:3].astype(np.float32)*a; h=round(im.shape[0]*w/im.shape[1]); c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA); a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA)[...,None]; o=np.dstack([np.where(a>.003,c/np.maximum(a,.003),0),a*255]).clip(0,255).astype(np.uint8)
            Image.fromarray(cv2.cvtColor(o,cv2.COLOR_BGRA2RGBA)).save(R+f'art/{n}.webp',quality=66,method=6,alpha_quality=80); print(n,os.path.getsize(R+f'art/{n}.webp')//1024,'KB')
    if A=='clicks':
        REG=dict(salon=(.66,1,.16,.50),cooks=(.74,1,.18,.86),ganga=(.24,.66,.16,.80))
        for k in REG:
            full=side(day(cv2.resize(cv2.imread(W+f'fr/csl/{k}.png'),(1280,720),interpolation=cv2.INTER_AREA))); x0,x1,y0,y1=REG[k]; Y0,Y1=1-y1,1-y0; d=14; e=2; a,b=round(x0*1280)+e,round(x1*1280)-e; c,g=round(Y0*720)+e,round(Y1*720)-e; X=np.arange(1280); Y=np.arange(720)
            dl,dr,db=dict(salon=(14,14,14),cooks=(44,14,40),ganga=(14,70,60))[k]; S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1)); ax=S((X-a)/dl)*(1 if x1==1 else S((b-X)/dr)); ay=S((Y-c)/d)*S((g-Y)/db); m=np.outer(ay,ax)[...,None].astype(np.float32)
            F=[(full*(1-m)+side(day(cv2.imread(p)[...,:3]))*m).clip(0,255).astype(np.uint8) for p in sorted(glob.glob(W+f'fr/clkl/{k}/*.png'))]; print(k,len(F),'diff at start',round(float(np.abs(F[0].astype(float)-full).mean()),2)); F+=[F[-1]]*5
            enc(iter(F),(1280,720),f'media/c-{k}-l',(('',1280,20),),24,24); w8(f'media/o-{k}-l.webp',F[-1],86)
