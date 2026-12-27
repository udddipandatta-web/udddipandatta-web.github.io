# Turns the rendered stills and the site captures into the files the site uses
import os,sys
from PIL import Image, ImageOps
W='/home/user/w/'; R='/home/user/udddipandatta-web.github.io/studio/'
os.makedirs(R+'shelf',exist_ok=True)
def sv(im,p,q=80): im.save(R+p,quality=q,method=6)
def fit(i,k,q={'coin':.74,'painting':.92}):
    i=i.convert('RGBA').resize((400,400),Image.LANCZOS); f=q.get(k)
    if not f: return i
    n=round(400*f); o=Image.new('RGBA',(400,400)); o.paste(i.resize((n,n),Image.LANCZOS),(round(200-n/2),round(320-n*.8))); return o
def lift(i,k):
    if k!='painting': return i
    a=i.getchannel('A'); r=i.convert('RGB').point(lambda v:round(255*(v/255)**.78)); r.putalpha(a); return r
pick=lambda *c: next(x for x in c if os.path.exists(x))
for k in 'taxtray trident momentum vitrine cooks salon shoebox folio ganga'.split():
    i=Image.open(pick(f'{W}fr/sets/{k}.png',f'{W}dev/{k}.png')).convert('RGB').resize((1440,960),Image.LANCZOS); sv(i,f'media/{k}-set.webp',80); sv(i.resize((720,480),Image.LANCZOS),f'media/{k}-set-720.webp',78)
for k in 'software films touch launch'.split():
    i=Image.open(pick(f'{W}fr/sets/{k}.png',f'{W}dev/{k}.png')).convert('RGB').resize((720,480),Image.LANCZOS); sv(i,f'art/c-{k}.webp',80)
for k in 'bubble qr coin page painting shoebox salon cooks ganga yours'.split():
    f=lambda n: f'{W}fr/shelf/{k}-{n}.png'
    if not os.path.exists(f('s')): 
        i=fit(Image.open(f'{W}ts/{k}-4.png'),k); sv(i,f'shelf/{k}.webp'); sv(Image.new('RGBA',(400,400)),f'shelf/{k}-s.webp'); continue
    T=Image.new('RGBA',(400*9,400))
    for n in range(9): i=lift(fit(Image.open(f(n)),k),k); T.paste(i,(n*400,0)); n==4 and sv(i,f'shelf/{k}.webp',84)
    sv(T,f'shelf/{k}-turn.webp',74)
    import numpy as np; s=Image.open(f('s')).convert('RGBA'); w=s.width; x=np.arange(w)/w; t=np.clip(np.minimum(x,1-x)/.22,0,1); s.putalpha(Image.fromarray((np.asarray(s.getchannel('A'))*(t*t*(3-2*t))[None]).astype('uint8'))); s=fit(s,k); a=s.getchannel('A').point(lambda v:int(v*.52)); m=Image.new('L',(400,400)); 
    import numpy as np; y,x=np.mgrid[0:400,0:400]; r=np.hypot((x/400-.5)/.5,(y/400-.80)/.24); t=np.clip((1-r)/.5,0,1); a=Image.fromarray((np.asarray(a)*(t*t*(3-2*t))).astype('uint8')); o=Image.new('RGBA',(400,400),(23,18,10,0)); o.putalpha(a); sv(o,f'shelf/{k}-s.webp',70)
N=dict(taxtray='taxtray',trident='trident',momentum='momentum',vitrine='vitrine',cooks='cooks',salon='salon',shoebox='shoebox',folio='folio',ganga='gangagomti')
for k,n in N.items():
    if k!='ganga': sv(Image.open(f'{W}cap/L-{n}-d.png').convert('RGB').resize((1200,750),Image.LANCZOS),f'media/{k}-d.webp',82)
    sv(Image.open(f'{W}cap/L-{n}-m.png').convert('RGB').resize((480,1039),Image.LANCZOS).crop((0,0,480,1038)),f'media/{k}-m.webp',82)
for k in 'taxtray ganga vitrine shoebox folio'.split(): sv(ImageOps.fit(Image.open(R+f'media/{k}.webp').convert('RGB'),(320,180),Image.LANCZOS,centering=(.5,.42)),f'media/{k}-s.webp',80)
