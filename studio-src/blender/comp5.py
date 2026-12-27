# The looping pan and the turning mark: grade, steam, encode. python comp5.py pan|big|stills|ft [preview]
import sys; sys.path.insert(0,'/home/user/w/b'); A=sys.argv[1]; PRE=len(sys.argv)>2; sys.argv=['x','none']
import comp, cv2, numpy as np, os, subprocess
from comp4 import w8, R
W='/home/user/w/'; VAP=(182,190,198); PX,PY=.703,.80
def enc(gen,size,out,widths,fps,g):
    w,h=size; ps=[]
    for suf,Wd,crf in widths:
        H=round(h*Wd/w/2)*2; ps.append((subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-vf',f'scale={Wd}:{H}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','slow','-crf',str(crf),'-g',str(g),'-movflags','+faststart',R+out+suf+'.mp4'],stdin=subprocess.PIPE),suf))
    for f in gen:
        b=f[...,::-1].tobytes()
        for p,_ in ps: p.stdin.write(b)
    for p,suf in ps: p.stdin.close(); p.wait(); print(out+suf,round(os.path.getsize(R+out+suf+'.mp4')/1e3),'KB',flush=True)
_v={}; RN=[np.random.default_rng(i).uniform(-1.1,1.1,(1260,2240,1)).astype(np.float32) for i in range(6)]
def fine(o,i):
    """a breath of grain, so the dark never breaks into bands"""
    h,w=o.shape[:2]; return (o+RN[i%6][:h,:w]).clip(0,255).astype(np.uint8)
def grade(im):
    """filmic contrast, warm blacks, darker corners"""
    h,w=im.shape[:2]
    if (w,h) not in _v:
        y,x=np.mgrid[0:h,0:w].astype(np.float32); r=np.hypot((x/w-.66)/.80,(y/h-.52)/.86); _v[w,h]=(1-.55*np.clip(r-.45,0,1)**1.4)[...,None]
    x=im.astype(np.float32)/255; l=x.mean(2,keepdims=True); d=np.clip(1-l/.16,0,1)**1.2*.85; x=x*(1-d)+l*np.array([.80,.95,1.12],np.float32)*d   # deep shadows lose their blue
    x=np.where(x>.7,.7+.27*np.tanh((x-.7)/.27),x*1.04); x=np.where(x<1,x*x*(3-2*x)*.30+x*.70,1); return (np.clip(x,0,1)*255*_v[w,h]+np.array([7,8,9],np.float32)*(1-np.clip(x*4,0,1)))
def wisp(o,name,j,n,x,y,s,k,col=VAP):
    """steam that never stops and has no seam: frame j of n equals frame j+n"""
    w=(j%n)/n; o=comp.steam(o,name,int(150+j%n),x,y,s,col,k*(1-w)); return comp.steam(o,name,int(150+j%n-n),x,y,s,col,k*w)
def steamy(o,i):
    """i: sim frame on the long timeline, 48 a second; bursts are (start, strength)"""
    for a,k,s in ((22,.34,.46),(94,.62,.60)) if i[0]=='A' else ((24,.42,.52),(107,.78,.72),(214,.34,.46),(286,.62,.60)):
        f=i[1]-a
        if 0<f<98: o=comp.steam(o,'burst',f,PX,PY,s,VAP,k*min(1,(98-f)/22))
    return wisp(o,'mark',i[1]*30/48,120,PX,PY,.46,.30)
_ws=[]
def wisps(o,i,L,k,col):
    """thin steam off the wet stone (wisps.py). It repeats every 120 frames, thins out while the mark turns and is back when it stands"""
    if not _ws: _ws.append(np.load(W+'fr/wsp/all.npy',mmap_mode='r'))
    q=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1)); e=1 if i>=181 else .22+.78*max(1-q(i/50),q((i-95)/80)); h,w=o.shape[:2]
    d=cv2.resize(cv2.GaussianBlur(np.array(_ws[0][(i-181)%120,L]),(0,0),1.0),(w,h),interpolation=cv2.INTER_CUBIC); m=(1-np.exp(-np.maximum(d,0)*k*e))[...,None]; return o*(1-m)+np.array(col,np.float32)*m
plate=None
def load(k,f):
    global plate
    if plate is None: plate=cv2.imread(W+'fr/plate/A000.png'); h,w=plate.shape[:2]; load.m=np.clip((np.arange(w,dtype=np.float32)/w-.425)/.045,0,1)[None,:,None]
    a=cv2.imread(W+f'fr/lp/{k}{f:03d}.png'); return plate*(1-load.m)+a*load.m
if A in('pan','big'):
    T=[('A',f,'A',f) for f in range(0,192,2)] if A=='pan' else [('B',f,'B',f) for f in range(0,192,2)]+[('C' if f<62 else 'A',f,'B',f+192) for f in range(0,192,2)]
    enc((fine(steamy(grade(load(k,f)),(tl,t)),t//2) for k,f,tl,t in T),(1280,720),'art/pan' if A=='pan' else 'art/pan-big',(('',1280,18),('-m',900,22)),24,48)
if A=='stills':
    for f,n in((0,'hero'),(62,'hero-air')):
        o=fine(steamy(grade(cv2.imread(W+f'fr/lpS/A{f:03d}.png')),('A',f)),0); w8(f'art/{n}.webp',o,84); w8(f'art/{n}-1120.webp',cv2.resize(o,(1120,630),interpolation=cv2.INTER_AREA),80)
if A=='ft':
    BG=np.array([15,18,21],np.float32)
    def mark(i):
        im=comp.load('ft360',min(i,180)); a=im[...,3:]/255; h,w=a.shape[:2]; o=np.broadcast_to(BG,(h,w,3)).copy(); k=1
        o=wisps(o,i,0,.27,(205,212,216)); o=np.maximum(im[...,:3]*a+o*(1-a),BG*.8); return fine(wisps(o,i,1,.20,(205,212,216)),i)
    f0=mark(0); s=(f0.shape[1],f0.shape[0])
    enc((mark(i) for i in range(0,181)),s,'art/ft',(('',1296,20),('-m',820,23)),30,60); enc((mark(i) for i in range(181,301)),s,'art/ft-steam',(('',1296,20),('-m',820,23)),30,60); w8('art/ft.webp',mark(181),86)
