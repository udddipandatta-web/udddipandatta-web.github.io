# The toss: pan dips, flicks, ten things go up, come down under gravity (rigid bodies) and settle.
# python toss.py sim | prev | render a b step size spp out
from props import *
import json, numpy as np, random
from mathutils import Quaternion, Matrix, Euler
FPS=48; UP=14; TA=UP+34            # frame the pan throws; frame of the top
SIM=112; NF=TA+SIM                 # frames
SIZ=dict(bubble=.66,qr=.66,coin=.40,page=.66,painting=.64,shoebox=.66,salon=.70,cooks=.62,ganga=.62,pad=.70)
AP=dict(bubble=(-1.18,.1,2.72),qr=(-.28,.35,3.02),coin=(.42,-.55,2.22),page=(.66,.35,2.98),painting=(-.42,-.35,2.12),shoebox=(1.22,.15,2.36),salon=(-1.12,.0,1.72),cooks=(1.02,.0,1.50),ganga=(-.36,.25,1.32),pad=(.28,-.35,1.30))
AR=dict(bubble=(.1,.12,.35),qr=(-.1,-.16,-.3),coin=(.2,.1,.7),page=(.55,-.15,.25),painting=(.05,.2,.38),shoebox=(.35,.12,-.4),salon=(.1,.45,.15),cooks=(.32,-.25,0),ganga=(-.05,-.22,-.35),pad=(-.5,.15,-.2))
import os; SEED=int(os.environ.get('SEED','8')); rn=random.Random(SEED)
W3={k:Vector((rn.uniform(-1,1)*5.2,rn.uniform(-1,1)*3.6,rn.uniform(-1,1)*4.2)) for k in SIZ}   # spin, radians a second
G=9.81*.62   # the pan is about half a metre across; the shot is a little slow
def fit(o,s):
    r=max((v.co.length for v in o.data.vertices)); k=s/ r /1.0*.62; o.data.transform(Matrix.Scale(k,4)); return o
def build():
    P_=pan(); O={f.__name__:fit(f(),SIZ[f.__name__]) for f in TEN}; return P_,O
def panz(f):
    """height and tilt of the pan: rest, dip, flick, then gives a little as each thing lands"""
    ks=[(0,0,0),(6,-.0,.0),(10,.05,-.06),(UP,.34,.10),(UP+7,.42,.02),(UP+20,.20,0),(UP+34,.16,0),(TA+16,.16,0),(TA+24,.10,.0),(TA+32,.06,.008),(TA+44,.0,0),(999,0,0)]
    for a,b in zip(ks,ks[1:]):
        if a[0]<=f<=b[0]:
            t=(f-a[0])/(b[0]-a[0]); t=t*t*(3-2*t); return a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t
def setpan(p,f):
    z,r=panz(f); p.location=(0,0,z+.045); p.rotation_mode='XYZ'; p.rotation_euler=(0,-r,PR)
