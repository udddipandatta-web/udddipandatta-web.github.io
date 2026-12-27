# The pan as a loop: three clips that start and end at rest, so they can follow each other without a cut.
# A: a toss that lands exactly as it began. B: the bigger toss. C: the toss that brings B's landing back to the start of A.
# python loop.py sim SEED | sheet
from toss import *
from sets import phone
import os
LEN=192
SIZ['phone']=.70
AP['coin']=(.22,-.55,2.55); AP['phone']=(.86,-.5,1.98); AR['phone']=(.25,.2,-.45)
KIND=dict(A=dict(UP=22,TA=62,k=.97,xy=.98),B=dict(UP=24,TA=71,k=1.24,xy=1.08))
KS=dict(A=[(0,0,0),(8,0,0),(15,.035,-.10),(22,.34,.20),(29,.44,.08),(42,.20,-.015),(56,.16,0),(76,.16,0),(86,.085,-.02),(95,.10,.006),(110,0,0),(999,0,0)],
        B=[(0,0,0),(8,0,0),(16,.02,-.15),(24,.44,.27),(31,.58,.10),(46,.22,-.02),(66,.18,0),(92,.18,0),(103,.08,-.03),(112,.11,.008),(128,0,0),(999,0,0)])
def panz(f,k):
    ks=KS[k]
    for a,b in zip(ks,ks[1:]):
        if a[0]<=f<=b[0]: t=(f-a[0])/(b[0]-a[0]); t=t*t*(3-2*t); return a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t
def panm(f,k): z,r=panz(f,k); return Matrix.Translation((0,0,z+.045))@Euler((0,-r,PR)).to_matrix().to_4x4()
REST=None
def carry(f,k):
    """how the pan has moved since it was at rest"""
    return panm(f,k)@panm(0,k).inverted()
def apex(k):
    c=KIND[k]; return {n:(p[0]*c['xy'],p[1]*c['xy'],.4+(p[2]-.4)*c['k']) for n,p in AP.items()}
def spin(k,seed):
    r=random.Random(seed*7+(k=='B')); s=1 if k=='A' else 1.25; return {n:Vector((r.uniform(-1,1)*4.6*s,r.uniform(-1,1)*3.2*s,r.uniform(-1,1)*3.8*s)) for n in SIZ}
def build2():
    p=pan(); O={f.__name__:fit(f(),SIZ[f.__name__]) for f in TEN}; ph=phone('momentum-m'); O['phone']=fit(ph,SIZ['phone']); return p,O
