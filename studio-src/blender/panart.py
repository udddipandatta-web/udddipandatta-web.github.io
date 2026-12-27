# The pan as a thing to press and as the shape behind a project's title: a dark seasoned pan, a brushed steel rim and a riveted handle.
# python panart.py btn|motif w spp out.png
from props import *
import props
import os
LITE=bool(os.environ.get('LITE'))
def seasoned():
    if LITE: return steel('season','#d9d5cd',.34,spread=.14,bmp=.10,fing=.03,radial=True)
    m=steel('season','#2a2725',.47,spread=.12,bmp=.12,fing=.02,radial=True); return m
def handlem():
    m=steel('handle2','#c4bfb7',.25,(1.5,130,40),.14,.08,.16); p=bsdf(m)
    co=coords(m); s=N(m,'ShaderNodeSeparateXYZ'); L(m,co,s.inputs[0]); x,y=s.outputs[0],s.outputs[1]
    # heat: straw, bronze, violet, blue, running out from the pan
    k=math2(m,'ADD',x,math2(m,'MULTIPLY',math2(m,'SUBTRACT',noise(m,co,3.2,4),.5),.34)); r=N(m,'ShaderNodeValToRGB'); e=r.color_ramp.elements
    mp=rng(m,k,.98,2.02,0,1); e[0].position=0; e[0].color=hexc('#6b7f96'); e[1].position=1; e[1].color=hexc('#c4bfb7')
    for pos,c in ((.16,'#5d7291'),(.30,'#6f6470'),(.44,'#96684c'),(.62,'#bb9258'),(.80,'#c9b68e')): q=e.new(pos); q.color=hexc(c)
    L(m,mp,r.inputs[0]); L(m,mix(m,.9,'#c4bfb7',r.outputs[0]),p.inputs['Base Color'])
    # grip: a fine cross-cut on the last part, where the hand goes
    F=150.0; a=math2(m,'SINE',math2(m,'MULTIPLY',math2(m,'ADD',x,y),F),0); b=math2(m,'SINE',math2(m,'MULTIPLY',math2(m,'SUBTRACT',x,y),F),0)
    g=math2(m,'MULTIPLY',math2(m,'MAXIMUM',a,b),math2(m,'MULTIPLY',rng(m,x,1.72,1.80,0,1),rng(m,x,2.42,2.50,1,0)))
    old=p.inputs['Normal'].links[0].from_socket; L(m,bump(m,g,.34,.008,old),p.inputs['Normal']); return m
def pan2():
    inside=seasoned(); out=steel('panout','#c4beb4',.24,bmp=.09,fing=.12,radial=True); hm=handlem()
    I=[(0,.004),(.55,.0),(.80,.004),(.88,.02),(.94,.06),(1.085,.255),(1.10,.276)]; T=[(1.10,.276),(1.125,.305),(1.15,.318),(1.172,.316),(1.182,.302),(1.168,.288),(1.115,.27),(.935,.035),(.87,-.028),(.80,-.045),(0,-.045)]
    a=lathe(cat(I,6),inside,200); b=lathe(cat(T,6),out,200)
    if a.data.polygons[0].normal.z<0: a.data.flip_normals()
    if b.data.polygons[-1].normal.z>0: b.data.flip_normals()
    st=cat([(1.03,.215,.20),(1.12,.236,.19),(1.3,.262,.128),(1.6,.335,.098),(2.0,.425,.104),(2.4,.485,.13),(2.62,.50,.142),(2.74,.502,.118),(2.79,.50,.06)],9); t=.028
    def sec(x,z,w): return [(x,-w,z-t*.6),(x,-w,z+t*.8),(x,-w*.82,z+t*1.15),(x,-w*.45,z+t*.75),(x,0,z+t*.65),(x,w*.45,z+t*.75),(x,w*.82,z+t*1.15),(x,w,z+t*.8),(x,w,z-t*.6),(x,w*.5,z-t),(x,0,z-t*1.05),(x,-w*.5,z-t)]
    h=loft([sec(*s) for s in st],hm)
    dk=newm('hole','#080707',.8); hl=grid(lambda u,v:(2.60+.095*v*math.cos(2*math.pi*u),.055*v*math.sin(2*math.pi*u),.5335),32,1,dk)
    cu=bpy.data.curves.new('w','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.010; s=cu.splines.new('POLY'); s.points.add(31)
    for p,(x,y) in zip(s.points,[(2.60+.097*math.cos(2*math.pi*i/32),.057*math.sin(2*math.pi*i/32)) for i in range(32)]): p.co=(x,y,.5335,1)
    s.use_cyclic_u=True; rim=tomesh(link(bpy.data.objects.new('rim',cu))); setm(rim,hm)
    # the bracket that wraps the rim, and three rivets through it
    br=loft([sec(x,z,w) for x,z,w in cat([(.965,.150,.185),(1.04,.222,.205),(1.12,.322,.205),(1.19,.300,.196),(1.26,.268,.150)],5)],hm)
    r=[sphere(.050,chrome(),(x,y,z),(1,1,.62),28) for x,y,z in ((1.215,.105,.335),(1.215,-.105,.335),(1.36,0,.318))]+[sphere(.046,chrome(),(1.025,y,.245),(1,1,.62),28) for y in (.10,-.10)]
    return join([a,b,h,hl,rim,br]+r,'pan')
if __name__=='__main__':
    kind,w,spp,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
    if kind=='btn':
        s=begin(spp,(w,round(w*.44))); world('studio',.30,rot=2.0,fill=.10); p=pan2()
        area((-2.5,3.6,3.4),(5,.9),200,(1,.96,.9),(0,0,.2)); area((3.4,2.6,2.6),(3.2,.6),130,(.93,.96,1),(1.8,0,.4)); area((0,-4.2,4.2),(5,1.2),46,(1,.95,.88),(.8,0,.2))
        c=camera((.80,-9.2,7.0),(.80,.0,.21),62); c.data.type='ORTHO'; c.data.ortho_scale=4.12
    else:
        s=begin(spp,(w,round(w*1.27))); world('studio',*(( .60,) if LITE else (.16,)),rot=1.2,fill=.6 if LITE else .05); p=pan2(); p.rotation_euler=(0,0,math.radians(-57))
        area((-3.4,3.4,2.2),(4.5,.5),150,(1,.96,.9),(0,0,.2)); area((3.6,1.6,1.7),(.5,4),90,(.92,.96,1),(0,0,.2)); area((2.6,-3.6,3.0),(2.4,1.2),75,(1,.95,.88),(1,-1.5,.4))
        c=camera((.27,-.60,12),(.27,-.60,0),62); c.rotation_euler=(0,0,0); c.data.type='ORTHO'; c.data.ortho_scale=3.76
    s.render.image_settings.file_format='PNG'; shot(out if out.startswith('/') else W+out)
