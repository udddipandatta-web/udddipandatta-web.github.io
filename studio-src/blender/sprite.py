import sys,time; sys.path.insert(0,'/home/user/w/b')
from objs import *
# usage: sprite.py <kind:name,...>  serv icons swing 16 frames; hero stills 1 frame; ft 24 frames
for spec in sys.argv[1].split(','):
    kind,n=spec.split(':'); t0=time.time(); reset(); s=bpy.context.scene; studio(.86); area((-3.2,2.2,1.2),(.8,3),130)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.36
    o={f.__name__:f for f in HERO+SERV+[ft]}[n]()
    V=[v.co for v in o.data.vertices]; cz=(max(v.z for v in V)+min(v.z for v in V))/2; cx=(max(v.x for v in V)+min(v.x for v in V))/2; move(o,(-cx,0,-cz))
    r=max(max(math.hypot(v.co.x,v.co.y*.6) for v in o.data.vertices),max(abs(v.co.z) for v in o.data.vertices))
    c=bpy.data.cameras.new('c'); c.lens=85; co=link(bpy.data.objects.new('c',c)); s.camera=co
    N={'serv':16,'still':1,'ft':24}[kind]; w,h={'serv':(256,256),'still':(256,256),'ft':(560,360)}[kind]
    d=r*(2.5 if n in('s_3d','s_brand') else 2.18)/ (36/85) if kind!='ft' else 2.36*r/(36/85)
    el=.30 if n in('s_3d','s_brand') else .14
    co.location=(0,-d*math.cos(el),d*math.sin(el)); co.rotation_euler=(-co.location).to_track_quat('-Z','Y').to_euler()
    s.render.film_transparent=True; s.render.resolution_x,s.render.resolution_y=w,h; s.cycles.samples=40; s.render.image_settings.color_mode='RGBA'
    os.makedirs(W+'spr/'+n,exist_ok=True)
    for i in range(N):
        if kind=='ft': a=-.85+1.7*i/(N-1)
        elif N==1: a=.32
        else: a=.42-.84*i/(N-1)
        o.rotation_euler=(0,0,a); s.render.filepath=W+f'spr/{n}/{i:02d}.png'
        if os.path.exists(s.render.filepath) and os.path.getsize(s.render.filepath)>500: continue
        bpy.ops.render.render(write_still=True)
    print('OK',n,round(time.time()-t0,1),flush=True)
