# Clips and stills for the page from the relit frames. python comp4.py hero|cloche|scenes
import sys; sys.path.insert(0,'/home/user/w/b'); A=sys.argv[1]; sys.argv=['x']
import comp, cv2, numpy as np, os, subprocess, glob
R='/home/user/udddipandatta-web.github.io/studio/'
def w8(p,im,q): cv2.imwrite(R+p,im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(p,round(os.path.getsize(R+p)/1e3))
def enc(F,out,W,crf,fps,vf=''):
    h,w=F[0].shape[:2]; H=round(h*W/w/2)*2
    p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-vf',f'{vf}scale={W}:{H}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','slow','-crf',str(crf),'-g','1','-bf','0','-movflags','+faststart',R+out],stdin=subprocess.PIPE)
    for f in F: p.stdin.write(cv2.cvtColor(f,cv2.COLOR_BGR2RGB).tobytes())
    p.stdin.close(); p.wait(); print(out,round(os.path.getsize(R+out)/1e3),'KB')
def grade(im):
    """a little more bite: soft S curve, steam comes after"""
    x=im.astype(np.float32)/255; x=np.clip(x*1.14,0,1.2); x=np.where(x<1,x*x*(3-2*x)*.38+x*.62,1); return np.clip(x,0,1)*255
def heros(im,f):
    o=grade(im); o=comp.steam(o,'burst',(f-14)*1.3,.715,.74,.52,(176,188,200),.55); 
    if f>70: k=min(1,(f-70)/40); o=comp.steam(o,'burst',(f-62)*1.05,.70,.70,.60,(176,188,200),.55*k)
    return o.clip(0,255).astype(np.uint8)
if A=='hero':
    fs=sorted(glob.glob('/home/user/w/fr/hero/*.png')); F=[heros(cv2.imread(p),int(p[-7:-4])) for p in fs]; print(len(F))
    enc(F,'art/hero.mp4',1280,24,24); m=[f[:,round(1280*.36):round(1280*.36)+720] for f in F]; enc(F,'art/hero-m.mp4',960,27,24)
    for f,n in((54,'hero'),(158,'hero-end')):
        p=f'/home/user/w/fr/heroS/{f:03d}.png'
        im=cv2.imread(p) if os.path.exists(p) else cv2.resize(cv2.imread(f'/home/user/w/fr/hero/{f:03d}.png'),(2240,1260),interpolation=cv2.INTER_CUBIC)
        o=heros(im,f); w8(f'art/{n}.webp',o,82)
        if n=='hero': w8('art/hero-1120.webp',cv2.resize(o,(1120,630),interpolation=cv2.INTER_AREA),80)
if A=='cloche':
    F=[]
    for f in range(0,88):
        im=comp.load('cloche',f); rgb,a=comp.shade(im,.9,comp.fade(.5,.70,.62,.60)); x=rgb/255; x=np.clip(x**1.35*1.08,0,1)*255; o=x*a+comp.DARK*(1-a); F.append(comp.steam(o,'lid',f-8,.66,.80,.62,(226,232,230),.62).clip(0,255).astype(np.uint8))
    enc(F,'art/cloche.mp4',1200,23,30); enc(F,'art/cloche-m.mp4',760,25,30); w8('art/cloche.webp',F[0],84); w8('art/cloche-open.webp',F[-1],84)
if A=='scenes':
    for p in sorted(glob.glob('/home/user/w/fr/cs2/*.png')):
        k=os.path.basename(p)[:-4]; o=grade(cv2.imread(p)).astype(np.uint8); w8(f'media/s-{k}.webp',o,82); w8(f'media/s-{k}-960.webp',cv2.resize(o,(960,540),interpolation=cv2.INTER_AREA),80)
