# The pull cord: a tile of three-strand cotton rope and the copper pull at its end. python cord.py rope|pull spp out.png
from props import *
import math
kind,spp,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]
def tube(pts,r,m,taper=None):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=3; s=cu.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,c in zip(s.points,pts): p.co=(*c,1)
    o=tomesh(link(bpy.data.objects.new('t',cu))); setm(o,m); return o
if kind=='rope':
    # laid along x, one whole turn long, so it tiles
    Pp=3.0; s=begin(spp,(384,256)); world('studio',.55,rot=.8,fill=.35)
    ms=[]
    for i,c in enumerate(('#c8ab80','#bb9b6c','#d3ba93')):
        m=newm(f'jute{i}',c,.86); co=coords(m); L(m,bump(m,noise(m,co,26,6),.5,.02),bsdf(m).inputs['Normal']); ms.append(m)
    for k in range(3):
        for j in range(8):
            pts=[]
            for i in range(-60,421):
                x=i/360*Pp; a=2*math.pi*(x/Pp+k/3); cy,cz=.50*math.cos(a),.50*math.sin(a); b=-2*math.pi*(x/Pp*3)+2*math.pi*j/8+a; q=.36
                ry,rz=math.cos(b)*q,math.sin(b)*q; pts.append((x+.55*ry*math.sin(a)-.55*rz*math.cos(a),cy+ry*.92,cz+rz*.92))
            tube(pts,.165,ms[(j+k)%3])
        tube([(i/360*Pp,.5*math.cos(2*math.pi*(i/360+k/3)),.5*math.sin(2*math.pi*(i/360+k/3))) for i in range(-60,421)],.34,ms[1])
    area((1.5,5,4),(6,1.5),420,(1,.96,.9),(1.5,0,0)); area((1.5,-5,2.5),(6,1),90,(.9,.95,1),(1.5,0,0))
    c=camera((1.5,0,12),(1.5,0,0),62); c.rotation_euler=(0,0,0); c.data.type='ORTHO'; c.data.ortho_scale=3.0
else:
    s=begin(spp,(300,480)); world('studio',.55,rot=2.0,fill=.25)
    cu=steel('cu','#d08a5c',.24,(1.4,1.4,60),.10,.05,.12); dk=steel('cud','#8a4a26',.34)
    prof=[(0,1.62),(.13,1.62),(.20,1.60),(.235,1.54),(.22,1.47),(.17,1.43),(.165,1.36),(.24,1.32),(.27,1.27),(.24,1.22),(.19,1.18),(.21,1.02),(.30,.80),(.43,.56),(.55,.33),(.625,.16),(.655,.08),(.655,.02),(.62,-.03),(.50,-.07),(.30,-.095),(0,-.10)]
    b=lathe(cat(prof,8),cu,160)
    r=lathe(cat([(.60,.235),(.625,.225),(.63,.205),(.62,.19),(.60,.18)],4),dk,160)
    area((-3.2,-4.2,3.0),(1.2,4.5),330,(1,.96,.9),(0,0,.7)); area((3.6,-3.2,2.0),(.8,4),190,(.92,.96,1),(0,0,.7)); area((0,-2,5),(3,1.5),110,(1,.97,.93),(0,0,.7))
    c=camera((0,-12,2.4),(0,0,.76),62); c.data.type='ORTHO'; c.data.ortho_scale=2.16
s.render.image_settings.file_format='PNG'; s.render.film_transparent=True; shot(W+out)
