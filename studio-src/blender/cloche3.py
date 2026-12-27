# The lid: hinges on its left edge, swings over and comes to rest on its side. python cloche3.py a b step w h spp out
from props import *
NF=88; R=1.66; TH0=0
def sm(t): t=max(0,min(1,t)); return t*t*t*(t*(6*t-15)+10)
def lid(f):
    """angle, centre x, centre z"""
    a=62*sm((f-5)/34)**1.15+52*sm((f-30)/36); s=max(0,f-64); a+=3.2*math.exp(-s/5)*math.sin(s*.62)*(1 if s>0 else 0)
    t=math.radians(a); hx,hz=-R+R*math.cos(t),.05+R*math.sin(t); w=sm((f-28)/36); fx,fz=-3.62,1.64
    lift=.42*math.sin(math.pi*w); return a,hx*(1-w)+fx*w,hz*(1-w)+fz*w+lift
def scene(w,h,spp):
    s=begin(spp,(w,h)); s.render.fps=30; world('studio',.55,rot=.6,fill=.38); area((-4.6,-3.0,6.2),(3.4,3.6),900,(1,.955,.89)); area((5.4,-1.4,3.2),(.9,4),260,(.93,.96,1)); area((.4,5.5,3.4),(5,.9),260,(1,.97,.93)); area((0,-7,.8),(6,1.4),30,(1,.94,.86))
    f=box(40,40,.02,newm('floor','#0b4a35',.9),(0,0,-.01),.001); f.is_shadow_catcher=True
    st=steel('tray','#c4c0b9',.24,radial=True); lathe(cat([(0,.05),(1.5,.05),(1.74,.052),(1.95,.10),(2.10,.13),(2.13,.115),(2.0,.05),(1.7,.0),(0,.0)],5),st,200)
    I=[(painting,(-1.02,.50),(-.10,0,.30),.66),(shoebox,(-.40,.98),(0,0,.12),.52),(qr,(.24,.98),(0,0,-.03),.62),(ganga,(.86,.70),(-.14,0,-.20),.58),(bubble,(1.18,.02),(-.10,0,-.46),.42),(page,(-.92,-.42),(LAY+.25,0,.24),.50),(coin,(-.34,.10),(-.16,0,.18),.36),(cooks,(.20,-.30),(0,0,.1),.44),(pad,(.98,-.66),(LAY+.42,0,-.12),.46),(salon,(-.30,-1.06),(LAY,0,1.25),.48)]
    for fn,(x,y),r,k in I:
        o=fn(); o.scale=(k,k,k); o.rotation_euler=r; C().view_layer.update(); z=min((o.matrix_world@v.co).z for v in o.data.vertices); o.location=(x,y,.056-z); o['is']=fn.__name__
    d=cloche(); o=join(d,'lid'); k=R/.65; o.data.transform(Matrix.Scale(k,4)); o.rotation_mode='XYZ'
    in_=lathe([((R-.075)*math.sin(a),(R-.075)*.86*math.cos(a)) for a in [math.pi/2*i/36 for i in range(37)]],steel('inside','#b9b5ad',.34,bmp=.08,fing=.05,radial=True),120)
    if in_.data.polygons[-1].normal.z>0: in_.data.flip_normals()
    move(in_,(0,0,.0)); o=join([o,in_],'lid')
    for i in range(3): box(2.0-.03*i,2.1-.05*i,.028,paperm('cloth%d'%i,'#d8cfbc',dirt=.12,rough=.96),(-3.62+.02*i,.02*i,.014+i*.029),.012,(0,0,.06-.03*i))
    for q in range(-1,NF+1):
        a,x,z=lid(q); o.rotation_euler=(0,-math.radians(a),.35); o.location=(x,0,z+.09); o.keyframe_insert('location',frame=q); o.keyframe_insert('rotation_euler',frame=q)
    camera((-.2,-12.6,5.0),(-1.26,0,1.36),53,5.6,(-.2,-.6,.5)); s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5; return s
LAY=-math.pi/2
if __name__=='__main__':
    import os,time
    a,b,st,w,h,spp=map(int,sys.argv[1:7]); out=sys.argv[7]; os.makedirs(W+out,exist_ok=True); s=scene(w,h,spp)
    for f in range(a,min(b,NF),st):
        q=W+f'{out}/{f:03d}.png'
        if os.path.exists(q): continue
        [setattr(o,'hide_render',(o.get('is')=='painting' and f<26) or (o.get('is')=='pad' and f<13)) for o in s.objects if o.get('is')]; s.frame_set(f); t=time.time(); shot(q); print(f,round(time.time()-t,1),flush=True)