PR=-.98
def sim():
    s=begin(8,(400,400)); s.render.fps=FPS; p,O=build(); s.gravity=(0,0,-G)
    bpy.ops.rigidbody.world_add(); w=s.rigidbody_world; w.substeps_per_frame=40; w.solver_iterations=60; w.point_cache.frame_start=1; w.point_cache.frame_end=SIM+1; s.frame_start=1; s.frame_end=SIM+1
    # collider: a thick pan of revolution with an unseen fence above the rim
    pr=[(0,.004),(.76,.004),(.86,.03),(1.09,.285),(1.15,.33),(1.17,.5),(1.75,1.15),(2.3,2.2),(2.4,6),(2.9,6),(2.9,-.4),(0,-.4)]
    c=lathe(pr,newm('c'),40); c.data.name='c'; act(c); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.rigidbody.object_add(type='PASSIVE'); b=c.rigid_body; b.collision_shape='MESH'; b.mesh_source='BASE'; b.kinematic=True; b.friction=.45; b.restitution=.12; b.use_margin=True; b.collision_margin=.006
    for f in range(1,SIM+2): z,_=panz(f-1+TA); c.location=(0,0,z+.045); c.keyframe_insert('location',frame=f)
    dt=1/FPS
    for k,o in O.items():
        act(o); bpy.ops.rigidbody.object_add(type='ACTIVE'); b=o.rigid_body; b.collision_shape='CONVEX_HULL'; b.mass={'coin':.6,'cooks':1.3,'shoebox':1.2}.get(k,.8); b.friction=.5; b.restitution=.16; b.angular_damping=.16; b.linear_damping=.01; b.use_margin=True; b.collision_margin=.008
        o.rotation_mode='QUATERNION'; q=Euler(AR[k]).to_quaternion(); om=W3[k]
        for f in(1,2):
            t=(f-1)*dt; o.location=Vector(AP[k])+Vector((-AP[k][0]*.75*t,-AP[k][1]*.75*t,0)); o.rotation_quaternion=Quaternion(om.normalized(),om.length*t)@q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
        b.kinematic=True; b.keyframe_insert('kinematic',frame=1); b.keyframe_insert('kinematic',frame=2); b.kinematic=False; b.keyframe_insert('kinematic',frame=3)
    D={k:[] for k in O}
    for f in range(1,SIM+2):
        s.frame_set(f); dg=C().evaluated_depsgraph_get()
        for k,o in O.items(): m=o.evaluated_get(dg).matrix_world; D[k].append([*m.translation,*m.to_quaternion()])
    out={}
    for k,t in D.items():
        A=np.array(t); fall=A[:SIM].copy()
        for j in range(SIM-26,SIM):
            h=(j-SIM+26)/26; h=h*h*(3-2*h); e=A[SIM].copy(); e[3:]*=1 if e[3:]@fall[j][3:]>0 else -1; fall[j]=fall[j]*(1-h)+e*h; fall[j][3:]/=np.linalg.norm(fall[j][3:])
        end=A[SIM]; q1=Quaternion(end[3:]); p1=Vector(end[:3]); q0=Euler(AR[k]).to_quaternion(); om=W3[k]; rise=[]
        n=TA-UP; T=n*dt; 
        for f in range(TA):
            z,r=panz(f); 
            if f<=UP:   # carried by the pan
                h=(f-9)/(UP-9); rise.append([p1.x,p1.y,p1.z+z,*q1]); continue
            u=(f-UP)/n; back=-(1-u)*T; qf=Quaternion(om.normalized(),om.length*back)@q0; st=Quaternion(om.normalized(),-om.length*T)@q0
            c=q1@st.inverted(); c=Quaternion() .slerp(c,(1-u)**2*(1+2*u)) if c.w>=0 else Quaternion().slerp(-c,(1-u)**2*(1+2*u)); q=c@qf
            z0=p1.z+panz(UP)[0]; H=AP[k][2]-z0; v=AP[k][0]*.75*dt; e=u*(1.6-.6*u)/1.0
            x=p1.x+(AP[k][0]-p1.x)*e; y=p1.y+(AP[k][1]-p1.y)*e; rise.append([x,y,z0+H*(1-(1-u)**2),*q])
        out[k]=rise+fall.tolist()
    json.dump(out,open(W+f'sim/{SEED}.json','w')); 
    for k,t in out.items(): e=t[-1]; e2=t[-10]; print(k,[round(x,2) for x in e[:3]],'top',round(max(q[2] for q in t),2))
def stage(size,spp,light=1):
    s=begin(spp,(size,size)); s.render.fps=FPS; world('studio',.5,rot=.6); area((-3.6,-2.0,4.6),(3.2,3.6),310,(1,.955,.89)); area((3.9,-.6,2.2),(.5,3.4),110,(.93,.96,1)); area((.4,-5.4,.6),(4,1.4),14,(1,.94,.86)); area((-.9,4.2,1.7),(.5,2.2),45,(1,.97,.93)); p,O=build()
    g=box(14,14,.02,newm('floor','#e9e4d8',.9),(0,0,-.01),.001); g.is_shadow_catcher=True
    camera((0,-9.2,3.9),(.10,0,1.40),72,5.6,(0,-.55,1.0)); return s,p,O
def pose(p,O,T,f):
    i=int(f); a=f-i; setpan(p,f)
    for k,o in O.items():
        A=T[k][min(i,NF-1)]; B=T[k][min(i+1,NF-1)]; o.rotation_mode='QUATERNION'; o.location=Vector(A[:3]).lerp(Vector(B[:3]),a); qa,qb=Quaternion(A[3:]),Quaternion(B[3:]); 
        if qa.dot(qb)<0: qb=-qb
        o.rotation_quaternion=qa.slerp(qb,a)
def anim(p,O,T):
    """keys on every frame, so the shutter sees real movement"""
    last={}
    for f in range(NF):
        setpan(p,f); p.keyframe_insert('location',frame=f); p.keyframe_insert('rotation_euler',frame=f)
        for k,o in O.items():
            A=T[k][f]; o.rotation_mode='QUATERNION'; q=Quaternion(A[3:]); 
            if k in last and last[k].dot(q)<0: q=-q
            last[k]=q; o.location=A[:3]; o.rotation_quaternion=q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
if __name__=='__main__':
    c=sys.argv[1]
    if c=='sim': sim()
    if c=='render':
        a,b,st,size,spp,out=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]),sys.argv[7]
        import os,time; os.makedirs(W+out,exist_ok=True); s,p,O=stage(size,spp); T=json.load(open(W+'toss.json')); anim(p,O,T); s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5
        for f in range(a,min(b,NF),st):
            q=W+f'{out}/{f:03d}.png'
            if os.path.exists(q): continue
            s.frame_set(f); t=time.time(); shot(q); print(f,round(time.time()-t,1),flush=True)
