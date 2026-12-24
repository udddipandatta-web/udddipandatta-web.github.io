import sys,json,os; sys.path.insert(0,'/home/user/w/bl')
import numpy as np, pyoidn
from PIL import Image
from layers import load
src,dst=sys.argv[1:3]; os.makedirs(dst,exist_ok=True)
o,a=load(src+'.exr'); J=json.load(open(src+'.json'))
S=1024; gain=[]
def down(x):
    n=x.shape[0]
    if n==S: return x
    ch=[np.array(Image.fromarray(x[...,c]).resize((S,S),Image.LANCZOS)) for c in range(x.shape[2])]
    return np.stack(ch,-1)
al=o.get('~a')
for g in J['groups']:
    x=np.ascontiguousarray(np.nan_to_num(o[g]))
    d=pyoidn.denoise(np.minimum(x,60),hdr=True)
    d=np.clip(down(np.asarray(d,dtype=np.float32)),0,None)
    q=float(max(.02,np.percentile(d.max(-1),99.97))); q=min(q,2.2 if g not in('moon','dawn') else 1.6)
    gain.append(round(q,4)); im=(np.sqrt(np.clip(d/q,0,1))*255+.5).astype(np.uint8)
    Image.fromarray(im).save(f'{dst}/{g}.webp',quality=90,method=6); print(g,q,os.path.getsize(f'{dst}/{g}.webp')//1024)
A=down(a[...,None])[...,0]; A8=(np.clip(A,0,1)*255+.5).astype(np.uint8)
Image.fromarray(np.stack([A8]*3,-1)).save(f'{dst}/alpha.webp',quality=92,method=6)
J.update(size=S,gain=gain); json.dump(J,open(dst+'/house.json','w'))
