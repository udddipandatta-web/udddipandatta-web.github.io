# The pan toss as a real one: the pan is pushed away, snapped back and up, and everything else is physics.
# A chain of tosses is simulated in one go; a loop is cut from two that follow each other: the rise that starts from a
# pile, and the fall that made that same pile. Both are joined high in the air, where nothing touches anything.
# python flip.py sim K SEED TOSSES | pick K SEED
import sys, os; ARGS=sys.argv[1:]; sys.argv=['x']
from loop import *
from scipy.interpolate import PchipInterpolator, CubicSpline
FPS=48; G=float(os.environ.get('GR','20')); N=176
SETS=dict(
 A=dict(k=[(0,0,0,0),(12,0,0,0),(22,-.20,.10,.05),(29,-.36,.16,.03),(37,-.10,.80,-.20),(42,.04,.92,-.16),(54,.04,.50,-.02),(68,0,.34,0),(78,0,.32,0),(88,0,.14,0),(99,0,.07,0),(114,0,0,0),(176,0,0,0)],air=(46,68)),
 B=dict(k=[(0,0,0,0),(12,0,0,0),(23,-.26,.10,.07),(31,-.44,.16,.04),(39,-.10,1.02,-.22),(44,.05,1.18,-.17),(58,.05,.56,-.02),(76,0,.34,0),(90,0,.32,0),(100,0,.12,0),(112,0,.07,0),(126,0,0,0),(176,0,0,0)],air=(50,78)))
_c={}
def pan3(f,k):
    if k not in _c: a=np.array(SETS[k]['k'],float); _c[k]=PchipInterpolator(a[:,0],a[:,1:])
    return _c[k](min(max(f,0),N))
def panm2(f,k): x,z,r=pan3(f,k); return Matrix.Translation((x,0,z+.045))@Euler((0,-r,PR)).to_matrix().to_4x4()
def world_(s,end):
    s.gravity=(0,0,-G); bpy.ops.rigidbody.world_add(); w=s.rigidbody_world; w.substeps_per_frame=30; w.solver_iterations=40; w.point_cache.frame_start=1; w.point_cache.frame_end=end; s.frame_start=1; s.frame_end=end
def sim(k,seed,n):
    s=begin(8,(400,400)); s.render.fps=FPS; p,O=build2(); end=n*N+1; world_(s,end); rn=random.Random(seed)
    pr=[(0,.004),(.76,.004),(.86,.03),(1.09,.285),(1.15,.33),(1.17,.42),(1.42,1.0),(1.75,2.0),(1.95,3.0),(2.0,8),(2.6,8),(2.6,-.4),(0,-.4)]
    c=lathe(pr,newm('c'),40); act(c); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.rigidbody.object_add(type='PASSIVE'); b=c.rigid_body; b.collision_shape='MESH'; b.mesh_source='BASE'; b.kinematic=True; b.friction=.38; b.restitution=.08; b.use_margin=True; b.collision_margin=.006; c.rotation_mode='QUATERNION'
    for f in range(1,end+1): m=panm2((f-1)%N,k); c.location=m.translation; c.rotation_quaternion=m.to_quaternion(); c.keyframe_insert('location',frame=f); c.keyframe_insert('rotation_quaternion',frame=f)
    E=json.load(open(W+'sim/A1.json'))
    for nme,o in O.items():
        act(o); bpy.ops.rigidbody.object_add(type='ACTIVE'); b=o.rigid_body; b.collision_shape='CONVEX_HULL'; b.mass={'coin':.6,'cooks':1.3,'shoebox':1.2}.get(nme,.8); b.friction=.42; b.restitution=.14; b.angular_damping=.25; b.linear_damping=.01; b.use_margin=True; b.collision_margin=.008; o.rotation_mode='QUATERNION'
        e=E[nme][-1]; o.location=Vector(e[:3])+Vector((rn.uniform(-.02,.02),rn.uniform(-.02,.02),.01)); o.rotation_quaternion=e[3:]
    D={nme:[] for nme in O}
    for f in range(1,end+1):
        s.frame_set(f); dg=C().evaluated_depsgraph_get()
        for nme,o in O.items(): m=o.evaluated_get(dg).matrix_world; D[nme].append([*m.translation,*m.to_quaternion()])
    json.dump(D,open(W+f'sim/F{k}{seed}.json','w'))
    for t in range(n):
        L={a:np.array(v[t*N:(t+1)*N+1]) for a,v in D.items()}; top={a:round(v[:,2].max(),2) for a,v in L.items()}; out=[a for a,v in L.items() if math.hypot(*v[-1,:2])>1.02 or not .02<v[-1,2]<.8]; still=max(np.abs(v[140]-v[-1])[:3].max() for v in L.values())
        print(k,seed,t,'out',out,'still',round(still,3),'top',sorted(top.values()),flush=True)
