# Puts the rendered frames on the page's own colours, adds the steam, and writes the clips and stills. python comp.py toss|cloche|ft [frame]
import cv2, numpy as np, sys, subprocess, os
W='/home/user/w/'; OUT='/home/user/udddipandatta-web.github.io/studio/art/'
PAPER=np.array([234,241,244],np.float32); GREEN=np.array([56,79,11],np.float32); DARK=np.array([15,18,21],np.float32)   # bgr
def load(d,f):
    im=cv2.imread(f'{W}fr/{d}/{f:03d}.png',cv2.IMREAD_UNCHANGED).astype(np.float32); a=im[...,3:]/255; pm=np.dstack([im[...,:3]*a,a]); g=cv2.GaussianBlur(pm,(0,0),.85)   # shutter grain on moving edges
    e=(cv2.erode(a[...,0],np.ones((3,3)))<.97)&(cv2.dilate(a[...,0],np.ones((3,3)))>.03); w=cv2.GaussianBlur(e.astype(np.float32),(0,0),.8)[...,None]; q=pm*(1-w)+g*w; A=q[...,3:]; return np.dstack([np.where(A>.002,q[...,:3]/np.maximum(A,.002),0),A*255])
def shade(im,k,edge):
    """the caster's shadow comes out pure black: lighten it, warm it, and let it run out before the edge of the picture"""
    a=im[...,3]/255; dark=1-np.clip(im[...,:3].max(2)/16,0,1); sh=dark*(a<.985); h,w=a.shape; m=edge(w,h)
    a=a*(1-sh)+a*sh*k*m; rgb=im[...,:3]*(1-sh[...,None])+np.array([8,16,22],np.float32)*sh[...,None]; return rgb,a[...,None]
_e={}
def fade(cx,cy,rx,ry):
    def g(w,h):
        k=(cx,cy,rx,ry,w,h)
        if k not in _e: y,x=np.mgrid[0:h,0:w]; r=np.hypot((x/w-cx)/rx,(y/h-cy)/ry); t=np.clip((1-r)/.55,0,1); _e[k]=(t*t*(3-2*t)).astype(np.float32)
        return _e[k]
    return g
_w=[]
def edgeless():
    """steam fades out well before the sides and top of its own picture"""
    if not _w:
        t=np.linspace(0,1,512,dtype=np.float32); q=lambda v:np.clip(v,0,1)**2*(3-2*np.clip(v,0,1)); _w.append((q(np.minimum(t,1-t)/.30)[None,:]*q(t/.30)[:,None]).astype(np.float32))
    return _w[0]
def steam(rgb,n,f,x,y,s,col,k):
    """x,y: where the steam starts; s: its width, both as parts of the picture's width"""
    p=f'{W}fr/st_{n}/{int(f):03d}.png'
    if f<0 or not os.path.exists(p): return rgb
    h,w=rgb.shape[:2]; m=cv2.imread(p,0).astype(np.float32)/255*edgeless();  z=s*w/512; M=np.float32([[z,0,x*w-256*z],[0,z,y*h-512*.90*z]]); a=cv2.warpAffine(m,M,(w,h))[...,None]*k; return rgb*(1-a)+np.array(col,np.float32)*a
def toss(i):
    f=48+i if i<112 else i-112; rgb,a=shade(load('toss',min(f,159)),.60,fade(.5,.80,.50,.21)); o=rgb*a+PAPER*(1-a)
    VAP=(190,197,201)
    if i<112: o=steam(o,'burst',(i-30)*1.35,.47,.76,.95,VAP,.95)
    else: o=steam(o,'burst',f-9,.47,.74,1.05,VAP,.95); o=steam(o,'burst',(f-48-30)*1.35,.47,.76,.95,VAP,.95)
    return o
def cloche(i): rgb,a=shade(load('cloche',i),.80,fade(.5,.70,.62,.60)); o=rgb*a+GREEN*(1-a); return steam(o,'lid',i-8,.66,.80,.62,(226,232,230),.62)
def ft(i): im=load('ft',min(i,84)); a=im[...,3:]/255; o=np.maximum(im[...,:3]*a+DARK*(1-a),DARK); return steam(o,'soft',i,.5,1.02,1.5,(196,204,208),.20)   # nothing is blacker than the page
J=dict(toss=(toss,272,48,[(960,'',23),(640,'-m',25)]),cloche=(cloche,88,30,[(1200,'',22),(760,'-m',24)]),ft=(ft,96,30,[(1296,'',21),(820,'-m',23)]))
def run(k):
    fn,n,fps,vs=J[k]; F=[fn(i).clip(0,255).astype(np.uint8) for i in range(n)]; RG=[cv2.cvtColor(f,cv2.COLOR_BGR2RGB) for f in F]; h,w=F[0].shape[:2]
    for W2,suf,crf in vs:
        H2=round(h*W2/w/2)*2; p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-vf',f'scale={W2}:{H2}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','slow','-crf',str(crf),'-g','28','-movflags','+faststart',f'{OUT}{k}{suf}.mp4'],stdin=subprocess.PIPE)
        for f in RG: p.stdin.write(f.tobytes())
        p.stdin.close(); p.wait(); print(k+suf,round(os.path.getsize(f'{OUT}{k}{suf}.mp4')/1e3),'KB')
    w8=lambda n,im,q: cv2.imwrite(f'{OUT}{n}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q])
    if k=='toss': w8('toss',cv2.resize(F[0],(1000,1000),interpolation=cv2.INTER_CUBIC),86); w8('toss-600',cv2.resize(F[0],(600,600),interpolation=cv2.INTER_AREA),82)
    if k=='cloche': w8('cloche',F[0],84); w8('cloche-open',F[-1],84)
    if k=='ft': w8('ft',F[-1],84)
if __name__=='__main__':
    if len(sys.argv)>2: cv2.imwrite(f'{W}st/k{sys.argv[2]}.png',J[sys.argv[1]][0](int(sys.argv[2])).clip(0,255).astype(np.uint8))
    else: run(sys.argv[1])
