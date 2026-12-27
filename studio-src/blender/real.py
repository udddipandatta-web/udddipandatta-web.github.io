# Materials and light for the photographed set: PBR metals, plastics, paper, wood, with wear. Cycles only.
import sys; sys.path.insert(0,'/home/user/w/b')
from lib import *
import lib
def N(m,t,**kw):
    n=m.node_tree.nodes.new(t)
    for k,v in kw.items():
        if k.startswith('i_'): n.inputs[k[2:].replace('_',' ')].default_value=v
        else: setattr(n,k,v)
    return n
def L(m,a,b): m.node_tree.links.new(a,b)
def bsdf(m): return m.node_tree.nodes['Principled BSDF']
def coords(m,scale=(1,1,1),kind='Object'):
    tc=N(m,'ShaderNodeTexCoord'); mp=N(m,'ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; L(m,tc.outputs[kind],mp.inputs[0]); return mp.outputs[0]
def noise(m,co,scale,detail=6,rough=.6,dist=0):
    n=N(m,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough; n.inputs['Distortion'].default_value=dist; L(m,co,n.inputs['Vector']); return n.outputs[0]
def rng(m,v,a,b,c,d,clamp=True):
    r=N(m,'ShaderNodeMapRange'); r.clamp=clamp
    for k,x in zip(('From Min','From Max','To Min','To Max'),(a,b,c,d)): r.inputs[k].default_value=x
    L(m,v,r.inputs['Value']); return r.outputs[0]
def math2(m,op,a,b):
    n=N(m,'ShaderNodeMath'); n.operation=op
    for i,x in enumerate((a,b)):
        if isinstance(x,(int,float)): n.inputs[i].default_value=x
        else: L(m,x,n.inputs[i])
    return n.outputs[0]
def mix(m,f,a,b,blend='MIX'):
    n=N(m,'ShaderNodeMix'); n.data_type='RGBA'; n.blend_type=blend
    for s,x in ((0,f),(6,a),(7,b)):
        if isinstance(x,(int,float)): n.inputs[s].default_value=x
        elif isinstance(x,tuple): n.inputs[s].default_value=x
        elif isinstance(x,str): n.inputs[s].default_value=hexc(x)
        else: L(m,x,n.inputs[s])
    return n.outputs[2]
def bump(m,h,strength,dist=.01,nrm=None):
    b=N(m,'ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist; L(m,h,b.inputs['Height'])
    if nrm: L(m,nrm,b.inputs['Normal'])
    return b.outputs[0]
def edge(m,r=.02,lo=.02,hi=.2):
    """worn edges: where a rounded normal leaves the real one"""
    bv=N(m,'ShaderNodeBevel'); bv.samples=4; bv.inputs['Radius'].default_value=r; g=N(m,'ShaderNodeNewGeometry'); d=N(m,'ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'
    L(m,bv.outputs[0],d.inputs[0]); L(m,g.outputs['Normal'],d.inputs[1]); v=math2(m,'SUBTRACT',1,d.outputs['Value'])
    n=noise(m,coords(m),9,5); return math2(m,'MULTIPLY',rng(m,v,lo,hi,0,1),rng(m,n,.38,.6,0,1))
def smudge(m,co=None):
    """finger marks and wipes: patches where the metal is a little duller"""
    co=co or coords(m); a=rng(m,noise(m,co,2.2,3,.5,1.2),.5,.66,0,1)
    w=N(m,'ShaderNodeTexWave'); w.wave_type='RINGS'; w.inputs['Scale'].default_value=26; w.inputs['Distortion'].default_value=3.2; w.inputs['Detail'].default_value=1; L(m,co,w.inputs['Vector'])
    v=N(m,'ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=2.7; L(m,co,v.inputs['Vector']); spot=rng(m,v.outputs['Distance'],.10,.17,1,0)
    return math2(m,'MAXIMUM',math2(m,'MULTIPLY',a,.6),math2(m,'MULTIPLY',spot,rng(m,w.outputs['Fac'],.3,.7,.35,1)))
def newm(name,col='#888888',rough=.5,metal=0,**kw): return lib.mat(name,col,rough,metal,**kw)
def done(name): return name in M
def steel(name='steel',col='#c9c6c0',rough=.24,brush=(2,160,2),spread=.13,bmp=.05,fing=.16,tint=None,radial=False):
    if done(name): return M[name]
    m=newm(name,col,rough,1); p=bsdf(m)
    if radial:   # turned metal: the brush marks run round the centre
        co=coords(m); s=N(m,'ShaderNodeSeparateXYZ'); L(m,co,s.inputs[0]); x2=math2(m,'MULTIPLY',s.outputs[0],s.outputs[0]); y2=math2(m,'MULTIPLY',s.outputs[1],s.outputs[1]); rad=math2(m,'SQRT',math2(m,'ADD',x2,y2),0)
        ang=math2(m,'ARCTAN2',s.outputs[1],s.outputs[0]); c=N(m,'ShaderNodeCombineXYZ'); L(m,math2(m,'MULTIPLY',rad,90.0),c.inputs[0]); L(m,math2(m,'MULTIPLY',ang,1.2),c.inputs[1]); L(m,math2(m,'MULTIPLY',s.outputs[2],60.0),c.inputs[2]); n=noise(m,c.outputs[0],1.0,5)
    else: n=noise(m,coords(m,brush),3,5); rad=None
    r=rng(m,n,.3,.7,rough-spread*.5,rough+spread); sm=smudge(m)
    L(m,math2(m,'ADD',r,math2(m,'MULTIPLY',sm,fing)),p.inputs['Roughness'])
    # hairline scratches in random directions
    sc=rng(m,noise(m,coords(m,(1.2,46,9)),4,2),.66,.72,0,1); sc2=rng(m,noise(m,coords(m,(38,1.5,7)),4,2),.68,.74,0,1)
    b=bump(m,n,bmp,.01); b=bump(m,math2(m,'MAXIMUM',sc,sc2),.10,.004,b); L(m,b,p.inputs['Normal'])
    base=mix(m,rng(m,noise(m,coords(m),1.7,5),.35,.7,0,1),col,'#aca79f')
    if tint: base=tint(m,base,rad)
    L(m,base,p.inputs['Base Color']); p.inputs['Anisotropic'].default_value=.45; return m
def heat(m,base,rad):
    """straw, bronze, violet, blue: what a gas flame leaves on a steel pan"""
    k=math2(m,'ADD',rad,math2(m,'MULTIPLY',math2(m,'SUBTRACT',noise(m,coords(m),2.1,5,.6,.6),.5),.75))
    r=N(m,'ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.10; e[0].color=hexc('#6d7484'); e[1].position=1.02; e[1].color=hexc('#c5bfb6')
    for pos,c in ((.30,'#76707f'),(.46,'#8b7269'),(.62,'#a98b66'),(.80,'#c1aa88')): x=e.new(pos); x.color=hexc(c)
    L(m,k,r.inputs[0]); return mix(m,.72,base,r.outputs[0])
def plastic(name,col,rough=.52,grain=.12,wear=None,coat=0):
    if done(name): return M[name]
    m=newm(name,col,rough,0,coat=coat); p=bsdf(m); co=coords(m)
    L(m,bump(m,noise(m,co,190,2),grain,.004),p.inputs['Normal']); L(m,math2(m,'ADD',rng(m,noise(m,co,3,5),.3,.7,rough-.07,rough+.09),math2(m,'MULTIPLY',smudge(m),-.12)),p.inputs['Roughness'])
    c=mix(m,rng(m,noise(m,co,2.2,6),.3,.75,0,.10),col,'#3a342b')
    if wear: c=mix(m,edge(m),c,wear)
    L(m,c,p.inputs['Base Color']); return m
def enamel(name,col):
    if done(name): return M[name]
    m=newm(name,col,.2,0,coat=1); p=bsdf(m); co=coords(m); p.inputs['Coat Roughness'].default_value=.05
    L(m,bump(m,noise(m,co,5,3),.10,.02),p.inputs['Coat Normal']); L(m,mix(m,rng(m,noise(m,co,5,6),.35,.7,0,.16),col,'#17150f'),p.inputs['Base Color']); return m
def paperm(name,col='#efe9dc',img=None,uv='img',dirt=.10,rough=.86):
    if done(name): return M[name]
    m=newm(name,col,rough,img=img); p=bsdf(m); co=coords(m); f=noise(m,co,120,4,.7)
    L(m,bump(m,f,.18,.004),p.inputs['Normal']); src=p.inputs['Base Color'].links[0].from_socket if img else None
    c=mix(m,rng(m,noise(m,co,2.4,7),.42,.75,0,dirt*2.2),src or col,'#8f7a57',blend='MULTIPLY'); c=mix(m,rng(m,f,.3,.7,0,.05),c,'#5a4b33'); L(m,c,p.inputs['Base Color'])
    p.inputs['Specular IOR Level'].default_value=.25; return m
def card(name='kraft',col='#a97f51'):
    if done(name): return M[name]
    m=newm(name,col,.88); p=bsdf(m); co=coords(m); f=noise(m,co,70,6,.75); st=noise(m,coords(m,(1,1,60)),6,4)
    c=mix(m,rng(m,f,.35,.7,0,.45),col,'#7d5a35'); c=mix(m,rng(m,st,.5,.7,0,.18),c,'#c9a273'); c=mix(m,edge(m,.03),c,'#d2b087'); L(m,c,p.inputs['Base Color']); L(m,bump(m,f,.22,.006),p.inputs['Normal']); return m
def wood(name='oak',a='#9a6a3d',b='#5f3a1d',scale=(1.2,1.2,9),rough=.46):
    if done(name): return M[name]
    m=newm(name,a,rough,coat=.12); p=bsdf(m); co=coords(m,scale)
    w=N(m,'ShaderNodeTexWave'); w.bands_direction='X'; w.inputs['Scale'].default_value=1.7; w.inputs['Distortion'].default_value=5; w.inputs['Detail'].default_value=4; w.inputs['Detail Scale'].default_value=1.4
    L(m,coords(m,(scale[2]*.55,scale[1],scale[0]) if scale[0]<scale[2] else scale),w.inputs['Vector']); f=noise(m,coords(m,(60,60,2.2)),2,6,.7)
    c=mix(m,rng(m,w.outputs['Fac'],.1,.95,0,.75),a,b); c=mix(m,rng(m,f,.45,.72,0,.55),c,'#3d2411'); c=mix(m,edge(m,.02),c,'#c49a68'); L(m,c,p.inputs['Base Color'])
    L(m,bump(m,f,.16,.006),p.inputs['Normal']); L(m,rng(m,f,.3,.7,rough-.08,rough+.18),p.inputs['Roughness']); return m
def coinm(name,col,dark):
    if done(name): return M[name]
    m=newm(name,col,.3,1); p=bsdf(m); co=coords(m); n=noise(m,co,5,8,.65)
    ao=N(m,'ShaderNodeAmbientOcclusion'); ao.samples=6; ao.inputs['Distance'].default_value=.10
    dirt=rng(m,ao.outputs['AO'],.35,.95,1,0); c=mix(m,rng(m,n,.35,.7,0,.35),col,dark); c=mix(m,dirt,c,dark); L(m,c,p.inputs['Base Color'])
    s1=rng(m,noise(m,coords(m,(3,8,40)),5,2),.62,.70,0,1); s2=rng(m,noise(m,coords(m,(40,8,3)),5,2),.62,.70,0,1)
    L(m,rng(m,n,.3,.75,.22,.5),p.inputs['Roughness']); L(m,bump(m,math2(m,'MAXIMUM',s1,s2),.09,.003,bump(m,noise(m,co,34,4),.12,.008)),p.inputs['Normal']); return m
def world(h='studio',k=.55,rot=0,cam=False,fill=1):
    w=bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear()
    o=nt.nodes.new('ShaderNodeOutputWorld'); b=nt.nodes.new('ShaderNodeBackground'); e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(W+f'hd/{h}.exr'); mp=nt.nodes.new('ShaderNodeMapping'); tc=nt.nodes.new('ShaderNodeTexCoord')
    mp.inputs['Rotation'].default_value=(0,0,rot); b.inputs[1].default_value=k; ad=nt.nodes.new('ShaderNodeMix'); ad.data_type='RGBA'; ad.blend_type='ADD'; ad.inputs[0].default_value=1; ad.inputs[7].default_value=(.40*fill,.375*fill,.335*fill,1)
    for a,c in ((tc.outputs['Generated'],mp.inputs[0]),(mp.outputs[0],e.inputs[0]),(e.outputs[0],ad.inputs[6]),(ad.outputs[2],b.inputs[0]),(b.outputs[0],o.inputs[0])): nt.links.new(a,c)
def begin(samples=48,res=(1000,1000),film=True):
    reset(); s=bpy.context.scene; s.cycles.max_bounces=8; s.cycles.diffuse_bounces=4; s.cycles.glossy_bounces=5; s.cycles.samples=samples; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03
    s.cycles.denoiser='OPENIMAGEDENOISE'; s.cycles.sample_clamp_indirect=6; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False
    s.view_settings.view_transform='ACES 2.0'; s.view_settings.look='None'; s.render.film_transparent=film; s.render.image_settings.color_mode='RGBA' if film else 'RGB'; s.render.resolution_x,s.render.resolution_y=res; s.render.use_persistent_data=True; return s
def camera(loc,tgt,lens=85,f=None,focus=None):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=link(bpy.data.objects.new('c',c)); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.camera=o
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(focus or tgt)-Vector(loc)).length
    return o
def key(k=1):
    """one big window to the left, a strip on the right, a low card from the front: product-table light"""
    area((-3.6,-2.2,4.6),(2.2,2.6),330*k,(1,.955,.89)); area((3.9,-.6,2.2),(.5,3.4),120*k,(.93,.96,1)); area((.6,3.8,3.0),(3.2,.7),150*k,(1,.97,.93)); area((0,-5.2,-.6),(5,1.2),22*k,(1,.94,.86))
def shot(path):
    s=bpy.context.scene; s.render.filepath=path; bpy.ops.render.render(write_still=True)
