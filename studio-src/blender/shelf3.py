# Things standing on the shelf: a small turn each, and their own shadow on its own layer. python shelf3.py size spp names out
from toss import *
YS=W+'tex/ys.ttf'; LAY=-math.pi/2
def yours():
    st=steel('plt','#c4c0b9',.2,radial=True); t=lathe(cat([(0,.03),(.5,.03),(.66,.032),(.78,.06),(.84,.078),(.85,.070),(.79,.038),(.6,.0),(0,.0)],4),st,140)
    pp=paperm('tent','#f1ebdd',dirt=.05); a=[box(1.02,.012,.60,pp,(0,0,.30),.003),text('Reserved',YS,.19,.002,inkm(),.0062,.0002,0,.33),ext([rrect(.70,.007,.002,2,0,.20)],.002,M['inkp'],.0003,.0062)]; move(a,rot=(-.32,0,0)); move(a,(0,-.19,.03)); b=box(1.02,.012,.60,pp,(0,0,.30),.003); move(b,rot=(.32,0,0)); move(b,(0,.19,.03)); return join([t,b]+a,'yours')
PO=dict(bubble=(-.12,0,0),qr=(0,0,0),coin=(-.14,0,0),page=(LAY+.62,0,0),painting=(-.13,0,0),shoebox=(0,0,0),salon=(LAY+.50,0,.25),cooks=(0,0,0),ganga=(-.15,0,0),yours=(0,0,0))
KS=dict(bubble=.60,qr=.66,coin=.60,page=.72,painting=.66,shoebox=.66,salon=.72,cooks=.70,ganga=.66,yours=.68)
z,spp=int(sys.argv[1]),int(sys.argv[2]); out=sys.argv[4]; one=len(sys.argv)>5
import os; os.makedirs(W+out,exist_ok=True)
fs=dict({f.__name__:f for f in TEN},yours=yours)
for k in sys.argv[3].split(','):
    s=begin(spp,(z,z)); world('studio',.62,rot=2.6); area((-2.4,-1.8,3.4),(1.8,1.8),150,(1,.955,.89)); area((2.7,-.5,1.5),(.4,2.4),48,(.93,.96,1)); area((-.4,3.0,1.8),(2,.5),36,(1,.97,.93))
    o=fit(fs[k](),KS[k]/.62*.62); o.rotation_euler=PO[k]; C().view_layer.update(); bake_xf(o); lo=min(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((0,0,-lo)))
    g=box(12,12,.02,newm('floor','#e9e4d8',.9),(0,0,-.01),.001); g.is_shadow_catcher=True; camera((0,-6.2,1.75),(0,0,.37),205)
    for i in ([4] if one else range(9)): o.rotation_euler=(0,0,math.radians((i-4)*7.5+(-10 if k in('shoebox','cooks') else -6))); g.hide_render=not one; shot(W+f'{out}/{k}-{i}.png')
    if not one: g.hide_render=False; o.rotation_euler=(0,0,-.1); o.visible_camera=False; shot(W+f'{out}/{k}-s.png')
    print(k,flush=True)
