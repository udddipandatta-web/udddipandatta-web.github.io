import OpenEXR, numpy as np
def load(p):
    f=OpenEXR.File(p); out={}; al=None
    for part in f.parts:
        for n,c in part.channels.items():
            px=c.pixels
            if px.ndim==3 and '.Combined' in n:
                k=n.split('.Combined')[1].lstrip('_'); out[k or 'ALL']=px[...,:3].astype(np.float32)
                if not k and px.shape[2]>3: al=px[...,3].astype(np.float32)
            elif 'Normal' in n and px.ndim==3: out['~n']=px[...,:3].astype(np.float32)
            elif 'Depth' in n: out['~d']=px.astype(np.float32)
    return out,al
def tone(x):
    x=x*1.0; a=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14); return np.clip(a,0,1)**(1/2.2)
if __name__=='__main__':
    import sys
    from PIL import Image
    o,a=load(sys.argv[1]); print(list(o), None if a is None else a.mean())
    bg=np.array([.012,.045,.06])
    def comp(ks): 
        s=sum(o[k] for k in ks); return s+bg*(1-a[...,None])
    L=[k for k in o if k not in('ALL','~n','~d','moon','dawn')]
    ims=[comp(['moon']),comp(['moon']+L),comp(['moon','dawn'])]
    Image.fromarray((np.concatenate([tone(i) for i in ims],1)*255).astype(np.uint8)).save(sys.argv[2])
