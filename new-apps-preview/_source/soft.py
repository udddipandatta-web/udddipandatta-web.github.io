import sys; sys.argv=['x','64','1','/tmp/x']
src=open('/home/user/w/bl/house.py').read().split('# ---- shell ----')[0]; exec(src)
def plant_src():
    s=open('/home/user/w/bl/house.py').read(); a=s.index('def plant('); b=s.index('plant(.32'); return s[a:b]
exec(plant_src())
def grab(): return set(bpy.data.objects)
def pack(name,before):
    obs=[o for o in bpy.data.objects if o not in before]
    dg=bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update()
    new=[]
    for o in obs:
        if o.type not in('MESH','CURVE'): continue
        e=o.evaluated_get(dg); me=bpy.data.meshes.new_from_object(e,depsgraph=dg); me.transform(o.matrix_world)
        n=bpy.data.objects.new('x',me); S.collection.objects.link(n); new.append(n)
    for o in obs: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for n in new: n.select_set(True)
    bpy.context.view_layer.objects.active=new[0]
    if len(new)>1: bpy.ops.object.join()
    o=bpy.context.object; o.name=name; return o
def blob(name,parts,M,vox=.011,smooth=7,tris=5000):
    b=grab()
    for p in parts:
        if p[0]=='e': 
            _,c,r,rot=(p+((0,0,0),))[:4]; bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1,location=c); o=bpy.context.object; o.scale=r; o.rotation_euler=rot
        elif p[0]=='c':
            _,c,r,h,rot=p; bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r,radius2=.004,depth=h,location=c); o=bpy.context.object; o.rotation_euler=rot; o.scale=(1,.55,1)
        elif p[0]=='t':
            pts=p[1]; tube([q[:3] for q in pts],1,M); o=bpy.context.scene.collection.objects[-1]; o.data.bevel_resolution=6; o.data.use_fill_caps=True
            for sp,q in zip(o.data.splines[0].points,pts): sp.radius=q[3]
    o=pack(name,b); o.data.materials.clear(); o.data.materials.append(M)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH'); s.factor=.6; s.iterations=smooth
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); n=len(o.evaluated_get(dg).data.polygons)*2
    d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,tris/n)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    for q in ('r','s','d'): bpy.ops.object.modifier_apply(modifier=q)
    for p in o.data.polygons:p.use_smooth=True
    return o

pink=m('#ff5f9e',.8,0,.5); pk2=m('#ff86b6',.85,0,.5); ink=m('#04281a',.5); white=m('#f3fbf6',.6); cream=m('#e4f3ea',.8); glove=m('#ffd23c',.75,0,.2); blue=m('#1f4fd8',.5); steel=m('#b9c9c4',.35,.6); mint=m('#a9e3c4',.6); yel=m('#ffd84a',.6); wood=m('#c8453a',.55); woodd=m('#a63229',.6); card=m('#d9a673',.9); tape=m('#f0cf9f',.6); dark=m('#0a1f18',.25)

R1=m('#c2183c',.85,0,.6); R2=m('#8f0f2a',.85,0,.6); P1=m('#ffb7c5',.85,0,.4); P2=m('#ff7d97',.8,0,.4); D=m('#3d0614',.6); W1=m('#ffe3e8',.7); BK=[m(c,.7) for c in ('#c2183c','#ffb7c5','#8f0f2a','#ff7d97','#ffe3e8','#e23a5c')]
import random; random.seed(4)
def rug():
    cyl(0,0,0,.05,.95,R1,v=72,bev=.02); cyl(0,0,.05,.06,.7,P1,v=72); cyl(0,0,.06,.07,.45,R2,v=72)
