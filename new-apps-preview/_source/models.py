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
fur=m('#14161b',.62,0,.35)
def arc(cx,cy,r,a0,a1,n,z,r0,r1): 
    return [(cx+r*math.cos(a0+(a1-a0)*i/(n-1)),cy+r*math.sin(a0+(a1-a0)*i/(n-1)),z,r0+(r1-r0)*i/(n-1)) for i in range(n)]
def head(c,yaw=0,pitch=0,s=1):
    R=Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(pitch,4,'X'); T=Vector(c)
    q=lambda x,y,z: tuple(T+R@Vector((x*s,y*s,z*s)))
    e=lambda x,y,z: (pitch+x,y,yaw+z)
    return [('e',q(0,0,0),(.082*s,.074*s,.068*s),(pitch,0,yaw)),('e',q(0,-.058,-.02),(.04*s,.034*s,.028*s),(pitch,0,yaw)),
            ('e',q(-.035,-.02,-.018),(.045*s,.045*s,.04*s)),('e',q(.035,-.02,-.018),(.045*s,.045*s,.04*s)),
            ('c',q(-.048,.008,.075),.036*s,.085*s,e(0,-.28,0)),('c',q(.048,.008,.075),.036*s,.085*s,e(0,.28,0))],q
# curled
b=[]
for i in range(13):
    t=i/12; a=-2.2+t*4.3; rr=.125; w=.072+.05*math.sin(math.pi*min(1,t*1.05))**.8
    b.append(('e',(rr*math.cos(a),rr*math.sin(a),.085+.02*math.sin(t*3.1)),(w,w,w*.92)))
b+=[('e',(0,0,.07),(.13,.13,.07))]
h,cq=head((.085,-.165,.135),.35,.18,1.12); b+=h; b.append(('e',(.1,-.1,.1),(.09,.09,.07)))
b.append(('t',arc(0,0,.215,-2.5,-.55,14,.035,.032,.02))); b.append(('e',(.0,-.215,.03),(.05,.035,.026)))
blob('cat_curl',b,fur)
g=grab(); lid=m('#8fb0e6',.6)
for sd in(-1,1):
    tube([cq(sd*.032+.017*math.cos(a),-.0745-.002*math.sin(a),.012-.011*math.sin(a)) for a in [i*math.pi/6 for i in range(7)]],.0032,lid)
_c=cq(0,-.0925,-.012); sph(_c[0],_c[1],_c[2],.008,m('#d98a94',.5),(1.3,.7,.8)); pack('cat_curl_face',g)
# sit, facing -y
b=[('e',(0,.07,.12),(.115,.14,.12)),('e',(0,.03,.22),(.09,.1,.14),(.25,0,0)),('e',(0,-.02,.31),(.07,.075,.1),(.2,0,0)),
   ('e',(-.085,.03,.06),(.05,.1,.06)),('e',(.085,.03,.06),(.05,.1,.06)),('e',(-.08,-.06,.022),(.032,.05,.024)),('e',(.08,-.06,.022),(.032,.05,.024))]
for s in(-1,1): b.append(('t',[(s*.042,-.03,.3,.036),(s*.04,-.062,.17,.027),(s*.038,-.075,.05,.023),(s*.038,-.08,.02,.025)])); b.append(('e',(s*.038,-.098,.018),(.028,.036,.019)))
h,q=head((0,-.05,.435),0,0,1.0); b+=h
b.append(('t',arc(.02,.03,.19,1.7,-.7,16,.03,.03,.018)))
blob('cat_sit',b,fur)
eye=m('#ffd21f',.2); pup=m('#050608',.1); nose=m('#d98a94',.5)
g=grab()
for s in(-1,1):
    sph(s*.032,-.05-.066,.447,.0165,eye,(1,.5,1)); sph(s*.032,-.05-.0735,.447,.0085,pup,(.55,.5,1.5))
