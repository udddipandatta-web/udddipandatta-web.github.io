import sys,time; sys.path.insert(0,'/home/user/w/b')
from objs import *
OUT=W+'bake/'; os.makedirs(OUT,exist_ok=True)
names=sys.argv[1].split(','); D={f.__name__:f for f in HERO}
for n in names:
    t0=time.time(); reset(); s=bpy.context.scene; studio(1.0); area((-3.2,2.2,1.2),(.8,3),150,(1,1,1))
    o=D[n](); 
    uv=o.data.uv_layers.new(name='bake'); o.data.uv_layers.active=uv; uv.active_render=True
    act(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.006,rotate_method='AXIS_ALIGNED'); bpy.ops.object.mode_set(mode='OBJECT')
    o.data.uv_layers.active=o.data.uv_layers['bake']; o.data.uv_layers['bake'].active_render=True
    R=1024
    im=bpy.data.images.new('b',R,R); im.colorspace_settings.name='sRGB'
    for m in o.data.materials:
        t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.nodes.active=t; t.select=True
    c=bpy.data.cameras.new('c'); co=link(bpy.data.objects.new('c',c)); co.location=(0,-7,1.2); co.rotation_euler=(Vector((0,0,0))-co.location).to_track_quat('-Z','Y').to_euler(); s.camera=co
    rot={'pan':(.50,-.10,-.42)}.get(n,(.1,0,.2)); o.rotation_euler=rot; act(o)
    s.cycles.samples=72 if n!='pan' else 128; s.render.bake.view_from='ACTIVE_CAMERA'; s.render.bake.margin=6; s.cycles.use_denoising=False
    bpy.ops.object.bake(type='COMBINED'); im.filepath_raw=OUT+n+'.png'; im.file_format='PNG'; im.save()
    o.rotation_euler=(0,0,0)
    for l in [l.name for l in o.data.uv_layers if l.name!='bake']: o.data.uv_layers.remove(o.data.uv_layers[l])
    o.data.materials.clear(); m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.links.new(t.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs[0]); o.data.materials.append(m)
    for p in o.data.polygons: p.material_index=0
    act(o); bpy.ops.export_scene.gltf(filepath=OUT+n+'.glb',use_selection=True,export_yup=True,export_normals=False,export_image_format='AUTO')
    print('OK',n,len(o.data.polygons),round(time.time()-t0,1),flush=True)
