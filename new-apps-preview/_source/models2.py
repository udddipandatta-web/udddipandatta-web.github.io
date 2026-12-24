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
# every thing: x = long side, back at -y, base at z 0, nominal size in metres
def sofa():
    W,D,H,A,B=2.0,.88,.82,.6,.25
    box(-W/2,-D/2,.09,W/2,D/2,.3,pink,.04); box(-W/2,-D/2,.09,W/2,-D/2+B-.02,H-.03,pink,.09)
    for s in(-1,1): box(min(s*W/2,s*(W/2-.19)),-D/2,.09,max(s*W/2,s*(W/2-.19)),D/2,A,pink,.085)
    n=3; cw=(W-.4)/n
    for i in range(n):
        x=-W/2+.2+cw*(i+.5); cushion(x,.1,.385,cw*1.06,.7,.23,pk2); cushion(x,-.15,.64,cw*1.05,.24,.42,pk2,(.16,0,0))
    for a in(-W/2+.1,W/2-.1):
        for c in(-D/2+.1,D/2-.1): cyl(a,c,0,.1,.03,ink)
def mattress():
    W,D,H=1.9,1.5,.2; box(-W/2,-D/2,0,W/2,D/2,H,white,.07); 
    for z in(.045,.155): box(-W/2-.004,-D/2-.004,z-.007,W/2+.004,D/2+.004,z+.007,blue,.006)
    for i in range(6):
        for j in range(5): sph(-W/2+W*(i+.5)/6,-D/2+D*(j+.5)/5,H,.02,blue,(1,1,.3))
def fridge():
    W,D,H=.7,.72,1.75; box(-W/2,-D/2,.03,W/2,D/2-.06,H,mint,.05); box(-W/2,D/2-.055,.05,W/2,D/2,1.12,mint,.03); box(-W/2,D/2-.055,1.135,W/2,D/2,H,mint,.03)
    box(-W/2+.05,D/2-.005,.8,-W/2+.08,D/2+.0,1.06,steel,.01); box(-W/2+.05,D/2-.005,1.2,-W/2+.08,D/2+.0,1.42,steel,.01); box(-W/2+.05,-D/2+.05,0,W/2-.05,D/2-.1,.04,ink,0)
def wardrobe():
    W,D,H=1.2,.6,1.95; box(-W/2,-D/2,.0,W/2,D/2-.02,H,wood,.015)
    for s in(-1,1): box(min(s*.005,s*(W/2-.02)),D/2-.022,.12,max(s*.005,s*(W/2-.02)),D/2-.003,H-.04,woodd,.008); sph(s*.05,D/2-.006,1.0,.018,yel,(1,.4,1))
def table():
    W,D,H=1.8,.9,.75; box(-W/2,-D/2,H-.05,W/2,D/2,H,yel,.02)
    for a in(-W/2+.08,W/2-.08):
        for c in(-D/2+.08,D/2-.08): box(a-.03,c-.03,0,a+.03,c+.03,H-.04,ink,.01)
    box(-W/2+.08,-D/2+.07,H-.12,W/2-.08,-D/2+.09,H-.05,ink,0); box(-W/2+.08,D/2-.09,H-.12,W/2-.08,D/2-.07,H-.05,ink,0)
def washer():
    W,D,H=.6,.6,.85; box(-W/2,-D/2,.02,W/2,D/2-.015,H,white,.025); box(-W/2+.03,D/2-.02,H-.14,W/2-.03,D/2-.008,H-.03,mint,.01)
    bpy.ops.mesh.primitive_torus_add(location=(0,D/2-.012,.42),rotation=(math.pi/2,0,0),major_radius=.17,minor_radius=.02,major_segments=48,minor_segments=12); o=bpy.context.object; o.scale=(1,1,.5); o.data.materials.append(steel)
    for q in o.data.polygons:q.use_smooth=True
    sph(0,D/2-.03,.42,.16,dark,(1,.12,1)); sph(W/2-.1,D/2-.008,H-.085,.028,ink,(1,.25,1)); box(-W/2+.05,-D/2+.05,0,W/2-.05,D/2-.05,.03,ink,0)
def carton():
    W,D,H=1.0,.6,.6; box(-W/2,-D/2,0,W/2,D/2,H,card,.008); box(-W/2-.002,-.035,-.0,W/2+.002,.035,H+.002,tape,.002); box(-.006,-D/2-.001,H-.004,.006,D/2+.001,H+.0015,ink,0)
for n,f in [('sofa',sofa),('mattress',mattress),('fridge',fridge),('wardrobe',wardrobe),('table',table),('washer',washer),('box',carton)]:
    g=grab(); f(); pack(n,g)
# cotton glove: holds an edge from outside. palm faces +y (towards the thing), fingers curl under it, cuff goes down and out
b=[('e',(0,0,0),(.05,.026,.052)),('e',(0,-.006,-.012),(.046,.03,.045))]
for i in range(4):
    x=-.036+i*.024; l=[.92,1,.98,.85][i]; b.append(('t',[(x,0,.035,.0135),(x*1.05,-.002,.07*l,.0135),(x*1.08,.022*l,.092*l,.013),(x*1.08,.05*l,.09*l,.0125)]))
b.append(('t',[(.036,.002,-.02,.016),(.066,.012,.004,.0145),(.078,.034,.022,.013)]))
blob('glove',b,glove,.0055,5,2600)
g=grab(); 
cyl(0,-.004,-.085,-.045,.044,ink,.04,bev=.008); cyl(0,-.004,-.24,-.075,.033,ink,.037,bev=.02)
pack('cuff',g)

#TAIL
bpy.ops.export_scene.gltf(filepath='/home/user/w/bl/squeeze.glb',export_format='GLB',export_apply=True,export_texcoords=False,export_animations=False)