def fall(k,seed):
    s=begin(8,(400,400)); s.render.fps=FPS; p,O=build2(); s.gravity=(0,0,-G); TA=KIND[k]['TA']; SIM=LEN-TA-6; A0=apex(k); W3=spin(k,seed)
    bpy.ops.rigidbody.world_add(); w=s.rigidbody_world; w.substeps_per_frame=40; w.solver_iterations=60; w.point_cache.frame_start=1; w.point_cache.frame_end=SIM+1; s.frame_start=1; s.frame_end=SIM+1
    pr=[(0,.004),(.76,.004),(.86,.03),(1.09,.285),(1.15,.33),(1.17,.5),(1.6,1.15),(2.3,2.6),(2.4,7),(2.9,7),(2.9,-.4),(0,-.4)]
    c=lathe(pr,newm('c'),40); act(c); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.rigidbody.object_add(type='PASSIVE'); b=c.rigid_body; b.collision_shape='MESH'; b.mesh_source='BASE'; b.kinematic=True; b.friction=.45; b.restitution=.10; b.use_margin=True; b.collision_margin=.006; c.rotation_mode='QUATERNION'
    for f in range(1,SIM+2): m=panm(f-1+TA,k); c.location=m.translation; c.rotation_quaternion=m.to_quaternion(); c.keyframe_insert('location',frame=f); c.keyframe_insert('rotation_quaternion',frame=f)
    dt=1/FPS
    for n,o in O.items():
        act(o); bpy.ops.rigidbody.object_add(type='ACTIVE'); b=o.rigid_body; b.collision_shape='CONVEX_HULL'; b.mass={'coin':.6,'cooks':1.3,'shoebox':1.2}.get(n,.8); b.friction=.5; b.restitution=.16; b.angular_damping=.18; b.linear_damping=.01; b.use_margin=True; b.collision_margin=.008; o.rotation_mode='QUATERNION'; q=Euler(AR[n]).to_quaternion(); om=W3[n]
        for f in(1,2):
            t=(f-1)*dt; o.location=Vector(A0[n])+Vector((-A0[n][0]*.8*t,-A0[n][1]*.8*t,0)); o.rotation_quaternion=Quaternion(om.normalized(),om.length*t)@q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
        b.kinematic=True; b.keyframe_insert('kinematic',frame=1); b.keyframe_insert('kinematic',frame=2); b.kinematic=False; b.keyframe_insert('kinematic',frame=3)
    D={n:[] for n in O}
    for f in range(1,SIM+2):
        s.frame_set(f); dg=C().evaluated_depsgraph_get()
        for n,o in O.items(): m=o.evaluated_get(dg).matrix_world; D[n].append([*m.translation,*m.to_quaternion()])
    out={}
    for n,t in D.items():
        A=np.array(t)
        for j in range(SIM-20,SIM+1):
            h=(j-SIM+20)/20; h=h*h*(3-2*h); e=A[SIM].copy(); e[3:]*=1 if e[3:]@A[j][3:]>0 else -1; A[j]=A[j]*(1-h)+e*h; A[j][3:]/=np.linalg.norm(A[j][3:])
        out[n]=A.tolist()+[A[-1].tolist()]*(LEN+4-TA-len(A))
    return out
def rise(k,seed,E):
    """from the resting pile E, carried by the pan, then let go and spread out up to the top"""
    U,TA=KIND[k]['UP'],KIND[k]['TA']; A0=apex(k); W3=spin(k,seed); out={}; dt=1/FPS; T=(TA-U)*dt
    for n,e in E.items():
        m0=Matrix.Translation(e[:3])@Quaternion(e[3:]).to_matrix().to_4x4(); L=[]; mu=carry(U,k)@m0; p1=mu.translation; q1=mu.to_quaternion(); q0=Euler(AR[n]).to_quaternion(); om=W3[n]; ax=om.normalized()
        d=q1@(Quaternion(ax,-om.length*T)@q0).inverted(); d=d if d.w>=0 else -d; vx=Vector((-A0[n][0]*.8,-A0[n][1]*.8))*T
        for f in range(TA):
            if f<=U: m=carry(f,k)@m0; L.append([*m.translation,*m.to_quaternion()]); continue
            u=(f-U)/(TA-U); q=Quaternion().slerp(d,(1-u)**2*(1+2*u))@Quaternion(ax,-om.length*T*(1-u))@q0
            # hermite sideways so the speed at the top matches the fall; the height is plain gravity
            h=lambda a,b,v:(2*u**3-3*u**2+1)*a+(u**3-2*u**2+u)*(b-a)*1.6+(-2*u**3+3*u**2)*b+(u**3-u**2)*v
            L.append([h(p1.x,A0[n][0],vx[0]),h(p1.y,A0[n][1],vx[1]),p1.z+(A0[n][2]-p1.z)*(1-(1-u)**2),*q])
        out[n]=L
    return out
if __name__=='__main__':
    if sys.argv[1]=='sim':
        sd=int(sys.argv[2]); k=sys.argv[3]; o=fall(k,sd); json.dump(o,open(W+f'sim/{k}{sd}.json','w')); bad=[n for n,t in o.items() if math.hypot(*t[-1][:2])>1.02 or t[-1][2]<.02 or t[-1][2]>.75]
        mv=max(math.dist(t[-28][:3],t[-1][:3]) for t in o.values()); print(k,sd,'bad',bad,'late move',round(mv,2),'top z',round(max(t[-1][2] for t in o.values()),2),'far',round(max(math.hypot(*t[-1][:2]) for t in o.values()),2),flush=True)
