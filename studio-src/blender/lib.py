import bpy, math, os
from mathutils import Vector, Matrix
W='/home/user/w/'
def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
INK,BONE,CORAL,GREEN='#131215','#f7f6f2','#ff5d37','#087c55'
M={}
def mat(name,col=None,rough=.45,metal=0,img=None,coat=0,aniso=0,emit=0):
    if name in M: return M[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; p=nt.nodes['Principled BSDF']
    if col: p.inputs['Base Color'].default_value=hexc(col)
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Coat Roughness'].default_value=.12
    if aniso: p.inputs['Anisotropic'].default_value=aniso
    if img:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img); t.extension='CLIP'
        uvn=nt.nodes.new('ShaderNodeUVMap'); uvn.uv_map='img'; nt.links.new(uvn.outputs[0],t.inputs[0])
        nt.links.new(t.outputs[0],p.inputs['Base Color'])
    M[name]=m; return m
def brushed(name,col='#c9ccd0',rough=.28,scale=(2,160,2)):
    if name in M: return M[name]
    m=mat(name,col,rough,1); nt=m.node_tree; p=nt.nodes['Principled BSDF']
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale
    n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; n.inputs['Detail'].default_value=4
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=rough-.1; r.inputs['To Max'].default_value=rough+.16
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.06
    L=nt.links.new; L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],n.inputs[0]); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],p.inputs['Roughness']); L(n.outputs[0],b.inputs['Height']); L(b.outputs[0],p.inputs['Normal'])
    return m
C=lambda:bpy.context
def link(o): C().scene.collection.objects.link(o); return o
def act(o):
    for x in C().selected_objects: x.select_set(False)
    o.select_set(True); C().view_layer.objects.active=o
def tomesh(o):
    dg=C().evaluated_depsgraph_get(); dg.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); n=bpy.data.objects.new(o.name,me); n.matrix_world=o.matrix_world.copy()
    link(n); bpy.data.objects.remove(o); return n
def setm(o,m): o.data.materials.clear(); o.data.materials.append(m); return o
def bake_xf(o): o.data.transform(o.matrix_world); o.matrix_world=Matrix(); return o
def smooth(o,a=35):
    act(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(a)); return o
def rrect(w,h,r,n=8,cx=0,cy=0):
    r=min(r,w/2-1e-4,h/2-1e-4); P=[]
    for (x,y,a) in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):
            t=math.radians(a+90*i/n); P.append((cx+x+r*math.cos(t),cy+y+r*math.sin(t)))
    return P
def circ(r,n=40,cx=0,cy=0): return [(cx+r*math.cos(2*math.pi*i/n),cy+r*math.sin(2*math.pi*i/n)) for i in range(n)]
def ext(polys,d,m,bev=.02,z=0,res=3,name='s'):
    """outlines in x,y -> a slab standing up, facing the viewer (-Y). z = how far its back sits forward"""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=max(d/2-bev,1e-4); cu.bevel_depth=bev; cu.bevel_resolution=res; cu.offset=-bev
    for P in polys:
        s=cu.splines.new('POLY'); s.points.add(len(P)-1)
        for p,q in zip(s.points,P): p.co=(q[0],q[1],0,1)
        s.use_cyclic_u=True
    o=link(bpy.data.objects.new(name,cu)); o=tomesh(o)
    o.matrix_world=Matrix.Rotation(math.pi/2,4,'X')@Matrix.Translation((0,0,z+d/2)); bake_xf(o); setm(o,m); return smooth(o)
def stroke(P,r,m,z=0,cyc=False,res=3):
    """round wire through x,y points, facing the viewer"""
    cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res; cu.use_fill_caps=True
    s=cu.splines.new('POLY'); s.points.add(len(P)-1)
    for p,q in zip(s.points,P): p.co=(q[0],q[1],q[2] if len(q)>2 else 0,1)
    s.use_cyclic_u=cyc
    o=tomesh(link(bpy.data.objects.new('w',cu))); o.matrix_world=Matrix.Rotation(math.pi/2,4,'X')@Matrix.Translation((0,0,z)); bake_xf(o); setm(o,m); return smooth(o,60)
