import bpy, math, json, sys, random
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
random.seed(4)
RES=int(sys.argv[1]); SPP=int(sys.argv[2]); OUT=sys.argv[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; VL=bpy.context.view_layer
def mat(n,c,r=.6,m=0,em=None,es=0,alpha=1,sheen=0):
    M=bpy.data.materials.new(n); 
    try: M.use_nodes=True
    except: pass
    b=next(x for x in M.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
    c=[((int(c[i:i+2],16)/255)**2.2) for i in (1,3,5)]
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if sheen: b.inputs['Sheen Weight'].default_value=sheen
    if em:
        e=[((int(em[i:i+2],16)/255)**2.2) for i in (1,3,5)]
        b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=es
    if alpha<1: b.inputs['Transmission Weight'].default_value=1-alpha
    return M
C={}
def m(hexc,r=.6,me=0,sheen=0):
    k=(hexc,r,me,sheen)
    if k not in C: C[k]=mat(str(k),hexc,r,me,sheen=sheen)
    return C[k]
def fin(o,M,bev=0,seg=3,smooth=True):
    o.data.materials.append(M)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'
    if smooth:
        for p in o.data.polygons: p.use_smooth=True
        if bev: 
            w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def box(x0,y0,z0,x1,y1,z1,M,bev=.012,rot=0):
    me=bpy.data.meshes.new('b'); sx,sy,sz=(x1-x0)/2,(y1-y0)/2,(z1-z0)/2
    v=[(a*sx,b*sy,c*sz) for a in(-1,1) for b in(-1,1) for c in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me.from_pydata(v,[],f); me.update()
    o=bpy.data.objects.new('b',me); S.collection.objects.link(o)
    o.location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); o.rotation_euler[2]=rot
    return fin(o,M,min(bev,sx*.9,sy*.9,sz*.9),3,bev>0)
def cyl(x,y,z0,z1,r,M,r2=None,v=40,bev=0,rot=None):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=z1-z0,location=(x,y,(z0+z1)/2))
    o=bpy.context.object
    if rot: o.rotation_euler=rot
    o.data.materials.append(M)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3
        for p in o.data.polygons:p.use_smooth=True
        o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def sph(x,y,z,r,M,s=(1,1,1),sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=(x,y,z)); o=bpy.context.object; o.scale=s
    o.data.materials.append(M)
    for p in o.data.polygons:p.use_smooth=True
    return o
def tube(pts,r,M):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=3
    s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new('c',c); S.collection.objects.link(o); c.materials.append(M); return o
def cushion(x,y,z,w,d,h,M,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z)); o=bpy.context.object; o.scale=(w,d,h); o.rotation_euler=rot
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=3
    b=o.modifiers.new('b','BEVEL'); b.width=min(w,d,h)*.28; b.segments=2
    o.modifiers.move(1,0)
    o.data.materials.append(M)
    for p in o.data.polygons:p.use_smooth=True
    return o
groups=[]
def grp(n):
    if n not in groups: groups.append(n); VL.lightgroups.add(name=n)
    return n