if __name__=='__main__' and ARGS[0]=='sim': sim(ARGS[1],int(ARGS[2]),int(ARGS[3]))
def splice(k,seed):
    """best pair in the chain: rise of toss i, fall of toss i-1 (which made the pile that i starts from)"""
    D={a:np.array(v) for a,v in json.load(open(W+f'sim/F{k}{seed}.json')).items()}; n=(len(D['coin'])-1)//N; a,b=SETS[k]['air']; best=[]
    ok=lambda t:all(math.hypot(*v[(t+1)*N,:2])<1.02 and .02<v[(t+1)*N,2]<.85 for v in D.values())
    for i in range(1,n):
        if not(ok(i-1)): continue
        cost=0; low=9
        for v in D.values():
            r,f=v[i*N:(i+1)*N+1],v[(i-1)*N:i*N+1]; m=(a+b)//2; cost+=np.abs(r[m,:3]-f[m,:3]).sum()+.35*math.acos(min(1,abs(float(r[m,3:]@f[m,3:]))))
        best.append((round(cost,2),i))
    best.sort(); return best,D
def cut(k,seed,i,D):
    a,b=SETS[k]['air']; T={}
    for nme,v in D.items():
        r,f=v[i*N:(i+1)*N+1],v[(i-1)*N:i*N+1]; L=[]
        for t in range(N+1):
            u=max(0,min(1,(t-a)/(b-a))); u=u**3*(10-15*u+6*u*u); q=Quaternion(r[t,3:]); p=Quaternion(f[t,3:]); p=p if q.dot(p)>=0 else -p; L.append([*(r[t,:3]*(1-u)+f[t,:3]*u),*q.slerp(p,u)])
        T[nme]=L
    json.dump(T,open(W+f'sim/L{k}.json','w')); return T
if __name__=='__main__' and ARGS[0]=='pick':
    al=[]
    for s in map(int,ARGS[2].split(',')):
        try: best,D=splice(ARGS[1],s)
        except FileNotFoundError: continue
        al+=[(c,i,s) for c,i in best]; print(s,best)
    c,i,s=min(al); _,D=splice(ARGS[1],s); cut(ARGS[1],s,i,D); print('chose',ARGS[1],s,i,c)
def render(k,a,b,st,w,h,spp,out):
    import cine, loopr; T=json.load(open(W+f'sim/L{k}.json')); loopr.G=G; loopr.FPS=FPS; loopr.LEN=N-4; loopr.TS=float(os.environ.get('TS','.50')); loopr.KIND['A']['UP']=loopr.KIND['B']['UP']=40 if k=='A' else 42
    pm=lambda f,_:panm2(f,k); loopr.carry=lambda f,_:panm2(f,k)@panm2(0,k).inverted(); loopr.panm=pm; loopr.LEN=N-4; loopr.track=lambda clip:({n:v for n,v in T.items()},k)
    s=loopr.setup('A' if k=='A' else 'B',w,h,spp); s.render.use_border=True; s.render.use_crop_to_border=False; s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y=.42,1,.0,1; s.render.use_motion_blur=True; s.render.motion_blur_shutter=1.0
    os.makedirs(W+out,exist_ok=True)
    for f in [0]+list(range(a,b,st)):
        q=W+f'{out}/{k}{f:03d}.png'
        if os.path.exists(q): continue
        s.frame_set(f); t=time.time(); shot(q); print(k,f,round(time.time()-t,1),flush=True)
if __name__=='__main__' and ARGS[0]=='render':
    import time; render(ARGS[1],*map(int,ARGS[2:8]),ARGS[8])
