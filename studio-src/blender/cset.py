# Each project's own scene, relit: low key, one hard warm window, cool rim, bright screens, shallow focus. Things sit right of centre; words go on the left.
# python cset.py keys w h spp out
import sets, sys, time, os
from sets import *
BACK={'taxtray':'#0a4a35','trident':'#2a1d14','momentum':'#17181b','vitrine':'#27324a','cooks':'#54504a','salon':'#0b4f39','shoebox':'#4a3a26','folio':'#122b20','ganga':'#4a0d14','software':'#22312c','films':'#141416','touch':'#5a4326','launch':'#073d2c'}
TABLE={'cooks':'steel','salon':'slate','shoebox':'walnut','vitrine':'slate','touch':'walnut','software':'slate'}
# a little wider and further left where something used to touch the right edge of the picture
FIX=dict(taxtray=(.92,.035),cooks=(.92,.035),salon=(.90,.04),films=(.86,.045),ganga=(.90,.035),launch=(.90,.035),touch=(.84,.04),trident=(.80,.035))
_t=sets.table
def scene(k,size,spp,out):
    s=begin(spp,size,False); s.cycles.max_bounces=6; s.cycles.adaptive_threshold=.05; world('apartment',.16,rot=1.9,fill=.10); sets.EMI=2.1
    top=[]
    def table(kind):
        o=_t(TABLE.get(k,kind)); top.append(o)
        if TABLE.get(k,kind) not in('linen','green','maroon'): q=bsdf(o.data.materials[0]); q.inputs['Coat Weight'].default_value=.55; q.inputs['Coat Roughness'].default_value=.13
        return o
    sets.table=table
    warm=area((-4.4,2.2,3.6),(.9,2.6),1050,(1,.86,.70)); area((4.6,1.6,3.0),(.7,3.2),640,(.78,.88,1)); area((.2,-1.2,6.0),(1.8,1.8),260,(1,.95,.88)); area((-3.4,-4.8,2.6),(2.4,1.8),150,(1,.93,.84))
    l,t,mm=getattr(sets,'S_'+k)(); c=bpy.data.collections.new('top'); c.objects.link(top[0]); warm.light_linking.receiver_collection=c; [setattr(x.light_linking,'receiver_collection',c) for x in bpy.data.objects if x.type=='LIGHT' and abs(x.data.energy-640)<1]; c.collection_objects[0].light_linking.link_state='EXCLUDE'
    big=k in('taxtray','cooks','salon','software','films'); l=Vector(l); t=Vector(t); l=t+(l-t)*.90; z,sh=FIX.get(k,(1,0)); o=camera(l,t,mm*(.56 if big else .625)*z,2.0,(t[0],-.05,.7)); o.data.shift_x=(-.215 if big else -.19)+sh; o.data.dof.aperture_blades=9
    box(40,.1,18,newm('back',BACK[k],.95),(0,6.5,8),.001)
    sp=bpy.data.lights.new('wash','SPOT'); sp.energy=1500; sp.spot_size=1.5; sp.spot_blend=1; sp.color=(1,.88,.74); so=link(bpy.data.objects.new('wash',sp)); so.location=(2.2,2.6,.3); so.rotation_euler=(Vector((1.6,6.5,2.4))-Vector(so.location)).to_track_quat('-Z','Y').to_euler()
    shot(W+out)
if __name__=='__main__':
    size=(int(sys.argv[2]),int(sys.argv[3]))
    for k in sys.argv[1].split(','):
        if os.path.exists(W+f'{sys.argv[5]}/{k}.png'): continue
        t=time.time(); scene(k,size,int(sys.argv[4]),f'{sys.argv[5]}/{k}.png'); print(k,round(time.time()-t),flush=True)