def light(kind,g,loc,power,col,size=.1,rot=(0,0,0),sy=None,ang=None,spot=None):
    l=bpy.data.lights.new(g,kind); l.energy=power; l.color=col
    if kind=='AREA':
        l.size=size
        if sy: l.shape='RECTANGLE'; l.size_y=sy
    elif kind=='SUN': l.angle=ang or .02
    else: l.shadow_soft_size=size
    if spot: l.spot_size=spot; l.spot_blend=.7
    o=bpy.data.objects.new(g,l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.lightgroup=grp(g)
    if kind=='AREA': o.visible_camera=False
    return o
def glow(o,g,hexc,es):
    M=mat('em'+g+str(es),'#000000',.5,em=hexc,es=es); o.data.materials.clear(); o.data.materials.append(M); o.lightgroup=grp(g); return o
hot={}
def H(n,x,y,z): hot[n]=(x,y,z)
WARM=(1,.66,.33); NEUT=(1,.86,.68); COOL=(.62,.8,1)

# ---- shell ----
W=6.9; D=2.7; FH=2.85; SL=.2; T=.16; PX=3.75
wallL=m('#3f7f78',.85); wallK=m('#c9b458',.85); wallB=m('#a8485a',.85); wallS=m('#4b6f9e',.85)
ext=m('#9fb3ad',.9); slabM=m('#d8ddd4',.8); 
fl1=m('#7a4a30',.35); fl2=m('#8fa39c',.3)
def z(f): return f*(FH+SL)
# plinth
box(-1.55,-1.35,-.5,W+1.35,D+.7,-.1,m('#20302b',.95),.06)
box(-1.5,-1.3,-.12,W+1.3,D+.65,-.06,m('#355040',.95),.02)
box(-.15,-.35,-.1,W+.15,D+.16,0,slabM,.02)
for f,(a,b,fa,fb) in enumerate([(wallL,wallK,fl1,fl2),(wallB,wallS,fl1,m('#6d4631',.4))]):
    zz=z(f)
    # floors
    box(0,0,zz-.001,PX,D,zz+.02,fa,0); box(PX,0,zz-.001,W,D,zz+.02,fb,0)
    # planks
    for i in range(1,14):
        box(i*PX/14-.004,0,zz+.018,i*PX/14+.004,D,zz+.0215,m('#4d2c1b',.6),0)
        if f: box(PX+i*(W-PX)/14-.004,0,zz+.018,PX+i*(W-PX)/14+.004,D,zz+.0215,m('#432a1d',.6),0)
        elif i<9: box(PX+i*(W-PX)/9-.004,0,zz+.018,PX+i*(W-PX)/9+.004,D,zz+.0215,m('#5f7069',.6),0)
    if not f:
        for i in range(1,8): box(PX,i*D/8-.004,zz+.018,W,i*D/8+.004,zz+.0215,m('#5f7069',.6),0)
    top=zz+FH
    # partition
    box(PX-.05,.0,zz,PX+.05,D,top,a,0)
    # slab above
    box(-T,-.04,top,W+T,D+T,top+SL,slabM,.015)
    # side walls: left x=0
    def wallx(x0,x1,mi,win=None):
        if not win: box(x0,0,zz,x1,D,top,mi,0); return
        ya,yb,za,zb=win
        box(x0,0,zz,x1,ya,top,mi,0); box(x0,yb,zz,x1,D,top,mi,0); box(x0,ya,zz,x1,yb,zz+za,mi,0); box(x0,ya,zz+zb,x1,yb,top,mi,0)
    wallx(-.06,0,a,(.8,1.9,.9,2.1) if f==0 else (.7,1.9,.9,2.15)); wallx(-T,-.06,ext,(.8,1.9,.9,2.1) if f==0 else (.7,1.9,.9,2.15))
    box(W,0,zz,W+.06,D,top,b,0); box(W+.06,0,zz,W+T,D,top,ext,0)
def back(x0,x1,zz,M,wins):
    top=zz+FH; xs=x0
    for (a,b,c,d) in wins:
        box(xs,D,zz,a,D+.06,top,M,0); box(a,D,zz,b,D+.06,zz+c,M,0); box(a,D,zz+d,b,D+.06,top,M,0); xs=b
        # frame
        fr=m('#e4e6d8',.5)
        for q in ((a-.05,c-.05,b+.05,c),(a-.05,d,b+.05,d+.05),(a-.05,c,a,d),(b,c,b+.05,d),((a+b)/2-.02,c,(a+b)/2+.02,d)):
            box(q[0],D-.03,zz+q[1],q[2],D+.08,zz+q[3],fr,.005)
        box(a-.12,D-.12,zz+c-.09,b+.12,D+.02,zz+c-.05,fr,.008)
    box(xs,D,zz,x1,D+.06,top,M,0)
back(0,PX-.05,0,wallL,[(1.2,2.5,.95,2.15)]); back(PX+.05,W,0,wallK,[(4.75,5.6,1.25,2.1)])
back(0,PX-.05,z(1),wallB,[]); back(PX+.05,W,z(1),wallS,[(5.0,6.1,.95,2.1)])
# skirting
for f in (0,1):
    box(0,D-.02,z(f)+.02,W,D,z(f)+.12,m('#e4e6d8',.5),0)

# ---- living ----
box(.25,.55,.02,3.0,2.0,.035,m('#d9c25a',.95),.005); box(.4,.68,.03,2.85,1.87,.04,m('#23504c',.95),.005)
def sofa(x,y,w,M,M2):
    box(x,y,.1,x+w,y+.8,.36,M,.05); box(x,y+.6,.1,x+w,y+.82,.84,M,.07)
    box(x-.02,y,.1,x+.16,y+.82,.6,M,.06); box(x+w-.16,y,.1,x+w+.02,y+.82,.6,M,.06)
    n=2; cw=(w-.32)/n
    for i in range(n):
        cushion(x+.16+cw*(i+.5),y+.32,.43,cw*1.04,.66,.2,M); cushion(x+.16+cw*(i+.5),y+.58,.68,cw*1.0,.2,.44,M,(-.18,0,0))
    cushion(x+.36,y+.42,.68,.4,.16,.36,M2,(-.35,.15,.25))
    for a in(.1,w-.1):
        for b in(.1,.7): cyl(x+a,y+b,.02,.12,.025,m('#2a1a12'))
sofa(.75,1.72,1.85,m('#c04a4a',.85,sheen=.4),m('#e3cf6a',.9))
box(1.2,.85,.3,2.3,1.3,.345,m('#5a3420',.3),.015)
for a in(1.27,2.23):
    for b in(.9,1.25): cyl(a,b,.03,.3,.02,m('#2a1a12'))
cyl(1.5,1.1,.345,.42,.045,m('#e8e6da',.3),.05); box(1.85,.95,.345,2.1,1.15,.375,m('#2f6f9e',.7),.005)
# tv on partition side: unit against partition wall x=PX
box(3.18,.5,.02,3.66,1.9,.42,m('#5a3420',.4),.015)
for i in range(3): box(3.165,.54+i*.455,.07,3.19,.54+i*.455+.42,.37,m('#7b4c30',.4),.006)
tv=box(3.5,.55,.55,3.55,1.8,1.27,m('#0b0d0e',.2),.01); scr=box(3.488,.585,.585,3.5,1.765,1.235,m('#0b0d0e',.1),0)
box(3.42,1.05,.42,3.62,1.3,.56,m('#0b0d0e',.3),.01)
glow(scr,'tv','#6fb7ff',5.5); light('AREA','tv',(3.46,1.17,.9),13,(.45,.7,1),1.1,(0,math.radians(-90),0),.6); H('tv',3.5,1.17,.95)
r=box(3.35,2.0,.42,3.6,2.25,.47,m('#e8eae4',.4),.01); [cyl(3.38+i*.18,2.2,.46,.68,.008,m('#e8eae4')) for i in(0,1)]
box(3.18,1.95,.02,3.66,2.4,.42,m('#5a3420',.4),.015)
glow(box(3.342,2.1,.44,3.35,2.13,.455,m('#000000'),0),'router','#5dffa0',60); light('POINT','router',(3.3,2.1,.5),.35,(.3,1,.55),.02); H('router',3.47,2.1,.55)
# tube light on back wall
t=cyl(3.05,D-.07,0,.75,.02,m('#ffffff')); t.rotation_euler=(0,math.pi/2,0); t.location=(3.05,D-.07,2.02); glow(t,'living','#fff1d8',26)
box(2.65,D-.05,1.985,3.45,D,2.06,m('#e8eae4'),.01)
light('AREA','living',(2.6,1.3,2.55),62,NEUT,1.2,(0,0,0),.5); H('living',3.05,D-.07,2.02)
# picture, plant, floor lamp
box(2.75,D-.03,1.2,3.25,D,1.75,m('#1d2f2c'),.008); box(2.8,D-.035,1.25,3.2,D-.03,1.7,m('#d7a5a0'),0); 
def plant(x,y,zz,h,n=11,pot='#d8ddd4',lf='#3e7a4b',s=1):
    cyl(x,y,zz,zz+.28*s,.11*s,m(pot,.6),.15*s,bev=.01); L=m(lf,.5)
    for i in range(n):
        a=i*2.4; l=h*(.65+.35*random.random()); bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object
        me=o.data; bpy.data.objects.remove(o)
        vs=[];fs=[];N=8
        for k in range(N+1):
            t=k/N; w=.075*s*math.sin(math.pi*min(1,t*.93+.06))**.8; rr=.02+l*.62*t**1.5; zz2=zz+.25*s+l*(t-.32*t*t*t)
            c,s_=math.cos(a),math.sin(a)
            for sg in(-1,0,1): vs.append((x+c*rr-s_*w*sg,y+s_*rr+c*w*sg,zz2+(abs(sg)*.02)))
        for k in range(N):
            for q in(0,1): fs.append((k*3+q,k*3+q+1,k*3+q+4,k*3+q+3))
        me2=bpy.data.meshes.new('leaf'); me2.from_pydata(vs,[],fs); ob=bpy.data.objects.new('leaf',me2); S.collection.objects.link(ob); me2.materials.append(L)
        for p in me2.polygons:p.use_smooth=True
plant(.32,2.35,.02,1.0,13)
# curtains
def curtain(x0,x1,zb,zt,y,M):
    n=60; vs=[];fs=[]
    for i in range(n+1):
        x=x0+(x1-x0)*i/n; yy=y+.035*math.sin(i*.95)
        vs+=[(x,yy,zb),(x,yy,zt)]
    for i in range(n): fs.append((2*i,2*i+2,2*i+3,2*i+1))
    me=bpy.data.meshes.new('cu'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('cu',me); S.collection.objects.link(o); me.materials.append(M)
    for p in me.polygons:p.use_smooth=True
curtain(.92,1.3,.15,2.25,D-.1,m('#d9c25a',.9)); curtain(2.4,2.6,.15,2.25,D-.1,m('#d9c25a',.9))
tube([(.85,D-.1,2.27),(2.65,D-.1,2.27)],.012,m('#2a1a12',.4,.5))
# ---- kitchen ----
cab=m('#2f5d50',.5); top_=m('#dfe3dc',.25)
box(PX+.12,D-.62,.1,W-.95,D,.86,cab,.01); box(PX+.1,D-.66,.86,W-.93,D,.9,top_,.008)
for i in range(4): 
    xx=PX+.14+i*.545; box(xx,D-.64,.14,xx+.525,D-.62,.82,m('#376b5c',.5),.008); cyl(xx+.45,D-.655,.6,.72,.008,m('#d8c27a',.3,.8))
box(PX+.12,D-.34,1.62,4.6,D,2.3,cab,.01); 
for i in range(6):  # tiles splash
    pass
box(PX+.1,D-.012,.9,W,D,1.22,m('#e6e9e0',.2),0)
# stove
box(5.05,D-.5,.9,5.65,D-.12,.94,m('#15191a',.2),.008)
for a in(5.2,5.5): cyl(a,D-.3,.94,.955,.075,m('#3a3f40',.4,.8))
cyl(5.2,D-.3,.955,1.1,.1,m('#b9c0c0',.25,.9),.11); cyl(5.2,D-.3,1.1,1.115,.112,m('#b9c0c0',.25,.9)); sph(5.2,D-.3,1.13,.018,m('#15191a'))
cyl(5.5,D-.3,.955,1.0,.085,m('#2a2f30',.4,.4),.125)
for i,(c,h) in enumerate((('#c04a4a',.2),('#d9c25a',.16),('#e8eae4',.13))): cyl(4.0+i*.17,D-.2,.9,.9+h,.06,m(c,.35),bev=.01)
cyl(4.62,D-.25,.9,1.12,.05,m('#b9c0c0',.25,.9),.035)
# shelf w plates
box(5.75,D-.24,1.62,W-.9+.75,D,1.65,m('#7b4c30',.5),.005)
for i in range(6): 
    o=cyl(5.85+i*.07,D-.12,0,.012,.095,m('#e8eae4',.3)); o.location=(5.86+i*.06,D-.12,1.75); o.rotation_euler=(0,math.radians(80),0)
for i in range(3): cyl(6.35+i*.13,D-.12,1.65,1.77,.045,m(['#c04a4a','#d9c25a','#5a8bb0'][i],.4),.05)
# fridge
box(W-.78,D-.72,.04,W-.12,D-.04,1.52,m('#b7c9cc',.3,.25),.04); box(W-.785,D-.735,1.06,W-.115,D-.72,1.07,m('#38484b'),0)
for a,b in((.75,1.0),(1.12,1.38)): cyl(W-.7,D-.76,a,b,.012,m('#e8eae4',.2,.8))
glow(box(W-.35,D-.728,1.3,W-.24,D-.722,1.34,m('#000000'),0),'fridge','#8fe9ff',45); light('POINT','fridge',(W-.3,D-.85,1.32),.6,(.45,.85,1),.03); H('fridge',W-.45,D-.74,1.15)
# RO purifier
box(4.72,D-.2,1.3,4.72+.0,D,1.3,cab,0) if False else None
# dining table
box(4.35,.55,.7,5.75,1.2,.745,m('#7b4c30',.35),.015)
for a in(4.43,5.67):
    for b in(.62,1.13): box(a-.025,b-.025,.02,a+.025,b+.025,.7,m('#7b4c30',.4),.006)
def chair(x,y,f,M,zz=0):
    box(x-.2,y-.2,zz+.42,x+.2,y+.2,zz+.46,M,.015)
    for a in(-.17,.17):
        for b in(-.17,.17): cyl(x+a,y+b,zz+.02,zz+.42,.015,m('#2a1a12'))
    yy=y+.19*f; box(x-.2,yy-.015,zz+.62,x+.2,yy+.015,zz+.88,M,.012)
    for a in(-.17,.17): cyl(x+a,yy,zz+.46,zz+.88,.013,m('#2a1a12'))
chair(4.75,1.42,1,m('#c04a4a',.5)); chair(5.35,1.42,1,m('#c04a4a',.5)); chair(5.0,.3,-1,m('#c04a4a',.5))
cyl(5.05,.88,.745,.8,.14,m('#e8eae4',.3),.19); [sph(5.0+i*.08,.86+(i%2)*.06,.83,.045,m(['#c9403a','#b8c94a','#d9b93a'][i],.35)) for i in range(3)]
# pendant
tube([(5.05,.95,FH),(5.05,.95,1.95)],.006,m('#15191a')); o=cyl(5.05,.95,1.75,1.95,.2,m('#c04a4a',.4),.05); glow(sph(5.05,.95,1.79,.05,m('#ffffff')),'kitchen','#ffdca0',70)
light('POINT','kitchen',(5.05,.95,1.7),42,WARM,.06); light('AREA','kitchen',(5.1,1.2,2.6),16,NEUT,1.2); H('kitchen',5.05,.95,1.82)
# ---- inverter outside right ----
bx=W+.42
box(bx-.2,.35,-.06,bx+.62,1.25,.0,slabM,.01)
box(bx-.1,.45,0,bx+.5,1.1,.42,m('#1d2527',.5),.03); box(bx-.12,.43,.36,bx+.52,1.12,.43,m('#c04a4a',.5),.02)
for a in(bx+.0,bx+.4): cyl(a,.6,.43,.47,.025,m('#d8c27a',.3,.8))
box(bx-.05,.55,.62,bx+.45,.95,.9,m('#e3e7e0',.4),.03); 
for a in(bx-.02,bx+.42): 
    for b in (.6,.9): cyl(a,b,.42,.63,.012,m('#38484b'))
tube([(bx+.0,.6,.47),(bx+.0,.5,.55),(bx+.1,.54,.7)],.012,m('#c04a4a')); tube([(bx+.4,.6,.47),(bx+.42,.5,.56),(bx+.3,.54,.7)],.012,m('#15191a'))
glow(box(bx+.08,.543,.74,bx+.32,.55,.82,m('#000000'),0),'inverter','#ffd257',14); light('POINT','inverter',(bx+.2,.35,.75),1.6,WARM,.05); H('inverter',bx+.2,.55,.6)
# ---- bedroom ----
Z=z(1)
box(.5,.3,Z+.02,3.0,2.2,Z+.035,m('#d9a7a0',.95),.005)
box(.75,.75,Z+.12,2.45,D-.05,Z+.34,m('#5a3420',.45),.02); box(.7,D-.1,Z+.1,2.5,D-.03,Z+1.05,m('#5a3420',.45),.03)
cushion(1.6,1.62,Z+.45,1.72,1.95,.26,m('#e8e6da',.9))
q=cushion(1.6,1.28,Z+.53,1.84,1.35,.2,m('#2f5d7e',.9,sheen=.5)); box(.72,1.82,Z+.6,2.48,1.98,Z+.635,m('#d9c25a',.9),.015)
for a in(1.2,2.0): cushion(a,2.28,Z+.68,.66,.42,.2,m('#e8e6da',.9),(-.45,0,0))
for a in(.2,2.62): box(a,2.2,Z+.05,a+.42,2.6,Z+.5,m('#5a3420',.45),.015)
cyl(2.83,2.4,Z+.5,Z+.72,.05,m('#e8e6da',.4),.03); lam=cyl(2.83,2.4,Z+.72,Z+.95,.15,m('#f3e3b8',.9),.1); 
M=mat('shade','#f3e3b8',.9,em='#ffc46b',es=5); lam.data.materials.clear(); lam.data.materials.append(M); lam.lightgroup=grp('bedlamp')
light('POINT','bedlamp',(2.83,2.32,Z+1.05),13,WARM,.08); light('POINT','bedlamp',(2.83,2.2,Z+.66),5,WARM,.05); H('bedlamp',2.83,2.4,Z+.85)
box(.28,2.3,Z+.5,.5,2.5,Z+.53,m('#c04a4a'),.005); cyl(.42,2.42,Z+.53,Z+.63,.03,m('#b7d3dd',.1),.035)
# AC on back wall
box(.3,D-.24,Z+1.72,1.25,D,Z+2.02,m('#e8eae4',.35),.04); box(.35,D-.248,Z+1.745,1.2,D-.235,Z+1.785,m('#8d9a9a'),0)
glow(box(1.08,D-.247,Z+1.86,1.18,D-.24,Z+1.9,m('#000000'),0),'ac','#8fe9ff',50); light('AREA','ac',(.77,D-.34,Z+1.7),1.8,(.5,.85,1),.8,(math.radians(-25),0,0),.1); H('ac',.77,D-.24,Z+1.87)
# ceiling light bedroom
o=cyl(2.75,1.0,Z+FH-.07,Z+FH,.17,m('#ffffff'),.17,bev=.02); glow(o,'bedroom','#fff1d8',9); light('AREA','bedroom',(2.4,1.2,Z+2.6),50,NEUT,.9); H('bedroom',2.95,.75,Z+2.42)
tube([(2.95,.75,Z+FH),(2.95,.75,Z+2.5)],.006,m('#15191a')); glow(sph(2.95,.75,Z+2.43,.07,m('#ffffff')),'bedroom','#fff1d8',40)
# wardrobe left? on partition
box(3.15,1.35,Z+.03,3.68,2.62,Z+2.05,m('#7b4c30',.45),.015) if False else None
box(3.3,.7,Z+.03,3.68,1.75,Z+.85,m('#7b4c30',.45),.015)
for i in range(3): box(3.285,.73,Z+.08+i*.255,3.3,1.72,Z+.31+i*.255,m('#8f5c3b',.45),.006); sph(3.28,1.22,Z+.2+i*.255,.018,m('#d8c27a',.3,.8))
o=cyl(3.5,1.2,0,.02,.32,m('#d8c27a',.3,.8)); o.location=(3.66,1.2,Z+1.35); o.rotation_euler=(0,math.pi/2,0); o=cyl(3.5,1.2,0,.02,.28,m('#b7c9cc',.03,1)); o.location=(3.648,1.2,Z+1.35); o.rotation_euler=(0,math.pi/2,0)
box(3.4,1.4,Z+.85,3.58,1.6,Z+.97,m('#d9a7a0'),.02)
plant(.3,.35,Z+.02,.7,11,'#c04a4a','#4d8a4f',.9)

# ---- study ----
box(5.0,D-.62,Z+.7,6.5,D-.04,Z+.74,m('#7b4c30',.35),.012)
for a in(5.06,6.44):
    for b in(D-.57,D-.1): cyl(a,b,Z+.02,Z+.7,.02,m('#15191a',.4,.6))
box(6.05,D-.55,Z+.35,6.42,D-.08,Z+.7,m('#5a8bb0',.5),.012)
# laptop facing camera-ish (chair in front) open towards -y
box(5.42,D-.52,Z+.74,5.82,D-.24,Z+.755,m('#a9b4b6',.3,.8),.006)
s=box(5.42,D-.235,Z+.76,5.82,D-.22,Z+1.03,m('#a9b4b6',.3,.8),.006); s2=box(5.435,D-.243,Z+.775,5.805,D-.236,Z+1.015,m('#000000'),0)
glow(s2,'laptop','#a8d4ff',5); light('AREA','laptop',(5.62,D-.27,Z+.92),4.5,(.6,.8,1),.36,(math.radians(-90),0,0),.24); H('laptop',5.62,D-.24,Z+.92)
# desk lamp
cyl(6.2,D-.25,Z+.74,Z+.76,.07,m('#d9c25a',.4)); tube([(6.2,D-.25,Z+.76),(6.3,D-.22,Z+1.02),(6.1,D-.35,Z+1.2)],.01,m('#d9c25a',.4))
o=cyl(6.08,D-.37,Z+1.12,Z+1.22,.09,m('#d9c25a',.4),.03); glow(sph(6.08,D-.37,Z+1.13,.032,m('#ffffff')),'study','#ffdca0',90)
light('SPOT','study',(6.08,D-.37,Z+1.12),34,WARM,.04,spot=2.4); light('AREA','study',(5.4,1.2,Z+2.6),26,NEUT,.9); H('study',6.1,D-.37,Z+1.18)
# books
def books(x0,x1,y,zz,hmax=.24):
    x=x0
    while x<x1-.04:
        w=random.uniform(.02,.045); h=random.uniform(.6,1)*hmax; box(x,y,zz,x+w,y+.15,zz+h,m(random.choice(['#c04a4a','#d9c25a','#2f5d7e','#e8e6da','#3e7a4b','#d9a7a0','#1d2527']),.7),.003); x+=w+.002
for k in range(3):
    zb=Z+1.35+k*.36
    if k<2: box(3.95,D-.2,zb,4.8,D,zb+.025,m('#7b4c30',.5),.004); books(3.98,4.55+.1*k,D-.18,zb+.025)
box(3.87,D-.4,Z+.02,4.75,D-.03,Z+.8,m('#5a3420',.5),.012); books(3.92,4.4,D-.32,Z+.8); sph(4.62,D-.2,Z+.9,.1,m('#5a8bb0',.4))
chair(5.55,1.55,-1,m('#d9c25a',.5),Z)
box(4.2,.45,Z+.02,5.6,1.7,Z+.035,m('#d9c25a',.95),.005); box(4.3,.55,Z+.03,5.5,1.6,Z+.04,m('#8a3f4d',.95),.005)
cushion(4.45,.95,Z+.25,.75,.75,.5,m('#c04a4a',.95)) ; cushion(4.35,1.12,Z+.45,.6,.35,.42,m('#c04a4a',.95),(-.3,0,.3))
curtain(4.88,5.06,Z+.8,Z+2.2,D-.1,m('#e8e6da',.9)); curtain(6.02,6.25,Z+.8,Z+2.2,D-.1,m('#e8e6da',.9)); tube([(4.82,D-.1,Z+2.22),(6.3,D-.1,Z+2.22)],.012,m('#2a1a12'))
plant(6.6,.5,Z+.02,.9,12,'#d8ddd4','#3e7a4b',1)
# ---- terrace ----
R=z(2); 
par=m('#c2cbc3',.85)
box(-T,D-.02,R,W+T,D+T,R+.75,par,.02); box(-T,-.04,R,-T+.12,D+T,R+.75,par,.02); box(W+T-.12,-.04,R,W+T,D+T,R+.75,par,.02)
box(-T,-.04,R,W+T,.06,R+.12,par,.015); box(-T-.03,D-.05,R+.75,W+T+.03,D+T+.03,R+.8,slabM,.012)
box(0,.06,R,W,D,R+.015,m('#9a5a48',.8),0)
for i in range(1,22): box(i*W/22-.004,.06,R+.013,i*W/22+.004,D,R+.018,m('#6b3b30',.8),0)
# tank
for a in(5.7,6.5):
    for b in(1.5,2.3): box(a-.05,b-.05,R,a+.05,b+.05,R+.6,par,.01)
box(5.55,1.35,R+.6,6.65,2.45,R+.68,slabM,.01)
tk=cyl(6.1,1.9,R+.68,R+1.75,.5,m('#1a2224',.45),v=64,bev=.04)
for i in range(5): cyl(6.1,1.9,R+.82+i*.19,R+.86+i*.19,.515,m('#1a2224',.45),v=64,bev=.01)
cyl(6.1,1.9,R+1.75,R+1.9,.42,m('#1a2224',.45),.2,v=64); cyl(6.1,1.9,R+1.9,R+1.96,.17,m('#263033',.45),v=48,bev=.01)
tube([(5.55,1.2,R+.75),(5.4,1.0,R+.75),(5.4,1.0,R+.05)],.025,m('#d8ddd4',.4))
# pump
pm=cyl(5.0,1.0,0,.34,.1,m('#2f6f9e',.4)); pm.location=(5.0,1.0,R+.16); pm.rotation_euler=(0,math.pi/2,0); box(4.85,.88,R,5.15,1.12,R+.06,m('#38484b'),.005); cyl(5.24,1.0,R+.05,R+.29,.09,m('#38484b',.5)); tube([(5.24,1.0,R+.2),(5.4,1.0,R+.2)],.025,m('#d8ddd4'))
glow(sph(4.98,.9,R+.28,.02,m('#000000')),'pump','#ff5a4d',90); light('POINT','pump',(4.98,.8,R+.3),.7,(1,.3,.25),.03); H('pump',5.0,1.0,R+.25)
# charpai
for a in(.5,2.2):
    for b in(1.1,1.95): cyl(a,b,R,R+.45,.035,m('#7b4c30',.5))
for b in(1.1,1.95): tube([(.45,b,R+.38),(2.25,b,R+.38)],.03,m('#7b4c30',.5))
for a in(.5,2.2): tube([(a,1.05,R+.38),(a,2.0,R+.38)],.03,m('#7b4c30',.5))
box(.52,1.12,R+.36,2.18,1.93,R+.385,m('#e3cf6a',.95),0)
for i in range(16): box(.54+i*.103,1.12,R+.384,.56+i*.103,1.93,R+.39,m('#c04a4a',.95),0)
cushion(.78,1.52,R+.45,.36,.6,.16,m('#2f5d7e',.9))
# string lights
P=[(.15,D-.1),(3.5,D-.1),(5.2,D-.1)]
for x,y in P: cyl(x,y,R,R+2.0,.022,m('#38484b',.4,.5))
g=grp('string')
for (xa,ya),(xb,yb) in zip(P,P[1:]):
    pts=[]
    for i in range(25):
        t=i/24; pts.append((xa+(xb-xa)*t,ya+(yb-ya)*t,R+1.95-.42*4*t*(1-t)))
    tube(pts,.006,m('#15191a'))
    for i in range(2,24,3 if xb-xa>2 else 4): 
        p=pts[i]; glow(sph(p[0],p[1],p[2]-.05,.036,m('#000000')),'string','#ffc766',75)
    for t in(.25,.75): 
        p=pts[int(t*24)]; light('POINT','string',(p[0],p[1]-.12,p[2]-.12),5.5,WARM,.1)
H('string',1.8,D-.1,R+1.5)
# laundry
plant(3.0,2.35,R,.7,10,'#c04a4a','#4d8a4f',.9); plant(3.45,2.4,R,.5,9,'#d9c25a','#3e7a4b',.7); plant(4.3,2.35,R,.85,12,'#c04a4a','#3e7a4b',.9)
# ---- outside: tree, compound, step ----
tr=m('#3d2a20',.9); tube([(-1.05,1.9,-.1),(-1.02,1.85,1.5),(-.95,1.9,2.9),(-1.0,2.0,4.0)],.11,tr); tube([(-1.0,1.87,2.2),(-1.25,1.5,3.2)],.06,tr); tube([(-.97,1.9,2.8),(-.75,2.2,3.9)],.05,tr)
lf=[m('#2f5e41',.7),m('#3b7350',.7),m('#28523a',.7)]
lm=bpy.data.meshes.new('lf'); lm.from_pydata([(0,0,0),(.05,.10,.01),(0,.24,-.01),(-.05,.10,.01)],[],[(0,1,2,3)]); 
for mm in range(1100):
    c=random.choice([(-1.0,1.95,4.35,.72),(-1.2,1.5,3.7,.55),(-.8,2.25,4.1,.5),(-1.1,1.9,4.95,.48)])
    d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized()*c[3]*random.random()**.35
    me=lm.copy(); me.materials.append(random.choice(lf)); o=bpy.data.objects.new('l',me); S.collection.objects.link(o)
    o.location=(c[0]+d.x,c[1]+d.y,c[2]+d.z*.8); o.rotation_euler=(random.uniform(-1,1),random.uniform(-1,1),random.uniform(0,6.3)); o.scale=[random.uniform(.8,1.3)]*3
for i,x in enumerate((.6,1.5,2.4,3.3)): box(x-.3,-1.15+.08*(i%2),-.07,x+.3,-.65+.08*(i%2),-.03,m('#8fa39c',.8),.02)
for i in range(26):
    x=random.uniform(-1.4,W+1.2); y=random.choice([random.uniform(-1.2,-.55),random.uniform(D+.3,D+.6)]); 
    if y<0 and .2<x<3.7: continue
    sph(x,y,-.05,random.uniform(.05,.12),random.choice(lf),(1,1,.8),2)
# fans: hub only (blades drawn live)
fans={}
def fan(n,x,y,zz,g):
    tube([(x,y,zz+FH),(x,y,zz+2.3)],.014,m('#d8ddd4',.4)); cyl(x,y,zz+2.21,zz+2.31,.085,m('#d8ddd4',.35,.3),bev=.02); fans[n]=(x,y,zz+2.26); H(n,x,y,zz+2.26)
fan('fan1',1.35,1.25,0,0); fan('fan2',1.95,1.1,Z,0); fan('fan3',5.0,1.1,Z,0)
# ---- lights: moon & dawn ----
light('SUN','moon',(0,0,10),.55,(.42,.62,1),rot=(math.radians(50),math.radians(28),0),ang=.03)
light('AREA','moon',(4,-9,9),230,(.35,.6,1),7,(math.radians(48),0,0))
light('SUN','dawn',(0,0,10),2.4,(1,.72,.5),rot=(math.radians(66),0,math.radians(38)),ang=.03)
light('AREA','dawn',(3,-9,8),1150,(.62,.8,1),9,(math.radians(48),0,0))
W0=bpy.data.worlds.new('w'); S.world=W0; 
try:W0.use_nodes=True
except:pass
bg=next(n for n in W0.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=(.10,.22,.34,1); bg.inputs[1].default_value=.10; W0.lightgroup='moon'
# ---- camera ----
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
el,az=math.radians(13),math.radians(-17); d=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
tgt=Vector((W/2+.1,D/2,3.86)); co.location=tgt+d*30; co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); cam.ortho_scale=10.6; cam.clip_end=100
S.render.engine='CYCLES'; S.cycles.samples=SPP; S.cycles.use_adaptive_sampling=False; S.cycles.use_denoising=False
S.cycles.max_bounces=6; S.cycles.diffuse_bounces=4; S.cycles.caustics_reflective=False; S.cycles.caustics_refractive=False; S.cycles.sample_clamp_indirect=3
S.render.film_transparent=True; S.render.resolution_x=RES; S.render.resolution_y=RES; S.render.threads_mode='AUTO'
VL.cycles.denoising_store_passes=True; VL.use_pass_diffuse_color=True
S.render.use_persistent_data=False
bpy.context.view_layer.update()
def pr(p): v=world_to_camera_view(S,co,Vector(p)); return [round(v.x,4),round(1-v.y,4)]
J={'hot':{k:pr(v) for k,v in hot.items()},'fans':{k:{'c':pr(v),'x':pr((v[0]+.6,v[1],v[2])),'y':pr((v[0],v[1]+.6,v[2]))} for k,v in fans.items()},'groups':groups}
json.dump(J,open(OUT+'.json','w'))
S.render.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(S.render.image_settings,'media_type') else None
S.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth='16'
S.render.filepath=OUT+'.exr'
import time; t0=time.time(); bpy.ops.render.render(write_still=True); print('TIME',time.time()-t0)
