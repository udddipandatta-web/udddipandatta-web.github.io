# Hero, relit as a dark product film: low key, twin rim lights, anisotropic steel, wet black stone, shallow focus, salt, chilli and leaves in the air.
# python cine.py a b step w h spp out
from toss import *
import os, time
def hero(w,h,spp):
    s=begin(spp,(w,h),False); s.render.fps=FPS; s.view_settings.look='None'
    world('studio',.10,rot=.6,fill=.10)
    L0=area((-3.9,2.9,3.0),(1.0,4.2),700,(1,.90,.78)); area((3.9,2.4,2.6),(.7,4.0),560,(.80,.90,1)); area((-.4,1.2,6.2),(3.4,1.0),330,(1,.97,.92)); area((-3.2,-4.6,3.4),(2.4,1.8),210,(1,.94,.86)); area((2.4,-5.6,1.0),(2.6,.5),16,(1,.95,.9))
    p,O=build()
    m=newm('wet','#0c0c0e',.2); co=coords(m); n=noise(m,co,.9,8,.60,0); g=noise(m,co,26,6,.7); q=bsdf(m); L(m,rng(m,n,.36,.66,.10,.34),q.inputs['Roughness']); L(m,bump(m,g,.10,.008),q.inputs['Normal']); L(m,mix(m,rng(m,n,.35,.7,0,1),'#08080a','#1b1a1c'),q.inputs['Base Color'])
    fl=box(60,40,.1,m,(0,8,-.05),.002); lo=[o for o in s.objects if o.type=='LIGHT' and o.data.energy>=700][0]
    k=bpy.data.collections.new('nofloor'); k.objects.link(fl); lo.light_linking.receiver_collection=k; k.collection_objects[0].light_linking.link_state='EXCLUDE'; s.cycles.max_bounces=5; s.cycles.adaptive_threshold=.05
    b=newm('bk','#26262a',.95); bw=box(60,.1,22,b,(0,9,8),.002)
    sp=bpy.data.lights.new('wash','SPOT'); sp.energy=3600; sp.spot_size=1.5; sp.spot_blend=1; sp.color=(1,.82,.66); so=link(bpy.data.objects.new('wash',sp)); so.location=(2.0,4.2,.3); so.rotation_euler=(Vector((1.9,9,2.2))-Vector(so.location)).to_track_quat('-Z','Y').to_euler()
    return s,p,O
def bits(n=230):
    rn=random.Random(5); salt=newm('salt','#f4f0e8',.35); salt.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.45
    ch=newm('chil','#b3230f',.38,coat=.5); lf=newm('leafm','#1f5a1c',.36,coat=.3); lf.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.12
    def leaf():
        # a small basil leaf: pointed oval, cupped along the vein, curling at the tip
        V=[];F=[];nu,nv=10,6
        for i in range(nu+1):
            u=i/nu; w=.46*math.sin(math.pi*u**.82)**.8 if 0<u<1 else 0
            for j in range(nv+1): v=j/nv*2-1; V.append((v*w,(u-.5)*1.9,.30*abs(v)*w+.20*(u-.5)**2*2+.02*math.sin(u*22)*abs(v)))
        for i in range(nu):
            for j in range(nv): k=i*(nv+1)+j; F.append((k,k+1,k+nv+2,k+nv+1))
        me=bpy.data.meshes.new('leaf'); me.from_pydata(V,[],F); me.materials.append(lf); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); return me
    def flake(m,k):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1); o=C().active_object; me=o.data
        for v in me.vertices: v.co*=rn.uniform(.6,1.2); v.co.z*=k
        me.materials.append(m); bpy.data.objects.remove(o); return me
    ms=[flake(salt,.6) for _ in range(4)],[flake(ch,.16) for _ in range(4)],[leaf()]
    dt=1/FPS; out=[]
    for i in range(n):
        t=0 if i<n*.62 else 1 if i<n*.90 else 2; o=link(bpy.data.objects.new('bit',rn.choice(ms[t]))); k=[rn.uniform(.007,.019),rn.uniform(.018,.036),rn.uniform(.07,.125)][t]; o.scale=(k,)*3
        r=.78*math.sqrt(rn.random()); a=rn.uniform(0,6.283); x0,y0=r*math.cos(a),r*math.sin(a); vz=rn.uniform(4.0,6.9); sx,sy=rn.gauss(0,.62)+x0*.55,rn.gauss(0,.5)+y0*.5; dr=[.0,.25,1.1][t]
        q0=Euler([rn.uniform(0,6.28) for _ in range(3)]).to_quaternion(); ax=Vector([rn.gauss(0,1) for _ in range(3)]).normalized(); om=rn.uniform(3,13); o.rotation_mode='QUATERNION'
        rest=None; z0=.075; x,y,z,vv=x0,y0,0,vz; q=q0
        for f in range(NF):
            if f<=UP: x,y,z=x0,y0,z0+panz(f)[0]; q=q0 if f<9 else q
            elif rest is None:
                vv-=(G+dr*vv)*dt; z+=vv*dt; x+=sx*dt; y+=sy*dt; q=Quaternion(ax,om*dt)@q; d=math.hypot(x,y); fl=(.06+max(0,(d-.8))/.36*.28 if d<1.16 else .006)+(panz(f)[0] if d<1.16 else 0)
                if z<=fl and vv<0: rest=d<1.16; z=fl; dz=fl-(panz(f)[0] if rest else 0); q=Euler((0,0,rn.uniform(0,6))).to_quaternion()
            elif rest: z=dz+panz(f)[0]
            o.location=(x,y,z); o.rotation_quaternion=q; o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_quaternion',frame=f)
def ease(t): t=max(0,min(1,t)); return t*t*(3-2*t)
def cam(s):
    o=camera((0,-9,3),(0,0,1.4),40,2.2); c=o.data; c.dof.aperture_blades=9
    for f in range(NF):
        a=f/TA if f<TA else 1; e=ease((f-TA-4)/(NF-TA-10)); A=Vector((-.75+.55*min(a,1),-8.7+.35*min(a,1),2.35)); B=Vector((-1.25,-4.55,2.25)); p=A.lerp(B,e); t=Vector((.05,0,1.50)).lerp(Vector((.05,0,.42)),e)
        o.location=p; o.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler(); c.shift_x=-.205+.02*e; c.dof.focus_distance=(Vector((0,-.5,1.5)).lerp(Vector((0,-.62,.30)),e)-p).length
        o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f); c.keyframe_insert('shift_x',frame=f); c.dof.keyframe_insert('focus_distance',frame=f)
if __name__=='__main__':
    a,b,st,w,h,spp=map(int,sys.argv[1:7]); out=W+sys.argv[7]; os.makedirs(out,exist_ok=True); s,p,O=hero(w,h,spp); T=json.load(open(W+'toss.json')); anim(p,O,T); bits(); cam(s); s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5
    for f in range(a,min(b,NF),st):
        q=f'{out}/{f:03d}.png'
        if os.path.exists(q): continue
        s.frame_set(f); t=time.time(); shot(q); print(f,round(time.time()-t,1),flush=True)
