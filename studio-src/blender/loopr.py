# Renders the looping pan. python loopr.py CLIP a b step w h spp out   (CLIP: A the loop, B the bigger toss, C the way back from B to A). 24 pictures a second.
import sys, os, time
ARGS=sys.argv[1:]; sys.argv=['x']
from loop import *
import cine
SA,SB=os.environ.get('SA','1'),os.environ.get('SB','8')
def track(clip):
    FA=json.load(open(W+f'sim/A{SA}.json')); FB=json.load(open(W+f'sim/B{SB}.json')); EA={n:t[-1] for n,t in FA.items()}; EB={n:t[-1] for n,t in FB.items()}
    k='B' if clip=='B' else 'A'; R=rise(k,int(SB if k=='B' else SA),EB if clip=='C' else EA); F=FB if k=='B' else FA; return {n:R[n]+F[n] for n in F},k
def key(o,L,clip=None):
    o.rotation_mode='QUATERNION'; last=None
    for f,(l,q) in enumerate(L):
        q=q.copy()
        if last and last.dot(q)<0: q=-q
        last=q; o.location=l; o.rotation_quaternion=q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
def bits2(k,clip,n=250):
    """salt, chilli and basil: every piece leaves the pan and comes back down to where another of its own kind lay, so the loop has no seam"""
    rn=random.Random(5); cine.random=random; made=[]
    before=set(bpy.data.objects); NF0=cine.NF; cine.NF=1; cine.bits(12); cine.NF=NF0
    ob=[o for o in bpy.data.objects if o not in before]; me={}
    for o in ob: me.setdefault(o.data.materials[0].name,[]).append(o.data)
    for o in ob: bpy.data.objects.remove(o)
    U=KIND[k]['UP']; fl=random.Random({'A':1,'B':2,'C':1}[clip]); G_=[]
    for t,(mat,cnt,sc) in enumerate((('salt',int(n*.62),(.007,.011,.015,.019)),('chil',int(n*.27),(.019,.026,.034)),('leafm',int(n*.11),(.075,.10,.12)))):
        for j in range(cnt): G_.append((t,mat,j%len(set(me[mat])),sc[j%len(sc)]))
    grp={}
    for i,g in enumerate(G_): grp.setdefault((g[0],g[2],g[3]),[]).append(i)
    pos=[]
    for t,*_ in G_: r=.80*math.sqrt(rn.random()); a=rn.uniform(0,6.283); pos.append((r*math.cos(a),r*math.sin(a),.07 if t<2 else .10))
    rq={g:Euler((rn.uniform(-.2,.2),rn.uniform(-.2,.2),rn.uniform(0,6.28))).to_quaternion() for g in grp}
    for g,I in grp.items():
        ms=sorted(set(me[G_[I[0]][1]]),key=lambda m:m.name); q0=rq[g]; J=I[1:]+I[:1]
        for i,j in zip(I,J):
            t=g[0]; o=link(bpy.data.objects.new('bit',ms[g[1]])); o.scale=(g[2],)*3; a=Vector(pos[i]); b=Vector(pos[j]); m=carry(U,k); p0=m@a; T=fl.uniform(1.28,1.95 if t<2 else 1.75)*(1.12 if k=='B' else 1); N_=int(T*FPS); end=U+N_; zl=(carry(end,k)@b); T=N_/FPS; vz=(zl.z-p0.z)/T+G*T/2
            an=fl.uniform(0,6.28); bulge=fl.uniform(.1,.75)*(1.1 if t==2 else 1); ou=Vector((a.x+math.cos(an)*.5,a.y+math.sin(an)*.5,0)); ou.normalize(); ax=Vector([fl.gauss(0,1) for _ in range(3)]).normalized(); tn=fl.choice([1,2,3])*(1 if t<2 else .5) if t<2 else fl.choice([1,2]); fa=fl.uniform(0,6.28); L=[]
            for f in range(LEN+4):
                if f<=U: mm=carry(min(f,LEN),k)@(Matrix.Translation(a)@q0.to_matrix().to_4x4()); L.append((mm.translation,mm.to_quaternion())); continue
                if f>=end: mm=carry(f,k)@(Matrix.Translation(b)@q0.to_matrix().to_4x4()); L.append((mm.translation,mm.to_quaternion())); continue
                u=(f-U)/N_; tt=u*T; x=p0.lerp(zl,u)+ou*bulge*math.sin(math.pi*u); x.z=p0.z+vz*tt-G/2*tt*tt
                if t==2: x+=Vector((math.cos(fa+u*9),math.sin(fa+u*7),0))*.06*math.sin(math.pi*u)
                L.append((x,Quaternion(ax,2*math.pi*tn*u)@q0))
            key(o,L)
def setup(clip,w,h,spp):
    s,p,O=None,None,None; cine.build=build2; s,p,O=cine.hero(w,h,spp); T,k=track(clip)
    s.view_settings.view_transform=os.environ.get('VT','ACES 1.3'); s.view_settings.exposure=float(os.environ.get('EX','0.55'))
    for n,o in O.items(): key(o,[(Vector(a[:3]),Quaternion(a[3:])) for a in T[n][:LEN+4]])
    L=[]
    for f in range(LEN+4): m=panm(f,k); L.append((m.translation,m.to_quaternion()))
    key(p,L); bits2(k,clip)
    [setattr(x.light_linking,'receiver_collection',bpy.data.collections['nofloor']) for x in s.objects if x.type=='LIGHT' and abs(x.data.energy-560)<1]; bpy.data.objects['wash'].data.energy=float(os.environ.get('WASH','1500')); o=camera((-.76,-9.15,2.40),(.05,0,1.68),40,2.8,(0,-.5,1.2)); o.data.dof.aperture_blades=9; o.data.shift_x=-.205; return s
if __name__=='__main__':
    clip=ARGS[0]; a,b,st,w,h,spp=map(int,ARGS[1:7]); out=W+ARGS[7]; os.makedirs(out,exist_ok=True); s=setup(clip,w,h,spp); s.render.use_border=w<2000 and not os.environ.get('FULL'); s.render.use_crop_to_border=False; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.42,1,0,1; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.9
    for f in range(a,min(b,LEN),st):
        q=f'{out}/{clip}{f:03d}.png'
        if os.path.exists(q): continue
        s.frame_set(f); t=time.time(); shot(q); print(clip,f,round(time.time()-t,1),flush=True)