def curtain():
    cyl(0,0,1.93,1.97,.02,D,rot=(0,0,0)) if False else None
    tube([(-1.0,0,1.95),(1.0,0,1.95)],.022,D); sph(-1.02,0,1.95,.045,D); sph(1.02,0,1.95,.045,D)
    for s in(-1,1):
        for i in range(7):
            x=s*(.93-i*.105); r=.062; o=[(x,.0,1.93),(x+s*.01,.02*(i%2),1.2),(x+s*.02,.03*(i%2)-.01,.02)]; tube(o,r,R1 if i%2 else P2)
def sofa2():
    W,Dp,H=1.7,.85,.8
    box(-W/2+.05,-Dp/2+.05,.12,W/2-.05,Dp/2-.02,.32,R1,.03); box(-W/2,-Dp/2,.1,W/2,-Dp/2+.24,H,R1,.09)
    for s in(-1,1): box(min(s*W/2,s*(W/2-.2)),-Dp/2,.1,max(s*W/2,s*(W/2-.2)),Dp/2,.58,R1,.085)
    for x in(-.32,.32): cushion(x,.1,.41,.66,.66,.24,P2); cushion(x,-.13,.64,.64,.24,.42,P2,(.16,0,0))
    for a in(-.75,.75):
        for c in(-.33,.33): cyl(a,c,0,.12,.03,D)
def shelf():
    box(-.6,-.15,0,-.56,.15,1.9,D); box(.56,-.15,0,.6,.15,1.9,D); box(-.58,-.16,0,.58,-.14,1.9,D,0)
    for z in(.04,.5,.96,1.42,1.86):
        box(-.58,-.15,z,.58,.15,z+.035,D,.004)
        if z<1.8:
            x=-.55
            while x<.5:
                w=random.uniform(.035,.075); h=random.uniform(.26,.38); box(x,-.12,z+.036,x+w-.004,random.uniform(.06,.11),z+.036+h,random.choice(BK),.004); x+=w
def panel():
    for i in range(2):
        for j in range(2):
            x=-.66+i*.68; z=.05+j*.9; box(x,-.06,z,x+.62,.04,z+.84,[P1,R1,R2,P2][i*2+j],.03)
def people():
    for x,y,c,k in((-.42,0,R1,1),(.4,.05,P2,.92),(0,-.3,R2,1.05)):
        sph(x,y,1.42*k,.17,P1 if c is not P2 else W1); cyl(x,y,0,1.12*k,.3,c,.17,bev=.05); sph(x,y,1.08*k,.2,c,(1,1,.7))
S.render.engine='CYCLES'; S.cycles.samples=48; S.cycles.use_denoising=False; S.render.film_transparent=True; S.render.resolution_x=S.render.resolution_y=300; S.render.resolution_percentage=100; S.view_settings.view_transform='Standard'; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'
for l in [o for o in bpy.data.objects if o.type in('LIGHT','CAMERA')]: bpy.data.objects.remove(l)
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.75,.8,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
def area_l(loc,p,sz,to=(0,0,.8)):
    d=bpy.data.lights.new('a','AREA'); d.energy=p; d.size=sz; o=bpy.data.objects.new('a',d); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
area_l((-3,3.5,4.5),200,2.2); area_l((3.5,2,2),50,2)
cd=bpy.data.cameras.new('c'); cam=bpy.data.objects.new('c',cd); S.collection.objects.link(cam); S.camera=cam; cd.type='ORTHO'
import os; os.makedirs('/home/user/w/apps/clap/soft',exist_ok=True)
for n,f,sc,zc in [('rug',rug,2.15,.05),('curtain',curtain,2.4,1.0),('sofa',sofa2,2.1,.4),('shelf',shelf,2.25,.95),('panel',panel,2.1,.9),('people',people,2.05,.8)]:
    g=grab(); f(); cd.ortho_scale=sc; v=Vector((1.6,3.2,1.9 if n!='rug' else 2.6)); cam.location=v*2+Vector((0,0,zc)); cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler(); S.render.filepath=f'/tmp/soft_{n}.png'; bpy.ops.render.render(write_still=True)
    for o in [o for o in bpy.data.objects if o not in g]: bpy.data.objects.remove(o)
