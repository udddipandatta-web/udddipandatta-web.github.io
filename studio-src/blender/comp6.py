# The physics toss: grade, steam, encode. python comp6.py pan|stills
import sys; sys.path.insert(0,'/home/user/w/b'); A=sys.argv[1]; sys.argv=['x','none']
import cv2,numpy as np; import comp5; from comp5 import enc,fine,grade,wisp,comp,VAP,PX,PY,W; from comp4 import w8
from functools import lru_cache
def mask(w): return np.clip((np.arange(w,dtype=np.float32)/w-.425)/.045,0,1)[None,:,None]
plate=cv2.imread(W+'fr/plate/A000.png'); M=mask(1280)
@lru_cache(8)
def fr(f): return cv2.imread(W+f'fr/pB/B{f:03d}.png').astype(np.float32)
def pic(t):
    if t<12: return fr(0)
    if t<=130: return fr(t)
    if t>=162: k=min(1,(t-158)/14); return fr(158)*(1-k)+fr(0)*k
    a=130+((t-130)//4)*4; k=(t-a)/4; b=a+4
    if b>158: return fr(158)*(1-(t-158)/14)+fr(0)*(t-158)/14
    return fr(a)*(1-k)+fr(b)*k if k else fr(a)
def steamy(o,t):
    for a,k,s in ((20,.34,.46),(76,.60,.60)):
        f=t-a
        if 0<f<98: o=comp.steam(o,'burst',f,PX,PY,s,VAP,k*min(1,(98-f)/22))
    return wisp(o,'mark',t*120/176,120,PX,PY,.46,.30)
if A=='pan': enc((fine(steamy(grade(plate*(1-M)+pic(t)*M),t),t//2) for t in range(0,176,2)),(1280,720),'art/pan',(('',1280,18),('-m',900,22)),24,48)
if A=='stills':
    P=cv2.imread(W+'fr/lpS/A000.png'); h,w=P.shape[:2]; m=mask(w)
    for f,n in ((0,'hero'),(62,'hero-air')):
        o=fine(steamy(grade(P*(1-m)+cv2.imread(W+f'fr/pBS/B{f:03d}.png')*m),f),0); w8(f'art/{n}.webp',o,84); w8(f'art/{n}-1120.webp',cv2.resize(o,(1120,630),interpolation=cv2.INTER_AREA),80)