def lathe(prof,m,n=72):
    """profile of (r,z) turned round the Z axis"""
    V=[];F=[]
    for (r,z) in prof:
        for i in range(n): a=2*math.pi*i/n; V.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n): k=(i+1)%n; F.append((j*n+i,j*n+k,(j+1)*n+k,(j+1)*n+i))
    me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); me.validate(); o=link(bpy.data.objects.new('l',me))
    act(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    setm(o,m); return smooth(o,40)
def sphere(r,m,loc=(0,0,0),sc=(1,1,1),seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2,radius=r,location=loc); o=C().active_object; o.scale=sc; C().view_layer.update(); bake_xf(o); setm(o,m); return smooth(o,80)
def cyl(r,h,m,loc=(0,0,0),rot=(0,0,0),bev=.01,n=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=loc,rotation=rot); o=C().active_object
    b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=3; b.limit_method='ANGLE'; o=tomesh(o); bake_xf(o); setm(o,m); return smooth(o)
def plane_img(w,h,m,z=0,cx=0,cy=0,bend=None,n=1):
    """picture facing the viewer; bend(u,v)->forward offset"""
    V=[];F=[];U=[]
    for j in range(n+1):
        for i in range(n+1):
            u,v=i/n,j/n; V.append((cx+(u-.5)*w,-(z+(bend(u,v) if bend else 0)),cy+(v-.5)*h)); U.append((u,v))
    for j in range(n):
        for i in range(n): a=j*(n+1)+i; F.append((a,a+1,a+n+2,a+n+1))
    me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); uv=me.uv_layers.new(name='img')
    for l in me.loops: uv.data[l.index].uv=U[l.vertex_index]
    o=link(bpy.data.objects.new('p',me)); setm(o,m); return smooth(o,80)
def text(s,font,size,d,m,z=0,bev=.01,cx=0,cy=0):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.font=bpy.data.fonts.load(font); cu.size=size; cu.extrude=d/2; cu.bevel_depth=bev; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=4
    o=tomesh(link(bpy.data.objects.new('t',cu))); 
    xs=[v.co.x for v in o.data.vertices]; ys=[v.co.y for v in o.data.vertices]
    o.matrix_world=Matrix.Rotation(math.pi/2,4,'X')@Matrix.Translation((cx-(min(xs)+max(xs))/2,cy-(min(ys)+max(ys))/2,z+d/2)); bake_xf(o); setm(o,m); return smooth(o)
def move(o,loc=(0,0,0),rot=(0,0,0)):
    for x in (o if isinstance(o,list) else [o]):
        x.data.transform(Matrix.Translation(loc)@(Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[1],4,'Y')@Matrix.Rotation(rot[0],4,'X')))
    return o
def join(L,name):
    act(L[0]); 
    for o in L: o.select_set(True)
    if len(L)>1: bpy.ops.object.join()
    o=C().active_object; o.name=name; o.data.name=name; return o
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); M.clear()
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.view_settings.view_transform='Standard'; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','4'))
    s.cycles.max_bounces=5; s.cycles.use_denoising=True
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.86,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.32
def area(loc,size,power,col=(1,1,1),tgt=(0,0,0)):
    l=bpy.data.lights.new('a','AREA'); l.energy=power; l.shape='RECTANGLE'; l.size,l.size_y=size; l.color=col; o=link(bpy.data.objects.new('a',l)); o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def studio(k=1):
    area((-2.6,-3.4,3.6),(2.6,2.6),210*k,(1,.965,.92)); area((3.6,-1.2,1.6),(.9,3.2),95*k,(1,.93,.86)); area((0.3,3,2.6),(3,1),120*k); area((.4,-4,-1.6),(4,1.4),26*k)
