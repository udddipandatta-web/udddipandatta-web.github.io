from PIL import Image
import os,glob
S='/home/user/w/spr/';O='/home/user/udddipandatta-web.github.io/studio/art/'
def sheet(n,c,r,q=78,sz=None):
    fs=sorted(glob.glob(S+n+'/*.png'))[:c*r]
    if len(fs)<c*r: print('missing',n,len(fs)); return
    ims=[Image.open(f).convert('RGBA') for f in fs]
    if sz: ims=[i.resize(sz,Image.LANCZOS) for i in ims]
    w,h=ims[0].size; W=Image.new('RGBA',(w*c,h*r))
    for i,m in enumerate(ims): W.paste(m,((i%c)*w,(i//c)*h))
    W.save(O+n+'.webp',quality=q,alpha_quality=85,method=6); 
    if n!='ft': ims[0].save(O+n+'-0.webp',quality=82,method=6)
    print(n,os.path.getsize(O+n+'.webp')//1024,'KB')
for n in 's_apps s_web s_auto s_clap s_reel s_qr s_pad s_3d s_brand'.split(): sheet(n,4,4)
sheet('ft',6,4,76)
ns='bubble qr coin page painting shoebox salon cooks ganga pad'.split()
if all(os.path.exists(S+n+'/00.png') for n in ns):
    W=Image.new('RGBA',(2560,256))
    for i,n in enumerate(ns): W.paste(Image.open(S+n+'/00.png'),(i*256,0))
    W.save(O+'pass.webp',quality=80,method=6); print('pass',os.path.getsize(O+'pass.webp')//1024)