sph(0,-.05-.091,.423,.0075,nose,(1.3,.7,.8)); pack('cat_sit_face',g)
# walk: body facing -y, legs separate
b=[('e',(0,-.1,.25),(.075,.12,.08)),('e',(0,.03,.255),(.078,.15,.08)),('e',(0,.15,.25),(.08,.1,.085)),('t',[(0,-.17,.28,.06),(0,-.25,.33,.05)])]
h,q=head((0,-.285,.355),0,0,1.0); b+=h; blob('cat_body',b,fur)
g=grab()
for s in(-1,1): sph(s*.032,-.285-.066,.367,.0165,eye,(1,.5,1)); sph(s*.032,-.285-.0735,.367,.0085,pup,(.55,.5,1.5))
sph(0,-.285-.091,.343,.0075,nose,(1.3,.7,.8)); pack('cat_body_face',g)
blob('cat_leg',[('t',[(0,0,0,.042),(0,.006,-.09,.03),(0,-.004,-.18,.021),(0,-.006,-.21,.022)]),('e',(0,-.022,-.212),(.024,.036,.018))],fur,.007,5,900)
blob('cat_tail',[('t',[(0,0,0,.028),(0,.09,.03,.026),(0,.16,.12,.024),(0,.17,.23,.022),(0,.13,.32,.019)])],fur,.008,5,900)
# ---- furniture (origin = floor centre) ----
wood=m('#e9f1f2',.45); blue=m('#1d56c9',.85,0,.3); white=m('#f4f8f7',.9); yel=m('#ffd21f',.85); ink=m('#101a33',.5); deep=m('#143c96',.85)
g=grab(); W,L=1.5,2.0
box(-W/2,-L/2,.14,W/2,L/2,.32,ink,.03); box(-W/2-.03,L/2-.07,.1,W/2+.03,L/2,.95,ink,.035)
for a in(-1,1):
    for c in(-1,1): cyl(a*(W/2-.08),c*(L/2-.1),0,.15,.025,ink)
cushion(0,-.02,.43,W*.98,L*.97,.25,white); cushion(0,-.3,.5,W*1.05,L*.72,.2,blue); box(-W*.52,.02,.565,W*.52,.22,.605,yel,.018)
for a in(-.36,.36): cushion(a,L/2-.32,.62,.62,.4,.17,white,(-.35,0,0))
pack('bed',g)
g=grab(); w=1.9
box(-w/2,-.42,.1,w/2,.42,.34,blue,.05); box(-w/2,.2,.1,w/2,.44,.8,blue,.08)
for s in(-1,1): box(s*w/2-(.17 if s>0 else 0),-.42,.1,s*w/2+(.17 if s<0 else 0),.44,.58,blue,.07)
cw=(w-.34)/2
for i in(-.5,.5): cushion(i*cw,-.1,.41,cw*1.03,.66,.2,blue); cushion(i*cw,.17,.64,cw,.2,.42,blue,(-.18,0,0))
cushion(-.55,.0,.64,.42,.16,.38,yel,(-.35,.1,.2))
for a in(-w/2+.12,w/2-.12):
    for c in(-.34,.34): cyl(a,c,0,.12,.025,ink)
pack('sofa',g)
g=grab()
box(-.65,-.3,.7,.65,.3,.735,wood,.012)
for a in(-.6,.6):
    for c in(-.25,.25): cyl(a,c,0,.7,.018,ink)
box(-.2,-.02,.735,.2,.24,.75,m('#8fa0ad',.3,.6),.006); o=box(-.2,.235,.75,.2,.25,1.0,m('#8fa0ad',.3,.6),.006); box(-.185,.228,.765,.185,.236,.985,ink,0)
cyl(.45,.1,.735,.83,.04,yel); 
for k in range(3): box(-.55,-.02,.735+k*.03,-.32,.2,.763+k*.03,[blue,yel,white][k],.004)
box(-.21,-.72,.43,.21,-.32,.47,yel,.02); box(-.21,-.74,.62,.21,-.71,.9,yel,.015)
for a in(-.18,.18):
    for c in(-.69,-.36): cyl(a,c,0,.43,.014,ink)
    cyl(a,-.725,.45,.9,.013,ink)
pack('desk',g)
g=grab(); random.seed(8); plant(0,0,0,1.0,15,'#1d56c9','#2f9e5a',1.15); pack('plant',g)
g=grab(); 
for (z0,rr,c) in ((0,.95,yel),(.004,.72,white),(.008,.5,yel)): cyl(0,0,z0,z0+.012,rr,c,v=72)
pack('rug',g)
for o in S.collection.objects:
    if o.name.startswith('cat'): o.data.materials.clear() if False else None
for o in bpy.data.objects: print(o.name,len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath='/home/user/w/bl/sunpatch.glb',export_format='GLB',export_apply=True,export_texcoords=False,export_animations=False)
